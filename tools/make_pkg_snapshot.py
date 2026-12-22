#!/usr/bin/env python3
"""(seq B1625 · B1616) نسخة الباقات العامّة p/packages.json — المتجر بيقراها لمّا القاعدة الرئيسية ما بتردّ،
وصفحات المشاركة p/k_<id>.html (صورة الباقة بالإنستغرام/الواتساب) بتنبنى منها.
بس الحقول اللي المتجر أصلاً بيعرضها للزبون (اسم · وصف · صور · سعر · مكوّنات · روابطها) — بلا ملاحظات داخلية.
التشغيل (بعد أيّ تعديل على الباقات، ومع كلّ نشر):
  SUPABASE_ANON_KEY=… python3 tools/make_pkg_snapshot.py && node tools/make_share_pages.js --packages-only
"""
import json, os, re, sys, urllib.request, datetime
URL = 'https://ysawzwtmodkqqbqoiojj.supabase.co/rest/v1/'
KEY = os.environ.get('SUPABASE_ANON_KEY') or sys.exit('SUPABASE_ANON_KEY ناقص')
KEEP_T = ('store', 'cats', 'own', 'rank', 'mode', 'value', 'pos', 'was')
def get(q):
    r = urllib.request.Request(URL + q, headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY})
    with urllib.request.urlopen(r, timeout=30) as f: return json.load(f)
def items(o):
    a = o.get('products')
    if isinstance(a, str):
        try: a = json.loads(a)
        except Exception: a = []
    out = []
    for x in a or []:
        if not isinstance(x, dict) or x.get('id') is None: continue
        d = {'id': str(x['id']), 'name': str(x.get('name') or ''), 'qty': max(1, int(x.get('qty') or 1))}
        if x.get('price') is not None: d['price'] = x['price']
        if x.get('image_url'): d['image_url'] = x['image_url']
        out.append(d)
    return out
now = datetime.datetime.utcnow().isoformat()
rows = get('gmt_offers?offer_type=eq.bundle&is_active=eq.true&select=id,name,description,image_url,images,reel_url,offer_price,original_price,ends_at,created_at,targets,products&order=created_at.desc')
offers = []
for o in rows:
    t = o.get('targets')
    if isinstance(t, str):
        try: t = json.loads(t)
        except Exception: t = {}
    t = t if isinstance(t, dict) else {}
    if t.get('store') is not True or (o.get('ends_at') and o['ends_at'] < now): continue
    offers.append({'id': o['id'], 'name': o['name'], 'description': o.get('description'), 'images': o.get('images') or [], 'image_url': o.get('image_url'),
                   'reel_url': o.get('reel_url'), 'offer_price': o.get('offer_price'), 'original_price': o.get('original_price'), 'ends_at': o.get('ends_at'),
                   'created_at': o.get('created_at'), 'offer_type': 'bundle', 'is_active': True, 'targets': {k: t[k] for k in KEEP_T if k in t}, 'products': items(o)})
ids = sorted({x['id'] for o in offers for x in o['products']})
prods = []
for i in range(0, len(ids), 80):
    for p in get('products?id=in.(' + ','.join(ids[i:i + 80]) + ')&select=id,price,image_url,store_url'):
        m = re.search(r'#product=([^&\s]+)', str(p.get('store_url') or ''))
        prods.append({'id': p['id'], 'price': p.get('price'), 'image_url': p.get('image_url'), 'sid': m.group(1) if m else None})
# (CAT-F01) «قبل العرض» بصفحات المشاركة = الرقم اللي كتبه المدير (targets.was) ⇐ وإلا مجموع أسعار القطع اليوم إذا كلّها معروفة ⇐ وإلا المحفوظ (نفس GMTPackages.wasOf)
LIVE = {p['id']: float(p.get('price') or 0) for p in prods}
def was_of(o):
    w = o['targets'].get('was')
    if isinstance(w, (int, float)) and w > 0: return round(w, 2)
    pr = [(LIVE.get(x['id']) or float(x.get('price') or 0), x['qty']) for x in o['products']]
    return round(sum(a * q for a, q in pr), 2) if pr and all(a > 0 for a, _ in pr) else o.get('original_price')
for o in offers: o['original_price'] = was_of(o)
out = {'v': 1, 'made': now + 'Z', 'src': 'gmt_offers (bundle · فعّالة · بالمتجر) + products', 'offers': offers, 'products': prods}
p = os.path.join(os.path.dirname(__file__), '..', 'p', 'packages.json')
json.dump(out, open(p, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(f'p/packages.json: {len(offers)} باقة · {len(prods)} منتج')
