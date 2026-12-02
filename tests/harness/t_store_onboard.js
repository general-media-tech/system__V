// (seq B1298 · TASK-B0613 · STO-F01/F05–F08) حملة المتجر م١:
// «اول ما يفتحه الشخص فورا يطلب منه تفعيل اشعارات ويطلب منه تثبيت التطبيق … بكبسه زر» + «ملفات ترحيبيه مثل تيمو»
// ① شاشة «أهلاً فيك» (data-gmt-modal) · لاحقاً ⇐ ترجع بعد أيام · ② آيفون: التثبيت أوّل + ٣ خطوات + سهم · إنستغرام ⇐ «افتح بالمتصفّح»
// ③ مرفوضة ⇐ خطوات الإعدادات · ④ أندرويد: نافذة التثبيت الأصلية بكبسة · ⑤ الإشعارات: اشتراك حقيقي بالأنواع الأربعة
// ⑥ الكوبون من القاعدة الرئيسية (كان «غير موجود» دايماً) + ختم عند الإرسال (مرّة وحدة) · ⑦ هديّة الترحيب: أوّل طلب للرقم فقط
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const GUEST = `try{ localStorage.removeItem('gmt_session'); }catch(e){}`;
const UA = ua => `;Object.defineProperty(navigator,'userAgent',{get:()=>${JSON.stringify(ua)}});`;
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';
const INSTA = ANDROID + ' Instagram 330.0.0.0';
const PUSH = perm => `;(function(){ window.__subs=[]; window.Notification = function(){}; Notification.permission=${JSON.stringify(perm)};
  Notification.requestPermission = async () => { Notification.permission = 'granted'; return 'granted'; };
  window.PushManager = function(){};
  const reg = { active: { postMessage(){} }, pushManager: { getSubscription: async () => null, subscribe: async () => ({ toJSON: () => ({ endpoint: 'https://push.example/e1', keys: { p256dh: 'p', auth: 'a' } }) }) } };
  try { Object.defineProperty(navigator, 'serviceWorker', { get: () => ({ getRegistration: async () => reg, register: async () => reg, ready: Promise.resolve(reg), getRegistrations: async () => [], addEventListener(){}, controller: null }) }); } catch(_) {} })();`;
const sheet = pg => pg.evaluate(() => { const b = document.getElementById('gmt-ob'); return b ? { modal: b.getAttribute('data-gmt-modal'), txt: b.innerText, gift: !!b.querySelector('[data-ob-gift]'), order: [...b.querySelectorAll('[data-ob-notif],[data-ob-install]')].map(x => x.hasAttribute('data-ob-notif') ? 'n' : 'i').join('') } : null; });

