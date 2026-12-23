// (PUR-F35 · B1947) شحناتي بأوروبا: زرّ «🔢 أضف رقم التتبّع» للقطعة بلا رقم (بدل الإيصال) — بكبسة بلا نموذج التعديل
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const now = new Date().toISOString();
  await H.call('/rest/v1/gmt_eu_parcels', [{ id: 'nt-1', title: 'قطعة قديمة بلا رقم', status: 'arrived', carrier: 'other', source: 'kleinanzeigen', eur_price: 50, eur_total: 50, photos: [], created_at: now, updated_at: now },
    { id: 'nt-2', title: 'قطعة فيها رقم', status: 'transit', carrier: 'dhl', tracking: '00340434161094042557', source: 'ebay', eur_price: 7, eur_total: 7, created_at: now, updated_at: now }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 6000 });
  await pg.evaluate(() => openEuParcels()); await pg.waitForSelector('[data-euparcels]', { timeout: 8000 }); await sleep(800);
  const n = await pg.evaluate(() => [...document.querySelectorAll('[data-eu-addtrack]')].map(b => b.getAttribute('data-eu-addtrack')));
  ok(n.includes('nt-1') && !n.includes('nt-2'), 'الزرّ بيطلع للقطعة بلا رقم بس: ' + JSON.stringify(n));
  await pg.evaluate(() => { GMTAsk.prompt = async () => ' 01234567890123 '; });
  await pg.click('[data-eu-addtrack="nt-1"]'); await sleep(900);
  const d = await H.call('/__dump', undefined, 'GET'); const P = (d.gmt_eu_parcels || []).find(x => x.id === 'nt-1');
  ok(P && P.tracking === '01234567890123', 'انحفظ الرقم بلا مسافات: ' + (P && P.tracking));
  ok(P && P.carrier === 'hermes', 'الشركة اتحدّدت من الرقم (١٤ خانة ⇐ Hermes): ' + (P && P.carrier));
  const gone = await pg.evaluate(() => !document.querySelector('[data-eu-addtrack="nt-1"]'));
  ok(gone, 'الزرّ اختفى بعد الحفظ');
  const real = errs.filter(e => !/Failed to load resource/.test(e)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real).slice(0, 200));
  await browser.close(); console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
