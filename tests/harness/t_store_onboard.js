// (seq B1298 · TASK-B0613 · STO-F01/F05–F08) حملة المتجر م١:
// «اول ما يفتحه الشخص فورا يطلب منه تفعيل اشعارات ويطلب منه تثبيت التطبيق … بكبسه زر» + «ملفات ترحيبيه مثل تيمو»
// ① شاشة «أهلاً فيك» (data-gmt-modal) · لاحقاً ⇐ ترجع بعد أيام · ② آيفون: التثبيت أوّل + ٣ خطوات + سهم · إنستغرام ⇐ «افتح بالمتصفّح»
// ③ مرفوضة ⇐ خطوات الإعدادات · ④ أندرويد: نافذة التثبيت الأصلية بكبسة · ⑤ الإشعارات: اشتراك حقيقي بالأنواع الأربعة
// ⑥ الكوبون من القاعدة الرئيسية (كان «غير موجود» دايماً) + ختم عند الإرسال (مرّة وحدة) · ⑦ (B1301) تسجيل + إشعارات ⇐ زبون جديد + كوبون شخصي أسبوع بينطبق لحالو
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
const sheet = pg => pg.evaluate(() => { const b = document.getElementById('gmt-ob'); return b ? { modal: b.getAttribute('data-gmt-modal'), txt: b.innerText, gift: !!b.querySelector('[data-ob-gift]'), order: [...b.querySelectorAll('[data-ob-reg],[data-ob-install]')].map(x => x.hasAttribute('data-ob-reg') ? 'r' : 'i').join('') } : null; });

