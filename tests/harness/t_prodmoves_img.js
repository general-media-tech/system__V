const H = require('./h.js');
let fails = 0, pass = 0;
const ok = (condition, message) => { console.log((condition ? '  ✔ ' : '  ✘ ') + message); if (condition) pass++; else fails++; };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
(async () => {
  await H.seed();
  const [A, B] = await H.call('/rest/v1/products', [
    { name: 'X06 حركة بصورة', barcode: 'X06-A', image_url: 'https://example.invalid/x06-a.jpg', haleb: 1 },
    { name: 'X06 حركة بلا صورة', barcode: 'X06-B', haleb: 1 }
  ]);
  const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6500 });
  await pg.waitForFunction(() => !!window.GMTProdMoves && typeof GMTProdMoves.open === 'function', null, { timeout: 10000 });
  const methods = [];
  pg.on('request', request => { if (request.url().includes('/rest/v1/')) methods.push({ url: request.url(), method: request.method() }); });
  await pg.evaluate(id => GMTProdMoves.open(id, { name: 'X06 حركة بصورة' }), A.id);
  await pg.waitForSelector('#movement-modal'); await sleep(900);
  const first = await pg.locator('#movement-modal [data-pm-img]').evaluate(el => ({ src: el.getAttribute('src'), display: el.style.display, width: el.getAttribute('width'), height: el.getAttribute('height') }));
  ok(first.src && first.src.includes('x06-a.jpg') && first.display === 'block' && first.width === '48' && first.height === '48', 'صورة المنتج تُحمّل في ترويسة نافذة الحركة بعد طلب مستقل');
  await pg.evaluate(id => GMTProdMoves.open(id, { name: 'X06 حركة بلا صورة' }), B.id);
  await pg.waitForSelector('#movement-modal'); await sleep(900);
  const second = await pg.locator('#movement-modal [data-pm-img]').evaluate(el => ({ src: el.getAttribute('src'), display: el.style.display }));
  ok(second.display === 'none' && !second.src, 'المنتج بلا صورة يبقي عنصر الصورة مخفياً');
  ok(methods.length > 0 && methods.every(x => x.method === 'GET') && methods.some(x => /products\?id=eq\./.test(x.url) && /select=image_url/.test(x.url)), 'طلبات نافذة الحركة للقراءة فقط، وطلب الصورة GET منفصل');
  const realErrors = errs.filter(x => !/Failed to load resource|status of (400|401|404|406)/.test(x));
  ok(!realErrors.length, 'نافذة الحركة لا تسجّل أخطاء JavaScript: ' + JSON.stringify(realErrors.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(error => { console.error(error); process.exit(2); });
