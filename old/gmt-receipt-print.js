(function (g) {
'use strict';
if (g.GMTReceiptPrint)
return;
var doc = g.document, BASE = (function () { try {
return doc.currentScript.src.replace(/gmt-receipt-print\.js.*$/, '');
}
catch (_) {
return '';
} })();
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
var LS = 'gmt_receipt_v1', DPM = 8;
var get = function () { try {
return JSON.parse(g.localStorage.getItem(LS) || '{}') || {};
}
catch (_) {
return {};
} }, set = function (o) { try {
g.localStorage.setItem(LS, JSON.stringify(Object.assign(get(), o)));
}
catch (_) { } };
var mobile = function () { return /Android|iPhone|iPad/i.test(navigator.userAgent || ''); };
function ld(src, has) { if (has())
return Promise.resolve(); return new Promise(function (ok, bad) { var s = doc.createElement('script'); s.src = BASE + src; s.onload = function () { ok(); }; s.onerror = function () { bad(new Error('ما تحمّلت أدوات الطباعة — تأكّد من النت وجرّب')); }; doc.head.appendChild(s); }); }
var libs = function () { return ld("old/gmt-print.js?v=20261215b3041", function () { return !!g.GMTPrint; }).then(function () { return Promise.all([ld("old/gmt-phomemo.js?v=20261215b3041", function () { return !!g.GMTPhomemo; }), ld("old/gmt-render.js?v=20261215b1457", function () { return !!g.GMTRender; })]); }); };
var direct = function () { return g.GMTPrint.printers().filter(function (p) { var m = g.GMTPrint.MODELS[p.model]; return p.enabled !== false && m && (m.protocol === 'phomemo' || m.protocol === 'transport'); }); };
var widthOf = function (p) { if (p && g.GMTPrint.profileOf)
return g.GMTPrint.profileOf(p).receiptW || 48; var m = p && g.GMTPrint.MODELS[p.model]; return m && !m.printW && (p.maxW || m.maxW) >= 72 ? 72 : 48; };
function roll(w) { var P = g.GMTPrint, W = w === 72 ? 80 : 50; return P.media().filter(function (m) { return (P.MEDIA_TYPES[m.type] || {}).continuous && Math.abs(m.w - W) < .01; })[0] || P.addMedia({ name: 'رول فواتير متّصل ' + W + ' مم', type: 'continuous', w: W, h: 100 }); }
function codesOf(html, W) {
return __awaiter(this, void 0, void 0, function () {
var f, L, d, E, i, e, b, src, x, vb, _1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
f = doc.createElement('iframe');
f.setAttribute('aria-hidden', 'true');
f.style.cssText = 'position:fixed;left:-9999px;top:0;height:900px;border:0;visibility:hidden;width:' + W + 'px';
L = [];
doc.body.appendChild(f);
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, new Promise(function (ok) { f.onload = ok; f.srcdoc = html.replace(/<script[\s\S]*?<\/script>/gi, ''); setTimeout(ok, 4000); })];
case 2:
_a.sent();
d = f.contentDocument, E = d.querySelectorAll('svg.gmt-c128,.qr-img-box img');
for (i = 0; i < E.length; i++) {
e = E[i], b = e.getBoundingClientRect(), src = e.tagName === 'IMG' ? e.getAttribute('src') : 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(e)), x = src.indexOf('data:image/svg') === 0 ? decodeURIComponent(src.slice(src.indexOf(',') + 1)) : '', vb = /viewBox=["']\s*[\d.]+\s+[\d.]+\s+([\d.]+)\s+([\d.]+)/.exec(x);
if (vb && b.width)
L.push({ x: b.left, y: b.top, w: b.width, h: b.height, m: +vb[1], qr: e.tagName === 'IMG', svg: x });
}
return [3, 4];
case 3:
_1 = _a.sent();
return [3, 4];
case 4:
f.remove();
return [2, L];
}
});
});
}
function crisp(c, L, k, ox, dots) {
return __awaiter(this, void 0, void 0, function () {
var i, o, im, u, w, h, v, _2, X, Y;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
i = 0;
_a.label = 1;
case 1:
if (!(i < L.length)) return [3, 7];
o = L[i], im = new Image(), u = Math.max(o.qr ? 2 : 1, Math.round(o.w * k / o.m)), w = o.m * u, h = o.qr ? w : Math.round(o.h * k);
if (w > dots - 8)
return [3, 6];
v = o.svg.replace(/<svg([^>]*)>/, function (_, a) { return '<svg' + a.replace(/\s(width|height|style|class|preserveAspectRatio|shape-rendering)=("[^"]*"|'[^']*')/g, '') + ' preserveAspectRatio="none" shape-rendering="crispEdges" width="' + w + '" height="' + h + '">'; });
_a.label = 2;
case 2:
_a.trys.push([2, 4, , 5]);
return [4, new Promise(function (ok, bad) { im.onload = ok; im.onerror = bad; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(v); })];
case 3:
_a.sent();
return [3, 5];
case 4:
_2 = _a.sent();
return [3, 6];
case 5:
X = Math.round(ox + (o.x + o.w / 2) * k - w / 2), Y = Math.round((o.y + o.h / 2) * k - h / 2);
X = Math.max(4, Math.min(dots - 4 - w, X));
c.fillStyle = '#fff';
c.fillRect(Math.min(X, Math.floor(ox + o.x * k)) - 1, Math.min(Y, Math.floor(o.y * k)), Math.max(w, Math.ceil(o.w * k)) + 2, Math.max(h, Math.ceil(o.h * k)) + 2);
c.imageSmoothingEnabled = false;
c.drawImage(im, X, Y, w, h);
_a.label = 6;
case 6:
i++;
return [3, 1];
case 7: return [2];
}
});
});
}
function draw(make, w) {
return __awaiter(this, void 0, void 0, function () {
var css, dots, inW, flat, html, R, src, cv, c, im, d, last, i, v, h, out;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
css = w === 72 ? 265 : 227, dots = w * DPM, inW = w === 72 ? 70 * DPM : dots - 8, flat = '<style>html{padding:0!important;margin:0!important;background:#fff!important}body{margin:0!important;box-shadow:none!important}.no-print{display:none!important}</style></head>', html = String(make(w === 72 ? 70 : 60)).replace('</head>', function () { return flat; });
return [4, Promise.all([g.GMTRender.toCanvas(html, { width: css, scale: inW * 2 / css }), codesOf(html, css)])];
case 1:
R = _a.sent(), src = R[0];
cv = doc.createElement('canvas');
cv.width = dots;
cv.height = Math.round(src.height * inW / src.width);
c = cv.getContext('2d', { willReadFrequently: true });
c.fillStyle = '#fff';
c.fillRect(0, 0, dots, cv.height);
c.imageSmoothingQuality = 'high';
c.drawImage(src, Math.round((dots - inW) / 2), 0, inW, cv.height);
return [4, crisp(c, R[1], inW / css, Math.round((dots - inW) / 2), dots)];
case 2:
_a.sent();
im = c.getImageData(0, 0, cv.width, cv.height), d = im.data, last = 0;
for (i = 0; i < d.length; i += 4) {
v = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2] < 150 ? 0 : 255;
d[i] = d[i + 1] = d[i + 2] = v;
d[i + 3] = 255;
if (!v)
last = (i / 4 / dots) | 0;
}
if (!last)
throw new Error('الورقة طلعت فاضية — سكّر النافذة وجرّب مرّة تانية');
c.putImageData(im, 0, 0);
h = Math.min(cv.height, last + 1) + 6 * DPM, out = doc.createElement('canvas');
out.width = dots;
out.height = h;
c = out.getContext('2d', { willReadFrequently: true });
c.fillStyle = '#fff';
c.fillRect(0, 0, dots, h);
c.drawImage(cv, 0, 0);
return [2, out];
}
});
});
}
function parts(cv) {
var MAX = 400 * DPM, out = [], y = 0, c = cv.getContext('2d', { willReadFrequently: true });
while (y < cv.height) {
var end = Math.min(cv.height, y + MAX);
if (end < cv.height)
for (var k = end; k > end - 60 * DPM; k--) {
var d = c.getImageData(0, k, cv.width, 1).data, ink = false;
for (var i = 0; i < d.length; i += 4)
if (d[i] < 128) {
ink = true;
break;
}
if (!ink) {
end = k;
break;
}
}
var p = doc.createElement('canvas');
p.width = cv.width;
p.height = end - y;
p.getContext('2d').drawImage(cv, 0, -y);
out.push(p);
y = end;
}
return out;
}
function foreign() { try {
return /^0000a[ef]30-/i.test(String(g.GMTPhomemo._S.ch.service.uuid));
}
catch (_) {
return false;
} }
function open(o) {
return __awaiter(this, void 0, void 0, function () {
function resolve() {
var P = g.GMTPrint, was = printer;
if (was && P.getPrinter(was.id) && !(g.GMTPhomemo && g.GMTPhomemo.isCat && g.GMTPhomemo.isCat() && P.MODELS[was.model].protocol !== 'phomemo'))
return printer = P.getPrinter(was.id);
P.ensureDefaults();
var D = direct(), pm = g.GMTPhomemo;
if (pm && pm.isCat && pm.isCat())
D = D.filter(function (p) { return P.MODELS[p.model].protocol === 'phomemo'; });
var A = P.active().printer, best = !was && P.pick && P.pick('receipt', { among: D }).printer;
if (best)
return printer = best;
return printer = (was && D.filter(function (p) { return p.model === was.model; })[0]) || D.filter(function (p) { return A && p.id === A.id; })[0] || D[0] || P.addPrinter({ model: 'phomemo-m110', name: 'طابعة بلوتوث' });
}
function preview() {
return __awaiter(this, void 0, void 0, function () {
var my, w, cv, h, e_2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
my = ++seq, w = widthOf(printer);
cur = null;
q('[data-r-go]').disabled = true;
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, draw(o.make, w)];
case 2:
cv = _a.sent();
if (my !== seq || !alive())
return [2];
cur = cv;
cv.style.cssText = 'width:' + (w === 72 ? 560 : 384) + 'px;max-width:100%;height:auto;background:#fff;box-shadow:0 1px 6px rgba(0,0,0,.25)';
h = q('[data-r-prev]');
h.innerHTML = '';
h.appendChild(cv);
q('[data-r-roll]').textContent = 'الورقة: ' + w + ' مم × ' + Math.round(cv.height / DPM / 10) + ' سم — بدّها رول ورق متّصل، مو لصقات مقطّعة.';
q('[data-r-go]').disabled = !bt && !(printer && widthOf(printer) === 72);
return [3, 4];
case 3:
e_2 = _a.sent();
if (alive()) {
q('[data-r-prev]').textContent = '⚠️ ' + (e_2 && e_2.message || e_2);
}
return [3, 4];
case 4: return [2];
}
});
});
}
function who() {
var i = {};
try {
i = g.GMTPhomemo.deviceInfo();
}
catch (_) { }
q('[data-r-who]').textContent = i.connected ? '🟢 موصول: ' + (i.name || (printer && printer.name)) : (bt ? '🔵 ' + (printer ? printer.name : 'طابعة بلوتوث') + ' — أوّل كبسة بتطلع قائمة، اختار طابعتك' : '⚪ هالمتصفّح ما بيقدر يوصل لطابعة البلوتوث. افتح النظام من كروم على أندرويد أو كمبيوتر.');
var P = g.GMTPrint, b = i.connected && !i.cat && P.pick ? P.pick('receipt', { idle: true }) : null;
if (b && b.ok && b.profile.only === 'receipt')
q('[data-r-who]').textContent += ' — الأنسب للفاتورة «' + b.printer.name + '»: كبوس «غيّر الطابعة»';
}
function alt() { var bx = q('[data-r-alt]'); if (!bx || bx.firstChild)
return; g.GMTPhomemo.altBtn(bx, 'width:100%;min-height:42px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;font:inherit;font-weight:800;cursor:pointer', function (n) { bx.innerHTML = ''; st('✅ انوصلت: ' + n); who(); }, function (t) { st(t, true); }); }
function pick() {
return __awaiter(this, void 0, void 0, function () {
var e_3;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (busy)
return [2];
busy = true;
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
st('اختار الطابعة من القائمة…');
return [4, g.GMTPhomemo.find(true)];
case 2:
_a.sent();
if (foreign()) {
g.GMTPhomemo.disconnect();
st('هالطابعة نوع تاني، ولسّا ما ضفنا أوامرها. ما انبعت إلها شي.', true);
}
else
st('✅ انوصلت: ' + (g.GMTPhomemo.deviceInfo().name || ''));
return [3, 4];
case 3:
e_3 = _a.sent();
st(e_3 && e_3.noDev ? 'ما اخترت طابعة' : (e_3 && e_3.message || String(e_3)), true);
alt();
return [3, 4];
case 4:
busy = false;
who();
return [2];
}
});
});
}
function go() {
return __awaiter(this, void 0, void 0, function () {
var b, P, n, dens, w, cv, phom, L, c, i, r, e1, e_4, t;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (busy || !cur)
return [2];
busy = true;
b = q('[data-r-go]'), P = g.GMTPrint, n = Math.max(1, Math.min(5, q('[data-r-n]').value | 0 || 1)), dens = q('[data-r-d]').value | 0, w = widthOf(printer), cv = cur;
b.disabled = true;
_a.label = 1;
case 1:
_a.trys.push([1, 10, , 11]);
resolve();
phom = P.MODELS[printer.model].protocol === 'phomemo';
if (!phom) return [3, 3];
st('📶 عم أوصل للطابعة…');
return [4, g.GMTPhomemo.connect()];
case 2:
_a.sent();
if (foreign()) {
g.GMTPhomemo.disconnect();
throw new Error('هالطابعة نوع تاني، ولسّا ما ضفنا أوامرها. ما انبعت إلها شي.');
}
who();
_a.label = 3;
case 3:
L = parts(cv);
c = 0;
_a.label = 4;
case 4:
if (!(c < n)) return [3, 9];
i = 0;
_a.label = 5;
case 5:
if (!(i < L.length)) return [3, 8];
resolve();
return [4, P.printCanvas(L[i], { op: 'receipt', kind: 'receipt', labelW: w, labelH: Math.round(L[i].height / DPM), printerId: printer.id, mediaId: roll(w).id, copies: 1, ref: o.ref, settings: { dens: dens, head: false } }, function (x) { st('🖨️ عم تنبعت… ' + Math.round((c * L.length + i + Math.min(1, x || 0)) / (n * L.length) * 100) + '٪'); })];
case 6:
r = _a.sent();
if (!r.ok) {
e1 = new Error(r.error || (r.errors || []).join(' · ') || 'ما انبعتت');
e1.some = c + i > 0;
throw e1;
}
_a.label = 7;
case 7:
i++;
return [3, 5];
case 8:
c++;
return [3, 4];
case 9:
sent++;
set({ dens: dens, way: 'bt' });
st('✅ انبعتت للطابعة' + (n > 1 ? ' (' + n + ' نسخ)' : '') + ' — تأكّد إنّ الورقة طلعت كاملة');
b.textContent = '🖨️ اطبع نسخة تانية';
return [3, 11];
case 10:
e_4 = _a.sent();
t = e_4 && e_4.message || String(e_4);
st(e_4 && e_4.noDev ? 'ما اخترت طابعة. شغّلها وقرّبها، وسكّر تطبيقها إذا فاتح، وكبوس «اطبع».' : '⚠️ ' + t.replace(/بنصّ لصقة — طفّي الطابعة وشغّلها، بعدين «كمّل الباقي»/, 'بنصّ الورقة — طفّي الطابعة وشغّلها واطبع من جديد') + (e_4 && e_4.some ? ' (جزء من الورق انطبع)' : ''), true);
return [3, 11];
case 11:
if (!sent || /ما اخترت|قناة/.test((q('[data-r-st]') || {}).textContent || ''))
alt();
busy = false;
if (alive()) {
b.disabled = false;
who();
}
return [2];
}
});
});
}
var cfg, bt, busy, cur, sent, seq, printer, m, q, st, alive, e_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
o = o || {};
cfg = get();
if (!mobile() && cfg.way === 'sys' && o.system)
return [2, o.system(o.sysPaper)];
if (!g.GMTModal) {
if (o.system)
o.system();
return [2];
}
bt = !!(navigator.bluetooth), busy = false, cur = null, sent = 0, seq = 0, printer = null;
m = g.GMTModal.open({ id: 'gmt-receipt', title: '🧾 ' + (o.title || 'طباعة الفاتورة'), size: g.innerWidth >= 900 ? 'md' : 'sm', body: '<style>@media(min-width:900px){#gmt-receipt [data-r-g]{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px;align-items:start}#gmt-receipt [data-r-prev]{max-height:66vh!important}}</style><div data-r-g><div data-r-prev style="background:#e5e7eb;border-radius:12px;padding:4px;max-height:52vh;overflow:auto;text-align:center;font-weight:700;color:#475569">⏳ عم جهّز الورقة…</div><div>' +
'<div data-r-who style="margin-top:10px;font-weight:800;font-size:13px"></div><div data-r-roll style="margin-top:4px;font-size:12px;color:#475569"></div>' +
'<div style="display:flex;gap:10px;align-items:center;margin-top:8px;font-size:12.5px;font-weight:800;flex-wrap:wrap"><label>النسخ <input data-r-n type="number" inputmode="numeric" min="1" max="5" value="1" style="width:56px;padding:7px;border:1px solid #cbd5e1;border-radius:9px;font:inherit;text-align:center"></label>' +
'<label style="flex:1;display:flex;gap:6px;align-items:center">الغمقان <input data-r-d type="range" min="4" max="15" value="' + (cfg.dens || 10) + '" style="flex:1;min-width:90px"></label></div>' +
'<div data-r-alt style="margin-top:6px"></div><div data-r-st role="status" style="margin-top:8px;font-weight:800;font-size:13px;min-height:20px"></div></div></div>',
footer: '<div style="display:flex;gap:8px;flex-wrap:wrap;width:100%"><button type="button" data-r-go class="u-btn u-btn--prim" style="flex:2 1 160px;min-height:46px;background:#d5001c;color:#fff;border-color:#d5001c" disabled>🖨️ اطبع</button><button type="button" data-r-find class="u-btn u-btn--second" style="flex:1 1 120px;min-height:46px">🔎 غيّر الطابعة</button>' + (o.system ? '<button type="button" data-r-sys class="u-btn u-btn--second" style="flex:1 1 100%;min-height:40px">طابعة موصولة بكبل أو واي فاي</button>' : '') + '</div>' });
q = function (s) { return m.el.querySelector(s); }, st = function (t, bad) { var e = q('[data-r-st]'); if (e) {
e.textContent = t;
e.style.color = bad ? '#b91c1c' : '#166534';
} };
alive = function () { return doc.contains(m.el); };
q('[data-r-go]').onclick = go;
q('[data-r-find]').onclick = pick;
if (!bt)
q('[data-r-find]').style.display = 'none';
if (q('[data-r-sys]'))
q('[data-r-sys]').onclick = function () { if (!mobile())
set({ way: 'sys' }); m.close(); o.system(); };
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, libs()];
case 2:
_a.sent();
return [3, 4];
case 3:
e_1 = _a.sent();
if (alive())
q('[data-r-prev]').textContent = '⚠️ ' + e_1.message;
return [2, m];
case 4:
if (!alive())
return [2, m];
resolve();
who();
return [4, preview()];
case 5:
_a.sent();
return [2, m];
}
});
});
}
g.GMTReceiptPrint = { open: open, _draw: draw, _parts: parts, forgetWay: function () { set({ way: '' }); } };
})(window);
