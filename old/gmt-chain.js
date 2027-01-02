(function (g) {
'use strict';
if (g.GMTChain)
return;
var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
var ST = { arrived: 'وصلت', transit: 'بالطريق', booked: 'محجوزة', loaded: 'محمّلة', customs: 'بالجمارك' };
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function day(t) { var d = new Date(t); return !t || isNaN(d) ? '' : d.toLocaleDateString('en-GB'); }
function num(v) { return (Number(v) || 0).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
function get(db, path) {
return __awaiter(this, void 0, void 0, function () {
var r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, fetch(db.url + '/rest/v1/' + path, { headers: { apikey: db.key, Authorization: 'Bearer ' + db.key }, cache: 'no-store' })];
case 1:
r = _a.sent();
if (!r.ok)
throw new Error('HTTP ' + r.status);
return [2, r.json()];
}
});
});
}
function soft(p) { return p.catch(function (e) { console.warn('[chain]', e && e.message); return null; }); }
function inL(L) { return 'in.(' + L.map(function (v) { return encodeURIComponent('"' + String(v).replace(/["\\]/g, '') + '"'); }).join(',') + ')'; }
function css() {
if (g.document.getElementById('gmt-chain-css'))
return;
var s = g.document.createElement('style');
s.id = 'gmt-chain-css';
s.textContent = '.chn h4{margin:14px 0 6px;font-size:14px}.chn-c{border:1px solid #e5e7eb;border-radius:12px;padding:9px 11px;margin-bottom:6px;overflow-wrap:anywhere}.chn-c small{display:block;color:#5b6472}.chn-c a{display:inline-block;margin-top:4px;font-weight:800;min-height:32px;line-height:32px}';
g.document.head.appendChild(s);
}
function card(main, sub, href, label) { return '<div class="chn-c"><b>' + main + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + (href ? '<a data-gwn-off target="_blank" rel="noopener" href="' + href + '">' + label + '</a>' : '') + '</div>'; }
function part(title, list, none) {
return '<h4>' + title + (list && list.length ? ' (' + list.length + ')' : '') + '</h4>' + (list === null ? '<div class="chn-c" data-chn-err>ما قدرنا نجيب هالقسم. تأكّد من النت وافتح النافذة من جديد.</div>' : list.length ? list.join('') : '<div class="sub">' + none + '</div>');
}
function render(el, pid, p) {
return __awaiter(this, void 0, void 0, function () {
var D, W, mg, ids, bc, or, R, br, buys, ships, _a, B, S, sales, iids, iv, _b, nos, war, _c, by;
return __generator(this, function (_d) {
switch (_d.label) {
case 0:
css();
D = g.GMT_DB.MAIN, W = g.GMT_DB.WARRANTY;
el.innerHTML = '<div class="chn" data-chn><div role="status">عم لمّ الفواتير…</div></div>';
return [4, soft(get(D, 'gmt_audit?action=eq.product_relink&new_value=eq.' + encodeURIComponent(pid) + '&select=entity_id&limit=50'))];
case 1:
mg = _d.sent();
ids = [String(pid)].concat((mg || []).map(function (x) { return String(x.entity_id || ''); }).filter(function (v) { return UUID.test(v); }));
bc = String((p && p.barcode) || '').trim(), or = ids.map(function (i) { return 'items_snapshot.cs.' + JSON.stringify([{ id: i }]); });
if (bc)
or.push('items_snapshot.cs.' + JSON.stringify([{ barcode: bc }]));
return [4, Promise.all([
soft(get(D, 'import_log?or=(' + encodeURIComponent(or.join(',')) + ')&select=id,inv_number,inv_type,supplier,supplier_inv,inv_date,created_at,status,dest_branch,currency,items_snapshot&order=created_at.desc&limit=100')),
soft(get(D, 'gmt_serials?product_id=' + inL(ids) + '&status=neq.void&select=code,status,sale_inv_number&order=code.asc&limit=200')),
soft(get(D, 'invoice_items?product_id=' + inL(ids) + '&select=invoice_id,qty,unit_price,created_at&order=created_at.desc&limit=100')),
soft(get(D, 'inv_columns?select=key_name,display_name'))
])];
case 2:
R = _d.sent();
br = {};
(R[3] || []).forEach(function (c) { br[c.key_name] = c.display_name; });
buys = R[0] && R[0].filter(function (x) { return !/cancel/i.test(x.status || ''); });
if (!(buys && buys.length)) return [3, 4];
return [4, soft(get(D, 'gmt_po_shipments?invoice_ids=ov.{' + buys.map(function (x) { return Number(x.id); }).join(',') + '}&select=ref,carrier,status,eta,arrived_at,invoice_ids&limit=50'))];
case 3:
_a = _d.sent();
return [3, 5];
case 4:
_a = [];
_d.label = 5;
case 5:
ships = _a;
B = buys && buys.map(function (x) {
var hit = (Array.isArray(x.items_snapshot) ? x.items_snapshot : []).filter(function (s) { return s && (s.id ? ids.indexOf(String(s.id)) >= 0 : bc && String(s.barcode || '') === bc); });
var q = hit.reduce(function (t, s) { return t + (Number(s.qty) || 0); }, 0), h = hit[0] || {};
var price = Number(h.landed_cost) > 0 ? 'الكلفة الواصلة للحبّة: <bdi>$' + num(h.landed_cost) + '</bdi>' : Number(h.unit_price) > 0 ? 'سعر الشراء بالفاتورة: <bdi>' + num(h.unit_price) + ' ' + esc(x.currency || 'USD') + '</bdi>' : '';
var sh = (ships || []).filter(function (s) { return (s.invoice_ids || []).map(Number).indexOf(Number(x.id)) >= 0 && !/cancel/i.test(s.status || ''); }).map(function (s) { return 'الشحنة: <bdi>' + esc(s.ref || '') + '</bdi>' + (s.carrier ? ' · ' + esc(s.carrier) : '') + (ST[s.status] ? ' · ' + ST[s.status] : '') + (s.arrived_at ? ' ' + day(s.arrived_at) : ''); });
return card('من ' + esc(x.supplier || 'مورّد مو مكتوب') + ' · ' + num(q) + ' حبّة', ['<bdi>' + esc((globalThis.GMTPoName ? GMTPoName.of(x) : (x.inv_number || '#' + x.id))) + '</bdi>' + (ST[x.status] ? ' · ' + ST[x.status] : '') + (x.dest_branch ? ' · على ' + esc(br[x.dest_branch] || x.dest_branch) : ''), price].concat(ships === null ? ['الشحنة: ما قدرنا نجيبها'] : sh).filter(Boolean).join('<br>'), 'purchase.html?open=' + encodeURIComponent(x.id), 'افتح فاتورة الشراء');
});
S = R[1] && R[1].map(function (s) { return card('<bdi>' + esc(s.code) + '</bdi>', s.status === 'sold' ? 'انباعت' + (s.sale_inv_number ? ' · <bdi>' + esc(s.sale_inv_number) + '</bdi>' : '') : 'عنّا', 'سجل_الأجهزة.html?q=' + encodeURIComponent(s.code), 'سيرة القطعة'); });
sales = null;
if (!R[2]) return [3, 12];
iids = R[2].map(function (x) { return x.invoice_id; }).filter(function (v, i, a) { return v != null && a.indexOf(v) === i; });
if (!iids.length) return [3, 7];
return [4, soft(get(D, 'invoices?id=' + inL(iids) + '&select=id,inv_number,branch_key,branch_name,cashier_name,customer_name,created_at,is_refund'))];
case 6:
_b = _d.sent();
return [3, 8];
case 7:
_b = [];
_d.label = 8;
case 8:
iv = _b;
if (!iv) return [3, 12];
nos = iv.map(function (v) { return v.inv_number; }).filter(Boolean);
if (!(nos.length && W)) return [3, 10];
return [4, soft(get(W, 'warranties?invoice_no=' + inL(nos) + '&select=invoice_no,expiry_date,status'))];
case 9:
_c = _d.sent();
return [3, 11];
case 10:
_c = [];
_d.label = 11;
case 11:
war = _c;
by = {};
iv.forEach(function (v) { by[v.id] = v; });
sales = R[2].map(function (it) {
var v = by[it.invoice_id] || {}, q = Number(it.qty) || 0, ref = v.is_refund || q < 0;
var w = (war || []).filter(function (w) { return v.inv_number && w.invoice_no === v.inv_number; })[0];
return card((ref ? 'مرتجع ' : '') + num(Math.abs(q)) + ' حبّة · ' + esc(v.branch_name || br[v.branch_key] || '—') + ' · ' + day(it.created_at), ['البائع: ' + esc(v.cashier_name || 'مو مسجّل') + ' · الزبون: ' + esc(v.customer_name || 'مو مسجّل'),
war === null ? 'الكفالة: ما قدرنا نجيبها' : w ? 'عالفاتورة كفالة' + (w.expiry_date ? ' لغاية ' + day(w.expiry_date) : '') : ''].filter(Boolean).join('<br>'), v.id != null ? 'pos.html?view=' + encodeURIComponent(v.id) + '&inv=' + encodeURIComponent(v.inv_number || '') : '', 'فاتورة <bdi>' + esc(v.inv_number || '') + '</bdi>');
});
_d.label = 12;
case 12:
el.querySelector('[data-chn]').innerHTML = part('من وين إجا', B, 'ما في فاتورة شراء مربوطة بهالمنتج.') +
part('أرقام القطع', S, 'ما في أرقام قطع مسجّلة، فالربط هون على مستوى المنتج مو القطعة الوحدة. السيريال بينحفظ لمّا ينمسح وقت الاستلام والبيع.') +
part('لوين راح', sales, 'ما في فواتير بيع لهالمنتج.');
return [2];
}
});
});
}
g.GMTChain = { render: render };
})(typeof window !== 'undefined' ? window : globalThis);
