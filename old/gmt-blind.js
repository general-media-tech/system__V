(function (g) {
'use strict';
if (g.GMTBlind)
return;
var doc = g.document, M = null, S = null, P = null, last = null, pend = '', busy = false, HIST = [], wipT = 0, step = 'scan', R = null, KNOWN = {};
var MIN_TAIL = 8;
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function E(v) { return encodeURIComponent(v); }
function snd(k) { try {
if (g.GMTSound)
g.GMTSound.play(k);
}
catch (_) { } }
function say(t, k) { try {
if (g.GMTUI && g.GMTUI.toast)
return g.GMTUI.toast(t, k || 'ok');
if (typeof g.showToast === 'function')
g.showToast(t, k === 'warn' ? 'err' : 'ok');
}
catch (_) { } }
function adm() { try {
return !!(g.GMTRole && g.GMTRole.isAdmin());
}
catch (_) {
return false;
} }
function sess() { try {
return JSON.parse(g.localStorage.getItem('gmt_session') || 'null') || {};
}
catch (_) {
return {};
} }
function who() { try {
return (adm() && g.GMTRole.name && g.GMTRole.name()) || sess().display_name || sess().username || g.localStorage.getItem('gmt_operator_name') || '';
}
catch (_) {
return '';
} }
function now() { try {
return (g.GMTClock ? g.GMTClock.now() : new Date()).toISOString();
}
catch (_) {
return new Date().toISOString();
} }
function M_() { var D = g.GMT_DB && g.GMT_DB.MAIN; if (!D || !D.url)
throw new Error('ما في اتصال'); return D; }
function rest(m, path, body, pref) {
return __awaiter(this, void 0, void 0, function () {
var D, ac, t, h, r, x, j, e_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
D = M_(), ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, 15000), h = { apikey: D.key, Authorization: 'Bearer ' + D.key };
if (body !== undefined)
h['Content-Type'] = 'application/json';
if (pref)
h.Prefer = pref;
_a.label = 1;
case 1:
_a.trys.push([1, 4, 5, 6]);
return [4, fetch(D.url + '/rest/v1/' + path, { method: m, headers: h, signal: ac.signal, cache: 'no-store', body: body === undefined ? undefined : JSON.stringify(body) })];
case 2:
r = _a.sent();
return [4, r.text()];
case 3:
x = _a.sent(), j = null;
try {
j = x ? JSON.parse(x) : null;
}
catch (_) { }
if (!r.ok)
throw new Error((j && j.message) || 'HTTP ' + r.status);
return [2, j];
case 4:
e_1 = _a.sent();
throw e_1 && e_1.name === 'AbortError' ? new Error('النت بطيء') : e_1;
case 5:
clearTimeout(t);
return [7];
case 6: return [2];
}
});
});
}
function pages(path) {
return __awaiter(this, void 0, void 0, function () { var out, off, r; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
out = [], off = 0;
_a.label = 1;
case 1: return [4, rest('GET', path + '&limit=1000&offset=' + off)];
case 2:
r = _a.sent();
out = out.concat(r || []);
off += 1000;
_a.label = 3;
case 3:
if (r && r.length === 1000 && off < 20000) return [3, 1];
_a.label = 4;
case 4: return [2, out];
}
}); });
}
var libs = {};
function lib(name, src) {
if (g[name])
return Promise.resolve(g[name]);
if (libs[name])
return libs[name];
var tag = doc.querySelector('script[src^="' + src + '?"]');
return (libs[name] = new Promise(function (ok, no) { var s = doc.createElement('script'); s.src = tag ? tag.getAttribute('src') : src + '?v=20261215b1262'; s.onload = function () { ok(g[name]); }; s.onerror = function () { delete libs[name]; no(new Error('ما انحمّلت الأداة، تأكّد من النت')); }; doc.head.appendChild(s); }));
}
var LP = 'gmt_blind_prods_v1';
function products() {
return __awaiter(this, void 0, void 0, function () {
var L, e_2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (P)
return [2, P];
L = null;
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, pages('products?select=id,name,barcode,maker_barcode,image_url,category,serial_req&order=id')];
case 2:
L = _a.sent();
try {
g.localStorage.setItem(LP, JSON.stringify(L.map(function (p) { return [p.id, p.name, p.barcode, p.maker_barcode, /^https:/.test(p.image_url || '') ? p.image_url : '', p.category, p.serial_req]; })));
}
catch (_) { }
return [3, 4];
case 3:
e_2 = _a.sent();
try {
L = JSON.parse(g.localStorage.getItem(LP) || '[]').map(function (a) { return { id: a[0], name: a[1], barcode: a[2], maker_barcode: a[3], image_url: a[4], category: a[5], serial_req: a[6] }; });
}
catch (_) {
L = [];
}
if (!L.length)
throw e_2;
say('ما في نت: منشتغل بآخر نسخة عالجهاز، وكلّ مسحة محفوظة', 'warn');
return [3, 4];
case 4:
P = { list: L, by: {}, code: {}, tails: [] };
L.forEach(function (p) { P.by[p.id] = p; [p.barcode, p.maker_barcode].forEach(function (c) { c = norm(c); if (!c)
return; if (!P.code[c])
P.code[c] = p.id; P.tails.push([c, p.id]); }); });
return [2, P];
}
});
});
}
function norm(c) { return String(c == null ? '' : c).replace(/[\s\-]+/g, '').toUpperCase(); }
function find(code) {
var L = [code], i, c;
if (g.GMTWedge && g.GMTWedge.alts)
L = g.GMTWedge.alts(code).codes;
if (g.GMTOldCodes)
L = L.concat(String(g.GMTOldCodes.to(code)));
for (i = 0; i < L.length; i++) {
c = P.code[norm(L[i])];
if (c)
return { pid: c };
}
L = g.GMTWedge && g.GMTWedge.tail ? g.GMTWedge.tail(code, P.tails) : '';
if (!L)
return null;
return norm(code).length >= MIN_TAIL ? { pid: L, tail: true } : { guess: L };
}
function isDev(p) { var G = g.GMTSerial; if (!p)
return false; return !!(G && ((G.need && G.need(p)) || (G.isDevice && G.isDevice(p)))); }
function key(b) { return 'gmt_blind_v1_' + (b || S.branch); }
function fresh(b, bn) { return { id: 'bl' + Date.now().toString(36), branch: b, bname: bn, by: who(), at: now(), items: {}, order: [], unk: [], chk: {}, scope: '', sealed: '' }; }
function load(b) { try {
var j = JSON.parse(g.localStorage.getItem(key(b)) || 'null');
return j && j.items && j.branch === b ? j : null;
}
catch (_) {
return null;
} }
function save() { S.up = now(); try {
g.localStorage.setItem(key(), JSON.stringify(S));
}
catch (_) {
say('ذاكرة الجهاز مليانة — ابعت الجرد أو صدّره هلّق', 'warn');
} clearTimeout(wipT); wipT = setTimeout(function () { wip().catch(function () { }); }, 5000); }
function n(o) { return Object.keys(o).length; }
function pieces() { return S.order.reduce(function (t, id) { return t + (S.items[id] ? S.items[id].q : 0); }, 0) + S.unk.reduce(function (t, u) { return t + u.qty; }, 0); }
var wipP = null;
function wip() {
return __awaiter(this, void 0, void 0, function () {
var st;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
clearTimeout(wipT);
if (!S)
return [2, false];
if (!wipP) return [3, 2];
return [4, wipP.catch(function () { })];
case 1:
_a.sent();
_a.label = 2;
case 2:
st = S;
wipP = (function () {
return __awaiter(this, void 0, void 0, function () {
var d, r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
d = { source: 'blind_wip', status: 'wip', state: st, n: st.order.length, by: who(), updated_at: now() };
if (!st.wip) return [3, 2];
return [4, rest('PATCH', 'stock_counts?id=eq.' + st.wip + '&details->>source=eq.blind_wip', { details: d, total_counted: st.order.length }, 'return=representation')];
case 1:
r = _a.sent();
if (r && r.length)
return [2, true];
_a.label = 2;
case 2:
if (!st.order.length && !st.unk.length)
return [2, true];
return [4, rest('POST', 'stock_counts?select=id', [{ branch_key: st.branch, branch_name: st.bname, counted_by: who() || null, total_counted: st.order.length, details: d, created_at: now() }], 'return=representation')];
case 3:
r = _a.sent();
st.wip = r && r[0] && r[0].id;
try {
if (S === st)
g.localStorage.setItem(key(), JSON.stringify(st));
}
catch (_) { }
return [2, true];
}
});
});
})();
_a.label = 3;
case 3:
_a.trys.push([3, , 5, 6]);
return [4, wipP];
case 4: return [2, _a.sent()];
case 5:
wipP = null;
return [7];
case 6: return [2];
}
});
});
}
function restore(b) {
return __awaiter(this, void 0, void 0, function () {
var r, x, st;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, rest('GET', 'stock_counts?select=id,details&branch_key=eq.' + E(b) + '&details->>source=eq.blind_wip&details->>status=eq.wip&order=id.desc&limit=1')];
case 1:
r = _a.sent(), x = r && r[0], st = x && x.details && x.details.state;
if (!st || !st.items || st.branch !== b)
return [2, null];
st.wip = x.id;
return [2, st];
}
});
});
}
function item(pid) { var it = S.items[pid]; if (!it) {
it = S.items[pid] = { q: 0, s: [] };
} S.order = [pid].concat(S.order.filter(function (x) { return x !== pid; })); return it; }
function addPid(pid, k, src) { var it = item(pid); it.q += k; HIST.push({ t: 'p', pid: pid, k: k }); last = { pid: pid, note: src || '' }; pend = isDev(P.by[pid]) && it.s.length < it.q && !it.nosn ? pid : ''; snd('scan'); after(); }
function addUnk(code, guess) {
var u = S.unk.filter(function (x) { return x.code && x.code === code; })[0];
if (!u) {
u = { k: 'u' + Date.now().toString(36) + S.unk.length, code: code, name: '', qty: 0, ph: [] };
if (guess)
u.guess = guess;
S.unk.unshift(u);
}
u.qty++;
HIST.push({ t: 'u', k: u.k });
last = { unk: u.k };
pend = '';
snd('warn');
after();
}
function serialOwner(sn) { for (var id in S.items)
if (S.items[id].s.indexOf(sn) >= 0)
return id; return ''; }
function eatSerial(pid, raw) {
var sn = (g.GMTWedge && g.GMTWedge.serial ? g.GMTWedge.serial(raw) : raw).toUpperCase().replace(/\s+/g, '');
if (!/^[A-Z0-9\-\/.]{4,40}$/.test(sn)) {
say('هاد مو رقم قطعة', 'warn');
snd('warn');
return false;
}
if (serialOwner(sn)) {
say('هالرقم انمسح قبل: ' + sn, 'warn');
snd('warn');
last = { pid: serialOwner(sn), note: 'هالرقم انمسح قبل' };
paint();
return false;
}
var it = S.items[pid];
it.s.push(sn);
if (it.s.length > it.q)
it.q = it.s.length;
HIST.push({ t: 's', pid: pid, sn: sn });
last = { pid: pid, note: 'انحفظ رقمها ' + sn };
pend = it.s.length < it.q && !it.nosn ? pid : '';
snd('scan');
after();
return true;
}
function scan(code) {
code = String(code || '').trim();
if (!code || !S || !P)
return;
if (step !== 'scan') {
say(step === 'check' ? 'ارجع للمسح أوّل، وبعدها امسح القطعة' : 'هالجرد انبعت. ابدأ جرد جديد.', 'warn');
snd('warn');
return;
}
var f = find(code), ks = P && KNOWN[(g.GMTWedge && g.GMTWedge.serial ? g.GMTWedge.serial(code) : code).toUpperCase()];
if (f && f.pid)
return addPid(f.pid, 1, f.tail ? 'الباركود وصل ناقص، وعرفناها من آخره' : '');
if (ks) {
if (serialOwner(ks.code)) {
say('هالقطعة انمسحت قبل', 'warn');
snd('warn');
return;
}
item(ks.pid).q++;
HIST.push({ t: 'p', pid: ks.pid, k: 1 });
eatSerial(ks.pid, ks.code);
return;
}
if (pend && !(/^(\d{13}|\d{8})$/.test(code) && g.GMTWedge && g.GMTWedge.gtin && g.GMTWedge.gtin(code))) {
eatSerial(pend, code);
return;
}
addUnk(code, f && f.guess);
}
function undo() {
var h = HIST.pop(), it;
if (!h) {
say('ما في شي نرجع عنه', 'warn');
return;
}
if (h.t === 'u') {
it = S.unk.filter(function (u) { return u.k === h.k; })[0];
if (it && --it.qty <= 0)
S.unk = S.unk.filter(function (u) { return u !== it; });
last = null;
}
else {
it = S.items[h.pid];
if (it) {
if (h.t === 's')
it.s = it.s.filter(function (x) { return x !== h.sn; });
else
setQ(h.pid, it.q - h.k);
}
last = S.items[h.pid] ? { pid: h.pid, note: 'رجعنا عن آخر مسحة' } : null;
}
pend = '';
after();
}
function setQ(pid, q) { var it = S.items[pid]; if (!it)
return; if (q <= 0) {
delete S.items[pid];
S.order = S.order.filter(function (x) { return x !== pid; });
if (last && last.pid === pid)
last = null;
if (pend === pid)
pend = '';
return;
} it.q = q; if (it.s.length > q)
it.s = it.s.slice(0, q); }
function after() { S.sealed = ''; save(); paint(); }
var CSS = '#gmt-blind .gmt-modal-body{padding:12px}.bl *{box-sizing:border-box}.bl{color:#0f1219;font-size:15px}.bl button,.bl input,.bl textarea{font:inherit}.bl-b{min-height:44px;padding:9px 14px;border-radius:12px;border:1.5px solid #cbd5e1;background:#fff;color:#0f1219;font-weight:800;cursor:pointer}.bl-b.r{background:#D5001C;border-color:#D5001C;color:#fff}.bl-b.k{background:#0f1219;border-color:#0f1219;color:#fff}.bl-b.s{min-height:40px;min-width:40px;padding:6px 11px}' +
".bl-f{display:flex;flex-wrap:wrap;margin:-4px}.bl-f>*{margin:4px}.bl-c{border:1px solid #e2e8f0;border-radius:14px;padding:12px;margin-top:10px;background:#fff}.bl-c.w{border-color:#f59e0b;background:#fffbeb}.bl-c.g{border-color:#86efac;background:#f0fdf4}.bl-h{display:flex;align-items:center}.bl-h>*{-webkit-margin-end:12px;margin-inline-end:12px}.bl-h>:last-child{-webkit-margin-end:0;margin-inline-end:0;flex:1;min-width:0}" +
".bl-i{width:112px;height:112px;object-fit:contain;border-radius:12px;background:#f8fafc;flex:none}.bl-i.t{width:48px;height:48px;border-radius:9px}.bl-nm{font-weight:900;font-size:18px;overflow-wrap:anywhere}.bl-in{width:100%;min-height:44px;border:1.5px solid #cbd5e1;border-radius:12px;padding:8px 12px;background:#fff;color:#0f1219}.bl-q{width:84px;text-align:center;font-weight:900;font-size:18px}.bl-r{display:flex;align-items:center;padding:9px 0;border-top:1px solid #eef2f7}.bl-r>*{-webkit-margin-end:10px;margin-inline-end:10px}.bl-r>:last-child{-webkit-margin-end:0;margin-inline-end:0}.bl-r .m{flex:1;min-width:0;overflow-wrap:anywhere}.bl-m{color:#5b6472;font-size:13px;font-weight:700}.bl h3{margin:16px 0 4px;font-size:16px}.bl-ok{color:#166534;font-weight:900}.bl-no{color:#991b1b;font-weight:900}";
function css() { if (doc.getElementById('bl-css'))
return; var s = doc.createElement('style'); s.id = 'bl-css'; s.textContent = CSS; doc.head.appendChild(s); }
function img(p, t) { return p && p.image_url ? '<img class="bl-i' + (t ? ' t' : '') + '" src="' + esc(p.image_url) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">' : '<span class="bl-i' + (t ? ' t' : '') + '"></span>'; }
function btn(a, t, c, x) { return '<button type="button" class="bl-b ' + (c || '') + '" data-bl="' + a + '"' + (x != null ? ' data-x="' + esc(x) + '"' : '') + '>' + esc(t) + '</button>'; }
function unkBody(u) {
return '<div class="bl-m">' + (u.code ? 'الباركود <b dir="ltr">' + esc(u.code) + '</b>' : 'قطعة بلا باركود') + ' · العدد ' + u.qty + '</div>' + (u.guess && P.by[u.guess] ? '<div class="bl-f" style="margin-top:2px">' + btn('same', 'هي ' + P.by[u.guess].name, '', u.k) + '</div>' : '') +
'<div style="display:flex;margin-top:8px"><input class="bl-in" data-bl-un="' + esc(u.k) + '" data-wedge-off value="' + esc(u.name) + "\" maxlength=\"120\" placeholder=\"شو اسم القطعة؟\" aria-label=\"اسم القطعة\"><label class=\"bl-b\" style=\"-webkit-margin-start:8px;margin-inline-start:8px;white-space:nowrap;display:inline-flex;align-items:center\">" + (u.ph.length ? 'صورة تانية' : 'صوّرها') + '<input type="file" accept="image/*" capture="environment" data-bl-uf="' + esc(u.k) + '" style="position:absolute;width:1px;height:1px;opacity:0"></label></div>' +
(u.ph.length ? '<div class="bl-f" style="margin-top:6px">' + u.ph.map(function (x) { return '<img class="bl-i t" src="' + esc(x) + '" alt="صورة القطعة">'; }).join('') + '</div>' : '');
}
function cond(p) { if (!isDev(p))
return ''; var t = String(p.name || '') + ' ' + String(p.category || ''), c = /مستعمل|أوبن|اوبن|open\s*box|used/i.test(t) ? 'مستعمل أو أوبن بوكس' : /جديد/.test(t) ? 'جديد' : ''; return c ? '<div class="bl-m" data-bl-cond>' + c + '</div>' : ''; }
function lastCard() {
if (!last)
return '<div class="bl-c" data-bl-last style="text-align:center;padding:26px 12px"><div class="bl-nm">' + (S.order.length ? 'كمّل المسح' : 'امسح أوّل قطعة') + '</div><div class="bl-m">كلّ مسحة بتنحفظ لحالها. ما في داعي تكبس شي.</div></div>';
if (last.unk) {
var u = S.unk.filter(function (x) { return x.k === last.unk; })[0];
if (!u) {
last = null;
return lastCard();
}
return '<div class="bl-c w" data-bl-last><div class="bl-nm">' + (u.code ? 'هالباركود مو معروف عنّا' : 'قطعة بلا باركود') + '</div>' + unkBody(u) + '<div class="bl-m" style="margin-top:6px">بتروح للإدارة مع الجرد. فيك تكمّل مسح وترجعلها بعدين.</div></div>';
}
var p = P.by[last.pid] || {}, it = S.items[last.pid];
if (!it) {
last = null;
return lastCard();
}
var h = '<div class="bl-c g" data-bl-last><div class="bl-h">' + img(p) + '<div><div class="bl-nm">' + esc(p.name) + '</div>' + cond(p) + '<div class="bl-ok" style="font-size:20px">✓ العدد ' + it.q + '</div>' + (last.note ? '<div class="bl-m">' + esc(last.note) + '</div>' : '') + (it.s.length ? '<div class="bl-m">أرقامها: <span dir="ltr">' + it.s.map(esc).join(' · ') + '</span></div>' : '') + (it.n ? '<div class="bl-m">ملاحظة: ' + esc(it.n) + '</div>' : '') + '</div></div>' +
'<div class="bl-f" style="margin-top:6px">' + btn('dec', 'نقّص', 's', last.pid) + btn('inc', 'زيد', 's', last.pid) + btn('qty', 'اكتب العدد', 's', last.pid) + btn('note', it.n ? 'عدّل الملاحظة' : 'ملاحظة', 's', last.pid) + '</div></div>';
if (pend === last.pid)
h += '<div class="bl-c w" data-bl-sn><div class="bl-nm" style="font-size:17px">امسح رقم القطعة (IMEI أو السيريال)</div><div class="bl-m">' + (it.q - it.s.length) + ' بلا رقم. الرقم مكتوب عالعلبة أو تحت الجهاز.</div><div class="bl-f" style="margin-top:6px">' + btn('snw', 'اكتبه بإيدك', '', last.pid) + btn('snl', 'بعدين', '', last.pid) + btn('sn0', 'ما إلها رقم', '', last.pid) + '</div></div>';
return h;
}
function row(id) { var p = P.by[id] || { name: 'منتج انحذف' }, it = S.items[id]; return '<div class="bl-r" data-bl-row="' + esc(id) + '">' + img(p, 1) + '<div class="m"><b>' + esc(p.name) + '</b>' + (it.s.length ? '<div class="bl-m">' + it.s.length + ' رقم</div>' : '') + (it.n ? '<div class="bl-m">' + esc(it.n) + '</div>' : '') + '</div>' + btn('qty', '× ' + it.q, 's', id) + '</div>'; }
function vScan() {
return lastCard() + '<div class="bl-f" style="margin-top:8px">' + btn('cam', 'امسح بالكاميرا', 'k') + btn('type', 'ابحث أو اكتب الباركود') + btn('nobc', 'قطعة بلا باركود') + btn('undo', 'تراجع') + btn('more', 'المزيد') + '</div>' +
(S.unk.length ? '<h3>مو معروفة: ' + S.unk.length + '</h3>' + S.unk.map(function (u) { return '<div class="bl-r"><div class="m"><b>' + esc(u.name || 'بدها اسم') + '</b><div class="bl-m" dir="ltr" style="text-align:start">' + esc(u.code || '—') + ' × ' + u.qty + '</div></div>' + btn('uopen', u.name ? 'عدّل' : 'اكتب اسمها', 's', u.k) + btn('udel', 'شيلها', 's', u.k) + '</div>'; }).join('') : '') +
(S.order.length ? '<h3>انمسح لهلّق</h3>' + S.order.slice(0, 80).map(row).join('') + (S.order.length > 80 ? '<div class="bl-m" style="padding:8px 0">و' + (S.order.length - 80) + ' صنف غيرهم محفوظين</div>' : '') : '');
}
function wipErr(e) { try {
console.warn('[جرد أعمى] المسودّة ما تسكّرت:', e && e.message);
g.GMTUI.toast('الجرد تمام، بس مسودّته ممكن تضلّ تبيّن عند الإدارة لحتى يرجع النت', 'warn');
}
catch (_) { } }
function sum() { return S.order.length + ' صنف · ' + pieces() + ' قطعة'; }
function seal(scope) {
return __awaiter(this, void 0, void 0, function () {
var live, L;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
live = {};
return [4, pages('products?select=id,' + E(S.branch) + '&order=id')];
case 1:
L = _a.sent();
L.forEach(function (x) { live[x.id] = Number(x[S.branch]) || 0; });
S.scope = scope;
S.sealed = now();
R = { live: live, miss: [], over: [], ok: 0, dev: [] };
P.list.forEach(function (p) {
var it = S.items[p.id], sys = live[p.id] || 0, q = it ? it.q : 0;
if (!it && (scope !== 'full' || sys <= 0))
return;
if (q < sys)
R.miss.push(p.id);
else if (q > sys)
R.over.push(p.id);
else
R.ok++;
if (it && isDev(p) && !it.nosn && it.s.length < it.q)
R.dev.push(p.id);
});
step = 'check';
save();
snd(R.miss.length || R.over.length ? 'warn' : 'scan');
paint();
return [2];
}
});
});
}
function cnt(id) { return S.items[id] ? S.items[id].q : 0; }
function vCheck() {
var left = R.miss.filter(function (id) { return cnt(id) < R.live[id] && !S.chk[id]; }).length, need = S.unk.filter(function (u) { return !u.name && !u.ph.length; }).length;
var line = function (id, miss) { var p = P.by[id] || {}, d = cnt(id) - R.live[id], done = d === 0; return '<div class="bl-r" data-bl-chk="' + esc(id) + '">' + img(p, 1) + '<div class="m"><b>' + esc(p.name) + '</b><div class="' + (done ? 'bl-ok' : miss ? 'bl-no' : 'bl-m') + '">' + (done ? 'صار مطابق' : (miss ? 'ناقص ' + -d : 'زيادة ' + d) + ' · عدّيت ' + cnt(id) + ' والمسجّل ' + R.live[id]) + (S.chk[id] && !done ? ' · أكّدت' : '') + '</div></div>' + btn('recount', 'لقيتها', 's', id) + (miss && !done && !S.chk[id] ? btn('gone', 'مو موجودة', 's', id) : '') + '</div>'; };
return '<div class="bl-c ' + (R.miss.length ? 'w' : 'g') + '" data-bl-sum><div class="bl-nm">' + (R.miss.length ? 'عندك نقص بـ' + R.miss.length + ' صنف' : 'ما في ولا نقص') + '</div><div class="bl-m">مطابق ' + R.ok + ' · ناقص ' + R.miss.length + ' · زيادة ' + R.over.length + ' · مو معروف ' + S.unk.length + (S.scope === 'full' ? '' : ' · جرد جزء من المحل') + '</div></div>' +
(R.miss.length ? '<h3>دوّر عليهم مرّة تانية</h3><div class="bl-m">إذا لقيت القطعة اكبس «لقيتها» واكتب العدد. اللي ما بتأكّده بيوصل للإدارة «ما تأكّد».</div>' + R.miss.map(function (id) { return line(id, 1); }).join('') + (left > 1 ? '<div class="bl-f" style="margin-top:6px">' + btn('goneall', 'الباقي كلّه مو موجود (' + left + ')') + '</div>' : '') : '') +
(R.over.length ? '<h3>موجودة عندك ومو مسجّلة هيك</h3><div class="bl-m">الإدارة بتضيفها لنقطتك بعد المراجعة.</div>' + R.over.map(function (id) { return line(id, 0); }).join('') : '') +
(S.unk.length ? '<h3>قطع مو معروفة' + (need ? ' (' + need + ' بدها اسم أو صورة)' : '') + '</h3>' + S.unk.map(function (u) { return '<div class="bl-c">' + unkBody(u) + '</div>'; }).join('') : '') +
(R.dev.length ? '<h3>أجهزة بلا رقم</h3>' + R.dev.map(function (id) { var p = P.by[id] || {}, it = S.items[id] || { q: 0, s: [] }; return '<div class="bl-r">' + img(p, 1) + '<div class="m"><b>' + esc(p.name) + '</b><div class="bl-m">' + it.s.length + ' من ' + it.q + ' إلها رقم</div></div>' + btn('snback', 'امسح رقمها', 's', id) + '</div>'; }).join('') : '');
}
function vDone() { return '<div class="bl-c g" style="text-align:center;padding:26px 12px"><div class="bl-nm">انبعت الجرد للإدارة' + (R && R.id ? ' (رقم ' + R.id + ')' : '') + '</div><div class="bl-m" style="margin-top:6px">' + esc(R.msg) + '</div><div class="bl-m">المخزون ما تغيّر. الإدارة بتراجع وبتعمل التسوية، وإذا بدها شي بيطلعلك بنقطة البيع.</div></div>' + (R.bad && R.bad.length ? '<div class="bl-c w"><b>أرقام قطع ما تسجّلت:</b>' + R.bad.map(function (x) { return '<div class="bl-m">' + esc(x) + '</div>'; }).join('') + '</div>' : '') + '<div class="bl-f" style="margin-top:8px">' + btn('xls', 'نزّله إكسل') + '</div>'; }
function paint() {
if (!M || !M.el || !M.el.isConnected)
return;
var sc = M.body.scrollTop, keep = step === 'check';
M.setTitle('الجرد الأعمى · ' + S.bname + (step === 'done' ? '' : ' · ' + sum()));
M.setBody('<div class="bl" data-bl-step="' + step + '">' + (step === 'scan' ? vScan() : step === 'check' ? vCheck() : vDone()) + '</div>');
M.setFooter(step === 'scan' ? [{ text: 'خلصت', kind: 'primary', keepOpen: true, onClick: finish }, { text: 'كمّل بعدين' }] : step === 'check' ? [{ text: 'ابعت للإدارة', kind: 'primary', keepOpen: true, onClick: send }, { text: 'ارجع للمسح', keepOpen: true, onClick: function () { step = 'scan'; last = null; pend = ''; paint(); } }] : [{ text: 'تمام', kind: 'primary' }]);
if (keep)
M.body.scrollTop = sc;
}
function finish() {
return __awaiter(this, void 0, void 0, function () {
var k, e_3;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (busy)
return [2];
if (!S.order.length && !S.unk.length) {
say('امسح قطعة أوّل', 'warn');
return [2];
}
return [4, g.GMTAsk.choose('انمسح ' + sum() + '. شو جردت؟', { title: 'ختم الجرد', choices: [{ k: 'full', t: 'كلّ المحل', pri: 1 }, { k: 'part', t: 'جزء منه بس' }], cancelText: 'لسّا ما خلصت' })];
case 1:
k = _a.sent();
if (!k)
return [2];
busy = true;
_a.label = 2;
case 2:
_a.trys.push([2, 4, 5, 6]);
return [4, seal(k)];
case 3:
_a.sent();
return [3, 6];
case 4:
e_3 = _a.sent();
say('ما قدرت قارن: ' + e_3.message + '. جردك محفوظ.', 'warn');
return [3, 6];
case 5:
busy = false;
return [7];
case 6: return [2];
}
});
});
}
function rows() {
var ids = S.order.slice();
if (S.scope === 'full')
R.miss.forEach(function (id) { if (ids.indexOf(id) < 0)
ids.push(id); });
return ids.filter(function (id) { return P.by[id]; }).map(function (id) {
var p = P.by[id], it = S.items[id] || { q: 0, s: [] }, sys = R.live[id] || 0, d = it.q - sys, conf = d >= 0 || !!S.chk[id];
return { id: id, name: p.name || '', barcode: p.barcode || '', counted_as: p.name || '', actual: it.q, sys_at: sys, system: sys, diff: d, include: S.items[id] ? true : conf, confirmed: conf, serials: it.s.length ? it.s : undefined, staff_note: it.n || undefined,
note: [d < 0 ? 'نقص ' + -d + (conf ? ' (أكّده الفرع)' : ' (ما تأكّد)') : d > 0 ? 'زيادة ' + d : '', it.n].filter(Boolean).join(' · ') };
});
}
function regSerials() {
return __awaiter(this, void 0, void 0, function () {
var all, bad, kept, by, i, neu, at, w;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
all = [], bad = [], kept = 0, by = {};
S.order.forEach(function (id) { (S.items[id].s || []).forEach(function (c) { all.push({ c: c, id: id }); }); });
if (!all.length)
return [2, { n: 0, bad: bad }];
i = 0;
_a.label = 1;
case 1:
if (!(i < all.length)) return [3, 4];
return [4, rest('GET', 'gmt_serials?select=code,product_id,branch_key,status,sale_inv_number&status=neq.void&code=in.(' + all.slice(i, i + 60).map(function (x) { return E('"' + x.c + '"'); }).join(',') + ')')];
case 2:
((_a.sent()) || []).forEach(function (r) { by[r.code] = r; });
_a.label = 3;
case 3:
i += 60;
return [3, 1];
case 4:
neu = all.filter(function (x) { var r = by[x.c], p = P.by[x.id] || {}; if (!r)
return true; if (r.status === 'sold')
bad.push(x.c + ' (' + p.name + '): مسجّل مباع' + (r.sale_inv_number ? ' بالفاتورة ' + r.sale_inv_number : ''));
else if (String(r.product_id) !== String(x.id))
bad.push(x.c + ' (' + p.name + '): مسجّل لمنتج تاني');
else if (r.branch_key !== S.branch)
bad.push(x.c + ' (' + p.name + '): مسجّل بفرع تاني');
else
kept++; return false; });
if (!neu.length) return [3, 6];
at = now(), w = who();
return [4, rest('POST', 'gmt_serials', neu.map(function (x) { return { code: x.c, kind: /^\d{15}$/.test(x.c) ? 'imei' : 'serial', product_id: x.id, product_name: (P.by[x.id] || {}).name || '', status: 'in_stock', branch_key: S.branch, created_by: w, history: [{ at: at, ev: 'registered', by: w, ref: 'جرد ' + S.bname }] }; }), 'return=minimal')];
case 5:
_a.sent();
_a.label = 6;
case 6: return [2, { n: neu.length, kept: kept, bad: bad }];
}
});
});
}
function send() {
return __awaiter(this, void 0, void 0, function () {
var need, left, _a, ok, a, sh, sp, sn, by, at, e_4, det, ins, e_5;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (busy)
return [2];
need = S.unk.filter(function (u) { return !u.name && !u.ph.length; }), left = R.miss.filter(function (id) { return cnt(id) < R.live[id] && !S.chk[id]; }).length;
_a = need.length;
if (!_a) return [3, 2];
return [4, g.GMTAsk.confirm('في ' + need.length + ' قطعة مو معروفة بلا اسم ولا صورة. الإدارة ما رح تعرف شو هي.', { title: 'قطع بلا اسم', okText: 'ابعت هيك', cancelText: 'برجع بكتبها' })];
case 1:
_a = !(_b.sent());
_b.label = 2;
case 2:
if (_a)
return [2];
return [4, g.GMTAsk.confirm('ينبعت جرد ' + S.bname + ' للإدارة؟\n' + sum() + '\nنقص ' + R.miss.length + ' · زيادة ' + R.over.length + (left ? '\n' + left + ' صنف ناقص ما أكّدته لسّا.' : ''), { title: 'إرسال الجرد', okText: 'ابعته' })];
case 3:
if (!(_b.sent()))
return [2];
if (busy)
return [2];
busy = true;
ok = M.footer.querySelector('button');
if (ok) {
ok.disabled = true;
ok.textContent = 'عم ينبعت…';
}
_b.label = 4;
case 4:
_b.trys.push([4, 11, 12, 13]);
a = rows(), sh = a.filter(function (x) { return x.diff < 0; }).length, sp = a.filter(function (x) { return x.diff > 0; }).length, sn = { n: 0, bad: [] }, by = who(), at = now();
if (!!S.sentId) return [3, 10];
_b.label = 5;
case 5:
_b.trys.push([5, 7, , 8]);
return [4, regSerials()];
case 6:
sn = _b.sent();
return [3, 8];
case 7:
e_4 = _b.sent();
sn = { n: 0, bad: ['ما وصلت لسجلّ الأجهزة: ' + e_4.message + '. الأرقام محفوظة جوّا الجرد.'] };
return [3, 8];
case 8:
det = { status: 'submitted', source: 'blind', mode: 'count', scope: S.scope, partial: S.scope !== 'full', items: a, live_at: S.sealed, uncounted: a.filter(function (x) { return !x.confirmed; }).length, basket_id: S.id,
unknown: S.unk.map(function (u) { return { barcode: u.code || '', qty: u.qty, name: u.name || '', photos: u.ph }; }), no_serial: R.dev.map(function (id) { var it = S.items[id]; return it ? { id: id, name: (P.by[id] || {}).name, n: it.q - it.s.length } : null; }).filter(function (x) { return x && x.n > 0; }), serials_bad: sn.bad,
sources: [{ label: 'جرد أعمى ' + (S.scope === 'full' ? 'كامل' : 'لجزء') + ' «' + S.bname + '» — ' + (by || '—') }] };
return [4, rest('POST', 'stock_counts?select=id', [{ branch_key: S.branch, branch_name: S.bname, counted_by: by || null, total_counted: S.order.length, total_uncounted: det.uncounted, shortages_count: sh, surplus_count: sp, details: det, created_at: at }], 'return=representation')];
case 9:
ins = _b.sent();
S.sentId = ins && ins[0] && ins[0].id;
if (!S.sentId)
throw new Error('ما رجع رقم الجرد');
try {
g.localStorage.setItem(key(), JSON.stringify(S));
}
catch (_) { }
try {
if (g.GMTAudit && g.GMTAudit.log)
g.GMTAudit.log({ action: 'blind_count_submit', entity: 'stock_counts', entityId: S.sentId, entityName: 'جرد أعمى ' + S.bname, sovereign: false, reason: S.order.length + ' صنف · نقص ' + sh + ' · زيادة ' + sp + ' · مو معروف ' + S.unk.length, meta: { branch: S.branch } });
}
catch (_) { }
tell(a, S.sentId);
_b.label = 10;
case 10:
clearTimeout(wipT);
if (S.wip)
rest('PATCH', 'stock_counts?id=eq.' + S.wip + '&details->>source=eq.blind_wip', { details: { source: 'blind_wip', status: 'done', sent_as: S.sentId, by: by, updated_at: at } }, 'return=minimal').catch(wipErr);
R.id = S.sentId;
R.bad = sn.bad;
R.snap = { items: a, unk: S.unk };
R.msg = 'مطابق ' + (a.length - sh - sp) + ' · ناقص ' + sh + ' · زيادة ' + sp + ' · مو معروف ' + S.unk.length + (sn.n ? ' · تسجّل ' + sn.n + ' رقم قطعة' : '');
try {
g.localStorage.removeItem(key());
}
catch (_) { }
step = 'done';
snd('success');
paint();
return [3, 13];
case 11:
e_5 = _b.sent();
say('ما انبعت: ' + e_5.message + '. جردك محفوظ، جرّب من جديد.', 'warn');
if (ok) {
ok.disabled = false;
ok.textContent = 'ابعت للإدارة';
}
return [3, 13];
case 12:
busy = false;
return [7];
case 13: return [2];
}
});
});
}
function tell(a, id) {
if (typeof g.sendTelegram !== 'function')
return;
var h = function (s) { return String(s).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }, sec = function (t, L) { return L.length ? '\n<b>' + t + ' (' + L.length + ')</b>\n' + L.slice(0, 25).map(function (x) { return '• ' + h(x); }).join('\n') + (L.length > 25 ? '\nو' + (L.length - 25) + ' غيرهم' : '') : ''; };
try {
Promise.resolve(g.sendTelegram('<b>📋 جرد أعمى ' + (S.scope === 'full' ? 'كامل' : 'جزئي') + ' — ' + h(S.bname) + '</b>\nعمله: ' + h(who() || '—') + (id ? '\nرقمه #' + id + ' بانتظار المراجعة' : '') + sec('ناقص', a.filter(function (x) { return x.diff < 0; }).map(function (x) { return x.name + ' ' + x.diff + (x.confirmed ? '' : ' (ما تأكّد)'); })) + sec('زيادة', a.filter(function (x) { return x.diff > 0; }).map(function (x) { return x.name + ' +' + x.diff; })) + sec('مو معروف', S.unk.map(function (u) { return (u.name || u.code) + ' × ' + u.qty; })) + sec('ملاحظات', a.filter(function (x) { return x.staff_note; }).map(function (x) { return x.name + ': ' + x.staff_note; })))).catch(function () { });
}
catch (_) { }
}
function noteNow(id) { var it = S.items[id]; wip().catch(function () { }); if (typeof g.sendTelegram !== 'function' || !it.n)
return; try {
Promise.resolve(g.sendTelegram('📝 ملاحظة من ' + S.bname + ' (' + (who() || '—') + ')\n' + String((P.by[id] || {}).name).replace(/[&<>]/g, ' ') + '\n' + it.n.replace(/[&<>]/g, ' '))).catch(function () { });
}
catch (_) { } }
function photo(k, f) {
return __awaiter(this, void 0, void 0, function () {
var u, _1, D, tail, r, e_6;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
u = S.unk.filter(function (x) { return x.k === k; })[0];
if (!u || !f)
return [2];
if (!/^image\//.test(f.type || 'image/')) {
say('اختار صورة', 'warn');
return [2];
}
if (u.ph.length >= 3) {
say('٣ صور للقطعة بتكفّي', 'warn');
return [2];
}
say('عم ترتفع الصورة…');
_a.label = 1;
case 1:
_a.trys.push([1, 7, , 8]);
if (!g.GMTImgShrink) return [3, 5];
_a.label = 2;
case 2:
_a.trys.push([2, 4, , 5]);
return [4, g.GMTImgShrink(f, { max: 1000 })];
case 3:
f = _a.sent();
return [3, 5];
case 4:
_1 = _a.sent();
return [3, 5];
case 5:
D = M_(), tail = 'stocktake/' + S.branch.replace(/[^a-z0-9_-]/gi, '') + '-' + S.id + '/' + Date.now() + '.jpg';
return [4, fetch(D.url + '/storage/v1/object/products-images/' + tail, { method: 'POST', headers: { apikey: D.key, Authorization: 'Bearer ' + D.key, 'Content-Type': f.type || 'image/jpeg' }, body: f })];
case 6:
r = _a.sent();
if (!r.ok)
throw new Error('HTTP ' + r.status);
u.ph.push(D.url + '/storage/v1/object/public/products-images/' + tail);
save();
say('انحفظت الصورة');
paint();
return [3, 8];
case 7:
e_6 = _a.sent();
say('ما ارتفعت الصورة: ' + e_6.message, 'warn');
return [3, 8];
case 8: return [2];
}
});
});
}
function basketItems() { return S.order.map(function (id) { var it = S.items[id], p = P.by[id] || {}; return { pid: id, barcode: p.barcode || '', name: p.name || '', qty: it.q, note: it.n || '', serial: it.s.join(' · ') }; }).concat(S.unk.map(function (u) { return { pid: 'u:' + (u.code || u.k), barcode: u.code || '', name: u.name || '', qty: u.qty, note: 'مو معروف', unknown: true }; })); }
function xls() {
return __awaiter(this, void 0, void 0, function () { var its, e_7; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 4, , 5]);
return [4, lib('GMTLazyLib', "old/gmt-lazylib.js")];
case 1:
_a.sent();
return [4, lib('GMTBasketFile', "old/gmt-basketfile.js")];
case 2:
_a.sent();
its = R && R.snap && step === 'done' ? R.snap.items.map(function (x) { return { barcode: x.barcode, name: x.name, qty: x.actual, note: x.staff_note || '', serial: (x.serials || []).join(' · ') }; }).filter(function (x) { return x.qty > 0; }).concat(R.snap.unk.map(function (u) { return { barcode: u.code, name: u.name, qty: u.qty, note: 'مو معروف' }; })) : basketItems();
return [4, g.GMTBasketFile.download({ id: S.id, items: its }, { purpose: 'count', branch: S.branch, by: who(), name: 'جرد أعمى ' + S.bname, created_at: Date.now() })];
case 3:
_a.sent();
say('نزل الملف');
return [3, 5];
case 4:
e_7 = _a.sent();
say('ما نزل الملف: ' + e_7.message, 'warn');
return [3, 5];
case 5: return [2];
}
}); });
}
function putMany(L) {
var k = 0, un = 0;
L.forEach(function (x) {
var c = String(x.barcode || '').trim(), q = Math.max(1, Math.floor(Number(x.qty) || 1)), f = x.pid && P.by[x.pid] ? { pid: x.pid } : c ? find(c) : null;
if (f && f.pid) {
var it = item(f.pid);
it.q += q;
if (x.note && (it.n || '').indexOf(x.note) < 0)
it.n = it.n ? it.n + ' · ' + x.note : x.note;
String(x.serial || '').split(/\s*·\s*/).forEach(function (s) { s = s.trim().toUpperCase(); if (s && !serialOwner(s) && it.s.length < it.q)
it.s.push(s); });
k += q;
}
else if (c || x.name) {
var u = c && S.unk.filter(function (y) { return y.code === c; })[0];
if (u)
u.qty += q;
else
S.unk.push({ k: 'u' + Date.now().toString(36) + S.unk.length, code: c, name: x.name || '', qty: q, ph: [] });
un += q;
}
});
HIST = [];
last = null;
pend = '';
after();
return { n: k, un: un };
}
function imp(f) {
return __awaiter(this, void 0, void 0, function () { var r, _a, _b, t, e_8; return __generator(this, function (_c) {
switch (_c.label) {
case 0:
_c.trys.push([0, 5, , 6]);
return [4, lib('GMTLazyLib', "old/gmt-lazylib.js")];
case 1:
_c.sent();
return [4, lib('GMTBasketFile', "old/gmt-basketfile.js")];
case 2:
_c.sent();
return [4, g.GMTLazyLib.need('xlsx')];
case 3:
_c.sent();
_b = (_a = g.GMTBasketFile).parse;
return [4, f.arrayBuffer()];
case 4:
r = _b.apply(_a, [_c.sent()]);
if (!r.ok)
throw new Error((r.errors[0] || {}).why || 'ملف غلط');
t = putMany(r.items);
say('دخل ' + t.n + ' قطعة' + (t.un ? ' و' + t.un + ' مو معروفة' : '') + (r.errors.length ? ' · ' + r.errors.length + ' سطر ما انقرا' : ''), t.un || r.errors.length ? 'warn' : 'ok');
return [3, 6];
case 5:
e_8 = _c.sent();
say('ما دخل الملف: ' + e_8.message, 'warn');
return [3, 6];
case 6: return [2];
}
}); });
}
function toBasket() {
return __awaiter(this, void 0, void 0, function () {
var B, _a;
return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, lib('GMTBasket', "old/gmt-scanbasket.js")];
case 1:
B = _b.sent();
_a = B.count();
if (!_a) return [3, 3];
return [4, g.GMTAsk.confirm('سلّة المسح فيها ' + B.count() + ' قطعة. الجرد بينضاف فوقهم.', { title: 'سلّة المسح', okText: 'ضيف' })];
case 2:
_a = !(_b.sent());
_b.label = 3;
case 3:
if (_a)
return [2, false];
basketItems().forEach(function (i) { if (i.unknown) {
if (i.barcode)
B.addUnknown(i.barcode, i.qty);
}
else {
B.addItem(i, i.qty, 'blind');
if (i.note)
B.setNote(i.pid, i.note);
} });
return [2, true];
}
});
});
}
function more() {
return __awaiter(this, void 0, void 0, function () {
var A, ch, k, i, tx, _2, _3, U, was, wasSum, _a, w, b, bn;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
A = adm(), ch = [{ k: 'xls', t: 'نزّله إكسل' }, { k: 'imp', t: 'دخّل ملف إكسل' }, { k: 'copy', t: 'انسخ الباركودات بس' }];
if (A)
ch.push({ k: 'trf', t: 'اعمله فاتورة نقل' }, { k: 'sale', t: 'حطّه بسلّة البيع' }, { k: 'lab', t: 'اطبع باركوداتهم' }, { k: 'mode', t: 'إعداد: العدّ الأعمى الافتراضي' });
ch.push({ k: 'clear', t: 'ابدأ من الصفر' });
return [4, g.GMTAsk.choose('شو بدّك تعمل باللي انمسح؟', { title: 'المزيد', choices: ch, cancelText: 'رجوع' })];
case 1:
k = _b.sent();
if (!k)
return [2];
if (k === 'xls')
return [2, xls()];
if (k === 'mode')
return [2, askMode()];
if (k === 'imp') {
i = doc.createElement('input');
i.type = 'file';
i.accept = '.xlsx,.xls,.csv';
i.style.cssText = 'position:fixed;left:-99px;opacity:0';
i.setAttribute('data-bl-imp', '');
i.onchange = function () { if (i.files[0])
imp(i.files[0]); i.remove(); };
doc.body.appendChild(i);
i.click();
return [2];
}
if (!(k === 'copy')) return [3, 6];
tx = basketItems().map(function (x) { return (x.barcode || x.name) + '\t' + x.qty; }).join('\n');
_b.label = 2;
case 2:
_b.trys.push([2, 4, , 5]);
return [4, navigator.clipboard.writeText(tx)];
case 3:
_b.sent();
say('انتسخت الباركودات');
return [3, 5];
case 4:
_2 = _b.sent();
say('الجهاز ما سمح بالنسخ. نزّله إكسل.', 'warn');
return [3, 5];
case 5: return [2];
case 6:
if (!(k === 'clear')) return [3, 13];
_b.label = 7;
case 7:
_b.trys.push([7, 9, , 10]);
return [4, lib('GMTUndoCore', "old/gmt-undo.js")];
case 8:
_b.sent();
return [3, 10];
case 9:
_3 = _b.sent();
return [3, 10];
case 10:
U = g.GMTUndoCore && g.GMTUndoCore.offer ? g.GMTUndoCore : null, was = S, wasSum = sum();
_a = !U;
if (!_a) return [3, 12];
return [4, g.GMTAsk.confirm('بينمسح كلّ اللي عدّيته (' + sum() + ').', { title: 'ابدأ من الصفر', okText: 'امسحه', danger: true })];
case 11:
_a = !(_b.sent());
_b.label = 12;
case 12:
if (_a)
return [2];
w = S.wip, b = S.branch, bn = S.bname;
if (w)
rest('PATCH', 'stock_counts?id=eq.' + w + '&details->>source=eq.blind_wip', { details: { source: 'blind_wip', status: 'dropped', state: S, by: who(), updated_at: now() } }, 'return=minimal').catch(wipErr);
S = fresh(b, bn);
last = null;
pend = '';
HIST = [];
clearTimeout(wipT);
try {
g.localStorage.removeItem(key());
}
catch (_) { }
paint();
if (U)
U.offer('blind', { label: 'انمسح العدّ (' + wasSum + ')', undo: function () {
var here = S && S.branch === b, cur = here ? S : load(b);
if (cur && cur !== was && (n(cur.items) || cur.unk.length))
throw new Error('بلّشت عدّ جديد، فما لمسته');
if (here) {
S = was;
save();
paint();
}
else
g.localStorage.setItem(key(b), JSON.stringify(was));
} });
return [2];
case 13:
if (!basketItems().length) {
say('امسح قطعة أوّل', 'warn');
return [2];
}
if (!(k === 'lab')) return [3, 15];
return [4, lib('GMTLabels', "old/gmt-labels.js")];
case 14:
_b.sent();
g.GMTLabels.print(basketItems().filter(function (x) { return x.barcode && !x.unknown; }), { title: 'باركودات الجرد' });
return [2];
case 15: return [4, toBasket()];
case 16:
if (_b.sent())
g.location.href = k === 'trf' ? 'inventory.html?transfer=1&basket=1' : 'pos.html?go=basket';
return [2];
}
});
});
}
var FROM = new Date(2027, 0, 1), MK = 'gmt_blind_default', MODES = { auto: 'تلقائي (من ١/١/٢٠٢٧)', on: 'دايماً', off: 'مطفي' };
function mode() {
return __awaiter(this, void 0, void 0, function () {
var v, r, _4;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
v = '';
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, rest('GET', 'gmt_settings?key=eq.stocktake_blind&select=value')];
case 2:
r = _a.sent();
v = (r && r[0] && r[0].value) || 'auto';
try {
g.localStorage.setItem(MK, v);
}
catch (_) { }
return [3, 4];
case 3:
_4 = _a.sent();
try {
v = g.localStorage.getItem(MK) || '';
}
catch (e) { }
return [3, 4];
case 4: return [2, MODES[v] ? v : 'auto'];
}
});
});
}
function isDefault() {
return __awaiter(this, void 0, void 0, function () { var m; return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, mode()];
case 1:
m = _a.sent();
return [2, m === 'auto' ? new Date(now()) >= FROM : m === 'on'];
}
}); });
}
function setMode(v) {
return __awaiter(this, void 0, void 0, function () {
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!adm() || !MODES[v])
return [2, false];
return [4, rest('POST', 'gmt_settings?on_conflict=key', [{ key: 'stocktake_blind', value: v }], 'resolution=merge-duplicates,return=minimal')];
case 1:
_a.sent();
try {
g.localStorage.setItem(MK, v);
}
catch (_) { }
return [2, true];
}
});
});
}
function askMode() {
return __awaiter(this, void 0, void 0, function () {
var cur, v, e_9;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, mode()];
case 1:
cur = _a.sent();
return [4, g.GMTAsk.choose('متى الموظّف ما بيشوف رقم النظام وهو عم يعدّ؟\nهلّق: ' + MODES[cur], { title: 'العدّ الأعمى الافتراضي', choices: Object.keys(MODES).map(function (k) { return { k: k, t: MODES[k] }; }), cancelText: 'رجوع' })];
case 2:
v = _a.sent();
if (!v)
return [2];
_a.label = 3;
case 3:
_a.trys.push([3, 5, , 6]);
return [4, setMode(v)];
case 4:
if (_a.sent())
say('العدّ الأعمى الافتراضي: ' + MODES[v]);
return [3, 6];
case 5:
e_9 = _a.sent();
say('ما انحفظ: ' + e_9.message, 'warn');
return [3, 6];
case 6: return [2];
}
});
});
}
function typeIt() {
return __awaiter(this, void 0, void 0, function () {
var v, f, w, L, c;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, g.GMTAsk.prompt('اكتب الباركود، أو كلمة من اسم القطعة:', { title: 'ابحث أو اكتب', okText: 'دوّر' })];
case 1:
v = _a.sent();
v = String(v || '').trim();
if (!v)
return [2];
f = find(v);
if (f && f.pid)
return [2, addPid(f.pid, 1)];
w = v.toLowerCase().split(/\s+/), L = P.list.filter(function (p) { if (g.GMTSuggest && g.GMTSuggest.hitsProduct)
return g.GMTSuggest.hitsProduct(v.toLowerCase(), p); var t = String(p.name || '').toLowerCase(); return w.every(function (x) { return t.indexOf(x) >= 0; }); });
if (!L.length) return [3, 3];
return [4, g.GMTAsk.choose(L.length > 12 ? 'طلع ' + L.length + '. هدول أوّل ١٢، أو اكتب كلمة زيادة:' : 'أيّ وحدة؟', { title: v, choices: L.slice(0, 12).map(function (p) { return { k: p.id, t: p.name }; }), cancelText: 'ولا وحدة' })];
case 2:
c = _a.sent();
if (c)
addPid(c, 1);
return [2];
case 3:
if (/^[A-Za-z0-9\-_.]{4,}$/.test(v) && /\d/.test(v))
return [2, addUnk(v)];
say('ما لقيت شي بهالاسم. إذا بلا باركود اكبس «قطعة بلا باركود».', 'warn');
return [2];
}
});
});
}
function camera() {
return __awaiter(this, void 0, void 0, function () { var e_10; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 2, , 3]);
return [4, lib('GMTScan', "old/gmt-scan.js")];
case 1:
_a.sent();
g.GMTScan.camera(function (c) { scan(c); }, { continuous: true, title: 'امسح قطعة قطعة', known: P.list });
return [3, 3];
case 2:
e_10 = _a.sent();
say(e_10.message, 'warn');
return [3, 3];
case 3: return [2];
}
}); });
}
function onClick(e) {
return __awaiter(this, void 0, void 0, function () {
var b, a, x, it, v, u;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
b = e.target.closest('[data-bl]');
if (!b)
return [2];
a = b.getAttribute('data-bl'), x = b.getAttribute('data-x'), it = x && S.items[x];
if (a === 'cam')
return [2, camera()];
if (a === 'type')
return [2, typeIt()];
if (a === 'undo')
return [2, undo()];
if (a === 'more')
return [2, more()];
if (a === 'xls')
return [2, xls()];
if (a === 'nobc') {
u = { k: 'u' + Date.now().toString(36) + S.unk.length, code: '', name: '', qty: 1, ph: [] };
S.unk.unshift(u);
HIST.push({ t: 'u', k: u.k });
last = { unk: u.k };
pend = '';
after();
v = M.el.querySelector('[data-bl-un]');
if (v)
v.focus();
return [2];
}
if (a === 'uopen') {
last = { unk: x };
pend = '';
paint();
M.body.scrollTop = 0;
return [2];
}
if (a === 'udel') {
S.unk = S.unk.filter(function (y) { return y.k !== x; });
after();
return [2];
}
if (a === 'same') {
u = S.unk.filter(function (y) { return y.k === x; })[0];
S.unk = S.unk.filter(function (y) { return y !== u; });
addPid(u.guess, u.qty);
return [2];
}
if (a === 'dec' || a === 'inc') {
if (it) {
HIST = [];
setQ(x, it.q + (a === 'inc' ? 1 : -1));
pend = a === 'inc' && isDev(P.by[x]) && !it.nosn ? x : pend;
after();
}
return [2];
}
if (!(a === 'qty' || a === 'recount')) return [3, 2];
return [4, g.GMTAsk.prompt('كم قطعة موجودة عندك من «' + (P.by[x] || {}).name + '»؟', { title: 'العدد', value: a === 'qty' && it ? String(it.q) : '', okText: 'احفظ' })];
case 1:
v = _a.sent();
if (v == null)
return [2];
v = String(v).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).trim();
if (!/^\d{1,5}$/.test(v)) {
say('اكتب رقم صحيح', 'warn');
return [2];
}
if (+v && !S.items[x])
item(x).q = 0;
HIST = [];
setQ(x, +v);
if (a === 'recount') {
delete S.chk[x];
save();
paint();
}
else
after();
return [2];
case 2:
if (!(a === 'note')) return [3, 4];
return [4, g.GMTAsk.prompt('شو بدّك تكتب عن «' + (P.by[x] || {}).name + '»؟ بتوصل للإدارة.', { title: 'ملاحظة', value: it.n || '', okText: 'احفظ' })];
case 3:
v = _a.sent();
if (v == null)
return [2];
v = String(v).trim().slice(0, 200);
if (v)
it.n = v;
else
delete it.n;
save();
paint();
noteNow(x);
return [2];
case 4:
if (!(a === 'snw')) return [3, 6];
return [4, g.GMTAsk.prompt('رقم القطعة:', { title: (P.by[x] || {}).name, okText: 'احفظ', dir: 'ltr' })];
case 5:
v = _a.sent();
if (v)
eatSerial(x, String(v));
return [2];
case 6:
if (a === 'snl') {
pend = '';
paint();
return [2];
}
if (a === 'sn0') {
it.nosn = 1;
pend = '';
save();
paint();
return [2];
}
if (a === 'snback') {
step = 'scan';
last = { pid: x };
pend = x;
paint();
return [2];
}
if (a === 'gone') {
S.chk[x] = 1;
save();
paint();
return [2];
}
if (!(a === 'goneall')) return [3, 8];
v = R.miss.filter(function (id) { return cnt(id) < R.live[id] && !S.chk[id]; });
return [4, g.GMTAsk.confirm('دوّرت عليهم كلّهم ومو موجودين؟ (' + v.length + ' صنف)', { title: 'نقص مؤكّد', okText: 'إي، مو موجودين' })];
case 7:
if (_a.sent()) {
v.forEach(function (id) { S.chk[id] = 1; });
save();
paint();
}
_a.label = 8;
case 8: return [2];
}
});
});
}
function branch(o) {
return __awaiter(this, void 0, void 0, function () {
var s, LB, all, e_11, L, mine, k, h;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
s = sess();
if (o.branch && (adm() || o.branch.key === s.branch_key))
return [2, o.branch];
LB = 'gmt_blind_branches_v1';
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, rest('GET', 'inv_columns?select=key_name,display_name&is_branch=eq.true&order=sort_order')];
case 2:
all = _a.sent();
try {
g.localStorage.setItem(LB, JSON.stringify(all));
}
catch (_) { }
return [3, 4];
case 3:
e_11 = _a.sent();
try {
all = JSON.parse(g.localStorage.getItem(LB) || '[]');
}
catch (_) {
all = [];
}
if (!all.length)
throw e_11;
return [3, 4];
case 4:
L = all.filter(function (b) { return /^[a-z_][a-z0-9_]*$/.test(b.key_name) && !/^(china|germany)$/.test(b.key_name); });
if (!adm()) {
mine = L.filter(function (b) { return b.key_name === s.branch_key; })[0];
if (!mine)
throw new Error('حسابك مو مربوط بنقطة بيع');
return [2, { key: mine.key_name, name: mine.display_name }];
}
return [4, g.GMTAsk.choose('أيّ محل بدّك تجرد؟', { title: 'الجرد الأعمى', choices: L.map(function (b) { return { k: b.key_name, t: b.display_name }; }), cancelText: 'رجوع' })];
case 5:
k = _a.sent();
h = L.filter(function (b) { return b.key_name === k; })[0];
return [2, h ? { key: k, name: h.display_name } : null];
}
});
});
}
var heard = false;
function hear() {
if (heard)
return;
heard = true;
g.GMTWedge.on(function (code, _, el) { if (el) {
el.value = String(el.value).replace(code, '');
el.dispatchEvent(new Event('change', { bubbles: true }));
} scan(code); }, { when: function (el, inField) { return !!(inField && M && M.el && el && M.el.contains(el)); } });
}
function open(o) {
return __awaiter(this, void 0, void 0, function () {
var b, _5, e_12;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
o = o || {};
if (M && M.el && M.el.isConnected) {
if (o.list)
putMany(o.list);
return [2, M];
}
_a.label = 1;
case 1:
_a.trys.push([1, 12, , 13]);
return [4, lib('GMTModal', "old/gmt-modal.js")];
case 2:
_a.sent();
return [4, lib('GMTAsk', "old/gmt-ask.js")];
case 3:
_a.sent();
return [4, lib('GMTWedge', "old/gmt-wedge.js")];
case 4:
_a.sent();
return [4, lib('GMTSerial', "old/gmt-serial.js").catch(function () { })];
case 5:
_a.sent();
return [4, branch(o)];
case 6:
b = _a.sent();
if (!b)
return [2, null];
return [4, products()];
case 7:
_a.sent();
css();
hear();
step = 'scan';
last = null;
pend = '';
HIST = [];
R = null;
KNOWN = {};
S = load(b.key);
if (S && S.sentId)
S = null;
if (!!S) return [3, 11];
_a.label = 8;
case 8:
_a.trys.push([8, 10, , 11]);
return [4, restore(b.key)];
case 9:
S = _a.sent();
if (S)
say('رجعنالك الجرد اللي كنت بلّشته');
return [3, 11];
case 10:
_5 = _a.sent();
return [3, 11];
case 11:
if (!S)
S = fresh(b.key, b.name);
S.bname = b.name;
rest('GET', 'gmt_serials?select=code,product_id&status=in.(in_stock,returned)&branch_key=eq.' + E(b.key) + '&limit=1000').then(function (L) { (L || []).forEach(function (r) { if (r.product_id)
KNOWN[String(r.code).toUpperCase()] = { code: r.code, pid: r.product_id }; }); }).catch(function () { });
return [3, 13];
case 12:
e_12 = _a.sent();
say('ما فتح الجرد: ' + e_12.message, 'warn');
return [2, null];
case 13:
M = g.GMTModal.open({ title: 'الجرد الأعمى', body: '', size: 'full', id: 'gmt-blind', onBack: function () { if (step === 'check') {
step = 'scan';
last = null;
paint();
return;
} return false; }, onClose: function () { if (S && step !== 'done' && (S.order.length || S.unk.length)) {
wip().catch(function () { });
say('جردك محفوظ، بتكمّله وقت ما بدّك');
} M = null; } });
M.el.addEventListener('gmt-scan', function (e) { e.preventDefault(); scan(e.detail.code); });
M.el.addEventListener('click', onClick);
M.el.addEventListener('change', function (e) { var t = e.target, k; if ((k = t.getAttribute('data-bl-un'))) {
var u = S.unk.filter(function (y) { return y.k === k; })[0];
if (u) {
u.name = t.value.trim();
save();
}
}
else if ((k = t.getAttribute('data-bl-uf')))
photo(k, t.files && t.files[0]); });
if (o.list && o.list.length)
putMany(o.list);
else
paint();
return [2, M];
}
});
});
}
function cmd(c) {
if (c === 'COUNT') {
open();
return true;
}
if (!M)
return false;
if (c === 'UNDO') {
undo();
return true;
}
if (c === 'DONE') {
if (step === 'scan')
finish();
else if (step === 'check')
send();
return true;
}
return false;
}
g.GMTBlind = { isDefault: isDefault, setMode: setMode, open: open, scan: scan, cmd: cmd, isOpen: function () { return !!M; }, _state: function () { return { S: S, step: step, pend: pend, R: R }; }, _wip: wip };
})(window);
