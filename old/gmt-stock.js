(function (global) {
'use strict';
if (global.GMTStock)
return;
var usedFallback = false;
var rpcMissing = null;
function creds() {
if (global.GMTCreds)
return global.GMTCreds();
var g = global;
return {
url: g.SB || g.SUPABASE_URL || (g.GMT_DB && g.GMT_DB.MAIN && g.GMT_DB.MAIN.url) || '',
key: g.KEY || g.SUPABASE_ANON_KEY || (g.GMT_DB && g.GMT_DB.MAIN && g.GMT_DB.MAIN.key) || ''
};
}
function headers(extra) {
var c = creds();
return Object.assign({
apikey: c.key, Authorization: 'Bearer ' + c.key, 'Content-Type': 'application/json'
}, extra || {});
}
var MISSING_RE = /PGRST202|PGRST203|Could not find the function|could not choose the best candidate|does not exist|42883|42725/i;
var DUP_RE = /GMT_DUP_OP/;
function newOp() {
try {
if (global.crypto && crypto.randomUUID)
return 'm:' + crypto.randomUUID();
}
catch (_) { }
return 'm:' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 8);
}
function opHdr(op, extra) { return Object.assign({}, extra || {}, op ? { 'x-gmt-op': encodeURIComponent(op) } : {}); }
function rpc(name, body__p, op) {
return __awaiter(this, void 0, void 0, function () {
var body, c, r, e_1, body, t;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
body = body__p;
c = creds();
if (!c.url)
return [2, { ok: false, missing: false, error: 'لا مفاتيح قاعدة' }];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, fetch(c.url + '/rest/v1/rpc/' + name, {
method: 'POST', headers: headers(opHdr(op)), body: JSON.stringify(body)
})];
case 2:
r = _a.sent();
return [3, 4];
case 3:
e_1 = _a.sent();
return [2, { ok: false, missing: false, uncertain: true, error: (e_1 && e_1.message) || 'تعذّر الاتصال' }];
case 4:
if (!r.ok) return [3, 6];
return [4, r.text().catch(function () { return ''; })];
case 5:
body = _a.sent();
if (String(body).trim() === 'false')
return [2, { ok: false, missing: false, refused: true, error: 'الرصيد غير كافٍ (رفضته القاعدة)' }];
return [2, { ok: true, missing: false, value: body }];
case 6: return [4, r.text().catch(function () { return ''; })];
case 7:
t = _a.sent();
if (DUP_RE.test(t))
return [2, { ok: true, missing: false, dup: true }];
if (GATEWAY.test(String(r.status)))
return [2, { ok: false, missing: false, uncertain: true, error: 'HTTP ' + r.status + ' — الردّ ضاع بالطريق' }];
return [2, { ok: false, missing: MISSING_RE.test(t) || r.status === 404, error: 'HTTP ' + r.status + ' ' + t.slice(0, 160) }];
}
});
});
}
var GATEWAY = /^(408|502|503|504|52\d)$/;
var UNKNOWN_MSG = 'انقطع الاتصال وما قدرنا نتأكّد إذا الحركة انكتبت — ما انعادت تلقائياً. لمّا يرجع النت أعد المحاولة (ما رح تنحسب مرّتين)';
function nap(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function landed(op, productId, branchKey) {
return __awaiter(this, void 0, void 0, function () {
var q, wait, misses, i, r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
q = 'stock_moves?item_id=eq.' + encodeURIComponent(productId) + '&branch_key=eq.' + encodeURIComponent(branchKey) +
'&op_key=eq.' + encodeURIComponent(op) + '&select=id&limit=1';
wait = global.__gmtStockWait || [400, 1600, 3000], misses = 0;
i = 0;
_a.label = 1;
case 1:
if (!(i < wait.length)) return [3, 5];
return [4, nap(wait[i])];
case 2:
_a.sent();
return [4, rest('GET', q)];
case 3:
r = _a.sent();
if (r.ok && Array.isArray(r.data)) {
if (r.data.length)
return [2, true];
if (++misses >= 2)
return [2, false];
}
else if (r.status && !GATEWAY.test(String(r.status)))
return [2, false];
_a.label = 4;
case 4:
i++;
return [3, 1];
case 5: return [2, null];
}
});
});
}
var PEND_KEY = 'gmt_stock_unknown';
function pendRead() { try {
var a = JSON.parse(localStorage.getItem(PEND_KEY) || '[]');
return Array.isArray(a) ? a : [];
}
catch (_) {
return [];
} }
function pendWrite(a) { try {
if (a.length)
localStorage.setItem(PEND_KEY, JSON.stringify(a.slice(-200)));
else
localStorage.removeItem(PEND_KEY);
}
catch (_) { } }
function pendKey(doc, kind, pid, br, qty) { return [doc, kind, pid, br, qty].join('|'); }
function readQty(productId, branchKey) {
return __awaiter(this, void 0, void 0, function () {
var c, url, r, t, rows, v;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
c = creds();
url = c.url + '/rest/v1/products?id=eq.' + encodeURIComponent(productId) +
'&select=' + encodeURIComponent('id,' + branchKey) + '&limit=1';
return [4, fetch(url, { headers: headers() })];
case 1:
r = _a.sent();
if (!!r.ok) return [3, 3];
return [4, r.text().catch(function () { return ''; })];
case 2:
t = _a.sent();
throw new Error('قراءة المخزون: HTTP ' + r.status + ' ' + t.slice(0, 120));
case 3: return [4, r.json()];
case 4:
rows = _a.sent();
if (!Array.isArray(rows) || !rows.length)
throw new Error('المنتج غير موجود');
v = Number(rows[0][branchKey]);
return [2, isFinite(v) ? v : 0];
}
});
});
}
function writeQty(productId, branchKey, newQty, op) {
return __awaiter(this, void 0, void 0, function () {
var c, patch, r, t, back;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
c = creds();
patch = {};
patch[branchKey] = newQty;
return [4, fetch(c.url + '/rest/v1/products?id=eq.' + encodeURIComponent(productId), {
method: 'PATCH', headers: headers(opHdr(op, { Prefer: 'return=minimal' })), body: JSON.stringify(patch)
})];
case 1:
r = _a.sent();
if (!(!r.ok && r.status !== 204)) return [3, 3];
return [4, r.text().catch(function () { return ''; })];
case 2:
t = _a.sent();
if (DUP_RE.test(t))
return [2, 'dup'];
throw new Error('كتابة المخزون: HTTP ' + r.status + ' ' + t.slice(0, 120));
case 3: return [4, readQty(productId, branchKey)];
case 4:
back = _a.sent();
if (Number(back) !== Number(newQty)) {
throw new Error('الكتابةُ لم تُثبَّت: المطلوب ' + newQty + ' والموجود بعدها ' + back +
' — الأرجح صلاحيات RLS على جدول المنتجات.');
}
return [2, back];
}
});
});
}
function casQty(productId, branchKey, before, after, op) {
return __awaiter(this, void 0, void 0, function () {
var c, patch, r, rows, now, _1, e_2, hit;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
c = creds(), patch = {};
op = op || newOp();
patch[branchKey] = after;
try {
if (FLOW && global.GMTStockCtx)
GMTStockCtx(typeof FLOW.src === 'object' ? FLOW.src[after > before ? 'add' : 'deduct'] : FLOW.src, FLOW.ref);
}
catch (_) { }
_a.label = 1;
case 1:
_a.trys.push([1, 9, , 11]);
return [4, fetch(c.url + '/rest/v1/products?id=eq.' + encodeURIComponent(productId) + '&' + branchKey + '=eq.' + encodeURIComponent(before) + '&select=id,' + branchKey, { method: 'PATCH', headers: headers(opHdr(op, { Prefer: 'return=representation' })), body: JSON.stringify(patch) })];
case 2:
r = _a.sent();
try {
global.__gmtStockCtx = null;
}
catch (_) { }
if (!r.ok && GATEWAY.test(String(r.status)))
throw new Error('HTTP ' + r.status);
if (!r.ok)
return [2, { ok: false }];
return [4, r.json().catch(function () { return null; })];
case 3:
rows = _a.sent();
if (Array.isArray(rows) && rows.length === 1 && Number(rows[0][branchKey]) === Number(after))
return [2, { ok: true }];
if (!(Array.isArray(rows) && rows.length === 0)) return [3, 8];
now = null;
_a.label = 4;
case 4:
_a.trys.push([4, 6, , 7]);
return [4, readQty(productId, branchKey)];
case 5:
now = _a.sent();
return [3, 7];
case 6:
_1 = _a.sent();
return [3, 7];
case 7:
if (now !== null && Number(now) === Number(before))
return [2, { ok: false }];
return [2, { ok: false, conflict: true, now: now }];
case 8: return [2, { ok: false }];
case 9:
e_2 = _a.sent();
try {
global.__gmtStockCtx = null;
}
catch (_) { }
return [4, landed(op, productId, branchKey)];
case 10:
hit = _a.sent();
return [2, hit === true ? { ok: true, verified: true } : hit === false ? { ok: false } : { ok: false, unknown: true, error: UNKNOWN_MSG }];
case 11: return [2];
}
});
});
}
function safeWrite(productId, branchKey, newQty, op) {
return __awaiter(this, void 0, void 0, function () {
var e_3, _a, _2, u;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
_b.trys.push([0, 2, , 8]);
return [4, writeQty(productId, branchKey, newQty, op)];
case 1: return [2, _b.sent()];
case 2:
e_3 = _b.sent();
if (!!/HTTP|لم تُثبَّت|غير موجود/.test((e_3 && e_3.message) || '')) return [3, 7];
_b.label = 3;
case 3:
_b.trys.push([3, 5, , 6]);
_a = Number;
return [4, readQty(productId, branchKey)];
case 4:
if (_a.apply(void 0, [_b.sent()]) === Number(newQty))
return [2, newQty];
return [3, 6];
case 5:
_2 = _b.sent();
return [3, 6];
case 6:
u = new Error(UNKNOWN_MSG);
u.unknown = true;
throw u;
case 7: throw e_3;
case 8: return [2];
}
});
});
}
var FLOW = null;
function move(kind, productId, branchKey, qty, ctx) {
return __awaiter(this, void 0, void 0, function () {
var fixedOp, docId, pk, old, was, fn, tag, res, op, att, hit, cur0, next0, e0_1, cur, next, e_4;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
fixedOp = typeof ctx === 'string' ? ctx : (ctx && ctx.op) || '';
if (typeof ctx === 'string')
ctx = null;
qty = Number(qty) || 0;
if (!productId || !branchKey || qty <= 0)
return [2, { ok: false, error: 'مُدخَلٌ ناقص' }];
docId = (ctx && ctx.doc) || (FLOW && FLOW.doc) || '', pk = docId ? pendKey(docId, kind, productId, branchKey, qty) : '';
if (!pk) return [3, 2];
old = pendRead().filter(function (x) { return x && x.k === pk; })[0];
if (!old) return [3, 2];
return [4, landed(old.op, productId, branchKey)];
case 1:
was = _a.sent();
if (was === null)
return [2, { ok: false, unknown: true, error: UNKNOWN_MSG }];
pendWrite(pendRead().filter(function (x) { return x && x.k !== pk; }));
if (was)
return [2, { ok: true, path: 'ledger', already: true }];
_a.label = 2;
case 2:
if (ctx && (ctx.src || ctx.ref)) {
try {
if (global.GMTStockCtx)
GMTStockCtx(ctx.src || '', ctx.ref || '');
}
catch (_) { }
}
fn = (kind === 'deduct') ? 'deduct_branch_stock' : 'add_branch_stock';
try {
if (!ctx && FLOW && global.GMTStockCtx)
GMTStockCtx(typeof FLOW.src === 'object' ? FLOW.src[kind] : FLOW.src, FLOW.ref);
}
catch (_) { }
tag = global.__gmtStockCtx || null, res = null, op = fixedOp || newOp();
att = 0;
_a.label = 3;
case 3:
if (!(att < 2)) return [3, 7];
try {
global.__gmtStockCtx = tag ? { src: tag.src, ref: tag.ref, t: Date.now() } : null;
}
catch (_) { }
return [4, rpc(fn, { p_product_id: productId, p_branch_key: branchKey, p_qty: qty }, op)];
case 4:
res = _a.sent();
try {
global.__gmtStockCtx = null;
}
catch (_) { }
if (!res.uncertain)
return [3, 7];
return [4, landed(op, productId, branchKey)];
case 5:
hit = _a.sent();
if (hit === true) {
rpcMissing = false;
return [2, { ok: true, path: 'rpc', verified: true }];
}
if (hit === null || att === 1) {
if (pk)
pendWrite(pendRead().concat([{ k: pk, op: op, t: Date.now() }]));
return [2, { ok: false, unknown: true, net: true, error: UNKNOWN_MSG, path: 'rpc' }];
}
_a.label = 6;
case 6:
att++;
return [3, 3];
case 7:
if (res.ok) {
rpcMissing = false;
return [2, { ok: true, path: 'rpc', dup: !!(res.dup && !att) }];
}
if (res.refused) {
rpcMissing = false;
return [2, { ok: false, refused: true, error: res.error, path: 'rpc' }];
}
if (!!res.missing) return [3, 12];
_a.label = 8;
case 8:
_a.trys.push([8, 11, , 12]);
return [4, readQty(productId, branchKey)];
case 9:
cur0 = _a.sent();
next0 = (kind === 'deduct') ? (cur0 - qty) : (cur0 + qty);
if (next0 < 0)
return [2, { ok: false, refused: true, error: 'الرصيد غير كافٍ (الموجود ' + cur0 + ' والمطلوب ' + qty + ')', path: 'fallback' }];
return [4, safeWrite(productId, branchKey, next0, op)];
case 10:
if ((_a.sent()) === 'dup')
return [2, { ok: true, path: 'fallback', dup: true }];
usedFallback = true;
return [2, { ok: true, path: 'fallback', before: cur0, after: next0, rpcError: res.error }];
case 11:
e0_1 = _a.sent();
if (e0_1 && e0_1.unknown)
return [2, { ok: false, unknown: true, error: UNKNOWN_MSG, path: 'fallback' }];
return [2, { ok: false, error: 'الدالّة: ' + res.error + ' · الاحتياطي: ' + ((e0_1 && e0_1.message) || ''), path: 'rpc' }];
case 12:
rpcMissing = true;
_a.label = 13;
case 13:
_a.trys.push([13, 16, , 17]);
return [4, readQty(productId, branchKey)];
case 14:
cur = _a.sent();
next = (kind === 'deduct') ? (cur - qty) : (cur + qty);
if (next < 0)
return [2, { ok: false, refused: true, error: 'الرصيد غير كافٍ (الموجود ' + cur + ' والمطلوب ' + qty + ')', path: 'fallback' }];
return [4, safeWrite(productId, branchKey, next, op)];
case 15:
if ((_a.sent()) === 'dup')
return [2, { ok: true, path: 'fallback', dup: true }];
usedFallback = true;
return [2, { ok: true, path: 'fallback', before: cur, after: next }];
case 16:
e_4 = _a.sent();
if (e_4 && e_4.unknown)
return [2, { ok: false, unknown: true, error: UNKNOWN_MSG, path: 'fallback' }];
return [2, { ok: false, error: (e_4 && e_4.message) || 'فشل الاحتياطي', path: 'fallback' }];
case 17: return [2];
}
});
});
}
function transfer(opts) {
return __awaiter(this, void 0, void 0, function () {
var productId, from, to, qty, name, available, e_5, raised, since, ri, tids, rt, prev, pm, ok2, _a, _3, msg, yes, up, _4, d, a, bk;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
opts = opts || {};
productId = opts.productId, from = opts.fromBranch, to = opts.toBranch;
qty = Number(opts.qty) || 0;
name = opts.productName || 'المنتج';
if (!productId || !from || !to || qty <= 0)
return [2, { ok: false, error: 'مُدخَلٌ ناقص' }];
if (String(from) === String(to))
return [2, { ok: false, error: 'ما بينفع النقل لنفس الفرع' }];
if (qty !== Math.floor(qty))
return [2, { ok: false, error: 'الكمّية لازم تكون رقم صحيح' }];
FLOW = { src: { deduct: 'transfer_out', add: 'transfer_in' }, ref: opts.ref || '' };
available = null;
_b.label = 1;
case 1:
_b.trys.push([1, 3, , 4]);
return [4, readQty(productId, from)];
case 2:
available = _b.sent();
return [3, 4];
case 3:
e_5 = _b.sent();
available = null;
return [3, 4];
case 4:
raised = 0;
if (!(available !== null && qty > available)) return [3, 23];
_b.label = 5;
case 5:
_b.trys.push([5, 12, , 13]);
since = new Date(Date.now() - 14 * 864e5).toISOString();
return [4, rest('GET', 'stock_transfer_items?product_id=eq.' + encodeURIComponent(productId) + '&created_at=gte.' + encodeURIComponent(since) + '&select=transfer_id,qty')];
case 6:
ri = _b.sent();
tids = (ri.ok && Array.isArray(ri.data)) ? ri.data.map(function (x) { return x.transfer_id; }).filter(Boolean) : [];
if (!tids.length) return [3, 11];
return [4, rest('GET', 'branch_stock_transfers?id=in.(' + tids.map(encodeURIComponent).join(',') + ')&from_branch=eq.' + encodeURIComponent(from) + '&to_branch=eq.' + encodeURIComponent(to) + '&status=neq.cancelled&select=transfer_number,created_at')];
case 7:
rt = _b.sent();
prev = (rt.ok && Array.isArray(rt.data)) ? rt.data : [];
if (!prev.length) return [3, 11];
pm = '«' + name + '» نُقل من نفس الفرع لنفس الوجهة قبل أيّام بفاتورة ' + prev.map(function (x) { return x.transfer_number; }).join(' · ') +
'\nوالمصدر فيه الآن ' + available + ' فقط — هذه غالباً **إعادة إرسال** لنفس الفاتورة.\nرفع المصدر هنا يخلق بضاعة من لا شيء ويضاعف الكمّية في الوجهة.';
if (!(global.GMTAuth && GMTAuth.ask)) return [3, 9];
return [4, GMTAuth.ask('sovereign', '🔒 تكرار نقل محتمل — رفع المصدر يحتاج كلمة السرّ السيادية\n' + pm)];
case 8:
_a = _b.sent();
return [3, 10];
case 9:
_a = false;
_b.label = 10;
case 10:
ok2 = _a;
if (!ok2)
return [2, { ok: false, cancelled: true, duplicate: prev, available: available, error: 'أُوقف: تكرار نقل محتمل (' + prev.map(function (x) { return x.transfer_number; }).join(', ') + ')' }];
_b.label = 11;
case 11: return [3, 13];
case 12:
_3 = _b.sent();
return [3, 13];
case 13:
msg = '«' + name + '»\n' +
'الموجود في المصدر: ' + available + '\n' +
'المطلوب نقله: ' + qty + '\n\n' +
'هل أرفع مخزون المصدر إلى ' + qty + ' ثمّ أُتمّ النقل؟';
if (!(opts.force === true)) return [3, 14];
yes = true;
return [3, 17];
case 14:
if (!global.GMTAsk) return [3, 16];
return [4, global.GMTAsk.confirm(msg, {
title: 'الكمية أكبر من مخزون المصدر',
okText: 'ارفع المصدر وأتمّ', cancelText: 'لا — أوقف',
icon: 'ask'
})];
case 15:
yes = _b.sent();
return [3, 17];
case 16:
yes = global.confirm(msg);
_b.label = 17;
case 17:
if (!yes)
return [2, { ok: false, cancelled: true, available: available, error: 'أوقفه المستخدم' }];
return [4, move('add', productId, from, qty - available)];
case 18:
up = _b.sent();
if (!up.ok)
return [2, { ok: false, error: 'تعذّر رفع مخزون المصدر: ' + up.error }];
raised = qty - available;
_b.label = 19;
case 19:
_b.trys.push([19, 22, , 23]);
if (!global.GMTAudit) return [3, 21];
return [4, global.GMTAudit.log({
action: 'branch_stock_raised',
entity: 'products', entityId: productId, entityName: name,
reason: 'ن٩ · رفعُ مخزون المصدر (' + from + ') من ' + available + ' إلى ' + qty +
' بموافقة المستخدم قبل النقل'
})];
case 20:
_b.sent();
_b.label = 21;
case 21: return [3, 23];
case 22:
_4 = _b.sent();
return [3, 23];
case 23: return [4, move('deduct', productId, from, qty)];
case 24:
d = _b.sent();
if (!d.ok)
return [2, { ok: false, unknown: !!d.unknown, error: d.error, stage: 'deduct', raised: raised }];
return [4, move('add', productId, to, qty)];
case 25:
a = _b.sent();
if (!!a.ok) return [3, 27];
if (a.unknown)
return [2, { ok: false, unknown: true, error: a.error, stage: 'add', rolledBack: false, raised: raised }];
return [4, move('add', productId, from, qty)];
case 26:
bk = _b.sent();
return [2, { ok: false, error: a.error + (bk.ok ? '' : ' — ⛔ وما قدرنا نرجّع الكمّية للمصدر، راجع الفرعين'), stage: 'add', rolledBack: !!bk.ok, raised: raised }];
case 27: return [2, { ok: true, path: d.path, raised: raised, available: available }];
}
});
});
}
var RECV_MARK = 'استُلم ✓';
function itemReceived(it) {
return !!(it && (it.received_at || (typeof it.failed_reason === 'string' && it.failed_reason.indexOf(RECV_MARK) === 0)));
}
function rest(method, path, body, prefer) {
return __awaiter(this, void 0, void 0, function () {
var c, r, e_6, t, data;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
c = creds();
if (!c.url)
return [2, { ok: false, status: 0, data: null, text: 'لا مفاتيح قاعدة' }];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, fetch(c.url + '/rest/v1/' + path, {
method: method, headers: headers(prefer ? { Prefer: prefer } : null),
body: body ? JSON.stringify(body) : undefined
})];
case 2:
r = _a.sent();
return [3, 4];
case 3:
e_6 = _a.sent();
return [2, { ok: false, status: 0, data: null, text: (e_6 && e_6.message) || 'تعذّر الاتصال' }];
case 4: return [4, r.text().catch(function () { return ''; })];
case 5:
t = _a.sent();
data = null;
try {
data = t ? JSON.parse(t) : null;
}
catch (_) {
data = t;
}
return [2, { ok: r.ok, status: r.status, data: data, text: t }];
}
});
});
}
function markReceived(itemId) {
return __awaiter(this, void 0, void 0, function () {
var iso, q, r, r2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
iso = new Date().toISOString();
q = 'stock_transfer_items?id=eq.' + encodeURIComponent(itemId);
return [4, rest('PATCH', q, { received_at: iso }, 'return=minimal')];
case 1:
r = _a.sent();
if (r.ok)
return [2, true];
return [4, rest('PATCH', q, { failed_reason: RECV_MARK + ' ' + iso }, 'return=minimal')];
case 2:
r2 = _a.sent();
return [2, r2.ok];
}
});
});
}
function transit(productId, branchKey, delta) {
return __awaiter(this, void 0, void 0, function () {
var pid, last, i, r, row, cur, nx, q, w;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
pid = encodeURIComponent(productId), last = '';
i = 0;
_a.label = 1;
case 1:
if (!(i < 6)) return [3, 5];
return [4, rest('GET', 'products?id=eq.' + pid + '&select=in_transit,updated_at&limit=1')];
case 2:
r = _a.sent();
if (!r.ok)
return [2, { ok: false, error: friendly(r.text) }];
if (!Array.isArray(r.data) || !r.data.length)
return [2, { ok: false, error: friendly('غير موجود') }];
row = r.data[0], cur = row.in_transit || {};
if (typeof cur === 'string') {
try {
cur = JSON.parse(cur);
}
catch (_) {
cur = {};
}
}
nx = Object.assign({}, cur);
nx[branchKey] = Math.max(0, (Number(cur[branchKey]) || 0) + (Number(delta) || 0));
q = 'products?id=eq.' + pid + '&select=id&updated_at=' + (row.updated_at ? 'eq.' + encodeURIComponent(row.updated_at) : 'is.null');
return [4, rest('PATCH', q, { in_transit: nx }, 'return=representation')];
case 3:
w = _a.sent();
if (!w.ok)
return [2, { ok: false, error: friendly(w.text) }];
if (Array.isArray(w.data) && w.data.length)
return [2, { ok: true, in_transit: nx, tries: i + 1 }];
last = 'تغيّر بالنص';
_a.label = 4;
case 4:
i++;
return [3, 1];
case 5: return [2, { ok: false, error: 'المنتج عم يتعدّل من أكتر من مكان بنفس اللحظة — جرّب كمان شوي (' + last + ')' }];
}
});
});
}
function decTransit(productId, branchKey, qty) {
return __awaiter(this, void 0, void 0, function () {
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, transit(productId, branchKey, -(Number(qty) || 0))];
case 1: return [2, (_a.sent()).ok];
}
});
});
}
function friendly(err) {
var e = String(err || '');
try {
if (e)
console.warn('[GMTStock] ' + e);
}
catch (_) { }
if (/غير موجود|not found|PGRST116/i.test(e))
return 'المنتج غير موجود في القاعدة (حُذف أو تغيّر)';
if (/الرصيد غير كافٍ/.test(e))
return 'الرصيد غير كافٍ';
if (/RLS|permission|42501|401|403/i.test(e))
return 'لا صلاحيّة كتابة على المخزون';
if (/تعذّر الاتصال|انقطع الاتصال|انقطع الطلب|abort|Failed to fetch|NetworkError|Load failed/i.test(e))
return 'انقطع الاتصال';
return 'تعذّرت الإضافة';
}
var PSEUDO = { rebuild: 1, count: 1 };
function ledgerOf(t) {
return __awaiter(this, void 0, void 0, function () {
var id, num, out, refs, off, r, lv;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
id = String((t && t.id) || ''), num = String((t && t.transfer_number) || ''), out = { ok: false, status: 0, map: {}, fresh: false };
refs = [id, num, 'EDIT:' + id, 'REOPEN:' + id].filter(function (x) { return x && x !== 'EDIT:' && x !== 'REOPEN:'; });
if (!id && !num)
return [2, out];
off = 0;
_a.label = 1;
case 1:
if (!(off < 20000)) return [3, 4];
return [4, rest('GET', 'stock_moves?ref_id=in.(' + refs.map(function (x) { return encodeURIComponent('"' + x + '"'); }).join(',') + ')&select=item_id,branch_key,delta,ref_id&order=id.asc&limit=1000&offset=' + off)];
case 2:
r = _a.sent();
out.status = r.status;
if (!r.ok || !Array.isArray(r.data))
return [2, out];
r.data.forEach(function (m) {
var b = out.map[m.branch_key] = out.map[m.branch_key] || {}, d = Number(m.delta) || 0;
b[m.item_id] = (b[m.item_id] || 0) + d;
if (num && m.ref_id === num && d < 0)
out.fresh = true;
});
if (r.data.length < 1000)
return [3, 4];
_a.label = 3;
case 3:
off += 1000;
return [3, 1];
case 4:
out.ok = true;
if (!(!out.fresh && t.sent_at)) return [3, 6];
return [4, rest('GET', 'stock_moves?created_at=gte.' + encodeURIComponent(t.sent_at) + '&select=id&limit=1')];
case 5:
lv = _a.sent();
out.fresh = lv.ok && Array.isArray(lv.data) && lv.data.length > 0;
_a.label = 6;
case 6: return [2, out];
}
});
});
}
function netOf(L, branch, pid) { return (L && L.map[branch] && L.map[branch][String(pid)]) || 0; }
function sumBy(items, test) { var m = {}; items.forEach(function (x) { if (x.product_id && (!test || test(x)))
m[x.product_id] = (m[x.product_id] || 0) + (Number(x.qty) || 0); }); return m; }
function outExtra(t, items, pid) {
return __awaiter(this, void 0, void 0, function () {
var L;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, ledgerOf(t)];
case 1:
L = _a.sent();
if (!L.ok || !L.fresh || PSEUDO[t.from_branch])
return [2, { ok: L.ok, extra: 0 }];
return [2, { ok: true, extra: Math.max(0, -netOf(L, t.from_branch, pid) - (sumBy(items)[pid] || 0)) }];
}
});
});
}
function unstickPlan(t, items) {
return __awaiter(this, void 0, void 0, function () {
var L, plan, want, names;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, ledgerOf(t)];
case 1:
L = _a.sent(), plan = [];
if (!L.ok || !L.fresh || PSEUDO[t.from_branch])
return [2, null];
want = sumBy(items), names = {};
items.forEach(function (x) { names[x.product_id] = x.product_name || ''; });
Object.keys(L.map).concat(L.map[t.from_branch] ? [] : [t.from_branch]).forEach(function (br) {
if (br === t.to_branch)
return;
var pids = Object.keys(L.map[br] || {});
if (br === t.from_branch)
Object.keys(want).forEach(function (p) { if (pids.indexOf(p) < 0)
pids.push(p); });
pids.forEach(function (p) {
var d = (br === t.from_branch ? -(want[p] || 0) : 0) - netOf(L, br, p);
if (d)
plan.push({ pid: p, name: names[p] || '', kind: d > 0 ? 'add' : 'deduct', branch: br, qty: Math.abs(d) });
});
});
return [2, plan];
}
});
});
}
function receiveTransfer(opts) {
return __awaiter(this, void 0, void 0, function () {
var id, to, res, r, legacy, head, hdr, mm, _5, L, recvBy, inLeft, outLeft, strange, gate, i, it, nm, q, noReq, mk0, _6, got, need, fx, fixed, mv, _why, _7, _8, mk, _9;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
opts = opts || {};
id = opts.transferId, to = opts.toBranch;
res = { ok: false, added: [], failed: [], skipped: [], waiting: [], unmarked: [], already: [] };
if (!id || !to) {
res.error = 'مُدخَلٌ ناقص';
return [2, res];
}
FLOW = { src: 'transfer_in', ref: opts.transferNumber || id, doc: id };
return [4, rest('GET', 'stock_transfer_items?transfer_id=eq.' + encodeURIComponent(id) + '&select=*')];
case 1:
r = _a.sent();
if (!r.ok || !Array.isArray(r.data)) {
res.error = 'تعذّر جلب البنود (HTTP ' + r.status + ')';
return [2, res];
}
if (!r.data.length) {
res.error = 'الفاتورة بلا بنود';
return [2, res];
}
legacy = [], head = { id: id, transfer_number: opts.transferNumber || '', from_branch: '' };
_a.label = 2;
case 2:
_a.trys.push([2, 4, , 5]);
return [4, rest('GET', 'branch_stock_transfers?id=eq.' + encodeURIComponent(id) + '&select=note,settled,transfer_number,from_branch,sent_at&limit=1')];
case 3:
hdr = _a.sent();
if (hdr.ok && Array.isArray(hdr.data) && hdr.data[0])
head = Object.assign({ id: id }, hdr.data[0]);
if (hdr.ok && Array.isArray(hdr.data) && hdr.data[0] && !hdr.data[0].settled) {
mm = String(hdr.data[0].note || '').match(/تعذّر خصم\s*\d+\s*صنف\s*:\s*(.+)$/);
if (mm)
legacy = mm[1].split(/[،,]\s*/).map(function (x) { return x.trim(); }).filter(Boolean);
}
return [3, 5];
case 4:
_5 = _a.sent();
return [3, 5];
case 5: return [4, ledgerOf(head)];
case 6:
L = _a.sent();
if (!L.ok && (!L.status || GATEWAY.test(String(L.status)))) {
res.error = 'انقطع الاتصال قبل ما نتأكّد شو انضاف من قبل — جرّب كمان مرّة';
return [2, res];
}
recvBy = sumBy(r.data, itemReceived), inLeft = {}, outLeft = {}, strange = 0;
gate = L.ok && L.fresh && head.from_branch && !PSEUDO[head.from_branch];
r.data.forEach(function (x) {
var p = x.product_id;
if (!p || p in inLeft)
return;
inLeft[p] = L.ok ? Math.max(0, netOf(L, to, p) - (recvBy[p] || 0)) : 0;
outLeft[p] = gate ? -netOf(L, head.from_branch, p) - (recvBy[p] || 0) : Infinity;
});
if (gate)
Object.keys(L.map[head.from_branch] || {}).forEach(function (p) { if (!(p in inLeft))
strange += Math.max(0, -netOf(L, head.from_branch, p)); });
i = 0;
_a.label = 7;
case 7:
if (!(i < r.data.length)) return [3, 30];
it = r.data[i], nm = it.product_name || it.product_id || '—', q = Number(it.qty) || 0;
if (typeof opts.onProgress === 'function') {
try {
opts.onProgress(i + 1, r.data.length, nm);
}
catch (_) { }
}
if (itemReceived(it)) {
res.skipped.push({ name: nm, why: 'استُلم سابقاً' });
return [3, 29];
}
noReq = (it.requested_qty == null || it.requested_qty === '');
if (noReq && legacy.indexOf(String(it.product_name || '').trim()) >= 0) {
res.waiting.push({ name: nm, why: 'لم يُخصم من المصدر — بانتظار التسوية' });
return [3, 29];
}
if (it.deduction_failed && q <= 0) {
res.waiting.push({ name: nm, why: 'لم يُخصم من المصدر — بانتظار التسوية' });
return [3, 29];
}
if (q <= 0 || !it.product_id) {
res.skipped.push({ name: nm, why: 'كميّة صفر' });
return [3, 29];
}
if (!(inLeft[it.product_id] >= q)) return [3, 12];
inLeft[it.product_id] -= q;
outLeft[it.product_id] -= q;
mk0 = false;
_a.label = 8;
case 8:
_a.trys.push([8, 10, , 11]);
return [4, markReceived(it.id)];
case 9:
mk0 = _a.sent();
return [3, 11];
case 10:
_6 = _a.sent();
return [3, 11];
case 11:
if (!mk0)
res.unmarked.push(nm);
res.already.push({ name: nm, qty: q, productId: it.product_id });
res.skipped.push({ name: nm, why: 'استُلم سابقاً (مسجّل بحركة المخزون) — ما انحسب مرّتين' });
return [3, 29];
case 12:
if (!(outLeft[it.product_id] < q)) return [3, 15];
if (!(strange >= q)) return [3, 13];
strange -= q;
return [3, 15];
case 13:
got = Math.max(0, outLeft[it.product_id]), need = Math.max(q, Number(it.requested_qty) || 0);
return [4, rest('PATCH', 'stock_transfer_items?id=eq.' + encodeURIComponent(it.id) + '&qty=eq.' + q, { qty: got, requested_qty: need, deduction_failed: true,
failed_reason: 'انقطع الإنشاء: انخصم من المصدر ' + got + ' من ' + need }, 'return=representation')];
case 14:
fx = _a.sent();
fixed = fx.ok && Array.isArray(fx.data) && fx.data.length === 1;
res.waiting.push({ name: nm, why: 'ما انخصم من المصدر (' + got + ' من ' + q + ') — بانتظار التسوية', notDeducted: true });
if (!fixed || got <= 0) {
outLeft[it.product_id] -= got;
return [3, 29];
}
q = got;
_a.label = 15;
case 15:
outLeft[it.product_id] -= q;
return [4, move('add', it.product_id, to, q, 'RCV:' + it.id)];
case 16:
mv = _a.sent();
if (!mv.ok) {
_why = friendly(mv.error);
res.failed.push({ name: nm, why: _why, id: it.id, net: _why === 'انقطع الاتصال' });
return [3, 29];
}
if (!mv.dup) return [3, 21];
_a.label = 17;
case 17:
_a.trys.push([17, 19, , 20]);
return [4, markReceived(it.id)];
case 18:
_a.sent();
return [3, 20];
case 19:
_7 = _a.sent();
return [3, 20];
case 20:
res.already.push({ name: nm, qty: q, productId: it.product_id });
res.skipped.push({ name: nm, why: 'استُلم سابقاً' });
return [3, 29];
case 21:
_a.trys.push([21, 23, , 24]);
return [4, decTransit(it.product_id, to, q)];
case 22:
_a.sent();
return [3, 24];
case 23:
_8 = _a.sent();
return [3, 24];
case 24:
mk = false;
_a.label = 25;
case 25:
_a.trys.push([25, 27, , 28]);
return [4, markReceived(it.id)];
case 26:
mk = _a.sent();
return [3, 28];
case 27:
_9 = _a.sent();
return [3, 28];
case 28:
if (!mk)
res.unmarked.push(nm);
res.added.push({ name: nm, qty: q, productId: it.product_id, path: mv.path });
if (typeof opts.onItem === 'function') {
try {
opts.onItem(it, mv);
}
catch (_) { }
}
_a.label = 29;
case 29:
i++;
return [3, 7];
case 30:
res.ok = res.failed.length === 0;
return [2, res];
}
});
});
}
function newTransferNumber() {
return __awaiter(this, void 0, void 0, function () {
var tr, nr, ex, d, p;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
tr = 0;
_a.label = 1;
case 1:
if (!(tr < 12)) return [3, 5];
return [4, rest('POST', 'rpc/next_stock_transfer_number', {})];
case 2:
nr = _a.sent();
if (!(nr.ok && typeof nr.data === 'string' && /^TRF-/.test(nr.data)))
return [3, 5];
return [4, rest('GET', 'branch_stock_transfers?transfer_number=eq.' + encodeURIComponent(nr.data) + '&select=id&limit=1')];
case 3:
ex = _a.sent();
if (!(ex.ok && Array.isArray(ex.data) && ex.data.length))
return [2, nr.data];
_a.label = 4;
case 4:
tr++;
return [3, 1];
case 5:
d = new Date(), p = function (x) { return String(x).padStart(2, '0'); };
return [2, 'TRF-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + '-' + Math.random().toString(36).slice(2, 5).toUpperCase()];
}
});
});
}
function splitFailed(opts) {
return __awaiter(this, void 0, void 0, function () {
var id, ids, out, h, t, num, ins, nt, mv, moved;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
opts = opts || {};
id = opts.transferId, ids = (opts.itemIds || []).filter(Boolean).map(String);
out = { ok: false, number: '', id: null, error: '' };
if (!id || !ids.length) {
out.error = 'مُدخَلٌ ناقص';
return [2, out];
}
return [4, rest('GET', 'branch_stock_transfers?id=eq.' + encodeURIComponent(id) + '&select=*&limit=1')];
case 1:
h = _a.sent();
if (!h.ok || !Array.isArray(h.data) || !h.data[0]) {
out.error = 'تعذّر قراءة الفاتورة (HTTP ' + h.status + ')';
return [2, out];
}
t = h.data[0];
return [4, newTransferNumber()];
case 2:
num = _a.sent();
return [4, rest('POST', 'branch_stock_transfers?select=*', {
transfer_number: num, from_branch: t.from_branch, from_branch_name: t.from_branch_name || t.from_branch,
to_branch: t.to_branch, to_branch_name: t.to_branch_name || t.to_branch, status: 'pending',
created_by: opts.by || 'فصلٌ تلقائي عند الاستلام', is_locked: true,
title: 'متبقٍّ من ' + (t.transfer_number || ''),
note: 'فُصلت من ' + (t.transfer_number || id) + ' عند الاستلام' + (opts.reason ? ' — ' + String(opts.reason).slice(0, 400) : '')
}, 'return=representation')];
case 3:
ins = _a.sent();
if (!ins.ok || !Array.isArray(ins.data) || !ins.data[0]) {
out.error = 'تعذّر إنشاء الفاتورة الجديدة (HTTP ' + ins.status + ')';
return [2, out];
}
nt = ins.data[0];
return [4, rest('PATCH', 'stock_transfer_items?transfer_id=eq.' + encodeURIComponent(id) + '&id=in.(' + ids.map(encodeURIComponent).join(',') + ')', { transfer_id: nt.id }, 'return=representation')];
case 4:
mv = _a.sent();
moved = (mv.ok && Array.isArray(mv.data)) ? mv.data.length : 0;
if (!(moved !== ids.length)) return [3, 8];
if (!moved) return [3, 6];
return [4, rest('PATCH', 'stock_transfer_items?transfer_id=eq.' + encodeURIComponent(nt.id), { transfer_id: id }, 'return=minimal')];
case 5:
_a.sent();
_a.label = 6;
case 6: return [4, rest('DELETE', 'branch_stock_transfers?id=eq.' + encodeURIComponent(nt.id), null, 'return=minimal')];
case 7:
_a.sent();
out.error = 'تعذّر نقل البنود إلى الفاتورة الجديدة (نُقل ' + moved + ' من ' + ids.length + ') — أُلغيت ولم يتغيّر شيء';
return [2, out];
case 8:
out.ok = true;
out.number = nt.transfer_number || num;
out.id = nt.id;
return [2, out];
}
});
});
}
var REBUILD_TITLE = 'فاتورة إعادة إنشاء';
var REBUILD_PSEUDO = { key: 'rebuild', name: 'تعديل سيادي (إعادة إنشاء)' };
function isRebuild(t) { return !!t && String(t.title || '').indexOf(REBUILD_TITLE) === 0; }
function rebuild(opts) {
return __awaiter(this, void 0, void 0, function () {
var br, other, out, lines, fresh, ids, k, part, rr, work, src, how, groups, by, rcv, gi, g, _a, hd, gj, it, gk, byPid, all, n, i, x, qty, why, unk, opk, cs, r1, av, _10, nowU, _11, a1, _b, _c, a2, nowB, _12, b1, b2, gm, G, bad, mate;
return __generator(this, function (_d) {
switch (_d.label) {
case 0:
opts = opts || {};
br = opts.branch || {}, other = opts.mode === 'move' ? (opts.other || null) : null;
out = { ok: false, numbers: [], applied: 0, failed: [], skipped: 0, error: '' };
if (!br.key || !/^[a-z_][a-z0-9_]*$/.test(br.key)) {
out.error = 'نقطة البيع غير محدّدة';
return [2, out];
}
if (opts.mode === 'move' && (!other || !other.key || other.key === br.key)) {
out.error = 'اختر الفرع الآخر';
return [2, out];
}
FLOW = { src: 'rebuild', ref: '' };
lines = (opts.lines || []).filter(function (l) { return l && l.product_id && (Number(l.add) > 0 || (isFinite(Number(l.after)) && Number(l.after) >= 0)); });
if (!lines.length) {
out.error = 'لا بنود';
return [2, out];
}
fresh = {}, ids = lines.map(function (l) { return String(l.product_id); });
k = 0;
_d.label = 1;
case 1:
if (!(k < ids.length)) return [3, 4];
part = ids.slice(k, k + 60);
return [4, rest('GET', 'products?id=in.(' + part.map(encodeURIComponent).join(',') + ')&select=id,' + br.key)];
case 2:
rr = _d.sent();
if (!rr.ok || !Array.isArray(rr.data)) {
out.error = 'تعذّر قراءة الكمّيات الحاليّة (HTTP ' + rr.status + ')';
return [2, out];
}
rr.data.forEach(function (p) { fresh[String(p.id)] = Number(p[br.key]) || 0; });
_d.label = 3;
case 3:
k += 60;
return [3, 1];
case 4:
work = [];
lines.forEach(function (l) {
var pid = String(l.product_id);
if (!(pid in fresh)) {
out.failed.push({ name: l.name || pid, why: 'المنتج غير موجود' });
return;
}
var before = fresh[pid], after = Number(l.add) > 0 ? before + Math.round(Number(l.add)) : Math.round(Number(l.after)), d = after - before;
if (!d) {
out.skipped++;
return;
}
work.push({ l: l, pid: pid, before: before, after: after, d: d });
});
if (!work.length) {
out.ok = !out.failed.length;
return [2, out];
}
src = other || REBUILD_PSEUDO;
how = other ? ('نقلٌ من/إلى «' + (other.name || other.key) + '»') : 'في النقطة وحدها (تصحيح سيادي)';
groups = [{ dir: 'up', from: src, to: br, w: work.filter(function (x) { return x.d > 0; }) },
{ dir: 'down', from: br, to: src, w: work.filter(function (x) { return x.d < 0; }) }].filter(function (g) { return g.w.length; });
by = opts.by || '', rcv = opts.receivedBy || '';
gi = 0;
_d.label = 5;
case 5:
if (!(gi < groups.length)) return [3, 20];
g = groups[gi];
_a = g;
return [4, newTransferNumber()];
case 6:
_a.num = _d.sent();
return [4, rest('POST', 'branch_stock_transfers?select=*', {
transfer_number: g.num, from_branch: g.from.key, from_branch_name: g.from.name || g.from.key,
to_branch: g.to.key, to_branch_name: g.to.name || g.to.key, status: 'rebuilding', is_locked: true,
title: REBUILD_TITLE + ' — ' + (br.name || br.key) + (groups.length > 1 ? (g.dir === 'up' ? ' · الزيادات' : ' · النقص') : '') + (opts.titleTag ? ' · ' + String(opts.titleTag).slice(0, 60) : ''),
created_by: by || null, received_by: rcv || null,
signature_url: opts.signatureUrl || null,
note: (opts.kind ? opts.kind + ' — ' : '') + 'إعادة إنشاء «' + (br.name || br.key) + '» — ' + how + (by ? ' · اعتمدها ' + by : '') + (rcv ? ' · المستلم ' + rcv : '') + (opts.signatureUrl ? ' · موقَّعة' : '')
}, 'return=representation')];
case 7:
hd = _d.sent();
if (!(!hd.ok || !Array.isArray(hd.data) || !hd.data[0])) return [3, 12];
gj = 0;
_d.label = 8;
case 8:
if (!(gj < gi)) return [3, 11];
return [4, rest('DELETE', 'branch_stock_transfers?id=eq.' + encodeURIComponent(groups[gj].id), null, 'return=minimal')];
case 9:
_d.sent();
_d.label = 10;
case 10:
gj++;
return [3, 8];
case 11:
out.error = 'تعذّر إنشاء الفاتورة (HTTP ' + hd.status + ') — لم يتغيّر شيء';
return [2, out];
case 12:
g.id = hd.data[0].id;
return [4, rest('POST', 'stock_transfer_items?select=id,product_id', g.w.map(function (x) {
return { transfer_id: g.id, product_id: x.pid, product_name: x.l.name || '', barcode: x.l.barcode || null, image_url: x.l.image_url || null,
qty: Math.abs(x.d), requested_qty: Math.abs(x.d), unit_cost: Number(x.l.unit_cost) || 0, sale_price: Number(x.l.sale_price) || 0,
notes: 'قبل ' + x.before + ' ⇐ بعد ' + x.after + ' (' + (x.d > 0 ? '+' : '−') + Math.abs(x.d) + ')' };
}), 'return=representation')];
case 13:
it = _d.sent();
if (!(!it.ok || !Array.isArray(it.data) || it.data.length !== g.w.length)) return [3, 18];
gk = 0;
_d.label = 14;
case 14:
if (!(gk <= gi)) return [3, 17];
return [4, rest('DELETE', 'branch_stock_transfers?id=eq.' + encodeURIComponent(groups[gk].id), null, 'return=minimal')];
case 15:
_d.sent();
_d.label = 16;
case 16:
gk++;
return [3, 14];
case 17:
out.error = 'تعذّر كتابة بنود الفاتورة (HTTP ' + it.status + ') — لم يتغيّر شيء';
return [2, out];
case 18:
byPid = {};
it.data.forEach(function (r) { byPid[String(r.product_id)] = r.id; });
g.w.forEach(function (x) { x.itemId = byPid[x.pid]; x.g = g; });
_d.label = 19;
case 19:
gi++;
return [3, 5];
case 20:
all = [].concat.apply([], groups.map(function (g) { return g.w; })), n = all.length;
i = 0;
_d.label = 21;
case 21:
if (!(i < n)) return [3, 63];
x = all[i], qty = Math.abs(x.d), why = '', unk = false;
FLOW = { src: 'rebuild', ref: (x.g && x.g.num) || '' };
try {
if (typeof opts.onProgress === 'function')
opts.onProgress(i + 1, n, x.l.name || '');
}
catch (_) { }
if (!!other) return [3, 27];
opk = newOp();
return [4, casQty(x.pid, br.key, x.before, x.after, opk)];
case 22:
cs = _d.sent();
if (!cs.unknown) return [3, 23];
why = cs.error;
unk = true;
return [3, 26];
case 23:
if (!cs.conflict) return [3, 24];
why = 'الكمّية تغيّرت من جهاز تاني (كانت ' + x.before + ' وصارت ' + cs.now + ') — ما انطبّق شي، أعد الجرد';
return [3, 26];
case 24:
if (!!cs.ok) return [3, 26];
return [4, move(x.d > 0 ? 'add' : 'deduct', x.pid, br.key, qty, { src: 'rebuild', ref: (x.g && x.g.num) || '', op: opk })];
case 25:
r1 = _d.sent();
if (!r1.ok)
why = r1.error || 'تعذّر';
_d.label = 26;
case 26: return [3, 57];
case 27:
if (!(x.d > 0)) return [3, 46];
av = null;
_d.label = 28;
case 28:
_d.trys.push([28, 30, , 31]);
return [4, readQty(x.pid, other.key)];
case 29:
av = _d.sent();
return [3, 31];
case 30:
_10 = _d.sent();
return [3, 31];
case 31:
nowU = null;
_d.label = 32;
case 32:
_d.trys.push([32, 34, , 35]);
return [4, readQty(x.pid, br.key)];
case 33:
nowU = _d.sent();
return [3, 35];
case 34:
_11 = _d.sent();
return [3, 35];
case 35:
if (nowU !== null && Number(nowU) !== x.before)
av = -1;
if (!(av === -1)) return [3, 36];
_b = { ok: false, error: 'الكمّية تغيّرت من جهاز تاني — أعد الجرد' };
return [3, 40];
case 36:
if (!(av !== null && av < qty)) return [3, 37];
_c = { ok: false, error: 'الرصيد فيه ' + av + ' أقلّ من ' + qty };
return [3, 39];
case 37: return [4, move('deduct', x.pid, other.key, qty)];
case 38:
_c = _d.sent();
_d.label = 39;
case 39:
_b = _c;
_d.label = 40;
case 40:
a1 = _b;
if (!!a1.ok) return [3, 41];
why = 'لم يُخصم من «' + (other.name || other.key) + '»: ' + (a1.error || '');
return [3, 45];
case 41: return [4, move('add', x.pid, br.key, qty)];
case 42:
a2 = _d.sent();
if (!!a2.ok) return [3, 45];
if (!!a2.unknown) return [3, 44];
return [4, move('add', x.pid, other.key, qty)];
case 43:
_d.sent();
_d.label = 44;
case 44:
why = a2.error || 'تعذّرت الإضافة';
_d.label = 45;
case 45: return [3, 57];
case 46:
nowB = null;
_d.label = 47;
case 47:
_d.trys.push([47, 49, , 50]);
return [4, readQty(x.pid, br.key)];
case 48:
nowB = _d.sent();
return [3, 50];
case 49:
_12 = _d.sent();
return [3, 50];
case 50:
if (!(nowB !== null && Number(nowB) !== x.before)) return [3, 51];
why = 'الكمّية تغيّرت من جهاز تاني (كانت ' + x.before + ' وصارت ' + nowB + ') — ما انطبّق شي، أعد الجرد';
return [3, 57];
case 51: return [4, move('deduct', x.pid, br.key, qty)];
case 52:
b1 = _d.sent();
if (!!b1.ok) return [3, 53];
why = b1.error || 'تعذّر الخصم';
return [3, 57];
case 53: return [4, move('add', x.pid, other.key, qty)];
case 54:
b2 = _d.sent();
if (!!b2.ok) return [3, 57];
if (!!b2.unknown) return [3, 56];
return [4, move('add', x.pid, br.key, qty)];
case 55:
_d.sent();
_d.label = 56;
case 56:
why = 'لم يُعَد إلى «' + (other.name || other.key) + '»: ' + (b2.error || '');
_d.label = 57;
case 57:
if (!why) return [3, 60];
out.failed.push({ pid: x.pid, unknown: unk, name: x.l.name || x.pid, why: friendly(why) });
if (!x.itemId) return [3, 59];
return [4, rest('PATCH', 'stock_transfer_items?id=eq.' + encodeURIComponent(x.itemId), { failed_reason: 'لم يُطبَّق: ' + String(friendly(why)).slice(0, 200) }, 'return=minimal')];
case 58:
_d.sent();
_d.label = 59;
case 59: return [3, 62];
case 60:
out.applied++;
if (!x.itemId) return [3, 62];
return [4, rest('PATCH', 'stock_transfer_items?id=eq.' + encodeURIComponent(x.itemId), { received_at: new Date().toISOString() }, 'return=minimal')];
case 61:
_d.sent();
_d.label = 62;
case 62:
i++;
return [3, 21];
case 63:
gm = 0;
_d.label = 64;
case 64:
if (!(gm < groups.length)) return [3, 67];
G = groups[gm], bad = G.w.filter(function (x) { return out.failed.some(function (f) { return f.name === (x.l.name || x.pid); }); });
mate = groups.length > 1 ? groups[1 - gm].num : '';
return [4, rest('PATCH', 'branch_stock_transfers?id=eq.' + encodeURIComponent(G.id), {
status: 'received', received_at: new Date().toISOString(),
note: (opts.kind ? opts.kind + ' — ' : '') + 'إعادة إنشاء «' + (br.name || br.key) + '» — ' + how + (by ? ' · اعتمدها ' + by : '') + (rcv ? ' · المستلم ' + rcv : '') + (opts.signatureUrl ? ' · موقَّعة' : '') +
(mate ? ' · مع ' + mate : '') + (bad.length ? ' | لم يُطبَّق ' + bad.length + ': ' + bad.map(function (x) { return x.l.name || x.pid; }).join('، ').slice(0, 300) : '')
}, 'return=minimal')];
case 65:
_d.sent();
out.numbers.push(G.num);
_d.label = 66;
case 66:
gm++;
return [3, 64];
case 67:
out.ok = !out.failed.length;
return [2, out];
}
});
});
}
var COL_RE = /Could not find the '([^']+)' column|column [\w.]*?(\w+) does not exist/i;
function colOf(t) { var m = String(t || '').match(COL_RE); return m && (m[1] || m[2]); }
function lost(r) { return !!r && !r.ok && (!r.status || GATEWAY.test(String(r.status))); }
function retryGet(q) {
return __awaiter(this, void 0, void 0, function () {
var w, i, r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
w = global.__gmtStockWait || [400, 1600, 3000];
i = 0;
_a.label = 1;
case 1:
if (!(i < w.length)) return [3, 5];
return [4, nap(w[i])];
case 2:
_a.sent();
return [4, rest('GET', q)];
case 3:
r = _a.sent();
if (r.ok && Array.isArray(r.data))
return [2, r.data];
if (!lost(r))
return [2, null];
_a.label = 4;
case 4:
i++;
return [3, 1];
case 5: return [2, null];
}
});
});
}
function errOf(r) { var d = r && r.data; return (d && (d.message || d.hint)) || (r && r.text) || ('HTTP ' + (r && r.status)); }
function sameTransfer(o, items) {
return __awaiter(this, void 0, void 0, function () {
var since, h, hs, r, rows, i, m, k, hit;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
since = new Date(Date.now() - 864e5).toISOString();
return [4, rest('GET', 'branch_stock_transfers?from_branch=eq.' + encodeURIComponent(o.from) + '&to_branch=eq.' + encodeURIComponent(o.to) + '&status=neq.cancelled&created_at=gte.' + encodeURIComponent(since) +
'&select=id,transfer_number,status,created_at,created_by&order=created_at.desc&limit=20')];
case 1:
h = _a.sent();
hs = h.ok && Array.isArray(h.data) ? h.data : [];
if (!hs.length)
return [2, null];
return [4, rest('GET', 'stock_transfer_items?transfer_id=in.(' + hs.map(function (x) { return encodeURIComponent(x.id); }).join(',') + ')&select=transfer_id,product_id,qty,requested_qty&limit=1000')];
case 2:
r = _a.sent();
rows = r.ok && Array.isArray(r.data) ? r.data : [];
for (i = 0; i < hs.length; i++) {
m = {}, k = 0, hit = 0;
rows.forEach(function (x) { if (String(x.transfer_id) === String(hs[i].id)) {
k++;
m[x.product_id] = Number(x.requested_qty != null && x.requested_qty !== '' ? x.requested_qty : x.qty) || 0;
} });
items.forEach(function (x) { if (m[String(x.id)] === Number(x.qty))
hit++; });
if (k && ((hit === items.length && k === items.length) || (items.length >= 3 && hit >= items.length * 0.8)))
return [2, Object.assign({ hit: hit, lines: k }, hs[i])];
}
return [2, null];
}
});
});
}
function createTransfer(o) {
return __awaiter(this, void 0, void 0, function () {
var items, dup, _13, ago, dm, again, _a, number, hr, transfer, hq, sr, rows, colsMissing, itErr, k, ir, have0, dr, gone, res, OUT, RAISE, dead, n, it, want, take, okm, why, have, _14, up, _15, mv, w, mark, marked, j, pr, c2, tr, hp;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
o = o || {};
items = (o.items || []).filter(function (i) { return i && i.id; });
if (!o.from || !o.to)
return [2, { ok: false, error: 'اختر الفرعين' }];
if (o.from === o.to)
return [2, { ok: false, error: 'الفرعان متطابقان' }];
if (!items.length)
return [2, { ok: false, error: 'ما في بنود' }];
if (items.some(function (i) { return !(Number(i.qty) > 0); }))
return [2, { ok: false, error: 'كمية غير صالحة' }];
if (!o.creator)
return [2, { ok: false, error: 'اسم المنشئ ناقص' }];
if (!!o.allowDuplicate) return [3, 8];
dup = null;
_b.label = 1;
case 1:
_b.trys.push([1, 3, , 4]);
return [4, sameTransfer(o, items)];
case 2:
dup = _b.sent();
return [3, 4];
case 3:
_13 = _b.sent();
return [3, 4];
case 4:
if (!dup) return [3, 8];
ago = Math.max(0, Math.round((Date.now() - new Date(dup.created_at).getTime()) / 60000));
dm = 'فاتورة نقل بنفس البنود موجودة: ' + dup.transfer_number + ' (من ' + (ago < 60 ? ago + ' دقيقة' : Math.round(ago / 60) + ' ساعة') + (dup.created_by ? ' · ' + dup.created_by : '') + ')\n' +
dup.hit + ' من ' + items.length + ' صنف بنفس الكمّية ومن نفس الفرع لنفس الوجهة.\n\nإذا كمّلت، البضاعة بتنخصم من المصدر مرّة تانية.';
if (!global.GMTAsk) return [3, 6];
return [4, GMTAsk.confirm(dm, { title: '⚠️ نفس النقل مرّتين؟', okText: 'نقلة تانية مقصودة — كمّل', cancelText: 'لا — وقّف' })];
case 5:
_a = _b.sent();
return [3, 7];
case 6:
_a = false;
_b.label = 7;
case 7:
again = _a;
if (!again)
return [2, { ok: false, duplicate: dup, error: 'وقف: نفس الفاتورة موجودة برقم ' + dup.transfer_number + ' — ما انخصم شي' }];
_b.label = 8;
case 8: return [4, newTransferNumber()];
case 9:
number = _b.sent();
return [4, rest('POST', 'branch_stock_transfers?select=*', {
transfer_number: number,
from_branch: o.from, from_branch_name: o.fromName || o.from,
to_branch: o.to, to_branch_name: o.toName || o.to,
status: 'pending', created_by: o.creator, is_locked: true, title: o.title || null
}, 'return=representation')];
case 10:
hr = _b.sent();
transfer = hr.ok && Array.isArray(hr.data) && hr.data[0];
if (!(!transfer && lost(hr))) return [3, 12];
return [4, retryGet('branch_stock_transfers?transfer_number=eq.' + encodeURIComponent(number) + '&created_by=eq.' + encodeURIComponent(o.creator) + '&select=*&limit=1')];
case 11:
hq = _b.sent();
transfer = hq && hq[0];
_b.label = 12;
case 12:
if (!transfer)
return [2, { ok: false, error: 'فشل إنشاء الفاتورة: ' + errOf(hr) }];
if (!(transfer.created_at && !transfer.sent_at)) return [3, 14];
return [4, rest('PATCH', 'branch_stock_transfers?id=eq.' + transfer.id, { sent_at: transfer.created_at }, 'return=minimal')];
case 13:
sr = _b.sent();
if (sr.ok)
transfer.sent_at = transfer.created_at;
_b.label = 14;
case 14:
rows = items.map(function (i) {
return { transfer_id: transfer.id, product_id: i.id, product_name: i.name,
barcode: i.barcode || null, image_url: i.image_url || null,
qty: Number(i.qty), requested_qty: Number(i.qty), unit_cost: Number(i.unit_cost) || 0, sale_price: Number(i.sale_price) || 0 };
});
colsMissing = false, itErr = null;
k = 0;
_b.label = 15;
case 15:
if (!(k < 4)) return [3, 20];
return [4, rest('POST', 'stock_transfer_items', rows, 'return=minimal')];
case 16:
ir = _b.sent();
if (ir.ok) {
itErr = null;
return [3, 20];
}
if (!lost(ir)) return [3, 18];
return [4, retryGet('stock_transfer_items?transfer_id=eq.' + transfer.id + '&select=id&limit=1000')];
case 17:
have0 = _b.sent();
if (have0 && have0.length === rows.length) {
itErr = null;
return [3, 20];
}
if (have0 && !have0.length && k < 3) {
itErr = errOf(ir);
return [3, 19];
}
_b.label = 18;
case 18:
itErr = errOf(ir);
if (colOf(ir.text) === 'requested_qty') {
rows.forEach(function (r) { delete r.requested_qty; });
colsMissing = true;
return [3, 19];
}
return [3, 20];
case 19:
k++;
return [3, 15];
case 20:
if (!itErr) return [3, 22];
return [4, rest('DELETE', 'branch_stock_transfers?id=eq.' + transfer.id, null, 'return=representation')];
case 21:
dr = _b.sent();
gone = dr.ok && Array.isArray(dr.data) && dr.data.length > 0;
return [2, { ok: false, transfer: gone ? null : transfer, rolledBack: gone,
error: 'تعذّر حفظ بنود الفاتورة (' + itErr + ')' + (gone ? ' — أُلغيت الفاتورة ولم يُخصم شيء' : ' — ⛔ تعذّر إلغاء رأس الفاتورة #' + transfer.transfer_number) }];
case 22:
res = { ok: true, transfer: transfer, colsMissing: colsMissing, moved: [], failedItems: [], failWhy: [],
markFail: [], transitFail: [], usedFallback: false, raisedTotal: 0, unknown: [], interrupted: false };
OUT = { src: 'transfer_out', ref: transfer.transfer_number || number, doc: transfer.id }, RAISE = { src: 'correction', ref: 'RAISE:' + (transfer.transfer_number || number) };
dead = 0;
openSet(transfer.id, transfer.transfer_number || number);
n = 0;
_b.label = 23;
case 23:
if (!(n < items.length)) return [3, 47];
openSet(transfer.id, transfer.transfer_number || number);
it = items[n], want = Number(it.qty), take = want, why = '';
if (dead >= 2) {
res.interrupted = true;
res.failedItems.push(it.name);
res.failWhy.push('انقطع الاتصال قبل ما ينخصم');
res.markFail.push(it.name);
return [3, 46];
}
if (o.onProgress) {
try {
o.onProgress(n + 1, items.length);
}
catch (_) { }
}
if (!(n % 10 === 9)) return [3, 25];
return [4, new Promise(function (r) { setTimeout(r, 0); })];
case 24:
_b.sent();
_b.label = 25;
case 25:
have = null;
_b.label = 26;
case 26:
_b.trys.push([26, 28, , 29]);
return [4, readQty(it.id, o.from)];
case 27:
have = _b.sent();
return [3, 29];
case 28:
_14 = _b.sent();
return [3, 29];
case 29:
if (!(o.raise && have !== null && want > have)) return [3, 36];
return [4, move('add', it.id, o.from, want - have, RAISE)];
case 30:
up = _b.sent();
if (!up.ok) return [3, 36];
res.raisedTotal += (want - have);
_b.label = 31;
case 31:
_b.trys.push([31, 34, , 35]);
if (!global.GMTAudit) return [3, 33];
return [4, GMTAudit.log({ action: 'branch_stock_raised', entity: 'products', entityId: it.id, entityName: it.name,
reason: 'ن٩ · رُفع مخزون المصدر (' + o.from + ') من ' + have + ' إلى ' + want + ' بموافقتك قبل النقل' })];
case 32:
_b.sent();
_b.label = 33;
case 33: return [3, 35];
case 34:
_15 = _b.sent();
return [3, 35];
case 35:
have = want;
_b.label = 36;
case 36:
if (have !== null && have < want)
take = colsMissing ? 0 : Math.max(0, have);
if (!(take <= 0)) return [3, 37];
okm = false;
take = 0;
why = 'لا مخزون كافٍ في المصدر (المتاح ' + (have === null ? '؟' : have) + ' والمطلوب ' + want + ')';
return [3, 39];
case 37: return [4, move('deduct', it.id, o.from, take, OUT)];
case 38:
mv = _b.sent();
if (mv.unknown)
res.unknown.push(it.name);
dead = (mv.unknown || mv.net) ? dead + 1 : 0;
if (mv.ok && mv.path === 'fallback')
res.usedFallback = true;
okm = !!mv.ok;
if (!mv.ok) {
why = mv.error || 'تعذّرت الحركة';
take = 0;
}
_b.label = 39;
case 39:
if (!(!okm || take < want)) return [3, 44];
res.failedItems.push(take > 0 ? (it.name + ' (' + take + ' من ' + want + ')') : it.name);
w = why || 'الرصيد لا يكفي كاملاً';
res.failWhy.push(String(w).slice(0, 160));
mark = { qty: take, requested_qty: want, deduction_failed: true, failed_reason: String(w).slice(0, 160) }, marked = false;
j = 0;
_b.label = 40;
case 40:
if (!(j < 5 && !marked)) return [3, 43];
return [4, rest('PATCH', 'stock_transfer_items?transfer_id=eq.' + transfer.id + '&product_id=eq.' + encodeURIComponent(it.id), mark, 'return=representation')];
case 41:
pr = _b.sent();
if (pr.ok) {
marked = Array.isArray(pr.data) && pr.data.length > 0;
return [3, 43];
}
c2 = colOf(pr.text);
if (c2 && (c2 in mark)) {
if (c2 === 'requested_qty' && take > 0) {
mark.qty = want;
take = 0;
}
delete mark[c2];
return [3, 42];
}
return [3, 43];
case 42:
j++;
return [3, 40];
case 43:
if (!marked)
res.markFail.push(it.name);
if (take <= 0)
return [3, 46];
_b.label = 44;
case 44: return [4, transit(it.id, o.to, take)];
case 45:
tr = _b.sent();
if (!tr.ok)
res.transitFail.push(it.name);
res.moved.push({ id: it.id, name: it.name, take: take, in_transit: tr.ok ? tr.in_transit : null });
_b.label = 46;
case 46:
n++;
return [3, 23];
case 47:
if (!res.failedItems.length) return [3, 49];
return [4, rest('PATCH', 'branch_stock_transfers?id=eq.' + transfer.id, {
status: 'needs_settlement',
note: 'تعذّر خصم ' + res.failedItems.length + ' صنف: ' + res.failedItems.map(function (x) { return x.replace(/\s*\(\d+ من \d+\)$/, ''); }).join('، ')
}, 'return=representation')];
case 48:
hp = _b.sent();
res.settleMarked = hp.ok && Array.isArray(hp.data) && hp.data.length > 0;
_b.label = 49;
case 49:
if (!res.interrupted && !res.markFail.length && (!res.failedItems.length || res.settleMarked))
openDel(transfer.id);
else
openSet(transfer.id, transfer.transfer_number || number, 0);
return [2, res];
}
});
});
}
var OPEN_KEY = 'gmt_st_open';
function openRead() { try {
var o = JSON.parse(localStorage.getItem(OPEN_KEY) || '{}');
return o && typeof o === 'object' ? o : {};
}
catch (_) {
return {};
} }
function openWrite(o) { try {
if (Object.keys(o).length)
localStorage.setItem(OPEN_KEY, JSON.stringify(o));
else
localStorage.removeItem(OPEN_KEY);
}
catch (_) { } }
function openSet(id, num, at) { var o = openRead(); o[id] = { num: num, t: at == null ? Date.now() : at }; openWrite(o); }
function openDel(id) { var o = openRead(); delete o[id]; openWrite(o); }
function verifyCreated(id) {
return __awaiter(this, void 0, void 0, function () {
var h, t, ir, L, left, bad, strange, ids, i, it, q, need, got, w, hp;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, rest('GET', 'branch_stock_transfers?id=eq.' + encodeURIComponent(id) + '&select=*&limit=1')];
case 1:
h = _a.sent();
if (!h.ok || !Array.isArray(h.data))
return [2, { ok: false }];
t = h.data[0];
if (!t || ['pending', 'needs_settlement'].indexOf(t.status) < 0 || PSEUDO[t.from_branch])
return [2, { ok: true, skip: true }];
return [4, rest('GET', 'stock_transfer_items?transfer_id=eq.' + encodeURIComponent(id) + '&select=*&limit=1000')];
case 2:
ir = _a.sent();
return [4, ledgerOf(t)];
case 3:
L = _a.sent();
if (!ir.ok || !Array.isArray(ir.data) || !L.ok)
return [2, { ok: false }];
if (!L.fresh)
return [2, { ok: true, skip: true }];
left = {}, bad = [], strange = 0, ids = sumBy(ir.data);
Object.keys(ids).forEach(function (p) { left[p] = -netOf(L, t.from_branch, p); });
Object.keys(L.map[t.from_branch] || {}).forEach(function (p) { if (!(p in ids))
strange += Math.max(0, -netOf(L, t.from_branch, p)); });
i = 0;
_a.label = 4;
case 4:
if (!(i < ir.data.length)) return [3, 7];
it = ir.data[i], q = Number(it.qty) || 0, need = Math.max(q, Number(it.requested_qty) || 0);
if (!it.product_id)
return [3, 6];
if (left[it.product_id] >= q) {
left[it.product_id] -= q;
if (it.deduction_failed)
bad.push(it.product_name || '');
return [3, 6];
}
if (strange >= q) {
strange -= q;
return [3, 6];
}
got = Math.max(0, left[it.product_id]);
left[it.product_id] = 0;
return [4, rest('PATCH', 'stock_transfer_items?id=eq.' + encodeURIComponent(it.id) + '&qty=eq.' + q, { qty: got, requested_qty: need, deduction_failed: true, failed_reason: 'انقطع الإنشاء: انخصم من المصدر ' + got + ' من ' + need }, 'return=representation')];
case 5:
w = _a.sent();
if (!w.ok || !Array.isArray(w.data) || !w.data.length)
return [2, { ok: false }];
bad.push(it.product_name || '');
_a.label = 6;
case 6:
i++;
return [3, 4];
case 7:
if (!bad.length) return [3, 9];
return [4, rest('PATCH', 'branch_stock_transfers?id=eq.' + encodeURIComponent(id) + '&status=in.(pending,needs_settlement)', { status: 'needs_settlement', note: 'تعذّر خصم ' + bad.length + ' صنف: ' + bad.join('، ') }, 'return=representation')];
case 8:
hp = _a.sent();
if (!hp.ok)
return [2, { ok: false }];
_a.label = 9;
case 9: return [2, { ok: true, bad: bad.length, total: ir.data.length, number: t.transfer_number }];
}
});
});
}
var resuming = false;
function resumeBroken(minAge) {
return __awaiter(this, void 0, void 0, function () {
var out, o, age, _a, _b, _c, _i, id, v, _16;
return __generator(this, function (_d) {
switch (_d.label) {
case 0:
if (typeof minAge !== 'number')
minAge = null;
if (resuming)
return [2, []];
resuming = true;
out = [];
_d.label = 1;
case 1:
_d.trys.push([1, , 9, 10]);
o = openRead(), age = minAge == null ? 90000 : minAge;
_a = o;
_b = [];
for (_c in _a)
_b.push(_c);
_i = 0;
_d.label = 2;
case 2:
if (!(_i < _b.length)) return [3, 8];
_c = _b[_i];
if (!(_c in _a)) return [3, 7];
id = _c;
if (Date.now() - (Number(o[id].t) || 0) < age)
return [3, 7];
v = null;
_d.label = 3;
case 3:
_d.trys.push([3, 5, , 6]);
return [4, verifyCreated(id)];
case 4:
v = _d.sent();
return [3, 6];
case 5:
_16 = _d.sent();
return [3, 6];
case 6:
if (!v || !v.ok)
return [3, 7];
openDel(id);
out.push(v);
if (v.bad)
try {
(global.showToast || function () { })('⚠️ فاتورة النقل ' + v.number + ' وقفت بنصّ الحفظ: ' + v.bad + ' من ' + v.total + ' صنف ما انخصموا — صارت «تحتاج تسوية» بفواتير النقل', 'error');
}
catch (_) { }
_d.label = 7;
case 7:
_i++;
return [3, 2];
case 8: return [3, 10];
case 9:
resuming = false;
return [7];
case 10: return [2, out];
}
});
});
}
try {
if (Object.keys(openRead()).length)
setTimeout(function () { resumeBroken(); }, 8000);
global.addEventListener('online', function () { if (Object.keys(openRead()).length) {
setTimeout(resumeBroken, 4000);
setTimeout(resumeBroken, 95000);
} });
}
catch (_) { }
function editTransfer(o) {
return __awaiter(this, void 0, void 0, function () {
var items, pre, prev, isDraft, reason, lk, t, unlock, ir, old, nw, sameFrom, sameTo, plan, keys, done, fail, i, s, tr, have, _17, mv, j, d, _18, nm, rowErr, writeRow, a, k2, n2, o2, keep, pr, b, row, po, c, dl, baseNote, hd, hr, ht, movesN, closed, _19;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
o = o || {};
items = (o.items || []).filter(function (i) { return i && i.id && Number(i.qty) > 0; });
if (!o.id)
return [2, { ok: false, error: 'ما في فاتورة' }];
if (!o.from || !o.to || o.from === o.to)
return [2, { ok: false, error: 'الفرعان غلط' }];
if (!items.length)
return [2, { ok: false, error: 'ما في بنود — إذا بدّك تلغيها استعمل «إلغاء»' }];
return [4, rest('GET', 'branch_stock_transfers?id=eq.' + o.id + '&select=status&limit=1')];
case 1:
pre = _a.sent();
prev = pre.ok && Array.isArray(pre.data) && pre.data[0] && pre.data[0].status;
if (['pending', 'needs_settlement', 'draft'].indexOf(prev) < 0)
return [2, { ok: false, error: 'الفاتورة مو قابلة للتعديل بمكانها (حالتها: ' + (prev || '؟') + ') — ما انلمس شي' }];
isDraft = prev === 'draft';
reason = String(o.reason || '').trim();
if (!isDraft && reason.length < 3)
return [2, { ok: false, error: 'سبب التعديل إجباري (٣ أحرف على الأقل) — ما انلمس شي' }];
return [4, rest('PATCH', 'branch_stock_transfers?id=eq.' + o.id + '&status=eq.' + prev, { status: 'reopening' }, 'return=representation')];
case 2:
lk = _a.sent();
t = lk.ok && Array.isArray(lk.data) && lk.data[0];
if (!t)
return [2, { ok: false, error: 'الفاتورة تغيّرت حالتها أو عم تتعدّل هلّق — ما انلمس شي' }];
unlock = function () { return rest('PATCH', 'branch_stock_transfers?id=eq.' + o.id + '&status=eq.reopening', { status: prev }, 'return=minimal'); };
return [4, rest('GET', 'stock_transfer_items?transfer_id=eq.' + o.id + '&select=*')];
case 3:
ir = _a.sent();
if (!(!ir.ok || !Array.isArray(ir.data))) return [3, 5];
return [4, unlock()];
case 4:
_a.sent();
return [2, { ok: false, error: 'تعذّر قراءة البنود' }];
case 5:
old = {};
ir.data.forEach(function (r) { var k = String(r.product_id); old[k] = old[k] || { rows: [], qty: 0 }; old[k].rows.push(r); old[k].qty += Number(r.qty) || 0; });
nw = {};
items.forEach(function (i) { var k = String(i.id); nw[k] = nw[k] ? Object.assign(nw[k], { qty: nw[k].qty + Number(i.qty) }) : Object.assign({}, i, { qty: Number(i.qty) }); });
sameFrom = o.from === t.from_branch, sameTo = o.to === t.to_branch;
plan = [];
keys = Object.keys(old).concat(Object.keys(nw).filter(function (k) { return !old[k]; }));
keys.forEach(function (k) {
var oq = old[k] ? old[k].qty : 0, nq = nw[k] ? nw[k].qty : 0;
if (sameFrom) {
if (nq > oq)
plan.push(['deduct', k, o.from, nq - oq]);
else if (oq > nq)
plan.push(['add', k, o.from, oq - nq]);
}
else {
if (oq > 0)
plan.push(['add', k, t.from_branch, oq]);
if (nq > 0)
plan.push(['deduct', k, o.from, nq]);
}
if (sameTo) {
if (nq !== oq)
plan.push(['transit', k, o.to, nq - oq]);
}
else {
if (oq > 0)
plan.push(['transit', k, t.to_branch, -oq]);
if (nq > 0)
plan.push(['transit', k, o.to, nq]);
}
});
plan.sort(function (a, b) { var r = { add: 0, deduct: 1, transit: 2 }; return r[a[0]] - r[b[0]]; });
if (isDraft)
plan = [];
FLOW = { src: { deduct: 'transfer_out', add: 'transfer_in' }, ref: 'EDIT:' + o.id, doc: 'EDIT:' + o.id + ':' + newOp() };
done = [], fail = null;
i = 0;
_a.label = 6;
case 6:
if (!(i < plan.length)) return [3, 16];
s = plan[i];
if (!(s[0] === 'transit')) return [3, 8];
return [4, transit(s[1], s[2], s[3])];
case 7:
tr = _a.sent();
if (tr.ok)
done.push(s);
return [3, 15];
case 8:
if (!(s[0] === 'deduct')) return [3, 13];
have = null;
_a.label = 9;
case 9:
_a.trys.push([9, 11, , 12]);
return [4, readQty(s[1], s[2])];
case 10:
have = _a.sent();
return [3, 12];
case 11:
_17 = _a.sent();
return [3, 12];
case 12:
if (have !== null && have < s[3]) {
fail = { pid: s[1], error: 'المصدر ما فيه كفاية (المتاح ' + have + ' والمطلوب زيادة ' + s[3] + ')' };
return [3, 16];
}
_a.label = 13;
case 13: return [4, move(s[0], s[1], s[2], s[3])];
case 14:
mv = _a.sent();
if (mv.unknown)
return [2, { ok: false, stuck: true, error: 'انقطع الاتصال بنصّ التعديل — الفاتورة ضلّت «قيد التعديل». لمّا يرجع النت افتح «تسوية معلّقة» واكبس «فكّ العالقة»: بيرجّع مخزون المصدر مطابق لبنودها' }];
if (!mv.ok) {
fail = { pid: s[1], error: mv.error || 'تعذّرت الحركة' };
return [3, 16];
}
done.push(s);
_a.label = 15;
case 15:
i++;
return [3, 6];
case 16:
if (!fail) return [3, 27];
j = done.length - 1;
_a.label = 17;
case 17:
if (!(j >= 0)) return [3, 25];
d = done[j];
_a.label = 18;
case 18:
_a.trys.push([18, 23, , 24]);
if (!(d[0] === 'transit')) return [3, 20];
return [4, transit(d[1], d[2], -d[3])];
case 19:
_a.sent();
return [3, 22];
case 20: return [4, move(d[0] === 'add' ? 'deduct' : 'add', d[1], d[2], d[3])];
case 21:
_a.sent();
_a.label = 22;
case 22: return [3, 24];
case 23:
_18 = _a.sent();
return [3, 24];
case 24:
j--;
return [3, 17];
case 25: return [4, unlock()];
case 26:
_a.sent();
nm = (nw[fail.pid] || {}).name || ((old[fail.pid] || { rows: [{}] }).rows[0].product_name) || fail.pid;
return [2, { ok: false, error: '«' + nm + '»: ' + fail.error + ' — رجّعت كلّ شي متل ما كان' }];
case 27:
rowErr = [];
writeRow = function (method, path, body) {
return __awaiter(this, void 0, void 0, function () {
var r, tries, cc;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, rest(method, path, body, 'return=representation')];
case 1:
r = _a.sent();
tries = 0;
_a.label = 2;
case 2:
if (!(!r.ok && tries < 3)) return [3, 5];
cc = colOf(r.text);
if (!cc || cc === 'qty' || !(cc in body))
return [3, 5];
delete body[cc];
return [4, rest(method, path, body, 'return=representation')];
case 3:
r = _a.sent();
_a.label = 4;
case 4:
tries++;
return [3, 2];
case 5: return [2, r];
}
});
});
};
a = 0;
_a.label = 28;
case 28:
if (!(a < keys.length)) return [3, 41];
k2 = keys[a], n2 = nw[k2], o2 = old[k2];
if (!(o2 && n2)) return [3, 34];
keep = o2.rows[0];
return [4, writeRow('PATCH', 'stock_transfer_items?id=eq.' + keep.id, { qty: n2.qty, requested_qty: n2.qty, deduction_failed: false })];
case 29:
pr = _a.sent();
if (!pr.ok)
rowErr.push(n2.name);
b = 1;
_a.label = 30;
case 30:
if (!(b < o2.rows.length)) return [3, 33];
return [4, rest('DELETE', 'stock_transfer_items?id=eq.' + o2.rows[b].id, null, 'return=minimal')];
case 31:
_a.sent();
_a.label = 32;
case 32:
b++;
return [3, 30];
case 33: return [3, 40];
case 34:
if (!n2) return [3, 36];
row = { transfer_id: o.id, product_id: n2.id, product_name: n2.name, barcode: n2.barcode || null, image_url: n2.image_url || null,
qty: n2.qty, requested_qty: n2.qty, deduction_failed: false, unit_cost: Number(n2.unit_cost) || 0, sale_price: Number(n2.sale_price) || 0 };
return [4, writeRow('POST', 'stock_transfer_items', row)];
case 35:
po = _a.sent();
if (!po.ok)
rowErr.push(n2.name);
return [3, 40];
case 36:
c = 0;
_a.label = 37;
case 37:
if (!(c < o2.rows.length)) return [3, 40];
return [4, rest('DELETE', 'stock_transfer_items?id=eq.' + o2.rows[c].id, null, 'return=minimal')];
case 38:
dl = _a.sent();
if (!dl.ok)
rowErr.push(o2.rows[c].product_name);
_a.label = 39;
case 39:
c++;
return [3, 37];
case 40:
a++;
return [3, 28];
case 41:
baseNote = String(t.note || '').replace(/تعذّر خصم\s*\d+\s*صنف\s*:\s*.+$/, '').replace(/\s*\|\s*$/, '').trim();
hd = { status: isDraft ? 'draft' : 'pending', from_branch: o.from, from_branch_name: o.fromName || o.from, to_branch: o.to, to_branch_name: o.toName || o.to,
note: (baseNote ? baseNote + ' | ' : '') + 'عُدّلت بمكانها ' + new Date().toLocaleString('ar-SY') + (o.by ? ' — ' + o.by : '') + (reason ? ' — السبب: ' + reason : '') };
if (o.title !== undefined)
hd.title = o.title || null;
hr = null;
ht = 0;
_a.label = 42;
case 42:
if (!(ht < 3)) return [3, 45];
return [4, rest('PATCH', 'branch_stock_transfers?id=eq.' + o.id + '&status=eq.reopening', hd, 'return=representation')];
case 43:
hr = _a.sent();
if (hr.ok && Array.isArray(hr.data) && hr.data[0])
return [3, 45];
_a.label = 44;
case 44:
ht++;
return [3, 42];
case 45:
movesN = plan.filter(function (x) { return x[0] !== 'transit'; }).length;
closed = !!(hr && hr.ok && Array.isArray(hr.data) && hr.data[0]);
_a.label = 46;
case 46:
_a.trys.push([46, 49, , 50]);
if (!global.GMTAudit) return [3, 48];
return [4, GMTAudit.log({ action: 'transfer_edit_inplace', entity: 'branch_stock_transfers', entityId: o.id, entityName: t.transfer_number,
oldValue: t.from_branch + '→' + t.to_branch + ' (' + prev + ')', newValue: o.from + '→' + o.to + (closed ? '' : ' (الختم تعثّر)'),
reason: 'INV-F35 · تعديل بمكانها' + (reason ? ' — ' + reason : '') + ' · ' + movesN + ' حركة مخزون (الفرق بس)' })];
case 47:
_a.sent();
_a.label = 48;
case 48: return [3, 50];
case 49:
_19 = _a.sent();
return [3, 50];
case 50:
if (!closed)
return [2, { ok: false, stuck: true, error: 'انكتبت الحركات والبنود لكن تعذّر ختم الفاتورة (ضلّت «قيد التعديل») — لا تعدّلها مرّة ثانية؛ استعمل «فكّ العالقة» من قائمة الفواتير' }];
return [2, { ok: true, transfer: hr.data[0], prev: prev, moves: movesN, rowErr: rowErr }];
}
});
});
}
function flowed(fn) { return function () {
var arguments_1 = arguments;
return __awaiter(this, void 0, void 0, function () { return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, , 2, 3]);
return [4, fn.apply(this, arguments_1)];
case 1: return [2, _a.sent()];
case 2:
FLOW = null;
return [7];
case 3: return [2];
}
}); });
}; }
global.GMTStock = {
newTransferNumber: newTransferNumber,
move: function (k, p, b, q, ctx) { FLOW = null; return move(k, p, b, q, ctx); },
resumeBroken: resumeBroken,
outExtra: outExtra,
unstickPlan: unstickPlan,
transfer: flowed(transfer),
receiveTransfer: flowed(receiveTransfer),
splitFailed: flowed(splitFailed),
rebuild: flowed(rebuild),
isRebuild: isRebuild,
REBUILD_TITLE: REBUILD_TITLE,
itemReceived: itemReceived,
readQty: readQty,
createTransfer: function (o) { FLOW = null; return createTransfer(o); },
editTransfer: flowed(function (o) { FLOW = null; return editTransfer(o); }),
transit: transit,
rpcMissing: function () { return rpcMissing; },
usedFallback: function () { return usedFallback; },
probe: function () {
return __awaiter(this, void 0, void 0, function () {
var r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, rpc('deduct_branch_stock', {
p_product_id: '00000000-0000-0000-0000-000000000000',
p_branch_key: '__probe__', p_qty: 0
})];
case 1:
r = _a.sent();
rpcMissing = !!r.missing;
return [2, { missing: !!r.missing, error: r.error || '' }];
}
});
});
}
};
})(window);
