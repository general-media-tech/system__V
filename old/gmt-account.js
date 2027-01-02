(function (global) {
'use strict';
if (global.GMTAccount)
return;
var OPEN_DEVICE = 'OPEN-ANY-DEVICE';
var LS_BRANCHES = 'gmt_branches_cache_v1';
function lsGet(k, d) { try {
var v = localStorage.getItem(k);
return v == null ? d : v;
}
catch (_) {
return d;
} }
function lsSet(k, v) { try {
localStorage.setItem(k, v);
}
catch (_) { } }
function inboxReg(body) {
try {
sessionStorage.setItem('gmt_pin_fresh', '1');
}
catch (_) { }
try {
var d = global.GMT_DB && global.GMT_DB.MAIN;
if (!d || !d.url)
return Promise.resolve(null);
return fetch(d.url + '/functions/v1/notify-inbox', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: d.key, Authorization: 'Bearer ' + d.key },
body: JSON.stringify(Object.assign({ action: 'register' }, body)) }).then(function (r) { return r.json(); }).then(function (j) {
if (j && j.ok && j.token) {
lsSet('gmt_inbox_token', j.token);
lsSet('gmt_inbox_rcpt', j.recipient || '');
try {
document.dispatchEvent(new CustomEvent('gmt:inbox-ready'));
}
catch (_) { }
}
return j;
}).catch(function () { return null; });
}
catch (_) {
return Promise.resolve(null);
}
}
function db() {
try {
if (global.GMT_DB && GMT_DB.MAIN && GMT_DB.MAIN.url)
return GMT_DB.MAIN;
}
catch (_) { }
if (global.SUPABASE_URL && global.SUPABASE_KEY)
return { url: global.SUPABASE_URL, key: global.SUPABASE_KEY };
try {
if (global.CONFIG && CONFIG.SUPABASE_URL)
return { url: CONFIG.SUPABASE_URL, key: CONFIG.SUPABASE_KEY || CONFIG.SUPABASE_ANON_KEY };
}
catch (_) { }
try {
if (typeof CONFIG !== 'undefined' && CONFIG && CONFIG.SUPABASE_URL)
return { url: CONFIG.SUPABASE_URL, key: CONFIG.SUPABASE_KEY || CONFIG.SUPABASE_ANON_KEY || CONFIG.KEY };
}
catch (_) { }
try {
if (typeof SUPABASE_URL !== 'undefined' && typeof SUPABASE_KEY !== 'undefined' && SUPABASE_URL)
return { url: SUPABASE_URL, key: SUPABASE_KEY };
}
catch (_) { }
try {
var u = localStorage.getItem('inv_url'), k = localStorage.getItem('inv_key');
if (u && k)
return { url: u, key: k };
}
catch (_) { }
return null;
}
function rest(method, path, body, prefer, quiet) {
return __awaiter(this, void 0, void 0, function () {
var d, h, res, e_1, why, _1, t;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
d = db();
if (!d)
throw new Error('إعدادات قاعدة البيانات غير محمّلة في هذه الصفحة');
h = { apikey: d.key, Authorization: 'Bearer ' + d.key };
if (body != null)
h['Content-Type'] = 'application/json';
if (prefer)
h.Prefer = prefer;
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, (quiet && global.__gmtRealFetch || fetch)(d.url + path, Object.assign({ method: method, headers: h, body: body == null ? undefined : JSON.stringify(body) }, quiet && global.AbortSignal && AbortSignal.timeout ? { signal: AbortSignal.timeout(20000) } : {}))];
case 2:
res = _a.sent();
return [3, 4];
case 3:
e_1 = _a.sent();
throw new Error('لا اتصال بالإنترنت أو بقاعدة البيانات الآن');
case 4:
if (!!res.ok) return [3, 9];
why = '';
_a.label = 5;
case 5:
_a.trys.push([5, 7, , 8]);
return [4, res.json()];
case 6:
why = (_a.sent()).message || '';
return [3, 8];
case 7:
_1 = _a.sent();
return [3, 8];
case 8:
if (res.status === 402 || /restricted|exceed_.*quota/i.test(why))
why = 'القاعدة متوقّفة مؤقّتاً من مزوّد الخدمة (تجاوز حدّ الاستخدام) — الإدارة عم تحلّها · طلبات المتجر محفوظة ورح تنسجّل لحالها';
throw new Error(why || ('HTTP ' + res.status));
case 9:
if (res.status === 204)
return [2, null];
return [4, res.text()];
case 10:
t = _a.sent();
return [2, t ? JSON.parse(t) : null];
}
});
});
}
function b64(str) {
return btoa(encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, function (_, p) { return String.fromCharCode('0x' + p); }));
}
function session() { try {
return JSON.parse(lsGet('gmt_session', 'null')) || null;
}
catch (_) {
return null;
} }
function isAdmin() {
try {
if (global.GMTRole && GMTRole.isAdmin)
return !!GMTRole.isAdmin();
}
catch (_) { }
try {
return sessionStorage.getItem('gmt_admin_mode') === '1';
}
catch (_) {
return false;
}
}
function setSession(u, br) {
var s = { id: u.id, username: u.username, display_name: u.display_name || u.username,
branch_key: br.key, branch_name: br.name || br.key, device_id: null,
pending: u.approved === false };
lsSet('gmt_session', JSON.stringify(s));
lsSet('gmt_pending_' + u.id, s.pending ? '1' : '0');
lsSet('gmt_branch', br.key);
return s;
}
function branches() {
return __awaiter(this, void 0, void 0, function () {
var rows, list, e_2, c;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 2, , 3]);
return [4, rest('GET', '/rest/v1/inv_columns?select=key_name,display_name,icon&is_branch=eq.true')];
case 1:
rows = _a.sent();
list = (rows || []).map(function (r) { return { key: r.key_name, name: r.display_name || r.key_name, icon: r.icon || '' }; });
if (global.GMTTransit && GMTTransit.filterOut)
list = GMTTransit.filterOut(list, function (b) { return b.key; });
if (list.length)
lsSet(LS_BRANCHES, JSON.stringify(list));
return [2, list];
case 2:
e_2 = _a.sent();
try {
c = JSON.parse(lsGet(LS_BRANCHES, '[]'));
if (c.length)
return [2, c];
}
catch (_) { }
throw e_2;
case 3: return [2];
}
});
});
}
function cleanUser(u) { return String(u || '').trim().toLowerCase().replace(/\s+/g, ''); }
function signup(o) {
return __awaiter(this, void 0, void 0, function () {
var name, user, pw, ex, newRow, made, viaKey, e1_1, row, back, _2, s, _3;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
name = String(o.display_name || '').trim(), user = cleanUser(o.username), pw = String(o.password || '');
if (!o.branch || !o.branch.key)
throw new Error('اختر فرعك أوّلاً');
if (global.GMTTransit && GMTTransit.is && GMTTransit.is(o.branch.key))
throw new Error('هذا موقعُ بضاعةٍ في الطريق لا نقطةَ بيع');
if (!name)
throw new Error('اكتب اسمك كما سيظهر على الفاتورة');
if (!/^[a-z0-9._-]{3,24}$/.test(user))
throw new Error('اسم المستخدم: من ٣ إلى ٢٤ حرفاً إنجليزياً أو رقماً، بلا مسافات');
if (pw.length < 4)
throw new Error('كلمة السرّ: ٤ أحرف على الأقلّ');
if (o.password2 != null && o.password2 !== pw)
throw new Error('كلمتا السرّ غير متطابقتين');
return [4, rest('GET', '/rest/v1/gmt_users?username=eq.' + encodeURIComponent(user) +
'&branch_key=eq.' + encodeURIComponent(o.branch.key) + '&select=id')];
case 1:
ex = _a.sent();
if (ex && ex.length)
throw new Error('اسم المستخدم «' + user + '» مستعمل في هذا الفرع — اختر غيره');
newRow = { display_name: name, username: user, password_hash: GMTPw.PLACEHOLDER,
branch_key: o.branch.key, is_active: true, last_device_id: OPEN_DEVICE, approved: false };
viaKey = false;
_a.label = 2;
case 2:
_a.trys.push([2, 4, , 6]);
return [4, rest('POST', '/rest/v1/gmt_users', newRow, 'return=representation')];
case 3:
made = _a.sent();
return [3, 6];
case 4:
e1_1 = _a.sent();
if (!/approved/i.test(String(e1_1 && e1_1.message)))
throw e1_1;
delete newRow.approved;
viaKey = true;
return [4, rest('POST', '/rest/v1/gmt_users', newRow, 'return=representation')];
case 5:
made = _a.sent();
return [3, 6];
case 6:
row = Array.isArray(made) ? made[0] : made;
if (!(!row || row.id == null)) return [3, 8];
return [4, rest('GET', '/rest/v1/gmt_users?username=eq.' + encodeURIComponent(user) +
'&branch_key=eq.' + encodeURIComponent(o.branch.key) + '&select=*')];
case 7:
back = _a.sent();
row = back && back[0];
_a.label = 8;
case 8:
if (!row)
throw new Error('أُرسل الحساب لكن تعذّرت قراءته — جرّب تسجيل الدخول');
return [4, GMTPw.set(row.id, pw)];
case 9:
_a.sent();
if (!viaKey) return [3, 13];
_a.label = 10;
case 10:
_a.trys.push([10, 12, , 13]);
return [4, setKey('user_pending_' + row.id, true)];
case 11:
_a.sent();
return [3, 13];
case 12:
_2 = _a.sent();
return [3, 13];
case 13:
row.approved = false;
s = setSession(row, o.branch);
try {
document.dispatchEvent(new CustomEvent('gmt:approval', { detail: { pending: true } }));
}
catch (_) { }
notifyNewAccount(row, o.branch, o.center);
if (!o.center) return [3, 17];
s.center_name = String(o.center).trim();
lsSet('gmt_session', JSON.stringify(s));
lsSet('gmt_profile_' + row.id, JSON.stringify({ center: s.center_name }));
_a.label = 14;
case 14:
_a.trys.push([14, 16, , 17]);
return [4, saveProfile(row.id, { center: s.center_name })];
case 15:
_a.sent();
return [3, 17];
case 16:
_3 = _a.sent();
return [3, 17];
case 17: return [2, s];
}
});
});
}
function notifyNewAccount(row, br, center) {
try {
var T = global.GMT_TELEGRAM;
if (!T || !T.token || !T.chat)
return;
var h = function (x) { return String(x == null ? '' : x).replace(/[<>&]/g, function (ch) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;' }[ch]; }); };
var ua = (navigator.userAgent || '').replace(/\s+/g, ' ').slice(0, 140);
var text = '<b>🆕 حساب جديد — GMT</b>\n' +
'<b>الاسم:</b> ' + h(row.display_name) + '\n' +
'<b>المستخدم:</b> <code>' + h(row.username) + '</code>\n' +
'<b>الفرع:</b> ' + h(br.name || br.key) + '\n' +
(center ? '<b>المركز:</b> ' + h(center) + '\n' : '') +
'<b>الجهاز:</b> ' + h(ua) + '\n' +
'<b>التوقيت:</b> ' + h(new Date().toLocaleString('ar-SY')) + '\n' +
'━━━━━━━━━━━━━━━\n⏳ <b>بانتظار موافقتك</b> — يتصفّح فقط حتى توافق من «الأمان والمستخدمون».';
var ctrl = global.AbortController ? new AbortController() : null;
var t = setTimeout(function () { try {
ctrl && ctrl.abort();
}
catch (_) { } }, 6000);
fetch('https://api.telegram.org/bot' + T.token + '/sendMessage', {
method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl ? ctrl.signal : undefined,
body: JSON.stringify({ chat_id: T.chat, text: text, parse_mode: 'HTML' })
}).then(function () { clearTimeout(t); }, function () { clearTimeout(t); });
}
catch (_) { }
}
function branchByKey(key) {
var list = [];
try {
list = JSON.parse(lsGet(LS_BRANCHES, '[]')) || [];
}
catch (_) { }
for (var i = 0; i < list.length; i++)
if (list[i] && list[i].key === key)
return list[i];
return null;
}
function login(o) {
return __awaiter(this, void 0, void 0, function () {
var user, pw, adminKnown, adminNet, ad, ares, re_1, e_3, q, rows, okPw, ri, live, _4, err, u, _5, sess, pr, _6;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
user = cleanUser(o.username), pw = String(o.password || '');
if (!user || !pw)
throw new Error('اكتب اسم المستخدم وكلمة السرّ');
adminKnown = false, adminNet = '';
_a.label = 1;
case 1:
_a.trys.push([1, 9, , 10]);
if (!(global.GMTAuth && GMTAuth.admin && GMTAuth.admin.tryLogin)) return [3, 8];
return [4, GMTAuth.admin.tryLogin(user, pw)];
case 2:
ad = _a.sent();
if (!(ad && ad.ok)) return [3, 7];
try {
if (global.GMTRole && GMTRole.grant)
GMTRole.grant(ad.name);
}
catch (_) { }
try {
if (global.GMTAuth && GMTAuth.admin && GMTAuth.admin._audit)
GMTAuth.admin._audit('admin_login', ad.name);
}
catch (_) { }
noteAdmin(ad.name);
inboxReg({ via: 'admin', name: ad.name, pw: pw });
ares = { admin: true, name: ad.name };
if (!o.remember) return [3, 6];
_a.label = 3;
case 3:
_a.trys.push([3, 5, , 6]);
return [4, GMTAuth.admin.rememberDevice(ad.name)];
case 4:
_a.sent();
ares.remembered = true;
return [3, 6];
case 5:
re_1 = _a.sent();
ares.rememberError = (re_1 && re_1.message) || 'تعذّر تذكّر الجهاز';
return [3, 6];
case 6: return [2, ares];
case 7:
if (ad && ad.known) {
try {
if (GMTAuth.admin._audit)
GMTAuth.admin._audit('admin_login_fail', user, true);
}
catch (_) { }
}
adminKnown = !!(ad && ad.known);
if (ad && ad.net)
adminNet = ad.error;
if (ad && ad.error && !ad.known && /محاولات كثيرة/.test(ad.error))
throw new Error(ad.error);
_a.label = 8;
case 8: return [3, 10];
case 9:
e_3 = _a.sent();
if (e_3 && /محاولات كثيرة/.test(e_3.message || ''))
throw e_3;
return [3, 10];
case 10:
q = '/rest/v1/gmt_users?username=eq.' + encodeURIComponent(user) +
(o.branch && o.branch.key ? '&branch_key=eq.' + encodeURIComponent(o.branch.key) : '') + '&select=*';
return [4, rest('GET', q)];
case 11:
rows = _a.sent();
if (!rows || !rows.length) {
if (adminNet)
throw new Error(adminNet);
if (adminKnown)
throw new Error('كلمة السرّ غير صحيحة');
throw new Error(o.branch && o.branch.key ? 'اسم المستخدم غير موجود في هذا الفرع' : 'اسم المستخدم غير موجود — تأكّد منه أو أنشئ حساباً');
}
okPw = [];
ri = 0;
_a.label = 12;
case 12:
if (!(ri < rows.length)) return [3, 15];
return [4, GMTPw.check(rows[ri], pw)];
case 13:
if (_a.sent())
okPw.push(rows[ri]);
_a.label = 14;
case 14:
ri++;
return [3, 12];
case 15:
if (!okPw.length)
throw new Error('كلمة السرّ غير صحيحة');
live = okPw.filter(function (r) { return r.is_active !== false; });
if (!live.length)
throw new Error('هذا الحساب موقوف — تواصل مع الإدارة');
if (!(live.length > 1)) return [3, 20];
if (!!branchByKey(live[0].branch_key)) return [3, 19];
_a.label = 16;
case 16:
_a.trys.push([16, 18, , 19]);
return [4, branches()];
case 17:
_a.sent();
return [3, 19];
case 18:
_4 = _a.sent();
return [3, 19];
case 19:
err = new Error('هذا الاسم موجود في أكثر من فرع — اختر فرعك');
err.code = 'pick';
err.branches = live.map(function (r) { return branchByKey(r.branch_key) || { key: r.branch_key, name: r.branch_key }; });
throw err;
case 20:
u = live[0];
if (!(!o.branch || !o.branch.key)) return [3, 25];
o.branch = branchByKey(u.branch_key);
if (!!o.branch) return [3, 25];
_a.label = 21;
case 21:
_a.trys.push([21, 23, , 24]);
return [4, branches()];
case 22:
_a.sent();
return [3, 24];
case 23:
_5 = _a.sent();
return [3, 24];
case 24:
o.branch = branchByKey(u.branch_key) || { key: u.branch_key, name: u.branch_key };
_a.label = 25;
case 25:
if (u.last_device_id && u.last_device_id !== OPEN_DEVICE)
return [2, { needPos: true, user: u }];
sess = setSession(u, o.branch);
inboxReg({ via: 'user', user_id: u.id, pw: pw });
try {
document.dispatchEvent(new CustomEvent('gmt:approval', { detail: { pending: !!sess.pending } }));
}
catch (_) { }
_a.label = 26;
case 26:
_a.trys.push([26, 28, , 29]);
return [4, getKey('user_profile_' + u.id)];
case 27:
pr = _a.sent();
if (pr && pr.center) {
sess.center_name = pr.center;
lsSet('gmt_session', JSON.stringify(sess));
lsSet('gmt_profile_' + u.id, JSON.stringify(pr));
}
return [3, 29];
case 28:
_6 = _a.sent();
return [3, 29];
case 29:
noteStaff(sess, !!o.remember);
return [2, { session: sess }];
}
});
});
}
function getKey(key) {
return __awaiter(this, void 0, void 0, function () {
var r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, rest('GET', '/rest/v1/gmt_settings?key=eq.' + encodeURIComponent(key) + '&select=value')];
case 1:
r = _a.sent();
if (!r || !r.length)
return [2, null];
try {
return [2, JSON.parse(r[0].value)];
}
catch (_) {
return [2, r[0].value];
}
return [2];
}
});
});
}
function setKey(key, val) {
return __awaiter(this, void 0, void 0, function () {
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, rest('POST', '/rest/v1/gmt_settings?on_conflict=key', [{ key: key, value: JSON.stringify(val) }], 'resolution=merge-duplicates,return=minimal')];
case 1:
_a.sent();
return [2];
}
});
});
}
function saveProfile(id, p) {
return __awaiter(this, void 0, void 0, function () {
var cur, _7, next;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
cur = {};
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, getKey('user_profile_' + id)];
case 2:
cur = (_a.sent()) || {};
return [3, 4];
case 3:
_7 = _a.sent();
return [3, 4];
case 4:
next = Object.assign({}, cur, p, { updated_at: new Date().toISOString() });
return [4, setKey('user_profile_' + id, next)];
case 5:
_a.sent();
lsSet('gmt_profile_' + id, JSON.stringify(next));
return [2, next];
}
});
});
}
function profileCached(id) { try {
return JSON.parse(lsGet('gmt_profile_' + id, 'null'));
}
catch (_) {
return null;
} }
function exitAdmin(opts) {
return __awaiter(this, void 0, void 0, function () {
var ok, _8, an, _9;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
opts = opts || {};
ok = true;
_a.label = 1;
case 1:
_a.trys.push([1, 4, , 5]);
if (!(global.GMTAsk && GMTAsk.confirm && opts.confirm !== false)) return [3, 3];
return [4, GMTAsk.confirm('تخرج من وضع الإدارة على هذا الجهاز؟', { title: 'تسجيل الخروج', okText: 'خروج' })];
case 2:
ok = _a.sent();
_a.label = 3;
case 3: return [3, 5];
case 4:
_8 = _a.sent();
return [3, 5];
case 5:
if (!ok)
return [2, false];
try {
if (global.GMTSound)
GMTSound.play('logout');
}
catch (_) { }
an = '';
try {
an = global.GMTRole && GMTRole.name ? GMTRole.name() : '';
}
catch (_) { }
try {
if (global.GMTRole && GMTRole.revoke)
GMTRole.revoke();
}
catch (_) { }
_a.label = 6;
case 6:
_a.trys.push([6, 9, , 10]);
if (!an) return [3, 8];
return [4, loggedOut('admin', an)];
case 7:
_a.sent();
_a.label = 8;
case 8: return [3, 10];
case 9:
_9 = _a.sent();
return [3, 10];
case 10:
try {
localStorage.removeItem('gmt_admin_auth');
}
catch (_) { }
try {
['gmt_admin_mode', 'gmt_admin_name', 'gmt_sov_ok', 'gmt_acting', 'gmt_adm_tok', 'gmt_adm_sess'].forEach(function (k) { sessionStorage.removeItem(k); });
}
catch (_) { }
try {
location.href = opts.to || 'home.html';
}
catch (_) { }
return [2, true];
}
});
});
}
function grantsCached(id) {
if (id == null)
return [];
try {
var g = JSON.parse(lsGet('gmt_grants_' + id, '[]'));
return Array.isArray(g) ? g : [];
}
catch (_) {
return [];
}
}
function grants(id) {
return __awaiter(this, void 0, void 0, function () {
var g, _10;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (id == null)
return [2, []];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, getKey('tool_grants_' + id)];
case 2:
g = _a.sent();
g = Array.isArray(g) ? g : [];
lsSet('gmt_grants_' + id, JSON.stringify(g));
return [2, g];
case 3:
_10 = _a.sent();
return [2, grantsCached(id)];
case 4: return [2];
}
});
});
}
function setGrants(id, list) {
return __awaiter(this, void 0, void 0, function () {
var clean;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!isAdmin())
throw new Error('منحُ الصلاحيات للإدارة وحدها');
clean = (list || []).filter(function (f) { return typeof f === 'string' && /\.html$/.test(f); });
return [4, setKey('tool_grants_' + id, clean)];
case 1:
_a.sent();
return [2, clean];
}
});
});
}
function updateSelf(o) {
return __awaiter(this, void 0, void 0, function () {
var s, patch, nm, un, me, _a, dup, prof, _11;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
s = session();
if (!s || s.id == null)
throw new Error('سجّل الدخول أوّلاً');
patch = {};
nm = String(o.display_name || '').trim();
if (nm && nm !== s.display_name)
patch.display_name = nm;
un = String(o.username || '').trim().toLowerCase();
if (!(un && un !== String(s.username || '').toLowerCase())) return [3, 5];
if (!/^[a-z0-9_.]{3,30}$/.test(un))
throw new Error('اسم الدخول: ٣ أحرف على الأقلّ — إنجليزيّة صغيرة وأرقام و _ و . فقط');
return [4, rest('GET', '/rest/v1/gmt_users?id=eq.' + encodeURIComponent(s.id) + '&select=id,password_hash')];
case 1:
me = _b.sent();
_a = !o.oldPw;
if (_a) return [3, 3];
return [4, GMTPw.check(me && me[0], o.oldPw)];
case 2:
_a = !(_b.sent());
_b.label = 3;
case 3:
if (_a)
throw new Error('لتغيير اسم الدخول اكتب كلمة السرّ الحالية');
return [4, rest('GET', '/rest/v1/gmt_users?username=eq.' + encodeURIComponent(un) + '&select=id')];
case 4:
dup = _b.sent();
if (Array.isArray(dup) && dup.some(function (r) { return String(r.id) !== String(s.id); }))
throw new Error('اسم الدخول «' + un + '» مأخوذ — اختر غيره');
patch.username = un;
_b.label = 5;
case 5:
if (!o.newPw) return [3, 7];
if (String(o.newPw).length < 4)
throw new Error('كلمة السرّ الجديدة: ٤ أحرف على الأقلّ');
if (o.newPw2 != null && o.newPw2 !== o.newPw)
throw new Error('كلمتا السرّ الجديدتان غير متطابقتين');
return [4, GMTPw.change(s.id, o.oldPw, o.newPw)];
case 6:
_b.sent();
_b.label = 7;
case 7:
if (!Object.keys(patch).length) return [3, 9];
return [4, rest('PATCH', '/rest/v1/gmt_users?id=eq.' + encodeURIComponent(s.id), patch, 'return=minimal')];
case 8:
_b.sent();
_b.label = 9;
case 9:
if (patch.display_name) {
s.display_name = patch.display_name;
lsSet('gmt_session', JSON.stringify(s));
}
if (patch.username) {
s.username = patch.username;
lsSet('gmt_session', JSON.stringify(s));
}
prof = {};
if (o.center != null) {
prof.center = String(o.center).trim();
s.center_name = prof.center;
lsSet('gmt_session', JSON.stringify(s));
}
if (o.photo)
prof.photo = o.photo;
if (!Object.keys(prof).length) return [3, 13];
_b.label = 10;
case 10:
_b.trys.push([10, 12, , 13]);
return [4, saveProfile(s.id, prof)];
case 11:
_b.sent();
return [3, 13];
case 12:
_11 = _b.sent();
lsSet('gmt_profile_' + s.id, JSON.stringify(Object.assign({}, profileCached(s.id) || {}, prof)));
return [3, 13];
case 13:
try {
refreshCurrent();
}
catch (_) { }
return [2, s];
}
});
});
}
var SESS_LS = 'gmt_sess_tok_v1';
function sessTokSet(uid, tk) { try {
var m = JSON.parse(localStorage.getItem(SESS_LS) || '{}') || {};
if (tk)
m[uid] = tk;
else
delete m[uid];
localStorage.setItem(SESS_LS, JSON.stringify(m));
}
catch (_) { } }
function noRpc(e) { return /404|PGRST202|Could not find the function|does not exist/i.test(String(e && e.message || e)); }
var GMTPw = {
check: function (row, pw) {
return __awaiter(this, void 0, void 0, function () {
var tk, e0_1, e_4, h;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!row)
return [2, false];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, rest('POST', '/rest/v1/rpc/gmt_session_open', { p_user: row.id, p_pw: String(pw || '') })];
case 2:
tk = _a.sent();
if (typeof tk === 'string' && tk.length >= 32) {
sessTokSet(row.id, tk);
return [2, true];
}
if (tk === null)
return [2, false];
return [3, 4];
case 3:
e0_1 = _a.sent();
if (!noRpc(e0_1))
throw e0_1;
return [3, 4];
case 4:
_a.trys.push([4, 6, , 7]);
return [4, rest('POST', '/rest/v1/rpc/gmt_pw_check', { p_user: row.id, p_pw: String(pw || '') })];
case 5: return [2, (_a.sent()) === true];
case 6:
e_4 = _a.sent();
if (!noRpc(e_4))
throw e_4;
h = row.password_hash;
return [2, !!h && h !== '*' && (h === b64(String(pw || '')) || h === String(pw || ''))];
case 7: return [2];
}
});
});
},
change: function (id, oldPw, newPw) {
return __awaiter(this, void 0, void 0, function () {
var r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, rest('POST', '/rest/v1/rpc/gmt_pw_change', { p_user: id, p_old: String(oldPw || ''), p_new: String(newPw || '') })];
case 1:
r = _a.sent();
if (r !== true)
throw new Error('كلمة السرّ الحالية غير صحيحة');
return [2, true];
}
});
});
},
set: function (id, newPw) {
return __awaiter(this, void 0, void 0, function () {
var r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, rest('POST', '/rest/v1/rpc/gmt_pw_set', { p_user: id, p_new: String(newPw || '') })];
case 1:
r = _a.sent();
if (r !== true)
throw new Error('تعذّر حفظ كلمة السرّ');
return [2, true];
}
});
});
},
PLACEHOLDER: '*'
};
global.GMTPw = GMTPw;
var LS_ACCTS = 'gmt_accounts_v1', LS_ACTIVE = 'gmt_active_acct', MAX_ACCTS = 12;
function acctsRead() {
try {
var a = JSON.parse(lsGet(LS_ACCTS, '[]'));
return Array.isArray(a) ? a.filter(function (x) { return x && (x.t === 'staff' || x.t === 'admin'); }) : [];
}
catch (_) {
return [];
}
}
function acctsWrite(a) { lsSet(LS_ACCTS, JSON.stringify(a.slice(0, MAX_ACCTS))); }
function admNorm(n) { try {
if (global.GMTAuth && GMTAuth.admin && GMTAuth.admin.normalize)
return GMTAuth.admin.normalize(n);
}
catch (_) { } return String(n || '').replace(/\s+/g, '').toLowerCase(); }
function acctKey(x) { return x.t === 'admin' ? 'admin:' + x.k : 'staff:' + x.id; }
function activeKey() { return lsGet(LS_ACTIVE, '') || ''; }
function setActive(k) { if (k)
lsSet(LS_ACTIVE, k);
else {
try {
localStorage.removeItem(LS_ACTIVE);
}
catch (_) { }
} }
function upsert(e) {
var a = acctsRead(), k = acctKey(e), cur = null;
a = a.filter(function (x) { if (acctKey(x) === k) {
cur = x;
return false;
} return true; });
a.unshift(e);
acctsWrite(a);
return cur;
}
function remDef(v) { if (v === undefined)
return lsGet('gmt_rem_off', '') !== '1'; lsSet('gmt_rem_off', v ? '' : '1'); return !!v; }
function noteStaff(sess, remember) {
if (!sess || sess.id == null)
return;
var old = null;
acctsRead().forEach(function (x) { if (acctKey(x) === 'staff:' + sess.id)
old = x; });
var rem = remember == null ? remDef() : !!remember;
var e = { t: 'staff', id: sess.id, username: sess.username || '', name: sess.display_name || sess.username || '',
branch_key: sess.branch_key || '', branch_name: sess.branch_name || (old && old.branch_name) || '', at: Date.now() };
if (rem) {
e.rem = true;
e.sess = sess;
}
upsert(e);
setActive('staff:' + sess.id);
}
function noteAdmin(name) {
var n = String(name || '').trim();
if (!n)
return;
upsert({ t: 'admin', k: admNorm(n), name: n, at: Date.now() });
setActive('admin:' + admNorm(n));
}
function remInfo(k) {
try {
if (global.GMTAuth && GMTAuth.admin && GMTAuth.admin.remembered)
return GMTAuth.admin.remembered(k) || null;
}
catch (_) { }
if (global.GMTAuth)
return null;
try {
var all = JSON.parse(lsGet('gmt_admin_devices_v2', '[]')) || [];
var o1 = JSON.parse(lsGet('gmt_admin_device_v1', 'null'));
if (o1)
all.push(o1);
for (var i = 0; i < all.length; i++)
if (all[i] && all[i].k === k && all[i].t)
return { name: all[i].n, k: all[i].k };
}
catch (_) { }
return null;
}
function refreshCurrent() {
var s = session();
if (!s || s.id == null)
return;
var a = acctsRead(), ch = false;
a.forEach(function (x) { if (x.t === 'staff' && String(x.id) === String(s.id)) {
x.name = s.display_name || x.name;
x.username = s.username || x.username;
x.branch_name = s.branch_name || x.branch_name;
if (x.rem)
x.sess = s;
ch = true;
} });
if (ch)
acctsWrite(a);
}
function savedList() {
var s = session(), adm = isAdmin(), an = '';
try {
an = adm && global.GMTRole && GMTRole.name ? GMTRole.name() : '';
}
catch (_) { }
return acctsRead().map(function (x) {
var o = { key: acctKey(x), t: x.t, name: x.name || x.username || '', username: x.username || '', branch_key: x.branch_key || '', branch_name: x.branch_name || '', at: x.at || 0 };
if (x.t === 'admin') {
o.rem = !!remInfo(x.k);
o.current = adm && admNorm(an) === x.k;
}
else {
o.rem = !!(x.rem && x.sess);
o.current = !adm && !!s && String(s.id) === String(x.id);
}
return o;
});
}
function forgetPeople() {
try {
['gmt_orders_snapshot', 'gmt_custcache_warm_at'].forEach(function (k) { localStorage.removeItem(k); });
}
catch (_) { }
return new Promise(function (done) {
var t = setTimeout(done, 1500), end = function () { clearTimeout(t); done(); };
try {
var rq = global.indexedDB.open('gmt_custcache', 1);
rq.onupgradeneeded = function () { rq.result.createObjectStore('c', { keyPath: 'k' }); };
rq.onerror = rq.onblocked = end;
rq.onsuccess = function () { try {
var x = rq.result.transaction('c', 'readwrite');
x.objectStore('c').clear();
x.oncomplete = x.onerror = x.onabort = function () { try {
rq.result.close();
}
catch (_) { } end(); };
}
catch (_) {
end();
} };
}
catch (_) {
end();
}
});
}
function loggedOut(kind, idOrName) {
return __awaiter(this, void 0, void 0, function () {
var wiped, k, a, _12, _13;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
wiped = forgetPeople();
k = kind === 'admin' ? 'admin:' + admNorm(idOrName) : 'staff:' + idOrName;
a = acctsRead();
a.forEach(function (x) { if (acctKey(x) === k) {
delete x.rem;
delete x.sess;
} });
acctsWrite(a);
if (activeKey() === k)
setActive('');
if (!(kind === 'admin')) return [3, 5];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, GMTAuth.admin.forgetDevice(admNorm(idOrName))];
case 2:
_a.sent();
return [3, 4];
case 3:
_12 = _a.sent();
return [3, 4];
case 4: return [3, 6];
case 5:
sessTokSet(idOrName, '');
_a.label = 6;
case 6:
_a.trys.push([6, 8, , 9]);
return [4, wiped];
case 7:
_a.sent();
return [3, 9];
case 8:
_13 = _a.sent();
return [3, 9];
case 9: return [2];
}
});
});
}
function forgetAcct(key) {
return __awaiter(this, void 0, void 0, function () {
var a, hit, _14;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
a = acctsRead(), hit = null;
a = a.filter(function (x) { if (acctKey(x) === key) {
hit = x;
return false;
} return true; });
acctsWrite(a);
if (!(hit && hit.t === 'admin')) return [3, 5];
_a.label = 1;
case 1:
_a.trys.push([1, 4, , 5]);
if (!remInfo(hit.k)) return [3, 3];
return [4, GMTAuth.admin.forgetDevice(hit.k)];
case 2:
_a.sent();
_a.label = 3;
case 3: return [3, 5];
case 4:
_14 = _a.sent();
return [3, 5];
case 5:
if (activeKey() === key)
setActive('');
return [2, !!hit];
}
});
});
}
function setRemember(key, on) {
return __awaiter(this, void 0, void 0, function () {
var x, s, e_5;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
x = null;
acctsRead().forEach(function (y) { if (acctKey(y) === key)
x = y; });
if (!x)
return [2, { error: 'الحساب غير موجود على هذا الجهاز' }];
if (x.t === 'staff') {
s = session();
if (!s || String(s.id) !== String(x.id))
return [2, { error: 'ادخل بهذا الحساب أوّلاً ثم فعّل «تذكّر هذا الجهاز»' }];
refreshCurrent();
noteStaff(s, !!on);
remDef(!!on);
return [2, { ok: true, on: !!on }];
}
_a.label = 1;
case 1:
_a.trys.push([1, 6, , 7]);
if (!on) return [3, 3];
if (!isAdmin() || admNorm(global.GMTRole && GMTRole.name ? GMTRole.name() : '') !== x.k)
return [2, { error: 'ادخل بهذا الحساب أوّلاً ثم فعّل «تذكّر هذا الجهاز»' }];
return [4, GMTAuth.admin.rememberDevice(x.name)];
case 2:
_a.sent();
return [3, 5];
case 3: return [4, GMTAuth.admin.forgetDevice(x.k)];
case 4:
_a.sent();
_a.label = 5;
case 5: return [3, 7];
case 6:
e_5 = _a.sent();
return [2, { error: (e_5 && e_5.message) || 'تعذّر الحفظ' }];
case 7:
remDef(!!on);
return [2, { ok: true, on: !!on }];
}
});
});
}
function staffStatus(id) {
return __awaiter(this, void 0, void 0, function () {
var rows, _15;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 2, , 3]);
return [4, rest('GET', '/rest/v1/gmt_users?id=eq.' + encodeURIComponent(id) + '&select=id,is_active')];
case 1:
rows = _a.sent();
if (!Array.isArray(rows))
return [2, null];
if (!rows.length)
return [2, { gone: true }];
return [2, { active: rows[0].is_active !== false }];
case 2:
_15 = _a.sent();
return [2, null];
case 3: return [2];
}
});
});
}
function switchTo(key) {
return __awaiter(this, void 0, void 0, function () {
var x, st, r, _16;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
x = null;
acctsRead().forEach(function (y) { if (acctKey(y) === key)
x = y; });
if (!x)
return [2, { error: 'الحساب غير موجود على هذا الجهاز' }];
refreshCurrent();
if (!(x.t === 'staff')) return [3, 4];
if (!x.rem || !x.sess)
return [2, { needPw: true, kind: 'staff', username: x.username, name: x.name }];
return [4, staffStatus(x.id)];
case 1:
st = _a.sent();
if (!(st && st.gone)) return [3, 3];
return [4, forgetAcct(key)];
case 2:
_a.sent();
return [2, { error: 'هذا الحساب لم يعد موجوداً — أُزيل من الجهاز' }];
case 3:
if (st && st.active === false)
return [2, { error: 'هذا الحساب موقوف — تواصل مع الإدارة' }];
try {
if (isAdmin() && global.GMTRole && GMTRole.revoke)
GMTRole.revoke();
}
catch (_) { }
try {
sessionStorage.removeItem('gmt_admin_mode');
sessionStorage.removeItem('gmt_admin_name');
sessionStorage.removeItem('gmt_acting');
}
catch (_) { }
lsSet('gmt_session', JSON.stringify(x.sess));
if (x.sess.branch_key)
lsSet('gmt_branch', x.sess.branch_key);
setActive(key);
try {
document.dispatchEvent(new CustomEvent('gmt:approval', { detail: { pending: isPending() } }));
}
catch (_) { }
return [2, { ok: true, kind: 'staff', session: x.sess }];
case 4:
_a.trys.push([4, 7, , 8]);
if (!(remInfo(x.k) && global.GMTAuth && GMTAuth.admin && GMTAuth.admin.restoreDevice)) return [3, 6];
return [4, GMTAuth.admin.restoreDevice(x.k)];
case 5:
r = _a.sent();
if (r && r.ok) {
setActive(key);
return [2, { ok: true, kind: 'admin', name: r.name }];
}
if (r && r.offline)
return [2, { error: 'لا اتصال بالقاعدة — تعذّر التحقّق من حساب الإدارة. أعد المحاولة بعد عودة الإنترنت' }];
_a.label = 6;
case 6: return [3, 8];
case 7:
_16 = _a.sent();
return [3, 8];
case 8:
lsSet('gmt_admin_last', x.name || '');
return [2, { needPw: true, kind: 'admin', name: x.name }];
}
});
});
}
function activeAdmin() {
var k = activeKey();
if (k.indexOf('admin:') !== 0)
return null;
var r = remInfo(k.slice(6));
return r ? { k: k.slice(6), name: r.name } : null;
}
function leaveCurrent() {
var s = session(), adm = isAdmin();
if (adm) {
try {
refreshCurrent();
GMTRole.revoke();
}
catch (_) { }
try {
sessionStorage.removeItem('gmt_acting');
}
catch (_) { }
}
else {
refreshCurrent();
try {
localStorage.removeItem('gmt_session');
}
catch (_) { }
}
try {
localStorage.removeItem('gmt_inbox_token');
localStorage.removeItem('gmt_inbox_rcpt');
}
catch (_) { }
setActive('');
return !!(s || adm);
}
global.GMTAccount = {
saved: { list: savedList, remDef: remDef, noteStaff: noteStaff, noteAdmin: noteAdmin, loggedOut: loggedOut, forget: forgetAcct,
switchTo: switchTo, active: activeKey, setActive: setActive, activeAdmin: activeAdmin, refresh: refreshCurrent,
setRemember: setRemember, leave: leaveCurrent },
OPEN_DEVICE: OPEN_DEVICE, branches: branches, signup: signup, login: login, inboxReg: inboxReg,
session: session, setSession: setSession, isAdmin: isAdmin,
saveProfile: saveProfile, profile: profileCached,
exitAdmin: exitAdmin,
needsServerSession: function () {
try {
var s = session();
if (!s || !s.id)
return false;
try {
if (sessionStorage.getItem('gmt_adm_sess'))
return false;
}
catch (_) { }
var m = JSON.parse(localStorage.getItem('gmt_sess_tok_v1') || '{}') || {};
return !m[s.id];
}
catch (_) {
return false;
}
},
askSession: function () { return askSession(true); },
grants: grants, grantsCached: grantsCached, setGrants: setGrants, b64: b64, updateSelf: updateSelf,
isPending: function () { return isPending(); }, checkApproval: function () { return checkApproval(); },
approveUser: function (id) { return approveUser(id); }, pendingUsers: function () { return pendingUsers(); }
};
function currentFile() {
var p = '';
try {
p = decodeURIComponent(location.pathname.split('/').pop() || '');
}
catch (_) {
p = location.pathname.split('/').pop() || '';
}
if (p && p.indexOf('.') < 0)
p += '.html';
return p || 'index.html';
}
function adminOnly(f) {
var T = global.GMTTools;
if (!T)
return false;
var hits = T.all.filter(function (x) { return x.f === f; });
if (!hits.length)
return false;
return hits.every(function (x) { return x.a === 'admin'; });
}
function can(f, ids) {
if (isAdmin())
return true;
if (!adminOnly(f))
return true;
var s = session();
var g = ids || (s ? grantsCached(s.id) : []);
if (g.indexOf(f) >= 0)
return true;
if (String(f).indexOf('?') < 0 && g.some(function (x) { return String(x).indexOf(f + '?') === 0; }))
return true;
if (f === 'الإدارة.html' && g.some(function (x) { return /^admin_pos\.html(\?|$)/.test(String(x)) || x === 'العروض_والتسعير.html'; }))
return true;
return false;
}
function tabGrants(f) {
if (isAdmin())
return null;
var s = session(), g = s ? grantsCached(s.id) : [];
if (g.indexOf(f) >= 0)
return null;
return g.filter(function (x) { return String(x).indexOf(f + '?tab=') === 0; }).map(function (x) { return String(x).slice(f.length + 5).split('&')[0]; });
}
function visitor() { var s = session(); return !isAdmin() && !(s && (s.id != null || s.username)); }
function needsLogin(f) {
var T = global.GMTTools, k = T && T.pageKind ? T.pageKind(f, location.search) : null;
return (k === 'staff' || k === 'admin') && visitor();
}
var BACK_KEY = 'gmt_after_login', LAND = { f: currentFile(), q: location.search + location.hash };
function rememberBack() { try {
sessionStorage.setItem(BACK_KEY, JSON.stringify({ f: LAND.f, q: LAND.q, at: Date.now() }));
}
catch (_) { } }
function reopen() { try {
history.replaceState(null, '', location.pathname + LAND.q);
}
catch (_) { } location.reload(); }
function returnTo() {
var b = null;
try {
b = JSON.parse(sessionStorage.getItem(BACK_KEY) || 'null');
sessionStorage.removeItem(BACK_KEY);
}
catch (_) { }
if (!b || !(Date.now() - b.at < 9e5) || visitor())
return '';
var k = global.GMTTools && GMTTools.pageKind ? GMTTools.pageKind(b.f, '') : null;
return k === 'staff' || k === 'admin' ? encodeURIComponent(b.f) + (/^[?#]/.test(b.q || '') ? b.q : '') : '';
}
var LOCK_ID = 'gmt-lock';
function lockCss() {
if (document.getElementById('gmt-lock-css'))
return;
var st = document.createElement('style');
st.id = 'gmt-lock-css';
st.textContent = 'html.gmt-locked body>*:not(#' + LOCK_ID + '):not(.gmtask-ov){display:none!important}' +
'#' + LOCK_ID + "{position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483000;display:grid;place-items:center;padding:20px;" +
'background:radial-gradient(900px 420px at 100% -10%,#ffe3e6 0,transparent 60%),#f7f8fa;' +
"font:15px/1.7 'Segoe UI',Tahoma,system-ui,sans-serif;color:#0f1219;direction:rtl}" +
'#' + LOCK_ID + ' .b{width:100%;max-width:440px;background:#fff;border:1px solid rgba(15,18,25,.08);border-radius:22px;' +
'padding:26px 22px;box-shadow:0 1px 2px rgba(15,18,25,.05),0 10px 30px rgba(15,18,25,.06);text-align:center}' +
'#' + LOCK_ID + " .i{width:56px;height:56px;border-radius:16px;margin:0 auto 12px;display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;display:grid;place-items:center;background:#fff1f2;color:#D5001C}\n@supports not (display:grid){.i>*{box-sizing:border-box;-webkit-flex:0 0 auto;flex:0 0 auto;width:calc(100.000% - 0px);margin:calc(0px / 2) calc(0px / 2)}}" +
'#' + LOCK_ID + ' h1{margin:0 0 6px;font-size:20px;color:#0f1219;text-shadow:none}#' + LOCK_ID + ' p{margin:0 0 18px;color:#4b5563;font-size:14px}' +
'#' + LOCK_ID + " .a{display:flex;flex-direction:column;gap:9px}\n.a>*+*{margin-top:9px}" +
'#' + LOCK_ID + ' button,#' + LOCK_ID + ' a{display:block;width:100%;padding:12px;border-radius:12px;font:inherit;font-weight:800;' +
'text-decoration:none;cursor:pointer;border:1px solid rgba(15,18,25,.1);background:#fff;color:#0f1219}' +
'#' + LOCK_ID + ' .p{background:#D5001C;border-color:#D5001C;color:#fff}' +
'#' + LOCK_ID + ' .g{margin-top:6px;font-size:13px;color:#4b5563}#' + LOCK_ID + ' .g a{display:inline;width:auto;padding:4px 2px;border:0;background:none;color:#D5001C}' +
'#' + LOCK_ID + ' .m{margin-top:10px;font-size:12.5px;color:#b91c1c;min-height:1em}';
(document.head || document.documentElement).appendChild(st);
}
function toolTitle(f) { var T = global.GMTTools, x = T && T.find(f); return x ? x.t : f; }
function ensureAuth() {
return new Promise(function (res) {
if (global.GMTAuth)
return res(true);
var add = function (src, done) { var s = document.createElement('script'); s.src = src; s.onload = function () { done(true); }; s.onerror = function () { done(false); }; document.head.appendChild(s); };
var auth = function () { add("old/gmt-auth.js?v=20261215b2091", function () { res(!!global.GMTAuth); }); };
if (global.GMT_DB && global.GMT_DB.MAIN)
auth();
else
add("old/gmt-config.js?v=20261209b106", auth);
});
}
function adminUnlock(msg) {
return __awaiter(this, void 0, void 0, function () {
var ok;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, ensureAuth()];
case 1:
if (!(_a.sent()) || !global.GMTAuth || !GMTAuth.ask) {
msg.textContent = 'تعذّر تحميل وحدة كلمات السرّ — حدّث الصفحة';
return [2];
}
if (!(GMTAuth.admin && GMTAuth.admin.login)) return [3, 3];
return [4, GMTAuth.admin.login('فتح «' + toolTitle(currentFile()) + '»')];
case 2:
ok = !!(_a.sent());
return [3, 5];
case 3: return [4, GMTAuth.ask('sovereign', '🔒 فتح «' + toolTitle(currentFile()) + '» — للإدارة')];
case 4:
ok = _a.sent();
if (ok) {
try {
if (global.GMTRole && GMTRole.grant)
GMTRole.grant();
else
sessionStorage.setItem('gmt_admin_mode', '1');
}
catch (_) { }
}
_a.label = 5;
case 5:
if (ok && !adminOnly(currentFile()) && isAdmin())
reopen();
else if (ok)
unlock();
else
msg.textContent = 'لم يُفتح — الدخول للأدمن وحده';
return [2];
}
});
});
}
function unlock() {
document.documentElement.classList.remove('gmt-locked');
var el = document.getElementById(LOCK_ID);
if (el)
el.parentNode.removeChild(el);
}
function showLock() {
if (document.getElementById(LOCK_ID) || !document.body)
return;
var f = currentFile(), s = session(), staffPage = !adminOnly(f), guest = visitor();
var box = document.createElement('div');
box.id = LOCK_ID;
box.setAttribute('role', 'dialog');
box.setAttribute('aria-modal', 'true');
box.innerHTML = '<div class="b"><div class="i"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></div>' +
'<h1>«' + toolTitle(f).replace(/[<>&]/g, '') + '» ' + (staffPage ? 'للموظّفين' : 'تحتاج صلاحية') + '</h1>' +
'<p>' + (staffPage ? 'سجّل دخولك بحسابك وبترجع لهون لحالك.' : s ? 'هذه الأداة للإدارة. اطلب من المدير أن يمنحك الوصول إليها من «الأمان والمستخدمون ⇠ الصلاحيات»، أو ادخل بوضع الإدارة.'
: 'سجّل دخولك أوّلاً من الواجهة الرئيسيّة. هذه الأداة للإدارة أو لمن مُنح صلاحيتها.') + '</p>' +
'<div class="a">' + (staffPage ? '<button class="p" type="button" data-lk="login">تسجيل الدخول</button><button type="button" data-lk="admin">دخول الإدارة</button>'
: '<button class="p" type="button" data-lk="admin">دخول الإدارة</button><a href="home.html">رجوع للرئيسيّة</a>') + '</div><div class="m" aria-live="polite"></div>' +
(guest ? '<div class="g">زبون؟ <a data-gwn-off href="store.html">المتجر</a> · <a data-gwn-off href="track_order.html">تتبّع الشحنة</a> · <a data-gwn-off href="search.html">الكفالة</a></div>' : '') + '</div>';
document.body.appendChild(box);
var lb = box.querySelector('[data-lk="login"]');
if (lb)
lb.addEventListener('click', function () { rememberBack(); location.href = 'home.html'; });
box.querySelector('[data-lk="admin"]').addEventListener('click', function () { adminUnlock(box.querySelector('.m')); });
}
function keepLock() {
var on = function () {
if (!global.MutationObserver)
return;
var mo = new MutationObserver(function () { if (!document.documentElement.classList.contains('gmt-locked'))
mo.disconnect();
else if (!document.getElementById(LOCK_ID))
showLock(); });
mo.observe(document.documentElement, { childList: true });
mo.observe(document.body, { childList: true });
};
if (document.body)
on();
else
document.addEventListener('DOMContentLoaded', on);
}
function guard() {
var f = currentFile();
if (!needsLogin(f) && (!adminOnly(f) || can(f)))
return;
lockCss();
document.documentElement.classList.add('gmt-locked');
if (document.body)
showLock();
else
document.addEventListener('DOMContentLoaded', showLock);
keepLock();
var _ra = activeAdmin();
if (_ra) {
var tryRem = function () {
ensureAuth().then(function (okA) {
if (!okA || !global.GMTAuth || !GMTAuth.admin || !GMTAuth.admin.restoreDevice)
return;
GMTAuth.admin.restoreDevice(_ra.k).then(function (r) { if (!(r && r.ok && can(f)))
return; if (!adminOnly(f) && isAdmin())
reopen();
else
unlock(); }, function () { });
});
};
if (document.readyState === 'loading')
document.addEventListener('DOMContentLoaded', tryRem);
else
tryRem();
}
var s = session();
if (s && s.id != null) {
var later = function () { grants(s.id).then(function (g) { if (can(f, g))
unlock(); }); };
if (document.readyState === 'loading')
document.addEventListener('DOMContentLoaded', later);
else
later();
}
}
function isPending() {
var s = session();
if (!s || isAdmin())
return false;
var k = lsGet('gmt_pending_' + s.id, null);
return k != null ? k === '1' : !!s.pending;
}
function checkApproval() {
return __awaiter(this, void 0, void 0, function () {
var s, pending, r, u, k, _17, _18, was;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
s = session();
if (!s || s.id == null)
return [2, null];
if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(s.id)))
return [2, isPending()];
pending = null;
_a.label = 1;
case 1:
_a.trys.push([1, 11, , 12]);
return [4, rest('GET', '/rest/v1/gmt_users?id=eq.' + encodeURIComponent(s.id) + '&select=*')];
case 2:
r = _a.sent();
u = r && r[0];
if (!u) return [3, 10];
if (!(u.approved === false)) return [3, 3];
pending = true;
return [3, 9];
case 3:
if (!(u.approved === true)) return [3, 4];
pending = false;
return [3, 9];
case 4:
k = null;
_a.label = 5;
case 5:
_a.trys.push([5, 7, , 8]);
return [4, getKey('user_pending_' + s.id)];
case 6:
k = _a.sent();
return [3, 8];
case 7:
_17 = _a.sent();
return [3, 8];
case 8:
pending = !!k;
_a.label = 9;
case 9:
if (u.is_active === false)
pending = true;
_a.label = 10;
case 10: return [3, 12];
case 11:
_18 = _a.sent();
return [2, isPending()];
case 12:
if (pending !== null) {
was = isPending();
lsSet('gmt_pending_' + s.id, pending ? '1' : '0');
if (!!s.pending !== pending) {
s.pending = pending;
lsSet('gmt_session', JSON.stringify(s));
}
if (was !== pending) {
try {
document.dispatchEvent(new CustomEvent('gmt:approval', { detail: { pending: pending } }));
}
catch (_) { }
}
}
return [2, pending];
}
});
});
}
function approveUser(id) {
return __awaiter(this, void 0, void 0, function () {
var e_6, _19;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!isAdmin())
throw new Error('الموافقة للإدارة وحدها');
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, rest('PATCH', '/rest/v1/gmt_users?id=eq.' + encodeURIComponent(id), { approved: true }, 'return=minimal')];
case 2:
_a.sent();
return [3, 4];
case 3:
e_6 = _a.sent();
if (!/approved/i.test(String(e_6 && e_6.message)))
throw e_6;
return [3, 4];
case 4:
_a.trys.push([4, 6, , 7]);
return [4, rest('DELETE', '/rest/v1/gmt_settings?key=eq.user_pending_' + encodeURIComponent(id), null, 'return=minimal')];
case 5:
_a.sent();
return [3, 7];
case 6:
_19 = _a.sent();
return [3, 7];
case 7:
_pendF = null;
return [2];
}
});
});
}
var _pendF = null;
function pendingUsers() {
if (_pendF)
return _pendF;
var p = pendingNow();
_pendF = p;
var z = function () { if (_pendF === p)
_pendF = null; };
p.then(z, z);
return p;
}
function pendingNow() {
return __awaiter(this, void 0, void 0, function () {
var out, _noCol, e_7, ks, ids, more, _20;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
out = [];
_noCol = false;
try {
_noCol = sessionStorage.getItem('gmt_no_users_approved') === '1';
}
catch (_) { }
if (!!_noCol) return [3, 4];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, rest('GET', '/rest/v1/gmt_users?approved=is.false&select=id,display_name,username,branch_key,created_at')];
case 2:
out = (_a.sent()) || [];
return [3, 4];
case 3:
e_7 = _a.sent();
out = [];
if (/42703|approved|does not exist/i.test(String(e_7 && e_7.message))) {
try {
sessionStorage.setItem('gmt_no_users_approved', '1');
}
catch (_) { }
}
return [3, 4];
case 4:
_a.trys.push([4, 8, , 9]);
return [4, rest('GET', '/rest/v1/gmt_settings?key=like.user_pending_*&select=key')];
case 5:
ks = (_a.sent()) || [];
ids = ks.map(function (k) { return String(k.key).replace('user_pending_', ''); }).filter(function (id) { return !out.some(function (u) { return String(u.id) === id; }); });
if (!ids.length) return [3, 7];
return [4, rest('GET', '/rest/v1/gmt_users?id=in.(' + ids.join(',') + ')&select=id,display_name,username,branch_key,created_at')];
case 6:
more = (_a.sent()) || [];
out = out.concat(more);
_a.label = 7;
case 7: return [3, 9];
case 8:
_20 = _a.sent();
return [3, 9];
case 9: return [2, out];
}
});
});
}
function publicPage() {
var T = global.GMTTools, f = currentFile();
if (!T)
return false;
return T.all.some(function (x) { return x.f === f && x.a === 'public'; });
}
function selfWrite(url, method, body) {
var s = session();
if (!s)
return false;
var id = encodeURIComponent(String(s.id));
if (/\/rest\/v1\/gmt_users\?id=eq\./.test(url) && url.indexOf('id=eq.' + id) >= 0 && method === 'PATCH') {
try {
var b = JSON.parse(body || '{}');
return Object.keys(b).every(function (k) { return k === 'display_name' || k === 'password_hash' || k === 'username'; });
}
catch (_) {
return false;
}
}
if (/\/rest\/v1\/gmt_settings/.test(url)) {
try {
var arr = JSON.parse(body || '[]');
arr = Array.isArray(arr) ? arr : [arr];
return arr.length && arr.every(function (r) { return r && r.key === 'user_profile_' + s.id; });
}
catch (_) {
return false;
}
}
return false;
}
var _blockToastAt = 0;
function blockedNotice() {
if (Date.now() - _blockToastAt < 2500)
return;
_blockToastAt = Date.now();
var m = 'حسابك بانتظار موافقة الإدارة — التصفّح متاح، والتعديل يُفتح بعد الموافقة';
try {
if (typeof global.showToast === 'function') {
global.showToast('⏳ ' + m, 'err');
return;
}
}
catch (_) { }
try {
if (global.GMTAsk && GMTAsk.toast) {
GMTAsk.toast(m);
return;
}
}
catch (_) { }
}
if (global.fetch && !global.__gmtPendingFetch) {
global.__gmtPendingFetch = true;
var _f = global.fetch.bind(global);
global.fetch = function (input, init) {
try {
var url = typeof input === 'string' ? input : (input && input.url) || '';
var method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
if (method !== 'GET' && method !== 'HEAD' && isPending() && !publicPage() &&
/\/(rest|storage)\/v1\//.test(url) && !/\/rest\/v1\/rpc\/(?!add_|deduct_)/.test(url) &&
!selfWrite(url, method, init && init.body)) {
blockedNotice();
return Promise.resolve(new Response(JSON.stringify({ message: 'حسابك بانتظار موافقة الإدارة — تصفّحٌ فقط' }), { status: 403, headers: { 'Content-Type': 'application/json' } }));
}
}
catch (_) { }
return _f(input, init);
};
}
var TRASH_SKIP = /^(gmt_trash|gmt_settings|gmt_audit\w*|gmt_cache\w*|gmt_sessions?)$/;
function dbNameOf(url) {
try {
var D = global.GMT_DB || {};
for (var k in D)
if (D[k] && D[k].url && url.indexOf(D[k].url) === 0)
return k;
}
catch (_) { }
return 'MAIN';
}
function labelOf(r) { return String(r.name || r.customer_name || r.inv_number || r.title || r.product_name || r.display_name || r.username || r.transfer_number || r.code || r.id || '').slice(0, 120); }
var _trashOff = false;
if (global.fetch && !global.__gmtTrashFetch) {
global.__gmtTrashFetch = true;
var _tf = global.fetch.bind(global);
global.fetch = function (input, init) {
return __awaiter(this, void 0, void 0, function () {
var url, method, m, rows, hdr, getUrl, gr, _21, res, d, s, who, why, payload, tr, _22;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
url = typeof input === 'string' ? input : (input && input.url) || '';
method = String((init && init.method) || 'GET').toUpperCase();
m = method === 'DELETE' && !_trashOff && url.match(/\/rest\/v1\/([a-z_0-9]+)\?(.+)$/);
if (!m || TRASH_SKIP.test(m[1]) || publicPage())
return [2, _tf(input, init)];
rows = null, hdr = (init && init.headers) || {};
_a.label = 1;
case 1:
_a.trys.push([1, 5, , 6]);
getUrl = url.replace(/([?&])select=[^&]*/, '$1').replace(/&&+/g, '&') + (/[?&]select=/.test(url) ? '' : '&select=*');
return [4, _tf(getUrl, { method: 'GET', headers: hdr })];
case 2:
gr = _a.sent();
if (!gr.ok) return [3, 4];
return [4, gr.json()];
case 3:
rows = _a.sent();
_a.label = 4;
case 4: return [3, 6];
case 5:
_21 = _a.sent();
return [3, 6];
case 6: return [4, _tf(input, init)];
case 7:
res = _a.sent();
if (Array.isArray(rows))
rows = rows.filter(function (r) {
try {
return !(JSON.stringify(r).indexOf('__GMT_TEST__') >= 0 || /^TEST-/.test(r.barcode || '') || /^TESTCP-/.test(r.code || '') || /^gmttest\d+$/.test(r.username || ''));
}
catch (_) {
return true;
}
});
if (!(res && res.ok && Array.isArray(rows) && rows.length)) return [3, 12];
_a.label = 8;
case 8:
_a.trys.push([8, 11, , 12]);
d = db();
s = session();
who = isAdmin() ? 'الإدارة' : ((s && (s.display_name || s.username)) || '');
why = String(global.__gmtTrashReason || '').slice(0, 200);
global.__gmtTrashReason = '';
payload = rows.slice(0, 200).map(function (r) { return { tbl: m[1], db: dbNameOf(url), row_id: String(r.id == null ? '' : r.id), label: labelOf(r) + (why ? ' — سبب: ' + why : ''), data: r, deleted_by: who, page: currentFile() }; });
if (!d) return [3, 10];
return [4, _tf(d.url + '/rest/v1/gmt_trash', { method: 'POST', headers: { apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(payload) })];
case 9:
tr = _a.sent();
if (!tr.ok && (tr.status === 404 || tr.status === 400))
_trashOff = true;
_a.label = 10;
case 10: return [3, 12];
case 11:
_22 = _a.sent();
return [3, 12];
case 12: return [2, res];
}
});
});
};
}
function pendingBanner() {
var id = 'gmt-pending-bar', el = document.getElementById(id);
if (!isPending() || publicPage()) {
if (el)
el.remove();
return;
}
if (el || !document.body)
return;
el = document.createElement('div');
el.id = id;
el.setAttribute('data-keep-fab', '1');
el.setAttribute('role', 'status');
el.style.cssText = 'position:sticky;top:0;z-index:2147482000;display:flex;align-items:center;justify-content:center;gap:8px;padding:8px 14px;' +
'background:#fffbeb;border-bottom:1px solid #fde68a;color:#78350f;font:700 13px/1.6 "Segoe UI",Tahoma,system-ui,sans-serif;direction:rtl;text-align:center';
el.innerHTML = '<span>⏳</span><span>حسابك <b>بانتظار موافقة الإدارة</b> — تتصفّح كلّ شيء، والتعديل يُفتح تلقائياً بعد الموافقة.</span>';
document.body.insertBefore(el, document.body.firstChild);
}
function bootApproval() {
pendingBanner();
checkApproval().then(function () { pendingBanner(); });
document.addEventListener('gmt:approval', pendingBanner);
setInterval(pendingBanner, 3000);
}
if (document.readyState === 'loading')
document.addEventListener('DOMContentLoaded', bootApproval);
else
bootApproval();
var ASK_LATER = 'gmt_sess_later_v1';
function askSession(force) {
var s = session();
if (!s || !s.id || document.getElementById('gmt-sess-ask'))
return false;
if (!force) {
try {
if (Date.now() - (+localStorage.getItem(ASK_LATER) || 0) < 4 * 3600e3)
return false;
}
catch (_) { }
}
var o = document.createElement('div');
o.id = 'gmt-sess-ask';
o.dir = 'rtl';
o.setAttribute('data-gmt-modal', '');
var css = 'z-index:9700;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box';
if (global.GMTUI && GMTUI.cover)
GMTUI.cover(o, css);
else
return false;
o.innerHTML = '<form style="background:#fff;border-radius:18px;padding:20px;max-width:380px;width:100%;box-sizing:border-box;font-family:inherit"><div style="font-weight:900;font-size:18px;margin-bottom:6px">🔐 كلمة سرّك مرّة وحدة</div>' +
'<div style="font-size:14px;line-height:1.7;color:#475569;margin-bottom:12px">أهلاً <b data-n></b>. اكتب كلمة سرّ حسابك لنحمي بيانات الشغل على هالجهاز. ما رح نسألك مرّة تانية لثلاث أشهر.</div>' +
'<input type="password" data-pw autocomplete="current-password" class="u-field" placeholder="كلمة السرّ" style="width:100%;box-sizing:border-box;font-size:16px;min-height:46px">' +
'<div data-er role="alert" style="color:#b91c1c;font-size:13px;font-weight:700;min-height:22px;padding:6px 2px"></div>' +
'<button type="submit" data-ok class="u-btn u-btn--primary" style="width:100%">تأكيد</button><button type="button" data-later class="u-btn u-btn--second" style="width:100%;margin-top:8px">بعدين</button>' +
'<div style="font-size:12px;color:#64748b;margin-top:10px">نسيتها؟ اطلب من الإدارة كلمة جديدة.</div></form>';
o.querySelector('[data-n]').textContent = s.display_name || s.username || '';
var pw = o.querySelector('[data-pw]'), er = o.querySelector('[data-er]'), ok = o.querySelector('[data-ok]');
function later() { try {
localStorage.setItem(ASK_LATER, String(Date.now()));
}
catch (_) { } o.remove(); }
o._gmtClose = later;
o.querySelector('[data-later]').onclick = later;
o.querySelector('form').onsubmit = function (e) {
return __awaiter(this, void 0, void 0, function () {
var n, x_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
e.preventDefault();
if (ok.disabled)
return [2];
if (!pw.value) {
er.textContent = 'اكتب كلمة السرّ';
return [2];
}
ok.disabled = true;
ok.textContent = '⏳ لحظة…';
er.textContent = '';
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, GMTPw.check({ id: s.id }, pw.value)];
case 2:
if (!(_a.sent()))
er.textContent = 'كلمة السرّ غلط';
else if (global.GMTAccount.needsServerSession())
er.textContent = 'ما زبط هلّق — جرّب بعد شوي';
else {
try {
localStorage.removeItem(ASK_LATER);
n = document.getElementById('sess-note');
if (n)
n.remove();
}
catch (_) { }
o.remove();
if (global.GMTUI && GMTUI.toast)
GMTUI.toast('✅ تمام، حسابك صار محميّ', 'ok');
return [2];
}
return [3, 4];
case 3:
x_1 = _a.sent();
er.textContent = 'النت ضعيف — جرّب مرّة تانية';
return [3, 4];
case 4:
ok.disabled = false;
ok.textContent = 'تأكيد';
return [2];
}
});
});
};
document.body.appendChild(o);
setTimeout(function () { try {
pw.focus();
}
catch (_) { } }, 60);
return true;
}
function sessBoot() {
return __awaiter(this, void 0, void 0, function () {
var s, k, d, good, _23;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 3, , 4]);
if (global.top !== global.self || publicPage() || /[?&]training=1/.test(location.search))
return [2];
if (/^(localhost|127\.)/.test(location.hostname) && !global.GMT_SESS_ASK)
return [2];
if (!/^(home|index|pos|orders|inventory|purchase|sales_log)\.html$/.test(currentFile()))
return [2];
s = session();
if (!s || !s.id || isAdmin())
return [2];
if (!!global.GMTAccount.needsServerSession()) return [3, 2];
k = 'gmt_sess_chk_v1', d = new Date().toISOString().slice(0, 10) + s.id;
if (localStorage.getItem(k) === d)
return [2];
return [4, rest('POST', '/rest/v1/rpc/gmt_session_ok', {})];
case 1:
good = _a.sent();
if (good === true) {
localStorage.setItem(k, d);
return [2];
}
if (good !== false)
return [2];
sessTokSet(s.id, null);
_a.label = 2;
case 2:
(function wait(n) {
var a = document.activeElement, busy = [].some.call(document.querySelectorAll('[data-gmt-modal],#gmt-intro,#gmt-scan-ui'), function (x) { return x.getClientRects().length > 0; }) || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.value);
if (!busy) {
askSession(false);
return;
}
if (n < 40)
setTimeout(function () { wait(n + 1); }, 5000);
})(0);
return [3, 4];
case 3:
_23 = _a.sent();
return [3, 4];
case 4: return [2];
}
});
});
}
global.addEventListener('load', function () { setTimeout(sessBoot, 3500); });
function loadOpLog() {
try {
if (global.GMTOpLog || publicPage() || global.GMT_NO_OPLOG)
return;
if (/^(check|checks|central_inspector|guard_bots|guard_bots_19|test_board|system_tools)\.html$/.test(currentFile()))
return;
if (document.querySelector("script[src^=\"old/gmt-oplog.js\"]"))
return;
var s = document.createElement('script');
s.src = "old/gmt-oplog.js?v=20261215b2469";
s.defer = true;
(document.head || document.documentElement).appendChild(s);
}
catch (_) { }
}
if (document.readyState === 'loading')
document.addEventListener('DOMContentLoaded', loadOpLog);
else
loadOpLog();
try {
if (!/^(home|index)\.html$/i.test(currentFile()))
sessionStorage.setItem('gmt_tab_seen', '1');
}
catch (_) { }
global.GMTPerm = { needsLogin: needsLogin, returnTo: returnTo, can: can, adminOnly: adminOnly, guard: guard, unlock: unlock, file: currentFile, tabGrants: tabGrants };
if (!global.GMT_NO_GUARD)
guard();
(function () {
var LS = 'gmt_pin_v1', AT = 'gmt_pin_at', OK = 'gmt_pin_ok', GRACE = 30000, de = document.documentElement, off = false, lib = null, sat = 0, lastTouch = 0;
function pub() { return publicPage() || !!global.GMT_PUBLIC || /(^|\/)(store|site|search|track_order|guarantee|hiring)\.html$/i.test(location.pathname) || /[?&]training=1/.test(location.search); }
function all() { try {
return JSON.parse(localStorage.getItem(LS) || '{}') || {};
}
catch (_) {
return {};
} }
function sid() { var s = session(); return s && s.id != null ? s.id : ''; }
function admName() { try {
return sessionStorage.getItem('gmt_admin_mode') === '1' ? (sessionStorage.getItem('gmt_admin_name') || 'الإدارة') : '';
}
catch (_) {
return '';
} }
function who() { var a = admName(); return a ? 'a:' + a : sid() !== '' ? 'u:' + sid() : ''; }
function get() { var e = all()[who()]; return e && e.hash ? e : null; }
function put(e) { var A = all(); if (e)
A[who()] = e;
else
delete A[who()]; lsSet(LS, JSON.stringify(A)); }
function take(r) { var e = get(); if (!r || !r.set) {
if (e)
put(null);
return;
} if (!e || e.hash !== r.hash)
put({ salt: r.salt, hash: r.hash, bio: e && e.bio, how: e && e.how, day: e && e.day, done: e && e.done }); }
function how(v) { var e = get(); if (v && e) {
e.how = v;
if (ok())
e.day = today();
put(e);
} var h = e && e.how; return h === 'day' || h === 'idle' || h === 'leave' ? h : 'screen'; }
function done() { var e = get(); if (e && !e.done) {
e.done = 1;
put(e);
} }
function today() { return new Date(Date.now() + 108e5).toISOString().slice(0, 10); }
function away(v) { try {
if (v === undefined)
return +sessionStorage.getItem('gmt_pin_away') || 0;
if (v)
sessionStorage.setItem('gmt_pin_away', String(v));
else
sessionStorage.removeItem('gmt_pin_away');
}
catch (_) { } return 0; }
function idle(v) { if (v)
lsSet('gmt_pin_idle', String(v)); return +lsGet('gmt_pin_idle', '15') || 15; }
function touch(force) { var n = Date.now(); if (!force && n - lastTouch < 4000)
return; if (global.top === global.self && de.classList.contains('gmt-pin-on'))
return; lastTouch = n; lsSet(AT, String(n)); }
function ok() { try {
return sessionStorage.getItem(OK) === who();
}
catch (_) {
return true;
} }
function opened() { try {
sessionStorage.setItem(OK, who());
}
catch (_) { } away(0); var e = get(); if (e && e.day !== today()) {
e.day = today();
put(e);
} touch(true); if (scr)
scr.start(); }
var NL = 'gmt_pin_nolock';
function noLock(v) { if (admName() || !who())
return false; var L; try {
L = JSON.parse(lsGet(NL, '{}')) || {};
}
catch (_) {
L = {};
} if (v !== undefined) {
if (v)
L[who()] = 1;
else
delete L[who()];
lsSet(NL, JSON.stringify(L));
} return !!L[who()]; }
function need() { return !off && !pub() && !!get() && !noLock(); }
function tokNow() { try {
return admName() ? sessionStorage.getItem('gmt_adm_sess') || '' : (JSON.parse(lsGet('gmt_sess_tok_v1', '{}')) || {})[sid()] || '';
}
catch (_) {
return '';
} }
function dead(t) { try {
if (!t || tokNow() !== t)
return;
if (admName())
sessionStorage.removeItem('gmt_adm_sess');
else
sessTokSet(sid(), null);
}
catch (_) { } }
function rpc(fn, b) {
return __awaiter(this, void 0, void 0, function () { var ch, tk, e_8; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
ch = fn !== 'gmt_pin_mine', tk = ch ? '' : tokNow();
if (ch)
mq = null;
_a.label = 1;
case 1:
_a.trys.push([1, 3, 4, 5]);
return [4, rest('POST', '/rest/v1/rpc/' + fn, b || {}, null, !ch)];
case 2: return [2, _a.sent()];
case 3:
e_8 = _a.sent();
if (/لا اتصال/.test(e_8.message))
e_8.net = 1;
if (!ch && /GMT_LOGIN/.test(e_8.message))
dead(tk);
throw e_8;
case 4:
if (ch)
mq = null;
return [7];
case 5: return [2];
}
}); });
}
function login(then) { if (admName() || !global.GMTAccount.askSession())
return false; var n = 0, t = setInterval(function () { if (document.getElementById('gmt-sess-ask') && n++ < 600)
return; clearInterval(t); if (!global.GMTAccount.needsServerSession())
then(); }, 500); return true; }
function hasTok() { try {
return admName() ? !!sessionStorage.getItem('gmt_adm_sess') : !!(JSON.parse(lsGet('gmt_sess_tok_v1', '{}')) || {})[sid()];
}
catch (_) {
return false;
} }
var mq;
function mine(w) { if (mq && mq.w === w && Date.now() - mq.t < 2500)
return mq.p; var m = mq = { w: w, t: Date.now(), p: rpc('gmt_pin_mine') }; m.p.catch(function () { if (mq === m)
mq = null; }); return m.p; }
function sync(force) {
return __awaiter(this, void 0, void 0, function () {
var w, r, had;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!who() || !hasTok() || pub() || (!force && Date.now() - sat < 36e5))
return [2];
sat = Date.now();
w = who();
return [4, mine(w)];
case 1:
r = _a.sent();
if (who() !== w)
return [2];
had = !!get();
take(r);
if (r.set && !had)
opened();
if (noLock())
return [2];
if (!r.set && global.GMTPin)
global.GMTPin.cleared();
if (!ready())
ask(0);
return [2];
}
});
});
}
function ready() { var e = get(); return !who() || noLock() || (!admName() && isPending()) || !!(e && e.done); }
var asking = 0;
function ask(n) { clearTimeout(asking); if (ready() || pub())
return; if (document.readyState !== 'complete' || document.visibilityState !== 'visible' || de.classList.contains('gmt-pin-on') || busy()) {
if (n < 360)
asking = setTimeout(function () { ask(n + 1); }, n < 5 ? 3000 : 10000);
return;
} load().then(function (P) { if (!ready() && !busy())
P.settings({ must: true }); }).catch(function () { }); }
document.addEventListener('gmt:approval', function (e) { if (global.top === global.self && e.detail && !e.detail.pending)
setTimeout(function () { sync(true).catch(function () { }); }, 1500); });
function load() { return lib || (lib = new Promise(function (y, no) { var s = document.createElement('script'); s.src = "old/gmt-pin.js?v=20261215b2024"; s.onload = function () { y(global.GMTPin); }; s.onerror = function () { lib = null; s.remove(); no(new Error('النت مقطوع')); }; (document.head || de).appendChild(s); })); }
function busy() {
try {
if (typeof cart !== 'undefined' && cart && Object.keys(cart).length)
return true;
var a = document.activeElement;
if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.value && !/^(checkbox|radio|button)$/.test(a.type))
return true;
if ([].some.call(document.querySelectorAll('[data-gmt-modal],[role="dialog"][aria-modal="true"],.drw'), function (x) { return x.id !== 'gmt-lb' && x.id !== 'gmt-pin-lock' && x.getClientRects().length > 0 && getComputedStyle(x).visibility !== 'hidden'; }))
return true;
return [].some.call(document.querySelectorAll('iframe'), function (f) { try {
return !!(f.contentWindow.GMTPinCore && f.contentWindow.GMTPinCore.busy());
}
catch (_) {
return false;
} });
}
catch (_) {
return false;
}
}
function cover() {
if (!document.getElementById('gmt-pin-css')) {
var st = document.createElement('style');
st.id = 'gmt-pin-css';
st.textContent = 'html.gmt-pin-on{background:#fff}html.gmt-pin-on body{visibility:hidden!important}html.gmt-pin-on iframe{visibility:hidden!important}html.gmt-pin-on:not(.gmt-pin-ask) #gmt-lock-cine,html.gmt-pin-on:not(.gmt-pin-ask) #gmt-intro,html.gmt-pin-on:not(.gmt-pin-ask) #gmt-first-splash[data-boot]{visibility:visible!important;z-index:2147483640!important}';
(document.head || de).appendChild(st);
}
de.classList.add('gmt-pin-on');
}
function cine() {
if (document.querySelector('#gmt-lock-cine,#gmt-intro,#gmt-first-splash[data-boot]') || !global.GMTCine)
return;
var h = document.createElement('div');
h.id = 'gmt-lock-cine';
h.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483640;background:#000';
document.body.appendChild(h);
h.addEventListener('pointerdown', function () { h._end(); });
h._t0 = Date.now();
h._end = function () { if (!h.isConnected)
return; h.remove(); if (h._c)
h._c.stop(); };
try {
h._c = global.GMTCine.play(h, { sound: true, onEnd: function () { h._end(); } });
}
catch (_) { }
if (!h._c)
h._end();
}
function seenGo(go) { if (document.visibilityState === 'visible') {
cine();
go();
return;
} load().catch(function () { }); document.addEventListener('visibilitychange', function f() { if (document.visibilityState !== 'visible')
return; document.removeEventListener('visibilitychange', f); if (de.classList.contains('gmt-pin-on')) {
cine();
go();
} }); }
function lockNow() {
if (!need())
return;
try {
sessionStorage.removeItem(OK);
}
catch (_) { }
away(0);
var e0 = get();
if (e0.day) {
delete e0.day;
put(e0);
}
lsSet(AT, '0');
cover();
var go = function () { load().then(function (P) { P.lock(); }).catch(function () { var h = document.getElementById('gmt-lock-cine'); if (h)
h._end(); de.classList.remove('gmt-pin-on'); }); };
if (document.body && global.GMTUI && global.GMTUI.cover)
seenGo(go);
else
document.addEventListener('DOMContentLoaded', function () { seenGo(go); });
}
var boot = true, seen = 0;
var scr = { on: false, hit: false,
state: function () {
return __awaiter(this, void 0, void 0, function () { var _24; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!('IdleDetector' in global))
return [2, 'none'];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, navigator.permissions.query({ name: 'idle-detection' })];
case 2: return [2, (_a.sent()).state];
case 3:
_24 = _a.sent();
return [2, 'none'];
case 4: return [2];
}
}); });
},
start: function () {
return __awaiter(this, void 0, void 0, function () {
var d, _25;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (scr.on || scr.busy || global.top !== global.self || !get() || how() !== 'screen')
return [2];
scr.busy = true;
_a.label = 1;
case 1:
_a.trys.push([1, 5, , 6]);
return [4, scr.state()];
case 2:
if (!((_a.sent()) === 'granted')) return [3, 4];
d = new global.IdleDetector();
d.addEventListener('change', function () { if (d.screenState !== 'locked')
return; lsSet('gmt_pin_scr', '1'); if (how() !== 'screen' || !need() || !ok())
return; scr.hit = false; lockNow(); });
return [4, d.start({ threshold: 60000 })];
case 3:
_a.sent();
scr.on = true;
_a.label = 4;
case 4: return [3, 6];
case 5:
_25 = _a.sent();
return [3, 6];
case 6:
scr.busy = false;
return [2];
}
});
});
},
allow: function () {
return __awaiter(this, void 0, void 0, function () { var _26; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 4, , 5]);
return [4, global.IdleDetector.requestPermission()];
case 1:
if (!((_a.sent()) === 'granted')) return [3, 3];
return [4, scr.start()];
case 2:
_a.sent();
return [2, true];
case 3: return [3, 5];
case 4:
_26 = _a.sent();
return [3, 5];
case 5: return [2, false];
}
}); });
} };
function inApp() { try {
var u = new URL(document.referrer);
return u.origin === location.origin && !/(\/|\/index\.html)$/i.test(u.pathname);
}
catch (_) {
return false;
} }
function reloaded() { try {
return performance.getEntriesByType('navigation')[0].type === 'reload';
}
catch (_) {
return false;
} }
function tick() {
var fresh = boot;
boot = false;
if (de.classList.contains('gmt-pin-on')) {
if (Date.now() - sat > 60000)
sync(true).catch(function () { });
return;
}
if (!need())
return;
var q = Date.now() - (+lsGet(AT, '0') || 0), h = how(), o = ok(), a = away(), lim = idle() * 60000;
if (h === 'day') {
if (get().day !== today()) {
if (o ? q > 60000 && !busy() : q > 8000)
lockNow();
else if (!o)
opened();
}
else if (!o)
opened();
return;
}
var near = h === 'screen' && q >= 0 && q <= 60000;
if (fresh && !near && !reloaded() && (o ? h !== 'screen' && a && !document.wasDiscarded && !(inApp() && Date.now() - a < 3000) : !inApp())) {
lockNow();
return;
}
if (!o) {
if (!near && q > (h === 'idle' ? GRACE : 8000))
lockNow();
else
opened();
return;
}
if (h === 'screen') {
var slept = seen && Date.now() - seen > 90000;
seen = document.visibilityState === 'visible' ? Date.now() : 0;
if (!seen)
return;
if (a) {
q = Date.now() - Math.max(a, +lsGet(AT, '0') || 0);
away(0);
}
if (scr.hit || slept || (a && q > 60000 && (document.wasDiscarded || !scr.on || lsGet('gmt_pin_scr', '') !== '1'))) {
scr.hit = false;
lockNow();
}
return;
}
if (h === 'leave') {
if (document.visibilityState !== 'visible')
return;
if (a) {
q = Date.now() - Math.max(a, +lsGet(AT, '0') || 0);
away(0);
if (q > 3000 && (q > 20000 || !busy()))
lockNow();
}
return;
}
if (a && document.visibilityState === 'visible')
away(0);
if (h === 'idle' && q > lim && (!busy() || q > lim * 4))
lockNow();
}
global.GMTPinCore = { who: who, id: function () { return admName() ? '' : sid(); }, name: function () { var s = session() || {}; return admName() || s.display_name || s.username || ''; }, get: get, put: put, take: take, idle: idle, how: how, noLock: noLock, canNoLock: function () { return !admName() && !!who(); }, done: done, opened: opened, rpc: rpc, login: login, sync: sync, busy: busy, lockNow: lockNow, tick: tick, scr: scr, stop: function () { off = true; } };
['pointerdown', 'touchstart', 'keydown', 'wheel'].forEach(function (n) { global.addEventListener(n, function () { touch(); }, { passive: true, capture: true }); });
global.GMTPinGo = function () {
try {
if (global.top !== global.self && global.top.GMTPinGo)
return global.top.GMTPinGo();
}
catch (_) { }
if (!who())
return;
return load().then(function (P) { P.settings(); }).catch(function (e) { try {
GMTUI.toast('ما فتح: ' + e.message, 'err');
}
catch (_) { } });
};
if (global.top !== global.self)
return;
var ft = setInterval(function () {
var f = '';
try {
f = sessionStorage.getItem('gmt_pin_fresh');
}
catch (_) { }
if (!f) {
if (performance.now() > 6e5)
clearInterval(ft);
return;
}
if (!who() || !hasTok() || pub() || document.readyState !== 'complete' || document.visibilityState !== 'visible' || de.classList.contains('gmt-pin-on') || busy())
return;
try {
sessionStorage.removeItem('gmt_pin_fresh');
}
catch (_) { }
sync(true).catch(function () { });
}, 3000);
tick();
setInterval(tick, 20000);
scr.start();
var going = false;
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible')
tick();
else if (!going && need() && ok() && !de.classList.contains('gmt-pin-on'))
away(Date.now()); });
global.addEventListener('pagehide', function () { going = true; if (document.visibilityState === 'visible')
away(0); });
['focus', 'resume'].forEach(function (n) { (n === 'resume' ? document : global).addEventListener(n, function () { if (document.visibilityState === 'visible' && away())
tick(); }); });
global.addEventListener('pageshow', function (e) { going = false; if (e.persisted)
tick(); });
global.addEventListener('load', function () { tick(); setTimeout(function () { sync().catch(function () { }); }, 5000); setInterval(function () { sync().catch(function () { }); }, 6e5); });
})();
})(window);
