(function (global) {
'use strict';
if (global.GMTLensLocal)
return;
var doc = global.document;
var S = 224, D = 128, VER = 3;
var MODEL_URL = 'lib/lens-model/model.json', FEAT = 'module_apply_default/MobilenetV2/Logits/AvgPool';
var TF_SRC = 'lib/tf.min.js?v=4.22.0';
function loadScript(src) { return new Promise(function (ok, bad) { var s = doc.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { bad(new Error('تعذّر تحميل ' + src)); }; doc.head.appendChild(s); }); }
function toCanvas(src, mode) {
var w = src.naturalWidth || src.videoWidth || src.width, h = src.naturalHeight || src.videoHeight || src.height;
if (!w || !h)
return null;
var s0 = Math.min(1, 320 / Math.max(w, h)), c0 = doc.createElement('canvas');
c0.width = Math.max(1, Math.round(w * s0));
c0.height = Math.max(1, Math.round(h * s0));
var g0 = c0.getContext('2d', { willReadFrequently: true });
g0.fillStyle = '#fff';
g0.fillRect(0, 0, c0.width, c0.height);
g0.drawImage(src, 0, 0, c0.width, c0.height);
var bx = 0, by = 0, bw = c0.width, bh = c0.height;
if (mode === 'shot' || mode === 'tight') {
var m = Math.min(bw, bh) * (mode === 'tight' ? 0.55 : 0.8);
bx = (bw - m) / 2;
by = (bh - m) / 2;
bw = bh = m;
}
else if (mode !== 'full') {
var d = g0.getImageData(0, 0, c0.width, c0.height).data, x0 = c0.width, y0 = c0.height, x1 = -1, y1 = -1;
for (var y = 0; y < c0.height; y += 2)
for (var x = 0; x < c0.width; x += 2) {
var i = (y * c0.width + x) * 4;
if (d[i] < 238 || d[i + 1] < 238 || d[i + 2] < 238) {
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
if (x1 > x0 + 8 && y1 > y0 + 8) {
bx = Math.max(0, x0 - 4);
by = Math.max(0, y0 - 4);
bw = Math.min(c0.width - bx, x1 - x0 + 9);
bh = Math.min(c0.height - by, y1 - y0 + 9);
}
}
var c = doc.createElement('canvas');
c.width = c.height = S;
var g = c.getContext('2d');
g.fillStyle = '#fff';
g.fillRect(0, 0, S, S);
var sc = S / Math.max(bw, bh), dw = bw * sc, dh = bh * sc;
g.imageSmoothingQuality = 'high';
g.drawImage(c0, bx, by, bw, bh, (S - dw) / 2, (S - dh) / 2, dw, dh);
return c;
}
var modelP = null, BACKEND = '';
var WK = null, WN = 0, WAITS = {}, WOFF = false;
function backsOf() { try {
if (localStorage.getItem('gmt_lens_backend') === 'cpu')
return ['cpu'];
}
catch (_) { } return ['webgl', 'cpu']; }
function noteBack(b) { if (!b)
return; BACKEND = b; if (b === 'cpu') {
try {
localStorage.setItem('gmt_lens_backend', 'cpu');
}
catch (_) { }
} }
function wkOff(e) { WOFF = true; var W = WAITS; WAITS = {}; try {
if (WK)
WK.terminate();
}
catch (_) { } WK = null; modelP = null; Object.keys(W).forEach(function (k) { W[k].bad(e); }); }
function wkAsk(m, tr) { return new Promise(function (ok, bad) { if (!WK)
return bad(new Error('worker')); m.id = ++WN; WAITS[m.id] = { ok: ok, bad: bad }; WK.postMessage(m, tr || []); }); }
function wkStart() {
WK = new Worker("old/gmt-lens-worker.js?v=20261215b2141");
WK.onmessage = function (e) { var d = e.data || {}, w = WAITS[d.id]; if (!w)
return; delete WAITS[d.id]; if (d.ok) {
noteBack(d.backend);
w.ok(d);
}
else
w.bad(new Error(d.err)); };
WK.onerror = function (e) { try {
e.preventDefault();
}
catch (_) { } wkOff(new Error('worker')); };
return wkAsk({ op: 'init', tf: TF_SRC, model: MODEL_URL, feat: FEAT, size: S, backs: backsOf() }).then(function () { return { worker: true }; });
}
function loadModel() {
if (modelP)
return modelP;
if (!WOFF && !global.tf && typeof Worker === 'function' && typeof OffscreenCanvas === 'function') {
var wp = modelP = wkStart().catch(function (e) { if (!WOFF)
wkOff(e); if (modelP === wp)
modelP = null; return loadModel(); });
modelP.catch(function () { if (modelP === wp)
modelP = null; });
return modelP;
}
modelP = (function () {
return __awaiter(this, void 0, void 0, function () {
var tf, last, backs, i, m, e_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!!global.tf) return [3, 2];
return [4, loadScript(TF_SRC)];
case 1:
_a.sent();
_a.label = 2;
case 2:
tf = global.tf, last = null;
backs = backsOf();
i = 0;
_a.label = 3;
case 3:
if (!(i < backs.length)) return [3, 10];
_a.label = 4;
case 4:
_a.trys.push([4, 8, , 9]);
return [4, tf.setBackend(backs[i])];
case 5:
if (!(_a.sent()))
return [3, 9];
return [4, tf.ready()];
case 6:
_a.sent();
return [4, tf.loadGraphModel(MODEL_URL)];
case 7:
m = _a.sent();
tf.tidy(function () { m.execute(tf.zeros([1, S, S, 3]), FEAT).dataSync(); });
noteBack(backs[i]);
return [2, m];
case 8:
e_1 = _a.sent();
last = e_1;
return [3, 9];
case 9:
i++;
return [3, 3];
case 10: throw last || new Error('لا معالج متاح للعين');
}
});
});
})();
modelP.catch(function () { modelP = null; });
return modelP;
}
function embedRaw(src, mode) {
return __awaiter(this, void 0, void 0, function () {
var m, c, px, rgb, i, j, e_2, tf, out, a, e_3, out2, a2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, loadModel()];
case 1:
m = _a.sent(), c = src && src.tagName === 'CANVAS' && src.width === S && mode === 'ready' ? src : toCanvas(src, mode || 'catalog');
if (!c)
return [2, null];
if (!m.worker) return [3, 6];
px = c.getContext('2d').getImageData(0, 0, S, S).data, rgb = new Int32Array(S * S * 3);
for (i = 0, j = 0; i < px.length; i += 4) {
rgb[j++] = px[i];
rgb[j++] = px[i + 1];
rgb[j++] = px[i + 2];
}
_a.label = 2;
case 2:
_a.trys.push([2, 4, , 6]);
return [4, wkAsk({ op: 'embed', rgb: rgb }, [rgb.buffer])];
case 3: return [2, (_a.sent()).v];
case 4:
e_2 = _a.sent();
if (!WOFF)
wkOff(e_2);
return [4, loadModel()];
case 5:
m = _a.sent();
return [3, 6];
case 6:
tf = global.tf;
_a.label = 7;
case 7:
_a.trys.push([7, 9, , 12]);
out = tf.tidy(function () { return m.execute(tf.browser.fromPixels(c).toFloat().div(255).expandDims(0), FEAT).reshape([-1]); });
return [4, out.data()];
case 8:
a = _a.sent();
out.dispose();
return [2, Float32Array.from(a)];
case 9:
e_3 = _a.sent();
if (BACKEND === 'cpu')
throw e_3;
try {
localStorage.setItem('gmt_lens_backend', 'cpu');
}
catch (_) { }
modelP = null;
return [4, loadModel()];
case 10:
m = _a.sent();
out2 = tf.tidy(function () { return m.execute(tf.browser.fromPixels(c).toFloat().div(255).expandDims(0), FEAT).reshape([-1]); });
return [4, out2.data()];
case 11:
a2 = _a.sent();
out2.dispose();
return [2, Float32Array.from(a2)];
case 12: return [2];
}
});
});
}
var PCA = null;
function project(raw) {
if (!PCA)
return null;
var n0 = 0, i, j;
for (i = 0; i < raw.length; i++)
n0 += raw[i] * raw[i];
n0 = Math.sqrt(n0) || 1;
var out = new Float32Array(D);
for (j = 0; j < D; j++) {
var s = 0, row = PCA.comp[j], sc = PCA.scale[j];
for (i = 0; i < raw.length; i++)
s += (raw[i] / n0 - PCA.mean[i]) * row[i];
out[j] = s * sc;
}
var n = 0;
for (j = 0; j < D; j++)
n += out[j] * out[j];
n = Math.sqrt(n) || 1;
for (j = 0; j < D; j++)
out[j] /= n;
return out;
}
function embed(src, mode) {
return __awaiter(this, void 0, void 0, function () { var r; return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, loadIndex()];
case 1:
_a.sent();
return [4, embedRaw(src, mode)];
case 2:
r = _a.sent();
return [2, r ? project(r) : null];
}
}); });
}
function sim(a, b) { if (!a || !b)
return 0; var d = 0; for (var i = 0; i < D; i++)
d += a[i] * b[i]; return d; }
function embedMulti(src) {
return __awaiter(this, void 0, void 0, function () {
var out, i, M, v, e_4;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
out = [];
i = 0, M = ['shot', 'full', 'tight'];
_a.label = 1;
case 1:
if (!(i < M.length)) return [3, 6];
_a.label = 2;
case 2:
_a.trys.push([2, 4, , 5]);
return [4, embed(src, M[i])];
case 3:
v = _a.sent();
if (v)
out.push(v);
return [3, 5];
case 4:
e_4 = _a.sent();
if (!out.length && i === M.length - 1)
throw e_4;
return [3, 5];
case 5:
i++;
return [3, 1];
case 6: return [2, out];
}
});
});
}
function b64(u8) { var s = ''; for (var i = 0; i < u8.length; i++)
s += String.fromCharCode(u8[i]); return btoa(s); }
function unb64(s) { var t = atob(s), u = new Uint8Array(t.length); for (var i = 0; i < t.length; i++)
u[i] = t.charCodeAt(i); return u; }
function pack(v) { var u = new Uint8Array(D); for (var i = 0; i < D; i++)
u[i] = Math.max(0, Math.min(255, Math.round(v[i] * 127 * 4 + 128))); return VER + ':' + b64(u); }
function unpack(str) {
var m = /^(\d+):(.+)$/.exec(String(str || ''));
if (!m || +m[1] !== VER)
return null;
var u = unb64(m[2]);
if (u.length !== D)
return null;
var v = new Float32Array(D), n = 0, i;
for (i = 0; i < D; i++) {
v[i] = (u[i] - 128) / (127 * 4);
n += v[i] * v[i];
}
n = Math.sqrt(n) || 1;
for (i = 0; i < D; i++)
v[i] /= n;
return v;
}
var IDX = null, IDXP = null, LOCAL_KEY = 'gmt_lens_samples_local';
function cfgPOS() { try {
if (typeof CONFIG !== 'undefined' && CONFIG.SUPABASE_URL && CONFIG.SUPABASE_KEY)
return CONFIG;
}
catch (_) { } return null; }
function sbBase() { try {
var u = (global.GMT_DB && GMT_DB.MAIN && GMT_DB.MAIN.url) || (cfgPOS() && cfgPOS().SUPABASE_URL) || global.SUPABASE_URL;
if (u)
return String(u).replace(/\/+$/, '');
}
catch (_) { } return 'https://ysawzwtmodkqqbqoiojj.supabase.co'; }
function sbKey() { try {
return (global.GMT_DB && GMT_DB.MAIN && GMT_DB.MAIN.key) || (cfgPOS() && cfgPOS().SUPABASE_KEY) || global.SUPABASE_ANON_KEY || '';
}
catch (_) {
return '';
} }
function loadIndex() {
if (IDXP)
return IDXP;
IDXP = (function () {
return __awaiter(this, void 0, void 0, function () {
var byId, r, j, mean, comp, scale, i, k, row, key, rs, _1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
byId = {};
return [4, fetch('lens-index.json?v=' + (global.GMT_LENS_INDEX_V || '3'))];
case 1:
r = _a.sent();
if (!r.ok)
throw new Error('فهرس العدسة غير موجود');
return [4, r.json()];
case 2:
j = _a.sent();
if (j.v !== VER || !j.pca)
throw new Error('فهرس العدسة قديم');
mean = new Float32Array(new Int16Array(unb64(j.pca.mean).buffer)), comp = [], scale = [];
for (i = 0; i < mean.length; i++)
mean[i] /= 32767 / j.pca.meanMax;
for (k = 0; k < D; k++) {
row = new Int8Array(unb64(j.pca.comp[k]).buffer);
comp.push(Float32Array.from(row, function (x) { return x / 127 * j.pca.compMax[k]; }));
scale.push(1);
}
PCA = { mean: mean, comp: comp, scale: scale };
Object.keys(j.items || {}).forEach(function (id) { byId[id] = (j.items[id] || []).map(function (x) { return { v: unpack(x), kind: 'catalog' }; }).filter(function (e) { return e.v; }); });
_a.label = 3;
case 3:
_a.trys.push([3, 7, , 8]);
key = sbKey();
if (!key) return [3, 6];
return [4, fetch(sbBase() + '/rest/v1/gmt_lens_samples?select=product_id,vec&approved=eq.true&order=id.desc&limit=5000', { headers: { apikey: key, Authorization: 'Bearer ' + key } })];
case 4:
rs = _a.sent();
if (!rs.ok) return [3, 6];
return [4, rs.json()];
case 5:
(_a.sent()).forEach(function (s) { var v = unpack(s.vec); if (v)
(byId[s.product_id] = byId[s.product_id] || []).push({ v: v, kind: 'sample' }); });
_a.label = 6;
case 6: return [3, 8];
case 7:
_1 = _a.sent();
return [3, 8];
case 8:
try {
(JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]') || []).forEach(function (s) { var v = unpack(s.vec); if (v)
(byId[s.pid] = byId[s.pid] || []).push({ v: v, kind: 'mine' }); });
}
catch (_) { }
IDX = byId;
return [2, byId];
}
});
});
})();
IDXP.catch(function () { IDXP = null; });
return IDXP;
}
var thumbCache = {}, HOLD = 0;
function hold(on) { HOLD = Math.max(0, HOLD + (on ? 1 : -1)); }
function thumbOf(url) { return String(url || '').replace(/\/img\/p\/(.+)\.(?:jpe?g|png|webp)$/i, '/img/t/$1.webp'); }
function imgVec(url) {
if (thumbCache[url])
return thumbCache[url];
thumbCache[url] = new Promise(function (res) {
var im = new Image();
im.crossOrigin = 'anonymous';
var tries = [thumbOf(url), url].filter(function (x, i, a) { return x && a.indexOf(x) === i; }), t = 0;
im.onload = function () { embed(im, 'catalog').then(res, function () { res(null); }); };
im.onerror = function () { t++; if (t < tries.length)
im.src = tries[t];
else
res(null); };
im.src = tries[0];
});
return thumbCache[url];
}
function planFill(products, idx, limit) {
var todo = [], MAXI = 3;
(products || []).forEach(function (p) {
var urls = [p.image_url].concat(Array.isArray(p.images) ? p.images : []).filter(function (u, i, a) { return typeof u === 'string' && u && !/^data:/.test(u) && a.indexOf(u) === i; }).slice(0, MAXI);
if (!urls.length)
return;
var have = ((idx || {})[p.id] || []).filter(function (e) { return e && e.kind === 'catalog'; }).length;
for (var k = have; k < urls.length; k++)
todo.push([String(p.id), urls[k]]);
});
return todo.slice(0, limit || 30);
}
function fillMissing(products, limit) {
return __awaiter(this, void 0, void 0, function () {
var idx, todo, i, v;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, loadIndex()];
case 1:
idx = _a.sent(), todo = planFill(products, idx, limit);
i = 0;
_a.label = 2;
case 2:
if (!(i < todo.length)) return [3, 8];
_a.label = 3;
case 3:
if (!(HOLD > 0)) return [3, 5];
return [4, new Promise(function (r) { setTimeout(r, 150); })];
case 4:
_a.sent();
return [3, 3];
case 5: return [4, imgVec(todo[i][1])];
case 6:
v = _a.sent();
if (v)
(idx[todo[i][0]] = idx[todo[i][0]] || []).push({ v: v, kind: 'catalog' });
_a.label = 7;
case 7:
i++;
return [3, 2];
case 8: return [2, todo.length];
}
});
});
}
function search(q, products, k) {
var idx = IDX || {}, out = [], qs = Array.isArray(q) ? q : (q ? [q] : []);
if (!qs.length)
return out;
(products || []).forEach(function (p) {
var es = idx[String(p.id)];
if (!es || !es.length)
return;
var best = -1, how = '';
for (var i = 0; i < es.length; i++)
for (var j = 0; j < qs.length; j++) {
var s = sim(qs[j], es[i].v) + (es[i].kind !== 'catalog' ? 0.05 : 0);
if (s > best) {
best = s;
how = es[i].kind;
}
}
out.push({ item: p, vis: best, how: how });
});
out.sort(function (a, b) { return b.vis - a.vis; });
return out.slice(0, k || 8);
}
var zxP = null;
function loadZX() {
if (global.ZXing)
return Promise.resolve(global.ZXing);
if (!zxP)
zxP = new Promise(function (ok, bad) { var s = doc.createElement('script'); s.src = 'lib/zxing.min.js'; s.onload = function () { global.ZXing ? ok(global.ZXing) : bad(new Error('zx')); }; s.onerror = bad; doc.head.appendChild(s); });
zxP.catch(function () { zxP = null; });
return zxP;
}
function barcode(canvas) {
return __awaiter(this, void 0, void 0, function () {
var bd, rs, _2, ZX, hints, F, lum, bmp, res, _3;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 3, , 4]);
if (!('BarcodeDetector' in global)) return [3, 2];
bd = new global.BarcodeDetector();
return [4, bd.detect(canvas)];
case 1:
rs = _a.sent();
if (rs && rs.length)
return [2, String(rs[0].rawValue || '').trim()];
_a.label = 2;
case 2: return [3, 4];
case 3:
_2 = _a.sent();
return [3, 4];
case 4:
_a.trys.push([4, 6, , 7]);
return [4, loadZX()];
case 5:
ZX = _a.sent(), hints = new Map(), F = ZX.BarcodeFormat;
hints.set(ZX.DecodeHintType.TRY_HARDER, true);
lum = new ZX.HTMLCanvasElementLuminanceSource(canvas), bmp = new ZX.BinaryBitmap(new ZX.HybridBinarizer(lum));
res = new ZX.MultiFormatReader();
res.setHints(hints);
return [2, String(res.decode(bmp).getText() || '').trim()];
case 6:
_3 = _a.sent();
return [2, ''];
case 7: return [2];
}
});
});
}
var ocrP = null;
var SIMD = (function () { try {
return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));
}
catch (_) {
return false;
} })();
function getOCR() {
if (ocrP)
return ocrP;
ocrP = newOCR();
ocrP.catch(function () { ocrP = null; });
return ocrP;
}
var ocr2P = null;
function getOCR2() {
var n = global.navigator || {};
if ((n.hardwareConcurrency || 1) < 4 || (n.deviceMemory || 8) < 4)
return Promise.resolve(null);
if (!ocr2P)
ocr2P = getOCR().then(newOCR).catch(function () { return null; });
return ocr2P;
}
function newOCR() {
return (function () {
return __awaiter(this, void 0, void 0, function () {
var base, w;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!!global.Tesseract) return [3, 2];
return [4, new Promise(function (ok, bad) { var s = doc.createElement('script'); s.src = 'lib/ocr/tesseract.min.js?v=20261016'; s.onload = ok; s.onerror = bad; doc.head.appendChild(s); })];
case 1:
_a.sent();
_a.label = 2;
case 2:
base = new URL('lib/ocr/', doc.baseURI).href;
return [4, global.Tesseract.createWorker('eng', 1, { workerPath: base + 'worker.min.js', corePath: base + (SIMD ? 'tesseract-core-simd-lstm.wasm.js' : 'tesseract-core-lstm.wasm.js'), langPath: base, gzip: true, cacheMethod: 'none' })];
case 3:
w = _a.sent();
return [4, w.setParameters({ tessedit_pageseg_mode: '11', user_defined_dpi: '300' })];
case 4:
_a.sent();
return [2, w];
}
});
});
})();
}
function variant(src, deg) {
var w = src.width, h = src.height, k = Math.min(1.6, 1800 / Math.max(w, h)), c = doc.createElement('canvas'), q = Math.abs(deg) === 90;
c.width = Math.round((q ? h : w) * k);
c.height = Math.round((q ? w : h) * k);
var g = c.getContext('2d', { willReadFrequently: true });
g.fillStyle = '#fff';
g.fillRect(0, 0, c.width, c.height);
g.filter = 'grayscale(1) contrast(1.6)';
g.translate(c.width / 2, c.height / 2);
g.rotate(deg * Math.PI / 180);
var dw = Math.round(w * k), dh = Math.round(h * k);
g.drawImage(src, -dw / 2, -dh / 2, dw, dh);
return c;
}
function cleanWords(text) {
return String(text || '').split(/\s+/).map(function (t) { return t.replace(/[^A-Za-z0-9\-+./]/g, ''); })
.filter(function (t) { return t.length >= 2 && /[A-Za-z0-9]/.test(t) && !/^[\-+./]+$/.test(t); });
}
function ocrPasses(canvas, onWords) {
return __awaiter(this, void 0, void 0, function () {
function words() { return [].concat.apply([], got.filter(Boolean)).slice(0, 90); }
function run(eng) {
return __awaiter(this, void 0, void 0, function () {
var i, r, _4;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!(eng && !stop && next < passes.length)) return [3, 5];
i = next++, r = null;
busy++;
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, eng.recognize(variant(canvas, passes[i]))];
case 2:
r = _a.sent();
return [3, 4];
case 3:
_4 = _a.sent();
return [3, 4];
case 4:
busy--;
if (stop)
return [2];
if (!r)
return [3, 0];
got[i] = cleanWords(r && r.data && r.data.text);
if (onWords) {
try {
if (onWords(words()) === true)
stop = true;
}
catch (_) { }
}
return [3, 0];
case 5: return [2];
}
});
});
}
var w, passes, got, next, busy, stop, one, two, all;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, getOCR()];
case 1:
w = _a.sent(), passes = [0, -6, 6, 90, -90], got = [], next = 0, busy = 0, stop = false;
one = run(w), two = getOCR2().then(run);
return [4, new Promise(function (ok) {
var fin = function () { if (stop || (next >= passes.length && !busy))
ok(); };
one.then(fin, fin);
two.then(fin, fin);
})];
case 2:
_a.sent();
all = words();
return [2, all];
}
});
});
}
function ocr(canvas) {
return __awaiter(this, void 0, void 0, function () { return __generator(this, function (_a) {
return [2, ocrPasses(canvas, null)];
}); });
}
function isCode(s) { var f = String(s).replace(/[^A-Za-z0-9]/g, ''); return f.length >= 4 && /\d/.test(f) && /[A-Za-z]/.test(f); }
function phrases(words) {
var out = [];
for (var i = 0; i < words.length; i++)
for (var n = 1; n <= 3 && i + n <= words.length; n++) {
var ph = words.slice(i, i + n).join(' ');
if (isCode(ph) && (n === 1 || !isCode(words.slice(i, i + n - 1).join(' ')) || n === 2))
out.push({ q: ph, code: true, n: n });
else if (n === 1 && /^[A-Za-z]{4,}$/.test(ph))
out.push({ q: ph, code: false, n: 1 });
}
return out;
}
var PH_CNT = {};
function altEntries(p) {
return String(p && p.alt_names || '').split(/[،,;\n]+/).map(function (e) { return ' ' + e.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' '; })
.filter(function (e) { var t = e.trim(); return t.length >= 9 && t.split(' ').length >= 2 && !/^none ?\d*$/.test(t); });
}
function setCatalog(list) {
PH_CNT = {};
(list || []).forEach(function (p) { var seen = {}; altEntries(p).forEach(function (e) { if (!seen[e]) {
seen[e] = 1;
PH_CNT[e] = (PH_CNT[e] || 0) + 1;
} }); });
}
function tokNear(a, b) {
if (a === b)
return true;
if (!a || !b)
return false;
if (a.length >= 5 && b.length >= 5 && (a.indexOf(b) === 0 || b.indexOf(a) === 0))
return true;
if (a.length < 6 || Math.abs(a.length - b.length) > 1)
return false;
var i = 0, j = 0, d = 0;
while (i < a.length && j < b.length) {
if (a[i] === b[j]) {
i++;
j++;
continue;
}
if (++d > 1)
return false;
if (a.length > b.length)
i++;
else if (b.length > a.length)
j++;
else {
i++;
j++;
}
}
return d + (a.length - i) + (b.length - j) <= 1;
}
function phraseScore(words, p) {
var toks = words.join(' ').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' '), txt = ' ' + toks.join(' ') + ' ', best = 0;
altEntries(p).forEach(function (e) {
var et = e.trim().split(' '), nw = et.length, k = PH_CNT[e] || 1, kf = (k <= 2 ? 1 : k <= 4 ? 0.75 : 0.45), s = 0;
if (txt.indexOf(e) >= 0)
s = Math.min(0.75, 0.55 + 0.05 * nw) * kf;
else {
for (var i = 0; i < toks.length; i++) {
var m = 0;
while (m < nw && i + m < toks.length && tokNear(toks[i + m], et[m]))
m++;
if (m >= 2 && m >= Math.ceil(nw * 0.6) && /[a-z]{3}/.test(et.slice(0, m).join('')))
s = Math.max(s, Math.min(0.6, 0.45 + 0.05 * m) * kf);
}
}
if (s > best)
best = s;
});
return best;
}
function textScore(words, p) {
if (!words || !words.length)
return 0;
var ps = phraseScore(words, p);
return ps ? Math.max(ps, textScore0(words, p)) : textScore0(words, p);
}
function textScore0(words, p) {
var SG = global.GMTSuggest;
if (SG && SG.hitsProduct) {
var key = words.join('\u0001'), ph = _PH[key] || (_PH[key] = phrases(words)), code = 0, plain = 0;
for (var i = 0; i < ph.length; i++) {
var x = ph[i];
if (x.code) {
var strong = false;
try {
strong = !!(SG.codeNear && SG.codeNear(x.q, p));
}
catch (_) { }
if (strong)
code = Math.max(code, Math.min(1, 0.6 + 0.05 * x.q.replace(/[^A-Za-z0-9]/g, '').length));
}
else if (x.q.length >= 5 && wordIn(x.q, p))
plain += 0.06;
}
return Math.min(1, code + Math.min(0.3, plain));
}
var hay = [p.name, p.alt_names, p.brand, p.model, p.barcode].filter(Boolean).join(' ').toLowerCase().replace(/[^a-z0-9]/g, ''), sc = 0;
words.forEach(function (w) { var lw = w.toLowerCase().replace(/[^a-z0-9]/g, ''); if (isCode(lw) && hay.indexOf(lw) >= 0)
sc += 0.5; });
return Math.min(1, sc);
}
var _PH = {};
function textType(words, list, keyOf) {
var seen = {}, w = {}, tot = 0;
(words || []).forEach(function (x) {
var t = String(x).toLowerCase().replace(/[^a-z]/g, '');
if (t.length < 4 || seen[t])
return;
seen[t] = 1;
var hits = (list || []).filter(function (p) { return wordIn(t, p); });
if (!hits.length || hits.length > 120)
return;
var g = {};
hits.forEach(function (p) { var k = keyOf(p); if (k)
g[k] = (g[k] || 0) + 1; });
for (var k in g) {
var v = g[k] / hits.length;
w[k] = (w[k] || 0) + v;
tot += v;
}
});
var best = '', bw = 0;
for (var k in w)
if (w[k] > bw) {
bw = w[k];
best = k;
}
return best && tot >= 1 ? { cat: best, share: bw / tot, votes: bw } : null;
}
function wordIn(w, p) { var hay = ' ' + String([p.name, p.alt_names].filter(Boolean).join(' ')).toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ') + ' '; return hay.indexOf(' ' + String(w).toLowerCase() + ' ') >= 0; }
function thumbOfCanvas(c) {
try {
if (!c || !c.width)
return null;
var s = 112 / Math.max(c.width, c.height), t = doc.createElement('canvas');
t.width = Math.round(c.width * s);
t.height = Math.round(c.height * s);
t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
var u = t.toDataURL('image/jpeg', 0.6);
return u.length <= 16000 ? u : null;
}
catch (_) {
return null;
}
}
function addAltNames(pid, names, k) {
return __awaiter(this, void 0, void 0, function () {
var g, cur, have, low, add, _5;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
k = k || sbKey();
if (!k || !pid || !names || !names.length)
return [2];
_a.label = 1;
case 1:
_a.trys.push([1, 6, , 7]);
return [4, fetch(sbBase() + '/rest/v1/products?id=eq.' + encodeURIComponent(pid) + '&select=alt_names', { headers: { apikey: k, Authorization: 'Bearer ' + k } })];
case 2:
g = _a.sent();
if (!g.ok)
return [2];
return [4, g.json()];
case 3:
cur = ((_a.sent())[0] || {}).alt_names;
have = String(cur || '').split(/[،,]\s*/).map(function (x) { return x.trim(); }).filter(Boolean), low = have.map(function (x) { return x.toLowerCase(); }), add = names.filter(function (n) { return low.indexOf(n.trim().toLowerCase()) < 0; });
if (!add.length) return [3, 5];
return [4, fetch(sbBase() + '/rest/v1/products?id=eq.' + encodeURIComponent(pid), { method: 'PATCH', headers: { apikey: k, Authorization: 'Bearer ' + k, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ alt_names: have.concat(add).join('، ') }) })];
case 4:
_a.sent();
_a.label = 5;
case 5: return [3, 7];
case 6:
_5 = _a.sent();
return [3, 7];
case 7: return [2];
}
});
});
}
function addSample(p, v, opts) {
return __awaiter(this, void 0, void 0, function () {
var packed, admin, pid, L, k, r, _6;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
opts = opts || {};
packed = v ? pack(v) : '', admin = !!opts.admin, pid = String(p.id);
if (v)
try {
L = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]') || [];
L.unshift({ pid: pid, vec: packed, at: Date.now() });
localStorage.setItem(LOCAL_KEY, JSON.stringify(L.slice(0, 300)));
}
catch (_) { }
if (v && IDX)
(IDX[pid] = IDX[pid] || []).push({ v: v, kind: 'mine' });
k = sbKey();
if (!k)
return [2, false];
_a.label = 1;
case 1:
_a.trys.push([1, 5, , 6]);
return [4, fetch(sbBase() + '/rest/v1/gmt_lens_samples', {
method: 'POST', headers: { apikey: k, Authorization: 'Bearer ' + k, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
body: JSON.stringify({ product_id: pid, product_name: String(p.name || '').slice(0, 200), vec: packed, approved: admin, approved_by: admin ? (opts.by || 'admin') : null, approved_at: admin ? new Date().toISOString() : null,
by_name: opts.by || null, source: opts.source || null, ocr: (opts.words || []).join(' ').slice(0, 400) || null, photo_url: opts.photo || null, thumb: thumbOfCanvas(opts.canvas),
names: (opts.names || []).filter(Boolean).join('، ').slice(0, 400) || null, from_ai: !!opts.fromAI })
})];
case 2:
r = _a.sent();
if (!(r.ok && admin && opts.names && opts.names.length)) return [3, 4];
return [4, addAltNames(pid, opts.names.filter(Boolean).map(function (x) { return String(x).trim(); }).filter(function (x) { return x.length > 1; }), k)];
case 3:
_a.sent();
_a.label = 4;
case 4: return [2, r.ok];
case 5:
_6 = _a.sent();
return [2, false];
case 6: return [2];
}
});
});
}
function logSearch(row) {
return __awaiter(this, void 0, void 0, function () {
var k, r, j, _7;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
k = sbKey();
if (!k)
return [2, null];
_a.label = 1;
case 1:
_a.trys.push([1, 4, , 5]);
if (row.canvas) {
row.thumb = thumbOfCanvas(row.canvas);
delete row.canvas;
}
row.backend = BACKEND || null;
return [4, fetch(sbBase() + '/rest/v1/gmt_lens_log', { method: 'POST', headers: { apikey: k, Authorization: 'Bearer ' + k, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify(row) })];
case 2:
r = _a.sent();
if (!r.ok)
return [2, null];
return [4, r.json()];
case 3:
j = _a.sent();
return [2, j && j[0] && j[0].id || null];
case 4:
_7 = _a.sent();
return [2, null];
case 5: return [2];
}
});
});
}
function logPatch(id, row) {
return __awaiter(this, void 0, void 0, function () {
var k, r, _8;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
k = sbKey();
if (!k || !id)
return [2, false];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, fetch(sbBase() + '/rest/v1/gmt_lens_log?id=eq.' + encodeURIComponent(id), { method: 'PATCH', headers: { apikey: k, Authorization: 'Bearer ' + k, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(row) })];
case 2:
r = _a.sent();
return [2, r.ok];
case 3:
_8 = _a.sent();
return [2, false];
case 4: return [2];
}
});
});
}
function pending() {
return __awaiter(this, void 0, void 0, function () {
var k, r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
k = sbKey();
if (!k)
return [2, []];
return [4, fetch(sbBase() + '/rest/v1/gmt_lens_samples?select=id,product_id,product_name,by_name,source,ocr,thumb,names,from_ai,created_at&approved=eq.false&approved_by=is.null&order=id.desc&limit=60', { headers: { apikey: k, Authorization: 'Bearer ' + k } })];
case 1:
r = _a.sent();
return [2, r.ok ? r.json() : []];
}
});
});
}
function review(id, ok, by) {
return __awaiter(this, void 0, void 0, function () {
var k, body, r, row, names, _9;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
k = sbKey();
if (!k)
return [2, false];
body = ok ? { approved: true, approved_by: by || 'admin', approved_at: new Date().toISOString() } : { approved: false, approved_by: 'رُفض: ' + (by || 'admin'), approved_at: new Date().toISOString(), vec: '0:rejected' };
return [4, fetch(sbBase() + '/rest/v1/gmt_lens_samples?id=eq.' + encodeURIComponent(id), { method: 'PATCH', headers: { apikey: k, Authorization: 'Bearer ' + k, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify(body) })];
case 1:
r = _a.sent();
IDXP = null;
IDX = null;
if (!(r.ok && ok)) return [3, 7];
_a.label = 2;
case 2:
_a.trys.push([2, 6, , 7]);
return [4, r.json()];
case 3:
row = (_a.sent())[0] || {}, names = String(row.names || '').split(/،\s*/).filter(function (x) { return x.trim().length > 1; });
if (!(names.length && row.product_id)) return [3, 5];
return [4, addAltNames(row.product_id, names, k)];
case 4:
_a.sent();
_a.label = 5;
case 5: return [3, 7];
case 6:
_9 = _a.sent();
return [3, 7];
case 7: return [2, r.ok];
}
});
});
}
global.GMTLensLocal = { _wkCrash: function () { wkOff(new Error('test')); }, _planFill: planFill, embed: embed, embedMulti: embedMulti, embedRaw: embedRaw, toCanvas: toCanvas, loadModel: loadModel, sim: sim, search: search, pack: pack, unpack: unpack,
backend: function () { return BACKEND; }, warmOCR: function () { return getOCR().then(function () { getOCR2(); return true; }, function () { return false; }); }, loadIndex: loadIndex, fillMissing: fillMissing, barcode: barcode, ocr: ocr, ocrPasses: ocrPasses, textScore: textScore, setCatalog: setCatalog, textType: textType, addSample: addSample, logSearch: logSearch, logPatch: logPatch, pending: pending, review: review, imgVec: imgVec, hold: hold, VER: VER, D: D };
})(window);
