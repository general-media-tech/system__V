#!/usr/bin/env python3
"""(seq B1626–B1627 · SH-DB2) تخفيف تخزين القاعدة الرئيسية — صور products-images اللي:
   ① ما في جدول حيّ بيستعملها (products · gmt_offers · stock_transfer_items · gmt_buy_plan_items · stock_counts)
   ② ونسختها محفوظة بالموقع (img/p/<نفس الاسم> بـgit)
   ⇐ حذفها ما بيضيّع شي. (قياس ٩ ك١: 2070 ملفّ ≈ 380MB)

الاستعمال (بعد ما ترجع خدمة التخزين):
   SUPABASE_KEY=… python3 tools/storage/cleanup_mirrored.py            # تقرير بس (ما بيحذف)
   SUPABASE_KEY=… python3 tools/storage/cleanup_mirrored.py --apply    # حذف — بموافقة المالك المكتوبة فقط

الأمان:
 - أيّ جدول حيّ ما انقرا ⇐ إيقاف (ما منحذف شي على معلومات ناقصة).
 - الملفّ لازم يكون موجود بـgit ls-files img/p/<name> وحجمه > 0.
 - قائمة المحذوف بتنكتب قبل الحذف بـdata/storage_cleanup/<التاريخ>.json (أسماء وأحجام بس).
 - owner-archive ما بيلمسه أبداً (قاعدة المالك seq 1624: «حافظ على البرومبتات القديمة»).
"""
import json, os, subprocess, sys, time, urllib.request, urllib.error, datetime, re

URL = 'https://ysawzwtmodkqqbqoiojj.supabase.co'
BUCKET = 'products-images'
LIVE = ['products', 'gmt_offers', 'stock_transfer_items', 'gmt_buy_plan_items', 'stock_counts']
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KEY = os.environ.get('SUPABASE_KEY') or os.environ.get('SUPABASE_ANON_KEY') or ''


def req(method, path, body=None):
    h = {'apikey': KEY, 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'}
    r = urllib.request.Request(URL + path, method=method, headers=h,
                               data=None if body is None else json.dumps(body).encode())
    with urllib.request.urlopen(r, timeout=60) as f:
        return json.loads(f.read() or b'null')


def live_refs():
    refs, counts = set(), {}
    rx = re.compile(r'products-images/([^"\\ ?]+)')
    for t in LIVE:
        off = 0
        while True:
            rows = req('GET', f'/rest/v1/{t}?select=*&limit=1000&offset={off}')
            if not isinstance(rows, list):
                raise SystemExit(f'⛔ ما قدرت اقرا {t} — إيقاف')
            for r in rows:
                refs.update(rx.findall(json.dumps(r, ensure_ascii=False)))
            counts[t] = counts.get(t, 0) + len(rows)
            if len(rows) < 1000:
                break
            off += 1000
    print('صفوف مقروءة:', counts)
    if counts.get('products', 0) < 100:   # صلاحيات ناقصة (RLS) ⇐ مراجع ناقصة ⇐ خطر حذف مستعمل
        raise SystemExit('⛔ صفوف المنتجات قليلة بشكل مريب — إيقاف (استعمل مفتاح بصلاحية قراءة كاملة)')
    return refs


def list_all(prefix=''):
    out, off = [], 0
    while True:
        items = req('POST', f'/storage/v1/object/list/{BUCKET}',
                    {'prefix': prefix, 'limit': 1000, 'offset': off, 'sortBy': {'column': 'name', 'order': 'asc'}})
        for it in items:
            name = (prefix + '/' if prefix else '') + it['name']
            if it.get('id') is None:          # مجلّد
                out += list_all(name)
            else:
                out.append((name, int((it.get('metadata') or {}).get('size') or 0)))
        if len(items) < 1000:
            break
        off += 1000
    return out


def main():
    apply = '--apply' in sys.argv
    if not KEY:
        raise SystemExit('⛔ لازم SUPABASE_KEY بالبيئة')
    mirror = set(subprocess.check_output(['git', 'ls-files', 'img/p'], cwd=ROOT, text=True).split('\n'))
    try:
        refs = live_refs()
        objs = list_all()
    except urllib.error.HTTPError as e:
        raise SystemExit(f'⛔ الخدمة لسّا مقيّدة/خطأ ({e.code}) — ما انعمل شي')
    cand = []
    for name, size in objs:
        p = 'img/p/' + name
        if name in refs or p not in mirror:
            continue
        if not os.path.isfile(os.path.join(ROOT, p)) or os.path.getsize(os.path.join(ROOT, p)) == 0:
            continue
        cand.append({'name': name, 'bytes': size})
    mb = sum(c['bytes'] for c in cand) / 1048576
    print(f'الكلّ {len(objs)} · مستعمل {len(refs)} · مرشّح للحذف (إله نسخة بالموقع) {len(cand)} ≈ {mb:.0f}MB')
    if not apply:
        print('تقرير بس — للحذف: --apply (بموافقة المالك)')
        return
    d = os.path.join(ROOT, 'data', 'storage_cleanup')
    os.makedirs(d, exist_ok=True)
    stamp = datetime.datetime.utcnow().strftime('%Y-%m-%dT%H%M')
    with open(os.path.join(d, f'{stamp}.json'), 'w', encoding='utf-8') as f:
        json.dump({'at': stamp, 'bucket': BUCKET, 'reason': 'SH-DB2 · نسخة بالموقع img/p', 'files': cand}, f, ensure_ascii=False, indent=0)
    done = 0
    for i in range(0, len(cand), 100):
        batch = [c['name'] for c in cand[i:i + 100]]
        req('DELETE', f'/storage/v1/object/{BUCKET}', {'prefixes': batch})
        done += len(batch)
        print(f'  حُذف {done}/{len(cand)}')
        time.sleep(0.5)
    print('✅ خلص — القائمة محفوظة بـdata/storage_cleanup/')


if __name__ == '__main__':
    main()
