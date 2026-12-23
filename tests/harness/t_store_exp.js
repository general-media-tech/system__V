// (STO-F68..F74 · seq 2432) حالة التوفّر · العملة والبحث · المفضّلة وشوهد مؤخّراً · سطر الخدمة · الباركود للموظّف
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const G = "try{localStorage.setItem('gmt_intro_seen_build','x');localStorage.setItem('gmt_intro_vid_ts',String(Date.now()));}catch(e){}";
const SH = process.env.SHOT;
(async () => {
  await H.seed();
  const mk = await H.call('/rest/v1/products', [{ name: 'موجود', barcode: '7001001', price: 10, daraa: 3 }, { name: 'مقطوع', barcode: '7001002', price: 20 }, { name: 'فلتر 58', barcode: '7001003', price: 5, daraa: 2 }, { name: 'فلتر 67', barcode: '7001004', price: 5 }]);
  const [A, B, C, D] = mk, b = { images: ['logo.jpg'], category_id: 'c1', category_ids: ['c1'], description: 'وصف كافٍ للمنتج حتى يظهر للزبون في الواجهة', specs: [{ label: 'اللون', value: 'أسود' }] };
  await H.call('/rest/v1/gmt_store', { id: 1, updated_at: '2026-12-01T00:00:00Z', categories: [{ id: 'c1', name: 'قسم' }], products: [
    { ...b, id: 'p1', name: 'منتج موجود', price: 10, inv_id: A.id, barcode: '7001001', stock: 0 }, { ...b, id: 'p2', name: 'منتج مقطوع', price: 20, inv_id: B.id, barcode: '7001002', stock: 5 },
    { ...b, id: 'p3', name: 'فلتر بمقاسات', price: 5, inv_id: C.id, options: [{ type: 'المقاس', values: [{ name: '58', inv_id: C.id, barcode: '7001003' }, { name: '67', inv_id: D.id, barcode: '7001004' }] }] },
    { ...b, id: 'p4', name: 'منتج بلا ربط', price: 7, stock: 0 }] });
  for (const [w, h] of [[360, 740], [390, 844], [1366, 900]]) {
    const o = await H.open('store.html', { w, h, mobile: w < 500, wait: 5000, init: G }), pg = o.pg, z = n => pg.waitForTimeout(n); console.log('— ' + w);
    const top = await pg.evaluate(() => { const v = s => { const e = document.querySelector(s); return !!e && e.offsetHeight > 0; }; return { s: v('#store-top-search'), bar: v('#store-cur-bar'), fl: v('#store-cur'), over: document.documentElement.scrollWidth - innerWidth, codes: [...document.querySelectorAll('.pc')].filter(x => /7001/.test(x.innerText)).length, pc: document.querySelectorAll('.pc').length, hearts: document.querySelectorAll('.pc .gmt-heart').length, badge: /بالطلب/.test(document.getElementById('main-content').innerText), one: Math.round(document.getElementById('store-cur-bar').offsetHeight) }; });
    ok(!top.fl && top.over <= 0 && (w > 1000 ? !top.s && !top.bar : top.s && top.bar && top.one <= 60), 'بحث وعملة بمكان واحد بلا تمدّد: ' + JSON.stringify(top));
    ok(top.pc > 0 && !top.codes, 'البطاقات بلا باركود للزبون'); ok(!top.badge, 'ولا شارة مخزون على البطاقات (seq 1316)'); ok(top.hearts === top.pc, 'قلب على كلّ بطاقة');
    if (SH) await pg.screenshot({ path: SH + '/home' + w + '.png' });
    const st = async id => { await pg.evaluate(i => openProductModal(i), id); await z(700); const r = await pg.evaluate(() => ({ s: document.getElementById('pm-stock').dataset.s, t: document.getElementById('pm-stock').innerText, b: document.getElementById('product-modal-add-btn').innerText.trim(), code: document.getElementById('product-modal-code-wrap').offsetHeight })); return r; };
    const s1 = await st('p1'); ok(s1.s === 'in' && s1.b === 'إضافة للسلة' && !s1.code, 'الموجود: ' + JSON.stringify(s1)); if (SH) await pg.screenshot({ path: SH + '/in' + w + '.png' });
    const s2 = await st('p2'); ok(s2.s === 'order' && s2.b === 'اطلبه' && /بالطلب/.test(s2.t), 'المقطوع: ' + JSON.stringify(s2)); if (SH) await pg.screenshot({ path: SH + '/order' + w + '.png' });
    const s4 = await st('p4'); ok(s4.s === '' && s4.t === '' && s4.b === 'إضافة للسلة', 'بلا ربط بالجرد ⇒ ساكت: ' + JSON.stringify(s4));
    await st('p3'); const vr = await pg.evaluate(async () => { const g = t => [...document.querySelectorAll('#product-modal-variants button')].find(x => x.innerText.includes(t)), out = []; for (const t of ['67', '58']) { g(t).click(); await new Promise(r => setTimeout(r, 150)); out.push(document.getElementById('pm-stock').dataset.s); } return out; });
    ok(vr.join() === 'order,in', 'كلّ مقاس بحالته: ' + vr);
    ok(await pg.evaluate(() => document.querySelectorAll('#pm-serve button').length === 3 && document.getElementById('pm-serve').offsetHeight > 100), 'توصيل · دفع · كفالة بصفحة المنتج');
    await st('p2'); await pg.evaluate(() => document.getElementById('product-modal-add-btn').click()); await z(500);
    const cart = await pg.evaluate(() => { closeModal('product-modal'); renderCartItems(); openModal('cart-modal'); return { n: document.querySelectorAll('[data-cart-order]').length, q: store.cart.length }; }); ok(cart.n === 1 && cart.q === 1, 'السلّة بتكتب «متوفّر بالطلب» والطلب ماشي: ' + JSON.stringify(cart));
    await pg.evaluate(() => { closeModal('cart-modal'); document.querySelector('.pc .gmt-heart').click(); }); await z(300);
    const fv = await pg.evaluate(async () => { const act = !!document.querySelector('#product-modal.active'); await GMTFav.open(); await new Promise(r => setTimeout(r, 400)); const n = k => document.querySelectorAll('[data-fav-sec=' + k + '] [data-fav-row]').length; return { act, f: n('fav'), r: n('seen'), ls: JSON.parse(localStorage.getItem('gmt_fav')).length }; });
    ok(!fv.act && fv.f === 1 && fv.r === 4 && fv.ls === 1, 'المفضّلة وشوهد مؤخّراً (والقلب ما بيفتح المنتج): ' + JSON.stringify(fv)); if (SH) await pg.screenshot({ path: SH + '/fav' + w + '.png' });
    ok(!o.errs.filter(e => !/status of|Failed to load|favicon/.test(e)).length, 'بلا أخطاء JS ' + o.errs.slice(0, 2)); await o.browser.close();
  }
  const e = await H.open('store.html', { w: 390, h: 844, mobile: true, wait: 5000, init: H.STAFF_INIT + G }); const sc = await e.pg.evaluate(() => [...document.querySelectorAll('.pc')].filter(x => /7001/.test(x.innerText)).length); ok(sc > 0, 'الموظّف بيضلّ يشوف الباركود: ' + sc); await e.browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘', e.message.slice(0, 400)); process.exit(1); });
