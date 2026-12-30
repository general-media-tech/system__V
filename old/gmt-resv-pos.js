(function (g) {
'use strict';
if (g.GMTResvPos)
return;
var TTL = 90e3, seen = {}, busy = {}, cols = null;
function n(v) { v = Number(v); return isFinite(v) ? v : 0; }
function abroad(k) { return k === 'germany' || k === 'china' || !!(g.GMTTransit && GMTTransit.is && GMTTransit.is(k)); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function get(p) {
return __awaiter(this, void 0, void 0, function () {
var M, r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
M = g.GMT_DB && g.GMT_DB.MAIN;
if (!M || !M.url)
throw new Error('no db');
return [4, fetch(M.url + '/rest/v1/' + p, { headers: { apikey: M.key, Authorization: 'Bearer ' + M.key }, cache: 'no-store' })];
case 1:
r = _a.sent();
if (!r.ok)
throw new Error('HTTP ' + r.status);
return [2, r.json()];
}
});
});
}
function need(x, sell) { return x && x.qty > 0 ? Math.max(0, x.qty - Math.max(0, x.left - n(sell))) : 0; }
function load(ids) {
return __awaiter(this, void 0, void 0, function () {
var q, R, S;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
q = ids.join(',');
return [4, get('gmt_reservations?status=in.(reserved,arrived)&product_id=in.(' + q + ')&select=product_id,name,qty&order=created_at.asc')];
case 1:
R = _a.sent(), S = {};
if (!R.length) return [3, 5];
if (!!cols) return [3, 3];
return [4, get('inv_columns?is_branch=eq.true&select=key_name')];
case 2:
cols = (_a.sent()).map(function (c) { return c.key_name; }).filter(function (k) { return /^[a-z0-9_]+$/i.test(k) && !abroad(k); });
_a.label = 3;
case 3: return [4, get('products?id=in.(' + q + ')&select=id' + cols.map(function (k) { return ',' + k; }).join(''))];
case 4:
(_a.sent()).forEach(function (p) { S[p.id] = cols.reduce(function (s, k) { return s + Math.max(0, n(p[k])); }, 0); });
_a.label = 5;
case 5:
ids.forEach(function (id) { seen[id] = { at: Date.now(), qty: 0, who: [], left: id in S ? S[id] : Infinity }; });
R.forEach(function (r) { var x = seen[r.product_id]; if (!x)
return; x.qty += n(r.qty) || 1; if (r.name && x.who.indexOf(r.name) < 0)
x.who.push(r.name); });
return [2];
}
});
});
}
function text(x, center) {
var who = !center && x.who.length ? ' لـ' + x.who.slice(0, 2).map(function (w) { return '«' + esc(w) + '»'; }).join(' و') + (x.who.length > 2 ? ' وغيرهم' : '') : ' لزبون';
return '🔖 <b>محجوزة' + who + '</b> دافع عربون، وما ضلّ غيرها.' + (center ? ' اسأل الإدارة قبل ما تبيعها.' : '<br>هو نفسه الزبون؟ سلّمه من الأوردرات ⇐ الحجوزات لينحسب عربونه.');
}
function draw(cart, o) {
Object.keys(cart || {}).forEach(function (id) {
var at = document.getElementById('cart-ptotal-' + id), row = at && at.closest('.pt-foot');
if (!row)
return;
var x = seen[id], on = need(x, cart[id].qty) > 0, el = row.querySelector('[data-resv-note]');
if (!on) {
if (el)
el.remove();
return;
}
if (!el) {
el = document.createElement('div');
el.className = 'pt-ws-hint warn';
el.setAttribute('data-resv-note', id);
el.setAttribute('role', 'status');
row.appendChild(el);
}
var h = text(x, o && o.center);
if (el.innerHTML !== h)
el.innerHTML = h;
});
}
function paint(cart, o) {
return __awaiter(this, void 0, void 0, function () {
var ids, _1, _2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 5, , 6]);
draw(cart, o);
ids = Object.keys(cart || {}).filter(function (id) { return /^[0-9a-f-]{36}$/i.test(id) && !busy[id] && !(seen[id] && Date.now() - seen[id].at < TTL); });
if (!ids.length)
return [2];
ids.forEach(function (id) { busy[id] = 1; });
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, load(ids)];
case 2:
_a.sent();
return [3, 4];
case 3:
_1 = _a.sent();
ids.forEach(function (id) { seen[id] = { at: Date.now(), qty: 0, who: [], left: 0 }; });
return [3, 4];
case 4:
ids.forEach(function (id) { delete busy[id]; });
draw(cart, o);
return [3, 6];
case 5:
_2 = _a.sent();
return [3, 6];
case 6: return [2];
}
});
});
}
g.GMTResvPos = { paint: paint, need: need };
})(window);
