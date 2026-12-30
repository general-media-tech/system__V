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
function apply(prods) {
if (!S)
return;
var P = {};
S.lots.slice().sort(older).forEach(function (l) { if (l.left > 0 && !(l.product_id in P))
P[l.product_id] = Number(l.price); });
(prods || []).forEach(function (p) { if (!p || p._is_offer)
return; if (p._ws0 === undefined)
p._ws0 = p.wholesale_price == null ? null : p.wholesale_price; p.wholesale_price = P[p.id] || 0; });
}
function lines(items) { return (items || []).map(function (i) { return { product_id: i.prod.id, qty: Number(i.qty) || 0, serials: i.serials || [] }; }); }
function base(items) {
var r = allocate(S.lots, lines(items));
return (items || []).map(function (i, k) { return r.ok ? usesDue(r.lines[k].uses) / 100 / (Number(i.qty) || 1) : first(i.prod.id); });
}
function check(items) {
return __awaiter(this, void 0, void 0, function () {
var of, k;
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
of = (items || []).filter(function (i) { return i.prod._is_offer; })[0];
if (of)
return [2, err('offer', '«' + of.prod.name + '» عرض، والعروض ما بتنباع من المركز. بيع القطع لحالها')];
for (k = 0; k < (items || []).length; k++)
if (!first(items[k].prod.id))
return [2, err('nolot', '«' + items[k].prod.name + '» ما إله سعر من الإدارة، أو ما ضلّ منه شي')];
return [2, allocate(S.lots, lines(items))];
}
});
});
}
function sold(r) { if (!S || !r || !r.left)
return; r.left.forEach(function (x) { S.lots.forEach(function (l) { if (l.id === x.id)
l.left = x.left; }); }); keep(); }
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
function admin() {
return __awaiter(this, void 0, void 0, function () {
function bad(e) { m.setBody(warn(esc(e.message)) + '<button type="button" data-c-home style="' + B2 + '">رجوع</button>'); }
function home() {
return __awaiter(this, void 0, void 0, function () {
var R, L, free, e_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
now = '';
m.setBody('<div style="padding:26px;text-align:center;font-weight:700">لحظة…</div>');
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, Promise.all([rpc('list'), branches()])];
case 2:
R = _a.sent(), L = R[0] || [];
N = {};
R[1].forEach(function (b) { N[b.key_name] = b.display_name; });
free = R[1].filter(function (b) { return !L.some(function (c) { return c.branch_key === b.key_name; }) && ['haleb', 'germany', 'china'].indexOf(b.key_name) < 0; });
m.setBody((L.map(function (c) { return '<button type="button" data-c-open="' + esc(c.branch_key) + '" style="' + B2 + ';width:100%;text-align:start;margin-bottom:8px">' + esc(N[c.branch_key] || c.branch_key) + (c.active ? '' : ' (موقّف)') + '</button>'; }).join('') || '<p style="text-align:center;color:#5b6472;font-weight:700">ما في مراكز معتمدة لسّا</p>') +
H('مركز جديد') + (free.length ? '<label for="cen-b" style="font-weight:800;font-size:14px">أيّ نقطة؟</label><select id="cen-b" style="' + IN + ';margin:4px 0 10px"><option value="">اختار</option>' + free.map(function (b) { return '<option value="' + esc(b.key_name) + '">' + esc(b.display_name) + '</option>'; }).join('') + '</select><button type="button" data-c-new style="' + B1 + '">خلّيها مركز معتمد</button>' : '') + '<p style="font-size:13px;color:#5b6472">إذا المركز مو بالقائمة، ضيفه أوّل كنقطة بيع جديدة.</p>');
return [3, 4];
case 3:
e_1 = _a.sent();
bad(e_1);
return [3, 4];
case 4: return [2];
}
});
});
}
function show(b) {
return __awaiter(this, void 0, void 0, function () {
var A, U, c, e_2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
now = b;
m.setBody('<div style="padding:26px;text-align:center;font-weight:700">لحظة…</div>');
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, rpc('account', { branch: b })];
case 2:
A = _a.sent(), U = A.unpriced || [], c = function (t, v) { return '<div style="background:#f8fafc;border-radius:12px;padding:10px;text-align:center"><div style="font-size:12.5px;font-weight:700;color:#5b6472">' + t + '</div><b dir="ltr" style="font-size:18px">' + v + '</b></div>'; };
m.setBody('<div style="display:flex;gap:8px;align-items:center;margin-bottom:12px"><button type="button" data-c-home style="' + B2 + '">رجوع</button><b style="font-size:17px">' + esc(N[b] || b) + '</b></div>' +
'<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' + c('إلنا من مبيعاته', usd(A.due)) + c('ربحه', usd(A.profit)) + c('مبيعاته', usd(A.net)) + c('بضاعتنا عنده', usd(A.goods)) + '</div><p style="font-size:13px;color:#5b6472;margin:8px 0">هاد من المبيعات بس. اللي سلّمك ياه بيبيّن بالصندوق والتسويات.</p>' +
(A.nolot || []).map(function (x) { return warn('في ' + Math.abs(x.qty) + ' قطعة انباعت بلا دفعة مسعّرة' + (x.priced ? ' (انحسبت على آخر سعر)' : ' (مو محسوبة)')); }).join('') +
(A.diff || []).map(function (x) { return warn('«' + esc(x.name) + '»: بمخزونه ' + x.stock + '، وبحسابه ' + x.lots); }).join('') +
(U.length ? H('بضاعة بلا سعر (' + U.length + ')') + U.map(function (x) { return '<div data-i="' + esc(x.item_id) + '" style="border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;margin-bottom:8px"><b>' + esc(x.name) + '</b> ×' + x.qty + '<div style="font-size:13px;color:#5b6472">' + esc(x.transfer) + (x.received ? '' : ' · لسّا ما استلمها') + '</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px"><label style="font-size:13px;font-weight:800">سعرنا عليه $<input data-p type="number" min="0.01" step="0.01" inputmode="decimal" style="' + IN + '"></label><label style="font-size:13px;font-weight:800">الاسترشادي $<input data-g type="number" min="0" step="0.01" inputmode="decimal" style="' + IN + '"></label></div></div>'; }).join('') + '<div data-c-err role="alert" style="color:#b91c1c;font-weight:800;min-height:20px"></div><button type="button" data-c-save style="' + B1 + ';width:100%">احفظ الأسعار</button>' : '') +
H('البضاعة عنده') + ((A.lots || []).map(function (l) { return box('<b>' + esc(l.product_name) + '</b><div style="font-size:13px">ضلّ ' + l.left_qty + ' من ' + l.got + ' · سعرنا ' + usd(l.price) + (l.guide ? ' · الاسترشادي ' + usd(l.guide) : '') + '</div>'); }).join('') || '<p style="color:#5b6472;font-weight:700">ما في بضاعة مسعّرة</p>') +
H('المبيعات') + ((A.sales || []).map(function (s) { return box('<b dir="ltr">' + esc(s.no || '—') + '</b> · ' + esc(String(s.at || '').slice(0, 10)) + (s.ord ? ' · أوردر إلنا' : '<div style="font-size:13px">باع ' + usd(s.net) + ' · إلنا ' + usd(s.due) + ' · ربحه ' + usd(s.profit) + (Number(s.remaining) > 0 ? ' · باقي عالزبون ' + usd(s.remaining) : '') + '</div>')); }).join('') || '<p style="color:#5b6472;font-weight:700">ما باع شي لسّا</p>'));
return [3, 4];
case 3:
e_2 = _a.sent();
bad(e_2);
return [3, 4];
case 4: return [2];
}
});
});
}
var m, N, now;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
m = global.GMTModal.open({ id: 'gmt-centers', title: 'المراكز المعتمدة', size: 'md' }), N = {}, now = '';
m.body.addEventListener('click', function (e) {
return __awaiter(this, void 0, void 0, function () {
var t, b, er_1, E, I, k, er2_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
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
if (!t.hasAttribute('data-c-save')) return [3, 12];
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
_a.label = 8;
case 8:
_a.trys.push([8, 11, , 12]);
return [4, rpc('price', { branch: now, items: I.map(function (x) { return { item_id: x.item_id, price: x.price, guide: x.guide }; }) })];
case 9:
_a.sent();
return [4, show(now)];
case 10:
_a.sent();
return [3, 12];
case 11:
er2_1 = _a.sent();
E.textContent = er2_1.message;
t.disabled = false;
return [3, 12];
case 12: return [2];
}
});
});
});
return [4, home()];
case 1:
_a.sent();
return [2];
}
});
});
}
global.GMTCenter = { allocate: allocate, split: split, giveBack: giveBack, load: load, on: on, apply: apply, base: base, check: check, sold: sold, admin: admin };
if (typeof module !== 'undefined' && module.exports)
module.exports = global.GMTCenter;
})(typeof window !== 'undefined' ? window : globalThis);
