// نقطة البيع: رابط «أماكن الوصول» بقائمة «المزيد» · وزرّ «🕸️ شبكة العلاقات — شو بيركب عليه وشو بدائله» ببطاقة المنتج
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 7000 });
  /* كبسة «أماكن الوصول» (رابط بتبويب جديد) */
  const link = await pg.evaluate(() => { const a = document.getElementById('pos-offices-link'); return a && { t: a.textContent.trim(), h: a.getAttribute('href') }; });
  ok(!!link && /أماكن الوصول/.test(link.t) && /أماكن_الوصول\.html\?from=pos/.test(link.h), 'رابط «أماكن الوصول» موجود ويوصّل: ' + JSON.stringify(link));
  const [tab] = await Promise.all([pg.context().waitForEvent('page', { timeout: 15000 }), pg.evaluate(() => document.getElementById('pos-offices-link').click())]);
  await tab.waitForLoadState('domcontentloaded'); ok(/from=pos/.test(tab.url()), 'كبسة «أماكن الوصول» بتفتح الصفحة'); await tab.close();
  /* كبسة «شبكة العلاقات — شو بيركب عليه وشو بدائله» ببطاقة المنتج */
  const id = await pg.evaluate(() => String((allProducts.find(p => !p._is_offer) || {}).id || ''));
  await pg.evaluate(i => openProductDetail(i), id); await pg.waitForTimeout(1200);
  const btn = await pg.$('[data-relnet-open]'); ok(!!btn && /شبكة العلاقات — شو بيركب عليه وشو بدائله/.test(await btn.textContent()), 'بطاقة المنتج فيها «شبكة العلاقات — شو بيركب عليه وشو بدائله»');
  if (btn) { await pg.click('[data-relnet-open]'); await pg.waitForTimeout(2500); ok(await pg.evaluate(() => !!window.GMTRelNet || !!document.querySelector('.gmt-modal-ov, [id*="relnet"]')), 'كبسة «شبكة العلاقات» بتفتح الشبكة'); }
  ok(!errs.filter(e => !/Failed to load resource/.test(e)).length, 'بلا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/Failed to load/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 500)); process.exit(2); });
