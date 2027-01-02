(function (g) {
'use strict';
if (g.GMTDeviceLabel)
return;
var doc = g.document;
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function ld(src, ok) { return ok() ? Promise.resolve() : new Promise(function (res, rej) { var s = doc.createElement('script'); s.src = src; s.onload = function () { res(); }; s.onerror = function () { rej(new Error('تعذّر تحميل أداة الطباعة — تأكّد من الإنترنت')); }; doc.head.appendChild(s); }); }
function deps() {
return __awaiter(this, void 0, void 0, function () {
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, ld("old/gmt-phomemo.js?v=20261215b2607", function () { return !!g.GMTPhomemo; })];
case 1:
_a.sent();
return [4, ld("old/gmt-print.js?v=20261215b2607", function () { return !!g.GMTPrint; })];
case 2:
_a.sent();
return [4, ld("old/gmt-print-ui.js?v=20261215b2607", function () { return !!(g.GMTPrint && g.GMTPrint.bar); })];
case 3:
_a.sent();
return [4, ld("old/gmt-print-tpl.js?v=20261215b2349", function () { return !!g.GMTTpl; })];
case 4:
_a.sent();
g.GMTPrint.ensureDefaults();
return [2];
}
});
});
}
function barcodeOf(pid) {
return __awaiter(this, void 0, void 0, function () {
var M, r, j, _a, _1;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (!pid)
return [2, ''];
_b.label = 1;
case 1:
_b.trys.push([1, 6, , 7]);
M = (g.GMT_DB && g.GMT_DB.MAIN) || { url: g.SB, key: g.KEY };
return [4, fetch(M.url + '/rest/v1/products?id=eq.' + encodeURIComponent(pid) + '&select=barcode', { cache: 'no-store', headers: { apikey: M.key, Authorization: 'Bearer ' + M.key } })];
case 2:
r = _b.sent();
if (!r.ok) return [3, 4];
return [4, r.json()];
case 3:
_a = _b.sent();
return [3, 5];
case 4:
_a = [];
_b.label = 5;
case 5:
j = _a;
return [2, (j[0] && j[0].barcode) || ''];
case 6:
_1 = _b.sent();
return [2, ''];
case 7: return [2];
}
});
});
}
function qrTpl(w, h) {
var T = g.GMTTpl, E = T.E, q = Math.min(h - 2, w * 0.45), x = q + 2.5, t = T.clone(T.get('sys_serial'));
t.w = w;
t.h = h;
t.els = [E.q({ name: 'QR الرقم', value: '{{serial}}', x: 1, y: (h - q) / 2, w: q, h: q }), E.t({ name: 'الاسم', x: x, y: 1.5, w: w - x - 1, h: h * 0.42, size: Math.min(3.4, h * 0.13), lines: 3 }),
E.t({ name: 'الرقم', text: '{{serial}}', x: x, y: h * 0.5, w: w - x - 1, h: h * 0.2, size: Math.min(3, h * 0.12), font: 'mono', rtl: 'ltr' }), E.t({ name: 'باركود المنتج', text: '{{barcode}}', x: x, y: h * 0.74, w: w - x - 1, h: h * 0.16, size: 2.3, weight: 600, font: 'mono', rtl: 'ltr' })];
return t;
}
function sizeFor(tpl, media) {
if (!media || media.type === 'a4')
return { w: tpl.w, h: tpl.h };
var w = Math.min(media.w, 48), h = media.type === 'die-cut' ? media.h : Math.min(tpl.h, 30);
return { w: w, h: h };
}
function render(row, barcode) {
return __awaiter(this, void 0, void 0, function () {
var T, P, media, base, own, s, data, tpl, r, thin;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
T = g.GMTTpl, P = g.GMTPrint, media = P.active().media, base = T.defaultFor('serial') || T.get('sys_serial'), own = !base.sys, s = sizeFor(base, media);
data = { name: row.product_name || '', serial: row.code, barcode: barcode || '', invoice_no: row.sale_inv_number || '', sale_date: row.sold_at ? String(row.sold_at).slice(0, 10) : '', buy_date: row.purchased_at ? String(row.purchased_at).slice(0, 10) : '' };
tpl = base;
if (Math.abs(base.w - s.w) > .01 || Math.abs(base.h - s.h) > .01)
tpl = T.resizeTemplate(base, s.w, s.h).tpl;
return [4, T.renderTemplate(tpl, data, { dpm: 8 })];
case 1:
r = _a.sent(), thin = r.errors.concat(r.warnings).some(function (x) { return /الباركود/.test(x) && /أرقّ|لا يتّسع/.test(x); });
if (!(!own && thin)) return [3, 3];
tpl = qrTpl(s.w, s.h);
return [4, T.renderTemplate(tpl, data, { dpm: 8 })];
case 2:
r = _a.sent();
r.qr = true;
_a.label = 3;
case 3:
r.tpl = tpl;
r.media = media;
return [2, r];
}
});
});
}
function open(row) {
return __awaiter(this, void 0, void 0, function () {
function note(t, bad) { var n = $('[data-note]'); n.textContent = t || ''; n.style.color = bad ? '#b91c1c' : '#64748b'; }
function close() { if (closed)
return; closed = true; w.remove(); doc.removeEventListener('keydown', key); if (on)
g.removeEventListener('gmt-print-changed', on); }
function key(e) { if (e.key === 'Escape' && !doc.querySelector('.gmtask-ov'))
close(); }
var old, w, $, closed, R, bc, on, last, paint, got, e_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!row || !row.code)
return [2, null];
old = doc.getElementById('gmt-device-label');
if (old)
old.remove();
w = doc.createElement('div');
w.id = 'gmt-device-label';
w.setAttribute('data-gmt-modal', '');
w.style.cssText = "position:fixed;top:0;right:0;bottom:0;left:0;z-index:99400;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:12px;font-family:inherit";
w.innerHTML = '<div role="dialog" aria-modal="true" aria-label="ملصق الجهاز" dir="rtl" style="background:#fff;color:#0f1219;border-radius:20px;width:100%;max-width:420px;max-height:92vh;overflow:auto;padding:14px;box-sizing:border-box">' +
'<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:15px">🏷️ ملصق الجهاز</b><button type="button" data-x aria-label="إغلاق" style="width:36px;height:36px;border:0;border-radius:50%;background:#f1f5f9;font-size:16px;cursor:pointer">✕</button></div>' +
'<div data-prev style="background:#eef2f7;border-radius:14px;padding:16px;margin:10px 0;text-align:center;min-height:120px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:800;color:#64748b">⏳ عم نجهّز المعاينة…</div>' +
'<div data-note style="font-size:12px;font-weight:700;color:#64748b;min-height:16px"></div><div data-bar style="font-size:12px;margin:8px 0;line-height:2"></div>' +
'<div style="display:flex;gap:8px;align-items:center"><label style="font-size:13px;font-weight:800;flex:none">النسخ <input data-n type="number" inputmode="numeric" min="1" max="20" value="1" style="width:62px;box-sizing:border-box;padding:9px;border:1.5px solid #d5dae2;border-radius:10px;font:inherit;text-align:center"></label>' +
'<button type="button" data-go disabled style="flex:1;min-height:46px;border:0;border-radius:12px;background:#D5001C;color:#fff;font:inherit;font-size:14px;font-weight:900;cursor:pointer">🖨️ اطبع</button></div></div>';
$ = function (q) { return w.querySelector(q); }, closed = false, R = null, bc = '', on = null, last = null;
w._gmtClose = close;
doc.addEventListener('keydown', key);
doc.body.appendChild(w);
paint = function () {
return __awaiter(this, void 0, void 0, function () {
var c, box, e_2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 2, , 3]);
return [4, render(row, bc)];
case 1:
R = _a.sent();
if (closed)
return [2];
c = R.canvas, box = $('[data-prev]');
box.textContent = '';
c.style.cssText = 'max-width:100%;height:auto;background:#fff;border-radius:4px;box-shadow:0 2px 10px rgba(0,0,0,.18);image-rendering:pixelated';
c.setAttribute('role', 'img');
c.setAttribute('aria-label', 'معاينة ملصق ' + row.code);
box.appendChild(c);
$('[data-go]').disabled = !!R.errors.length;
if (last && !R.errors.length)
return [2, note(last[0], last[1])];
note(R.errors.length ? '⛔ ' + R.errors[0] : R.qr ? 'الرقم طويل على هالرول ⇐ طلع QR بدل الباركود حتى ينقرا بالكاميرا.' : '', R.errors.length);
return [3, 3];
case 2:
e_2 = _a.sent();
if (!closed) {
$('[data-prev]').textContent = 'تعذّرت المعاينة';
note(e_2 && e_2.message || String(e_2), true);
}
return [3, 3];
case 3: return [2];
}
});
});
};
w.addEventListener('click', function (e) {
return __awaiter(this, void 0, void 0, function () {
var b, n, r, err_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (e.target === w || e.target.closest('[data-x]'))
return [2, close()];
b = e.target.closest('[data-go]');
if (!b || b.disabled || !R)
return [2];
n = Math.max(1, Math.min(20, Math.floor(Number($('[data-n]').value)) || 1));
b.disabled = true;
b.textContent = '⏳ عم تنطبع…';
last = null;
note('');
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, g.GMTPrint.printCanvas(R.canvas, { op: 'device-label', kind: 'serial', ref: row.code, title: row.code + ' · ' + (row.product_name || ''), labelW: R.tpl.w, labelH: R.tpl.h, mediaId: R.media ? R.media.id : undefined, copies: n })];
case 2:
r = _a.sent();
if (!r.ok)
throw new Error((r.errors || []).join(' · ') || r.error || 'تعذّرت الطباعة');
last = ['✅ انبعت ' + (n === 1 ? 'الملصق' : n === 2 ? 'ملصقين' : n + ' ملصقات') + ' للطابعة', false];
return [3, 4];
case 3:
err_1 = _a.sent();
last = ['⛔ ' + (err_1 && err_1.message || err_1), true];
return [3, 4];
case 4:
if (!closed) {
note(last[0], last[1]);
b.disabled = false;
b.textContent = '🖨️ اطبع';
}
return [2];
}
});
});
});
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, Promise.all([deps(), barcodeOf(row.product_id)])];
case 2:
got = _a.sent();
bc = got[1];
return [3, 4];
case 3:
e_1 = _a.sent();
$('[data-prev]').textContent = 'تعذّر التحميل';
note(e_1.message, true);
return [2, { close: close }];
case 4:
if (closed)
return [2, null];
try {
g.GMTPrint.bar($('[data-bar]'));
}
catch (_) { }
on = function () { paint(); };
g.addEventListener('gmt-print-changed', on);
return [4, paint()];
case 5:
_a.sent();
return [2, { close: close, repaint: paint }];
}
});
});
}
g.GMTDeviceLabel = { open: open, render: render };
})(typeof window !== 'undefined' ? window : globalThis);
