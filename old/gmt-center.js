(function (global) {
'use strict';
function cents(v) { var n = Number(v); if (!isFinite(n))
return NaN; return Math.round(n * 100 + (n >= 0 ? 1e-7 : -1e-7)); }
function qtyOk(q) { return Number.isInteger(q) && q > 0; }
function err(code, msg) { return { ok: false, code: code, error: msg }; }
function sn(x) { return String(x && x.code != null ? x.code : x == null ? '' : x).trim().toUpperCase(); }
function older(a, b) { return String(a.at || '').localeCompare(String(b.at || '')) || String(a.id).localeCompare(String(b.id)); }
function allocate(lots, items) {
var L = (lots || []).map(function (l) { return { id: l.id, product_id: String(l.product_id), left: Number(l.left) || 0, price: l.price, at: l.at, serials: (l.serials || []).map(sn) }; }).sort(older);
var out = [], seen = {}, i, plan = [];
function take(l, q, line) {
if (!(cents(l.price) >= 0) || l.price == null || l.price === '')
return false;
l.left -= q;
var u = out[line].uses.filter(function (x) { return x.lot_id === l.id; })[0];
if (u)
u.qty += q;
else
out[line].uses.push({ lot_id: l.id, product_id: l.product_id, qty: q, price: cents(l.price) / 100 });
return true;
}
for (i = 0; i < (items || []).length; i++) {
var it = items[i], q = Number(it.qty), S = (it.serials || []).map(sn).filter(Boolean);
if (!qtyOk(q))
return err('qty', 'الكمّية لازم تكون عدد صحيح أكبر من صفر');
if (S.length > q)
return err('serials', 'الأرقام التسلسلية أكتر من الكمّية');
out.push({ line: i, uses: [] });
plan.push({ q: q, S: S, pid: String(it.product_id) });
}
for (i = 0; i < plan.length; i++)
for (var k = 0; k < plan[i].S.length; k++) {
var s = plan[i].S[k];
if (seen[s])
return err('serial_twice', 'الرقم ' + s + ' مكرّر بنفس الفاتورة');
seen[s] = 1;
var hit = L.filter(function (l) { return l.product_id === plan[i].pid && l.serials.indexOf(s) >= 0; })[0];
if (!hit)
continue;
if (hit.left < 1)
return err('serial_gone', 'القطعة ' + s + ' مو موجودة عند المركز');
if (!take(hit, 1, i))
return err('no_price', 'دفعة بلا سعر — خبّر الإدارة');
hit.serials.splice(hit.serials.indexOf(s), 1);
plan[i].q--;
}
for (i = 0; i < plan.length; i++) {
for (var j = 0; j < L.length && plan[i].q > 0; j++) {
var l = L[j];
if (l.product_id !== plan[i].pid || l.left < 1)
continue;
var n = Math.min(l.left, plan[i].q);
if (!take(l, n, i))
return err('no_price', 'دفعة بلا سعر — خبّر الإدارة');
plan[i].q -= n;
}
if (plan[i].q > 0)
return err('short', 'الكمّية أكتر من الموجود عند المركز');
}
return { ok: true, lines: out, left: L.map(function (l) { return { id: l.id, left: l.left }; }) };
}
function usesDue(uses) { return (uses || []).reduce(function (s, u) { return s + cents(u.price) * Number(u.qty); }, 0); }
function split(net, uses) { var d = usesDue(uses), n = cents(net); if (!isFinite(n) || !isFinite(d))
return null; return { net: n / 100, due: d / 100, profit: (n - d) / 100 }; }
function giveBack(uses, qty, already) {
if (!qtyOk(Number(qty)))
return err('qty', 'الكمّية لازم تكون عدد صحيح أكبر من صفر');
var used = {}, q = Number(qty), back = [];
(already || []).forEach(function (b) { used[b.lot_id] = (used[b.lot_id] || 0) + Number(b.qty); });
(uses || []).slice().reverse().forEach(function (u) {
var free = Number(u.qty) - (used[u.lot_id] || 0), n = Math.min(free, q);
if (n > 0) {
back.push({ lot_id: u.lot_id, product_id: u.product_id, qty: n, price: u.price });
q -= n;
}
});
return q > 0 ? err('over', 'المرتجع أكتر من اللي انباع') : { ok: true, back: back, due: usesDue(back) / 100 };
}
var S = null, bk = '';
function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function usd(n) { return '$' + (Number(n) || 0).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
function rpc(op, p) {
return __awaiter(this, void 0, void 0, function () {
var D, r, j, _1, t, e;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
D = global.GMT_DB.MAIN;
return [4, global.fetch(D.url + '/rest/v1/rpc/gmt_center', { method: 'POST', headers: { apikey: D.key, Authorization: 'Bearer ' + D.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_op: op, p: p || {} }) })];
case 1:
r = _a.sent(), j = null;
_a.label = 2;
case 2:
_a.trys.push([2, 4, , 5]);
return [4, r.json()];
case 3:
j = _a.sent();
return [3, 5];
case 4:
_1 = _a.sent();
return [3, 5];
case 5:
if (!r.ok) {
t = String((j && j.message) || 'HTTP ' + r.status), e = new Error(/GMT_LOGIN/.test(t) ? 'ادخل على حسابك من جديد' : t.replace(/^GMT: /, ''));
e.status = r.status;
throw e;
}
return [2, j];
}
});
});
}
function key() { return 'gmt_center_' + bk; }
function keep() { try {
global.localStorage.setItem(key(), JSON.stringify(S));
}
catch (_) { } }
function load(branch) {
return __awaiter(this, void 0, void 0, function () {
var mine, r, _2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!branch)
return [2, false];
if (branch !== bk) {
bk = branch;
S = null;
try {
S = JSON.parse(global.localStorage.getItem(key()) || 'null');
}
catch (_) { }
}
mine = bk;
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, rpc('me', { branch: branch })];
case 2:
r = _a.sent();
if (mine !== bk)
return [2, !!S];
if (r && r.center === true) {
S = r;
keep();
}
else if (r && r.center === false) {
S = null;
try {
global.localStorage.removeItem(key());
}
catch (_) { }
}
return [3, 4];
case 3:
_2 = _a.sent();
return [3, 4];
case 4: return [2, !!S];
}
});
});
}
function on() { return !!S; }
function first(pid) { var a = S.lots.filter(function (l) { return String(l.product_id) === String(pid) && l.left > 0; }).sort(older)[0]; return a ? Number(a.price) : 0; }
function guide(pid) { var a = S ? S.lots.filter(function (l) { return String(l.product_id) === String(pid) && l.left > 0; }).sort(older)[0] : null; return a && Number(a.guide) > 0 ? Number(a.guide) : 0; }
function apply(prods) {
if (!S)
return;
var P = {}, G = {};
S.lots.slice().sort(older).forEach(function (l) { if (l.left > 0 && !(l.product_id in P)) {
P[l.product_id] = Number(l.price);
G[l.product_id] = Number(l.guide) || 0;
} });
(prods || []).forEach(function (p) {
if (!p || p._is_offer)
return;
if (p._ws0 === undefined)
p._ws0 = p.wholesale_price == null ? null : p.wholesale_price;
p.wholesale_price = P[p.id] || 0;
if (p._pr0 === undefined || Number(p.price) !== p._prG)
p._pr0 = p.price;
p._prG = G[p.id] > 0 ? G[p.id] : Number(p._pr0) || 0;
p.price = G[p.id] > 0 ? G[p.id] : p._pr0;
});
}
function lines(items) {
var out = [], bad = null;
(items || []).forEach(function (i, k) {
if (!i.prod._is_offer) {
out.push({ k: k, prod: i.prod, product_id: i.prod.id, qty: Number(i.qty) || 0, serials: i.serials || [] });
return;
}
var c = global.offerComponents ? global.offerComponents(i) : null;
if (!c || c.length !== (i.prod._offer_items || []).length) {
bad = bad || i;
return;
}
c.forEach(function (x) { out.push({ k: k, prod: x.prod, product_id: x.prod.id, qty: x.qty, serials: x.serials || [] }); });
});
out.bad = bad;
return out;
}
function base(items) {
var L = lines(items), r = allocate(S.lots, L);
return (items || []).map(function (i, k) { return L.reduce(function (s, x, n) { return x.k !== k ? s : s + (r.ok ? usesDue(r.lines[n].uses) / 100 : first(x.product_id) * x.qty); }, 0) / (Number(i.qty) || 1); });
}
function check(items) {
return __awaiter(this, void 0, void 0, function () {
var L, k;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!S)
return [2, { ok: true }];
if (!(global.navigator.onLine !== false)) return [3, 2];
return [4, load(bk)];
case 1:
_a.sent();
_a.label = 2;
case 2:
if (!S)
return [2, { ok: true }];
if (S.active === false)
return [2, err('off', 'حساب المركز موقّف. راجع الإدارة')];
L = lines(items);
if (L.bad)
return [2, err('offer', 'ما انعرفت قطع العرض «' + L.bad.prod.name + '». حدّث الصفحة، أو بيع القطع لحالها')];
for (k = 0; k < L.length; k++)
if (!first(L[k].product_id))
return [2, err('nolot', '«' + L[k].prod.name + '» ما إله سعر من الإدارة، أو ما ضلّ منه شي')];
return [2, allocate(S.lots, L)];
}
});
});
}
function sold(r) { if (!S || !r || !r.left)
return; r.left.forEach(function (x) { S.lots.forEach(function (l) { if (l.id === x.id)
l.left = x.left; }); }); keep(); }
function profit(id) {
return __awaiter(this, void 0, void 0, function () { var r, _3; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 2, , 3]);
return [4, rpc('profit', { branch: bk, invoice: String(id) })];
case 1:
r = _a.sent();
return [2, r && r.known ? { profit: Number(r.profit), due: Number(r.due) } : null];
case 2:
_3 = _a.sent();
return [2, null];
case 3: return [2];
}
}); });
}
function statement(A, invs, trs, now) {
var ord = {}, C = global.GMTCash, by = {}, orders = 0, ext = 0, vch = 0, got = 0, wait = 0, old = 0;
(A.sales || []).forEach(function (s) { if (s.ord)
ord[s.pool] = 1;
else if (now - new Date(s.at).getTime() > 7 * 864e5)
old += cents(s.due); });
(invs || []).forEach(function (i) {
if (/^\[تدريب\]/.test(i.customer_name || ''))
return;
var e = cents(Math.max(0, Number(i.paid_external) || 0)), m, re = /قسيمة شراء:\s*\$?\s*([0-9]+(?:\.[0-9]+)?)/g;
if (ord[i.original_invoice_id || i.id] || i.order_id || i.order_serial) {
ord[i.id] = 1;
orders += cents(C.invCash(i)) - e;
return;
}
ext += e;
while ((m = re.exec(String(i.notes || ''))))
if (i.original_invoice_id)
vch += cents(m[1]);
});
(trs || []).forEach(function (t) { by[t.id] = t; });
var ours = { remit: 1, drawing: 1, kasr: 1 }, ship = /^مصروف: أجور أوردر مرتجع /;
(trs || []).forEach(function (t) {
if (t.status === 'cancelled')
return;
var k = C.kindOf(t), e = cents(C.effect(t, by)), o = k === 'reversal' ? by[t.reversed_of || String(t.kind || '').replace(/^reversal:/, '')] : null;
if (k === 'collection' && (ord[t.invoice_id] || t.kind === 'gift') || (o && o.kind === 'gift'))
orders += e;
if (ours[k] || (o && ours[C.kindOf(o)]) || (k === 'expense' && ship.test(String(t.note || '')))) {
if (t.status === 'received')
got -= e;
else
wait -= e;
}
});
var fees = (A.fees || []).reduce(function (s, f) { return s + cents(f.usd); }, 0), due = cents(A.due), bal = due + fees + orders + vch - got - ext;
return { due: due / 100, fees: fees / 100, orders: orders / 100, vouchers: vch / 100, got: got / 100, ext: ext / 100, waiting: wait / 100, balance: bal / 100, late: Math.max(0, Math.min(bal, old + fees + orders + vch - got - ext)) / 100 };
}
function pages(path) {
return __awaiter(this, void 0, void 0, function () {
var D, out, k, r, j;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
D = global.GMT_DB.MAIN, out = [];
k = 0;
_a.label = 1;
case 1:
if (!(k < 50)) return [3, 5];
return [4, global.fetch(D.url + '/rest/v1/' + path + '&order=id&limit=1000&offset=' + k * 1000, { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } })];
case 2:
r = _a.sent();
if (!r.ok)
throw new Error('ما قدرت أجيب حركة الصندوق. جرّب من جديد');
return [4, r.json()];
case 3:
j = _a.sent();
out = out.concat(j);
if (j.length < 1000)
return [2, out];
_a.label = 4;
case 4:
k++;
return [3, 1];
case 5: throw new Error('الحركات كتيرة وما انجابت كلّها');
}
});
});
}
function account(b) {
return __awaiter(this, void 0, void 0, function () {
var A, q, e, R;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, rpc('account', { branch: b })];
case 1:
A = _a.sent(), q = '&created_at=gte.' + encodeURIComponent(A.since), e = encodeURIComponent(A.branch);
return [4, Promise.all([pages('invoices?branch_key=eq.' + e + q + '&select=id,total,paid_amount,remaining_amount,paid_external,payment_status,sale_type,notes,customer_name,original_invoice_id,order_id,order_serial'),
pages('branch_transfers?branch_key=eq.' + e + q + '&select=id,type,kind,status,amount,reversed_of,invoice_id,note')])];
case 2:
R = _a.sent();
A.st = statement(A, R[0], R[1], Date.now());
return [2, A];
}
});
});
}
function stHtml(s) {
var row = function (t, v) { return Math.abs(v) < 0.005 ? '' : '<div style="display:flex;justify-content:space-between;gap:8px;padding:5px 0;font-size:14px"><span>' + t + '</span><b dir="ltr">' + (v < 0 ? '-' : '') + usd(Math.abs(v)) + '</b></div>'; }, z = Math.abs(s.balance) < 0.005;
return '<div data-c-st style="border:2px solid ' + (s.late > 0 ? '#b91c1c' : '#0f172a') + ';border-radius:14px;padding:12px 14px;margin-bottom:12px"><div style="text-align:center;font-weight:800">' + (z ? 'الحساب مسكّر، ما في شي باقي' : s.balance > 0 ? 'باقي للإدارة عند المركز' : 'باقي للمركز عند الإدارة') + '</div>' + (z ? '' : '<div dir="ltr" style="text-align:center;font-size:28px;font-weight:900">' + usd(Math.abs(s.balance)) + '</div>') +
(s.late > 0 ? '<div role="alert" style="text-align:center;color:#b91c1c;font-weight:800;margin-bottom:6px">منهم ' + usd(s.late) + ' مرق عليهم أكتر من أسبوع</div>' : '') +
row('سعر الإدارة على اللي انباع', s.due) + row('اشتراك شهري', s.fees) + row('قبض أوردرات الإدارة وبطاقات الهدايا', s.orders) + row('قسايم للزبائن بدل الكاش', s.vouchers) + row('وصل للإدارة', -s.got) + row('دفعه الزبون للإدارة مباشرة', -s.ext) + (s.waiting > 0 ? '<div style="font-size:13px;color:#92400e;font-weight:700">في ' + usd(s.waiting) + ' انبعتت وناطرة تأكيد الإدارة</div>' : '') + '</div>';
}
function salesHtml(A) { return fold('المبيعات (' + (A.sales || []).length + ')', (A.sales || []).slice(0, 100).map(function (s) { return box('<b dir="ltr">' + esc(s.no || '—') + '</b> · ' + esc(String(s.at || '').slice(0, 10)) + (s.ord ? ' · أوردر للإدارة' : '<div style="font-size:13px">المبيع ' + usd(s.net) + ' · للإدارة ' + usd(s.due) + ' · الربح ' + (s.profit < 0 ? '-' : '') + usd(Math.abs(s.profit)) + (Number(s.remaining) > 0 ? ' · باقي عالزبون ' + usd(s.remaining) : '') + '</div>')); }).join('') || '<p style="color:#5b6472;font-weight:700">ما في مبيعات لسّا</p>'); }
function lotsHtml(A) { var L = (A.lots || []).filter(function (l) { return !(Number(l.left_qty) === 0 && Number(l.got) > 0); }), z = (A.lots || []).length - L.length; return fold('البضاعة عند المركز (' + L.length + ')', (L.map(function (l) { return box('<b>' + esc(l.product_name) + '</b><div style="font-size:13px">ضلّ ' + l.left_qty + ' من ' + l.got + ' · سعر الإدارة ' + usd(l.price) + (l.guide ? ' · الاسترشادي ' + usd(l.guide) : '') + '</div>'); }).join('') || '<p style="color:#5b6472;font-weight:700">ما في بضاعة مسعّرة</p>') + (z ? '<p style="font-size:13px;color:#5b6472">و' + z + ' سطر خلصت بضاعته</p>' : '')); }
function plus() { return global.GMTCenterPlus ? Promise.resolve(global.GMTCenterPlus) : (PL = PL || new Promise(function (ok, no) { var s = global.document.createElement('script'); s.src = "old/gmt-center-plus.js?v=20261215b2933"; s.onload = function () { ok(global.GMTCenterPlus); }; s.onerror = function () { PL = null; s.remove(); no(new Error('plus')); }; global.document.head.appendChild(s); })); }
var PL = null;
function more(m, A, name, adm) { var el = m.body.querySelector('[data-c-plus]'); if (el)
plus().then(function (P) { return P.mount(el, A, name, adm); }).catch(function () { el.innerHTML = ''; }); }
function fold(t, body) { return '<details style="border:1px solid #e2e8f0;border-radius:12px;margin-bottom:8px"><summary style="min-height:44px;box-sizing:border-box;padding:11px 12px;font-size:15px;font-weight:900;cursor:pointer">' + t + '</summary><div style="padding:0 12px 6px">' + body + '</div></details>'; }
function mine() {
return __awaiter(this, void 0, void 0, function () {
var m, A, e_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
m = global.GMTModal.open({ id: 'gmt-center-mine', title: 'حسابي مع الإدارة', size: 'md' });
m.setBody('<div style="padding:26px;text-align:center;font-weight:700">لحظة…</div>');
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, account(bk)];
case 2:
A = _a.sent();
m.setBody(stHtml(A.st) + '<div data-c-plus></div>' + lotsHtml(A) + salesHtml(A));
more(m, A, (S && S.print_name) || '', false);
return [3, 4];
case 3:
e_1 = _a.sent();
m.setBody(warn(esc(e_1.message)));
return [3, 4];
case 4: return [2];
}
});
});
}
function menu(after) {
var d = global.document;
if (!after || d.getElementById('pos-center-acc'))
return;
var b = after.cloneNode(false);
b.id = 'pos-center-acc';
b.removeAttribute('onclick');
b.setAttribute('data-hint', 'شو باقي عليك للإدارة، وشو ضلّ عندك بضاعة، وربحك بكلّ فاتورة.');
b.textContent = 'حسابي مع الإدارة';
b.addEventListener('click', function () { try {
global.closeHdrMoreMenu();
}
catch (_) { } mine(); });
after.parentNode.insertBefore(b, after);
}
var QF = '<div data-qf style="background:#f8fafc;border:1px dashed #94a3b8;border-radius:12px;padding:10px 12px;margin-bottom:10px"><div style="font-size:13.5px;font-weight:800;margin-bottom:6px">عبّي الخانات الفاضية مرّة وحدة:</div><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' + [['last', 'متل آخر مرّة'], ['ws', 'سعر الجملة']].map(function (x) { return '<button type="button" data-q="' + x[0] + '" style="min-height:44px;border-radius:11px;padding:8px 12px;font:inherit;font-size:13.5px;font-weight:800;cursor:pointer;border:1.5px solid #cbd5e1;background:#fff;color:#0f172a">' + x[1] + '</button>'; }).join('') +
'<span style="display:inline-flex;gap:6px;align-items:center"><button type="button" data-q="cost" style="min-height:44px;border-radius:11px;padding:8px 12px;font:inherit;font-size:13.5px;font-weight:800;cursor:pointer;border:1.5px solid #cbd5e1;background:#fff;color:#0f172a">الكلفة +</button><input data-q-pct type="number" min="0" max="500" step="1" inputmode="numeric" value="10" aria-label="كم بالمية فوق الكلفة" style="width:68px;box-sizing:border-box;min-height:44px;border:1.5px solid #cbd5e1;border-radius:11px;padding:8px;font:inherit;font-size:16px;text-align:center"><b>%</b></span></div><div data-q-msg role="status" style="font-size:13px;font-weight:700;color:#334155;margin-top:6px"></div></div>';
function shop(ids) {
return __awaiter(this, void 0, void 0, function () {
var D, R, i, r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
D = global.GMT_DB.MAIN, R = {};
i = 0;
_a.label = 1;
case 1:
if (!(i < ids.length)) return [3, 5];
return [4, global.fetch(D.url + '/rest/v1/products?id=in.(' + ids.slice(i, i + 60).map(encodeURIComponent).join(',') + ')&select=id,price,wholesale_price', { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } })];
case 2:
r = _a.sent();
if (!r.ok)
throw new Error('ما قدرت أجيب أسعار المنتجات. جرّب من جديد');
return [4, r.json()];
case 3:
(_a.sent()).forEach(function (p) { R[p.id] = p; });
_a.label = 4;
case 4:
i += 60;
return [3, 1];
case 5: return [2, R];
}
});
});
}
function unpricedRef(b, root) {
return __awaiter(this, void 0, void 0, function () {
var D, ids, I, L, i, r, _a, _b;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
D = global.GMT_DB.MAIN, ids = Array.prototype.map.call(root.querySelectorAll('[data-i]'), function (d) { return d.dataset.i; }), I = [];
return [4, rpc('account', { branch: b })];
case 1:
L = ((_c.sent()).lots || []);
i = 0;
_c.label = 2;
case 2:
if (!(i < ids.length)) return [3, 6];
return [4, global.fetch(D.url + '/rest/v1/stock_transfer_items?id=in.(' + ids.slice(i, i + 60).map(encodeURIComponent).join(',') + ')&select=id,product_id,unit_cost', { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } })];
case 3:
r = _c.sent();
if (!r.ok)
throw new Error('ما قدرت أقرا بنود الفاتورة');
_b = (_a = I).concat;
return [4, r.json()];
case 4:
I = _b.apply(_a, [_c.sent()]);
_c.label = 5;
case 5:
i += 60;
return [3, 2];
case 6: return [2, I.map(function (x) { var l = L.filter(function (z) { return String(z.product_id) === String(x.product_id); })[0]; return { key: x.id, pid: x.product_id, cost: Number(x.unit_cost) || 0, last: l ? Number(l.price) : 0, lastG: l ? Number(l.guide) || 0 : 0 }; })];
}
});
});
}
function priceBy(how, x, s, pct) { var v = how === 'last' ? x.last : how === 'ws' ? Number((s || {}).wholesale_price) || 0 : x.cost > 0 ? x.cost * (1 + pct / 100) : 0; return v > 0 ? cents(v) / 100 : 0; }
function quick(e, root, rowSel, pSel, gSel, keyOf, ref) {
var t = e.target.closest('[data-q]');
if (!t)
return false;
if (t.disabled)
return true;
var box0 = t.closest('[data-qf]'), msg = box0.querySelector('[data-q-msg]'), how = t.dataset.q, pct = Number(box0.querySelector('[data-q-pct]').value);
if (how === 'cost' && !(pct >= 0 && pct <= 500) || (how === 'cost' && box0.querySelector('[data-q-pct]').value === '')) {
msg.textContent = 'اكتب نسبة من 0 لـ500';
return true;
}
t.disabled = true;
msg.textContent = 'لحظة…';
ref().then(function (R) {
return __awaiter(this, void 0, void 0, function () {
var S0, by, n, no, low;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, shop(R.map(function (x) { return x.pid; }))];
case 1:
S0 = _a.sent(), by = {}, n = 0, no = 0, low = 0;
R.forEach(function (x) { by[x.key] = x; });
root.querySelectorAll(rowSel).forEach(function (d) {
var x = by[keyOf(d)], p = d.querySelector(pSel), g = d.querySelector(gSel);
if (!p)
return;
if (p.value === '') {
var v = x ? priceBy(how, x, S0[x.pid], pct) : 0;
if (!v) {
no++;
return;
}
p.value = v;
p.dispatchEvent(new Event('input', { bubbles: true }));
n++;
if (x.cost > 0 && cents(v) < cents(x.cost))
low++;
}
var gv = x ? (how === 'last' && x.lastG) || Number((S0[x.pid] || {}).price) || 0 : 0;
if (g && g.value === '' && gv >= Number(p.value) && gv > 0) {
g.value = gv;
g.dispatchEvent(new Event('input', { bubbles: true }));
}
});
msg.textContent = (n ? 'تعبّى ' + n : 'ما تعبّى شي') + (no ? ' · ' + no + (how === 'last' ? ' ما إلها سعر من قبل' : how === 'ws' ? ' ما إلها سعر جملة' : ' ما إلها كلفة') : '') + (low ? ' · ' + low + ' أقلّ من كلفتنا' : '') + (n ? '. راجع الأسعار قبل الحفظ' : '');
return [2];
}
});
});
}).catch(function (er) { msg.textContent = er.message; }).then(function () { t.disabled = false; });
return true;
}
var F = { list: null, acc: {}, sig: '' };
function dest(to) {
return __awaiter(this, void 0, void 0, function () {
var p, L, _4;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!to)
return [2, null];
if (!F.list) {
p = F.list = rpc('list');
p.catch(function () { if (F.list === p)
F.list = null; });
}
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, F.list];
case 2:
L = _a.sent();
return [3, 4];
case 3:
_4 = _a.sent();
return [2, null];
case 4:
if (!(L || []).some(function (c) { return c.branch_key === to; }))
return [2, null];
if (!F.acc[to])
F.acc[to] = rpc('account', { branch: to }).catch(function () { return { lots: [] }; });
return [4, F.acc[to]];
case 5: return [2, (_a.sent()).lots || []];
}
});
});
}
function form(el, st, changed) {
return __awaiter(this, void 0, void 0, function () {
var ids, to, sig, lots, _a;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (!el)
return [2];
ids = Object.keys(st.items || {}), to = st.toBranch, sig = to + '|' + (st.editingId || '') + '|' + ids.join();
if (el.__sig === sig && el.__st === st)
return [2];
el.__sig = sig;
el.__st = st;
if (!ids.length) return [3, 2];
return [4, dest(to)];
case 1:
_a = _b.sent();
return [3, 3];
case 2:
_a = null;
_b.label = 3;
case 3:
lots = _a;
if (el.__sig !== sig || el.__st !== st)
return [2];
if (!lots) {
el.innerHTML = '';
return [2];
}
ids.forEach(function (id) { var i = st.items[id], old = st.editingId && lots.filter(function (l) { return l.transfer_id === st.editingId && String(l.product_id) === String(id); })[0]; if (old && i.cp === undefined) {
i.cp = Number(old.price);
i.cg = old.guide == null ? null : Number(old.guide);
} });
el.innerHTML = H('سعرنا عالمركز') + '<p style="font-size:13px;color:#5b6472;margin:0 0 8px">الوجهة مركز معتمد: هاد اللي بناخده منه لمّا يبيع القطعة، واللي فوقه ربحه.</p>' + QF + ids.map(function (id) {
var i = st.items[id], last = lots.filter(function (l) { return String(l.product_id) === String(id) && l.transfer_id !== st.editingId; })[0], v = function (x) { return x == null ? '' : x; };
return '<div data-ci="' + esc(id) + '" style="border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;margin-bottom:8px;overflow-wrap:anywhere"><b>' + esc(i.name) + '</b><div style="font-size:13px;color:#5b6472">كلفتنا ' + usd(i.unit_cost) + (last ? ' · آخر مرّة سعّرناه عليه ' + usd(last.price) : '') + '</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px"><label style="font-size:13px;font-weight:800">سعرنا عليه $<input data-cp type="number" min="0.01" step="0.01" inputmode="decimal" value="' + v(i.cp) + '" style="' + IN + '"></label><label style="font-size:13px;font-weight:800">الاسترشادي $<input data-cg type="number" min="0" step="0.01" inputmode="decimal" value="' + v(i.cg) + '" style="' + IN + '"></label></div><div data-cl style="font-size:13px;color:#b91c1c;font-weight:700"></div></div>';
}).join('');
el.onclick = function (e) {
quick(e, el, '[data-ci]', '[data-cp]', '[data-cg]', function (d) { return d.dataset.ci; }, function () { return Promise.resolve(ids.map(function (id) { var l = lots.filter(function (x) { return String(x.product_id) === String(id) && x.transfer_id !== st.editingId; })[0]; return { key: id, pid: id, cost: Number(st.items[id].unit_cost) || 0, last: l ? Number(l.price) : 0, lastG: l ? Number(l.guide) || 0 : 0 }; })); });
};
el.oninput = function (e) {
var d = e.target.closest('[data-ci]'), i = d && st.items[d.dataset.ci];
if (!i)
return;
var n = e.target.value === '' ? null : Number(e.target.value);
if (e.target.hasAttribute('data-cp'))
i.cp = n;
else
i.cg = n;
d.querySelector('[data-cl]').textContent = i.cp > 0 && i.cp < Number(i.unit_cost) ? 'أقلّ من كلفتنا' : '';
if (changed)
changed();
};
return [2];
}
});
});
}
function formCheck(st) {
return __awaiter(this, void 0, void 0, function () {
var I, k;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, dest(st.toBranch)];
case 1:
if (!(_a.sent()))
return [2, ''];
I = Object.values(st.items);
for (k = 0; k < I.length; k++) {
if (!(cents(I[k].cp) > 0))
return [2, 'اكتب سعرنا عالمركز لـ«' + I[k].name + '»'];
if (I[k].cg != null && I[k].cg < I[k].cp)
return [2, '«' + I[k].name + '»: الاسترشادي أقلّ من سعرنا'];
}
return [2, ''];
}
});
});
}
function formSave(id, st) {
return __awaiter(this, void 0, void 0, function () {
var lots, D, r, I, e_2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, dest(st.toBranch)];
case 1:
lots = _a.sent();
if (!lots)
return [2];
_a.label = 2;
case 2:
_a.trys.push([2, 7, , 9]);
D = global.GMT_DB.MAIN;
return [4, global.fetch(D.url + '/rest/v1/stock_transfer_items?transfer_id=eq.' + encodeURIComponent(id) + '&select=id,product_id', { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } })];
case 3:
r = _a.sent();
if (!r.ok)
throw new Error('ما قدرت أقرا بنود الفاتورة');
return [4, r.json()];
case 4:
I = (_a.sent()).map(function (x) { var i = st.items[x.product_id], o = lots.filter(function (l) { return l.transfer_id === id && String(l.product_id) === String(x.product_id); })[0]; return !i || (o && cents(o.price) === cents(i.cp) && (o.guide == null ? null : cents(o.guide)) === (i.cg == null ? null : cents(i.cg))) ? null : { item_id: x.id, price: i.cp, guide: i.cg == null ? null : i.cg }; }).filter(Boolean);
if (!I.length) return [3, 6];
return [4, rpc('price', { branch: st.toBranch, items: I })];
case 5:
_a.sent();
_a.label = 6;
case 6: return [3, 9];
case 7:
e_2 = _a.sent();
return [4, global.GMTAsk.alert('الفاتورة انحفظت، بس أسعار المركز لأ: ' + e_2.message + '\n\nحطّها من «المراكز المعتمدة». قبلها ما بيقدر المركز يبيع هالبضاعة.', { title: 'أسعار المركز' })];
case 8:
_a.sent();
return [3, 9];
case 9:
F.acc = {};
return [2];
}
});
});
}
var B1 = 'min-height:44px;border-radius:11px;padding:8px 14px;font:inherit;font-size:14px;font-weight:800;cursor:pointer;border:0;background:#D5001C;color:#fff', B2 = 'min-height:44px;border-radius:11px;padding:8px 14px;font:inherit;font-size:14px;font-weight:800;cursor:pointer;border:1.5px solid #cbd5e1;background:#fff;color:#0f172a', IN = 'width:100%;box-sizing:border-box;min-height:46px;border:1.5px solid #cbd5e1;border-radius:11px;padding:9px 12px;font:inherit;font-size:16px';
function H(t) { return '<h3 style="font-size:15px;font-weight:900;margin:18px 0 8px">' + t + '</h3>'; }
function box(t) { return '<div style="border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;margin-bottom:8px;overflow-wrap:anywhere">' + t + '</div>'; }
function warn(t) { return '<div role="alert" style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b;border-radius:12px;padding:10px 12px;margin-bottom:8px;font-weight:700;font-size:14px">' + t + '</div>'; }
function branches() {
return __awaiter(this, void 0, void 0, function () {
var D, r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
D = global.GMT_DB.MAIN;
return [4, global.fetch(D.url + '/rest/v1/inv_columns?is_branch=eq.true&select=key_name,display_name', { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } })];
case 1:
r = _a.sent();
if (!r.ok)
throw new Error('ما قدرت أجيب النقاط');
return [2, r.json()];
}
});
});
}
function admin(start) {
return __awaiter(this, void 0, void 0, function () {
function bad(e) { m.setBody(warn(esc(e.message)) + '<button type="button" data-c-home style="' + B2 + '">رجوع</button>'); }
function home() {
return __awaiter(this, void 0, void 0, function () {
var R, L, free, T, O, sum, lateN, miss, e_3;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
now = '';
m.setBody('<div style="padding:26px;text-align:center;font-weight:700">لحظة…</div>');
_a.label = 1;
case 1:
_a.trys.push([1, 4, , 5]);
return [4, Promise.all([rpc('list'), branches()])];
case 2:
R = _a.sent(), L = R[0] || [];
N = {};
R[1].forEach(function (b) { N[b.key_name] = b.display_name; });
free = R[1].filter(function (b) { return !L.some(function (c) { return c.branch_key === b.key_name; }) && ['haleb', 'germany', 'china'].indexOf(b.key_name) < 0; });
return [4, Promise.all(L.map(function (c) { return account(c.branch_key).catch(function () { return null; }); }))];
case 3:
T = _a.sent();
O = L.map(function (c, k) { return { c: c, x: T[k], z: T[k] && T[k].st }; }).sort(function (a, b) { return ((b.z || {}).late || 0) - ((a.z || {}).late || 0) || ((b.z || {}).balance || 0) - ((a.z || {}).balance || 0); }), sum = function (f) { return O.reduce(function (s, o) { return s + (o.x ? cents(f(o)) : 0); }, 0) / 100; }, lateN = O.filter(function (o) { return o.z && o.z.late > 0; }).length, miss = O.filter(function (o) { return !o.x; }).length;
m.setBody((L.length > 1 ? '<div data-c-sum style="border:2px solid #0f172a;border-radius:14px;padding:12px 14px;margin-bottom:12px;font-size:14.5px;font-weight:700"><div style="display:flex;justify-content:space-between;gap:8px;padding:3px 0"><span>باقي عند المراكز كلّها</span><b dir="ltr">' + usd(sum(function (o) { return Math.max(0, o.z.balance); })) + '</b></div><div style="display:flex;justify-content:space-between;gap:8px;padding:3px 0"><span>بضاعتنا عندهم</span><b dir="ltr">' + usd(sum(function (o) { return o.x.goods; })) + '</b></div>' + (lateN ? '<div role="alert" style="display:flex;justify-content:space-between;gap:8px;padding:3px 0;color:#b91c1c;font-weight:800"><span>متأخّر أكتر من أسبوع (' + lateN + ')</span><b dir="ltr">' + usd(sum(function (o) { return o.z.late; })) + '</b></div>' : '') + (miss ? '<div style="color:#b91c1c">ما انجاب حساب ' + miss + '، فالمجموع ناقص</div>' : '') + '</div>' : '') + (O.map(function (o) { var c = o.c, z = o.z, due = !z ? 'ما انجاب الحساب' : Math.abs(z.balance) < 0.005 ? 'الحساب مسكّر' : (z.balance > 0 ? 'باقي عنده ' : 'باقي له ') + usd(Math.abs(z.balance)) + (z.late > 0 ? ' · متأخّر ' + usd(z.late) : ''); return '<button type="button" data-c-open="' + esc(c.branch_key) + '" style="' + B2 + ';width:100%;text-align:start;margin-bottom:8px">' + esc(N[c.branch_key] || c.branch_key) + (c.active ? '' : ' (موقّف)') + '<div style="font-size:13px;color:' + (z && z.late > 0 ? '#b91c1c' : '#5b6472') + '">' + due + '</div></button>'; }).join('') || '<p style="text-align:center;color:#5b6472;font-weight:700">ما في مراكز معتمدة لسّا</p>') +
H('مركز جديد') + (free.length ? '<label for="cen-b" style="font-weight:800;font-size:14px">أيّ نقطة؟</label><select id="cen-b" style="' + IN + ';margin:4px 0 10px"><option value="">اختار</option>' + free.map(function (b) { return '<option value="' + esc(b.key_name) + '">' + esc(b.display_name) + '</option>'; }).join('') + '</select><button type="button" data-c-new style="' + B1 + '">خلّيها مركز معتمد</button>' : '') + '<p style="font-size:13px;color:#5b6472">إذا المركز مو بالقائمة، ضيفه أوّل كنقطة بيع جديدة.</p>');
return [3, 5];
case 4:
e_3 = _a.sent();
bad(e_3);
return [3, 5];
case 5: return [2];
}
});
});
}
function show(b) {
return __awaiter(this, void 0, void 0, function () {
var A, U, c, e_4;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
now = b;
m.setBody('<div style="padding:26px;text-align:center;font-weight:700">لحظة…</div>');
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, account(b)];
case 2:
A = _a.sent(), U = A.unpriced || [], c = function (t, v) { return '<div style="background:#f8fafc;border-radius:12px;padding:10px;text-align:center"><div style="font-size:12.5px;font-weight:700;color:#5b6472">' + t + '</div><b dir="ltr" style="font-size:18px">' + v + '</b></div>'; };
m.setBody('<div style="display:flex;gap:8px;align-items:center;margin-bottom:12px"><button type="button" data-c-home style="' + B2 + '">رجوع</button><b style="font-size:17px">' + esc(N[b] || b) + '</b></div>' +
stHtml(A.st) + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:10px">' + c('مبيعاته', usd(A.net)) + c('ربحه', (A.profit < 0 ? '-' : '') + usd(Math.abs(A.profit))) + c('بضاعتنا عنده', usd(A.goods)) + '</div>' +
(A.nolot || []).map(function (x) { return warn('في ' + Math.abs(x.qty) + ' قطعة انباعت بلا دفعة مسعّرة' + (x.priced ? ' (انحسبت على آخر سعر)' : ' (مو محسوبة)')); }).join('') +
(A.diff || []).map(function (x) { return warn('«' + esc(x.name) + '»: بمخزونه ' + x.stock + '، وبحسابه ' + x.lots); }).join('') + (U.length ? '' : '<div data-c-plus></div>') +
(U.length ? H('بضاعة بلا سعر (' + U.length + ')') + QF + U.map(function (x) { return '<div data-i="' + esc(x.item_id) + '" style="border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;margin-bottom:8px"><b>' + esc(x.name) + '</b> ×' + x.qty + '<div style="font-size:13px;color:#5b6472">' + esc(x.transfer) + (x.received ? '' : ' · لسّا ما استلمها') + '</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px"><label style="font-size:13px;font-weight:800">سعرنا عليه $<input data-p type="number" min="0.01" step="0.01" inputmode="decimal" style="' + IN + '"></label><label style="font-size:13px;font-weight:800">الاسترشادي $<input data-g type="number" min="0" step="0.01" inputmode="decimal" style="' + IN + '"></label></div></div>'; }).join('') + '<div data-c-err role="alert" style="color:#b91c1c;font-weight:800;min-height:20px"></div><button type="button" data-c-save style="' + B1 + ';width:100%">احفظ الأسعار</button>' : '') +
(U.length ? '<div data-c-plus></div>' : '') + lotsHtml(A) + salesHtml(A) + H('الاشتراك الشهري') + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label style="font-size:13px;font-weight:800">القيمة $<input data-f-usd type="number" min="0" step="0.5" inputmode="decimal" value="' + (A.fee_usd == null ? '' : A.fee_usd) + '" style="' + IN + '"></label><label style="font-size:13px;font-weight:800">يوم بالشهر (1 لـ28)<input data-f-day type="number" min="1" max="28" inputmode="numeric" value="' + (A.fee_day == null ? '' : A.fee_day) + '" style="' + IN + '"></label></div><div data-f-err role="alert" style="color:#b91c1c;font-weight:800;min-height:20px"></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" data-c-fee style="' + B2 + '">احفظ الاشتراك</button><button type="button" data-c-act="' + (A.active ? '0' : '1') + '" style="' + B2 + '">' + (A.active ? 'وقّف بيع المركز' : 'رجّع بيع المركز') + '</button></div>');
more(m, A, N[b] || b, true);
return [3, 4];
case 3:
e_4 = _a.sent();
bad(e_4);
return [3, 4];
case 4: return [2];
}
});
});
}
var m, N, now, pick;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
m = global.GMTModal.open({ id: 'gmt-centers', title: 'المراكز المعتمدة', size: 'md' }), N = {}, now = '';
m.body.addEventListener('click', function (e) {
return __awaiter(this, void 0, void 0, function () {
var t, b, er_1, fu, fd, fe, e3_1, go, e4_1, E, I, k, er2_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (quick(e, m.body, '[data-i]', '[data-p]', '[data-g]', function (d) { return d.dataset.i; }, function () { return unpricedRef(now, m.body); }))
return [2];
t = e.target.closest('button');
if (!t || t.disabled)
return [2];
if (t.hasAttribute('data-c-home'))
return [2, home()];
if (t.dataset.cOpen)
return [2, show(t.dataset.cOpen)];
if (!t.hasAttribute('data-c-new')) return [3, 7];
b = m.body.querySelector('#cen-b').value;
if (!b) {
m.body.querySelector('#cen-b').focus();
return [2];
}
return [4, global.GMTAsk.confirm('من هلّق «' + N[b] + '» بتبيع بسعرنا المكتوب بكلّ فاتورة، والباقي ربحها. البضاعة اللي عندها من قبل ما بتنباع إلّا إذا وصلتها بفاتورة نقل جديدة ومسعّرة.', { title: 'مركز معتمد', okText: 'خلّيها مركز', cancelText: 'رجوع' })];
case 1:
if (!(_a.sent()))
return [2];
t.disabled = true;
_a.label = 2;
case 2:
_a.trys.push([2, 5, , 6]);
return [4, rpc('save', { branch: b })];
case 3:
_a.sent();
return [4, show(b)];
case 4:
_a.sent();
return [3, 6];
case 5:
er_1 = _a.sent();
bad(er_1);
return [3, 6];
case 6: return [2];
case 7:
if (!t.hasAttribute('data-c-fee')) return [3, 13];
fu = m.body.querySelector('[data-f-usd]').value, fd = m.body.querySelector('[data-f-day]').value, fe = m.body.querySelector('[data-f-err]');
if ((fu !== '' && !(Number(fu) >= 0)) || (Number(fu) > 0 && !(Number(fd) >= 1 && Number(fd) <= 28 && Number(fd) % 1 === 0))) {
fe.textContent = 'اكتب القيمة، ويوم من 1 لـ28';
return [2];
}
t.disabled = true;
_a.label = 8;
case 8:
_a.trys.push([8, 11, , 12]);
return [4, rpc('save', { branch: now, fee_usd: fu === '' ? null : Number(fu), fee_day: fd === '' ? null : Number(fd) })];
case 9:
_a.sent();
return [4, show(now)];
case 10:
_a.sent();
return [3, 12];
case 11:
e3_1 = _a.sent();
fe.textContent = e3_1.message;
t.disabled = false;
return [3, 12];
case 12: return [2];
case 13:
if (!t.dataset.cAct) return [3, 20];
go = t.dataset.cAct === '1';
return [4, global.GMTAsk.confirm(go ? 'بيرجع المركز يبيع من نقطته.' : 'ما عاد يقدر يحفظ فاتورة بيع. حسابه وبضاعته بيضلّوا متل ما هنّي.', { title: go ? 'رجّع البيع' : 'وقّف البيع', okText: go ? 'رجّعه' : 'وقّفه', cancelText: 'رجوع' })];
case 14:
if (!(_a.sent()))
return [2];
t.disabled = true;
_a.label = 15;
case 15:
_a.trys.push([15, 18, , 19]);
return [4, rpc('save', { branch: now, active: go })];
case 16:
_a.sent();
return [4, show(now)];
case 17:
_a.sent();
return [3, 19];
case 18:
e4_1 = _a.sent();
bad(e4_1);
return [3, 19];
case 19: return [2];
case 20:
if (!t.hasAttribute('data-c-save')) return [3, 25];
E = m.body.querySelector('[data-c-err]'), I = [];
E.textContent = '';
m.body.querySelectorAll('[data-i]').forEach(function (d) { var p = d.querySelector('[data-p]').value, g = d.querySelector('[data-g]').value; if (p !== '' || g !== '')
I.push({ item_id: d.dataset.i, price: Number(p), guide: g === '' ? null : Number(g), n: d.querySelector('b').textContent }); });
if (!I.length) {
E.textContent = 'اكتب سعر قطعة وحدة عالأقلّ';
return [2];
}
for (k = 0; k < I.length; k++) {
if (!(I[k].price > 0)) {
E.textContent = 'اكتب سعرنا على «' + I[k].n + '»';
return [2];
}
if (I[k].guide != null && I[k].guide < I[k].price) {
E.textContent = '«' + I[k].n + '»: الاسترشادي أقلّ من سعرنا';
return [2];
}
}
t.disabled = true;
_a.label = 21;
case 21:
_a.trys.push([21, 24, , 25]);
return [4, rpc('price', { branch: now, items: I.map(function (x) { return { item_id: x.item_id, price: x.price, guide: x.guide }; }) })];
case 22:
_a.sent();
return [4, show(now)];
case 23:
_a.sent();
return [3, 25];
case 24:
er2_1 = _a.sent();
E.textContent = er2_1.message;
t.disabled = false;
return [3, 25];
case 25: return [2];
}
});
});
});
return [4, home()];
case 1:
_a.sent();
if (!(typeof start === 'string' && start)) return [3, 4];
if (!m.body.querySelector('[data-c-open="' + start.replace(/[^\w-]/g, '') + '"]')) return [3, 3];
return [4, show(start)];
case 2:
_a.sent();
return [3, 4];
case 3:
pick = m.body.querySelector('#cen-b');
if (pick) {
pick.value = start;
pick.focus();
}
_a.label = 4;
case 4: return [2];
}
});
});
}
global.GMTCenter = { allocate: allocate, split: split, giveBack: giveBack, load: load, on: on, apply: apply, base: base, check: check, sold: sold, guide: guide, account: account, list: function () { return rpc('list'); }, branches: branches, plus: plus, priceBy: priceBy, profit: profit, statement: statement, mine: mine, menu: menu, form: form, formCheck: formCheck, formSave: formSave, admin: admin };
if (typeof module !== 'undefined' && module.exports)
module.exports = global.GMTCenter;
})(typeof window !== 'undefined' ? window : globalThis);
