(function (global) {
'use strict';
if (global.GMTMyCust)
return;
var PAGE = 50;
var state = { branchKey: '', branchName: '', isAdmin: false, rows: [], offset: 0, hasMore: false, query: '', source: '', busy: false, fallback: false, error: '' };
var esc = function (value) { return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]); }); };
var sourceLabel = function (value) { return global.GMTCustSrc ? global.GMTCustSrc.label(value) : ''; };
function cfg() {
try {
if (global.GMT_DB && GMT_DB.MAIN && GMT_DB.MAIN.url)
return { url: GMT_DB.MAIN.url, key: GMT_DB.MAIN.key };
}
catch (_) { }
try {
if (global.CONFIG && CONFIG.SUPABASE_URL)
return { url: CONFIG.SUPABASE_URL, key: CONFIG.SUPABASE_ANON_KEY || CONFIG.SUPABASE_KEY };
}
catch (_) { }
return null;
}
function headers(d) { return { apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json' }; }
function getRows(offset) {
return __awaiter(this, void 0, void 0, function () {
var d, fields, url, r, _a, _b, _c, fallbackUrl, data;
return __generator(this, function (_d) {
switch (_d.label) {
case 0:
d = cfg();
if (!d || !d.url || !d.key)
throw new Error('إعداد الاتصال غير متاح');
fields = 'id,name,phone,address,source,customer_type,is_blocked,last_invoice,created_at,is_regular';
url = d.url + '/rest/v1/gmt_customers?branch_key=eq.' + encodeURIComponent(state.branchKey) + '&select=' + fields + '&order=created_at.desc&limit=' + PAGE + '&offset=' + offset;
return [4, (typeof global.sbFetchTimeout === 'function' ? global.sbFetchTimeout(url, { headers: headers(d) }, 10000) : fetch(url, { headers: headers(d) }))];
case 1:
r = _d.sent();
_a = !r.ok;
if (!_a) return [3, 3];
_c = (_b = /is_regular|column/i).test;
return [4, r.clone().text().catch(function () { return ''; })];
case 2:
_a = _c.apply(_b, [_d.sent()]);
_d.label = 3;
case 3:
if (!_a) return [3, 5];
fallbackUrl = d.url + '/rest/v1/gmt_customers?branch_key=eq.' + encodeURIComponent(state.branchKey) + '&select=id,name,phone,address,source,customer_type,is_blocked,last_invoice,created_at&order=created_at.desc&limit=' + PAGE + '&offset=' + offset;
return [4, (typeof global.sbFetchTimeout === 'function' ? global.sbFetchTimeout(fallbackUrl, { headers: headers(d) }, 10000) : fetch(fallbackUrl, { headers: headers(d) }))];
case 4:
r = _d.sent();
_d.label = 5;
case 5:
if (!r.ok)
throw new Error('HTTP ' + r.status);
return [4, r.json()];
case 6:
data = _d.sent();
if (!Array.isArray(data))
throw new Error('استجابة سجل العملاء غير صالحة');
return [2, data];
}
});
});
}
function filteredRows() {
var q = state.query.trim().toLocaleLowerCase();
return state.rows.filter(function (c) {
if (state.source === '__empty' && String(c.source || '').trim())
return false;
if (state.source && state.source !== '__empty' && c.source !== state.source)
return false;
if (!q)
return true;
return String(c.name || '').toLocaleLowerCase().includes(q) || String(c.phone || '').toLocaleLowerCase().includes(q);
});
}
function modal() { return document.getElementById('gmt-mycust-modal'); }
function render() {
var _this = this;
var root = modal();
if (!root)
return;
var list = filteredRows();
var sources = (global.GMTCustSrc && GMTCustSrc.LIST) || [];
var chips = __spreadArray(__spreadArray([['', 'الكل']], __read(sources.map(function (x) { return [x.k, x.ic + ' ' + x.t]; })), false), [['__empty', 'بلا مصدر']], false);
root.innerHTML = "\n      <div style=\"position:fixed;top:0;right:0;bottom:0;left:0;z-index:10020;background:#0009;display:flex;align-items:flex-end;justify-content:center;direction:rtl;font-family:inherit;\" data-mycust-backdrop>\n        <section role=\"dialog\" aria-modal=\"true\" aria-label=\"زبائني\" style=\"background:#fff;color:#111;width:100%;max-width:760px;height:94dvh;max-height:900px;;border-radius:18px 18px 0 0;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 12px 50px #0004;\">\n          <header style=\"background:#111827;color:#fff;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:8px;\">\n            <div style=\"min-width:0;\"><div style=\"font-size:16px;font-weight:900;\">👥 زبائني</div><div style=\"font-size:11px;opacity:.8;\">".concat(esc(state.branchName), " \u00B7 ").concat(state.fallback ? 'من الذاكرة المحلية' : 'سجل هذا الفرع', "</div></div>\n            <button type=\"button\" data-action=\"close\" title=\"\u0631\u062C\u0648\u0639\" aria-label=\"\u0631\u062C\u0648\u0639\" style=\"flex:none;border:1px solid #ffffff55;background:#ffffff18;color:#fff;border-radius:10px;padding:8px 12px;font:inherit;font-weight:800;\">\u2192 \u0631\u062C\u0648\u0639</button>\n          </header>\n          <div style=\"padding:12px 14px 8px;border-bottom:1px solid #e5e7eb;\">\n            <input data-search type=\"search\" value=\"").concat(esc(state.query), "\" placeholder=\"\u0627\u0628\u062D\u062B \u0628\u0627\u0644\u0627\u0633\u0645 \u0623\u0648 \u0631\u0642\u0645 \u0627\u0644\u0647\u0627\u062A\u0641\" aria-label=\"\u0627\u0644\u0628\u062D\u062B \u0639\u0646 \u0632\u0628\u0648\u0646\" style=\"box-sizing:border-box;width:100%;border:1px solid #cbd5e1;border-radius:10px;padding:11px 12px;font:inherit;direction:rtl;\">\n            <div data-source-chips style=\"display:flex;gap:6px;overflow-x:auto;padding:9px 0 2px;scrollbar-width:thin;\">").concat(chips.map(function (_a) {
var _b = __read(_a, 2), k = _b[0], t = _b[1];
return "<button type=\"button\" data-source=\"".concat(esc(k), "\" style=\"white-space:nowrap;flex:none;border:1px solid ").concat(state.source === k ? '#111827' : '#d1d5db', ";background:").concat(state.source === k ? '#111827' : '#fff', ";color:").concat(state.source === k ? '#fff' : '#334155', ";border-radius:999px;padding:6px 10px;font:inherit;font-size:11px;font-weight:800;\">").concat(esc(t), "</button>");
}).join(''), "</div>\n            ").concat(state.error ? "<div role=\"status\" style=\"background:#fff7ed;color:#9a3412;border:1px solid #fed7aa;border-radius:9px;padding:8px 10px;margin-top:8px;font-size:11px;font-weight:700;\">".concat(esc(state.error), "</div>") : '', "\n            ").concat(state.fallback ? '<div role="status" style="font-size:11px;color:#92400e;margin-top:5px;">⚠️ تعذّر الاتصال بسجلّ العملاء؛ هذه نسخة محلية قد لا تكون كاملة.</div>' : '', "\n          </div>\n          <div data-list style=\"overflow:auto;flex:1;min-height:0;padding:10px 12px;\">\n            ").concat(state.busy && !state.rows.length ? '<div style="padding:30px;text-align:center;color:#64748b;">جارٍ تحميل زبائن الفرع…</div>' : '', "\n            ").concat(!state.busy && !state.rows.length && !state.error ? '<div style="padding:30px;text-align:center;color:#64748b;">لا توجد نتائج محفوظة للعرض.</div>' : '', "\n            ").concat(list.map(function (c) {
var blocked = !!c.is_blocked;
var src = sourceLabel(c.source);
return "<article data-customer=\"".concat(esc(c.id), "\" style=\"border:1px solid ").concat(blocked ? '#fecaca' : '#e2e8f0', ";background:").concat(blocked ? '#fff7f7' : '#fff', ";border-radius:12px;padding:11px 12px;margin:0 0 9px;min-width:0;\">\n                <div style=\"display:flex;justify-content:space-between;align-items:flex-start;gap:10px;\">\n                  <div style=\"min-width:0;flex:1;\"><div style=\"font-weight:900;font-size:14px;overflow-wrap:anywhere;\">").concat(blocked ? '🚫 محظور · ' : '').concat(esc(c.name || '—')).concat(c.is_regular ? ' <span style="font-size:10px;color:#166534;">⭐ دائم</span>' : '', "</div><div style=\"font-size:12px;color:#475569;direction:ltr;text-align:right;margin-top:3px;\">").concat(esc(c.phone || '—'), "</div><div style=\"font-size:11px;color:#64748b;margin-top:4px;\">").concat(src ? esc(src) : 'بلا مصدر').concat(c.customer_type ? ' · ' + esc(c.customer_type) : '', "</div></div>\n                  <div style=\"display:flex;flex-wrap:wrap;justify-content:flex-end;gap:5px;max-width:54%;\">\n                    ").concat(c.phone ? "<a href=\"tel:".concat(esc(String(c.phone).replace(/[^0-9+]/g, '')), "\" style=\"text-decoration:none;border:1px solid #cbd5e1;border-radius:8px;padding:6px 8px;font-size:11px;font-weight:800;color:#111827;\">\uD83D\uDCDE \u0627\u062A\u0635\u0627\u0644</a>") : '', "\n                    ").concat(!blocked && c.phone ? '<button type="button" data-action="whatsapp" data-phone="' + esc(c.phone) + '" data-name="' + esc(c.name || '') + '" style="border:1px solid #86efac;background:#f0fdf4;color:#166534;border-radius:8px;padding:6px 8px;font:inherit;font-size:11px;font-weight:800;">💬 واتساب</button>' : '', "\n                    <button type=\"button\" data-action=\"invoices\" data-phone=\"").concat(esc(c.phone || ''), "\" data-name=\"").concat(esc(c.name || ''), "\" style=\"border:1px solid #cbd5e1;background:#f8fafc;color:#111827;border-radius:8px;padding:6px 8px;font:inherit;font-size:11px;font-weight:800;\">\uD83E\uDDFE \u0641\u0648\u0627\u062A\u064A\u0631\u0647</button>\n                  </div>\n                </div>\n              </article>");
}).join(''), "\n            ").concat(state.busy && state.rows.length ? '<div style="padding:12px;text-align:center;color:#64748b;">جارٍ تحميل المزيد…</div>' : '', "\n            ").concat(!state.busy && state.hasMore ? '<button type="button" data-action="more" style="display:block;width:100%;border:1px solid #cbd5e1;background:#f8fafc;border-radius:10px;padding:10px;font:inherit;font-weight:800;">عرض المزيد (حتى ٥٠ زبوناً إضافياً)</button>' : '', "\n            ").concat(!state.busy && !list.length && state.rows.length ? '<div style="padding:24px;text-align:center;color:#64748b;">لا توجد نتائج مطابقة للبحث والفلتر.</div>' : '', "\n          </div>\n          <footer style=\"border-top:1px solid #e5e7eb;padding:10px 12px;display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;\">\n            <span style=\"font-size:11px;color:#64748b;\">").concat(list.length, " \u0645\u0639\u0631\u0648\u0636 \u00B7 ").concat(state.rows.length, " \u0645\u062D\u0645\u0651\u0644</span>\n            <button type=\"button\" data-action=\"export\" style=\"border:0;background:#111827;color:#fff;border-radius:9px;padding:9px 12px;font:inherit;font-size:12px;font-weight:900;\">\u2B07\uFE0F \u062C\u0647\u0627\u062A \u0627\u062A\u0635\u0627\u0644 (.vcf)</button>\n          </footer>\n        </section>\n      </div>");
var search = root.querySelector('[data-search]');
if (search) {
search.addEventListener('input', function () { state.query = search.value; render(); var n = modal() && modal().querySelector('[data-search]'); if (n) {
n.focus();
n.setSelectionRange(n.value.length, n.value.length);
} });
}
root.querySelectorAll('[data-source]').forEach(function (btn) { return btn.addEventListener('click', function () { state.source = btn.getAttribute('data-source') || ''; render(); }); });
root.querySelectorAll('[data-action]').forEach(function (btn) { return btn.addEventListener('click', function () { return __awaiter(_this, void 0, void 0, function () {
var action, phone, name;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
action = btn.getAttribute('data-action');
if (!(action === 'close')) return [3, 1];
close();
return [3, 4];
case 1:
if (!(action === 'more')) return [3, 3];
return [4, load(true)];
case 2:
_a.sent();
return [3, 4];
case 3:
if (action === 'export')
exportVcf();
else if (action === 'whatsapp') {
if (global.GMTWhatsApp && GMTWhatsApp.open)
GMTWhatsApp.open(btn.getAttribute('data-phone'), '');
else
notify('واتساب غير متاح حالياً');
}
else if (action === 'invoices') {
if (typeof global.openMyCustInvoices === 'function') {
phone = btn.getAttribute('data-phone');
name = btn.getAttribute('data-name');
close();
global.openMyCustInvoices(phone, name);
}
else
notify('سجل الفواتير غير متاح حالياً');
}
_a.label = 4;
case 4: return [2];
}
});
}); }); });
var backdrop = root.querySelector('[data-mycust-backdrop]');
if (backdrop)
backdrop.addEventListener('click', function (e) { if (e.target === backdrop)
close(); });
}
function notify(message) { try {
if (global.showToast)
showToast(message, 'err');
else
alert(message);
}
catch (_) { } }
function close() { var el = modal(); if (el)
el.remove(); }
function fallbackLocal() {
return __awaiter(this, void 0, void 0, function () {
var q, rows;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!global.GMTCustCache || typeof GMTCustCache.search !== 'function')
return [2, false];
q = state.query || '';
return [4, GMTCustCache.search(q, 200)];
case 1:
rows = _a.sent();
state.rows = (Array.isArray(rows) ? rows : []).filter(function (c) { return String(c.branch_key || '') === state.branchKey; });
state.offset = state.rows.length;
state.hasMore = false;
state.fallback = true;
return [2, state.rows.length > 0];
}
});
});
}
function load(more) {
return __awaiter(this, void 0, void 0, function () {
var start, page, e_1, found, _1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (state.busy)
return [2];
state.busy = true;
state.error = '';
render();
start = more ? state.offset : 0;
_a.label = 1;
case 1:
_a.trys.push([1, 3, 8, 9]);
return [4, getRows(start)];
case 2:
page = _a.sent();
if (more)
state.rows = state.rows.concat(page);
else
state.rows = page;
state.offset = start + page.length;
state.hasMore = page.length === PAGE;
state.fallback = false;
return [3, 9];
case 3:
e_1 = _a.sent();
state.error = 'تعذّر قراءة سجلّ العملاء (' + ((e_1 && e_1.message) || 'خطأ اتصال') + '). لم نعتبر فشل الاتصال صفراً من العملاء.';
if (!!more) return [3, 7];
_a.label = 4;
case 4:
_a.trys.push([4, 6, , 7]);
return [4, fallbackLocal()];
case 5:
found = _a.sent();
if (found)
state.error = 'تعذّرت قراءة السجلّ من الخادم؛ عُرضت البيانات المتاحة في الذاكرة المحلية.';
return [3, 7];
case 6:
_1 = _a.sent();
state.rows = [];
state.fallback = false;
return [3, 7];
case 7: return [3, 9];
case 8:
state.busy = false;
render();
return [7];
case 9: return [2];
}
});
});
}
function exportVcf() {
var rows = filteredRows().filter(function (c) { return global.GMTVcf && GMTVcf.phone(c.phone); });
if (!rows.length) {
notify('لا توجد زبائن بأرقام هاتف ضمن النتائج الحالية');
return;
}
if (!global.GMTVcf || typeof GMTVcf.build !== 'function') {
notify('وحدة جهات الاتصال غير محمّلة');
return;
}
var text = GMTVcf.build(rows, {
branchName: function (c) { return c.branch_name || state.branchName; },
typeLabel: function (c) { return ({ wholesale: 'جملة', retail: 'مفرق', maintenance: 'صيانة' }[c.customer_type] || ''); }
});
var date = global.GMTLedger && GMTLedger.localYMD ? GMTLedger.localYMD(new Date()) : new Date().toISOString().slice(0, 10);
var blob = new Blob([text], { type: 'text/x-vcard' });
var a = document.createElement('a');
var url = URL.createObjectURL(blob);
a.href = url;
a.download = 'GMT-customers-' + date + '.vcf';
document.body.appendChild(a);
a.click();
a.remove();
setTimeout(function () { return URL.revokeObjectURL(url); }, 8000);
try {
if (global.showToast)
showToast('نُزّل ملف جهات الاتصال (' + rows.length + ')', 'ok');
}
catch (_) { }
}
function open(opts) {
opts = opts || {};
var branch = opts.branchKey ? { key: opts.branchKey, name: opts.branchName || opts.branchKey } : (global.branch || {});
if (!branch.key) {
notify('لا يمكن فتح «زبائني» قبل تحديد فرع نقطة البيع');
return;
}
state.branchKey = String(branch.key);
state.branchName = String(branch.name || branch.key);
state.isAdmin = !!opts.isAdmin;
state.rows = [];
state.offset = 0;
state.hasMore = false;
state.query = '';
state.source = '';
state.fallback = false;
state.error = '';
state.busy = false;
close();
var root = document.createElement('div');
root.id = 'gmt-mycust-modal';
root.setAttribute('data-gmt-modal', '');
root.setAttribute('role', 'dialog');
root.setAttribute('aria-modal', 'true');
root._gmtClose = close;
document.body.appendChild(root);
render();
load(false);
}
global.GMTMyCust = { open: open, close: close, exportVcf: exportVcf };
if (typeof module !== 'undefined' && module.exports)
module.exports = global.GMTMyCust;
})(typeof window !== 'undefined' ? window : globalThis);
