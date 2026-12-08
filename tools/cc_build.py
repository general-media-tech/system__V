#!/usr/bin/env python3
"""مركز قيادة المشروع — مولّد البيانات (seq B1587 · وثيقة «PROJECT JOURNEY & COMMAND CENTER»).

لا يُدخَل أيّ رقم باليد: كلّ ما يعرضه «مركز_القيادة.html» يُستخرج هنا من مصادر الحقيقة الموجودة في المستودع:
  • الخطط والبنود  ⇐ docs/الخطط/حسب_الأداة.md   (جدول كلّ أداة: المعرّف · البند · المصدر · الحجم · يعتمد · الحالة)
  • المهام          ⇐ TASK_REGISTRY.md            (### TASK-… + **الحالة:** `…` + **المالك:** `session…`)
  • رسائل المالك    ⇐ docs/أرشيف_المالك/*.md       (النصّ الحرفي — نعرض مقتطفاً ويُفتح الكامل من الملفّ نفسه)
  • الإصدارات       ⇐ gmt-whatsnew.js              (بطاقات «شو الجديد»)
  • نشاط الجلستين   ⇐ git log (مقطورة Claude-Session)
  • الدروس          ⇐ docs/أنماط_تصحيحات_المالك.md
  • قيد العمل الآن  ⇐ docs/التسليم_الشامل.md §١

التشغيل:  python3 tools/cc_build.py        ⇒ data/command_center.json
يُشغَّل قبل كلّ نشر (ومن gov.sh start) — والصفحة تعرض «آخر مزامنة» = وقت التوليد + الـcommit.
طريقة حساب النسب مكتوبة في meta.method وتُعرض في الصفحة كما هي.
"""
import json, os, re, subprocess, sys, datetime, collections

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
P = lambda *a: os.path.join(ROOT, *a)
OUT = P('data', 'command_center.json')
OUT_MSG = P('data', 'command_center_messages.json')
OUT_BRAIN = P('data', 'brain_digest.json')

SESS = {'01MWfC': 'A', '01XEjH': 'B', '012mdF': 'C'}
SIZE_W = {'ص': 0.25, 'و': 0.5, 'ك': 1.0, 'م': 0.5}   # ص=¼ دفعة · و=½ · ك=١ (دفعة ≈ ٤ ساعات) — من «كيف تُقرأ» بحسب_الأداة
CREDIT = {'done': 1.0, 'partial': 0.5}


def read(p):
    with open(p, encoding='utf8', errors='replace') as f:
        return f.read()


def git(*a):
    try:
        return subprocess.run(['git', '-C', ROOT, '-c', 'core.quotepath=off'] + list(a), capture_output=True, text=True, timeout=60).stdout
    except Exception:
        return ''


def clean(s, n=None):
    s = re.sub(r'<[^>]+>', '', s)
    s = s.replace('**', '').replace('`', '').replace('~~', '')
    s = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', s)
    s = re.sub(r'\s+', ' ', s).strip()
    if n and len(s) > n:
        s = s[:n].rstrip() + '…'
    return s


def sess_of(txt):
    for k, v in SESS.items():
        if k in (txt or ''):
            return v
    return ''


ARMS = {'F': 'إصلاحات', 'D': 'تطوير', 'B': 'دفعات', 'M': 'مراحل', 'S': 'دراسات'}
# (seq B1591 «الخطّة الواحدة فيها أكتر من ذراع … أذرع صغيرة بكلاود مجاني») — هل البند ممكن ينعطى لذراع خارجي (Claude عادي)؟
# (وثيقة B1578 §D: المال · القاعدة · الأمان · الصلاحيات ⇐ ممنوع على التنفيذ الخارجي المستقلّ)
SENSITIVE = re.compile(r'سعر|أسعار|كلف|دفع|مدفوع|مال|محاسب|قيد|دين|رصيد|ضريب|جمرك|قاعدة|SQL|sql|جدول|هجرة|مشغّل|RLS|سرّ|كلمة سر|صلاحي|أمان|حذف|مخزون|كمّي|ختم|سيادي|توكن|مفتاح')


def arm_of(iid):
    m = re.match(r'[A-Z]+-([A-Z])', iid)
    return ARMS.get(m.group(1), 'أخرى') if m else 'أخرى'


