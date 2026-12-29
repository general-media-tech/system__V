#!/usr/bin/env python3
"""(seq 2777 · CRIT-D12) «ما بدي صور على القاعدة أبداً، الصور كلّها على GitHub» — لحاله مع كلّ نشر (scripts/release.py):
   fetch    صورة منتج انرفعت للتخزين وفي سطر حيّ بيستعملها ⇒ نسخة طبق الأصل بـimg/p (بلا ضغط — قرار seq 589)
   relink   بعد ما الموقع الحيّ يعرضها فعلاً (200 وبنفس الحجم) ⇒ الرابط بالجرد والمتجر والعروض والنقل والخطط بيصير رابط الموقع
   بلا أمر  تقرير بس
 • ما بيمسح شي من التخزين (المسح بموافقة المالك بس) · الأصل محفوظ كمان بالمستودع الخاصّ (dbmove/bucket_backup.py)
 • فواتير الشراء والجرد القديمة ما بتنلمس روابطها (سجلّ تاريخي) — gmt-image-guard.js بيعرض نسخة الموقع إذا الأصل راح
 • الرجعة: نفس المسار بالضبط ⇒ <تخزين>/products-images/X ⟷ <الموقع>/img/p/X"""
import json, os, re, subprocess, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://general-media-tech.github.io/system__V/img/p/'
LIMIT = 960 * 1048576          # GitHub Pages: ١GB للموقع كلّه
IMG = re.compile(r'\.(jpe?g|png|webp|avif|gif)$', re.I)
def cfg(n):
    c = open(ROOT + '/gmt-config.js', encoding='utf8').read(); b = c[c.index(n + ': {'):]
    return re.search(r"url:\s*'([^']+)'", b).group(1), re.search(r"key:\s*'([^']+)'", b).group(1)
MAIN, STORE = cfg('MAIN'), cfg('STORE')
BUCKETS = [(re.compile(r'^https://ysawzwtmodkqqbqoiojj\.supabase\.co/storage/v1/object/public/products-images/([^?#]+)'), ''),
           (re.compile(r'^https://tupldwylzrkjzqtaiscv\.supabase\.co/storage/v1/object/public/gmt-images/([^?#]+)'), 's/')]
if MAIN[0] not in 'https://ysawzwtmodkqqbqoiojj.supabase.co': BUCKETS.append((re.compile('^' + re.escape(MAIN[0]) + r'/storage/v1/object/public/products-images/([^?#]+)'), ''))
def rel(u):
    for rx, pre in BUCKETS:
        m = rx.match(u) if isinstance(u, str) else None
        if m and IMG.search(m.group(1)):
            p = urllib.parse.unquote(m.group(1))
            if '..' in p or p.startswith('/'): return None
            return pre + '/'.join('x' + s if s[:1] in '_.' else s for s in p.split('/'))   # Pages بيتجاهل الأسماء اللي بتبلّش بـ_ أو .
def rq(db, m, p, body=None, prefer='return=minimal'):
    r = urllib.request.Request(db[0] + '/rest/v1/' + p, method=m, data=None if body is None else json.dumps(body).encode(),
        headers={'apikey': db[1], 'Authorization': 'Bearer ' + db[1], 'Content-Type': 'application/json', 'Prefer': prefer, 'x-gmt-reason': 'img-to-site'})
    with urllib.request.urlopen(r, timeout=60) as f: b = f.read()
    return json.loads(b) if b[:1] in (b'[', b'{') else None
def walk(o, f):
    if isinstance(o, dict): return {k: walk(v, f) for k, v in o.items()}
    if isinstance(o, list): return [walk(v, f) for v in o]
    return f(o) if isinstance(o, str) else o
TABLES = {'products': ['image_url', 'images', 'images_hidden'], 'gmt_offers': ['image_url', 'images', 'products'], 'stock_transfer_items': ['image_url'], 'gmt_buy_plan_items': ['image_url']}
def rows():
    for t, cols in TABLES.items():
        off = 0
        while True:
            a = rq(MAIN, 'GET', f'{t}?select=id,{",".join(cols)}&order=id&limit=1000&offset={off}')
            for r in a: yield t, r
            if len(a) < 1000: break
            off += 1000
