/* PUR-F07 — اختبارات عدائية لـGMTPoPay.summary (منطق صافٍ بلا متصفّح) */
global.window = global; global.localStorage = { getItem() { return null; } };
require('../../gmt-popay.js');
const S = (p, pays) => window.GMTPoPay.summary(p, pays);
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const near = (a, b) => Math.abs(a - b) < 0.006;

/* ── قديمة: cash_payment ── */
let s = S({ total_amount: 1000 }, []);
ok(s.status === 'paid' && s.source === 'legacy-full' && s.paid === 1000, 'legacy: cash_payment null ⇒ مدفوعة كاملة');
s = S({ total_amount: 1000, cash_payment: '' }, []);
ok(s.status === 'paid' && s.source === 'legacy-full', 'legacy: cash_payment "" ⇒ مدفوعة كاملة');
s = S({ total_amount: 1000, cash_payment: 0 }, []);
ok(s.status === 'unpaid' && s.remaining === 1000 && s.source === 'legacy', 'legacy: cash_payment 0 (رقم) ⇒ غير مدفوعة (مو null)');
s = S({ total_amount: 1000, cash_payment: 400 }, []);
ok(s.status === 'partial' && s.remaining === 600, 'legacy: 400 من 1000 ⇒ جزئية وباقي 600');
s = S({ total_amount: 1000, cash_payment: 1200 }, []);
ok(s.status === 'over' && s.paid === 1200 && s.remaining === 0, 'legacy: 1200 من 1000 ⇒ over');
s = S({ total_amount: 1000, cash_payment: -50 }, []);
ok(s.paid === 0 && s.status === 'unpaid', 'legacy: cash_payment سالب ⇒ يُقصّ لصفر');
s = S({ total_amount: 0.004 + 1000, cash_payment: 1000 }, []);
ok(s.status === 'paid', 'تفاوت أقلّ من نصف سنت ⇒ مدفوعة');

/* ── دفعات ── */
s = S({ total_amount: 1000, cash_payment: 5 }, [{ usd: 300 }, { usd: 200 }]);
ok(s.source === 'payments' && s.paid === 500 && s.status === 'partial' && s.remaining === 500, 'الدفعات تتغلّب على cash_payment القديم');
s = S({ total_amount: 1000 }, [{ usd: 300 }, { usd: 700 }]);
ok(s.status === 'paid' && s.remaining === 0, 'دفعتان تسكّران الباقي ⇒ مدفوعة');
s = S({ total_amount: 1000 }, [{ usd: 600 }, { usd: 600 }]);
ok(s.status === 'over' && s.paid === 1200, 'دفعات تتجاوز القيمة ⇒ over');
s = S({ total_amount: 1000 }, [{ usd: 500 }, { usd: 500, voided: true }]);
ok(s.paid === 500 && s.status === 'partial', 'الدفعة الملغاة (voided) تُتجاهل');
s = S({ total_amount: 1000, cash_payment: 1000 }, [{ usd: 500, voided: true }]);
ok(s.source === 'legacy' && s.paid === 1000 && s.status === 'paid', 'كلّ الدفعات ملغاة ⇒ ترجع لقاعدة cash_payment القديمة');
s = S({ total_amount: 1000 }, [{ usd: 100, voided: true }]);
ok(s.source === 'legacy-full' && s.status === 'paid', 'كلّ الدفعات ملغاة وcash_payment فاضي ⇒ تُقرأ مدفوعة (قاعدة قديمة)');
s = S({ total_amount: 1000 }, [null, undefined, { usd: 250 }]);
ok(s.paid === 250, 'عناصر null بالدفعات لا تكسر');
s = S({ total_amount: 1000 }, [{ amount: 3600000, currency: 'SYP', fx_rate: 12000 }]);
ok(s.paid === 300, 'عملة أخرى بلا usd ⇒ amount ÷ fx_rate = 300$');
s = S({ total_amount: 1000 }, [{ amount: 500, currency: 'usd' }]);
ok(s.paid === 500, 'currency بحروف صغيرة usd تُعامل USD');
s = S({ total_amount: 1000 }, [{ amount: 500, currency: 'EUR', fx_rate: 0 }]);
ok(s.paid === 0 && s.status === 'unpaid', 'fx_rate=0 ⇒ لا قسمة على صفر (usd=0)');
s = S({ total_amount: 1000 }, [{ amount: 500, currency: 'EUR' }]);
ok(s.paid === 0, 'عملة أجنبية بلا fx_rate ⇒ لا تُحسب بالدولار');
s = S({ total_amount: 1000 }, [{ usd: 0, amount: 999 }]);
ok(s.paid === 0 && s.status === 'unpaid', 'usd=0 صريح لا يُستبدل بـamount');
s = S({ total_amount: 1000 }, [{ usd: '333.333' }, { usd: '333.333' }, { usd: '333.334' }]);
ok(s.paid === 1000 && s.status === 'paid', 'تقريب 3 دفعات كسرية ⇒ 1000 بالضبط');