def delegable(it):
    if it['status'] not in ('pending', 'studied'):
        return False, ''
    if it['size'] not in ('ص', 'و'):
        return False, 'كبير — بدّه دراسة بالجلسة'
    if '❓' in it['deps'] or it['status'] == 'owner':
        return False, 'ناطر قرارك'
    if SENSITIVE.search(it['title']):
        return False, 'يمسّ المال/القاعدة/الأمان — بالجلسة الأساسية'
    return True, 'صغير ومحصور — ممكن ذراع خارجي بحزمة + مراجعة الجلسة'


def status_of(cell):
    c = cell.strip()
    head = c[:3]
    if '✅' in head:
        return 'done'
    if '🟡' in head:
        return 'partial'
    if '❓' in head:
        return 'owner'
    if '⛔' in head or '🚫' in head or 'ملغ' in c[:12]:
        return 'cancelled'
    if '🔬' in head:
        return 'studied'
    if '⏸' in head:
        return 'deferred'
    return 'pending'


# ─────────────────────────── ١) الخطط (حسب الأداة)
def parse_plans(text=None):
    src = 'docs/الخطط/حسب_الأداة.md'
    s = text if text is not None else read(P(src))
    # تقسيم الجلستين
    split = {}
    for line in s.split('\n'):
        m = re.match(r'^> \| \*\*([AB])\*\*', line)
        if m:
            for code in re.findall(r'`([A-Z]{2,6})(?:[/`])', line):
                split.setdefault(code, m.group(1))
    tools, cur, seen = [], None, set()
    lines = s.split('\n')
    for i, line in enumerate(lines):
        m = re.match(r'^## (\S+)\s+الأداة\s+([^\s—]+)[^—]*—\s*(.+?)\s+`([A-Z]{2,6})`', line)
        if m:
            cur = {'code': m.group(4), 'num': m.group(2), 'icon': m.group(1), 'name': clean(m.group(3), 60),
                   'files': clean(line[m.end():], 200).strip('() '), 'line': i + 1, 'items': []}
            cur['session'] = split.get(cur['code'], '')
            tools.append(cur)
            continue
        if line.startswith('## ') and cur and not m:
            if re.match(r'^## (👻|📎|🔚)', line):
                cur = None
            continue
        if not cur:
            continue
        rm = re.match(r'^\| *`?([A-Z]{2,6}-[A-Z]?\d+[a-z]?)`? *\|', line)
        if rm:
            cells = [c.strip() for c in line.strip().strip('|').split('|')]
            iid = rm.group(1)
            if len(cells) < 4:
                continue
            key = iid
            if key in seen:
                key = iid + '·' + str(i + 1)
            seen.add(key)
            st_cell = cells[-1]
            size = clean(cells[3])[:1] if len(cells) >= 6 else ''
            it = {'id': iid, 'title': clean(cells[1], 260), 'src': clean(cells[2], 80) if len(cells) >= 5 else '',
                  'size': size if size in SIZE_W else '', 'deps': clean(cells[4], 80) if len(cells) >= 6 else '',
                  'status': status_of(st_cell), 'status_txt': clean(st_cell, 90), 'line': i + 1}
            # البند المكتوب «✅» داخل نصّه (مثل PUR-F02 «✅ `29a3`») = منجز حتى لو الخانة الأخيرة غير ذلك
            if it['status'] == 'pending' and cells[1].lstrip().startswith('✅'):
                it['status'] = 'done'
            cur['items'].append(it)
            continue
        # بنود خارج الجداول: «> 🆕 **PUR-D11 …» · «- ✅ **PUR-B1 …»
        om = re.match(r'^(?:>\s*)?(?:-\s*)?(✅|🆕|⏳|🟡|❓)?\s*\*\*([A-Z]{2,6}-[A-Z]?\d+)\b', line)
        if om and om.group(2) not in seen:
            iid = om.group(2)
            seen.add(iid)
            mark = om.group(1) or ''
            st = {'✅': 'done', '🟡': 'partial', '❓': 'owner'}.get(mark, 'pending')
            cur['items'].append({'id': iid, 'title': clean(line.lstrip('>- '), 260), 'src': '', 'size': '', 'deps': '',
                                 'status': st, 'status_txt': mark, 'line': i + 1, 'loose': True})
    for t in tools:
        for it in t['items']:
            it['arm'] = arm_of(it['id'])
            it['delegable'], it['why'] = delegable(it)
        t['arms'] = dict(collections.Counter(it['arm'] for it in t['items']))
        w_all = w_done = 0.0
        cnt = collections.Counter()
        for it in t['items']:
            cnt[it['status']] += 1
            if it['status'] == 'cancelled':
                continue
            w = SIZE_W.get(it['size'], 0.5)
            w_all += w
            w_done += w * CREDIT.get(it['status'], 0.0)
        t['counts'] = dict(cnt)
        t['weight'] = round(w_all, 2)
        t['done_weight'] = round(w_done, 2)
        t['progress'] = round(100 * w_done / w_all, 1) if w_all else 0.0
        t['remaining_batches'] = round(w_all - w_done, 2)
    return tools, src