def store(): return (rq(STORE, 'GET', 'gmt_store?id=eq.1&select=*') or [None])[0]
def wanted():
    u = {}; f = lambda x: (u.__setitem__(x, rel(x)) if rel(x) else None, x)[1]
    for _, r in rows(): walk(r, f)
    s = store(); s and walk({k: v for k, v in s.items() if isinstance(v, (list, dict))}, f)
    return u
def fetch(u):
    need = {x: p for x, p in u.items() if not os.path.exists(f'{ROOT}/img/p/{p}')}
    tot = sum(os.path.getsize(os.path.join(ROOT, f)) for f in subprocess.run(['git', 'ls-files', '-z'], cwd=ROOT, capture_output=True).stdout.decode().split('\0') if f and os.path.isfile(os.path.join(ROOT, f)))
    def one(it):
        x, p = it
        try:
            with urllib.request.urlopen(urllib.parse.quote(urllib.parse.unquote(x), safe=':/'), timeout=60) as r: b, n = r.read(), r.headers.get('Content-Length')
            if len(b) < 100 or (n and int(n) != len(b)): return 0
        except Exception: return 0
        return (p, b)
    got = 0; new = []
    with ThreadPoolExecutor(6) as P:
        for z in P.map(one, need.items()):
            if not z: continue
            if tot + len(z[1]) > LIMIT: print('⚠️ الموقع قرّب من حدّ GitHub (١GB) — وقفت النقل'); break
            f = f'{ROOT}/img/p/{z[0]}'; os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'wb').write(z[1]); tot += len(z[1]); got += 1; new.append(f)
    big = [f for f in new if re.search(r'\.(jpe?g|png)$', f, re.I)]   # (CRIT-Y06) الجديدة الكبيرة بتتصغّر قبل ما تنشر
    if big: print('   ' + subprocess.run([sys.executable, 'tools/slim_images.py', '--apply'] + [os.path.relpath(f, ROOT) for f in big], cwd=ROOT, capture_output=True, text=True, timeout=120).stdout.strip())
    print(f'🖼️ صور انسحبت للموقع: {got} من {len(need)} · حجم الموقع {tot/1048576:.0f}MB'); return got
SOCIAL = re.compile(r'(?:instagram\.com/(?:[^/?#]+/)?(?:p|reels?|tv)/|tiktok\.com/[^?#]*/video/|facebook\.com/(?:reel/|watch/?\?v=)|fb\.watch/)([A-Za-z0-9_-]+)', re.I)
def videos():
    """(seq 3087 «الفيديو عم يطلع من الإنستغرام مو كأنه جوّا المتجر») رابط إنستغرام بمنتج أو باقة وما إله نسخة عنّا ⇒ بننزّلها لـimg/v؛
    ما نزلت ⇒ بنقولها بصوت عالي (بدّها ملفّ الفيديو من المالك ⇐ tools/host_video.sh). الرابط بيتحوّل بـrelink بعد ما تبيّن بالموقع."""
    s = store() or {}; miss = {}
    for t in list(s.get('products') or []) + [{'name': r.get('name'), 'video_url': r.get('reel_url')} for r in rq(MAIN, 'GET', 'gmt_offers?is_active=eq.true&select=name,reel_url') or []]:
        m = SOCIAL.search(str(t.get('video_url') or ''))
        if m and not os.path.exists(f'{ROOT}/img/v/{m.group(1)}.mp4'): miss[m.group(1)] = (t.get('name'), t['video_url'].split('?')[0])
    for k, (n, u) in miss.items():
        r = subprocess.run(['bash', 'tools/host_video.sh', u, k], cwd=ROOT, capture_output=True, text=True, timeout=150)
        ok = r.returncode == 0 and os.path.exists(f'{ROOT}/img/v/{k}.mp4')
        print(f'🎬 {n}: ' + ('نزل الفيديو لعنّا' if ok else 'فيديوه لسّا من إنستغرام وما نزل — اطلب ملفّ الفيديو من المالك وشغّل: tools/host_video.sh <الملفّ> ' + k))
    return miss
def home():
    """نسخة المتجر الخفيفة مع الموقع ⇒ المتجر بيفتح حتى لو القاعدتين واقفين (seq 2784)"""
    try:
        with urllib.request.urlopen(MAIN[0] + '/storage/v1/object/public/products-images/store/home.json?t=' + str(int(__import__('time').time())), timeout=40) as r: b = r.read()
        d = json.loads(b)
        if len(d.get('products') or []) > 100 and d.get('__light'): open(ROOT + '/data/store_home.json', 'wb').write(b)
    except Exception as e: print('⚠ نسخة المتجر ما تجدّدت:', str(e)[:80])
