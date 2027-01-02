(function (global) {
'use strict';
var KEY = 'spare_boxes', LOG = 'spare_box_counts', doc = global.document;
var BOX_RE = /كرتونة\s+(شحن\s+)?فارغة|كراتين|كرتونتين|كرتونة\s+\S+\s+فارغة/;
var DISP_RE = /(صندوق|صناديق|علبة|حامل|حوامل|ستاند|ستاندات).{0,14}(أكريليك|اكريليك|عرض)/;
var KINDS = [['box', 'كراتين فارغة'], ['disp', 'صناديق وحوامل عرض'], ['wear', 'لباس'], ['flag', 'أعلام وبانرات'], ['dev', 'أجهزة المحل'], ['other', 'أغراض تانية']];
var USUAL = [['كنزة', 'wear'], ['قفازات', 'wear'], ['علم شراعي', 'flag'], ['علم مكتبي', 'flag'], ['سكانر', 'dev'], ['آيباد', 'dev'], ['لابتوب', 'dev'], ['صندوق عرض', 'disp']];
function kindOf(x) {
if (x && KINDS.some(function (k) { return k[0] === x.kind; }))
return x.kind;
var n = String((x && x.name) || '');
if (BOX_RE.test(n) || /كرتونة|علبة\s+فا/.test(n))
return 'box';
if (DISP_RE.test(n))
return 'disp';
if (/كنز|تيشيرت|قميص|جاكيت|قف+از|كفوف|لباس|طاقية/.test(n))
return 'wear';
if (/علم|أعلام|اعلام|بانر|رول ?اب|لوحة إعلان/.test(n))
return 'flag';
if (/سكانر|قارئ باركود|آيباد|ايباد|لابتوب|لاب توب|طابعة|شاشة|ipad|laptop|scanner/i.test(n))
return 'dev';
return 'other';
}
function kindName(k) { return KINDS.filter(function (x) { return x[0] === k; })[0][1]; }
function kindOpts(sel) { return KINDS.map(function (k) { return '<option value="' + k[0] + '"' + (k[0] === sel ? ' selected' : '') + '>' + k[1] + '</option>'; }).join(''); }
var GRID = '<style>.sb-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:0 10px;align-items:start}</style>';
function byKind(l, fn) { return KINDS.map(function (k) { var a = l.filter(function (b) { return kindOf(b) === k[0]; }); return a.length ? '<div data-sb-kind="' + k[0] + '" style="font-size:12.5px;font-weight:900;color:#334155;margin:10px 2px 6px">' + k[1] + ' (' + a.reduce(function (s, b) { return s + b.qty; }, 0) + ')</div><div class="sb-g">' + a.map(fn).join('') + '</div>' : ''; }).join(''); }
function isAdmin() { try {
return !!(global.GMTRole && GMTRole.isAdmin && GMTRole.isAdmin());
}
catch (_) {
return false;
} }
function eh(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function who() { try {
return (global.GMTRole && GMTRole.name && GMTRole.name()) || localStorage.getItem('gmt_operator_name') || 'الأدمن';
}
catch (_) {
return 'admin';
} }
function toast(m, k) { try {
if (global.toast)
return global.toast(m, k);
if (global.showToast)
return global.showToast(m, k);
if (global.GMTAsk && GMTAsk.alert)
GMTAsk.alert(m);
}
catch (_) { } }
function api() {
if (typeof global.sb === 'function')
return global.sb;
if (typeof global.sbFetch !== 'function') {
var M = global.GMT_DB && global.GMT_DB.MAIN;
if (!M)
return null;
return function (m, p, b, h) {
return __awaiter(this, void 0, void 0, function () {
var r, t, j;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, fetch(M.url + p, { method: m, cache: 'no-store', headers: Object.assign({ apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json' }, h || {}), body: b ? JSON.stringify(b) : undefined })];
case 1:
r = _a.sent();
return [4, r.text()];
case 2:
t = _a.sent(), j = null;
try {
j = t ? JSON.parse(t) : null;
}
catch (_) { }
if (!r.ok)
throw new Error((j && (j.message || j.hint)) || ('HTTP ' + r.status));
return [2, j];
}
});
});
};
}
return function (m, p, b, h) {
return __awaiter(this, void 0, void 0, function () { var r; return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, global.sbFetch(m, p, b || null, h || null)];
case 1:
r = _a.sent();
if (r && r.error)
throw new Error(r.error.message || r.error);
return [2, r && r.data];
}
}); });
};
}
function idOf(n) { for (var h = 0, i = 0; i < n.length; i++)
h = (h * 31 + n.charCodeAt(i)) | 0; return 'n' + (h >>> 0).toString(36); }
function clean(a) {
return (Array.isArray(a) ? a : []).map(function (x) {
return x && typeof x === 'object' ? { id: String(x.id || idOf(String(x.name || ''))), name: String(x.name || '').trim().slice(0, 80), qty: Math.max(0, Math.floor(Number(x.qty) || 0)), branch: String(x.branch || '').trim().slice(0, 30), place: String(x.place || '').trim().slice(0, 60), note: String(x.note || '').trim().slice(0, 160), at: x.at || '', src: String(x.src || '').slice(0, 120), by: x.by || '', kind: kindOf(x) } : null;
}).filter(function (x) { return x && x.name; });
}
function load() {
return __awaiter(this, void 0, void 0, function () {
var s, r, v;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
s = api();
if (!s)
throw new Error('الاتصال غير جاهز');
return [4, s('GET', '/rest/v1/gmt_settings?key=eq.' + KEY + '&select=value')];
case 1:
r = _a.sent();
if (!Array.isArray(r))
throw new Error('ما وصلت القائمة');
v = r[0] && r[0].value;
if (!v)
return [2, []];
if (typeof v === 'string')
v = JSON.parse(v);
if (!Array.isArray(v))
throw new Error('القائمة المحفوظة مو مقروءة');
return [2, clean(v)];
}
});
});
}
function save(list) {
return __awaiter(this, void 0, void 0, function () {
var s;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
s = api();
if (!s)
throw new Error('الاتصال غير جاهز');
return [4, s('POST', '/rest/v1/gmt_settings?on_conflict=key', { key: KEY, value: JSON.stringify(clean(list)) }, { Prefer: 'resolution=merge-duplicates,return=minimal' })];
case 1:
_a.sent();
return [2];
}
});
});
}
function brs() {
var o = (global.GMTBranch && global.GMTBranch.names) ? global.GMTBranch.names() : {};
if (!Object.keys(o).length)
o = { haleb: 'حلب', homs: 'حمص', daraa: 'درعا', fakhouri: 'الفاخوري', hny_sbyl: 'هاني سبيل', sarmada: 'سرمدا' };
return Object.keys(o).filter(function (k) { return !/^(germany|china)$/i.test(k) && !(global.GMTTransit && GMTTransit.is && GMTTransit.is(k)); }).map(function (k) { return { key: k, name: o[k] }; }).concat([{ key: 'germany', name: 'ألمانيا' }]);
}
var ROAD = 'transit';
function brName(k) { if (!k)
return 'بلا فرع'; if (k === ROAD)
return 'بالطريق'; var b = brs().filter(function (x) { return x.key === k; })[0]; return b ? b.name : k; }
function brOpts(sel, none, road) { return '<option value="">' + none + '</option>' + brs().concat(road ? [{ key: ROAD, name: 'بالطريق' }] : []).map(function (b) { return '<option value="' + eh(b.key) + '"' + (b.key === sel ? ' selected' : '') + '>' + eh(b.name) + '</option>'; }).join(''); }
function loadCounts() {
return __awaiter(this, void 0, void 0, function () {
var s, r, v;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
s = api();
if (!s)
throw new Error('الاتصال غير جاهز');
return [4, s('GET', '/rest/v1/gmt_settings?key=eq.' + LOG + '&select=value')];
case 1:
r = _a.sent();
if (!Array.isArray(r))
throw new Error('ما وصل سجلّ العدّ');
v = r[0] && r[0].value;
if (!v)
return [2, []];
if (typeof v === 'string')
v = JSON.parse(v);
if (!Array.isArray(v))
throw new Error('سجلّ العدّ مو مقروء');
return [2, v];
}
});
});
}
function saveCount(branch, rows, skipped, moves) {
return __awaiter(this, void 0, void 0, function () {
var lines, at, by, pre, list, rec, logErr, p, e_1, ids, undo;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
lines = [], at = new Date().toISOString(), by = who(), pre = {};
return [4, mutate(function (l) {
lines = [];
pre = {};
l.forEach(function (x) { pre[x.id] = JSON.parse(JSON.stringify(x)); });
(moves || []).forEach(function (m) { var f = l.filter(function (y) { return y.id === m.id; })[0]; if (!f)
return; var b0 = f.qty; f.qty = Math.max(0, f.qty - m.qty); f.at = at; f.by = by; lines.push({ name: f.name + ' (' + brName(f.branch) + ')', before: b0, after: f.qty }); });
rows.forEach(function (r) {
var x = l.filter(function (y) { return (r.id && y.id === r.id) || (y.branch === branch && y.name === r.name); })[0];
if (!x) {
x = { id: 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: r.name, qty: 0, branch: branch, place: '', note: '', src: '', kind: r.kind };
l.push(x);
}
lines.push({ name: x.name, before: x.qty, after: r.qty });
x.qty = r.qty;
x.branch = branch;
x.at = at;
x.by = by;
});
return l;
})];
case 1:
list = _a.sent();
rec = { at: at, by: by, branch: branch, lines: lines, skipped: skipped || 0 }, logErr = '';
p = Q.then(function () {
return __awaiter(this, void 0, void 0, function () { var c; return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, loadCounts()];
case 1:
c = _a.sent();
c.push(rec);
return [4, api()('POST', '/rest/v1/gmt_settings?on_conflict=key', { key: LOG, value: JSON.stringify(c.slice(-300)) }, { Prefer: 'resolution=merge-duplicates,return=minimal' })];
case 2:
_a.sent();
return [2];
}
}); });
});
Q = p.catch(function () { });
_a.label = 2;
case 2:
_a.trys.push([2, 4, , 5]);
return [4, p];
case 3:
_a.sent();
return [3, 5];
case 4:
e_1 = _a.sent();
logErr = (global.GMTApiErr ? GMTApiErr.say(e_1) : (e_1 && e_1.message)) || 'خطأ';
return [3, 5];
case 5:
try {
if (global.GMTAudit && GMTAudit.log)
GMTAudit.log({ action: 'spare_box_count', entity: 'gmt_settings', entityId: LOG, entityName: 'عدّ أغراض المحل ' + brName(branch), reason: lines.length + ' نوع' });
}
catch (_) { }
ids = list.filter(function (x) { return x.at === at; }).map(function (x) { return x.id; });
undo = function () {
return __awaiter(this, void 0, void 0, function () {
var l2, p2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, mutate(function (l) {
if (ids.some(function (id) { return !l.some(function (x) { return x.id === id && x.at === at; }); }))
throw new Error('العدد تغيّر بعد هالعدّ — ما غيّرت شي');
return l.map(function (x) { return ids.indexOf(x.id) < 0 ? x : pre[x.id] || null; }).filter(Boolean);
})];
case 1:
l2 = _a.sent();
p2 = Q.then(function () {
return __awaiter(this, void 0, void 0, function () { var c; return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, loadCounts()];
case 1:
c = (_a.sent()).filter(function (x) { return !(x && x.at === at && x.branch === branch); });
return [4, api()('POST', '/rest/v1/gmt_settings?on_conflict=key', { key: LOG, value: JSON.stringify(c) }, { Prefer: 'resolution=merge-duplicates,return=minimal' })];
case 2:
_a.sent();
return [2];
}
}); });
});
Q = p2.catch(function () { });
return [4, p2];
case 2:
_a.sent();
try {
if (global.GMTAudit && GMTAudit.log)
GMTAudit.log({ action: 'spare_box_count_undo', entity: 'gmt_settings', entityId: LOG, entityName: 'تراجع عن عدّ أغراض المحل ' + brName(branch), reason: ids.length + ' نوع' });
}
catch (_) { }
return [2, l2];
}
});
});
};
return [2, { list: list, rec: rec, logErr: logErr, undo: undo }];
}
});
});
}
var Q = Promise.resolve();
function mutate(fn) { var p = Q.then(function () {
return __awaiter(this, void 0, void 0, function () { var l; return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, load()];
case 1:
l = _a.sent();
l = fn(l) || l;
return [4, save(l)];
case 2:
_a.sent();
return [2, l];
}
}); });
}); Q = p.catch(function () { }); return p; }
var STOP = { 'كرتونه': 1, 'كراتين': 1, 'علبه': 1, 'فارغه': 1, 'فاضيه': 1, 'شحن': 1, 'dji': 1, 'canon': 1, 'كانون': 1, 'ال': 1, 'تبع': 1 };
function toks(n) {
return String(n || '').toLowerCase().replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
.replace(/(^|[^\u0600-\u06ff])(?:ال)?(?:يو|او|يا|ا)?ل[او]?نزي(?=$|[^\u0600-\u06ff])/g, '$1ulanzi').replace(/نيو/g, 'neo').replace(/ميني/g, 'mini').replace(/اير/g, 'air').replace(/بوكيت|بوكت/g, 'pocket').replace(/([a-z])\s*(\d)/g, '$1 $2').replace(/(\d)\s*([a-z])/g, '$1 $2').split(/[^a-z0-9\u0600-\u06ff]+/).filter(function (t) { return t && !STOP[t]; });
}
function alike(a, b) { a = toks(a); b = toks(b); if (!a.length || !b.length)
return false; var s = a.length <= b.length ? a : b, l = s === a ? b : a; return s.every(function (t) { return l.indexOf(t) >= 0; }); }
function linesOf(inv) {
var it = inv && inv.items_snapshot;
if (typeof it === 'string') {
try {
it = JSON.parse(it);
}
catch (_) {
it = [];
}
}
var o = {};
(Array.isArray(it) ? it : []).forEach(function (x) {
var n = String((x && x.name) || '').trim().slice(0, 80), q = Math.floor(Number(x && x.qty)), asset = x && (x.asset === true || x.asset === 'true');
if (!n || !(q > 0) || /استخدام شخصي/.test(x.notes || '') || !(asset || (!x.id && BOX_RE.test(n))))
return;
o[n] = (o[n] || 0) + q;
});
return Object.keys(o).map(function (n) { return { name: n, qty: o[n] }; });
}
function had(l, inv, n) { return l.some(function (x) { return x.name === n && (x.src + ' ' + x.note).split(/[\s,،]+/).indexOf(String(inv.inv_number)) >= 0; }); }
function arrive(inv, branch) {
return __awaiter(this, void 0, void 0, function () {
var L, cur, road, onRoad, todo, all, A, near, msg, _a, n, at;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (!inv || !inv.inv_number)
return [2, null];
L = linesOf(inv);
if (!L.length)
return [2, null];
return [4, load()];
case 1:
cur = _b.sent();
road = cur.filter(function (b) { return b.branch === ROAD && String(b.src || '').split(/[\s,،]+/).indexOf(String(inv.inv_number)) >= 0; });
onRoad = function (n) { return road.some(function (b) { return b.name === n || alike(b.name, n); }); };
todo = L.filter(function (x) { return !had(cur, inv, x.name) && !onRoad(x.name); }), all = todo.concat(road.map(function (b) { return { name: b.name, qty: b.qty }; }));
if (!all.length)
return [2, null];
A = global.GMTAsk, near = cur.filter(function (b) { return b.qty > 0 && road.indexOf(b) < 0 && todo.some(function (x) { return alike(x.name, b.name); }); });
msg = 'بهالفاتورة كمان أغراض للمحل (مو للبيع):\n• ' + all.map(function (x) { return x.name + ' ×' + x.qty; }).join('\n• ') + (near.length ? '\n\n⚠️ مسجّل من قبل شي بيشبهها:\n• ' + near.map(function (b) { return b.name + ' ×' + b.qty + ' — ' + brName(b.branch); }).join('\n• ') : '') + '\n\nوصلت كلّها؟ بضيفها لأغراض المحل بـ' + brName(branch) + '.';
_a = !A || !A.confirm;
if (_a) return [3, 3];
return [4, A.confirm(msg, { title: 'أغراض المحل' })];
case 2:
_a = !(_b.sent());
_b.label = 3;
case 3:
if (_a)
return [2, { added: 0, asked: true }];
n = 0, at = new Date().toISOString();
return [4, mutate(function (l) {
n = 0;
road.forEach(function (x) {
var e = l.filter(function (y) { return y.id === x.id && y.branch === ROAD; })[0];
if (!e)
return;
n += e.qty;
e.at = at;
e.by = who();
var t = l.filter(function (y) { return y !== e && y.name === e.name && y.branch === branch; })[0];
if (t) {
t.qty += e.qty;
t.src = (t.src ? t.src + ' ' : '') + inv.inv_number;
t.at = at;
t.by = who();
l.splice(l.indexOf(e), 1);
}
else
e.branch = branch;
});
todo.forEach(function (x) {
if (had(l, inv, x.name))
return;
var e = l.filter(function (y) { return y.name === x.name && y.branch === branch; })[0];
if (e) {
e.qty += x.qty;
e.src = (e.src ? e.src + ' ' : '') + inv.inv_number;
e.at = at;
e.by = who();
}
else
l.push({ id: 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: x.name, qty: x.qty, branch: branch, place: '', note: '', src: String(inv.inv_number), at: at, by: who() });
n += x.qty;
});
return l;
})];
case 4:
_b.sent();
try {
if (global.GMTAudit && GMTAudit.log)
GMTAudit.log({ action: 'spare_box_arrive', entity: 'gmt_settings', entityId: KEY, entityName: 'كراتين من ' + inv.inv_number, reason: all.map(function (x) { return x.name + ' ×' + x.qty; }).join(' · ').slice(0, 500) });
}
catch (_) { }
toast('📦 انضافت ' + n + ' قطعة لأغراض المحل بـ' + brName(branch), 'ok');
return [2, { added: n }];
}
});
});
}
function fromInvoices() {
return __awaiter(this, void 0, void 0, function () {
var s, out, r, _1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
s = api();
if (!s)
return [2, []];
out = {};
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, s('GET', '/rest/v1/import_log?select=inv_number,status,items_snapshot&order=id.desc&limit=200')];
case 2:
r = _a.sent();
(Array.isArray(r) ? r : []).forEach(function (inv) {
var it = inv.items_snapshot;
if (typeof it === 'string') {
try {
it = JSON.parse(it);
}
catch (_) {
it = [];
}
}
(Array.isArray(it) ? it : []).forEach(function (x) {
var n = String((x && x.name) || '');
if (!BOX_RE.test(n))
return;
var q = Number(x.qty);
if (!(q > 0))
return;
out[n] = out[n] || { name: n, qty: 0, note: 'من فاتورة ' + (inv.inv_number || ''), src: String(inv.inv_number || ''), branch: inv.status === 'transit' ? ROAD : '' };
out[n].qty += q;
});
});
return [3, 4];
case 3:
_1 = _a.sent();
return [3, 4];
case 4: return [2, Object.keys(out).map(function (k) { return out[k]; })];
}
});
});
}
function row(b) {
return '<div data-sb-row="' + eh(b.id) + '" style="display:grid;grid-template-columns:1fr auto;gap:6px;border:1.5px solid #e2e8f0;border-radius:14px;padding:10px;margin-bottom:8px;background:#fff">' +
'<div style="min-width:0"><div style="font-size:13px;font-weight:900;color:#0f172a">' + eh(b.name) + '</div>' +
'<div style="font-size:11.5px;font-weight:700;color:#475569;margin-top:2px">📍 ' + (b.place ? eh(b.place) : '<span style="color:#b45309">لم يُحدَّد المكان</span>') + (b.note ? ' · ' + eh(b.note) : '') + '</div>' +
'<select data-sb-br="' + eh(b.id) + '" aria-label="فرع ' + eh(b.name) + '" style="margin-top:6px;max-width:100%;height:32px;border-radius:10px;border:1.5px solid ' + (b.branch ? '#cbd5e1' : '#f59e0b') + ';background:#fff;font:inherit;font-size:12px;font-weight:800;padding:0 6px">' + brOpts(b.branch, 'حدّد الفرع…', true) + '</select> <select data-sb-kd="' + eh(b.id) + '" aria-label="نوع ' + eh(b.name) + '" style="margin-top:6px;max-width:100%;height:32px;border-radius:10px;border:1.5px solid #cbd5e1;background:#fff;font:inherit;font-size:12px;font-weight:800;padding:0 6px">' + kindOpts(kindOf(b)) + '</select></div>' +
'<div style="display:flex;align-items:center;gap:4px"><button data-sb-dec="' + eh(b.id) + '" style="width:30px;height:30px;border-radius:10px;border:1.5px solid #cbd5e1;font-weight:900;background:#fff" aria-label="نقّص">−</button>' +
'<button data-sb-qty="' + eh(b.id) + '" title="اكتب العدد" style="min-width:34px;height:30px;padding:0 6px;border-radius:10px;border:1.5px dashed #fca5a5;background:#fff;text-align:center;font-size:16px;font-weight:900;color:#D5001C">' + b.qty + '</button>' +
'<button data-sb-inc="' + eh(b.id) + '" style="width:30px;height:30px;border-radius:10px;border:1.5px solid #cbd5e1;font-weight:900;background:#fff" aria-label="زِد">+</button>' +
'<button data-sb-edit="' + eh(b.id) + '" style="height:30px;padding:0 8px;border-radius:10px;border:1.5px solid #cbd5e1;font-size:11px;font-weight:800;background:#fff">✏️</button>' +
'<button data-sb-del="' + eh(b.id) + '" style="height:30px;padding:0 8px;border-radius:10px;border:1.5px solid #fecaca;font-size:11px;font-weight:800;background:#fff;color:#b91c1c">🗑️</button></div></div>';
}
function open(opt) {
return __awaiter(this, void 0, void 0, function () {
function done() { w.remove(); if (typeof opt.onClose === 'function')
try {
opt.onClose();
}
catch (_) { } }
function dirty() { return view === 'count' && (Object.keys(cin).some(function (k) { return String(cin[k]).trim() !== ''; }) || extra.some(function (x) { return x.name || x.qty; })); }
function leave(fn) {
return __awaiter(this, void 0, void 0, function () { var _a; return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (saving)
return [2];
_a = dirty();
if (!_a) return [3, 2];
return [4, conf('في عدّ كتبته وما انحفظ. تطلع بلا حفظ؟')];
case 1:
_a = !(_b.sent());
_b.label = 2;
case 2:
if (_a)
return [2];
cin = {};
extra = [];
fn();
return [2];
}
}); });
}
function here() { return list.filter(function (b) { return b.branch === cb; }); }
function countHtml() {
var rows = here(), names = {}, lost = cb ? list.filter(function (b) { return !b.branch && b.qty > 0; }) : [], away = cb ? list.filter(function (b) { return b.branch && b.branch !== cb && b.qty > 0; }) : [];
list.forEach(function (b) { names[b.name] = 1; });
var inp = 'width:72px;height:40px;border-radius:10px;border:1.5px solid #cbd5e1;background:#fff;text-align:center;font:inherit;font-size:16px;font-weight:900';
return GRID + '<div role="dialog" aria-label="عدّ أغراض المحل" style="background:#fff;border-radius:20px;width:100%;max-width:1080px;max-height:90vh;display:flex;flex-direction:column;overflow:hidden">' +
'<div style="padding:14px 16px;border-bottom:1px solid #f1f5f9;display:flex;gap:8px;justify-content:space-between;align-items:center"><div style="font-size:14px;font-weight:900">عدّ أغراض المحل (مو للبيع)</div>' + (staff ? '<button data-sb-quit aria-label="سكّر" style="border:0;height:34px;padding:0 12px;border-radius:10px;background:#f1f5f9;font-size:12px;font-weight:900">✕</button>' : '<button data-sb-list style="border:0;height:34px;padding:0 12px;border-radius:10px;background:#f1f5f9;font-size:12px;font-weight:900">→ القائمة</button>') + '</div>' +
'<div style="padding:12px;overflow:auto;flex:1;background:#f8fafc"><select data-sb-cb aria-label="الفرع" style="width:100%;height:42px;border-radius:12px;border:1.5px solid #0f172a;background:#fff;font:inherit;font-weight:900;padding:0 10px">' + brOpts(cb, '— أيّ فرع عم تعدّ؟ —') + '</select>' +
(!cb ? '' : '<p style="font-size:12px;font-weight:700;color:#475569;margin:10px 2px">اكتب العدد اللي شفته بعينك. اللي بتتركه فاضي ما بيتغيّر.</p>' +
byKind(rows, function (b) { return '<label data-sb-crow style="display:flex;align-items:center;gap:8px;border:1.5px solid #e2e8f0;border-radius:14px;padding:8px 10px;margin-bottom:8px;background:#fff"><span style="flex:1;min-width:0;overflow-wrap:anywhere;font-size:13px;font-weight:900">' + eh(b.name) + '<small style="display:block;color:#64748b;font-weight:700">المسجّل: ' + b.qty + '</small></span><input data-sb-c="' + eh(b.id) + '" inputmode="numeric" autocomplete="off" aria-label="عدد ' + eh(b.name) + '" value="' + eh(cin[b.id] || '') + '" style="' + inp + '"></label>'; }) +
extra.map(function (x, i) { return '<div data-sb-xrow style="display:flex;align-items:center;gap:8px;border:1.5px dashed #94a3b8;border-radius:14px;padding:8px 10px;margin-bottom:8px;background:#fff"><input data-sb-xn="' + i + '" list="sb-names" placeholder="اسم الغرض" aria-label="اسم الغرض" value="' + eh(x.name) + '" style="flex:1;min-width:0;height:40px;border-radius:10px;border:1.5px solid #cbd5e1;background:#fff;font:inherit;font-size:13px;font-weight:800;padding:0 8px"><input data-sb-xq="' + i + '" inputmode="numeric" autocomplete="off" placeholder="العدد" aria-label="العدد" value="' + eh(x.qty) + '" style="' + inp + '"></div>'; }).join('') +
'<datalist id="sb-names">' + Object.keys(names).map(function (k) { return '<option value="' + eh(k) + '">'; }).join('') + '</datalist>' +
(function () { var u = USUAL.filter(function (x) { return !rows.concat(extra).some(function (b) { return String(b.name || '').indexOf(x[0]) >= 0; }); }); return u.length ? '<div style="font-size:12px;font-weight:800;color:#334155;margin:10px 2px 6px">عندكم من هدول؟ اضغط واكتب العدد:</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">' + u.map(function (x) { return '<button data-sb-us="' + eh(x[0]) + '" style="min-height:40px;padding:0 12px;border-radius:99px;border:1.5px solid #cbd5e1;background:#fff;font-size:12.5px;font-weight:800">' + eh(x[0]) + '</button>'; }).join('') + '</div>' : ''; })() +
'<button data-sb-xadd style="width:100%;height:42px;border-radius:12px;border:1.5px dashed #0f172a;background:#fff;font-size:12.5px;font-weight:900">➕ غرض مو بالقائمة</button>' +
(away.length ? '<div data-sb-away style="font-size:12px;font-weight:700;color:#334155;margin:10px 2px;line-height:1.9;background:#eff6ff;border-radius:12px;padding:8px 10px"><b>📍 مسجّلة بأماكن تانية، لا تضيفها مرّة تانية:</b>' + away.map(function (b) { return '<div>' + eh(b.name) + ' ×' + b.qty + ' — <b>' + eh(brName(b.branch)) + '</b>' + (b.place ? ' (' + eh(b.place) + ')' : '') + '</div>'; }).join('') + '</div>' : '') +
(lost.length ? '<p data-sb-lost style="font-size:12px;font-weight:800;color:#b45309;margin:10px 2px;line-height:1.7">⚠️ في أغراض مسجّلة بلا فرع: ' + lost.map(function (b) { return eh(b.name) + ' ×' + b.qty; }).join(' · ') + (staff ? '. إذا هي عندك لا تضيفها من جديد: خبّر الإدارة لتكتبها على فرعك.</p>' : '. إذا هي بهالفرع، حدّد فرعها من القائمة أوّلاً حتى ما تنحسب مرّتين.</p>') : '')) + '</div>' +
'<div style="padding:10px 12px;border-top:1px solid #f1f5f9"><button data-sb-csave' + (cb ? '' : ' disabled') + ' style="border:0;width:100%;background:#D5001C;color:#fff;border-radius:12px;padding:12px;font-size:13px;font-weight:900' + (cb ? '' : ';opacity:.45') + '">✅ احفظ عدّ ' + (cb ? eh(brName(cb)) : 'الفرع') + '</button></div></div>';
}
function doCount() {
return __awaiter(this, void 0, void 0, function () {
var rows, bad, seen, skipped, moves, i, cand, AA, ans, diff, U, y, _a, R, e_3;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (saving)
return [2];
rows = [], bad = '', seen = {};
here().forEach(function (b) { var v = String(cin[b.id] || '').trim(); if (!v)
return; var q = qtyOf(v); if (q == null)
bad = b.name;
else {
rows.push({ id: b.id, name: b.name, qty: q, before: b.qty });
seen[b.name] = 1;
} });
skipped = here().length - rows.length;
extra.forEach(function (x) {
var nm = String(x.name || '').replace(/\s+/g, ' ').trim().slice(0, 80), v = String(x.qty || '').trim();
if (!nm && !v)
return;
var q = qtyOf(v);
if (!nm || q == null) {
bad = bad || nm || 'السطر الجديد';
return;
}
var ex = here().filter(function (b) { return b.name === nm; })[0];
if (seen[nm]) {
bad = bad || nm + ' (مكرّرة)';
return;
}
seen[nm] = 1;
if (ex)
skipped--;
rows.push({ id: ex && ex.id, name: nm, qty: q, before: ex ? ex.qty : 0, kind: kindOf(ex || { name: nm, kind: x.kind }) });
});
if (bad) {
toast('راجع «' + bad + '» — لازم اسم وعدد صحيح', 'err');
return [2];
}
if (!rows.length) {
toast('ما كتبت ولا عدد', 'err');
return [2];
}
moves = [];
i = 0;
_b.label = 1;
case 1:
if (!(i < rows.length)) return [3, 4];
if (rows[i].id || !(rows[i].qty > 0))
return [3, 3];
cand = list.filter(function (b) { return b.branch !== cb && b.qty > 0 && alike(b.name, rows[i].name); });
if (!cand.length)
return [3, 3];
AA = A();
if (!AA || !AA.choose)
return [3, 3];
return [4, AA.choose('«' + rows[i].name + '» ×' + rows[i].qty + ' بتشبه غرض مسجّل من قبل. شو الوضع؟', { title: 'لا تنحسب مرّتين', cancelText: 'رجوع أراجعها', choices: cand.slice(0, 5).map(function (b) { return { k: b.id, t: 'هي نفسها «' + b.name + '» ×' + b.qty + ' من ' + brName(b.branch), pri: 1 }; }).concat([{ k: 'new', t: 'لا، غيرها' }]) })];
case 2:
ans = _b.sent();
if (!ans)
return [2];
if (ans !== 'new')
moves.push({ id: ans, qty: rows[i].qty });
_b.label = 3;
case 3:
i++;
return [3, 1];
case 4:
diff = rows.filter(function (r) { return r.qty !== r.before; });
U = opt.staff ? null : undoU();
if (!U) return [3, 5];
_a = true;
return [3, 7];
case 5: return [4, conf('عدّ أغراض ' + brName(cb) + ': ' + rows.length + ' نوع' + (diff.length ? '\n• ' + diff.map(function (r) { return r.name + ': ' + r.before + ' ⇐ ' + r.qty; }).join('\n• ') : ' — كلّه مطابق') + (skipped ? '\n\n' + skipped + ' نوع ما انعدّ وبيضلّ متل ما هو.' : '') + '\n\nأحفظ؟')];
case 6:
_a = _b.sent();
_b.label = 7;
case 7:
y = _a;
if (!y)
return [2];
saving = true;
_b.label = 8;
case 8:
_b.trys.push([8, 10, , 11]);
return [4, saveCount(cb, rows.map(function (r) { return { id: r.id, name: r.name, qty: r.qty, kind: r.kind }; }), skipped, moves)];
case 9:
R = _b.sent();
list = R.list;
cin = {};
extra = [];
if (R.logErr)
toast('العدد انحفظ، بس سجلّ العدّ لأ: ' + R.logErr, 'err');
else if (!U)
toast('انحفظ عدّ أغراض ' + brName(cb), 'ok');
if (U)
U.offer('spare-boxes', { label: 'انحفظ عدّ أغراض ' + brName(cb) + ': ' + rows.length + ' نوع' + (diff.length ? ' · تغيّر ' + diff.length : ' — كلّه مطابق') + (skipped ? ' · ' + skipped + ' ما انعدّ' : ''), undo: function () {
return __awaiter(this, void 0, void 0, function () { return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, R.undo()];
case 1:
list = _a.sent();
if (doc.body.contains(w))
paint();
else if (typeof opt.onClose === 'function')
try {
opt.onClose();
}
catch (_) { }
return [2];
}
}); });
} });
saving = false;
if (opt.count) {
done();
return [2];
}
view = 'list';
return [3, 11];
case 10:
e_3 = _b.sent();
toast('ما انحفظ العدّ: ' + (global.GMTApiErr ? GMTApiErr.say(e_3) : (e_3 && e_3.message || e_3)) + ' — اللي كتبته لسّا موجود', 'err');
return [3, 11];
case 11:
saving = false;
paint();
return [2];
}
});
});
}
function paint() {
if (view === 'count') {
w.innerHTML = countHtml();
doc.body.contains(w) || doc.body.appendChild(w);
return;
}
var tot = list.reduce(function (a, b) { return a + b.qty; }, 0), noPlace = list.filter(function (b) { return !b.place; }).length;
w.innerHTML = GRID + '<div role="dialog" aria-label="أغراض المحل" style="background:#fff;border-radius:20px;width:100%;max-width:1080px;max-height:90vh;display:flex;flex-direction:column;overflow:hidden">' +
'<div style="padding:14px 16px;border-bottom:1px solid #f1f5f9;display:flex;justify-content:space-between;align-items:center"><div><div style="font-size:14px;font-weight:900">أغراض المحل (مو للبيع)</div><div style="font-size:10.5px;color:#64748b;font-weight:700;margin-top:2px">للأدمن فقط · ' + list.length + ' نوع · ' + tot + ' قطعة' + (noPlace ? ' · ⚠️ ' + noPlace + ' بلا مكان' : '') + '</div></div><button data-sb-close style="width:32px;height:32px;border-radius:10px;background:#f1f5f9;font-weight:900">✕</button></div>' +
'<div style="padding:12px;overflow:auto;flex:1;background:#f8fafc">' + '<button data-sb-count style="border:0;width:100%;margin-bottom:10px;background:#0f172a;color:#fff;border-radius:12px;padding:12px;font-size:13px;font-weight:900">عدّ أغراض فرع</button>' + (function () {
var by = {};
list.forEach(function (b) { by[b.branch] = (by[b.branch] || 0) + b.qty; });
var ks = Object.keys(by).sort(function (a, b) { return by[b] - by[a]; });
if (fb != null && by[fb] == null)
fb = null;
if (!list.length)
return '';
var ch = function (k, t, on) { return '<button data-sb-f="' + eh(k) + '" aria-pressed="' + on + '" style="min-height:40px;padding:0 12px;border-radius:99px;border:1.5px solid ' + (on ? '#0f172a;background:#0f172a;color:#fff' : '#cbd5e1;background:#fff;color:#0f172a') + ';font-size:12.5px;font-weight:800">' + t + '</button>'; };
return '<div data-sb-dist style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:4px">' + ch('*', 'الكلّ ' + tot, fb == null) + ks.map(function (k) { return ch(k, eh(brName(k)) + ' ' + by[k], fb === k); }).join('') + '</div>';
})() +
(list.length ? byKind(fb == null ? list : list.filter(function (b) { return b.branch === fb; }), row) : '<p data-sb-empty style="text-align:center;color:#64748b;font-size:12px;font-weight:700;padding:18px">ما في أغراض مسجَّلة. أضف، أو استورد الكراتين من فواتير الشراء</p>') + '</div>' +
'<div style="padding:10px 12px;border-top:1px solid #f1f5f9;display:grid;grid-template-columns:1fr 1fr;gap:8px"><button data-sb-add style="border:0;background:#D5001C;color:#fff;border-radius:12px;padding:11px;font-size:12.5px;font-weight:900">➕ إضافة غرض</button><button data-sb-imp style="border:0;background:#f1f5f9;border-radius:12px;padding:11px;font-size:12.5px;font-weight:900">كراتين من الفواتير</button></div></div>';
doc.body.contains(w) || doc.body.appendChild(w);
}
function undoU() { return global.GMTUndoCore && GMTUndoCore.offer ? GMTUndoCore : null; }
function commit(fn, msg) {
return __awaiter(this, void 0, void 0, function () { var good, e_4; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
good = false;
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, mutate(fn)];
case 2:
list = _a.sent();
good = true;
if (msg)
toast(msg, 'ok');
return [3, 4];
case 3:
e_4 = _a.sent();
toast('ما انحفظ: ' + (e_4 && e_4.message || e_4), 'err');
return [3, 4];
case 4:
paint();
return [2, good];
}
}); });
}
function on(id, f) { return function (l) { var x = l.filter(function (y) { return y.id === id; })[0]; if (!x)
throw new Error('هالغرض انحذف من جهاز تاني'); f(x); x.at = new Date().toISOString(); x.by = who(); }; }
function qtyOf(v) { v = String(v).replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).trim(); return /^\d{1,6}$/.test(v) ? Number(v) : null; }
function A() { try {
return typeof GMTAsk !== 'undefined' ? GMTAsk : global.GMTAsk;
}
catch (_) {
return global.GMTAsk;
} }
function ask(label, def) { var a = A(); return a && a.prompt ? a.prompt(label, def || '') : Promise.resolve(global.prompt(label, def || '')); }
function conf(msg) { var a = A(); return a && a.confirm ? a.confirm(msg) : Promise.resolve(true); }
function ev(e) {
var t = e.target.closest('button');
if (!t)
return;
var id = ['sbInc', 'sbDec', 'sbEdit', 'sbDel', 'sbQty'].map(function (k) { return t.dataset[k]; }).filter(Boolean)[0];
var b = list.filter(function (x) { return x.id === id; })[0];
if (t.hasAttribute('data-sb-close')) {
done();
return;
}
if (t.dataset.sbF != null) {
fb = t.dataset.sbF === '*' ? null : t.dataset.sbF;
paint();
return;
}
if (t.hasAttribute('data-sb-count')) {
view = 'count';
paint();
return;
}
if (t.hasAttribute('data-sb-quit')) {
leave(done);
return;
}
if (t.hasAttribute('data-sb-list')) {
leave(function () { view = 'list'; paint(); });
return;
}
if (t.hasAttribute('data-sb-xadd')) {
extra.push({ name: '', qty: '' });
paint();
var nx = w.querySelector('[data-sb-xn="' + (extra.length - 1) + '"]');
if (nx)
nx.focus();
return;
}
if (t.dataset.sbUs) {
var us = USUAL.filter(function (x) { return x[0] === t.dataset.sbUs; })[0];
extra.push({ name: us[0], qty: '', kind: us[1] });
paint();
var qx = w.querySelector('[data-sb-xq="' + (extra.length - 1) + '"]');
if (qx)
qx.focus();
return;
}
if (t.hasAttribute('data-sb-csave')) {
doCount();
return;
}
if (t.hasAttribute('data-sb-inc') && b) {
commit(on(id, function (x) { x.qty++; }));
return;
}
if (t.hasAttribute('data-sb-dec') && b) {
commit(on(id, function (x) { x.qty = Math.max(0, x.qty - 1); }));
return;
}
if (t.hasAttribute('data-sb-qty') && b) {
(function () {
return __awaiter(this, void 0, void 0, function () { var a, q; return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, ask('العدد الموجود من «' + b.name + '»:', String(b.qty))];
case 1:
a = _a.sent();
if (a == null)
return [2];
q = qtyOf(a);
if (q == null) {
toast('اكتب العدد رقماً صحيحاً', 'err');
return [2];
}
commit(on(t.dataset.sbQty, function (x) { x.qty = q; }), 'العدد صار ' + q);
return [2];
}
}); });
})();
return;
}
if (t.hasAttribute('data-sb-del') && b) {
var UD = opt.staff ? null : undoU();
if (UD) {
(function () {
return __awaiter(this, void 0, void 0, function () { var gone, gi; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
gone = null, gi = 0;
return [4, commit(function (l) { gi = l.findIndex(function (x) { return x.id === id; }); if (gi < 0)
throw new Error('هالغرض انحذف من جهاز تاني'); gone = l[gi]; return l.filter(function (x) { return x.id !== id; }); })];
case 1:
if (_a.sent())
UD.offer('spare-boxes', { label: 'انحذفت «' + b.name + '» ×' + b.qty, undo: function () {
return __awaiter(this, void 0, void 0, function () { return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, mutate(function (l) { if (!l.some(function (x) { return x.id === id; }))
l.splice(gi, 0, gone); })];
case 1:
list = _a.sent();
if (doc.body.contains(w))
paint();
return [2];
}
}); });
} });
return [2];
}
}); });
})();
return;
}
conf('تحذف «' + b.name + '» ×' + b.qty + ' من المخزون الاحتياطي؟').then(function (y) { if (y)
commit(function (l) { return l.filter(function (x) { return x.id !== id; }); }, 'انحذف'); });
return;
}
if (t.hasAttribute('data-sb-edit') && b) {
(function () {
return __awaiter(this, void 0, void 0, function () { var p, n; return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, ask('مكان تخزينها (مستودع/رفّ):', b.place)];
case 1:
p = _a.sent();
if (p == null)
return [2];
return [4, ask('ملاحظة (اختياري):', b.note)];
case 2:
n = _a.sent();
commit(on(id, function (x) { x.place = String(p).trim(); if (n != null)
x.note = String(n).trim(); }), 'تحدّث');
return [2];
}
}); });
})();
return;
}
if (t.hasAttribute('data-sb-add')) {
(function () {
return __awaiter(this, void 0, void 0, function () {
var n, a, q, p;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, ask('اسم الغرض (مثلاً: كنزة · علم شراعي · كرتونة Canon 700D):', '')];
case 1:
n = _a.sent();
if (!n || !String(n).trim())
return [2];
n = String(n).trim();
return [4, ask('العدد:', '1')];
case 2:
a = _a.sent();
if (a == null)
return [2];
q = qtyOf(a);
if (q == null) {
toast('اكتب العدد رقماً صحيحاً', 'err');
return [2];
}
return [4, ask('مكان تخزينها (مستودع/رفّ):', '')];
case 3:
p = _a.sent();
commit(function (l) { if (l.some(function (x) { return x.name === n && !x.branch; }))
throw new Error('«' + n + '» مسجّلة من قبل بلا فرع — عدّل عددها أو حدّد فرعها'); l.push({ id: 'b' + Date.now().toString(36), name: n, qty: q, place: String(p || '').trim(), note: '', at: new Date().toISOString(), by: who() }); }, 'انضافت');
return [2];
}
});
});
})();
return;
}
if (t.hasAttribute('data-sb-imp')) {
(function () {
return __awaiter(this, void 0, void 0, function () {
var sug, U, ids, y, _a, at, good;
return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, fromInvoices()];
case 1:
sug = (_b.sent()).filter(function (s) { return !list.some(function (x) { return x.name === s.name; }); });
if (!sug.length) {
toast('ما في كراتين جديدة بالفواتير', 'ok');
return [2];
}
U = undoU(), ids = [];
if (!U) return [3, 2];
_a = true;
return [3, 4];
case 2: return [4, conf('بنضيف ' + sug.length + ' نوع من الفواتير:\n• ' + sug.map(function (s) { return s.name + ' ×' + s.qty; }).join('\n• ') + '\n\n(بتحدّد المكان بعدين)')];
case 3:
_a = _b.sent();
_b.label = 4;
case 4:
y = _a;
if (!y)
return [2];
at = new Date().toISOString();
return [4, commit(function (l) { ids = []; sug.forEach(function (s) { if (!l.some(function (x) { return x.name === s.name; })) {
var nid = 'b' + Math.random().toString(36).slice(2, 8);
ids.push(nid);
l.push({ id: nid, name: s.name, qty: s.qty, branch: s.branch, src: s.src, place: '', note: s.note, at: at, by: who() });
} }); }, U ? '' : 'انضافت ' + sug.length)];
case 5:
good = _b.sent();
if (U && good && ids.length)
U.offer('spare-boxes', { label: 'انضاف ' + ids.length + ' نوع كراتين من الفواتير (حدّد مكانها)', undo: function () {
return __awaiter(this, void 0, void 0, function () {
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, mutate(function (l) { if (ids.some(function (id) { return !l.some(function (x) { return x.id === id && x.at === at; }); }))
throw new Error('تعدّلت بالأثناء — احذفها من القائمة'); return l.filter(function (x) { return ids.indexOf(x.id) < 0; }); })];
case 1:
list = _a.sent();
if (doc.body.contains(w))
paint();
return [2];
}
});
});
} });
return [2];
}
});
});
})();
}
}
var staff, old, list, e_2, w, view, cb, cin, extra, saving, fb;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
opt = opt || {};
staff = !isAdmin();
if (staff && !(opt.staff && opt.count)) {
toast('للأدمن بس', 'err');
return [2];
}
old = doc.getElementById('gmt-spare-boxes');
if (old)
old.remove();
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, load()];
case 2:
list = _a.sent();
return [3, 4];
case 3:
e_2 = _a.sent();
toast('ما قدرت أقرا أغراض المحل — تأكّد من النت وجرّب مرّة تانية', 'err');
return [2];
case 4:
w = doc.createElement('div');
w.id = 'gmt-spare-boxes';
w.setAttribute('data-gmt-modal', '');
w.style.cssText = "position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483100;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center;padding:12px";
view = opt.count ? 'count' : 'list', cb = typeof opt.count === 'string' ? opt.count : '', cin = {}, extra = [], saving = false, fb = null;
w._gmtClose = function () { leave(done); };
w.onclick = function (e) { if (e.target === w)
leave(done); };
w.addEventListener('input', function (e) { var t = e.target; if (t.dataset.sbC)
cin[t.dataset.sbC] = t.value;
else if (t.dataset.sbXn != null)
extra[t.dataset.sbXn].name = t.value;
else if (t.dataset.sbXq != null)
extra[t.dataset.sbXq].qty = t.value; });
w.addEventListener('change', function (e) {
var t = e.target;
if (t.hasAttribute('data-sb-cb')) {
var nb = t.value;
if (!dirty()) {
cb = nb;
paint();
return;
}
conf('في عدّ كتبته وما انحفظ. تغيّر الفرع بلا حفظ؟').then(function (y) { if (y) {
cin = {};
extra = [];
cb = nb;
} paint(); });
return;
}
if (t.dataset.sbKd) {
var kv = t.value;
commit(on(t.dataset.sbKd, function (x) { x.kind = kv; }), 'صار مع ' + kindName(kv));
return;
}
if (t.dataset.sbBr) {
var id = t.dataset.sbBr, br = t.value;
commit(function (l) {
var x = l.filter(function (y) { return y.id === id; })[0];
if (!x)
throw new Error('هالغرض انحذف من جهاز تاني');
var same = l.filter(function (y) { return y.id !== id && y.name === x.name && y.branch === br; })[0];
if (same) {
same.qty += x.qty;
same.at = new Date().toISOString();
same.by = who();
return l.filter(function (y) { return y.id !== id; });
}
x.branch = br;
x.at = new Date().toISOString();
x.by = who();
}, br ? 'صارت بـ' + brName(br) : 'بلا فرع');
}
});
w.addEventListener('click', ev);
paint();
return [2];
}
});
});
}
function table(list, counts, only) {
var keys = brs().map(function (b) { return b.key; }).concat([ROAD]);
list.forEach(function (b) { if (keys.indexOf(b.branch) < 0)
keys.push(b.branch); });
return keys.filter(function (k) { return !only || k === only; }).map(function (k) {
var it = list.filter(function (b) { return b.branch === k; }), c = counts.filter(function (x) { return x && x.branch === k; }).slice(-1)[0] || null;
return { key: k, name: brName(k), items: it, qty: it.reduce(function (s, b) { return s + b.qty; }, 0), last: c, diff: c ? (c.lines || []).filter(function (x) { return x.before !== x.after; }) : [] };
}).filter(function (r) { return r.key || r.items.length; });
}
function day(t) { var d = new Date(t); return isNaN(d) ? '—' : d.toLocaleDateString('en-GB'); }
function balanceRows(only) {
return __awaiter(this, void 0, void 0, function () {
var out, _a, _b;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
out = [['الفرع', 'النوع', 'الغرض', 'العدد', 'المكان', 'آخر عدّ', 'مين عدّ']];
_a = table;
return [4, load()];
case 1:
_b = [_c.sent()];
return [4, loadCounts()];
case 2:
_a.apply(void 0, _b.concat([_c.sent(), only])).forEach(function (r) { (r.items.length ? r.items : [{ name: '—', qty: 0, place: '' }]).forEach(function (b) { out.push([r.name, b.name === '—' ? '' : kindName(kindOf(b)), b.name, b.qty, b.place, r.last ? day(r.last.at) : 'ما انعدّت', r.last ? r.last.by : '']); }); });
return [2, out];
}
});
});
}
function mountBalance(el, o) {
return __awaiter(this, void 0, void 0, function () {
var T, _a, _b, e_5;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
o = o || {};
if (!isAdmin()) {
el.innerHTML = '<div class="em">أغراض المحل للأدمن بس.</div>';
return [2];
}
el.innerHTML = '<div class="em">⏳ جارٍ التحميل…</div>';
_c.label = 1;
case 1:
_c.trys.push([1, 4, , 5]);
_a = table;
return [4, load()];
case 2:
_b = [_c.sent()];
return [4, loadCounts()];
case 3:
T = _a.apply(void 0, _b.concat([_c.sent(), o.branch]));
return [3, 5];
case 4:
e_5 = _c.sent();
el.innerHTML = '<div class="em">⚠️ ما قدرت أقرا أغراض المحل: ' + eh(global.GMTApiErr ? GMTApiErr.say(e_5) : (e_5 && e_5.message || e_5)) + '<br><button type="button" data-sb-again>جرّب من جديد</button></div>';
el.querySelector('[data-sb-again]').onclick = function () { mountBalance(el, o); };
return [2];
case 5:
if (o.alive && !o.alive())
return [2];
el.innerHTML = '<div class="ex">أغراض كلّ فرع يلي مو للبيع: كراتين فارغة وصناديق عرض ولباس وأعلام وأجهزة. مو بضاعة: ما بتدخل بأرقام الموازنة ولا بقيمة المخزون.</div><div data-sb-bal>' + T.map(function (r) {
return '<div data-sb-bb="' + eh(r.key) + '" style="background:#fff;border:1.5px solid #e2e8f0;border-radius:14px;padding:10px 12px;margin-bottom:8px"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><b style="flex:1;min-width:120px;font-size:14px">' + eh(r.name) + ' — ' + r.qty + ' قطعة</b>' + (r.key ? '<button type="button" class="p" data-sb-go="' + eh(r.key) + '">عدّ</button>' : '<button type="button" data-sb-go="">حدّد فرعها</button>') + '</div>' +
(r.items.length ? '<div style="font-size:13px;font-weight:700;margin-top:5px;overflow-wrap:anywhere">' + r.items.map(function (b) { return eh(b.name) + ' ×' + b.qty; }).join(' · ') + '</div>' : '') +
(r.key ? '<div style="font-size:12px;font-weight:700;margin-top:4px;color:' + (r.last ? '#475569' : '#b45309') + '">' + (r.last ? 'آخر عدّ ' + day(r.last.at) + ' · ' + eh(r.last.by) + ' · ' + (r.diff.length ? 'فروقات: ' + r.diff.map(function (x) { return eh(x.name) + ' (' + x.before + ' ⇐ ' + x.after + ')'; }).join(' · ') : 'كلّه مطابق') + (r.last.skipped ? ' · ' + r.last.skipped + ' نوع ما انعدّ' : '') : 'ما انعدّت لسّا') + '</div>' : '') + '</div>';
}).join('') + '</div>';
el.querySelectorAll('[data-sb-go]').forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-sb-go'); open({ count: k || false, onClose: function () { if (el.isConnected && (!o.alive || o.alive()))
mountBalance(el, o); } }); }; });
return [2];
}
});
});
}
function reveal() { var n = 0, iv = setInterval(function () { var bs = doc.querySelectorAll('#btn-po-boxes,[data-boxes-btn]'); if (bs.length && isAdmin()) {
bs.forEach(function (b) { b.style.display = ''; });
clearInterval(iv);
} if (++n > 40)
clearInterval(iv); }, 500); }
if (doc.readyState === 'loading')
doc.addEventListener('DOMContentLoaded', reveal);
else
reveal();
global.GMTSpareBoxes = { kindOf: kindOf, KINDS: KINDS, arrive: arrive, _alike: alike, _lines: linesOf, open: open, load: load, save: save, fromInvoices: fromInvoices, loadCounts: loadCounts, mountBalance: mountBalance, balanceRows: balanceRows, _clean: clean };
})(window);
