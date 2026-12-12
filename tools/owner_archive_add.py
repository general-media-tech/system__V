#!/usr/bin/env python3
"""يضيف رسالة المالك حرفياً إلى الأرشيف docs/أرشيف_المالك/ (طلب المالك seq 644–645 · TASK-0370).

الأرشيف مستقلّ عن سجلّ المالك gmt_owner_log: كلّ رسالة تُحفظ في السجلّ **وتُضاف هنا أيضاً** — حرفياً، مع وسائطها.

الترقيم: م-A#### لجلسة 01MWfC · م-B#### لجلسة 01XEjH (طلب المالك seq 654) — لا تصادم بين الجلستين.

الاستعمال:
  python3 tools/owner_archive_add.py --cat f --seq 646 --session session_01MWfC... \
      --tasks TASK-0370 --status "🔧 قيد العمل" --text-file msg.txt \
      [--ts 2026-11-13T09:00:00] [--kind request] \
      [--pub img/p/web/owner/x.jpg ...]      # صورة منتج بلا بيانات زبائن ⇒ تُعرض مباشرة
      [--priv /path/receipt.jpg ...]         # فيها بيانات زبائن ⇒ تُشفَّر إلى handoffs/private/owner_media/

  --cat: p = برومبتات/طريقة عمل/دستور · f = طلبات تحديث وميزات · b = أخطاء وتصليحات
  نسخة الرسالة الكاملة بلا إخفاء + صورها الخاصّة تُرفع إلى التخزين الخاصّ owner-archive (messages/new · media/new) — طلب المالك seq 649.
  يحتاج متغيّر البيئة SUPABASE_ANON_KEY (المفتاح العامّ للقاعدة الرئيسية).
  النصّ يُنقل كما هو؛ يُخفى فقط: المفاتيح السرّية · أرقام الهواتف · أرقام التتبّع الطويلة.
"""
import argparse, datetime, glob, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARCH = os.path.join(ROOT, 'docs', 'أرشيف_المالك')
CATS = {'p': ('١_برومبتات_وطريقة_العمل_والدستور', 'البرومبتات وطريقة العمل والدستور'),
        'f': ('٢_طلبات_التحديث_والميزات', 'طلبات التحديث والميزات الجديدة'),
        'b': ('٣_الأخطاء_والتصليحات', 'الأخطاء والتصليحات')}
PFX = {'session_01MWfC494J8Ayokvio9Ve6C9': 'A', 'session_01XEjHNW9dqo1zWS8cEcUN7i': 'B'}  # طلب المالك seq 654: حرف لكلّ جلسة قبل الرقم ⇒ لا تصادم أرقام
SNAME = {'session_01MWfC494J8Ayokvio9Ve6C9': 'الجلسة 01MWfC (هذه المحادثة)', 'session_01XEjHNW9dqo1zWS8cEcUN7i': 'الجلسة 01XEjH (الجلسة الأخرى)'}
SECRET = [re.compile(p) for p in [r'eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}', r'\bsk-[A-Za-z0-9_-]{20,}', r'\bAIza[0-9A-Za-z_-]{30,}',
          r'\bgh[pousr]_[A-Za-z0-9]{30,}', r'github_pat_[A-Za-z0-9_]{30,}', r'\b\d{8,10}:[A-Za-z0-9_-]{30,}\b', r'\btvly-[A-Za-z0-9_-]{16,}', r'\bsbp_[a-f0-9]{30,}',
          r'\bxox[bapr]-[A-Za-z0-9-]{10,}', r'(?<![A-Za-z0-9/])[A-Za-z0-9]{32,}(?![A-Za-z0-9/.])']]
PHONE = re.compile(r'(?:\+?963[\s-]?|\b0)9\d{2}[\s-]?\d{3}[\s-]?\d{3}\b')
LONGNUM = re.compile(r'(?<![\d.#/-])(?:\d{10,11}|\d{14,})(?![\d.])')
HEAD = '> أرشيف حرفيّ لرسائل المالك (طلب seq 628 · TASK-0370). النصوص منقولة كما هي حرفاً بحرف؛ أُخفي في هذه النسخة العامّة **فقط** المفاتيح السرّية وأرقام الهواتف (النصّ الكامل بلا إخفاء في الحزمة المشفّرة). الوسائط التي فيها بيانات زبائن في الحزم المشفّرة؛ صور المنتجات معروضة مباشرة. الدليل والتغطية: [README.md](README.md) · الحالة: [٤_حالة_التنفيذ.md](٤_حالة_التنفيذ.md).\n\n'


def public(t):
    for r in SECRET: t = r.sub('[مفتاح مخفي — النصّ الكامل في الحزمة المشفّرة]', t)
    t = PHONE.sub('[رقم هاتف مخفي]', t)
    return LONGNUM.sub('[رقم تتبّع/هاتف مخفي]', t)


