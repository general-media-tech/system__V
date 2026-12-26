// (STO-F44a · المالك 16 ك1) حارس صور صارم: كل سطح يعرض بند منتج يجب أن يحتوي <img> حقيقياً؛ لا تُقبل أيقونة ph-image كبديل.
const H = require('./h.js');
let fails = 0, pass = 0;
const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+nmT8AAAAASUVORK5CYII=', 'base64');
const L = H.BASE + 'img/p/a.jpg';
const specs = [{ label: 'القدرة', value: '60W' }, { label: 'CRI', value: '96' }, { label: 'التركيب', value: 'Bowens' }];
const products = [
  { id: 'p1', name: 'رأس إضاءة بصورة', short_name: 'إضاءة بصورة', price: 10, stock: 2, category_id: 'c1', category_ids: ['c1'], images: [L], specs },
  { id: 'p2', name: 'رأس إضاءة بلا صورة', short_name: 'إضاءة بلا صورة', price: 20, stock: 2, category_id: 'c1', category_ids: ['c1'], images: [], specs }
];
const st = { categories: [{ id: 'c1', name: 'إضاءة', order: 1 }], banners: [], offers: [], branches: [], products };
const init = `try{localStorage.clear();localStorage.setItem('gmt_intro_seen_build','x');localStorage.setItem('gmt_intro_vid_ts',String(Date.now()));}catch(e){}`;
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-12-26T10:00:00Z', ...st }]);
  await H.call('/rest/v1/gmt_offers', { name: 'باقة الرأس', offer_type: 'bundle', offer_price: 25, original_price: 30, is_active: true, targets: { site: true, store: true, cats: ['c_bundles'] }, image_url: L, images: [L], products: JSON.stringify([{ id: 'p1', sid: 'p1', name: products[0].name, qty: 1, price: 10 }, { id: 'p2', sid: 'p2', name: products[1].name, qty: 1, price: 20 }]) });

  await Promise.all([[390, 844], [1366, 820]].map(async ([w, h]) => {
    // نفتح صفحة محلية أولاً كي نركّب اعتراضات صور محلية قبل store.html؛ لا شبكة ولا اعتماد على صورة خارجية.
    const o = await H.open('logo.jpg', { init, w, h, mobile: w < 500, wait: 0 });
    const pg = o.pg;
    for (const path of ['**/logo.jpg', '**/img/p/a.jpg', '**/img/t/a.webp']) {
      await o.ctx.route(path, route => route.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
    }
    await o.ctx.route(/home\.json/, route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(st) }));
    await pg.goto(H.BASE + 'store.html', { waitUntil: 'domcontentloaded' });
    await pg.waitForTimeout(6000);

    const chk = async (name, sel, min) => {
      const r = await pg.evaluate(async selector => {
        window.__imgSurface = async s => {
          const els = [...document.querySelectorAll(s)], rows = [];
          for (const e of els) {
            const imgs = [...e.querySelectorAll('img')];
            imgs.forEach(i => { i.loading = 'eager'; });
            await Promise.all(imgs.map(i => i.decode ? i.decode().catch(() => {}) : Promise.resolve()));
            rows.push({ name: (e.innerText || e.textContent || '').trim().slice(0, 40), count: imgs.length,
              ok: imgs.length > 0 && imgs.every(i => !!i.getAttribute('src') && i.naturalWidth > 0),
              sources: imgs.map(i => ({ src: i.getAttribute('src'), width: i.naturalWidth })) });
          }
          return rows;
        };
        return window.__imgSurface(selector);
      }, sel);
      const good = r.length >= min && r.every(x => x.ok);
      ok(good, `${w}px ${name}: ${r.length}/${min} عنصر؛ كل عنصر فيه img صالح؟ ${r.every(x => x.ok)}${good ? '' : ' · إخفاقات: ' + JSON.stringify(r.filter(x => !x.ok).slice(0, 3))}`);
      return r;
    };

    await chk('① شبكة المنتجات', 'section[data-category-section="c1"] .pc', 2);
    await chk('⑦ بطاقة الباقة', '[data-pkg]', 1);
    await pg.evaluate(() => performSearch('رأس إضاءة')); await sleep(600);
    await chk('③ نتائج البحث', '[data-sr-id]', 2);
    await pg.evaluate(() => showAllProducts()); await sleep(150);

    await pg.evaluate(() => openProductModal('p1')); await sleep(800);
    await chk('صفحة المنتج/وسيط الصورة', '#pm-media', 1);
    await chk('⑥ قائمة قارن مع', '#pm-compare [data-cmp]', 1);
    await pg.evaluate(() => { const b = document.querySelector('#pm-compare [data-cmp="p2"]'); if (b) b.click(); }); await sleep(150);
    await chk('⑥ ترويسة جدول المقارنة', '#pm-compare [data-cmp-table] thead th:nth-child(n+2)', 2);
    await chk('④ منتجات مشابهة', '#similar-products-wrap .similar-row > div', 1);

    // تهيئة نتائج الملحقات والطقم دون اتصال خارجي، بنفس معرفَي المنتجين المزروعين.
    await pg.evaluate(() => {
      const p1 = store.products.find(p => p.id === 'p1'), p2 = store.products.find(p => p.id === 'p2');
      window.GMTKit = { complements: () => [p2] };
      _renderComplements(p1);
      _kits = { p1: { ids: ['p1', 'p2'], sum: 30, offer: 25 } };
      _kitsP = Promise.resolve(_kits);
      _renderKitOffer(p1);
    });
    await sleep(300);
    await chk('⑤ يكمّل/الملحقات', '#pm-complete .pmc', 1);
    await chk('⑤ عرض الطقم', '#pm-kit .pk-it', 2);

    await pg.evaluate(() => { closeModal('product-modal'); openPackageDetail(store.packages[0].id); }); await sleep(500);
    await chk('⑦ بنود تفاصيل الباقة', '#package-content div[class*="py-2.5"][class*="border-b"]', 2);

    const offerRows = await pg.evaluate(() => {
      let d = document.getElementById('offer-image-probe'); if (d) d.remove();
      d = document.createElement('div'); d.id = 'offer-image-probe';
      d.innerHTML = offerItemsHTML({ products: [{ id: 'p1', name: 'رأس إضاءة بصورة' }, { id: 'p2', name: 'رأس إضاءة بلا صورة' }] }, 0);
      document.body.appendChild(d);
      return [...d.querySelectorAll('div[style*="display:flex"]')].map(e => ({ name: e.innerText.trim(), imgs: [...e.querySelectorAll('img')], ph: !!e.querySelector('.ph-image') }));
    });
    const offerRowsReady = await Promise.all(offerRows.map(async r => {
      await Promise.all(r.imgs.map(i => i.decode ? i.decode().catch(() => {}) : Promise.resolve()));
      return { name: r.name, count: r.imgs.length, ready: r.imgs.length > 0 && r.imgs.every(i => !!i.getAttribute('src') && i.naturalWidth > 0), src: r.imgs.map(i => i.getAttribute('src')) };
    }));
    ok(offerRowsReady.length === 2 && offerRowsReady.every(r => r.ready), `${w}px ⑧ بنود العرض: صورة فعلية محمّلة لكل بند، لا مجرّد src ${JSON.stringify(offerRowsReady)}`);

    await pg.evaluate(() => {
      store.cart = store.products.map(p => ({ ...p, _cartId: p.id, qty: 1 }));
      renderCartItems();
    }); await sleep(200);
    await chk('② السلّة', '#cart-items > div', 2);

    await pg.evaluate(() => showInvoice({ orderId: 'T1', name: 'زبون', phone: '1', address: 'عنوان', notes: '', payment: 'cod', items: store.cart, subtotal: 30, total: 30 })); await sleep(300);
    const inv = await pg.evaluate(() => {
      const html = window.__storeInvoiceHTML || (document.getElementById('invoice-sheet') || {}).innerHTML || '';
      const imgs = (html.match(/<img\b/gi) || []).length;
      return { names: ['رأس إضاءة بصورة', 'رأس إضاءة بلا صورة'].every(n => html.includes(n)), imgs, htmlLength: html.length };
    });
    ok(inv.names && inv.imgs >= 2, `${w}px ⑨ فاتورة الطلب: بندا المنتج وصورتان على الأقل (${JSON.stringify(inv)})`);

    // شاهد سلبي: إزالة صورة من بطاقة DOM ثم التأكد أن المدقّق يلتقط العنصر المخالف.
    const witness = await pg.evaluate(async () => {
      const e = document.querySelector('#cart-items > div'); if (!e) return false;
      const hadImage = !!e.querySelector('img');
      e.querySelectorAll('img,.ph-image').forEach(n => n.remove());
      const after = await window.__imgSurface('#cart-items > div');
      return hadImage && after.some(x => !x.ok);
    });
    ok(witness, `${w}px اختبار الحارس السلبي: حذف img من عنصر موجود يكشف الفشل`);

    const real = o.errs.filter(e => !/status of|Failed to load|favicon|AudioContext/.test(e));
    ok(!real.length, `${w}px: لا أخطاء JS غير متوقعة ${real.slice(0, 2).join(' / ')}`);
    await o.browser.close();
  }));
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
