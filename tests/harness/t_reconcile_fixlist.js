const H = require('./h.js');
let fails = 0, pass = 0;
const ok = (condition, message) => { console.log((condition ? '  ✔ ' : '  ✘ ') + message); if (condition) pass++; else fails++; };
(async () => {
  await H.seed();
  const [A, B] = await H.call('/rest/v1/products', [
    { name: 'X05 صورة المطابقة', barcode: 'X05-A', image_url: 'https://example.invalid/x05-a.jpg', haleb: 4, daraa: 0 },
    { name: 'X05 مطابقة مكتملة', barcode: 'X05-B', haleb: 3, daraa: 0 }
  ]);
  await H.call('/rest/v1/stock_counts', [{ id: 85, branch_key: 'haleb', branch_name: 'حلب', counted_by: 'اختبار', created_at: '2026-12-01T10:00:00Z',
    details: { status: 'draft', items: [
      { id: A.id, name: A.name, counted_as: 'X05 بند مربوط بلا عدد', actual: null, system: 4, include: true, photos: [], pages: [] },
      { id: null, name: null, counted_as: 'X05 بند غير مربوط', actual: 1, system: null, include: true, photos: [], pages: [] },
      { id: B.id, name: B.name, counted_as: 'X05 بند مكتمل', actual: 3, system: 3, include: true, photos: [], pages: [] },
      { id: B.id, name: B.name, counted_as: 'X05 مستثنى مكتمل', actual: 3, system: 3, include: false, photos: [], pages: [] }
    ] } }]);
  const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 6500 });
  await pg.waitForFunction(() => !!window.GMTReconcile && !!window.GMTStock, null, { timeout: 10000 });
  await pg.evaluate(() => openReconcile());
  await pg.waitForSelector('#gmt-rc [data-ix]', { timeout: 10000 });
  const first = await pg.evaluate(() => ({
    option: !!document.querySelector('#gmt-rc [data-f] option[value="fix"]'),
    image: (() => { const r = [...document.querySelectorAll('#gmt-rc [data-ix]')].find(x => x.innerText.includes('X05 بند مربوط')); const im = r && r.querySelector('.pr img'); return im && { src: im.getAttribute('src'), width: im.getAttribute('width'), height: im.getAttribute('height'), loading: im.loading, decoding: im.decoding }; })(),
    chip: document.querySelector('#gmt-rc [data-fix-filter]')?.textContent || '',
    before: document.querySelectorAll('#gmt-rc [data-ix]').length
  }));
  ok(first.option, 'قائمة المطابقة تتضمن فلتر يحتاج إصلاح');
  ok(first.image && first.image.src.includes('x05-a.jpg') && first.image.width === '44' && first.image.height === '44' && first.image.loading === 'lazy' && first.image.decoding === 'async', 'صورة المنتج تظهر في خلية اسم المنتج 44×44 عند توفرها');
  ok(first.chip.includes('يحتاج إصلاح 2'), 'ملخص التسوية يعرض عدد البنود غير المربوطة أو بلا عدد ويستبعد المستثنى');
  await pg.click('#gmt-rc [data-fix-filter]');
  const after = await pg.evaluate(() => ({ value: document.querySelector('#gmt-rc [data-f]').value, rows: [...document.querySelectorAll('#gmt-rc [data-ix]')].map(x => x.innerText) }));
  ok(after.value === 'fix' && after.rows.length === 2 && after.rows.some(x => x.includes('X05 بند مربوط')) && after.rows.some(x => x.includes('X05 بند غير مربوط')), 'زر ملخص يحتاج إصلاح يفعّل الفلتر ويعرض البندين المعنيين فقط');
  const realErrors = errs.filter(x => !/Failed to load resource|status of (400|401|404|406)/.test(x));
  ok(!realErrors.length, 'مطابقة الجرد لا تسجّل أخطاء JavaScript: ' + JSON.stringify(realErrors.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(error => { console.error(error); process.exit(2); });