# ─────────────────────────── ٢) المهام (TASK_REGISTRY)
def parse_tasks():
    src = 'TASK_REGISTRY.md'
    s = read(P(src))
    out = []
    blocks = re.split(r'\n(?=### TASK-)', s)
    for b in blocks:
        m = re.match(r'### (TASK-[A-Z]?\d+[a-z]?)\s*—\s*(.+)', b)
        if not m:
            continue
        st = re.search(r'\*\*الحالة:\*\*\s*`([A-Z_]+)`', b)
        ow = re.search(r'\*\*المالك:\*\*\s*`?([^`·\n]+)', b)
        ver = re.search(r'gmt-v(\d{8}[a-z]\d+)', b)
        stv = st.group(1) if st else ''
        if not stv:   # الحالة مكتوبة بالعنوان: «— ✅ gmt-v…» / «⏳»
            t0 = m.group(2)
            stv = 'COMPLETED' if '✅' in t0 else 'IN_PROGRESS' if ('⏳' in t0 or '🟡' in t0) else 'UNMARKED'
        out.append({'id': m.group(1), 'title': clean(m.group(2), 200), 'status': stv,
                     'session': sess_of(ow.group(1) if ow else '') or (m.group(1)[5] if re.match(r'TASK-[ABC]', m.group(1)) else ''),
                     'version': ver.group(1) if ver else ''})
    return out, src


# ─────────────────────────── ٣) رسائل المالك (الأرشيف الحرفي)
CAT = {'١': 'برومبتات وطريقة العمل والدستور', '٢': 'طلبات تحديث وميزات', '٣': 'أخطاء وتصليحات'}


def parse_archive():
    d = P('docs', 'أرشيف_المالك')
    msgs = []
    for fn in sorted(os.listdir(d)):
        if not fn.endswith('.md') or fn == 'README.md':
            continue
        s = read(os.path.join(d, fn))
        cat = CAT.get(fn[:1], clean(fn[2:-3].replace('_', ' '), 40))
        for b in re.split(r'\n(?=### م-)', s):
            m = re.match(r'### (م-[A-Z]?\d+)\s*·\s*([0-9-]+)(?:\s+([0-9:]+))?[^·]*·\s*الجلسة\s+(\S+)', b)
            if not m:
                continue
            meta = b.split('\n', 3)[2] if b.count('\n') >= 2 else ''
            seq = re.search(r'seq\s+([A-Z]?\d+)', meta)
            kind = re.search(r'النوع:\s*(\S+)', meta)
            tasks = re.search(r'المهام:\s*([^·*]+)', meta)
            st = re.search(r'الحالة:\s*([^*]+)\*\*', meta)
            body = re.search(r'~~~~text\n(.*?)\n~~~~', b, re.S)
            txt = body.group(1) if body else ''
            priv = 'التخزين الخاصّ' in b[:600] or 'خاصّ' in meta
            msgs.append({'id': m.group(1), 'date': m.group(2), 'time': m.group(3) or '', 'session': sess_of(m.group(4)),
                         'seq': seq.group(1) if seq else '', 'kind': kind.group(1) if kind else '',
                         'tasks': clean(tasks.group(1), 80) if tasks else '', 'status': clean(st.group(1), 40) if st else '',
                         'cat': cat, 'file': 'docs/أرشيف_المالك/' + fn, 'len': len(txt),
                         'preview': clean(txt, 240), 'private_part': priv, '_txt': txt})
    return msgs


