#!/usr/bin/env python3
"""فرز البرومبتات الطويلة ⇐ خطط الأدوات (طلب المالك seq B1669).

المدخل: مجلّد فيه batch_*.jsonl (سطر لكلّ متطلّب، استخرجه وكلاء Sonnet من نصوص المالك).
المخرج:
  - docs/الخطط/فرز_البرومبتات.md  (الوثيقة الكاملة: تغطية كلّ رسالة · بنود مقترحة لكلّ أداة · نواقص بنود قائمة · قواعد العمل · مرشّحو Claude العادي · التصحيحات والإلغاءات)
  - سطر «🔎 فرز البرومبتات» تحت عنوان كلّ أداة بـ docs/الخطط/حسب_الأداة.md (يُستبدل كلّ مرّة — آمن للتكرار)
  - يكتب رمز البند المقترح (`<TOOL>-Rnn`) بحقل rid جوّا ملفّات المدخل نفسها (للتتبّع).

  python3 tools/cc_req_triage.py <مجلّد_المدخل>

بلا أرقام هواتف (تُشطب آلياً) · بنود «أمان» بلا اقتباس (المستودع عامّ).
"""
import json, glob, os, re, sys, collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOC = os.path.join(ROOT, 'docs', 'الخطط', 'فرز_البرومبتات.md')
PLAN = os.path.join(ROOT, 'docs', 'الخطط', 'حسب_الأداة.md')
TOOLS = ['SH', 'INV', 'PUR', 'ADJ', 'BAL', 'ORD', 'POS', 'ADMIN', 'SALES', 'WAR', 'STO', 'ACC', 'PRT', 'LNS', 'CAT',
         'WAREH', 'HOME', 'NOTIF', 'QRP', 'BRAIN', 'WEB', 'REQ', 'CRIT', 'LEG']
SESSION = {t: 'A' for t in ('INV', 'ADJ', 'BAL', 'ORD', 'POS', 'ADMIN', 'SALES', 'ACC', 'LNS', 'SH')}
PH = re.compile(r'(?:\+?963|0)?9\d{8}|\+?\d[\d\s-]{9,}\d')
PR = {'P0': 0, 'P1': 1, 'P2': 2, 'P3': 3, 'P4': 4}
MARK = '> 🔎 **فرز البرومبتات B1669:**'
# (B1671) تحقّق الجلسة بعد الفرز — بيظهر جنب البند (الرقم ثابت طالما المدخل ما تغيّر)
VERIFIED = {
    'PRT-R01': '✅ خالص — رأس الكرتونة خانة وحدة 7.5pt (`gmt-labels.js` ≈64–67 · `t_labels_ctn.js`)',
    'PRT-R02': '✅ خالص — خلفية فاتحة `#eceef1` بكتابة سودا (`gmt-labels.js` ≈64)',
    'CAT-R09': '✅ موجود — زرّ الحذف بالتعديل/البطاقة/التفاصيل/الجماعي عبر `invGuardedDelete` (inventory.html)',
    'WEB-R01': '✅ موجود — `favicon.ico` بالمستودع',
    'WEB-R02': '✅ موجود — `logo.png` · `canonlogo.png` بالمستودع',
    'CAT-R16': '🤖 تذكرة `CAT-R16a` بـحزم_Claude_العادي.md',
    'PUR-R13': '🤖 تذكرتين `PUR-R13a` · `PUR-R13b`',
    'PUR-R11': '🤖 تذكرة `PUR-R11a`',
}


def clean(s, n=None):
    s = PH.sub('…', (s or '').replace('|', '¦').replace('\n', ' ').strip())
    return (s[:n] + '…') if n and len(s) > n else s


def load(d):
    rows = []
    for f in sorted(glob.glob(os.path.join(d, 'batch_*.jsonl'))):
        for i, l in enumerate(open(f, encoding='utf-8')):
            if l.strip():
                r = json.loads(l); r['_f'] = f; r['_i'] = i; rows.append(r)
    return rows


