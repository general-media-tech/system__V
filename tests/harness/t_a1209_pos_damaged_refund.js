// (المالك seq A1208 «المرتجع بيتسجّل خسارة أو مصروف» · A1209 «كمّل كلّشي») مرتجع نقطة البيع: «❌ تالفة» ⇐ ما بترجع للمخزون + خسارة «خسائر» بكلفتها
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = () => H.call('/__dump', undefined, 'GET');
const closeDialogs = async pg => { for (let i = 0; i < 5 && await pg.evaluate(() => !!document.querySelector('.gmtask-ov')); i++) { await pg.click('.gmtask-ov .gmtask-b.pri').catch(() => pg.keyboard.press('Escape')); await pg.waitForTimeout(300); } };
const stock = async id => Number((((await dump()).products || []).find(p => String(p.id) === String(id)) || {}).daraa);
async function sale(pg, pid, cust, qty) {
  await pg.evaluate(([pid, cust, qty]) => { newInvoice(); for (let k = 0; k < qty; k++) addToCartFromDetail(pid); saleType = 'نقدي'; document.getElementById('custName').value = cust; document.getElementById('custPhone').value = ''; }, [pid, cust, qty]);
  await pg.evaluate(() => saveAndFinish());
  for (let i = 0; i < 30; i++) { const d = await dump(); const iv = (d.invoices || []).find(x => x.customer_name === cust); if (iv && (d.invoice_items || []).some(it => String(it.invoice_id) === String(iv.id))) break; await pg.waitForTimeout(250); }
  await pg.waitForTimeout(600); await closeDialogs(pg);
  return ((await dump()).invoices || []).find(x => x.customer_name === cust);
}
async function openRefund(pg, invId) {
  await pg.evaluate(async () => { openInvoiceHistory(); await new Promise(r => setTimeout(r, 1500)); });
  await pg.evaluate(id => startRefundFromHistory(id), invId); await pg.waitForTimeout(1500);
}
(async () => {
  await H.seed();
  const [P] = await H.call('/rest/v1/products', [{ name: 'عدسة التالف', barcode: 'DMG1', price: 100, wholesale_price: 80, net_cost: 70, cost_price: 70, daraa: 10 }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 7000 });
  // ① سليمة ⇐ ترجع للمخزون (متل قبل)
  let inv = await sale(pg, P.id, 'زبون سليم', 1); let s0 = await stock(P.id);
  await openRefund(pg, inv.id); await pg.evaluate(() => setRefundType('full'));
  const def = await pg.evaluate(() => document.getElementById('refund-condition').value);
  await pg.evaluate(() => confirmRefund()); await pg.waitForTimeout(2500); await closeDialogs(pg);
  ok(def === 'ok' && await stock(P.id) === s0 + 1, '① «سليمة» (الافتراضي) ⇐ القطعة رجعت للمخزون');
  // ② تالفة ⇐ ما بترجع + خسارة 70$ (كلفتها) «خسائر» بانتظار موافقة الإدارة
  inv = await sale(pg, P.id, 'زبون تالف', 1); s0 = await stock(P.id);
  await openRefund(pg, inv.id); await pg.evaluate(() => { setRefundType('full'); const c = document.getElementById('refund-condition'); c.value = 'damaged'; c.onchange && c.onchange(); });
  const hint = await pg.evaluate(() => document.getElementById('refund-cond-hint').textContent);
  await pg.evaluate(() => confirmRefund()); await pg.waitForTimeout(2500); await closeDialogs(pg);
  const D = await dump();
  const L = (D.gmt_expenses || []).find(e => /خسارة مرتجع تالف/.test(e.title || ''));
  ok(await stock(P.id) === s0, '② «تالفة» ⇐ القطعة ما رجعت للمخزون');
  ok(L && Number(L.amount) === 70 && L.kind === 'خسائر' && L.approved === false && /ما بيرجع للمخزون/.test(hint), '② وخسارة «خسائر» 70$ (بالكلفة) بانتظار موافقة الإدارة: ' + (L && L.amount));
  const refunds = (D.invoices || []).filter(i => String(i.original_invoice_id) === String(inv.id));
  ok(refunds.length === 1, '② فاتورة المرتجع انعملت متل العادة (المبلغ رجع للزبون)');
  // ③ المرتجع الجاي بيبدأ «سليمة»
  const inv3 = await sale(pg, P.id, 'زبون تالت', 1); await openRefund(pg, inv3.id);
  ok(await pg.evaluate(() => document.getElementById('refund-condition').value) === 'ok', '③ كلّ مرتجع جديد بيبدأ «سليمة»');
  const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource|favicon/.test(e));
  ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