# ─────────────────────────── ٤) الإصدارات (شو الجديد)
def parse_releases():
    s = read(P('gmt-whatsnew.js'))
    out = []
    for m in re.finditer(r"\{\s*v:\s*(\d+),\s*tag:\s*'([^']*)',\s*at:\s*'([^']+)',\s*t:\s*'((?:[^'\\]|\\.)*)'", s):
        out.append({'v': int(m.group(1)), 'tag': m.group(2), 'at': m.group(3), 'title': clean(m.group(4).replace("\\'", "'"), 200)})
    out.sort(key=lambda r: r['v'], reverse=True)
    return out


# ─────────────────────────── ٥) نشاط الجلستين (git)
def parse_git(limit=600):
    raw = git('log', '-n', str(limit), '--date=iso-strict', '--name-only',
              '--format=@@%h|%ad|%s|%(trailers:key=Claude-Session,valueonly,separator=)')
    commits = []
    for chunk in raw.split('@@')[1:]:
        lines = chunk.strip('\n').split('\n')
        head = lines[0].split('|', 3)
        if len(head) < 4:
            continue
        files = [l for l in lines[1:] if l.strip()]
        commits.append({'h': head[0], 'at': head[1], 'subject': clean(head[2], 160), 'session': sess_of(head[3]) or '—',
                        'files': files[:60], 'nfiles': len(files)})
    sessions = {}
    for c in commits:
        s = sessions.setdefault(c['session'], {'commits': 0, 'last_at': '', 'last_subject': '', 'recent': []})
        s['commits'] += 1
        if not s['last_at']:
            s['last_at'], s['last_subject'] = c['at'], c['subject']
        if len(s['recent']) < 12:
            s['recent'].append({k: c[k] for k in ('h', 'at', 'subject', 'nfiles')})
    # تعارض محتمل: نفس الملفّ عدّلته جلستان خلال آخر ٧ أيّام (القسم الخامس-٣)
    now = datetime.datetime.now(datetime.timezone.utc)
    touch = collections.defaultdict(lambda: collections.defaultdict(str))
    for c in commits:
        try:
            at = datetime.datetime.fromisoformat(c['at'])
        except Exception:
            continue
        if (now - at).days > 7 or c['session'] not in ('A', 'B', 'C') or c['nfiles'] > 25:   # >٢٥ ملفّ = رفع ?v= جماعي (ضجيج)
            continue
        for f in c['files']:
            if not touch[f][c['session']]:
                touch[f][c['session']] = c['at']
    COORD = re.compile(r'^(docs/|handoffs/|TASK_REGISTRY|tests/harness/_rb/|data/|img/)|\.(png|jpe?g|webp|mp4)$')   # ملفّات تنسيق مشتركة بطبيعتها
    shared = [{'file': f, 'by': dict(v), 'code': not COORD.match(f)} for f, v in touch.items() if len(v) > 1]
    shared.sort(key=lambda x: (x['code'], max(x['by'].values())), reverse=True)
    for c in commits:
        c['files'] = c['files'][:12]
    totals = collections.Counter(l.strip().split()[-1] if l.strip() else '' for l in
                                 git('log', '--format=%(trailers:key=Claude-Session,valueonly)').split('\n'))
    tot = {sess_of(k) or '—': v for k, v in totals.items() if k}
    return commits[:200], sessions, shared[:60], tot


# ─────────────────────────── ٦) الدروس (أنماط التصحيحات)
def parse_lessons():
    s = read(P('docs', 'أنماط_تصحيحات_المالك.md'))
    out = []
    for line in s.split('\n'):
        m = re.match(r'^\| *(P\d+) *\|', line)
        if m:
            c = [x.strip() for x in line.strip().strip('|').split('|')]
            out.append({'id': c[0], 'pattern': clean(c[1], 200), 'examples': clean(c[2], 120) if len(c) > 2 else '',
                        'rule': clean(c[3], 260) if len(c) > 3 else '', 'check': clean(c[4], 120) if len(c) > 4 else ''})
    return out


# ─────────────────────────── ٧) قيد العمل الآن
def parse_inprogress():
    s = read(P('docs', 'التسليم_الشامل.md'))
    m = re.search(r'## ١\) قيد العمل الآن(.*?)\n## ', s, re.S)
    out = []
    if m:
        for line in m.group(1).split('\n'):
            if line.startswith('|') and not line.startswith('|---') and 'الجلسة / النموذج' not in line:
                c = [x.strip() for x in line.strip().strip('|').split('|')]
                if len(c) >= 3:
                    out.append({'who': clean(c[0], 80), 'session': sess_of(c[0]) or ('B' if '**B**' in c[0] else ''),
                                'what': clean(c[1], 600), 'status': clean(c[2], 60), 'at': clean(c[3], 40) if len(c) > 3 else ''})
    return out


