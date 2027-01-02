(function (g) {
'use strict';
if (g.GMTSubs)
return;
var KEY = 'acc_subscriptions', VER = 1, SOON = 3;
var TAG = /\[SUB:([\w-]+):(\d{4}-\d{2})\]/;
var POCKET = 'الدافع: من جيبي';
var num = function (v) { v = Number(v); return isFinite(v) ? v : 0; };
var r2 = function (n) { return Math.round(num(n) * 100) / 100; };
var p2 = function (n) { return (n < 10 ? '0' : '') + n; };
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function nowIso() { try {
if (g.GMTClock)
return GMTClock.iso();
}
catch (_) { } return new Date().toISOString(); }
function today() { try {
if (g.GMTClock)
return GMTClock.today();
}
catch (_) { } var d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
function who() { try {
return (g.GMTRole && GMTRole.name && GMTRole.name()) || localStorage.getItem('gmt_operator_name') || 'الإدارة';
}
catch (_) {
return 'الإدارة';
} }
var EUR = 0, CUR = { syp: 'syp', eur: 'eur', usd: 'usd' }, _eurP = null;
function eurLoad() {
if (g.GMTEurUsd)
return g.GMTEurUsd.market().then(function (m) { return m && m.rate > 0 ? m : g.GMTEurUsd.load(); }).then(function (m) { EUR = num(m && m.rate); return EUR; }).catch(function () { return EUR; });
if (!g.document)
return Promise.resolve(EUR);
return (_eurP || (_eurP = new Promise(function (ok) { var x = document.createElement('script'); x.src = "old/gmt-eurusd.js?v=20261215b1522"; x.onload = function () { ok(1); }; x.onerror = function () { _eurP = null; x.remove(); ok(0); }; document.head.appendChild(x); }))).then(function (k) { return k && g.GMTEurUsd ? eurLoad() : EUR; });
}
function rate() { try {
if (g.GMTFx && GMTFx.rate)
return num(GMTFx.rate());
}
catch (_) { } return num(g.GMT_DEFAULT_RATE) || 140; }
function lastDay(ym) { return new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate(); }
function dueOf(s, ym) { return ym + '-' + p2(Math.min(Math.max(1, Math.round(num(s.day)) || 1), lastDay(ym))); }
function addM(ym, n) { var t = (+ym.slice(0, 4)) * 12 + (+ym.slice(5, 7)) - 1 + n; return Math.floor(t / 12) + '-' + p2(t % 12 + 1); }
function days(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); }
function stateAt(s, day) {
var st = 'active';
(s.states || []).forEach(function (x) { if (x && String(x.at) <= day)
st = x.state; });
return st;
}
function priceAt(s, ym) {
var L = (s.prices || []).slice().sort(function (a, b) { return String(a.from).localeCompare(String(b.from)); }), out = L[0] || { amount: 0, currency: 'usd' };
L.forEach(function (x) { if (String(x.from) <= ym)
out = x; });
return { amount: num(out.amount), currency: CUR[out.currency] || 'usd' };
}
function firstPeriod(s) { var ym = String(s.start).slice(0, 7), step = s.cycle === 'year' ? 12 : 1; return dueOf(s, ym) < String(s.start).slice(0, 10) ? addM(ym, step) : ym; }
function schedule(s, pays, day) {
var out = [], step = s.cycle === 'year' ? 12 : 1, ym = firstPeriod(s), k = 0;
pays = pays || {};
for (; k < 1200; k++, ym = addM(ym, step)) {
var due = dueOf(s, ym), left = days(day, due), future = left > 0;
if (future && stateAt(s, '9999-12-31') !== 'active')
break;
var skipped = (s.skips || {})[ym], paid = pays[ym] && pays[ym].live;
if (!paid && !skipped && (future || stateAt(s, due) === 'active'))
out.push({ ym: ym, due: due, left: left, state: left < 0 ? 'late' : left === 0 ? 'due' : 'next', remind: left <= SOON, price: priceAt(s, ym) });
if (future && !paid && !skipped)
break;
if (left > 800)
break;
}
return out;
}
function usd(p) { if (p.currency === 'eur')
return num(p.amount) * (num(p.rate) || EUR); return p.currency === 'syp' ? num(p.amount) / (num(p.rate) || rate()) : num(p.amount); }
function rowUsd(e) { return g.GMTLedger ? GMTLedger.usd(e) : (e.currency === 'usd' ? num(e.amount) : num(e.amount) / (num(e.exchange_rate) || rate())); }
function parsePays(rows) {
var M = {};
(rows || []).forEach(function (e) {
var m = TAG.exec(String((e && e.note) || ''));
if (!m)
return;
var x = (M[m[1]] = M[m[1]] || {}), y = (x[m[2]] = x[m[2]] || { live: null, voided: [] });
if (e.voided)
y.voided.push(e);
else
y.live = y.live || e;
});
return M;
}
function view(doc, pays, day) {
return (doc.items || []).map(function (s) {
var P = pays[s.id] || {}, sch = schedule(s, P, day), st = stateAt(s, '9999-12-31');
return { s: s, pays: P, sched: sch, state: st, now: sch.filter(function (x) { return x.state !== 'next'; }), next: sch.filter(function (x) { return x.state === 'next'; })[0] || null, first: sch[0] || null };
}).sort(function (a, b) {
var o = { active: 0, paused: 1, cancelled: 2 }, oa = a.now.length ? 0 : o[a.state], ob = b.now.length ? 0 : o[b.state];
return oa - ob || String((a.first || {}).due || '9').localeCompare(String((b.first || {}).due || '9')) || String(a.s.name).localeCompare(String(b.s.name));
});
}
function totals(V, day) {
var T = { noEur: 0, monthly: 0, year: 0, nowN: 0, nowUsd: 0, lateN: 0, soonN: 0 }, y = String(day).slice(0, 4), ymNow = String(day).slice(0, 7);
V.forEach(function (v) {
if (v.state === 'active') {
var pr = priceAt(v.s, v.next ? v.next.ym : ymNow);
if (pr.currency === 'eur' && !EUR)
T.noEur++;
T.monthly += usd(pr) / (v.s.cycle === 'year' ? 12 : 1);
}
Object.keys(v.pays).forEach(function (k) { var e = v.pays[k].live; if (e && String(g.GMTLedger ? GMTLedger.localYMD(e.created_at) : e.created_at).slice(0, 4) === y)
T.year += rowUsd(e); });
v.now.forEach(function (x) { T.nowN++; T.nowUsd += usd(x.price); if (x.state === 'late')
T.lateN++; });
if (v.next && v.next.remind)
T.soonN++;
});
T.monthly = r2(T.monthly);
T.year = r2(T.year);
T.nowUsd = r2(T.nowUsd);
return T;
}
function norm(s) { return String(s || '').toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/اشتراك|subscription/g, ' ').replace(/[^0-9a-zء-ي]+/g, ' ').trim(); }
function similar(rows, s, amountUsd, day) {
var n = norm(s.name), win = s.cycle === 'year' ? 330 : 25;
return (rows || []).filter(function (e) {
if (!e || e.voided)
return false;
var m = TAG.exec(String(e.note || ''));
if (m && m[1] === s.id)
return false;
if (Math.abs(days(String(e.created_at).slice(0, 10), day)) > win)
return false;
if (n.length > 1 && (' ' + norm((e.title || '') + ' ' + (e.note || '')) + ' ').indexOf(' ' + n + ' ') >= 0)
return true;
if (m)
return false;
var a = Math.abs(rowUsd(e));
if (!(amountUsd > 0) || Math.abs(a - amountUsd) > amountUsd * 0.05 + 0.005)
return false;
return !!(g.GMTLedger && GMTLedger.classify(e).nature === 'subscription');
});
}
function db() { var M = g.GMT_DB && g.GMT_DB.MAIN; if (M && M.url)
return M; if (g.GMT_CONFIG && g.GMT_CONFIG.SUPABASE_URL)
return { url: g.GMT_CONFIG.SUPABASE_URL, key: g.GMT_CONFIG.SUPABASE_ANON_KEY }; throw new Error('إعدادات القاعدة غير محمّلة'); }
function req(method, path, body, prefer) {
return __awaiter(this, void 0, void 0, function () {
var M, h, r, t;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
M = db(), h = { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json' };
if (prefer)
h.Prefer = prefer;
return [4, fetch(M.url + '/rest/v1/' + path, { method: method, headers: h, body: body == null ? undefined : JSON.stringify(body), cache: 'no-store' })];
case 1:
r = _a.sent();
return [4, r.text()];
case 2:
t = _a.sent();
if (!r.ok)
throw new Error('HTTP ' + r.status + (t ? ' · ' + t.slice(0, 220) : ''));
return [2, t ? JSON.parse(t) : null];
}
});
});
}
var q = encodeURIComponent;
function say(e) { try {
if (g.GMTApiErr && GMTApiErr.say)
return GMTApiErr.say(e);
}
catch (_) { } return (e && e.message) || String(e); }
function toast(m, t) { if (typeof g.showToast === 'function')
g.showToast(m, t || 'ok');
else if (g.GMTAsk)
GMTAsk.alert(m); }
function audit(o) { try {
g.GMTAudit && GMTAudit.log(o);
}
catch (_) { } }
function readDoc() {
return __awaiter(this, void 0, void 0, function () {
var rows, row, doc;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, req('GET', 'gmt_settings?key=eq.' + KEY + '&select=value,updated_at')];
case 1:
rows = _a.sent(), row = (rows || [])[0] || null, doc = { v: VER, items: [] };
if (row && row.value) {
try {
doc = JSON.parse(row.value);
}
catch (_) {
throw new Error('قائمة الاشتراكات المحفوظة ما عم تنقرا — ما رح نكتب فوقها');
}
if (num(doc.v) > VER)
throw new Error('القائمة محفوظة بنسخة أحدث — حدّث الصفحة');
if (!Array.isArray(doc.items))
doc.items = [];
}
return [2, { row: row, doc: doc }];
}
});
});
}
function mutate(fn) {
return __awaiter(this, void 0, void 0, function () {
var n, R, out, at, old, saved, row;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
n = 0;
_a.label = 1;
case 1:
if (!(n < 6)) return [3, 8];
return [4, readDoc()];
case 2:
R = _a.sent(), out = fn(R.doc), at = nowIso(), old = R.row && R.row.updated_at;
if (old && Date.parse(at) <= Date.parse(old))
at = new Date(Date.parse(old) + 1).toISOString();
R.doc.v = VER;
row = { value: JSON.stringify(R.doc), updated_at: at };
if (!!R.row) return [3, 4];
return [4, req('POST', 'gmt_settings?on_conflict=key', Object.assign({ key: KEY }, row), 'resolution=ignore-duplicates,return=representation')];
case 3:
saved = _a.sent();
return [3, 6];
case 4: return [4, req('PATCH', 'gmt_settings?key=eq.' + KEY + '&updated_at=' + (old ? 'eq.' + q(old) : 'is.null'), row, 'return=representation')];
case 5:
saved = _a.sent();
_a.label = 6;
case 6:
if (saved && saved.length)
return [2, { doc: R.doc, out: out }];
_a.label = 7;
case 7:
n++;
return [3, 1];
case 8: throw new Error('في جهاز تاني عم يعدّل القائمة هلّق — جرّب كمان مرّة');
}
});
});
}
function find(doc, id) { var s = (doc.items || []).filter(function (x) { return x.id === id; })[0]; if (!s)
throw new Error('الاشتراك مو موجود بالقائمة — حدّث الشاشة'); return s; }
function logIt(s, what, why) { (s.log = s.log || []).push({ at: nowIso(), by: who(), what: what, why: why || undefined }); if (s.log.length > 200)
s.log = s.log.slice(-200); }
function newId() { return 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function money(p) { if (p.currency === 'eur')
return num(p.amount).toFixed(2) + '€'; return p.currency === 'syp' ? Math.round(num(p.amount)).toLocaleString('en-US') + ' ل.س' : num(p.amount).toFixed(2) + '$'; }
function addSub(v) {
return __awaiter(this, void 0, void 0, function () {
var s;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
s = { id: newId(), name: v.name, cycle: v.cycle, day: v.day, start: v.start, payer: v.payer, states: [], skips: {}, log: [], created_at: nowIso() };
s.prices = [{ from: firstPeriod(s), amount: v.amount, currency: v.currency }];
logIt(s, 'انضاف: ' + money(v) + (v.cycle === 'year' ? ' بالسنة' : ' بالشهر'));
return [4, mutate(function (doc) { if (!doc.items.some(function (x) { return x.id === s.id; }))
doc.items.push(s); })];
case 1:
_a.sent();
audit({ action: 'sub_add', entity: 'gmt_settings', entityId: s.id, entityName: s.name, newValue: money(v) + ' · ' + s.cycle });
return [2, s];
}
});
});
}
function nextFrom(s, day) { var ym = firstPeriod(s), step = s.cycle === 'year' ? 12 : 1, i = 0; while (dueOf(s, ym) <= day && i++ < 1200)
ym = addM(ym, step); return ym; }
function editSub(id, v, canCycle) {
return __awaiter(this, void 0, void 0, function () {
var ch;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
ch = [];
return [4, mutate(function (doc) {
var s = find(doc, id), day = today();
ch = [];
var set = function (k, lbl, val) { if (val != null && String(s[k]) !== String(val)) {
ch.push(lbl + ': ' + s[k] + ' ⇐ ' + val);
s[k] = val;
} };
set('name', 'الاسم', v.name);
set('payer', 'الدافع', v.payer);
if (canCycle) {
set('cycle', 'الدورة', v.cycle);
set('start', 'البداية', v.start);
}
set('day', 'يوم الاستحقاق', v.day);
if (canCycle && !dueList(s, day).length)
s.prices = [Object.assign({}, priceAt(s, '9999-12'), { from: firstPeriod(s) })];
var from = nextFrom(s, day), cur = priceAt(s, from);
if (cur.amount !== v.amount || cur.currency !== v.currency) {
s.prices = s.prices.filter(function (x) { return String(x.from) < from; }).concat([{ from: from, amount: v.amount, currency: v.currency }]);
ch.push('السعر: ' + money(cur) + ' ⇐ ' + money(v) + ' من دورة ' + from);
}
if (ch.length)
logIt(s, ch.join(' · '));
})];
case 1:
_a.sent();
if (ch.length)
audit({ action: 'sub_edit', entity: 'gmt_settings', entityId: id, entityName: v.name, newValue: ch.join(' · ') });
return [2, ch];
}
});
});
}
function dueList(s, day) { return schedule(s, {}, day).filter(function (x) { return x.state !== 'next'; }); }
var ST = { active: 'فعّال', paused: 'متوقّف', cancelled: 'ملغى' };
function setState(id, st, why) {
return __awaiter(this, void 0, void 0, function () {
var nm;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
nm = '';
return [4, mutate(function (doc) { var s = find(doc, id), d = today(); nm = s.name; s.states = (s.states || []).filter(function (x) { return x.at !== d; }).concat([{ at: d, state: st, why: why || undefined }]); logIt(s, 'الحالة: ' + ST[st], why); })];
case 1:
_a.sent();
audit({ action: 'sub_state', entity: 'gmt_settings', entityId: id, entityName: nm, newValue: ST[st], reason: why || '' });
return [2];
}
});
});
}
function setSkip(id, ym, why) {
return __awaiter(this, void 0, void 0, function () {
var nm;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
nm = '';
return [4, mutate(function (doc) { var s = find(doc, id); nm = s.name; s.skips = s.skips || {}; if (why) {
s.skips[ym] = { at: nowIso(), by: who(), why: why };
logIt(s, 'تخطّي دورة ' + ym, why);
}
else {
delete s.skips[ym];
logIt(s, 'رجعت دورة ' + ym + ' (كانت متخطّاة)');
} })];
case 1:
_a.sent();
audit({ action: why ? 'sub_skip' : 'sub_unskip', entity: 'gmt_settings', entityId: id, entityName: nm, newValue: ym, reason: why || '' });
return [2];
}
});
});
}
var COLS = 'select=*';
function payRows(id, ym) { return req('GET', 'gmt_expenses?note=like.' + q('*[SUB:' + (id ? id + ':' + (ym ? ym + ']' : '') : '') + '*') + '&' + COLS + '&order=created_at.desc&limit=5000'); }
function pocketMoves() { return req('GET', 'gmt_fin_moves?ref=like.' + q('exp:*') + '&select=id,ref,voided&limit=5000'); }
function needsMove(e, moves) { return !!e && !e.voided && String(e.note || '').indexOf(POCKET) >= 0 && !(moves || []).some(function (m) { return m && m.ref === 'exp:' + e.id; }); }
function moveNote(e) { return 'مصروف «' + (e.title || '') + '»'; }
function completeMove(e) {
return __awaiter(this, void 0, void 0, function () {
var r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, GMTPoPay.srcApply('owner', '', r2(rowUsd(e)), GMTLedger.localYMD(e.created_at), moveNote(e), 'exp:' + e.id)];
case 1:
r = _a.sent();
if (!r)
throw new Error('ما انكتب الضخّ');
return [2];
}
});
});
}
function buildRow(s, ym, v, tries) {
var iso = v.date === today() ? nowIso() : new Date(v.date + 'T12:00:00').toISOString();
return { id: GMTLedger.detUuid('SUB:' + s.id + ':' + ym + (tries ? ':r' + tries : '')), branch_key: null, title: 'اشتراك: ' + s.name + ' — ' + ym, amount: v.currency === 'eur' ? r2(v.amount * v.rate) : v.amount, currency: v.currency === 'eur' ? 'usd' : v.currency,
exchange_rate: v.currency === 'syp' ? v.rate : null, note: '[SUB:' + s.id + ':' + ym + '] ' + (v.src === 'owner' ? POCKET : v.src === 'loan' ? 'الدافع: دين من ' + v.lender : 'الدافع: الصندوق') + (v.currency === 'eur' ? ' · بالأصل ' + money(v) + ' (1€ = ' + v.rate + '$)' : '') + (v.note ? ' · ' + v.note : ''),
is_general: true, approved: true, approved_at: nowIso(), created_at: iso, kind: 'اشتراك', requested_by: 'الإدارة', created_by: who(), nature: 'subscription' };
}
var BUSY = {};
function pay(s, ym, v) {
return __awaiter(this, void 0, void 0, function () {
var k;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
k = s.id + ':' + ym;
if (BUSY[k])
return [2, BUSY[k]];
BUSY[k] = payInner(s, ym, v);
_a.label = 1;
case 1:
_a.trys.push([1, , 3, 4]);
return [4, BUSY[k]];
case 2: return [2, _a.sent()];
case 3:
delete BUSY[k];
return [7];
case 4: return [2];
}
});
});
}
function payInner(s, ym, v) {
return __awaiter(this, void 0, void 0, function () {
var had, _a, row, rec, n, r, e_1, ex, _1, moveErr, e2_1;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
_a = parsePays;
return [4, payRows(s.id, ym)];
case 1:
had = (_a.apply(void 0, [_b.sent()])[s.id] || {})[ym] || { live: null, voided: [] };
if (had.live)
return [2, { row: had.live, dup: true }];
row = buildRow(s, ym, v, had.voided.length), rec = null;
n = 0;
_b.label = 2;
case 2:
if (!(n < 2 && !rec)) return [3, 11];
_b.label = 3;
case 3:
_b.trys.push([3, 5, , 10]);
return [4, req('POST', 'gmt_expenses', row, 'return=representation')];
case 4:
r = _b.sent();
rec = (Array.isArray(r) ? r[0] : r) || row;
return [3, 10];
case 5:
e_1 = _b.sent();
if (n === 0 && row.nature && /nature/i.test(String(e_1.message)) && !/23514|check constraint/i.test(String(e_1.message))) {
row = Object.assign({}, row);
delete row.nature;
return [3, 10];
}
ex = null;
_b.label = 6;
case 6:
_b.trys.push([6, 8, , 9]);
return [4, req('GET', 'gmt_expenses?id=eq.' + q(row.id) + '&' + COLS)];
case 7:
ex = ((_b.sent()) || [])[0] || null;
return [3, 9];
case 8:
_1 = _b.sent();
return [3, 9];
case 9:
if (!ex)
throw e_1;
if (ex.voided)
throw new Error('هالدورة تغيّرت من جهاز تاني — افتحها من جديد وجرّب');
if (/HTTP 409|23505/.test(String(e_1.message)) || Date.parse(ex.created_at) !== Date.parse(row.created_at))
return [2, { row: ex, dup: true }];
rec = ex;
return [3, 10];
case 10:
n++;
return [3, 2];
case 11:
if (!rec)
throw new Error('ما انكتبت الدفعة');
moveErr = null;
if (!(v.src === 'owner' || v.src === 'loan')) return [3, 15];
_b.label = 12;
case 12:
_b.trys.push([12, 14, , 15]);
return [4, GMTPoPay.srcApply(v.src, v.lender || '', r2(rowUsd(rec)), v.date, moveNote(rec), 'exp:' + rec.id)];
case 13:
if (!(_b.sent()))
throw new Error('ما انكتب');
return [3, 15];
case 14:
e2_1 = _b.sent();
moveErr = e2_1;
return [3, 15];
case 15:
audit({ action: 'sub_pay', entity: 'gmt_expenses', entityId: rec.id, entityName: s.name, newValue: ym + ' · ' + money(v) + ' · ' + (v.src === 'owner' ? 'من جيبي' : v.src === 'loan' ? 'دين من ' + v.lender : 'من الصندوق') });
return [2, { row: rec, moveErr: moveErr }];
}
});
});
}
function voidPay(s, e, why) {
return __awaiter(this, void 0, void 0, function () {
var still;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, req('PATCH', 'gmt_expenses?id=eq.' + q(e.id), { voided: true, voided_at: nowIso(), voided_by: who(), void_reason: why }, 'return=minimal')];
case 1:
_a.sent();
return [4, GMTPoPay.srcVoid('exp:' + e.id, 'إلغاء دفعة اشتراك: ' + why)];
case 2:
_a.sent();
audit({ action: 'sub_pay_void', entity: 'gmt_expenses', entityId: e.id, entityName: s.name, reason: why });
return [4, req('GET', 'gmt_fin_moves?ref=eq.' + q('exp:' + e.id) + '&select=id,voided')];
case 3:
still = _a.sent();
return [2, !(still || []).some(function (m) { return !m.voided; })];
}
});
});
}
var LAST = null;
function load() {
return __awaiter(this, void 0, void 0, function () {
var A, day, V;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, Promise.all([readDoc(), payRows(), pocketMoves().catch(function () { return null; })])];
case 1:
A = _a.sent(), day = today(), V = view(A[0].doc, parsePays(A[1]), day);
if (!A[0].doc.items.some(function (s) { return (s.prices || []).some(function (p) { return p.currency === 'eur'; }); })) return [3, 3];
return [4, eurLoad()];
case 2:
_a.sent();
_a.label = 3;
case 3:
if (A[2])
V.forEach(function (v) { v.fix = Object.keys(v.pays).map(function (k) { return v.pays[k].live; }).filter(function (e) { return needsMove(e, A[2]); }); });
return [2, (LAST = { doc: A[0].doc, V: V, T: totals(V, day), day: day, at: Date.now() })];
}
});
});
}
function dueNow() {
return __awaiter(this, void 0, void 0, function () {
var R, V, T, _a, _b, _c;
return __generator(this, function (_d) {
switch (_d.label) {
case 0: return [4, readDoc()];
case 1:
R = _d.sent();
if (!R.doc.items.length)
return [2, 0];
_a = view;
_b = [R.doc];
_c = parsePays;
return [4, payRows()];
case 2:
V = _a.apply(void 0, _b.concat([_c.apply(void 0, [_d.sent()]), today()])), T = totals(V, today());
return [2, T.nowN + T.soonN];
}
});
});
}
var M = null, OPEN_ID = null;
var B = 'border:1.5px solid #d9dee7;background:#fff;color:#0f172a;border-radius:10px;padding:8px 11px;font-family:inherit;font-size:12.5px;font-weight:800;cursor:pointer;';
function whenTxt(x) { return x.state === 'late' ? 'متأخّرة ' + (-x.left === 1 ? 'يوم' : -x.left === 2 ? 'يومين' : -x.left + (-x.left <= 10 ? ' أيام' : ' يوم')) : x.state === 'due' ? 'موعدها اليوم' : x.left === 1 ? 'بكرا' : 'بعد ' + (x.left === 2 ? 'يومين' : x.left + (x.left <= 10 ? ' أيام' : ' يوم')); }
function tone(x) { return x.state === 'late' ? ['#fee2e2', '#991b1b'] : x.state === 'due' ? ['#fef3c7', '#92400e'] : x.remind ? ['#fef9c3', '#854d0e'] : ['#eef2f7', '#334155']; }
function chip(t, c) { return '<span style="display:inline-block;border-radius:99px;padding:3px 9px;font-size:11px;font-weight:900;background:' + c[0] + ';color:' + c[1] + '">' + esc(t) + '</span>'; }
function tile(k, v, c, a) { return '<div style="flex:1 1 105px;min-width:0;background:#f8fafc;border-radius:12px;padding:9px 11px"><div style="font-size:11px;font-weight:800;color:#64748b">' + k + '</div><div ' + a + ' style="font-size:18px;font-weight:900;color:' + c + '">' + v + '</div></div>'; }
function cyc(s) { return s.cycle === 'year' ? 'كلّ سنة' : 'كلّ شهر'; }
function curPrice(v, day) { return priceAt(v.s, v.next ? v.next.ym : v.first ? v.first.ym : String(day).slice(0, 7)); }
function listHTML(D) {
var T = D.T;
return '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
tile('متوقّع بالشهر', '<span dir="ltr">' + T.monthly.toFixed(2) + '$</span>', '#0f172a', 'data-subs-monthly') +
tile('اندفع هالسنة', '<span dir="ltr">' + T.year.toFixed(2) + '$</span>', '#15803d', 'data-subs-year') +
tile('لازم يندفع هلّق', T.nowN ? '<span dir="ltr">' + T.nowUsd.toFixed(2) + '$</span>' : 'ولا شي', T.nowN ? '#b91c1c' : '#64748b', 'data-subs-now') + '</div>' +
'<div style="font-size:11.5px;color:#64748b;font-weight:700;line-height:1.8;margin:8px 0">اللي لسّا ما اندفع تذكير بس: ما بينقص الصندوق ولا الربح لحتى تضغط «دفع».</div>' +
'<button type="button" data-sub-add style="width:100%;border:0;background:#0f1219;color:#fff;border-radius:12px;padding:12px;font-family:inherit;font-size:14px;font-weight:900;cursor:pointer;margin-bottom:10px">➕ اشتراك جديد</button>' +
(D.V.length ? '<div data-gmt-list data-gmt-title="الاشتراكات" data-subs-list>' + D.V.map(function (v) { return cardHTML(v, D.day); }).join('') + '</div>'
: '<div style="text-align:center;color:#64748b;font-weight:700;padding:26px 10px">ما في ولا اشتراك لسّا.<br>ضيف متل: استضافة الموقع · إعلانات · برنامج شهري.</div>');
}
function cardHTML(v, day) {
var s = v.s, x = v.now[0] || v.next, off = v.state !== 'active', c = curPrice(v, day);
return '<div data-sub="' + esc(s.id) + '" style="border:1.5px solid ' + (v.now.length ? '#fecaca' : '#e2e8f0') + ';border-radius:13px;padding:11px 12px;margin-bottom:8px;' + (off && !v.now.length ? 'opacity:.65;' : '') + '">' +
'<div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start"><div style="min-width:0"><div style="font-size:14.5px;font-weight:900;overflow-wrap:anywhere">' + esc(s.name) + '</div>' +
'<div style="font-size:11.5px;color:#64748b;font-weight:700;margin-top:2px">' + cyc(s) + ' · يوم ' + esc(s.day) + ' · ' + (s.payer === 'pocket' ? 'من جيبي' : 'من الصندوق') + '</div></div>' +
'<b style="font-size:16px;white-space:nowrap" dir="' + (c.currency === 'syp' ? 'rtl' : 'ltr') + '">' + money(c) + '</b></div>' +
'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' + (off ? chip(ST[v.state], ['#e2e8f0', '#475569']) : '') +
(x ? chip(whenTxt(x) + ' · ' + x.due, tone(x)) : '') + (v.now.length > 1 ? chip(v.now.length + ' دورات ما اندفعت', ['#fee2e2', '#991b1b']) : '') +
((v.fix || []).length ? chip('ضخّ ناقص', ['#fef3c7', '#92400e']) : '') + '</div>' +
'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:9px">' +
(x ? '<button type="button" data-sub-pay="' + x.ym + '" style="' + B + 'flex:1 1 120px;background:' + (x.state === 'next' ? '#fff' : '#15803d') + ';color:' + (x.state === 'next' ? '#15803d' : '#fff') + ';border-color:#15803d">✅ دفع دورة ' + x.ym + '</button>' : '') +
'<button type="button" data-sub-open style="' + B + '">تفاصيل وتعديل</button></div></div>';
}
function detailHTML(v, D) {
var s = v.s, c = curPrice(v, D.day), rows = [];
Object.keys(v.pays).forEach(function (ym) { var y = v.pays[ym]; (y.live ? [y.live] : []).concat(y.voided).forEach(function (e) { rows.push({ ym: ym, e: e }); }); });
rows.sort(function (a, b) { return String(b.e.created_at).localeCompare(String(a.e.created_at)); });
var act = function (a, t, col) { return '<button type="button" ' + a + ' style="' + B + 'flex:1 1 110px;color:' + col + ';border-color:' + col + '">' + t + '</button>'; };
return '<button type="button" data-sub-back style="' + B + 'margin-bottom:10px">→ رجوع للقائمة</button>' +
'<div style="font-size:17px;font-weight:900;overflow-wrap:anywhere">' + esc(s.name) + ' ' + chip(ST[v.state], v.state === 'active' ? ['#dcfce7', '#166534'] : ['#e2e8f0', '#475569']) + '</div>' +
'<div style="font-size:12.5px;color:#475569;font-weight:700;line-height:1.9;margin:4px 0 10px">' + money(c) + ' ' + cyc(s) + ' · يوم ' + esc(s.day) + ' · من ' + esc(s.start) + ' · ' + (s.payer === 'pocket' ? 'عادةً من جيبي' : 'عادةً من الصندوق') + '</div>' +
'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">' + (v.state !== 'cancelled' ? act('data-sub-edit', '✏️ تعديل', '#0f172a') : '') +
(v.state === 'active' ? act('data-sub-st="paused"', '⏸ وقّفه مؤقّتاً', '#92400e') : act('data-sub-st="active"', '▶️ رجّعه فعّال', '#15803d')) +
(v.state !== 'cancelled' ? act('data-sub-st="cancelled"', '⛔ إلغاء الاشتراك', '#b91c1c') : '') + '</div>' +
(v.fix || []).map(function (e) { return '<div style="background:#fef3c7;color:#92400e;border-radius:11px;padding:9px 11px;font-size:12px;font-weight:800;margin-bottom:8px;line-height:1.8">«' + esc(e.title) + '» دفعتها من جيبك بس الضخّ ما انكتب، فالصندوق ناقص. <button type="button" data-sub-fix="' + esc(e.id) + '" style="' + B + 'padding:5px 10px">كمّل التسجيل</button></div>'; }).join('') +
'<div style="font-size:13px;font-weight:900;margin:6px 0">الدورات اللي ما اندفعت</div>' +
(v.sched.length ? v.sched.slice().reverse().map(function (x) {
return '<div data-sub-period="' + x.ym + '" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;border:1px solid #e2e8f0;border-radius:11px;padding:8px 10px;margin-bottom:6px"><b style="flex:1 1 120px;font-size:12.5px">' + x.ym + ' · ' + money(x.price) + '</b>' + chip(whenTxt(x), tone(x)) +
'<button type="button" data-sub-pay="' + x.ym + '" style="' + B + 'color:#15803d;border-color:#15803d;padding:6px 10px">دفع</button><button type="button" data-sub-skip="' + x.ym + '" style="' + B + 'padding:6px 10px">تخطّي</button></div>';
}).join('') : '<div style="font-size:12px;color:#64748b;font-weight:700">ولا وحدة.</div>') +
Object.keys(s.skips || {}).sort().reverse().map(function (ym) { return '<div style="font-size:12px;color:#64748b;font-weight:700;margin:5px 0">' + ym + ' متخطّاة — ' + esc(s.skips[ym].why) + ' <button type="button" data-sub-unskip="' + ym + '" style="' + B + 'padding:3px 9px;font-size:11.5px">رجّعها</button></div>'; }).join('') +
'<div style="font-size:13px;font-weight:900;margin:14px 0 6px">الدفعات (الأحدث فوق)</div>' +
(rows.length ? '<div style="overflow-x:auto"><table data-gmt-title="دفعات ' + esc(s.name) + '" style="width:100%;border-collapse:collapse;font-size:12px"><thead><tr style="color:#64748b;text-align:right"><th style="padding:5px">الدورة</th><th>التاريخ</th><th>المبلغ</th><th>من وين</th><th></th></tr></thead><tbody>' +
rows.map(function (r) {
var e = r.e, src = /الدافع: ([^·]+)/.exec(String(e.note || ''));
return '<tr data-sub-payrow="' + r.ym + '" style="border-top:1px solid #eef2f7;' + (e.voided ? 'opacity:.55;' : '') + '"><td style="padding:6px 5px;font-weight:800' + (e.voided ? ';text-decoration:line-through' : '') + '">' + r.ym + '</td><td>' + esc(GMTLedger.localYMD(e.created_at)) + '</td><td style="font-weight:900">' + money({ amount: e.amount, currency: e.currency }) + ((/بالأصل ([\d.]+€)/.exec(String(e.note || '')) || [])[1] ? ' <span style="color:#64748b;font-weight:700">(' + /بالأصل ([\d.]+€)/.exec(e.note)[1] + ')</span>' : '') + '</td><td>' + esc(src ? src[1].trim() : '') + '</td><td>' +
(e.voided ? 'ملغاة: ' + esc(e.void_reason || '') : '<button type="button" data-sub-void="' + esc(e.id) + '" style="' + B + 'padding:4px 9px;font-size:11.5px;color:#b91c1c;border-color:#fecaca">إلغاء</button>') + '</td></tr>';
}).join('') + '</tbody></table></div>' : '<div style="font-size:12px;color:#64748b;font-weight:700">لسّا ما في دفعات.</div>') +
'<details style="margin-top:14px;font-size:12px"><summary style="cursor:pointer;font-weight:900">سجلّ التغييرات (' + (s.log || []).length + ')</summary>' + (s.log || []).slice().reverse().map(function (l) { return '<div style="padding:5px 0;border-top:1px solid #f1f5f9;line-height:1.7"><b>' + esc(GMTLedger.localYMD(l.at)) + '</b> · ' + esc(l.by) + ' · ' + esc(l.what) + (l.why ? ' — ' + esc(l.why) : '') + '</div>'; }).join('') + '</details>';
}
function vOf(id) { return LAST && LAST.V.filter(function (v) { return v.s.id === id; })[0]; }
function draw() {
if (!M || !LAST)
return;
var v = OPEN_ID && vOf(OPEN_ID);
if (!v)
OPEN_ID = null;
M.setBody('<div data-subs-body>' + (v ? detailHTML(v, LAST) : listHTML(LAST)) + '</div>');
M.body.scrollTop = 0;
}
function refresh(changedMoney) {
return __awaiter(this, void 0, void 0, function () {
var e_2, _2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 2, , 3]);
return [4, load()];
case 1:
_a.sent();
return [3, 3];
case 2:
e_2 = _a.sent();
if (M)
M.setBody('<div data-subs-body style="padding:20px;text-align:center;font-weight:800;color:#991b1b">ما قدرنا نجيب الاشتراكات: ' + esc(say(e_2)) + '<br><button type="button" data-sub-retry style="' + B + 'margin-top:10px">جرّب كمان مرّة</button></div>');
return [2];
case 3:
draw();
if (!changedMoney) return [3, 8];
_a.label = 4;
case 4:
_a.trys.push([4, 7, , 8]);
if (!(g.GMTSubsHost && GMTSubsHost.changed)) return [3, 6];
return [4, GMTSubsHost.changed()];
case 5:
_a.sent();
_a.label = 6;
case 6: return [3, 8];
case 7:
_2 = _a.sent();
return [3, 8];
case 8:
repaintCards();
return [2];
}
});
});
}
function open(id) {
if (!g.GMTModal || !g.GMTLedger) {
toast('الشاشة لسّا عم تتحمّل — جرّب بعد ثانية', 'err');
return;
}
if (M)
M.close('api');
OPEN_ID = id || null;
M = GMTModal.open({ id: 'gmt-subs', size: 'lg', title: 'الاشتراكات والمصاريف المتكرّرة', body: '<div data-subs-body style="padding:26px;text-align:center;font-weight:800;color:#64748b">عم نجيب القائمة…</div>',
onBack: function () { if (OPEN_ID) {
OPEN_ID = null;
draw();
return true;
} return false; }, onClose: function () { M = null; OPEN_ID = null; } });
M.body.addEventListener('click', onClick);
return refresh();
}
function idFrom(t) { var c = t.closest('[data-sub]'); return c ? c.getAttribute('data-sub') : OPEN_ID; }
function onClick(ev) {
return __awaiter(this, void 0, void 0, function () {
var t, a, id, v, why, e, w, clean, f, err_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
t = ev.target.closest('button');
if (!t)
return [2];
a = function (k) { return t.getAttribute(k); }, id = idFrom(t), v = id && vOf(id);
_a.label = 1;
case 1:
_a.trys.push([1, 29, , 30]);
if (!t.hasAttribute('data-sub-retry')) return [3, 3];
return [4, refresh()];
case 2: return [2, _a.sent()];
case 3:
if (!t.hasAttribute('data-sub-add')) return [3, 5];
return [4, uiForm(null)];
case 4: return [2, _a.sent()];
case 5:
if (t.hasAttribute('data-sub-back')) {
OPEN_ID = null;
return [2, draw()];
}
if (!v)
return [2];
if (t.hasAttribute('data-sub-open')) {
OPEN_ID = id;
return [2, draw()];
}
if (!t.hasAttribute('data-sub-edit')) return [3, 7];
return [4, uiForm(v)];
case 6: return [2, _a.sent()];
case 7:
if (!a('data-sub-pay')) return [3, 9];
return [4, uiPay(v, a('data-sub-pay'))];
case 8: return [2, _a.sent()];
case 9:
if (!a('data-sub-st')) return [3, 11];
return [4, uiState(v, a('data-sub-st'))];
case 10: return [2, _a.sent()];
case 11:
if (!a('data-sub-skip')) return [3, 15];
return [4, GMTAsk.prompt('دورة ' + a('data-sub-skip') + ' ما رح تنطلب منك — وما بيتسجّل أيّ مصروف. ليش؟', { title: 'تخطّي دورة', okText: 'تخطّيها', suggest: ['شهر مجّاني', 'ما تجدّد هالشهر', 'اندفعت بفاتورة شراء'] })];
case 12:
why = _a.sent();
if (why == null)
return [2];
if (!String(why).trim())
return [2, toast('اكتب السبب', 'err')];
return [4, setSkip(id, a('data-sub-skip'), String(why).trim())];
case 13:
_a.sent();
toast('انتخطّت الدورة');
return [4, refresh()];
case 14: return [2, _a.sent()];
case 15:
if (!a('data-sub-unskip')) return [3, 18];
return [4, setSkip(id, a('data-sub-unskip'), null)];
case 16:
_a.sent();
toast('رجعت الدورة');
return [4, refresh()];
case 17: return [2, _a.sent()];
case 18:
if (!a('data-sub-void')) return [3, 24];
e = null;
Object.keys(v.pays).forEach(function (k) { var l = v.pays[k].live; if (l && String(l.id) === a('data-sub-void'))
e = l; });
if (!e)
return [2, refresh()];
return [4, GMTAsk.prompt('إلغاء هالدفعة: المبلغ بيرجع للحساب متل ما كان، والدورة بترجع «ما اندفعت». الدفعة بتضلّ بالسجلّ. ليش؟', { title: 'إلغاء دفعة', okText: 'إلغاء الدفعة', must: true, suggest: ['انسجّلت بالغلط', 'مكرّرة', 'المبلغ غلط', 'انرفضت الدفعة'] })];
case 19:
w = _a.sent();
if (w == null)
return [2];
if (!String(w).trim())
return [2, toast('السبب إجباري', 'err')];
return [4, voidPay(v.s, e, String(w).trim())];
case 20:
clean = _a.sent();
toast(clean ? 'انلغت الدفعة — الدورة بترجع تندفع' : 'انلغت الدفعة بس الضخّ المربوط ضلّ — الغيه من «حركات الصندوق»', clean ? 'ok' : 'err');
if (!/الدافع: دين من/.test(String(e.note || ''))) return [3, 22];
return [4, GMTAsk.alert('هالدفعة كانت من دين. الدين نفسه ضلّ مسجّل — إذا رجّعته سجّله من تبويب الديون.', { title: 'انتبه' })];
case 21:
_a.sent();
_a.label = 22;
case 22: return [4, refresh(true)];
case 23: return [2, _a.sent()];
case 24:
if (!a('data-sub-fix')) return [3, 28];
f = (v.fix || []).filter(function (x) { return String(x.id) === a('data-sub-fix'); })[0];
if (!f) return [3, 26];
return [4, completeMove(f)];
case 25:
_a.sent();
_a.label = 26;
case 26:
toast('اكتمل التسجيل');
return [4, refresh(true)];
case 27: return [2, _a.sent()];
case 28: return [3, 30];
case 29:
err_1 = _a.sent();
toast('ما زبط: ' + say(err_1), 'err');
return [3, 30];
case 30: return [2];
}
});
});
}
function uiState(v, st) {
return __awaiter(this, void 0, void 0, function () {
var n, tail, why, U, last, was, _a;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
n = v.now.length, tail = n ? '\nفي ' + n + ' دورة حان موعدها وما اندفعت — بتضلّ تبيّن لحتى تدفعها أو تتخطّاها.' : '', why = '', U = g.GMTUndoCore && GMTUndoCore.offer ? GMTUndoCore : null;
last = (v.s.states || []).filter(function (x) { return x && String(x.at) <= today(); }).pop(), was = stateAt(v.s, today());
if (!(st === 'active')) return [3, 3];
_a = !U;
if (!_a) return [3, 2];
return [4, GMTAsk.confirm('«' + v.s.name + '» بيرجع يذكّرك من دورته الجاية. الدورات اللي مرقت وهو واقف ما بتنطلب.', { title: 'تشغيل الاشتراك', okText: 'رجّعه' })];
case 1:
_a = !(_b.sent());
_b.label = 2;
case 2:
if (_a)
return [2];
return [3, 5];
case 3: return [4, GMTAsk.prompt((st === 'paused' ? 'ما رح يذكّرك فيه لحتى ترجّعه.' : 'ما رح تنطلب دورات جديدة. الدفعات القديمة بتضلّ متل ما هي.') + tail + '\nليش؟', { title: st === 'paused' ? 'توقيف مؤقّت' : 'إلغاء الاشتراك', okText: st === 'paused' ? 'وقّفه' : 'الغيه', must: true, suggest: st === 'paused' ? ['ما عم نستعمله هلّق', 'نرجعله بعدين', 'السعر غالي'] : ['ما عاد نستعمله', 'لقينا بديل', 'السعر غالي', 'انسجّل بالغلط'] })];
case 4:
why = _b.sent();
if (why == null)
return [2];
if (!String(why).trim())
return [2, toast('السبب إجباري', 'err')];
_b.label = 5;
case 5: return [4, setState(v.s.id, st, String(why).trim())];
case 6:
_b.sent();
if (st === 'active' && U && was !== 'active')
U.offer('subs', { label: '«' + v.s.name + '» رجع يذكّرك من دورته الجاية', undo: function () {
return __awaiter(this, void 0, void 0, function () { return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, setState(v.s.id, was, (last && last.why) || '')];
case 1:
_a.sent();
return [4, refresh()];
case 2:
_a.sent();
return [2];
}
}); });
} });
else
toast('صار ' + ST[st]);
return [4, refresh()];
case 7:
_b.sent();
return [2];
}
});
});
}
function uiForm(v) {
return __awaiter(this, void 0, void 0, function () {
var s, day, paid, pr, parse, okDate, fields, lastStart, x, twin, _a, ch;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
s = v && v.s, day = today(), paid = v && Object.keys(v.pays).some(function (k) { return v.pays[k].live; }), pr = s ? priceAt(s, nextFrom(s, day)) : { amount: '', currency: 'usd' };
parse = function (x) {
return { name: String(x.name || '').trim(), amount: r2(parseFloat(x.amount)), currency: CUR[x.currency] || 'usd', cycle: paid ? s.cycle : (x.cycle === 'year' ? 'year' : 'month'), start: paid ? s.start : String(x.start || ''), day: parseInt(x.day, 10), payer: x.payer === 'box' ? 'box' : 'pocket' };
};
okDate = function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d)); };
fields = [{ k: 'name', label: 'اسم الاشتراك', value: s ? s.name : '', placeholder: 'استضافة الموقع' }, { k: 'amount', label: 'المبلغ كلّ دورة', type: 'number', value: pr.amount, dir: 'ltr', attrs: { min: '0', step: '0.01', inputmode: 'decimal' } },
{ k: 'currency', label: 'العملة', options: [{ v: 'usd', t: 'دولار' }, { v: 'eur', t: 'يورو (بينحسب على سعر يوم الدفع)' }, { v: 'syp', t: 'ليرة سورية' }], value: pr.currency }];
if (!paid)
fields.push({ k: 'cycle', label: 'بيتكرّر', options: [{ v: 'month', t: 'كلّ شهر' }, { v: 'year', t: 'كلّ سنة' }], value: s ? s.cycle : 'month' }, { k: 'start', label: 'من تاريخ', type: 'date', value: s ? s.start : day });
fields.push({ k: 'day', label: 'يوم الاستحقاق (1–31)', type: 'number', value: s ? s.day : +day.slice(8), dir: 'ltr', attrs: { min: '1', max: '31', step: '1', inputmode: 'numeric' } }, { k: 'payer', label: 'مين بيدفعه عادةً؟', options: [{ v: 'pocket', t: 'من جيبي (بيصير مستحقّ إلي)' }, { v: 'box', t: 'من الصندوق' }], value: s ? s.payer : 'pocket' });
lastStart = s ? s.start : day;
return [4, GMTAsk.form(s ? (paid ? 'التكرار وتاريخ البداية ما بيتغيّروا لأنّ في دفعات مسجّلة — إذا تغيّر النظام كلّه الغي هاد واعمل واحد جديد.' : 'عدّل اللي بدّك ياه.') : 'هاد تذكير بس — ما بينقص شي من الصندوق لحتى تدفع الدورة.', {
title: s ? 'تعديل اشتراك' : 'اشتراك جديد', okText: s ? 'احفظ' : 'ضيفه', fields: fields,
live: function (r, fs) {
if (!paid && r.start !== lastStart && okDate(r.start)) {
var df = fs.filter(function (f) { return f.k === 'day'; })[0];
if (+r.day === +lastStart.slice(8)) {
df.el.value = +r.start.slice(8);
r.day = df.el.value;
}
lastStart = r.start;
}
var n = parse(r);
if (!okDate(n.start) || !(n.day >= 1 && n.day <= 31))
return '';
var tmp = Object.assign({}, s || {}, n, { prices: [{ from: '0000-01', amount: n.amount, currency: n.currency }] }), late = schedule(tmp, v ? v.pays : {}, day).filter(function (z) { return z.state === 'late'; }).length, nf = nextFrom(tmp, day), t = [];
if (!s)
t.push('أوّل دورة: ' + dueOf(tmp, firstPeriod(tmp)));
if (n.day > 28)
t.push('بالشهر القصير الموعد آخر يوم فيه.');
if (s && n.amount > 0 && (n.amount !== pr.amount || n.currency !== pr.currency))
t.push('السعر الجديد من دورة ' + nf + ' (' + dueOf(tmp, nf) + ') — اللي قبلها ما بيتغيّر.');
if (late)
t.push(late + ' دورة قديمة رح تطلع متأخّرة — إذا ما بدّك ياها خلّي البداية من اليوم.');
return { text: t.join('\n'), warn: !!late };
},
submit: function (r) {
var n = parse(r);
if (!n.name)
return { error: 'اكتب اسم الاشتراك', field: 'name' };
if (!(n.amount > 0))
return { error: 'اكتب مبلغ أكبر من صفر', field: 'amount' };
if (!okDate(n.start))
return { error: 'التاريخ مو صحيح', field: 'start' };
if (!(n.day >= 1 && n.day <= 31))
return { error: 'اليوم من 1 لـ31', field: 'day' };
return { result: n };
}
})];
case 1:
x = _b.sent();
if (!x)
return [2];
twin = LAST.V.filter(function (o) { return o.state !== 'cancelled' && (!s || o.s.id !== s.id) && norm(o.s.name) === norm(x.name); })[0];
_a = twin;
if (!_a) return [3, 3];
return [4, GMTAsk.confirm('في اشتراك بنفس الاسم «' + twin.s.name + '». بدّك تكمّل؟', { title: 'اسم مكرّر', okText: 'كمّل' })];
case 2:
_a = !(_b.sent());
_b.label = 3;
case 3:
if (_a)
return [2];
if (!s) return [3, 5];
return [4, editSub(s.id, x, !paid)];
case 4:
ch = _b.sent();
toast(ch.length ? 'انحفظ التعديل' : 'ما تغيّر شي');
return [3, 7];
case 5: return [4, addSub(x)];
case 6:
_b.sent();
toast('انضاف الاشتراك');
_b.label = 7;
case 7: return [4, refresh()];
case 8:
_b.sent();
return [2];
}
});
});
}
function uiPay(v, ym) {
return __awaiter(this, void 0, void 0, function () {
var s, day, pr, amtUsd, since, recent, sim, _a, eur, syp, parse, fields, x, sr, R;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
s = v.s, day = today(), pr = priceAt(s, ym);
if (!(pr.currency === 'eur')) return [3, 2];
return [4, eurLoad()];
case 1:
_b.sent();
_b.label = 2;
case 2:
amtUsd = r2(usd(pr));
if (!g.GMTPoPay || !GMTPoPay.srcApply)
return [2, toast('نافذة الدفع ما انحمّلت — حدّث الصفحة', 'err')];
since = new Date(Date.parse(day + 'T00:00:00Z') - (s.cycle === 'year' ? 335 : 32) * 864e5).toISOString();
return [4, req('GET', 'gmt_expenses?created_at=gte.' + q(since) + '&' + COLS + '&order=created_at.desc&limit=1000')];
case 3:
recent = _b.sent(), sim = similar(recent, s, amtUsd, day);
_a = sim.length;
if (!_a) return [3, 5];
return [4, GMTAsk.confirm('في مصروف مسجّل بيشبه هالدفعة:\n' + sim.slice(0, 3).map(function (e) { return '• ' + (e.title || 'مصروف') + ' — ' + money({ amount: e.amount, currency: e.currency }) + ' — ' + GMTLedger.localYMD(e.created_at); }).join('\n') + '\n\nإذا هو نفسه لا تسجّله مرّتين (بتقدر «تتخطّى» الدورة). بدّك تكمّل؟', { title: 'ممكن تكون مسجّلة', danger: true, okText: 'كمّل الدفع', cancelText: 'رجوع' })];
case 4:
_a = !(_b.sent());
_b.label = 5;
case 5:
if (_a)
return [2];
eur = pr.currency === 'eur', syp = pr.currency === 'syp' || eur, parse = function (r) { return { amount: r2(parseFloat(r.amount)), currency: pr.currency, rate: syp ? num(r.rate) : null, date: String(r.date || ''), src: r.src === 'box' ? 'box' : 'owner', lender: '', note: String(r.note || '').replace(/[\[\]]/g, ' ').trim() }; };
fields = [{ k: 'amount', label: 'المبلغ ' + (eur ? '€' : syp ? 'ل.س' : '$'), type: 'number', value: pr.amount, dir: 'ltr', attrs: { min: '0', step: '0.01', inputmode: 'decimal' } }];
if (eur)
fields.push({ k: 'rate', label: 'سعر اليورو يوم الدفع (كم دولار)', type: 'number', value: EUR || '', dir: 'ltr', attrs: { min: '0.5', max: '3', step: '0.0001', inputmode: 'decimal' } });
else if (syp)
fields.push({ k: 'rate', label: 'سعر الصرف (ليرة لكلّ دولار)', type: 'number', value: rate(), dir: 'ltr' });
fields.push({ k: 'date', label: 'تاريخ الدفع', type: 'date', value: day, attrs: { max: day } }, { k: 'src', label: 'من وين اندفعت؟', options: [{ v: 'owner', t: 'من جيبي' }, { v: 'box', t: 'من الصندوق' }], value: s.payer === 'box' ? 'box' : 'owner' }, { k: 'note', label: 'ملاحظة (اختياري)', value: '' });
return [4, GMTAsk.form('«' + s.name + '» — دورة ' + ym + ' (موعدها ' + dueOf(s, ym) + ')', {
title: 'دفع اشتراك', okText: 'سجّل الدفعة', fields: fields,
live: function (r) {
var n = parse(r);
if (!(n.amount > 0) || (syp && !(n.rate > 0)) || !/^\d{4}-\d{2}-\d{2}$/.test(n.date))
return 'شو بيصير؟ عبّي المبلغ والتاريخ.';
var H = g.GMTSubsHost, end = (eur ? '\n' + money(n) + ' = ' + r2(usd(n)).toFixed(2) + '$' + (n.date < day ? ' — تأكّد إنّ السعر سعر يوم ' + n.date + ' مو سعر اليوم.' : '') : '') + '\nبينحسب مصروف اشتراك على الشركة.';
if (!H || !H.whatIf)
return 'شو بيصير؟ ' + (n.src === 'owner' ? 'الصندوق ما بيتغيّر، والمبلغ بيصير مستحقّ إلك.' : 'المبلغ بينقص من الصندوق.') + end;
var e = buildRow(s, ym, n, 0), w = H.whatIf({ expense: e, move: n.src === 'owner' ? { kind: 'owner_in', amount: r2(rowUsd(e)), box: 'admin', at: n.date, ref: 'exp:' + e.id } : null });
return { text: 'شو بيصير؟\n' + H.text(w) + end + (w.short && n.src === 'box' ? '\n⚠️ الصندوق ما بيكفّي — بعد «سجّل» منسألك من وين المصاري.' : ''), warn: w.short && n.src === 'box' };
},
submit: function (r) {
var n = parse(r);
if (!(n.amount > 0))
return { error: 'اكتب مبلغ أكبر من صفر', field: 'amount' };
if (syp && !(n.rate > 0))
return { error: eur ? 'اكتب سعر اليورو' : 'اكتب سعر الصرف', field: 'rate' };
if (eur && (n.rate < 0.5 || n.rate > 3))
return { error: 'سعر اليورو مو منطقي (متلاً 1.17)', field: 'rate' };
if (!/^\d{4}-\d{2}-\d{2}$/.test(n.date) || n.date > day)
return { error: 'التاريخ لازم يكون اليوم أو قبل', field: 'date' };
return { result: n };
}
})];
case 6:
x = _b.sent();
if (!x)
return [2];
if (!(x.src === 'box')) return [3, 8];
return [4, GMTPoPay.askSrcIfShort(r2(usd(x)))];
case 7:
sr = _b.sent();
if (!sr)
return [2];
x.src = sr.src;
x.lender = sr.lender;
_b.label = 8;
case 8: return [4, pay(s, ym, x)];
case 9:
R = _b.sent();
toast(R.dup ? 'هالدورة مدفوعة من قبل — ما انسجّل شي تاني' : R.moveErr ? 'الدفعة انسجّلت بس ' + (x.src === 'loan' ? 'الدين ما انكتب — سجّله من تبويب الديون: ' : 'الضخّ ما انكتب — افتح التفاصيل واضغط «كمّل التسجيل»: ') + say(R.moveErr) : 'انسجّلت الدفعة', R.dup || R.moveErr ? 'err' : 'ok');
return [4, refresh(true)];
case 10:
_b.sent();
return [2];
}
});
});
}
var CARDS = [];
function cardInto(el) {
var D = LAST;
if (!D)
return;
var T = D.T, L = [];
D.V.forEach(function (v) { v.sched.forEach(function (x) { if (x.remind)
L.push({ v: v, x: x }); }); });
L.sort(function (a, b) { return a.x.due.localeCompare(b.x.due); });
el.innerHTML = '<div data-subs-card style="background:#fff;border:1.5px solid ' + (T.lateN ? '#fecaca' : '#e2e8f0') + ';border-radius:16px;padding:13px 15px;margin-bottom:16px">' +
'<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><div><div style="font-size:13px;font-weight:900;color:#0f172a">🔁 الاشتراكات والمصاريف المتكرّرة</div>' +
'<div style="font-size:11px;color:#64748b;font-weight:700;margin-top:2px">' + (D.V.length ? 'متوقّع ' + T.monthly.toFixed(2) + '$ بالشهر' + (T.noEur ? ' (بلا اليورو: ما في سعر هلّق)' : '') + ' · اندفع هالسنة ' + T.year.toFixed(2) + '$' : 'ضيف اشتراكاتك ومنذكّرك قبل الموعد بـ3 أيام.') + '</div></div>' +
'<button type="button" data-subs-go style="' + B + '">' + (D.V.length ? 'فتح القائمة' : 'ضيف اشتراك') + '</button></div>' +
L.slice(0, 5).map(function (o) { return '<div data-subs-remind="' + esc(o.v.s.id) + ':' + o.x.ym + '" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;border-top:1px solid #f1f5f9;padding-top:8px;margin-top:8px"><b style="flex:1 1 110px;font-size:12.5px;overflow-wrap:anywhere">' + esc(o.v.s.name) + ' · ' + money(o.x.price) + '</b>' + chip(whenTxt(o.x), tone(o.x)) + '<button type="button" data-subs-pay="' + esc(o.v.s.id) + '" data-ym="' + o.x.ym + '" style="' + B + 'padding:6px 11px;color:#15803d;border-color:#15803d">دفع</button></div>'; }).join('') +
(L.length > 5 ? '<div style="font-size:11px;color:#64748b;font-weight:800;margin-top:7px">و' + (L.length - 5) + ' كمان بالقائمة.</div>' : '') + '</div>';
el.querySelector('[data-subs-go]').onclick = function () { open(); };
[].forEach.call(el.querySelectorAll('[data-subs-pay]'), function (b) { b.onclick = function () {
return __awaiter(this, void 0, void 0, function () { var v, e_3; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
b.disabled = true;
_a.label = 1;
case 1:
_a.trys.push([1, 4, , 5]);
v = vOf(b.getAttribute('data-subs-pay'));
if (!v) return [3, 3];
return [4, uiPay(v, b.getAttribute('data-ym'))];
case 2:
_a.sent();
_a.label = 3;
case 3: return [3, 5];
case 4:
e_3 = _a.sent();
toast('ما زبط: ' + say(e_3), 'err');
return [3, 5];
case 5:
b.disabled = false;
return [2];
}
}); });
}; });
}
function repaintCards() { CARDS = CARDS.filter(function (el) { return document.contains(el); }); CARDS.forEach(cardInto); }
function paintCard(el) {
return __awaiter(this, void 0, void 0, function () {
var e_4;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!el)
return [2];
if (CARDS.indexOf(el) < 0)
CARDS.push(el);
if (LAST)
cardInto(el);
if (LAST && Date.now() - LAST.at < 60000 && LAST.day === today())
return [2];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, load()];
case 2:
_a.sent();
repaintCards();
if (M)
draw();
return [3, 4];
case 3:
e_4 = _a.sent();
if (!LAST)
el.innerHTML = '<div style="background:#fff;border:1.5px solid #e2e8f0;border-radius:16px;padding:12px 15px;margin-bottom:16px;font-size:12px;font-weight:800;color:#991b1b">الاشتراكات: ما قدرنا نقراها هلّق (' + esc(say(e_4)) + ')</div>';
return [3, 4];
case 4: return [2];
}
});
});
}
g.GMTSubs = { KEY: KEY, open: open, paintCard: paintCard, dueNow: dueNow, load: load, refresh: refresh, pay: pay, voidPay: voidPay, addSub: addSub, editSub: editSub, setState: setState, setSkip: setSkip, mutate: mutate, needsMove: needsMove,
dueOf: dueOf, schedule: schedule, priceAt: priceAt, stateAt: stateAt, firstPeriod: firstPeriod, nextFrom: nextFrom, view: view, totals: totals, parsePays: parsePays, similar: similar, buildRow: buildRow };
if (typeof module !== 'undefined' && module.exports)
module.exports = g.GMTSubs;
})(typeof window !== 'undefined' ? window : globalThis);
