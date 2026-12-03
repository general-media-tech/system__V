// (seq B1326 · STO-D04 + STO-D06) «👥 رشّح لصديق»
// ① الإدارة: الكوبونات ⇐ «👥 رشّح لصديق» ⇐ تشغيل بلا قيمة مرفوض · الحفظ + سجلّ التدقيق
// ② اللي بيرشّح (مسجّل بجهاز مفعّل الإشعارات): بطاقة بأعلى المتجر ⇐ نافذة فيها رابطه الشخصي + مشاركة/واتساب/نسخ · زرّ الرجوع بيسكّر
// ③ الصديق: بيفوت من ?ref= ⇐ بيطلب ⇐ ترشيح «بالانتظار» (رقمه مشفّر) · زبون قديم ما بينحسب · نفسه ما بينحسب
// ④ بعد الاستلام ⇐ كوبون شخصي للّي رشّح + إشعار · المرتجع ⇐ ينلغى · النافذة بتعرض الكوبون
const H = require('./h.js');
const crypto = require('crypto');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const real = e => !/favicon|404|Failed to load resource|net::/i.test(e);
const key = d => crypto.createHash('md5').update('gmt-welcome|' + d).digest('hex');
const REFERRER = "try{ localStorage.removeItem('gmt_session'); localStorage.setItem('gmt_store_push_ep','ep-A'); localStorage.setItem('gmt_store_reg', JSON.stringify({name:'سامر',at:Date.now()})); localStorage.setItem('gmt_store_installed','1'); localStorage.setItem('gmt_store_push_on','1'); }catch(e){}";
const GUEST = "try{ localStorage.removeItem('gmt_session'); }catch(e){}";
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_store', [{ id: 1, banners: [], categories: [{ id: 'c1', name: 'حقائب' }],
    products: [{ id: 'p1', name: 'حقيبة', price: 40, images: ['logo.jpg'], specs: [{ label: 'x', value: 'y' }], category_ids: ['c1'] }] }]);
  await H.call('/rest/v1/gmt_subscribers', [{ endpoint: 'ep-A', p256dh: 'x', auth: 'y', phone_key: key('944111222'), customer_name: 'سامر' }]);
  await H.call('/rest/v1/gmt_orders', [{ order_number: 'ORD-OLD', name: 'قديم', phone: '0955999888', price: 50, status: 'delivered' }]);

  console.log('— ① الإدارة');
  let { browser, pg, errs } = await H.open('admin_pos.html?tab=coupons', { init: H.ADMIN_INIT, wait: 5500 });
  await pg.evaluate(() => { try { renderCoupons(); } catch (_) {} }); await pg.waitForTimeout(1000);
  ok(await pg.evaluate(() => !!document.querySelector('[data-ref-cfg-open]')), 'الكوبونات فيها «👥 رشّح لصديق»');
  await pg.click('[data-ref-cfg-open]'); await pg.waitForTimeout(900);
  await pg.evaluate(() => { document.getElementById('rf-on').checked = true; document.getElementById('rf-val').value = ''; });
  await pg.click('[data-ref-save]'); await pg.waitForTimeout(600);
  let db = await H.call('/__dump');
  ok(!(db.gmt_settings || []).some(r => r.key === 'store_referral'), 'تشغيل بلا قيمة مكافأة ⇐ مرفوض');
  await pg.evaluate(() => { document.getElementById('rf-val').value = '5'; document.getElementById('rf-days').value = '20'; document.getElementById('rf-month').value = '1'; });
  await pg.click('[data-ref-save]'); await pg.waitForTimeout(900);
  db = await H.call('/__dump');
  const cfg = JSON.parse(((db.gmt_settings || []).find(r => r.key === 'store_referral') || {}).value || '{}');
  ok(cfg.on === true && cfg.discount_type === 'fixed' && cfg.discount_value === 5 && cfg.days === 20 && cfg.max_month === 1 && cfg.scope === 'acc', 'الحفظ: 5$ · 20 يوم · مكافأة وحدة بالشهر · الإكسسوارات');
  ok((db.gmt_audit || []).some(a => a.action === 'store_referral_set'), 'التعديل بسجلّ التدقيق');
  ok(!errs.filter(real).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();

  console.log('— ② اللي بيرشّح');
  ({ browser, pg, errs } = await H.open('store.html', { init: REFERRER, wait: 6500 }));
  ok(await pg.evaluate(() => { const c = document.querySelector('#notif-slot [data-ref-card]'); return !!c && /5\$/.test(c.innerText); }), 'بطاقة «رشّح لصديق واحصل على 5$» بأعلى المتجر');
  await pg.click('[data-ref-open]'); await pg.waitForTimeout(900);
  const link = await pg.evaluate(() => (document.querySelector('[data-rf-link]') || {}).value || '');
  const code = (link.match(/[?&]ref=([A-Z0-9]+)/) || [])[1];
  ok(code && /^F[0-9A-F]{6}$/.test(code) && /store\.html\?ref=F[0-9A-F]{6}&src=ref$/.test(link), 'الرابط الشخصي: ' + link);
  ok(await pg.evaluate(() => ['share', 'wa', 'copy'].every(a => document.querySelector('[data-rf="' + a + '"]')) && !!document.querySelector('#gmt-ref[data-gmt-modal]')), 'مشاركة · واتساب · نسخ — والنافذة data-gmt-modal');
  ok(await pg.evaluate(() => document.querySelector('[data-rf-pending]').textContent === '0' && document.querySelector('[data-rf-done]').textContent === '0'), 'العدّادات: 0 بالانتظار · 0 هدايا');
  await pg.click('[data-rf="close"]'); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => !document.getElementById('gmt-ref')), '✕ بيسكّر النافذة');
  ok(!errs.filter(real).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();

  console.log('— ③ الصديق');
  ({ browser, pg, errs } = await H.open('store.html?ref=' + code.toLowerCase(), { init: GUEST, wait: 6000 }));
  ok(await pg.evaluate(c => GMTStoreRef.savedRef() === c, code), 'الكود من الرابط انحفظ (٣٠ يوم)');
  const order = async (nm, ph) => { await pg.evaluate(() => { store.cart = [{ id: 'p1', name: 'حقيبة', price: 40, qty: 1, category_ids: ['c1'] }]; }); await pg.evaluate(([n, p]) => submitOrder(n, p, 'حلب', '', 'cod'), [nm, ph]); await pg.waitForTimeout(1800); };
  await order('رنا', '0933000111');
  db = await H.call('/__dump');
  let ref = (db.gmt_referrals || []);
  const o1 = (db.gmt_orders || []).filter(o => o.order_number !== 'ORD-OLD').slice(-1)[0] || {};
  ok(ref.length === 1 && ref[0].status === 'pending' && ref[0].order_ref === o1.order_number && ref[0].referrer_key === key('944111222') && ref[0].friend_key === key('933000111') && !/0933000111/.test(JSON.stringify(ref)), 'طلب الصديق ⇐ ترشيح «بالانتظار» مربوط بأوردره · الأرقام مشفّرة');
  ok(await pg.evaluate(() => GMTStoreRef.savedRef() === ''), 'بعد التسجيل الكود انمسح من الجهاز');
  await pg.evaluate(c => localStorage.setItem('gmt_store_ref', JSON.stringify({ c, at: Date.now() })), code);
  await order('قديم', '0955999888');
  await pg.evaluate(c => localStorage.setItem('gmt_store_ref', JSON.stringify({ c, at: Date.now() })), code);
  await order('سامر', '0944111222');
  db = await H.call('/__dump');
  ok((db.gmt_referrals || []).length === 1, 'زبون قديم (إله طلب قبل) ⇐ ما بينحسب · اللي رشّح نفسه ⇐ ما بينحسب');
  ok(!errs.filter(real).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();

  console.log('— ④ المكافأة بعد الاستلام');
  let n = await H.call('/rest/v1/rpc/gmt_ref_rewards', {});
  db = await H.call('/__dump');
  ok(n === 0 && !(db.gmt_coupons || []).some(c => c.kind === 'referral'), 'قبل الاستلام ⇐ ولا كوبون');
  await H.call('/rest/v1/gmt_orders?order_number=eq.' + o1.order_number, { status: 'delivered', delivered_at: new Date().toISOString() }, 'PATCH');
  n = await H.call('/rest/v1/rpc/gmt_ref_rewards', {});
  db = await H.call('/__dump');
  const rc = (db.gmt_coupons || []).filter(c => c.kind === 'referral');
  ref = db.gmt_referrals[0];
  ok(n === 1 && rc.length === 1 && /^R-[0-9A-F]{6}$/.test(rc[0].code) && rc[0].discount_value === 5 && rc[0].phone_key === key('944111222') && ref.status === 'rewarded' && ref.reward_code === rc[0].code, 'استلم ⇐ كوبون 5$ شخصي للّي رشّح (' + (rc[0] || {}).code + ') · الترشيح «انعطى»');
  ok((db.gmt_mk_camps || []).some(c => c.source === 'auto_ref' && JSON.stringify(c.target_keys) === JSON.stringify([key('944111222')])), 'إشعار «هديّتك جاهزة» إله بس');
  n = await H.call('/rest/v1/rpc/gmt_ref_rewards', {});
  ok(n === 0 && (await H.call('/__dump')).gmt_coupons.filter(c => c.kind === 'referral').length === 1, 'تشغيل تاني ⇐ ما بيتكرّر الكوبون');
  // صديق تاني ⇐ مرتجع ⇐ ينلغى
  await H.call('/rest/v1/gmt_orders', [{ order_number: 'ORD-R2', name: 'وسيم', phone: '0966000222', price: 41, status: 'returned', returned_at: new Date().toISOString() }]);
  await H.call('/rest/v1/gmt_referrals', [{ id: 2, ref_code: code, referrer_key: key('944111222'), friend_key: key('966000222'), order_ref: 'ORD-R2', status: 'pending', created_at: new Date().toISOString() }]);
  await H.call('/rest/v1/rpc/gmt_ref_rewards', {});
  db = await H.call('/__dump');
  ok(db.gmt_referrals.find(x => x.id === 2).status === 'void' && db.gmt_coupons.filter(c => c.kind === 'referral').length === 1, 'طلب الصديق رجع ⇐ الترشيح انلغى بلا كوبون');

  ({ browser, pg, errs } = await H.open('store.html', { init: REFERRER, wait: 6000 }));
  await pg.evaluate(() => GMTStoreRef.open()); await pg.waitForTimeout(1000);
  ok(await pg.evaluate(c => document.querySelector('[data-rf-done]').textContent === '1' && document.querySelector('[data-rf-coupon] code').textContent === c, rc[0].code), 'نافذة اللي رشّح: «1 هدايا وصلتك» + الكوبون ' + rc[0].code);
  await pg.goBack().catch(() => {}); await pg.waitForTimeout(500);
  ok(!errs.filter(real).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();

  console.log('— ⑤ مطفي ⇐ ولا شي');
  await H.call('/rest/v1/gmt_settings?key=eq.store_referral', { value: JSON.stringify({ on: false }) }, 'PATCH');
  ({ browser, pg, errs } = await H.open('store.html', { init: REFERRER + "try{localStorage.removeItem('gmt_store_refme')}catch(e){}", wait: 6000 }));
  ok(await pg.evaluate(() => !document.querySelector('[data-ref-card]')), 'العرض موقوف ⇐ البطاقة ما بتطلع');
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
