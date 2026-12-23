// POS-D08a — زر طباعة فاتورة النقل/التسوية من سجل حركة نقطة البيع
const H = require('./h.js');
let fails = 0, pass = 0;
const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const [P] = await H.call('/rest/v1/products', [{ name: 'منتج اختبار الطباعة', barcode: 'PRINT-1', price: 25, wholesale_price: 20, net_cost: 15, daraa: 4 }]);
  const T = await H.call('/rest/v1/branch_stock_transfers', [
    { transfer_number: 'TRF-PRINT-IN', from_branch: 'haleb', from_branch_name: 'حلب', to_branch: 'daraa', to_branch_name: 'درعا', status: 'received', created_at: new Date(Date.now() - 3600000).toISOString(), received_at: new Date().toISOString(), created_by: 'فاحص', received_by: 'فاحص' },
    { transfer_number: 'TRF-PRINT-ADJ', from_branch: 'rebuild', from_branch_name: 'إعادة إنشاء', to_branch: 'daraa', to_branch_name: 'درعا', status: 'pending', created_at: new Date().toISOString(), title: 'فاتورة تسوية اختبار' }
  ]);
  await H.call('/rest/v1/stock_transfer_items', [
    { transfer_id: T[0].id, product_id: P.id, product_name: P.name, barcode: P.barcode, qty: 2 },
    { transfer_id: T[1].id, product_id: P.id, product_name: P.name, barcode: P.barcode, qty: 1 }
  ]);
  const o = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 7000 });
  const pg = o.pg;
  if (!(await pg.isVisible('#moves-btn'))) { await pg.click('#hdr-more-btn'); await pg.waitForTimeout(250); }   /* البانر الجانبي */
  await pg.click('#moves-btn');
  await pg.waitForTimeout(1200);
  const state = await pg.evaluate(() => ({
    buttons: [...document.querySelectorAll('#mv-body [data-mv-print]')].map(b => b.getAttribute('data-mv-print')),
    docs: [...document.querySelectorAll('#mv-body .mv-doc')].length
  }));
  ok(state.buttons.length === 2 && state.docs === 2, 'زر الطباعة يظهر على فاتورتي النقل الوارد والتسوية فقط');
  await pg.evaluate(() => {
    window.__printedTransferIds = [];
    window.GMTTransferPrint = { print: (tr, opts) => { window.__printedTransferIds.push({ id: String(tr.id), hasFetcher: typeof opts.fetchItems === 'function' }); } };
  });
  // (مراجعة الجلسة A) الزرّ جوّا المستند ⇐ بيبيّن لمّا ينفتح (متل المستخدم)
  await pg.evaluate(() => document.querySelectorAll('#mv-body details.mv-doc').forEach(d => { d.open = true; }));
  const ids = await pg.evaluate(() => [...document.querySelectorAll('#mv-body [data-mv-print]')].map(b => b.getAttribute('data-mv-print')));
  for (const id of ids) {
    await pg.locator('#mv-body [data-mv-print="' + id + '"]').click();
    await pg.waitForTimeout(100);
  }
  const printed = await pg.evaluate(() => ({
    calls: window.__printedTransferIds,
    overlayDisplay: document.getElementById('mv-ov').style.display
  }));
  ok(printed.calls.length === 2 && printed.calls.every(x => ids.includes(x.id) && x.hasFetcher), 'كل زر يستدعي GMTTransferPrint.print برأس النقل الصحيح ومزوّد جلب البنود');
  ok(printed.overlayDisplay === 'flex', 'الضغط على زر الطباعة لا يغلق سجل الحركة');
  const real = o.errs.filter(x => !/status of (400|401|404|406|409|503)|Failed to load resource/.test(x));
  ok(!real.length, 'لا أخطاء JavaScript: ' + JSON.stringify(real.slice(0, 2)));
  await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
