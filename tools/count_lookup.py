#!/usr/bin/env python3
"""جرد بالمحادثات ⇐ مطابقة كلّ سطر مع منتجاتنا + الكمّية قبل التفريغ + فاتورة الشراء (المالك seq A1735).

حرفياً: «فرغلي نقطة حلب تماما … هلا راح اعطيك انا محادثات للجرد الموجود في المستودع وراح تنزله …
ايضا من الجرد مو لازم يطلع لي ايضا انا فاتوره شراء المنتج معا بلاقيها مثلا كف اضاءه ما من هذا موجود في فاتوره شراء صينيه من ليديا اول فاتورة»

الاستعمال (قراءة بس — ما بيكتب شي):
  SUPABASE_ANON_KEY=… python3 tools/count_lookup.py <ملفّ.txt> [--zero TRF-00034] [--branch haleb] [--json]
  كلّ سطر بالملفّ: «الاسم أو الباركود  الكمّية» (الكمّية آخر رقم بالسطر · بلا رقم = 1)

لكلّ سطر بيطلع:
  • أقرب ٣ منتجات (بالاسم · الأسماء البديلة · الباركود) مع درجة التطابق
  • «قبل التفريغ»: الكمّية بفاتورة إعادة الإنشاء (--zero) ⇐ للمقارنة: المعدود − قبل = زايد/ناقص
  • فواتير الشراء اللي فيها المنتج (الرقم · المورّد · التاريخ · الكمّية) من items_snapshot — بلا أسعار (المستودع عامّ)
السطر الملتبس (التطابق ضعيف أو منتجين قريبين) ⇐ «❓ تأكيد» — ما منخمّن (الملحق «و»: لا اختراع).
بعد موافقة المالك: الأسطر بتنضاف لفاتورة تسوية معلّقة (rebuild ⇐ الفرع) والمخزون بيدخل عند الاستلام — PB-A34.
"""
import json, os, re, sys, urllib.parse, urllib.request

BASE = 'https://ysawzwtmodkqqbqoiojj.supabase.co/rest/v1/'
AR_NORM = str.maketrans({'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ة': 'ه', 'ى': 'ي', 'ؤ': '', 'ئ': '', 'ء': ''})   # «اضاءه» = «اضائة»


def get(path):
    k = os.environ.get('SUPABASE_ANON_KEY')
    if not k:
        sys.exit('SUPABASE_ANON_KEY غير مضبوط')
    out, off = [], 0
    while True:
        req = urllib.request.Request(BASE + path + ('&' if '?' in path else '?') + f'limit=1000&offset={off}',
                                     headers={'apikey': k, 'Authorization': 'Bearer ' + k})
        with urllib.request.urlopen(req, timeout=60) as r:
            page = json.loads(r.read())
        out += page
        if len(page) < 1000:
            return out
        off += 1000


def norm(s):
    s = str(s or '').lower().translate(AR_NORM)
    s = re.sub(r'[ً-ْ]', '', s)
    s = re.sub(r'(\d)[.,٫](\d)', r'\1p\2', s)          # «2.1» كلمة وحدة (مو 2 و1)
    s = re.sub(r'(\d)([؀-ۿ])', r'\1 \2', s)             # «2.1م» ⇐ «2.1 م»
    return re.sub(r'[^0-9a-z؀-ۿ]+', ' ', s).strip()


def toks(s):
    return set(t for t in norm(s).split() if len(t) > 1 or t.isdigit())


def score(q, p):
    if q['code'] and q['code'] == str(p.get('barcode') or ''):
        return 1.0
    qt = q['toks']
    if not qt:
        return 0
    best = 0
    for name in [p.get('name')] + list(p.get('_alts') or []):
        nt = toks(name)
        if not nt:
            continue
        inter = len(qt & nt)
        # الأرقام والموديلات (60 · 700d · lp e6) أهمّ من الكلمات العامّة
        num_q = {t for t in qt if re.search(r'\d', t)}
        if num_q and not (num_q & nt):
            inter *= 0.4
        best = max(best, inter / max(len(qt), 1) * 0.7 + inter / max(len(nt), 1) * 0.3)
    return best


