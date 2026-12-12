// (seq B1624 · B1616 «الاوردرات لازم تضلّ شغّالة») القاعدة الرئيسية واقفة ⇒ طلب «الدفع عند الاستلام» ما بيضيع:
// ① الحفظ فشل بكلّ مكان ⇒ الطلب بصندوق صادر على الجهاز + الزبون بيكمّل بالواتساب + السلّة بتفضى
// ② رجعت القاعدة ⇒ بينبعت لحاله · ③ إعادة الإرسال ما بتعمل طلب مكرّر · ④ بلا نت ⇒ «ما في إنترنت» والسلّة بتضلّ
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const real = e => !/favicon|404|500|Failed to load resource|net::|simulated/i.test(e);
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_store', [{ id: 1, banners: [], categories: [{ id: 'c1', name: 'كاميرات' }],
    products: [{ id: 'p1', name: 'حقيبة', price: 40, images: ['logo.jpg'], category_ids: ['c1'] }] }]);
  const { browser, pg, ctx, errs } = await H.open('store.html', { init: "try{localStorage.removeItem('gmt_session');localStorage.removeItem('gmt_store_outbox')}catch(e){}", wait: 6000 });
  await pg.evaluate(() => { window.__wa = []; window.GMTOpenExt = u => window.__wa.push(u); if (window.GMTRelay) GMTRelay.jsonbinOrder = async () => false; window.showInvoice = () => {}; });
  const n0 = ((await H.call('/__dump')).gmt_orders || []).length;
  await H.call('/__opts', { fail_post: ['gmt_orders', 'gmt_orders', 'gmt_orders'], unique_cols: { gmt_orders: ['order_number'] } });   // كالقاعدة: uq_gmt_orders_order_number
  await pg.evaluate(() => { store.cart = [{ id: 'p1', name: 'حقيبة', price: 40, qty: 1, category_ids: ['c1'] }]; renderCartItems(); });
  await pg.evaluate(() => submitOrder('زبون الاحتياط', '0933000444', 'دمشق', '', 'cod')); await pg.waitForTimeout(2500);
  const s1 = await pg.evaluate(() => ({ ob: window.__gmtOutbox.list().length, id: (window.__gmtOutbox.list()[0] || { o: {} }).o.id, cart: store.cart.length, wa: window.__wa.join(' ') }));
  let db = await H.call('/__dump');
  ok(((db.gmt_orders || []).length === n0), '① القاعدة فشلت ⇒ ما انحفظ بالقاعدة');
  ok(s1.ob === 1 && /^ORD-/.test(s1.id), '① الطلب بصندوق الصادر على الجهاز: ' + s1.id);
  ok(s1.cart === 0 && /wa\.me/.test(s1.wa) && /الدفع عند الاستلام/.test(decodeURIComponent(s1.wa)) && /زبون الاحتياط/.test(decodeURIComponent(s1.wa)), '① الزبون بيكمّل بالواتساب (الطلب كامل) والسلّة فضيت');
  await H.call('/__opts', { fail_post: [] });
  await pg.evaluate(() => window.__gmtOutbox.flush()); await pg.waitForTimeout(1500);
  db = await H.call('/__dump');
  const got = (db.gmt_orders || []).filter(o => o.order_number === s1.id);
  ok(got.length === 1 && got[0].name === 'زبون الاحتياط', '② رجعت القاعدة ⇒ الطلب وصل لحاله بنفس الرقم');
  ok(await pg.evaluate(() => window.__gmtOutbox.list().length === 0), '② الصندوق فضي');
  await pg.evaluate(id => { localStorage.setItem('gmt_store_outbox', JSON.stringify([{ o: Object.assign({}, JSON.parse('{}'), { id, name: 'زبون الاحتياط', phone: '0933000444', address: 'دمشق', product: 'حقيبة', price: '40.00', items: [] }), m: '', at: Date.now(), tg: true }])); return window.__gmtOutbox.flush(); }, s1.id); await pg.waitForTimeout(1200);
  db = await H.call('/__dump');
  ok((db.gmt_orders || []).filter(o => o.order_number === s1.id).length === 1 && await pg.evaluate(() => window.__gmtOutbox.list().length === 0), '③ إعادة الإرسال ما بتكرّر الطلب (الرقم فريد)');
  await ctx.setOffline(true);
  await pg.evaluate(() => { window.__wa = []; store.cart = [{ id: 'p1', name: 'حقيبة', price: 40, qty: 1 }]; });
  await H.call('/__opts', { fail_post: ['gmt_orders'] });
  await pg.evaluate(() => submitOrder('بلا نت', '0933000555', 'حمص', '', 'cod').catch(() => {})); await pg.waitForTimeout(1500);
  ok(await pg.evaluate(() => store.cart.length === 1 && window.__wa.length === 0), '④ بلا إنترنت ⇒ السلّة بتضلّ وما في واتساب وهمي');
  await ctx.setOffline(false);
  ok(!errs.filter(real).length, 'بلا أخطاء صفحة: ' + errs.filter(real).slice(0, 2).join(' | '));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
