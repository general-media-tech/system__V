// (seq B1327 · STO-D07) «سلّتك بانتظارك» — تذكير بإشعار للزبون المسجّل اللي ترك منتجات بالسلّة
// ① الإدارة: إدارة الإشعارات ⇐ «🛒 تذكير سلّتك بانتظارك» + بعد كم ساعة ⇐ gmt_settings.store_cart_remind
// ② المتجر: المسجّل (جهاز مفعّل الإشعارات) ⇐ حالة السلّة بتنبلّغ (عدد · أوّل منتج) · الزائر غير المسجّل ⇐ ولا شي
// ③ المهمّة: قبل المهلة ⇐ ولا شي · بعدها ⇐ إشعار شخصي واحد بالفصحى ⇐ ما بيتكرّر · طلب من مكان تاني ⇐ ما بيتذكّر
// ④ الطلب من المتجر ⇐ السلّة بتنمسح · رابط الإشعار ?open=cart ⇐ بيفتح السلّة
const H = require('./h.js');
const crypto = require('crypto');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const real = e => !/favicon|404|Failed to load resource|net::/i.test(e);
const key = d => crypto.createHash('md5').update('gmt-welcome|' + d).digest('hex');
const REG = "try{ localStorage.removeItem('gmt_session'); localStorage.setItem('gmt_store_push_ep','ep-C'); localStorage.setItem('gmt_store_reg', JSON.stringify({name:'رنا',at:Date.now()})); localStorage.setItem('gmt_store_installed','1'); }catch(e){}";
const GUEST = "try{ localStorage.removeItem('gmt_session'); localStorage.removeItem('gmt_store_push_ep'); localStorage.removeItem('gmt_store_reg'); }catch(e){}";
const BAG = { id: 'p1', _cartId: 'p1', name: 'حقيبة كاميرا', price: 40, qty: 1, category_ids: ['c1'] }, STRAP = { id: 'p2', _cartId: 'p2', name: 'حزام', price: 10, qty: 2, category_ids: ['c1'] };
const ago = h => new Date(Date.now() - h * 3600e3).toISOString();
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_store', [{ id: 1, banners: [], categories: [{ id: 'c1', name: 'حقائب' }],
    products: [{ id: 'p1', name: 'حقيبة كاميرا', price: 40, images: ['logo.jpg'], specs: [{ label: 'x', value: 'y' }], category_ids: ['c1'] },
               { id: 'p2', name: 'حزام', price: 10, images: ['logo.jpg'], specs: [{ label: 'x', value: 'y' }], category_ids: ['c1'] }] }]);
  await H.call('/rest/v1/gmt_subscribers', [{ endpoint: 'ep-C', p256dh: 'x', auth: 'y', phone_key: key('933000111'), customer_name: 'رنا' }]);

  console.log('— ① الإدارة');
  let { browser, pg, errs } = await H.open('إدارة_الإشعارات.html', { init: H.ADMIN_INIT, wait: 5000 });
  ok(await pg.evaluate(() => !!document.querySelector('[data-cart-remind] #mk-cart')), 'بطاقة النشر التلقائي فيها «🛒 تذكير سلّتك بانتظارك»');
  await pg.evaluate(() => { document.getElementById('mk-cart-h').value = '200'; document.getElementById('mk-cart').checked = true; document.getElementById('mk-cart-save').click(); });
  await pg.waitForTimeout(900);
  let db = await H.call('/__dump');
  const cfg = JSON.parse(((db.gmt_settings || []).find(r => r.key === 'store_cart_remind') || {}).value || '{}');
  ok(cfg.on === true && cfg.hours === 72, 'الحفظ: شغّال · ٢٠٠ ساعة ⇐ بينضبط على الحدّ ٧٢: ' + JSON.stringify(cfg));
  await pg.evaluate(() => { document.getElementById('mk-cart-h').value = '24'; document.getElementById('mk-cart-save').click(); }); await pg.waitForTimeout(800);
  ok(await pg.evaluate(() => /شغّال — بعد 24 ساعة/.test(document.getElementById('mk-cart-msg').textContent)), 'تأكيد «✓ شغّال — بعد 24 ساعة»');
  ok(!errs.filter(real).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();

  console.log('— ② المتجر');
  ({ browser, pg, errs } = await H.open('store.html', { init: GUEST, wait: 5500 }));
  await pg.evaluate(c => { store.cart = c; updateCartBadge(); }, [BAG]); await pg.waitForTimeout(5000);
  db = await H.call('/__dump');
  ok(!(db.gmt_cart_pings || []).length, 'زائر غير مسجّل ⇐ ما بينبعت شي');
  await browser.close();
  ({ browser, pg, errs } = await H.open('store.html', { init: REG, wait: 5500 }));
  await pg.evaluate(c => { store.cart = c; updateCartBadge(); }, [BAG]);
  await pg.waitForTimeout(800);
  await pg.evaluate(c => { store.cart = c; updateCartBadge(); }, [BAG, STRAP]);
  await pg.waitForTimeout(5000);
  db = await H.call('/__dump');
  let p = (db.gmt_cart_pings || []);
  ok(p.length === 1 && p[0].n === 2 && p[0].first_name === 'حقيبة كاميرا' && Number(p[0].total) === 60 && p[0].phone_key === key('933000111') && !/0933000111/.test(JSON.stringify(p)),
    'المسجّل: تعديلين ورا بعض ⇐ بلاغ واحد بآخر حالة (٢ منتج · 60$ · حقيبة كاميرا) — الرقم مشفّر: ' + JSON.stringify(p.map(x => [x.n, x.total, x.first_name])));
  ok(!errs.filter(real).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();

  console.log('— ③ المهمّة الساعيّة');
  let n = await H.call('/rest/v1/rpc/gmt_cart_reminders', {});
  ok(n === 0 && !(await H.call('/__dump')).gmt_mk_camps, 'قبل ٢٤ ساعة ⇐ ولا تذكير');
  await H.call('/rest/v1/gmt_cart_pings?phone_key=eq.' + key('933000111'), { updated_at: ago(25) }, 'PATCH');
  n = await H.call('/rest/v1/rpc/gmt_cart_reminders', {});
  db = await H.call('/__dump');
  const c = (db.gmt_mk_camps || [])[0] || {};
  ok(n === 1 && c.source === 'auto_cart' && c.title === 'سلّتك بانتظارك' && c.body === 'لا تزال منتجاتك في السلّة: حقيبة كاميرا ومنتج آخر — أكمل طلبك متى شئت.' && c.url === 'store.html?open=cart' && JSON.stringify(c.target_keys) === JSON.stringify([key('933000111')]),
    'بعد ٢٥ ساعة ⇐ إشعار شخصي بالفصحى: «' + c.body + '»');
  n = await H.call('/rest/v1/rpc/gmt_cart_reminders', {});
  ok(n === 0 && (await H.call('/__dump')).gmt_mk_camps.length === 1, 'تشغيل تاني ⇐ ما بيتكرّر لنفس السلّة');
  await H.call('/rest/v1/gmt_subscribers', [{ endpoint: 'ep-D', p256dh: 'x', auth: 'y', phone_key: key('944555666') }]);
  await H.call('/rest/v1/rpc/gmt_cart_ping', { p_endpoint: 'ep-D', p_n: 1, p_total: 40, p_name: 'حقيبة كاميرا' });
  await H.call('/rest/v1/gmt_cart_pings?phone_key=eq.' + key('944555666'), { updated_at: ago(30) }, 'PATCH');
  await H.call('/rest/v1/gmt_orders', [{ order_number: 'ORD-POS1', name: 'وسيم', phone: '+963 944 555 666', price: 40, status: 'pending', created_at: ago(2) }]);
  n = await H.call('/rest/v1/rpc/gmt_cart_reminders', {});
  db = await H.call('/__dump');
  ok(n === 0 && db.gmt_mk_camps.length === 1 && !db.gmt_cart_pings.some(x => x.phone_key === key('944555666')), 'طلب من الكاشير/واتساب بعد ما ترك السلّة ⇐ ما بيوصله تذكير والسطر بينمسح');

  console.log('— ④ رابط الإشعار + الطلب بيمسح');
  ({ browser, pg, errs } = await H.open('store.html?open=cart', { init: REG + "try{localStorage.setItem('gmt_cart', JSON.stringify([" + JSON.stringify(BAG) + "]))}catch(e){}", wait: 6500 }));
  ok(await pg.evaluate(() => document.getElementById('cart-modal').classList.contains('active') && /حقيبة كاميرا/.test(document.getElementById('cart-modal').innerText)), 'store.html?open=cart ⇐ السلّة مفتوحة وفيها المنتج');
  await pg.evaluate(() => submitOrder('رنا', '0933000111', 'حلب', '', 'cod')); await pg.waitForTimeout(6000);
  db = await H.call('/__dump');
  ok(!(db.gmt_cart_pings || []).some(x => x.phone_key === key('933000111')), 'بعد الطلب ⇐ السلّة فضيت والسطر انمسح (ما في تذكير)');
  ok(!errs.filter(real).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();

  console.log('— ⑤ مطفي');
  await H.call('/rest/v1/rpc/gmt_cart_ping', { p_endpoint: 'ep-C', p_n: 1, p_total: 40, p_name: 'حقيبة كاميرا' });
  await H.call('/rest/v1/gmt_cart_pings?phone_key=eq.' + key('933000111'), { updated_at: ago(30) }, 'PATCH');
  await H.call('/rest/v1/gmt_settings?key=eq.store_cart_remind', { value: JSON.stringify({ on: false, hours: 24 }) }, 'PATCH');
  n = await H.call('/rest/v1/rpc/gmt_cart_reminders', {});
  ok(n === 0 && (await H.call('/__dump')).gmt_mk_camps.length === 1, 'التذكير موقوف ⇐ ولا إشعار');
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
