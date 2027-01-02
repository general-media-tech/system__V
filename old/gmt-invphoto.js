(function (g) {
'use strict';
var KEY = 'gmt_inv_photo_q', MAX_AGE = 48 * 36e5, busy = {}, cfg = null;
function read() { try {
var a = JSON.parse(localStorage.getItem(KEY) || '[]');
return Array.isArray(a) ? a : [];
}
catch (_) {
return [];
} }
function write(a) { try {
localStorage.setItem(KEY, JSON.stringify(a.slice(-30)));
}
catch (_) { } }
function drop(id) { write(read().filter(function (x) { return x.id !== id; })); }
function put(s) { write(read().filter(function (x) { return x.id !== s.id; }).concat([s])); }
function n2(v) { return (Number(v) || 0).toFixed(2); }
function draw(s) {
return new Promise(function (done) {
try {
var W = 794, P = 40, rows = s.items || [], H = 330 + rows.length * 44 + 130, c = document.createElement('canvas');
c.width = W;
c.height = H;
var x = c.getContext('2d'), y;
var t = function (txt, px, py, font, color, align) { x.font = font + ' Cairo, Tahoma, Arial'; x.fillStyle = color || '#111'; x.textAlign = align || 'right'; x.direction = 'rtl'; x.fillText(String(txt), px, py); };
x.fillStyle = '#fff';
x.fillRect(0, 0, W, H);
x.fillStyle = '#D5001C';
x.fillRect(0, 0, W, 96);
t('General Media Tech', W / 2, 44, 'bold 26px', '#fff', 'center');
t('فاتورة مبيعات — ' + (s.branch || ''), W / 2, 76, '16px', '#fff', 'center');
t('فاتورة رقم \u2066' + s.no + '\u2069', W - P, 134, 'bold 20px');
t(s.date || '', P, 134, '15px', '#555', 'left');
t('الكاشير: ' + (s.seller || '—'), W - P, 164, '15px', '#444');
t('نوع البيع: ' + (s.type || '—'), P, 164, '15px', '#444', 'left');
t('الزبون: ' + (s.cust || '—') + (s.phone ? ' · ' + s.phone : ''), W - P, 194, '15px', '#444');
if (s.note)
t('ملاحظة: ' + String(s.note).slice(0, 80), W - P, 222, '14px', '#444');
y = 242;
x.fillStyle = '#f3f4f6';
x.fillRect(P, y, W - P * 2, 34);
t('المنتج', W - P - 8, y + 23, 'bold 14px', '#374151');
t('الكمية', 330, y + 23, 'bold 14px', '#374151', 'center');
t('السعر', 220, y + 23, 'bold 14px', '#374151', 'center');
t('المجموع', 100, y + 23, 'bold 14px', '#374151', 'center');
y += 34;
rows.forEach(function (i, k) {
if (k % 2) {
x.fillStyle = '#fafafa';
x.fillRect(P, y, W - P * 2, 44);
}
var nm = String(i.n || '—');
x.font = '16px Cairo, Tahoma, Arial';
while (nm.length > 4 && x.measureText(nm).width > 330)
nm = nm.slice(0, -2);
if (nm !== String(i.n || '—'))
nm += '…';
t(nm, W - P - 8, y + 28, '16px');
t('× ' + i.q, 330, y + 28, '15px', '#444', 'center');
t(n2(i.p) + ' $', 220, y + 28, '15px', '#444', 'center');
t(n2(i.p * i.q) + ' $', 100, y + 28, 'bold 15px', '#111', 'center');
y += 44;
});
y += 16;
x.fillStyle = '#D5001C';
x.fillRect(P, y, W - P * 2, 52);
t('الإجمالي: ' + n2(s.total) + ' $', W - P - 14, y + 35, 'bold 23px', '#fff');
c.toBlob(function (b) { done(b || null); }, 'image/png');
}
catch (_) {
done(null);
}
});
}
function send(s, blob) {
return __awaiter(this, void 0, void 0, function () {
var fd, r, _1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!cfg || !blob)
return [2, false];
fd = new FormData();
fd.append('chat_id', cfg.chat);
fd.append('photo', blob, 'invoice_' + String(s.no).replace(/[^\w-]+/g, '_') + '.png');
fd.append('caption', String(s.caption || '').slice(0, 1000));
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, fetch('https://api.telegram.org/bot' + cfg.token + '/sendPhoto', { method: 'POST', body: fd })];
case 2:
r = _a.sent();
return [2, !!(r && r.ok)];
case 3:
_1 = _a.sent();
return [2, false];
case 4: return [2];
}
});
});
}
function run(s, first) {
return __awaiter(this, void 0, void 0, function () {
var blob, _a, _b;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
if (busy[s.id])
return [2, false];
busy[s.id] = 1;
_c.label = 1;
case 1:
_c.trys.push([1, , 9, 10]);
s.tries = (s.tries || 0) + 1;
s.last = Date.now();
put(s);
if (!first) return [3, 3];
return [4, first().catch(function () { return null; })];
case 2:
_a = _c.sent();
return [3, 4];
case 3:
_a = null;
_c.label = 4;
case 4:
blob = _a;
if (!!blob) return [3, 6];
return [4, draw(s)];
case 5:
blob = _c.sent();
_c.label = 6;
case 6:
_b = !blob;
if (_b) return [3, 8];
return [4, send(s, blob)];
case 7:
_b = !(_c.sent());
_c.label = 8;
case 8:
if (_b)
return [2, false];
drop(s.id);
return [2, true];
case 9:
delete busy[s.id];
return [7];
case 10: return [2];
}
});
});
}
function start(s, first) { put(s); return run(s, first); }
function flush() {
return __awaiter(this, void 0, void 0, function () {
var L, now, ok, i, x;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!cfg || navigator.onLine === false)
return [2, 0];
L = read(), now = Date.now(), ok = 0;
write(L.filter(function (x) { return now - x.at < MAX_AGE; }));
i = 0;
_a.label = 1;
case 1:
if (!(i < L.length)) return [3, 4];
x = L[i];
if (now - x.at >= MAX_AGE || busy[x.id] || now - (x.last || 0) < 60000)
return [3, 3];
return [4, run(x)];
case 2:
if (_a.sent())
ok++;
_a.label = 3;
case 3:
i++;
return [3, 1];
case 4: return [2, ok];
}
});
});
}
function locked() { try {
if (navigator.locks && navigator.locks.request)
return navigator.locks.request('gmt-inv-photo', { ifAvailable: true }, function (l) { return l ? flush() : 0; });
}
catch (_) { } return flush(); }
function init(c) {
cfg = c;
setTimeout(locked, 12000);
g.addEventListener('online', function () { setTimeout(locked, 3000); });
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible')
setTimeout(locked, 4000); });
}
g.GMTInvPhoto = { init: init, start: start, flush: flush, draw: draw, pending: read };
})(window);
