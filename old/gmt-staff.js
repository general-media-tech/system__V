window.gmtInternalUI = window.gmtInternalUI || function (who) {
try {
if (window.GMT_SURFACE)
return window.GMT_SURFACE.guard(who);
}
catch (e) { }
if (window.GMT_PUBLIC === true || window.GMT_PUBLIC === 1)
return false;
return window.GMT_INTERNAL === true || window.GMT_INTERNAL === 1;
};
window._devToolsAllowed = window._devToolsAllowed || function () {
try {
if (localStorage.getItem('gmt_devtools') === '1')
return true;
}
catch (_) { }
var p = (location.pathname.split('/').pop() || '').toLowerCase();
return /^(admin_|checks|central_inspector|guard_bots|home|index)/.test(p);
};
;
(function () {
'use strict';
if (window.GMTCodeSentinel)
return;
var findings = [];
function report(sev, kind, detail) {
var f = { t: Date.now(), sev: sev, kind: kind, detail: detail };
findings.push(f);
try {
if (window.GMTWarden && GMTWarden.flag)
GMTWarden.flag({ kind: 'code', severity: sev, title: '🛰️ ' + kind, what: detail,
why: 'حارس الكود الاستباقي كشف خطراً قبل أن يلمسه المستخدم.' });
}
catch (e) { }
try {
if (window.GMTBug && GMTBug.log)
GMTBug.log({ type: 'code-sentinel', severity: sev, kind: kind, detail: detail });
}
catch (e) { }
try {
console.warn('[CodeSentinel] ' + kind + ': ' + detail);
}
catch (e) { }
}
function fnName(expr) {
if (!expr)
return null;
var m = String(expr).trim().match(/^([\w$.]+)\s*\(/);
return m ? m[1] : null;
}
function resolvable(name) {
if (!name)
return true;
if (name.indexOf('.') >= 0)
return true;
if (/^(if|for|while|return|event|this|true|false|window|document|localStorage|sessionStorage)$/.test(name))
return true;
try {
if (typeof window[name] === 'function')
return true;
return false;
}
catch (e) {
return true;
}
}
function scan() {
var t0 = Date.now();
var stats = { buttons: 0, deadBtns: 0, ids: 0, missIds: 0, imgs: 0, brokenImg: 0 };
var suspects = {};
document.querySelectorAll('[onclick]').forEach(function (el) {
stats.buttons++;
var name = fnName(el.getAttribute('onclick'));
if (name && !resolvable(name)) {
suspects[name] = (suspects[name] || 0) + 1;
}
});
document.querySelectorAll('img').forEach(function (im) {
stats.imgs++;
if (im.complete && im.naturalWidth === 0 && im.getAttribute('src')) {
stats.brokenImg++;
report('low', 'صورة مكسورة', 'الصورة «' + (im.getAttribute('src') || '').split('/').pop() + '» لم تُحمّل.');
}
});
setTimeout(function () {
Object.keys(suspects).forEach(function (name) {
if (!resolvable(name)) {
stats.deadBtns += suspects[name];
report('high', 'زر بدالة مفقودة', 'دالة «' + name + '» مستدعاة من onclick (' + suspects[name] + ' زر) لكنها غير معرّفة — الزر لن يعمل.');
}
});
var dur = Date.now() - t0;
try {
window.GMTCodeSentinel._last = {
at: Date.now(), durMs: dur, stats: stats,
clean: stats.deadBtns === 0 && stats.brokenImg === 0
};
}
catch (e) { }
}, 2200);
}
function start() {
if (document.readyState === 'complete' || document.readyState === 'interactive') {
setTimeout(scan, 600);
}
else {
document.addEventListener('DOMContentLoaded', function () { setTimeout(scan, 600); });
}
}
window.GMTCodeSentinel = {
version: '1.0',
scan: scan,
findings: function () { return findings.slice(); },
last: function () { return window.GMTCodeSentinel._last || null; },
_last: null,
selfTest: function () {
var name = 'gmt_fake_fn_' + Date.now();
var b = document.createElement('button');
b.setAttribute('onclick', name + '()');
b.style.display = 'none';
document.body && document.body.appendChild(b);
var caught = !resolvable(name);
if (b.parentNode)
b.parentNode.removeChild(b);
return { detectsDeadButton: caught };
}
};
start();
})();
;
(function () {
'use strict';
if (window.GMTInspect && window.GMTInspect.version >= 3)
return;
var VERSION = 3.0;
var LS_KEY = 'gmt_inspect3_' + (location.pathname.split('/').filter(Boolean).pop() || 'page');
var MAX = 400;
var S = {
session: 'I' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
started: Date.now(),
steps: [],
writes: [],
silent: [],
slow: [],
feats: []
};
function load() {
try {
var o = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
if (!o || !o.session)
return;
if (Date.now() - (Number(o.started) || 0) < 12 * 36e5)
S = o;
else
S.feats = o.feats || [];
}
catch (e) { }
}
function save() {
try {
['steps', 'writes', 'silent', 'slow'].forEach(function (k) {
if (S[k].length > MAX)
S[k] = S[k].slice(-MAX);
});
localStorage.setItem(LS_KEY, JSON.stringify(S));
}
catch (e) { }
}
load();
S.feats = (window.GMT_FEATURES || []).map(function (f) {
var old = (S.feats || []).filter(function (x) { return x.id === f.id; })[0];
return {
id: f.id,
t: f.title || f.t || f.id || '(ميزة بلا عنوان)',
expect: f.watch || f.expect || f.what || '—',
page: f.page || '',
status: f.status || '',
sev: f.severity || '',
tried: old ? old.tried : false,
ok: old ? old.ok : null
};
});
function role() {
return (window.GMTBug && typeof GMTBug.role === 'function' && GMTBug.role()) || window.__gmtRole || 'cashier';
}
function isAdmin() { return /admin|sovereign|owner/i.test(role()); }
function step(icon, text, extra) {
S.steps.push({ t: Date.now(), i: icon, x: text, e: extra || null });
save();
paint();
}
var netCount = 0;
var openCount = 0;
try {
var _wopen = window.open;
if (_wopen && !_wopen.__gmtWrapped) {
window.open = function () {
openCount++;
var w = _wopen.apply(window, arguments);
if (!w && !window.__gmtExtOpen && !/noopener|noreferrer/i.test(String(arguments[2] || '')) && window.GMTBug && GMTBug.log)
GMTBug.log('silent', 'المتصفّح منع فتح نافذة جديدة (منع النوافذ المنبثقة): ' + String(arguments[0] || '').slice(0, 80), { type: 'popup_blocked' });
return w;
};
window.open.__gmtWrapped = true;
}
}
catch (_) { }
document.addEventListener('visibilitychange', function () { if (document.hidden)
openCount++; });
try {
var IP = HTMLInputElement.prototype;
['click', 'showPicker'].forEach(function (m) {
var orig = IP[m];
if (typeof orig !== 'function' || orig.__gmtWrapped)
return;
IP[m] = function () { if (this.type === 'file' || this.type === 'date' || this.type === 'color')
openCount++; return orig.apply(this, arguments); };
IP[m].__gmtWrapped = true;
});
var md = navigator.mediaDevices;
if (md && md.getUserMedia && !md.getUserMedia.__gmtWrapped) {
var gum = md.getUserMedia.bind(md);
md.getUserMedia = function () { openCount++; return gum.apply(null, arguments); };
md.getUserMedia.__gmtWrapped = true;
}
}
catch (_) { }
var mutCount = 0;
try {
new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) {
var t = ms[i].target;
if (!(t && t.closest && t.closest('#gmt-bug-panel,#gmt-inspect-panel'))) {
mutCount++;
return;
}
} })
.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'style', 'open', 'src'], characterData: true });
}
catch (_) { }
function fingerprint() {
return {
dom: (document.body ? document.body.innerHTML.length : 0) + mutCount * 1000,
net: netCount + openCount * 100000,
url: location.href,
modals: document.querySelectorAll('[class*=modal]:not(.hidden),[class*=overlay]:not(.hidden),dialog[open]').length,
focus: document.activeElement ? document.activeElement.tagName : ''
};
}
var _dcScroll = 0, _dcAway = 0;
try {
document.addEventListener('scroll', function () { _dcScroll++; }, { capture: true, passive: true });
}
catch (_) { }
window.addEventListener('beforeunload', function () { _dcAway++; });
document.addEventListener('visibilitychange', function () { if (document.hidden)
_dcAway++; });
try {
var _ac = HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click = function () { if (this.hasAttribute('download')) {
_dcAway++;
try {
document.documentElement.setAttribute('data-gmt-dl', Date.now());
}
catch (_) { }
} return _ac.apply(this, arguments); };
}
catch (_) { }
try {
var _fc = HTMLInputElement.prototype.click;
HTMLInputElement.prototype.click = function () { if (this.type === 'file')
_dcAway++; return _fc.apply(this, arguments); };
}
catch (_) { }
document.addEventListener('click', function (e) {
var b = e.target.closest('button,[role=button],a[onclick],[onclick]');
if (!b)
return;
if (b.closest('.gg4,.gg4-idx,#gmt-bug-panel,#gmt-inspect-panel'))
return;
if (b.disabled)
return;
if (/^(INPUT|TEXTAREA|SELECT)$/.test(b.tagName) && !/^(button|submit|reset|image)$/i.test(b.type || ''))
return;
if (b !== e.target.closest('button,[role=button]') && b.querySelector && b.querySelector('button,[role=button],input,select,textarea'))
return;
var _a = e.target.closest('a[href]');
if (_a && (_a.target === '_blank' || /^(https?:|tel:|mailto:|whatsapp:|sms:)/i.test(_a.getAttribute('href') || '')))
return;
if (_a && !/^(#|javascript:)/i.test(_a.getAttribute('href') || '#'))
return;
if (b.hasAttribute('data-snd') || b.hasAttribute('data-snd-fx') || b.hasAttribute('data-snd-all'))
return;
var label = (b.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 44)
|| (b.getAttribute('aria-label') || b.title || '').trim().slice(0, 44)
|| (b.id ? '#' + b.id : '') || ('(زر بلا نص' + (b.className ? ' · ' + String(b.className).slice(0, 30) : '')
+ (function () {
try {
var bits = [b.tagName.toLowerCase()];
var oc = (b.getAttribute('onclick') || '').replace(/\s+/g, ' ').slice(0, 40);
if (oc)
bits.push('onclick=' + oc);
[].slice.call(b.attributes || []).forEach(function (at) { if (/^data-/.test(at.name) && bits.length < 6)
bits.push(at.name + (at.value ? '=' + String(at.value).slice(0, 20) : '')); });
var p = b.parentElement, hop = 0;
while (p && !p.id && hop < 6) {
p = p.parentElement;
hop++;
}
if (p && p.id)
bits.push('in #' + p.id);
var im = b.querySelector && b.querySelector('img[alt],svg title');
if (im)
bits.push('icon:' + (im.getAttribute('alt') || im.textContent || '').slice(0, 20));
return ' · ' + bits.join(' ');
}
catch (_) {
return '';
}
})() + ')');
step('👆', 'ضغط: ' + label);
var wasActive = /(^|[\s-])(active|selected|on)([\s-]|$)|active-tab|tab-active/.test(String(b.className || '')) || b.getAttribute('aria-selected') === 'true' || b.getAttribute('aria-pressed') === 'true';
S.feats.forEach(function (f) {
if (f.id && (b.id === f.id || (b.dataset && b.dataset.feat === f.id)))
f.tried = true;
});
var before = fingerprint(), sc0 = _dcScroll, aw0 = _dcAway + (window.__gmtSysUi || 0);
setTimeout(function () {
var after = fingerprint();
var changed = _dcScroll !== sc0 || _dcAway + (window.__gmtSysUi || 0) !== aw0 ||
Math.abs(after.dom - before.dom) > 12 ||
after.net !== before.net ||
after.url !== before.url ||
after.modals !== before.modals ||
after.focus !== before.focus;
if (!changed && !wasActive) {
var lbl = (label || '').trim();
var isClipboardOrRefresh = /نسخ|copy|📋|تحديث|refresh|🔄|إعادة|طباعة|طباعه|print|🖨|A4|حرارية|إغلاق|close|✕|رجوع|السابق|مشاركة|شارك|share|📤|تنزيل|تحميل|⬇|download|CSV|Excel|HTML|PDF/i.test(lbl) || (b.hasAttribute && b.hasAttribute('data-store-share'));
if (isClipboardOrRefresh)
return;
var msg = 'زر بلا أثر: «' + label + '» — لا طلب، لا تغيّر بالشاشة، لا نافذة.';
S.silent.push({ t: Date.now(), kind: 'dead_click', msg: msg, el: b.id || b.className || '' });
save();
if (window.GMTBug && GMTBug.log)
GMTBug.log('silent', msg, { type: 'dead_click', button: label });
}
}, 900);
}, true);
var RF = (window.__gmtRealFetch || window.fetch).bind(window);
window.__gmtRealFetch = RF;
var INNER = window.fetch.bind(window);
var _hidAt = document.hidden ? performance.now() : -1;
['visibilitychange', 'freeze'].forEach(function (k) { document.addEventListener(k, function () { _hidAt = performance.now(); }, true); });
var recentWrites = [];
window.fetch = function (input, init) {
return __awaiter(this, void 0, void 0, function () {
var url, method, isWrite, isRest, t0, res, err_1, ms, bodyStr, sig, now, cond, guarded, dup, dmsg, rec, cl;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
url = (typeof input === 'string') ? input : (input && input.url) || '';
method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
isWrite = /POST|PATCH|PUT|DELETE/.test(method);
isRest = /\/rest\/v1\//.test(url);
t0 = performance.now();
netCount++;
_b.label = 1;
case 1:
_b.trys.push([1, 3, , 4]);
return [4, INNER(input, init)];
case 2:
res = _b.sent();
return [3, 4];
case 3:
err_1 = _b.sent();
S.silent.push({ t: Date.now(), kind: 'net_fail', msg: method + ' فشل شبكياً: ' + (err_1 && err_1.message), url: url.slice(0, 160) });
save();
throw err_1;
case 4:
ms = Math.round(performance.now() - t0);
if (ms > 4000) {
S.slow.push({ t: Date.now(), ms: ms, method: method, url: url.slice(0, 160) });
save();
if (ms > 9000 && ms < 300000 && _hidAt < t0 && method !== 'HEAD' && !/sw\.js\?vc=/.test(url) && window.GMTBug && GMTBug.log) {
GMTBug.log('slow', 'طلب بطيء جداً (' + ms + 'ms) — سبب محتمل للتجميد: ' + method + ' ' + url.slice(0, 90));
}
}
if (!isWrite || !isRest)
return [2, res];
bodyStr = '';
try {
bodyStr = typeof (init && init.body) === 'string' ? init.body : JSON.stringify((init && init.body) || '');
}
catch (e) { }
sig = method + '|' + url + '|' + bodyStr.slice(0, 300);
now = Date.now();
recentWrites = recentWrites.filter(function (w) { return now - w.t < 3000; });
cond = method === 'PATCH' && (url.split('?')[1] || '').split('&').some(function (p) { return p && !/^(id|select|columns|updated_at)=/.test(p); });
guarded = cond || /[?&]updated_at=(eq\.|is\.null)/.test(url) || /\/rpc\/gmt_(track_order|welcome_info|server_now|customer_coupons)(\?|$)/.test(url);
dup = res && res.ok && !guarded ? recentWrites.filter(function (w) { return w.sig === sig && w.ok; }).length : 0;
recentWrites.push({ sig: sig, t: now, ok: !!(res && res.ok) });
if (dup >= 1) {
dmsg = '⚠️ كتابة مزدوجة: نفس ' + method + ' على نفس الصف مرتين خلال 3 ثوانٍ — هذه بصمة المضاعفة (PUR-1).';
S.silent.push({ t: now, kind: 'double_write', msg: dmsg, url: url.slice(0, 160) });
save();
if (window.GMTBug && GMTBug.log)
GMTBug.log('silent', dmsg, { type: 'double_write', url: url.slice(0, 160) });
}
rec = { t: now, method: method, url: url.slice(0, 160), status: res.status, ms: ms, verified: null, note: '' };
if (!res.ok) {
rec.verified = false;
rec.note = 'HTTP ' + res.status;
S.writes.push(rec);
save();
return [2, res];
}
if (method === 'PATCH' || method === 'POST') {
cl = null;
if (guarded && method === 'PATCH')
try {
cl = res.clone();
}
catch (_) { }
(function () {
return __awaiter(this, void 0, void 0, function () {
var empty, cj, _b, _c, _1, got, payload, keys, idm, vurl, vr, arr, row, um, uq, hit, same, condOf, badOf, bad, v2, a2, dbAdj, smsg, e_1;
return __generator(this, function (_e) {
switch (_e.label) {
case 0:
_e.trys.push([0, 11, , 12]);
empty = false;
if (!cl) return [3, 4];
_e.label = 1;
case 1:
_e.trys.push([1, 3, , 4]);
_c = (_b = JSON).parse;
return [4, cl.text()];
case 2:
cj = _c.apply(_b, [_e.sent()]);
empty = Array.isArray(cj) && !cj.length;
return [3, 4];
case 3:
_1 = _e.sent();
return [3, 4];
case 4:
if (cond) {
got = false;
try {
got = !!(Array.isArray(cj) && cj.length);
}
catch (_) { }
if (!got) {
rec.verified = 'skip';
rec.note = 'كتابة بشرط: ما انطبق أو الردّ بلا صفوف — المستدعي بيقرّر';
save();
return [2];
}
}
payload = null;
try {
payload = JSON.parse(bodyStr);
}
catch (e) {
return [2];
}
if (!payload || Array.isArray(payload))
return [2];
keys = Object.keys(payload).filter(function (k) { return typeof payload[k] !== 'object' && !/^(updated_at|created_at)$/.test(k); }).slice(0, 12);
if (!keys.length)
return [2];
if (method !== 'PATCH' || !/[?&]id=eq\./.test(url)) {
rec.verified = 'skip';
save();
return [2];
}
idm = url.match(/[?&](id=eq\.[^&]+)/);
vurl = url.split('?')[0] + '?' + idm[1] + '&select=' + keys.join(',') + (empty ? ',updated_at' : '');
return [4, RF(vurl, { headers: (init && init.headers) || {}, cache: 'no-store' })];
case 5:
vr = _e.sent();
if (!vr.ok) {
rec.verified = 'skip';
save();
return [2];
}
return [4, vr.json()];
case 6:
arr = _e.sent();
row = Array.isArray(arr) ? arr[0] : arr;
if (empty) {
um = url.match(/[?&]updated_at=(eq\.|is\.null)([^&]*)/), uq = (url.split('?')[1] || '').split('&');
hit = row && um && uq.every(function (p) { return /^(id|updated_at|select)=/.test(p); }) &&
(um[1] === 'is.null' ? row.updated_at === null : String(row.updated_at) === decodeURIComponent(um[2]));
if (!hit) {
rec.verified = 'skip';
rec.note = 'شرط التزامن ما انطبق — المستدعي بيعيد';
save();
return [2];
}
}
if (!row) {
rec.verified = false;
rec.note = 'الصف غير موجود بعد الكتابة';
save();
return [2];
}
same = function (a, b) {
if (String(a) === String(b))
return true;
var sa = String(a).trim(), sb = String(b).trim();
if (sa !== '' && sb !== '' && isFinite(Number(sa)) && isFinite(Number(sb)))
return Math.abs(Number(sa) - Number(sb)) < 1e-9;
if (/^\d{4}-\d{2}-\d{2}[T ]/.test(sa) && /^\d{4}-\d{2}-\d{2}[T ]/.test(sb)) {
var da = Date.parse(sa), db = Date.parse(sb);
if (!isNaN(da) && !isNaN(db))
return Math.abs(da - db) <= 1000;
}
return false;
};
condOf = function (k) {
var m = url.match(new RegExp('[?&]' + k + '=(eq|in)\\.([^&]+)'));
if (!m)
return null;
var v = decodeURIComponent(m[2]);
return m[1] === 'eq' ? [v] : v.replace(/^\(|\)$/g, '').split(',').map(function (s) { return s.replace(/^"|"$/g, ''); });
};
badOf = function () {
return keys.filter(function (k) {
if (payload[k] === null || payload[k] === undefined)
return false;
if (same(row[k], payload[k]))
return false;
var c = condOf(k);
if (c && c.indexOf(String(row[k])) < 0)
return false;
return true;
});
};
bad = badOf();
if (!bad.length) return [3, 10];
return [4, new Promise(function (r) { setTimeout(r, 1500); })];
case 7:
_e.sent();
return [4, RF(vurl, { headers: (init && init.headers) || {}, cache: 'no-store' })];
case 8:
v2 = _e.sent();
if (!v2.ok) return [3, 10];
return [4, v2.json()];
case 9:
a2 = _e.sent();
row = (Array.isArray(a2) ? a2[0] : a2) || row;
bad = badOf();
_e.label = 10;
case 10:
dbAdj = bad.length && /\/rest\/v1\/products\?/.test(url) && bad.every(function (k) { return k === 'cost_price'; });
if (dbAdj) {
rec.verified = true;
rec.note = 'القاعدة عدّلت cost_price تلقائياً (كلفة الصين)';
if (window.GMTBug && GMTBug.log)
GMTBug.log('info', 'ℹ️ القاعدة عدّلت تكلفة منتج تلقائياً (كلفة الصين المحسوبة) — مو خطأ', { type: 'db_adjusted', fields: bad });
}
else if (bad.length) {
rec.verified = false;
rec.note = 'لم تُطبَّق فعلياً: ' + bad.join(', ');
smsg = '🔴 كتابة صامتة الفشل: الخادم قبِل ' + method + ' لكن القيم لم تتغيّر بالقاعدة (' +
bad.join(', ') + ') — راجع صلاحيات RLS.';
S.silent.push({ t: Date.now(), kind: 'silent_write', msg: smsg, url: url.slice(0, 160) });
if (window.GMTBug && GMTBug.log)
GMTBug.log('silent', smsg, { type: 'silent_write', fields: bad });
}
else {
rec.verified = true;
}
save();
return [3, 12];
case 11:
e_1 = _e.sent();
return [3, 12];
case 12: return [2];
}
});
});
}());
}
S.writes.push(rec);
save();
return [2, res];
}
});
});
};
function pageTag() {
var p = '';
try {
p = decodeURIComponent(location.pathname + ' ' + (document.title || ''));
}
catch (_) {
p = document.title || '';
}
try {
if (window.GMTBug && GMTBug.pageId)
p += ' ' + (GMTBug.pageId() || '');
}
catch (_) { }
return p;
}
function onThisPage(f) {
if (!f.page)
return false;
var tag = pageTag();
return tag.indexOf(f.page) !== -1;
}
function isWired(f) {
try {
return !!(document.getElementById(f.id) ||
document.querySelector('[data-feat="' + String(f.id).replace(/"/g, '') + '"]'));
}
catch (_) {
return false;
}
}
function coverage() {
var mine = S.feats.filter(onThisPage);
var scope = mine.length ? mine : S.feats;
var tried = scope.filter(function (f) { return f.tried; }).length;
var wired = scope.filter(isWired).length;
return {
tried: tried, total: scope.length, wired: wired,
scoped: mine.length > 0,
unwired: scope.filter(function (f) { return !f.tried && !isWired(f); })
};
}
function report() {
var mins = Math.round((Date.now() - S.started) / 60000);
var cov = coverage();
var bugs = (window.GMTBug && GMTBug.list && GMTBug.list().length) || 0;
var L = [];
L.push('═══ تقرير المفتّش v3 ═══');
L.push('الجلسة: ' + S.session + ' · المدة: ' + mins + ' دقيقة');
L.push('المستخدم: ' + ((window.GMTBug && GMTBug.who && GMTBug.who()) || '—') + ' · الدور: ' + role());
L.push('الصفحة: ' + document.title);
L.push('الوضع: ' + ((window.GMTSandbox && GMTSandbox.active) ? '🏋️ تدريبي' : 'إنتاج'));
L.push('');
L.push('── الأرقام ──');
L.push('خطوات الرحلة: ' + S.steps.length);
L.push('كتابات على القاعدة: ' + S.writes.length +
' (✅ متحقَّقة: ' + S.writes.filter(function (w) { return w.verified === true; }).length +
' · ❌ فاشلة: ' + S.writes.filter(function (w) { return w.verified === false; }).length + ')');
L.push('🔴 أخطاء صامتة: ' + S.silent.length);
L.push('🐌 طلبات بطيئة (>4ث): ' + S.slow.length);
L.push('🐞 أخطاء الحارس: ' + bugs);
L.push('تغطية الميزات' + (cov.scoped ? ' (هذه الصفحة)' : ' (النظام كلّه)') + ': '
+ cov.tried + '/' + cov.total + ' — موصولةٌ بعلامة: ' + cov.wired);
if (cov.unwired.length) {
L.push('⚠️ ' + cov.unwired.length + ' ميزة بلا علامة تغطية (id أو data-feat)');
L.push('   ⇒ لا تُحتسب أبداً مهما استعملتَها. هذا نقصُ قياسٍ لا عطلُ ميزة.');
}
L.push('');
if (S.silent.length) {
L.push('── 🔴 الأخطاء الصامتة (الأهم) ──');
S.silent.slice(-25).forEach(function (x) {
L.push('• [' + x.kind + '] ' + x.msg + (x.url ? ' — ' + x.url : ''));
});
L.push('');
}
if (S.slow.length) {
L.push('── 🐌 البطء ──');
S.slow.slice(-10).forEach(function (x) { L.push('• ' + x.ms + 'ms ' + x.method + ' ' + x.url); });
L.push('');
}
var scope = S.feats.filter(onThisPage);
if (!scope.length)
scope = S.feats;
var untried = scope.filter(function (f) { return !f.tried; });
if (untried.length) {
L.push('── ⚪ ميزات لم تُجرَّب بعد ──');
untried.slice(0, 30).forEach(function (f) {
L.push('• ' + f.t + (f.sev ? ' [' + f.sev + ']' : '') + (isWired(f) ? '' : ' (بلا علامة)'));
L.push('    المتوقَّع: ' + f.expect);
});
if (untried.length > 30)
L.push('• … و' + (untried.length - 30) + ' ميزةً أخرى');
L.push('');
}
L.push('── 🧭 الرحلة (آخر 40 خطوة) ──');
S.steps.slice(-40).forEach(function (s) {
L.push('  ' + new Date(s.t).toLocaleTimeString('ar-SY') + ' ' + s.i + ' ' + s.x);
});
return L.join('\n');
}
function send() {
return __awaiter(this, void 0, void 0, function () {
var url, key, _ls, sig, e_2;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
_b.trys.push([0, 2, , 3]);
url = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_URL) || window.SUPABASE_URL || window.SB;
key = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_ANON_KEY) || window.SUPABASE_ANON_KEY || window.KEY;
if (!url || !key)
return [2];
_ls = S.steps[S.steps.length - 1], sig = [S.session, _ls ? _ls.t : 0, S.steps.length, S.writes.length, S.silent.length, S.slow.length].join('|');
if (S.sent === sig)
return [2];
S.sent = sig;
save();
return [4, RF(url + '/rest/v1/inspector_sessions', {
method: 'POST',
headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
keepalive: true,
body: JSON.stringify({
session_id: S.session,
user_name: (window.GMTBug && GMTBug.who && GMTBug.who()) || null,
role: role(),
page: document.title,
duration_min: Math.round((Date.now() - S.started) / 60000),
steps: S.steps.slice(-120),
silent_errors: S.silent,
slow_requests: S.slow,
writes_total: S.writes.length,
writes_failed: S.writes.filter(function (w) { return w.verified === false; }).length,
coverage: coverage(),
training: !!(window.GMTSandbox && GMTSandbox.active),
report: report()
})
})];
case 1:
_b.sent();
return [3, 3];
case 2:
e_2 = _b.sent();
return [3, 3];
case 3: return [2];
}
});
});
}
window.addEventListener('pagehide', send);
window.addEventListener('beforeunload', send);
setInterval(function () { if (S.silent.length)
send(); }, 5 * 60 * 1000);
function pruneInspectLogs() {
var now = Date.now();
Object.keys(localStorage).forEach(function (k) {
if (!/^gmt_?.*(inspect|journey|incident|silent|selftest|autotest)/i.test(k) || /money|ledger|config|user|token|session/i.test(k))
return;
try {
var v = JSON.parse(localStorage.getItem(k));
if (Array.isArray(v) && v.length > 200)
localStorage.setItem(k, JSON.stringify(v.slice(-200)));
var ts = v && (v.ts || v.at || v.updated_at);
if (ts && now - new Date(ts).getTime() > 7 * 864e5)
localStorage.removeItem(k);
}
catch (_) { }
});
}
function paint() {
var btn = document.getElementById('gmt-inspect-fab');
if (!gmtInternalUI('inspector')) {
if (btn)
btn.remove();
return;
}
if (!isAdmin()) {
if (btn)
btn.remove();
return;
}
if (true) {
if (btn)
btn.remove();
try {
pruneInspectLogs();
}
catch (_) { }
return;
}
if (!btn) {
btn = document.createElement('button');
btn.id = 'gmt-inspect-fab';
btn.style.cssText = 'position:fixed;left:14px;bottom:76px;z-index:2147481000;width:46px;height:46px;border-radius:50%;' +
'border:0;background:#0f172a;color:#fff;font-size:19px;cursor:pointer;box-shadow:0 8px 22px rgba(0,0,0,.35);';
btn.title = 'المفتّش — تقرير الجلسة';
btn.onclick = panel;
if (document.body)
document.body.appendChild(btn);
else {
document.addEventListener('DOMContentLoaded', function () { if (document.body)
document.body.appendChild(btn); });
return;
}
}
var n = S.silent.length;
btn.textContent = n ? '🔍' : '🔍';
btn.style.background = n ? ((window.GMTBrand && GMTBrand.red()) || '#D5001C') : '#0f172a';
}
function panel() {
var old = document.getElementById('gmt-inspect-panel');
if (old) {
old.remove();
return;
}
var d = document.createElement('div');
d.id = 'gmt-inspect-panel';
d.style.cssText = "position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147481500;background:rgba(4,6,10,.94);backdrop-filter:blur(8px);" +
'padding:16px;overflow:auto;direction:rtl;font-family:var(--gg-font,Cairo,system-ui,sans-serif);';
d.innerHTML =
'<div style="max-width:900px;margin:0 auto;background:#0f131c;border:1px solid rgba(255,255,255,.1);border-radius:20px;overflow:hidden;color:#fff">' +
'<div style="padding:14px 16px;background:#171d2a;display:flex;justify-content:space-between;align-items:center;gap:8px">' +
'<b style="font-size:15px">🔍 المفتّش — تقرير الجلسة</b>' +
'<div style="display:flex;gap:6px">' +
'<button id="gi-copy" style="background:var(--gg-red,#D5001C);color:#fff;border:0;border-radius:10px;padding:8px 13px;font:inherit;font-weight:800;font-size:12px;cursor:pointer">📋 نسخ التقرير</button>' +
'<button id="gi-clr" style="background:rgba(255,255,255,.1);color:#fff;border:0;border-radius:10px;padding:8px 13px;font:inherit;font-weight:800;font-size:12px;cursor:pointer">🗑 مسح</button>' +
'<button id="gi-x" style="background:rgba(255,255,255,.1);color:#fff;border:0;border-radius:10px;padding:8px 13px;font:inherit;font-weight:800;font-size:12px;cursor:pointer">✕</button>' +
'</div>' +
'</div>' +
'<pre style="margin:0;padding:16px;font-size:12px;line-height:1.85;white-space:pre-wrap;color:#c9d1dc;font-family:ui-monospace,monospace">' +
report().replace(/</g, '&lt;') + '</pre>' +
'</div>';
if (!document.body)
return;
document.body.appendChild(d);
d.querySelector('#gi-x').onclick = function () { d.remove(); };
d.querySelector('#gi-clr').onclick = function () {
S.steps = [];
S.writes = [];
S.silent = [];
S.slow = [];
save();
d.remove();
paint();
};
d.querySelector('#gi-copy').onclick = function () {
try {
navigator.clipboard.writeText(report());
alert('✅ نُسخ التقرير — أرسله للمطوّر.');
}
catch (e) {
alert('انسخه يدوياً من الشاشة.');
}
};
}
window.GMTInspect = {
version: VERSION,
session: S.session,
step: step,
report: report,
send: send,
open: panel,
silent: function () { return S.silent; },
writes: function () { return S.writes; },
coverage: coverage,
feature: function (id, ok) {
var f = S.feats.filter(function (x) { return x.id === id; })[0];
if (f) {
f.tried = true;
f.ok = ok !== false;
save();
}
},
reset: function () { S.steps = []; S.writes = []; S.silent = []; S.slow = []; save(); paint(); }
};
if (document.readyState === 'loading')
document.addEventListener('DOMContentLoaded', paint);
else
paint();
setTimeout(paint, 2500);
step('🚀', 'فتح الصفحة: ' + document.title);
}());
;
(function (global) {
'use strict';
var _this = this;
var DB = function () { return (global.GMT_DB && global.GMT_DB.MAIN) || null; };
var CHECKS = [
{
id: 'inv_no_items',
title: 'فواتير بلا بنود',
why: 'فاتورة محفوظة ولا منتج فيها — غالباً انقطع الحفظ في المنتصف. تُحتسب بالمبيعات وهي فارغة.',
sev: 'danger',
fix: 'افتحها من تبويب الفواتير: إما أكملها أو احذفها.',
path: '/rest/v1/invoices?select=id,inv_number,branch_key,created_at&limit=500&order=created_at.desc',
needs: function (rows, get) { return __awaiter(_this, void 0, void 0, function () {
var ids, out, i, part;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
ids = rows.map(function (r) { return r.id; }).filter(function (x) { return x != null; }), out = [];
i = 0;
_b.label = 1;
case 1:
if (!(i < ids.length)) return [3, 4];
part = ids.slice(i, i + 100).map(function (x) { return encodeURIComponent(String(x)); }).join(',');
return [4, get('/rest/v1/invoice_items?select=invoice_id&invoice_id=in.(' + part + ')&limit=20000')];
case 2:
(_b.sent()).forEach(function (x) { return out.push(x); });
_b.label = 3;
case 3:
i += 100;
return [3, 1];
case 4: return [2, out];
}
});
}); },
test: function (rows, aux) {
var has = new Set((aux || []).map(function (x) { return String(x.invoice_id); }));
var fresh = Date.now() - 5 * 60e3;
return rows.filter(function (r) { return !has.has(String(r.id)) && !(r.created_at && new Date(r.created_at).getTime() > fresh); });
},
label: function (r) { return "\u0641\u0627\u062A\u0648\u0631\u0629 #".concat(r.inv_number || r.id, " \u2014 ").concat(r.branch_key || '؟'); },
},
{
id: 'athenaeum_bad',
title: 'فاتورة أثرية غير متّسقة (INV-8)',
why: 'فاتورة «فرز قديمة» يجب أن يغطّي ترحيلها كامل الكمية دون لمس المخزون. عدم التطابق قد يظهر كـ«مختومة ولم تصل» بالتدقيق.',
sev: 'warn',
fix: 'أعد الفرز من أداة «فرز القديمة» بالجرد، أو صحّح transfer_moved للفاتورة.',
path: '/rest/v1/import_log?select=id,inv_number,items_snapshot,transfer_moved&limit=500',
test: function (rows) { return rows.filter(function (r) {
try {
var it = typeof r.items_snapshot === 'string' ? JSON.parse(r.items_snapshot) : r.items_snapshot;
it = Array.isArray(it) ? it : [];
var isAth = it.some(function (x) { return x && x.athenaeum === true; }) || /^ARC-/.test(r.inv_number || '');
if (!isAth)
return false;
var mv_1 = typeof r.transfer_moved === 'string' ? JSON.parse(r.transfer_moved) : r.transfer_moved;
mv_1 = mv_1 || {};
return it.some(function (x) { return Number(mv_1[x.id] || 0) < Number(x.qty || 0); });
}
catch (_) {
return true;
}
}); },
label: function (r) { return "\u0623\u062B\u0631\u064A\u0629 #".concat(r.inv_number || r.id, " \u2014 \u062A\u0631\u062D\u064A\u0644 \u0646\u0627\u0642\u0635"); },
},
{
id: 'void_no_reason',
title: 'إبطال مالي بلا سبب مسجَّل (ADM-4)',
why: 'كل سجلّ مالي مُبطَل يجب أن يحمل سبب الإبطال — غيابه انتهاك للأثر المحاسبي.',
sev: 'warn',
fix: 'راجع السجل وأضف سبب الإبطال، أو أعد تفعيله.',
path: '/rest/v1/gmt_manual_debts?select=id,voided,void_reason&limit=1000',
test: function (rows) { return rows.filter(function (r) { return r.voided && !r.void_reason; }); },
label: function (r) { return "\u062F\u064E\u064A\u0646 \u0645\u064F\u0628\u0637\u064E\u0644 #".concat(r.id, " \u0628\u0644\u0627 \u0633\u0628\u0628"); },
},
{
id: 'comm_no_inv',
title: 'عمولات بلا فاتورة',
why: 'عمولة مسجَّلة على فاتورة لم تعد موجودة (حُذفت). تدفع عمولة على بيع لا وجود له.',
sev: 'danger',
fix: 'احذف العمولة اليتيمة، أو أعد الفاتورة إن حُذفت غلطاً.',
path: '/rest/v1/invoice_commissions?select=id,invoice_id,amount,branch_key&limit=1000',
needs: '/rest/v1/invoices?select=id&limit=5000',
test: function (rows, aux) {
var ids = new Set((aux || []).map(function (i) { return String(i.id); }));
return rows.filter(function (c) { return c.invoice_id && !ids.has(String(c.invoice_id)); });
},
label: function (r) { return "\u0639\u0645\u0648\u0644\u0629 ".concat(Number(r.amount).toFixed(2), "$ \u2014 \u0641\u0627\u062A\u0648\u0631\u0629 \u0645\u0641\u0642\u0648\u062F\u0629 (").concat(r.invoice_id, ")"); },
},
{
id: 'neg_stock',
title: 'مخزون سالب',
why: 'كمية أقل من صفر = بِعتَ قطعاً لا تملكها. إمّا الجرد غلط أو البيع تمّ مرتين.',
sev: 'danger',
fix: 'أعد جرد الصنف فعلياً وصحّح الكمية — ثم ابحث بسجل الحركة عن سبب النزول.',
path: '/rest/v1/inventory?select=id,name,barcode,qty&qty=lt.0&limit=200',
test: function (rows) { return rows; },
label: function (r) { return "".concat(r.name || r.id, " \u2014 \u0627\u0644\u0643\u0645\u064A\u0629 ").concat(r.qty); },
},
{
id: 'dup_barcode',
title: 'باركود مكرَّر',
why: 'نفس الباركود على صنفين. المسح يختار أحدهما عشوائياً → تخصم من الصنف الخطأ.',
sev: 'warn',
fix: 'وحّد الصنفين أو غيّر باركود أحدهما.',
path: '/rest/v1/inventory?select=id,name,barcode&barcode=not.is.null&limit=5000',
test: function (rows) {
var seen = new Map(), dup = [];
rows.forEach(function (r) {
var b = String(r.barcode).trim();
if (!b)
return;
if (seen.has(b))
dup.push(r);
else
seen.set(b, r);
});
return dup;
},
label: function (r) { return "".concat(r.name, " \u2014 \u0628\u0627\u0631\u0643\u0648\u062F ").concat(r.barcode); },
},
{
id: 'dup_invoice_no',
title: 'رقم فاتورة مكرَّر',
why: 'رقمان متطابقان = فاتورة نزلت مرتين. تُحتسب المبيعات والعمولة مضاعفة.',
sev: 'danger',
fix: 'قارن البنود واحذف النسخة المكرّرة.',
path: '/rest/v1/invoices?select=id,inv_number,branch_key,total,created_at&limit=5000',
test: function (rows) {
var seen = new Map(), dup = [];
rows.forEach(function (r) {
var k = "".concat(r.branch_key, "::").concat(r.inv_number);
if (!r.inv_number)
return;
if (seen.has(k))
dup.push(r);
else
seen.set(k, r);
});
return dup;
},
label: function (r) { return "#".concat(r.inv_number, " \u2014 ").concat(r.branch_key, " \u2014 ").concat(Number(r.total || 0).toFixed(2), "$"); },
},
{
id: 'comm_unapproved_old',
title: 'عمولات مجمّدة منذ أكثر من 30 يوماً',
why: 'عمولة لم تُوافق عليها منذ شهر — إمّا نسيتها، أو الكاشير ينتظر ماله وأنت لا تعلم.',
sev: 'warn',
fix: 'راجعها من تبويب الفواتير: وافق أو ارفض.',
path: '/rest/v1/invoice_commissions?select=id,amount,branch_key,approved,created_at&approved=eq.false&limit=500',
test: function (rows) {
var cut = Date.now() - 30 * 864e5;
return rows.filter(function (r) { return r.created_at && new Date(r.created_at).getTime() < cut; });
},
label: function (r) { return "".concat(Number(r.amount).toFixed(2), "$ \u2014 ").concat(r.branch_key, " \u2014 \u0645\u0646\u0630 ").concat(_days(r.created_at), " \u064A\u0648\u0645\u0627\u064B"); },
},
{
id: 'neg_comm',
title: 'عمولات سالبة (بيع خاسر)',
why: 'بيع بأقل من سعر الجملة. سلوك مسموح ومقصود — لكنه يجب أن يخضع لمتابعتك، لا أن يمرّ بصمت.',
sev: 'info',
fix: 'راجع كل واحدة: خصم مقصود؟ أم غلطة تسعير؟ عدّلها من بطاقة العمولة.',
path: '/rest/v1/invoice_commissions?select=id,amount,branch_key,created_at&amount=lt.0&limit=300',
test: function (rows) { return rows; },
label: function (r) { return "".concat(Number(r.amount).toFixed(2), "$ \u2014 ").concat(r.branch_key, " \u2014 ").concat(_d(r.created_at)); },
},
{
id: 'order_no_customer',
title: 'طلبات بلا زبون أو هاتف',
why: 'طلب بلا اسم أو رقم = لا تستطيع تسليمه ولا متابعته.',
sev: 'warn',
fix: 'أكمل بياناته أو احذفه.',
path: '/rest/v1/gmt_orders?select=id,serial_code,name,phone,status&limit=1000',
test: function (rows) { return rows.filter(function (o) { return (!o.name || !String(o.name).trim()) || (!o.phone || !String(o.phone).trim()); }); },
label: function (o) { return "\u0637\u0644\u0628 ".concat(o.serial_code || '#' + o.id, " \u2014 ").concat(!o.name ? 'بلا اسم' : 'بلا هاتف'); },
},
{
id: 'orders_stuck',
title: 'طلبات عالقة منذ أكثر من 45 يوماً',
why: 'طلب لم يتغيّر وضعه منذ شهر ونصف — إمّا نُسي، أو الزبون ينتظر ويظن أنك نصبت عليه.',
sev: 'warn',
fix: 'تابعه أو أغلقه.',
path: '/rest/v1/gmt_orders?select=id,serial_code,name,status,created_at&limit=1000',
test: function (rows) {
var cut = Date.now() - 45 * 864e5;
var done = ['تم التسليم', 'ملغي', 'مسلّم', 'delivered', 'cancelled'];
return rows.filter(function (o) { return o.created_at && new Date(o.created_at).getTime() < cut
&& !done.includes(String(o.status || '').trim()); });
},
label: function (o) { return "".concat(o.serial_code || '#' + o.id, " \u2014 ").concat(o.name || '؟', " \u2014 \u00AB").concat(o.status || '؟', "\u00BB \u0645\u0646\u0630 ").concat(_days(o.created_at), " \u064A\u0648\u0645\u0627\u064B"); },
},
{
id: 'zero_price',
title: 'أصناف بسعر بيع صفر',
why: 'صنف سعره صفر سيُباع مجاناً بضغطة زر — وتظهر عمولة سالبة ضخمة.',
sev: 'danger',
fix: 'صحّح السعر من الجرد فوراً.',
path: '/rest/v1/inventory?select=id,name,barcode,price,qty&limit=5000',
test: function (rows) { return rows.filter(function (r) { return Number(r.price || 0) <= 0 && Number(r.qty || 0) > 0; }); },
label: function (r) { return "".concat(r.name, " \u2014 \u0627\u0644\u0633\u0639\u0631 ").concat(r.price, " \u2014 \u0627\u0644\u0643\u0645\u064A\u0629 ").concat(r.qty); },
},
{
id: 'price_below_cost',
title: 'سعر البيع أقل من التكلفة',
why: 'كل قطعة تُباع تخسر مالاً — والنظام لن يمنعك، سيسجّل الخسارة فقط.',
sev: 'warn',
fix: 'صحّح السعر أو أكّد أنها تصفية مقصودة.',
path: '/rest/v1/inventory?select=id,name,price,cost,qty&limit=5000',
test: function (rows) { return rows.filter(function (r) { return Number(r.cost || 0) > 0 && Number(r.price || 0) > 0
&& Number(r.price) < Number(r.cost) && Number(r.qty || 0) > 0; }); },
label: function (r) { return "".concat(r.name, " \u2014 \u0628\u064A\u0639 ").concat(r.price, " / \u062A\u0643\u0644\u0641\u0629 ").concat(r.cost); },
},
{
id: 'stock_no_ledger',
title: 'سجل حركة المخزون غير مُفعَّل',
why: 'بلا سجل الحركة لا يمكن إثبات كيف تغيّر أي رصيد. عند أول اختلاف بالجرد لن تعرف أين ضاعت القطعة.',
sev: 'warn',
fix: 'شغّل ملف GMT_ACCOUNTING_GUARDS.txt على القاعدة الرئيسية.',
path: '/rest/v1/stock_moves?select=id&limit=1',
test: function (rows, _aux, failed) { return (failed ? [{ id: 'x' }] : []); },
label: function () { return 'جدول stock_moves غير موجود — شغّل GMT_ACCOUNTING_GUARDS.txt'; },
},
];
var _d = function (s) { return (s ? new Date(s).toLocaleDateString('ar-EG') : '—'); };
var _days = function (s) { return (s ? Math.floor((Date.now() - new Date(s).getTime()) / 864e5) : 0); };
function q(path) {
return __awaiter(this, void 0, void 0, function () {
var db, r, m, j, _2;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
db = DB();
if (!db)
throw new Error('gmt-config.js غير محمَّل');
return [4, fetch(db.url + path, { headers: global.GMT_DB.headers(db) })];
case 1:
r = _b.sent();
if (!!r.ok) return [3, 6];
m = '';
_b.label = 2;
case 2:
_b.trys.push([2, 4, , 5]);
return [4, r.json()];
case 3:
j = _b.sent();
m = (j && (j.message || j.code)) || '';
return [3, 5];
case 4:
_2 = _b.sent();
return [3, 5];
case 5: throw new Error('HTTP ' + r.status + (m ? ' — ' + String(m).slice(0, 160) : ''));
case 6: return [2, r.json()];
}
});
});
}
function runAll(onProgress) {
return __awaiter(this, void 0, void 0, function () {
var out, CHECKS_1, CHECKS_1_1, c, rows, aux, failed, error, all, _b, e_3, hits, broken, e_4_1;
var e_4, _c;
return __generator(this, function (_e) {
switch (_e.label) {
case 0:
out = [];
_e.label = 1;
case 1:
_e.trys.push([1, 14, 15, 16]);
CHECKS_1 = __values(CHECKS), CHECKS_1_1 = CHECKS_1.next();
_e.label = 2;
case 2:
if (!!CHECKS_1_1.done) return [3, 13];
c = CHECKS_1_1.value;
rows = [], aux = null, failed = false, error = '';
all = function (p) { return (window.GMTFetchAll && /[?&]limit=\d{4,}/.test(p)) ? GMTFetchAll(q, p) : q(p); };
_e.label = 3;
case 3:
_e.trys.push([3, 10, , 11]);
return [4, all(c.path)];
case 4:
rows = _e.sent();
if (!c.needs) return [3, 9];
if (!(typeof c.needs === 'function')) return [3, 6];
return [4, c.needs(rows || [], q)];
case 5:
_b = _e.sent();
return [3, 8];
case 6: return [4, all(c.needs)];
case 7:
_b = _e.sent();
_e.label = 8;
case 8:
aux = _b;
_e.label = 9;
case 9: return [3, 11];
case 10:
e_3 = _e.sent();
failed = true;
error = (e_3 && e_3.message) || String(e_3);
return [3, 11];
case 11:
hits = [];
try {
hits = c.test(rows || [], aux, failed) || [];
}
catch (e) {
hits = [];
if (!failed) {
failed = true;
error = 'خطأ في منطق الفحص: ' + ((e && e.message) || e);
}
}
broken = failed && c.id !== 'stock_no_ledger';
out.push(__assign(__assign({}, c), { hits: broken ? [] : hits, failed: broken, error: broken ? error : '' }));
if (onProgress)
onProgress(out.length, CHECKS.length);
_e.label = 12;
case 12:
CHECKS_1_1 = CHECKS_1.next();
return [3, 2];
case 13: return [3, 16];
case 14:
e_4_1 = _e.sent();
e_4 = { error: e_4_1 };
return [3, 16];
case 15:
try {
if (CHECKS_1_1 && !CHECKS_1_1.done && (_c = CHECKS_1.return)) _c.call(CHECKS_1);
}
finally { if (e_4) throw e_4.error; }
return [7];
case 16: return [2, out];
}
});
});
}
function open() {
var bg = document.getElementById('gmt-health-bg');
if (bg)
bg.remove();
bg = document.createElement('div');
bg.id = 'gmt-health-bg';
bg.className = 'gmt-modal-bg';
bg.innerHTML = "\n      <div class=\"gmt-modal\" style=\"max-width:660px;\">\n        <div style=\"padding:16px 18px;border-bottom:1px solid var(--gmt-line,#E5E7EB);display:flex;align-items:center;justify-content:space-between;\">\n          <div>\n            <div class=\"gmt-strong\" style=\"font-size:15px;\">\uD83E\uDE7A \u0641\u062D\u0635 \u0635\u062D\u0629 \u0627\u0644\u0642\u0627\u0639\u062F\u0629</div>\n            <div class=\"gmt-muted\" style=\"font-size:11px;font-weight:700;\">\u0642\u0631\u0627\u0621\u0629 \u0641\u0642\u0637 \u2014 \u0644\u0627 \u064A\u0639\u062F\u0651\u0644 \u0634\u064A\u0626\u0627\u064B</div>\n          </div>\n          <button class=\"gmt-btn gmt-btn--ghost\" id=\"gh-x\" style=\"padding:6px 11px;\">\u2715</button>\n        </div>\n        <div id=\"gh-body\" style=\"padding:16px;\">\n          <div class=\"gmt-empty\"><div class=\"gmt-empty__icon\">\u23F3</div>\n            <div class=\"gmt-empty__title\">\u062C\u0627\u0631\u064D \u0627\u0644\u0641\u062D\u0635\u2026</div>\n            <div class=\"gmt-empty__text\" id=\"gh-prog\">0 / ".concat(CHECKS.length, "</div></div>\n        </div>\n      </div>");
document.body.appendChild(bg);
bg.querySelector('#gh-x').onclick = function () { return bg.remove(); };
bg.onclick = function (e) { if (e.target === bg)
bg.remove(); };
runAll(function (i, n) {
var p = document.getElementById('gh-prog');
if (p)
p.textContent = "".concat(i, " / ").concat(n);
}).then(render).catch(function (e) {
document.getElementById('gh-body').innerHTML =
"<div class=\"gmt-empty\"><div class=\"gmt-empty__icon\">\u26A0\uFE0F</div>\n         <div class=\"gmt-empty__title\">\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0641\u062D\u0635</div>\n         <div class=\"gmt-empty__text\">".concat(e.message, "<br>\u062A\u0623\u0643\u062F \u0645\u0646 \u062A\u062D\u0645\u064A\u0644 gmt-config.js</div></div>");
});
}
function render(results) {
var bad = results.filter(function (r) { return !r.failed && r.hits.length; });
var broke = results.filter(function (r) { return r.failed; });
var good = results.length - bad.length - broke.length;
var SEV = { danger: ['🔴', 'danger'], warn: ['🟠', 'warn'], info: ['🔵', 'info'] };
var body = document.getElementById('gh-body');
if (!body)
return;
var brokeHtml = broke.length ? "<div class=\"gmt-card\" id=\"gh-broken\" style=\"margin-bottom:11px;border:1.5px solid #F59E0B;\">\n        <div class=\"gmt-strong\" style=\"font-size:13.5px;margin-bottom:6px;\">\u26A0\uFE0F ".concat(broke.length, " \u0641\u062D\u0635\u0627\u064B \u062A\u0639\u0630\u0651\u0631 \u062A\u0634\u063A\u064A\u0644\u0647 \u2014 \u0646\u062A\u064A\u062C\u062A\u0647 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641\u0629 (\u0644\u064A\u0633 \u0633\u0644\u064A\u0645\u0627\u064B)</div>\n        <div style=\"font-size:11.5px;font-weight:700;line-height:1.9;\">\n          ").concat(broke.map(function (c) { return "<div data-check=\"".concat(esc(c.id), "\">\u2022 ").concat(esc(c.title), " \u2014 <span class=\"gmt-muted\">").concat(esc(c.error || 'تعذّرت القراءة'), "</span></div>"); }).join(''), "\n        </div></div>") : '';
if (!bad.length && broke.length) {
body.innerHTML = "<div style=\"display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap;\">\n          <span class=\"gmt-badge gmt-badge--ok\">\u2705 ".concat(good, " \u0641\u062D\u0635\u0627\u064B \u0633\u0644\u064A\u0645\u0627\u064B</span>\n          <span class=\"gmt-badge gmt-badge--warn\">\u26A0\uFE0F ").concat(broke.length, " \u062A\u0639\u0630\u0651\u0631</span></div>").concat(brokeHtml);
return;
}
if (!bad.length) {
body.innerHTML = "<div class=\"gmt-empty\"><div class=\"gmt-empty__icon\">\u2705</div>\n        <div class=\"gmt-empty__title\">\u0627\u0644\u0642\u0627\u0639\u062F\u0629 \u0633\u0644\u064A\u0645\u0629</div>\n        <div class=\"gmt-empty__text\">".concat(results.length, " \u0641\u062D\u0635\u0627\u064B \u2014 \u0635\u0641\u0631 \u0645\u0644\u0627\u062D\u0638\u0627\u062A.</div></div>");
return;
}
bad.sort(function (a, b) { return ({ danger: 0, warn: 1, info: 2 }[a.sev] - { danger: 0, warn: 1, info: 2 }[b.sev]); });
body.innerHTML = "\n      <div style=\"display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap;\">\n        <span class=\"gmt-badge gmt-badge--ok\">\u2705 ".concat(good, " \u0641\u062D\u0635\u0627\u064B \u0633\u0644\u064A\u0645\u0627\u064B</span>\n        <span class=\"gmt-badge gmt-badge--danger\">\u26A0\uFE0F ").concat(bad.length, " \u0641\u064A\u0647\u0627 \u0645\u0644\u0627\u062D\u0638\u0627\u062A</span>\n        ").concat(broke.length ? "<span class=\"gmt-badge gmt-badge--warn\">\u26A0\uFE0F ".concat(broke.length, " \u062A\u0639\u0630\u0651\u0631</span>") : '', "\n      </div>\n      ").concat(brokeHtml, "\n      ").concat(bad.map(function (c) {
var _b = __read(SEV[c.sev] || SEV.info, 2), icon = _b[0], cls = _b[1];
var shown = c.hits.slice(0, 8);
return "<div class=\"gmt-card gmt-card--accent\" style=\"margin-bottom:11px;\">\n          <div style=\"display:flex;align-items:center;gap:8px;margin-bottom:6px;\">\n            <span style=\"font-size:15px;\">".concat(icon, "</span>\n            <span class=\"gmt-strong\" style=\"font-size:13.5px;\">").concat(c.title, "</span>\n            <span class=\"gmt-badge gmt-badge--").concat(cls, "\">").concat(c.hits.length, "</span>\n          </div>\n          <div class=\"gmt-muted\" style=\"font-size:11.5px;font-weight:600;line-height:1.75;margin-bottom:8px;\">").concat(c.why, "</div>\n          <div style=\"background:var(--gmt-surface-2,#F9FAFB);border-radius:8px;padding:9px 11px;font-size:11.5px;font-weight:700;line-height:1.9;\">\n            ").concat(shown.map(function (h) { return "<div>\u2022 ".concat(esc(c.label(h)), "</div>"); }).join(''), "\n            ").concat(c.hits.length > shown.length ? "<div class=\"gmt-muted\">\u2026\u0648".concat(c.hits.length - shown.length, " \u063A\u064A\u0631\u0647\u0627</div>") : '', "\n          </div>\n          <div style=\"margin-top:8px;font-size:11.5px;font-weight:800;color:var(--gmt-red,#D5001C);\">\uD83D\uDD27 ").concat(c.fix, "</div>\n        </div>");
}).join(''));
}
var esc = function (s) { return String(s !== null && s !== void 0 ? s : '').replace(/[&<>"]/g, function (c) {
return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]);
}); };
function freeSlot() {
var H = 44, GAP = 10, taken = [];
document.querySelectorAll('body *').forEach(function (el) {
if (el.id === 'gmt-health-btn')
return;
var cs = getComputedStyle(el);
if (cs.position !== 'fixed' || cs.display === 'none')
return;
var r = el.getBoundingClientRect();
if (r.width > 120 || r.height > 120 || !r.width)
return;
if (r.left >= 90)
return;
taken.push([innerHeight - r.bottom, innerHeight - r.top]);
});
var y = 16;
for (var g = 0; g < 20; g++) {
if (!taken.some(function (_b) {
var _c = __read(_b, 2), lo = _c[0], hi = _c[1];
return y < hi + GAP && y + H + GAP > lo;
}))
return y;
y += H + GAP;
}
return y;
}
function mount() {
if (!window._devToolsAllowed())
return;
if (document.getElementById('gmt-health-btn'))
return;
var b = document.createElement('button');
b.id = 'gmt-health-btn';
b.textContent = '🩺';
b.title = 'فحص صحة القاعدة';
b.style.cssText = 'position:fixed;bottom:16px;left:14px;z-index:9600;width:44px;height:44px;'
+ 'border-radius:999px;border:1.5px solid #E5E7EB;background:#fff;box-shadow:0 6px 20px rgba(0,0,0,.14);'
+ 'font-size:19px;cursor:pointer;';
b.onclick = open;
document.body.appendChild(b);
setTimeout(function () { b.style.bottom = freeSlot() + 'px'; }, 1100);
}
global.GMTHealth = { open: open, runAll: runAll, mount: mount, CHECKS: CHECKS };
if (document.readyState !== 'loading')
mount();
else
document.addEventListener('DOMContentLoaded', mount);
})(window);
;
(function () {
'use strict';
if (window.GMTHealthPanel)
return;
var RED = '#D5001C';
var LS_SEEN = 'gmt_health_seen';
function cfg() {
var sniffed = (window.GMTBug && typeof GMTBug.config === 'function' && GMTBug.config()) || window.GMT_SB || null;
var url = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_URL) || window.SUPABASE_URL || window.SUPA_URL || (window.CONFIG && CONFIG.SUPABASE_URL) || (window.GMT_DB && window.GMT_DB.MAIN && window.GMT_DB.MAIN.url) || (sniffed && sniffed.url);
var key = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_ANON_KEY) || window.SUPABASE_ANON_KEY || window.SUPA_KEY || (window.CONFIG && CONFIG.SUPABASE_ANON_KEY) || (window.GMT_DB && window.GMT_DB.MAIN && window.GMT_DB.MAIN.key) || (sniffed && sniffed.key);
return url && key ? { url: String(url).replace(/\/$/, ''), key: key } : null;
}
var F = function (p, q) {
var c = cfg();
if (!c)
return Promise.reject(new Error('لا توجد إعدادات قاعدة بالصفحة'));
return (window.__gmtRealFetch || fetch)(c.url + '/rest/v1/' + p + (q || ''), {
headers: { apikey: c.key, Authorization: 'Bearer ' + c.key },
}).then(function (r) { return (r.ok ? r.json() : r.text().then(function (t) { throw new Error('HTTP ' + r.status + ' — ' + t.slice(0, 120)); })); });
};
var ago = function (iso) {
var m = Math.round((Date.now() - new Date(iso)) / 60000);
if (m < 1)
return 'الآن';
if (m < 60)
return "\u0642\u0628\u0644 ".concat(m, " \u062F");
if (m < 1440)
return "\u0642\u0628\u0644 ".concat(Math.round(m / 60), " \u0633");
return "\u0642\u0628\u0644 ".concat(Math.round(m / 1440), " \u064A\u0648\u0645");
};
var esc = function (s) { return String(s == null ? '' : s).replace(/[<>&]/g, function (c) { return ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]); }); };
var rows = [], seen = 0, filt = { sev: '', branch: '', page: '', range: 1 };
function styles() {
if (document.getElementById('gmt-hp-css'))
return;
var s = document.createElement('style');
s.id = 'gmt-hp-css';
s.textContent = "\n    .hp-ov{position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147482500;background:rgba(6,8,11,.88);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:12px;font-family:Cairo,Arial,sans-serif;direction:rtl}\n    .hp-w{background:#11151c;border:1px solid #232b38;border-radius:18px;width:100%;max-width:880px;;max-height:92vh;display:flex;flex-direction:column;color:#e6eaf0}\n    .hp-h{padding:14px 16px;border-bottom:1px solid #232b38}\n    .hp-tabs{display:flex;gap:6px;margin-top:10px;flex-wrap:wrap}\n.hp-tabs>*{margin:calc(6px / 2) calc(6px / 2)}\n    .hp-tab{background:#1a212b;border:1px solid #283040;color:#9fa9b7;border-radius:99px;padding:7px 13px;font-size:12px;font-weight:800;cursor:pointer;font-family:inherit}\n    .hp-tab.on{background:".concat(RED, ";color:#fff;border-color:").concat(RED, "}\n    .hp-b{overflow:auto;padding:12px 14px;display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;display:grid;grid-gap:8px;gap:8px}\n@supports not (display:grid){.hp-b>*{box-sizing:border-box;-webkit-flex:0 0 auto;flex:0 0 auto;width:calc(100.000% - 8px);margin:calc(8px / 2) calc(8px / 2)}}\n    .hp-row{background:#161d26;border:1px solid #232b38;border-radius:12px;padding:11px 12px}\n    .hp-row.crit{border-right:4px solid ").concat(RED, "}\n    .hp-row.warn{border-right:4px solid #b45309}\n    .hp-top{display:flex;justify-content:space-between;gap:8px;align-items:flex-start}\n.hp-top>*+*{margin-right:8px}\n    .hp-t{font-weight:900;font-size:13.5px}\n    .hp-m{font-size:12.5px;color:#c3cbd6;font-weight:600;line-height:1.75;margin-top:4px}\n    .hp-meta{font-size:11px;color:#7d8797;font-weight:700;margin-top:6px;display:flex;gap:10px;flex-wrap:wrap}\n.hp-meta>*{margin:calc(10px / 2) calc(10px / 2)}\n    .hp-new{background:").concat(RED, ";color:#fff;font-size:9.5px;font-weight:900;border-radius:99px;padding:2px 7px}\n    .hp-k{display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));grid-gap:8px;gap:8px;margin-bottom:6px}\n@supports not (display:grid){.hp-k>*{box-sizing:border-box;-webkit-flex:1 1 120px;flex:1 1 120px;margin:calc(8px / 2) calc(8px / 2)}}\n    .hp-card{background:#161d26;border:1px solid #232b38;border-radius:12px;padding:10px;text-align:center}\n    .hp-card b{display:block;font-size:20px;font-weight:900}\n    .hp-card span{font-size:11px;color:#818b9a;font-weight:800}\n    .hp-f{padding:11px 14px;border-top:1px solid #232b38;display:flex;gap:8px}\n.hp-f>*+*{margin-right:8px}\n    .hp-btn{border:none;border-radius:11px;padding:11px;font-weight:900;font-family:inherit;cursor:pointer;font-size:13px}\n    .hp-p{background:").concat(RED, ";color:#fff;flex:1}.hp-s{background:#1e2531;color:#aab3c0;padding:11px 15px}\n    .hp-sel{background:#0f141b;border:1px solid #283040;color:#dbe1e9;border-radius:9px;padding:7px 9px;font-size:12px;font-weight:700;font-family:inherit}\n    ");
document.head.appendChild(s);
}
function load() {
return __awaiter(this, void 0, void 0, function () {
var days, since;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
days = filt.range;
since = new Date(Date.now() - days * 864e5).toISOString();
return [4, F('gmt_telemetry', "?select=*&created_at=gte.".concat(since, "&order=created_at.desc&limit=500"))];
case 1:
rows = _b.sent();
try {
seen = +(localStorage.getItem(LS_SEEN) || 0);
}
catch (_) {
seen = 0;
}
return [2];
}
});
});
}
function digest() {
var errs = rows.filter(function (r) { return r.kind === 'error' && !r.training; });
var crit = errs.filter(function (r) { return r.severity === 'crit'; });
var byType = {};
errs.forEach(function (r) { var k = r.err_type + ' — ' + (r.message || '').slice(0, 60); byType[k] = (byType[k] || 0) + (r.count || 1); });
var top = Object.entries(byType).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 6);
var byBranch = {};
errs.forEach(function (r) { var b = r.branch || '؟'; byBranch[b] = (byBranch[b] || 0) + 1; });
var users = new Set(errs.map(function (r) { return r.user_name; }).filter(Boolean));
var sessions = rows.filter(function (r) { return r.kind === 'session'; });
return { errs: errs, crit: crit, top: top, byBranch: byBranch, users: users, sessions: sessions };
}
function render(root) {
var d = digest();
var list = d.errs.filter(function (r) {
return (!filt.sev || r.severity === filt.sev) &&
(!filt.branch || r.branch === filt.branch) &&
(!filt.page || r.page === filt.page);
});
var branches = Array.from(new Set(d.errs.map(function (r) { return r.branch; }).filter(Boolean)));
var pages = Array.from(new Set(d.errs.map(function (r) { return r.page; }).filter(Boolean)));
root.querySelector('#hp-body').innerHTML = "\n      <div class=\"hp-k\">\n        <div class=\"hp-card\"><b style=\"color:".concat(d.crit.length ? '#ff6b78' : '#4ade80', "\">").concat(d.crit.length, "</b><span>\u062D\u0631\u062C</span></div>\n        <div class=\"hp-card\"><b>").concat(d.errs.length, "</b><span>\u0625\u062C\u0645\u0627\u0644\u064A \u0627\u0644\u0623\u062E\u0637\u0627\u0621</span></div>\n        <div class=\"hp-card\"><b>").concat(d.users.size, "</b><span>\u0645\u0633\u062A\u062E\u062F\u0645 \u0645\u062A\u0623\u062B\u0651\u0631</span></div>\n        <div class=\"hp-card\"><b>").concat(d.sessions.length, "</b><span>\u062C\u0644\u0633\u0629 \u0645\u0633\u062C\u064E\u0651\u0644\u0629</span></div>\n      </div>\n\n      <div class=\"hp-row\" style=\"border-color:#2c3646\">\n        <div class=\"hp-t\">\uD83D\uDCCA \u0627\u0644\u0623\u0643\u062B\u0631 \u062A\u0643\u0631\u0627\u0631\u0627\u064B (").concat(filt.range === 1 ? 'اليوم' : filt.range + ' أيام', ")</div>\n        ").concat(d.top.length ? d.top.map(function (_b) {
var _c = __read(_b, 2), k = _c[0], n = _c[1];
return "<div class=\"hp-m\">\u2022 ".concat(esc(k), " <b style=\"color:#ff9aa4\">\u00D7").concat(n, "</b></div>");
}).join('') : '<div class="hp-m">لا أخطاء 🎉</div>', "\n        ").concat(Object.keys(d.byBranch).length ? "<div class=\"hp-meta\">".concat(Object.entries(d.byBranch).map(function (_b) {
var _c = __read(_b, 2), b = _c[0], n = _c[1];
return "<span>".concat(esc(b), ": ").concat(n, "</span>");
}).join(''), "</div>") : '', "\n      </div>\n\n      <div style=\"display:flex;gap:7px;flex-wrap:wrap;margin:2px 0 4px\">\n        <select class=\"hp-sel\" id=\"hp-sev\"><option value=\"\">\u0643\u0644 \u0627\u0644\u062E\u0637\u0648\u0631\u0627\u062A</option><option value=\"crit\">\uD83D\uDD34 \u062D\u0631\u062C</option><option value=\"warn\">\uD83D\uDFE0 \u062A\u062D\u0630\u064A\u0631</option></select>\n        <select class=\"hp-sel\" id=\"hp-br\"><option value=\"\">\u0643\u0644 \u0627\u0644\u0641\u0631\u0648\u0639</option>").concat(branches.map(function (b) { return "<option ".concat(filt.branch === b ? 'selected' : '', ">").concat(esc(b), "</option>"); }).join(''), "</select>\n        <select class=\"hp-sel\" id=\"hp-pg\"><option value=\"\">\u0643\u0644 \u0627\u0644\u0635\u0641\u062D\u0627\u062A</option>").concat(pages.map(function (p) { return "<option ".concat(filt.page === p ? 'selected' : '', ">").concat(esc(p), "</option>"); }).join(''), "</select>\n      </div>\n\n      ").concat(list.length ? list.map(function (r) {
var isNew = new Date(r.created_at).getTime() > seen;
return "<div class=\"hp-row ".concat(r.severity, "\">\n          <div class=\"hp-top\">\n            <div class=\"hp-t\">").concat(r.severity === 'crit' ? '🔴' : '🟠', " ").concat(esc(r.err_type), " ").concat(isNew ? '<span class="hp-new">جديد</span>' : '', "</div>\n            <div style=\"font-size:11px;color:#7d8797;font-weight:800;white-space:nowrap\">").concat(ago(r.created_at), "</div>\n          </div>\n          <div class=\"hp-m\">").concat(esc(r.message), "</div>\n          ").concat(r.detail ? "<div class=\"hp-m\" style=\"color:#8b95a4;font-size:11.5px\">\u21B3 ".concat(esc(String(r.detail).slice(0, 200)), "</div>") : '', "\n          <div class=\"hp-meta\">\n            <span>\uD83D\uDC64 ").concat(esc(r.user_name || '—'), "</span>\n            <span>\uD83C\uDFEC ").concat(esc(r.branch || '—'), "</span>\n            <span>\uD83D\uDCC4 ").concat(esc(r.page || '—'), "</span>\n            ").concat(r.count > 1 ? "<span>\uD83D\uDD01 \u00D7".concat(r.count, "</span>") : '', "\n            <span>\uD83E\uDDED ").concat(esc(String(r.session_id).slice(0, 8)), "</span>\n          </div>\n        </div>");
}).join('') : '<div class="hp-row"><div class="hp-m">لا أخطاء ضمن هذا الفلتر 🎉</div></div>', "\n    ");
root.querySelector('#hp-sev').value = filt.sev;
root.querySelector('#hp-sev').onchange = function (e) { filt.sev = e.target.value; render(root); };
root.querySelector('#hp-br').onchange = function (e) { filt.branch = e.target.value; render(root); };
root.querySelector('#hp-pg').onchange = function (e) { filt.page = e.target.value; render(root); };
}
function textReport() {
var d = digest();
var L = ['═══ صحة نظام GMT 🩺 ═══',
'المدى: آخر ' + filt.range + ' يوم · ' + new Date().toLocaleString('ar-SY'), "\u062D\u0631\u062C: ".concat(d.crit.length, " \u00B7 \u0625\u062C\u0645\u0627\u0644\u064A: ").concat(d.errs.length, " \u00B7 \u0645\u0633\u062A\u062E\u062F\u0645\u0648\u0646 \u0645\u062A\u0623\u062B\u0651\u0631\u0648\u0646: ").concat(d.users.size), '── الأكثر تكراراً ──'];
d.top.forEach(function (_b) {
var _c = __read(_b, 2), k = _c[0], n = _c[1];
return L.push("\u2022 ".concat(k, " \u00D7").concat(n));
});
L.push('── التفاصيل ──');
d.errs.slice(0, 60).forEach(function (r, i) {
return L.push("#".concat(i + 1, " [").concat(new Date(r.created_at).toLocaleString('ar-SY'), "] ").concat(r.severity === 'crit' ? '🔴' : '🟠', " ").concat(r.err_type, " \u00B7 ").concat(r.user_name || '—', " \u00B7 ").concat(r.branch || '—', " \u00B7 ").concat(r.page || '—', "\n").concat(r.message).concat(r.detail ? '\n↳ ' + String(r.detail).slice(0, 200) : ''));
});
return L.join('\n');
}
function open() {
return __awaiter(this, void 0, void 0, function () {
var ov, refresh;
var _this = this;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
styles();
ov = document.createElement('div');
ov.className = 'hp-ov';
ov.innerHTML = "<div class=\"hp-w\">\n      <div class=\"hp-h\">\n        <div style=\"display:flex;justify-content:space-between;align-items:center\">\n          <div style=\"font-weight:900;font-size:16px\">\uD83E\uDE7A \u0635\u062D\u0629 \u0627\u0644\u0646\u0638\u0627\u0645 \u2014 \u0643\u0644 \u0627\u0644\u0641\u0631\u0648\u0639</div>\n          <button class=\"hp-tab\" data-a=\"close\">\u0625\u063A\u0644\u0627\u0642</button>\n        </div>\n        <div class=\"hp-tabs\">\n          <button class=\"hp-tab on\" data-r=\"1\">\u0627\u0644\u064A\u0648\u0645</button>\n          <button class=\"hp-tab\" data-r=\"7\">\u0627\u0644\u0623\u0633\u0628\u0648\u0639</button>\n          <button class=\"hp-tab\" data-r=\"30\">\u0627\u0644\u0634\u0647\u0631</button>\n        </div>\n      </div>\n      <div class=\"hp-b\" id=\"hp-body\"><div class=\"hp-row\"><div class=\"hp-m\">\u062C\u0627\u0631\u064D \u0627\u0644\u062A\u062D\u0645\u064A\u0644\u2026</div></div></div>\n      <div class=\"hp-f\">\n        <button class=\"hp-btn hp-p\" data-a=\"copy\">\uD83D\uDCCB \u0635\u062F\u0651\u0631 \u062A\u0642\u0631\u064A\u0631\u0627\u064B \u0643\u0627\u0645\u0644\u0627\u064B</button>\n        <button class=\"hp-btn hp-s\" data-a=\"seen\">\u2713 \u0639\u0644\u0651\u0645\u062A \u0643\u0645\u0642\u0631\u0648\u0621</button>\n      </div>\n    </div>";
document.body.appendChild(ov);
refresh = function () { return __awaiter(_this, void 0, void 0, function () {
var e_5;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
_b.trys.push([0, 2, , 3]);
return [4, load()];
case 1:
_b.sent();
render(ov);
return [3, 3];
case 2:
e_5 = _b.sent();
ov.querySelector('#hp-body').innerHTML = "<div class=\"hp-row crit\"><div class=\"hp-t\">\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u062A\u062D\u0645\u064A\u0644</div><div class=\"hp-m\">".concat(esc(e_5.message), "</div><div class=\"hp-m\" style=\"color:#8b95a4\">\u062A\u0623\u0643\u0651\u062F \u0623\u0646\u0643 \u0634\u063A\u0651\u0644\u062A \u0645\u0644\u0641 <b>SCHEMA_00_telemetry.sql</b> \u0628\u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A.</div></div>");
return [3, 3];
case 3: return [2];
}
});
}); };
return [4, refresh()];
case 1:
_b.sent();
ov.addEventListener('click', function (e) { return __awaiter(_this, void 0, void 0, function () {
var r, a, t, _3, ta;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
r = e.target.closest('[data-r]'), a = e.target.closest('[data-a]');
if (!r) return [3, 2];
ov.querySelectorAll('[data-r]').forEach(function (x) { return x.classList.toggle('on', x === r); });
filt.range = +r.dataset.r;
return [4, refresh()];
case 1:
_b.sent();
return [2];
case 2:
if (!a) {
if (e.target === ov)
ov.remove();
return [2];
}
if (!(a.dataset.a === 'close')) return [3, 3];
ov.remove();
return [3, 9];
case 3:
if (!(a.dataset.a === 'seen')) return [3, 5];
try {
localStorage.setItem(LS_SEEN, Date.now());
}
catch (_) { }
a.textContent = '✓ تم';
return [4, refresh()];
case 4:
_b.sent();
return [3, 9];
case 5:
if (!(a.dataset.a === 'copy')) return [3, 9];
t = textReport();
_b.label = 6;
case 6:
_b.trys.push([6, 8, , 9]);
return [4, navigator.clipboard.writeText(t)];
case 7:
_b.sent();
a.textContent = '✓ نُسخ — ألصقه بالرسالة';
return [3, 9];
case 8:
_3 = _b.sent();
ta = document.createElement('textarea');
ta.value = t;
document.body.appendChild(ta);
ta.select();
document.execCommand('copy');
ta.remove();
a.textContent = '✓ نُسخ';
return [3, 9];
case 9: return [2];
}
});
}); });
return [2];
}
});
});
}
function mount() {
if (!window._devToolsAllowed())
return;
if (document.getElementById('gmt-hp-btn'))
return;
var b = document.createElement('button');
b.id = 'gmt-hp-btn';
b.textContent = '🩺';
b.title = 'صحة النظام';
b.style.cssText = 'position:fixed;bottom:16px;left:78px;z-index:2147482000;width:52px;height:52px;border-radius:50%;background:#0e7490;color:#fff;border:2px solid rgba(255,255,255,.2);font-size:22px;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.35);font-family:Cairo,Arial,sans-serif;';
b.onclick = open;
document.body.appendChild(b);
}
window.GMTHealthPanel = { open: open, mount: mount, report: textReport };
if (document.body)
mount();
else
document.addEventListener('DOMContentLoaded', mount, { once: true });
})();
;
(function () {
'use strict';
if (window.GMTSelfTest)
return;
var RF = (window.__gmtRealFetch || window.fetch).bind(window);
var R = [];
function cfg() {
return {
url: (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_URL) || window.SUPABASE_URL || window.SB || '',
key: (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_ANON_KEY) || window.SUPABASE_ANON_KEY || window.KEY || ''
};
}
function H() {
var c = cfg();
return { apikey: c.key, Authorization: 'Bearer ' + c.key, 'Content-Type': 'application/json' };
}
function add(status, area, title, detail, todo) {
R.push({ status: status, area: area, title: title, detail: detail || '', todo: todo || '' });
}
var ok = function (a, t, d) { add('ok', a, t, d); };
var fail = function (a, t, d, todo) { add('fail', a, t, d, todo); };
var warn = function (a, t, d, todo) { add('warn', a, t, d, todo); };
function q(path) {
return __awaiter(this, void 0, void 0, function () {
var c, r, e, _b, _c;
return __generator(this, function (_e) {
switch (_e.label) {
case 0:
c = cfg();
return [4, RF(c.url + '/rest/v1/' + path, { headers: H() })];
case 1:
r = _e.sent();
if (!!r.ok) return [3, 3];
_b = Error.bind;
_c = 'HTTP ' + r.status + ' ';
return [4, r.text().catch(function () { return ''; })];
case 2:
e = new (_b.apply(Error, [void 0, _c + (_e.sent()).slice(0, 140)]))();
e.status = r.status;
throw e;
case 3: return [2, r.json()];
}
});
});
}
function testBasics() {
return __awaiter(this, void 0, void 0, function () {
var c, e_6;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
c = cfg();
if (!c.url || !c.key) {
fail('الإعداد', 'مفاتيح Supabase غير موجودة', 'الصفحة لا تعرف عنوان القاعدة ولا المفتاح.', "① تأكّد أن ملف gmt-config.js مرفوع بجانب هذه الصفحة.\n② تأكّد أن وسمه <script src=\"old/gmt-config.js\"><\/script> موجود **قبل** باقي السكربتات.");
return [2, false];
}
ok('الإعداد', 'مفاتيح Supabase موجودة', c.url);
_b.label = 1;
case 1:
_b.trys.push([1, 3, , 4]);
return [4, q('products?select=id&limit=1')];
case 2:
_b.sent();
ok('الاتصال', 'القاعدة تستجيب', 'قراءة products نجحت.');
return [3, 4];
case 3:
e_6 = _b.sent();
fail('الاتصال', 'القاعدة لا تستجيب', e_6.message, '① تأكّد من النت.\n② تأكّد أن مشروع Supabase لم يُوقَف (Paused) — افتح لوحة Supabase.\n③ تأكّد أن المفتاح anon صحيح بـgmt-config.js.');
return [2, false];
case 4: return [2, true];
}
});
});
}
function testBots() {
var bots = [
['GMTBug', "old/gmt-core.js", '🐞 الحارس', 'لن يصل الإدارة أي خطأ يحدث عندك.'],
['GMTInspect', "old/gmt-staff.js", '🔍 المفتّش', 'لن يُلتقط أي خطأ صامت (زر بلا أثر · كتابة لم تُطبَّق · مضاعفة).'],
['GMTGuide', "old/gmt-staff.js", '🎓 النظام التعليمي', 'لا شاشات ولا دليل أزرار على هذه الصفحة.'],
['GMTSandbox', "old/gmt-staff.js", '🏋️ الوضع التدريبي', 'لا يمكن التدريب بلا خطر على هذه الصفحة.'],
['GMTUI', "old/gmt-core.js", '🎨 واجهة موحّدة', 'قد تظهر نوافذ alert بدائية.']
];
bots.forEach(function (b) {
if (window[b[0]]) {
var v = window[b[0]].version ? (' v' + window[b[0]].version) : '';
ok('البوتات', b[2] + ' محمّل' + v, '');
}
else {
fail('البوتات', b[2] + ' غير محمّل', b[3], '① هذا البوت داخل الملف ' + b[1] + ' (ضمن ملفات النظام بجذر الموقع) — تأكّد أنه مرفوع وأن المتصفح لم يحمّل نسخة قديمة منه.\n' +
'② تأكّد أن الصفحة تحمّله قبل </body>:  <script src="' + b[1] + '"></script>\n' +
'③ حدّث الصفحة بـCtrl+Shift+R.');
}
});
if (window.GMTTour && !window.GMTTour.toString().match(/start/)) {
warn('البوتات', 'قد تكون الجولة القديمة ما زالت محمّلة', 'التعليمي القديم يتعارض مع v4 ⇒ نوافذ فوق بعضها وتجميد.', 'احذف أي استدعاء لـgmt-tour.js القديم — الشاهدة الحالية كافية.');
}
if (window.GMTGuide && GMTGuide.coverage) {
var cov = GMTGuide.coverage();
if (cov.pct >= 90)
ok('التوثيق', 'تغطية أزرار هذه الصفحة ' + cov.pct + '%', '');
else
warn('التوثيق', 'تغطية الأزرار ' + cov.pct + '% فقط', cov.undocumented.length + ' زر بلا شرح.', '① افتح 🎓 ← تبويب «الأزرار» ← اقرأ القائمة الحمراء (🚨).\n② لا تستعمل تلك الأزرار على بيانات حقيقية قبل أن تفهم أثرها.\n③ أبلغ الإدارة لتُضاف للدليل.');
}
}
function testSchema() {
return __awaiter(this, void 0, void 0, function () {
var checks, i, t, cols, area, sql, e_7, missing;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
checks = [
['products', 'id,name,barcode,cost_price', 'الجرد', 'GMT_MASTER_SCHEMA_2026-07-13.sql'],
['import_log', 'id,inv_number,items_snapshot,transferred', 'المشتريات', 'GMT_MASTER_SCHEMA_2026-07-13.sql'],
['import_log', 'transfer_moved', 'المشتريات (PUR-2)', 'GMT_MASTER_SCHEMA_2026-07-13.sql'],
['gmt_orders', 'id,status,tg_msg_id', 'الأوردرات (ORD-1)', 'GMT_MASTER_SCHEMA_2026-07-13.sql'],
['gmt_orders', 'created_by,deleted_at', 'المساءلة (ORD-5)', 'GMT_MASTER_SCHEMA_2026-07-13.sql'],
['error_log', 'id,message,severity', '🐞 الحارس (BOT-2)', 'GMT_BOTS_2026-07-13.sql'],
['inspector_sessions', 'id,silent_errors', '🔍 المفتّش (BOT-3)', 'GMT_BOTS_2026-07-13.sql']
];
i = 0;
_b.label = 1;
case 1:
if (!(i < checks.length)) return [3, 6];
t = checks[i][0], cols = checks[i][1], area = checks[i][2], sql = checks[i][3];
_b.label = 2;
case 2:
_b.trys.push([2, 4, , 5]);
return [4, q(t + '?select=' + cols + '&limit=1')];
case 3:
_b.sent();
ok('القاعدة', t + ' ✓ ' + cols.split(',').length + ' عمود', area);
return [3, 5];
case 4:
e_7 = _b.sent();
missing = /column|does not exist|42703|PGRST20/.test(e_7.message);
fail('القاعدة', (missing ? 'عمود ناقص بـ' : 'جدول مفقود: ') + t, area + ' — ' + e_7.message.slice(0, 110), '① افتح Supabase ← SQL Editor.\n② شغّل الملف: ' + sql + '\n③ أعد تحميل الصفحة بـCtrl+Shift+R.\n\n⚠️ حتى تُشغّله، ميزات «' + area + '» ستفشل أو تعمل ناقصة.');
return [3, 5];
case 5:
i++;
return [3, 1];
case 6: return [2];
}
});
});
}
function testWrite() {
return __awaiter(this, void 0, void 0, function () {
var c, probe, id, r, rows, e_8, e_9;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
c = cfg();
probe = { session_id: 'SELFTEST-' + Date.now(), message: 'اختبار ذاتي — يُحذف تلقائياً', severity: 'warn', err_type: 'selftest', training: true };
id = null;
_b.label = 1;
case 1:
_b.trys.push([1, 4, , 5]);
return [4, RF(c.url + '/rest/v1/error_log', {
method: 'POST', headers: Object.assign({}, H(), { Prefer: 'return=representation' }), body: JSON.stringify(probe)
})];
case 2:
r = _b.sent();
if (!r.ok)
throw new Error('HTTP ' + r.status);
return [4, r.json()];
case 3:
rows = _b.sent();
id = Array.isArray(rows) && rows[0] ? rows[0].id : null;
if (!id)
throw new Error('الخادم قبِل الكتابة لكن لم يُرجع صفّاً');
ok('الصلاحيات', 'الكتابة على القاعدة تعمل فعلاً', 'أُنشئ صف اختبار وتحقّقنا منه.');
return [3, 5];
case 4:
e_8 = _b.sent();
fail('الصلاحيات', '🔴 الكتابة لا تُطبَّق فعلاً', e_8.message, 'هذه أخطر حالة: الخادم قد يقبل الطلب و**لا يحفظ شيئاً** (صمت RLS) ⇒ فواتير تُختم وهي لم تُحفظ.\n' +
'① Supabase ← SQL Editor ← شغّل GMT_BOTS_2026-07-13.sql (فيه سياسات RLS).\n' +
'② تأكّد أن الجدول عليه policy للـinsert لدور anon.\n' +
'③ أعد الفحص.');
return [2];
case 5:
_b.trys.push([5, 7, , 8]);
return [4, RF(c.url + '/rest/v1/error_log?id=eq.' + id, { method: 'DELETE', headers: H() })];
case 6:
_b.sent();
return [3, 8];
case 7:
e_9 = _b.sent();
return [3, 8];
case 8: return [2];
}
});
});
}
function testStock() {
return __awaiter(this, void 0, void 0, function () {
var invs, prods, _b, e_10, byId, sealedBad, expected, surplus;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
_c.trys.push([0, 6, , 7]);
return [4, q('import_log?select=inv_number,items_snapshot,transferred,transfer_moved,status&limit=500')];
case 1:
invs = _c.sent();
if (!window.GMTFetchAll) return [3, 3];
return [4, window.GMTFetchAll(q, 'products?select=id,name,germany,china,haleb')];
case 2:
_b = _c.sent();
return [3, 5];
case 3: return [4, q('products?select=id,name,germany,china,haleb&limit=2000')];
case 4:
_b = _c.sent();
_c.label = 5;
case 5:
prods = _b;
return [3, 7];
case 6:
e_10 = _c.sent();
warn('المخزون', 'تعذّر فحص سلامة المخزون', e_10.message, 'شغّل GMT_MASTER_SCHEMA أولاً ثم أعد الفحص.');
return [2];
case 7:
byId = {};
prods.forEach(function (p) { byId[String(p.id)] = p; });
sealedBad = 0;
expected = {};
invs.forEach(function (v) {
var it = v.items_snapshot;
if (typeof it === 'string') {
try {
it = JSON.parse(it);
}
catch (e) {
it = [];
}
}
if (!Array.isArray(it))
it = [];
var mv = v.transfer_moved;
if (typeof mv === 'string') {
try {
mv = JSON.parse(mv);
}
catch (e) {
mv = {};
}
}
mv = mv || {};
if (v.transferred && it.some(function (x) { return Number(mv[x.id] || 0) < Number(x.qty || 0); }))
sealedBad++;
it.forEach(function (x) {
var k = String(x.id || '');
if (k)
expected[k] = (expected[k] || 0) + Number(x.qty || 0);
});
});
surplus = [];
Object.keys(expected).forEach(function (id) {
var p = byId[id];
if (!p)
return;
var actual = (Number(p.germany) || 0) + (Number(p.china) || 0) + (Number(p.haleb) || 0);
var diff = actual - expected[id];
if (diff > 0)
surplus.push({ name: p.name, diff: diff, exp: expected[id], act: actual });
});
surplus.sort(function (a, b) { return b.diff - a.diff; });
if (surplus.length) {
fail('المخزون', '🔴 ' + surplus.length + ' قطعة مخزونها **أكبر** من مجموع فواتيرها', 'أخطرها: ' + surplus.slice(0, 5).map(function (s) { return s.name + ' (+' + s.diff + ')'; }).join(' · '), 'المخزون لا يمكن أن يزيد عن الفواتير إلا بمضاعفة كتابة (PUR-1 — أُصلح) أو تعديل يدوي.\n' +
'① هذه **بقايا** المضاعفة القديمة — الإصلاح يمنع تكرارها لكن لا يمحو الماضي.\n' +
'② افتح الجرد ← 🔗 لوحة التدقيق ← قسم «زيادة غير مبرَّرة».\n' +
'③ صحّح كل قطعة **مرة واحدة** يدوياً (صلاحية سيادية + سبب).\n' +
'④ أعد هذا الفحص — يجب أن يصبح أخضر.');
}
else {
ok('المخزون', 'لا زيادة غير مبرَّرة', 'المخزون يطابق مجموع الفواتير — لا أثر للمضاعفة.');
}
if (sealedBad) {
fail('المخزون', '⛔ ' + sealedBad + ' فاتورة مختومة «واصلة» ولم تصل كمياتها', 'بضاعة محسوبة كواصلة وهي ليست بالمخزون.', '① المشتريات ← افتح الفاتورة ← «🔓 فكّ ختم» (سيادي + سبب).\n② ثم «📦 وصلت» وأعد الترحيل بالنافذة الجديدة.\n③ أعد هذا الفحص.');
}
else {
ok('المخزون', 'لا فواتير مختومة كاذبة', '');
}
return [2];
}
});
});
}
function testAssets() {
var b = (window.GMTBrand && GMTBrand.brokenImages()) || [];
if (b.length) {
fail('الأصول', '🖼️ ' + b.length + ' صورة مفقودة (404)', b.join(' · '), 'الصور المفقودة تُظهر أيقونة مكسورة للزبون وتُبطئ الصفحة.\n' +
'① ارفع هذه الملفات إلى مجلد هذه الصفحة: ' + b.join(', ') + '\n' +
'② أو احذف وسم <img> الذي يشير إليها.\n' +
'ℹ️ مؤقتاً: gmt-brand.js يجرّب شعارك الحقيقي مكانها، وإلا يُخفيها بهدوء — لا يرسم شيئاً مكانها.');
}
else
ok('الأصول', 'كل الصور تُحمَّل', '');
if (window.GMTBrand) {
var br = GMTBrand.get();
ok('الهوية', 'البوتات تقرأ هويتك: ' + br.red, 'المصدر: ' + br.source +
' — غيّر --gmt-red بـgmt-theme.css وكل البوتات تتلوّن معك.');
}
else {
warn('الهوية', 'gmt-brand.js غير محمّل', 'البوتات ستستعمل الأحمر الافتراضي بدل هويتك، والصور المكسورة ستظهر قبيحة.', "① انسخ gmt-brand.js لمجلد هذه الصفحة.\n② أضفه **أولاً** قبل باقي البوتات:  <script src=\"old/gmt-brand.js\"><\/script>");
}
}
function testLive() {
var bugs = (window.GMTBug && GMTBug.list && GMTBug.list()) || [];
if (bugs.length) {
warn('الحيّ', '🐞 الحارس مسجّل ' + bugs.length + ' خطأ بهذه الجلسة', bugs.slice(-3).map(function (b) { return (b.msg || '').slice(0, 70); }).join(' · '), 'افتح 🩺 لوحة صحة النظام واقرأها. الحرجة أولاً.');
}
else
ok('الحيّ', 'لا أخطاء بهذه الجلسة', '');
var sil = (window.GMTInspect && GMTInspect.silent && GMTInspect.silent()) || [];
if (sil.length) {
fail('الحيّ', '🔴 ' + sil.length + ' خطأ **صامت** بهذه الجلسة', sil.slice(-3).map(function (s) { return s.msg.slice(0, 80); }).join(' | '), 'الأخطاء الصامتة هي الأخطر — النظام يبدو سليماً وهو ليس كذلك.\n' +
'① افتح 🔍 المفتّش ← «📋 نسخ التقرير».\n② أرسله للمطوّر فوراً.\n③ لا تُكمل عملاً حساساً (فواتير/ترحيل) قبل معرفة السبب.');
}
else
ok('الحيّ', 'لا أخطاء صامتة', 'لا زر بلا أثر · لا كتابة مزدوجة · لا كتابة لم تُطبَّق.');
}
function run() {
return __awaiter(this, void 0, void 0, function () {
var alive, f;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
R = [];
render(true);
return [4, testBasics()];
case 1:
alive = _b.sent();
testBots();
if (!alive) return [3, 6];
return [4, testSchema()];
case 2:
_b.sent();
return [4, testWrite()];
case 3:
_b.sent();
return [4, testStock()];
case 4:
_b.sent();
return [4, testDeep()];
case 5:
_b.sent();
_b.label = 6;
case 6:
testAssets();
testLive();
render(false);
if (window.GMTInspect && GMTInspect.step) {
f = R.filter(function (x) { return x.status === 'fail'; }).length;
GMTInspect.step('🧪', 'شغّل الفاحص الذاتي — ' + f + ' فشل من ' + R.length + ' فحص');
}
return [2];
}
});
});
}
function testDeep() {
return __awaiter(this, void 0, void 0, function () {
var comms, ids, found, foundSet, orphan, e_11, items, below, e_12, _bk, neg, _b, e_13, prods, seen, dups, e_14;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
_c.trys.push([0, 6, , 7]);
return [4, q('invoice_commissions?select=invoice_id&limit=50')];
case 1:
comms = _c.sent();
if (!(comms && comms.length)) return [3, 4];
ids = comms.map(function (c) { return c.invoice_id; }).filter(Boolean);
if (!ids.length) return [3, 3];
return [4, q('invoices?select=id&id=in.(' + ids.slice(0, 30).join(',') + ')')];
case 2:
found = _c.sent();
foundSet = {};
(found || []).forEach(function (f) { foundSet[f.id] = 1; });
orphan = ids.slice(0, 30).filter(function (id) { return !foundSet[id]; });
if (orphan.length)
fail('الترابط', 'عمولات بلا فاتورة أصلية: ' + orphan.length, 'قد تُدفع عمولة على فاتورة محذوفة.', 'راجع invoice_commissions مقابل invoices.');
else
ok('الترابط', 'كل العمولات مربوطة بفواتير ✓', 'سلامة العلاقة');
_c.label = 3;
case 3: return [3, 5];
case 4:
ok('الترابط', 'لا عمولات للفحص بعد', 'العمولات');
_c.label = 5;
case 5: return [3, 7];
case 6:
e_11 = _c.sent();
return [3, 7];
case 7:
_c.trys.push([7, 9, , 10]);
return [4, q('invoice_items?select=product_name,unit_price,cost_price,qty&limit=100')];
case 8:
items = _c.sent();
if (items && items.length) {
below = items.filter(function (it) {
return (+it.cost_price > 0) && (+it.unit_price < +it.cost_price - 0.01);
});
if (below.length)
warn('المنطق المالي', below.length + ' بند بيع تحت التكلفة', 'تحقّق أنها مخوّلة (أدمن/شريك/عرض). المنتجات: ' + below.slice(0, 3).map(function (b) { return b.product_name; }).join('، '));
else
ok('المنطق المالي', 'لا بيع تحت التكلفة غير مبرّر ✓', 'حماية السعر');
}
else
ok('المنطق المالي', 'لا بنود للفحص بعد', 'البنود');
return [3, 10];
case 9:
e_12 = _c.sent();
return [3, 10];
case 10:
_c.trys.push([10, 15, , 16]);
return [4, q('inv_columns?include_in_total=is.true&select=key_name')];
case 11:
_bk = ((_c.sent()) || []).map(function (c) { return c.key_name; }).filter(function (k) { return /^[a-z_0-9]+$/.test(k || ''); });
if (!_bk.length) return [3, 13];
return [4, q('products?select=name&or=(' + _bk.map(function (k) { return k + '.lt.0'; }).join(',') + ')&limit=20')];
case 12:
_b = _c.sent();
return [3, 14];
case 13:
_b = null;
_c.label = 14;
case 14:
neg = _b;
if (neg && neg.length)
fail('سلامة المخزون', neg.length + ' منتج بكمية سالبة!', 'خطأ منطقي — الكمية لا يجب أن تقل عن صفر. المنتجات: ' + neg.slice(0, 3).map(function (n) { return n.name; }).join('، '), 'راجع خصم المخزون (POS-ATOMIC).');
else if (neg)
ok('سلامة المخزون', 'لا كميات سالبة ✓', 'الجرد');
return [3, 16];
case 15:
e_13 = _c.sent();
return [3, 16];
case 16:
_c.trys.push([16, 18, , 19]);
return [4, q('products?select=barcode&barcode=not.is.null&limit=500')];
case 17:
prods = _c.sent();
if (prods && prods.length) {
seen = {}, dups = 0;
prods.forEach(function (p) { if (p.barcode) {
if (seen[p.barcode])
dups++;
seen[p.barcode] = 1;
} });
if (dups)
warn('التكرار', dups + ' باركود مكرّر', 'قد يسبب التباساً بالبيع. راجع المنتجات.');
else
ok('التكرار', 'لا باركود مكرّر ✓', 'المنتجات');
}
return [3, 19];
case 18:
e_14 = _c.sent();
return [3, 19];
case 19: return [2];
}
});
});
}
function render(busy) {
var d = document.getElementById('gmt-st-panel');
if (!d) {
d = document.createElement('div');
d.id = 'gmt-st-panel';
d.style.cssText = "position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147481600;background:rgba(4,6,10,.95);backdrop-filter:blur(8px);" +
'padding:16px;overflow:auto;direction:rtl;font-family:Cairo,system-ui,sans-serif;';
document.body.appendChild(d);
}
var f = R.filter(function (x) { return x.status === 'fail'; });
var w = R.filter(function (x) { return x.status === 'warn'; });
var o = R.filter(function (x) { return x.status === 'ok'; });
var verdict = busy ? '⏳ جارٍ الفحص…'
: (f.length ? '🔴 النظام غير جاهز للنشر — ' + f.length + ' مشكلة تمنعه'
: (w.length ? '🟡 يعمل، لكن ' + w.length + ' تنبيه يستحق النظر' : '✅ كل الفحوص نجحت — جاهز'));
var BR = (window.GMTBrand && GMTBrand.red()) || '#D5001C';
var vcol = busy ? '#334155' : (f.length ? BR : (w.length ? '#b45309' : '#15803d'));
var card = function (x) {
var ic = x.status === 'ok' ? '✅' : (x.status === 'warn' ? '🟡' : '🔴');
var bc = x.status === 'ok' ? 'rgba(22,163,74,.35)' : (x.status === 'warn' ? 'rgba(180,83,9,.5)' : 'rgba(192,0,18,.55)');
var bg = x.status === 'ok' ? '#131b18' : (x.status === 'warn' ? '#1c1710' : '#1c1013');
return '<div style="background:' + bg + ';border:1px solid ' + bc + ';border-radius:13px;padding:12px 14px;margin-bottom:8px">' +
'<div style="font-weight:900;font-size:13.5px;color:#fff">' + ic + ' ' + x.title +
' <span style="color:#6f7789;font-weight:700;font-size:11px">· ' + x.area + '</span></div>' +
(x.detail ? '<div style="font-size:12px;color:#aab3c4;margin-top:4px;line-height:1.8">' + String(x.detail).replace(/</g, '&lt;') + '</div>' : '') +
(x.todo ? '<div style="margin-top:8px;background:rgba(255,255,255,.05);border-right:3px solid ' + bc +
';border-radius:8px;padding:9px 11px;font-size:12px;color:#dbe1ec;line-height:2;white-space:pre-wrap">' +
'<b style="color:var(--gg-red,#ff8b96)">🛠 ماذا تفعل الآن:</b>\n' + String(x.todo).replace(/</g, '&lt;') + '</div>' : '') +
'</div>';
};
d.innerHTML =
'<div style="max-width:880px;margin:0 auto;background:#0f131c;border:1px solid rgba(255,255,255,.1);border-radius:20px;overflow:hidden;color:#fff">' +
'<div style="padding:15px 17px;background:' + vcol + ';display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
'<div><div style="font-weight:900;font-size:16px">🧪 الفاحص الذاتي</div>' +
'<div style="font-size:12.5px;opacity:.92;margin-top:2px">' + verdict + '</div></div>' +
'<div style="display:flex;gap:6px">' +
'<button id="st-run" style="background:rgba(255,255,255,.2);color:#fff;border:0;border-radius:10px;padding:8px 13px;font:inherit;font-weight:800;font-size:12px;cursor:pointer">🔄 إعادة الفحص</button>' +
'<button id="st-copy" style="background:rgba(255,255,255,.2);color:#fff;border:0;border-radius:10px;padding:8px 13px;font:inherit;font-weight:800;font-size:12px;cursor:pointer">📋 نسخ</button>' +
'<button id="st-x" style="background:rgba(0,0,0,.25);color:#fff;border:0;border-radius:10px;padding:8px 13px;font:inherit;font-weight:800;font-size:12px;cursor:pointer">✕</button>' +
'</div>' +
'</div>' +
'<div style="padding:14px 16px 20px">' +
'<div style="display:flex;gap:8px;margin-bottom:12px;font-size:12px;font-weight:900">' +
'<span style="background:rgba(192,0,18,.2);color:#ff8b96;padding:5px 11px;border-radius:9px">🔴 فشل ' + f.length + '</span>' +
'<span style="background:rgba(180,83,9,.2);color:#fbbf24;padding:5px 11px;border-radius:9px">🟡 تنبيه ' + w.length + '</span>' +
'<span style="background:rgba(22,163,74,.2);color:#4ade80;padding:5px 11px;border-radius:9px">✅ نجح ' + o.length + '</span>' +
'</div>' +
(f.length ? '<div style="font-size:13px;font-weight:900;color:#ff8b96;margin:6px 0 8px">🔴 يجب إصلاحها قبل النشر</div>' + f.map(card).join('') : '') +
(w.length ? '<div style="font-size:13px;font-weight:900;color:#fbbf24;margin:14px 0 8px">🟡 تنبيهات</div>' + w.map(card).join('') : '') +
(o.length ? '<details style="margin-top:12px"><summary style="cursor:pointer;font-size:13px;font-weight:900;color:#4ade80">✅ الفحوص الناجحة (' + o.length + ')</summary><div style="margin-top:8px">' + o.map(card).join('') + '</div></details>' : '') +
'</div>' +
'</div>';
d.querySelector('#st-x').onclick = function () { d.remove(); };
d.querySelector('#st-run').onclick = function () { run(); };
d.querySelector('#st-copy').onclick = function () {
var t = R.map(function (x) {
return (x.status === 'ok' ? '[نجح] ' : x.status === 'warn' ? '[تنبيه] ' : '[فشل] ') +
x.area + ' — ' + x.title + (x.detail ? '\n   ' + x.detail : '') + (x.todo ? '\n   ماذا تفعل: ' + x.todo.replace(/\n/g, '\n   ') : '');
}).join('\n\n');
var head = '🧪 تقرير الفاحص الذاتي · ' + new Date().toLocaleString('ar-SY') + '\nالصفحة: ' + document.title + '\n' + verdict + '\n\n';
try {
navigator.clipboard.writeText(head + t);
alert('✅ نُسخ التقرير — أرسله للمطوّر.');
}
catch (e) {
alert('انسخه يدوياً من الشاشة.');
}
};
}
function fab() {
var isAdmin = /admin|sovereign|owner/i.test((window.GMTBug && GMTBug.role && GMTBug.role()) || window.__gmtRole || '');
var b = document.getElementById('gmt-st-fab');
if (!isAdmin) {
if (b)
b.remove();
return;
}
if (b)
return;
b = document.createElement('button');
b.id = 'gmt-st-fab';
b.title = 'الفاحص الذاتي — شغّل النظام كله وافحصه';
b.textContent = '🧪';
b.style.cssText = 'position:fixed;left:14px;bottom:138px;z-index:2147481000;width:46px;height:46px;border-radius:50%;' +
'border:0;background:#0369a1;color:#fff;font-size:19px;cursor:pointer;box-shadow:0 8px 22px rgba(0,0,0,.35);';
b.onclick = run;
document.body.appendChild(b);
}
window.GMTSelfTest = { run: run, results: function () { return R; } };
if (document.readyState === 'loading')
document.addEventListener('DOMContentLoaded', fab);
else
fab();
setTimeout(fab, 2600);
}());
;
(function () {
'use strict';
if (window.GMTMoneyGuard)
return;
var R = window.GMT_MONEY_RULES || {};
var RULES = {
commissionPct: (R.commissionPct != null ? R.commissionPct : null),
cashierProfitShare: (R.cashierProfitShare != null ? R.cashierProfitShare : 0.5),
tolerance: (R.tolerance != null ? R.tolerance : 0.01),
allowBelowCostRoles: R.allowBelowCostRoles || ['admin', 'sovereign', 'partner'],
blockBelowCost: (R.blockBelowCost !== false)
};
var incidents = [];
function flag(sev, title, detail, math) {
var inc = { t: Date.now(), sev: sev, title: title, detail: detail, math: math || null };
incidents.push(inc);
try {
if (window.GMTWarden && GMTWarden.flag) {
GMTWarden.flag({
kind: 'financial', severity: sev, title: '🧮 ' + title,
what: detail, how: math ? ('الحساب المتوقّع: ' + math) : '', why: 'الحارس المالي كشف تبايناً رياضياً.'
});
}
}
catch (e) { }
try {
console.warn('[MoneyGuard] ' + title + ' — ' + detail);
}
catch (e) { }
}
var near = function (a, b) { return Math.abs((+a || 0) - (+b || 0)) <= RULES.tolerance; };
function checkCommission(item) {
if (!item || item.commission == null)
return true;
var sale = +item.sale || +item.unit_price || +item.actual_price || 0;
var cost = +item.cost || +item.purchase_price || 0;
var qty = +item.qty || 1;
var got = +item.commission || 0;
var expected;
if (RULES.commissionPct != null) {
expected = sale * qty * RULES.commissionPct;
}
else {
expected = Math.max(0, (sale - cost)) * qty * RULES.cashierProfitShare;
}
if (!near(got, expected)) {
flag('high', 'عمولة غير مطابقة', 'المنتج «' + (item.product_name || item.name || '?') + '»: النظام سجّل عمولة ' + got.toFixed(2) +
' والمتوقّع ' + expected.toFixed(2) + ' (بيع ' + sale + ' − تكلفة ' + cost + ' × ' + qty + ').', expected.toFixed(2));
return false;
}
return true;
}
function checkBelowCost(item, role) {
var sale = +item.sale || +item.unit_price || +item.actual_price || 0;
var cost = +item.cost || +item.purchase_price || 0;
if (cost > 0 && sale < cost - RULES.tolerance) {
var allowed = RULES.allowBelowCostRoles.indexOf((role || '').toLowerCase()) >= 0;
if (!allowed && RULES.blockBelowCost) {
flag('critical', 'بيع تحت التكلفة ممنوع', 'المنتج «' + (item.product_name || item.name || '?') + '»: بيع ' + sale + ' < تكلفة ' + cost +
' والدور «' + (role || 'كاشير') + '» غير مخوّل. يجب منع الحفظ.', '≥ ' + cost);
return false;
}
}
return true;
}
function checkInvoiceTotal(inv) {
if (!inv || !inv.items)
return true;
var sum = 0;
(inv.items || []).forEach(function (it) {
sum += (+it.sale || +it.unit_price || 0) * (+it.qty || 1);
});
var coupon = +inv.coupon_discount || 0;
var expected = Math.max(0, sum - coupon);
var got = +inv.total || 0;
if (!near(got, expected)) {
flag('high', 'إجمالي الفاتورة غير مطابق', 'الإجمالي المسجّل ' + got.toFixed(2) + ' والمتوقّع ' + expected.toFixed(2) +
' (مجموع البنود ' + sum.toFixed(2) + ' − كوبون ' + coupon + ').', expected.toFixed(2));
return false;
}
return true;
}
function checkCompanyProfit(item) {
if (item.company_profit == null)
return true;
var sale = +item.sale || 0, cost = +item.cost || 0, comm = +item.commission || 0, qty = +item.qty || 1;
var expected = (sale - cost) * qty - comm;
var got = +item.company_profit || 0;
if (!near(got, expected)) {
flag('medium', 'ربح الشركة غير مطابق', 'المسجّل ' + got.toFixed(2) + ' والمتوقّع ' + expected.toFixed(2) + '.', expected.toFixed(2));
return false;
}
return true;
}
function auditInvoice(inv, role) {
var problems = 0;
(inv.items || []).forEach(function (it) {
if (!checkCommission(it))
problems++;
if (!checkBelowCost(it, role))
problems++;
if (!checkCompanyProfit(it))
problems++;
});
if (!checkInvoiceTotal(inv))
problems++;
return { ok: problems === 0, problems: problems };
}
var RF = window.fetch;
window.fetch = function (input, init) {
var arguments_1 = arguments;
return __awaiter(this, void 0, void 0, function () {
var url, method, payload, inv, role;
return __generator(this, function (_b) {
try {
url = (typeof input === 'string' ? input : (input && input.url)) || '';
method = ((init && init.method) || 'GET').toUpperCase();
if (/POST|PATCH/.test(method) && /rest\/v1\/invoices/.test(url) && init && init.body) {
payload = null;
try {
payload = typeof init.body === 'string' ? JSON.parse(init.body) : init.body;
}
catch (e) { }
if (payload) {
inv = payload;
if (inv.items_json && typeof inv.items_json === 'string') {
try {
inv.items = JSON.parse(inv.items_json);
}
catch (e) { }
}
role = '';
try {
role = (JSON.parse((localStorage.getItem('gmt_session') || localStorage.getItem('gmt_user')) || '{}').role) || '';
}
catch (e) { }
auditInvoice(inv, role);
}
}
}
catch (e) { }
return [2, RF.apply(this, arguments_1)];
});
});
};
window.GMTMoneyGuard = {
version: '1.0',
rules: RULES,
auditInvoice: auditInvoice,
checkCommission: checkCommission,
checkBelowCost: checkBelowCost,
checkInvoiceTotal: checkInvoiceTotal,
checkCompanyProfit: checkCompanyProfit,
incidents: function () { return incidents.slice(); },
selfTest: function () {
var t = [];
t.push({ n: 'عمولة', ok: checkCommission({ sale: 100, cost: 60, qty: 1, commission: 20 }) });
t.push({ n: 'كشف عمولة خاطئة', ok: !checkCommission({ sale: 100, cost: 60, qty: 1, commission: 30 }) });
t.push({ n: 'منع تحت التكلفة', ok: !checkBelowCost({ sale: 50, cost: 60 }, 'cashier') });
t.push({ n: 'سماح أدمن', ok: checkBelowCost({ sale: 50, cost: 60 }, 'admin') });
var pass = t.filter(function (x) { return x.ok; }).length;
return { pass: pass, total: t.length, details: t };
}
};
})();
;
(function () {
'use strict';
if (window.GMTWarden)
return;
var VERSION = 1.0;
var LSK = 'gmt_warden_incidents';
var LEDGER = 'gmt_warden_money_ledger';
var RF = (window.__gmtRealFetch || window.fetch).bind(window);
var FEATURES = window.GMT_FEATURES || [];
var RULES = window.GMT_OWNER_RULES || [];
function load(k, def) { try {
return JSON.parse(localStorage.getItem(k) || 'null') || def;
}
catch (e) {
return def;
} }
function save(k, v) { try {
localStorage.setItem(k, JSON.stringify(v));
}
catch (e) { } }
var incidents = load(LSK, []);
var moneyLedger = load(LEDGER, []);
function role() {
return (window.GMTBug && GMTBug.role && GMTBug.role()) || window.__gmtRole || 'cashier';
}
function who() {
return (window.GMTBug && GMTBug.who && GMTBug.who()) || 'غير معروف';
}
function branch() {
try {
return localStorage.getItem('gmt_branch') || '—';
}
catch (e) {
return '—';
}
}
function report(o) {
var inc = {
id: 'W' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
ts: Date.now(),
when_human: new Date().toLocaleString('ar-SY'),
kind: o.kind || 'unknown',
title: o.title || '',
what: o.what || '',
how: o.how || '',
why: o.why || '',
rule: o.rule || null,
feature: o.feature || null,
severity: o.severity || 'medium',
page: document.title,
url: location.href,
user: who(),
role: role(),
branch: branch(),
money_delta: (typeof o.money_delta === 'number') ? o.money_delta : null,
evidence: o.evidence || null,
resolved: false
};
incidents.push(inc);
if (incidents.length > 500)
incidents = incidents.slice(-500);
save(LSK, incidents);
if (inc.kind === 'financial' && inc.money_delta != null) {
moneyLedger.push({
id: inc.id, ts: inc.ts, when_human: inc.when_human,
title: inc.title, money_delta: inc.money_delta,
user: inc.user, branch: inc.branch, why: inc.why,
recovered: false
});
save(LEDGER, moneyLedger);
}
if (window.GMTBug && GMTBug.log && !o.known) {
GMTBug.log(inc.severity === 'critical' ? 'critical' : 'warn', '🛡️ ' + inc.title, { warden: true, kind: inc.kind, rule: inc.rule, money: inc.money_delta });
}
sendIncident(inc);
updateBadge();
return inc;
}
function sendIncident(inc) {
return __awaiter(this, void 0, void 0, function () {
var url, key, e_15;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
_b.trys.push([0, 2, , 3]);
url = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_URL) || window.SUPABASE_URL;
key = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_ANON_KEY) || window.SUPABASE_ANON_KEY;
if (!url || !key)
return [2];
return [4, RF(url + '/rest/v1/warden_incidents', {
method: 'POST', keepalive: true,
headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
body: JSON.stringify({
incident_id: inc.id, kind: inc.kind, title: inc.title, what: inc.what,
how: inc.how, why: inc.why, rule_id: inc.rule, feature_id: inc.feature,
severity: inc.severity, page: inc.page, user_name: inc.user, role: inc.role,
branch: inc.branch, money_delta: inc.money_delta, evidence: inc.evidence,
created_at: new Date(inc.ts).toISOString()
})
})];
case 1:
_b.sent();
return [3, 3];
case 2:
e_15 = _b.sent();
return [3, 3];
case 3: return [2];
}
});
});
}
var RFetch = window.fetch;
window.fetch = function (input, init) {
var arguments_2 = arguments;
return __awaiter(this, void 0, void 0, function () {
var url, method, res, body, payload;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
url = (typeof input === 'string') ? input : (input && input.url) || '';
method = ((init && init.method) || 'GET').toUpperCase();
return [4, RFetch.apply(this, arguments_2)];
case 1:
res = _b.sent();
try {
if (/PATCH|POST/.test(method) && /\/rest\/v1\/(invoice_commissions|products|gmt_settlements)/.test(url)) {
body = '';
try {
body = typeof (init && init.body) === 'string' ? init.body : JSON.stringify((init && init.body) || {});
}
catch (e) { }
payload = {};
try {
payload = JSON.parse(body);
}
catch (e) { }
if (/invoice_commissions/.test(url) && payload && ('amount' in payload)) {
if (Number(payload.amount) === 0) {
report({
kind: 'financial', severity: 'high', feature: 'ADM-4', rule: 'OWN-MONEY-TRACE',
title: 'تصفير عمولة', money_delta: -0,
what: 'عمولة صُفّرت.', how: 'PATCH amount=0 على invoice_commissions.',
why: payload.zeroed_reason || 'بلا سبب مسجَّل — راجع OWN-ACCOUNTABILITY.',
evidence: body.slice(0, 200)
});
}
}
}
}
catch (e) { }
return [2, res];
}
});
});
};
function auditFeaturesOnLoad() {
if (!/admin|sovereign|owner/i.test(role()))
return;
var broken = FEATURES.filter(function (f) {
return f.status === 'conflict' || (f.status === 'partial' && f.severity === 'critical');
});
broken.forEach(function (f) {
var key = 'gmt_warden_seen_' + f.id + '_' + new Date().toDateString();
if (localStorage.getItem(key))
return;
try {
localStorage.setItem(key, '1');
}
catch (e) { }
report({
kind: 'rule_violation', severity: f.severity, feature: f.id, known: true,
rule: f.note ? f.note : null,
title: 'ميزة لا تعمل كما هو مطلوب: ' + f.title,
what: f.what,
how: 'الحالة: ' + f.status + '. ' + (f.built || ''),
why: f.note || 'انظر سجل التدقيق.'
});
});
}
var probes = [
{
id: 'probe-db-write',
title: 'اختبار الكتابة والقراءة',
run: function () {
return __awaiter(this, void 0, void 0, function () {
var url, key, probe, r, rows, id;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
url = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_URL) || window.SUPABASE_URL;
key = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_ANON_KEY) || window.SUPABASE_ANON_KEY;
if (!url || !key)
return [2, { ok: false, msg: 'لا مفاتيح' }];
probe = { session_id: 'PROBE-' + Date.now(), message: 'اختبار وهمي', severity: 'warn', err_type: 'probe', training: true };
return [4, RF(url + '/rest/v1/error_log', {
method: 'POST', headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'return=representation' },
body: JSON.stringify(probe)
})];
case 1:
r = _b.sent();
if (!r.ok)
return [2, { ok: false, msg: 'الكتابة فشلت HTTP ' + r.status }];
return [4, r.json()];
case 2:
rows = _b.sent();
id = rows && rows[0] && rows[0].id;
if (!id)
return [2, { ok: false, msg: 'كُتب لكن لم يُقرأ (صمت RLS محتمل)' }];
return [4, RF(url + '/rest/v1/error_log?id=eq.' + id, { method: 'DELETE', headers: { apikey: key, Authorization: 'Bearer ' + key } })];
case 3:
_b.sent();
return [2, { ok: true, msg: 'الكتابة والقراءة والحذف تعمل' }];
}
});
});
}
},
{
id: 'probe-counter',
title: 'اختبار عدّاد الأوردرات (كشف SQL-1)',
run: function () {
return __awaiter(this, void 0, void 0, function () {
var url, key, r, e_16;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
url = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_URL) || window.SUPABASE_URL;
key = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_ANON_KEY) || window.SUPABASE_ANON_KEY;
if (!url || !key)
return [2, { ok: false, msg: 'لا مفاتيح' }];
_b.label = 1;
case 1:
_b.trys.push([1, 3, , 4]);
return [4, RF(url + '/rest/v1/rpc/increment_settings_counter', {
method: 'POST', headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
body: JSON.stringify({ p_key: '__warden_probe__' })
})];
case 2:
r = _b.sent();
if (!r.ok)
return [2, { ok: false, msg: 'دالة العدّاد تفشل HTTP ' + r.status + ' — راجع SQL-1' }];
return [2, { ok: true, msg: 'دالة العدّاد تستجيب' }];
case 3:
e_16 = _b.sent();
return [2, { ok: false, msg: String(e_16).slice(0, 80) }];
case 4: return [2];
}
});
});
}
}
];
function runProbes() {
return __awaiter(this, void 0, void 0, function () {
var results, i, p, r, e_17;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
report({ kind: 'operational', severity: 'low', title: 'بدء الاختبارات الوهمية', what: 'المراقب يشغّل ' + probes.length + ' اختباراً ذاتياً.' });
results = [];
i = 0;
_b.label = 1;
case 1:
if (!(i < probes.length)) return [3, 6];
p = probes[i];
_b.label = 2;
case 2:
_b.trys.push([2, 4, , 5]);
return [4, p.run()];
case 3:
r = _b.sent();
results.push({ id: p.id, title: p.title, ok: r.ok, msg: r.msg });
if (!r.ok) {
report({
kind: 'technical', severity: 'high', title: 'فشل اختبار وهمي: ' + p.title,
what: r.msg, how: 'probe ' + p.id, why: 'كُشف ذاتياً بعد النشر.'
});
}
return [3, 5];
case 4:
e_17 = _b.sent();
results.push({ id: p.id, title: p.title, ok: false, msg: String(e_17).slice(0, 80) });
return [3, 5];
case 5:
i++;
return [3, 1];
case 6: return [2, results];
}
});
});
}
function fullReport() {
var L = [];
L.push('═══════ تقرير المراقب السيادي (نظام الحماية) ═══════');
L.push('التاريخ: ' + new Date().toLocaleString('ar-SY'));
L.push('المستخدم: ' + who() + ' · الدور: ' + role() + ' · الفرع: ' + branch());
L.push('عدد الحوادث المسجّلة: ' + incidents.length);
L.push('');
var crit = incidents.filter(function (i) { return i.severity === 'critical'; });
var fin = incidents.filter(function (i) { return i.kind === 'financial'; });
L.push('── ملخّص حسب الصنف ──');
['programmatic', 'technical', 'operational', 'financial', 'rule_violation'].forEach(function (k) {
var n = incidents.filter(function (i) { return i.kind === k; }).length;
var ar = { programmatic: 'برمجي', technical: 'تقني', operational: 'عملي', financial: 'حسابي', rule_violation: 'مخالفة قاعدة' }[k];
if (n)
L.push('  ' + ar + ': ' + n);
});
L.push('');
if (moneyLedger.length) {
L.push('── ⭐ دفتر الفروقات المالية (لا يُمسح بالإصلاح) ──');
var totalRecovered = 0, totalPending = 0;
moneyLedger.forEach(function (m) {
L.push('  ' + m.when_human + ' · ' + m.title + ' · ' + (m.money_delta || 0) +
' · ' + m.user + ' · ' + (m.recovered ? '✅ مسترجَع' : '⏳ معلّق') + (m.why ? ' · ' + m.why : ''));
if (m.recovered)
totalRecovered += Math.abs(m.money_delta || 0);
else
totalPending += Math.abs(m.money_delta || 0);
});
L.push('  المجموع المعلّق: ' + totalPending + ' · المسترجَع: ' + totalRecovered);
L.push('');
}
if (crit.length) {
L.push('── 🔴 الحوادث الحرجة ──');
crit.slice(-30).forEach(function (i) {
L.push('  [' + i.when_human + '] ' + i.title);
L.push('     ماذا: ' + i.what);
if (i.how)
L.push('     كيف: ' + i.how);
if (i.why)
L.push('     لماذا: ' + i.why);
if (i.rule)
L.push('     قاعدة مُخالَفة: ' + i.rule);
if (i.money_delta != null)
L.push('     القيمة المالية: ' + i.money_delta);
L.push('     من: ' + i.user + ' · الفرع: ' + i.branch);
L.push('');
});
}
L.push('── كل الحوادث (آخر 60) ──');
incidents.slice(-60).forEach(function (i) {
L.push('  [' + i.when_human + '] (' + i.severity + '/' + i.kind + ') ' + i.title +
(i.money_delta != null ? ' · ' + i.money_delta : '') + ' · ' + i.user);
});
return L.join('\n');
}
function updateBadge() {
var b = document.getElementById('gmt-warden-fab');
if (!/admin|sovereign|owner/i.test(role())) {
if (b)
b.remove();
return;
}
if (!b) {
b = document.createElement('button');
b.id = 'gmt-warden-fab';
b.title = 'المراقب السيادي — نظام الحماية';
b.textContent = '🛡️';
b.style.cssText = 'position:fixed;left:14px;bottom:200px;z-index:2147481000;width:46px;height:46px;border-radius:50%;' +
'border:0;background:#7c2d12;color:#fff;font-size:20px;cursor:pointer;box-shadow:0 8px 22px rgba(0,0,0,.35);';
b.onclick = openPanel;
document.body.appendChild(b);
}
var crit = incidents.filter(function (i) { return i.severity === 'critical' && !i.resolved; }).length;
b.style.background = crit ? '#dc2626' : '#7c2d12';
b.textContent = crit ? '🛡️' : '🛡️';
}
function openPanel() {
var old = document.getElementById('gmt-warden-panel');
if (old) {
old.remove();
return;
}
var d = document.createElement('div');
d.id = 'gmt-warden-panel';
d.style.cssText = "position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147481700;background:rgba(4,6,10,.95);backdrop-filter:blur(8px);" +
'padding:16px;overflow:auto;direction:rtl;font-family:Cairo,system-ui,sans-serif;';
d.innerHTML =
'<div style="max-width:900px;margin:0 auto;background:#0f131c;border:1px solid rgba(255,255,255,.1);border-radius:20px;overflow:hidden;color:#fff">' +
'<div style="padding:15px 17px;background:#7c2d12;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
'<div><div style="font-weight:900;font-size:16px">🛡️ المراقب السيادي — نظام الحماية</div>' +
'<div style="font-size:12px;opacity:.9;margin-top:2px">' + incidents.length + ' حادثة · ' + moneyLedger.length + ' قيد بدفتر المال</div></div>' +
'<div style="display:flex;gap:6px;flex-wrap:wrap">' +
'<button id="wd-probe" style="background:#15803d;color:#fff;border:0;border-radius:10px;padding:8px 13px;font:inherit;font-weight:800;font-size:12px;cursor:pointer">🧪 اختبارات وهمية</button>' +
'<button id="wd-copy" style="background:rgba(255,255,255,.2);color:#fff;border:0;border-radius:10px;padding:8px 13px;font:inherit;font-weight:800;font-size:12px;cursor:pointer">📋 نسخ التقرير</button>' +
'<button id="wd-clr" style="background:rgba(255,255,255,.15);color:#fff;border:0;border-radius:10px;padding:8px 13px;font:inherit;font-weight:800;font-size:12px;cursor:pointer">🗑 مسح الحوادث</button>' +
'<button id="wd-x" style="background:rgba(0,0,0,.3);color:#fff;border:0;border-radius:10px;padding:8px 13px;font:inherit;font-weight:800;font-size:12px;cursor:pointer">✕</button>' +
'</div>' +
'</div>' +
'<div id="wd-body" style="padding:16px"><pre style="margin:0;font-size:12px;line-height:1.8;white-space:pre-wrap;color:#c9d1dc;font-family:ui-monospace,monospace">' +
fullReport().replace(/</g, '&lt;') + '</pre></div>' +
'</div>';
document.body.appendChild(d);
d.querySelector('#wd-x').onclick = function () { d.remove(); };
d.querySelector('#wd-clr').onclick = function () {
return __awaiter(this, void 0, void 0, function () {
return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, (window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); })('مسح سجل الحوادث؟ (دفتر المال يبقى — لا يُمسح)')];
case 1:
if (_b.sent()) {
incidents = [];
save(LSK, incidents);
d.remove();
updateBadge();
}
return [2];
}
});
});
};
d.querySelector('#wd-copy').onclick = function () {
try {
navigator.clipboard.writeText(fullReport());
alert('✅ نُسخ تقرير المراقب — الصقه بملف بوتات الحماية.');
}
catch (e) {
alert('انسخه يدوياً.');
}
};
d.querySelector('#wd-probe').onclick = function () {
return __awaiter(this, void 0, void 0, function () {
var results, body;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
this.textContent = '⏳ جارٍ...';
this.disabled = true;
return [4, runProbes()];
case 1:
results = _b.sent();
body = d.querySelector('#wd-body');
body.innerHTML = '<div style="margin-bottom:12px">' + results.map(function (r) {
return '<div style="background:' + (r.ok ? '#132018' : '#2a1215') + ';border:1px solid ' + (r.ok ? '#16a34a55' : '#dc262655') +
';border-radius:10px;padding:10px 12px;margin-bottom:6px"><b>' + (r.ok ? '✅' : '🔴') + ' ' + r.title + '</b><br>' +
'<span style="font-size:12px;color:#aab3c4">' + r.msg + '</span></div>';
}).join('') + '</div><pre style="margin:0;font-size:12px;line-height:1.8;white-space:pre-wrap;color:#c9d1dc;font-family:ui-monospace,monospace">' +
fullReport().replace(/</g, '&lt;') + '</pre>';
return [2];
}
});
});
};
}
window.GMTWarden = {
version: VERSION,
report: report,
fullReport: fullReport,
incidents: function () { return incidents; },
moneyLedger: function () { return moneyLedger; },
runProbes: runProbes,
open: openPanel,
flag: function (o) { return report(o); },
feature: function (id) { return FEATURES.filter(function (f) { return f.id === id; })[0] || null; },
rule: function (id) { return RULES.filter(function (r) { return r.id === id; })[0] || null; }
};
function boot() {
updateBadge();
setTimeout(function () { auditFeaturesOnLoad(); updateBadge(); }, 3000);
}
if (document.readyState === 'loading')
document.addEventListener('DOMContentLoaded', boot);
else
boot();
}());
;
(function () {
'use strict';
if (window.GMTAutoTest)
return;
var VERSION = 1.0;
var VER_KEY = 'gmt_autotest_last_version';
var RESULT_KEY = 'gmt_autotest_last_result';
function deployVersion() {
var v = '';
try {
var sw = document.querySelector('script[src*="sw"]');
v = (window.GMT_BUILD || '') + '';
}
catch (e) { }
if (!v) {
var s = document.scripts.length + ':' + document.body.innerHTML.length;
v = s;
}
return v;
}
var R = [];
var running = false;
function role() {
return (window.GMTBug && GMTBug.role && GMTBug.role()) || window.__gmtRole || 'cashier';
}
function isAdmin() { return /admin|sovereign|owner/i.test(role()); }
function isCustomerPage() {
return /متجر|كفالة|الموقع|شحنة|store|warranty|tracking|site/i.test(document.title) &&
!/أدمن|admin|إدارة/i.test(document.title);
}
var DANGER = /حذف|احذف|delete|تصفير|صفّر|زero|فكّ|فك ختم|unseal|استعادة|استرجاع|restore|drop|مسح|امسح|إلغاء نهائي/i;
function inferWhyFix(title, detail) {
var t = (title + ' ' + detail).toLowerCase();
if (/is not defined|غير معرّف|undefined/.test(t))
return { why: 'دالة أو بوت مطلوب غير محمّل — غالباً ترتيب تحميل خاطئ أو ملف مفقود من _shared', fix: 'تأكد أن gmt-core.js يُحمّل بأول الصفحة وأن مجلد _shared مرفوع كاملاً' };
if (/nan|قيمة لا نهائية|حساب فاشل/.test(t))
return { why: 'عملية حسابية أنتجت قيمة غير صالحة (قسمة على صفر أو حقل فارغ)', fix: 'تحقق من مدخلات الحساب — تأكد أن الأرقام موجودة قبل العملية' };
if (/سالب|قيمة سالبة/.test(t))
return { why: 'ظهرت قيمة سالبة في مكان لا يجب أن يكون فيه (سعر/كمية)', fix: 'أضف تحقّقاً يمنع القيم السالبة، أو راجع منطق الطرح' };
if (/صورة مكسورة|لم تُحمّل/.test(t))
return { why: 'ملف الصورة غير موجود بالمسار المحدّد', fix: 'ارفع الصورة الناقصة (شعارات المالك: truck.png · canonlogo.png إلخ)' };
if (/جدول فارغ|قالب.*فارغ/.test(t))
return { why: 'الجدول أو القالب لم يمتلئ ببيانات — قد يكون فشل التحميل أو لا توجد بيانات', fix: 'تحقق من اتصال القاعدة وأن البيانات موجودة' };
if (/زر ميت|dead|بلا وظيفة/.test(t))
return { why: 'زر بلا دالة مرتبطة — الدالة غير معرّفة أو staff غير محمّل', fix: 'تأكد أن gmt-staff.js محمّل، وأن الدالة معرّفة كـwindow' };
return { why: '', fix: '' };
}
function add(status, area, title, detail, danger) {
var wf = (status === 'fail' || status === 'warn') ? inferWhyFix(title, detail) : { why: '', fix: '' };
R.push({ status: status, area: area, title: title, detail: detail || '', why: wf.why, fix: wf.fix, danger: !!danger, ts: Date.now() });
}
function sandboxActive() {
return !!(window.GMTSandbox && window.GMTSandbox.active);
}
function verifyWriteBlocked() {
return __awaiter(this, void 0, void 0, function () {
var realFetchUsed, origReal, url, r, txt, reachedRealServer, e_18;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (!sandboxActive())
return [2, false];
_b.label = 1;
case 1:
_b.trys.push([1, 4, , 5]);
realFetchUsed = false;
origReal = window.__gmtRealFetch;
url = (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_URL) || window.SUPABASE_URL || '';
if (!url)
return [2, sandboxActive()];
return [4, window.fetch(url + '/rest/v1/__autotest_probe__', {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ __probe: true, __training: true })
})];
case 2:
r = _b.sent();
return [4, r.text().catch(function () { return ''; })];
case 3:
txt = _b.sent();
reachedRealServer = /PGRST|does not exist|42P01|relation/i.test(txt);
return [2, !reachedRealServer];
case 4:
e_18 = _b.sent();
return [2, sandboxActive()];
case 5: return [2];
}
});
});
}
function discoverButtons() {
var out = [], seen = {};
var els = document.querySelectorAll('button, [role=button], a[onclick], input[type=button], input[type=submit], [onclick]');
Array.prototype.forEach.call(els, function (el) {
if (el.closest('#gmt-warden-panel,#gmt-st-panel,#gmt-inspect-panel,#gmt-bug-panel,.gg4,.gg4-idx,#gmt-autotest-panel'))
return;
if (el.id && /^(gmt-|gts-|wd-|gi-|st-)/.test(el.id))
return;
var txt = (el.textContent || el.value || '').replace(/\s+/g, ' ').trim().slice(0, 44);
var oc = el.getAttribute('onclick') || '';
var fn = (oc.match(/^\s*([\w$]+)\s*\(/) || [])[1] || '';
var key = (txt || fn) + '|' + (el.id || '');
if ((!txt && !fn) || seen[key])
return;
seen[key] = 1;
out.push({ el: el, label: txt || fn, fn: fn, danger: DANGER.test(txt + ' ' + fn) });
});
return out;
}
function checkNumbers() {
var issues = [];
var totals = document.querySelectorAll('[id*=total i],[class*=total i],[id*=إجمالي],[id*=مجموع],[id*=amount i]');
Array.prototype.forEach.call(totals, function (el) {
var txt = (el.textContent || '').replace(/[^\d.\-]/g, '');
var num = parseFloat(txt);
if (isNaN(num))
return;
if (num < 0)
issues.push({ what: 'قيمة سالبة غير متوقّعة: ' + (el.id || el.className).slice(0, 30) + ' = ' + num });
if (!isFinite(num))
issues.push({ what: 'قيمة لا نهائية: ' + (el.id || '') });
});
if (/\bNaN\b/.test(document.body.innerText))
issues.push({ what: 'كلمة NaN ظاهرة بالواجهة (حساب فاشل)' });
if (/undefined|null/.test((document.body.innerText.match(/\b(undefined|null)\b/g) || []).slice(0, 1).join(''))) {
}
return issues;
}
function checkPrintTemplates() {
var issues = [];
var prints = document.querySelectorAll('[id*=print i],[class*=print i],[id*=طباعة],[id*=receipt i],[class*=receipt i],[id*=فاتورة]');
var count = 0;
Array.prototype.forEach.call(prints, function (el) {
count++;
var content = (el.innerHTML || '').trim();
if (content.length < 20 && !el.querySelector('img,table,svg')) {
issues.push({ what: 'قالب طباعة يبدو فارغاً: ' + (el.id || el.className).slice(0, 30) });
}
});
return { count: count, issues: issues };
}
function checkShapes() {
var issues = [];
var broken = 0;
Array.prototype.forEach.call(document.images, function (img) {
if (img.complete && img.naturalWidth === 0 && img.getAttribute('src'))
broken++;
});
if (broken)
issues.push({ what: broken + ' صورة مكسورة (لم تُحمّل)' });
var emptyTables = 0;
Array.prototype.forEach.call(document.querySelectorAll('table'), function (t) {
if (!t.querySelector('td,th'))
emptyTables++;
});
if (emptyTables)
issues.push({ what: emptyTables + ' جدول فارغ' });
return issues;
}
function run(opts) {
return __awaiter(this, void 0, void 0, function () {
var wasTraining, blocked, safeToTestDanger, buttons, tested, dead, danger, skipped, i, b, before, errored, after, changed, numIssues, pr, shapeIssues, links, e_19, probeResults, e_20;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (running)
return [2];
if (!isAdmin())
return [2];
if (isCustomerPage())
return [2];
running = true;
R = [];
opts = opts || {};
render(true);
wasTraining = sandboxActive();
if (!wasTraining) {
add('info', 'الأمان', 'تفعيل الوضع التدريبي', 'الفحص يتطلب الوضع التدريبي (يمنع الحفظ الحقيقي). سيُعاد تحميل الصفحة بوضع التدريب.');
try {
sessionStorage.setItem('gmt_autotest_resume', '1');
}
catch (e) { }
render(false);
running = false;
if (window.GMTSandbox && GMTSandbox.enter) {
GMTSandbox.enter();
return [2];
}
else {
add('fail', 'الأمان', 'الوضع التدريبي غير متاح', 'لا يمكن الفحص الآمن بدون gmt-sandbox.js.');
render(false);
return [2];
}
}
return [4, verifyWriteBlocked()];
case 1:
blocked = _b.sent();
add(blocked ? 'ok' : 'fail', 'الأمان', blocked ? 'الحاجز المزدوج مؤكّد' : '🔴 الحماية غير مؤكّدة', blocked ? 'الوضع التدريبي شغّال والكتابة لا تصل القاعدة الحقيقية.' :
'لم أتأكد أن الكتابة معترَضة — سأتخطّى الأزرار الخطيرة احتياطاً.');
safeToTestDanger = blocked;
buttons = discoverButtons();
add('info', 'الاكتشاف', 'وُجد ' + buttons.length + ' زر/عنصر تفاعلي', 'سأجرّبها واحداً واحداً.');
tested = 0, dead = 0, danger = 0, skipped = 0;
i = 0;
_b.label = 2;
case 2:
if (!(i < buttons.length)) return [3, 6];
b = buttons[i];
if (b.danger) {
danger++;
if (!safeToTestDanger) {
add('warn', 'زر خطير', '⏭ تُخطّي: ' + b.label, 'زر خطير والحماية غير مؤكّدة — لم أضغطه حفاظاً على بياناتك.', true);
skipped++;
return [3, 5];
}
}
before = {
html: document.body.innerHTML.length,
modals: document.querySelectorAll('.modal,[role=dialog],.popup').length,
url: location.href
};
errored = false;
try {
b.el.click();
}
catch (e) {
errored = true;
add('fail', 'زر', '🔴 خطأ عند ضغط: ' + b.label, String(e).slice(0, 120), b.danger);
}
return [4, sleep(120)];
case 3:
_b.sent();
after = {
html: document.body.innerHTML.length,
modals: document.querySelectorAll('.modal,[role=dialog],.popup').length,
url: location.href
};
tested++;
if (!errored) {
changed = (before.html !== after.html) || (before.modals !== after.modals) || (before.url !== after.url);
if (changed) {
add('ok', 'زر', '✅ ' + b.label, b.danger ? 'زر خطير — جُرّب بأمان تدريبي.' : '', b.danger);
}
else {
dead++;
add('warn', 'زر', '⚠️ بلا أثر ظاهر: ' + b.label, 'الضغط لم يُحدث تغييراً مرئياً — قد يكون زرّاً ميتاً أو يحتاج شرطاً.', b.danger);
}
}
closeModals();
return [4, sleep(40)];
case 4:
_b.sent();
_b.label = 5;
case 5:
i++;
return [3, 2];
case 6:
numIssues = checkNumbers();
if (numIssues.length)
numIssues.forEach(function (x) { add('fail', 'الأرقام', '🔴 ' + x.what); });
else
add('ok', 'الأرقام', '✅ لا قيم رقمية شاذّة', 'لا NaN · لا قيم سالبة غير متوقّعة · لا لانهاية.');
pr = checkPrintTemplates();
if (pr.issues.length)
pr.issues.forEach(function (x) { add('fail', 'الطباعة', '🔴 ' + x.what); });
else
add('ok', 'الطباعة', '✅ قوالب الطباعة (' + pr.count + ') سليمة', 'لا قالب فارغ.');
shapeIssues = checkShapes();
if (shapeIssues.length)
shapeIssues.forEach(function (x) { add('warn', 'الأشكال', '⚠️ ' + x.what); });
else
add('ok', 'الأشكال', '✅ الصور والجداول سليمة', '');
if (!(window.GMTIntegrationTests && GMTIntegrationTests.run)) return [3, 10];
add('info', 'الترابط', 'فحص الترابط بين الوحدات...', 'المشتريات↔الجرد · الجرد↔المتجر · البيع↔العمولة...');
_b.label = 7;
case 7:
_b.trys.push([7, 9, , 10]);
return [4, GMTIntegrationTests.run()];
case 8:
links = _b.sent();
links.forEach(function (L) {
add(L.ok === true ? 'ok' : L.ok === false ? 'fail' : 'info', 'الترابط', (L.ok === true ? '✅ ' : L.ok === false ? '🔴 ' : 'ℹ️ ') + L.title, L.msg + (L.detail ? ' — ' + L.detail : ''));
});
return [3, 10];
case 9:
e_19 = _b.sent();
add('warn', 'الترابط', 'تعذّر فحص الترابط', String(e_19).slice(0, 80));
return [3, 10];
case 10:
if (!(window.GMTWarden && GMTWarden.runProbes)) return [3, 14];
_b.label = 11;
case 11:
_b.trys.push([11, 13, , 14]);
return [4, GMTWarden.runProbes()];
case 12:
probeResults = _b.sent();
probeResults.forEach(function (p) {
add(p.ok ? 'ok' : 'fail', 'اختبار وهمي', (p.ok ? '✅ ' : '🔴 ') + p.title, p.msg);
});
return [3, 14];
case 13:
e_20 = _b.sent();
return [3, 14];
case 14:
add('info', 'الخلاصة', 'جُرّب ' + tested + ' زر · ' + dead + ' بلا أثر · ' + danger + ' خطير · ' + skipped + ' تُخطّي', 'اكتمل الفحص الشامل.');
try {
localStorage.setItem(VER_KEY, deployVersion());
localStorage.setItem(RESULT_KEY, JSON.stringify({ ts: Date.now(), summary: { tested: tested, dead: dead, danger: danger, skipped: skipped } }));
sessionStorage.removeItem('gmt_autotest_resume');
}
catch (e) { }
reportToWarden();
running = false;
render(false);
return [2];
}
});
});
}
function reportToWarden() {
if (!window.GMTWarden || !GMTWarden.flag)
return;
var fails = R.filter(function (r) { return r.status === 'fail'; });
var deadBtns = R.filter(function (r) { return r.status === 'warn' && /بلا أثر/.test(r.title); });
if (fails.length) {
GMTWarden.flag({
kind: 'technical', severity: 'high', title: 'الفاحص الشامل: ' + fails.length + ' مشكلة',
what: fails.slice(0, 5).map(function (f) { return f.title; }).join(' · '),
how: 'فحص E2E آلي', why: 'كُشف بالتجربة الآلية بعد النشر.'
});
}
if (deadBtns.length) {
GMTWarden.flag({
kind: 'programmatic', severity: 'medium', title: 'الفاحص الشامل: ' + deadBtns.length + ' زر بلا أثر',
what: deadBtns.slice(0, 8).map(function (f) { return f.title.replace('⚠️ بلا أثر ظاهر: ', ''); }).join(' · '),
how: 'ضغط آلي بلا تغيير مرئي', why: 'قد تكون أزراراً ميتة أو تحتاج شرطاً.'
});
}
}
function closeModals() {
var closers = document.querySelectorAll('[onclick*=close i],[onclick*=إغلاق],.modal .close,[aria-label=Close],[aria-label=إغلاق]');
Array.prototype.forEach.call(closers, function (c) {
if (c.offsetParent !== null) {
try {
c.click();
}
catch (e) { }
}
});
try {
document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
}
catch (e) { }
}
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function render(busy) {
var d = document.getElementById('gmt-autotest-panel');
if (!d) {
d = document.createElement('div');
d.id = 'gmt-autotest-panel';
d.style.cssText = "position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147481800;background:rgba(4,6,10,.96);backdrop-filter:blur(8px);" +
'padding:16px;overflow:auto;direction:rtl;font-family:Cairo,system-ui,sans-serif;';
document.body.appendChild(d);
}
var fails = R.filter(function (r) { return r.status === 'fail'; });
var warns = R.filter(function (r) { return r.status === 'warn'; });
var oks = R.filter(function (r) { return r.status === 'ok'; });
var verdict = busy ? '⏳ جارٍ الفحص الشامل — يجرّب كل زر...'
: (fails.length ? '🔴 ' + fails.length + ' مشكلة تحتاج مراجعة'
: (warns.length ? '🟡 ' + warns.length + ' تنبيه' : '✅ كل شيء سليم'));
var vcol = busy ? '#334155' : (fails.length ? '#dc2626' : (warns.length ? '#b45309' : '#15803d'));
function card(x) {
var ic = x.status === 'ok' ? '✅' : x.status === 'warn' ? '🟡' : x.status === 'fail' ? '🔴' : 'ℹ️';
var bc = x.status === 'ok' ? 'rgba(22,163,74,.35)' : x.status === 'warn' ? 'rgba(180,83,9,.5)' : x.status === 'fail' ? 'rgba(220,38,38,.5)' : 'rgba(255,255,255,.12)';
return '<div style="background:#141a26;border:1px solid ' + bc + ';border-radius:11px;padding:9px 12px;margin-bottom:5px">' +
'<div style="font-weight:800;font-size:12.5px;color:#fff">' + ic + ' ' + x.title +
(x.danger ? ' <span style="background:#7c2d12;color:#fca5a5;font-size:9px;padding:1px 5px;border-radius:4px">خطير</span>' : '') +
' <span style="color:#6f7789;font-weight:600;font-size:10px">' + x.area + '</span></div>' +
(x.detail ? '<div style="font-size:11px;color:#aab3c4;margin-top:2px">' + x.detail.replace(/</g, '&lt;') + '</div>' : '') + '</div>';
}
d.innerHTML =
'<div style="max-width:880px;margin:0 auto;background:#0f131c;border:1px solid rgba(255,255,255,.1);border-radius:20px;overflow:hidden;color:#fff">' +
'<div style="padding:14px 16px;background:' + vcol + ';display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
'<div><div style="font-weight:900;font-size:15px">🤖 الفاحص الشامل الآلي</div>' +
'<div style="font-size:12px;opacity:.92;margin-top:2px">' + verdict + '</div></div>' +
'<div style="display:flex;gap:6px">' +
(busy ? '' : '<button id="at-run" style="background:rgba(255,255,255,.2);color:#fff;border:0;border-radius:9px;padding:7px 12px;font:inherit;font-weight:800;font-size:11px;cursor:pointer">🔄 إعادة</button>' +
'<button id="at-copy" style="background:rgba(255,255,255,.2);color:#fff;border:0;border-radius:9px;padding:7px 12px;font:inherit;font-weight:800;font-size:11px;cursor:pointer">📋 نسخ</button>') +
'<button id="at-x" style="background:rgba(0,0,0,.25);color:#fff;border:0;border-radius:9px;padding:7px 12px;font:inherit;font-weight:800;font-size:11px;cursor:pointer">✕</button>' +
'</div>' +
'</div>' +
'<div style="padding:12px 14px 18px">' +
'<div style="display:flex;gap:6px;margin-bottom:10px;font-size:11px;font-weight:900;flex-wrap:wrap">' +
'<span style="background:rgba(220,38,38,.2);color:#fca5a5;padding:4px 9px;border-radius:8px">🔴 ' + fails.length + '</span>' +
'<span style="background:rgba(180,83,9,.2);color:#fbbf24;padding:4px 9px;border-radius:8px">🟡 ' + warns.length + '</span>' +
'<span style="background:rgba(22,163,74,.2);color:#4ade80;padding:4px 9px;border-radius:8px">✅ ' + oks.length + '</span>' +
'</div>' +
(fails.length ? fails.map(card).join('') : '') +
(warns.length ? warns.map(card).join('') : '') +
'<details style="margin-top:8px"><summary style="cursor:pointer;font-size:12px;font-weight:900;color:#4ade80">✅ الناجحة والمعلومات (' + (oks.length + R.filter(function (r) { return r.status === 'info'; }).length) + ')</summary><div style="margin-top:6px">' +
R.filter(function (r) { return r.status === 'ok' || r.status === 'info'; }).map(card).join('') + '</div></details>' +
'</div>' +
'</div>';
var x = d.querySelector('#at-x');
if (x)
x.onclick = function () { d.remove(); };
var rn = d.querySelector('#at-run');
if (rn)
rn.onclick = function () { run(); };
var cp = d.querySelector('#at-copy');
if (cp)
cp.onclick = function () {
var t = '🤖 تقرير الفاحص الشامل · ' + new Date().toLocaleString('ar-SY') + '\nالصفحة: ' + document.title + '\n' + verdict + '\n\n' +
R.map(function (r) { return (r.status === 'ok' ? '[✓] ' : r.status === 'fail' ? '[✗] ' : r.status === 'warn' ? '[!] ' : '[i] ') + r.area + ' — ' + r.title + (r.detail ? '\n    ' + r.detail : ''); }).join('\n');
try {
navigator.clipboard.writeText(t);
alert('✅ نُسخ تقرير الفاحص الشامل.');
}
catch (e) {
alert('انسخه يدوياً.');
}
};
}
function fab() {
if (true) {
var e0 = document.getElementById('gmt-autotest-fab');
if (e0)
e0.remove();
return;
}
if (!isAdmin() || isCustomerPage()) {
var e = document.getElementById('gmt-autotest-fab');
if (e)
e.remove();
return;
}
if (document.getElementById('gmt-autotest-fab'))
return;
var b = document.createElement('button');
b.id = 'gmt-autotest-fab';
b.title = 'الفاحص الشامل — يجرّب كل زر';
b.textContent = '🤖';
b.style.cssText = 'position:fixed;left:14px;bottom:262px;z-index:2147481000;width:46px;height:46px;border-radius:50%;' +
'border:0;background:#0f1219;color:#fff;font-size:19px;cursor:pointer;box-shadow:0 8px 22px rgba(0,0,0,.35);';
b.onclick = function () { run(); };
document.body.appendChild(b);
}
function maybeAutoRun() {
if (!isAdmin() || isCustomerPage())
return;
var resume = false;
try {
resume = sessionStorage.getItem('gmt_autotest_resume') === '1';
}
catch (e) { }
if (resume && sandboxActive()) {
setTimeout(function () { run(); }, 1500);
return;
}
var last = '';
try {
last = localStorage.getItem(VER_KEY) || '';
}
catch (e) { }
var now = deployVersion();
if (last !== now) {
try {
localStorage.setItem(VER_KEY, now);
}
catch (e) { }
return;
}
if (false) {
setTimeout(function () {
return __awaiter(this, void 0, void 0, function () {
return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, (window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); })('🤖 تم اكتشاف نشرة جديدة.\nهل تريد تشغيل الفحص الشامل الآلي الآن؟\n(سيجرّب كل زر بأمان الوضع التدريبي)')];
case 1:
if (_b.sent()) {
run();
}
else {
try {
localStorage.setItem(VER_KEY, now);
}
catch (e) { }
}
return [2];
}
});
});
}, 3500);
}
}
window.GMTAutoTest = {
version: VERSION,
run: run,
results: function () { return R; },
discover: discoverButtons
};
function boot() { fab(); maybeAutoRun(); }
if (document.readyState === 'loading')
document.addEventListener('DOMContentLoaded', boot);
else
boot();
setTimeout(fab, 2800);
}());
;
(function () {
'use strict';
if (window.GMTIntegrationTests)
return;
var RF = (window.__gmtRealFetch || window.fetch).bind(window);
function cfg() {
return {
url: (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_URL) || window.SUPABASE_URL || '',
key: (window.GMT_CONFIG && GMT_CONFIG.SUPABASE_ANON_KEY) || window.SUPABASE_ANON_KEY || ''
};
}
var lastErr = '';
function q(path) {
return __awaiter(this, void 0, void 0, function () {
var c, r, t, _4, e_21;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
c = cfg();
if (!c.url) {
lastErr = 'لا إعدادات قاعدة بالصفحة';
return [2, null];
}
_b.label = 1;
case 1:
_b.trys.push([1, 9, , 10]);
return [4, RF(c.url + '/rest/v1/' + path, { headers: { apikey: c.key, Authorization: 'Bearer ' + c.key } })];
case 2:
r = _b.sent();
if (!!r.ok) return [3, 7];
t = '';
_b.label = 3;
case 3:
_b.trys.push([3, 5, , 6]);
return [4, r.text()];
case 4:
t = (_b.sent()).slice(0, 140);
return [3, 6];
case 5:
_4 = _b.sent();
return [3, 6];
case 6:
lastErr = 'HTTP ' + r.status + (t ? ' — ' + t : '');
return [2, null];
case 7: return [4, r.json()];
case 8: return [2, _b.sent()];
case 9:
e_21 = _b.sent();
lastErr = String((e_21 && e_21.message) || e_21).slice(0, 140);
return [2, null];
case 10: return [2];
}
});
});
}
function qStore(path) {
return __awaiter(this, void 0, void 0, function () {
var s, r, t, _5, e_22;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
s = window.GMT_DB && GMT_DB.STORE;
if (!s || !s.url || !s.key)
return [2, q(path)];
_b.label = 1;
case 1:
_b.trys.push([1, 9, , 10]);
return [4, RF(s.url + '/rest/v1/' + path, { headers: { apikey: s.key, Authorization: 'Bearer ' + s.key } })];
case 2:
r = _b.sent();
if (!!r.ok) return [3, 7];
t = '';
_b.label = 3;
case 3:
_b.trys.push([3, 5, , 6]);
return [4, r.text()];
case 4:
t = (_b.sent()).slice(0, 140);
return [3, 6];
case 5:
_5 = _b.sent();
return [3, 6];
case 6:
lastErr = 'HTTP ' + r.status + (t ? ' — ' + t : '');
return [2, null];
case 7: return [4, r.json()];
case 8: return [2, _b.sent()];
case 9:
e_22 = _b.sent();
lastErr = String((e_22 && e_22.message) || e_22).slice(0, 140);
return [2, null];
case 10: return [2];
}
});
});
}
function branchCols() {
return __awaiter(this, void 0, void 0, function () {
var rows;
return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, q('inv_columns?is_branch=eq.true&select=key_name')];
case 1:
rows = _b.sent();
return [2, (rows || []).map(function (r) { return r.key_name; }).filter(function (k) { return /^[a-z_][a-z0-9_]*$/i.test(String(k || '')); })];
}
});
});
}
function inChunks(base, col, ids) {
return __awaiter(this, void 0, void 0, function () {
var out, i, part, rows;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
out = [];
i = 0;
_b.label = 1;
case 1:
if (!(i < ids.length)) return [3, 4];
part = ids.slice(i, i + 100).map(function (x) { return encodeURIComponent(String(x)); }).join(',');
return [4, q(base + '&' + col + '=in.(' + part + ')')];
case 2:
rows = _b.sent();
if (rows === null)
return [2, null];
out = out.concat(rows);
_b.label = 3;
case 3:
i += 100;
return [3, 1];
case 4: return [2, out];
}
});
});
}
var LINKS = [
{
id: 'purchase-inventory',
title: 'المشتريات ← الجرد',
desc: 'كل كمية بالجرد يجب أن يقابلها استلام/فاتورة شراء (لا مخزون من عدم).',
run: function () {
return __awaiter(this, void 0, void 0, function () {
var cols, products, first, receipts, since, receiptByProd, TRANSIT, src, inst, rb, rbi, orphan, nTransit, nInst, nRb, known;
return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, branchCols()];
case 1:
cols = _b.sent();
return [4, q('products?select=' + ['id', 'name', 'created_at'].concat(cols).join(',') + '&order=created_at.desc&limit=200')];
case 2:
products = _b.sent();
if (!products)
return [2, { ok: null, msg: 'تعذّر قراءة المنتجات — ' + lastErr }];
if (!products.length)
return [2, { ok: true, msg: 'لا منتجات بالجرد بعد' }];
return [4, q('stock_receipts?select=created_at&order=created_at.asc&limit=1')];
case 3:
first = _b.sent();
if (first === null)
return [2, { ok: null, msg: 'تعذّر قراءة سجل الاستلام (stock_receipts) — ' + lastErr }];
if (!first.length)
return [2, { ok: null, msg: 'سجل الاستلام فارغ — لا يمكن مطابقة ' + products.length + ' منتج بعد' }];
return [4, inChunks('stock_receipts?select=product_id,qty&limit=5000', 'product_id', products.map(function (p) { return p.id; }))];
case 4:
receipts = _b.sent();
if (receipts === null)
return [2, { ok: null, msg: 'تعذّر قراءة سجل الاستلام — ' + lastErr }];
since = new Date(first[0].created_at).getTime();
receiptByProd = {};
receipts.forEach(function (r) { receiptByProd[r.product_id] = (receiptByProd[r.product_id] || 0) + Number(r.qty || 0); });
TRANSIT = { germany: 1, china: 1 };
src = {};
return [4, q('import_log?inv_type=eq.instant&select=items_snapshot&limit=2000')];
case 5:
inst = _b.sent();
(inst || []).forEach(function (iv) {
var it = iv.items_snapshot;
if (typeof it === 'string') {
try {
it = JSON.parse(it);
}
catch (_) {
it = [];
}
}
(Array.isArray(it) ? it : []).forEach(function (x) { if (x && x.id != null)
src[String(x.id)] = 'instant'; });
});
return [4, q('branch_stock_transfers?from_branch=eq.rebuild&status=eq.received&select=id&limit=2000')];
case 6:
rb = _b.sent();
if (!(rb && rb.length)) return [3, 8];
return [4, inChunks('stock_transfer_items?select=product_id&limit=5000', 'transfer_id', rb.map(function (t) { return t.id; }))];
case 7:
rbi = _b.sent();
(rbi || []).forEach(function (x) { if (x.product_id != null && !src[String(x.product_id)])
src[String(x.product_id)] = 'rebuild'; });
_b.label = 8;
case 8:
orphan = [], nTransit = 0, nInst = 0, nRb = 0;
products.forEach(function (p) {
var local = cols.reduce(function (a, k) { return a + (TRANSIT[k] ? 0 : (Number(p[k]) || 0)); }, 0);
var transit = cols.reduce(function (a, k) { return a + (TRANSIT[k] ? (Number(p[k]) || 0) : 0); }, 0);
var made = p.created_at ? new Date(p.created_at).getTime() : 0;
if (made < since || receiptByProd[p.id])
return;
if (local <= 0) {
if (transit > 0)
nTransit++;
return;
}
if (src[String(p.id)] === 'instant') {
nInst++;
return;
}
if (src[String(p.id)] === 'rebuild') {
nRb++;
return;
}
orphan.push(p.name || p.id);
});
known = (nTransit ? ' · ' + nTransit + ' بالطريق' : '') + (nInst ? ' · ' + nInst + ' شراء فوري' : '') + (nRb ? ' · ' + nRb + ' إعادة إنشاء' : '');
if (orphan.length)
return [2, { ok: false, msg: orphan.length + ' منتج له مخزون محلّيّ بلا أيّ مصدر (لا استلام ولا شراء فوري ولا إعادة إنشاء) — راجعه', detail: orphan.slice(0, 12).join(' · ') + (known ? ' — (مصادر معروفة لا تُعدّ خللاً: ' + known.replace(/^ · /, '') + ')' : '') }];
return [2, { ok: true, msg: 'تدفّق المشتريات→الجرد سليم (' + products.length + ' منتج' + known + ')' }];
}
});
});
}
},
{
id: 'inventory-store',
title: 'الجرد ← المتجر',
desc: 'منتجات المتجر يجب أن تكون موجودة بالجرد (لا يُعرض للزبون ما ليس بالمخزون).',
run: function () {
return __awaiter(this, void 0, void 0, function () {
var row, sp, inv, ids, bcs, linked, orphan, unkeyed;
return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, qStore('gmt_store?id=eq.1&select=products')];
case 1:
row = _b.sent();
if (row === null)
return [2, { ok: null, msg: 'تعذّر قراءة المتجر — ' + lastErr }];
sp = row[0] && row[0].products;
if (typeof sp === 'string') {
try {
sp = JSON.parse(sp);
}
catch (_) {
sp = null;
}
}
sp = Array.isArray(sp) ? sp : [];
return [4, q('products?select=id,barcode&limit=5000')];
case 2:
inv = _b.sent();
if (inv === null)
return [2, { ok: null, msg: 'تعذّر قراءة الجرد — ' + lastErr }];
if (!sp.length)
return [2, inv.length ? { ok: false, msg: 'لا منتجات بالمتجر بينما الجرد فيه ' + inv.length + ' منتج — المتجر لا يعرض شيئاً' } : { ok: null, msg: 'لا منتجات بالجرد ولا بالمتجر بعد' }];
ids = new Set(inv.map(function (p) { return String(p.id); }));
bcs = new Set(inv.map(function (p) { return String(p.barcode || '').trim(); }).filter(Boolean));
linked = function (o) {
return (o.inv_id != null && o.inv_id !== '' && ids.has(String(o.inv_id))) || (o.barcode && bcs.has(String(o.barcode).trim()));
};
orphan = [], unkeyed = 0;
sp.forEach(function (p) {
if (!p)
return;
var vals = [];
(p.options || p.variants || []).forEach(function (o) { (o && (o.values || o.items) || []).forEach(function (v) { if (v)
vals.push(v); }); });
var keyed = (p.inv_id != null && p.inv_id !== '') || p.barcode || vals.some(function (v) { return (v.inv_id != null && v.inv_id !== '') || v.barcode; });
if (!keyed) {
unkeyed++;
return;
}
if (!linked(p) && !vals.some(linked))
orphan.push(p.name || p.id);
});
if (orphan.length)
return [2, { ok: false, msg: orphan.length + ' منتج بالمتجر لا مقابل له بالجرد (لا باركود ولا ربط مطابق)', detail: orphan.slice(0, 8).join(' · ') }];
return [2, { ok: true, msg: 'المتجر يعرض ' + sp.length + ' منتج — كلّ المربوط منها له مقابل بالجرد' + (unkeyed ? ' · ' + unkeyed + ' بلا باركود/ربط' : '') }];
}
});
});
}
},
{
id: 'sale-commission',
title: 'البيع ← العمولة',
desc: 'كل فاتورة بيع (فوق الجملة) يجب أن يقابلها سجل عمولة.',
run: function () {
return __awaiter(this, void 0, void 0, function () {
var invoices, comms, commSet, missing;
return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, q('invoices?select=id,total&order=created_at.desc&limit=50')];
case 1:
invoices = _b.sent();
return [4, q('invoice_commissions?select=invoice_id&limit=200')];
case 2:
comms = _b.sent();
if (!invoices)
return [2, { ok: null, msg: 'تعذّر قراءة الفواتير' }];
if (!invoices.length)
return [2, { ok: true, msg: 'لا فواتير بعد' }];
commSet = {};
(comms || []).forEach(function (c) { commSet[c.invoice_id] = true; });
missing = invoices.filter(function (i) { return Number(i.total) > 0 && comms && !commSet[i.id]; });
if (missing.length > invoices.length * 0.8)
return [2, { ok: false, msg: 'معظم الفواتير بلا عمولة — تحقّق من تسجيل العمولات' }];
return [2, { ok: true, msg: 'ترابط البيع→العمولة سليم' }];
}
});
});
}
},
{
id: 'commission-settlement',
title: 'العمولة ← التسوية',
desc: 'العمولات المدفوعة يجب أن تكون مربوطة بتسوية (settlement_id).',
run: function () {
return __awaiter(this, void 0, void 0, function () {
var paid, fs, since, orphan, legacy;
return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, q('invoice_commissions?paid=eq.true&select=id,settlement_id,paid_at&limit=200')];
case 1:
paid = _b.sent();
if (!paid)
return [2, { ok: null, msg: 'تعذّر قراءة العمولات' }];
if (!paid.length)
return [2, { ok: true, msg: 'لا عمولات مدفوعة بعد' }];
return [4, q('gmt_settlements?select=created_at&order=created_at.asc&limit=1')];
case 2:
fs = _b.sent();
since = fs && fs.length ? new Date(fs[0].created_at).getTime() : Infinity;
orphan = paid.filter(function (c) { return !c.settlement_id && c.paid_at && new Date(c.paid_at).getTime() >= since; });
legacy = paid.filter(function (c) { return !c.settlement_id; }).length - orphan.length;
if (orphan.length)
return [2, { ok: false, msg: orphan.length + ' عمولة مدفوعة بعد بدء التسويات بلا تسوية مربوطة — خلل بالتحصيل' + (legacy ? ' (+' + legacy + ' قديمة قبل التسويات)' : '') }];
if (legacy)
return [2, { ok: true, msg: 'لا خلل — ' + legacy + ' عمولة دُفعت يدوياً قبل وجود التسويات (بيانات قديمة)' }];
return [2, { ok: true, msg: 'كل عمولة مدفوعة مربوطة بتسوية (' + paid.length + ')' }];
}
});
});
}
},
{
id: 'order-invoice',
title: 'الأوردر ← الفاتورة',
desc: 'الأوردرات المنفّذة يجب أن تكون مقفلة/مربوطة بفاتورة.',
run: function () {
return __awaiter(this, void 0, void 0, function () {
var orders;
return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, q('gmt_orders?select=id,status,serial_code&order=created_at.desc&limit=50')];
case 1:
orders = _b.sent();
if (!orders)
return [2, { ok: null, msg: 'تعذّر قراءة الأوردرات' }];
if (!orders.length)
return [2, { ok: true, msg: 'لا أوردرات بعد' }];
return [2, { ok: true, msg: orders.length + ' أوردر — ترابط الأوردر→الفاتورة يُفحص عند الربط' }];
}
});
});
}
},
{
id: 'coupon-flow',
title: 'الكوبون: المتجر ← الكاشير',
desc: 'الكوبونات المستخدَمة يجب أن تكون مختومة (is_used) مرة واحدة فقط.',
run: function () {
return __awaiter(this, void 0, void 0, function () {
var coupons, used;
return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, q('gmt_coupons?select=code,is_used,used_at&limit=200')];
case 1:
coupons = _b.sent();
if (coupons === null)
return [2, { ok: null, msg: 'لا جدول كوبونات أو غير متصل' }];
if (!coupons.length)
return [2, { ok: true, msg: 'لا كوبونات' }];
used = coupons.filter(function (c) { return c.is_used; });
return [2, { ok: true, msg: coupons.length + ' كوبون · ' + used.length + ' مستخدَم (الختم مرة واحدة مضمون بالكود)' }];
}
});
});
}
},
{
id: 'warranty-invoice',
title: 'الكفالة ← الفاتورة',
desc: 'الكفالات يجب أن تكون مرتبطة برقم فاتورة صحيح.',
run: function () {
return __awaiter(this, void 0, void 0, function () {
return __generator(this, function (_b) {
return [2, { ok: null, msg: 'الكفالة بقاعدة منفصلة (DB3) — تُفحص من صفحتها' }];
});
});
}
}
];
function runAll() {
return __awaiter(this, void 0, void 0, function () {
var results, i, L, r, e_23;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
results = [];
i = 0;
_b.label = 1;
case 1:
if (!(i < LINKS.length)) return [3, 6];
L = LINKS[i];
_b.label = 2;
case 2:
_b.trys.push([2, 4, , 5]);
return [4, L.run()];
case 3:
r = _b.sent();
results.push({ id: L.id, title: L.title, desc: L.desc, ok: r.ok, msg: r.msg, detail: r.detail });
if (r.ok === false && window.GMTWarden && GMTWarden.flag) {
GMTWarden.flag({
kind: 'operational', severity: 'high', title: 'ترابط مكسور: ' + L.title,
what: r.msg, how: 'اختبار ترابط ' + L.id, why: r.detail || 'تدفّق البيانات بين الوحدتين غير سليم.'
});
}
return [3, 5];
case 4:
e_23 = _b.sent();
results.push({ id: L.id, title: L.title, ok: false, msg: 'خطأ: ' + String(e_23).slice(0, 80) });
return [3, 5];
case 5:
i++;
return [3, 1];
case 6: return [2, results];
}
});
});
}
window.GMTIntegrationTests = {
version: 1.0,
run: runAll,
links: LINKS
};
}());
;
(function () {
'use strict';
var DB = {
url: 'https://ysawzwtmodkqqbqoiojj.supabase.co',
key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlzYXd6d3Rtb2RrcXFicW9pb2pqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0NjI0OTUsImV4cCI6MjA5MjAzODQ5NX0.g-dBDpHzMsP_0IQAKFxzWkKzc_I13bGUMeYNgcUmrKQ',
};
var H = function () { return ({ apikey: DB.key, Authorization: 'Bearer ' + DB.key, 'Content-Type': 'application/json' }); };
var esc = function (s) { return String(s !== null && s !== void 0 ? s : '').replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]); }); };
var norm = function (b) { return String(b !== null && b !== void 0 ? b : '').trim().toLowerCase(); };
function rest(method, path, body, extra) {
return __awaiter(this, void 0, void 0, function () {
var r, _b, _c, t;
return __generator(this, function (_e) {
switch (_e.label) {
case 0: return [4, fetch(DB.url + '/rest/v1/' + path, {
method: method,
headers: __assign(__assign({}, H()), (extra || {})), body: body ? JSON.stringify(body) : undefined,
})];
case 1:
r = _e.sent();
if (!!r.ok) return [3, 3];
_b = Error.bind;
_c = 'HTTP ' + r.status + ' — ';
return [4, r.text().catch(function () { return ''; })];
case 2: throw new (_b.apply(Error, [void 0, _c + (_e.sent()).slice(0, 120)]))();
case 3:
if (r.status === 204)
return [2, null];
return [4, r.text()];
case 4:
t = _e.sent();
return [2, t ? JSON.parse(t) : null];
}
});
});
}
function invItems(inv) {
var raw = inv.items_snapshot;
if (typeof raw === 'string') {
try {
raw = JSON.parse(raw);
}
catch (_) {
raw = [];
}
}
if (!Array.isArray(raw))
raw = [];
return raw.map(function (i, idx) {
var _b, _c, _e, _f, _g, _j, _k, _l;
return ({
idx: idx, id: (i.id != null && i.id !== '') ? String(i.id) : '', notes: i.notes || '',
name: i.name || i.product_name || '',
barcode: i.barcode || (i.product && i.product.barcode) || '',
qty: Number(i.qty || i.quantity || 0),
unitPrice: Number((_c = (_b = i.unit_price) !== null && _b !== void 0 ? _b : i.unitPrice) !== null && _c !== void 0 ? _c : 0),
salePrice: Number((_f = (_e = i.sale_price) !== null && _e !== void 0 ? _e : i.salePrice) !== null && _f !== void 0 ? _f : 0),
wholePrice: Number((_j = (_g = i.whole_price) !== null && _g !== void 0 ? _g : i.wholePrice) !== null && _j !== void 0 ? _j : 0),
minPrice: Number((_l = (_k = i.min_price) !== null && _k !== void 0 ? _k : i.minPrice) !== null && _l !== void 0 ? _l : 0),
image_url: i.image_url || '',
});
});
}
var S = { invoices: [], products: [], report: null, busy: false };
function audit() {
return __awaiter(this, void 0, void 0, function () {
var brCols, prodSel, _b, invs, prods, byBarcode, invoicedBarcodes, invoicedIds, byPid, orphanItems, dupInvoices, assetLines, seenNo, orphanProducts, byId, isTransit, stockCols, sealedNotMoved, transitMissing, expectedById, invsById, stockGaps;
return __generator(this, function (_c) {
switch (_c.label) {
case 0: return [4, branchKeys().catch(function () { return []; })];
case 1:
brCols = _c.sent();
prodSel = ['id', 'name', 'barcode', 'created_at'].concat(brCols).join(',');
return [4, Promise.all([
rest('GET', 'import_log?select=*&order=created_at.desc&limit=1000'),
window.GMTFetchAll ? GMTFetchAll(function (p) { return rest('GET', p); }, 'products?select=' + prodSel) : rest('GET', 'products?select=' + prodSel + '&limit=5000'),
])];
case 2:
_b = __read.apply(void 0, [_c.sent(), 2]), invs = _b[0], prods = _b[1];
S.invoices = invs || [];
S.products = prods || [];
byBarcode = new Map();
S.products.forEach(function (p) { var b = norm(p.barcode); if (b)
byBarcode.set(b, p); });
invoicedBarcodes = new Set();
invoicedIds = new Set();
byPid = new Map(S.products.map(function (p) { return [String(p.id), p]; }));
orphanItems = [];
dupInvoices = [];
assetLines = 0;
seenNo = new Map();
S.invoices.forEach(function (inv) {
var no = String(inv.inv_number || '').trim();
if (no) {
if (seenNo.has(no))
dupInvoices.push({ inv: inv, first: seenNo.get(no) });
else
seenNo.set(no, inv);
}
invItems(inv).forEach(function (it) {
var b = norm(it.barcode);
if (b)
invoicedBarcodes.add(b);
if (it.id && byPid.has(it.id)) {
invoicedIds.add(it.id);
return;
}
if (b && byBarcode.has(b)) {
invoicedIds.add(String(byBarcode.get(b).id));
return;
}
if (/أصل للمحل|سجلّ الأصول|استخدام شخصي/.test(it.notes || '')) {
assetLines++;
return;
}
if (!(Number(it.qty) > 0))
return;
orphanItems.push({ inv: inv, item: it, kind: it.id ? 'dead' : (b ? 'nobc' : 'unlinked') });
});
});
orphanProducts = S.products.filter(function (p) { return !invoicedIds.has(String(p.id)) && !(norm(p.barcode) && invoicedBarcodes.has(norm(p.barcode))); })
.map(function (p) { return Object.assign(p, { _stock: brCols.reduce(function (n, c) { return n + (Number(p[c]) || 0); }, 0) }); })
.sort(function (a, b) { return b._stock - a._stock; });
byId = new Map(S.products.map(function (p) { return [String(p.id), p]; }));
isTransit = function (k) { return k === 'germany' || k === 'china'; };
stockCols = brCols.length ? brCols : ['germany', 'china', 'haleb'];
sealedNotMoved = [];
transitMissing = [];
S.invoices.forEach(function (inv) {
var mv = inv.transfer_moved;
if (typeof mv === 'string') {
try {
mv = JSON.parse(mv);
}
catch (_) {
mv = {};
}
}
mv = mv || {};
var raw = (typeof inv.items_snapshot === 'string')
? (function () { try {
return JSON.parse(inv.items_snapshot) || [];
}
catch (_) {
return [];
} })()
: (Array.isArray(inv.items_snapshot) ? inv.items_snapshot : []);
if (!raw.length)
return;
if (inv.transferred) {
var short = raw.filter(function (i) { return Number(mv[i.id] || 0) < Number(i.qty || 0); });
if (short.length) {
sealedNotMoved.push({
inv: inv,
missing: short.map(function (i) { return ({
name: i.name || i.id,
expected: Number(i.qty || 0),
moved: Number(mv[i.id] || 0),
}); }),
});
}
}
else if (String(inv.status || '') === 'transit') {
var src_1 = inv.source_branch || (inv.inv_type === 'germany' ? 'germany' : 'china');
var gap_1 = [];
raw.forEach(function (i) {
var p = byId.get(String(i.id));
if (!p)
return;
var remain = Number(i.qty || 0) - Number(mv[i.id] || 0);
var have = Number(p[src_1] || 0);
if (remain > 0 && have < remain)
gap_1.push({ name: i.name || i.id, need: remain, have: have });
});
if (gap_1.length)
transitMissing.push({ inv: inv, gap: gap_1 });
}
});
expectedById = new Map();
invsById = new Map();
S.invoices.forEach(function (inv) {
var raw = (typeof inv.items_snapshot === 'string')
? (function () { try {
return JSON.parse(inv.items_snapshot) || [];
}
catch (_) {
return [];
} })()
: (Array.isArray(inv.items_snapshot) ? inv.items_snapshot : []);
raw.forEach(function (i) {
var k = String(i.id || '');
if (!k)
return;
expectedById.set(k, (expectedById.get(k) || 0) + Number(i.qty || 0));
if (!invsById.has(k))
invsById.set(k, []);
invsById.get(k).push({ n: inv.inv_number || '—', q: Number(i.qty || 0), st: inv.status || '', tr: !!inv.transferred, at: inv.arrived_at || inv.created_at || '' });
});
});
S.invsById = invsById;
S.byId = byId;
S.stockCols = stockCols;
stockGaps = [];
expectedById.forEach(function (expected, id) {
var p = byId.get(id);
if (!p)
return;
var actual = stockCols.reduce(function (n, c) { return n + (Number(p[c]) || 0); }, 0);
var diff = actual - expected;
if (Math.abs(diff) > 0) {
stockGaps.push({ id: id, name: p.name, expected: expected, actual: actual, diff: diff, transit: stockCols.filter(isTransit).reduce(function (n, c) { return n + (Number(p[c]) || 0); }, 0) });
}
});
stockGaps.sort(function (a, b) { return b.diff - a.diff; });
S.report = {
invoices: S.invoices.length,
products: S.products.length,
orphanItems: orphanItems,
orphanProducts: orphanProducts,
dupInvoices: dupInvoices,
sealedNotMoved: sealedNotMoved,
transitMissing: transitMissing,
stockGaps: stockGaps,
surplus: stockGaps.filter(function (g) { return g.diff > 0; }).length,
noBarcodeItems: 0,
assetLines: assetLines,
orphanStock: orphanProducts.filter(function (p) { return p._stock > 0; }).length,
at: new Date(),
};
return [2, S.report];
}
});
});
}
function recreateProduct(entry) {
return __awaiter(this, void 0, void 0, function () {
var it, branchCols, np, res, prod;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
it = entry.item;
return [4, branchKeys()];
case 1:
branchCols = _b.sent();
np = {
name: it.name || 'قطعة من فاتورة ' + (entry.inv.inv_number || ''),
barcode: it.barcode,
price: it.salePrice || 0,
wholesale_price: it.wholePrice || 0,
cost_price: it.unitPrice || 0,
net_cost: it.minPrice || 0,
image_url: it.image_url || null,
};
branchCols.forEach(function (k) { np[k] = 0; });
return [4, rest('POST', 'products', np, { Prefer: 'return=representation' })];
case 2:
res = _b.sent();
prod = Array.isArray(res) ? res[0] : res;
if (!(prod && prod.id)) return [3, 4];
return [4, linkLine(entry, prod)];
case 3:
_b.sent();
_b.label = 4;
case 4: return [2, prod];
}
});
});
}
function linkLine(entry, prod) {
return __awaiter(this, void 0, void 0, function () {
var rows, row, arr, line;
return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, rest('GET', 'import_log?id=eq.' + encodeURIComponent(entry.inv.id) + '&select=id,items_snapshot')];
case 1:
rows = _b.sent();
row = Array.isArray(rows) ? rows[0] : null;
if (!row)
throw new Error('الفاتورة غير موجودة');
arr = row.items_snapshot;
if (typeof arr === 'string') {
try {
arr = JSON.parse(arr);
}
catch (_) {
arr = null;
}
}
if (!Array.isArray(arr) || !arr[entry.item.idx])
throw new Error('البند غير موجود في الفاتورة');
line = arr[entry.item.idx];
if (String(line.name || line.product_name || '') !== String(entry.item.name || ''))
throw new Error('تغيّرت الفاتورة منذ الفحص — أعد الفحص');
line.id = prod.id;
if (!line.barcode && prod.barcode)
line.barcode = prod.barcode;
line.notes = (line.notes ? line.notes + ' · ' : '') + 'رُبط بالجرد «' + (prod.name || '') + '» (تدقيق المشتريات والجرد)';
return [4, rest('PATCH', 'import_log?id=eq.' + encodeURIComponent(row.id), { items_snapshot: arr })];
case 2:
_b.sent();
try {
window.GMTAudit && GMTAudit.log({ action: 'purchase_line_link', entity: 'import_log', entityId: String(row.id), entityName: entry.inv.inv_number || '', newValue: String(prod.id), reason: (entry.item.name || '') + ' ⇐ ' + (prod.name || '') });
}
catch (_) { }
return [2];
}
});
});
}
function invoiceOrphanProducts(list) {
return __awaiter(this, void 0, void 0, function () {
var bcols, moved, items, entry;
return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, branchKeys()];
case 1:
bcols = _b.sent();
moved = {};
items = list.map(function (p) {
var total = (bcols || []).reduce(function (s, k) { return s + (Number(p[k]) || 0); }, 0);
if (p.id != null && total > 0)
moved[String(p.id)] = total;
return {
id: p.id, name: p.name, barcode: p.barcode || '',
qty: total,
unit_price: Number(p.cost_price || 0) || 0,
sale_price: Number(p.price || 0) || 0,
whole_price: Number(p.wholesale_price || 0) || 0,
min_price: 0, image_url: p.image_url || '',
notes: 'تسوية — كمية كانت بالجرد بلا فاتورة',
};
});
entry = {
inv_number: 'AUDIT-' + Date.now().toString().slice(-8),
inv_type: 'instant',
supplier: 'تسوية تدقيق (بلا مورّد)',
status: 'arrived',
transferred: true,
transferred_at: new Date().toISOString(),
transferred_by: 'audit',
transfer_moved: moved,
items_snapshot: items,
shipping_notes: 'فاتورة تسوية: تبرّر الكميات الموجودة بالجرد بلا فاتورة (مرحّلة مسبقاً — لا تُضيف مخزوناً). راجعها وعدّل الأسعار.',
created_at: new Date().toISOString(),
};
return [2, rest('POST', 'import_log', entry, { Prefer: 'return=representation' })];
}
});
});
}
var _branchCache = null;
function branchKeys() {
return __awaiter(this, void 0, void 0, function () {
var rows, _6;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (_branchCache)
return [2, _branchCache];
_b.label = 1;
case 1:
_b.trys.push([1, 3, , 4]);
return [4, rest('GET', 'inv_columns?is_branch=eq.true&select=key_name')];
case 2:
rows = _b.sent();
_branchCache = (rows || []).map(function (r) { return r.key_name; });
return [3, 4];
case 3:
_6 = _b.sent();
_branchCache = [];
return [3, 4];
case 4: return [2, _branchCache];
}
});
});
}
function open() {
var ov = document.getElementById('intg-ov');
if (ov) {
if (ov._gmtClose)
ov._gmtClose();
else
ov.remove();
}
var _gmtM_SH_D04n_5 = GMTModal.open({ bare: true, dismissible: false, id: 'intg-ov' });
ov = _gmtM_SH_D04n_5.el;
ov.id = 'intg-ov';
ov._gmtClose = function () { return _gmtM_SH_D04n_5.close(); };
_gmtM_SH_D04n_5.body.innerHTML = "<div style=\"background:#fff;border-radius:18px;max-width:780px;width:100%;margin:auto;font-family:'Cairo',sans-serif;direction:rtl;overflow:hidden;\">\n      <div style=\"background:linear-gradient(135deg,#1a1a1a,#2a1215);color:#fff;padding:14px 18px;border-bottom:3px solid #D5001C;display:flex;align-items:center;gap:10px;\">\n        <div style=\"flex:1;\"><div style=\"font-size:16px;font-weight:900;\">\uD83D\uDD17 \u062A\u062F\u0642\u064A\u0642 \u0627\u0644\u0641\u0648\u0627\u062A\u064A\u0631 \u0648\u0627\u0644\u062C\u0631\u062F</div>\n        <div style=\"font-size:11px;color:#cbd5e1;\">\u0643\u0644 \u0642\u0637\u0639\u0629 \u0628\u0627\u0644\u062C\u0631\u062F \u0644\u0647\u0627 \u0641\u0627\u062A\u0648\u0631\u0629 \u00B7 \u0643\u0644 \u0628\u0646\u062F \u0641\u0627\u062A\u0648\u0631\u0629 \u0644\u0647 \u0642\u0637\u0639\u0629 \u00B7 \u0644\u0627 \u0641\u0648\u0627\u062A\u064A\u0631 \u0645\u0643\u0631\u0631\u0629</div></div>\n        <button onclick=\"GMTModal.of(this).close()\" style=\"background:rgba(255,255,255,.15);color:#fff;border:none;border-radius:9px;padding:7px 12px;font-weight:800;font-family:inherit;cursor:pointer;\">\u0625\u063A\u0644\u0627\u0642</button>\n      </div>\n      <div id=\"intg-body\" style=\"padding:18px;\"><div style=\"text-align:center;padding:30px;color:#5b6472;font-weight:800;font-size:13px;\">\u23F3 \u062C\u0627\u0631\u064D \u0627\u0644\u0641\u062D\u0635\u2026</div></div>\n    </div>";
audit().then(render).catch(function (e) {
document.getElementById('intg-body').innerHTML = "<div style=\"color:#dc2626;font-weight:800;font-size:13px;\">\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0641\u062D\u0635: ".concat(esc(e.message), "</div>");
});
}
function prodDetail(id, head, color) {
var p = (S.byId && S.byId.get(String(id))) || {};
var lbl = function (k) { var b = (window.branches || []).find(function (x) { return x.key_name === k; }); return (b && b.display_name) || ({ germany: 'ألمانيا (بالطريق)', china: 'الصين (بالطريق)', haleb: 'حلب', daraa: 'درعا', homs: 'حمص', kurani: 'كوراني', hny_sbyl: 'هاني سبيل', fakhouri: 'فاخوري', sarmada: 'سرمدا' }[k] || k); };
var br = (S.stockCols || []).filter(function (k) { return Number(p[k]) || 0; }).map(function (k) { return "<span style=\"display:inline-block;background:#f1f5f9;border-radius:8px;padding:2px 7px;margin:2px;\">".concat(esc(lbl(k)), ": <b>").concat(Number(p[k]), "</b></span>"); }).join('') || '<span style="color:#94a3b8;">لا مخزون بأيّ فرع</span>';
var st = { arrived: 'واصلة', transit: 'بالطريق', cancelled: 'ملغاة', shortage: 'عجز' };
var iv = ((S.invsById && S.invsById.get(String(id))) || []).map(function (x) { return "<div style=\"padding:2px 0;\">\uD83E\uDDFE <b dir=\"ltr\">".concat(esc(x.n), "</b> \u00D7 ").concat(x.q, " \u00B7 ").concat(esc(st[x.st] || x.st || '—')).concat(x.tr ? ' · مختومة' : '').concat(x.at ? ' · ' + new Date(x.at).toLocaleDateString('ar-SY') : '', "</div>"); }).join('') || '<div style="color:#b45309;">لا فاتورة شراء لهذه القطعة</div>';
var href = 'inventory.html?pid=' + encodeURIComponent(String(id)) + '&view=mov';
var onInv = typeof window.openProductMovement === 'function';
return "<details data-intg-prod=\"".concat(esc(String(id)), "\" style=\"border-bottom:1px solid #f3f4f6;font-size:11.5px;\">\n      <summary style=\"padding:8px 11px;cursor:pointer;list-style:none;display:flex;justify-content:space-between;gap:6px;align-items:center;\">").concat(head, "<span style=\"color:").concat(color || '#64748b', ";font-size:10px;\">\u25BE \u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644</span></summary>\n      <div style=\"padding:4px 14px 10px;background:#fafafa;line-height:1.7;font-weight:700;color:#334155;\">\n        <div style=\"margin-bottom:4px;\">\uD83D\uDCE6 \u0627\u0644\u0643\u0645\u064A\u0629 \u0627\u0644\u0622\u0646: ").concat(br, "</div>\n        <div style=\"margin-bottom:6px;\">").concat(iv, "</div>\n        <a data-intg-mov href=\"").concat(href, "\" ").concat(onInv ? "onclick=\"event.preventDefault();window.__intgMov('".concat(esc(String(id)), "','").concat(esc(String(p.barcode || '').replace(/'/g, '')), "')\"") : 'target="_blank" rel="noopener"', " style=\"display:inline-block;background:#0f172a;color:#fff;border-radius:9px;padding:5px 10px;text-decoration:none;font-size:11px;\">\uD83D\uDCDC \u0627\u0644\u0633\u062C\u0644\u0651 \u0627\u0644\u0643\u0627\u0645\u0644: \u0627\u0644\u062D\u0631\u0643\u0629 \u0648\u0627\u0644\u0641\u0648\u0627\u062A\u064A\u0631 \u0648\u0627\u0644\u0645\u0628\u064A\u0639\u0627\u062A</a>\n      </div></details>");
}
window.__intgMov = function (id, bc) {
var up = function () { var m = document.getElementById('movement-modal'); if (m)
m.style.zIndex = '99500'; };
try {
Promise.resolve(window.openProductMovement(id, bc)).then(up, up);
}
catch (_) { }
up();
setTimeout(up, 50);
};
function render() {
var r = S.report;
var body = document.getElementById('intg-body');
if (!body)
return;
var clean = !r.orphanItems.length && !r.orphanProducts.length && !r.dupInvoices.length;
body.innerHTML = "\n      <div style=\"display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:9px;margin-bottom:16px;\">\n        <div style=\"background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:10px;text-align:center;\">\n          <div style=\"font-size:18px;font-weight:900;\">".concat(r.invoices, "</div><div style=\"font-size:10px;color:#526077;font-weight:700;\">\u0641\u0627\u062A\u0648\u0631\u0629</div></div>\n        <div style=\"background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:10px;text-align:center;\">\n          <div style=\"font-size:18px;font-weight:900;\">").concat(r.products, "</div><div style=\"font-size:10px;color:#526077;font-weight:700;\">\u0642\u0637\u0639\u0629 \u0628\u0627\u0644\u062C\u0631\u062F</div></div>\n        <div style=\"background:").concat(r.orphanItems.length ? '#fef2f2' : '#f0fdf4', ";border:1px solid ").concat(r.orphanItems.length ? '#fecaca' : '#bbf7d0', ";border-radius:12px;padding:10px;text-align:center;\">\n          <div style=\"font-size:18px;font-weight:900;color:").concat(r.orphanItems.length ? '#dc2626' : '#15803d', ";\">").concat(r.orphanItems.length, "</div>\n          <div style=\"font-size:10px;color:#526077;font-weight:700;\">\u0628\u0646\u062F \u0641\u0627\u062A\u0648\u0631\u0629 \u064A\u062A\u064A\u0645</div></div>\n        <div style=\"background:").concat(r.orphanProducts.length ? '#fffbeb' : '#f0fdf4', ";border:1px solid ").concat(r.orphanProducts.length ? '#fde68a' : '#bbf7d0', ";border-radius:12px;padding:10px;text-align:center;\">\n          <div style=\"font-size:18px;font-weight:900;color:").concat(r.orphanProducts.length ? '#b45309' : '#15803d', ";\">").concat(r.orphanProducts.length, "</div>\n          <div style=\"font-size:10px;color:#526077;font-weight:700;\">\u0642\u0637\u0639\u0629 \u0628\u0644\u0627 \u0641\u0627\u062A\u0648\u0631\u0629</div></div>\n        <div style=\"background:").concat(r.dupInvoices.length ? '#fffbeb' : '#f0fdf4', ";border:1px solid ").concat(r.dupInvoices.length ? '#fde68a' : '#bbf7d0', ";border-radius:12px;padding:10px;text-align:center;\">\n          <div style=\"font-size:18px;font-weight:900;color:").concat(r.dupInvoices.length ? '#a21caf' : '#15803d', ";\">").concat(r.dupInvoices.length, "</div>\n          <div style=\"font-size:10px;color:#526077;font-weight:700;\">\u0641\u0627\u062A\u0648\u0631\u0629 \u0645\u0643\u0631\u0631\u0629</div></div>\n      </div>\n\n      ").concat(clean ? "<div style=\"background:#f0fdf4;border:1.5px solid #86efac;border-radius:14px;padding:20px;text-align:center;color:#166534;font-weight:900;font-size:14px;\">\n        \u2705 \u0627\u0644\u0631\u0628\u0637 \u0633\u0644\u064A\u0645 \u062A\u0645\u0627\u0645\u0627\u064B \u2014 \u0643\u0644 \u0642\u0637\u0639\u0629 \u0644\u0647\u0627 \u0641\u0627\u062A\u0648\u0631\u0629\u060C \u0648\u0643\u0644 \u0628\u0646\u062F \u0641\u0627\u062A\u0648\u0631\u0629 \u0644\u0647 \u0642\u0637\u0639\u0629 \u0628\u0627\u0644\u062C\u0631\u062F.</div>" : '', "\n\n      ").concat(r.orphanItems.length ? "\n      <div style=\"margin-bottom:16px;\">\n        <div style=\"font-size:13px;font-weight:900;color:#dc2626;margin-bottom:4px;\">\uD83D\uDEA8 \u0628\u0646\u0648\u062F \u0645\u0634\u062A\u0631\u064A\u0627\u062A \u063A\u064A\u0631 \u0645\u0631\u0628\u0648\u0637\u0629 \u0628\u0627\u0644\u062C\u0631\u062F</div>\n        <div style=\"font-size:11px;color:#5b6472;font-weight:700;line-height:1.8;margin-bottom:8px;\">\n          \u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629 \u0645\u0648\u062C\u0648\u062F\u0629 \u0648\u0627\u0644\u0642\u0637\u0639\u0629 \u063A\u064A\u0631 \u0645\u0631\u0628\u0648\u0637\u0629 \u0628\u0647\u0627 \u2014 \u0641\u062A\u0631\u062D\u064A\u0644\u0647\u0627 \u064A\u0630\u0647\u0628 \u0633\u064F\u062F\u0649 \u0648\u0644\u0627 \u062A\u0638\u0647\u0631 \u0641\u064A \u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0642\u0637\u0639\u0629.\n          \u00AB\uD83D\uDD17 \u0627\u0631\u0628\u0637\u0647\u00BB \u0625\u0646 \u0643\u0627\u0646\u062A \u0627\u0644\u0642\u0637\u0639\u0629 \u0645\u0648\u062C\u0648\u062F\u0629 \u0628\u0627\u0644\u062C\u0631\u062F \u0628\u0627\u0633\u0645\u064D \u0622\u062E\u0631 \u00B7 \u00AB\u21A9\uFE0E \u0623\u0646\u0634\u0626\u0647\u0627\u00BB \u0625\u0646 \u0644\u0645 \u062A\u0643\u0646 \u0645\u0648\u062C\u0648\u062F\u0629 (\u0628\u0643\u0645\u064A\u0627\u062A \u0635\u0641\u0631 \u0648\u0628\u0628\u064A\u0627\u0646\u0627\u062A \u0641\u0627\u062A\u0648\u0631\u062A\u0647\u0627).\n        </div>\n        <div style=\"border:1px solid #e5e7eb;border-radius:12px;max-height:200px;overflow:auto;\">\n          ".concat(r.orphanItems.map(function (e, i) { return "<div style=\"display:flex;align-items:center;gap:8px;padding:9px 11px;border-bottom:1px solid #f3f4f6;font-size:11.5px;\">\n            <div style=\"flex:1;\">\n              <div style=\"font-weight:800;\">".concat(esc(e.item.name) || '(بلا اسم)', "</div>\n              <div style=\"color:#5b6472;font-weight:700;font-size:10px;\">\u0641\u0627\u062A\u0648\u0631\u0629 ").concat(esc(e.inv.inv_number || '—'), " \u00B7 ").concat(esc(e.inv.status === 'transit' ? '🚢 في الطريق' : '📦 واصلة'), " \u00B7 \u00D7").concat(esc(e.item.qty), " \u00B7 ").concat(e.kind === 'dead' ? 'قطعتها محذوفة من الجرد' : e.kind === 'nobc' ? 'باركود <span dir="ltr">' + esc(e.item.barcode) + '</span> غير موجود بالجرد' : 'بلا قطعة ولا باركود', "</div>\n            </div>\n            <button onclick=\"GMTIntegrity.linkItem(").concat(i, ")\" data-intg-link style=\"background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;border-radius:8px;padding:6px 10px;font-family:inherit;font-size:10.5px;font-weight:800;cursor:pointer;white-space:nowrap;\">\uD83D\uDD17 \u0627\u0631\u0628\u0637\u0647</button>\n            <button onclick=\"GMTIntegrity.fixItem(").concat(i, ")\" style=\"background:#fef2f2;color:#dc2626;border:1px solid #fecaca;border-radius:8px;padding:6px 10px;font-family:inherit;font-size:10.5px;font-weight:800;cursor:pointer;white-space:nowrap;\">\u21A9\uFE0E \u0623\u0646\u0634\u0626\u0647\u0627</button>\n          </div>"); }).join(''), "\n        </div>\n        <button onclick=\"GMTIntegrity.fixAllItems()\" style=\"width:100%;margin-top:8px;background:#dc2626;color:#fff;border:none;border-radius:10px;padding:11px;font-family:inherit;font-weight:900;font-size:12.5px;cursor:pointer;\">\n          \u21A9\uFE0E \u0625\u0639\u0627\u062F\u0629 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0643\u0644 (").concat(r.orphanItems.length, " \u0642\u0637\u0639\u0629) \u0628\u0627\u0644\u062C\u0631\u062F\n        </button>\n      </div>") : '', "\n\n      ").concat(r.orphanProducts.length ? "\n      <div style=\"margin-bottom:16px;\">\n        <div style=\"font-size:13px;font-weight:900;color:#b45309;margin-bottom:4px;\">\u26A0\uFE0F \u0642\u0637\u0639 \u0628\u0627\u0644\u062C\u0631\u062F \u0628\u0644\u0627 \u0641\u0627\u062A\u0648\u0631\u0629 \u0634\u0631\u0627\u0621".concat(r.orphanStock ? ' — ' + r.orphanStock + ' منها لها مخزون' : '', "</div>\n        <div style=\"font-size:11px;color:#5b6472;font-weight:700;line-height:1.8;margin-bottom:8px;\">\n          \u0642\u0637\u0639 \u062F\u062E\u0644\u062A \u0627\u0644\u062C\u0631\u062F \u064A\u062F\u0648\u064A\u0627\u064B \u0623\u0648 \u0642\u0628\u0644 \u0627\u0644\u0646\u0638\u0627\u0645. \u0627\u0644\u0642\u0627\u0639\u062F\u0629: \u0643\u0644 \u0642\u0637\u0639\u0629 \u0644\u0647\u0627 \u0641\u0627\u062A\u0648\u0631\u0629 \u2014\n          \u0627\u0644\u0632\u0631 \u0623\u062F\u0646\u0627\u0647 \u064A\u064F\u0646\u0634\u0626 \u0644\u0647\u0627 \u00AB\u0641\u0627\u062A\u0648\u0631\u0629 \u062A\u0633\u0648\u064A\u0629 (\u0634\u0631\u0627\u0621 \u0641\u0648\u0631\u064A)\u00BB \u0648\u0627\u062D\u062F\u0629 \u062A\u062C\u0645\u0639\u0647\u0627\u060C \u0639\u062F\u0651\u0644 \u0628\u064A\u0627\u0646\u0627\u062A\u0647\u0627 \u0644\u0627\u062D\u0642\u0627\u064B.\n        </div>\n        <div style=\"border:1px solid #e5e7eb;border-radius:12px;max-height:340px;overflow:auto;\">\n          ").concat(r.orphanProducts.slice(0, 60).map(function (p) { return prodDetail(p.id, "<span><span style=\"font-weight:800;\">".concat(esc(p.name), "</span>\n            ").concat(p._stock > 0 ? "<span style=\"color:#b45309;font-size:10.5px;font-weight:900;\"> \u00B7 \u0645\u062E\u0632\u0648\u0646 ".concat(p._stock, "</span>") : '', "\n            <span style=\"color:#5b6472;font-size:10px;font-weight:700;\" dir=\"ltr\">").concat(esc(p.barcode) || '(بلا باركود)', "</span></span>"), '#b45309'); }).join(''), "\n          ").concat(r.orphanProducts.length > 60 ? "<div style=\"padding:8px;text-align:center;color:#5b6472;font-size:10.5px;font-weight:700;\">\u2026\u0648".concat(r.orphanProducts.length - 60, " \u0623\u062E\u0631\u0649</div>") : '', "\n        </div>\n        <button onclick=\"GMTIntegrity.fixOrphanProducts()\" style=\"width:100%;margin-top:8px;background:#b45309;color:#fff;border:none;border-radius:10px;padding:11px;font-family:inherit;font-weight:900;font-size:12.5px;cursor:pointer;\">\n          \uD83E\uDDFE \u0625\u0646\u0634\u0627\u0621 \u0641\u0627\u062A\u0648\u0631\u0629 \u062A\u0633\u0648\u064A\u0629 \u0644\u0647\u0627 (").concat(r.orphanProducts.length, " \u0642\u0637\u0639\u0629)\n        </button>\n      </div>") : '', "\n\n      ").concat(r.dupInvoices.length ? "\n      <div style=\"margin-bottom:16px;\">\n        <div style=\"font-size:13px;font-weight:900;color:#a21caf;margin-bottom:4px;\">\uD83D\uDD01 \u0641\u0648\u0627\u062A\u064A\u0631 \u0628\u0631\u0642\u0645 \u0645\u0643\u0631\u0631</div>\n        <div style=\"font-size:11px;color:#5b6472;font-weight:700;margin-bottom:8px;\">\u0631\u0627\u062C\u0639\u0647\u0627 \u0628\u0646\u0641\u0633\u0643 \u2014 \u0627\u0644\u062D\u0630\u0641 \u064A\u062F\u0648\u064A \u0639\u0645\u062F\u0627\u064B (\u0642\u062F \u064A\u0643\u0648\u0646 \u0627\u0644\u062A\u0643\u0631\u0627\u0631 \u0645\u0642\u0635\u0648\u062F\u0627\u064B).</div>\n        <div style=\"border:1px solid #e5e7eb;border-radius:12px;max-height:150px;overflow:auto;\">\n          ".concat(r.dupInvoices.map(function (d) { return "<div style=\"padding:9px 11px;border-bottom:1px solid #f3f4f6;font-size:11.5px;\">\n            <span style=\"font-weight:900;\">".concat(esc(d.inv.inv_number), "</span>\n            <span style=\"color:#5b6472;font-weight:700;font-size:10px;\"> \u2014 \u0645\u0643\u0631\u0631\u0629 (").concat(esc(d.inv.supplier || ''), " \u00B7 ").concat(new Date(d.inv.created_at).toLocaleDateString('ar-SY'), ")</span>\n          </div>"); }).join(''), "\n        </div>\n      </div>") : '', "\n\n      ").concat((r.stockGaps && r.stockGaps.filter(function (g) { return g.diff > 0; }).length) ? "\n      <div style=\"margin-bottom:16px;\">\n        <div style=\"font-size:13px;font-weight:900;color:#dc2626;margin-bottom:4px;\">\uD83D\uDD34 \u0632\u064A\u0627\u062F\u0629 \u063A\u064A\u0631 \u0645\u0628\u0631\u064E\u0651\u0631\u0629 \u0628\u0627\u0644\u0645\u062E\u0632\u0648\u0646 (\u0628\u0635\u0645\u0629 \u0627\u0644\u0645\u0636\u0627\u0639\u0641\u0629)</div>\n        <div style=\"font-size:11px;color:#5b6472;font-weight:700;margin-bottom:8px;\">\u0627\u0644\u0645\u062E\u0632\u0648\u0646 \u0627\u0644\u0641\u0639\u0644\u064A <b>\u0623\u0643\u0628\u0631</b> \u0645\u0646 \u0645\u062C\u0645\u0648\u0639 \u0627\u0644\u0641\u0648\u0627\u062A\u064A\u0631 \u2014 \u0644\u0627 \u064A\u0645\u0643\u0646 \u0623\u0646 \u064A\u0632\u064A\u062F \u0625\u0644\u0627 \u0628\u0645\u0636\u0627\u0639\u0641\u0629 \u0643\u062A\u0627\u0628\u0629 \u0623\u0648 \u062A\u0639\u062F\u064A\u0644 \u064A\u062F\u0648\u064A. \u0631\u0627\u062C\u0639\u0647\u0627 \u0641\u0648\u0631\u0627\u064B.</div>\n        <div style=\"border:1px solid #fecaca;border-radius:12px;max-height:360px;overflow:auto;\">\n          ".concat(r.stockGaps.filter(function (g) { return g.diff > 0; }).slice(0, 40).map(function (g) { return prodDetail(g.id, "<span style=\"font-weight:800;\">".concat(esc(g.name || ''), "</span>\n            <span style=\"font-weight:900;color:#dc2626;white-space:nowrap;-webkit-margin-start:auto;margin-inline-start:auto;\">+").concat(g.diff, " <span style=\"color:#5b6472;font-weight:700;\">(\u0641\u0648\u0627\u062A\u064A\u0631 ").concat(g.expected, " \u00B7 \u0645\u062E\u0632\u0648\u0646 ").concat(g.actual, ")</span></span>"), '#dc2626'); }).join(''), "\n        </div>\n      </div>") : '', "\n\n      ").concat((r.sealedNotMoved && r.sealedNotMoved.length) ? "\n      <div style=\"margin-bottom:16px;\">\n        <div style=\"font-size:13px;font-weight:900;color:#b91c1c;margin-bottom:4px;\">\u26D4 \u0641\u0648\u0627\u062A\u064A\u0631 \u0645\u062E\u062A\u0648\u0645\u0629 \u00AB\u0648\u0627\u0635\u0644\u0629\u00BB \u0648\u0643\u0645\u064A\u0627\u062A\u0647\u0627 \u0644\u0645 \u062A\u0635\u0644</div>\n        <div style=\"font-size:11px;color:#5b6472;font-weight:700;margin-bottom:8px;\">\u0647\u0630\u0647 \u0647\u064A \u0627\u0644\u0641\u0648\u0627\u062A\u064A\u0631 \u0627\u0644\u062A\u064A \u062E\u064F\u062A\u0645\u062A \u0643\u0646\u0627\u062C\u062D\u0629 \u0648\u0627\u0644\u0628\u0636\u0627\u0639\u0629 \u0644\u0645 \u062A\u062F\u062E\u0644 \u0641\u0639\u0644\u064A\u0627\u064B. \u0627\u0633\u062A\u062E\u062F\u0645 \u00AB\uD83D\uDD13 \u0641\u0643\u0651 \u062E\u062A\u0645\u00BB \u0628\u0627\u0644\u0645\u0634\u062A\u0631\u064A\u0627\u062A \u062B\u0645 \u0623\u0639\u062F \u0627\u0644\u062A\u0631\u062D\u064A\u0644.</div>\n        <div style=\"border:1px solid #fecaca;border-radius:12px;max-height:190px;overflow:auto;\">\n          ".concat(r.sealedNotMoved.slice(0, 30).map(function (d) { return "<div style=\"padding:9px 11px;border-bottom:1px solid #fee2e2;font-size:11.5px;\">\n            <div style=\"font-weight:900;\">".concat(esc(d.inv.inv_number || ''), "</div>\n            ").concat(d.missing.slice(0, 5).map(function (m) { return "<div style=\"color:#5b6472;font-weight:700;font-size:10.5px;\">\u2022 ".concat(esc(m.name), " \u2014 \u0648\u0635\u0644 ").concat(m.moved, " \u0645\u0646 ").concat(m.expected, "</div>"); }).join(''), "\n            ").concat(d.missing.length > 5 ? "<div style=\"color:#5b6472;font-size:10px;font-weight:700;\">\u2026\u0648".concat(d.missing.length - 5, " \u0635\u0646\u0641 \u0622\u062E\u0631</div>") : '', "\n          </div>"); }).join(''), "\n        </div>\n      </div>") : '', "\n\n      ").concat((r.transitMissing && r.transitMissing.length) ? "\n      <div style=\"margin-bottom:16px;\">\n        <div style=\"font-size:13px;font-weight:900;color:#c2410c;margin-bottom:4px;\">\uD83D\uDFE0 \u0641\u0648\u0627\u062A\u064A\u0631 \u00AB\u0628\u0627\u0644\u0637\u0631\u064A\u0642\u00BB \u0628\u0644\u0627 \u0631\u0635\u064A\u062F \u0643\u0627\u0641\u064D \u0628\u0645\u062E\u0632\u0648\u0646 \u0627\u0644\u0639\u0628\u0648\u0631</div>\n        <div style=\"font-size:11px;color:#5b6472;font-weight:700;margin-bottom:8px;\">\u0644\u0648 \u0631\u062D\u0651\u0644\u062A\u0647\u0627 \u0627\u0644\u0622\u0646 \u0644\u0646 \u062A\u0635\u0644 \u0643\u0644 \u0627\u0644\u0642\u0637\u0639. \u0639\u0627\u0644\u062C\u0647\u0627 \u0642\u0628\u0644 \u0627\u0644\u062A\u0631\u062D\u064A\u0644.</div>\n        <div style=\"border:1px solid #fed7aa;border-radius:12px;max-height:170px;overflow:auto;\">\n          ".concat(r.transitMissing.slice(0, 30).map(function (d) { return "<div style=\"padding:9px 11px;border-bottom:1px solid #ffedd5;font-size:11.5px;\">\n            <div style=\"font-weight:900;\">".concat(esc(d.inv.inv_number || ''), "</div>\n            ").concat(d.gap.slice(0, 5).map(function (g) { return "<div style=\"color:#5b6472;font-weight:700;font-size:10.5px;\">\u2022 ".concat(esc(g.name), " \u2014 \u0645\u0637\u0644\u0648\u0628 ").concat(g.need, " \u00B7 \u0645\u062A\u0648\u0641\u0631 ").concat(g.have, "</div>"); }).join(''), "\n          </div>"); }).join(''), "\n        </div>\n      </div>") : '', "\n\n      ").concat(r.assetLines ? "<div style=\"background:#f8fafc;border:1px solid #e2e8f0;border-radius:11px;padding:10px;font-size:11px;color:#475569;font-weight:700;line-height:1.8;margin-bottom:8px;\">\n        \uD83C\uDFEA ".concat(r.assetLines, " \u0628\u0646\u062F \u0645\u0634\u062A\u0631\u064A\u0627\u062A \u00AB\u0623\u0635\u0644 \u0644\u0644\u0645\u062D\u0644\u00BB \u0623\u0648 \u00AB\u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0634\u062E\u0635\u064A\u00BB (\u0633\u062A\u0627\u0646\u062F\u0627\u062A \u00B7 \u0642\u0627\u0631\u0626 \u0628\u0627\u0631\u0643\u0648\u062F\u2026) \u2014 \u062E\u0627\u0631\u062C \u0627\u0644\u062C\u0631\u062F \u0639\u0645\u062F\u0627\u064B.\n      </div>") : '', "\n      ").concat(r.noBarcodeItems ? "<div style=\"background:#f8fafc;border:1px solid #e2e8f0;border-radius:11px;padding:10px;font-size:11px;color:#475569;font-weight:700;line-height:1.8;\">\n        \u2139\uFE0F ".concat(r.noBarcodeItems, " \u0628\u0646\u062F \u0641\u0627\u062A\u0648\u0631\u0629 \u0628\u0644\u0627 \u0628\u0627\u0631\u0643\u0648\u062F \u2014 \u0644\u0627 \u064A\u0645\u0643\u0646 \u0631\u0628\u0637\u0647 \u0622\u0644\u064A\u0627\u064B. \u0623\u0636\u0641 \u0644\u0647 \u0628\u0627\u0631\u0643\u0648\u062F\u0627\u064B \u0628\u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629 \u0644\u064A\u062F\u062E\u0644 \u0627\u0644\u062A\u062F\u0642\u064A\u0642.\n      </div>") : '', "\n\n      <div style=\"margin-top:14px;font-size:10.5px;color:#5b6472;font-weight:700;text-align:center;\">\u0622\u062E\u0631 \u0641\u062D\u0635: ").concat(r.at.toLocaleString('ar-SY'), "</div>");
}
var API = {
open: open,
audit: audit,
linkItem: function (i) {
return __awaiter(this, void 0, void 0, function () {
var e, ask, q, _b, words, hits, k, _c, prod, err_2;
return __generator(this, function (_e) {
switch (_e.label) {
case 0:
if (S.busy)
return [2];
e = S.report.orphanItems[i];
if (!e)
return [2];
ask = window.GMTAsk;
if (!ask) return [3, 2];
return [4, ask.prompt('ابحث عن القطعة في الجرد لربط «' + (e.item.name || '') + '» (فاتورة ' + (e.inv.inv_number || '') + '):', { title: '🔗 ربط بند المشتريات', value: String(e.item.name || '').split(/[\s—-]+/).filter(function (w) { return w.length > 1; }).slice(-2).join(' '), okText: 'ابحث' })];
case 1:
_b = _e.sent();
return [3, 3];
case 2:
_b = null;
_e.label = 3;
case 3:
q = _b;
if (q == null || !String(q).trim())
return [2];
words = String(q).toLowerCase().split(/\s+/).filter(Boolean);
hits = S.products.filter(function (p) { var t = (String(p.name || '') + ' ' + String(p.barcode || '')).toLowerCase(); return words.every(function (w) { return t.indexOf(w) >= 0; }); }).slice(0, 8);
if (!hits.length) {
alert('لا قطعة بالجرد تطابق «' + q + '» — جرّب كلمة أخرى أو «↩︎ أنشئها».');
return [2];
}
if (!ask) return [3, 5];
return [4, ask.choose('اختر القطعة التي يُربط بها البند:', { title: '🔗 ربط بند المشتريات', cancelText: 'إلغاء', choices: hits.map(function (p) { return ({ k: String(p.id), t: (p.name || '') + (p.barcode ? ' · ' + p.barcode : '') }); }) })];
case 4:
_c = _e.sent();
return [3, 6];
case 5:
_c = String(hits[0].id);
_e.label = 6;
case 6:
k = _c;
prod = hits.find(function (p) { return String(p.id) === String(k); });
if (!prod)
return [2];
S.busy = true;
_e.label = 7;
case 7:
_e.trys.push([7, 10, 11, 12]);
return [4, linkLine(e, prod)];
case 8:
_e.sent();
return [4, audit()];
case 9:
_e.sent();
render();
return [3, 12];
case 10:
err_2 = _e.sent();
alert('تعذّر الربط: ' + err_2.message);
return [3, 12];
case 11:
S.busy = false;
return [7];
case 12: return [2];
}
});
});
},
fixItem: function (i) {
return __awaiter(this, void 0, void 0, function () {
var e, err_3;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (S.busy)
return [2];
S.busy = true;
e = S.report.orphanItems[i];
_b.label = 1;
case 1:
_b.trys.push([1, 4, 5, 6]);
return [4, recreateProduct(e)];
case 2:
_b.sent();
alert('✅ أُعيدت القطعة «' + (e.item.name || '') + '» للجرد (بكميات صفر) — أعد الترحيل الآن ليُضاف مخزونها.');
return [4, audit()];
case 3:
_b.sent();
render();
return [3, 6];
case 4:
err_3 = _b.sent();
alert('تعذّرت الإعادة: ' + err_3.message);
return [3, 6];
case 5:
S.busy = false;
return [7];
case 6: return [2];
}
});
});
},
fixAllItems: function () {
return __awaiter(this, void 0, void 0, function () {
var list, ok, list_1, list_1_1, e, _7, e_24_1;
var e_24, _b;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
list = S.report.orphanItems;
return [4, (window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); })("\u0625\u0639\u0627\u062F\u0629 \u0625\u0646\u0634\u0627\u0621 ".concat(list.length, " \u0642\u0637\u0639\u0629 \u0628\u0627\u0644\u062C\u0631\u062F \u0645\u0646 \u0628\u064A\u0627\u0646\u0627\u062A \u0641\u0648\u0627\u062A\u064A\u0631\u0647\u0627\u061F\n(\u0627\u0644\u0643\u0645\u064A\u0627\u062A \u0635\u0641\u0631 \u2014 \u062A\u064F\u0636\u0627\u0641 \u0639\u0646\u062F \u0627\u0644\u062A\u0631\u062D\u064A\u0644)"))];
case 1:
if (!(_c.sent()))
return [2];
if (S.busy)
return [2];
S.busy = true;
ok = 0;
_c.label = 2;
case 2:
_c.trys.push([2, 9, 10, 11]);
list_1 = __values(list), list_1_1 = list_1.next();
_c.label = 3;
case 3:
if (!!list_1_1.done) return [3, 8];
e = list_1_1.value;
_c.label = 4;
case 4:
_c.trys.push([4, 6, , 7]);
return [4, recreateProduct(e)];
case 5:
_c.sent();
ok++;
return [3, 7];
case 6:
_7 = _c.sent();
return [3, 7];
case 7:
list_1_1 = list_1.next();
return [3, 3];
case 8: return [3, 11];
case 9:
e_24_1 = _c.sent();
e_24 = { error: e_24_1 };
return [3, 11];
case 10:
try {
if (list_1_1 && !list_1_1.done && (_b = list_1.return)) _b.call(list_1);
}
finally { if (e_24) throw e_24.error; }
return [7];
case 11:
S.busy = false;
alert("\u2705 \u0623\u064F\u0639\u064A\u062F ".concat(ok, " \u0645\u0646 ").concat(list.length, " \u2014 \u0623\u0639\u062F \u062A\u0631\u062D\u064A\u0644 \u0627\u0644\u0634\u062D\u0646\u0627\u062A \u0644\u062A\u064F\u0636\u0627\u0641 \u0643\u0645\u064A\u0627\u062A\u0647\u0627."));
return [4, audit()];
case 12:
_c.sent();
render();
return [2];
}
});
});
},
fixOrphanProducts: function () {
return __awaiter(this, void 0, void 0, function () {
var list, err_4;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
list = S.report.orphanProducts;
return [4, (window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); })("\u0625\u0646\u0634\u0627\u0621 \u00AB\u0641\u0627\u062A\u0648\u0631\u0629 \u062A\u0633\u0648\u064A\u0629\u00BB \u062A\u062C\u0645\u0639 ".concat(list.length, " \u0642\u0637\u0639\u0629 \u0644\u064A\u0635\u0628\u062D \u0644\u0643\u0644 \u0642\u0637\u0639\u0629 \u0641\u0627\u062A\u0648\u0631\u0629\u061F"))];
case 1:
if (!(_b.sent()))
return [2];
if (S.busy)
return [2];
S.busy = true;
_b.label = 2;
case 2:
_b.trys.push([2, 5, 6, 7]);
return [4, invoiceOrphanProducts(list)];
case 3:
_b.sent();
alert('✅ أُنشئت فاتورة التسوية — راجعها من قائمة الفواتير وعدّل بياناتها.');
return [4, audit()];
case 4:
_b.sent();
render();
return [3, 7];
case 5:
err_4 = _b.sent();
alert('تعذّر الإنشاء: ' + err_4.message);
return [3, 7];
case 6:
S.busy = false;
return [7];
case 7: return [2];
}
});
});
},
guardDelete: function (productId) {
return __awaiter(this, void 0, void 0, function () {
var p, bc_1, pid, byIdHit, h, _8, hit, raw, vars, orq, cand, e_25, invs, where, _9;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
_b.trys.push([0, 13, , 14]);
p = (window.allProducts || []).find(function (x) { return String(x.id) === String(productId); });
bc_1 = norm(p && p.barcode), pid = String(productId || '');
if (!pid) return [3, 6];
_b.label = 1;
case 1:
_b.trys.push([1, 5, , 6]);
return [4, rest('GET', "import_log?items_snapshot=cs.".concat(encodeURIComponent(JSON.stringify([{ id: pid }])), "&select=inv_number,status&limit=1"))];
case 2:
byIdHit = _b.sent();
if (!(Array.isArray(byIdHit) && byIdHit[0])) return [3, 4];
h = byIdHit[0];
return [4, (window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); })("\u26A0\uFE0F \u062A\u062D\u0630\u064A\u0631: \u0647\u0630\u0647 \u0627\u0644\u0642\u0637\u0639\u0629 \u0645\u0631\u062A\u0628\u0637\u0629 \u0628\u0641\u0627\u062A\u0648\u0631\u0629 \u0645\u0634\u062A\u0631\u064A\u0627\u062A!\n\n\u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629: ".concat(h.inv_number || '—', "\n\u0627\u0644\u062D\u0627\u0644\u0629: ").concat(h.status === 'transit' ? '🚢 في الطريق' : '📦 واصلة', "\n\n\u062D\u0630\u0641\u0647\u0627 \u064A\u062C\u0639\u0644 \u0628\u0646\u062F \u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629 \u00AB\u064A\u062A\u064A\u0645\u0627\u064B\u00BB. \u0627\u0644\u0623\u0641\u0636\u0644: \u0635\u0641\u0651\u0631 \u0643\u0645\u064A\u0627\u062A\u0647\u0627 \u0628\u062F\u0644 \u062D\u0630\u0641\u0647\u0627.\n\n\u0647\u0644 \u062A\u0631\u064A\u062F \u0627\u0644\u062D\u0630\u0641 \u0631\u063A\u0645 \u0630\u0644\u0643\u061F"))];
case 3: return [2, _b.sent()];
case 4: return [3, 6];
case 5:
_8 = _b.sent();
return [3, 6];
case 6:
if (!bc_1)
return [2, true];
hit = null;
_b.label = 7;
case 7:
_b.trys.push([7, 9, , 11]);
raw = String(p && p.barcode || '').trim(), vars = __spreadArray([], __read(new Set([raw, raw.toUpperCase(), raw.toLowerCase()])), false).filter(Boolean);
orq = vars.map(function (v) { return 'items_snapshot.cs.' + JSON.stringify([{ barcode: v }]); }).join(',');
return [4, rest('GET', "import_log?or=(".concat(encodeURIComponent(orq), ")&select=inv_number,status,items_snapshot&limit=20"))];
case 8:
cand = _b.sent();
hit = (cand || []).find(function (inv) { return invItems(inv).some(function (it) { return norm(it.barcode) === bc_1; }); }) || null;
return [3, 11];
case 9:
e_25 = _b.sent();
console.warn('[GMT] تعذّر الترشيح على الخادم — احتياطي كامل:', e_25 && e_25.message);
return [4, rest('GET', 'import_log?select=inv_number,status,items_snapshot&limit=1000')];
case 10:
invs = _b.sent();
hit = (invs || []).find(function (inv) { return invItems(inv).some(function (it) { return norm(it.barcode) === bc_1; }); }) || null;
return [3, 11];
case 11:
if (!hit)
return [2, true];
where = hit.status === 'transit' ? '🚢 شحنة «في الطريق» لم تُرحَّل بعد!' : '📦 فاتورة واصلة';
return [4, (window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); })("\u26A0\uFE0F \u062A\u062D\u0630\u064A\u0631: \u0647\u0630\u0647 \u0627\u0644\u0642\u0637\u0639\u0629 \u0645\u0631\u062A\u0628\u0637\u0629 \u0628\u0641\u0627\u062A\u0648\u0631\u0629!\n\n" +
"\u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629: ".concat(hit.inv_number || '—', "\n\u0627\u0644\u062D\u0627\u0644\u0629: ").concat(where, "\n\n") +
"\u062D\u0630\u0641\u0647\u0627 \u0645\u0646 \u0627\u0644\u062C\u0631\u062F \u0633\u064A\u062C\u0639\u0644 \u0628\u0646\u062F \u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629 \u00AB\u064A\u062A\u064A\u0645\u0627\u064B\u00BB\u060C \u0648\u062A\u0631\u062D\u064A\u0644 \u0627\u0644\u0634\u062D\u0646\u0629 \u0644\u0646 \u064A\u062C\u062F \u0627\u0644\u0642\u0637\u0639\u0629 (\u0647\u0630\u0627 \u0645\u0627 \u062D\u062F\u062B \u0633\u0627\u0628\u0642\u0627\u064B).\n\n" +
"\u0627\u0644\u0623\u0641\u0636\u0644: \u0635\u0641\u0651\u0631 \u0643\u0645\u064A\u0627\u062A\u0647\u0627 \u0628\u062F\u0644 \u062D\u0630\u0641\u0647\u0627\u060C \u0623\u0648 \u0627\u062D\u0630\u0641 \u0628\u0646\u062F\u0647\u0627 \u0645\u0646 \u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629 \u0623\u0648\u0644\u0627\u064B.\n\n" +
"\u0647\u0644 \u062A\u0631\u064A\u062F \u0627\u0644\u062D\u0630\u0641 \u0631\u063A\u0645 \u0630\u0644\u0643\u061F")];
case 12: return [2, _b.sent()];
case 13:
_9 = _b.sent();
return [2, true];
case 14: return [2];
}
});
});
},
guardDuplicateInvoice: function (invNumber) {
return __awaiter(this, void 0, void 0, function () {
var no, rows, r0, _10;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
no = String(invNumber || '').trim();
if (!no)
return [2, true];
_b.label = 1;
case 1:
_b.trys.push([1, 4, , 5]);
return [4, rest('GET', "import_log?inv_number=eq.".concat(encodeURIComponent(no), "&select=id,supplier,created_at,status"))];
case 2:
rows = _b.sent();
if (!rows || !rows.length)
return [2, true];
r0 = rows[0];
return [4, (window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); })("\uD83D\uDD01 \u062A\u0646\u0628\u064A\u0647 \u062A\u0643\u0631\u0627\u0631: \u062A\u0648\u062C\u062F \u0641\u0627\u062A\u0648\u0631\u0629 \u0628\u0646\u0641\u0633 \u0627\u0644\u0631\u0642\u0645 \u00AB".concat(no, "\u00BB!\n\n") +
"\u0627\u0644\u0645\u0648\u0631\u0651\u062F: ".concat(r0.supplier || '—', "\n\u0623\u064F\u062F\u062E\u0644\u062A: ").concat(new Date(r0.created_at).toLocaleDateString('ar-SY'), "\n") +
"\u0627\u0644\u062D\u0627\u0644\u0629: ".concat(r0.status === 'transit' ? 'في الطريق' : 'واصلة', "\n\n") +
"\u0625\u062F\u062E\u0627\u0644\u0647\u0627 \u0645\u0631\u062A\u064A\u0646 \u064A\u064F\u0636\u0627\u0639\u0641 \u0627\u0644\u0645\u062E\u0632\u0648\u0646 \u0648\u064A\u0633\u0628\u0628 \u0641\u0648\u0636\u0649 (\u062D\u062F\u062B \u0633\u0627\u0628\u0642\u0627\u064B).\n\n\u0647\u0644 \u062A\u0631\u064A\u062F \u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629 \u0631\u063A\u0645 \u0630\u0644\u0643\u061F")];
case 3: return [2, _b.sent()];
case 4:
_10 = _b.sent();
return [2, true];
case 5: return [2];
}
});
});
},
guardTransfer: function (inv) {
return __awaiter(this, void 0, void 0, function () {
var items, bcs, raw, uniq, have_1, CH, i, part, list, rows, _11, missing, done, missing_1, missing_1_1, m, _12, e_26_1, _13;
var e_26, _b;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
_c.trys.push([0, 17, , 18]);
items = invItems(inv);
bcs = items.map(function (i) { return norm(i.barcode); }).filter(Boolean);
if (!bcs.length)
return [2, true];
raw = __spreadArray([], __read(new Set(items.map(function (i) { var _b; return String((_b = i.barcode) !== null && _b !== void 0 ? _b : '').trim(); }).filter(Boolean).concat(bcs))), false);
uniq = raw;
have_1 = new Set();
CH = 100;
i = 0;
_c.label = 1;
case 1:
if (!(i < uniq.length)) return [3, 6];
part = uniq.slice(i, i + CH);
list = part.map(function (b) { return '"' + String(b).replace(/"/g, '') + '"'; }).join(',');
_c.label = 2;
case 2:
_c.trys.push([2, 4, , 5]);
return [4, rest('GET', 'products?select=barcode&barcode=in.(' + encodeURIComponent(list) + ')')];
case 3:
rows = _c.sent();
(rows || []).forEach(function (p) { return have_1.add(norm(p.barcode)); });
return [3, 5];
case 4:
_11 = _c.sent();
part.forEach(function (b) { return have_1.add(norm(b)); });
return [3, 5];
case 5:
i += CH;
return [3, 1];
case 6:
missing = items.filter(function (i) { return norm(i.barcode) && !have_1.has(norm(i.barcode)); });
if (!missing.length)
return [2, true];
done = 0;
_c.label = 7;
case 7:
_c.trys.push([7, 14, 15, 16]);
missing_1 = __values(missing), missing_1_1 = missing_1.next();
_c.label = 8;
case 8:
if (!!missing_1_1.done) return [3, 13];
m = missing_1_1.value;
_c.label = 9;
case 9:
_c.trys.push([9, 11, , 12]);
return [4, recreateProduct({ inv: inv, item: m })];
case 10:
_c.sent();
done++;
return [3, 12];
case 11:
_12 = _c.sent();
return [3, 12];
case 12:
missing_1_1 = missing_1.next();
return [3, 8];
case 13: return [3, 16];
case 14:
e_26_1 = _c.sent();
e_26 = { error: e_26_1 };
return [3, 16];
case 15:
try {
if (missing_1_1 && !missing_1_1.done && (_b = missing_1.return)) _b.call(missing_1);
}
finally { if (e_26) throw e_26.error; }
return [7];
case 16:
try {
alert('♻️ أُعيدت ' + done + ' قطعة محذوفة إلى الجرد تلقائياً قبل الترحيل:\n' +
missing.slice(0, 5).map(function (m) { return '• ' + (m.name || m.barcode); }).join('\n') +
(missing.length > 5 ? '\n…و' + (missing.length - 5) + ' أخرى' : '') +
'\n\nيكمل الترحيل الآن — لن تضيع أي كمية.');
}
catch (_) { }
return [2, true];
case 17:
_13 = _c.sent();
return [2, true];
case 18: return [2];
}
});
});
},
checkDeletePersistence: function (invNumber) {
return __awaiter(this, void 0, void 0, function () {
var shown, inv, rows, saved, e_27;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
_b.trys.push([0, 2, , 3]);
if (typeof d_items_ref === 'undefined')
return [2, { ok: true, note: 'لا سياق فاتورة' }];
shown = (d_items_ref || []).length;
inv = invNumber || (typeof ships !== 'undefined' && ships[0] && ships[0].inv_number);
if (!inv)
return [2, { ok: true, note: 'لا رقم فاتورة' }];
return [4, rest('GET', 'import_log?inv_number=eq.' + encodeURIComponent(inv) + '&select=items_snapshot&limit=1')];
case 1:
rows = _b.sent();
saved = (rows && rows[0] && Array.isArray(rows[0].items_snapshot)) ? rows[0].items_snapshot.length : null;
if (saved === null)
return [2, { ok: true, note: 'الفاتورة غير محفوظة سحابياً بعد' }];
if (saved !== shown) {
return [2, { ok: false, shown: shown, saved: saved, note: 'المعروض ' + shown + ' والمخزون في القاعدة ' + saved + ' — اضغط «حفظ سحابياً» لتثبيت التعديل.' }];
}
return [2, { ok: true, shown: shown, saved: saved, note: 'متطابق — الحذف/التعديل محفوظ.' }];
case 2:
e_27 = _b.sent();
return [2, { ok: true, note: 'تعذّر الفحص: ' + e_27.message }];
case 3: return [2];
}
});
});
},
};
API.KNOWN_PATTERNS = [
{ id: 'P1', name: 'العمود/الجدول الناقص في القاعدة',
sign: 'طلب يفشل بـ400 ويُبتلع في catch ⇒ لا شيء يُحفَظ بلا رسالة',
hit: 'مضاعفة المخزون (import_log) · رصيد العبور «—» (أعمدة الفروع) · سجل الكفالة',
fix: 'شغّل SQL الإكمال + «طبيب المخطط» في الصفحة الرئيسية' },
{ id: 'P2', name: 'افتراض موقعي متحجّر',
sign: 'قراءة بالموقع لا بالاسم (r[0]=الاسم) أو صف رؤوس ثابت أو إزاحة صورة ثابتة',
hit: 'أسماء تظهر أرقاماً عند الاستيراد · صور تُزاح لمنتج آخر أو تختفي',
fix: 'اكتشف صف الرؤوس وطابِق الأعمدة بأسمائها، واربط الصور برقم صف Excel الحقيقي' },
{ id: 'P3', name: 'الدهس بعد التنقيح (Object.assign)',
sign: 'يُبنى كائن محدّث ثم يُدمج فوقه المصدر القديم فيدهس التعديل',
hit: 'الحذف يقول «تم» ولا يُحذف فعلياً',
fix: 'ادمج الأصل أولاً ثم ضع القيم المحدّثة فوقه' },
{ id: 'P4', name: 'الإكمال رغم فشل خطوة فرعية',
sign: 'فشل رفع ملف ⇒ تحذير فقط ثم يكمل الحفظ بقيمة فارغة',
hit: 'اختفاء صور المنتجات عند فشل الرفع',
fix: 'أعِد القيمة السابقة أو احذف الحقل من الطلب — لا تحفظ فارغاً' },
{ id: 'P5', name: 'الكود المكرّر عبر الصفحات',
sign: 'نفس الدالة في أكثر من ملف (importExcel · buildInv)',
hit: 'يُصلَح الخطأ في صفحة ويبقى في أخرى ⇒ يبدو أنه «رجع»',
fix: 'عند أي إصلاح، ابحث عن نفس الدالة في كل الصفحات وطبّقه عليها جميعاً' },
];
API.patternReport = function () {
try {
var rows = API.KNOWN_PATTERNS.map(function (p) { return "\u3010".concat(p.id, "\u3011 ").concat(p.name, "\n   \u0627\u0644\u0639\u0644\u0627\u0645\u0629: ").concat(p.sign, "\n   \u0638\u0647\u0631 \u0641\u064A: ").concat(p.hit, "\n   \u0627\u0644\u0639\u0644\u0627\u062C: ").concat(p.fix); }).join('\n\n');
console.log('%c🎓 أنماط أخطاء GMT المعروفة', 'font-weight:bold;font-size:14px;color:#D5001C');
console.log(rows);
return API.KNOWN_PATTERNS;
}
catch (e) {
return [];
}
};
API._v = "2026-08-18: +checkDeletePersistence +KNOWN_PATTERNS(P1..P5)";
window.GMTIntegrity = API;
function mount() {
if (!window._devToolsAllowed())
return;
if (document.getElementById('intg-btn'))
return;
var b = document.createElement('button');
b.id = 'intg-btn';
b.textContent = '🔗 تدقيق الفواتير والجرد';
b.style.cssText = 'position:fixed;bottom:16px;left:16px;z-index:800;background:linear-gradient(135deg,#D5001C,#8a000d);color:#fff;border:none;border-radius:12px;padding:11px 15px;font-family:Cairo,Arial,sans-serif;font-size:12px;font-weight:900;cursor:pointer;box-shadow:0 8px 24px rgba(192,0,18,.32);';
b.onclick = open;
document.body.appendChild(b);
}
if (document.body)
mount();
else
document.addEventListener('DOMContentLoaded', mount);
})();
;
(function () {
'use strict';
var money = function (n) { return '$' + (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
var esc = function (s) { return String(s !== null && s !== void 0 ? s : '').replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]); }); };
var today = function () { return (window.GMTClock ? GMTClock.today() : new Date().toISOString().slice(0, 10)); };
var monthStart = function () { return today().slice(0, 8) + '01'; };
var dayOf = function (d) { var s = String(d || ''); if (s.length <= 10)
return s; var t = Date.parse(s); return isNaN(t) ? s.slice(0, 10) : new Date(t + 3 * 36e5).toISOString().slice(0, 10); };
var firstDue = function (branchKey) { return (window.allComm || []).filter(function (c) { return c.branch_key === branchKey && c.approved && !c.paid && !c.zeroed && !c.awaiting_collection; }).map(function (c) { return dayOf(c.approved_at || c.created_at); }).filter(Boolean).sort()[0] || ''; };
var autoRange = function () { if (S.manual)
return; var m = monthStart(), f = firstDue(S.branchKey); S.from = f && f < m ? f : m; S.to = today(); };
var S = { branchKey: null, cashier: '', from: monthStart(), to: today(), data: null, busy: false };
function compute(branchKey, cashier, from, to) {
var invs = (window.allInvoices || []).filter(function (i) { return i.branch_key === branchKey; });
var comms = (window.allComm || []).filter(function (c) { return c.branch_key === branchKey && !c.zeroed; });
var trans = (window.allTransfers || []).filter(function (t) { return t.branch_key === branchKey; });
var inRange = function (d) { var x = dayOf(d); return x >= from && x <= to; };
var byCashier = function (c) { return !cashier || (c.cashier_name || '') === cashier; };
var sales = invs.reduce(function (s, i) { return s + (Number(i.total) || 0); }, 0);
var moved = trans.reduce(function (s, t) { return s + (Number(t.amount) || 0); }, 0);
var _cx = window.GMTCash ? window.GMTCash.expected(invs, trans) : null;
var cashBox = _cx ? (_cx.balance != null ? _cx.balance : _cx.expected) : sales - moved;
var held = comms.filter(function (c) { return c.awaiting_collection && !c.paid && byCashier(c); });
var heldSum = held.reduce(function (s, c) { return s + (Number(c.amount) || 0); }, 0);
var approvedUnpaid = comms.filter(function (c) { return c.approved && !c.paid && !c.awaiting_collection && byCashier(c); });
var owed = approvedUnpaid.reduce(function (s, c) { return s + (Number(c.amount) || 0); }, 0);
var periodComms = approvedUnpaid.filter(function (c) { return inRange(c.approved_at || c.created_at); });
var periodOwed = periodComms.reduce(function (s, c) { return s + (Number(c.amount) || 0); }, 0);
var pending = comms.filter(function (c) { return !c.approved && byCashier(c); });
var pendingSum = pending.reduce(function (s, c) { return s + (Number(c.amount) || 0); }, 0);
var paidEver = comms.filter(function (c) { return c.paid && byCashier(c); }).reduce(function (s, c) { return s + (Number(c.amount) || 0); }, 0);
var earnedEver = comms.filter(function (c) { return c.approved && !c.zeroed && !c.awaiting_collection && byCashier(c); }).reduce(function (s, c) { return s + (Number(c.amount) || 0); }, 0);
var commFromBox = _cx && _cx.commBox != null ? Number(_cx.commBox) || 0 : 0;
var net = Math.round((cashBox - owed) * 100) / 100;
return { sales: sales, moved: moved, cashBox: cashBox, owed: owed, periodComms: periodComms, periodOwed: periodOwed, pending: pending.length, pendingSum: pendingSum, paidEver: paidEver, invCount: invs.length, held: held.length, heldSum: heldSum, earnedEver: earnedEver, commFromBox: commFromBox, net: net };
}
var r2 = function (x) { var n = Number(x); return isFinite(n) ? Math.round((n + (n >= 0 ? 1e-9 : -1e-9)) * 100) / 100 : 0; };
var say = function (m) { try {
if (window.GMTAsk && GMTAsk.alert)
return GMTAsk.alert(m);
}
catch (_) { } try {
alert(m);
}
catch (_) { } return Promise.resolve(); };
function planPay(rows, pay) {
var e_28, _b;
var t = function (r) { return new Date(r.approved_at || r.created_at || 0).getTime(); };
var sorted = rows.slice().sort(function (a, b) { return t(a) - t(b); });
var neg = sorted.filter(function (r) { return Number(r.amount) <= 0.0001; });
var pos = sorted.filter(function (r) { return Number(r.amount) > 0.0001; });
var budget = r2(pay + neg.reduce(function (s, r) { return s - Number(r.amount); }, 0));
var stamp = neg.map(function (r) { return r.id; });
var split = null;
try {
for (var pos_1 = __values(pos), pos_1_1 = pos_1.next(); !pos_1_1.done; pos_1_1 = pos_1.next()) {
var r = pos_1_1.value;
var a = r2(r.amount);
if (budget >= a - 0.004) {
stamp.push(r.id);
budget = r2(budget - a);
}
else if (budget > 0.004) {
split = { row: r, payPart: budget, rest: r2(a - budget) };
budget = 0;
break;
}
else
break;
}
}
catch (e_28_1) { e_28 = { error: e_28_1 }; }
finally {
try {
if (pos_1_1 && !pos_1_1.done && (_b = pos_1.return)) _b.call(pos_1);
}
finally { if (e_28) throw e_28.error; }
}
return { stamp: stamp, split: split };
}
function stampRows(ids, settlementId) {
return __awaiter(this, void 0, void 0, function () {
var res, rows;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (!ids.length)
return [2, []];
return [4, window.sb('PATCH', "/rest/v1/invoice_commissions?id=in.(".concat(ids.join(','), ")&paid=eq.false"), { paid: true, paid_at: new Date().toISOString(), settlement_id: settlementId }, { Prefer: 'return=representation' })];
case 1:
res = _b.sent();
rows = Array.isArray(res) ? res : (Array.isArray(res && res.data) ? res.data : []);
if (rows.length !== ids.length) {
throw new Error('ختم ' + rows.length + ' من ' + ids.length + ' عمولة فقط — دُفع بعضها من تسوية أخرى أو تعذّرت الكتابة. راجع سجل التسويات قبل أي دفع');
}
return [2, rows];
}
});
});
}
function cashPost(row) {
return __awaiter(this, void 0, void 0, function () {
var r;
var _this = this;
return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, window.GMTCashTx.post(function (body) { return __awaiter(_this, void 0, void 0, function () {
var e_29;
var _b;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
_c.trys.push([0, 2, , 3]);
_b = { ok: true };
return [4, window.sb('POST', '/rest/v1/branch_transfers', body, { Prefer: 'return=representation' })];
case 1: return [2, (_b.data = _c.sent(), _b)];
case 2:
e_29 = _c.sent();
return [2, { ok: false, text: String((e_29 && e_29.message) || e_29) }];
case 3: return [2];
}
});
}); }, row)];
case 1:
r = _b.sent();
if (!r || !r.ok)
throw new Error((r && (r.text || r.error)) || 'تعذّر تسجيل حركة الصندوق');
return [2, r.data];
}
});
});
}
function nextNo(row) {
return __awaiter(this, void 0, void 0, function () {
var ins, r, no;
return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, window.sb('POST', '/rest/v1/gmt_settlements', row, { Prefer: 'return=representation' })];
case 1:
ins = _b.sent();
r = Array.isArray(ins) ? ins[0] : ins;
if (!r || r.id == null)
throw new Error('تعذّر إنشاء سجل التسوية');
no = 'GMT-S-' + String(r.id).padStart(5, '0');
return [4, window.sb('PATCH', "/rest/v1/gmt_settlements?id=eq.".concat(r.id), { settlement_no: no }, { Prefer: 'return=minimal' })];
case 2:
_b.sent();
r.settlement_no = no;
return [2, r];
}
});
});
}
var newOp = function () { return 'box-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); };
function boxCommit(p) {
return __awaiter(this, void 0, void 0, function () {
var k, res, o, e_30, m;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
k = 0;
_b.label = 1;
case 1:
_b.trys.push([1, 3, , 6]);
return [4, window.sb('POST', '/rest/v1/rpc/gmt_box_commit', { p: p })];
case 2:
res = _b.sent();
o = Array.isArray(res) ? res[0] : res;
if (!o || !o.ok)
throw new Error('القاعدة ما أكّدت التسجيل — افتح سجلّ التسويات قبل ما تعيد');
return [2, o];
case 3:
e_30 = _b.sent();
m = String((e_30 && e_30.message) || e_30);
if (/PGRST202|Could not find the function|HTTP 404/i.test(m))
return [2, null];
if (/GMT: /.test(m))
throw new Error(m.split('GMT: ')[1] + ' (ما انكتب شي)');
if (!(k === 0 && /fetch|network|timeout|abort|HTTP 5\d\d/i.test(m))) return [3, 5];
return [4, new Promise(function (ok) { return setTimeout(ok, 1200); })];
case 4:
_b.sent();
return [3, 6];
case 5: throw e_30;
case 6:
k++;
return [3, 1];
case 7: return [2];
}
});
});
}
var boxSeen = function (rows) { var a = (rows || []).filter(function (t) { return t.status !== 'cancelled'; }); return { n: a.length, sum: r2(a.reduce(function (t, x) { return t + (Number(x.amount) || 0); }, 0)) }; };
var boxMerge = function (moves) { var ids = new Set((moves || []).map(function (m) { return String(m.id); })); window.allTransfers = (window.allTransfers || []).filter(function (t) { return !ids.has(String(t.id)); }).concat(moves || []); };
var markPaid = function (ids, sid, from) { var S1 = new Set(ids.map(String)); (window.allComm || []).forEach(function (c) { if (S1.has(String(c.id))) {
c.approved = true;
c.paid = true;
c.settlement_id = sid;
if (from)
c.paid_from = from;
} }); };
function payCommBox(branchKey) {
return __awaiter(this, void 0, void 0, function () {
var out, bk, _b, rows, trs, due, invs, iq, ords, ordInv, inv, G, L, neg, pos, batch, name, T, batch_1, batch_1_1, gs, pay, x, cash, cr, no, one, e_31_1;
var e_31, _c;
return __generator(this, function (_e) {
switch (_e.label) {
case 0:
out = { paid: 0, left: 0, why: '', nos: [] }, bk = encodeURIComponent(branchKey);
if (!branchKey || !window.GMTCash)
return [2, out];
return [4, Promise.all([
window.sb('GET', "/rest/v1/invoice_commissions?branch_key=eq.".concat(bk, "&or=(paid.is.false,paid.is.null)&approved=is.true&select=*")),
window.sb('GET', "/rest/v1/branch_transfers?branch_key=eq.".concat(bk, "&select=*"))
])];
case 1:
_b = __read.apply(void 0, [_e.sent(), 2]), rows = _b[0], trs = _b[1];
if (!Array.isArray(rows) || !Array.isArray(trs))
throw new Error('ما قدرنا نقرا العمولات والصندوق');
due = rows.filter(function (c) { return !c.paid && c.approved && !c.zeroed && !c.awaiting_collection && c.invoice_id; });
if (!due.length)
return [2, out];
return [4, window.sb('GET', "/rest/v1/invoices?branch_key=eq.".concat(bk, "&select=*"))];
case 2:
invs = _e.sent();
if (!Array.isArray(invs))
throw new Error('ما قدرنا نقرا الفواتير');
if (rows.length >= 1000 || trs.length >= 1000 || invs.length >= 1000) {
out.why = 'many';
return [2, out];
}
iq = __spreadArray([], __read(new Set(due.map(function (c) { return String(c.invoice_id); }))), false).join(',');
return [4, window.sb('GET', "/rest/v1/gmt_orders?or=(invoice_id.in.(".concat(iq, "),linked_invoice_id.in.(").concat(iq, "))&select=id,invoice_id,linked_invoice_id"))];
case 3:
ords = _e.sent();
if (!Array.isArray(ords))
throw new Error('ما قدرنا نتأكّد إذا الفاتورة مربوطة بأوردر');
ordInv = new Set(ords.reduce(function (a, o) { return a.concat(String(o.invoice_id || ''), String(o.linked_invoice_id || '')); }, []));
inv = new Map(invs.map(function (i) { return [String(i.id), i]; })), G = {};
due.forEach(function (c) { var g = G[c.invoice_id] = G[c.invoice_id] || { rows: [], net: 0, at: '', inv: inv.get(String(c.invoice_id)) }; g.rows.push(c); g.net = r2(g.net + (Number(c.amount) || 0)); var t = String(c.approved_at || c.created_at || ''); if (!g.at || t < g.at)
g.at = t; });
L = Object.values(G).filter(function (g) { return Math.abs(g.net) > 0.004; }).sort(function (a, b) { return a.at.localeCompare(b.at); });
neg = L.filter(function (g) { return g.net < 0; }), pos = L.filter(function (g) { return g.net > 0 && g.inv && !ordInv.has(String(g.inv.id)) && !/شحن/.test(g.inv.sale_type || '') && !(Number(g.inv.remaining_amount) > 0.005); });
out.left = r2(L.reduce(function (t, g) { return t + g.net; }, 0));
if (!pos.length) {
out.why = 'unpaid';
return [2, out];
}
batch = neg.length ? [pos.concat(neg)] : pos.map(function (g) { return [g]; });
name = ((window.branches || []).find(function (x) { return x.key_name === branchKey; }) || {}).display_name || branchKey;
T = trs.slice();
_e.label = 4;
case 4:
_e.trys.push([4, 9, 10, 11]);
batch_1 = __values(batch), batch_1_1 = batch_1.next();
_e.label = 5;
case 5:
if (!!batch_1_1.done) return [3, 8];
gs = batch_1_1.value;
pay = r2(gs.reduce(function (t, g) { return t + g.net; }, 0)), x = window.GMTCash.expected(invs, T), cash = r2(x.balance != null ? x.balance : x.expected);
if (pay <= 0.004) {
out.why = 'neg';
return [3, 8];
}
if (pay > cash + 0.004) {
out.why = 'box';
return [3, 8];
}
cr = gs.reduce(function (a, g) { return a.concat(g.rows); }, []), no = gs.filter(function (g) { return g.inv && g.net > 0; }).map(function (g) { return g.inv.inv_number || ''; }).join(' · ');
return [4, boxCommit({
op: 'comm-' + cr.map(function (c) { return String(c.id); }).sort()[0] + '-' + cr.length, branch_key: branchKey, branch_name: name, seen: boxSeen(T), allow_over: false,
settlement: { cashier_name: cr[0].cashier_name || null, kind: 'settlement', comm_total: pay, paid_amount: pay, withdraw_amount: 0, cash_before: cash, cash_after: r2(cash - pay), owed_after: Math.max(0, r2(out.left - pay)), invoice_count: gs.length,
note: 'العمولة نزلت من صندوق النقطة وقت الموافقة — فاتورة ' + no + (neg.length ? ' (بعد خصم عمولة مرتجع)' : ''), created_by: 'admin' },
stamp: cr.map(function (c) { return ({ id: c.id, amount: r2(c.amount) }); }), paid_from: 'branch_box',
moves: [{ type: 'comm_box', kind: 'commission', amount: pay, note: 'عمولتك — فاتورة ' + no }]
})];
case 6:
one = _e.sent();
if (!one) {
out.why = 'nofn';
return [3, 8];
}
if (!one.dup)
T = T.concat(one.moves || []);
cr.forEach(function (c) { if (!(window.allComm || []).some(function (m) { return String(m.id) === String(c.id); }))
(window.allComm = window.allComm || []).push(c); });
markPaid(cr.map(function (c) { return c.id; }), one.settlement_id, 'branch_box');
boxMerge(one.moves);
out.paid = r2(out.paid + pay);
out.left = r2(out.left - pay);
out.nos.push(one.settlement_no);
if (one.dup)
return [3, 8];
_e.label = 7;
case 7:
batch_1_1 = batch_1.next();
return [3, 5];
case 8: return [3, 11];
case 9:
e_31_1 = _e.sent();
e_31 = { error: e_31_1 };
return [3, 11];
case 10:
try {
if (batch_1_1 && !batch_1_1.done && (_c = batch_1.return)) _c.call(batch_1);
}
finally { if (e_31) throw e_31.error; }
return [7];
case 11: return [2, out];
}
});
});
}
function open(branchKey) {
var _b;
S.branchKey = branchKey || ((_b = (window.branches || [])[0]) === null || _b === void 0 ? void 0 : _b.key_name);
if (!S.branchKey)
return alert('لا توجد فروع');
S.manual = false;
autoRange();
render();
}
function render() {
var b = (window.branches || []).find(function (x) { return x.key_name === S.branchKey; }) || { display_name: S.branchKey };
var d = compute(S.branchKey, S.cashier, S.from, S.to);
S.data = d;
var cashiers = Array.from(new Set((window.allComm || []).filter(function (c) { return c.branch_key === S.branchKey && c.cashier_name; }).map(function (c) { return c.cashier_name; })));
var _oldTop = (function () { var t = 0; document.querySelectorAll('[id="settl-ov"]').forEach(function (x) { var b = x.querySelector('.gmt-modal-box'); t = (b && b.scrollTop) || 0; if (x._stClose)
x._stClose();
else
x.remove(); }); return t; })();
var _gmtM_SH_D04o_1 = GMTModal.open({ bare: true, dismissible: false, id: 'settl-ov' });
var ov = _gmtM_SH_D04o_1.el;
ov._stClose = ov._gmtClose = function () { return _gmtM_SH_D04o_1.close(); };
ov.id = 'settl-ov';
_gmtM_SH_D04o_1.body.innerHTML = "\n      <div style=\"background:#fff;border-radius:18px;max-width:760px;width:100%;margin:auto;font-family:'Cairo',sans-serif;direction:rtl;overflow:hidden;\">\n        <div style=\"background:linear-gradient(135deg,#1a1a1a,#2a1215);color:#fff;padding:14px 18px;border-bottom:3px solid #D5001C;display:flex;align-items:center;gap:10px;\">\n          <div style=\"flex:1;\">\n            <div style=\"font-size:16px;font-weight:900;\">\uD83E\uDDFE \u0627\u0644\u062D\u0633\u0627\u0628 \u0627\u0644\u062C\u0627\u0631\u064A \u2014 ".concat(esc(b.display_name), "</div>\n            <div style=\"font-size:11px;color:#cbd5e1;\">\u0643\u0644 \u0639\u0645\u0644\u064A\u0629 \u062A\u064F\u0633\u062C\u064E\u0651\u0644 \u0628\u0631\u0642\u0645 \u2014 \u0648\u0644\u0627 \u0639\u0645\u0648\u0644\u0629 \u062A\u064F\u062F\u0641\u0639 \u0645\u0631\u062A\u064A\u0646</div>\n          </div>\n          <button data-settl-x onclick=\"GMTModal.of(this).close()\" style=\"background:rgba(255,255,255,.15);color:#fff;border:none;border-radius:9px;padding:7px 12px;font-weight:800;font-family:inherit;cursor:pointer;\">\u0625\u063A\u0644\u0627\u0642</button>\n        </div>\n\n        <div style=\"padding:16px;\">\n          ").concat(sentHtml(S.branchKey), "\n          ").concat(movesHtml(S.branchKey), "\n          <!-- \u0627\u0644\u0641\u0631\u0639 \u0648\u0627\u0644\u0643\u0627\u0634\u064A\u0631 \u0648\u0627\u0644\u0641\u062A\u0631\u0629 -->\n          <div style=\"display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;\">\n            <select id=\"st-branch\" style=\"flex:1;min-width:120px;border:1.5px solid #e5e7eb;border-radius:10px;padding:9px;font-family:inherit;font-weight:800;font-size:12px;\">\n              ").concat((window.branches || []).map(function (x) { return "<option value=\"".concat(esc(x.key_name), "\" ").concat(x.key_name === S.branchKey ? 'selected' : '', ">").concat(esc(x.display_name || x.key_name), "</option>"); }).join(''), "\n            </select>\n            <select id=\"st-cashier\" style=\"flex:1;min-width:120px;border:1.5px solid #e5e7eb;border-radius:10px;padding:9px;font-family:inherit;font-weight:800;font-size:12px;\">\n              <option value=\"\">\u0643\u0644 \u0627\u0644\u0643\u0627\u0634\u064A\u0631\u064A\u0646</option>\n              ").concat(cashiers.map(function (c) { return "<option value=\"".concat(esc(c), "\" ").concat(c === S.cashier ? 'selected' : '', ">").concat(esc(c), "</option>"); }).join(''), "\n            </select>\n            <input type=\"date\" id=\"st-from\" value=\"").concat(S.from, "\" style=\"border:1.5px solid #e5e7eb;border-radius:10px;padding:8px;font-family:inherit;font-size:12px;\">\n            <input type=\"date\" id=\"st-to\" value=\"").concat(S.to, "\" style=\"border:1.5px solid #e5e7eb;border-radius:10px;padding:8px;font-family:inherit;font-size:12px;\">\n          </div>\n\n          <!-- \u0627\u0644\u0628\u0637\u0627\u0642\u0627\u062A \u0627\u0644\u0623\u0631\u0628\u0639 -->\n          <div style=\"display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:9px;margin-bottom:14px;\">\n            <div data-box-why role=\"button\" tabindex=\"0\" title=\"\u0645\u0646 \u0648\u064A\u0646 \u0625\u062C\u0627 \u0647\u0627\u0644\u0631\u0642\u0645\u061F\" onclick=\"GMTSettlements.cashView()\" onkeydown=\"if(event.key==='Enter')GMTSettlements.cashView()\" style=\"background:#f0f9ff;border:1.5px solid #bae6fd;border-radius:12px;padding:11px;text-align:center;cursor:pointer;\">\n              <div style=\"font-size:10px;font-weight:800;color:#0369a1;\">\uD83D\uDCB0 \u0628\u0635\u0646\u062F\u0648\u0642 \u0627\u0644\u0641\u0631\u0639 \u0627\u0644\u0622\u0646 \u00B7 \u0645\u0646 \u0648\u064A\u0646\u061F \u2039</div>\n              <div style=\"font-size:19px;font-weight:900;color:#0369a1;margin-top:2px;\">").concat(money(d.cashBox), "</div>\n              <div style=\"font-size:9px;color:#526077;\">\u0645\u0628\u064A\u0639\u0627\u062A ").concat(money(d.sales), " \u2212 \u0645\u062D\u0635\u0651\u0644 ").concat(money(d.moved), "</div>\n            </div>\n            <div style=\"background:#FFF0F2;border:1.5px solid #FFD6DA;border-radius:12px;padding:11px;text-align:center;\">\n              <div style=\"font-size:10px;font-weight:800;color:#D5001C;\">\uD83D\uDC9C \u0639\u0645\u0648\u0644\u0627\u062A \u0628\u0630\u0645\u062A\u0643 \u0644\u0647</div>\n              <div style=\"font-size:19px;font-weight:900;color:#D5001C;margin-top:2px;\">").concat(money(d.owed), "</div>\n              <div style=\"font-size:9px;color:#526077;\">\u0645\u0648\u0627\u0641\u064E\u0642\u0629 \u0648\u063A\u064A\u0631 \u0645\u062F\u0641\u0648\u0639\u0629 (\u0643\u0644 \u0627\u0644\u0641\u062A\u0631\u0627\u062A)</div>\n            </div>\n            <div style=\"background:#fffbeb;border:1.5px solid #fde68a;border-radius:12px;padding:11px;text-align:center;\">\n              <div style=\"font-size:10px;font-weight:800;color:#b45309;\">\u23F3 \u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0645\u0648\u0627\u0641\u0642\u062A\u0643</div>\n              <div style=\"font-size:19px;font-weight:900;color:#b45309;margin-top:2px;\">").concat(money(d.pendingSum), "</div>\n              <div style=\"font-size:9px;color:#526077;\">").concat(d.pending, " \u0639\u0645\u0648\u0644\u0629 \u2014 \u0648\u0627\u0641\u0642 \u0639\u0644\u064A\u0647\u0627 \u0645\u0646 \u062A\u0628\u0648\u064A\u0628 \u0627\u0644\u0641\u0648\u0627\u062A\u064A\u0631</div>\n            </div>\n            <div style=\"background:#fff1f2;border:1.5px solid #fecdd3;border-radius:12px;padding:11px;text-align:center;\">\n              <div style=\"font-size:10px;font-weight:800;color:#be123c;\">\uD83D\uDD12 \u0645\u0639\u0644\u0651\u0642\u0629 (\u0628\u064A\u0639 \u0622\u062C\u0644)</div>\n              <div style=\"font-size:19px;font-weight:900;color:#be123c;margin-top:2px;\">").concat(money(d.heldSum), "</div>\n              <div style=\"font-size:9px;color:#526077;\">").concat(d.held, " \u0639\u0645\u0648\u0644\u0629 \u2014 \u062A\u064F\u0633\u062A\u062D\u0642 \u0639\u0646\u062F \u062A\u062D\u0635\u064A\u0644 \u062B\u0645\u0646 \u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629</div>\n            </div>\n            <div style=\"background:#ecfdf5;border:1.5px solid #a7f3d0;border-radius:12px;padding:11px;text-align:center;\">\n              <div style=\"font-size:10px;font-weight:800;color:#047857;\">\u2705 \u0639\u0645\u0648\u0644\u0627\u062A \u0627\u0644\u0641\u062A\u0631\u0629 \u0627\u0644\u0645\u062D\u062F\u062F\u0629</div>\n              <div style=\"font-size:19px;font-weight:900;color:#047857;margin-top:2px;\">").concat(money(d.periodOwed), "</div>\n              <div style=\"font-size:9px;color:#526077;\">").concat(d.periodComms.length, " \u0641\u0627\u062A\u0648\u0631\u0629 \u2014 \u062C\u0627\u0647\u0632\u0629 \u0644\u0644\u062A\u0633\u0648\u064A\u0629</div>\n            </div>\n          </div>\n\n          <!-- (B1883 \u00B7 POS-F26) \u0643\u0634\u0641 \u0627\u0644\u062D\u0633\u0627\u0628 \u0627\u0644\u0635\u0627\u0641\u064A -->\n          <div data-acct-net style=\"background:#fff;border:2px solid ").concat(d.net > 0.005 ? '#f59e0b' : d.net < -0.005 ? '#7c3aed' : '#10b981', ";border-radius:14px;padding:12px 14px;margin-bottom:14px;font-size:12.5px;font-weight:800;line-height:2;\">\n            <div style=\"display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;\"><span style=\"font-size:14px;font-weight:900;\">\uD83E\uDDEE \u0627\u0644\u062D\u0633\u0627\u0628 \u0628\u064A\u0646\u0643 \u0648\u0628\u064A\u0646\u0647</span><button type=\"button\" data-acct-stmt onclick=\"GMTSettlements.statement()\" style=\"background:#1a1a1a;color:#fff;border:none;border-radius:9px;padding:6px 10px;font-family:inherit;font-weight:900;font-size:11.5px;cursor:pointer;\">\uD83D\uDCDC \u0643\u0634\u0641 \u062A\u0641\u0635\u064A\u0644\u064A</button></div>\n            <div style=\"display:flex;justify-content:space-between;\"><span>\u0639\u0645\u0648\u0644\u0627\u062A\u0647 \u0627\u0644\u0645\u0633\u062A\u062D\u0642\u0651\u0629 \u0643\u0644\u0651\u0647\u0627 (\u0645\u0633\u062D\u0648\u0628\u0629 \u0623\u0648 \u0644\u0623)</span><b>").concat(money(d.earnedEver), "</b></div>\n            <div style=\"display:flex;justify-content:space-between;-webkit-padding-start:12px;padding-inline-start:12px;color:#526077;font-size:11.5px;\"><span>منها قبضها من الصندوق</span><b>").concat(money(d.commFromBox), "</b></div>\n            <div style=\"display:flex;justify-content:space-between;-webkit-padding-start:12px;padding-inline-start:12px;color:#526077;font-size:11.5px;\"><span>منها دفعتله من جيبك/مختومة</span><b>").concat(money(Math.max(0, d.paidEver - d.commFromBox)), "</b></div>\n            <div style=\"display:flex;justify-content:space-between;color:#D5001C;\"><span>\u0628\u0627\u0642\u064A\u0644\u0647 \u0639\u0645\u0648\u0644\u0627\u062A \u0645\u0627 \u0642\u0628\u0636\u0647\u0627</span><b>").concat(money(d.owed), "</b></div>\n            <div style=\"display:flex;justify-content:space-between;color:#0369a1;\"><span>\u0628\u0627\u0644\u0635\u0646\u062F\u0648\u0642 \u0645\u0639\u0647 (\u0645\u0628\u064A\u0639\u0627\u062A \u2212 \u0633\u062D\u0648\u0628\u0627\u062A\u0643 \u2212 \u0639\u0645\u0648\u0644\u0627\u062A)</span><b>").concat(money(d.cashBox), "</b></div>\n            <div style=\"border-top:1px dashed #cbd5e1;margin:4px 0;\"></div>\n            <div style=\"display:flex;justify-content:space-between;font-size:14px;font-weight:900;color:").concat(d.net > 0.005 ? '#b45309' : d.net < -0.005 ? '#6d28d9' : '#047857', ";\"><span>").concat(d.net > 0.005 ? '⇐ باقي عليه إلك' : d.net < -0.005 ? '⇐ باقي عليك إله/للنقطة' : '⇐ خالصين', "</span><b>").concat(money(Math.abs(d.net)), "</b></div>\n          </div>\n\n          <!-- \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u062B\u0644\u0627\u062B -->\n          <div style=\"display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;\">\n            <button onclick=\"GMTSettlements.doSettle()\" style=\"flex:2;min-width:170px;background:linear-gradient(135deg,#D5001C,#8a000d);color:#fff;border:none;border-radius:11px;padding:12px;font-family:inherit;font-weight:900;font-size:13px;cursor:pointer;\">\n              \uD83E\uDDFE \u062A\u0633\u0648\u064A\u0629 \u0627\u0644\u0641\u062A\u0631\u0629 (").concat(money(d.periodOwed), ")\n            </button>\n            <button id=\"gmt-withdraw-btn\" onclick=\"GMTSettlements.doWithdraw()\" style=\"flex:1;min-width:130px;background:#1a1a1a;color:#fff;border:none;border-radius:11px;padding:12px;font-family:inherit;font-weight:900;font-size:13px;cursor:pointer;\">\n              \uD83D\uDCB5 \u0633\u062D\u0628 \u0645\u0646 \u0627\u0644\u0635\u0646\u062F\u0648\u0642\n            </button>\n          </div>\n          <div style=\"display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;\">\n            <button id=\"gmt-closeweek-btn\" onclick=\"GMTSettlements.closePeriod('week')\" style=\"flex:1;min-width:130px;background:#eef2ff;color:#3730a3;border:1.5px solid #c7d2fe;border-radius:11px;padding:10px;font-family:inherit;font-weight:900;font-size:12.5px;cursor:pointer;\">\uD83D\uDDD3\uFE0F \u062A\u0642\u0641\u064A\u0644 \u0623\u0633\u0628\u0648\u0639</button>\n            <button id=\"gmt-closemonth-btn\" onclick=\"GMTSettlements.closePeriod('month')\" style=\"flex:1;min-width:130px;background:#fff7ed;color:#9a3412;border:1.5px solid #fed7aa;border-radius:11px;padding:10px;font-family:inherit;font-weight:900;font-size:12.5px;cursor:pointer;\">\uD83D\uDD12 \u0627\u0642\u0641\u0644 \u0627\u0644\u0634\u0647\u0631</button>\n          </div>\n\n          <!-- \u0633\u062C\u0644 \u0627\u0644\u0639\u0645\u0648\u0644\u0627\u062A \u0627\u0644\u0645\u0634\u0645\u0648\u0644\u0629 -->\n          <div style=\"font-size:12px;font-weight:900;color:#374151;margin-bottom:6px;\">\uD83D\uDCCB \u0639\u0645\u0648\u0644\u0627\u062A \u0627\u0644\u0641\u062A\u0631\u0629 (\u0643\u0644 \u0641\u0627\u062A\u0648\u0631\u0629 \u0639\u0644\u0649 \u062D\u062F\u0629 \u2014 \u064A\u0645\u0643\u0646\u0643 \u062F\u0641\u0639 \u0623\u064A \u0648\u0627\u062D\u062F\u0629 \u0645\u0641\u0631\u062F\u0629)</div>\n          <div style=\"border:1px solid #e5e7eb;border-radius:12px;max-height:190px;overflow:auto;margin-bottom:14px;\">\n            ").concat(d.periodComms.length ? d.periodComms.map(function (c) {
var inv = (window.allInvoices || []).find(function (i) { return String(i.id) === String(c.invoice_id); });
return "<div style=\"display:flex;align-items:center;gap:8px;padding:9px 11px;border-bottom:1px solid #f3f4f6;font-size:11.5px;\">\n                <div style=\"flex:1;font-weight:800;\">".concat(esc(inv ? ('#' + (inv.inv_number || inv.id)) : ('عمولة #' + c.id)), " ").concat(c.cashier_name ? "<span style=\"color:#5b6472;font-weight:700;\">\u00B7 ".concat(esc(c.cashier_name), "</span>") : '', "</div>\n                <div style=\"font-weight:900;color:#D5001C;\">").concat(money(c.amount), "</div>\n                <button onclick=\"GMTSettlements.paySingle('").concat(c.id, "')\" style=\"background:#f5f3ff;color:#D5001C;border:1px solid #ddd6fe;border-radius:8px;padding:5px 9px;font-family:inherit;font-size:10px;font-weight:800;cursor:pointer;\">\u062F\u0641\u0639 \u0645\u0641\u0631\u062F</button>\n              </div>");
}).join('') : '<div style="padding:16px;text-align:center;color:#5b6472;font-size:12px;font-weight:700;">لا عمولات موافقة بهذه الفترة</div>', "\n          </div>\n\n          <!-- \u0633\u062C\u0644 \u0627\u0644\u062A\u0633\u0648\u064A\u0627\u062A \u0627\u0644\u0633\u0627\u0628\u0642\u0629 -->\n          <div style=\"font-size:12px;font-weight:900;color:#374151;margin-bottom:6px;\">\uD83D\uDCDC \u0633\u062C\u0644 \u0627\u0644\u062A\u0633\u0648\u064A\u0627\u062A \u0648\u0627\u0644\u0633\u062D\u0648\u0628\u0627\u062A</div>\n          <div id=\"st-history\" style=\"border:1px solid #e5e7eb;border-radius:12px;max-height:170px;overflow:auto;\">\n            <div style=\"padding:14px;text-align:center;color:#5b6472;font-size:12px;\">\u062C\u0627\u0631\u064D \u0627\u0644\u062A\u062D\u0645\u064A\u0644\u2026</div>\n          </div>\n        </div>\n      </div>");
try {
wireSent(ov);
}
catch (e) {
console.warn('[التسويات] أزرار التحويلات', e);
}
if (_oldTop) {
var bx = ov.querySelector('.gmt-modal-box');
if (bx)
bx.scrollTop = _oldTop;
}
try {
ov.querySelectorAll('[data-rev]').forEach(function (b) { b.onclick = function () { return reverseMove(b.dataset.rev); }; });
}
catch (_) { }
document.getElementById('st-branch').onchange = function (e) { S.branchKey = e.target.value; S.cashier = ''; autoRange(); render(); };
document.getElementById('st-cashier').onchange = function (e) { S.cashier = e.target.value; render(); };
document.getElementById('st-from').onchange = function (e) { S.from = e.target.value; S.manual = true; render(); };
document.getElementById('st-to').onchange = function (e) { S.to = e.target.value; S.manual = true; render(); };
loadHistory();
}
function loadHistory() {
return __awaiter(this, void 0, void 0, function () {
var el, rows, _14, e_32;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
el = document.getElementById('st-history');
_b.label = 1;
case 1:
_b.trys.push([1, 7, , 8]);
return [4, window.sb('GET', "/rest/v1/gmt_settlements?branch_key=eq.".concat(encodeURIComponent(S.branchKey), "&order=created_at.desc&limit=40"))];
case 2:
rows = _b.sent();
_b.label = 3;
case 3:
_b.trys.push([3, 5, , 6]);
return [4, loadLocks(S.branchKey)];
case 4:
_b.sent();
return [3, 6];
case 5:
_14 = _b.sent();
return [3, 6];
case 6:
if (!el)
return [2];
el.innerHTML = (rows && rows.length) ? rows.map(function (r) {
var wd = r.kind === 'withdraw' || r.kind === 'withdraw_bulk';
var icon = wd ? '💵' : r.kind === 'single' ? '💜' : r.kind === 'week_close' ? '🗓️' : r.kind === 'month_close' ? '🔒' : '🧾';
var label = wd ? 'سحب من الصندوق' : r.kind === 'single' ? 'دفع عمولة مفردة' : r.kind === 'week_close' ? 'تقفيل أسبوع ' + esc(String(r.period_from || '').slice(5) + '←' + String(r.period_to || '').slice(5)) : r.kind === 'month_close' ? 'قفل شهر ' + esc(String(r.period_from || '').slice(0, 7)) : 'تسوية دورية';
var amt = wd ? r.withdraw_amount : r.paid_amount;
return "<div style=\"display:flex;align-items:center;gap:8px;padding:9px 11px;border-bottom:1px solid #f3f4f6;font-size:11px;\">\n          <div style=\"flex:1;\">\n            <div style=\"font-weight:900;\">".concat(icon, " ").concat(label, " <span style=\"color:#5b6472;\">").concat(esc(r.settlement_no || ''), "</span></div>\n            <div style=\"color:#5b6472;font-weight:700;margin-top:1px;\">").concat(new Date(r.created_at).toLocaleDateString('ar-SY'), " ").concat(r.cashier_name ? '· ' + esc(r.cashier_name) : '', " ").concat(r.invoice_count ? '· ' + r.invoice_count + ' فاتورة' : '', "</div>\n            ").concat(r.note ? "<div style=\"color:#5b6472;font-size:10px;margin-top:1px;\">".concat(esc(r.note), "</div>") : '', "\n            ").concat((function () { if (r.kind !== 'month_close' && r.kind !== 'week_close')
return ''; try {
return driftHtml(closeDrift(S.branchKey, r));
}
catch (_) {
return '';
} })(), "\n          </div>\n          <div style=\"text-align:left;\">\n            <div style=\"font-weight:900;color:#111;\">").concat(money(amt), "</div>\n            <div style=\"font-size:9px;color:#5b6472;\">\u0635\u0646\u062F\u0648\u0642 \u0628\u0639\u062F\u0647\u0627 ").concat(money(r.cash_after), " \u00B7 \u0628\u0630\u0645\u062A\u0643 ").concat(money(r.owed_after), "</div>\n          </div>\n        </div>");
}).join('') : '<div style="padding:14px;text-align:center;color:#5b6472;font-size:12px;">لا سجلات بعد</div>';
return [3, 8];
case 7:
e_32 = _b.sent();
if (el)
el.innerHTML = "<div style=\"padding:14px;color:#dc2626;font-size:11px;font-weight:700;\">\u062A\u0639\u0630\u0651\u0631 \u062A\u062D\u0645\u064A\u0644 \u0627\u0644\u0633\u062C\u0644: ".concat(esc(e_32.message), " \u2014 \u0647\u0644 \u0634\u063A\u0651\u0644\u062A GMT_SETTLEMENTS.txt\u061F</div>");
return [3, 8];
case 8: return [2];
}
});
});
}
function doSettle() {
return __awaiter(this, void 0, void 0, function () {
var d, b, maxPay, html, SRC;
var _this = this;
return __generator(this, function (_b) {
d = S.data;
if (!d.periodComms.length)
return [2, say('لا عمولات موافقة بهذه الفترة')];
b = (window.branches || []).find(function (x) { return x.key_name === S.branchKey; }) || {};
maxPay = d.periodOwed;
html = "\n      <div style=\"font-family:'Cairo',sans-serif;direction:rtl;\">\n        <div style=\"background:#f0fdf4;border:1.5px solid #86efac;border-radius:12px;padding:12px;margin-bottom:12px;font-size:12px;font-weight:800;color:#166534;line-height:1.9;\">\n          \uD83E\uDDFE \u062A\u0633\u0648\u064A\u0629 <b>".concat(esc(b.display_name || S.branchKey), "</b>").concat(S.cashier ? ' — ' + esc(S.cashier) : '', "<br>\n          \u0627\u0644\u0641\u062A\u0631\u0629: ").concat(S.from, " \u2190 ").concat(S.to, " \u00B7 ").concat(d.periodComms.length, " \u0641\u0627\u062A\u0648\u0631\u0629<br>\n          \u0625\u062C\u0645\u0627\u0644\u064A \u0639\u0645\u0648\u0644\u0627\u062A \u0627\u0644\u0641\u062A\u0631\u0629: <b>").concat(money(maxPay), "</b> \u00B7 \u0628\u0635\u0646\u062F\u0648\u0642\u0647 \u0627\u0644\u0622\u0646: <b>").concat(money(d.cashBox), "</b>\n        </div>\n        <label style=\"font-size:11px;font-weight:800;color:#374151;\">\u0627\u0644\u0645\u0628\u0644\u063A \u0627\u0644\u0645\u062F\u0641\u0648\u0639 \u0644\u0647 \u0641\u0639\u0644\u0627\u064B \u0627\u0644\u0622\u0646 $</label>\n        <input type=\"number\" id=\"st-pay\" value=\"").concat(maxPay.toFixed(2), "\" step=\"0.01\" min=\"0\" style=\"width:100%;border:2px solid #15803d;border-radius:10px;padding:11px;font-family:inherit;font-size:18px;font-weight:900;text-align:center;color:#15803d;margin:5px 0 4px;\">\n        <div style=\"font-size:10.5px;color:#5b6472;font-weight:700;line-height:1.8;margin-bottom:10px;\">\n          \u0627\u062F\u0641\u0639 \u0643\u0644 \u0627\u0644\u0645\u0628\u0644\u063A \u0623\u0648 \u062C\u0632\u0621\u0627\u064B \u0645\u0646\u0647 \u2014 \u0627\u0644\u0628\u0627\u0642\u064A \u064A\u0628\u0642\u0649 \u0645\u0633\u062C\u0651\u0644\u0627\u064B \u0628\u0630\u0645\u062A\u0643 \u0644\u0647 \u0648\u064A\u0638\u0647\u0631 \u0628\u0627\u0644\u062A\u0633\u0648\u064A\u0629 \u0627\u0644\u0642\u0627\u062F\u0645\u0629 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B.\n        </div>\n        <div style=\"font-size:12px;font-weight:900;margin-bottom:6px;\">\u0645\u0646 \u0648\u064A\u0646 \u0627\u0646\u0642\u0628\u0636\u062A\u061F <span style=\"color:#b45309;\">(\u0625\u062C\u0628\u0627\u0631\u064A \u2014 \u0645\u0627 \u0641\u064A \u0627\u062E\u062A\u064A\u0627\u0631 \u062A\u0644\u0642\u0627\u0626\u064A)</span></div>\n        <div style=\"display:flex;gap:8px;margin-bottom:10px;\">\n          <button type=\"button\" data-st-src=\"box\" class=\"st-src\" style=\"flex:1;border-radius:11px;padding:10px;font-family:inherit;font-weight:900;font-size:12px;cursor:pointer;background:#fff;border:1.5px solid #e5e7eb;\">\uD83D\uDCB5 \u0642\u0628\u0636\u0647\u0627 \u0645\u0646 \u0635\u0646\u062F\u0648\u0642 \u0627\u0644\u0646\u0642\u0637\u0629</button>\n          <button type=\"button\" data-st-src=\"pocket\" class=\"st-src\" style=\"flex:1;border-radius:11px;padding:10px;font-family:inherit;font-weight:900;font-size:12px;cursor:pointer;background:#fff;border:1.5px solid #e5e7eb;\">\uD83D\uDC64 \u062F\u0641\u0639\u062A\u0644\u0647 \u0645\u0646 \u062C\u064A\u0628\u064A</button>\n        </div>\n        <label style=\"font-size:11px;font-weight:800;color:#374151;\">\u0645\u0644\u0627\u062D\u0638\u0629 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)</label>\n        <input type=\"text\" id=\"st-note\" placeholder=\"\u0645\u062B\u0627\u0644: \u062A\u0633\u0648\u064A\u0629 \u0634\u0647\u0631 \u062A\u0645\u0648\u0632 \u2014 \u0633\u064F\u0644\u0651\u0645\u062A \u0646\u0642\u062F\u0627\u064B\" style=\"width:100%;border:1.5px solid #e5e7eb;border-radius:10px;padding:9px;font-family:inherit;font-size:12px;margin:4px 0 12px;\">\n        <div style=\"display:flex;gap:8px;\">\n          <button id=\"st-go\" style=\"flex:2;background:linear-gradient(135deg,#D5001C,#8a000d);color:#fff;border:none;border-radius:10px;padding:12px;font-family:inherit;font-weight:900;font-size:13px;cursor:pointer;\">\u2705 \u0627\u0639\u062A\u0645\u0627\u062F \u0627\u0644\u062A\u0633\u0648\u064A\u0629 \u0648\u062E\u062A\u0645 \u0627\u0644\u0641\u0648\u0627\u062A\u064A\u0631</button>\n          <button onclick=\"document.getElementById('st-dlg')._gmtClose()\" style=\"flex:1;background:#f3f4f6;color:#374151;border:none;border-radius:10px;padding:12px;font-family:inherit;font-weight:800;cursor:pointer;\">\u0625\u0644\u063A\u0627\u0621</button>\n        </div>\n      </div>");
dialog(html);
SRC = null;
document.querySelectorAll('.st-src').forEach(function (x) { x.onclick = function () { SRC = x.dataset.stSrc; document.querySelectorAll('.st-src').forEach(function (y) { var on = y === x; y.style.background = on ? '#1a1a1a' : '#fff'; y.style.color = on ? '#fff' : '#111'; y.style.border = on ? '2px solid #1a1a1a' : '1.5px solid #e5e7eb'; }); }; });
document.getElementById('st-go').onclick = function () { return __awaiter(_this, void 0, void 0, function () {
var btn, OP, raw, pay_1, note, allIds, fresh, fm, _b, _c, c, f, plan, stampedCount, doneSettle, nowTr, amt_1, one, _e, o, rec_1, e_33, m, t, r0, restRow, o, ins, cut, cutRows, stampIds_1, ap, e_34;
var e_35, _f;
var _this = this;
return __generator(this, function (_g) {
switch (_g.label) {
case 0:
if (!!SRC) return [3, 2];
return [4, say('اختار أوّل: العمولة قبضها الموظّف من صندوق النقطة ولّا دفعتله من جيبك؟')];
case 1:
_g.sent();
return [2];
case 2:
if (S.busy)
return [2];
S.busy = true;
btn = document.getElementById('st-go');
btn.disabled = true;
btn.textContent = 'جارٍ الاعتماد…';
OP = btn.dataset.op || (btn.dataset.op = newOp());
_g.label = 3;
case 3:
_g.trys.push([3, 25, 27, 28]);
raw = String(document.getElementById('st-pay').value).trim();
pay_1 = r2(Number(raw));
note = document.getElementById('st-note').value.trim();
if (!raw || !isFinite(pay_1) || pay_1 <= 0)
throw new Error('أدخل مبلغاً أكبر من صفر');
if (pay_1 > d.periodOwed + 0.005)
throw new Error('المبلغ أكبر من مستحقات الفترة (' + money(d.periodOwed) + ')');
allIds = d.periodComms.map(function (c) { return c.id; });
return [4, window.sb('GET', "/rest/v1/invoice_commissions?id=in.(".concat(allIds.join(','), ")&select=id,paid,amount"))];
case 4:
fresh = _g.sent();
fm = new Map((fresh || []).map(function (r) { return [String(r.id), r]; }));
try {
for (_b = __values(d.periodComms), _c = _b.next(); !_c.done; _c = _b.next()) {
c = _c.value;
f = fm.get(String(c.id));
if (!f || f.paid || Math.abs(Number(f.amount) - Number(c.amount)) > 0.004)
throw new Error('تغيّرت العمولات منذ فتح الشاشة (دُفع بعضها أو عُدّل) — أغلق الشاشة وافتحها من جديد');
}
}
catch (e_35_1) { e_35 = { error: e_35_1 }; }
finally {
try {
if (_c && !_c.done && (_f = _b.return)) _f.call(_b);
}
finally { if (e_35) throw e_35.error; }
}
plan = planPay(d.periodComms, pay_1);
stampedCount = plan.stamp.length + (plan.split ? 1 : 0);
doneSettle = function (no) { return __awaiter(_this, void 0, void 0, function () {
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
(function (old) { if (old) {
if (old._gmtClose)
old._gmtClose();
else
old.remove();
} })(document.getElementById('st-dlg'));
return [4, say('✅ اعتُمدت التسوية ' + no + '\nالمدفوع: ' + money(pay_1) + (d.owed - pay_1 > 0.01 ? '\nالباقي بذمتك له: ' + money(r2(d.owed - pay_1)) + ' (يظهر بالتسوية القادمة)' : '\nخالص بالكامل ✓'))];
case 1:
_b.sent();
render();
return [2];
}
});
}); };
return [4, window.sb('GET', "/rest/v1/branch_transfers?branch_key=eq.".concat(encodeURIComponent(S.branchKey), "&select=id,amount,status"))];
case 5:
nowTr = _g.sent();
amt_1 = new Map(d.periodComms.map(function (c) { return [String(c.id), r2(c.amount)]; }));
if (!Array.isArray(nowTr)) return [3, 7];
return [4, boxCommit({
op: OP, branch_key: S.branchKey, branch_name: ((window.branches || []).find(function (x) { return x.key_name === S.branchKey; }) || {}).display_name || S.branchKey,
seen: boxSeen(nowTr), allow_over: true,
settlement: { cashier_name: S.cashier || null, kind: 'settlement', period_from: S.from || null, period_to: S.to || null, comm_total: d.periodOwed, paid_amount: pay_1, withdraw_amount: 0,
cash_before: d.cashBox, cash_after: SRC === 'box' ? r2(d.cashBox - pay_1) : d.cashBox, owed_after: Math.max(0, r2(d.owed - pay_1)), invoice_count: stampedCount,
note: ((SRC === 'box' ? 'العمولة انقبضت من صندوق النقطة' : 'العمولة اندفعت من جيب الإدارة') + (note ? ' · ' + note : '')), created_by: 'admin' },
split: plan.split ? { id: plan.split.row.id, pay: plan.split.payPart, rest: plan.split.rest } : null,
stamp: plan.stamp.map(function (id) { return ({ id: id, amount: amt_1.get(String(id)) }); }).concat(plan.split ? [{ id: plan.split.row.id, amount: plan.split.payPart }] : []),
paid_from: SRC === 'box' ? 'branch_box' : '',
moves: SRC === 'box' ? [{ type: 'comm_box', kind: 'commission', amount: r2(pay_1), note: 'عمولة الموظّف انقبضت من الصندوق' + (note ? ' · ' + note : '') }] : [],
})];
case 6:
_e = _g.sent();
return [3, 8];
case 7:
_e = null;
_g.label = 8;
case 8:
one = _e;
if (!one) return [3, 10];
if (plan.split) {
o = plan.split.row;
o.amount = plan.split.payPart;
if (one.rest_id)
(window.allComm = window.allComm || []).push(Object.assign({}, o, { id: one.rest_id, amount: plan.split.rest, paid: false, approved: true, settlement_id: null, created_by: 'auto_split' }));
}
markPaid(plan.stamp.concat(plan.split ? [plan.split.row.id] : []), one.settlement_id, SRC === 'box' ? 'branch_box' : '');
boxMerge(one.moves);
return [4, doneSettle(one.settlement_no)];
case 9:
_g.sent();
return [2];
case 10: return [4, nextNo({
branch_key: S.branchKey, cashier_name: S.cashier || null, kind: 'settlement',
period_from: S.from, period_to: S.to,
comm_total: d.periodOwed, paid_amount: pay_1, withdraw_amount: 0,
cash_before: d.cashBox, cash_after: d.cashBox,
owed_after: Math.max(0, r2(d.owed - pay_1)), invoice_count: stampedCount,
note: ((SRC === 'box' ? 'العمولة انقبضت من صندوق النقطة' : 'العمولة اندفعت من جيب الإدارة') + (note ? ' · ' + note : '')), created_by: 'admin',
})];
case 11:
rec_1 = _g.sent();
if (!(SRC === 'box')) return [3, 17];
_g.label = 12;
case 12:
_g.trys.push([12, 14, , 15]);
return [4, window.sb('PATCH', "/rest/v1/gmt_settlements?id=eq.".concat(rec_1.id), { cash_after: r2(d.cashBox - pay_1) }, { Prefer: 'return=minimal' })];
case 13:
_g.sent();
return [3, 15];
case 14:
e_33 = _g.sent();
m = 'التسوية ' + rec_1.settlement_no + ' انحفظت، بس «الصندوق بعدها» ما تحدّث — السبب: ' + (window.GMTApiErr ? GMTApiErr.say(e_33) : (e_33 && e_33.message || e_33));
try {
if (window.GMTBug && GMTBug.log)
GMTBug.log('error', m, { type: 'money_write' });
}
catch (_) { }
if (typeof window.showToast === 'function')
window.showToast('⚠️ ' + m, 'err');
return [3, 15];
case 15: return [4, cashPost({ branch_key: S.branchKey, type: 'comm_box', kind: 'commission', status: 'received', amount: r2(pay_1),
note: 'عمولة الموظّف انقبضت من الصندوق — ' + rec_1.settlement_no + (note ? ' · ' + note : ''), transfer_date: today(), confirmed_by: 'admin', settlement_id: rec_1.id,
transfer_number: 'ST-' + rec_1.settlement_no + '-COMM' })];
case 16:
t = _g.sent();
r0 = Array.isArray(t) ? t[0] : t;
if (r0)
(window.allTransfers = window.allTransfers || []).push(r0);
_g.label = 17;
case 17:
restRow = null;
if (!plan.split) return [3, 20];
o = plan.split.row;
return [4, window.sb('POST', '/rest/v1/invoice_commissions', {
origin_key: 'split:' + o.id + ':' + rec_1.settlement_no,
invoice_id: o.invoice_id, branch_key: o.branch_key, cashier_name: o.cashier_name || null,
amount: plan.split.rest, paid: false, approved: false,
note: 'رصيد مرحَّل من التسوية ' + rec_1.settlement_no + ' (جزء من عمولة دُفع بعضها)', created_by: 'auto_split',
}, { Prefer: 'return=representation' })];
case 18:
ins = _g.sent();
restRow = Array.isArray(ins) ? ins[0] : ins;
if (!restRow || restRow.id == null)
throw new Error('تعذّر تسجيل الرصيد المرحَّل — لم يُختم شيء');
return [4, window.sb('PATCH', "/rest/v1/invoice_commissions?id=eq.".concat(o.id, "&paid=eq.false"), { amount: plan.split.payPart }, { Prefer: 'return=representation' })];
case 19:
cut = _g.sent();
cutRows = Array.isArray(cut) ? cut : (Array.isArray(cut && cut.data) ? cut.data : []);
if (cutRows.length !== 1)
throw new Error('تعذّر تقسيم العمولة (دُفعت من تسوية أخرى؟) — راجع سجل التسويات');
o.amount = plan.split.payPart;
_g.label = 20;
case 20:
stampIds_1 = plan.stamp.concat(plan.split ? [plan.split.row.id] : []);
return [4, stampRows(stampIds_1, rec_1.id)];
case 21:
_g.sent();
if (!restRow) return [3, 23];
return [4, window.sb('PATCH', "/rest/v1/invoice_commissions?id=eq.".concat(restRow.id), { approved: true, approved_at: plan.split.row.approved_at || new Date().toISOString() }, { Prefer: 'return=minimal' })];
case 22:
ap = _g.sent();
restRow.approved = true;
restRow.approved_at = plan.split.row.approved_at || new Date().toISOString();
(window.allComm = window.allComm || []).push(restRow);
_g.label = 23;
case 23:
(window.allComm || []).forEach(function (c) { if (stampIds_1.map(String).includes(String(c.id))) {
c.paid = true;
c.settlement_id = rec_1.id;
} });
return [4, doneSettle(rec_1.settlement_no)];
case 24:
_g.sent();
return [3, 28];
case 25:
e_34 = _g.sent();
return [4, say('تعذّرت التسوية: ' + e_34.message)];
case 26:
_g.sent();
return [3, 28];
case 27:
S.busy = false;
return [7];
case 28: return [2];
}
});
}); };
return [2];
});
});
}
function commParts(branchKey, cashier) {
var byC = function (c) { return !cashier || (c.cashier_name || '') === cashier; };
var comms = (window.allComm || []).filter(function (c) { return c.branch_key === branchKey && byC(c) && !c.paid && !c.zeroed; });
var apr = comms.filter(function (c) { return c.approved && !c.awaiting_collection; });
var pen = comms.filter(function (c) { return !c.approved && !c.awaiting_collection; });
var held = comms.filter(function (c) { return c.awaiting_collection; });
var sum = function (a) { return r2(a.reduce(function (s, c) { return s + (Number(c.amount) || 0); }, 0)); };
return {
approved: sum(apr.filter(function (c) { return Number(c.amount) > 0; })), negative: sum(apr.filter(function (c) { return Number(c.amount) < 0; })),
pending: sum(pen), held: sum(held), aprRows: apr, penRows: pen
};
}
function boxState(branchKey, transfers) {
var invs = (window.allInvoices || []).filter(function (i) { return i.branch_key === branchKey; });
var trs = (transfers || window.allTransfers || []).filter(function (t) { return t.branch_key === branchKey; });
var r = window.GMTCash ? window.GMTCash.expected(invs, trs) : { balance: 0, inTransit: 0 };
return { balance: r2(r.balance != null ? r.balance : r.expected), inTransit: r2(r.inTransit || 0) };
}
function sentRows(branchKey) {
return (window.allTransfers || []).filter(function (t) { return t.branch_key === branchKey && t.kind === 'pos_sent' && t.status === 'pending'; });
}
function sentHtml(branchKey) {
var L = sentRows(branchKey);
if (!L.length)
return '';
return "<div id=\"st-sent\" style=\"background:#f5f3ff;border:1.5px solid #c4b5fd;border-radius:14px;padding:10px 12px;margin-bottom:14px;\">\n      <div style=\"font-size:13px;font-weight:900;color:#5b21b6;margin-bottom:6px;\">\uD83D\uDCE4 \u0628\u0639\u062A\u0647\u0627 \u0627\u0644\u0645\u0648\u0638\u0651\u0641 \u2014 \u0646\u0627\u0637\u0631\u0629 \u062A\u0623\u0643\u064A\u062F\u0643 (".concat(L.length, ")</div>\n      ").concat(L.map(function (t) { return "<div style=\"display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:7px 0;border-top:1px dashed #ddd6fe;font-size:12px;\">\n        <b style=\"color:#5b21b6;min-width:70px;\" dir=\"ltr\">".concat(money(t.amount), "</b>\n        <span style=\"flex:1;min-width:120px;color:#475569;\">").concat(esc(t.method || '')).concat(t.sent_by ? ' · ' + esc(t.sent_by) : '', " \u00B7 ").concat(esc(String(t.created_at || '').slice(0, 10))).concat(t.notes ? '<br><small>' + esc(t.notes) + '</small>' : '', "</span>\n        ").concat(t.receipt_url ? "<button data-sent-doc=\"".concat(esc(t.id), "\" style=\"background:#fff;border:1px solid #c4b5fd;color:#5b21b6;border-radius:8px;padding:5px 9px;font-family:inherit;font-weight:800;cursor:pointer;\">\uD83E\uDDFE \u0627\u0644\u0625\u064A\u0635\u0627\u0644</button>") : '', "\n        <button data-sent-ok=\"").concat(esc(t.id), "\" style=\"background:#047857;color:#fff;border:none;border-radius:8px;padding:5px 10px;font-family:inherit;font-weight:800;cursor:pointer;\">\u2705 \u0627\u0633\u062A\u0644\u0645\u062A</button>\n        <button data-sent-no=\"").concat(esc(t.id), "\" style=\"background:#fff;border:1px solid #fecaca;color:#b91c1c;border-radius:8px;padding:5px 9px;font-family:inherit;font-weight:800;cursor:pointer;\">\u2717 \u0645\u0627 \u0648\u0635\u0644</button>\n      </div>"); }).join(''), "\n    </div>");
}
function wireSent(root) {
var _this = this;
var find = function (id) { return (window.allTransfers || []).find(function (t) { return String(t.id) === String(id); }); };
root.querySelectorAll('[data-sent-ok]').forEach(function (b) { b.onclick = function () { var t = find(b.dataset.sentOk); if (t)
doWithdraw({ fromSent: t }); }; });
root.querySelectorAll('[data-sent-no]').forEach(function (b) { b.onclick = function () { return rejectSent(b.dataset.sentNo); }; });
root.querySelectorAll('[data-sent-doc]').forEach(function (b) {
b.onclick = function () { return __awaiter(_this, void 0, void 0, function () {
var t, win, path, u, e_36;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
t = find(b.dataset.sentDoc);
if (!t)
return [2];
win = null;
path = String(t.receipt_url || '').replace(/^po-docs:/, '');
_b.label = 1;
case 1:
_b.trys.push([1, 3, , 4]);
if (!window.GMTPoDocs || !GMTPoDocs.urlOf)
throw new Error('أداة المستندات مو محمّلة');
win = window.open('', '_blank');
return [4, GMTPoDocs.urlOf(path)];
case 2:
u = _b.sent();
if (!u) {
try {
win && win.close();
}
catch (_) { }
return [2];
}
if (win)
win.location.href = u;
else
window.location.assign(u);
return [3, 4];
case 3:
e_36 = _b.sent();
try {
win && win.close();
}
catch (_) { }
say('تعذّر فتح الإيصال: ' + ((e_36 && e_36.message) || e_36));
return [3, 4];
case 4: return [2];
}
});
}); };
});
}
function rejectSent(id) {
return __awaiter(this, void 0, void 0, function () {
var t, ask, why, _b, res, e_37;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
t = (window.allTransfers || []).find(function (x) { return String(x.id) === String(id); });
if (!t)
return [2];
ask = window.GMTAsk && GMTAsk.prompt ? GMTAsk.prompt : function (m) { return Promise.resolve(window.prompt(m)); };
_b = String;
return [4, ask('ليش ما وصل ' + money(t.amount) + '؟ (إجباري — بيرجع المبلغ لصندوق الفرع)')];
case 1:
why = _b.apply(void 0, [(_c.sent()) || '']).trim();
if (!why)
return [2];
if (S.busy)
return [2];
S.busy = true;
_c.label = 2;
case 2:
_c.trys.push([2, 5, 7, 8]);
return [4, window.sb('PATCH', "/rest/v1/branch_transfers?id=eq.".concat(encodeURIComponent(t.id), "&status=eq.pending"), { status: 'cancelled', note: (t.note ? t.note + ' · ' : '') + '✗ الأدمن: ما وصل — ' + why }, { Prefer: 'return=representation' })];
case 3:
res = _c.sent();
if (!Array.isArray(res) || !res.length)
throw new Error('انأكّد أو انرفض من جهاز تاني — حدّث الصفحة');
Object.assign(t, res[0]);
try {
window.GMTAudit && GMTAudit.log && GMTAudit.log({ action: 'pos_sent_reject', target: t.branch_key, detail: money(t.amount) + ' · ' + why });
}
catch (_) { }
return [4, say('↩️ رجع ' + money(t.amount) + ' لصندوق الفرع')];
case 4:
_c.sent();
render();
return [3, 8];
case 5:
e_37 = _c.sent();
return [4, say('تعذّر الرفض: ' + ((e_37 && e_37.message) || e_37))];
case 6:
_c.sent();
return [3, 8];
case 7:
S.busy = false;
return [7];
case 8: return [2];
}
});
});
}
var TYPE_AR = { remit: 'سحب للإدارة', drawing: 'مسحوبات شخصية', comm_box: 'عمولة من الصندوق', kasr: 'كسر', emp_debt: 'من جيب الموظّف', collection: 'تحصيل', expense: 'مصروف', reversal: '↩️ عكس' };
function reversedSet(list) {
var set = new Set();
(list || []).forEach(function (t) { if (t.type === 'reversal') {
var m = /^reversal:(.+)$/.exec(String(t.kind || ''));
if (m)
set.add(String(m[1]));
if (t.reversed_of)
set.add(String(t.reversed_of));
} });
return set;
}
function movesHtml(branchKey) {
var L = (window.allTransfers || []).filter(function (t) { return t.branch_key === branchKey && t.status !== 'cancelled'; })
.sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); }).slice(0, 25);
if (!L.length)
return '';
var rev = reversedSet(window.allTransfers);
return "<details id=\"st-moves\" style=\"border:1.5px solid #e2e8f0;border-radius:14px;padding:8px 12px;margin-bottom:14px;\">\n      <summary style=\"cursor:pointer;font-size:13px;font-weight:900;color:#0f172a;\">\uD83E\uDDFE \u062D\u0631\u0643\u0627\u062A \u0627\u0644\u0635\u0646\u062F\u0648\u0642 (\u0622\u062E\u0631 ".concat(L.length, ") \u2014 \u21A9\uFE0F \u0639\u0643\u0633 \u062D\u0631\u0643\u0629 \u063A\u0644\u0637</summary>\n      ").concat(L.map(function (t) {
var done = rev.has(String(t.id)), isRev = t.type === 'reversal', canRev = !done && !isRev && t.status === 'received';
return "<div style=\"display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:6px 0;border-top:1px dashed #e2e8f0;font-size:12px;".concat(done ? 'opacity:.55;' : '', "\">\n          <b dir=\"ltr\" style=\"min-width:64px;").concat(done ? 'text-decoration:line-through;' : '', "\">").concat(money(t.amount), "</b>\n          <span style=\"flex:1;min-width:140px;color:#475569;\">").concat(esc(TYPE_AR[t.type] || t.type || 'حركة')).concat(t.status === 'pending' ? ' · ⏳ بالطريق' : '', " \u00B7 ").concat(esc(String(t.created_at || '').slice(0, 10))).concat(t.note ? '<br><small>' + esc(String(t.note).slice(0, 110)) + '</small>' : '').concat(done ? '<br><small style="color:#b91c1c;font-weight:800;">↩️ معكوسة</small>' : '', "</span>\n          ").concat(canRev ? "<button data-rev=\"".concat(esc(t.id), "\" style=\"background:#fff;border:1px solid #fca5a5;color:#b91c1c;border-radius:8px;padding:4px 9px;font-family:inherit;font-weight:800;cursor:pointer;\">\u21A9\uFE0F \u0639\u0643\u0633</button>") : '', "\n        </div>");
}).join(''), "\n      <button type=\"button\" id=\"st-full-stmt\" onclick=\"GMTSettlements.cashView()\" style=\"width:100%;margin-top:8px;background:#1a1a1a;color:#fff;border:none;border-radius:10px;padding:10px;font-family:inherit;font-weight:900;font-size:12.5px;cursor:pointer;\">\uD83D\uDCD2 \u0627\u0644\u0643\u0634\u0641 \u0627\u0644\u0643\u0627\u0645\u0644 \u2014 \u0643\u0644\u0651 \u062D\u0631\u0643\u0629 \u0648\u0631\u0635\u064A\u062F\u0647\u0627</button>\n    </details>");
}
function reverseMove(id) {
return __awaiter(this, void 0, void 0, function () {
var t, back, k, ask, why, _b, _c, fresh, r, r0, stamped, first, row, c, c0, e_38;
return __generator(this, function (_e) {
switch (_e.label) {
case 0:
t = (window.allTransfers || []).find(function (x) { return String(x.id) === String(id); });
if (!t)
return [2];
if (t.type === 'reversal' || t.status !== 'received')
return [2, say('هالحركة ما بتنعكس (ناطرة أو عكس أصلاً)')];
back = false;
if (!((t.type === 'remit' || t.type === 'drawing') && t.kind !== 'pos_sent' && window.GMTAsk && GMTAsk.choose)) return [3, 2];
return [4, GMTAsk.choose('الإدارة سحبت ' + money(t.amount) + ' من الصندوق. شو صار فيهن؟', { title: 'عكس سحبة', choices: [{ k: 'back', t: 'رجّعت المصاري لصندوق النقطة', pri: 1 }, { k: 'fix', t: 'السحبة انكتبت بالغلط' }] })];
case 1:
k = _e.sent();
if (!k)
return [2];
back = k === 'back';
_e.label = 2;
case 2:
ask = window.GMTAsk && GMTAsk.prompt ? GMTAsk.prompt : function (m) { return Promise.resolve(window.prompt(m)); };
if (!back) return [3, 3];
_b = 'رجعت المصاري لصندوق النقطة';
return [3, 5];
case 3:
_c = String;
return [4, ask('↩️ عكس «' + (TYPE_AR[t.type] || t.type) + '» ' + money(t.amount) + '\nليش؟ (إجباري — الأصل بيضلّ بالسجلّ مشطوب)')];
case 4:
_b = _c.apply(void 0, [(_e.sent()) || '']).trim();
_e.label = 5;
case 5:
why = _b;
if (!why)
return [2];
if (S.busy)
return [2];
S.busy = true;
_e.label = 6;
case 6:
_e.trys.push([6, 12, 14, 15]);
return [4, window.sb('GET', "/rest/v1/branch_transfers?branch_key=eq.".concat(encodeURIComponent(t.branch_key), "&type=eq.reversal&select=id,kind,reversed_of"))];
case 7:
fresh = _e.sent();
if (reversedSet(Array.isArray(fresh) ? fresh.map(function (x) { return Object.assign({ type: 'reversal' }, x); }) : []).has(String(t.id)))
throw new Error('هالحركة انعكست قبل (من جهاز تاني) — حدّث الصفحة');
return [4, cashPost(__assign(__assign({ branch_key: t.branch_key, type: 'reversal', kind: 'reversal:' + t.id, status: 'received', amount: Math.abs(Number(t.amount) || 0) }, (back ? { method: 'cash_back' } : {})), { note: back ? 'الإدارة رجّعت ' + money(t.amount) + ' لصندوق النقطة' : '↩️ عكس ' + (TYPE_AR[t.type] || t.type) + ' ' + money(t.amount) + ' — ' + why, transfer_date: today(), confirmed_by: 'admin', settlement_id: t.settlement_id || null, transfer_number: 'REV-' + String(t.id).slice(0, 8) + '-' + Date.now().toString(36) }))];
case 8:
r = _e.sent();
r0 = Array.isArray(r) ? r[0] : r;
if (r0)
(window.allTransfers = window.allTransfers || []).push(r0);
if (!(t.type === 'comm_box')) return [3, 10];
stamped = (window.allComm || []).filter(function (c) { return t.settlement_id && String(c.settlement_id) === String(t.settlement_id) && c.paid; });
first = stamped[0];
if (!first) return [3, 10];
row = { invoice_id: first.invoice_id, branch_key: t.branch_key, amount: Math.abs(Number(t.amount) || 0), approved: true, approved_at: new Date().toISOString(), paid: false, zeroed: false,
cashier_name: first.cashier_name || null, origin_key: 'unpay:' + t.id, note: '↩️ رجعت العمولة دين — عكس دفعها من الصندوق · ' + why, created_by: 'admin' };
return [4, window.sb('POST', '/rest/v1/invoice_commissions', row, { Prefer: 'return=representation' })];
case 9:
c = _e.sent();
c0 = Array.isArray(c) ? c[0] : c;
if (c0)
(window.allComm = window.allComm || []).push(c0);
_e.label = 10;
case 10:
try {
window.GMTAudit && GMTAudit.log && GMTAudit.log({ action: 'pos_cash_reverse', target: t.branch_key, detail: (t.type || '') + ' ' + money(t.amount) + ' · ' + why });
}
catch (_) { }
return [4, say('↩️ انعكست — ' + money(t.amount))];
case 11:
_e.sent();
render();
return [3, 15];
case 12:
e_38 = _e.sent();
return [4, say('تعذّر العكس: ' + ((e_38 && e_38.message) || e_38))];
case 13:
_e.sent();
return [3, 15];
case 14:
S.busy = false;
return [7];
case 15: return [2];
}
});
});
}
function loadLocks(branchKey) {
return __awaiter(this, void 0, void 0, function () {
var rows, L;
return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, window.sb('GET', "/rest/v1/gmt_settlements?branch_key=eq.".concat(encodeURIComponent(branchKey), "&kind=eq.month_close&select=period_from"))];
case 1:
rows = _b.sent();
L = window.__gmtCashLocks = window.__gmtCashLocks || {};
L[branchKey] = (Array.isArray(rows) ? rows : []).map(function (r) { return String(r.period_from || '').slice(0, 7); }).filter(Boolean);
return [2, L[branchKey]];
}
});
});
}
function ymd(d) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
var DAM_MS = 3 * 3600000;
var addDay = function (day, n) { var d = new Date(String(day).slice(0, 10) + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
var damStart = function (day) { return addDay(day, -1) + 'T21:00:00'; };
function periodSummary(branchKey, from, to) {
var C = window.GMTCash;
if (!C)
throw new Error('GMTCash مو محمّل');
var C0 = damStart(from), end = damStart(addDay(to, 1));
var w = function (x) { return String((x && (x.transfer_date || x.created_at || x.date)) || ''); };
var inP = function (x) { var v = w(x); return v >= C0 && v < end; };
var invs = (window.allInvoices || []).filter(function (i) { return i.branch_key === branchKey; });
var trs = (window.allTransfers || []).filter(function (t) { return t.branch_key === branchKey; });
var pi = invs.filter(inP), pt = trs.filter(inP);
var r = C.expected(pi, pt), opening = C.asOf(invs, trs, C0).balance, closing = C.asOf(invs, trs, end).balance;
var neg = function (k) { return r2(-(r.byType[k] || 0)); };
var comms = (window.allComm || []).filter(function (c) { return c.branch_key === branchKey && !c.zeroed && inP(c); });
return {
from: from,
to: to,
invoices: pi.filter(function (i) { return !String(i.customer_name || '').startsWith('[تدريب]'); }).length,
sales: r2(r.cashReceived), commissions: r2(comms.reduce(function (s, c) { return s + (Number(c.amount) || 0); }, 0)),
commBox: neg('comm_box'), sent: r2(neg('remit') + neg('drawing')), inTransit: r2(r.inTransit),
expenses: r2(r.cashExpenses), other: r2(neg('kasr') + neg('emp_debt') - (r.collected || 0)), reversals: r2(r.reversals || 0),
opening: r2(opening), closing: r2(closing),
};
}
function lockState(rows, branchKey, ym) {
var L = (rows || []).filter(function (x) { return x && x.kind === 'month_close' && String(x.period_from || '').slice(0, 7) === ym; })[0];
if (!L)
return null;
var D = closeDrift(branchKey, L);
return { no: L.settlement_no || ('GMT-S-' + String(L.id).padStart(5, '0')), at: L.created_at, closing: r2(D.was.closing), diffs: D.diffs.map(function (d) { return ({ k: d.k, t: d.label, was: d.was, now: d.now }); }) };
}
function lockHtml(K) {
if (!K)
return '';
var bad = K.diffs.length;
return "<div data-stmt-lock=\"".concat(bad ? 'changed' : 'ok', "\" style=\"border:1.5px solid ").concat(bad ? '#fecaca' : '#bbf7d0', ";background:").concat(bad ? '#fef2f2' : '#f0fdf4', ";color:").concat(bad ? '#b91c1c' : '#166534', ";border-radius:12px;padding:8px 10px;margin-bottom:8px;font-weight:900;line-height:1.8;\">\uD83D\uDD12 \u0627\u0644\u0634\u0647\u0631 \u0645\u0642\u0641\u0648\u0644 \u0645\u0646 ").concat(esc(String(K.at || '').slice(0, 10)), " (").concat(esc(K.no), ") \u0639\u0644\u0649 ").concat(money(K.closing)).concat(bad
? '<br>⚠️ في شي تغيّر بعد القفل:' + K.diffs.map(function (d) { return "<div style=\"display:flex;justify-content:space-between;gap:8px;font-weight:800;\"><span>".concat(d.t, "</span><span dir=\"ltr\">").concat(driftVal(d, d.was), " \u2192 ").concat(driftVal(d, d.now), "</span></div>"); }).join('') + '<div style="font-size:11px;font-weight:700;">شوف «سجلّ العمليات» مين عدّل. التصحيح الصحّ بينكتب بتاريخ الشهر الحالي.</div>'
: ' · وما تغيّر شي بعد القفل ✓', "</div>");
}
function summaryText(b, P, kind) {
var title = kind === 'month' ? '🔒 قفل شهر ' + P.from.slice(0, 7) : '🗓️ تقفيل أسبوع ' + P.from + ' ← ' + P.to;
return [title + ' · ' + (b.display_name || S.branchKey),
'بعت بـ: ' + money(P.sales) + ' (' + P.invoices + ' فاتورة)',
'عمولاتك: ' + money(P.commissions) + (P.commBox ? ' — منها قبضتها من الصندوق ' + money(P.commBox) : ''),
'حوّلت للإدارة: ' + money(P.sent) + (P.inTransit ? ' · بالطريق ' + money(P.inTransit) : ''),
P.expenses ? 'مصاريف: ' + money(P.expenses) : '',
P.reversals ? 'تصحيحات: ' + money(P.reversals) : '',
'بالصندوق أوّل الفترة: ' + money(P.opening),
(P.closing >= 0 ? 'باقي عليك (بالصندوق): ' : 'الإدارة سحبت زيادة: ') + money(Math.abs(P.closing)) + ' — بيترحّل للفترة الجاية'].filter(Boolean).join('\n');
}
function closePeriod(kind) {
return __awaiter(this, void 0, void 0, function () {
var b, now, prevM, defMonth, W, range, $, P, upd;
var _this = this;
return __generator(this, function (_b) {
kind = kind === 'month' ? 'month' : 'week';
b = (window.branches || []).find(function (x) { return x.key_name === S.branchKey; }) || {};
now = new Date();
prevM = new Date(now.getFullYear(), now.getMonth() - 1, 1);
defMonth = prevM.getFullYear() + '-' + String(prevM.getMonth() + 1).padStart(2, '0');
W = { month: defMonth, to: ymd(now), from: ymd(new Date(now.getTime() - 6 * 864e5)) };
range = function () {
if (kind === 'week')
return [W.from, W.to];
var _b = __read(W.month.split('-').map(Number), 2), y = _b[0], m = _b[1];
var last = new Date(y, m, 0).getDate();
return [W.month + '-01', W.month + '-' + String(last).padStart(2, '0')];
};
dialog("<div style=\"font-family:'Cairo',sans-serif;direction:rtl;\">\n      <div style=\"font-size:15px;font-weight:900;margin-bottom:8px;\">".concat(kind === 'month' ? '🔒 قفل الشهر' : '🗓️ تقفيل أسبوع', " \u2014 ").concat(esc(b.display_name || S.branchKey), "</div>\n      ").concat(kind === 'month'
? "<label style=\"font-size:11px;font-weight:800;\">\u0627\u0644\u0634\u0647\u0631</label><input id=\"cp-month\" type=\"month\" value=\"".concat(W.month, "\" style=\"width:100%;box-sizing:border-box;border:1.5px solid #e5e7eb;border-radius:10px;padding:8px;font-family:inherit;margin-bottom:8px;\">")
: "<div style=\"display:flex;gap:6px;margin-bottom:8px;\"><input id=\"cp-from\" type=\"date\" value=\"".concat(W.from, "\" style=\"flex:1;border:1.5px solid #e5e7eb;border-radius:10px;padding:8px;font-family:inherit;\"><input id=\"cp-to\" type=\"date\" value=\"").concat(W.to, "\" style=\"flex:1;border:1.5px solid #e5e7eb;border-radius:10px;padding:8px;font-family:inherit;\"></div>"), "\n      <pre id=\"cp-sum\" style=\"white-space:pre-wrap;background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:12px;padding:10px 12px;font-family:inherit;font-size:12.5px;font-weight:700;line-height:1.9;margin:0 0 8px;\"></pre>\n      ").concat(kind === 'month' ? '<div style="font-size:11px;color:#9a3412;font-weight:800;margin-bottom:8px;">بعد القفل: ما بتنكتب حركة صندوق بتاريخ هالشهر — أيّ تصحيح بينكتب بتاريخ الشهر الحالي وبيبان بكشفه.</div>' : '<div style="font-size:11px;color:#3730a3;font-weight:800;margin-bottom:8px;">التقفيل الأسبوعي كشف ولقطة بس — ما بيقفل شي · الباقي بيترحّل.</div>', "\n      <div id=\"cp-err\" style=\"min-height:1.1em;color:#b91c1c;font-size:12px;font-weight:800;\"></div>\n      <div style=\"display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;\">\n        <button id=\"cp-go\" style=\"flex:2;min-width:140px;background:").concat(kind === 'month' ? '#9a3412' : '#3730a3', ";color:#fff;border:none;border-radius:11px;padding:11px;font-family:inherit;font-weight:900;cursor:pointer;\">").concat(kind === 'month' ? '🔒 اقفل الشهر' : '✅ سجّل التقفيل', "</button>\n        <button id=\"cp-share\" style=\"flex:1;min-width:90px;background:#ecfdf5;color:#047857;border:1.5px solid #a7f3d0;border-radius:11px;padding:11px;font-family:inherit;font-weight:900;cursor:pointer;\">\uD83D\uDCE4 \u0645\u0634\u0627\u0631\u0643\u0629</button>\n        <button id=\"cp-x\" style=\"background:#f1f5f9;border:none;border-radius:11px;padding:11px 14px;font-family:inherit;font-weight:800;cursor:pointer;\">\u0625\u063A\u0644\u0627\u0642</button>\n      </div></div>"));
$ = function (id) { return document.getElementById(id); };
P = null;
upd = function () {
if ($('cp-month'))
W.month = $('cp-month').value || W.month;
if ($('cp-from')) {
W.from = $('cp-from').value || W.from;
W.to = $('cp-to').value || W.to;
}
var _b = __read(range(), 2), f = _b[0], t = _b[1];
try {
P = periodSummary(S.branchKey, f, t);
$('cp-sum').textContent = summaryText(b, P, kind);
$('cp-err').textContent = '';
}
catch (e) {
P = null;
$('cp-err').textContent = (e && e.message) || String(e);
}
};
['cp-month', 'cp-from', 'cp-to'].forEach(function (id) { var el = $(id); if (el)
el.onchange = el.oninput = upd; });
upd();
$('cp-x').onclick = function () { var _b; return (_b = $('st-dlg')) === null || _b === void 0 ? void 0 : _b._gmtClose(); };
$('cp-share').onclick = function () { return __awaiter(_this, void 0, void 0, function () {
var txt, _15, _16;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
txt = $('cp-sum').textContent;
_b.label = 1;
case 1:
_b.trys.push([1, 4, , 5]);
if (!navigator.share) return [3, 3];
return [4, navigator.share({ text: txt })];
case 2:
_b.sent();
return [2];
case 3: return [3, 5];
case 4:
_15 = _b.sent();
return [3, 5];
case 5:
_b.trys.push([5, 7, , 8]);
return [4, navigator.clipboard.writeText(txt)];
case 6:
_b.sent();
say('✅ انسخ الكشف — الصقه بالواتساب');
return [3, 8];
case 7:
_16 = _b.sent();
window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank');
return [3, 8];
case 8: return [2];
}
});
}); };
$('cp-go').onclick = function () { return __awaiter(_this, void 0, void 0, function () {
var btn, kd, locks, cp, rec, e_39;
var _b;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
if (!P || S.busy)
return [2];
S.busy = true;
btn = $('cp-go');
btn.disabled = true;
_c.label = 1;
case 1:
_c.trys.push([1, 8, 9, 10]);
kd = kind === 'month' ? 'month_close' : 'week_close';
if (!(kind === 'month')) return [3, 3];
return [4, loadLocks(S.branchKey)];
case 2:
locks = _c.sent();
if (locks.includes(P.from.slice(0, 7)))
throw new Error('شهر ' + P.from.slice(0, 7) + ' مقفول من قبل');
if (P.to >= ymd(new Date()))
throw new Error('ما بينقفل شهر لسا ما خلص');
_c.label = 3;
case 3:
cp = commParts(S.branchKey, '');
return [4, nextNo({ branch_key: S.branchKey, cashier_name: null, kind: kd, period_from: P.from, period_to: P.to,
comm_total: P.commissions, paid_amount: P.commBox, withdraw_amount: P.sent, cash_before: P.opening, cash_after: P.closing,
owed_after: r2(cp.approved + cp.negative), invoice_count: P.invoices, note: summaryText(b, P, kind).split('\n').slice(1).join(' · '), created_by: 'admin', snapshot: { summary: P } })];
case 4:
rec = _c.sent();
if (!(kind === 'month')) return [3, 6];
return [4, loadLocks(S.branchKey)];
case 5:
_c.sent();
_c.label = 6;
case 6:
try {
window.GMTAudit && GMTAudit.log && GMTAudit.log({ action: 'pos_' + kd, target: S.branchKey, detail: rec.settlement_no + ' · ' + P.from + '→' + P.to });
}
catch (_) { }
(_b = $('st-dlg')) === null || _b === void 0 ? void 0 : _b._gmtClose();
return [4, say('✅ ' + (kind === 'month' ? 'انقفل الشهر ' : 'انسجّل التقفيل ') + rec.settlement_no)];
case 7:
_c.sent();
render();
return [3, 10];
case 8:
e_39 = _c.sent();
$('cp-err').textContent = (e_39 && e_39.message) || String(e_39);
btn.disabled = false;
return [3, 10];
case 9:
S.busy = false;
return [7];
case 10: return [2];
}
});
}); };
return [2];
});
});
}
function doWithdraw(prefill) {
return __awaiter(this, void 0, void 0, function () {
var SENT, b, exSent, box, cp, W, net0, row, html, $, P, CASE, upd;
var _this = this;
return __generator(this, function (_b) {
prefill = prefill || {};
SENT = prefill.fromSent || null;
if (!window.GMTBoxOps)
return [2, say('حدّث الصفحة — أداة السحب الجديدة ما تحمّلت')];
b = (window.branches || []).find(function (x) { return x.key_name === S.branchKey; }) || {};
exSent = function (L) { return (L || window.allTransfers || []).filter(function (t) { return !SENT || String(t.id) !== String(SENT.id); }); };
box = boxState(S.branchKey, exSent());
cp = commParts(S.branchKey, S.cashier);
W = { commMode: null, approveAll: cp.pending !== 0, received: null, dest: 'central', employeePocket: false, method: '', note: '' };
net0 = r2(cp.approved + (W.approveAll ? cp.pending : 0) + cp.negative);
W.received = prefill.received != null ? Number(prefill.received) : (SENT ? Number(SENT.amount) || 0 : Math.max(0, box.balance));
row = function (l, v, c, sub) { return "<div style=\"display:flex;justify-content:space-between;gap:8px;padding:3px 0;".concat(sub ? "-webkit-padding-start:12px;padding-inline-start:12px;font-size:11px;color:#526077;" : '', "\"><span>").concat(l, "</span><b style=\"color:").concat(c || '#111', ";\">").concat(v, "</b></div>"); };
html = "\n      <div style=\"font-family:'Cairo',sans-serif;direction:rtl;max-height:82vh;overflow:auto;\">\n        ".concat(SENT ? "<div style=\"background:#f5f3ff;border:1.5px solid #c4b5fd;border-radius:10px;padding:8px 10px;margin-bottom:8px;font-size:12px;font-weight:800;color:#5b21b6;\">\uD83D\uDCE4 \u0627\u0644\u0645\u0648\u0638\u0651\u0641 \u0643\u062A\u0628 \u0625\u0646\u0651\u0647 \u0628\u0639\u062A <b dir=\"ltr\">".concat(money(SENT.amount), "</b>").concat(SENT.method ? ' · ' + esc(SENT.method) : '', " \u2014 \u0627\u0643\u062A\u0628 \u0634\u0648 \u0648\u0635\u0644\u0643 \u0641\u0639\u0644\u0627\u064B</div>") : '', "\n        <div style=\"font-size:15px;font-weight:900;margin-bottom:8px;\">\uD83D\uDCB5 \u0633\u062D\u0628 \u0645\u0646 \u0635\u0646\u062F\u0648\u0642 ").concat(esc(b.display_name || S.branchKey)).concat(S.cashier ? ' · ' + esc(S.cashier) : '', "</div>\n        <div style=\"background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:12px;padding:10px 12px;font-size:12px;font-weight:800;margin-bottom:10px;\">\n          ").concat(row('بالصندوق الآن', money(box.balance), box.balance < 0 ? '#c2410c' : '#0369a1'), "\n          ").concat(box.inTransit > 0 ? row('منها بالطريق إلك (بعتها الموظّف)', money(box.inTransit), '#7c3aed', 1) : '', "\n          <div style=\"border-top:1px dashed #cbd5e1;margin:6px 0;\"></div>\n          <div style=\"color:#374151;\">\u0639\u0645\u0648\u0644\u0627\u062A \u0627\u0644\u0645\u0648\u0638\u0651\u0641:</div>\n          ").concat(row('معتمدة غير مدفوعة', money(cp.approved), '#D5001C', 1), "\n          ").concat(cp.pending ? row('ناطرة اعتماد', money(cp.pending), '#b45309', 1) : '', "\n          ").concat(cp.held ? row('معلّقة (بيع آجل ما انقبض) — ما بتدخل', money(cp.held), '#64748b', 1) : '', "\n          ").concat(cp.negative ? row('سالبة (مرتجعات) — بتنحسم', money(cp.negative), '#64748b', 1) : '', "\n          <div id=\"wd-net\">").concat(row('= صافي عمولاته', money(net0), '#D5001C'), "</div>\n        </div>\n        ").concat(cp.pending ? "<label style=\"display:flex;gap:8px;align-items:center;font-size:12px;font-weight:800;margin-bottom:10px;\"><input type=\"checkbox\" id=\"wd-apr\" ".concat(W.approveAll ? 'checked' : '', "> \u2611 \u0627\u0639\u062A\u0645\u062F \u0627\u0644\u0639\u0645\u0648\u0644\u0627\u062A \u0627\u0644\u0646\u0627\u0637\u0631\u0629 \u0643\u0644\u0651\u0647\u0627 \u0647\u0644\u0651\u0642 (").concat(money(cp.pending), ")</label>") : '', "\n        <div style=\"font-size:12px;font-weight:900;margin-bottom:6px;\">\u0634\u0648 \u0628\u062F\u0651\u0643 \u062A\u0639\u0645\u0644 \u0628\u0639\u0645\u0648\u0644\u0627\u062A\u0647\u061F</div>\n        <div style=\"display:flex;gap:8px;margin-bottom:10px;\">\n          <button type=\"button\" data-cm=\"debt\" class=\"wd-cm\" style=\"flex:1;border-radius:11px;padding:10px;font-family:inherit;font-weight:900;font-size:12px;cursor:pointer;\">\uD83D\uDFEA \u0645\u0627 \u0642\u0628\u0636\u0647\u0627 \u2014 \u0628\u062A\u0636\u0644\u0651 \u062F\u064A\u0646 \u0639\u0644\u064A\u0651</button>\n          <button type=\"button\" data-cm=\"box\" class=\"wd-cm\" style=\"flex:1;border-radius:11px;padding:10px;font-family:inherit;font-weight:900;font-size:12px;cursor:pointer;\">\uD83D\uDCB5 \u0642\u0628\u0636\u0647\u0627 \u0645\u0646 \u0627\u0644\u0635\u0646\u062F\u0648\u0642</button>\n        </div>\n        <label style=\"font-size:11px;font-weight:800;color:#374151;\">\u0634\u0648 \u0648\u0635\u0644\u0643 \u0641\u0639\u0644\u0627\u064B\u061F $</label>\n        <input type=\"number\" inputmode=\"decimal\" id=\"wd-rec\" step=\"0.01\" min=\"0\" style=\"width:100%;box-sizing:border-box;border:2px solid #0e7490;border-radius:10px;padding:10px;font-family:inherit;font-size:18px;font-weight:900;text-align:center;color:#0e7490;margin:4px 0 8px;\">\n        <div style=\"display:flex;gap:8px;margin-bottom:8px;\">\n          <select id=\"wd-dest\" style=\"flex:1;border:1.5px solid #e5e7eb;border-radius:10px;padding:8px;font-family:inherit;font-size:12px;font-weight:800;\">\n            <option value=\"central\">\uD83C\uDFDB\uFE0F \u0644\u0644\u0635\u0646\u062F\u0648\u0642 \u0627\u0644\u0631\u0626\u064A\u0633\u064A</option><option value=\"owner\">\uD83D\uDC64 \u0644\u062C\u064A\u0628\u064A (\u0645\u0633\u062D\u0648\u0628\u0627\u062A \u0634\u062E\u0635\u064A\u0629)</option>\n          </select>\n          <input type=\"text\" id=\"wd-method\" placeholder=\"\u0627\u0644\u0637\u0631\u064A\u0642\u0629: \u0643\u0627\u0634 \u00B7 \u0634\u0627\u0645 \u0643\u0627\u0634 \u00B7 \u062D\u0648\u0627\u0644\u0629\" style=\"flex:1;min-width:0;border:1.5px solid #e5e7eb;border-radius:10px;padding:8px;font-family:inherit;font-size:12px;\">\n        </div>\n        <input type=\"text\" id=\"wd-note\" placeholder=\"\u0645\u0644\u0627\u062D\u0638\u062A\u0643 (\u0627\u062E\u062A\u064A\u0627\u0631\u064A)\" style=\"width:100%;box-sizing:border-box;border:1.5px solid #e5e7eb;border-radius:10px;padding:8px;font-family:inherit;font-size:12px;margin-bottom:8px;\">\n        <input type=\"checkbox\" id=\"wd-pocket\" hidden>\n        <div id=\"wd-over\"></div>\n        <div id=\"wd-prev\" style=\"background:#ecfeff;border:1.5px solid #a5f3fc;border-radius:12px;padding:10px 12px;font-size:12px;font-weight:800;color:#155e75;line-height:1.9;margin-bottom:10px;\"></div>\n        <div style=\"display:flex;gap:8px;\">\n          <button id=\"wd-go\" style=\"flex:2;background:#1a1a1a;color:#fff;border:none;border-radius:10px;padding:12px;font-family:inherit;font-weight:900;font-size:13px;cursor:pointer;\">\u2705 \u0633\u062C\u0651\u0644 \u0627\u0644\u0633\u062D\u0628</button>\n          <button id=\"wd-x\" style=\"flex:1;background:#f3f4f6;color:#374151;border:none;border-radius:10px;padding:12px;font-family:inherit;font-weight:800;cursor:pointer;\">\u0644\u0627 \u062A\u0633\u062D\u0628 \u0647\u0644\u0651\u0642</button>\n        </div>\n      </div>");
dialog(html);
$ = function (id) { return document.getElementById(id); };
$('wd-rec').value = r2(W.received).toFixed(2);
W.over = {};
$('wd-over').onclick = function (e) { var k = e.target.closest('[data-over-pick]'); if (!k)
return; W.over = { pick: k.dataset.overPick, sale: W.over.sale }; $('wd-pocket').checked = W.over.pick === 'pocket'; upd(); if (W.over.pick === 'wrong') {
$('wd-rec').focus();
$('wd-rec').select();
} };
$('wd-over').onchange = function (e) { if (e.target.matches('[data-over-sale]')) {
W.over.sale = parseFloat(e.target.value) || 0;
upd();
} };
$('wd-x').onclick = function () { var _b; return (_b = $('st-dlg')) === null || _b === void 0 ? void 0 : _b._gmtClose(); };
P = null;
CASE = { full: 'سحب كامل', net: 'سحب ناقص العمولة', partial: 'سحب جزئي — الباقي بيضلّ بالصندوق', advance: 'سحب لقدّام (أكتر من الموجود)', advance_pocket: 'سحب لقدّام من جيب الموظّف', none: 'ما في سحب' };
upd = function () {
W.approveAll = $('wd-apr') ? $('wd-apr').checked : false;
W.received = parseFloat($('wd-rec').value);
W.dest = $('wd-dest').value;
W.employeePocket = $('wd-pocket').checked;
document.querySelectorAll('.wd-cm').forEach(function (x) { var on = x.dataset.cm === W.commMode; x.style.background = on ? '#1a1a1a' : '#fff'; x.style.color = on ? '#fff' : '#111'; x.style.border = on ? '2px solid #1a1a1a' : '1.5px solid #e5e7eb'; });
P = window.GMTBoxOps.plan({ balance: box.balance, comm: cp }, W);
if (!P.ok) {
$('wd-prev').innerHTML = '<span style="color:#dc2626;">' + esc(P.error) + '</span>';
$('wd-go').disabled = true;
return;
}
if (!W.commMode && P.netComm > 0) {
$('wd-go').disabled = true;
$('wd-net').innerHTML = row('= صافي عمولاته', money(P.netComm), '#D5001C');
$('wd-prev').innerHTML = '<span data-wd-need-cm style="color:#b45309;">⚠️ اختار فوق: عمولته (' + money(P.netComm) + ') قبضها من الصندوق ولّا بتضلّ دين عليك؟ — ما في اختيار تلقائي</span>';
return;
}
$('wd-go').disabled = false;
$('wd-net').innerHTML = row('= صافي عمولاته', money(P.netComm), '#D5001C');
if (!(P.diff > 0)) {
W.over = {};
$('wd-pocket').checked = false;
}
var OV = overAsk(P.required, W.received, W.over);
W.overNote = OV.note;
{
var o = $('wd-over');
if (o._h !== OV.html) {
o._h = OV.html;
o.innerHTML = OV.html;
}
}
if (!OV.ok)
$('wd-go').disabled = true;
var TN = { remit: 'تحويل للصندوق الرئيسي', drawing: 'مسحوبات شخصية', comm_box: 'عمولته اندفعت من الصندوق', emp_debt: 'دين للموظّف عليك (من جيبه)' };
$('wd-prev').innerHTML = "<div style=\"font-weight:900;\">".concat(CASE[P.caseId] || P.caseId, " \u00B7 \u0627\u0644\u0645\u0637\u0644\u0648\u0628 ").concat(money(P.required), "</div>") +
(P.rows.length ? P.rows.map(function (x) { return "\u2022 ".concat(TN[x.type] || x.type, ": <b>").concat(money(Math.abs(x.amount)), "</b>"); }).join('<br>') : '• ولا حركة') +
"<div style=\"border-top:1px dashed #67e8f9;margin:5px 0;\"></div>\u0627\u0644\u0635\u0646\u062F\u0648\u0642 \u0628\u0639\u062F\u0647\u0627: <b style=\"color:".concat(P.after.balance < 0 ? '#c2410c' : '#047857', ";\">").concat(money(P.after.balance), "</b>").concat(P.after.balance > 0 ? ' (معه للشركة)' : P.after.balance < 0 ? ' (الإدارة مدينة للنقطة — بيتسكّر من مبيعه الجاي)' : '') +
"<br>\u0639\u0645\u0648\u0644\u0627\u062A\u0647 \u0628\u0630\u0645\u0651\u062A\u0643: <b style=\"color:#D5001C;\">".concat(money(P.after.owed), "</b>") +
(P.warnings.length ? '<br><span style="color:#b45309;">⚠️ ' + P.warnings.map(esc).join('<br>⚠️ ') + '</span>' : '');
};
document.querySelectorAll('.wd-cm').forEach(function (x) { x.onclick = function () { W.commMode = x.dataset.cm; if (W.commMode === 'box') {
var p0 = window.GMTBoxOps.plan({ balance: box.balance, comm: cp }, Object.assign({}, W, { received: 0 }));
$('wd-rec').value = r2(Math.max(0, p0.required)).toFixed(2);
}
else {
$('wd-rec').value = r2(Math.max(0, box.balance)).toFixed(2);
} upd(); }; });
['wd-rec', 'wd-dest', 'wd-pocket', 'wd-apr'].forEach(function (id) { var el = $(id); if (el)
el.oninput = el.onchange = upd; });
upd();
$('wd-go').onclick = function () { return __awaiter(_this, void 0, void 0, function () {
var btn, OP, done, fresh, f0, now, method_1, note_1, tag_1, KN_1, box1, rank_1, doneWd, aprNow, stampNow, one, _b, rec_2, aprIds_1, ids, res, got_1, posted_1, sentUsed_1, put, _c, _e, x, e_40, m, e_41_1, _f, _g, x, e_42_1, _j, _k, x, e_43_1, e_44;
var e_41, _l, e_42, _m, e_43, _o;
var _this = this;
var _p, _q, _r;
return __generator(this, function (_s) {
switch (_s.label) {
case 0:
if (S.busy || !P || !P.ok)
return [2];
if (P.caseId === 'none') {
(_p = $('st-dlg')) === null || _p === void 0 ? void 0 : _p._gmtClose();
return [2];
}
S.busy = true;
btn = $('wd-go');
btn.disabled = true;
btn.textContent = 'جارٍ التسجيل…';
OP = btn.dataset.op || (btn.dataset.op = newOp());
done = [];
_s.label = 1;
case 1:
_s.trys.push([1, 45, 47, 48]);
return [4, window.sb('GET', "/rest/v1/branch_transfers?branch_key=eq.".concat(encodeURIComponent(S.branchKey), "&select=*"))];
case 2:
fresh = _s.sent();
if (!Array.isArray(fresh)) return [3, 6];
if (!SENT) return [3, 4];
f0 = fresh.find(function (t) { return String(t.id) === String(SENT.id); });
if (!(!f0 || f0.status !== 'pending')) return [3, 4];
(_q = $('st-dlg')) === null || _q === void 0 ? void 0 : _q._gmtClose();
S.busy = false;
window.allTransfers = (window.allTransfers || []).filter(function (t) { return t.branch_key !== S.branchKey; }).concat(fresh);
return [4, say('هالتحويل انأكّد أو انرفض من جهاز تاني')];
case 3:
_s.sent();
render();
return [2];
case 4:
now = boxState(S.branchKey, exSent(fresh));
if (!(Math.abs(now.balance - box.balance) > 0.01)) return [3, 6];
window.allTransfers = (window.allTransfers || []).filter(function (t) { return t.branch_key !== S.branchKey; }).concat(fresh);
(_r = $('st-dlg')) === null || _r === void 0 ? void 0 : _r._gmtClose();
S.busy = false;
return [4, say('تغيّر الصندوق من جهاز تاني (' + money(box.balance) + ' ⇐ ' + money(now.balance) + ') — راجع المعاينة من جديد')];
case 5:
_s.sent();
render();
return [2, doWithdraw(prefill)];
case 6:
method_1 = $('wd-method').value.trim(), note_1 = [$('wd-note').value.trim(), W.overNote].filter(Boolean).join(' · ');
tag_1 = function (t) { return t + (method_1 ? ' · ' + method_1 : '') + (note_1 ? ' · ' + note_1 : ''); };
KN_1 = { comm_box: 'عمولة الموظّف اندفعت من الصندوق', remit: 'سحب للصندوق الرئيسي', drawing: 'مسحوبات شخصية من الصندوق' };
box1 = P.rows.some(function (x) { return x.type === 'comm_box'; });
rank_1 = { comm_box: 0, remit: 1, drawing: 1, emp_debt: 2 };
doneWd = function (no, dup) { return __awaiter(_this, void 0, void 0, function () {
var _b;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
try {
window.GMTAudit && GMTAudit.log && GMTAudit.log({ action: 'pos_withdraw', target: S.branchKey, detail: no + ' · ' + P.caseId + ' · ' + money(W.received) });
}
catch (_) { }
(_b = $('st-dlg')) === null || _b === void 0 ? void 0 : _b._gmtClose();
return [4, say(dup ? '✅ هالسحب كان انسجّل من أوّل مرّة برقم ' + no + ' — ما انكتب مرّتين' : '✅ انسجّل ' + no + '\n' + (CASE[P.caseId] || '') + '\nالواصل: ' + money(W.received) + '\nالصندوق بعدها: ' + money(P.after.balance) + '\nعمولاته بذمّتك: ' + money(P.after.owed))];
case 1:
_c.sent();
render();
return [2];
}
});
}); };
aprNow = P.approvePending ? cp.penRows : [];
stampNow = box1 ? cp.aprRows.concat(aprNow) : [];
if (!Array.isArray(fresh)) return [3, 8];
return [4, boxCommit({
op: OP, branch_key: S.branchKey, branch_name: b.display_name || S.branchKey, seen: boxSeen(fresh), allow_over: P.after.balance < 0,
settlement: { cashier_name: S.cashier || null, kind: 'withdraw_bulk', period_from: S.from || null, period_to: S.to || null, comm_total: P.netComm, paid_amount: P.stampComm ? P.netComm : 0,
withdraw_amount: r2(W.received), cash_before: box.balance, cash_after: P.after.balance, owed_after: P.after.owed, invoice_count: 0, note: tag_1(CASE[P.caseId] || P.caseId), created_by: 'admin',
snapshot: { plan: P, box: box, comm: { approved: cp.approved, pending: cp.pending, held: cp.held, negative: cp.negative }, input: { commMode: W.commMode, approveAll: W.approveAll, dest: W.dest, pocket: W.employeePocket } } },
approve: aprNow.map(function (c) { return c.id; }), stamp: stampNow.map(function (c) { return ({ id: c.id, amount: r2(c.amount) }); }), paid_from: box1 ? 'branch_box' : '',
moves: P.rows.slice().sort(function (x, y) { return (rank_1[x.type] || 0) - (rank_1[y.type] || 0); }).map(function (x) { return ({ type: x.type, kind: x.kind || 'withdraw', amount: r2(x.amount), method: method_1 || null, note: tag_1(KN_1[x.type] || 'الموظّف دفع الزيادة من جيبه') }); }),
sent_id: SENT ? SENT.id : null,
sent_note: SENT && Math.abs(r2(W.received) - r2(SENT.amount)) > 0.009 ? ' (الموظّف كتب ' + money(SENT.amount) + ')' : '',
})];
case 7:
_b = _s.sent();
return [3, 9];
case 8:
_b = null;
_s.label = 9;
case 9:
one = _b;
if (!one) return [3, 11];
aprNow.forEach(function (c) { c.approved = true; c.approved_at = new Date().toISOString(); });
if (stampNow.length)
markPaid(stampNow.map(function (c) { return c.id; }), one.settlement_id, 'branch_box');
if (SENT && !(one.moves || []).some(function (m) { return String(m.id) === String(SENT.id); }))
SENT.status = 'cancelled';
boxMerge(one.moves);
return [4, doneWd(one.settlement_no, one.dup)];
case 10:
_s.sent();
return [2];
case 11: return [4, nextNo({
branch_key: S.branchKey, cashier_name: S.cashier || null, kind: 'withdraw_bulk',
period_from: S.from, period_to: S.to, comm_total: P.netComm, paid_amount: P.stampComm ? P.netComm : 0,
withdraw_amount: r2(W.received), cash_before: box.balance, cash_after: P.after.balance, owed_after: P.after.owed,
invoice_count: 0, note: tag_1(CASE[P.caseId] || P.caseId), created_by: 'admin',
snapshot: { plan: P, box: box, comm: { approved: cp.approved, pending: cp.pending, held: cp.held, negative: cp.negative }, input: { commMode: W.commMode, approveAll: W.approveAll, dest: W.dest, pocket: W.employeePocket } },
})];
case 12:
rec_2 = _s.sent();
done.push(rec_2.settlement_no);
aprIds_1 = cp.aprRows.map(function (c) { return c.id; });
if (!(P.approvePending && cp.penRows.length)) return [3, 14];
ids = cp.penRows.map(function (c) { return c.id; });
return [4, window.sb('PATCH', "/rest/v1/invoice_commissions?id=in.(".concat(ids.join(','), ")&or=(approved.is.false,approved.is.null)"), { approved: true, approved_at: new Date().toISOString() }, { Prefer: 'return=representation' })];
case 13:
res = _s.sent();
got_1 = (Array.isArray(res) ? res : []).map(function (x) { return x.id; });
(window.allComm || []).forEach(function (c) { if (got_1.map(String).includes(String(c.id))) {
c.approved = true;
c.approved_at = new Date().toISOString();
} });
aprIds_1 = aprIds_1.concat(got_1);
_s.label = 14;
case 14:
posted_1 = [];
sentUsed_1 = false;
put = function (x) { return __awaiter(_this, void 0, void 0, function () {
var diffNote, res, kindNote, t, r0;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (!(SENT && !sentUsed_1 && (x.type === 'remit' || x.type === 'drawing'))) return [3, 2];
sentUsed_1 = true;
diffNote = Math.abs(r2(x.amount) - r2(SENT.amount)) > 0.009 ? ' (الموظّف كتب ' + money(SENT.amount) + ')' : '';
return [4, window.sb('PATCH', "/rest/v1/branch_transfers?id=eq.".concat(encodeURIComponent(SENT.id), "&status=eq.pending"), { status: 'received', type: x.type, kind: 'pos_sent', amount: r2(x.amount), confirmed_by: 'admin', settlement_id: rec_2.id,
note: (SENT.note ? SENT.note + ' · ' : '') + '✅ استلمتها الإدارة — ' + rec_2.settlement_no + diffNote }, { Prefer: 'return=representation' })];
case 1:
res = _b.sent();
if (!Array.isArray(res) || !res.length)
throw new Error('هالتحويل انأكّد من جهاز تاني');
Object.assign(SENT, res[0]);
posted_1.push(res[0]);
return [2];
case 2:
kindNote = { comm_box: 'عمولة الموظّف اندفعت من الصندوق', remit: 'سحب للصندوق الرئيسي', drawing: 'مسحوبات شخصية من الصندوق', emp_debt: 'الموظّف دفع الزيادة من جيبه — دين إلو' }[x.type] || x.type;
return [4, cashPost({ branch_key: S.branchKey, type: x.type, kind: x.kind || 'withdraw', status: 'received', amount: r2(x.amount),
note: tag_1(kindNote + ' — ' + rec_2.settlement_no), transfer_date: today(), confirmed_by: 'admin', settlement_id: rec_2.id, method: method_1 || null,
transfer_number: 'WD-' + rec_2.settlement_no + '-' + (posted_1.length + 1) })];
case 3:
t = _b.sent();
r0 = Array.isArray(t) ? t[0] : t;
if (r0) {
posted_1.push(r0);
(window.allTransfers = window.allTransfers || []).push(r0);
}
return [2];
}
});
}); };
_s.label = 15;
case 15:
_s.trys.push([15, 25, 26, 27]);
_c = __values(P.rows.filter(function (r) { return r.type === 'comm_box'; })), _e = _c.next();
_s.label = 16;
case 16:
if (!!_e.done) return [3, 24];
x = _e.value;
return [4, put(x)];
case 17:
_s.sent();
if (!aprIds_1.length) return [3, 23];
return [4, stampRows(aprIds_1, rec_2.id)];
case 18:
_s.sent();
_s.label = 19;
case 19:
_s.trys.push([19, 21, , 22]);
return [4, window.sb('PATCH', "/rest/v1/invoice_commissions?id=in.(".concat(aprIds_1.join(','), ")"), { paid_from: 'branch_box' }, { Prefer: 'return=minimal' })];
case 20:
_s.sent();
return [3, 22];
case 21:
e_40 = _s.sent();
m = 'العمولة انصرفت، بس ما انكتب إنها من صندوق النقطة — السبب: ' + (window.GMTApiErr ? GMTApiErr.say(e_40) : (e_40 && e_40.message || e_40));
try {
if (window.GMTBug && GMTBug.log)
GMTBug.log('error', m, { type: 'money_write' });
}
catch (_) { }
if (typeof window.showToast === 'function')
window.showToast('⚠️ ' + m, 'err');
return [3, 22];
case 22:
(window.allComm || []).forEach(function (c) { if (aprIds_1.map(String).includes(String(c.id))) {
c.paid = true;
c.settlement_id = rec_2.id;
c.paid_from = 'branch_box';
} });
_s.label = 23;
case 23:
_e = _c.next();
return [3, 16];
case 24: return [3, 27];
case 25:
e_41_1 = _s.sent();
e_41 = { error: e_41_1 };
return [3, 27];
case 26:
try {
if (_e && !_e.done && (_l = _c.return)) _l.call(_c);
}
finally { if (e_41) throw e_41.error; }
return [7];
case 27:
_s.trys.push([27, 32, 33, 34]);
_f = __values(P.rows.filter(function (r) { return r.type === 'remit' || r.type === 'drawing'; })), _g = _f.next();
_s.label = 28;
case 28:
if (!!_g.done) return [3, 31];
x = _g.value;
return [4, put(x)];
case 29:
_s.sent();
_s.label = 30;
case 30:
_g = _f.next();
return [3, 28];
case 31: return [3, 34];
case 32:
e_42_1 = _s.sent();
e_42 = { error: e_42_1 };
return [3, 34];
case 33:
try {
if (_g && !_g.done && (_m = _f.return)) _m.call(_f);
}
finally { if (e_42) throw e_42.error; }
return [7];
case 34:
_s.trys.push([34, 39, 40, 41]);
_j = __values(P.rows.filter(function (r) { return r.type === 'emp_debt'; })), _k = _j.next();
_s.label = 35;
case 35:
if (!!_k.done) return [3, 38];
x = _k.value;
return [4, put(x)];
case 36:
_s.sent();
_s.label = 37;
case 37:
_k = _j.next();
return [3, 35];
case 38: return [3, 41];
case 39:
e_43_1 = _s.sent();
e_43 = { error: e_43_1 };
return [3, 41];
case 40:
try {
if (_k && !_k.done && (_o = _j.return)) _o.call(_j);
}
finally { if (e_43) throw e_43.error; }
return [7];
case 41:
if (!(SENT && !sentUsed_1)) return [3, 43];
return [4, window.sb('PATCH', "/rest/v1/branch_transfers?id=eq.".concat(encodeURIComponent(SENT.id), "&status=eq.pending"), { status: 'cancelled', note: (SENT.note ? SENT.note + ' · ' : '') + '✗ ما وصل شي — ' + rec_2.settlement_no }, { Prefer: 'return=minimal' })];
case 42:
_s.sent();
SENT.status = 'cancelled';
_s.label = 43;
case 43: return [4, doneWd(rec_2.settlement_no)];
case 44:
_s.sent();
return [3, 48];
case 45:
e_44 = _s.sent();
return [4, say('تعذّر تكملة السحب' + (done.length ? ' (التسوية ' + done.join(' · ') + ' انسجّلت — راجعها قبل ما تعيد)' : '') + ':\n' + ((e_44 && e_44.message) || e_44))];
case 46:
_s.sent();
btn.disabled = false;
btn.textContent = '✅ سجّل السحب';
return [3, 48];
case 47:
S.busy = false;
return [7];
case 48: return [2];
}
});
}); };
return [2];
});
});
}
function paySingle(commId) {
return __awaiter(this, void 0, void 0, function () {
var c, d, rec, e_45;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
c = (window.allComm || []).find(function (x) { return String(x.id) === String(commId); });
if (!c)
return [2];
return [4, (window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); })('دفع عمولة هذه الفاتورة مفردةً؟\nالمبلغ: ' + money(c.amount) + '\n(تُختم فلا تدخل أي تسوية لاحقة)')];
case 1:
if (!(_b.sent()))
return [2];
if (S.busy)
return [2];
S.busy = true;
_b.label = 2;
case 2:
_b.trys.push([2, 6, 8, 9]);
d = S.data;
return [4, nextNo({
branch_key: S.branchKey, cashier_name: c.cashier_name || S.cashier || null, kind: 'single',
period_from: S.from, period_to: S.to,
comm_total: Number(c.amount) || 0, paid_amount: Number(c.amount) || 0, withdraw_amount: 0,
cash_before: d.cashBox, cash_after: d.cashBox,
owed_after: Math.max(0, d.owed - (Number(c.amount) || 0)), invoice_count: 1,
note: 'دفع عمولة فاتورة مفردة', created_by: 'admin',
})];
case 3:
rec = _b.sent();
return [4, stampRows([c.id], rec.id)];
case 4:
_b.sent();
c.paid = true;
c.settlement_id = rec.id;
return [4, say('✅ دُفعت العمولة — ' + rec.settlement_no)];
case 5:
_b.sent();
render();
return [3, 9];
case 6:
e_45 = _b.sent();
return [4, say('تعذّر الدفع: ' + e_45.message)];
case 7:
_b.sent();
return [3, 9];
case 8:
S.busy = false;
return [7];
case 9: return [2];
}
});
});
}
function dialog(html) {
(function (old) { if (old) {
if (old._gmtClose)
old._gmtClose();
else
old.remove();
} })(document.getElementById('st-dlg'));
var _gmtM_SH_D04o_2 = GMTModal.open({ bare: true, dismissible: false, id: 'st-dlg' });
var d = _gmtM_SH_D04o_2.el;
d.id = 'st-dlg';
d.setAttribute('data-gmt-modal', '');
d._gmtClose = function () { _gmtM_SH_D04o_2.close(); };
_gmtM_SH_D04o_2.body.innerHTML = "<div style=\"background:#fff;border-radius:16px;padding:16px;max-width:420px;width:100%;margin:auto;\">".concat(html, "</div>");
}
function stampPay(commIds, branchKey, amount, kind, note) {
return __awaiter(this, void 0, void 0, function () {
var ids, d, first, rec;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
ids = (commIds || []).filter(Boolean);
if (!ids.length)
return [2, null];
d = compute(branchKey, '', S.from, S.to);
first = (window.allComm || []).find(function (c) { return String(c.id) === String(ids[0]); });
return [4, nextNo({
branch_key: branchKey, cashier_name: (first && first.cashier_name) || null,
kind: kind || 'single', period_from: S.from, period_to: S.to,
comm_total: Number(amount) || 0, paid_amount: Number(amount) || 0, withdraw_amount: 0,
cash_before: d.cashBox, cash_after: d.cashBox,
owed_after: Math.max(0, d.owed - (Number(amount) || 0)),
invoice_count: new Set(ids.map(function (id) { return (((window.allComm || []).find(function (c) { return String(c.id) === String(id); }) || {}).invoice_id) || ('r' + id); })).size,
note: note || null, created_by: 'admin',
})];
case 1:
rec = _b.sent();
return [4, stampRows(ids, rec.id)];
case 2:
_b.sent();
(window.allComm || []).forEach(function (c) { if (ids.map(String).includes(String(c.id))) {
c.paid = true;
c.settlement_id = rec.id;
} });
if (document.getElementById('settl-ov'))
render();
return [2, rec];
}
});
});
}
function statementRows(branchKey, cashier) {
return statementCore({ invoices: (window.allInvoices || []).filter(function (i) { return i.branch_key === branchKey; }),
branchKey: branchKey, comms: (window.allComm || []).filter(function (c) { return c.branch_key === branchKey; }), transfers: (window.allTransfers || []).filter(function (t) { return t.branch_key === branchKey; }), cashier: cashier });
}
var STMT_TN = { wd: '📤 سحب للإدارة', back: '📥 رجّعته الإدارة للصندوق', drawing: '👤 مسحوبات شخصية', comm: '💜 عمولة قبضها الموظّف من الصندوق', collection: '💵 تحصيل دين', expense: '🧾 مصروف', fix: '↩️ تصحيح', other: '± حركة' };
var cleanNote = function (n) { return String(n || '').replace(/\(?\b[AB]\d{3,4}\b\)?/g, '').replace(/المالك\s*:?/g, '').replace(/⟲\s*معكوس/g, '').replace(/\bCASH-[\w-]+/g, '').replace(/«[^»]*»/g, '').replace(/\s*[·—-]\s*(?=[·—]|$)/g, '').replace(/\s{2,}/g, ' ').trim().slice(0, 60); };
var invShort = function (n) { n = String(n || ''); var h = n.lastIndexOf('#'); return h >= 0 ? n.slice(h).replace(/-[A-Z0-9]{6,}$/, '') : n; };
function statementCore(D) {
D = D || {};
var cashier = D.cashier || '';
var byC = function (c) { return !cashier || (c.cashier_name || '') === cashier; };
var invs = D.invoices || [];
var invNo = {};
invs.forEach(function (i) { invNo[String(i.id)] = i.inv_number || ''; });
var trans = D.transfers || [];
var boxBySt = {};
trans.forEach(function (t) { if (t.settlement_id != null && t.status !== 'cancelled' && window.GMTCash && GMTCash.kindOf(t) === 'comm_box')
boxBySt[String(t.settlement_id)] = true; });
var comms = (D.comms || []).filter(function (c) { return byC(c) && !c.zeroed; });
var C = [], pend = [];
comms.forEach(function (c) {
if (c.approved && c.awaiting_collection)
pend.push({ at: String(c.created_at || ''), t: '⏳ عمولة فاتورة ' + invShort(invNo[String(c.invoice_id)]) + ' بانتظار التحصيل', v: Number(c.amount) || 0, inv: String(c.invoice_id) });
if (!c.approved || c.awaiting_collection)
return;
C.push({ at: String(c.approved_at || c.created_at || ''), t: 'عمولة فاتورة ' + invShort(invNo[String(c.invoice_id)]) + (Number(c.amount) < 0 ? ' (مرتجع)' : ''), plus: Number(c.amount) || 0, minus: 0 });
});
var paid = {};
comms.filter(function (c) { return c.paid && c.approved; }).forEach(function (c) { var k = String(c.settlement_id || 'x'); (paid[k] = paid[k] || { at: String(c.paid_at || ''), sum: 0, st: c.settlement_id }); paid[k].sum += Number(c.amount) || 0; });
Object.values(paid).forEach(function (p) { if (Math.abs(p.sum) < 0.005)
return; C.push({ at: p.at, t: (boxBySt[String(p.st)] ? '💵 قبضها من الصندوق' : '👤 اندفعتله (من جيب الإدارة)') + (p.st ? ' — GMT-S-' + String(p.st).padStart(5, '0') : ''), plus: 0, minus: r2(p.sum) }); });
C.sort(function (a, b) { return a.at.localeCompare(b.at); });
var rc = 0;
C.forEach(function (x) { rc = r2(rc + x.plus - x.minus); x.bal = rc; });
var B = [];
invs.forEach(function (i) {
if (String(i.customer_name || '').startsWith('[تدريب]'))
return;
var v = r2(window.GMTCash ? GMTCash.invCash(i) - (Number(i.paid_external) || 0) : Number(i.total) || 0);
if (!v)
return;
var ref = Number(i.total) < 0 || i.is_refund || String(i.sale_type || '').includes('مرتجع');
B.push({ id: 'i' + i.id, src: 'inv', inv: String(i.id), nm: i.customer_name || '', by: i.cashier_name || '', ext: r2(i.paid_external), total: Number(i.total) || 0, st: i.sale_type || '', at: String(i.created_at || ''), cat: ref ? 'refund' : 'sale', t: (ref ? '↩️ مرتجع ' : '🧾 مبيع ') + invShort(i.inv_number) + (i.sale_type && !ref ? ' · ' + i.sale_type : '') + (Number(i.total) && Math.abs(Number(i.total) - v) > 0.009 && !ref ? ' (من ' + Number(i.total).toFixed(2) + ')' : ''), full: i.inv_number || '', eff: v, inv: i.id });
});
var byId = {};
trans.forEach(function (t) { if (t.id != null)
byId[t.id] = t; });
var revOf = function (t) { return t.reversed_of ? String(t.reversed_of) : (t.type === 'reversal' ? String((/^reversal:(.+)$/.exec(String(t.kind || '')) || [])[1] || '') : ''); };
var revd = {};
trans.forEach(function (t) { var o = t.status !== 'cancelled' && revOf(t); if (o)
revd[o] = String(t.id); });
var revBy = function (t) { var id = String(t.id); if (revd[id])
return revd[id]; var k = Object.keys(revd).find(function (x) { return x.length >= 8 && x.length < id.length && id.startsWith(x); }); return k ? revd[k] : ''; };
var isFix = function (t) { return t.type === 'reversal' || !!t.reversed_of || !!revBy(t); };
var isBack = function (t) { return t.type === 'reversal' && t.method === 'cash_back' && t.status !== 'cancelled'; };
var backAt = {};
trans.filter(isBack).forEach(function (t) { backAt[revOf(t)] = String(t.created_at || t.transfer_date || ''); });
var CAT = { remit: 'wd', drawing: 'drawing', comm_box: 'comm', kasr: 'other', emp_debt: 'other', collection: 'collection', expense: 'expense', reversal: 'fix' };
var TN = STMT_TN;
trans.filter(function (t) { return t.status !== 'cancelled'; }).forEach(function (t) {
var eff = window.GMTCash ? GMTCash.effect(t, byId) : -(Number(t.amount) || 0);
if (!eff)
return;
var k = window.GMTCash ? GMTCash.kindOf(t) : t.type;
var back = isBack(t), was = backAt[String(t.id)] || '', base = back ? 'back' : CAT[k] || 'other', cat = back || was ? base : isFix(t) ? 'fix' : base;
var st = t.settlement_id != null ? ' — GMT-S-' + String(t.settlement_id).padStart(5, '0') : '';
var row = { id: 't' + t.id, src: 'tr', base: base, k: k, pair: base === 'fix' ? revOf(t) : revBy(t), sent: t.kind === 'pos_sent', status: t.status || '', back: was, method: back ? '' : t.method || '', by: t.sent_by || '', no: t.settlement_id != null ? 'GMT-S-' + String(t.settlement_id).padStart(5, '0') : '', at: String(t.created_at || t.transfer_date || ''), cat: cat, t: TN[cat] + (cat === 'other' ? ' (' + k + ')' : '') + (t.status === 'pending' && t.kind === 'pos_sent' ? ' (بالطريق)' : '') + st + (t.method ? ' · ' + t.method : ''), note: cleanNote(t.note), eff: r2(eff) };
B.push(row);
if (t.status === 'pending' && t.kind === 'pos_sent')
pend.push({ at: row.at, t: '🚚 ' + row.t, v: row.eff });
});
var colBy = {};
trans.forEach(function (t) {
if (t.status === 'cancelled' || isFix(t) || (window.GMTCash ? GMTCash.kindOf(t) : t.type) !== 'collection')
return;
var k = String(t.invoice_id || (/invoice_id=([\w-]+)/.exec(String(t.note || '')) || [])[1] || '');
if (k)
colBy[k] = r2((colBy[k] || 0) + Math.abs(Number(t.amount) || 0));
});
var sales = invs.filter(function (i) { return Number(i.total) > 0 && !i.is_refund && !String(i.sale_type || '').includes('مرتجع') && !String(i.customer_name || '').startsWith('[تدريب]'); }).map(function (i) {
var tot = r2(i.total), has = i.remaining_amount != null && i.remaining_amount !== '', paid = /^(paid|مدفوعة)$/.test(String(i.payment_status || ''));
var left = window.GMTCash ? tot - GMTCash.invCash(i) : has ? Number(i.remaining_amount) || 0 : paid ? 0 : tot - (Number(i.paid_amount) || 0);
var rem = Math.min(tot, Math.max(0, r2(left - (colBy[String(i.id)] || 0))));
return { id: String(i.id), at: String(i.created_at || ''), no: invShort(i.inv_number), name: i.customer_name || '', ship: /شحن/.test(String(i.sale_type || '')), tot: tot, rem: rem, got: r2(tot - rem) };
});
B.sort(function (a, b) { return a.at.localeCompare(b.at); });
var rb = 0;
B.forEach(function (x) { rb = r2(rb + x.eff); x.bal = rb; });
var V = trans.filter(function (t) { return t.status === 'cancelled'; }).map(function (t) { return ({ id: 't' + t.id, src: 'tr', cat: 'void', base: CAT[t.type] || 'other', k: t.type, sent: t.kind === 'pos_sent', status: 'cancelled', method: t.method || '', by: t.sent_by || '', at: String(t.created_at || t.transfer_date || ''), note: cleanNote(t.note), eff: 0, amount: r2(t.amount) }); });
var X = window.GMTCash ? GMTCash.expected(invs, trans) : null;
var months = __spreadArray([], __read(new Set(B.map(function (x) { return damDay(x.at).slice(0, 7); }).concat(C.map(function (x) { return damDay(x.at).slice(0, 7); })).filter(Boolean))), false).sort().reverse();
return { C: C, B: B, V: V, sales: sales, expected: X ? r2(X.balance) : null, inTransit: X ? r2(X.inTransit) : 0, pend: pend, months: months, owed: rc, box: rb, net: r2(rb - rc), cashier: cashier, branchKey: D.branchKey || '', G: (D.goods || []).slice().sort(function (x, y) { return String(x.at).localeCompare(String(y.at)); }) };
}
var today10 = function () { return (window.GMTClock ? GMTClock.today() : new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)); };
var weekOf = function (day) { var d = new Date(String(day).slice(0, 10) + 'T00:00:00Z'); if (isNaN(d))
return ''; d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() - 4 + 7) % 7)); return 'W:' + d.toISOString().slice(0, 10); };
var damDay = function (x) { var t = new Date(x); return isNaN(t) ? String(x || '').slice(0, 10) : new Date(t.getTime() + DAM_MS).toISOString().slice(0, 10); };
var perRange = function (k) {
k = String(k || '');
if (k === 'ALL')
return ['', '9999'];
if (k.startsWith('D:'))
return [k.slice(2), k.slice(2) + '~'];
if (k.startsWith('W:')) {
var f = k.slice(2), d = new Date(f + 'T00:00:00Z');
d.setUTCDate(d.getUTCDate() + 7);
return [f, d.toISOString().slice(0, 10)];
}
var _b = __read(k.split('-').map(Number), 2), y = _b[0], m = _b[1];
return [k + '-01', (m === 12 ? (y + 1) + '-01' : y + '-' + String(m + 1).padStart(2, '0')) + '-01'];
};
function statementMonth(R, key) {
var _b = __read(perRange(key), 2), f = _b[0], t = _b[1], d = function (x) { return damDay(x.at); };
var inM = function (x) { return d(x) >= f && d(x) < t; }, before = function (x) { return d(x) < f; };
var lastBal = function (arr) { var v = 0; arr.forEach(function (x) { if (before(x))
v = x.bal; }); return v; };
var here = {};
R.B.forEach(function (x) { if (x.src === 'tr' && inM(x))
here[x.id.slice(1)] = 1; });
var pairIn = function (x) { return !!here[x.pair] || Object.keys(here).some(function (k) { return x.pair.length >= 8 && k.startsWith(x.pair); }); };
var B = R.B.filter(inM).map(function (x) { return (x.cat !== 'fix' || (x.pair && pairIn(x))) ? x : Object.assign({}, x, x.base === 'fix' ? { loose: true } : { cat: x.base, t: x.t.replace('↩️ تصحيح', STMT_TN[x.base] || '± حركة') }); });
var C = R.C.filter(inM);
var looseFix = B.filter(function (x) { return x.loose; }), prevFix = { n: looseFix.length, sum: r2(looseFix.reduce(function (s, x) { return s + x.eff; }, 0)) };
var flow = B.filter(function (x) { return x.cat !== 'fix'; }), inSum = r2(flow.reduce(function (s, x) { return s + Math.max(0, x.eff); }, 0)), outSum = r2(flow.reduce(function (s, x) { return s - Math.min(0, x.eff); }, 0));
var open = lastBal(R.B), copen = lastBal(R.C);
var cats = {};
B.forEach(function (x) { var c = cats[x.cat] = cats[x.cat] || { sum: 0, n: 0 }; c.sum = r2(c.sum + x.eff); c.n++; });
var close = r2(open + B.reduce(function (s, x) { return s + x.eff; }, 0));
var cin = r2(C.reduce(function (s, x) { return s + x.plus; }, 0)), cout = r2(C.reduce(function (s, x) { return s + x.minus; }, 0));
var pend = (R.pend || []).filter(function (x) { return d(x) < t; });
var Gs = R.G || [], gk = { in: [0, 0], sale: [0, 0], ref: [0, 0], out: [0, 0] };
var gOpenQ = 0, gOpenV = 0, gCloseQ = 0, gCloseV = 0;
Gs.forEach(function (x) { var dd = d(x); if (dd >= t)
return; gCloseQ += x.q; gCloseV += x.v; if (dd < f) {
gOpenQ += x.q;
gOpenV += x.v;
}
else {
var g = gk[x.k] || (gk[x.k] = [0, 0]);
g[0] += x.q;
g[1] += x.v;
} });
var goods = { rows: Gs.filter(function (x) { return d(x) >= f && d(x) < t; }), k: gk, openQ: gOpenQ, openV: r2(gOpenV), closeQ: gCloseQ, closeV: r2(gCloseV), has: Gs.length > 0 };
var sl = (R.sales || []).filter(inM), sold = { n: sl.length, tot: r2(sl.reduce(function (a, x) { return a + x.tot; }, 0)), got: r2(sl.reduce(function (a, x) { return a + x.got; }, 0)), rem: r2(sl.reduce(function (a, x) { return a + x.rem; }, 0)), remN: sl.filter(function (x) { return x.rem > 0.004; }).length };
return { ym: key, from: f, to: t, goods: goods, sold: sold, B: B, C: C, V: (R.V || []).filter(inM), prevFix: prevFix, inSum: inSum, outSum: outSum, open: open, close: close, cats: cats, copen: copen, cin: cin, cout: cout, cclose: r2(copen + cin - cout), net: r2(close - r2(copen + cin - cout)), pend: pend };
}
var MONTHS_AR = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];
var dm = function (x) { return x.slice(8, 10) + '/' + x.slice(5, 7); };
var monthName = function (k) {
k = String(k || '');
if (k === 'ALL')
return 'كلّ الحركات';
if (k.startsWith('D:'))
return k === 'D:' + damDay(Date.now()) ? 'اليوم' : dm(k.slice(2));
if (k.startsWith('W:')) {
var _b = __read(perRange(k), 2), f = _b[0], t = _b[1], e = new Date(t + 'T00:00:00Z');
e.setUTCDate(e.getUTCDate() - 1);
return 'أسبوع خميس ' + dm(f) + ' ← أربعاء ' + dm(e.toISOString().slice(0, 10));
}
var _c = __read(k.split('-'), 2), y = _c[0], m = _c[1];
return (MONTHS_AR[+m - 1] || k) + ' ' + y;
};
var thisMonth = function () { return weekOf(today10()); };
var DRIFT = { opening: 'رصيد الافتتاح', sales: 'المبيع النقدي', invoices: 'عدد الفواتير', commissions: 'العمولات', commBox: 'عمولة من الصندوق', sent: 'المحوَّل للإدارة', expenses: 'المصاريف', other: 'كسور وتحصيل', reversals: 'التصحيحات', closing: 'رصيد الإقفال' };
function closeDrift(branchKey, row) {
if (!row || !row.period_from || !row.period_to)
return null;
var sn = row.snapshot;
if (typeof sn === 'string') {
try {
sn = JSON.parse(sn);
}
catch (_) {
sn = null;
}
}
var num = function (v) { return (v == null || v === '' ? undefined : Number(v)); };
var was = (sn && sn.summary) || { opening: num(row.cash_before), closing: num(row.cash_after), sent: num(row.withdraw_amount), commBox: num(row.paid_amount), commissions: num(row.comm_total), invoices: num(row.invoice_count) };
var from = String(row.period_from).slice(0, 10), to = String(row.period_to).slice(0, 10);
var now = periodSummary(branchKey, from, to);
var all = (window.allComm || []).filter(function (c) { return c.branch_key === branchKey && !c.zeroed; });
var inP = function (c) { var v = String(c.created_at || ''); return v >= damStart(from) && v < damStart(addDay(to, 1)); };
var ids = new Set(all.filter(inP).map(function (c) { return String(c.id); }));
var extra = 0, again = true;
while (again) {
again = false;
all.forEach(function (c) { if (ids.has(String(c.id)))
return; var m = /^split:([^:]+):/.exec(String(c.origin_key || '')); if (m && ids.has(m[1])) {
ids.add(String(c.id));
extra += Number(c.amount) || 0;
again = true;
} });
}
now.commissions = r2(now.commissions + extra);
var diffs = Object.keys(DRIFT).filter(function (k) { return was[k] != null && isFinite(was[k]) && Math.abs(r2(now[k]) - r2(was[k])) > 0.009; }).map(function (k) { return ({ k: k, label: DRIFT[k], was: r2(was[k]), now: r2(now[k]) }); });
return { drift: diffs.length > 0, diffs: diffs, was: was, now: now, from: from, to: to, kind: row.kind, no: row.settlement_no || '', at: row.created_at || '' };
}
var driftVal = function (d, v) { return d.k === 'invoices' ? String(v) : money(v); };
var driftHtml = function (D) { return !D || !D.drift ? '' : "<div data-close-drift style=\"background:#fff7ed;border:1.5px solid #fdba74;color:#9a3412;border-radius:10px;padding:7px 10px;margin-top:5px;font-size:11.5px;font-weight:800;line-height:1.8;\">\u26A0\uFE0F \u0641\u064A \u062A\u0639\u062F\u064A\u0644 \u062E\u0644\u0641\u064A \u0628\u0639\u062F \u0627\u0644\u0642\u0641\u0644<div style=\"font-weight:700;\">".concat(D.diffs.map(function (d) { return esc(d.label) + ': كان <b dir="ltr">' + driftVal(d, d.was) + '</b> وصار <b dir="ltr">' + driftVal(d, d.now) + '</b>'; }).join('<br>'), "</div></div>"); };
function closeBadge(R, ym, opt) {
if (opt.self || !R.branchKey || !Array.isArray(opt.closes))
return '';
var _b = __read(perRange(ym), 2), f = _b[0], t = _b[1];
if (!String(ym).startsWith('W:'))
return '';
var row = opt.closes.find(function (r) { return r.kind === 'week_close' && String(r.period_from || '').slice(0, 10) >= f && String(r.period_to || '').slice(0, 10) < t; });
if (!row)
return '';
var D = null;
try {
D = closeDrift(R.branchKey, row);
}
catch (_) { }
return "<div data-stmt-closed style=\"border:1.5px solid #fed7aa;background:#fffbeb;border-radius:12px;padding:8px 10px;margin-bottom:8px;font-size:12px;font-weight:900;color:#9a3412;\">\uD83D\uDDD3\uFE0F \u0623\u0633\u0628\u0648\u0639 \u0645\u0642\u0641\u0651\u0644 \u2014 ".concat(esc(row.settlement_no || ''), " \u00B7 ").concat(esc(String(row.created_at || '').slice(0, 10))).concat(D ? " \u00B7 \u0623\u0648\u0651\u0644\u0647 <b dir=\"ltr\">".concat(money(D.was.opening), "</b> \u00B7 \u0622\u062E\u0631\u0647 <b dir=\"ltr\">").concat(money(D.was.closing), "</b>") + (D.drift ? driftHtml(D) : ' · ✅ مطابق للقطة') : '', "</div>");
}
var prevFixLine = function (M, f) { return !M.prevFix.n ? '' : "<div data-stmt-prevfix style=\"display:flex;justify-content:space-between;align-items:center;background:#f1f5f9;color:#475569;border-radius:10px;padding:7px 10px;margin:3px 0;font-weight:900;\"><span>\u00B1 \u062A\u0635\u062D\u064A\u062D\u0627\u062A ".concat(String(M.ym).startsWith('W:') ? 'أسابيع' : 'أشهر', " \u0633\u0627\u0628\u0642\u0629 <small style=\"opacity:.7\">(").concat(M.prevFix.n, ")</small></span><b dir=\"ltr\">").concat((f || money)(M.prevFix.sum), "</b></div>"); };
var cashier0 = function (R) { return R.cashier ? 'الموظّف ' + esc(R.cashier) : 'الموظّفين'; };
var IN_C = '#047857', OUT_C = '#b91c1c', IN_BG = '#ecfdf5', OUT_BG = '#fef2f2', MUT = '#475569';
var noEmo = function (h) { return String(h).replace(/(?:(?:[\xA9\xAE\u203C\u2049\u2122\u2139\u2194-\u2199\u21A9\u21AA\u231A\u231B\u2328\u23CF\u23E9-\u23F3\u23F8-\u23FA\u24C2\u25AA\u25AB\u25B6\u25C0\u25FB-\u25FE\u2600-\u2604\u260E\u2611\u2614\u2615\u2618\u261D\u2620\u2622\u2623\u2626\u262A\u262E\u262F\u2638-\u263A\u2640\u2642\u2648-\u2653\u265F\u2660\u2663\u2665\u2666\u2668\u267B\u267E\u267F\u2692-\u2697\u2699\u269B\u269C\u26A0\u26A1\u26A7\u26AA\u26AB\u26B0\u26B1\u26BD\u26BE\u26C4\u26C5\u26C8\u26CE\u26CF\u26D1\u26D3\u26D4\u26E9\u26EA\u26F0-\u26F5\u26F7-\u26FA\u26FD\u2702\u2705\u2708-\u270D\u270F\u2712\u2714\u2716\u271D\u2721\u2728\u2733\u2734\u2744\u2747\u274C\u274E\u2753-\u2755\u2757\u2763\u2764\u2795-\u2797\u27A1\u27B0\u27BF\u2934\u2935\u2B05-\u2B07\u2B1B\u2B1C\u2B50\u2B55\u3030\u303D\u3297\u3299]|\uD83C[\uDC04\uDC2C-\uDC2F\uDC94-\uDC9F\uDCAF\uDCB0\uDCC0\uDCCF\uDCD0\uDCF6-\uDCFF\uDD70\uDD71\uDD7E\uDD7F\uDD8E\uDD91-\uDD9A\uDDAF-\uDDE5\uDE01-\uDE0F\uDE1A\uDE2F\uDE32-\uDE3A\uDE3C-\uDE3F\uDE49-\uDE5F\uDE66-\uDF21\uDF24-\uDF93\uDF96\uDF97\uDF99-\uDF9B\uDF9E-\uDFF0\uDFF3-\uDFF5\uDFF7-\uDFFA]|\uD83D[\uDC00-\uDCFD\uDCFF-\uDD3D\uDD49-\uDD4E\uDD50-\uDD67\uDD6F\uDD70\uDD73-\uDD7A\uDD87\uDD8A-\uDD8D\uDD90\uDD95\uDD96\uDDA4\uDDA5\uDDA8\uDDB1\uDDB2\uDDBC\uDDC2-\uDDC4\uDDD1-\uDDD3\uDDDC-\uDDDE\uDDE1\uDDE3\uDDE8\uDDEF\uDDF3\uDDFA-\uDE4F\uDE80-\uDEC5\uDECB-\uDED2\uDED5-\uDEE5\uDEE9\uDEEB-\uDEF0\uDEF3-\uDEFF\uDFDC-\uDFF0]|\uD83E[\uDC0C-\uDC0F\uDC48-\uDC4F\uDC5A-\uDC5F\uDC88-\uDC8F\uDCAE\uDCAF\uDCBC-\uDCBF\uDCC2-\uDCCF\uDCD9-\uDCFF\uDD0C-\uDD3A\uDD3C-\uDD45\uDD47-\uDDFF\uDE58-\uDE5F\uDE6E-\uDEFF]|\uD83F[\uDC00-\uDFFD])|(?:\uD83C[\uDDE6-\uDDFF]))[\u200D\uFE0E\uFE0F]*[\t-\r \xA0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]?/g, ''); };
var arw = function (inn, sz, c) { return "<svg data-arw=\"".concat(inn ? 'in' : 'out', "\" aria-hidden=\"true\" width=\"").concat(sz, "\" height=\"").concat(sz, "\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"").concat(c || (inn ? IN_C : OUT_C), "\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"flex:0 0 auto;vertical-align:middle;\"><path d=\"").concat(inn ? 'M12 4v15M5 12l7 7 7-7' : 'M12 20V5M5 12l7-7 7 7', "\"/></svg>"); };
var flowTot = function (v, F) { return (v > 0.004 ? '+' : v < -0.004 ? '−' : '') + F(Math.abs(v)); };
function boxWord(v, self) {
if (self === 'paper')
return v > 0.004 ? ['بصندوق النقطة', v, '#0f172a'] : v < -0.004 ? ['للنقطة عند الإدارة', -v, OUT_C] : ['الصندوق صفر', 0, MUT];
return v > 0.004 ? [self ? 'معك بالصندوق' : 'بصندوق النقطة', v, '#0f172a'] : v < -0.004 ? [self ? 'إلك عند الإدارة' : 'للنقطة عندك', -v, self ? IN_C : OUT_C] : ['الصندوق صفر', 0, MUT];
}
var balTxt = function (v, self, F) { var w = boxWord(r2(v), self); return w[1] ? "".concat(w[0], " <b dir=\"ltr\">").concat(F(w[1]), "</b>") : w[0]; };
function heroUI(R, mode, F, extra) {
var paper = mode === 'paper', self = mode === true;
var net = r2(R.net), pay = net > 0.004, get = net < -0.004, bad = self ? pay : get;
var c = !pay && !get ? IN_C : bad ? OUT_C : IN_C, bg = c === OUT_C ? OUT_BG : IN_BG;
var t = !pay && !get ? 'خالصين — ما في شي على حدا' : paper ? (pay ? 'على النقطة تسلّم للإدارة' : 'للنقطة عند الإدارة') : self ? (pay ? 'عليك تسلّم للإدارة' : 'إلك عند الإدارة') : (pay ? 'إلك عند النقطة' : 'للنقطة عندك');
var who = paper ? ['النقطة', 'الإدارة'] : self ? ['أنت', 'الإدارة'] : ['النقطة', 'أنت'], from = pay ? who[0] : who[1], to = pay ? who[1] : who[0];
var pill = function (x) { return "<span style=\"background:#fff;border:1.5px solid ".concat(c, "55;border-radius:99px;padding:5px 14px;font-size:13px;font-weight:900;color:#0f172a;\">").concat(x, "</span>"); };
var box = r2(R.box), owed = r2(R.owed);
var why = function (txt, v, his, attr) {
var mine = self ? his : !his, cc = mine ? IN_C : OUT_C;
return "<div style=\"display:flex;align-items:center;gap:8px;padding:7px 2px;text-align:right;\"><span style=\"flex:1;font-size:12.5px;font-weight:800;color:#334155;\">".concat(txt, "</span><small style=\"font-weight:900;color:").concat(cc, ";\">").concat(paper ? (his ? 'للنقطة' : 'للإدارة') : mine ? 'إلك' : self ? 'عليك' : 'للنقطة', "</small><b").concat(attr || '', " dir=\"ltr\" style=\"font-size:15px;color:").concat(cc, ";\">").concat(F(Math.abs(v)), "</b></div>");
};
var L = [];
if (box > 0.004)
L.push(why(self ? 'كاش الإدارة الموجود معك بالصندوق' : 'كاش الإدارة الموجود بصندوق النقطة', box, false, ' data-cash-bal'));
else if (box < -0.004)
L.push(why(self || paper ? 'الإدارة سحبت من الصندوق أكتر من اللي كان فيه' : 'سحبت من صندوق النقطة أكتر من اللي كان فيه', box, true, ' data-cash-bal'));
else
L.push('<div style="display:flex;gap:8px;padding:7px 2px;font-size:12.5px;font-weight:800;color:#334155;"><span style="flex:1;text-align:right;">الصندوق</span><b data-cash-bal dir="ltr">' + F(0) + '</b></div>');
if (owed > 0.004)
L.push(why(self ? 'ربحك (العمولة) اللي لسّا ما قبضته' : 'عمولة الموظّف اللي لسّا ما قبضها', owed, true, ' data-cash-owed'));
else if (owed < -0.004)
L.push(why(self ? 'ربح قبضته ورجعت بيعته' : 'عمولة قبضها الموظّف ورجعت بيعتها', owed, false, ' data-cash-owed'));
return "<div data-cash-hero style=\"background:".concat(bg, ";border:2px solid ").concat(c, "33;border-radius:18px;padding:12px 14px;text-align:center;\">\n        ").concat(extra || '', "<div style=\"font-size:16px;font-weight:900;color:").concat(c, ";\">").concat(t, "</div>\n        <div data-hero-net style=\"font-size:36px;font-weight:900;line-height:1.3;color:").concat(c, ";\" dir=\"ltr\">").concat(F(Math.abs(net)), "</div>\n        ").concat(pay || get ? "<div data-hero-way style=\"display:flex;justify-content:center;align-items:center;gap:8px;margin:2px 0 10px;\">".concat(pill(from), "<svg aria-label=\"\u0628\u064A\u062F\u0641\u0639 \u0644\u0640\" width=\"46\" height=\"16\" viewBox=\"0 0 46 16\" fill=\"none\" stroke=\"").concat(c, "\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M44 8H4M10 2 4 8l6 6\"/></svg>").concat(pill(to), "</div>") : '', "\n        <div style=\"background:#fff;border-radius:12px;padding:2px 10px;\">").concat(L.join('<div style="border-top:1px solid #eef2f7;"></div>'), "</div>\n      </div>");
}
var FLOW_L = { sale: 'مبيعات', collection: 'تحصيل شحن وديون', back: 'رجّعت الإدارة', refund: 'مرتجعات', comm: 'عمولة من الصندوق', wd: 'للإدارة', expense: 'مصاريف', drawing: 'سحب المالك الشخصي', other: 'فروقات' };
function flowUI(M, self, F, fil, A, isNow, per) {
var side = function (inn) {
var g = {};
M.B.forEach(function (x) { if (x.cat === 'fix' || (inn ? x.eff <= 0 : x.eff >= 0))
return; var c = g[x.cat] = g[x.cat] || { n: 0, v: 0, w: 0 }; c.n++; c.v = r2(c.v + Math.abs(x.eff)); if (x.sent && x.status === 'pending')
c.w = r2(c.w + Math.abs(x.eff)); });
var c = inn ? IN_C : OUT_C, sum = inn ? M.inSum : M.outSum;
var L = Object.keys(FLOW_L).filter(function (k) { return g[k]; }).map(function (k) {
var lbl = FLOW_L[k];
var body = "<span style=\"display:block;font-size:12px;font-weight:800;color:#334155;line-height:1.5;\">".concat(lbl, " <small style=\"color:").concat(MUT, ";\">(").concat(g[k].n, ")</small></span><b dir=\"ltr\" style=\"font-size:14px;color:").concat(self === 'paper' ? c : TONE[toneKey(k, self, inn ? 1 : -1)][0], ";\">").concat(F(g[k].v), "</b>").concat(g[k].w > 0.004 ? "<small style=\"display:block;color:#b45309;font-weight:800;\">\u0645\u0646\u0647\u0627 \u0628\u0627\u0644\u0637\u0631\u064A\u0642 <span dir=\"ltr\">".concat(F(g[k].w), "</span></small>") : '');
var st = "display:block;width:100%;box-sizing:border-box;text-align:right;border-radius:10px;padding:6px 9px;margin-top:6px;background:#fff;border:1.5px solid ".concat(fil === k ? c : 'transparent', ";font:inherit;");
return A ? "<button type=\"button\" data-".concat(A, "-cat=\"").concat(k, "\" aria-pressed=\"").concat(fil === k, "\" style=\"").concat(st, "cursor:pointer;min-height:44px;\">").concat(body, "</button>") : "<div style=\"".concat(st, "\">").concat(body, "</div>");
}).join('');
return "<div ".concat(inn ? 'data-cash-in' : 'data-cash-out', " style=\"background:").concat(inn ? IN_BG : OUT_BG, ";border-radius:14px;padding:10px;min-width:0;\"><div style=\"display:flex;align-items:center;justify-content:center;gap:5px;font-size:14px;font-weight:900;color:").concat(c, ";\">").concat(arw(inn, 18)).concat(inn ? 'داخل' : 'طالع', "</div><div style=\"text-align:center;font-size:20px;font-weight:900;color:").concat(c, ";\" dir=\"ltr\">").concat(F(sum), "</div>").concat(L, "</div>");
};
var bar = function (l, v, big) { return "<div style=\"display:flex;justify-content:space-between;align-items:center;gap:8px;background:".concat(big ? '#0f172a' : '#f1f5f9', ";color:").concat(big ? '#fff' : '#334155', ";border-radius:12px;padding:10px 12px;font-size:").concat(big ? 14 : 12.5, "px;font-weight:900;\"><span>").concat(l, "</span><span>").concat(balTxt(v, self, F), "</span></div>"); };
var fixSum = M.cats.fix ? M.cats.fix.sum : 0;
return "<div data-cash-eq style=\"display:grid;gap:8px;\">".concat(per ? bar('أوّل ' + per, M.open) : '', "\n        <div style=\"display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:start;\">").concat(side(true)).concat(side(false), "</div>\n        ").concat(Math.abs(fixSum) > 0.004 ? "<div style=\"font-size:12px;color:".concat(MUT, ";text-align:center;\">\u062A\u0635\u062D\u064A\u062D \u062D\u0631\u0643\u0627\u062A \u063A\u0644\u0637 <b dir=\"ltr\">").concat(flowTot(fixSum, F), "</b></div>") : '', "\n        ").concat(bar(isNow ? 'هلّق' : 'آخر ' + (per || 'الفترة'), M.close, true), "</div>");
}
function stepsRows(M) {
var bal = r2(M.open);
var L = [];
M.B.forEach(function (x) { if (x.cat === 'fix' && !x.loose)
return; var was = bal; bal = r2(bal + x.eff); L.push({ x: x, was: was, add: r2(x.eff), bal: bal, over: x.eff < 0 && bal < -0.004 ? r2(Math.min(-bal, -x.eff)) : 0 }); });
return { L: L, end: bal, ok: Math.abs(bal - M.close) < 0.01 };
}
function stepsUI(M, self, F, per, open) {
var S = stepsRows(M);
if (!S.L.length || !S.ok)
return '';
var n = function (v) { return v < -0.004 ? "<span style=\"color:".concat(OUT_C, ";font-weight:900;\">\u0646\u0627\u0642\u0635 <span dir=\"ltr\">").concat(F(-v), "</span></span>") : "<span dir=\"ltr\">".concat(F(v), "</span>"); };
var cut = S.L.slice(-60), first = cut[0];
var li = cut.map(function (s) { return "<div data-step style=\"padding:8px 0;border-top:1px solid #eef2f7;\"><div style=\"font-size:12px;font-weight:800;color:#334155;\">".concat(esc(cashSay(s.x, self === true)), " <small style=\"color:").concat(MUT, ";\">").concat(dm(damDay(s.x.at)), "</small></div>\n        <div style=\"font-size:14px;font-weight:900;\">").concat(n(s.was), " <span style=\"color:").concat(s.add > 0 ? IN_C : OUT_C, ";\">").concat(s.add > 0 ? '+' : '−', " <span dir=\"ltr\">").concat(F(Math.abs(s.add)), "</span></span> = ").concat(n(s.bal), "</div>\n        ").concat(s.over ? "<div data-step-over style=\"background:#fffbeb;border-radius:10px;padding:7px 9px;margin-top:4px;font-size:12px;font-weight:800;color:#92400e;line-height:1.8;\">\u0637\u0644\u0639 <span dir=\"ltr\">".concat(F(-s.add), "</span> \u0648\u0627\u0644\u0645\u0648\u062C\u0648\u062F ").concat(s.was > 0.004 ? '<span dir="ltr">' + F(s.was) + '</span>' : 'صفر', "\u060C \u064A\u0639\u0646\u064A <span dir=\"ltr\">").concat(F(s.over), "</span> \u0632\u064A\u0627\u062F\u0629. \u064A\u0627 \u0625\u0645\u0651\u0627 \u0628\u064A\u0639\u0629 \u0645\u0627 \u062A\u0633\u062C\u0651\u0644\u062A\u060C \u064A\u0627 \u0625\u0645\u0651\u0627 \u0633\u0644\u0641\u0629 \u0639\u0644\u0649 \u0628\u064A\u0639 \u062C\u0627\u064A.</div>") : '', "</div>"); }).join('');
return "<details data-steps".concat(open ? ' open' : '', " style=\"border:1.5px solid #e2e8f0;border-radius:14px;padding:10px 12px;background:#fff;margin-top:10px;\"><summary style=\"cursor:pointer;min-height:32px;font-size:14px;font-weight:900;\">\u0627\u0644\u062D\u0633\u0627\u0628 \u062E\u0637\u0648\u0629 \u062E\u0637\u0648\u0629 <small style=\"color:").concat(MUT, ";font-weight:800;\">\u0643\u064A\u0641 \u0637\u0644\u0639 \u0631\u0642\u0645 ").concat(per || 'الصندوق', "</small></summary>\n        <div style=\"font-size:13px;font-weight:900;color:").concat(MUT, ";padding:4px 0 8px;\">").concat(S.L.length > 60 ? 'قبل آخر ٦٠ حركة' : 'بلّشنا من', ": ").concat(n(first.was), "</div>").concat(li, "\n        <div style=\"border-top:2px dashed #cbd5e1;padding-top:8px;font-size:14px;font-weight:900;display:flex;justify-content:space-between;\"><span>\u0627\u0644\u0646\u062A\u064A\u062C\u0629</span><span>").concat(balTxt(S.end, self, F), "</span></div></details>");
}
var OVER = { sale: 'بيعة ما تسجّلت', advance: 'سلفة على بيع أو أوردر جاي', pocket: 'الموظّف دفعها من جيبه', wrong: 'الرقم غلط' };
function overAsk(have, amount, st, opt) {
opt = opt || {};
st = st || {};
var h = Math.max(0, r2(have)), a = r2(amount), over = r2(a - h), m = function (v) { return "<b dir=\"ltr\">".concat(money(v), "</b>"); };
if (!(over > 0.004))
return { over: 0, ok: true, note: '', html: '' };
var sale = r2(st.sale), after = r2(h + sale - a), keys = Object.keys(OVER).filter(function (k) { return k !== 'pocket' || !opt.noPocket; });
var why = !st.pick ? '' : st.pick === 'sale' ? "<label style=\"display:block;margin-top:8px;\">\u0628\u0642\u062F\u0651\u064A\u0634 \u0643\u0627\u0646\u062A \u0627\u0644\u0628\u064A\u0639\u0629\u061F <input data-over-sale type=\"number\" inputmode=\"decimal\" min=\"0\" step=\"0.01\" value=\"".concat(sale > 0 ? sale : '', "\" style=\"width:110px;border:1.5px solid #f59e0b;border-radius:9px;padding:7px;font:inherit;font-weight:900;text-align:center;\"></label>").concat(sale > 0 ? "<div style=\"margin-top:6px;\">".concat(m(h), " + ").concat(m(sale), " \u2212 ").concat(m(a), " = ").concat(after < -0.004 ? 'لسّا ناقص ' + m(-after) : m(after) + ' بتضلّ بالصندوق', "</div>") : '', "<div data-over-stop style=\"margin-top:6px;font-weight:900;color:#b91c1c;\">\u0633\u062C\u0651\u0644 \u0627\u0644\u0628\u064A\u0639\u0629 \u0628\u0646\u0642\u0637\u0629 \u0627\u0644\u0628\u064A\u0639 \u0623\u0648\u0651\u0644\u0627\u064B\u060C \u0648\u0628\u0639\u062F\u0647\u0627 \u0627\u0631\u062C\u0639 \u0644\u0647\u0648\u0646: \u0627\u0644\u0631\u0642\u0645 \u0628\u064A\u062A\u0635\u0644\u0651\u062D \u0644\u062D\u0627\u0644\u0647.</div>")
: st.pick === 'wrong' ? '<div data-over-stop style="margin-top:6px;font-weight:900;color:#b91c1c;">صلّح المبلغ فوق.</div>'
: "<div style=\"margin-top:6px;\">".concat(st.pick === 'advance' ? "\u0628\u062A\u0636\u0644\u0651 ".concat(m(over), " \u0644\u0644\u0646\u0642\u0637\u0629 \u0639\u0646\u062F \u0627\u0644\u0625\u062F\u0627\u0631\u0629\u060C \u0648\u0628\u062A\u0646\u062E\u0635\u0645 \u0645\u0646 \u0623\u0648\u0651\u0644 \u0628\u064A\u0639 \u062C\u0627\u064A.") : "\u0628\u062A\u0635\u064A\u0631 ".concat(m(over), " \u062F\u064A\u0646 \u0644\u0644\u0645\u0648\u0638\u0651\u0641 \u0639\u0646\u062F \u0627\u0644\u0625\u062F\u0627\u0631\u0629\u060C \u0648\u0627\u0644\u0635\u0646\u062F\u0648\u0642 \u0635\u0641\u0631."), "</div>");
return { over: over, ok: st.pick === 'advance' || st.pick === 'pocket', note: st.pick === 'advance' ? 'زيادة ' + money(over) + ': سلفة على بيع جاي' : st.pick === 'pocket' ? 'زيادة ' + money(over) + ': من جيب الموظّف' : '',
html: "<div data-over style=\"background:#fffbeb;border:1.5px solid #fbbf24;border-radius:12px;padding:10px 12px;margin-bottom:10px;font-size:12.5px;font-weight:800;color:#78350f;line-height:1.8;\">\u0627\u0644\u0645\u0628\u0644\u063A ".concat(m(a), " \u2212 \u0627\u0644\u0645\u0648\u062C\u0648\u062F ").concat(m(h), " = ").concat(m(over), " \u0632\u064A\u0627\u062F\u0629.<div style=\"font-weight:900;\">\u0645\u0646 \u0648\u064A\u0646 \u0625\u062C\u062A \u0627\u0644\u0632\u064A\u0627\u062F\u0629\u061F</div><div style=\"display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px;\">").concat(keys.map(function (k) { return "<button type=\"button\" data-over-pick=\"".concat(k, "\" aria-pressed=\"").concat(st.pick === k, "\" style=\"min-height:44px;border-radius:10px;padding:7px;font:inherit;font-weight:900;cursor:pointer;border:1.5px solid ").concat(st.pick === k ? '#0f172a' : '#fcd34d', ";background:").concat(st.pick === k ? '#0f172a' : '#fff', ";color:").concat(st.pick === k ? '#fff' : '#0f172a', ";\">").concat(OVER[k], "</button>"); }).join(''), "</div>").concat(why, "</div>") };
}
function collectUI(R, M, self, F, per) {
var S = M.sold, open = (R.sales || []).filter(function (x) { return x.rem > 0.004; }).sort(function (a, b) { return a.at.localeCompare(b.at); }), all = r2(open.reduce(function (t, x) { return t + x.rem; }, 0));
if (!S || (!S.n && !open.length))
return '';
var pct = S.tot > 0.004 ? Math.round(S.got / S.tot * 100) : 100, W = '#b45309', me = self === true;
var box = function (l, v, n, c, bg) { return "<div style=\"background:".concat(bg, ";border-radius:12px;padding:9px;text-align:center;min-width:0;\"><div style=\"font-size:13px;font-weight:900;color:").concat(c, ";\">").concat(l, "</div><div style=\"font-size:18px;font-weight:900;color:").concat(c, ";\" dir=\"ltr\">").concat(F(v), "</div><small style=\"color:").concat(MUT, ";font-weight:800;\">").concat(n === 1 ? 'فاتورة وحدة' : n === 2 ? 'فاتورتين' : n + (n >= 3 && n <= 10 ? ' فواتير' : ' فاتورة'), "</small></div>"); };
var wait = {};
(R.pend || []).forEach(function (x) { if (x.inv)
wait[x.inv] = r2((wait[x.inv] || 0) + x.v); });
var age = function (x) { var n = Math.floor((Date.now() - new Date(x.at)) / 864e5); return n <= 0 ? 'اليوم' : n === 1 ? 'من مبارح' : n === 2 ? 'من يومين' : 'من ' + n + (n <= 10 ? ' أيام' : ' يوم'); };
return "<div data-collect style=\"border:1.5px solid #e2e8f0;border-radius:14px;padding:10px 12px;background:#fff;margin-top:10px;\">\n        <div style=\"display:flex;justify-content:space-between;gap:8px;font-weight:900;margin-bottom:6px;\"><span style=\"font-size:14px;\">\u0634\u0648 \u062A\u062D\u0635\u0651\u0644 \u0648\u0634\u0648 \u0644\u0633\u0651\u0627</span><small style=\"color:".concat(MUT, ";font-weight:800;\">\u0645\u0628\u064A\u0639\u0627\u062A ").concat(per || 'كلّ الفترات', " <b dir=\"ltr\">").concat(F(S.tot), "</b></small></div>\n        <div style=\"display:grid;grid-template-columns:1fr 1fr;gap:8px;\">").concat(box('محصّل', S.got, S.n - S.remN, IN_C, IN_BG)).concat(box('غير محصّل', S.rem, S.remN, S.rem > 0.004 ? W : MUT, S.rem > 0.004 ? '#fffbeb' : '#f8fafc'), "</div>\n        <div role=\"img\" aria-label=\"\u062A\u062D\u0635\u0651\u0644 ").concat(pct, "%\" style=\"height:8px;border-radius:99px;background:").concat(S.rem > 0.004 ? '#fde68a' : '#e2e8f0', ";margin:8px 0;overflow:hidden;\"><div style=\"height:100%;width:").concat(pct, "%;background:").concat(IN_C, ";\"></div></div>\n        ").concat(open.length ? "<div style=\"display:flex;justify-content:space-between;font-size:12.5px;font-weight:900;color:".concat(W, ";padding:2px 0;\"><span>\u0644\u0633\u0651\u0627 \u0639\u0646\u062F \u0627\u0644\u0632\u0628\u0627\u064A\u0646 (\u0643\u0644\u0651 \u0627\u0644\u0641\u062A\u0631\u0627\u062A)</span><b dir=\"ltr\">").concat(F(all), "</b></div>").concat(open.slice(0, 40).map(function (x) { return "<div data-collect-row style=\"display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid #eef2f7;padding:7px 0;\"><span style=\"min-width:0;overflow-wrap:anywhere;font-size:12.5px;font-weight:800;\">".concat(esc(x.name || 'زبون'), " \u2014 \u0641\u0627\u062A\u0648\u0631\u0629 <span dir=\"ltr\">").concat(esc(x.no), "</span><small style=\"display:block;color:").concat(MUT, ";font-weight:700;\">").concat(x.ship ? 'شحن، بينقبض عند التسليم' : 'دين على الزبون', " \u00B7 ").concat(age(x)).concat(x.got > 0.004 ? ' · دفع منها <span dir="ltr">' + F(x.got) + '</span>' : '').concat(wait[x.id] ? ' · ' + (me ? 'ربحك عليها' : 'عمولتها') + ' <span dir="ltr">' + F(wait[x.id]) + '</span> بتنفتح لمّا تتحصّل' : '', "</small></span><b dir=\"ltr\" style=\"color:").concat(W, ";font-size:14px;\">").concat(F(x.rem), "</b></div>"); }).join('')).concat(open.length > 40 ? "<small style=\"color:".concat(MUT, ";\">\u0648").concat(open.length - 40, " \u0641\u0627\u062A\u0648\u0631\u0629 \u062A\u0627\u0646\u064A\u0629</small>") : '') : "<div style=\"font-size:12.5px;font-weight:800;color:".concat(IN_C, ";text-align:center;\">\u0643\u0644\u0651 \u0627\u0644\u0641\u0648\u0627\u062A\u064A\u0631 \u0645\u0642\u0628\u0648\u0636\u0629 \u2014 \u0645\u0627 \u0641\u064A \u0634\u064A \u0639\u0646\u062F \u0627\u0644\u0632\u0628\u0627\u064A\u0646</div>"), "\n      </div>");
}
var perWord = function (k) { return k === 'ALL' ? '' : k.startsWith('W:') ? 'الأسبوع' : k.startsWith('D:') ? 'اليوم' : 'الشهر'; };
var TONE = { blue: ['#1d4ed8', '#eff6ff'], green: ['#047857', '#ecfdf5'], red: ['#b91c1c', '#fef2f2'], violet: ['#6d28d9', '#f5f3ff'], amber: ['#b45309', '#fffbeb'], gray: ['#64748b', '#f1f5f9'] };
var toneKey = function (cat, self, eff) {
var out = eff < 0;
if (cat === 'void' || cat === 'fix')
return 'gray';
if (cat === 'sale' || cat === 'collection')
return 'blue';
if (cat === 'refund')
return 'amber';
if (cat === 'comm')
return out === !!self ? 'green' : 'red';
if (cat === 'wd')
return self ? (out ? 'violet' : 'green') : (out ? 'green' : 'red');
if (cat === 'back')
return self ? 'green' : 'red';
if (cat === 'drawing')
return self ? 'violet' : (out ? 'green' : 'red');
return out ? 'red' : 'green';
};
var toneLegend = function (cats, self) {
var T = self ? { blue: 'مبيع وتحصيل', green: 'ربحك', violet: 'راحت للإدارة', amber: 'مرتجع', red: 'مصروف' } : { blue: 'مبيع وتحصيل', green: 'وصل لإلك', red: 'عمولة الموظّف ومصاريف', amber: 'مرتجع' };
return "<div data-cash-legend style=\"display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px;font-size:11.5px;font-weight:800;color:#334155;\">".concat(Object.keys(T).filter(function (k) { return cats.has(k); }).map(function (k) { return "<span style=\"display:inline-flex;align-items:center;gap:5px;\"><i style=\"width:10px;height:10px;border-radius:50%;background:".concat(TONE[k][0], ";\"></i>").concat(T[k], "</span>"); }).join(''), "</div>");
};
var dirDot = function (x, tone) { var off = x.cat === 'void', gray = off || x.cat === 'fix', inn = x.eff > 0; return "<span style=\"flex:0 0 34px;width:34px;height:34px;border-radius:50%;display:inline-grid;place-items:center;background:".concat(tone ? tone[1] : gray ? '#f1f5f9' : inn ? IN_BG : OUT_BG, ";\">").concat(off ? '<b style="color:#64748b">✕</b>' : arw(inn, 18, tone ? tone[0] : gray ? '#64748b' : ''), "</span>"); };
var dayName = function (dd) { var t = new Date(dd + 'T12:00:00Z'); return (dd === damDay(Date.now()) ? 'اليوم · ' : '') + (isNaN(t) ? esc(dd) : t.toLocaleDateString('ar-SY-u-nu-latn', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' })); };
function statementHtml(R, title, opt) {
opt = opt || {};
var ym = opt.month || thisMonth(), M = statementMonth(R, ym), P = !!opt.print, self = !!opt.self && !P, mode = P ? 'paper' : self;
var F = function (v) { return money(Math.abs(r2(v))); }, d10 = function (x) { return dm(damDay(x)); }, b = function (v, c) { return "<b dir=\"ltr\"".concat(c ? " style=\"color:".concat(c, "\"") : '', ">").concat(v, "</b>"); };
var fil = P ? '' : (opt.cat || ''), showFix = !!opt.fix, isNow = ym === thisMonth() || ym === today10().slice(0, 7), per = perWord(ym);
var fixIn = M.cats.fix ? { n: M.cats.fix.n - M.prevFix.n, sum: r2(M.cats.fix.sum - M.prevFix.sum) } : { n: 0, sum: 0 };
var days = __spreadArray([], __read(new Set(R.B.map(function (x) { return damDay(x.at); }).concat(R.C.map(function (x) { return damDay(x.at); })).filter(Boolean))), false);
var prevW = (function () { var d = new Date(thisMonth().slice(2) + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 7); return 'W:' + d.toISOString().slice(0, 10); })();
var weeks = __spreadArray([], __read(new Set([thisMonth(), prevW].concat(days.map(weekOf)).filter(Boolean))), false).sort().reverse().slice(0, 12);
var mons = __spreadArray([], __read(new Set([today10().slice(0, 7)].concat(R.months || []))), false).sort().reverse();
var optOf = function (k) { return "<option value=\"".concat(k, "\"").concat(k === ym ? ' selected' : '', ">").concat(monthName(k)).concat(k === thisMonth() ? ' (هالأسبوع)' : k === today10().slice(0, 7) ? ' (هالشهر)' : '', "</option>"); };
var chip = function (k, l) { return "<button type=\"button\" data-stmt-per=\"".concat(k, "\" aria-pressed=\"").concat(k === ym, "\" style=\"flex:1;min-height:40px;border:1.5px solid ").concat(k === ym ? '#0f172a' : '#e2e8f0', ";background:").concat(k === ym ? '#0f172a' : '#fff', ";color:").concat(k === ym ? '#fff' : '#334155', ";border-radius:99px;padding:6px 4px;font:inherit;font-size:12.5px;font-weight:900;cursor:pointer;\">").concat(l, "</button>"); };
var sumCats = r2(Object.keys(M.cats).reduce(function (t, k) { return t + M.cats[k].sum; }, 0)), gap = r2(M.close - M.open - sumCats);
var line = function (l, v, st) { return "<div style=\"display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 2px;".concat(st || '', "\"><span>").concat(l, "</span>").concat(v, "</div>"); };
var owedW = function (v) { return r2(v) < -0.004 ? "<span>".concat(self ? 'عليك' : 'عليه', " ").concat(b(F(v), OUT_C), "</span>") : b(F(v)); };
var rows = M.B.filter(function (x) { return (showFix || x.cat !== 'fix' || x.loose) && (!fil || x.cat === fil); }).map(function (x, n) { return [x, n]; }).sort(function (a, c) { return a[0].at.localeCompare(c[0].at) || a[1] - c[1]; }).map(function (x) { return x[0]; });
if (!P)
rows = rows.reverse();
var day = '';
var rowHtml = rows.map(function (x) {
var dd = damDay(x.at);
var h = '';
if (dd !== day) {
day = dd;
h = "<tr data-stmt-day><td colspan=\"3\" style=\"padding:7px 10px;background:#f1f5f9;font-size:12px;font-weight:900;color:#334155;\">".concat(dayName(dd), "</td></tr>");
}
var c = x.cat === 'fix' ? '#64748b' : x.eff > 0 ? IN_C : OUT_C, td = 'padding:8px 4px;border-bottom:1px solid #eef2f7;vertical-align:middle;';
return h + "<tr data-cat=\"".concat(x.cat, "\"><td style=\"").concat(td, "width:36px;\">").concat(dirDot(x), "</td><td style=\"").concat(td, "overflow-wrap:anywhere;\">").concat(esc(cashSay(x, self))).concat(x.note ? "<div style=\"font-size:11.5px;color:#64748b;font-weight:600;\">".concat(esc(x.note), "</div>") : '', "</td><td style=\"").concat(td, "text-align:left;\"><b dir=\"ltr\" style=\"font-size:15px;color:").concat(c, ";\">").concat(flowTot(x.eff, F), "</b><div style=\"font-size:11.5px;color:#64748b;\">").concat(balTxt(x.bal, mode, F), "</div></td></tr>");
}).join('');
var openInv = new Set((R.sales || []).filter(function (x) { return x.rem > 0.004; }).map(function (x) { return x.id; })), pendL = M.pend.filter(function (x) { return !(x.inv && openInv.has(x.inv)); });
var card = 'border:1.5px solid #e2e8f0;border-radius:14px;padding:10px 12px;background:#fff;margin-top:10px;', head = 'font-size:14px;font-weight:900;margin-bottom:2px;';
var pn = r2(M.net), pnT = P ? (pn > 0.004 ? 'كان على النقطة تسلّم للإدارة' : pn < -0.004 ? 'كان للنقطة عند الإدارة' : 'خالصين') : pn > 0.004 ? (self ? 'كان عليك تسلّم للإدارة' : 'كان إلك عند النقطة') : pn < -0.004 ? (self ? 'كان إلك عند الإدارة' : 'كان للنقطة عندك') : 'كنتوا خالصين';
return noEmo("\n      <div data-stmt data-stmt-month=\"".concat(ym, "\" style=\"font-family:'Cairo',sans-serif;direction:rtl;").concat(P ? '' : 'max-height:82vh;overflow:auto;', "font-size:13px;font-weight:700;color:#0f172a;\">\n        <div style=\"font-size:16px;font-weight:900;margin-bottom:8px;\">").concat(esc(title)).concat(P ? " \u2014 ".concat(monthName(ym)) : '', "</div>\n        <div data-stmt-net>").concat(heroUI(R, mode, F), "</div>\n        ").concat(P ? '<div style="height:10px"></div>' : "<div style=\"display:flex;gap:6px;margin:12px 0 6px;\">".concat(chip(thisMonth(), 'هالأسبوع')).concat(chip(prevW, 'الأسبوع الماضي')).concat(chip(today10().slice(0, 7), 'هالشهر'), "</div>\n        <select data-stmt-mon aria-label=\"\u0641\u062A\u0631\u0629 \u062A\u0627\u0646\u064A\u0629\" style=\"width:100%;min-height:40px;border:1.5px solid #e2e8f0;border-radius:10px;padding:6px 10px;margin-bottom:10px;font:inherit;font-weight:800;background:#fff;\"><optgroup label=\"\u0623\u0633\u0628\u0648\u0639 \u0627\u0644\u062A\u062D\u0627\u0633\u0628 (\u062E\u0645\u064A\u0633 \u2190 \u0623\u0631\u0628\u0639\u0627\u0621)\">").concat(weeks.map(optOf).join(''), "</optgroup><optgroup label=\"\u0627\u0644\u0634\u0647\u0631\">").concat(mons.map(optOf).join(''), "</optgroup></select>"), "\n        ").concat(!opt.self && opt.locks ? (function () { try {
return lockHtml(lockState(opt.locks, R.branchKey, ym));
}
catch (_) {
return '';
} })() : '', "\n        ").concat(closeBadge(R, ym, opt), "\n        <div data-stmt-eq>").concat(flowUI(M, mode, F, fil, P ? '' : 'stmt', isNow, per), "\n          ").concat(prevFixLine(M, function (v) { return flowTot(v, F); }), "\n          ").concat(fixIn.n > 0 ? "<div style=\"font-size:12px;color:#64748b;padding:6px 4px;\">".concat(fixIn.n, " \u062D\u0631\u0643\u0629 \u063A\u0644\u0637 \u0648\u0627\u0646\u0639\u0643\u0633\u062A").concat(P ? '' : " \u00B7 <a href=\"#\" data-stmt-fix style=\"color:#0369a1;\">".concat(showFix ? 'إخفاء' : 'إظهار', "</a>"), "</div>") : '', "\n          ").concat(Math.abs(gap) > 0.009 ? "<div style=\"color:#b91c1c;font-weight:900;padding:4px;\">\u0641\u0631\u0642 \u063A\u064A\u0631 \u0645\u0641\u0633\u064E\u0651\u0631 ".concat(b(F(gap)), " \u2014 \u062E\u0628\u0651\u0631 \u0627\u0644\u0625\u062F\u0627\u0631\u0629</div>") : '', "\n        </div>\n        ").concat(stepsUI(M, mode, F, per, P || opt.stepsOpen), "\n        ").concat(collectUI(R, M, mode, F, per), "\n        ").concat(isNow ? '' : "<div data-stmt-pnet style=\"".concat(card, "background:#f8fafc;text-align:center;font-weight:900;\">\u0622\u062E\u0631 ").concat(per, ": ").concat(pnT, " <span dir=\"ltr\">").concat(F(pn), "</span></div>"), "\n        <div data-stmt-comm style=\"").concat(card, "\">\n          <div style=\"").concat(head, "\">").concat(self ? 'ربحي (العمولة)' : 'عمولة الموظّف', "</div>\n          ").concat('', "<div data-stmt-commsq style=\"display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:6px 0 8px;\">").concat([['wait', M.cclose < -0.004 ? (self ? 'عليك (بيعة رجعت)' : 'عليه (بيعة رجعت)') : isNow ? 'ناطرة سحب' : 'كانت ناطرة سحب', M.cclose, '#6d28d9', '#f5f3ff', '#7c3aed'], ['got', (self ? 'قبضت' : 'قبض') + ' بهالفترة', M.cout, '#047857', '#ecfdf5', '#6ee7b7']].map(function (x) { return "<div data-sq=\"".concat(x[0], "\" style=\"border:2px solid ").concat(x[5], ";background:").concat(x[4], ";color:").concat(x[3], ";border-radius:12px;padding:8px 10px;\"><div style=\"font-size:12px;font-weight:800;\">").concat(x[1], "</div><b dir=\"ltr\" style=\"display:block;text-align:right;font-size:18px;\">").concat(F(x[2]), "</b></div>"); }).join(''), "</div>\n          ").concat(line('باقي من قبل', owedW(M.copen), 'color:#475569;')).concat(line("<span>".concat(arw(true, 14), " ").concat(self ? 'استحقّيت' : 'استحقّ', "</span>"), b(F(M.cin), IN_C))).concat(line("<span>".concat(arw(false, 14), " ").concat(self ? 'قبضت' : 'قبض', "</span>"), b(F(M.cout), M.cout > 0.004 ? OUT_C : MUT)), "\n          ").concat(line('باقي ' + (self ? 'لك' : 'له'), owedW(M.cclose), 'border-top:2px dashed #cbd5e1;font-size:15px;font-weight:900;'), "\n          ").concat(!P && typeof window.posCommBox === 'function' ? '<button type="button" data-stmt-commbox style="width:100%;min-height:42px;margin-top:6px;border:1.5px solid #7c3aed;background:#fff;color:#6d28d9;border-radius:10px;font:inherit;font-weight:900;cursor:pointer;">فاتورة فاتورة: شو انقبض وشو ناطر</button>' : '', "\n        </div>\n        ").concat(pendL.length ? "<div data-stmt-pend style=\"".concat(card, "border:1.5px dashed #f59e0b;background:#fffbeb;\"><div style=\"").concat(head, "color:#b45309;\">\u0645\u0639\u0644\u0651\u0642 (\u0644\u0633\u0651\u0627 \u0645\u0627 \u0627\u0646\u062D\u0633\u0628)</div>").concat(pendL.map(function (x) { return line(esc(x.t) + ' · ' + d10(x.at), b(F(x.v))); }).join(''), "</div>") : '', "\n        <div style=\"font-size:14px;font-weight:900;margin:14px 0 6px;display:flex;justify-content:space-between;align-items:center;\"><span>\u0627\u0644\u062D\u0631\u0643\u0627\u062A").concat(P ? '' : ' — الأحدث أوّلاً').concat(fil ? ' · ' + FLOW_L[fil] : '', "</span>").concat(fil ? '<a href="#" data-stmt-cat="" style="font-size:12px;color:#0369a1;">عرض الكلّ</a>' : '', "</div>\n        <table data-gmt-noprint style=\"width:100%;border-collapse:collapse;\">").concat(rowHtml || '<tr><td colspan="3" style="padding:14px;text-align:center;color:#64748b;">ما في حركات</td></tr>', "</table>\n        ").concat(M.goods && M.goods.has ? "<details data-stmt-goods".concat(P || opt.goodsOpen ? ' open' : '', " style=\"").concat(card, "\"><summary style=\"cursor:pointer;min-height:32px;font-weight:900;\">\u0627\u0644\u0628\u0636\u0627\u0639\u0629: \u0643\u0627\u0646\u062A ").concat(M.goods.openQ, " \u0642\u0637\u0639\u0629 \u0648\u0635\u0627\u0631\u062A ").concat(M.goods.closeQ, " <small style=\"font-weight:700;color:#64748b;\">(\u0627\u0644\u0642\u064A\u0645\u0629 \u0628\u0633\u0639\u0631 \u0627\u0644\u062C\u0645\u0644\u0629)</small></summary>\n          ").concat((function () {
var G = M.goods, q = function (v) { return (v > 0 ? '+' : '') + v; }, ln = function (lbl, qq, vv) { return "<div style=\"display:flex;justify-content:space-between;padding:2px 4px;\"><span>".concat(lbl, "</span><span dir=\"ltr\"><b>").concat(q(qq), "</b> \u0642\u0637\u0639\u0629 \u00B7 ").concat(money(vv), "</span></div>"); };
return "<div style=\"display:flex;justify-content:space-between;padding:2px 4px;color:#475569;\"><span>\u0627\u0641\u062A\u062A\u0627\u062D</span><span dir=\"ltr\"><b>".concat(G.openQ, "</b> \u0642\u0637\u0639\u0629 \u00B7 ").concat(money(G.openV), "</span></div>") +
ln('➕ استلام / تحويل واصل', G.k.in[0], G.k.in[1]) + ln('➖ مبيع', G.k.sale[0], G.k.sale[1]) + ln('➕ مرتجع', G.k.ref[0], G.k.ref[1]) + ln('➖ تحويل صادر', G.k.out[0], G.k.out[1]) + (G.k.fix && (G.k.fix[0] || G.k.fix[1]) ? ln('جرد وتصحيح', G.k.fix[0], G.k.fix[1]) : '') +
"<div style=\"border-top:2px dashed #bae6fd;margin-top:4px;padding:5px 4px 0;display:flex;justify-content:space-between;font-weight:900;\"><span>= \u0625\u0642\u0641\u0627\u0644</span><span dir=\"ltr\">".concat(G.closeQ, " \u0642\u0637\u0639\u0629 \u00B7 ").concat(money(G.closeV), "</span></div>\n              <div style=\"font-size:10.5px;color:#64748b;\">\u0627\u0644\u0642\u064A\u0645\u0629 \u0628\u0633\u0639\u0631 \u0627\u0644\u062C\u0645\u0644\u0629 \u0627\u0644\u062D\u0627\u0644\u064A \u0644\u0644\u0645\u0646\u062A\u062C \u00B7 \u0639\u0631\u0636 \u0628\u0633 \u2014 \u0645\u0627 \u0628\u064A\u062F\u062E\u0644 \u0628\u062D\u0633\u0627\u0628 \u0627\u0644\u0635\u0646\u062F\u0648\u0642 \u0648\u0644\u0627 \u0627\u0644\u0639\u0645\u0648\u0644\u0627\u062A</div>\n              <details style=\"margin-top:4px;\"><summary style=\"cursor:pointer;color:#0369a1;\">\u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u062D\u0631\u0643\u0627\u062A (").concat(G.rows.length, ")</summary><table style=\"width:100%;border-collapse:collapse;font-size:11px;\">").concat(G.rows.map(function (x) { return "<tr><td style=\"padding:3px 4px;border-bottom:1px solid #e0f2fe;\">".concat(esc(x.t), "</td><td style=\"padding:3px 4px;border-bottom:1px solid #e0f2fe;\">").concat(d10(x.at), "</td><td dir=\"ltr\" style=\"padding:3px 4px;border-bottom:1px solid #e0f2fe;\">").concat(q(x.q), "</td><td dir=\"ltr\" style=\"padding:3px 4px;border-bottom:1px solid #e0f2fe;\">").concat(money(x.v), "</td></tr>"); }).join(''), "</table></details>");
})(), "</details>") : '', "\n        ").concat(!opt.self && opt.signs ? "<div data-stmt-signs style=\"border:1.5px solid #bbf7d0;border-radius:14px;padding:10px;background:#f0fdf4;margin-top:8px;\">\n          <div style=\"font-weight:900;color:#047857;margin-bottom:4px;\">\u270D\uFE0F \u062A\u0648\u0627\u0642\u064A\u0639 ".concat(cashier0(R), " \u0639\u0644\u0649 \u0627\u0644\u0643\u0634\u0648\u0641</div>\n          ").concat(opt.signs.length ? opt.signs.map(function (x) { return "<div style=\"display:flex;align-items:center;gap:8px;padding:4px 0;border-bottom:1px solid #dcfce7;\"><a href=\"".concat(esc(x.sign_url), "\" target=\"_blank\" rel=\"noopener\"><img src=\"").concat(esc(x.sign_url), "\" alt=\"\u062A\u0648\u0642\u064A\u0639\" style=\"height:38px;max-width:90px;object-fit:contain;background:#fff;border:1px solid #e5e7eb;border-radius:6px;\"></a><div style=\"flex:1;font-size:11px;\"><b>").concat(esc(x.signer_name), "</b> \u00B7 ").concat(esc(monthName(x.period_key)), "<br><span style=\"color:#64748b\">\u0635\u0646\u062F\u0648\u0642 ").concat(money(x.box_close), " \u00B7 \u0639\u0645\u0648\u0644\u0629 ").concat(money(x.comm_close), " \u00B7 \u0635\u0627\u0641\u064A ").concat(money(x.net)).concat(x.goods_qty ? ' · بضاعة ' + x.goods_qty + ' قطعة' : '', " \u00B7 ").concat(esc(String(x.signed_at || '').slice(0, 16).replace('T', ' ')), "</span></div></div>"); }).join('') : '<div style="color:#64748b;font-size:11px;">ما وقّع على أيّ كشف بعد.</div>', "\n        </div>") : '', "\n        ").concat(P ? "<div style=\"display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:36px;text-align:center;font-weight:800;\"><div style=\"border-top:1.5px solid #0f172a;padding-top:6px;\">\u062A\u0648\u0642\u064A\u0639 \u0627\u0644\u0645\u0648\u0638\u0651\u0641</div><div style=\"border-top:1.5px solid #0f172a;padding-top:6px;\">\u062A\u0648\u0642\u064A\u0639 \u0627\u0644\u0625\u062F\u0627\u0631\u0629</div></div>" : "\n        <div style=\"display:flex;gap:8px;margin-top:14px;\">\n          ".concat(opt.self && window.GMTStmtSign ? '<button type="button" id="stmt-sign" style="flex:1.4;min-height:44px;background:#047857;color:#fff;border:none;border-radius:12px;padding:10px;font-family:inherit;font-weight:900;cursor:pointer;">وقّع على الكشف</button>' : '', "\n          <button type=\"button\" id=\"stmt-print\" style=\"flex:1;min-height:44px;background:#0f172a;color:#fff;border:none;border-radius:12px;padding:10px;font-family:inherit;font-weight:900;cursor:pointer;\">\u0637\u0628\u0627\u0639\u0629</button>\n          <button type=\"button\" id=\"stmt-x\" style=\"flex:1;min-height:44px;background:#f1f5f9;color:#334155;border:none;border-radius:12px;padding:10px;font-family:inherit;font-weight:800;cursor:pointer;\">\u0631\u062C\u0648\u0639</button>\n        </div>"), "\n      </div>"));
}
function statementMount(host, R, title, opt, onClose) {
var _this = this;
if (host && host.classList && host.classList.contains('gmt-modal-box'))
host = host.querySelector('.gmt-modal-body > *') || host;
opt = Object.assign({}, opt || {});
var paint = function () {
host.innerHTML = statementHtml(R, title, opt);
if (window.GMTListTools)
host.querySelectorAll('[data-stmt] table').forEach(function (t) { GMTListTools.enhance(t); if (!t.__gmtBar)
return; t.__gmtBar.querySelectorAll('button').forEach(function (x) { x.textContent = noEmo(x.textContent); }); var q0 = t.__gmtBar.querySelector('input'); if (q0)
q0.placeholder = noEmo(q0.placeholder); });
var q = function (sel) { return host.querySelectorAll(sel); };
q('[data-stmt-mon]').forEach(function (x) { x.onchange = function () { opt.month = x.value; opt.cat = ''; paint(); }; });
q('[data-stmt-per]').forEach(function (x) { x.onclick = function () { opt.month = x.dataset.stmtPer; opt.cat = ''; paint(); }; });
q('[data-steps]').forEach(function (x) { x.ontoggle = function () { opt.stepsOpen = x.open; }; });
q('[data-stmt-goods]').forEach(function (x) { x.ontoggle = function () { opt.goodsOpen = x.open; }; });
q('[data-stmt-cat]').forEach(function (x) { x.onclick = function (e) { e.preventDefault(); var k = x.getAttribute('data-stmt-cat'); opt.cat = opt.cat === k ? '' : k; paint(); }; });
q('[data-stmt-fix]').forEach(function (x) { x.onclick = function (e) { e.preventDefault(); opt.fix = !opt.fix; paint(); }; });
q("[data-stmt-commbox]").forEach(function (x) { x.onclick = function () { return window.posCommBox(); }; });
var pr = host.querySelector('#stmt-print');
if (pr)
pr.onclick = function () { return statementPrint(statementHtml(R, title, Object.assign({}, opt, { print: true }))); };
var sg = host.querySelector('#stmt-sign');
if (sg)
sg.onclick = function () { return __awaiter(_this, void 0, void 0, function () {
var M, G;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
M = statementMonth(R, opt.month || thisMonth()), G = M.goods || {};
sg.disabled = true;
_b.label = 1;
case 1:
_b.trys.push([1, , 3, 4]);
return [4, window.GMTStmtSign({ period_key: M.ym, period_from: M.from, period_to: M.to, name: monthName(M.ym), box_close: M.close, comm_close: M.cclose, net: M.net, goods_qty: G.closeQ || 0, goods_value: G.closeV || 0, cashier: R.cashier || '',
summary: 'كشف ' + monthName(M.ym) + '\nالصندوق: ' + M.close.toFixed(2) + ' $ · عمولتي الباقية: ' + M.cclose.toFixed(2) + ' $ · الصافي: ' + M.net.toFixed(2) + ' $' + (G.has ? '\nالبضاعة: ' + G.closeQ + ' قطعة · ' + (G.closeV || 0).toFixed(2) + ' $ (جملة)' : '') })];
case 2:
_b.sent();
return [3, 4];
case 3:
sg.disabled = false;
return [7];
case 4: return [2];
}
});
}); };
var cl = host.querySelector('#stmt-x');
if (cl)
cl.onclick = function () { return onClose && onClose(); };
};
paint();
if (!opt.self && R.branchKey && typeof window.sb === 'function') {
window.sb('GET', '/rest/v1/gmt_statement_signs?branch_key=eq.' + encodeURIComponent(R.branchKey) + (R.cashier ? '&cashier_name=eq.' + encodeURIComponent(R.cashier) : '') + '&order=signed_at.desc&limit=30')
.then(function (rows) { opt.signs = Array.isArray(rows) ? rows : []; if (host.isConnected)
paint(); }).catch(function () { });
if (!R.cashier)
window.sb('GET', '/rest/v1/gmt_settlements?branch_key=eq.' + encodeURIComponent(R.branchKey) + '&kind=in.(month_close,week_close)&select=*&order=created_at.desc&limit=60')
.then(function (rows) { if (Array.isArray(rows) && rows.length) {
opt.locks = opt.closes = rows;
if (host.isConnected)
paint();
} }).catch(function () { });
}
}
var cashMoney = function (v) { var n = r2(v), t = window.GMTFx && GMTFx.money ? GMTFx.money(Math.abs(n)) : '$' + Math.abs(n).toFixed(2); return (n < -0.004 ? '−' : '') + t; };
function cashSay(x, self) {
var no = x.src === 'inv' ? invShort(x.full) : '';
if (x.cat === 'void')
return (x.sent ? (self ? 'بعتّ للإدارة' : 'بعت للإدارة') + ' — ما وصلت' : 'حركة مرفوضة') + ' (ما انحسبت)';
var nm = x.nm ? ' · ' + x.nm : '';
if (x.cat === 'sale')
return (self ? 'بعت' : 'باع') + ' — فاتورة ' + no + nm;
if (x.cat === 'refund')
return (self ? 'رجّعت لزبون' : 'رجّع لزبون') + ' — ' + no + nm;
if (x.cat === 'fix')
return x.base === 'fix' ? (x.loose ? 'تصحيح حركة من فترة سابقة' : 'تصحيح — رجع مبلغ حركة غلط') : 'حركة غلط انعكست';
if (x.cat === 'wd')
return x.sent ? (self ? 'بعتّ للإدارة' : 'بعت للإدارة') + (x.status === 'pending' ? ' — بالطريق' : ' — وصلت') : 'الإدارة سحبت من الصندوق' + (x.back ? ' — ورجّعتها ' + dm(damDay(x.back)) : '');
if (x.cat === 'back')
return self ? 'الإدارة رجّعت المصاري لصندوقك' : 'رجّعت المصاري لصندوق النقطة';
if (x.cat === 'comm')
return self ? 'أخدت ربحك من الصندوق' : 'أخد عمولته من الصندوق';
if (x.cat === 'collection')
return /تحصيل شحن/.test(x.note || '') ? 'تحصّل ثمن أوردر شحن' : /^بيع بطاقة هدية/.test(x.note || '') ? 'بيع بطاقة هدية' : 'قبض دين من زبون';
if (x.cat === 'expense')
return x.eff < 0 ? 'مصروف من الصندوق' : 'رجع مصروف للصندوق';
if (x.cat === 'drawing')
return 'المالك سحب لحاله (شخصي)' + (x.back ? ' — ورجّعها ' + dm(damDay(x.back)) : '');
if (/^فرق افتتاحي/.test(x.note || ''))
return 'فرق افتتاحي — جرد بداية السنة';
return x.k === 'kasr' ? 'فرق صغير بالصندوق (كسر)' : x.k === 'emp_debt' ? 'من جيب الموظّف' : 'حركة تانية';
}
function cashMore(x, self) {
var L = [], add = function (k, v, ltr) { if (v)
L.push('<div><span style="color:#64748b;">' + k + ':</span> <b' + (ltr ? ' dir="ltr"' : '') + '>' + esc(v) + '</b></div>'); };
var d = new Date(x.at);
if (!isNaN(d))
add('الوقت', d.toLocaleString('en-GB', { timeZone: 'Asia/Damascus', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }), 1);
if (x.src === 'inv') {
add('رقم الفاتورة', x.full, 1);
add('الزبون', x.nm);
add('طريقة البيع', x.st);
if (Math.abs(x.total - x.eff) > 0.009)
add('مجموع الفاتورة', cashMoney(x.total), 1);
if (x.ext > 0.004)
add('منها دخل حساب الشركة مو الدرج', cashMoney(x.ext), 1);
add('البائع', x.by);
}
else {
add('رقم التقفيل', x.no, 1);
add('الطريقة', x.method);
add('مين سجّلها', x.sent ? (self ? 'أنت' : 'الموظّف') + (x.by ? ' (' + x.by + ')' : '') : 'الإدارة');
if (x.cat === 'void')
add('المبلغ', cashMoney(x.amount), 1);
add('ملاحظة', x.note);
}
if (x.src === 'inv' && x.inv && typeof window.posViewInvoice === 'function')
L.push('<button type="button" data-cash-inv="' + esc(x.inv) + '" style="margin-top:6px;width:100%;min-height:42px;border:1.5px solid #1d4ed8;background:#eff6ff;color:#1d4ed8;border-radius:10px;font:inherit;font-weight:900;cursor:pointer;">🧾 عرض الفاتورة</button>');
return L.join('');
}
function cashHtml(R, opt) {
opt = opt || {};
var self = !!opt.self, nowM = today10().slice(0, 7), P = opt.period || 'month', F = function (v) { return cashMoney(Math.abs(r2(v))); };
var lastM = (function () { var _b = __read(nowM.split('-').map(Number), 2), y = _b[0], m = _b[1]; return m === 1 ? (y - 1) + '-12' : y + '-' + String(m - 1).padStart(2, '0'); })();
var key = P === 'today' ? 'D:' + damDay(Date.now()) : P === 'week' ? thisMonth() : P === 'last' ? lastM : P === 'all' ? 'ALL' : nowM;
var M = statementMonth(R, key), fil = opt.cat || '';
var chip = function (k, l) { return "<button type=\"button\" data-cash-per=\"".concat(k, "\" aria-pressed=\"").concat(P === k, "\" style=\"flex:1;min-height:40px;border:1.5px solid ").concat(P === k ? '#0f172a' : '#e2e8f0', ";background:").concat(P === k ? '#0f172a' : '#fff', ";color:").concat(P === k ? '#fff' : '#334155', ";border-radius:99px;padding:8px 6px;font:inherit;font-weight:900;font-size:12.5px;cursor:pointer;\">").concat(l, "</button>"); };
var fixHid = M.B.filter(function (x) { return x.cat === 'fix' && !x.loose; }).length + M.V.length;
var show = M.B.filter(function (x) { return (!fil || x.cat === fil) && (x.cat !== 'fix' || x.loose || opt.fix); }).concat(opt.fix && !fil ? M.V : []).map(function (x, i) { return [x, i]; }).sort(function (a, b) { return b[0].at.localeCompare(a[0].at) || b[1] - a[1]; }).map(function (x) { return x[0]; });
var lim = opt.limit || 60, cut = show.slice(0, lim), endOf = {};
M.B.forEach(function (x) { endOf[damDay(x.at)] = x.bal; });
var day = '';
var seen = new Set();
var rows = cut.map(function (x) {
var dd = damDay(x.at);
var h = '';
if (dd !== day) {
day = dd;
h = "<div data-cash-day=\"".concat(dd, "\" style=\"display:flex;justify-content:space-between;gap:8px;background:#f1f5f9;border-radius:10px;padding:6px 10px;margin:12px 0 4px;font-size:11.5px;font-weight:900;color:#334155;\"><span>").concat(dayName(dd), "</span>").concat(endOf[dd] != null ? "<span>\u0622\u062E\u0631 \u0627\u0644\u064A\u0648\u0645: ".concat(balTxt(endOf[dd], self, F), "</span>") : '', "</div>");
}
var off = x.cat === 'void', inn = x.eff > 0, tk = toneKey(x.cat, self, x.eff), c = TONE[tk][0], open = opt.open === x.id;
seen.add(tk);
var tm = new Date(x.at), time = isNaN(tm) ? '' : tm.toLocaleTimeString('en-GB', { timeZone: 'Asia/Damascus', hour: '2-digit', minute: '2-digit' });
return h + "<button type=\"button\" data-cash-row=\"".concat(esc(x.id), "\" data-dir=\"").concat(off ? 'void' : inn ? 'in' : 'out', "\" data-tone=\"").concat(tk, "\" aria-expanded=\"").concat(open, "\" style=\"display:flex;align-items:center;gap:10px;width:100%;text-align:right;background:#fff;border:0;border-bottom:1px solid #eef2f7;padding:9px 4px;font:inherit;cursor:pointer;\">\n        ").concat(dirDot(x, TONE[tk]), "\n        <span style=\"flex:1;min-width:0;\"><span style=\"display:block;font-size:13px;font-weight:800;color:#0f172a;overflow-wrap:anywhere;").concat(off ? 'text-decoration:line-through;' : '', "\">").concat(esc(cashSay(x, self)), "</span><small style=\"color:#64748b;font-weight:700;\" dir=\"ltr\">").concat(time, "</small></span>\n        <span style=\"text-align:left;\"><b style=\"display:block;font-size:15px;color:").concat(c, ";\" dir=\"ltr\">").concat(off ? '—' : flowTot(x.eff, F), "</b>").concat(off ? '' : "<small style=\"color:#64748b;font-weight:700;\">".concat(balTxt(x.bal, self, F), "</small>"), "</span>\n      </button>") + (open ? "<div data-cash-more=\"".concat(esc(x.id), "\" style=\"background:#f8fafc;border-radius:0 0 12px 12px;padding:8px 12px;margin-bottom:4px;font-size:12px;line-height:2;overflow-wrap:anywhere;\">").concat(cashMore(x, self), "</div>") : '');
}).join('');
var bad = R.expected != null && Math.abs(R.expected - R.box) > 0.009;
var btn = function (a, l, st) { return "<button type=\"button\" ".concat(a, " style=\"min-height:44px;border:0;border-radius:12px;padding:12px;font:inherit;font-weight:900;cursor:pointer;").concat(st, "\">").concat(l, "</button>"); }, lite = 'flex:1;background:#f1f5f9;color:#0f172a;';
return noEmo("<div data-cash-stmt data-cash-key=\"".concat(esc(key), "\" style=\"font-family:'Cairo',sans-serif;direction:rtl;font-weight:700;color:#0f172a;\">\n      ").concat(heroUI(R, self, F, "<div data-fx-toggle style=\"display:flex;justify-content:flex-end;\">".concat(window.GMTFx && GMTFx.toggleHTML ? GMTFx.toggleHTML() : '', "</div>")), "\n      ").concat(bad ? '<div data-cash-bad style="background:#fef2f2;color:#b91c1c;border-radius:10px;padding:8px 10px;margin-top:8px;font-size:12px;font-weight:900;">الكشف ما بيطابق رقم الصندوق — خبّر الإدارة</div>' : '', "\n      ").concat(R.inTransit > 0.004 ? "<div data-cash-transit style=\"background:#fffbeb;border:1.5px solid #fde68a;color:#92400e;border-radius:12px;padding:8px 12px;margin-top:8px;font-size:12.5px;font-weight:900;\">\u0628\u0627\u0644\u0637\u0631\u064A\u0642 \u0644\u0644\u0625\u062F\u0627\u0631\u0629 <span dir=\"ltr\">".concat(F(R.inTransit), "</span> \u2014 \u0646\u0627\u0637\u0631\u0629 \u062A\u0623\u0643\u064A\u062F\u0647\u0627</div>") : '', "\n      <div style=\"display:flex;gap:6px;margin:12px 0 10px;\">").concat(chip('today', 'اليوم')).concat(chip('month', 'هالشهر')).concat(self ? '' : chip('last', 'الشهر الماضي')).concat(chip('all', 'الكلّ'), "</div>\n      ").concat(flowUI(M, self, F, fil, 'cash', P !== 'last', perWord(key)), "\n      ").concat(prevFixLine(M, function (v) { return flowTot(v, F); }), "\n      ").concat(stepsUI(M, self, F, perWord(key), opt.stepsOpen), "\n      ").concat(collectUI(R, M, self, F, perWord(key)), "\n      <div style=\"display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:14px;font-size:14px;font-weight:900;\"><span>\u0627\u0644\u062D\u0631\u0643\u0627\u062A \u2014 \u0627\u0644\u0623\u062D\u062F\u062B \u0623\u0648\u0651\u0644\u0627\u064B").concat(fil ? ' · ' + FLOW_L[fil] : '', "</span>").concat(fil ? '<button type="button" data-cash-cat="" style="min-height:36px;background:#f1f5f9;border:0;border-radius:99px;padding:5px 12px;font:inherit;font-size:12px;font-weight:800;cursor:pointer;">عرض الكلّ</button>' : '', "</div>\n      ").concat(toneLegend(seen, self), "\n      <div data-cash-list>").concat(rows || '<div style="padding:26px;text-align:center;color:#64748b;">ما في حركات بهالفترة</div>', "</div>\n      ").concat(show.length > lim ? "<button type=\"button\" data-cash-morebtn style=\"width:100%;margin-top:8px;background:#f1f5f9;border:0;border-radius:12px;padding:11px;font:inherit;font-weight:900;cursor:pointer;\">\u0639\u0631\u0636 \u0627\u0644\u0645\u0632\u064A\u062F (".concat(show.length - lim, ")</button>") : '', "\n      ").concat(fixHid ? "<button type=\"button\" data-cash-fix style=\"width:100%;margin-top:8px;background:#fff;border:1px dashed #cbd5e1;color:#64748b;border-radius:12px;padding:9px;font:inherit;font-size:12px;font-weight:800;cursor:pointer;\">".concat(opt.fix ? 'إخفاء التصحيحات' : fixHid + ' حركة تصحيح أو ملغاة مخفيّة — إظهار', "</button>") : '', "\n      <div style=\"display:flex;gap:8px;margin-top:12px;\">").concat(opt.onFull ? btn('data-cash-full', self ? 'كشفي للطباعة والتوقيع' : 'الكشف للطباعة', 'flex:2;background:#0f172a;color:#fff;') : '').concat(opt.onRefresh ? btn('data-cash-refresh', 'تحديث', lite) : '').concat(opt.onClose ? btn('data-cash-x', 'رجوع', lite) : '', "</div>\n    </div>"));
}
function cashMount(host, R, opt) {
opt = Object.assign({ period: 'month' }, opt || {});
var paint = function () {
host.innerHTML = cashHtml(R, opt);
var on = function (sel, fn) { return host.querySelectorAll(sel).forEach(function (x) { x.onclick = function () { return fn(x); }; }); };
on('[data-cash-per]', function (x) { opt.period = x.dataset.cashPer; opt.cat = ''; opt.open = ''; opt.limit = 60; paint(); });
on('[data-cash-cat]', function (x) { var k = x.dataset.cashCat; opt.cat = opt.cat === k ? '' : k; opt.limit = 60; paint(); });
on('[data-cash-row]', function (x) { var k = x.dataset.cashRow; opt.open = opt.open === k ? '' : k; paint(); var b = __spreadArray([], __read(host.querySelectorAll('[data-cash-row]')), false).find(function (y) { return y.dataset.cashRow === k; }); if (b)
b.focus({ preventScroll: true }); });
host.querySelectorAll('[data-steps]').forEach(function (x) { x.ontoggle = function () { opt.stepsOpen = x.open; }; });
on('[data-cash-fix]', function () { opt.fix = !opt.fix; paint(); });
on('[data-cash-inv]', function (x) { return window.posViewInvoice(x.dataset.cashInv); });
on('[data-cash-morebtn]', function () { opt.limit = (opt.limit || 60) + 60; paint(); });
on('[data-cash-full]', function () { return opt.onFull(); });
on('[data-cash-refresh]', function () { return opt.onRefresh(); });
on('[data-cash-x]', function () { return opt.onClose(); });
};
if (host._cashFx)
document.removeEventListener('gmt-fx-disp', host._cashFx);
host._cashFx = function () { if (!host.isConnected) {
document.removeEventListener('gmt-fx-disp', host._cashFx);
return;
} if (host.querySelector('[data-cash-stmt]'))
paint(); };
document.addEventListener('gmt-fx-disp', host._cashFx);
paint();
if (R.expected != null && Math.abs(R.expected - R.box) > 0.009)
console.error('[cashstmt] mismatch', R.box, R.expected);
}
function cashView(branchKey) {
if (branchKey)
S.branchKey = branchKey;
var b = (window.branches || []).find(function (x) { return x.key_name === S.branchKey; }) || {};
dialog('<div style="font-family:Cairo,sans-serif;direction:rtl;font-size:15px;font-weight:900;margin-bottom:8px;">📒 كشف صندوق ' + esc(b.display_name || S.branchKey) + '</div><div data-cash-host style="max-height:80vh;overflow:auto;"></div>');
var host = document.querySelector('#st-dlg [data-cash-host]');
if (!host)
return;
cashMount(host, statementRows(S.branchKey, ''), { onFull: function () { return statement(); }, onClose: function () { var d = document.getElementById('st-dlg'); if (d)
d._gmtClose ? d._gmtClose() : d.remove(); } });
}
function statementPrint(html) {
var doc = '<!doctype html><html dir="rtl"><head><meta charset="utf-8"><title>كشف حساب</title><style>@page{size:A4;margin:10mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font-family:Cairo,Tahoma,sans-serif;margin:0}table{width:100%}tr,[data-stmt-eq],[data-stmt-comm],[data-stmt-net]{break-inside:avoid}</style></head><body>' + html + '</body></html>';
var f = document.getElementById('gmt-stmt-frame');
if (f)
f.remove();
f = document.createElement('iframe');
f.id = 'gmt-stmt-frame';
f.style.cssText = 'position:fixed;width:0;height:0;border:0;left:-9999px';
document.body.appendChild(f);
f.contentDocument.open();
f.contentDocument.write(doc);
f.contentDocument.close();
window.GMTPrintWhenReady(f.contentWindow, function () { try {
f.contentWindow.focus();
f.contentWindow.print();
}
catch (_) { } });
}
function statement() {
var b = (window.branches || []).find(function (x) { return x.key_name === S.branchKey; }) || {};
var R = statementRows(S.branchKey, S.cashier);
dialog('<div data-stmt-host></div>');
var host = document.querySelector('#st-dlg [data-stmt-host]') || document.querySelector('[data-stmt-host]');
statementMount(host, R, 'كشف حساب ' + (b.display_name || S.branchKey) + (S.cashier ? ' · ' + S.cashier : ' · كلّ الموظّفين'), {}, function () { (function (old) { if (old) {
if (old._gmtClose)
old._gmtClose();
else
old.remove();
} })(document.getElementById('st-dlg')); render(); });
}
function acctOf(key) {
var R = statementRows(key, ''), over = Math.max(0, r2(-R.box)), comm = Math.max(0, R.owed), back = Math.max(0, r2(-R.owed));
return { R: R, over: over, comm: comm, back: back, his: r2(comm + over), mine: r2(Math.max(0, R.box) + back), net: R.net };
}
function acctSection(keys, active) {
var one = !!active && active !== 'all', brs = window.branches || [];
var list = (one ? [active] : (keys || [])).map(function (k) { return ({ k: k, b: brs.find(function (x) { return x.key_name === k; }) || {}, A: acctOf(k) }); }).filter(function (x) { return one || x.A.R.B.length || x.A.R.C.length; });
if (!list.length)
return '';
var cell = function (lbl, v, c, sub) { return "<div style=\"flex:1;min-width:0;text-align:center;background:#f8fafc;border-radius:12px;padding:9px 6px;\"><div style=\"font-size:11.5px;font-weight:800;color:#475569;\">".concat(lbl, "</div><div style=\"font-size:17px;font-weight:900;color:").concat(v > 0.005 ? c : '#64748b', ";\" dir=\"ltr\">").concat(money(v), "</div><div style=\"font-size:10.5px;color:#64748b;font-weight:700;\">").concat(sub, "</div></div>"); };
var card = function (x) {
var A = x.A, R = A.R, n = A.net, tone = n > 0.005 ? ['#fffbeb', '#b45309', 'لازم يحوّلك ' + money(n)] : n < -0.005 ? ['#f5f3ff', '#6d28d9', 'إله عندك ' + money(-n)] : ['#f0fdf4', '#15803d', 'خالصين'];
var hisSub = A.over > 0.005 ? (A.comm > 0.005 ? 'عمولة ' + money(A.comm) + ' + حوّل زيادة ' + money(A.over) : 'حوّل زيادة عن الصندوق') : A.comm > 0.005 ? 'عمولة ما انقبضت' : 'ما في عمولة باقية';
var mv = R.B.filter(function (m) { return m.cat !== 'fix'; }).map(function (m) { return ({ at: m.at, t: m.t, v: m.eff }); }).concat(R.C.filter(function (m) { return m.plus || /جيب/.test(m.t); }).map(function (m) { return (m.plus ? { at: m.at, t: '💜 ' + m.t + ' (إله)', v: m.plus, c: 1 } : { at: m.at, t: '💜 عمولة ' + m.t.replace('👤 ', ''), v: -m.minus, c: 1 }); })).sort(function (p, q) { return q.at.localeCompare(p.at); }).slice(0, one ? 6 : 2);
return "<div data-acct=\"".concat(esc(x.k), "\" style=\"background:#fff;border:1.5px solid #e5e7eb;border-radius:16px;padding:12px;margin-bottom:10px;\">\n        <div style=\"display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:9px;\"><b style=\"flex:1;font-size:15px;\">").concat(x.b.icon || '🏪', " ").concat(esc(x.b.display_name || x.k), "</b><span data-acct-net style=\"background:").concat(tone[0], ";color:").concat(tone[1], ";border-radius:999px;padding:5px 12px;font-size:13px;font-weight:900;\">").concat(tone[2], "</span></div>\n        <div style=\"display:flex;gap:8px;\">").concat(cell('عليه إلك', A.mine, '#b45309', A.back > 0.005 ? 'صندوق + عمولة مرتجعة' : 'بالصندوق، لسّا ما حوّله')).concat(cell('إله عندك', A.his, '#6d28d9', hisSub), "</div>\n        ").concat(mv.length ? "<div style=\"margin-top:9px;font-size:12px;font-weight:700;\">".concat(mv.map(function (m) { return "<div style=\"display:flex;gap:8px;padding:5px 2px;border-top:1px solid #f1f5f9;\"><span dir=\"ltr\" style=\"color:#64748b;white-space:nowrap;\">".concat(esc(String(m.at).slice(8, 10) + '/' + String(m.at).slice(5, 7)), "</span><span style=\"flex:1;min-width:0;overflow-wrap:anywhere;\">").concat(esc(m.t), "</span><b dir=\"ltr\" style=\"color:").concat(m.c ? '#6d28d9' : m.v < 0 ? '#c2410c' : '#047857', ";white-space:nowrap;\">").concat(m.v > 0 ? '+' : '').concat(m.v.toFixed(2), "</b></div>"); }).join(''), "</div>") : '', "\n        <button type=\"button\" data-acct-open=\"").concat(esc(x.k), "\" style=\"width:100%;margin-top:9px;background:#0f172a;color:#fff;border:0;border-radius:12px;padding:11px;font:inherit;font-size:13.5px;font-weight:900;cursor:pointer;\">\uD83D\uDCDC \u0643\u0634\u0641 \u0627\u0644\u062D\u0633\u0627\u0628 \u0627\u0644\u0643\u0627\u0645\u0644</button>\n      </div>");
};
return "<div id=\"ov-acct\"><div class=\"sec-head\"><div class=\"sec-title\">\uD83E\uDDEE \u0627\u0644\u062D\u0633\u0627\u0628 \u0628\u064A\u0646\u0643 \u0648\u0628\u064A\u0646 ".concat(one ? 'الفرع' : 'الفروع', "</div></div>").concat(list.map(card).join(''), "</div>");
}
function boardData(keys) {
var ym = today10().slice(0, 7), brs = window.branches || [], mgK = String((window.GMTBranch && GMTBranch.findMgmt ? GMTBranch.findMgmt(brs) || {} : {}).key || 'haleb'), days = function (x) { return Math.floor((Date.now() - new Date(x)) / 864e5); };
var L = (keys || []).map(function (k) {
var A = acctOf(k), R = A.R, M = statementMonth(R, ym), open = (R.sales || []).filter(function (x) { return x.rem > 0.004; });
return { k: k, name: (brs.find(function (x) { return x.key_name === k; }) || {}).display_name || k, mg: k === mgK, A: A, R: R, mine: A.mine, his: A.his, got: r2(-((M.cats.wd || {}).sum || 0) - ((M.cats.back || {}).sum || 0)), way: r2(R.inTransit), wait: r2(open.reduce(function (t, x) { return t + x.rem; }, 0)), open: open };
})
.filter(function (x) { return x.R.B.length || x.R.C.length || x.open.length; });
var F = function (v) { return '<b dir="ltr">' + money(v) + '</b>'; }, gaps = [];
L.forEach(function (x) {
var n = '<b>' + esc(x.name) + '</b>', add = function (t, bad) { return gaps.push({ k: x.k, t: n + ': ' + t, bad: !!bad }); };
if (x.R.expected != null && Math.abs(x.R.expected - x.R.box) > 0.009)
add('الكشف بيقول ' + F(x.R.box) + ' والصندوق ' + F(x.R.expected) + ' — لازم مراجعة', 1);
if (x.A.over > 0.004 && !x.mg)
add('حوّل ' + F(x.A.over) + ' أكتر من صندوقه — بيعة ما تسجّلت ولا سلفة؟', 1);
var old = sentRows(x.k).filter(function (t) { return days(t.created_at) >= 1; });
if (old.length)
add('بعت ' + F(old.reduce(function (t, y) { return t + (Number(y.amount) || 0); }, 0)) + ' وناطر تأكيدك من ' + (days(old.reduce(function (a, b) { return a.created_at < b.created_at ? a : b; }).created_at)) + ' يوم');
var late = x.open.filter(function (y) { return days(y.at) >= 14; });
if (late.length)
add(F(late.reduce(function (t, y) { return t + y.rem; }, 0)) + ' لسّا عند الزباين من أكتر من أسبوعين (' + late.length + ')');
var pen = (window.allComm || []).filter(function (c) { return c.branch_key === x.k && !c.approved && !c.zeroed && !c.awaiting_collection && Math.abs(Number(c.amount) || 0) > 0.004; });
if (pen.length)
add('عمولة ' + F(pen.reduce(function (t, c) { return t + (Number(c.amount) || 0); }, 0)) + ' ناطرة موافقتك');
});
var sum = function (f) { return r2(L.reduce(function (t, x) { return t + f(x); }, 0)); };
return { L: L.sort(function (a, b) { return a.mg - b.mg || b.mine - a.mine || b.his - a.his; }), gaps: gaps.sort(function (a, b) { return b.bad - a.bad; }), mg: L.find(function (x) { return x.mg; }) || null, mine: sum(function (x) { return x.mg ? 0 : x.mine; }), his: sum(function (x) { return x.mg ? x.A.comm : x.his; }), comm: sum(function (x) { return x.A.comm; }), over: sum(function (x) { return x.mg ? 0 : x.A.over; }), got: sum(function (x) { return x.mg ? 0 : x.got; }), way: sum(function (x) { return x.way; }), wait: sum(function (x) { return x.wait; }) };
}
function boardSection(keys, active) {
var one = !!active && active !== 'all', D = boardData(one ? [active] : keys);
if (!D.L.length)
return '';
var mgOne = one && D.L[0].mg, mineV = mgOne ? D.L[0].mine : D.mine;
var tile = function (l, v, c, bg, ar, sub) { return "<div style=\"background:".concat(bg, ";border-radius:14px;padding:11px 8px;text-align:center;min-width:0;\"><div style=\"display:flex;align-items:center;justify-content:center;gap:5px;font-size:12.5px;font-weight:900;color:").concat(c, ";\">").concat(ar).concat(l, "</div><div style=\"font-size:21px;font-weight:900;color:").concat(c, ";\" dir=\"ltr\">").concat(money(v), "</div><div style=\"font-size:11.5px;color:").concat(MUT, ";font-weight:700;line-height:1.6;\">").concat(sub, "</div></div>"); };
var W = '#b45309', b = function (v) { return "<span dir=\"ltr\">".concat(money(v), "</span>"); }, z = function (v, c) { return "<b dir=\"ltr\" style=\"font-size:13.5px;color:".concat(v > 0.004 ? c : '#94a3b8', ";\">").concat(v > 0.004 ? money(v) : '—', "</b>"); };
return noEmo("<section id=\"ov-board\" style=\"background:#fff;border:1.5px solid #e2e8f0;border-radius:18px;padding:12px;margin-bottom:14px;font-weight:700;\">\n      <div style=\"font-size:15px;font-weight:900;margin-bottom:9px;\">".concat(one ? 'وضع ' + esc(D.L[0].name) + ' هلّق' : 'وضع الفروع هلّق', "</div>\n      <div style=\"display:grid;grid-template-columns:1fr 1fr;gap:8px;\">\n        ").concat(tile(mgOne ? 'بصندوق الإدارة' : one ? 'إلك عنده' : 'إلك عند الفروع', mineV, IN_C, IN_BG, mgOne ? '' : arw(true, 16), mgOne ? 'مبيعات وتحصيل ' + esc(D.L[0].name) : 'كاش بالصندوق لسّا ما وصلك' + (!one && D.mg ? ' · بلا ' + esc(D.mg.name) : '')), "\n        ").concat(tile('استلمت هالشهر', D.got, '#0f172a', '#f1f5f9', '', D.way > 0.004 ? 'بالطريق ' + b(D.way) : 'ما في شي بالطريق'), "\n        ").concat(tile('عليك', D.his, D.his > 0.004 ? OUT_C : MUT, D.his > 0.004 ? OUT_BG : '#f8fafc', D.his > 0.004 ? arw(false, 16) : '', D.his > 0.004 ? [D.comm > 0.004 ? 'عمولات ' + b(D.comm) : '', D.over > 0.004 ? 'زيادة تحويل ' + b(D.over) : ''].filter(Boolean).join(' · ') : 'ما في عمولات باقية'), "\n        ").concat(tile('لسّا عند الزباين', D.wait, D.wait > 0.004 ? W : MUT, D.wait > 0.004 ? '#fffbeb' : '#f8fafc', '', D.wait > 0.004 ? 'فواتير ما انقبضت' : 'كلّ الفواتير مقبوضة'), "\n      </div>\n      ").concat(one ? '' : "<div style=\"display:grid;grid-template-columns:minmax(0,1.3fr) 1fr 1fr 1fr;gap:4px;padding:12px 4px 4px;font-size:11.5px;font-weight:800;color:".concat(MUT, ";\"><span>\u0627\u0644\u0641\u0631\u0639</span><span style=\"text-align:center;\">\u0625\u0644\u0643 \u0639\u0646\u062F\u0647</span><span style=\"text-align:center;\">\u0625\u0644\u0647 \u0639\u0646\u062F\u0643</span><span style=\"text-align:center;\">\u0627\u0633\u062A\u0644\u0645\u062A</span></div>\n      ").concat(D.L.map(function (x) { return "<button type=\"button\" data-acct-open=\"".concat(esc(x.k), "\" data-board-row=\"").concat(esc(x.k), "\" style=\"display:grid;grid-template-columns:minmax(0,1.3fr) 1fr 1fr 1fr;gap:4px;align-items:center;width:100%;min-height:44px;background:#fff;border:0;border-top:1px solid #eef2f7;padding:8px 4px;font:inherit;text-align:center;cursor:pointer;\"><span style=\"text-align:right;font-size:13.5px;font-weight:900;overflow-wrap:anywhere;\">").concat(esc(x.name)).concat(x.mg ? "<small style=\"display:block;color:".concat(MUT, ";font-weight:700;\">\u0635\u0646\u062F\u0648\u0642 \u0627\u0644\u0625\u062F\u0627\u0631\u0629</small>") : '', "</span>").concat(z(x.mine, x.mg ? '#0f172a' : IN_C)).concat(z(x.his, OUT_C)).concat(z(x.got, '#0f172a'), "</button>"); }).join('')), "\n      <div data-board-gaps style=\"border-top:2px dashed #e2e8f0;margin-top:8px;padding-top:9px;\">").concat(D.gaps.length ? "<div style=\"font-size:13.5px;font-weight:900;color:".concat(W, ";margin-bottom:4px;\">\u0634\u064A \u0628\u062F\u0651\u0647 \u0627\u0646\u062A\u0628\u0627\u0647\u0643 (").concat(D.gaps.length, ")</div>").concat(D.gaps.slice(0, 8).map(function (g) { return "<button type=\"button\" data-acct-open=\"".concat(esc(g.k), "\" style=\"display:block;width:100%;text-align:right;min-height:40px;background:").concat(g.bad ? OUT_BG : '#fffbeb', ";color:").concat(g.bad ? '#7f1d1d' : '#78350f', ";border:0;border-radius:10px;padding:8px 10px;margin-top:5px;font:inherit;font-size:12.5px;font-weight:700;line-height:1.7;cursor:pointer;\">").concat(g.t, "</button>"); }).join('')) : "<div style=\"font-size:13px;font-weight:900;color:".concat(IN_C, ";text-align:center;\">\u0645\u0627 \u0641\u064A \u0641\u0631\u0648\u0642\u0627\u062A \u2014 \u0643\u0644\u0651 \u0627\u0644\u0635\u0646\u0627\u062F\u064A\u0642 \u0645\u0637\u0627\u0628\u0642\u0629</div>"), "</div>\n    </section>"));
}
function openStatement(key) {
var b = (window.branches || []).find(function (x) { return x.key_name === key; }) || {}, old = document.getElementById('gmt-acct-stmt');
if (old && old._gmtClose)
old._gmtClose();
var M = GMTModal.open({ bare: true, id: 'gmt-acct-stmt' }), w = M.el;
w.id = 'gmt-acct-stmt';
w.setAttribute('data-gmt-modal', '');
w._gmtClose = function () { return M.close(); };
M.body.innerHTML = '<div style="background:#fff;border-radius:16px;max-width:640px;width:100%;padding:14px;box-shadow:0 20px 50px rgba(0,0,0,.25)"></div>';
statementMount(M.body.firstChild, statementRows(key, ''), 'كشف حساب ' + (b.display_name || key), {}, function () { return M.close(); });
}
document.addEventListener('keydown', function (e) { var x = (e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-acct-open][role="button"]') && e.target; if (x) {
e.preventDefault();
x.click();
} });
document.addEventListener('click', function (e) {
var x = e.target.closest && e.target.closest('[data-acct-open]');
if (!x)
return;
var k = x.getAttribute('data-acct-open');
if (k && k !== 'all')
return openStatement(k);
var s = document.getElementById('ov-acct');
if (s)
s.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
window.GMTSettlements = { payCommBox: payCommBox, boardSection: boardSection, boardData: boardData, overAsk: overAsk, stepsRows: stepsRows, open: open, statement: statement, statementRows: statementRows, acctOf: acctOf, acctSection: acctSection, openStatement: openStatement, lockState: lockState, statementCore: statementCore, statementMonth: statementMonth, weekOf: weekOf, statementHtml: statementHtml, statementMount: statementMount, statementPrint: statementPrint, monthName: monthName, cashMount: cashMount, cashHtml: cashHtml, cashView: cashView, closeDrift: closeDrift, driftHtml: driftHtml, doSettle: doSettle, doWithdraw: doWithdraw, paySingle: paySingle, compute: compute, stampPay: stampPay, rejectSent: rejectSent, sentRows: sentRows, reverseMove: reverseMove, closePeriod: closePeriod, periodSummary: periodSummary, loadLocks: loadLocks };
function mount() {
if (document.getElementById('settl-btn'))
return;
var hasBranches = Array.isArray(window.branches) && window.branches.length > 0;
if (!hasBranches) {
try {
(window.__gmtGatedTools = window.__gmtGatedTools || [])
.push('الحساب الجاري والتسويات: لم يُعرض هنا — مكانه صفحة الأدمن (لا توجد بيانات فروع في هذه الصفحة)');
}
catch (_) { }
return;
}
var b = document.createElement('button');
b.id = 'settl-btn';
b.textContent = '🧾 الحساب الجاري والتسويات';
b.style.cssText = 'position:fixed;bottom:16px;left:16px;z-index:800;background:linear-gradient(135deg,#D5001C,#8a000d);color:#fff;border:none;border-radius:12px;padding:11px 15px;font-family:Cairo,Arial,sans-serif;font-size:12px;font-weight:900;cursor:pointer;box-shadow:0 8px 24px rgba(192,0,18,.32);';
b.onclick = function () { return open(S.branchKey); };
document.body.appendChild(b);
var bn = Array.from(document.querySelectorAll('button')).find(function (x) { return x.textContent.includes('أسماء نقاط البيع'); });
if (bn)
bn.style.bottom = '62px';
}
if (document.body)
mount();
else
document.addEventListener('DOMContentLoaded', mount);
})();
;
(function (global) {
'use strict';
var _this = this;
var DB = {
main: {
url: 'https://ysawzwtmodkqqbqoiojj.supabase.co',
key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlzYXd6d3Rtb2RrcXFicW9pb2pqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0NjI0OTUsImV4cCI6MjA5MjAzODQ5NX0.g-dBDpHzMsP_0IQAKFxzWkKzc_I13bGUMeYNgcUmrKQ',
},
store: {
url: 'https://tupldwylzrkjzqtaiscv.supabase.co',
key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR1cGxkd3lsenJranpxdGFpc2N2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU0OTEzNTQsImV4cCI6MjA5MTA2NzM1NH0.RKsdAg4v7TcuMhBepztJtRdTtsR-f8cMcoDXKmnZXO0',
table: 'gmt_store',
bucket: 'gmt-images',
},
site: {
url: 'https://znpakcaizvkwqzhosxvm.supabase.co',
key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpucGFrY2FpenZrd3F6aG9zeHZtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAzMzM0NTMsImV4cCI6MjA5NTkwOTQ1M30.YW3YuT-RRTpKw5WeFHkPeTUcXBBtaQFGCaCrBQWykks',
table: 'news_cards',
},
};
function rest(db, method, path, body, extra) {
return __awaiter(this, void 0, void 0, function () {
var h, r, t, txt;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
h = __assign({ apikey: db.key, Authorization: 'Bearer ' + db.key, 'Content-Type': 'application/json' }, (extra || {}));
return [4, fetch(db.url + '/rest/v1/' + path, { method: method, headers: h, body: body ? JSON.stringify(body) : undefined })];
case 1:
r = _b.sent();
if (!!r.ok) return [3, 3];
return [4, r.text().catch(function () { return ''; })];
case 2:
t = _b.sent();
throw new Error('HTTP ' + r.status + (t ? ' — ' + t.slice(0, 140) : ''));
case 3:
if (r.status === 204)
return [2, null];
return [4, r.text()];
case 4:
txt = _b.sent();
return [2, txt ? JSON.parse(txt) : null];
}
});
});
}
function uploadImage(file) {
return __awaiter(this, void 0, void 0, function () {
var ext, base, path, r, t;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
base = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
path = "".concat(base, "_").concat(Date.now(), ".").concat(ext);
return [4, fetch("".concat(DB.store.url, "/storage/v1/object/").concat(DB.store.bucket, "/").concat(path), {
method: 'POST',
headers: { apikey: DB.store.key, Authorization: 'Bearer ' + DB.store.key, 'Content-Type': file.type || 'application/octet-stream', 'x-upsert': 'false' },
body: file,
})];
case 1:
r = _b.sent();
if (!!r.ok) return [3, 3];
return [4, r.text().catch(function () { return ''; })];
case 2:
t = _b.sent();
throw new Error('رفع الصورة فشل: HTTP ' + r.status + ' ' + t.slice(0, 100));
case 3: return [2, "".concat(DB.store.url, "/storage/v1/object/public/").concat(DB.store.bucket, "/").concat(path)];
}
});
});
}
var CFG_KEYS = { storeUrl: 'gmt_offers_store_url' };
try {
localStorage.removeItem('gmt_offers_tg_bot');
localStorage.removeItem('gmt_offers_tg_chat');
}
catch (_) { }
var cfg = {
get storeUrl() { try {
return localStorage.getItem(CFG_KEYS.storeUrl) || '';
}
catch (_) {
return '';
} },
};
var _root = null;
var _offers = [];
var _editing = null;
var _bundleItems = [];
var _singleProd = null;
var _images = [];
var esc = function (s) { return String(s !== null && s !== void 0 ? s : '').replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]); }); };
var fmt$ = function (n) { return (n == null || n === '' ? '' : Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' $'); };
function toast(msg, err) {
var t = document.getElementById('gmtof-toast');
if (!t) {
t = document.createElement('div');
t.id = 'gmtof-toast';
document.body.appendChild(t);
}
t.textContent = msg;
t.style.cssText = "position:fixed;bottom:24px;right:50%;transform:translateX(50%);z-index:100000;background:".concat(err ? '#dc2626' : '#111', ";color:#fff;padding:10px 18px;border-radius:12px;font-size:13px;font-weight:700;font-family:inherit;box-shadow:0 8px 30px rgba(0,0,0,.35);max-width:90vw;");
clearTimeout(t._h);
t._h = setTimeout(function () { return t.remove(); }, err ? 5000 : 2600);
}
var endOfDayISO = function (d) { return (d ? d + 'T23:59:59' : null); };
var isExpired = function (o) { return !!(o.ends_at && new Date(o.ends_at) < new Date()); };
function targetsOf(o) { var t = o.targets || {}; return { store: !!t.store, site: !!t.site }; }
function injectCSS() {
if (document.getElementById('gmtof-css'))
return;
var s = document.createElement('style');
s.id = 'gmtof-css';
s.textContent = "\n      .gmtof{direction:rtl;font-size:14px;color:#111;}\n      .gmtof *{box-sizing:border-box;}\n      .gmtof-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:14px;}\n.gmtof-head>*{margin:calc(8px / 2) calc(8px / 2)}\n      .gmtof-head h2{font-size:17px;font-weight:900;margin:0;flex:1;}\n      .gmtof-btn{border:none;border-radius:10px;padding:9px 14px;font-weight:800;font-size:13px;cursor:pointer;font-family:inherit;display:inline-flex;align-items:center;gap:5px;}\n.gmtof-btn>*+*{margin-right:5px}\n      .gmtof-btn.p{background:#D5001C;color:#fff;} .gmtof-btn.p:hover{background:#a00010;}\n      .gmtof-btn.g{background:#f3f4f6;color:#374151;border:1px solid #e5e7eb;} .gmtof-btn.g:hover{background:#e5e7eb;}\n      .gmtof-empty{text-align:center;color:#5b6472;padding:44px 10px;font-size:13px;background:#fafafa;border:1.5px dashed #e5e7eb;border-radius:14px;}\n      .gmtof-card{display:flex;gap:12px;background:#fff;border:1px solid #eee;border-radius:14px;padding:12px;margin-bottom:10px;align-items:center;}\n.gmtof-card>*+*{margin-right:12px}\n      .gmtof-thumb{width:62px;height:62px;border-radius:10px;background:#f5f5f5;flex-shrink:0;overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:22px;color:#d1d5db;}\n      .gmtof-thumb img{width:100%;height:100%;object-fit:cover;}\n      .gmtof-mid{flex:1;min-width:0;}\n      .gmtof-title{font-weight:800;font-size:14px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;}\n.gmtof-title>*{margin:calc(6px / 2) calc(6px / 2)}\n      .gmtof-chip{font-size:10px;font-weight:800;padding:2px 8px;border-radius:99px;white-space:nowrap;}\n      .c-single{background:#eff6ff;color:#D5001C;} .c-bundle{background:#f5f3ff;color:#0f172a;} .c-announce{background:#fefce8;color:#a16207;}\n      .c-on{background:#f0fdf4;color:#15803d;} .c-off{background:#f3f4f6;color:#5b6472;} .c-exp{background:#fef2f2;color:#dc2626;}\n      .c-t{background:#f8fafc;color:#526077;border:1px solid #e2e8f0;}\n      .gmtof-sub{font-size:11.5px;color:#5b6472;margin-top:3px;display:flex;gap:10px;flex-wrap:wrap;}\n.gmtof-sub>*{margin:calc(10px / 2) calc(10px / 2)}\n      .gmtof-acts{display:flex;gap:5px;flex-shrink:0;flex-wrap:wrap;justify-content:flex-end;}\n.gmtof-acts>*{margin:calc(5px / 2) calc(5px / 2)}\n      .gmtof-ic{width:30px;height:30px;border-radius:9px;border:none;cursor:pointer;font-size:13px;display:flex;align-items:center;justify-content:center;}\n      .ic-b{background:#eff6ff;color:#D5001C;} .ic-r{background:#fef2f2;color:#dc2626;} .ic-g{background:#f0fdf4;color:#15803d;} .ic-y{background:#fffbeb;color:#b45309;} .ic-n{background:#f3f4f6;color:#374151;}\n      .gmtof-ov{position:fixed;top:0;right:0;bottom:0;left:0;z-index:99000;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;}\n      @media(min-width:640px){.gmtof-ov{align-items:center;padding:20px;}}\n      .gmtof-modal{background:#fff;width:100%;max-width:560px;max-height:92vh;overflow-y:auto;border-radius:20px 20px 0 0;padding:18px 16px 22px;direction:rtl;}\n      @media(min-width:640px){.gmtof-modal{border-radius:20px;}}\n      .gmtof-modal h3{font-size:16px;font-weight:900;margin:0 0 14px;display:flex;justify-content:space-between;align-items:center;}\n      .gmtof-x{background:#f3f4f6;border:none;width:28px;height:28px;border-radius:50%;cursor:pointer;font-size:13px;}\n      .gmtof-lbl{font-size:12px;font-weight:800;color:#374151;margin:12px 0 5px;display:block;}\n      .gmtof-in,.gmtof-ta{width:100%;border:1.5px solid #e5e7eb;border-radius:10px;padding:10px 12px;font-size:13.5px;font-family:inherit;}\n      .gmtof-in:focus,.gmtof-ta:focus{outline:none;border-color:#D5001C;}\n      .gmtof-ta{min-height:74px;resize:vertical;}\n      .gmtof-seg{display:flex;gap:6px;flex-wrap:wrap;}\n.gmtof-seg>*{margin:calc(6px / 2) calc(6px / 2)}\n      .gmtof-seg button{flex:1;min-width:100px;border:1.5px solid #e5e7eb;background:#fff;border-radius:10px;padding:9px 6px;font-size:12px;font-weight:800;cursor:pointer;font-family:inherit;color:#5b6472;}\n      .gmtof-seg button.on{border-color:#D5001C;background:#fff5f5;color:#D5001C;}\n      .gmtof-row{display:flex;gap:8px;}\n.gmtof-row>*+*{margin-right:8px} .gmtof-row>*{flex:1;}\n      .gmtof-chk{display:flex;align-items:center;gap:7px;font-size:12.5px;font-weight:700;color:#374151;background:#fafafa;border:1px solid #eee;border-radius:10px;padding:8px 10px;cursor:pointer;}\n.gmtof-chk>*+*{margin-right:7px}\n      .gmtof-chk input{width:16px;height:16px;accent-color:#D5001C;}\n      .gmtof-thumbs{display:flex;gap:7px;flex-wrap:wrap;margin-top:7px;}\n.gmtof-thumbs>*{margin:calc(7px / 2) calc(7px / 2)}\n      .gmtof-thumbs .th{position:relative;width:58px;height:58px;border-radius:9px;overflow:hidden;border:1px solid #eee;}\n      .gmtof-thumbs .th img{width:100%;height:100%;object-fit:cover;}\n      .gmtof-thumbs .th button{position:absolute;top:2px;left:2px;width:17px;height:17px;border-radius:50%;background:rgba(0,0,0,.6);color:#fff;border:none;font-size:9px;cursor:pointer;line-height:1;}\n      .gmtof-pk{position:relative;}\n      .gmtof-pk-dd{position:absolute;top:100%;right:0;left:0;background:#fff;border:1px solid #e5e7eb;border-radius:12px;box-shadow:0 12px 34px rgba(0,0,0,.14);z-index:20;max-height:230px;overflow-y:auto;display:none;}\n      .gmtof-pk-dd.open{display:block;}\n      .gmtof-pk-dd .it{padding:9px 12px;font-size:12.5px;cursor:pointer;display:flex;justify-content:space-between;gap:8px;border-bottom:1px solid #f5f5f5;}\n.gmtof-pk-dd .it>*+*{margin-right:8px}\n      .gmtof-pk-dd .it:hover{background:#fafafa;}\n      .gmtof-sel{background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:8px 10px;font-size:12.5px;font-weight:700;color:#166534;display:flex;justify-content:space-between;align-items:center;margin-top:7px;}\n      .gmtof-bi{display:flex;justify-content:space-between;align-items:center;background:#fafafa;border:1px solid #eee;border-radius:9px;padding:7px 10px;font-size:12.5px;margin-top:6px;}\n      .gmtof-note{font-size:11px;color:#5b6472;margin-top:4px;line-height:1.6;}\n    ";
document.head.appendChild(s);
}
function loadOffers() {
return __awaiter(this, void 0, void 0, function () {
return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, rest(DB.main, 'GET', 'gmt_offers?select=*&order=created_at.desc&limit=300')];
case 1:
_offers = (_b.sent()) || [];
return [2];
}
});
});
}
function renderList() {
var list = _root.querySelector('#gmtof-list');
if (!_offers.length) {
list.innerHTML = "<div class=\"gmtof-empty\">\uD83C\uDF81 \u0644\u0627 \u062A\u0648\u062C\u062F \u0639\u0631\u0648\u0636 \u0628\u0639\u062F \u2014 \u0627\u0636\u063A\u0637 \"\u0639\u0631\u0636 \u062C\u062F\u064A\u062F\"</div>";
return;
}
list.innerHTML = _offers.map(function (o) {
var t = targetsOf(o);
var typeChip = o.offer_type === 'bundle' ? '<span class="gmtof-chip c-bundle">باقة</span>' : o.offer_type === 'announce' ? '<span class="gmtof-chip c-announce">إعلاني</span>' : '<span class="gmtof-chip c-single">مفرد</span>';
var stChip = isExpired(o) ? '<span class="gmtof-chip c-exp">منتهي</span>' : o.is_active ? '<span class="gmtof-chip c-on">نشط</span>' : '<span class="gmtof-chip c-off">موقوف</span>';
var tChips = [o.offer_type !== 'announce' ? '<span class="gmtof-chip c-t">نقاط البيع</span>' : '', t.store ? '<span class="gmtof-chip c-t">المتجر</span>' : '', t.site ? '<span class="gmtof-chip c-t">الموقع</span>' : ''].join('');
var img = (o.images && o.images[0]) || o.image_url || '';
var priceLine = o.offer_type === 'announce' ? '' : "<span>\uD83D\uDCB2 ".concat(fmt$(o.offer_price)).concat(o.original_price ? ' <s style="color:#5b6472;">' + fmt$(o.original_price) + '</s>' : '', "</span>");
return "<div class=\"gmtof-card\">\n        <div class=\"gmtof-thumb\">".concat(img ? "<img src=\"".concat(esc(img), "\" loading=\"lazy\">") : '🎁', "</div>\n        <div class=\"gmtof-mid\">\n          <div class=\"gmtof-title\">").concat(esc(o.name || 'عرض'), " ").concat(typeChip, " ").concat(stChip, "</div>\n          <div class=\"gmtof-sub\">").concat(priceLine).concat(o.ends_at ? "<span>\u23F3 ".concat(new Date(o.ends_at).toLocaleDateString('ar-SY'), "</span>") : '<span>بلا انتهاء</span>').concat(tChips, "</div>\n        </div>\n        <div class=\"gmtof-acts\">\n          <button class=\"gmtof-ic ic-n\" title=\"\u0628\u062B \u062A\u064A\u0644\u064A\u063A\u0631\u0627\u0645\" onclick=\"GMTOffersTool._tg('").concat(o.id, "')\">\uD83D\uDCE3</button>\n          <button class=\"gmtof-ic ic-g\" title=\"\u0645\u0634\u0627\u0631\u0643\u0629 \u0648\u0627\u062A\u0633\u0627\u0628\" onclick=\"GMTOffersTool._wa('").concat(o.id, "')\">\uD83D\uDFE2</button>\n          <button class=\"gmtof-ic ic-y\" title=\"").concat(o.is_active ? 'إيقاف' : 'تفعيل', "\" onclick=\"GMTOffersTool._toggle('").concat(o.id, "')\">").concat(o.is_active ? '⏸' : '▶', "</button>\n          <button class=\"gmtof-ic ic-b\" title=\"\u062A\u0639\u062F\u064A\u0644\" onclick=\"GMTOffersTool._edit('").concat(o.id, "')\">\u270F\uFE0F</button>\n          <button class=\"gmtof-ic ic-r\" title=\"\u062D\u0630\u0641\" onclick=\"GMTOffersTool._del('").concat(o.id, "')\">\uD83D\uDDD1</button>\n        </div>\n      </div>");
}).join('');
}
function openForm(offer) {
var _b, _c;
_editing = offer || null;
_bundleItems = [];
_singleProd = null;
_images = offer ? (Array.isArray(offer.images) && offer.images.length ? __spreadArray([], __read(offer.images), false) : (offer.image_url ? [offer.image_url] : [])) : [];
var type = (offer === null || offer === void 0 ? void 0 : offer.offer_type) || 'single';
if ((offer === null || offer === void 0 ? void 0 : offer.offer_type) === 'bundle' && offer.products) {
try {
var a = typeof offer.products === 'string' ? JSON.parse(offer.products) : offer.products;
_bundleItems = (a || []).map(function (x) { return ({ id: x.id, name: x.name, qty: Number(x.qty) || 1, price: Number(x.price) || 0 }); });
}
catch (_) { }
}
if ((offer === null || offer === void 0 ? void 0 : offer.offer_type) === 'single' && offer.product_id)
_singleProd = { id: offer.product_id, name: offer._pname || 'المنتج المرتبط', price: offer.original_price };
var t = offer ? targetsOf(offer) : { store: true, site: true };
var ov = document.createElement('div');
ov.className = 'gmtof-ov';
ov.id = 'gmtof-ov';
ov.innerHTML = "<div class=\"gmtof-modal\">\n      <h3>".concat(offer ? 'تعديل عرض' : 'عرض جديد', " <button class=\"gmtof-x\" onclick=\"GMTOffersTool._close()\">\u2715</button></h3>\n\n      <label class=\"gmtof-lbl\">\u0646\u0648\u0639 \u0627\u0644\u0639\u0631\u0636</label>\n      <div class=\"gmtof-seg\" id=\"gmtof-type\">\n        <button data-t=\"single\" class=\"").concat(type === 'single' ? 'on' : '', "\">\uD83D\uDCB2 \u0633\u0639\u0631\u064A \u0645\u0641\u0631\u062F</button>\n        <button data-t=\"bundle\" class=\"").concat(type === 'bundle' ? 'on' : '', "\">\uD83C\uDF81 \u0628\u0627\u0642\u0629</button>\n        <button data-t=\"announce\" class=\"").concat(type === 'announce' ? 'on' : '', "\">\uD83D\uDCE2 \u0625\u0639\u0644\u0627\u0646\u064A</button>\n      </div>\n\n      <label class=\"gmtof-lbl\">\u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0639\u0631\u0636 *</label>\n      <input class=\"gmtof-in\" id=\"gmtof-name\" value=\"").concat(esc((offer === null || offer === void 0 ? void 0 : offer.name) || ''), "\" placeholder=\"\u0645\u062B\u0627\u0644: \u062E\u0635\u0645 \u062E\u0627\u0635 \u0639\u0644\u0649 Canon R6\">\n\n      <label class=\"gmtof-lbl\">\u0627\u0644\u0648\u0635\u0641</label>\n      <textarea class=\"gmtof-ta\" id=\"gmtof-desc\" placeholder=\"\u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u0639\u0631\u0636 (\u064A\u0638\u0647\u0631 \u0628\u0627\u0644\u0645\u062A\u062C\u0631 \u0648\u0627\u0644\u0645\u0648\u0642\u0639 \u0648\u0627\u0644\u0628\u062B)\">").concat(esc((offer === null || offer === void 0 ? void 0 : offer.description) || ''), "</textarea>\n\n      <div id=\"gmtof-single-wrap\">\n        <label class=\"gmtof-lbl\">\u0627\u0644\u0645\u0646\u062A\u062C \u0627\u0644\u0645\u0631\u062A\u0628\u0637 (\u0645\u0646 \u0627\u0644\u062C\u0631\u062F) *</label>\n        <div class=\"gmtof-pk\">\n          <input class=\"gmtof-in\" id=\"gmtof-psearch\" placeholder=\"\uD83D\uDD0D \u0627\u0628\u062D\u062B \u0628\u0627\u0644\u0627\u0633\u0645 \u0623\u0648 \u0627\u0644\u0628\u0627\u0631\u0643\u0648\u062F...\" autocomplete=\"off\">\n          <div class=\"gmtof-pk-dd\" id=\"gmtof-pdd\"></div>\n        </div>\n        <div id=\"gmtof-psel\"></div>\n      </div>\n\n      <div id=\"gmtof-bundle-wrap\" style=\"display:none;\">\n        <label class=\"gmtof-lbl\">\u0645\u0646\u062A\u062C\u0627\u062A \u0627\u0644\u0628\u0627\u0642\u0629 *</label>\n        <div class=\"gmtof-pk\">\n          <input class=\"gmtof-in\" id=\"gmtof-bsearch\" placeholder=\"\uD83D\uDD0D \u0623\u0636\u0641 \u0645\u0646\u062A\u062C\u0627\u064B \u0628\u0627\u0644\u0627\u0633\u0645 \u0623\u0648 \u0627\u0644\u0628\u0627\u0631\u0643\u0648\u062F...\" autocomplete=\"off\">\n          <div class=\"gmtof-pk-dd\" id=\"gmtof-bdd\"></div>\n        </div>\n        <div id=\"gmtof-blist\"></div>\n      </div>\n\n      <div class=\"gmtof-row\" id=\"gmtof-price-row\">\n        <div><label class=\"gmtof-lbl\">\u0633\u0639\u0631 \u0627\u0644\u0639\u0631\u0636 *</label><input class=\"gmtof-in\" id=\"gmtof-price\" type=\"number\" min=\"0\" step=\"0.01\" value=\"").concat((_b = offer === null || offer === void 0 ? void 0 : offer.offer_price) !== null && _b !== void 0 ? _b : '', "\"></div>\n        <div><label class=\"gmtof-lbl\">\u0627\u0644\u0633\u0639\u0631 \u0627\u0644\u0623\u0635\u0644\u064A</label><input class=\"gmtof-in\" id=\"gmtof-oprice\" type=\"number\" min=\"0\" step=\"0.01\" value=\"").concat((_c = offer === null || offer === void 0 ? void 0 : offer.original_price) !== null && _c !== void 0 ? _c : '', "\"></div>\n      </div>\n\n      <label class=\"gmtof-lbl\">\u0635\u0648\u0631 \u0627\u0644\u0639\u0631\u0636</label>\n      <div style=\"display:flex;gap:7px;\">\n        <button class=\"gmtof-btn g\" type=\"button\" onclick=\"GMTOffersTool._pick()\">\uD83D\uDCE4 \u0631\u0641\u0639 \u0635\u0648\u0631</button>\n        <input class=\"gmtof-in\" id=\"gmtof-imgurl\" placeholder=\"\u0623\u0648 \u0627\u0644\u0635\u0642 \u0631\u0627\u0628\u0637 \u0635\u0648\u0631\u0629 \u0648\u0627\u0636\u063A\u0637 Enter\" style=\"flex:1;\">\n      </div>\n      <div class=\"gmtof-thumbs\" id=\"gmtof-thumbs\"></div>\n      <div class=\"gmtof-note\">\u0627\u0644\u0635\u0648\u0631\u0629 \u0627\u0644\u0623\u0648\u0644\u0649 \u0647\u064A \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629 (\u062A\u0638\u0647\u0631 \u0628\u0646\u0642\u0627\u0637 \u0627\u0644\u0628\u064A\u0639 \u0648\u0627\u0644\u0645\u0648\u0642\u0639 \u0648\u0627\u0644\u0628\u062B).</div>\n\n      <label class=\"gmtof-lbl\">\u062A\u0627\u0631\u064A\u062E \u0627\u0646\u062A\u0647\u0627\u0621 \u0627\u0644\u0639\u0631\u0636</label>\n      <input class=\"gmtof-in\" id=\"gmtof-ends\" type=\"date\" value=\"").concat((offer === null || offer === void 0 ? void 0 : offer.ends_at) ? String(offer.ends_at).slice(0, 10) : '', "\">\n\n      <label class=\"gmtof-lbl\">\u0623\u0647\u062F\u0627\u0641 \u0627\u0644\u0646\u0634\u0631</label>\n      <div class=\"gmtof-row\" style=\"flex-wrap:wrap;\">\n        <label class=\"gmtof-chk\" id=\"gmtof-pos-chip\" style=\"opacity:.9;\"><input type=\"checkbox\" checked disabled> \u0646\u0642\u0627\u0637 \u0627\u0644\u0628\u064A\u0639 + \u0627\u0644\u062C\u0631\u062F <span style=\"font-size:10px;color:#5b6472;\">(\u062A\u0644\u0642\u0627\u0626\u064A \u0644\u0644\u0633\u0639\u0631\u064A)</span></label>\n        <label class=\"gmtof-chk\"><input type=\"checkbox\" id=\"gmtof-t-store\" ").concat(t.store ? 'checked' : '', "> \u0627\u0644\u0645\u062A\u062C\u0631 \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A</label>\n        <label class=\"gmtof-chk\"><input type=\"checkbox\" id=\"gmtof-t-site\" ").concat(t.site ? 'checked' : '', "> \u0627\u0644\u0645\u0648\u0642\u0639 \u0627\u0644\u0631\u0626\u064A\u0633\u064A</label>\n        <label class=\"gmtof-chk\"><input type=\"checkbox\" id=\"gmtof-t-tg\" ").concat(offer ? '' : 'checked', "> \uD83D\uDCE3 \u0628\u062B \u062A\u064A\u0644\u064A\u063A\u0631\u0627\u0645 \u0639\u0646\u062F \u0627\u0644\u062D\u0641\u0638</label>\n      </div>\n\n      <div style=\"display:flex;gap:8px;margin-top:18px;\">\n        <button class=\"gmtof-btn p\" style=\"flex:2;justify-content:center;\" onclick=\"GMTOffersTool._save()\">\uD83D\uDCBE \u062D\u0641\u0638 \u0648\u0646\u0634\u0631</button>\n        <button class=\"gmtof-btn g\" style=\"flex:1;justify-content:center;\" onclick=\"GMTOffersTool._close()\">\u0625\u0644\u063A\u0627\u0621</button>\n      </div>\n      <div class=\"gmtof-note\" id=\"gmtof-status\" style=\"margin-top:10px;\"></div>\n    </div>");
document.body.appendChild(ov);
ov.addEventListener('click', function (e) { if (e.target === ov)
closeForm(); });
ov.querySelectorAll('#gmtof-type button').forEach(function (b) { return b.addEventListener('click', function () {
ov.querySelectorAll('#gmtof-type button').forEach(function (x) { return x.classList.remove('on'); });
b.classList.add('on');
applyType();
}); });
ov.querySelector('#gmtof-imgurl').addEventListener('keydown', function (e) {
if (e.key === 'Enter') {
var v = e.target.value.trim();
if (v) {
_images.push(v);
e.target.value = '';
renderThumbs();
}
}
});
wirePicker('gmtof-psearch', 'gmtof-pdd', function (p) { var _b; _singleProd = p; renderSingleSel(); var op = ov.querySelector('#gmtof-oprice'); if (op && !op.value)
op.value = (_b = p.price) !== null && _b !== void 0 ? _b : ''; });
wirePicker('gmtof-bsearch', 'gmtof-bdd', function (p) { if (!_bundleItems.find(function (x) { return String(x.id) === String(p.id); })) {
_bundleItems.push({ id: p.id, name: p.name, qty: 1, price: Number(p.price) || 0 });
renderBundle();
} });
applyType();
renderThumbs();
renderSingleSel();
renderBundle();
}
function closeForm() { var _b; (_b = document.getElementById('gmtof-ov')) === null || _b === void 0 ? void 0 : _b.remove(); _editing = null; }
function curType() { var _b; return ((_b = document.querySelector('#gmtof-type button.on')) === null || _b === void 0 ? void 0 : _b.dataset.t) || 'single'; }
function applyType() {
var t = curType();
var q = function (id) { return document.getElementById(id); };
q('gmtof-single-wrap').style.display = t === 'single' ? '' : 'none';
q('gmtof-bundle-wrap').style.display = t === 'bundle' ? '' : 'none';
q('gmtof-price-row').style.display = t === 'announce' ? 'none' : '';
q('gmtof-pos-chip').style.display = t === 'announce' ? 'none' : '';
}
function renderThumbs() {
var c = document.getElementById('gmtof-thumbs');
if (!c)
return;
c.innerHTML = _images.map(function (u, i) { return "<div class=\"th\"><img src=\"".concat(esc(u), "\"><button onclick=\"GMTOffersTool._rmImg(").concat(i, ")\">\u2715</button>").concat(i === 0 ? '<div style="position:absolute;bottom:0;inset-inline:0;background:rgba(192,0,18,.85);color:#fff;font-size:8px;text-align:center;font-weight:800;">رئيسية</div>' : '', "</div>"); }).join('');
}
function renderSingleSel() {
var c = document.getElementById('gmtof-psel');
if (!c)
return;
c.innerHTML = _singleProd ? "<div class=\"gmtof-sel\"><span>\u2713 ".concat(esc(_singleProd.name)).concat(_singleProd.price != null ? ' — ' + fmt$(_singleProd.price) : '', "</span><button class=\"gmtof-x\" style=\"width:22px;height:22px;font-size:10px;\" onclick=\"GMTOffersTool._clrSingle()\">\u2715</button></div>") : '';
}
function renderBundle() {
var c = document.getElementById('gmtof-blist');
if (!c)
return;
c.innerHTML = _bundleItems.map(function (it, i) { return "<div class=\"gmtof-bi\"><span style=\"flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;\">".concat(esc(it.name), "</span>\n      <span style=\"display:flex;align-items:center;gap:5px;\">\u00D7 <input type=\"number\" min=\"1\" value=\"").concat(it.qty, "\" style=\"width:52px;border:1px solid #e5e7eb;border-radius:7px;padding:4px 6px;font-family:inherit;\" onchange=\"GMTOffersTool._bqty(").concat(i, ",this.value)\">\n      <button class=\"gmtof-x\" style=\"width:22px;height:22px;font-size:10px;\" onclick=\"GMTOffersTool._brm(").concat(i, ")\">\u2715</button></span></div>"); }).join('');
var op = document.getElementById('gmtof-oprice');
if (op && curType() === 'bundle') {
var sum = _bundleItems.reduce(function (s, x) { return s + (x.price || 0) * (x.qty || 1); }, 0);
if (sum)
op.placeholder = 'تلقائي: ' + sum;
}
}
function wirePicker(inputId, ddId, onPick) {
var _this = this;
var _b;
var inp = document.getElementById(inputId), dd = document.getElementById(ddId);
if (!inp || !dd)
return;
var h;
inp.addEventListener('input', function () {
clearTimeout(h);
var q = inp.value.trim();
if (q.length < 2) {
dd.classList.remove('open');
return;
}
h = setTimeout(function () { return __awaiter(_this, void 0, void 0, function () {
var enc, rows, e_46;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
_b.trys.push([0, 2, , 3]);
enc = encodeURIComponent("%".concat(q, "%"));
return [4, rest(DB.main, 'GET', "products?select=id,name,barcode,price&or=(name.ilike.".concat(enc, ",barcode.ilike.").concat(enc, ")&limit=12"))];
case 1:
rows = _b.sent();
dd.innerHTML = (rows || []).length
? rows.map(function (p) { return "<div class=\"it\" data-p='".concat(esc(JSON.stringify({ id: String(p.id), name: p.name, price: p.price })), "'><span>").concat(esc(p.name), "</span><span style=\"color:#5b6472;font-size:11px;\">").concat(fmt$(p.price), "</span></div>"); }).join('')
: '<div class="it" style="color:#5b6472;cursor:default;">لا نتائج</div>';
dd.classList.add('open');
dd.querySelectorAll('.it[data-p]').forEach(function (el) { return el.addEventListener('click', function () { onPick(JSON.parse(el.dataset.p)); dd.classList.remove('open'); inp.value = ''; }); });
return [3, 3];
case 2:
e_46 = _b.sent();
toast('بحث المنتجات فشل: ' + (window.GMTApiErr ? GMTApiErr.say(e_46) : e_46.message), true);
return [3, 3];
case 3: return [2];
}
});
}); }, 300);
});
(_b = document.getElementById('gmtof-ov')) === null || _b === void 0 ? void 0 : _b.addEventListener('click', function (e) { if (!dd.contains(e.target) && e.target !== inp)
dd.classList.remove('open'); });
}
function save() {
return __awaiter(this, void 0, void 0, function () {
var q, type, name, description, endsDate, ends_at, offer_price, original_price, product_id, products, s, targets, doTG, row, st, setSt, saved, report, e_47, e_48, b, e_49, e_50;
var _b, _c;
return __generator(this, function (_e) {
switch (_e.label) {
case 0:
q = function (id) { return document.getElementById(id); };
type = curType();
name = q('gmtof-name').value.trim();
if (!name)
return [2, toast('عنوان العرض مطلوب', true)];
description = q('gmtof-desc').value.trim() || null;
endsDate = q('gmtof-ends').value;
ends_at = endOfDayISO(endsDate);
offer_price = null, original_price = null, product_id = null, products = null;
if (type !== 'announce') {
offer_price = parseFloat(q('gmtof-price').value);
if (isNaN(offer_price) || offer_price < 0)
return [2, toast('سعر العرض غير صحيح', true)];
original_price = parseFloat(q('gmtof-oprice').value);
if (isNaN(original_price))
original_price = null;
}
if (type === 'single') {
if (!_singleProd)
return [2, toast('اختر المنتج المرتبط بالعرض المفرد', true)];
product_id = String(_singleProd.id);
if (original_price == null && _singleProd.price != null)
original_price = Number(_singleProd.price);
}
if (type === 'bundle') {
if (!_bundleItems.length)
return [2, toast('أضف منتجاً واحداً على الأقل للباقة', true)];
products = JSON.stringify(_bundleItems.map(function (x) { return ({ id: x.id, name: x.name, qty: x.qty }); }));
if (original_price == null) {
s = _bundleItems.reduce(function (a, x) { return a + (x.price || 0) * (x.qty || 1); }, 0);
if (s)
original_price = s;
}
}
targets = { store: q('gmtof-t-store').checked, site: q('gmtof-t-site').checked };
doTG = q('gmtof-t-tg').checked;
row = {
name: name,
description: description,
offer_type: type,
image_url: _images[0] || null, images: _images.length ? _images : null,
offer_price: offer_price,
original_price: original_price,
product_id: product_id,
products: products,
ends_at: ends_at,
is_active: _editing ? _editing.is_active : true,
targets: targets,
};
st = q('gmtof-status');
setSt = function (m) { if (st)
st.textContent = m; };
_e.label = 1;
case 1:
_e.trys.push([1, 19, , 20]);
setSt('حفظ السجل الرئيسي...');
saved = void 0;
if (!_editing) return [3, 3];
return [4, rest(DB.main, 'PATCH', "gmt_offers?id=eq.".concat(_editing.id), row, { Prefer: 'return=representation' })];
case 2:
saved = (_b = (_e.sent())) === null || _b === void 0 ? void 0 : _b[0];
return [3, 5];
case 3: return [4, rest(DB.main, 'POST', 'gmt_offers', row, { Prefer: 'return=representation' })];
case 4:
saved = (_c = (_e.sent())) === null || _c === void 0 ? void 0 : _c[0];
_e.label = 5;
case 5:
if (!saved)
throw new Error('لم يُرجَع السجل');
report = ['نقاط البيع ✓'];
setSt('نشر على المتجر...');
_e.label = 6;
case 6:
_e.trys.push([6, 8, , 9]);
return [4, syncStore(saved, targets.store)];
case 7:
saved = _e.sent();
report.push(targets.store ? 'المتجر ✓' : 'المتجر —');
return [3, 9];
case 8:
e_47 = _e.sent();
report.push('المتجر ✗ (' + e_47.message.slice(0, 60) + ')');
return [3, 9];
case 9:
setSt('نشر على الموقع الرئيسي...');
_e.label = 10;
case 10:
_e.trys.push([10, 12, , 13]);
return [4, syncSite(saved, targets.site)];
case 11:
saved = _e.sent();
report.push(targets.site ? 'الموقع ✓' : 'الموقع —');
return [3, 13];
case 12:
e_48 = _e.sent();
report.push('الموقع ✗ (' + e_48.message.slice(0, 60) + ')');
return [3, 13];
case 13:
if (!doTG) return [3, 17];
setSt('بث تيليغرام...');
_e.label = 14;
case 14:
_e.trys.push([14, 16, , 17]);
return [4, broadcastTG(saved, { isNew: !_editing })];
case 15:
b = _e.sent();
report.push(b && b.auto ? 'تيليغرام: النشر التلقائي ⏳' : 'تيليغرام ⏳ (سجلّ الحملات)');
return [3, 17];
case 16:
e_49 = _e.sent();
report.push('تيليغرام ✗ (' + e_49.message.slice(0, 60) + ')');
return [3, 17];
case 17:
closeForm();
return [4, refresh()];
case 18:
_e.sent();
toast('💾 ' + report.join(' · '), report.some(function (r) { return r.includes('✗'); }));
return [3, 20];
case 19:
e_50 = _e.sent();
setSt('');
toast('فشل الحفظ: ' + (window.GMTApiErr ? GMTApiErr.say(e_50) : e_50.message), true);
return [3, 20];
case 20: return [2];
}
});
});
}
function promoDesc(o) {
var d = o.description || '';
if (o.offer_type !== 'announce' && o.offer_price != null) {
d += (d ? '\n' : '') + "\u0627\u0644\u0633\u0639\u0631: ".concat(fmt$(o.offer_price)) + (o.original_price ? " \u0628\u062F\u0644 ".concat(fmt$(o.original_price)) : '');
}
return d;
}
function syncStore(o, wanted) {
return __awaiter(this, void 0, void 0, function () {
var rec, arr, mid, newMid, _items, upd;
var _b, _c;
return __generator(this, function (_e) {
switch (_e.label) {
case 0: return [4, rest(DB.store, 'GET', "".concat(DB.store.table, "?select=id,offers&id=eq.1"))];
case 1:
rec = (_b = (_e.sent())) === null || _b === void 0 ? void 0 : _b[0];
if (!rec)
throw new Error('سجل المتجر غير موجود');
arr = Array.isArray(rec.offers) ? rec.offers : [];
mid = o.store_offer_id;
arr = arr.filter(function (x) { return x.id !== mid; });
newMid = null;
if (wanted && o.is_active) {
newMid = mid || 'off' + Date.now();
_items = (function () {
var p = o.products;
if (typeof p === 'string') {
try {
p = JSON.parse(p);
}
catch (_) {
p = null;
}
}
if (!Array.isArray(p))
return undefined;
return p.map(function (x) { return ({
name: x.name || x.title || '',
qty: Number(x.qty || 1) || 1,
price: x.price != null ? Number(x.price) : undefined,
image: x.image || x.image_url || (Array.isArray(x.images) ? x.images[0] : undefined),
}); }).filter(function (x) { return x.name; });
})();
arr.unshift({
id: newMid,
title: o.name,
description: promoDesc(o) || undefined,
end_date: o.ends_at ? String(o.ends_at).slice(0, 10) : undefined,
images: o.images || (o.image_url ? [o.image_url] : []),
image: (o.images && o.images[0]) || o.image_url || undefined,
offer_type: o.offer_type || undefined,
price: o.offer_price != null ? Number(o.offer_price) : undefined,
old_price: o.original_price != null ? Number(o.original_price) : undefined,
products: (_items && _items.length) ? _items : undefined,
created_at: o.created_at || new Date().toISOString(),
});
}
return [4, rest(DB.store, 'PATCH', "".concat(DB.store.table, "?id=eq.1"), { offers: arr })];
case 2:
_e.sent();
if (!((newMid || null) !== (mid || null))) return [3, 4];
return [4, rest(DB.main, 'PATCH', "gmt_offers?id=eq.".concat(o.id), { store_offer_id: newMid }, { Prefer: 'return=representation' })];
case 3:
upd = (_c = (_e.sent())) === null || _c === void 0 ? void 0 : _c[0];
return [2, upd || __assign(__assign({}, o), { store_offer_id: newMid })];
case 4: return [2, o];
}
});
});
}
function syncSite(o, wanted) {
return __awaiter(this, void 0, void 0, function () {
var nid, newNid, card, ins, upd;
var _b, _c;
return __generator(this, function (_e) {
switch (_e.label) {
case 0:
nid = o.site_news_id;
newNid = null;
if (!(wanted && o.is_active)) return [3, 5];
card = {
title_ar: o.name,
description_ar: promoDesc(o) || null,
tag_ar: 'عرض خاص', tag_color: '#CC0000',
image_url: (o.images && o.images[0]) || o.image_url || null,
link_url: cfg.storeUrl || null,
published_at: (window.GMTClock ? GMTClock.today() : new Date().toISOString().slice(0, 10)),
};
if (!nid) return [3, 2];
return [4, rest(DB.site, 'PATCH', "".concat(DB.site.table, "?id=eq.").concat(nid), card)];
case 1:
_e.sent();
newNid = nid;
return [3, 4];
case 2: return [4, rest(DB.site, 'POST', DB.site.table, card, { Prefer: 'return=representation' })];
case 3:
ins = (_b = (_e.sent())) === null || _b === void 0 ? void 0 : _b[0];
newNid = (ins === null || ins === void 0 ? void 0 : ins.id) != null ? String(ins.id) : null;
_e.label = 4;
case 4: return [3, 7];
case 5:
if (!nid) return [3, 7];
return [4, rest(DB.site, 'DELETE', "".concat(DB.site.table, "?id=eq.").concat(nid))];
case 6:
_e.sent();
_e.label = 7;
case 7:
if (!((newNid || null) !== (nid || null))) return [3, 9];
return [4, rest(DB.main, 'PATCH', "gmt_offers?id=eq.".concat(o.id), { site_news_id: newNid }, { Prefer: 'return=representation' })];
case 8:
upd = (_c = (_e.sent())) === null || _c === void 0 ? void 0 : _c[0];
return [2, upd || __assign(__assign({}, o), { site_news_id: newNid })];
case 9: return [2, o];
}
});
});
}
function offerText(o) {
var lines = ['🎁 ' + o.name];
if (o.offer_type !== 'announce' && o.offer_price != null)
lines.push('💲 ' + fmt$(o.offer_price) + (o.original_price ? ' بدل ' + fmt$(o.original_price) : ''));
if (o.description)
lines.push(o.description);
if (o.ends_at)
lines.push('⏳ العرض حتى ' + new Date(o.ends_at).toLocaleDateString('ar-SY'));
if (cfg.storeUrl)
lines.push('🛒 ' + cfg.storeUrl);
return lines.join('\n');
}
function mkCall(body) {
return __awaiter(this, void 0, void 0, function () {
var tok, d, r, j;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
tok = '';
try {
tok = localStorage.getItem('gmt_inbox_token') || '';
}
catch (_) { }
if (!tok)
throw new Error('فعّل «صندوق الإشعارات» بحساب الأدمن على هذا الجهاز (مركز الإشعارات) — البثّ يمرّ بالخادم ويُسجَّل');
d = (global.GMT_DB && global.GMT_DB.MAIN) || DB.main;
return [4, fetch(d.url + '/functions/v1/marketing', { method: 'POST',
headers: { apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ token: tok }, body)) })];
case 1:
r = _b.sent();
return [4, r.json().catch(function () { return ({}); })];
case 2:
j = _b.sent();
if (!r.ok || !j.ok)
throw new Error(j.msg || ('HTTP ' + r.status));
return [2, j];
}
});
});
}
function broadcastTG(o, opts) {
return __awaiter(this, void 0, void 0, function () {
var ls, _17, img, lines, j;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (!(opts && opts.isNew && o.is_active !== false && targetsOf(o).store)) return [3, 4];
_b.label = 1;
case 1:
_b.trys.push([1, 3, , 4]);
return [4, mkCall({ action: 'camp_list' })];
case 2:
ls = _b.sent();
if (ls.auto)
return [2, { auto: true }];
return [3, 4];
case 3:
_17 = _b.sent();
return [3, 4];
case 4:
img = (o.images && o.images[0]) || o.image_url || '';
lines = offerText(o).split('\n').slice(1).filter(function (l) { return !cfg.storeUrl || l.indexOf(cfg.storeUrl) === -1; });
return [4, mkCall({ action: 'camp_save', title: String(o.name || '').slice(0, 120), body: lines.join('\n').slice(0, 600),
image_url: /^https:\/\//.test(img) ? img : '', url: 'store.html', topics: ['offers'], channels: ['telegram'], status: 'scheduled' })];
case 5:
j = _b.sent();
return [2, { item: j.item }];
}
});
});
}
function shareWA(o) {
if (window.GMTWhatsApp) {
window.GMTWhatsApp.open('', offerText(o));
return;
}
window.open('https://wa.me/?text=' + encodeURIComponent(offerText(o)), '_blank', 'noopener');
}
function openSettings() {
return __awaiter(this, void 0, void 0, function () {
var su;
return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, (window.GMTAsk ? GMTAsk.prompt : function (m, o) { return Promise.resolve(window.prompt(m, o && o.value)); })('رابط المتجر المنشور (يُرفق بمشاركة واتساب وبطاقة الموقع):', { title: 'إعدادات البثّ', value: cfg.storeUrl || 'https://general-media-tech.github.io/', dir: 'ltr' })];
case 1:
su = _b.sent();
if (su !== null) {
try {
localStorage.setItem(CFG_KEYS.storeUrl, su.trim());
}
catch (_) { }
}
toast('قناة تيليغرام وسجلّ البثّ: إدارة الإشعارات ⇐ الحملات');
return [2];
}
});
});
}
function toggle(id) {
return __awaiter(this, void 0, void 0, function () {
var o, to, saved, t, _18, _19, e_51;
var _b;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
o = _offers.find(function (x) { return String(x.id) === String(id); });
if (!o)
return [2];
to = !o.is_active;
_c.label = 1;
case 1:
_c.trys.push([1, 11, , 12]);
return [4, rest(DB.main, 'PATCH', "gmt_offers?id=eq.".concat(id), { is_active: to }, { Prefer: 'return=representation' })];
case 2:
saved = ((_b = (_c.sent())) === null || _b === void 0 ? void 0 : _b[0]) || __assign(__assign({}, o), { is_active: to });
t = targetsOf(saved);
_c.label = 3;
case 3:
_c.trys.push([3, 5, , 6]);
return [4, syncStore(saved, t.store)];
case 4:
saved = _c.sent();
return [3, 6];
case 5:
_18 = _c.sent();
return [3, 6];
case 6:
_c.trys.push([6, 8, , 9]);
return [4, syncSite(saved, t.site)];
case 7:
saved = _c.sent();
return [3, 9];
case 8:
_19 = _c.sent();
return [3, 9];
case 9: return [4, refresh()];
case 10:
_c.sent();
toast(to ? '▶ فُعّل العرض ونُشر' : '⏸ أُوقف العرض وسُحب من الأسطح');
return [3, 12];
case 11:
e_51 = _c.sent();
toast('فشل: ' + (window.GMTApiErr ? GMTApiErr.say(e_51) : e_51.message), true);
return [3, 12];
case 12: return [2];
}
});
});
}
function del(id) {
return __awaiter(this, void 0, void 0, function () {
var o, _20, _21, e_52;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
o = _offers.find(function (x) { return String(x.id) === String(id); });
if (!o)
return [2];
return [4, (window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); })("\u062D\u0630\u0641 \u0627\u0644\u0639\u0631\u0636 \"".concat(o.name, "\" (\u0646\u0633\u062E\u062A\u0647 \u0628\u0633\u0644\u0651\u0629 \u0627\u0644\u0645\u062D\u0630\u0648\u0641\u0627\u062A) \u0645\u0646 \u0643\u0644 \u0627\u0644\u0623\u0633\u0637\u062D\u061F"))];
case 1:
if (!(_b.sent()))
return [2];
_b.label = 2;
case 2:
_b.trys.push([2, 12, , 13]);
_b.label = 3;
case 3:
_b.trys.push([3, 5, , 6]);
return [4, syncStore(__assign(__assign({}, o), { is_active: false }), false)];
case 4:
_b.sent();
return [3, 6];
case 5:
_20 = _b.sent();
return [3, 6];
case 6:
_b.trys.push([6, 8, , 9]);
return [4, syncSite(__assign(__assign({}, o), { is_active: false }), false)];
case 7:
_b.sent();
return [3, 9];
case 8:
_21 = _b.sent();
return [3, 9];
case 9: return [4, rest(DB.main, 'DELETE', "gmt_offers?id=eq.".concat(id))];
case 10:
_b.sent();
return [4, refresh()];
case 11:
_b.sent();
toast('🗑 حُذف العرض من كل الأسطح');
return [3, 13];
case 12:
e_52 = _b.sent();
toast('فشل الحذف: ' + (window.GMTApiErr ? GMTApiErr.say(e_52) : e_52.message), true);
return [3, 13];
case 13: return [2];
}
});
});
}
function refresh() {
return __awaiter(this, void 0, void 0, function () { var e_53; return __generator(this, function (_b) {
switch (_b.label) {
case 0:
_b.trys.push([0, 2, , 3]);
return [4, loadOffers()];
case 1:
_b.sent();
renderList();
return [3, 3];
case 2:
e_53 = _b.sent();
toast('تحميل العروض فشل: ' + (window.GMTApiErr ? GMTApiErr.say(e_53) : e_53.message), true);
return [3, 3];
case 3: return [2];
}
}); });
}
function mount(containerId) {
return __awaiter(this, void 0, void 0, function () {
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
injectCSS();
_root = document.getElementById(containerId);
if (!_root)
return [2];
_root.classList.add('gmtof');
_root.innerHTML = "\n      <div class=\"gmtof-head\">\n        <h2>\uD83C\uDF81 \u0627\u0644\u0639\u0631\u0648\u0636 \u0627\u0644\u0645\u0648\u062D\u0651\u062F\u0629</h2>\n        <button class=\"gmtof-btn g\" onclick=\"GMTOffersTool._settings()\">\u2699\uFE0F \u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0628\u062B</button>\n        <button class=\"gmtof-btn p\" onclick=\"GMTOffersTool._new()\">\uFF0B \u0639\u0631\u0636 \u062C\u062F\u064A\u062F</button>\n      </div>\n      <div class=\"gmtof-note\" style=\"margin-bottom:10px;\">\u0623\u062F\u0627\u0629 \u0648\u0627\u062D\u062F\u0629 \u0644\u0643\u0644 \u0627\u0644\u0639\u0631\u0648\u0636: \u062A\u064F\u0646\u0634\u0631 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B \u0639\u0644\u0649 \u0646\u0642\u0627\u0637 \u0627\u0644\u0628\u064A\u0639\u060C \u0627\u0644\u0645\u062A\u062C\u0631\u060C \u0648\u0627\u0644\u0645\u0648\u0642\u0639 \u0627\u0644\u0631\u0626\u064A\u0633\u064A \u062D\u0633\u0628 \u0627\u062E\u062A\u064A\u0627\u0631\u0643 \u2014 \u0645\u0639 \u0628\u062B \u062A\u064A\u0644\u064A\u063A\u0631\u0627\u0645 \u0648\u0645\u0634\u0627\u0631\u0643\u0629 \u0648\u0627\u062A\u0633\u0627\u0628.</div>\n      <div id=\"gmtof-list\"><div class=\"gmtof-empty\">\u062C\u0627\u0631\u064D \u0627\u0644\u062A\u062D\u0645\u064A\u0644...</div></div>";
return [4, refresh()];
case 1:
_b.sent();
return [2];
}
});
});
}
global.GMTOffersTool = {
mount: mount,
_new: function () { return openForm(null); },
_edit: function (id) { var o = _offers.find(function (x) { return String(x.id) === String(id); }); if (o)
openForm(o); },
_del: del,
_toggle: toggle,
_tg: function (id) { return __awaiter(_this, void 0, void 0, function () { var o, e_54; return __generator(this, function (_b) {
switch (_b.label) {
case 0:
o = _offers.find(function (x) { return String(x.id) === String(id); });
if (!o)
return [2];
_b.label = 1;
case 1:
_b.trys.push([1, 3, , 4]);
return [4, broadcastTG(o)];
case 2:
_b.sent();
toast('📣 أُرسل لحملات تيليغرام — يُنشر خلال دقيقة (إدارة الإشعارات ⇐ الحملات)');
return [3, 4];
case 3:
e_54 = _b.sent();
toast('تيليغرام: ' + (window.GMTApiErr ? GMTApiErr.say(e_54) : e_54.message), true);
return [3, 4];
case 4: return [2];
}
}); }); },
_wa: function (id) { var o = _offers.find(function (x) { return String(x.id) === String(id); }); if (o)
shareWA(o); },
_save: save,
_close: closeForm,
_settings: openSettings,
_rmImg: function (i) { _images.splice(i, 1); renderThumbs(); },
_clrSingle: function () { _singleProd = null; renderSingleSel(); },
_bqty: function (i, v) { if (_bundleItems[i])
_bundleItems[i].qty = Math.max(1, parseInt(v) || 1); renderBundle(); },
_brm: function (i) { _bundleItems.splice(i, 1); renderBundle(); },
_pick: function () {
var inp = document.getElementById('gmtof-file');
if (!inp) {
inp = document.createElement('input');
inp.type = 'file';
inp.accept = 'image/*';
inp.multiple = true;
inp.id = 'gmtof-file';
inp.style.display = 'none';
document.body.appendChild(inp);
}
inp.value = '';
inp.onchange = function () { return __awaiter(_this, void 0, void 0, function () {
var files, files_1, files_1_1, f, _b, _c, e_55, e_56_1;
var e_56, _e;
return __generator(this, function (_f) {
switch (_f.label) {
case 0:
files = Array.from(inp.files || []);
if (!files.length)
return [2];
toast('جاري رفع ' + files.length + ' صورة...');
_f.label = 1;
case 1:
_f.trys.push([1, 8, 9, 10]);
files_1 = __values(files), files_1_1 = files_1.next();
_f.label = 2;
case 2:
if (!!files_1_1.done) return [3, 7];
f = files_1_1.value;
_f.label = 3;
case 3:
_f.trys.push([3, 5, , 6]);
_c = (_b = _images).push;
return [4, uploadImage(f)];
case 4:
_c.apply(_b, [_f.sent()]);
renderThumbs();
return [3, 6];
case 5:
e_55 = _f.sent();
toast(e_55.message, true);
return [3, 6];
case 6:
files_1_1 = files_1.next();
return [3, 2];
case 7: return [3, 10];
case 8:
e_56_1 = _f.sent();
e_56 = { error: e_56_1 };
return [3, 10];
case 9:
try {
if (files_1_1 && !files_1_1.done && (_e = files_1.return)) _e.call(files_1);
}
finally { if (e_56) throw e_56.error; }
return [7];
case 10:
toast('اكتمل الرفع ✓');
return [2];
}
});
}); };
inp.click();
},
};
})(window);
;
(function () {
'use strict';
if (window.GMTDraft)
return;
var KEY = 'gmt_purchase_draft';
var DB = 'gmt_drafts', STORE = 'drafts';
var timer = null, lastJSON = '';
function idb() {
return new Promise(function (res, rej) {
if (!window.indexedDB)
return rej();
var r = indexedDB.open(DB, 1);
r.onupgradeneeded = function () { r.result.createObjectStore(STORE); };
r.onsuccess = function () { res(r.result); };
r.onerror = function () { rej(r.error); };
});
}
function put(v) {
return idb().then(function (db) {
return new Promise(function (res) {
var tx = db.transaction(STORE, 'readwrite');
tx.objectStore(STORE).put(v, KEY);
tx.oncomplete = res;
tx.onerror = res;
});
}).catch(function () {
try {
localStorage.setItem(KEY, JSON.stringify(v));
}
catch (e) { }
});
}
function get() {
return idb().then(function (db) {
return new Promise(function (res) {
var rq = db.transaction(STORE, 'readonly').objectStore(STORE).get(KEY);
rq.onsuccess = function () { res(rq.result || null); };
rq.onerror = function () { res(null); };
});
}).catch(function () {
try {
return JSON.parse(localStorage.getItem(KEY) || 'null');
}
catch (e) {
return null;
}
});
}
function del() {
idb().then(function (db) {
var tx = db.transaction(STORE, 'readwrite');
tx.objectStore(STORE).delete(KEY);
}).catch(function () { });
try {
localStorage.removeItem(KEY);
}
catch (e) { }
}
var FIELDS = ['in-supplier', 'in-sup-inv', 'in-date', 'in-eta', 'in-ship', 'in-track',
'in-notes', 'in-sup-phone', 'in-sup-address', 'in-sup-contact',
'in-currency', 'in-sector', 'cost-transport', 'cost-shipping',
'cost-customs', 'cost-local', 'in-cash-payment'];
function modalOpen() {
var m = document.getElementById('addModal');
return !!(m && !m.classList.contains('hidden'));
}
function snapshot() {
if (typeof window.cart === 'undefined' || !Array.isArray(window.cart))
return null;
if (!window.cart.length)
return null;
if (!modalOpen())
return null;
var form = {};
FIELDS.forEach(function (id) {
var el = document.getElementById(id);
if (el)
form[id] = el.value;
});
var row = (window.editId && typeof window._shipById === 'function') ? window._shipById(window.editId) : null;
return {
at: new Date().toISOString(),
invType: window.invType || 'germany',
editId: window.editId || null,
invNum: row ? (row.inv_number || '') : '',
cart: window.cart,
form: form
};
}
var baseJSON = '';
function baseline() {
var s = snapshot();
baseJSON = s ? (JSON.stringify(s.cart) + JSON.stringify(s.form)) : '';
lastJSON = baseJSON;
}
function save() {
var s = snapshot();
if (!s)
return;
var j = JSON.stringify(s.cart) + JSON.stringify(s.form);
if (j === lastJSON)
return;
if (j === baseJSON) {
lastJSON = j;
del();
return;
}
lastJSON = j;
put(s);
badge('💾 مسودة محفوظة بجهازك · ' + new Date().toLocaleTimeString('ar-SY'));
}
function badge(txt) {
var b = document.getElementById('gmt-draft-badge');
if (!b) {
b = document.createElement('div');
b.id = 'gmt-draft-badge';
b.style.cssText = 'position:fixed;bottom:12px;left:12px;z-index:9998;background:#111;color:#fff;' +
'padding:6px 12px;border-radius:12px;font:700 11px/1.4 Cairo,Arial;opacity:.85;pointer-events:none;';
document.body.appendChild(b);
}
b.textContent = txt;
b.style.display = 'block';
clearTimeout(b._t);
b._t = setTimeout(function () { b.style.display = 'none'; }, 2500);
}
function waitShips(ms) {
return new Promise(function (res) {
var t0 = Date.now();
(function tick() {
if (window._shipsLoaded || Date.now() - t0 > ms)
return res(!!window._shipsLoaded);
setTimeout(tick, 250);
})();
});
}
function offerRestore() {
get().then(function (d) {
return __awaiter(this, void 0, void 0, function () {
var ask, loaded, row, when, sup, what, ok;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (!d || !d.cart || !d.cart.length)
return [2];
ask = window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); };
return [4, waitShips(15000)];
case 1:
loaded = _b.sent();
row = (d.editId && typeof window._shipById === 'function') ? window._shipById(d.editId) : null;
if (d.editId && loaded && (!row || row.inv_type === 'instant')) {
del();
badge(!row ? '🗑️ حُذفت مسودة قديمة لفاتورةٍ لم تعد موجودة' : '🗑️ حُذفت مسودة قديمة لفاتورةٍ فورية (تُعدَّل من معاينتها)');
return [2];
}
if (d.editId && !loaded)
return [2];
when = new Date(d.at).toLocaleString('ar-SY');
sup = (d.form && d.form['in-supplier']) || '';
what = row ? ('تعديل الفاتورة ' + (row.inv_number || '') + (row.supplier ? ' · ' + row.supplier : ''))
: ('فاتورة استيراد جديدة' + (d.invType === 'china' ? ' (الصين)' : ' (أوروبا)') + (sup ? ' · ' + sup : ''));
return [4, ask('💾 وُجدت مسودة فاتورة غير محفوظة سحابياً\n\n' +
'ما هي: ' + what + '\n' +
'التاريخ: ' + when + '\n' +
'عدد الأصناف: ' + d.cart.length + '\n\n' +
'هل تستعيدها؟\n(«إلغاء» = حذفها نهائياً)')];
case 2:
ok = _b.sent();
if (!ok) {
del();
return [2];
}
try {
if (row && typeof window.openEdit === 'function')
window.openEdit(row.id);
else if (typeof window.openAddModal === 'function')
window.openAddModal();
window.cart = d.cart;
if (typeof window.setType === 'function' && (d.invType === 'china' || d.invType === 'germany'))
window.setType(d.invType);
Object.keys(d.form || {}).forEach(function (id) {
var el = document.getElementById(id);
if (el)
el.value = d.form[id];
});
if (typeof window.updateTotalCosts === 'function') {
try {
window.updateTotalCosts();
}
catch (_) { }
}
if (typeof window.renderCart === 'function')
window.renderCart();
else if (typeof window.render === 'function')
window.render();
if (typeof window.updateSum === 'function') {
try {
window.updateSum();
}
catch (_) { }
}
badge('✅ استُعيدت المسودة');
}
catch (e) {
console.warn('[gmt-draft] restore:', e);
}
return [2];
}
});
});
});
}
function hookSave() {
if (typeof window.saveShipment !== 'function')
return false;
var orig = window.saveShipment;
window.saveShipment = function () {
var arguments_3 = arguments;
return __awaiter(this, void 0, void 0, function () {
var r;
return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, orig.apply(this, arguments_3)];
case 1:
r = _b.sent();
del();
lastJSON = '';
return [2, r];
}
});
});
};
return true;
}
window.GMTDraft = { save: save, clear: del, restore: offerRestore, baseline: baseline };
document.addEventListener('DOMContentLoaded', function () {
if (!/06_PURCHASES|المشتريات|purchases/i.test(location.pathname + document.title))
return;
timer = setInterval(save, 4000);
document.addEventListener('input', function () { clearTimeout(save._d); save._d = setTimeout(save, 900); });
var tries = 0;
var h = setInterval(function () { if (hookSave() || ++tries > 20)
clearInterval(h); }, 300);
setTimeout(offerRestore, 1200);
});
window.addEventListener('beforeunload', save);
})();
;
(function () {
'use strict';
var jump = function () { try {
if (window.GMTGuide)
window.GMTGuide.start();
}
catch (_) { } return false; };
['showWelcomeSlides', 'showWelcomeSlidesForce', 'gmtWelcomeNext', 'gmtWelcomePrev',
'gmtWelcomeGoTo', 'gmtWelcomeClose', 'gmtWelcomeDone', 'gmtWelcomeTouchStart', 'gmtWelcomeTouchEnd',
'startInteractiveTraining']
.forEach(function (n) { try {
window[n] = jump;
}
catch (_) { } });
})();
;
(function () {
'use strict';
var jump = function () { if (window.GMTGuide)
window.GMTGuide.start(); };
window.GMTTour = function GMTTour() {
return { start: jump, restart: jump, stop: function () { }, next: function () { }, prev: function () { }, goTo: function () { } };
};
window.GMTTour.disabled = true;
if (typeof window.startInteractiveTraining !== 'function') {
window.startInteractiveTraining = function () { jump(); };
}
if (!window._gmtTour) {
window._gmtTour = { start: jump, restart: jump, stop: function () { }, next: function () { }, prev: function () { } };
}
})();
;
(function () {
'use strict';
var open = function () { if (window.GMTGuide)
window.GMTGuide.index(); };
window.GMTScenarios = { mount: open, open: open, start: open, disabled: true };
})();
;
(function () {
'use strict';
if (window.GMTGuide && window.GMTGuide.version >= 4)
return;
var VERSION = 4.0;
var RED = (window.GMTBrand && GMTBrand.red()) || '#D5001C';
var FONT = (window.GMTBrand && GMTBrand.get('font')) || 'Cairo, system-ui, "Segoe UI", Tahoma, sans-serif';
var SPEC = {};
var LS = function (k) { return 'gmt_guide4_' + k + '_' + (SPEC.id || 'page'); };
var reduce = false;
try {
reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
catch (e) { }
function styles() {
if (document.getElementById('gg4-css'))
return;
var s = document.createElement('style');
s.id = 'gg4-css';
s.textContent = [
'@keyframes gg-in{from{opacity:0;transform:translateY(26px) scale(.97)}to{opacity:1;transform:none}}',
'@keyframes gg-out{to{opacity:0;transform:translateY(-18px) scale(.98)}}',
'@keyframes gg-pop{0%{opacity:0;transform:translateY(14px)}100%{opacity:1;transform:none}}',
'@keyframes gg-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}',
'@keyframes gg-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-11px)}}',
'@keyframes gg-spin{to{transform:rotate(360deg)}}',
'@keyframes gg-grad{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}',
'@keyframes gg-rise{from{opacity:0;transform:translateY(30px)}to{opacity:.55;transform:translateY(-40px)}}',
'@keyframes gg-blink{0%,100%{box-shadow:0 0 0 0 rgba(192,0,18,.75)}50%{box-shadow:0 0 0 14px rgba(192,0,18,0)}}',
'@keyframes gg-bar{from{width:0}to{width:100%}}',
".gg4{position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483000;direction:rtl;font-family:" + FONT + ';',
'color:#0f1219;display:flex;flex-direction:column;overflow:hidden;',
'background:radial-gradient(700px 380px at 100% 0,rgba(213,0,28,.10),transparent 62%),radial-gradient(600px 360px at 0 100%,rgba(30,41,59,.06),transparent 60%),linear-gradient(180deg,#fff,#f4f6f9)}',
'.gg4 *{box-sizing:border-box}',
'.gg4-orb{position:absolute;border-radius:50%;filter:blur(70px);opacity:.10;pointer-events:none}',
'.gg4-p{position:absolute;bottom:-10px;width:4px;height:4px;border-radius:50%;background:rgba(213,0,28,.22);animation:gg-rise linear infinite;pointer-events:none}',
".gg4-splash{position:absolute;top:0;right:0;bottom:0;left:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;z-index:9;background:linear-gradient(180deg,#fff,#f4f6f9)}\n.gg4-splash>*+*{margin-top:20px}",
'.gg4-logo{width:132px;height:132px;border-radius:32px;object-fit:cover;animation:gg-pulse 2s ease-in-out infinite;background:#fff;padding:10px;box-shadow:0 1px 2px rgba(15,18,25,.05),0 18px 44px rgba(15,18,25,.10)}',
'.gg4-logo-f{width:132px;height:132px;border-radius:32px;display:flex;align-items:center;justify-content:center;font-size:54px;font-weight:900;',
'background:linear-gradient(135deg,' + RED + ',#7a000c);animation:gg-pulse 2s ease-in-out infinite}',
'.gg4-sbar{width:230px;height:5px;border-radius:99px;background:rgba(15,18,25,.08);overflow:hidden}',
'.gg4-sbar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,' + RED + ',#ff5a6a);animation:gg-bar 1.5s ease forwards}',
'.gg4-stxt{font-size:13px;font-weight:800;color:#5b6472}',
".gg4-top{position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 18px}\n.gg4-top>*+*{margin-right:10px}",
".gg4-brand{display:flex;align-items:center;gap:9px;font-weight:900;font-size:14px}\n.gg4-brand>*+*{margin-right:9px}",
'.gg4-dot{width:9px;height:9px;border-radius:50%;background:' + RED + ';box-shadow:0 0 12px ' + RED + '}',
'.gg4-x{background:#fff;border:1px solid rgba(15,18,25,.1);color:#0f1219;border-radius:12px;',
'padding:8px 15px;font:inherit;font-weight:800;font-size:12.5px;cursor:pointer;transition:.18s}',
'.gg4-x:hover{border-color:#D5001C;color:#D5001C}',
'.gg4-stage{position:relative;z-index:3;flex:1;display:flex;align-items:center;justify-content:center;padding:8px 22px 4px;overflow:hidden}',
".gg4-slide{width:100%;max-width:1180px;display:-webkit-flex;display:flex;-webkit-flex-wrap:nowrap;flex-wrap:nowrap;display:grid;grid-template-columns:1.05fr .95fr;grid-gap:44px;gap:44px;align-items:center;animation:gg-in .55s cubic-bezier(.2,.8,.25,1) both}\n@supports not (display:grid){.gg4-slide>*{-webkit-flex:0 1 auto;flex:0 1 auto;margin:calc(44px / 2) calc(44px / 2)}.gg4-slide>*:nth-child(1){-webkit-flex:1 1 0px;flex:1 1 0px;min-width:0}.gg4-slide>*:nth-child(2){-webkit-flex:1 1 0px;flex:1 1 0px;min-width:0}}",
'.gg4-slide.out{animation:gg-out .28s ease forwards}',
'@media(max-width:900px){.gg4-slide{grid-template-columns:1fr;gap:18px;text-align:center}.gg4-art{order:-1;min-height:180px!important}}',
'.gg4-badge{display:inline-flex;align-items:center;gap:6px;padding:6px 13px;border-radius:99px;font-size:11px;font-weight:900;',
'background:#fff1f2;border:1px solid rgba(213,0,28,.22);color:#D5001C;margin-bottom:14px;animation:gg-pop .5s .1s both}',
'.gg4-h{font-size:clamp(24px,4.1vw,42px);font-weight:900;line-height:1.28;margin:0 0 14px;animation:gg-pop .5s .18s both;',
'color:#0f1219}',
'.gg4-b{font-size:clamp(14px,1.6vw,17px);line-height:2;color:#4b5563;margin:0 0 18px;animation:gg-pop .5s .26s both}',
'.gg4-b b{color:#0f1219}',
".gg4-ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:9px}\n.gg4-ul>*+*{margin-top:9px}",
'.gg4-li{display:flex;gap:11px;align-items:flex-start;text-align:right;background:#fff;',
'border:1px solid rgba(15,18,25,.08);border-radius:15px;padding:12px 14px;font-size:13.5px;line-height:1.85;color:#334155;box-shadow:0 1px 2px rgba(15,18,25,.04);animation:gg-pop .5s both}',
'.gg4-li i{font-style:normal;font-size:20px;flex-shrink:0}',
'.gg4-li b{color:#0f1219}',
'.gg4-warn{background:#fff1f2;border-color:rgba(213,0,28,.25)}',
'.gg4-art{position:relative;display:flex;align-items:center;justify-content:center;min-height:270px;animation:gg-pop .6s .12s both}',
'.gg4-art svg{width:100%;max-width:400px;height:auto;overflow:visible}',
'.gg4-emoji{font-size:clamp(88px,15vw,164px);animation:gg-float 3.6s ease-in-out infinite}',
'.gg4-ring{position:absolute;border:2px solid rgba(192,0,18,.28);border-radius:50%;animation:gg-spin 22s linear infinite}',
".gg4-bot{position:relative;z-index:3;padding:14px 18px 20px;display:flex;flex-direction:column;gap:11px}\n.gg4-bot>*+*{margin-top:11px}",
'.gg4-prog{height:4px;border-radius:99px;background:rgba(15,18,25,.08);overflow:hidden}',
'.gg4-prog i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,' + RED + ',#ff6b7a);transition:width .4s cubic-bezier(.2,.8,.25,1)}',
".gg4-nav{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}\n.gg4-nav>*{margin:calc(10px / 2) calc(10px / 2)}",
".gg4-dots{display:flex;gap:6px;flex-wrap:wrap}\n.gg4-dots>*{margin:calc(6px / 2) calc(6px / 2)}",
'.gg4-d{width:9px;height:9px;border-radius:50%;background:rgba(15,18,25,.14);cursor:pointer;transition:.25s;border:0;padding:0}',
'.gg4-d.on{width:26px;border-radius:99px;background:' + RED + '}',
".gg4-btns{display:flex;gap:8px;flex-wrap:wrap}\n.gg4-btns>*{margin:calc(8px / 2) calc(8px / 2)}",
'.gg4-btn{border:0;border-radius:13px;padding:11px 20px;font:inherit;font-weight:900;font-size:13px;cursor:pointer;transition:.18s}',
'.gg4-btn:active{transform:scale(.96)}',
'.gg4-primary{background:' + RED + ';color:#fff;box-shadow:0 10px 26px rgba(192,0,18,.35)}',
'.gg4-ghost{background:#fff;color:#0f1219;border:1px solid rgba(15,18,25,.1)}',
".gg4-idx{position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483100;background:rgba(247,248,250,.97);backdrop-filter:blur(10px);overflow:auto;padding:16px;",
'direction:rtl;font-family:' + FONT + ';color:#0f1219;animation:gg-in .3s ease both}',
'.gg4-sheet{max-width:1080px;margin:0 auto;background:#fff;border:1px solid rgba(15,18,25,.08);box-shadow:0 10px 30px rgba(15,18,25,.06);border-radius:22px;overflow:hidden}',
'.gg4-sh-h{padding:16px 18px;background:#fff;border-bottom:1px solid rgba(15,18,25,.08);position:sticky;top:0;z-index:2}',
'.gg4-tab{background:#f7f8fa;border:1px solid rgba(15,18,25,.1);color:#334155;border-radius:11px;',
'padding:8px 13px;font:inherit;font-weight:800;font-size:12px;cursor:pointer;transition:.16s}',
'.gg4-tab.on{background:' + RED + ';color:#fff;border-color:transparent}',
'.gg4-search{width:100%;margin-top:10px;background:#f7f8fa;border:1px solid rgba(15,18,25,.1);',
'border-radius:13px;padding:11px 14px;color:#0f1219;font:inherit;font-size:13px}',
'.gg4-search::placeholder{color:#9aa1ad}',
".gg4-grid{padding:16px 18px 26px;display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));grid-gap:12px;gap:12px}\n@supports not (display:grid){.gg4-grid>*{box-sizing:border-box;-webkit-flex:1 1 300px;flex:1 1 300px;margin:calc(12px / 2) calc(12px / 2)}}",
'.gg4-card{background:#fff;border:1px solid rgba(15,18,25,.08);box-shadow:0 1px 2px rgba(15,18,25,.04);border-radius:16px;padding:14px 15px;animation:gg-pop .35s both}',
'.gg4-card h4{margin:0 0 8px;font-size:14.5px;font-weight:900;color:#0f1219}',
'.gg4-card p{margin:0 0 6px;font-size:12.5px;line-height:1.95;color:#4b5563}',
'.gg4-lbl{color:#D5001C;font-weight:900}',
'.gg4-show{margin-top:8px;background:#fff1f2;border:1px solid rgba(213,0,28,.25);color:#D5001C;',
'border-radius:10px;padding:7px 12px;font:inherit;font-weight:800;font-size:11.5px;cursor:pointer}',
'.gg4-hl{outline:3px solid ' + RED + '!important;outline-offset:2px;',
'border-radius:12px!important;animation:gg-blink 1.1s ease-in-out 3!important;scroll-margin:120px}',
'.gg4-fab{position:fixed;left:14px;bottom:14px;z-index:2147482000;background:' + RED + ';color:#fff;border:0;',
'border-radius:50%;width:52px;height:52px;font-size:22px;cursor:pointer;box-shadow:0 10px 28px rgba(192,0,18,.45);',
'display:flex;align-items:center;justify-content:center;transition:.2s}',
'.gg4-fab:hover{transform:scale(1.09)}',
reduce ? '.gg4,.gg4 *{animation:none!important;transition:none!important}' : ''
].join('\n');
document.head.appendChild(s);
}
var ART = {
sell: '<svg viewBox="0 0 300 220">' +
'<rect x="60" y="80" width="120" height="90" rx="14" fill="' + RED + '" opacity=".9"/>' +
'<path d="M85 80 L95 45 M155 80 L145 45" stroke="#0f1219" stroke-width="7" stroke-linecap="round" opacity=".55"/>' +
'<rect x="185" y="40" width="76" height="104" rx="9" fill="#eef1f5" stroke="#cbd5e1" opacity=".95">' +
'<animate attributeName="y" values="40;30;40" dur="3s" repeatCount="indefinite"/></rect>' +
'<g stroke="' + RED + '" stroke-width="4" stroke-linecap="round">' +
'<line x1="197" y1="62" x2="249" y2="62"><animate attributeName="x2" values="197;249" dur="1.4s" repeatCount="indefinite"/></line>' +
'<line x1="197" y1="80" x2="235" y2="80"><animate attributeName="x2" values="197;235" dur="1.7s" repeatCount="indefinite"/></line>' +
'<line x1="197" y1="98" x2="249" y2="98"><animate attributeName="x2" values="197;249" dur="2s" repeatCount="indefinite"/></line></g>' +
'<circle cx="90" cy="188" r="12" fill="#0f1219"/><circle cx="152" cy="188" r="12" fill="#0f1219"/></svg>',
stock: '<svg viewBox="0 0 300 220"><g fill="' + RED + '" opacity=".92">' +
'<rect x="40" y="140" width="66" height="60" rx="9"><animate attributeName="y" values="220;140" dur="1s" fill="freeze"/></rect>' +
'<rect x="117" y="140" width="66" height="60" rx="9" opacity=".78"><animate attributeName="y" values="220;140" dur="1.2s" fill="freeze"/></rect>' +
'<rect x="194" y="140" width="66" height="60" rx="9" opacity=".6"><animate attributeName="y" values="220;140" dur="1.4s" fill="freeze"/></rect>' +
'<rect x="78" y="76" width="66" height="60" rx="9" opacity=".85"><animate attributeName="y" values="220;76" dur="1.7s" fill="freeze"/></rect>' +
'<rect x="155" y="76" width="66" height="60" rx="9" opacity=".7"><animate attributeName="y" values="220;76" dur="2s" fill="freeze"/></rect></g></svg>',
watch: '<svg viewBox="0 0 300 220"><g fill="none" stroke="' + RED + '" stroke-width="2.5">' +
'<circle cx="150" cy="110" r="40" opacity=".9"/>' +
'<circle cx="150" cy="110" r="60" opacity=".5"><animate attributeName="r" values="45;92" dur="2.6s" repeatCount="indefinite"/>' +
'<animate attributeName="opacity" values=".65;0" dur="2.6s" repeatCount="indefinite"/></circle>' +
'<circle cx="150" cy="110" r="60" opacity=".5"><animate attributeName="r" values="45;92" dur="2.6s" begin="1.3s" repeatCount="indefinite"/>' +
'<animate attributeName="opacity" values=".65;0" dur="2.6s" begin="1.3s" repeatCount="indefinite"/></circle></g>' +
'<path d="M96 110q54-46 108 0-54 46-108 0z" fill="#eef1f5" stroke="#cbd5e1" opacity=".95"/>' +
'<circle cx="150" cy="110" r="19" fill="' + RED + '"/><circle cx="150" cy="110" r="8" fill="#0a0d14"/>' +
'<circle cx="157" cy="103" r="4" fill="#eef1f5" stroke="#cbd5e1" opacity=".95"/></svg>',
shield: '<svg viewBox="0 0 300 220">' +
'<path d="M150 26 L228 58 v58c0 46-34 74-78 88-44-14-78-42-78-88V58z" fill="' + RED + '" opacity=".14"/>' +
'<path d="M150 26 L228 58 v58c0 46-34 74-78 88-44-14-78-42-78-88V58z" fill="none" stroke="' + RED + '" stroke-width="6"' +
' stroke-dasharray="600" stroke-dashoffset="600"><animate attributeName="stroke-dashoffset" values="600;0" dur="2s" fill="freeze"/></path>' +
'<path d="M115 112 l24 26 48-56" fill="none" stroke="#0f1219" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"' +
' stroke-dasharray="130" stroke-dashoffset="130"><animate attributeName="stroke-dashoffset" values="130;0" dur="1s" begin="1.6s" fill="freeze"/></path></svg>',
warn: '<svg viewBox="0 0 300 220">' +
'<path d="M150 30 L262 196 H38 Z" fill="' + RED + '" opacity=".9"/>' +
'<rect x="141" y="86" width="18" height="56" rx="9" fill="#fff"/><circle cx="150" cy="164" r="11" fill="#fff"/></svg>',
ok: '<svg viewBox="0 0 300 220">' +
'<circle cx="150" cy="110" r="72" fill="none" stroke="#15803d" stroke-width="7" stroke-dasharray="460" stroke-dashoffset="460">' +
'<animate attributeName="stroke-dashoffset" values="460;0" dur="1.2s" fill="freeze"/></circle>' +
'<path d="M112 112 l26 28 52-60" fill="none" stroke="#15803d" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"' +
' stroke-dasharray="140" stroke-dashoffset="140"><animate attributeName="stroke-dashoffset" values="140;0" dur=".7s" begin="1s" fill="freeze"/></path></svg>',
flow: '<svg viewBox="0 0 300 220">' +
'<path id="ggpath" d="M30 180 C90 180 80 60 150 60 C220 60 210 180 270 180" fill="none" stroke="' + RED + '" stroke-width="4" opacity=".45" stroke-dasharray="8 8"/>' +
'<rect x="8" y="164" width="44" height="34" rx="8" fill="#eef1f5" stroke="#cbd5e1" opacity=".95"/>' +
'<rect x="248" y="164" width="44" height="34" rx="8" fill="#eef1f5" stroke="#cbd5e1" opacity=".95"/>' +
'<rect x="128" y="40" width="44" height="38" rx="8" fill="#eef1f5" stroke="#cbd5e1" opacity=".95"/>' +
'<circle r="9" fill="' + RED + '"><animateMotion dur="3s" repeatCount="indefinite"><mpath href="#ggpath"/></animateMotion></circle>' +
'<circle r="7" fill="#ff6b7a" opacity=".8"><animateMotion dur="3s" begin="1s" repeatCount="indefinite"><mpath href="#ggpath"/></animateMotion></circle>' +
'<circle r="5" fill="#0f1219" opacity=".35"><animateMotion dur="3s" begin="2s" repeatCount="indefinite"><mpath href="#ggpath"/></animateMotion></circle></svg>'
};
function artFor(sl) {
var rings = '<div class="gg4-ring" style="width:290px;height:290px"></div>' +
'<div class="gg4-ring" style="width:360px;height:360px;animation-direction:reverse"></div>';
if (sl.art && ART[sl.art])
return rings + ART[sl.art];
return rings + '<div class="gg4-emoji">' + (sl.icon || '🎓') + '</div>';
}
var host = null, i = 0, timer = null, paused = false;
function slides() {
return (SPEC.slides && SPEC.slides.length) ? SPEC.slides : [{
icon: '🎓', title: 'أهلاً بك',
body: 'لم تُضف شاشات تعريفية لهذه الصفحة بعد. افتح <b>🔘 الأزرار</b> لتعرف ماذا يفعل كل زر.',
ms: 9000
}];
}
function bg() {
var h = '<div class="gg4-orb" style="width:420px;height:420px;background:' + RED + ';top:-130px;right:-110px"></div>' +
'<div class="gg4-orb" style="width:340px;height:340px;background:#2b4bff;bottom:-120px;left:-90px;opacity:.18"></div>';
if (!reduce) {
for (var k = 0; k < 16; k++) {
h += '<div class="gg4-p" style="left:' + (5 + Math.random() * 90).toFixed(1) + '%;animation-duration:' +
(5 + Math.random() * 7).toFixed(1) + 's;animation-delay:' + (Math.random() * 6).toFixed(1) + 's"></div>';
}
}
return h;
}
function render() {
var L = slides(), sl = L[i], last = (i === L.length - 1);
var stage = host.querySelector('.gg4-stage');
var old = stage.querySelector('.gg4-slide');
if (old)
old.classList.add('out');
var d = document.createElement('div');
d.className = 'gg4-slide';
d.innerHTML =
'<div class="gg4-txt">' +
(sl.badge ? '<div class="gg4-badge">✦ ' + sl.badge + '</div>' : '') +
'<h2 class="gg4-h">' + (sl.title || '') + '</h2>' +
(sl.body ? '<p class="gg4-b">' + sl.body + '</p>' : '') +
(sl.bullets && sl.bullets.length
? '<ul class="gg4-ul">' + sl.bullets.map(function (b, k) {
return '<li class="gg4-li' + (b.warn ? ' gg4-warn' : '') + '" style="animation-delay:' + (0.34 + k * 0.11) + 's">' +
'<i>' + (b.i || '•') + '</i><span>' + b.t + '</span></li>';
}).join('') + '</ul>'
: '') +
'</div>' +
'<div class="gg4-art">' + artFor(sl) + '</div>';
setTimeout(function () { if (old)
old.remove(); stage.appendChild(d); }, old ? 240 : 0);
host.querySelector('.gg4-prog i').style.width = (((i + 1) / L.length) * 100) + '%';
host.querySelector('.gg4-dots').innerHTML = L.map(function (_, k) {
return '<button class="gg4-d' + (k === i ? ' on' : '') + '" data-go="' + k + '"></button>';
}).join('');
host.querySelector('[data-a=next]').textContent = last ? '🚀 ابدأ العمل' : 'التالي ←';
host.querySelector('[data-a=prev]').style.visibility = i ? 'visible' : 'hidden';
host.querySelector('.gg4-count').textContent = (i + 1) + ' / ' + L.length;
auto(sl.ms || 9000);
}
function auto(ms) { clearTimeout(timer); if (!paused)
timer = setTimeout(next, ms); }
function next() { if (i < slides().length - 1) {
i++;
render();
}
else
close(true); }
function prev() { if (i > 0) {
i--;
render();
} }
function go(k) { i = k; render(); }
function close(done) {
clearTimeout(timer);
if (host) {
document.removeEventListener('keydown', host._key);
host.remove();
host = null;
}
document.documentElement.style.overflow = '';
try {
localStorage.setItem(LS('seen'), '1');
}
catch (e) { }
if (window.GMTInspect && GMTInspect.step)
GMTInspect.step('🎓', done ? 'أنهى الشاشات التعريفية' : 'أغلق الشاشات التعريفية');
}
function consent() {
if (host || document.getElementById('gg4-consent'))
return;
var reduce0 = false;
try {
reduce0 = matchMedia('(prefers-reduced-motion: reduce)').matches;
}
catch (_) { }
var page = (SPEC.page || document.title || 'هذه الصفحة').toString();
var w = document.createElement('div');
w.id = 'gg4-consent';
w.className = 'u-modal';
w.innerHTML =
'<div class="u-modal__box" style="max-width:380px;' + (reduce0 ? 'animation:none;' : '') + '" role="dialog" aria-modal="true" aria-label="شرح الصفحة">'
+ '<div class="u-modal__h">شرحٌ سريع لهذه الصفحة؟</div>'
+ '<div class="u-modal__b"><div class="u-body">جولةٌ قصيرةٌ تشرح أزرار «' + page.replace(/[<>&]/g, '') + '» خطوةً خطوة.'
+ ' تقدر تفتحها أيّ وقتٍ لاحقاً من شريط الخيارات ↻ أعلى الصفحة.</div></div>'
+ '<div class="u-modal__f">'
+ '<button class="u-btn u-btn--ghost" data-c="no">ليس الآن</button>'
+ '<button class="u-btn u-btn--primary" data-c="yes">ابدأ الشرح</button>'
+ '</div></div>';
w.addEventListener('click', function (e) {
var b = e.target.closest && e.target.closest('[data-c]');
if (!b && e.target !== w)
return;
var yes = b && b.dataset.c === 'yes';
try {
localStorage.setItem(LS('seen'), '1');
}
catch (_) { }
w.remove();
if (yes)
start(true);
});
document.addEventListener('keydown', function esc(e) {
if (e.key !== 'Escape')
return;
document.removeEventListener('keydown', esc);
try {
localStorage.setItem(LS('seen'), '1');
}
catch (_) { }
var n = document.getElementById('gg4-consent');
if (n)
n.remove();
});
document.body.appendChild(w);
var y = w.querySelector('[data-c="yes"]');
if (y)
y.focus();
}
function start(force) {
if (host)
return;
styles();
i = 0;
paused = false;
document.documentElement.style.overflow = 'hidden';
host = document.createElement('div');
host.className = 'gg4';
host.innerHTML = bg() +
'<div class="gg4-splash">' +
'<img class="gg4-logo" src="' + (SPEC.logo || 'logo.jpg') + '" alt="General Media Tech" onerror="this.style.display=\'none\'">' +
'<div style="font-size:19px;font-weight:900;letter-spacing:1px">General Media Tech</div>' +
'<div class="gg4-sbar"><i></i></div>' +
'<div class="gg4-stxt">جارٍ تجهيز دليل ' + (SPEC.page || 'الصفحة') + '…</div>' +
'</div>' +
'<div class="gg4-top">' +
'<div class="gg4-brand"><span class="gg4-dot"></span> النظام التعليمي · ' + (SPEC.page || '') + '</div>' +
'<div style="display:flex;gap:7px">' +
'<button class="gg4-x" data-a="pause">⏸ إيقاف</button>' +
'<button class="gg4-x" data-a="index">📖 الفهرس</button>' +
'<button class="gg4-x" data-a="skip">✕ تخطّي</button>' +
'</div>' +
'</div>' +
'<div class="gg4-stage"></div>' +
'<div class="gg4-bot">' +
'<div class="gg4-prog"><i style="width:0"></i></div>' +
'<div class="gg4-nav">' +
'<div style="display:flex;align-items:center;gap:12px">' +
'<div class="gg4-dots"></div>' +
'<span class="gg4-count" style="font-size:11.5px;font-weight:800;color:#7c8496"></span>' +
'</div>' +
'<div class="gg4-btns">' +
'<button class="gg4-btn gg4-ghost" data-a="prev">→ السابق</button>' +
'<button class="gg4-btn gg4-primary" data-a="next">التالي ←</button>' +
'</div>' +
'</div>' +
'</div>';
document.body.appendChild(host);
var sp = host.querySelector('.gg4-splash');
setTimeout(function () {
sp.style.transition = 'opacity .45s';
sp.style.opacity = '0';
setTimeout(function () { if (sp.parentNode)
sp.remove(); }, 460);
if (host)
render();
}, reduce ? 200 : 1700);
host.addEventListener('click', function (e) {
var b = e.target.closest('[data-a],[data-go]');
if (!b)
return;
if (b.dataset.go !== undefined) {
go(+b.dataset.go);
return;
}
var a = b.dataset.a;
if (a === 'next')
next();
else if (a === 'prev')
prev();
else if (a === 'skip')
close(false);
else if (a === 'index') {
close(false);
index();
}
else if (a === 'pause') {
paused = !paused;
b.textContent = paused ? '▶ متابعة' : '⏸ إيقاف';
if (paused)
clearTimeout(timer);
else
auto(3000);
}
});
host._key = function (e) {
if (e.key === 'ArrowLeft' || e.key === ' ') {
e.preventDefault();
next();
}
else if (e.key === 'ArrowRight')
prev();
else if (e.key === 'Escape')
close(false);
};
document.addEventListener('keydown', host._key);
var x0 = null;
host.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
host.addEventListener('touchend', function (e) {
if (x0 == null)
return;
var dx = e.changedTouches[0].clientX - x0;
if (dx < -55)
next();
else if (dx > 55)
prev();
x0 = null;
}, { passive: true });
if (window.GMTInspect && GMTInspect.step)
GMTInspect.step('🎓', 'فتح الشاشات التعريفية');
}
function index(tab) {
styles();
var prevIdx = document.getElementById('gg4-idx');
if (prevIdx)
prevIdx.remove();
var btns = SPEC.buttons || [], sess = SPEC.sessions || [], news = SPEC.whatsNew || [];
var inTr = !!(window.GMTSandbox && GMTSandbox.active);
var wrap = document.createElement('div');
wrap.className = 'gg4-idx';
wrap.id = 'gg4-idx';
wrap.innerHTML =
'<div class="gg4-sheet">' +
'<div class="gg4-sh-h">' +
'<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
'<div style="font-weight:900;font-size:16px">🎓 دليل ' + (SPEC.page || '') + '</div>' +
'<button class="gg4-tab" data-a="close">✕ إغلاق</button>' +
'</div>' +
'<div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap">' +
'<button class="gg4-tab" data-a="walk" style="background:#D5001C;color:#fff;border-color:transparent;font-weight:900">🚶 جولة: أشّر لي على كل زر خطوة بخطوة</button>' +
'<button class="gg4-tab on" data-t="btns">🔘 الأزرار (' + btns.length + ') · تغطية ' + coverage().pct + '%</button>' +
'<button class="gg4-tab" data-t="sess">🏋️ جلسات تدريب (' + sess.length + ')</button>' +
'<button class="gg4-tab" data-t="new">🆕 الجديد بهذا التحديث</button>' +
'<button class="gg4-tab" data-t="tour">🎬 إعادة الشاشات</button>' +
'<button class="gg4-tab" data-t="train" style="background:' + (inTr ? '#15803d' : '#b45309') + ';color:#fff;border-color:transparent">' +
(inTr ? '✅ أنت بالوضع التدريبي' : '🏋️ ابدأ الوضع التدريبي') + '</button>' +
'</div>' +
'<input class="gg4-search" placeholder="ابحث… (مرتجع · عمولة · باركود · ترحيل)">' +
'</div>' +
'<div class="gg4-grid" id="gg4-grid"></div>' +
'</div>';
document.body.appendChild(wrap);
var grid = wrap.querySelector('#gg4-grid');
var cur = tab || 'btns';
function paint(q) {
q = (q || '').trim();
if (cur === 'btns') {
var L = q ? btns.filter(function (b) {
return ((b.label || '') + (b.what || '') + (b.when || '') + (b.effect || '')).indexOf(q) > -1;
}) : btns;
grid.innerHTML = L.length ? L.map(function (b, k) {
return '<div class="gg4-card" style="animation-delay:' + (k * 0.02) + 's">' +
'<h4>' + (b.icon || '•') + ' ' + b.label + '</h4>' +
'<p><span class="gg4-lbl">ماذا يفعل:</span> ' + (b.what || '—') + '</p>' +
(b.when ? '<p><span class="gg4-lbl">متى تستعمله:</span> ' + b.when + '</p>' : '') +
(b.effect ? '<p><span class="gg4-lbl">أثره على باقي الأنظمة:</span> ' + b.effect + '</p>' : '') +
(b.warn ? '<p style="color:#ff9aa4"><span class="gg4-lbl">⚠️ انتبه:</span> ' + b.warn + '</p>' : '') +
(b.sel ? '<button class="gg4-show" data-show="' + encodeURIComponent(b.sel) + '">👆 أرِني هذا الزر</button>' : '') +
'</div>';
}).join('') + (q ? '' : undocCards()) : '<div class="gg4-card"><p>لا نتائج.</p></div>';
}
else if (cur === 'sess') {
grid.innerHTML = sess.length ? sess.map(function (s) {
return '<div class="gg4-card"><h4>' + (s.icon || '🎯') + ' ' + s.title + '</h4>' +
'<p><span class="gg4-lbl">الهدف:</span> ' + s.goal + '</p>' +
'<p><span class="gg4-lbl">الخطوات:</span></p>' +
'<ol style="margin:4px 18px 0 0;font-size:12.5px;line-height:2;color:#aab3c4">' +
(s.steps || []).map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>' +
(s.check ? '<p style="margin-top:8px"><span class="gg4-lbl">✅ تحقّق من النجاح:</span> ' + s.check + '</p>' : '') +
'</div>';
}).join('') : '<div class="gg4-card"><p>لا جلسات تدريب لهذه الصفحة بعد.</p></div>';
}
else if (cur === 'new') {
grid.innerHTML = news.length ? news.map(function (n) {
return '<div class="gg4-card"><h4>' + (n.tag || '🆕') + ' ' + n.title + '</h4>' +
'<p>' + n.body + '</p>' +
(n.test ? '<p><span class="gg4-lbl">🧪 اختبر هذا:</span> ' + n.test + '</p>' : '') +
'</div>';
}).join('') : '<div class="gg4-card"><p>لا جديد مسجَّل لهذه الصفحة.</p></div>';
}
}
paint('');
wrap.querySelector('.gg4-search').addEventListener('input', function (e) { paint(e.target.value); });
wrap.addEventListener('click', function (e) {
var t = e.target.closest('[data-t],[data-a],[data-show]');
if (!t)
return;
if (t.dataset.show) {
var sel = decodeURIComponent(t.dataset.show);
wrap.remove();
highlight(sel);
return;
}
if (t.dataset.a === 'close') {
wrap.remove();
return;
}
if (t.dataset.a === 'walk') {
wrap.remove();
walkthrough();
return;
}
var k = t.dataset.t;
if (k === 'tour') {
wrap.remove();
start(true);
return;
}
if (k === 'train') {
if (window.GMTSandbox && !GMTSandbox.active) {
wrap.remove();
GMTSandbox.enter();
}
else if (window.GMTSandbox)
alert('أنت بالوضع التدريبي فعلاً. للخروج استعمل «✖ خروج ومسح» بالشريط البرتقالي.');
else
alert('الوضع التدريبي غير محمّل بهذه الصفحة (gmt-sandbox.js).');
return;
}
cur = k;
Array.prototype.forEach.call(wrap.querySelectorAll('.gg4-tab[data-t]'), function (x) {
x.classList.toggle('on', x.dataset.t === k);
});
paint(wrap.querySelector('.gg4-search').value);
});
}
function highlight(sel) {
var el = null;
try {
el = document.querySelector(sel);
}
catch (e) { }
if (!el) {
alert('⚠️ لم أجد هذا الزر بالشاشة الحالية — قد يكون داخل نافذة أو تبويب آخر. افتحه ثم أعد المحاولة.');
return;
}
el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
el.classList.add('gg4-hl');
setTimeout(function () { el.classList.remove('gg4-hl'); }, 3600);
if (window.GMTInspect && GMTInspect.step)
GMTInspect.step('👆', 'أرِني: ' + sel);
}
function fab() {
return;
try {
if (typeof window.openHelpMenu === 'function')
return;
}
catch (_) { }
if (document.querySelector('.gg4-fab'))
return;
var b = document.createElement('button');
b.className = 'gg4-fab';
b.title = 'النظام التعليمي';
b.textContent = '🎓';
b.onclick = function () { index(); };
document.body.appendChild(b);
}
var DISCOVERED = [];
function norm(t) { return (t || '').replace(/\s+/g, ' ').trim(); }
function selectorOf(el) {
if (el.id)
return '#' + el.id;
var oc = el.getAttribute('onclick');
if (oc) {
var m = oc.match(/^\s*([\w$]+)\s*\(/);
if (m)
return '[onclick^="' + m[1] + '("]';
}
return null;
}
function scanLive() {
var out = [], seen = {};
Array.prototype.forEach.call(document.querySelectorAll('button,[role=button],a[onclick]'), function (el) {
if (el.closest('.gg4,.gg4-idx,#gmt-inspect-panel,#gmt-bug-panel,#gmt-health-panel'))
return;
var t = norm(el.textContent).slice(0, 44);
var oc = el.getAttribute('onclick') || '';
var fn = (oc.match(/^\s*([\w$]+)\s*\(/) || [])[1] || '';
var key = t || fn;
if (!key || key.length < 2 || seen[key])
return;
if (/^(✕|×|✖|x|إغلاق|رجوع|إلغاء|تم|موافق|<|>|→|←)$/i.test(t))
return;
seen[key] = 1;
out.push({ label: t || fn, fn: fn, sel: selectorOf(el) });
});
return out;
}
function coverage() {
var doc = (SPEC.buttons || []).map(function (b) { return norm(b.label); });
var live = DISCOVERED;
var undoc = live.filter(function (l) {
return !doc.some(function (d) {
return d === norm(l.label) || d.indexOf(norm(l.label)) > -1 || norm(l.label).indexOf(d) > -1;
});
});
return {
documented: doc.length,
live: live.length,
undocumented: undoc,
pct: live.length ? Math.round(((live.length - undoc.length) / live.length) * 100) : 100
};
}
function autoScan() {
DISCOVERED = scanLive();
var cov = coverage();
if (window.GMTInspect && GMTInspect.step && cov.undocumented.length) {
GMTInspect.step('📋', 'تغطية التوثيق ' + cov.pct + '% — ' + cov.undocumented.length + ' زر غير موثّق', {
page: SPEC.page,
missing: cov.undocumented.slice(0, 40).map(function (u) { return u.label; })
});
}
if (!SPEC.buttons || !SPEC.buttons.length) {
SPEC.buttons = DISCOVERED.map(function (b) {
return {
icon: '🚨', label: b.label, sel: b.sel,
what: 'لم يُوثَّق بعد.',
warn: 'هذا الزر مكتشَف آلياً ولم يُكتب له شرح. أبلغ الإدارة ليُضاف — لا تستعمله على بيانات حقيقية قبل أن تفهم أثره.'
};
});
}
}
function undocCards() {
var cov = coverage();
if (!cov.undocumented.length)
return '';
return '<div class="gg4-card" style="grid-column:1/-1;border-color:rgba(192,0,18,.5);background:rgba(192,0,18,.09)">' +
'<h4>🚨 ' + cov.undocumented.length + ' زر بهذه الصفحة غير موثّق</h4>' +
'<p>التغطية الحالية: <b>' + cov.pct + '%</b> (' + (cov.live - cov.undocumented.length) + ' من ' + cov.live + ').</p>' +
'<p><span class="gg4-lbl">ماذا تفعل:</span> لا تستعمل هذه الأزرار على بيانات حقيقية قبل أن تفهم أثرها. ' +
'جرّبها بـ<b>الوضع التدريبي</b> (لا حفظ · لا خصم مخزون)، أو أبلغ الإدارة لتُضاف للدليل.</p>' +
'<p style="color:#8b93a7;font-size:11.5px;line-height:2">' +
cov.undocumented.slice(0, 30).map(function (u) { return '• ' + u.label; }).join('<br>') +
(cov.undocumented.length > 30 ? '<br>…و' + (cov.undocumented.length - 30) + ' غيرها' : '') +
'</p></div>';
}
function walkthrough() {
var steps = [];
(SPEC.buttons || []).forEach(function (b) { if (b.sel)
steps.push(b); });
if (!steps.length) {
var seen = {};
var btns = document.querySelectorAll('button, [role=button], a.btn, .btn, input[type=button], input[type=submit]');
btns.forEach(function (b, i) {
if (b.offsetParent === null && getComputedStyle(b).position !== 'fixed')
return;
var id = b.id || '';
if (/gmt-|gg4-|st-fab|inspect-fab|bug-fab|warden-fab/.test(id))
return;
var label = (b.textContent || b.value || b.title || '').trim().replace(/\s+/g, ' ').slice(0, 40);
if (!label)
return;
if (seen[label])
return;
seen[label] = 1;
var sel = id ? ('#' + CSS.escape(id)) : null;
if (!sel) {
b.setAttribute('data-gg4-wt', 'w' + i);
sel = '[data-gg4-wt="w' + i + '"]';
}
steps.push({
sel: sel, label: label, icon: '👆',
what: 'زر «' + label + '» بهذه الصفحة.',
when: 'اضغطه عندما تريد تنفيذ «' + label + '».',
effect: 'ينفّذ الإجراء المرتبط به.'
});
});
}
if (!steps.length) {
index();
return;
}
var i = 0, ov;
function cleanup() {
document.querySelectorAll('.gg4-hl,.gg4-wt-ring').forEach(function (e) { e.classList.remove('gg4-hl', 'gg4-wt-ring'); });
if (ov)
ov.remove();
ov = null;
}
function show() {
cleanup();
if (i < 0)
i = 0;
if (i >= steps.length) {
finish();
return;
}
var st = steps[i], el = null;
try {
el = document.querySelector(st.sel);
}
catch (e) { }
var found = !!el;
ov = document.createElement('div');
ov.style.cssText = 'position:fixed;z-index:2147483200;left:0;right:0;bottom:0;display:flex;justify-content:center;pointer-events:none;padding:0 12px 18px;';
ov.innerHTML =
'<div style="pointer-events:auto;max-width:440px;width:100%;background:#fff;border:1px solid #e2e5ea;border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.18);padding:16px 18px;font-family:Cairo,Arial,sans-serif;direction:rtl;">' +
'<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">' +
'<span style="font-size:22px;">' + (st.icon || '👆') + '</span>' +
'<span style="font-weight:900;font-size:15px;color:#1a1d23;flex:1;">' + (st.label || 'زر') + '</span>' +
'<span style="font-size:11px;font-weight:800;color:#5b6472;background:#f2f3f5;border-radius:99px;padding:3px 10px;">' + (i + 1) + ' / ' + steps.length + '</span>' +
'</div>' +
(found ? '' : '<div style="font-size:11px;color:#b45309;font-weight:800;margin-bottom:5px;">⚠️ هذا الزر غير ظاهر بالشاشة الحالية (قد يكون داخل نافذة/تبويب) — سنشرحه فقط.</div>') +
'<div style="font-size:13px;color:#374151;line-height:1.7;margin-bottom:5px;"><b>ماذا يفعل:</b> ' + (st.what || '—') + '</div>' +
(st.when ? '<div style="font-size:12.5px;color:#5b6472;margin-bottom:4px;"><b>متى تستعمله:</b> ' + st.when + '</div>' : '') +
(st.effect ? '<div style="font-size:12.5px;color:#15803d;margin-bottom:8px;"><b>ماذا يتغيّر:</b> ' + st.effect + '</div>' : '') +
'<div style="display:flex;gap:8px;margin-top:10px;">' +
'<button class="gg4-wt-prev" style="flex:0 0 auto;background:#f2f3f5;border:1px solid #e2e5ea;border-radius:10px;padding:9px 14px;font:inherit;font-weight:800;font-size:13px;cursor:pointer;">◀ السابق</button>' +
'<button class="gg4-wt-next" style="flex:1;background:#D5001C;color:#fff;border:none;border-radius:10px;padding:9px 14px;font:inherit;font-weight:900;font-size:13px;cursor:pointer;">' + (i === steps.length - 1 ? 'إنهاء ✓' : 'التالي ▶') + '</button>' +
'<button class="gg4-wt-exit" style="flex:0 0 auto;background:#fff;border:1px solid #e2e5ea;border-radius:10px;padding:9px 12px;font:inherit;font-weight:800;font-size:13px;cursor:pointer;color:#5b6472;">✕</button>' +
'</div>' +
'</div>';
document.body.appendChild(ov);
if (el) {
el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
el.classList.add('gg4-hl', 'gg4-wt-ring');
}
ov.querySelector('.gg4-wt-next').onclick = function () { i++; show(); };
ov.querySelector('.gg4-wt-prev').onclick = function () { i--; show(); };
ov.querySelector('.gg4-wt-exit').onclick = function () { cleanup(); };
}
function finish() {
cleanup();
var d = document.createElement('div');
d.style.cssText = 'position:fixed;z-index:2147483200;left:50%;bottom:24px;transform:translateX(-50%);background:#15803d;color:#fff;font-family:Cairo,Arial,sans-serif;font-weight:900;font-size:14px;padding:12px 22px;border-radius:99px;box-shadow:0 8px 24px rgba(0,0,0,.2);direction:rtl;';
d.textContent = '✅ أكملت جولة كل الأزرار بهذه الصفحة!';
document.body.appendChild(d);
setTimeout(function () { d.remove(); }, 3000);
}
if (!document.getElementById('gg4-wt-style')) {
var stl = document.createElement('style');
stl.id = 'gg4-wt-style';
stl.textContent = '.gg4-wt-ring{outline:3px solid #D5001C !important;outline-offset:3px;border-radius:8px;animation:gg4pulse 1.2s ease-in-out infinite;} @keyframes gg4pulse{0%,100%{box-shadow:0 0 0 0 rgba(192,0,18,.5);}50%{box-shadow:0 0 0 8px rgba(192,0,18,0);}}';
document.head.appendChild(stl);
}
show();
}
window.GMTGuide = {
version: VERSION,
init: function (spec, opt) {
SPEC = spec || {};
opt = opt || {};
if (!SPEC.page)
SPEC.page = document.title || 'الصفحة';
if (!SPEC.logo)
SPEC.logo = 'logo.jpg';
styles();
var mount = function () {
autoScan();
fab();
var seen = false;
try {
seen = !!localStorage.getItem(LS('seen'));
}
catch (e) { }
var forced = /[?&]guide=1/.test(location.search);
if (forced)
start(true);
else if (false && !seen && opt.splash !== false)
consent();
};
if (document.readyState === 'loading')
document.addEventListener('DOMContentLoaded', mount);
else
mount();
},
open: function () { index(); },
walkthrough: walkthrough,
index: function (t) { index(t); },
start: function () { start(true); },
tour: function () { start(true); },
show: highlight,
coverage: coverage,
reset: function () { try {
localStorage.removeItem(LS('seen'));
}
catch (e) { } start(true); },
spec: function () { return SPEC; }
};
window.GMTTour = function () { return { start: function () { }, restart: function () { } }; };
window.restartTour = function () { index(); };
var byUser = function () { try {
return !!(navigator.userActivation && navigator.userActivation.isActive);
}
catch (_) {
return false;
} };
window.startTour = function () { if (byUser())
start(true); };
window._gmtTour = { start: function () { if (byUser())
start(true); }, restart: function () { if (byUser())
start(true); } };
(function boot() {
function go() {
if (window.GMTGuide._booted)
return;
window.GMTGuide._booted = true;
var key = Object.keys(window).filter(function (k) { return k.indexOf('GMT_GUIDE_') === 0; })[0];
window.GMTGuide.init(key ? window[key] : {}, { splash: !!key });
}
if (document.readyState === 'complete')
setTimeout(go, 400);
else
window.addEventListener('load', function () { setTimeout(go, 400); });
}());
}());
;
(function () {
'use strict';
var SS_ON = 'gmt_training';
var SS_DB = 'gmt_training_db';
var SS_LOG = 'gmt_training_log';
var SS_T0 = 'gmt_training_started';
var MAX_HOURS = 3;
var qs = new URLSearchParams(location.search).get('training') === '1';
if (qs) {
try {
sessionStorage.setItem(SS_ON, '1');
if (!sessionStorage.getItem(SS_T0))
sessionStorage.setItem(SS_T0, String(Date.now()));
}
catch (_) { }
}
var isOn = function () { try {
return sessionStorage.getItem(SS_ON) === '1';
}
catch (_) {
return false;
} };
function enter() {
try {
sessionStorage.setItem(SS_ON, '1');
sessionStorage.setItem(SS_T0, String(Date.now()));
}
catch (_) { }
var u = new URL(location.href);
u.searchParams.set('training', '1');
location.href = u.toString();
}
function exit(silent) {
try {
sessionStorage.removeItem(SS_ON);
sessionStorage.removeItem(SS_DB);
sessionStorage.removeItem(SS_LOG);
sessionStorage.removeItem(SS_T0);
}
catch (_) { }
if (silent)
return;
var u = new URL(location.href);
u.searchParams.delete('training');
location.href = u.toString();
}
if (!isOn()) {
window.GMTSandbox = { active: false, enter: enter, exit: exit };
return;
}
try {
var t0 = Number(sessionStorage.getItem(SS_T0) || Date.now());
if (Date.now() - t0 > MAX_HOURS * 3600e3) {
exit(true);
location.reload();
return;
}
}
catch (_) { }
var DB = { rows: {}, patches: {}, deleted: {}, seq: 0 };
try {
var s = sessionStorage.getItem(SS_DB);
if (s)
DB = JSON.parse(s);
}
catch (_) { }
var _svT = null;
var saveNow = function () { clearTimeout(_svT); _svT = null; try {
sessionStorage.setItem(SS_DB, JSON.stringify(DB));
}
catch (_) { } };
var save = function () { if (!_svT)
_svT = setTimeout(saveNow, 300); };
var nextId = function () { DB.seq += 1; return -(Date.now() * 100 + (DB.seq % 100)); };
var LOG = [];
try {
LOG = JSON.parse(sessionStorage.getItem(SS_LOG) || '[]');
}
catch (_) { }
var stat = { writes: 0, blocked: 0, errors: 0, sent: 0 };
LOG.forEach(function (e) { if (e.k === 'write')
stat.writes++; if (e.k === 'blocked')
stat.blocked++; if (e.k === 'error')
stat.errors++; if (e.k === 'sent')
stat.sent++; });
function rec(kind, title, detail) {
LOG.push({ k: kind, t: new Date().toLocaleTimeString('ar-SY', { hour12: false }), ts: Date.now(), title: String(title || '').slice(0, 160), detail: String(detail || '').slice(0, 300) });
if (LOG.length > 300)
LOG = LOG.slice(-300);
if (kind === 'write')
stat.writes++;
if (kind === 'blocked')
stat.blocked++;
if (kind === 'error')
stat.errors++;
if (kind === 'sent')
stat.sent++;
if (!rec._t)
rec._t = setTimeout(flushLog, 300);
paintBanner();
}
function flushLog() { clearTimeout(rec._t); rec._t = null; try {
sessionStorage.setItem(SS_LOG, JSON.stringify(LOG));
}
catch (_) { } }
window.addEventListener('pagehide', function () { saveNow(); flushLog(); });
var REAL = window.__gmtRealFetch || window.fetch.bind(window);
var BLOCKED = [
{ re: /(wa\.me|whatsapp|graph\.facebook)/i, name: 'رسالة واتساب' },
{ re: /(hooks?\.|webhook|zapier|make\.com|n8n)/i, name: 'ويبهوك خارجي' },
{ re: /(sendgrid|mailgun|smtp|resend\.com)/i, name: 'بريد إلكتروني' },
{ re: /(sms|twilio|vonage)/i, name: 'رسالة SMS' },
];
var TAG = '🎓 <b>رسالة تدريبية — غير حقيقية · لم تُحفظ بالقاعدة ولم يُخصم مخزون</b>\n━━━━━━━━━━━━━━━\n';
var TAG_PLAIN = '🎓 رسالة تدريبية — غير حقيقية · لم تُحفظ بالقاعدة ولم يُخصم مخزون\n━━━━━━━━━━━━━━━\n';
var isTelegram = function (u) { return /api\.telegram\.org/i.test(String(u || '')); };
function tagTelegram(init, input) {
try {
if (!init || init.body == null)
return init;
var b_1 = init.body;
if (typeof b_1 === 'string') {
try {
var j = JSON.parse(b_1);
if (j.text)
j.text = TAG + String(j.text);
if (j.caption)
j.caption = TAG + String(j.caption);
if (!j.parse_mode && (j.text || j.caption))
j.parse_mode = 'HTML';
return Object.assign({}, init, { body: JSON.stringify(j) });
}
catch (_) {
if (/text=|caption=/.test(b_1)) {
var sp = new URLSearchParams(b_1);
if (sp.get('text'))
sp.set('text', TAG_PLAIN + sp.get('text'));
if (sp.get('caption'))
sp.set('caption', TAG_PLAIN + sp.get('caption'));
return Object.assign({}, init, { body: sp.toString() });
}
return init;
}
}
if (typeof FormData !== 'undefined' && b_1 instanceof FormData) {
['caption', 'text'].forEach(function (k) { var v = b_1.get(k); if (v)
b_1.set(k, TAG_PLAIN + v); });
return init;
}
}
catch (_) { }
return init;
}
function blockedBy(url) {
var e_57, _b;
var u = String(url || '');
try {
for (var BLOCKED_1 = __values(BLOCKED), BLOCKED_1_1 = BLOCKED_1.next(); !BLOCKED_1_1.done; BLOCKED_1_1 = BLOCKED_1.next()) {
var b = BLOCKED_1_1.value;
if (b.re.test(u))
return b;
}
}
catch (e_57_1) { e_57 = { error: e_57_1 }; }
finally {
try {
if (BLOCKED_1_1 && !BLOCKED_1_1.done && (_b = BLOCKED_1.return)) _b.call(BLOCKED_1);
}
finally { if (e_57) throw e_57.error; }
}
return null;
}
function parseUrl(url) {
try {
var u = new URL(url, document.baseURI);
if (!u.hostname.includes('supabase.co'))
return { kind: 'other', u: u };
if (u.pathname.startsWith('/storage/'))
return { kind: 'storage', u: u };
var m = u.pathname.match(/\/rest\/v1\/rpc\/([^/?]+)/);
if (m)
return { kind: 'rpc', fn: m[1], u: u };
var t = u.pathname.match(/\/rest\/v1\/([^/?]+)/);
if (t)
return { kind: 'table', table: decodeURIComponent(t[1]), u: u };
return { kind: 'other-sb', u: u };
}
catch (_) {
return { kind: 'other' };
}
}
function getHeader(init, input, name) {
var pick = function (h) { if (!h)
return null; if (typeof h.get === 'function')
return h.get(name); var k = Object.keys(h).find(function (x) { return x.toLowerCase() === name.toLowerCase(); }); return k ? h[k] : null; };
return pick(init && init.headers) || (typeof input !== 'string' && input && pick(input.headers)) || null;
}
function parseBody(input, init) {
return __awaiter(this, void 0, void 0, function () {
var _22;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
_b.trys.push([0, 3, , 4]);
if (init && init.body != null)
return [2, typeof init.body === 'string' ? JSON.parse(init.body) : init.body];
if (!(typeof input !== 'string' && input && typeof input.clone === 'function')) return [3, 2];
return [4, input.clone().json()];
case 1: return [2, _b.sent()];
case 2: return [3, 4];
case 3:
_22 = _b.sent();
return [3, 4];
case 4: return [2, null];
}
});
});
}
function parseFilters(u) {
var f = [], ors = [];
u.searchParams.forEach(function (v, k) {
if (['select', 'order', 'limit', 'offset', 'on_conflict'].includes(k))
return;
if (k === 'or') {
var inner = v.replace(/^\(|\)$/g, '').split(',');
var g_1 = [];
inner.forEach(function (c) { var m = c.match(/^([\w.]+)\.eq\.(.*)$/); if (m)
g_1.push({ col: m[1], val: m[2] }); });
if (g_1.length)
ors.push(g_1);
return;
}
var m = v.match(/^eq\.(.*)$/);
if (m) {
f.push({ col: k, op: 'eq', val: m[1] });
return;
}
m = v.match(/^in\.\((.*)\)$/);
if (m) {
f.push({ col: k, op: 'in', vals: m[1].split(',').map(function (x) { return x.replace(/^"|"$/g, ''); }) });
}
});
return { ands: f, ors: ors };
}
var same = function (a, b) { return String(a) === String(b); };
function rowMatches(row, F) {
var e_58, _b, e_59, _c;
var _loop_1 = function (c) {
if (c.op === 'eq' && !same(row[c.col], c.val))
return { value: false };
if (c.op === 'in' && !c.vals.some(function (v) { return same(row[c.col], v); }))
return { value: false };
};
try {
for (var _e = __values(F.ands), _f = _e.next(); !_f.done; _f = _e.next()) {
var c = _f.value;
var state_1 = _loop_1(c);
if (typeof state_1 === "object")
return state_1.value;
}
}
catch (e_58_1) { e_58 = { error: e_58_1 }; }
finally {
try {
if (_f && !_f.done && (_b = _e.return)) _b.call(_e);
}
finally { if (e_58) throw e_58.error; }
}
try {
for (var _g = __values(F.ors), _j = _g.next(); !_j.done; _j = _g.next()) {
var g = _j.value;
if (!g.some(function (c) { return same(row[c.col], c.val); }))
return false;
}
}
catch (e_59_1) { e_59 = { error: e_59_1 }; }
finally {
try {
if (_j && !_j.done && (_c = _g.return)) _c.call(_g);
}
finally { if (e_59) throw e_59.error; }
}
return true;
}
function project(row, select) {
if (!select || select === '*')
return row;
var out = {};
select.split(',').forEach(function (c) { var k = c.split(':').pop().split('(')[0].trim(); if (k && k !== '*')
out[k] = row[k]; });
return Object.keys(out).length ? out : row;
}
var J = function (data, status) {
if (status === void 0) { status = 200; }
return new Response(data === undefined ? null : JSON.stringify(data), { status: status, headers: { 'Content-Type': 'application/json' } });
};
var TBL_AR = {
invoices: 'فاتورة', invoice_items: 'بنود فاتورة', invoice_commissions: 'عمولة',
products: 'منتج', gmt_orders: 'أوردر', warranties: 'كفالة', contracts: 'عقد',
purchases: 'فاتورة شراء', reservations: 'حجز', settlements: 'تسوية', stock_moves: 'حركة مخزون',
};
var arTbl = function (t) { return TBL_AR[t] || t; };
function simulate(p, method, input, init) {
return __awaiter(this, void 0, void 0, function () {
var table, F, prefer, wantRep, body, arr, made, body_1, local, hit, idEq, local, idEq;
var _b;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
table = p.table;
F = parseFilters(p.u);
prefer = String(getHeader(init, input, 'Prefer') || '');
wantRep = prefer.includes('return=representation');
if (!(method === 'POST')) return [3, 2];
return [4, parseBody(input, init)];
case 1:
body = _c.sent();
arr = Array.isArray(body) ? body : [body || {}];
made = arr.map(function (r) {
var row = Object.assign({ created_at: new Date().toISOString(), __training: true }, r);
if (row.id == null)
row.id = nextId();
return row;
});
(_b = (DB.rows[table] = DB.rows[table] || [])).push.apply(_b, __spreadArray([], __read(made), false));
save();
rec('write', "\u0623\u064F\u0646\u0634\u0626 ".concat(arTbl(table), " \u062A\u062F\u0631\u064A\u0628\u064A (").concat(made.length, ")"), made.map(function (m) { return m.inv_number || m.name || m.id; }).join(' · ').slice(0, 120));
return [2, wantRep ? J(made, 201) : new Response(null, { status: 201 })];
case 2:
if (!(method === 'PATCH')) return [3, 4];
return [4, parseBody(input, init)];
case 3:
body_1 = (_c.sent()) || {};
local = DB.rows[table] || [];
hit = local.filter(function (r) { return rowMatches(r, F); });
hit.forEach(function (r) { return Object.assign(r, body_1); });
idEq = F.ands.find(function (c) { return c.col === 'id' && c.op === 'eq'; });
if (idEq && !hit.length) {
DB.patches[table] = DB.patches[table] || {};
DB.patches[table][idEq.val] = Object.assign({}, DB.patches[table][idEq.val], body_1);
}
save();
rec('write', "\u062A\u0639\u062F\u064A\u0644 ".concat(arTbl(table)), Object.keys(body_1).slice(0, 6).join(' · '));
return [2, wantRep ? J(hit.length ? hit : [Object.assign({ id: idEq ? idEq.val : null }, body_1)]) : new Response(null, { status: 204 })];
case 4:
if (method === 'DELETE') {
local = DB.rows[table] || [];
DB.rows[table] = local.filter(function (r) { return !rowMatches(r, F); });
idEq = F.ands.find(function (c) { return c.col === 'id' && c.op === 'eq'; });
if (idEq)
(DB.deleted[table] = DB.deleted[table] || []).push(String(idEq.val));
save();
rec('write', "\u062D\u0630\u0641 \u0645\u0646 ".concat(arTbl(table), " (\u0645\u062D\u0627\u0643\u0627\u0629)"), '');
return [2, new Response(null, { status: 204 })];
}
return [2, new Response(null, { status: 204 })];
}
});
});
}
function simulateRpc(p, input, init) {
return __awaiter(this, void 0, void 0, function () {
var body, isDed, isAdd, pid, br, q, cur, over, r, rows, _23, nv;
var _b;
return __generator(this, function (_c) {
switch (_c.label) {
case 0: return [4, parseBody(input, init)];
case 1:
body = (_c.sent()) || {};
isDed = /^(decrement|deduct)_branch_stock$/.test(p.fn), isAdd = /^(increment|add)_branch_stock$/.test(p.fn);
if (!(isDed || isAdd)) return [3, 9];
pid = String(body.p_product_id), br = body.p_branch_key, q = parseFloat(body.p_qty) || 0;
cur = 0;
_c.label = 2;
case 2:
_c.trys.push([2, 7, , 8]);
over = DB.patches.products && DB.patches.products[pid];
if (!(over && over[br] != null)) return [3, 3];
cur = parseFloat(over[br]) || 0;
return [3, 6];
case 3: return [4, REAL(p.u.origin + '/rest/v1/products?id=eq.' + encodeURIComponent(pid) + '&select=' + encodeURIComponent(br), { headers: (init && init.headers) || undefined })];
case 4:
r = _c.sent();
return [4, r.json()];
case 5:
rows = _c.sent();
cur = rows && rows[0] ? parseFloat(rows[0][br]) || 0 : 0;
_c.label = 6;
case 6: return [3, 8];
case 7:
_23 = _c.sent();
return [3, 8];
case 8:
nv = isDed ? Math.max(0, cur - Math.abs(q)) : Math.max(0, cur + q);
DB.patches.products = DB.patches.products || {};
DB.patches.products[pid] = Object.assign({}, DB.patches.products[pid], (_b = {}, _b[br] = nv, _b));
save();
rec('write', (isDed ? 'خصم' : 'زيادة') + " \u0645\u062E\u0632\u0648\u0646 (\u0645\u062D\u0627\u0643\u0627\u0629): ".concat(Math.abs(q), " \u2014 \u0627\u0644\u0631\u0635\u064A\u062F \u0627\u0644\u062A\u062F\u0631\u064A\u0628\u064A ").concat(nv), 'المنتج #' + pid + ' · الفرع ' + br);
return [2, J(nv)];
case 9:
rec('write', 'استدعاء دالة قاعدة (محاكاة): ' + p.fn, '');
return [2, J(null)];
}
});
});
}
function mergeGet(p, res) {
return __awaiter(this, void 0, void 0, function () {
var table, hasLocal, data, _24, F, del, pat, out, sel, locals;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
table = p.table;
hasLocal = (DB.rows[table] && DB.rows[table].length) || DB.patches[table] || (DB.deleted[table] && DB.deleted[table].length);
if (!hasLocal)
return [2, res];
_b.label = 1;
case 1:
_b.trys.push([1, 3, , 4]);
return [4, res.clone().json()];
case 2:
data = _b.sent();
return [3, 4];
case 3:
_24 = _b.sent();
return [2, res];
case 4:
if (!Array.isArray(data))
return [2, res];
F = parseFilters(p.u);
del = DB.deleted[table] || [];
pat = DB.patches[table] || {};
out = data
.filter(function (r) { return !del.some(function (d) { return same(d, r.id); }); })
.map(function (r) { return (pat[String(r.id)] || pat[r.id]) ? Object.assign({}, r, pat[String(r.id)] || pat[r.id]) : r; });
sel = p.u.searchParams.get('select');
locals = (DB.rows[table] || []).filter(function (r) { return rowMatches(r, F); }).map(function (r) { return project(r, sel); });
if (locals.length)
out = locals.concat(out);
return [2, J(out, res.status)];
}
});
});
}
window.fetch = function (input, init) {
return __awaiter(this, void 0, void 0, function () {
var url, method, b, p, res;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
url = typeof input === 'string' ? input : (input && input.url) || '';
method = ((init && init.method) || (typeof input !== 'string' && input && input.method) || 'GET').toUpperCase();
if (/gmt_telemetry/.test(url))
return [2, REAL(input, init)];
if (isTelegram(url)) {
rec('sent', '📨 أُرسل إشعار تيليغرام **موسوماً بـ«تدريبية»**', 'وصل الإدارة بختم واضح — لا يمثّل عملية حقيقية.');
return [2, REAL(input, tagTelegram(init, input))];
}
b = blockedBy(url);
if (b) {
rec('blocked', '🔒 حُجز ' + b.name + ' (لم يُرسل لأحد)', method + ' ' + String(url).split('?')[0].slice(0, 90));
return [2, J({ ok: true, training: true, blocked: b.name }, 200)];
}
p = parseUrl(url);
if (p.kind === 'other')
return [2, REAL(input, init)];
if (p.kind === 'storage') {
if (method === 'GET' || method === 'HEAD')
return [2, REAL(input, init)];
rec('blocked', '🔒 رفع ملف/صورة (محاكاة — لم يُرفع شيء)', '');
return [2, J({ Key: 'training/' + Date.now(), Id: 'training' })];
}
if (p.kind === 'rpc')
return [2, method === 'GET' ? REAL(input, init) : simulateRpc(p, input, init)];
if (!(p.kind === 'table')) return [3, 3];
if (!(method === 'GET')) return [3, 2];
return [4, REAL(input, init)];
case 1:
res = _b.sent();
return [2, mergeGet(p, res)];
case 2:
if (method === 'HEAD')
return [2, REAL(input, init)];
return [2, simulate(p, method, input, init)];
case 3: return [2, REAL(input, init)];
}
});
});
};
try {
var XHR_1 = XMLHttpRequest.prototype.open;
XMLHttpRequest.prototype.open = function (m, u) {
var bb = isTelegram(u) ? null : blockedBy(u);
if (bb) {
rec('blocked', '🔒 حُجز ' + bb.name + ' (XHR)', String(u).slice(0, 80));
arguments[1] = 'data:application/json,{}';
}
return XHR_1.apply(this, arguments);
};
var BEACON_1 = navigator.sendBeacon && navigator.sendBeacon.bind(navigator);
if (BEACON_1)
navigator.sendBeacon = function (u, d) {
if (/gmt_telemetry/.test(String(u)))
return BEACON_1(u, d);
var bb = blockedBy(u);
if (bb) {
rec('blocked', '🔒 حُجز ' + bb.name + ' (Beacon)', '');
return true;
}
return BEACON_1(u, d);
};
}
catch (_) { }
(function watermark() {
var css = document.createElement('style');
css.textContent = "\n      @media print {\n        body::before{\n          content:\"\u0646\u0633\u062E\u0629 \u062A\u062F\u0631\u064A\u0628\u064A\u0629 \u2014 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629 \u0644\u0644\u062A\u0639\u0627\u0645\u0644\";\n          position:fixed; top:42%; left:0; right:0; text-align:center;\n          font-size:44px; font-weight:900; color:rgba(192,0,18,.16);\n          transform:rotate(-24deg); z-index:2147483647; pointer-events:none;\n          font-family:Cairo,Arial,sans-serif; letter-spacing:2px;\n        }\n      }\n      body{ outline:3px solid #b45309; outline-offset:-3px; }\n    ";
(document.head || document.documentElement).appendChild(css);
})();
var bar = null, _pb = false;
function paintBanner() {
if (!bar || _pb)
return;
_pb = true;
requestAnimationFrame(function () {
_pb = false;
var c = bar && bar.querySelector('#gts-counts');
var t = "".concat(stat.writes, " \u0639\u0645\u0644\u064A\u0651\u0629") + (stat.errors ? " \u00B7 ".concat(stat.errors, " \u062E\u0637\u0623") : '');
if (c && c.textContent !== t)
c.textContent = t;
if (c)
c.title = "\u0639\u0645\u0644\u064A\u0627\u062A: ".concat(stat.writes, " \u00B7 \u0625\u0634\u0639\u0627\u0631\u0627\u062A \u0645\u0648\u0633\u0648\u0645\u0629: ").concat(stat.sent, " \u00B7 \u0645\u062D\u062A\u062C\u0632\u0629: ").concat(stat.blocked, " \u00B7 \u0623\u062E\u0637\u0627\u0621: ").concat(stat.errors);
});
}
function banner() {
var _this = this;
if (!document.body) {
document.addEventListener('DOMContentLoaded', banner, { once: true });
return;
}
if (document.getElementById('gmt-training-banner'))
return;
bar = document.createElement('div');
bar.id = 'gmt-training-banner';
bar.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147482999;background:#b45309;color:#fff;font-family:Cairo,Arial,sans-serif;font-size:12px;font-weight:900;display:flex;align-items:center;gap:8px;padding:5px 10px;direction:rtl;height:36px;box-sizing:border-box;box-shadow:0 2px 8px rgba(0,0,0,.18);';
var B = 'flex:0 0 auto;border:none;border-radius:99px;padding:4px 11px;font-weight:900;font-family:inherit;font-size:11px;cursor:pointer;white-space:nowrap;';
bar.innerHTML =
'<span style="flex:0 0 auto;white-space:nowrap">🎓 تدريبي</span>' +
'<span id="gts-counts" style="flex:0 0 auto;background:rgba(0,0,0,.22);border-radius:99px;padding:2px 9px;font-size:10.5px;white-space:nowrap"></span>' +
'<span style="flex:1 1 auto;min-width:0;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none" data-skip-fit="1">' +
'<button id="gts-guide" style="' + B + 'background:#fff;color:#b45309;">📘 الدروس</button>' +
'<button id="gts-report" style="' + B + 'background:rgba(255,255,255,.18);color:#fff;">📋 التقرير</button>' +
'<button id="gts-reset" style="' + B + 'background:rgba(255,255,255,.18);color:#fff;">♻️ من جديد</button>' +
'<button id="gts-exit" style="' + B + 'background:#111;color:#fff;">✖ خروج</button>' +
'</span>';
document.body.appendChild(bar);
try {
if (window.GMTTopBars)
GMTTopBars.apply();
}
catch (_) { }
bar.querySelector('#gts-exit').onclick = function () { return __awaiter(_this, void 0, void 0, function () { return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, (window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); })('إنهاء التدريب ومسح كل ما أنشأته؟ (لن يتأثر شيء بقاعدتك)')];
case 1:
if (_b.sent())
exit();
return [2];
}
}); }); };
var gb = bar.querySelector('#gts-guide');
if (gb)
gb.onclick = function () {
if (window.GMTLearn && GMTLearn.has())
return GMTLearn.open();
if (window.GMTGuide && window.GMTGuide.walkthrough)
return window.GMTGuide.walkthrough();
if (window.GMTGuide && window.GMTGuide.open)
return window.GMTGuide.open();
var btn = document.getElementById('gmt-guide-btn');
if (btn)
return btn.click();
alert('الدليل التفاعلي غير محمّل بهذه الصفحة. تأكّد من رفع ملفات gmt-guide بجانبها.');
};
bar.querySelector('#gts-reset').onclick = function () { return __awaiter(_this, void 0, void 0, function () {
return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, (window.GMTAsk ? GMTAsk.confirm : function (m) { return Promise.resolve(window.confirm(m)); })('مسح جلسة التدريب والبدء من جديد؟')];
case 1:
if (!(_b.sent()))
return [2];
DB = { rows: {}, patches: {}, deleted: {}, seq: 0 };
LOG = [];
stat.writes = stat.blocked = stat.errors = 0;
save();
try {
sessionStorage.removeItem(SS_LOG);
}
catch (_) { }
location.reload();
return [2];
}
});
}); };
bar.querySelector('#gts-report').onclick = openReport;
paintBanner();
}
banner();
function buildReport() {
var t0 = Number((function () { try {
return sessionStorage.getItem(SS_T0);
}
catch (_) {
return 0;
} })() || Date.now());
var mins = Math.max(1, Math.round((Date.now() - t0) / 60000));
var u = (window.GMTBug && GMTBug.list) ? '' : '';
var head = [
'═══ تقرير جلسة تدريبية — GMT 🎓 ═══',
'الصفحة: ' + document.title,
'المدة: ' + mins + ' دقيقة',
"\u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u0645\u064F\u062D\u0627\u0643\u0627\u0629: ".concat(stat.writes, " \u00B7 \u0625\u0634\u0639\u0627\u0631\u0627\u062A \u062A\u064A\u0644\u064A\u063A\u0631\u0627\u0645 \u0645\u0648\u0633\u0648\u0645\u0629: ").concat(stat.sent, " \u00B7 \u0625\u0634\u0639\u0627\u0631\u0627\u062A \u0645\u062D\u062A\u062C\u0632\u0629: ").concat(stat.blocked, " \u00B7 \u0627\u0644\u0623\u062E\u0637\u0627\u0621: ").concat(stat.errors),
'⚠️ لم تُكتب أي بيانات بالقاعدة ولم يُخصم أي مخزون. رسائل تيليغرام أُرسلت بختم «تدريبية».',
'──────────────────────',
].join('\n');
var ICON = { blocked: '🔒', error: '🔴', sent: '📨', write: '✍️' };
var body = LOG.map(function (e, i) { return "#".concat(i + 1, " [").concat(e.t, "] ").concat(ICON[e.k] || '•', " ").concat(e.title).concat(e.detail ? '\n   ↳ ' + e.detail : ''); }).join('\n');
var inspect = (window.GMTInspect && typeof GMTInspect.report === 'function') ? '\n\n═══ رحلة المتدرّب (المفتّش) ═══\n' + GMTInspect.report() : '';
return head + '\n' + (body || 'لم تُنفَّذ أي عملية بعد.') + inspect + u;
}
function openReport() {
var _this = this;
var _gmtM_SH_D04o_3 = GMTModal.open({ bare: true, dismissible: false });
var ov = _gmtM_SH_D04o_3.el;
_gmtM_SH_D04o_3.body.innerHTML =
'<div style="background:#161a22;color:#e7e9ee;border:1px solid #2a3040;border-radius:16px;max-width:620px;width:100%;max-height:86vh;display:flex;flex-direction:column;padding:16px;">' +
"<div style=\"font-weight:900;font-size:15px;margin-bottom:3px;\">\uD83C\uDF93 \u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u062C\u0644\u0633\u0629 \u0627\u0644\u062A\u062F\u0631\u064A\u0628\u064A\u0629</div>" +
"<div style=\"font-size:11px;color:#9aa3b2;font-weight:700;margin-bottom:9px;line-height:1.7;\">\u0645\u062D\u0627\u0643\u0627\u0629: <b>".concat(stat.writes, "</b> \u0639\u0645\u0644\u064A\u0629 \u00B7 <b>").concat(stat.sent, "</b> \u0625\u0634\u0639\u0627\u0631 \u0645\u0648\u0633\u0648\u0645 \u00B7 <b>").concat(stat.blocked, "</b> \u0645\u062D\u062A\u062C\u064E\u0632 \u00B7 <b>").concat(stat.errors, "</b> \u062E\u0637\u0623. \u0644\u0627 \u0634\u064A\u0621 \u0648\u0635\u0644 \u0644\u0644\u0642\u0627\u0639\u062F\u0629 \u0648\u0644\u0627 \u0646\u0642\u0635 \u0645\u0646 \u0627\u0644\u0645\u062E\u0632\u0648\u0646 \u00B7 \u0631\u0633\u0627\u0626\u0644 \u062A\u064A\u0644\u064A\u063A\u0631\u0627\u0645 \u0648\u0635\u0644\u062A \u0628\u062E\u062A\u0645 \u00AB\u062A\u062F\u0631\u064A\u0628\u064A\u0629\u00BB.</div>") +
'<textarea readonly id="gts-ta" style="flex:1;min-height:260px;background:#0e1117;color:#cdd3de;border:1px solid #2a3040;border-radius:10px;padding:10px;font-size:11px;line-height:1.7;direction:rtl;text-align:right;white-space:pre-wrap;"></textarea>' +
'<div style="display:flex;gap:8px;margin-top:10px;">' +
'<button id="gts-copy" style="flex:1;background:#D5001C;color:#fff;border:none;border-radius:10px;padding:11px;font-weight:900;font-family:inherit;cursor:pointer;">📋 نسخ التقرير</button>' +
'<button id="gts-close" style="background:#232936;color:#c6ccd8;border:none;border-radius:10px;padding:11px 14px;font-weight:800;font-family:inherit;cursor:pointer;">إغلاق</button>' +
'</div></div>';
var ta = ov.querySelector('#gts-ta');
ta.value = buildReport();
ov.querySelector('#gts-close').onclick = function () { return _gmtM_SH_D04o_3.close(); };
ov.querySelector('#gts-copy').onclick = function () { return __awaiter(_this, void 0, void 0, function () {
var _25;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
_b.trys.push([0, 2, , 3]);
return [4, navigator.clipboard.writeText(ta.value)];
case 1:
_b.sent();
return [3, 3];
case 2:
_25 = _b.sent();
ta.select();
try {
document.execCommand('copy');
}
catch (_) { }
return [3, 3];
case 3:
ov.querySelector('#gts-copy').textContent = '✓ نُسخ';
return [2];
}
});
}); };
}
window.addEventListener('error', function (e) { if (e && e.message)
rec('error', 'خطأ برمجي: ' + e.message, ''); });
window.addEventListener('unhandledrejection', function (e) { var r = e && e.reason; rec('error', 'خطأ: ' + ((r && (r.message || r)) || ''), ''); });
setTimeout(function () { try {
if (window.GMTBug && GMTBug.setSilent)
GMTBug.setSilent(false);
}
catch (_) { } }, 1200);
window.GMTSandbox = {
active: true,
version: 2,
db: DB,
log: function () { return LOG.slice(); },
stats: function () { return Object.assign({}, stat); },
record: rec,
report: buildReport,
openReport: openReport,
enter: enter,
exit: exit,
wipe: function () { DB = { rows: {}, patches: {}, deleted: {}, seq: 0 }; LOG = []; save(); try {
sessionStorage.removeItem(SS_LOG);
}
catch (_) { } },
};
console.info('%c🎓 الوضع التدريبي v2 — كل كتابة محاكاة · تيليغرام موسوم بـتدريبية', 'background:#b45309;color:#fff;padding:2px 8px;border-radius:4px;');
})();
(function (global) {
'use strict';
if (global.GMTChecklist)
return;
var LISTS = {
purchases: { title: 'المشتريات', test: [
'فاتورة شراء جديدة (استيراد ألماني/صيني + فوري)',
'التصدير · النسخة الاحتياطية JSON · Excel',
'إدخال الصور من Excel',
'التسعير + توزيع المصاريف على التكلفة',
'تحويل العملة',
'الترحيل الكامل + الجزئي (لا مضاعفة!)',
'ترحيل فاتورة فيها منتج محذوف (يُعاد تلقائياً)',
'إعادة ترحيل فاتورة مرحّلة (يجب أن يمنع المضاعفة)',
'المسودة: أغلق التبويب ثم افتح (استعادة)',
'اكتب اسم منتج موجود بالبحث (يجب أن يظهر)',
], neu: ['منع المضاعفة عبر سجل الاستلام', 'إعادة المحذوف تلقائياً', 'التعرّف على المنتج من السيرفر'] },
inventory: { title: 'الجرد', test: [
'إضافة منتج + تحديد «حد التنبيه»',
'تعديل الكمية (قفل سيادي + سبب إجباري)',
'اضغط «سعر الشراء 🔗» (ينقلك لفاتورة المشتريات)',
'الحذف الفردي (يحذّر إن مرتبط بفاتورة)',
'الحذف الجماعي (يحذّر من الفواتير المعلّقة)',
'مؤشّر «مخزون منخفض ⚠️» عند بلوغ الحد',
'فرز المنتجات القديمة (INV-8)',
'الوضع الجماعي: excel/باركود/جرد/سعر/حذف',
'طباعة الملصقات',
'الفاحص/التدقيق الذكي',
], neu: ['حد تنبيه لكل منتج + مؤشّر', 'سعر الشراء → المشتريات', 'تحذير الحذف الجماعي'] },
orders: { title: 'الأوردرات', test: ['إنشاء أوردر', 'تحويل الأوردر لفاتورة كاشير', 'العرابين (الحجوزات)', 'زر شاشات التعريف'], neu: ['إصلاح زر التعريف'] },
warranty_new: { title: 'إنشاء الكفالة', test: ['إنشاء كفالة جديدة', 'الطباعة', 'ربطها بالفاتورة'], neu: ['تغطية البوتات أُضيفت'] },
warranty_find: { title: 'بحث الكفالة', test: ['بحث برقم/باركود', 'عرض التفاصيل'], neu: ['تغطية البوتات أُضيفت'] },
warranty_admin: { title: 'أدمن الكفالة', test: ['تعديل كفالة', 'حذف', 'التقارير'], neu: [] },
contracts: { title: 'العقود', test: ['تسجيل الدخول', 'إنشاء عقد', 'الطباعة'], neu: [] },
tracking: { title: 'تتبع الشحنة', test: ['تتبع شحنة برقمها', 'عرض الحالة'], neu: ['تغطية البوتات أُضيفت'] },
};
function pid() {
try {
if (global.GMTBug && GMTBug.pageId) {
var p = GMTBug.pageId();
if (p)
return p;
}
}
catch (e) { }
var t = decodeURIComponent((location.pathname || '') + ' ' + (document.title || ''));
if (/purchase|المشتريات/i.test(t))
return 'purchases';
if (/inventory|الجرد/i.test(t))
return 'inventory';
if (/order|الأوردر/i.test(t))
return 'orders';
if (/إنشاء_الكفالة|new.*warrant/i.test(t))
return 'warranty_new';
if (/بحث_الكفالة/i.test(t))
return 'warranty_find';
if (/أدمن_الكفالة/i.test(t))
return 'warranty_admin';
if (/contract|العقود/i.test(t))
return 'contracts';
if (/tracking|الشحنة/i.test(t))
return 'tracking';
return null;
}
function open() {
var id = pid();
var L = id && LISTS[id];
if (!L) {
alert('لا قائمة فحص لهذه الصفحة.');
return;
}
var _gmtM_SH_D04o_4 = GMTModal.open({ bare: true, dismissible: false, id: 'gmt-cl-ov' });
var ov = _gmtM_SH_D04o_4.el;
ov.id = 'gmt-cl-ov';
ov._gmtClose = function () { _gmtM_SH_D04o_4.close(); };
var rows = L.test.map(function (t, i) { return '<label style="display:flex;gap:8px;align-items:flex-start;padding:8px 10px;border-bottom:1px solid #f1f5f9;font-size:13px;cursor:pointer;"><input type="checkbox" style="margin-top:3px;"><span>' + t + '</span></label>'; }).join('');
var neu = (L.neu && L.neu.length) ? '<div style="margin-top:10px;padding:10px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;font-size:12px;"><b>✨ ميزات جديدة تستحقّ الفحص:</b><br>' + L.neu.map(function (x) { return '• ' + x; }).join('<br>') + '</div>' : '';
_gmtM_SH_D04o_4.body.innerHTML = '<div style="background:#fff;border-radius:16px;max-width:440px;width:100%;max-height:85vh;overflow:auto;padding:18px;">'
+ '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><div style="font-weight:900;font-size:16px;">📋 قائمة فحص: ' + L.title + '</div>'
+ '<button onclick="document.getElementById(\'gmt-cl-ov\')._gmtClose()" style="background:#dc2626;color:#fff;border:none;border-radius:8px;padding:4px 12px;font-weight:800;cursor:pointer;">إغلاق</button></div>'
+ '<div style="font-size:11.5px;color:#526077;margin-bottom:8px;">جرّب كل بند وتأكّد أنه يعمل. (تعوّض عن التعليم التفاعلي.)</div>'
+ '<div style="border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;">' + rows + '</div>' + neu + '</div>';
ov.onclick = function () { _gmtM_SH_D04o_4.close(); };
}
function mount() {
if (!window._devToolsAllowed())
return;
if (!pid() || document.getElementById('gmt-cl-btn'))
return;
var b = document.createElement('button');
b.id = 'gmt-cl-btn';
b.textContent = '📋';
b.title = 'قائمة الفحص';
b.style.cssText = 'position:fixed;bottom:150px;left:16px;z-index:99997;width:46px;height:46px;border-radius:50%;background:#0f1219;color:#fff;border:none;font-size:20px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25);';
b.onclick = open;
document.body.appendChild(b);
}
global.GMTChecklist = { open: open, mount: mount, lists: LISTS };
if (document.readyState !== 'loading')
mount();
else
document.addEventListener('DOMContentLoaded', mount);
})(window);
;
(function (global) {
'use strict';
var ADMIN_ONLY = {
'settl-btn': {
label: 'الحساب الجاري والتسويات',
home: 'صفحة الأدمن',
ready: function () { return Array.isArray(global.branches) && global.branches.length > 0; }
}
};
var STACK_IDS = ['gmt-health-btn', 'gmt-hp-btn', 'intg-btn', 'settl-btn', 'gmt-cl-btn', 'gmt-draft-badge'];
function gate() {
Object.entries(ADMIN_ONLY).forEach(function (_b) {
var _c = __read(_b, 2), id = _c[0], cfg = _c[1];
var el = document.getElementById(id);
if (!el || el.dataset.gmtGated)
return;
if (cfg.ready())
return;
el.dataset.gmtGated = '1';
el.style.display = 'none';
try {
(global.__gmtGatedTools = global.__gmtGatedTools || []).push("".concat(cfg.label, ": \u0645\u062E\u0641\u064A\u0651\u0629 \u0647\u0646\u0627 \u2014 \u0645\u0643\u0627\u0646\u0647\u0627 ").concat(cfg.home, " (\u0644\u0627 \u062A\u062A\u0648\u0641\u0651\u0631 \u0628\u064A\u0627\u0646\u0627\u062A\u0647\u0627 \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u0635\u0641\u062D\u0629)"));
}
catch (_) { }
});
}
function stack() {
var bottom = 16;
STACK_IDS.forEach(function (id) {
var el = document.getElementById(id);
if (!el)
return;
var cs = global.getComputedStyle ? getComputedStyle(el) : null;
if (el.style.display === 'none' || (cs && cs.display === 'none'))
return;
el.style.left = '14px';
el.style.right = 'auto';
el.style.bottom = bottom + 'px';
bottom += (el.offsetHeight || 40) + 10;
});
}
function apply() { try {
gate();
stack();
}
catch (_) { } }
function init() {
apply();
[200, 600, 1500, 3000].forEach(function (ms) { return setTimeout(apply, ms); });
try {
var mo = new MutationObserver(function (muts) {
if (muts.some(function (m) { return Array.from(m.addedNodes || []).some(function (n) { var _b; return n.nodeType === 1 && (STACK_IDS.includes(n.id) || ((_b = n.querySelector) === null || _b === void 0 ? void 0 : _b.call(n, 'button[id]'))); }); }))
setTimeout(apply, 60);
});
mo.observe(document.body, { childList: true, subtree: false });
}
catch (_) { }
}
global.GMTFabStack = { apply: apply, gated: function () { return global.__gmtGatedTools || []; } };
if (document.body)
init();
else
document.addEventListener('DOMContentLoaded', init);
})(window);
;
(function (global) {
'use strict';
var SESSION_MS = 10 * 60 * 1000;
var unlockedAt = 0;
function pw() { return global.GMT_SOVEREIGN_PW || (global.GMTAuth && GMTAuth.DEFAULT) || '2003'; }
function page() { try {
return (location.pathname.split('/').pop() || 'unknown');
}
catch (_) {
return 'unknown';
} }
function actor() {
try {
var adm = global.GMTRole && GMTRole.name && GMTRole.name();
if (adm)
return /^الأدمن/.test(adm) ? adm : 'الأدمن ' + adm;
var cu = global.currentUser || (typeof currentUser !== 'undefined' ? currentUser : null);
if (cu && (cu.display_name || cu.username))
return cu.display_name || cu.username;
var u = JSON.parse((localStorage.getItem('gmt_session') || localStorage.getItem('gmt_user')) || '{}');
if (u.name || u.display_name)
return u.name || u.display_name;
var br = localStorage.getItem('gmt_branch');
return u.role || (br ? 'جهاز فرع ' + br : 'غير معروف');
}
catch (_) {
return 'غير معروف';
}
}
function creds() {
if (global.GMTCreds)
return global.GMTCreds();
var url = global.SB || global.SUPABASE_URL || (global.GMT_DB && GMT_DB.MAIN.url);
var key = global.KEY || global.SUPABASE_ANON_KEY || (global.GMT_DB && GMT_DB.MAIN.key);
return { url: url, key: key };
}
function rowOf(e) {
var row = {
at: (global.GMTClock && global.GMTClock.iso) ? global.GMTClock.iso() : new Date().toISOString(), actor: actor(), page: page(),
action: e.action || 'manual_edit', entity: e.entity || null,
entity_id: e.entityId != null ? String(e.entityId) : null,
entity_name: e.entityName || null, field: e.field || null,
old_value: e.oldValue != null ? String(e.oldValue) : null,
new_value: e.newValue != null ? String(e.newValue) : null,
reason: e.reason || null, sovereign: e.sovereign !== false,
meta: e.meta || null
};
try {
var _dv = localStorage.getItem('gmt_device_fp') || localStorage.getItem('gmt_device_id') || null;
var _ua = navigator.userAgent || '', _kind = /iphone|ipad/i.test(_ua) ? 'iOS' : /android/i.test(_ua) ? 'Android' : /windows/i.test(_ua) ? 'Windows' : /mac os/i.test(_ua) ? 'Mac' : 'جهاز';
row.meta = Object.assign({ cid: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), device: _dv ? String(_dv).slice(0, 40) : null, device_kind: _kind }, row.meta || {});
}
catch (_) { }
return row;
}
var QK = 'gmt_audit_q';
var qGet = function () { try {
var q = JSON.parse(localStorage.getItem(QK) || '[]');
return Array.isArray(q) ? q : [];
}
catch (_) {
return [];
} };
var qSet = function (q) { try {
if (q.length)
localStorage.setItem(QK, JSON.stringify(q.slice(-200)));
else
localStorage.removeItem(QK);
}
catch (_) { } };
function keep(rows) { rows = rows.filter(function (r) { return r && r.meta && r.meta.cid; }); if (rows.length)
qSet(qGet().concat(rows)); }
var flushing = false;
function flush() {
return __awaiter(this, void 0, void 0, function () {
var _b, url, key, run, _26;
var _this = this;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
if (flushing || navigator.onLine === false || !qGet().length)
return [2];
_b = creds(), url = _b.url, key = _b.key;
if (!url || !key)
return [2];
flushing = true;
run = function () { return __awaiter(_this, void 0, void 0, function () {
var h, _loop_2, _b, _c, row, state_2, e_60_1;
var e_60, _e;
return __generator(this, function (_f) {
switch (_f.label) {
case 0:
h = { apikey: key, Authorization: 'Bearer ' + key };
_loop_2 = function (row) {
var cid, drop, g, r;
return __generator(this, function (_g) {
switch (_g.label) {
case 0:
cid = row.meta.cid, drop = function () { return qSet(qGet().filter(function (x) { return x.meta.cid !== cid; })); };
if (Date.now() - new Date(row.at).getTime() > 14 * 864e5) {
drop();
return [2, "continue"];
}
return [4, fetch(url + '/rest/v1/gmt_audit?select=id&limit=1&meta->>cid=eq.' + encodeURIComponent(cid), { headers: h })];
case 1:
g = _g.sent();
if (!g.ok)
return [2, { value: void 0 }];
return [4, g.json()];
case 2:
if ((_g.sent()).length) {
drop();
return [2, "continue"];
}
return [4, fetch(url + '/rest/v1/gmt_audit', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }, h), body: JSON.stringify(row) })];
case 3:
r = _g.sent();
if (r.ok || r.status === 400)
drop();
else
return [2, { value: void 0 }];
return [2];
}
});
};
_f.label = 1;
case 1:
_f.trys.push([1, 6, 7, 8]);
_b = __values(qGet()), _c = _b.next();
_f.label = 2;
case 2:
if (!!_c.done) return [3, 5];
row = _c.value;
return [5, _loop_2(row)];
case 3:
state_2 = _f.sent();
if (typeof state_2 === "object")
return [2, state_2.value];
_f.label = 4;
case 4:
_c = _b.next();
return [3, 2];
case 5: return [3, 8];
case 6:
e_60_1 = _f.sent();
e_60 = { error: e_60_1 };
return [3, 8];
case 7:
try {
if (_c && !_c.done && (_e = _b.return)) _e.call(_b);
}
finally { if (e_60) throw e_60.error; }
return [7];
case 8: return [2];
}
});
}); };
_c.label = 1;
case 1:
_c.trys.push([1, 6, 7, 8]);
if (!(navigator.locks && navigator.locks.request)) return [3, 3];
return [4, navigator.locks.request(QK, { ifAvailable: true }, function (l) { return l ? run() : null; })];
case 2:
_c.sent();
return [3, 5];
case 3: return [4, run()];
case 4:
_c.sent();
_c.label = 5;
case 5: return [3, 8];
case 6:
_26 = _c.sent();
return [3, 8];
case 7:
flushing = false;
return [7];
case 8: return [2];
}
});
});
}
global.addEventListener('online', function () { return setTimeout(flush, 3000); });
setTimeout(flush, 12000);
var batch = null;
function log(e) {
var _this = this;
var row;
try {
row = rowOf(e);
}
catch (err) {
return Promise.reject(err);
}
if (!batch) {
var b_2 = batch = { rows: [], p: null };
b_2.p = Promise.resolve().then(function () { return __awaiter(_this, void 0, void 0, function () {
var ok, out, _b, _c, r, _e, _f, e_61_1;
var e_61, _g;
return __generator(this, function (_j) {
switch (_j.label) {
case 0:
batch = null;
if (!(b_2.rows.length < 2)) return [3, 2];
return [4, post(b_2.rows[0])];
case 1: return [2, [_j.sent()]];
case 2: return [4, post(b_2.rows, true)];
case 3:
ok = _j.sent();
if (ok !== null)
return [2, b_2.rows.map(function () { return ok; })];
out = [];
_j.label = 4;
case 4:
_j.trys.push([4, 9, 10, 11]);
_b = __values(b_2.rows), _c = _b.next();
_j.label = 5;
case 5:
if (!!_c.done) return [3, 8];
r = _c.value;
_f = (_e = out).push;
return [4, post(r)];
case 6:
_f.apply(_e, [_j.sent()]);
_j.label = 7;
case 7:
_c = _b.next();
return [3, 5];
case 8: return [3, 11];
case 9:
e_61_1 = _j.sent();
e_61 = { error: e_61_1 };
return [3, 11];
case 10:
try {
if (_c && !_c.done && (_g = _b.return)) _g.call(_b);
}
finally { if (e_61) throw e_61.error; }
return [7];
case 11: return [2, out];
}
});
}); });
}
var b = batch, i = b.rows.push(row) - 1;
return b.p.then(function (a) { return a[i]; });
}
function logMany(list) {
return __awaiter(this, void 0, void 0, function () { return __generator(this, function (_b) {
return [2, list && list.length ? post(list.map(rowOf)) : true];
}); });
}
function post(row, quiet) {
return __awaiter(this, void 0, void 0, function () {
var _b, url, key, r, d, err_5;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
_b = creds(), url = _b.url, key = _b.key;
if (!url || !key) {
console.error('[GMTAudit] لا مفاتيح قاعدة — لم يُسجَّل:', row);
return [2, false];
}
_c.label = 1;
case 1:
_c.trys.push([1, 5, , 6]);
return [4, fetch(url + '/rest/v1/gmt_audit', {
method: 'POST',
headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
body: JSON.stringify(row)
})];
case 2:
r = _c.sent();
if (!!r.ok) return [3, 4];
if (quiet && r.status === 400)
return [2, null];
return [4, r.text().catch(function () { return ''; })];
case 3:
d = _c.sent();
console.error('[GMTAudit] فشل التسجيل', r.status, d);
alert('⚠️ لم يُحفَظ سجلّ التدقيق (' + r.status + ').\nالتعديل قد يكون تمّ، لكن أثره غير مسجَّل.\n' +
(/does not exist|schema cache/i.test(d) ? 'السبب المرجّح: جدول gmt_audit غير منشأ — شغّل ملف SQL ‏1️⃣7️⃣.' : ''));
return [2, false];
case 4:
if (qGet().length)
setTimeout(flush, 1500);
return [2, true];
case 5:
err_5 = _c.sent();
console.error('[GMTAudit]', err_5);
keep([].concat(row));
return [2, false];
case 6: return [2];
}
});
});
}
function require_(e) {
return __awaiter(this, void 0, void 0, function () {
var fresh, p, _ok, _b, _27, reason, _c;
return __generator(this, function (_e) {
switch (_e.label) {
case 0:
e = e || {};
fresh = (Date.now() - unlockedAt) < SESSION_MS || !!(global.GMTAuth && global.GMTAuth.accountAdmin && global.GMTAuth.accountAdmin());
if (!!fresh) return [3, 8];
return [4, (window.GMTAsk ? GMTAsk.prompt : function (m, o) { return Promise.resolve(window.prompt(m, o && o.value)); })('🔐 تعديل يدوي — يتطلّب صلاحية سيادية\n\n' +
(e.entityName ? 'على: ' + e.entityName + '\n' : '') +
(e.field ? 'الحقل: ' + e.field + '\n' : '') +
((e.oldValue != null && e.newValue != null) ? "\u0645\u0646 \u00AB".concat(e.oldValue, "\u00BB \u0625\u0644\u0649 \u00AB").concat(e.newValue, "\u00BB\n") : '') +
'\nكل تعديل يُسجَّل بالكامل في سجلّ التدقيق.\nأدخل كلمة السر السيادية:')];
case 1:
p = _e.sent();
if (p === null)
return [2, false];
_ok = false;
_e.label = 2;
case 2:
_e.trys.push([2, 6, , 7]);
if (!global.GMTAuth) return [3, 4];
return [4, global.GMTAuth.check('sovereign', p)];
case 3:
_b = _e.sent();
return [3, 5];
case 4:
_b = (p === pw());
_e.label = 5;
case 5:
_ok = _b;
return [3, 7];
case 6:
_27 = _e.sent();
_ok = (p === pw());
return [3, 7];
case 7:
if (!_ok) {
alert('⛔ كلمة سر غير صحيحة — لم يُنفَّذ شيء.');
return [2, false];
}
unlockedAt = Date.now();
_e.label = 8;
case 8:
if (!(e.reason != null)) return [3, 9];
_c = e.reason;
return [3, 11];
case 9: return [4, (window.GMTAsk ? GMTAsk.prompt : function (m, o) { return Promise.resolve(window.prompt(m, o && o.value)); })('📝 سبب التعديل (إجباري — يُحفظ في سجلّ التدقيق):')];
case 10:
_c = _e.sent();
_e.label = 11;
case 11:
reason = _c;
if (!reason || !String(reason).trim()) {
alert('⛔ السبب إجباري — أُلغي التعديل.');
return [2, false];
}
return [4, log(Object.assign({}, e, { reason: String(reason).trim(), sovereign: true }))];
case 12:
_e.sent();
return [2, true];
}
});
});
}
function recent(limit) {
return __awaiter(this, void 0, void 0, function () {
var _b, url, key, r, _c, _28;
return __generator(this, function (_e) {
switch (_e.label) {
case 0:
_b = creds(), url = _b.url, key = _b.key;
if (!url || !key)
return [2, []];
_e.label = 1;
case 1:
_e.trys.push([1, 6, , 7]);
return [4, fetch("".concat(url, "/rest/v1/gmt_audit?select=*&order=at.desc&limit=").concat(limit || 50), { headers: { apikey: key, Authorization: 'Bearer ' + key } })];
case 2:
r = _e.sent();
if (!r.ok) return [3, 4];
return [4, r.json()];
case 3:
_c = _e.sent();
return [3, 5];
case 4:
_c = [];
_e.label = 5;
case 5: return [2, _c];
case 6:
_28 = _e.sent();
return [2, []];
case 7: return [2];
}
});
});
}
global.GMTAudit = { require: require_, log: log, logMany: logMany, recent: recent, isUnlocked: function () { return (Date.now() - unlockedAt) < SESSION_MS; } };
})(window);
;
(function (global) {
'use strict';
var ORDER = ['gmt-refresh-bar', 'gmt-cache-notice', 'gmt-training-banner', 'gmt-sovereign-bar', 'gmt-update-bar'];
function visible(el) {
if (!el)
return false;
if (el.style.display === 'none')
return false;
try {
var cs = getComputedStyle(el);
if (cs.display === 'none' || cs.visibility === 'hidden')
return false;
}
catch (_) { }
return true;
}
function apply() {
try {
var top_1 = 0;
ORDER.forEach(function (id) {
var el = document.getElementById(id);
if (!visible(el))
return;
el.style.top = top_1 + 'px';
el.style.zIndex = String(9000 - top_1);
top_1 += el.offsetHeight || 34;
});
if (document.body)
document.body.style.paddingTop = top_1 ? top_1 + 'px' : '';
try {
document.documentElement.style.setProperty('--gmt-topbars', (top_1 || 0) + 'px');
}
catch (_) { }
}
catch (_) { }
}
function init() {
apply();
[150, 500, 1200, 2500].forEach(function (ms) { return setTimeout(apply, ms); });
try {
var q_1 = false;
new MutationObserver(function (muts) {
var hit = muts.some(function (m) { return __spreadArray(__spreadArray([], __read(m.addedNodes), false), __read(m.removedNodes), false).some(function (n) { return n.nodeType === 1 && ORDER.includes(n.id); }); });
if (!hit || q_1)
return;
q_1 = true;
requestAnimationFrame(function () { q_1 = false; apply(); });
}).observe(document.body, { childList: true, subtree: false });
global.addEventListener('resize', apply);
}
catch (_) { }
}
global.GMTTopBars = { apply: apply };
if (document.body)
init();
else
document.addEventListener('DOMContentLoaded', init);
})(window);
