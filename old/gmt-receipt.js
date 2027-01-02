(function (global) {
'use strict';
if (global.GMTReceipt)
return;
var IN_WORKER = typeof document === 'undefined';
var SELF_URL = (!IN_WORKER && document.currentScript && document.currentScript.src) || '';
var ZX_SRC = 'lib/zxing.min.js?v=20261003';
var zxP = null;
function loadZX() {
if (global.ZXing)
return Promise.resolve(global.ZXing);
if (IN_WORKER) {
try {
importScripts(ZX_SRC);
}
catch (e) {
return Promise.reject(e);
}
return global.ZXing ? Promise.resolve(global.ZXing) : Promise.reject(new Error('ZXing لم تُعرَّف'));
}
if (zxP)
return zxP;
zxP = new Promise(function (ok, bad) {
var s = document.createElement('script');
s.src = ZX_SRC;
s.onload = function () { global.ZXing ? ok(global.ZXing) : bad(new Error('ZXing لم تُعرَّف')); };
s.onerror = function () { zxP = null; bad(new Error('تعذّر تحميل مكتبة القراءة')); };
document.head.appendChild(s);
});
return zxP;
}
function loadImage(file) {
if (IN_WORKER)
return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () { return createImageBitmap(file); })
.then(function (bm) { return { im: bm, url: null }; }, function () { var er = new Error('تعذّر فتح الصورة'); er.code = 'bad-image'; throw er; });
return new Promise(function (ok, bad) {
var url = URL.createObjectURL(file);
var im = new Image();
im.onload = function () { var go = function () { ok({ im: im, url: url }); }; if (im.decode)
im.decode().then(go, go);
else
go(); };
im.onerror = function () { URL.revokeObjectURL(url); var er = new Error('تعذّر فتح الصورة'); er.code = 'bad-image'; bad(er); };
im.src = url;
});
}
function latin(s) {
return String(s == null ? '' : s)
.replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
.replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); });
}
var PARAMS = /^(id|no|num|number|track|tracking|trackingno|trackingnumber|awb|bill|shipment|shipmentid|code|ref|barcode|waybill|sn)$/i;
function phoneLike(n) { return /^(00963|963|0)\d{8,}$/.test(n); }
function extractNumber(text) {
var t = latin(text).trim();
if (!t)
return null;
if (/^(tel|sms|smsto|mailto|whatsapp|geo|wifi|mecard|begin):/i.test(t) || /(^|\/\/)(www\.)?(wa\.me|api\.whatsapp\.com|t\.me)\b/i.test(t))
return null;
var _sat = t.replace(/\s+/g, '').match(/(?:^|[^A-Za-z])SAT(\d{9})(?!\d)/i);
if (_sat)
return { number: 'SAT' + _sat[1], how: 'ملصق سات' };
if (/^\d{4,14}$/.test(t))
return phoneLike(t) ? null : { number: t, how: 'رقم صِرف' };
var u = null;
try {
if (/^https?:\/\//i.test(t))
u = new URL(t);
}
catch (_) { }
if (u) {
var found = null;
u.searchParams.forEach(function (v, k) { if (!found && PARAMS.test(k) && /^\d{4,14}$/.test(latin(v)) && !phoneLike(latin(v)))
found = latin(v); });
if (found)
return { number: found, how: 'من رابط' };
var seg = u.pathname.split('/').filter(Boolean).reverse().map(latin).filter(function (x) { return /^\d{4,14}$/.test(x) && !phoneLike(x); })[0];
if (seg)
return { number: seg, how: 'من رابط' };
}
var m = (t.match(/\d{5,14}/g) || []).filter(function (x) { return !phoneLike(x); });
if (m && m.length) {
m.sort(function (a, b) { return a.length - b.length; });
return { number: m[0], how: 'من نصّ الرمز' };
}
return null;
}
var REGIONS = [
[0, 0, 1, 1],
[0, 0, .62, .5], [.38, 0, .62, .5], [0, .5, .62, .5], [.38, .5, .62, .5],
[0, 0, 1, .4], [0, .6, 1, .4], [0, 0, .5, 1], [.5, 0, .5, 1],
[0, .25, 1, .5]
];
function newCanvas(w, h) {
w = Math.max(1, Math.round(w));
h = Math.max(1, Math.round(h));
if (IN_WORKER)
return new OffscreenCanvas(w, h);
var c = document.createElement('canvas');
c.width = w;
c.height = h;
return c;
}
function lumSrc(ZX, cv) {
if (!IN_WORKER)
return new ZX.HTMLCanvasElementLuminanceSource(cv);
var w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(0, 0, w, h).data, g = new Uint8ClampedArray(w * h);
for (var i = 0, j = 0; j < g.length; i += 4, j++)
g[j] = d[i + 3] === 0 ? 255 : (306 * d[i] + 601 * d[i + 1] + 117 * d[i + 2] + 512) >> 10;
return new ZX.RGBLuminanceSource(g, w, h);
}
function crop(im, r, rot, maxSide) {
var sw = im.naturalWidth || im.width, sh = im.naturalHeight || im.height;
var sx = Math.round(sw * r[0]), sy = Math.round(sh * r[1]);
var cw = Math.max(8, Math.round(sw * r[2])), ch = Math.max(8, Math.round(sh * r[3]));
var long = Math.max(cw, ch);
var k = long < 700 ? Math.min(3, 900 / long) : Math.min(1, maxSide / long);
var w = Math.max(8, Math.round(cw * k)), h = Math.max(8, Math.round(ch * k));
var rad = rot * Math.PI / 180, ca = Math.abs(Math.cos(rad)), sa = Math.abs(Math.sin(rad));
var cv = newCanvas(Math.max(8, Math.round(w * ca + h * sa)), Math.max(8, Math.round(w * sa + h * ca)));
var c = cv.getContext('2d');
c.fillStyle = '#fff';
c.fillRect(0, 0, cv.width, cv.height);
c.translate(cv.width / 2, cv.height / 2);
c.rotate(rad);
c.imageSmoothingEnabled = true;
c.drawImage(im, sx, sy, cw, ch, -w / 2, -h / 2, w, h);
return cv;
}
function enhance(src, mode) {
var cv = newCanvas(src.width, src.height);
var c = cv.getContext('2d');
c.drawImage(src, 0, 0);
var img = c.getImageData(0, 0, cv.width, cv.height), d = img.data, n = cv.width * cv.height, i;
var g = new Uint8ClampedArray(n), hist = new Uint32Array(256);
for (i = 0; i < n; i++) {
var v = (d[i * 4] * 299 + d[i * 4 + 1] * 587 + d[i * 4 + 2] * 114) / 1000 | 0;
g[i] = v;
hist[v]++;
}
var lo = 0, hi = 255, acc = 0;
for (i = 0; i < 256; i++) {
acc += hist[i];
if (acc >= n * 0.02) {
lo = i;
break;
}
}
acc = 0;
for (i = 255; i >= 0; i--) {
acc += hist[i];
if (acc >= n * 0.02) {
hi = i;
break;
}
}
if (hi - lo < 24) {
lo = Math.max(0, lo - 12);
hi = Math.min(255, hi + 12);
}
var span = Math.max(1, hi - lo), t = -1;
if (mode === 'bin') {
var h2 = new Float64Array(256), tot = 0, sum = 0;
for (i = 0; i < n; i++) {
var s2 = Math.max(0, Math.min(255, (g[i] - lo) * 255 / span | 0));
h2[s2]++;
}
for (i = 0; i < 256; i++) {
tot += h2[i];
sum += i * h2[i];
}
var wB = 0, sB = 0, best = -1, thr = 128;
for (i = 0; i < 256; i++) {
wB += h2[i];
if (!wB)
continue;
var wF = tot - wB;
if (!wF)
break;
sB += i * h2[i];
var mB = sB / wB, mF = (sum - sB) / wF, bv = wB * wF * (mB - mF) * (mB - mF);
if (bv > best) {
best = bv;
thr = i;
}
}
t = thr;
}
for (i = 0; i < n; i++) {
var q = Math.max(0, Math.min(255, (g[i] - lo) * 255 / span | 0));
if (t >= 0)
q = q > t ? 255 : 0;
d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = q;
d[i * 4 + 3] = 255;
}
c.putImageData(img, 0, 0);
return cv;
}
function hints(ZX) {
var m = new Map();
m.set(ZX.DecodeHintType.TRY_HARDER, true);
m.set(ZX.DecodeHintType.POSSIBLE_FORMATS, [
ZX.BarcodeFormat.QR_CODE, ZX.BarcodeFormat.CODE_128, ZX.BarcodeFormat.CODE_39,
ZX.BarcodeFormat.EAN_13, ZX.BarcodeFormat.EAN_8, ZX.BarcodeFormat.ITF,
ZX.BarcodeFormat.CODABAR, ZX.BarcodeFormat.DATA_MATRIX, ZX.BarcodeFormat.UPC_A
]);
return m;
}
function uprightFrom(p0, p1, rot) {
var th = Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180 / Math.PI, R = Math.round((rot - th) / 90) * 90;
return ((R % 360) + 360) % 360;
}
function cropToNorm(im, r, rot, maxSide, pts) {
var sw = im.naturalWidth || im.width, sh = im.naturalHeight || im.height;
var cw = Math.max(8, Math.round(sw * r[2])), ch = Math.max(8, Math.round(sh * r[3])), long = Math.max(cw, ch);
var k = long < 700 ? Math.min(3, 900 / long) : Math.min(1, maxSide / long), w = Math.max(8, Math.round(cw * k)), h = Math.max(8, Math.round(ch * k));
var rad = rot * Math.PI / 180, ca = Math.cos(rad), sa = Math.sin(rad);
var W = Math.max(8, Math.round(w * Math.abs(ca) + h * Math.abs(sa))), H = Math.max(8, Math.round(w * Math.abs(sa) + h * Math.abs(ca)));
return pts.map(function (p) { var dx = p[0] - W / 2, dy = p[1] - H / 2, ux = dx * ca + dy * sa, uy = -dx * sa + dy * ca; return [r[0] + (ux + w / 2) / w * r[2], r[1] + (uy + h / 2) / h * r[3]]; });
}
function boxOf(pts, pad) {
var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), mx = (x1 - x0) * (pad || 0), my = (y1 - y0) * (pad || 0);
return [Math.max(0, x0 - mx), Math.max(0, y0 - my), Math.min(1, x1 + mx), Math.min(1, y1 + my)];
}
function zxUpright(ZX, res, rot) {
try {
if (!res || res.getBarcodeFormat() !== ZX.BarcodeFormat.QR_CODE)
return null;
var pts = res.getResultPoints();
if (!pts || pts.length < 3)
return null;
return uprightFrom({ x: pts[1].getX(), y: pts[1].getY() }, { x: pts[2].getX(), y: pts[2].getY() }, rot);
}
catch (_) {
return null;
}
}
function nativePass(L, push) {
return __awaiter(this, void 0, void 0, function () {
var det, sup, want, _1, regs, i, rots, j, cv, res, k, txt, ex, cp, up, _2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!('BarcodeDetector' in global))
return [2, null];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, global.BarcodeDetector.getSupportedFormats()];
case 2:
sup = _a.sent();
want = ['qr_code', 'code_128', 'code_39', 'code_93', 'ean_13', 'ean_8', 'itf', 'codabar', 'data_matrix', 'upc_a', 'upc_e']
.filter(function (f) { return sup.indexOf(f) >= 0; });
det = new global.BarcodeDetector(want.length ? { formats: want } : undefined);
return [3, 4];
case 3:
_1 = _a.sent();
return [2, null];
case 4:
regs = [[0, 0, 1, 1], [0, 0, 1, .5], [0, 0, .62, .5], [.38, 0, .62, .5], [0, .5, 1, .5]];
i = 0;
_a.label = 5;
case 5:
if (!(i < regs.length)) return [3, 14];
rots = i === 0 ? [0, 90, 270] : [0, 90];
j = 0;
_a.label = 6;
case 6:
if (!(j < rots.length)) return [3, 13];
_a.label = 7;
case 7:
_a.trys.push([7, 9, , 10]);
cv = crop(L.im, regs[i], rots[j], 2200);
return [4, det.detect(cv)];
case 8:
res = _a.sent();
for (k = 0; k < res.length; k++) {
txt = res[k].rawValue;
if (!txt)
continue;
push(txt);
ex = extractNumber(txt);
cp = res[k].cornerPoints, up = (res[k].format === 'qr_code' && cp && cp.length >= 2) ? uprightFrom(cp[0], cp[1], rots[j]) : null;
if (ex)
return [2, { number: ex.number, how: ex.how + ' (قارئ المتصفّح)', raw: txt, method: 'native', upright: up }];
}
return [3, 10];
case 9:
_2 = _a.sent();
return [3, 10];
case 10: return [4, new Promise(function (r) { setTimeout(r, 0); })];
case 11:
_a.sent();
_a.label = 12;
case 12:
j++;
return [3, 6];
case 13:
i++;
return [3, 5];
case 14: return [2, null];
}
});
});
}
function sub(cv, r, maxSide) {
var sw = cv.width, sh = cv.height;
var sx = Math.round(sw * r[0]), sy = Math.round(sh * r[1]);
var cw = Math.max(8, Math.round(sw * r[2])), ch = Math.max(8, Math.round(sh * r[3]));
var long = Math.max(cw, ch), k = long < 700 ? Math.min(3, 900 / long) : Math.min(1, maxSide / long);
var o = newCanvas(Math.max(8, Math.round(cw * k)), Math.max(8, Math.round(ch * k)));
var c = o.getContext('2d');
c.fillStyle = '#fff';
c.fillRect(0, 0, o.width, o.height);
c.imageSmoothingEnabled = true;
c.drawImage(cv, sx, sy, cw, ch, 0, 0, o.width, o.height);
return o;
}
var ALLREG = [[0, 0, 1, 1], [0, 0, 1, .5], [0, 0, .62, .5], [.38, 0, .62, .5], [0, .25, 1, .5], [0, 0, .5, 1], [.5, 0, .5, 1], [0, .5, 1, .5]];
var GRID = (function () {
var out = [], xs = [0, .25, .5], ys = [0, .15, .3, .45, .6];
ys.forEach(function (y) { xs.forEach(function (x) { out.push([x, y, .5, .3]); }); });
return out;
})();
function enhancedPass(ZX, L, opts, push, count) {
return __awaiter(this, void 0, void 0, function () {
function tryCanvas(cv) {
var txt = null;
[ZX.HybridBinarizer, ZX.GlobalHistogramBinarizer].forEach(function (B) {
if (txt)
return;
try {
last = reader.decode(new ZX.BinaryBitmap(new B(lumSrc(ZX, cv))));
txt = last.getText();
}
catch (_) {
txt = null;
}
});
return txt;
}
var reader, last, t0, budget, plan, p, rotated, r, part, m, txt, ex;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
reader = new ZX.MultiFormatReader();
reader.setHints(hints(ZX));
last = null;
t0 = Date.now(), budget = opts.budgetMs || 22000;
plan = [
[0, ALLREG, ['contrast', 'bin']], [0, GRID, ['contrast']],
[90, ALLREG, ['contrast']], [90, GRID, ['contrast']], [270, ALLREG, ['contrast']], [270, GRID, ['contrast']],
[-6, GRID, ['contrast']], [6, GRID, ['contrast']], [-14, GRID, ['contrast']], [14, GRID, ['contrast']],
[-22, GRID, ['contrast']], [22, GRID, ['contrast']],
[84, GRID, ['contrast']], [96, GRID, ['contrast']], [258, GRID, ['contrast']], [276, GRID, ['contrast']]
];
p = 0;
_a.label = 1;
case 1:
if (!(p < plan.length)) return [3, 8];
rotated = crop(L.im, [0, 0, 1, 1], plan[p][0], opts.maxSide || 2000);
r = 0;
_a.label = 2;
case 2:
if (!(r < plan[p][1].length)) return [3, 7];
part = sub(rotated, plan[p][1][r], opts.maxSide || 2000);
m = 0;
_a.label = 3;
case 3:
if (!(m < plan[p][2].length)) return [3, 6];
if (Date.now() - t0 > budget || (opts.stop && opts.stop()))
return [2, null];
count.n++;
txt = tryCanvas(enhance(part, plan[p][2][m]));
return [4, new Promise(function (res) { setTimeout(res, 0); })];
case 4:
_a.sent();
if (!txt)
return [3, 5];
push(txt);
ex = extractNumber(txt);
if (ex)
return [2, { number: ex.number, how: ex.how + ' (بعد تحسين الصورة' + (plan[p][0] % 90 ? ' وتعديل الميلان' : '') + ')', raw: txt, method: 'enhanced', upright: zxUpright(ZX, last, plan[p][0]) }];
_a.label = 5;
case 5:
m++;
return [3, 3];
case 6:
r++;
return [3, 2];
case 7:
p++;
return [3, 1];
case 8: return [2, null];
}
});
});
}
var ocrWorkerP = null;
function loadScript(src) {
return new Promise(function (ok, bad) {
var s = document.createElement('script');
s.src = src;
s.onload = ok;
s.onerror = function () { bad(new Error('تعذّر تحميل ' + src)); };
document.head.appendChild(s);
});
}
var tessP = null;
function loadTess() {
if (global.Tesseract)
return Promise.resolve();
if (!tessP) {
tessP = loadScript('lib/ocr/tesseract.min.js?v=20261016');
tessP.catch(function () { tessP = null; });
}
return tessP;
}
var SIMD = (function () {
try {
return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));
}
catch (_) {
return false;
}
})();
var CORE_FILE = SIMD ? 'tesseract-core-simd-lstm.wasm.js' : 'tesseract-core-lstm.wasm.js';
function getOCR() {
if (ocrWorkerP)
return ocrWorkerP;
ocrWorkerP = (function () {
return __awaiter(this, void 0, void 0, function () {
var base, w;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, loadTess()];
case 1:
_a.sent();
base = new URL('lib/ocr/', document.baseURI).href;
return [4, global.Tesseract.createWorker('eng', 1, {
workerPath: base + 'worker.min.js', corePath: base + CORE_FILE, langPath: base,
gzip: true, cacheMethod: 'none'
})];
case 2:
w = _a.sent();
return [4, w.setParameters({ tessedit_pageseg_mode: '11', preserve_interword_spaces: '1' })];
case 3:
_a.sent();
return [2, w];
}
});
});
})();
ocrWorkerP.catch(function () { ocrWorkerP = null; });
return ocrWorkerP;
}
var CONFUSE = { O: '0', o: '0', Q: '0', D: '0', I: '1', l: '1', '|': '1', i: '1', S: '5', s: '5', B: '8', Z: '2', z: '2', G: '6', g: '9' };
function digitsOfWord(t) {
var w = latin(t).replace(/[^0-9A-Za-z|]/g, '');
if (w.length < 5)
return null;
var dig = (w.match(/\d/g) || []).length;
if (dig < 4 || dig / w.length < 0.7)
return null;
return w.replace(/[A-Za-z|]/g, function (ch) { return CONFUSE[ch] || ''; });
}
function muftiPhones() {
var d = (global.GMTOffices && global.GMTOffices.data && global.GMTOffices.data['المفتي']) || {}, out = [];
Object.keys(d).forEach(function (c) { (d[c] || []).forEach(function (o) { var p = latin(o.phone || '').replace(/\D/g, ''); if (p.length >= 9)
out.push(p.replace(/^0/, '')); }); });
return out;
}
function rankCandidates(words, imgH, imgW) {
var seen = {}, out = [], phones = muftiPhones();
words.forEach(function (wd) {
var d = digitsOfWord(wd.text);
if (!d || d.length < 5 || d.length > 12)
return;
if (/^(09\d{8}|9\d{8}|9639\d{8}|00963\d+)$/.test(d))
return;
if (phones.some(function (p) { return d.indexOf(p) !== -1; }))
return;
if (/^(19|20)\d{2}(0[1-9]|1[0-2])\d{2}$/.test(d))
return;
if (/^(0[1-9]|[12]\d|3[01])(0[1-9]|1[0-2])(19|20)\d{2}$/.test(d))
return;
if (/\d{1,2}\s*[-\/.]\s*(\d{1,2}\s*[-\/.]\s*)?(19|20)\d{2}/.test(latin(wd.text)))
return;
var y = wd.bbox ? (wd.bbox.y0 + wd.bbox.y1) / 2 / imgH : 0.5, hgt = wd.bbox ? (wd.bbox.y1 - wd.bbox.y0) : 0;
var x = (wd.bbox && imgW) ? (wd.bbox.x0 + wd.bbox.x1) / 2 / imgW : 0.5;
var tr = !!(wd.bbox && imgW) && x > 0.45 && y < 0.4;
var score = (y < 0.45 ? 3 : y < 0.6 ? 1 : 0)
+ (tr ? 1.5 : 0)
+ (d.length >= 6 && d.length <= 9 ? 2 : 0)
+ Math.min(2, hgt / (imgH * 0.02))
+ (wd.confidence || 0) / 50;
if (seen[d]) {
seen[d].score += 0.5;
seen[d].tr = seen[d].tr || tr;
return;
}
seen[d] = { number: d, score: score, tr: tr };
out.push(seen[d]);
});
return out.sort(function (a, b) { return b.score - a.score; });
}
function ocrPass(L, opts, count) {
return __awaiter(this, void 0, void 0, function () {
var worker, best, rots, r, cv, res, words, cands, long, conf;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, getOCR()];
case 1:
worker = _a.sent(), best = null, rots = [0, 90, 270, 180];
r = 0;
_a.label = 2;
case 2:
if (!(r < rots.length)) return [3, 5];
cv = enhance(crop(L.im, [0, 0, 1, 1], rots[r], 2400), 'contrast');
count.n++;
return [4, worker.recognize(toPGM(cv), {}, { blocks: true })];
case 3:
res = _a.sent();
words = [];
((res.data && res.data.blocks) || []).forEach(function (b) {
(b.paragraphs || []).forEach(function (pg) {
(pg.lines || []).forEach(function (ln) {
(ln.words || []).forEach(function (wd) { words.push({ text: wd.text, bbox: wd.bbox, confidence: wd.confidence }); });
});
});
});
cands = rankCandidates(words, cv.height, cv.width);
long = words.filter(function (w) { return String(w.text || '').replace(/\s/g, '').length >= 3; });
conf = long.length ? long.reduce(function (a, w) { return a + (w.confidence || 0); }, 0) / long.length : 0;
if (opts.trace)
opts.trace.push({ rot: rots[r], conf: Math.round(conf), words: long.length, cands: cands.slice(0, 3).map(function (c) { return c.number; }) });
if (!best || conf > best.conf)
best = { conf: conf, cands: cands };
if (conf >= 72 && cands.length)
return [3, 5];
_a.label = 4;
case 4:
r++;
return [3, 2];
case 5:
if (!best || !best.cands.length)
return [2, null];
return [2, { number: best.cands[0].number, how: 'تعرّف على النصّ (محلّيّ)', raw: best.cands[0].number, method: 'ocr',
candidates: best.cands.slice(0, 4).map(function (c) { return c.number; }) }];
}
});
});
}
var bcW = null, bcWBad = false, bcSeq = 0, bcJobs = {};
function bcWorker() {
if (bcW || bcWBad)
return bcW;
try {
if (IN_WORKER || !SELF_URL || typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined' ||
!new OffscreenCanvas(1, 1).getContext('2d')) {
bcWBad = true;
return null;
}
bcW = new Worker(SELF_URL);
bcW.onmessage = function (e) { var m = e.data || {}, j = bcJobs[m.id]; if (j)
j(m); };
bcW.onerror = function () {
bcWBad = true;
try {
bcW.terminate();
}
catch (_) { }
bcW = null;
Object.keys(bcJobs).forEach(function (k) { var j = bcJobs[k]; if (j && !pIds[k])
j({ kind: 'error', res: null }); });
};
}
catch (_) {
bcWBad = true;
bcW = null;
}
return bcW;
}
var pW = null, pWBad = false, pIds = {};
function procWorker() {
if (pW || pWBad)
return pW;
if (!bcWorker()) {
pWBad = true;
return null;
}
try {
pW = new Worker(SELF_URL);
pW.onmessage = function (e) { var m = e.data || {}, j = bcJobs[m.id]; if (j)
j(m); };
pW.onerror = function () {
pWBad = true;
try {
pW.terminate();
}
catch (_) { }
pW = null;
Object.keys(pIds).forEach(function (k) { var j = bcJobs[k]; if (j)
j({ kind: 'error', res: null }); });
pIds = {};
};
}
catch (_) {
pWBad = true;
pW = null;
}
return pW;
}
var sidMap = typeof WeakMap !== 'undefined' ? new WeakMap() : null, sidN = 0;
function sidOf(file) { if (!sidMap || !file || typeof file !== 'object')
return 0; var v = sidMap.get(file); if (!v) {
v = ++sidN;
sidMap.set(file, v);
} return v; }
function dsURL() { try {
var t = document.querySelector("script[src*=\"old/gmt-docscan.js\"]");
return t ? t.src : '';
}
catch (_) {
return '';
} }
function wcall(msg, opts, transfer) {
opts = opts || {};
var PW = opts.proc ? procWorker() : null, W = PW || bcWorker();
if (!W)
return Promise.resolve(null);
return new Promise(function (ok) {
var id = ++bcSeq, iv = 0, done = false;
if (PW)
pIds[id] = 1;
function end(v) { if (done)
return; done = true; delete bcJobs[id]; delete pIds[id]; if (iv)
clearInterval(iv); ok(v); }
bcJobs[id] = function (m) {
if (m.kind === 'fast') {
try {
if (opts.onFast)
opts.onFast(m.res);
}
catch (_) { }
}
else if (m.kind === 'stage') {
try {
if (opts.onStage)
opts.onStage(m.res);
}
catch (_) { }
}
else
end(m.kind === 'done' ? m.res : null);
};
if (opts.stop)
iv = setInterval(function () { if (opts.stop()) {
try {
W.postMessage({ cmd: 'stop', id: id });
}
catch (_) { }
clearInterval(iv);
iv = 0;
} }, 100);
msg.id = id;
try {
W.postMessage(msg, transfer || []);
}
catch (_) {
end(null);
}
});
}
function viaWorker(file, opts) {
return wcall({ cmd: 'read', sid: sidOf(file), file: file, opts: { budgetMs: opts.budgetMs, quick: !!opts.quick, maxSide: opts.maxSide } }, opts);
}
function processIn(file, corners, rot, mode, dims, shape) {
var ds = dsURL();
if (!ds)
return Promise.resolve(null);
return wcall({ cmd: 'process', sid: sidOf(file), file: file, corners: corners, rot: rot || 0, mode: mode || 'color', ds: ds, dims: dims || null, shape: shape || null }, { proc: true }).then(function (bm) {
if (!bm)
return null;
var c = newCanvas(bm.width, bm.height);
c.getContext('2d').drawImage(bm, 0, 0);
try {
bm.close();
}
catch (_) { }
return c;
}, function () { return null; });
}
function boxIn(file, corners, rot, box, dn, dims, mode) {
var ds = dsURL();
if (!ds)
return Promise.resolve(null);
return wcall({ cmd: 'box', sid: sidOf(file), file: file, corners: corners, rot: rot || 0, box: box, dn: !!dn, ds: ds, dims: dims || null, mode: mode || 'color' }).then(function (r) {
if (!r || !r.pgm)
return null;
return { width: r.width, height: r.height, pgm: r.pgm, g: r.pgm.subarray(r.pgm.length - r.width * r.height) };
}, function () { return null; });
}
if (IN_WORKER) {
var wJobs = {}, sess = {}, sessOrder = [];
var sessBm = function (sid, file) {
var S = sid && sess[sid];
if (S)
return S;
S = loadImage(file).then(function (L) { return L.im; });
if (sid) {
sess[sid] = S;
sessOrder.push(sid);
while (sessOrder.length > 2)
delete sess[sessOrder.shift()];
}
return S;
};
var needDS = function (url) { if (!global.GMTDocScan && url)
importScripts(url); if (!global.GMTDocScan)
throw new Error('no docscan'); return global.GMTDocScan; };
global.onmessage = function (e) {
var m = e.data || {};
if (m.cmd === 'stop') {
if (wJobs[m.id])
wJobs[m.id].stop = true;
return;
}
if (m.cmd === 'warm') {
loadZX().catch(function () { });
return;
}
var post = function (kind, res, tr) { try {
global.postMessage({ id: m.id, kind: kind, res: res }, tr || []);
}
catch (_) { } };
var sameDims = function (bm) { if (m.dims && (Math.abs(bm.width - m.dims[0]) > 2 || Math.abs(bm.height - m.dims[1]) > 2))
throw new Error('dims'); return bm; };
if (m.cmd === 'process') {
sessBm(m.sid, m.file).then(sameDims).then(function (bm) {
var cv = needDS(m.ds).process(bm, m.corners, m.rot, m.mode, m.shape), out = cv.transferToImageBitmap();
post('done', out, [out]);
}).catch(function () { post('error', null); });
return;
}
if (m.cmd === 'box') {
sessBm(m.sid, m.file).then(sameDims).then(function (bm) {
var o = araBox(needDS(m.ds), bm, m.corners, m.rot, m.box, m.dn, null, m.mode);
post('done', { width: o.width, height: o.height, pgm: o.pgm }, [o.pgm.buffer]);
}).catch(function () { post('error', null); });
return;
}
if (m.cmd !== 'read')
return;
var J = wJobs[m.id] = { stop: false };
var o = m.opts || {};
readTracking(m.file, { ocr: false, sid: m.sid, budgetMs: o.budgetMs, quick: o.quick, maxSide: o.maxSide,
onFast: function (f) { post('fast', f); }, onStage: function (k) { post('stage', k); }, stop: function () { return J.stop; } })
.then(function (r) { post('done', r); }, function () { post('error', null); })
.then(function () { delete wJobs[m.id]; });
};
}
function readTracking(file, opts) {
return __awaiter(this, void 0, void 0, function () {
function push(t) { if (t && !seen[t]) {
seen[t] = 1;
all.push(t);
} }
function stage(k) { try {
if (opts.onStage)
opts.onStage(k);
}
catch (_) { } }
var wr, Lw, cw, ob, e_1, ZX, L, _a, all, count, best, seen, reader, last, upright, tryCanvas, i, rots, j, cv, txt, ex, rp, e_2;
var _b;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
opts = opts || {};
if (!(!IN_WORKER && opts.worker !== false)) return [3, 8];
return [4, viaWorker(file, opts)];
case 1:
wr = _c.sent();
if (!wr) return [3, 8];
if (!(!wr.number && opts.ocr !== false && !(opts.stop && opts.stop()))) return [3, 7];
return [4, loadImage(file)];
case 2:
Lw = _c.sent(), cw = { n: wr.tries || 0 };
_c.label = 3;
case 3:
_c.trys.push([3, 5, 6, 7]);
try {
if (opts.onStage)
opts.onStage('ocr');
}
catch (_) { }
return [4, ocrPass(Lw, opts, cw)];
case 4:
ob = _c.sent();
if (ob) {
wr = { number: ob.number, how: ob.how, raw: ob.raw, method: ob.method, candidates: ob.candidates, upright: null, all: wr.all || [], tries: cw.n };
}
return [3, 7];
case 5:
e_1 = _c.sent();
console.warn('[GMT] تعذّر التعرّف على النصّ:', e_1 && e_1.message);
return [3, 7];
case 6:
try {
URL.revokeObjectURL(Lw.url);
}
catch (_) { }
return [7];
case 7: return [2, wr];
case 8: return [4, loadZX()];
case 9:
ZX = _c.sent();
if (!(IN_WORKER && opts.sid)) return [3, 11];
_b = {};
return [4, sessBm(opts.sid, file)];
case 10:
_a = (_b.im = _c.sent(), _b.url = null, _b);
return [3, 13];
case 11: return [4, loadImage(file)];
case 12:
_a = _c.sent();
_c.label = 13;
case 13:
L = _a;
all = [], count = { n: 0 }, best = null, seen = {};
_c.label = 14;
case 14:
_c.trys.push([14, , 29, 30]);
reader = new ZX.MultiFormatReader();
reader.setHints(hints(ZX));
last = null, upright = null;
tryCanvas = function (cv) {
var txt = null;
[ZX.HybridBinarizer, ZX.GlobalHistogramBinarizer].forEach(function (B) {
if (txt)
return;
try {
var bm = new ZX.BinaryBitmap(new B(lumSrc(ZX, cv)));
var res = reader.decode(bm);
txt = res && res.getText ? res.getText() : null;
if (txt)
last = res;
}
catch (_) {
txt = null;
}
});
return txt;
};
i = 0;
_c.label = 15;
case 15:
if (!(i < REGIONS.length && !best && !(opts.stop && opts.stop()))) return [3, 20];
rots = (i === 0) ? [0, 90, 270] : [0, 90];
j = 0;
_c.label = 16;
case 16:
if (!(j < rots.length && !best)) return [3, 19];
cv = crop(L.im, REGIONS[i], rots[j], opts.maxSide || 1800);
count.n++;
txt = tryCanvas(cv);
return [4, new Promise(function (r) { setTimeout(r, 0); })];
case 17:
_c.sent();
if (!txt)
return [3, 18];
push(txt);
if (upright === null)
upright = zxUpright(ZX, last, rots[j]);
ex = extractNumber(txt);
if (ex) {
best = { number: ex.number, how: ex.how, raw: txt, method: 'zxing' };
try {
rp = last.getResultPoints();
if (rp && rp.length >= 3)
best.box = boxOf(cropToNorm(L.im, REGIONS[i], rots[j], opts.maxSide || 1800, rp.slice(0, 3).map(function (q) { return [q.getX(), q.getY()]; })), 0.35);
}
catch (_) { }
}
_c.label = 18;
case 18:
j++;
return [3, 16];
case 19:
i++;
return [3, 15];
case 20:
if (best)
best.upright = upright;
try {
if (opts.onFast)
opts.onFast(best ? best : { number: null, upright: upright });
}
catch (_) { }
if (!!best) return [3, 22];
stage('native');
return [4, nativePass(L, push)];
case 21:
best = _c.sent();
_c.label = 22;
case 22:
if (!(!best && !opts.quick)) return [3, 24];
stage('enhanced');
return [4, enhancedPass(ZX, L, opts, push, count)];
case 23:
best = _c.sent();
_c.label = 24;
case 24:
if (!(!best && opts.ocr !== false)) return [3, 28];
stage('ocr');
_c.label = 25;
case 25:
_c.trys.push([25, 27, , 28]);
return [4, ocrPass(L, opts, count)];
case 26:
best = _c.sent();
return [3, 28];
case 27:
e_2 = _c.sent();
console.warn('[GMT] تعذّر التعرّف على النصّ:', e_2 && e_2.message);
return [3, 28];
case 28: return [3, 30];
case 29:
try {
URL.revokeObjectURL(L.url);
}
catch (_) { }
return [7];
case 30: return [2, best ? { number: best.number, how: best.how, raw: best.raw, method: best.method, candidates: best.candidates, upright: best.upright == null ? null : best.upright, box: best.box || null, all: all, tries: count.n }
: { number: null, all: all, tries: count.n }];
}
});
});
}
var araP = null;
function getARA() {
if (araP)
return araP;
araP = (function () {
return __awaiter(this, void 0, void 0, function () {
var base;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, loadTess()];
case 1:
_a.sent();
base = new URL('lib/ocr/', document.baseURI).href;
return [2, global.Tesseract.createWorker('ara', 1, {
workerPath: base + 'worker.min.js', corePath: base + CORE_FILE, langPath: base,
gzip: true, cacheMethod: 'none'
})];
}
});
});
})();
araP.catch(function () { araP = null; });
return araP;
}
function moneyOf(text) {
var out = { value: null, fee: null, hit: false };
String(text || '').split('\n').forEach(function (line) {
var l = latin(line).replace(/(\d)[,،٬](?=\d{3})/g, '$1'), m;
if (/البضا|المضاع|التضاع/.test(l)) {
out.hit = true;
m = /(?:البضا|المضاع|التضاع)[^\d]{0,8}(\d{1,9})(?!\d)/.exec(l);
if (m && out.value == null)
out.value = +m[1];
}
if (/التحصيل/.test(l)) {
out.hit = true;
m = /التحصيل[^\d]{0,8}(\d{1,7})(?!\d)/.exec(l);
if (m && out.fee == null && !/على المست\S*\s*:?\s*$/.test(l.slice(0, m.index + m[0].length - m[1].length)))
out.fee = +m[1];
}
});
return out;
}
function moneyMerge(reads) {
var out = { value: null, seen: [], fee: null }, n = {};
reads.forEach(function (r) {
if (r.value >= 100) {
n[r.value] = (n[r.value] || 0) + 1;
if (n[r.value] === 1)
out.seen.push(r.value);
else if (out.value == null)
out.value = r.value;
}
if (out.fee == null && r.fee >= 10)
out.fee = r.fee;
});
return out;
}
function moneyPair(text) {
var L = [], m, re = /(?:^|[^\d:,.\/-])(\d{1,3}(?:,\d{3})+|\d{3,7})(?![\d:\/-]|,\d)/g, s = latin(text || '');
while ((m = re.exec(s))) {
var v = +m[1].replace(/,/g, '');
if (v >= 100)
L.push(v);
re.lastIndex = m.index + m[0].length;
}
for (var i = 0; i < L.length; i++)
for (var j = i + 1; j < L.length; j++) {
var d = L[j] - L[i];
if (L[i] >= 500 && d >= 0 && d <= Math.max(1500, L[i] * 0.05) && d < L[i])
return { value: L[i], total: L[j] };
}
return null;
}
function moneyCheck(m, wants, rate) {
if (!m || !(rate > 0))
return null;
var exp = (wants || []).map(function (u) { return Number(u) * rate; });
var near = function (v) { return exp.some(function (x) { return x > 0 && Math.abs(v - x) <= x * 0.03; }); };
var hit = m.seen.filter(near)[0];
if (hit != null)
return { ok: true, value: hit };
return m.value != null ? { ok: false, value: m.value } : null;
}
var MONEY_BOXES = [[0.04, 0.36, 0.54, 0.76], [0.05, 0.40, 0.48, 0.60]];
function grayCrop(full, box, k) {
var sw = (box[2] - box[0]) * full.width, sh = (box[3] - box[1]) * full.height;
k = Math.min(k, 2200 / sw);
var cv = newCanvas(sw * k, sh * k), g = cv.getContext('2d');
g.filter = 'grayscale(1) contrast(1.4)';
g.drawImage(full, box[0] * full.width, box[1] * full.height, sw, sh, 0, 0, cv.width, cv.height);
return cv;
}
function readMoney(file) {
return __awaiter(this, void 0, void 0, function () {
var L, im, w, h, rots, ara, read, r, first, full, reads, out, eng, pr, _a, _3, i, _b, _c, _4;
return __generator(this, function (_d) {
switch (_d.label) {
case 0:
L = null;
_d.label = 1;
case 1:
_d.trys.push([1, 22, 23, 24]);
return [4, loadImage(file)];
case 2:
L = _d.sent();
im = L.im, w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
rots = w >= h ? [0, 180] : [270, 90];
return [4, getARA()];
case 3:
ara = _d.sent();
read = function (cv) {
return __awaiter(this, void 0, void 0, function () { var _a; return __generator(this, function (_b) {
switch (_b.label) {
case 0:
_a = moneyOf;
return [4, ara.recognize(toPGM(cv))];
case 1: return [2, _a.apply(void 0, [((_b.sent()).data || {}).text])];
}
}); });
};
r = 0;
_d.label = 4;
case 4:
if (!(r < rots.length)) return [3, 21];
return [4, read(araCanvas(im, rots[r], MONEY_BOXES[0]))];
case 5:
first = _d.sent();
if (!first.hit)
return [3, 20];
full = crop(im, [0, 0, 1, 1], rots[r], 2400), reads = [first], out = null;
_d.label = 6;
case 6:
_d.trys.push([6, 14, , 15]);
return [4, getOCR()];
case 7:
eng = _d.sent(), pr = null;
return [4, eng.setParameters({ tessedit_pageseg_mode: '6' })];
case 8:
_d.sent();
_d.label = 9;
case 9:
_d.trys.push([9, , 11, 13]);
_a = moneyPair;
return [4, eng.recognize(toPGM(grayCrop(full, [0.04, 0.36, 0.40, 0.76], 2)))];
case 10:
pr = _a.apply(void 0, [((_d.sent()).data || {}).text]);
return [3, 13];
case 11: return [4, eng.setParameters({ tessedit_pageseg_mode: '11' })];
case 12:
_d.sent();
return [7];
case 13:
if (pr) {
out = moneyMerge(reads);
out.value = pr.value;
out.total = pr.total;
if (out.seen.indexOf(pr.value) < 0)
out.seen.unshift(pr.value);
return [2, out];
}
return [3, 15];
case 14:
_3 = _d.sent();
return [3, 15];
case 15:
i = 0;
_d.label = 16;
case 16:
if (!(i < MONEY_BOXES.length && !(out && out.value != null))) return [3, 19];
_c = (_b = reads).push;
return [4, read(grayCrop(full, MONEY_BOXES[i], 2))];
case 17:
_c.apply(_b, [_d.sent()]);
out = moneyMerge(reads);
_d.label = 18;
case 18:
i++;
return [3, 16];
case 19: return [2, out.seen.length || out.fee != null ? out : null];
case 20:
r++;
return [3, 4];
case 21: return [2, null];
case 22:
_4 = _d.sent();
return [2, null];
case 23:
try {
if (L && L.url)
URL.revokeObjectURL(L.url);
}
catch (_) { }
return [7];
case 24: return [2];
}
});
});
}
var SK = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ب': 'ٮ', 'ت': 'ٮ', 'ث': 'ٮ', 'ن': 'ٮ', 'ي': 'ٮ', 'ى': 'ٮ', 'ئ': 'ٮ',
'ج': 'ح', 'خ': 'ح', 'ذ': 'د', 'ز': 'ر', 'ش': 'س', 'ض': 'ص', 'ظ': 'ط', 'غ': 'ع', 'ق': 'ف', 'ة': 'ه', 'ؤ': 'و' };
function skel(t) {
return latin(t).replace(/[ً-ٰٟـ​-‏؜‪-‮]/g, '')
.replace(/[أإآٱبتثنيىئجخذزشضظغقةؤ]/g, function (c) { return SK[c]; });
}
function lev(a, b) {
var m = a.length, n = b.length, i, j, prev = [], cur = [];
for (j = 0; j <= n; j++)
prev[j] = j;
for (i = 1; i <= m; i++) {
cur = [i];
for (j = 1; j <= n; j++)
cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
prev = cur;
}
return prev[n];
}
function sim(a, b) { if (!a || !b)
return 0; return 1 - lev(a, b) / Math.max(a.length, b.length); }
function noAl(t) { return String(t).split(' ').map(function (w) { return w.replace(/^ال/, ''); }).join(' '); }
function bareW(w) { return String(w).replace(/[:：.,،؛;!؟?'"()\[\]{}…«»“”]+/g, ''); }
var RC_KEYS = ['المرسل', 'المصدر', 'الوجهة', 'الموبايل', 'الشحن', 'تتبع', 'الباركود', 'جاهزة', 'للارسال', 'الرئيسي',
'توقيع', 'التوصيل', 'البضاعة', 'الطرود', 'الاجمالي', 'المدفوع', 'التحصيل', 'المحتوى'].map(skel);
function structScore(text) { var s = skel(text); return RC_KEYS.filter(function (k) { return s.indexOf(k) !== -1; }).length; }
function receiptType(text) {
var s = skel(text), digits = latin(text).replace(/\D+/g, '|'), st = structScore(text), why = [];
if (/مفٮٮ/.test(s))
why.push('اسم الشركة');
if (/mufti/i.test(text))
why.push('شعار AlMufti');
var ph = muftiPhones().filter(function (p) { return digits.indexOf(p) !== -1; });
if (ph.length)
why.push('هاتف مكتبٍ للمفتي');
if (why.length)
return { kind: 'mufti', why: why.join(' + '), struct: st };
if (st >= 3)
return { kind: 'unsure', why: 'إيصال شحنٍ لكن بلا علامةٍ واضحة للمفتي (اسم/شعار/هاتف)', struct: st };
return { kind: 'unknown', why: 'لم يُقرأ نصّ الإيصال بوضوح', struct: st };
}
var K_FIELDS = ['المصدر', 'الوجهة', 'الموبايل', 'المرسل', 'المستلم'].map(skel);
function dropFieldLines(t) {
return String(t || '').split(/\n+/).filter(function (ln) {
return !wordsOf(ln).some(function (w) { return K_FIELDS.some(function (k) { return isKey(w, k, 0.75); }); });
}).join('\n');
}
function foreignFooter(foot) {
if (!foot || /مفٮٮ/.test(skel(foot)) || /mufti/i.test(foot))
return false;
var runs = latin(dropFieldLines(foot)).match(/\d{9,}/g);
if (!runs)
return false;
var phones = muftiPhones();
return !runs.some(function (r) {
var d = r.replace(/^0/, '');
return phones.some(function (p) { return d.indexOf(p) !== -1 || lev(d, p) <= 2; });
});
}
function otherCompany(text, foot) {
if (foreignFooter(foot))
return true;
var re = /سركه\s+(\S+)/g, m, K = skel('مفتي');
while ((m = re.exec(skel(text)))) {
var w = noAl(bareW(m[1]));
if (w.length >= 4 && sim(w, K) < 0.5)
return true;
}
return false;
}
var CO_NAMES = [['القدموس', /[qk]a?dmou?s/i], ['مسارات', /masarat/i], ['بابل', /\bbabel\b|\bbabil\b/i],
['الرافدين', /rafidain|rafedain/i], ['هافال', /\bhaval\b/i], ['الأهلية', /ahlia|ahliya/i],
['سات', /sat[\s-]?cargo|\bSAT\s?\d{6,}/i]]
.map(function (c) { return { name: c[0], sk: noAl(skel(c[0])), lat: c[1] }; });
function companyOf(text) {
var raw = String(text || ''), s = skel(raw), i, m;
var byWord = function (w, th) {
w = noAl(bareW(w));
if (w.length < 4)
return null;
for (i = 0; i < CO_NAMES.length; i++)
if (w === CO_NAMES[i].sk || (CO_NAMES[i].sk.length >= 5 && sim(w, CO_NAMES[i].sk) >= th))
return CO_NAMES[i].name;
return null;
};
var re = /سركه\s+(\S+)/g;
while ((m = re.exec(s))) {
var n = byWord(m[1], 0.8);
if (n)
return n;
}
var ws = s.split(/[\s|<>]+/);
for (var k = 0; k < ws.length; k++) {
var n2 = byWord(ws[k], 0.86);
if (n2)
return n2;
}
for (i = 0; i < CO_NAMES.length; i++)
if (CO_NAMES[i].lat.test(raw))
return CO_NAMES[i].name;
return null;
}
var K_SRC = skel('المصدر'), K_DST = skel('الوجهة'), K_STOP = ['المرسل', 'الموبايل', 'الهاتف'].map(skel);
function isKey(w, k, th) {
var s = skel(bareW(w));
if (s.length < 3)
return false;
return sim(s, k) >= th || sim(s.replace(/^ا?ل/, ''), k.replace(/^ال/, '')) >= th;
}
function wordsOf(line) { return String(line).split(/[\s|<>]+/).filter(Boolean); }
function takeValue(ws, from) {
var out = [];
for (var m = from; m < ws.length && out.length < 5; m++) {
if (isKey(ws[m], K_DST, 0.6) || K_STOP.some(function (k) { return isKey(ws[m], k, 0.8); }))
break;
if (bareW(ws[m]))
out.push(bareW(ws[m]));
}
return out;
}
function sourceSegment(text) {
var lines = String(text || '').split(/\n+/);
for (var i = 0; i < lines.length; i++) {
var ws = wordsOf(lines[i]);
for (var j = 0; j < ws.length; j++) {
if (!isKey(ws[j], K_SRC, 0.67))
continue;
var val = takeValue(ws, j + 1);
if (!val.length && i + 1 < lines.length)
val = takeValue(wordsOf(lines[i + 1]), 0);
return { seg: val.join(' '), line: lines[i].trim() };
}
}
return null;
}
function muftiOfficeList() {
if (global.GMTMuftiBank)
return GMTMuftiBank.list().map(function (o) { return { key: o.key, city: o.city, name: o.name, addr: o.addr || '', aliases: o.aliases || [] }; });
var d = (global.GMTOffices && global.GMTOffices.data && global.GMTOffices.data['المفتي']) || {}, out = [];
Object.keys(d).forEach(function (c) { (d[c] || []).forEach(function (o) { out.push({ key: c + '|' + o.name, city: c, name: o.name, addr: o.addr || '' }); }); });
return out;
}
function bestNgram(toks, target) {
var t0 = skel(target).replace(/[0-9]+/g, '').replace(/\s+/g, ' ').trim(), t = noAl(t0), tw = t.split(' ').length, best = 0;
if (!t)
return 0;
var keepAl = t0 !== t && t.replace(/\s+/g, '').length <= 3, f = keepAl ? function (x) { return x; } : noAl, tt = keepAl ? t0 : t;
for (var n = Math.max(1, tw - 1); n <= tw + 1; n++) {
for (var i = 0; i + n <= toks.length; i++) {
var g = toks.slice(i, i + n);
best = Math.max(best, sim(f(g.join(' ')), tt));
if (n >= 2)
best = Math.max(best, sim(g.map(f).join(''), tt.replace(/\s+/g, '')));
}
}
return best;
}
var GEN_LEAD = /^(خلف|امام|أمام|جانب|بجانب|قرب|مقابل|بالقرب من|شرقي|غربي|شمالي|جنوبي)\s+/;
function officeVariants(o) {
var out = [o.name].concat(o.aliases || []), n = String(o.name || '').trim(), k = 0;
while (GEN_LEAD.test(n) && k++ < 3) {
n = n.replace(GEN_LEAD, '').trim();
if (n.split(/\s+/).join('').length >= 4)
out.push(n);
}
var ws = n.replace(/[0-9٠-٩]+/g, ' ').split(/\s+/).filter(Boolean);
if (ws.length >= 3 && (ws[0] + ws[1]).length >= 8)
out.push(ws[0] + ' ' + ws[1]);
return out;
}
function matchBranch(seg) {
var toks = String(seg || '').split(/[\s\-–—_\/.,،:]+/).map(bareW)
.filter(function (w) { return /[؀-ۿ]/.test(w); }).map(function (w) { return skel(w.replace(/[0-9٠-٩]+/g, '')); })
.filter(function (w) { return w.length >= 2; });
if (!toks.length)
return { key: null, confident: false, candidates: [], text: seg || '' };
var list = muftiOfficeList().map(function (o) {
var offS = officeVariants(o).reduce(function (m, n) { return Math.max(m, bestNgram(toks, n)); }, 0), cityS = bestNgram(toks, o.city);
var aw = String(o.addr).split(/\s+/).filter(function (w) { return w.length >= 3; }).map(skel);
var addrS = aw.length ? aw.filter(function (w) { return toks.some(function (t) { return sim(noAl(t), noAl(w)) >= 0.85; }); }).length / aw.length : 0;
return { key: o.key, city: o.city, offS: offS, cityS: cityS, score: offS * 0.7 + cityS * 0.3 + addrS * 0.05 };
}).sort(function (a, b) { return (b.score - a.score) || ((a.city === 'حلب' ? 0 : 1) - (b.city === 'حلب' ? 0 : 1)); });
var top = list[0], second = list[1];
var nw = function (x) { return noAl(skel(String(x.key.split('|')[1] || '').replace(/[0-9٠-٩]+/g, ' '))).split(/\s+/).filter(Boolean); };
var inside = function (a, b) { var A = nw(a), B = nw(b); return A.length < B.length && A.every(function (w) { return B.indexOf(w) !== -1; }); };
if (top && second && top.city === second.city && top.offS >= 0.95 && second.offS >= 0.95) {
var lg = inside(second, top) ? top : inside(top, second) ? second : null;
if (lg) {
var sh = lg === top ? second : top;
list = [lg].concat(list.filter(function (x) { return x !== lg && x !== sh; }));
top = lg;
second = list[1];
}
}
var nested = !!top && list.some(function (x) { return x !== top && x.city === top.city && inside(top, x); });
var confident = !!top && !nested && top.score >= 0.82 && top.offS >= 0.8 && (!second || top.score - second.score >= 0.12);
var cands = list.filter(function (x) { return x.score >= 0.5; }).slice(0, 4).map(function (x) { return x.key; });
if (!confident && top && top.offS < 0.8) {
var city = list.filter(function (x) { return x.cityS >= 0.85; }).map(function (x) { return x.city; })[0];
if (city)
cands = list.filter(function (x) { return x.city === city; }).slice(0, 6).map(function (x) { return x.key; });
}
return { key: confident ? top.key : null, confident: confident, candidates: cands, text: seg, best: top ? { key: top.key, score: +top.score.toFixed(2) } : null };
}
function bankOther(seg, m) {
var t = String(seg || '').replace(/\s*[-–—]\s*/g, ' - ').replace(/\s+/g, ' ').trim();
if (!t)
return null;
var city = '', office = '';
if (/ - /.test(t)) {
city = t.split(' - ')[0].trim();
office = t.split(' - ').slice(1).join(' ').trim();
}
else {
var w = t.split(' ');
city = w[0] || '';
office = w.slice(1).join(' ');
}
var words = function (x) { return noAl(skel(String(x || '').replace(/[0-9٠-٩]+/g, ' '))).split(/\s+/).filter(function (z) { return z.length >= 2; }); };
var mw = m && m.confident && m.key ? words(m.key.split('|')[1]) : [];
var cos = ['مسارات', 'القدموس'];
for (var i = 0; i < cos.length; i++) {
var mo = matchOther(cos[i], { city: city, office: office, text: t });
if (!mo.confident)
continue;
var ow = words(mo.office);
var subset = mw.length && mw.length < ow.length && mw.every(function (x) { return ow.indexOf(x) !== -1; });
if (!mw.length || subset)
return { company: cos[i], key: mo.key };
}
return null;
}
var CELL = [0.38, 0.36, 1, 0.72], BAND = [0, 0.25, 1, 0.8];
var MARK_TOP = [0, 0, 1, 0.38], MARK_FOOT = [0, 0.74, 1, 1];
function median3(cv) {
var w = cv.width, h = cv.height, c = cv.getContext('2d'), id = c.getImageData(0, 0, w, h), d = id.data, g = new Uint8Array(w * h), o = new Uint8Array(w * h), i, x, y;
for (i = 0; i < w * h; i++)
g[i] = Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
var p = new Uint8Array(9), t;
function op(a, b) { if (p[a] > p[b]) {
t = p[a];
p[a] = p[b];
p[b] = t;
} }
for (y = 0; y < h; y++)
for (x = 0; x < w; x++) {
var q = y * w + x;
if (y === 0 || x === 0 || y === h - 1 || x === w - 1) {
o[q] = g[q];
continue;
}
p[0] = g[q - w - 1];
p[1] = g[q - w];
p[2] = g[q - w + 1];
p[3] = g[q - 1];
p[4] = g[q];
p[5] = g[q + 1];
p[6] = g[q + w - 1];
p[7] = g[q + w];
p[8] = g[q + w + 1];
op(1, 2);
op(4, 5);
op(7, 8);
op(0, 1);
op(3, 4);
op(6, 7);
op(1, 2);
op(4, 5);
op(7, 8);
op(0, 3);
op(5, 8);
op(4, 7);
op(3, 6);
op(1, 4);
op(2, 5);
op(4, 7);
op(4, 2);
op(6, 4);
op(4, 2);
o[q] = p[4];
}
for (i = 0; i < w * h; i++) {
d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = o[i];
}
c.putImageData(id, 0, 0);
return cv;
}
function grayOf(w, h) {
var head = 'P5\n' + w + ' ' + h + '\n255\n', pgm = new Uint8Array(head.length + w * h);
for (var i = 0; i < head.length; i++)
pgm[i] = head.charCodeAt(i);
return { width: w, height: h, g: pgm.subarray(head.length), pgm: pgm };
}
function unrule(o) {
var w = o.width, h = o.height, d = o.g, x, y, i, run;
var hist = new Uint32Array(256), tot = w * h, acc = 0, med = 255;
for (i = 0; i < tot; i++)
hist[d[i]]++;
for (i = 0; i < 256; i++) {
acc += hist[i];
if (acc >= tot / 2) {
med = i;
break;
}
}
var TH = Math.min(140, med * 0.55), wipe = [], wiped = 0;
for (y = 0; y < h; y++) {
run = 0;
for (x = 0; x <= w; x++) {
if (x < w && d[y * w + x] < TH)
run++;
else {
if (run >= w * 0.25)
wipe.push([y * w + x - run, 1, run]);
run = 0;
}
}
}
for (x = 0; x < w; x++) {
run = 0;
for (y = 0; y <= h; y++) {
if (y < h && d[y * w + x] < TH)
run++;
else {
if (run >= h * 0.6)
wipe.push([(y - run) * w + x, w, run]);
run = 0;
}
}
}
wipe.forEach(function (r) { wiped += r[2]; });
if (!wipe.length || wiped > tot * 0.08)
return o;
wipe.forEach(function (r) { for (i = 0; i < r[2]; i++)
d[r[0] + i * r[1]] = med; });
return o;
}
function noiseOf(o) {
var w = o.width, h = o.height, d = o.g, p = new Uint8Array(9), t, sum = 0, cnt = 0;
function op(a, b) { if (p[a] > p[b]) {
t = p[a];
p[a] = p[b];
p[b] = t;
} }
var step = Math.max(1, Math.floor(Math.sqrt(w * h / 20000)));
for (var y = 1; y < h - 1; y += step)
for (var x = 1; x < w - 1; x += step) {
var k = 0;
for (var dy = -1; dy <= 1; dy++)
for (var dx = -1; dx <= 1; dx++)
p[k++] = d[(y + dy) * w + x + dx];
var g = p[4];
op(1, 2);
op(4, 5);
op(7, 8);
op(0, 1);
op(3, 4);
op(6, 7);
op(1, 2);
op(4, 5);
op(7, 8);
op(0, 3);
op(5, 8);
op(4, 7);
op(3, 6);
op(1, 4);
op(2, 5);
op(4, 7);
op(4, 2);
op(6, 4);
op(4, 2);
sum += Math.abs(g - p[4]);
cnt++;
}
return cnt ? sum / cnt : 0;
}
var NOISY = 2.5;
function rotBox(rot, b) {
return rot === 90 ? [b[1], 1 - b[2], b[3], 1 - b[0]] : rot === 180 ? [1 - b[2], 1 - b[3], 1 - b[0], 1 - b[1]] :
rot === 270 ? [1 - b[3], b[0], 1 - b[1], b[2]] : b;
}
function rotCanvas(c, rot) {
if (!rot)
return c;
var side = rot === 90 || rot === 270, o = newCanvas(side ? c.height : c.width, side ? c.width : c.height), x = o.getContext('2d');
x.translate(o.width / 2, o.height / 2);
x.rotate(rot * Math.PI / 180);
x.drawImage(c, -c.width / 2, -c.height / 2);
return o;
}
var ARA_MARGIN = 0;
function araBox(DS, img, corners, rot, box, dn, margin, mode) {
mode = mode === 'bw' ? 'bw' : 'color';
var max = 2400, G = DS.rectGeom(img, corners), L0 = Math.max(G.w, G.h), sF = L0 < 700 ? Math.min(3, 900 / L0) : Math.min(1, max / L0);
var rb = rotBox(rot, box), m = margin == null ? ARA_MARGIN : margin, pb;
if (m > 0) {
var eb = [Math.max(0, rb[0] - m), Math.max(0, rb[1] - m), Math.min(1, rb[2] + m), Math.min(1, rb[3] + m)], pe = DS.processBox(img, corners, eb, mode);
var sx = pe.width / (eb[2] - eb[0]), sy = pe.height / (eb[3] - eb[1]), ox = Math.round((rb[0] - eb[0]) * sx), oy = Math.round((rb[1] - eb[1]) * sy);
pb = newCanvas(Math.max(8, Math.round((rb[2] - rb[0]) * sx)), Math.max(8, Math.round((rb[3] - rb[1]) * sy)));
pb.getContext('2d').drawImage(pe, ox, oy, pb.width, pb.height, 0, 0, pb.width, pb.height);
}
else
pb = DS.processBox(img, corners, rb, mode);
var cv0 = rotCanvas(pb, rot);
if (dn)
cv0 = median3(cv0);
return araFinish(cv0, sF * Math.min(2, max / (sF * Math.max(cv0.width, cv0.height))), true);
}
function araCanvas(im, rot, box, dn) {
var max = 2400, cv0 = crop(im, [0, 0, 1, 1], rot, max);
if (box) {
var x0 = Math.round(cv0.width * box[0]), y0 = Math.round(cv0.height * box[1]);
var bw = Math.max(8, Math.round(cv0.width * (box[2] - box[0]))), bh = Math.max(8, Math.round(cv0.height * (box[3] - box[1]))), bc = newCanvas(bw, bh);
bc.getContext('2d').drawImage(cv0, x0, y0, bw, bh, 0, 0, bw, bh);
cv0 = bc;
}
if (dn)
cv0 = median3(cv0);
return araFinish(cv0, Math.min(2, max / Math.max(cv0.width, cv0.height)), !!box);
}
function sepOf(h, n) {
var sum = 0, i;
for (i = 0; i < 256; i++)
sum += i * h[i];
var sB = 0, wB = 0, best = 0;
for (i = 0; i < 256; i++) {
wB += h[i];
if (!wB)
continue;
var wF = n - wB;
if (!wF)
break;
sB += i * h[i];
var mB = sB / wB, mF = (sum - sB) / wF, bv = wB * wF * (mB - mF) * (mB - mF);
if (bv > best)
best = bv;
}
return Math.sqrt(best) / n;
}
function stretch(g, h, n) {
var lo = 0, hi = 255, c = 0;
while (lo < 255 && (c += h[lo]) < n * .01)
lo++;
c = 0;
while (hi > 0 && (c += h[hi]) < n * .01)
hi--;
if (hi - lo < 10)
return;
var k = 255 / (hi - lo);
for (var i = 0; i < g.length; i++) {
var x = (g[i] - lo) * k;
g[i] = x < 0 ? 0 : x > 255 ? 255 : x;
}
}
function araFinish(cv0, k, isBox) {
var cv = newCanvas(cv0.width * k, cv0.height * k);
var c = cv.getContext('2d');
c.imageSmoothingQuality = 'high';
c.drawImage(cv0, 0, 0, cv.width, cv.height);
var d = c.getImageData(0, 0, cv.width, cv.height).data, o = grayOf(cv.width, cv.height), g = o.g;
var g2 = new Uint8Array(g.length), h1 = new Float64Array(256), h2 = new Float64Array(256);
for (var i = 0, j = 0; j < g.length; i += 4, j++) {
var a = d[i], b = d[i + 1], e = d[i + 2];
g[j] = a > b ? (a > e ? a : e) : (b > e ? b : e);
g2[j] = a < b ? (a < e ? a : e) : (b < e ? b : e);
h1[g[j]]++;
h2[g2[j]]++;
}
if (sepOf(h2, g.length) > sepOf(h1, g.length) * 1.25) {
stretch(g2, h2, g.length);
o.g = g2;
o.chan = 'min';
}
return isBox ? unrule(o) : o;
}
function toPGM(cv) {
if (cv.pgm)
return cv.pgm;
var w = cv.width, h = cv.height, d = cv.getContext('2d').getImageData(0, 0, w, h).data, head = 'P5\n' + w + ' ' + h + '\n255\n', g = new Uint8Array(head.length + w * h), i, j;
for (i = 0; i < head.length; i++)
g[i] = head.charCodeAt(i);
for (i = 0, j = head.length; i < d.length; i += 4, j++)
g[j] = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
return g;
}
function readMufti(file, opts) {
return __awaiter(this, void 0, void 0, function () {
var t0, stage, Lp, getL, L, out, _a, fastDone, fastP, numBox, noteCodes, bcP, bcDone, printedSeen, printedAt, unrot, origDigitsP, cancelled, textP, bc, cands, e_3, tr, b, p, src, bo;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
opts = opts || {};
t0 = Date.now(), stage = function (k) { try {
if (opts.onStage)
opts.onStage(k);
}
catch (_) { } };
Lp = null, getL = function () { return Lp || (Lp = loadImage(file)); };
if (!opts.geom) return [3, 1];
_a = null;
return [3, 3];
case 1: return [4, getL()];
case 2:
_a = _b.sent();
_b.label = 3;
case 3:
L = _a, out = { type: null, barcode: null, printed: null, tracking: null, branch: null, text: '', rot: 0 };
_b.label = 4;
case 4:
_b.trys.push([4, , 10, 11]);
fastP = new Promise(function (ok) { fastDone = ok; });
numBox = function (b) { if (b && opts.onNumBox) {
try {
opts.onNumBox(b);
}
catch (_) { }
} };
noteCodes = function (x) {
if (out.other || !x)
return;
var co = otherOf('', [x.raw].concat(x.all || []));
if (co) {
out.other = { company: co, rot: x.upright != null ? x.upright : null, by: 'code' };
out.codes = { raw: x.raw, all: x.all || [], upright: x.upright };
}
};
fastP.then(function (f) { if (f && f.box)
numBox(f.box); });
fastP.then(function (f) { if (opts.onUpright) {
try {
opts.onUpright(f && f.upright != null ? f.upright : null);
}
catch (_) { }
} });
stage('barcode');
bcP = (function () {
return __awaiter(this, void 0, void 0, function () {
var numDone, bc;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
numDone = function () { return (printedSeen && Date.now() - printedAt > 3000) || cancelled() || !!(opts.numDone && opts.numDone()); };
return [4, readTracking(file, { ocr: false, quick: !!opts.lite, budgetMs: 10000, onFast: function (f) { fastDone(f); }, stop: numDone })];
case 1:
bc = _a.sent();
fastDone(null);
noteCodes(bc);
if (opts.lite) {
if (bc.number && opts.onTracking && !out.other) {
try {
opts.onTracking({ status: 'barcode', number: bc.number });
}
catch (_) { }
}
return [2, bc];
}
if (!(!bc.number && !numDone() && opts.original && opts.original !== file)) return [3, 3];
return [4, readTracking(opts.original, { ocr: false, quick: true, stop: numDone })];
case 2:
bc = _a.sent();
noteCodes(bc);
_a.label = 3;
case 3:
if (bc.number && opts.onTracking && !out.other) {
try {
opts.onTracking({ status: 'barcode', number: bc.number });
}
catch (_) { }
}
return [2, bc];
}
});
});
})();
bcDone = null, printedSeen = false, printedAt = 0;
unrot = function (r, p) { return r === 90 ? [p[1], 1 - p[0]] : r === 180 ? [1 - p[0], 1 - p[1]] : r === 270 ? [1 - p[1], p[0]] : p; };
origDigitsP = (opts.lite || opts.original) ? null : (function () {
return __awaiter(this, void 0, void 0, function () {
var f, known, eng, Lo, r, cv, er, words, rk0, top;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, Promise.race([fastP, new Promise(function (z) { setTimeout(z, 1500); })])];
case 1:
f = _a.sent();
if ((f && f.number) || (bcDone && bcDone.number) || cancelled())
return [2, null];
known = !!(f && f.upright != null);
return [4, getOCR()];
case 2:
eng = _a.sent();
return [4, getL()];
case 3:
Lo = _a.sent(), r = known ? f.upright : 0;
if ((bcDone && bcDone.number) || cancelled())
return [2, null];
cv = enhance(crop(Lo.im, [0, 0, 1, 1], r, 2400), 'contrast');
return [4, eng.recognize(toPGM(cv), {}, { blocks: true })];
case 4:
er = _a.sent(), words = [];
((er.data && er.data.blocks) || []).forEach(function (b) {
(b.paragraphs || []).forEach(function (pg) {
(pg.lines || []).forEach(function (ln) {
(ln.words || []).forEach(function (wd) { words.push({ text: wd.text, bbox: wd.bbox, confidence: wd.confidence }); });
});
});
});
if (!known) {
words = words.filter(function (wd) { return (wd.confidence || 0) >= 75; });
if (!words.length)
return [2, null];
}
rk0 = rankCandidates(words, cv.height, cv.width), top = rk0.filter(function (c) { return c.number.length >= 6 && c.number.length <= 9 && (c.tr || c.score >= 6); })[0];
if (top)
words.forEach(function (wd) {
if (wd.bbox && digitsOfWord(wd.text) === top.number)
numBox(boxOf([unrot(r, [wd.bbox.x0 / cv.width, wd.bbox.y0 / cv.height]), unrot(r, [wd.bbox.x1 / cv.width, wd.bbox.y1 / cv.height])], 0.15));
});
return [2, { rot: r, cands: rk0 }];
}
});
});
})().catch(function () { return null; });
cancelled = function () { return !!(opts.cancel && opts.cancel()) || !!(opts.stopOnOther && out.other); };
bcP.then(function (x) { bcDone = x; }, function () { fastDone(null); });
textP = (function () {
return __awaiter(this, void 0, void 0, function () {
function asImg(cv) { try {
cv.naturalWidth = cv.width;
cv.naturalHeight = cv.height;
}
catch (_) { } return cv; }
function virtSrc(g) {
var G = DS.rectGeom(g.img, g.corners), V = { virt: true, width: G.w, height: G.h, naturalWidth: G.w, naturalHeight: G.h, _f: null };
var dims = [g.img.naturalWidth || g.img.width, g.img.naturalHeight || g.img.height];
V.ara = function (rot, box, dn, mode) { return boxIn(file, g.corners, rot, box, dn, dims, mode).then(function (o) { return o || araBox(DS, g.img, g.corners, rot, box, dn, null, mode); }); };
V.full = function () {
var mk = function () { return DS.process(g.img, g.corners, 0, 'color'); };
return V._f || (V._f = Promise.resolve(g.full).then(function (cv) { return cv || mk(); }, mk).then(asImg));
};
return V;
}
function processed(mode) {
return __awaiter(this, void 0, void 0, function () {
var pc, im, _a, d;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (mode === 'color' && opts.srcCanvas) {
try {
pc = opts.srcCanvas();
if (pc)
return [2, asImg(pc)];
}
catch (_) { }
}
if (!DS || !DS.process || !DS.detectNorm)
return [2, null];
_a = gImg;
if (_a) return [3, 2];
return [4, getL()];
case 1:
_a = (_b.sent()).im;
_b.label = 2;
case 2:
im = _a;
try {
d = gCorners ? { corners: gCorners } : DS.detectNorm(im, 0);
gCorners = d.corners;
return [2, asImg(DS.process(im, d.corners, 0, mode))];
}
catch (_) {
return [2, null];
}
return [2];
}
});
});
}
function attempt(im, rot, tag, box, dn, mode) {
return __awaiter(this, void 0, void 0, function () {
var useDn, acv, _a;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (!!box) return [3, 2];
return [4, fullOf(im)];
case 1:
im = _b.sent();
_b.label = 2;
case 2:
useDn = !!(dn || noisy === true);
if (!im.virt) return [3, 4];
return [4, im.ara(rot, box, useDn, mode)];
case 3:
_a = _b.sent();
return [3, 5];
case 4:
_a = araCanvas(im, rot, box, useDn);
_b.label = 5;
case 5:
acv = _a;
if (noisy === null) {
noisy = noiseOf(acv) > NOISY;
out.noise = noisy;
if (opts.trace)
opts.trace.push({ noise: +noiseOf(acv).toFixed(2) });
}
return [2, ara.recognize(toPGM(acv)).then(function (res) {
var txt = (res && res.data && res.data.text) || '', sc = structScore(txt), sg = sourceSegment(txt), m = sg ? matchBranch(sg.seg) : null;
if (!out.other) {
var oc = otherOf(txt);
if (oc)
out.other = { company: oc, rot: rot, by: 'text' };
}
var ob = sg ? bankOther(sg.seg, m) : null;
if (ob) {
if (!out.other)
out.other = { company: ob.company, rot: rot, by: 'bank' };
if (m)
m = Object.assign({}, m, { key: null, confident: false });
}
var a = { rot: rot, txt: txt, sc: sc, src: sg, m: m, rank: (m && m.confident ? 1000 : 0) + (sg ? 100 : 0) + sc, tag: tag, box: box || null, dn: useDn };
if (opts.trace)
opts.trace.push({ rot: rot, struct: sc, src: !!sg, conf: !!(m && m.confident), mode: tag + (box ? '/' + (box === CELL ? 'cell' : box === BAND ? 'band' : 'mark') : '') + (dn ? '/dn' : '') });
return a;
})];
}
});
});
}
var araLoad, fastVal, up, lateUp, DS, srcIm, gCorners, gImg, fullOf, asIsBest, Lq, araQ, qw, qh, qRots, qi, qres, qt, qsc, qsg, qm, qo, qb, qa, g, _5, isAsIs, ara, w, h, rots, best, noisy, tagOf, cellRots, triedCell, cellBest, cr, ac, af, _a, ad, aw, bandRot, ab, r, a, bw, a2, oim, orot, _b, a3, rk, eng, digitsOn, hasTr, digitsBox, bxk, _6, seen2, addC, od, _c, _d, _e, foot, _g, _h, _j;
return __generator(this, function (_k) {
switch (_k.label) {
case 0:
if (opts.lite && !opts.lite.text)
return [2, []];
araLoad = getARA();
fastVal = null;
fastP.then(function (f) { fastVal = f; });
up = null;
lateUp = function () { if (up == null && fastVal && fastVal.upright != null) {
up = fastVal.upright;
return true;
} return false; };
if (opts.lite && opts.lite.rot != null)
up = opts.lite.rot;
DS = global.GMTDocScan, srcIm = null, gCorners = opts.corners || null, gImg = null;
fullOf = function (im) {
return __awaiter(this, void 0, void 0, function () { var _a; return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (!(im && im.virt)) return [3, 2];
return [4, im.full()];
case 1:
_a = _b.sent();
return [3, 3];
case 2:
_a = im;
_b.label = 3;
case 3: return [2, _a];
}
}); });
};
asIsBest = null;
if (!(opts.asIsFirst && !opts.original && !opts.lite && !cancelled())) return [3, 9];
return [4, getL()];
case 1:
Lq = _k.sent();
return [4, araLoad];
case 2:
araQ = _k.sent();
if (!(up == null)) return [3, 4];
return [4, Promise.race([fastP, new Promise(function (z) { setTimeout(z, 600); })])];
case 3:
_k.sent();
lateUp();
_k.label = 4;
case 4:
qw = Lq.im.naturalWidth || Lq.im.width, qh = Lq.im.naturalHeight || Lq.im.height;
qRots = up != null ? [up] : (qw >= qh ? [0, 180, 90] : [270, 90, 0]);
stage('ara');
qi = 0;
_k.label = 5;
case 5:
if (!(qi < qRots.length && !cancelled())) return [3, 8];
return [4, araQ.recognize(toPGM(araCanvas(Lq.im, qRots[qi], null, false)))];
case 6:
qres = _k.sent();
qt = (qres && qres.data && qres.data.text) || '', qsc = structScore(qt), qsg = sourceSegment(qt), qm = qsg ? matchBranch(qsg.seg) : null;
if (!out.other) {
qo = otherOf(qt);
if (qo)
out.other = { company: qo, rot: qRots[qi], by: 'text' };
}
qb = qsg ? bankOther(qsg.seg, qm) : null;
if (qb) {
if (!out.other)
out.other = { company: qb.company, rot: qRots[qi], by: 'bank' };
if (qm)
qm = Object.assign({}, qm, { key: null, confident: false });
}
qa = { rot: qRots[qi], txt: qt, sc: qsc, src: qsg, m: qm, rank: (qm && qm.confident ? 1000 : 0) + (qsg ? 100 : 0) + qsc, tag: 'as-is', box: null, dn: false };
if (opts.trace)
opts.trace.push({ rot: qa.rot, struct: qsc, src: !!qsg, conf: !!(qm && qm.confident), mode: 'as-is-first' });
if (!asIsBest || qa.rank > asIsBest.rank)
asIsBest = qa;
if ((qm && qm.confident) || qsc >= 3)
return [3, 8];
_k.label = 7;
case 7:
qi++;
return [3, 5];
case 8:
if (asIsBest && asIsBest.m && asIsBest.m.confident) {
L = Lq;
srcIm = Lq.im;
}
else if (up == null && asIsBest && asIsBest.sc >= 3)
up = asIsBest.rot;
_k.label = 9;
case 9:
if (!(!opts.original && !srcIm)) return [3, 15];
g = null;
if (!opts.geom) return [3, 13];
_k.label = 10;
case 10:
_k.trys.push([10, 12, , 13]);
return [4, opts.geom()];
case 11:
g = _k.sent();
return [3, 13];
case 12:
_5 = _k.sent();
g = null;
return [3, 13];
case 13:
if (cancelled()) {
out.cancelled = true;
return [2, null];
}
if (g && g.cv) {
srcIm = asImg(g.cv);
gCorners = g.corners || gCorners;
}
else if (g && g.img && g.corners && DS && DS.processBox && DS.rectGeom) {
gImg = g.img;
gCorners = g.corners;
try {
srcIm = virtSrc(g);
}
catch (_) {
srcIm = null;
}
}
if (!!srcIm) return [3, 15];
return [4, processed('color')];
case 14:
srcIm = _k.sent();
_k.label = 15;
case 15:
if (!!srcIm) return [3, 17];
return [4, getL()];
case 16:
L = _k.sent();
srcIm = L.im;
_k.label = 17;
case 17:
isAsIs = function () { return !!opts.original || !!(L && srcIm === L.im); };
if (!(!opts.geom && up == null)) return [3, 19];
return [4, Promise.race([fastP, new Promise(function (z) { setTimeout(z, 600); })])];
case 18:
_k.sent();
_k.label = 19;
case 19:
stage('ara');
return [4, araLoad];
case 20:
ara = _k.sent();
lateUp();
w = srcIm.naturalWidth || srcIm.width, h = srcIm.naturalHeight || srcIm.height;
rots = w >= h ? [0, 180, 90, 270] : [270, 90, 0, 180], best = (asIsBest && asIsBest.m && asIsBest.m.confident) ? asIsBest : null;
if (up != null)
rots = opts.lite ? [up] : [up].concat(rots.filter(function (x) { return x !== up; }));
if (opts.trace)
opts.trace.push({ upright: up });
noisy = null;
tagOf = function () { return isAsIs() ? 'as-is' : 'color'; };
cellRots = up != null ? [up] : rots, triedCell = {}, cellBest = null;
cr = 0;
_k.label = 21;
case 21:
if (!(cr < cellRots.length && !(best && best.m && best.m.confident) && !cancelled())) return [3, 31];
if (lateUp()) {
if (triedCell[up])
return [3, 31];
cellRots = [up];
cr = 0;
}
triedCell[cellRots[cr]] = 1;
return [4, attempt(srcIm, cellRots[cr], tagOf(), CELL)];
case 22:
ac = _k.sent();
if (!cellBest || ac.rank > cellBest.rank)
cellBest = ac;
if (ac.m && ac.m.confident)
best = ac;
if (!(!(best && best.m && best.m.confident) && srcIm.virt && (ac.src || ac.sc >= 2 || up != null) && !cancelled())) return [3, 25];
_a = attempt;
return [4, srcIm.full()];
case 23: return [4, _a.apply(void 0, [_k.sent(), cellRots[cr], tagOf(), CELL])];
case 24:
af = _k.sent();
if (af.m && af.m.confident)
best = af;
else if (af.rank > ac.rank)
ac = af;
_k.label = 25;
case 25:
if (!(!(best && best.m && best.m.confident) && (ac.src || up != null) && !ac.dn && !cancelled())) return [3, 27];
return [4, attempt(srcIm, cellRots[cr], tagOf(), CELL, true)];
case 26:
ad = _k.sent();
if (ad.m && ad.m.confident)
best = ad;
_k.label = 27;
case 27:
if (!(!(best && best.m && best.m.confident) && srcIm.virt && (cellBest.sc >= 2 || ac.src || up != null) && !cancelled())) return [3, 29];
return [4, attempt(srcIm, cellRots[cr], 'bw', CELL, false, 'bw')];
case 28:
aw = _k.sent();
if (aw.m && aw.m.confident)
best = aw;
_k.label = 29;
case 29:
if (cellBest.sc >= 2)
return [3, 31];
_k.label = 30;
case 30:
cr++;
return [3, 21];
case 31:
if (lateUp() || (up != null && rots[0] !== up && !opts.lite))
rots = [up].concat(rots.filter(function (x) { return x !== up; }));
bandRot = up != null ? up : (cellBest && cellBest.sc >= 2 ? cellBest.rot : null);
if (up == null && bandRot != null && rots[0] !== bandRot)
rots = [bandRot].concat(rots.filter(function (x) { return x !== bandRot; }));
if (!(bandRot != null && !(best && best.m && best.m.confident) && !cancelled())) return [3, 33];
return [4, attempt(srcIm, bandRot, tagOf(), BAND)];
case 32:
ab = _k.sent();
if (ab.m && ab.m.confident)
best = ab;
_k.label = 33;
case 33:
r = 0;
_k.label = 34;
case 34:
if (!(r < rots.length && !(best && best.m && best.m.confident) && !cancelled())) return [3, 37];
return [4, attempt(srcIm, rots[r], tagOf())];
case 35:
a = _k.sent();
if (!best || a.rank > best.rank)
best = a;
if (a.m && a.m.confident)
return [3, 37];
if (up != null && r === 0 && (a.src || a.sc >= 3))
return [3, 37];
if (r >= 1 && best.sc >= 3 && best.src)
return [3, 37];
_k.label = 36;
case 36:
r++;
return [3, 34];
case 37:
if (!best) {
out.cancelled = true;
return [2, null];
}
if (!(!(best.m && best.m.confident) && best.sc >= 2 && !cancelled())) return [3, 40];
return [4, processed('bw')];
case 38:
bw = _k.sent();
if (!bw) return [3, 40];
return [4, attempt(bw, best.rot, 'bw')];
case 39:
a2 = _k.sent();
if (a2.rank > best.rank)
best = a2;
_k.label = 40;
case 40:
if (!(!(best.m && best.m.confident) && !isAsIs() && !cancelled())) return [3, 44];
_b = gImg;
if (_b) return [3, 42];
return [4, getL()];
case 41:
_b = (_k.sent()).im;
_k.label = 42;
case 42:
oim = _b, orot = best.sc >= 2 || up == null ? best.rot : up;
return [4, attempt(oim, orot, 'orig')];
case 43:
a3 = _k.sent();
if (a3.rank > best.rank)
best = a3;
_k.label = 44;
case 44:
out.text = best.txt;
out.rot = best.rot;
out._best = best;
if (best.m && best.m.confident && opts.onBranch && (receiptType(best.txt).kind === 'mufti' || !otherCompany(best.txt))) {
try {
opts.onBranch({ key: best.m.key, confident: true, candidates: best.m.candidates || [], text: best.m.text || '' });
}
catch (_) { }
}
if (best.sc < 2 && !(best.m && best.m.confident))
return [2, null];
rk = [];
if (!!(bcDone && bcDone.number)) return [3, 58];
if (cancelled()) {
out.cancelled = true;
return [2, []];
}
stage('digits');
return [4, getOCR()];
case 45:
eng = _k.sent();
digitsOn = function (im) {
return __awaiter(this, void 0, void 0, function () {
var cv, _a, er, words;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
_a = crop;
return [4, fullOf(im)];
case 1:
cv = _a.apply(void 0, [_b.sent(), [0, 0, 1, 1], best.rot, 2400]);
if (noisy)
cv = median3(cv);
cv = enhance(cv, 'contrast');
return [4, eng.recognize(toPGM(cv), {}, { blocks: true })];
case 2:
er = _b.sent(), words = [];
((er.data && er.data.blocks) || []).forEach(function (b) {
(b.paragraphs || []).forEach(function (pg) {
(pg.lines || []).forEach(function (ln) {
(ln.words || []).forEach(function (wd) { words.push({ text: wd.text, bbox: wd.bbox, confidence: wd.confidence }); });
});
});
});
out.engText = (out.engText ? out.engText + '\n' : '') + ((er.data && er.data.text) || '');
return [2, rankCandidates(words, cv.height, cv.width)];
}
});
});
};
hasTr = function (l) { return l.some(function (c) { return c.tr && c.number.length >= 6; }); };
digitsBox = function () {
return __awaiter(this, void 0, void 0, function () {
var BX, c0, fc, bx0, by1, kk, cv, er, words;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
BX = [0.45, -0.07, 1.03, 0.4];
if (srcIm.virt)
c0 = rotCanvas(DS.processBox(gImg, gCorners, rotBox(best.rot, BX), 'color'), best.rot);
else {
fc = crop(srcIm, [0, 0, 1, 1], best.rot, 2400), bx0 = Math.round(fc.width * 0.45), by1 = Math.round(fc.height * 0.4);
c0 = newCanvas(fc.width - bx0, by1);
c0.getContext('2d').drawImage(fc, bx0, 0, fc.width - bx0, by1, 0, 0, fc.width - bx0, by1);
}
kk = srcIm.virt ? Math.min(2, 2400 / Math.max(srcIm.width, srcIm.height)) : 1, cv = newCanvas(c0.width * kk, c0.height * kk);
cv.getContext('2d').drawImage(c0, 0, 0, cv.width, cv.height);
if (noisy)
cv = median3(cv);
cv = enhance(cv, 'contrast');
return [4, eng.setParameters({ tessedit_pageseg_mode: '6' })];
case 1:
_a.sent();
_a.label = 2;
case 2:
_a.trys.push([2, , 4, 6]);
return [4, eng.recognize(toPGM(cv), {}, { blocks: true })];
case 3:
er = _a.sent(), words = [];
((er.data && er.data.blocks) || []).forEach(function (b) {
(b.paragraphs || []).forEach(function (pg) {
(pg.lines || []).forEach(function (ln) {
(ln.words || []).forEach(function (wd) { words.push({ text: wd.text, bbox: wd.bbox, confidence: wd.confidence }); });
});
});
});
out.engText = (out.engText ? out.engText + '\n' : '') + ((er.data && er.data.text) || '');
return [2, rankCandidates(words, cv.height, cv.width).map(function (c) { c.tr = c.number.length >= 6; return c; })];
case 4: return [4, eng.setParameters({ tessedit_pageseg_mode: '11' })];
case 5:
_a.sent();
return [7];
case 6: return [2];
}
});
});
};
return [4, digitsOn(srcIm)];
case 46:
rk = _k.sent();
if (!(!hasTr(rk) && !cancelled() && !(bcDone && bcDone.number) && DS && (!srcIm.virt || (gImg && gCorners)))) return [3, 50];
_k.label = 47;
case 47:
_k.trys.push([47, 49, , 50]);
return [4, digitsBox()];
case 48:
bxk = _k.sent();
if (hasTr(bxk))
rk = bxk.concat(rk);
return [3, 50];
case 49:
_6 = _k.sent();
return [3, 50];
case 50:
if (!(!hasTr(rk) && !isAsIs() && !cancelled() && !(bcDone && bcDone.number))) return [3, 57];
seen2 = {};
rk.forEach(function (c) { seen2[c.number] = c; });
addC = function (list) { list.forEach(function (c) { if (seen2[c.number]) {
seen2[c.number].score = Math.max(seen2[c.number].score, c.score);
seen2[c.number].tr = seen2[c.number].tr || c.tr;
}
else {
seen2[c.number] = c;
rk.push(c);
} }); };
if (!origDigitsP) return [3, 52];
return [4, origDigitsP];
case 51:
_c = _k.sent();
return [3, 53];
case 52:
_c = null;
_k.label = 53;
case 53:
od = _c;
if (od && od.cands.length)
addC(od.cands);
if (!(!hasTr(rk) && !cancelled() && (!od || od.rot !== best.rot))) return [3, 56];
_d = addC;
_e = digitsOn;
return [4, getL()];
case 54: return [4, _e.apply(void 0, [(_k.sent()).im])];
case 55:
_d.apply(void 0, [_k.sent()]);
_k.label = 56;
case 56:
rk.sort(function (a, b) { return b.score - a.score; });
_k.label = 57;
case 57:
if (rk.some(function (c) { return c.tr; })) {
printedSeen = true;
printedAt = Date.now();
}
_k.label = 58;
case 58:
if (!(best.m && best.m.confident && receiptType(best.txt + '\n' + (out.engText || '')).kind !== 'mufti')) return [3, 61];
if (cancelled()) {
out.cancelled = true;
return [2, rk];
}
stage('mark');
return [4, attempt(srcIm, best.rot, 'mark', MARK_FOOT)];
case 59:
foot = (_k.sent()).txt;
out.text = best.txt + '\n' + foot;
out.footText = foot;
if (!(receiptType(foot).kind !== 'mufti' && !foreignFooter(foot))) return [3, 61];
_g = out;
_h = _g.text;
_j = '\n';
return [4, attempt(srcIm, best.rot, 'mark', MARK_TOP)];
case 60:
_g.text = _h + (_j + (_k.sent()).txt);
_k.label = 61;
case 61: return [2, rk];
}
});
});
})();
textP.catch(function () { });
return [4, bcP.catch(function (e) { out.barcodeError = (e && e.message) || String(e); return { number: null }; })];
case 5:
bc = _b.sent();
if (bc.number)
out.barcode = { number: bc.number, raw: bc.raw, how: bc.how };
cands = null;
_b.label = 6;
case 6:
_b.trys.push([6, 8, , 9]);
return [4, textP];
case 7:
cands = _b.sent();
return [3, 9];
case 8:
e_3 = _b.sent();
out.textError = (e_3 && e_3.message) || String(e_3);
return [3, 9];
case 9:
cands = cands || [];
tr = cands.filter(function (c) { return c.tr && c.number.length >= 6; });
out.printed = tr.length ? { number: tr[0].number, candidates: tr.slice(0, 4).map(function (c) { return c.number; }) } : null;
out.allDigits = cands.slice(0, 6).map(function (c) { return c.number; });
b = out.barcode && out.barcode.number, p = out.printed && out.printed.number;
if (b && cands.some(function (c) { return c.number === b; }))
out.tracking = { status: 'match', number: b };
else if (b && p)
out.tracking = { status: 'differ', barcode: b, printed: p };
else if (b)
out.tracking = { status: 'barcode', number: b };
else if (p)
out.tracking = { status: 'printed', number: p, candidates: out.printed.candidates };
else
out.tracking = { status: 'none' };
out.type = receiptType(out.text + '\n' + (out.engText || ''));
if (out.textError && out.type.kind !== 'mufti' && !String(out.text || '').trim()) {
out.type.why = 'تعذّر تحميل قارئ النصّ — تحقّق من الاتصال ثمّ «أعد المحاولة»';
out.ocrMissing = true;
}
src = (out._best && out._best.src) || sourceSegment(out.text);
out.branch = src ? ((out._best && out._best.src === src && out._best.m) || matchBranch(src.seg)) : { key: null, confident: false, candidates: [], text: '' };
delete out._best;
if (src)
out.branch.line = src.line;
out.foreign = out.type.kind !== 'mufti' && otherCompany(out.text, out.footText);
bo = (src && out.type.kind !== 'mufti') ? bankOther(src.seg, out.branch) : null;
if (bo) {
out.foreign = true;
out.branch.confident = false;
out.branch.key = null;
if (!out.other)
out.other = { company: bo.company, rot: out.rot != null ? out.rot : null, by: 'bank' };
}
if (out.type.kind !== 'mufti' && out.branch.confident && !out.foreign)
out.type = { kind: 'mufti', why: 'سطر «المصدر» بفرعٍ من فروع المفتي', struct: out.type.struct };
if (out.type.kind !== 'mufti') {
out.branch.confident = false;
out.branch.key = null;
}
out.company = out.type.kind === 'mufti' ? 'المفتي' : companyOf(out.text + '\n' + (out.engText || '') + '\n' + (out.footText || ''));
if (bo && !OTHER_CO[out.company])
out.company = bo.company;
return [3, 11];
case 10:
if (Lp)
Lp.then(function (x) { try {
URL.revokeObjectURL(x.url);
}
catch (_) { } }, function () { });
return [7];
case 11:
out.ms = Date.now() - t0;
return [2, out];
}
});
});
}
var OTHER_CO = {
'القدموس': { kind: 'qadmous', marks: ['القدموس', 'للخدمات', 'البريدية', 'الحوالات', 'الدفع', 'الاشعار', 'الطباعة', 'الطرد'] },
'مسارات': { kind: 'masarat', marks: ['مسارات', 'اكسبرس', 'الطرود', 'فاتورة', 'للاستعلام', 'البضاعة', 'العرسل', 'نسخة'] }
};
var SHARED_MARKS = ['المصدر', 'الوجهة', 'المرسل', 'المجموع'].map(skel);
function marksOf(text, co) {
var s = skel(text), n = 0;
(OTHER_CO[co] ? OTHER_CO[co].marks : []).forEach(function (k) { if (s.indexOf(skel(k)) !== -1)
n++; });
return n;
}
var STRONG_CO = { 'القدموس': ['القدموس', 'للخدمات', 'البريدية', 'الاشعار', 'الطباعة'], 'مسارات': ['مسارات', 'اكسبرس', 'فاتورة', 'للاستعلام'] };
function otherOf(text, raws) {
var codes = raws || [];
for (var i = 0; i < codes.length; i++) {
var r = latin(String(codes[i] || '')).trim();
if (!r)
continue;
if (/^[0-9A-Za-z]{11}$/.test(r) && /[A-Za-z]/.test(r) && qadNumber(r))
return 'القدموس';
if (masFromQR(r))
return 'مسارات';
}
if (!text || receiptType(text).kind === 'mufti')
return null;
var byName = companyOf(text);
if (OTHER_CO[byName])
return byName;
var s = skel(text), n = {};
Object.keys(STRONG_CO).forEach(function (co) { n[co] = STRONG_CO[co].filter(function (k) { return s.indexOf(skel(k)) !== -1; }).length; });
if (n['القدموس'] >= 2 && !n['مسارات'])
return 'القدموس';
if (n['مسارات'] >= 2 && !n['القدموس'])
return 'مسارات';
return null;
}
function receiverOf(text) {
var lines = String(text || '').split(/\n+/);
for (var i = 0; i < lines.length; i++) {
var ws = lines[i].split(/\s+/).filter(Boolean), at = -1;
for (var j = 0; j < ws.length - 1; j++) {
var a = skel(bareW(ws[j])), b = skel(bareW(ws[j + 1]));
if (sim(noAl(a), skel('مرسل')) >= 0.75 && (sim(b.replace(/^[اا]/, ''), skel('ليه')) >= 0.66 || /^[الإا]?لٮه:?$/.test(b))) {
at = j + 2;
break;
}
}
if (at < 0)
continue;
var out = [];
for (var k = at; k < ws.length && out.length < 4; k++) {
var w = bareW(ws[k]);
if (!w || /^[-–—:|]+$/.test(w))
continue;
if (/[0-9٠-٩]/.test(w))
break;
var sw = skel(w);
if (['هاٮڡ', 'الهاٮڡ', 'الموٮاٮل', 'الوحهه', 'المصدر', 'الٮارٮح'].some(function (x) { return sim(sw, x) >= 0.75; }))
break;
if (/[؀-ۿ]/.test(w) && !/^(.)\1+$/.test(w))
out.push(w);
}
while (out.length > 1 && out[out.length - 1].length <= 2)
out.pop();
if (out.length)
return out.join(' ');
}
return '';
}
function sharedOf(text) { var s = skel(text); return SHARED_MARKS.filter(function (k) { return s.indexOf(k) !== -1; }).length; }
function qadNumber(text) {
var fix = function (d) { return d.replace(/[Oo]/g, '0').replace(/[Il]/g, '1').replace(/[Ss]/g, '5').replace(/B/g, '8'); };
var t = latin(String(text || '')).replace(/[€£(]/g, 'C');
var toks = t.split(/[\s|,;:]+/);
for (var i = 0; i < toks.length; i++) {
var w = toks[i].replace(/[^0-9A-Za-z]/g, ''), m = w.match(/^2?(6[0-9A-Za-z]{2})([A-Za-z])([0-9OoIlSsB]{6})$/);
if (m)
return '2' + m[1] + m[2].toUpperCase() + fix(m[3]);
m = w.match(/^([0-9][0-9A-Za-z])([BCbc])([0-9OoIlSsB]{6})$/);
if (m)
return '26' + m[1] + m[2].toUpperCase() + fix(m[3]);
}
var j = t.match(/(?:^|[^0-9A-Za-z])2?(6[0-9A-Za-z]{2})\s+([A-Za-z])\s*(\d{6})(?![0-9])/);
if (j)
return '2' + j[1] + j[2].toUpperCase() + j[3];
return null;
}
function masFromQR(raw) { var m = /#[^#]*#\s*(\d{6,8})_/.exec(latin(String(raw || ''))); return m ? m[1] : null; }
function canvasOf(src, rot, maxSide) {
var w0 = src.naturalWidth || src.width, h0 = src.naturalHeight || src.height, S = Math.min(1, (maxSide || 1600) / Math.max(w0, h0)), w = Math.round(w0 * S), h = Math.round(h0 * S);
var sw = rot % 180 ? h : w, sh = rot % 180 ? w : h, cv = newCanvas(sw, sh), c = cv.getContext('2d');
c.translate(sw / 2, sh / 2);
c.rotate(rot * Math.PI / 180);
c.drawImage(src, -w / 2, -h / 2, w, h);
return cv;
}
function subCanvas(cv, r, minW) {
var x = Math.max(0, Math.round(r[0] * cv.width)), y = Math.max(0, Math.round(r[1] * cv.height));
var w = Math.min(cv.width - x, Math.round(r[2] * cv.width)), h = Math.min(cv.height - y, Math.round(r[3] * cv.height));
var S = Math.max(1, Math.min(3, (minW || 1300) / Math.max(1, w))), o = newCanvas(Math.max(1, Math.round(w * S)), Math.max(1, Math.round(h * S)));
var c = o.getContext('2d');
c.imageSmoothingQuality = 'high';
c.drawImage(cv, x, y, w, h, 0, 0, o.width, o.height);
return o;
}
function linesOf(res) {
var out = [];
(((res && res.data) || {}).blocks || []).forEach(function (b) {
(b.paragraphs || []).forEach(function (pg) {
(pg.lines || []).forEach(function (ln) {
out.push({ text: ln.text || '', bbox: ln.bbox, words: (ln.words || []).map(function (wd) { return { text: wd.text, bbox: wd.bbox, conf: wd.confidence }; }) });
});
});
});
return out;
}
var K_STOPS2 = ['الوجهة', 'التاريخ', 'الفرع', 'المرسل'].map(skel);
function otherSource(lines, pageW, co, th) {
th = th || 0.67;
for (var i = 0; i < lines.length; i++) {
var ws = lines[i].words, at = -1;
for (var j = 0; j < ws.length; j++) {
var bw = bareW(ws[j].text);
if (!bw)
continue;
if (isKey(bw, K_SRC, th) || isKey(bw.replace(/^و/, ''), K_SRC, th)) {
at = j;
break;
}
var gl = bw.indexOf(':') > 0 ? bw.split(':')[0] : '';
if (gl && isKey(gl, K_SRC, th)) {
at = j;
break;
}
}
if (at < 0)
continue;
var mid = ws[at].bbox ? (ws[at].bbox.x0 + ws[at].bbox.x1) / 2 : pageW * 0.75, lim = Math.min(pageW * 0.5, mid - pageW * 0.3);
var inCell = function (wd) { return co !== 'القدموس' || !wd.bbox || (wd.bbox.x0 + wd.bbox.x1) / 2 > lim; };
var val = [];
for (var k = at + 1; k < ws.length; k++) {
if (!inCell(ws[k]))
continue;
var t = bareW(ws[k].text);
if (!t || /^[-–—:؛.]+$/.test(t)) {
if (val.length && /[-–—]/.test(ws[k].text))
val.push('-');
continue;
}
if (K_STOPS2.some(function (s2) { return isKey(t, s2, 0.7); }))
break;
val.push(t);
if (val.length >= 6)
break;
}
var glued = String(ws[at].text || '').split(/[:：]/)[1];
if (glued && bareW(glued))
val.unshift(bareW(glued));
var city = '', office = '';
var joined = val.join(' ').replace(/\s*-\s*/g, ' - ').trim();
if (/ - /.test(joined)) {
city = joined.split(' - ')[0].trim();
office = joined.split(' - ').slice(1).join(' ').trim();
}
else {
var vw = joined.split(/\s+/).filter(Boolean);
city = vw[0] || '';
office = vw.slice(1).join(' ');
}
if (co === 'القدموس' && lines[i + 1]) {
var below = lines[i + 1].words.filter(function (wd) { return wd.bbox && (wd.bbox.x0 + wd.bbox.x1) / 2 > lim; })
.map(function (wd) { return bareW(wd.text); }).filter(Boolean).join(' ');
office = [office, below].filter(Boolean).join(' ');
}
return { city: city, office: office, text: (city + (office ? ' — ' + office : '')).trim(), line: lines[i].text };
}
return null;
}
function citySource(lines, co) {
var cities = Object.keys(officesOf(co));
for (var i = 0; i < lines.length; i++) {
var ws = lines[i].words.map(function (wd) { return bareW(wd.text); }).filter(Boolean);
for (var j = 0; j < ws.length; j++) {
var w = skel(noAl(ws[j])), c = cities.filter(function (x) { return w.length >= 3 && sim(skel(noAl(x)), w) >= 0.75; })[0];
if (!c)
continue;
var rest = ws.slice(j + 1).join(' ').replace(/^[-–—\s]+/, '').trim();
if (!rest && lines[i + 1])
rest = lines[i + 1].words.map(function (wd) { return bareW(wd.text); }).filter(Boolean).slice(0, 3).join(' ');
return { city: c, office: rest, text: c + (rest ? ' — ' + rest : ''), line: lines[i].text, relaxed: true };
}
}
return null;
}
function officesOf(co) { try {
return (global.GMTOffices && global.GMTOffices.data && global.GMTOffices.data[co]) || {};
}
catch (_) {
return {};
} }
function matchOther(co, src) {
var out = { key: null, confident: false, candidates: [], text: src ? src.text : '', city: '', office: '', phone: '' };
if (!src)
return out;
var D = officesOf(co), cities = Object.keys(D), cs = skel(noAl(src.city || ''));
var city = cities.filter(function (c) { return cs && (skel(noAl(c)) === cs || sim(skel(noAl(c)), cs) >= 0.75); })[0] || '';
var pool = [];
(city ? [city] : cities).forEach(function (c) { (D[c] || []).forEach(function (o) { pool.push({ c: c, o: o }); }); });
var ofs = String(src.office || '').replace(/^م\s*\.?\s+/, '').trim();
var sk = function (x) { return skel(noAl(x)).replace(/\s+/g, ''); };
var ws = ofs.split(/\s+/).filter(function (w) { return sk(w).length >= 3; });
if (!ws.length) {
out.city = city;
return out;
}
var vars = co === 'مسارات' ? [ofs].concat(ws.length > 1 ? [ws.slice(0, 2).join(' ')] : [])
: ws.slice(0, city ? 6 : 2).concat(ws.slice(0, city ? 5 : 1).map(function (w, i) { return w + ' ' + ws[i + 1]; }).filter(function (x) { return !/undefined/.test(x); }));
var sc = pool.map(function (x) {
var n = sk(x.o.name || ''), v = 0;
vars.forEach(function (q) { var qq = sk(q); if (qq.length >= 3)
v = Math.max(v, qq === n ? 1 : sim(n, qq)); });
return { x: x, v: v };
}).sort(function (a, b) { return b.v - a.v; });
out.candidates = sc.filter(function (z) { return z.v >= 0.5; }).slice(0, 3).map(function (z) { return z.x.c + '|' + z.x.o.name; });
var top = sc[0];
var w0 = (ofs.split(/\s+/)[0] || '');
if (top && top.v === 1 && !/^ال/.test(w0) && /^ال/.test(top.x.o.name || '')) {
var pre = pool.filter(function (x) { var nm = String(x.o.name || '').split(/\s+/); return x !== top.x && nm.length > 1 && skel(nm[0]) === skel(w0) && (!city || x.c === top.x.c); });
if (pre.length) {
out.candidates = pre.map(function (x) { return x.c + '|' + x.o.name; }).concat([top.x.c + '|' + top.x.o.name]).slice(0, 3);
out.city = top.x.c;
return out;
}
}
if (top && top.v >= 0.75 && !(sc[1] && sc[1].v >= top.v - 0.02 && sc[1].x.o.name !== top.x.o.name)) {
out.key = top.x.c + '|' + top.x.o.name;
out.confident = true;
out.city = top.x.c;
out.office = top.x.o.name;
out.phone = top.x.o.phone || '';
}
else
out.city = city;
return out;
}
function readSat(file, opts) {
return __awaiter(this, void 0, void 0, function () {
var cancelled, rawCodes, codeResult, barcodeNumber, barcodeRaw, text, textNumber, rot, L, addRaw, collect, supplied, tracker, _7, i, parsed, stopped, worker, requested, rotations, found, j, angle, cv, res, attempt, matches, decision;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
opts = opts || {};
if (!global.GMTSatLabel || typeof global.GMTSatLabel.decide !== 'function')
throw new Error('GMTSatLabel غير محمّلة');
cancelled = function () { try {
return !!(opts.cancel && opts.cancel());
}
catch (_) {
return true;
} };
rawCodes = [], codeResult = null, barcodeNumber = null, barcodeRaw = '', text = '', textNumber = null, rot = opts.rot == null ? 0 : Number(opts.rot), L = null;
if (cancelled()) {
return [2, { company: 'سات', type: { kind: 'sat', why: 'ملصق سات' }, barcode: null, printed: null,
tracking: global.GMTSatLabel.decide({ company: 'سات' }), text: '', reader: 'sat', rot: rot, cancelled: true }];
}
addRaw = function (v) { if (typeof v === 'string' && v.trim() && rawCodes.indexOf(v) === -1)
rawCodes.push(v); };
collect = function (v) {
if (!v)
return;
if (typeof v === 'string') {
addRaw(v);
return;
}
if (Array.isArray(v)) {
v.forEach(collect);
return;
}
if (typeof v !== 'object')
return;
addRaw(v.raw);
if (Array.isArray(v.all))
v.all.forEach(collect);
addRaw(v.number);
};
supplied = Object.prototype.hasOwnProperty.call(opts, 'codes') && opts.codes !== undefined && opts.codes !== null;
if (!supplied) return [3, 1];
codeResult = opts.codes;
collect(opts.codes);
return [3, 5];
case 1:
tracker = global.GMTReceipt && typeof global.GMTReceipt.readTracking === 'function' ? global.GMTReceipt.readTracking : readTracking;
_a.label = 2;
case 2:
_a.trys.push([2, 4, , 5]);
return [4, tracker(file, { ocr: false, budgetMs: opts.budgetMs || 8000, stop: cancelled })];
case 3:
codeResult = _a.sent();
collect(codeResult);
return [3, 5];
case 4:
_7 = _a.sent();
codeResult = null;
return [3, 5];
case 5:
for (i = 0; i < rawCodes.length; i++) {
parsed = global.GMTSatLabel.parse(rawCodes[i], { company: 'سات' });
if (parsed && parsed.ok) {
barcodeNumber = parsed.number;
barcodeRaw = rawCodes[i];
break;
}
}
if (barcodeNumber && typeof opts.onTracking === 'function') {
try {
opts.onTracking({ status: 'barcode', number: barcodeNumber });
}
catch (_) { }
}
if (cancelled()) {
stopped = global.GMTSatLabel.decide({ barcode: barcodeNumber, text: '', company: 'سات' });
return [2, { company: 'سات', type: { kind: 'sat', why: 'ملصق سات' }, barcode: barcodeNumber ? { number: barcodeNumber, raw: barcodeRaw } : null,
printed: null, tracking: stopped, text: '', reader: 'sat', rot: rot, cancelled: true }];
}
if (barcodeNumber) {
return [2, { company: 'سات', type: { kind: 'sat', why: 'ملصق سات' }, barcode: { number: barcodeNumber, raw: barcodeRaw },
printed: null, tracking: global.GMTSatLabel.decide({ barcode: barcodeNumber, company: 'سات' }), text: '', reader: 'sat', rot: rot }];
}
_a.label = 6;
case 6:
_a.trys.push([6, , 13, 14]);
return [4, loadImage(file)];
case 7:
L = _a.sent();
return [4, getOCR()];
case 8:
worker = _a.sent();
requested = rot, rotations = [];
[0, requested, 90, 180, 270].forEach(function (r) {
r = ((Number(r) % 360) + 360) % 360;
if ([0, 90, 180, 270].indexOf(r) !== -1 && rotations.indexOf(r) === -1)
rotations.push(r);
});
found = [];
j = 0;
_a.label = 9;
case 9:
if (!(j < rotations.length && !cancelled())) return [3, 12];
angle = rotations[j], cv = canvasOf(L.im, angle, 2000);
return [4, worker.recognize(toPGM(cv), {}, { blocks: true, text: true })];
case 10:
res = _a.sent();
attempt = String((res && res.data && res.data.text) || '');
if (attempt.trim())
text = text ? text + '\n' + attempt : attempt;
matches = global.GMTSatLabel.fromText(attempt);
if (matches.length) {
found = matches;
textNumber = matches.length === 1 ? matches[0] : null;
rot = angle;
return [3, 12];
}
if (j === 0)
rot = angle;
_a.label = 11;
case 11:
j++;
return [3, 9];
case 12:
decision = global.GMTSatLabel.decide({ barcode: barcodeNumber, text: text, company: 'سات' });
return [2, { company: 'سات', type: { kind: 'sat', why: 'ملصق سات' },
barcode: barcodeNumber ? { number: barcodeNumber, raw: barcodeRaw } : null,
printed: textNumber ? { number: textNumber } : null, tracking: decision,
text: text, reader: 'sat', rot: rot, cancelled: cancelled() || undefined }];
case 13:
if (L && L.url) {
try {
URL.revokeObjectURL(L.url);
}
catch (_) { }
}
return [7];
case 14: return [2];
}
});
});
}
function readOther(file, opts) {
return __awaiter(this, void 0, void 0, function () {
var t0, co, out, cancelled, tm, L, bcStop, bcVal, bcDone, bcSlow, bcP, raws, qB, mB, codeCo, bcSaid, onCodes, finish, DS, page, d, ara, best, pw, ph, tall, wide, axis, order, done2, scs, orient, first, rest, rawToo, _a, mt, det, C, eng, er, elines, etext, printed, pBox, nc, nr, cands, W, Hh, src, bands, dw, y0, bi, crop0, vars, vi, r2, l2, s2, w0, bN;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
opts = opts || {};
t0 = Date.now(), co = OTHER_CO[opts.company] ? opts.company : null;
out = { company: co, type: { kind: 'unknown', why: '' }, barcode: null, printed: null, tracking: { status: 'none' }, branch: { key: null, confident: false, candidates: [], text: '' }, text: '', rot: 0 };
cancelled = function () { return !!(opts.cancel && opts.cancel()); };
tm = function (k) { if (opts.debug)
(out._t = out._t || []).push(k + ':' + (Date.now() - t0)); };
return [4, loadImage(file)];
case 1:
L = _b.sent();
_b.label = 2;
case 2:
_b.trys.push([2, , 29, 30]);
bcStop = false, bcVal = opts.codes || null, bcDone = !!opts.codes, bcSlow = false;
bcP = opts.codes ? Promise.resolve(opts.codes)
: readTracking(file, { ocr: false, budgetMs: opts.budgetMs || 8000, stop: function () { return bcStop || cancelled(); },
onStage: function (k) { if (k === 'enhanced' || k === 'ocr')
bcSlow = true; } }).catch(function () { return null; });
raws = [], qB = null, mB = null, codeCo = null, bcSaid = false;
onCodes = function () {
var bc = bcVal;
raws = [];
qB = null;
mB = null;
if (bc) {
if (bc.raw)
raws.push(bc.raw);
(bc.all || []).forEach(function (r) { if (typeof r === 'string')
raws.push(r); });
}
raws.forEach(function (r) { if (!qB)
qB = qadNumber(r) && /^[0-9A-Za-z]{11}$/.test(latin(r).trim()) ? qadNumber(r) : qB; if (!mB)
mB = masFromQR(r); });
if (!mB && bc && bc.number && /^\d{7}$/.test(bc.number))
mB = bc.number;
codeCo = qB ? 'القدموس' : (mB && raws.some(function (r) { return /masarat/i.test(r); })) ? 'مسارات' : null;
var early = (co || codeCo) === 'القدموس' ? qB : (co || codeCo) === 'مسارات' ? mB : null;
if (early && !out.barcode)
out.barcode = { number: early, raw: raws[0] || '' };
if (early && opts.onTracking && !bcSaid) {
bcSaid = true;
try {
opts.onTracking({ status: 'barcode', number: early });
}
catch (_) { }
}
};
bcP.then(function (x) { bcVal = x; bcDone = true; tm('codes'); onCodes(); });
finish = function () { bcStop = true; };
if (cancelled()) {
out.cancelled = true;
finish();
return [2, out];
}
DS = global.GMTDocScan, page = L.im;
if (!opts.scanned && DS && DS.detectNorm && DS.process) {
try {
d = DS.detectNorm(L.im, 0);
if (d && d.ok)
page = DS.process(L.im, d.corners, 0, 'color');
}
catch (_) { }
}
tm('page');
return [4, getARA()];
case 3:
ara = _b.sent(), best = null;
tm('ara');
pw = page.naturalWidth || page.width, ph = page.naturalHeight || page.height, tall = ph > pw * 1.15, wide = pw > ph * 1.15;
axis = ((co === 'مسارات' && tall) || (co === 'القدموس' && wide)) ? [90, 270, 0, 180] : (co && (tall || wide)) ? [0, 180, 90, 270] : [0, 90, 270, 180];
order = [opts.rot, bcVal && bcVal.upright].concat(axis).filter(function (v, i, a) { return v != null && a.indexOf(v) === i; });
done2 = {}, scs = [];
orient = function (src, rots) {
return __awaiter(this, void 0, void 0, function () {
var oi, key, cvR, rr, _tk, txt, q1, m1, sh, sc;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
oi = 0;
_a.label = 1;
case 1:
if (!(oi < rots.length && !cancelled())) return [3, 4];
key = (src === L.im ? 'raw' : 'page') + rots[oi];
if (done2[key])
return [3, 3];
done2[key] = 1;
cvR = canvasOf(src, rots[oi], 1500);
return [4, ara.recognize(toPGM(cvR), {}, { blocks: true })];
case 2:
rr = _a.sent();
_tk = 'rot' + rots[oi] + (src === L.im && page !== L.im ? 'raw' : '');
txt = (rr.data && rr.data.text) || '';
q1 = marksOf(txt, 'القدموس'), m1 = marksOf(txt, 'مسارات'), sh = sharedOf(txt), sc = Math.max(q1, m1) + sh;
tm(_tk + '=' + sc);
if (!best || sc > best.sc)
best = { rot: rots[oi], sc: sc, q: q1, m: m1, txt: txt, res: rr, cv: cvR, src: src };
if (sc >= 4)
return [2, true];
scs.push(sc);
if (best.sc >= 2 && scs.length >= 2 && scs.slice().sort(function (x, y) { return y - x; })[1] <= best.sc - 2)
return [2, true];
_a.label = 3;
case 3:
oi++;
return [3, 1];
case 4: return [2, false];
}
});
});
};
first = order.slice(0, 2), rest = order.slice(2);
return [4, orient(page, first)];
case 4:
if (!(!(_b.sent()) && !cancelled())) return [3, 10];
rawToo = page !== L.im;
_a = rawToo && best && best.sc <= 1;
if (!_a) return [3, 6];
return [4, orient(L.im, first)];
case 5:
_a = (_b.sent());
_b.label = 6;
case 6:
if (!_a) return [3, 7];
return [3, 10];
case 7: return [4, orient(best && best.src === L.im ? L.im : page, rest)];
case 8:
if (!(!(_b.sent()) && rawToo && best && best.sc <= 1)) return [3, 10];
return [4, orient(L.im, order)];
case 9:
_b.sent();
_b.label = 10;
case 10:
if (!best || cancelled()) {
out.cancelled = cancelled();
finish();
return [2, out];
}
out.rot = best.rot;
out.text = best.txt;
mt = receiptType(best.txt);
det = codeCo || (best.q >= 2 && best.q > best.m ? 'القدموس' : best.m >= 2 && best.m > best.q ? 'مسارات' : null);
if (!det && mt.kind === 'mufti') {
out.type = { kind: 'mufti', why: mt.why };
out.company = 'المفتي';
finish();
return [2, out];
}
if (det) {
out.company = det;
out.type = { kind: OTHER_CO[det].kind, why: codeCo ? 'رمز الإيصال' : 'اسم الشركة وكلماتها في الإيصال' };
}
else if (co)
out.type = { kind: 'unsure', why: 'لم تُقرأ علامات «' + co + '» بوضوح' };
C = out.company || co;
return [4, getOCR()];
case 11:
eng = _b.sent();
return [4, eng.recognize(toPGM(best.cv), {}, { blocks: true })];
case 12:
er = _b.sent(), elines = linesOf(er), etext = (er.data && er.data.text) || '';
tm('eng');
printed = null, pBox = null;
if (!(C === 'القدموس')) return [3, 15];
elines.some(function (ln) { return ln.words.some(function (wd) { var n = qadNumber(wd.text); if (n) {
printed = n;
pBox = wd.bbox;
return true;
} return false; }); });
if (!printed)
printed = qadNumber(etext.replace(/\s+(?=\d{6}\b)/g, ''));
if (!(!printed && !cancelled())) return [3, 14];
nc = subCanvas(best.cv, [0.2, 0.1, 0.75, 0.24], 1400);
return [4, eng.recognize(toPGM(nc), {}, { blocks: true })];
case 13:
nr = _b.sent();
linesOf(nr).some(function (ln) { return ln.words.some(function (wd) { var n = qadNumber(wd.text); if (n) {
printed = n;
return true;
} return false; }); });
if (!printed)
printed = qadNumber(((nr.data && nr.data.text) || '').replace(/\s+(?=\d{6}\b)/g, ''));
if (opts.debug)
(out._dbg = out._dbg || {}).numCrop = (nr.data && nr.data.text || '').replace(/\s+/g, ' ').slice(0, 200);
_b.label = 14;
case 14: return [3, 16];
case 15:
if (C === 'مسارات') {
cands = [];
elines.forEach(function (ln) { ln.words.forEach(function (wd) { var raw = latin(wd.text), t = raw.replace(/[^0-9]/g, ''); if (/^[1-9]\d{6}$/.test(t) && !/\d-\d/.test(raw) && wd.bbox)
cands.push({ n: t, y: wd.bbox.y0, b: wd.bbox }); }); });
cands.sort(function (a, b) { return a.y - b.y; });
if (cands[0] && cands[0].y < best.cv.height * 0.45) {
printed = cands[0].n;
pBox = cands[0].b;
}
}
_b.label = 16;
case 16:
if (printed)
out.printed = { number: printed };
if (printed && !bcSaid && opts.onTracking) {
bcSaid = true;
try {
opts.onTracking({ status: 'printed', number: printed, co: C });
}
catch (_) { }
}
if (cancelled()) {
out.cancelled = true;
finish();
return [2, out];
}
W = best.cv.width, Hh = best.cv.height, src = otherSource(linesOf(best.res), W, C);
if (opts.debug) {
out._dbg = out._dbg || {};
out._dbg.lines = linesOf(best.res).map(function (l) { return l.text.trim(); }).filter(Boolean).slice(0, 14);
out._dbg.eng = etext.replace(/\s+/g, ' ').slice(0, 240);
out._dbg.src1 = src;
out._dbg.tries = order;
}
if (!(!src || !src.city)) return [3, 22];
bands = [];
if (C === 'مسارات') {
dw = null;
elines.some(function (ln) { return ln.words.some(function (wd) { if (/20\d\d[\/.-]\d\d?[\/.-]\d\d?/.test(latin(wd.text)) && wd.bbox) {
dw = wd.bbox;
return true;
} return false; }); });
if (dw)
bands.push([Math.min(0.85, dw.x1 / W), Math.max(0, dw.y0 / Hh - 0.035), 1 - Math.min(0.85, dw.x1 / W), (dw.y1 - dw.y0) / Hh + 0.07]);
bands.push([0.55, pBox ? Math.max(0, pBox.y1 / Hh - 0.02) : 0.15, 0.45, 0.3]);
}
else {
y0 = pBox ? (pBox.y1 / Hh) : 0.22;
bands.push([0.5, Math.max(0, y0 - 0.01), 0.5, 0.13], [0.42, Math.max(0, y0 - 0.01), 0.58, 0.2]);
}
bi = 0;
_b.label = 17;
case 17:
if (!(bi < bands.length && !cancelled())) return [3, 22];
crop0 = subCanvas(best.cv, bands[bi], 1300), vars = [crop0, araFinish(crop0, 1, true), enhance(crop0, 'contrast'), enhance(crop0, 'bin')];
vi = 0;
_b.label = 18;
case 18:
if (!(vi < vars.length && !cancelled())) return [3, 21];
return [4, ara.recognize(vars[vi].pgm || toPGM(vars[vi]), {}, { blocks: true })];
case 19:
r2 = _b.sent(), l2 = linesOf(r2);
tm('band' + bi + '/' + vi);
s2 = otherSource(l2, vars[vi].width, C, 0.6) || citySource(l2, C);
if (opts.debug) {
(out._dbg.crop = out._dbg.crop || []).push(bi + '/' + vi + ': ' + l2.map(function (l) { return l.text.trim(); }).filter(Boolean).slice(0, 4).join(' ⏎ '));
}
if (s2 && (s2.city || s2.office)) {
if (!src || matchOther(C, s2).confident)
src = s2;
if (matchOther(C, s2).confident)
return [3, 22];
}
_b.label = 20;
case 20:
vi++;
return [3, 18];
case 21:
bi++;
return [3, 17];
case 22:
out.branch = matchOther(C, src);
try {
if (opts.onBranch && out.branch.confident)
opts.onBranch(out.branch);
}
catch (_) { }
if (!(!bcDone && !cancelled())) return [3, 28];
if (!printed) return [3, 26];
w0 = Date.now();
_b.label = 23;
case 23:
if (!(!bcDone && !bcSlow && Date.now() - w0 < 6000 && !cancelled())) return [3, 25];
return [4, new Promise(function (z) { setTimeout(z, 100); })];
case 24:
_b.sent();
return [3, 23];
case 25: return [3, 28];
case 26: return [4, bcP];
case 27:
_b.sent();
_b.label = 28;
case 28:
finish();
if (bcDone)
onCodes();
if (!det && codeCo && !co) {
out.company = codeCo;
out.type = { kind: OTHER_CO[codeCo].kind, why: 'رمز الإيصال' };
}
bN = out.barcode && out.barcode.number;
out.tracking = bN && printed ? (bN.toLowerCase() === printed.toLowerCase() ? { status: 'match', number: bN } : { status: 'differ', barcode: bN, printed: printed })
: bN ? { status: 'barcode', number: bN } : printed ? { status: 'printed', number: printed, candidates: [printed] } : { status: 'none' };
return [3, 30];
case 29:
try {
URL.revokeObjectURL(L.url);
}
catch (_) { }
return [7];
case 30:
out.ms = Date.now() - t0;
return [2, out];
}
});
});
}
function readReceiver(file, opts) {
return __awaiter(this, void 0, void 0, function () {
var cancelled, L, ara, cv, tries, i, c, vars, v, res, txt, name;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
opts = opts || {};
cancelled = function () { return !!(opts.cancel && opts.cancel()); };
return [4, loadImage(file)];
case 1:
L = _a.sent();
_a.label = 2;
case 2:
_a.trys.push([2, , 10, 11]);
return [4, getARA()];
case 3:
ara = _a.sent(), cv = canvasOf(L.im, opts.rot || 0, 2000);
tries = [null, [0.5, 0, 0.5, 1], [0, 0, 0.5, 1], [0, 0.12, 1, 0.5]];
i = 0;
_a.label = 4;
case 4:
if (!(i < tries.length && !cancelled())) return [3, 9];
c = tries[i] ? subCanvas(cv, tries[i], 1400) : cv, vars = [araFinish(c, 1, true), c];
v = 0;
_a.label = 5;
case 5:
if (!(v < vars.length && !cancelled())) return [3, 8];
return [4, ara.recognize(vars[v].pgm || toPGM(vars[v]))];
case 6:
res = _a.sent(), txt = (res && res.data && res.data.text) || '', name = receiverOf(txt);
if (opts.trace)
opts.trace.push(i + '/' + v + ': ' + txt);
if (name)
return [2, name];
_a.label = 7;
case 7:
v++;
return [3, 5];
case 8:
i++;
return [3, 4];
case 9: return [2, ''];
case 10:
try {
URL.revokeObjectURL(L.url);
}
catch (_) { }
return [7];
case 11: return [2];
}
});
});
}
function phonesOf(line, strict) {
var g = latin(String(line || '')).match(/\d+/g) || [], out = [], RX = strict ? /^(?:00963|963|0)(9\d{8})$/ : /^(?:00963|963)?0?(9\d{8})$/;
for (var i = 0; i < g.length; i++) {
for (var j = i, s = ''; j < g.length && j < i + 4; j++) {
s += g[j];
var m = s.match(RX);
if (m) {
out.push(m[1]);
i = j;
break;
}
if (s.length > 14)
break;
}
}
return out;
}
function officePhone(p) { return muftiPhones().some(function (o) { if (o.indexOf(p) !== -1 || p.indexOf(o) !== -1)
return true; var a = o.slice(-9), d = 0; if (a.length !== 9 || p.length !== 9)
return false; for (var i = 0; i < 9; i++)
if (a[i] !== p[i])
d++; return d <= 2; }); }
function receiverPhoneOf(text, o) {
o = o || {};
var known = (o.known || []).map(String), rows = [];
String(text || '').split(/\n+/).forEach(function (ln) { var ps = phonesOf(ln, o.strict).filter(function (p) { return !officePhone(p); }); if (ps.length)
rows.push(ps); });
if (!rows.length)
return null;
var pick = function (p, how) { return { phone: '0' + p, phone4: p.slice(-4), how: how, known: known.indexOf(p.slice(-4)) !== -1 }; };
if (o.left)
return pick(rows[0][0], 'left');
var two = rows.filter(function (r) { return r.length >= 2; })[0];
if (two)
return pick(o.rtl ? two[two.length - 1] : two[0], 'row');
return null;
}
var MIN_CONF = 70, SURE = 85, PHONE_CELL = [0, 0.34, 0.58, 0.46], PHONE_CELL2 = [0, 0.2, 0.62, 0.7];
function readRecvPhone(file, opts) {
return __awaiter(this, void 0, void 0, function () {
var t0, cancelled, L, steps, engP, R0, _8, eng, w0, h0, rots, cvs, cvOf, done, readEng, wordConf, phoneIn, pend, keep, r, cell, c1, _a, c2, _b, r2, wide, q, g2, _c, ara, _9, R1, full, last, e, res3, _10, t3, g3;
return __generator(this, function (_d) {
switch (_d.label) {
case 0:
opts = opts || {};
t0 = Date.now(), cancelled = function () { return !!(opts.cancel && opts.cancel()); };
return [4, loadImage(file)];
case 1:
L = _d.sent(), steps = 0;
_d.label = 2;
case 2:
_d.trys.push([2, , 31, 32]);
engP = getOCR(), R0 = opts.rot;
if (!(R0 == null && opts.rotP)) return [3, 6];
_d.label = 3;
case 3:
_d.trys.push([3, 5, , 6]);
return [4, Promise.race([opts.rotP, new Promise(function (z) { setTimeout(function () { z(null); }, opts.rotWait || 700); })])];
case 4:
R0 = _d.sent();
return [3, 6];
case 5:
_8 = _d.sent();
R0 = null;
return [3, 6];
case 6: return [4, engP];
case 7:
eng = _d.sent(), w0 = L.im.naturalWidth || L.im.width, h0 = L.im.naturalHeight || L.im.height;
rots = R0 != null ? [R0] : (w0 >= h0 ? [0, 180, 90, 270] : [270, 90, 0, 180]);
cvs = {}, cvOf = function (rot) { return cvs[rot] || (cvs[rot] = canvasOf(L.im, rot, 1800)); };
done = function (got, via) { got.via = via; got.ms = Date.now() - t0; got.steps = steps; got.rot = via.rot; return got; };
readEng = function (c, clean) {
return __awaiter(this, void 0, void 0, function () {
var src, res, d, txt, words;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
steps++;
src = clean ? ((araFinish(c, 1, true) || {}).pgm || toPGM(c)) : toPGM(c);
return [4, eng.recognize(src, {}, { blocks: true, text: true })];
case 1:
res = _a.sent(), d = (res && res.data) || {}, txt = d.text || '', words = [];
(d.blocks || []).forEach(function (b) { (b.paragraphs || []).forEach(function (pg) { (pg.lines || []).forEach(function (ln) { (ln.words || []).forEach(function (wd) { words.push(wd); }); }); }); });
if (opts.trace)
opts.trace.push(steps + ': ' + txt.replace(/\n+/g, ' | '));
return [2, { txt: txt, words: words }];
}
});
});
};
wordConf = function (words, p) { var c = 0; words.forEach(function (wd) { if (latin(wd.text || '').replace(/\D/g, '').indexOf(p.slice(-8)) !== -1)
c = Math.max(c, wd.confidence || 0); }); return c; };
phoneIn = function (x) { var g = receiverPhoneOf(x.txt, { left: true, strict: true, known: opts.known }); if (!g)
return null; g.conf = Math.round(wordConf(x.words, g.phone)); if (R0 == null && g.conf < MIN_CONF)
return null; return g; };
pend = null, keep = function (g) { if (g && (!pend || g.conf > pend.conf))
pend = g; };
r = 0;
_d.label = 8;
case 8:
if (!(r < rots.length && !cancelled())) return [3, 12];
cell = subCanvas(cvOf(rots[r]), PHONE_CELL, 900);
_a = phoneIn;
return [4, readEng(cell, true)];
case 9:
c1 = _a.apply(void 0, [_d.sent()]);
if (c1 && c1.conf >= SURE)
return [2, done(c1, { rot: rots[r], how: 'خانة الموبايل' })];
if (cancelled())
return [3, 12];
_b = phoneIn;
return [4, readEng(cell, false)];
case 10:
c2 = _b.apply(void 0, [_d.sent()]);
if (c2 && (c2.conf >= SURE || (c1 && c1.phone === c2.phone)))
return [2, done(c2, { rot: rots[r], how: 'خانة الموبايل' })];
keep(c1);
keep(c2);
_d.label = 11;
case 11:
r++;
return [3, 8];
case 12:
r2 = 0;
_d.label = 13;
case 13:
if (!(r2 < rots.length && !cancelled())) return [3, 19];
wide = [PHONE_CELL2, [0, 0, 0.5, 1]];
q = 0;
_d.label = 14;
case 14:
if (!(q < wide.length && !cancelled())) return [3, 17];
_c = phoneIn;
return [4, readEng(subCanvas(cvOf(rots[r2]), wide[q], 1300), true)];
case 15:
g2 = _c.apply(void 0, [_d.sent()]);
if (g2 && (g2.conf >= SURE || (pend && pend.phone === g2.phone)))
return [2, done(g2, { rot: rots[r2], how: q ? 'يسار الإيصال' : 'خانة واسعة' })];
keep(g2);
_d.label = 16;
case 16:
q++;
return [3, 14];
case 17:
if (R0 == null && r2 >= 1)
return [3, 19];
_d.label = 18;
case 18:
r2++;
return [3, 13];
case 19:
if (pend && pend.conf >= MIN_CONF)
return [2, done(pend, { rot: rots[0], how: 'خانة الموبايل · ثقة ' + pend.conf })];
ara = null;
_d.label = 20;
case 20:
_d.trys.push([20, 22, , 23]);
return [4, getARA()];
case 21:
ara = _d.sent();
return [3, 23];
case 22:
_9 = _d.sent();
return [3, 23];
case 23:
R1 = rots[0], full = cvOf(R1), last = [[eng, false, null, false]].concat(ara ? [[ara, true, subCanvas(full, [0, 0, 0.5, 1], 1300), true], [ara, true, null, false]] : []);
e = 0;
_d.label = 24;
case 24:
if (!(e < last.length && !cancelled())) return [3, 30];
if (R0 == null)
return [3, 30];
steps++;
res3 = null;
_d.label = 25;
case 25:
_d.trys.push([25, 27, , 28]);
return [4, last[e][0].recognize(toPGM(last[e][2] || full))];
case 26:
res3 = _d.sent();
return [3, 28];
case 27:
_10 = _d.sent();
return [3, 29];
case 28:
t3 = (res3 && res3.data && res3.data.text) || '', g3 = receiverPhoneOf(t3, { left: last[e][3], rtl: last[e][1], known: opts.known });
if (opts.trace)
opts.trace.push(steps + ': ' + t3.replace(/\n+/g, ' | '));
if (g3)
return [2, done(g3, { rot: R1, how: (last[e][3] ? 'يسار الإيصال' : 'سطر الموبايل') + (last[e][1] ? ' · عربي' : '') })];
_d.label = 29;
case 29:
e++;
return [3, 24];
case 30: return [2, null];
case 31:
try {
URL.revokeObjectURL(L.url);
}
catch (_) { }
return [7];
case 32: return [2];
}
});
});
}
function warm() {
var W = bcWorker();
if (W) {
try {
W.postMessage({ cmd: 'warm' });
}
catch (_) { }
}
else
try {
loadZX().catch(function () { });
}
catch (_) { }
try {
getARA().catch(function () { });
}
catch (_) { }
try {
getOCR().catch(function () { });
}
catch (_) { }
}
var PLATE_CITY = /دمشق|ريف\s*دمشق|حلب|حمص|حماة|حماه|اللاذقية|طرطوس|درعا|السويداء|القنيطرة|إدلب|ادلب|دير\s*الزور|الرقة|الحسكة|سوريا|سورية/;
function readPlate(file, opts) {
return __awaiter(this, void 0, void 0, function () {
var L, out, city, cv, eng, ara, runs, res, cands;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
opts = opts || {};
return [4, loadImage(file)];
case 1:
L = _a.sent(), out = {}, city = '';
_a.label = 2;
case 2:
_a.trys.push([2, , 6, 7]);
cv = enhance(crop(L.im, [0, 0, 1, 1], 0, 1800), 'contrast');
return [4, getOCR()];
case 3:
eng = _a.sent();
return [4, getARA().catch(function () { return null; })];
case 4:
ara = _a.sent();
runs = [eng.recognize(toPGM(cv), {}, { blocks: true })];
if (ara)
runs.push(ara.recognize(toPGM(cv), {}, { blocks: true }));
return [4, Promise.all(runs.map(function (p) { return p.catch(function () { return null; }); }))];
case 5:
res = _a.sent();
res.forEach(function (r, k) {
((r && r.data && r.data.blocks) || []).forEach(function (b) {
(b.paragraphs || []).forEach(function (pg) {
(pg.lines || []).forEach(function (ln) {
var lt = String(ln.text || '');
if (!city) {
var m = lt.match(PLATE_CITY);
if (m)
city = m[0].replace(/\s+/g, ' ');
}
(ln.words || []).forEach(function (wd) {
var t = latin(wd.text || '').replace(/[^0-9]/g, '');
if (t.length < 3 || t.length > 8)
return;
var c = Math.round(wd.confidence || 0), prev = out[t];
if (!prev || c > prev.conf)
out[t] = { number: t, conf: c, src: k ? 'ara' : 'eng' };
});
});
});
});
});
return [3, 7];
case 6:
if (L.url)
try {
URL.revokeObjectURL(L.url);
}
catch (_) { }
return [7];
case 7:
cands = Object.keys(out).map(function (k) { return out[k]; })
.sort(function (a, b) { return (b.conf + Math.min(b.number.length, 6) * 4) - (a.conf + Math.min(a.number.length, 6) * 4); }).slice(0, 6);
return [2, { candidates: cands, city: city }];
}
});
});
}
global.GMTReceipt = { _moneyPair: moneyPair, _extractNumber: extractNumber, readRecvPhone: readRecvPhone, _receiverPhoneOf: receiverPhoneOf, _phonesOf: phonesOf, readPlate: readPlate, _bankOther: bankOther, _receiverOf: receiverOf, readReceiver: readReceiver, warm: warm, processIn: processIn, _araBox: araBox, _araCanvas: araCanvas, _CELL: CELL, _foreignFooter: foreignFooter, _companyOf: companyOf, _otherOf: otherOf, readOther: readOther, readSat: readSat, _qadNumber: qadNumber, _masFromQR: masFromQR, _matchOther: matchOther, _otherSource: otherSource, _core: CORE_FILE, readTracking: readTracking, readMufti: readMufti, readMoney: readMoney, _moneyOf: moneyOf, _moneyMerge: moneyMerge, moneyCheck: moneyCheck, _skel: skel, _sourceSegment: sourceSegment, _matchBranch: matchBranch, _receiptType: receiptType, extractNumber: extractNumber, _latin: latin, _rank: rankCandidates, _digitsOfWord: digitsOfWord, _crop: crop, _enhance: enhance };
})(typeof window !== 'undefined' ? window : self);