def vlive(k):
    f = f'{ROOT}/img/v/{k}.mp4'
    if not os.path.exists(f): return False
    try:
        with urllib.request.urlopen(urllib.request.Request(SITE.replace('/img/p/', '/img/v/') + k + '.mp4', method='HEAD'), timeout=30) as r: return r.status == 200 and int(r.headers.get('Content-Length') or -1) == os.path.getsize(f)
    except Exception: return False
def relink(u):
    def live(it):
        x, p = it; f = f'{ROOT}/img/p/{p}'
        if not os.path.exists(f): return None
        s = SITE + urllib.parse.quote(p)
        try:
            with urllib.request.urlopen(urllib.request.Request(s, method='HEAD'), timeout=30) as r: return (x, s) if r.status == 200 and int(r.headers.get('Content-Length') or -1) == os.path.getsize(f) else None
        except Exception: return None
    with ThreadPoolExecutor(12) as P: mp = dict(z for z in P.map(live, u.items()) if z)
    g = lambda x: mp.get(x, x); n = bad = 0
    for t, r in list(rows()):
        d = {k: walk(v, g) for k, v in r.items() if k != 'id'}; d = {k: v for k, v in d.items() if v != r[k]}
        if not d: continue
        try:      # السطر من جديد قبل الكتابة: ما منمحي تعديل حدا عم يشتغل عليه هلّق
            c = rq(MAIN, 'GET', f'{t}?select={",".join(d)}&id=eq.{r["id"]}')[0]; d = {k: walk(c[k], g) for k in d if walk(c[k], g) != c[k]}
            if d: rq(MAIN, 'PATCH', f'{t}?id=eq.{r["id"]}', d); n += 1
        except Exception as e: bad += 1; print('  ⚠', t, r['id'], str(e)[:80])
    s = store(); sn = 0
    if s:
        vid = lambda x: (lambda m: SITE.replace('/img/p/', '/img/v/') + m.group(1) + '.mp4' if m and x.startswith('http') and ' ' not in x and vlive(m.group(1)) else g(x))(SOCIAL.search(x))
        d = {k: walk(v, vid if k == 'products' else g) for k, v in s.items() if isinstance(v, (list, dict))}; d = {k: v for k, v in d.items() if v != s[k]}
        if d:
            json.dump(s, open('/tmp/gmt_store_before.json', 'w'), ensure_ascii=False)
            import datetime
            d['updated_at'] = datetime.datetime.now(datetime.timezone.utc).isoformat()
            sn = len(rq(STORE, 'PATCH', 'gmt_store?id=eq.1&updated_at=eq.' + urllib.parse.quote(s['updated_at']), d, 'return=representation') or [])
    if sn: subprocess.run(['node', 'tools/store_home_publish.js'], cwd=ROOT, capture_output=True, timeout=60)   # النسخة الخفيفة كمان بالروابط الجديدة
    if n: rq(MAIN, 'POST', 'gmt_audit', {'actor': 'النظام', 'page': 'tools', 'action': 'img_to_site', 'entity': 'products', 'field': 'image_url', 'new_value': f'{n} سطر · {len(mp)} صورة صارت من الموقع', 'reason': 'المالك seq 2777: الصور كلّها على GitHub'})
    print(f'🔗 روابط تحوّلت للموقع: {n} سطر · المتجر {sn} · مشاكل {bad} · صور جاهزة {len(mp)}/{len(u)}'); return bad
if __name__ == '__main__':
    m = sys.argv[1] if len(sys.argv) > 1 else ''; U = wanted()
    if m == 'fetch':
        try: videos()
        except Exception as e: print('⚠ الفيديوهات ما انفحصت:', str(e)[:80])
        home(); fetch(U)
    elif m == 'videos': videos()
    elif m == 'relink': sys.exit(1 if relink(U) else 0)
    else: print(f'روابط تخزين بالأسطر الحيّة: {len(U)} · موجودة بالموقع: {sum(os.path.exists(f"{ROOT}/img/p/{p}") for p in U.values())}')