def parse_lines(text):
    rows = []
    for raw in text.splitlines():
        line = raw.strip()
        if not line or line.startswith('#'):
            continue
        m = re.search(r'(?:[x×*]\s*)?(\d+)\s*(?:قطع[ةه]?|حب[ةه]|pcs)?\s*$', line)
        qty = int(m.group(1)) if m else 1
        name = line[:m.start()].strip(' -:·,') if m else line
        if not name:   # السطر رقم بس (باركود)
            name, qty = line, 1
        code = name if re.fullmatch(r'\d{8,14}', name) else ''
        rows.append({'raw': raw, 'name': name, 'qty': qty, 'code': code, 'toks': toks(name)})
    return rows


def main():
    a = sys.argv[1:]
    if not a or a[0].startswith('-'):
        sys.exit(__doc__)
    zero = a[a.index('--zero') + 1] if '--zero' in a else 'TRF-00034'
    branch = a[a.index('--branch') + 1] if '--branch' in a else 'haleb'
    rows = parse_lines(open(a[0], encoding='utf-8').read())

    prods = get(f'products?select=id,name,barcode,alt_names,{branch}')
    for p in prods:
        al = p.get('alt_names') or []
        p['_alts'] = al if isinstance(al, list) else [x for x in re.split(r'[,،\n|]', str(al)) if x.strip()]
    tr = get('branch_stock_transfers?select=id&transfer_number=eq.' + urllib.parse.quote(zero))
    before = {}
    if tr:
        for it in get('stock_transfer_items?select=product_id,qty&transfer_id=eq.' + tr[0]['id']):
            before[str(it['product_id'])] = before.get(str(it['product_id']), 0) + (it['qty'] or 0)
    buys = {}
    for inv in get('import_log?select=inv_number,inv_type,supplier,inv_date,status,items_snapshot&order=inv_date.asc'):
        snap = inv.get('items_snapshot') or []
        if isinstance(snap, str):
            try:
                snap = json.loads(snap)
            except Exception:
                snap = []
        for it in snap if isinstance(snap, list) else []:
            pid = str((it or {}).get('id') or '')
            if pid:
                L = buys.setdefault(pid, [])
                same = next((b for b in L if b['inv'] == inv['inv_number']), None)   # نفس المنتج أكتر من سطر بالفاتورة ⇐ سطر واحد «×n»
                if same:
                    same['qty'] = (same['qty'] or 0) + (it.get('qty') or 0); same['lines'] += 1
                else:
                    L.append({'inv': inv['inv_number'], 'type': inv.get('inv_type'), 'supplier': inv.get('supplier'),
                              'date': inv.get('inv_date'), 'status': inv.get('status'), 'qty': it.get('qty'), 'lines': 1})

    out = []
    for r in rows:
        cand = sorted(((score(r, p), p) for p in prods), key=lambda x: -x[0])[:3]
        top = cand[0] if cand else (0, None)
        sure = top[0] >= 0.75 and (len(cand) < 2 or top[0] - cand[1][0] >= 0.15)
        rec = {'line': r['raw'].strip(), 'qty': r['qty'], 'sure': sure,
               'cands': [{'id': p['id'], 'name': p['name'], 'score': round(s, 2), 'before': before.get(str(p['id']), 0),
                          'buys': buys.get(str(p['id']), [])} for s, p in cand if s > 0.2]}
        out.append(rec)

    if '--json' in a:
        print(json.dumps(out, ensure_ascii=False, indent=1))
        return
    for rec in out:
        c = rec['cands']
        head = '✅' if rec['sure'] else '❓ تأكيد'
        print(f"\n{head}  «{rec['line']}»  ⇐ معدود {rec['qty']}")
        for i, x in enumerate(c):
            d = rec['qty'] - x['before']
            diff = 'مطابق' if d == 0 else (f'زايد +{d}' if d > 0 else f'ناقص {d}')
            print(f"   {'→' if i == 0 else ' '} {x['name']}  (تطابق {x['score']}) · قبل التفريغ {x['before']} · {diff}")
            for b in x['buys'][:4] if i == 0 else []:
                print(f"       🧾 {b['inv']} · {b['supplier'] or '—'} · {b['date'] or '—'} · كمّية {b['qty']}{' (' + str(b['lines']) + ' سطور)' if b['lines'] > 1 else ''} · {b['status']}")
            if i == 0 and not x['buys']:
                print('       🧾 ما لقينا فاتورة شراء فيها هالمنتج')
        if not c:
            print('   ⛔ ولا منتج قريب ⇐ منتج جديد؟ (تعريف بعد تأكيدك)')


if __name__ == '__main__':
    main()
