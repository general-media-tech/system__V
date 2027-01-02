(function (g) {
'use strict';
if (g.__gmtAppGuard)
return;
g.__gmtAppGuard = 1;
try {
var L = g.location, pth = decodeURIComponent(L.pathname || '');
if (!/^https?:$/.test(L.protocol))
return;
var CUST = /(^|\/)(store|site|search|track_order|guarantee|أماكن_الوصول|ابق_على_اطلاع)\.html$/i;
var appQ = /[?&]app=store\b/.test(L.search);
if (appQ)
g.sessionStorage.setItem('gmt_store_app', '1');
if (g.sessionStorage.getItem('gmt_store_app') === '1' && !CUST.test(pth)) {
L.replace('store.html' + (appQ ? '?app=store' : ''));
return;
}
g.setTimeout(function () {
try {
var at = +g.localStorage.getItem('gmt_public_site_base_at') || 0, D = g.GMT_DB && g.GMT_DB.MAIN;
if (Date.now() - at < 30 * 60 * 1000 || !D || !D.url || !g.fetch)
return;
g.localStorage.setItem('gmt_public_site_base_at', String(Date.now()));
g.fetch(D.url + '/rest/v1/gmt_settings?key=eq.public_site_base&select=value', { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } })
.then(function (r) { return r.ok ? r.json() : null; }).then(function (rows) {
if (!Array.isArray(rows))
return;
var v = String((rows[0] && rows[0].value) || '').trim();
if (v && !/\/$/.test(v))
v += '/';
g.localStorage.setItem('gmt_public_site_base', /^https:\/\//.test(v) ? v : '');
}).catch(function () { });
}
catch (_) { }
}, 2500);
var site = g.localStorage.getItem('gmt_public_site_base') || '';
if (CUST.test(pth) && /^https:\/\/[^\s]+\/$/.test(site) && site.indexOf(L.origin + '/') !== 0)
L.replace(site + pth.replace(/^.*\//, '') + L.search + L.hash);
}
catch (_) { }
})(typeof window !== 'undefined' ? window : this);
(function (global) {
'use strict';
var GMT_DB = {
MAIN: {
url: 'https://ysawzwtmodkqqbqoiojj.supabase.co',
key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlzYXd6d3Rtb2RrcXFicW9pb2pqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0NjI0OTUsImV4cCI6MjA5MjAzODQ5NX0.g-dBDpHzMsP_0IQAKFxzWkKzc_I13bGUMeYNgcUmrKQ',
},
WARRANTY: {
url: 'https://ysawzwtmodkqqbqoiojj.supabase.co',
key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlzYXd6d3Rtb2RrcXFicW9pb2pqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0NjI0OTUsImV4cCI6MjA5MjAzODQ5NX0.g-dBDpHzMsP_0IQAKFxzWkKzc_I13bGUMeYNgcUmrKQ',
},
STORE: {
url: 'https://tupldwylzrkjzqtaiscv.supabase.co',
key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR1cGxkd3lsenJranpxdGFpc2N2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU0OTEzNTQsImV4cCI6MjA5MTA2NzM1NH0.RKsdAg4v7TcuMhBepztJtRdTtsR-f8cMcoDXKmnZXO0',
},
STANDBY: { url: '', key: '' },
SITE: {
url: 'https://znpakcaizvkwqzhosxvm.supabase.co',
key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpucGFrY2FpenZrd3F6aG9zeHZtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAzMzM0NTMsImV4cCI6MjA5NTkwOTQ1M30.YW3YuT-RRTpKw5WeFHkPeTUcXBBtaQFGCaCrBQWykks',
},
};
GMT_DB.headers = function (db, extra) { return Object.assign({
apikey: db.key,
Authorization: 'Bearer ' + db.key,
'Content-Type': 'application/json',
}, extra || {}); };
GMT_DB.client = function (db) { return (global.supabase && global.supabase.createClient)
? global.supabase.createClient(db.url, db.key)
: null; };
Object.freeze(GMT_DB);
var _pub = (function () {
try {
var u = location.origin + location.pathname.replace(/[^/]*$/, '');
if (/^https?:/.test(u) && !/localhost|127\.0\.0\.1/.test(u)) {
try {
localStorage.setItem('gmt_public_base', u);
}
catch (_) { }
return u;
}
var sv = localStorage.getItem('gmt_public_base');
if (sv)
return sv;
}
catch (_) { }
return 'https://general-media-tech.github.io/system__V/';
})();
var _site = (function () {
try {
var v = localStorage.getItem('gmt_public_site_base') || '';
if (/^https:\/\/[^\s]+\/$/.test(v))
return v;
}
catch (_) { }
return _pub;
})();
global.GMT_LINKS = global.GMT_LINKS || {
base: _site,
sys: _pub,
track: _site + 'track_order.html',
store: _site + 'store.html',
coupon: _site + 'store.html?story=1'
};
global.GMT_DB = GMT_DB;
if (!global.GMT_CONFIG) {
global.GMT_CONFIG = Object.freeze({
SUPABASE_URL: GMT_DB.MAIN.url,
SUPABASE_ANON_KEY: GMT_DB.MAIN.key,
WARRANTY_URL: GMT_DB.WARRANTY.url,
WARRANTY_ANON_KEY: GMT_DB.WARRANTY.key,
STORE_URL: GMT_DB.STORE.url,
STORE_ANON_KEY: GMT_DB.STORE.key,
SITE_URL: GMT_DB.SITE.url,
SITE_ANON_KEY: GMT_DB.SITE.key,
});
}
if (!global.SUPABASE_URL)
global.SUPABASE_URL = GMT_DB.MAIN.url;
if (!global.SUPABASE_ANON_KEY)
global.SUPABASE_ANON_KEY = GMT_DB.MAIN.key;
if (!global.SUPABASE_KEY)
global.SUPABASE_KEY = GMT_DB.MAIN.key;
if (!global.GMT_STORE_WHATSAPP)
global.GMT_STORE_WHATSAPP = '963939773715';
if (!global.GMT_DEFAULT_RATE)
global.GMT_DEFAULT_RATE = 140;
global.GMT_TELEGRAM = { token: 'gmt-relay', chat: '-1003870992994' };
})(window);
(function (g) {
if (!g || g.__gmtTgRelay || typeof g.fetch !== 'function')
return;
g.__gmtTgRelay = true;
var nativeFetch = g.fetch, MARK = 'gmt-relay', warned = false;
var RE = /^https:\/\/api\.telegram\.org\/bot([^/]+)\/([A-Za-z]+)(\?[^#]*)?$/;
function fail(desc) {
return new Response(JSON.stringify({ ok: false, relay: 'unreachable', description: desc }), { status: 503, headers: { 'Content-Type': 'application/json' } });
}
function warn(r) {
if (r && r.status === 503 && !warned) {
warned = true;
try {
console.warn('[GMT] بوت تيليغرام غير مضبوط بعد في الوسيط — ضع TG_BOT_TOKEN في أسرار Supabase (Edge Functions ← Secrets). التبليغ لم يُرسَل.');
}
catch (_) { }
}
return r;
}
var TG_OK = /^(b|strong|i|em|u|ins|s|strike|del|a|code|pre|span|tg-spoiler|tg-emoji|blockquote)$/i;
function tgClean(t) {
return String(t).replace(/<br\s*\/?>/gi, '\n').replace(/<\/?p(\s[^>]*)?>/gi, '\n')
.replace(/<\/?([a-zA-Z][\w-]*)(\s[^>]*)?>/g, function (m, tag) { return TG_OK.test(tag) ? m : ''; });
}
function tgCleanBody(opts) {
try {
var b = opts.body;
if (typeof b === 'string' && /"parse_mode"\s*:\s*"HTML"/i.test(b)) {
var o = JSON.parse(b);
['text', 'caption'].forEach(function (k) { if (typeof o[k] === 'string')
o[k] = tgClean(o[k]); });
opts.body = JSON.stringify(o);
}
else if (b && typeof URLSearchParams !== 'undefined' && b instanceof URLSearchParams && /^html$/i.test(b.get('parse_mode') || '')) {
['text', 'caption'].forEach(function (k) { if (b.has(k))
b.set(k, tgClean(b.get(k))); });
}
else if (b && typeof FormData !== 'undefined' && b instanceof FormData && /^html$/i.test(String(b.get('parse_mode') || ''))) {
['text', 'caption'].forEach(function (k) { var v = b.get(k); if (typeof v === 'string')
b.set(k, tgClean(v)); });
}
}
catch (_) { }
}
function relay(path, opts) {
var db = g.GMT_DB && g.GMT_DB.MAIN;
if (!db || !db.url || !db.key)
return Promise.resolve(fail('لا قاعدة للوسيط في هذه الصفحة'));
opts = Object.assign({}, opts || {});
tgCleanBody(opts);
var headers = new Headers(opts.headers || {});
headers.set('Authorization', 'Bearer ' + db.key);
headers.set('apikey', db.key);
var ac = (typeof AbortController === 'function' && !opts.signal) ? new AbortController() : null, tm = null;
if (ac) {
opts.signal = ac.signal;
tm = setTimeout(function () { try {
ac.abort();
}
catch (_) { } }, opts.timeoutMs || 20000);
}
delete opts.timeoutMs;
return nativeFetch.call(g, db.url + '/functions/v1/gmt-tg/' + path, Object.assign(opts, { method: 'POST', headers: headers }))
.then(function (r) { if (tm)
clearTimeout(tm); return warn(r); }, function (e) { if (tm)
clearTimeout(tm); throw e; });
}
var ORDER_KEYS = ['id', 'name', 'phone', 'address', 'product', 'price', 'subtotal', 'delivery', 'branch', 'notes', 'status', 'payment', 'coupon', 'discount', 'created_at', 'source'];
g.GMTRelay = {
call: relay,
jsonbinOrder: function (order) {
var o = {};
ORDER_KEYS.forEach(function (k) { if (order && order[k] != null && typeof order[k] !== 'object')
o[k] = order[k]; });
return relay('jsonbin-order', { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ order: o }), timeoutMs: 8000 })
.then(function (r) { return !!(r && r.ok); }, function () { return false; });
}
};
g.fetch = function (input, init) {
var url = typeof input === 'string' ? input : (input && input.url) || '';
var m = RE.exec(url);
if (!m || m[1] !== MARK)
return nativeFetch.apply(g, arguments);
var opts = Object.assign({}, init || {}), body = opts.body;
var headers = new Headers(opts.headers || {});
if (m[3] && (body == null || body === '')) {
var o = {};
new URLSearchParams(m[3].slice(1)).forEach(function (v, k) { o[k] = v; });
body = JSON.stringify(o);
headers.set('Content-Type', 'application/json');
}
return relay(m[2], Object.assign(opts, { headers: headers, body: body }));
};
})(typeof window !== 'undefined' ? window : this);
(function (g) {
'use strict';
if (g.__gmtStandby || typeof g.fetch !== 'function')
return;
g.__gmtStandby = 1;
function sb() { try {
var d = g.GMT_DB && g.GMT_DB.STANDBY;
if (d && d.url && d.key)
return d;
}
catch (_) { } return null; }
var DOWN_MS = 60 * 1000, downAt = 0, shown = false, inner = g.fetch;
function mainUrl() { try {
return (g.GMT_DB && g.GMT_DB.MAIN && g.GMT_DB.MAIN.url) || '';
}
catch (_) {
return '';
} }
function isRead(init, input) { var m = String((init && init.method) || (input && input.method) || 'GET').toUpperCase(); return m === 'GET' || m === 'HEAD'; }
function bad(st) { return st === 402 || st === 502 || st === 503 || st === 504 || st === 520 || st === 521 || st === 522 || st === 523 || st === 544; }
function banner() {
if (shown || !g.document)
return;
shown = true;
var put = function () {
try {
if (g.document.getElementById('gmt-standby-bar'))
return;
var d = g.document.createElement('div');
d.id = 'gmt-standby-bar';
d.setAttribute('role', 'status');
d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147483000;background:#92400e;color:#fff;font:700 12.5px/1.6 Cairo,Tahoma,sans-serif;padding:6px 12px;text-align:center;direction:rtl';
d.textContent = '⚠️ القاعدة الرئيسية متوقّفة مؤقّتاً — عم تشوف النسخة الاحتياطية (قراءة بس · ممكن تكون متأخّرة لساعات). التعديل والبيع بيرجعوا أوّل ما ترجع.';
(g.document.body || g.document.documentElement).appendChild(d);
}
catch (_) { }
};
if (g.document.body)
put();
else
g.addEventListener('DOMContentLoaded', put);
}
function viaStandby(path, init) {
var o = Object.assign({}, init || {}), h = new Headers(o.headers || {});
var S = sb();
h.set('apikey', S.key);
h.set('Authorization', 'Bearer ' + S.key);
o.headers = h;
delete o.signal;
return inner.call(g, S.url + path, o).then(function (r) { if (r.ok) {
banner();
try {
g.dispatchEvent(new CustomEvent('gmt-standby', { detail: { on: true } }));
}
catch (_) { }
} return r; });
}
g.fetch = function (input, init) {
var url = typeof input === 'string' ? input : (input && input.url) || '', base = mainUrl();
if (!sb() || !base || url.indexOf(base + '/rest/v1/') !== 0 || !isRead(init, input))
return inner.apply(g, arguments);
var path = url.slice(base.length);
if (downAt && Date.now() - downAt < DOWN_MS)
return viaStandby(path, init);
return inner.apply(g, arguments).then(function (r) {
if (!bad(r.status)) {
downAt = 0;
return r;
}
downAt = Date.now();
return viaStandby(path, init).catch(function () { return r; });
}, function (e) {
if (e && e.name === 'AbortError')
throw e;
downAt = Date.now();
return viaStandby(path, init).catch(function () { throw e; });
});
};
g.GMTStandby = { configured: function () { return !!sb(); }, active: function () { return !!downAt && Date.now() - downAt < DOWN_MS; }, url: function () { var S = sb(); return S ? S.url : ''; } };
})(typeof window !== 'undefined' ? window : this);
