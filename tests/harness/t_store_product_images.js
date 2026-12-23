// (STO-F44 · المالك ١٦ ك١ «كلّ مكان فيه منتج لازم ينعرض صورته») حارس: ٩ أسطح بالمتجر × مقاسين — كلّ منتج معه صورته، وبلا صورة ⇒ مربّع بديل
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; }; const sleep = ms => new Promise(r => setTimeout(r, ms));
const L = H.BASE + 'logo.jpg', sp = w => [{ label: 'القدرة', value: w }, { label: 'CRI', value: '96' }, { label: 'التركيب', value: 'Bowens' }];
const st = { categories: [{ id: 'c1', name: 'إضاءة', order: 1 }, { id: 'c_bundles', name: 'باقات', order: 2 }], banners: [], offers: [], branches: [], products: [1, 2, 3, 4].map(i => ({ id: 'p' + i, name: 'رأس إضاءة ' + i, price: 10 * i, stock: 2, category_id: 'c1', category_ids: ['c1'], images: i === 2 ? [] : [L], specs: sp(i + '0W') })) };
(async () => {
  await H.seed(); await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-11-14T10:00:00Z', ...st }]);
  await H.call('/rest/v1/gmt_offers', { name: 'باقة إضاءة', offer_type: 'bundle', offer_price: 30, original_price: 50, is_active: true, targets: { site: true, store: true, cats: ['c_bundles'] }, image_url: L, images: [L], products: JSON.stringify([{ id: 'p1', name: 'رأس إضاءة 1', qty: 1, price: 10 }, { id: 'p2', name: 'رأس إضاءة 2', qty: 1, price: 20 }]) });
  await Promise.all([[390, 844], [1366, 820]].map(async ([w, h]) => {
    const o = await H.open('store.html', { init: `try{localStorage.clear();localStorage.setItem('gmt_intro_seen_build','x');localStorage.setItem('gmt_intro_vid_ts',String(Date.now()));sessionStorage.setItem('gmt_admin_mode','1')}catch(e){}`, w, h, mobile: w < 500, wait: 6500 }), pg = o.pg;
    /* لكلّ عنصر منتج: صورة إلها src مسموح أو أيقونة البديل */
    const chk = (name, sel, min) => pg.evaluate(([sel]) => { window.__chk = s => [...document.querySelectorAll(s)].map(e => ({ t: (e.innerText || '').trim().slice(0, 20), ok: [...e.querySelectorAll('img')].some(i => i.getAttribute('src')) || !!e.querySelector('.ph-image') })); return window.__chk(sel); }, [sel]).then(r => ok(r.length >= min && r.every(x => x.ok), w + ' ' + name + ': ' + r.length + (r.every(x => x.ok) ? '' : ' ✘ ' + JSON.stringify(r.filter(x => !x.ok).slice(0, 2)))));
    await chk('شبكة المنتجات', 'section[data-category-section="c1"] .fade-in-up', 3); await chk('بطاقة الباقة', '[data-pkg]', 1);
    await pg.evaluate(() => performSearch('رأس')); await sleep(300); await chk('نتائج البحث', '[data-sr-id]', 3); await pg.evaluate(() => showAllProducts());
    await pg.evaluate(() => openProductModal('p1')); await sleep(900); await chk('صورة صفحة المنتج', '#pm-media', 1); await chk('قارن مع', '#pm-compare [data-cmp]', 1);
    await pg.evaluate(() => { document.getElementById('pm-compare').querySelector('[data-cmp]').click(); }); await sleep(200);
    await chk('منتجات مشابهة', '.similar-row > div', 2);
    await pg.evaluate(() => { closeModal('product-modal'); openPackageDetail(store.packages[0].id); }); await sleep(600); await chk('بنود الباقة', '#package-modal .pkg-rows > div', 2);
    ok(await pg.evaluate(() => { const d = document.createElement('div'); d.innerHTML = offerItemsHTML({ products: [{ id: 'p1', name: 'A' }, { id: 'p2', name: 'B' }] }, 0); return d.querySelectorAll('img').length === 1 && d.querySelectorAll('.ph-image').length === 1; }), w + ' بنود العرض: صورة + بديل');
    await pg.evaluate(() => { store.cart = store.products.slice(0, 3).map(p => ({ ...p, _cartId: p.id, qty: 1 })); renderCartItems(); }); await sleep(200); await chk('السلّة', '#cart-items > div', 3);
    await pg.evaluate(() => showInvoice({ orderId: 'T1', name: 'x', phone: '1', address: 'a', notes: '', payment: 'cod', items: store.cart, subtotal: 1, total: 1 })); await sleep(300);
    ok(await pg.evaluate(() => { const h = window.__storeInvoiceHTML || ''; return store.cart.every(i => h.includes(i.name)); }), w + ' فاتورة الطلب (قالب فاتورة المبيع المشترك): كلّ البنود');
    ok(await pg.evaluate(() => { const e = document.querySelector('#cart-items > div'); e.querySelectorAll('img,.ph-image').forEach(x => x.remove()); return window.__chk('#cart-items > div').some(x => !x.ok); }), w + ' الحارس بيكشف منتج انشالت صورته');
    const real = o.errs.filter(e => !/status of|Failed to load|favicon|AudioContext/.test(e)); ok(!real.length, w + ': لا أخطاء JS ' + real.slice(0, 2).join(' / ')); await o.browser.close();
  }));
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