# ─────────────────────────── م٢) خريطة العلاقات (B1577 · seq B1594 «كمّل وتوسّع»)
IDRX = re.compile(r'\b([A-Z]{2,6}-[A-Z]?\d+[a-z]?)\b')


def relations(tools):
    codes = {t['code'] for t in tools}
    owner = {}
    for t in tools:
        for it in t['items']:
            owner.setdefault(it['id'], t['code'])
    dependents = collections.defaultdict(set)
    matrix = collections.Counter()
    for t in tools:
        for it in t['items']:
            txt = it['deps'] + ' ' + it['title']
            refs = {r for r in IDRX.findall(txt) if r != it['id'] and r in owner}
            tcodes = {c for c in re.findall(r'\b([A-Z]{2,6})\b', it['deps']) if c in codes and c != t['code']}
            it['refs'] = sorted(refs)
            it['tool_refs'] = sorted(tcodes)
            for r in refs:
                dependents[r].add(it['id'])
                if owner[r] != t['code']:
                    matrix[(t['code'], owner[r])] += 1
            for c in tcodes:
                matrix[(t['code'], c)] += 1
    status = {it['id']: it['status'] for t in tools for it in t['items']}
    for t in tools:
        for it in t['items']:
            it['dependents'] = sorted(dependents.get(it['id'], ()))

    def reach(i, seen):
        for d in dependents.get(i, ()):
            if d not in seen:
                seen.add(d); reach(d, seen)
        return seen
    blockers = []
    for i, ds in dependents.items():
        if status.get(i) in ('done', 'cancelled'):
            continue
        # «ناطره» = بند لسّا مو منجز بس (المنجز ما عاد ناطر حدا)
        wait = sorted(x for x in reach(i, set()) if status.get(x) not in ('done', 'cancelled'))
        if not wait:
            continue
        blockers.append({'id': i, 'tool': owner.get(i, ''), 'status': status.get(i, ''), 'direct': sum(1 for x in ds if status.get(x) not in ('done', 'cancelled')),
                         'total': len(wait), 'waiting': wait[:30]})
    blockers.sort(key=lambda b: (-b['total'], -b['direct']))
    # الملفّات: ملفّ مذكور بعنوان أكتر من أداة ⇐ تغييره بيأثّر عليهم كلّهم
    fmap = collections.defaultdict(set)
    for t in tools:
        for f in re.findall(r'([\w؀-ۿ-]+\.(?:html|js)|gmt-[a-z0-9-]+)', t['files']):
            f = f if '.' in f else f + '.js'
            fmap[f].add(t['code'])
    shared_files = sorted(({'file': f, 'tools': sorted(v)} for f, v in fmap.items() if len(v) > 1), key=lambda x: -len(x['tools']))
    return {'matrix': [{'from': a, 'to': b, 'n': n} for (a, b), n in matrix.most_common()],
            'blockers': blockers[:40], 'shared_files': shared_files,
            'edges': sum(len(v) for v in dependents.values())}


# ─────────────────────────── م٣) ربط الرسالة بالتنفيذ + الطلبات المتكرّرة (B1575 §٦ و§٩)
SEQRX = re.compile(r'(?<![\d.\w])[AB]?(\d{3,4})(?!\d)')


def link_messages(tools, msgs):
    by_seq = collections.defaultdict(list)
    for t in tools:
        for it in t['items']:
            for n in set(SEQRX.findall(it['src'] + ' ' + it['title'][:0])):
                by_seq[int(n)].append([it['id'], it['status']])
    linked = 0
    for m in msgs:
        n = re.sub(r'\D', '', m['seq'])
        m['items'] = by_seq.get(int(n), []) if n else []
        if m['items']:
            linked += 1
    req = [m for m in msgs if m['kind'] in ('request', 'note', '')]
    unlinked = sorted((m for m in req if not m['items'] and m['len'] > 25 and 'منفّذ' not in m['status']),
                      key=lambda m: m['date'] + m['time'], reverse=True)
    return {'linked': linked, 'requests': len(req), 'requests_linked': sum(1 for m in req if m['items']),
            'unlinked_recent': [{'id': m['id'], 'seq': m['seq'], 'date': m['date'], 'session': m['session'], 'status': m['status'], 'preview': m['preview'][:160]}
                                for m in unlinked[:80]]}


