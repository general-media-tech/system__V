// (PUR-F92 · المالك seq 2910) «خيار بكلّ فاتورة إنّو القطعة غير مخصّصة للبيع»: زرّ على السطر ⇒ أصل للمحل، ما بيدخل الجرد، وبيرجع للبيع بنفس المنتج
const H = require('./h.js'); let bad = 0; const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); if (!c) bad = 1; };
(async () => {
  await H.seed();
  const [A, B] = await H.call('/rest/v1/products', [{ name: 'صندوق أكريليك', barcode: 'NS-A', price: 10, haleb: 0 }, { name: 'فلتر عدسة', barcode: 'NS-B', price: 10, haleb: 0 }]);
  const it = (p, q) => ({ id: p.id, name: p.name, barcode: p.barcode, qty: q, unit_price: 5, notes: 'كرتونة 7/15' });
  await H.call('/rest/v1/import_log', [{ id: 993, inv_number: 'CN-NS-1', inv_type: 'china', status: 'transit', supplier: 'م', total_amount: 25, cash_payment: 0, items_snapshot: [it(A, 2), it(B, 3)] },
    { id: 994, inv_number: 'CN-NS-2', inv_type: 'china', status: 'arrived', transferred: true, transfer_moved: { [A.id]: 2 }, supplier: 'م', total_amount: 10, cash_payment: 0, items_snapshot: [it(A, 2)] }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 6000 });
  const snap = async () => { const r = (await H.call('/__dump', undefined, 'GET')).import_log.find(x => x.id === 993); return typeof r.items_snapshot === 'string' ? JSON.parse(r.items_snapshot) : r.items_snapshot; };
  try {
    await pg.waitForFunction(() => typeof ships !== 'undefined' && ships.length > 1, null, { timeout: 15000 });
    await pg.evaluate(() => { window.__q = []; GMTAsk.confirm = async m => { window.__q.push(m); return true; }; openInvFromList(993); });
    ok(await pg.locator('#invPage [data-ns-toggle]').count() === 2, 'زرّ «مو للبيع» على كلّ سطر');
    await pg.click('#invPage [data-ns-toggle="0"]'); await pg.waitForFunction(() => /رجّعها للبيع/.test(document.querySelector('#invPage').innerText), null, { timeout: 8000 });
    let s = await snap();
    ok(s[0].asset === true && s[0].id === null && s[0].asset_pid === A.id && /أصل للمحل/.test(s[0].notes) && s[1].id === B.id && !s[1].asset, 'السطر صار أصل للمحل والتاني ما تغيّر');
    ok(await pg.evaluate(() => _purNonStock(ships.find(x => x.id === 993).items_snapshot[0]) === 'asset' && !_purUnlinked(ships.find(x => x.id === 993).items_snapshot).length), 'الاستلام بيتجاوزه وما بيطلب ربط');
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
    await pg.click('#invPage [data-ns-toggle="0"]'); await pg.waitForFunction(() => !/رجّعها للبيع/.test(document.querySelector('#invPage').innerText), null, { timeout: 8000 });
    s = await snap(); ok(s[0].id === A.id && !s[0].asset && !('asset_pid' in s[0]) && s[0].notes === 'كرتونة 7/15', 'رجعت للبيع بنفس المنتج والملاحظة: ' + s[0].notes);
    await pg.evaluate(() => openInvFromList(994)); ok(await pg.locator('#invPage [data-ns-toggle]').count() === 0, 'فاتورة وصلت ودخلت المخزون ⇒ بلا زرّ');
    ok(errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length === 0, 'بلا أخطاء JS ' + errs.slice(0, 2));
  } finally { await browser.close(); }
  process.exit(bad);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
