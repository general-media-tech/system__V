(function (g) {
'use strict';
if (g.GMTInvNote)
return;
var doc = g.document;
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function html(note) {
var L = String(note || '').split('\n').filter(function (x) { return x.trim(); });
return '<div style="display:flex;align-items:center;gap:8px;justify-content:space-between"><b style="font-size:13px">ملاحظات على الفاتورة</b>' +
'<button type="button" data-invnote-add class="u-btn" style="min-height:44px">أضف ملاحظة</button></div>' +
(L.length ? '<div data-invnote-list style="margin-top:6px;display:flex;flex-direction:column;gap:6px">' + L.map(function (x) {
var m = /^\[([^\]]+)\]\s*(.*)$/.exec(x);
return '<div style="background:#f8fafc;border-radius:8px;padding:8px 10px;font-size:13px;overflow-wrap:anywhere">' + esc(m ? m[2] : x) + (m ? '<div style="font-size:12px;color:#526077;margin-top:2px">' + esc(m[1]) + '</div>' : '') + '</div>';
}).join('') + '</div>' : '<div style="font-size:12px;color:#526077;margin-top:4px">ما في ملاحظات. اللي بتكتبه هون للموظّفين والإدارة بس، وما بينطبع للزبون.</div>');
}
function add(o, inv, text) {
return __awaiter(this, void 0, void 0, function () {
var t, d, line, U, k, r, row, old, nw, p, out;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
t = String(text || '').replace(/\s*\n\s*/g, ' · ').trim().slice(0, 500);
if (!t)
return [2, null];
d = new Date(), line = '[' + d.toLocaleDateString('en-GB', { timeZone: 'Asia/Damascus' }) + ' ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Damascus' }) + ' · ' + String(o.who || 'موظّف').replace(/[\[\]\n]/g, ' ') + '] ' + t;
U = o.url + '/rest/v1/invoices?id=eq.' + encodeURIComponent(inv.id);
k = 0;
_a.label = 1;
case 1:
if (!(k < 3)) return [3, 7];
return [4, fetch(U + '&select=note', { headers: o.headers() })];
case 2:
r = _a.sent();
if (!r.ok)
throw new Error('HTTP ' + r.status);
return [4, r.json()];
case 3:
row = (_a.sent())[0];
if (!row)
throw new Error('الفاتورة مو موجودة');
old = row.note, nw = (old ? old + '\n' : '') + line;
return [4, fetch(U + '&note=' + (old == null ? 'is.null' : 'eq.' + encodeURIComponent(old)), { method: 'PATCH', headers: Object.assign({}, o.headers(), { 'Content-Type': 'application/json', Prefer: 'return=representation' }), body: JSON.stringify({ note: nw }) })];
case 4:
p = _a.sent();
if (!p.ok)
throw new Error('HTTP ' + p.status);
return [4, p.json()];
case 5:
out = _a.sent();
if (out && out.length === 1)
return [2, nw];
_a.label = 6;
case 6:
k++;
return [3, 1];
case 7: throw new Error('حدا تاني عم يكتب عليها هلّق — جرّب مرّة تانية');
}
});
});
}
function mount(box, inv, o) {
if (!box || !inv)
return;
box.setAttribute('data-invnote', '');
box.style.cssText = 'border:1px solid #e5e7eb;border-radius:10px;padding:10px 12px;margin-bottom:12px;text-align:right';
var draw = function () { box.innerHTML = html(inv.note); };
draw();
if (inv.note === undefined)
fetch(o.url + '/rest/v1/invoices?id=eq.' + encodeURIComponent(inv.id) + '&select=note', { headers: o.headers() })
.then(function (r) { if (!r.ok)
throw new Error('HTTP ' + r.status); return r.json(); }).then(function (j) { inv.note = (j[0] || {}).note || null; if (box.isConnected)
draw(); }).catch(function (x) { console.warn('[invnote]', x.message); });
box.onclick = function (e) {
return __awaiter(this, void 0, void 0, function () {
var b, t, _a, x_1;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
b = e.target.closest('[data-invnote-add]');
if (!b || b.disabled)
return [2];
return [4, g.GMTAsk.prompt('شو بدّك تكتب على الفاتورة ' + (inv.inv_number || '') + '؟', { title: 'ملاحظة على الفاتورة', okText: 'احفظ', multiline: true })];
case 1:
t = _b.sent();
if (t == null || !String(t).trim())
return [2];
b.disabled = true;
_b.label = 2;
case 2:
_b.trys.push([2, 4, , 5]);
_a = inv;
return [4, add(o, inv, t)];
case 3:
_a.note = _b.sent();
draw();
(o.say || function () { })('انحفظت الملاحظة', 'ok');
return [3, 5];
case 4:
x_1 = _b.sent();
b.disabled = false;
(o.say || g.alert)('ما انحفظت الملاحظة: ' + (g.GMTApiErr ? g.GMTApiErr.say(x_1) : x_1.message), 'err');
return [3, 5];
case 5: return [2];
}
});
});
};
}
g.GMTInvNote = { mount: mount, add: add, html: html };
})(window);
