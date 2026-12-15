const H = require('./h.js');
let fails = 0, pass = 0;
const ok = (condition, message) => { console.log((condition ? '  ✔ ' : '  ✘ ') + message); if (condition) pass++; else fails++; };
(async () => {
  await H.seed();
  const [invZero] = await H.call('/rest/v1/products', [
    { name: 'X03 مصدر صفر', barcode: 'X03-LINK', haleb: 0, daraa: 0, image_url: 'https://example.invalid/x03.jpg' }
  ]);
  // S4 مربوط بمنتج جردٍ صفريّ آخر (لا المصدر): رصيده المشتقّ صفر فيُخفى؛ أمّا المرتبط بالمصدر نفسه (inv_id) فيبقى ظاهراً عمداً في bridge.html
  const [invOther] = await H.call('/rest/v1/products', [
    { name: 'X03 جرد صفر آخر', barcode: 'X03-OTHER', haleb: 0, daraa: 0 }
  ]);
  await H.call('/rest/v1/gmt_store', [{ id: 1, categories: [], products: [
    { id: 'S1', name: 'X03 متجر صفر', barcode: 'X03-S1', stock: 0, images: ['https://example.invalid/s1.jpg'] },
    { id: 'S2', name: 'X03 متجر متوفر', barcode: 'X03-S2', stock: 5, images: ['https://example.invalid/s2.jpg'] },
    { id: 'S3', name: 'X03 خيارات غير معروفة', barcode: 'X03-S3', stock: 0, options: [{ name: 'لون', values: [{ name: 'أحمر' }] }], images: [] },
    { id: 'S4', name: 'X03 مربوط بمخزون صفر', barcode: 'X03-S4', inv_id: invOther.id, stock: 8, images: [] },
    { id: 'S5', name: 'X03 الرابط الحالي', barcode: 'X03-LINK', stock: 0, images: [] }
  ] }]);
  const { browser, pg, errs } = await H.open('bridge.html', { w: 390, h: 844, mobile: true, wait: 6500 });
  await pg.waitForFunction(() => Array.isArray(invProds) && invProds.some(p => p.name === 'X03 مصدر صفر') && Array.isArray(storeProds) && storeProds.some(p => p.id === 'S1'), null, { timeout: 10000 });
  await pg.evaluate(id => openLinkModal(id), invZero.id);
  const first = await pg.evaluate(() => ({
    wrap: getComputedStyle(document.getElementById('ml-hide0-wrap')).display,
    checked: document.getElementById('ml-hide0').checked,
    names: [...document.querySelectorAll('#ml-list .match-item')].map(x => x.innerText),
    hidden: document.getElementById('ml-hide0-n').textContent,
    img: (() => { const x = document.querySelector('#ml-list .match-item img'); return x && { w: x.getAttribute('width'), h: x.getAttribute('height'), loading: x.loading, decoding: x.decoding }; })(),
    infoImg: (() => { const x = document.querySelector('#ml-src-info img'); return x && { w: x.getAttribute('width'), h: x.getAttribute('height'), loading: x.loading, decoding: x.decoding }; })()
  }));
  ok(first.wrap !== 'none' && first.checked, 'مفتاح إخفاء المنتجات الصفريّة ظاهر ومفعّل افتراضياً عند الربط من الجرد');
  ok(first.names.some(x => x.includes('X03 متجر متوفر')) && first.names.some(x => x.includes('X03 خيارات غير معروفة')) && first.names.some(x => x.includes('X03 الرابط الحالي')) && !first.names.some(x => x.includes('X03 متجر صفر')) && !first.names.some(x => x.includes('X03 مربوط بمخزون صفر')), 'إخفاء الرصيد صفر مع إبقاء الرصيد المجهول والمنتج المرتبط الحالي ظاهراً');
  ok(first.hidden === 'مخفي 2', 'عداد الإخفاء يحصي المنتجات الصفريّة المخفية');
  ok(first.img && first.img.w === '56' && first.img.h === '56' && first.img.loading === 'lazy' && first.img.decoding === 'async', 'صور نتائج المطابقة 56×56 مع lazy/async');
  ok(first.infoImg && first.infoImg.w === '72' && first.infoImg.h === '72' && first.infoImg.loading === 'lazy' && first.infoImg.decoding === 'async', 'صورة معلومات المنتج المصدر 72×72 مع lazy/async');
  await pg.uncheck('#ml-hide0');
  const unchecked = await pg.evaluate(() => ({ names: [...document.querySelectorAll('#ml-list .match-item')].map(x => x.innerText), hidden: document.getElementById('ml-hide0-n').textContent }));
  ok(unchecked.names.some(x => x.includes('X03 متجر صفر')) && unchecked.names.some(x => x.includes('X03 مربوط بمخزون صفر')) && unchecked.hidden === 'مخفي 0', 'إيقاف المفتاح يعيد عرض المنتجات المخفية');
  await pg.evaluate(() => openLinkFromStore('S2'));
  const opposite = await pg.evaluate(() => getComputedStyle(document.getElementById('ml-hide0-wrap')).display);
  ok(opposite === 'none', 'مفتاح الإخفاء لا يظهر عند البحث من المتجر إلى الجرد');
  const realErrors = errs.filter(x => !/Failed to load resource|status of (400|401|404|406)/.test(x));
  ok(!realErrors.length, 'نافذة الربط لا تسجّل أخطاء JavaScript: ' + JSON.stringify(realErrors.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(error => { console.error(error); process.exit(2); });
