const H = require('./h.js');
let fails = 0, pass = 0;
const ok = (condition, message) => { console.log((condition ? '  ✔ ' : '  ✘ ') + message); if (condition) pass++; else fails++; };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
(async () => {
  await H.seed();
  const rows = await H.call('/rest/v1/products', [
    { name: 'X01 كلفة مفقودة ومتوفر', barcode: 'X01-COST', cost_price: 0, min_stock: 2, price: 100, haleb: 2, image_url: 'https://example.invalid/x01.jpg' },
    { name: 'X01 حد أدنى مفقود وصفر', barcode: 'X01-MIN', cost_price: 15, min_stock: 0, price: 100, haleb: 0 },
    { name: 'X01 سعر مفقود ومتوفر', barcode: 'X01-PRICE', cost_price: 15, min_stock: 3, price: 0, haleb: 1 },
    { name: 'X01 كلها مفقودة وصفر', barcode: 'X01-ALL', cost_price: 0, min_stock: 0, price: 0, haleb: 0 }
  ]);
  const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 6500 });
  await pg.waitForFunction(() => Array.isArray(allProducts) && allProducts.some(p => p.name === 'X01 كلفة مفقودة ومتوفر'), null, { timeout: 10000 });
  const normalizedMin = await pg.evaluate(name => allProducts.find(p => p.name === name).min_stock, rows[1].name);
  ok(normalizedMin === 0, 'normalizeProduct يحتفظ بعمود min_stock وقيمته الصفرية');
  await pg.evaluate(() => invSetMiss('cost'));
  const cost = await pg.evaluate(() => ({ f: window.invMissF, n: filteredProducts.map(p => p.name), zeroLast: filteredProducts.length < 2 || filteredProducts.findIndex(p => getTotal(p) <= 0) >= filteredProducts.findIndex(p => getTotal(p) > 0) }));
  ok(cost.f === 'cost' && cost.n.includes(rows[0].name) && !cost.n.includes(rows[3].name), 'فلتر بلا كلفة: اللي إله عدد بس (seq 2794)');
  const later = await pg.evaluate(() => { const z = document.getElementById('inv-miss-zero'), c = Number(document.getElementById('inv-miss-count-cost').textContent), same = c === filteredProducts.length, vis = z.style.display !== 'none', n = Number(z.querySelector('.badge').textContent); z.click(); const l = filteredProducts.map(p => p.name), zero = filteredProducts.every(p => getTotal(p) <= 0); return { same, vis, n, l, zero }; });
  ok(later.same && later.vis && later.zero && later.n === later.l.length && later.l.includes(rows[3].name) && !later.l.includes(rows[0].name), 'العدّاد = القائمة · «ما إلها عدد — لبعدين» قائمة لحالها: ' + JSON.stringify({ same: later.same, n: later.n }));
  ok(cost.zeroLast, 'عند تفعيل فلتر النقص تبقى المنتجات ذات الكمية صفر في آخر القائمة');
  await pg.evaluate(() => invSetMiss('min'));
  const min = await pg.evaluate(() => filteredProducts.map(p => p.name));
  ok(!min.includes(rows[1].name) && !min.includes(rows[3].name) && !min.includes(rows[0].name) && await pg.evaluate(() => window.invMissZero === false && Number(document.querySelector('#inv-miss-zero .badge').textContent) >= 2), 'فلتر بلا حدّ أدنى يميّز قيمة الصفر عن الحدّ الموجب');
  await pg.evaluate(() => invSetMiss('price'));
  const price = await pg.evaluate(() => filteredProducts.map(p => p.name));
  ok(price.includes(rows[2].name) && !price.includes(rows[3].name) && !price.includes(rows[1].name), 'فلتر بلا سعر يعتمد على price ولا يتقاطع مع فلتر الكلفة');
  await pg.evaluate(() => { searchQuery = 'قيمة بحث قديمة'; document.getElementById('search-input').value = 'قيمة بحث قديمة'; currentFilter = 'zero'; invSetMiss('min'); });
  const reset = await pg.evaluate(() => ({ f: currentFilter, q: searchQuery, input: document.getElementById('search-input').value, toast: document.body.innerText.includes('فضّيت البحث لتشوف كلّ المنتجات الناقصة') }));
  ok(reset.f === 'all' && !reset.q && !reset.input && reset.toast, 'تشغيل فلتر النقص يصفّر البحث وفلتر نفذ ويعرض التنبيه');
  const { browser: staffBrowser, pg: staffPg } = await H.open('inventory.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
  const staff = await staffPg.evaluate(() => ({ display: getComputedStyle(document.querySelector('[data-miss="cost"]')).display, before: window.invMissF }));
  await staffPg.evaluate(() => invSetMiss('cost'));
  const staffAfter = await staffPg.evaluate(() => window.invMissF);
  ok(staff.display === 'none' && staffAfter === '', 'فلتر بلا كلفة مخفي ومحميّ عن الموظّف غير الإداري');
  const realErrors = errs.filter(x => !/Failed to load resource|status of (400|401|404|406)/.test(x));
  ok(!realErrors.length, 'صفحة الجرد لا تسجّل أخطاء JavaScript: ' + JSON.stringify(realErrors.slice(0, 2)));
  await browser.close(); await staffBrowser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(error => { console.error(error); process.exit(2); });
