// (CAT-F09 · المالك B1467) «شنطة كتف S/M/L — منتج واحد بـ٣ مقاسات»: كلّ مقاس منتج جرد لحاله (سعر · باركود · كمّية) وخيار بمنتج متجر واحد
// ① «📏 مقاس جديد» من صفحة المنتج ⇒ منتج جرد + خيار · ② الزبون بيختار L ⇒ الطلب برقم L وباركوده وسعره (كان ينزل برقم الصغير) · ③ السلّة السريعة بتطلب المقاس · ④ مخزون كلّ مقاس لحاله
const H = require('./h.js');
let pass = 0, fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dump = () => H.call('/__dump', undefined, 'GET');
const store = () => H.call('/rest/v1/gmt_store?id=eq.1&select=*', undefined, 'GET').then(r => r[0]);
const GUEST = `try{ localStorage.removeItem('gmt_session'); localStorage.removeItem('gmt_cart'); localStorage.setItem('gmt_notif_prompted','1'); }catch(e){}`;
(async () => {
  const { prods } = await H.seed(), S = '11111111-1111-4111-8111-111111111111', L = '22222222-2222-4222-8222-222222222222';
  await H.call('/rest/v1/products', [
    { id: S, name: 'حقيبة تجربة كتف سمول', barcode: 'BAG-S', price: 20, haleb: 4, daraa: 0, group_name: 'حقائب', category: 'إكسسوارات الكاميرا › حقائب الكاميرا', brand: 'X', store_url: 'store.html#product=s_bag', specs: { 'الأبعاد': 'أ' } },
    { id: L, name: 'حقيبة تجربة كتف لارج', barcode: 'BAG-L', price: 30, haleb: 2, daraa: 0, group_name: 'حقائب', store_url: 'store.html#product=s_bag' }]);
  await H.call('/rest/v1/gmt_store', [{ id: 1, updated_at: '2026-10-17T21:08:21.137229+00:00', categories: [{ id: 'c1', name: 'حقائب' }], banners: [], products: [
    { id: 's_bag', name: 'حقيبة كتف للكاميرا', price: 20, stock: 9, inv_id: S, barcode: 'BAG-S', category_ids: ['c1'], images: [], options: [{ type: 'المقاس', affectsPrice: true, values: [{ name: 'سمول', price: 20, inv_id: S, barcode: 'BAG-S' }, { name: 'لارج', price: 30, inv_id: L, barcode: 'BAG-L', image: 'https://img.example/L.png' }] }] }] }]);
  /* ① */
  for (const W of [390, 1366]) {
    const o = await H.open('inventory.html', { init: H.ADMIN_INIT, w: W, h: 844, mobile: W < 500, wait: 5000 }), { pg } = o;
    await pg.evaluate(id => invOpenFullEdit(id), S); await pg.waitForSelector('#gmt-pe [data-pe-optnew]', { timeout: 12000 }).catch(() => {});
    await pg.evaluate(() => document.querySelector('#gmt-pe [data-pe-optnew]').click());
    const v = W === 390 ? 'ميديوم' : 'اكس لارج';
    const nm = await pg.evaluate(v => { const i = document.querySelector('#gmt-pe [data-pn-v]'); i.value = v; i.dispatchEvent(new Event('input')); return document.querySelector('#gmt-pe [data-pn-n]').value; }, v);
    ok(nm === 'حقيبة تجربة كتف ' + v, W + ': الاسم انبنى لحاله بلا «سمول»: ' + nm);
    ok(await pg.evaluate(() => { const b = document.querySelector('#gmt-pe [data-pe-newbox]').getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth + 1; }), W + ': النموذج جوّا الشاشة');
    if (W === 390) await pg.evaluate(() => { document.querySelector('#gmt-pe [data-pn-p]').value = '28'; });
    await pg.evaluate(() => document.querySelector('#gmt-pe [data-pn-go]').click()); await pg.waitForSelector('#gmt-pe [data-pn-form] [data-po-go]', { timeout: 9000 }).catch(() => {});
    await pg.evaluate(() => document.querySelector('#gmt-pe [data-pn-form] [data-po-go]').click()); await sleep(1800);
    const m = (await H.call('/rest/v1/products?name=eq.' + encodeURIComponent(nm) + '&select=*', undefined, 'GET'))[0] || {}, val = (await store()).products[0].options[0].values.find(x => x.name === v) || {};
    ok(m.id && Number(m.price) === (W === 390 ? 28 : 0) && m.barcode && m.group_name === 'حقائب' && !m.specs && !Number(m.haleb), W + ': منتج جرد مستقلّ (سعره ' + m.price + ' · باركوده · كمّية 0 · بلا قياسات منسوخة)');
    ok(String(val.inv_id) === String(m.id) && val.barcode === m.barcode && Number(val.price || 0) === Number(m.price), W + ': وصار خيار بنفس منتج المتجر');
    if (W === 390) { await pg.evaluate(() => { document.querySelector('#gmt-pe [data-pe-optnew]') && document.querySelector('#gmt-pe [data-pe-optnew]').click(); }); const e = await pg.evaluate(() => { const i = document.querySelector('#gmt-pe [data-pn-v]'); i.value = 'ميديوم'; i.dispatchEvent(new Event('input')); document.querySelector('#gmt-pe [data-pn-go]').click(); return document.querySelector('#gmt-pe').innerText; }); ok(/في منتج بنفس الاسم/.test(e), 'نفس المقاس مرّتين ⇒ رسالة'); }
    await o.browser.close();
  }
  /* ② ③ ④ */
  const { browser, pg, errs } = await H.open('store.html', { init: GUEST, w: 390, h: 844, wait: 6500 });
  await pg.evaluate(() => _quickAddToCart(store.products.find(p => p.id === 's_bag'))); await sleep(700);
  ok(await pg.evaluate(() => store.cart.length === 0 && !document.getElementById('product-modal').classList.contains('hidden')), 'السلّة السريعة ⇒ بتفتح المنتج ليختار المقاس');
  await pg.evaluate(() => { [...document.querySelectorAll('#product-modal-variants button')].find(x => /لارج/.test(x.textContent) && !/اكس/.test(x.textContent)).click(); }); await sleep(200);
  await pg.evaluate(() => { for (let i = 0; i < 6; i++) productModalChangeQty(1); });
  ok(await pg.evaluate(() => _pmQty) === 2, 'الكمّية محدودة بمخزون اللارج (٢) مو بمجموع المنتج'); await pg.evaluate(() => productModalAddToCart()); await sleep(300);
  await pg.evaluate(() => submitOrder('زبون لارج', '0933000222', 'حلب', '', 'cod')); await sleep(2500);
  const od = ((await dump()).gmt_orders || []).find(x => x.name === 'زبون لارج'), it = od ? JSON.parse(od.items_json || '[]') : [];
  ok(it.length === 1 && it[0].product_id === L && it[0].barcode === 'BAG-L' && Number(it[0].price) === 30 && it[0].qty === 2, 'الطلب برقم اللارج وباركوده وسعره: ' + JSON.stringify(it));
  ok(it[0] && /لارج/.test(it[0].name) && /L\.png/.test(it[0].image_url), 'واسمه مع المقاس وصورته');
  const bad = errs.filter(x => !/Failed to load resource|status of/.test(x)); ok(!bad.length, 'بلا أخطاء: ' + bad.slice(0, 2).join('|'));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
