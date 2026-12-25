// (LNS-F60) زرّ «دوّر عليها بالكاميرا» بنافذة المنتج ⇒ الكاميرا بتدوّر على باركود هالمنتج بس
const H = require('./h.js'); let f = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) f++; };
(async () => {
  await H.seed(); const P = await H.call('/rest/v1/products', [{ name: 'قطعة للتدوير', barcode: '6291041500213', maker_barcode: '4006381333931', price: 5, haleb: 1 }]);
  const o = await H.open('المنتجات.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 3500 }), pg = o.pg;
  await pg.evaluate(() => { window.__o = null; GMTScan.find = p => { window.__o = p; }; });
  await pg.getByText('قطعة للتدوير').first().click(); await pg.waitForSelector('[data-find-cam]', { timeout: 8000 }); await pg.getByText('دوّر عليها بالكاميرا', { exact: true }).click();
  const r = await pg.evaluate(() => window.__o && [window.__o.name, window.__o.barcode, window.__o.maker_barcode]);
  ok(r && r.join() === 'قطعة للتدوير,6291041500213,4006381333931', 'بيدوّر على المنتج المفتوح بباركودنا وباركود الشركة: ' + JSON.stringify(r));
  await o.browser.close(); console.log(f ? 'FAIL' : 'ALL PASS'); process.exit(f ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
