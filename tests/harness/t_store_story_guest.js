// (STO-D16a · المالك seq 1462 + 2103) «شارك ستوري»: الزائر بلا تسجيل يشوف التعليمات فوراً (صوّر · انشر واذكر @حسابنا · سجّل بالاسم ورقم الهاتف)
// + زرّ كاميرا ستوري إنستغرام + صفحتنا + نسخ التاغ — والتسجيل خطوة تانية بعد النشر. بلا بيانات زبائن.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const real = e => !/favicon|404|Failed to load resource|net::/i.test(e);
const GUEST = "try{ localStorage.removeItem('gmt_session'); localStorage.removeItem('gmt_store_reg'); localStorage.removeItem('gmt_store_push_ep'); localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now())); }catch(e){}" +
  "window.__nav=[];window.__opened=[];window.open=function(u){window.__opened.push(String(u));return null;};window.GMTOpenExt=function(u){window.__opened.push(String(u));};";
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_store', [{ id: 1, banners: [], categories: [{ id: 'c1', name: 'حقائب' }],
    products: [{ id: 'p1', name: 'حقيبة', price: 40, images: ['logo.jpg'], specs: [{ label: 'x', value: 'y' }], category_ids: ['c1'] }] }]);
  await H.call('/rest/v1/gmt_settings', [{ key: 'store_story', value: JSON.stringify({ on: true, handle: 'gmt.shop', discount_type: 'fixed', discount_value: 5, every_days: 30 }) }]);

  console.log('— ① الزائر بلا تسجيل');
  let { browser, pg, errs } = await H.open('store.html?story=1', { init: GUEST, w: 390, h: 844, mobile: true, wait: 6500 });
  await pg.waitForSelector('[data-gmt-modal="store-story"] [data-ac-step="post"]', { timeout: 8000 }).catch(() => {});
  const t = await pg.evaluate(() => { const e = document.querySelector('[data-gmt-modal="store-story"]'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
  ok(/شارك ستوري واحصل على كوبون قد يصل إلى/.test(t) && /5/.test(t), 'العنوان والمكافأة ظاهرين فوراً: ' + t.slice(0, 70));
  ok(/@gmt\.shop/.test(t) && /منشن|الإشارة/.test(t), 'التعليمات فيها حسابنا @gmt.shop وطلب الإشارة (منشن)');
  ok(/سجّل/.test(t) && /الاسم ورقم الهاتف/.test(t) && /بعد نشر الستوري/.test(t), 'خطوة التسجيل بعد النشر: «الاسم ورقم الهاتف»');
  ok(!/بيانات|كلمة السر|رمز التحقق/.test(t), 'ما في طلب تحقّق زايد (اسم ورقم بس)');
  const btns = await pg.evaluate(() => [...document.querySelectorAll('[data-gmt-modal="store-story"] [data-ac]')].map(b => b.getAttribute('data-ac')));
  ok(['insta-cam', 'insta-page', 'copy-tag', 'reg'].every(k => btns.includes(k)), 'الأزرار: كاميرا · صفحتنا · نسخ التاغ · تسجيل ' + JSON.stringify(btns));
  ok(!/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(t), 'شاشة الزبون بلا إيموجي');

  console.log('— ② الأزرار');
  await pg.click('[data-ac="insta-page"]'); await pg.waitForTimeout(300);
  let op = await pg.evaluate(() => window.__opened.slice());
  ok(op.some(u => /instagram\.com\/gmt\.shop/.test(u)), 'صفحتنا ⇐ instagram.com/gmt.shop: ' + JSON.stringify(op));
  ok(await pg.evaluate(() => typeof GMTStoreAccount === 'object'), 'GMTStoreAccount محمّل');
  await pg.click('[data-ac="copy-tag"]'); await pg.waitForTimeout(400);
  ok(!(await pg.evaluate(() => /تعذّر/.test((document.querySelector('[data-gmt-modal="store-story"]') || {}).innerText || ''))), 'نسخ التاغ ما كسّر الشاشة');
  await pg.click('[data-ac="reg"]'); await pg.waitForTimeout(1200);
  ok(await pg.evaluate(() => !!document.getElementById('gmt-ob')), 'زرّ التسجيل ⇐ نافذة «أهلاً فيك» (اسم ورقم)');
  ok(!errs.filter(real).length, 'بلا أخطاء: ' + errs.filter(real).slice(0, 2).join(' | '));
  await browser.close();

  console.log('— ③ العرض مطفي');
  await H.seed();
  await H.call('/rest/v1/gmt_store', [{ id: 1, banners: [], categories: [{ id: 'c1', name: 'حقائب' }],
    products: [{ id: 'p1', name: 'حقيبة', price: 40, images: ['logo.jpg'], specs: [{ label: 'x', value: 'y' }], category_ids: ['c1'] }] }]);
  await H.call('/rest/v1/gmt_settings', [{ key: 'store_story', value: JSON.stringify({ on: false, handle: 'gmt.shop', discount_type: 'fixed', discount_value: 5 }) }]);
  ({ browser, pg, errs } = await H.open('store.html?story=1', { init: GUEST, w: 390, h: 844, mobile: true, wait: 6500 }));
  await pg.waitForTimeout(1500);
  const off = await pg.evaluate(() => { const e = document.querySelector('[data-gmt-modal="store-story"]'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
  ok(/غير متاح/.test(off) && !/data-ac="reg"/.test(await pg.content().then(c => (c.match(/<div id="gmt-acc"[\s\S]*?<\/div><\/div>/) || [''])[0])), 'العرض مطفي ⇐ «غير متاح حالياً» بلا زرّ تسجيل: ' + off.slice(0, 60));
  await browser.close();

  console.log(`\nt_store_story_guest: ${pass} ✔ / ${fails} ✘`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
