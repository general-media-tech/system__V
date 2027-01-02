(function (global) {
'use strict';
function luhn(d) {
d = String(d || '');
if (!/^\d+$/.test(d))
return false;
var s = 0, alt = false;
for (var i = d.length - 1; i >= 0; i--) {
var n = d.charCodeAt(i) - 48;
if (alt) {
n *= 2;
if (n > 9)
n -= 9;
}
s += n;
alt = !alt;
}
return s % 10 === 0;
}
function latin(s) {
return String(s == null ? '' : s).replace(/[٠-٩]/g, function (c) { return c.charCodeAt(0) - 0x660; }).replace(/[۰-۹]/g, function (c) { return c.charCodeAt(0) - 0x6F0; });
}
function norm(code) { return latin(code).toUpperCase().replace(/[\s\-_.:\/]/g, ''); }
function add(list, code, kind, why, sure) {
code = norm(code);
if (!code || code.length < 5)
return;
if (list.some(function (c) { return c.code === code; }))
return;
list.push({ code: code, kind: kind, why: why, sure: !!sure });
}
function eanOk(d) {
d = String(d || '');
if (!/^\d+$/.test(d) || (d.length !== 13 && d.length !== 12 && d.length !== 8))
return false;
var a = d.slice(0, -1).split('').reverse().map(Number), sum = 0;
for (var i = 0; i < a.length; i++)
sum += a[i] * (i % 2 === 0 ? 3 : 1);
return (10 - sum % 10) % 10 === Number(d.slice(-1));
}
function modelLike(t) { return /^(?:DS\d{6}|[A-Z]{1,4}\d{3,6}|[A-Z]{2,4}-?\d{2,4}[A-Z]?)$/.test(String(t || '').toUpperCase()) && !/^\d+$/.test(t); }
function parse(raw) {
var s = latin(raw).replace(/ /g, ' ').trim(), out = [];
if (!s)
return { candidates: [], clear: false, makers: [], model: [] };
var makers = [], model = [];
var reMk = /\b(EAN|UPC|GTIN|BARCODE)\s*(?:-?\s*\d{1,2})?\s*[:#=\-]?\s*(\d{8,14})\b/gi, mk;
while ((mk = reMk.exec(s))) {
if (!makers.some(function (x) { return x.code === mk[2]; }))
makers.push({ code: mk[2], type: mk[1].toUpperCase() === 'BARCODE' ? (mk[2].length === 12 ? 'UPC' : 'EAN') : mk[1].toUpperCase(), ok: eanOk(mk[2]) });
}
var reMd = /\b(DS\d{6})\b/gi, md;
while ((md = reMd.exec(s)))
if (model.indexOf(md[1].toUpperCase()) < 0)
model.push(md[1].toUpperCase());
var reMd2 = /(?:MODEL|TYPE|موديل|الموديل)\s*(?:NO\.?)?\s*[:#=\-]?\s*([A-Z]{1,4}-?\d{2,6}[A-Z]?)\b/gi;
while ((md = reMd2.exec(s)))
if (model.indexOf(md[1].toUpperCase()) < 0)
model.push(md[1].toUpperCase());
var reNo = /\bNO\.?\s*[:#=]?\s*([0-9]{10,14})\b/gi, no;
if (/CANON/i.test(s) || model.length)
while ((no = reNo.exec(s)))
add(out, no[1], 'serial', 'ملصق Canon «NO.»', true);
var reImei = /IMEI\s*\d?\s*[:#=\-]?\s*([0-9][0-9\s\-]{13,20}[0-9])/gi, m;
while ((m = reImei.exec(s))) {
var d = m[1].replace(/\D/g, '');
if (d.length === 15 && luhn(d))
add(out, d, 'imei', 'موسوم IMEI · Luhn ✓', true);
else if (d.length >= 14 && d.length <= 16)
add(out, d, 'imei', 'موسوم IMEI لكن التحقّق (Luhn) لم ينجح', false);
}
var reSn = /(?:S\s*\/\s*N|\bSN\b|SERIAL\s*(?:NO|NUMBER|#)?|الرقم\s*التسلسلي|سيريال)\s*[:#=\-]?\s*([A-Z0-9][A-Z0-9\-]{3,30})/gi;
while ((m = reSn.exec(s)))
add(out, m[1], 'serial', 'موسوم S/N', true);
var reGs = /\(21\)([A-Z0-9\-]{4,20})|\x1d21([A-Z0-9\-]{4,20})/gi;
while ((m = reGs.exec(s)))
add(out, m[1] || m[2], 'serial', 'GS1 (21)', true);
if (out.length)
return { candidates: out, clear: out.length === 1 && out[0].sure, makers: makers, model: model };
var toks = s.split(/[\s,;|]+/).map(function (t) { return t.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, ''); }).filter(Boolean);
toks.forEach(function (t) {
var d = t.replace(/\D/g, '');
if (makers.some(function (x) { return x.code === d; }) || model.indexOf(t.toUpperCase()) >= 0)
return;
if (/^\d+$/.test(t.replace(/-/g, ''))) {
if (d.length === 15 && luhn(d))
add(out, d, 'imei', '١٥ رقماً · Luhn ✓', true);
else if (d.length === 13 && eanOk(d)) {
if (!makers.some(function (x) { return x.code === d; }))
makers.push({ code: d, type: 'EAN', ok: true });
}
else if (d.length >= 8)
add(out, d, 'serial', 'رقمٌ صرف — قد يكون باركود صنف لا رقم قطعة', false);
}
else if (modelLike(t)) {
if (model.indexOf(t.toUpperCase()) < 0)
model.push(t.toUpperCase());
}
else if (/[A-Za-z]/.test(t) && /\d/.test(t) && t.replace(/-/g, '').length >= 6)
add(out, t, 'serial', 'أحرف وأرقام', true);
});
return { candidates: out, clear: out.length === 1 && out[0].sure, makers: makers, model: model };
}
function need(p) { var v = String((p && p.serial_req) || '').trim(); return /^(serial|imei|both)$/.test(v) ? v : ''; }
function isDevice(p) {
var c = String((p && p.category) || ''), n = String((p && p.name) || '');
return /^\s*(الكاميرات|الدرونات\s*›\s*درونات)/.test(c) || (/فلاشات/.test(c) && !/سوفت|softbox|diffuser|دفيوزر|ستاند|stand|براكيت|bracket|تريغر|trigger|مُ?طلِ?ق|غطاء|LED/i.test(n));
}
function hasRemote(p) {
var c = String((p && p.category) || ''), n = String((p && p.name) || '');
return /^\s*الدرونات\s*›\s*درونات/.test(c) && !/الدرون فقط|بدون ريموت|بلا ريموت/.test(n) && /ريموت|\bRC\b|\bRC[- ]?(N?\d|Pro|Motion)/i.test(n);
}
function fits(c, req) { return !req || req === 'both' || c.kind === req; }
function markReturned(o, codes, info) {
return __awaiter(this, void 0, void 0, function () {
var n, H, i, code, q, g, ex, _a, ev, r, _1;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
info = info || {};
n = 0;
H = function (x) { var h = typeof o.headers === 'function' ? o.headers() : (o.headers || {}); return Object.assign({ 'Content-Type': 'application/json' }, h, x || {}); };
i = 0;
_b.label = 1;
case 1:
if (!(i < (codes || []).length)) return [3, 10];
code = norm(codes[i]);
if (!code)
return [3, 9];
_b.label = 2;
case 2:
_b.trys.push([2, 8, , 9]);
q = o.url + '/rest/v1/gmt_serials?code=eq.' + encodeURIComponent(code) + '&status=eq.sold' + (info.saleInvoiceId != null ? '&sale_invoice_id=eq.' + encodeURIComponent(String(info.saleInvoiceId)) : '') + '&select=id,history&limit=1';
return [4, fetch(q, { headers: H() })];
case 3:
g = _b.sent();
if (!g.ok) return [3, 5];
return [4, g.json()];
case 4:
_a = (_b.sent())[0];
return [3, 6];
case 5:
_a = null;
_b.label = 6;
case 6:
ex = _a;
if (!ex)
return [3, 9];
ev = { at: new Date().toISOString(), ev: 'returned', ref: info.refundInv || '', by: info.by || '' };
return [4, fetch(o.url + '/rest/v1/gmt_serials?id=eq.' + encodeURIComponent(ex.id) + '&status=eq.sold', { method: 'PATCH', headers: H({ Prefer: 'return=minimal' }),
body: JSON.stringify({ status: 'returned', history: (Array.isArray(ex.history) ? ex.history : []).concat([ev]) }) })];
case 7:
r = _b.sent();
if (r.ok)
n++;
return [3, 9];
case 8:
_1 = _b.sent();
return [3, 9];
case 9:
i++;
return [3, 1];
case 10: return [2, n];
}
});
});
}
function codesOf(item) { var v = item && item.serials; if (typeof v === 'string') {
try {
v = JSON.parse(v);
}
catch (_) {
v = [];
}
} return (Array.isArray(v) ? v : []).map(function (x) { return x && (x.code || x); }).filter(Boolean); }
var api = { eanOk: eanOk, parse: parse, luhn: luhn, norm: norm, need: need, isDevice: isDevice, hasRemote: hasRemote, fits: fits, markReturned: markReturned, codesOf: codesOf };
if (typeof module !== 'undefined' && module.exports)
module.exports = api;
if (typeof window !== 'undefined')
global.GMTSerial = api;
})(typeof window !== 'undefined' ? window : globalThis);
