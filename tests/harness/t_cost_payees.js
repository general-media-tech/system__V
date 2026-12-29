// (المالك seq B1237 «أجور الشحن والتكاليف من الصين لسوريا ما بتندفع للمورّد — الدفع لشركة كيو كارجو» · خطّة PUR-B3)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  await H.call('/rest/v1/import_log', [
    { id: 991, inv_number: 'CN-P-1', inv_type: 'china', supplier: 'مورد صيني', inv_date: '2026-11-03', status: 'arrived', total_amount: 1000, cash_payment: 1000, cost_shipping: 300, cost_customs: 100, cost_local: 20, costs_paid: false, items_snapshot: [], created_at: '2026-11-03T00:00:00Z' },
    { id: 992, inv_number: 'EU-P-1', inv_type: 'germany', supplier: 'European store', inv_date: '2026-11-10', status: 'arrived', total_amount: 500, cash_payment: 500, cost_shipping: 50, costs_paid: false, items_snapshot: [], created_at: '2026-11-10T00:00:00Z' }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 7000 });
  const s = await pg.evaluate(() => GMTPoPay.summary(ships.find(x => x.id == 991), []).costStates.map(c => [c.key, c.payee]));
  ok(JSON.stringify(s) === JSON.stringify([['cost_shipping', 'كيو كارجو'], ['cost_customs', 'كيو كارجو'], ['cost_local', '']]), 'الصين: شحن وجمارك لسوريا ⇐ «كيو كارجو» افتراضياً · داخل سوريا بلا جهة: ' + JSON.stringify(s));
  await pg.evaluate(() => { GMTAsk.prompt = async () => 'شحن داخلي — الفرقان'; GMTAsk.confirm = async () => true; });
  await pg.evaluate(() => openPoPay('991')); await pg.waitForSelector('[data-popay-payee="cost_local"]', { timeout: 8000 });
  await pg.evaluate(() => document.querySelector('[data-popay-payee="cost_local"]').click()); await sleep(1500);
  let D = await H.call('/__dump', undefined, 'GET'); let inv = (D.import_log || []).find(x => Number(x.id) === 991);
  const cs = typeof inv.cost_status === 'string' ? JSON.parse(inv.cost_status) : inv.cost_status;
  ok(cs && cs.cost_local && cs.cost_local.payee === 'شحن داخلي — الفرقان' && cs.cost_local.state === 'unpaid', 'تعديل جهة تكلفة بينحفظ وحالتها ما تغيّرت: ' + JSON.stringify(cs && cs.cost_local));
  /* دفع الشحن ⇐ الجهة بتضلّ */
  await pg.evaluate(() => { const b = document.querySelector('[data-popay-cst="cost_shipping:paid"]'); b && b.click(); }); await sleep(1800);
  D = await H.call('/__dump', undefined, 'GET'); inv = (D.import_log || []).find(x => Number(x.id) === 991);
  const cs2 = typeof inv.cost_status === 'string' ? JSON.parse(inv.cost_status) : inv.cost_status;
  ok(cs2.cost_shipping.state === 'paid' && cs2.cost_shipping.payee === 'كيو كارجو' && cs2.cost_local.payee === 'شحن داخلي — الفرقان', 'دفع الشحن ⇐ الجهات ما ضاعت');
  await pg.evaluate(() => { const x = document.querySelector('[data-popay-x]'); x && x.click(); }); await sleep(300);
  await sleep(1500);   /* بلا تحديث يدوي: onChange بيحدّث نسخة الصفحة */
  await pg.evaluate(() => openSuppliers()); await sleep(1000);
  await pg.evaluate(() => document.querySelector('[data-sp-py]').click()); await sleep(300);
  const box = await pg.evaluate(() => document.querySelector('[data-sp-pybox]').innerText.replace(/\s+/g, ' '));
  ok(/كيو كارجو[^]*400\.00[^]*300\.00[^]*100\.00\$ باقي/.test(box), 'حساب «كيو كارجو»: كلّها 400 · دفعنا 300 · باقي 100: ' + box.slice(0, 140));
  ok(/شحن داخلي — الفرقان/.test(box) && /ما انكتب لمين اندفعت/.test(box), 'وكلّ جهة لحالها + «ما انكتب لمين اندفعت» للباقي (شحن أوروبا)');
  ok(!errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
