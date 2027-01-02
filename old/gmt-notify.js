(function (global) {
'use strict';
if (global.GMTNotify)
return;
var Z = 2147482500;
var LAST_SEEN_KEY = 'gmt_notify_seen_at';
function db() {
try {
if (global.GMT_DB && global.GMT_DB.MAIN)
return global.GMT_DB.MAIN;
if (global.GMT_CONFIG)
return { url: global.GMT_CONFIG.SUPABASE_URL, key: global.GMT_CONFIG.SUPABASE_ANON_KEY };
}
catch (e) { }
return null;
}
function noSerial() {
return __awaiter(this, void 0, void 0, function () {
var d, H, get, mine, B, R, by, n, e_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
d = db();
if (!d)
return [2, { err: 'لا مفاتيح قاعدة في هذه الصفحة' }];
H = { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } };
get = function (q) {
return __awaiter(this, void 0, void 0, function () { var r; return __generator(this, function (_a) {
switch (_a.label) {
case 0: return [4, fetch(d.url + '/rest/v1/' + q, H)];
case 1:
r = _a.sent();
if (!r.ok)
throw new Error('HTTP ' + r.status);
return [2, r.json()];
}
}); });
}, mine = '';
_a.label = 1;
case 1:
_a.trys.push([1, 4, , 5]);
if (!isAdmin()) {
try {
mine = (JSON.parse(localStorage.getItem('gmt_session') || '{}') || {}).branch_key || '';
}
catch (_) { }
if (!mine)
return [2, { n: 0 }];
}
return [4, get('inv_columns?select=key_name&is_branch=eq.true')];
case 2:
B = (_a.sent()).map(function (b) { return b.key_name; }).filter(function (k) { return /^[a-z_][a-z0-9_]*$/.test(k) && k !== 'germany' && k !== 'china' && (!mine || k === mine); });
if (!B.length)
return [2, { n: 0 }];
return [4, Promise.all([get('products?select=id,' + B.join(',') + '&or=(' + encodeURIComponent('serial_req.in.(serial,imei,both),category.like.الكاميرات*,category.like.الدرونات › درونات*') + ')&limit=1000'), get('gmt_serials?select=product_id,branch_key&status=in.(in_stock,returned)&limit=1000')])];
case 3:
R = _a.sent(), by = {}, n = 0;
R[1].forEach(function (s) { var k = s.product_id + '|' + s.branch_key; by[k] = (by[k] || 0) + 1; });
R[0].forEach(function (p) { B.forEach(function (b) { n += Math.max(0, (Number(p[b]) || 0) - (by[p.id + '|' + b] || 0)); }); });
return [2, { n: n }];
case 4:
e_1 = _a.sent();
return [2, { err: e_1.message }];
case 5: return [2];
}
});
});
}
function countOf(table, query) {
return __awaiter(this, void 0, void 0, function () {
var d, url, r, t, cr, n, rows, e_2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
d = db();
if (!d)
return [2, { err: 'لا مفاتيح قاعدة في هذه الصفحة' }];
url = d.url + '/rest/v1/' + table + '?select=id&limit=1' + (query ? '&' + query : '');
_a.label = 1;
case 1:
_a.trys.push([1, 6, , 7]);
return [4, fetch(url, {
headers: {
apikey: d.key, Authorization: 'Bearer ' + d.key,
Prefer: 'count=exact', Range: '0-0'
}
})];
case 2:
r = _a.sent();
if (!!r.ok) return [3, 4];
return [4, r.text().catch(function () { return ''; })];
case 3:
t = _a.sent();
return [2, { err: 'HTTP ' + r.status + (t ? ' · ' + t.slice(0, 90) : '') }];
case 4:
cr = r.headers.get('content-range') || '';
n = parseInt(String(cr).split('/')[1], 10);
if (isFinite(n))
return [2, { n: n }];
return [4, r.json().catch(function () { return []; })];
case 5:
rows = _a.sent();
return [2, { n: Array.isArray(rows) ? rows.length : 0 }];
case 6:
e_2 = _a.sent();
return [2, { err: (e_2 && e_2.message) || 'تعذّر الاتصال' }];
case 7: return [2];
}
});
});
}
function damDay(n) { return new Date(Date.now() + 3 * 36e5 + n * 864e5).toISOString().slice(0, 10); }
var ITEMS = [
{
id: 'transfers_unconfirmed',
admin: true,
title: 'فواتير نقلٍ بانتظار تأكيد الاستلام',
why: 'بضاعةٌ خرجت من فرعٍ ولم يُقِرّ الفرعُ الآخر باستلامها — فرقُ الجرد يبقى معلّقاً.',
go: { label: 'فواتير النقل', href: 'inventory.html' },
run: function () { return countOf('branch_stock_transfers', 'status=neq.received'); },
tone: 'warn'
},
{
id: 'orders_shipped_no_tracking',
title: 'طلباتٌ شُحنت بلا رقم تتبّع',
why: 'الزبون لا يستطيع تتبّع شحنته، ولا نحن.',
go: { label: 'الأوردرات', href: 'orders.html' },
run: function () { return countOf('gmt_orders', 'status=eq.shipped&or=(tracking_number.is.null,tracking_number.eq.)'); },
tone: 'warn'
},
{
id: 'orders_pending',
title: 'طلباتٌ بانتظار التجهيز',
why: 'أوردراتٌ لم تُجهَّز بعد.',
go: { label: 'الأوردرات', href: 'orders.html' },
run: function () { return countOf('gmt_orders', 'status=eq.pending&frozen_at=is.null'); },
tone: 'info'
},
{
id: 'orders_frozen',
title: '❄️ أوردراتٌ مجمَّدة بانتظار الدفعة',
why: 'أوردراتٌ جُمِّدت (دفعة لم تصل أو بياناتٌ تحتاج مراجعة) — لا تُجهَّز ولا تُشحن حتى فكّ التجميد.',
go: { label: 'الأوردرات', href: 'orders.html' },
run: function () { return countOf('gmt_orders', 'frozen_at=not.is.null&status=in.(pending,prepared)'); },
tone: 'info'
},
{
id: 'imports_not_transferred',
admin: true,
title: 'فواتير استيرادٍ وصلت ولم تُرحَّل للمخزون',
why: 'بضاعةٌ وصلت ولا تظهر في الجرد — فالبيعُ يرفضها وهي موجودةٌ في المستودع.',
go: { label: 'المشتريات', href: 'purchase.html' },
run: function () { return countOf('import_log', 'status=eq.arrived&transferred=is.false&inv_type=neq.instant&arrived_at=gte.2026-08-18'); },
tone: 'warn'
},
{
id: 'po_ships_overdue',
admin: true,
title: 'شحنات مشتريات متأخّرة عن موعد وصولها',
why: 'شحنة فات موعد وصولها المتوقّع وما انعلّمت «وصلت» — تابع مع شركة الشحن أو حدّث الموعد (TASK-B0559 · A1004 P6).',
go: { label: 'المشتريات ⇐ 🚢 الشحنات', href: 'purchase.html?ships=1' },
run: function () {
return __awaiter(this, void 0, void 0, function () {
var d, H, t, r, e_3;
var _a;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
d = db();
if (!d)
return [2, { err: 'لا مفاتيح قاعدة في هذه الصفحة' }];
H = { apikey: d.key, Authorization: 'Bearer ' + d.key }, t = damDay(0);
_b.label = 1;
case 1:
_b.trys.push([1, 4, , 5]);
return [4, fetch(d.url + '/rest/v1/gmt_po_shipments?status=in.(booked,warehouse,loaded,transit,syria,customs)&eta=lt.' + t + '&select=id&limit=1000', { headers: H })];
case 2:
r = _b.sent();
if (!r.ok)
return [2, { err: 'HTTP ' + r.status }];
_a = {};
return [4, r.json()];
case 3: return [2, (_a.n = (_b.sent()).length, _a)];
case 4:
e_3 = _b.sent();
return [2, { err: (e_3 && e_3.message) || 'تعذّر الاتصال' }];
case 5: return [2];
}
});
});
},
tone: 'warn'
},
{
id: 'po_inbound_arrived',
admin: true,
title: '📦 شحنات مشتريات وصلت فرع شركة الشحن — روح استلمها',
why: 'مشترياتنا وصلت عند المفتي/سات/بابل (حسب موقعهن — الفحص كلّ ١٥ د) ولسّا ما استلمناها — بعد الاستلام «📦 استلمتها» بتدخل المخزون.',
go: { label: 'الأوردرات ⇐ 📥 لازم نستلم ⇐ وصلت', href: 'orders.html?tab=inbound&in=po&stage=arr' },
run: function () { return countOf('import_log', 'status=eq.transit&inv_type=eq.instant&carrier_live->>cls=in.(branch,got)'); },
tone: 'warn'
},
{
id: 'trf_inbound_arrived',
title: '🔁 بضاعة نقل وصلت مكتب شركة الشحن — روح استلمها',
why: 'فاتورة نقل بين الفروع انشحنت ووصلت مكتب الشركة بمدينة الفرع المستلِم (الفحص كلّ ١٥ د) — بعد الاستلام أكّدها من البطاقة.',
go: { label: 'الأوردرات ⇐ 📥 لازم نستلم ⇐ نقل', href: 'orders.html?tab=inbound&in=trf&stage=arr' },
run: function () {
return __awaiter(this, void 0, void 0, function () {
var d, H, r, ids, t, e_4;
var _a;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
d = db();
if (!d)
return [2, { err: 'لا مفاتيح قاعدة في هذه الصفحة' }];
H = { apikey: d.key, Authorization: 'Bearer ' + d.key };
_b.label = 1;
case 1:
_b.trys.push([1, 6, , 7]);
return [4, fetch(d.url + '/rest/v1/gmt_shipments?ref_type=eq.transfer&voided=is.false&carrier_live->>cls=in.(branch,got)&select=ref_id&limit=500', { headers: H })];
case 2:
r = _b.sent();
if (!r.ok)
return [2, { err: 'HTTP ' + r.status }];
return [4, r.json()];
case 3:
ids = (_b.sent()).map(function (x) { return x.ref_id; }).filter(Boolean);
if (!ids.length)
return [2, { n: 0 }];
return [4, fetch(d.url + '/rest/v1/branch_stock_transfers?status=eq.pending&id=in.(' + ids.map(encodeURIComponent).join(',') + ')&select=id&limit=500', { headers: H })];
case 4:
t = _b.sent();
if (!t.ok)
return [2, { err: 'HTTP ' + t.status }];
_a = {};
return [4, t.json()];
case 5: return [2, (_a.n = (_b.sent()).length, _a)];
case 6:
e_4 = _b.sent();
return [2, { err: (e_4 && e_4.message) || 'تعذّر الاتصال' }];
case 7: return [2];
}
});
});
},
tone: 'warn'
},
{
id: 'free_inbound_arrived',
title: '📨 شحنة جاية إلك من شخص وصلت مكتب شركة الشحن — روح استلمها',
why: 'شحنة سجّلتها من «➕ شحنة جاية إلي» (مرتجع/شي بعتلك ياه شخص) وصلت مكتب الشركة (الفحص كلّ ١٥ د) — بعد ما تستلمها اضغط «✅ استلمتها».',
go: { label: 'الأوردرات ⇐ 📥 لازم نستلم ⇐ من أشخاص', href: 'orders.html?tab=inbound&in=in&stage=arr' },
run: function () { return countOf('gmt_shipments', 'ref_type=eq.inbound&voided=is.false&received_at=is.null&carrier_live->>cls=in.(branch,got)'); },
tone: 'warn'
},
{
id: 'returns_at_office',
title: '↩️ مرتجعات وصلت لمكتب الشحن — روح استلمها',
why: 'مرتجع وصل لمكتب شركة الشحن ولسّا ما أكّدنا استلامه — بيضلّ بالمجموع لحين «✅ استلمناه».',
go: { label: 'الأوردرات ⇐ 📥 لازم نستلم ⇐ مرتجعات', href: 'orders.html?tab=inbound&in=ret&stage=arr' },
run: function () { return countOf('gmt_orders', 'return_info->>stage=eq.arrived&status=neq.returned'); },
tone: 'warn'
},
{
id: 'po_payments_due',
admin: true,
title: 'دفعات للمورّدين مستحقّة أو متأخّرة',
why: 'فاتورة شراء باقي عليها مبلغ وموعد استحقاقه اليوم أو فات (TASK-B0545 · A1004 P1).',
go: { label: 'المشتريات ⇐ 📒 الآجلة', href: 'purchase.html?aging=1' },
run: function () {
return __awaiter(this, void 0, void 0, function () {
var d, H, t, r, rows, last, ids, r2, inv, e_5;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
d = db();
if (!d)
return [2, { err: 'لا مفاتيح قاعدة في هذه الصفحة' }];
H = { apikey: d.key, Authorization: 'Bearer ' + d.key }, t = damDay(0);
_a.label = 1;
case 1:
_a.trys.push([1, 6, , 7]);
return [4, fetch(d.url + '/rest/v1/gmt_po_payments?voided=is.false&due_at=not.is.null&select=purchase_id,due_at&limit=5000', { headers: H })];
case 2:
r = _a.sent();
if (!r.ok)
return [2, { err: 'HTTP ' + r.status }];
return [4, r.json()];
case 3:
rows = _a.sent(), last = {};
rows.forEach(function (x) { var k = String(x.purchase_id); if (!last[k] || String(x.due_at) > last[k])
last[k] = String(x.due_at).slice(0, 10); });
ids = Object.keys(last).filter(function (k) { return last[k] <= t; });
if (!ids.length)
return [2, { n: 0 }];
return [4, fetch(d.url + '/rest/v1/import_log?id=in.(' + ids.join(',') + ')&select=id,total_amount,cash_payment', { headers: H })];
case 4:
r2 = _a.sent();
if (!r2.ok)
return [2, { err: 'HTTP ' + r2.status }];
return [4, r2.json()];
case 5:
inv = _a.sent();
return [2, { n: inv.filter(function (p) { return (Number(p.total_amount) || 0) - (Number(p.cash_payment) || 0) > 0.005; }).length }];
case 6:
e_5 = _a.sent();
return [2, { err: (e_5 && e_5.message) || 'تعذّر الاتصال' }];
case 7: return [2];
}
});
});
},
tone: 'warn'
},
{
id: 'products_zero',
title: 'منتجاتٌ نفد مخزونها كلّياً',
why: 'تظهر للزبون في المتجر ولا يمكن تسليمُها.',
go: { label: 'الجرد', href: 'inventory.html' },
run: function () {
return __awaiter(this, void 0, void 0, function () {
var d, r, keys, e_6;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
d = db();
if (!d)
return [2, { err: 'لا مفاتيح قاعدة في هذه الصفحة' }];
_a.label = 1;
case 1:
_a.trys.push([1, 4, , 5]);
return [4, fetch(d.url + '/rest/v1/inv_columns?select=key_name&include_in_total=eq.true', { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } })];
case 2:
r = _a.sent();
if (!r.ok)
return [2, { err: 'HTTP ' + r.status }];
return [4, r.json()];
case 3:
keys = (_a.sent()).map(function (x) { return String(x.key_name || ''); }).filter(function (k) { return /^[A-Za-z0-9_]+$/.test(k); });
if (!keys.length)
return [2, { err: 'لا أعمدة مخزون محسوبة' }];
return [2, countOf('products', 'and=(' + keys.map(function (k) { return 'or(' + k + '.is.null,' + k + '.lte.0)'; }).join(',') + ')')];
case 4:
e_6 = _a.sent();
return [2, { err: (e_6 && e_6.message) || 'تعذّر الاتصال' }];
case 5: return [2];
}
});
});
},
tone: 'info'
},
{
id: 'hiring_new',
admin: true,
title: 'طلباتُ توظيفٍ جديدة',
why: 'طلبٌ وصل ولم يُراجَع.',
go: { label: 'التوظيف', href: 'أدمن_التوظيف.html' },
run: function () { return countOf('gmt_job_applications', 'status=eq.' + encodeURIComponent('جديد')); },
tone: 'info'
}
];
ITEMS.push({
id: 'store_orders_new',
title: 'طلباتٌ جديدة من المتجر الإلكتروني',
why: 'زبونٌ طلب من المتجر وما زال الطلب بانتظار التجهيز.',
go: { label: 'الأوردرات', href: 'orders.html' },
run: function () { return countOf('gmt_orders', 'status=eq.pending&branch=eq.' + encodeURIComponent('المتجر الإلكتروني')); },
tone: 'warn'
}, {
id: 'devices_no_serial',
title: 'أجهزة ناقصها رقم (سيريال/IMEI)',
why: 'كاميرات ودرونات وأجهزة موجودة بالمحل ورقمها مو مسجّل. امسح رقم كلّ وحدة.',
get go() { return isAdmin() ? { label: 'سجلّ الأجهزة', href: 'سجل_الأجهزة.html?tab=need' } : { label: 'امسح أرقامها', href: 'pos.html?go=noserial' }; },
run: noSerial,
tone: 'info'
}, {
id: 'expenses_pending',
admin: true,
title: 'مصاريف بانتظار موافقتك',
why: 'مصروفٌ سجّلته نقطة بيع ولم يُعتمد — الصندوق لا يُخصم حتى توافق.',
go: { label: 'أدمن نقاط البيع', href: 'admin_pos.html' },
run: function () { return countOf('gmt_expenses', 'approved=is.false'); },
tone: 'warn'
}, {
id: 'stock_counts_pending',
admin: true,
title: 'جرود نقاط بيع بانتظار مراجعتك',
why: 'نقطة بيع عدّت بضاعتها وأرسلت الجرد — المخزون لا يتغيّر حتى تعتمد التسوية أو تُرجعه بملاحظة.',
go: { label: 'جرود النقاط', href: 'admin_pos.html?counts=1' },
run: function () { return countOf('stock_counts', 'details->>status=eq.submitted'); },
tone: 'warn'
}, {
id: 'commissions_pending',
admin: true,
title: 'عمولاتٌ بانتظار مراجعتك',
why: 'فواتير بيعٍ عمولتها لم تُعتمد بعد.',
go: { label: 'أدمن نقاط البيع', href: 'admin_pos.html' },
run: function () {
return __awaiter(this, void 0, void 0, function () {
var q, c, d, r, x, _a, _1;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
q = 'approved=is.false&paid=is.false';
return [4, countOf('invoice_commissions', q)];
case 1:
c = _b.sent();
if (c.err || !(c.n > 0))
return [2, c];
_b.label = 2;
case 2:
_b.trys.push([2, 7, , 8]);
d = db();
return [4, fetch(d.url + '/rest/v1/invoice_commissions?select=invoice_id&invoice_id=not.is.null&order=created_at.desc&limit=1&' + q, { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } })];
case 3:
r = _b.sent();
if (!r.ok) return [3, 5];
return [4, r.json()];
case 4:
_a = (_b.sent())[0];
return [3, 6];
case 5:
_a = null;
_b.label = 6;
case 6:
x = _a;
if (x && x.invoice_id)
c.href = 'admin_pos.html?invoice=' + encodeURIComponent(x.invoice_id);
return [3, 8];
case 7:
_1 = _b.sent();
return [3, 8];
case 8: return [2, c];
}
});
});
},
tone: 'info'
}, {
id: 'transfers_received_today',
admin: true,
title: 'فواتير نقلٍ أكّد فرعُها استلامَها اليوم',
why: 'الفرع المستلِم أقرّ بوصول البضاعة وأُضيفت لمخزونه — للاطّلاع.',
go: { label: 'فواتير النقل', href: 'inventory.html' },
run: function () { var d = new Date(Date.now() - 24 * 3600 * 1000).toISOString(); return countOf('branch_stock_transfers', 'status=eq.received&received_at=gte.' + encodeURIComponent(d)); },
tone: 'info'
}, {
id: 'accounts_pending',
admin: true,
title: 'حساباتٌ جديدة بانتظار الموافقة',
why: 'مستخدمٌ أنشأ حساباً ويتصفّح فقط حتى توافق.',
go: { label: 'الأمان والمستخدمون', href: 'الأمان_والمستخدمون.html' },
run: function () {
try {
if (sessionStorage.getItem('gmt_no_users_approved') === '1')
return Promise.resolve({ n: 0 });
}
catch (_) { }
return Promise.resolve(countOf('gmt_users', 'approved=is.false')).then(function (res) {
if (res && res.err && /42703|approved|does not exist/i.test(String(res.err))) {
try {
sessionStorage.setItem('gmt_no_users_approved', '1');
}
catch (_) { }
return { n: 0 };
}
return res;
});
},
tone: 'warn'
});
ITEMS.push({
id: 'products_unpriced',
admin: true,
title: 'منتجات بانتظار تسعيرك (سعر البيع صفر)',
why: 'منتجٌ عنده كمّية أو بالطريق وسعر بيعه صفر — ما بينباع بسعرٍ صحيح لحدّ ما تحدّد الأدنى والجملة والبيع.',
go: { label: 'المنتجات والكتالوج', href: 'المنتجات.html' },
run: function () { return countOf('products', 'price=eq.0&or=(china.gt.0,germany.gt.0,homs.gt.0,daraa.gt.0,haleb.gt.0,kurani.gt.0,sarmada.gt.0,fakhouri.gt.0,hny_sbyl.gt.0)'); },
tone: 'warn'
}, {
id: 'price_proposals',
admin: true,
title: 'أسعار ناطرة موافقتك',
why: 'أسعار مقترحة لمنتجات سعرها غلط — ولا واحد بيتغيّر قبل ما تكبس «اعتمد».',
go: { label: 'مراجعة الأسعار', href: 'مراجعة_الأسعار_والمشتريات.html' },
run: function () {
var d = db();
if (!d)
return { err: 'لا مفاتيح قاعدة في هذه الصفحة' };
return fetch(d.url + '/rest/v1/gmt_settings?key=eq.price_review&select=value', { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } })
.then(function (r) { return r.ok ? r.json() : []; })
.then(function (a) { var v = {}; try {
v = JSON.parse((a[0] && a[0].value) || '{}') || {};
}
catch (_) { } return { n: (v.items || []).filter(function (x) { return x && x.status === 'pending'; }).length }; })
.catch(function (e) { return { err: String(e && e.message || e) }; });
},
tone: 'warn'
}, {
id: 'debts_overdue',
admin: true,
title: 'ديون استحقاقها فات',
why: 'دين (علينا أو لنا) تاريخ استحقاقه عدّى ولسّا مو مسدَّد — بيحتاج تحصيل أو سداد.',
go: { label: 'الديون', href: 'admin_pos.html?tab=debts' },
run: function () { return countOf('gmt_manual_debts', 'settled=is.false&voided=is.false&due_date=lt.' + damDay(0)); },
tone: 'warn'
}, {
id: 'debts_due_soon',
admin: true,
title: 'ديون موعدها قرب',
why: 'دين (علينا أو لنا) موعده اليوم أو خلال ٣ أيّام ولسّا مو مسدَّد.',
go: { label: 'الديون', href: 'admin_pos.html?tab=debts' },
run: function () { var d = damDay; return countOf('gmt_manual_debts', 'settled=is.false&voided=is.false&due_date=gte.' + d(0) + '&due_date=lte.' + d(3)); },
tone: 'info'
}, {
id: 'deposits_due',
admin: true,
title: 'أرباح ودائع لازم تندفع',
why: 'ربح شهري لمودِع موعده فات أو جاي خلال ٣ أيّام.',
go: { label: 'الودائع', href: 'admin_pos.html?tab=debts' },
run: function () {
return __awaiter(this, void 0, void 0, function () {
var d, r, e_7;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
try {
if (sessionStorage.getItem('gmt_no_deposits') === '1')
return [2, { n: 0 }];
}
catch (_) { }
d = db();
if (!d)
return [2, { err: 'لا مفاتيح قاعدة في هذه الصفحة' }];
_a.label = 1;
case 1:
_a.trys.push([1, 7, , 8]);
return [4, fetch(d.url + '/rest/v1/gmt_deposits?select=id&limit=1', { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key }, gmtMaybeMissing: true })];
case 2:
r = _a.sent();
if (r.status === 404) {
try {
sessionStorage.setItem('gmt_no_deposits', '1');
}
catch (_) { }
return [2, { n: 0 }];
}
if (!r.ok)
return [2, { err: 'HTTP ' + r.status }];
return [4, r.json()];
case 3:
if (!(_a.sent()).length)
return [2, { n: 0 }];
if (!!global.GMTDeposits) return [3, 5];
return [4, new Promise(function (res, rej) { var s = document.createElement('script'); s.src = "old/gmt-deposits.js?v=20261215b2239"; s.onload = res; s.onerror = function () { rej(new Error('تعذّر تحميل وحدة الودائع')); }; document.head.appendChild(s); })];
case 4:
_a.sent();
_a.label = 5;
case 5: return [4, global.GMTDeposits.dueCount()];
case 6: return [2, _a.sent()];
case 7:
e_7 = _a.sent();
return [2, { err: (e_7 && e_7.message) || 'تعذّر الاتصال' }];
case 8: return [2];
}
});
});
},
tone: 'warn'
}, {
id: 'subs_due',
admin: true,
title: 'اشتراكات لازم تندفع (قريبة أو متأخّرة)',
why: 'اشتراك أو مصروف متكرّر موعده خلال 3 أيام أو فات — ما بينحسب مصروف لحتى تسجّل دفعته.',
go: { label: 'الاشتراكات', href: 'admin_pos.html?tab=accounting&subs=1' },
run: function () {
return __awaiter(this, void 0, void 0, function () {
var d, r, row, doc, e_8;
var _a;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
d = db();
if (!d)
return [2, { err: 'لا مفاتيح قاعدة في هذه الصفحة' }];
_b.label = 1;
case 1:
_b.trys.push([1, 7, , 8]);
return [4, fetch(d.url + '/rest/v1/gmt_settings?key=eq.acc_subscriptions&select=value', { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } })];
case 2:
r = _b.sent();
if (!r.ok)
return [2, { err: 'HTTP ' + r.status }];
return [4, r.json()];
case 3:
row = (_b.sent())[0], doc = null;
try {
doc = row && JSON.parse(row.value);
}
catch (_) {
return [2, { err: 'قائمة الاشتراكات ما عم تنقرا' }];
}
if (!doc || !(doc.items || []).length)
return [2, { n: 0 }];
if (!!global.GMTSubs) return [3, 5];
return [4, new Promise(function (ok, no) { var s = document.createElement('script'); s.src = "old/gmt-subs.js?v=20261215b2659"; s.onload = ok; s.onerror = function () { no(new Error('تعذّر تحميل الاشتراكات')); }; document.head.appendChild(s); })];
case 4:
_b.sent();
_b.label = 5;
case 5:
_a = {};
return [4, global.GMTSubs.dueNow()];
case 6: return [2, (_a.n = _b.sent(), _a)];
case 7:
e_8 = _b.sent();
return [2, { err: (e_8 && e_8.message) || 'تعذّر الاتصال' }];
case 8: return [2];
}
});
});
},
tone: 'warn'
}, {
id: 'custody_late',
admin: true,
title: 'معدّات عند ناس فات موعد رجوعها',
why: 'أعطيناها لحدا (إعارة/أمانة/صيانة) وحدّدت موعد رجوع وفات — اتّصل فيه أو سجّل رجوعها.',
go: { label: 'عند ناس', href: 'inventory.html?out=1' },
run: function () {
return __awaiter(this, void 0, void 0, function () {
var d, r, e_9;
var _a;
return __generator(this, function (_b) {
switch (_b.label) {
case 0:
d = db();
if (!d)
return [2, { err: 'لا مفاتيح قاعدة في هذه الصفحة' }];
_b.label = 1;
case 1:
_b.trys.push([1, 7, , 8]);
return [4, fetch(d.url + '/rest/v1/gmt_custody?select=id&status=eq.open&limit=1', { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } })];
case 2:
r = _b.sent();
if (!r.ok)
return [2, { err: 'HTTP ' + r.status }];
return [4, r.json()];
case 3:
if (!(_b.sent()).length)
return [2, { n: 0 }];
if (!!global.GMTCustody) return [3, 5];
return [4, new Promise(function (ok, no) { var s = document.createElement('script'); s.src = "old/gmt-custody.js?v=20261215b3051"; s.onload = ok; s.onerror = function () { no(new Error('تعذّر تحميل «عند ناس»')); }; document.head.appendChild(s); })];
case 4:
_b.sent();
_b.label = 5;
case 5:
_a = {};
return [4, global.GMTCustody.lateCount()];
case 6: return [2, (_a.n = _b.sent(), _a)];
case 7:
e_9 = _b.sent();
return [2, { err: (e_9 && e_9.message) || 'تعذّر الاتصال' }];
case 8: return [2];
}
});
});
},
tone: 'warn'
}, {
id: 'quotes_followup',
admin: true,
title: 'عروض سعر بانتظار متابعتك',
why: 'عرض سعر وصل موعد متابعته وما انتحوّل لفاتورة — الزبون ممكن يروح لغيرنا.',
go: { label: 'عروض السعر', href: 'quote.html' },
run: function () { return countOf('gmt_quotes', 'follow_up_at=lt.' + encodeURIComponent(new Date().toISOString()) + '&invoice_id=is.null'); },
tone: 'info'
}, {
id: 'purchases_in_transit',
admin: true,
title: 'فواتير شراء بالطريق (بانتظار الوصول)',
why: 'فواتير استيراد لسّا ما وصلت — بتحتاج متابعة تتبّع/وصول.',
go: { label: 'المشتريات', href: 'purchase.html' },
run: function () { return countOf('import_log', 'status=eq.transit&inv_type=neq.instant'); },
tone: 'info'
});
var _lastResults = null;
function isAdmin() {
try {
if (global.GMTRole && GMTRole.isAdmin)
return !!GMTRole.isAdmin();
}
catch (_) { }
try {
return sessionStorage.getItem('gmt_admin_mode') === '1';
}
catch (_) {
return false;
}
}
function canOpen(href) {
var P = global.GMTPerm;
return !P || !P.can || P.can(href);
}
function visible(it) {
if (isAdmin())
return true;
var P = global.GMTPerm;
if (it.admin)
return !!(P && P.adminOnly && P.adminOnly(it.go.href) && P.can(it.go.href));
return canOpen(it.go.href);
}
function visibleItems() { return ITEMS.filter(visible); }
var _collecting = null, _lastAt = 0;
function collect() {
if (_collecting)
return _collecting;
var list = visibleItems(), out = new Array(list.length), i = 0;
function lane() {
return __awaiter(this, void 0, void 0, function () { var k, r, e_10; return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!(i < list.length)) return [3, 5];
k = i++;
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, list[k].run()];
case 2:
r = _a.sent();
return [3, 4];
case 3:
e_10 = _a.sent();
r = { err: (e_10 && e_10.message) || 'خطأ' };
return [3, 4];
case 4:
r = r || {};
out[k] = { item: list[k], n: r.n, err: r.err, href: r.href };
return [3, 0];
case 5: return [2];
}
}); });
}
_collecting = Promise.all([lane(), lane(), lane(), lane()]).then(function () { _lastResults = out; _lastAt = Date.now(); _collecting = null; saveBadge(out); return out; }, function (e) { _collecting = null; throw e; });
return _collecting;
}
function style() {
if (document.getElementById('gmtnotify-style'))
return;
var css = [
".gn-ov{position:fixed;top:0;right:0;bottom:0;left:0;background:rgba(15,23,42,.55);display:flex;align-items:flex-start;",
'justify-content:center;padding:22px 14px;z-index:' + Z + ';font-family:Cairo,Tajawal,system-ui,sans-serif;',
'opacity:0;transition:opacity .16s;overflow-y:auto}',
'.gn-ov.in{opacity:1}',
'.gn-bx{background:#fff;border-radius:18px;max-width:560px;width:100%;direction:rtl;text-align:right;',
'box-shadow:0 24px 60px rgba(2,6,23,.3);overflow:hidden}',
'.gn-hd{padding:16px 18px;background:linear-gradient(135deg,#15171d,#8a000d 75%,#D5001C);color:#fff}',
'.gn-hd h3{margin:0;font-size:17px;font-weight:900}',
'.gn-hd p{margin:5px 0 0;font-size:12px;opacity:.9;line-height:1.8}',
'.gn-bd{padding:12px 14px 6px;max-height:62vh;overflow-y:auto}',
'.gn-row{border:1.5px solid #e5e7eb;border-radius:13px;padding:11px 13px;margin-bottom:9px;display:flex;',
'gap:11px;align-items:flex-start}',
'.gn-row.warn{border-color:#fdba74;background:#fff7ed}',
'.gn-row.quiet{opacity:.6}',
'.gn-row.err{border-color:#fca5a5;background:#fef2f2}',
'.gn-n{flex:0 0 auto;min-width:36px;height:36px;border-radius:11px;display:flex;align-items:center;',
'justify-content:center;font-weight:900;font-size:15px;background:#f1f5f9;color:#334155;padding:0 7px}',
'.gn-row.warn .gn-n{background:#D5001C;color:#fff}',
'.gn-row.err .gn-n{background:#fee2e2;color:#991b1b;font-size:12px}',
'.gn-t{font-size:13.5px;font-weight:800;color:#0f172a;line-height:1.7}',
'.gn-w{font-size:11.5px;color:#526077;line-height:1.75;margin-top:2px}',
'.gn-go{margin-top:6px;display:inline-block;font-size:11.5px;font-weight:800;color:#D5001C;',
'background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:4px 10px;text-decoration:none}',
".gn-ft{padding:12px 16px 16px;display:flex;gap:8px}\n.gn-ft>*+*{margin-right:8px}",
'.gn-b{flex:1;padding:11px;border:0;border-radius:11px;font-weight:800;font-size:13.5px;',
'font-family:inherit;cursor:pointer}',
'.gn-b.pri{background:#D5001C;color:#fff}.gn-b.sec{background:#f1f5f9;color:#475569}',
'.gn-dot{position:absolute;top:-2px;left:-2px;min-width:16px;height:16px;border-radius:99px;',
'background:#D5001C;color:#fff;font-size:9px;font-weight:900;display:flex;align-items:center;',
'justify-content:center;padding:0 4px;border:1.5px solid #fff}',
'.gn-ts{flex:0 0 auto;white-space:nowrap;align-self:center;font-size:11.5px;color:#5b6472;text-align:center}'
].join('');
var st = document.createElement('style');
st.id = 'gmtnotify-style';
st.textContent = css;
(document.head || document.documentElement).appendChild(st);
}
function esc(s) {
return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
});
}
function open() {
return __awaiter(this, void 0, void 0, function () {
function close() {
if (closed)
return;
closed = true;
document.removeEventListener('keydown', onKey, true);
ov.classList.remove('in');
ov.removeAttribute('data-gmt-modal');
try {
localStorage.setItem(LAST_SEEN_KEY, String(Date.now()));
}
catch (e) { }
setTimeout(function () { try {
ov.remove();
}
catch (e) { } }, 180);
paintBadge(0);
}
function onKey(e) { if (e.key === 'Escape') {
e.stopPropagation();
close();
} }
function fill() {
return __awaiter(this, void 0, void 0, function () {
var body, rb, rows, html, anyAction;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
body = ov.querySelector('#gn-body'), rb = ov.querySelector('#gn-refresh');
rb.disabled = true;
_a.label = 1;
case 1:
_a.trys.push([1, , 3, 4]);
body.innerHTML = '<div style="padding:22px;text-align:center;color:#5b6472;font-size:13px">جارٍ السؤال…</div>';
return [4, collect()];
case 2:
rows = _a.sent();
html = '';
anyAction = 0;
rows.forEach(function (r) {
var cls = r.err ? 'err' : (r.n > 0 ? (r.item.tone === 'warn' ? 'warn' : '') : 'quiet');
var num = r.err ? 'تعذّر' : String(r.n);
if (!r.err && r.n > 0)
anyAction++;
html += '<div class="gn-row ' + cls + '">' +
'<div class="gn-n">' + esc(num) + '</div>' +
'<div style="flex:1;min-width:0">' +
'<div class="gn-t">' + esc(r.item.title) + '</div>' +
'<div class="gn-w">' + esc(r.err ? ('تعذّرت القراءة: ' + r.err + ' — لا أكتب «صفر» لأنّي لا أعرف.') : r.item.why) + '</div>' +
((!r.err && r.n > 0 && (isAdmin() || canOpen(r.item.go.href))) ? '<a class="gn-go" href="' + esc(r.href || r.item.go.href) + '">افتح ' + esc(r.item.go.label) + ' ↗</a>' : '') +
'</div></div>';
});
if (!anyAction) {
html = '<div style="padding:16px;text-align:center;background:#f0fdf4;border:1.5px solid #86efac;' +
'border-radius:13px;color:#166534;font-size:13.5px;font-weight:800;margin-bottom:9px">' +
'✅ لا شيء ينتظر تدخّلك الآن</div>' + html;
}
if (!ov.isConnected)
return [2];
body.innerHTML = html;
ov.querySelector('#gn-ts').textContent = 'آخر تحديث ' + (window.GMTClock && GMTClock.now ? GMTClock.now() : new Date()).toLocaleTimeString('ar-SY-u-nu-latn', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Damascus' });
return [3, 4];
case 3:
rb.disabled = false;
return [7];
case 4: return [2];
}
});
});
}
var ov, closed;
return __generator(this, function (_a) {
if (document.querySelector('.gn-ov'))
return [2];
style();
ov = document.createElement('div');
ov.className = 'gn-ov';
ov.setAttribute('data-gmt-modal', '');
ov.setAttribute('role', 'dialog');
ov.setAttribute('aria-modal', 'true');
ov.setAttribute('aria-labelledby', 'gn-title');
ov.innerHTML =
'<div class="gn-bx">' +
'<div class="gn-hd"><h3 id="gn-title">📋 ينتظرك — ما يحتاج تدخّلك</h3>' +
'<p>كلُّ ما يحتاج تدخّلاً الآن، من كل أدوات النظام في مكانٍ واحد.</p></div>' +
'<div class="gn-bd" id="gn-body"><div style="padding:22px;text-align:center;color:#5b6472;font-size:13px">جارٍ السؤال…</div></div>' +
'<div class="gn-ft">' +
'<button class="gn-b pri" id="gn-refresh">تحديث</button>' +
'<span class="gn-ts" id="gn-ts" aria-live="polite"></span>' +
'<button class="gn-b sec" id="gn-close" data-gmt-close>إغلاق</button>' +
'</div>' +
'</div>';
document.body.appendChild(ov);
requestAnimationFrame(function () { ov.classList.add('in'); });
closed = false;
document.addEventListener('keydown', onKey, true);
ov._gmtClose = close;
ov.addEventListener('click', function (e) { if (e.target === ov)
close(); });
ov.querySelector('#gn-close').onclick = close;
ov.querySelector('#gn-refresh').onclick = function () { fill(); };
fill();
return [2];
});
});
}
function paintBadge(n) {
var dot = document.getElementById('gn-badge');
if (!dot)
return;
if (n > 0) {
dot.textContent = n > 99 ? '99+' : String(n);
dot.style.display = 'flex';
}
else
dot.style.display = 'none';
}
function mountButton() {
if (document.getElementById('gmt-notify-btn'))
return;
if (!global.GMT_INTERNAL)
return;
try {
if (!localStorage.getItem('gmt_session') || /[?&]w=/.test(location.search))
return;
}
catch (_) {
return;
}
var b = document.createElement('button');
b.id = 'gmt-notify-btn';
b.type = 'button';
b.title = 'ينتظرك — كلُّ ما يحتاج تدخّلاً';
b.setAttribute('aria-label', 'ينتظرك — ما يحتاج تدخّلاً');
b.style.cssText = 'position:relative;display:inline-flex;align-items:center;justify-content:center;' +
'width:30px;height:30px;border-radius:9px;border:1px solid rgba(15,23,42,.10);background:#fff;' +
'cursor:pointer;font-size:14px;line-height:1;padding:0;transition:background .14s,border-color .14s;';
b.onmouseenter = function () { b.style.background = '#f8fafc'; };
b.onmouseleave = function () { b.style.background = '#fff'; };
b.innerHTML =
'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#475569" ' +
'stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
'<rect x="5" y="3.5" width="14" height="18" rx="2.5"/><path d="M9 3.5h6v3H9z"/>' +
'<path d="m8.5 13 2.2 2.2 4.8-4.8"/></svg>' +
'<span class="gn-dot" id="gn-badge" style="display:none"></span>';
b.onclick = function () { open(); };
style();
var ib = null;
if (!global.GMT_HOME_SHELL && !document.getElementById('gmt-inbox-btn') && !/مركز_الإشعارات/.test(decodeURIComponent(location.pathname))) {
ib = document.createElement('a');
ib.id = 'gmt-inbox-btn';
ib.href = 'مركز_الإشعارات.html';
ib.setAttribute('data-gmt-bell', '');
ib.setAttribute('data-keep-fab', '1');
ib.title = 'مركز الإشعارات — كل إشعاراتك';
ib.setAttribute('aria-label', 'مركز الإشعارات');
ib.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
'<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';
}
var tries = 0;
(function attach() {
var host = document.getElementById('gmt-refresh-bar') ||
document.querySelector('.gmt-refresh-bar');
if (host) {
host.insertBefore(b, host.firstChild);
if (ib)
host.insertBefore(ib, b);
return;
}
if (++tries < 20) {
setTimeout(attach, 100);
return;
}
b.style.cssText += "position:fixed;top:8px;right:8px;z-index:" + (Z - 50) + ';';
document.body.appendChild(b);
})();
}
var CACHE_KEY = 'gmt_notify_badge', CACHE_MS = 120000;
function whoKey() { var u = {}; try {
u = JSON.parse(localStorage.getItem('gmt_session') || '{}') || {};
}
catch (_) { } return [isAdmin() ? 'A' : 'S', u.id || u.username || u.name || '', u.branch_key || '', visibleItems().map(function (i) { return i.id; }).join(',')].join('|'); }
function countUp(rows) { return rows.reduce(function (s, r) { return s + ((!r.err && r.n > 0) ? 1 : 0); }, 0); }
function saveBadge(rows) { try {
if (rows.some(function (r) { return r.err; }))
localStorage.removeItem(CACHE_KEY);
else
localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), who: whoKey(), n: countUp(rows) }));
}
catch (_) { } }
function cachedN() { try {
var c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'), age = c ? Date.now() - c.at : -1;
return c && age >= 0 && age < CACHE_MS && c.who === whoKey() && c.n >= 0 ? c.n : null;
}
catch (_) {
return null;
} }
function quietCount() {
return __awaiter(this, void 0, void 0, function () {
var rows, n, _a, _b, e_11;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
_c.trys.push([0, 4, , 5]);
rows = _lastResults && Date.now() - _lastAt < 20000 ? _lastResults : null, n = rows ? null : cachedN();
if (!(n == null)) return [3, 3];
_a = countUp;
_b = rows;
if (_b) return [3, 2];
return [4, collect()];
case 1:
_b = (_c.sent());
_c.label = 2;
case 2:
n = _a.apply(void 0, [_b]);
_c.label = 3;
case 3:
paintBadge(n);
try {
global.dispatchEvent(new CustomEvent('gmt-notify-count', { detail: { n: n } }));
}
catch (_) { }
return [3, 5];
case 4:
e_11 = _c.sent();
return [3, 5];
case 5: return [2];
}
});
});
}
global.GMTNotify = {
open: open,
items: ITEMS,
visibleItems: visibleItems,
collect: collect,
last: function () { return _lastResults; },
mount: mountButton
};
function boot() {
mountButton();
setTimeout(quietCount, 2500);
}
if (document.readyState === 'loading')
document.addEventListener('DOMContentLoaded', boot);
else
boot();
})(window);