STOP = set('في من على عن هل لما اذا إذا هاد هذا هذه هي هو انا أنا بدي اعمل يعني كمان كل كلشي شي شو وين كيف ليش لازم بس مع حتى او أو ثم الى إلى ما مو لا يا ان أن كان صار عم رح راح فيه فيها اللي يلي ياه هيك'.split())


def toks(t):
    t = re.sub(r'[إأآا]', 'ا', t.lower()).replace('ة', 'ه').replace('ى', 'ي')
    t = re.sub(r'https?://\S+|@"[^"]*"|\[[^\]]{0,30}\]', ' ', t)   # روابط · مسارات مرفقات · طوابع واتساب
    return {w for w in re.findall(r'[\u0621-\u064A]{3,}', t) if w not in STOP}


def repeats(msgs):
    """طلبات كرّرتها أكتر من مرّة (بالكلمات المشتركة — تقريب للمعنى) · لا ندمج رسالتين متتاليتين (تتمّة لنفس الطلب)."""
    R = [m for m in msgs if m['kind'] in ('request', 'note', '') and 40 <= m['len'] <= 1500]
    T = [toks(m['_txt']) for m in R]
    inv = collections.defaultdict(list)
    df = collections.Counter()
    for i, ts in enumerate(T):
        for w in ts:
            df[w] += 1
    common = {w for w, c in df.items() if c > len(R) * 0.04}   # كلمات شائعة جداً ما بتميّز
    T = [ts - common for ts in T]
    for i, ts in enumerate(T):
        for w in ts:
            inv[w].append(i)
    parent = list(range(len(R)))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]; x = parent[x]
        return x
    pair_score = {}
    for i, ts in enumerate(T):
        if len(ts) < 5:
            continue
        cand = collections.Counter()
        for w in ts:
            for j in inv[w]:
                if j > i:
                    cand[j] += 1
        for j, inter in cand.items():
            if inter < 4 or len(T[j]) < 5:
                continue
            si, sj = re.sub(r'\D', '', R[i]['seq']), re.sub(r'\D', '', R[j]['seq'])
            if si and sj and abs(int(si) - int(sj)) <= 3:
                continue
            jac = inter / len(ts | T[j])
            if jac >= 0.3:
                parent[find(i)] = find(j)
                pair_score[(i, j)] = jac
    groups = collections.defaultdict(list)
    for i in range(len(R)):
        groups[find(i)].append(i)
    out = []
    for g in groups.values():
        if len(g) < 2:
            continue
        g.sort(key=lambda i: R[i]['date'] + R[i]['time'])
        common_w = set.intersection(*[T[i] for i in g]) if len(g) <= 6 else collections.Counter(w for i in g for w in T[i]).most_common(6)
        kw = sorted(common_w)[:8] if isinstance(common_w, set) else [w for w, _ in common_w]
        errs = sum(1 for i in g if re.search(r'خطأ حرج|🚨|Uncaught|HTTP \d{3}', R[i]['_txt']))
        out.append({'type': 'error' if errs * 2 >= len(g) else 'request', 'n': len(g), 'span': [R[g[0]]['date'], R[g[-1]]['date']], 'keywords': kw,
                    'msgs': [{'id': R[i]['id'], 'seq': R[i]['seq'], 'date': R[i]['date'], 'session': R[i]['session'], 'status': R[i]['status'],
                              'items': R[i].get('items', []), 'preview': R[i]['preview'][:160]} for i in g[:8]]})
    out.sort(key=lambda c: (-c['n'], c['span'][1]), reverse=False)
    return out[:80]


