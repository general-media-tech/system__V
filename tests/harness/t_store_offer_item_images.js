// (A1916 · المالك: «كلّ مكان فيه منتج لازم ينعرض صورته») حارس صارم لبنود العرض: كل اسم منتج يقابله img حقيقي محمّل، بما فيه المنتج بلا صورة أصلية.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+nmT8AAAAASUVORK5CYII=', 'base64');
const L = H.BASE + 'img/p/a.jpg';
const prods = [{ id: 'p1', name: 'منتج بصورة كتالوج', price: 10, category_id: 'c0', images: [L] }, { id: 'p2', name: 'منتج بلا صورة', price: 5, category_id: 'c0', images: [] }];
const st = { categories: [{ id: 'c0', name: 'قسم', order: 0 }], banners: [], offers: [], branches: [], products: prods };
(async () => {
  await H.seed(); await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-11-14T10:00:00Z', ...st }]);
  const o = await H.open('logo.jpg', { init: `try{localStorage.clear();localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now()))}catch(e){}`, w: 412, h: 860, mobile: true, wait: 0 });
  for (const path of ['**/logo.jpg', '**/img/p/a.jpg']) await o.ctx.route(path, route => route.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
  await o.ctx.route(/home\.json/, route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(st) }));
  await o.pg.goto(H.BASE + 'store.html', { waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(4500);
  const h = await o.pg.evaluate(async () => {
    const d = document.createElement('div'); d.id = 'offer-image-only-probe';
    d.innerHTML = offerItemsHTML({ products: [{ id: 'p1', name: 'A', qty: 1 }, { name: 'B', image_url: 'logo.jpg', qty: 2 }, { id: 'p2', name: 'C', qty: 1 }] }, 0);
    document.body.appendChild(d);
    const rows = [...d.querySelectorAll('div[style*="display:flex"]')];
    const data = [];
    for (const r of rows) {
      const imgs = [...r.querySelectorAll('img')]; imgs.forEach(i => { i.loading = 'eager'; });
      await Promise.all(imgs.map(i => i.decode ? i.decode().catch(() => {}) : Promise.resolve()));
      data.push({ text: r.innerText.trim(), src: imgs.map(i => i.getAttribute('src')), loaded: imgs.length > 0 && imgs.every(i => !!i.getAttribute('src') && i.naturalWidth > 0), icon: !!r.querySelector('.ph-image') });
    }
    return { rows: data, count: data.length };
  });
  ok(h.count === 3 && h.rows.every(x => x.loaded && !x.icon), 'كل بند من البنود الثلاثة له img محمّل ولا يعتمد على أيقونة: ' + JSON.stringify(h.rows));
  const real = o.errs.filter(e => !/status of (400|401|404|406)|Failed to load resource|favicon|AudioContext/.test(e)); ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await o.browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
