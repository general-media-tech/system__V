// (SH-F68 · seq 2697) من وين إجا ولوين راح: مورّد · شحنة · سعر · بيع · بائع · زبون · للأدمن بس، وقراءة بس
const H = require('./h.js'), SHOT = process.env.SHOT; let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed();
  const [A] = await H.call('/rest/v1/products', [{ name: 'كاميرا سلسلة', barcode: '6272548200301', price: 300, haleb: 2 }]);
  await H.call('/rest/v1/import_log', [{ id: 986, inv_number: 'IMP-CH-1', status: 'arrived', supplier: 'مورّد التجربة', dest_branch: 'haleb', currency: 'USD', items_snapshot: [{ id: A.id, qty: 3, unit_price: 210 }] }]);
  await H.call('/rest/v1/gmt_po_shipments', [{ ref: 'SHP-CH-9', status: 'arrived', invoice_ids: [986], arrived_at: '2026-12-01T10:00:00Z' }]);
  await H.call('/rest/v1/invoices', [{ id: 7701, inv_number: 'HL 01-01-0001#000001', branch_name: 'حلب', cashier_name: 'بائع التجربة', customer_name: 'زبون التجربة' }]);
  await H.call('/rest/v1/invoice_items', [{ invoice_id: 7701, product_id: A.id, qty: 1, unit_price: 300, created_at: '2026-12-10T10:00:00Z' }]);
  const b0 = JSON.stringify(await H.call('/__dump', undefined, 'GET'));
  for (const [w, h, mobile] of [[390, 844, true], [1366, 850, false]]) {
    const o = await H.open('purchase.html', { init: H.ADMIN_INIT, w, h, mobile, wait: 6000 }), pg = o.pg;
    await pg.addScriptTag({ url: new URL('gmt-prodcard.js', pg.url()).href });
    await pg.evaluate(id => GMTProdCard.open(id), A.id);
    await pg.click('#gmt-prodcard [data-pcd-chain]', { timeout: 12000 }); await pg.waitForSelector('#gmt-prodcard [data-chn] h4', { timeout: 12000 });
    const t = await pg.innerText('#gmt-prodcard [data-chn]');
    ok(/مورّد التجربة/.test(t) && /مورّد التجربة · \d+\/\d+\/\d{4}/.test(t) && /SHP-CH-9/.test(t) && /\$?210 USD|210/.test(t), w + ': المورّد والفاتورة والشحنة والسعر');
    ok(/بائع التجربة/.test(t) && /زبون التجربة/.test(t) && /حلب/.test(t), w + ': الفرع والبائع والزبون');
    ok(/ما في أرقام قطع مسجّلة/.test(t), w + ': بيقول بصراحة إنّو ما في أرقام قطع');
    ok(await pg.evaluate(() => { const m = document.querySelector('#gmt-prodcard .gmt-modal-body'); return m.scrollWidth - m.clientWidth <= 0; }), w + ': بلا زحلقة عرضية');
    if (SHOT) { await pg.locator('#gmt-prodcard [data-chn]').scrollIntoViewIfNeeded(); await pg.screenshot({ path: SHOT + '/chn' + w + '.png' }); }
    await pg.evaluate(() => { document.querySelector('#gmt-prodcard [data-gmt-modal-x]').click(); GMTRole.isAdmin = () => false; });
    await pg.waitForTimeout(400); await pg.evaluate(id => GMTProdCard.open(id), A.id); await pg.waitForSelector('#gmt-prodcard [data-pcd-stock]');
    ok(!(await pg.$('#gmt-prodcard [data-pcd-chain]')), w + ': الموظّف ما بيشوف الزرّ');
    const js = o.errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)); ok(!js.length, w + ': بلا أخطاء ' + js.slice(0, 1)); await o.browser.close();
  }
  { const o = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 7000 }), pg = o.pg;
    await pg.evaluate(id => openDetailModal(id), A.id); await pg.click('[data-inv-chain-btn]', { timeout: 9000 }); await pg.waitForSelector('[data-chn] h4', { timeout: 12000 });
    ok(/مورّد التجربة/.test(await pg.innerText('[data-chn]')), 'من تفاصيل المنتج بالجرد كمان'); await o.browser.close(); }
  const dump = JSON.parse(b0), after = await H.call('/__dump', undefined, 'GET');
  ok(['products', 'invoices', 'import_log'].every(k => JSON.stringify(dump[k]) === JSON.stringify(after[k])), 'قراءة بس: ولا شي انكتب');
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 500)); process.exit(2); });
