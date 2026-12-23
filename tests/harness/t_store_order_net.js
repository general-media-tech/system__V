// (CRIT-D07 · seq 2406 «نت ضعيف · كبس مكرّر») طلب الزبون: القاعدة أو تيليغرام معلّقين · كبستين · إعادة المحاولة بعد تحديث الصفحة ⇐ ولا طلب بيضيع ولا بيتكرّر ولا الزبون بيعلق
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const orders = async n => ((await H.call('/__dump')).gmt_orders || []).filter(o => o.name === n);
(async () => {
  await H.seed(); await H.call('/__opts', { unique_cols: { gmt_orders: ['order_number'] } });
  await H.call('/rest/v1/gmt_store', [{ id: 1, banners: [], categories: [{ id: 'c1', name: 'كاميرات' }], products: [{ id: 'p1', name: 'حقيبة', price: 40, images: ['logo.jpg'], category_ids: ['c1'] }] }]);
  const { browser, pg, ctx, errs } = await H.open('store.html', { init: "try{if(!sessionStorage.getItem('x')){sessionStorage.setItem('x','1');localStorage.removeItem('gmt_session');localStorage.removeItem('gmt_store_outbox');localStorage.removeItem('gmt_store_pending')}}catch(e){}", wait: 5000 });
  const prep = () => pg.evaluate(() => { window.__wa = []; window.GMTOpenExt = u => window.__wa.push(u); window.__inv = 0; window.showInvoice = () => { window.__inv++; }; if (window.GMTRelay) GMTRelay.jsonbinOrder = async () => false; window.__ORDER_MS = 2500; store.cart = [{ id: 'p1', name: 'حقيبة', price: 40, qty: 1, category_ids: ['c1'] }]; renderCartItems(); });
  const send = n => pg.evaluate(n => { submitOrder(n, '0933000444', 'دمشق', '', 'cod').catch(() => {}); }, n);
  const st = () => pg.evaluate(() => ({ cart: store.cart.length, busy: _orderSubmitting, ob: window.__gmtOutbox.list().length, wa: window.__wa.length }));
  // ① تيليغرام معلّق ⇐ الزبون ما بينطر
  await prep(); await pg.evaluate(() => { window.__tg = sendTG; sendTG = () => new Promise(() => {}); }); await send('معلّق تيليغرام'); await pg.waitForTimeout(4500); let s = await st();
  ok(s.cart === 0 && !s.busy && (await orders('معلّق تيليغرام')).length === 1, '① رسالة تيليغرام معلّقة ⇐ الطلب انحفظ والزبون شاف التأكيد ' + JSON.stringify(s));
  // ② كبستين ورا بعض
  await pg.evaluate(() => { sendTG = async () => true; }); await prep(); await send('كبستين'); await send('كبستين'); await pg.waitForTimeout(2500);
  ok((await orders('كبستين')).length === 1, '② كبستين ⇐ طلب واحد');
  // ③ القاعدة معلّقة ⇐ مهلة ⇐ صندوق الصادر + واتساب، وبعدها بيوصل مرّة وحدة
  let hang = true; const held = []; await ctx.route(/rest\/v1\/gmt_orders/, async r => { if (hang && r.request().method() === 'POST') { held.push(r); return; } await r.fallback(); });
  await prep(); await send('قاعدة معلّقة'); await pg.waitForTimeout(4500); s = await st(); ok(s.cart === 0 && !s.busy && s.ob === 1 && s.wa === 1, '③ القاعدة معلّقة ⇐ ما بيعلق: محفوظ على الجهاز + واتساب ' + JSON.stringify(s));
  hang = false; for (const r of held.splice(0)) await r.fallback(); await pg.evaluate(() => window.__gmtOutbox.flush()); await pg.waitForTimeout(1500); s = await st();
  ok((await orders('قاعدة معلّقة')).length === 1 && s.ob === 0, '③ وصل الطلب القديم وإعادة الإرسال ⇐ طلب واحد بالقاعدة');
  // ④ الطلب وصل بس الجواب ضاع، والزبون حدّث الصفحة وأكّد من جديد ⇐ نفس رقم الطلب
  let lose = true; await ctx.route(/rest\/v1\/gmt_orders/, async r => { if (lose && r.request().method() === 'POST') { await r.request().postData(); const b = JSON.parse(r.request().postData()); await H.call('/rest/v1/gmt_orders', b); return; } await r.fallback(); });
  await prep(); await pg.evaluate(() => { window.__ORDER_MS = 60000; }); await send('حدّث الصفحة'); await pg.waitForTimeout(1500); lose = false;
  ok((await orders('حدّث الصفحة')).length === 1, '④ الطلب وصل والزبون لسّا شايف «جارٍ الإرسال»');
  await pg.reload(); await pg.waitForTimeout(5000); await prep(); await pg.evaluate(() => { sendTG = async () => true; }); await send('حدّث الصفحة'); await pg.waitForTimeout(2500); s = await st();
  ok((await orders('حدّث الصفحة')).length === 1 && s.cart === 0, '④ أكّد مرّة تانية ⇐ ما تكرّر الطلب');
  await prep(); await send('حدّث الصفحة'); await pg.waitForTimeout(2500); ok((await orders('حدّث الصفحة')).length === 2, '④ طلب جديد بعد ما نجح الأوّل ⇐ رقم جديد (مو محسوب مكرّر)');
  // ⑤ النسخة الاحتياطية نجحت بس القاعدة لأ ⇐ لازم يوصل النظام بعدين
  await H.call('/__opts', { fail_post: ['gmt_orders'] }); await prep(); await pg.evaluate(() => { insertOrder = async () => true; }); await send('احتياط بس'); await pg.waitForTimeout(2500); s = await st(); ok(s.cart === 0 && s.ob === 1, '⑤ وصل الاحتياط بس ⇐ بيضلّ بصندوق الصادر ' + JSON.stringify(s));
  await H.call('/__opts', { fail_post: [] }); await pg.evaluate(() => window.__gmtOutbox.flush()); await pg.waitForTimeout(1500); ok((await orders('احتياط بس')).length === 1, '⑤ ووصل النظام لمّا رجعت القاعدة');
  // ⑥ بلا نت ⇐ الكوبون ما بينختم والسلّة بتضلّ
  await prep(); await ctx.setOffline(true); await pg.evaluate(() => { window.__rpc = []; const o = _storeMainRpc; _storeMainRpc = (f, b) => { window.__rpc.push(f); return o(f, b); }; _storeCoupon = { code: 'T-1', discount_type: 'fixed', discount_value: 5 }; });
  await pg.evaluate(() => submitOrder('بلا نت', '0933000555', 'حمص', '', 'whatsapp').catch(() => {})); await pg.waitForTimeout(1500); s = await st(); ok(s.cart === 1 && s.wa === 0 && !(await pg.evaluate(() => window.__rpc.includes('gmt_coupon_redeem'))), '⑥ بلا إنترنت ⇐ السلّة والكوبون بيضلّوا ' + JSON.stringify(s)); await ctx.setOffline(false);
  ok(!errs.filter(e => !/favicon|404|500|409|Failed to load|net::/.test(e)).length, 'بلا أخطاء JS ' + errs.filter(e => !/favicon|404|500|409|Failed to load|net::/.test(e)).slice(0, 2));
  await browser.close(); console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.stack); process.exit(1); });
