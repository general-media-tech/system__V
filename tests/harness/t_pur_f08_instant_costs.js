// (PUR-F08) الشراء الفوري: «المصاريف الإضافية» كانت بتضيع إذا ما انضغط «توزيع» · والإجمالي كان بيحمّل المصاريف للمورّد
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dump = () => H.call('/__dump', undefined, 'GET');
(async () => {
  await H.seed();
  const [A] = await H.call('/rest/v1/products', [{ name: 'منتج كلفة', barcode: 'CST-1', price: 50, wholesale_price: 40, net_cost: 30, cost_price: 10, haleb: 0 }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 7000 });
  await pg.evaluate(() => { GMTAsk.confirm = async () => true; window.GMT_BOX = null; });
  const save = async (sup, cash) => {
    await pg.evaluate(async ([a, sup, cash]) => { openInstantModal(); await new Promise(r => setTimeout(r, 300)); insCart = []; insAddToCart(a); insCart[0].qty = 4; insCart[0].unitPrice = 25;
      document.getElementById('ins-supplier').value = sup; document.getElementById('ins-expenses').value = '20'; document.getElementById('ins-cash-payment').value = cash;
      document.getElementById('ins-branch').value = 'haleb'; const r = document.getElementById('ins-receive'); if (r) r.value = 'now'; return saveInstantPurchase(); }, [A.id, sup, cash]);
    await sleep(3500);
  };
  await save('مورّد مصاريف', '100');   // بلا ضغط «توزيع»
  let D = await dump(); const I = (D.import_log || []).find(x => x.supplier === 'مورّد مصاريف'); const P = D.products.find(p => p.id === A.id);
  const cs = I && (typeof I.cost_status === 'string' ? JSON.parse(I.cost_status) : I.cost_status);
  ok(I && Number(I.total_amount) === 100 && Number(I.cost_local) === 20, '① الإجمالي = البضاعة 100 (للمورّد) · المصاريف 20 لحالها: ' + JSON.stringify(I && { t: I.total_amount, c: I.cost_local }));
  ok(Math.abs(Number(P.cost_price) - 30) < 0.01, '① الكلفة الواصلة 25 + 20/4 = 30 (المصاريف ما ضاعت بلا «توزيع»): ' + P.cost_price);
  ok(cs && cs.cost_local && cs.cost_local.state === 'paid', '① اندفعت كاملة ⇐ المصاريف «✅ مدفوع» معها');
  await save('مورّد آجل', '0');
  D = await dump(); const I2 = (D.import_log || []).find(x => x.supplier === 'مورّد آجل'); const cs2 = I2 && (typeof I2.cost_status === 'string' ? JSON.parse(I2.cost_status) : I2.cost_status);
  ok(cs2 && cs2.cost_local && cs2.cost_local.state === 'unpaid', '② غير مدفوعة ⇐ المصاريف «⏳ غير مدفوع» لحين تعلّمها');
  const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource|favicon/.test(e));
  ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
