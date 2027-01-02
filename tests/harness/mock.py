import json, re, uuid, sys, itertools
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit, parse_qsl, unquote
DB = {}; SEQ = itertools.count(1)
MISSING = {'nonexistent_tbl'}   # (TASK-0317) gmt_reservations صارت موجودة في القاعدة الوهمية
# (TASK-0179) كالقاعدة الحقيقية: لكلّ صفٍّ أعمدة الجدول كلّها (الغائب null) — الأوردرات تكتشف أعمدتها من صفٍّ واحد (بلا receipt_img)
SCHEMA = {'gmt_orders': ('id,name,phone,address,product,qty,price,branch,status,tracking_number,shipped_at,notes,created_at,updated_at,items_json,'
                         'shipping_company,serial_code,linked_invoice_id,is_locked,prepared_by,prepared_at,prepared_branch,entered_by,invoice_id,'
                         'invoice_number,tg_msg_id,tg_chat_id,created_by,updated_by,deleted_by,deleted_at,is_deleted,coupon,items,order_number,'
                         'receipt_img,receipt_at,collect_amount,notified_new_at,notified_ship_at,notified_arrival_at,ship_from_office,transfer_state,'
                         'transfer_at,transfer_invoice_no,delivered_at,receipt_meta,frozen_at,freeze_info,notified_goods_at').split(',')}   # (TASK-0316) أعمدة التجميد
try:
    DB_CHECKS = __import__('json').load(open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), 'db_checks.json'), encoding='utf-8')).get('checks', {})
except Exception:
    DB_CHECKS = {}
CALLS = []
OPTS = {'unique_invoices': True, 'drop_reply': [], 'fail_post': [], 'block_delete': [], 'unique_order_invoice': True, 'old_rpc_false': False, 'reject_cols': [], 'rls_block': [], 'no_pos_fn': False, 'sov': '2003', 'pos_protected': True, 'pos_locked': False, 'pur_guard': False, 'transit_trigger': False, 'touch_updated': [], 'pk_unique': [], 'unique_cols': {}}
def tbl(t): return DB.setdefault(t, [])
def _eu_fix(r, old_status=None):   # gmt_eu_parcels: eur_total مولَّد · trigger يختم stage_dates عند تغيّر الحالة
    n = lambda k: float(r.get(k) or 0)
    r['eur_total'] = round(n('eur_price') + n('eur_protection') + n('eur_shipping') - n('eur_discount'), 2)
    if r.get('status') != old_status and r.get('status'):
        sd = r.get('stage_dates') if isinstance(r.get('stage_dates'), dict) else {}
        sd = dict(sd); sd[r['status']] = '2026-12-08'; r['stage_dates'] = sd
def cmp_val(v, raw):
    if raw == 'null': return v is None
    if raw == 'true': return v is True
    if raw == 'false': return v is False
    return str(v) == raw
def match(row, k, expr):
    if k in ('select','limit','order','offset'): return True
    if k == 'or':
        inner = expr[1:-1]
        parts, depth, q, cur = [], 0, False, ''     # (seq A1350) تقسيم بالفواصل العليا بس — كـPostgREST: in.(a,b) و cs.[{…}] جوّا or
        for ch in inner:
            if ch == '"': q = not q
            elif not q and ch in '([{': depth += 1
            elif not q and ch in ')]}': depth -= 1
            if ch == ',' and depth == 0 and not q: parts.append(cur); cur = ''; continue
            cur += ch
        parts.append(cur)
        return any(match(row, *c.split('.',1)) for c in parts if '.' in c)
    op, _, val = expr.partition('.')
    if len(val) >= 2 and val[0] == '"' and val[-1] == '"': val = val[1:-1]   # كـPostgREST: قيمةٌ بين علامتي تنصيص (داخل or=…)
    if '->>' in k:                              # (TASK-A0556) كـPostgREST: حقلٌ داخل JSON — col->>key
        col, _, key = k.partition('->>'); o = row.get(col)
        if isinstance(o, str):
            try: o = json.loads(o)
            except Exception: o = None
        v = o.get(key) if isinstance(o, dict) else None
        if v is not None and not isinstance(v, str): v = json.dumps(v) if isinstance(v, (dict, list)) else str(v)
    else:
        v = row.get(k)
    if op == 'eq':
        if isinstance(v, bool): return str(v).lower() == val
        return v is not None and str(v) == val
    if op == 'neq': return str(v) != val
    if op == 'is':
        if val == 'null': return v is None
        if val == 'true': return v is True
        if val == 'false': return v is False
    if op == 'in':
        vals = [x.strip().strip('"') for x in val.strip('()').split(',')]   # كـPostgREST: in.("a","b") بعلامات تنصيص = in.(a,b)
        return v is not None and str(v) in vals
    if op == 'like':                            # كـPostgREST: «*» و«%» كلاهما محرف بدل (كان «%» حرفياً فيفشل بحث «الرقم الأكبر»)
        pat = '^' + re.escape(val).replace('\\*','.*').replace('%','.*') + '$'
        return v is not None and re.match(pat, str(v)) is not None
    if op in ('gt','lt','gte','lte'):
        if v is None: return False
        try: a=float(v); b=float(val)
        except Exception: a=str(v); b=str(val)
        return {'gt':a>b,'lt':a<b,'gte':a>=b,'lte':a<=b}[op]
    if op in ('ilike',):
        pat = '^' + re.escape(val).replace('\\*','.*').replace('%','.*').replace('_','.') + '$'   # «_» = أيّ حرف واحد كـPostgreSQL
        return v is not None and re.match(pat, str(v), re.I) is not None
    if op == 'not':
        return not match(row, k, val)
    if op == 'cs':                              # (TASK-0330) احتواء JSON كـPostgREST: items_snapshot=cs.[{"id":"…"}]
        try: want = json.loads(val)
        except Exception: return True
        def sub(a, b):
            if isinstance(a, dict): return isinstance(b, dict) and all(kk in b and sub(vv, b[kk]) for kk, vv in a.items())
            if isinstance(a, list): return isinstance(b, list) and all(any(sub(x, y) for y in b) for x in a)
            return str(a) == str(b)
        return sub(want, v)
    return True
# (INV-F02) كمشغّل القاعدة gmt_products_stock_log (اختياري: OPTS stock_log) — كلّ تغيير كمّية بفرع ⇐ سطر stock_moves من ترويسات x-gmt-*
def _stock_log(headers, before, row):
    if not OPTS.get('stock_log'): return
    h = lambda k: unquote(headers.get(k) or '')
    src, ref, page = h('x-gmt-src'), h('x-gmt-ref'), h('x-gmt-page')
    for c in tbl('inv_columns'):
        k = c.get('key_name'); o, n = float(before.get(k) or 0), float(row.get(k) or 0)
        if c.get('col_type') != 'number' or o == n: continue
        rsn = src if src in ('sale','return','purchase','transfer_in','transfer_out','adjust_up','adjust_down','damage','admin_invoice','store_order','correction') else ('adjust_up' if n > o else 'adjust_down')
        tbl('stock_moves').append({'id': next(SEQ), 'created_at': __import__('datetime').datetime.utcnow().isoformat() + '+00:00', 'branch_key': k, 'item_id': str(row['id']), 'item_name': row.get('name'),
            'delta': n - o, 'qty_before': o, 'qty_after': n, 'reason': rsn, 'ref_type': src or 'products_update', 'ref_id': ref or None, 'user_name': h('x-gmt-actor') or None, 'actor': 'anon', 'note': page or None, 'op_key': h('x-gmt-op') or None})
# (TASK-A0595 · د١) كمشغّلَي القاعدة trg_products_transit_guard + trg_import_log_transit_sync: عمودا الصين/ألمانيا = فواتير الشراء المفتوحة
def _transit_open(pid, col):
    tot = 0
    for il in tbl('import_log'):
        if il.get('status') in ('arrived', 'cancelled') or il.get('inv_type') != col: continue
        snap = il.get('items_snapshot') or []
        if isinstance(snap, str):
            try: snap = json.loads(snap)
            except Exception: snap = []
        tm = il.get('transfer_moved') or {}
        if isinstance(tm, str):
            try: tm = json.loads(tm)
            except Exception: tm = {}
        for it in snap:
            if str((it or {}).get('id')) == str(pid):
                tot += max(float(it.get('qty') or 0) - float(tm.get(str(pid)) or 0), 0)
    return int(tot)
def _transit_fix(pids=None):
    if not OPTS.get('transit_trigger'): return
    for p in tbl('products'):
        if pids is None or str(p.get('id')) in pids:
            p['china'] = _transit_open(p.get('id'), 'china'); p['germany'] = _transit_open(p.get('id'), 'germany')
def _snap_ids(rows):
    out = set()
    for r in rows or []:
        snap = (r or {}).get('items_snapshot') or []
        if isinstance(snap, str):
            try: snap = json.loads(snap)
            except Exception: snap = []
        for it in snap:
            if (it or {}).get('id') is not None: out.add(str(it.get('id')))
    return out

