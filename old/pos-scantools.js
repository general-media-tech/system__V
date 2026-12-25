(function (global) {
'use strict';
var esc = function (v) { return typeof escH === 'function' ? escH(String(v == null ? '' : v)) : String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]); }); };
var isAdmin = function () { try {
return !!(global.GMTRole && GMTRole.isAdmin && GMTRole.isAdmin());
}
catch (_) {
return false;
} };
var norm = function (v) { return global.GMTSerial && GMTSerial.norm ? GMTSerial.norm(v) : String(v || '').replace(/[^A-Z0-9]/gi, '').toUpperCase(); };
var modal = function (id, html, closeFn) {
var old = document.getElementById(id);
if (old)
old.remove();
var _gmtM_SH_D04w_7 = GMTModal.open({ bare: true, dismissible: false });
var root = _gmtM_SH_D04w_7.el;
root.id = id;
root.setAttribute('data-gmt-modal', '');
root.setAttribute('role', 'dialog');
root.setAttribute('aria-modal', 'true');
_gmtM_SH_D04w_7.body.innerHTML = html;
root._gmtModal = _gmtM_SH_D04w_7;
root._gmtClose = function () { try {
if (closeFn)
closeFn();
}
finally {
_gmtM_SH_D04w_7.close();
} };
return root;
};
function apiError(message) { try {
showToast(message, 'err');
}
catch (_) {
alert(message);
} }
function addToHistory(inv) {
if (!inv || !inv.id)
return;
if (typeof allHistoryInvoices !== 'undefined' && Array.isArray(allHistoryInvoices) && !allHistoryInvoices.some(function (x) { return String(x.id) === String(inv.id); }))
allHistoryInvoices.unshift(inv);
}
function getInvoiceByValue(value, field) {
return __awaiter(this, void 0, void 0, function () {
var q, rows, url, r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
q = String(value || '').trim();
if (!q)
return [2, null];
rows = [];
url = CONFIG.SUPABASE_URL + '/rest/v1/invoices?' + field + '=eq.' + encodeURIComponent(q) + '&select=*&limit=5';
return [4, sbFetchTimeout(url, { headers: sbHeaders() }, 8000)];
case 1:
r = _a.sent();
if (!r.ok)
throw new Error('تعذّر قراءة الفاتورة (HTTP ' + r.status + ')');
return [4, r.json()];
case 2:
rows = _a.sent();
return [2, Array.isArray(rows) ? (rows[0] || null) : null];
}
});
});
}
function safeRefundInvoice(inv) {
return __awaiter(this, void 0, void 0, function () {
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!inv) {
apiError('لم نعثر على الفاتورة');
return [2, false];
}
if (String(inv.branch_key || '') !== String(branch && branch.key || '')) {
apiError('هذه الفاتورة تخص نقطة بيع أخرى؛ لا يمكن إرجاعها من هذه النقطة');
return [2, false];
}
if (inv.is_refund || Number(inv.total) < 0 || /refund|مرتجع/i.test(String(inv.sale_type || ''))) {
apiError('هذه فاتورة مرتجع وليست فاتورة بيع أصلية');
return [2, false];
}
if (inv.order_id || inv.order_serial) {
apiError('هذه فاتورة مرتبطة بأوردر؛ مرتجع الأوردر يُدار من مسار الأوردرات');
return [2, false];
}
addToHistory(inv);
return [4, startRefundFromHistory(inv.id)];
case 1:
_a.sent();
return [2, true];
}
});
});
}
var _refundCamStop = null, _refundBusy = false;
function closeRefundFinder() { try {
if (_refundCamStop)
_refundCamStop();
}
catch (_) { } _refundCamStop = null; var x = document.getElementById('gmt-refund-finder'); if (x) {
if (x._gmtModal)
x._gmtModal.close();
else
x.remove();
} }
function openPosRefundFinder() {
if (!branch || !branch.key)
return apiError('اختر نقطة البيع أولاً');
var root = modal('gmt-refund-finder', "<section style=\"width:100%;max-width:560px;;max-height:92vh;overflow:auto;background:#fff;border-radius:16px;padding:14px;box-shadow:0 20px 60px #0004\"><header style=\"display:flex;align-items:center;gap:8px;margin-bottom:12px\"><b style=\"font-size:16px;flex:1\">↩️ إنشاء مرتجع</b><button type=\"button\" data-close style=\"border:1px solid #cbd5e1;background:#fff;border-radius:9px;padding:8px 11px;font:800 12px Cairo\">→ رجوع</button></header><div style=\"font-size:12px;color:#475569;margin-bottom:10px\">ابحث برقم الفاتورة أو IMEI / الرقم التسلسلي أو اسم الزبون أو هاتفه. سيُفتح مسار المرتجع الأصلي بعد التحقق من الفرع.</div><div style=\"display:flex;gap:7px;align-items:stretch\"><input id=\"gmt-refund-q\" type=\"search\" autocomplete=\"off\" placeholder=\"رقم فاتورة / IMEI / اسم أو هاتف\" style=\"min-width:0;flex:1;border:1px solid #cbd5e1;border-radius:10px;padding:11px;font:14px Cairo\"><button type=\"button\" data-search style=\"background:#111827;color:#fff;border:0;border-radius:10px;padding:0 14px;font:900 12px Cairo\">بحث</button><button type=\"button\" data-camera title=\"مسح IMEI أو سيريال\" style=\"border:1px solid #cbd5e1;background:#fff;border-radius:10px;padding:0 12px;font-size:18px\">▦</button></div><div data-status role=\"status\" style=\"min-height:22px;margin-top:8px;font-size:12px;color:#64748b\"></div><div data-results style=\"display:grid;gap:7px;margin-top:8px\"></div></section>", closeRefundFinder);
root.querySelector('[data-close]').onclick = closeRefundFinder;
var input = root.querySelector('#gmt-refund-q'), status = root.querySelector('[data-status]'), results = root.querySelector('[data-results]');
function presentInvoice(inv) {
return __awaiter(this, void 0, void 0, function () {
var valid, reason;
var _this = this;
return __generator(this, function (_a) {
valid = inv && String(inv.branch_key || '') === String(branch.key) && !inv.is_refund && Number(inv.total) >= 0 && !inv.order_id && !inv.order_serial && !/refund|مرتجع/i.test(String(inv.sale_type || ''));
if (!valid) {
reason = !inv ? 'فاتورة غير موجودة' : String(inv.branch_key || '') !== String(branch.key) ? 'نقطة بيع مختلفة' : (inv.order_id || inv.order_serial) ? 'مرتبطة بأوردر — تُرجع من الأوردرات' : 'فاتورة مرتجع أو غير صالحة';
results.innerHTML = '<div style="border:1px solid #fecaca;background:#fff7f7;border-radius:10px;padding:10px;color:#991b1b;font-size:12px;font-weight:800">' + esc(reason) + '</div>';
return [2];
}
results.innerHTML = '<button type="button" data-invoice="' + esc(inv.id) + '" style="text-align:right;border:1px solid #cbd5e1;background:#fff;border-radius:10px;padding:11px;font:13px Cairo"><b>فاتورة #' + esc(inv.inv_number || inv.id) + '</b><div style="font-size:11px;color:#64748b">' + esc(inv.customer_name || '—') + ' · ' + esc(inv.customer_phone || '—') + ' · ' + esc(inv.branch_name || inv.branch_key) + '</div><div style="font-weight:900;margin-top:4px">' + (Number(inv.total) || 0).toFixed(2) + '</div><div style="font-size:11px;color:#047857">اضغط لفتح مسار المرتجع القائم</div></button>';
results.querySelector('[data-invoice]').onclick = function () { return __awaiter(_this, void 0, void 0, function () { var e_1; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (_refundBusy)
return [2];
_refundBusy = true;
status.textContent = 'جارٍ فتح مسار المرتجع…';
_a.label = 1;
case 1:
_a.trys.push([1, 3, 4, 5]);
closeRefundFinder();
return [4, safeRefundInvoice(inv)];
case 2:
_a.sent();
return [3, 5];
case 3:
e_1 = _a.sent();
apiError('تعذّر فتح المرتجع: ' + e_1.message);
return [3, 5];
case 4:
_refundBusy = false;
return [7];
case 5: return [2];
}
}); }); };
return [2];
});
});
}
function search() {
return __awaiter(this, void 0, void 0, function () {
var q, local_1, inv, parsed, candidate, srUrl, sr, ar, row, digits, f, filter, url, r, rows_1, e_2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (_refundBusy)
return [2];
q = input.value.trim();
if (!q) {
status.textContent = 'اكتب رقم الفاتورة أو السيريال أو بيانات الزبون.';
return [2];
}
_refundBusy = true;
status.textContent = 'جارٍ البحث ضمن فواتير هذه النقطة…';
results.innerHTML = '';
_a.label = 1;
case 1:
_a.trys.push([1, 13, 14, 15]);
local_1 = (typeof allHistoryInvoices !== 'undefined' ? allHistoryInvoices : []).filter(function (inv) { return String(inv.branch_key || '') === String(branch.key) && (String(inv.inv_number || '') === q || String(inv.customer_phone || '').replace(/\D/g, '').includes(q.replace(/\D/g, '')) || String(inv.customer_name || '').toLowerCase().includes(q.toLowerCase())); });
if (local_1.length) {
results.innerHTML = local_1.slice(0, 15).map(function (inv) { return '<button type="button" data-local="' + esc(inv.id) + '" style="text-align:right;border:1px solid #e2e8f0;background:#fff;border-radius:9px;padding:9px;font:12px Cairo"><b>#' + esc(inv.inv_number || inv.id) + '</b> · ' + esc(inv.customer_name || '—') + ' · ' + esc(inv.customer_phone || '—') + ' · ' + (Number(inv.total) || 0).toFixed(2) + '</button>'; }).join('');
results.querySelectorAll('[data-local]').forEach(function (btn) { return btn.onclick = function () { return presentInvoice(local_1.find(function (x) { return String(x.id) === btn.dataset.local; })); }; });
status.textContent = 'نتائج من سجل هذه الجلسة؛ اختر الفاتورة المطلوبة.';
return [2];
}
return [4, getInvoiceByValue(q, 'inv_number')];
case 2:
inv = _a.sent();
if (!!inv) return [3, 8];
parsed = global.GMTSerial && GMTSerial.parse ? GMTSerial.parse(q) : null;
candidate = parsed && parsed.candidates && parsed.candidates[0];
if (!candidate) return [3, 8];
srUrl = CONFIG.SUPABASE_URL + '/rest/v1/gmt_serials?code=eq.' + encodeURIComponent(candidate.code) + '&status=neq.void&select=sale_invoice_id,sale_inv_number,branch_key,status&limit=1';
return [4, sbFetchTimeout(srUrl, { headers: sbHeaders() }, 7000)];
case 3:
sr = _a.sent();
if (!sr.ok) return [3, 8];
return [4, sr.json()];
case 4:
ar = _a.sent();
row = Array.isArray(ar) && ar[0];
if (row && row.branch_key && row.branch_key !== branch.key)
throw new Error('السيريال تابع لنقطة بيع أخرى');
if (!(row && row.sale_invoice_id)) return [3, 6];
return [4, getInvoiceByValue(row.sale_invoice_id, 'id')];
case 5:
inv = _a.sent();
_a.label = 6;
case 6:
if (!(!inv && row && row.sale_inv_number)) return [3, 8];
return [4, getInvoiceByValue(row.sale_inv_number, 'inv_number')];
case 7:
inv = _a.sent();
_a.label = 8;
case 8:
if (!!inv) return [3, 11];
digits = q.replace(/\D/g, '');
f = digits.length >= 7 ? 'customer_phone' : 'customer_name';
filter = f + '=ilike.*' + encodeURIComponent(q.replace(/[(),.*%]/g, '')) + '*';
url = CONFIG.SUPABASE_URL + '/rest/v1/invoices?branch_key=eq.' + encodeURIComponent(branch.key) + '&' + filter + '&select=id,inv_number,branch_key,branch_name,total,customer_name,customer_phone,created_at,sale_type,is_refund,order_id,order_serial&order=created_at.desc&limit=20';
return [4, sbFetchTimeout(url, { headers: sbHeaders() }, 8000)];
case 9:
r = _a.sent();
if (!r.ok)
throw new Error('HTTP ' + r.status);
return [4, r.json()];
case 10:
rows_1 = _a.sent();
if (Array.isArray(rows_1) && rows_1.length) {
results.innerHTML = rows_1.map(function (x) { return '<button type="button" data-remote="' + esc(x.id) + '" style="text-align:right;border:1px solid #e2e8f0;background:#fff;border-radius:9px;padding:9px;font:12px Cairo"><b>#' + esc(x.inv_number || x.id) + '</b> · ' + esc(x.customer_name || '—') + ' · ' + esc(x.customer_phone || '—') + ' · ' + (Number(x.total) || 0).toFixed(2) + '</button>'; }).join('');
results.querySelectorAll('[data-remote]').forEach(function (btn) { return btn.onclick = function () { return presentInvoice(rows_1.find(function (x) { return String(x.id) === btn.dataset.remote; })); }; });
status.textContent = 'اختر الفاتورة المطابقة؛ سيُرفض أي بيع مرتبط بأوردر أو بفرع آخر.';
return [2];
}
_a.label = 11;
case 11:
if (!inv) {
status.textContent = 'لم نعثر على فاتورة مطابقة في هذا الفرع.';
return [2];
}
return [4, presentInvoice(inv)];
case 12:
_a.sent();
status.textContent = 'تحقّق من الفاتورة قبل المتابعة.';
return [3, 15];
case 13:
e_2 = _a.sent();
status.textContent = 'تعذّر البحث: ' + e_2.message;
return [3, 15];
case 14:
_refundBusy = false;
return [7];
case 15: return [2];
}
});
});
}
root.querySelector('[data-search]').onclick = search;
input.addEventListener('keydown', function (e) { if (e.key === 'Enter') {
e.preventDefault();
search();
} });
root.querySelector('[data-camera]').onclick = function () {
if (!global.GMTScan || !GMTScan.camera) {
status.textContent = 'الكاميرا غير متاحة في هذا الجهاز.';
return;
}
try {
if (_refundCamStop)
_refundCamStop();
_refundCamStop = GMTScan.camera(function (code) { input.value = code; search(); }, { continuous: false, title: 'امسح IMEI أو الرقم التسلسلي' }) || null;
}
catch (e) {
status.textContent = 'تعذّر تشغيل الكاميرا: ' + e.message;
}
};
setTimeout(function () { return input.focus(); }, 80);
}
global.openPosRefundFinder = openPosRefundFinder;
var _as = null, _asRoot = null, _asCameraStop = null, _asCard = null, _asBusy = false, _asUnknowns = [], _asUnknownUndo = [], _asActionKinds = [];
function asUnknownKey() { return 'gmt_ascan_unknown_' + String(branch && branch.key || 'x'); }
function asUnknownPersist() { try {
localStorage.setItem(asUnknownKey(), JSON.stringify(_asUnknowns));
}
catch (_) { } }
function asUnknownRestore() { try {
var x = JSON.parse(localStorage.getItem(asUnknownKey()) || '[]');
_asUnknowns = Array.isArray(x) ? x.filter(function (v) { return v && String(v.code || '').trim() && Number(v.qty) > 0; }) : [];
}
catch (_) {
_asUnknowns = [];
} }
function asUnknownAdd(code) {
var q = String(code || '').trim();
if (!q)
return;
_asUnknownUndo.push(_asUnknowns.map(function (x) { return (__assign({}, x)); }));
var old = _asUnknowns.find(function (x) { return x.code === q; });
if (old) {
old.qty = Number(old.qty || 0) + 1;
old.at = Date.now();
_asUnknowns = [old].concat(_asUnknowns.filter(function (x) { return x !== old; }));
}
else
_asUnknowns.unshift({ code: q, qty: 1, at: Date.now() });
_asActionKinds.push('unknown');
asUnknownPersist();
}
function closeAdminScanner() {
if (_asBusy) {
apiError('هناك إجراء قيد التنفيذ؛ انتظر انتهاؤه قبل الإغلاق');
return;
}
var finish = function () { try {
if (_asCameraStop)
_asCameraStop();
}
catch (_) { } _asCameraStop = null; var r = document.getElementById('gmt-admin-scanner'); if (r) {
if (r._gmtModal)
r._gmtModal.close();
else
r.remove();
} _asRoot = null; };
if (_as && (_as.list().length || _asUnknowns.length) && global.GMTAsk && GMTAsk.confirm)
GMTAsk.confirm('المسودّة محفوظة محلياً لهذا الفرع. هل تريد إغلاق الماسح؟', { title: 'إغلاق الماسح', okText: 'إغلاق', cancelText: 'متابعة المسح' }).then(function (ok) { if (ok)
finish(); });
else
finish();
}
function resolveScanSerial(code) {
return __awaiter(this, void 0, void 0, function () {
var url, r, rows, sr, sk, product;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
url = CONFIG.SUPABASE_URL + '/rest/v1/gmt_serials?code=eq.' + encodeURIComponent(code) + '&status=neq.void&select=*&limit=1';
return [4, sbFetchTimeout(url, { headers: sbHeaders() }, 7000)];
case 1:
r = _a.sent();
if (!r.ok)
throw new Error('تعذّر قراءة سجل الجهاز (HTTP ' + r.status + ')');
return [4, r.json()];
case 2:
rows = _a.sent(), sr = Array.isArray(rows) && rows[0];
if (!sr)
return [2, { status: 'unregistered', code: code }];
sk = String(sr.branch_key || sr.branch || '');
if (sk && branch && sk !== String(branch.key))
return [2, Object.assign({}, sr, { status: 'wrong_branch', real_status: sr.status, product: (allProducts || []).find(function (p) { return String(p.id) === String(sr.product_id); }) || null })];
product = (allProducts || []).find(function (p) { return String(p.id) === String(sr.product_id); }) || (allProducts || []).find(function (p) { return String(p.name || '') === String(sr.product_name || ''); }) || null;
return [2, Object.assign({}, sr, { product: product })];
}
});
});
}
function asRender() {
var root = _asRoot;
if (!root || !root.isConnected)
return;
var rows = _as.list();
var view = rows.map(function (x) { return Object.assign({ _unknown: false }, x); }).concat(_asUnknowns.map(function (x, i) { return Object.assign({ _unknown: true, _unknownIndex: i, name: '❓ غير معروف' }, x); })).sort(function (a, b) { return Number(b.at || 0) - Number(a.at || 0); });
var actions = _as.availableActions();
root.querySelector('[data-scan-list]').innerHTML = view.length ? view.map(function (x) { return x._unknown
? '<article style="display:flex;gap:8px;align-items:center;border:1px solid #fecaca;background:#fff7f7;border-radius:10px;padding:9px;margin-bottom:7px"><div style="min-width:0;flex:1"><b style="font-size:12px;display:block;color:#b91c1c">❓ غير معروف</b><small style="color:#991b1b;direction:ltr;display:block;overflow-wrap:anywhere">' + esc(x.code) + '</small></div><button data-unknown-row="dec" data-i="' + x._unknownIndex + '" style="border:1px solid #fecaca;background:#fff;border-radius:8px;padding:5px 9px">−</button><b style="min-width:20px;text-align:center">' + Number(x.qty || 0) + '</b><button data-unknown-row="inc" data-i="' + x._unknownIndex + '" style="border:1px solid #fecaca;background:#fff;border-radius:8px;padding:5px 9px">+</button><button data-unknown-row="remove" data-i="' + x._unknownIndex + '" style="border:1px solid #fecaca;background:#fff;color:#b91c1c;border-radius:8px;padding:5px 8px">حذف</button></article>'
: '<article style="display:flex;gap:8px;align-items:center;border:1px solid #e2e8f0;border-radius:10px;padding:9px;margin-bottom:7px"><div style="min-width:0;flex:1"><b style="font-size:12px;display:block;overflow-wrap:anywhere">' + esc(x.name || x.code || 'منتج') + '</b><small style="color:#64748b;direction:ltr;display:block">' + esc(x.barcode || x.code || '') + (x.serial ? ' · Serial' : '') + (x.serialStatus === 'in_stock' ? ' · بالمخزون' : '') + '</small>' + (x.pid != null ? '<span data-ser-chip="' + esc(String(x.pid)) + '"></span>' : '') + '</div><button data-row="dec" data-key="' + esc(x.key) + '" style="border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:5px 9px">−</button><b style="min-width:20px;text-align:center">' + Number(x.qty || 0) + '</b><button data-row="inc" data-key="' + esc(x.key) + '" style="border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:5px 9px">+</button><button data-row="remove" data-key="' + esc(x.key) + '" style="border:1px solid #fecaca;background:#fff7f7;color:#b91c1c;border-radius:8px;padding:5px 8px">حذف</button></article>'; }).join('') : '<div style="padding:28px 8px;text-align:center;color:#64748b">امسح باركوداً أو سيريال لإضافة أول بند.</div>';
asSerialChips(root);
root.querySelector('[data-count]').textContent = (rows.length + _asUnknowns.length) + ' صنف · ' + (rows.reduce(function (n, x) { return n + (Number(x.qty) || 0); }, 0) + _asUnknowns.reduce(function (n, x) { return n + (Number(x.qty) || 0); }, 0)) + ' قطعة';
root.querySelector('[data-actions]').innerHTML = actions.map(function (a) { return '<button type="button" data-run="' + esc(a.id) + '" style="border:0;border-radius:10px;padding:11px 12px;background:#0f766e;color:#fff;font:900 12px Cairo">' + esc(a.icon || '') + ' ' + esc(a.label) + '</button>'; }).join('');
}
var _serCnt = { t: 0, key: '', map: {} };
function asSerialCounts(pids) {
return __awaiter(this, void 0, void 0, function () {
var key, url, r, map;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
key = pids.slice().sort().join(',') + '|' + (branch && branch.key);
if (_serCnt.key === key && Date.now() - _serCnt.t < 30000)
return [2, _serCnt.map];
url = CONFIG.SUPABASE_URL + '/rest/v1/gmt_serials?product_id=in.(' + pids.map(encodeURIComponent).join(',') + ')&status=eq.in_stock&branch_key=eq.' + encodeURIComponent(branch && branch.key || '') + '&select=product_id,code&limit=5000';
return [4, sbFetchTimeout(url, { headers: sbHeaders() }, 7000)];
case 1:
r = _a.sent();
if (!r.ok)
throw new Error('HTTP ' + r.status);
map = {};
return [4, r.json()];
case 2:
(_a.sent()).forEach(function (x) { (map[String(x.product_id)] = map[String(x.product_id)] || []).push(x.code); });
_serCnt.t = Date.now();
_serCnt.key = key;
_serCnt.map = map;
return [2, map];
}
});
});
}
function asSerialChips(root) {
return __awaiter(this, void 0, void 0, function () {
var spans, prods_1, pids, map_1, _1;
var _this = this;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 2, , 3]);
spans = [].slice.call(root.querySelectorAll('[data-ser-chip]'));
if (!spans.length || !window.GMTSerial)
return [2];
prods_1 = {};
spans.forEach(function (sp) { var pid = sp.getAttribute('data-ser-chip'), p = (allProducts || []).find(function (q) { return String(q.id) === pid; }); if (p && (GMTSerial.need(p) || (GMTSerial.isDevice && GMTSerial.isDevice(p))))
prods_1[pid] = p; });
pids = Object.keys(prods_1);
if (!pids.length)
return [2];
return [4, asSerialCounts(pids)];
case 1:
map_1 = _a.sent();
spans.forEach(function (sp) {
var pid = sp.getAttribute('data-ser-chip'), p = prods_1[pid];
if (!p)
return;
var codes = map_1[pid] || [], n = codes.length, m = Number(p[branch && branch.key]) || 0;
var note = n === 0 ? 'ما في أرقام مسجَّلة بعد' : (n < m ? 'الباقي ' + (m - n) + ' بلا رقم' : (n > m ? '⚠️ أرقام أكثر من الرصيد' : 'مكتملة'));
sp.innerHTML = '<span style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:4px"><span data-ser-n style="font-size:11.5px;font-weight:800;background:' + (n > m ? '#fffbeb' : '#eff6ff') + ';border:1px solid ' + (n > m ? '#fcd34d' : '#bfdbfe') + ';border-radius:999px;padding:2px 9px">🔢 ' + n + ' مسجَّلة من ' + m + '</span><small style="color:#64748b">' + esc(note) + '</small>' + (n ? '<button type="button" data-ser-list="' + esc(pid) + '" style="border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:2px 8px;font:inherit;font-size:11px;cursor:pointer">🔍 الأرقام</button>' : '') + (n < m ? '<button type="button" data-ser-add="' + esc(pid) + '" style="border:0;background:#D5001C;color:#fff;border-radius:8px;padding:3px 9px;font:inherit;font-size:11px;font-weight:800;cursor:pointer">➕ إضافة رقم</button>' : '') + '</span>';
var ab = sp.querySelector('[data-ser-add]');
if (ab)
ab.onclick = function () { return withSerialStock(function (S) { return S.addFor(pid, branch.key, { onDone: function () { _serCnt.t = 0; asSerialChips(root); } }); }); };
var b = sp.querySelector('[data-ser-list]');
if (b)
b.onclick = function () {
var pm = modal('gmt-adminscan-serials', "<section data-gmt-modal style=\"width:100%;max-width:440px;;max-height:80vh;overflow:auto;background:#fff;border-radius:14px;padding:14px\"><header style=\"display:flex;justify-content:space-between;align-items:center\"><b>" + esc(p.name || '') + ' — ' + n + ' رقم</b><button data-close style="border:0;background:#f1f5f9;border-radius:8px;padding:4px 10px">إغلاق</button></header><div style="margin-top:8px">' + codes.map(function (c) { return '<button type="button" data-ser-code="' + esc(c) + '" style="display:block;width:100%;text-align:right;direction:ltr;border:1px solid #e2e8f0;background:#fff;border-radius:8px;padding:8px;margin-bottom:5px;font:inherit;cursor:pointer">' + esc(c) + '</button>'; }).join('') + '</div></section>');
pm.querySelector('[data-close]').onclick = function () { return pm._gmtClose(); };
pm.querySelectorAll('[data-ser-code]').forEach(function (cb) { return cb.onclick = function () { return __awaiter(_this, void 0, void 0, function () { var rs, e_3; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 2, , 3]);
return [4, resolveScanSerial(cb.getAttribute('data-ser-code'))];
case 1:
rs = _a.sent();
pm._gmtClose();
openScanCard(rs);
return [3, 3];
case 2:
e_3 = _a.sent();
apiError('تعذّر فتح الجهاز: ' + e_3.message);
return [3, 3];
case 3: return [2];
}
}); }); }; });
};
});
return [3, 3];
case 2:
_1 = _a.sent();
return [3, 3];
case 3: return [2];
}
});
});
}
var withSerialStock = function (fn) { return global.withSerialStock(fn); };
function openScanCard(result) {
return __awaiter(this, void 0, void 0, function () {
var s, history, wrong, unreg, status, root, cx_1;
var _this = this;
return __generator(this, function (_a) {
_asCard = result.serial || result;
s = _asCard, history = (function () { var h = s.history; if (typeof h === 'string') {
try {
h = JSON.parse(h);
}
catch (_) {
h = [];
}
} return Array.isArray(h) ? h.slice().sort(function (a, b) { return Date.parse(b.at || 0) - Date.parse(a.at || 0); }) : []; })();
wrong = s.status === 'wrong_branch', unreg = s.status === 'unregistered';
status = wrong ? 'تابع لنقطة بيع أخرى' : unreg ? 'رقم غير مسجّل' : (s.status || 'حالة غير معروفة');
root = modal('gmt-adminscan-serial-card', "<section style=\"width:100%;max-width:520px;;max-height:90vh;overflow:auto;background:#fff;border-radius:16px;padding:15px\"><header style=\"display:flex;align-items:center;gap:8px\"><b style=\"font-size:15px;flex:1\">جهاز / رقم تسلسلي</b><button data-close style=\"border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:6px 9px;font:800 12px Cairo\">إغلاق</button></header><div style=\"margin:12px 0;padding:12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px\"><div dir=\"ltr\" style=\"font-weight:900;overflow-wrap:anywhere\">" + esc(s.code || s.serial_no || '') + '</div><div style="font-weight:800;margin-top:5px">' + esc(s.product_name || (s.product && s.product.name) || 'جهاز غير معروف') + '</div><div style="font-size:12px;color:' + (wrong || unreg ? '#b91c1c' : '#475569') + ';font-weight:800;margin-top:5px">' + esc(status) + '</div><div style="font-size:12px;margin-top:4px">الزبون: ' + esc(s.customer_name || '—') + ' · الفاتورة: ' + esc(s.sale_inv_number || s.sale_invoice_id || '—') + '</div><div style="font-size:12px">تاريخ البيع: ' + esc(s.sold_at || s.sale_date || '—') + '</div></div><div style="display:flex;gap:7px;flex-wrap:wrap" data-card-actions>' + (!wrong && !unreg ? '<button data-card="invoice" style="flex:1;border:0;background:#111827;color:#fff;border-radius:9px;padding:9px;font:800 12px Cairo">🧾 الفاتورة</button><button data-card="warranty" style="flex:1;border:1px solid #cbd5e1;background:#fff;border-radius:9px;padding:9px;font:800 12px Cairo">🛡️ الكفالة</button><button data-card="refund" style="flex:1;border:1px solid #fecaca;background:#fff7f7;color:#b91c1c;border-radius:9px;padding:9px;font:800 12px Cairo">↩️ مرتجع</button>' : '') + '</div><div style="margin-top:12px;font-weight:900;font-size:12px">🕘 السجلّ الزمني</div><div style="margin-top:6px">' + (history.length ? history.map(function (ev) { return '<div style="border-top:1px solid #e2e8f0;padding:7px 0;font-size:11px"><b>' + esc(ev.ev || 'حدث') + '</b> · ' + esc(ev.at || '—') + '<div style="color:#64748b">' + esc(ev.ref || '') + ' · ' + esc(ev.by || '') + '</div></div>'; }).join('') : '<div style="font-size:11px;color:#64748b;padding:8px 0">لا توجد أحداث محفوظة في history.</div>') + '</div></section>');
root.querySelector('[data-close]').onclick = function () { return root._gmtClose(); };
if (s.id && isAdmin()) {
cx_1 = document.createElement('div');
root.querySelector('[data-card-actions]').before(cx_1);
withSerialStock(function (S) { return S.mountCard(cx_1, wrong ? Object.assign({}, s, { status: s.real_status || '' }) : s); });
}
root.querySelectorAll('[data-card]').forEach(function (b) { return b.onclick = function () { return __awaiter(_this, void 0, void 0, function () {
var act, inv, e_4, W, wr, wa, w, inv, e_5, inv, e_6;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
act = b.dataset.card;
if (!(act === 'invoice')) return [3, 11];
inv = null;
_a.label = 1;
case 1:
_a.trys.push([1, 9, , 10]);
if (!s.sale_invoice_id) return [3, 3];
return [4, getInvoiceByValue(s.sale_invoice_id, 'id')];
case 2:
inv = _a.sent();
_a.label = 3;
case 3:
if (!(!inv && s.sale_inv_number)) return [3, 5];
return [4, getInvoiceByValue(s.sale_inv_number, 'inv_number')];
case 4:
inv = _a.sent();
_a.label = 5;
case 5:
if (!inv) return [3, 7];
addToHistory(inv);
root._gmtClose();
return [4, openInvDetailModal(inv.id)];
case 6:
_a.sent();
return [3, 8];
case 7:
apiError('لم نعثر على فاتورة البيع المرتبطة بهذا الجهاز');
_a.label = 8;
case 8: return [3, 10];
case 9:
e_4 = _a.sent();
apiError('تعذّر جلب الفاتورة: ' + e_4.message);
return [3, 10];
case 10: return [3, 35];
case 11:
if (!(act === 'warranty')) return [3, 25];
W = global.GMT_DB && GMT_DB.WARRANTY;
if (!W || !W.url || !W.key) {
apiError('تعذّر جلب قسم الكفالة الآن؛ بطاقة الجهاز بقيت مفتوحة');
return [2];
}
_a.label = 12;
case 12:
_a.trys.push([12, 23, , 24]);
return [4, fetch(W.url + '/rest/v1/warranties?serial_no=eq.' + encodeURIComponent(s.code || '') + '&select=short_id,product_name,status,expiry_date&limit=5', { headers: { apikey: W.key, Authorization: 'Bearer ' + W.key } })];
case 13:
wr = _a.sent();
if (!wr.ok)
throw new Error('HTTP ' + wr.status);
return [4, wr.json()];
case 14:
wa = _a.sent();
w = Array.isArray(wa) && wa[0];
if (!(w && w.short_id)) return [3, 15];
global.open('guarantee.html?w=' + encodeURIComponent(w.short_id), '_blank', 'noopener');
return [3, 22];
case 15:
inv = null;
if (!s.sale_invoice_id) return [3, 17];
return [4, getInvoiceByValue(s.sale_invoice_id, 'id')];
case 16:
inv = _a.sent();
_a.label = 17;
case 17:
if (!(!inv && s.sale_inv_number)) return [3, 19];
return [4, getInvoiceByValue(s.sale_inv_number, 'inv_number')];
case 18:
inv = _a.sent();
_a.label = 19;
case 19:
if (!inv) return [3, 21];
addToHistory(inv);
return [4, warrantyFromHistory(inv.id)];
case 20:
_a.sent();
return [3, 22];
case 21:
apiError('لا توجد كفالة محفوظة ولا فاتورة بيع قابلة للفتح');
_a.label = 22;
case 22: return [3, 24];
case 23:
e_5 = _a.sent();
apiError('تعذّر جلب الكفالة: ' + e_5.message);
return [3, 24];
case 24: return [3, 35];
case 25:
if (!(act === 'refund')) return [3, 35];
_a.label = 26;
case 26:
_a.trys.push([26, 34, , 35]);
inv = null;
if (!s.sale_invoice_id) return [3, 28];
return [4, getInvoiceByValue(s.sale_invoice_id, 'id')];
case 27:
inv = _a.sent();
_a.label = 28;
case 28:
if (!(!inv && s.sale_inv_number)) return [3, 30];
return [4, getInvoiceByValue(s.sale_inv_number, 'inv_number')];
case 29:
inv = _a.sent();
_a.label = 30;
case 30:
if (!inv) return [3, 32];
root._gmtClose();
return [4, safeRefundInvoice(inv)];
case 31:
_a.sent();
return [3, 33];
case 32:
apiError('فاتورة البيع غير موجودة');
_a.label = 33;
case 33: return [3, 35];
case 34:
e_6 = _a.sent();
apiError(e_6.message);
return [3, 35];
case 35: return [2];
}
});
}); }; });
return [2];
});
});
}
function addAdminScanValue(value) {
return __awaiter(this, void 0, void 0, function () {
var code, r_1, list, pick_1, e_7;
var _this = this;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!_as || _asBusy)
return [2];
code = String(value || '').trim();
if (!code)
return [2];
_asBusy = true;
_a.label = 1;
case 1:
_a.trys.push([1, 6, 7, 8]);
return [4, _as.add(code)];
case 2:
r_1 = _a.sent();
if (!(r_1.type === 'pick')) return [3, 3];
list = (r_1.candidates || []).map(function (c, i) { return '<button data-candidate="' + i + '" style="display:block;width:100%;text-align:right;border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:8px;margin:4px 0;font:12px Cairo">' + esc(c.code) + ' · ' + esc(c.kind || '') + ' · ' + esc(c.why || '') + '</button>'; }).join('');
pick_1 = modal('gmt-adminscan-pick', "<section style=\"width:100%;max-width:440px;;background:#fff;border-radius:14px;padding:14px\"><b>اختر الرقم الصحيح</b><div style=\"margin-top:8px\">" + list + '</div><button data-close style="margin-top:7px;border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:8px;font:12px Cairo">إلغاء</button></section>');
pick_1.querySelector('[data-close]').onclick = function () { return pick_1.remove(); };
pick_1.querySelectorAll('[data-candidate]').forEach(function (b) { return b.onclick = function () { return __awaiter(_this, void 0, void 0, function () { var chosen; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
pick_1.remove();
return [4, _as.choose(r_1.candidates[Number(b.dataset.candidate)])];
case 1:
chosen = _a.sent();
return [4, handleAdminScanResult(chosen)];
case 2:
_a.sent();
return [2];
}
}); }); }; });
return [3, 5];
case 3: return [4, handleAdminScanResult(r_1)];
case 4:
_a.sent();
_a.label = 5;
case 5:
try {
if (navigator.vibrate)
navigator.vibrate(r_1.type === 'unknown' ? [40, 35, 40] : 25);
}
catch (_) { }
try {
if (global.GMTSound && GMTSound.play)
GMTSound.play(r_1.type === 'unknown' ? 'error' : 'scan');
}
catch (_) { }
asRender();
return [3, 8];
case 6:
e_7 = _a.sent();
apiError('تعذّر تحليل المسح: ' + e_7.message);
return [3, 8];
case 7:
_asBusy = false;
return [7];
case 8: return [2];
}
});
});
}
function handleAdminScanResult(r) {
return __awaiter(this, void 0, void 0, function () {
var code, root;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!r)
return [2];
if (!(r.type === 'serial-sold')) return [3, 2];
return [4, openScanCard(r)];
case 1:
_a.sent();
return [2];
case 2:
if (r.type === 'unknown') {
code = r.code || r.raw || '';
asUnknownAdd(code);
root = _asRoot;
if (root)
root.querySelector('[data-status]').textContent = '❓ قراءة غير معروفة؛ أُبقيت في القائمة الحمراء ويمكن إرسالها للجرد للمراجعة.';
}
else if (_asRoot) {
_asActionKinds.push('known');
_asRoot.querySelector('[data-status]').textContent = r.type === 'dup' ? 'زادت كمية البند الموجود.' : 'أُضيف البند إلى القائمة.';
}
return [2];
}
});
});
}
function openAdminScanner() {
var _this = this;
if (!isAdmin())
return apiError('الماسح الموحّد متاح للأدمن فقط');
if (!global.GMTAdminScan || !global.GMTSerial)
return apiError('نواة الماسح أو محلّل السيريال غير محمّل');
if (!branch || !branch.key)
return apiError('لم يتم تحديد فرع نقطة البيع');
_as = GMTAdminScan.create({ products: (allProducts || []).filter(function (p) { return !p._is_offer; }), branch: branch.key, resolveSerial: resolveScanSerial });
_as.registerAction({ id: 'count', label: 'إرسال البنود إلى الجرد', icon: '📋', when: function (rows) { return rows.length > 0; }, run: function (rows) { return __awaiter(_this, void 0, void 0, function () {
var countRows, _loop_1, countRows_1, countRows_1_1, row, e_8_1, _asModal;
var e_8, _a;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (typeof _scCounts === 'undefined' || typeof _scPersist !== 'function')
throw new Error('شاشة الجرد غير جاهزة');
countRows = rows.concat(_asUnknowns.map(function (x) { return ({ code: x.code, qty: x.qty }); }));
_loop_1 = function (row) {
var pid, old, next, choice, unknown;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
pid = row.pid != null ? String(row.pid) : (row.product && row.product.id != null ? String(row.product.id) : '');
if (!pid) return [3, 4];
old = _scCounts[pid];
next = Number(row.qty) || 1;
if (!(old !== undefined && global.GMTAsk && GMTAsk.choose)) return [3, 2];
return [4, GMTAsk.choose('للمنتج «' + (row.name || '') + '» يوجد عدّ سابق (' + old + ').', { title: 'تحديث العدد في الجرد', choices: [{ k: 'add', t: 'أضف على المعدود', pri: 1 }, { k: 'replace', t: 'استبدل بالعدد الممسوح' }] })];
case 1:
choice = _c.sent();
if (!choice)
return [2, "continue"];
next = choice === 'replace' ? next : Number(old) + next;
return [3, 3];
case 2:
if (old !== undefined)
next = Number(old) + next;
_c.label = 3;
case 3:
_scCounts[pid] = next;
_scOrder = [pid].concat((_scOrder || []).filter(function (x) { return String(x) !== pid; }));
return [3, 5];
case 4:
unknown = String(row.code || row.barcode || row.name || '').trim();
if (unknown)
_scUnk[unknown] = (Number(_scUnk[unknown]) || 0) + (Number(row.qty) || 1);
_c.label = 5;
case 5: return [2];
}
});
};
_b.label = 1;
case 1:
_b.trys.push([1, 6, 7, 8]);
countRows_1 = __values(countRows), countRows_1_1 = countRows_1.next();
_b.label = 2;
case 2:
if (!!countRows_1_1.done) return [3, 5];
row = countRows_1_1.value;
return [5, _loop_1(row)];
case 3:
_b.sent();
_b.label = 4;
case 4:
countRows_1_1 = countRows_1.next();
return [3, 2];
case 5: return [3, 8];
case 6:
e_8_1 = _b.sent();
e_8 = { error: e_8_1 };
return [3, 8];
case 7:
try {
if (countRows_1_1 && !countRows_1_1.done && (_a = countRows_1.return)) _a.call(countRows_1);
}
finally { if (e_8) throw e_8.error; }
return [7];
case 8:
_scPersist();
_asUnknowns = [];
_asUnknownUndo = [];
_asActionKinds = [];
asUnknownPersist();
try {
if (_asCameraStop)
_asCameraStop();
}
catch (_) { }
_asCameraStop = null;
_asModal = document.getElementById('gmt-admin-scanner');
if (_asModal) {
if (_asModal._gmtModal)
_asModal._gmtModal.close();
else
_asModal.remove();
}
_asRoot = null;
openStockCount();
return [2, { added: rows.length }];
}
});
}); } });
_asRoot = modal('gmt-admin-scanner', "<section style=\"width:100%;max-width:700px;;max-height:94vh;display:flex;flex-direction:column;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 20px 60px #0004\"><header style=\"background:#111827;color:#fff;padding:12px 14px;display:flex;align-items:center;gap:8px\"><b style=\"flex:1\">📡 ماسح الأدمن</b><button data-close style=\"border:1px solid #ffffff66;background:#ffffff16;color:#fff;border-radius:8px;padding:7px 10px;font:800 12px Cairo\">→ رجوع</button></header><div style=\"padding:12px;display:flex;gap:7px\"><input data-entry type=\"search\" placeholder=\"امسح أو اكتب باركود / IMEI / Serial\" autocomplete=\"off\" style=\"min-width:0;flex:1;border:1px solid #cbd5e1;border-radius:10px;padding:11px;font:14px Cairo\"><button data-camera style=\"border:1px solid #cbd5e1;background:#fff;border-radius:10px;padding:0 13px;font-size:20px\" title=\"الكاميرا\">▦</button></div><div data-status role=\"status\" style=\"padding:0 13px 8px;color:#64748b;font-size:11px;min-height:20px\">امسح عدة منتجات؛ الماسح لا يغيّر المخزون.</div><div style=\"padding:0 13px 8px;font-size:12px;font-weight:900\" data-count></div><div data-scan-list style=\"overflow:auto;min-height:120px;max-height:43vh;padding:0 12px 10px\"></div><div data-actions style=\"padding:10px 12px;border-top:1px solid #e2e8f0;display:flex;gap:7px;flex-wrap:wrap\"></div><footer style=\"padding:10px 12px;border-top:1px solid #e2e8f0;display:flex;gap:7px\"><button data-undo style=\"flex:1;border:1px solid #cbd5e1;background:#fff;border-radius:9px;padding:10px;font:800 12px Cairo\">تراجع</button><button data-clear style=\"flex:1;border:1px solid #fecaca;background:#fff7f7;color:#b91c1c;border-radius:9px;padding:10px;font:800 12px Cairo\">تفريغ القائمة</button></footer></section>", closeAdminScanner);
_asRoot.querySelector('[data-close]').onclick = closeAdminScanner;
var entry = _asRoot.querySelector('[data-entry]');
entry.addEventListener('keydown', function (e) { if (e.key === 'Enter') {
e.preventDefault();
var v = entry.value;
entry.value = '';
addAdminScanValue(v);
} });
_asRoot.querySelector('[data-camera]').onclick = function () {
if (!global.GMTScan || !GMTScan.camera) {
_asRoot.querySelector('[data-status]').textContent = 'الكاميرا غير متاحة؛ استخدم قارئ الباركود أو حقل الإدخال.';
return;
}
try {
if (_asCameraStop)
_asCameraStop();
_asCameraStop = GMTScan.camera(function (code) { return addAdminScanValue(code); }, { continuous: true, title: '📷 امسح المنتجات بالتتابع' }) || null;
}
catch (e) {
apiError('تعذّر تشغيل الكاميرا: ' + e.message);
}
};
_asRoot.querySelector('[data-undo]').onclick = function () {
var kind = _asActionKinds.pop();
if (kind === 'unknown') {
_asUnknowns = _asUnknownUndo.pop() || [];
asUnknownPersist();
asRender();
}
else if (kind === 'both-known') {
_as.undo();
_asUnknowns = _asUnknownUndo.pop() || [];
asUnknownPersist();
asRender();
}
else if (kind === 'both-unknown') {
_asUnknowns = _asUnknownUndo.pop() || [];
asUnknownPersist();
asRender();
}
else if (kind === 'known' || _as.undo()) {
if (kind !== 'known')
_asActionKinds = [];
asRender();
}
else
apiError('لا يوجد إجراء للتراجع عنه');
};
_asRoot.querySelector('[data-clear]').onclick = function () { return __awaiter(_this, void 0, void 0, function () { var ok, _a; return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (!_as.list().length && !_asUnknowns.length)
return [2, apiError('القائمة فارغة')];
if (!global.GMTAsk) return [3, 2];
return [4, GMTAsk.confirm('تفريغ قائمة المسح؟ ستُحذف المسودة المحلية لهذا الفرع.', { title: 'تأكيد التفريغ', danger: true })];
case 1:
_a = _b.sent();
return [3, 3];
case 2:
_a = confirm('تفريغ قائمة المسح؟');
_b.label = 3;
case 3:
ok = _a;
if (ok) {
_asUnknownUndo.push(_asUnknowns.map(function (x) { return (__assign({}, x)); }));
_asActionKinds.push(_as.list().length ? 'both-known' : 'both-unknown');
_as.clear();
_asUnknowns = [];
asUnknownPersist();
asRender();
}
return [2];
}
}); }); };
_asRoot.querySelector('[data-scan-list]').addEventListener('click', function (e) {
var u = e.target.closest('[data-unknown-row]');
if (u) {
var i = Number(u.dataset.i), x = _asUnknowns[i];
if (!x)
return;
_asUnknownUndo.push(_asUnknowns.map(function (v) { return (__assign({}, v)); }));
_asActionKinds.push('unknown');
if (u.dataset.unknownRow === 'inc')
x.qty++;
else if (u.dataset.unknownRow === 'dec')
x.qty = Math.max(0, Number(x.qty) - 1);
else
_asUnknowns.splice(i, 1);
_asUnknowns = _asUnknowns.filter(function (v) { return Number(v.qty) > 0; });
asUnknownPersist();
asRender();
return;
}
var b = e.target.closest('[data-row]');
if (!b)
return;
var k = b.dataset.key;
_asActionKinds.push('known');
if (b.dataset.row === 'inc')
_as.inc(k);
else if (b.dataset.row === 'dec')
_as.dec(k);
else
_as.remove(k);
asRender();
});
_asRoot.querySelector('[data-actions]').addEventListener('click', function (e) { return __awaiter(_this, void 0, void 0, function () { var b, r; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
b = e.target.closest('[data-run]');
if (!b)
return [2];
_asBusy = true;
_a.label = 1;
case 1:
_a.trys.push([1, , 3, 4]);
return [4, _as.runAction(b.dataset.run)];
case 2:
r = _a.sent();
if (!r.ok)
apiError('تعذّر تنفيذ الإجراء: ' + r.error);
else if (b.dataset.run !== 'count')
showToast('تم تنفيذ الإجراء', 'ok');
return [3, 4];
case 3:
_asBusy = false;
if (_asRoot)
asRender();
return [7];
case 4: return [2];
}
}); }); });
asRender();
setTimeout(function () { return entry.focus(); }, 100);
}
global.openAdminScanner = openAdminScanner;
var _stRows = [], _stUnknown = [], _stBranches = [], _stFrom = '', _stTo = '', _stBusy = false, _stCamStop = null, _stRoot = null;
function stKey() { return 'gmt_pos_scan_transfer_' + _stFrom + '_' + _stTo; }
function stPersist() { try {
localStorage.setItem(stKey(), JSON.stringify({ rows: _stRows, unknown: _stUnknown }));
}
catch (_) { } }
function stRestore() { try {
var x = JSON.parse(localStorage.getItem(stKey()) || '{}');
_stRows = Array.isArray(x.rows) ? x.rows : [];
_stUnknown = Array.isArray(x.unknown) ? x.unknown : [];
}
catch (_) {
_stRows = [];
_stUnknown = [];
} }
function stRender() {
if (!_stRoot || !_stRoot.isConnected)
return;
var units = _stRows.reduce(function (n, x) { return n + Number(x.qty || 0); }, 0);
_stRoot.querySelector('[data-st-count]').textContent = _stRows.length + ' صنف · ' + units + ' قطعة';
_stRoot.querySelector('[data-st-rows]').innerHTML = _stRows.map(function (x, i) { return '<div style="display:flex;gap:7px;align-items:center;border:1px solid #e2e8f0;border-radius:9px;padding:8px;margin:5px 0"><div style="min-width:0;flex:1"><b style="font-size:12px">' + esc(x.name) + '</b><small style="display:block;color:#64748b;direction:ltr">' + esc(x.barcode) + '</small></div><button data-st="dec" data-i="' + i + '">−</button><input data-st="qty" data-i="' + i + '" type="number" min="1" value="' + Number(x.qty || 1) + '" style="width:54px;padding:5px;border:1px solid #cbd5e1;border-radius:7px"><button data-st="inc" data-i="' + i + '">+</button><button data-st="del" data-i="' + i + '" style="color:#b91c1c">حذف</button></div>'; }).join('') || '<div style="padding:18px;text-align:center;color:#64748b">لم تُضف أي قطعة بعد.</div>';
_stRoot.querySelector('[data-st-unknown]').innerHTML = _stUnknown.map(function (x) { return '<div style="padding:6px 8px;margin:4px 0;background:#fff1f2;color:#b91c1c;border:1px solid #fecaca;border-radius:8px;font-size:11px">❓ غير معروف: <span dir="ltr">' + esc(x) + '</span> — لم يُدرج في الفاتورة</div>'; }).join('');
}
function stAdd(code) {
var q = String(code || '').trim();
if (!q || !_stRoot)
return;
var hits = (allProducts || []).filter(function (p) { return !p._is_offer && String(p.barcode || '').trim() === q; });
if (!hits.length && global.GMTSuggest && GMTSuggest.hitsProduct)
hits = (allProducts || []).filter(function (p) { return !p._is_offer && GMTSuggest.hitsProduct(q.toLowerCase(), p); });
var p = hits[0];
if (!p) {
if (!_stUnknown.includes(q))
_stUnknown.unshift(q);
stRender();
stPersist();
_stRoot.querySelector('[data-st-msg]').textContent = 'هذا الباركود غير معروف؛ لم نضفه إلى الفاتورة.';
try {
if (navigator.vibrate)
navigator.vibrate([40, 40, 40]);
}
catch (_) { }
return;
}
var old = _stRows.find(function (x) { return String(x.id) === String(p.id); });
if (old) {
old.qty = Number(old.qty || 0) + 1;
_stRows = [old].concat(_stRows.filter(function (x) { return x !== old; }));
}
else
_stRows.unshift({ id: p.id, name: p.name, barcode: p.barcode || q, image_url: p.image_url || null, qty: 1, unit_cost: Number(p.cost_price) || 0, sale_price: Number(p.price) || 0 });
stPersist();
stRender();
_stRoot.querySelector('[data-st-msg]').textContent = 'أُضيف: ' + (p.name || q);
try {
if (navigator.vibrate)
navigator.vibrate(25);
if (global.GMTSound && GMTSound.play)
GMTSound.play('scan');
}
catch (_) { }
}
function openScanTransfer() {
return __awaiter(this, void 0, void 0, function () {
var root, d, r, e_9, opt, reload, entry;
var _this = this;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!isAdmin())
return [2, apiError('نقل المخزون بالمسح متاح للأدمن فقط')];
if (!global.GMTStock || typeof GMTStock.createTransfer !== 'function')
return [2, apiError('مسار نقل المخزون غير محمّل؛ لم يتم إنشاء أي فاتورة')];
if (!branch || !branch.key)
return [2, apiError('اختر فرع نقطة البيع أولاً')];
_stBusy = false;
_stFrom = String(branch.key);
_stTo = String(branch.key);
_stRows = [];
_stUnknown = [];
root = modal('gmt-scan-transfer', "<section style=\"width:100%;max-width:720px;;max-height:94vh;display:flex;flex-direction:column;background:#fff;border-radius:16px;overflow:hidden\"><header style=\"background:#111827;color:#fff;padding:12px;display:flex;align-items:center;gap:8px\"><b style=\"flex:1\">🔁 نقل بالمسح</b><button data-st-close style=\"background:#ffffff20;color:#fff;border:1px solid #ffffff66;border-radius:8px;padding:7px 10px\">→ رجوع</button></header><div style=\"padding:12px;display:grid;grid-template-columns:1fr 1fr;gap:8px\"><label style=\"font-size:11px;font-weight:800\">من فرع<select data-from style=\"display:block;width:100%;padding:9px;border:1px solid #cbd5e1;border-radius:8px;font:12px Cairo\"></select></label><label style=\"font-size:11px;font-weight:800\">إلى فرع<select data-to style=\"display:block;width:100%;padding:9px;border:1px solid #cbd5e1;border-radius:8px;font:12px Cairo\"></select></label></div><div style=\"padding:0 12px 9px;display:flex;gap:7px\"><input data-st-entry placeholder=\"امسح الباركود ثم Enter\" style=\"min-width:0;flex:1;padding:10px;border:1px solid #cbd5e1;border-radius:9px;font:14px Cairo\"><button data-st-camera title=\"الكاميرا\" style=\"border:1px solid #cbd5e1;border-radius:9px;background:#fff;padding:0 13px\">▦</button></div><div data-st-msg style=\"padding:0 12px 6px;min-height:20px;color:#64748b;font-size:11px\"></div><div data-st-count style=\"padding:0 12px 8px;font-weight:900;font-size:12px\"></div><div data-st-unknown style=\"padding:0 12px;max-height:80px;overflow:auto\"></div><div data-st-rows style=\"padding:0 12px 10px;overflow:auto;min-height:100px;max-height:42vh\"></div><footer style=\"padding:10px 12px;border-top:1px solid #e2e8f0;display:flex;gap:7px\"><button data-st-create style=\"flex:1;border:0;border-radius:9px;background:#15803d;color:#fff;padding:11px;font:900 12px Cairo\">✅ أنشئ فاتورة النقل</button><button data-st-clear style=\"border:1px solid #cbd5e1;border-radius:9px;background:#fff;padding:11px;font:800 12px Cairo\">تفريغ</button></footer></section>");
_stRoot = root;
d = CONFIG.SUPABASE_URL + '/rest/v1/inv_columns?is_branch=eq.true&select=key_name,display_name&order=sort_order.asc';
_a.label = 1;
case 1:
_a.trys.push([1, 4, , 5]);
return [4, sbFetchTimeout(d, { headers: sbHeaders() }, 8000)];
case 2:
r = _a.sent();
if (!r.ok)
throw new Error('HTTP ' + r.status);
return [4, r.json()];
case 3:
_stBranches = _a.sent();
if (!Array.isArray(_stBranches))
_stBranches = [];
return [3, 5];
case 4:
e_9 = _a.sent();
_stBranches = [];
root.querySelector('[data-st-msg]').textContent = 'تعذّر تحميل قائمة الفروع: ' + e_9.message;
return [3, 5];
case 5:
if (!_stBranches.some(function (x) { return x.key_name === branch.key; }))
_stBranches.unshift({ key_name: branch.key, display_name: branch.name || branch.key });
opt = _stBranches.map(function (x) { return '<option value="' + esc(x.key_name) + '">' + esc(x.display_name || x.key_name) + '</option>'; }).join('');
root.querySelector('[data-from]').innerHTML = opt;
root.querySelector('[data-to]').innerHTML = opt;
root.querySelector('[data-to]').value = branch.key;
reload = function () { _stFrom = root.querySelector('[data-from]').value; _stTo = root.querySelector('[data-to]').value; stRestore(); stRender(); };
root.querySelector('[data-from]').onchange = reload;
root.querySelector('[data-to]').onchange = reload;
reload();
entry = root.querySelector('[data-st-entry]');
entry.addEventListener('keydown', function (e) { if (e.key === 'Enter') {
e.preventDefault();
var q = entry.value;
entry.value = '';
stAdd(q);
} });
root.querySelector('[data-st-rows]').addEventListener('click', function (e) { var b = e.target.closest('[data-st]'); if (!b)
return; var i = Number(b.dataset.i), x = _stRows[i]; if (!x)
return; if (b.dataset.st === 'inc')
x.qty++;
else if (b.dataset.st === 'dec')
x.qty = Math.max(1, Number(x.qty) - 1);
else if (b.dataset.st === 'del')
_stRows.splice(i, 1); stPersist(); stRender(); });
root.querySelector('[data-st-rows]').addEventListener('change', function (e) { var inp = e.target.closest('[data-st="qty"]'); if (!inp)
return; var x = _stRows[Number(inp.dataset.i)]; if (x)
x.qty = Math.max(1, Math.floor(Number(inp.value) || 1)); stPersist(); stRender(); });
root.querySelector('[data-st-camera]').onclick = function () { if (!global.GMTScan || !GMTScan.camera) {
root.querySelector('[data-st-msg]').textContent = 'الكاميرا غير متاحة؛ استخدم قارئ الباركود.';
return;
} try {
if (_stCamStop)
_stCamStop();
_stCamStop = GMTScan.camera(stAdd, { continuous: true, title: 'امسح منتجات النقل بالتتابع' }) || null;
}
catch (e) {
apiError(e.message);
} };
root.querySelector('[data-st-close]').onclick = function () { if (_stCamStop)
_stCamStop(); root._gmtClose(); };
root.querySelector('[data-st-clear]').onclick = function () { return __awaiter(_this, void 0, void 0, function () { var U, sr_1, su_1, ok, _a; return __generator(this, function (_b) {
switch (_b.label) {
case 0:
U = global.GMTUndoCore;
if (U && U.act) {
if (!_stRows.length && !_stUnknown.length)
return [2];
sr_1 = _stRows, su_1 = _stUnknown;
U.act('pos-transfer', { label: 'تفريغ قائمة النقل', run: function () { _stRows = []; _stUnknown = []; stPersist(); stRender(); }, undo: function () { _stRows = sr_1; _stUnknown = su_1; stPersist(); stRender(); } }, { seconds: 10 });
return [2];
}
if (!global.GMTAsk) return [3, 2];
return [4, GMTAsk.confirm('تفريغ قائمة النقل الحالية؟', { title: 'تأكيد', danger: true })];
case 1:
_a = _b.sent();
return [3, 3];
case 2:
_a = confirm('تفريغ قائمة النقل؟');
_b.label = 3;
case 3:
ok = _a;
if (ok) {
_stRows = [];
_stUnknown = [];
stPersist();
stRender();
}
return [2];
}
}); }); };
root.querySelector('[data-st-create]').onclick = function () { return __awaiter(_this, void 0, void 0, function () {
var from, to, units, ok, _a, btn, res, failed, e_10;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (_stBusy)
return [2];
if (!_stRows.length)
return [2, apiError('امسح منتجاً واحداً على الأقل')];
if (!_stFrom || !_stTo || _stFrom === _stTo)
return [2, apiError('يجب اختيار فرعين مختلفين')];
from = _stBranches.find(function (x) { return x.key_name === _stFrom; }) || {}, to = _stBranches.find(function (x) { return x.key_name === _stTo; }) || {};
units = _stRows.reduce(function (n, x) { return n + Number(x.qty || 0); }, 0);
if (!global.GMTAsk) return [3, 2];
return [4, GMTAsk.confirm('إنشاء نقل من ' + (from.display_name || from.key_name) + ' إلى ' + (to.display_name || to.key_name) + '؟\n' + _stRows.length + ' صنف · ' + units + ' قطعة', { title: 'تأكيد فاتورة النقل', okText: 'إنشاء' })];
case 1:
_a = _b.sent();
return [3, 3];
case 2:
_a = confirm('إنشاء فاتورة النقل؟');
_b.label = 3;
case 3:
ok = _a;
if (!ok)
return [2];
_stBusy = true;
btn = root.querySelector('[data-st-create]');
btn.disabled = true;
btn.textContent = 'جارٍ إنشاء النقل…';
_b.label = 4;
case 4:
_b.trys.push([4, 6, 7, 8]);
return [4, GMTStock.createTransfer({ from: _stFrom, fromName: from.display_name || _stFrom, to: _stTo, toName: to.display_name || _stTo, items: _stRows.map(function (x) { return ({ id: x.id, name: x.name, barcode: x.barcode, image_url: x.image_url, qty: Number(x.qty), unit_cost: Number(x.unit_cost) || 0, sale_price: Number(x.sale_price) || 0 }); }), creator: (global.GMTRole && GMTRole.name && GMTRole.name()) || (currentUser && currentUser.display_name) || 'الأدمن', title: 'نقل بالمسح من نقطة البيع' })];
case 5:
res = _b.sent();
if (!res || !res.ok)
throw new Error(res && res.error || 'لم تنشأ فاتورة النقل');
failed = Array.isArray(res.failedItems) ? res.failedItems : [];
try {
localStorage.removeItem(stKey());
}
catch (_) { }
_stRows = [];
_stUnknown = [];
stRender();
btn.textContent = '✅ تم إنشاء النقل';
root.querySelector('[data-st-msg]').innerHTML = '<b style="color:#047857">✅ فاتورة نقل #' + esc(res.transfer && res.transfer.transfer_number || res.transfer && res.transfer.id || '—') + '</b>' + (failed.length ? '<div style="color:#b91c1c;margin-top:6px">تحتاج هذه البنود إلى تسوية: ' + failed.map(function (x) { return esc(x.name || x.product_name || x.id || 'بند'); }).join('، ') + '</div>' : '');
showToast('تم إنشاء فاتورة النقل', 'ok');
return [3, 8];
case 6:
e_10 = _b.sent();
btn.disabled = false;
btn.textContent = '✅ أنشئ فاتورة النقل';
apiError('فشل إنشاء فاتورة النقل: ' + e_10.message);
return [3, 8];
case 7:
_stBusy = false;
return [7];
case 8: return [2];
}
});
}); };
setTimeout(function () { return entry.focus(); }, 100);
return [2];
}
});
});
}
global.openScanTransfer = openScanTransfer;
global.GMTPosScanTools = true;
})(typeof window !== 'undefined' ? window : globalThis);
