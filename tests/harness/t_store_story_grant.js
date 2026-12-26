// (seq B1329 · STO-D13 + D14) تكملة الستوري — المالك: «لما بعطيه لشخص ويشارك لي ستوري فبدخل انا على ملف الشخص وبعطيه كوبون … يبقى للشخص
//   هذا الكوبون … ونبعث له ايضا رابط لحتى يتعلم كيف يحصل على كوبوني انه يعمل لنا منشن في ستوري يصور اللي استلموا مننا ويعطي رايه»
// ① ملفّ العميل ⇐ «📸 ستوري»: «الرابط بس» (واتساب بالفصحى: صوّر اللي استلمته + رأيك + منشن + الرابط) · إعطاء كوبون الستوري لحسابه + إشعار + سجلّ
//    + واتساب بالكود وطريقة المرّات الجاية · قبل المدّة ⇐ تأكيد · غير مسجّل ⇐ محفوظ برقمه · طلب بالانتظار ⇐ بينقفل بنفس الكوبون
// ② «يبقى للشخص»: الكوبون الشخصي ما بينختم بالمتجر برقم تاني (not_yours) · برقمه ⇐ ماشي
// ③ نافذة الستوري بالمتجر: صوّر المنتج اللي استلمته · رأيك · منشن — الصورة الجاهزة اختيارية
// ④ زبائن المتجر ⇐ الطلبات: سطر «من ملفّ العميل» بلا «@-»
const H = require('./h.js');
const crypto = require('crypto');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const real = e => !/favicon|404|Failed to load resource|net::/i.test(e);
const key = d => crypto.createHash('md5').update('gmt-welcome|' + d).digest('hex');
const REG = (ep, nm) => "try{ localStorage.removeItem('gmt_session'); localStorage.setItem('gmt_store_push_ep','" + ep + "'); localStorage.setItem('gmt_store_reg', JSON.stringify({name:'" + nm + "',at:Date.now()})); localStorage.setItem('gmt_store_installed','1'); }catch(e){}";
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2705}\u{274C}]/u;
const CAP = "window.__wa=[];window.open=function(u){window.__wa.push(String(u));return null;};";
const waText = u => { const m = /[?&]text=([^&#;]*)/.exec(u); return m ? decodeURIComponent(m[1]) : ''; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_store', [{ id: 1, banners: [], categories: [{ id: 'c1', name: 'حقائب' }],
    products: [{ id: 'p1', name: 'حقيبة', price: 40, images: ['logo.jpg'], specs: [{ label: 'x', value: 'y' }], category_ids: ['c1'] }] }]);
  await H.call('/rest/v1/gmt_subscribers', [{ endpoint: 'ep-S', p256dh: 'x', auth: 'y', phone_key: key('944111222'), customer_name: 'سامر' },
                                            { endpoint: 'ep-R', p256dh: 'x', auth: 'y', phone_key: key('955222333'), customer_name: 'رنا' },
                                            { endpoint: 'ep-T', p256dh: 'x', auth: 'y', phone_key: key('977333444'), customer_name: 'طارق' }]);
  await H.call('/rest/v1/gmt_settings', [{ key: 'store_story', value: JSON.stringify({ on: true, handle: 'canon_general_media_tech963', discount_type: 'fixed', discount_value: 3, min_purchase: 20, days: 14, every_days: 30, scope: 'acc' }) }]);

  console.log('— ① ملفّ العميل ⇐ 📸 ستوري');
  ok(require('fs').readFileSync(__dirname + '/../../admin_pos.html', 'utf8').includes('data-cust-story') , 'بطاقة العميل فيها «📸 ستوري» (للي إله رقم وما هو محظور)');
  let { browser, pg, errs } = await H.open('admin_pos.html?tab=coupons', { init: H.ADMIN_INIT, wait: 5500 });
  await pg.evaluate(CAP);
  await pg.evaluate(() => openStoryForCustomer('سامر', '0944111222')); await pg.waitForTimeout(800);
  ok(await pg.evaluate(() => /كوبون الستوري: لحدّ 3\$/.test(document.getElementById('modal-body').innerText) && /مرّة كلّ 30 يوم/.test(document.getElementById('modal-body').innerText) && !!document.querySelector('[data-sg-give]')),
    'النافذة: قيمة الكوبون وشروطه من إعداد الستوري نفسه (3$ · مرّة كلّ ٣٠ يوم)');
  await pg.click('[data-sg-link]'); await pg.waitForTimeout(300);
  let wa = await pg.evaluate(() => window.__wa.slice());
  let t = waText(wa[0] || '');
  ok(wa.length === 1 && /963944111222/.test(wa[0]) && /صوِّر المنتج الذي استلمته منّا/.test(t) && /اكتب رأيك/.test(t) && /@canon_general_media_tech963/.test(t) && /store\.html\?story=1/.test(t) && !EMOJI.test(t),
    '«الرابط بس» ⇐ واتساب لرقمه بالفصحى: صوّر اللي استلمته + رأيك + منشن + الرابط (بلا إيموجي)');
  let db = await H.call('/__dump');
  ok(!(db.gmt_coupons || []).some(c => c.kind === 'story'), 'الرابط بس ⇐ ما انعطى كوبون');
  for (const v of ['', '9']) { await pg.fill('#sg-value', v); await pg.click('[data-sg-give]'); await pg.waitForTimeout(400); }
  ok(!((await H.call('/rest/v1/gmt_story_claims?select=id', undefined, 'GET')) || []).length, '(2900) بلا مبلغ أو فوق الحدّ ⇐ ما بينعطى كوبون');
  await pg.fill('#sg-value', '2'); await pg.fill('#sg-handle', 'سامر'); await pg.click('[data-sg-give]'); await pg.waitForTimeout(600);
  db = await H.call('/__dump');
  ok(!(db.gmt_coupons || []).some(c => c.kind === 'story'), 'اسم حساب بالعربي ⇐ مرفوض قبل الإعطاء');
  await pg.fill('#sg-handle', 'https://instagram.com/Samer.Photo'); await pg.click('[data-sg-give]'); await pg.waitForTimeout(1000);
  db = await H.call('/__dump');
  let sc = (db.gmt_coupons || []).filter(c => c.kind === 'story');
  let cl = db.gmt_story_claims || [];
  ok(sc.length === 1 && /^S-/.test(sc[0].code) && sc[0].phone_key === key('944111222') && sc[0].discount_value === 2 && sc[0].min_purchase === 20,
    'انعطى كوبون ستوري ' + (sc[0] || {}).code + ' مربوط برقمه المشفّر (2$ اللي حدّدها المالك من أصل 3$ · على 20$ وفوق)');
  ok(cl.length === 1 && cl[0].status === 'approved' && cl[0].note === 'من ملفّ العميل' && cl[0].handle === 'samer.photo' && cl[0].coupon_code === sc[0].code, 'سطر «موافق — من ملفّ العميل» بسجلّ الستوري (لتنحسب المدّة)');
  ok((db.gmt_mk_camps || []).some(m => m.source === 'story' && JSON.stringify(m.target_keys) === JSON.stringify([key('944111222')])) && (db.gmt_audit || []).some(a => a.action === 'story_grant'), 'إشعار شخصي لحسابه + سجلّ التدقيق');
  ok(await pg.evaluate(() => /انضاف لحسابه بالمتجر ووصله إشعار/.test((document.querySelector('[data-sg-done]') || {}).innerText || '') && document.querySelector('[data-sg-give]').style.display === 'none'), 'النتيجة: «انضاف لحسابه بالمتجر ووصله إشعار»');
  await pg.click('[data-sg-wa]'); await pg.waitForTimeout(300);
  wa = await pg.evaluate(() => window.__wa.slice()); t = waText(wa[1] || '');
  ok(new RegExp(sc[0].code).test(t) && /على طلب بقيمة 20\$ أو أكثر/.test(t) && /كلّ 30 يوماً/.test(t) && /صوِّر ما استلمته منّا، واكتب رأيك، واذكر حسابنا @canon_general_media_tech963/.test(t) && /store\.html\?story=1/.test(t) && !EMOJI.test(t),
    'واتساب الشكر: الكود + شرطه + «كوبون جديد كلّ 30 يوماً: صوّر … رأيك … منشن» + الرابط (فصحى بلا إيموجي)');

  // قبل المدّة ⇐ تأكيد
  await pg.evaluate(() => openStoryForCustomer('سامر', '0944111222')); await pg.waitForTimeout(700);
  let dlg = [];
  /* (ADM-X02) التأكيد صار GMTAsk.confirm (نافذة بالصفحة) — المتصفّح احتياط بس ⇐ نلتقط الاتنين ونجاوب «لا» */
  pg.once('dialog', d => { dlg.push(d.message()); d.dismiss(); });
  await pg.evaluate(() => { window.__cm = []; if (window.GMTAsk) GMTAsk.confirm = async m => { window.__cm.push(String(m)); return false; }; });
  await pg.fill('#sg-value', '2'); await pg.click('[data-sg-give]'); await pg.waitForTimeout(900);
  dlg = dlg.concat(await pg.evaluate(() => window.__cm || []));
  db = await H.call('/__dump');
  ok(dlg.length === 1 && /مرّة كلّ 30 يوم/.test(dlg[0]) && db.gmt_coupons.filter(c => c.kind === 'story').length === 1, 'تاني مرّة قبل ٣٠ يوم ⇐ سؤال تأكيد · «لا» ⇐ ما انعطى');
  pg.once('dialog', d => { d.accept(); });
  await pg.evaluate(() => { if (window.GMTAsk) GMTAsk.confirm = async () => true; });
  await pg.fill('#sg-value', '2'); await pg.click('[data-sg-give]'); await pg.waitForTimeout(1200);
  db = await H.call('/__dump');
  ok(db.gmt_coupons.filter(c => c.kind === 'story' && c.phone_key === key('944111222')).length === 2 && (db.gmt_audit || []).some(a => a.action === 'story_grant' && /قبل المدّة/.test(a.reason || '')), '«إي» ⇐ انعطى كوبون تاني (مسجّل «قبل المدّة»)');

  // غير مسجّل بالمتجر
  await pg.evaluate(() => openStoryForCustomer('وسيم', '0966000777')); await pg.waitForTimeout(700);
  await pg.fill('#sg-value', '2'); await pg.click('[data-sg-give]'); await pg.waitForTimeout(1000);
  db = await H.call('/__dump');
  ok(db.gmt_coupons.some(c => c.kind === 'story' && c.phone_key === key('966000777')) && await pg.evaluate(() => /لسّا ما سجّل بالمتجر/.test(document.querySelector('[data-sg-done]').innerText)), 'زبون مو مسجّل بالمتجر ⇐ الكوبون محفوظ برقمه + «بيلاقيه أوّل ما يسجّل»');

  // طلب بالانتظار ⇐ بينقفل بنفس الكوبون
  await H.call('/rest/v1/rpc/gmt_story_claim', { p_endpoint: 'ep-R', p_handle: 'rana_x' });
  await pg.evaluate(() => openStoryForCustomer('رنا', '0955222333')); await pg.waitForTimeout(700);
  await pg.fill('#sg-value', '2'); await pg.click('[data-sg-give]'); await pg.waitForTimeout(1000);
  db = await H.call('/__dump');
  const rc = db.gmt_story_claims.filter(c => c.phone_key === key('955222333'));
  ok(rc.length === 1 && rc[0].status === 'approved' && rc[0].handle === 'rana_x' && db.gmt_coupons.filter(c => c.kind === 'story' && c.phone_key === key('955222333')).length === 1 && await pg.evaluate(() => /انقفل بنفس الكوبون/.test(document.querySelector('[data-sg-done]').innerText)),
    'رنا إلها طلب ستوري بالانتظار ⇐ انقفل بنفس الكوبون (ما أخدت كوبونين)');
  ok(!errs.filter(real).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();

  console.log('— ② الكوبون لصاحبه بس');
  const code = sc[0].code;
  let r = await H.call('/rest/v1/rpc/gmt_coupon_redeem', { p_code: code, p_ref: 'ORD-X1', p_phone: '0933999888' });
  ok(r && r.ok === false && r.why === 'not_yours' && !(await H.call('/__dump')).gmt_coupons.find(c => c.code === code).is_used, 'برقم تاني ⇐ «not_yours» والكوبون ما انختم');
  ({ browser, pg, errs } = await H.open('store.html', { init: REG('ep-S', 'سامر'), wait: 5500 }));
  await pg.evaluate(() => { store.cart = [{ id: 'p1', _cartId: 'p1', name: 'حقيبة', price: 40, qty: 1, category_ids: ['c1'] }]; updateCartBadge(); });
  await pg.evaluate(c => { document.getElementById('store-coupon-code').value = c; return validateStoreCoupon(); }, code); await pg.waitForTimeout(700);
  await pg.evaluate(() => submitOrder('صديق', '0933999888', 'حلب', '', 'cod')); await pg.waitForTimeout(2500);
  db = await H.call('/__dump');
  ok(!db.gmt_coupons.find(c => c.code === code).is_used && /مخصّص لصاحب الحساب/.test(await pg.evaluate(() => document.getElementById('store-coupon-status').textContent)),
    'المتجر: طلب برقم تاني ⇐ «هذا الكوبون مخصّص لصاحب الحساب» وانشال');
  await pg.evaluate(c => { document.getElementById('store-coupon-code').value = c; return validateStoreCoupon(); }, code); await pg.waitForTimeout(700);
  await pg.evaluate(() => submitOrder('سامر', '0944111222', 'حلب', '', 'cod')); await pg.waitForTimeout(5000);
  db = await H.call('/__dump');
  ok(db.gmt_coupons.find(c => c.code === code).is_used === true, 'برقم صاحبه ⇐ انختم مع الطلب');
  ok(!errs.filter(real).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();

  console.log('— ③ نافذة الستوري بالمتجر');
  ({ browser, pg, errs } = await H.open('store.html?story=1', { init: REG('ep-T', 'طارق'), wait: 6500 }));
  const sh = await pg.evaluate(() => ({ t: (document.getElementById('gmt-acc') || {}).innerText || '', s: [...document.querySelectorAll('[data-ac-step]')].map(x => x.getAttribute('data-ac-step')) }));
  ok(sh.s.join() === 'photo,post,claim' && /صوّر المنتج الذي استلمته منّا/.test(sh.t) && /اكتب رأيك فيه، واذكر حسابنا/.test(sh.t) && /ملصق GMT \(اختياري\)/.test(sh.t) && !/انشر صورة المتجر/.test(sh.t),
    'الخطوات: ١) صوّر اللي استلمته ٢) انشر + رأيك + منشن ٣) اسم حسابك — الصورة الجاهزة «اختياري»');
  ok(!EMOJI.test(sh.t), 'بلا إيموجي بنصّ الزبون');
  await browser.close();
  ({ browser, pg, errs } = await H.open('store.html?story=1', { init: REG('ep-S', 'سامر'), wait: 6500 }));
  ok(/شاركت مؤخّراً/.test(await pg.evaluate(() => (document.querySelector('[data-ac-story-state]') || {}).textContent || '')), 'سامر أخد كوبون من ملفّه ⇐ بالمتجر «شاركت مؤخّراً — متاح بتاريخ …» (نفس المدّة)');
  await browser.close();

  console.log('— ④ زبائن المتجر');
  ({ browser, pg, errs } = await H.open('زبائن_المتجر.html#story', { init: H.ADMIN_INIT, wait: 4500 }));
  const lt = await pg.evaluate(() => document.getElementById('list').innerText);
  ok(/من ملفّ العميل/.test(lt) && !/@-/.test(lt) && /وسيم/.test(lt), 'سجلّ الستوري: «من ملفّ العميل» بلا «@-»');
  ok(!errs.filter(real).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
