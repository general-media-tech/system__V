// (STO-F42 · س1729) اسم فيه HTML بينعرض نصّ بكلّ واجهات المتجر · وروابط الصور الخطرة/الغريبة بتنقلب للصورة البديلة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const X = '<img src=x onerror="window.__xss=(window.__xss||0)+1">', L = H.BASE + 'logo.jpg';
const sp = w => [{ label: 'القدرة', value: w }, { label: 'CRI', value: '96' }, { label: 'التركيب', value: 'Bowens' }];
const P = i => ({ id: 'p' + i, name: 'منتج' + i + X, short_name: 'قصير' + i + X, barcode: '12' + i + X, price: 10 + i, stock: 3, category_id: 'c1', category_ids: ['c1'], images: [L], specs: sp(i + '0W'), description: 'وصف طويل كفاية للمنتج التجريبي رقم ' + i });
const st = { categories: [{ id: 'c1', name: 'قسم' + X, order: 1 }, { id: 'c_bundles', name: 'باقات', order: 2 }], banners: [{ id: 'b1', image: L, title: 'بانر' + X }], branches: [{ id: 'br1', province: 'حلب', name: X }],
  offers: [{ id: 'o1', title: 'عرض' + X, description: 'تفاصيل', image: 'javascript:alert(1)', images: ['javascript:alert(1)'], price: 5 }], products: [P(1), P(2), P(3)] };
