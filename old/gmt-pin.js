(function (g) {
'use strict';
if (g.GMTPin)
return;
var doc = g.document, C = g.GMTPinCore, ov = null, onKey = null, onVis = null;
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function say(t, k) { try {
g.GMTUI.toast(t, k || 'ok');
}
catch (_) { } }
function sha(s) {
var K = sha.K, H, i, j, p = 2, w = [], b = [], n = s.length;
if (!K) {
K = sha.K = [];
sha.H = [];
for (; K.length < 64; p++) {
for (i = 2; i * i <= p && p % i; i++) { }
if (i * i > p) {
if (sha.H.length < 8)
sha.H.push((Math.pow(p, 1 / 2) * 4294967296) | 0);
K.push((Math.pow(p, 1 / 3) * 4294967296) | 0);
}
}
}
H = sha.H.slice();
for (i = 0; i < n; i++)
b[i >> 2] |= s.charCodeAt(i) << (24 - (i % 4) * 8);
b[n >> 2] |= 128 << (24 - (n % 4) * 8);
b[(((n + 8) >> 6) << 4) + 15] = n * 8;
function r(x, k) { return (x >>> k) | (x << (32 - k)); }
for (i = 0; i < b.length; i += 16) {
var a = H.slice();
for (j = 0; j < 64; j++) {
w[j] = j < 16 ? b[i + j] | 0 : ((r(w[j - 2], 17) ^ r(w[j - 2], 19) ^ (w[j - 2] >>> 10)) + w[j - 7] + (r(w[j - 15], 7) ^ r(w[j - 15], 18) ^ (w[j - 15] >>> 3)) + w[j - 16]) | 0;
var t = (a[7] + (r(a[4], 6) ^ r(a[4], 11) ^ r(a[4], 25)) + ((a[4] & a[5]) ^ (~a[4] & a[6])) + K[j] + w[j]) | 0, u = ((r(a[0], 2) ^ r(a[0], 13) ^ r(a[0], 22)) + ((a[0] & a[1]) ^ (a[0] & a[2]) ^ (a[1] & a[2]))) | 0;
a = [(t + u) | 0, a[0], a[1], a[2], (a[3] + t) | 0, a[4], a[5], a[6]];
}
for (j = 0; j < 8; j++)
H[j] = (H[j] + a[j]) | 0;
}
return H.map(function (x) { return ('0000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
}
function b64(u) { return g.btoa(String.fromCharCode.apply(null, new Uint8Array(u))); }
function un64(s) { return Uint8Array.from(g.atob(s), function (c) { return c.charCodeAt(0); }); }
function rnd() { return g.crypto.getRandomValues(new Uint8Array(32)); }
function bioCan() {
return __awaiter(this, void 0, void 0, function () { var _a, _1; return __generator(this, function (_b) {
switch (_b.label) {
case 0:
_b.trys.push([0, 3, , 4]);
_a = g.isSecureContext && g.PublicKeyCredential;
if (!_a) return [3, 2];
return [4, g.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()];
case 1:
_a = (_b.sent());
_b.label = 2;
case 2: return [2, !!(_a)];
case 3:
_1 = _b.sent();
return [2, false];
case 4: return [2];
}
}); });
}
function bioName() { var u = g.navigator.userAgent; return /iPhone|iPad/.test(u) || (/Macintosh/.test(u) && g.navigator.maxTouchPoints > 1) ? 'الوجه أو البصمة (Face ID / Touch ID)' : /Macintosh/.test(u) ? 'البصمة (Touch ID)' : /Windows/.test(u) ? 'الوجه أو البصمة (Windows Hello)' : 'البصمة أو الوجه'; }
function bioKey() { var d; try {
d = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Damascus' });
}
catch (_) {
d = new Date().toISOString().slice(0, 10);
} return C.who() + '|' + d; }
function bioLater() { try {
g.localStorage.setItem('gmt_pin_bio_day', bioKey());
}
catch (_) { } }
function bioOffer() {
return __awaiter(this, void 0, void 0, function () {
var e, no, _a, _2;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
e = C.get(), no = false;
try {
no = g.localStorage.getItem('gmt_pin_bio_day') === bioKey();
}
catch (_) { }
_a = !e || e.bio || no || !g.GMTAsk;
if (_a) return [3, 2];
return [4, bioCan()];
case 1:
_a = !(_b.sent());
_b.label = 2;
case 2:
if (_a)
return [2, false];
return [4, g.GMTAsk.confirm('بدّك تفتح التطبيق ب' + bioName() + ' بدل ما تكتب الرمز؟ الرمز بيضلّ شغّال كمان.', { title: 'أسرع من الرمز', okText: 'فعّلها', cancelText: 'بعدين' })];
case 3:
if (!(_b.sent())) {
bioLater();
return [2, false];
}
_b.label = 4;
case 4:
_b.trys.push([4, 6, , 7]);
return [4, bioAdd(C.get())];
case 5:
_b.sent();
say('صارت شغّالة على هالجهاز');
return [2, true];
case 6:
_2 = _b.sent();
bioLater();
say('ما تفعّلت. فيك تجرّب من «إعدادات الحساب»', 'warn');
return [2, false];
case 7: return [2];
}
});
});
}
function bioAdd(e) {
return __awaiter(this, void 0, void 0, function () {
var c;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, g.navigator.credentials.create({ publicKey: { challenge: rnd(), rp: { name: 'General Media Tech' }, user: { id: new TextEncoder().encode(C.who()).slice(0, 64), name: C.name() || 'GMT', displayName: C.name() || 'GMT' }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'discouraged', requireResidentKey: false, userVerification: 'required' }, timeout: 60000, attestation: 'none' } })];
case 1:
c = _a.sent();
e.bio = b64(c.rawId);
C.put(e);
return [2];
}
});
});
}
function bioAsk(e) {
return __awaiter(this, void 0, void 0, function () {
var r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, g.navigator.credentials.get({ publicKey: { challenge: rnd(), allowCredentials: [{ type: 'public-key', id: un64(e.bio), transports: ['internal'] }], userVerification: 'required', timeout: 60000 } })];
case 1:
r = _a.sent();
return [2, !!r && b64(r.rawId) === e.bio && (new Uint8Array(r.response.authenticatorData)[32] & 4) === 4];
}
});
});
}
function tries() { try {
return JSON.parse(g.localStorage.getItem('gmt_pin_try') || '{}') || {};
}
catch (_) {
return {};
} }
function setTries(o) { try {
g.localStorage.setItem('gmt_pin_try', JSON.stringify(o));
}
catch (_) { } }
function opened() { setTries({}); doc.removeEventListener('visibilitychange', onVis); g.removeEventListener('keydown', onKey, true); g.removeEventListener('keypress', eat, true); g.removeEventListener('keyup', eat, true); doc.documentElement.classList.remove('gmt-pin-on'); if (ov) {
ov.remove();
ov = null;
} C.opened(); }
function eat(e) { if (ov && !ov.contains(e.target)) {
e.stopImmediatePropagation();
e.preventDefault();
} }
function lock() {
if (ov)
return;
var e = C.get();
if (!e) {
opened();
return;
}
var can = false, pin = '', last = 0, fast = 0, busy = false, tick = 0;
ov = doc.createElement('div');
ov.id = 'gmt-pin-lock';
ov.dir = 'rtl';
g.GMTUI.cover(ov, 'z-index:2147483600;visibility:visible;background:#0f1219;color:#fff;display:flex;align-items:center;justify-content:center;overflow:auto;padding:16px;box-sizing:border-box');
ov._gmtBack = function () { return true; };
ov._gmtClose = function () { };
var K = 'min-height:62px;border:1px solid #333a47;border-radius:14px;background:#1b202b;color:#fff;font:inherit;font-size:24px;font-weight:700;cursor:pointer', L = 'min-height:46px;background:none;border:0;color:#cbd5e1;font:inherit;font-size:14px;font-weight:700;cursor:pointer';
ov.innerHTML = '<div role="dialog" aria-label="رمز فتح التطبيق" style="width:100%;max-width:300px;text-align:center;font-family:inherit"><div style="font-size:19px;font-weight:900">أهلاً ' + esc(C.name()) + '</div><div style="font-size:14px;color:#cbd5e1;margin-top:4px">اكتب رمز الفتح</div>' +
'<div data-p-dots aria-live="polite" style="height:44px;display:flex;gap:12px;align-items:center;justify-content:center"></div><div data-p-err role="alert" style="min-height:24px;font-size:14px;font-weight:700;color:#fca5a5"></div>' +
'<div dir="ltr" style="display:grid;grid-template-columns:1fr 1fr 1fr;grid-gap:10px;gap:10px;margin-top:6px">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button type="button" data-p-n="' + n + '" style="' + K + '">' + n + '</button>'; }).join('') +
'<button type="button" data-p-del aria-label="امسح رقم" style="' + K + ';font-size:15px">مسح</button><button type="button" data-p-n="0" style="' + K + '">0</button><span></span></div>' +
'<div data-p-bio></div><div style="display:flex;justify-content:space-between;margin-top:10px"><button type="button" data-p-forgot style="' + L + '">نسيت الرمز</button><button type="button" data-p-other style="' + L + '">حساب آخر</button></div><div data-p-pw></div></div>';
var q = function (s) { return ov && ov.querySelector(s); };
function dots() { var d = q('[data-p-dots]'); if (d)
d.innerHTML = [0, 1, 2, 3].map(function (i) { return '<i style="width:16px;height:16px;border-radius:50%;box-sizing:border-box;border:2px solid #94a3b8;margin:0 6px;display:inline-block' + (i < pin.length ? ';background:#fff;border-color:#fff' : '') + '"></i>'; }).join(''); }
function err(t) { var x = q('[data-p-err]'); if (x)
x.textContent = t || ''; }
function wait() { var s = Math.ceil(((tries().until || 0) - Date.now()) / 1000); if (s > 60) {
setTries({ n: 0, until: Date.now() + 60000 });
s = 60;
} if (s > 0) {
err('غلطت ٥ مرّات. استنّى ' + s + ' ثانية');
clearTimeout(tick);
tick = setTimeout(wait, 1000);
return true;
} if (tick) {
tick = 0;
err('');
} return false; }
function add(n) { if (busy || wait() || pin.length >= 4)
return; pin += n; err(''); dots(); if (pin.length === 4)
go(); }
function byPin() { opened(); setTimeout(function () { if (!C.busy())
bioOffer().catch(function () { }); }, 700); }
function go() { if (wait() || pin.length < 4)
return; if (sha(e.salt + pin) === e.hash)
return byPin(); pin = ''; dots(); var t = tries(), n = (t.n || 0) + 1; if (n >= 5) {
setTries({ n: 0, until: Date.now() + 60000 });
wait();
}
else {
setTries({ n: n });
err('الرمز غلط');
} }
function auto() { if (ov && can && !pin && doc.visibilityState === 'visible')
bio(); }
onVis = function () { setTimeout(auto, 250); };
function bio() {
return __awaiter(this, void 0, void 0, function () { var _3; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (busy)
return [2];
busy = true;
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, bioAsk(e)];
case 2:
if (_a.sent()) {
opened();
return [2];
}
return [3, 4];
case 3:
_3 = _a.sent();
return [3, 4];
case 4:
busy = false;
return [2];
}
}); });
}
onKey = function (ev) {
if (!ov)
return;
if (ov.contains(ev.target) && ev.target.tagName === 'INPUT') {
ev.stopImmediatePropagation();
if (ev.key === 'Enter') {
ev.preventDefault();
pw();
}
return;
}
ev.stopImmediatePropagation();
if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.key === 'Tab')
return;
var now = ev.timeStamp || Date.now(), gap = now - last;
last = now;
if (ov.contains(ev.target) && ev.target.tagName === 'BUTTON' && (ev.key === 'Enter' || ev.key === ' ') && gap > 60)
return;
ev.preventDefault();
if (gap < 40) {
if (!fast) {
pin = '';
dots();
}
fast = now;
return;
}
if (fast && now - fast < 300)
return;
fast = 0;
if (/^[0-9]$/.test(ev.key)) {
var at = last;
setTimeout(function () { if (last === at && ov)
add(ev.key); }, 45);
}
else if (ev.key === 'Backspace') {
pin = pin.slice(0, -1);
dots();
}
else if (ev.key === 'Enter') { }
};
function pw() {
return __awaiter(this, void 0, void 0, function () {
var i, _4;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
i = q('[data-p-in]');
if (!i || busy)
return [2];
if (!i.value) {
err('اكتب كلمة سرّ حسابك');
return [2];
}
busy = true;
err('لحظة…');
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, g.GMTPw.check({ id: C.id() }, i.value)];
case 2:
if (_a.sent()) {
busy = false;
opened();
say('انفتح. فيك تغيّر رمزك من «إعدادات الحساب»');
return [2];
}
err('كلمة السرّ غلط');
return [3, 4];
case 3:
_4 = _a.sent();
err('النت مقطوع. اكتب الرمز، أو اطلبه من الإدارة');
return [3, 4];
case 4:
busy = false;
return [2];
}
});
});
}
ov.onclick = function (ev) {
var t = ev.target.closest('button');
if (!t) {
if (can && ev.target.tagName !== 'INPUT')
bio();
return;
}
var A = function (k) { return t.hasAttribute(k); };
if (A('data-p-n'))
add(t.getAttribute('data-p-n'));
else if (A('data-p-del')) {
pin = pin.slice(0, -1);
dots();
}
else if (A('data-p-bio-go'))
bio();
else if (A('data-p-pwgo'))
pw();
else if (A('data-p-other')) {
C.stop();
try {
g.GMTAccount.saved.leave();
}
catch (_) { }
g.location.href = 'home.html';
}
else if (A('data-p-forgot')) {
if (!C.id()) {
q('[data-p-pw]').innerHTML = '<div style="font-size:14px;line-height:1.8;color:#cbd5e1">اكبس «حساب آخر» وادخل بكلمة سرّ الإدارة، وبعدها حطّ رمز جديد.</div>';
return;
}
q('[data-p-pw]').innerHTML = '<div style="font-size:14px;line-height:1.8;color:#cbd5e1">اطلب رمزك من الإدارة، أو افتح بكلمة سرّ حسابك:</div><input data-p-in type="password" autocomplete="current-password" aria-label="كلمة سرّ الحساب" style="width:100%;box-sizing:border-box;min-height:46px;font-size:16px;border-radius:10px;border:1px solid #475569;padding:0 12px;margin:6px 0;color:#0f172a;background:#fff"><button type="button" data-p-pwgo style="' + K + ';width:100%;min-height:46px;font-size:15px">افتح بكلمة السرّ</button>';
q('[data-p-in]').focus();
}
};
g.addEventListener('keydown', onKey, true);
g.addEventListener('keypress', eat, true);
g.addEventListener('keyup', eat, true);
doc.addEventListener('visibilitychange', onVis);
doc.body.appendChild(ov);
try {
doc.activeElement && doc.activeElement.blur();
}
catch (_) { }
dots();
wait();
if (e.bio)
bioCan().then(function (y) { if (!y || !ov)
return; q('[data-p-bio]').innerHTML = '<button type="button" data-p-bio-go style="' + K + ';width:100%;min-height:50px;font-size:16px;margin-top:10px">افتح ب' + bioName() + '</button>'; can = true; auto(); });
C.sync(true).then(function () { if (!ov)
return; var n = C.get(); if (!n)
opened();
else
e = n; }).catch(function () { });
}
function settings(o) {
o = o || {};
if (doc.getElementById('gmt-pin-set'))
return;
var w = doc.createElement('div');
w.id = 'gmt-pin-set';
w.dir = 'rtl';
g.GMTUI.cover(w, 'z-index:10080;background:rgba(15,23,42,.55);display:flex;align-items:flex-start;justify-content:center;padding:14px;overflow:auto;box-sizing:border-box');
if (o.must) {
w._gmtBack = function () { return true; };
w._gmtClose = function () { };
}
var F = 'width:100%;box-sizing:border-box;font-size:20px;min-height:48px;letter-spacing:6px;text-align:center;border:1px solid #94a3b8;border-radius:12px;margin-top:4px', B0 = 'width:100%;min-height:48px;margin-top:8px;border-radius:12px;font:inherit;font-size:15px;font-weight:800;cursor:pointer;', B = B0 + 'background:#fff;color:#0f172a;border:1px solid #cbd5e1', BP = B0 + 'background:#b91c1c;color:#fff;border:1px solid #b91c1c', busy = false;
var HOW = [['out', 'كلّ ما طلعت من التطبيق', 'كلّ ما رجعت له بيطلب البصمة أو الرمز'], ['day', 'مرّة وحدة بالنهار', 'أوّل ما تفتحه كلّ يوم'], ['close', 'بس لمّا أسكّر التطبيق', 'إذا ضلّ بالخلفية ما بيسأل'], ['idle', 'إذا انترك بالخلفية أو بلا لمس', 'بعد المدّة اللي بتختارها']];
function hows() {
var h = C.how();
return '<div role="radiogroup" aria-label="إيمت بيقفل؟" style="margin-top:12px"><b style="font-size:14px">إيمت بيقفل؟</b>' + HOW.map(function (x) { return '<label style="display:flex;align-items:center;min-height:52px;padding:6px 10px;margin-top:6px;border:1px solid ' + (h === x[0] ? '#1d4ed8;background:#eff6ff' : '#cbd5e1') + ';border-radius:12px;cursor:pointer"><input type="radio" name="gmt-pin-how" data-s-how="' + x[0] + '"' + (h === x[0] ? ' checked' : '') + " style=\"width:20px;height:20px;margin:0;flex:none\"><span style=\"-webkit-margin-start:10px;margin-inline-start:10px;line-height:1.5\"><b style=\"display:block;font-size:14px\">" + x[1] + '</b><small style="font-size:12px;color:#526077">' + x[2] + '</small></span></label>'; }).join('') +
(h === 'idle' ? '<select data-s-idle aria-label="المدّة" class="u-field" style="width:100%;font-size:16px;min-height:46px;margin-top:8px;border:1px solid #94a3b8;border-radius:12px;padding:0 10px;box-sizing:border-box">' + [[5, '٥ دقايق'], [15, 'ربع ساعة'], [30, 'نصّ ساعة'], [60, 'ساعة']].map(function (x) { return '<option value="' + x[0] + '"' + (C.idle() === x[0] ? ' selected' : '') + '>بعد ' + x[1] + '</option>'; }).join('') + '</select>' : '') + '<div style="font-size:12px;color:#526077;margin-top:6px">وإذا في بيعة أو جرد مفتوح بينطر شوي قبل ما يقفل.</div></div>';
}
var step = C.get() ? 'bio' : 'pin', can = false, miss = false;
function go(st) { step = st; if (st === 'bio') {
bioCan().then(function (y) { can = y; if (!y || (C.get() || {}).bio)
step = 'how'; paint(); });
return;
} paint(); }
function paint(edit) {
var e = C.get(), ed = o.must ? step === 'pin' || !e : edit || !e, T = 'font-size:14px;line-height:1.8;color:#475569;margin:6px 0 10px';
var h = '<div role="dialog" aria-label="رمز فتح التطبيق" style="background:#fff;color:#0f172a;border-radius:16px;padding:16px;max-width:400px;width:100%;box-sizing:border-box;font-family:inherit;margin:auto"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:17px">' + (!o.must ? 'البصمة · الوجه · رمز الفتح' : ed ? 'حطّ رمز لفتح التطبيق' : step === 'bio' ? 'أسرع من الرمز' : 'آخر شي') + '</b>' + (o.must ? '' : '<button type="button" class="u-btn" data-gmt-close aria-label="إغلاق" style="min-width:44px;min-height:44px;border:0;background:none;font-size:18px;cursor:pointer">✕</button>') + '</div>', E = '<div data-s-err role="alert" style="color:#b91c1c;font-size:13px;font-weight:700;min-height:24px;padding-top:6px"></div>';
if (ed)
h += '<div style="' + T + '">بتفتح فيه التطبيق على جهازك بس، وما إله علاقة بكلمة سرّ حسابك. إذا نسيته الإدارة بتعطيك ياه.</div><label style="font-size:14px;font-weight:800">الرمز (٤ أرقام)<input data-s-a type="password" inputmode="numeric" maxlength="4" autocomplete="off" class="u-field" style="' + F + '"></label><label style="font-size:14px;font-weight:800;display:block;margin-top:10px">أعده<input data-s-b type="password" inputmode="numeric" maxlength="4" autocomplete="off" class="u-field" style="' + F + '"></label>' + E + '<button type="button" class="u-btn u-btn--primary" data-s-save style="' + BP + '">احفظ الرمز</button><div data-s-net></div>';
else if (o.must && step === 'bio')
h += '<div style="' + T + '">فيك تفتح التطبيق ب' + bioName() + ' بلا ما تكتب الرمز. الرمز بيضلّ شغّال كمان.</div>' + E + '<button type="button" class="u-btn u-btn--primary" data-s-bio-on style="' + BP + '">فعّل ' + bioName() + '</button>' + (miss ? '<button type="button" class="u-btn" data-s-skip style="' + B + '">كمّل بالرمز اليوم</button>' : '');
else if (o.must)
h += '<div style="' + T + '">الرمز شغّال على هالجهاز. فيك تغيّر أيّ شي بعدين من «إعدادات الحساب».</div>' + hows() + '<button type="button" class="u-btn u-btn--primary" data-s-done style="' + BP + '">تمام</button>';
else
h += '<div style="' + T + '">بيقفل الشاشة بس، وما إله علاقة بكلمة سرّ حسابك. إذا نسيته الإدارة بتعطيك ياه.</div><div style="background:#dcfce7;color:#14532d;border-radius:10px;padding:10px 12px;font-weight:800;font-size:14px">الرمز شغّال على هالجهاز</div><div data-s-bio></div>' + hows() + '<button type="button" class="u-btn u-btn--primary" data-s-lock style="' + BP + '">اقفل هلّق</button><button type="button" class="u-btn" data-s-edit style="' + B + '">غيّر الرمز</button>' + E;
w.innerHTML = h + '</div>';
var s = w.querySelector('[data-s-idle]');
if (s)
s.onchange = function () { C.idle(+s.value); say('انحفظ'); };
[].forEach.call(w.querySelectorAll('[data-s-how]'), function (r) { r.onchange = function () { C.how(r.getAttribute('data-s-how')); if (!o.must) {
C.done();
say('انحفظ');
} paint(); var c = w.querySelector('[data-s-how]:checked'); if (c)
c.focus(); }; });
if (ed)
setTimeout(function () { var a = w.querySelector('[data-s-a]'); if (a)
a.focus(); }, 60);
else if (!o.must)
bioCan().then(function (y) { var x = w.querySelector('[data-s-bio]'); if (y && x)
x.innerHTML = '<button type="button" class="u-btn" data-s-bio-' + (e.bio ? 'off' : 'on') + ' style="' + B + '">' + (e.bio ? 'وقّف ' : 'فعّل ') + bioName() + '</button>'; });
}
function err(t) { var x = w.querySelector('[data-s-err]'); if (x)
x.textContent = t; }
function later() { var x = w.querySelector('[data-s-net]'); if (o.must && x)
x.innerHTML = '<button type="button" class="u-btn" data-s-later style="' + B + '">كمّل شغلك، وبينطلب بعدين</button>'; }
function save(p) {
return __awaiter(this, void 0, void 0, function () {
var r, e_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (busy)
return [2];
busy = true;
err('لحظة…');
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, C.rpc('gmt_pin_set', { p_pin: p })];
case 2:
r = _a.sent();
busy = false;
C.take(r);
C.opened();
say('انحفظ الرمز');
if (o.must)
go('bio');
else {
C.done();
paint();
bioOffer().then(function (y) { if (y && w.isConnected)
paint(); }).catch(function () { });
}
return [3, 4];
case 3:
e_1 = _a.sent();
busy = false;
if (/GMT_LOGIN/.test(e_1.message)) {
err('أكّد كلمة سرّ حسابك مرّة وحدة، وبعدها احفظ');
if (!C.login(function () { save(p); })) {
err('ادخل على حسابك من جديد وجرّب');
later();
}
}
else {
err(e_1.net ? 'لازم نت لحفظ الرمز' : e_1.message);
later();
}
return [3, 4];
case 4: return [2];
}
});
});
}
w.onclick = function (ev) {
return __awaiter(this, void 0, void 0, function () {
var t, A, a, b, bb, bt, e, _5, x;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
t = ev.target.closest('button');
if (!t || busy)
return [2];
A = function (k) { return t.hasAttribute(k); };
if (!A('data-gmt-close')) return [3, 1];
w.remove();
return [3, 13];
case 1:
if (!A('data-s-edit')) return [3, 2];
paint(true);
return [3, 13];
case 2:
if (!A('data-s-lock')) return [3, 3];
w.remove();
C.lockNow();
return [3, 13];
case 3:
if (!A('data-s-save')) return [3, 4];
a = w.querySelector('[data-s-a]').value.replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }), b = w.querySelector('[data-s-b]').value.replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; });
if (!/^[0-9]{4}$/.test(a))
err('الرمز ٤ أرقام بالتمام');
else if (a !== b)
err('الرمزين مو متل بعض');
else if (/^(\d)\1+$/.test(a) || '0123456789'.indexOf(a) >= 0)
err('سهل كتير، اختار غيره');
else
save(a);
return [3, 13];
case 4:
if (!A('data-s-later')) return [3, 5];
w.remove();
return [3, 13];
case 5:
if (!A('data-s-skip')) return [3, 6];
bioLater();
go('how');
return [3, 13];
case 6:
if (!A('data-s-done')) return [3, 7];
C.done();
w.remove();
say('تمام. قفل التطبيق جاهز على هالجهاز');
return [3, 13];
case 7:
if (!A('data-s-bio-on')) return [3, 12];
bb = w.querySelector('[data-s-bio-on]'), bt = bb.textContent;
if (bb.disabled)
return [2];
bb.disabled = true;
bb.textContent = 'عم نستنّى جهازك…';
_a.label = 8;
case 8:
_a.trys.push([8, 10, , 11]);
e = C.get();
return [4, bioAdd(e)];
case 9:
_a.sent();
say('صارت شغّالة على هالجهاز');
if (o.must)
go('how');
else
paint();
return [3, 11];
case 10:
_5 = _a.sent();
if (o.must && !miss) {
miss = true;
paint();
}
else {
bb.disabled = false;
bb.textContent = bt;
}
err('ما تفعّلت. جرّب مرّة تانية، والرمز بيضلّ شغّال');
return [3, 11];
case 11: return [3, 13];
case 12:
if (A('data-s-bio-off')) {
x = C.get();
delete x.bio;
C.put(x);
paint();
}
_a.label = 13;
case 13: return [2];
}
});
});
};
doc.body.appendChild(w);
if (o.must && step === 'bio')
go('bio');
else
paint();
}
g.GMTPin = { cleared: function () { if (ov)
opened(); }, lock: lock, settings: settings, _sha: sha };
})(window);
