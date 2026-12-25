// (LNS-F56 · seq 2682) قارئ اليد بأدوات الشراء الأوروبية: مسحة رقم التتبّع من أيّ صفحة ⇐ «استلمها» ⇐ مستلمة ⇐ مسحة السيريال ⇐ انحفظ — بلا كاميرا وبلا كتابة
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  for (const [w, page] of [[390, 'purchase.html'], [1366, 'home.html']]) {
    await H.seed();
    const [F] = await H.call('/rest/v1/products', [{ name: 'فلاش كانون', barcode: 'ES0001', price: 120 }]);
    const inv = (await H.call('/rest/v1/import_log', [{ inv_number: 'EU-W-1', inv_type: 'germany', status: 'transit', supplier: 'أوروبا', total_amount: 40, total_qty: 1, items_snapshot: [{ id: F.id, name: 'فلاش', qty: 1, unit_price: 40, orig_unit_price: 40, eur: { from_parcel: 'p1' } }], created_at: '2026-12-01T00:00:00Z' }]))[0];
    await H.call('/rest/v1/gmt_eu_parcels', [{ id: 'p1', title: 'فلاش كانون', tracking: '53338169400001', status: 'pickup', source: 'x', carrier: 'hermes', eur_price: 10, eur_total: 10, photos: [], parts: [], items: [{ product_id: F.id, qty: 1 }], invoice_id: inv.id, bought_at: '2026-12-18', created_at: '2026-12-20T00:00:00Z' }]);
    const { browser, pg, errs } = await H.open(page, { init: H.ADMIN_INIT, w, h: 850, mobile: w < 700, wait: 5000 });
    const scan = async c => { await pg.keyboard.type(c, { delay: 6 }); await pg.keyboard.press('Enter'); }, dump = () => H.call('/__dump', undefined, 'GET');
    await scan('53338169400001'); await pg.waitForSelector('[data-sc-parcel]', { timeout: 6000 }).catch(() => {});
    ok(await pg.evaluate(() => /استلمها/.test((document.querySelector('[data-sc-parcel]') || {}).innerText || '')), w + ' · ' + page + ': مسحة التتبّع ⇐ «استلمها»');
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/euw1_' + w + '.png' });
    await pg.click('[data-sc-parcel]'); let fr = pg;
    /* من الرئيسية: الصفحة بتفتح طبقة (إطار) فوقها */
    for (let i = 0; i < 30; i++) { fr = page === 'home.html' ? pg.frames().find(f => /purchase\.html/.test(f.url())) || pg : pg; if (await fr.evaluate(() => !!document.querySelector('[data-eu-scanbox]')).catch(() => false)) break; await sleep(400); } await sleep(600);
    ok(await fr.evaluate(() => /فلاش كانون/.test((document.querySelector('[data-eu-scanbox]') || {}).innerText || '')), w + ': القطعة جاهزة للاستلام');
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/euw3_' + w + '.png' });
    await fr.click('[data-sc-ok]', { timeout: 6000 }); await fr.waitForSelector('#gmt-serial-entry', { timeout: 8000 }).catch(() => {}); await sleep(500);
    ok((await dump()).gmt_eu_parcels[0].status === 'arrived', w + ': انسجّلت مستلمة'); await scan('UA9988776'); await sleep(1500);
    const s = (await dump()).import_log.find(x => x.id === inv.id).items_snapshot[0].serials || []; ok(s.length === 1 && s[0].code === 'UA9988776' && s[0].parcel === 'p1', w + ': مسحة السيريال ⇐ انحفظ بفاتورته ' + JSON.stringify(s));
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/euw2_' + w + '.png' });
    const e = errs.filter(x => !/status of|Failed to load|favicon/.test(x)); ok(!e.length, w + ': بلا أخطاء ' + e.slice(0, 1)); await browser.close();
  }
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('CRASH', String(e).slice(0, 600)); process.exit(2); });