/* الإنترو الجديد (seq 2232) بيسبق الشاشة ومدّته بتختلف حسب الجهاز ⇒ منستنّى الشاشة نفسها مو وقتاً ثابتاً */
const up = pg => pg.waitForSelector('#gmt-ob', { timeout: 15000 }).then(() => pg.waitForTimeout(500)).catch(() => {});
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_store', [{ id: 1, categories: [{ id: 'c1', name: 'كاميرات' }, { id: 'c2', name: 'حقائب' }], products: Array.from({ length: 6 }, (_, i) => ({ id: 's' + i, name: 'منتج ' + i, price: 30 + i, category_ids: ['c2'], images: [] })), banners: [] }]);
  await H.call('/rest/v1/gmt_settings', [{ key: 'store_welcome', value: JSON.stringify({ on: true, title: 'هديّة أهلاً وسهلاً', discount_type: 'percent', discount_value: 10, min_purchase: 20, max_uses: 0 }) }]);
  await H.call('/rest/v1/gmt_coupons', [{ id: 1, code: 'SAVE5', discount_type: 'fixed', discount_value: 5, is_used: false }]);

  const MK = async pg => { const subs = []; await pg.route('**/functions/v1/marketing', async r => { const b = JSON.parse(r.request().postData() || '{}'); subs.push(b); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b.action === 'key' ? { ok: true, key: 'BAAA' } : { ok: true }) }); }); return subs; };
  const regIn = (pg, n, p) => pg.evaluate(([n, p]) => GMTStoreOnboard.register(n, p), [n, p]);
  const lastOrder = async () => ((await H.call('/__dump')).gmt_orders || []).slice(-1)[0] || {};

  console.log('— ① أوّل فتح (أندرويد): تسجيل + إشعارات ⇐ زبون جديد + كوبون أسبوع (seq B1301)');
  let { browser, pg, errs } = await H.open('store.html?onboard=1', { init: GUEST + UA(ANDROID) + PUSH('default'), wait: 6500 });
  await up(pg);
  let s = await sheet(pg);
  ok(!!s && s.modal === 'store-onboard', 'شاشة «مرحباً بك» طلعت لحالها أوّل ما فتح المتجر (data-gmt-modal)');
  ok(s && /إنشاء حساب/.test(s.txt) && /لديّ حساب/.test(s.txt) && /تثبيت التطبيق/.test(s.txt) && /General Media Tech/.test(s.txt) && /سجّل واحصل على كوبون خصم/.test(s.txt), 'نموذج رسمي (B1317): «سجّل واحصل على كوبون خصم» · إنشاء حساب / لديّ حساب · تثبيت التطبيق — تحت شعار الشركة');
  ok(await pg.evaluate(() => !!document.querySelector('#gmt-ob [data-ob-city]') && document.querySelector('#gmt-ob [data-ob-consent]').checked && /\+963/.test(document.querySelector('#gmt-ob .ob-ph').textContent)), 'الحقول: الاسم · الموبايل (+963) · المدينة · موافقة العروض');
  ok(s && s.gift && /10%/.test(s.txt) && /الإكسسوارات/.test(s.txt) && /أسبوع/.test(s.txt), 'عرض الترحيب ظاهر: «خصم 10% على الإكسسوارات … صالح لمدّة أسبوع»');
  ok(await pg.evaluate(() => /سجّل واحصل على كوبون الترحيب/.test((document.getElementById('notif-prompt') || {}).innerHTML || '')), 'البطاقة الصغيرة بالقائمة: «سجّل واحصل على كوبون الترحيب»');
  const subs = await MK(pg);
  await pg.click('#gmt-ob [data-ob-act="register"]'); await pg.waitForTimeout(400);
  ok(/اسمك/.test(await pg.evaluate(() => document.querySelector('#gmt-ob [data-ob-err]').textContent)), 'بلا اسم ⇐ «اكتب اسمك الكامل» (ما بيتسجّل)');
  await pg.fill('#gmt-ob [data-ob-name]', 'رنا الأحمد'); await pg.fill('#gmt-ob [data-ob-phone]', '0966 111 222'); await pg.selectOption('#gmt-ob [data-ob-city]', 'حلب');
  await pg.click('#gmt-ob [data-ob-act="register"]'); await pg.waitForTimeout(1200); await pg.waitForFunction(() => !document.getElementById('gmt-intro-vid'), null, { timeout: 12000 }); await pg.waitForTimeout(900);
  const set = subs.find(b => b.action === 'sub_set');
  ok(!!set && JSON.stringify(set.topics) === JSON.stringify(['offers', 'new_products', 'discounts', 'restock']), 'التسجيل ⇐ اشتراك إشعارات حقيقي: العروض · الجديد · التخفيضات · وصول البضاعة');
  let db = await H.call('/__dump');
  const wc = (db.gmt_coupons || []).filter(c => c.kind === 'welcome');
  const days = wc[0] ? (Date.parse(wc[0].expires_at + (/Z$/.test(wc[0].expires_at) ? '' : 'Z')) - Date.now()) / 864e5 : 0;
  ok(wc.length === 1 && !wc[0].is_used && days > 6.9 && days < 7.1, 'زبون جديد ⇐ كوبون شخصي ' + (wc[0] || {}).code + ' صالح ٧ أيام (مو مستعمل)');
  const cu = (db.gmt_customers || []).find(c => /966111222/.test(String(c.phone || '').replace(/\D/g, '')));
  ok(cu && cu.signup_at && cu.city === 'حلب' && cu.source === 'store_signup' && cu.signup_coupon === (wc[0] || {}).code, 'انسجّل عندنا كزبون: سجلّ الزبائن + المدينة + وقت التسجيل + كوبونه (لشاشة «زبائن المتجر»)');
  s = await sheet(pg);
  ok(s && /كوبون الترحيب الخاصّ بك/.test(s.txt) && s.txt.indexOf((wc[0] || {}).code) !== -1 && /صالح حتى/.test(s.txt), 'الشاشة بتعرض الكوبون وتاريخ انتهائه: «يُطبَّق تلقائياً في سلّتك»');
  await pg.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window.__prompted = 1; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.dispatchEvent(e); });
  await pg.waitForTimeout(300);
  await pg.click('#gmt-ob [data-ob-act="install"]'); await pg.waitForTimeout(600);
  ok(await pg.evaluate(() => window.__prompted === 1), 'أندرويد: «تثبيت» ⇐ نافذة التثبيت الأصلية بكبسة');
  s = await sheet(pg);
  ok(s && /تمّ الإعداد بنجاح/.test(s.txt) && /متابعة التسوّق/.test(s.txt), 'كلّو ✓ ⇐ «تمّ الإعداد بنجاح» وزرّ «متابعة التسوّق»');
  /* ⑦ الكوبون الشخصي بينطبق لحالو بالسلّة ⇐ بينختم بالطلب */
  await pg.click('#gmt-ob [data-ob-act="close"]');
  await pg.evaluate(() => { store.cart = [{ id: 's3', name: 'حقيبة صغيرة', price: 40, qty: 1, category_ids: ['c2'] }]; renderCartItems(); }); await pg.waitForTimeout(1200);
  ok(await pg.evaluate(() => /✅|كوبون نشط/.test(document.getElementById('store-coupon-status').textContent) && /^W-/.test(document.getElementById('store-coupon-code').value)), 'السلّة: كوبون الترحيب انطبق لحالو (' + await pg.evaluate(() => document.getElementById('store-coupon-code').value + ' | ' + document.getElementById('store-coupon-status').textContent) + ')');
  await pg.evaluate(() => submitOrder('رنا الأحمد', '0966111222', 'حلب', '', 'cod')); await pg.waitForTimeout(1500);
  db = await H.call('/__dump'); let o = await lastOrder();
  ok(Math.abs(Number(o.price) - 38) < 0.01 && /🎁 هديّة الترحيب W-/.test(o.notes || '') && (db.gmt_coupons || []).find(c => c.kind === 'welcome').is_used === true, 'الطلب: 40 − 10% + رسم الأوردر 2 = 38$ · الكوبون انختم · ملاحظة الأوردر «🎁 هديّة الترحيب»: ' + o.price);
  ok(await pg.evaluate(() => !localStorage.getItem('gmt_store_wcoupon')), 'بعد الطلب الكوبون انشال من الجهاز');
  const again = await regIn(pg, 'رنا الأحمد', '+963 966 111 222');
  ok(again.ok && !again.coupon && again.why === 'had_welcome', 'نفس الرقم (بصيغة ثانية) بيسجّل مرّة ثانية ⇐ ما في كوبون ثاني');
  await browser.close();

  /* «لديّ حساب»: جهاز ثاني بنفس الرقم ⇐ دخول بالرقم بس */
  ({ browser, pg } = await H.open('store.html?onboard=1', { init: GUEST + UA(ANDROID) + PUSH('granted') + ";localStorage.setItem('gmt_store_push_on','1');", wait: 6000 }));
  await up(pg);
  await MK(pg);
  await pg.click('#gmt-ob [data-ob-act="mode-login"]'); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => !document.querySelector('#gmt-ob [data-ob-name]') && !!document.querySelector('#gmt-ob [data-ob-phone]') && /تسجيل الدخول/.test(document.querySelector('#gmt-ob [data-ob-act="register"]').textContent)), '«لديّ حساب» ⇐ الرقم بس وزرّ «تسجيل الدخول»');
  await pg.fill('#gmt-ob [data-ob-phone]', '0999 000 111'); await pg.click('#gmt-ob [data-ob-act="register"]'); await pg.waitForTimeout(900);
  ok(/غير مسجَّل/.test(await pg.evaluate(() => document.querySelector('#gmt-ob [data-ob-err]').textContent)), 'رقم مو مسجّل ⇐ «هذا الرقم غير مسجَّل لدينا — أنشئ حساباً جديداً»');
  await pg.fill('#gmt-ob [data-ob-phone]', '966111222'); await pg.click('#gmt-ob [data-ob-act="register"]'); await pg.waitForTimeout(1200);
  ok(await pg.evaluate(() => /مرحباً رنا الأحمد/.test(document.getElementById('gmt-ob').innerText)), 'الدخول بالرقم ⇐ «مرحباً رنا الأحمد» (اسمه من سجلّ الزبائن)');
  await browser.close();

  ({ browser, pg } = await H.open('store.html?onboard=1', { init: GUEST + UA(ANDROID) + PUSH('default'), wait: 6000 }));
  await up(pg);
  await pg.click('#gmt-ob [data-ob-act="later"]'); await pg.waitForTimeout(300);
  const st = await pg.evaluate(() => JSON.parse(localStorage.getItem('gmt_store_ob_v1') || '{}'));
  ok(!(await sheet(pg)) && st.later === 1 && st.nextAt > Date.now() + 2 * 864e5, '«لاحقاً» ⇐ بتسكر وبترجع بعد ٣ أيام (مو كلّ فتحة)');
  await browser.close();
  ({ browser, pg } = await H.open('store.html', { init: GUEST + UA(ANDROID) + PUSH('default') + `;localStorage.setItem('gmt_ob_force','1');`, wait: 9000 }));
  await up(pg);
  ok(!!(await sheet(pg)), 'زائر أوّل مرّة ⇐ الشاشة بتطلع لحالها');
  await browser.close();
  ({ browser, pg } = await H.open('store.html', { init: GUEST + UA(ANDROID) + PUSH('default') + `;localStorage.setItem('gmt_ob_force','1');localStorage.setItem('gmt_store_reg','{"name":"س","at":1}');`, wait: 9000 }));
  ok(!(await sheet(pg)), 'مسجَّل قبل ⇐ ما بتطلع لحالها مرّة ثانية («لاول مره» بس)');
  await browser.close();

  console.log('— ② آيفون (سفاري بلا تثبيت)');
  ({ browser, pg } = await H.open('store.html?onboard=1', { init: GUEST + UA(IPHONE), wait: 6000 }));
  await up(pg);
  s = await sheet(pg);
  ok(s && s.order === 'ir', 'آيفون: «تثبيت» أوّل وبعدين التسجيل (الإشعارات ما بتشتغل إلّا من التطبيق المثبَّت): ' + (s && s.order));
  ok(s && /ثبّت التطبيق أولاً/.test(s.txt) && await pg.evaluate(() => document.querySelector('#gmt-ob [data-ob-act="register"]').disabled), 'التسجيل مقفول لحتى يثبّت ويفتح من التطبيق');
  await pg.click('#gmt-ob [data-ob-act="install"]'); await pg.waitForTimeout(400);
  ok(await pg.evaluate(() => !!document.querySelector('[data-ob-ioshelp]') && /إضافة إلى الشاشة الرئيسية/.test(document.querySelector('[data-ob-ioshelp]').innerText) && !!document.getElementById('gmt-ob-arrow')), '«تثبيت» ⇐ ٣ خطوات Safari + مؤشّر لزرّ المشاركة');
  await browser.close();

  console.log('— ③ متصفّح إنستغرام + إشعارات مرفوضة');
  ({ browser, pg } = await H.open('store.html?onboard=1', { init: GUEST + UA(INSTA) + PUSH('denied'), wait: 6000 }));
  await up(pg);
  s = await sheet(pg);
  ok(s && /فتح في المتصفّح/.test(s.txt), 'من جوّا إنستغرام ⇐ زرّ «فتح في المتصفّح» (ما بيقدر يثبّت من جوّاه)');
  ok(s && /طريقة التفعيل/.test(s.txt) && /الأذونات/.test(s.txt), 'الإشعارات مرفوضة قبل ⇐ خطوات الإعدادات لأندرويد بالضبط');
  await browser.close();

  console.log('— ⑥ كوبون عادي من المتجر + زبون قديم');
  ({ browser, pg, errs } = await H.open('store.html', { init: GUEST + UA(ANDROID) + PUSH('default'), wait: 6000 }));
  ok(!(await sheet(pg)), 'الاختبارات الآلية (webdriver) بلا ?onboard=1 ⇐ ما بتطلع لحالها (ما بتغطّي اختبارات المتجر)');
  const cart = async items => pg.evaluate(it => { store.cart = it; try { renderCartItems(); } catch (_) {} }, items);
  await cart([{ id: 's1', name: 'منتج 1', price: 31, qty: 1 }]);
  await pg.waitForTimeout(600);
  ok(await pg.evaluate(() => /سجّل واحصل على الكوبون/.test((document.getElementById('store-welcome-hint') || {}).innerText || '')), 'السلّة لغير المسجَّل: «عرض الترحيب … سجّل واحصل على الكوبون»');
  await pg.evaluate(() => { document.getElementById('store-coupon-code').value = 'SAVE5'; return validateStoreCoupon(); }); await pg.waitForTimeout(400);
  ok(/✅|كوبون نشط/.test(await pg.evaluate(() => document.getElementById('store-coupon-status').textContent)), 'الكوبون SAVE5 انقبل (كان «❌ غير موجود» لأنّو بيسأل قاعدة المتجر)');
  await pg.evaluate(() => submitOrder('زبون', '0933000111', 'دمشق', '', 'cod')); await pg.waitForTimeout(1500);
  db = await H.call('/__dump');
  const cp = (db.gmt_coupons || []).find(c => c.code === 'SAVE5');
  const o1 = await lastOrder();
  ok(cp && cp.is_used === true && /^ORD-/.test(cp.order_ref || ''), 'إرسال الطلب ⇐ الكوبون انختم بالقاعدة بمرجع الطلب (ما بينستعمل مرّة ثانية)');
  ok(Math.abs(Number(o1.price) - 28) < 0.01 && /🎟️ كوبون SAVE5/.test(o1.notes || ''), 'الأوردر: 31 − 5 + رسم الأوردر 2 = 28$ وملاحظته فيها «🎟️ كوبون SAVE5» للموظّف: ' + o1.price);
  await cart([{ id: 's2', name: 'منتج 2', price: 32, qty: 1 }]);
  await pg.evaluate(() => { document.getElementById('store-coupon-code').value = 'SAVE5'; return validateStoreCoupon(); }); await pg.waitForTimeout(400);
  ok(/مستخدَم/.test(await pg.evaluate(() => document.getElementById('store-coupon-status').textContent)), 'نفس الكوبون مرّة ثانية ⇐ «❌ مستخدَم مسبقاً»');
  await MK(pg);
  const oldc = await regIn(pg, 'زبون قديم', '0933000111');
  ok(oldc.ok && !oldc.coupon && oldc.why === 'old_customer', 'زبون إله طلب قبل بيسجّل ⇐ ما بياخد كوبون الترحيب («فقط الزبون الاول مره»)');
  ok(!errs.filter(e => !/favicon|404|Failed to load resource|net::/i.test(e)).length, 'بلا أخطاء صفحة: ' + errs.slice(0, 2).join(' | '));
  await browser.close();

  console.log('— ⑨ نطاق الخصم (seq B1300): الإكسسوارات بس · أو الأجهزة بحدّ أقصى 25$');
  const CAM = { id: 'cam1', name: 'كاميرا R50', price: 300, qty: 1, category_ids: ['c1'] }, BAG = { id: 'bag1', name: 'حقيبة', price: 40, qty: 1, category_ids: ['c2'] };
  const scoped = async (name, phone) => {
    const r = await H.open('store.html', { init: GUEST + UA(ANDROID) + PUSH('default'), wait: 6000 }); await MK(r.pg);
    await regIn(r.pg, name, phone);
    await r.pg.evaluate(it => { store.cart = it; renderCartItems(); }, [CAM, BAG]); await r.pg.waitForTimeout(1200);
    const main = await r.pg.evaluate(() => storeIsMainDevice(store.cart[0]) && !storeIsMainDevice(store.cart[1]));
    await r.pg.evaluate(([n, p]) => submitOrder(n, p, 'حمص', '', 'cod'), [name, phone]); await r.pg.waitForTimeout(1500);
    await r.browser.close(); return { main, o: await lastOrder() };
  };
  let sc = await scoped('زبون كاميرا', '0955000333');
  ok(sc.main, 'الكاميرا = جهاز رئيسي (قسم «كاميرات») · الحقيبة = إكسسوار');
  ok(Math.abs(Number(sc.o.price) - 338) < 0.01, '«الإكسسوارات بس»: كاميرا 300 + حقيبة 40 ⇐ الخصم 10% على الحقيبة بس (4$) + رسم 2 ⇐ 338$: ' + sc.o.price);
  await H.call('/rest/v1/gmt_settings?key=eq.store_welcome', { value: JSON.stringify({ on: true, title: 'عرض الترحيب', discount_type: 'percent', discount_value: 10, min_purchase: 20, scope: 'cap', main_cap: 25 }) }, 'PATCH');
  sc = await scoped('زبون كاميرا ٢', '0955000444');
  ok(Math.abs(Number(sc.o.price) - 313) < 0.01, '«الكلّ والأجهزة ≤ 25$»: الكاميرا 10% = 30 ⇐ 25 + الحقيبة 4 = 29$ + رسم 2 ⇐ 313$: ' + sc.o.price);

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
  await pg.evaluate(() => { document.getElementById('sw-on').checked = true; document.getElementById('sw-type').value = 'fixed'; document.getElementById('sw-val').value = '7'; document.getElementById('sw-min').value = '60'; document.getElementById('sw-uses').value = '200'; document.getElementById('sw-days').value = '10'; });
  await pg.click('[data-welcome-save]'); await pg.waitForTimeout(1000);
  db = await H.call('/__dump');
  const cfg = JSON.parse(((db.gmt_settings || []).find(r => r.key === 'store_welcome') || {}).value || '{}');
  ok(cfg.on === true && cfg.discount_type === 'fixed' && cfg.discount_value === 7 && cfg.min_purchase === 60 && cfg.max_uses === 200 && cfg.days === 10 && cfg.scope === 'acc', 'الحفظ ⇐ gmt_settings.store_welcome: 7$ فوق 60$ لأوّل 200 زبون · صلاحية 10 أيام · الإكسسوارات بس');
  ok((db.gmt_audit || []).some(a => a.action === 'store_welcome_set'), 'التعديل بينسجّل بسجلّ التدقيق');
  await browser.close();

  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
