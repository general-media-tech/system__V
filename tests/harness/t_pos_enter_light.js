// (POS-F58 · seq 3120 «تعليق نقطة البيع») الدخول وصور المنتجات محفوظة عالجهاز: دفعة أولى صغيرة · صور كسولة · وبالآخر كلّ المنتجات مرسومة وبمكانها
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/products', Array.from({ length: 400 }, (_, i) => ({ name: 'منتج ' + i, barcode: 'EL' + i, price: 5 + i, daraa: 3, haleb: 1, group_name: 'مجموعة ' + (i % 9), image_url: H.BASE + '/logo.jpg?i=' + i })));
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 6000 });
  await pg.evaluate(async () => { const b = await (await fetch('logo.jpg')).blob(); for (const p of allProducts) if (p.image_url) await saveImageBlob(p.image_url, b); await _allImageBlobs(); });
  await pg.addInitScript(() => { window.__first = 0; document.addEventListener('DOMContentLoaded', () => { const g = document.getElementById('prodsGrid'); if (g) new MutationObserver(() => { const n = g.querySelectorAll('.prod-card').length; if (n && !window.__first) window.__first = n; }).observe(g, { childList: true }); }); });
  await pg.reload(); await pg.waitForFunction(() => document.querySelectorAll('#prodsGrid .prod-card').length > 400, null, { timeout: 20000 }).catch(() => {});
  const r = await pg.evaluate(() => { const c = [...document.querySelectorAll('#prodsGrid .prod-card')], im = c.map(x => x.querySelector('.prod-icon img')).filter(Boolean); return { first: window.__first, n: c.length, want: document.getElementById('prodsGrid')._posIds.length, im: im.length, lazy: im.every(i => i.loading === 'lazy'), blob: im.filter(i => /^blob:/.test(i.src)).length }; });
  ok(r.first > 0 && r.first <= 90, 'الدفعة الأولى صغيرة ' + JSON.stringify(r));
  ok(r.n === r.want && r.n >= 400, 'وبالآخر كلّ المنتجات مرسومة'); ok(r.im >= 400 && r.lazy && r.blob >= 400, 'الصور من ذاكرة الجهاز وبتنفكّ لمّا تقرب بس');
  await pg.evaluate(() => document.querySelectorAll('#prodsGrid .prod-icon img')[5].scrollIntoView()); await pg.waitForTimeout(700);
  ok(await pg.evaluate(() => document.querySelectorAll('#prodsGrid .prod-icon img')[5].naturalWidth > 0), 'الصورة اللي بالشاشة بتبيّن');
  const real = errs.filter(x => !/status of|Failed to load resource|favicon|net::ERR/.test(x)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2));
  await browser.close(); console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.stack); process.exit(1); });
