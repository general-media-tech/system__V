// (CAT-F18 · المالك seq 2721) «منتجات ناقصة»: التصنيف · الفلاتر · كتابة السعر والكلفة من نفس المحلّ
const H = require('./h.js'), G = require('../../gmt-missing.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  const full = { price: 9, cost_price: 5, image_url: 'x', specs: { a: 1 }, cat_main: 'الدرونات', barcode: '1' };
  const R = G.core([{ id: 1, name: 'a', ...full }, { id: 2, name: 'b', ...full, price: 0 }, { id: 3, name: 'c', ...full, specs: { __model: 'x' } }, { id: 4, name: 'd', ...full, cat_main: 'العدسات' }, { id: 5, name: 'e', ...full, image_url: '', images: '["y"]' }],
    { avg: [{ product_id: 1, buys: 2, last_cost: 4 }, { product_id: 2, buys: 1 }], purchases: [{ supplier: 'مورّد', items_snapshot: [{ id: 3, qty: 2 }] }, { supplier: 'تسوية جرد', items_snapshot: [{ id: 4, qty: 2 }] }], store: [{ inv_id: 1 }, { options: [{ values: [{ inv_id: 2 }, { inv_id: 3 }, { inv_id: 4 }, { inv_id: 5 }] }] }] });
  const m = i => R[i].miss.join();
  ok(m(0) === '' && m(1) === 'sale', 'كامل · بلا سعر بيع'); ok(m(2) === 'spec', 'مواصفات داخلية بس = بلا مواصفات · وسطر فاتورة بلا سعر = فاتورة موجودة');
  ok(m(3) === 'inv,compat', 'التسوية مو فاتورة شراء · عدسة بلا توافق'); ok(m(4) === 'inv', 'صورة بقائمة الصور = موجودة');
  ok(!G.core([{ id: 9, ...full }], {})[0].miss.length, 'ما انقرت الفواتير أو المتجر ⇐ ما بيدّعي إنّه ناقص');
  await H.seed();
  const P = await H.call('/rest/v1/products', [
    { name: 'شاحن تجربة ناقص', barcode: 'MS1', price: 0, cost_price: 0, haleb: 4, cat_main: 'ملحقات الهاتف', image_url: 'logo.jpg', specs: { a: 'b' } }, { name: 'لوح تجربة ناقص', barcode: 'MS2', price: 20, cost_price: 0, haleb: 0, cat_main: 'الإضاءة', image_url: 'logo.jpg', specs: { a: 'b' } }]);
  const { browser, pg, errs } = await H.open('مراجعة_الأسعار_والمشتريات.html?tab=ms', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 4000 });
  await pg.click('[data-tab="pr"]'); await pg.click('button:text-is("منتجات ناقصة")'); await pg.waitForTimeout(600);
  ok(await pg.evaluate(() => document.querySelector('[data-tab="ms"]').classList.contains('on')), 'زرّ «منتجات ناقصة» بيفتح التبويب');
  await pg.waitForSelector('[data-ms="' + P[0].id + '"],.ms-r', { timeout: 20000 });
  const ids = () => pg.evaluate(() => [...document.querySelectorAll('[data-ms]')].map(x => x.getAttribute('data-ms')));
  await pg.fill('#pane-ms input[type=search]', 'تجربة ناقص'); await pg.waitForTimeout(500);
  let L = await ids(); ok(L.length === 2 && L[0] === P[0].id, 'البحث بيلاقي التنين');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
  await pg.click('[data-ms-k="sale"]'); L = await ids(); ok(L.join() === P[0].id, '«بلا سعر بيع» ⇐ الشاحن بس');
  await pg.click('[data-ms-k="cost"]'); L = await ids(); ok(L.join() === P[0].id, 'مع «بلا سعر شراء» ⇐ الناقصه التنين');
  await pg.click('[data-ms-all]'); await pg.selectOption('[data-s=stock]', 'out'); L = await ids(); ok(L.join() === P[1].id, '«الخلصان بس»');
  await pg.selectOption('[data-s=stock]', ''); await pg.selectOption('[data-s=sec]', 'ملحقات الهاتف'); L = await ids(); ok(L.join() === P[0].id, 'فلتر القسم');
  const A = '[data-ms="' + P[0].id + '"] ';
  await pg.fill(A + '[data-ms-in=sale]', '12.5'); await pg.click(A + '[data-ms-save=sale]'); await pg.waitForTimeout(1500);
  await pg.fill(A + '[data-ms-in=cost]', '7'); await pg.press(A + '[data-ms-in=cost]', 'Enter'); await pg.waitForTimeout(1500);
  const d = await H.call('/__dump', undefined, 'GET'), p = d.products.find(x => x.id === P[0].id), q = d.products.find(x => x.id === P[1].id);
  ok(Number(p.price) === 12.5 && Number(p.cost_price) === 7, 'السعر والكلفة انحفظوا'); ok(Number(q.price) === 20 && !Number(q.cost_price), 'والمنتج التاني ما انلمس');
  ok(await pg.evaluate(a => { const t = (document.querySelector(a) || document.body).innerText; return !/بلا سعر/.test((document.querySelector(a + '.ms-t') || { innerText: '' }).innerText) && !!t; }, A), 'وراحت علامة «بلا سعر» فوراً');
  await pg.selectOption('[data-s=sec]', 'الإضاءة'); const B = '[data-ms="' + P[1].id + '"] '; await pg.fill(B + '[data-ms-in=cost]', '50'); await pg.click(B + '[data-ms-save=cost]'); await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => /خسارة/.test(document.body.innerText)), 'كلفة أكبر من البيع ⇐ بيسأل قبل الحفظ');
  const d2 = await H.call('/__dump', undefined, 'GET'); ok(!Number(d2.products.find(x => x.id === P[1].id).cost_price), 'وما بيحفظ لحاله');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'بلا طفح عالموبايل');
  const E = errs.filter(x => !/^console: Failed to load/.test(x)); ok(!E.length, 'بلا أخطاء ' + E.join('|').slice(0, 200));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS ${pass}`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
