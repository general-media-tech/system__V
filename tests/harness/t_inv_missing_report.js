const H = require('./h.js');
let fails = 0, pass = 0;
const ok = (condition, message) => { console.log((condition ? '  ✔ ' : '  ✘ ') + message); if (condition) pass++; else fails++; };
(async () => {
  await H.seed();
  const [A, B, Z] = await H.call('/rest/v1/products', [
    { name: 'X02 منتج مع صورة', barcode: 'X02-A', cost_price: 0, min_stock: 0, price: 0, haleb: 3, image_url: 'https://example.invalid/x02-a.jpg' },
    { name: 'X02 منتج بلا صورة', barcode: 'X02-B', cost_price: 0, min_stock: 0, price: 0, haleb: 1 },
    { name: 'X02 منتج ما إله عدد', barcode: 'X02-Z', cost_price: 0, min_stock: 0, price: 0, haleb: 0 }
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
  const sep = await pg.evaluate(id => { const has = () => !!document.querySelector('#gmt-missing [data-fill="' + id + '"]'), a = has(), n = Number(document.querySelector('#gmt-missing [data-g="cost"] [data-n]').textContent), rows = document.querySelectorAll('#gmt-missing [data-fill]').length; document.querySelector('#gmt-missing [data-zero]').click(); const b = has(); document.querySelector('#gmt-missing [data-zero]').click(); return { a, b, c: has(), eq: n === rows }; }, String(Z.id));
  ok(!sep.a && sep.b && !sep.c && sep.eq, 'اللي ما إله عدد برّا القائمة والعدّاد، وبيطلع لحاله بزرّ «لبعدين»: ' + JSON.stringify(sep));
  const before = await pg.locator('#gmt-missing [data-go]').count();
  await pg.click('#gmt-missing [data-table="cost"]');
  const state = await pg.evaluate(() => ({ closed: !document.getElementById('gmt-missing'), filter: window.invMissF, visible: filteredProducts.length }));
  ok(before > 0 && state.closed && state.filter === 'cost' && state.visible > 0, 'زر افتح بالجدول يغلق التقرير وينقل إلى فلتر النقص الصحيح');
  /* (A1844) التعبئة بمكانها + اقتراح الكلفة من فاتورة شراء واصلة — مو من تسوية ولا من فاتورة بالطريق */
  await H.call('/rest/v1/import_log', [
    { inv_number: 'PO-X02', supplier: 'مورّد', status: 'arrived', currency: 'USD', inv_date: '2026-01-05', items_snapshot: [{ id: A.id, unit_price: 15 }] },
    { inv_number: 'PO-X03', supplier: 'تسوية حلب', status: 'arrived', currency: 'USD', inv_date: '2026-02-05', items_snapshot: [{ id: A.id, unit_price: 99 }, { id: B.id, unit_price: 99 }] },
    { inv_number: 'PO-X04', supplier: 'مورّد', status: 'transit', currency: 'USD', inv_date: '2026-03-05', items_snapshot: [{ id: B.id, unit_price: 77 }] }]);
  await pg.evaluate(() => openMissingReport());
  await pg.click('#gmt-missing [data-g="cost"]');
  const rowA = `#gmt-missing [data-fill="${A.id}"]`, rowB = `#gmt-missing [data-fill="${B.id}"]`;
  await pg.waitForSelector(rowA + ' [data-fb]', { timeout: 8000 });
  ok((await pg.textContent(rowA + ' [data-fb]')).includes('$15 من فاتورة PO-X02'), 'الاقتراح من فاتورة الشراء الواصلة مو من التسوية الأحدث');
  ok(await pg.locator(rowB).count() === 1 && await pg.locator(rowB + ' [data-fb]').count() === 0, 'منتج كلفته من تسوية أو فاتورة بالطريق بس ⇐ بلا اقتراح');
  const n0 = Number(await pg.textContent('#gmt-missing [data-g="cost"] [data-n]'));
  await pg.click(rowA + ' [data-fb]'); await pg.waitForSelector(rowA, { state: 'detached' });
  const dbA = (await H.call('/rest/v1/products?id=eq.' + A.id, undefined, 'GET'))[0];
  ok(Number(dbA.cost_price) === 15 && Number(await pg.textContent('#gmt-missing [data-g="cost"] [data-n]')) === n0 - 1, 'ضغطة الاقتراح بتحفظ وبيطلع السطر وبينقص العدّاد');
  await H.call('/rest/v1/products?id=eq.' + B.id, { cost_price: 7 }, 'PATCH');
  await pg.fill(rowB + ' [data-fv]', '9'); await pg.click(rowB + ' [data-fs]'); await pg.waitForTimeout(700);
  ok(Number((await H.call('/rest/v1/products?id=eq.' + B.id, undefined, 'GET'))[0].cost_price) === 7, 'رقم انكتب من جهاز تاني ما بينكتب فوقه');
  await pg.click('#gmt-missing [data-g="price"]'); await pg.fill(rowA + ' [data-fv]', '10'); await pg.press(rowA + ' [data-fv]', 'Enter'); await pg.waitForTimeout(600);
  ok(Number((await H.call('/rest/v1/products?id=eq.' + A.id, undefined, 'GET'))[0].price) === 0, 'سعر تحت الكلفة ⇐ بيسأل قبل ما يحفظ');
  ok(await pg.evaluate(() => { const x = document.querySelector('#gmt-missing > div'); return x.scrollWidth <= x.clientWidth + 1; }), 'بلا تمرير بالعرض على الموبايل');
  const realErrors = errs.filter(x => !/Failed to load resource|status of (400|401|404|406)/.test(x));
  ok(!realErrors.length, 'تقرير النقص لا يسجّل أخطاء JavaScript: ' + JSON.stringify(realErrors.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(error => { console.error(error); process.exit(2); });
