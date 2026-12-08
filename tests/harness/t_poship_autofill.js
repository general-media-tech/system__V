// (seq B1283 · B1284) شحنات المشتريات (الاستيراد):
//  ① الشراء الفوري المحلّي (عالم الإكسسوار · مدى) ما بيطلع بقائمة الشحنة ولا بـ«بلا شحنة» — مكانه «📥 لازم نستلمها» بالأوردرات
//  ② الصينية: اختيار الفاتورة ⇐ الكراتين/الوزن/الحجم من الباكينج ليست لحالها + الوصول المتوقّع = اليوم + ٤٠ · اللي كتبته بإيدك ما بينلمس
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const base = { currency: 'USD', total_amount: 100, cash_payment: 0, inv_date: '2026-11-20', items_snapshot: [], voided: false };
  await H.call('/rest/v1/import_log', [
    Object.assign({}, base, { id: 8101, inv_number: 'CN-T-1', inv_type: 'china', status: 'transit', supplier: 'Shenzhen X', customs_decl: { totals: { cartons: 3, kg: 45.5, cbm: 0.4 } } }),
    Object.assign({}, base, { id: 8102, inv_number: 'CN-T-2', inv_type: 'china', status: 'transit', supplier: 'Yiwu Y', customs_decl: { totals: { cartons: 2, kg: 10, cbm: 0.1 } } }),
    Object.assign({}, base, { id: 8103, inv_number: 'PO-T-LOCAL', inv_type: 'instant', status: 'transit', supplier: 'صالة عالم الإكسسوار', shipping_company: 'المفتي', tracking_number: '259214' })]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 9000 });
  await pg.evaluate(() => openPoShip('new')); await sleep(1500);
  const r1 = await pg.evaluate(() => { const b = document.querySelector('[data-poship]'); return { list: [...b.querySelectorAll('[data-sf-inv]')].map(x => x.getAttribute('data-sf-inv')), un: (b.querySelector('[data-ship-unshipped]') || {}).innerText || '' }; });
  ok(r1.list.indexOf('8103') === -1 && !/PO-T-LOCAL/.test(r1.un) && r1.list.indexOf('8101') >= 0, '① الفوري المحلّي ما بيطلع بالشحنة ولا بـ«بلا شحنة» (الصينية بتطلع): ' + JSON.stringify(r1));
  const want = await pg.evaluate(() => GMTPoShip.addDays('', GMTPoShip.CN_DAYS));
  await pg.evaluate(() => { const c = document.querySelector('[data-sf-inv="8101"]'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); }); await sleep(800);
  const v = () => pg.evaluate(() => { const f = document.querySelector('[data-ship-form]'), g = k => f.querySelector('[data-sf="' + k + '"]').value; return { c: g('cartons'), kg: g('kg'), cbm: g('cbm'), eta: g('eta'), note: f.querySelector('[data-sf-pack]').innerText }; });
  let a = await v();
  ok(a.c === '3' && a.kg === '45.5' && a.cbm === '0.4' && a.eta === want && /باكينج/.test(a.note) && /42 يوم/.test(a.note), '② اختيار CN-T-1 ⇐ ٣ كراتين · ٤٥٫٥ كغ · ٠٫٤ م³ · الوصول بعد ٤٠ يوم: ' + JSON.stringify(a));
  await pg.evaluate(() => { const f = document.querySelector('[data-ship-form] [data-sf="kg"]'); f.value = '50'; f.dispatchEvent(new Event('change', { bubbles: true })); });
  await pg.evaluate(() => { const c = document.querySelector('[data-sf-inv="8102"]'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); }); await sleep(800);
  a = await v();
  ok(a.c === '5' && a.kg === '50' && a.cbm === '0.5', '② فاتورتين ⇐ المجموع ٥ كراتين · ٠٫٥ م³ — والوزن اللي كتبته بإيدك (٥٠) ضلّ: ' + JSON.stringify(a));
  await pg.evaluate(() => { const f = document.querySelector('[data-ship-form] [data-sf="etd"]'); f.value = '2026-12-10'; f.dispatchEvent(new Event('change', { bubbles: true })); }); await sleep(500);
  a = await v();
  ok(a.eta === '2027-01-21', '② تاريخ الانطلاق ١٠ ك١ ⇐ عندنا ٢١ ك٢ (٤٢ يوم = بحر ٢٧ + تخليص ٨ + أسبوع · B1523): ' + a.eta);
  ok(!errs.filter(e => !/favicon|404|400|406|503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
