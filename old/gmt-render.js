(function (g) {
'use strict';
if (g.GMTRender)
return;
var SELF = '';
try {
var cs = document.currentScript;
if (cs && cs.src)
SELF = cs.src.replace(/[?#].*$/, '').replace(/[^\/]*$/, '');
}
catch (e) { }
function abs(rel) { try {
return new URL(rel, SELF || document.baseURI).href;
}
catch (e) {
return rel;
} }
var MSG_FAIL = 'تعذّر تجهيز الصورة على هذا الجهاز. حدّث الصفحة وأعد المحاولة، وإن تكرّر الأمر استعمل زرّ «طباعة».';
var BLANK_PX = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
var MAX_PIXELS = 16000000;
var FONT_FILES = [
{ file: 'lib/fonts/Cairo-var-arabic.woff2',
range: 'U+0600-06FF,U+0750-077F,U+0870-08FF,U+200C-200F,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FEFF' },
{ file: 'lib/fonts/Cairo-var-latin.woff2',
range: 'U+0020-007E,U+00A0-00FF,U+0102,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2013-2014,U+2018-201A,U+201C-201E,U+2022,U+2026,U+2039-203A,U+2044,U+20AC,U+2122,U+2212,U+2215' }
];
var _fontP = null, _fontAt = 0;
var lastFontOk = false;
function blobToDataURL(b) {
return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; r.readAsDataURL(b); });
}
function timeout(ms, msg) { return new Promise(function (_, rej) { setTimeout(function () { rej(new Error(msg || 'timeout')); }, ms); }); }
function fontCss() {
if (_fontP && (lastFontOk || Date.now() - _fontAt < 20000))
return _fontP;
_fontAt = Date.now();
_fontP = Promise.all(FONT_FILES.map(function (f) {
return fetch(abs(f.file), { cache: 'force-cache' }).then(function (r) {
if (!r.ok)
throw new Error('font ' + r.status);
return r.blob();
}).then(function (b) { return blobToDataURL(new Blob([b], { type: 'font/woff2' })); })
.then(function (u) { return { u: u, range: f.range }; });
})).then(function (fs) {
lastFontOk = true;
return fs.map(function (f) {
return "@font-face{font-family:'Cairo';font-style:normal;font-weight:200 1000;font-display:block;" +
"src:url(" + f.u + ") format('woff2');unicode-range:" + f.range + "}";
}).join('\n');
}).catch(function (e) {
lastFontOk = false;
try {
console.warn('[GMTRender] تعذّر تحميل خطّ Cairo المستضاف — سيُستعمل خطّ النظام:', e && e.message);
}
catch (_) { }
return '';
});
return _fontP;
}
function warm() {
var go = function () { try {
fontCss();
}
catch (_) { } };
if (g.requestIdleCallback)
g.requestIdleCallback(go, { timeout: 6000 });
else
setTimeout(go, 2500);
}
function stripImports(css) { return css.replace(/@import\s+(?:url\((?:"[^"]*"|'[^']*'|[^)]*)\)|"[^"]*"|'[^']*')[^;]*;/gi, ''); }
function prepHtml(html, css) {
html = String(html == null ? '' : html);
if (!/<html[\s>]/i.test(html)) {
html = '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"></head><body style="margin:0;background:#fff">' + html + '</body></html>';
}
else if (!/^\s*<!doctype/i.test(html)) {
html = '<!DOCTYPE html>' + html;
}
html = stripImports(html);
var tag = '<script>try{window.print=function(){};window.open=function(){return null};}catch(e){}<\/script>' +
'<style id="gmt-render-fonts">' + (css || '') + '</style>';
if (/<head[^>]*>/i.test(html))
html = html.replace(/<head[^>]*>/i, function (m) { return m + tag; });
else
html = html.replace(/<html[^>]*>/i, function (m) { return m + '<head>' + tag + '</head>'; });
return html;
}
function makeFrame(W, sandbox) {
var fr = document.createElement('iframe');
fr.setAttribute('sandbox', sandbox || 'allow-same-origin allow-scripts');
fr.setAttribute('aria-hidden', 'true');
fr.tabIndex = -1;
fr.style.cssText = 'position:fixed;left:-99999px;top:0;width:' + W + 'px;height:600px;border:0;visibility:hidden;pointer-events:none;';
document.body.appendChild(fr);
return fr;
}
function loadFrame(fr, html, ms) {
return new Promise(function (res, rej) {
var t = setTimeout(function () { rej(new Error('انتهت مهلة فتح الورقة')); }, ms || 15000);
fr.onload = function () { clearTimeout(t); res(fr.contentDocument); };
fr.onerror = function () { clearTimeout(t); rej(new Error('تعذّر فتح الورقة')); };
fr.srcdoc = html;
});
}
function waitFonts(doc, hadFont) {
if (!doc.fonts)
return Promise.resolve();
var jobs = [];
if (hadFont) {
[400, 600, 700, 800, 900].forEach(function (w) {
jobs.push(doc.fonts.load(w + ' 16px Cairo', 'ا').catch(function () { }));
jobs.push(doc.fonts.load(w + ' 16px Cairo', 'A').catch(function () { }));
});
}
return Promise.race([Promise.all(jobs).then(function () { return doc.fonts.ready; }), new Promise(function (r) { setTimeout(r, 4000); })]).catch(function () { });
}
function settle(doc) {
return __awaiter(this, void 0, void 0, function () {
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
try {
doc.defaultView.dispatchEvent(new Event('beforeprint'));
}
catch (_) { }
return [4, new Promise(function (r) { setTimeout(r, 40); })];
case 1:
_a.sent();
try {
doc.defaultView.dispatchEvent(new Event('beforeprint'));
}
catch (_) { }
return [4, new Promise(function (r) { setTimeout(r, 20); })];
case 2:
_a.sent();
return [2];
}
});
});
}
function measureH(doc) {
var d = doc.documentElement;
return Math.ceil(Math.max(d.getBoundingClientRect().height, d.scrollHeight, 40));
}
function unzoom(doc, opt) {
if (opt && opt.keepFit)
return;
try {
doc.body.style.zoom = '';
if (!doc.getElementById('gmt-render-nozoom')) {
var st = doc.createElement('style');
st.id = 'gmt-render-nozoom';
st.textContent = 'body{zoom:1!important}';
doc.head.appendChild(st);
}
}
catch (_) { }
}
function fetchDataURL(u, ms) {
var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
var t = ctl ? setTimeout(function () { ctl.abort(); }, ms || 9000) : null;
return fetch(u, { mode: 'cors', signal: ctl ? ctl.signal : undefined })
.then(function (r) { if (!r.ok)
throw new Error('http ' + r.status); return r.blob(); })
.then(blobToDataURL)
.then(function (d) { if (t)
clearTimeout(t); return d; }, function (e) { if (t)
clearTimeout(t); throw e; });
}
function inlineCssUrls(css, base, warns) {
return __awaiter(this, void 0, void 0, function () {
var re, m, jobs, seen, raw;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
re = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)/g, jobs = [], seen = {};
while ((m = re.exec(css))) {
raw = (m[1] != null ? m[1] : (m[2] != null ? m[2] : m[3])) || '';
if (!raw || /^(data:|#)/i.test(raw) || seen[raw])
continue;
seen[raw] = 1;
(function (r) {
var full;
try {
full = new URL(r, base).href;
}
catch (e) {
full = r;
}
jobs.push(fetchDataURL(full).then(function (d) { seen[r] = d; }, function () { seen[r] = BLANK_PX; warns.push('css url: ' + r.slice(0, 80)); }));
})(raw);
}
if (!jobs.length)
return [2, css];
return [4, Promise.all(jobs)];
case 1:
_a.sent();
return [2, css.replace(re, function (all, a, b, c) {
var raw = (a != null ? a : (b != null ? b : c)) || '';
return seen[raw] && typeof seen[raw] === 'string' && !/^(data:|#)/i.test(raw) ? 'url("' + seen[raw] + '")' : all;
})];
}
});
});
}
function inlineResources(doc, warns) {
return __awaiter(this, void 0, void 0, function () {
var base, jobs;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
base = doc.baseURI || document.baseURI;
jobs = [];
Array.prototype.forEach.call(doc.querySelectorAll('img'), function (im) {
var src = im.getAttribute('src') || '';
im.removeAttribute('srcset');
im.removeAttribute('loading');
if (!src || /^data:/i.test(src))
return;
jobs.push((function () {
return __awaiter(this, void 0, void 0, function () {
var full, _a, _b, _c, e_1;
return __generator(this, function (_d) {
switch (_d.label) {
case 0:
_d.trys.push([0, 2, , 3]);
full = new URL(src, base).href;
_b = (_a = im).setAttribute;
_c = ['src'];
return [4, fetchDataURL(full)];
case 1:
_b.apply(_a, _c.concat([_d.sent()]));
return [3, 3];
case 2:
e_1 = _d.sent();
im.setAttribute('src', BLANK_PX);
warns.push('img: ' + src.slice(0, 80));
return [3, 3];
case 3: return [2];
}
});
});
})());
});
Array.prototype.forEach.call(doc.querySelectorAll('image,use'), function (el) {
var h = el.getAttribute('href') || el.getAttribute('xlink:href') || '';
if (!h || /^(data:|#)/i.test(h))
return;
jobs.push(fetchDataURL(new URL(h, base).href).then(function (d) { el.setAttribute('href', d); }, function () { el.removeAttribute('href'); warns.push('svg-image: ' + h.slice(0, 80)); }));
});
Array.prototype.forEach.call(doc.querySelectorAll('style'), function (st) {
if (st.id === 'gmt-render-fonts')
return;
if (!/url\(/i.test(st.textContent))
return;
jobs.push(inlineCssUrls(st.textContent, base, warns).then(function (c) { st.textContent = c; }));
});
Array.prototype.forEach.call(doc.querySelectorAll('[style*="url("]'), function (el) {
jobs.push(inlineCssUrls(el.getAttribute('style'), base, warns).then(function (c) { el.setAttribute('style', c); }));
});
return [4, Promise.all(jobs)];
case 1:
_a.sent();
return [2];
}
});
});
}
function syncControls(doc) {
Array.prototype.forEach.call(doc.querySelectorAll('input,textarea,select'), function (el) {
try {
if (el.tagName === 'TEXTAREA')
el.textContent = el.value;
else if (el.tagName === 'SELECT')
Array.prototype.forEach.call(el.options, function (o) { if (o.selected)
o.setAttribute('selected', '');
else
o.removeAttribute('selected'); });
else if (el.type === 'checkbox' || el.type === 'radio') {
if (el.checked)
el.setAttribute('checked', '');
else
el.removeAttribute('checked');
}
else
el.setAttribute('value', el.value);
}
catch (_) { }
});
}
function isTainted(cv) { try {
cv.getContext('2d').getImageData(0, 0, 1, 1);
return false;
}
catch (e) {
return true;
} }
function inkRatio(cv, bg) {
var w = 240, h = Math.max(8, Math.round(240 * cv.height / cv.width));
var s = document.createElement('canvas');
s.width = w;
s.height = h;
var c = s.getContext('2d');
c.fillStyle = bg;
c.fillRect(0, 0, w, h);
c.drawImage(cv, 0, 0, w, h);
var d = c.getImageData(0, 0, w, h).data, n = 0, p = c.getImageData(0, 0, 1, 1).data;
for (var i = 0; i < d.length; i += 4) {
if (Math.abs(d[i] - p[0]) + Math.abs(d[i + 1] - p[1]) + Math.abs(d[i + 2] - p[2]) > 36)
n++;
}
return n / (w * h);
}
function verifyCanvas(cv, bg, opt) {
if (!cv || !cv.width || !cv.height)
throw new Error('كانفس فارغ');
if (isTainted(cv))
throw new Error('tainted');
if (!(opt && opt.allowBlank) && inkRatio(cv, bg) < 0.004)
throw new Error('blank');
return cv;
}
function fitScale(W, H, scale) {
var s = Math.max(0.5, scale || 2);
var cap = Math.sqrt(MAX_PIXELS / Math.max(1, W * H));
return Math.min(s, cap);
}
function viaForeignObject(html, opt) {
return __awaiter(this, void 0, void 0, function () {
var W, bg, warns, css, fr, doc, H, xml, svg, img, loaded, _1, sc, cv, ctx;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
W = opt.width || 660, bg = opt.bg || '#ffffff', warns = [];
return [4, fontCss()];
case 1:
css = _a.sent();
fr = makeFrame(W);
_a.label = 2;
case 2:
_a.trys.push([2, , 13, 14]);
return [4, loadFrame(fr, prepHtml(html, css))];
case 3:
doc = _a.sent();
return [4, waitFonts(doc, !!css)];
case 4:
_a.sent();
return [4, settle(doc)];
case 5:
_a.sent();
return [4, inlineResources(doc, warns)];
case 6:
_a.sent();
syncControls(doc);
Array.prototype.forEach.call(doc.querySelectorAll('script,noscript,link,iframe,object,embed,video,audio,canvas'), function (n) { n.remove(); });
unzoom(doc, opt);
H = measureH(doc);
xml = new XMLSerializer().serializeToString(doc.documentElement)
.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '');
svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' +
'<foreignObject x="0" y="0" width="' + W + '" height="' + H + '">' + xml + '</foreignObject></svg>';
img = new Image();
img.decoding = 'sync';
loaded = new Promise(function (res, rej) { img.onload = res; img.onerror = function () { rej(new Error('svg image failed')); }; });
img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
return [4, Promise.race([loaded, timeout(20000, 'svg image timeout')])];
case 7:
_a.sent();
_a.label = 8;
case 8:
_a.trys.push([8, 11, , 12]);
if (!img.decode) return [3, 10];
return [4, img.decode()];
case 9:
_a.sent();
_a.label = 10;
case 10: return [3, 12];
case 11:
_1 = _a.sent();
return [3, 12];
case 12:
sc = fitScale(W, H, opt.scale);
cv = document.createElement('canvas');
cv.width = Math.round(W * sc);
cv.height = Math.round(H * sc);
ctx = cv.getContext('2d');
ctx.fillStyle = bg;
ctx.fillRect(0, 0, cv.width, cv.height);
ctx.drawImage(img, 0, 0, cv.width, cv.height);
verifyCanvas(cv, bg, opt);
cv._gmt = { engine: 'foreignObject', font: !!css, warns: warns, cssW: W, cssH: H };
return [2, cv];
case 13:
setTimeout(function () { try {
fr.remove();
}
catch (_) { } }, 60);
return [7];
case 14: return [2];
}
});
});
}
function ensureH2c() {
if (g.html2canvas)
return Promise.resolve();
if (g.GMTLazyLib && g.GMTLazyLib.need)
return g.GMTLazyLib.need('html2canvas');
return new Promise(function (res, rej) {
var s = document.createElement('script');
s.src = abs('lib/html2canvas.min.js');
s.onload = function () { res(); };
s.onerror = function () { rej(new Error('html2canvas')); };
document.head.appendChild(s);
});
}
function viaHtml2canvas(html, opt) {
return __awaiter(this, void 0, void 0, function () {
var W, bg, warns, css, fr, doc, ls, H, sc, cv;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
W = opt.width || 660, bg = opt.bg || '#ffffff', warns = [];
return [4, ensureH2c()];
case 1:
_a.sent();
if (!g.html2canvas)
throw new Error('html2canvas غير متاح');
return [4, fontCss()];
case 2:
css = _a.sent();
fr = makeFrame(W);
_a.label = 3;
case 3:
_a.trys.push([3, , 9, 10]);
return [4, loadFrame(fr, prepHtml(html, css))];
case 4:
doc = _a.sent();
try {
ls = doc.createElement('style');
ls.textContent = '*{letter-spacing:0!important;word-spacing:0!important}';
doc.head.appendChild(ls);
}
catch (_) { }
return [4, waitFonts(doc, !!css)];
case 5:
_a.sent();
return [4, settle(doc)];
case 6:
_a.sent();
unzoom(doc, opt);
H = measureH(doc);
fr.style.height = H + 'px';
return [4, new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); })];
case 7:
_a.sent();
sc = fitScale(W, H, opt.scale);
return [4, g.html2canvas(doc.body, { scale: sc, backgroundColor: bg, useCORS: true, logging: false, windowWidth: W, width: W, height: H, windowHeight: H })];
case 8:
cv = _a.sent();
verifyCanvas(cv, bg, opt);
cv._gmt = { engine: 'html2canvas', font: !!css, warns: warns, cssW: W, cssH: H };
return [2, cv];
case 9:
setTimeout(function () { try {
fr.remove();
}
catch (_) { } }, 60);
return [7];
case 10: return [2];
}
});
});
}
var api = { engine: '', lastErrors: [], message: MSG_FAIL };
function toCanvas(html, opt) {
return __awaiter(this, void 0, void 0, function () {
var errs, cv, e_2, e_3, err;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
opt = opt || {};
errs = [];
if (!(opt.engine !== 'html2canvas')) return [3, 4];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, viaForeignObject(html, opt)];
case 2:
cv = _a.sent();
api.engine = 'foreignObject';
api.lastErrors = [];
return [2, cv];
case 3:
e_2 = _a.sent();
errs.push('foreignObject: ' + (e_2 && e_2.message));
try {
console.warn('[GMTRender] foreignObject فشل — سقوط إلى html2canvas:', e_2 && e_2.message);
}
catch (_) { }
return [3, 4];
case 4:
if (!(opt.engine !== 'foreignObject')) return [3, 8];
_a.label = 5;
case 5:
_a.trys.push([5, 7, , 8]);
return [4, viaHtml2canvas(html, opt)];
case 6:
cv = _a.sent();
api.engine = 'html2canvas';
api.lastErrors = errs;
return [2, cv];
case 7:
e_3 = _a.sent();
errs.push('html2canvas: ' + (e_3 && e_3.message));
return [3, 8];
case 8:
api.lastErrors = errs;
err = new Error(MSG_FAIL);
err.code = 'RENDER_FAILED';
err.causes = errs;
throw err;
}
});
});
}
function canvasToBlob(cv, type, quality) {
return new Promise(function (res, rej) {
try {
cv.toBlob(function (b) { b ? res(b) : rej(new Error('blob فارغ')); }, type || 'image/jpeg', quality == null ? 0.92 : quality);
}
catch (e) {
rej(e);
}
});
}
function toBlob(html, opt) {
return __awaiter(this, void 0, void 0, function () {
var cv, b, err;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
opt = opt || {};
return [4, toCanvas(html, opt)];
case 1:
cv = _a.sent();
return [4, canvasToBlob(cv, opt.type || 'image/jpeg', opt.quality)];
case 2:
b = _a.sent();
if (!b || !b.size) {
err = new Error(MSG_FAIL);
err.code = 'RENDER_FAILED';
throw err;
}
return [2, b];
}
});
});
}
var enc = new TextEncoder();
function deflate(u8) {
return __awaiter(this, void 0, void 0, function () {
var cs, w, _a, e_4;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (typeof CompressionStream === 'undefined')
return [2, null];
_b.label = 1;
case 1:
_b.trys.push([1, 3, , 4]);
cs = new CompressionStream('deflate');
w = cs.writable.getWriter();
w.write(u8);
w.close();
_a = Uint8Array.bind;
return [4, new Response(cs.readable).arrayBuffer()];
case 2: return [2, new (_a.apply(Uint8Array, [void 0, _b.sent()]))()];
case 3:
e_4 = _b.sent();
return [2, null];
case 4: return [2];
}
});
});
}
function hexUtf16(s) {
var out = 'FEFF';
for (var i = 0; i < s.length; i++)
out += s.charCodeAt(i).toString(16).padStart(4, '0').toUpperCase();
return out;
}
function rowInkFree(d, W, y) {
var o = y * W * 4;
for (var x = 0; x < W; x++) {
var i = o + x * 4;
if (d[i] + d[i + 1] + d[i + 2] < 560)
return false;
}
return true;
}
function findBreak(d, W, y0, yIdeal, sliceH) {
var lo = Math.max(y0 + Math.floor(sliceH * 0.5), yIdeal - Math.floor(sliceH * 0.15));
var best = -1, bestLen = 5, runEnd = -1;
for (var y = yIdeal - 1; y >= lo; y--) {
if (rowInkFree(d, W, y)) {
if (runEnd < 0)
runEnd = y;
var len = runEnd - y + 1;
var atTop = (y === lo) || !rowInkFree(d, W, y - 1);
if (atTop && len > bestLen) {
bestLen = len;
best = y + Math.floor(len / 2);
}
}
else
runEnd = -1;
}
return best;
}
function pdfFromCanvas(cv, o) {
return __awaiter(this, void 0, void 0, function () {
var PW, PH, M, W, H, cw, ch, k, fit, oneK, full, plan, w1, h1, sliceH, d, y0, y1, br;
return __generator(this, function (_a) {
o = o || {};
PW = 595.28, PH = 841.89, M = o.margin == null ? 14 : o.margin;
W = cv.width, H = cv.height;
cw = PW - 2 * M, ch = PH - 2 * M;
k = cw / W;
fit = o.fit || 'auto';
oneK = Math.min(k, ch / H);
full = null;
try {
full = cv.getContext('2d').getImageData(0, 0, W, H).data;
}
catch (_) {
full = null;
}
if (fit === 'one-page' || (fit === 'auto' && H * k <= ch * 1.0001) || (fit === 'auto' && oneK >= k * 0.88)) {
w1 = W * oneK, h1 = H * oneK;
plan = [{ sy: 0, sh: H, w: w1, h: h1, x: (PW - w1) / 2 }];
}
else {
sliceH = Math.floor(ch / k), d = full;
plan = [];
y0 = 0;
while (y0 < H) {
y1 = Math.min(H, y0 + sliceH);
if (y1 < H && d) {
br = findBreak(d, W, y0, y1, sliceH);
if (br > y0)
y1 = br;
}
plan.push({ sy: y0, sh: y1 - y0, w: cw, h: (y1 - y0) * k, x: M });
y0 = y1;
}
}
plan.forEach(function (pl) { pl.cv = cv; pl.full = full; });
return [2, writePdf(plan, o)];
});
});
}
function writePdf(plan, o) {
return __awaiter(this, void 0, void 0, function () {
var PW, PH, M, pages, parts, pos, offs, push, text, obj, infoNo, kids, p, allLossless, pi, pl, data, filter, parms, cv, full, W, canFlate, buf, prev, bo, r, so, j, first, x, c0, c1, c2, sc, sx, _a, pn, cn, im, y, content, now, xr, x, i;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
o = o || {};
PW = 595.28, PH = 841.89, M = o.margin == null ? 14 : o.margin;
pages = plan.length;
parts = [], pos = 0, offs = [];
push = function (b) { parts.push(b); pos += b.length; };
text = function (s) { return enc.encode(s); };
obj = function (no, body) { offs[no] = pos; push(text(no + ' 0 obj\n' + body + '\nendobj\n')); };
push(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
infoNo = 3 + pages * 3;
kids = [];
for (p = 0; p < pages; p++)
kids.push((3 + p * 3) + ' 0 R');
obj(1, '<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /DisplayDocTitle true >> >>');
obj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + pages + ' >>');
allLossless = true;
pi = 0;
_b.label = 1;
case 1:
if (!(pi < pages)) return [3, 8];
pl = plan[pi], data = null, filter = '/DCTDecode', parms = '', cv = pl.cv, full = pl.full, W = cv.width;
canFlate = typeof CompressionStream !== 'undefined' && o.lossless !== false && !!full;
if (!canFlate) return [3, 3];
buf = new Uint8Array((W * 3 + 1) * pl.sh), prev = new Uint8Array(W * 3), bo = 0;
for (r = 0; r < pl.sh; r++) {
so = (pl.sy + r) * W * 4, j = 0, first = (r === 0);
buf[bo++] = 2;
for (x = 0; x < W; x++, so += 4, j += 3) {
c0 = full[so], c1 = full[so + 1], c2 = full[so + 2];
buf[bo++] = first ? c0 : (c0 - prev[j]) & 255;
buf[bo++] = first ? c1 : (c1 - prev[j + 1]) & 255;
buf[bo++] = first ? c2 : (c2 - prev[j + 2]) & 255;
prev[j] = c0;
prev[j + 1] = c1;
prev[j + 2] = c2;
}
}
return [4, deflate(buf)];
case 2:
data = _b.sent();
if (data) {
filter = '/FlateDecode';
parms = ' /DecodeParms << /Predictor 15 /Colors 3 /BitsPerComponent 8 /Columns ' + W + ' >>';
}
_b.label = 3;
case 3:
if (!!data) return [3, 6];
allLossless = false;
sc = document.createElement('canvas');
sc.width = W;
sc.height = pl.sh;
sx = sc.getContext('2d');
sx.fillStyle = '#fff';
sx.fillRect(0, 0, W, pl.sh);
sx.drawImage(cv, 0, pl.sy, W, pl.sh, 0, 0, W, pl.sh);
_a = Uint8Array.bind;
return [4, canvasToBlob(sc, 'image/jpeg', 0.95)];
case 4: return [4, (_b.sent()).arrayBuffer()];
case 5:
data = new (_a.apply(Uint8Array, [void 0, _b.sent()]))();
filter = '/DCTDecode';
parms = '';
_b.label = 6;
case 6:
pn = 3 + pi * 3, cn = pn + 1, im = pn + 2;
y = pl.y != null ? pl.y : PH - M - pl.h;
obj(pn, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW.toFixed(2) + ' ' + PH.toFixed(2) + '] /Resources << /XObject << /Im0 ' + im + ' 0 R >> >> /Contents ' + cn + ' 0 R >>');
content = 'q\n' + pl.w.toFixed(2) + ' 0 0 ' + pl.h.toFixed(2) + ' ' + pl.x.toFixed(2) + ' ' + y.toFixed(2) + ' cm\n/Im0 Do\nQ\n';
obj(cn, '<< /Length ' + content.length + ' >>\nstream\n' + content + 'endstream');
offs[im] = pos;
push(text(im + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + W + ' /Height ' + pl.sh + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter ' + filter + parms + ' /Length ' + data.length + ' >>\nstream\n'));
push(data);
push(text('\nendstream\nendobj\n'));
_b.label = 7;
case 7:
pi++;
return [3, 1];
case 8:
now = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
obj(infoNo, '<< /Title <' + hexUtf16(String(o.title || 'GMT')) + '> /Creator (GMT) /Producer (GMT) /CreationDate (D:' + now + 'Z) >>');
xr = pos, x = 'xref\n0 ' + (infoNo + 1) + '\n0000000000 65535 f \n';
for (i = 1; i <= infoNo; i++)
x += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
x += 'trailer\n<< /Size ' + (infoNo + 1) + ' /Root 1 0 R /Info ' + infoNo + ' 0 R >>\nstartxref\n' + xr + '\n%%EOF\n';
push(text(x));
return [2, { blob: new Blob(parts, { type: 'application/pdf' }), pages: pages, lossless: allLossless, widthPx: plan[0] ? plan[0].cv.width : 0, heightPx: plan.reduce(function (t, p) { return t + p.sh; }, 0) }];
}
});
});
}
function pdfFromPages(cvs, opt) {
return __awaiter(this, void 0, void 0, function () {
var PW, PH, M, plan, r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
opt = opt || {};
PW = 595.28, PH = 841.89, M = opt.margin == null ? 0 : opt.margin;
plan = (cvs || []).map(function (cv) {
var k = Math.min((PW - 2 * M) / cv.width, (PH - 2 * M) / cv.height), w = cv.width * k, h = cv.height * k, full = null;
try {
full = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
}
catch (_) {
full = null;
}
return { cv: cv, full: full, sy: 0, sh: cv.height, w: w, h: h, x: (PW - w) / 2, y: (PH - h) / 2 };
});
if (!plan.length)
throw new Error('لا صفحات');
return [4, writePdf(plan, Object.assign({}, opt, { margin: M }))];
case 1:
r = _a.sent();
api.lastPdf = { pages: r.pages, lossless: r.lossless, engine: 'pages' };
return [2, r.blob];
}
});
});
}
function toPdf(src, opt) {
return __awaiter(this, void 0, void 0, function () {
var cv, _a, r;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
opt = opt || {};
if (!(typeof src === 'string')) return [3, 2];
return [4, toCanvas(src, { width: opt.width || 660, scale: opt.scale || 2.5, bg: opt.bg, engine: opt.engine })];
case 1:
_a = _b.sent();
return [3, 3];
case 2:
_a = src;
_b.label = 3;
case 3:
cv = _a;
return [4, pdfFromCanvas(cv, opt)];
case 4:
r = _b.sent();
api.lastPdf = { pages: r.pages, lossless: r.lossless, engine: (cv._gmt && cv._gmt.engine) || '' };
return [2, r.blob];
}
});
});
}
api.toCanvas = toCanvas;
api.toBlob = toBlob;
api.toPdf = toPdf;
api.pdfFromCanvas = pdfFromCanvas;
api.pdfFromPages = pdfFromPages;
api.canvasToBlob = canvasToBlob;
api.fontCss = fontCss;
api.warm = warm;
api._prepHtml = prepHtml;
api._inkRatio = inkRatio;
api.lastPdf = null;
g.GMTRender = api;
})(window);
