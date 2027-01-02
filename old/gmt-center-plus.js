(function (global) {
'use strict';
var DAY = 864e5, COVER = 30, SLOW = 45;
function cents(v) { return Math.round((Number(v) || 0) * 100); }
function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function usd(n) { n = Number(n) || 0; return (n < -0.004 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
function T(at) { var t = new Date(at || 0).getTime(); return isFinite(t) ? t : 0; }
function moves(invs, b) {
var out = [], ord = {};
(invs || []).forEach(function (i) { if (i.order_id || i.order_serial)
ord[String(i.original_invoice_id || i.id)] = 1; });
(invs || []).forEach(function (i) {
if (/^\[تدريب\]/.test(i.customer_name || ''))
return;
var back = i.original_invoice_id || i.is_refund || i.sale_type === 'مرتجع', bad = /\[تالفة على المركز\]/.test(i.notes || ''), pool = String(i.original_invoice_id || i.id);
(i.invoice_items || []).forEach(function (x) {
if (!x.product_id || (x.branch_key && x.branch_key !== b))
return;
var q = Math.abs(Number(x.qty) || 0);
if (!q || bad)
return;
out.push({ pid: String(x.product_id), q: back ? -q : q, at: T(i.created_at), ord: !!ord[pool] });
});
});
return out;
}
function insight(A, invs, tr, now, adm) {
var P = {}, M = moves(invs, A.branch), cost = {}, qc = {}, coming = {}, noCost = 0, costSum = 0;
function p(id, name) { id = String(id); var x = P[id] || (P[id] = { pid: id, name: name || '', left: 0, got: 0, price: 0, guide: null, first: 0, last: 0, at: -1, s30: 0, sold: 0, coming: 0 }); if (name && !x.name)
x.name = name; return x; }
(A.lots || []).forEach(function (l) {
var x = p(l.product_id, l.product_name), t = T(l.at);
x.left += Number(l.left_qty) || 0;
x.got += Number(l.got) || 0;
if (t && (!x.first || t < x.first))
x.first = t;
if (t > x.at) {
x.at = t;
x.price = Number(l.price) || 0;
x.guide = l.guide == null ? null : Number(l.guide);
}
});
(tr || []).forEach(function (i) {
var pid = String(i.product_id), q = Number(i.qty) || 0, st = (i.branch_stock_transfers || {}).status;
if (st === 'cancelled' || !(q > 0))
return;
if (!i.received_at) {
coming[pid] = (coming[pid] || 0) + q;
if (P[pid])
P[pid].coming += q;
}
if (Number(i.unit_cost) > 0) {
cost[pid] = (cost[pid] || 0) + q * Number(i.unit_cost);
qc[pid] = (qc[pid] || 0) + q;
}
});
M.forEach(function (m) {
var x = p(m.pid);
x.sold += m.q;
if (m.q > 0 && m.at > x.last)
x.last = m.at;
if (now - m.at <= COVER * DAY)
x.s30 += m.q;
if (!m.ord) {
if (qc[m.pid])
costSum += m.q * cost[m.pid] / qc[m.pid];
else
noCost += m.q;
}
});
var all = Object.keys(P).map(function (k) { return P[k]; }), need = [], slow = [];
all.forEach(function (x) {
if (!x.got)
return;
var days = Math.min(COVER, Math.max(7, (now - x.first) / DAY)), rate = Math.max(0, x.s30) / days;
x.rate = rate;
x.cover = rate > 0 ? Math.floor(x.left / rate) : null;
var want = Math.ceil(rate * COVER - 1e-9) - x.left - x.coming;
if (rate > 0 && want > 0)
need.push(Object.assign({ want: want }, x));
var idle = Math.floor((now - Math.max(x.last, x.first)) / DAY);
if (x.left > 0 && x.first && idle >= SLOW)
slow.push(Object.assign({ idle: idle, value: x.left * x.price }, x));
});
need.sort(function (a, b) { return (a.cover - b.cover) || (b.rate - a.rate); });
slow.sort(function (a, b) { return b.value - a.value; });
var mm = {};
(A.sales || []).forEach(function (s) { if (s.ord || !s.at)
return; var k = String(s.at).slice(0, 7), m = mm[k] || (mm[k] = { m: k, n: 0, net: 0, due: 0, profit: 0 }); m.n++; m.net += cents(s.net); m.due += cents(s.due); m.profit += cents(s.profit); });
var months = Object.keys(mm).sort().reverse().map(function (k) { var m = mm[k]; return { m: k, n: m.n, net: m.net / 100, due: m.due / 100, profit: m.profit / 100 }; });
var top = all.filter(function (x) { return x.sold > 0; }).sort(function (a, b) { return b.sold - a.sold; }).slice(0, 5);
var r = { items: all, need: need, slow: slow, months: months, top: top, slowValue: slow.reduce(function (s, x) { return s + cents(x.value); }, 0) / 100 };
if (adm)
r.ours = { profit: (cents(A.due) - cents(costSum)) / 100, noCost: noCost };
return r;
}
function closing(A, I, reps) {
var n = I.items.reduce(function (s, x) { return s + x.left; }, 0), c = I.items.reduce(function (s, x) { return s + x.coming; }, 0), b = A.st ? A.st.balance : 0, w = A.st ? A.st.waiting : 0, owe = (A.sales || []).reduce(function (s, x) { return s + (x.ord ? 0 : cents(x.remaining)); }, 0) / 100, L = [];
function add(ok, t) { L.push({ ok: ok, t: t }); }
add(!n, n ? 'لسّا عنده ' + n + ' قطعة، قيمتها بسعرنا ' + usd(A.goods) : 'كلّ البضاعة رجعت أو انباعت');
add(!c, c ? 'في ' + c + ' قطعة بالطريق لعنده وما استلمها' : 'ما في بضاعة بالطريق لعنده');
add(Math.abs(b) < 0.005, Math.abs(b) < 0.005 ? 'الحساب مسكّر' : b > 0 ? 'باقي عنده ' + usd(b) : 'باقي له عنّا ' + usd(-b));
add(!(w > 0), w > 0 ? 'في ' + usd(w) + ' انبعتت وناطرة تأكيدنا' : 'ما في حوالة ناطرة تأكيد');
add(!(A.diff || []).length, (A.diff || []).length ? 'في ' + A.diff.length + ' منتج مخزونه غير حسابه' : 'المخزون مطابق للحساب');
add(reps === 0, reps == null ? 'ما قدرت أجيب أجهزة الصيانة، افحصها من شاشة الصيانة' : reps ? 'في ' + reps + ' جهاز صيانة استلمه وما تسلّم لصاحبه' : 'ما في أجهزة صيانة مفتوحة');
return { list: L, ready: L.every(function (x) { return x.ok; }), owe: owe };
}
function get(path) {
return __awaiter(this, void 0, void 0, function () {
var D, out, k, r, j;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
D = global.GMT_DB.MAIN, out = [];
k = 0;
_a.label = 1;
case 1:
if (!(k < 50)) return [3, 5];
return [4, global.fetch(D.url + '/rest/v1/' + path + '&limit=1000&offset=' + k * 1000, { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } })];
case 2:
r = _a.sent();
if (!r.ok)
throw new Error('ما قدرت أجيب حركة المركز. جرّب من جديد');
return [4, r.json()];
case 3:
j = _a.sent();
out = out.concat(j);
if (j.length < 1000)
return [2, out];
_a.label = 4;
case 4:
k++;
return [3, 1];
case 5: throw new Error('الحركات كتيرة وما انجابت كلّها');
}
});
});
}
function inIds(path, col, ids) {
return __awaiter(this, void 0, void 0, function () { var out, i, _a, _b; return __generator(this, function (_c) {
switch (_c.label) {
case 0:
out = [];
i = 0;
_c.label = 1;
case 1:
if (!(i < ids.length)) return [3, 4];
_b = (_a = out).concat;
return [4, get(path + '&' + col + '=in.(' + ids.slice(i, i + 60).map(encodeURIComponent).join(',') + ')')];
case 2:
out = _b.apply(_a, [_c.sent()]);
_c.label = 3;
case 3:
i += 60;
return [3, 1];
case 4: return [2, out];
}
}); });
}
function load(b, A, adm) {
return __awaiter(this, void 0, void 0, function () {
var tid, R, I, W, _1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
tid = {};
(A.lots || []).forEach(function (l) { if (l.transfer_id)
tid[l.transfer_id] = 1; });
return [4, Promise.all([
get('invoices?branch_key=eq.' + encodeURIComponent(A.branch || b) + '&created_at=gte.' + encodeURIComponent(A.since) + '&select=id,created_at,order_id,order_serial,is_refund,sale_type,original_invoice_id,notes,customer_name,invoice_items(product_id,qty,branch_key)&order=id'),
inIds('stock_transfer_items?select=id,transfer_id,product_id,qty,received_at' + (adm ? ',unit_cost' : '') + ',branch_stock_transfers(status)&order=id', 'transfer_id', Object.keys(tid))
])];
case 1:
R = _a.sent();
I = insight(A, R[0], R[1], Date.now(), adm);
if (!(adm && I.need.length)) return [3, 5];
_a.label = 2;
case 2:
_a.trys.push([2, 4, , 5]);
W = {};
return [4, inIds('products?select=id,haleb&order=id', 'id', I.need.map(function (x) { return x.pid; }))];
case 3:
(_a.sent()).forEach(function (x) { W[x.id] = Number(x.haleb) || 0; });
I.need.forEach(function (x) { if (x.pid in W)
x.wh = W[x.pid]; });
return [3, 5];
case 4:
_1 = _a.sent();
return [3, 5];
case 5: return [2, I];
}
});
});
}
function repairs(b) {
return __awaiter(this, void 0, void 0, function () {
var D, r, j, _2;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
_a.trys.push([0, 3, , 4]);
D = global.GMT_DB.MAIN;
return [4, global.fetch(D.url + '/rest/v1/rpc/gmt_repair_staff', { method: 'POST', headers: { apikey: D.key, Authorization: 'Bearer ' + D.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_op: 'list', p: {} }) })];
case 1:
r = _a.sent();
if (!r.ok)
return [2, null];
return [4, r.json()];
case 2:
j = _a.sent();
return [2, Array.isArray(j) ? j.filter(function (x) { return x.branch_key === b && !/^(returned|cancelled|delivered)$/.test(x.status || ''); }).length : null];
case 3:
_2 = _a.sent();
return [2, null];
case 4: return [2];
}
});
});
}
var B2 = 'display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-height:44px;border-radius:11px;padding:8px 14px;font:inherit;font-size:14px;font-weight:800;cursor:pointer;border:1.5px solid #cbd5e1;background:#fff;color:#0f172a;text-decoration:none', B1 = B2.replace('1.5px solid #cbd5e1;background:#fff;color:#0f172a', '0;background:#1f348f;color:#fff');
function fold(k, title, body, open) { return '<details data-cp-sec="' + k + '"' + (open ? ' open' : '') + ' style="border:1px solid #e2e8f0;border-radius:12px;margin-bottom:8px;background:#fff"><summary style="min-height:44px;box-sizing:border-box;padding:11px 12px;font-size:15px;font-weight:900;cursor:pointer">' + title + '</summary><div style="padding:0 12px 10px">' + body + '</div></details>'; }
function line(a, c, bad) { return '<div style="padding:8px 0;border-top:1px solid #eef2f7;overflow-wrap:anywhere"><b>' + a + '</b><div style="font-size:13px;color:' + (bad ? '#b91c1c;font-weight:800' : '#475569') + '">' + c + '</div></div>'; }
function turl(b, L) { return 'inventory.html?trf=' + encodeURIComponent('haleb:' + b + ':' + L.map(function (x) { var q = Math.min(99, x.wh == null ? x.want : Math.min(x.want, x.wh)); return x.pid + (q > 1 ? '*' + q : ''); }).join(',')) + '#transfer'; }
function sendable(I) { return I.need.filter(function (x) { return x.wh == null || x.wh > 0; }).slice(0, 40); }
function cover(x) { return x.left <= 0 ? 'خلص من عنده' : 'ضلّ ' + x.left + ' بيكفّوا ' + (x.cover < 1 ? 'أقلّ من يوم' : 'حوالي ' + x.cover + ' يوم'); }
function month(k) { var a = k.split('-'); return Number(a[1]) + '/' + a[0]; }
function html(A, I, adm) {
var h = '', S = adm ? sendable(I) : [];
if (adm && I.ours)
h += '<div data-cp-ours style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:10px 12px;margin-bottom:8px;font-weight:800">ربحنا نحن من هالمركز: <span dir="ltr">' + usd(I.ours.profit) + '</span>' + (I.ours.noCost ? '<div style="font-size:13px;color:#92400e">ما فيه كلفة ' + Math.abs(I.ours.noCost) + ' قطعة (ما إلها كلفة مكتوبة)، فالربح الحقيقي أقلّ</div>' : '') + '</div>';
if (I.need.length)
h += fold('need', (adm ? 'شو لازم نبعتله' : 'شو قرب يخلص عندك') + ' (' + I.need.length + ')', '<div style="font-size:13px;color:#475569;margin-bottom:4px">حسب بيع آخر ٣٠ يوم، ليكفّوا شهر.</div>' + I.need.slice(0, 40).map(function (x) {
return line(esc(x.name) + ' <span dir="ltr">×' + x.want + '</span>', cover(x) + (x.coming ? ' · بالطريق ' + x.coming : '') + (x.wh == null ? '' : x.wh <= 0 ? ' · ما في بالمستودع' : x.wh < x.want ? ' · بالمستودع ' + x.wh + ' بس' : ''), x.left <= 0 || x.wh === 0);
}).join('') +
(adm ? (S.length ? '<a data-cp-send href="' + esc(turl(A.branch, S)) + '" style="' + B1 + ';margin-top:8px;width:100%">جهّز فاتورة نقل فيهن</a><div style="font-size:12.5px;color:#475569;margin-top:4px">بتنفتح معبّاية. بتحطّ الأسعار وبتحفظها إنت.</div>' : '') : '<button type="button" data-cp-ask style="' + B1 + ';margin-top:8px;width:100%">اطلبهن من الإدارة (واتساب)</button>'), true);
if (I.slow.length)
h += fold('slow', 'بضاعة واقفة (' + I.slow.length + ') · <span dir="ltr">' + usd(I.slowValue) + '</span>', '<div style="font-size:13px;color:#475569;margin-bottom:4px">ما انباع منها شي من ' + SLOW + ' يوم أو أكتر.</div>' + I.slow.slice(0, 40).map(function (x) { return line(esc(x.name), 'ضلّ ' + x.left + ' · واقفة من ' + x.idle + ' يوم · ' + (adm ? 'سعرنا ' : 'سعر الإدارة ') + usd(x.price)); }).join(''));
if (I.months.length)
h += fold('months', 'شهر بشهر', '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13.5px"><tr style="color:#475569"><th style="text-align:start;padding:6px 4px">الشهر</th><th>فواتير</th><th>المبيع</th><th>' + (adm ? 'إلنا' : 'للإدارة') + '</th><th>' + (adm ? 'ربحه' : 'ربحك') + '</th></tr>' + I.months.slice(0, 12).map(function (m) { return '<tr style="border-top:1px solid #eef2f7;text-align:center;font-weight:700"><td style="text-align:start;padding:8px 4px" dir="ltr">' + month(m.m) + '</td><td>' + m.n + '</td><td dir="ltr">' + usd(m.net) + '</td><td dir="ltr">' + usd(m.due) + '</td><td dir="ltr">' + usd(m.profit) + '</td></tr>'; }).join('') + '</table></div>');
if (I.top.length)
h += fold('top', 'الأكتر مبيع', I.top.map(function (x) { return line(esc(x.name), 'انباع ' + x.sold + ' · ضلّ ' + x.left); }).join(''));
if (adm)
h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 8px"><button type="button" data-cp-wa style="' + B2 + '">ابعت الكشف واتساب</button><button type="button" data-cp-print style="' + B2 + '">اطبع الكشف</button><button type="button" data-cp-close style="' + B2 + '">بدّي سكّر التعامل</button></div><div data-cp-closing></div>';
return h;
}
function statementText(A, name, now) {
var s = A.st, z = Math.abs(s.balance) < 0.005, L = ['السلام عليكم ورحمة الله،', 'كشف حساب المركز المعتمد «' + name + '» حتى تاريخ ' + new Date(now).toISOString().slice(0, 10) + ':', ''];
function r(t, v) { if (Math.abs(v) >= 0.005)
L.push('• ' + t + ': ' + usd(v)); }
r('قيمة البضاعة المباعة بالسعر المعتمد', s.due);
r('الاشتراك الشهري', s.fees);
r('مبالغ طلبات الشركة وبطاقات الهدايا', s.orders);
r('قسائم الشراء الصادرة للزبائن', s.vouchers);
r('المبالغ الواصلة إلى الإدارة', -s.got);
r('مبالغ دفعها الزبائن للإدارة مباشرةً', -s.ext);
L.push('', z ? 'الحساب مسدَّد بالكامل، شكرًا لالتزامكم.' : s.balance > 0 ? 'الرصيد المستحقّ للإدارة: ' + usd(s.balance) : 'الرصيد المستحقّ لكم: ' + usd(-s.balance));
if (s.late > 0)
L.push('منه مبلغ ' + usd(s.late) + ' تجاوز مهلة الأيام السبعة، ونرجو تحويله في أقرب وقت.');
if (s.waiting > 0)
L.push('ولديكم ' + usd(s.waiting) + ' قيد التأكيد لدى الإدارة.');
L.push('', 'مع التقدير،', 'General Media Tech');
return L.join('\n');
}
function requestText(I, name) { return ['السلام عليكم،', 'يرجى تزويد المركز المعتمد' + (name ? ' «' + name + '»' : '') + ' بالبضاعة التالية:', ''].concat(I.need.slice(0, 40).map(function (x) { return '• ' + x.name + ' — العدد ' + x.want + ' (المتبقّي ' + x.left + ')'; })).concat(['', 'وشكرًا لكم.']).join('\n'); }
function printDoc(A, I, name, now) {
var td = 'border:1px solid #cbd5e1;padding:6px 8px;text-align:center', row = function (c, tag) { return '<tr>' + c.map(function (x) { return '<' + tag + ' style="' + td + '">' + x + '</' + tag + '>'; }).join('') + '</tr>'; }, m = function (v) { return '<span dir="ltr">' + usd(v) + '</span>'; };
var lots = (A.lots || []).filter(function (l) { return Number(l.left_qty) > 0; }), sales = (A.sales || []).filter(function (s) { return !s.ord; });
return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>كشف حساب مركز معتمد</title></head><body style="font-family:Cairo,Tahoma,sans-serif;font-size:13px;color:#0f172a;margin:24px"><h1 style="font-size:19px;margin:0">كشف حساب مركز معتمد</h1><div style="margin:4px 0 14px;font-weight:700">' + esc(name) + ' · <span dir="ltr">' + new Date(now).toISOString().slice(0, 10) + '</span></div>' +
'<div style="white-space:pre-line;border:1px solid #cbd5e1;border-radius:8px;padding:10px 12px;line-height:1.9">' + esc(statementText(A, name, now).split('\n').slice(3, -3).join('\n').trim()) + '</div>' +
'<h2 style="font-size:15px">البضاعة الموجودة لدى المركز</h2><table style="width:100%;border-collapse:collapse">' + row(['المنتج', 'العدد', 'السعر المعتمد', 'القيمة'], 'th') + lots.map(function (l) { return row([esc(l.product_name), l.left_qty, m(l.price), m(l.left_qty * l.price)], 'td'); }).join('') + '</table>' +
'<h2 style="font-size:15px">المبيعات</h2><table style="width:100%;border-collapse:collapse">' + row(['رقم الفاتورة', 'التاريخ', 'قيمة البيع', 'مستحقّ الإدارة'], 'th') + sales.slice(0, 500).map(function (s) { return row([esc(s.no || '—'), esc(String(s.at || '').slice(0, 10)), m(s.net), m(s.due)], 'td'); }).join('') + '</table>' + (sales.length > 500 ? '<p>أحدث ٥٠٠ فاتورة من أصل ' + sales.length + '.</p>' : '') + '</body></html>';
}
function wa(t) { global.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener'); }
function lib(src, name) { return global[name] ? Promise.resolve(global[name]) : new Promise(function (ok, no) { var s = global.document.createElement('script'); s.src = src; s.onload = function () { ok(global[name]); }; s.onerror = function () { s.remove(); no(new Error('ما قدرت أحمّل الطباعة. تأكّد من النت')); }; global.document.head.appendChild(s); }); }
function mount(el, A, name, adm) {
return __awaiter(this, void 0, void 0, function () {
var I, e_1;
return __generator(this, function (_a) {
switch (_a.label) {
case 0:
if (!el)
return [2, null];
el.innerHTML = '<div style="padding:10px;text-align:center;font-size:13px;color:#475569">عم أحسب شو بدّه وشو واقف…</div>';
_a.label = 1;
case 1:
_a.trys.push([1, 3, , 4]);
return [4, load(A.branch, A, adm)];
case 2:
I = _a.sent();
return [3, 4];
case 3:
e_1 = _a.sent();
el.innerHTML = '<div role="alert" style="padding:10px;font-size:13.5px;font-weight:700;color:#991b1b">' + esc(e_1.message) + '</div>';
return [2, null];
case 4:
el.innerHTML = html(A, I, adm);
el.onclick = function (e) {
return __awaiter(this, void 0, void 0, function () {
var t, er_1, c, _a, _b;
return __generator(this, function (_c) {
switch (_c.label) {
case 0:
t = e.target.closest('button');
if (!t || t.disabled)
return [2];
if (t.hasAttribute('data-cp-ask'))
return [2, wa(requestText(I, name))];
if (t.hasAttribute('data-cp-wa'))
return [2, wa(statementText(A, name, Date.now()))];
if (!t.hasAttribute('data-cp-print')) return [3, 5];
_c.label = 1;
case 1:
_c.trys.push([1, 3, , 4]);
return [4, lib("old/gmt-print-open.js?v=20261215b3061", 'GMTPrintOpen')];
case 2:
(_c.sent())(printDoc(A, I, name, Date.now()), { frame: true });
return [3, 4];
case 3:
er_1 = _c.sent();
if (global.GMTAsk)
global.GMTAsk.alert(er_1.message, { title: 'الطباعة' });
return [3, 4];
case 4: return [2];
case 5:
if (!t.hasAttribute('data-cp-close')) return [3, 7];
t.disabled = true;
_a = closing;
_b = [A, I];
return [4, repairs(A.branch)];
case 6:
c = _a.apply(void 0, _b.concat([_c.sent()]));
t.disabled = false;
el.querySelector('[data-cp-closing]').innerHTML = '<div style="border:2px solid ' + (c.ready ? '#15803d' : '#b45309') + ';border-radius:12px;padding:10px 12px;margin-bottom:8px"><b>' + (c.ready ? 'كلّ شي مسكّر، فيك توقّف المركز من تحت' : 'قبل ما تسكّر التعامل، لسّا ناقص:') + '</b>' + c.list.map(function (x) { return '<div style="padding:5px 0;font-size:14px;color:' + (x.ok ? '#166534' : '#991b1b;font-weight:800') + '">' + (x.ok ? '✓ ' : '✗ ') + esc(x.t) + '</div>'; }).join('') + (c.owe > 0 ? '<div style="font-size:13px;color:#475569">للعلم: زباينه عليهم له ' + usd(c.owe) + '، وهاد بينه وبينهم.</div>' : '') + '</div>';
_c.label = 7;
case 7: return [2];
}
});
});
};
return [2, I];
}
});
});
}
global.GMTCenterPlus = { insight: insight, moves: moves, closing: closing, load: load, repairs: repairs, html: html, mount: mount, statementText: statementText, requestText: requestText, printDoc: printDoc, turl: turl, sendable: sendable, usd: usd };
if (typeof module !== 'undefined' && module.exports)
module.exports = global.GMTCenterPlus;
})(typeof window !== 'undefined' ? window : globalThis);