def last_id():
    n = 0
    for f in glob.glob(os.path.join(ARCH, '*.md')):
        for m in re.finditer(r'^### م-[A-Z]?(\d{4})', open(f, encoding='utf-8').read(), re.M): n = max(n, int(m.group(1)))
    return n


STORE = 'https://ysawzwtmodkqqbqoiojj.supabase.co/storage/v1/object/owner-archive/'
CT = {'.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif', '.mp4': 'video/mp4',
      '.pdf': 'application/pdf', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8'}


class StoreDown(Exception):
    pass


MAX_RAW = 3 * 1024 * 1024   # (seq B1615 · ٩ ك١) التخزين تجاوز ١ غيغا ⇐ القاعدة كلّها وقفت (402). ولا ملفّ فوق ٣ ميغا بيترفع؛ الصور بتتصغّر.


def shrink(path):
    """الصورة ⇐ JPEG بأطول ضلع ١٦٠٠ وجودة ٨٢ (كانت بتترفع ٥ ميغا كما هي). غير الصور ⇐ كما هي إذا ≤ ٣ ميغا وإلّا بترفض."""
    raw = open(path, 'rb').read()
    ext = os.path.splitext(path)[1].lower()
    if ext in ('.jpg', '.jpeg', '.png', '.webp'):
        try:
            from PIL import Image
            import io
            im = Image.open(io.BytesIO(raw)); im = im.convert('RGB'); im.thumbnail((1600, 1600))
            b = io.BytesIO(); im.save(b, 'JPEG', quality=82, optimize=True)
            if b.tell() < len(raw): return b.getvalue(), '.jpg'
        except Exception:
            pass
    if len(raw) > MAX_RAW:
        sys.exit('الملفّ %s (%d ميغا) أكبر من ٣ ميغا — ما بينرفع للتخزين (هيك وقفت القاعدة ٩ ك١). خلّيه بـDrive وحطّ رابطه بالنصّ.' % (path, len(raw) // 1048576))
    return raw, ext


def repo_dir():
    """(seq B1650 «الصور والملفات خزنها على مستودع لا تخزنها في قاعده البيانات») ⇐ المستودع الخاصّ هو الأساس.
    GMT_ARCHIVE_REPO أو نسخة `gmt-archive` جنب هالمستودع. نفس مسارات الدلو تحت storage/owner-archive/."""
    d = os.environ.get('GMT_ARCHIVE_REPO') or os.path.join(os.path.dirname(ROOT), 'gmt-archive')
    return d if os.path.isdir(os.path.join(d, '.git')) else None


def repo_put(data, key):
    d = repo_dir()
    f = os.path.join(d, 'storage', 'owner-archive', key)
    if key.endswith('.lock'):  # بالمستودع ما في حجز منفصل: الرقم مأخوذ إذا نصّه موجود
        if os.path.exists(f[:-5] + '.md'): raise FileExistsError(key)
        return key
    if os.path.exists(f): raise FileExistsError(key)
    os.makedirs(os.path.dirname(f), exist_ok=True)
    open(f, 'wb').write(data)
    return key


def store_put(data, key):
    """الوسائط والنصّ الكامل ⇐ المستودع الخاصّ (B1650). التخزين owner-archive بس إذا ما في نسخة من المستودع وGMT_ARCHIVE_STORAGE=1."""
    if repo_dir(): return repo_put(data, key)
    if not os.environ.get('GMT_ARCHIVE_STORAGE'): raise StoreDown('no-repo')
    if os.environ.get('GMT_ARCHIVE_OFFLINE'): raise StoreDown('offline')
    k = os.environ.get('SUPABASE_ANON_KEY')
    if not k: sys.exit('SUPABASE_ANON_KEY غير مضبوط (المفتاح العامّ للقاعدة الرئيسية)')
    import urllib.request, urllib.error
    req = urllib.request.Request(STORE + key, data=data, method='POST', headers={
        'apikey': k, 'Authorization': 'Bearer ' + k, 'Content-Type': CT.get(os.path.splitext(key)[1].lower(), 'application/octet-stream')})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            if r.status != 200: sys.exit('فشل الرفع %s: %s' % (key, r.status))
    except urllib.error.HTTPError as e:
        body = e.read().decode('utf-8', 'replace')
        if 'Duplicate' in body or 'already exists' in body: raise FileExistsError(key)
        if e.code in (402, 429, 500, 502, 503, 504): raise StoreDown('%s %s' % (e.code, body[:120]))
        sys.exit('فشل الرفع %s: %s %s' % (key, e.code, body[:200]))
    return key


def main():
    a = argparse.ArgumentParser()
    a.add_argument('--cat', required=True, choices=list(CATS)); a.add_argument('--seq', type=int); a.add_argument('--session', required=True)
    a.add_argument('--tasks', nargs='*', default=[]); a.add_argument('--status', required=True); a.add_argument('--text-file', required=True)
    a.add_argument('--ts'); a.add_argument('--kind', default='request'); a.add_argument('--pub', nargs='*', default=[]); a.add_argument('--priv', nargs='*', default=[])
    o = a.parse_args()
    ts = o.ts or datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%S')
    text = open(o.text_file, encoding='utf-8').read().strip('\n')
    # (seq B1671) «ما بصير تنقص عند اي حد» ⇐ لصقة وصلت مقطوعة عند ٢٠٬٠٠٠ ⇐ الحالة بتقولها صراحةً
    try:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from paste_guard import cut_report
        for n, tail in cut_report(text):
            o.status += ' · ⚠️ وصلت مقطوعة بالإرسال (%d حرف) عند «…%s» — طُلب الباقي من المالك' % (n, tail[-40:])
            print('⚠️ لصقة مقطوعة (%d حرف) — اطلب الباقي من المالك فوراً' % n, file=sys.stderr)
    except ImportError:
        pass
    px = PFX.get(o.session, 'X')
    num = last_id() + 1
    down = None
    while True:  # رقم مأخوذ في المخزن ⇒ التالي (الحرف يمنع تصادم الجلستين)
        mid = 'م-%s%04d' % (px, num)
        if not down:
            try: store_put(b'reserved', 'messages/new/m%s%04d.lock' % (px, num))
            except FileExistsError: num += 1; continue
            except StoreDown as e: down = str(e); print('⚠️ التخزين الخاصّ مو متاح (%s) ⇐ الرقم من الأرشيف المحلّي والنصّ الكامل بالمستودع بس — ارفع الوسائط لاحقاً' % down, file=sys.stderr)
        meta = ['المصدر: نصّ المحادثة (أُضيف مباشرةً)']
        if o.seq is not None: meta.append('seq %d' % o.seq)
        meta.append('النوع: ' + o.kind)
        if o.tasks: meta.append('المهام: ' + ' · '.join(o.tasks))
        meta.append('**الحالة: %s**' % o.status)
        head = '### %s · %s UTC · %s\n\n%s\n\n~~~~text\n' % (mid, ts.replace('T', ' ')[:16], SNAME.get(o.session, o.session), ' · '.join(meta))
        s = head + public(text).replace('~~~~', '~ ~ ~ ~') + '\n~~~~\n'
        full = head + text + '\n~~~~\n'
        blobs = [shrink(p) for p in o.priv]
        keys = ['media/new/%s_%s_%02d%s' % (mid.replace('م-', 'm'), ts[:10], i, b[1]) for i, b in enumerate(blobs, 1)]
        fmedia = ['![](../../%s)' % k for k in keys] + ['- `%s` (في المستودع العامّ)' % x for x in o.pub]
        if fmedia: full += '\n**الوسائط:**\n\n' + '\n'.join(fmedia) + '\n'
        if down: break
        try: store_put(full.encode('utf-8'), 'messages/new/%s.md' % mid.replace('م-', 'm')); break
        except FileExistsError: num += 1
        except StoreDown as e: down = str(e); break
    media = ['![](../../%s) — `%s`' % (p, p) for p in o.pub]
    for b, key in zip(blobs, keys):
        if down:
            media.append('⏳ `%s` — ما انرفعت (التخزين واقف: %s) — الأصل عند المالك' % (key, down[:40])); continue
        try: store_put(b[0], key); media.append('🔒 `%s` — في المستودع الخاصّ' % key if repo_dir() else '🔒 `%s` — في التخزين الخاصّ `owner-archive`' % key)
        except StoreDown as e: down = str(e); media.append('⏳ `%s` — ما انرفعت (التخزين واقف)' % key)
    if media: s += '\n**الوسائط المرفقة:**\n\n' + '\n'.join('- ' + m for m in media) + '\n'
    fn, title = CATS[o.cat]
    path = os.path.join(ARCH, '%s_%s.md' % (fn, ts[:7]))
    body = open(path, encoding='utf-8').read() if os.path.exists(path) else '# %s — %s (0 رسالة)\n\n%s' % (title, ts[:7], HEAD)
    body = body.rstrip('\n') + '\n\n' + s + '\n'
    n = len(re.findall(r'^### م-[A-Z]?\d{4}', body, re.M))
    body = re.sub(r'^(# .*?)\(\d+ رسالة\)', lambda m: '%s(%d رسالة)' % (m.group(1), n), body, count=1, flags=re.M)
    open(path, 'w', encoding='utf-8').write(body)
    print(mid, os.path.relpath(path, ROOT))
    if repo_dir() and not down:
        import subprocess
        subprocess.run(['git', '-C', repo_dir(), 'add', 'storage/owner-archive'], check=False)
        print('🔒 الوسائط والنصّ الكامل بالمستودع الخاصّ (commit + push من هناك)', file=sys.stderr)


if __name__ == '__main__':
    main()