/* ── استحقاق ── */
s = S({ total_amount: 1000 }, [{ usd: 100, due_at: '2020-01-01' }, { usd: 100, due_at: '2020-06-01T00:00:00Z' }]);
ok(s.nextDue === '2020-06-01' && s.overdue === true, 'nextDue = آخر استحقاق (مقصوص لـ10 أحرف) ومتأخّر');
s = S({ total_amount: 200 }, [{ usd: 200, due_at: '2020-01-01' }]);
ok(s.nextDue === '' && s.overdue === false, 'مدفوعة كاملة ⇒ لا nextDue');
s = S({ total_amount: 200 }, [{ usd: 100, due_at: '2020-01-01', voided: true }, { usd: 100 }]);
ok(s.nextDue === '', 'استحقاق دفعة ملغاة لا يُحسب');

/* ── فاتورة فرعية parent_po ── */
s = S({ total_amount: 5000, parent_po: 7, cash_payment: 5045 }, []);
ok(s.value === 0 && s.status === 'paid' && s.source === 'parent', 'فرعية: cash_payment قديم ⇒ مو over (البضاعة مدفوعة بالأمّ)');
s = S({ total_amount: 5000, parent_po: 7, cash_payment: 10 }, []);
ok(s.status === 'paid' && s.remaining === 0, 'فرعية: cash_payment صغير ⇒ مو partial');
s = S({ total_amount: 5000, parent_po: 7, cash_payment: 0 }, []);
ok(s.status === 'paid' && s.goods === 0, 'فرعية: cash_payment=0 ⇒ مو unpaid');
s = S({ total_amount: 5000, parent_po: 7, inv_type: 'china', cost_transport: 100, cost_transfer: 50 }, []);
ok(s.value === 0 && s.chinaParts.length === 0, 'فرعية صينية: النقل والتحويل ما يُحسبان بالقيمة (مدفوعة بالأمّ)');
s = S({ total_amount: 5000, parent_po: 7, cost_customs: 80 }, []);
ok(s.value === 0 && s.costs === 80 && s.costsDue === 80 && s.totalRemaining === 80, 'فرعية: تكاليفها بس عليها (80)');
s = S({ total_amount: 5000, parent_po: 7, cost_customs: 80, costs_paid: true }, []);
ok(s.costsDue === 0 && s.totalRemaining === 0, 'فرعية: costs_paid ⇒ لا ديون');

/* ── صينية ── */
s = S({ total_amount: 1000, inv_type: 'china', cost_transport: 100, cost_transfer: 50 }, []);
ok(s.value === 1150 && s.status === 'paid' && s.china, 'صينية: القيمة = فاتورة + نقل + تحويل (1150)');
s = S({ total_amount: 1000, inv_type: 'china', cost_transport: 100, cost_transfer: 50, cash_payment: 1000 }, []);
ok(s.status === 'partial' && s.remaining === 150, 'صينية: دفع 1000 فقط ⇒ باقي 150 (نقل+تحويل)');
s = S({ total_amount: 1000, inv_type: 'china', cost_transport: 100, cost_transfer: 50 }, [{ usd: 1150 }]);
ok(s.status === 'paid' && s.covered === 0, 'صينية: 1150 بالضبط ⇒ مدفوعة بلا تغطية');
s = S({ total_amount: 1000, inv_type: 'china', cost_shipping: 200, cost_customs: 100, cost_local: 50 }, [{ usd: 1150 }]);
/* فائض الدفع للمورّد يُغطّي تكاليف الوصول ⇒ ليس over ويخفّض costsDue */
ok(s.covered === 150 && s.status !== 'over' && s.costs === 350 && s.costsDue === 200, 'صينية: فائض 150 يغطّي من تكاليف الوصول (350) ⇒ costsDue 200 ومو over');
s = S({ total_amount: 1000, inv_type: 'china', cost_shipping: 200 }, [{ usd: 1500 }]);
ok(s.covered === 200 && s.status === 'over' && s.costsDue === 0, 'صينية: فائض 500 أكبر من التكاليف 200 ⇒ over وcosts مغطّاة بالكامل');
s = S({ total_amount: 1000, cost_transport: 100, cost_transfer: 50 }, []);
ok(s.value === 1000 && s.costs === 150, 'غير صينية: النقل والتحويل مصاريف مو بالقيمة');
s = S({ total_amount: 1000, inv_type: 'china', cost_shipping: 200, cost_customs: 100, cost_transport: 100 }, []);
ok(s.costs === 300 && s.costParts.every(x => x[2] !== 'cost_transport'), 'صينية: cost_transport مو من تكاليف الوصول');