class H(BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def cors(self):
        self.send_header('Access-Control-Allow-Origin','*')
        self.send_header('Access-Control-Expose-Headers','Content-Range')
        self.send_header('Access-Control-Allow-Headers','*')
        self.send_header('Access-Control-Allow-Methods','GET,POST,PATCH,DELETE,OPTIONS')
    def reply(self, code, obj=None, hdr=None):
        body = b'' if obj is None else json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code); self.cors()
        if code != 204: self.send_header('Content-Type','application/json')
        for k, v in (hdr or {}).items(): self.send_header(k, v)
        self.end_headers(); self.wfile.write(body)
    def mut_reply(self, rows):
        pref = self.headers.get('Prefer') or ''
        hdr = {'Content-Range': ('*/%d' % len(rows)) if 'count=exact' in pref else '*/*'} if 'count=exact' in pref else {}
        if 'return=minimal' in pref: return self.reply(204, None, hdr)
        return self.reply(200, rows, hdr)
    def do_OPTIONS(self): self.send_response(204); self.cors(); self.end_headers()
    def parse(self):
        u = urlsplit(self.path); path = u.path
        q = parse_qsl(u.query, keep_blank_values=True)
        n = int(self.headers.get('Content-Length') or 0)
        body = json.loads(self.rfile.read(n) or b'null') if n else None
        return path, q, body
    def filt(self, t, q):
        return [r for r in tbl(t) if all(match(r,k,v) for k,v in q)]
    def proj(self, rows, q):
        sel = dict(q).get('select')
        lim = dict(q).get('limit')
        off = dict(q).get('offset')
        order = dict(q).get('order')
        if order:                                     # كـPostgREST: «col.desc,col2.asc» (+ nullsfirst/nullslast) — كان يُتجاهل
            def keyf(c):
                def k(r):
                    v = r.get(c)
                    try: v = (0, float(v)) if v is not None and not isinstance(v, bool) and str(v).strip() != '' and float(v) == float(v) else (1, str(v))
                    except Exception: v = (1, str(v))
                    return v
                return k
            rows = list(rows)
            for part in reversed([x for x in order.split(',') if x]):
                bits = part.split('.'); col = bits[0]; desc = 'desc' in bits[1:]
                nf = 'nullsfirst' in bits[1:] or (desc and 'nullslast' not in bits[1:])
                nn = [r for r in rows if r.get(col) is not None]; nulls = [r for r in rows if r.get(col) is None]
                nn.sort(key=keyf(col), reverse=desc)
                rows = (nulls + nn) if nf else (nn + nulls)
        if off: rows = rows[int(off):]
        if lim: rows = rows[:int(lim)]
        if not sel or sel == '*': return rows
        cols = [c for c in sel.split(',') if c]
        return [{c: r.get(c) for c in cols} for r in rows]
    def coupon_rpc(self, fn, b):
        # (seq B1298 · TASK-B0613) كدوال القاعدة tools/sql/B1298_store_welcome.sql — نفس القواعد بالضبط
        import json as _j, hashlib, random, datetime
        now = datetime.datetime.utcnow().isoformat()
        cps = tbl('gmt_coupons')
        def find(code): return [c for c in cps if str(c.get('code') or '').upper() == str(code or '').strip().upper()]
        def expired(c): return bool(c.get('expires_at')) and str(c['expires_at']) < now
        # (seq B1324 · STO-D07) أكواد الحملات — كدوال tools/sql/B1324_campaign_codes.sql
        kcs = tbl('gmt_campaign_codes')
        def kfind(code): return [k for k in kcs if str(k.get('code') or '').upper() == str(code or '').strip().upper()]
        def kbad(k):
            if k.get('active') is False: return 'stopped'
            if expired(k): return 'expired'
            if int(k.get('max_uses') or 0) > 0 and int(k.get('used_count') or 0) >= int(k['max_uses']): return 'full'
            return None
        if fn.startswith('gmt_voucher_'):   # (ADMIN-Y12) بلا جلسة حقيقية بالوهميّة · منطقها بـtests/sql/admin_y12
            return {'ok': False, 'why': 'staff_only'}
        if fn == 'gmt_store_tiers':   # (seq B1325) كـtools/sql/B1325_store_tiers.sql
            rows = [r for r in tbl('gmt_settings') if r.get('key') == 'store_tiers']
            try: j = _j.loads(rows[0].get('value') or '{}') if rows else {}
            except Exception: j = {}
            if not j.get('on'): return {'on': False}
            if j.get('ends_at') and str(j['ends_at']) < now: return {'on': False, 'why': 'ended'}
            t = sorted([x for x in (j.get('tiers') or []) if float(x.get('min') or 0) > 0 and 0 < float(x.get('off') or 0) < float(x.get('min') or 0)], key=lambda x: float(x['min']))
            if not t: return {'on': False}
            return {'on': True, 'title': j.get('title') or '', 'tiers': t, 'scope': 'acc' if j.get('scope') == 'acc' else 'all', 'ends_at': j.get('ends_at') or None}
        if fn == 'gmt_story_public':   # (STO-D16a) معلومات العرض العامّة بلا بيانات زبائن
            _rows = [r for r in tbl('gmt_settings') if r.get('key') == 'store_story']
            try: _j2 = _j.loads(_rows[0].get('value') or '{}') if _rows else {}
            except Exception: _j2 = {}
            return {'on': bool(_j2.get('on')) and bool(_j2.get('handle')) and float(_j2.get('discount_value') or 0) > 0, 'handle': _j2.get('handle'), 'discount_type': _j2.get('discount_type') or 'fixed', 'discount_value': float(_j2.get('discount_value') or 0), 'every_days': int(_j2.get('every_days') or 30)}
        if fn in ('gmt_store_me', 'gmt_coupon_attach', 'gmt_customer_coupons', 'gmt_story_claim', 'gmt_story_decide', 'gmt_story_grant', 'gmt_story_grant_v', 'gmt_story_approve_v', 'gmt_story_registered'):   # (seq B1328) كـtools/sql/B1328_store_account.sql
            rows = [r for r in tbl('gmt_settings') if r.get('key') == 'store_story']
            try: j = _j.loads(rows[0].get('value') or '{}') if rows else {}
            except Exception: j = {}
            claims = tbl('gmt_story_claims'); nowd = datetime.datetime.utcnow()
            def sub(ep): return next((x for x in tbl('gmt_subscribers') if x.get('endpoint') == ep and x.get('phone_key') and not x.get('unsubscribed_at')), None)
            every = max(1, min(int(j.get('every_days') or 30), 365))
            def last_ok(k):
                d = [str(c.get('decided_at')) for c in claims if c['phone_key'] == k and c['status'] == 'approved']
                return max(d) if d else None
            def nxt(k):
                l = last_ok(k)
                if l and l > (nowd - datetime.timedelta(days=every)).isoformat(): return (datetime.datetime.fromisoformat(l[:26]) + datetime.timedelta(days=every)).isoformat()
                return None
            sess = not OPTS.get('no_session')
            if fn == 'gmt_store_me':
                sb_ = sub(b.get('p_endpoint'))
                if not sb_: return {'ok': False, 'why': 'not_registered'}
                k = sb_['phone_key']
                mine = [c for c in cps if c.get('phone_key') == k and not c.get('is_used') and not expired(c)]
                mine.sort(key=lambda c: (c.get('expires_at') is None, str(c.get('expires_at') or '')))
                return {'ok': True, 'name': sb_.get('customer_name'), 'used': len([c for c in cps if c.get('phone_key') == k and c.get('is_used')]),
                        'coupons': [dict({x: c.get(x) for x in ('code','discount_type','discount_value','min_purchase','max_discount','expires_at','scope','main_cap')}, kind=c.get('kind') or 'gift') for c in mine],
                        'story': {'on': bool(j.get('on')) and bool(j.get('handle')) and float(j.get('discount_value') or 0) > 0, 'handle': j.get('handle'), 'discount_type': j.get('discount_type') or 'fixed',
                                  'discount_value': float(j.get('discount_value') or 0), 'pending': bool([c for c in claims if c['phone_key'] == k and c['status'] == 'pending']), 'next_at': nxt(k)}}
            if fn == 'gmt_customer_coupons':   # (POS-D02 · a1436) كوبونات الزبون بنقطة البيع — للموظّف بس
                if not sess: return {'ok': False, 'why': 'staff_only'}
                d = re.sub(r'\D', '', str(b.get('p_phone') or ''))[-9:]; nm = str(b.get('p_name') or '').strip().lower()
                k = hashlib.md5(('gmt-welcome|' + d).encode()).hexdigest() if len(d) == 9 else None
                mine = [c for c in cps if not c.get('is_used') and not expired(c) and ((k and c.get('phone_key') == k) or (not c.get('phone_key') and len(nm) >= 3 and str(c.get('customer_name') or '').strip().lower() == nm))]
                return {'ok': True, 'coupons': [dict({x: c.get(x) for x in ('code','discount_type','discount_value','min_purchase','max_discount','expires_at')}, kind=c.get('kind') or 'gift', by='phone' if k and c.get('phone_key') == k else 'name') for c in mine]}
            if fn == 'gmt_coupon_attach':
                if not sess: return {'ok': False, 'why': 'staff_only'}
                d = re.sub(r'\D', '', str(b.get('p_phone') or ''))[-9:]
                if len(d) < 9: return {'ok': False, 'why': 'phone'}
                k = hashlib.md5(('gmt-welcome|' + d).encode()).hexdigest(); c = (find(b.get('p_code')) or [None])[0]
                if not c: return {'ok': False, 'why': 'missing'}
                if c.get('phone_key') and c['phone_key'] != k: return {'ok': False, 'why': 'owned'}
                c['phone_key'] = k; c['kind'] = c.get('kind') or 'gift'
                if b.get('p_notify', True): tbl('gmt_mk_camps').append({'title': 'لديك كوبون خصم جديد', 'target_keys': [k], 'source': 'gift', 'url': 'store.html?open=account', 'created_at': now})
                return {'ok': True, 'registered': bool([x for x in tbl('gmt_subscribers') if x.get('phone_key') == k])}
            if fn == 'gmt_story_claim':
                if not (j.get('on') and j.get('handle')): return {'ok': False, 'why': 'off'}
                sb_ = sub(b.get('p_endpoint'))
                if not sb_: return {'ok': False, 'why': 'not_registered'}
                h = re.sub(r'[^A-Za-z0-9._]', '', str(b.get('p_handle') or '')).lower()
                if not 2 <= len(h) <= 30: return {'ok': False, 'why': 'handle'}
                k = sb_['phone_key']
                if [c for c in claims if c['phone_key'] == k and c['status'] == 'pending']: return {'ok': False, 'why': 'pending'}
                if nxt(k): return {'ok': False, 'why': 'wait', 'next_at': nxt(k)}
                claims.append({'id': len(claims) + 1, 'phone_key': k, 'customer_name': sb_.get('customer_name'), 'handle': h, 'status': 'pending', 'coupon_code': None, 'note': None, 'decided_by': None, 'created_at': now, 'decided_at': None})
                return {'ok': True}
            def mkcp(k, nm, h):   # gmt_story_coupon
                dv_ = float(j.get('discount_value') or 0)
                cd_ = 'S-' + ''.join(random.choice('ABCDEF0123456789') for _ in range(6)); days_ = max(1, min(int(j.get('days') or 14), 180))
                ex_ = (nowd + datetime.timedelta(days=days_)).isoformat(); dt_ = 'percent' if j.get('discount_type') == 'percent' else 'fixed'
                cps.append({'id': len(cps) + 4000, 'code': cd_, 'customer_name': 'ستوري — ' + str(nm or '') + (' @' + h if h else ''), 'discount_type': dt_,
                            'discount_value': dv_, 'min_purchase': float(j.get('min_purchase') or 0), 'max_discount': float(j.get('max_discount') or 0) or None, 'is_used': False,
                            'expires_at': ex_, 'kind': 'story', 'phone_key': k, 'scope': j.get('scope') or None, 'main_cap': float(j.get('main_cap') or 25), 'created_at': now})
                tbl('gmt_mk_camps').append({'title': 'شكراً لمشاركتك — كوبونك جاهز', 'target_keys': [k], 'source': 'story', 'url': 'store.html?open=account', 'created_at': now})
                return {'code': cd_, 'discount_type': dt_, 'discount_value': dv_, 'expires_at': ex_, 'min_purchase': float(j.get('min_purchase') or 0), 'every_days': every}
            if not sess: return {'ok': False, 'why': 'staff_only'}
            if fn in ('gmt_story_grant_v', 'gmt_story_approve_v'):   # (seq 2900) كـtools/sql/D2900_story_amount.sql
                mx_ = float(j.get('discount_value') or 0); v_ = float(b.get('p_value') or 0)
                if mx_ <= 0: return {'ok': False, 'why': 'no_reward'}
                if not 0 < v_ <= mx_: return {'ok': False, 'why': 'value', 'max': mx_}
                j = dict(j, discount_value=v_); fn = 'gmt_story_grant' if fn == 'gmt_story_grant_v' else 'gmt_story_decide'; b = dict(b, p_ok=True)
            elif fn == 'gmt_story_grant' or (fn == 'gmt_story_decide' and b.get('p_ok')): raise Exception('story_value')
            if fn == 'gmt_story_registered':   # (seq 2114) قراءة فقط
                d = re.sub(r'\D', '', str(b.get('p_phone') or ''))[-9:]
                if len(d) < 9: return {'ok': False, 'why': 'phone'}
                k = hashlib.md5(('gmt-welcome|' + d).encode()).hexdigest()
                return {'ok': True, 'registered': bool([x for x in tbl('gmt_subscribers') if x.get('phone_key') == k and not x.get('unsubscribed_at')])}
            if fn == 'gmt_story_grant':   # (B1329) من ملفّ العميل
                d = re.sub(r'\D', '', str(b.get('p_phone') or ''))[-9:]
                if len(d) < 9: return {'ok': False, 'why': 'phone'}
                if float(j.get('discount_value') or 0) <= 0: return {'ok': False, 'why': 'no_reward'}
                k = hashlib.md5(('gmt-welcome|' + d).encode()).hexdigest()
                if not b.get('p_force') and nxt(k): return {'ok': False, 'why': 'wait', 'last_at': last_ok(k), 'every_days': every}
                pend = next((c for c in claims if c['phone_key'] == k and c['status'] == 'pending'), None)
                h = re.sub(r'[^A-Za-z0-9._]', '', str(b.get('p_handle') or '')).lower() or (pend['handle'] if pend else '')
                nm = (str(b.get('p_name') or '').strip()) or next((x.get('customer_name') for x in tbl('gmt_subscribers') if x.get('phone_key') == k and x.get('customer_name')), '')
                c = mkcp(k, nm, h)
                if pend: pend.update(status='approved', coupon_code=c['code'], decided_at=now, decided_by=str(b.get('p_by') or '')[:80], note='من ملفّ العميل')
                else: claims.append({'id': len(claims) + 1, 'phone_key': k, 'customer_name': nm, 'handle': h or '-', 'status': 'approved', 'coupon_code': c['code'], 'note': 'من ملفّ العميل', 'decided_by': str(b.get('p_by') or '')[:80], 'created_at': now, 'decided_at': now})
                return dict(c, ok=True, registered=bool([x for x in tbl('gmt_subscribers') if x.get('phone_key') == k and not x.get('unsubscribed_at')]), handle=h or None, closed_claim=bool(pend))
            r = next((c for c in claims if str(c['id']) == str(b.get('p_id'))), None)
            if not r: return {'ok': False, 'why': 'missing'}
            if r['status'] != 'pending': return {'ok': False, 'why': 'done', 'status': r['status']}
            if not b.get('p_ok'):
                r.update(status='rejected', decided_at=now, decided_by=str(b.get('p_by') or '')[:80], note=str(b.get('p_note') or '')[:200])
                tbl('gmt_mk_camps').append({'title': 'بخصوص طلب الستوري', 'target_keys': [r['phone_key']], 'source': 'story', 'created_at': now})
                return {'ok': True, 'status': 'rejected'}
            dv = float(j.get('discount_value') or 0)
            if dv <= 0: return {'ok': False, 'why': 'no_reward'}
            cd = 'S-' + ''.join(random.choice('ABCDEF0123456789') for _ in range(6)); days = max(1, min(int(j.get('days') or 14), 180))
            cps.append({'id': len(cps) + 4000, 'code': cd, 'customer_name': 'ستوري — ' + str(r.get('customer_name') or '') + ' @' + r['handle'], 'discount_type': 'percent' if j.get('discount_type') == 'percent' else 'fixed',
                        'discount_value': dv, 'min_purchase': float(j.get('min_purchase') or 0), 'max_discount': float(j.get('max_discount') or 0) or None, 'is_used': False,
                        'expires_at': (nowd + datetime.timedelta(days=days)).isoformat(), 'kind': 'story', 'phone_key': r['phone_key'], 'scope': j.get('scope') or None, 'main_cap': float(j.get('main_cap') or 25), 'created_at': now})
            r.update(status='approved', coupon_code=cd, decided_at=now, decided_by=str(b.get('p_by') or '')[:80])
            tbl('gmt_mk_camps').append({'title': 'شكراً لمشاركتك — كوبونك جاهز', 'target_keys': [r['phone_key']], 'source': 'story', 'created_at': now})
            return {'ok': True, 'status': 'approved', 'code': cd}
        if fn in ('gmt_cart_ping', 'gmt_cart_reminders'):   # (seq B1327) كـtools/sql/B1327_cart_reminder.sql
            pings = tbl('gmt_cart_pings')
            if fn == 'gmt_cart_ping':
                k = next((x.get('phone_key') for x in tbl('gmt_subscribers') if x.get('endpoint') == b.get('p_endpoint') and x.get('phone_key') and not x.get('unsubscribed_at')), None)
                if not k: return {'ok': False, 'why': 'not_registered'}
                pings[:] = [x for x in pings if x['phone_key'] != k] + ([] if int(b.get('p_n') or 0) <= 0 else
                    [{'phone_key': k, 'n': min(int(b['p_n']), 999), 'total': b.get('p_total'), 'first_name': str(b.get('p_name') or '')[:80], 'updated_at': now,
                      'reminded_at': next((x.get('reminded_at') for x in pings if x['phone_key'] == k), None)}])
                return {'ok': True, 'cleared': True} if int(b.get('p_n') or 0) <= 0 else {'ok': True}
            rows = [r for r in tbl('gmt_settings') if r.get('key') == 'store_cart_remind']
            try: j = _j.loads(rows[0].get('value') or '{}') if rows else {}
            except Exception: j = {}
            if not j.get('on'): return 0
            h = max(2, min(int(j.get('hours') or 24), 72)); nowd = datetime.datetime.utcnow(); n = 0
            ago = lambda x, **kw: str(x or '') < (nowd - datetime.timedelta(**kw)).isoformat()
            for p_ in list(pings):
                if p_['n'] <= 0 or not ago(p_['updated_at'], hours=h) or ago(p_['updated_at'], days=7): continue
                if p_.get('reminded_at') and not (str(p_['reminded_at']) < str(p_['updated_at']) and ago(p_['reminded_at'], days=3)): continue
                if [o for o in tbl('gmt_orders') if not o.get('is_deleted') and str(o.get('created_at') or now) > str(p_['updated_at']) and
                    hashlib.md5(('gmt-welcome|' + re.sub(r'\D', '', str(o.get('phone') or ''))[-9:]).encode()).hexdigest() == p_['phone_key']]:
                    pings.remove(p_); continue
                m = p_['n'] - 1
                more = '' if m == 0 else ' ومنتج آخر' if m == 1 else ' ومنتجان آخران' if m == 2 else ' و' + str(m) + (' منتجات أخرى' if m <= 10 else ' منتجاً آخر')
                tbl('gmt_mk_camps').append({'title': 'سلّتك بانتظارك', 'body': 'لا تزال منتجاتك في السلّة: ' + (p_['first_name'] or 'منتجاتك') + more + ' — أكمل طلبك متى شئت.',
                                            'url': 'store.html?open=cart', 'target_keys': [p_['phone_key']], 'source': 'auto_cart', 'created_at': now})
                p_['reminded_at'] = now; n += 1
            return n
        if fn in ('gmt_ref_mine', 'gmt_ref_claim', 'gmt_ref_rewards'):   # (seq B1326) كـtools/sql/B1326_store_referral.sql
            rows = [r for r in tbl('gmt_settings') if r.get('key') == 'store_referral']
            try: j = _j.loads(rows[0].get('value') or '{}') if rows else {}
            except Exception: j = {}
            codes, refs, orders = tbl('gmt_ref_codes'), tbl('gmt_referrals'), tbl('gmt_orders')
            dig = lambda x: re.sub(r'\D', '', str(x or ''))[-9:]
            if fn == 'gmt_ref_mine':
                if not j.get('on'): return {'on': False}
                k = next((x.get('phone_key') for x in tbl('gmt_subscribers') if x.get('endpoint') == b.get('p_endpoint') and x.get('phone_key')), None)
                if not k: return {'on': True, 'ok': False, 'why': 'not_registered'}
                c = next((x['code'] for x in codes if x['phone_key'] == k), None)
                if not c:
                    c = 'F' + ''.join(random.choice('ABCDEF0123456789') for _ in range(6)); codes.append({'phone_key': k, 'code': c, 'created_at': now})
                return {'on': True, 'ok': True, 'code': c, 'discount_type': j.get('discount_type') or 'fixed', 'discount_value': float(j.get('discount_value') or 0),
                        'min_purchase': float(j.get('min_purchase') or 0), 'days': int(j.get('days') or 30),
                        'pending': len([x for x in refs if x['referrer_key'] == k and x['status'] == 'pending']),
                        'rewarded': len([x for x in refs if x['referrer_key'] == k and x['status'] == 'rewarded']),
                        'coupons': [{x2: c2.get(x2) for x2 in ('code', 'expires_at', 'discount_type', 'discount_value')} for c2 in cps
                                    if c2.get('kind') == 'referral' and c2.get('phone_key') == k and not c2.get('is_used') and not expired(c2)]}
            if fn == 'gmt_ref_claim':
                if not j.get('on'): return {'ok': False, 'why': 'off'}
                r = next((x for x in codes if x['code'] == str(b.get('p_code') or '').strip().upper()), None)
                if not r: return {'ok': False, 'why': 'missing'}
                d = dig(b.get('p_phone'))
                if len(d) < 9: return {'ok': False, 'why': 'phone'}
                fk = hashlib.md5(('gmt-welcome|' + d).encode()).hexdigest()
                if fk == r['phone_key']: return {'ok': False, 'why': 'self'}
                if [x for x in refs if x['friend_key'] == fk]: return {'ok': False, 'why': 'already'}
                if [o for o in orders if dig(o.get('phone')) == d and not o.get('is_deleted') and (o.get('order_number') or '') != (b.get('p_ref') or '')]: return {'ok': False, 'why': 'old_customer'}
                refs.append({'id': len(refs) + 1, 'ref_code': r['code'], 'referrer_key': r['phone_key'], 'friend_key': fk, 'order_ref': str(b.get('p_ref') or '')[:80], 'status': 'pending', 'reward_code': None, 'created_at': now, 'done_at': None})
                return {'ok': True}
            # gmt_ref_rewards — بالقاعدة مهمّة ساعيّة (مو للعموم) · هون للاختبار بس
            n = 0
            for f in refs:
                o = next((o for o in orders if o.get('order_number') == f.get('order_ref')), None)
                if f['status'] == 'pending' and o and (o.get('is_deleted') or o.get('status') == 'returned' or o.get('returned_at')): f['status'] = 'void'; f['done_at'] = now
            dv = float(j.get('discount_value') or 0)
            if not j.get('on') or dv <= 0: return 0
            mx = int(j.get('max_month') or 0); days = max(1, min(int(j.get('days') or 30), 180))
            for f in refs:
                o = next((o for o in orders if o.get('order_number') == f.get('order_ref')), None)
                if f['status'] != 'pending' or not o or o.get('is_deleted') or o.get('returned_at') or not (o.get('delivered_at') or o.get('status') in ('delivered', 'completed')): continue
                if mx > 0 and len([x for x in refs if x['referrer_key'] == f['referrer_key'] and x['status'] == 'rewarded' and str(x.get('done_at') or '')[:7] == now[:7]]) >= mx: continue
                cd = 'R-' + ''.join(random.choice('ABCDEF0123456789') for _ in range(6))
                cps.append({'id': len(cps) + 3000, 'code': cd, 'customer_name': 'مكافأة ترشيح', 'discount_type': 'percent' if j.get('discount_type') == 'percent' else 'fixed', 'discount_value': dv,
                            'min_purchase': float(j.get('min_purchase') or 0), 'max_discount': float(j.get('max_discount') or 0) or None, 'is_used': False,
                            'expires_at': (datetime.datetime.utcnow() + datetime.timedelta(days=days)).isoformat(), 'kind': 'referral', 'phone_key': f['referrer_key'],
                            'scope': j.get('scope') or None, 'main_cap': float(j.get('main_cap') or 25), 'created_at': now})
                f['status'] = 'rewarded'; f['reward_code'] = cd; f['done_at'] = now
                tbl('gmt_mk_camps').append({'title': 'صاحبك استلم طلبه — هديّتك جاهزة', 'target_keys': [f['referrer_key']], 'source': 'auto_ref', 'created_at': now}); n += 1
            return n
        if fn == 'gmt_store_track':
            if b.get('p_kind') in ('open','install','push','signup','order','coupon') and 8 <= len(str(b.get('p_dev') or '')) <= 64:
                src = re.sub(r'[^A-Za-z0-9_-]', '', str(b.get('p_src') or '')).lower()[:24]
                st = tbl('gmt_store_stats'); key = (now[:10], b['p_kind'], b['p_dev'], src)
                if not [x for x in st if (x['day'], x['kind'], x['dev'], x['src']) == key]: st.append({'day': key[0], 'kind': key[1], 'dev': key[2], 'src': key[3]})
            return None
        if fn == 'gmt_store_stats_sum':
            agg = {}
            for x in tbl('gmt_store_stats'): agg.setdefault((x['src'], x['kind']), set()).add(x['dev'])
            return [{'src': k[0], 'kind': k[1], 'n': len(v)} for k, v in sorted(agg.items())]
        if fn == 'gmt_coupon_check' and not find(b.get('p_code')) and kfind(b.get('p_code')):
            k = kfind(b.get('p_code'))[0]; w = kbad(k)
            if w: return {'ok': False, 'why': w}
            mx = int(k.get('max_uses') or 0)
            return {'ok': True, 'kind': 'campaign', 'cats': k.get('cats') or [], 'per_phone': k.get('per_phone', True), 'left': (mx - int(k.get('used_count') or 0)) if mx else None,
                    **{x: k.get(x) for x in ('code','title','discount_type','discount_value','min_purchase','max_discount','expires_at')}}
        if fn == 'gmt_coupon_redeem' and not find(b.get('p_code')) and kfind(b.get('p_code')):
            k = kfind(b.get('p_code'))[0]
            d = re.sub(r'\D', '', str(b.get('p_phone') or ''))[-9:]
            if len(d) < 9: return {'ok': False, 'why': 'phone'}
            pk = hashlib.md5(('gmt-welcome|' + d).encode()).hexdigest(); uses = tbl('gmt_campaign_uses')
            w = kbad(k)
            if w: return {'ok': False, 'why': w}
            if k.get('per_phone', True) and [u for u in uses if u['code'] == k['code'] and u['phone_key'] == pk]: return {'ok': False, 'why': 'phone_used'}
            k['used_count'] = int(k.get('used_count') or 0) + 1
            uses.append({'code': k['code'], 'phone_key': pk, 'order_ref': b.get('p_ref'), 'discount': b.get('p_discount'), 'at': now})
            return {'ok': True, 'code': k['code'], 'kind': 'campaign'}
        if fn == 'gmt_coupon_check':
            f = find(b.get('p_code'))
            if not f: return {'ok': False, 'why': 'missing'}
            c = f[0]
            if c.get('is_used'): return {'ok': False, 'why': 'used'}
            if expired(c): return {'ok': False, 'why': 'expired'}
            return {'ok': True, **{k: c.get(k) for k in ('code','discount_type','discount_value','min_purchase','max_discount','expires_at','scope','main_cap','kind')}}
        if fn == 'gmt_coupon_redeem':
            for c in find(b.get('p_code')):   # (B1329 · STO-D14) كوبون إله صاحب ⇐ برقمه بس
                if c.get('phone_key'):
                    d = re.sub(r'\D', '', str(b.get('p_phone') or ''))[-9:]
                    if len(d) < 9 or hashlib.md5(('gmt-welcome|' + d).encode()).hexdigest() != c['phone_key']: return {'ok': False, 'why': 'not_yours'}
            for c in find(b.get('p_code')):
                if not c.get('is_used') and not expired(c):
                    c['is_used'] = True; c['used_at'] = now; c['order_ref'] = b.get('p_ref'); return {'ok': True, 'code': c['code']}
            return {'ok': False, 'why': 'used'}
        rows = [r for r in tbl('gmt_settings') if r.get('key') == 'store_welcome']
        try: cfg = _j.loads(rows[0].get('value') or '{}') if rows else {}
        except Exception: cfg = {}
        used = len([c for c in cps if c.get('kind') == 'welcome'])
        mx = int(cfg.get('max_uses') or 0)
        def info():
            if not cfg.get('on'): return {'on': False}
            if cfg.get('ends_at') and str(cfg['ends_at']) < now: return {'on': False, 'why': 'ended'}
            if mx > 0 and used >= mx: return {'on': False, 'why': 'full'}
            return {'on': True, 'title': cfg.get('title'), 'text': cfg.get('text'), 'discount_type': cfg.get('discount_type') or 'percent',
                    'discount_value': float(cfg.get('discount_value') or 0), 'min_purchase': float(cfg.get('min_purchase') or 0),
                    'max_discount': float(cfg.get('max_discount') or 0), 'ends_at': cfg.get('ends_at') or None, 'left': (mx - used) if mx > 0 else None,
                    'scope': 'cap' if cfg.get('scope') == 'cap' else 'acc', 'main_cap': float(cfg.get('main_cap') or 25)}
        if fn == 'gmt_welcome_info': return info()
        if fn == 'gmt_store_register':   # (seq B1301 · B1317) كالقاعدة: إنشاء حساب/دخول · سجلّ الزبائن · زبون جديد ⇐ كوبون شخصي
            d = re.sub(r'\D', '', str(b.get('p_phone') or ''))[-9:]
            if len(d) < 9: return {'ok': False, 'why': 'phone'}
            custs = tbl('gmt_customers'); cust = [x for x in custs if re.sub(r'\D', '', str(x.get('phone') or ''))[-9:] == d]
            nm = str(b.get('p_name') or '').strip()
            if b.get('p_login'):
                if not cust: return {'ok': False, 'why': 'not_found'}
                nm = cust[0].get('name') or 'زبون'
            elif len(nm) < 2: return {'ok': False, 'why': 'name'}
            k = hashlib.md5(('gmt-welcome|' + d).encode()).hexdigest()
            for sb_ in tbl('gmt_subscribers'):
                if b.get('p_endpoint') and sb_.get('endpoint') == b.get('p_endpoint'): sb_['phone_key'] = k; sb_['customer_name'] = nm
            old = bool(cust) or bool([o for o in tbl('gmt_orders') if re.sub(r'\D', '', str(o.get('phone') or ''))[-9:] == d and not o.get('is_deleted')])
            city = str(b.get('p_city') or '').strip() or None
            if not cust:
                c0 = {'id': len(custs) + 5000, 'name': nm, 'phone': '0' + d, 'branch_name': 'المتجر الإلكتروني', 'source': 'store_signup', 'signup_at': now, 'city': city, 'created_at': now}
                custs.append(c0); cust = [c0]
            else:
                c0 = cust[0]; c0['signup_at'] = c0.get('signup_at') or now; c0['city'] = city or c0.get('city'); c0['name'] = c0.get('name') or nm; c0['source'] = c0.get('source') or 'store_signup'
            pick = lambda c: {x: c.get(x) for x in ('code','expires_at','discount_type','discount_value','min_purchase','max_discount','scope','main_cap')}
            ex = [c for c in cps if c.get('kind') == 'welcome' and c.get('phone_key') == k]
            if ex:
                c = ex[-1]
                if not c.get('is_used') and not expired(c): return {'ok': True, 'new': False, 'name': nm, 'coupon': pick(c)}
                return {'ok': True, 'new': False, 'name': nm, 'why': 'had_welcome'}
            if old: return {'ok': True, 'new': False, 'name': nm, 'why': 'old_customer'}
            i = info()
            if not i.get('on'): return {'ok': True, 'new': True, 'name': nm, 'why': i.get('why') or 'off'}
            days = int(cfg.get('days') or 7)
            exp = (datetime.datetime.utcnow() + datetime.timedelta(days=days)).isoformat()
            c = {'id': len(cps) + 2000, 'code': 'W-' + ''.join(random.choice('ABCDEF0123456789') for _ in range(6)), 'customer_name': 'ترحيب المتجر — ' + str(b.get('p_name')),
                 'discount_type': i['discount_type'], 'discount_value': i['discount_value'], 'min_purchase': i['min_purchase'] or None, 'max_discount': i['max_discount'] or None,
                 'is_used': False, 'expires_at': exp, 'kind': 'welcome', 'phone_key': k, 'scope': i['scope'], 'main_cap': i['main_cap'], 'reminded': 0, 'created_at': now}
            cps.append(c); cust[0]['signup_coupon'] = c['code']
            return {'ok': True, 'new': True, 'name': nm, 'coupon': pick(c)}
        if fn == 'gmt_welcome_claim':
            d = re.sub(r'\D', '', str(b.get('p_phone') or ''))[-9:]
            if len(d) < 8: return {'ok': False, 'why': 'phone'}
            k = hashlib.md5(('gmt-welcome|' + d).encode()).hexdigest()
            if [c for c in cps if c.get('kind') == 'welcome' and c.get('phone_key') == k]: return {'ok': False, 'why': 'used'}
            i = info()
            if not i.get('on'): return {'ok': False, 'why': i.get('why') or 'off'}
            if [o for o in tbl('gmt_orders') if re.sub(r'\D', '', str(o.get('phone') or ''))[-9:] == d and not o.get('is_deleted') and o.get('order_number') != b.get('p_ref')]:
                return {'ok': False, 'why': 'old_customer'}
            if float(b.get('p_subtotal') or 0) < i['min_purchase']: return {'ok': False, 'why': 'min', 'min': i['min_purchase']}
            cd = 'W-' + ''.join(random.choice('ABCDEF0123456789') for _ in range(6))
            cps.append({'id': len(cps) + 1000, 'code': cd, 'customer_name': 'هديّة الترحيب — المتجر', 'discount_type': i['discount_type'], 'discount_value': i['discount_value'],
                        'min_purchase': i['min_purchase'] or None, 'max_discount': i['max_discount'] or None, 'is_used': True, 'used_at': now, 'kind': 'welcome', 'phone_key': k, 'order_ref': b.get('p_ref'), 'created_at': now})
            return {'ok': True, 'code': cd, 'discount_type': i['discount_type'], 'discount_value': i['discount_value'], 'min_purchase': i['min_purchase'], 'max_discount': i['max_discount'], 'scope': i['scope'], 'main_cap': i['main_cap']}
    def pw_rpc(self, fn, b):
        # (20 ت1 · TASK-0112) كالدوال الحقيقية: الكلمة في «جدولٍ مغلق» (_secrets — لا يُقرأ عبر REST) والقديمة تُرحَّل عند أوّل نجاح
        import hashlib, base64
        sec = DB.setdefault('_secrets', {})
        H = lambda pw: 'bf$' + hashlib.sha256(('salt|' + pw).encode()).hexdigest()
        uid = str(b.get('p_user')); users = [r for r in tbl('gmt_users') if str(r.get('id')) == uid]
        def check(pw):
            if not pw: return False
            if uid in sec: return sec[uid] == H(pw)
            if not users: return False
            u = users[0]; lh = u.get('password_hash') or ''
            ok = lh not in ('', '*') and (lh == base64.b64encode(pw.encode()).decode() or lh == pw)
            if ok: sec[uid] = H(pw); u['password_hash'] = '*'; u['password'] = None
            return ok
        def put(pw):
            sec[uid] = H(pw)
            for u in users: u['password_hash'] = '*'; u['password'] = None
        if fn == 'gmt_pw_check': return check(b.get('p_pw') or '')
        if fn == 'gmt_pw_change':
            if not check(b.get('p_old') or ''): return False
            put(b.get('p_new') or ''); return True
        if fn == 'gmt_pw_set':
            if not users: return False
            put(b.get('p_new') or ''); return True
    def rest(self, method):
        # (24 ت1 · seq 48) كـPostgREST الحيّ: جسمٌ بلا 'Content-Type: application/json' ⇒ 400 PGRST102.
        # كان المحاكي يقبل أيّ نوع فنجح «تأكيد الاستلام» في الاختبار وهو مرفوضٌ دائماً على القاعدة الحقيقية.
        if method in ('POST', 'PATCH') and self.path.startswith('/rest/v1/') and int(self.headers.get('Content-Length') or 0) > 0:
            ct = (self.headers.get('Content-Type') or '').split(';')[0].strip().lower()
            if ct not in ('application/json', 'application/vnd.pgrst.object+json', 'text/csv', 'application/x-www-form-urlencoded'):
                self.rfile.read(int(self.headers.get('Content-Length') or 0))
                return self.reply(400, {'code': 'PGRST102', 'details': None, 'hint': None, 'message': 'Content-Type not acceptable: ' + (ct or '(none)')})
        path, q, body = self.parse()
        # (seq 2294) كـPostgREST الحيّ: دفعة صفوف مفاتيحها مختلفة بلا ?columns= ⇒ 400 (من الصفحات فقط؛ بذر الاختبارات بلا apikey حرّ)
        if method == 'POST' and path.startswith('/rest/v1/') and self.headers.get('apikey') and 'columns=' not in self.path and isinstance(body, list) and body and all(isinstance(r, dict) for r in body) and any(set(r) != set(body[0]) for r in body):
            return self.reply(400, {'code': 'PGRST102', 'details': None, 'hint': None, 'message': 'All object keys must match'})
        if path == '/__reset': DB.clear(); OPTS.pop('max_rows', None); OPTS.pop('stock_log', None); return self.reply(200, {})
        if path == '/__opts': OPTS.update(body or {}); return self.reply(200, OPTS)
        if path == '/__dump': return self.reply(200, DB)
        m = re.match(r'^/rest/v1/rpc/(\w+)$', path)
        if m:
            fn = m.group(1)
            if fn == 'gmt_usage': return self.reply(200, [])
            if fn == 'gmt_center': return self.reply(200, {'center': False} if (body or {}).get('p_op') == 'me' else [])   # (CEN-Y01) ولا فرع مركز معتمد
            if fn in ('gmt_preorder_info', 'gmt_preorder_request') and OPTS.get('preorder'):   # (STO-Y14) كـtools/sql/sto_y14_preorder.sql — المنطق الكامل مفحوص بـtests/sql/run_sto_y14.sh
                q = (body or {}).get('p') or {}; inv = str(q.get('inv') or (body or {}).get('p_inv') or ''); I = OPTS['preorder'].get(inv); R = tbl('gmt_reservations')
                if not I: return self.reply(200, {'ok': False, 'why': 'product'})
                if fn == 'gmt_preorder_info': return self.reply(200, {'ok': True, **I})
                old = next((r for r in R if r.get('product_id') == inv and r.get('phone') == q.get('phone') and r['status'] == 'requested'), None)
                if old: return self.reply(200, {'ok': True, 'again': True, 'id': old['id'], 'qty': old['qty'], 'full': old['full_price'], 'deposit': round(old['full_price'] * .2)})
                if float(q.get('seen') or 0) != I['price']: return self.reply(200, {'ok': False, 'why': 'price', 'price': I['price']})
                n = int(q.get('qty') or 0); f = I['price'] * n; i = max([int(r['id']) for r in R] + [0]) + 1
                R.append({'id': i, 'name': q.get('name'), 'phone': q.get('phone'), 'address': q.get('address'), 'item': I.get('name', 'منتج'), 'qty': n, 'items_json': json.dumps([{'name': I.get('name', 'منتج'), 'qty': n, 'price': I['price'], 'product_id': inv}]), 'full_price': f, 'deposit': 0, 'remaining': f, 'status': 'requested', 'product_id': inv, 'created_by': 'store', 'notes': 'حجز من المتجر الإلكتروني', 'created_at': __import__('datetime').datetime.utcnow().isoformat() + '+00:00'})
                return self.reply(200, {'ok': True, 'id': i, 'qty': n, 'full': f, 'deposit': round(f * .2)})
            if fn == 'gmt_invoice_raise':   # (LNS-F55 م٢) كـtools/sql/lns_f55b_invoice_raise.sql — المنطق الكامل مفحوص بـtests/sql/run_b2727.sh
                p = (body or {}).get('p') or {}; OPS = tbl('_raise_ops')
                er = lambda t: self.reply(400, {'code': 'P0001', 'message': t})
                old = [o for o in OPS if o['op'] == p.get('op')]
                if old: return self.reply(200, {**old[0]['r'], 'again': True})
                it = next((x for x in tbl('invoice_items') if str(x.get('id')) == str(p.get('item_id'))), None)
                if not it: return er('القطعة مو موجودة')
                inv = next((x for x in tbl('invoices') if str(x.get('id')) == str(it.get('invoice_id'))), None); was = float(it.get('unit_price') or 0); now = round(float(p.get('price') or 0), 2)
                if inv.get('order_id') or inv.get('order_serial'): return er('فاتورة أوردر')
                if abs(was - float(p.get('seen') or 0)) > 0.004: return er('السعر تغيّر من جهاز تاني — افتح الفاتورة من جديد')
                if not now > was: return er('السعر للأعلى بس')
                if not (p.get('reason') or '').strip(): return er('السبب مطلوب')
                d = round((now - was) * float(it.get('qty') or 1), 2); col = bool(p.get('collected')); ext = col and bool(p.get('external'))
                it.update({'unit_price': now, 'actual_price': now, 'sale_price': now, 'total': round(now * float(it.get('qty') or 1), 2)})
                inv['total'] = round(float(inv.get('total') or 0) + d, 2); inv['paid_amount'] = round(float(inv.get('paid_amount') or 0) + (d if col else 0), 2)
                inv['paid_external'] = round(float(inv.get('paid_external') or 0) + (d if ext else 0), 2); inv['remaining_amount'] = round(inv['total'] - inv['paid_amount'], 2)
                inv['payment_status'] = 'paid' if inv['remaining_amount'] <= 0.004 else 'partial'
                r = {'ok': True, 'op': p.get('op'), 'item_id': it['id'], 'product': it.get('product_name'), 'qty': it.get('qty'), 'was': was, 'now': now, 'diff': d, 'collected': col, 'external': ext, **{k: inv[k] for k in ('total', 'paid_amount', 'paid_external', 'remaining_amount', 'payment_status')}}
                OPS.append({'op': p.get('op'), 'r': r}); return self.reply(200, r)
            if fn.startswith('gmt_talk_') or fn.startswith('gmt_pin_'):   # (LNS-F57 · HOME-F06) الهويّة من x-gmt-session متل الحيّ: 'tok-admin' إدارة · 'tok-<id>-<فرع>' موظّف
                import datetime, hashlib
                tk = self.headers.get('x-gmt-session') or ''; b = body or {}; adm = tk.startswith('tok-admin'); pp = tk.split('-')
                er = lambda t: self.reply(400, {'code': 'P0001', 'message': t}); now = datetime.datetime.utcnow().isoformat() + '+00:00'
                if not adm and len(pp) < 3: return er('GMT_LOGIN')
                br = None if adm else pp[2]; side = 'admin' if adm else 'branch'; T, M, PN = tbl('gmt_talks'), tbl('gmt_talk_msgs'), tbl('gmt_pins')
                if fn == 'gmt_talk_send':
                    p = b.get('p') or {}; dup = [m for m in M if m['op'] == p.get('op')]
                    if dup: return self.reply(200, {'talk': dup[0]['talk_id'], 'msg': dup[0]['id'], 'again': True})
                    if not (p.get('body') or p.get('img')): return er('اكتب رسالتك')
                    bk = p.get('branch') if adm else br
                    t = next((x for x in T if (str(x['id']) == str(p.get('talk')) if p.get('talk') else (x['ref_type'] == p.get('ref_type') and x['ref_id'] == p.get('ref_id') and x['branch_key'] == bk))), None)
                    if t and not adm and t['branch_key'] != br: return er('المحادثة مو لنقطتك')
                    if not t:
                        if p.get('talk'): return er('المحادثة مو موجودة')
                        t = {'id': len(T) + 1, 'branch_key': bk, 'ref_type': p.get('ref_type'), 'ref_id': p.get('ref_id'), 'ref_label': p.get('ref_label')}; T.append(t)
                    m = {'id': len(M) + 1, 'talk_id': t['id'], 'op': p.get('op'), 'side': side, 'who': 'الإدارة' if adm else 'سامر', 'body': p.get('body') or '', 'img': p.get('img'), 'at': now, 'seen': False}; M.append(m)
                    t.update({'wait': 'branch' if adm else 'admin', 'last_at': now, 'last_body': m['body'] or 'صورة'}); return self.reply(200, {'talk': t['id'], 'msg': m['id']})
                see = [t for t in T if adm or t['branch_key'] == br]
                if fn == 'gmt_talk_list':
                    return self.reply(200, [{**t, 'un': len([m for m in M if m['talk_id'] == t['id'] and m['side'] != side and not m['seen']]), 'k': 2 if t['wait'] == 'done' else 0 if t['wait'] == side else 1} for t in see if not b.get('p_ref_id') or (t['ref_type'] == b.get('p_ref_type') and t['ref_id'] == b.get('p_ref_id'))])
                if fn == 'gmt_talk_img':
                    m = next((m for m in M if m['id'] == b.get('p_msg') and any(t['id'] == m['talk_id'] for t in see)), None); return self.reply(200, m and m['img'])
                if fn in ('gmt_talk_open', 'gmt_talk_done'):
                    t = next((t for t in see if t['id'] == b.get('p_id')), None)
                    if not t: return er('المحادثة مو موجودة')
                    if fn == 'gmt_talk_done': t['wait'] = 'done' if b.get('p_done') else side; return self.reply(200, {'ok': True})
                    L = [m for m in M if m['talk_id'] == t['id']]
                    for m in L:
                        if m['side'] != side: m['seen'] = True
                    return self.reply(200, {'talk': t, 'side': side, 'msgs': [{**{k: m[k] for k in ('id', 'side', 'who', 'body', 'at')}, 'img': bool(m['img'])} for m in L]})
                w = 'a:admin' if adm else 'u:' + pp[1]; out = lambda x: {'set': bool(x), 'salt': x and x['salt'], 'hash': x and x['hash']}
                if fn == 'gmt_pin_mine': return self.reply(200, out(next((x for x in PN if x['who'] == w), None)))
                if fn == 'gmt_pin_set':
                    PN[:] = [x for x in PN if x['who'] != w]; v = b.get('p_pin')
                    if v is None: return self.reply(200, out(None))
                    x = {'who': w, 'pin': v, 'salt': 's1', 'hash': hashlib.sha256(('s1' + v).encode()).hexdigest()}; PN.append(x); return self.reply(200, out(x))
                if not adm: return er('GMT_LOGIN')
                if fn == 'gmt_pin_show': return self.reply(200, next((x['pin'] for x in PN if x['who'] == b.get('p_who')), None))
                if fn == 'gmt_pin_clear': PN[:] = [x for x in PN if x['who'] != b.get('p_who')]; return self.reply(200, True)
                return self.reply(200, [])
            if fn in ('gmt_fx_propose', 'gmt_fx_decide', 'gmt_fx_current', 'gmt_fx_set_unit', 'gmt_fx_reprice', 'gmt_fx_reprice_current', 'gmt_fx_save_cfg', 'gmt_fx_auto'):   # (ACC-D14) سعر الصرف المركزي — كالقاعدة
                import math, datetime
                R, L, b = tbl('gmt_fx_rates'), tbl('gmt_fx_log'), (body or {})
                now = datetime.datetime.utcnow().isoformat() + '+00:00'
                def _cur():
                    a = sorted([r for r in R if r.get('status') == 'approved'], key=lambda r: (str(r.get('decided_at') or ''), r.get('id') or 0))
                    return a[-1]['approved'] if a else None
                if fn == 'gmt_fx_current': return self.reply(200, _cur())
                SY, RUNS = tbl('gmt_product_syp'), tbl('gmt_fx_reprice_runs')
                def _reprice(rate, actor, rid=None):
                    du = 50
                    try: du = int(json.loads(([r for r in tbl('gmt_settings') if r.get('key') == 'fx_cfg'] or [{'value': '{}'}])[0]['value']).get('default_unit') or 50)
                    except Exception: pass
                    run = len(RUNS) + 1; byp = {str(x['product_id']): x for x in SY}; n = sk = 0
                    for pr in tbl('products'):
                        price = float(pr.get('price') or 0)
                        if price <= 0: sk += 1; continue
                        e = byp.get(str(pr['id']))
                        if not e: e = {'product_id': str(pr['id']), 'unit': None}; SY.append(e); byp[str(pr['id'])] = e
                        u = e.get('unit') or du
                        e.update({'usd_price': price, 'rate': rate, 'syp_price': math.ceil(round(price * rate, 6) / u) * u, 'priced_at': now, 'run_id': run}); n += 1
                    RUNS.append({'id': run, 'rate_id': rid, 'rate': rate, 'actor': actor, 'status': 'done', 'started_at': now, 'finished_at': now, 'total': n + sk, 'repriced': n, 'skipped': sk, 'failed': 0})
                    return {'run': run, 'total': n + sk, 'repriced': n, 'skipped': sk, 'failed': 0, 'rate': rate, 'default_unit': du}
                if fn == 'gmt_fx_reprice_current':
                    if not (b.get('p_actor') or '').strip(): return self.reply(400, {'code': 'P0001', 'message': 'الاسم مطلوب'})
                    rp = _reprice(_cur(), b['p_actor'])
                    L.append({'id': len(L) + 1, 'at': now, 'actor': b['p_actor'], 'action': 'reprice', 'old_rate': _cur(), 'new_rate': _cur(), 'detail': {'reprice': rp}})
                    return self.reply(200, rp)
                if fn == 'gmt_fx_save_cfg':
                    if not (b.get('p_actor') or '').strip(): return self.reply(400, {'code': 'P0001', 'message': 'الاسم مطلوب'})
                    c = b.get('p_cfg') or {}; ST = tbl('gmt_settings'); row = [r for r in ST if r.get('key') == 'fx_cfg']
                    if not row: ST.append({'key': 'fx_cfg', 'value': '{}'}); row = [ST[-1]]
                    cur = json.loads(row[0].get('value') or '{}'); nx = dict(cur)
                    if 'times' in c:
                        if not (1 <= len(c['times']) <= 2) or not all(re.match(r'^([01]\d|2[0-3]):[0-5]\d$', t) for t in c['times']): return self.reply(400, {'code': 'P0001', 'message': 'وقت غير صالح'})
                        nx['times'] = c['times']
                    if 'off_days' in c: nx['off_days'] = sorted(set(int(x) for x in c['off_days']))
                    if 'holidays' in c:
                        if not all(re.match(r'^\d{4}-\d{2}-\d{2}$', d) for d in c['holidays']): return self.reply(400, {'code': 'P0001', 'message': 'تاريخ غير صالح'})
                        nx['holidays'] = c['holidays']
                    if 'default_unit' in c:
                        if int(c['default_unit']) not in (10, 50, 100): return self.reply(400, {'code': 'P0001', 'message': 'الوحدة 10 أو 50 أو 100'})
                        nx['default_unit'] = int(c['default_unit'])
                    row[0]['value'] = json.dumps(nx)
                    L.append({'id': len(L) + 1, 'at': now, 'actor': b['p_actor'], 'action': 'cfg', 'detail': {'old': cur, 'new': nx}})
                    return self.reply(200, nx)
                if fn == 'gmt_fx_reprice': return self.reply(200, _reprice(float(b.get('p_rate')), b.get('p_actor'), b.get('p_rate_id')))
                if fn == 'gmt_fx_set_unit':
                    u = b.get('p_unit')
                    if u is not None and int(u) not in (10, 50, 100): return self.reply(400, {'code': 'P0001', 'message': 'الوحدة لازم 10 أو 50 أو 100'})
                    pr = [r for r in tbl('products') if str(r['id']) == str(b.get('p_product'))]
                    if not pr: return self.reply(400, {'code': 'P0001', 'message': 'المنتج غير موجود'})
                    e = [x for x in SY if str(x['product_id']) == str(b.get('p_product'))]
                    e = e[0] if e else (SY.append({'product_id': str(b.get('p_product'))}) or SY[-1])
                    rate, price = _cur(), float(pr[0].get('price') or 0); uu = int(u) if u is not None else 50
                    e.update({'unit': int(u) if u is not None else None, 'usd_price': price, 'rate': rate, 'syp_price': (math.ceil(round(price * rate, 6) / uu) * uu) if price > 0 else None, 'priced_at': now})
                    L.append({'id': len(L) + 1, 'at': now, 'actor': b.get('p_actor'), 'action': 'unit', 'old_rate': rate, 'new_rate': rate, 'detail': {'new_unit': u}})
                    return self.reply(200, e['syp_price'])
                def _man():   # (seq 2863) الرقم اليدوي شغّال؟
                    a = sorted([r for r in R if r.get('status') == 'approved'], key=lambda r: (str(r.get('decided_at') or ''), r.get('id') or 0))
                    return bool(a) and a[-1].get('source') == 'manual'
                def _apply(r, v, actor):
                    old = _cur(); r.update({'status': 'approved', 'approved': v, 'proposed': v, 'decided_by': actor, 'decided_at': now}); rp = _reprice(v, actor, r['id'])
                    L.append({'id': len(L) + 1, 'at': now, 'actor': actor, 'action': 'approve', 'rate_id': r['id'], 'old_rate': old, 'new_rate': v, 'detail': {'raw': r.get('raw'), 'proposed': v, 'reprice': rp}})
                if fn == 'gmt_fx_auto':
                    if not _man(): return self.reply(200, _cur())
                    sp = sorted([r for r in R if r.get('source') == 'sp-today' and r.get('raw') is not None and r.get('status') != 'error'], key=lambda r: r['id'])
                    if not sp: return self.reply(400, {'code': 'P0001', 'message': 'ما في قراءة سوق لنرجع عليها'})
                    _apply(sp[-1], math.ceil(float(sp[-1]['raw']) / 5.0) * 5 + 5, b.get('p_actor')); return self.reply(200, _cur())
                if fn == 'gmt_fx_propose':
                    raw = float(b.get('p_raw') or 0)
                    if raw < 50 or raw > 1000: return self.reply(400, {'code': 'P0001', 'message': 'سعر غير منطقي (%s)' % raw})
                    for r in R:
                        if r.get('status') == 'proposed': r['status'] = 'superseded'
                    nid = max([r.get('id') or 0 for r in R] + [0]) + 1; pr = raw if (b.get('p_source') or 'manual') == 'manual' else math.ceil(raw / 5.0) * 5 + 5   # seq 2110: اليدوي بلا تقريب
                    R.append({'id': nid, 'pair': 'USD/SYP', 'source': b.get('p_source') or 'manual', 'raw': raw, 'proposed': pr, 'approved': None, 'status': 'same' if pr == _cur() else 'kept' if (b.get('p_source') or 'manual') != 'manual' and _man() else 'proposed', 'fetched_at': now})
                    L.append({'id': len(L) + 1, 'at': now, 'actor': b.get('p_actor'), 'action': 'propose', 'rate_id': nid, 'old_rate': _cur(), 'new_rate': pr})
                    if R[-1]['source'] != 'manual' and R[-1]['status'] == 'proposed': _apply(R[-1], pr, 'آلي')
                    return self.reply(200, nid)
                rr = [r for r in R if str(r.get('id')) == str(b.get('p_id'))]
                if not (b.get('p_actor') or '').strip(): return self.reply(400, {'code': 'P0001', 'message': 'لازم اسم المعتمِد'})
                if not rr or rr[0].get('status') != 'proposed': return self.reply(400, {'code': 'P0001', 'message': 'الاقتراح غير موجود أو انحسم'})
                r, old = rr[0], _cur()
                if b.get('p_action') == 'approve':
                    v = float(b.get('p_rate') or r['proposed'])
                    if v < 50 or v > 1000: return self.reply(400, {'code': 'P0001', 'message': 'سعر غير منطقي'})
                    r.update({'status': 'approved', 'approved': v, 'decided_by': b['p_actor'], 'decided_at': now})
                    rp = _reprice(v, b['p_actor'], r['id'])
                    L.append({'id': len(L) + 1, 'at': now, 'actor': b['p_actor'], 'action': 'approve', 'rate_id': r['id'], 'old_rate': old, 'new_rate': v, 'detail': {'raw': r.get('raw'), 'proposed': r.get('proposed'), 'pct': round((v - old) / old * 100, 2) if old else None, 'reprice': rp}}); return self.reply(200, v)
                if b.get('p_action') == 'keep':
                    r.update({'status': 'kept', 'decided_by': b['p_actor'], 'decided_at': now})
                    L.append({'id': len(L) + 1, 'at': now, 'actor': b['p_actor'], 'action': 'keep', 'rate_id': r['id'], 'old_rate': old, 'new_rate': old}); return self.reply(200, old)
                return self.reply(400, {'code': 'P0001', 'message': 'إجراء غير معروف'})
            if fn in ('gmt_cc_accounts_list', 'gmt_cc_links_status', 'gmt_cc_questions_status'): return self.reply(200, [])  # (seq A1754 · CC-W7)
            if fn == 'gmt_cc_deliveries_status':  # (seq A1753) حالة رفعات Claude العادي — بلا محتوى
                return self.reply(200, [{k: r.get(k) for k in ('id','package','file_name','tool','size','uploaded_at','picked_at','picked_by')} for r in tbl('gmt_cc_deliveries')][::-1][:int((body or {}).get('p_limit') or 60)])
            if fn in ('add_branch_stock','deduct_branch_stock'):
                pid, br, qty = body['p_product_id'], body['p_branch_key'], float(body['p_qty'])
                rows = [r for r in tbl('products') if str(r['id']) == str(pid)]
                if not rows: return self.reply(400, {'code':'P0001','message':'المنتج %s غير موجود' % pid})
                r = rows[0]; cur = float(r.get(br) or 0)
                # (INV-F02) كالقاعدة: نفس رقم العمليّة على نفس المنتج/الفرع ⇒ 409 بلا تغيير
                op = unquote(self.headers.get('x-gmt-op') or ''); OP = (op, str(pid), br)
                if op and OP in tbl('_stock_ops'): return self.reply(409, {'code':'23505','message':'GMT_DUP_OP: الحركة مسجّلة من قبل — ما تغيّرت الكمّية'})
                delta = qty if fn=='add_branch_stock' else -abs(qty)
                # (TASK-0149) كالقاعدة الآن: الخصم فوق الرصيد يُرفض (false) ولا يتغيّر شيء · الإضافة بفرقٍ سالب تتوقّف عند الصفر
                if fn=='deduct_branch_stock' and cur + delta < 0: return self.reply(200, False)
                _b4 = dict(r); r[br] = max(0, cur + delta); _stock_log(self.headers, _b4, r)
                if op: tbl('_stock_ops').append(OP)
                if op: tbl('_stock_ops').append(OP)
                if br in ('china', 'germany'): _transit_fix({str(pid)})
                return self.reply(200, r[br])
            if fn in ('gmt_eu_apply_split', 'gmt_eu_undo_split'):   # كالقاعدة: يختم/يمسح split_applied_at
                rows = [r for r in tbl('gmt_eu_parcels') if str(r.get('id')) == str((body or {}).get('p_id'))]
                if not rows: return self.reply(200, {'ok': False, 'error': 'القطعة مو موجودة'})
                r = rows[0]
                if fn == 'gmt_eu_apply_split':
                    if len(r.get('parts') or []) < 2: return self.reply(200, {'ok': False, 'error': 'فكّك القطعة أوّلاً'})
                    r['split_applied_at'] = __import__('datetime').datetime.utcnow().isoformat() + '+00:00'
                    return self.reply(200, {'ok': True, 'inv': 'X', 'n': len(r.get('parts') or [])})
                r['split_applied_at'] = None; return self.reply(200, {'ok': True})
            if fn == 'gmt_tracking_health':   # (B1541) صحّة بوتات التتبّع — قراءة بس · الشكل من tbl('gmt_tracking_health') إذا انزرع
                rows = tbl('gmt_tracking_health')
                return self.reply(200, rows[0] if rows else {'bots': []})
            if fn == 'gmt_eu_set_rate':   # (B1492) سعر صرف فاتورة التجميع — الدولار = اليورو × السعر
                b = body or {}; rows = [r for r in tbl('import_log') if str(r.get('id')) == str(b.get('p_inv'))]
                if not rows or rows[0].get('status') != 'transit': return self.reply(200, {'ok': False, 'error': 'الفاتورة انستلمت — سعرها ثابت'})
                r = rows[0]; rate = float(b.get('p_rate') or 0); r['eur_rate'] = rate
                for it in (r.get('items_snapshot') or []):
                    e = it.get('eur') or {}
                    if e.get('total') is not None: e['rate'] = rate; it['unit_price'] = round(round(float(e['total']) * rate, 2) / float(it.get('qty') or 1), 4)
                r['total_amount'] = round(sum(float(it.get('unit_price') or 0) * float(it.get('qty') or 1) for it in (r.get('items_snapshot') or [])), 2)
                return self.reply(200, {'ok': True, 'inv': r.get('inv_number'), 'rate': rate, 'total': r['total_amount']})
            if fn == 'gmt_eu_sweep':
                return self.reply(200, {"ok": False, "error": "no_key", "checked": 0, "changed": 0, "moved": 0})
            if fn == 'gmt_server_now':                  # (POS-F05) ساعة الخادم — OPTS srv_now يزيّفها
                import datetime as _dt
                return self.reply(200, OPTS.get('srv_now') or _dt.datetime.now(_dt.timezone.utc).isoformat())
            if fn == 'next_stock_transfer_number':      # كالقاعدة: TRF-00011 (أكبر رقمٍ بخمس خانات + 1)
                nums = [int(m2.group(1)) for r in tbl('branch_stock_transfers') for m2 in [re.match(r'^TRF-(\d{5})$', str(r.get('transfer_number') or ''))] if m2]
                return self.reply(200, 'TRF-%05d' % ((max(nums) if nums else 0) + 1))
            if fn in ('gmt_pw_check','gmt_pw_change','gmt_pw_set') and not OPTS.get('no_pw_fn'):
                return self.reply(200, self.pw_rpc(fn, body or {}))
            if fn.startswith('gmt_voucher_') or fn in ('gmt_coupon_check','gmt_coupon_redeem','gmt_welcome_info','gmt_welcome_claim','gmt_store_register','gmt_store_track','gmt_store_stats_sum','gmt_store_tiers','gmt_ref_mine','gmt_ref_claim','gmt_ref_rewards','gmt_cart_ping','gmt_cart_reminders','gmt_store_me','gmt_coupon_attach','gmt_customer_coupons','gmt_story_claim','gmt_story_decide','gmt_story_grant','gmt_story_grant_v','gmt_story_approve_v','gmt_story_registered','gmt_story_public') and not OPTS.get('no_coupon_fn'):
                return self.reply(200, self.coupon_rpc(fn, body or {}))
            if fn in ('gmt_stock_snapshot','gmt_stock_snapshot_void','gmt_stock_balance','gmt_stock_moves_list','gmt_stock_loss_classify','gmt_stock_pending_transfers','gmt_stock_close','gmt_stocktake_post') and not OPTS.get('no_bal_fn'):
                try: return self.reply(200, self.bal_rpc(fn, body or {}))
                except ValueError as e: return self.reply(400, {'code': 'P0001', 'message': str(e)})
            if fn == 'gmt_store_patch' and OPTS.get('store_patch'):   # (INV-F43) مختصر tools/sql/inv_f43_store_patch.sql
                b = body or {}; st = [r for r in tbl('gmt_store') if str(r.get('id')) == '1']; it = b.get('p_items') or []; CALLS.append({'fn': fn, 'n': len(it)})
                if not st: return self.reply(200, {'ok': False, 'why': 'none'})
                if st[0].get('updated_at') != b.get('p_prev'): return self.reply(200, {'ok': False, 'why': 'conflict'})
                by = {x['id']: x for x in it}; pr = st[0].get('products') or []
                if len([1 for x in pr if x.get('id') in by]) != len(it): return self.reply(200, {'ok': False, 'why': 'ids'})
                st[0]['products'] = [by.get(x.get('id'), x) for x in pr]; st[0]['updated_at'] = '2026-12-30T10:00:%02d.%06d+00:00' % (next(SEQ) % 60, next(SEQ)); return self.reply(200, {'ok': True, 'n': len(it), 'updated_at': st[0]['updated_at']})
            if fn == 'gmt_box_commit' and OPTS.get('box_fn'):   # (CRIT-F04) مختصر tools/sql/CRIT_F04_box_commit.sql — المنطق الكامل مفحوص بـt_box_commit_sql.py
                p = (body or {}).get('p') or {}; bk = p.get('branch_key'); CALLS.append(p)
                old = [r for r in tbl('gmt_settlements') if (r.get('snapshot') or {}).get('op') == p.get('op')]
                if old: return self.reply(200, {'ok': True, 'dup': True, 'settlement_id': old[0]['id'], 'settlement_no': old[0]['settlement_no'], 'moves': [t for t in tbl('branch_transfers') if t.get('settlement_id') == old[0]['id']]})
                cur = [t for t in tbl('branch_transfers') if t.get('branch_key') == bk and t.get('status') != 'cancelled']
                if len(cur) != p['seen']['n'] or abs(sum(float(t.get('amount') or 0) for t in cur) - p['seen']['sum']) > .005: return self.reply(400, {'code': 'P0001', 'message': 'GMT: تغيّر الصندوق من جهاز تاني — راجع المعاينة من جديد'})
                sid = next(SEQ); no = 'GMT-S-%05d' % sid; mv = []
                tbl('gmt_settlements').append(dict(p['settlement'], id=sid, settlement_no=no, branch_key=bk, snapshot=dict(p['settlement'].get('snapshot') or {}, op=p['op'])))
                for c in tbl('invoice_commissions'):
                    if c['id'] in (p.get('approve') or []): c['approved'] = True
                    if p.get('split') and c['id'] == p['split']['id']: c['amount'] = p['split']['pay']
                    if c['id'] in [x['id'] for x in p.get('stamp') or []]: c.update(paid=True, settlement_id=sid, paid_from=p.get('paid_from') or None)
                for k, x in enumerate(p.get('moves') or []):
                    t = dict(x, id=next(SEQ), branch_key=bk, status='received', settlement_id=sid, transfer_number='WD-%s-%d' % (no, k + 1), created_at='2026-12-23T10:00:00+00:00'); tbl('branch_transfers').append(t); mv.append(t)
                if OPTS.pop('box_lose_reply', 0): return self.reply(503, {'message': 'HTTP 503'})
                return self.reply(200, {'ok': True, 'dup': False, 'settlement_id': sid, 'settlement_no': no, 'moves': mv, 'rest_id': next(SEQ) if p.get('split') else None})
            if fn == 'gmt_product_relink' and not OPTS.get('no_relink_fn'):   # (INV-F04 · A1427) كالقاعدة tools/sql/a1427_product_relink.sql
                b = body or {}; f, to = str(b.get('p_from') or ''), str(b.get('p_to') or '')
                if not f or not to or f == to: return self.reply(400, {'code': 'P0001', 'message': 'رقم المنتج القديم والجديد لازم يكونوا مختلفين'})
                tgt = [r for r in tbl('products') if str(r.get('id')) == to]
                if not tgt: return self.reply(400, {'code': 'P0001', 'message': 'المنتج الباقي %s مو موجود' % to})
                moved, total = {}, 0
                for tn in list(DB.keys()):
                    if tn in ('products', 'stock_moves', 'gmt_stock_snapshot_lines', 'gmt_audit'): continue
                    for cn in ('product_id', 'item_id'):
                        n = 0
                        for r in tbl(tn):
                            if str(r.get(cn)) == f: r[cn] = to; n += 1
                        if n: moved[tn + '.' + cn] = n; total += n
                n = 0
                for r in tbl('import_log'):
                    it = r.get('items_snapshot')
                    if isinstance(it, list) and any(isinstance(x, dict) and str(x.get('id')) == f for x in it):
                        r['items_snapshot'] = [dict(x, id=to, merged_from=f) if isinstance(x, dict) and str(x.get('id')) == f else x for x in it]; n += 1
                if n: moved['import_log.items_snapshot'] = n; total += n
                tbl('gmt_audit').append({'id': next(SEQ), 'at': __import__('datetime').datetime.utcnow().isoformat() + '+00:00', 'actor': b.get('p_by') or 'النظام', 'action': 'product_relink', 'entity': 'products', 'entity_id': f, 'new_value': to, 'meta': {'into': to, 'moved': moved, 'total': total}})
                return self.reply(200, {'ok': True, 'moved': moved, 'total': total})
            if fn in ('gmt_create_pos','gmt_retire_pos','gmt_pos_status','gmt_pos_change_secret') and not OPTS.get('no_pos_fn'):
                return self.reply(200, self.pos_rpc(fn, body or {}))
            return self.reply(404, {'code':'PGRST202','message':'Could not find the function'})
        m = re.match(r'^/rest/v1/(\w+)$', path)
        if not m: return self.reply(404, {'message':'not found'})
        t = m.group(1)
        if t.startswith('_'): return self.reply(401, {'code':'42501','message':'permission denied'})
        if t in MISSING or t in OPTS.get('missing', []): return self.reply(404, {'code':'42P01','message':'relation "%s" does not exist' % t})
        if method == 'GET':
            rows = self.filt(t, q)
            if t in SCHEMA: rows = [dict({c: None for c in SCHEMA[t]}, **r) for r in rows]
            rows = self.proj(rows, q)
            if OPTS.get('max_rows'): rows = rows[:int(OPTS['max_rows'])]   # (ARC-MD-06#19) كـSupabase: سقف Max Rows الصامت مهما كان limit
            # كـPostgREST: ‎.single()‎ (Accept: vnd.pgrst.object+json) ⇒ كائنٌ واحد، أو 406 إن لم يكن صفّاً واحداً بالضبط (TASK-0162)
            if 'vnd.pgrst.object' in (self.headers.get('Accept') or ''):
                if len(rows) != 1: return self.reply(406, {'code': 'PGRST116', 'message': 'JSON object requested, multiple (or no) rows returned'})
                return self.reply(200, rows[0])
            return self.reply(200, rows)
        if method in ('POST','PATCH'):
            rr = body if isinstance(body, list) else [body or {}]
            for c in OPTS['reject_cols']:
                if any(c in (x or {}) for x in rr):
                    return self.reply(400, {'code':'PGRST204','message':"Could not find the '%s' column of '%s' in the schema cache" % (c, t)})
            # (A1382) قيود CHECK «قيمة من قائمة» متل القاعدة الحيّة (db_checks.json) — «شحنة جاية إلي» انرفضت حيّاً والـmock كان بيقبلها
            for col, allowed in (DB_CHECKS.get(t) or {}).items():
                if t in OPTS.get('no_checks', []): break
                for x in rr:
                    if col in (x or {}) and (x or {}).get(col) is not None and str(x[col]) not in allowed:
                        if __import__('os').environ.get('CHECK_LOG'):
                            open(__import__('os').environ['CHECK_LOG'], 'a', encoding='utf-8').write('%s.%s=%s ref=%s\n' % (t, col, x[col], self.headers.get('Referer') or '-'))
                        return self.reply(400, {'code':'23514','details':None,'hint':None,'message':'new row for relation "%s" violates check constraint "%s_%s_check"' % (t, t, col)})
            # (TASK-A0534) كالقاعدة الحيّة: stock_transfer_items_qty_check = qty >= 0 (كان qty > 0 فرُفض وسم البند الفاشل qty=0 دون أن تراه الاختبارات)
            if t == 'stock_transfer_items' and any((x or {}).get('qty') is not None and float((x or {}).get('qty')) < float(OPTS.get('transfer_qty_min', 0)) for x in rr):
                return self.reply(400, {'code':'23514','message':'new row for relation "stock_transfer_items" violates check constraint "stock_transfer_items_qty_check"'})
        if t == 'import_log' and OPTS.get('pur_guard') and method in ('POST', 'PATCH', 'DELETE'):
            g = self.pur_guard(method, q, body)
            if g: return g
        if method == 'POST':
            rows = body if isinstance(body, list) else [body]
            if t in OPTS['fail_post']:                 # (TASK-0010) فشلٌ مُحاكى مرّةً لكل ظهورٍ للجدول في القائمة
                OPTS['fail_post'].remove(t); return self.reply(500, {'message': 'simulated failure on ' + t})
            if t == 'invoice_items':   # (CRIT-F60) كالقاعدة الحقيقية: id مفتاح أساسي ⇒ نفس السطر ما بينكتب مرتين، والدفعة كلّها أو ولا شي
                _has = {str(x.get('id')) for x in tbl(t)}
                if any(isinstance(r, dict) and r.get('id') is not None and str(r['id']) in _has for r in (body if isinstance(body, list) else [body])):
                    return self.reply(409, {'code': '23505', 'message': 'duplicate key value violates unique constraint "invoice_items_pkey"'})
            if t == 'invoices' and OPTS.get('unique_invoices'):   # كالقاعدة الحقيقية: inv_number فريد · client_ref فريد إن وُجد
                for r in rows:
                    for col, idx in (('inv_number', 'invoices_inv_number_key'), ('client_ref', 'invoices_client_ref_key')):
                        v = (r or {}).get(col)
                        if v is not None and any(x.get(col) == v for x in tbl(t)):
                            return self.reply(409, {'code': '23505', 'message': 'duplicate key value violates unique constraint "%s"' % idx})
            for col in (OPTS.get('unique_cols') or {}).get(t, []):   # (P0-أ · A1376) فهرس فريد جزئي (القيمة مو null) — ذرّي للدفعة كلّها متل القاعدة
                vs = [(r or {}).get(col) for r in rows if (r or {}).get(col) is not None]
                if len(vs) != len(set(map(str, vs))) or any(str(x.get(col)) in set(map(str, vs)) for x in tbl(t) if x.get(col) is not None):
                    return self.reply(409, {'code': '23505', 'message': 'duplicate key value violates unique constraint "uq_%s_%s"' % (t, col)})
            _dep_now = __import__('datetime').datetime.utcnow().isoformat() + '+00:00'
            out = []
            oc = dict(q).get('on_conflict'); merge = 'merge-duplicates' in (self.headers.get('Prefer') or ''); ignore = 'ignore-duplicates' in (self.headers.get('Prefer') or '')
            for r in rows:
                r = dict(r)
                if oc and merge:   # كما يفعل PostgREST: upsert حقيقي على عمود (أو أعمدة) التعارض
                    ocs = [c.strip() for c in oc.split(',')]
                    ex = [x for x in tbl(t) if all(x.get(c) == r.get(c) for c in ocs)]
                    if ex: ex[0].update(r); out.append(ex[0]); continue
                if oc and ignore and any(all(str(x.get(c)) == str(r.get(c)) for c in oc.split(',')) and all(r.get(c) is not None for c in oc.split(',')) for x in tbl(t)): continue   # (TASK-0187) ON CONFLICT DO NOTHING: لا يُعاد في الردّ
                if t in OPTS.get('pk_unique', []) and r.get('id') is not None and any(str(x.get('id')) == str(r['id']) for x in tbl(t)):   # (SH-F12) كالقاعدة: المفتاح الأساسي فريد
                    return self.reply(409, {'code': '23505', 'message': 'duplicate key value violates unique constraint "%s_pkey"' % t})
                if 'id' not in r: r['id'] = str(uuid.uuid4()) if t == 'products' else next(SEQ)
                if t == 'gmt_custody' and not r.get('no'): r['no'] = 'CUS-%04d' % (len(tbl('gmt_custody')) + 1)   # كالقاعدة: gmt_custody_no_seq
                if t in ('gmt_deposits', 'gmt_deposit_events'): r.setdefault('created_at', _dep_now)   # (ACC-D03) كالقاعدة: default now() — نفس اللحظة لكلّ صفوف الطلب
                r.setdefault('created_at','2026-10-07T00:00:00Z')
                if t in ('gmt_buy_plans', 'gmt_buy_plan_items'): r.setdefault('voided', False)   # كالقاعدة الحيّة: voided NOT NULL default false
                if t == 'gmt_eu_parcels': r['created_at'] = __import__('datetime').datetime.utcnow().isoformat() + '+00:00'; r.pop('eur_total', None); r.setdefault('status', 'bought'); _eu_fix(r)
                tbl(t).append(r); out.append(r)
            if t == 'products': _transit_fix({str(x.get('id')) for x in out})
            if t == 'import_log': _transit_fix(_snap_ids(out))
            if t in OPTS['drop_reply']:                # (TASK-0010) أُدرج فعلاً ثمّ ضاع الردّ (انقطاع) — لا يُرسَل شيء
                OPTS['drop_reply'].remove(t); self.close_connection = True; return
            return self.reply(201, out)
        if method == 'PATCH':
            rows = self.filt(t, q)
            if t == 'gmt_orders' and OPTS['unique_order_invoice'] and body and body.get('invoice_id') is not None:
                for r in rows:
                    if any(o is not r and o.get('invoice_id') == body['invoice_id'] for o in tbl(t)):
                        return self.reply(409, {'code':'23505','message':'duplicate key value violates unique constraint "gmt_orders_one_order_per_invoice"'})
            if t in OPTS['rls_block']: rows = []
            _old_ids = _snap_ids(rows) if t == 'import_log' else set()
            if t in OPTS.get('touch_updated', []) and not (body or {}).get('updated_at'):   # (SH-F12) كتريغر القاعدة: كلّ تعديل بيجدّد updated_at
                body = dict(body or {}); body['updated_at'] = __import__('datetime').datetime.utcnow().isoformat() + '+00:00'
            for r in rows:
                _b4 = dict(r) if t == 'products' else None
                if t == 'gmt_eu_parcels':
                    _o = r.get('status'); b2 = dict(body or {}); b2.pop('eur_total', None); b2.pop('stage_dates', None); r.update(b2); _eu_fix(r, _o)
                else: r.update(body or {})
                if _b4 is not None: _stock_log(self.headers, _b4, r)
            if t == 'products' and any(k in (body or {}) for k in ('china', 'germany')): _transit_fix({str(x.get('id')) for x in rows})
            if t == 'import_log': _transit_fix(_old_ids | _snap_ids(rows))
            return self.mut_reply(rows)
        if method == 'DELETE':
            rows = self.filt(t, q)
            if t in OPTS['rls_block'] or t in OPTS['block_delete']: rows = []
            DB[t] = [r for r in tbl(t) if r not in rows]
            if t == 'invoices' and rows:   # FK invoice_items.invoice_id ON DELETE CASCADE
                _gone = {str(r.get('id')) for r in rows}; DB['invoice_items'] = [x for x in tbl('invoice_items') if str(x.get('invoice_id')) not in _gone]
            if t == 'import_log': _transit_fix(_snap_ids(rows))
            return self.mut_reply(rows)
    # (TASK-A0548) كمشغّل القاعدة import_log_guard: سببٌ إجباري لتعديل الكميات/الأسعار/البنود/المجموع والحذف · لا حذف لمُرحَّلة · لا رقم مكرَّر · سجلّ بـ«من/الصفحة/السبب»
    def pur_guard(self, method, q, body):
        import copy as _cp
        hd = lambda k: (unquote(self.headers.get(k) or '').strip() or None)
        actor, page, why = hd('x-gmt-actor') or 'غير معروف (صفحة بلا تعريف)', hd('x-gmt-page'), hd('x-gmt-reason')
        num = lambda v: (float(v) if re.match(r'^\s*-?[0-9]+(\.[0-9]+)?\s*$', str(v if v is not None else '')) else 0.0)
        hist = lambda rid, op, old: tbl('import_log_history').append({'hid': next(SEQ), 'row_id': rid, 'op': op, 'old_row': _cp.deepcopy(old), 'actor': actor, 'page': page, 'reason': why, 'changed_at': '2026-11-22T10:00:00Z'})
        err = lambda m: (self.reply(400, {'code': 'P0001', 'message': m}), True)[1]   # True ⇒ الطلب انتهى بالرفض
        if method == 'POST':
            for r in (body if isinstance(body, list) else [body or {}]):
                n = str((r or {}).get('inv_number') or '')
                if re.search(r'[0-9]', n) and any(x.get('inv_number') == n for x in tbl('import_log')):
                    return err('GMT_DUP_INV_NUMBER: رقم فاتورة الشراء %s مستخدَم لفاتورةٍ أخرى' % n)
            return None
        rows = self.filt('import_log', q)
        for r in rows:
            if method == 'DELETE':
                if r.get('transferred'): return err('GMT_DELETE_TRANSFERRED: فاتورة الشراء %s مُرحَّلة للمخزون — لا تُحذف' % r.get('inv_number'))
                if not why: return err('GMT_REASON_REQUIRED: حذف فاتورة الشراء %s يحتاج سبباً مكتوباً' % r.get('inv_number'))
                hist(r.get('id'), 'DELETE', r); continue
            nw = dict(r); nw.update(body or {})
            if nw.get('inv_number') != r.get('inv_number') and any(x is not r and x.get('inv_number') == nw.get('inv_number') for x in tbl('import_log')):
                return err('GMT_DUP_INV_NUMBER: رقم فاتورة الشراء %s مستخدَم لفاتورةٍ أخرى' % nw.get('inv_number'))
            oa, na = r.get('items_snapshot') or [], nw.get('items_snapshot') or []
            sens = any(nw.get(k) != r.get(k) for k in ('inv_number', 'supplier', 'inv_date', 'inv_type', 'currency')) or num(nw.get('total_amount')) != num(r.get('total_amount')) \
                or len(oa) != len(na) or any(num(a.get('qty')) != num(b2.get('qty')) or num(a.get('unit_price')) != num(b2.get('unit_price')) for a, b2 in zip(oa, na))
            if sens and not why: return err('GMT_REASON_REQUIRED: تعديل كميات أو أسعار أو بنود أو مجموع فاتورة الشراء %s يحتاج سبباً مكتوباً' % r.get('inv_number'))
            if json.dumps(nw, sort_keys=True, default=str) != json.dumps(r, sort_keys=True, default=str): hist(r.get('id'), 'UPDATE', r)
        return None
    def bal_rpc(self, fn, b):
        """(BAL-B1 · seq A1342) كالقاعدة tools/sql/a1342_bal_snapshots.sql — لقطة المخزون والموازنة."""
        import hashlib, datetime
        BRS = ['china', 'daraa', 'fakhouri', 'germany', 'haleb', 'hny_sbyl', 'homs', 'kurani', 'sarmada']
        snaps, lines = tbl('gmt_stock_snapshots'), tbl('gmt_stock_snapshot_lines')
        if fn == 'gmt_stock_snapshot':
            sid = max([int(s['id']) for s in snaps] or [0]) + 1
            now = OPTS.get('bal_now') or (datetime.datetime.utcnow().isoformat() + '+00:00')
            s = {'id': sid, 'taken_at': now, 'label': b.get('p_label'), 'kind': b.get('p_kind') or 'manual', 'taken_by': b.get('p_by'), 'note': b.get('p_note'), 'voided_at': None, 'voided_by': None, 'void_reason': None}
            tot, hs = {}, []
            for k in BRS:
                n = q = v = 0
                for p in tbl('products'):
                    x = float(p.get(k) or 0)
                    if not x: continue
                    lines.append({'snapshot_id': sid, 'branch_key': k, 'product_id': str(p['id']), 'product_name': p.get('name'), 'barcode': p.get('barcode'), 'qty': x, 'cost_price': p.get('cost_price')})
                    n += 1; q += x; v += x * float(p.get('cost_price') or 0); hs.append('%s|%s|%s' % (k, p['id'], x))
                if n: tot[k] = {'items': n, 'qty': q, 'value': round(v, 2)}
            s['totals'] = tot; s['hash'] = hashlib.md5(','.join(hs).encode()).hexdigest(); snaps.append(s)
            return {'id': sid, 'totals': tot, 'hash': s['hash']}
        if fn == 'gmt_stock_snapshot_void':
            if any(str(b.get('p_id')) in (str(c['from_snapshot']), str(c['to_snapshot'])) for c in tbl('gmt_stock_closings')): raise ValueError('closed')
            for s in snaps:
                if str(s['id']) == str(b.get('p_id')) and not s.get('voided_at'):
                    s['voided_at'] = '2026-12-05T00:00:00+00:00'; s['voided_by'] = b.get('p_by'); s['void_reason'] = b.get('p_reason'); return True
            return False
        def kind(m):
            rt, ri, r = m.get('ref_type'), m.get('ref_id'), m.get('reason')
            if rt in ('rebuild', 'count'): return 'settle'
            if rt in ('warranty', 'warranty_replace', 'warranty_return'): return 'returns'   # (BAL-F11 · a1435) بديل الكفالة
            if ri and any((str(t.get('id')) == str(ri) or t.get('transfer_number') == ri) and t.get('from_branch') in ('rebuild', 'count') for t in tbl('branch_stock_transfers')): return 'settle'
            return {'purchase': 'purchase', 'transfer_in': 'transfer_in', 'transfer_out': 'transfer_out', 'sale': 'sales', 'store_order': 'sales', 'admin_invoice': 'sales', 'return': 'returns'}.get(r, 'manual')
        if fn == 'gmt_stock_loss_classify':
            ids = [int(i) for i in (b.get('p_ids') or [])]; k = 0
            for m in tbl('stock_moves'):
                if int(m['id']) in ids and float(m.get('delta') or 0) < 0:
                    tbl('gmt_stock_loss_reasons').append({'id': len(tbl('gmt_stock_loss_reasons')) + 1, 'move_id': int(m['id']), 'reason': b.get('p_reason'), 'note': b.get('p_note'), 'by_name': b.get('p_by')}); k += 1
            return k
        if fn == 'gmt_stock_pending_transfers':
            out = []
            for t in tbl('branch_stock_transfers'):
                if t.get('status') not in ('pending', 'sent', 'shortage') or t.get('from_branch') in ('rebuild', 'count') or t.get('to_branch') in ('rebuild', 'count'): continue
                it = [i for i in tbl('stock_transfer_items') if str(i.get('transfer_id')) == str(t['id'])]
                out.append({'id': str(t['id']), 'transfer_number': t.get('transfer_number'), 'from_branch': t.get('from_branch'), 'to_branch': t.get('to_branch'), 'status': t.get('status'), 'created_at': t.get('created_at'), 'created_by': t.get('created_by'),
                            'items': len(it), 'qty': sum(float(i.get('qty') or 0) for i in it), 'value': sum(float(i.get('qty') or 0) * float(i.get('unit_cost') or 0) for i in it)})
            return out
        if fn == 'gmt_stock_close':
            cl = tbl('gmt_stock_closings'); fs = next((x for x in snaps if str(x['id']) == str(b.get('p_snapshot'))), None)
            if not fs or fs.get('voided_at') or any(str(c['from_snapshot']) == str(fs['id']) for c in cl): raise ValueError('close refused')
            to = self.bal_rpc('gmt_stock_snapshot', {'p_label': b.get('p_label'), 'p_kind': 'closing', 'p_by': b.get('p_by')})
            tsnap = next(x for x in snaps if x['id'] == to['id'])
            rows = self.bal_rpc('gmt_stock_balance', {'p_snapshot': fs['id'], 'p_to': tsnap['taken_at']})
            loss = self.bal_rpc('gmt_stock_moves_list', {'p_snapshot': fs['id'], 'p_to': tsnap['taken_at'], 'p_kind': 'loss'})
            pend = self.bal_rpc('gmt_stock_pending_transfers', {})
            sm = {'from': {'id': fs['id'], 'label': fs['label'], 'at': fs['taken_at']}, 'to': {'id': to['id'], 'at': tsnap['taken_at']}, 'opening_value': sum(r['opening'] * float(r['cost_price'] or 0) for r in rows),
                  'closing_value': sum(r['expected'] * float(r['cost_price'] or 0) for r in rows), 'short_qty': -sum(r['settle_down'] for r in rows), 'short_value': -sum(r['settle_down'] * float(r['cost_price'] or 0) for r in rows),
                  'over_qty': sum(r['settle_up'] for r in rows), 'over_value': sum(r['settle_up'] * float(r['cost_price'] or 0) for r in rows), 'manual_qty': sum(r['manual'] for r in rows), 'rows': len(rows),
                  'unclassified': len([x for x in loss if not x['loss_reason']]), 'pending_transfers': len(pend)}
            c = {'id': len(cl) + 1, 'closed_at': tsnap['taken_at'], 'label': b.get('p_label'), 'from_snapshot': fs['id'], 'to_snapshot': to['id'], 'closed_by': b.get('p_by'), 'note': b.get('p_note'), 'summary': sm, 'rows': rows, 'losses': loss, 'pending': pend, 'hash': 'abcdef1234'}
            cl.append(c); return {'id': c['id'], 'to_snapshot': to['id'], 'hash': c['hash'], 'summary': sm}
        if fn == 'gmt_stocktake_post':   # (BAL-F05) يطابق دالّة القاعدة: قيد عجز/زيادة لكلّ فرع + رفض الترحيل المكرّر + مطابقة الملخّص
            cl = tbl('gmt_stock_closings'); ent = tbl('gmt_stocktake_entries'); c = next((x for x in cl if str(x['id']) == str(b.get('p_closing'))), None)
            if not c: raise ValueError('closing missing')
            if any(str(e['closing_id']) == str(c['id']) for e in ent): raise ValueError('already posted')
            per = {}
            for r in c['rows']:
                d = per.setdefault(r['branch_key'], {'sq': 0, 'sv': 0.0, 'oq': 0, 'ov': 0.0}); cp = float(r.get('cost_price') or 0)
                d['sq'] += -min(r['settle_down'], 0); d['sv'] += -min(r['settle_down'], 0) * cp; d['oq'] += max(r['settle_up'], 0); d['ov'] += max(r['settle_up'], 0) * cp
            net = 0.0
            for bk, d in per.items():
                if d['sv'] > 0: ent.append({'id': len(ent) + 1, 'closing_id': c['id'], 'branch_key': bk, 'entry_type': 'shortage', 'qty': d['sq'], 'value_usd': round(d['sv'], 2), 'effect_usd': -round(d['sv'], 2)}); net -= round(d['sv'], 2)
                if d['ov'] > 0: ent.append({'id': len(ent) + 1, 'closing_id': c['id'], 'branch_key': bk, 'entry_type': 'overage', 'qty': d['oq'], 'value_usd': round(d['ov'], 2), 'effect_usd': round(d['ov'], 2)}); net += round(d['ov'], 2)
            return {'closing': c['id'], 'entries': len([e for e in ent if e['closing_id'] == c['id']]), 'net_effect_usd': net}
        sid = str(b.get('p_snapshot')); s = next((x for x in snaps if str(x['id']) == sid), None)
        if not s: return []
        to = b.get('p_to') or '9999'
        prods = {str(p['id']): p for p in tbl('products')}
        cat = lambda p: p.get('group_name') or p.get('category') or 'بلا قسم'
        if fn == 'gmt_stock_moves_list':
            out = []
            for m in sorted(tbl('stock_moves'), key=lambda m: (str(m.get('created_at')), int(m['id'])), reverse=True):
                if not (s['taken_at'] < str(m.get('created_at') or '') <= to): continue
                if b.get('p_branch') and m.get('branch_key') != b['p_branch']: continue
                kd = kind(m); dl = float(m.get('delta') or 0)
                if b.get('p_kind') == 'loss' and not (dl < 0 and kd in ('settle', 'manual')): continue
                if b.get('p_kind') == 'unsourced' and kd != 'manual': continue
                p = prods.get(str(m.get('item_id')), {}); lr = [r for r in tbl('gmt_stock_loss_reasons') if r['move_id'] == int(m['id'])]; lr = lr[-1] if lr else {}
                tr = next((t for t in tbl('branch_stock_transfers') if m.get('ref_id') and (str(t.get('id')) == str(m['ref_id']) or t.get('transfer_number') == m['ref_id'])), {})
                out.append({'id': int(m['id']), 'created_at': m.get('created_at'), 'branch_key': m.get('branch_key'), 'item_id': str(m.get('item_id')), 'item_name': p.get('name') or m.get('item_name'), 'delta': dl, 'kind': kd, 'reason': m.get('reason'), 'ref_type': m.get('ref_type'),
                            'ref_label': tr.get('transfer_number') or m.get('ref_id'), 'user_name': m.get('user_name') or m.get('actor'), 'page': (m.get('detail') or {}).get('page') or m.get('note'), 'cost_price': p.get('cost_price') or 0, 'category': cat(p),
                            'loss_reason': lr.get('reason'), 'loss_note': lr.get('note'), 'loss_by': lr.get('by_name')})
            return out
        acc = {}
        for l in lines:
            if str(l['snapshot_id']) == sid: acc[(l['branch_key'], l['product_id'])] = {'opening': float(l['qty']), 'name': l.get('product_name'), 'cost': l.get('cost_price')}
        mv = {}
        for m in tbl('stock_moves'):
            if not (s['taken_at'] < str(m.get('created_at') or '') <= to): continue
            key = (m.get('branch_key'), str(m.get('item_id'))); d = mv.setdefault(key, {}); dl = float(m.get('delta') or 0); kd = kind(m)
            col = ('settle_up' if dl > 0 else 'settle_down') if kd == 'settle' else kd
            d[col] = d.get(col, 0) + dl; d['tot'] = d.get('tot', 0) + dl
        out = []
        for key in set(acc) | set(mv):
            k, pid = key; o = acc.get(key, {}); d = mv.get(key, {}); p = prods.get(pid, {})
            exp = o.get('opening', 0) + d.get('tot', 0); cur = float(p.get(k) or 0) if not b.get('p_to') else None
            out.append({'branch_key': k, 'product_id': pid, 'product_name': p.get('name') or o.get('name') or '(منتج محذوف)', 'category': cat(p), 'opening': o.get('opening', 0),
                        'purchase': d.get('purchase', 0), 'transfer_in': d.get('transfer_in', 0), 'transfer_out': d.get('transfer_out', 0), 'sales': d.get('sales', 0), 'returns': d.get('returns', 0),
                        'settle_up': d.get('settle_up', 0), 'settle_down': d.get('settle_down', 0), 'manual': d.get('manual', 0), 'expected': exp, 'current_qty': cur, 'gap': None if cur is None else cur - exp,
                        'cost_price': p.get('cost_price') or o.get('cost') or 0})
        return out

    def pos_rpc(self, fn, b):
        import re as _re, time as _t
        if fn == 'gmt_pos_status': return {'protected': bool(OPTS.get('pos_protected', True))}
        if not OPTS.get('pos_protected', True): return {'ok': False, 'error': 'not_protected'}
        if OPTS.get('pos_locked'): return {'ok': False, 'error': 'locked'}
        if fn == 'gmt_pos_change_secret':
            if str(b.get('p_old') or '') != OPTS.get('sov', '2003'): return {'ok': False, 'error': 'bad_secret'}
            nw = str(b.get('p_new') or '')
            if len(nw) < 10 or nw == '2003' or nw == b.get('p_old'): return {'ok': False, 'error': 'weak_secret'}
            OPTS['sov'] = nw; return {'ok': True}
        sec = str(b.get('p_secret') or '')
        if sec != OPTS.get('sov', '2003'):
            tbl('gmt_audit').append({'id': next(SEQ), 'action': 'pos_secret_fail', 'entity_id': b.get('p_key'), 'actor': b.get('p_actor')})
            return {'ok': False, 'error': 'bad_secret'}
        key = str(b.get('p_key') or '').strip().lower(); cols = tbl('inv_columns')
        reg = next((c for c in cols if c.get('key_name') == key), None)
        if fn == 'gmt_create_pos':
            name = str(b.get('p_name') or '').strip()
            if not _re.match(r'^[a-z][a-z0-9_]{2,23}$', key) or _re.match(r'^(pg_|gmt_)', key) or key in ('xmin','xmax','cmin','cmax','ctid','tableoid'): return {'ok': False, 'error': 'bad_key'}
            if _re.search(r'(haleb|aleppo|hlb|halb|germany|deutschland|china|zhongguo)', key) or _re.search(r'(^|_)(de|cn)(_|$)', key): return {'ok': False, 'error': 'reserved_key'}
            if not (2 <= len(name) <= 40): return {'ok': False, 'error': 'bad_name'}
            if reg and reg.get('is_branch'): return {'ok': False, 'error': 'exists'}
            if key in ('price','name','barcode','id','category','brand') : return {'ok': False, 'error': 'key_taken'}
            if reg and not reg.get('_marked'): return {'ok': False, 'error': 'key_taken'}
            if any(c.get('is_branch') and (c.get('display_name') or '').strip().lower() == name.lower() and c.get('key_name') != key for c in cols): return {'ok': False, 'error': 'dup_name'}
            if sum(1 for c in cols if c.get('is_branch')) >= 30: return {'ok': False, 'error': 'too_many', 'max': 30}
            react = bool(reg)
            if reg: reg.update({'display_name': name, 'is_branch': True, 'include_in_total': True, 'show_table': True, 'show_form': True})
            else:
                cols.append({'id': key + '_' + str(int(_t.time()*1000)), 'display_name': name, 'key_name': key, 'col_type': 'number', 'show_table': True, 'show_form': True, 'include_in_total': True, 'is_required': False, 'is_branch': True, 'icon': b.get('p_icon') or '🏪', 'options': [], 'sort_order': len(cols) + 1, '_marked': True})
                for p in tbl('products'): p.setdefault(key, 0)
            tbl('gmt_audit').append({'id': next(SEQ), 'action': 'pos_create', 'entity_id': key, 'entity_name': name, 'actor': b.get('p_actor')})
            return {'ok': True, 'key': key, 'name': name, 'created_column': not react, 'reactivated': react}
        # retire
        if key in ('haleb','germany','china'): return {'ok': False, 'error': 'protected'}
        if not reg or not reg.get('is_branch'): return {'ok': False, 'error': 'not_active'}
        tot = sum(float(p.get(key) or 0) for p in tbl('products')); n = sum(1 for p in tbl('products') if float(p.get(key) or 0) != 0)
        if n: return {'ok': False, 'error': 'has_stock', 'qty': tot, 'products': n}
        o = sum(1 for t in tbl('branch_stock_transfers') if (t.get('from_branch') == key or t.get('to_branch') == key) and t.get('status') in ('pending','receiving','needs_settlement') and not t.get('settled'))
        if o: return {'ok': False, 'error': 'open_transfers', 'count': o}
        uc = sum(1 for c in tbl('invoice_commissions') if c.get('branch_key') == key and not c.get('paid'))
        if uc: return {'ok': False, 'error': 'unpaid_commissions', 'count': uc}
        u = sum(1 for x in tbl('gmt_users') if x.get('branch_key') == key and x.get('is_active', True))
        if u: return {'ok': False, 'error': 'has_users', 'count': u}
        reg.update({'is_branch': False, 'include_in_total': False, 'show_table': False, 'show_form': False, '_marked': True})
        tbl('gmt_audit').append({'id': next(SEQ), 'action': 'pos_retire', 'entity_id': key, 'entity_name': reg.get('display_name'), 'actor': b.get('p_actor')})
        return {'ok': True, 'key': key, 'name': reg.get('display_name'), 'invoices': sum(1 for i in tbl('invoices') if i.get('branch_key') == key)}
    def do_GET(self): self.rest('GET')
    def do_POST(self): self.rest('POST')
    def do_PATCH(self): self.rest('PATCH')
    def do_DELETE(self): self.rest('DELETE')
ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv)>1 else 8098), H).serve_forever()
