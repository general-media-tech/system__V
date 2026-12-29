(function (global) {
'use strict';
if (global.GMTInbox)
return;
var doc = global.document;
var PUBLIC = !!global.GMT_PUBLIC || /(^|\/)(store|site|search|track_order|guarantee|hiring)\.html$/i.test(location.pathname);
function ls(k, v) { try {
if (v === undefined)
return localStorage.getItem(k);
if (v === null)
localStorage.removeItem(k);
else
localStorage.setItem(k, v);
}
catch (_) {
return null;
} }
function db() { return global.GMT_DB && global.GMT_DB.MAIN; }
function token() { return ls('gmt_inbox_token') || ''; }
var inflight = {}, kept = {};
function call(body) {
var key = JSON.stringify(body || {});
if (inflight[key])
return inflight[key];
var p = call0(body);
inflight[key] = p;
var write = !!body && body.action !== 'count' && body.action !== 'list';
if (write)
Object.keys(kept).forEach(function (k) { delete kept[k]; delete inflight[k]; });
var done = function (r) {
if (inflight[key] !== p)
return;
if (!write || !r || r.offline) {
delete inflight[key];
return;
}
kept[key] = 1;
setTimeout(function () { if (inflight[key] === p) {
delete inflight[key];
delete kept[key];
} }, 3000);
};
p.then(done, done);
return p;
}
function call0(body) {
var d = db();
if (!d)
return Promise.resolve({ ok: false, msg: 'إعداد القاعدة غير متاح' });
return fetch(d.url + '/functions/v1/notify-inbox', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: d.key, Authorization: 'Bearer ' + d.key }, body: JSON.stringify(body) })
.then(function (r) { return r.json().catch(function () { return { ok: false, msg: 'ردّ غير مفهوم' }; }); })
.then(function (j) { if (j && j.err === 'token') {
ls('gmt_inbox_token', null);
} return j; })
.catch(function () { return { ok: false, offline: true, msg: 'تعذّر الاتصال — تحقّق من الإنترنت' }; });
}
function withToken(o) { o.token = token(); return o.token ? call(o) : Promise.resolve({ ok: false, err: 'token', msg: 'الجهاز غير موثَّق' }); }
function viaPush() {
return __awaiter(this, void 0, void 0, function () {
var reg, sub, _a, js, r, _1;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
_b.trys.push([0, 5, , 6]);
if (!('serviceWorker' in navigator))
return [2, null];
return [4, Promise.race([navigator.serviceWorker.ready, new Promise(function (r) { setTimeout(function () { r(null); }, 2500); })])];
case 1:
reg = _b.sent();
_a = reg && reg.pushManager;
if (!_a) return [3, 3];
return [4, reg.pushManager.getSubscription()];
case 2:
_a = (_b.sent());
_b.label = 3;
case 3:
sub = _a;
if (!sub)
return [2, null];
js = sub.toJSON();
if (!js || !js.keys || !js.keys.auth)
return [2, null];
return [4, call({ action: 'register', via: 'push', endpoint: js.endpoint, auth: js.keys.auth })];
case 4:
r = _b.sent();
if (r && r.ok && r.token) {
ls('gmt_inbox_token', r.token);
ls('gmt_inbox_rcpt', r.recipient || '');
}
return [2, r];
case 5:
_1 = _b.sent();
return [2, null];
case 6: return [2];
}
});
});
}
function viaPassword(pw, adminName) {
return __awaiter(this, void 0, void 0, function () {
var s, adm, body, r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
s = null;
try {
s = JSON.parse(ls('gmt_session') || 'null');
}
catch (_) { }
adm = false;
try {
adm = !!(global.GMTRole && GMTRole.isAdmin && GMTRole.isAdmin());
}
catch (_) { }
body = adm || adminName ? { action: 'register', via: 'admin', name: adminName || (global.GMTRole && GMTRole.name && GMTRole.name()) || '', pw: pw }
: (s && s.id ? { action: 'register', via: 'user', user_id: String(s.id), pw: pw } : null);
if (!body)
return [2, { ok: false, msg: 'سجّل الدخول بحسابك أوّلاً' }];
return [4, call(body)];
case 1:
r = _a.sent();
if (r && r.ok && r.token) {
ls('gmt_inbox_token', r.token);
ls('gmt_inbox_rcpt', r.recipient || '');
paint();
}
return [2, r];
}
});
});
}
var last = { unread: 0, popup: null }, timer = null, shownPopup = Number(ls('gmt_inbox_popup_seen') || 0);
function badge(n) {
var els = doc.querySelectorAll('[data-gmt-bell]');
for (var i = 0; i < els.length; i++) {
var b = els[i].querySelector('.gmt-bdg');
if (!b) {
b = doc.createElement('i');
b.className = 'gmt-bdg';
els[i].appendChild(b);
}
b.textContent = n > 99 ? '99+' : String(n || '');
b.hidden = !n;
els[i].setAttribute('aria-label', n ? 'الإشعارات — ' + n + ' غير مقروء' : 'الإشعارات');
}
}
var prevUnread = null;
function newSound(n, quiet, willPop) {
var up = prevUnread != null && n > prevUnread;
prevUnread = n;
if (!up || quiet || willPop || doc.visibilityState !== 'visible')
return;
if (global.__gmtPushSndAt && Date.now() - global.__gmtPushSndAt < 15000)
return;
if (global.__gmtLocalSndAt && Date.now() - global.__gmtLocalSndAt < 90000)
return;
try {
var v = JSON.parse(ls('gmt_inbox_snd') || '{}'), now = Date.now();
if (v.n >= n && now - v.t < 120000)
return;
ls('gmt_inbox_snd', JSON.stringify({ n: n, t: now }));
}
catch (_) { }
try {
global.GMTSound && GMTSound.cue && GMTSound.cue('notify');
}
catch (_) { }
}
function paint(o) {
return __awaiter(this, void 0, void 0, function () {
var r, willPop;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (PUBLIC)
return [2, last];
if (!!token()) return [3, 2];
return [4, viaPush()];
case 1:
_a.sent();
if (!token()) {
badge(0);
return [2, last];
}
_a.label = 2;
case 2: return [4, withToken({ action: 'count' })];
case 3:
r = _a.sent();
if (r && r.ok) {
last = r;
badge(r.unread);
try {
doc.dispatchEvent(new CustomEvent('gmt:inbox', { detail: r }));
}
catch (_) { }
willPop = !!(r.popup && r.popup !== shownPopup && !doc.getElementById('gmt-pop-bg') && !global.GMT_INBOX_PAGE);
newSound(r.unread || 0, !!(o && o.quiet === true), willPop);
if (r.popup && r.popup !== shownPopup)
popup(r.popup);
}
return [2, last];
}
});
});
}
function css() {
if (doc.getElementById('gmt-inbox-css'))
return;
var st = doc.createElement('style');
st.id = 'gmt-inbox-css';
st.textContent = '[data-gmt-bell]{position:relative;display:inline-flex;align-items:center;justify-content:center}' +
".gmt-bdg{position:absolute;top:-4px;left:-6px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#D5001C;color:#fff;font:800 11px/18px Cairo,sans-serif;font-style:normal;text-align:center;box-shadow:0 0 0 2px #fff}" +
".gmt-pop-bg{position:fixed;top:0;right:0;bottom:0;left:0;background:rgba(17,17,17,.45);z-index:2147483000;display:flex;align-items:flex-end;justify-content:center;padding:16px;font-family:Cairo,sans-serif;direction:rtl}" +
'@media(min-width:700px){.gmt-pop-bg{align-items:center}}' +
'.gmt-pop{background:#fff;color:#111;border-radius:18px;max-width:420px;width:100%;padding:18px;border-top:4px solid #D5001C;box-shadow:0 20px 50px rgba(0,0,0,.3)}' +
'.gmt-pop b{display:block;font-size:16px;margin-bottom:4px}.gmt-pop p{margin:0 0 14px;color:#4b5563;font-size:13px;line-height:1.7}' +
".gmt-pop .row{display:flex;gap:8px}\n.gmt-pop .row>*+*{margin-right:8px}.gmt-pop button{flex:1;border:0;border-radius:12px;padding:11px;font:800 13px Cairo,sans-serif;cursor:pointer}" +
'.gmt-pop .go{background:#D5001C;color:#fff}.gmt-pop .later{background:#f3f4f6;color:#111}' +
'@media (prefers-reduced-motion:no-preference){.gmt-pop{animation:gmtPopIn .18s ease-out}}@keyframes gmtPopIn{from{transform:translateY(12px);opacity:0}to{transform:none;opacity:1}}';
doc.head.appendChild(st);
}
function popup(id) {
return __awaiter(this, void 0, void 0, function () {
var r, it, bg, esc, onKey;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (doc.getElementById('gmt-pop-bg') || global.GMT_INBOX_PAGE)
return [2];
return [4, withToken({ action: 'list', box: 'inbox', limit: 30 })];
case 1:
r = _a.sent();
it = r && r.ok && (r.items || []).filter(function (x) { return x.id === id; })[0];
if (!it)
return [2];
shownPopup = id;
ls('gmt_inbox_popup_seen', String(id));
css();
bg = doc.createElement('div');
bg.className = 'gmt-pop-bg';
bg.id = 'gmt-pop-bg';
bg.setAttribute('role', 'alertdialog');
bg.setAttribute('aria-modal', 'true');
bg.setAttribute('aria-labelledby', 'gmt-pop-t');
esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
bg.innerHTML = '<div class="gmt-pop"><b id="gmt-pop-t">' + esc(it.t) + '</b><p>' + esc(it.b) + '</p><div class="row"><button class="go" type="button">افتح الآن</button><button class="later" type="button" data-gmt-close>لاحقاً</button></div></div>';
bg.setAttribute('data-gmt-modal', '');
doc.body.appendChild(bg);
onKey = function (e) { if (!bg.isConnected) {
doc.removeEventListener('keydown', onKey, true);
return;
} if (e.key === 'Escape') {
e.stopPropagation();
bg.querySelector('.later').click();
} };
doc.addEventListener('keydown', onKey, true);
try {
bg.querySelector('.go').focus();
}
catch (_) { }
try {
global.GMTSound && GMTSound.cue && GMTSound.cue('notify');
}
catch (_) { }
bg.querySelector('.go').onclick = function () { doc.removeEventListener('keydown', onKey, true); withToken({ action: 'act', ids: [id] }).then(function () { bg.remove(); location.href = it.u || 'مركز_الإشعارات.html'; }); };
bg.querySelector('.later').onclick = function () { if (!bg.isConnected)
return; doc.removeEventListener('keydown', onKey, true); bg.remove(); withToken({ action: 'snooze', ids: [id], minutes: 30 }).then(function () { shownPopup = 0; ls('gmt_inbox_popup_seen', null); }); };
return [2];
}
});
});
}
function start() {
if (PUBLIC || timer)
return;
css();
paint();
try {
var mo = new MutationObserver(function () {
var b = doc.querySelector('[data-gmt-bell]:not([data-gmt-bdg])');
if (!b)
return;
var all = doc.querySelectorAll('[data-gmt-bell]');
for (var i = 0; i < all.length; i++)
all[i].setAttribute('data-gmt-bdg', '1');
badge(last.unread || 0);
});
mo.observe(doc.body || doc.documentElement, { childList: true, subtree: true });
}
catch (_) { }
timer = setInterval(function () { if (doc.visibilityState === 'visible')
paint(); }, 60000);
doc.addEventListener('visibilitychange', function () { if (doc.visibilityState === 'visible')
paint({ quiet: true }); });
global.addEventListener('gmt-push', function () { setTimeout(paint, 1500); });
doc.addEventListener('gmt:inbox-ready', paint);
}
global.GMTInbox = {
ready: function () { return !!token(); }, paint: paint, viaPush: viaPush, viaPassword: viaPassword,
count: function () { return withToken({ action: 'count' }); },
list: function (o) { return withToken(Object.assign({ action: 'list' }, o || {})); },
act: function (action, ids, extra) { return withToken(Object.assign({ action: action }, ids === 'all' ? { all: true } : { ids: [].concat(ids) }, extra || {})).then(function (r) { paint(); return r; }); },
logout: function () { return withToken({ action: 'logout' }).then(function () { ls('gmt_inbox_token', null); badge(0); }); }
};
var talkP = null;
function talkLib() {
return talkP || (talkP = new Promise(function (ok, no) { var s = doc.createElement('script'); s.src = "old/gmt-talk.js?v=20261215b1402"; s.onload = function () { ok(global.GMTTalk); }; s.onerror = function () { talkP = null; s.remove(); no(new Error('النت مقطوع')); }; doc.head.appendChild(s); }));
}
global.GMTTalkGo = function (o) { return talkLib().then(function (T) { return o === 'list' ? T.list() : T.open(o || {}); }).catch(function (e) { try {
GMTUI.toast('ما فتحت الرسائل: ' + e.message, 'err');
}
catch (_) { } }); };
global.GMTTalkBtn = function (box, ref) {
if (!box || PUBLIC)
return;
var adm = false;
try {
adm = !!(global.GMTRole && GMTRole.isAdmin());
}
catch (_) { }
var b = doc.createElement('button');
b.type = 'button';
b.className = 'u-btn';
b.setAttribute('data-talk-btn', '');
b.style.cssText = 'width:100%;min-height:44px;margin-bottom:12px';
b.textContent = adm ? 'احكي مع النقطة عنها' : 'احكي مع الإدارة عنها';
b.onclick = function () { global.GMTTalkGo({ ref: ref }); };
box.innerHTML = '';
box.appendChild(b);
};
function talkBoot() {
if (PUBLIC || global.top !== global.self && !/[?&]talk=/.test(location.search))
return;
var m = /[?&]talk=(\d{1,12})(?:&|$)/.exec(location.search), w = false;
try {
w = !!localStorage.getItem('gmt_talk_out_v1');
}
catch (_) { }
if (m)
setTimeout(function () { global.GMTTalkGo({ talk: +m[1], fromList: true }); }, 1200);
else if (w)
setTimeout(function () { talkLib().then(function (T) { return T.flush(); }).catch(function () { }); }, 6000);
}
if (doc.readyState === 'complete')
talkBoot();
else
global.addEventListener('load', talkBoot);
if (doc.readyState === 'loading')
doc.addEventListener('DOMContentLoaded', start);
else
start();
})(window);
