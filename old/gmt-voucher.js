(function (g) {
'use strict';
var r2 = function (v) { return Math.round((Number(v) || 0) * 100) / 100; };
var money = function (v) { return r2(v).toFixed(2) + '$'; };
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var digits = function (s) { return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).replace(/\D/g, ''); };
var rnd = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); };
var WHY = {
staff_only: 'لازم تكون داخل بحسابك بكلمة السرّ — سجّل خروج وادخل من جديد', admin_only: 'هالعمليّة للإدارة بس',
missing: 'ما في قسيمة بهالرقم', voided: 'القسيمة ملغاة', balance: 'رصيد القسيمة أقلّ من المبلغ', phone: 'رقم هاتف الزبون ناقص',
amount: 'المبلغ مو صحيح', over: 'المبلغ أكبر من اللي بيحقّ للزبون عن هالمرتجع', 'return': 'فاتورة المرتجع مو موجودة', reason: 'اكتب السبب', op: 'العمليّة انبعتت قبل بمبلغ تاني'
};
var why = function (r) { return WHY[r && r.why] || 'ما مشي الحال (' + ((r && r.why) || 'بلا جواب') + ')'; };
function db() {
if (g.GMT_DB && g.GMT_DB.MAIN)
return g.GMT_DB.MAIN;
if (typeof CONFIG !== 'undefined' && CONFIG.SUPABASE_URL)
return { url: CONFIG.SUPABASE_URL, key: CONFIG.SUPABASE_KEY };
return {};
}
function http(path, method, body) {
return __awaiter(this, void 0, void 0, function () {
var c, h, res, t;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
c = db(), h = { apikey: c.key, Authorization: 'Bearer ' + c.key };
if (body)
h['Content-Type'] = 'application/json';
return [4, g.fetch(c.url + '/rest/v1/' + path, { method: method || 'GET', headers: h, body: body ? JSON.stringify(body) : undefined })];
case 1:
res = _a.sent();
if (!res.ok)
throw new Error('HTTP ' + res.status);
return [4, res.text()];
case 2:
t = _a.sent();
return [2, t ? JSON.parse(t) : null];
}
});
});
}
var rpc = function (fn, body) { return http('rpc/' + fn, 'POST', body || {}); };
var find = function (q) { return rpc('gmt_voucher_find', { p_q: q || '' }); };
function bonusPct() {
return __awaiter(this, void 0, void 0, function () {
var r, v, _1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 2, , 3]);
return [4, http('gmt_settings?key=eq.voucher_bonus_pct&select=value')];
case 1:
r = _a.sent();
v = Number(r && r[0] && r[0].value);
return [2, v >= 0 && v <= 50 ? v : 0];
case 2:
_1 = _a.sent();
return [2, 0];
case 3: return [2];
}
});
});
}
function balanceOf(phone) {
return __awaiter(this, void 0, void 0, function () {
var r, _2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (digits(phone).length < 9)
return [2, 0];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, find(digits(phone))];
case 2:
r = _a.sent();
return [2, r && r.ok ? r2((r.list || []).reduce(function (s, v) { return s + Number(v.balance || 0); }, 0)) : null];
case 3:
_2 = _a.sent();
return [2, null];
case 4: return [2];
}
});
});
}
var ASK = /🎫 طلب استعمال رصيد القسيمة/;
function chips(root) {
return __awaiter(this, void 0, void 0, function () {
var els, i, el, b, last, tail, _a, r, hit;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
els = (root || g.document).querySelectorAll('[data-vch-phone]:not([data-vch-done])');
i = 0;
_b.label = 1;
case 1:
if (!(i < els.length)) return [3, 8];
el = els[i];
el.setAttribute('data-vch-done', '1');
return [4, balanceOf(el.getAttribute('data-vch-phone'))];
case 2:
b = _b.sent();
last = el.getAttribute('data-vch-last') || '', tail = last ? ' · بطاقة ••••' + last : '';
_a = last && b > 0;
if (!_a) return [3, 4];
return [4, card()];
case 3:
_a = (_b.sent());
_b.label = 4;
case 4:
if (!_a) return [3, 6];
return [4, find(digits(el.getAttribute('data-vch-phone'))).catch(function () { return null; })];
case 5:
r = _b.sent();
hit = (r && r.list || []).some(function (v) { return g.GMTCard.numberOf(v.code).slice(-4) === last; });
tail += hit ? ' ✓ مطابقة' : ' ⚠️ مو من قسائم هالرقم';
_b.label = 6;
case 6:
el.textContent = (b === null ? '🎫 طلب رصيد قسيمة — راجعه' : b > 0 ? '🎫 له رصيد قسيمة ' + money(b) + ' — اتّصل عليه واخصمه بالفاتورة' : '🎫 طلب رصيد قسيمة — ما في رصيد على رقم الطلب') + tail;
_b.label = 7;
case 7:
i++;
return [3, 1];
case 8: return [2];
}
});
});
}
var tmr = 0;
function orderChip(o) {
if (!o || !ASK.test(String(o.notes || '')))
return '';
g.clearTimeout(tmr);
tmr = g.setTimeout(function () { chips(); }, 300);
var last = (String(o.notes).match(/••••(\d{4})/) || [])[1] || '';
return '<span data-vch-phone="' + esc(o.phone || '') + '" data-vch-last="' + last + '" style="display:inline-block;margin-top:4px;border:1px solid #d6b25e;background:#fffbeb;color:#854d0e;border-radius:8px;padding:3px 8px;font-size:11px;font-weight:900">🎫 طلب رصيد قسيمة</span>';
}
function spentOf(notes) {
var re = /دفع بقسيمة [A-Z0-9-]+: \$\s*([0-9]+(?:\.[0-9]+)?)/g, m, s = 0;
while ((m = re.exec(String(notes || ''))))
s += Number(m[1]);
return r2(s);
}
var saleNote = function (code, amount) { return 'دفع بقسيمة ' + code + ': $' + r2(amount).toFixed(2); };
var refOf = function (inv) { return inv.client_ref ? 'sale:' + inv.client_ref : String(inv.branch_key || '') + '#' + String(inv.inv_number || ''); };
var CARD_V = '20261215b2457', cardP = null;
function card() {
if (g.GMTCard)
return g.GMTCard.ready().then(function () { return g.GMTCard; });
return cardP || (cardP = new Promise(function (res) {
var s = g.document.createElement('script');
s.src = 'gmt-voucher-card.js?v=' + CARD_V;
s.onload = function () { g.GMTCard.ready().then(function () { res(g.GMTCard); }); };
s.onerror = function () { cardP = null; res(null); };
g.document.head.appendChild(s);
}));
}
var draw = function (v) { var d = new Date(); return g.GMTCard.draw({ code: v.code, name: v.name, balance: v.balance, asOf: d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) }); };
function text(v) {
var num = g.GMTCard ? g.GMTCard.numberOf(v.code) : '';
return 'بطاقة رصيد الشراء من General Media Tech\n' +
(num ? 'رقم البطاقة: ' + g.GMTCard.group(num) + '\n' : '') + 'المعرّف: ' + v.code + '\n' + (v.name ? 'باسم: ' + v.name + '\n' : '') +
'الرصيد المتاح: ' + money(v.balance) + '\nبلا تاريخ انتهاء.\n\n' +
(num ? 'لإضافة البطاقة إلى متجرنا على جهازكم:\n' + g.GMTCard.link({ code: v.code }) + '\n\n' : '') +
'يُخصم من الرصيد ما تستعملونه، ويبقى المتبقّي محفوظًا لكم.';
}
function send(v) {
if (g.GMTWhatsApp)
g.GMTWhatsApp.open(v.phone || '', text(v));
else
g.open('https://wa.me/?text=' + encodeURIComponent(text(v)), '_blank');
}
function show(v) {
return __awaiter(this, void 0, void 0, function () {
var c, url, m;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, card()];
case 1:
if (!!(_a.sent())) return [3, 3];
return [4, g.GMTAsk.alert('ما قدرنا نحمّل رسم البطاقة — تأكّد من النت وجرّب مرّة تانية.', { title: '🎫 البطاقة' })];
case 2:
_a.sent();
return [2];
case 3:
c = draw(v), url = c.toDataURL('image/png');
m = g.GMTModal.open({ id: 'gmt-voucher-card', title: '🎫 بطاقة الزبون', size: 'md', body: '<img alt="بطاقة ' + esc(v.code) + '" src="' + url + '" style="width:100%;border-radius:14px;display:block">' +
'<div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap"><button type="button" class="btn btn-red btn-sm" data-vc="share">📲 ابعت الصورة</button>' +
'<a class="btn btn-ghost btn-sm" data-vc="save" download="' + esc(v.code) + '.png" href="' + url + '">⬇️ احفظها</a>' +
'<button type="button" class="btn btn-ghost btn-sm" data-vc="text">💬 واتساب (نصّ ورابط)</button></div>' });
m.body.addEventListener('click', function (e) {
var t = e.target.closest('[data-vc]');
if (!t)
return;
var k = t.getAttribute('data-vc');
if (k === 'text') {
send(v);
return;
}
if (k !== 'share')
return;
c.toBlob(function (b) {
var f = b && g.File ? new g.File([b], v.code + '.png', { type: 'image/png' }) : null;
if (f && g.navigator.canShare && g.navigator.canShare({ files: [f] }))
g.navigator.share({ files: [f], text: text(v) }).catch(function () { });
else {
t.parentNode.querySelector('[data-vc="save"]').click();
send(v);
}
}, 'image/png');
});
return [2];
}
});
});
}
function refundPlan(o) {
return __awaiter(this, void 0, void 0, function () {
var cash, plan, inv, fr, back, ok, _3, pct, val, k, f, z;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
cash = r2(o.cashBack), plan = { cashOut: cash, restore: 0, base: 0, name: o.name || '', phone: o.phone || '', note: '' };
if (cash <= 0.004)
return [2, plan];
inv = o.inv;
if (!inv.id) return [3, 2];
return [4, http('invoices?id=eq.' + encodeURIComponent(inv.id) + '&select=notes,client_ref,branch_key,inv_number')];
case 1:
fr = _a.sent();
if (fr && fr[0])
inv = Object.assign({}, inv, fr[0]);
_a.label = 2;
case 2:
plan.ref = refOf(inv);
if (!(spentOf(inv.notes) > 0)) return [3, 5];
return [4, rpc('gmt_voucher_restore', { p: { ref: plan.ref, amount: cash, op: 'dry:' + rnd(), dry: true } })];
case 3:
back = _a.sent();
if (!back || !back.ok)
throw new Error('هالفاتورة مدفوعة بقسيمة وما قدرنا نرجّعها: ' + why(back));
plan.restore = r2(Math.min(cash, back.restored));
cash = r2(cash - plan.restore);
plan.cashOut = cash;
if (!(plan.restore > 0)) return [3, 5];
return [4, g.GMTAsk.alert(money(plan.restore) + ' من هالمرتجع كانت مدفوعة بقسيمة ⇐ بترجع لرصيد القسيمة، مو كاش.', { title: '🎫 قسيمة' })];
case 4:
_a.sent();
_a.label = 5;
case 5:
if (!(cash > 0.004 && o.offer !== false && g.GMTAsk && (g.navigator && g.navigator.onLine !== false))) return [3, 14];
ok = null;
_a.label = 6;
case 6:
_a.trys.push([6, 8, , 9]);
return [4, find('')];
case 7:
ok = _a.sent();
return [3, 9];
case 8:
_3 = _a.sent();
return [3, 9];
case 9:
if (!(ok && ok.ok)) return [3, 14];
return [4, bonusPct()];
case 10:
pct = _a.sent(), val = r2(cash * (1 + pct / 100));
return [4, g.GMTAsk.choose('بيحقّ للزبون ' + money(cash) + '. كيف بدّك ترجّعها؟', { title: '↩️ ردّ المبلغ', choices: [
{ k: 'voucher', t: '🎫 قسيمة شراء ' + money(val) + (pct ? ' (+' + pct + '%)' : ''), pri: 1 }, { k: 'cash', t: '💵 كاش ' + money(cash) }
] })];
case 11:
k = _a.sent();
if (!k)
return [2, null];
if (!(k === 'voucher')) return [3, 14];
if (!(digits(plan.phone).length < 9)) return [3, 13];
return [4, g.GMTAsk.form('القسيمة بتنربط برقم الزبون.', { title: '🎫 بيانات الزبون', fields: [
{ k: 'name', label: 'اسم الزبون', value: plan.name }, { k: 'phone', label: 'رقم الهاتف', value: plan.phone, dir: 'ltr', type: 'tel' }
],
submit: function (x) { return digits(x.phone).length >= 9 ? true : { error: 'رقم الهاتف ناقص' }; } })];
case 12:
f = _a.sent();
if (!f)
return [2, null];
plan.name = f.name || plan.name;
plan.phone = f.phone;
_a.label = 13;
case 13:
plan.base = cash;
plan.cashOut = 0;
_a.label = 14;
case 14:
z = r2(plan.restore + plan.base);
if (z > 0)
plan.note = 'قسيمة شراء: $' + z.toFixed(2);
return [2, plan];
}
});
});
}
function refundDone(plan, o) {
return __awaiter(this, void 0, void 0, function () {
function retry(fn) {
return __awaiter(this, void 0, void 0, function () { var r, i, _4; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
r = null;
i = 0;
_a.label = 1;
case 1:
if (!(i < 3)) return [3, 6];
_a.label = 2;
case 2:
_a.trys.push([2, 4, , 5]);
return [4, fn()];
case 3:
r = _a.sent();
if (r && r.ok)
return [2, r];
if (r)
return [2, r];
return [3, 5];
case 4:
_4 = _a.sent();
return [3, 5];
case 5:
i++;
return [3, 1];
case 6: return [2, r];
}
}); });
}
var out, op, a, b;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
out = { issues: [], voucher: null }, op = 'ret:' + o.refundId;
if (!(plan.restore > 0)) return [3, 2];
return [4, retry(function () { return rpc('gmt_voucher_restore', { p: { ref: plan.ref || refOf(o.inv), amount: plan.restore, op: op, by: o.by || '' } }); })];
case 1:
a = _a.sent();
if (!a || !a.ok)
out.issues.push('ما رجع ' + money(plan.restore) + ' لرصيد القسيمة — خبّر الإدارة: ' + why(a));
_a.label = 2;
case 2:
if (!(plan.base > 0)) return [3, 4];
return [4, retry(function () { return rpc('gmt_voucher_issue', { p: { op: op, return_ref: String(o.refundId), base: plan.base, name: plan.name, phone: plan.phone, branch_key: o.branch || '', by: o.by || '' } }); })];
case 3:
b = _a.sent();
if (b && b.ok)
out.voucher = b.voucher;
else
out.issues.push('ما انصدرت القسيمة (' + money(plan.base) + ' · ' + plan.phone + ') — أصدرها من الإدارة «قسائم الشراء»: ' + why(b));
_a.label = 4;
case 4: return [2, out];
}
});
});
}
var canCam = function () { return !!(g.GMTScan && g.GMTScan.camera && g.GMTCamera && g.GMTCamera.supported()); };
var canNfc = function () { return 'NDEFReader' in g; };
function camRead() {
return new Promise(function (res) {
var done = false, seen = false, t = 0, end = function (v) { if (done)
return; done = true; g.clearInterval(t); res(v); };
g.GMTScan.camera(function (code) { end(String(code || '')); }, { title: '📷 امسح رمز QR على البطاقة' });
t = g.setInterval(function () { var o = g.document.getElementById('gmt-scan-ui'); if (o)
seen = true;
else if (seen)
g.setTimeout(function () { end(null); }, 300); }, 300);
});
}
function nfcRead() {
return new Promise(function (res) {
var ac = new g.AbortController(), done = false, end = function (v) { if (done)
return; done = true; try {
ac.abort();
}
catch (_) { } res(v); };
try {
var rd = new g.NDEFReader();
rd.onreading = function (e) { var t = ''; (e.message.records || []).forEach(function (r) { try {
t = t || new g.TextDecoder().decode(r.data);
}
catch (_) { } }); end(t); };
rd.scan({ signal: ac.signal }).catch(function () { end(''); });
}
catch (_) {
return end('');
}
g.GMTAsk.confirm('قرّب بطاقة الزبون من ظهر الجهاز.', { title: '📶 بطاقة NFC', okText: 'اكتب الرقم بدالها' }).then(function (ok) { end(ok ? '' : null); });
});
}
function scanCard() {
return __awaiter(this, void 0, void 0, function () {
var ch, k;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!canCam() && !canNfc())
return [2, ''];
ch = [];
if (canCam())
ch.push({ k: 'cam', t: '📷 امسح البطاقة', pri: 1 });
if (canNfc())
ch.push({ k: 'nfc', t: '📶 قرّب بطاقة NFC' });
ch.push({ k: 'type', t: 'اكتب الرقم أو الهاتف' });
return [4, g.GMTAsk.choose('كيف بدّك تجيب بطاقة الزبون؟', { title: '🎫 الدفع من البطاقة', choices: ch })];
case 1:
k = _a.sent();
if (!k)
return [2, null];
return [2, k === 'cam' ? camRead() : k === 'nfc' ? nfcRead() : ''];
}
});
});
}
function pick(due) {
return __awaiter(this, void 0, void 0, function () {
var list, scanned, f, sid, sr, v, k;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!(due > 0))
return [2, null];
return [4, card()];
case 1:
_a.sent();
list = [];
return [4, scanCard()];
case 2:
scanned = _a.sent();
if (scanned === null)
return [2, null];
if (!scanned) return [3, 8];
sid = g.GMTCard ? g.GMTCard.idOf(scanned) : '';
if (!!sid) return [3, 4];
return [4, g.GMTAsk.alert('هالرمز مو بطاقة رصيد من عنّا.', { title: '🎫 البطاقة' })];
case 3:
_a.sent();
return [2, null];
case 4: return [4, find(sid).catch(function () { return null; })];
case 5:
sr = _a.sent();
if (!(!sr || !sr.ok || !(sr.list || []).length)) return [3, 7];
return [4, g.GMTAsk.alert(sr && sr.ok ? 'البطاقة ما فيها رصيد.' : (sr ? why(sr) : 'ما في اتّصال — القسيمة بدها نت'), { title: '🎫 البطاقة' })];
case 6:
_a.sent();
return [2, null];
case 7:
list = sr.list;
f = true;
_a.label = 8;
case 8:
if (!!f) return [3, 10];
return [4, g.GMTAsk.form('اكتب رقم البطاقة أو المعرّف أو رقم هاتف الزبون.', { title: '🎫 الدفع بقسيمة', okText: 'دوّر', fields: [{ k: 'q', label: 'البطاقة أو الهاتف', dir: 'ltr', value: (g.document.getElementById('custPhone') || {}).value || '' }],
submit: function (x) {
return __awaiter(this, void 0, void 0, function () {
var q, id, r, e_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
q = String(x.q || '').trim();
if (q.length < 3)
return [2, { error: 'اكتب الرقم' }];
id = g.GMTCard ? g.GMTCard.idOf(q) : '';
if (id === null)
return [2, { error: 'رقم البطاقة فيه غلطة — راجعه' }];
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, find(id || (/^[0-9٠-٩+ ]+$/.test(q) ? digits(q) : q.toUpperCase()))];
case 2:
r = _a.sent();
if (!r || !r.ok)
return [2, { error: why(r) }];
list = r.list || [];
return [3, 4];
case 3:
e_1 = _a.sent();
return [2, { error: 'ما في اتّصال — القسيمة بدها نت' }];
case 4: return [2, list.length ? true : { error: 'ما في قسيمة برصيد لهالرقم' }];
}
});
});
} })];
case 9:
f = _a.sent();
_a.label = 10;
case 10:
if (!f)
return [2, null];
v = list[0];
if (!(list.length > 1)) return [3, 12];
return [4, g.GMTAsk.choose('أيّ قسيمة؟', { title: '🎫 قسائم الزبون', choices: list.map(function (x) { return { k: x.code, t: x.code + ' · ' + money(x.balance) + (x.name ? ' · ' + x.name : '') }; }) })];
case 11:
k = _a.sent();
v = list.filter(function (x) { return x.code === k; })[0];
if (!v)
return [2, null];
_a.label = 12;
case 12: return [2, { code: v.code, amount: r2(Math.min(v.balance, due)), balance: r2(v.balance), name: v.name || '' }];
}
});
});
}
var spend = function (code, amount, ref, op, by) { return rpc('gmt_voucher_spend', { p: { code: code, amount: r2(amount), ref: ref, op: op, by: by || '' } }); };
var undo = function (amount, ref, op, by) { return rpc('gmt_voucher_restore', { p: { ref: ref, amount: r2(amount), op: op, by: by || '' } }); };
var cur = null;
function paint() {
var b = g.document && g.document.getElementById('voucherPayBtn');
if (!b)
return;
b.textContent = cur ? '🎫 ' + cur.code + ' · رصيدها ' + money(cur.balance) + ' — اضغط لشيلها' : '🎫 الدفع بقسيمة';
b.classList.toggle('active', !!cur);
}
function saleClear() { cur = null; paint(); }
function saleToggle(total) {
return __awaiter(this, void 0, void 0, function () {
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (cur) {
saleClear();
return [2];
}
if (!!(total > 0)) return [3, 2];
return [4, g.GMTAsk.alert('ضيف المنتجات أوّل.', { title: '🎫 قسيمة' })];
case 1:
_a.sent();
return [2];
case 2: return [4, pick(total)];
case 3:
cur = _a.sent();
paint();
return [2];
}
});
});
}
function salePlan(total, cashPart, credit) {
return __awaiter(this, void 0, void 0, function () {
var amt, rest, ok;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
amt = r2(Math.min(cur.balance, Math.max(0, total - (cashPart || 0))));
if (!(amt > 0))
return [2, null];
rest = r2(total - (cashPart || 0) - amt);
return [4, g.GMTAsk.confirm('من القسيمة ' + cur.code + ': ' + money(amt) +
(credit ? '\nكاش هلّق: ' + money(cashPart) + '\nدين على الزبون: ' + money(rest) : '\nكاش من الزبون: ' + money(rest)), { title: '🎫 احفظ الفاتورة؟', okText: 'احفظ' })];
case 1:
ok = _a.sent();
return [2, ok ? { code: cur.code, amount: amt } : null];
}
});
});
}
function saleSpend(plan, saleRef, by) {
return __awaiter(this, void 0, void 0, function () {
var ref, r, _5;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
ref = 'sale:' + saleRef, r = null;
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, spend(plan.code, plan.amount, ref, 'spend:' + rnd(), by)];
case 2:
r = _a.sent();
return [3, 4];
case 3:
_5 = _a.sent();
return [3, 4];
case 4:
if (!r || !r.ok)
return [2, { ok: false, msg: r ? why(r) : 'ما في اتّصال — القسيمة بدها نت' }];
return [2, { ok: true, amount: plan.amount, note: saleNote(plan.code, plan.amount), undo: function () { return undo(plan.amount, ref, 'undo:' + rnd(), by); } }];
}
});
});
}
function open() {
return __awaiter(this, void 0, void 0, function () {
var r, e_2, pct, rows, m;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 2, , 3]);
return [4, rpc('gmt_voucher_list', {})];
case 1:
r = _a.sent();
return [3, 3];
case 2:
e_2 = _a.sent();
r = null;
return [3, 3];
case 3:
if (!(!r || !r.ok)) return [3, 5];
return [4, g.GMTAsk.alert(why(r), { title: '🎫 قسائم الشراء' })];
case 4:
_a.sent();
return [2];
case 5: return [4, bonusPct()];
case 6:
pct = _a.sent();
rows = (r.list || []).map(function (v) {
return '<div style="border:1px solid #e2e8f0;border-radius:12px;padding:10px;margin-top:8px;' + (v.voided || v.balance <= 0 ? 'opacity:.55;' : '') + '">' +
'<div style="display:flex;justify-content:space-between;gap:8px;font-weight:900;"><span dir="ltr">' + esc(v.code) + '</span><span>' + (v.voided ? 'ملغاة' : money(v.balance) + ' من ' + money(v.amount)) + '</span></div>' +
'<div style="font-size:12px;color:#64748b;font-weight:700;">' + esc(v.name || '—') + ' · <span dir="ltr">' + esc(v.phone || '') + '</span> · ' + esc(String(v.at || '').slice(0, 10)) +
(v.return_ref ? ' · عن مرتجع' : ' · يدويّة') + (v.by ? ' · ' + esc(v.by) : '') + (v.note ? ' · ' + esc(v.note) : '') + '</div>' +
(v.voided || v.balance <= 0 ? '' : '<div style="display:flex;gap:6px;margin-top:6px;"><button type="button" class="btn btn-ghost btn-sm" data-vsend="' + esc(v.code) + '">🎫 البطاقة</button>' +
'<button type="button" class="btn btn-ghost btn-sm" data-vvoid="' + esc(v.code) + '">إلغاء</button></div>') + '</div>';
}).join('');
m = g.GMTModal.open({ id: 'gmt-vouchers', title: '🎫 قسائم الشراء', size: 'md', body: '<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-weight:900;"><span>رصيد مفتوح للزبائن: ' + money(r.open_total) + '</span><span>زيادة المرتجع: ' + pct + '%</span></div>' +
'<div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;"><button type="button" class="btn btn-red btn-sm" data-vnew>＋ قسيمة لزبون</button><button type="button" class="btn btn-ghost btn-sm" data-vpct>نسبة الزيادة</button></div>' +
(rows || '<p style="text-align:center;color:#64748b;font-weight:700;">لا توجد قسائم بعد</p>') });
m.body.addEventListener('click', function (e) {
return __awaiter(this, void 0, void 0, function () {
var t, v, reason, x, n, val, op, made, f;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
t = e.target.closest('button');
if (!t)
return [2];
if (t.hasAttribute('data-vsend')) {
v = r.list.filter(function (x) { return x.code === t.getAttribute('data-vsend'); })[0];
if (v)
show(v);
return [2];
}
if (!t.hasAttribute('data-vvoid')) return [3, 6];
return [4, g.GMTAsk.prompt('سبب إلغاء القسيمة ' + t.getAttribute('data-vvoid') + '؟', { title: 'إلغاء قسيمة' })];
case 1:
reason = _a.sent();
if (!reason)
return [2];
return [4, rpc('gmt_voucher_void', { p_code: t.getAttribute('data-vvoid'), p_reason: reason })];
case 2:
x = _a.sent();
if (!(!x || !x.ok)) return [3, 4];
return [4, g.GMTAsk.alert(why(x))];
case 3:
_a.sent();
return [3, 5];
case 4:
open();
_a.label = 5;
case 5: return [2];
case 6:
if (!t.hasAttribute('data-vpct')) return [3, 11];
return [4, g.GMTAsk.prompt('كم بالمية زيادة على قسيمة المرتجع؟ (0 = بلا زيادة)', { title: 'نسبة الزيادة', value: String(pct), inputType: 'number' })];
case 7:
n = _a.sent();
if (n == null || n === '')
return [2];
val = Number(n);
if (!!(val >= 0 && val <= 50)) return [3, 9];
return [4, g.GMTAsk.alert('النسبة بين 0 و 50')];
case 8:
_a.sent();
return [2];
case 9: return [4, http('gmt_settings?key=eq.voucher_bonus_pct', 'PATCH', { value: String(val) })];
case 10:
_a.sent();
open();
return [2];
case 11:
if (!t.hasAttribute('data-vnew')) return [3, 14];
op = 'man:' + rnd(), made = null;
return [4, g.GMTAsk.form('قسيمة من الإدارة (بلا مرتجع).', { title: '＋ قسيمة لزبون', fields: [
{ k: 'name', label: 'اسم الزبون' }, { k: 'phone', label: 'رقم الهاتف', dir: 'ltr', type: 'tel' }, { k: 'base', label: 'المبلغ $', type: 'number' },
{ k: 'pct', label: 'زيادة %', type: 'number', value: '0' }, { k: 'note', label: 'السبب' }
],
submit: function (x) {
return __awaiter(this, void 0, void 0, function () {
var res;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (digits(x.phone).length < 9)
return [2, { error: 'رقم الهاتف ناقص' }];
if (!(Number(x.base) > 0))
return [2, { error: 'المبلغ مو صحيح' }];
return [4, rpc('gmt_voucher_issue', { p: { op: op, base: Number(x.base), bonus_pct: Number(x.pct) || 0, name: x.name, phone: x.phone, note: x.note } })];
case 1:
res = _a.sent();
if (!res || !res.ok)
return [2, { error: why(res) }];
made = res.voucher;
return [2, true];
}
});
});
} })];
case 12:
f = _a.sent();
if (!(f && made)) return [3, 14];
return [4, open()];
case 13:
_a.sent();
show(made);
_a.label = 14;
case 14: return [2];
}
});
});
});
return [2];
}
});
});
}
g.GMTVoucher = { spentOf: spentOf, saleNote: saleNote, refOf: refOf, find: find, bonusPct: bonusPct, refundPlan: refundPlan, refundDone: refundDone,
card: card, balanceOf: balanceOf, chips: chips, orderChip: orderChip, ASK: ASK, pick: pick, spend: spend, undo: undo, sale: function () { return cur; }, saleToggle: saleToggle, salePlan: salePlan, saleSpend: saleSpend, saleClear: saleClear, paint: paint, show: show, send: send, text: text, open: open, why: why };
})(typeof window !== 'undefined' ? window : globalThis);
