(function (g) {
'use strict';
var r2 = function (v) { return Math.round((Number(v) || 0) * 100) / 100; };
var money = function (v) { return r2(v).toFixed(2) + '$'; };
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var digits = function (s) { return String(s || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).replace(/\D/g, ''); };
var rnd = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); };
var WHY = {
code: 'الرمز مو صحيح — خلّي الزبون يفتح بطاقته من جديد', used: 'هالرمز انستعمل — خلّي الزبون يفتح بطاقته من جديد', expired: 'خلصت مدّة الرمز — خلّي الزبون يفتح بطاقته وامسحها من جديد', blocked: 'البطاقة موقوفة من صاحبها — ابعتله رابط جديد من «قسائم الشراء»',
staff_only: 'لازم تكون داخل بحسابك بكلمة السرّ — سجّل خروج وادخل من جديد', admin_only: 'هالعمليّة للإدارة بس',
branch: 'الفرع مو معروف — اختار الفرع وجرّب', gift_used: 'انصرف من هالهدية، فما عاد بتنلغى',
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
var PAID = /💳 مدفوع من بطاقة الرصيد ••••(\d{4}): \$([\d.]+)/;
var cardPaid = function (o) { var m = PAID.exec(String(o && o.notes || '')); return m ? r2(m[2]) : 0; };
function payChips() {
return __awaiter(this, void 0, void 0, function () {
var els, ids, r, _3;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
els = [].slice.call(g.document.querySelectorAll('[data-card-order]:not([data-vch-done])'));
if (!els.length)
return [2];
els.forEach(function (e) { e.setAttribute('data-vch-done', '1'); });
ids = els.map(function (e) { return e.getAttribute('data-card-order'); }).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
r = null;
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, rpc('gmt_card_pays_of', { p_orders: ids.slice(0, 500) })];
case 2:
r = _a.sent();
return [3, 4];
case 3:
_3 = _a.sent();
return [3, 4];
case 4:
if (!r || !r.ok)
return [2];
els.forEach(function (e) {
var amt = Number(e.getAttribute('data-card-amt')), p = r.list.filter(function (x) { return x.order === e.getAttribute('data-card-order'); })[0];
var ok = p && p.status === 'paid' && Math.abs(Number(p.amount) - amt) < 0.005, back = p && p.status === 'reversed';
e.textContent = ok ? '💳 مدفوع من البطاقة ' + money(amt) + ' ✓' : back ? '↩️ ' + money(p.amount) + ' رجعوا لبطاقة الزبون' : '⚠️ مكتوب مدفوع من البطاقة وما انخصم شي — حصّل المبلغ كامل';
e.style.cssText += ok ? ';border-color:#86c79b;background:#f0fdf4;color:#166534' : back ? '' : ';border-color:#fca5a5;background:#fef2f2;color:#b91c1c';
});
return [2];
}
});
});
}
function orderReady(o) {
return __awaiter(this, void 0, void 0, function () {
var r, _4, p;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
r = null;
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, rpc('gmt_card_pays_of', { p_orders: [o.order_number] })];
case 2:
r = _a.sent();
return [3, 4];
case 3:
_4 = _a.sent();
return [3, 4];
case 4:
if (!r || !r.ok)
return [2, g.GMTAsk.confirm('مكتوب إنو ' + money(cardPaid(o)) + ' اندفعوا من بطاقة الزبون، وما قدرنا نتأكّد هلّق (' + (r ? why(r) : 'ما في اتّصال') + '). تكمّل؟', { title: '💳 دفعة البطاقة', okText: 'كمّل' })];
p = (r.list || [])[0];
if (p && p.status === 'paid' && Math.abs(Number(p.amount) - cardPaid(o)) < 0.005)
return [2, true];
return [4, g.GMTAsk.alert((p && p.status === 'reversed' ? 'مبلغ البطاقة رجع لصاحبه' : 'ما انخصم شي من البطاقة لهالأوردر') + '. صلّح «المدفوع مسبقاً» بالأوردر قبل الفاتورة، وحصّل المبلغ كامل.', { title: '⚠️ دفعة البطاقة' })];
case 5:
_a.sent();
return [2, false];
}
});
});
}
var tmr = 0, tmr2 = 0;
function orderChip(o) {
if (cardPaid(o)) {
g.clearTimeout(tmr2);
tmr2 = g.setTimeout(payChips, 300);
return '<span data-card-order="' + esc(o.order_number || '') + '" data-card-amt="' + cardPaid(o) + '" style="display:inline-block;margin-top:4px;border:1px solid #cbd5e1;background:#f8fafc;color:#334155;border-radius:8px;padding:3px 8px;font-size:11px;font-weight:900">💳 من البطاقة ' + money(cardPaid(o)) + ' — عم نتأكّد</span>';
}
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
var CARDORD = /دفع بقسيمة CARD-\d{4}: \$[\d.]+ \(أوردر (ORD-\d+)\)/;
var refOf = function (inv) { var m = CARDORD.exec(String(inv.notes || '')); if (m)
return 'order:' + m[1]; return inv.client_ref ? 'sale:' + inv.client_ref : String(inv.branch_key || '') + '#' + String(inv.inv_number || ''); };
var CARD_V = '20261230gift', cardP = null;
function card() {
if (g.GMTCard)
return g.GMTCard.ready().then(function () { return g.GMTCard; });
return cardP || (cardP = new Promise(function (res) {
var s = g.document.createElement('script');
s.src = "old/gmt-voucher-card.js?v=" + CARD_V;
s.onload = function () { g.GMTCard.ready().then(function () { res(g.GMTCard); }); };
s.onerror = function () { cardP = null; res(null); };
g.document.head.appendChild(s);
}));
}
var draw = function (v) { var d = new Date(); return g.GMTCard.draw({ code: v.code, name: v.name, balance: v.balance, gift: v.gift, gift_from: v.gift_from, asOf: d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) }); };
function text(v, url) {
var num = url ? url.num : g.GMTCard ? g.GMTCard.numberOf(v.code) : '';
return (v.gift ? '🎁 وصلتكم هديّة' + (v.gift_from ? ' من ' + v.gift_from : '') + '\n\n' : '') + 'بطاقة رصيد الشراء من General Media Tech\n' +
(num ? 'رقم البطاقة: ' + g.GMTCard.group(num) + '\n' : '') + 'المعرّف: ' + v.code + '\n' + (v.name ? 'باسم: ' + v.name + '\n' : '') +
'الرصيد المتاح: ' + money(v.balance) + '\nبلا تاريخ انتهاء.\n\n' +
(url ? 'لإضافة البطاقة إلى جهازكم والدفع منها في المتجر وفروعنا (الرابط لجهاز واحد وصالح ثلاثة أيّام، يُرجى عدم مشاركته):\n' + url.href + '\n\n' : '') +
'يُخصم من الرصيد ما تستعملونه، ويبقى المتبقّي محفوظًا لكم.';
}
function send(v) {
return __awaiter(this, void 0, void 0, function () {
var r, _5, t;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
r = null;
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, rpc('gmt_card_link', { p_code: v.code })];
case 2:
r = _a.sent();
return [3, 4];
case 3:
_5 = _a.sent();
return [3, 4];
case 4:
if (!(!r || !r.ok)) return [3, 6];
return [4, g.GMTAsk.alert('ما طلع رابط البطاقة: ' + (r ? why(r) : 'ما في اتّصال'), { title: '💳 البطاقة' })];
case 5:
_a.sent();
return [2];
case 6:
t = text(v, { num: r.number, href: 'https://general-media-tech.github.io/system__V/store.html#card=' + r.number + '&k=' + r.token });
return [4, g.GMTAsk.confirm('الرابط جاهز لرقم ' + (r.phone || v.phone || '') + '. بيفتح البطاقة على موبايل الزبون، ومرّة وحدة بس.', { title: '💳 ابعت البطاقة', okText: 'افتح واتساب' })];
case 7:
if (!(_a.sent()))
return [2];
if (g.GMTWhatsApp)
g.GMTWhatsApp.open(r.phone || v.phone || '', t);
else
g.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank');
return [2];
}
});
});
}
function lost(v) {
return __awaiter(this, void 0, void 0, function () {
var r, _6;
return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, g.GMTAsk.confirm('منطلّع البطاقة من كلّ أجهزة الزبون، والرصيد بيضلّ. بعدها ابعتله رابط جديد.', { title: '📵 ضاع موبايل الزبون', okText: 'طلّعها من الأجهزة' })];
case 1:
if (!(_a.sent()))
return [2];
r = null;
_a.label = 2;
case 2:
_a.trys.push([2, 4, , 5]);
return [4, rpc('gmt_card_reset', { p_code: v.code })];
case 3:
r = _a.sent();
return [3, 5];
case 4:
_6 = _a.sent();
return [3, 5];
case 5: return [4, g.GMTAsk.alert(r && r.ok ? (r.devices ? 'طلعت من ' + r.devices + ' جهاز. الرصيد محفوظ.' : 'البطاقة ما كانت على ولا جهاز.') : 'ما مشي الحال: ' + (r ? why(r) : 'ما في اتّصال'), { title: '📵 ضاع موبايل الزبون' })];
case 6:
_a.sent();
return [2];
}
});
});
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
m = g.GMTModal.open({ id: 'gmt-voucher-card', title: v.gift ? '🎁 بطاقة الهدية' : '🎫 بطاقة الزبون', size: 'md', body: '<img alt="بطاقة ' + esc(v.code) + '" src="' + url + '" style="width:100%;border-radius:14px;display:block">' +
'<div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap"><button type="button" class="btn btn-red btn-sm" data-vc="text">💳 ابعتها لموبايل الزبون</button>' +
'<button type="button" class="btn btn-ghost btn-sm" data-vc="share">📲 الصورة</button>' +
'<a class="btn btn-ghost btn-sm" data-vc="save" download="' + esc(v.code) + '.png" href="' + url + '">⬇️ احفظها</a>' +
'<button type="button" class="btn btn-ghost btn-sm" data-vc="lost">📵 ضاع موبايله</button>' +
(canNfc() ? '<button type="button" class="btn btn-ghost btn-sm" data-vc="nfc">📶 اكتبها على بطاقة NFC</button>' : '') + '</div>' });
m.body.addEventListener('click', function (e) {
var t = e.target.closest('[data-vc]');
if (!t)
return;
var k = t.getAttribute('data-vc');
if (k === 'text') {
send(v);
return;
}
if (k === 'lost') {
lost(v);
return;
}
if (k === 'nfc') {
nfcWrite(v);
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
var cash, plan, inv, fr, back, co, pr, pd, had, ok, _7, pct, val, k, f, z;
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
if (!(spentOf(inv.notes) > 0)) return [3, 8];
return [4, rpc('gmt_voucher_restore', { p: { ref: plan.ref, amount: cash, op: 'dry:' + rnd(), dry: true } })];
case 3:
back = _a.sent();
if (!back || !back.ok)
throw new Error('هالفاتورة مدفوعة بقسيمة وما قدرنا نرجّعها: ' + why(back));
co = CARDORD.exec(String(inv.notes || ''));
if (!co) return [3, 6];
return [4, rpc('gmt_card_pays_of', { p_orders: [co[1]] })];
case 4:
pr = _a.sent();
if (!pr || !pr.ok)
throw new Error('ما قدرنا نتأكّد من دفعة البطاقة: ' + why(pr));
pd = (pr.list || [])[0];
if (!(pd && pd.status === 'reversed')) return [3, 6];
had = r2(Math.min(cash, Number(pd.amount)));
cash = plan.cashOut = r2(cash - had);
back.restored = 0;
return [4, g.GMTAsk.alert(money(had) + ' رجعوا لبطاقة الزبون وقت رجع الأوردر ⇐ ما بينعطوا كاش.', { title: '💳 البطاقة' })];
case 5:
_a.sent();
_a.label = 6;
case 6:
plan.restore = r2(Math.min(cash, back.restored));
cash = r2(cash - plan.restore);
plan.cashOut = cash;
if (!(plan.restore > 0)) return [3, 8];
return [4, g.GMTAsk.alert(money(plan.restore) + ' من هالمرتجع كانت مدفوعة بقسيمة ⇐ بترجع لرصيد القسيمة، مو كاش.', { title: '🎫 قسيمة' })];
case 7:
_a.sent();
_a.label = 8;
case 8:
if (!(cash > 0.004 && o.offer !== false && g.GMTAsk && (g.navigator && g.navigator.onLine !== false))) return [3, 17];
ok = null;
_a.label = 9;
case 9:
_a.trys.push([9, 11, , 12]);
return [4, find('')];
case 10:
ok = _a.sent();
return [3, 12];
case 11:
_7 = _a.sent();
return [3, 12];
case 12:
if (!(ok && ok.ok)) return [3, 17];
return [4, bonusPct()];
case 13:
pct = _a.sent(), val = r2(cash * (1 + pct / 100));
return [4, g.GMTAsk.choose('بيحقّ للزبون ' + money(cash) + '. كيف بدّك ترجّعها؟', { title: '↩️ ردّ المبلغ', choices: [
{ k: 'voucher', t: '🎫 قسيمة شراء ' + money(val) + (pct ? ' (+' + pct + '%)' : ''), pri: 1 }, { k: 'cash', t: '💵 كاش ' + money(cash) }
] })];
case 14:
k = _a.sent();
if (!k)
return [2, null];
if (!(k === 'voucher')) return [3, 17];
if (!(digits(plan.phone).length < 9)) return [3, 16];
return [4, g.GMTAsk.form('القسيمة بتنربط برقم الزبون.', { title: '🎫 بيانات الزبون', fields: [
{ k: 'name', label: 'اسم الزبون', value: plan.name }, { k: 'phone', label: 'رقم الهاتف', value: plan.phone, dir: 'ltr', type: 'tel' }
],
submit: function (x) { return digits(x.phone).length >= 9 ? true : { error: 'رقم الهاتف ناقص' }; } })];
case 15:
f = _a.sent();
if (!f)
return [2, null];
plan.name = f.name || plan.name;
plan.phone = f.phone;
_a.label = 16;
case 16:
plan.base = cash;
plan.cashOut = 0;
_a.label = 17;
case 17:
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
return __awaiter(this, void 0, void 0, function () { var r, i, _8; return __generator(this, function (_a) {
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
_8 = _a.sent();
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
g.GMTScan.camera(function (code) { end(String(code || '')); }, { title: '📷 امسح بطاقة الزبون' });
t = g.setInterval(function () { var o = g.document.getElementById('gmt-scan-ui'); if (o)
seen = true;
else if (seen)
g.setTimeout(function () { end(null); }, 300); }, 300);
});
}
function nfcRead() {
return nfcTap('قرّب بطاقة الزبون من ظهر الجهاز.', function (rd, sig, ok, bad) { rd.onreading = function (e) { ok(nfcText(e)); }; rd.scan({ signal: sig }).catch(bad); }, 'اكتب الرقم بدالها')
.then(function (r) { return r && typeof r.ok === 'string' ? r.ok : ''; });
}
function nfcTap(msg, run, cancel) {
return new Promise(function (res) {
var ac = new g.AbortController(), done = false, ov = null;
function end(v) { if (done)
return; done = true; try {
ac.abort();
}
catch (_) { } if (ov && ov._gmtClose && ov.isConnected)
ov._gmtClose(); res(v); }
g.GMTAsk.choose(msg, { title: '📶 بطاقة NFC', cancelText: cancel || 'إلغاء' }).then(function () { end(null); });
var L = g.document.querySelectorAll('.gmtask-ov');
ov = L[L.length - 1];
try {
run(new g.NDEFReader(), ac.signal, function (x) { end({ ok: x || true }); }, function (e) { end({ err: e || 'x' }); });
}
catch (e) {
end({ err: e });
}
});
}
var nfcText = function (e) { var t = ''; (e.message.records || []).forEach(function (r) { try {
t = t || new g.TextDecoder().decode(r.data);
}
catch (_) { } }); return t; };
var nfcWhy = function (e) {
var n = e && e.name;
return n === 'NotAllowedError' ? 'المتصفّح ما سمح بالـNFC — اسمحله من إعدادات الموقع، وتأكّد إنو NFC شغّال بالموبايل.' : n === 'NotSupportedError' ? 'هالموبايل ما فيه NFC، أو البطاقة مو من النوع المناسب (NTAG213 أو 215).'
: n === 'NotReadableError' ? 'الـNFC مطفّي بالموبايل — شغّله وجرّب.' : e === 'other' ? 'اللي انكتب ما طلع نفس بطاقة الزبون — جرّب مرّة تانية.' : 'ما انكتبت. خلّي البطاقة ثابتة على ظهر الموبايل وجرّب. إذا مقفولة من قبل، ما عاد بتنكتب.';
};
function nfcWrite(v) {
return __awaiter(this, void 0, void 0, function () {
var url, T, w, c, can, l;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
url = g.GMTCard.link({ code: v.code }), T = { title: '📶 بطاقة NFC' };
return [4, nfcTap('قرّب بطاقة فاضية من ظهر الموبايل وخلّيها ثابتة. اللي مكتوب عليها قبل بيروح.', function (rd, sig, ok, bad) { rd.write({ records: [{ recordType: 'url', data: url }] }, { signal: sig }).then(ok, bad); })];
case 1:
w = _a.sent();
if (!w)
return [2];
if (!w.err) return [3, 3];
return [4, g.GMTAsk.alert(nfcWhy(w.err), T)];
case 2:
_a.sent();
return [2];
case 3: return [4, nfcTap('انكتبت. بعّد البطاقة ورجّع قرّبها لنتأكّد.', function (rd, sig, ok, bad) {
rd.onreading = function (e) { nfcText(e) === url ? ok() : bad('other'); };
rd.onreadingerror = function () { bad('read'); };
rd.scan({ signal: sig }).catch(bad);
})];
case 4:
c = _a.sent();
if (!c)
return [2];
if (!c.err) return [3, 6];
return [4, g.GMTAsk.alert(nfcWhy(c.err), T)];
case 5:
_a.sent();
return [2];
case 6:
can = typeof g.NDEFReader.prototype.makeReadOnly === 'function';
if (!!can) return [3, 8];
return [4, g.GMTAsk.alert('جاهزة ✓ البطاقة عليها رصيد ' + (v.name || 'الزبون') + '.', T)];
case 7:
_a.sent();
return [2];
case 8: return [4, g.GMTAsk.confirm('جاهزة ✓ بدّك تقفلها حتى ما حدا يغيّر اللي عليها؟ القفل نهائي: ما عاد بتنكتب لزبون تاني.', { title: '📶 بطاقة NFC', okText: 'اقفلها' })];
case 9:
if (!(_a.sent()))
return [2];
return [4, nfcTap('قرّب نفس البطاقة لنقفلها.', function (rd, sig, ok, bad) { rd.makeReadOnly({ signal: sig }).then(ok, bad); })];
case 10:
l = _a.sent();
if (!l) return [3, 12];
return [4, g.GMTAsk.alert(l.ok ? 'انقفلت ✓' : 'ما انقفلت، بس البطاقة شغّالة. ' + (l.err && l.err.name === 'NotSupportedError' ? 'هالنوع ما بينقفل.' : 'جرّب مرّة تانية إذا بدّك.'), T)];
case 11:
_a.sent();
_a.label = 12;
case 12: return [2];
}
});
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
var liveOf = function (q) { var m = /^\s*(?:GMTC:)?(\d{4})\s?(\d{4})\s*$/i.exec(String(q || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })); return m ? m[1] + m[2] : ''; };
function take(q) {
return __awaiter(this, void 0, void 0, function () {
var r, _9, n, p;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
r = null;
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, rpc('gmt_card_take', { p_code: liveOf(q) })];
case 2:
r = _a.sent();
return [3, 4];
case 3:
_9 = _a.sent();
return [3, 4];
case 4:
if (!(!r || !r.ok)) return [3, 6];
return [4, g.GMTAsk.alert(r ? why(r) : 'ما في اتّصال — البطاقة بدها نت', { title: '💳 البطاقة' })];
case 5:
_a.sent();
return [2, null];
case 6:
if (!!(r.balance > 0)) return [3, 8];
return [4, g.GMTAsk.alert('بطاقة ' + (r.name || 'الزبون') + ' ما فيها رصيد.', { title: '💳 البطاقة' })];
case 7:
_a.sent();
return [2, null];
case 8:
n = g.document.getElementById('custName'), p = g.document.getElementById('custPhone');
if (n && !n.value.trim() && r.name)
n.value = r.name;
if (p && !p.value.trim() && r.phone)
p.value = r.phone;
return [2, { ok: r.id, code: 'CARD-' + String(r.number).slice(-4), amount: 0, balance: r2(r.balance), name: r.name || '' }];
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
if (liveOf(scanned))
return [2, take(scanned)];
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
return [4, g.GMTAsk.form('اكتب الأرقام التمنية من شاشة الزبون، أو رقم البطاقة، أو هاتفه.', { title: '🎫 الدفع بقسيمة', okText: 'دوّر', fields: [{ k: 'q', label: 'الرمز أو البطاقة أو الهاتف', dir: 'ltr', value: (g.document.getElementById('custPhone') || {}).value || '' }],
submit: function (x) {
return __awaiter(this, void 0, void 0, function () {
var q, id, r, e_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
q = String(x.q || '').trim();
if (q.length < 3)
return [2, { error: 'اكتب الرقم' }];
if (liveOf(q)) {
list = [{ live: q }];
return [2, true];
}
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
if (list[0].live)
return [2, take(list[0].live)];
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
b.textContent = cur ? (cur.ok ? '💳 بطاقة ' + (cur.name || cur.code) : '🎫 ' + cur.code) + ' · رصيدها ' + money(cur.balance) + ' — اضغط لشيلها' : '🎫 الدفع بقسيمة';
b.classList.toggle('active', !!cur);
}
function saleClear() { cur = null; paint(); }
function catchScan(code) {
if (!/^\s*GMTC:\d{8}\s*$/i.test(String(code || '')))
return false;
take(code).then(function (c) { if (!c)
return; cur = c; paint(); if (g.showToast)
g.showToast('💳 بطاقة ' + (c.name || 'الزبون') + ' انربطت بالفاتورة — رصيدها ' + money(c.balance) + '. كمّل المنتجات واحفظ', 'ok'); });
return true;
}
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
return [4, g.GMTAsk.confirm((cur.ok ? 'من بطاقة ' + (cur.name || cur.code) : 'من القسيمة ' + cur.code) + ': ' + money(amt) +
(credit ? '\nكاش هلّق: ' + money(cashPart) + '\nدين على الزبون: ' + money(rest) : '\nكاش من الزبون: ' + money(rest)), { title: '🎫 احفظ الفاتورة؟', okText: 'احفظ' })];
case 1:
ok = _a.sent();
return [2, ok ? { code: cur.code, amount: amt, ok: cur.ok } : null];
}
});
});
}
function saleSpend(plan, saleRef, by) {
return __awaiter(this, void 0, void 0, function () {
var ref, r, _a, _10;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
ref = 'sale:' + saleRef, r = null;
_b.label = 1;
case 1:
_b.trys.push([1, 6, , 7]);
if (!plan.ok) return [3, 3];
return [4, rpc('gmt_card_sale', { p_id: plan.ok, p_amount: plan.amount, p_ref: ref })];
case 2:
_a = _b.sent();
return [3, 5];
case 3: return [4, spend(plan.code, plan.amount, ref, 'spend:' + rnd(), by)];
case 4:
_a = _b.sent();
_b.label = 5;
case 5:
r = _a;
return [3, 7];
case 6:
_10 = _b.sent();
return [3, 7];
case 7:
if (!r || !r.ok)
return [2, { ok: false, msg: r ? why(r) : 'ما في اتّصال — القسيمة بدها نت' }];
return [2, { ok: true, amount: plan.amount, note: saleNote(plan.code, plan.amount), undo: function () { return undo(plan.amount, ref, 'undo:' + rnd(), by); } }];
}
});
});
}
function gift(branchKey) {
return __awaiter(this, void 0, void 0, function () {
var op, made, busy, f;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!!branchKey) return [3, 2];
return [4, g.GMTAsk.alert('اختار الفرع وسجّل دخول أوّل.', { title: '🎁 بطاقة هدية' })];
case 1:
_a.sent();
return [2, null];
case 2:
op = 'gift:' + rnd(), made = null, busy = false;
return [4, g.GMTAsk.form('المستلم بتوصله البطاقة على الواتساب، وبيصرفها بالمتجر أو بأيّ فرع.', { title: '🎁 بيع بطاقة هدية', okText: 'قبضت الكاش — اعملها', fields: [
{ k: 'amount', label: 'المبلغ $', type: 'number', placeholder: '50 · 100 · 200 أو أيّ مبلغ' },
{ k: 'phone', label: 'رقم هاتف المستلم', dir: 'ltr', type: 'tel' }, { k: 'name', label: 'اسم المستلم' }, { k: 'from', label: 'الهدية من مين؟ (اختياري)' }
],
live: function (x) { return Number(x.amount) > 0 ? '💵 حطّ ' + money(x.amount) + ' كاش بالدرج' : ''; },
submit: function (x) {
return __awaiter(this, void 0, void 0, function () {
var res, _11;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!(Number(x.amount) > 0))
return [2, { error: 'المبلغ مو صحيح' }];
if (digits(x.phone).length < 9)
return [2, { error: 'رقم هاتف المستلم ناقص' }];
if (!String(x.name || '').trim())
return [2, { error: 'اكتب اسم المستلم' }];
if (busy)
return [2, { error: 'عم تنحفظ…' }];
busy = true;
res = null;
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, rpc('gmt_gift_sell', { p: { op: op, amount: r2(x.amount), phone: digits(x.phone), name: x.name, from: x.from, branch_key: branchKey } })];
case 2:
res = _a.sent();
return [3, 4];
case 3:
_11 = _a.sent();
return [3, 4];
case 4:
busy = false;
if (!res)
return [2, { error: 'ما في اتّصال. جرّب مرّة تانية، وما بتنحسب مرّتين' }];
if (!res.ok)
return [2, { error: why(res) }];
made = res.voucher;
return [2, true];
}
});
});
} })];
case 3:
f = _a.sent();
if (!f || !made)
return [2, null];
return [4, show(made)];
case 4:
_a.sent();
return [2, made];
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
(v.gift ? ' · 🎁 هدية' + (v.gift_from ? ' من ' + esc(v.gift_from) : '') : v.return_ref ? ' · عن مرتجع' : ' · يدويّة') + (v.by ? ' · ' + esc(v.by) : '') + (v.note ? ' · ' + esc(v.note) : '') + '</div>' +
(v.voided || v.balance <= 0 ? '' : '<div style="display:flex;gap:6px;margin-top:6px;"><button type="button" class="btn btn-ghost btn-sm" data-vsend="' + esc(v.code) + '">🎫 البطاقة</button>' +
'<button type="button" class="btn btn-ghost btn-sm" data-vvoid="' + esc(v.code) + '">إلغاء</button></div>') + '</div>';
}).join('');
m = g.GMTModal.open({ id: 'gmt-vouchers', title: '🎫 قسائم الشراء', size: 'md', body: '<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-weight:900;"><span>رصيد مفتوح للزبائن: ' + money(r.open_total) + '</span><span>زيادة المرتجع: ' + pct + '%</span></div>' +
'<div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;"><button type="button" class="btn btn-red btn-sm" data-vnew>＋ قسيمة لزبون</button><button type="button" class="btn btn-ghost btn-sm" data-vpct>نسبة الزيادة</button></div>' +
(rows || '<p style="text-align:center;color:#64748b;font-weight:700;">لا توجد قسائم بعد</p>') });
m.body.addEventListener('click', function (e) {
return __awaiter(this, void 0, void 0, function () {
var t, v, gv, reason, x, n, val, op, made, f;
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
gv = r.list.filter(function (x) { return x.code === t.getAttribute('data-vvoid'); })[0] || {};
return [4, g.GMTAsk.prompt((gv.gift ? 'هي بطاقة هدية مدفوعة: لمّا تلغيها بينطرح ' + money(gv.amount) + ' من درج الفرع، ورجّعهم للي اشتراها.\n' : '') + 'سبب إلغاء القسيمة ' + t.getAttribute('data-vvoid') + '؟', { title: gv.gift ? 'إلغاء بطاقة هدية' : 'إلغاء قسيمة' })];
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
g.GMTVoucher = { gift: gift, spentOf: spentOf, saleNote: saleNote, refOf: refOf, find: find, bonusPct: bonusPct, refundPlan: refundPlan, refundDone: refundDone,
card: card, cardPaid: cardPaid, catchScan: catchScan, orderReady: orderReady,
orderNote: function (o, amt) { return cardPaid(o) ? 'دفع بقسيمة CARD-' + PAID.exec(String(o.notes))[1] + ': $' + r2(amt == null ? cardPaid(o) : amt).toFixed(2) + ' (أوردر ' + o.order_number + ')' : ''; }, balanceOf: balanceOf, chips: chips, orderChip: orderChip, ASK: ASK, pick: pick, spend: spend, undo: undo, sale: function () { return cur; }, saleToggle: saleToggle, salePlan: salePlan, saleSpend: saleSpend, saleClear: saleClear, paint: paint, show: show, send: send, text: text, open: open, why: why };
})(typeof window !== 'undefined' ? window : globalThis);
