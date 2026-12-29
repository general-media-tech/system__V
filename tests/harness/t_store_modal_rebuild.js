// (STO-F104 · seq 3098) رابط المنتج بيفتح حتى لو نافذة المنتج/الحاوية ناقصة من الصفحة · والسلّة المكتوبة ما بتنمحى
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_store', [{ id: 1, banners: [], categories: [{ id: 'c1', name: 'كاميرات' }], products: [{ id: 'p1', name: 'حقيبة', price: 40, images: ['logo.jpg'], category_ids: ['c1'] }] }]);
  const { browser, pg, errs } = await H.open('store.html#product=p1', { init: "try{localStorage.removeItem('gmt_session')}catch(e){}" });
  const st = () => pg.evaluate(() => { const ids = Array.from(document.querySelectorAll('#dynamic-modals-container [id], #app-sidebar')).map(x => x.id), m = document.getElementById('product-modal');
    return { open: !!m && m.classList.contains('active') && m.getBoundingClientRect().height > 100, name: (document.getElementById('product-modal-name') || {}).textContent, dup: ids.filter((x, i) => ids.indexOf(x) !== i) }; });
  const good = (s, m) => ok(s.open && s.name === 'حقيبة' && !s.dup.length, m + ' ' + JSON.stringify(s));
  await pg.waitForFunction(() => { const m = document.getElementById('product-modal'); return m && m.classList.contains('active'); }, null, { timeout: 15000 }).catch(() => {});
  good(await st(), '① الرابط المباشر بيفتح المنتج');
  const again = async (m, brk) => { await pg.evaluate(b => { closeModal('product-modal'); const g = document.getElementById('cust-name'); if (g) g.value = 'محفوظ'; new Function(b)(); location.hash = ''; window._deepLinkApplied = false; history.replaceState(null, '', '#product=p1'); _applyDeepLink(); }, brk); await pg.waitForTimeout(900); good(await st(), m); };
  await again('② نافذة المنتج ممسوحة ⇐ بتنبنى وبتفتح', "document.getElementById('product-modal').remove()");
  ok(await pg.evaluate(() => { const g = document.getElementById('cust-name'); return !g || g.value === 'محفوظ'; }), '② اللي كتبه الزبون بالسلّة ضلّ متل ما هو');
  await again('③ اسم المنتج لحاله ناقص', "document.getElementById('product-modal-name').remove()");
  await again('④ الحاوية كلّها ممسوحة', "document.getElementById('dynamic-modals-container').remove()");
  await pg.evaluate(() => { productModalAddToCart(); closeModal('product-modal'); renderCartItems(); openModal('cart-modal'); }); await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => store.cart.length === 1 && document.getElementById('cart-modal').classList.contains('active') && document.getElementById('cart-items').textContent.includes('حقيبة')), '④ بعد الترميم: إضافة للسلّة والسلّة بتفتح');
  const bad = errs.filter(e => !/favicon|404|Failed to load|net::|STO-F104/.test(e)); ok(!bad.length, 'بلا أخطاء JS ' + bad.slice(0, 2));
  await browser.close(); console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.stack); process.exit(1); });
