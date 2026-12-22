// (A1916 · المالك: «كلّ مكان فيه منتج لازم ينعرض صورته») منتجات داخل العرض/الباقة بالمتجر ⇐ كلّ بند بصورته (من الكتالوج بالمعرّف أو من حقل البند) · بلا صورة ⇒ مربّع بديل
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const prods = [{ id: 'p1', name: 'منتج بصورة كتالوج', price: 10, category_id: 'c0', images: ['https://example.com/p1.jpg'] }, { id: 'p2', name: 'منتج بلا صورة', price: 5, category_id: 'c0' }];
const st = { categories: [{ id: 'c0', name: 'قسم', order: 0 }], banners: [], offers: [], branches: [], products: prods };
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-11-14T10:00:00Z', ...st }]);
  const o = await H.open('logo.jpg', { init: `try{localStorage.clear();localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now()))}catch(e){}`, w: 412, h: 860, mobile: true, wait: 0 });
  await o.ctx.route(/home\.json/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(st) }));
  await o.pg.goto(H.BASE + 'store.html', { waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(4500);
  const h = await o.pg.evaluate(() => { const d = document.createElement('div'); d.innerHTML = offerItemsHTML({ products: [{ id: 'p1', name: 'A', qty: 1 }, { name: 'B', image_url: 'https://example.com/b.jpg', qty: 2 }, { id: 'p2', name: 'C' }] }, 0); return { imgs: [...d.querySelectorAll('img')].map(i => i.getAttribute('src')), rows: d.querySelectorAll('div[style*="display:flex"]').length, ph: d.querySelectorAll('.ph-image').length }; });
  ok(h.imgs.length === 2 && /p1\.jpg/.test(h.imgs[0]) && /b\.jpg/.test(h.imgs[1]), 'بند من الكتالوج بالمعرّف + بند بحقل image_url ⇒ صورتين: ' + JSON.stringify(h.imgs));
  ok(h.ph === 1, 'بند بلا صورة ⇒ مربّع بديل (مو نقطة)');
  const real = o.errs.filter(e => !/status of (400|401|404|406)|Failed to load resource|favicon|AudioContext/.test(e)); ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
