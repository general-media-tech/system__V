// (PUR-F44 · seq 2175/2185) نواقص منظَّمة لكلّ بند: نوع + عدد ⇒ items_snapshot.missing ⇒ تقرير التجهيز
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
(async () => {
  await H.seed();
  const [A] = await H.call('/rest/v1/products', [{ name: 'كاميرا 700D', barcode: 'MISS-A', price: 10, china: 2, haleb: 0 }]);
  await H.call('/rest/v1/import_log', [{ id: 991, inv_number: 'EU-MISS-1', inv_type: 'germany', status: 'transit', supplier: 'م', total_amount: 10, cash_payment: 0, items_snapshot: [{ id: A.id, name: A.name, barcode: 'MISS-A', qty: 3, unit_price: 10 }] }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 7000 });
  try {
    await pg.evaluate(() => { window.__w = ''; window.open = () => ({ document: { write: s => { window.__w += s; }, close() {} } }); GMTAsk.confirm = async () => true; window.alert = () => {};
      window._invOpen = { id: 991, kind: 'germany' }; d_items_ref = [{ name: 'كاميرا 700D', qty: 3, barcode: 'MISS-A', product: { id: 'x', barcode: 'MISS-A' }, _raw: { name: 'كاميرا 700D', barcode: 'MISS-A' } }]; });
    await pg.evaluate(() => openMissing(0)); await pg.waitForSelector('#missBox [data-m-add]', { timeout: 8000 });
    ok(await pg.evaluate(() => document.getElementById('missBox').hasAttribute('data-gmt-modal')), 'النافذة بـdata-gmt-modal');
    await pg.evaluate(() => { const q = k => [...document.querySelectorAll('#missBox [data-m-add]')].find(b => b.dataset.mAdd === k).click(); q('كرتونة'); q('كرتونة'); q('كرتونة'); q('جلدة فيو فايندر'); });
    ok(await pg.evaluate(() => /كرتونة/.test(document.getElementById('missBox').innerText) && document.querySelectorAll('#missBox [data-m-row]').length === 2), 'صفّان: كرتونة (×٣) + جلدة');
    await pg.evaluate(() => document.querySelector('#missBox [data-m-ok]').click()); await pg.waitForTimeout(1000);
    const row = (await H.call('/__dump', undefined, 'GET')).import_log.find(r => r.id === 991); const snap = typeof row.items_snapshot === 'string' ? JSON.parse(row.items_snapshot) : row.items_snapshot;
    ok(JSON.stringify(snap[0].missing) === JSON.stringify([{ k: 'كرتونة', n: 3 }, { k: 'جلدة فيو فايندر', n: 1 }]), 'انحفظ missing منظَّماً بـitems_snapshot: ' + JSON.stringify(snap[0].missing));
    ok(await pg.evaluate(() => { const l = prepShort(d_items_ref[0]); return l.length === 2 && /كرتونة ×3/.test(l.join('|')); }), 'prepShort بيقرأه: كرتونة ×3 + جلدة');
    ok(errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length === 0, 'بلا أخطاء JS ' + errs.slice(0, 2));
  } finally { await browser.close(); }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
