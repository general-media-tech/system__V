(function (global) {
'use strict';
var doc = global.document;
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function n2(v) { var x = Number(v); return isFinite(x) ? Math.round(x * 100) / 100 : 0; }
function norm(p) { return (global.GMTPhone && global.GMTPhone.norm) ? global.GMTPhone.norm(p) : String(p || '').replace(/\D/g, '').replace(/^(00963|963|0)/, ''); }
function usdOf(r) {
var a = Number(r.amount) || 0, cur = String(r.currency || 'USD').toUpperCase();
if (cur === 'USD')
return a;
var x = Number(r.exchange_rate) || ((window.GMTFx && GMTFx.rateFor) ? GMTFx.rateFor(r) : 0) || 0;
return x > 0 ? a / x : 0;
}
function statement(invoices, receipts) {
var inv = (invoices || []).filter(function (i) { return i && !i.is_refund; });
var byId = {};
inv.forEach(function (i) { byId[String(i.id)] = i; });
var alloc = {};
(receipts || []).filter(function (r) { return r && !r.voided; }).forEach(function (r) {
(Array.isArray(r.allocations) ? r.allocations : []).forEach(function (a) { if (a && a.invoice_id != null)
alloc[String(a.invoice_id)] = n2((alloc[String(a.invoice_id)] || 0) + Number(a.amount || 0)); });
});
var rows = [];
inv.forEach(function (i) {
var rem = n2(n2(i.remaining_amount) + (alloc[String(i.id)] || 0));
if (rem > 0)
rows.push({ at: i.created_at, kind: 'inv', ref: i.inv_number || i.invoice_number || String(i.id).slice(0, 8), id: i.id,
text: 'فاتورة ' + (i.sale_type || '') + ' · المجموع ' + n2(i.total) + '$ · المدفوع ' + n2(i.paid_amount) + '$', debit: rem, credit: 0 });
});
(invoices || []).filter(function (i) { return i && i.is_refund && i.original_invoice_id && byId[String(i.original_invoice_id)]; }).forEach(function (r) {
var o = byId[String(r.original_invoice_id)], cap = n2(o.remaining_amount), amt = Math.min(Math.abs(n2(r.total)), cap);
if (amt > 0)
rows.push({ at: r.created_at, kind: 'ret', ref: r.inv_number || String(r.id).slice(0, 8), id: r.id, text: 'مرتجع على الفاتورة ' + (o.inv_number || ''), debit: 0, credit: n2(amt) });
});
(receipts || []).filter(function (r) { return r && !r.voided; }).forEach(function (r) {
var u = n2(usdOf(r)), cur = String(r.currency || 'USD').toUpperCase();
rows.push({ at: r.created_at, kind: 'rcpt', ref: 'سند', id: r.id,
text: 'قبض ' + ({ cash: 'نقداً', transfer: 'حوالة', other: '' }[r.method] || r.method || '') + (cur !== 'USD' ? ' · ' + n2(r.amount) + ' ' + cur + ' بسعر ' + r.exchange_rate : '') + (r.note ? ' · ' + r.note : '') + (r.received_by ? ' · ' + r.received_by : ''),
debit: 0, credit: u });
});
rows.sort(function (a, b) { return new Date(a.at || 0) - new Date(b.at || 0); });
var bal = 0, debit = 0, credit = 0;
rows.forEach(function (r) { bal = n2(bal + r.debit - r.credit); debit = n2(debit + r.debit); credit = n2(credit + r.credit); r.balance = bal; });
return { rows: rows, balance: bal, debit: debit, credit: credit };
}
function db() {
var D = global.GMT_DB || {}, M = D.MAIN || {};
var url = M.url || global.SUPABASE_URL || (global.CONFIG && global.CONFIG.SUPABASE_URL) || '';
var key = M.key || global.SUPABASE_ANON_KEY || (global.CONFIG && global.CONFIG.SUPABASE_KEY) || '';
return { url: url, key: key };
}
function rest(method, path, body, prefer) {
return __awaiter(this, void 0, void 0, function () {
var d, h, r, t, _1, tx;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
d = db();
if (!d.url)
throw new Error('لا اتصال بالقاعدة');
h = { apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json' };
if (prefer)
h.Prefer = prefer;
return [4, fetch(d.url + '/rest/v1/' + path, { method: method, headers: h, body: body == null ? undefined : JSON.stringify(body) })];
case 1:
r = _a.sent();
if (!!r.ok) return [3, 6];
t = '';
_a.label = 2;
case 2:
_a.trys.push([2, 4, , 5]);
return [4, r.text()];
case 3:
t = _a.sent();
return [3, 5];
case 4:
_1 = _a.sent();
return [3, 5];
case 5: throw new Error('HTTP ' + r.status + (t ? ': ' + t.slice(0, 160) : ''));
case 6:
if (r.status === 204)
return [2, null];
return [4, r.text()];
case 7:
tx = _a.sent();
return [2, tx ? JSON.parse(tx) : null];
}
});
});
}
function load(c) {
return __awaiter(this, void 0, void 0, function () {
var keys, invoices, seen, n, pat, part, receipts, _a;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
keys = [c && c.phone, c && c.phone2].map(function (p) { return p ? norm(p) : ''; }).filter(function (k, i, a) { return k.length >= 6 && a.indexOf(k) === i; });
invoices = [], seen = {};
n = 0;
_b.label = 1;
case 1:
if (!(n < keys.length)) return [3, 4];
pat = '*' + keys[n].split('').join('*');
return [4, rest('GET', 'invoices?customer_phone=ilike.' + encodeURIComponent(pat) + '&select=id,inv_number,invoice_number,created_at,total,paid_amount,remaining_amount,payment_status,sale_type,is_refund,original_invoice_id,branch_key,branch_name,items_json,customer_name,customer_phone&order=created_at.asc&limit=2000')];
case 2:
part = ((_b.sent()) || []);
part.filter(function (i) { return norm(i.customer_phone) === keys[n] && !seen[i.id]; }).forEach(function (i) { seen[i.id] = 1; invoices.push(i); });
_b.label = 3;
case 3:
n++;
return [3, 1];
case 4:
if (keys.length > 1)
invoices.sort(function (a, b) { return new Date(a.created_at || 0) - new Date(b.created_at || 0); });
if (!(c && c.id)) return [3, 6];
return [4, rest('GET', 'gmt_receipts?customer_id=eq.' + encodeURIComponent(c.id) + '&order=created_at.asc&limit=2000')];
case 5:
_a = ((_b.sent()) || []);
return [3, 7];
case 6:
_a = [];
_b.label = 7;
case 7:
receipts = _a;
return [2, { invoices: invoices, receipts: receipts, st: statement(invoices, receipts) }];
}
});
});
}
function balance(c) {
return __awaiter(this, void 0, void 0, function () { var _2; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 2, , 3]);
return [4, load(c)];
case 1: return [2, (_a.sent()).st.balance];
case 2:
_2 = _a.sent();
return [2, null];
case 3: return [2];
}
}); });
}
function who() { try {
return (global.GMTRole && GMTRole.name && GMTRole.name()) || localStorage.getItem('gmt_operator_name') || 'الأدمن';
}
catch (_) {
return 'الأدمن';
} }
function freeComm(id, no) {
return __awaiter(this, void 0, void 0, function () {
var t, e_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
t = 0;
_a.label = 1;
case 1:
if (!(t < 3)) return [3, 9];
_a.label = 2;
case 2:
_a.trys.push([2, 4, , 8]);
return [4, rest('PATCH', 'invoice_commissions?invoice_id=eq.' + encodeURIComponent(id) + '&awaiting_collection=eq.true', { awaiting_collection: false }, 'return=minimal')];
case 3:
_a.sent();
return [2, true];
case 4:
e_1 = _a.sent();
if (!(t === 2)) return [3, 5];
console.warn('[comm]', e_1 && e_1.message);
if (global.GMTAsk && GMTAsk.alert)
GMTAsk.alert('⚠️ الفاتورة ' + (no || '') + ' انسدّت، بس عمولة الموظّف ما تحرّرت (النت قطع).\nحرّرها يدوياً من إدارة نقطة البيع ← العمولات.', { title: 'عمولة ما تحرّرت' });
return [3, 7];
case 5: return [4, new Promise(function (r) { setTimeout(r, 700 * (t + 1)); })];
case 6:
_a.sent();
_a.label = 7;
case 7: return [3, 8];
case 8:
t++;
return [3, 1];
case 9: return [2, false];
}
});
});
}
function collectOne(id, amount) {
return __awaiter(this, void 0, void 0, function () {
var t, f, hasRem, rem, take, newRem, body, up;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
t = 0;
_a.label = 1;
case 1:
if (!(t < 3)) return [3, 7];
return [4, rest('GET', 'invoices?id=eq.' + encodeURIComponent(id) + '&select=id,inv_number,total,paid_amount,remaining_amount')];
case 2:
f = ((_a.sent()) || [])[0];
if (!f)
return [2, 0];
hasRem = f.remaining_amount != null && f.remaining_amount !== '';
rem = n2(hasRem ? Number(f.remaining_amount) : Math.max(0, (Number(f.total) || 0) - (Number(f.paid_amount) || 0)));
take = n2(Math.min(rem, amount));
if (!(take > 0.004))
return [2, 0];
newRem = n2(Math.max(0, rem - take));
body = { payment_status: newRem <= 0.004 ? 'paid' : 'partial', paid_amount: n2((Number(f.paid_amount) || 0) + take), remaining_amount: newRem };
return [4, rest('PATCH', 'invoices?id=eq.' + encodeURIComponent(id) + '&' + (hasRem ? 'remaining_amount=eq.' + f.remaining_amount : 'remaining_amount=is.null'), body, 'return=representation')];
case 3:
up = _a.sent();
if (!(up && up.length === 1)) return [3, 6];
if (!(newRem <= 0.004)) return [3, 5];
return [4, freeComm(id, f.inv_number)];
case 4:
_a.sent();
_a.label = 5;
case 5: return [2, take];
case 6:
t++;
return [3, 1];
case 7: throw new Error('الفاتورة تغيّرت أثناء التحصيل — أعد المحاولة');
}
});
});
}
function allocate(invoices, usd) {
return __awaiter(this, void 0, void 0, function () {
var open, left, out, k, got;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
open = (invoices || []).filter(function (i) { return i && !i.is_refund && n2(i.remaining_amount) > 0; })
.sort(function (a, b) { return new Date(a.created_at || 0) - new Date(b.created_at || 0); });
left = n2(usd), out = [];
k = 0;
_a.label = 1;
case 1:
if (!(k < open.length && left > 0.004)) return [3, 4];
return [4, collectOne(open[k].id, left)];
case 2:
got = _a.sent();
if (got > 0) {
out.push({ invoice_id: open[k].id, inv_number: open[k].inv_number || open[k].invoice_number || '', amount: got });
left = n2(left - got);
}
_a.label = 3;
case 3:
k++;
return [3, 1];
case 4: return [2, { allocations: out, left: left }];
}
});
});
}
function unallocate(list) {
return __awaiter(this, void 0, void 0, function () {
var k, a, amt, t, f, rem, body, up;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
k = 0;
_a.label = 1;
case 1:
if (!(k < (list || []).length)) return [3, 7];
a = list[k], amt = n2(a.amount);
if (!(amt > 0))
return [3, 6];
t = 0;
_a.label = 2;
case 2:
if (!(t < 3)) return [3, 6];
return [4, rest('GET', 'invoices?id=eq.' + encodeURIComponent(a.invoice_id) + '&select=id,paid_amount,remaining_amount')];
case 3:
f = ((_a.sent()) || [])[0];
if (!f)
return [3, 6];
rem = n2(f.remaining_amount), body = { remaining_amount: n2(rem + amt), paid_amount: n2(Math.max(0, (Number(f.paid_amount) || 0) - amt)) };
body.payment_status = body.paid_amount > 0.004 ? 'partial' : 'unpaid';
return [4, rest('PATCH', 'invoices?id=eq.' + encodeURIComponent(a.invoice_id) + '&remaining_amount=eq.' + f.remaining_amount, body, 'return=representation')];
case 4:
up = _a.sent();
if (up && up.length === 1)
return [3, 6];
_a.label = 5;
case 5:
t++;
return [3, 2];
case 6:
k++;
return [3, 1];
case 7: return [2];
}
});
});
}
function addReceipt(c, branchKey) {
return __awaiter(this, void 0, void 0, function () {
var v, row, res, rec, L, al, e_2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!global.GMTAsk)
return [2, null];
return [4, GMTAsk.form('سند قبض من «' + (c.name || '') + '» — يُنقص دينه ويدخل الصندوق.', { title: '📥 قبض دفعة', icon: 'edit', okText: 'سجّل السند',
fields: [{ k: 'amount', label: 'المبلغ', type: 'number', placeholder: '0', attrs: { 'data-fx-usd-hint': '#gcl-rc-cur', 'data-fx-rate-from': '#gcl-rc-rate' } },
{ k: 'currency', label: 'العملة', options: [{ v: 'USD', t: 'دولار $' }, { v: 'SYP', t: 'ليرة سورية S.P' }], attrs: { id: 'gcl-rc-cur' } },
{ k: 'rate', label: 'سعر الصرف (للّيرة فقط — فاضي = سعر الإدارة اليوم ' + ((window.GMTFx && GMTFx.rate && GMTFx.rate()) || window.GMT_DEFAULT_RATE || 140) + ')', type: 'number', attrs: { id: 'gcl-rc-rate' }, placeholder: 'ليرة جديدة لكلّ $ — مثلاً ' + (window.GMT_DEFAULT_RATE || 140) },
{ k: 'method', label: 'الطريقة', options: [{ v: 'cash', t: 'نقداً' }, { v: 'transfer', t: 'حوالة' }, { v: 'other', t: 'أخرى' }] },
{ k: 'note', label: 'ملاحظة', placeholder: 'اختياري' }],
submit: function (x) {
if (!(Number(x.amount) > 0))
return { error: 'اكتب مبلغاً أكبر من صفر', field: 'amount' };
if (x.currency !== 'USD' && !(Number(x.rate) > 0))
x.rate = Number(window.GMT_DEFAULT_RATE) || 0;
if (x.currency !== 'USD' && !(Number(x.rate) > 0))
return { error: 'اكتب سعر الصرف لليرة', field: 'rate' };
if (x.currency !== 'USD' && Number(x.rate) > 1000)
return { error: 'السعر بالليرة الجديدة (مثلاً 147)', field: 'rate' };
return true;
} })];
case 1:
v = _a.sent();
if (!v)
return [2, null];
row = { customer_id: c.id, customer_name: c.name || null, customer_phone: c.phone || null, amount: Number(v.amount), currency: v.currency || 'USD',
exchange_rate: v.currency !== 'USD' ? (Number(v.rate) || Number(window.GMT_DEFAULT_RATE) || null) : null, method: v.method || 'cash', note: v.note || null, branch_key: branchKey || c.branch_key || null, received_by: who(), voided: false };
return [4, rest('POST', 'gmt_receipts', row, 'return=representation')];
case 2:
res = _a.sent();
rec = res && res[0];
if (!rec) return [3, 8];
_a.label = 3;
case 3:
_a.trys.push([3, 7, , 8]);
return [4, load(c)];
case 4:
L = _a.sent();
return [4, allocate(L.invoices, usdOf(row))];
case 5:
al = _a.sent();
return [4, rest('PATCH', 'gmt_receipts?id=eq.' + encodeURIComponent(rec.id), { allocations: al.allocations }, 'return=minimal')];
case 6:
_a.sent();
rec.allocations = al.allocations;
rec.unallocated = al.left;
if (global.GMTAsk && global.GMTAsk.alert)
GMTAsk.alert('✅ السند انسجّل' + (al.allocations.length ? ' وتوزّع على ' + al.allocations.length + ' فاتورة: ' + al.allocations.map(function (a) { return (a.inv_number || '') + ' ' + a.amount + '$'; }).join(' · ') : '') +
(al.left > 0.004 ? '\nℹ️ ' + al.left + '$ زيادة عن ديونه — بتنحسب له رصيد مقدَّم' : ''), { title: 'سند قبض' });
return [3, 8];
case 7:
e_2 = _a.sent();
if (global.GMTAsk && global.GMTAsk.alert)
GMTAsk.alert('⚠️ السند انسجّل بس ما قدرنا نوزّعه على الفواتير (' + e_2.message + ') — راجع الديون', { title: 'سند قبض' });
return [3, 8];
case 8:
try {
global.GMTAudit && GMTAudit.log({ action: 'receipt_add', entity: 'gmt_receipts', entityId: String((res && res[0] && res[0].id) || ''), entityName: c.name || '', newValue: row.amount + ' ' + row.currency });
}
catch (_) { }
return [2, res && res[0]];
}
});
});
}
function voidReceipt(id) {
return __awaiter(this, void 0, void 0, function () {
var why, cur, done;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!global.GMTAsk)
return [2, false];
return [4, GMTAsk.prompt('سبب إلغاء السند (يبقى مسجَّلاً للتدقيق ولا يُحذف):', { title: 'إلغاء سند قبض', must: true, suggest: ['انسجّل بالغلط', 'مكرّر', 'المبلغ غلط', 'رجّعنا المصاري للزبون'] })];
case 1:
why = _a.sent();
if (!why || !String(why).trim())
return [2, false];
return [4, rest('GET', 'gmt_receipts?id=eq.' + encodeURIComponent(id) + '&select=id,voided,allocations')];
case 2:
cur = ((_a.sent()) || [])[0];
return [4, rest('PATCH', 'gmt_receipts?id=eq.' + encodeURIComponent(id) + '&voided=is.false', { voided: true, voided_at: new Date().toISOString(), voided_by: who(), void_reason: String(why).trim() }, 'return=representation')];
case 3:
done = _a.sent();
if (!(done && done.length && cur && Array.isArray(cur.allocations))) return [3, 5];
return [4, unallocate(cur.allocations)];
case 4:
_a.sent();
_a.label = 5;
case 5:
try {
global.GMTAudit && GMTAudit.log({ action: 'receipt_void', entity: 'gmt_receipts', entityId: String(id), reason: String(why).trim() });
}
catch (_) { }
return [2, true];
}
});
});
}
function setRegular(c) {
return __awaiter(this, void 0, void 0, function () {
var v, patch;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!global.GMTAsk)
return [2, null];
return [4, GMTAsk.form('العميل الدائم يُفتح له حساب جارٍ: فواتيره الآجلة تُسجَّل ديناً، وتقبض منه دفعات متى شاء.', { title: '⭐ عميل دائم', okText: 'احفظ',
fields: [{ k: 'reg', label: 'عميل دائم؟', options: [{ v: '1', t: 'نعم — عميل دائم بالدين' }, { v: '0', t: 'لا' }], value: c.is_regular ? '1' : '0' },
{ k: 'limit', label: 'حدّ الدين $ (اتركه فارغاً بلا حدّ)', type: 'number', value: c.credit_limit == null ? '' : c.credit_limit }] })];
case 1:
v = _a.sent();
if (!v)
return [2, null];
patch = { is_regular: v.reg === '1', credit_limit: v.limit === '' || v.limit == null ? null : Number(v.limit) };
return [4, rest('PATCH', 'gmt_customers?id=eq.' + encodeURIComponent(c.id), patch, 'return=minimal')];
case 2:
_a.sent();
Object.assign(c, patch);
return [2, patch];
}
});
});
}
var CSS = "#gacc-ov{position:fixed;top:0;right:0;bottom:0;left:0;z-index:9200;background:rgba(15,18,25,.6);display:flex;align-items:flex-start;justify-content:center;padding:14px;overflow:auto;direction:rtl;font-family:Cairo,sans-serif}" +
'#gacc-ov .bx{background:#fff;border-radius:18px;width:100%;max-width:860px;margin:auto;overflow:hidden;box-shadow:0 24px 60px rgba(2,6,23,.3)}' +
"#gacc-ov .hd{background:#0f1219;color:#fff;padding:14px 16px;border-bottom:3px solid #D5001C;display:flex;gap:10px;align-items:center;flex-wrap:wrap}\n#gacc-ov .hd>*{margin:calc(10px / 2) calc(10px / 2)}" +
'#gacc-ov .bd{padding:14px 16px}#gacc-ov table{width:100%;border-collapse:collapse;font-size:12px}#gacc-ov th{background:#f1f5f9;padding:6px;text-align:right;font-weight:900}' +
'#gacc-ov td{padding:6px;border-bottom:1px solid #f1f5f9;vertical-align:top}#gacc-ov .num{white-space:nowrap;text-align:left;direction:ltr;font-weight:800}' +
'#gacc-ov .btn{border:0;border-radius:10px;padding:7px 12px;font-family:inherit;font-weight:800;font-size:12px;cursor:pointer}' +
"#gacc-ov .k{display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));grid-gap:8px;gap:8px;margin-bottom:12px}\n@supports not (display:grid){#gacc-ov .k>*{box-sizing:border-box;-webkit-flex:1 1 130px;flex:1 1 130px;margin:calc(8px / 2) calc(8px / 2)}}#gacc-ov .k div{background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:8px;text-align:center}" +
'#gacc-ov .k b{display:block;font-size:18px}#gacc-ov .k span{font-size:10.5px;color:#64748b;font-weight:800}';
function ensureCss() { if (!doc || doc.getElementById('gacc-css'))
return; var s = doc.createElement('style'); s.id = 'gacc-css'; s.textContent = CSS; doc.head.appendChild(s); }
function invText(i) {
var it = i.items_json;
if (typeof it === 'string') {
try {
it = JSON.parse(it);
}
catch (_) {
it = [];
}
}
return (Array.isArray(it) ? it : []).map(function (x) { return (x && (x.name || x.product_name)) || ''; }).join(' · ');
}
function open(c, opt) {
return __awaiter(this, void 0, void 0, function () {
function reload() {
return __awaiter(this, void 0, void 0, function () {
var bd, e_3, st, lim, over, paint;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
bd = doc.getElementById('gacc-bd');
if (!bd)
return [2];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, load(c)];
case 2:
data = _a.sent();
return [3, 4];
case 3:
e_3 = _a.sent();
bd.innerHTML = '<div style="color:#b91c1c;font-weight:800">تعذّر تحميل الحساب: ' + esc(e_3.message) + '</div>';
return [2];
case 4:
st = data.st, lim = c.credit_limit == null ? null : Number(c.credit_limit), over = lim != null && st.balance > lim;
bd.innerHTML =
'<div class="k">' +
'<div><span>الرصيد (عليه)</span><b data-gacc-bal style="color:' + (st.balance > 0 ? '#D5001C' : '#15803d') + '">' + st.balance.toFixed(2) + '$</b></div>' +
'<div><span>مجموع الدين</span><b>' + st.debit.toFixed(2) + '$</b></div><div><span>المقبوض</span><b>' + st.credit.toFixed(2) + '$</b></div>' +
'<div><span>حدّ الدين</span><b style="color:' + (over ? '#D5001C' : '#0f172a') + '">' + (lim == null ? '—' : lim.toFixed(2) + '$') + '</b>' + (over ? '<span style="color:#D5001C">⚠️ تجاوز الحدّ</span>' : '') + '</div>' +
'</div>' +
'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">' +
'<button class="btn" data-gacc-rcpt style="background:#15803d;color:#fff">📥 قبض دفعة</button>' +
'<button class="btn" data-gacc-reg style="background:' + (c.is_regular ? '#0f172a;color:#fff' : '#f1f5f9;color:#0f172a') + '">⭐ ' + (c.is_regular ? 'عميل دائم' : 'اجعله عميلاً دائماً') + '</button>' +
'<button class="btn" data-gacc-print style="background:#f1f5f9;color:#0f172a">🖨️ طباعة الكشف</button></div>' +
'<div style="font-size:13px;font-weight:900;margin-bottom:6px">كشف الحساب</div>' +
(st.rows.length ? '<div style="overflow-x:auto"><table data-gmt-noprint data-gmt-nosearch data-gacc-st><thead><tr><th>التاريخ</th><th>البيان</th><th>مدين</th><th>دائن</th><th>الرصيد</th><th></th></tr></thead><tbody>' +
st.rows.map(function (r) {
return '<tr data-kind="' + r.kind + '"><td style="white-space:nowrap">' + esc(r.at ? new Date(r.at).toLocaleDateString('ar-SY') : '') + '</td><td><b dir="ltr">' + esc(r.ref) + '</b> ' + esc(r.text) + '</td>' +
'<td class="num">' + (r.debit ? r.debit.toFixed(2) : '') + '</td><td class="num" style="color:#15803d">' + (r.credit ? r.credit.toFixed(2) : '') + '</td><td class="num">' + r.balance.toFixed(2) + '</td>' +
'<td>' + (r.kind === 'rcpt' ? '<button class="btn" data-gacc-void="' + esc(r.id) + '" style="background:#fef2f2;color:#b91c1c;padding:3px 8px;font-size:11px">إلغاء</button>' : '') + '</td></tr>';
}).join('') + '</tbody></table></div>' : '<div style="color:#64748b;font-weight:700;font-size:12px;padding:8px 0">لا دين ولا سندات بعد — فواتيره الآجلة والجزئية تظهر هنا ديناً، وسندات القبض تُنقصه.</div>') +
'<div style="font-size:13px;font-weight:900;margin:14px 0 6px">🔎 فواتيره (' + data.invoices.length + ')</div>' +
'<input data-gacc-q placeholder="ابحث برقم الفاتورة أو اسم منتج أو تاريخ…" style="width:100%;padding:8px 10px;border:1px solid #e2e8f0;border-radius:10px;font-family:inherit;margin-bottom:6px">' +
'<div data-gacc-invs style="max-height:260px;overflow:auto;border:1px solid #f1f5f9;border-radius:10px"></div>';
paint = function (q) {
q = String(q || '').trim().toLowerCase();
var list = data.invoices.slice().reverse().filter(function (i) {
if (!q)
return true;
return [i.inv_number, i.invoice_number, invText(i), i.created_at ? new Date(i.created_at).toLocaleDateString('ar-SY') : '', i.created_at || ''].join(' ').toLowerCase().indexOf(q) >= 0;
});
bd.querySelector('[data-gacc-invs]').innerHTML = list.length ? list.map(function (i) {
return '<div style="padding:7px 10px;border-bottom:1px solid #f8fafc;font-size:12px"><b dir="ltr">' + esc(i.inv_number || i.invoice_number || '') + '</b> · ' + esc(i.created_at ? new Date(i.created_at).toLocaleDateString('ar-SY') : '') +
' · ' + n2(i.total).toFixed(2) + '$' + (n2(i.remaining_amount) > 0 ? ' · <span style="color:#D5001C;font-weight:900">باقي ' + n2(i.remaining_amount).toFixed(2) + '$</span>' : '') + (i.is_refund ? ' · مرتجع' : '') +
'<div style="color:#64748b;font-size:11px">' + esc(invText(i)) + '</div></div>';
}).join('') : '<div style="padding:8px;color:#64748b;font-size:12px">لا نتائج</div>';
};
paint('');
bd.querySelector('[data-gacc-q]').addEventListener('input', function (e) { paint(e.target.value); });
return [2];
}
});
});
}
var old, ov, data;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
opt = opt || {};
if (!doc || !c)
return [2];
ensureCss();
old = doc.getElementById('gacc-ov');
if (old)
old.remove();
ov = doc.createElement('div');
ov.id = 'gacc-ov';
ov.innerHTML = '<div class="bx"><div class="hd"><div style="flex:1;min-width:0"><div style="font-size:16px;font-weight:900">📒 الحساب الجاري — ' + esc(c.name || '') + '</div>' +
'<div style="font-size:11.5px;color:#cbd5e1" dir="ltr">' + esc(c.phone || '') + '</div></div>' +
'<button class="btn" data-gacc-close style="background:rgba(255,255,255,.15);color:#fff">✕</button></div><div class="bd" id="gacc-bd">⏳ جارٍ تحميل الحساب…</div></div>';
ov.setAttribute('data-gmt-modal', '');
doc.body.appendChild(ov);
ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('[data-gacc-close]'))
ov.remove(); });
ov.addEventListener('click', function (e) {
return __awaiter(this, void 0, void 0, function () {
var b, err_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
b = e.target.closest('button');
if (!b)
return [2];
_a.label = 1;
case 1:
_a.trys.push([1, 15, , 16]);
if (!b.hasAttribute('data-gacc-rcpt')) return [3, 5];
return [4, addReceipt(c, opt.branchKey)];
case 2:
if (!_a.sent()) return [3, 4];
return [4, reload()];
case 3:
_a.sent();
if (opt.onChange)
opt.onChange();
_a.label = 4;
case 4: return [3, 14];
case 5:
if (!b.hasAttribute('data-gacc-void')) return [3, 9];
return [4, voidReceipt(b.getAttribute('data-gacc-void'))];
case 6:
if (!_a.sent()) return [3, 8];
return [4, reload()];
case 7:
_a.sent();
if (opt.onChange)
opt.onChange();
_a.label = 8;
case 8: return [3, 14];
case 9:
if (!b.hasAttribute('data-gacc-reg')) return [3, 13];
return [4, setRegular(c)];
case 10:
if (!_a.sent()) return [3, 12];
return [4, reload()];
case 11:
_a.sent();
if (opt.onChange)
opt.onChange();
_a.label = 12;
case 12: return [3, 14];
case 13:
if (b.hasAttribute('data-gacc-print'))
printStatement(c, data && data.st);
_a.label = 14;
case 14: return [3, 16];
case 15:
err_1 = _a.sent();
(global.GMTAsk ? GMTAsk.alert('تعذّر: ' + err_1.message) : null);
return [3, 16];
case 16: return [2];
}
});
});
});
return [4, reload()];
case 1:
_a.sent();
return [2];
}
});
});
}
function printStatement(c, st) {
if (!st)
return;
global.GMTPrintOpen('<!doctype html><html dir="rtl"><head><meta charset="utf-8"><title>كشف حساب ' + esc(c.name || '') + '</title><style>body{font-family:Cairo,Tahoma,sans-serif;padding:20px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #ccc;padding:5px}th{background:#f1f5f9}.n{direction:ltr;text-align:left}</style></head><body>' +
'<h2>كشف حساب — ' + esc(c.name || '') + '</h2><div dir="ltr" style="text-align:right">' + esc(c.phone || '') + '</div><div>التاريخ: ' + new Date().toLocaleDateString('ar-SY') + '</div><br>' +
'<table data-gmt-noprint data-gmt-nosearch><thead><tr><th>التاريخ</th><th>البيان</th><th>مدين</th><th>دائن</th><th>الرصيد</th></tr></thead><tbody>' +
st.rows.map(function (r) { return '<tr><td>' + esc(r.at ? new Date(r.at).toLocaleDateString('ar-SY') : '') + '</td><td>' + esc(r.ref + ' ' + r.text) + '</td><td class="n">' + (r.debit ? r.debit.toFixed(2) : '') + '</td><td class="n">' + (r.credit ? r.credit.toFixed(2) : '') + '</td><td class="n">' + r.balance.toFixed(2) + '</td></tr>'; }).join('') +
'</tbody></table><h3>الرصيد المستحقّ: ' + st.balance.toFixed(2) + '$</h3></body></html>');
}
var api = { statement: statement, load: load, balance: balance, open: open, addReceipt: addReceipt, voidReceipt: voidReceipt, setRegular: setRegular, usdOf: usdOf, allocate: allocate, unallocate: unallocate };
if (typeof module !== 'undefined' && module.exports)
module.exports = api;
if (doc)
global.GMTCustLedger = api;
})(typeof window !== 'undefined' ? window : globalThis);
