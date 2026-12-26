// (seq B1328 · STO-D10 + D11 + D12) «حسابي» بالمتجر · كوبون منّا لحساب الزبون · «شارك ستوري وخذ كوبون»
// ① الإدارة: الكوبونات ⇐ «📸 ستوري وخذ كوبون» (حسابنا من رابط إنستغرام الشركة الموجود · تشغيل بلا قيمة مرفوض · رابط ?story=1)
// ② ملفّ العميل ⇐ «🎟️ كوبون خصم» ⇐ ☑️ «لحسابه بالمتجر + إشعار» ⇐ الكوبون مربوط برقمه المشفّر + إشعار · بلا رقم ⇐ ما في خانة
// ③ المتجر ⇐ أيقونة «حسابي»: كوبوناته كلّها (هديّة منّا + ترحيب) · «استعمله» ⇐ السلّة بالكود · الزائر ⇐ «تسجيل»
// ④ الستوري: صورة + اسم الحساب ⇐ طلب «قيد المراجعة» (مرّة وحدة) ⇐ الموظّف من «زبائن المتجر» ⇐ موافقة ⇐ كوبون S- بحسابه + إشعار · رفض بسبب
const H = require('./h.js');
const crypto = require('crypto');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const real = e => !/favicon|404|Failed to load resource|net::/i.test(e);
const key = d => crypto.createHash('md5').update('gmt-welcome|' + d).digest('hex');
const REG = (ep, nm) => "try{ localStorage.removeItem('gmt_session'); localStorage.setItem('gmt_store_push_ep','" + ep + "'); localStorage.setItem('gmt_store_reg', JSON.stringify({name:'" + nm + "',at:Date.now()})); localStorage.setItem('gmt_store_installed','1'); }catch(e){}";
const GUEST = "try{ localStorage.removeItem('gmt_session'); localStorage.removeItem('gmt_store_push_ep'); localStorage.removeItem('gmt_store_reg'); }catch(e){}";
const fut = d => new Date(Date.now() + d * 864e5).toISOString();
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_store', [{ id: 1, banners: [], categories: [{ id: 'c1', name: 'حقائب' }],
    products: [{ id: 'p1', name: 'حقيبة', price: 40, images: ['logo.jpg'], specs: [{ label: 'x', value: 'y' }], category_ids: ['c1'] }] }]);
  await H.call('/rest/v1/gmt_subscribers', [{ endpoint: 'ep-S', p256dh: 'x', auth: 'y', phone_key: key('944111222'), customer_name: 'سامر' },
                                            { endpoint: 'ep-R', p256dh: 'x', auth: 'y', phone_key: key('955222333'), customer_name: 'رنا' }]);
  await H.call('/rest/v1/gmt_coupons', [{ id: 1, code: 'W-AAA111', discount_type: 'percent', discount_value: 10, is_used: false, kind: 'welcome', phone_key: key('944111222'), scope: 'acc', expires_at: fut(5) },
                                        { id: 2, code: 'W-OLD', discount_type: 'fixed', discount_value: 5, is_used: true, kind: 'welcome', phone_key: key('944111222') }]);

  console.log('— ① الإدارة: ستوري وخذ كوبون');
  let { browser, pg, errs } = await H.open('admin_pos.html?tab=coupons', { init: H.ADMIN_INIT, wait: 5500 });
  await pg.evaluate(() => { try { renderCoupons(); } catch (_) {} }); await pg.waitForTimeout(1000);
  ok(await pg.evaluate(() => !!document.querySelector('[data-story-cfg-open]')), 'الكوبونات فيها «📸 ستوري وخذ كوبون»');
  await pg.click('[data-story-cfg-open]'); await pg.waitForTimeout(900);
  ok(await pg.evaluate(() => document.getElementById('st-handle').value === 'canon_general_media_tech963' && /store\.html\?story=1&src=story$/.test(document.getElementById('st-link').value)),
    'حسابنا من رابط إنستغرام الشركة الموجود بالنظام · رابط للزبون store.html?story=1');
  await pg.evaluate(() => { document.getElementById('st-on').checked = true; }); await pg.click('[data-story-save]'); await pg.waitForTimeout(600);
  let db = await H.call('/__dump');
  ok(!(db.gmt_settings || []).some(r => r.key === 'store_story'), 'تشغيل بلا قيمة كوبون ⇐ مرفوض');
  await pg.evaluate(() => { document.getElementById('st-val').value = '3'; document.getElementById('st-handle').value = 'https://www.instagram.com/canon_general_media_tech963?igsh=x'; });
  await pg.click('[data-story-save]'); await pg.waitForTimeout(900);
  db = await H.call('/__dump');
  const cfg = JSON.parse(((db.gmt_settings || []).find(r => r.key === 'store_story') || {}).value || '{}');
  ok(cfg.on && cfg.handle === 'canon_general_media_tech963' && cfg.discount_value === 3 && cfg.days === 14 && cfg.every_days === 30 && cfg.scope === 'acc', 'الحفظ: الرابط الكامل بيتحوّل لاسم الحساب · 3$ · ١٤ يوم · مرّة كلّ ٣٠ يوم');
  ok((db.gmt_audit || []).some(a => a.action === 'store_story_set'), 'الإعداد بسجلّ التدقيق');

  console.log('— ② كوبون منّا لحساب الزبون');
  await pg.evaluate(() => openCouponForCustomer('زبون بلا رقم', '')); await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => !document.getElementById('cp-attach')), 'بلا رقم ⇐ ما في خانة «لحسابه بالمتجر»');
  await pg.evaluate(() => openCouponForCustomer('سامر', '0944111222')); await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => document.getElementById('cp-attach') && document.getElementById('cp-attach').checked), 'من ملفّ العميل برقم ⇐ ☑️ «أضفه لحسابه بالمتجر وابعتله إشعار» محدّدة');
  await pg.evaluate(() => { document.getElementById('cp-code').value = 'GIFT7'; document.getElementById('cp-val').value = '7'; setCpType('fixed'); });
  await pg.evaluate(() => saveCoupon()); await pg.waitForTimeout(1200);
  db = await H.call('/__dump');
  const g = (db.gmt_coupons || []).find(c => c.code === 'GIFT7') || {};
  ok(g.phone_key === key('944111222') && g.kind === 'gift' && Number(g.discount_value) === 7 && (db.gmt_mk_camps || []).some(c => c.source === 'gift' && c.target_keys[0] === key('944111222')),
    'الكوبون GIFT7 انربط برقمه المشفّر (هديّة) + إشعار «لديك كوبون خصم جديد»');
  ok(require('fs').readFileSync(__dirname + '/../../admin_pos.html', 'utf8').includes("openCouponForCustomer('${escH(cust.name)}','${escH(String(cust.phone||'')"), 'زرّ «🎟️ كوبون خصم» بقائمة العملاء بيمرّر الرقم');
  ok(!errs.filter(real).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();

  console.log('— ③ المتجر: حسابي');
  ({ browser, pg, errs } = await H.open('store.html', { init: GUEST, wait: 5500 }));
  await pg.click('[data-action="account"]'); await pg.waitForTimeout(600);
  ok(await pg.evaluate(() => !!document.querySelector('#gmt-acc[data-gmt-modal] [data-ac="reg"]')), 'زائر غير مسجّل ⇐ «حسابي» بيطلب التسجيل');
  await browser.close();
  ({ browser, pg, errs } = await H.open('store.html', { init: REG('ep-S', 'سامر'), wait: 5500 }));
  await pg.click('[data-action="account"]'); await pg.waitForTimeout(1200);
  const acc = await pg.evaluate(() => ({ cps: [...document.querySelectorAll('[data-ac-coupon]')].map(x => x.getAttribute('data-ac-coupon')), txt: document.getElementById('gmt-acc').innerText }));
  ok(acc.cps.length === 2 && acc.cps.includes('GIFT7') && acc.cps.includes('W-AAA111') && !acc.cps.includes('W-OLD'), 'كوبوناته: الهديّة منّا + الترحيب (المستعمل ما بيطلع): ' + acc.cps.join('، '));
  ok(/هديّة من GMT/.test(acc.txt) && /هديّة الترحيب/.test(acc.txt) && /على الإكسسوارات/.test(acc.txt) && /استعملت 1 كوبوناً/.test(acc.txt) && /شارك ستوري واحصل على كوبون قد يصل إلى 3\$/.test(acc.txt), 'نوع كلّ كوبون وشروطه · «استعملت 1» · «شارك ستوري واحصل على 3$»');
  await pg.click('[data-ac="use"][data-code="GIFT7"]'); await pg.waitForTimeout(900);
  ok(await pg.evaluate(() => document.getElementById('cart-modal').classList.contains('active') && document.getElementById('store-coupon-code').value === 'GIFT7' && !document.getElementById('gmt-acc')), '«استعمله» ⇐ السلّة مفتوحة والكود مكتوب');
  await pg.evaluate(() => closeModal('cart-modal'));

  console.log('— ④ الستوري');
  await pg.evaluate(() => GMTStoreAccount.story()); await pg.waitForTimeout(800);
  ok(await pg.evaluate(() => /@canon_general_media_tech963/.test(document.getElementById('gmt-acc').innerText) && !!document.querySelector('#gmt-acc[data-gmt-modal="store-story"] [data-ac="img"]')), 'خطوات الستوري: صورة · اذكر @حسابنا · اسم حسابك');
  await pg.click('[data-ac="img"]'); await pg.waitForTimeout(1500);
  ok(await pg.evaluate(() => { const i = document.querySelector('#gmt-acc img.ac-prev'); return !!i && /^blob:/.test(i.src); }), 'صورة الستوري انعملت (١٠٨٠×١٩٢٠ بالشعار) ونزلت');
  await pg.fill('[data-ac-handle]', 'سامر'); await pg.click('[data-ac="claim"]'); await pg.waitForTimeout(500);
  db = await H.call('/__dump');
  ok(!(db.gmt_story_claims || []).length, 'اسم حساب بالعربي ⇐ مرفوض قبل الإرسال');
  await pg.fill('[data-ac-handle]', '@Samer.Photo'); await pg.click('[data-ac="claim"]'); await pg.waitForTimeout(900);
  db = await H.call('/__dump');
  let cl = db.gmt_story_claims || [];
  ok(cl.length === 1 && cl[0].handle === 'samer.photo' && cl[0].status === 'pending' && cl[0].phone_key === key('944111222') && /تم استلام طلبك/.test(await pg.evaluate(() => document.getElementById('gmt-acc').innerText)),
    'طلب ستوري «قيد المراجعة» (@samer.photo) + «تم استلام طلبك»');
  await pg.evaluate(() => GMTStoreAccount.story()); await pg.waitForTimeout(800);
  ok(/قيد المراجعة/.test(await pg.evaluate(() => (document.querySelector('[data-ac-story-state]') || {}).textContent || '')), 'فتحه مرّة تانية ⇐ «طلبك قيد المراجعة» (بلا طلب تاني)');
  ok(!errs.filter(real).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();
  // رنا كمان بتبعت طلب (لنجرّب الرفض)
  await H.call('/rest/v1/rpc/gmt_story_claim', { p_endpoint: 'ep-R', p_handle: 'rana_x' });

  ({ browser, pg, errs } = await H.open('زبائن_المتجر.html#story', { init: H.ADMIN_INIT, wait: 4500 }));
  ok(await pg.evaluate(() => document.querySelectorAll('[data-st-row]').length === 2 && /\(2\)/.test(document.getElementById('st-n').textContent) && /samer\.photo/.test(document.getElementById('list').innerText)), 'زبائن المتجر ⇐ «📸 طلبات الستوري (2)» مع رابط حساب كلّ واحد');
  await pg.click('[data-st-ok="1"]'); await pg.waitForTimeout(300); ok(/اكتب مبلغ الكوبون/.test(await pg.textContent('#msg')), '(2900) موافقة بلا مبلغ ⇐ مرفوضة'); await pg.fill('[data-st-val="1"]', '2.5'); await pg.click('[data-st-ok="1"]'); await pg.waitForTimeout(1000);
  await pg.fill('[data-st-note="2"]', 'الستوري ما فيه ذكر لحسابنا'); await pg.click('[data-st-no="2"]'); await pg.waitForTimeout(1000);
  db = await H.call('/__dump');
  cl = db.gmt_story_claims;
  const sc = (db.gmt_coupons || []).find(c => c.kind === 'story') || {};
  ok(cl[0].status === 'approved' && /^S-[0-9A-F]{6}$/.test(sc.code) && sc.phone_key === key('944111222') && Number(sc.discount_value) === 2.5 && cl[0].coupon_code === sc.code && cl[0].decided_by,
    '✅ موافقة ⇐ كوبون ' + sc.code + ' (2.5$) بحساب سامر · مين وافق');
  ok(cl[1].status === 'rejected' && cl[1].note === 'الستوري ما فيه ذكر لحسابنا' && (db.gmt_mk_camps || []).filter(c => c.source === 'story').length === 2, '❌ رفض بسبب ⇐ إشعار للزبونة · وإشعار «كوبونك جاهز» لسامر');
  ok(['story_approve', 'story_reject'].every(a => (db.gmt_audit || []).some(x => x.action === a)), 'القرارين بسجلّ التدقيق');
  ok(!errs.filter(real).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();

  ({ browser, pg, errs } = await H.open('store.html?open=account', { init: REG('ep-S', 'سامر'), wait: 6500 }));
  const acc2 = await pg.evaluate(() => ({ cps: [...document.querySelectorAll('[data-ac-coupon]')].map(x => x.getAttribute('data-ac-coupon')), txt: (document.getElementById('gmt-acc') || {}).innerText || '' }));
  ok(acc2.cps.includes(sc.code) && /مكافأة مشاركة الستوري/.test(acc2.txt) && /متاح مجدّداً بتاريخ/.test(acc2.txt), 'رابط الإشعار ?open=account ⇐ «حسابي» فيه كوبون الستوري · والعرض «متاح مجدّداً بتاريخ …» (مرّة كلّ ٣٠ يوم)');
  const again = await H.call('/rest/v1/rpc/gmt_story_claim', { p_endpoint: 'ep-S', p_handle: 'samer.photo' });
  ok(again && again.why === 'wait', 'طلب ستوري تاني قبل ٣٠ يوم ⇐ مرفوض من القاعدة');
  await browser.close();
  ({ browser, pg, errs } = await H.open('store.html?story=1', { init: GUEST, wait: 6500 }));
  ok(await pg.evaluate(() => !!document.querySelector('#gmt-acc[data-gmt-modal="store-story"] [data-ac="reg"]')), 'رابط الستوري ?story=1 لزائر غير مسجّل ⇐ «سجّل حسابك أوّلاً»');
  ok(!errs.filter(real).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
