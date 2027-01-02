#!/usr/bin/env python3
"""(سجلّ 3134 · CRIT-Y07) صور المتجر وفيديوهاته بمستودعين لحالهم — الدراسة: docs/studies/CRIT-Y07.md
   report                      الأحجام وكم رابط بدّه تبديل (قراءة بس)
   copy   images|videos <نسخة>  نسخ الملفّات لنسخة المستودع الجديد بنفس المسار (img/p/… · img/t/… · img/v/…)
   verify images|videos <نسخة>  مطابقة كلّ ملفّ بالبصمة
   live   images|videos <عنوان> كلّ ملفّ بيفتح من العنوان الجديد وبنفس الحجم
   links  images|videos <عنوان> [--apply]   تبديل الروابط (بعد live كامل بس) + نسخة رجوع بالملفّ المذكور
 • ما بيمسح ولا ملفّ من هون: المسح خطوة لحالها بعد ما المالك يشوف التقرير · الرجعة: links بالعنوان القديم --from <الجديد>"""
import datetime, hashlib, json, os, shutil, subprocess, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import img_to_site as I
ROOT, OLD = I.ROOT, I.SITE[:-len('img/p/')]
TABLES = dict(I.TABLES, gmt_offers=I.TABLES['gmt_offers'] + ['reel_url', 'targets'])   # gmt_campaigns (سطر واحد) مقفول ⇐ الجلسة بتبدّله بأداة القاعدة · السجلّات القديمة ما بتنلمس (gmt-image-guard.js بيلاقي صورتها)
KINDS = {'images': ('img/p/', 'img/t/'), 'videos': ('img/v/',)}
def files(kind):
    out = subprocess.run(['git', 'ls-files', '-z', '--'] + [d for d in KINDS[kind]], cwd=ROOT, capture_output=True).stdout.decode().split('\0')
    return [f for f in out if f and os.path.isfile(os.path.join(ROOT, f))]
size = lambda fs: sum(os.path.getsize(os.path.join(ROOT, f)) for f in fs)
def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()
def rows():
    for t, cols in TABLES.items():
        off = 0
        while True:
            a = I.rq(I.MAIN, 'GET', f'{t}?select=id,{",".join(cols)}&order=id&limit=1000&offset={off}')
            for r in a: yield t, r
            if len(a) < 1000: break
            off += 1000
def swap(kind, old, new):
    pre = tuple(old + d for d in KINDS[kind])
    def g(x):
        if x.startswith(pre): return new + x[len(old):]
        m = kind == 'videos' and x.startswith('http') and ' ' not in x and I.SOCIAL.search(x)      # رابط إنستغرام وفيديوه عنّا
        return f'{new}img/v/{m.group(1)}.mp4' if m and os.path.isfile(f'{ROOT}/img/v/{m.group(1)}.mp4') else x
    return g
def changes(g):
    for t, r in list(rows()):
        d = {k: I.walk(v, g) for k, v in r.items() if k != 'id'}
        d = {k: v for k, v in d.items() if v != r[k]}
        if d: yield t, r, d
def report():
    for k in KINDS:
        fs = files(k); n = sum(1 for _ in changes(swap(k, OLD, 'x://')))
        print(f'{k}: {len(fs)} ملفّ · {size(fs)/1048576:.0f}MB · أسطر بالقاعدة بدّها تبديل {n}')
    al = subprocess.run(['git', 'ls-files', '-z'], cwd=ROOT, capture_output=True).stdout.decode().split('\0')
    print(f'الموقع كلّه: {size([f for f in al if f and os.path.isfile(os.path.join(ROOT, f))])/1048576:.0f}MB')
def copy(kind, dst):
    if not os.path.isdir(os.path.join(dst, '.git')): sys.exit('⛔ المسار مو نسخة مستودع: ' + dst)
    n = 0
    for f in files(kind):
        a, b = os.path.join(ROOT, f), os.path.join(dst, f)
        if os.path.exists(b) and os.path.getsize(a) == os.path.getsize(b) and sha(a) == sha(b): continue
        os.makedirs(os.path.dirname(b), exist_ok=True); shutil.copyfile(a, b); n += 1
    open(os.path.join(dst, '.nojekyll'), 'a').close(); print(f'📦 انتسخ {n} ملفّ'); return 0