# ─────────────────────────── م٤) التقرير الأسبوعي (من السجلّ — مو من الذاكرة · B1575 §١٠)
def weekly(tools, rels, msgs, commits):
    now = datetime.datetime.now(datetime.timezone.utc)
    since = now - datetime.timedelta(days=7)
    base_commit = git('log', '-1', '--format=%h|%ad', '--date=iso-strict', '--before=' + since.isoformat(), '--', 'docs/الخطط/حسب_الأداة.md').strip()
    prev_tools = []
    if base_commit:
        txt = git('show', base_commit.split('|')[0] + ':docs/الخطط/حسب_الأداة.md')
        if txt:
            try:
                prev_tools, _ = parse_plans(txt)
            except Exception:
                prev_tools = []
    pmap = {t['code']: t for t in prev_tools}
    prev_status = {it['id']: it['status'] for t in prev_tools for it in t['items']}
    W = sum(t['weight'] for t in prev_tools) or 1
    prev_overall = round(100 * sum(t['done_weight'] for t in prev_tools) / W, 1) if prev_tools else None
    per_tool, done_now, new_items = [], [], []
    for t in tools:
        p = pmap.get(t['code'])
        per_tool.append({'code': t['code'], 'name': t['name'], 'session': t['session'], 'now': t['progress'], 'before': p['progress'] if p else None})
        for it in t['items']:
            ps = prev_status.get(it['id'])
            if it['status'] == 'done' and ps is not None and ps != 'done':
                done_now.append({'id': it['id'], 'tool': t['code'], 'title': it['title'][:140]})
            if ps is None and prev_tools:
                new_items.append({'id': it['id'], 'tool': t['code'], 'status': it['status'], 'title': it['title'][:140]})
    iso = since.isoformat()
    week_rels = [r for r in rels if r['at'] >= iso]
    week_msgs = [m for m in msgs if m['date'] >= since.date().isoformat()]
    week_commits = collections.Counter(c['session'] for c in commits if c['at'] >= iso)
    return {'from': since.date().isoformat(), 'to': now.date().isoformat(), 'baseline': base_commit,
            'overall_before': prev_overall, 'per_tool': per_tool, 'done': done_now[:120], 'new_items': new_items[:120],
            'releases': [[r['v'], r['at'][:10], r['tag'], r['title']] for r in week_rels],
            'messages': {'total': len(week_msgs), 'by_session': dict(collections.Counter(m['session'] for m in week_msgs)),
                         'by_cat': dict(collections.Counter(m['cat'] for m in week_msgs))},
            'commits': dict(week_commits)}


def last_change(path):
    return git('log', '-1', '--format=%ad|%h', '--date=iso-strict', '--', path).strip()


