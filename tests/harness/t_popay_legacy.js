// (المالك seq B1240–B1241) «قيمة الفاتورة مدفوعة باقي المصروف بس — سجّلت دفعة 35$ من المصروف فطلع عليّ 4947$» + قيود متضاربة
// الجذر ١: فاتورة قديمة «مدفوعة كاملة» بلا مبلغ (cash_payment فاضي) ⇐ أوّل دفعة كانت تخلّي المدفوع = الدفعة بس
// الجذر ٢: «أجور التحويل» لغير الصين كانت برّا الدفتر ونافذة الدفعات (الفاتورة 215 · الدفتر 200)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  await H.call('/rest/v1/import_log', [
    { id: 991, inv_number: 'EU-T-0001', inv_type: 'germany', supplier: 'European store', inv_date: '2026-05-21', status: 'arrived', total_amount: 500, cash_payment: null, costs_paid: false, cost_shipping: 100, cost_customs: 55, cost_transport: 25, cost_local: 20, cost_transfer: 15, items_snapshot: [], created_at: '2026-05-21T00:00:00Z' },
    { id: 992, inv_number: 'EU-T-0002', inv_type: 'germany', supplier: 'European store', inv_date: '2026-05-22', status: 'arrived', total_amount: 300, cash_payment: null, costs_paid: true, items_snapshot: [], created_at: '2026-05-22T00:00:00Z' }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 7000 });
  const s0 = await pg.evaluate(() => { const p = ships.find(x => x.id == 991); return { costs: GMTPoPay.summary(p, []).costs, led: GMTLedger.costsTotal(p), rem: GMTPoPay.summary(p, []).remaining }; });
  ok(s0.costs === 215 && s0.led === 215, 'أجور التحويل جوّا التكاليف (نافذة الدفعات والدفتر = الفاتورة 215): ' + JSON.stringify(s0));
  ok(s0.rem === 0, 'الفاتورة القديمة بلا مبلغ = مدفوعة كاملة (الباقي 0)');
  /* «دفعة جديدة» على فاتورة مدفوعة ⇐ تنبيه: للتكاليف استعمل ✅ — اخترنا «لا — للتكاليف» */
  await pg.evaluate(() => { window.__conf = []; GMTAsk.confirm = async m => { window.__conf.push(m); return false; }; window.__ans = []; GMTAsk.form = async (m, o) => { const v = window.__ans.shift(); if (v && o.submit && o.submit(v) !== true) return null; return v || null; }; });
  await pg.evaluate(() => openPoPay('991')); await pg.waitForSelector('[data-popay-add]', { timeout: 8000 });
  await pg.evaluate(() => { window.__ans.push({ amount: '35', currency: 'USD', paid_at: '2026-11-26' }); document.querySelector('[data-popay-add]').click(); }); await sleep(1500);
  let D = await H.call('/__dump', undefined, 'GET');
  ok(await pg.evaluate(() => window.__conf.length === 1 && /للتكاليف/.test(window.__conf[0])), 'تنبيه «الفاتورة مدفوعة — للتكاليف علّم ✅ جنب التكلفة» قبل أيّ دفعة');
  ok(!(D.gmt_po_payments || []).some(x => Number(x.purchase_id) === 991), 'اخترت «لا — للتكاليف» ⇐ ما انسجّلت دفعة للمورّد');
  /* لو أكّد إنّها دفعة للمورّد فعلاً ⇐ الافتتاحية بتنحفظ أوّلاً ⇐ الباقي ما بيقفز لـ465 */
  await pg.evaluate(() => { GMTAsk.confirm = async () => true; window.__ans.push({ amount: '35', currency: 'USD', paid_at: '2026-11-26' }); document.querySelector('[data-popay-add]').click(); }); await sleep(2500);
  D = await H.call('/__dump', undefined, 'GET');
  const pays = (D.gmt_po_payments || []).filter(x => Number(x.purchase_id) === 991 && !x.voided);
  ok(pays.some(x => x.kind === 'opening' && Number(x.usd) === 500), 'أوّل دفعة على القديمة ⇐ «افتتاحية» بالقيمة الكاملة 500 أوّلاً: ' + JSON.stringify(pays.map(x => [x.kind, x.usd])));
  const inv = (D.import_log || []).find(x => Number(x.id) === 991);
  const s1 = await pg.evaluate(p => GMTPoPay.summary(p, GMTPoPay.of(991)), inv);
  ok(s1.remaining === 0 && s1.paid === 535, 'الباقي ما قفز (كان: 465 — EU-0009 «4947»): ' + JSON.stringify({ paid: s1.paid, rem: s1.remaining, st: s1.status }));
  const neg = (D.gmt_expenses || []).filter(e => /\[PO:991:g:/.test(e.note || '') && Number(e.amount) < 0);
  ok(!neg.length, 'ولا قيد «تخفيض» بالدفتر (كان −4947.54)');
  ok(!errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
