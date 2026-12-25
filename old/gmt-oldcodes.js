(function (g) {
'use strict';
if (g.GMTOldCodes)
return;
var doc = g.document, LS = 'gmt_oldcodes_v1', PRE = 'bcalias:', M = Object.create(null);
function db() { var D = g.GMT_DB && g.GMT_DB.MAIN; return D && D.url ? D : null; }
function norm(c) { return String(c == null ? '' : c).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }).trim(); }
function set(o) { var n = Object.create(null); Object.keys(o || {}).forEach(function (k) { if (o[k] && o[k] !== k)
n[k] = String(o[k]); }); M = n; }
try {
set(JSON.parse(localStorage.getItem(LS) || '{}'));
}
catch (_) { }
function to(c) { var k = norm(c); return M[k] || c; }
function rest(m, path, body, prefer) {
return __awaiter(this, void 0, void 0, function () {
var D, h, r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
D = db();
if (!D)
throw new Error('لا اتصال');
h = { apikey: D.key, Authorization: 'Bearer ' + D.key };
if (body)
h['Content-Type'] = 'application/json';
if (prefer)
h.Prefer = prefer;
return [4, fetch(D.url + '/rest/v1/' + path, { method: m, headers: h, body: body ? JSON.stringify(body) : undefined })];
case 1:
r = _a.sent();
if (!r.ok)
throw new Error('HTTP ' + r.status);
return [2, m === 'GET' ? r.json() : null];
}
});
});
}
function load() {
return __awaiter(this, void 0, void 0, function () {
var rows, cur, live, out, N, i, ids, old;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, rest('GET', 'gmt_settings?key=like.' + encodeURIComponent(PRE + '*') + '&select=key,value&limit=1000')];
case 1:
rows = _a.sent();
rows = (Array.isArray(rows) ? rows : []).filter(function (r) { return r && String(r.key).indexOf(PRE) === 0 && r.value; });
cur = {}, live = {}, out = {}, N = 80, ids = rows.map(function (r) { return String(r.value).replace(/"/g, ''); }).filter(function (x, n, a) { return a.indexOf(x) === n; }), old = rows.map(function (r) { return String(r.key).slice(PRE.length); });
i = 0;
_a.label = 2;
case 2:
if (!(i < ids.length)) return [3, 5];
return [4, rest('GET', 'products?id=in.(' + ids.slice(i, i + N).map(encodeURIComponent).join(',') + ')&select=id,barcode')];
case 3:
(_a.sent()).forEach(function (p) { if (p.barcode)
cur[String(p.id)] = norm(p.barcode); });
_a.label = 4;
case 4:
i += N;
return [3, 2];
case 5:
i = 0;
_a.label = 6;
case 6:
if (!(i < old.length)) return [3, 9];
return [4, rest('GET', 'products?barcode=in.(' + old.slice(i, i + N).map(encodeURIComponent).join(',') + ')&select=id,barcode')];
case 7:
(_a.sent()).forEach(function (p) { live[norm(p.barcode)] = 1; });
_a.label = 8;
case 8:
i += N;
return [3, 6];
case 9:
rows.forEach(function (r, n) { var b = cur[String(r.value).replace(/"/g, '')]; if (b && !live[old[n]])
out[old[n]] = b; });
set(out);
try {
localStorage.setItem(LS, JSON.stringify(out));
}
catch (_) { }
return [2, Object.keys(out).length];
}
});
});
}
function add(old, pid, o) {
return __awaiter(this, void 0, void 0, function () {
var _1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
old = norm(old);
if (!pid)
return [2, false];
if (!(o && o.from)) return [3, 2];
return [4, rest('PATCH', 'gmt_settings?key=like.' + encodeURIComponent(PRE + '*') + '&value=eq.' + encodeURIComponent(o.from), { value: String(pid) }, 'return=minimal')];
case 1:
_a.sent();
_a.label = 2;
case 2:
if (!old) return [3, 4];
return [4, rest('POST', 'gmt_settings?on_conflict=key', [{ key: PRE + old, value: String(pid), updated_at: new Date().toISOString() }], 'resolution=merge-duplicates,return=minimal')];
case 3:
_a.sent();
_a.label = 4;
case 4:
_a.trys.push([4, 6, , 7]);
return [4, load()];
case 5:
_a.sent();
return [3, 7];
case 6:
_1 = _a.sent();
return [3, 7];
case 7: return [2, true];
}
});
});
}
function box(e) { var t = e.target; return t && t.tagName === 'INPUT' && /^(text|search|tel|number|)$/i.test(t.getAttribute('type') || '') && t.id !== 'f-barcode' && !/^(barcode|maker_barcode)$/.test(t.getAttribute('data-f') || '') ? t : null; }
function swap(t) { var k = norm(t.value), n = M[k]; if (!n)
return false; t.value = n; return true; }
if (doc) {
g.addEventListener('input', function (e) { var t = box(e); if (t)
swap(t); }, true);
g.addEventListener('keydown', function (e) { if (e.key !== 'Enter')
return; var t = box(e); if (t && swap(t))
t.dispatchEvent(new Event('input', { bubbles: true })); }, true);
}
var api = g.GMTOldCodes = { to: to, add: add, load: load, count: function () { return Object.keys(M).length; }, ready: null };
function boot() { api.ready = load().catch(function () { return -1; }); }
if (doc && doc.readyState === 'loading')
doc.addEventListener('DOMContentLoaded', boot);
else
boot();
}(typeof window !== 'undefined' ? window : this));