def main(d):
    R = load(d)
    for r in R:
        if r.get('tool') not in TOOLS and r.get('tool') != 'GOV':
            r['tool'] = 'PUR' if r.get('msg') in ('م-B1627', 'م-B1628') else 'REQ'
    # بنود مقترحة: غير موجودة بالخطط وما بيّنت منفّذة وليست قاعدة عمل
    new = [r for r in R if r['plan_match'] == 'غير_موجود' and r['done_guess'] != 'منفّذ'
           and r['kind'] not in ('قاعدة_عمل',) and r['tool'] != 'GOV']
    new.sort(key=lambda r: (r['tool'], PR.get(r['priority'], 9), r['msg'], r['req_no']))
    cnt = collections.Counter()
    for r in new:
        cnt[r['tool']] += 1; r['rid'] = '%s-R%02d' % (r['tool'], cnt[r['tool']])
    # نواقص بنود قائمة: جزئي وغير منفّذ بالكامل
    gaps = collections.defaultdict(list)
    for r in R:
        if r['plan_match'] == 'جزئي' and r['done_guess'] != 'منفّذ' and r.get('plan_item') and r['tool'] != 'GOV':
            for it in re.findall(r'[A-Z]{2,6}-[A-Z]?\d+|[A-Z]{2,6}-M\d', r['plan_item'])[:1]:
                gaps[it].append(r)
    rules = [r for r in R if r['tool'] == 'GOV' or r['kind'] == 'قاعدة_عمل']
    rc = [r for r in R if r['regular_claude'] == 'نعم' and r['done_guess'] != 'منفّذ' and r['kind'] != 'قاعدة_عمل']
    sup = [r for r in R if r.get('supersedes') or r['kind'] in ('إلغاء', 'تصحيح')]

    # اكتب rid بالمدخل
    byf = collections.defaultdict(list)
    for r in R: byf[r['_f']].append(r)
    for f, rs in byf.items():
        with open(f, 'w', encoding='utf-8') as o:
            for r in sorted(rs, key=lambda x: x['_i']):
                o.write(json.dumps({k: v for k, v in r.items() if not k.startswith('_')}, ensure_ascii=False) + '\n')

    msgs = collections.OrderedDict()
    for r in R: msgs.setdefault(r['msg'], []).append(r)
    L = []
    w = L.append
    w('# 🔎 فرز البرومبتات الطويلة ⇐ خطط الأدوات (B1669)\n')
    w('> طلب المالك seq B1669 حرفياً: «قراءة كلّ البرومبتات وفرزها وتوزيعها على الخطط هاد اهم وهلق / طبعا بعد ما تحط الخطط والاشياء اللي بدها كلاود عادي»\n')
    w('> **الطريقة:** كلّ رسالة من المالك أطول من ٢٥٠٠ حرف (%d رسالة · بلا Amr Store الملغى B1664) انقرت كاملة ⇐ كلّ متطلّب مستقلّ سطر (اقتباس حرفي · نوع · أداة · بند مطابق · منفّذ؟ · مناسب لـClaude العادي؟ · أولوية) ⇐ هالوثيقة مولّدة بـ`tools/cc_req_triage.py`. المتطلّبات الخام بالمستودع الخاصّ (`req/`).\n' % len(msgs))
    w('> **⚠️ تقدير أوّلي:** «منفّذ/جزئي» و«مطابق» مبنيّة على بحث سريع بالخطط والكود — **كلّ بند `-Rnn` بيندرس ويتطابق عند دورة أداته** (6م) قبل ما يتنفّذ: إمّا بيندمج ببند قائم، أو بيصير بند F/D، أو بينشطب «موجود/ملغى».\n')
    c = collections.Counter(r['plan_match'] for r in R)
    w('## الأرقام\n')
    w('| | العدد |\n|---|---|')
    w('| متطلّبات مستخرجة | **%d** |' % len(R))
    w('| مطابقة لبند قائم | %d |' % c['مطابق'])
    w('| جزئياً ببند قائم (نواقص) | %d |' % c['جزئي'])
    w('| مو موجودة بالخطط | %d |' % c['غير_موجود'])
    w('| ⇐ بنود مقترحة جديدة `-Rnn` | **%d** |' % len(new))
    w('| قواعد عمل/حوكمة | %d |' % len(rules))
    w('| مرشّحة لـClaude العادي (غير منفّذة) | %d |' % len(rc))
    w('| تصحيحات/إلغاءات/تعديل لطلب أقدم | %d |\n' % len(sup))

    w('## ١) تغطية كلّ رسالة\n')
    w('| الرسالة | seq | متطلّبات | مطابق | جزئي | جديد | منفّذ (تقدير) | ملاحظة |\n|---|---|---|---|---|---|---|---|')
    for m, rs in msgs.items():
        cc = collections.Counter(r['plan_match'] for r in rs); dd = sum(r['done_guess'] == 'منفّذ' for r in rs)
        note = 'نصّ مقطوع بالمصدر' if any('مقطوع' in (r.get('req', '') + r.get('evidence', '')) for r in rs) else ''
        w('| %s | %s | %d | %d | %d | %d | %d | %s |' % (m, rs[0].get('seq') or '—', len(rs), cc['مطابق'], cc['جزئي'], cc['غير_موجود'], dd, note))
    w('')

    w('## ٢) بنود مقترحة جديدة لكلّ أداة (`-Rnn` · بتندرس بدورة الأداة)\n')
    for t in TOOLS:
        rs = [r for r in new if r['tool'] == t]
        if not rs: continue
        w('<a id="%s"></a>\n### %s — %d بند%s\n' % (t, t, len(rs), ' (الجلسة A)' if SESSION.get(t) else ''))
        w('| البند | أولوية | المتطلّب | المصدر | نوع | Claude العادي؟ |\n|---|---|---|---|---|---|')
        for r in rs:
            w('| `%s` | %s | %s%s | %s | %s | %s |' % (r['rid'], r['priority'], clean(r['req'], 260), (' — **' + VERIFIED[r['rid']] + '**') if r['rid'] in VERIFIED else '', r['msg'], r['kind'], '✅' if r['regular_claude'] == 'نعم' else '—'))
        w('')

    w('## ٣) نواقص بنود قائمة (المتطلّب موجود ببند بس ما بيّن مكتمل)\n')
    for t in TOOLS:
        its = sorted(k for k in gaps if k.startswith(t + '-'))
        if not its: continue
        w('### %s\n' % t)
        for it in its:
            w('- **`%s`** ⇐ ' % it + ' · '.join('%s (%s)' % (clean(r['req'], 140), r['msg']) for r in gaps[it][:8]))
        w('')

    w('## ٤) قواعد العمل المستخرجة (للمطابقة مع الدستور و`أنماط_تصحيحات_المالك.md`)\n')
    w('> أغلبها موجود بالدستور/CLAUDE.md — المطلوب: أيّ قاعدة P0/P1 مو موجودة ⇐ سطر بالدستور أو فحص بـ`t_owner_patterns.js`.\n')
    for r in sorted(rules, key=lambda r: (PR.get(r['priority'], 9), r['msg'])):
        if PR.get(r['priority'], 9) > 1: continue
        w('- %s **%s** — %s (%s)' % ('🔒' if r['kind'] == 'أمان' else '📏', r['priority'], clean(r['req'], 200), r['msg']))
    w('\n_(قواعد P2–P4: %d — بالمدخل الخام)_\n' % sum(PR.get(r['priority'], 9) > 1 for r in rules))

    w('## ٥) مرشّحة لـClaude العادي (قبل ما تنبعت: الجلسة بتكتبلها مواصفة كاملة بـ`حزم_Claude_العادي.md`)\n')
    w('| المصدر | الأداة | المتطلّب | ليش مناسب |\n|---|---|---|---|')
    for r in sorted(rc, key=lambda r: (r['tool'], r['msg'])):
        w('| %s | %s | %s | %s |' % (r['msg'], r.get('rid') or r.get('plan_item') or r['tool'], clean(r['req'], 200), clean(r.get('rc_why'), 120)))
    w('')

    w('## ٦) تصحيحات وإلغاءات وتعديل لطلبات أقدم (الأحدث بيغلب)\n')
    for r in sup:
        if not r.get('supersedes') and r['kind'] != 'إلغاء': continue
        w('- %s ⇐ %s · **يعدّل/يلغي:** %s' % (r['msg'], clean(r['req'], 180), clean(r.get('supersedes'), 80) or '—'))
    w('')
    open(DOC, 'w', encoding='utf-8').write('\n'.join(L) + '\n')

    # سطر لكلّ أداة بحسب_الأداة.md
    t = open(PLAN, encoding='utf-8').read()
    t = re.sub(r'\n' + re.escape(MARK) + r'[^\n]*', '', t)
    out = []
    for line in t.split('\n'):
        out.append(line)
        m = re.match(r'^## .*?`([A-Z]+)`', line)
        if m and m.group(1) in TOOLS:
            k = m.group(1); n = cnt.get(k, 0); g = sum(len(v) for kk, v in gaps.items() if kk.startswith(k + '-'))
            if n or g:
                out.append('%s %s%s ⇐ [فرز_البرومبتات.md](فرز_البرومبتات.md#%s) — بيندرسوا مع دورة الأداة (6م).' % (
                    MARK, ('**%d** بند مقترح (`%s-R01`…`%s-R%02d`)' % (n, k, k, n)) if n else '', (' · %d متطلّب ناقص لبنود قائمة' % g) if g else '', k))
    open(PLAN, 'w', encoding='utf-8').write('\n'.join(out))
    print('rows', len(R), 'new', len(new), dict(cnt), 'gaps', sum(len(v) for v in gaps.values()), 'rules', len(rules), 'rc', len(rc))


if __name__ == '__main__':
    main(sys.argv[1])
