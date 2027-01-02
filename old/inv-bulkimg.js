(function () {
'use strict';
var doc = document, ROWS = [];
var seq = 0, busy = false, saving = false;
var POS = [['fl', '⭐ أوّل صورة بالجرد وآخر صورة بالمتجر'], ['last', '➡️ آخر صورة بالتنين'], ['inv', '📦 أوّل صورة بالجرد بس']];
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]); }); };
var byId = function (id) { return allProducts.find(function (p) { return String(p.id) === String(id); }); };
var http = function (u) { return /^https?:\/\//i.test(String(u || '')); };
var errTxt = function (e) { return window.GMTApiErr ? GMTApiErr.say(e) : ((e && e.message) || String(e)); };
var imgsOf = function (p) { var a = []; [p && p.image_url].concat(Array.isArray(p && p.images) ? p.images : []).forEach(function (u) { if (http(u) && a.indexOf(u) === -1)
a.push(u); }); return a; };
var hasImg = function (p) { return !!(p.image_url || (Array.isArray(p.images) && p.images.filter(Boolean).length)); };
function load(blob) {
return new Promise(function (res, rej) { var u = URL.createObjectURL(blob), im = new Image(); im.onload = function () { URL.revokeObjectURL(u); res(im); }; im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('الملفّ مو صورة سليمة')); }; im.src = u; });
}
function autoBox(im) {
var W = im.naturalWidth, H = im.naturalHeight, k = Math.min(1, 240 / Math.max(W, H)), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
if (w < 24 || h < 24)
return null;
var c = doc.createElement('canvas');
c.width = w;
c.height = h;
var x = c.getContext('2d', { willReadFrequently: true });
x.fillStyle = '#fff';
x.fillRect(0, 0, w, h);
x.drawImage(im, 0, 0, w, h);
var d = x.getImageData(0, 0, w, h).data, n = 5, cs = [[0, 0], [w - n, 0], [0, h - n], [w - n, h - n]].map(function (_a) {
var _b = __read(_a, 2), a = _b[0], b = _b[1];
var s = [0, 0, 0];
for (var i = 0; i < n; i++)
for (var j = 0; j < n; j++) {
var o = ((b + j) * w + a + i) * 4;
s[0] += d[o];
s[1] += d[o + 1];
s[2] += d[o + 2];
}
return s.map(function (v) { return v / (n * n); });
});
var dist = function (a, b) { return Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2])); };
if (cs.some(function (a) { return cs.some(function (b) { return dist(a, b) > 22; }); }))
return null;
var bg = [0, 1, 2].map(function (i) { return cs.reduce(function (s, a) { return s + a[i]; }, 0) / 4; }), col = new Array(w).fill(0), row = new Array(h).fill(0);
for (var j = 0; j < h; j++)
for (var i = 0; i < w; i++) {
var o = (j * w + i) * 4;
if (dist([d[o], d[o + 1], d[o + 2]], bg) > 26) {
col[i]++;
row[j]++;
}
}
var f = function (a, m) { var s = 0, e = a.length - 1; while (s < e && a[s] < m)
s++; while (e > s && a[e] < m)
e--; return [s, e + 1]; };
var _a = __read(f(col, 2), 2), x0 = _a[0], x1 = _a[1], _b = __read(f(row, 2), 2), y0 = _b[0], y1 = _b[1], pw = Math.max(2, (x1 - x0) * .05), ph = Math.max(2, (y1 - y0) * .05);
var X0 = Math.max(0, x0 - pw), Y0 = Math.max(0, y0 - ph), X1 = Math.min(w, x1 + pw), Y1 = Math.min(h, y1 + ph), ar = (X1 - X0) * (Y1 - Y0) / (w * h);
if (ar > .9 || ar < .02)
return null;
return { x: X0 / w, y: Y0 / h, w: (X1 - X0) / w, h: (Y1 - Y0) / h };
}
function render(im, box, square, max) {
var W = im.naturalWidth, H = im.naturalHeight, b = box || { x: 0, y: 0, w: 1, h: 1 };
var sw = Math.max(1, Math.round(b.w * W)), sh = Math.max(1, Math.round(b.h * H)), k = Math.min(1, (max || 2000) / Math.max(sw, sh)), dw = Math.max(1, Math.round(sw * k)), dh = Math.max(1, Math.round(sh * k)), S = Math.max(dw, dh);
var c = doc.createElement('canvas');
c.width = square ? S : dw;
c.height = square ? S : dh;
var x = c.getContext('2d');
x.fillStyle = '#fff';
x.fillRect(0, 0, c.width, c.height);
x.imageSmoothingQuality = 'high';
x.drawImage(im, b.x * W, b.y * H, sw, sh, square ? (S - dw) / 2 : 0, square ? (S - dh) / 2 : 0, dw, dh);
return c;
}
var toBlob = function (c) { return new Promise(function (res, rej) { return c.toBlob(function (b) { return b ? res(b) : rej(new Error('تعذّر تجهيز الصورة')); }, 'image/jpeg', .9); }); };
function setBlob(r, blob) {
return __awaiter(this, void 0, void 0, function () {
var _a, e_1;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
r.blob = blob;
r.im = null;
r.err = '';
r.cands = r.cands || [];
_b.label = 1;
case 1:
_b.trys.push([1, 3, , 4]);
_a = r;
return [4, load(blob)];
case 2:
_a.im = _b.sent();
r.auto = autoBox(r.im);
r.box = r.auto;
r.square = false;
return [3, 4];
case 3:
e_1 = _b.sent();
r.err = errTxt(e_1);
return [3, 4];
case 4:
r.st = r.err ? 'err' : 'ready';
preview(r);
return [2];
}
});
});
}
function preview(r) { try {
r.prev = r.im ? render(r.im, r.box, r.square, 220).toDataURL('image/jpeg', .8) : '';
}
catch (_) {
r.prev = '';
} }
function cleanText(t) {
try {
t = decodeURIComponent(String(t || ''));
}
catch (_) {
t = String(t || '');
}
t = t.replace(/\.(jpe?g|png|webp|gif|heic|avif)$/i, '').replace(/[_+]+/g, ' ').replace(/-(?=[^\d]|\d{4,})/g, ' ');
if (/^(img|dsc|image|photo|whatsapp|screenshot|pxl|received|صورة|download|unnamed)[\s\d\-().]*/i.test(t.trim()))
t = t.trim().replace(/^(img|dsc|image|photo|whatsapp( image)?|screenshot|pxl|received|صورة|download|unnamed)[\s\d\-().at]*/i, '');
return t.replace(/\s+/g, ' ').trim();
}
function match(text) {
var q = cleanText(text);
if (q.replace(/[^A-Za-z؀-ۿ0-9]/g, '').length < 3 || !window.GMTSuggest)
return { sug: [], sure: null };
var bc = (q.match(/\d{8,14}/g) || []).map(function (d) { return allProducts.find(function (p) { return String(p.barcode || '') === d || String(p.maker_barcode || '') === d; }); }).filter(Boolean)[0];
if (bc)
return { sug: [bc], sure: bc };
var s = GMTSuggest.suggest(q, allProducts, 4, .35), more = GMTSuggest.search ? GMTSuggest.search(q, allProducts, 4) : [];
var sug = s.map(function (x) { return x.product; }).concat(more).filter(function (p, i, a) { return p && a.findIndex(function (z) { return z.id === p.id; }) === i; }).slice(0, 4);
var t = s[0], ok = t && !t.tie && (t.score >= .88 || (t.score >= .75 && (!s[1] || t.score - s[1].score >= .1)));
return { sug: sug, sure: ok ? t.product : null };
}
function add(o) { var r = Object.assign({ id: ++seq, st: 'wait', cands: [], sug: [], pos: 'fl', msg: '' }, o); if (r.text && !r.pid) {
var m = match(r.text);
r.sug = m.sug;
if (m.sure) {
r.pid = String(m.sure.id);
r.guess = true;
}
} ROWS.push(r); return r; }
function parseLinks(txt) {
var out = [];
var head = '', used = true;
String(txt || '').replace(/(https?:\/\/)/gi, ' $1').split(/\r?\n/).forEach(function (line) {
var us = line.match(/https?:\/\/[^\s<>"'،]+/gi) || [], rest = line.replace(/https?:\/\/[^\s<>"'،]+/gi, ' ').replace(/^[\s\-–—•*:|،]+|[\s\-–—:|،]+$/g, '').replace(/\s+/g, ' ').trim();
if (!us.length) {
if (rest) {
if (!used)
out.push({ text: head });
head = rest;
used = false;
}
return;
}
if (rest && !used)
out.push({ text: head });
us.forEach(function (u) { return out.push({ url: u.replace(/[).,;]+$/, ''), text: rest || head }); });
used = true;
if (rest)
head = '';
});
if (!used)
out.push({ text: head });
return out;
}
function slug(u) { try {
var x = new URL(u), s = x.pathname.split('/').filter(Boolean).pop() || '';
return /[a-z؀-ۿ]{3,}/i.test(s) && !/^[a-f0-9_-]{16,}/i.test(s) ? s : '';
}
catch (_) {
return '';
} }
function addLinks(txt) {
var L = parseLinks(txt);
var n = 0;
L.forEach(function (l) {
var u = l.url || '';
if (u && window.GMTUtil && GMTUtil.imgUrl)
u = GMTUtil.imgUrl(u) || u;
if (u && ROWS.some(function (r) { return r.src === u && r.st !== 'saved'; }))
return;
var r = add({ kind: u ? 'link' : 'name', src: u, name: l.text || '', text: l.text || (u ? slug(u) : ''), st: u ? 'wait' : 'pick' });
n++;
if (!u)
r.msg = '🔎 دوّر على صورة إله من النت، أو الصق رابطها تحت';
});
paint();
pump();
return n;
}
function fetchRow(r) {
return __awaiter(this, void 0, void 0, function () {
var blob, _a, _1, pr, list_1, m, e_2;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
r.st = 'load';
one(r);
blob = null;
_b.label = 1;
case 1:
_b.trys.push([1, 6, , 7]);
if (!(window.GMTEnrichQueue && GMTEnrichQueue._imgBlob)) return [3, 3];
return [4, GMTEnrichQueue._imgBlob(r.src)];
case 2:
_a = _b.sent();
return [3, 5];
case 3: return [4, fetch(r.src).then(function (x) { return x.ok ? x.blob() : null; })];
case 4:
_a = _b.sent();
_b.label = 5;
case 5:
blob = _a;
return [3, 7];
case 6:
_1 = _b.sent();
return [3, 7];
case 7:
if (!(blob && blob.size)) return [3, 9];
return [4, setBlob(r, blob)];
case 8:
_b.sent();
if (!r.err) {
r.from = r.src;
return [2, one(r)];
}
_b.label = 9;
case 9:
if (/\.(jpe?g|png|webp|gif|avif)(\?|$)/i.test(r.src) || !(window.GMTBrain && GMTBrain.importProduct)) {
r.st = 'err';
r.err = 'ما قدرت نزّل هالصورة — الموقع مانع التنزيل. احفظها عندك وارفعها من «📁 ملفّات»';
return [2, one(r)];
}
r.msg = '📄 صفحة منتج — عم طلّع صورها…';
one(r);
_b.label = 10;
case 10:
_b.trys.push([10, 12, , 13]);
return [4, GMTBrain.importProduct({ url: r.src, hint: r.name || '', complete: false })];
case 11:
pr = _b.sent(), list_1 = (pr.images || []).concat(pr.image ? [pr.image] : []).filter(http);
r.cands = list_1.filter(function (u, i) { return list_1.indexOf(u) === i; }).slice(0, 12).map(function (u) { return ({ url: u, thumb: u }); });
if (!r.pid) {
m = match([pr.brand, pr.model, pr.name_en || pr.name].filter(Boolean).join(' '));
r.sug = m.sug;
if (m.sure) {
r.pid = String(m.sure.id);
r.guess = true;
}
}
r.st = 'pick';
r.msg = r.cands.length ? '📄 اختر الصورة المناسبة من صور الصفحة (' + r.cands.length + ')' : 'الصفحة ما عطت صور — افتح الصورة وانسخ عنوانها';
return [3, 13];
case 12:
e_2 = _b.sent();
r.st = 'err';
r.err = 'الرابط مو صورة، وما قدرت طلّع صور الصفحة: ' + errTxt(e_2);
return [3, 13];
case 13:
one(r);
return [2];
}
});
});
}
function pump() {
return __awaiter(this, void 0, void 0, function () {
var r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (busy)
return [2];
busy = true;
_a.label = 1;
case 1:
_a.trys.push([1, , 8, 9]);
_a.label = 2;
case 2:
r = ROWS.find(function (x) { return x.st === 'wait'; });
if (!r)
return [3, 7];
if (!r.file) return [3, 4];
r.st = 'load';
one(r);
return [4, setBlob(r, r.file)];
case 3:
_a.sent();
one(r);
return [3, 6];
case 4: return [4, fetchRow(r)];
case 5:
_a.sent();
_a.label = 6;
case 6: return [3, 2];
case 7: return [3, 9];
case 8:
busy = false;
count();
return [7];
case 9: return [2];
}
});
});
}
function webPics(r) {
return __awaiter(this, void 0, void 0, function () {
var p, q, j, e_3;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
p = r.pid && byId(r.pid), q = [p && p.brand && String(p.name || '').toLowerCase().indexOf(String(p.brand).toLowerCase()) < 0 ? p.brand : '', p ? p.name : r.name].filter(Boolean).join(' ').trim();
if (!q)
return [2, note(r, 'اختر المنتج أوّلاً', 1)];
if (!(window.GMTEnrichQueue && GMTEnrichQueue._search))
return [2, note(r, 'بحث الصور مو محمّل بهالصفحة', 1)];
note(r, '⏳ عم دوّر على صور «' + q + '»…');
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, GMTEnrichQueue._search('images', q.slice(0, 120), 24)];
case 2:
j = _a.sent();
r.cands = ((j && j.images) || []).filter(function (x) { return x && http(x.url); }).slice(0, 12).map(function (x) { return ({ url: x.url, thumb: http(x.thumb) ? x.thumb : x.url, title: x.title || '' }); });
if (!r.blob)
r.st = 'pick';
note(r, r.cands.length ? '👆 اكبس على الصورة المناسبة' : 'ما طلع صور — جرّب «صور غوغل ↗» وانسخ عنوان الصورة', !r.cands.length);
return [3, 4];
case 3:
e_3 = _a.sent();
note(r, e_3 && e_3.code === 'no_keys' ? 'بحث الصور بدّه مفتاح Tavily المجاني (صفحة «تفعيل عقل النظام») — لحدّها استعمل «صور غوغل ↗»' : 'تعذّر البحث: ' + errTxt(e_3), 1);
return [3, 4];
case 4: return [2];
}
});
});
}
function whoIs(r) {
return __awaiter(this, void 0, void 0, function () {
var pr, t, m, m2, e_4;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!r.blob || !(window.GMTBrain && GMTBrain.importProduct))
return [2, note(r, 'عقل النظام مو مفعّل', 1)];
note(r, '⏳ عم يتعرّف على المنتج من صورته…');
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, GMTBrain.importProduct({ url: '', hint: r.name || '', file: r.blob, complete: false })];
case 2:
pr = _a.sent(), t = [pr.brand, pr.model, pr.name_en || pr.name].filter(Boolean).join(' '), m = match(t), m2 = pr.model ? match(pr.model) : m;
r.sug = m2.sug.concat(m.sug).filter(function (p, i, a) { return a.findIndex(function (z) { return z.id === p.id; }) === i; }).slice(0, 5);
note(r, '🧠 يمكن يكون «' + t + '» — ' + (r.sug.length ? 'اختر منتجك من تحت' : 'ما لقيت متله عندك'), !r.sug.length);
return [3, 4];
case 3:
e_4 = _a.sent();
note(r, 'ما عرفه: ' + errTxt(e_4), 1);
return [3, 4];
case 4: return [2];
}
});
});
}
function note(r, t, bad) { r.msg = t; r.bad = !!bad; one(r); }
function fresh(p) {
return __awaiter(this, void 0, void 0, function () {
var data;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, sbFetch('GET', "/rest/v1/products?id=eq.".concat(encodeURIComponent(p.id), "&select=id,image_url,images,image_meta"))];
case 1:
data = (_a.sent()).data;
return [2, (Array.isArray(data) && data[0]) || p];
}
});
});
}
function patchInv(p, patch) {
return __awaiter(this, void 0, void 0, function () {
var _a, data, error;
return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, sbFetch('PATCH', "/rest/v1/products?id=eq.".concat(encodeURIComponent(p.id), "&select=id"), patch, { Prefer: 'return=representation' })];
case 1:
_a = _b.sent(), data = _a.data, error = _a.error;
if (error)
throw new Error(error);
if (!Array.isArray(data) || !data.length)
throw new Error('ما انحفظ (ما في صلاحية أو المنتج انحذف)');
Object.assign(p, patch);
return [2];
}
});
});
}
function audit(p, action, reason, a, b) { try {
if (window.GMTAudit && GMTAudit.log)
GMTAudit.log({ action: action, entity: 'products', entityId: p.id, entityName: p.name || '', reason: reason, oldValue: a || null, newValue: b || null });
}
catch (_) { } }
function saveRow(r) {
return __awaiter(this, void 0, void 0, function () {
var p, raw, file, ext, _a, up, url, cur, list, first, M, patch, undo, st, s, e_5;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
p = byId(r.pid);
if (!p)
throw new Error('المنتج مو موجود');
r.st = 'save';
one(r);
raw = !r.box && !r.square;
if (!raw) return [3, 1];
_a = r.blob;
return [3, 3];
case 1: return [4, toBlob(render(r.im, r.box, r.square))];
case 2:
_a = _b.sent();
_b.label = 3;
case 3:
file = _a, ext = /png/.test(file.type) ? 'png' : /webp/.test(file.type) ? 'webp' : 'jpg';
return [4, sbUploadImg('products/' + imgName(p.id, ext), new File([file], 'img.' + ext, { type: file.type || 'image/jpeg' }))];
case 4:
up = _b.sent();
if (!up || up.error || !up.url)
throw new Error((up && up.error) || 'فشل الرفع');
url = up.url;
return [4, fresh(p)];
case 5:
cur = _b.sent(), list = imgsOf(cur), first = r.pos !== 'last' || !cur.image_url;
M = cur.image_meta;
if (typeof M === 'string') {
try {
M = JSON.parse(M);
}
catch (_) {
M = null;
}
}
M = Object.assign({}, M && typeof M === 'object' && !Array.isArray(M) ? M : {});
M[url] = r.from ? { k: 'ref', src: 'net', at: new Date().toISOString() } : { src: 'own', at: new Date().toISOString() };
patch = { images: first ? [url].concat(list) : list.concat([url]) };
if (first)
patch.image_url = url;
if ('image_meta' in cur)
patch.image_meta = M;
undo = { image_url: cur.image_url || null, images: Array.isArray(cur.images) ? cur.images : null };
if ('image_meta' in cur)
undo.image_meta = cur.image_meta || null;
return [4, patchInv(p, patch)];
case 6:
_b.sent();
r.url = url;
r.undo = undo;
r.stored = false;
audit(p, 'photo_add', 'توزيع الصور: ' + (first ? 'أوّل صورة بالجرد' : 'آخر صورة'), undo.image_url, url);
st = '';
if (!(r.pos !== 'inv' && window.GMTSpecs && GMTSpecs.addImageToStore)) return [3, 10];
_b.label = 7;
case 7:
_b.trys.push([7, 9, , 10]);
return [4, GMTSpecs.addImageToStore(p, url)];
case 8:
s = _b.sent();
if (s && s.added) {
r.stored = true;
st = ' · 🛒 آخر صورة بالمتجر';
}
else
st = s ? ' · 🛒 المتجر عنده صورته' : ' · 🛒 مو مربوط بالمتجر — بالجرد بس';
return [3, 10];
case 9:
e_5 = _b.sent();
st = ' · ⚠️ المتجر ما تحدّث: ' + errTxt(e_5);
return [3, 10];
case 10:
r.st = 'saved';
r.bad = false;
r.msg = '✅ ' + (first ? 'أوّل صورة بالجرد' : 'آخر صورة بالجرد') + st;
one(r);
return [2];
}
});
});
}
function undoRow(r) {
return __awaiter(this, void 0, void 0, function () {
var p, cur, left, back, e_6;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
p = byId(r.pid);
if (!p || !r.undo)
return [2];
note(r, '⏳ عم رجّع اللي كان…');
_a.label = 1;
case 1:
_a.trys.push([1, 6, , 7]);
return [4, fresh(p)];
case 2:
cur = _a.sent(), left = imgsOf(cur).filter(function (u) { return u !== r.url; }), back = { images: left.length || r.undo.images ? left : null, image_url: cur.image_url === r.url ? (left.indexOf(r.undo.image_url) >= 0 ? r.undo.image_url : left[0] || null) : cur.image_url || null };
if (cur.image_meta && typeof cur.image_meta === 'object' && !Array.isArray(cur.image_meta)) {
back.image_meta = Object.assign({}, cur.image_meta);
delete back.image_meta[r.url];
if (!Object.keys(back.image_meta).length && !r.undo.image_meta)
back.image_meta = null;
}
return [4, patchInv(p, back)];
case 3:
_a.sent();
audit(p, 'photo_undo', 'توزيع الصور: تراجع', r.url, r.undo.image_url);
if (!(r.stored && window.GMTSpecs && GMTSpecs.pushToStore)) return [3, 5];
return [4, GMTSpecs.pushToStore(p, { only: function (sp, op) { return op ? (op.v.image === r.url ? { __opt: { image: null } } : 'same') : (Array.isArray(sp.images) && sp.images.indexOf(r.url) !== -1 ? { images: sp.images.filter(function (u) { return u !== r.url; }) } : 'same'); } })];
case 4:
_a.sent();
_a.label = 5;
case 5:
r.undo = null;
r.st = 'ready';
note(r, '↩️ رجع متل ما كان');
try {
renderAll();
}
catch (_) { }
return [3, 7];
case 6:
e_6 = _a.sent();
note(r, 'تعذّر التراجع: ' + errTxt(e_6), 1);
return [3, 7];
case 7: return [2];
}
});
});
}
function saveAll() {
return __awaiter(this, void 0, void 0, function () {
var go, left, ok, bad, go_1, go_1_1, r, e_7, e_8_1;
var e_8, _a;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (saving)
return [2];
go = ROWS.filter(function (r) { return r.st === 'ready' && r.pid && r.im; }), left = ROWS.filter(function (r) { return r.st === 'ready' && !r.pid; }).length;
if (!go.length) {
showToast(left ? 'اختر المنتج لكلّ صورة أوّلاً' : 'ما في صور جاهزة للحفظ', 'warning');
return [2];
}
saving = true;
count();
ok = 0, bad = 0;
_b.label = 1;
case 1:
_b.trys.push([1, 8, 9, 10]);
go_1 = __values(go), go_1_1 = go_1.next();
_b.label = 2;
case 2:
if (!!go_1_1.done) return [3, 7];
r = go_1_1.value;
_b.label = 3;
case 3:
_b.trys.push([3, 5, , 6]);
return [4, saveRow(r)];
case 4:
_b.sent();
ok++;
return [3, 6];
case 5:
e_7 = _b.sent();
bad++;
r.st = 'ready';
note(r, '❌ ما انحفظت: ' + errTxt(e_7), 1);
return [3, 6];
case 6:
go_1_1 = go_1.next();
return [3, 2];
case 7: return [3, 10];
case 8:
e_8_1 = _b.sent();
e_8 = { error: e_8_1 };
return [3, 10];
case 9:
try {
if (go_1_1 && !go_1_1.done && (_a = go_1.return)) _a.call(go_1);
}
finally { if (e_8) throw e_8.error; }
return [7];
case 10:
saving = false;
count();
try {
renderAll();
}
catch (_) { }
if (ok) {
try {
invSnd('invPhoto');
}
catch (_) { }
}
showToast('🖼️ انحفظت ' + ok + ' صورة' + (bad ? ' · تعذّر ' + bad : '') + (left ? ' · ' + left + ' بلا منتج بقيوا هون' : ''), ok ? 'success' : 'error');
return [2];
}
});
});
}
var CSS = "#bulk-img-modal .ib-r{display:-webkit-flex;display:flex;-webkit-flex-wrap:nowrap;flex-wrap:nowrap;display:grid;grid-template-columns:92px minmax(0,1fr);grid-gap:10px;gap:10px;background:var(--surface2,#f8fafc);border:1px solid var(--border,#e2e8f0);border-radius:12px;padding:10px}\n@supports not (display:grid){#bulk-img-modal .ib-r>*{-webkit-flex:0 1 auto;flex:0 1 auto;margin:calc(10px / 2) calc(10px / 2)}#bulk-img-modal .ib-r>*:nth-child(1){-webkit-flex:0 0 92px;flex:0 0 92px}}" +
'#bulk-img-modal .ib-pv{width:92px;height:92px;object-fit:contain;background:#fff;border:1px solid var(--border,#e2e8f0);border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:26px}' +
'#bulk-img-modal .ib-b{border:1px solid var(--border,#cbd5e1);background:var(--surface,#fff);color:var(--text,#0f172a);border-radius:9px;padding:7px 10px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;text-decoration:none;display:inline-block}' +
"#bulk-img-modal .ib-b.on{background:#0f1219;color:#fff;border-color:#0f1219}#bulk-img-modal .ib-w{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;align-items:center}\n#bulk-img-modal .ib-w>*{margin:calc(6px / 2) calc(6px / 2)}" +
'#bulk-img-modal .ib-p{font-weight:900;font-size:13.5px;line-height:1.5;overflow-wrap:anywhere}#bulk-img-modal .ib-m{font-size:12px;color:var(--text2,#475569);margin-top:4px;overflow-wrap:anywhere;line-height:1.6}' +
'#bulk-img-modal .ib-i{width:100%;box-sizing:border-box;border:1px solid var(--border,#cbd5e1);background:var(--surface,#fff);color:var(--text,#0f172a);border-radius:9px;padding:8px 10px;font:inherit;font-size:13px}' +
'#bulk-img-modal .ib-c{width:74px;height:74px;padding:0;border:2px solid var(--border,#e2e8f0);border-radius:10px;background:#fff;overflow:hidden;cursor:pointer}#bulk-img-modal .ib-c img{width:100%;height:100%;object-fit:contain}' +
'#bulk-img-modal .ib-cr{grid-column:1/-1;text-align:center}#bulk-img-modal .ib-cr canvas{max-width:100%;touch-action:none;border-radius:10px;border:1px solid var(--border,#cbd5e1);cursor:crosshair}' +
'@media(max-width:480px){#bulk-img-modal .ib-r{grid-template-columns:72px minmax(0,1fr);padding:8px}#bulk-img-modal .ib-pv{width:72px;height:72px}}';
var el = function (id) { return doc.getElementById(id); };
function shell() {
var list = el('bulk-img-list'), drop = el('bulk-img-drop'), m = el('bulk-img-modal');
if (!m || m.dataset.ibReady === '1')
return;
m.dataset.ibReady = '1';
if (!doc.getElementById('ib-css')) {
var s = doc.createElement('style');
s.id = 'ib-css';
s.textContent = CSS;
doc.head.appendChild(s);
}
var t = m.querySelector('.modal-title');
if (t)
t.textContent = '🖼️ وزّع الصور والروابط على المنتجات';
drop.style.padding = '16px';
var box = doc.createElement('div');
box.id = 'ib-links';
box.style.marginBottom = '12px';
box.innerHTML = '<textarea class="ib-i" data-ib-links rows="3" placeholder="🔗 الصق روابط الصور أو صفحات المنتجات — كلّ رابط بسطر، واسم المنتج قبله إذا بتحبّ. بتنزل لحالها. أو اكتب أسامي منتجات بس، كلّ اسم بسطر"></textarea>' +
'<div class="ib-w"><button type="button" class="ib-b on" data-ib-go>⬇️ نزّلهم</button><button type="button" class="ib-b" data-ib-none></button></div>';
drop.after(box);
var ta = box.querySelector('[data-ib-links]'), run = function () { var v = ta.value.trim(); if (!v)
return showToast('الصق رابط أو اكتب اسم منتج', 'warning'); ta.value = ''; if (!addLinks(v))
showToast('هالروابط موجودة تحت', 'info'); };
box.querySelector('[data-ib-go]').onclick = run;
ta.addEventListener('paste', function () { return setTimeout(function () { if (/https?:\/\//i.test(ta.value))
run(); }, 30); });
box.querySelector('[data-ib-none]').onclick = function () {
var L = allProducts.filter(function (p) { return p && !p._is_offer && !hasImg(p) && !ROWS.some(function (r) { return r.pid === String(p.id) && r.st !== 'saved'; }); });
if (!L.length)
return showToast('كلّ المنتجات إلها صور', 'success');
L.slice(0, 30).forEach(function (p) { return add({ kind: 'name', name: p.name, pid: String(p.id), st: 'pick', msg: 'بلا صورة — دوّر من النت أو الصق رابط' }); });
paint();
};
var lab = list.firstElementChild;
if (lab)
lab.textContent = 'راجع كلّ سطر: الصورة · المنتج · المكان — وبعدها احفظ:';
el('bulk-img-rows').style.maxHeight = 'none';
el('bulk-img-rows').addEventListener('click', onClick);
el('bulk-img-rows').addEventListener('input', function (e) { if (e.target.matches('[data-ib-q]'))
hits(e.target); });
el('bulk-img-rows').addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.matches('[data-ib-url]')) {
e.preventDefault();
linkInto(e.target);
} });
}
function count() {
var n = ROWS.filter(function (r) { return r.st === 'ready' && r.pid && r.im; }).length, b = doc.querySelector('#bulk-img-footer .btn-primary'), none = doc.querySelector('[data-ib-none]');
el('bulk-img-list').style.display = ROWS.length ? 'block' : 'none';
el('bulk-img-footer').style.display = ROWS.length ? 'flex' : 'none';
if (b) {
b.textContent = saving ? '⏳ عم احفظ…' : '💾 احفظ الكلّ (' + n + ')';
b.disabled = saving;
}
if (none) {
var k = allProducts.filter(function (p) { return p && !p._is_offer && !hasImg(p); }).length;
none.textContent = '📷 منتجات بلا صورة (' + k + ')';
none.style.display = k ? '' : 'none';
}
}
var sbtn = function (id, a, t, on) { return "<button type=\"button\" class=\"ib-b".concat(on ? ' on' : '', "\" data-ib-a=\"").concat(a, "\">").concat(t, "</button>"); };
function rowHtml(r) {
var p = r.pid && byId(r.pid), done = r.st === 'saved', wait = r.st === 'wait' || r.st === 'load' || r.st === 'save';
var h = r.prev ? "<img class=\"ib-pv\" alt=\"\" data-gimg-allow=\"1\" data-gimg-done=\"1\" src=\"".concat(r.prev, "\">") : "<div class=\"ib-pv\">".concat(wait ? '⏳' : r.st === 'err' ? '⚠️' : '📷', "</div>");
h += '<div style="min-width:0">';
h += p ? "<div class=\"ib-p\">".concat(esc(p.name)).concat(r.guess && !done ? ' <span data-ib-guess style="color:#b45309;font-size:11.5px">· اقتراح، تأكّد منه</span>' : '', "</div><div class=\"ib-m\">").concat(esc(p.barcode || ''), " \u00B7 ").concat(imgsOf(p).length ? 'عنده ' + imgsOf(p).length + ' صورة' : 'بلا صورة', "</div>") : "<div class=\"ib-p\" style=\"color:#b91c1c\">\u0644\u0645\u064A\u0646 \u0647\u0627\u0644\u0635\u0648\u0631\u0629\u061F</div>".concat(r.name ? "<div class=\"ib-m\">".concat(esc(r.name), "</div>") : '');
if (!done && (!p || r.pick))
h += "<input class=\"ib-i\" style=\"margin-top:6px\" type=\"search\" data-ib-q placeholder=\"\uD83D\uDD0E \u0627\u0633\u0645 \u0627\u0644\u0645\u0646\u062A\u062C \u0623\u0648 \u0627\u0644\u0628\u0627\u0631\u0643\u0648\u062F\"><div class=\"ib-w\" data-ib-hits>".concat((r.sug || []).map(hitBtn).join(''), "</div>");
if (r.err || r.msg)
h += "<div class=\"ib-m\" data-ib-msg style=\"".concat(r.err || r.bad ? 'color:#b91c1c;font-weight:800' : '', "\">").concat(esc(r.err || r.msg), "</div>");
if (r.cands.length && !done)
h += '<div class="ib-w">' + r.cands.map(function (c, i) { return "<button type=\"button\" class=\"ib-c\" data-ib-cand=\"".concat(i, "\" title=\"").concat(esc(c.title || ''), "\"><img alt=\"\" loading=\"lazy\" data-gimg-allow=\"1\" data-gimg-done=\"1\" src=\"").concat(esc(c.thumb), "\" onerror=\"this.parentNode.remove()\"></button>"); }).join('') + '</div>';
if (!done && !wait) {
if (r.im && p)
h += '<div class="ib-w">' + POS.map(function (x) { return "<button type=\"button\" class=\"ib-b".concat(r.pos === x[0] ? ' on' : '', "\" data-ib-pos=\"").concat(x[0], "\">").concat(x[1], "</button>"); }).join('') + '</div>';
h += '<div class="ib-w">' + (r.im ? sbtn(r.id, 'crop', '✂️ قصّ' + (r.box ? ' ✓' : '')) : '') + (p && !r.pick ? sbtn(r.id, 'pick', '🔁 غيّر المنتج') : '') + (r.blob && !p ? sbtn(r.id, 'who', '🧠 اعرفه من الصورة') : '') +
(p || r.name ? sbtn(r.id, 'web', '🔎 صور من النت') + "<a class=\"ib-b\" target=\"_blank\" rel=\"noopener\" href=\"https://www.google.com/search?tbm=isch&q=".concat(encodeURIComponent(p ? p.name : r.name), "\">\u0635\u0648\u0631 \u063A\u0648\u063A\u0644 \u2197</a>") : '') + sbtn(r.id, 'del', '✕ شيل السطر') + '</div>';
if (!r.im)
h += '<div class="ib-w" style="flex-wrap:nowrap"><input class="ib-i" dir="ltr" data-ib-url placeholder="https://… رابط الصورة">' + sbtn(r.id, 'url', '⬇️') + '</div>';
}
if (done && r.undo)
h += '<div class="ib-w">' + sbtn(r.id, 'undo', '↩️ تراجع') + '</div>';
return h + '</div>' + (r.crop && r.im && !done ? "<div class=\"ib-cr\"><canvas data-ib-cv></canvas><div class=\"ib-m\">\u0627\u0633\u062D\u0628 \u0639\u0644\u0649 \u0627\u0644\u0635\u0648\u0631\u0629 \u0644\u062A\u062D\u062F\u0651\u062F \u0627\u0644\u0642\u0637\u0639\u0629</div><div class=\"ib-w\" style=\"justify-content:center\">".concat(r.auto ? sbtn(r.id, 'c-auto', '✨ تلقائي') : '').concat(sbtn(r.id, 'c-full', 'كاملة بلا قصّ')).concat(sbtn(r.id, 'c-sq', '⬜ مربّعة بخلفية بيضا', r.square)).concat(sbtn(r.id, 'crop', '✓ تمام'), "</div></div>") : '');
}
var hitBtn = function (p) { return "<button type=\"button\" class=\"ib-b\" data-ib-pid=\"".concat(esc(p.id), "\">").concat(esc(p.name), "</button>"); };
function hits(inp) { var q = inp.value.trim(), box = inp.parentNode.querySelector('[data-ib-hits]'); box.innerHTML = !q ? '' : (GMTSuggest.search(q, allProducts, 8).map(hitBtn).join('') || '<span class="ib-m">ما في نتيجة</span>'); }
function one(r) { var d = doc.querySelector("#bulk-img-rows [data-ib-row=\"".concat(r.id, "\"]")); if (d) {
d.innerHTML = rowHtml(r);
if (r.crop)
cropper(r, d);
} count(); }
function paint() { var box = el('bulk-img-rows'); box.innerHTML = ''; ROWS.slice().reverse().forEach(function (r) { var d = doc.createElement('div'); d.className = 'ib-r'; d.setAttribute('data-ib-row', r.id); d.innerHTML = rowHtml(r); box.appendChild(d); if (r.crop)
cropper(r, d); }); count(); }
function cropper(r, d) {
var cv = d.querySelector('[data-ib-cv]');
if (!cv || !r.im)
return;
var W = r.im.naturalWidth, H = r.im.naturalHeight, k = Math.min(1, Math.min(460, d.clientWidth - 24) / W, 420 / H);
cv.width = Math.max(40, Math.round(W * k));
cv.height = Math.max(40, Math.round(H * k));
var x = cv.getContext('2d');
var s = null, b = r.box;
var draw = function () { x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(r.im, 0, 0, cv.width, cv.height); if (!b)
return; var X = b.x * cv.width, Y = b.y * cv.height, w = b.w * cv.width, h = b.h * cv.height; x.fillStyle = 'rgba(15,18,25,.5)'; x.beginPath(); x.rect(0, 0, cv.width, cv.height); x.rect(X, Y, w, h); x.fill('evenodd'); x.strokeStyle = '#D5001C'; x.lineWidth = 2; x.strokeRect(X, Y, w, h); };
var at = function (e) { var q = cv.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - q.left) / q.width)), Math.min(1, Math.max(0, (e.clientY - q.top) / q.height))]; };
cv.onpointerdown = function (e) { s = at(e); try {
cv.setPointerCapture(e.pointerId);
}
catch (_) { } e.preventDefault(); };
cv.onpointermove = function (e) { if (!s)
return; var p = at(e); b = { x: Math.min(s[0], p[0]), y: Math.min(s[1], p[1]), w: Math.abs(p[0] - s[0]), h: Math.abs(p[1] - s[1]) }; draw(); };
cv.onpointerup = cv.onpointercancel = function () { if (!s)
return; s = null; if (b && b.w * W >= 20 && b.h * H >= 20) {
r.box = b;
preview(r);
var im = d.querySelector('img.ib-pv');
if (im)
im.src = r.prev;
}
else {
b = r.box;
draw();
} };
draw();
}
function linkInto(inp) { var r = rowOf(inp), u = (inp.value || '').trim(); if (!r)
return; if (!http(u))
return note(r, 'الصق رابط بيبلّش بـ https', 1); r.src = window.GMTUtil && GMTUtil.imgUrl ? (GMTUtil.imgUrl(u) || u) : u; r.st = 'wait'; r.err = ''; r.msg = ''; pump(); }
var rowOf = function (t) { var d = t.closest('[data-ib-row]'); return d && ROWS.find(function (r) { return String(r.id) === d.getAttribute('data-ib-row'); }); };
function onClick(e) {
var t = e.target.closest('button');
if (!t || saving)
return;
var r = rowOf(t);
if (!r)
return;
var g = function (k) { return t.getAttribute(k); };
if (g('data-ib-pid')) {
r.pid = g('data-ib-pid');
r.pick = r.guess = false;
r.bad = false;
if (/اختر منتجك|لقيت/.test(r.msg))
r.msg = '';
return one(r);
}
if (g('data-ib-pos')) {
r.pos = g('data-ib-pos');
return one(r);
}
if (g('data-ib-cand') != null) {
r.src = r.cands[+g('data-ib-cand')].url;
r.st = 'wait';
r.err = r.msg = '';
r.bad = false;
one(r);
return pump();
}
var a = g('data-ib-a');
if (a === 'del') {
ROWS.splice(ROWS.indexOf(r), 1);
return paint();
}
if (a === 'pick') {
r.pick = true;
one(r);
var i = doc.querySelector("[data-ib-row=\"".concat(r.id, "\"] [data-ib-q]"));
if (i)
i.focus();
return;
}
if (a === 'web')
return webPics(r);
if (a === 'who')
return whoIs(r);
if (a === 'undo')
return undoRow(r);
if (a === 'url')
return linkInto(t.parentNode.querySelector('[data-ib-url]'));
if (a === 'crop')
r.crop = !r.crop;
else if (a === 'c-auto')
r.box = r.auto;
else if (a === 'c-full') {
r.box = null;
r.square = false;
}
else if (a === 'c-sq')
r.square = !r.square;
preview(r);
one(r);
}
function openBulkImgModal() {
shell();
for (var i = ROWS.length - 1; i >= 0; i--)
if (ROWS[i].st === 'saved')
ROWS.splice(i, 1);
el('bulk-img-input').value = '';
paint();
el('bulk-img-modal').style.display = 'flex';
}
function handleBulkImgSelect(files) {
shell();
[].slice.call(files || []).forEach(function (f) { if (!/^image\//.test(f.type || 'image/'))
return; if (ROWS.some(function (r) { return r.file && r.file.name === f.name && r.file.size === f.size && r.st !== 'saved'; }))
return; add({ kind: 'file', file: f, name: f.name, text: f.name }); });
try {
el('bulk-img-input').value = '';
}
catch (_) { }
paint();
return pump();
}
window.openBulkImgModal = openBulkImgModal;
window.handleBulkImgSelect = handleBulkImgSelect;
window.saveBulkImages = saveAll;
var drop = el('bulk-img-drop');
if (drop && drop.dataset.invBulkBound !== '1') {
drop.dataset.invBulkBound = '1';
drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.style.borderColor = 'var(--red)'; });
drop.addEventListener('dragleave', function () { drop.style.borderColor = 'var(--border)'; });
drop.addEventListener('drop', function (e) { e.preventDefault(); drop.style.borderColor = 'var(--border)'; var u = e.dataTransfer.getData('text/uri-list') || ''; if (e.dataTransfer.files.length)
handleBulkImgSelect(e.dataTransfer.files);
else if (u) {
shell();
addLinks(u);
} });
}
window.GMTInvBulkImg = { rows: ROWS, addLinks: addLinks, parseLinks: parseLinks, match: match, autoBox: autoBox, cleanText: cleanText };
})();
