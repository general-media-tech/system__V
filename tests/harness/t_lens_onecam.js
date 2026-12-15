// (LNS-D02 · seq 1048 «زر الكاميرا بيعطيك الباركود وزر البحث بيفتح لها العدسه شيء مخجل بصراحه وغلط»)
//  ⚠️ نقضه المالك seq A1721 حرفياً: «انا ما طلبت دمج التصوير بالعدسه مع الباركودات خلاص مسح الباركود لحال والعدسة لحال بزر»
//  ① نقطة البيع: زرّين جنب البحث — 🔍 العدسة [data-pos-camera] · ▦ مسح الباركود [data-pos-barcode] (openScanner)
//  ② العدسة ما عاد تحوّل لتفاصيل المنتج لمّا تلاقي باركود (ما في onBarcode) — الباركود إله زرّه
const H = require('./h.js'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  await H.call('/rest/v1/products', [{ name: 'Avata Battery BWX169 بطارية', barcode: 'LE77', price: 78, daraa: 2 }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 7000 });
  await pg.waitForFunction(() => !!window.GMTLens, null, { timeout: 8000 });
  const n = await pg.evaluate(() => document.querySelectorAll('.search-row .btn-scan').length);
  const two = await pg.evaluate(() => ({ lens: !!document.querySelector('.search-row [data-pos-camera][onclick="posOpenLens()"]'), bc: !!document.querySelector('.search-row [data-pos-barcode][onclick="openScanner()"]') }));
  ok(n === 2 && two.lens && two.bc, '① زرّين جنب البحث (عدسة · باركود): ' + n + ' ' + JSON.stringify(two));
  await pg.evaluate(() => { window.__pd = null; window.openProductDetail = (id) => { window.__pd = id; }; posOpenLens(); });
  await pg.waitForFunction(() => !!document.querySelector('#gmt-lens [data-file]'), null, { timeout: 8000 });
  await pg.waitForFunction(() => !!window.GMTLensLocal, null, { timeout: 15000 }).catch(() => {});
  await pg.evaluate(() => { if (window.GMTLensLocal) GMTLensLocal.barcode = async () => 'LE77'; });
  /* الصورة نفسها ما بتفرق (GMTLensLocal.barcode مزيّفة) — صورة ١×١ بالذاكرة بدل ملفّ _rb/a.png اللي ما كان بالمستودع */
  await (await pg.$('#gmt-lens [data-file]')).setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==', 'base64') });
  await sleep(4000);
  const r = await pg.evaluate(() => ({ pd: window.__pd, open: !!document.getElementById('gmt-lens') }));
  const pid = await pg.evaluate(() => (allProducts.find(p => p.barcode === 'LE77') || {}).id);
  ok(r.pd == null && pid != null, '② العدسة ما بتحوّل الباركود لتفاصيل المنتج (الباركود بزرّه): ' + JSON.stringify(r));
  ok(!errs.filter(e => !/favicon|404|400|406|503|Failed to load/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|503|Failed to load/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
