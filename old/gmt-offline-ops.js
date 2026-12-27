(function (g) {
'use strict';
if (g.GMTOfflineOps)
return;
var DB = 'gmt_offline_ops', H = null, running = null, count = 0;
var ITEMS_EVERY = 6 * 3600e3, ITEMS_OF = 120;
function open() {
return new Promise(function (res, rej) {
var q = indexedDB.open(DB, 1);
q.onupgradeneeded = function () { var d = q.result; if (!d.objectStoreNames.contains('ops'))
d.createObjectStore('ops', { keyPath: 'id' }); if (!d.objectStoreNames.contains('kv'))
d.createObjectStore('kv'); };
q.onsuccess = function () { res(q.result); };
q.onerror = function () { rej(q.error); };
});
}
function tx(store, mode, fn) {
return open().then(function (d) {
return new Promise(function (res, rej) {
var t = d.transaction(store, mode), out = fn(t.objectStore(store));
t.oncomplete = function () { d.close(); res(out && 'result' in out ? out.result : out); };
t.onerror = t.onabort = function () { d.close(); rej(t.error); };
});
});
}
var list = function () { return tx('ops', 'readonly', function (s) { return s.getAll(); }).then(function (a) { return (a || []).sort(function (x, y) { return x.at < y.at ? -1 : 1; }); }); };
var put = function (op) { return tx('ops', 'readwrite', function (s) { s.put(op); }).then(function () { return op; }); };
var del = function (id) { return tx('ops', 'readwrite', function (s) { s.delete(id); }); };
var kvGet = function (k) { return tx('kv', 'readonly', function (s) { return s.get(k); }); };
var kvSet = function (k, v) { return tx('kv', 'readwrite', function (s) { s.put(v, k); }); };
function isNet(e) {
if (g.navigator && navigator.onLine === false)
return true;
var m = String((e && (e.message || e.text || e.error)) || e || '');
return /failed to fetch|networkerror|network request|load failed|timeout|timed out|abort|ERR_INTERNET|HTTP (5\d\d|402|408|429)|\(HTTP (5\d\d|402)\)|exceed_|restricted due|service unavailable/i.test(m);
}
function newId(p) { return p + '-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase(); }
function add(op) {
op.id = op.id || newId('OFF');
op.at = op.at || new Date().toISOString();
op.err = '';
return put(op).then(function () { return paint(); }).then(function () { return op; });
}
function call(path, opt) {
return __awaiter(this, void 0, void 0, function () {
var h;
return __generator(this, function (_a) {
h = Object.assign({}, H.headers(), (opt && opt.headers) || {});
return [2, H.fetch(H.url + path, Object.assign({}, opt, { headers: h }), 12000)];
});
});
}
function sendExpense(op) {
return __awaiter(this, void 0, void 0, function () {
var r, q, f, x, _a, _b;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
r = op.row;
q = '/rest/v1/gmt_expenses?select=id&limit=1&branch_key=eq.' + encodeURIComponent(r.branch_key) + '&created_at=eq.' + encodeURIComponent(r.created_at) +
'&amount=eq.' + encodeURIComponent(r.amount) + '&title=eq.' + encodeURIComponent(r.title);
return [4, call(q)];
case 1:
f = _c.sent();
if (!f.ok)
throw new Error('HTTP ' + f.status);
return [4, f.json()];
case 2:
if ((_c.sent()).length)
return [2];
return [4, call('/rest/v1/gmt_expenses', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(r) })];
case 3:
x = _c.sent();
if (!!x.ok) return [3, 5];
_a = Error.bind;
_b = 'HTTP ' + x.status + ' ';
return [4, x.text()];
case 4: throw new (_a.apply(Error, [void 0, _b + (_c.sent()).slice(0, 120)]))();
case 5: return [2];
}
});
});
}
function sendRemit(op) {
return __awaiter(this, void 0, void 0, function () {
var f, h, u, t, res, why;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!op.row.transfer_number) return [3, 3];
return [4, call('/rest/v1/branch_transfers?select=id&limit=1&transfer_number=eq.' + encodeURIComponent(op.row.transfer_number))];
case 1:
f = _a.sent();
if (!f.ok)
throw new Error('HTTP ' + f.status);
return [4, f.json()];
case 2:
if ((_a.sent()).length)
return [2];
_a.label = 3;
case 3:
if (!op.photo) return [3, 8];
h = H.headers();
delete h['Content-Type'];
return [4, fetch(H.url + '/storage/v1/object/po-docs/' + op.path, { method: 'POST', headers: Object.assign(h, { 'Content-Type': op.photo.type || 'image/jpeg', 'x-upsert': 'false' }), body: op.photo })];
case 4:
u = _a.sent();
if (!!u.ok) return [3, 6];
return [4, u.text()];
case 5:
t = _a.sent();
if (!/duplicate|already exists|409/i.test(t + u.status))
throw new Error('رفع الصورة (HTTP ' + u.status + ')');
_a.label = 6;
case 6:
op.photo = null;
return [4, put(op)];
case 7:
_a.sent();
_a.label = 8;
case 8: return [4, g.GMTCashTx.post(function (body) {
return __awaiter(this, void 0, void 0, function () {
var x, tt, e_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 3, , 4]);
return [4, call('/rest/v1/branch_transfers', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(body) })];
case 1:
x = _a.sent();
return [4, x.text()];
case 2:
tt = _a.sent();
return [2, { ok: x.ok, status: x.status, text: tt }];
case 3:
e_1 = _a.sent();
return [2, { ok: false, text: String((e_1 && e_1.message) || e_1) }];
case 4: return [2];
}
});
});
}, op.row, { raw: false })];
case 9:
res = _a.sent();
if (res && res.ok)
return [2];
why = String((res && res.text) || '');
if (/duplicate key|23505/i.test(why) && /transfer_number/i.test(why))
return [2];
throw new Error((res && res.status ? 'HTTP ' + res.status + ' ' : '') + why.slice(0, 140));
}
});
});
}
function sendQty(op) {
return __awaiter(this, void 0, void 0, function () {
var keys, i, br, d, r, e_2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
keys = Object.keys(op.deltas || {});
i = 0;
_a.label = 1;
case 1:
if (!(i < keys.length)) return [3, 5];
br = keys[i], d = Number(op.deltas[br]) || 0;
if (!d || (op.done && op.done[br]))
return [3, 4];
if (g.GMTStockCtx)
g.GMTStockCtx('manual', op.id);
return [4, g.GMTStock.move(d > 0 ? 'add' : 'deduct', op.pid, br, Math.abs(d), op.id + ':' + br)];
case 2:
r = _a.sent();
if (!r || !r.ok)
throw new Error(r && (r.net || r.unknown) ? 'timeout' : (r && r.error) || 'ما تعدّلت الكمّية');
op.done = op.done || {};
op.done[br] = 1;
return [4, put(op)];
case 3:
_a.sent();
_a.label = 4;
case 4:
i++;
return [3, 1];
case 5:
_a.trys.push([5, 7, , 8]);
return [4, call('/rest/v1/products?id=eq.' + encodeURIComponent(op.pid), { method: 'PATCH', headers: { 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ qty_manual_reason: op.why, qty_manual_at: op.at }) })];
case 6:
_a.sent();
return [3, 8];
case 7:
e_2 = _a.sent();
if (g.gmtSwallow)
g.gmtSwallow(e_2, 'سبب تعديل الكمّية ما انحفظ عالمنتج (الكمّية انكتبت)');
else
console.warn('[offline] qty_manual_reason', e_2);
return [3, 8];
case 8:
try {
g.GMTAudit && g.GMTAudit.log && g.GMTAudit.log({ action: 'qty_manual_offline', entity: 'products', entityId: op.pid, entityName: op.name, reason: op.why, meta: { deltas: op.deltas, at_device: op.at, by: op.by } });
}
catch (_) { }
return [2];
}
});
});
}
function syncNow() {
return __awaiter(this, void 0, void 0, function () {
var sent, all, i, op, e_3;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!H || (g.navigator && navigator.onLine === false))
return [2, { sent: 0 }];
sent = 0;
return [4, list()];
case 1:
all = _a.sent();
i = 0;
_a.label = 2;
case 2:
if (!(i < all.length)) return [3, 15];
op = all[i];
if (op.type === 'refund' || (op.type === 'qty' && !g.GMTStock) || (op.type === 'remit' && !g.GMTCashTx))
return [3, 14];
_a.label = 3;
case 3:
_a.trys.push([3, 12, , 14]);
if (!(op.type === 'expense')) return [3, 5];
return [4, sendExpense(op)];
case 4:
_a.sent();
return [3, 10];
case 5:
if (!(op.type === 'remit')) return [3, 7];
return [4, sendRemit(op)];
case 6:
_a.sent();
return [3, 10];
case 7:
if (!(op.type === 'qty')) return [3, 9];
return [4, sendQty(op)];
case 8:
_a.sent();
return [3, 10];
case 9: return [3, 14];
case 10: return [4, del(op.id)];
case 11:
_a.sent();
sent++;
if (op.tg && H.telegram) {
try {
H.telegram(op.tg + '\n(انحفظ بلا إنترنت ووصل هلّق)');
}
catch (_) { }
}
return [3, 14];
case 12:
e_3 = _a.sent();
if (isNet(e_3))
return [3, 15];
op.err = String((e_3 && e_3.message) || e_3).slice(0, 160);
return [4, put(op)];
case 13:
_a.sent();
return [3, 14];
case 14:
i++;
return [3, 2];
case 15: return [4, paint()];
case 16:
_a.sent();
if (sent && H.toast)
H.toast('✅ انبعت ' + sent + ' من المحفوظ بلا إنترنت', 'ok');
return [2, { sent: sent }];
}
});
});
}
function sync() {
if (running)
return running;
var run = function () { return syncNow(); };
running = ((g.navigator && navigator.locks) ? navigator.locks.request('gmt-offline-ops', { ifAvailable: true }, function (l) { return l ? run() : { sent: 0 }; }) : run())
.finally(function () { running = null; });
return running;
}
function cacheHistory(branch, invoices) {
return __awaiter(this, void 0, void 0, function () {
var last, ids, map, k, r, _1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!branch || !Array.isArray(invoices) || !invoices.length)
return [2];
_a.label = 1;
case 1:
_a.trys.push([1, 11, , 12]);
return [4, kvSet('hist:' + branch, invoices.slice(0, 400))];
case 2:
_a.sent();
return [4, kvGet('items_at:' + branch)];
case 3:
last = (_a.sent()) || 0;
if (!H || Date.now() - last < ITEMS_EVERY)
return [2];
ids = invoices.slice(0, ITEMS_OF).map(function (x) { return x.id; }).filter(Boolean), map = {};
k = 0;
_a.label = 4;
case 4:
if (!(k < ids.length)) return [3, 8];
return [4, call('/rest/v1/invoice_items?select=*&invoice_id=in.(' + ids.slice(k, k + 60).join(',') + ')')];
case 5:
r = _a.sent();
if (!r.ok)
return [2];
return [4, r.json()];
case 6:
(_a.sent()).forEach(function (it) { (map[it.invoice_id] = map[it.invoice_id] || []).push(it); });
_a.label = 7;
case 7:
k += 60;
return [3, 4];
case 8: return [4, kvSet('items:' + branch, map)];
case 9:
_a.sent();
return [4, kvSet('items_at:' + branch, Date.now())];
case 10:
_a.sent();
return [3, 12];
case 11:
_1 = _a.sent();
return [3, 12];
case 12: return [2];
}
});
});
}
function warm(branch) {
return __awaiter(this, void 0, void 0, function () {
var _a, _b, r, _c, _d, _2;
return __generator(this, function (_e) {
switch (_e.label) {
case 0:
_e.trys.push([0, 7, , 8]);
_a = !H || (g.navigator && navigator.onLine === false);
if (_a) return [3, 2];
_b = Date.now();
return [4, kvGet('items_at:' + branch)];
case 1:
_a = _b - ((_e.sent()) || 0) < ITEMS_EVERY;
_e.label = 2;
case 2:
if (_a)
return [2];
return [4, call('/rest/v1/invoices?select=*&order=created_at.desc&limit=200&branch_key=eq.' + encodeURIComponent(branch))];
case 3:
r = _e.sent();
if (!r.ok) return [3, 6];
_c = cacheHistory;
_d = [branch];
return [4, r.json()];
case 4: return [4, _c.apply(void 0, _d.concat([_e.sent()]))];
case 5:
_e.sent();
_e.label = 6;
case 6: return [3, 8];
case 7:
_2 = _e.sent();
return [3, 8];
case 8: return [2];
}
});
});
}
var history = function (branch) { return kvGet('hist:' + branch).then(function (a) { return a || []; }).catch(function () { return []; }); };
var items = function (branch, invId) { return kvGet('items:' + branch).then(function (m) { return (m && m[invId]) || []; }).catch(function () { return []; }); };
function runRefund(id) {
return __awaiter(this, void 0, void 0, function () {
var op, r, _a, _3;
return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, list()];
case 1:
op = (_b.sent()).find(function (o) { return o.id === id; });
if (!op || !H || !H.openRefund)
return [2];
if (g.navigator && navigator.onLine === false) {
H.toast && H.toast('ما في إنترنت — المرتجع محفوظ، بينعمل لمّا يرجع النت', 'inf');
return [2];
}
_b.label = 2;
case 2:
_b.trys.push([2, 9, , 10]);
return [4, call('/rest/v1/invoices?select=id&limit=1&original_invoice_id=eq.' + encodeURIComponent(op.invoice.id) + '&notes=like.' + encodeURIComponent('*[' + op.id + ']*'))];
case 3:
r = _b.sent();
_a = r.ok;
if (!_a) return [3, 5];
return [4, r.json()];
case 4:
_a = (_b.sent()).length;
_b.label = 5;
case 5:
if (!_a) return [3, 8];
return [4, del(op.id)];
case 6:
_b.sent();
return [4, paint()];
case 7:
_b.sent();
H.toast && H.toast('هالمرتجع منفَّذ من قبل — انشطب من المحفوظ', 'inf');
return [2];
case 8: return [3, 10];
case 9:
_3 = _b.sent();
return [3, 10];
case 10:
H.openRefund(op);
return [2];
}
});
});
}
var done = function (id) { return del(id).then(paint); };
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var LABEL = { expense: '💸 مصروف', remit: '📤 تحويل للإدارة', refund: '↩️ مرتجع', qty: '📦 تعديل كمّية' };
function paint() {
return __awaiter(this, void 0, void 0, function () {
var all, _4, b, p;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
all = [];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, list()];
case 2:
all = _a.sent();
return [3, 4];
case 3:
_4 = _a.sent();
return [3, 4];
case 4:
count = all.length;
b = document.getElementById('gmt-offq');
if (!all.length) {
if (b)
b.remove();
p = document.getElementById('gmt-offq-panel');
if (p) {
if (p._gmtClose)
p._gmtClose();
else
p.remove();
}
return [2];
}
if (!b) {
b = document.createElement('button');
b.id = 'gmt-offq';
b.type = 'button';
b.setAttribute('data-keep-fab', '1');
b.style.cssText = 'position:fixed;left:8px;right:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 84px);z-index:9000;border:0;border-radius:12px;padding:9px 12px;font:inherit;font-size:12.5px;font-weight:900;background:#b45309;color:#fff;box-shadow:0 8px 24px rgba(0,0,0,.22);cursor:pointer';
b.onclick = panel;
document.body.appendChild(b);
}
b.textContent = '⏳ ' + all.length + ' محفوظة بلا إنترنت — اضغط لعرضها';
return [2];
}
});
});
}
function panel() {
return __awaiter(this, void 0, void 0, function () {
var old, all, m, w, btn;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
old = document.getElementById('gmt-offq-panel');
if (old) {
if (old._gmtClose)
old._gmtClose();
else
old.remove();
}
return [4, list()];
case 1:
all = _a.sent();
if (!all.length || !g.GMTModal)
return [2];
m = g.GMTModal.open({ bare: true, id: 'gmt-offq-panel' }), w = m.el;
w.id = 'gmt-offq-panel';
w.setAttribute('dir', 'rtl');
w.setAttribute('data-gmt-modal', '');
w.setAttribute('data-keep-fab', '1');
btn = 'border:0;border-radius:10px;padding:8px 12px;font:inherit;font-size:12.5px;font-weight:900;cursor:pointer;';
m.body.innerHTML = '<div style="width:100%;max-width:460px;max-height:80vh;overflow:auto;background:#fff;border-radius:18px;padding:16px"><div style="font-weight:900;font-size:16px;color:#0f172a">محفوظة على هالجهاز</div>' +
all.map(function (o) {
return '<div style="border:1px solid #e2e8f0;border-radius:12px;padding:10px;margin-top:8px"><b>' + LABEL[o.type] + '</b> — <bdi dir="auto">' + esc(o.label || '') + '</bdi>' +
(o.err ? '<div style="color:#b91c1c;font-size:12px;font-weight:800;margin-top:4px">⚠️ ' + esc(o.err) + '</div>' : '') +
'<div style="display:flex;gap:8px;margin-top:8px">' +
(o.type === 'refund' ? '<button type="button" data-offq-run="' + o.id + '" style="' + btn + 'background:#047857;color:#fff">نفّذ المرتجع</button>' : '') +
'<button type="button" data-offq-del="' + o.id + '" style="' + btn + 'background:#f1f5f9;color:#b91c1c">إلغاء</button></div></div>';
}).join('') +
'<div style="display:flex;gap:8px;margin-top:12px"><button type="button" data-offq-sync style="' + btn + 'flex:1;background:#0f172a;color:#fff">ابعت هلّق</button><button type="button" data-offq-x style="' + btn + 'background:#f1f5f9;color:#334155">إغلاق</button></div></div>';
w.addEventListener('click', function (e) {
return __awaiter(this, void 0, void 0, function () {
var r, d, ok, _a;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (e.target === w || e.target.closest('[data-offq-x]'))
return [2, m.close()];
r = e.target.closest('[data-offq-run]');
if (r) {
m.close();
return [2, runRefund(r.getAttribute('data-offq-run'))];
}
d = e.target.closest('[data-offq-del]');
if (!d) return [3, 6];
_a = !g.GMTAsk;
if (_a) return [3, 2];
return [4, g.GMTAsk.confirm('ما انبعتت للنظام لسّا. تلغيها؟', { title: 'إلغاء المحفوظ', danger: true })];
case 1:
_a = (_b.sent());
_b.label = 2;
case 2:
ok = _a;
if (!ok) return [3, 5];
return [4, del(d.getAttribute('data-offq-del'))];
case 3:
_b.sent();
return [4, paint()];
case 4:
_b.sent();
m.close();
if (count)
panel();
_b.label = 5;
case 5: return [2];
case 6:
if (!e.target.closest('[data-offq-sync]')) return [3, 8];
m.close();
return [4, sync()];
case 7:
_b.sent();
if (count)
panel();
_b.label = 8;
case 8: return [2];
}
});
});
});
return [2];
}
});
});
}
function init(host) {
H = host;
g.addEventListener('online', function () { setTimeout(sync, 1500); });
setInterval(function () { if (count)
sync(); }, 45000);
paint().then(function () { if (count)
sync(); });
}
g.GMTOfflineOps = { init: init, add: add, list: list, remove: done, sync: sync, warm: warm, isNet: isNet, newId: newId, cacheHistory: cacheHistory, history: history, items: items, runRefund: runRefund, panel: panel };
})(window);
