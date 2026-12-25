(function (g) {
'use strict';
if (g.GMTQuotes)
return;
function db() { var M = g.GMT_DB && g.GMT_DB.MAIN; if (!M || !M.url)
throw new Error('إعدادات القاعدة غير محمّلة'); return M; }
function hdr(M, extra) {
var h = g.GMT_DB && g.GMT_DB.headers ? g.GMT_DB.headers(M) : { apikey: M.key, Authorization: 'Bearer ' + M.key };
h = Object.assign({ 'Content-Type': 'application/json' }, h);
return Object.assign(h, extra || {});
}
function req(method, path, body, extra) {
return __awaiter(this, void 0, void 0, function () {
var M, r, t, _1, s;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
M = db();
return [4, fetch(M.url + '/rest/v1/' + path, { method: method, headers: hdr(M, extra), body: body == null ? undefined : JSON.stringify(body), cache: 'no-store' })];
case 1:
r = _a.sent();
if (!!r.ok) return [3, 6];
t = '';
_a.label = 2;
case 2:
_a.trys.push([2, 4, , 5]);
return [4, r.text()];
case 3:
t = _a.sent();
return [3, 5];
case 4:
_1 = _a.sent();
return [3, 5];
case 5: throw new Error('HTTP ' + r.status + (t ? ' · ' + t.slice(0, 160) : ''));
case 6: return [4, r.text()];
case 7:
s = _a.sent();
return [2, s ? JSON.parse(s) : null];
}
});
});
}
function phone09(p) {
var d = String(p || '').replace(/[٠-٩]/g, function (c) { return c.charCodeAt(0) - 0x660; }).replace(/\D/g, '').replace(/^00963|^963/, '');
if (/^9\d{8}$/.test(d))
d = '0' + d;
return /^09\d{8}$/.test(d) ? d : '';
}
function total(q) {
var sub = (q.items || []).reduce(function (t, x) { return t + (Number(x.price) || 0) * (Number(x.qty) || 1); }, 0);
return Math.max(0, Math.round((sub - (Number(q.discount) || 0)) * 100) / 100);
}
function row(q) {
return { ref: q.ref, customer_name: q.name || null, customer_phone: q.phone || null,
items: (q.items || []).map(function (x) { return { pid: x.pid || null, name: x.name || '', qty: Number(x.qty) || 1, price: Number(x.price) || 0 }; }),
discount: Number(q.discount) || 0, currency: q.currency || 'usd', rate: Number(q.rate) || null, valid_days: Number(q.valid_days) || 7,
notes: q.notes || null, total: total(q), follow_up_at: q.follow_up_at || null, created_by: q.user || null, updated_at: new Date().toISOString() };
}
function saveCustomer(name, phone) {
return __awaiter(this, void 0, void 0, function () {
var ph, nm, _a, _2, _b, _3, _4;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
ph = phone09(phone), nm = String(name || '').trim();
if (!ph)
return [2, false];
_c.label = 1;
case 1:
_c.trys.push([1, 14, , 15]);
return [4, req('POST', 'gmt_customers?on_conflict=phone', { phone: ph, name: nm || null }, { Prefer: 'resolution=ignore-duplicates,return=minimal' })];
case 2:
_c.sent();
_c.label = 3;
case 3:
_c.trys.push([3, 6, , 7]);
_a = g.GMTAudit;
if (!_a) return [3, 5];
return [4, GMTAudit.log({ action: 'quote_customer_sync', entity: 'gmt_customers', entityId: null, entityName: 'زبون مرتبط بعرض سعر', newValue: 'مزامنة سجلّ الزبون من عرض السعر', sovereign: false })];
case 4:
_a = (_c.sent());
_c.label = 5;
case 5:
_a;
return [3, 7];
case 6:
_2 = _c.sent();
return [3, 7];
case 7:
if (!nm) return [3, 13];
return [4, req('PATCH', 'gmt_customers?phone=eq.' + ph + '&or=(name.is.null,name.eq.)', { name: nm }, { Prefer: 'return=minimal' })];
case 8:
_c.sent();
_c.label = 9;
case 9:
_c.trys.push([9, 12, , 13]);
_b = g.GMTAudit;
if (!_b) return [3, 11];
return [4, GMTAudit.log({ action: 'quote_customer_name_sync', entity: 'gmt_customers', entityId: null, entityName: 'زبون مرتبط بعرض سعر', newValue: 'تحديث اسم الزبون من عرض السعر', sovereign: false })];
case 10:
_b = (_c.sent());
_c.label = 11;
case 11:
_b;
return [3, 13];
case 12:
_3 = _c.sent();
return [3, 13];
case 13:
try {
if (g.GMTCustCache && g.GMTCustCache.remember)
g.GMTCustCache.remember([{ name: nm, phone: ph }]);
}
catch (_) { }
return [2, true];
case 14:
_4 = _c.sent();
return [2, false];
case 15: return [2];
}
});
});
}
function save(q) {
return __awaiter(this, void 0, void 0, function () {
var body, out, _a, _5, cust;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
if (!q || !q.ref)
throw new Error('عرض بلا رقم');
body = row(q);
return [4, req('POST', 'gmt_quotes?on_conflict=ref', body, { Prefer: 'resolution=merge-duplicates,return=representation' })];
case 1:
out = _b.sent();
_b.label = 2;
case 2:
_b.trys.push([2, 5, , 6]);
_a = g.GMTAudit;
if (!_a) return [3, 4];
return [4, GMTAudit.log({ action: 'quote_save', entity: 'gmt_quotes', entityId: String((out && out[0] && out[0].id) || q.ref), entityName: String(q.ref), newValue: 'حُفظ عرض سعر', sovereign: false })];
case 3:
_a = (_b.sent());
_b.label = 4;
case 4:
_a;
return [3, 6];
case 5:
_5 = _b.sent();
return [3, 6];
case 6: return [4, saveCustomer(q.name, q.phone)];
case 7:
cust = _b.sent();
return [2, { row: (out && out[0]) || body, customer: cust }];
}
});
});
}
function list(opt) {
return __awaiter(this, void 0, void 0, function () {
var rows;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
opt = opt || {};
return [4, req('GET', 'gmt_quotes?select=*' + (opt.open ? '&or=(status.in.(open,sent),status.is.null)' : '') + '&order=created_at.desc&limit=' + (opt.limit || 200))];
case 1:
rows = _a.sent();
(rows || []).forEach(function (r) { if (!r.status)
r.status = 'open'; });
return [2, rows || []];
}
});
});
}
function get(ref) {
return __awaiter(this, void 0, void 0, function () { var r; return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, req('GET', 'gmt_quotes?ref=eq.' + encodeURIComponent(ref) + '&select=*&limit=1')];
case 1:
r = _a.sent();
r = (r && r[0]) || null;
if (r && !r.status)
r.status = 'open';
return [2, r];
}
}); });
}
function mark(ref, patch) {
return __awaiter(this, void 0, void 0, function () {
var result, _a, _6;
return __generator(this, function (_b) {
switch (_b.label) {
case 0: return [4, req('PATCH', 'gmt_quotes?ref=eq.' + encodeURIComponent(ref), Object.assign({ updated_at: new Date().toISOString() }, patch), { Prefer: 'return=minimal' })];
case 1:
result = _b.sent();
_b.label = 2;
case 2:
_b.trys.push([2, 5, , 6]);
_a = g.GMTAudit;
if (!_a) return [3, 4];
return [4, GMTAudit.log({ action: 'quote_update', entity: 'gmt_quotes', entityId: String(ref), entityName: String(ref), newValue: 'تحديث حالة/موعد عرض السعر', sovereign: false })];
case 3:
_a = (_b.sent());
_b.label = 4;
case 4:
_a;
return [3, 6];
case 5:
_6 = _b.sent();
return [3, 6];
case 6: return [2, result];
}
});
});
}
function today() { if (typeof GMTClock !== 'undefined' && GMTClock.today)
return GMTClock.today(); var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
function due(rows) { var t = today(); return (rows || []).filter(function (r) { return (r.status === 'open' || r.status === 'sent') && r.follow_up_at && String(r.follow_up_at).slice(0, 10) <= t; }); }
function isOpen(r) { return r && (r.status === 'open' || r.status === 'sent'); }
function endsOn(r) { return new Date(new Date(r.created_at || Date.now()).getTime() + 3 * 36e5 + (Number(r.valid_days) || 7) * 864e5).toISOString().slice(0, 10); }
function expired(rows) { var t = today(); return (rows || []).filter(function (r) { return isOpen(r) && endsOn(r) < t; }); }
function daysSince(iso) { var a = new Date(String(iso).slice(0, 10) + 'T00:00:00'), b = new Date(today() + 'T00:00:00'); return Math.max(0, Math.round((b - a) / 864e5)); }
function stats(rows, days) {
days = days || 30;
var from = new Date();
from.setDate(from.getDate() - days);
var f = from.toISOString();
var inWin = (rows || []).filter(function (r) { return String(r.created_at || '') >= f; });
var conv = inWin.filter(function (r) { return r.status === 'converted'; }), lost = inWin.filter(function (r) { return r.status === 'lost'; });
return { days: days, created: inWin.length, converted: conv.length, lost: lost.length, open: (rows || []).filter(isOpen).length,
due: due(rows).length, expired: expired(rows).length,
rate: inWin.length ? Math.round(conv.length * 100 / inWin.length) : null,
convValue: Math.round(conv.reduce(function (t, r) { return t + (Number(r.total) || 0); }, 0) * 100) / 100 };
}
function toDraft(r) {
return { ref: r.ref, created_at: r.created_at, name: r.customer_name || '', phone: r.customer_phone || '', items: (r.items || []).map(function (x) { return Object.assign({}, x); }),
discount: Number(r.discount) || 0, currency: r.currency || 'usd', rate: Number(r.rate) || 0, valid_days: Number(r.valid_days) || 7, notes: r.notes || '',
follow_up_at: r.follow_up_at || '', status: r.status, invoice_number: r.invoice_number || '' };
}
var ST = { open: 'مفتوح', sent: 'انبعت', converted: 'صار فاتورة', lost: 'ما تمّ' };
g.GMTQuotes = { save: save, list: list, get: get, mark: mark, due: due, total: total, toDraft: toDraft, saveCustomer: saveCustomer, phone09: phone09, today: today, ST: ST, expired: expired, endsOn: endsOn, daysSince: daysSince, stats: stats };
})(typeof window !== 'undefined' ? window : globalThis);
