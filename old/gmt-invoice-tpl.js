(function (global) {
'use strict';
if (global.GMTInvoiceTpl)
return;
var B = "<!DOCTYPE html>\n<html lang=\"ar\" dir=\"rtl\">\n<head>\n<meta charset=\"UTF-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n<title>فاتورة مبيع - خيار B</title>\n<link href=\"https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&display=swap\" rel=\"stylesheet\" media=\"print\" onload=\"this.media='all'\">\n<style>\n/* (2026-10-04 م) نسخةٌ حرفيّة من تصميم المرجع (الصورة ٢٢ اليسرى) — الأشكال والانحناءات والألوان والجداول\n   والعلامة المائيّة كما هي. المحتوى محتوانا: أُضيف ما ليس في المرجع (الفرع · المركز · الأرصدة · الملاحظات\n   · المستخدم · تاريخ الطباعة) وحُذف ما ليس عندنا (سطر الخدمات · البريد · العنوان · رقم الصفحة). */\n@page{ size:A4; margin:0; }\n@media print { * { -webkit-print-color-adjust:exact !important; print-color-adjust:exact !important; color-adjust:exact !important; } }\nhtml,body{ margin:0; padding:0; width:210mm; background:#fff; font-family:'Cairo',Tahoma,Arial,sans-serif; color:#1e293b; }\n.page{ position:relative; width:210mm; min-height:297mm; margin:0 auto; padding-top:8mm; box-sizing:border-box; }\n.invoice{ width:188mm; margin:0 auto; position:relative; }\ntable{ border-collapse:separate; border-spacing:0; }\n/* ── الترويسة: صندوقان أزرقان باهتان والشعار بينهما على الأبيض ── */\n.head{ width:100%; table-layout:fixed; }\n.head>tbody>tr>td{ vertical-align:stretch; }\n.hbox{ background:#eef3fa; border-radius:1.6mm; padding:3.6mm 4.2mm; height:100%; box-sizing:border-box; }\n.co{ width:39%; }\n.co .n{ font-size:20.5px; font-weight:800; color:#1f348f; line-height:1.4; white-space:nowrap; }\n.co .a{ white-space:normal; font-size:13px; color:#475569; font-weight:600; margin-top:.6mm; white-space:nowrap; }\n.co .rule{ height:1px; background:#cfd9ea; margin:3mm 0 2.2mm; }\n.co .b{ font-size:13px; color:#475569; font-weight:600; }\n.co .b b{ color:#1f348f; font-weight:700; }\n.co .c{ font-size:13px; color:#1e293b; font-weight:700; margin-top:.8mm; }\n.lg{ width:22%; text-align:center; vertical-align:middle !important; }\n.lg img{ max-width:46mm; max-height:34mm; }\n.mt{ width:39%; }\n.mt table{ width:100%; }\n.mt td{ font-size:14.5px; padding:1.05mm 0; color:#334155; font-weight:600; }\n.mt .k{ width:38%; color:#475569; white-space:nowrap; }\n.mt .s{ width:6%; text-align:center; color:#526077; }\n.mt .v{ color:#1e293b; font-weight:700; direction:ltr; text-align:right; unicode-bidi:plaintext; }\n.hr{ height:1.2px; background:#b9c6da; margin:2.8mm 0 0; }\n/* ── العنوان ── */\n.ttl{ text-align:center; margin:2.6mm 0 2.2mm; }\n.ttl .t{ display:inline-block; min-width:60mm; font-size:23px; font-weight:800; color:#1f348f; background:#e6edf8; padding:.6mm 10mm; }\n.ttl .s{ font-size:15px; color:#475569; font-weight:600; margin-top:1.4mm; }\n.ttl .s b{ color:#1f348f; font-weight:800; }\n/* ── الزبون ── */\n.cust{ width:100%; table-layout:fixed; border:1px solid #d6dfee; border-radius:1.6mm; background:#f7f9fd; }\n.cust td{ padding:2.6mm 3.4mm; font-size:15px; }\n.cust .k{ width:15%; color:#1f348f; font-weight:800; white-space:nowrap; }\n.cust .v{ width:35%; font-weight:600; color:#1e293b; }\n.cust .k2{ width:15%; color:#475569; font-weight:600; white-space:nowrap; border-inline-start:1px solid #d6dfee; }\n/* ── البنود: رأسٌ أزرق باهت، خطوطٌ فاتحة، صفوفٌ فارغة، وشعارُ العدسة علامةً مائيّة ── */\n.itw{ position:relative; margin-top:3mm; }\n.wm{ position:absolute; left:52%; top:9mm; width:86mm; height:86mm; transform:translateX(-50%); pointer-events:none; z-index:0; }\n.items{ position:relative; z-index:1; width:100%; table-layout:fixed; border:1px solid #d6dfee; border-radius:1.6mm; overflow:hidden; background:transparent; }\n.items th{ background:#dfe8f6; color:#1f348f; font-weight:700; font-size:14px; padding:2.3mm 1.2mm; border-inline-start:1px solid #cfd9ea; }\n.items th:first-child{ border-inline-start:0; }\n.items td{ text-align:center; font-size:14.5px; color:#1e293b; padding:1.6mm 1.2mm; line-height:1.4; border-top:1px solid #e3e9f3; border-inline-start:1px solid #e3e9f3; background:transparent; }\n.items td:first-child{ border-inline-start:0; }\n.items td:nth-child(2){ text-align:right; -webkit-padding-start:3mm;padding-inline-start:3mm; }\n/* ── الخلاصة: صندوقان برأسٍ أزرق باهت وزوايا مستديرة ── */\n.sum{ width:100%; table-layout:fixed; margin-top:3mm; }\n.sum>tbody>tr>td{ vertical-align:top; }\n.box{ border:1px solid #d6dfee; border-radius:1.6mm; overflow:hidden; background:#fff; }\n.sum,.wr,.nt,.qr,.rule2,.ct,.ft{ position:relative; z-index:1; }\n.box .h{ background:#e6edf8; color:#1f348f; font-weight:800; font-size:14.5px; padding:2mm 3.4mm; }\n.box table{ width:100%; }\n.box td{ font-size:14.5px; color:#334155; font-weight:600; padding:1.75mm 3.4mm; border-top:1px solid #e8edf5; }\n.box .v{ text-align:left; direction:ltr; color:#1e293b; font-weight:700; width:42%; }\n.box .net td{ background:#e6edf8; color:#1f348f; font-weight:800; font-size:17.5px; padding:2.4mm 3.4mm; }\n.box .note td{ font-size:12px; color:#1f348f; font-weight:700; background:#f3f6fb; }\n/* ── الضمان ── */\n.wr{ display:flex; align-items:center; gap:2.6mm; margin-top:3mm; background:#eef3fa; border-radius:1.6mm; padding:2.6mm 3.6mm; font-size:14px; font-weight:600; color:#334155; }\n.wr svg{ flex:0 0 auto; }\n/* ── الملاحظات والمستخدم ── */\n.nt{ width:100%; table-layout:fixed; margin-top:2.6mm; border:1px solid #d6dfee; border-radius:1.6mm; background:#f7f9fd; }\n.nt td{ padding:2mm 3.4mm; font-size:14px; }\n.nt .k{ width:15%; color:#1f348f; font-weight:800; }\n.nt .u{ width:32%; color:#475569; font-weight:600; text-align:left; border-inline-start:1px solid #d6dfee; }\n/* ── رموز QR ── */\n.qr{ width:100%; table-layout:fixed; margin-top:2.6mm; }\n.qr>tbody>tr>td{ padding:2.4mm 2mm; vertical-align:middle; }\n.qr .sp{ border-inline-start:1px solid #cfd9ea; }\n.qr .r{ display:flex; align-items:center; gap:3.4mm; }\n.qr .tx{ flex:1; }\n.qr .t{ font-weight:800; color:#1f348f; font-size:16px; display:flex; align-items:center; gap:2mm; margin-bottom:1mm; }\n.qr .x{ font-size:12px; line-height:1.7; color:#334155; font-weight:600; }\n.qr img{ width:20mm; height:20mm; flex:0 0 auto; }\n.rule2{ height:1.2px; background:#b9c6da; margin:2.4mm 0 0; }\n/* ── التواصل والتذييل ── */\n.ct{ display:flex; justify-content:center; align-items:center; gap:3mm; padding:3mm 0 2.6mm; font-size:14px; font-weight:600; color:#334155; }\n.ct b{ display:block; color:#1e293b; font-weight:700; direction:rtl; text-align:right; }\n.ft{ width:100%; table-layout:fixed; border-top:1.2px solid #b9c6da; }\n.ft td{ padding:2.4mm 0 0; font-size:12px; color:#526077; font-weight:600; vertical-align:top; }\n.ft .c{ text-align:center; font-size:14px; color:#1f348f; font-weight:700; }\n</style>\n</head>\n<body>\n<div class=\"page\">\n<div class=\"invoice\">\n  <table class=\"head\"><tbody><tr>\n    <td class=\"co\"><div class=\"hbox\">\n      <div class=\"n\">مجموعة ميديا تيك التجارية</div>\n      <div class=\"a\">تجارة معدات واكسسوارات التصوير واللابتوب</div>\n      <div class=\"rule\"></div>\n      <div class=\"b\"><b>فرع / مستودع / نقطة بيع</b> &nbsp;{{branch_name}}</div>\n      <div class=\"c\">{{center_name}}</div>{{header_html}}\n    </div></td>\n    <td class=\"lg\"><img src=\"{{logo}}\" alt=\"Logo\"></td>\n    <td class=\"mt\"><div class=\"hbox\">\n      <table><tbody>\n        <tr><td class=\"k\">التاريخ</td><td class=\"s\">:</td><td class=\"v\">{{invoice_date}}</td></tr>\n        <tr><td class=\"k\">التوقيت</td><td class=\"s\">:</td><td class=\"v\">{{invoice_time}}</td></tr>\n        <tr><td class=\"k\">رقم الفاتورة</td><td class=\"s\">:</td><td class=\"v\">{{invoice_number}}</td></tr>\n        <tr><td class=\"k\">العملة</td><td class=\"s\">:</td><td class=\"v\">{{currency}}</td></tr>\n      </tbody></table>{{invoice_barcode}}\n    </div></td>\n  </tr></tbody></table>\n  <div class=\"hr\"></div>\n\n  <div class=\"ttl\"><div class=\"t\">فاتورة مبيع</div><div class=\"s\">مبيع : <b>{{invoice_type}}</b></div></div>\n\n  <table class=\"cust\"><tbody><tr>\n    <td class=\"k\">اسم العميل</td><td class=\"v\">{{customer_name}}</td>\n    <td class=\"k2\">رقم الموبايل</td><td class=\"v\" style=\"direction:ltr;text-align:right\">{{customer_phone}}</td>\n  </tr></tbody></table>\n\n  <div class=\"itw\">\n    <svg class=\"wm\" viewBox=\"0 0 200 200\" aria-hidden=\"true\">\n      <circle cx=\"100\" cy=\"100\" r=\"88\" fill=\"none\" stroke=\"#f2f4f7\" stroke-width=\"22\"/>\n      <path d=\"M100 12 A88 88 0 0 1 186.6 84.7\" fill=\"none\" stroke=\"#fdeef0\" stroke-width=\"22\"/>\n      <circle cx=\"100\" cy=\"100\" r=\"60\" fill=\"none\" stroke=\"#f2f4f7\" stroke-width=\"12\"/>\n      <circle cx=\"100\" cy=\"100\" r=\"40\" fill=\"none\" stroke=\"#f1f3f7\" stroke-width=\"10\"/>\n      <circle cx=\"100\" cy=\"100\" r=\"20\" fill=\"#f3f5f8\"/>\n    </svg>\n    <table class=\"items\">\n      <thead><tr>\n        <th style=\"width:5%\"></th>\n        <th style=\"width:32%\">اسم المادة</th><th style=\"width:8%\">العدد</th>\n        <th style=\"width:9%\">الوحدة</th><th style=\"width:13%\">الإفرادي</th>\n        <th style=\"width:13%\">الإجمالي</th><th style=\"width:13%\">ملاحظات</th>\n      </tr></thead>\n      <tbody>\n        {{ITEMS_ROWS}}\n      </tbody>\n    </table>\n  </div>\n\n  <table class=\"sum\"><tbody><tr>\n    <td style=\"width:48.5%\"><div class=\"box\"><div class=\"h\">تفاصيل الفاتورة</div><table><tbody>\n      <tr><td>مجموع الفاتورة</td><td class=\"v\">{{invoice_total}}</td></tr>\n      <tr><td>دفعة نقدية</td><td class=\"v\">{{cash_payment}}</td></tr>\n      <tr><td>الخصم</td><td class=\"v\">{{discount}}</td></tr>\n      <tr class=\"net\"><td>صافي الفاتورة</td><td class=\"v\">{{net_total}}</td></tr>\n    </tbody></table></div></td>\n    <td style=\"width:3%\"></td>\n    <td style=\"width:48.5%\"><div class=\"box\"><div class=\"h\">معلومات الحساب</div><table><tbody>\n      <tr><td>مجموع الكميات</td><td class=\"v\">{{total_qty}}</td></tr>\n      <tr><td>رصيده قبل الفاتورة</td><td class=\"v\">{{balance_before}}</td></tr>\n      <tr><td>رصيده بعد الفاتورة</td><td class=\"v\">{{balance_after}}</td></tr>\n      <tr><td>رصيد الحساب الحالي</td><td class=\"v\">{{current_balance}}</td></tr>\n      <tr class=\"note\"><td colspan=\"2\">ملاحظة: أرصدة الحساب احتسبت قيمتها عند الطباعة</td></tr>\n    </tbody></table></div></td>\n  </tr></tbody></table>\n\n  <div class=\"wr\"><svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#1f348f\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z\"/><path d=\"M9 12l2 2 4-4\"/></svg>\n    <span>إذا كانت القطعة مشمولة بالضمان، فستجد بطاقة ضمان تحتوي على رمز استجابة سريع (QR) مرفقة معها.</span></div>\n\n  <table class=\"nt\"><tbody><tr>\n    <td class=\"k\">ملاحظات</td><td>{{notes}}</td><td class=\"u\">اسم المستخدم [ {{username}} ]</td>\n  </tr></tbody></table>\n\n  <table class=\"qr\"><tbody><tr>\n    <td><div class=\"r\"><div class=\"tx\">\n        <div class=\"t\">الموقع الإلكتروني <svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#1f348f\" stroke-width=\"1.8\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z\"/></svg></div>\n        <div class=\"x\">للاطلاع على المزيد من المنتجات والعروض، تفضل بزيارة موقعنا أو متجرنا الإلكتروني. كما يمكنك التحقق من حالة الضمان بإدخال رقم الفاتورة.</div></div>\n      <img src=\"{{website_qr}}\" alt=\"QR الموقع\"></div></td>\n    <td class=\"sp\"><div class=\"r\"><div class=\"tx\">\n        <div class=\"t\">كوبون خصم <svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"#d5001c\"><path d=\"M2.5 11.3V4.2c0-.9.8-1.7 1.7-1.7h7.1c.5 0 .9.2 1.2.5l8.6 8.6c.7.7.7 1.7 0 2.4l-7.1 7.1c-.7.7-1.7.7-2.4 0L3 12.5c-.3-.3-.5-.7-.5-1.2z\"/><circle cx=\"7.4\" cy=\"7.4\" r=\"1.6\" fill=\"#fff\"/></svg></div>\n        <div class=\"x\">امسح الباركود الآن واحصل على خصم يصل إلى 30 دولاراً، يُخصم من فاتورتك الحالية أو يُضاف كرصيد لمشترياتك القادمة، وفق الشروط والأحكام.</div></div>\n      <img src=\"{{coupon_qr}}\" alt=\"QR كوبون\"></div></td>\n  </tr></tbody></table>\n  <div class=\"rule2\"></div>\n\n  <div class=\"ct\"><svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"#1f348f\"><path d=\"M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z\"/></svg>\n    <div><b>الإدارة العامة: <bdi dir=\"ltr\" style=\"unicode-bidi:isolate\">{{management_phone}}</bdi></b>للتواصل والشكاوى وخدمة العملاء</div></div>\n\n  <table class=\"ft\"><tbody><tr>\n    <td style=\"width:30%\">تاريخ الطباعة {{print_date}}</td>\n    <td class=\"c\">شكراً لاختياركم شركة جنرال ميديا تك، الوكيل الرسمي لمنتجات Canon في سوريا.</td>\n    <td style=\"width:30%\"></td>\n  </tr></tbody></table>\n</div>\n</div>\n</body>\n</html>\n";
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function barcode(no) { var C = global.GMTCode128, c = C && C.sale(no); return c ? C.svg(c, { style: 'width:44mm;max-width:100%;height:7mm;margin:1.2mm auto 0' }) : ''; }
function fill(tpl, data) {
data = data || {};
try {
var lg = (global.GMT_BRAND && global.GMT_BRAND.logo) || 'logo.jpg';
if (!data.brand_logo)
data.brand_logo = lg;
if (!data.logo)
data.logo = lg;
if (!data.invoice_barcode && global.GMTCode128)
data.invoice_barcode = barcode(data.invoice_number);
}
catch (_) { }
var parts = String(tpl).split('{{'), out = parts[0];
for (var i = 1; i < parts.length; i++) {
var close = parts[i].indexOf('}}');
if (close === -1) {
out += '{{' + parts[i];
continue;
}
var key = parts[i].substring(0, close).trim();
out += (data[key] !== undefined && data[key] !== null ? String(data[key]) : '') + parts[i].substring(close + 2);
}
return fitOnePage(out);
}
var FIT_JS = '<style>@media print{html,body{height:297mm!important;overflow:hidden!important}.page{min-height:0!important;height:297mm!important;overflow:hidden!important}}.dc{font-size:.82em;opacity:.55;font-weight:600}</style>' +
'<script>(function(){function dim(){try{var q=document.querySelectorAll(".box .v,.items tbody td:nth-child(5),.items tbody td:nth-child(6)");for(var k=0;k<q.length;k++){var c=q[k];if(c.querySelector(".dc")||c.children.length)continue;var m=/^(\\s*[^\\d.\\s]*\\s*\\d[\\d,]*)(\\.\\d{1,2})(.*)$/.exec(c.textContent);if(!m)continue;c.textContent="";c.appendChild(document.createTextNode(m[1]));var d=document.createElement("span");d.className="dc";d.textContent=m[2];c.appendChild(d);c.appendChild(document.createTextNode(m[3]));}}catch(e){}}dim();' +
'function fit(){try{var i=document.querySelector(".invoice");if(!i)return;i.style.zoom="";var h=i.offsetHeight,avail=1066;if(h>avail)i.style.zoom=(avail/h).toFixed(4);}catch(e){}}' +
'window.addEventListener("load",fit);window.addEventListener("beforeprint",fit);setTimeout(fit,250);})();<\/script>';
function finish(html) { html = String(html); return html.indexOf('class="invoice"') !== -1 ? fitOnePage(html) : html; }
function fitOnePage(html) {
html = String(html);
return html.indexOf('</body>') !== -1 && html.indexOf('.invoice') !== -1 ? html.replace('</body>', FIT_JS + '</body>') : html;
}
function plain(d) { ['invoice_number', 'branch_name', 'customer_name', 'customer_phone', 'customer_address', 'notes', 'username', 'username_cashier', 'salesman_name'].forEach(function (k) { d[k] = esc(d[k]); }); return d; }
function rows(items, fmt) {
fmt = fmt || function (v) { return v.toFixed(2); };
var html = (items || []).map(function (it, i) {
var q = Number(it.qty) || 1, p = Number(it.price) || 0;
return '<tr><td style="font-size:11px;text-align:center;color:#555;">' + (i + 1) + '</td><td>' + esc(it.name || '—') + '</td><td>' + q +
'</td><td>قطعة</td><td>' + fmt(p) + '</td><td>' + fmt(p * q) + '</td><td>' + esc(it.note || '') + '</td></tr>';
}).join('');
return html;
}
var _qrMemo = {};
function qrLocal(text, color) {
var ZX = global.ZXing;
if (!ZX || !ZX.QRCodeWriter || !ZX.EncodeHintType)
return null;
var key = color + '|' + text;
if (_qrMemo[key])
return _qrMemo[key];
var hints = new Map();
hints.set(ZX.EncodeHintType.MARGIN, 1);
var m = new ZX.QRCodeWriter().encode(String(text), ZX.BarcodeFormat.QR_CODE, 0, 0, hints);
var W = m.getWidth(), H = m.getHeight(), d = '';
for (var y = 0; y < H; y++) {
for (var x = 0; x < W; x++) {
if (!m.get(x, y))
continue;
var run = 1;
while (x + run < W && m.get(x + run, y))
run++;
d += 'M' + x + ' ' + y + 'h' + run + 'v1h-' + run + 'z';
x += run - 1;
}
}
var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" shape-rendering="crispEdges">' +
'<rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#' + String(color || '000000').replace('#', '') + '"/></svg>';
return (_qrMemo[key] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
}
function qr(text, size, color) {
try {
var local = qrLocal(text, color);
if (local)
return local;
}
catch (_) { }
return 'https://api.qrserver.com/v1/create-qr-code/?size=' + size + 'x' + size + '&data=' + encodeURIComponent(text) +
'&color=' + String(color || '000000').replace('#', '') + '&bgcolor=ffffff&margin=4&format=png';
}
function publicBase() {
try {
var b = (global.GMT_LINKS && global.GMT_LINKS.base) || '';
if (/^https?:\/\//.test(b))
return b.replace(/\/?$/, '/');
var u = location.origin + location.pathname.replace(/[^/]*$/, '');
if (/^https?:/.test(u) && !/localhost|127\.0\.0\.1/.test(u)) {
try {
localStorage.setItem('gmt_public_base', u);
}
catch (_) { }
return u;
}
var sv = localStorage.getItem('gmt_public_base');
if (sv)
return sv;
}
catch (_) { }
return '';
}
var MGMT_PHONE = '+963 939773715';
var INSTAGRAM = 'https://www.instagram.com/canon_general_media_tech963?igsh=dTdzdDlpbzlic3d5';
var PAY = { cod: 'عند الاستلام', whatsapp: 'واتساب', shamcash: 'شام كاش' };
function storeHTML(order, o) {
order = order || {};
o = o || {};
var items = (order.items || []).map(function (x) { return { name: x.name || x.product_name || x.product || '—', qty: Number(x.qty) || 1, price: Number(x.price) || 0 }; });
var sub = order.subtotal != null ? Number(order.subtotal) : items.reduce(function (s, x) { return s + x.price * x.qty; }, 0);
var delivery = Number(order.delivery) || 0, disc = Number(order.discount) || 0;
var total = order.total != null ? Number(order.total) : Math.max(0, sub + delivery - disc);
var d = order.created_at ? new Date(order.created_at) : new Date(), pad = function (n) { return n < 10 ? '0' + n : String(n); };
var dateStr = pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear(), timeStr = pad(d.getHours()) + ':' + pad(d.getMinutes());
var usd = function (v) { return Math.abs(v).toFixed(2) + ' $'; };
var base = publicBase();
var qty = items.reduce(function (s, x) { return s + x.qty; }, 0);
var notes = [];
if (order.address)
notes.push('العنوان: ' + order.address);
if (delivery)
notes.push('أجور التوصيل: ' + usd(delivery));
if (order.notes)
notes.push(order.notes);
var data = {
invoice_date: dateStr, invoice_time: timeStr,
invoice_number: String(order.ref || '—'),
currency: 'دولار أمريكي $',
branch_name: 'المتجر الإلكتروني', center_name: ' ',
invoice_type: 'طلب من المتجر الإلكتروني',
customer_name: order.name || '—', customer_phone: order.phone || '—', customer_address: order.address || '',
invoice_total: usd(sub), cash_payment: usd(0), discount: usd(disc),
net_total: usd(total), total_qty: String(qty),
balance_before: '—', balance_after: usd(total), current_balance: usd(total),
notes: notes.join(' · '),
username: 'المتجر الإلكتروني', username_cashier: PAY[order.payment] || (order.payment || '—'),
website_qr: qr(INSTAGRAM, 58, '1f348f'), coupon_qr: qr(base + 'store.html#coupon', 58, 'b91c1c'),
management_phone: MGMT_PHONE, print_date: dateStr + ' ' + timeStr,
subtotal: usd(sub), tax_rate: '0', tax: usd(0), grand_total: usd(total), salesman_name: 'المتجر الإلكتروني',
ITEMS_ROWS: ''
};
plain(data);
var tpl = B.replace('{{ITEMS_ROWS}}', rows(items))
.replace('<title>فاتورة مبيع - خيار B</title>', '<title>فاتورة طلب متجر ' + esc(order.ref || '') + '</title>')
.replace('<div class="t">فاتورة مبيع</div><div class="s">مبيع : ', '<div class="t">فاتورة طلب</div><div class="s">المصدر : ');
var html = fill(tpl, data);
if (o.autoPrint)
html = html.replace('</body>', '<script>function __gmtPrintReady(cb){var d=false;function go(){if(d)return;d=true;setTimeout(cb,300)}function w(){var a=[].filter.call(document.images,function(i){return !i.complete});var fr=(document.fonts&&document.fonts.ready)||Promise.resolve();fr.then(function(){if(!a.length)return go();var n=a.length;a.forEach(function(i){function f(){if(--n<=0)go()}i.addEventListener(\'load\',f);i.addEventListener(\'error\',f)})})}if(document.readyState===\'complete\')w();else window.addEventListener(\'load\',w);setTimeout(go,12000)}__gmtPrintReady(function(){window.print()})<\/script></body>');
return html;
}
function quoteHTML(q, o) {
q = q || {};
o = o || {};
var syp = q.currency === 'syp', rate = Number(q.rate) || 1, cv = function (v) { return syp ? Math.round(v * rate) : v; };
var fmt = syp ? function (v) { return Math.round(v).toLocaleString('en-US'); } : function (v) { return v.toFixed(2); };
var money = function (v) { return fmt(Math.abs(v)) + (syp ? ' S.P' : ' $'); };
var items = (q.items || []).map(function (x) { return { name: x.name || '—', qty: Number(x.qty) || 1, price: cv(Number(x.price) || 0), note: x.note || '' }; });
var sub = items.reduce(function (t, x) { return t + x.price * x.qty; }, 0), disc = cv(Number(q.discount) || 0), total = Math.max(0, sub - disc);
var d = q.created_at ? new Date(q.created_at) : new Date(), pad = function (n) { return n < 10 ? '0' + n : String(n); }, ds = function (x) { return pad(x.getDate()) + '/' + pad(x.getMonth() + 1) + '/' + x.getFullYear(); };
var days = Math.max(1, Number(q.valid_days) || 7), until = new Date(d.getTime() + days * 864e5);
var dateStr = ds(d), timeStr = pad(d.getHours()) + ':' + pad(d.getMinutes()), base = publicBase();
var disclaimer = 'عرض سعر صادر من النظام الإلكتروني ولا يُعدّ فاتورة رسمية · صالح حتى ' + ds(until);
var data = {
invoice_date: dateStr, invoice_time: timeStr, invoice_number: String(q.ref || '—'),
currency: syp ? 'ليرة سورية S.P' : 'دولار أمريكي $', branch_name: q.branch || 'الإدارة', center_name: ' ',
invoice_type: ds(until) + ' (' + days + ' ' + (days === 1 ? 'يوم' : days <= 10 ? 'أيام' : 'يوماً') + ')',
customer_name: q.name || '—', customer_phone: q.phone || '—', customer_address: '',
invoice_total: money(sub), cash_payment: money(0), discount: money(disc), net_total: money(total),
total_qty: String(items.reduce(function (t, x) { return t + x.qty; }, 0)),
balance_before: days + ' ' + (days <= 10 ? 'أيام' : 'يوماً'), balance_after: 'عرض سعر', current_balance: 'ليس فاتورة',
notes: disclaimer + (q.notes ? ' · ' + q.notes : ''), username: q.user || '—', username_cashier: '—',
website_qr: qr(INSTAGRAM, 58, '1f348f'), coupon_qr: qr(base + 'store.html', 58, 'b91c1c'),
management_phone: MGMT_PHONE, print_date: dateStr + ' ' + timeStr,
subtotal: money(sub), tax_rate: '0', tax: money(0), grand_total: money(total), salesman_name: q.user || '—', ITEMS_ROWS: ''
};
plain(data);
var tpl = B.replace('{{ITEMS_ROWS}}', rows(items, fmt))
.replace('<title>فاتورة مبيع - خيار B</title>', '<title>عرض سعر ' + esc(q.ref || '') + '</title>')
.replace('<div class="t">فاتورة مبيع</div><div class="s">مبيع : ', '<div class="t">عرض سعر</div><div class="s">صالح حتى : ')
.replace('رقم الفاتورة', 'رقم العرض').replace('تفاصيل الفاتورة', 'تفاصيل العرض').replace('مجموع الفاتورة', 'مجموع العرض')
.replace('صافي الفاتورة', 'صافي العرض').replace('<tr><td>دفعة نقدية</td><td class="v">{{cash_payment}}</td></tr>', '')
.replace('معلومات الحساب', 'صلاحية العرض').replace('رصيده قبل الفاتورة', 'مدّة الصلاحية').replace('رصيده بعد الفاتورة', 'نوع المستند').replace('رصيد الحساب الحالي', 'الصفة')
.replace('<tr class="note"><td colspan="2">ملاحظة: أرصدة الحساب احتسبت قيمتها عند الطباعة</td></tr>', '<tr class="note"><td colspan="2">الأسعار ثابتة حتى تاريخ الصلاحية · تخضع للتوفّر</td></tr>');
var html = fill(tpl, data);
if (o.autoPrint)
html = html.replace('</body>', '<script>function __gmtPrintReady(cb){var d=false;function go(){if(d)return;d=true;setTimeout(cb,300)}function w(){var a=[].filter.call(document.images,function(i){return !i.complete});var fr=(document.fonts&&document.fonts.ready)||Promise.resolve();fr.then(function(){if(!a.length)return go();var n=a.length;a.forEach(function(i){function f(){if(--n<=0)go()}i.addEventListener(\'load\',f);i.addEventListener(\'error\',f)})})}if(document.readyState===\'complete\')w();else window.addEventListener(\'load\',w);setTimeout(go,12000)}__gmtPrintReady(function(){window.print()})<\/script></body>');
return html;
}
var CANON = "<!DOCTYPE html>\n<html lang=\"en\" dir=\"ltr\">\n<head>\n<meta charset=\"UTF-8\"/>\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\"/>\n<title>Invoice {{invoice_number}}</title>\n<style>\n\n* { margin:0; padding:0; box-sizing:border-box; }\n\n@page { margin: 0; }\n\n/*\n  \u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0623\u0635\u0644\u064a\u0629 \u0639\u0631\u0636\u0647\u0627 ~740px \u062a\u0642\u0631\u064a\u0628\u0627\u064b\n  \u0646\u0633\u0628\u0629 \u0627\u0644\u062a\u062d\u0648\u064a\u0644: 70mm / 740px \u2248 0.0945mm/px\n  \u0627\u0644\u062e\u0637\u0648\u0637 \u0648\u0627\u0644\u0647\u0648\u0627\u0645\u0634 \u0645\u0642\u0633\u0648\u0645\u0629 \u0639\u0644\u0649 2 \u0645\u0646 \u0627\u0644\u0623\u0635\u0644\n  font-size \u0623\u0635\u0644\u064a \u0641\u064a \u0627\u0644\u0635\u0648\u0631\u0629 \u2248 14-16px \u2192 \u00f72 = 7-8px \u2192 ~5.5-6pt \u0639\u0644\u0649 70mm\n*/\n\nbody {\n  font-family: 'Courier New', Courier, monospace;\n  font-size: 6pt;\n  color: #000;\n  background: #fff;\n  width: 70mm;\n  max-width: 70mm;\n  margin: 0 auto;\n  padding: 1.5mm 2.5mm;\n  overflow: hidden;\n}\n\n/* \u0645\u0646\u0639 \u0627\u0644\u062a\u062c\u0627\u0648\u0632 \u0639\u0644\u0649 \u0643\u0644 \u0627\u0644\u0639\u0646\u0627\u0635\u0631 */\ndiv, span, td, th, p {\n  overflow-wrap: break-word;\n  word-break: break-word;\n  max-width: 100%;\n}\n\n/* \u2550\u2550 HEADER \u2550\u2550 */\n.header {\n  text-align: center;\n  padding-bottom: 1mm;\n}\n\n/* \u0644\u0648\u063a\u0648 placeholder \u2014 \u0627\u0633\u062a\u0628\u062f\u0644\u0647 \u0628\u0640 img \u0639\u0646\u062f \u0627\u0644\u062a\u0648\u0641\u0631 */\n.logo-placeholder {\n  width: 50mm;\n  height: 22mm;\n  border: 0.5px dashed #bbb;\n  margin: 0 auto 1mm auto;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  font-size: 5pt;\n  color:#5b6472;\n}\n\n.company-tagline {\n  direction: rtl;\n  text-align: center;\n}\n\n.tagline-main {\n  font-size: 6.5pt;\n  font-weight: bold;\n  line-height: 1.5;\n}\n\n.tagline-sub {\n  font-size: 5.5pt;\n  font-weight: normal;\n  line-height: 1.5;\n}\n\n/* \u2550\u2550 SEPARATORS \u2550\u2550\n   \u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0623\u0635\u0644\u064a\u0629: \u062e\u0637\u0648\u0637 dashed \u0648\u0627\u0636\u062d\u0629\n   \u00f72 \u2192 \u0646\u0628\u0642\u064a\u0647\u0627 1px \u0644\u0623\u0646\u0647\u0627 \u0644\u0627 \u062a\u062a\u062c\u0632\u0623\n*/\n.sep-dash {\n  border: none;\n  border-top: 1px dashed #000;\n  margin: 1.5mm 0;\n}\n.sep-solid {\n  border: none;\n  border-top: 1px solid #000;\n  margin: 1mm 0;\n}\n.sep-double {\n  border-top: 2px double #000;\n  margin: 1mm 0;\n}\n\n/* \u2550\u2550 META BLOCK \u2550\u2550\n   label width \u0623\u0635\u0644\u064a ~90px \u2192 \u00f72 \u2248 4.5mm \u2192 \u0646\u0633\u062a\u062e\u062f\u0645 16mm \u0644\u0645\u0631\u0627\u0639\u0627\u0629 \u0627\u0644\u062e\u0637 \u0627\u0644\u0635\u063a\u064a\u0631\n*/\n.meta-block {\n  width: 100%;\n  font-size: 6pt;\n  line-height: 1.7;\n}\n\n.meta-row {\n  display: flex;\n  width: 100%;\n}\n\n.meta-label {\n  font-weight: bold;\n  width: 16mm;\n  flex-shrink: 0;\n  white-space: nowrap;\n}\n\n.meta-colon {\n  width: 3mm;\n  flex-shrink: 0;\n  text-align: center;\n}\n\n.meta-value {\n  flex: 1;\n  word-break: break-word;\n  overflow-wrap: break-word;\n}\n\n.meta-value.rtl {\n  direction: rtl;\n  text-align: right;\n}\n\n/* \u2550\u2550 ITEMS TABLE \u2550\u2550\n   \u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0623\u0635\u0644\u064a\u0629 \u0639\u0631\u0636 ~740px \u062f\u0627\u062e\u0644\u064a:\n   #    : ~40px  \u2192 \u00f72 \u2248 2mm  \u2192 4mm\n   DESC : ~320px \u2192 \u00f72 \u2248 15mm \u2192 22mm\n   QTY  : ~80px  \u2192 \u00f72 \u2248 4mm  \u2192 7mm\n   PRICE: ~130px \u2192 \u00f72 \u2248 6mm  \u2192 11mm\n   TOTAL: ~130px \u2192 \u00f72 \u2248 6mm  \u2192 11mm\n   \u0645\u062c\u0645\u0648\u0639: 55mm \u062f\u0627\u062e\u0644 padding 2.5mm*2=5mm \u2192 70-5=65mm \u2713\n*/\n.items-table {\n  width: 65mm;\n  border-collapse: collapse;\n  table-layout: fixed;\n}\n\n.items-table thead th {\n  font-weight: bold;\n  font-size: 6pt;\n  padding: 1mm 0.4mm;\n  border-top: 1px dashed #000;\n  border-bottom: 1px dashed #000;\n  text-align: left;\n}\n\n.items-table tbody td {\n  font-size: 5.5pt;\n  padding: 0.8mm 0.4mm;\n  vertical-align: top;\n  overflow-wrap: break-word;\n  word-break: break-word;\n}\n\n.col-no    { width: 4mm;  }\n.col-desc  { width: 22mm; }\n.col-qty   { width: 7mm;  text-align: center; }\n.col-price { width: 11mm; text-align: right;  }\n.col-total { width: 11mm; text-align: right;  }\n\n.items-table thead th.col-qty   { text-align: center; }\n.items-table thead th.col-price { text-align: right;  }\n.items-table thead th.col-total { text-align: right;  }\n\n/* \u2550\u2550 TOTALS \u2550\u2550 */\n.totals-block {\n  width: 100%;\n  font-size: 6pt;\n  line-height: 1.75;\n}\n\n.totals-row {\n  display: flex;\n  justify-content: space-between;\n}\n\n.totals-row .t-label { font-weight: bold; }\n.totals-row .t-value { text-align: right; min-width: 16mm; }\n\n/* \u2550\u2550 GRAND TOTAL \u2550\u2550\n   \u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0623\u0635\u0644\u064a\u0629 TOTAL \u0628\u062e\u0637 \u0643\u0628\u064a\u0631 ~22px \u2192 \u00f72 \u2248 8pt\n*/\n.grand-total-row {\n  display: flex;\n  justify-content: space-between;\n  font-size: 8.5pt;\n  font-weight: bold;\n  padding: 0.8mm 0;\n}\n\n/* \u2550\u2550 ALERT BOX \u2550\u2550 */\n.alert-box {\n  border: none;\n  border-top: 1px dashed #000;\n  border-bottom: 1px dashed #000;\n  padding: 0.8mm 0;\n  margin: 1mm 0;\n  font-size: 4.8pt;\n  font-weight: bold;\n  line-height: 1.5;\n  white-space: nowrap;\n  text-align: right;\n  direction: rtl;\n  line-height: 1.3;\n  white-space: normal;\n  overflow: hidden;\n}\n\n/* \u2550\u2550 NOTES \u2550\u2550 */\n.notes-section {\n  border: none;\n  border-top: 1px dashed #888;\n  border-bottom: 1px dashed #888;\n  margin-bottom: 1.5mm;\n}\n\n.notes-header {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  padding: 0.8mm 1.5mm;\n  border-bottom: 1px solid #ccc;\n  direction: rtl;\n}\n\n.notes-label-ar   { font-weight: bold; font-size: 6pt; }\n.notes-placeholder { font-size: 6pt; color: #555; direction: ltr; }\n\n.notes-body {\n  padding: 1mm 1.5mm;\n  min-height: 5mm;\n  font-size: 6pt;\n  direction: rtl;\n  text-align: right;\n}\n\n/* \u2550\u2550 USER INFO \u2550\u2550 */\n.user-info-row {\n  text-align: right;\n  direction: rtl;\n  font-size: 6pt;\n  margin-bottom: 1.5mm;\n  line-height: 1.6;\n}\n\n/* \u2550\u2550 QR SECTION \u2550\u2550 */\n.qr-section {\n  width: 100%;\n  margin: 1mm 0;\n}\n\n.qr-item {\n  border: none;\n  border-top: 1px dashed #888;\n  border-bottom: 1px dashed #888;\n  padding: 1mm;\n  margin-bottom: 1.5mm;\n  display: flex;\n  flex-direction: row-reverse;\n  align-items: center;\n  gap: 1.5mm;\n}\n\n.qr-item-text {\n  flex: 1;\n  direction: rtl;\n  text-align: right;\n  min-width: 0;\n  overflow: hidden;\n}\n\n.qr-item-title {\n  font-size: 5pt;\n  font-weight: bold;\n  margin-bottom: 0.5mm;\n  line-height: 1.3;\n}\n\n.qr-item-desc {\n  font-size: 4.2pt;\n  line-height: 1.4;\n  color: #333;\n}\n\n.qr-img-box {\n  width: 13mm;\n  height: 13mm;\n  border: 1px dashed #aaa;\n  flex-shrink: 0;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  font-size: 4pt;\n  color:#5b6472;\n  text-align: center;\n}\n\n/* \u2550\u2550 MANAGEMENT \u2550\u2550 */\n.management-row {\n  text-align: center;\n  font-size: 3pt;\n  direction: rtl;\n  border-top: 1px solid #ccc;\n  padding-top: 1.2mm;\n  margin-top: 1mm;\n  line-height: 1.5;\n  overflow: hidden;\n}\n\n/* \u2550\u2550 FOOTER \u2550\u2550 */\n.footer-thanks {\n  text-align: center;\n  font-size: 6pt;\n  direction: rtl;\n  margin-top: 1.5mm;\n  line-height: 1.5;\n}\n\n.footer-date {\n  text-align: center;\n  font-size: 5.5pt;\n  color: #444;\n  margin-top: 0.5mm;\n  direction: rtl;\n}\n\n/* \u2550\u2550 SCREEN PREVIEW \u2550\u2550 */\n@media screen {\n  html { background: #c0c0c0; padding: 10mm; }\n  body {\n    background: #fff;\n    box-shadow: 0 2px 18px rgba(0,0,0,0.35);\n  }\n}\n\n@media print {\n  html, body { background:#fff; box-shadow:none; padding:0; margin:0; }\n}\n\n</style>\n</head>\n<body data-paper=\"80\">\n\n<!-- \u2550\u2550 HEADER \u2550\u2550 -->\n<div class=\"header\">\n  <!--\n    \u0627\u0633\u062a\u0628\u062f\u0644 div.logo-placeholder \u0628\u0640:\n    <img src=\"logo.png\" style=\"width:30mm;height:auto;display:block;margin:0 auto 1mm auto;\"/>\n  -->\n  <img src=\"{{brand_logo}}\" style=\"width:30mm;height:auto;display:block;margin:0 auto 1mm auto;\"/>\n  <div class=\"company-tagline\">\n    <div class=\"tagline-main\">\u0645\u062c\u0645\u0648\u0639\u0629 \u0645\u064a\u062f\u064a\u0627 \u062a\u064a\u0643 \u0627\u0644\u062a\u062c\u0627\u0631\u064a\u0629</div>\n    <div class=\"tagline-sub\">\u062a\u062c\u0627\u0631\u0629 \u0627\u0643\u0633\u0633\u0648\u0627\u0631\u0627\u062a \u0648\u0645\u0639\u062f\u0627\u062a \u0627\u0644\u062a\u0635\u0648\u064a\u0631 \u0648\u0627\u0644\u0644\u0627\u0628\u062a\u0648\u0628</div>{{header_html}}\n  </div>\n</div>\n\n<div class=\"sep-dash\"></div>\n\n<!-- \u2550\u2550 META \u2550\u2550 -->\n<div class=\"meta-block\">\n  <div class=\"meta-row\">\n    <span class=\"meta-label\">DATE</span>\n    <span class=\"meta-colon\">:</span>\n    <span class=\"meta-value\">{{invoice_date}}</span>\n  </div>\n  <div class=\"meta-row\">\n    <span class=\"meta-label\">INVOICE NO</span>\n    <span class=\"meta-colon\">:</span>\n    <span class=\"meta-value\">{{invoice_number}}</span>\n  </div>{{invoice_barcode}}\n  <div class=\"meta-row\">\n    <span class=\"meta-label\">TYPE</span>\n    <span class=\"meta-colon\">:</span>\n    <span class=\"meta-value\"><bdi>{{invoice_type}}</bdi></span>\n  </div>\n  <div class=\"meta-row\">\n    <span class=\"meta-label\">BRANCH</span>\n    <span class=\"meta-colon\">:</span>\n    <span class=\"meta-value\">{{branch_name}}</span>\n  </div>{{center_html}}\n  <div class=\"meta-row\">\n    <span class=\"meta-label\">CLIENT</span>\n    <span class=\"meta-colon\">:</span>\n    <span class=\"meta-value\">{{customer_name}}</span>\n  </div>\n  <div class=\"meta-row\">\n    <span class=\"meta-label\">PHONE</span>\n    <span class=\"meta-colon\">:</span>\n    <span class=\"meta-value\">{{customer_phone}}</span>\n  </div>\n  <div class=\"meta-row\">\n    <span class=\"meta-label\">USER</span>\n    <span class=\"meta-colon\">:</span>\n    <span class=\"meta-value\">{{username_cashier}}</span>\n  </div>\n</div>\n\n<div class=\"sep-dash\"></div>\n\n<!-- \u2550\u2550 ITEMS TABLE \u2550\u2550 -->\n<table class=\"items-table\">\n  <thead>\n    <tr>\n      <th class=\"col-no\">#</th>\n      <th class=\"col-desc\">DESCRIPTION<br>QTY \u00d7 PRICE</th>\n      <th class=\"col-total\">TOTAL</th>\n    </tr>\n  </thead>\n  <tbody>\n    {{ITEMS_ROWS}}\n  </tbody>\n</table>\n\n<div class=\"sep-dash\"></div>\n\n<!-- \u2550\u2550 TOTALS \u2550\u2550 -->\n<div class=\"totals-block\">\n  <div class=\"totals-row\">\n    <span class=\"t-label\">SUBTOTAL</span>\n    <span class=\"t-value\">{{subtotal}}</span>\n  </div>\n  <div class=\"totals-row\">\n    <span class=\"t-label\">DISCOUNT</span>\n    <span class=\"t-value\">{{discount}}</span>\n  </div>\n  <div class=\"totals-row\">\n    <span class=\"t-label\">TAX ({{tax_rate}}%)</span>\n    <span class=\"t-value\">{{tax}}</span>\n  </div>\n</div>\n\n<div class=\"sep-dash\"></div>\n\n<div class=\"grand-total-row\">\n  <span>{{total_label}}</span>\n  <span>{{grand_total}}</span>\n</div>\n<div class=\"totals-block\">{{pay_html}}</div>\n\n<div class=\"sep-double\"></div>\n\n<!-- \u2550\u2550 ALERT BOX \u2550\u2550 -->\n<div class=\"alert-box\">\n  &#9651; \u0625\u0630\u0627 \u0643\u0627\u0646\u062a \u0627\u0644\u0642\u0637\u0639\u0629 \u0645\u0634\u0645\u0648\u0644\u0629 \u0628\u0627\u0644\u0636\u0645\u0627\u0646\u060c \u0641\u0633\u062a\u062c\u062f \u0628\u0637\u0627\u0642\u0629 \u0636\u0645\u0627\u0646 \u062a\u062d\u062a\u0648\u064a \u0639\u0644\u0649 \u0631\u0645\u0632 \u0627\u0633\u062a\u062c\u0627\u0628\u0629 \u0633\u0631\u064a\u0639 (QR) \u0645\u0631\u0641\u0642\u0629 \u0645\u0639\u0647\u0627.\n</div>\n\n<!-- \u2550\u2550 NOTES \u2550\u2550 -->\n<div class=\"notes-section\">\n  <div class=\"notes-header\">\n    <span class=\"notes-label-ar\">\u0645\u0644\u0627\u062d\u0638\u0627\u062a</span>\n    <span class=\"notes-placeholder\">{{notes}}</span>\n  </div>\n  <div class=\"notes-body\">&#8203;</div>\n</div>\n\n\n\n<!-- \u2550\u2550 QR \u2014 \u0639\u0645\u0648\u062f\u064a\u060c \u0643\u0644 QR \u0628\u062c\u0627\u0646\u0628 \u0646\u0635\u0647 \u2550\u2550 -->\n<div class=\"qr-section\">\n\n  <!-- QR \u0627\u0644\u0645\u0648\u0642\u0639 -->\n  <div class=\"qr-item\">\n    <div class=\"qr-item-text\">\n      <div class=\"qr-item-title\">&#127760; \u0627\u0644\u0645\u0648\u0642\u0639 \u0627\u0644\u0625\u0644\u0643\u062a\u0631\u0648\u0646\u064a</div>\n      <div class=\"qr-item-desc\">\u0644\u0644\u0627\u0637\u0644\u0627\u0639 \u0639\u0644\u0649 \u0627\u0644\u0645\u0632\u064a\u062f \u0645\u0646 \u0627\u0644\u0645\u0646\u062a\u062c\u0627\u062a \u0648\u0627\u0644\u0639\u0631\u0648\u0636\u060c \u062a\u0641\u0636\u0644 \u0628\u0632\u064a\u0627\u0631\u0629 \u0645\u0648\u0642\u0639\u0646\u0627 \u0623\u0648 \u0645\u062a\u062c\u0631\u0646\u0627 \u0627\u0644\u0625\u0644\u0643\u062a\u0631\u0648\u0646\u064a. \u0643\u0645\u0627 \u064a\u0645\u0643\u0646\u0643 \u0627\u0644\u062a\u062d\u0642\u0642 \u0645\u0646 \u062d\u0627\u0644\u0629 \u0627\u0644\u0636\u0645\u0627\u0646 \u0628\u0625\u062f\u062e\u0627\u0644 \u0631\u0642\u0645 \u0627\u0644\u0641\u0627\u062a\u0648\u0631\u0629.</div>\n    </div>\n    <div class=\"qr-img-box\"><img src=\"{{website_qr}}\" style=\"width:13mm;height:13mm;display:block;\"/></div>\n  </div>\n\n  <!-- QR \u0643\u0648\u0628\u0648\u0646 -->\n  <div class=\"qr-item\">\n    <div class=\"qr-item-text\">\n      <div class=\"qr-item-title\">&#127915; \u0643\u0648\u0628\u0648\u0646 \u062e\u0635\u0645</div>\n      <div class=\"qr-item-desc\">\u0627\u0645\u0633\u062d \u0627\u0644\u0628\u0627\u0631\u0643\u0648\u062f \u0627\u0644\u0622\u0646 \u0648\u0627\u062d\u0635\u0644 \u0639\u0644\u0649 \u062e\u0635\u0645 \u0639\u0644\u0649 \u0627\u0644\u0641\u0627\u062a\u0648\u0631\u0629 \u0627\u0644\u062d\u0627\u0644\u064a\u0629 \u0623\u0648 \u0627\u062d\u0635\u0644 \u0639\u0644\u0649 \u0643\u0631\u064a\u062f\u062a \u0644\u0639\u0645\u0644\u064a\u0627\u062a\u0643 \u0627\u0644\u0642\u0627\u062f\u0645\u0629\u060c \u0648\u0641\u0642 \u0627\u0644\u0634\u0631\u0648\u0637 \u0648\u0627\u0644\u0623\u062d\u0643\u0627\u0645.</div>\n    </div>\n    <div class=\"qr-img-box\"><img src=\"{{coupon_qr}}\" style=\"width:13mm;height:13mm;display:block;\"/></div>\n  </div>\n\n</div>\n\n<!-- \u2550\u2550 MANAGEMENT \u2550\u2550 -->\n<div class=\"management-row\">\n  \u0644\u0644\u062a\u0648\u0627\u0635\u0644 \u0648\u0627\u0644\u0634\u0643\u0627\u0648\u0649 \u0648\u062e\u062f\u0645\u0629 \u0627\u0644\u0639\u0645\u0644\u0627\u0621 | \u0627\u0644\u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0639\u0627\u0645\u0629 : <bdi dir='ltr'>{{management_phone}}</bdi>\n</div>\n\n<!-- \u2550\u2550 FOOTER \u2550\u2550 -->\n<div class=\"footer-thanks\">\n  \u0634\u0643\u0631\u0627\u064b \u0644\u0627\u062e\u062a\u064a\u0627\u0631\u0643\u0645 \u0645\u062c\u0645\u0648\u0639\u0629 \u0645\u064a\u062f\u064a\u0627 \u062a\u064a\u0643 \u0627\u0644\u062a\u062c\u0627\u0631\u064a\u0629\n</div>{{footer_html}}\n<div class=\"footer-date\">\n  \u062a\u0627\u0631\u064a\u062e \u0627\u0644\u0637\u0628\u0627\u0639\u0629: {{print_date}}\n</div>\n\n</body>\n</html>\n";
(function () {
try {
if (!global.GMTPrintFont || !GMTPrintFont.css)
return;
var base = publicBase() || (location.origin + location.pathname.replace(/[^/]*$/, ''));
B = B.replace(/<link href="https:\/\/fonts\.googleapis\.com\/css2\?family=Cairo[^>]*>/, function () { return '<style id="gmt-print-fonts">' + GMTPrintFont.css(base) + '</style>'; });
}
catch (_) { }
})();
function thermal(html, paper) {
var sm = Number(paper) === 58, w = sm ? 48 : 72, f = function (a, b) { return (sm ? b : a) + 'pt'; };
var css = '@page{margin:0}body,.items-table{width:' + w + 'mm!important;max-width:' + w + 'mm!important}body{margin:0 auto!important;padding:1mm!important;overflow:visible;font-size:' + f(8.5, 7.5) + '}.items-table{width:100%!important}' +
'body *{color:#000!important}.no-print,.no-print *{color:#92400e!important}' +
'.tagline-main{font-size:' + f(10, 8.5) + '}.tagline-sub{font-size:' + f(8, 7) + '}.meta-block,.totals-block,.user-info-row{font-size:' + f(8.5, 7.5) + ';line-height:1.5}.meta-label{width:' + (sm ? 17 : 21) + 'mm}.meta-value{min-width:0}' +
'.items-table{table-layout:auto!important}.items-table thead th,.items-table tbody td{font-size:' + f(8.5, 7.5) + '}.items-table .col-no{width:5mm;white-space:nowrap}.items-table .col-desc{width:auto}.items-table .col-price{width:auto;text-align:left;white-space:nowrap}.items-table .col-total{width:1%;text-align:right;white-space:nowrap;font-weight:bold}' +
'.it-name td{padding-bottom:0!important}.it-nums td{padding-top:.2mm!important;padding-bottom:1.2mm!important;border-bottom:1px dotted #000}.it-name,.it-nums{break-inside:avoid}.it-name{break-after:avoid}.it-sub,.items-table td div{font-size:' + f(7.5, 7) + '!important}' +
".management-row bdi{white-space:nowrap}.totals-row,.grand-total-row{gap:2mm}\n.totals-row>*+*,.grand-total-row>*+*{margin-right:2mm}.t-value,.grand-total-row span:last-child{white-space:nowrap}.pay-rem{font-size:" + f(10, 8.5) + ';font-weight:bold}.grand-total-row{font-size:' + f(12, 9.5) + '}' +
'.alert-box,.footer-date,.qr-item-desc,.management-row,.qr-img-box{font-size:' + f(7.5, 7) + '}.notes-label-ar,.notes-placeholder,.notes-body,.qr-item-title,.footer-thanks{font-size:' + f(8.5, 7.5) + '}' +
".notes-header{gap:2mm;border-bottom:0}\n.notes-header>*+*{margin-right:2mm}.notes-label-ar{flex-shrink:0}.notes-placeholder{direction:rtl;text-align:right;flex:1;min-width:0}.notes-body{display:none}.qr-item{break-inside:avoid}.qr-img-box,.qr-img-box img{width:18mm!important;height:18mm!important;border:0}" +
'@media print{.no-print{display:none!important}html,body{height:auto!important}}';
return String(html).replace('</head>', function () { return '<style>' + css + '</style></head>'; }).replace(/<body[^>]*>/, '<body data-paper="' + (sm ? 58 : 80) + '">');
}
function fitPaper(win) {
try {
var d = win.document, b = d.body, paper = Number(b && b.getAttribute('data-paper'));
if (!paper)
return 0;
var N = d.querySelectorAll('.no-print'), i;
for (i = 0; i < N.length; i++)
N[i].style.display = 'none';
var mm = Math.ceil(b.getBoundingClientRect().height / 96 * 25.4) + 4;
for (i = 0; i < N.length; i++)
N[i].style.display = '';
var st = d.getElementById('gmt-paper') || d.createElement('style');
st.id = 'gmt-paper';
st.textContent = '@page{size:' + paper + 'mm ' + mm + 'mm;margin:0}';
d.head.appendChild(st);
return mm;
}
catch (_) {
return 0;
}
}
global.GMTInvoiceTpl = { B: B, CANON: CANON, thermal: thermal, fitPaper: fitPaper, finish: finish, fill: fill, rows: rows, qr: qr, barcode: barcode, publicBase: publicBase, storeHTML: storeHTML, quoteHTML: quoteHTML };
})(window);
