(function (global) {
'use strict';
var P = global.GMTPrint;
if (!P || P.queue)
return;
var LS = 'gmt_print_q_v1', RLS = 'gmt_print_roll_v1', MAX = 250, KEEP_IMG = 25, IMG_MAX = 60000, BEAT = 15000, SAME_MS = 120000;
var TAB = Math.random().toString(36).slice(2, 8), live = {}, stop = {};
var now = function () { return new Date().toISOString(); };
var ST = { queued: 'منتظرة', printing: 'عم تنبعت', paused: 'موقوفة', sent: 'انبعتت للطابعة', done: 'طلعت عالورق', failed: 'فشلت', interrupted: 'انقطعت — بدها قرارك', cancelled: 'ملغاة' };
var DEV = '';
try {
DEV = global.localStorage.getItem('gmt_print_dev') || '';
if (!DEV) {
DEV = Math.random().toString(36).slice(2, 10);
global.localStorage.setItem('gmt_print_dev', DEV);
}
}
catch (_) {
DEV = TAB;
}
function read(k, d) { try {
return JSON.parse(global.localStorage.getItem(k) || 'null') || d;
}
catch (_) {
return d;
} }
function write(k, v) { try {
global.localStorage.setItem(k, JSON.stringify(v));
return true;
}
catch (_) {
return false;
} }
var memL = null;
function all() { return memL || read(LS, []); }
function store(L) {
try {
if (!global.localStorage.getItem('gmt_print_dev'))
global.localStorage.setItem('gmt_print_dev', DEV);
}
catch (_) { }
var im = 0;
L.forEach(function (j) { if (j.img) {
im++;
if (im > KEEP_IMG)
j.img = null;
} });
if (L.length > MAX) {
var keep = 0;
L = L.filter(function (j) { var open = ['queued', 'paused', 'failed', 'interrupted', 'printing'].indexOf(j.st) >= 0; if (open)
return true; keep++; return keep <= MAX; });
}
memL = null;
if (!write(LS, L)) {
L.forEach(function (j) { j.img = null; });
if (!write(LS, L))
memL = L;
}
try {
global.dispatchEvent(new CustomEvent('gmt-print-queue'));
}
catch (_) { }
}
function stale(j) { return Date.now() - (j.beat || 0) >= (j.dev && j.dev !== DEV ? 180000 : BEAT); }
function get(id) { return all().filter(function (j) { return j.id === id; })[0] || null; }
function patch(id, p) { var L = all(), j = null; L.forEach(function (x) { if (x.id === id) {
Object.assign(x, p, { u: Date.now() });
j = x;
} }); if (j) {
store(L);
cloud.soon(!!p.beat && p.sent != null);
} return j; }
function who() { try {
var R = global.GMTRole, an = R && R.isAdmin && R.isAdmin() ? R.name() : '';
if (an)
return { by: an, br: '' };
}
catch (_) { } try {
var s = JSON.parse(global.localStorage.getItem('gmt_session') || 'null') || {};
return { by: s.display_name || s.username || global.localStorage.getItem('gmt_operator_name') || '', br: s.branch_name || s.branch_key || '' };
}
catch (_) {
return { by: '', br: '' };
} }
function hash(t) { var h = 0; for (var i = 0; i < t.length; i++)
h = (h * 31 + t.charCodeAt(i)) | 0; return Math.abs(h).toString(36); }
function flat(items) { var o = []; (items || []).forEach(function (it) { for (var k = 0; k < Math.max(0, Math.round(Number(it.qty) || 0)); k++)
o.push(it); }); return o; }
function sigOf(spec) { return hash((spec.kind || '') + '|' + (spec.items || []).map(function (i) { return [i.grp == null ? '' : i.grp, i.barcode, i.qty].concat(i.data ? [JSON.stringify(i.data)] : []).join(':'); }).join(';') + '|' + (spec.cfg ? spec.cfg.w + 'x' + spec.cfg.h + (spec.cfg.tpl ? '#' + spec.cfg.tpl + 'v' + spec.cfg.tplV : '') + (spec.cfg.lay ? '@' + JSON.stringify(spec.cfg.lay) : '') + (spec.cfg.name === false ? '-n' : '') + (spec.cfg.code === false ? '-k' : '') + (spec.cfg.two ? '-2' : '') + (spec.cfg.strip ? '-s' : '') : '')); }
var PUB = { price: 1, model: 1, sku: 1, branch: 1 }, KEEP = 60, DAYS = 14, chain = Promise.resolve(), tm = 0, last = 0;
function acct() {
try {
var R = global.GMTRole, n = R && R.isAdmin && R.isAdmin() ? R.name() : '';
if (n)
return 'a_' + hash('adm|' + String(n).trim());
}
catch (_) { }
try {
var s = JSON.parse(global.localStorage.getItem('gmt_session') || 'null');
if (s && s.id != null)
return 's_' + hash('stf|' + s.id);
}
catch (_) { }
return '';
}
function uOf(j) { return j.u || Date.parse(j.end || j.at) || 0; }
function slim(j) {
var c = Object.assign({}, j);
delete c.tab;
if (c.img) {
c.img = null;
c.imgAt = 1;
}
if ((c.items || []).some(function (i) { return i.data && Object.keys(i.data).some(function (k) { return i.data[k] && !PUB[k]; }); })) {
c.items = [];
c.priv = 1;
}
c.u = uOf(j);
return c;
}
var OPEN = ['queued', 'paused', 'failed', 'interrupted', 'printing'];
function goneMap(add) { var g = read(LS + '_gone', {}), t = Date.now(); if (add)
g = Object.assign(g, add); Object.keys(g).forEach(function (k) { if (t - g[k] > DAYS * 864e5)
delete g[k]; }); if (add)
write(LS + '_gone', g); return g; }
var cloud = {
st: '', key: function () { var a = acct(); return a ? 'print_jobs_' + a : ''; },
soon: function (slow) { if (!cloud.key())
return; if (slow && Date.now() - last < 10000)
return; clearTimeout(tm); tm = setTimeout(function () { cloud.sync(true); }, 400); },
gone: function (id) { var a = {}; a[id] = Date.now(); goneMap(a); cloud.soon(); },
pull: function () { return cloud.sync(false); },
sync: function (mine) { var go = function () { return cloud.go(mine); }; return (chain = chain.then(go, go)); },
go: function (mine) {
return __awaiter(this, void 0, void 0, function () {
var D, key, H, r, v, g, L, by, ch, n0, me, t, mineL, n, up, sig, dirty, w, e_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
D = global.GMT_DB && global.GMT_DB.MAIN, key = cloud.key();
if (!D || !D.url || !key)
return [2, false];
H = { apikey: D.key, Authorization: 'Bearer ' + D.key };
_a.label = 1;
case 1:
_a.trys.push([1, 6, , 7]);
return [4, global.fetch(D.url + '/rest/v1/gmt_settings?key=eq.' + key + '&select=value', { headers: H })];
case 2:
r = _a.sent();
if (!r.ok)
throw new Error('HTTP ' + r.status);
return [4, r.json()];
case 3:
v = ((_a.sent())[0] || {}).value;
if (typeof v === 'string') {
try {
v = JSON.parse(v);
}
catch (_) {
v = null;
}
}
v = v && v.jobs ? v : { jobs: [], gone: {} };
if (key !== cloud.key())
return [2, false];
g = goneMap(v.gone || {}), L = all(), by = {}, ch = 0;
L.forEach(function (j) { by[j.id] = j; });
v.jobs.forEach(function (x) {
if (!x || !x.id || g[x.id])
return;
var m = by[x.id];
if (!m) {
L.push(Object.assign({}, x, { acc: key }));
ch++;
return;
}
if ((x.u || 0) > uOf(m) && live[x.id] !== 1) {
var img = m.img, it = m.items;
Object.assign(m, x);
if (img)
m.img = img;
if (x.priv && it && it.length)
m.items = it;
m.acc = key;
ch++;
}
});
n0 = L.length;
L = L.filter(function (j) { return !g[j.id] || live[j.id]; });
if (n0 !== L.length)
ch++;
if (ch) {
L.sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); });
store(L);
}
me = nameOf(), t = Date.now(), mineL = L.filter(function (j) { return j.acc ? j.acc === key : (j.by || '') === me || (j.dev === DEV && !j.by); }), n = 0;
up = mineL.filter(function (j) { if (OPEN.indexOf(j.st) >= 0)
return t - uOf(j) < 90 * 864e5; return t - uOf(j) < DAYS * 864e5 && ++n <= KEEP; }).slice(0, 150).map(slim);
sig = function (l) { return l.map(function (j) { return j.id + ':' + uOf(j); }).sort().join(','); }, dirty = sig(up) !== sig(v.jobs) || Object.keys(g).sort().join() !== Object.keys(v.gone || {}).sort().join();
if (!dirty) return [3, 5];
return [4, global.fetch(D.url + '/rest/v1/gmt_settings?on_conflict=key', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, H), body: JSON.stringify({ key: key, value: JSON.stringify({ v: 1, at: now(), jobs: up, gone: g }) }) })];
case 4:
w = _a.sent();
if (!w.ok)
throw new Error('HTTP ' + w.status);
last = Date.now();
_a.label = 5;
case 5:
cloud.st = 'ok';
return [2, !!ch];
case 6:
e_1 = _a.sent();
cloud.st = 'off';
return [2, false];
case 7: return [2];
}
});
});
}
};
function nameOf() { try {
var R = global.GMTRole;
if (R && R.isAdmin && R.isAdmin() && R.name())
return R.name();
}
catch (_) { } return who().by; }
function add(spec) {
spec = spec || {};
var A = P.active(), w = who(), items = (spec.items || []).map(function (i) { return { grp: i.grp, gl: i.gl || undefined, data: i.data || undefined, name: i.name || '', barcode: String(i.barcode || '').trim(), qty: Math.max(0, Math.round(Number(i.qty) || 0)) }; }).filter(function (i) { return i.qty > 0 && i.barcode; });
var j = { id: spec.id || ('pj_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), kind: spec.kind || 'label', title: spec.title || titleOf(items), ref: spec.ref || '', by: w.by, br: w.br, at: now(), st: 'queued', sig: sigOf({ kind: spec.kind || 'label', items: items, cfg: spec.cfg }),
items: items, cfg: spec.cfg ? { w: spec.cfg.w, h: spec.cfg.h, dens: spec.cfg.dens, speed: spec.cfg.speed, name: spec.cfg.name, code: spec.cfg.code, strip: !!spec.cfg.strip, two: !!spec.cfg.two && !spec.cfg.strip, sep: spec.cfg.sep !== false && !spec.cfg.strip, lay: spec.cfg.lay || undefined, pairMm: spec.cfg.pairMm, cut: spec.cfg.cut, ggapMm: spec.cfg.ggapMm, gapMm: spec.cfg.gapMm, maxMm: spec.cfg.maxMm, paper: spec.cfg.paper, offX: spec.cfg.offX, offY: spec.cfg.offY, tpl: spec.cfg.tpl || '', tplV: spec.cfg.tplV || 0, tplN: spec.cfg.tplN || '', rollN: spec.cfg.rollN || 0 } : null,
total: flat(items).length, sent: 0, tries: 0, err: '', pid: A.printer && A.printer.id || '', pn: A.printer && A.printer.name || '', mid: A.media && A.media.id || '', mn: A.media ? A.media.w + '×' + A.media.h : '', reprintOf: spec.reprintOf || '' };
if (!j.total)
throw new Error('لا ملصقات للطباعة');
var L = all();
if (L.some(function (x) { return x.id === j.id; }))
return get(j.id);
j.u = Date.now();
j.dev = DEV;
L.unshift(j);
store(L);
cloud.soon();
return j;
}
function titleOf(items) { if (!items.length)
return 'ملصقات'; var g = {}; items.forEach(function (i) { if (i.grp != null && i.grp !== '')
g[i.grp] = 1; }); g = Object.keys(g); if (g.length)
return g.slice(0, 2).join(' · ') + (g.length > 2 ? ' +' + (g.length - 2) : ''); return items[0].name + (items.length > 1 ? ' +' + (items.length - 1) + ' صنف' : ''); }
function recentSame(spec) { var s = sigOf({ kind: spec.kind || 'label', items: spec.items, cfg: spec.cfg }), t = Date.now(); return all().filter(function (j) { return j.sig === s && (j.st === 'sent' || j.st === 'done') && t - Date.parse(j.end || j.at) < SAME_MS; })[0] || null; }
function run(id, o) {
return __awaiter(this, void 0, void 0, function () {
var j, PM, other, from, base, rest, skip, grpN, prevGrp, F, phys, why, cur, e_2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
o = o || {};
j = get(id);
if (!j)
throw new Error('المهمّة غير موجودة');
if (live[id] || (j.st === 'printing' && !stale(j)))
return [2, { ok: false, busy: true, job: j }];
if (j.st === 'sent' || j.st === 'done')
return [2, { ok: false, already: true, job: j }];
if (!j.items || !j.items.length)
throw new Error('هالمهمّة ما بتنكمّل من هون — أعد طباعتها من مكانها');
PM = global.GMTPhomemo;
if (!PM || !PM.printItems)
throw new Error('محرّك الطابعة غير محمَّل');
other = function () { return PM._S && PM._S.own ? { ok: false, busy: true, other: true, error: PM.BUSYMSG, job: get(id) || j } : null; };
if (other())
return [2, other()];
live[id] = 2;
return [4, Promise.race([cloud.pull(), new Promise(function (r) { setTimeout(r, 1500); })]).catch(function () { })];
case 1:
_a.sent();
j = get(id) || j;
if (j.st === 'sent' || j.st === 'done' || (j.st === 'printing' && !stale(j))) {
delete live[id];
return [2, j.st === 'printing' ? { ok: false, busy: true, job: j } : { ok: false, already: true, job: j }];
}
if (other()) {
delete live[id];
return [2, other()];
}
live[id] = 1;
stop[id] = stop[id] || '';
from = j.sent, base = from;
patch(id, { st: 'printing', start: j.start || now(), beat: Date.now(), tab: TAB, dev: DEV, tries: (j.tries || 0) + 1, err: '' });
rest = [], skip = from, grpN = {}, prevGrp = null, F = flat(j.items);
F.forEach(function (x) { var g = x.grp == null ? '' : String(x.grp); grpN[g] = (grpN[g] || 0) + 1; });
if (from > 0 && F[from - 1])
prevGrp = F[from - 1].grp;
phys = { n: 0 };
F.forEach(function (it) { if (skip > 0) {
skip--;
return;
} rest.push(Object.assign({}, it, { qty: 1 })); });
_a.label = 2;
case 2:
_a.trys.push([2, 4, 5, 6]);
return [4, PM.printItems(rest, Object.assign({}, j.cfg || {}, { phys: phys, grpN: grpN, prevGrp: prevGrp, shouldStop: function () { if (!stop[id] && o.max > 0 && phys.n >= o.max)
stop[id] = 'roll'; return stop[id]; } }), function (n) {
var s = base + n;
patch(id, { sent: s, beat: Date.now() });
if (o.onProgress)
o.onProgress(s, j.total);
})];
case 3:
_a.sent();
why = stop[id], cur = get(id);
if (why && cur.sent < cur.total) {
finish(id, why === 'cancel' ? 'cancelled' : 'paused', '', from, phys.n);
return [2, { ok: false, stopped: why, job: get(id) }];
}
finish(id, 'sent', '', from, phys.n);
return [2, { ok: true, job: get(id) }];
case 4:
e_2 = _a.sent();
finish(id, 'failed', e_2 && e_2.message || String(e_2), from, phys.n);
return [2, { ok: false, error: e_2 && e_2.message || String(e_2), job: get(id) }];
case 5:
delete live[id];
delete stop[id];
return [7];
case 6: return [2];
}
});
});
}
function finish(id, st, err, from, used) {
var j = patch(id, { st: st, err: err || '', end: now(), beat: 0 });
if (!j)
return;
roll.use(j.mid, used || Math.max(0, j.sent - from), j.cfg, st === 'failed' ? 1 : 0);
var one = (j.items || []).length === 1 ? j.items[0] : null;
P.log({ op: 'print-labels', kind: 'barcode', link: global.GMTPhomemo && GMTPhomemo.linkInfo ? GMTPhomemo.linkInfo() : '', job: id, printerId: j.pid, mediaId: j.mid, ok: st !== 'failed', count: j.sent, ref: one ? one.barcode : '', title: (j.reprintOf ? '🔁 إعادة · ' : '') + j.title + (j.cfg && j.cfg.tplN ? ' · قالب ' + j.cfg.tplN + ' ن' + j.cfg.tplV : ''), reason: err ? err + (st === 'failed' && global.GMTPhomemo && global.GMTPhomemo._S.lastRaw ? ' ⟨' + String(global.GMTPhomemo._S.lastRaw).slice(0, 120) + '⟩' : '') : '', result: j.sent + ' من ' + j.total + ' ملصق أُرسل للطابعة' + (st === 'failed' ? ' — ما أُعيد إرسال شي تلقائياً' : '') });
}
function back(id, n) { var j = get(id); if (!j || live[id] || ['paused', 'failed', 'interrupted'].indexOf(j.st) < 0)
return j; return patch(id, { sent: Math.max(0, j.sent - Math.max(0, Math.round(Number(n) || 0))) }); }
function pause(id) { if (live[id]) {
stop[id] = 'pause';
return true;
} var j = get(id); if (j && j.st === 'queued') {
patch(id, { st: 'paused' });
return true;
} return false; }
function cancel(id) { if (live[id]) {
stop[id] = 'cancel';
return true;
} var j = get(id); if (j && ['queued', 'paused', 'failed', 'interrupted'].indexOf(j.st) >= 0) {
patch(id, { st: 'cancelled', end: now() });
return true;
} return false; }
function putBack(j) { j = Object.assign({}, j, { id: 'pj_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), u: Date.now() }); var L = all(); L.push(j); L.sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); }); store(L); cloud.soon(); return j; }
function remove(id) { var j = get(id); if (!j || live[id] || j.sent > 0 || ['queued', 'paused', 'cancelled', 'failed', 'interrupted'].indexOf(j.st) < 0)
return false; store(all().filter(function (x) { return x.id !== id; })); cloud.gone(id); return true; }
function confirm(id, ok, from) {
var j = get(id);
if (!j || ['sent', 'done'].indexOf(j.st) < 0)
return null;
if (ok)
return patch(id, { st: 'done', okAt: now() });
var f = Math.max(0, Math.min(j.total - 1, (Number(from) || 1) - 1));
return patch(id, { st: 'failed', sent: j.items && j.items.length ? f : 0, err: 'ما طلع عالورق من الملصق ' + (f + 1) });
}
function reprint(id) {
var j = get(id);
if (!j)
return null;
if (j.items && j.items.length)
return add({ kind: j.kind, title: j.title, ref: j.ref, items: j.items, cfg: j.cfg, reprintOf: j.reprintOf || j.id });
return j.img ? { img: j.img, w: j.w, h: j.h, src: j } : null;
}
function record(cv, job, res, meta) {
if (!job || job.kind === 'test') {
if (res && res.ok && meta && meta.media)
roll.use(meta.media.id, 1, { h: job.labelH, strip: false }, 1);
return null;
}
var w = who(), img = null;
try {
if (cv) {
img = cv.toDataURL('image/png');
if (img.length > IMG_MAX)
img = null;
}
}
catch (_) { }
var n = Math.max(1, job.copies || 1), L = all(), id = res.id || ('pj_' + Date.now().toString(36));
if (L.some(function (x) { return x.id === id; }))
return get(id);
var j = { id: id, kind: job.kind || 'canvas', op: job.op || '', title: job.title || (job.op === 'order-slip' ? 'ملصق أوردر ' + (job.ref === 'bulk' ? '(شريط)' : '#' + job.ref) : 'ملصق'), ref: String(job.ref == null ? '' : job.ref), by: w.by, br: w.br, at: now(), end: now(), st: res.ok ? 'sent' : 'failed', items: null, img: img, w: job.labelW, h: job.labelH,
total: n, sent: res.ok ? n : 0, tries: 1, err: res.ok ? '' : (res.error || (res.errors || []).join(' · ') || ''), pid: meta && meta.printer && meta.printer.id || '', pn: meta && meta.printer && meta.printer.name || '', mid: meta && meta.media && meta.media.id || '', mn: meta && meta.media ? meta.media.w + '×' + meta.media.h : '', reprintOf: job.reprintOf || '' };
j.u = Date.now();
j.dev = DEV;
L.unshift(j);
store(L);
cloud.soon();
if (res.ok)
roll.use(j.mid, n, { h: job.labelH, strip: false }, 0);
return j;
}
function list(f) {
f = f || {};
var q = String(f.q || '').trim().toLowerCase(), t = Date.now(), days = Number(f.days) || 0;
return all().filter(function (j) {
if (f.st && f.st !== 'all') {
if (f.st === 'open' ? ['queued', 'paused', 'failed', 'interrupted', 'printing'].indexOf(j.st) < 0 : j.st !== f.st)
return false;
}
if (f.kind && f.kind !== 'all' && j.kind !== f.kind)
return false;
if (f.pid && j.pid !== f.pid)
return false;
if (f.by && j.by !== f.by)
return false;
if (days && t - Date.parse(j.at) > days * 864e5)
return false;
return !q || [j.title, j.ref, j.by, j.pn, j.err, j.id].concat((j.items || []).map(function (i) { return i.name + ' ' + i.barcode + ' ' + (i.grp == null ? '' : i.grp); })).join(' ').toLowerCase().indexOf(q) >= 0;
});
}
function unfinished(spec) { recover(); var s = sigOf({ kind: spec.kind || 'label', items: spec.items, cfg: spec.cfg }), t = Date.now(); return all().filter(function (j) { return j.sig === s && j.sent > 0 && j.sent < j.total && ['printing', 'paused', 'failed', 'interrupted'].indexOf(j.st) >= 0 && t - Date.parse(j.end || j.at) < 864e5; })[0] || null; }
function recover() { var L = all(), ch = 0; L.forEach(function (j) { if (j.st === 'printing' && !live[j.id] && stale(j)) {
j.u = Date.now();
j.st = 'interrupted';
j.end = now();
j.err = 'التطبيق سكّر أو انقطع أثناء الطباعة — انبعت ' + j.sent + ' من ' + j.total;
ch++;
} }); if (ch)
store(L); return ch; }
var roll = {
fits: function (model, m) {
var D = (P.MODELS[model] || {}).rollMaxD;
if (!D || !m)
return null;
var d = D - 2, mm = Math.PI * (d * d - 256) / (4 * 0.16), cont = (P.MEDIA_TYPES[m.type] || {}).continuous;
return { maxD: D, meters: Math.floor(mm / 1000), labels: cont || !(m.h > 0) ? 0 : Math.floor(mm / (m.h + (m.gap || 3)) / 10) * 10 };
},
all: function () { return read(RLS, {}); },
get: function (mid) { return roll.all()[mid] || null; },
install: function (mid, o) { var R = roll.all(); R[mid] = { at: now(), labels: Number(o && o.labels) || 0, meters: Number(o && o.meters) || 0, used: 0, usedMm: 0, waste: 0, by: who().by }; write(RLS, R); try {
global.dispatchEvent(new CustomEvent('gmt-print-queue'));
}
catch (_) { } return R[mid]; },
use: function (mid, n, c, waste) {
if (!mid)
return;
var R = roll.all(), r = R[mid], m = P.getMedia(mid);
if (!r || !m)
return;
n = Math.max(0, n || 0);
c = c || {};
var gap = c.strip ? (c.gapMm == null ? 3 : c.gapMm) : (m.gap || 0);
r.used += n;
r.usedMm = +(r.usedMm + n * ((c.h || m.h) + gap)).toFixed(1);
if (waste)
r.waste += waste;
write(RLS, R);
},
waste: function (mid, n) { var R = roll.all(); if (R[mid]) {
R[mid].waste += n || 0;
write(RLS, R);
} },
left: function (mid) {
var r = roll.get(mid);
if (!r)
return null;
if (r.labels)
return { by: 'labels', left: Math.max(0, r.labels - r.used - r.waste), cap: r.labels, pct: Math.max(0, Math.round((1 - (r.used + r.waste) / r.labels) * 100)) };
if (r.meters) {
var mm = r.meters * 1000;
return { by: 'meters', left: +(Math.max(0, mm - r.usedMm) / 1000).toFixed(2), cap: r.meters, pct: Math.max(0, Math.round((1 - r.usedMm / mm) * 100)) };
}
return null;
}
};
var zxP = null;
function zx() { if (global.ZXing && global.ZXing.MultiFormatReader)
return Promise.resolve(global.ZXing); if (zxP)
return zxP; zxP = new Promise(function (ok, bad) { var d = global.document, sc = d.createElement('script'); sc.src = 'lib/zxing.min.js?v=20261215b295'; sc.onload = function () { ok(global.ZXing); }; sc.onerror = function () { zxP = null; bad(new Error('تعذّر تحميل فاحص الباركود')); }; d.head.appendChild(sc); }); return zxP; }
function readable(cv, expect) {
return __awaiter(this, void 0, void 0, function () {
var Z, d, k, m, t, g, im, a, i, v, hints, txt, r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, zx()];
case 1:
Z = _a.sent(), d = global.document, k = 2, m = 24, t = d.createElement('canvas');
t.width = cv.width * k + m * 2;
t.height = cv.height * k + m * 2;
g = t.getContext('2d');
g.fillStyle = '#fff';
g.fillRect(0, 0, t.width, t.height);
g.imageSmoothingEnabled = false;
g.drawImage(cv, m, m, cv.width * k, cv.height * k);
im = g.getImageData(0, 0, t.width, t.height), a = im.data;
for (i = 0; i < a.length; i += 4) {
v = 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2] < 140 ? 0 : 255;
a[i] = a[i + 1] = a[i + 2] = v;
}
g.putImageData(im, 0, 0);
hints = new Map();
hints.set(Z.DecodeHintType.TRY_HARDER, true);
txt = '';
try {
r = new Z.MultiFormatReader();
r.setHints(hints);
txt = r.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(t))), hints).getText();
}
catch (_) {
txt = '';
}
return [2, { ok: !!txt && (expect == null || [].concat(expect).some(function (e) { return String(txt).trim() === String(e).trim(); })), text: txt }];
}
});
});
}
function checkItems(items, c) {
return __awaiter(this, void 0, void 0, function () {
var PM, seen, bad, n, i, it, k, r, _a, x;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
PM = global.GMTPhomemo, seen = {}, bad = [], n = 0;
if (!PM)
return [2, { checked: 0, bad: [] }];
i = 0;
_b.label = 1;
case 1:
if (!(i < items.length && n < 400)) return [3, 7];
it = items[i];
k = it.barcode + (c.tpl ? '|' + JSON.stringify([it.grp, it.data]) : '');
if (!it.barcode || seen[k])
return [3, 6];
seen[k] = 1;
n++;
if (!(c.two && !c.tpl && !c.strip && PM.renderPair)) return [3, 2];
_a = PM.renderPair(it, it, c);
return [3, 4];
case 2: return [4, PM.renderAny(it, c)];
case 3:
_a = _b.sent();
_b.label = 4;
case 4:
r = _a;
if (!r.ok) {
bad.push({ name: it.name, barcode: it.barcode, why: r.error });
return [3, 6];
}
if (r.missing && r.missing.length) {
bad.push({ name: it.name, barcode: it.barcode, why: 'ناقص: ' + r.missing.join('، ') });
return [3, 6];
}
if (c.tpl && !r.codes.length)
return [3, 6];
return [4, readable(r.canvas, c.tpl ? r.codes : it.barcode)];
case 5:
x = _b.sent();
if (!x.ok)
bad.push({ name: it.name, barcode: it.barcode, why: 'الباركود طويل على هالمقاس وما انقرأ' });
_b.label = 6;
case 6:
i++;
return [3, 1];
case 7: return [2, { checked: n, bad: bad }];
}
});
});
}
function scan(id, code) {
code = String(code || '').trim();
var j = get(id);
if (!j || !code)
return { ok: false };
var it = (j.items || []).filter(function (i) { return i.barcode === code || (i.data && Object.keys(i.data).some(function (k) { return String(i.data[k]) === code; })); })[0];
var seen = Object.assign({}, j.seen || {});
if (it) {
seen[it.barcode] = (seen[it.barcode] || 0) + 1;
patch(id, { seen: seen });
}
var need = {};
(j.items || []).forEach(function (i) { need[i.barcode] = i.name || i.barcode; });
var left = Object.keys(need).filter(function (b) { return !seen[b]; });
return { ok: !!it, name: it ? it.name || it.barcode : '', left: left.map(function (b) { return need[b]; }), all: !left.length };
}
function seqUsed(prefix) { var used = {}, last = 0, wide = 0, re = new RegExp('^' + prefix + '(\\d+)$'); all().forEach(function (j) { flat(j.items).slice(0, j.sent || 0).forEach(function (i) { var m = re.exec(i.barcode); if (m) {
used[i.barcode] = 1;
if (+m[1] > last) {
last = +m[1];
wide = m[1].length;
}
} }); }); return { used: used, last: last, pad: wide }; }
function seq(o) {
var px = dig(String(o.prefix || '')).trim().toUpperCase(), f = Number(dig(o.from)), t = Number(dig(o.to)), pad = Math.max(1, Math.min(8, Math.round(Number(dig(o.pad)) || 3)));
if (!/^[A-Z][A-Z0-9-]{0,9}$/.test(px))
return { items: [], error: 'البادئة لازم تبلّش بحرف إنكليزي (متل BOX-) وما تزيد عن ١٠ أحرف' };
if (!(f >= 0) || !(t >= f) || f % 1 || t % 1)
return { items: [], error: 'الأرقام مو صحيحة — «إلى» لازم تكون قدّ «من» أو أكبر' };
if (t - f + 1 > 1000)
return { items: [], error: 'أكتر شي ١٠٠٠ رقم بالدفعة' };
var u = seqUsed(px), items = [], again = 0;
for (var n = f; n <= t; n++) {
var c = px + ('00000000' + n).slice(-Math.max(pad, String(n).length));
if (u.used[c])
again++;
items.push({ name: String(o.title || '').trim(), barcode: c, qty: 1 });
}
return { items: items, again: again };
}
var COLS = { name: ['name', 'product', 'الاسم', 'اسم المنتج', 'المنتج', 'اسم'], barcode: ['barcode', 'ean', 'upc', 'باركود', 'الباركود', 'باركود المنتج'], qty: ['qty', 'quantity', 'count', 'copies', 'العدد', 'الكمية', 'الكميه', 'عدد القطع', 'عدد'], grp: ['carton', 'كرتونة', 'الكرتونة', 'رقم الكرتونة'],
price: ['price', 'السعر', 'سعر', 'سعر البيع'], model: ['model', 'الموديل', 'موديل المنتج', 'موديل'], serial: ['serial', 'sn', 'imei', 'السيريال', 'الرقم التسلسلي', 'سيريال'], sku: ['sku'], branch: ['branch', 'الفرع'], customer: ['customer', 'الزبون', 'اسم العميل', 'العميل'], order: ['order', 'رقم الطلب', 'الأوردر'], custom1: ['custom1', 'حقل مخصّص ١'], custom2: ['custom2', 'حقل مخصّص ٢'], custom3: ['custom3', 'حقل مخصّص ٣'] };
var nrm = function (t) { return String(t == null ? '' : t).trim().toLowerCase().replace(/[\u064b-\u0652]/g, '').replace(/[أإآ]/g, 'ا'); }, dig = function (t) { return String(t).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }); };
function parseRows(rows) {
rows = rows || [];
var map = null, at = -1;
for (var h = 0; h < Math.min(rows.length, 10) && !map; h++) {
var m = {};
(rows[h] || []).forEach(function (c, i) { var n = nrm(c); Object.keys(COLS).forEach(function (k) { if (n && m[k] == null && COLS[k].some(function (a) { return nrm(a) === n; }))
m[k] = i; }); });
if (m.barcode != null || m.serial != null) {
map = m;
at = h;
}
}
if (!map)
return { items: [], bad: [], error: 'ما لقيت عمود «باركود» — لازم أوّل سطر يكون عناوين (الاسم · الباركود · العدد)' };
var items = [], bad = [];
for (var r = at + 1; r < rows.length; r++) {
var row = rows[r] || [], g = function (k) { var v = map[k] == null ? '' : row[map[k]]; return v == null ? '' : String(v).trim(); };
if (!row.some(function (v) { return v != null && String(v).trim() !== ''; }))
continue;
var bc = dig(g('barcode') || g('serial')), q = g('qty') === '' ? 1 : Number(dig(g('qty'))), why = !bc ? 'بلا باركود' : /^\d+(\.\d+)?e\+?\d+$/i.test(bc) ? 'الباركود مكتوب بصيغة علميّة بالإكسل — خلّي العمود «نصّ»' : /[^\x20-\x7e]/.test(bc) ? 'الباركود فيه أحرف ما بتنطبع' : !(q > 0) || Math.round(q) !== q ? 'العدد مو صحيح' : q > 1000 ? 'العدد أكبر من ١٠٠٠' : '';
if (why) {
bad.push({ row: r + 1, name: g('name') || bc, why: why });
continue;
}
var d = {};
Object.keys(map).forEach(function (k) { if (['name', 'barcode', 'qty', 'grp'].indexOf(k) < 0 && g(k))
d[k] = g(k); });
var it = { name: g('name'), barcode: bc, qty: q };
if (g('grp'))
it.grp = g('grp');
if (Object.keys(d).length)
it.data = d;
items.push(it);
}
return { items: items, bad: bad, cols: Object.keys(map) };
}
function toCsv(L) {
var c = function (v) { v = String(v == null ? '' : v); if (/^[=+\-@\t]/.test(v))
v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
return '\ufeff' + [['التاريخ', 'العنوان', 'النوع', 'الحالة', 'انبعت', 'الكلّ', 'الموظّف', 'الفرع', 'الطابعة', 'المقاس', 'القالب', 'نسخة القالب', 'إعادة', 'الخطأ']].concat((L || []).map(function (j) { return [j.end || j.at, j.title, j.kind, ST[j.st] || j.st, j.sent, j.total, j.by, j.br, j.pn, j.mn, j.cfg && j.cfg.tplN || '', j.cfg && j.cfg.tplV || '', j.reprintOf ? 'نعم' : '', j.err]; })).map(function (r) { return r.map(c).join(','); }).join('\r\n');
}
function fileOf(id) {
var j = get(id);
if (!j || !(j.items || []).length)
return '';
var ex = [];
j.items.forEach(function (i) { Object.keys(i.data || {}).forEach(function (k) { if (COLS[k] && ex.indexOf(k) < 0)
ex.push(k); }); });
var c = function (v) { v = String(v == null ? '' : v); if (/^[=+\-@\t]/.test(v))
v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
return '\ufeff' + [['الاسم', 'الباركود', 'العدد', 'الكرتونة'].concat(ex.map(function (k) { return COLS[k][0]; }))].concat(j.items.map(function (i) { return [i.name, i.barcode, i.qty, i.grp == null ? '' : i.grp].concat(ex.map(function (k) { return (i.data || {})[k]; })); })).map(function (r) { return r.map(c).join(','); }).join('\r\n');
}
recover();
try {
cloud.pull();
global.document.addEventListener('visibilitychange', function () { if (!global.document.hidden)
cloud.pull(); });
}
catch (_) { }
P.queue = { cloud: cloud, fileOf: fileOf, seq: seq, seqUsed: seqUsed, scan: scan, parseRows: parseRows, toCsv: toCsv, ST: ST, add: add, run: run, pause: pause, back: back, cancel: cancel, remove: remove, putBack: putBack, confirm: confirm, reprint: reprint, record: record, list: list, get: get, recentSame: recentSame, unfinished: unfinished, recover: recover, roll: roll, titleOf: titleOf, readable: readable, checkItems: checkItems, _flat: flat };
})(typeof window !== 'undefined' ? window : globalThis);
