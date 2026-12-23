// (PUR-F75 · C2559) «خلي فيها ماسح يمسح الباركود ويمسح السيريال نمبر ويمسح كل شيء لما بستلم» — Avata 360 + RC 2 = سطر واحد من طردين.
// ① السطر المدموج (كمّية 1 · طردين) ⇐ كلّ طرد بياخد رقمه (كان الرقم التاني بيترفض «أكتر من كمّية السطر»).
// ② باركود العلبة بالمدموج بينحفظ مع رقم القطعة (box) · ③ منتج بلا باركود شركة بطرد لحاله ⇐ أوّل علبة بتعلّمه.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const [A, B] = await H.call('/rest/v1/products', [{ name: 'Avata 360 مع RC 2', barcode: 'AV0001', price: 0 }, { name: 'فلاش بلا باركود', barcode: 'AV0002', price: 50 }]);
  const items = [
    { id: A.id, name: 'Avata 360 مع RC 2', qty: 1, unit_price: 565.16, orig_unit_price: 565.16, eur: { merged: true, total: 513.78, from_parcels: ['d1', 'r1'] } },
    { id: B.id, name: 'فلاش', qty: 1, unit_price: 40, orig_unit_price: 40, eur: { total: 36, from_parcel: 's1' } }];
  const inv = (await H.call('/rest/v1/import_log', [{ inv_number: 'EU-T-9', inv_type: 'germany', status: 'transit', supplier: 'أوروبا', total_amount: 605.16, total_qty: 2, items_snapshot: items, updated_at: '2026-12-23T00:00:00Z' }]))[0];
  const base = { source: 'x', carrier: 'hermes', eur_price: 10, eur_total: 10, photos: [], parts: [], invoice_id: inv.id, bought_at: '2026-12-23', created_at: '2026-12-23T00:00:00Z', status: 'pickup' };
  await H.call('/rest/v1/gmt_eu_parcels', [{ ...base, id: 'd1', title: 'الدرون', tracking: '53338169400011', items: [{ product_id: A.id, qty: 1 }] },
    { ...base, id: 'r1', title: 'الريموت', tracking: '53338169400012', items: [{ product_id: A.id, qty: 1 }] },
    { ...base, id: 's1', title: 'فلاش', tracking: '53338169400013', items: [{ product_id: B.id, qty: 1 }] }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 5000 });
  const dump = async () => H.call('/__dump', undefined, 'GET'), L = async i => (await dump()).import_log.find(x => x.id === inv.id).items_snapshot[i];
  const msg = () => pg.evaluate(() => (document.querySelector('#gmt-serial-entry') || {}).innerText || ''), box = () => pg.evaluate(() => !!document.querySelector('#gmt-serial-entry'));
  await pg.evaluate(() => { window.GMTScan = Object.assign({}, window.GMTScan, { camera: (cb, o) => { window.__cam = { cb, o }; } }); openEuParcels(); }); await pg.waitForSelector('[data-eu-card]', { timeout: 8000 });
  await pg.click('[data-eu-got="d1"]'); await pg.waitForSelector('#gmt-serial-entry', { timeout: 6000 });
  await pg.evaluate(() => __cam.cb('4960999617947')); await sleep(600);
  ok(/بينحفظ مع رقم القطعة/.test(await msg()) && await box(), 'باركود علبة الدرون ⇐ انقرا (مدموج ⇒ مع الرقم)');
  await pg.evaluate(() => __cam.cb('S/N: DRONE12345')); await sleep(1200);
  let a = await L(0); ok(!await box() && (a.serials || []).length === 1 && a.serials[0].parcel === 'd1' && a.serials[0].box === '4960999617947', 'رقم الدرون انحفظ مع باركود علبته: ' + JSON.stringify(a.serials));
  let d = await dump(); ok(!d.products.find(x => x.id === A.id).maker_barcode, 'المنتج المدموج ما انكتبلو باركود علبة وحدة');
  await pg.evaluate(() => { const b = document.querySelector('[data-eu-showdone]'); if (b) b.click(); }); await sleep(200);
  await pg.click('[data-eu-got="r1"]'); await pg.waitForSelector('#gmt-serial-entry', { timeout: 6000 });
  await pg.evaluate(() => __cam.cb('S/N: RCTWO67890')); await sleep(1200);
  a = await L(0); ok(!await box() && (a.serials || []).length === 2 && a.serials[1].parcel === 'r1' && a.serials[1].code === 'RCTWO67890' && a.qty === 1 && a.unit_price === 565.16, 'رقم الريموت انقبل عنفس السطر (كمّية 1 · طردين): ' + (a.serials || []).map(x => x.code).join(' · '));
  await pg.evaluate(() => { const b = document.querySelector('[data-eu-showdone]'); if (b) b.click(); }); await sleep(200);
  await pg.click('[data-eu-got="s1"]'); await pg.waitForSelector('#gmt-serial-entry', { timeout: 6000 });
  await pg.evaluate(() => __cam.cb('4960999617947')); await sleep(900);
  d = await dump(); ok(/انحفظ باركود العلبة للمنتج/.test(await msg()) && d.products.find(x => x.id === B.id).maker_barcode === '4960999617947', 'منتج بلا باركود شركة ⇐ أوّل علبة علّمته');
  ok(d.gmt_audit.some(x => x.action === 'product_maker_barcode' && x.new_value === '4960999617947'), 'وانكتب بسجلّ التعديلات');
  ok(!errs.filter(e => !/status of|Failed to load|favicon/.test(e)).length, 'بلا أخطاء JS (طلبات الـmock الناقصة مستثناة متل t_eu_serial)');
  await browser.close(); console.log(`\n${pass}/${pass + fails}`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
