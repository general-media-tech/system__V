(function (global) {
'use strict';
if (global.GMTShare)
return;
var SELF = '', SELF_Q = '';
try {
var _cs = document.currentScript;
if (_cs && _cs.src) {
SELF = _cs.src.replace(/[?#].*$/, '').replace(/[^\/]*$/, '');
SELF_Q = (_cs.src.match(/\?[^#]*/) || [''])[0];
}
}
catch (e) { }
var STALE_MS = 4000;
var _busy = false;
function say(msg, kind) {
try {
if (typeof global.showToast === 'function') {
global.showToast(msg, kind === 'err' ? 'err' : 'ok');
return;
}
if (typeof global.toast === 'function') {
global.toast(msg, kind === 'err' ? 'err' : 'ok');
return;
}
}
catch (e) { }
console.log('[GMT] ' + msg);
}
function canShareFiles(file) {
try {
if (!global.navigator || !navigator.share || !navigator.canShare)
return false;
var f = file || new File([new Blob(['x'], { type: 'text/plain' })], 'p.txt', { type: 'text/plain' });
return !!navigator.canShare({ files: [f] });
}
catch (e) {
return false;
}
}
function wrap(html, title) {
if (/<html[\s>]/i.test(html))
return html;
return '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8">' +
'<meta name="viewport" content="width=device-width,initial-scale=1">' +
'<title>' + String(title || 'مستند').replace(/[<>&]/g, '') + '</title>' +
'<style>body{font-family:Cairo,Tajawal,system-ui,sans-serif;margin:0;padding:14px;' +
'background:#fff;color:#111;direction:rtl}' +
'@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}' +
'@page{margin:8mm}</style></head><body>' + html + '</body></html>';
}
function printSheet(html, title) {
return new Promise(function (resolve) {
var fr = document.createElement('iframe');
fr.style.cssText = 'position:fixed;left:-99999px;top:0;width:794px;height:1123px;border:0;visibility:hidden;';
document.body.appendChild(fr);
var done = false;
var finish = function () {
if (done)
return;
done = true;
setTimeout(function () { try {
fr.remove();
}
catch (e) { } }, 1200);
resolve(true);
};
fr.onload = function () {
try {
var w = fr.contentWindow;
var go = function () { try {
w.focus();
w.print();
}
catch (e) { } finish(); };
if (typeof global.GMTPrintWhenReady === 'function')
global.GMTPrintWhenReady(w, go, { timeout: 7000 });
else
setTimeout(go, 260);
}
catch (e) {
finish();
}
};
setTimeout(finish, 9000);
fr.srcdoc = wrap(html, title);
});
}
var _renderP = null;
function ensureRender() {
if (global.GMTRender)
return Promise.resolve(global.GMTRender);
if (_renderP)
return _renderP;
_renderP = new Promise(function (res, rej) {
var s = document.createElement('script');
var tag = document.querySelector("script[src*=\"old/gmt-render.js\"]");
s.src = tag ? tag.src : ((SELF || '') + "old/gmt-render.js" + SELF_Q);
s.onload = function () { global.GMTRender ? res(global.GMTRender) : rej(new Error('GMTRender')); };
s.onerror = function () { _renderP = null; rej(new Error('تعذّر تحميل مُصيِّر الصور')); };
document.head.appendChild(s);
});
return _renderP;
}
var RENDER_MSG = 'تعذّر تجهيز الملفّ على هذا الجهاز. حدّث الصفحة وأعد المحاولة.';
function safeName(n) { return String(n || 'مستند').replace(/[\\/:*?"<>|]/g, '-'); }
function buildPdf(html, name, opt) {
return __awaiter(this, void 0, void 0, function () {
var R;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
opt = opt || {};
return [4, ensureRender()];
case 1:
R = _a.sent();
return [2, R.toPdf(wrap(html, name), { title: safeName(name), width: opt.width || 794, scale: opt.scale || 2.5, fit: opt.fit || 'auto' })];
}
});
});
}
function buildImage(html, opt) {
return __awaiter(this, void 0, void 0, function () {
var R;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
opt = opt || {};
return [4, ensureRender()];
case 1:
R = _a.sent();
return [2, R.toBlob(wrap(html, 'صورة'), { width: opt.width || 660, scale: opt.scale || (1200 / 660), type: opt.type || 'image/jpeg', quality: opt.quality == null ? 0.92 : opt.quality })];
}
});
});
}
function download(blob, fileName) {
var a = document.createElement('a');
a.href = URL.createObjectURL(blob);
a.download = fileName;
a.style.display = 'none';
document.body.appendChild(a);
a.click();
a.remove();
setTimeout(function () { try {
URL.revokeObjectURL(a.href);
}
catch (e) { } }, 15000);
}
function toPng(blob) {
return __awaiter(this, void 0, void 0, function () {
var bmp, cv;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (blob.type === 'image/png')
return [2, blob];
return [4, createImageBitmap(blob)];
case 1:
bmp = _a.sent();
cv = document.createElement('canvas');
cv.width = bmp.width;
cv.height = bmp.height;
cv.getContext('2d').drawImage(bmp, 0, 0);
return [2, new Promise(function (res, rej) { cv.toBlob(function (b) { b ? res(b) : rej(new Error('png')); }, 'image/png'); })];
}
});
});
}
function copyImage(blob) {
return __awaiter(this, void 0, void 0, function () {
var png, e_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 3, , 4]);
if (!(navigator.clipboard && navigator.clipboard.write && global.ClipboardItem))
return [2, false];
return [4, toPng(blob)];
case 1:
png = _a.sent();
return [4, navigator.clipboard.write([new global.ClipboardItem({ 'image/png': png })])];
case 2:
_a.sent();
return [2, true];
case 3:
e_1 = _a.sent();
return [2, false];
case 4: return [2];
}
});
});
}
function kindOf(fileName, isImg) { return isImg ? 'صورة' : /\.pdf$/i.test(fileName) ? 'PDF' : /\.vcf$/i.test(fileName) ? 'ملفّ جهات اتصال' : 'ملفّ'; }
function saveDirect(blob, fileName, isImg) {
return __awaiter(this, void 0, void 0, function () {
var copied;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
download(blob, fileName);
if (!isImg) return [3, 2];
return [4, copyImage(blob)];
case 1:
copied = _a.sent();
say(copied ? '✅ نُزِّلت الصورة ونُسخت — الصقها (Ctrl+V) في المحادثة'
: '⬇️ نُزِّلت الصورة على جهازك — أرفقها من التنزيلات');
return [3, 3];
case 2:
say('⬇️ نُزِّل ' + kindOf(fileName, false) + ' على جهازك — أرفقه من التنزيلات');
_a.label = 3;
case 3: return [2, 'downloaded'];
}
});
});
}
function chooseReady(blob, file, fileName, isImg, o) {
return __awaiter(this, void 0, void 0, function () {
var choices, k, e_2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!global.GMTAsk || !global.GMTAsk.choose)
return [2, saveDirect(blob, fileName, isImg)];
_a.label = 1;
case 1:
choices = [{ k: 'share', t: '📤 شارك', pri: 1 }, { k: 'save', t: '⬇️ نزّل' }];
if (isImg)
choices.push({ k: 'copy', t: '📋 انسخ الصورة' });
return [4, global.GMTAsk.choose('الملفّ جاهز (' + kindOf(fileName, isImg) + '). اختر ما تريد فعله به:', { title: 'جاهز للمشاركة', icon: 'info', choices: choices, cancelText: 'إغلاق' })];
case 2:
k = _a.sent();
if (!k)
return [2, 'cancelled'];
if (k === 'save') {
download(blob, fileName);
say('⬇️ نُزِّل الملفّ على جهازك');
return [2, 'downloaded'];
}
if (!(k === 'copy')) return [3, 4];
return [4, copyImage(blob)];
case 3:
if (_a.sent()) {
say('✅ نُسخت الصورة — الصقها في المحادثة');
return [2, 'copied'];
}
say('تعذّر نسخ الصورة على هذا الجهاز — استعمل «نزّل»', 'err');
return [3, 7];
case 4:
_a.trys.push([4, 6, , 7]);
return [4, navigator.share({ files: [file], title: o.title, text: o.text })];
case 5:
_a.sent();
return [2, 'shared'];
case 6:
e_2 = _a.sent();
if (e_2 && e_2.name === 'AbortError')
return [2, 'cancelled'];
say('تعذّرت المشاركة المباشرة — استعمل «نزّل»', 'err');
return [3, 7];
case 7: return [3, 1];
case 8: return [2];
}
});
});
}
function deliver(blob, fileName, o) {
return __awaiter(this, void 0, void 0, function () {
var t0, isImg, file, stale, e_3;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
o = o || {};
t0 = o.t0 || Date.now();
isImg = /^image\//.test(blob.type || '');
try {
file = new File([blob], fileName, { type: blob.type || (isImg ? 'image/jpeg' : 'application/pdf') });
}
catch (e) {
return [2, saveDirect(blob, fileName, isImg)];
}
if (!canShareFiles(file))
return [2, saveDirect(blob, fileName, isImg)];
stale = (Date.now() - t0 > STALE_MS) || (navigator.userActivation && navigator.userActivation.isActive === false);
if (!!stale) return [3, 4];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, navigator.share({ files: [file], title: o.title, text: o.text })];
case 2:
_a.sent();
return [2, 'shared'];
case 3:
e_3 = _a.sent();
if (e_3 && e_3.name === 'AbortError')
return [2, 'cancelled'];
if (!(e_3 && e_3.name === 'NotAllowedError')) {
console.warn('[GMT] share فشلت:', e_3 && e_3.name, e_3 && e_3.message);
say('تعذّرت المشاركة المباشرة — نزّلنا الملفّ لك', 'err');
return [2, saveDirect(blob, fileName, isImg)];
}
return [3, 4];
case 4: return [2, chooseReady(blob, file, fileName, isImg, o)];
}
});
});
}
function lock() { if (_busy) {
say('⏳ هناك مشاركة قيد التنفيذ — انتظر قليلاً', 'err');
return false;
} _busy = true; return true; }
function sheet(html, name, opt) {
return __awaiter(this, void 0, void 0, function () {
var t0, title, blob, e_4;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
opt = opt || {};
t0 = opt.t0 || Date.now();
title = safeName(name);
if (!lock())
return [2, 'failed'];
_a.label = 1;
case 1:
_a.trys.push([1, 4, 5, 6]);
return [4, buildPdf(html, title, opt)];
case 2:
blob = _a.sent();
return [4, deliver(blob, title + '.pdf', { title: title, text: opt.text, t0: t0 })];
case 3: return [2, _a.sent()];
case 4:
e_4 = _a.sent();
console.warn('[GMT] تعذّر بناء PDF:', e_4 && e_4.message, e_4 && e_4.causes);
say((e_4 && e_4.code === 'RENDER_FAILED') ? e_4.message : RENDER_MSG, 'err');
return [2, 'failed'];
case 5:
_busy = false;
return [7];
case 6: return [2];
}
});
});
}
function image(html, name, opt) {
return __awaiter(this, void 0, void 0, function () {
var t0, base, blob, ext, e_5;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
opt = opt || {};
t0 = opt.t0 || Date.now();
base = safeName(name).replace(/\.(png|jpe?g)$/i, '');
if (!lock())
return [2, 'failed'];
_a.label = 1;
case 1:
_a.trys.push([1, 4, 5, 6]);
return [4, buildImage(html, opt)];
case 2:
blob = _a.sent();
ext = blob.type === 'image/png' ? '.png' : '.jpg';
return [4, deliver(blob, base + ext, { title: base, text: opt.text, t0: t0 })];
case 3: return [2, _a.sent()];
case 4:
e_5 = _a.sent();
console.warn('[GMT] تعذّر بناء الصورة:', e_5 && e_5.message, e_5 && e_5.causes);
say((e_5 && e_5.code === 'RENDER_FAILED') ? e_5.message : RENDER_MSG, 'err');
return [2, 'failed'];
case 5:
_busy = false;
return [7];
case 6: return [2];
}
});
});
}
function element(el, name, opt) {
return __awaiter(this, void 0, void 0, function () {
var styles, html;
return __generator(this, function (_a) {
if (!el) {
say('لا يوجد ما يُشارَك', 'err');
return [2, 'failed'];
}
styles = '';
try {
styles = Array.prototype.map.call(document.querySelectorAll('style'), function (s) { return s.textContent; }).join('\n');
}
catch (e) { }
html = (styles ? '<style>' + styles + '</style>' : '') + el.outerHTML;
return [2, sheet(html, name, opt)];
});
});
}
function button(opts) {
opts = opts || {};
var b = document.createElement('button');
b.type = 'button';
b.className = opts.className || '';
b.textContent = opts.label || '📤 مشاركة PDF';
b.title = 'يبني PDF ويُسلّمه لواتساب أو أي تطبيقٍ مباشرةً';
if (!opts.className) {
b.style.cssText = 'display:inline-flex;align-items:center;gap:6px;padding:9px 14px;border:0;' +
'border-radius:10px;background:#0f172a;color:#fff;font-weight:800;font-size:13px;' +
'font-family:inherit;cursor:pointer;';
}
b.onclick = function () {
return __awaiter(this, void 0, void 0, function () {
var old, t0, html, _a;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
old = b.textContent, t0 = Date.now();
b.disabled = true;
b.textContent = '⏳ جارٍ التجهيز…';
_b.label = 1;
case 1:
_b.trys.push([1, , 6, 7]);
if (!(typeof opts.get === 'function')) return [3, 3];
return [4, opts.get()];
case 2:
_a = _b.sent();
return [3, 4];
case 3:
_a = '';
_b.label = 4;
case 4:
html = _a;
if (!html) {
say('لا يوجد ما يُشارَك', 'err');
return [2];
}
return [4, sheet(html, (typeof opts.name === 'function') ? opts.name() : (opts.name || 'مستند'), { t0: t0, width: opts.width })];
case 5:
_b.sent();
return [3, 7];
case 6:
b.disabled = false;
b.textContent = old;
return [7];
case 7: return [2];
}
});
});
};
return b;
}
global.GMTShare = {
sheet: sheet,
image: image,
element: element,
button: button,
deliver: deliver,
download: download,
copyImage: copyImage,
print: printSheet,
canShareFiles: canShareFiles,
_wrap: wrap,
_buildPdf: buildPdf,
_buildImage: buildImage,
_buildImage: buildImage
};
})(window);