(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_store', [{ id: 1, categories: [{ id: 'c1', name: 'كاميرات' }, { id: 'c2', name: 'حقائب' }], products: Array.from({ length: 6 }, (_, i) => ({ id: 's' + i, name: 'منتج ' + i, price: 30 + i, category_ids: ['c2'], images: [] })), banners: [] }]);
  await H.call('/rest/v1/gmt_settings', [{ key: 'store_welcome', value: JSON.stringify({ on: true, title: 'هديّة أهلاً وسهلاً', discount_type: 'percent', discount_value: 10, min_purchase: 20, max_uses: 0 }) }]);
  await H.call('/rest/v1/gmt_coupons', [{ id: 1, code: 'SAVE5', discount_type: 'fixed', discount_value: 5, is_used: false }]);

  console.log('— ① أوّل فتح (أندرويد) + لاحقاً');
  let { browser, pg, errs } = await H.open('store.html?onboard=1', { init: GUEST + UA(ANDROID) + PUSH('default'), wait: 6500 });
  let s = await sheet(pg);
  ok(!!s && s.modal === 'store-onboard', 'شاشة «أهلاً فيك» طلعت لحالها أوّل ما فتح المتجر (data-gmt-modal)');
  ok(s && /تفعيل الإشعارات/.test(s.txt) && /تثبيت التطبيق/.test(s.txt) && /General Media Tech/.test(s.txt), 'فيها الخطوتين (تفعيل الإشعارات · تثبيت التطبيق) تحت شعار الشركة');
  ok(s && s.gift && /10%/.test(s.txt) && /الإكسسوارات/.test(s.txt), 'عرض الترحيب ظاهر: «خصم 10% على الإكسسوارات في أوّل طلب»: ' + (s && (s.txt.match(/خصم[^\n]*/) || [''])[0]));
  ok(await pg.evaluate(() => /ابقَ على اطلاع بالعروض/.test((document.getElementById('notif-prompt') || {}).innerHTML || '')), 'البطاقة القديمة «هل تريد إشعارات العروض؟» (إذن محلّي بلا اشتراك) صارت مدخل الشاشة الجديدة');
  /* ⑤ الإشعارات بكبسة: اشتراك حقيقي */
  const subs = [];
  await pg.route('**/functions/v1/marketing', async r => { const b = JSON.parse(r.request().postData() || '{}'); subs.push(b); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b.action === 'key' ? { ok: true, key: 'BAAA' } : { ok: true }) }); });
  await pg.click('#gmt-ob [data-ob-act="notif"]'); await pg.waitForTimeout(900);
  const set = subs.find(b => b.action === 'sub_set');
  ok(!!set && JSON.stringify(set.topics) === JSON.stringify(['offers', 'new_products', 'discounts', 'restock']) && set.source === 'store_onboard', 'كبسة «فعّل» ⇐ اشتراك حقيقي بالخادم: العروض · الجديد · التخفيضات · وصول البضاعة');
  s = await sheet(pg);
  ok(s && /مفعّلة —/.test(s.txt), 'بعد التفعيل الخطوة صارت ✓ «مفعّلة»');
  /* ④ أندرويد: نافذة التثبيت الأصلية */
  await pg.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window.__prompted = 1; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.dispatchEvent(e); });
  await pg.waitForTimeout(300);
  await pg.click('#gmt-ob [data-ob-act="install"]'); await pg.waitForTimeout(600);
  ok(await pg.evaluate(() => window.__prompted === 1), 'أندرويد: «ثبّت» ⇐ نافذة التثبيت الأصلية بكبسة');
  s = await sheet(pg);
  ok(s && /تمّ الإعداد بنجاح/.test(s.txt) && /متابعة التسوّق/.test(s.txt), 'الخطوتين ✓ ⇐ «تمّ الإعداد بنجاح» وزرّ «متابعة التسوّق»');
  await browser.close();

  ({ browser, pg } = await H.open('store.html?onboard=1', { init: GUEST + UA(ANDROID) + PUSH('default'), wait: 6000 }));
  await pg.click('#gmt-ob [data-ob-act="later"]'); await pg.waitForTimeout(300);
  const st = await pg.evaluate(() => JSON.parse(localStorage.getItem('gmt_store_ob_v1') || '{}'));
  ok(!(await sheet(pg)) && st.later === 1 && st.nextAt > Date.now() + 2 * 864e5, '«لاحقاً» ⇐ بتسكر وبترجع بعد ٣ أيام (مو كلّ فتحة)');
  ok(await pg.evaluate(() => { GMTStoreOnboard.open(); return !!document.getElementById('gmt-ob'); }), 'البطاقة الصغيرة بالقائمة بتفتحها بأيّ وقت');
  await browser.close();

  console.log('— ② آيفون (سفاري بلا تثبيت)');
  ({ browser, pg } = await H.open('store.html?onboard=1', { init: GUEST + UA(IPHONE), wait: 6000 }));
  s = await sheet(pg);
  ok(s && s.order === 'in', 'آيفون: «ثبّت» أوّل وبعدين الإشعارات (الإشعارات ما بتشتغل إلّا من التطبيق المثبَّت): ' + (s && s.order));
  ok(s && /ثبّت التطبيق أولاً/.test(s.txt), 'خطوة الإشعارات بتقول «ثبّت أوّل وبعدين فعّل من جوّا التطبيق»');
  await pg.click('#gmt-ob [data-ob-act="install"]'); await pg.waitForTimeout(400);
  ok(await pg.evaluate(() => !!document.querySelector('[data-ob-ioshelp]') && /إضافة إلى الشاشة الرئيسية/.test(document.querySelector('[data-ob-ioshelp]').innerText) && !!document.getElementById('gmt-ob-arrow')), '«ثبّت» ⇐ ٣ خطوات سفاري + سهم بيأشّر على زرّ المشاركة');
  await browser.close();

  console.log('— ③ متصفّح إنستغرام + إشعارات مرفوضة');
  ({ browser, pg } = await H.open('store.html?onboard=1', { init: GUEST + UA(INSTA) + PUSH('denied'), wait: 6000 }));
  s = await sheet(pg);
  ok(s && /فتح في المتصفّح/.test(s.txt), 'من جوّا إنستغرام ⇐ زرّ «فتح في المتصفّح» (ما بيقدر يثبّت من جوّاه)');
  ok(s && /طريقة التفعيل/.test(s.txt) && /الأذونات/.test(s.txt), 'الإشعارات مرفوضة قبل ⇐ خطوات الإعدادات لأندرويد بالضبط');
  await browser.close();

  console.log('— ⑥ الكوبون + ⑦ هديّة الترحيب');
  ({ browser, pg, errs } = await H.open('store.html', { init: GUEST + UA(ANDROID), wait: 6000 }));
  ok(!(await sheet(pg)), 'الاختبارات الآلية (webdriver) بلا ?onboard=1 ⇐ ما بتطلع لحالها (ما بتغطّي اختبارات المتجر)');
  const cart = async items => pg.evaluate(it => { store.cart = it; try { renderCartItems(); } catch (_) {} }, items);
  await cart([{ id: 's1', name: 'منتج 1', price: 31, qty: 1 }]);
  await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => /10%/.test((document.getElementById('store-welcome-hint') || {}).innerText || '')), 'السلّة: سطر «🎁 هديّة الترحيب» ظاهر');
  await pg.evaluate(() => { document.getElementById('store-coupon-code').value = 'SAVE5'; return validateStoreCoupon(); }); await pg.waitForTimeout(400);
  ok(/✅/.test(await pg.evaluate(() => document.getElementById('store-coupon-status').textContent)), 'الكوبون SAVE5 انقبل (كان «❌ غير موجود» لأنّو بيسأل قاعدة المتجر)');
  await pg.evaluate(() => submitOrder('زبون', '0933000111', 'دمشق', '', 'cod')); await pg.waitForTimeout(1500);
  let db = await H.call('/__dump');
  const cp = (db.gmt_coupons || []).find(c => c.code === 'SAVE5');
  const o1 = (db.gmt_orders || []).slice(-1)[0] || {};
  ok(cp && cp.is_used === true && /^ORD-/.test(cp.order_ref || ''), 'إرسال الطلب ⇐ الكوبون انختم بالقاعدة بمرجع الطلب (ما بينستعمل مرّة ثانية)');
  ok(Math.abs(Number(o1.price) - 27) < 0.01 && /🎟️ كوبون SAVE5/.test(o1.notes || ''), 'الأوردر: 31 − 5 + 1 توصيل = 27$ وملاحظته فيها «🎟️ كوبون SAVE5» للموظّف: ' + o1.price);
  await cart([{ id: 's2', name: 'منتج 2', price: 32, qty: 1 }]);
  await pg.evaluate(() => { document.getElementById('store-coupon-code').value = 'SAVE5'; return validateStoreCoupon(); }); await pg.waitForTimeout(400);
  ok(/مستخدَم/.test(await pg.evaluate(() => document.getElementById('store-coupon-status').textContent)), 'نفس الكوبون مرّة ثانية ⇐ «❌ مستخدَم مسبقاً»');
  /* ⑦ هديّة الترحيب: رقم جديد */
  await pg.evaluate(() => { document.getElementById('store-coupon-code').value = ''; return validateStoreCoupon(); });
  await cart([{ id: 's3', name: 'منتج 3', price: 40, qty: 1 }]);
  await pg.evaluate(() => submitOrder('زبونة جديدة', '0944000222', 'حلب', '', 'cod')); await pg.waitForTimeout(1500);
  db = await H.call('/__dump');
  const o2 = (db.gmt_orders || []).slice(-1)[0] || {};
  const w = (db.gmt_coupons || []).filter(c => c.kind === 'welcome');
  ok(w.length === 1 && Math.abs(Number(o2.price) - 37) < 0.01 && /🎁 هديّة الترحيب W-/.test(o2.notes || ''), 'رقم جديد ⇐ الهديّة انطبقت تلقائياً: 40 − 10% + 1 = 37$ وانسجّلت كوبون W-…: ' + o2.price);
  await cart([{ id: 's4', name: 'منتج 4', price: 34, qty: 1 }]);
  await pg.evaluate(() => submitOrder('زبونة جديدة', '+963 944 000 222', 'حلب', '', 'cod')); await pg.waitForTimeout(1500);
  db = await H.call('/__dump');
  const o3 = (db.gmt_orders || []).slice(-1)[0] || {};
  ok(Math.abs(Number(o3.price) - 35) < 0.01 && (db.gmt_coupons || []).filter(c => c.kind === 'welcome').length === 1, 'نفس الرقم (بصيغة ثانية) ⇐ ما في هديّة ثانية: 34 + 1 = 35$');
  await cart([{ id: 's5', name: 'منتج 5', price: 35, qty: 1 }]);
  await pg.evaluate(() => submitOrder('زبون قديم', '0933000111', 'دمشق', '', 'cod')); await pg.waitForTimeout(1500);
  db = await H.call('/__dump');
  ok((db.gmt_coupons || []).filter(c => c.kind === 'welcome').length === 1, 'زبون إله طلب قبل ⇐ ما بياخد هديّة الترحيب');
  ok(!errs.filter(e => !/favicon|404|Failed to load resource|net::/i.test(e)).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();

  console.log('— ⑨ نطاق الخصم (seq B1300): الإكسسوارات بس · أو الأجهزة بحدّ أقصى 25$');
  ({ browser, pg, errs } = await H.open('store.html', { init: GUEST + UA(ANDROID), wait: 6000 }));
  const CAM = { id: 'cam1', name: 'كاميرا R50', price: 300, qty: 1, category_ids: ['c1'] }, BAG = { id: 'bag1', name: 'حقيبة', price: 40, qty: 1, category_ids: ['c2'] };
  await pg.evaluate(it => { store.cart = it; renderCartItems(); }, [CAM, BAG]); await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => storeIsMainDevice(store.cart[0]) && !storeIsMainDevice(store.cart[1])), 'الكاميرا = جهاز رئيسي (قسم «كاميرات») · الحقيبة = إكسسوار');
  await pg.evaluate(() => submitOrder('زبون كاميرا', '0955000333', 'حمص', '', 'cod')); await pg.waitForTimeout(1500);
  db = await H.call('/__dump');
  let o4 = (db.gmt_orders || []).slice(-1)[0] || {};
  ok(Math.abs(Number(o4.price) - 337) < 0.01, '«الإكسسوارات بس»: كاميرا 300 + حقيبة 40 ⇐ الخصم 10% على الحقيبة بس (4$) ⇐ 337$: ' + o4.price);
  await browser.close();
  await H.call('/rest/v1/gmt_settings?key=eq.store_welcome', { value: JSON.stringify({ on: true, title: 'عرض الترحيب', discount_type: 'percent', discount_value: 10, min_purchase: 20, scope: 'cap', main_cap: 25 }) }, 'PATCH');
  ({ browser, pg, errs } = await H.open('store.html', { init: GUEST + UA(ANDROID), wait: 6000 }));
  await pg.evaluate(it => { store.cart = it; renderCartItems(); }, [CAM, BAG]); await pg.waitForTimeout(500);
  await pg.evaluate(() => submitOrder('زبون كاميرا ٢', '0955000444', 'حمص', '', 'cod')); await pg.waitForTimeout(1500);
  db = await H.call('/__dump');
  o4 = (db.gmt_orders || []).slice(-1)[0] || {};
  ok(Math.abs(Number(o4.price) - 312) < 0.01, '«الكلّ والأجهزة ≤ 25$»: الكاميرا 10% = 30 ⇐ 25 + الحقيبة 4 = 29$ ⇐ 312$: ' + o4.price);
  await browser.close();

  console.log('— ⑩ تطبيق المتجر مستقلّ + الدومين الجديد');
  ({ browser, pg } = await H.open('home.html?app=store', { init: GUEST, wait: 3000 }));
  ok(/store\.html/.test(pg.url()), 'تطبيق المتجر ما بيفتح النظام: home.html?app=store ⇐ ' + pg.url().replace(/^.*\//, ''));
  await pg.goto(H.BASE + 'orders.html', { waitUntil: 'domcontentloaded' }).catch(() => {}); await pg.waitForTimeout(1500);
  ok(/store\.html/.test(pg.url()), 'من جوّا التطبيق: أيّ صفحة نظام (الأوردرات) ⇐ بترجع للمتجر');
  await pg.goto(H.BASE + 'track_order.html', { waitUntil: 'domcontentloaded' }).catch(() => {}); await pg.waitForTimeout(1200);
  ok(/track_order\.html/.test(pg.url()), 'صفحات الزبون (التتبّع) بتنفتح عادي من جوّا التطبيق');
  await browser.close();
  ({ browser, pg } = await H.open('store.html', { init: GUEST + `;try{localStorage.setItem('gmt_public_site_base','https://shop.example.com/');localStorage.setItem('gmt_public_site_base_at',String(Date.now()));}catch(e){}`, wait: 2500 }));
  ok(/^https:\/\/shop\.example\.com\/store\.html/.test(pg.url()), 'يوم الدومين: المتجر على العنوان القديم ⇐ بيتحوّل للموقع الجديد: ' + pg.url());
  await browser.close();

  console.log('— ⑧ إعداد العرض من الكوبونات (نقطة البيع)');
  await H.call('/__reset'); await H.seed();
  ({ browser, pg, errs } = await H.open('admin_pos.html?tab=coupons', { init: H.ADMIN_INIT, wait: 5500 }));
  await pg.evaluate(() => { try { renderCoupons(); } catch (_) {} }); await pg.waitForTimeout(1200);
  ok(await pg.evaluate(() => !!document.querySelector('[data-welcome-open]')), 'تبويب الكوبونات فيه زرّ «🎁 عرض الترحيب بالمتجر»');
  await pg.click('[data-welcome-open]'); await pg.waitForTimeout(800);
  await pg.evaluate(() => { document.getElementById('sw-on').checked = true; document.getElementById('sw-type').value = 'fixed'; document.getElementById('sw-val').value = '7'; document.getElementById('sw-min').value = '60'; document.getElementById('sw-uses').value = '200'; });
  await pg.click('[data-welcome-save]'); await pg.waitForTimeout(1000);
  db = await H.call('/__dump');
  const cfg = JSON.parse(((db.gmt_settings || []).find(r => r.key === 'store_welcome') || {}).value || '{}');
  ok(cfg.on === true && cfg.discount_type === 'fixed' && cfg.discount_value === 7 && cfg.min_purchase === 60 && cfg.max_uses === 200, 'الحفظ ⇐ gmt_settings.store_welcome: 7$ فوق 60$ لأوّل 200 زبون');
  ok((db.gmt_audit || []).some(a => a.action === 'store_welcome_set'), 'التعديل بينسجّل بسجلّ التدقيق');
  await browser.close();

  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
