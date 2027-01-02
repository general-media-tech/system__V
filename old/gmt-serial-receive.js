(function (g) {
'use strict';
if (g.GMTSerialReceive)
return;
var KINDS = { imei: 1, serial: 1 };
function r4(x) { return Math.round(Number(x) * 10000) / 10000; }
function pidOk(id) { return id != null && id !== '' && !(Number(id) < 0); }
function dayOf(inv, ln, own) { var c = [own, ln && ln.bought_at, inv && inv.inv_date, inv && inv.arrived_at]; for (var i = 0; i < c.length; i++) {
if (!c[i])
continue;
var d = new Date(c[i]);
if (!isNaN(d.getTime()))
return d.toISOString();
} return new Date().toISOString(); }
function jp(v, d) { if (typeof v === 'string') {
try {
v = JSON.parse(v);
}
catch (_) {
return d;
}
} return v == null ? d : v; }
function num(x) { return Number(x) || 0; }
function origOf(l) { return num(l && l.orig_unit_price != null ? l.orig_unit_price : l && l.unit_price); }
function unitCost(inv, l) {
inv = inv || {};
l = l || {};
if (inv.inv_type === 'instant')
return num(l.unit_price) || null;
var items = jp(inv.items_snapshot, []);
if (!Array.isArray(items))
items = [];
var costs = ['cost_transport', 'cost_shipping', 'cost_customs', 'cost_local', 'cost_transfer'].reduce(function (t, k) { return t + num(inv[k]); }, 0), o = origOf(l);
if (l.alloc_unit != null && num(l.alloc_qty) === num(l.qty) && Math.abs(num(l.alloc_orig) - o) <= 0.0001 && Math.abs(num(l.alloc_tot) - costs) <= 0.01)
return r4(l.alloc_unit);
var base = items.reduce(function (t, x) { return t + num(x && x.qty) * origOf(x); }, 0);
return o > 0 ? r4(o * (costs > 0 && base > 0 ? 1 + costs / base : 1)) : null;
}
function landedOf(inv, items) { var I = Object.assign({}, inv, { items_snapshot: (items || []).map(function (x) { return Object.assign({}, x, { unit_price: x.unit_price != null ? x.unit_price : x.unitPrice }); }) }); return function (l) { return unitCost(I, Object.assign({}, l, { unit_price: l.unit_price != null ? l.unit_price : l.unitPrice })); }; }
function missOf(ln) {
var q = num(ln && ln.qty), all = [], open = [];
(Array.isArray(ln && ln.missing) ? ln.missing : []).forEach(function (x) { var k = String(x && typeof x === 'object' ? x.k || '' : x || '').trim(), n = Math.max(1, num(x && x.n)); if (!k)
return; if (q > 0 && n >= q)
all.push({ k: k, n: 1 });
else
open.push({ k: k, n: n }); });
return { all: all.length ? JSON.stringify(all) : null, open: open };
}
function rowsFor(inv, lines, o) {
o = o || {};
inv = inv || {};
var rows = [], skipped = [], seen = {}, moved = o.moved || null, by = o.by || 'purchases', only = o.only || null, open = [];
var needOf = {};
(lines || []).forEach(function (ln) { if (ln) {
var k = String(ln.id == null ? '' : ln.id);
needOf[k] = (needOf[k] || 0) + (Number(ln.total_qty != null ? ln.total_qty : ln.qty) || 0);
} });
(lines || []).forEach(function (ln) {
var list = (ln && ln.serials) || [];
if (!list.length)
return;
var pid = String(ln.id == null ? '' : ln.id), qty = Number(ln.qty) || 0;
if (!pidOk(ln.id)) {
list.forEach(function (s) { skipped.push({ code: codeOf(s), why: 'pending_product' }); });
return;
}
if (only) {
if (!only[pid])
return;
var pick = only[pid].map(String);
list = list.filter(function (s) { return pick.indexOf(codeOf(s)) >= 0; });
if (!list.length)
return;
}
else if (moved && !(Number(moved[pid]) >= (needOf[pid] || qty) && qty > 0)) {
list.forEach(function (s) { skipped.push({ code: codeOf(s), why: 'partial' }); });
return;
}
var cost = o.costOf ? Number(o.costOf(ln)) : Number(ln.unit_price), share = Math.max(0, cost - (inv && inv.inv_type === 'instant' ? cost : origOf(ln))) || 0, ms = missOf(ln);
if (ms.open.length)
open.push({ name: ln.name || '', missing: ms.open });
list.forEach(function (s, i) {
var code = codeOf(s);
if (!code)
return;
if (i >= qty) {
skipped.push({ code: code, why: 'over_qty' });
return;
}
if (seen[code]) {
skipped.push({ code: code, why: 'dup_in_batch' });
return;
}
seen[code] = 1;
var kind = s && typeof s === 'object' && KINDS[s.kind] ? s.kind : 'serial';
var own = s && typeof s === 'object' && Number(s.cost) > 0 ? Number(s.cost) : 0, unit = own ? own + share : cost;
var ev = { at: new Date().toISOString(), ev: 'purchase_received', by: by, ref: inv.inv_number || null };
if (!own && qty > 1)
ev.avg = true;
rows.push({
code: code, kind: kind, product_id: ln.id, product_name: ln.name || null, status: 'in_stock', branch_key: (o.destOf && o.destOf(pid)) || inv.dest_branch || null,
purchase_ref: inv.inv_number || null, purchase_invoice_id: inv.id != null ? Number(inv.id) : null,
purchase_cost: isFinite(unit) && unit > 0 ? r4(unit) : null, purchased_at: dayOf(inv, ln, s && typeof s === 'object' ? s.at : null), missing: ms.all, created_by: by,
history: [ev]
});
});
});
return { rows: rows, skipped: skipped, open: open };
}
function codeOf(s) { return String(s && typeof s === 'object' ? s.code : s || '').trim(); }
function classify(rows, existing, canAttach) {
var by = {};
(existing || []).forEach(function (e) { if (e && e.status !== 'void')
by[String(e.code)] = e; });
var out = { insert: [], same: [], conflicts: [], attach: [] };
rows.forEach(function (r) {
var e = by[r.code];
if (!e)
return out.insert.push(r);
if (String(e.purchase_invoice_id) === String(r.purchase_invoice_id) && String(e.product_id) === String(r.product_id))
return out.same.push(r);
if (canAttach && e.id != null && e.purchase_invoice_id == null && (e.product_id == null || String(e.product_id) === String(r.product_id)))
return out.attach.push({ row: r, ex: e });
out.conflicts.push({ code: r.code, why: e.status === 'sold' ? 'sold' : (String(e.product_id) !== String(r.product_id) ? 'other_product' : 'other_invoice'), existing: { status: e.status, product_id: e.product_id, purchase_invoice_id: e.purchase_invoice_id } });
});
return out;
}
function register(rows, io) {
return __awaiter(this, void 0, void 0, function () {
var existing, c, e_1, att, i, a, h, p, e_2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
rows = rows || [];
if (!rows.length)
return [2, { inserted: 0, same: 0, conflicts: [], error: null }];
return [4, io.get(rows.map(function (r) { return r.code; }))];
case 1:
existing = _a.sent();
c = classify(rows, existing, typeof io.patch === 'function');
if (c.conflicts.length)
return [2, { inserted: 0, same: c.same.length, conflicts: c.conflicts, error: null, blocked: true }];
if (!c.insert.length) return [3, 5];
_a.label = 2;
case 2:
_a.trys.push([2, 4, , 5]);
return [4, io.post(c.insert)];
case 3:
_a.sent();
return [3, 5];
case 4:
e_1 = _a.sent();
return [2, { inserted: 0, same: c.same.length, conflicts: [], error: String(e_1 && e_1.message || e_1) }];
case 5:
att = 0;
i = 0;
_a.label = 6;
case 6:
if (!(i < c.attach.length)) return [3, 11];
a = c.attach[i], h = jp(a.ex.history, []), p = { purchase_invoice_id: a.row.purchase_invoice_id, purchase_ref: a.row.purchase_ref, purchased_at: a.row.purchased_at,
history: (Array.isArray(h) ? h : []).concat([{ at: new Date().toISOString(), ev: 'purchase_linked', by: a.row.created_by, ref: a.row.purchase_ref }]) };
if (a.row.purchase_cost != null)
p.purchase_cost = a.row.purchase_cost;
_a.label = 7;
case 7:
_a.trys.push([7, 9, , 10]);
return [4, io.patch(a.ex, p)];
case 8:
_a.sent();
att++;
return [3, 10];
case 9:
e_2 = _a.sent();
return [2, { inserted: c.insert.length, same: c.same.length, attached: att, conflicts: [], error: String(e_2 && e_2.message || e_2) }];
case 10:
i++;
return [3, 6];
case 11: return [2, { inserted: c.insert.length, same: c.same.length, attached: att, conflicts: [], error: null }];
}
});
});
}
function rest(method, path, body) {
return __awaiter(this, void 0, void 0, function () {
var M, res, t;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
M = (g.GMT_DB && g.GMT_DB.MAIN) || { url: g.SB, key: g.KEY };
return [4, fetch(M.url + '/rest/v1/' + path, { method: method, cache: 'no-store', headers: { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: body == null ? undefined : JSON.stringify(body) })];
case 1:
res = _a.sent();
if (!res.ok)
throw new Error('HTTP ' + res.status);
return [4, res.text()];
case 2:
t = _a.sent();
return [2, t ? JSON.parse(t) : null];
}
});
});
}
var q = function (a) { return encodeURIComponent(a.map(function (c) { return '"' + String(c).replace(/["\\]/g, '') + '"'; }).join(',')); };
function getMany(codes) {
return __awaiter(this, void 0, void 0, function () { var out, k, r; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
out = [];
k = 0;
_a.label = 1;
case 1:
if (!(k < codes.length)) return [3, 4];
return [4, rest('GET', 'gmt_serials?code=in.(' + q(codes.slice(k, k + 80)) + ')&status=neq.void&select=id,code,status,product_id,product_name,purchase_invoice_id,history')];
case 2:
r = _a.sent();
if (Array.isArray(r))
out = out.concat(r);
_a.label = 3;
case 3:
k += 80;
return [3, 1];
case 4: return [2, out];
}
}); });
}
function audit(e) { try {
if (g.GMTAudit && g.GMTAudit.log)
g.GMTAudit.log(Object.assign({ entity: 'gmt_serials', sovereign: false }, e));
}
catch (_) { } }
function boughtDates(lines) {
return __awaiter(this, void 0, void 0, function () {
var need, ids, by, _1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
need = {};
lines.forEach(function (l) { var e = l.eur; if (!e || l.bought_at)
return; [].concat(e.from_parcel || [], e.from_parcels || []).forEach(function (x) { var id = x && typeof x === 'object' ? x.id : x; if (/^[0-9a-f-]{36}$/i.test(String(id || '')))
need[id] = 1; }); });
ids = Object.keys(need);
if (!ids.length)
return [2];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
by = {};
return [4, rest('GET', 'gmt_eu_parcels?id=in.(' + ids.join(',') + ')&select=id,bought_at')];
case 2:
((_a.sent()) || []).forEach(function (p) { by[p.id] = p.bought_at; });
lines.forEach(function (l) { var e = l.eur; if (!e || l.bought_at)
return; var ds = {}; [].concat(e.from_parcel || [], e.from_parcels || []).forEach(function (x) { var d = by[x && typeof x === 'object' ? x.id : x]; ds[d ? String(d).slice(0, 10) : ''] = 1; }); var k = Object.keys(ds); if (k.length === 1 && k[0])
l.bought_at = k[0]; });
return [3, 4];
case 3:
_1 = _a.sent();
return [3, 4];
case 4: return [2];
}
});
});
}
function linesOf(inv) { var it = jp(inv && inv.items_snapshot, []); return (Array.isArray(it) ? it : []).filter(Boolean).map(function (x) { return Object.assign({}, x); }); }
function forInvoice(inv, o) {
return __awaiter(this, void 0, void 0, function () {
var out, lines, plan, by, _a, _b, _c, _i, pid, res, e_3, rc, want, ex, i, e, w, h, e2_1;
return __generator(this, function (_d) {
switch (_d.label) {
case 0:
o = o || {};
out = { inserted: 0, same: 0, attached: 0, conflicts: [], skipped: [], missing_open: [], error: null };
lines = linesOf(inv);
if (!lines.some(function (l) { return (l.serials || []).length; }))
return [2, out];
return [4, boughtDates(lines.filter(function (l) { return (l.serials || []).length; }))];
case 1:
_d.sent();
plan = rowsFor(inv, lines, { by: o.by || 'purchases', moved: o.moved || null, only: o.only || null, destOf: o.destOf, costOf: function (l) { return unitCost(inv, l); } });
out.skipped = plan.skipped;
out.missing_open = plan.open;
by = {};
plan.rows.forEach(function (r) { (by[r.product_id] = by[r.product_id] || []).push(r); });
_a = by;
_b = [];
for (_c in _a)
_b.push(_c);
_i = 0;
_d.label = 2;
case 2:
if (!(_i < _b.length)) return [3, 8];
_c = _b[_i];
if (!(_c in _a)) return [3, 7];
pid = _c;
_d.label = 3;
case 3:
_d.trys.push([3, 5, , 6]);
return [4, register(by[pid], { get: getMany, post: function (rows) { return rest('POST', 'gmt_serials', rows); }, patch: function (ex, p) { return rest('PATCH', 'gmt_serials?id=eq.' + encodeURIComponent(ex.id), p); } })];
case 4:
res = _d.sent();
return [3, 6];
case 5:
e_3 = _d.sent();
res = { inserted: 0, same: 0, conflicts: [], error: String(e_3 && e_3.message || e_3) };
return [3, 6];
case 6:
out.inserted += res.inserted || 0;
out.same += res.same || 0;
out.attached += res.attached || 0;
out.conflicts = out.conflicts.concat(res.conflicts || []);
if (res.error)
out.error = res.error;
if (res.inserted || res.attached)
audit({ action: 'serials_received', entityId: inv.id, entityName: by[pid][0].product_name || inv.inv_number, newValue: (res.inserted || 0) + ' رقم جديد' + (res.attached ? ' · ' + res.attached + ' انربط' : '') + ' · ' + (inv.inv_number || '') });
_d.label = 7;
case 7:
_i++;
return [3, 2];
case 8:
rc = (o.recost || []).map(String), want = {};
plan.rows.forEach(function (r) { if (rc.indexOf(r.code) >= 0)
want[r.code] = r; });
if (!rc.length) return [3, 16];
_d.label = 9;
case 9:
_d.trys.push([9, 15, , 16]);
return [4, getMany(Object.keys(want))];
case 10:
ex = _d.sent();
i = 0;
_d.label = 11;
case 11:
if (!(i < ex.length)) return [3, 14];
e = ex[i], w = want[e.code];
if (!w || String(e.purchase_invoice_id) !== String(inv.id))
return [3, 13];
h = jp(e.history, []);
return [4, rest('PATCH', 'gmt_serials?id=eq.' + encodeURIComponent(e.id), { purchase_cost: w.purchase_cost, purchased_at: w.purchased_at, history: (Array.isArray(h) ? h : []).concat([Object.assign({}, w.history[0], { ev: 'cost', ref: 'تعديل كلفة القطعة بفاتورة الشراء' })]) })];
case 12:
_d.sent();
out.recosted = (out.recosted || 0) + 1;
_d.label = 13;
case 13:
i++;
return [3, 11];
case 14:
if (out.recosted)
audit({ action: 'serial_cost', entityId: inv.id, entityName: inv.inv_number, newValue: out.recosted + ' رقم' });
return [3, 16];
case 15:
e2_1 = _d.sent();
out.error = String(e2_1 && e2_1.message || e2_1);
return [3, 16];
case 16: return [2, out];
}
});
});
}
function voidRemoved(inv, codes, reason, by) {
return __awaiter(this, void 0, void 0, function () {
var n, ex, i, e, h;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
n = 0;
if (!codes || !codes.length)
return [2, n];
return [4, getMany(codes)];
case 1:
ex = _a.sent();
i = 0;
_a.label = 2;
case 2:
if (!(i < ex.length)) return [3, 5];
e = ex[i];
if (e.status !== 'in_stock' || String(e.purchase_invoice_id) !== String(inv.id))
return [3, 4];
h = jp(e.history, []);
return [4, rest('PATCH', 'gmt_serials?id=eq.' + encodeURIComponent(e.id) + '&status=eq.in_stock', { status: 'void', void_reason: reason, history: (Array.isArray(h) ? h : []).concat([{ at: new Date().toISOString(), ev: 'void', by: by || 'purchases', ref: reason }]) })];
case 3:
_a.sent();
n++;
_a.label = 4;
case 4:
i++;
return [3, 2];
case 5:
if (n)
audit({ action: 'serial_void', entityId: inv.id, entityName: inv.inv_number, reason: reason, newValue: n + ' رقم' });
return [2, n];
}
});
});
}
var WHY = { sold: 'مبيع سابقاً', other_product: 'مسجَّل لمنتج ثاني', other_invoice: 'مسجَّل بفاتورة شراء ثانية' };
function sayOf(r) {
var a = [], bad = false;
if (r.inserted)
a.push('🔢 سُجّلت ' + r.inserted + ' رقم جهاز بالمخزون');
if (r.attached)
a.push('🔗 انربط ' + r.attached + ' رقم بفاتورة شرائه');
if (r.conflicts.length) {
bad = true;
a.push('⚠️ ما تسجّلت أرقام منتج فيه تعارض: ' + r.conflicts.slice(0, 4).map(function (c) { return c.code + ' (' + (WHY[c.why] || c.why) + ')'; }).join(' · '));
}
if (r.error) {
bad = true;
a.push('⚠️ تعذّر تسجيل أرقام الأجهزة: ' + r.error);
}
var part = r.skipped.filter(function (x) { return x.why === 'partial'; }).length, over = r.skipped.filter(function (x) { return x.why === 'over_qty'; }).length;
if (part)
a.push('⏳ ' + part + ' رقم بيتسجّل لمّا توصل باقي قطعه');
if (over) {
bad = true;
a.push('⚠️ ' + over + ' رقم زيادة عن الكمّية');
}
if (r.inserted && r.missing_open.length)
a.push('🧩 حدّد أيّ قطعة ناقصها (' + r.missing_open.map(function (m) { return m.missing.map(function (x) { return x.k + (x.n > 1 ? ' ×' + x.n : ''); }).join('، '); }).join(' · ') + ') من «سجلّ الأجهزة»');
return { text: a.join(' — '), bad: bad };
}
var api = { rowsFor: rowsFor, classify: classify, register: register, unitCost: unitCost, landedOf: landedOf, dayOf: dayOf, boughtDates: boughtDates, missOf: missOf, forInvoice: forInvoice, voidRemoved: voidRemoved, sayOf: sayOf, getMany: getMany };
if (typeof module !== 'undefined' && module.exports)
module.exports = api;
if (typeof window !== 'undefined')
g.GMTSerialReceive = api;
})(typeof window !== 'undefined' ? window : globalThis);
