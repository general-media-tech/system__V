// (المالك seq B1238 · خطّة PUR-B1/B2) كشف حساب المورّد: «شو ساحب منه · شو دفعت · كلّ دفعة · الضغط بيفتح الفاتورة · شو عليّ وشو إلي» + «ما في شي بلا مورّد»
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const [A, B] = await H.call('/rest/v1/products', [{ name: 'منتج بفاتورة', barcode: 'STM1', price: 10, daraa: 3 }, { name: 'منتج بلا أساس شراء', barcode: 'STM2', price: 20, daraa: 4 }]);
  const base = { inv_type: 'instant', supplier: 'مورد الكشف', status: 'arrived', dest_branch: 'daraa', cost_shipping: 0 };
  await H.call('/rest/v1/import_log', [
    Object.assign({ id: 981, inv_number: 'PO-K-1', inv_date: '2025-12-10', total_amount: 9000, cash_payment: 7000, items_snapshot: [{ id: A.id, name: 'منتج بفاتورة', qty: 3, unit_price: 3000 }], created_at: '2025-12-10T00:00:00Z' }, base),
    Object.assign({ id: 982, inv_number: 'PO-K-2', inv_date: '2026-03-05', total_amount: 500, cash_payment: 600, items_snapshot: [], created_at: '2026-03-05T00:00:00Z' }, base)]);
  await H.call('/rest/v1/gmt_po_payments', [{ purchase_id: 981, kind: 'partial', amount: 7000, currency: 'USD', usd: 7000, paid_at: '2025-12-20', voided: false }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 7000 });
  await pg.evaluate(() => { window.__payOpened = null; window.openPoPay = id => { window.__payOpened = String(id); }; });
  await pg.evaluate(() => openSuppliers()); await sleep(1200);
  ok(await pg.evaluate(() => /\d+ منتج بالمخزون بلا أساس شراء/.test(document.getElementById('gmt-suppliers').innerText)), 'PUR-B2: زرّ «منتج بالمخزون بلا أساس شراء» بقائمة الموردين');
  await pg.evaluate(() => document.querySelector('[data-sp-nb]').click()); await sleep(300);
  const nb = await pg.evaluate(() => document.querySelector('[data-sp-nbbox]').innerText);
  ok(/بلا أساس شراء/.test(nb) && !/منتج بفاتورة/.test(nb), 'القائمة فيها المنتج اللي ما إله فاتورة بس: ' + nb.replace(/\s+/g, ' ').slice(0, 80));
  await pg.evaluate(() => { const k = [...document.querySelectorAll('[data-sp-key]')].find(x => /مورد الكشف/.test(x.textContent)); k && k.click(); }); await sleep(500);
  const txt = await pg.evaluate(() => document.getElementById('gmt-suppliers').innerText);
  ok(/اشترينا منه[\s\S]*9500/.test(txt) && /دفعنالو[\s\S]*7600/.test(txt), 'شو ساحب منه (9500) وشو دفعتلو (7600)');
  ok(/الباقي علينا[\s\S]*2000/.test(txt) && /إلنا عنده[\s\S]*100/.test(txt), 'الباقي عليّ 2000 · «إلنا عنده» 100 (دفعة زيادة على PO-K-2)');
  ok(/مو مدفوعة|جزئية/.test(txt) && /دفعنا زيادة/.test(txt), 'حالة كلّ فاتورة جنبها (جزئية · دفعنا زيادة)');
  await pg.evaluate(() => document.querySelector('[data-sp-year="2026"]').click()); await sleep(300);
  const y = await pg.evaluate(() => ({ rows: document.querySelectorAll('[data-sp-st] [data-sp-inv],[data-sp-st] [data-sp-pay]').length, op: (document.querySelector('[data-sp-opening]') || {}).innerText || '' }));
  ok(y.rows === 2 && /رصيد سابق[\s\S]*2000/.test(y.op), 'سنة 2026: سطورها بس + «رصيد سابق (قبل 2026)» 2000: ' + JSON.stringify(y));
  await pg.evaluate(() => document.querySelector('[data-sp-year=""]').click()); await sleep(300);
  await pg.evaluate(() => document.querySelector('[data-sp-pay="981"]').click()); await sleep(300);
  ok(await pg.evaluate(() => window.__payOpened) === '981', 'الضغط على 💵 دفعة ⇐ نافذة دفعات فاتورتها');
  ok(!errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
