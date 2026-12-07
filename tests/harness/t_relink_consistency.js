// (INV-F04 · seq A1427 «اكمل» — عائلة AY-49U «product_id وحده مفتاح الربط بكلّ مطابقة»)
// الدمج كان ينقل بنود فواتير الشراء بس ⇒ النقل/الاستلام/تاريخ الأسعار/البيع ضلّوا على رقم المحذوف.
// هلّق: gmt_product_relink بتنقل كلّ مرجع + «حركة المنتج» بتقرا حركات الرقم القديم (stock_moves إضافة فقط).
const H = require('./h.js');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
const real = (errs) => errs.filter(e => !/status of (400|401|404|406)|Failed to load resource|favicon/.test(e));
(async () => {
  await H.seed();
  const [KEEP, DUP] = await H.call('/rest/v1/products', [
    { name: 'ستاند إضاءة 280 سم', barcode: 'RL0001', price: 29.8, cost_price: 20, haleb: 0, daraa: 0, group_name: 'ستاندات', invoice_names: [] },
    { name: 'ستاند اضاءة 280سم', barcode: 'RL0002', price: 29.8, cost_price: 20, haleb: 0, daraa: 0, group_name: 'ستاندات', invoice_names: [] }]);
  const D = String(DUP.id), K = String(KEEP.id);
  const [TRF] = await H.call('/rest/v1/branch_stock_transfers', [{ transfer_number: 'TRF-77001', from_branch: 'homs', to_branch: 'haleb', status: 'received', created_at: new Date(Date.now() - 864e5).toISOString() }]);
  await H.call('/rest/v1/stock_transfer_items', [{ transfer_id: TRF.id, product_id: D, product_name: 'ستاند اضاءة 280سم', qty: 2 }]);
  await H.call('/rest/v1/stock_receipts', [{ product_id: D, branch_key: 'haleb', qty: 1 }]);
  await H.call('/rest/v1/products_price_history', [{ product_id: D, old_price: 25, new_price: 29.8 }]);
  await H.call('/rest/v1/import_log', [{ id: 9931, inv_number: 'PO-T-9931', inv_type: 'instant', status: 'arrived', supplier: 'مورّد', items_snapshot: [{ id: D, name: 'Stand 280', qty: 2 }, { id: 'other', name: 'غيره', qty: 1 }] }]);
  await H.call('/rest/v1/stock_moves', [{ item_id: D, item_name: 'ستاند اضاءة 280سم', branch_key: 'haleb', delta: 2, qty_before: 0, qty_after: 2, reason: 'transfer_in', ref_type: 'transfer_in', note: 'حركة-الرقم-القديم', created_at: new Date(Date.now() - 864e5).toISOString() }]);
  await H.call('/rest/v1/gmt_merge_review', [{ kind: 'merge', prio: 1, status: 'pending', subject_id: DUP.id, cands: [{ id: KEEP.id, label: 'عندك في الجرد' }], title: 'هل «ستاند اضاءة 280سم» هو «ستاند إضاءة 280 سم» نفسه؟', conf: 90 }]);

  /* ① الدمج من «مشابهات تنتظر قرارك» */
  let { browser, pg, errs } = await H.open('home.html', { w: 390, h: 844, mobile: true, wait: 5000, init: H.ADMIN_INIT });
  await pg.waitForSelector('.mr-ov [data-mr="merge"]', { timeout: 12000 }).catch(() => {});
  await pg.click('.mr-ov [data-mr="merge"]'); await pg.waitForTimeout(800);
  for (const b of await pg.$$('.gmtask-ov button')) { if (/نعم/.test(await b.textContent())) { await b.click(); break; } }
  await pg.waitForTimeout(1800);
  let d = await H.call('/__dump', undefined, 'GET');
  ok(!d.products.some(p => String(p.id) === D) && d.products.some(p => String(p.id) === K), '① المكرّر انحذف والباقي موجود');
  ok((d.stock_transfer_items || []).every(r => String(r.product_id) !== D) && (d.stock_transfer_items || []).some(r => String(r.product_id) === K), '② سطر النقل صار على الباقي');
  ok((d.stock_receipts || []).every(r => String(r.product_id) !== D), '③ الاستلام صار على الباقي');
  ok((d.products_price_history || []).every(r => String(r.product_id) !== D), '④ تاريخ الأسعار صار على الباقي');
  const il = (d.import_log || []).find(r => r.id === 9931) || {};
  ok((il.items_snapshot || []).some(x => x.id === K && x.merged_from === D) && (il.items_snapshot || []).some(x => x.id === 'other'), '⑥ بند فاتورة الشراء انتقل (+merged_from) والبند التاني ما انلمس');
  ok((d.stock_moves || []).some(r => String(r.item_id) === D), '⑦ سجلّ الحركة ما انلمس (إضافة فقط)');
  const au = (d.gmt_audit || []).find(r => r.action === 'product_relink' && r.entity_id === D);
  ok(au && au.new_value === K && au.meta && au.meta.total >= 4, '⑧ «product_relink» بسجلّ العمليات بعدد المنقول: ' + JSON.stringify(au && au.meta && au.meta.moved));
  ok(!real(errs).length, 'بلا أخطاء JS (الدمج) ' + real(errs).slice(0, 2).join(' / '));
  await browser.close();

  /* ⑨ «حركة المنتج» للباقي بتبيّن حركة الرقم القديم */
  ({ browser, pg, errs } = await H.open('inventory.html', { w: 390, h: 844, mobile: true, wait: 6000, init: H.ADMIN_INIT }));
  await pg.evaluate(k => window.GMTProdMoves.open(k, { name: 'ستاند إضاءة 280 سم' }), K);
  await pg.waitForTimeout(2500);
  const pm = await pg.evaluate(() => (document.getElementById('movement-modal') || {}).innerText || '');
  ok(/TRF-77001/.test(pm) || /حركة-الرقم-القديم|نقل/.test(pm), '⑨ حركة الباقي فيها حركات المدموج (النقل): ' + pm.replace(/\s+/g, ' ').slice(0, 160));
  ok(!/غير آخر حركة/.test(pm), '⑩ حركة الرقم المدموج ما بتعمل تحذير «تغيّر بلا سجلّ» على الباقي');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '٣٩٠px بلا تمرير أفقي');
  ok(!real(errs).length, 'بلا أخطاء JS (الحركة) ' + real(errs).slice(0, 2).join(' / '));
  await browser.close();

  console.log(fails ? 'FAIL ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
