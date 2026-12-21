// (seq A1428 «العرض الجديد … لازم يطلع كاول عرض مو كاخر عرض · وصوره البوستر ما بتظهر من الخارج»)
// الباقات جاية الأحدث أوّلاً وكلّ وحدة كانت بتنحطّ بأوّل الصفّ ⇒ الأحدث صار آخر وحدة. + البطاقة بتطلب المصغّرة الموجودة.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const B = H.BASE, NEWP = B + 'img/p/s/pkg_poster_3ff69570_b.jpg', OLDP = B + 'img/p/s/pkg_content_creator_2026-11-14.jpg';
const st = { categories: [{ id: 'c_bundles', name: 'باقات وعروض', order: 0 }, { id: 'c0', name: 'قسم', order: 1 }], banners: [], offers: [], branches: [],
  products: [{ id: 'x1', name: 'منتج', price: 10, category_id: 'c_bundles', images: [B + 'img/p/lens_f7ca8222-9a32-4975-babd-6317bd587ddf_1793191484385.png'] }] };
const VISITOR = `try{ localStorage.clear(); localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now())); }catch(e){}`;
const items = JSON.stringify([{ id: 'a', name: 'Led 660 pro', qty: 1, price: 77.4 }, { id: 'b', name: 'Stand 205 cm ستاند', qty: 2, price: 10 }]);
(async () => {
  await H.seed(); await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-11-14T10:00:00Z', ...st }]);
  await H.call('/rest/v1/gmt_offers', [
    { name: 'باقة قديمة', offer_type: 'bundle', offer_price: 80, original_price: 97.4, is_active: true, targets: { store: true, cats: ['c_bundles'] }, image_url: OLDP, images: [OLDP], products: items, created_at: '2026-10-01T10:00:00Z' },
    { name: 'باقة وسط', offer_type: 'bundle', offer_price: 81, original_price: 97.4, is_active: true, targets: { store: true, cats: ['c_bundles'] }, image_url: OLDP, images: [OLDP], products: items, created_at: '2026-11-17T10:00:00Z' },
    { name: 'باقة جديدة', offer_type: 'bundle', offer_price: 82, original_price: 97.4, is_active: true, targets: { store: true, cats: ['c_bundles'] }, image_url: NEWP, images: [NEWP], products: items, created_at: '2026-12-07T17:00:00Z' }]);
  const o = await H.open('logo.jpg', { init: VISITOR, w: 390, h: 844, mobile: true, wait: 0 });
  await o.ctx.route(/home\.json/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(st) }));
  await o.pg.goto(B + 'store.html', { waitUntil: 'domcontentloaded' }); await o.pg.waitForTimeout(6500);
  const r = await o.pg.evaluate(async () => {
    const sec = document.querySelector('[data-category-section="c_bundles"]'); const row = sec && sec.querySelector('.flex.overflow-x-auto');
    const kids = row ? [...row.children].map(k => { const c = k.querySelector('[data-pkg]'); return c ? 'pkg:' + c.innerText.split('\n').find(t => /باقة/.test(t)) : 'prod'; }) : [];
    const im = row && row.querySelector('[data-pkg] img'); if (im) { im.scrollIntoView(); for (let i = 0; i < 30 && !(im.complete && im.naturalWidth); i++) await new Promise(r => setTimeout(r, 100)); }
    return { kids, src: im && im.getAttribute('src'), cur: im && im.currentSrc, ok: !!(im && im.complete && im.naturalWidth) };
  });
  ok(/جديدة/.test(r.kids[0] || '') && /وسط/.test(r.kids[1] || '') && /قديمة/.test(r.kids[2] || ''), '① الأحدث أوّل عرض بالصفّ (جديدة ⇐ وسط ⇐ قديمة): ' + r.kids.join(' · '));
  ok(r.kids[r.kids.length - 1] === 'prod', '② المنتجات العاديّة بتضلّ بعد الباقات');
  ok(r.ok && /\/img\/t\/s\/pkg_poster_3ff69570_b\.webp$/.test(r.src) && /img\/t\//.test(r.cur || ''), '③ صورة البوستر بتطلع من برّا من المصغّرة (بلا 404 ثمّ إعادة): ' + r.src);
  const real = o.errs.filter(e => !/status of (400|401|404|406)|Failed to load resource|favicon|AudioContext/.test(e));
  ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
