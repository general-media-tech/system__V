(function (global) {
'use strict';
var ZX_SRC = 'lib/zxing.min.js';
if (typeof document !== 'undefined' && !global.GMTWedge && document.querySelector && document.head && !document.querySelector("script[src*=\"old/gmt-wedge.js\"]")) {
var _w = document.createElement('script');
_w.src = "old/gmt-wedge.js?v=20261215b2747";
document.head.appendChild(_w);
}
var _listening = false;
function toast(msg, kind) {
try {
if (global.showToast)
return global.showToast(msg, kind || 'inf');
}
catch (e) { }
try {
console.log('[scan]', msg);
}
catch (e) { }
}
function loadZXing() {
return new Promise(function (ok, bad) {
if (typeof global.ZXing !== 'undefined')
return ok(global.ZXing);
var s = document.createElement('script');
s.src = ZX_SRC + '?v=20261003';
s.onload = function () { global.ZXing ? ok(global.ZXing) : bad(new Error('ZXing لم تُعرَّف')); };
s.onerror = function () { bad(new Error('تعذّر تحميل مكتبة المسح')); };
document.head.appendChild(s);
});
}
var CAM_KEY = 'gmt_scan_cam', CAM_AUTO = 'gmt_scan_cam_auto';
function lsGet(k) { try {
return localStorage.getItem(k);
}
catch (e) {
return null;
} }
function lsSet(k, v) { try {
localStorage.setItem(k, v);
}
catch (e) { } }
function tick() { return new Promise(function (r) { setTimeout(r, 0); }); }
function mkCanvas(w, h) { if (typeof document === 'undefined')
return new OffscreenCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
function camScore(label) {
var l = String(label || '').toLowerCase(), s = 0;
if (/back|rear|environment|خلف/.test(l))
s += 10;
if (/front|user|selfie|أمام|امام/.test(l))
s -= 20;
if (/ultra|0\.5|فائق/.test(l))
s -= 8;
if (/tele|zoom|مقرب/.test(l))
s -= 8;
if (/macro|depth|infrared|\bir\b|mono|ماكرو|عمق/.test(l))
s -= 9;
if (/wide/.test(l))
s -= 3;
return s;
}
function rankCams(list) {
return list.map(function (d, i) { return { d: d, i: i, s: camScore(d.label) }; })
.sort(function (a, b) { return (b.s - a.s) || (a.i - b.i); }).map(function (x) { return x.d; });
}
function hiRes(deviceId) {
var v = { width: { ideal: 1920 }, height: { ideal: 1080 } };
if (deviceId)
v.deviceId = { exact: deviceId };
else
v.facingMode = { ideal: 'environment' };
return { video: v, audio: false };
}
function getStream(deviceId, onLost) {
if (global.GMTCamera)
return GMTCamera.open({ deviceId: deviceId, hi: true, owner: 'scan', onLost: onLost });
return Promise.reject(new Error('GMTCamera غير محمّل'));
}
function fitCanvas(src, maxSide) {
var k = Math.min(1, maxSide / Math.max(src.width, src.height));
if (k >= 1)
return src;
var c = mkCanvas(src.width * k, src.height * k), g = c.getContext('2d');
g.imageSmoothingQuality = 'high';
g.drawImage(src, 0, 0, c.width, c.height);
return c;
}
function cropScale(src, x, y, w, h, k, pad) {
var c = mkCanvas(w * k + pad * 2, h * k + pad * 2), g = c.getContext('2d');
g.fillStyle = '#fff';
g.fillRect(0, 0, c.width, c.height);
g.imageSmoothingQuality = 'high';
g.drawImage(src, x, y, w, h, pad, pad, c.width - pad * 2, c.height - pad * 2);
return c;
}
function rotateCanvas(src, deg) {
var r = deg * Math.PI / 180, w = src.width, h = src.height, cw = Math.abs(w * Math.cos(r)) + Math.abs(h * Math.sin(r)), ch = Math.abs(w * Math.sin(r)) + Math.abs(h * Math.cos(r));
var c = mkCanvas(cw, ch), g = c.getContext('2d');
g.fillStyle = '#fff';
g.fillRect(0, 0, c.width, c.height);
g.translate(c.width / 2, c.height / 2);
g.rotate(r);
g.drawImage(src, -w / 2, -h / 2);
return c;
}
function enhanceCanvas(src, mode) {
var w = src.width, h = src.height, n = w * h, c = mkCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true });
g.drawImage(src, 0, 0);
var im = g.getImageData(0, 0, w, h), d = im.data, gr = new Uint8ClampedArray(n), hist = new Uint32Array(256), i, v;
for (i = 0; i < n; i++) {
v = (d[4 * i] * 77 + d[4 * i + 1] * 150 + d[4 * i + 2] * 29) >> 8;
gr[i] = v;
hist[v]++;
}
var lo = 0, hi = 255, acc = 0, cut = n * 0.01;
for (i = 0; i < 256; i++) {
acc += hist[i];
if (acc >= cut) {
lo = i;
break;
}
}
acc = 0;
for (i = 255; i >= 0; i--) {
acc += hist[i];
if (acc >= cut) {
hi = i;
break;
}
}
if (hi - lo < 16) {
lo = Math.max(0, lo - 8);
hi = Math.min(255, hi + 8);
}
var sc = 255 / Math.max(1, hi - lo);
for (i = 0; i < n; i++) {
v = (gr[i] - lo) * sc;
gr[i] = v < 0 ? 0 : v > 255 ? 255 : v;
}
var out = gr, x, y;
if (mode === 'sharp' || mode === 'thresh') {
out = new Uint8ClampedArray(gr);
for (y = 1; y < h - 1; y++)
for (x = 1; x < w - 1; x++) {
var p = y * w + x;
out[p] = 5 * gr[p] - gr[p - 1] - gr[p + 1] - gr[p - w] - gr[p + w];
}
}
if (mode === 'thresh') {
var W1 = w + 1, ii = new Uint32Array(W1 * (h + 1)), rs;
for (y = 0; y < h; y++) {
rs = 0;
for (x = 0; x < w; x++) {
rs += out[y * w + x];
ii[(y + 1) * W1 + x + 1] = ii[y * W1 + x + 1] + rs;
}
}
var r = Math.max(8, Math.round(Math.min(w, h) / 24)), th = new Uint8ClampedArray(n);
for (y = 0; y < h; y++) {
var y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
for (x = 0; x < w; x++) {
var x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1), area = (x1 - x0) * (y1 - y0);
var s = ii[y1 * W1 + x1] - ii[y0 * W1 + x1] - ii[y1 * W1 + x0] + ii[y0 * W1 + x0];
th[y * w + x] = out[y * w + x] * area < s * 0.92 ? 0 : 255;
}
}
out = th;
}
for (i = 0; i < n; i++) {
v = out[i];
d[4 * i] = d[4 * i + 1] = d[4 * i + 2] = v;
d[4 * i + 3] = 255;
}
g.putImageData(im, 0, 0);
return c;
}
var _bd, _zxHints = null;
function getBD() {
if (_bd !== undefined)
return _bd;
_bd = null;
try {
if (global.BarcodeDetector)
_bd = new global.BarcodeDetector();
}
catch (e) {
_bd = null;
}
return _bd;
}
function zxHints(ZX) {
if (_zxHints)
return _zxHints;
var h = new Map();
try {
var F = ZX.BarcodeFormat;
h.set(ZX.DecodeHintType.POSSIBLE_FORMATS, [F.CODE_128, F.CODE_39, F.CODE_93, F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E, F.ITF, F.CODABAR, F.QR_CODE, F.DATA_MATRIX].filter(function (x) { return x != null; }));
h.set(ZX.DecodeHintType.TRY_HARDER, true);
}
catch (e) { }
return (_zxHints = h);
}
function junk(t) { return /[\u0000-\u001c\u001e\u001f\u007f-\u009f\ufffd]/.test(String(t || '')); }
function hermesOk(d) { d = String(d || ''); if (!/^\d{14}$/.test(d))
return false; for (var i = 0, n = 0; i < 13; i++)
n += Number(d[i]) * (i % 2 ? 1 : 3); return (10 - n % 10) % 10 === Number(d[13]); }
function trackLike(t) {
t = String(t || '').trim();
if (!t || junk(t) || /[^\x20-\x7e]/.test(t))
return false;
var d = (t.match(/\d{11,}/g) || []).sort(function (a, b) { return b.length - a.length; })[0] || '';
if (d.length === 14 && t.length === 14)
return hermesOk(d) || !/^5/.test(d);
return !!d || /^1Z[0-9A-Z]{16}$/i.test(t);
}
function trackFromText(text, known) {
var kn = {}, runs = [], hit = '';
(known || []).forEach(function (k) { k = String(k).replace(/\D/g, ''); if (k.length >= 11)
kn[k] = 1; });
String(text || '').split(/\n| · /).forEach(function (l) {
var c = l.replace(/[Oo](?=\d)|(\d)[Oo]/g, function (m, a) { return (a || '') + '0'; }).replace(/(\d)[ .](?=\d)/g, '$1');
(c.match(/\d{11,}/g) || []).concat(l.match(/\d{11,}/g) || []).forEach(function (x) { runs.push(x); });
});
Object.keys(kn).some(function (k) { return runs.some(function (x) { return x.indexOf(k) >= 0; }) && (hit = k); });
if (hit)
return hit;
return runs.filter(function (x) { return /^5/.test(x) && hermesOk(x); })[0] || '';
}
function readTrack(src, opts) {
return __awaiter(this, void 0, void 0, function () {
var w, e_1, base, kn, P, turn, i, r, c, e_2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
opts = opts || {};
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, getLabelOCR()];
case 2:
w = _a.sent();
return [3, 4];
case 3:
e_1 = _a.sent();
return [2, null];
case 4:
base = fitCanvas(src, opts.live ? 1500 : 2000), kn = knownList(opts);
P = [function () { return base; }, function () { return enhanceCanvas(base, 'sharp'); }];
turn = function (deg) { return function () { return rotateCanvas(enhanceCanvas(base, 'sharp'), deg); }; };
if (!opts.live)
P.push(turn(-90), turn(90), turn(180), turn(-10), turn(10));
else
P = [P[(opts.n || 0) % 2]];
i = 0;
_a.label = 5;
case 5:
if (!(i < P.length)) return [3, 11];
if (opts.onProgress) {
try {
opts.onProgress('أقرأ رقم الشحنة المكتوب… ' + (i + 1) + '/' + P.length);
}
catch (e) { }
}
return [4, tick()];
case 6:
_a.sent();
_a.label = 7;
case 7:
_a.trys.push([7, 9, , 10]);
return [4, w.recognize(P[i]())];
case 8:
r = _a.sent(), c = trackFromText(r && r.data && r.data.text, kn);
if (c)
return [2, { code: c, via: 'track-text' }];
return [3, 10];
case 9:
e_2 = _a.sent();
return [3, 10];
case 10:
i++;
return [3, 5];
case 11: return [2, null];
}
});
});
}
var _zx1 = null;
function zxHints1(ZX) {
if (_zx1)
return _zx1;
var h = new Map(), F = ZX.BarcodeFormat;
h.set(ZX.DecodeHintType.POSSIBLE_FORMATS, [F.CODE_128, F.ITF, F.CODE_39, F.EAN_13, F.EAN_8, F.UPC_A].filter(function (x) { return x != null; }));
h.set(ZX.DecodeHintType.TRY_HARDER, true);
return (_zx1 = h);
}
function zxTry(canvas, ZX, hints, good) {
var mf = new ZX.MultiFormatReader();
try {
mf.setHints(hints);
}
catch (e) { }
for (var i = 0; i < 2; i++) {
try {
var src = new ZX.HTMLCanvasElementLuminanceSource(canvas), bin = i ? new ZX.GlobalHistogramBinarizer(src) : new ZX.HybridBinarizer(src);
var res = mf.decodeWithState ? mf.decodeWithState(new ZX.BinaryBitmap(bin)) : mf.decode(new ZX.BinaryBitmap(bin), hints), tx = String(res && (res.getText ? res.getText() : res.text) || '').trim();
if (good(tx))
return tx;
}
catch (e) { }
}
return '';
}
function decodeCanvasOnce(canvas, ZX, opts) {
return __awaiter(this, void 0, void 0, function () {
var bd, track, good, r, b, t, e_3, one, any;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
bd = getBD(), track = !!(opts && opts.track), good = function (t) { return t.length >= 4 && !junk(t) && (!track || trackLike(t)); };
if (!bd) return [3, 4];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, bd.detect(canvas)];
case 2:
r = _a.sent();
for (b = 0; b < (r || []).length; b++) {
t = String(r[b].rawValue || '').trim();
if (good(t))
return [2, t];
}
return [3, 4];
case 3:
e_3 = _a.sent();
return [3, 4];
case 4:
if (ZX) {
if (track) {
one = zxTry(canvas, ZX, zxHints1(ZX), good);
if (one)
return [2, one];
}
any = zxTry(canvas, ZX, zxHints(ZX), function (t) { return t.length >= 4; });
if (any && good(any))
return [2, any];
if (any && !track)
return [2, zxTry(canvas, ZX, zxHints1(ZX), good)];
return [2, ''];
}
return [2, ''];
}
});
});
}
function locateBars(src, vertical) {
var s = fitCanvas(src, 900), f = s.width / src.width, w = s.width, h = s.height, n = w * h;
var g = s.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, gr = new Float32Array(n), i, x, y;
for (i = 0; i < n; i++)
gr[i] = (g[4 * i] * 77 + g[4 * i + 1] * 150 + g[4 * i + 2] * 29) / 256;
var m = new Float32Array(n);
for (y = 1; y < h - 1; y++)
for (x = 1; x < w - 1; x++) {
var p = y * w + x, gx = Math.abs(gr[p + 1] - gr[p - 1]), gy = Math.abs(gr[p + w] - gr[p - w]), v = vertical ? gy - gx : gx - gy;
m[p] = v > 6 ? v : 0;
}
var W1 = w + 1, ii = new Float64Array(W1 * (h + 1));
for (y = 0; y < h; y++) {
var rs = 0;
for (x = 0; x < w; x++) {
rs += m[y * w + x];
ii[(y + 1) * W1 + x + 1] = ii[y * W1 + x + 1] + rs;
}
}
var r = Math.max(4, Math.round(Math.min(w, h) / 40)), best = 0, bx = 0, by = 0, dens = new Float32Array(n);
for (y = r; y < h - r; y++)
for (x = r; x < w - r; x++) {
var d = ii[(y + r + 1) * W1 + x + r + 1] - ii[(y - r) * W1 + x + r + 1] - ii[(y + r + 1) * W1 + x - r] + ii[(y - r) * W1 + x - r];
dens[y * w + x] = d;
if (d > best) {
best = d;
bx = x;
by = y;
}
}
if (best < 400)
return null;
var thr = best * 0.4, x0 = bx, x1 = bx, y0 = by, y1 = by, lim = Math.max(w, h) / 3;
for (y = r; y < h - r; y++)
for (x = r; x < w - r; x++) {
if (dens[y * w + x] >= thr && Math.abs(x - bx) < lim && Math.abs(y - by) < lim) {
if (x < x0)
x0 = x;
if (x > x1)
x1 = x;
if (y < y0)
y0 = y;
if (y > y1)
y1 = y;
}
}
var bw = x1 - x0 + 2 * r, bh = y1 - y0 + 2 * r, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
var padX = vertical ? bw * 0.5 : bw * 0.25, padY = vertical ? bh * 0.25 : bh * 0.6;
var rx = Math.max(0, (cx - bw / 2 - padX) / f), ry = Math.max(0, (cy - bh / 2 - padY) / f);
var rw = Math.min(src.width - rx, (bw + 2 * padX) / f), rh = Math.min(src.height - ry, (bh + 2 * padY) / f);
return (rw >= 24 && rh >= 12) ? { x: rx, y: ry, w: rw, h: rh } : null;
}
function buildPlan(src) {
var base = fitCanvas(src, 2200), W = src.width, H = src.height, steps = [];
function add(label, fn) { steps.push({ label: label, fn: fn }); }
add('full', function () { return base; });
[false, true].forEach(function (vert) {
var loc;
try {
loc = locateBars(src, vert);
}
catch (e) {
loc = null;
}
if (!loc)
return;
var k = Math.max(1.5, Math.min(8, 1100 / loc.w)), t = vert ? '-v' : '';
add('loc' + t, function () { return cropScale(src, loc.x, loc.y, loc.w, loc.h, k, 30); });
add('loc-enh' + t, function () { return enhanceCanvas(cropScale(src, loc.x, loc.y, loc.w, loc.h, k, 30), 'sharp'); });
add('loc-thr' + t, function () { return enhanceCanvas(cropScale(src, loc.x, loc.y, loc.w, loc.h, k, 30), 'thresh'); });
add('loc-x' + Math.round(k / 2) + t, function () { return enhanceCanvas(cropScale(src, loc.x, loc.y, loc.w, loc.h, Math.max(1.2, k / 2), 30), 'sharp'); });
[-6, 6].forEach(function (a) { add('loc-rot' + a + t, function () { return rotateCanvas(enhanceCanvas(cropScale(src, loc.x, loc.y, loc.w, loc.h, k, 30), 'sharp'), a); }); });
if (vert)
add('loc-v-r90', function () { return rotateCanvas(cropScale(src, loc.x, loc.y, loc.w, loc.h, k, 30), 90); });
});
var tiles = [];
[0, 0.25, 0.5].forEach(function (fy) { [0, 0.25, 0.5].forEach(function (fx) { tiles.push({ fx: fx, fy: fy, d: Math.abs(fx - 0.25) + Math.abs(fy - 0.25) }); }); });
tiles.sort(function (a, b) { return a.d - b.d; });
tiles.forEach(function (t, ti) {
var x = t.fx * W, y = t.fy * H, w = W * 0.5, h = H * 0.5;
var kk = function (k) { return Math.max(1, Math.min(k, 1800 / w)); };
add('crop' + ti + '-x1.5', function () { return cropScale(src, x, y, w, h, kk(1.5), 30); });
add('crop' + ti + '-x2-enh', function () { return enhanceCanvas(cropScale(src, x, y, w, h, kk(2), 30), 'sharp'); });
add('crop' + ti + '-x2-thr', function () { return enhanceCanvas(cropScale(src, x, y, w, h, kk(2), 30), 'thresh'); });
add('crop' + ti + '-r90', function () { return rotateCanvas(enhanceCanvas(cropScale(src, x, y, w, h, kk(1.5), 30), 'sharp'), 90); });
if (ti === 0) {
[-6, 6].forEach(function (a) { add('crop0-rot' + a, function () { return rotateCanvas(enhanceCanvas(cropScale(src, x, y, w, h, kk(2), 30), 'sharp'), a); }); });
}
});
[-6, 6].forEach(function (a) { add('full-rot' + a, function () { return rotateCanvas(enhanceCanvas(base, 'sharp'), a); }); });
return steps;
}
var C128 = ['212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213', '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132', '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211', '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313', '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331', '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111', '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214', '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111', '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141', '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141', '114131', '311141', '411131', '211412', '211214', '211232'].map(function (t) { return t.split('').map(Number); });
function c128sym(w, i) {
var sum = 0, k;
for (k = 0; k < 6; k++)
sum += w[i + k];
if (!sum)
return -1;
var m = sum / 11, best = -1, bd = 1e9;
for (var s = 0; s < C128.length; s++) {
var d = 0, P = C128[s];
for (k = 0; k < 6; k++)
d += Math.abs(w[i + k] / m - P[k]);
if (d < bd) {
bd = d;
best = s;
}
}
return bd <= 1.6 ? best : -1;
}
function c128stop(w, i) { var sum = 0, k, P = [2, 3, 3, 1, 1, 1, 2]; if (i + 7 > w.length)
return false; for (k = 0; k < 7; k++)
sum += w[i + k]; var m = sum / 13, d = 0; for (k = 0; k < 7; k++)
d += Math.abs(w[i + k] / m - P[k]); return d <= 1.8; }
function c128runs(w) {
for (var st = 0; st + 6 <= w.length; st += 2) {
var a = c128sym(w, st);
if (a < 103 || a > 105)
continue;
var syms = [a], i = st + 6, ok = false;
while (i + 6 <= w.length && syms.length < 60) {
if (syms.length >= 3 && c128stop(w, i)) {
ok = true;
break;
}
var v = c128sym(w, i);
if (v < 0 || v > 102)
break;
syms.push(v);
i += 6;
}
if (!ok || syms.length < 3)
continue;
var chk = syms[0];
for (var j = 1; j < syms.length - 1; j++)
chk += j * syms[j];
if (chk % 103 !== syms[syms.length - 1])
continue;
var set = syms[0] === 103 ? 'A' : syms[0] === 104 ? 'B' : 'C', out = '';
for (j = 1; j < syms.length - 1; j++) {
var v2 = syms[j];
if (v2 === 99) {
set = 'C';
continue;
}
if (v2 === 100) {
set = 'B';
continue;
}
if (v2 === 101) {
set = 'A';
continue;
}
if (v2 > 101)
continue;
if (set === 'C')
out += (v2 < 10 ? '0' : '') + v2;
else if (set === 'B')
out += String.fromCharCode(v2 + 32);
else
out += String.fromCharCode(v2 < 64 ? v2 + 32 : v2 - 64);
}
if (out.length >= 4)
return out;
}
return '';
}
function scanLines(src, opts) {
opts = opts || {};
var base = fitCanvas(src, opts.max || 1400), angles = opts.angles || [0, -4, 4, -8, 8, -2, 2, -6, 6], t0 = Date.now(), lim = opts.ms || 2500;
for (var ai = 0; ai < angles.length; ai++) {
if (Date.now() - t0 > lim)
break;
var c = angles[ai] ? rotateCanvas(base, angles[ai]) : base, w = c.width, h = c.height;
var d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
var prof = new Float32Array(w);
var BH = [h / 14, h / 6, h / 3, 24, 48, 96].map(function (v) { return Math.max(6, Math.round(v)); }).filter(function (v, i, a) { return v <= h && a.indexOf(v) === i; });
for (var bi = 0; bi < BH.length; bi++) {
var bandH = BH[bi], step = Math.max(3, Math.round(bandH / 3));
for (var y0 = 0; y0 + bandH <= h; y0 += step) {
prof.fill(0);
for (var y = y0; y < y0 + bandH; y++) {
var o = y * w * 4;
for (var x = 0; x < w; x++)
prof[x] += d[o + 4 * x] * 77 + d[o + 4 * x + 1] * 150 + d[o + 4 * x + 2] * 29;
}
var srt = Array.prototype.slice.call(prof).sort(function (a, b) { return a - b; }), lo = srt[Math.floor(w * 0.08)], hi = srt[Math.floor(w * 0.92)];
if (hi - lo < bandH * 256 * 40)
continue;
var K = 4, pw = (w - 1) * K + 1, P2 = new Float32Array(pw);
for (x = 0; x < pw; x++) {
var xf = x / K, xi = Math.floor(xf), fr = xf - xi;
P2[x] = xi + 1 < w ? prof[xi] * (1 - fr) + prof[xi + 1] * fr : prof[xi];
}
for (var tq = 0; tq < 7; tq++) {
var thr = lo + (hi - lo) * [0.5, 0.4, 0.6, 0.45, 0.55, 0.35, 0.65][tq], runs = [], cur = P2[0] < thr, n = 0;
for (x = 0; x < pw; x++) {
var dark = P2[x] < thr;
if (dark === cur)
n++;
else {
runs.push([cur, n]);
cur = dark;
n = 1;
}
}
runs.push([cur, n]);
while (runs.length && !runs[0][0])
runs.shift();
while (runs.length && !runs[runs.length - 1][0])
runs.pop();
if (runs.length < 25)
continue;
var wl = runs.map(function (r) { return r[1]; }), txt = c128runs(wl) || c128runs(wl.slice().reverse());
if (!txt) {
txt = c128runs(wl.slice(2)) || c128runs(wl.slice(0, -2).reverse());
}
if (txt)
return txt;
}
}
}
}
return '';
}
var WEAK = /^(itf|codabar|upc_e|code_39)$/;
function pickCenter(list, w, h, track) {
var best = null, bd = 1e12;
(list || []).forEach(function (r) {
var t = String(r && r.rawValue || '').trim();
if (t.length < 3 || junk(t) || (track && !trackLike(t)))
return;
var b = r.boundingBox || { x: w / 2, y: h / 2, width: 0, height: 0 }, dx = b.x + b.width / 2 - w / 2, dy = b.y + b.height / 2 - h / 2, d = dx * dx + dy * dy;
if (d < bd) {
bd = d;
best = { code: t, type: String(r.format || ''), weak: WEAK.test(String(r.format || '')) && !(track && hermesOk(t)) };
}
});
return best;
}
var LIVE = [[0.55, 0], [0.86, 0], [0.55, 90], [0.86, 90], [0.55, 8], [0.55, 98], [0.55, -8], [0.55, 82], [0.55, 20], [0.55, 110], [0.55, -20], [0.55, 70], [0.55, 35], [0.55, 125], [0.55, -35], [0.55, 55]];
function liveCrop(src, W, H, frac, deg) {
var side = Math.min(W * frac, Math.max(W, H) * frac), w = Math.min(W, Math.max(side, Math.min(W, H) * frac)), h = Math.min(H, Math.max(H * frac, 1)), k = Math.min(1.6, 1000 / Math.max(w, h));
var q = deg % 180 === 0 ? 0 : (deg === 90 ? 90 : deg), r = q * Math.PI / 180, cw = w * k, ch = h * k;
var ow = q === 90 ? ch : cw, oh = q === 90 ? cw : ch, c = mkCanvas(ow, oh), g = c.getContext('2d', { willReadFrequently: true });
g.fillStyle = '#fff';
g.fillRect(0, 0, c.width, c.height);
g.imageSmoothingQuality = 'high';
g.translate(c.width / 2, c.height / 2);
if (r)
g.rotate(r);
g.drawImage(src, (W - w) / 2, (H - h) / 2, w, h, -cw / 2, -ch / 2, cw, ch);
return c;
}
function liveStep(src, W, H, n, ZX, track) {
var st = LIVE[n % LIVE.length], c = liveCrop(src, W, H, st[0], st[1]);
var t = scanLines(c, { ms: 160, max: 1000, angles: [0] });
if (t || !ZX)
return t;
if (track) {
t = zxTry(c, ZX, zxHints1(ZX), trackLike);
if (t)
return t;
}
try {
var mf = new ZX.MultiFormatReader(), bm = new ZX.BinaryBitmap(new ZX.HybridBinarizer(new ZX.HTMLCanvasElementLuminanceSource(c)));
var res = mf.decode(bm), tx = String(res && (res.getText ? res.getText() : res.text) || '').trim();
return !junk(tx) ? tx : zxTry(c, ZX, zxHints1(ZX), function (x) { return x.length >= 4 && !junk(x); });
}
catch (e) {
return '';
}
}
var SELF = (function () { try {
return (document.currentScript && document.currentScript.src) || '';
}
catch (e) {
return '';
} }());
var _lw = null, _lwBad = false, _lwCb = {}, _lwId = 0;
function lwFail() { _lwBad = true; try {
_lw && _lw.terminate();
}
catch (e) { } _lw = null; var c = _lwCb; _lwCb = {}; Object.keys(c).forEach(function (k) { c[k](null); }); }
function liveWorker() {
if (_lw || _lwBad)
return _lw;
if (!SELF || !global.Worker || !global.OffscreenCanvas || !global.createImageBitmap) {
_lwBad = true;
return null;
}
try {
_lw = new Worker(SELF);
_lw.onmessage = function (e) { var d = e.data || {}, f = _lwCb[d.id]; delete _lwCb[d.id]; if (d.bad) {
if (f)
f(null);
lwFail();
return;
} if (f)
f(String(d.t || '')); };
_lw.onerror = lwFail;
}
catch (e) {
_lwBad = true;
_lw = null;
}
return _lw;
}
function liveStepAsync(vid, n, zx, track) {
var w = liveWorker();
if (!w)
return Promise.resolve(null);
return createImageBitmap(vid).then(function (bmp) {
return new Promise(function (ok) {
var id = ++_lwId, to = setTimeout(function () { if (_lwCb[id])
lwFail(); }, 12000);
_lwCb[id] = function (t) { clearTimeout(to); ok(t); };
if (!_lw) {
clearTimeout(to);
delete _lwCb[id];
bmp.close();
return ok(null);
}
_lw.postMessage({ id: id, bmp: bmp, n: n, zx: !!zx, track: !!track }, [bmp]);
});
}, function () { return ''; });
}
if (typeof document === 'undefined' && typeof global.importScripts === 'function') {
global.onmessage = function (e) {
var d = e.data || {}, b = d.bmp, t = '';
if (d.deep) {
(function () {
return __awaiter(this, void 0, void 0, function () {
var P, c, o, _a, _b;
var _c;
return __generator(this, function (_d) {
switch (_d.label) {
case 0:
try {
global.importScripts('lib/zxing.min.js?v=20261003');
}
catch (x) { }
try {
P = global.ZXing && global.ZXing.HTMLCanvasElementLuminanceSource.prototype;
if (P)
P.getTempCanvasElement = function () { if (!this.tempCanvasElement)
this.tempCanvasElement = new OffscreenCanvas(this.canvas.width, this.canvas.height); return this.tempCanvasElement; };
}
catch (x) { }
c = mkCanvas(b.width, b.height);
c.getContext('2d', { willReadFrequently: true }).drawImage(b, 0, 0);
try {
b.close();
}
catch (_) { }
o = Object.assign({}, d.opts, { onProgress: function (m) { global.postMessage({ p: m }); } });
_b = (_a = global).postMessage;
_c = {};
return [4, deepRun(c, global.ZXing || null, o)];
case 1:
_b.apply(_a, [(_c.r = _d.sent(), _c)]);
return [2];
}
});
});
})().catch(function (x) { global.postMessage({ bad: String((x && x.message) || x) }); });
return;
}
try {
if (d.zx && !global.ZXing)
global.importScripts('lib/zxing.min.js?v=20261003');
t = liveStep(b, b.width, b.height, d.n, d.zx ? global.ZXing : null, d.track);
global.postMessage({ id: d.id, t: t });
}
catch (x) {
global.postMessage({ id: d.id, bad: String((x && x.message) || x) });
}
try {
b.close();
}
catch (_) { }
};
return;
}
var _dwBad = false;
function deepWorker(src, opts) {
if (_dwBad || !SELF || !global.Worker || !global.OffscreenCanvas || !global.createImageBitmap)
return Promise.resolve(null);
return createImageBitmap(src).then(function (bmp) {
return new Promise(function (ok) {
var w, end = function (v) { clearTimeout(to); try {
w && w.terminate();
}
catch (e) { } ok(v); };
var to = setTimeout(function () { end({ r: null }); }, (opts.timeout || 20000) + 25000);
try {
w = new Worker(SELF);
w.onmessage = function (e) { var d = e.data || {}; if (d.p) {
if (opts.onProgress)
try {
opts.onProgress(d.p);
}
catch (x) { }
return;
} if (d.bad) {
_dwBad = true;
end(null);
return;
} end({ r: d.r || null }); };
w.onerror = function () { _dwBad = true; end(null); };
w.postMessage({ deep: 1, bmp: bmp, opts: { track: !!opts.track, timeout: opts.timeout } }, [bmp]);
}
catch (e) {
_dwBad = true;
end(null);
}
});
}).catch(function () { return null; });
}
function decodeDeep(source, opts) {
return __awaiter(this, void 0, void 0, function () {
var src, _a, bg, ZX, e_4;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
opts = opts || {};
if (!(source && source.getContext)) return [3, 1];
_a = source;
return [3, 3];
case 1: return [4, toCanvas(source)];
case 2:
_a = _b.sent();
_b.label = 3;
case 3:
src = _a;
return [4, deepWorker(src, opts)];
case 4:
bg = _b.sent();
if (bg)
return [2, bg.r];
ZX = null;
_b.label = 5;
case 5:
_b.trys.push([5, 7, , 8]);
return [4, loadZXing()];
case 6:
ZX = _b.sent();
return [3, 8];
case 7:
e_4 = _b.sent();
return [3, 8];
case 8: return [2, deepRun(src, ZX, opts)];
}
});
});
}
function deepRun(src, ZX, opts) {
return __awaiter(this, void 0, void 0, function () {
var steps, t0, lim, i, c, code, sl0, rg, sl1, sl;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
steps = buildPlan(src), t0 = Date.now(), lim = opts.timeout || 20000;
i = 0;
_a.label = 1;
case 1:
if (!(i < steps.length)) return [3, 10];
if (Date.now() - t0 > lim)
return [3, 10];
if (opts.onProgress) {
try {
opts.onProgress('أحلّل الصورة… ' + Math.round(i * 100 / steps.length) + '٪');
}
catch (e) { }
}
return [4, tick()];
case 2:
_a.sent();
try {
c = steps[i].fn();
}
catch (e) {
return [3, 9];
}
return [4, decodeCanvasOnce(c, ZX, opts)];
case 3:
code = _a.sent();
if (code)
return [2, { code: code, via: steps[i].label }];
if (!opts.track) return [3, 7];
if (!(i === 0)) return [3, 6];
return [4, tick()];
case 4:
_a.sent();
return [4, decodeCanvasOnce(rotateCanvas(fitCanvas(src, 2200), 90), ZX, opts)];
case 5:
code = _a.sent();
if (code)
return [2, { code: code, via: 'full-r90' }];
_a.label = 6;
case 6: return [3, 9];
case 7:
if (!(i === 0 && !opts.track)) return [3, 9];
return [4, tick()];
case 8:
_a.sent();
sl0 = '';
try {
sl0 = scanLines(src, { ms: 3000 });
}
catch (e) { }
if (sl0)
return [2, { code: sl0, via: 'scanline' }];
_a.label = 9;
case 9:
i++;
return [3, 1];
case 10:
if (opts.track)
return [2, null];
try {
rg = locateBars(src, false);
if (rg) {
sl1 = scanLines(cropScale(src, rg.x, rg.y, rg.w, rg.h, 1, 0), { ms: 3000 });
if (sl1)
return [2, { code: sl1, via: 'scanline-loc' }];
}
}
catch (e) { }
try {
sl = scanLines(src, { ms: 4000, max: 1800 });
if (sl)
return [2, { code: sl, via: 'scanline' }];
}
catch (e) { }
return [2, null];
}
});
});
}
function toCanvas(x) {
return __awaiter(this, void 0, void 0, function () {
var bmp, e_5, w, h, k, c, g;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (x && x.getContext)
return [2, x];
bmp = null;
_a.label = 1;
case 1:
_a.trys.push([1, 4, , 5]);
if (!global.createImageBitmap) return [3, 3];
return [4, createImageBitmap(x, { imageOrientation: 'from-image' })];
case 2:
bmp = _a.sent();
_a.label = 3;
case 3: return [3, 5];
case 4:
e_5 = _a.sent();
bmp = null;
return [3, 5];
case 5:
if (!!bmp) return [3, 7];
return [4, new Promise(function (ok, bad) {
var url = URL.createObjectURL(x), im = new Image();
im.onload = function () { URL.revokeObjectURL(url); ok(im); };
im.onerror = function () { URL.revokeObjectURL(url); bad(new Error('صورة غير مقروءة')); };
im.src = url;
})];
case 6:
bmp = _a.sent();
_a.label = 7;
case 7:
w = bmp.naturalWidth || bmp.width, h = bmp.naturalHeight || bmp.height, k = Math.min(1, 4200 / Math.max(w, h));
c = mkCanvas(w * k, h * k), g = c.getContext('2d');
g.fillStyle = '#fff';
g.fillRect(0, 0, c.width, c.height);
g.drawImage(bmp, 0, 0, c.width, c.height);
try {
if (bmp.close)
bmp.close();
}
catch (e) { }
return [2, c];
}
});
});
}
var _digitP = null;
var _SIMD = (function () { try {
return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));
}
catch (e) {
return false;
} })();
function getDigitOCR() {
if (_digitP)
return _digitP;
_digitP = (function () {
return __awaiter(this, void 0, void 0, function () {
var base, w;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!!global.Tesseract) return [3, 2];
return [4, new Promise(function (ok, bad) { var s = document.createElement('script'); s.src = 'lib/ocr/tesseract.min.js?v=20261016'; s.onload = ok; s.onerror = function () { bad(new Error('تعذّر تحميل قارئ الأرقام')); }; document.head.appendChild(s); })];
case 1:
_a.sent();
_a.label = 2;
case 2:
base = new URL('lib/ocr/', document.baseURI).href;
return [4, global.Tesseract.createWorker('eng', 1, { workerPath: base + 'worker.min.js', corePath: base + (_SIMD ? 'tesseract-core-simd-lstm.wasm.js' : 'tesseract-core-lstm.wasm.js'), langPath: base, gzip: true, cacheMethod: 'none' })];
case 3:
w = _a.sent();
return [4, w.setParameters({ tessedit_char_whitelist: '0123456789', tessedit_pageseg_mode: '11', user_defined_dpi: '300' })];
case 4:
_a.sent();
return [2, w];
}
});
});
})();
_digitP.catch(function () { _digitP = null; });
return _digitP;
}
function knownList(opts) {
var src = opts && opts.known;
try {
if (typeof src === 'function')
src = src();
}
catch (e) {
src = null;
}
if (!src) {
try {
if (typeof allProducts !== 'undefined')
src = allProducts;
}
catch (e) { }
}
var out = [];
(src || []).forEach(function (x) {
if (x == null)
return;
if (typeof x === 'string' || typeof x === 'number')
out.push(String(x));
else {
if (x.barcode)
out.push(String(x.barcode));
if (Array.isArray(x.barcodes))
x.barcodes.forEach(function (b) { if (b)
out.push(String(b)); });
}
});
return out.filter(function (b) { return b; });
}
function eanOk(s) {
if (!/^\d+$/.test(s) || [8, 12, 13].indexOf(s.length) < 0)
return false;
var t = 0, n = s.length - 1;
for (var i = 0; i < n; i++)
t += (+s[n - 1 - i]) * (i % 2 ? 1 : 3);
return (10 - t % 10) % 10 === +s[n];
}
function digitCands(text) {
var set = {}, out = [];
function put(s) { if (s.length >= 8 && s.length <= 14 && !set[s]) {
set[s] = 1;
out.push(s);
} }
String(text || '').split(/\n/).forEach(function (line) {
put(line.replace(/\D/g, ''));
(line.match(/\d+/g) || []).forEach(function (tk) {
put(tk);
if (tk.length > 14)
[13, 12, 8].forEach(function (L) { for (var i = 0; i + L <= tk.length; i++)
put(tk.substr(i, L)); });
});
});
return out;
}
function matchDigits(cands, known) {
var kn = (known || []).map(function (b) { return { raw: b, d: /^\d+$/.test(b) ? b.replace(/^0+/, '') : null }; }).filter(function (k) { return k.d; });
if (!(known || []).length) {
for (var i = 0; i < cands.length; i++)
if (eanOk(cands[i]))
return { code: cands[i], how: 'ean' };
return null;
}
for (var a = 0; a < cands.length; a++) {
var c = cands[a].replace(/^0+/, '');
for (var j = 0; j < kn.length; j++)
if (kn[j].d === c)
return { code: kn[j].raw, how: 'exact' };
}
var near = {};
cands.forEach(function (cd) {
var c = cd.replace(/^0+/, '');
kn.forEach(function (k) {
if (k.d.length !== c.length)
return;
var diff = 0;
for (var p = 0; p < c.length && diff < 2; p++)
if (c[p] !== k.d[p])
diff++;
if (diff === 1)
near[k.raw] = 1;
});
});
var ks = Object.keys(near);
return ks.length === 1 ? { code: ks[0], how: 'near' } : null;
}
function readDigits(source, opts) {
return __awaiter(this, void 0, void 0, function () {
var src, known, _a, w, e_6, base, loc, passes, all, t0, i, r, e_7, m;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
opts = opts || {};
if (!(source && source.getContext)) return [3, 1];
_a = source;
return [3, 3];
case 1: return [4, toCanvas(source)];
case 2:
_a = _b.sent();
_b.label = 3;
case 3:
src = _a, known = knownList(opts);
_b.label = 4;
case 4:
_b.trys.push([4, 6, , 7]);
return [4, getDigitOCR()];
case 5:
w = _b.sent();
return [3, 7];
case 6:
e_6 = _b.sent();
return [2, null];
case 7:
base = fitCanvas(src, 1800);
loc = null;
try {
loc = locateBars(base, false);
}
catch (e) {
loc = null;
}
passes = [
function () { return loc ? enhanceCanvas(cropScale(base, loc.x, loc.y, loc.w, loc.h, Math.max(1.5, Math.min(5, 1300 / loc.w)), 30), 'sharp') : enhanceCanvas(base, 'sharp'); },
function () { return enhanceCanvas(base, 'sharp'); },
function () { return cropScale(base, 0, base.height * 0.3, base.width, base.height * 0.7, Math.max(1, Math.min(2, 1800 / base.width)), 20); },
function () { return rotateCanvas(enhanceCanvas(base, 'sharp'), 90); },
function () { return rotateCanvas(enhanceCanvas(base, 'sharp'), -6); },
function () { return rotateCanvas(enhanceCanvas(base, 'sharp'), 6); }
], all = [], t0 = Date.now();
i = 0;
_b.label = 8;
case 8:
if (!(i < passes.length)) return [3, 15];
if (Date.now() - t0 > (opts.timeout || 30000))
return [3, 15];
if (opts.onProgress) {
try {
opts.onProgress('أقرأ الأرقام تحت الباركود… ' + (i + 1) + '/' + passes.length);
}
catch (e) { }
}
return [4, tick()];
case 9:
_b.sent();
r = null;
_b.label = 10;
case 10:
_b.trys.push([10, 12, , 13]);
return [4, w.recognize(passes[i]())];
case 11:
r = _b.sent();
return [3, 13];
case 12:
e_7 = _b.sent();
return [3, 14];
case 13:
all = all.concat(digitCands(r && r.data && r.data.text));
m = matchDigits(all, known);
if (m)
return [2, { code: m.code, via: 'digits-' + m.how }];
_b.label = 14;
case 14:
i++;
return [3, 8];
case 15: return [2, null];
}
});
});
}
var _labelP = null;
function getLabelOCR() {
if (_labelP)
return _labelP;
_labelP = (function () {
return __awaiter(this, void 0, void 0, function () {
var base, w;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!!global.Tesseract) return [3, 2];
return [4, new Promise(function (ok, bad) {
var s = document.createElement('script');
s.src = 'lib/ocr/tesseract.min.js?v=20261016';
s.onload = ok;
s.onerror = function () { bad(new Error('تعذّر تحميل قارئ نصّ الملصق')); };
document.head.appendChild(s);
})];
case 1:
_a.sent();
_a.label = 2;
case 2:
base = new URL('lib/ocr/', document.baseURI).href;
return [4, global.Tesseract.createWorker('eng', 1, { workerPath: base + 'worker.min.js', corePath: base + (_SIMD ? 'tesseract-core-simd-lstm.wasm.js' : 'tesseract-core-lstm.wasm.js'), langPath: base, gzip: true, cacheMethod: 'none' })];
case 3:
w = _a.sent();
return [4, w.setParameters({ tessedit_pageseg_mode: '11', user_defined_dpi: '300', preserve_interword_spaces: '1' })];
case 4:
_a.sent();
return [2, w];
}
});
});
})();
_labelP.catch(function () { _labelP = null; });
return _labelP;
}
function readLabelText(source, opts) {
return __awaiter(this, void 0, void 0, function () {
var src, base, w, _a, _1, regions, loc, pad, by, found, seen, t0, limit, i, r, raw, _2, text;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
opts = opts || {};
if (!(source && source.getContext)) return [3, 1];
_a = source;
return [3, 3];
case 1: return [4, toCanvas(source)];
case 2:
_a = _b.sent();
_b.label = 3;
case 3:
src = _a, base = fitCanvas(src, 1800);
_b.label = 4;
case 4:
_b.trys.push([4, 6, , 7]);
return [4, getLabelOCR()];
case 5:
w = _b.sent();
return [3, 7];
case 6:
_1 = _b.sent();
return [2, null];
case 7:
regions = [enhanceCanvas(base, 'sharp')], loc = null;
try {
loc = locateBars(base, false) || locateBars(base, true);
}
catch (_) { }
if (loc) {
pad = Math.max(12, Math.round(base.height * 0.015));
if (loc.y > 8)
regions.push(enhanceCanvas(cropScale(base, 0, 0, base.width, Math.min(base.height, loc.y + pad), 1.5, 12), 'sharp'));
by = Math.min(base.height - 1, loc.y + loc.h - pad);
if (by < base.height - 8)
regions.push(enhanceCanvas(cropScale(base, 0, by, base.width, base.height - by, 1.5, 12), 'sharp'));
}
found = [], seen = {}, t0 = Date.now(), limit = opts.timeout || 12000;
i = 0;
_b.label = 8;
case 8:
if (!(i < regions.length)) return [3, 14];
if (Date.now() - t0 > limit)
return [3, 14];
if (opts.onProgress) {
try {
opts.onProgress('أقرأ اسم الملصق… ' + (i + 1) + '/' + regions.length);
}
catch (_) { }
}
return [4, tick()];
case 9:
_b.sent();
_b.label = 10;
case 10:
_b.trys.push([10, 12, , 13]);
return [4, w.recognize(regions[i])];
case 11:
r = _b.sent(), raw = String(r && r.data && r.data.text || '').trim();
raw.split(/\r?\n/).forEach(function (line) {
line = line.replace(/[\t ]+/g, ' ').replace(/^[|_~`]+|[|_~`]+$/g, '').trim();
if (line.length < 2)
return;
var key = line.toLowerCase();
if (!seen[key]) {
seen[key] = 1;
found.push(line);
}
});
return [3, 13];
case 12:
_2 = _b.sent();
return [3, 13];
case 13:
i++;
return [3, 8];
case 14:
text = found.join(' · ').slice(0, 500);
return [2, text ? { text: text, lines: found.slice(0, 12) } : null];
}
});
});
}
function still(source, opts) {
return __awaiter(this, void 0, void 0, function () {
var c, _a, _b, _c, r;
return __generator(this, function (_d) {
switch (_d.label) {
case 0:
if (!(source && source.getContext)) return [3, 1];
_a = source;
return [3, 3];
case 1: return [4, toCanvas(source)];
case 2:
_a = _d.sent();
_d.label = 3;
case 3:
c = _a;
if (!(opts && opts.track)) return [3, 9];
return [4, decodeDeep(c, { track: true, timeout: 3500, onProgress: opts.onProgress })];
case 4:
_c = (_d.sent());
if (_c) return [3, 6];
return [4, readTrack(c, opts)];
case 5:
_c = (_d.sent());
_d.label = 6;
case 6:
_b = _c;
if (_b) return [3, 8];
return [4, decodeDeep(c, { track: true, timeout: 15000, onProgress: opts.onProgress })];
case 7:
_b = (_d.sent());
_d.label = 8;
case 8: return [2, _b];
case 9: return [4, decodeDeep(c, opts)];
case 10:
r = _d.sent();
if (r)
return [2, r];
return [2, readDigits(c, opts)];
}
});
});
}
function camera(onCode, opts) {
opts = opts || {};
if (!(global.GMTCamera && GMTCamera.supported())) {
toast('الكاميرا غير متاحة هنا — افتح الصفحة عبر https', 'err');
return;
}
var old = document.getElementById('gmt-scan-ui');
if (old)
old.remove();
var ui = document.createElement('div');
ui.id = 'gmt-scan-ui';
ui.setAttribute('data-gmt-modal', '');
ui.setAttribute('dir', 'rtl');
ui.style.cssText = "position:fixed;top:0;right:0;bottom:0;left:0;z-index:100001;background:#000;display:flex;" +
'flex-direction:column;font-family:Cairo,system-ui,sans-serif;max-width:100vw;overflow:hidden;box-sizing:border-box';
var bstyle = 'flex:1 1 0;min-width:0;min-height:42px;border:0;border-radius:10px;background:#374151;color:#fff;' +
'font:800 12px/1.25 Cairo,system-ui,sans-serif;padding:4px 6px;cursor:pointer;box-sizing:border-box';
var hstyle = 'flex:none;min-width:56px;height:44px;border:0;border-radius:10px;background:#374151;color:#fff;font:800 13px/1 Cairo,system-ui,sans-serif;padding:0 10px;cursor:pointer';
ui.innerHTML =
'<div style="padding:12px 14px;background:#111;color:#fff;display:flex;align-items:center;gap:10px">' +
'<div style="flex:1;min-width:0;font-size:13.5px;font-weight:900">' + (opts.title || '📷 وجّه الكاميرا إلى الباركود') + '</div>' +
'<button type="button" data-torch aria-pressed="false" hidden style="' + hstyle + '">فلاش</button>' +
(opts.continuous || opts.target ? '<button type="button" data-pause aria-pressed="false" style="' + hstyle + '">وقّف</button>' : '') +
'<button type="button" data-x aria-label="إغلاق" style="border:0;background:#374151;color:#fff;border-radius:10px;' +
'width:44px;height:44px;flex:none;font-size:16px;cursor:pointer">✕</button>' +
'</div>' +
'<div style="position:relative;flex:1;min-height:0;overflow:hidden;background:#000">' +
'<video id="gmt-scan-video" playsinline muted style="width:100%;height:100%;object-fit:cover"></video>' +
"<div style=\"position:absolute;top:14%;right:8%;bottom:14%;left:8%;border:3px solid rgba(255,255,255,.85);border-radius:14px;" +
'box-shadow:0 0 0 9999px rgba(0,0,0,.35)"></div>' +
"<div data-boxes aria-hidden=\"true\" style=\"position:absolute;top:0;right:0;bottom:0;left:0;pointer-events:none\"></div>" +
"<img data-still alt=\"\" style=\"display:none;position:absolute;top:0;right:0;bottom:0;left:0;width:100%;height:100%;object-fit:contain;background:#000;opacity:.92\">" +
'</div>' +
'<div data-zrow style="display:none;align-items:center;gap:8px;padding:6px 14px;background:#111;color:#e5e7eb;font-size:12px;font-weight:800">' +
'<span>🔍 زووم</span><input data-zoom type="range" style="flex:1;min-width:0"><span data-zv style="min-width:34px;text-align:left">1×</span></div>' +
'<div style="display:flex;gap:8px;padding:8px 10px;background:#111">' +
'<button type="button" data-cyc style="' + bstyle + '" title="تبديل عدسة الكاميرا">🔄 الكاميرا</button>' +
'<button type="button" data-shot style="' + bstyle + ';background:#1d4ed8" title="تصوير بدقّة كاملة ثمّ تحليل عميق">📸 صوّر الباركود</button>' +
'<button type="button" data-pick style="' + bstyle + '" title="قراءة الباركود من صورة محفوظة">🖼️ من الصور</button>' +
'</div>' +
(opts.multi && opts.continuous ? '<div data-mrow hidden style="gap:8px;padding:0 10px 8px;background:#111"><button type="button" data-many aria-pressed="false" style="' + bstyle + ';min-height:44px">كذا باركود سوا</button><button type="button" data-take hidden style="' + bstyle + ';min-height:44px;background:#15803d"></button></div>' : '') +
'<input data-file type="file" accept="image/*" style="display:none">' +
'<div data-msg style="padding:9px 14px 12px;background:#111;color:#9ca3af;font-size:11.5px;font-weight:800;text-align:center">' +
'جارٍ تشغيل الكاميرا…</div>';
document.body.appendChild(ui);
var done = false, last = { code: '', at: 0 }, nRead = 0;
var stream = null, track = null, devices = [], devIdx = -1, gen = 0, busy = false;
var liveLabelBusy = false, liveLast = { code: '', at: 0 };
var msg = ui.querySelector('[data-msg]'), vid = ui.querySelector('video');
var paused = false, torch = false, many = false, shown = [];
function say(t, color) { msg.style.color = color || '#9ca3af'; msg.textContent = t; }
function stopStream() {
try {
if (stream)
GMTCamera.stop(stream);
}
catch (e) { }
try {
if (vid && vid.srcObject)
GMTCamera.stop(vid.srcObject);
}
catch (e) { }
stream = null;
track = null;
}
function close() {
done = true;
gen++;
stopStream();
try {
if (global.GMTCamera && GMTCamera.state !== 'found')
GMTCamera.set('idle');
}
catch (e) { }
if (ui && ui.parentNode)
ui.parentNode.removeChild(ui);
}
ui._gmtClose = close;
ui.addEventListener('click', function (e) { if (e.target.closest('[data-x]'))
close(); });
function lost() { if (done)
return; close(); try {
toast('📷 انطفت الكاميرا لأنّ الصفحة اختفت — افتحها من جديد', 'info');
}
catch (e) { } }
function deliver(code, how, meta) {
code = curCode(code);
if (opts.target) {
if (!opts.target(code)) {
if (how === 'camera')
say('هاد ' + code + '، مو المطلوبة. كمّل.');
else
say('الصورة فيها ' + code + '، مو المطلوبة.', '#fca5a5');
return;
}
try {
if (navigator.vibrate)
navigator.vibrate([80, 60, 80]);
}
catch (e) { }
try {
if (global.GMTSound)
GMTSound.play('scan');
}
catch (e) { }
setPause(true, 'دوّر على كمان وحدة');
say('لقيتها، هي هي.', '#86efac');
if (onCode)
onCode(code, how, meta || null);
return;
}
try {
if (global.GMTCamera)
GMTCamera.set('found', how);
}
catch (e) { }
if (opts.continuous) {
var t = Date.now();
if (how === 'camera' && code === last.code && t - last.at < (opts.track ? 20000 : 2500))
return;
last = { code: code, at: t };
if (meta && meta.labelText && typeof opts.onLabel === 'function') {
try {
opts.onLabel(meta.labelText, code, how);
}
catch (_) { }
}
nRead++;
try {
if (navigator.vibrate)
navigator.vibrate(60);
}
catch (e) { }
try {
if (global.GMTSound)
GMTSound.play('scan');
}
catch (e) { }
var r = onCode ? onCode(code, how, meta || null) : null;
if (r && r.close) {
close();
return;
}
if (meta && meta.labelText && opts.showLabelText !== false)
say('✓ ' + code + ' · الملصق: ' + meta.labelText.text + ' · ' + nRead + ' مسحة', '#86efac');
else
say('✓ ' + (typeof r === 'string' && r ? r : code) + ' · ' + nRead + ' مسحة — امسح التالية أو ✕ للإغلاق', '#86efac');
return;
}
if (meta && meta.labelText && typeof opts.onLabel === 'function') {
try {
opts.onLabel(meta.labelText, code, how);
}
catch (_) { }
}
close();
try {
if (navigator.vibrate)
navigator.vibrate(60);
}
catch (e) { }
try {
if (global.GMTSound)
GMTSound.play('scan');
}
catch (e) { }
if (onCode)
onCode(code, how, meta || null);
}
function deliverLive(code, type) {
code = String(code || '').trim();
if (!code || done || liveLabelBusy || busy || paused || many)
return;
var now = Date.now();
if (code === liveLast.code && now - liveLast.at < 2500)
return;
liveLast = { code: code, at: now };
if (typeof opts.onLabel !== 'function' || opts.readLabelOnLive === false || !vid.videoWidth || vid.readyState < 2) {
deliver(code, 'camera', type ? { type: type } : null);
return;
}
liveLabelBusy = true;
var frame = null;
try {
frame = mkCanvas(vid.videoWidth, vid.videoHeight);
frame.getContext('2d').drawImage(vid, 0, 0);
}
catch (_) { }
if (!frame) {
liveLabelBusy = false;
deliver(code, 'camera');
return;
}
readLabelText(frame, { timeout: opts.labelTimeout || 4500 }).catch(function () { return null; }).then(function (labelText) {
if (!done)
deliver(code, 'camera', { labelText: labelText });
}).finally(function () { liveLabelBusy = false; });
}
function fitOf() { var B = ui.querySelector('[data-boxes]'), W = B.clientWidth, H = B.clientHeight, k = Math.max(W / (vid.videoWidth || 1), H / (vid.videoHeight || 1)); return { B: B, W: W, H: H, k: k, dx: (W - vid.videoWidth * k) / 2, dy: (H - vid.videoHeight * k) / 2 }; }
function onScreen(r) { var b = r && r.boundingBox, F = fitOf(); if (!b)
return false; var x = (b.x + b.width / 2) * F.k + F.dx, y = (b.y + b.height / 2) * F.k + F.dy; return x > 0 && y > 0 && x < F.W && y < F.H; }
function boxes(L, color) {
var F = fitOf(), B = F.B, k = F.k, dx = F.dx, dy = F.dy;
B.innerHTML = L.map(function (r) { var b = r.boundingBox; return b && b.width ? '<i style="position:absolute;box-sizing:border-box;border:4px solid ' + color + ';border-radius:8px;left:' + Math.round(b.x * k + dx - 4) + 'px;top:' + Math.round(b.y * k + dy - 4) + 'px;width:' + Math.round(b.width * k + 8) + 'px;height:' + Math.round(b.height * k + 8) + 'px"></i>' : ''; }).join('');
}
function setPause(on, resume) {
paused = !!on;
var b = ui.querySelector('[data-pause]');
if (b) {
b.textContent = paused ? (resume || 'كمّل') : 'وقّف';
b.setAttribute('aria-pressed', paused);
b.style.background = paused ? '#15803d' : '#374151';
}
if (paused) {
setTorch(false);
try {
vid.pause();
}
catch (e) { }
say('المسح واقف.');
}
else {
boxes([], '');
last = { code: '', at: 0 };
liveLast = { code: '', at: 0 };
try {
var p = vid.play();
if (p && p.catch)
p.catch(function () { });
}
catch (e) { }
say(opts.target ? 'مرّر الكاميرا على القطع، وبس تبيّن بقلّك.' : 'كمّل المسح.');
}
}
function setTorch(on) {
var b = ui.querySelector('[data-torch]');
if (!track || !b || b.hidden || on === torch)
return;
Promise.resolve().then(function () { return track.applyConstraints({ advanced: [{ torch: on }] }); }).then(function () { torch = on; b.setAttribute('aria-pressed', on); b.style.background = on ? '#b45309' : '#374151'; })
.catch(function () { if (on)
say('الفلاش ما اشتغل بهالعدسة.', '#fca5a5'); });
}
function setMany(on) {
many = !!on;
shown = [];
boxes([], '');
var b = ui.querySelector('[data-many]'), t = ui.querySelector('[data-take]');
b.setAttribute('aria-pressed', many);
b.textContent = many ? 'ارجع قطعة قطعة' : 'كذا باركود سوا';
t.hidden = true;
say(many ? 'خلّي كلّ الباركودات بالصورة سوا.' : 'امسح قطعة قطعة.');
}
function onMany(L) {
shown = L.filter(function (r) { var t = String(r && r.rawValue || '').trim(); return onScreen(r) && t.length >= 3 && !junk(t) && !WEAK.test(String(r.format || '')); });
boxes(shown, '#22c55e');
var t = ui.querySelector('[data-take]');
t.hidden = !shown.length;
if (shown.length)
t.textContent = 'ضيف ' + (shown.length === 1 ? 'قطعة' : shown.length === 2 ? 'القطعتين' : 'الـ' + shown.length + ' قطع');
}
function takeMany() {
var L = shown.slice();
if (!L.length)
return;
shown = [];
L.forEach(function (r) { nRead++; if (onCode)
onCode(curCode(String(r.rawValue).trim()), 'camera', { type: r.format || '', many: L.length }); });
try {
if (navigator.vibrate)
navigator.vibrate(60);
}
catch (e) { }
try {
if (global.GMTSound)
GMTSound.play('scan');
}
catch (e) { }
setMany(false);
setPause(true, 'اللي بعدهم');
say('انضاف ' + L.length + '. حرّك الكاميرا واكبس «اللي بعدهم».', '#86efac');
}
function applyFeatures() {
var zr = ui.querySelector('[data-zrow]'), zs = ui.querySelector('[data-zoom]'), zv = ui.querySelector('[data-zv]');
zr.style.display = 'none';
torch = false;
var tb = ui.querySelector('[data-torch]');
tb.hidden = true;
tb.style.background = '#374151';
tb.setAttribute('aria-pressed', 'false');
if (!track || !track.getCapabilities)
return;
var caps = {};
try {
caps = track.getCapabilities() || {};
}
catch (e) { }
if (caps.torch)
tb.hidden = false;
var fm = '';
try {
fm = (track.getSettings() || {}).focusMode || '';
}
catch (e) { }
try {
if (fm !== 'continuous' && caps.focusMode && caps.focusMode.indexOf('continuous') >= 0)
track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(function () { });
}
catch (e) { }
if (caps.zoom && caps.zoom.max > caps.zoom.min) {
zs.min = caps.zoom.min;
zs.max = caps.zoom.max;
zs.step = caps.zoom.step || 0.1;
var cur = 1;
try {
cur = (track.getSettings() || {}).zoom || caps.zoom.min;
}
catch (e) { }
zs.value = cur;
zv.textContent = (+cur).toFixed(1) + '×';
zr.style.display = 'flex';
zs.oninput = function () {
zv.textContent = (+zs.value).toFixed(1) + '×';
try {
track.applyConstraints({ advanced: [{ zoom: +zs.value }] }).catch(function () { });
}
catch (e) { }
};
}
}
function liveNative(my) {
var st = { ok: false }, bd = getBD(), fails = 0, prev = '';
if (!bd)
return st;
st.ok = true;
var mr = ui.querySelector('[data-mrow]'), row = function (on) { if (mr) {
mr.hidden = !on;
mr.style.display = on ? 'flex' : '';
if (!on && many)
setMany(false);
} };
row(true);
try {
if (global.BarcodeDetector.getSupportedFormats)
global.BarcodeDetector.getSupportedFormats().then(function (f) { if (!f || !f.length) {
st.ok = false;
row(false);
} }).catch(function () { });
}
catch (e) { }
(function loop() {
return __awaiter(this, void 0, void 0, function () {
var all, me, hit, e_8;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!(!done && my === gen)) return [3, 6];
if (!(!busy && !paused && !liveLabelBusy && vid.readyState >= 2 && vid.videoWidth)) return [3, 4];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, bd.detect(vid)];
case 2:
all = _a.sent();
fails = 0;
if (done || my !== gen)
return [2];
if (many) {
onMany(all);
throw 0;
}
if (opts.target && !paused) {
me = all.filter(function (r) { return opts.target(curCode(String(r.rawValue || '').trim())); });
if (me.length) {
deliverLive(me[0].rawValue, me[0].format);
if (paused)
boxes(me, '#22c55e');
throw 0;
}
}
hit = pickCenter(all, vid.videoWidth, vid.videoHeight, opts.track);
if (hit && (!hit.weak || hit.code === prev))
deliverLive(hit.code, hit.type);
prev = hit ? hit.code : '';
return [3, 4];
case 3:
e_8 = _a.sent();
if (e_8 !== 0 && ++fails >= 6) {
st.ok = false;
row(false);
return [2];
}
return [3, 4];
case 4: return [4, new Promise(function (r) { setTimeout(r, 90); })];
case 5:
_a.sent();
return [3, 0];
case 6: return [2];
}
});
});
})();
return st;
}
function listCams() { return navigator.mediaDevices.enumerateDevices().then(function (a) { return a.filter(function (d) { return d.kind === 'videoinput'; }); }).catch(function () { return []; }); }
function idOf(s) { try {
return (s.getVideoTracks()[0].getSettings() || {}).deviceId || '';
}
catch (e) {
return '';
} }
function show(s) {
return __awaiter(this, void 0, void 0, function () { var e_9; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
stream = s;
track = s.getVideoTracks()[0] || null;
vid.srcObject = s;
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, vid.play()];
case 2:
_a.sent();
return [3, 4];
case 3:
e_9 = _a.sent();
return [3, 4];
case 4: return [2];
}
}); });
}
var START = opts.target ? 'مرّر الكاميرا على القطع، وبس تبيّن بقلّك.' : 'ابحث عن الخطوط… باركود صغير؟ اضغط «📸 صوّر الباركود»';
function startCam(deviceId) {
return __awaiter(this, void 0, void 0, function () {
var my, direct, saved, known, _a, s, _b, cur, curD, want, s2, e_10, nat, n;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
my = ++gen, direct = deviceId || null;
stopStream();
saved = lsGet(CAM_KEY);
if (!(!direct && !devices.length)) return [3, 3];
known = saved || lsGet(CAM_AUTO);
_a = known;
if (!_a) return [3, 2];
return [4, listCams()];
case 1:
_a = (_c.sent()).some(function (d) { return d.deviceId === known; });
_c.label = 2;
case 2:
if (_a)
direct = known;
if (done || my !== gen)
return [2];
_c.label = 3;
case 3:
lsSet('gmt_cam_at', String(Date.now()));
return [4, getStream(direct, lost)];
case 4:
s = _c.sent();
if (done || my !== gen) {
try {
GMTCamera.stop(s);
}
catch (e) { }
return [2];
}
return [4, show(s)];
case 5:
_c.sent();
if (done || my !== gen)
return [2];
say(START);
if (!!devices.length) return [3, 14];
_b = rankCams;
return [4, listCams()];
case 6:
devices = _b.apply(void 0, [_c.sent()]);
if (done || my !== gen)
return [2];
cur = idOf(s), curD = devices.filter(function (d) { return d.deviceId === cur; })[0], want = null;
if (!deviceId && !(direct && direct === cur)) {
want = devices.filter(function (d) { return saved && d.deviceId === saved; })[0] || devices[0] || null;
if (want && curD && want.deviceId !== saved && camScore(curD.label) >= camScore(want.label) && !/camera2? ?\d/i.test(curD.label))
want = null;
}
if (!(want && want.deviceId && want.deviceId !== cur)) return [3, 13];
say('أبدّل للعدسة الأوضح…');
try {
GMTCamera.stop(s);
}
catch (e) { }
s2 = null;
_c.label = 7;
case 7:
_c.trys.push([7, 9, , 11]);
return [4, getStream(want.deviceId, lost)];
case 8:
s2 = _c.sent();
return [3, 11];
case 9:
e_10 = _c.sent();
return [4, getStream(null, lost)];
case 10:
s2 = _c.sent();
return [3, 11];
case 11:
if (done || my !== gen) {
try {
GMTCamera.stop(s2);
}
catch (e) { }
return [2];
}
return [4, show(s2)];
case 12:
_c.sent();
if (done || my !== gen)
return [2];
say(START);
cur = idOf(s2);
_c.label = 13;
case 13:
devIdx = Math.max(0, devices.map(function (d) { return d.deviceId; }).indexOf(cur));
if (cur && devices[devIdx] && devices[devIdx].deviceId === cur && camScore(devices[devIdx].label) >= 0)
lsSet(CAM_AUTO, cur);
_c.label = 14;
case 14:
applyFeatures();
try {
GMTCamera.set('scanning', 'scan');
}
catch (e) { }
nat = liveNative(my), n = 0;
if (opts.track)
(function txLoop(k) {
setTimeout(function () {
return __awaiter(this, void 0, void 0, function () {
var fc, tr, e_11;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (done || my !== gen)
return [2];
_a.label = 1;
case 1:
_a.trys.push([1, 4, , 5]);
if (!(!busy && !paused && vid.readyState >= 2 && vid.videoWidth && Date.now() - last.at > 1500)) return [3, 3];
fc = mkCanvas(vid.videoWidth, vid.videoHeight);
fc.getContext('2d').drawImage(vid, 0, 0, fc.width, fc.height);
return [4, readTrack(fc, { known: opts.known, live: true, n: k })];
case 2:
tr = _a.sent();
if (tr && !done && my === gen && !busy)
deliver(tr.code, 'camera');
_a.label = 3;
case 3: return [3, 5];
case 4:
e_11 = _a.sent();
return [3, 5];
case 5:
txLoop(k + 1);
return [2];
}
});
});
}, 900);
})(0);
(function slLoop() {
if (done || my !== gen)
return;
setTimeout(function () {
return __awaiter(this, void 0, void 0, function () {
var zx, c2, Z, _a, e_12;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (done || my !== gen)
return [2];
_b.label = 1;
case 1:
_b.trys.push([1, 8, , 9]);
if (!(!busy && !paused && !many && !liveLabelBusy && vid.readyState >= 2 && vid.videoWidth)) return [3, 7];
zx = !nat.ok || !!opts.track;
return [4, liveStepAsync(vid, n, zx, opts.track)];
case 2:
c2 = _b.sent();
if (!(c2 === null && !done && my === gen && !busy)) return [3, 6];
if (!zx) return [3, 4];
return [4, loadZXing().catch(function () { return null; })];
case 3:
_a = _b.sent();
return [3, 5];
case 4:
_a = null;
_b.label = 5;
case 5:
Z = _a;
if (!done && my === gen)
c2 = liveStep(vid, vid.videoWidth, vid.videoHeight, n, Z, opts.track);
_b.label = 6;
case 6:
n++;
if (c2 && opts.track && !trackLike(c2))
c2 = '';
if (c2 && !done && my === gen && !busy)
deliverLive(c2);
if (done || my !== gen)
return [2];
_b.label = 7;
case 7: return [3, 9];
case 8:
e_12 = _b.sent();
return [3, 9];
case 9:
slLoop();
return [2];
}
});
});
}, nat.ok ? (opts.track && !_lwBad ? 200 : 700) : (_lwBad ? 350 : 60));
})();
return [2];
}
});
});
}
function cycle() {
if (busy)
return;
if (devices.length < 2) {
say('لا توجد عدسة أخرى في هذا الجهاز', '#fca5a5');
return;
}
devIdx = (devIdx + 1) % devices.length;
var d = devices[devIdx];
lsSet(CAM_KEY, d.deviceId);
say('أبدّل العدسة… ' + (d.label ? '(' + d.label.slice(0, 28) + ')' : (devIdx + 1) + '/' + devices.length));
startCam(d.deviceId).catch(function (e) { say((e && e.message) || 'تعذّر تشغيل هذه العدسة', '#fca5a5'); });
}
function grabStill() {
return __awaiter(this, void 0, void 0, function () {
var blob, e_13, w, h, c;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!(track && global.ImageCapture && !opts.track)) return [3, 6];
_a.label = 1;
case 1:
_a.trys.push([1, 5, , 6]);
return [4, Promise.race([new global.ImageCapture(track).takePhoto(), new Promise(function (ok) { setTimeout(function () { ok(null); }, 4000); })])];
case 2:
blob = _a.sent();
if (!(blob && blob.size)) return [3, 4];
return [4, toCanvas(blob)];
case 3: return [2, _a.sent()];
case 4: return [3, 6];
case 5:
e_13 = _a.sent();
return [3, 6];
case 6:
w = vid.videoWidth, h = vid.videoHeight;
if (!w || !h)
throw new Error('الكاميرا لم تبدأ بعد');
c = mkCanvas(w, h);
c.getContext('2d').drawImage(vid, 0, 0, w, h);
return [2, c];
}
});
});
}
function analyze(canvas, label) {
return __awaiter(this, void 0, void 0, function () {
var img, r, labelText, progress, both, e_14;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (busy)
return [2];
busy = true;
img = ui.querySelector('[data-still]');
try {
img.src = fitCanvas(canvas, 900).toDataURL('image/jpeg', 0.6);
img.style.display = 'block';
}
catch (e) { }
say('⏳ ' + label + ' — أحلّل الصورة…', '#fde68a');
r = null, labelText = null;
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
progress = function (t) { if (!done)
say('⏳ ' + t, '#fde68a'); };
return [4, Promise.all([still(canvas, { known: opts.known, onProgress: progress, track: opts.track }), (typeof opts.onLabel !== 'function' ? Promise.resolve(null) : readLabelText(canvas, { onProgress: progress, timeout: opts.labelTimeout || 12000 }).catch(function () { return null; }))])];
case 2:
both = _a.sent();
r = both[0];
labelText = both[1];
return [3, 4];
case 3:
e_14 = _a.sent();
r = null;
return [3, 4];
case 4:
busy = false;
if (done)
return [2];
img.style.display = 'none';
if (r && r.code) {
deliver(r.code, label === 'من الصور' ? 'photo' : 'camera-photo', { labelText: labelText });
return [2];
}
say(opts.track ? 'ما قريت رقم الشحنة — قرّب على الباركود أو على سطر «Sendungs-ID» وصوّر مرّة تانية' : 'لم أجد باركوداً ولا رقماً يطابق منتجاً — قرّب أو صوّر أوضح وبإضاءة جيّدة ثمّ أعد المحاولة', '#fca5a5');
return [2];
}
});
});
}
ui.querySelector('[data-cyc]').addEventListener('click', function () { if (paused)
setPause(false); cycle(); });
ui.querySelector('[data-torch]').addEventListener('click', function () { if (!paused)
setTorch(!torch); });
if (ui.querySelector('[data-pause]'))
ui.querySelector('[data-pause]').addEventListener('click', function () { setPause(!paused); });
if (ui.querySelector('[data-mrow]')) {
ui.querySelector('[data-many]').addEventListener('click', function () { if (paused)
setPause(false); setMany(!many); });
ui.querySelector('[data-take]').addEventListener('click', takeMany);
}
var shooting = false, shotBtn = ui.querySelector('[data-shot]');
shotBtn.addEventListener('click', function () {
if (paused)
setPause(false);
if (busy || shooting) {
say('⏳ لحظة — عم اقرأ الصورة…', '#fde68a');
return;
}
shooting = true;
shotBtn.disabled = true;
shotBtn.style.opacity = '.6';
shotBtn.textContent = '⏳ عم صوّر…';
say('⏳ عم صوّر — ثبّت الموبايل…', '#fde68a');
var back = function () { shooting = false; shotBtn.disabled = false; shotBtn.style.opacity = ''; shotBtn.textContent = '📸 صوّر الباركود'; };
grabStill().then(function (c) { if (done)
return; return analyze(c, 'تصوير'); }).catch(function (e) { if (!done)
say((e && e.message) || 'تعذّر التصوير', '#fca5a5'); }).then(back, back);
});
var fileIn = ui.querySelector('[data-file]');
ui.querySelector('[data-pick]').addEventListener('click', function () { if (!busy) {
lsSet('gmt_cam_at', String(Date.now()));
fileIn.value = '';
fileIn.click();
} });
fileIn.addEventListener('change', function () {
var f = fileIn.files && fileIn.files[0];
if (!f)
return;
toCanvas(f).then(function (c) { return analyze(c, 'من الصور'); }).catch(function () { say('تعذّرت قراءة الصورة', '#fca5a5'); });
});
startCam(null).catch(function (e) {
if (done)
return;
say(((e && e.message) || 'تعذّر تشغيل الكاميرا') + ' — يمكنك استعمال «🖼️ من الصور»', '#fca5a5');
});
return close;
}
function find(p) {
var W = global.GMTWedge, all = function (c) { c = String(c || '').trim(); return !c ? [] : [c, curCode(c)].concat(W && W.alts ? (W.alts(c).codes || []) : []).map(String); };
var want = {};
all(p && p.barcode).concat(all(p && p.maker_barcode)).forEach(function (c) { want[c] = 1; });
if (!Object.keys(want).length) {
toast('هالمنتج ما إله باركود لندوّر عليه', 'err');
return null;
}
var t = document.createElement('i');
t.textContent = p.name || '';
return camera(function () { }, { title: 'عم دوّر على: ' + t.innerHTML, target: function (c) { return all(c).some(function (x) { return want[x]; }); } });
}
function photo(onCode) {
var inp = document.createElement('input');
inp.type = 'file';
inp.accept = 'image/*';
inp.setAttribute('capture', 'environment');
inp.style.display = 'none';
document.body.appendChild(inp);
inp.addEventListener('change', function () {
var f = inp.files && inp.files[0];
inp.remove();
if (!f)
return;
toast('⏳ أقرأ الباركود من الصورة…');
Promise.all([decodeFile(f), Promise.resolve(null)]).then(function (both) {
var code = both[0], labelText = both[1];
if (!code) {
toast('لم أجد باركوداً في الصورة — صوّر الملصق عن قرب وبإضاءة جيّدة', 'err');
return;
}
try {
if (navigator.vibrate)
navigator.vibrate(60);
}
catch (e) { }
try {
if (global.GMTSound)
GMTSound.play('scan');
}
catch (e) { }
if (onCode)
onCode(curCode(code), 'photo', { labelText: labelText });
}).catch(function (e) { toast('تعذّرت قراءة الصورة: ' + ((e && e.message) || e), 'err'); });
});
inp.click();
}
function decodeFile(file) {
return loadZXing().then(function (ZX) {
return new Promise(function (ok) {
var url = URL.createObjectURL(file), img = new Image();
img.onload = function () {
URL.revokeObjectURL(url);
var hints = new Map();
try {
var F = ZX.BarcodeFormat;
hints.set(ZX.DecodeHintType.POSSIBLE_FORMATS, [F.CODE_128, F.CODE_39, F.CODE_93, F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E, F.ITF, F.CODABAR, F.QR_CODE, F.DATA_MATRIX].filter(function (x) { return x != null; }));
hints.set(ZX.DecodeHintType.TRY_HARDER, true);
}
catch (e) { }
var mf = new ZX.MultiFormatReader();
try {
mf.setHints(hints);
}
catch (e) { }
function canvasFor(rot) {
var k = Math.min(1, 1600 / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
var w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k), pad = 40;
var c = document.createElement('canvas'), g = c.getContext('2d');
c.width = (rot ? h : w) + pad * 2;
c.height = (rot ? w : h) + pad * 2;
g.fillStyle = '#fff';
g.fillRect(0, 0, c.width, c.height);
g.translate(c.width / 2, c.height / 2);
if (rot)
g.rotate(Math.PI / 2);
g.drawImage(img, -w / 2, -h / 2, w, h);
return c;
}
var tries = [[0, 'Hybrid'], [0, 'Global'], [1, 'Hybrid'], [1, 'Global']];
for (var i = 0; i < tries.length; i++) {
try {
var src = new ZX.HTMLCanvasElementLuminanceSource(canvasFor(tries[i][0]));
var bin = tries[i][1] === 'Hybrid' ? new ZX.HybridBinarizer(src) : new ZX.GlobalHistogramBinarizer(src);
var r = mf.decodeWithState ? mf.decodeWithState(new ZX.BinaryBitmap(bin)) : mf.decode(new ZX.BinaryBitmap(bin), hints);
var t = String(r && (r.getText ? r.getText() : r.text) || '').trim();
if (t)
return ok(t);
}
catch (e) { }
}
ok('');
};
img.onerror = function () { URL.revokeObjectURL(url); ok(''); };
img.src = url;
});
});
}
function curCode(c) { return global.GMTOldCodes ? global.GMTOldCodes.to(c) : c; }
function listen(onCode, opt) {
if (_listening)
return;
_listening = true;
opt = opt || {};
var it = { minLen: opt.minLen || 4, fn: function (code) {
return onCode ? onCode(curCode(code), 'scanner') : undefined;
} };
if (global.GMTWedge)
global.GMTWedge.on(it.fn, it);
else
(global.GMTWedgeQ = global.GMTWedgeQ || []).push(it);
}
function attach(input, onCode, opts) {
if (!input)
return null;
opts = opts || {};
var fire = function (code, how) {
input.value = code;
try {
input.dispatchEvent(new Event('input', { bubbles: true }));
}
catch (e) { }
try {
input.dispatchEvent(new Event('change', { bubbles: true }));
}
catch (e) { }
if (onCode)
onCode(code, how);
};
var btn = document.createElement('button');
btn.type = 'button';
btn.title = 'مسح باركود بالكاميرا';
btn.setAttribute('data-gmt-scan', '1');
btn.setAttribute('aria-label', 'مسح باركود');
btn.innerHTML = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"'
+ ' stroke-width="2" stroke-linecap="round" aria-hidden="true">'
+ '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/>'
+ '<path d="M7 8v8M10.5 8v8M14 8v8M17 8v8"/></svg>'
+ '<span class="gmt-scan-tx">باركود</span>';
btn.style.cssText = opts.style || ('display:inline-flex;align-items:center;gap:6px;'
+ 'border:1px solid var(--u-border,#e5e7eb);background:var(--u-surface,#fff);'
+ 'color:var(--u-ink-2,#334155);cursor:pointer;font-family:inherit;font-size:12px;'
+ 'font-weight:800;line-height:1;padding:0 11px;min-height:34px;border-radius:9px;'
+ 'white-space:nowrap;');
btn.addEventListener('click', function (e) { e.preventDefault(); camera(fire); });
(opts.into || input.parentElement || document.body).appendChild(btn);
if (opts.photo) {
var pb = document.createElement('button');
pb.type = 'button';
pb.setAttribute('data-gmt-scan-photo', '1');
pb.title = 'قراءة الباركود من صورة';
pb.textContent = '📸 صورة';
pb.style.cssText = btn.style.cssText;
pb.addEventListener('click', function (e) { e.preventDefault(); photo(fire); });
(opts.into || input.parentElement || document.body).appendChild(pb);
}
input.__gmtScanFire = fire;
listen(function (code, how) {
var a = document.activeElement;
if (a === input || (a && a.__gmtScanFire))
try {
if (global.GMTSound)
GMTSound.play('scan');
}
catch (e2) { }
if (a && a !== input && a.__gmtScanFire) {
a.__gmtScanFire(code, how);
return;
}
if (a !== input && /بحث|ابحث|search/i.test([input.placeholder, input.id, input.type].join(' ')))
return false;
fire(code, how);
});
return btn;
}
function serialCandidates(texts, parse) {
parse = parse || (global.GMTSerial && global.GMTSerial.parse);
var out = [], seen = {};
if (!parse)
return out;
(texts || []).forEach(function (t) {
var r = null;
try {
r = parse(t);
}
catch (_) { }
((r && r.candidates) || []).forEach(function (c) { if (!seen[c.code]) {
seen[c.code] = 1;
out.push(c);
} });
});
out.sort(function (a, b) { return (b.sure ? 1 : 0) - (a.sure ? 1 : 0); });
return out.slice(0, 8);
}
function serialChoose(cands, onPick, opts) {
opts = opts || {};
var old = document.getElementById('gmt-serial-pick');
if (old)
old.remove();
var ov = document.createElement('div');
ov.id = 'gmt-serial-pick';
ov.setAttribute('data-gmt-modal', 'static');
ov.style.cssText = "position:fixed;top:0;right:0;bottom:0;left:0;z-index:99999;background:rgba(15,18,25,.6);display:flex;align-items:center;justify-content:center;padding:14px;direction:rtl";
var box = document.createElement('div');
box.style.cssText = 'background:#fff;border-radius:16px;max-width:420px;width:100%;padding:14px;font-family:inherit;max-height:85vh;overflow:auto';
var h = document.createElement('div');
h.style.cssText = 'font-weight:900;font-size:14px;margin-bottom:4px';
h.textContent = '🔤 أرقام قُرئت من الملصق';
var sub = document.createElement('div');
sub.style.cssText = 'font-size:12px;color:#475569;margin-bottom:8px;font-weight:700';
sub.textContent = cands.length ? 'اختر الرقم الصحيح بعد مقارنته بالملصق — ما بينحفظ شي تلقائياً' : 'ما لقيت رقماً واضحاً — صوّر الملصق عن قرب وبإضاءة جيّدة أو اكتبه يدوياً';
box.appendChild(h);
box.appendChild(sub);
function close() { if (opts._url) {
try {
URL.revokeObjectURL(opts._url);
}
catch (_) { }
opts._url = null;
} ov.remove(); }
ov._gmtClose = close;
cands.forEach(function (c) {
var b = document.createElement('button');
b.type = 'button';
b.setAttribute('data-serial-cand', c.code);
b.style.cssText = 'display:flex;width:100%;align-items:center;gap:8px;border:1.5px solid ' + (c.sure ? '#86efac' : '#e2e8f0') + ';background:' + (c.sure ? '#f0fdf4' : '#f8fafc') + ';border-radius:10px;padding:9px 10px;margin-bottom:6px;cursor:pointer;font-family:inherit';
var code = document.createElement('b');
code.dir = 'ltr';
code.style.cssText = 'flex:1;text-align:left;font-family:monospace;font-size:14px';
code.textContent = c.code;
var why = document.createElement('span');
why.style.cssText = 'font-size:11px;color:#64748b;font-weight:700';
why.textContent = (c.kind === 'imei' ? 'IMEI · ' : 'S/N · ') + (c.why || '');
b.appendChild(code);
b.appendChild(why);
b.addEventListener('click', function () { close(); try {
onPick(c.code, 'label', c);
}
catch (_) { } });
box.appendChild(b);
});
var x = document.createElement('button');
x.type = 'button';
x.setAttribute('data-serial-cancel', '1');
x.textContent = 'إغلاق';
x.style.cssText = 'width:100%;border:1px solid #cbd5e1;background:#fff;border-radius:10px;padding:8px;font-weight:800;cursor:pointer;font-family:inherit';
x.addEventListener('click', close);
if (opts.src)
serialRescue(box, opts, onPick, close);
box.appendChild(x);
ov.addEventListener('click', function (e) { if (e.target === ov)
close(); });
ov.appendChild(box);
document.body.appendChild(ov);
return ov;
}
function serialFromSource(source, opts) {
return __awaiter(this, void 0, void 0, function () {
var c, texts, viaBar, _a, d, _3, cands, lt, _4;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
opts = opts || {};
if (!(source && source.getContext)) return [3, 1];
_a = source;
return [3, 3];
case 1: return [4, toCanvas(source)];
case 2:
_a = _b.sent();
_b.label = 3;
case 3:
c = _a, texts = [], viaBar = null;
_b.label = 4;
case 4:
_b.trys.push([4, 6, , 7]);
return [4, decodeDeep(c, opts)];
case 5:
d = _b.sent();
if (d && d.code) {
viaBar = d.code;
texts.push(String(d.code));
}
return [3, 7];
case 6:
_3 = _b.sent();
return [3, 7];
case 7:
cands = serialCandidates(texts, opts.parse);
if (!!cands.length) return [3, 12];
lt = null;
_b.label = 8;
case 8:
_b.trys.push([8, 10, , 11]);
return [4, readLabelText(c, { timeout: opts.timeout || 14000, onProgress: opts.onProgress })];
case 9:
lt = _b.sent();
return [3, 11];
case 10:
_4 = _b.sent();
return [3, 11];
case 11:
if (lt) {
texts = (lt.lines || []).slice();
texts.unshift(lt.lines ? lt.lines.join(' ') : lt.text);
cands = serialCandidates(texts, opts.parse);
}
_b.label = 12;
case 12: return [2, { cands: cands, barcode: viaBar }];
}
});
});
}
var BASE = (function () { try {
var s = document.currentScript && document.currentScript.src;
return s ? s.replace(/[^\/]*$/, '') : '';
}
catch (_) {
return '';
} }());
function loadDocScan() {
if (global.GMTDocScan)
return Promise.resolve(global.GMTDocScan);
return new Promise(function (ok) { var s = document.createElement('script'); s.src = BASE + "old/gmt-docscan.js?v=20261128a2"; s.onload = function () { ok(global.GMTDocScan || null); }; s.onerror = function () { ok(null); }; document.head.appendChild(s); });
}
function serialAI(source) {
return __awaiter(this, void 0, void 0, function () {
var c, m, k, o, u, ctl, t, r, j, _5, a, i, e, v;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, toCanvas(source)];
case 1:
c = _a.sent(), m = 1600, k = Math.min(1, m / Math.max(c.width, c.height)), o = document.createElement('canvas');
o.width = Math.round(c.width * k);
o.height = Math.round(c.height * k);
o.getContext('2d').drawImage(c, 0, 0, o.width, o.height);
u = (global.GMT_DB && global.GMT_DB.MAIN && global.GMT_DB.MAIN.url) || 'https://ysawzwtmodkqqbqoiojj.supabase.co';
ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 30000), j = {};
_a.label = 2;
case 2:
_a.trys.push([2, , 8, 9]);
return [4, fetch(String(u).replace(/\/+$/, '') + '/functions/v1/gmt-vision', { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
system: 'أنت تقرأ الأرقام التسلسلية من صور ملصقات الأجهزة وعلبها. انسخ ما تراه حرفاً حرفاً ولا تخمّن ولا تُكمل ناقصاً.',
question: 'اقرأ الرقم التسلسلي (S/N أو Serial No) أو IMEI الظاهر بالصورة. تجاهل باركود الصنف (EAN/UPC) واسم الموديل. أعد JSON فقط: {"codes":["..."]} — وإن لم يكن الرقم واضحاً كلّه فأعد {"codes":[]}',
image: o.toDataURL('image/jpeg', 0.85).split(',')[1], image_type: 'image/jpeg'
}) })];
case 3:
r = _a.sent();
_a.label = 4;
case 4:
_a.trys.push([4, 6, , 7]);
return [4, r.json()];
case 5:
j = _a.sent();
return [3, 7];
case 6:
_5 = _a.sent();
return [3, 7];
case 7: return [3, 9];
case 8:
clearTimeout(t);
return [7];
case 9:
if (!r.ok || j.error)
throw new Error(j.error || ('HTTP ' + r.status));
a = String(j.answer || ''), i = a.indexOf('{'), e = a.lastIndexOf('}'), v = null;
try {
v = JSON.parse(a.slice(i, e + 1));
}
catch (_) { }
return [2, ((v && Array.isArray(v.codes)) ? v.codes : []).map(function (x) { return String(x || '').toUpperCase().replace(/^(S\/?N|IMEI)[\s:.#-]*/, '').replace(/[^A-Z0-9-]/g, ''); })
.filter(function (x, n, all) { return x.length >= 4 && x.length <= 30 && /\d/.test(x) && all.indexOf(x) === n; }).slice(0, 6)
.map(function (x) { return { code: x, kind: /^\d{15}$/.test(x) ? 'imei' : 'serial', sure: false, why: 'قراءة الذكاء — قارنها بالصورة' }; })];
}
});
});
}
function serialRescue(box, opts, onPick, close) {
var st = 'border:1.5px solid #cbd5e1;background:#fff;color:#0f172a;border-radius:10px;padding:9px 8px;font-weight:900;font-size:12.5px;cursor:pointer;font-family:inherit;flex:1';
var im = document.createElement('img');
im.alt = 'صورة الرقم';
im.setAttribute('data-serial-img', '1');
opts._url = URL.createObjectURL(opts.src);
im.src = opts._url;
im.style.cssText = 'display:block;width:100%;max-height:34vh;object-fit:contain;background:#0f1219;border-radius:10px;margin:4px 0 8px;cursor:zoom-in';
im.addEventListener('click', function () { var z = im.style.maxHeight === 'none'; im.style.maxHeight = z ? '34vh' : 'none'; im.style.width = z ? '100%' : '220%'; im.style.maxWidth = z ? '100%' : 'none'; });
var say = document.createElement('div');
say.setAttribute('data-serial-say', '1');
say.style.cssText = 'min-height:18px;font-size:12px;font-weight:800;color:#475569;margin:4px 0';
var row = document.createElement('div');
row.style.cssText = 'display:flex;gap:6px';
function mk(attr, txt, fn) { var b = document.createElement('button'); b.type = 'button'; b.setAttribute(attr, '1'); b.textContent = txt; b.style.cssText = st; b.addEventListener('click', fn); row.appendChild(b); return b; }
function again(cands, src) { close(); serialChoose(cands, onPick, Object.assign({}, opts, { src: src || opts.src, _url: null })); }
var crop = mk('data-serial-crop', '✂️ قصّ وتجليس', function () {
return __awaiter(this, void 0, void 0, function () {
var D, r, g, c, _6, e_15;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
crop.disabled = true;
say.textContent = '⏳ أفتح الماسح…';
_a.label = 1;
case 1:
_a.trys.push([1, 9, , 10]);
return [4, loadDocScan()];
case 2:
D = _a.sent();
if (!D)
throw new Error('الماسح ما انفتح');
close();
return [4, D.open(opts.orig || opts.src, { title: 'حدّد الرقم أو الملصق' })];
case 3:
r = _a.sent();
if (r && r.retake)
return [2, serialPhoto(onPick, opts)];
if (!r || !r.scanned)
return [2, again([], opts.src)];
toast('⏳ أقرأ الرقم من النسخة المقصوصة…');
return [4, serialFromSource(r.scanned, opts)];
case 4:
g = _a.sent(), c = g.cands;
if (!!c.length) return [3, 8];
_a.label = 5;
case 5:
_a.trys.push([5, 7, , 8]);
return [4, serialAI(r.scanned)];
case 6:
c = _a.sent();
return [3, 8];
case 7:
_6 = _a.sent();
return [3, 8];
case 8:
again(c, r.scanned);
return [3, 10];
case 9:
e_15 = _a.sent();
toast('القصّ ما ضبط: ' + ((e_15 && e_15.message) || e_15), 'err');
if (!document.getElementById('gmt-serial-pick'))
again([], opts.src);
else {
crop.disabled = false;
say.textContent = '';
}
return [3, 10];
case 10: return [2];
}
});
});
});
var ai = mk('data-serial-ai', '🤖 اقرأها بالذكاء', function () {
return __awaiter(this, void 0, void 0, function () {
var c, e_16;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
ai.disabled = true;
say.textContent = '⏳ الذكاء عم يقرا الصورة…';
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, serialAI(opts.src)];
case 2:
c = _a.sent();
if (!document.body.contains(box))
return [2];
if (c.length)
return [2, again(c)];
say.textContent = 'ما قدر يقراها بوضوح — جرّب القصّ أو انقل الرقم بإيدك';
return [3, 4];
case 3:
e_16 = _a.sent();
say.textContent = 'الذكاء ما ردّ (' + ((e_16 && e_16.message) || e_16) + ') — انقل الرقم بإيدك';
return [3, 4];
case 4:
ai.disabled = false;
return [2];
}
});
});
});
var f = document.createElement('form');
f.style.cssText = 'display:flex;gap:6px;margin:8px 0';
var inp = document.createElement('input');
inp.dir = 'ltr';
inp.autocomplete = 'off';
inp.setAttribute('data-serial-type', '1');
inp.placeholder = 'أو انقل الرقم من الصورة هون';
inp.style.cssText = 'flex:1;min-width:0;border:1.5px solid #cbd5e1;border-radius:10px;padding:9px 10px;font-size:15px;font-weight:800';
var go = document.createElement('button');
go.type = 'submit';
go.textContent = 'اعتمد';
go.style.cssText = 'border:0;background:#D5001C;color:#fff;border-radius:10px;padding:9px 16px;font-weight:900;cursor:pointer;font-family:inherit';
f.addEventListener('submit', function (e) { e.preventDefault(); var v = inp.value.trim(); if (!v) {
inp.focus();
return;
} close(); try {
onPick(v, 'typed', null);
}
catch (_) { } });
f.appendChild(inp);
f.appendChild(go);
box.insertBefore(im, box.children[2] || null);
box.appendChild(row);
box.appendChild(say);
box.appendChild(f);
}
function serialPhoto(onPick, opts) {
opts = opts || {};
var inp = document.createElement('input');
inp.type = 'file';
inp.accept = 'image/*';
inp.setAttribute('capture', 'environment');
inp.style.display = 'none';
document.body.appendChild(inp);
inp.addEventListener('change', function () {
var f = inp.files && inp.files[0];
inp.remove();
if (!f)
return;
toast('⏳ أقرأ رقم الملصق من الصورة…');
serialFromSource(f, opts).then(function (r) {
try {
if (global.GMTSound)
GMTSound.play(r.cands.length ? 'scan' : 'warn');
}
catch (_) { }
serialChoose(r.cands, onPick, Object.assign({}, opts, { src: f, orig: f }));
}).catch(function (e) { toast('تعذّرت قراءة الصورة: ' + ((e && e.message) || e), 'err'); });
});
inp.click();
}
global.GMTScan = { find: find, trackLike: trackLike, trackFromText: trackFromText, hermesOk: hermesOk, junk: junk, still: still, decodeDeep: decodeDeep, scanLines: scanLines, liveStep: liveStep, pickCenter: pickCenter, readDigits: readDigits, readLabelText: readLabelText, matchDigits: matchDigits, camera: camera, listen: listen, attach: attach, photo: photo, decodeFile: decodeFile, serialPhoto: serialPhoto, serialFromSource: serialFromSource, serialChoose: serialChoose, serialCandidates: serialCandidates };
}(typeof window !== 'undefined' ? window : this));
