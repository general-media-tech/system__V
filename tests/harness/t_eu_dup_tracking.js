// PUR-F36 — رقم التتبّع الواحد لشحنة واحدة (المشتريات الأوروبية): منع التكرار بالحفظ وبـ«أضف رقم التتبّع» وبـ«وصلتني»
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  await H.call('/rest/v1/import_log', [{ id: 981, inv_number: 'DE-TEST-1', inv_type: 'germany', supplier: 'تجميع ألمانيا', inv_date: '2026-12-01', status: 'transit', total_amount: 0, eur_rate: 1.10, items_snapshot: [], created_at: '2026-12-01T00:00:00Z' }]);
  const now = new Date().toISOString();
  await H.call('/rest/v1/gmt_eu_parcels', [
    { id: 'dp-1', title: 'فلاش أولى', tracking: '53350169401753', carrier: 'hermes', status: 'transit', eur_price: 30, bought_at: '2026-12-15', stage_dates: {}, created_at: now, updated_at: now },
    { id: 'dp-2', title: 'فلاش ثانية', tracking: null, carrier: 'hermes', status: 'transit', eur_price: 33, bought_at: '2026-12-18', stage_dates: {}, created_at: now, updated_at: now },
    { id: 'dp-3', title: 'قطعة ملغاة', tracking: '99999999999999', carrier: 'hermes', status: 'cancelled', cancel_reason: 'اختبار', eur_price: 5, bought_at: '2026-12-10', stage_dates: {}, created_at: now, updated_at: now }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 6000 });
  try {
    await pg.evaluate(() => openEuParcels()); await pg.waitForSelector('[data-euparcels]', { timeout: 8000 });
    const trk = async id => (((await H.call('/__dump', undefined, 'GET')).gmt_eu_parcels || []).find(x => x.id === id) || {}).tracking;
    const toastTxt = () => pg.evaluate(() => (document.querySelector('.toast, #toast, [data-toast]') || {}).innerText || '');
    // ١) «أضف رقم التتبّع» برقم مستعمل ⇒ مرفوض (ولو بمسافات/حروف صغيرة) ما بينحفظ
    await pg.evaluate(() => { window.__asked = '5335 0169401753'; GMTAsk && (GMTAsk.prompt = async () => window.__asked); });
    const hasAdd = await pg.evaluate(() => !!document.querySelector('[data-eu-card="dp-2"] [data-eu-addtrack]'));
    ok(hasAdd, 'القطعة بلا رقم فيها زر «أضف رقم التتبّع»');
    await pg.click('[data-eu-card="dp-2"] [data-eu-addtrack]'); await sleep(900);
    ok(!(await trk('dp-2')), '١) رقم مكرّر (بمسافات) عبر «أضف رقم» ⇒ ما انحفظ');
    // ٢) رقم جديد ⇒ بينحفظ
    await pg.evaluate(() => { window.__asked = '53353169400672'; });
    await pg.click('[data-eu-card="dp-2"] [data-eu-addtrack]'); await sleep(900);
    ok(await trk('dp-2') === '53353169400672', '٢) رقم جديد ⇒ انحفظ');
    // ٣) قطعة جديدة بنموذج الحفظ برقم مستعمل ⇒ مرفوضة
    await pg.click('[data-eu-new]'); await pg.fill('[data-ef="title"]', 'قطعة مكرّرة'); await pg.fill('[data-ef="eur_price"]', '10'); await pg.fill('[data-ef="tracking"]', '53350169401753');
    await pg.click('[data-eu-save]'); await sleep(800);
    let n = ((await H.call('/__dump', undefined, 'GET')).gmt_eu_parcels || []).filter(x => x.title === 'قطعة مكرّرة').length;
    ok(n === 0, '٣) إضافة قطعة جديدة برقم مستعمل ⇒ ما انحفظت');
    // ٤) رقم قطعة ملغاة مسموح إعادة استعماله
    await pg.fill('[data-ef="tracking"]', '99999999999999'); await pg.click('[data-eu-save]'); await sleep(900);
    n = ((await H.call('/__dump', undefined, 'GET')).gmt_eu_parcels || []).filter(x => x.title === 'قطعة مكرّرة').length;
    ok(n === 1, '٤) رقم قطعة ملغاة ⇒ مسموح');
    // ٥) تعديل قطعة موجودة وحط رقم قطعة تانية ⇒ مرفوض
    await pg.click('[data-eu-card="dp-2"] [data-eu-edit]'); await sleep(300); await pg.fill('[data-ef="tracking"]', '53350169401753'); await pg.click('[data-eu-save]'); await sleep(800);
    ok(await trk('dp-2') === '53353169400672', '٥) تعديل برقم قطعة تانية ⇒ ما تغيّر');
    // ٦) «وصلتني» لقطعة رقمها مكرّر بقاعدة قديمة ⇒ مرفوض
    await H.call('/rest/v1/gmt_eu_parcels?id=eq.dp-2', { tracking: '53350169401753' }, 'PATCH');
    await pg.evaluate(async () => { await GMTEuParcels && 0; }); await pg.click('[data-eu-retry]').catch(() => {}); await pg.reload(); await sleep(2500);
    await pg.evaluate(() => openEuParcels()); await pg.waitForSelector('[data-euparcels]', { timeout: 8000 });
    const gotBtn = await pg.evaluate(() => !!document.querySelector('[data-eu-card="dp-2"] [data-eu-got]'));
    if (gotBtn) { await pg.click('[data-eu-card="dp-2"] [data-eu-got]'); await sleep(900); }
    const st2 = ((await H.call('/__dump', undefined, 'GET')).gmt_eu_parcels || []).find(x => x.id === 'dp-2');
    ok(st2 && st2.status !== 'arrived', '٦) «وصلتني» على قطعة رقمها مكرّر ⇒ ما انأكّد الوصول (' + (st2 && st2.status) + ')');
    ok(errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length === 0, 'بلا أخطاء JS: ' + errs.slice(0, 2).join(' | '));
  } finally { await browser.close(); }
  console.log(`\n${pass} ✔ / ${fails} ✘`); process.exit(fails ? 1 : 0);
})();
