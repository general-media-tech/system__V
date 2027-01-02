(function (g) {
'use strict';
if (g.GMTCustody)
return;
var doc = g.document;
var KIND = { maintenance: ['🔧', 'صيانة', 'محلّ الصيانة / الفنّي'], consign: ['🤝', 'وديعة (أمانة)', 'الشخص يلي عنده الوديعة'],
loan: ['🎥', 'إعارة (تصوير/استعمال)', 'الشخص يلي أخد المعدّات'] };
function openEv(r) { return ((r && r.log) || []).filter(function (e) { return e && e.act === 'open'; })[0] || {}; }
function kindOf(r) { return r && r.kind === 'consign' && openEv(r).purpose === 'loan' ? 'loan' : (r && r.kind); }
function dueOf(r) { var d = String(openEv(r).due || ''); return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : ''; }
function today() { try {
return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Damascus' }).format(new Date());
}
catch (_) {
return new Date().toISOString().slice(0, 10);
} }
function dayAgo(n) { var d = new Date(today() + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); }
function givenOf(r) { var g0 = ((r && r.log) || []).filter(function (e) { return e && /^\d{4}-\d{2}-\d{2}$/.test(e.given || ''); }).slice(-1)[0]; return g0 ? g0.given : String((r && r.created_at) || '').slice(0, 10); }
function isLate(r) { var d = dueOf(r); return !!d && d < today(); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function toast(m, k) { try {
(g.showToast || function () { })(m, k || 'ok');
}
catch (_) { } }
function db() { return g.GMT_DB && g.GMT_DB.MAIN; }
function rest(method, path, body) {
return __awaiter(this, void 0, void 0, function () {
var D, r, t;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
D = db();
if (!D)
throw new Error('القاعدة مو جاهزة');
return [4, fetch(D.url + '/rest/v1/' + path, { method: method, headers: { apikey: D.key, Authorization: 'Bearer ' + D.key, 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: body ? JSON.stringify(body) : undefined })];
case 1:
r = _a.sent();
return [4, r.text()];
case 2:
t = _a.sent();
if (!r.ok)
throw new Error((t || ('HTTP ' + r.status)).slice(0, 200));
return [2, t ? JSON.parse(t) : null];
}
});
});
}
function isAdm() { try {
return !!(g.GMTRole && g.GMTRole.isAdmin && g.GMTRole.isAdmin()) || sessionStorage.getItem('gmt_admin_mode') === '1';
}
catch (_) {
return false;
} }
function who() { try {
if (g.GMTRole && g.GMTRole.name)
return g.GMTRole.name() || '';
}
catch (_) { } try {
var u = JSON.parse(localStorage.getItem('gmt_session') || localStorage.getItem('gmt_user') || 'null');
return (u && (u.display_name || u.username)) || '';
}
catch (_) {
return '';
} }
function myBranch() { try {
if (g.branch && g.branch.key)
return g.branch.key;
var u = JSON.parse(localStorage.getItem('gmt_session') || localStorage.getItem('gmt_user') || 'null');
return (u && (u.branch_key || u.branch)) || '';
}
catch (_) {
return '';
} }
function need() {
if (g.GMTStock)
return Promise.resolve();
return new Promise(function (res, rej) { var s = doc.createElement('script'); s.src = "old/gmt-stock.js?v=20261215b3014"; s.onload = function () { res(); }; s.onerror = function () { rej(new Error('تعذّر تحميل مكوّن المخزون')); }; doc.head.appendChild(s); });
}
function mv(dir, pid, br, q, ref) {
return __awaiter(this, void 0, void 0, function () {
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, need()];
case 1:
_a.sent();
try {
if (g.GMTStockCtx)
g.GMTStockCtx(dir === 'deduct' ? 'transfer_out' : 'transfer_in', ref);
}
catch (_) { }
_a.label = 2;
case 2:
_a.trys.push([2, , 4, 5]);
return [4, g.GMTStock.move(dir, pid, br, q)];
case 3: return [2, _a.sent()];
case 4:
try {
g.__gmtStockCtx = null;
}
catch (_) { }
return [7];
case 5: return [2];
}
});
});
}
function noOf(r) { return (r && (r.no || ('CUS-' + String(r.id || '').slice(0, 6)))) || ''; }
function left(it) { return (Number(it.qty) || 0) - (Number(it.back) || 0) - (Number(it.sold) || 0); }
function ev(act, txt) { return { at: new Date().toISOString(), by: who() || null, act: act, txt: txt }; }
function heldQty(rows, pid, br) { return (rows || []).reduce(function (t, r) { return !r || r.status !== 'open' || (br && r.branch_key !== br) ? t : t + (r.items || []).reduce(function (n, x) { return n + (x.held && String(x.pid) === String(pid) ? Math.max(0, left(x)) : 0); }, 0); }, 0); }
function canHold(it, br, rows) {
return __awaiter(this, void 0, void 0, function () {
var free, e_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 3, , 4]);
return [4, need()];
case 1:
_a.sent();
return [4, g.GMTStock.readQty(it.pid, br)];
case 2:
free = (_a.sent()) - heldQty(rows, it.pid, br);
return [2, free >= Number(it.qty) ? { ok: true } : { ok: false, error: 'الموجود بالفرع ' + Math.max(0, free) + ' بس' }];
case 3:
e_1 = _a.sent();
return [2, { ok: false, error: e_1.message }];
case 4: return [2];
}
});
});
}
function snOut(it) { return (it.sn || []).filter(function (x) { return x && x.c && !x.st; }); }
function snMark(it, codes, st) { it.sn = (it.sn || []).map(function (x) { return !x.st && codes.indexOf(x.c) >= 0 ? Object.assign({}, x, { st: st }) : x; }); }
function snEvent(codes, evn, rec) {
return __awaiter(this, void 0, void 0, function () {
var bad, i, s, _1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
bad = [];
i = 0;
_a.label = 1;
case 1:
if (!(i < codes.length)) return [3, 7];
_a.label = 2;
case 2:
_a.trys.push([2, 5, , 6]);
return [4, rest('GET', 'gmt_serials?code=eq.' + encodeURIComponent(codes[i]) + '&status=neq.void&select=id,history&limit=1')];
case 3:
s = ((_a.sent()) || [])[0];
if (!s)
throw new Error('الرقم مو مسجّل');
return [4, rest('PATCH', 'gmt_serials?id=eq.' + encodeURIComponent(s.id), { history: (Array.isArray(s.history) ? s.history : []).concat([{ at: new Date().toISOString(), ev: evn, by: who() || null, ref: noOf(rec) }]) })];
case 4:
_a.sent();
return [3, 6];
case 5:
_1 = _a.sent();
bad.push(codes[i]);
return [3, 6];
case 6:
i++;
return [3, 1];
case 7:
if (bad.length)
toast('الفاتورة انحفظت، بس تاريخ الجهاز ما انكتب لـ: ' + bad.join(' · '), 'warning');
return [2];
}
});
});
}
function addSerial(rec, raw, pid) {
return __awaiter(this, void 0, void 0, function () {
var P, code, cur, items, s, other, id, it, up;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, lib("old/gmt-serial.js?v=20261215b2647", function () { return !!g.GMTSerial; })];
case 1:
_a.sent();
P = g.GMTSerial.parse(raw), code = P.candidates.length === 1 ? P.candidates[0].code : P.candidates.length ? '' : g.GMTSerial.norm(raw);
if (!code && P.candidates.length)
throw new Error('بالمسحة أكتر من رقم. اكتب رقم القطعة لحاله');
if (!/^[A-Z0-9]{5,40}$/.test(code))
throw new Error('هالرقم مو رقم قطعة');
return [4, list('&id=eq.' + rec.id)];
case 2:
cur = (_a.sent())[0];
if (!cur || cur.status !== 'open')
throw new Error('الفاتورة تسكّرت. افتحها من جديد');
items = (cur.items || []).map(function (x) { return Object.assign({}, x); });
if (items.some(function (x) { return (x.barcode && g.GMTSerial.norm(x.barcode) === code); }))
throw new Error('هاد باركود المنتج. امسح رقم القطعة نفسها (S/N)');
if (items.some(function (x) { return snOut(x).some(function (y) { return y.c === code; }); }))
throw new Error('هالرقم مسجّل بهالفاتورة من قبل');
return [4, rest('GET', 'gmt_serials?code=eq.' + encodeURIComponent(code) + '&status=neq.void&select=id,product_id,product_name,status,branch_key&limit=1')];
case 3:
s = ((_a.sent()) || [])[0];
if (s && s.status === 'sold')
throw new Error('هالقطعة مبيوعة من قبل');
if (s && s.branch_key && s.branch_key !== cur.branch_key)
throw new Error('هالقطعة مسجّلة على ' + brn(s.branch_key) + ' مو على ' + brn(cur.branch_key));
if (s && s.product_id && !items.some(function (x) { return String(x.pid) === String(s.product_id); }))
throw new Error('هالرقم لـ«' + (s.product_name || 'منتج تاني') + '» ومو بهالفاتورة');
return [4, list('&status=eq.open&id=neq.' + cur.id)];
case 4:
other = (_a.sent()).filter(function (r) { return (r.items || []).some(function (x) { return snOut(x).some(function (y) { return y.c === code; }); }); })[0];
if (other)
throw new Error('هالقطعة لسّا برّا بالفاتورة ' + noOf(other));
id = String((s && s.product_id) || pid || ''), it = items.filter(function (x) { return String(x.pid) === id; })[0];
if (!it)
throw new Error('اختار المنتج');
if (snOut(it).length >= left(it))
throw new Error('كلّ قطع «' + (it.name || it.barcode) + '» يلي معه أرقامها مسجّلة');
if (!!s) return [3, 6];
return [4, rest('POST', 'gmt_serials', { code: code, kind: /^\d{15}$/.test(code) && g.GMTSerial.luhn(code) ? 'imei' : 'serial', product_id: it.pid, product_name: it.name || '', status: 'in_stock', branch_key: cur.branch_key, created_by: who() || null, history: [{ at: new Date().toISOString(), ev: 'registered', by: who() || null, ref: noOf(cur) }] })];
case 5:
_a.sent();
_a.label = 6;
case 6:
it.sn = (it.sn || []).concat([{ c: code }]);
return [4, rest('PATCH', 'gmt_custody?id=eq.' + cur.id, { items: items, log: (cur.log || []).concat([ev('sn', 'رقم القطعة ' + code + ' — ' + (it.name || it.barcode))]) })];
case 7:
up = ((_a.sent()) || [])[0];
if (!up)
throw new Error('ما انحفظ. جرّب من جديد');
return [4, snEvent([code], 'custody_out', cur)];
case 8:
_a.sent();
return [2, up];
}
});
});
}
function create(o) {
return __awaiter(this, void 0, void 0, function () {
var items, rec, done, bad, held, outNow, _a, i, it, r, _b, _c, log, up;
return __generator(this, function (_d) {
switch (_d.label) {
case 0:
items = (o.items || []).filter(function (i) { return i.pid && !i.unknown && Number(i.qty) > 0; });
if (!items.length)
throw new Error('ما في قطع معروفة');
if (!String(o.holder_name || '').trim())
throw new Error('اكتب ' + KIND[o.kind][2]);
return [4, rest('POST', 'gmt_custody', { kind: o.kind === 'loan' ? 'consign' : o.kind, holder_name: String(o.holder_name).trim(), holder_phone: o.holder_phone || null, branch_key: o.branch_key, items: [], note: o.note || null, created_by: who() || null, log: [Object.assign(ev('open', 'فتح'), o.kind === 'loan' ? { purpose: 'loan' } : {}, o.due ? { due: o.due } : {}, o.before ? { before: true } : {}, o.given && o.given < today() ? { given: o.given } : {}, o.contract ? { contract: true } : {}, Number(o.value) > 0 ? { value: Number(o.value) } : {})] })];
case 1:
rec = ((_d.sent()) || [])[0];
if (!rec)
throw new Error('تعذّر الحفظ');
done = [], bad = [];
held = o.kind !== 'maintenance';
if (!(held && !o.before)) return [3, 3];
return [4, list('&status=eq.open&branch_key=eq.' + encodeURIComponent(o.branch_key))];
case 2:
_a = _d.sent();
return [3, 4];
case 3:
_a = [];
_d.label = 4;
case 4:
outNow = _a;
i = 0;
_d.label = 5;
case 5:
if (!(i < items.length)) return [3, 13];
it = items[i];
if (!held) return [3, 9];
if (!o.before) return [3, 6];
_c = { ok: true };
return [3, 8];
case 6: return [4, canHold(it, o.branch_key, outNow)];
case 7:
_c = _d.sent();
_d.label = 8;
case 8:
_b = (_c);
return [3, 11];
case 9: return [4, mv('deduct', it.pid, o.branch_key, Number(it.qty), rec.no).catch(function (e) { return { ok: false, error: e.message }; })];
case 10:
_b = _d.sent();
_d.label = 11;
case 11:
r = _b;
if (r && r.ok !== false)
done.push(Object.assign({ pid: String(it.pid), barcode: it.barcode || '', name: it.name || '', qty: Number(it.qty), back: 0, sold: 0 }, held ? { held: true } : {}));
else
bad.push((it.name || it.barcode) + ': ' + ((r && r.error) || 'فشل'));
_d.label = 12;
case 12:
i++;
return [3, 5];
case 13:
log = rec.log.concat([ev('out', done.length + ' صنف · ' + done.reduce(function (t, x) { return t + x.qty; }, 0) + ' قطعة ' + (held ? 'معه — بلا خصم من المخزون' + (o.before ? ' (طالعة من قبل)' : '') : 'طلعت') + (bad.length ? ' · ' + bad.length + ' ما طلع' : ''))]);
return [4, rest('PATCH', 'gmt_custody?id=eq.' + rec.id, { items: done, log: log, status: done.length ? 'open' : 'closed', closed_at: done.length ? null : new Date().toISOString() })];
case 14:
up = ((_d.sent()) || [])[0] || rec;
return [2, { rec: up, bad: bad }];
}
});
});
}
function giveBack(rec, map, cost, codes) {
return __awaiter(this, void 0, void 0, function () {
var items, n, bad, evs, i, it, q, r, _a, log, row, open, up;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
items = (rec.items || []).map(function (x) { return Object.assign({}, x); }), n = 0, bad = [], evs = [];
i = 0;
_b.label = 1;
case 1:
if (!(i < items.length)) return [3, 6];
it = items[i], q = Math.min(Number(map[it.pid]) || 0, left(it));
if (q <= 0)
return [3, 5];
if (!it.held) return [3, 2];
_a = { ok: true };
return [3, 4];
case 2: return [4, mv('add', it.pid, rec.branch_key, q, noOf(rec)).catch(function (e) { return { ok: false, error: e.message }; })];
case 3:
_a = _b.sent();
_b.label = 4;
case 4:
r = _a;
if (r && r.ok !== false) {
it.back = (Number(it.back) || 0) + q;
n += q;
if (codes && codes[it.pid]) {
snMark(it, codes[it.pid], 'back');
evs = evs.concat(codes[it.pid]);
}
}
else
bad.push(it.name + ': ' + ((r && r.error) || 'فشل'));
_b.label = 5;
case 5:
i++;
return [3, 1];
case 6:
log = (rec.log || []).concat(n ? [ev('back', n + ' قطعة رجعت')] : []);
if (!(cost && Number(cost.amount) > 0)) return [3, 8];
row = { branch_key: rec.branch_key, title: 'صيانة — ' + rec.holder_name + ' · ' + noOf(rec), amount: Number(cost.amount), currency: cost.currency === 'syp' ? 'syp' : 'usd',
exchange_rate: cost.currency === 'syp' ? (Number(cost.rate) || (g.GMTFx && g.GMTFx.rate && g.GMTFx.rate()) || null) : null, note: 'عهدة ' + noOf(rec) + (cost.paid ? ' · ✅ اندفع' : ' · ⏳ لسّا ما اندفع'),
approved: !!cost.paid && isAdm(), approved_at: cost.paid && isAdm() ? new Date().toISOString() : null, is_general: false, category: 'صيانة', kind: 'تشغيلي', requested_by: who() || null };
return [4, rest('POST', 'gmt_expenses', row)];
case 7:
_b.sent();
log.push(ev('cost', 'كلفة صيانة ' + row.amount + ' ' + (row.currency === 'syp' ? 'S.P' : '$') + (cost.paid ? ' (اندفعت)' : ' (لسّا)')));
_b.label = 8;
case 8:
open = items.some(function (x) { return left(x) > 0; });
return [4, rest('PATCH', 'gmt_custody?id=eq.' + rec.id, { items: items, log: log, status: open ? 'open' : 'closed', closed_at: open ? null : new Date().toISOString() })];
case 9:
up = ((_b.sent()) || [])[0];
if (!evs.length) return [3, 11];
return [4, snEvent(evs, 'custody_back', rec)];
case 10:
_b.sent();
_b.label = 11;
case 11: return [2, { rec: up, n: n, bad: bad }];
}
});
});
}
function sold(rec, map, codes) {
return __awaiter(this, void 0, void 0, function () {
var items, sale, bad, evs, i, it, q, r, _a, open, up;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
items = (rec.items || []).map(function (x) { return Object.assign({}, x); }), sale = [], bad = [], evs = [];
i = 0;
_b.label = 1;
case 1:
if (!(i < items.length)) return [3, 6];
it = items[i], q = Math.min(Number(map[it.pid]) || 0, left(it));
if (q <= 0)
return [3, 5];
if (!it.held) return [3, 2];
_a = { ok: true };
return [3, 4];
case 2: return [4, mv('add', it.pid, rec.branch_key, q, noOf(rec)).catch(function (e) { return { ok: false, error: e.message }; })];
case 3:
_a = _b.sent();
_b.label = 4;
case 4:
r = _a;
if (r && r.ok !== false) {
it.sold = (Number(it.sold) || 0) + q;
sale.push({ pid: it.pid, qty: q });
if (codes && codes[it.pid]) {
snMark(it, codes[it.pid], 'sold');
evs = evs.concat(codes[it.pid]);
}
}
else
bad.push(it.name + ': ' + ((r && r.error) || 'فشل'));
_b.label = 5;
case 5:
i++;
return [3, 1];
case 6:
if (!sale.length)
return [2, { rec: rec, sale: sale, bad: bad }];
open = items.some(function (x) { return left(x) > 0; });
return [4, rest('PATCH', 'gmt_custody?id=eq.' + rec.id, { items: items, log: (rec.log || []).concat([ev('sold', sale.reduce(function (t, x) { return t + x.qty; }, 0) + ' قطعة انباعت ⇐ فاتورة مبيع')]), status: open ? 'open' : 'closed', closed_at: open ? null : new Date().toISOString() })];
case 7:
up = ((_b.sent()) || [])[0];
if (!evs.length) return [3, 9];
return [4, snEvent(evs, 'custody_sold', rec)];
case 8:
_b.sent();
_b.label = 9;
case 9:
try {
localStorage.setItem('gmt_custody_sale', JSON.stringify({ id: rec.id, no: rec.no, holder: rec.holder_name, phone: rec.holder_phone || '', branch: rec.branch_key, items: sale, at: Date.now() }));
}
catch (_) { }
return [2, { rec: up, sale: sale, bad: bad }];
}
});
});
}
function list(q) {
return __awaiter(this, void 0, void 0, function () { return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, rest('GET', 'gmt_custody?select=*&order=created_at.desc&limit=1000' + (q || ''))];
case 1: return [2, (_a.sent()) || []];
}
}); });
}
function summary(pid) {
return __awaiter(this, void 0, void 0, function () {
var rows, m, c;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, list('&status=eq.open').catch(function () { return []; })];
case 1:
rows = _a.sent(), m = 0, c = [];
rows.forEach(function (r) { (r.items || []).forEach(function (it) { if (String(it.pid) !== String(pid))
return; var q = left(it); if (q <= 0)
return; if (r.kind === 'maintenance')
m += q;
else
c.push(r.holder_name + ' ' + q + (kindOf(r) === 'loan' ? ' (إعارة)' : '')); }); });
return [2, { maintenance: m, consign: c }];
}
});
});
}
function summaryHTML(s) {
if (!s || (!s.maintenance && !s.consign.length))
return '';
return '<div data-custody-sum style="margin-top:8px;padding:7px 10px;background:#ecfeff;border:1px solid #a5f3fc;border-radius:10px;font-size:13px">' +
(s.maintenance ? '🔧 بالصيانة: <b>' + s.maintenance + '</b>' : '') + (s.maintenance && s.consign.length ? ' · ' : '') + (s.consign.length ? '🤝 عند ناس: <b>' + esc(s.consign.join('، ')) + '</b>' : '') + '</div>';
}
function fromBasket(kind) {
return __awaiter(this, void 0, void 0, function () {
var B, K, meta, br, brs, fields, n, v, gv, res;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
B = g.GMTBasket;
if (!B || !B.count()) {
toast('السلّة فاضية', 'warning');
return [2, null];
}
K = KIND[kind], meta = B.meta() || {}, br = meta.branch || myBranch();
brs = [];
try {
brs = (g.GMTBranch && g.GMTBranch.list) ? g.GMTBranch.list('local') : [];
}
catch (_) { }
fields = [{ k: 'holder_name', label: K[2], placeholder: kind === 'maintenance' ? 'مثلاً: صيانة أبو أحمد' : 'اسم الشخص' }, { k: 'holder_phone', label: 'الهاتف', placeholder: 'اختياري', type: 'tel', dir: 'ltr' }];
if (isAdm() && brs.length)
fields.push({ k: 'branch_key', label: 'من أيّ فرع طالعة', value: br, options: brs.map(function (b) { return { v: b.key, t: b.name }; }) });
fields.push({ k: 'note', label: 'ملاحظة', placeholder: kind === 'maintenance' ? 'شو العطل؟' : 'اختياري' });
if (kind !== 'maintenance') {
fields.push({ k: 'as', label: 'لشو؟', options: [{ v: 'consign', t: '🤝 وديعة عنده — ممكن تنباع' }, { v: 'loan', t: '🎥 إعارة (تصوير/استعمال) — بترجع' }] });
fields.push({ k: 'given', label: 'إيمتى أعطيته ياهن؟', options: [{ v: today(), t: 'اليوم' }, { v: dayAgo(1), t: 'امبارح' }, { v: 'old', t: 'تاريخ أقدم — حطّه تحت' }] }, { k: 'given_d', label: 'التاريخ الأقدم (إذا اخترته فوق)', type: 'date' });
fields.push({ k: 'due', label: 'إيمتى بترجع؟ (اختياري — بيذكّرك إذا تأخّر)', type: 'date' });
if (isAdm())
fields.push({ k: 'contract', label: 'العقد', options: CON_OPTS }, { k: 'value', label: 'قيمتها المتّفق عليها إذا ضاعت $ (اختياري — بتنكتب بالعقد)', type: 'number', dir: 'ltr' });
}
n = B.items().filter(function (i) { return !i.unknown; }).length;
return [4, g.GMTAsk.form(K[0] + ' ' + n + ' صنف · ' + B.count() + ' قطعة ' + (kind === 'maintenance' ? 'بتطلع من مخزون الفرع لحدّ ما ترجع.' : 'بتنسجّل عنده وبتضلّ من عدد الفرع — بيبيّن عليها «عند ناس».'), { title: K[0] + ' تسليم ' + K[1], okText: kind === 'maintenance' ? 'سلّم وطلّعها من المخزون' : 'سلّم وسجّلها عنده', fields: fields,
submit: function (x) { if (!String(x.holder_name || '').trim())
return { error: 'اكتب ' + K[2], field: 'holder_name' }; if (!(x.branch_key || br))
return { error: 'ما عرفت الفرع', field: 'holder_name' }; if (x.given === 'old' && !(x.given_d && x.given_d <= today()))
return { error: 'حطّ التاريخ يلي أعطيته فيه', field: 'given_d' }; return true; } })];
case 1:
v = _a.sent();
if (!v)
return [2, null];
if (v.as === 'loan')
kind = 'loan';
gv = v.given === 'old' ? v.given_d : (v.given || '');
return [4, create({ before: isAdm() && kind !== 'maintenance' && !!gv && gv < today(), given: gv, due: v.due || '', contract: v.contract === '1', value: v.value, kind: kind, holder_name: v.holder_name, holder_phone: v.holder_phone, branch_key: v.branch_key || br, note: v.note, items: B.items() })];
case 2:
res = _a.sent();
toast(K[0] + ' ' + res.rec.no + ': انسجّل ' + (res.rec.items || []).length + ' صنف' + (res.bad.length ? ' · ' + res.bad.length + ' ما طلع' : ''), res.bad.length ? 'warning' : 'ok');
if ((res.rec.items || []).length && !res.bad.length) {
try {
B.clear();
}
catch (_) { }
}
if ((res.rec.items || []).length)
setTimeout(function () { openDoc(res.rec); }, 60);
return [2, res];
}
});
});
}
var M = null, PV = { tab: 'open', q: '' };
function panelHTML() {
return __awaiter(this, void 0, void 0, function () {
var adm, mb, rows, q;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
adm = isAdm(), mb = myBranch();
return [4, list(PV.tab === 'open' ? '&status=eq.open' : '')];
case 1:
rows = _a.sent();
if (!adm && mb)
rows = rows.filter(function (r) { return r.branch_key === mb; });
q = nameKey(PV.q);
if (q)
rows = rows.filter(function (r) { return nameKey([r.no, r.holder_name, r.holder_phone, r.note].concat((r.items || []).map(function (x) { return x.name + ' ' + x.barcode; })).join(' ')).indexOf(q) >= 0; });
if (!rows.length)
return [2, '<div style="padding:12px;color:#64748b">' + (q ? 'ما لقينا شي بهالبحث.' : PV.tab === 'open' ? 'ما في شي برّا — كلّ القطع رجعت أو انباعت.' : 'لسّا ما في ولا فاتورة وديعة.') + '</div>'];
return [2, '<div data-custody-panel style="display:grid;gap:8px">' + rows.map(function (r) {
var K = KIND[kindOf(r)] || ['📦', r.kind], due = dueOf(r), late = isLate(r), op = r.status === 'open', its = (r.items || []).filter(function (x) { return !op || left(x) > 0; });
var days = Math.floor((new Date(today() + 'T12:00:00Z') - new Date(givenOf(r) + 'T12:00:00Z')) / 864e5);
return '<div data-custody="' + esc(r.id) + '" style="border:1px solid #e5e7eb;border-radius:12px;padding:9px 11px;' + (op ? '' : 'background:#f8fafc') + '">' +
'<div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap"><b>' + K[0] + ' ' + esc(K[1]) + ' · ' + esc(r.holder_name) + '</b><span style="font-size:12px;color:#64748b"><span dir="ltr">' + esc(r.no) + '</span>' + (hasCon(r) ? ' · 📜 بعقد' : '') + (op ? '' : ' · ✅ مسكّرة') + '</span></div>' +
'<div style="font-size:12px;color:#64748b">من ' + esc(brn(r.branch_key)) + ' · ' + (op ? 'من ' + days + ' يوم' : '<span dir="ltr">' + esc(givenOf(r)) + '</span>') + (due ? ' · <b style="color:' + (late ? '#b91c1c' : '#0f172a') + '">' + (late ? '⏰ كان لازم يرجع ' : 'بيرجع ') + '<span dir="ltr">' + esc(due) + '</span></b>' : '') + (r.holder_phone ? ' · <span dir="ltr">' + esc(r.holder_phone) + '</span>' : '') + (r.note ? ' · ' + esc(r.note) : '') + '</div>' +
'<div style="font-size:13px;margin-top:4px">' + its.map(function (x) { return esc(x.name || x.barcode) + ' × <b>' + (op ? left(x) : x.qty) + '</b>'; }).join(' · ') + '</div>' +
'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px"><button type="button" data-cu-doc="' + esc(r.id) + '" style="flex:1;min-height:36px;border:1px solid #d9dee7;border-radius:9px;background:#fff;font-weight:900;font-family:inherit;cursor:pointer">🧾 الفاتورة</button>' + actBtns(r) + '</div></div>';
}).join('') + '</div>'];
}
});
});
}
function actBtns(r) {
if (r.status !== 'open')
return '';
return '<button type="button" data-cu-back="' + esc(r.id) + '" style="flex:1;min-height:36px;border:1px solid #0f1219;border-radius:9px;background:#fff;font-weight:900;font-family:inherit;cursor:pointer">↩️ رجعت</button>' +
(r.kind === 'consign' ? '<button type="button" data-cu-sold="' + esc(r.id) + '" style="flex:1;min-height:36px;border:0;border-radius:9px;background:#D5001C;color:#fff;font-weight:900;font-family:inherit;cursor:pointer">💵 انباعت وسلّم ⇐ فاتورة</button>' : '');
}
function refresh() {
return __awaiter(this, void 0, void 0, function () {
var box, html;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
changed();
if (DOCV)
DOCV.reload();
if (!M)
return [2];
box = M.body.querySelector('[data-cu-list]');
if (!box)
return [2];
return [4, panelHTML().catch(function (e) { return '<div style="color:#b91c1c;padding:10px">تعذّر التحميل: ' + esc(e.message) + '</div>'; })];
case 1:
html = _a.sent();
if (M)
box.innerHTML = html;
return [2];
}
});
});
}
function qtyFields(rec) { return (rec.items || []).filter(function (x) { return left(x) > 0; }).map(function (x) { return { k: 'q_' + x.pid, label: (x.name || x.barcode) + ' (برّا ' + left(x) + ')', type: 'number', value: String(left(x)) }; }); }
function qtyMap(v, rec) { var m = {}; (rec.items || []).forEach(function (x) { var q = Math.floor(Number(v['q_' + x.pid]) || 0); if (q > 0)
m[x.pid] = q; }); return m; }
function snFields(rec, t) { var f = []; (rec.items || []).forEach(function (x) { snOut(x).forEach(function (y) { f.push({ k: 's_' + y.c, label: (x.name || x.barcode) + ' · رقم ' + y.c, value: '1', options: [{ v: '1', t: t }, { v: '0', t: 'لسّا معه' }] }); }); }); return f; }
function snPick(v, rec) { var m = {}; (rec.items || []).forEach(function (x) { var l = snOut(x).filter(function (y) { return v['s_' + y.c] === '1'; }).map(function (y) { return y.c; }); if (l.length)
m[x.pid] = l; }); return m; }
function snCheck(v, rec) {
var m = qtyMap(v, rec), P = snPick(v, rec);
for (var i = 0; i < (rec.items || []).length; i++) {
var x = rec.items[i], q = Math.min(m[x.pid] || 0, left(x)), all = snOut(x), n = (P[x.pid] || []).length;
if (!all.length)
continue;
if (n > q)
return { error: 'كتبت ' + q + ' من «' + (x.name || x.barcode) + '» واخترت ' + n + ' رقم. خلّي يلي لسّا معه «لسّا معه»', field: 'q_' + x.pid };
if (all.length - n > left(x) - q)
return { error: 'اختار رقم القطعة من «' + (x.name || x.barcode) + '»', field: 's_' + all[0].c };
}
return null;
}
function onBack(rec) {
return __awaiter(this, void 0, void 0, function () {
var f, v, r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
f = qtyFields(rec).concat(snFields(rec, 'رجعت'));
if (rec.kind === 'maintenance')
f.push({ k: 'cost', label: 'كلفة الصيانة (فاضي = بلا كلفة)', type: 'number', placeholder: '0', attrs: { 'data-fx-usd-hint': '#gcu-cur' } }, { k: 'currency', label: 'العملة', options: [{ v: 'usd', t: 'دولار $' }, { v: 'syp', t: 'ليرة سورية S.P' }], attrs: { id: 'gcu-cur' } }, { k: 'paid', label: 'الكلفة', options: [{ v: '0', t: '⏳ لسّا ما اندفعت' }, { v: '1', t: '✅ اندفعت هلّق' }] });
return [4, g.GMTAsk.form('كم قطعة رجعت من «' + rec.holder_name + '»؟' + ((rec.items || []).some(function (x) { return !x.held && left(x) > 0; }) ? ' بترجع عمخزون الفرع.' : ' بترجع على ' + brn(rec.branch_key) + ' وبتبطّل مجمّدة (العدد ما بيتغيّر لأنّها محسوبة عليها من الأوّل).'), { title: '↩️ رجوع — ' + rec.no, okText: 'سجّل الرجوع', fields: f,
submit: function (x) { if (!Object.keys(qtyMap(x, rec)).length && !(Number(x.cost) > 0))
return { error: 'اكتب كمّية', field: f[0].k }; return snCheck(x, rec) || true; } })];
case 1:
v = _a.sent();
if (!v)
return [2];
return [4, giveBack(rec, qtyMap(v, rec), Number(v.cost) > 0 ? { amount: Number(v.cost), currency: v.currency, paid: v.paid === '1' } : null, snPick(v, rec))];
case 2:
r = _a.sent();
DIRTY = true;
toast('↩️ رجعت ' + r.n + ' قطعة' + (Number(v.cost) > 0 ? ' · انسجّل مصروف صيانة' : '') + (r.bad.length ? ' · ' + r.bad.length + ' فشل' : ''), r.bad.length ? 'warning' : 'ok');
refresh();
return [2];
}
});
});
}
function onSold(rec) {
return __awaiter(this, void 0, void 0, function () {
var v, r;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, g.GMTAsk.form('شو انباع عند «' + rec.holder_name + '» وسلّم حقّه؟ بتنفتح فاتورة مبيع باسمه — كمّلها بنقطة البيع.', { title: '💵 انباعت — ' + rec.no, okText: 'افتح فاتورة المبيع', fields: qtyFields(rec).concat(snFields(rec, 'انباعت')),
submit: function (x) { return Object.keys(qtyMap(x, rec)).length ? snCheck(x, rec) || true : { error: 'اكتب كمّية', field: qtyFields(rec)[0].k }; } })];
case 1:
v = _a.sent();
if (!v)
return [2];
return [4, sold(rec, qtyMap(v, rec), snPick(v, rec))];
case 2:
r = _a.sent();
DIRTY = true;
changed();
if (!r.sale.length) {
toast('ما رجع شي: ' + r.bad.join(' · '), 'error');
return [2];
}
if (typeof g.posFillCustodySale === 'function') {
if (M)
M.close();
if (DOCV)
DOCV.W.close();
g.posFillCustodySale();
}
else
location.href = 'pos.html?go=custody';
return [2];
}
});
});
}
function openPanel() {
return __awaiter(this, void 0, void 0, function () {
var tb, tabs, my, T;
return __generator(this, function (_a) {
if (!g.GMTModal) {
toast('مكوّن النوافذ ما انحمّل', 'error');
return [2];
}
if (M) {
try {
M.close();
}
catch (_) { }
}
PV = { tab: 'open', q: '' };
tb = function (k, t) { return '<button type="button" data-cu-tab="' + k + '" aria-pressed="' + (PV.tab === k) + '" style="flex:1;min-height:38px;border:1.5px solid ' + (PV.tab === k ? '#0f1219;background:#0f1219;color:#fff' : '#d9dee7;background:#fff;color:#334155') + ';border-radius:10px;font-weight:900;font-family:inherit;cursor:pointer">' + t + '</button>'; };
tabs = function () { return tb('open', 'برّا هلّق') + tb('all', 'السجلّ كلّه'); };
M = g.GMTModal.open({ title: '📋 سجلّ الودائع والإعارة', body: '<div data-cu-tabs style="display:flex;gap:6px;margin-bottom:8px">' + tabs() + '</div><div style="display:flex;gap:6px;margin-bottom:9px"><input data-cu-q type="search" placeholder="دوّر: اسم · رقم · منتج" style="flex:1;min-width:0;border:1.5px solid #d9dee7;border-radius:10px;padding:9px;font-family:inherit;font-size:14px"><button type="button" data-cu-new style="' + BTN + 'background:#D5001C;border-color:#D5001C;color:#fff">➕ جديدة</button></div><div data-cu-list><div style="padding:12px;color:#64748b">جارٍ التحميل…</div></div>', size: 'md', footer: [{ text: 'إغلاق', kind: 'ghost' }], onClose: function () { if (M === my)
M = null; } });
my = M, T = 0;
M.body.addEventListener('input', function (e) { if (!e.target.matches('[data-cu-q]'))
return; PV.q = e.target.value; clearTimeout(T); T = setTimeout(refresh, 250); });
M.body.addEventListener('click', function (e) {
var t = e.target.closest && e.target.closest('[data-cu-tab]');
if (t) {
PV.tab = t.getAttribute('data-cu-tab');
M.body.querySelector('[data-cu-tabs]').innerHTML = tabs();
refresh();
return;
}
if (e.target.closest && e.target.closest('[data-cu-new]')) {
my.close();
if (HOST)
handOut();
else
location.href = 'inventory.html?out=new';
return;
}
act(e);
});
refresh();
return [2];
});
});
}
function act(e) {
return __awaiter(this, void 0, void 0, function () {
var b, id, rec, er_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
b = e.target.closest && e.target.closest('[data-cu-back],[data-cu-sold],[data-cu-doc]');
if (!b)
return [2];
id = b.getAttribute('data-cu-back') || b.getAttribute('data-cu-sold') || b.getAttribute('data-cu-doc');
_a.label = 1;
case 1:
_a.trys.push([1, 8, , 9]);
return [4, list('&id=eq.' + id)];
case 2:
rec = ((_a.sent()) || [])[0];
if (!rec)
return [2];
if (!b.hasAttribute('data-cu-doc')) return [3, 3];
openDoc(rec);
return [3, 7];
case 3:
if (!b.hasAttribute('data-cu-back')) return [3, 5];
return [4, onBack(rec)];
case 4:
_a.sent();
return [3, 7];
case 5: return [4, onSold(rec)];
case 6:
_a.sent();
_a.label = 7;
case 7: return [3, 9];
case 8:
er_1 = _a.sent();
toast('تعذّر: ' + er_1.message, 'error');
return [3, 9];
case 9: return [2];
}
});
});
}
var CON_OPTS = [{ v: '0', t: 'بلا عقد — فاتورة بس' }, { v: '1', t: '📜 مع عقد (بيتوقّع وبيتبصّم)' }], DOCV = null;
function conEv(r) { return ((r && r.log) || []).filter(function (e) { return e && e.act === 'contract' && e.no; }).slice(-1)[0] || null; }
function hasCon(r) { return !!(openEv(r).contract || conEv(r)); }
function docName(r) { var k = kindOf(r); return k === 'loan' ? 'فاتورة إعارة' : k === 'maintenance' ? 'سند تسليم صيانة' : 'فاتورة وديعة'; }
function isNo(code) { return /^CUS-\d{1,8}$/i.test(String(code || '').trim()); }
function lib(src, ok) { return ok() ? Promise.resolve() : new Promise(function (res, rej) { var s = doc.createElement('script'); s.src = src; s.onload = function () { res(); }; s.onerror = function () { rej(new Error('تعذّر تحميل ' + src.split('?')[0])); }; doc.head.appendChild(s); }); }
function openDoc(x) {
return __awaiter(this, void 0, void 0, function () {
var r, V, paint;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!g.GMTModal) {
toast('مكوّن النوافذ ما انحمّل', 'error');
return [2, null];
}
r = x;
if (!(typeof x === 'string')) return [3, 2];
return [4, list('&no=eq.' + encodeURIComponent(x.trim().toUpperCase()))];
case 1:
r = (_a.sent())[0];
if (!r) {
toast('ما في فاتورة بهالرقم: ' + x, 'warning');
return [2, null];
}
_a.label = 2;
case 2:
if (!isAdm() && myBranch() && r.branch_key !== myBranch()) {
toast('هالفاتورة لفرع تاني', 'warning');
return [2, null];
}
if (DOCV) {
try {
DOCV.W.close();
}
catch (_) { }
}
V = { W: null, reload: function () {
return __awaiter(this, void 0, void 0, function () { var n; return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, list('&id=eq.' + r.id).catch(function () { return []; })];
case 1:
n = (_a.sent())[0];
if (n) {
r = n;
paint();
}
return [2];
}
}); });
} };
paint = function () {
var due = dueOf(r), op = r.status === 'open', o = openEv(r), c = conEv(r), adm = isAdm();
V.W.body.innerHTML = '<div data-cu-view="' + esc(r.no) + '"><div style="display:flex;gap:8px;align-items:baseline;flex-wrap:wrap"><b style="font-size:17px;flex:1 1 140px">' + esc(r.holder_name) + '</b><span style="font-size:12.5px;font-weight:900;color:' + (!op ? '#15803d' : isLate(r) ? '#b91c1c' : '#0e7490') + '">' + (!op ? '✅ مسكّرة' : isLate(r) ? '⏰ متأخّرة' : 'لسّا عنده') + '</span></div>' +
'<div style="font-size:12.5px;color:#64748b;font-weight:700;line-height:1.9">' + esc((KIND[kindOf(r)] || ['', r.kind])[1]) + ' · من ' + esc(brn(r.branch_key)) + ' · <span dir="ltr">' + esc(givenOf(r)) + '</span>' + (due ? ' · بيرجع <span dir="ltr">' + esc(due) + '</span>' : '') + (r.holder_phone ? ' · <span dir="ltr">' + esc(r.holder_phone) + '</span>' : '') + (o.before ? '' : '') + (o.value ? ' · القيمة المتّفق عليها <span dir="ltr">' + esc(o.value) + '$</span>' : '') + (r.note ? '<br>' + esc(r.note) : '') + '</div>' +
(r.items || []).map(function (i) { var b = Number(i.back) || 0, s = Number(i.sold) || 0; return '<div style="display:flex;gap:8px;border-top:1px solid #eef2f7;padding:7px 0;font-size:13.5px"><span style="flex:1;min-width:0">' + esc(i.name || i.barcode) + (b || s ? '<br><small style="color:#64748b">' + (b ? 'رجع ' + b : '') + (b && s ? ' · ' : '') + (s ? 'انباع ' + s : '') + ' · باقي عنده ' + left(i) + '</small>' : '') + (i.sn || []).map(function (y) { return '<br><small data-sn="' + esc(y.c) + '" style="color:#334155;font-weight:800"><span dir="ltr">' + esc(y.c) + '</span>' + (y.st ? ' · ' + (y.st === 'sold' ? 'انباعت' : 'رجعت') : '') + '</small>'; }).join('') + '</span><b>× ' + i.qty + '</b></div>'; }).join('') +
'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px"><button type="button" data-doc-print style="' + BTN + 'flex:1 1 130px;background:#0f1219;color:#fff">🖨️ اطبع الفاتورة</button><button type="button" data-doc-slip style="' + BTN + 'flex:1 1 130px">🧾 ورقة صغيرة</button>' +
(r.kind !== 'maintenance' && (adm || c) ? '<button type="button" data-doc-con style="' + BTN + 'flex:1 1 130px"' + (adm ? '' : ' disabled title="العقود للإدارة"') + '>📜 ' + (c ? 'اطبع العقد' : hasCon(r) ? 'اعمل العقد واطبعه' : 'اعمله عقد') + '</button>' : '') + '</div>' +
(c ? '<div style="font-size:12px;color:#64748b;font-weight:700;margin-top:5px">رقم العقد <span dir="ltr" data-doc-conno>' + esc(c.no) + '</span></div>' : '') +
(op ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">' + actBtns(r) + '</div>' : '') +
(op && (r.items || []).some(function (i) { return snOut(i).length < left(i); }) ? '<button type="button" data-doc-sn style="' + BTN + 'width:100%;margin-top:6px">سجّل رقم قطعة (سيريال)</button>' : '') +
(adm ? '<button type="button" data-doc-given style="' + BTN + 'width:100%;margin-top:6px">📅 غيّر التاريخ يلي أعطيته فيه</button>' : '') +
'<details style="margin-top:10px"><summary style="cursor:pointer;font-weight:900;font-size:12.5px">شو صار فيها</summary>' + (r.log || []).map(function (e) { return '<div style="font-size:12px;color:#475569;line-height:1.9"><span dir="ltr">' + esc(String(e.at || '').slice(0, 16).replace('T', ' ')) + '</span> · ' + esc(e.txt || e.act) + (e.by ? ' — ' + esc(e.by) : '') + '</div>'; }).join('') + '</details></div>';
};
V.W = g.GMTModal.open({ id: 'gmt-custody-doc', title: '🧾 ' + docName(r) + ' ' + r.no, size: 'md', body: '', footer: [{ text: 'إغلاق', kind: 'ghost' }], onClose: function () { if (DOCV === V)
DOCV = null; } });
DOCV = V;
paint();
V.W.body.addEventListener('click', function (e) {
return __awaiter(this, void 0, void 0, function () {
var v, cur, er_2, I, sv, er_3, ps, er_4, p, win, er_5;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!(e.target.closest && e.target.closest('[data-doc-given]'))) return [3, 7];
return [4, g.GMTAsk.form('أيّ يوم أعطيتها لـ«' + r.holder_name + '»؟ بيتغيّر عالفاتورة وبالسجلّ.', { title: '📅 تاريخ التسليم — ' + r.no, okText: 'احفظ التاريخ', fields: [{ k: 'd', label: 'التاريخ', type: 'date', value: givenOf(r), attrs: { max: today() } }], submit: function (x) { return x.d && x.d <= today() ? true : { error: 'اختار تاريخ مو بعد اليوم', field: 'd' }; } })];
case 1:
v = _a.sent();
if (!v || v.d === givenOf(r))
return [2];
_a.label = 2;
case 2:
_a.trys.push([2, 5, , 6]);
return [4, list('&id=eq.' + r.id)];
case 3:
cur = (_a.sent())[0] || r;
return [4, rest('PATCH', 'gmt_custody?id=eq.' + r.id, { log: (cur.log || []).concat([Object.assign(ev('given', 'تاريخ التسليم صار ' + v.d + ' (كان ' + givenOf(cur) + ')'), { given: v.d })]) })];
case 4:
_a.sent();
DIRTY = true;
toast('✅ صار التاريخ ' + v.d);
refresh();
return [3, 6];
case 5:
er_2 = _a.sent();
toast('ما انحفظ: ' + er_2.message, 'error');
return [3, 6];
case 6: return [2];
case 7:
if (!(e.target.closest && e.target.closest('[data-doc-sn]'))) return [3, 13];
I = (r.items || []).filter(function (i) { return snOut(i).length < left(i); });
return [4, g.GMTAsk.form('امسح رقم القطعة أو اكتبه. بيبيّن بتاريخ الجهاز إنّها عند «' + r.holder_name + '».', { title: 'رقم قطعة — ' + r.no, okText: 'احفظ الرقم', fields: [{ k: 'sn', label: 'رقم القطعة (S/N أو IMEI)', attrs: { dir: 'ltr', autocomplete: 'off' } }].concat(I.length > 1 ? [{ k: 'pid', label: 'لأيّ منتج', options: I.map(function (i) { return { v: String(i.pid), t: i.name || i.barcode }; }) }] : []), submit: function (x) { return String(x.sn || '').trim() ? true : { error: 'اكتب الرقم', field: 'sn' }; } })];
case 8:
sv = _a.sent();
if (!sv)
return [2];
_a.label = 9;
case 9:
_a.trys.push([9, 11, , 12]);
return [4, addSerial(r, sv.sn, sv.pid || (I[0] && I[0].pid))];
case 10:
r = _a.sent();
DIRTY = true;
toast('انحفظ رقم القطعة');
paint();
refresh();
return [3, 12];
case 11:
er_3 = _a.sent();
toast(er_3.message, 'error');
return [3, 12];
case 12: return [2];
case 13:
ps = e.target.closest && e.target.closest('[data-doc-slip]');
if (!ps) return [3, 18];
if (ps.disabled)
return [2];
ps.disabled = true;
_a.label = 14;
case 14:
_a.trys.push([14, 16, , 17]);
return [4, printSlip(r)];
case 15:
_a.sent();
return [3, 17];
case 16:
er_4 = _a.sent();
toast('تعذّر: ' + er_4.message, 'error');
return [3, 17];
case 17:
ps.disabled = false;
return [2];
case 18:
p = e.target.closest && e.target.closest('[data-doc-print],[data-doc-con]');
if (!p)
return [2, act(e)];
if (p._busy || p.disabled)
return [2];
p._busy = true;
p.disabled = true;
win = null;
try {
win = g.open('', '_blank');
}
catch (_) { }
_a.label = 19;
case 19:
_a.trys.push([19, 25, , 26]);
if (!p.hasAttribute('data-doc-print')) return [3, 21];
return [4, printDoc(r, win)];
case 20:
_a.sent();
return [3, 24];
case 21: return [4, makeContract(r)];
case 22:
r = _a.sent();
return [4, printContract(r, win)];
case 23:
_a.sent();
paint();
refresh();
_a.label = 24;
case 24: return [3, 26];
case 25:
er_5 = _a.sent();
try {
if (win)
win.close();
}
catch (_) { }
toast('تعذّر: ' + er_5.message, 'error');
return [3, 26];
case 26:
p._busy = false;
p.disabled = false;
return [2];
}
});
});
});
return [2, V.W];
}
});
});
}
function makeContract(r) {
return __awaiter(this, void 0, void 0, function () {
var row, no;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!isAdm())
throw new Error('العقود للإدارة بس');
return [4, list('&id=eq.' + r.id)];
case 1:
r = (_a.sent())[0] || r;
if (conEv(r))
return [2, r];
return [4, rest('POST', 'contracts', { contract_type: 'custody', party_name: r.holder_name, created_by: who() || null, app_version: 'custody ' + r.no, details: Object.assign({ custodyNo: r.no }, conData(r)) })];
case 2:
row = ((_a.sent()) || [])[0];
if (!row || row.id == null)
throw new Error('ما انسجّل العقد');
no = 'GMT-C-' + String(row.id).padStart(5, '0');
return [4, rest('PATCH', 'contracts?id=eq.' + row.id, { contract_no: no })];
case 3:
_a.sent();
return [4, rest('PATCH', 'gmt_custody?id=eq.' + r.id, { log: (r.log || []).concat([Object.assign(ev('contract', 'انعمل العقد ' + no), { no: no })]) })];
case 4: return [2, ((_a.sent()) || [])[0] || r];
}
});
});
}
function conData(r) {
var o = openEv(r);
return { standalone: kindOf(r) === 'loan' ? 'loan' : 'consign', custodyNo: r.no, companyName: 'شركة جنرال ميديا تيك General Media Tech', companyRep: r.created_by || '', holderName: r.holder_name, holderPhone: r.holder_phone || '', branch: brn(r.branch_key), handDate: givenOf(r), dueDate: dueOf(r),
items: (r.items || []).map(function (i) { return [i.name || i.barcode, (i.sn || []).map(function (y) { return y.c; }).join(' · '), i.qty, ''].map(function (v) { return String(v).replace(/[|\n]/g, ' '); }).join(' | '); }).join('\n'), totalValue: o.value ? o.value + ' $' : '', jurisdictionCity: 'حلب', notes: r.note || '' };
}
function bar(no) {
return __awaiter(this, void 0, void 0, function () { var c, _2; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 3, , 4]);
return [4, lib('lib/JsBarcode.all.min.js?v=20261003', function () { return !!g.JsBarcode; })];
case 1:
_a.sent();
return [4, lib("old/gmt-labels.js?v=20261215b3051", function () { return !!g.GMTBarcodeSvg; })];
case 2:
_a.sent();
c = doc.createElement('canvas');
return [2, g.GMTBarcodeSvg.draw(c, no, { height: 44, width: 2 }) ? c.toDataURL('image/png') : ''];
case 3:
_2 = _a.sent();
return [2, ''];
case 4: return [2];
}
}); });
}
function shell(title, inner) { var base = location.href.replace(/[^\/]*([?#].*)?$/, ''); return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>' + esc(title) + '</title><base href="' + esc(base) + '"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;800;900&display=swap"><link rel="stylesheet" href="css/style.css?v=20261010b"><style>@page{size:A4;margin:8mm}#actions{display:none}@media print{.sheet{position:relative;min-height:270mm;padding:6mm 4mm 14mm}}</style></head><body>' + inner + '</body></html>'; }
function out(win, title, inner) {
return __awaiter(this, void 0, void 0, function () { return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, lib("old/gmt-print-open.js?v=20261215b3061", function () { return !!g.GMTPrintOpen; })];
case 1:
_a.sent();
return [2, g.GMTPrintOpen(shell(title, inner), { win: win, say: function (m) { toast(m, 'error'); } })];
}
}); });
}
function docHTML(r, img) {
var due = dueOf(r), k = kindOf(r), n = (r.items || []).reduce(function (t, i) { return t + (Number(i.qty) || 0); }, 0);
return '<div class="sheet"><div class="c-head"><div class="logo">General Media Tech<small>جنرال ميديا تيك — ' + esc(docName(r)) + '</small></div><div class="meta">الرقم: <b style="color:#C00012" dir="ltr">' + esc(r.no) + '</b><br>التاريخ: <span dir="ltr">' + esc(givenOf(r)) + '</span>' + (img ? '<img src="' + img + '" alt="">' : '') + '</div></div>' +
'<div class="c-title">' + esc(docName(r)) + '<small>' + (k === 'maintenance' ? 'قطع مسلَّمة للصيانة' : 'بضاعة مسلَّمة على سبيل الأمانة — ليست فاتورة بيع') + '</small></div>' +
'<table class="c-data"><tr><td class="k">' + (k === 'maintenance' ? 'جهة الصيانة' : 'المستلِم') + '</td><td>' + esc(r.holder_name) + (r.holder_phone ? ' — <span dir="ltr">' + esc(r.holder_phone) + '</span>' : '') + '</td></tr><tr><td class="k">سُلّمت من</td><td>' + esc(brn(r.branch_key)) + (r.created_by ? ' — بيد: ' + esc(r.created_by) : '') + '</td></tr>' + (due ? '<tr><td class="k">موعد الإعادة</td><td dir="ltr" style="text-align:right">' + esc(due) + '</td></tr>' : '') + (conEv(r) ? '<tr><td class="k">رقم العقد</td><td dir="ltr" style="text-align:right">' + esc(conEv(r).no) + '</td></tr>' : '') + (r.note ? '<tr><td class="k">ملاحظة</td><td>' + esc(r.note) + '</td></tr>' : '') + '</table>' +
'<table class="c-data c-table"><tr><th style="width:8%">م</th><th>الصنف</th><th style="width:26%">الباركود</th><th style="width:12%">الكمية</th></tr>' + (r.items || []).map(function (i, x) { return '<tr><td style="text-align:center">' + (x + 1) + '</td><td>' + esc(i.name) + ((i.sn || []).length ? '<br><small dir="ltr">S/N: ' + i.sn.map(function (y) { return esc(y.c); }).join(' · ') + '</small>' : '') + '</td><td dir="ltr" style="text-align:center">' + esc(i.barcode) + '</td><td style="text-align:center;font-weight:900">' + i.qty + '</td></tr>'; }).join('') + '<tr><td colspan="3" style="font-weight:900">المجموع</td><td style="text-align:center;font-weight:900">' + n + '</td></tr></table>' +
(k === 'maintenance' ? '' : '<div class="c-note">هذه القطع مُلك لشركة جنرال ميديا تيك، وهي أمانة عند المستلِم حتى إعادتها' + (k === 'loan' ? '' : ' أو تسديد ثمنها') + '.</div>') +
'<div class="sign-grid"><div class="sign-box"><span class="role">المستلِم</span><div class="ln">الاسم: ' + esc(r.holder_name) + '</div><div class="ln">التوقيع: ____________________</div></div><div class="sign-box"><span class="role">عن الشركة</span><div class="ln">الاسم: ' + (esc(r.created_by) || '________________') + '</div><div class="ln">التوقيع والختم: ____________________</div></div></div></div>';
}
function printDoc(r, win) {
return __awaiter(this, void 0, void 0, function () { var _a, _b, _c, _d; return __generator(this, function (_e) {
switch (_e.label) {
case 0:
_a = out;
_b = [win, docName(r) + ' ' + r.no];
_c = docHTML;
_d = [r];
return [4, bar(r.no)];
case 1: return [2, _a.apply(void 0, _b.concat([_c.apply(void 0, _d.concat([_e.sent()]))]))];
}
}); });
}
function printSlip(r) {
return __awaiter(this, void 0, void 0, function () {
var k, mt;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, lib("old/gmt-stock-slip.js?v=20261215b3061", function () { return !!g.GMTStockSlip; })];
case 1:
_a.sent();
k = kindOf(r), mt = k === 'maintenance';
return [2, g.GMTStockSlip.open({ title: docName(r), ref: r.no, info: [[mt ? 'جهة الصيانة' : 'المستلِم', r.holder_name], ['الهاتف', r.holder_phone], ['سُلّمت من', brn(r.branch_key)], ['التاريخ', givenOf(r)], ['موعد الإعادة', dueOf(r)]],
items: (r.items || []).map(function (i) { return { name: i.name || i.barcode, barcode: i.barcode, qty: i.qty }; }), foot: mt ? '' : 'هذه القطع مُلك لشركة جنرال ميديا تيك، وهي أمانة عند المستلِم حتى إعادتها' + (k === 'loan' ? '' : ' أو تسديد ثمنها') + '.', sign: ['توقيع المستلِم', 'عن الشركة'] })];
}
});
});
}
function contractHTML(r) {
return __awaiter(this, void 0, void 0, function () {
var T, d, _a, _b, _c;
var _d;
return __generator(this, function (_e) {
switch (_e.label) {
case 0:
g.GMTContracts = g.GMTContracts || { _l: [], register: function (t) { this._l.push(t); }, get types() { return this._l; } };
T = function () { return (g.GMTContracts.types || []).filter(function (t) { return t.id === 'custody'; })[0]; };
return [4, lib('js/contracts/custody.js?v=20261215b363', function () { return !!T(); })];
case 1:
_e.sent();
_b = (_a = Object).assign;
_c = [conData(r)];
_d = { __no: conEv(r).no, __date: givenOf(r) };
return [4, bar(r.no)];
case 2:
d = _b.apply(_a, _c.concat([(_d.__barcode = _e.sent(), _d.__user = who(), _d)]));
return [2, ['company', 'client'].map(function (c) { return T().render(d, c, { esc: esc }); }).join('')];
}
});
});
}
function printContract(r, win) {
return __awaiter(this, void 0, void 0, function () { var _a, _b; return __generator(this, function (_c) {
switch (_c.label) {
case 0:
_a = out;
_b = [win, 'عقد ' + r.no];
return [4, contractHTML(r)];
case 1: return [2, _a.apply(void 0, _b.concat([_c.sent()]))];
}
}); });
}
function nameKey(n) { return String(n || '').trim().replace(/\s+/g, ' ').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي'); }
function r2(n) { return Math.round(n * 100) / 100; }
function outOf(rows, costOf, branch, pid) {
var O = { qty: 0, value: 0, noCost: 0, heldQty: 0, heldValue: 0, addQty: 0, addValue: 0, addNoCost: 0, late: 0, recs: 0, people: [], branches: {}, prods: {} }, by = {};
(rows || []).forEach(function (r) {
if (!r || r.status !== 'open' || (branch && r.branch_key !== branch))
return;
var its = (r.items || []).filter(function (x) { return left(x) > 0 && (!pid || String(x.pid) === String(pid)); });
if (!its.length)
return;
var k = nameKey(r.holder_name), P = by[k] || (by[k] = { name: String(r.holder_name || '').trim(), phone: r.holder_phone || '', qty: 0, value: 0, late: false, since: givenOf(r), items: [], lines: [], kinds: {} });
var B = O.branches[r.branch_key] || (O.branches[r.branch_key] = { key: r.branch_key, qty: 0, value: 0, held: 0, heldValue: 0, prods: {} });
O.recs++;
if (isLate(r)) {
O.late++;
P.late = true;
}
if (givenOf(r) < P.since)
P.since = givenOf(r);
P.kinds[kindOf(r)] = 1;
its.forEach(function (x) {
var q = left(x), id = String(x.pid), c = Number(costOf ? costOf(id) : 0) || 0, G = O.prods[id] || (O.prods[id] = { qty: 0, by: {} });
O.qty += q;
P.qty += q;
B.qty += q;
G.qty += q;
G.by[P.name] = (G.by[P.name] || 0) + q;
if (c > 0) {
O.value += q * c;
P.value += q * c;
B.value += q * c;
}
else
O.noCost += q;
if (x.held) {
O.heldQty += q;
B.held += q;
B.prods[id] = (B.prods[id] || 0) + q;
if (c > 0) {
O.heldValue += q * c;
B.heldValue += q * c;
}
}
else {
O.addQty += q;
if (c > 0)
O.addValue += q * c;
else
O.addNoCost += q;
}
P.items.push((x.name || x.barcode || '') + ' × ' + q);
P.lines.push({ pid: id, name: x.name || x.barcode || '', qty: q, branch: r.branch_key, kind: kindOf(r), due: dueOf(r), late: isLate(r), no: noOf(r) });
});
});
O.value = r2(O.value);
O.heldValue = r2(O.heldValue);
O.addValue = r2(O.addValue);
Object.keys(O.branches).forEach(function (k) { O.branches[k].value = r2(O.branches[k].value); O.branches[k].heldValue = r2(O.branches[k].heldValue); });
O.people = Object.keys(by).map(function (k) { by[k].value = r2(by[k].value); return by[k]; }).sort(function (a, b) { return (b.late - a.late) || b.qty - a.qty; });
return O;
}
function lateCount() {
return __awaiter(this, void 0, void 0, function () { return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, list('&status=eq.open')];
case 1: return [2, (_a.sent()).filter(function (r) { return isLate(r) && (r.items || []).some(function (x) { return left(x) > 0; }); }).length];
}
}); });
}
var HOST = null, LAST = null, ROWS = null, DIRTY = false;
function changed() { if (!HOST || !DIRTY)
return; DIRTY = false; mountOut(HOST); try {
if (HOST.onChange)
HOST.onChange();
}
catch (_) { } }
function brn(k) {
try {
if (HOST && HOST.brName) {
var a = HOST.brName(k);
if (a && a !== k)
return a;
}
}
catch (_) { }
try {
var L = (g.GMTBranch && g.GMTBranch.list) ? g.GMTBranch.list() : [], b = L.filter(function (x) { return x.key === k; })[0];
if (b && b.name)
return b.name;
}
catch (_) { }
try {
return (g.GMTBranch && g.GMTBranch.names && g.GMTBranch.names()[k]) || k;
}
catch (_) {
return k;
}
}
function pcs(n) { return n === 1 ? 'قطعة' : n === 2 ? 'قطعتين' : n + (n <= 10 ? ' قطع' : ' قطعة'); }
function compute(branch, pid) {
var P = {};
((HOST && HOST.products()) || []).forEach(function (p) { P[String(p.id)] = p; });
return outOf(ROWS || [], function (id) { return P[id] ? Number(P[id].cost_price != null ? P[id].cost_price : P[id].costPrice) : 0; }, isAdm() ? (branch || '') : myBranch(), pid);
}
function mountOut(h) {
return __awaiter(this, void 0, void 0, function () {
var e_2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
HOST = h;
if (!h.el)
return [2];
bindOut(h.el);
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, list('&status=eq.open')];
case 2:
ROWS = _a.sent();
return [3, 4];
case 3:
e_2 = _a.sent();
h.el.innerHTML = '<div data-out-err style="' + CARD + 'color:#b45309;font-weight:800">🤝 عند ناس: ما قدرنا نجيبها — <button type="button" data-out-retry style="' + BTN + '">جرّب كمان مرّة</button></div>';
return [2];
case 4:
paintOut();
try {
if (h.onData)
h.onData();
}
catch (_) { }
return [2];
}
});
});
}
function paintOut() {
if (!HOST || !HOST.el || !ROWS)
return null;
var el = HOST.el, adm = isAdm(), O = LAST = compute();
var brs = Object.keys(O.branches).map(function (k) { return O.branches[k]; }).sort(function (a, b) { return b.qty - a.qty; });
el.innerHTML = '<div data-out-card style="' + CARD + '"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
(O.qty ? '<button type="button" data-cust-who="" data-cust-br="" title="اضغط لتشوف مع مين" style="' + BTN + 'flex:1 1 170px;text-align:right;border-color:#a5f3fc;background:#ecfeff;font-size:14px">' + (O.heldQty === O.qty ? '🧊 مجمّد عند ناس' : '🤝 عند ناس') + ': <span data-out-qty>' + O.qty + '</span> قطعة <span style="color:#0e7490;font-size:12px">— مع مين؟</span></button>' : '<b style="flex:1 1 150px;font-size:14px">🤝 عند ناس</b>') +
(O.late ? '<span data-out-late style="background:#fee2e2;color:#991b1b;border-radius:99px;padding:3px 9px;font-size:11.5px;font-weight:900">⏰ ' + O.late + ' فات موعدها</span>' : '') +
'<button type="button" data-out-new style="' + BTN + 'background:#0f1219;color:#fff">➕ سلّم معدّات لحدا</button><button type="button" data-out-log style="' + BTN + '">📋 السجلّ</button></div>' +
(O.qty && adm ? '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">' + brs.map(function (b) { return '<button type="button" data-cust-who="" data-cust-br="' + esc(b.key) + '" data-out-br="' + esc(b.key) + '" style="border:1.5px solid #e2e8f0;background:#fff;border-radius:999px;padding:6px 12px;min-height:36px;font-family:inherit;font-size:12.5px;font-weight:800;color:#334155;cursor:pointer">من ' + esc(brn(b.key)) + ': <b>' + b.qty + '</b></button>'; }).join('') + '</div>' : '') +
'<div style="font-size:12px;color:#64748b;font-weight:700;line-height:1.8;margin-top:6px">' + (O.qty ? 'مع ' + (O.people.length === 1 ? 'شخص واحد' : O.people.length === 2 ? 'شخصين' : O.people.length + ' أشخاص') + (adm ? ' · قيمتها بالكلفة <b data-out-value dir="ltr" style="color:#0f172a">' + O.value.toFixed(2) + '$</b>' + (O.noCost ? ' (+ ' + O.noCost + ' قطعة بلا كلفة)' : '') : '') + (O.heldQty ? ' · <span data-out-held>' + (O.heldQty === O.qty ? 'كلّها' : O.heldQty + ' منها') + ' مجمّدة: محسوبة على ' + esc(brs.filter(function (b) { return b.held; }).map(function (b) { return brn(b.key); }).join(' و')) + ' بس برّاها ومو للبيع، ولمّا ترجع بترجع لعندها</span>.' : ' · مو من المتاح للبيع، بس لسّا إلنا.') : 'ما في شي برّا هلّق. المعدّات يلي بتعطيها لحدا بتطلع من المتاح للبيع وبتضلّ محسوبة هون.') + '</div></div>';
return O;
}
function heldByBranch() { var O = ROWS ? compute() : null, m = {}; if (O)
Object.keys(O.branches).forEach(function (k) { if (O.branches[k].held)
m[k] = O.branches[k].held; }); return m; }
function outByBranch() { var O = ROWS ? compute() : null, m = {}; if (O)
Object.keys(O.branches).forEach(function (k) { m[k] = O.branches[k].qty; }); return m; }
function badge(pid, branch) {
if (!LAST || !LAST.prods[String(pid)])
return '';
var n = branch ? ((compute(branch, pid).prods[String(pid)] || {}).qty || 0) : LAST.prods[String(pid)].qty;
if (!n)
return '';
return '<button type="button" data-cust-who="' + esc(pid) + '" data-cust-br="' + esc(branch || '') + '" title="' + n + ' عند ناس — اضغط لتشوف مع مين" style="border:1px solid #a5f3fc;background:#ecfeff;color:#0e7490;border-radius:99px;padding:3px 9px;min-height:28px;font-family:inherit;font-size:11.5px;font-weight:900;cursor:pointer;white-space:nowrap">🤝 ' + n + ' عند ناس</button>';
}
function prodHTML(pid) {
var G = LAST && LAST.prods[String(pid)];
if (!G)
return '';
return '<button type="button" data-cust-who="' + esc(pid) + '" data-cust-br="" data-cust-prod style="display:block;width:100%;box-sizing:border-box;text-align:right;margin:8px 0;padding:9px 11px;min-height:40px;background:#ecfeff;border:1px solid #a5f3fc;border-radius:10px;font-family:inherit;font-size:13px;color:#0f172a;cursor:pointer">🤝 عند ناس <b>' + G.qty + '</b>: ' +
Object.keys(G.by).map(function (n) { return esc(n) + ' × <b>' + G.by[n] + '</b>'; }).join(' · ') + '</button>';
}
function openWho(o) {
if (!g.GMTModal || !HOST)
return null;
o = o || {};
var O = compute(o.branch, o.pid), adm = isAdm(), pr = o.pid ? (HOST.products() || []).filter(function (p) { return String(p.id) === String(o.pid); })[0] : null;
var multi = !o.branch && Object.keys(O.branches).length > 1;
var W = g.GMTModal.open({ id: 'gmt-custwho', title: '🤝 عند ناس' + (o.branch ? ' — من ' + brn(o.branch) : '') + ': ' + pcs(O.qty), size: 'md', body: '<div data-who>' +
(pr ? '<div style="font-weight:800;font-size:13px;color:#475569;margin-bottom:6px">' + esc(pr.name) + '</div>' : '') +
(O.people.length ? O.people.map(function (p) {
return '<div data-out-person style="border:1px solid #e5e7eb;border-radius:12px;padding:10px 12px;margin-bottom:8px"><div style="display:flex;gap:8px;align-items:baseline;flex-wrap:wrap"><b style="font-size:15px;flex:1 1 120px">' + esc(p.name) + '</b><b data-who-n style="font-size:15px;color:#0e7490">' + pcs(p.qty) + '</b></div>' +
'<div style="font-size:12px;color:#64748b;font-weight:700">' + (p.late ? '<b style="color:#b91c1c">⏰ متأخّر</b> · ' : '') + 'من <span dir="ltr">' + esc(String(p.since).slice(0, 10)) + '</span>' + (p.phone ? ' · <span dir="ltr">' + esc(p.phone) + '</span>' : '') + (adm && p.value ? ' · بالكلفة <span dir="ltr">' + p.value.toFixed(2) + '$</span>' : '') + '</div>' +
p.lines.map(function (x) { return '<div style="display:flex;gap:8px;font-size:13px;line-height:1.7;margin-top:5px;border-top:1px dashed #eef2f7;padding-top:5px"><span style="flex:1;min-width:0">' + (KIND[x.kind] || ['📦'])[0] + ' ' + (pr ? esc((KIND[x.kind] || ['', ''])[1]) : esc(x.name)) + (multi ? ' <span style="color:#64748b;font-size:11.5px">· من ' + esc(brn(x.branch)) + '</span>' : '') + (x.due ? ' <span style="color:' + (x.late ? '#b91c1c' : '#64748b') + ';font-size:11.5px">· بيرجع <span dir="ltr">' + esc(x.due) + '</span></span>' : '') + '</span><b>× ' + x.qty + '</b></div>'; }).join('') + '</div>';
}).join('') + '<button type="button" data-out-open style="' + BTN + 'width:100%">↩️ سجّل رجوع أو بيع</button>' : '<div style="padding:12px;color:#64748b">ما في شي برّا.</div>') + '</div>' });
W.body.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-out-open]')) {
W.close();
openPanel();
} });
return W;
}
var CARD = 'background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:12px 14px;font-family:inherit;', BTN = 'border:1.5px solid #0f1219;background:#fff;color:#0f1219;border-radius:10px;padding:7px 11px;min-height:36px;font-family:inherit;font-weight:900;font-size:12.5px;cursor:pointer;';
function bindOut(el) {
if (!el.__outBound) {
el.__outBound = true;
el.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-out-new],[data-out-retry],[data-out-log]'); if (!b)
return; if (b.hasAttribute('data-out-new'))
handOut();
else if (b.hasAttribute('data-out-log'))
openPanel();
else
mountOut(HOST); });
}
if (!doc.__custWho) {
doc.__custWho = true;
doc.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-cust-who]'); if (!b)
return; e.preventDefault(); e.stopPropagation(); openWho({ pid: b.getAttribute('data-cust-who') || '', branch: b.getAttribute('data-cust-br') || '' }); }, true);
}
}
function handOut() {
if (!g.GMTModal || !HOST) {
toast('الشاشة لسّا عم تتحمّل — جرّب بعد ثانية', 'warning');
return;
}
var adm = isAdm(), brs = [];
try {
brs = (g.GMTBranch && g.GMTBranch.list) ? g.GMTBranch.list('local') : [];
}
catch (_) { }
var S = { br: myBranch() || (brs[0] && brs[0].key) || '', items: [], busy: false }, IN = 'width:100%;box-sizing:border-box;border:1.5px solid #d9dee7;border-radius:10px;padding:10px;font-family:inherit;font-size:14px;font-weight:700;background:#fff;color:#0f172a', LB = 'display:block;font-size:12px;font-weight:900;color:#475569;margin:10px 0 4px';
if (adm && brs.length && !brs.some(function (b) { return b.key === S.br; }))
S.br = brs[0].key;
var given = function () { var c = W && W.body.querySelector('[data-ho-given]'); return (c && c.value) || today(); };
var isM = function () { var c = W && W.body.querySelector('[data-ho-kind]'); return !!(c && c.value === 'maintenance'); };
var before = function () { return adm && !isM() && given() < today(); }, SV = function () { return isM() ? 'سلّم وطلّعها من المخزون' : 'سلّم وسجّلها عنده'; };
var qtyAt = function (p) { return Math.max(0, (Number(p[S.br] != null ? p[S.br] : (p.quantities || p.qty || {})[S.br]) || 0) - heldQty(ROWS, p.id, S.br)); };
var maxOf = function (p) { return before() ? 999 : qtyAt(p); };
var W = g.GMTModal.open({ id: 'gmt-handout', title: '➕ فاتورة جديدة: وديعة أو إعارة', size: 'md', body: '<div data-ho>' +
'<label style="' + LB + '">لشو؟</label><select data-ho-kind style="' + IN + '"><option value="loan">🎥 إعارة (تصوير/استعمال) — بترجع</option><option value="consign">🤝 وديعة عنده — ممكن تنباع</option><option value="maintenance">🔧 صيانة</option></select>' +
(adm && brs.length ? '<label style="' + LB + '">من أيّ فرع طالعة؟</label><select data-ho-br style="' + IN + '">' + brs.map(function (b) { return '<option value="' + esc(b.key) + '"' + (b.key === S.br ? ' selected' : '') + '>' + esc(b.name) + '</option>'; }).join('') + '</select>' : '') +
'<label style="' + LB + '">إيمتى أعطيته ياهن؟</label><div data-ho-days style="display:flex;gap:6px;flex-wrap:wrap">' + [[today(), 'اليوم'], [dayAgo(1), 'امبارح']].map(function (d, i) { return '<button type="button" data-ho-day="' + d[0] + '" aria-pressed="' + (i ? 'false' : 'true') + '" style="' + BTN + 'flex:1 1 70px;' + (i ? '' : 'background:#0f1219;color:#fff') + '">' + d[1] + '</button>'; }).join('') + '<input data-ho-given type="date" aria-label="تاريخ التسليم" max="' + today() + '" value="' + today() + '" style="' + IN + ';flex:2 1 140px;width:auto;min-width:0"></div>' +
'<label style="' + LB + '">شو القطع؟</label><input data-ho-q type="search" placeholder="اكتب اسم المنتج أو الباركود" style="' + IN + '"><div data-ho-res></div><div data-ho-items></div>' +
'<label style="' + LB + '">مع مين؟</label><input data-ho-name maxlength="80" placeholder="اسم الشخص" style="' + IN + '" list="gmt-ho-people"><datalist id="gmt-ho-people">' + ((LAST && LAST.people) || []).map(function (p) { return '<option value="' + esc(p.name) + '">'; }).join('') + '</datalist>' +
'<label style="' + LB + '">هاتفه (اختياري)</label><input data-ho-phone type="tel" dir="ltr" style="' + IN + '">' +
'<label style="' + LB + '">إيمتى بيرجّعها؟ (اختياري — بيذكّرك إذا تأخّر)</label><input data-ho-due type="date" min="' + today() + '" style="' + IN + '">' +
(adm ? '<label style="' + LB + '">العقد</label><select data-ho-con style="' + IN + '">' + CON_OPTS.map(function (x) { return '<option value="' + x.v + '">' + x.t + '</option>'; }).join('') + '</select><div data-ho-valw style="display:none"><label style="' + LB + '">قيمتها المتّفق عليها إذا ضاعت $ (اختياري — بتنكتب بالعقد)</label><input data-ho-val type="number" inputmode="decimal" min="0" dir="ltr" style="' + IN + '"></div>' : '') +
'<label style="' + LB + '">ملاحظة (اختياري)</label><input data-ho-note maxlength="200" style="' + IN + '"><div data-ho-err style="color:#b91c1c;font-weight:800;font-size:12.5px;min-height:20px;margin-top:8px"></div>' +
'<button type="button" data-ho-save style="' + BTN + 'width:100%;background:#D5001C;border-color:#D5001C;color:#fff;font-size:14.5px;padding:12px">سلّم وسجّلها عنده</button></div>' });
var q = function (s) { return W.body.querySelector(s); }, err = function (t) { q('[data-ho-err]').textContent = t || ''; };
var norm = function (s) { return String(s || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي'); };
var find = function () {
var t = norm(q('[data-ho-q]').value).trim(), R = q('[data-ho-res]');
if (t.length < 2) {
R.innerHTML = '';
return;
}
var ws = t.split(/\s+/), L = (HOST.products() || []).filter(function (p) { var h = norm([p.name, p.alt_names || p.altNames, p.barcode].join(' ')); return ws.every(function (w) { return h.indexOf(w) >= 0; }); }).sort(function (a, b) { return (maxOf(b) > 0) - (maxOf(a) > 0); }).slice(0, 8);
R.innerHTML = L.length ? L.map(function (p) { var h0 = qtyAt(p), n = maxOf(p); return '<button type="button" data-ho-pick="' + esc(p.id) + '"' + (n ? '' : ' disabled') + ' style="display:flex;width:100%;justify-content:space-between;gap:8px;text-align:right;border:1px solid #e5e7eb;background:' + (n ? '#fff' : '#f8fafc') + ';color:' + (n ? '#0f172a' : '#94a3b8') + ';border-radius:9px;padding:9px 10px;margin-top:5px;font-family:inherit;font-size:13px;font-weight:800;cursor:' + (n ? 'pointer' : 'default') + '"><span>' + esc(p.name) + '</span><span style="white-space:nowrap">' + (h0 ? 'موجود ' + h0 : 'ما في بالفرع') + '</span></button>'; }).join('') : '<div style="color:#64748b;font-size:12.5px;font-weight:700;padding:8px 2px">ما لقينا منتج بهالاسم</div>';
};
var paint = function () { q('[data-ho-items]').innerHTML = S.items.map(function (x, i) { return '<div data-ho-item style="display:flex;gap:7px;align-items:center;background:#f8fafc;border-radius:10px;padding:8px 10px;margin-top:6px"><b style="flex:1;font-size:13px">' + esc(x.name) + '</b><input data-ho-n="' + i + '" type="number" inputmode="numeric" min="1" max="' + x.max + '" value="' + x.qty + '" aria-label="الكمّية" style="width:64px;border:1.5px solid #d9dee7;border-radius:9px;padding:7px;text-align:center;font-family:inherit;font-weight:900"><button type="button" data-ho-del="' + i + '" aria-label="شيل" style="' + BTN + 'padding:4px 10px">✕</button></div>'; }).join(''); };
W.body.addEventListener('input', function (e) { if (e.target.matches('[data-ho-q]'))
find(); if (e.target.matches('[data-ho-n]'))
S.items[+e.target.getAttribute('data-ho-n')].qty = Math.floor(Number(e.target.value) || 0); });
var regiven = function () {
var d = q('[data-ho-given]');
if (!d.value || d.value > today())
d.value = today();
[].forEach.call(W.body.querySelectorAll('[data-ho-day]'), function (b) { var on = b.getAttribute('data-ho-day') === d.value; b.setAttribute('aria-pressed', on); b.style.background = on ? '#0f1219' : '#fff'; b.style.color = on ? '#fff' : '#0f1219'; });
S.items.forEach(function (x) { var p = (HOST.products() || []).filter(function (y) { return String(y.id) === x.pid; })[0]; x.max = p ? maxOf(p) : 0; });
q('[data-ho-save]').textContent = SV();
err('');
paint();
find();
};
W.body.addEventListener('change', function (e) {
if (e.target.matches('[data-ho-given],[data-ho-kind]')) {
regiven();
return;
}
if (e.target.matches('[data-ho-con]'))
q('[data-ho-valw]').style.display = e.target.value === '1' ? '' : 'none';
if (e.target.matches('[data-ho-br]')) {
S.br = e.target.value;
S.items = [];
paint();
find();
}
});
W.body.addEventListener('click', function (e) {
return __awaiter(this, void 0, void 0, function () {
var b, id, p, nm, kind, over, r, er_6;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
b = e.target.closest && e.target.closest('button');
if (!b)
return [2];
if (b.hasAttribute('data-ho-pick')) {
id = b.getAttribute('data-ho-pick'), p = (HOST.products() || []).filter(function (x) { return String(x.id) === id; })[0];
if (p && !S.items.some(function (x) { return x.pid === id; }))
S.items.push({ pid: id, name: p.name, barcode: p.barcode || '', qty: 1, max: maxOf(p) });
q('[data-ho-q]').value = '';
q('[data-ho-res]').innerHTML = '';
err('');
paint();
return [2];
}
if (b.hasAttribute('data-ho-day')) {
q('[data-ho-given]').value = b.getAttribute('data-ho-day');
regiven();
return [2];
}
if (b.hasAttribute('data-ho-del')) {
S.items.splice(+b.getAttribute('data-ho-del'), 1);
paint();
return [2];
}
if (!b.hasAttribute('data-ho-save') || S.busy)
return [2];
nm = q('[data-ho-name]').value.trim(), kind = q('[data-ho-kind]').value, over = S.items.filter(function (x) { return !(x.qty > 0) || x.qty > x.max; })[0];
if (!S.items.length)
return [2, err('اختار قطعة وحدة عالأقلّ')];
if (over)
return [2, err(over.max ? '«' + over.name + '»: الكمّية من 1 لـ' + over.max : '«' + over.name + '» ما منه بهالفرع — إذا معه من قبل اختار التاريخ يلي أعطيته فيه')];
if (!nm)
return [2, err('اكتب اسم الشخص')];
if (!S.br)
return [2, err('اختار الفرع')];
S.busy = true;
b.disabled = true;
b.textContent = 'عم تنسجّل…';
err('');
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, create({ before: before(), given: given(), kind: kind, holder_name: nm, holder_phone: q('[data-ho-phone]').value.trim(), branch_key: S.br, note: q('[data-ho-note]').value.trim(), due: q('[data-ho-due]').value || '', items: S.items, contract: !!(q('[data-ho-con]') && q('[data-ho-con]').value === '1'), value: q('[data-ho-con]') && q('[data-ho-con]').value === '1' ? q('[data-ho-val]').value : 0 })];
case 2:
r = _a.sent();
try {
g.GMTAudit && GMTAudit.log({ action: 'custody_out', entity: 'gmt_custody', entityId: r.rec.id, entityName: nm, newValue: (r.rec.items || []).map(function (x) { return x.name + ' × ' + x.qty; }).join('، ') });
}
catch (_) { }
DIRTY = true;
W.close();
toast(r.bad.length ? 'انسجّل ' + r.rec.no + ' بس في قطع ما طلعت: ' + r.bad.join(' · ') : '✅ ' + r.rec.no + ' — انسجّلت على ' + nm, r.bad.length ? 'warning' : 'ok');
changed();
if ((r.rec.items || []).length)
openDoc(r.rec);
return [3, 4];
case 3:
er_6 = _a.sent();
S.busy = false;
b.disabled = false;
b.textContent = SV();
err('ما انحفظ: ' + er_6.message);
return [3, 4];
case 4: return [2];
}
});
});
});
return W;
}
g.GMTCustody = { openDoc: openDoc, isNo: isNo, hasCon: hasCon, _docHTML: docHTML, _contractHTML: contractHTML, paintOut: paintOut, outByBranch: outByBranch, heldByBranch: heldByBranch, badge: badge, prodHTML: prodHTML, openWho: openWho, outOf: outOf, mountOut: mountOut, handOut: handOut, heldQty: heldQty, lateCount: lateCount, kindOf: kindOf, dueOf: dueOf, givenOf: givenOf, isLate: isLate, KIND: KIND, create: create, giveBack: giveBack, sold: sold, list: list, summary: summary, summaryHTML: summaryHTML, fromBasket: fromBasket, openPanel: openPanel, _left: left };
})(window);
