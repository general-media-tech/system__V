(function (global) {
'use strict';
var LAYOUTS = {
4: { cols: 4, rows: 16, label: '٤ بالصف · ٦٤ بالورقة (50×16.5mm)' },
5: { cols: 5, rows: 20, label: '٥ بالصف · ١٠٠ بالورقة (40×12.8mm)' },
3: { cols: 3, rows: 13, label: '٣ بالصف · ٣٩ بالورقة (68×20.8mm)' },
6: { cols: 6, rows: 24, label: '٦ بالصف · ١٤٤ بالورقة (33×10.3mm) — صغير' },
7: { cols: 7, rows: 27, label: '٧ بالصف · ١٨٩ بالورقة (28×9mm)' },
8: { cols: 8, rows: 30, label: '٨ بالصف · ٢٤٠ بالورقة (26×9.9mm) — الأصغر' },
};
var DEFAULT_LAYOUT = '6', ORDER = ['8', '7', '6', '5', '4', '3'];
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]); }); };
function expand(items) {
var out = [];
(items || []).forEach(function (it) {
if (!it)
return;
var n = Math.max(1, Math.min(9999, parseInt(it.qty, 10) || 1));
for (var i = 0; i < n; i++)
out.push({ name: String(it.name || ''), barcode: String(it.barcode || '').trim(), group: it.group ? String(it.group) : '' });
});
return out;
}
function sheetHtml(labels, opts) {
var data = JSON.stringify(labels).replace(/</g, '\\u003c');
var base = (opts && opts.base) || '';
var title = esc((opts && opts.title) || 'ملصقات الباركود');
var lay = JSON.stringify(LAYOUTS);
return "<!DOCTYPE html><html lang=\"ar\" dir=\"rtl\"><head><meta charset=\"UTF-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<title>".concat(title, "</title>\n<style>\n  @page { size: A4 portrait; margin: 0; }\n  * { box-sizing: border-box; margin: 0; padding: 0; }\n  html, body { background: #e9ecef; font-family: 'Cairo', Tahoma, Arial, sans-serif; }\n  .bar { position: sticky; top: 0; z-index: 2; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: center;\n         background: #111; color: #fff; padding: 8px 10px; font-size: 13px; font-weight: 700; }\n  .bar select, .bar button { font: inherit; border: none; border-radius: 8px; padding: 6px 12px; }\n  .bar button { background: #D5001C; color: #fff; cursor: pointer; font-weight: 900; }\n  /* (TASK-A0579 \u00B7 \u0627\u0644\u0645\u0627\u0644\u0643 seq 977 \u00AB\u0643\u0628\u0651\u0631\u062A\u0647\u0645 \u0648\u0635\u0627\u0631\u0648\u0627 \u0645\u062A\u0644\u0627\u0635\u0642\u064A\u0646 \u2014 \u0645\u062C\u0627\u0644 \u0627\u0644\u0642\u0635\u0651 \u0636\u064A\u0651\u0642 \u21D2 \u0635\u063A\u0651\u0631 \u0648\u0639\u064A\u0651\u0634 \u0628\u064A\u0646\u0627\u062A\u0647\u0645 \u0645\u0633\u0627\u0641\u0629 \u0642\u0635\u0651 \u00B7 \u062E\u0637\u0648\u0637 \u0648\u0647\u0645\u064A\u0629 \u0644\u0644\u0642\u0635\u0651 \u0648\u0627\u0636\u062D\u0629 \u0648\u0628\u0639\u064A\u062F\u0629 \u0639\u0646 \u0627\u0644\u0628\u0627\u0631\u0643\u0648\u062F\u00BB)\n     \u0641\u0631\u0627\u063A \u0642\u0635\u0651 2\u0645\u0645 \u0628\u064A\u0646 \u0627\u0644\u0645\u0644\u0635\u0642\u0627\u062A \u0648\u062E\u0637\u0651 \u0642\u0635\u064D\u0651 \u0645\u062A\u0642\u0637\u0651\u0639 \u0641\u064A \u0645\u0646\u062A\u0635\u0641\u0647 (outline \u0628\u0625\u0632\u0627\u062D\u0629 1\u0645\u0645 \u2014 \u062E\u0637\u0651\u0627 \u0627\u0644\u062C\u0627\u0631\u064A\u0646 \u064A\u0646\u0637\u0628\u0642\u0627\u0646 \u062E\u0637\u0651\u0627\u064B \u0648\u0627\u062D\u062F\u0627\u064B) */\n  .page { width: 210mm; height: 297mm; margin: 8px auto; background: #fff; display: grid; gap: 2mm; padding: 1.5mm; overflow: hidden; break-after: page; page-break-after: always; }\n  .page:last-child { break-after: auto; page-break-after: auto; }\n  /* (TASK-A0578 \u00B7 \u0627\u0644\u0645\u0627\u0644\u0643 seq 976 \u00AB\u062E\u0644\u0651\u064A \u064A\u0643\u0648\u0646 \u0627\u0644\u0628\u0627\u0631\u0643\u0648\u062F \u0628\u0639\u064A\u062F \u0639\u0646 \u0645\u062C\u0627\u0644 \u0627\u0644\u0642\u0635\u0651 \u0642\u0644\u064A\u0644\u0627\u064B\u00BB) \u0643\u0627\u0646\u062A \u0627\u0644\u062D\u0627\u0634\u064A\u0629 1.2\u0645\u0645 \u21D2 \u0627\u0644\u0634\u0631\u064A\u0637 \u0639\u0644\u0649 \u062E\u0637\u0651 \u0627\u0644\u0642\u0635\u0651\n     (\u0648\u0627\u0644\u0642\u0627\u0631\u0626 \u064A\u062D\u062A\u0627\u062C \u0641\u0631\u0627\u063A\u0627\u064B \u062D\u0648\u0644\u0647). \u0627\u0644\u0622\u0646 \u062D\u0627\u0634\u064A\u0629 \u0623\u0645\u0627\u0646 3\u0645\u0645 \u062C\u0627\u0646\u0628\u064A\u0627\u064B \u06481\u0645\u0645 \u0623\u0639\u0644\u0649/\u0623\u0633\u0641\u0644 + \u0627\u0644\u0634\u0631\u064A\u0637 \u0646\u0641\u0633\u0647 \u062F\u0627\u062E\u0644 \u0647\u0627\u0645\u0634\u064D \u0625\u0636\u0627\u0641\u064A. */\n  .lb { overflow: hidden; display: flex; flex-direction: column; align-items: stretch; justify-content: center;\n        padding: 0.5mm 1.6mm; outline: 0.25mm dashed #8a8f98; outline-offset: 1mm; }\n  .nm { font-size: 6.6pt; font-weight: 800; line-height: 1.15; color: #000; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: center; }\n  .sm .lb { padding: 0.4mm 1.4mm; } .sm .nm { font-size: 5.2pt; }\n  .xs .lb { padding: 0.3mm 1.1mm; } .xs .nm { font-size: 4.7pt; } .xs .bc svg { width: 86%; }   /* \u0668 \u0628\u0627\u0644\u0635\u0641 */\n  .bc { flex: 1; min-height: 0; display: flex; justify-content: center; padding: 0.3mm 0 0.5mm; }\n  .bc svg { width: 80%; height: 100%; display: block; }   /* (TASK-A0579) \u0627\u0644\u0634\u0631\u064A\u0637 \u0623\u0635\u063A\u0631 \u0648\u0648\u0633\u0637 \u0627\u0644\u0645\u0644\u0635\u0642 \u21D2 \u0628\u0639\u064A\u062F\u064C \u0639\u0646 \u062E\u0637\u0651 \u0627\u0644\u0642\u0635\u0651 */\n  .nobc { flex: 1; display: flex; align-items: center; justify-content: center; font-size: 6pt; color: #777; }\n  /* (TASK-0356 \u00B7 \u0627\u0644\u0645\u0627\u0644\u0643 seq 549) \u00AB\u0643\u0644\u0651 \u0643\u0631\u062A\u0648\u0646\u0629 \u0628\u0627\u0631\u0643\u0648\u062F\u0627\u062A\u0647\u0627 \u0645\u062C\u0645\u0648\u0639\u0629\u064C \u0644\u062D\u0627\u0644\u0647\u0627\u00BB \u2014 \u0631\u0623\u0633 \u0627\u0644\u0645\u062C\u0645\u0648\u0639\u0629 \u0635\u0641\u064C\u0651 \u0643\u0627\u0645\u0644 */\n  /* (TASK-A0579 \u00B7 seq 977 \u00AB\u0643\u0631\u062A\u0648\u0646\u0629 \u0661 \u0645\u0646 \u0664\u0669 \u0639\u0645 \u062A\u0627\u062E\u0630 \u0635\u0641\u0651\u0627\u064B \u0643\u0627\u0645\u0644\u0627\u064B \u2026 \u062A\u0627\u062E\u0630 \u0645\u0643\u0627\u0646 \u0628\u0627\u0631\u0643\u0648\u062F \u0648\u0627\u062D\u062F\u00BB) \u0631\u0623\u0633 \u0627\u0644\u0643\u0631\u062A\u0648\u0646\u0629 = \u062E\u0627\u0646\u0629 \u0645\u0644\u0635\u0642\u064D \u0648\u0627\u062D\u062F\u0629 */\n  .gh { display: flex; flex-direction: column; align-items: center; justify-content: center; background: #eceef1; color: #000; text-align: center; border: 0.2mm solid #b9bec6;\n        /* (seq 978 \u00AB\u0627\u0644\u062E\u0644\u0641\u064A\u0629 \u0627\u0644\u0633\u0648\u062F\u0627\u0621 \u0628\u062A\u0635\u0631\u0641 \u062D\u0628\u0631 \u2026 \u0643\u062A\u0627\u0628\u0629 \u0633\u0648\u062F\u0627\u0621 \u0648\u062E\u0644\u0641\u064A\u0629 \u0641\u0636\u0651\u064A\u0629 \u0641\u0627\u062A\u062D\u0629\u00BB) */\n        font-size: 7.5pt; font-weight: 900; line-height: 1.15; outline: 0.25mm dashed #8a8f98; outline-offset: 1mm; overflow: hidden; }\n  .gh small { font-size: 5.5pt; font-weight: 700; opacity: .85; }\n  .gap { }\n  .gsp { grid-column: 1 / -1; }\n  /* (TASK-A0590 \u00B7 \u0627\u0644\u0645\u0627\u0644\u0643 seq A1131/A1137 \u00AB\u0639\u0644\u0649 \u0627\u0644\u0647\u0627\u062A\u0641 \u2026 \u0625\u0637\u0627\u0631\u0627\u062A \u062E\u0627\u0631\u062C\u0629\u00BB) \u0648\u0631\u0642\u0629 A4 \u062B\u0627\u0628\u062A\u0629 210\u0645\u0645 \u0623\u0639\u0631\u0636 \u0645\u0646 \u0627\u0644\u0647\u0627\u062A\u0641 \u21D2 \u062A\u0645\u0631\u064A\u0631 \u0623\u0641\u0642\u064A\u0651. \u0639\u0644\u0649 \u0627\u0644\u0634\u0627\u0634\u0629 \u0641\u0642\u0637 \u0646\u0635\u063A\u0651\u0631 \u0627\u0644\u0645\u0639\u0627\u064A\u0646\u0629 \u0628\u0639\u0631\u0636 \u0627\u0644\u0634\u0627\u0634\u0629 (--z \u0645\u0646 \u0627\u0644\u0633\u0643\u0631\u0628\u062A)\u061B \u0627\u0644\u0637\u0628\u0627\u0639\u0629 \u0644\u0627 \u062A\u062A\u0623\u062B\u0651\u0631 */\n  @media screen { html, body { overflow-x: hidden; } #pages { zoom: var(--z, 1); } .bar { max-width: 100vw; } }\n  /* (\u0627\u0644\u0645\u0627\u0644\u0643 \u0662\u0661 \u0643\u0661 seq 2193 \u00AB\u0628\u062F\u064A \u0627\u062D\u062F\u062F \u0623\u064A\u0651 \u0628\u0627\u0631\u0643\u0648\u062F \u0648\u0623\u0637\u0628\u0639\u0647\u00BB) \u0644\u0648\u062D\u0629 \u0627\u062E\u062A\u064A\u0627\u0631: \u0635\u0641\u0651 \u0644\u0643\u0644 \u0628\u0627\u0631\u0643\u0648\u062F (\u062A\u062D\u062F\u064A\u062F + \u0639\u062F\u062F \u0627\u0644\u0646\u0633\u062E) \u2014 \u0628\u0643\u0644\u0651 \u0645\u0643\u0627\u0646 \u0628\u064A\u0633\u062A\u0639\u0645\u0644 \u0648\u0631\u0642\u0629 \u0627\u0644\u0645\u0644\u0635\u0642\u0627\u062A */\n  .sel { display: none; background: #1b1b1b; color: #fff; padding: 8px 12px; max-height: 42vh; overflow: auto; font-size: 12px; font-weight: 700; }\n  .sel.on { display: block; }\n  .sel .tl { display: flex; gap: 8px; align-items: center; margin-bottom: 6px; flex-wrap: wrap; }\n  .sel .tl button { background: #374151; color: #fff; border: none; border-radius: 8px; padding: 4px 10px; font: inherit; cursor: pointer; }\n  .sel label.r { display: flex; gap: 8px; align-items: center; padding: 3px 0; border-top: 1px solid #2d2d2d; }\n  .sel label.r .n { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n  .sel label.r .c { font-family: monospace; direction: ltr; color: #9ca3af; font-size: 11px; }\n  .sel input[type=number] { width: 58px; border-radius: 6px; border: none; padding: 2px 6px; font: inherit; }\n  @media print { .sel { display: none !important; } }\n  @media print {\n    html, body { background: #fff; }\n    .bar { display: none !important; }\n    .page { margin: 0; }\n  }\n</style></head><body>\n<div class=\"bar\">\n  <span id=\"cnt\"></span>\n  <select id=\"lay\"></select>\n  <select id=\"grp\" hidden><option value=\"flow\">\u0627\u0644\u0643\u0631\u0627\u062A\u064A\u0646 \u0645\u062A\u062A\u0627\u0644\u064A\u0629 \u0628\u0641\u0627\u0635\u0644</option><option value=\"page\">\u0643\u0644\u0651 \u0643\u0631\u062A\u0648\u0646\u0629 \u0628\u0648\u0631\u0642\u0629 \u062C\u062F\u064A\u062F\u0629</option></select>\n  <button id=\"selbtn\" title=\"\u0627\u062E\u062A\u064A\u0627\u0631 \u0623\u064A\u0651 \u0628\u0627\u0631\u0643\u0648\u062F \u062A\u0637\u0628\u0639\u0647 \u0648\u0639\u062F\u062F \u0646\u0633\u062E\u0647\">\u2611\uFE0F \u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u0628\u0627\u0631\u0643\u0648\u062F\u0627\u062A</button>\n  <button id=\"a4btn\" onclick=\"window.print()\" title=\"\u0644\u0637\u0627\u0628\u0639\u0629 \u0627\u0644\u0648\u0631\u0642 \u0627\u0644\u0639\u0627\u062F\u064A \u0641\u0642\u0637 \u2014 \u0639\u0644\u0649 \u0631\u0648\u0644 \u0627\u0644\u0644\u0635\u0642\u0627\u062A \u0628\u062A\u0637\u0644\u0651\u0639 \u0644\u0635\u0642\u0627\u062A \u0641\u0627\u0636\u064A\u0629\">\uD83D\uDDA8\uFE0F \u0648\u0631\u0642\u0629 A4</button>\n  <button id=\"rollbtn\" title=\"\u0637\u0627\u0628\u0639\u0629 \u0644\u0635\u0642\u0627\u062A \u0645\u0639\u0631\u0651\u0641\u0629 \u0639\u0644\u0649 \u0627\u0644\u0643\u0645\u0628\u064A\u0648\u062A\u0631: \u0643\u0644\u0651 \u0628\u0627\u0631\u0643\u0648\u062F \u0639\u0644\u0649 \u0644\u0635\u0642\u0629 \u0648\u062D\u062F\u0629\u060C \u0628\u0644\u0627 \u0644\u0635\u0642\u0627\u062A \u0641\u0627\u0636\u064A\u0629\">\uD83C\uDFF7\uFE0F \u0644\u0635\u0642\u0627\u062A (\u0645\u0646 \u0627\u0644\u0643\u0645\u0628\u064A\u0648\u062A\u0631)</button>\n  <select id=\"rsz\" title=\"\u0645\u0642\u0627\u0633 \u0627\u0644\u0644\u0635\u0642\u0629 \u0627\u0644\u0644\u064A \u0628\u0627\u0644\u0637\u0627\u0628\u0639\u0629\"></select>\n  <button id=\"pm\" title=\"\u0637\u0628\u0627\u0639\u0629 \u0645\u0628\u0627\u0634\u0631\u0629 \u0639\u0644\u0649 \u0637\u0627\u0628\u0639\u0629 \u0627\u0644\u0645\u0644\u0635\u0642\u0627\u062A \u0627\u0644\u062D\u0631\u0627\u0631\u064A\u0651\u0629 (Phomemo M110 \u00B7 \u0628\u0644\u0648\u062A\u0648\u062B) \u2014 \u0627\u0644\u0628\u0627\u0631\u0643\u0648\u062F \u0648\u0633\u0637 \u0627\u0644\u0645\u0644\u0635\u0642 \u0628\u0644\u0627 \u062E\u0637\u0648\u0637 \u0642\u0635\u0651\">\uD83D\uDCF6 \u0637\u0627\u0628\u0639\u0629 \u0627\u0644\u0645\u0644\u0635\u0642\u0627\u062A</button>\n</div>\n<div class=\"sel\" id=\"sel\"></div>\n<div id=\"pages\"></div>\n<script src=\"").concat(base, "lib/JsBarcode.all.min.js?v=20261003\"></script>\n<script>\n(function () {\n  var L = ").concat(data, ", LAY = ").concat(lay, ", DEF = '").concat(DEFAULT_LAYOUT, "', ORDER = ").concat(JSON.stringify(ORDER), ";\n  var sel = document.getElementById('lay');\n  ORDER.filter(function (k) { return LAY[k]; }).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = LAY[k].label; sel.appendChild(o); });\n  /* \u0622\u062E\u0631 \u0645\u0642\u0627\u0633 \u0627\u062E\u062A\u0627\u0631\u0647 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u064A\u064F\u062D\u0641\u0638 \u0639\u0644\u0649 \u062C\u0647\u0627\u0632\u0647 \u2014 \u0648\u0625\u0644\u0651\u0627 \u0627\u0644\u0635\u063A\u064A\u0631 (\u0666 \u0628\u0627\u0644\u0635\u0641) */\n  var saved = ''; try { saved = localStorage.getItem('gmt_labels_layout') || ''; } catch (e) {}\n  sel.value = LAY[saved] ? saved : DEF;\n  function esc(s) { return String(s).replace(/[&<>\"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', \"'\": '&#39;' }[c]; }); }\n  var grp = document.getElementById('grp'), hasG = L.some(function (x) { return x.group; });\n  if (hasG) grp.hidden = false;\n  function cell(x) { return '<div class=\"lb\"><div class=\"nm\">' + esc(x.name) + '</div>' +\n    (x.barcode ? '<div class=\"bc\"><svg data-c=\"' + esc(x.barcode) + '\"></svg></div>' : '<div class=\"nobc\">\u0628\u0644\u0627 \u0628\u0627\u0631\u0643\u0648\u062F</div>') + '</div>'; }\n  function draw() {\n    var lay = LAY[sel.value] || LAY[DEF], per = lay.cols * lay.rows, box = document.getElementById('pages'), html = '', pages = 0;\n    if (!hasG) {\n      for (var p = 0; p < Math.max(1, Math.ceil(L.length / per)); p++) {\n        html += '<div class=\"page' + (lay.cols >= 6 ? ' sm' : '') + (lay.cols >= 8 ? ' xs' : '') + '\" style=\"grid-template-columns:repeat(' + lay.cols + ',1fr);grid-template-rows:repeat(' + lay.rows + ',1fr);\">';\n        for (var i = p * per; i < Math.min(L.length, (p + 1) * per); i++) html += cell(L[i]);\n        html += '</div>';\n      }\n      pages = Math.max(1, Math.ceil(L.length / per));\n    } else {\n      /* (TASK-A0579) \u062E\u0644\u0627\u064A\u0627 \u0645\u062A\u062A\u0627\u0644\u064A\u0629: \u0631\u0623\u0633 \u0643\u0644\u0651 \u0643\u0631\u062A\u0648\u0646\u0629 \u062E\u0627\u0646\u0629\u064C \u0648\u0627\u062D\u062F\u0629 (\u00AB\uD83D\uDCE6 3/49 \u00B7 25\u00BB) \u062B\u0645\u0651 \u0645\u0644\u0635\u0642\u0627\u062A\u0647\u0627 \u0645\u0628\u0627\u0634\u0631\u0629\u064B \u2014 \u0628\u0644\u0627 \u0635\u0641\u064D\u0651 \u0643\u0627\u0645\u0644 \u0648\u0644\u0627 \u0635\u0641\u064D\u0651 \u0641\u0627\u0631\u063A \u21D2 \u0648\u0631\u0642\u064C \u0623\u0642\u0644\u0651.\n         \u00AB\u0643\u0644\u0651 \u0643\u0631\u062A\u0648\u0646\u0629 \u0628\u0648\u0631\u0642\u0629 \u062C\u062F\u064A\u062F\u0629\u00BB \u21D2 \u0627\u0644\u0631\u0623\u0633 \u0623\u0648\u0651\u0644 \u0627\u0644\u0648\u0631\u0642\u0629. */\n      var groups = [], cur = null;\n      L.forEach(function (x) { if (!cur || cur.g !== x.group) { cur = { g: x.group, l: [] }; groups.push(cur); } cur.l.push(x); });\n      var per2 = lay.cols * lay.rows, pg = [], cu = [];\n      groups.forEach(function (g, gi) {\n        if (grp.value === 'page' && cu.length) { pg.push(cu); cu = []; }\n        if (cu.length === per2 - 1) { pg.push(cu); cu = []; }   // \u0644\u0627 \u0631\u0623\u0633 \u064A\u062A\u064A\u0645 \u0622\u062E\u0631 \u0627\u0644\u0648\u0631\u0642\u0629\n        cu.push({ h: g.g, n: g.l.length, i: gi + 1, of: groups.length });\n        g.l.forEach(function (x) { cu.push({ x: x }); if (cu.length === per2) { pg.push(cu); cu = []; } });\n      });\n      if (cu.length) pg.push(cu);\n      pg.forEach(function (cs) {\n        html += '<div class=\"page' + (lay.cols >= 6 ? ' sm' : '') + (lay.cols >= 8 ? ' xs' : '') + '\" style=\"grid-template-columns:repeat(' + lay.cols + ',1fr);grid-template-rows:repeat(' + lay.rows + ',1fr);\">';\n        cs.forEach(function (c) {\n          if (c.h != null) html += '<div class=\"gh\">\uD83D\uDCE6 ' + esc(c.h || '\u0628\u0644\u0627 \u0645\u062C\u0645\u0648\u0639\u0629') + '<small>' + c.n + ' \u0645\u0644\u0635\u0642</small></div>';\n          else html += cell(c.x);\n        });\n        html += '</div>';\n      });\n      pages = pg.length;\n    }\n    box.innerHTML = html;\n    document.getElementById('cnt').textContent = L.length + ' \u0645\u0644\u0635\u0642 \u00B7 ' + pages + ' \u0648\u0631\u0642\u0629 A4' + (hasG ? ' \u00B7 ' + (function () { var s = {}; L.forEach(function (x) { s[x.group] = 1; }); return Object.keys(s).length; })() + ' \u0645\u062C\u0645\u0648\u0639\u0629' : '');\n    if (window.JsBarcode) box.querySelectorAll('svg[data-c]').forEach(function (s) {\n      try { JsBarcode(s, s.getAttribute('data-c'), { format: 'CODE128', displayValue: false, margin: 0, marginLeft: 16, marginRight: 16, height: 40, width: 1.6 });   /* (TASK-A0589 \u00B7 \u0627\u0644\u0645\u0627\u0644\u0643 seq A1142) \u0647\u0627\u0645\u0634\u064C \u0623\u0628\u064A\u0636 = \u0661\u0660 \u0648\u062D\u062F\u0627\u062A \u0639\u0644\u0649 \u0627\u0644\u062C\u0627\u0646\u0628\u064A\u0646: \u0628\u0644\u0627 \u0647\u0627\u0645\u0634 \u064A\u064F\u0642\u0635\u0651 \u0627\u0644\u0645\u0644\u0635\u0642 \u0639\u0646\u062F \u0627\u0644\u062E\u0637\u0648\u0637 \u0641\u0644\u0627 \u062A\u0642\u0631\u0624\u0647 \u0643\u0627\u0645\u064A\u0631\u0627 \u0627\u0644\u0647\u0627\u062A\u0641 */\n        s.setAttribute('preserveAspectRatio', 'none'); }\n      catch (e) { s.parentNode.innerHTML = '<div class=\"nobc\">\u0628\u0627\u0631\u0643\u0648\u062F \u063A\u064A\u0631 \u0635\u0627\u0644\u062D</div>'; }\n    });\n  }\n  /* \u2611\uFE0F \u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u0628\u0627\u0631\u0643\u0648\u062F\u0627\u062A: ALL = \u0627\u0644\u0623\u0635\u0644 \u00B7 L = \u0627\u0644\u0645\u062D\u062F\u0651\u062F (\u0627\u0644\u0646\u0633\u062E \u062D\u0633\u0628 \u062E\u0627\u0646\u0629 \u0627\u0644\u0639\u062F\u062F) \u2014 \u0627\u0644\u0637\u0628\u0627\u0639\u0629 \u0627\u0644\u0639\u0627\u062F\u064A\u0651\u0629 \u0648\u0627\u0644\u062D\u0631\u0627\u0631\u064A\u0651\u0629 \u0628\u064A\u0642\u0631\u0624\u0648\u0627 L */\n  var ALL = L.slice(), panel = document.getElementById('sel'), keys = [], info = {};\n  ALL.forEach(function (x) { var k = x.barcode + '|' + x.name; if (!info[k]) { info[k] = { name: x.name, barcode: x.barcode, n: 0 }; keys.push(k); } info[k].n++; });\n  function applySel() {\n    var want = {}, kept = {}, last = {}, out = [];\n    keys.forEach(function (k, i) { var cb = panel.querySelector('input[data-i=\"' + i + '\"][type=checkbox]'), q = panel.querySelector('input[data-i=\"' + i + '\"][type=number]');\n      want[k] = cb && cb.checked ? Math.max(0, Math.min(9999, parseInt(q && q.value, 10) || 0)) : 0; });\n    ALL.forEach(function (x) { var k = x.barcode + '|' + x.name; last[k] = x; kept[k] = kept[k] || 0; if (kept[k] < want[k]) { out.push(x); kept[k]++; } });\n    keys.forEach(function (k) { while (kept[k] < want[k]) { out.push(last[k]); kept[k]++; } });\n    L = out; draw();\n  }\n  function buildPanel() {\n    var h = '<div class=\"tl\"><b>\u0627\u062E\u062A\u0631 \u0627\u0644\u0628\u0627\u0631\u0643\u0648\u062F\u0627\u062A \u0648\u0639\u062F\u062F \u0646\u0633\u062E \u0643\u0644\u0651 \u0648\u0627\u062D\u062F</b><button type=\"button\" data-a=\"all\">\u062A\u062D\u062F\u064A\u062F \u0627\u0644\u0643\u0644\u0651</button><button type=\"button\" data-a=\"none\">\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0643\u0644\u0651</button></div>';\n    keys.forEach(function (k, i) { var o = info[k]; h += '<label class=\"r\"><input type=\"checkbox\" data-i=\"' + i + '\" checked><span class=\"n\">' + esc(o.name) + '</span><span class=\"c\">' + esc(o.barcode || '\u0628\u0644\u0627 \u0628\u0627\u0631\u0643\u0648\u062F') + '</span><input type=\"number\" min=\"0\" max=\"9999\" data-i=\"' + i + '\" value=\"' + o.n + '\"></label>'; });\n    panel.innerHTML = h;\n    panel.onchange = function (e) { if (e.target && e.target.tagName === 'INPUT') applySel(); };\n    panel.onclick = function (e) { var a = e.target && e.target.getAttribute && e.target.getAttribute('data-a'); if (!a) return;\n      panel.querySelectorAll('input[type=checkbox]').forEach(function (c) { c.checked = a === 'all'; }); applySel(); };\n  }\n  buildPanel();\n  document.getElementById('selbtn').onclick = function () { panel.classList.toggle('on'); };\n  sel.onchange = function () { try { localStorage.setItem('gmt_labels_layout', sel.value); } catch (e) {} draw(); }; grp.onchange = draw;\n  /* (PRT-F98 \u00B7 seq 3285/3305) \u0637\u0627\u0628\u0639\u0629 \u0644\u0635\u0642\u0627\u062A \u0645\u0646 \u0646\u0627\u0641\u0630\u0629 \u0637\u0628\u0627\u0639\u0629 \u0627\u0644\u0643\u0645\u0628\u064A\u0648\u062A\u0631: \u0635\u0641\u062D\u0629 \u0628\u0645\u0642\u0627\u0633 \u0627\u0644\u0644\u0635\u0642\u0629 \u0644\u0643\u0644\u0651 \u0628\u0627\u0631\u0643\u0648\u062F */\n  (function () {\n    var b = document.getElementById('rollbtn'), z = document.getElementById('rsz'), run = function (f) { if (window.GMTLabels) return f(); var s = document.createElement('script'); s.src = '").concat(base, "old/gmt-labels.js?v=20261215b3051'; s.onload = f; s.onerror = function () { b.hidden = z.hidden = true; }; document.head.appendChild(s); };\n    run(function () { var cur = GMTLabels.rollSize(), me = cur.w + 'x' + cur.h, all = GMTLabels.ROLLS.slice(); if (all.indexOf(me) < 0) all.unshift(me);\n      all.forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = k.replace('x', '×') + ' مم'; z.appendChild(o); }); z.value = me; z.onchange = function () { GMTLabels.rollSize(z.value); }; });\n    b.onclick = function () { b.disabled = true; GMTLabels.roll(L, { base: '").concat(base, "', size: z.value }).catch(function (e) { alert(e && e.message || e); }).then(function () { b.disabled = false; }); };\n  })();\n  /* (TASK-A0586 \u00B7 \u0627\u0644\u0645\u0627\u0644\u0643 seq A1023) \u0627\u0644\u0645\u0644\u0635\u0642\u0627\u062A \u0646\u0641\u0633\u0647\u0627 \u0645\u0628\u0627\u0634\u0631\u0629\u064B \u0639\u0644\u0649 \u0627\u0644\u0637\u0627\u0628\u0639\u0629 \u0627\u0644\u062D\u0631\u0627\u0631\u064A\u0651\u0629 (\u0643\u0644\u0651 \u0645\u0646\u062A\u062C \u0628\u0639\u062F\u062F \u0646\u0633\u062E\u0647) */\n  document.getElementById('pm').onclick = function () {\n    /* (PRT-F20 \u00B7 seq 2209) \u0643\u0631\u062A\u0648\u0646\u0629 \u0643\u0631\u062A\u0648\u0646\u0629: \u0627\u0644\u0628\u0627\u0631\u0643\u0648\u062F\u0627\u062A \u0628\u062A\u0646\u062D\u0645\u0644 \u0645\u0639 \u0631\u0642\u0645 \u0643\u0631\u062A\u0648\u0646\u062A\u0647\u0627 (grp) \u21D2 \u0646\u0627\u0641\u0630\u0629 Phomemo \u0628\u062A\u0637\u0628\u0639 \u00AB\u0643\u0644\u0651 \u0643\u0631\u062A\u0648\u0646\u0629 \u0628\u0641\u0627\u0635\u0644/\u0643\u0631\u062A\u0648\u0646\u0629 \u0643\u0631\u062A\u0648\u0646\u0629/\u0627\u0644\u0643\u0644\u0651\u00BB */\n    var agg = {}, order = []; L.forEach(function (x) { var g = x.group == null ? '' : String(x.group), k = g + '|' + x.barcode + '|' + x.name; if (!agg[k]) { agg[k] = { name: x.name, barcode: x.barcode, qty: 0 }; if (g) agg[k].grp = g; order.push(k); } agg[k].qty++; });\n    var go = function () { window.GMTPhomemo.open(order.map(function (k) { return agg[k]; }), { base: '").concat(base, "' }); };\n    if (window.GMTPhomemo && window.GMTModal) return go();\n    /* (PRT-F07 \u00B7 \u0639\u0637\u0644 \u0642\u062F\u064A\u0645) \u0646\u0627\u0641\u0630\u0629 \u0627\u0644\u0648\u0631\u0642\u0629 \u0645\u0646\u0641\u0635\u0644\u0629 \u21D2 GMTModal \u063A\u064A\u0631 \u0645\u062D\u0645\u064E\u0651\u0644 \u0641\u064A\u0647\u0627 (\u0645\u0646\u0630 \u062A\u0631\u062D\u064A\u0644 SH-D04j) \u0641\u0643\u0627\u0646 \u0627\u0644\u0632\u0631\u0651 \u064A\u0641\u0634\u0644 \u0628\u0635\u0645\u062A */\n    var ld = function (src, cb) { var s = document.createElement('script'); s.src = src; s.onload = cb; document.head.appendChild(s); };\n    ld('").concat(base, "old/gmt-modal.js?v=20261215b1565', function () { ld('").concat(base, "old/gmt-phomemo.js?v=20261215b3051', go); });\n  };\n  function fitZ() { var w = document.documentElement.clientWidth || innerWidth, pw = 793.7 + 16; document.documentElement.style.setProperty('--z', w < pw ? (w / pw).toFixed(3) : '1'); }\n  fitZ(); window.addEventListener('resize', fitZ);\n  if (window.JsBarcode) draw(); else window.addEventListener('load', draw);\n})();\n<\/script></body></html>");
}
function openSheet(items, opts) {
var labels = expand(items);
if (!labels.length)
return false;
var w = global.open('', '_blank');
if (!w)
return null;
var base = (global.location && global.location.href) ? global.location.href.replace(/[^/]*([?#].*)?$/, '') : '';
w.document.write(sheetHtml(labels, Object.assign({ base: base }, opts || {})));
w.document.close();
return true;
}
function barcodeDraw(el, code, o) {
o = o || {};
if (!el || code == null || String(code) === '' || !global.JsBarcode)
return false;
var w = o.width || 2, q = Math.max(o.quiet || 10, 10), opt = {};
Object.keys(o).forEach(function (k) { if (k !== 'quiet')
opt[k] = o[k]; });
opt.format = o.format || 'CODE128';
opt.displayValue = o.displayValue === true;
opt.width = w;
opt.height = o.height || 40;
opt.margin = o.margin == null ? 0 : o.margin;
opt.marginLeft = opt.marginRight = Math.max(o.marginLeft == null ? 0 : o.marginLeft, q * w);
try {
global.JsBarcode(el, String(code), opt);
return true;
}
catch (e) {
return false;
}
}
barcodeDraw.ready = function () {
if (global.JsBarcode)
return Promise.resolve(true);
if (global.GMTLazyLib && GMTLazyLib.need)
return GMTLazyLib.need('jsbarcode').then(function () { return !!global.JsBarcode; });
return new Promise(function (res) { var n = 0, t = setInterval(function () { if (global.JsBarcode || ++n > 50) {
clearInterval(t);
res(!!global.JsBarcode);
} }, 100); });
};
global.GMTBarcodeSvg = { draw: barcodeDraw };
function small() { return !!(global.navigator && navigator.bluetooth && global.GMTModal); }
function print(items, opts) {
var L = (items || []).filter(function (x) { return x && String(x.barcode || '').trim(); }), sheet = function (l) { return global.GMTLabels.openSheet(l || items, opts); };
if (!small())
return sheet();
if (!L.length)
return false;
var go = function () { global.GMTPhomemo.open(L, { onSheet: sheet }); };
if (global.GMTPhomemo) {
go();
return true;
}
var s = document.createElement('script');
s.src = "old/gmt-phomemo.js?v=20261215b3051";
s.onload = go;
s.onerror = function () { sheet(); };
document.head.appendChild(s);
return true;
}
var ROLLS = ['40x30', '50x30', '40x20', '30x20', '50x25', '30x15', '50x80'], RLS = 'gmt_roll_win';
function rollSize(v) {
var ok = function (s) { var m = /^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)$/.exec(String(s || '')); return m && +m[1] >= 15 && +m[1] <= 110 && +m[2] >= 10 && +m[2] <= 200 ? { w: +m[1], h: +m[2] } : null; };
try {
if (v && ok(v)) {
localStorage.setItem(RLS, v);
return ok(v);
}
var saved = ok(localStorage.getItem(RLS));
if (saved)
return saved;
var c_1 = JSON.parse(localStorage.getItem('gmt_print_v1') || '{}') || {}, m = (c_1.media || []).filter(function (x) { return c_1.def && x.id === c_1.def.media; })[0];
if (m && m.type === 'die-cut' && ok(m.w + 'x' + m.h))
return ok(m.w + 'x' + m.h);
}
catch (_) { }
return { w: 40, h: 30 };
}
var loadJs = function (src, has) { return has() ? Promise.resolve() : new Promise(function (res, rej) { var s = document.createElement('script'); s.charset = 'utf-8'; s.src = src; s.onload = res; s.onerror = function () { return rej(new Error('تعذّر تحميل الطابعة — تأكّد من الإنترنت')); }; document.head.appendChild(s); }); };
function rollHtml(items, o) {
return __awaiter(this, void 0, void 0, function () {
var base, all, L, S, seen, pages;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
o = o || {};
base = o.base || '', all = expand(items), L = all.filter(function (x) { return x.barcode; });
if (!L.length)
throw new Error('ما في باركود نطبعه');
return [4, loadJs(base + 'lib/JsBarcode.all.min.js?v=20261003', function () { return !!global.JsBarcode; })];
case 1:
_a.sent();
return [4, loadJs(base + "old/gmt-phomemo.js?v=20261215b3051", function () { return !!global.GMTPhomemo; })];
case 2:
_a.sent();
S = o.size && /x/.test(o.size) ? { w: +o.size.split('x')[0], h: +o.size.split('x')[1] } : rollSize(), seen = {};
pages = L.map(function (x) { var k = x.barcode + '|' + x.name; if (!seen[k]) {
var r = global.GMTPhomemo.render(x, { w: S.w, h: S.h, name: true, code: true });
if (!r.ok)
throw new Error(r.error);
seen[k] = r.canvas.toDataURL('image/png');
} return '<div><img alt="" src="' + seen[k] + '"></div>'; });
return [2, { n: L.length, skipped: all.length - L.length, size: S, html: '<!DOCTYPE html><html><head><meta charset="utf-8"><title>لصقات ' + S.w + '×' + S.h + '</title><style>@page{size:' + S.w + 'mm ' + S.h + 'mm;margin:0}html,body{margin:0;padding:0}div{width:' + S.w + 'mm;height:' + (S.h - 0.3) + 'mm;overflow:hidden;break-inside:avoid}div+div{break-before:page;page-break-before:always}img{display:block;width:100%;height:100%;image-rendering:pixelated}</style></head><body>' + pages.join('') + '</body></html>' }];
}
});
});
}
function roll(items, o) {
return __awaiter(this, void 0, void 0, function () {
var r, f, d;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, rollHtml(items, o)];
case 1:
r = _a.sent(), f = document.createElement('iframe');
f.setAttribute('aria-hidden', 'true');
f.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0;visibility:hidden';
document.body.appendChild(f);
d = f.contentDocument;
d.open();
d.write(r.html);
d.close();
return [4, Promise.all([].map.call(d.images, function (im) { return im.decode ? im.decode().catch(function () { }) : null; }))];
case 2:
_a.sent();
return [4, new Promise(function (ok) { var go = function () { try {
f.contentWindow.focus();
f.contentWindow.print();
}
catch (_) { } setTimeout(function () { return f.remove(); }, 60000); ok(); }; if (global.GMTPrintWhenReady)
global.GMTPrintWhenReady(f.contentWindow, go, { thumbs: false });
else
go(); })];
case 3:
_a.sent();
try {
if (global.GMTPrint && GMTPrint.log)
GMTPrint.log({ op: 'print-labels', kind: 'barcode', printer: 'نافذة طباعة الجهاز', media: r.size.w + '×' + r.size.h, count: r.n, link: 'نافذة الطباعة', ok: true });
}
catch (_) { }
return [2, r];
}
});
});
}
global.GMTLabels = { roll: roll, rollHtml: rollHtml, rollSize: rollSize, ROLLS: ROLLS, openSheet: openSheet, print: print, small: small, sheetHtml: sheetHtml, expand: expand, LAYOUTS: LAYOUTS };
})(typeof window !== 'undefined' ? window : globalThis);
