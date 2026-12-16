// (A1916 «كلّ مكان فيه منتج لازم ينعرض صورته») صفحة تتبّع الزبون: صور منتجات الطلب من items_json.image_url
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('track_order.html', { w: 390, h: 844, wait: 3000 });
  const r = await pg.evaluate(() => {
    renderProductImgs({ items_json: JSON.stringify([{ name: 'أ', image_url: 'https://example.com/a.jpg' }, { name: 'ب', image_url: '' }, { name: 'ج', image_url: 'javascript:alert(1)' }, { name: 'د', image_url: 'https://example.com/d.jpg' }]) });
    const a = [...document.querySelectorAll('#res-product-imgs img')].map(i => i.getAttribute('data-orig-src') || i.getAttribute('src'));
    renderProductImgs({ items_json: 'ليس JSON' });
    const b = document.querySelectorAll('#res-product-imgs img').length;
    renderProductImgs({ product: 'نصّ بلا بنود' });
    return { a, b, c: document.querySelectorAll('#res-product-imgs img').length };
  });
  ok(r.a.length === 2 && /a\.jpg/.test(r.a[0]) && /d\.jpg/.test(r.a[1]), 'صورتان فقط (https): ' + JSON.stringify(r.a));
  ok(r.b === 0 && r.c === 0, 'JSON تالف أو بلا بنود ⇒ ما في صور ولا خطأ');
  const real = errs.filter(x => !/Failed to load|status of/.test(x)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
