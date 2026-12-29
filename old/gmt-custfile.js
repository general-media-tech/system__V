(function () {
'use strict';
if (window.GMTCustFile)
return;
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function norm(p) { return window.GMTPhone ? GMTPhone.norm(p) : String(p || '').replace(/\D/g, '').replace(/^(00963|963|0)/, ''); }
function main() {
var C = window.GMT_CONFIG || {};
return (window.GMT_DB && GMT_DB.MAIN) || (C.DATABASES && C.DATABASES.MAIN) || (window.SUPABASE_URL ? { url: window.SUPABASE_URL, key: window.SUPABASE_KEY } : null);
}
function sbAll(path) {
var d = main();
if (!d || !window.GMTFetchAll)
return Promise.reject(new Error('اتصال القاعدة غير مهيّأ'));
return GMTFetchAll(GMTFetchAll.rest(d.url, { apikey: d.key, Authorization: 'Bearer ' + d.key }), path);
}
function thumb(src) { return window.admThumb ? window.admThumb(src) : ''; }
function isAdmin() { try {
return !!(window.GMTRole && GMTRole.isAdmin());
}
catch (_) {
return false;
} }
function realName(n) { n = String(n == null ? '' : n).trim(); return n && !/^(—|-+|بلا اسم|زبون نقدي|نقدي)$/.test(n) ? n : ''; }
function openByName(phone, name) {
return __awaiter(this, void 0, void 0, function () {
var n, seen, list, q, res, e_1, k;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (norm(phone).length >= 8)
return [2, openCustomerProfile(phone, name)];
n = realName(name), seen = {}, list = [];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 6]);
q = encodeURIComponent(n);
return [4, Promise.all([
sbAll('/rest/v1/gmt_customers?select=phone&name=eq.' + q),
sbAll('/rest/v1/invoices?select=customer_phone&customer_name=eq.' + q),
sbAll('/rest/v1/gmt_orders?select=phone&name=eq.' + q)
])];
case 2:
res = _a.sent();
res.forEach(function (rows) { (rows || []).forEach(function (r) { var p = r.phone || r.customer_phone, k = norm(p); if (k.length >= 8 && !seen[k]) {
seen[k] = 1;
list.push(p);
} }); });
return [3, 6];
case 3:
e_1 = _a.sent();
if (!window.GMTAsk) return [3, 5];
return [4, GMTAsk.alert('تعذّر البحث عن رقم «' + n + '» — جرّب مرّة تانية')];
case 4:
_a.sent();
_a.label = 5;
case 5: return [2];
case 6:
if (!!list.length) return [3, 9];
if (!window.GMTAsk) return [3, 8];
return [4, GMTAsk.alert('«' + n + '» ما إله رقم هاتف مسجّل، فما في ملف نفتحه.')];
case 7:
_a.sent();
_a.label = 8;
case 8: return [2];
case 9:
if (list.length === 1)
return [2, openCustomerProfile(list[0], n)];
if (!window.GMTAsk)
return [2];
return [4, GMTAsk.choose('في أكتر من رقم باسم «' + n + '» — أيّ واحد؟', { title: '👤 ملف العميل', choices: list.slice(0, 8).map(function (p) { return { k: p, t: p }; }), cancelText: 'إغلاق' })];
case 10:
k = _a.sent();
if (k)
return [2, openCustomerProfile(k, n)];
return [2];
}
});
});
}
function icon(phone, name) {
if (!isAdmin() || (norm(phone).length < 8 && !realName(name)))
return '';
return '<button type="button" data-cust-file="' + esc(phone || '') + '" data-cust-name="' + esc(name || '') + '" title="ملف العميل" aria-label="ملف العميل ' + esc(name || '') + "\" style=\"border:1px solid #cbd5e1;background:#fff;border-radius:8px;width:28px;height:28px;padding:0;cursor:pointer;vertical-align:middle;-webkit-margin-start:4px;margin-inline-start:4px\">👤</button>";
}
function voucherBal(phone) {
return __awaiter(this, void 0, void 0, function () {
var _a, _1;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
_b.trys.push([0, 6, , 7]);
if (!!window.GMTVoucher) return [3, 2];
return [4, new Promise(function (res) { var s = document.createElement('script'); s.src = "old/gmt-voucher.js?v=20261215b2483"; s.onload = s.onerror = res; document.head.appendChild(s); })];
case 1:
_b.sent();
_b.label = 2;
case 2:
if (!window.GMTVoucher) return [3, 4];
return [4, GMTVoucher.balanceOf(phone)];
case 3:
_a = (_b.sent()) || 0;
return [3, 5];
case 4:
_a = 0;
_b.label = 5;
case 5: return [2, _a];
case 6:
_1 = _b.sent();
return [2, 0];
case 7: return [2];
}
});
});
}
function openCustomerProfile(phone, name) {
return __awaiter(this, void 0, void 0, function () {
var key, old, _gmtM_SH_D04r_3, w, shell, errors, keys, sfx, e_2, sameP, many, invs, items, orders, warr, rawInvs, e_3, rawOrders, e_4, W, getW_1, rawWarr, e_5, ids, k, part, rows, e_6, _cpImgMap, _a, f, sales, refunds, spent, refunded, unpaid, ordTotal, first, last, byProd, top, now, activeW, stat, sec, d, stAr, row, invById, voucher, html, bought;
var _this = this;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
key = norm(phone);
old = document.getElementById('cust-profile');
if (old) {
if (old._gmtClose)
old._gmtClose();
else
old.remove();
}
_gmtM_SH_D04r_3 = GMTModal.open({ bare: true, id: 'cust-profile' });
w = _gmtM_SH_D04r_3.el;
w.id = 'cust-profile';
w.onclick = function (e) { if (e.target === w)
_gmtM_SH_D04r_3.close(); };
shell = function (inner) { return '<div style="background:var(--bg,#f8fafc);width:100%;max-width:620px;max-height:92vh;overflow:auto;border-radius:20px 20px 0 0">' +
'<div style="background:#0f172a;color:#fff;padding:16px 18px;display:flex;justify-content:space-between;align-items:center;position:sticky;top:0;z-index:2">' +
'<div><div style="font-size:16px;font-weight:900">👤 ' + esc(name || '—') + '</div>' +
'<div style="font-size:11px;opacity:.7;font-weight:700;direction:ltr;text-align:right">' + esc(phone || '') + '</div></div>' +
'<button onclick="document.getElementById(\'cust-profile\')._gmtClose()" style="background:rgba(255,255,255,.15);border:0;color:#fff;width:32px;height:32px;border-radius:10px;font-size:16px;cursor:pointer">✕</button></div>' +
'<div style="padding:14px 16px">' + inner + '</div></div>'; };
_gmtM_SH_D04r_3.body.innerHTML = shell('<div style="text-align:center;padding:30px;color:#5b6472;font-weight:700">⏳ جارٍ جمع ملف الزبون من كل الأقسام…</div>');
errors = [];
keys = new Set([key]);
if (!(key && key.length >= 8)) return [3, 4];
_b.label = 1;
case 1:
_b.trys.push([1, 3, , 4]);
sfx = encodeURIComponent(key.slice(-8));
return [4, sbAll('/rest/v1/gmt_customers?or=(phone.ilike.*' + sfx + '*,phone2.ilike.*' + sfx + '*)&select=phone,phone2')];
case 2:
(_b.sent())
.filter(function (c) { return norm(c.phone) === key || (c.phone2 && norm(c.phone2) === key); })
.forEach(function (c) { return [c.phone, c.phone2].forEach(function (p) { if (p && norm(p).length >= 8)
keys.add(norm(p)); }); });
return [3, 4];
case 3:
e_2 = _b.sent();
errors.push('الرقم التاني: ' + ((e_2 && e_2.message) || 'تعذّر التحميل'));
return [3, 4];
case 4:
sameP = function (p) { return keys.has(norm(p)); };
many = function (make) { return __awaiter(_this, void 0, void 0, function () {
var out, keys_1, keys_1_1, k, _a, _b, _c, _d, e_7_1;
var e_7, _e;
return __generator(this, function (_f) {
switch (_f.label) {
case 0:
out = [];
_f.label = 1;
case 1:
_f.trys.push([1, 6, 7, 8]);
keys_1 = __values(keys), keys_1_1 = keys_1.next();
_f.label = 2;
case 2:
if (!!keys_1_1.done) return [3, 5];
k = keys_1_1.value;
_b = (_a = out.push).apply;
_c = [out];
_d = [[]];
return [4, make(encodeURIComponent(k.slice(-8)))];
case 3:
_b.apply(_a, _c.concat([__spreadArray.apply(void 0, _d.concat([__read.apply(void 0, [_f.sent()]), false]))]));
_f.label = 4;
case 4:
keys_1_1 = keys_1.next();
return [3, 2];
case 5: return [3, 8];
case 6:
e_7_1 = _f.sent();
e_7 = { error: e_7_1 };
return [3, 8];
case 7:
try {
if (keys_1_1 && !keys_1_1.done && (_e = keys_1.return)) _e.call(keys_1);
}
finally { if (e_7) throw e_7.error; }
return [7];
case 8: return [2, __spreadArray([], __read(new Map(out.map(function (r) { return [r.id || r.short_id || JSON.stringify(r), r]; })).values()), false)];
}
});
}); };
invs = [], items = [], orders = [], warr = [];
if (!(!key || key.length < 8)) return [3, 5];
errors.push('رقم الهاتف غير صالح لفتح ملف العميل.');
return [3, 21];
case 5:
_b.trys.push([5, 7, , 8]);
return [4, many(function (suffix) { return sbAll('/rest/v1/invoices?customer_phone=ilike.*' + suffix +
'*&select=id,inv_number,branch_key,branch_name,total,items_count,customer_name,customer_phone,created_at,sale_type,payment_status,paid_amount,remaining_amount,cashier_name'); })];
case 6:
rawInvs = _b.sent();
if (rawInvs.length >= 60000)
throw new Error('تجاوزت الفواتير حدّ القراءة الآمن 60,000 صف؛ الملفّ غير مكتمل.');
invs = rawInvs.filter(function (i) { return sameP(i.customer_phone); })
.sort(function (a, b) { return new Date(b.created_at || 0) - new Date(a.created_at || 0); });
return [3, 8];
case 7:
e_3 = _b.sent();
errors.push('فواتير نقطة البيع: ' + ((e_3 && e_3.message) || 'تعذّر التحميل'));
return [3, 8];
case 8:
_b.trys.push([8, 10, , 11]);
return [4, many(function (suffix) { return sbAll('/rest/v1/gmt_orders?phone=ilike.*' + suffix +
'*&select=id,phone,serial_code,status,price,product,qty,shipping_company,tracking_number,created_at,entered_by,created_by,branch,invoice_id,invoice_number,receipt_img&order=created_at.desc'); })];
case 9:
rawOrders = _b.sent();
if (rawOrders.length >= 60000)
throw new Error('تجاوزت الأوردرات حدّ القراءة الآمن 60,000 صف؛ الملفّ غير مكتمل.');
orders = rawOrders.filter(function (o) { return sameP(o.phone); })
.sort(function (a, b) { return new Date(b.created_at || 0) - new Date(a.created_at || 0); });
return [3, 11];
case 10:
e_4 = _b.sent();
errors.push('أوردرات الشحن: ' + ((e_4 && e_4.message) || 'تعذّر التحميل'));
return [3, 11];
case 11:
_b.trys.push([11, 13, , 14]);
W = window.GMT_DB && GMT_DB.WARRANTY;
if (!W || !W.url || !W.key)
throw new Error('اتصال قاعدة الكفالات غير مهيّأ');
getW_1 = GMTFetchAll.rest(W.url, { apikey: W.key, Authorization: 'Bearer ' + W.key });
return [4, many(function (suffix) { return GMTFetchAll(getW_1, '/rest/v1/warranties?phone_no=ilike.*' + suffix +
'*&select=short_id,phone_no,product_name,serial_no,warranty_type,expiry_date,created_at&order=created_at.desc'); })];
case 12:
rawWarr = _b.sent();
if (rawWarr.length >= 60000)
throw new Error('تجاوزت الكفالات حدّ القراءة الآمن 60,000 صف؛ الملفّ غير مكتمل.');
warr = rawWarr.filter(function (x) { return sameP(x.phone_no); })
.sort(function (a, b) { return new Date(b.created_at || 0) - new Date(a.created_at || 0); });
return [3, 14];
case 13:
e_5 = _b.sent();
errors.push('الكفالات: ' + ((e_5 && e_5.message) || 'تعذّر التحميل'));
return [3, 14];
case 14:
if (!invs.length) return [3, 21];
_b.label = 15;
case 15:
_b.trys.push([15, 20, , 21]);
ids = invs.map(function (i) { return i.id; });
k = 0;
_b.label = 16;
case 16:
if (!(k < ids.length)) return [3, 19];
part = ids.slice(k, k + 80).map(encodeURIComponent).join(',');
return [4, sbAll('/rest/v1/invoice_items?invoice_id=in.(' + part + ')&select=invoice_id,product_id,product_name,qty,unit_price,total')];
case 17:
rows = _b.sent();
if (rows.length >= 60000)
throw new Error('تجاوزت بنود الفواتير حدّ القراءة الآمن 60,000 صف؛ المشتريات غير مكتملة.');
items.push.apply(items, __spreadArray([], __read(rows), false));
_b.label = 18;
case 18:
k += 80;
return [3, 16];
case 19: return [3, 21];
case 20:
e_6 = _b.sent();
errors.push('بنود الفواتير: ' + ((e_6 && e_6.message) || 'تعذّر التحميل'));
return [3, 21];
case 21:
if (!window.admProdImgs) return [3, 23];
return [4, window.admProdImgs(items.map(function (it) { return it.product_id; }))];
case 22:
_a = _b.sent();
return [3, 24];
case 23:
_a = {};
_b.label = 24;
case 24:
_cpImgMap = _a;
f = function (n) { return (Number(n) || 0).toFixed(2); };
sales = invs.filter(function (i) { return Number(i.total) > 0; });
refunds = invs.filter(function (i) { return Number(i.total) < 0; });
spent = sales.reduce(function (s, i) { return s + (Number(i.total) || 0); }, 0);
refunded = Math.abs(refunds.reduce(function (s, i) { return s + (Number(i.total) || 0); }, 0));
unpaid = invs.reduce(function (s, i) { return s + (Number(i.remaining_amount) || 0); }, 0);
ordTotal = orders.reduce(function (s, o) { return s + (Number(o.price) || 0); }, 0);
first = __spreadArray(__spreadArray([], __read(invs), false), __read(orders), false).map(function (x) { return x.created_at; }).filter(Boolean).sort()[0];
last = __spreadArray(__spreadArray([], __read(invs), false), __read(orders), false).map(function (x) { return x.created_at; }).filter(Boolean).sort().pop();
byProd = {};
items.forEach(function (it) {
var k = it.product_name || '—';
byProd[k] = byProd[k] || { qty: 0, total: 0 };
byProd[k].qty += Number(it.qty) || 0;
byProd[k].total += Number(it.total) || 0;
});
top = Object.entries(byProd).sort(function (a, b) { return b[1].total - a[1].total; }).slice(0, 8);
now = Date.now();
activeW = warr.filter(function (x) { return x.expiry_date && new Date(x.expiry_date) > now; }).length;
stat = function (lbl, val, col) { return '<div style="background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:10px 12px">' +
'<div style="font-size:10px;color:#5b6472;font-weight:800">' + lbl + '</div>' +
'<div style="font-size:16px;font-weight:900;color:' + col + '">' + val + '</div></div>'; };
sec = function (t) { return '<div style="font-size:12px;font-weight:900;color:#0f172a;margin:16px 0 8px">' + t + '</div>'; };
d = function (s) { return s ? new Date(s).toLocaleDateString('ar-SY') : '—'; };
stAr = { pending: '⏳ بالانتظار', prepared: '📦 جاهز', shipped: '🚚 بالطريق', delivered: '📍 للتحصيل', completed: '✅ مكتمل', returned: '↩️ مرتجع' };
window.__cpOrders = orders;
window.__cpInvs = invs;
row = function (attr, left, right, sub) { return '<button type="button" ' + attr + ' style="display:block;width:100%;text-align:right;padding:8px 10px;background:#fff;border:1px solid #f1f5f9;border-radius:9px;margin-bottom:4px;font:inherit;font-size:12px;font-weight:700;cursor:pointer">' +
'<span style="display:flex;justify-content:space-between;gap:8px"><span>' + left + '</span><b>' + right + '</b></span>' + (sub ? '<span style="display:block;font-size:10.5px;color:#526077;font-weight:700;margin-top:2px">' + sub + '</span>' : '') + '</button>'; };
invById = {};
invs.forEach(function (i) { invById[i.id] = i; });
return [4, voucherBal(phone)];
case 25:
voucher = _b.sent();
html = (errors.length ? '<div role="status" style="padding:9px 11px;background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;border-radius:10px;font-size:11px;font-weight:800;margin-bottom:10px">تعذّر تحميل بعض بيانات الملف؛ النتائج أدناه جزئية ولا تعتبر كشفاً كاملاً:<br>' + errors.map(escH).join('<br>') + '</div>' : '') +
'<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
stat('إجمالي مشترياته (نقطة البيع)', f(spent) + ' $', '#047857') +
stat('أوردرات الشحن', orders.length + ' · ' + f(ordTotal) + ' $', '#334155') +
stat('عدد الفواتير', sales.length + (refunds.length ? ' · ' + refunds.length + ' مرتجع' : ''), '#0f172a') +
stat('عليه (آجل غير مدفوع)', f(unpaid) + ' $', unpaid > 0 ? '#dc2626' : '#94a3b8') +
(voucher > 0 ? stat('🎫 إله (رصيد قسيمة)', f(voucher) + ' $', '#854d0e') : '') +
stat('الكفالات', warr.length + (activeW ? ' · ' + activeW + ' سارية' : ''), '#D5001C') +
stat('زبون منذ', d(first), '#475569') +
'</div>' +
(refunded > 0 ? '<div style="font-size:11px;color:#b91c1c;font-weight:800;margin-top:8px">↩️ مرتجعات بقيمة ' + f(refunded) + ' $</div>' : '') +
(last ? '<div style="font-size:11px;color:#526077;font-weight:700;margin-top:4px">آخر نشاط: ' + d(last) + '</div>' : '');
if (top.length) {
html += sec('🛍️ أكثر ما يشتريه');
html += top.map(function (_a) {
var _b = __read(_a, 2), n = _b[0], v = _b[1];
return '<div style="display:flex;justify-content:space-between;padding:7px 10px;background:#fff;border:1px solid #f1f5f9;border-radius:9px;margin-bottom:4px;font-size:12px;font-weight:700">' +
'<span>' + esc(n) + ' <span style="color:#526077">×' + v.qty + '</span></span><b>' + f(v.total) + ' $</b></div>';
}).join('');
}
if (invs.length) {
html += sec('🧾 فواتير نقطة البيع (' + invs.length + ')');
html += invs.map(function (i) { return row('data-cp-inv="' + esc(i.id) + '"', d(i.created_at) + ' · #' + esc(i.inv_number || '') + ' · ' + esc(i.sale_type || ''), '<span style="color:' + (Number(i.total) < 0 ? '#dc2626' : '#0f172a') + '">' + f(i.total) + ' $</span>', 'أدخلها: ' + esc(i.cashier_name || '—') + ' · نقطة البيع: ' + esc(i.branch_name || i.branch_key || '—') + ' · اضغط لفتحها'); }).join('');
}
if (orders.length) {
html += sec('🚚 أوردرات الشحن (' + orders.length + ')');
html += orders.map(function (o) { return row('data-cp-ord="' + esc(o.id) + '"', d(o.created_at) + ' · ' + esc(o.serial_code || '#' + o.id) + ' · ' + (stAr[o.status] || esc(o.status || '')), f(o.price) + ' $', esc(o.product || '') + (o.shipping_company ? ' · ' + esc(o.shipping_company) : '') + ' · أدخله: ' + esc(o.entered_by || o.created_by || '—') +
(o.invoice_number || o.invoice_id ? ' · 🧾 فاتورة #' + esc(o.invoice_number || '') : '') + ' · اضغط: الفاتورة · الملصق · الإيصال'); }).join('');
}
bought = items.map(function (it) {
var i = invById[it.invoice_id] || {};
return { at: i.created_at, what: it.product_name || '—', qty: Number(it.qty) || 0, total: Number(it.total) || 0,
image: _cpImgMap[String(it.product_id)] || '', who: (i.cashier_name || '—') + ' · ' + (i.branch_name || i.branch_key || ''), ref: '#' + (i.inv_number || ''), refund: Number(i.total) < 0 };
})
.concat(orders.filter(function (o) { return !o.invoice_id && !o.invoice_number && o.status !== 'returned'; }).map(function (o) { return ({ at: o.created_at, what: o.product || '—', qty: Number(o.qty) || 1, total: Number(o.price) || 0,
image: '', who: (o.entered_by || o.created_by || '—') + ' · أوردر شحن', ref: o.serial_code || '#' + o.id, refund: false }); }))
.sort(function (a, b) { return new Date(b.at || 0) - new Date(a.at || 0); });
if (bought.length) {
html += sec('🧾 كل ما اشتراه (' + bought.length + ')');
html += bought.map(function (x) { return '<div data-cp-bought style="display:flex;align-items:center;gap:8px;padding:7px 10px;background:#fff;border:1px solid #f1f5f9;border-radius:9px;margin-bottom:4px;font-size:12px;font-weight:700">' +
thumb(x.image) + '<div style="flex:1;min-width:0"><span style="display:flex;justify-content:space-between;gap:8px"><span>' + esc(x.what) + ' <span style="color:#526077">×' + x.qty + '</span>' + (x.refund ? ' <span style="color:#dc2626">(مرتجع)</span>' : '') + '</span><b>' + f(x.total) + ' $</b></span>' +
'<span style="display:block;font-size:10.5px;color:#526077;margin-top:2px">' + d(x.at) + ' · ' + esc(x.ref) + ' · أدخله: ' + esc(x.who) + '</span></div></div>'; }).join('');
}
if (warr.length) {
html += sec('🛡️ الكفالات (' + warr.length + ')');
html += warr.map(function (x) {
var alive = x.expiry_date && new Date(x.expiry_date) > now;
return '<div style="padding:7px 10px;background:#fff;border:1px solid #f1f5f9;border-radius:9px;margin-bottom:4px;font-size:12px;font-weight:700">' +
esc(x.product_name || '—') + (x.serial_no ? ' <span style="color:#526077">· ' + esc(x.serial_no) + '</span>' : '') +
'<div style="font-size:10px;margin-top:2px;color:' + (alive ? '#047857' : '#94a3b8') + '">' +
(alive ? '✅ سارية حتى ' : '⏹️ منتهية ') + d(x.expiry_date) + ' · ' + esc(x.short_id || '') + '</div></div>';
}).join('');
}
if (!invs.length && !orders.length && !warr.length && !errors.length) {
html += '<div style="text-align:center;padding:24px;color:#5b6472;font-weight:700">لا توجد مشتريات أو أوردرات أو كفالات مسجّلة لهذا الرقم</div>';
}
_gmtM_SH_D04r_3.body.innerHTML = shell(html);
w.addEventListener('click', function (e) {
var bi = e.target.closest('[data-cp-inv]');
if (bi) {
var i = invById[bi.getAttribute('data-cp-inv')];
if (i)
window.open('pos.html?' + new URLSearchParams({ view: String(i.id), inv: String(i.inv_number || '') }).toString(), '_blank');
return;
}
var bo = e.target.closest('[data-cp-ord]');
if (bo)
custProfileOrder(bo.getAttribute('data-cp-ord'));
}, true);
return [2];
}
});
});
}
window.openCustomerProfile = openCustomerProfile;
function custProfileOrder(id) {
return __awaiter(this, void 0, void 0, function () {
var o, ch, k;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
o = (window.__cpOrders || []).find(function (x) { return String(x.id) === String(id); });
if (!o)
return [2];
ch = [];
if (o.invoice_id || o.invoice_number)
ch.push({ k: 'inv', t: '🧾 فاتورته #' + (o.invoice_number || ''), pri: 1 });
ch.push({ k: 'print', t: '🏷️ الملصق / ورقة الأوردر — طباعة' });
if (o.receipt_img)
ch.push({ k: 'receipt', t: '📦 إيصال الشحن' });
ch.push({ k: 'open', t: '📂 افتح الأوردر في الأوردرات' });
return [4, GMTAsk.choose((o.serial_code || '#' + o.id) + ' · ' + (o.product || '') + '\n' + (o.shipping_company || '') + (o.tracking_number ? ' · ' + o.tracking_number : '') + ' · أدخله: ' + (o.entered_by || o.created_by || '—'), { title: '🚚 أوردر الشحن', choices: ch, cancelText: 'إغلاق' })];
case 1:
k = _a.sent();
if (!k)
return [2];
if (k === 'inv') {
window.open('pos.html?' + new URLSearchParams({ view: String(o.invoice_id || ''), inv: String(o.invoice_number || ''), order: String(o.id) }).toString(), '_blank');
return [2];
}
window.open('orders.html?' + new URLSearchParams({ order: String(o.id), do: k }).toString(), '_blank');
return [2];
}
});
});
}
window.custProfileOrder = custProfileOrder;
document.addEventListener('click', function (e) {
var b = e.target.closest && e.target.closest('[data-cust-file]');
if (!b)
return;
e.preventDefault();
e.stopPropagation();
openByName(b.getAttribute('data-cust-file'), b.getAttribute('data-cust-name'));
}, true);
window.GMTCustFile = { open: openByName, icon: icon, norm: norm };
})();