def main():
    tools, plan_src = parse_plans()
    tasks, task_src = parse_tasks()
    msgs = parse_archive()
    rel = relations(tools)
    mlink = link_messages(tools, msgs)
    rels = parse_releases()
    commits, sessions, shared, tot = parse_git()
    lessons = parse_lessons()
    reps = repeats(msgs)
    wk = weekly(tools, rels, msgs, commits)
    inprog = parse_inprogress()

    # النسبة العامة = مجموع الأوزان المنجزة ÷ مجموع الأوزان (الأداة الأكبر تزن أكثر — لا متوسّط بسيط)
    W = sum(t['weight'] for t in tools)
    D = sum(t['done_weight'] for t in tools)
    allitems = [it for t in tools for it in t['items']]
    ic = collections.Counter(it['status'] for it in allitems)
    tc = collections.Counter(t['status'] for t in tasks)
    rem = W - D
    seqs = sorted({int(re.sub(r'\D', '', m['seq'])) for m in msgs if re.sub(r'\D', '', m['seq'])})
    gaps = []
    if seqs:
        have = set(seqs)
        run = None
        for n in range(1, seqs[-1] + 1):
            if n not in have:
                run = [n, n] if not run else [run[0], n]
            elif run:
                gaps.append(run); run = None
        if run:
            gaps.append(run)
    head = git('log', '-1', '--format=%h|%ad|%s', '--date=iso-strict').strip().split('|', 2)
    branch = git('rev-parse', '--abbrev-ref', 'HEAD').strip()
    sw = read(P('sw.js'))
    ver = (re.search(r"VERSION\s*=\s*'([^']+)'", sw) or [None, ''])[1]

    data = {
        'meta': {
            'generated_at': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'),
            'head': head[0] if head else '', 'head_at': head[1] if len(head) > 1 else '', 'head_subject': clean(head[2], 140) if len(head) > 2 else '',
            'branch': branch, 'version': ver,
            'sources': [{'name': n, 'path': p, 'last': last_change(p)} for n, p in [
                ('الخطط حسب الأداة', plan_src), ('سجلّ المهام', task_src), ('أرشيف المالك', 'docs/أرشيف_المالك'),
                ('شو الجديد', 'gmt-whatsnew.js'), ('الدروس', 'docs/أنماط_تصحيحات_المالك.md'),
                ('التسليم الشامل', 'docs/التسليم_الشامل.md'), ('خطّة الجلسة B', 'handoffs/PLAN-B.md'),
                ('أسئلة مؤجّلة', 'docs/أسئلة_مؤجلة_للمالك.md')]],
            'method': {
                'item_weight': 'وزن البند من خانة «الحجم»: ص=0.25 · و=0.5 · ك=1 دفعة (≈٤ ساعات) · بلا حجم = 0.5',
                'item_credit': 'منجز ✅ = 1 · جزئي 🟡 = 0.5 · غير ذلك = 0 · الملغى لا يُحسب بالمتبقّي',
                'tool_progress': 'نسبة الأداة = مجموع (الوزن × الرصيد) ÷ مجموع الأوزان',
                'overall': 'النسبة العامة = مجموع الأوزان المنجزة لكلّ الأدوات ÷ مجموع أوزانها (الأداة الأكبر تزن أكثر — مو متوسّط بسيط)',
                'sessions_estimate': 'الدفعات المتبقّية = مجموع أوزان البنود غير المنجزة · النطاق ×0.8–×1.5 · الثقة منخفضة: الأحجام تقديرية من الخطّة نفسها',
                'evidence': 'الحالة كما هي مكتوبة بالخطّة — «منجز» بلا رقم إصدار أو اختبار يُعلَّم «بلا دليل» بالصفحة',
            },
        },
        'kpi': {
            'overall_progress': round(100 * D / W, 1) if W else 0,
            'tools': len(tools), 'tools_done': sum(1 for t in tools if t['progress'] >= 99.9),
            'tools_active': sum(1 for t in tools if 0 < t['progress'] < 99.9), 'tools_not_started': sum(1 for t in tools if t['progress'] == 0),
            'items': len(allitems), 'items_by_status': dict(ic),
            'remaining_batches': round(rem, 1), 'remaining_range': [round(rem * 0.8), round(rem * 1.5)],
            'tasks': len(tasks), 'tasks_by_status': dict(tc),
            'messages_archived': len(msgs), 'messages_max_seq': seqs[-1] if seqs else 0,
            'messages_seq_gaps': gaps[:200], 'messages_seq_missing': sum(b - a + 1 for a, b in gaps),
            'delegable': sum(1 for it in allitems if it.get('delegable')),
            'lessons': len(lessons), 'releases': len(rels), 'commits_total': tot,
        },
        'tools': tools, 'tasks': tasks, 'releases': rels[:400],
        'commits': commits, 'sessions': sessions, 'shared_files_7d': shared,
        'lessons': lessons, 'in_progress': inprog,
        'relations': rel, 'msg_links': mlink, 'repeats': reps, 'weekly': wk,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    for m in msgs:
        m.pop('_txt', None)
    with open(OUT_MSG, 'w', encoding='utf8') as f:   # الرسائل بملفّ لحالها — تنحمّل بس لمّا ينفتح تبويبها
        json.dump({'generated_at': data['meta']['generated_at'], 'messages': msgs}, f, ensure_ascii=False, separators=(',', ':'))
    # (seq B1589–B1590) «العقل دوماً يطّلع على اللي عم يصير … ويعرف يفرز» ⇐ ملخّص صغير بيقراه gmt-brain.js كلّ ١٠ دقايق
    digest = {'generated_at': data['meta']['generated_at'], 'version': ver,
              'releases': [[r['v'], r['at'][:10], r['tag'], r['title']] for r in rels[:300]],
              'lessons': [[l['id'], l['pattern'], l['rule']] for l in lessons],
              'items': [[t['code'], t['name'], it['id'], it['status'], it['title'][:200]] for t in tools for it in t['items']]}
    with open(OUT_BRAIN, 'w', encoding='utf8') as f:
        json.dump(digest, f, ensure_ascii=False, separators=(',', ':'))
    k = data['kpi']
    print('✔ %s — %d أداة · %d بند · %.1f%% · %d مهمّة · %d رسالة (أعلى seq %s · ناقص %d) · %d إصدار · %d درس · %d KB'
          % (os.path.relpath(OUT, ROOT), k['tools'], k['items'], k['overall_progress'], k['tasks'], k['messages_archived'],
             k['messages_max_seq'], k['messages_seq_missing'], k['releases'], k['lessons'], os.path.getsize(OUT) // 1024) + ' + رسائل %d KB' % (os.path.getsize(OUT_MSG) // 1024))


if __name__ == '__main__':
    main()