/* ── cost_status ── */
const base = { total_amount: 1000, cost_customs: 100, cost_shipping: 60, cost_local: 40 };
s = S(Object.assign({}, base, { cost_status: { cost_customs: { state: 'paid' }, cost_shipping: { state: 'on_receipt' } } }), []);
ok(s.costs === 200 && s.costsDue === 100 && s.costsPaid === false, 'cost_status: جمارك مدفوعة ⇒ المتبقّي 100 (شحن on_receipt + محلّي unpaid)');
ok(s.onReceipt.length === 1 && s.onReceipt[0].key === 'cost_shipping', 'onReceipt يحوي الشحن فقط');
ok(s.costStates.find(c => c.key === 'cost_local').state === 'unpaid', 'مفتاح غايب بالحالة ⇒ unpaid');
s = S(Object.assign({}, base, { cost_status: { cost_customs: { state: 'paid' }, cost_shipping: { state: 'paid' }, cost_local: { state: 'paid' } } }), []);
ok(s.costsPaid === true && s.costsDue === 0, 'كلّ المصاريف paid ⇒ costsPaid وcostsDue=0');
s = S(Object.assign({}, base, { cost_status: JSON.stringify({ cost_customs: { state: 'paid' } }) }), []);
ok(s.costsDue === 100, 'cost_status كنصّ JSON يُقرأ');
s = S(Object.assign({}, base, { cost_status: '{bad json' }), []);
ok(s.costsDue === 200, 'cost_status JSON تالف ⇒ يُتجاهل (كلّها غير مدفوعة)');
s = S(Object.assign({}, base, { costs_paid: true }), []);
ok(s.costsPaid === true && s.costsDue === 0, 'legacy costs_paid=true بلا cost_status ⇒ كلّها مدفوعة');
s = S(Object.assign({}, base, { costs_paid: true, cost_status: { cost_customs: { state: 'unpaid' } } }), []);
ok(s.costsDue === 200 && s.costsPaid === false, 'وجود cost_status يتغلّب على costs_paid القديم');
s = S({ total_amount: 1000 }, []);
ok(s.costs === 0 && s.costsDue === 0 && s.costsPaid === false && s.totalRemaining === 0, 'بلا تكاليف ⇒ costsDue=0 (costsPaid=false بلا cost_status لا يهمّ)');
s = S(Object.assign({}, base, { cost_status: { cost_customs: { state: 'paid' }, cost_shipping: { state: 'paid' } } }), []);
ok(s.costsPaid === false && s.costsDue === 40, 'بند مصروف غير مدفوع ⇒ costsPaid=false وcostsDue=40');
s = S({ total_amount: 1000, cash_payment: 600, cost_customs: 100 }, []);
ok(s.totalRemaining === 500, 'totalRemaining = باقي الفاتورة 400 + تكاليف 100');
s = S({ total_amount: 1000, inv_type: 'china', cost_shipping: 200, cost_customs: 100 }, []);
ok(s.costStates.find(c => c.key === 'cost_shipping').payee === 'كيو كارجو' && s.costStates.find(c => c.key === 'cost_local') === undefined, 'صينية: جهة دفع الشحن كيو كارجو');
s = S({ total_amount: 1000, cost_shipping: 200 }, []);
ok(s.costStates[0].payee === '', 'غير صينية: بلا جهة دفع افتراضية');
s = S(null, null);
ok(s.value === 0 && s.status === 'paid', 'summary(null,null) لا ينهار');
s = S({ total_amount: 100, items_snapshot: '[{"qty":2},{"qty":"3"},null]' }, []);
ok(s.qty === 5 && s.items === 3, 'items_snapshot كنصّ: مجموع الكمّيات 5');

console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
