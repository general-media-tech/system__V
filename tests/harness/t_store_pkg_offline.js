// (🐞 seq A1431 «وين العروض اختفت من المتجر») طلب الباقات فشل مرّة (القاعدة ردّت 502) ⇒ store.packages = [] بلا إعادة ⇒ العروض بتختفي.
// هلّق: آخر نسخة ناجحة من الجهاز فوراً + إعادة بالخلفية · وترتيب targets.rank (الأصغر أوّل · بلا rank = 0 ⇐ الجديد فوق · الكاميرات 100 آخر شي).
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const B = H.BASE, IMG = B + 'img/p/s/pkg_content_creator_2026-11-14.jpg';
const st = { categories: [{ id: 'c_bundles', name: 'باقات وعروض', order: 0 }], banners: [], offers: [], branches: [], products: [] };
const ONCE = `try{ if(!sessionStorage.getItem('__c')){ localStorage.clear(); sessionStorage.setItem('__c','1'); } localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now())); }catch(e){}`;
const items = JSON.stringify([{ id: 'a', name: 'Led 660 pro', qty: 1, price: 77.4 }, { id: 'b', name: 'Stand 205 cm ستاند', qty: 2, price: 10 }]);
const mk = (name, created, rank) => ({ name, offer_type: 'bundle', offer_price: 80, original_price: 97.4, is_active: true,
  targets: Object.assign({ store: true, cats: ['c_bundles'] }, rank == null ? {} : { rank }), image_url: IMG, images: [IMG], products: items, created_at: created });
const names = pg => pg.evaluate(() => { const sec = document.querySelector('[data-category-section="c_bundles"]'); const row = sec && sec.querySelector('.flex.overflow-x-auto');
  return row ? [...row.querySelectorAll('[data-pkg]')].map(c => (c.innerText.split('\n').find(t => /باقة|عرض/.test(t)) || '').trim()) : []; });
(async () => {
  await H.seed(); await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-11-14T10:00:00Z', ...st }]);
  await H.call('/rest/v1/gmt_offers', [
    mk('باقة كاميرا', '2026-12-01T10:00:00Z', 100),
    mk('باقة إضاءة 500', '2026-11-14T10:00:00Z', 3),
    mk('باقة صناعة محتوى', '2026-10-01T10:00:00Z', 2),
    mk('باقة إضاءة جديدة', '2026-12-07T10:00:00Z', 1),
    mk('باقة بلا ترتيب', '2026-12-08T10:00:00Z', null)]);
  const o = await H.open('logo.jpg', { init: ONCE, w: 390, h: 844, mobile: true, wait: 0 });
  await o.ctx.route(/home\.json/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(st) }));

  /* ① تحميل عادي ⇒ الترتيب حسب rank + النسخة بتنحفظ بالجهاز */
  await o.pg.goto(B + 'store.html', { waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(6000);
  let n = await names(o.pg);
  ok(n.join('|') === 'باقة إضاءة جديدة|باقة إضاءة 500|باقة بلا ترتيب|باقة صناعة محتوى|باقة كاميرا', '① الترتيب: الإضاءة أولاً (seq 2105) ⇐ الباقي حسب rank ⇐ الكاميرا آخر شي: ' + n.join(' · '));
  ok(await o.pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('gmt_store_pkg_cache_v1')).p.length === 5; } catch (_) { return false; } }), '② آخر نسخة ناجحة انحفظت بالجهاز');

  /* ③ القاعدة بتردّ 502 مرّتين ⇒ العروض ما بتختفي (من الجهاز) · وبعد الإعادة بترجع من القاعدة */
  let bad = 2; await o.ctx.route(/gmt_offers/, r => { if (bad > 0) { bad--; return r.fulfill({ status: 502, body: 'Bad Gateway' }); } return r.fallback(); });
  await o.pg.goto(B + 'store.html', { waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(4500);
  n = await names(o.pg);
  ok(n.length === 5, '③ القاعدة 502 ⇒ العروض لسّا ظاهرة من آخر نسخة: ' + n.length);
  await o.pg.waitForTimeout(9000);
  ok(bad === 0 && (await names(o.pg)).length === 5, '④ إعادة المحاولة بالخلفية نجحت والعروض باقية');
  await o.browser.close();

  /* ⑤ جهاز جديد بلا نسخة + 502 مرّة ⇒ بعد الإعادة العروض بتطلع لحالها */
  const o2 = await H.open('logo.jpg', { init: ONCE, w: 390, h: 844, mobile: true, wait: 0 });
  await o2.ctx.route(/home\.json/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(st) }));
  let bad2 = 1; await o2.ctx.route(/gmt_offers/, r => { if (bad2 > 0) { bad2--; return r.fulfill({ status: 502, body: 'Bad Gateway' }); } return r.fallback(); });
  await o2.pg.goto(B + 'store.html', { waitUntil: 'domcontentloaded' }); await o2.pg.waitForTimeout(11000);
  ok((await names(o2.pg)).length === 5, '⑤ جهاز جديد + القاعدة علّقت ⇒ العروض بتطلع بعد الإعادة (مو صفّ فاضي للأبد)');
  const real = o.errs.concat(o2.errs).filter(e => !/status of (400|401|404|406|502)|Failed to load resource|favicon|AudioContext|تعذّر التحميل/.test(e));
  ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await o2.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