def verify(kind, dst):
    bad = [f for f in files(kind) if not os.path.exists(os.path.join(dst, f)) or sha(os.path.join(ROOT, f)) != sha(os.path.join(dst, f))]
    print(f'🔎 مطابق {len(files(kind)) - len(bad)} · ناقص أو مختلف {len(bad)}', *bad[:5], sep='\n   ' if bad else ''); return len(bad)
def live(kind, base):
    def one(f):
        try:
            with urllib.request.urlopen(urllib.request.Request(base + urllib.parse.quote(f), method='HEAD'), timeout=30) as r:
                return r.status == 200 and int(r.headers.get('Content-Length') or -1) == os.path.getsize(os.path.join(ROOT, f))
        except Exception: return False
    fs = files(kind)
    with ThreadPoolExecutor(12) as P: bad = [f for f, ok in zip(fs, P.map(one, fs)) if not ok]
    print(f'🌐 شغّال من العنوان الجديد {len(fs) - len(bad)} من {len(fs)}', *bad[:5], sep='\n   ' if bad else ''); return len(bad)
def links(kind, base, old, apply):
    g = swap(kind, old, base); todo = list(changes(g)); s = I.store() or {}
    sd = {k: I.walk(v, g) for k, v in s.items() if isinstance(v, (list, dict))}; sd = {k: v for k, v in sd.items() if v != s[k]}
    print(f'🔗 أسطر بدّها تبديل {len(todo)} · حقول المتجر {len(sd)}')
    if not apply: return 0
    if live(kind, base): print('⛔ في ملفّات لسّا ما بتفتح من العنوان الجديد — ما بدّلت شي'); return 1
    back = f'/tmp/media_links_before_{kind}_{datetime.datetime.now():%Y%m%d_%H%M%S}.json'
    json.dump({'rows': [[t, r] for t, r, _ in todo], 'store': {k: s[k] for k in sd}}, open(back, 'w'), ensure_ascii=False); print('💾 نسخة الرجوع:', back)
    n = bad = 0
    for t, r, d in todo:      # السطر من جديد قبل الكتابة: ما منمحي تعديل حدا عم يشتغل عليه هلّق
        try:
            c = I.rq(I.MAIN, 'GET', f'{t}?select={",".join(d)}&id=eq.{r["id"]}')[0]; d = {k: I.walk(c[k], g) for k in d if I.walk(c[k], g) != c[k]}
            if d: I.rq(I.MAIN, 'PATCH', f'{t}?id=eq.{r["id"]}', d); n += 1
        except Exception as e: bad += 1; print('  ⚠', t, r['id'], str(e)[:80])
    ok = 1
    if sd:
        sd['updated_at'] = datetime.datetime.now(datetime.timezone.utc).isoformat()
        ok = len(I.rq(I.STORE, 'PATCH', 'gmt_store?id=eq.1&updated_at=eq.' + urllib.parse.quote(s['updated_at']), sd, 'return=representation') or [])
        if not ok: print('  ⚠ المتجر تعدّل بنفس اللحظة — أعد الأمر')
    print(f'✅ تبدّل {n} سطر · المتجر {"تمام" if ok else "لأ"} · مشاكل {bad}'); return bad + (0 if ok else 1)
if __name__ == '__main__':
    a = sys.argv[1:]; ap = '--apply' in a
    old = a[a.index('--from') + 1] if '--from' in a else OLD
    if not a or a[0] == 'report': report()
    elif a[0] in ('copy', 'verify', 'live', 'links') and len(a) > 2 and a[1] in KINDS:
        if a[0] in ('live', 'links') and not (a[2].startswith('https://') and a[2].endswith('/')): sys.exit('⛔ العنوان لازم يبلّش بـhttps:// ويخلص بـ/')
        sys.exit(1 if (links(a[1], a[2], old, ap) if a[0] == 'links' else {'copy': copy, 'verify': verify, 'live': live}[a[0]](a[1], a[2])) else 0)
    else: sys.exit(__doc__)
