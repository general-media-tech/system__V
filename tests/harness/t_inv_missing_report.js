const H = require('./h.js');
let fails = 0, pass = 0;
const ok = (condition, message) => { console.log((condition ? '  ✔ ' : '  ✘ ') + message); if (condition) pass++; else fails++; };
(async () => {
  await H.seed();
  const [A, B] = await H.call('/rest/v1/products', [
    { name: 'X02 منتج مع صورة', barcode: 'X02-A', cost_price: 0, min_stock: 0, price: 0, haleb: 3, image_url: 'https://example.invalid/x02-a.jpg' },
    { name: 'X02 منتج بلا صورة', barcode: 'X02-B', cost_price: 0, min_stock: 0, price: 0, haleb: 0 }
  ]);
  const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6500 });
  await pg.waitForFunction(() => Array.isArray(allProducts) && allProducts.some(p => p.name === 'X02 منتج مع صورة'), null, { timeout: 10000 });
  await pg.evaluate(() => openMissingReport());
  await pg.waitForSelector('#gmt-missing [data-g="cost"]');
  const groups = await pg.locator('#gmt-missing [data-g]').allTextContents();
  ok(groups.some(x => x.includes('بلا كلفة')) && groups.some(x => x.includes('بلا حدّ أدنى')), 'التقرير يعرض مجموعتي بلا كلفة وبلا حدّ أدنى للإدارة');
  await pg.click('#gmt-missing [data-g="cost"]');
  const image = await pg.locator('#gmt-missing img').first().evaluate(el => ({ w: el.getAttribute('width'), h: el.getAttribute('height'), lazy: el.loading, decoding: el.decoding }));
  ok(image.w === '40' && image.h === '40' && image.lazy === 'lazy' && image.decoding === 'async', 'كل صف في تقرير النقص يتضمن صورة مصغّرة 40×40 بتحميل كسول');
  const before = await pg.locator('#gmt-missing [data-go]').count();
  await pg.click('#gmt-missing [data-table="cost"]');
  const state = await pg.evaluate(() => ({ closed: !document.getElementById('gmt-missing'), filter: window.invMissF, visible: filteredProducts.length }));
  ok(before > 0 && state.closed && state.filter === 'cost' && state.visible > 0, 'زر افتح بالجدول يغلق التقرير وينقل إلى فلتر النقص الصحيح');
  const realErrors = errs.filter(x => !/Failed to load resource|status of (400|401|404|406)/.test(x));
  ok(!realErrors.length, 'تقرير النقص لا يسجّل أخطاء JavaScript: ' + JSON.stringify(realErrors.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(error => { console.error(error); process.exit(2); });
