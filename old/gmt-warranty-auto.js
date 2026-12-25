(function (global) {
'use strict';
if (global.GMTWarrantyAuto)
return;
var doc = global.document, TERM_MONTHS = 3, BTN = 'border:0;border-radius:9px;padding:9px 12px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;text-decoration:none;min-height:40px;display:inline-flex;align-items:center;';
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function eligible(p) {
p = p || {};
var c = String(p.category || p.category_name || '').trim(), g = String(p.group_name || '').trim(), re = /^(ال)?(كاميرات|عدسات)(\s|$|›)/;
return re.test(c || g);
}
function condition(p) { var t = [p.category, p.group_name, p.name].join(' '); return /[اأ]وبن\s*بوكس|open\s*box/i.test(t) ? 'Open box' : /كاميرات (كانون )?جديد/.test(t) ? 'New' : null; }
function addMonths(iso, n) { var a = String(iso).slice(0, 10).split('-').map(Number), d = new Date(Date.UTC(a[0], a[1] - 1 + n, 1)), last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); d.setUTCDate(Math.min(a[2], last)); return d.toISOString().slice(0, 10); }
function shortId() { var ch = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', b = new Uint32Array(6), r = ''; global.crypto.getRandomValues(b); for (var i = 0; i < 6; i++)
r += ch[b[i] % 36]; return r; }
function linkOf(id) { var u = new URL('guarantee.html', global.location.href); u.search = ''; u.hash = ''; return u.href + '?w=' + id; }
function plan(items) {
var out = [], noCode = 0, seen = {};
(items || []).forEach(function (i) {
if (!i || !i.prod || !eligible(i.prod))
return;
var codes = (i.serials || []).map(function (s) { return String(s && s.code || s || '').trim(); }).filter(function (c) { var k = c.toUpperCase(); if (!c || seen[k])
return false; seen[k] = 1; return true; });
codes.forEach(function (c) { out.push({ code: c, prod: i.prod }); });
noCode += Math.max(0, (Number(i.qty) || 0) - codes.length);
});
return { pieces: out, noCode: noCode };
}
function call(url, opt) { var ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, 9000); return fetch(url, Object.assign({ signal: ac.signal }, opt)).finally(function () { clearTimeout(t); }); }
function one(W, h, sale, pc) {
return __awaiter(this, void 0, void 0, function () {
var base, g, ex, row, k, r, t;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
base = W.url + '/rest/v1/warranties';
return [4, call(base + '?serial_no=eq.' + encodeURIComponent(pc.code) + '&invoice_no=eq.' + encodeURIComponent(sale.inv) + '&status=neq.cancelled&select=short_id&limit=1', { headers: h })];
case 1:
g = _a.sent();
if (!g.ok)
throw new Error('HTTP ' + g.status);
return [4, g.json()];
case 2:
ex = (_a.sent())[0];
if (ex)
return [2, { id: ex.short_id, existed: true }];
row = { customer_name: sale.customer, product_name: pc.prod.name, serial_no: pc.code, invoice_no: String(sale.inv), product_condition: condition(pc.prod), purchase_date: sale.date, expiry_date: addMonths(sale.date, TERM_MONTHS),
warranty_type: 'standard', phone_no: sale.phone || null, status: 'active', activation_status: 'not_activated' };
if (sale.by)
row.created_by = sale.by;
k = 0;
_a.label = 3;
case 3:
if (!(k < 3)) return [3, 7];
row.short_id = shortId();
return [4, call(base, { method: 'POST', headers: Object.assign({}, h, { 'Content-Type': 'application/json', Prefer: 'return=minimal' }), body: JSON.stringify(row) })];
case 4:
r = _a.sent();
if (r.ok)
return [2, { id: row.short_id }];
return [4, r.text()];
case 5:
t = _a.sent();
if (!(r.status === 409 && /short_id/.test(t)))
throw new Error('HTTP ' + r.status);
_a.label = 6;
case 6:
k++;
return [3, 3];
case 7: throw new Error('تعذّر توليد رقم كفالة');
}
});
});
}
function run(sale) {
return __awaiter(this, void 0, void 0, function () {
var p, res, W, h, s, i, pc, w, M, e_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
p = plan(sale.items), res = { inv: String(sale.inv || ''), customer: String(sale.customer || '').trim(), created: [], failed: [], noCode: p.noCode, noName: false };
if (!p.pieces.length)
return [2, res];
if (!res.customer) {
res.noName = true;
return [2, res];
}
W = global.GMT_DB && GMT_DB.WARRANTY;
if (!res.inv || !W || !W.url || !W.key) {
res.failed = p.pieces.map(function (x) { return { code: x.code, name: x.prod.name }; });
return [2, res];
}
h = { apikey: W.key, Authorization: 'Bearer ' + W.key }, s = Object.assign({}, sale, { customer: res.customer });
i = 0;
_a.label = 1;
case 1:
if (!(i < p.pieces.length)) return [3, 6];
pc = p.pieces[i];
_a.label = 2;
case 2:
_a.trys.push([2, 4, , 5]);
return [4, one(W, h, s, pc)];
case 3:
w = _a.sent();
res.created.push({ id: w.id, code: pc.code, name: pc.prod.name, link: linkOf(w.id), existed: !!w.existed });
if (w.existed)
return [3, 5];
try {
if (global.GMTOpLog && GMTOpLog.log)
GMTOpLog.log({ entity: 'warranties', action: 'create:warranties', entityId: w.id, entityName: pc.prod.name + ' — ' + s.customer, field: 'إصدار كفالة تلقائي', newValue: 'فاتورة ' + s.inv });
}
catch (_) { }
M = GMT_DB.MAIN;
if (M && M.url)
call(M.url + '/rest/v1/rpc/gmt_serial_warranty_event', { method: 'POST', headers: Object.assign({}, GMT_DB.headers(M), { 'Content-Type': 'application/json' }), body: JSON.stringify({ p_code: pc.code, p_ref: w.id }) }).catch(function () { });
return [3, 5];
case 4:
e_1 = _a.sent();
res.failed.push({ code: pc.code, name: pc.prod.name, why: e_1 && e_1.message || String(e_1) });
return [3, 5];
case 5:
i++;
return [3, 1];
case 6: return [2, res];
}
});
});
}
function sticker(link, name) {
var go = function () { GMTSticker.open({ link: link, name: name }); };
if (global.GMTSticker)
return go();
var s = doc.createElement('script');
s.src = 'gmt-sticker.js?v=20261215b785';
s.onload = go;
s.onerror = function () { if (global.showToast)
showToast('تعذّر فتح ملصق الكفالة — تأكّد من الإنترنت', 'err'); };
doc.head.appendChild(s);
}
function paint(el, res, manual) {
if (manual)
manual.style.display = res && res.created.length && !res.failed.length && !res.noCode ? 'none' : '';
if (!el)
return;
if (!res || !(res.created.length || res.failed.length || res.noName)) {
el.style.display = 'none';
el.innerHTML = '';
return;
}
el.style.display = 'block';
el.innerHTML = '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:12px;text-align:right;font-weight:700">' +
(res.created.length ? '<div style="font-weight:900;margin-bottom:6px">🛡️ ' + (res.created.length === 1 ? 'انعملت الكفالة' : 'انعملت ' + res.created.length + ' كفالات') + ' — الزبون بيفعّلها من الرابط</div>' : '') +
res.created.map(function (w, i) { return '<div data-war="' + esc(w.id) + '" style="border-top:1px solid #e2e8f0;padding:8px 0"><div style="font-size:13px;overflow-wrap:anywhere">' + esc(w.name) + '</div><div dir="ltr" style="font-size:12px;color:#64748b;text-align:right">' + esc(w.code) + '</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px"><a href="' + esc(w.link) + '" target="_blank" rel="noopener" style="' + BTN + 'background:#0f1219;color:#fff">افتح الكفالة</a><button type="button" data-wst="' + i + '" style="' + BTN + 'background:#e2e8f0;color:#0f1219">🏷️ الملصق</button></div></div>'; }).join('') +
(res.failed.length ? '<div style="color:#b91c1c;font-size:12.5px;margin-top:6px">⚠️ ما انعملت كفالة: ' + res.failed.map(function (f) { return esc(f.name); }).join('، ') + ' — البيع محفوظ، اعملها من الزر تحت.</div>' : '') +
(res.noName ? '<div style="color:#92400e;font-size:12.5px">🛡️ ما انعملت كفالة لأن الفاتورة بلا اسم زبون — اعملها من الزر تحت.</div>' : '') + '</div>';
el.querySelectorAll('[data-wst]').forEach(function (b) { b.onclick = function () { sticker(res.created[+b.getAttribute('data-wst')].link, res.customer); }; });
}
global.GMTWarrantyAuto = { eligible: eligible, plan: plan, run: run, paint: paint, addMonths: addMonths };
})(window);