(async () => {
  await H.seed(); await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-11-14T10:00:00Z', ...st }]);
  await H.call('/rest/v1/gmt_offers', { name: 'باقة' + X, offer_type: 'bundle', offer_price: 30, original_price: 50, is_active: true, targets: { site: true, store: true, cats: ['c_bundles'] }, image_url: L, images: [L], products: JSON.stringify([{ id: 'a', name: 'بند' + X, qty: 1, price: 30 }]) });
  const o = await H.open('store.html', { init: `try{localStorage.clear();localStorage.setItem('gmt_intro_seen_build','x');localStorage.setItem('gmt_intro_vid_ts',String(Date.now()))}catch(e){}`, w: 412, h: 860, mobile: true, wait: 6500 }), pg = o.pg;
  const bad = () => pg.evaluate(() => window.__xss || 0), has = (sel, t) => pg.evaluate(([s, t]) => [...document.querySelectorAll(s)].some(e => (e.innerText || e.textContent).includes(t + '<img')), [sel, t]);
  ok(await has('[data-container="products-area"]', 'قصير1') && !(await bad()), 'بطاقات المنتجات: الاسم نصّ');
  await pg.evaluate(() => { openModal('cart-modal'); const gov = document.getElementById('cust-gov'); gov.value = 'حلب'; onGovChange('حلب'); onBranchSelect('__others__'); }); await sleep(250);
  const br = await pg.evaluate(x => { const s = document.getElementById('cust-branch-select'); const o = [...(s ? s.options : [])].find(v => v.value === x); return o ? { value: o.value, text: o.textContent, imgs: o.querySelectorAll('img').length } : null; }, X);
  ok(!!br && br.value === X && br.text.includes(X) && br.imgs === 0 && !(await bad()), 'اسم الفرع المفخّخ: value والنصّ escaped ويظهر حرفياً بلا عنصر HTML');
  await pg.evaluate(() => closeModal('cart-modal'));
  ok(await has('[data-container="categories"]', 'قسم'), 'شريط الأقسام: الاسم نصّ');
  ok(await has('#main-banner-slider', 'بانر'), 'البانر: العنوان نصّ');
  await pg.evaluate(() => openCategoriesModal()); await sleep(400); ok(await has('#cats-modal-list', 'قسم') && !(await bad()), 'نافذة الأقسام');
  await pg.evaluate(() => performSearch('منتج1')); await sleep(600); ok(await has('#search-results-section', 'منتج1') && !(await bad()), 'نتائج البحث'); await pg.evaluate(() => showAllProducts());
  await pg.evaluate(() => openProductModal('p1')); await sleep(900); ok(await has('#product-modal', 'منتج1') && !(await bad()), 'صفحة المنتج والمقارنة والمشابهة');
  await pg.evaluate(() => { const o = store.offers[0] || { title: 'عرض' + '<img src=x onerror="window.__xss=9">', images: ['javascript:alert(1)'] }; openOfferDetail(o); }); await sleep(400);
  const od = await pg.evaluate(() => ({ t: document.getElementById('offer-detail-content').innerText, s: [...document.querySelectorAll('#offer-detail-content img')].map(i => i.getAttribute('src')) }));
  ok(/عرض<img/.test(od.t) && od.s.length && od.s.every(s => s === 'logo.jpg') && !(await bad()), 'تفاصيل العرض: العنوان نصّ والصورة الخطرة بديلة ' + od.s.join());
  await pg.evaluate(() => { store.packages.length && openPackageDetail(store.packages[0].id); }); await sleep(600); ok(await has('#package-modal', 'باقة') && !(await bad()), 'الباقة وبنودها');
  await pg.evaluate(x => { store.cart = [{ ...store.products[0], _cartId: 'k', qty: 1, selectedVariants: [{ name: 'لون' + x }] }]; renderCartItems(); }, X); await sleep(300); ok(await has('#cart-items', 'لون') && !(await bad()), 'السلّة والخيار');
  await pg.evaluate(x => showInvoice({ orderId: 'T1', name: 'زبون' + x, phone: '1' + x, address: 'عنوان' + x, notes: 'ملاحظة' + x, payment: 'cod', items: store.cart, subtotal: 1, total: 1 }), X); await sleep(400);
  const inv = await pg.evaluate(async () => { const f = document.getElementById('invoice-frame'); const d = f && f.contentDocument; return d ? { t: d.body.innerText, x: (f.contentWindow.__xss || 0) + d.querySelectorAll('img[onerror*="__xss"]').length } : null; });
  ok(inv && /زبون<img/.test(inv.t) && /عنوان<img/.test(inv.t) && !inv.x && !(await bad()), 'فاتورة الطلب (القالب المشترك) ');
  await pg.evaluate(x => { const T = GMTInvoiceTpl; window.GMTInvoiceTpl = null; showInvoice({ orderId: 'T1', name: 'زبون' + x, phone: '1' + x, address: 'عنوان' + x, notes: 'ملاحظة' + x, payment: 'cod', items: store.cart, subtotal: 1, total: 1 }); window.GMTInvoiceTpl = T; }, X); await sleep(400);
  ok(await has('#invoice-sheet', 'زبون') && await has('#invoice-sheet', 'عنوان') && await has('#invoice-sheet', 'ملاحظة') && !(await bad()), 'فاتورة الطلب (الاحتياطية)');
  const S = await pg.evaluate(() => { const f = u => safeImg(u); return { no: ['javascript:alert(1)', ' JavaScript:alert(1)', 'data:text/html,<b>x</b>', 'http://evil.test/x.jpg', 'https://evil.test/x.jpg', '//evil.test/x.jpg', 'https://evil-supabase.co.test/a.jpg', 'https://xsupabase.co/a.jpg', '', null].filter(u => f(u) !== 'logo.jpg'),
    yes: ['img/p/a.jpg', './img/a.jpg?v=2', 'https://x.supabase.co/storage/v1/object/public/a.jpg', 'https://general-media-tech.github.io/system__V/img/p/a.jpg?v=1'].filter(u => f(u) !== u), extra: ['https://i.ytimg.com/vi/x/hq.jpg', 'https://img.youtube.com/vi/x/hqdefault.jpg', 'https://youtube-nocookie.com/a.jpg'].filter(u => f(u) !== 'logo.jpg'), th: gmtThumbAttrs('https://evil.test/"onload="x') }; });
  ok(!S.no.length, 'عشر روابط خطرة/غريبة ⇒ كلّها بديلة ' + JSON.stringify(S.no)); ok(!S.yes.length, 'روابطنا المحدّدة (نسبي · الموقع · Supabase) بتمرّ متل ما هي ' + JSON.stringify(S.yes)); ok(!S.extra.length, 'مضيفات إضافية خارج القائمة المحددة مرفوضة ' + JSON.stringify(S.extra));
  ok(!/evil/.test(S.th) && await pg.evaluate(() => { const i = new Image(); i.dataset.orig = 'https://evil.test/a.jpg'; return !gmtImgRetry(i) && !i.src; }), 'المصغّرة وإعادة المحاولة ما بيرجعوا للرابط الخطر');
  const real = o.errs.filter(e => !/status of|Failed to load|favicon|AudioContext|ERR_/.test(e)); ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await o.browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
