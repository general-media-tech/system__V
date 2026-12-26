// (seq A1235–A1236) أرقام الديون: وصول جزئي من فاتورة أمّ (EU-0009 ⊂ EU-0001) بضاعته مدفوعة هناك · فاتورة بالطريق تكاليفها «عند الوصول» مو دين هلّق
global.window = global; global.document = undefined;
require('../../gmt-ledger.js'); require('../../gmt-popay.js'); require('../../gmt-debts.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const EU9 = { id: 104, inv_number: 'EU-2026-0009', inv_type: 'germany', status: 'arrived', supplier: 'European store', total_amount: 9197.54, cash_payment: 5045, parent_po: 'EU-2026-0001',
  cost_shipping: 100, cost_customs: 55, cost_transport: 25, cost_local: 20, cost_transfer: 15,
  cost_status: { cost_shipping: { state: 'unpaid' }, cost_customs: { state: 'unpaid' }, cost_transport: { state: 'paid' }, cost_local: { state: 'paid' } } };
const S9 = GMTPoPay.summary(EU9, []), D9 = GMTDebts.fromPurchase(EU9, S9);
ok(S9.remaining === 0 && S9.costsDue === 155 && D9.remaining === 155, 'European store: EU-0009 جزء من الأمّ ⇐ البضاعة 0 · عليها شحن 100 + جمارك 55 = 155: ' + JSON.stringify({ g: S9.remaining, c: S9.costsDue, d: D9.remaining }));
ok(GMTLedger.paidGoods(EU9) === 0 && GMTLedger.supplierDue(EU9) === 0, 'الدفتر: بضاعة EU-0009 ما بتنحسب مرّة تانية (قيد الأمّ 18850 فيه هي)');
ok(/وصول جزئي من EU-2026-0001/.test(D9.note), 'الملاحظة بتقول «وصول جزئي من EU-2026-0001»');
const CN8 = { id: 99, inv_number: 'CN-2026-0008', inv_type: 'china', status: 'transit', supplier: 'Shenzhen Shixin Trading Co., Ltd', total_amount: 3999.20, cost_transport: 150, cost_transfer: 10,
  cost_shipping: 1088.43, cost_customs: 670, cost_local: 20 };
const S8 = GMTPoPay.summary(CN8, [{ usd: 1308 }, { usd: 1000 }]), D8 = GMTDebts.fromPurchase(CN8, S8);
ok(D8.remaining === 0 && Math.abs(D8.onReceive - 1851.2) < 0.01 && Math.abs(D8.arrivalCosts - 1778.43) < 0.01, 'شينزن CN-0008 بالطريق: (seq 2917) ما استلمناها ⇒ مو دين · 1851.20 بعد الاستلام · التكاليف 1778.43 «عند الوصول»: ' + JSON.stringify({ r: D8.remaining, a: D8.arrivalCosts }));
ok(/عند الوصول/.test(D8.note) && /مو دين هلّق/.test(D8.note), 'الملاحظة بتوضّح «تكاليف عند الوصول (مو دين هلّق)»');
const CN7 = { id: 98, inv_number: 'CN-2026-0007', inv_type: 'china', status: 'transit', supplier: 'Shenzhen Shixin Trading Co., Ltd', total_amount: 4217.14, cash_payment: null, cost_transport: 35, cost_transfer: 15, cost_shipping: 450, cost_customs: 321, cost_local: 20 };
const D7 = GMTDebts.fromPurchase(CN7, GMTPoPay.summary(CN7, []));
ok(D7.remaining === 0, 'CN-0007 بالطريق وبضاعتها مدفوعة ⇐ مو دين هلّق (التكاليف بتندفع لمّا توصل): ' + D7.remaining);
const ARR = Object.assign({}, CN7, { status: 'arrived' }), SA = GMTPoPay.summary(ARR, []), DA = GMTDebts.fromPurchase(ARR, SA), FW = GMTDebts.forwarderRow(ARR, SA);
ok(DA.remaining === 0 && FW && FW.person_name === 'كيو كارجو' && FW.remaining === 791, '(seq A1237) لمّا توصل ⇐ تكاليف الصين ⇐ سوريا (450 + 321 + 20 = 791) دين لـ«كيو كارجو» — مو على المورّد شينزن: ' + JSON.stringify({ sup: DA.remaining, fw: FW && [FW.person_name, FW.remaining] }));
ok(GMTDebts.forwarderRow(CN7, GMTPoPay.summary(CN7, [])) === null, 'بالطريق ⇐ ولا سطر لكيو كارجو (عند الوصول)');
ok(/كيو كارجو/.test(D8.note), 'ملاحظة CN-0008 بالطريق: «تكاليف عند الوصول لـ«كيو كارجو»»');
ok(GMTDebts.forwarderRow(EU9, S9) === null, 'أوروبا ما إلها سطر كيو كارجو');
console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
