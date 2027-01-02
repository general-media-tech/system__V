// صور المنتج الزيادة (من الجرد): طلب فشل (نت ضعيف أو ردّ غلط) ما بينحفظ ⇐ الفتحة الجاية بتجيبها · والناجح بينحفظ
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const INIT = `try{ localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_store_gate_off','1'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now())); }catch(e){}`;
const ID = '00000000-0000-4000-8000-000000000001';
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-11-13T10:00:00Z', categories: [{ id: 'a', name: 'كاميرات', order: 1 }], banners: [], offers: [], branches: [], products: [{ id: 'in', name: 'عدسة', price: 80, category_id: 'a', category_ids: ['a'], images: [], inv_id: ID }, { id: 'b', name: 'حامل', price: 20, category_id: 'a', category_ids: ['a'], images: [] }] }]);
  const o = await H.open('logo.jpg', { init: INIT, w: 390, h: 844, mobile: true, wait: 0 }), pg = o.pg; let n = 0, mode = 'net';
  await o.ctx.route(/\/products-images\/store\/home\.json/, r => r.fulfill({ status: 404, body: '' }));
  await o.ctx.route(/rest\/v1\/products\?select=id,image_url,images,store_url,barcode/, r => { n++; if (mode === 'net') return r.abort(); if (mode === '500') return r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"x"}' }); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id: ID, images: ['logo.jpg?a=1', 'logo.jpg?a=2'] }]) }); });
  await pg.goto(H.BASE + 'store.html', { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => typeof store !== 'undefined' && store.products.length > 1, null, { timeout: 20000 });
  const get = () => pg.evaluate(() => _pmInvImages(store.products.find(p => p.id === 'in')).then(a => a.length));
  ok(await get() === 0 && n === 1, 'انقطع النت ⇒ بلا صور زيادة وبلا خطأ'); mode = '500'; ok(await get() === 0 && n === 2, 'ما انحفظ الفشل: جرّب من جديد (وردّ غلط كمان ما بينحفظ)');
  mode = 'ok'; ok(await get() === 2 && n === 3, 'رجع النت ⇒ الصور بترجع بلا إعادة تحميل الصفحة'); ok(await get() === 2 && n === 3, 'والناجح محفوظ: ولا طلب زيادة');
  await pg.evaluate(() => openProductModal('in')); await pg.waitForTimeout(500); ok(await pg.evaluate(() => document.querySelectorAll('#product-modal-slides > div').length) >= 2, 'وبتبيّن بنافذة المنتج');
  const E = o.errs.filter(x => !/^console: Failed to load|404/.test(x)); ok(!E.length, 'بلا أخطاء ' + E.join('|').slice(0, 200));
  await o.browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
