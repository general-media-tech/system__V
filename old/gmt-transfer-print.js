(function (global) {
'use strict';
if (global.GMTTransferPrint)
return;
function escHtml(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
function _L(m) { try {
if (global.showLoading)
global.showLoading(m);
}
catch (_) { } }
function _H() { try {
if (global.hideLoading)
global.hideLoading();
}
catch (_) { } }
function _T(m, t) { try {
if (global.showToast)
global.showToast(m, t);
}
catch (_) { } }
function print(t, o) {
o = o || {};
if (!t || !t.id)
return;
var transferId = t.id;
var printWin = window.open('', '_blank', 'width=850,height=1100');
if (!printWin) {
_T('السماح بالنوافذ المنبثقة مطلوبة للطباعة', 'warning');
return;
}
printWin.document.write('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>جارٍ التجهيز...</title><style>body{font-family:Arial,Tahoma,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#fafafa;color:#5b6472;}</style></head><body>جارٍ تجهيز الفاتورة للطباعة...</body></html>');
printWin.document.close();
_L('جارٍ تجهيز الفاتورة للطباعة...');
return (function () {
return __awaiter(this, void 0, void 0, function () {
var items, e_1, list, SH, _live, _1, _lp, totalQty, totalWh, totalMin, totalSale, dateStr, timeStr, statusMap, statusTxt, dualCell, _pOf, rows, _totQty, invTitle, shortNote, _cats, catsLine;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
items = [];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, o.fetchItems(transferId)];
case 2:
items = _a.sent();
if (!Array.isArray(items))
items = [];
return [3, 4];
case 3:
e_1 = _a.sent();
_H();
if (printWin && !printWin.closed)
printWin.close();
_T('تعذّر جلب بيانات الفاتورة: ' + e_1.message, 'error');
return [2];
case 4:
_H();
if (printWin.closed) {
_T('تم إغلاق نافذة الطباعة قبل اكتمال التحميل', 'warning');
return [2];
}
list = items;
SH = o.kind === 'shortage';
_live = [];
_a.label = 5;
case 5:
_a.trys.push([5, 8, , 9]);
if (!o.fetchPrices) return [3, 7];
return [4, o.fetchPrices(__spreadArray([], __read(new Set(list.map(function (i) { return String(i.product_id || '').trim(); }).filter(function (x) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x); }))), false))];
case 6:
_live = (_a.sent()) || [];
_a.label = 7;
case 7: return [3, 9];
case 8:
_1 = _a.sent();
_live = [];
return [3, 9];
case 9:
_lp = function (id) { return (_live || []).find(function (x) { return String(x.id) === String(id); }) || (o.products || []).find(function (x) { return String(x.id) === String(id); }); };
list.forEach(function (it) { var p = _lp(it.product_id); it._w = p ? Number(p.wholesale_price) || 0 : 0; it._m = p ? Number(p.net_cost) || 0 : 0; it._s = p ? (Number(p.price) || Number(it.sale_price) || 0) : (Number(it.sale_price) || 0); });
totalQty = list.reduce(function (s, i) { return s + (Number(i.qty) || 0); }, 0);
totalWh = list.reduce(function (s, i) { return s + (i._w * (Number(i.qty) || 0)); }, 0);
totalMin = list.reduce(function (s, i) { return s + (i._m * (Number(i.qty) || 0)); }, 0);
totalSale = list.reduce(function (s, i) { return s + (i._s * (Number(i.qty) || 0)); }, 0);
dateStr = new Date(t.created_at).toLocaleDateString('ar-SY');
timeStr = new Date(t.created_at).toLocaleTimeString('ar-SY', { hour: '2-digit', minute: '2-digit' });
statusMap = { pending: '🟡 في الطريق', received: '✅ مستلمة', cancelled: '❌ ملغاة' };
statusTxt = statusMap[t.status] || t.status;
dualCell = function (val, qty) {
var v = Number(val) || 0;
var tot = v && qty ? (v * qty).toFixed(2) : '';
return "<td style=\"border:2px solid #222;text-align:center;padding:2px 2px;vertical-align:middle;\">\n      <div style=\"display:block;color:#111;font-size:11px;font-weight:700;min-width:44px;\">".concat(v ? v.toFixed(2) : '', "</div>\n      <div style=\"color:#D5001C;font-size:10px;font-weight:700;margin-top:1px;border-top:1px solid #ffd6da;min-height:13px;\">").concat(tot, "</div>\n    </td>");
};
_pOf = function (id) { return (o.products || []).find(function (x) { return String(x.id) === String(id); }); };
list.forEach(function (it) { if (!it.image_url) {
var p = _pOf(it.product_id);
if (p && p.image_url)
it.image_url = p.image_url;
} });
rows = list.map(function (item, idx) {
var fs = String(window.GMTNameEn ? GMTNameEn(item.product_name || '') : item.product_name || '').length > 38 ? '10px' : '12px';
var imgEl = item.image_url
? "<img src=\"".concat(escHtml(item.image_url), "\" decoding=\"async\" style=\"width:44px;height:44px;object-fit:contain;display:block;margin:0 auto;\" onerror=\"this.style.display='none'\">")
: "<div style=\"width:44px;height:44px;background:#f3f4f6;border-radius:5px;display:flex;align-items:center;justify-content:center;font-size:18px;margin:0 auto;\"></div>";
return "<tr>\n      <td style=\"border:2px solid #222;text-align:center;padding:3px 2px;font-size:11px;vertical-align:middle;\">".concat(idx + 1, "</td>\n      <td style=\"border:2px solid #222;text-align:center;padding:2px 1px;vertical-align:middle;\">").concat(imgEl, "</td>\n      <td style=\"border:2px solid #222;padding:3px 5px;font-size:").concat(fs, ";text-align:right;vertical-align:middle;\">").concat(window.GMTNameEnHTML ? GMTNameEnHTML(item.product_name || '', escHtml) : escHtml(item.product_name || '')).concat(SH && item.notes ? "<div style=\"margin-top:2px;font-size:9.5px;font-weight:700;color:#7c2d12;line-height:1.35;\">\uD83D\uDCDD ".concat(escHtml(item.notes), "</div>") : '', "</td>\n      <td style=\"border:2px solid #222;text-align:center;padding:2px 1px;vertical-align:middle;overflow:hidden;\">").concat(item.barcode
? "<svg class=\"bc-svg\" data-code=\"".concat(escHtml(item.barcode), "\" style=\"width:96%;max-width:96px;height:20px;display:block;margin:0 auto\"></svg>")
: '<span style="font-size:11px">—</span>', "</td>\n      <td style=\"border:2px solid #222;text-align:center;padding:3px 2px;font-size:12px;vertical-align:middle;\">").concat(item.qty || 0, "</td>\n      ").concat(dualCell(item._w, item.qty), "\n      ").concat(dualCell(item._m, item.qty), "\n      ").concat(dualCell(item._s, item.qty), "\n    </tr>");
}).join('');
_totQty = items.reduce(function (s, i) { return s + (Number(i.qty) || 0); }, 0);
invTitle = (t.title || '').trim() || (items.length + ' بند · ' + _totQty + ' قطعة');
shortNote = (t.note || '').trim();
_cats = __spreadArray([], __read(new Set(items.map(function (it) {
var p = _pOf(it.product_id);
return (p && (p.group_name || p.category)) || '';
}).filter(Boolean))), false);
catsLine = _cats.length ? _cats.slice(0, 6).join(' · ') + (_cats.length > 6 ? ' …' : '') : '';
printWin.document.open();
printWin.document.write("<!DOCTYPE html>\n<html lang=\"ar\" dir=\"rtl\">\n<head>\n<meta charset=\"UTF-8\">\n<title>".concat(SH ? 'فاتورة نواقص' : 'فاتورة نقل', " \u2014 ").concat(escHtml(t.transfer_number), "</title>\n<style>\n  @page{margin:8mm 6mm;size:A4 portrait;}\n  *{margin:0;padding:0;box-sizing:border-box;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;color-adjust:exact!important;}\n  body{font-family:Arial,Tahoma,sans-serif;font-size:13px;font-weight:700;color:#111;direction:rtl;background:#fff;}\n  table{border-collapse:collapse;width:100%;}\n  img{max-width:100%;display:block;}\n  .INV-WRAP{width:100%;margin:0;padding:4mm 0;}\n  table{page-break-inside:auto;}\n  tr{page-break-inside:avoid;page-break-after:auto;}\n  thead{display:table-header-group;}\n  @media print{.no-print{display:none!important;}}\n</style>\n</head>\n<body>\n<div class=\"INV-WRAP\">\n\n  <table style=\"width:100%;border-collapse:collapse;margin-bottom:8px;\"><tr>\n    <td style=\"width:36%;vertical-align:top;border:2px solid #d9dee7;\">\n      <table style=\"width:100%;border-collapse:collapse;\">\n        <tr><td style=\"background:#dbe4f7;color:#1f348f;padding:5px 10px;font-size:13px;font-weight:700;border-bottom:2px solid #fff;\">\u0645\u062C\u0645\u0648\u0639\u0629 \u0645\u064A\u062F\u064A\u0627 \u062A\u064A\u0643 \u0627\u0644\u062A\u062C\u0627\u0631\u064A\u0629</td></tr>\n        <tr><td style=\"background:#dbe4f7;color:#1f348f;padding:5px 10px;font-size:12px;font-weight:700;border-bottom:2px solid #fff;\">").concat(SH ? 'نواقص نقطة البيع' : 'نقل داخلي بين الفروع', "</td></tr>\n        <tr><td style=\"padding:5px 10px;font-size:12px;font-weight:700;\">&nbsp;</td></tr>\n      </table>\n    </td>\n    <td style=\"width:28%;text-align:center;vertical-align:middle;padding:6px;border:2px solid #dbe4f7;\">\n      <img src=\"logo.jpg\" style=\"max-width:160px;max-height:80px;object-fit:contain;display:block;margin:0 auto 4px;\" onerror=\"this.onerror=null;this.src=(window.GMT_BRAND&&GMT_BRAND.logo)||this.src\">\n      <div style=\"font-size:11px;color:#1f348f;font-weight:700;\">GMT SYSTEMS</div>\n    </td>\n    <td style=\"width:36%;vertical-align:top;border:2px solid #d9dee7;\">\n      <table style=\"width:100%;border-collapse:collapse;\">\n        <tr><td style=\"background:#dbe4f7;color:#1f348f;padding:5px 9px;font-size:12px;font-weight:700;border:1px solid #fff;width:45%;\">\u0627\u0644\u062A\u0627\u0631\u064A\u062E</td><td style=\"padding:5px 9px;font-size:12px;font-weight:700;border:1px solid #eee;\">").concat(dateStr, "</td></tr>\n        <tr><td style=\"background:#dbe4f7;color:#1f348f;padding:5px 9px;font-size:12px;font-weight:700;border:1px solid #fff;\">\u0627\u0644\u062A\u0648\u0642\u064A\u062A</td><td style=\"padding:5px 9px;font-size:12px;font-weight:700;border:1px solid #eee;\">").concat(timeStr, "</td></tr>\n        <tr><td style=\"background:#dbe4f7;color:#1f348f;padding:5px 9px;font-size:12px;font-weight:700;border:1px solid #fff;\">\u0631\u0642\u0645 \u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629</td><td style=\"padding:5px 9px;font-size:12px;font-weight:700;border:1px solid #eee;\">").concat(escHtml(t.transfer_number), "</td></tr>\n        <tr><td style=\"background:#dbe4f7;color:#1f348f;padding:5px 9px;font-size:12px;font-weight:700;border:1px solid #fff;\">\u0627\u0644\u062D\u0627\u0644\u0629</td><td style=\"padding:5px 9px;font-size:12px;font-weight:700;border:1px solid #eee;\">").concat(statusTxt, "</td></tr>\n        ").concat(SH || !/^[\x21-\x7e]+$/.test(t.transfer_number || '') ? '' : "<tr><td colspan=\"2\" style=\"padding:6px 4px 2px;text-align:center\"><svg class=\"bc-svg\" data-trf-bc data-code=\"".concat(escHtml(t.transfer_number), "\" style=\"height:44px;max-width:100%;display:block;margin:0 auto\"></svg></td></tr>"), "\n      </table>\n    </td>\n  </tr></table>\n\n  <div style=\"border-top:1.5px solid #777;margin:8px 0;\"></div>\n  <div style=\"text-align:center;color:#1f348f;font-weight:700;font-size:18px;padding:7px 0 3px;\">").concat(SH ? 'فاتورة نواقص — قطع غير موجودة في نقطة البيع' : 'فاتورة نقل مخزون داخلي بين الفروع', "</div>\n  ").concat(invTitle ? "<div style=\"text-align:center;color:#111;font-weight:900;font-size:15px;padding:1px 0 5px;\">".concat(escHtml(invTitle), "</div>") : '', "\n  ").concat(catsLine ? "<div style=\"text-align:center;color:#444;font-weight:700;font-size:12px;padding:0 0 5px;\">\u0627\u0644\u0623\u0635\u0646\u0627\u0641: ".concat(escHtml(catsLine), "</div>") : '', "\n  <div style=\"border-top:1.5px solid #777;margin-bottom:7px;\"></div>\n\n  <table style=\"width:100%;margin-bottom:7px;\"><tbody>\n    <tr>\n      <td style=\"background:#dbe4f7;color:#1f348f;padding:4px 8px;font-size:13px;width:18%;\">").concat(SH ? '🏪 نقطة البيع' : '📤 الفرع المُصدِّر', "</td>\n      <td style=\"padding:4px 8px;font-size:13px;width:32%;font-weight:900;color:#D5001C;\">").concat(escHtml(t.from_branch_name), "</td>\n      <td style=\"width:4%;\"></td>\n      <td style=\"background:#dbe4f7;color:#1f348f;padding:4px 8px;font-size:13px;width:14%;\">").concat(SH ? '📋 نوع الفاتورة' : '📥 الفرع المستقبِل', "</td>\n      <td style=\"padding:4px 8px;font-size:13px;font-weight:900;color:").concat(SH ? '#D5001C' : '#047857', ";\">").concat(escHtml(t.to_branch_name), "</td>\n    </tr>\n    <tr>\n      <td style=\"background:#dbe4f7;color:#1f348f;padding:4px 8px;font-size:13px;\">").concat(SH ? 'أعدّ الفاتورة' : 'أنشأ النقل', "</td>\n      <td style=\"padding:4px 8px;font-size:13px;\">").concat(escHtml(t.created_by || '—'), "</td>\n      <td></td>\n      <td style=\"background:#dbe4f7;color:#1f348f;padding:4px 8px;font-size:13px;\">").concat(SH ? 'مسؤول النقطة' : 'المستلم', "</td>\n      <td style=\"padding:4px 8px;font-size:13px;\">").concat(t.received_by ? escHtml(t.received_by) : (SH ? '_____________________' : '— لم يُستلم بعد —'), "</td>\n    </tr>\n  </tbody></table>\n\n  <div style=\"background:#fef3c7;border:1.5px solid #f59e0b;border-radius:6px;padding:8px 12px;font-size:12px;color:#92400e;font-weight:700;margin-bottom:10px;line-height:1.7;\">\n    ").concat(SH ? '🔎 كلّ قطعة في الجدول غير موجودة فعلياً في نقطة البيع. «📝» تحت اسم القطعة = متى دخلت النقطة (حسب النظام) ومن أين. الأسعار من بطاقة المنتج اليوم.' : '📸 تعليمات المستلم: بعد استلام الطرد، وقّع على هذه الفاتورة الورقية واكتب اسمك الكامل، ثم صوّرها وأرسل الصورة لتأكيد الاستلام في النظام.', "\n  </div>\n\n  <table id=\"inv-items-tbl\" style=\"width:100%;table-layout:fixed;margin-bottom:7px;\">\n    <thead><tr>\n      <th style=\"border:2px solid #222;background:#dbe4f7;color:#1f348f;padding:4px 2px;font-size:12px;text-align:center;width:3%;\">#</th>\n      <th style=\"border:2px solid #222;background:#dbe4f7;color:#1f348f;padding:4px 2px;font-size:12px;text-align:center;width:9%;\">\u0627\u0644\u0635\u0648\u0631\u0629</th>\n      <th style=\"border:2px solid #222;background:#dbe4f7;color:#1f348f;padding:4px 5px;font-size:12px;text-align:center;width:20%;\">\u0627\u0633\u0645 \u0627\u0644\u0645\u0646\u062A\u062C</th>\n      <th style=\"border:2px solid #222;background:#dbe4f7;color:#1f348f;padding:4px 2px;font-size:11px;text-align:center;width:14%;\">\u0627\u0644\u0628\u0627\u0631\u0643\u0648\u062F</th>\n      <th style=\"border:2px solid #222;background:#dbe4f7;color:#1f348f;padding:4px 2px;font-size:12px;text-align:center;width:7%;\">\u0627\u0644\u0643\u0645\u064A\u0629</th>\n      <th style=\"border:2px solid #222;background:#dbe4f7;color:#1f348f;padding:3px 2px;font-size:11px;text-align:center;width:12%;\">\u0633\u0639\u0631 \u0627\u0644\u062C\u0645\u0644\u0629<br><span style=\"color:#5b6472;font-size:9px;\">(\u0641\u0631\u062F\u064A/\u0625\u062C\u0645\u0627\u0644\u064A)</span></th>\n      <th style=\"border:2px solid #222;background:#dbe4f7;color:#1f348f;padding:3px 2px;font-size:11px;text-align:center;width:12%;\">\u0627\u0644\u062D\u062F\u0651 \u0627\u0644\u0623\u062F\u0646\u0649<br><span style=\"color:#5b6472;font-size:9px;\">(\u0641\u0631\u062F\u064A/\u0625\u062C\u0645\u0627\u0644\u064A)</span></th>\n      <th style=\"border:2px solid #222;background:#dbe4f7;color:#1f348f;padding:3px 2px;font-size:11px;text-align:center;width:12%;\">\u0633\u0639\u0631 \u0627\u0644\u0645\u0628\u064A\u0639<br><span style=\"color:#5b6472;font-size:9px;\">(\u0641\u0631\u062F\u064A/\u0625\u062C\u0645\u0627\u0644\u064A)</span></th>\n    </tr></thead>\n    <tbody>").concat(rows, "</tbody>\n  </table>\n\n  <table id=\"inv-totals-tbl\" style=\"width:100%;border-collapse:collapse;margin-bottom:7px;table-layout:fixed;\"><tr>\n    <td style=\"border:2px solid #d9dee7;background:#f1f5f9;color:#0f172a;text-align:center;padding:4px 2px;font-size:11px;width:3%;\">\u2211</td>\n    <td style=\"border:2px solid #d9dee7;background:#f1f5f9;color:#0f172a;text-align:center;padding:4px 2px;font-size:11px;width:9%;\"></td>\n    <td style=\"border:2px solid #d9dee7;background:#f1f5f9;color:#0f172a;padding:4px 6px;font-size:12px;text-align:right;width:20%;font-weight:900;\">\u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A\u0627\u062A</td>\n    <td style=\"border:2px solid #1f348f;background:#dbe4f7;color:#1f348f;text-align:center;padding:4px 2px;font-size:11px;width:14%;\"></td>\n    <td style=\"border:2px solid #1f348f;background:#dbe4f7;color:#1f348f;text-align:center;padding:4px 2px;font-size:12px;font-weight:900;width:7%;\">").concat(totalQty, "</td>\n    <td style=\"border:2px solid #1f348f;background:#dbe4f7;color:#D5001C;text-align:center;padding:4px 2px;font-size:11px;font-weight:900;width:12%;\">").concat(totalWh.toFixed(2), "</td>\n    <td style=\"border:2px solid #1f348f;background:#dbe4f7;color:#D5001C;text-align:center;padding:4px 2px;font-size:11px;font-weight:900;width:12%;\">").concat(totalMin.toFixed(2), "</td>\n    <td style=\"border:2px solid #1f348f;background:#dbe4f7;color:#D5001C;text-align:center;padding:4px 2px;font-size:11px;font-weight:900;width:12%;\">").concat(totalSale.toFixed(2), "</td>\n  </tr></table>\n\n  <table class=\"col-profit\" style=\"width:100%;border-collapse:collapse;margin-bottom:7px;\">\n    <tr><td colspan=\"2\" style=\"background:#f1f5f9;color:#0f172a;padding:5px 10px;font-size:13px;font-weight:900;text-align:center;\">\uD83D\uDCCA \u0645\u0644\u062E\u0635 \u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629</td></tr>\n    <tr><td style=\"background:#dbe4f7;color:#1f348f;padding:4px 8px;font-size:12px;width:50%;\">").concat(SH ? 'إجمالي القطع الناقصة' : 'إجمالي القطع المنقولة', "</td><td style=\"background:#dbe4f7;color:#1f348f;text-align:center;padding:4px 8px;font-size:12px;font-weight:900;\">").concat(totalQty, "</td></tr>\n    <tr><td style=\"padding:4px 8px;font-size:12px;\">").concat(SH ? 'قيمة النقص بسعر الجملة' : 'بسعر الجملة', "</td><td style=\"background:#dbe4f7;color:#1f348f;text-align:center;padding:4px 8px;font-size:12px;font-weight:900;\">$ ").concat(totalWh.toFixed(2), "</td></tr>\n    <tr><td style=\"padding:4px 8px;font-size:12px;\">").concat(SH ? 'قيمة النقص بالحدّ الأدنى' : 'بالحدّ الأدنى للبيع', "</td><td style=\"background:#dbe4f7;color:#1f348f;text-align:center;padding:4px 8px;font-size:12px;font-weight:900;\">$ ").concat(totalMin.toFixed(2), "</td></tr>\n    <tr><td style=\"background:#dbe4f7;color:#1f348f;padding:4px 8px;font-size:12px;\">").concat(SH ? 'قيمة النقص بسعر المبيع' : 'سعر المبيع المتوقع', "</td><td style=\"background:#dbe4f7;color:#1f348f;text-align:center;padding:4px 8px;font-size:12px;font-weight:900;\">$ ").concat(totalSale.toFixed(2), "</td></tr>\n    <tr><td colspan=\"2\" style=\"padding:3px 8px;font-size:10px;color:#64748b;text-align:center\">\u0627\u0644\u0623\u0633\u0639\u0627\u0631 \u0645\u0646 \u0628\u0637\u0627\u0642\u0629 \u0627\u0644\u0645\u0646\u062A\u062C \u0648\u0642\u062A \u0627\u0644\u0637\u0628\u0627\u0639\u0629</td></tr>\n  </table>\n\n  <table style=\"width:100%;margin-bottom:14px;\"><tr>\n    <td style=\"width:50%;vertical-align:top;padding-left:8px;border-top:2px solid #374151;text-align:center;padding-top:10px;\">\n      <div style=\"font-size:11px;color:#5b6472;margin-bottom:40px;\">").concat(SH ? 'توقيع مسؤول نقطة البيع' : 'توقيع المُرسِل', "</div>\n      <div style=\"font-size:12px;font-weight:800;\">").concat(escHtml(t.from_branch_name), "</div>\n    </td>\n    <td style=\"width:50%;vertical-align:top;padding-right:8px;border-top:2px solid #374151;text-align:center;padding-top:10px;\">\n      <div style=\"font-size:11px;color:#5b6472;margin-bottom:40px;\">").concat(SH ? 'توقيع الإدارة — الاسم الكامل' : 'توقيع المستلم — الاسم الكامل', "</div>\n      <div style=\"font-size:12px;font-weight:800;\">").concat(t.received_by ? escHtml(t.received_by) : '_____________________', "</div>\n    </td>\n  </tr></table>\n\n  <div style=\"margin-top:10px;font-size:13px;font-weight:700;\">\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645: <span style=\"display:inline-block;min-width:80px;\">").concat(escHtml(t.created_by || 'ادمن'), "</span> &nbsp;&nbsp;&nbsp; \u0646\u0648\u0639 \u0627\u0644\u062D\u0631\u0643\u0629 [ ").concat(SH ? 'نواقص' : 'نقل داخلي', " ]</div>\n  ").concat(shortNote ? "<div style=\"margin-top:8px;border:1.5px solid #b45309;background:#fff7ed;border-radius:6px;padding:6px 9px;font-size:11.5px;font-weight:700;color:#7c2d12;\">\uD83D\uDCDD \u0645\u0644\u0627\u062D\u0638\u0629: ".concat(escHtml(shortNote), "</div>") : '', "\n  <div style=\"text-align:center;margin-top:6px;font-size:12px;font-weight:700;\">\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0637\u0628\u0627\u0639\u0629: ").concat(new Date().toLocaleString('ar-SY'), "</div>\n\n  <div class=\"no-print\" style=\"text-align:center;margin-top:24px;\">\n    <button onclick=\"window.print()\" style=\"background:#D5001C;color:#fff;border:none;padding:12px 32px;border-radius:10px;font-size:14px;font-weight:900;cursor:pointer;font-family:Arial,Tahoma,sans-serif;\">\n      \uD83D\uDDA8\uFE0F \u0637\u0628\u0627\u0639\u0629 \u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629\n    </button>\n  </div>\n\n</div>\n<script src=\"lib/JsBarcode.all.min.js?v=20261003\"></script>\n<script>\n/* \uD83D\uDD27 (2026-08-23) [T9] \u0628\u0644\u0627\u063A \u0627\u0644\u0645\u0627\u0644\u0643: \u00AB\u0639\u0645 \u064A\u0637\u0644\u0639 \u0627\u0644\u0628\u0627\u0631\u0643\u0648\u062F \u0623\u0631\u0642\u0627\u0645 \u0641\u0642\u0637 \u2014 \u0644\u0627\u0632\u0645 \u064A\u0643\u0648\u0646\n   \u0627\u0644\u0628\u0627\u0631\u0643\u0648\u062F \u0627\u0644\u0634\u0631\u064A\u0637\u064A\u00BB. \u0643\u0627\u0646 \u064A\u064F\u0637\u0628\u0639 \u0646\u0635\u0651\u0627\u064B\u061B \u0627\u0644\u0622\u0646 \u064A\u064F\u0631\u0633\u0645 CODE128 \u062D\u0642\u064A\u0642\u064A\u0627\u064B \u0641\u064A \u0643\u0644 \u062E\u0644\u064A\u0629\u060C\n   \u0648\u0645\u0646 \u062A\u0639\u0630\u0651\u0631 \u0631\u0633\u0645\u0647 \u064A\u0639\u0648\u062F \u0646\u0635\u0651\u0627\u064B \u0628\u062F\u0644 \u062E\u0627\u0646\u0629 \u0641\u0627\u0631\u063A\u0629. */\n(function(){\n  function draw(){\n    var els = document.querySelectorAll('svg.bc-svg');\n    els.forEach(function(el){\n      var code = el.getAttribute('data-code') || '';\n      if(!code) return;\n      try{\n        JsBarcode(el, code, { format:'CODE128', width:1.4, height:30,\n          displayValue:true, fontSize:10, margin:0, marginLeft:14, marginRight:14 /* (PRT-F02) */, textMargin:1 });\n      }catch(e){\n        var s=document.createElement('span');\n        s.style.fontSize='11px'; s.textContent=code;\n        el.replaceWith(s);\n      }\n    });\n    /* (TASK-A0535 \u00B7 \u0627\u0644\u0645\u0627\u0644\u0643 seq 913) \u00AB\u0645\u0627 \u0639\u0645 \u0628\u064A\u062D\u0645\u0644\u0648\u0627 \u0627\u0644\u0645\u0646\u062A\u062C\u0627\u062A \u0641\u0639\u0645 \u062A\u0631\u0648\u062D \u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629 \u0644\u0644\u0637\u0628\u0627\u0639\u0629 \u0648\u0641\u064A \u0628\u0646\u0648\u062F \u0646\u0627\u0642\u0635\u0629\u00BB: \u0643\u0627\u0646\u062A \u062A\u0637\u0628\u0639 \u0628\u0639\u062F 500ms \u062B\u0627\u0628\u062A\u0629\n       \u0641\u062A\u0644\u062A\u0642\u0637 \u0627\u0644\u0637\u0628\u0627\u0639\u0629 \u0627\u0644\u0635\u0641\u062D\u0629 \u0648\u0627\u0644\u0635\u0648\u0631 \u0645\u0627 \u0632\u0627\u0644\u062A \u062A\u064F\u062D\u0645\u064E\u0651\u0644 (\u0635\u0641\u062D\u0629 \u0628\u064A\u0636\u0627\u0621 \u00B7 \u0628\u0646\u0648\u062F \u0646\u0627\u0642\u0635\u0629 \u0639\u0644\u0649 \u0627\u0644\u0647\u0627\u062A\u0641) \u21D2 \u0646\u0646\u062A\u0638\u0631 \u0643\u0644\u0651 \u0627\u0644\u0635\u0648\u0631 \u0648\u0627\u0644\u062E\u0637\u0648\u0637 (\u0633\u0642\u0641 12\u062B) */\n    var __pw = null; try { __pw = window.opener && window.opener.GMTPrintWhenReady; } catch (e) {}   /* (PRT-F01) \u0646\u0641\u0633 \u0645\u0643\u0648\u0651\u0646 \u0627\u0644\u0646\u0638\u0627\u0645 */\n    var __go = function(){ window.print(); };\n    if (!window.__noAutoPrint) { if (__pw) __pw(window, __go); else __gmtPrintReady(__go); }\n  }\n  function __gmtPrintReady(cb){var d=false;function go(){if(d)return;d=true;setTimeout(cb,300)}function w(){var a=[].filter.call(document.images,function(i){return !i.complete});var fr=(document.fonts&&document.fonts.ready)||Promise.resolve();fr.then(function(){if(!a.length)return go();var n=a.length;a.forEach(function(i){function f(){if(--n<=0)go()}i.addEventListener('load',f);i.addEventListener('error',f)})})}if(document.readyState==='complete')w();else window.addEventListener('load',w);setTimeout(go,12000)}\n  if(window.JsBarcode) draw();\n  else {\n    var tries=0;\n    var t=setInterval(function(){\n      if(window.JsBarcode || ++tries>40){ clearInterval(t); draw(); }\n    },100);\n  }\n})();\n</script>\n</body></html>"));
printWin.document.close();
return [2];
}
});
});
})();
}
global.GMTTransferPrint = { print: print };
})(typeof window !== 'undefined' ? window : this);
