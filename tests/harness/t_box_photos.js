/* t_box_photos — (سجلّ 3255) صور العلب (image_meta.__box) بتبيّن بمعرض صور الجرد بس، مو بنقطة البيع ولا بالمتجر */
const { H, mkRunner, resetBase } = require('./_inv_adv_lib.js');
const T = mkRunner('t_box_photos'), ok = T.ok;
(async () => {
  await resetBase();
  const BOX = 'https://example.invalid/storage/v1/object/public/products-images/box/x-01.jpg';
  const P = { id: '11111111-1111-1111-1111-111111111111', name: 'منتج', image_url: 'https://example.invalid/a.jpg', images: ['https://example.invalid/a.jpg'] };
  const json = b => ({ status: 200, contentType: 'application/json', body: JSON.stringify(b) });
  for (const [page, want] of [['inventory.html', true], ['pos.html', false]]) {
    const { browser, pg } = await H.open(page, { init: H.ADMIN_INIT, wait: 4000 });
    let asked = 0; const writes = [];
    await pg.route(/rest\/v1\/products\?id=eq\.[^&]+&select=box/, r => { asked++; if (r.request().method() !== 'GET') writes.push(1); r.fulfill(json([{ box: [BOX] }])); });
    await pg.route(/rest\/v1\/gmt_store\?/, r => r.fulfill(json([{ products: [] }])));
    await pg.addScriptTag({ url: H.BASE + '/gmt-gallery.js?t=' + Date.now() }).catch(() => {});
    const u = await pg.evaluate(async p => { if (!window.GMTGallery) return null; return GMTGallery.imagesFor(p); }, P);
    ok(Array.isArray(u) && u[0] === P.image_url && u.includes(BOX) === want && !writes.length, page + ' ⇒ صورة العلبة ' + (want ? 'بتبيّن' : 'ما بتبيّن') + ': ' + JSON.stringify(u) + ' asked=' + asked);
    await browser.close();
  }
  T.done();
})();
