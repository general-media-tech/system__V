// (INV-F33 · A1735) «🧾 من وين اشتريناه» تحت أسطر فاتورة التسوية (rebuild) — رقم الفاتورة · المورّد · التاريخ · بلا أسعار.
const { H, mkRunner, sleep, resetBase, mkProducts } = require('./_inv_adv_lib.js');
const R = mkRunner('t_buyfrom'); const ok = R.ok;
(async () => {
  await resetBase({ cols: [['haleb', 'حلب'], ['daraa', 'درعا']] });
  const P = await mkProducts(3, { haleb: 5, daraa: 1, in_transit: {} });
  await H.call('/rest/v1/import_log', [
    { id: 7701, inv_number: 'CN-2026-0004', inv_type: 'instant', status: 'arrived', supplier: 'وايمن شنزن', inv_date: '2026-06-07', total_amount: 987.65, items_snapshot: [{ id: String(P[0].id), name: P[0].name, qty: 6, price: 12.34, unit_price: 12.34, cost: 55.5 }] },
    { id: 7702, inv_number: 'CN-2026-0009', inv_type: 'instant', status: 'arrived', supplier: 'هوا تشنغ', inv_date: '2026-08-01', total_amount: 100, items_snapshot: JSON.stringify([{ id: String(P[0].id), qty: 3, price: 9.99 }]) }]);
  const mk = async (from, to, num, prods) => {
    const [h] = await H.call('/rest/v1/branch_stock_transfers', [{ transfer_number: num, from_branch: from, to_branch: to, from_branch_name: from, to_branch_name: to, status: 'received', created_by: 'x', created_at: new Date().toISOString() }]);
    await H.call('/rest/v1/stock_transfer_items', prods.map(p => ({ transfer_id: h.id, product_id: p.id, product_name: p.name, barcode: p.barcode, qty: 2, requested_qty: 2, unit_cost: 61.7, sale_price: 100 })));
    return h;
  };
  const RB = await mk('rebuild', 'haleb', 'TRF-9901', [P[0], P[1]]);
  const NR = await mk('haleb', 'daraa', 'TRF-9902', [P[0]]);
  const { browser, pg } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 5500 });
  await pg.waitForFunction(() => typeof openStockTransferDetail === 'function' && !!window.GMTBuyFrom, null, { timeout: 20000 });
  await pg.evaluate(() => { window.GMTSandbox = Object.assign(window.GMTSandbox || {}, { active: true }); });
  ok(await pg.evaluate(() => typeof GMTBuyFrom.forProducts === 'function' && GMTBuyFrom.__real === true), '① الوحدة GMTBuyFrom تُحمَّل وفيها forProducts');
  const open = id => pg.evaluate(async id => { await loadStockTransfers(); await openStockTransferDetail(id); await new Promise(r => setTimeout(r, 600)); return [...document.querySelectorAll('#st-detail-body [data-st-bf]')].map(e => ({ id: e.getAttribute('data-st-bf'), t: e.textContent })); }, id);
  let L = await open(RB.id);
  const l0 = L.find(x => String(x.id) === String(P[0].id)), l1 = L.find(x => String(x.id) === String(P[1].id));
  ok(l0 && /CN-2026-0004/.test(l0.t) && /وايمن شنزن/.test(l0.t) && /2026-06-07/.test(l0.t), '② سطر المنتج: رقم الفاتورة + المورّد + التاريخ', l0);
  ok(l0 && /CN-2026-0009/.test(l0.t) && /هوا تشنغ/.test(l0.t), '③ فاتورتان (واحدة items_snapshot نصّ JSON) تظهران معاً', l0);
  ok(L.every(x => !/\$|12\.34|9\.99|55\.5|987|سعر|كلفة|تكلفة/.test(x.t)), '④ لا سعر ولا كلفة بالنصّ');
  ok(l1 && /ما لقينا فاتورة/.test(l1.t) && !/CN-/.test(l1.t), '⑤ منتج بلا تاريخ شراء ⇒ «ما لقينا فاتورة شراء»', l1);
  L = await open(NR.id);
  ok(L.length === 0, '⑥ نقل عادي (فرع⇐فرع) ⇒ ما في عنصر «من وين اشتريناه»');
  // ⑦ فشل الطلب ⇒ صامت: لا نصّ ولا خطأ
  await pg.evaluate(() => { GMTBuyFrom._reset(); window.__realFetch = window.fetch; window.fetch = (u, o) => /import_log/.test(String(u)) ? Promise.reject(new Error('net')) : window.__realFetch(u, o); });
  const E = []; pg.on('pageerror', e => E.push(String(e)));
  L = await open(RB.id);
  ok(L.length === 2 && L.every(x => x.t === '') && !E.length, '⑦ فشل الجلب ⇒ لا شي يظهر ولا خطأ', { L, E });
  await browser.close(); R.done();
})().catch(e => { console.error(e); process.exit(2); });
