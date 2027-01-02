(function (global) {
'use strict';
var SALT = 'gmt::2026::auth';
var CACHE_KEY = 'gmt_auth_cache_v1';
var TTL = 5 * 60 * 1000;
var DEFAULT_PW = '2003';
var KINDS = {
sovereign: { label: 'السيادية (فكّ الأختام · العمليات الخطرة)', local: 'gmt_pw_sovereign', db: 'pw_sovereign', legacy: [DEFAULT_PW] },
store: { label: 'إدارة المتجر الإلكتروني', local: 'gmt_pw_store', db: 'pw_store', legacy: [DEFAULT_PW] },
warranty: { label: 'إدارة الكفالات', local: 'gmt_pw_warranty', db: 'pw_warranty', legacy: [DEFAULT_PW] },
pos: { label: 'أدمن نقاط البيع', local: 'gmt_pw_pos', db: 'admin_password', legacy: [DEFAULT_PW] },
purchase: { label: 'المشتريات — فكّ ختم فاتورة', local: 'gmt_pw_purchase', db: 'pw_purchase', legacy: [DEFAULT_PW] },
backup: { label: 'النسخ الاحتياطي والاستعادة', local: 'gmt_pw_backup', db: 'pw_backup', legacy: [DEFAULT_PW] }
};
var _mem = null;
var _loadedAt = 0;
function db() {
try {
if (global.GMT_DB && global.GMT_DB.MAIN)
return global.GMT_DB.MAIN;
}
catch (e) { }
return null;
}
function sha(text) {
return __awaiter(this, void 0, void 0, function () {
var buf, h, e_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 2, , 3]);
if (!global.crypto || !global.crypto.subtle)
return [2, null];
buf = new TextEncoder().encode(SALT + '|' + text);
return [4, global.crypto.subtle.digest('SHA-256', buf)];
case 1:
h = _a.sent();
return [2, Array.prototype.map.call(new Uint8Array(h), function (b) {
return ('0' + b.toString(16)).slice(-2);
}).join('')];
case 2:
e_1 = _a.sent();
return [2, null];
case 3: return [2];
}
});
});
}
function load(force) {
return __awaiter(this, void 0, void 0, function () {
var raw, c, d, r, rows, map, e_2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!force && _mem && (Date.now() - _loadedAt) < TTL)
return [2, _mem];
try {
raw = localStorage.getItem(CACHE_KEY);
if (!force && raw) {
c = JSON.parse(raw);
if (c && (Date.now() - c.at) < TTL) {
_mem = c.v;
_loadedAt = c.at;
return [2, _mem];
}
}
}
catch (e) { }
d = db();
if (!d) {
_mem = _mem || {};
return [2, _mem];
}
_a.label = 1;
case 1:
_a.trys.push([1, 4, , 5]);
return [4, fetch(d.url + '/rest/v1/gmt_settings?select=key,value&key=not.like.cc_claim*', {
headers: { apikey: d.key, Authorization: 'Bearer ' + d.key }
})];
case 2:
r = _a.sent();
if (!r.ok)
throw new Error('HTTP ' + r.status);
return [4, r.json()];
case 3:
rows = _a.sent();
map = {};
(rows || []).forEach(function (x) { map[x.key] = x.value; });
_mem = map;
_loadedAt = Date.now();
try {
localStorage.setItem(CACHE_KEY, JSON.stringify({ at: _loadedAt, v: map }));
}
catch (e) { }
return [3, 5];
case 4:
e_2 = _a.sent();
_mem = _mem || {};
_loadedAt = Date.now() - TTL + 20000;
return [3, 5];
case 5: return [2, _mem];
}
});
});
}
var TOK = 'gmt_adm_tok';
function token() { try {
return sessionStorage.getItem(TOK) || '';
}
catch (e) {
return '';
} }
function setSess(t) { try {
if (t) {
sessionStorage.setItem('gmt_adm_sess', t);
sessionStorage.setItem('gmt_adm_at', String(Date.now()));
}
else {
sessionStorage.removeItem('gmt_adm_sess');
sessionStorage.removeItem('gmt_adm_at');
}
}
catch (e) { } }
function setToken(t) { try {
if (t)
sessionStorage.setItem(TOK, t);
else
sessionStorage.removeItem(TOK);
}
catch (e) { } }
var NOLOSS = { check: 1, isdefault: 1, login: 1, dev_restore: 1, list: 1 }, _vAt = 0;
function timed(f, url, init, ms) {
var c = new AbortController(), t = setTimeout(function () { c.abort(); }, ms);
return f(url, Object.assign({}, init, { signal: c.signal })).finally(function () { clearTimeout(t); });
}
function serverDown(f, url, init) {
return __awaiter(this, void 0, void 0, function () {
var site, e_3, i, e_4, e_5;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
site = function (n) { return timed(f, 'favicon.ico?net=' + Date.now() + n, { method: 'HEAD', cache: 'no-store' }, 4000); };
return [4, new Promise(function (z) { setTimeout(z, 5000); })];
case 1:
_a.sent();
_a.label = 2;
case 2:
_a.trys.push([2, 4, , 5]);
return [4, site(1)];
case 3:
_a.sent();
return [3, 5];
case 4:
e_3 = _a.sent();
return [2, false];
case 5:
i = 0;
_a.label = 6;
case 6:
if (!(i < 2)) return [3, 11];
_a.label = 7;
case 7:
_a.trys.push([7, 9, , 10]);
return [4, timed(f, url, Object.assign({}, init, { body: JSON.stringify({ a: 'isdefault', kind: 'sovereign' }) }), 10000)];
case 8:
_a.sent();
return [2, false];
case 9:
e_4 = _a.sent();
return [3, 10];
case 10:
i++;
return [3, 6];
case 11:
_a.trys.push([11, 13, , 14]);
return [4, site(2)];
case 12:
_a.sent();
return [2, true];
case 13:
e_5 = _a.sent();
return [2, false];
case 14: return [2];
}
});
});
}
function post(url, init, a) {
return __awaiter(this, void 0, void 0, function () {
var f, B, t0, r, line, e_6, b, e_7;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
f = global.__gmtRealFetch, B = global.GMTBug;
if (!NOLOSS[a] || !f || !B || !B.add)
return [2, fetch(url, init)];
t0 = Date.now(), line = 'POST ' + url;
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, timed(f, url, init, 20000)];
case 2:
r = _a.sent();
return [3, 4];
case 3:
e_6 = _a.sent();
if (global.navigator && navigator.onLine === false)
throw e_6;
B.add('warn', 'شبكة', 'دخول/تحقّق ما وصل (' + a + ')', line + ' · ' + (e_6 && e_6.name === 'AbortError' ? 'مهلة ٢٠ ثانية' : (e_6 && e_6.message) || ''));
if (Date.now() - _vAt > 600e3) {
_vAt = Date.now();
serverDown(f, url, init).then(function (d) { if (d)
B.add('crit', 'خادم الإدارة لا يردّ', 'الموقع بيردّ من هالجهاز وخادم الدخول لأ', line);
else
_vAt = 0; });
}
throw e_6;
case 4:
if (Date.now() - t0 > 8000)
B.add('warn', 'بطء', 'الطلب استغرق ' + ((Date.now() - t0) / 1000).toFixed(1) + ' ثانية', line);
if (!!r.ok) return [3, 9];
b = '';
_a.label = 5;
case 5:
_a.trys.push([5, 7, , 8]);
return [4, r.clone().text()];
case 6:
b = (_a.sent()).slice(0, 300);
return [3, 8];
case 7:
e_7 = _a.sent();
return [3, 8];
case 8:
if (r.status === 401 && /"error"\s*:\s*"auth"/.test(b))
B.add('warn', 'جلسة الإدارة انتهت', 'ادخل الإدارة من جديد (الجلسة ١٢ ساعة)', line);
else
B.add('crit', 'HTTP ' + r.status, b || line, line + '\n' + b);
_a.label = 9;
case 9: return [2, r];
}
});
});
}
var SHARE = { isdefault: 1, dev_restore: 1 }, _shared = {};
function srv(body) {
if (!body || !SHARE[body.a])
return srv0(body);
var k = JSON.stringify(body);
if (_shared[k])
return _shared[k];
var p = _shared[k] = srv0(body), drop = function () { if (_shared[k] === p)
delete _shared[k]; };
p.then(function () { setTimeout(drop, 3000); }, drop);
return p;
}
function srv0(body) {
return __awaiter(this, void 0, void 0, function () {
var d, r, e_8, j, e_9;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
d = db();
if (!d)
throw new Error('إعدادات القاعدة غير متاحة');
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, post(d.url + '/functions/v1/gmt-admin', { method: 'POST', cache: 'no-store',
headers: { apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, body.a)];
case 2:
r = _a.sent();
return [3, 4];
case 3:
e_8 = _a.sent();
throw new Error('الإنترنت ضعيف أو مقطوع — جرّب مرّة تانية');
case 4:
j = null;
_a.label = 5;
case 5:
_a.trys.push([5, 7, , 8]);
return [4, r.json()];
case 6:
j = _a.sent();
return [3, 8];
case 7:
e_9 = _a.sent();
return [3, 8];
case 8:
if (r.status === 401 || (j && j.error === 'auth')) {
setToken('');
setSess('');
throw new Error('انتهت جلسة الإدارة — ادخل الإدارة من جديد');
}
if (r.status === 402)
throw new Error('القاعدة متوقّفة مؤقّتاً من مزوّد الخدمة (تجاوز حدّ الاستخدام) — الإدارة عم تحلّها');
if (!r.ok || !j)
throw new Error('تعذّر الاتصال بالخادم (HTTP ' + r.status + ')');
return [2, j];
}
});
});
}
function needToken() {
return __awaiter(this, void 0, void 0, function () { var t; return __generator(this, function (_a) {
t = token();
if (!t)
throw new Error('ادخل الإدارة باسمك وكلمة سرّك أوّلاً (جلسةٌ جديدة)');
return [2, t];
}); });
}
function check(kind, input) {
return __awaiter(this, void 0, void 0, function () {
var k, pw, loc, r, e_10;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
k = KINDS[kind];
if (!k)
return [2, false];
pw = String(input === null || input === undefined ? '' : input);
loc = null;
try {
loc = localStorage.getItem(k.local);
}
catch (e) { }
if (loc)
return [2, pw === loc];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, srv({ a: 'check', kind: kind, pw: pw })];
case 2:
r = _a.sent();
return [2, !!(r && r.valid)];
case 3:
e_10 = _a.sent();
return [2, false];
case 4: return [2];
}
});
});
}
function isDefault(kind) {
return __awaiter(this, void 0, void 0, function () {
var k, r, e_11;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
k = KINDS[kind];
if (!k)
return [2, false];
try {
if (localStorage.getItem(k.local))
return [2, false];
}
catch (e) { }
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, srv({ a: 'isdefault', kind: kind })];
case 2:
r = _a.sent();
return [2, !!(r && r.isDefault)];
case 3:
e_11 = _a.sent();
return [2, false];
case 4: return [2];
}
});
});
}
function setDb(kind, value) {
return __awaiter(this, void 0, void 0, function () {
var k, r, _a;
var _b;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
k = KINDS[kind];
if (!k)
throw new Error('نوع غير معروف: ' + kind);
_a = srv;
_b = { a: 'setkind', kind: kind, pw: String(value || '') };
return [4, needToken()];
case 1: return [4, _a.apply(void 0, [(_b.token = _c.sent(), _b)])];
case 2:
r = _c.sent();
if (!r.ok)
throw new Error(r.error === 'bad' ? 'كلمة السرّ قصيرة (٤ أحرف على الأقلّ)' : 'تعذّر الحفظ');
try {
localStorage.removeItem(k.local);
}
catch (e) { }
return [2, true];
}
});
});
}
function setLocal(kind, value) {
var k = KINDS[kind];
if (!k)
return false;
try {
if (value)
localStorage.setItem(k.local, value);
else
localStorage.removeItem(k.local);
return true;
}
catch (e) {
return false;
}
}
function accountAdmin() {
try {
if (sessionStorage.getItem('gmt_admin_mode') !== '1')
return '';
var t = token();
if (!t)
return '';
var parts = t.split('.');
if (parts.length !== 3)
return '';
if (!(Number(parts[1]) > Date.now()))
return '';
return decodeURIComponent(escape(atob(parts[0]))) || '';
}
catch (e) {
return '';
}
}
function logAccountPass(kind, title) {
try {
var who = accountAdmin();
var e = { action: 'account_pass', entity: kind, entityName: String(title || kind).replace(/\s+/g, ' ').slice(0, 140), actor: 'الأدمن ' + who };
if (global.GMTOpLog)
global.GMTOpLog.log(e);
else
global.addEventListener('gmt:oplog-ready', function () { try {
global.GMTOpLog.log(e);
}
catch (x) { } }, { once: true });
}
catch (e2) { }
}
function gate(kind, title) {
return __awaiter(this, void 0, void 0, function () {
return __generator(this, function (_a) {
if (accountAdmin()) {
logAccountPass(kind, title);
return [2, true];
}
return [2, ask(kind, title)];
});
});
}
function ask(kind, title) {
return __awaiter(this, void 0, void 0, function () {
var k, pw, ok;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (accountAdmin()) {
logAccountPass(kind, title);
return [2, true];
}
k = KINDS[kind] || { label: kind };
if (!global.GMTAsk) return [3, 2];
return [4, global.GMTAsk.prompt(k.label, {
title: title || '🔒 مطلوب كلمة السرّ',
inputType: 'password', placeholder: '••••',
icon: 'danger', okText: 'دخول'
})];
case 1:
pw = _a.sent();
return [3, 3];
case 2:
pw = global.prompt((title || '🔒 مطلوب كلمة السرّ') + '\n(' + k.label + ')');
_a.label = 3;
case 3:
if (pw === null)
return [2, false];
return [4, check(kind, pw)];
case 4:
ok = _a.sent();
if (!!ok) return [3, 7];
if (!global.GMTAsk) return [3, 6];
return [4, global.GMTAsk.alert('كلمة السرّ غير صحيحة.', { title: '⛔ رُفض', icon: 'danger' })];
case 5:
_a.sent();
return [3, 7];
case 6:
try {
global.alert('⛔ كلمة سر غير صحيحة.');
}
catch (e) { }
_a.label = 7;
case 7: return [2, ok];
}
});
});
}
var ADMIN_KEY = 'admin_accounts';
var ADMIN_ITERS = 120000;
var FAIL_KEY = 'gmt_admin_fails';
function normName(x) {
return String(x == null ? '' : x).normalize('NFKC').replace(/[ً-ٟـ]/g, '')
.replace(/\s+/g, '').toLowerCase();
}
function toHex(u8) { return Array.prototype.map.call(u8, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
function fromHex(h) { var a = new Uint8Array(h.length / 2); for (var i = 0; i < a.length; i++)
a[i] = parseInt(h.substr(i * 2, 2), 16); return a; }
function pbkdf2(pw, saltHex, iters) {
return __awaiter(this, void 0, void 0, function () {
var key, bits;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!global.crypto || !global.crypto.subtle)
throw new Error('المتصفّح لا يدعم التشفير — افتح النظام عبر https');
return [4, global.crypto.subtle.importKey('raw', new TextEncoder().encode(String(pw)), 'PBKDF2', false, ['deriveBits'])];
case 1:
key = _a.sent();
return [4, global.crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations: iters }, key, 256)];
case 2:
bits = _a.sent();
return [2, toHex(new Uint8Array(bits))];
}
});
});
}
function makeAccount(name, pw, by) {
return __awaiter(this, void 0, void 0, function () {
var salt;
var _a;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
salt = toHex(global.crypto.getRandomValues(new Uint8Array(16)));
_a = { n: String(name).trim(), k: normName(name), s: salt, i: ADMIN_ITERS };
return [4, pbkdf2(pw, salt, ADMIN_ITERS)];
case 1: return [2, (_a.h = _b.sent(), _a.at = new Date().toISOString(), _a.by = by || '', _a)];
}
});
});
}
function same(a, b) { if (a.length !== b.length)
return false; var d = 0; for (var i = 0; i < a.length; i++)
d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
function restHeaders(d, extra) {
return Object.assign({ apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json' }, extra || {});
}
function verify(acc, pw) {
return __awaiter(this, void 0, void 0, function () {
var _a, e_12;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
_b.trys.push([0, 2, , 3]);
_a = same;
return [4, pbkdf2(pw, acc.s, acc.i || ADMIN_ITERS)];
case 1: return [2, _a.apply(void 0, [_b.sent(), String(acc.h)])];
case 2:
e_12 = _b.sent();
return [2, false];
case 3: return [2];
}
});
});
}
function lockLeft() {
try {
var o = JSON.parse(sessionStorage.getItem(FAIL_KEY) || 'null');
if (o && o.until > Date.now())
return Math.ceil((o.until - Date.now()) / 1000);
}
catch (e) { }
return 0;
}
function failed() {
try {
var o = JSON.parse(sessionStorage.getItem(FAIL_KEY) || 'null') || { n: 0, until: 0 };
o.n++;
if (o.n >= 4)
o.until = Date.now() + Math.min(60000, 2000 * Math.pow(2, o.n - 4));
sessionStorage.setItem(FAIL_KEY, JSON.stringify(o));
}
catch (e) { }
}
function okReset() { try {
sessionStorage.removeItem(FAIL_KEY);
}
catch (e) { } }
function badName(n) {
n = String(n || '').trim();
if (n.length < 2)
return 'اكتب اسم المستخدم (حرفان على الأقل)';
if (n.length > 40)
return 'اسم المستخدم طويل (٤٠ حرفاً كحدّ أقصى)';
return '';
}
function auditEvent(action, name, throttled) {
var e = { action: action, entity: 'admin_accounts', entityName: name };
if (action === 'admin_login' || (action === 'admin_add' && /أوّل حساب/.test(name)))
e.actor = 'الأدمن ' + String(name).replace(/ \(أوّل حساب\)$/, '');
function go() { try {
if (throttled)
global.GMTOpLog.logThrottled('adminfail', e, 30000);
else
global.GMTOpLog.log(e);
}
catch (x) { } }
try {
if (global.GMTOpLog)
go();
else
global.addEventListener('gmt:oplog-ready', go, { once: true });
}
catch (x) { }
}
function adminCheck(name, pw, bootstrap) {
return __awaiter(this, void 0, void 0, function () {
var e0, wait, r, e_13, cur;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
e0 = badName(name);
if (e0)
return [2, { error: e0 }];
pw = String(pw == null ? '' : pw);
if (!pw)
return [2, { error: 'اكتب كلمة السرّ' }];
wait = lockLeft();
if (wait)
return [2, { error: 'محاولات كثيرة — انتظر ' + wait + ' ثانية ثمّ أعد المحاولة', field: 'pw' }];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, srv({ a: 'login', name: String(name).trim(), pw: pw, bootstrap: !!bootstrap })];
case 2:
r = _a.sent();
return [3, 4];
case 3:
e_13 = _a.sent();
return [2, { net: true, error: (e_13 && e_13.message) || 'تعذّر الاتصال بالقاعدة' }];
case 4:
if (r.none && !bootstrap)
return [2, { ok: false, none: true }];
if (!r.valid) {
failed();
if (r.none)
return [2, { error: 'لا يوجد حساب أدمن بعد. أوّل حساب يُنشأ بكلمة السرّ السيادية الحالية — وهي غير صحيحة.', field: 'pw', clear: true }];
if (r.known || bootstrap)
auditEvent('admin_login_fail', name, true);
return [2, { ok: false, known: !!r.known, error: 'اسم المستخدم أو كلمة السرّ غير صحيحة', field: 'pw', clear: true }];
}
okReset();
cur = '';
try {
cur = global.GMTRole && GMTRole.isAdmin && GMTRole.isAdmin() ? GMTRole.name() : '';
}
catch (e) { }
if (bootstrap || !cur || normName(cur) === normName(r.name)) {
setToken(r.token);
setSess(r.sess);
}
if (r.created) {
auditEvent('admin_add', r.name + ' (أوّل حساب)');
return [2, { ok: true, name: r.name, created: true }];
}
return [2, { ok: true, name: r.name }];
}
});
});
}
function adminLogin(whatFor) {
return __awaiter(this, void 0, void 0, function () {
var msg, n, p, rr, last, res;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
msg = (whatFor ? whatFor + ' — ' : '') + 'للأدمن فقط. اكتب اسم المستخدم وكلمة السرّ.';
if (!(!global.GMTAsk || !global.GMTAsk.form)) return [3, 2];
n = global.prompt(msg + '\n(اسم المستخدم)');
if (n === null)
return [2, null];
p = global.prompt('كلمة السرّ');
if (p === null)
return [2, null];
return [4, adminCheck(n, p, true)];
case 1:
rr = _a.sent();
if (rr.ok) {
try {
global.GMTRole && global.GMTRole.grant(rr.name);
}
catch (e) { }
return [2, rr.name];
}
try {
global.alert(rr.error || 'رُفض');
}
catch (e) { }
return [2, null];
case 2:
last = '';
try {
last = localStorage.getItem('gmt_admin_last') || '';
}
catch (e) { }
return [4, global.GMTAsk.form(msg, {
title: 'دخول الإدارة', icon: 'danger', okText: 'دخول',
fields: [
{ k: 'name', label: 'اسم المستخدم', value: last, placeholder: 'اسمك كما سُجّل', autocomplete: 'username' },
{ k: 'pw', label: 'كلمة السرّ', type: 'password', placeholder: '••••', dir: 'ltr', autocomplete: 'current-password' }
],
submit: function (v) {
return __awaiter(this, void 0, void 0, function () {
var r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, adminCheck(v.name, v.pw, true)];
case 1:
r = _a.sent();
if (r.ok) {
try {
if (global.GMTAccount && GMTAccount.inboxReg)
GMTAccount.inboxReg({ via: 'admin', name: r.name || v.name, pw: v.pw });
}
catch (_) { }
return [2, { result: r }];
}
return [2, { error: r.error || 'رُفض', field: r.field || 'name', clear: r.clear }];
}
});
});
}
})];
case 3:
res = _a.sent();
if (!res || !res.ok)
return [2, null];
auditEvent('admin_login', res.name);
try {
localStorage.setItem('gmt_admin_last', res.name);
}
catch (e) { }
try {
if (global.GMTRole && global.GMTRole.grant)
global.GMTRole.grant(res.name);
else
sessionStorage.setItem('gmt_admin_mode', '1');
}
catch (e) { }
try {
if (global.GMTAccount && global.GMTAccount.saved)
global.GMTAccount.saved.noteAdmin(res.name);
}
catch (e) { }
if (res.created) {
try {
if (global.GMTAsk)
global.GMTAsk.alert('أُنشئ حساب الأدمن «' + res.name + '». من الآن تدخل الإدارة باسمك وكلمة سرّك (من نموذج الدخول العادي أو «دخول الإدارة»).' +
'\n\nكلمة السرّ السيادية لم تعد تفتح وضع الإدارة — تبقى لفكّ الأختام وما شابه.', { title: 'تمّ', icon: 'info' });
}
catch (e) { }
}
return [2, res.name];
}
});
});
}
var DEV_KEY = 'admin_device_';
var LS_DEV = 'gmt_admin_device_v1';
var LS_DEVS = 'gmt_admin_devices_v2';
function devAll() {
var out = [];
try {
var a = JSON.parse(localStorage.getItem(LS_DEVS) || '[]');
if (Array.isArray(a))
a.forEach(function (o) { if (o && o.id && o.t && o.k)
out.push(o); });
}
catch (e) { }
try {
var o1 = JSON.parse(localStorage.getItem(LS_DEV) || 'null');
if (o1 && o1.id && o1.t && o1.k && !out.some(function (x) { return x.k === o1.k; }))
out.push(o1);
}
catch (e) { }
return out;
}
function devWrite(list) {
localStorage.setItem(LS_DEVS, JSON.stringify(list));
try {
localStorage.removeItem(LS_DEV);
}
catch (e) { }
}
function devLocal(k) {
var all = devAll();
if (k == null)
return all[0] || null;
for (var i = 0; i < all.length; i++)
if (all[i].k === k)
return all[i];
return null;
}
function rememberDevice(name) {
return __awaiter(this, void 0, void 0, function () {
var me, k, old, r, _a, keep, e_14, _1;
var _b;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
needAdmin();
me = '';
try {
me = global.GMTRole.name ? global.GMTRole.name() : '';
}
catch (e) { }
k = normName(name || me);
if (!k || (me && normName(me) !== k))
throw new Error('لا يُحفَظ على الجهاز إلّا حساب الأدمن الداخل الآن');
old = devLocal(k);
_a = srv;
_b = { a: 'dev_remember' };
return [4, needToken()];
case 1: return [4, _a.apply(void 0, [(_b.token = _c.sent(), _b.old = old ? old.id : '', _b.ua = String((global.navigator && navigator.userAgent) || '').slice(0, 120), _b)])];
case 2:
r = _c.sent();
if (!r.ok || !r.id || !r.t)
throw new Error('تعذّر حفظ تذكّر الجهاز');
_c.label = 3;
case 3:
_c.trys.push([3, 4, , 9]);
keep = devAll().filter(function (x) { return x.k !== r.k; });
keep.unshift({ id: r.id, t: r.t, k: r.k, n: r.n, at: r.at });
devWrite(keep);
return [3, 9];
case 4:
e_14 = _c.sent();
_c.label = 5;
case 5:
_c.trys.push([5, 7, , 8]);
return [4, srv({ a: 'dev_forget', id: r.id, t: r.t })];
case 6:
_c.sent();
return [3, 8];
case 7:
_1 = _c.sent();
return [3, 8];
case 8: throw new Error('تخزين الجهاز محجوب — لا يمكن التذكّر');
case 9:
auditEvent('admin_device_remember', r.n);
return [2, { name: r.n }];
}
});
});
}
var _restoring = {};
function restoreDevice(k) {
var loc = devLocal(k == null ? null : k);
var rk = loc ? loc.k : '_none';
if (_restoring[rk])
return _restoring[rk];
_restoring[rk] = (function () {
return __awaiter(this, void 0, void 0, function () {
var r, e_15;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!loc)
return [2, { ok: false, none: true }];
try {
if (global.GMTRole && global.GMTRole.isAdmin && global.GMTRole.isAdmin() && normName(global.GMTRole.name()) === loc.k && token())
return [2, { ok: true, name: global.GMTRole.name() }];
}
catch (e) { }
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, srv({ a: 'dev_restore', id: loc.id, t: loc.t, k: loc.k })];
case 2:
r = _a.sent();
return [3, 4];
case 3:
e_15 = _a.sent();
return [2, { ok: false, offline: true, error: (e_15 && e_15.message) || 'لا اتصال' }];
case 4:
if (!r.valid) {
try {
devWrite(devAll().filter(function (x) { return x.k !== loc.k; }));
}
catch (e) { }
return [2, { ok: false, gone: true }];
}
setToken(r.token);
setSess(r.sess);
try {
if (global.GMTRole && global.GMTRole.grant)
global.GMTRole.grant(r.name);
else {
sessionStorage.setItem('gmt_admin_mode', '1');
sessionStorage.setItem('gmt_admin_name', r.name);
}
}
catch (e) { }
try {
localStorage.setItem('gmt_admin_last', r.name);
}
catch (e) { }
return [2, { ok: true, name: r.name }];
}
});
});
})().finally(function () { delete _restoring[rk]; });
return _restoring[rk];
}
var RENEW_MS = 10 * 3600e3, _rnAt = 0;
function renewSession() {
return __awaiter(this, void 0, void 0, function () {
var me, at, has, loc, r, e_16;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
me = '', at = 0, has = '';
try {
if (!global.GMTRole || !GMTRole.isAdmin())
return [2, false];
me = normName(GMTRole.name());
has = sessionStorage.getItem('gmt_adm_sess') || '';
at = +sessionStorage.getItem('gmt_adm_at') || 0;
}
catch (e) {
return [2, false];
}
if (!me || (global.navigator && navigator.onLine === false) || (has && at && Date.now() - at < RENEW_MS) || Date.now() - _rnAt < 600e3)
return [2, false];
loc = devLocal(me);
if (!loc)
return [2, false];
_rnAt = Date.now();
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, srv({ a: 'dev_restore', id: loc.id, t: loc.t, k: loc.k })];
case 2:
r = _a.sent();
if (!r.valid || !GMTRole.isAdmin() || normName(GMTRole.name()) !== normName(r.name))
return [2, false];
setToken(r.token);
setSess(r.sess);
return [2, true];
case 3:
e_16 = _a.sent();
return [2, false];
case 4: return [2];
}
});
});
}
try {
global.addEventListener('load', function () { setTimeout(renewSession, 6000); });
global.document.addEventListener('visibilitychange', function () { if (!global.document.hidden)
renewSession(); });
setInterval(renewSession, 900e3);
}
catch (e) { }
function forgetDevice(k) {
return __awaiter(this, void 0, void 0, function () {
var all, gone, i, e_17;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
all = devAll(), gone = all.filter(function (x) { return k == null || x.k === k; });
if (!gone.length)
return [2, true];
try {
devWrite(all.filter(function (x) { return !(k == null || x.k === k); }));
}
catch (e) { }
i = 0;
_a.label = 1;
case 1:
if (!(i < gone.length)) return [3, 6];
_a.label = 2;
case 2:
_a.trys.push([2, 4, , 5]);
return [4, srv({ a: 'dev_forget', id: gone[i].id, t: gone[i].t })];
case 3:
_a.sent();
return [3, 5];
case 4:
e_17 = _a.sent();
return [3, 5];
case 5:
i++;
return [3, 1];
case 6:
gone.forEach(function (x) { auditEvent('admin_device_forget', x.n); });
return [2, true];
}
});
});
}
function rememberedDevice(k) { var o = devLocal(k == null ? null : k); return o ? { name: o.n, k: o.k, at: o.at || '' } : null; }
function rememberedAll() { return devAll().map(function (o) { return { name: o.n, k: o.k, at: o.at || '' }; }); }
function listAdmins() {
return __awaiter(this, void 0, void 0, function () {
var r, _a;
var _b;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
_a = srv;
_b = { a: 'list' };
return [4, needToken()];
case 1: return [4, _a.apply(void 0, [(_b.token = _c.sent(), _b)])];
case 2:
r = _c.sent();
return [2, r.list || []];
}
});
});
}
function needAdmin() {
if (!global.GMTRole || !global.GMTRole.isAdmin || !global.GMTRole.isAdmin())
throw new Error('إدارة الحسابات للأدمن وحده — ادخل بحسابك أوّلاً');
}
function pwProblem(pw) {
pw = String(pw || '');
if (pw.length < 4)
return 'كلمة السرّ قصيرة جداً (٤ أحرف على الأقلّ)';
return '';
}
var ERR = { exists: 'هذا الاسم موجود', missing: 'الحساب غير موجود', self: 'لا تحذف حسابك أنت — اطلب من أدمنٍ آخر', last: 'هذا آخر حساب أدمن — لا يُحذف', bad: 'بيانات غير صالحة' };
function adminOp(body) {
return __awaiter(this, void 0, void 0, function () {
var r, _a, _b, _c;
var _d;
return __generator(this, function (_e) {
switch (_e.label) {
case 0:
_a = srv;
_c = (_b = Object).assign;
_d = {};
return [4, needToken()];
case 1: return [4, _a.apply(void 0, [_c.apply(_b, [(_d.token = _e.sent(), _d), body])])];
case 2:
r = _e.sent();
if (!r.ok)
throw new Error(ERR[r.error] || 'تعذّر الحفظ');
return [2, r];
}
});
});
}
function addAdmin(name, pw) {
return __awaiter(this, void 0, void 0, function () {
var e0;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
needAdmin();
e0 = badName(name) || pwProblem(pw);
if (e0)
throw new Error(e0);
return [4, adminOp({ a: 'add', name: String(name).trim(), pw: pw })];
case 1:
_a.sent();
auditEvent('admin_add', String(name).trim());
return [2, true];
}
});
});
}
function setAdminPassword(name, pw) {
return __awaiter(this, void 0, void 0, function () {
var e0;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
needAdmin();
e0 = pwProblem(pw);
if (e0)
throw new Error(e0);
return [4, adminOp({ a: 'setpw', name: name, pw: pw })];
case 1:
_a.sent();
auditEvent('admin_pw', name);
return [2, true];
}
});
});
}
function removeAdmin(name) {
return __awaiter(this, void 0, void 0, function () {
var me, r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
needAdmin();
me = '';
try {
me = global.GMTRole.name ? global.GMTRole.name() : '';
}
catch (e) { }
if (normName(me) === normName(name))
throw new Error(ERR.self);
return [4, adminOp({ a: 'remove', name: name })];
case 1:
r = _a.sent();
auditEvent('admin_remove', r.name || name);
return [2, true];
}
});
});
}
global.GMTAuth = {
DEFAULT: DEFAULT_PW,
KINDS: KINDS, check: check, ask: ask, gate: gate, accountAdmin: accountAdmin, isDefault: isDefault,
setDb: setDb, setLocal: setLocal, load: load, sha: sha,
admin: {
login: adminLogin,
tryLogin: function (name, pw) { return adminCheck(name, pw, false); },
list: listAdmins, add: addAdmin, setPassword: setAdminPassword, remove: removeAdmin,
rememberDevice: rememberDevice, restoreDevice: restoreDevice, forgetDevice: forgetDevice, remembered: rememberedDevice, rememberedAll: rememberedAll,
normalize: normName, _audit: auditEvent, token: token, clearToken: function () { setToken(''); setSess(''); }
}
};
}(typeof window !== 'undefined' ? window : this));
