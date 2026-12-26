// (seq 2098) المالك: «الزبون اللي بنبيعه بنعطيه رساله اوردر فيها رابط انه يحط ستوري تعلموا كيف وايضا نفس الرابط ولكن من جهاز
//   الادمن او جهاز الموظف يفتح وينشا له الكوبون بعد ما الشخص يشاركنا ستوري … ندخل على محادثته وندخل من نفس الرابط … ما لقيت هذا الشيء»
// ① رسالة الأوردر + رسالة ما بعد الاستلام فيهن store.html?story=1&o=<رقم الأوردر>
// ② رسالة نقطة البيع بعد البيع فيها &inv=<رقم الفاتورة>
// ③ نفس الرابط من جهاز موظّف ⇐ «أعطه كوبون الستوري» معبّى من الأوردر ⇐ كوبون + واتساب برقمه
// ④ نفس الرابط من جهاز الزبون ⇐ مسار الزبون (ما بيشوف ورقة الموظّف)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const real = e => !/favicon|404|Failed to load resource|net::/i.test(e);
const CAP = "window.__wa=[];window.open=function(u){window.__wa.push(String(u));return null;};";
const waText = u => { const m = /[?&]text=([^&#;]*)/.exec(u); return m ? decodeURIComponent(m[1]) : ''; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_settings', [{ key: 'store_story', value: JSON.stringify({ on: true, handle: 'canon_general_media_tech963', discount_type: 'fixed', discount_value: 3, min_purchase: 20, days: 14, every_days: 30 }) }]);
  await H.call('/rest/v1/gmt_orders', [{ name: 'هادي سليم', phone: '0944555666', status: 'delivered', price: 80, branch: 'حلب', serial_code: 'STY-77', created_at: '2026-12-19T08:00:00Z' }]);
  const src = f => require('fs').readFileSync(__dirname + '/../../' + f, 'utf8');

  console.log('— ① رسائل الأوردرات');
  let { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 5500 });
  const m = await pg.evaluate(() => { const o = { name: 'هادي سليم', phone: '0944555666', serial_code: 'STY-77', id: 5 }; return { l: storyLinkFor(o), after: afterDeliveryText(o) }; });
  ok(/store\.html\?story=1&o=STY-77$/.test(m.l), 'رابط الستوري بيحمل رقم الأوردر: ' + m.l);
  ok(m.after.includes(m.l), 'رسالة ما بعد الاستلام فيها الرابط');
  ok(/const cUrl = storyLinkFor\(o\)/.test(src('orders.html')), 'رسالة تأكيد الطلب بتستعمل نفس الرابط');
  await browser.close();

  console.log('— ② نقطة البيع');
  ok(/'store\.html\?story=1' \+ \(inv && inv\.id \? '&inv='/.test(src('admin_pos.html')), 'رسالة ما بعد البيع ⇐ الرابط برقم الفاتورة');

  console.log('— ③ جهاز الموظّف');
  ({ browser, pg, errs } = await H.open('store.html?story=1&o=STY-77', { init: H.ADMIN_INIT + CAP, wait: 7000 }));
  await pg.waitForSelector('[data-gmt-modal="store-story-staff"] [data-sg-phone]', { timeout: 8000 }).catch(() => {});
  let st = await pg.evaluate(() => ({ n: (document.querySelector('[data-sg-name]') || {}).value, p: (document.querySelector('[data-sg-phone]') || {}).value, t: (document.getElementById('gmt-acc') || {}).innerText || '' }));
  ok(st.n === 'هادي سليم' && st.p === '0944555666', 'الورقة معبّاية من الأوردر: ' + st.n + ' · ' + st.p);
  ok(/أوردر STY-77/.test(st.t) && /أعطه الكوبون/.test(st.t), 'فيها رقم الأوردر وزرّ «أعطه الكوبون»');
  /* seq 2114: زبون غير مسجّل بالمتجر ⇒ تأكيد قبل الإعطاء (لا = ما بينعمل كوبون) */
  const dlg = []; pg.once('dialog', d => { dlg.push(d.message()); d.dismiss(); });
  await pg.fill('[data-sg-value]', '٢'); await pg.fill('[data-sg-handle]', 'hadi.s'); await pg.click('[data-ac="sg-give"]'); await pg.waitForTimeout(1200);
  ok(dlg.length === 1 && /مو مسجّل/.test(dlg[0]) && /الإشعارات/.test(dlg[0]) && !(await pg.$('[data-sg-done]')), 'غير مسجّل ⇒ سؤال «لسّا مو مسجّل…الإشعارات» والرفض ما بيعمل كوبون: ' + JSON.stringify(dlg).slice(0, 120));
  pg.once('dialog', d => d.accept()); await pg.click('[data-ac="sg-give"]');
  await pg.waitForSelector('[data-sg-done]', { timeout: 6000 }).catch(() => {});
  const code = await pg.evaluate(() => { const c = document.querySelector('[data-sg-done] code'); return c ? c.textContent : ''; });
  const db = await H.call('/__dump');
  const cp = (db.gmt_coupons || []).find(c => c.kind === 'story' && c.code === code);
  ok(!!code && !!cp, 'انعمل كوبون ستوري: ' + code);
  await pg.click('[data-ac="sg-wa"]'); await pg.waitForTimeout(400);
  const wa = await pg.evaluate(() => (window.__wa || []).slice());
  ok(wa.length >= 1 && /963944555666/.test(wa[wa.length - 1]) && waText(wa[wa.length - 1]).includes(code), 'واتساب لرقمه وفيه الكود');
  ok(!errs.filter(real).length, 'بلا أخطاء: ' + errs.filter(real).slice(0, 2).join(' | '));
  await browser.close();

  console.log('— ④ جهاز الزبون');
  ({ browser, pg, errs } = await H.open('store.html?story=1&o=STY-77', { init: "try{localStorage.removeItem('gmt_session')}catch(e){}", wait: 6500 }));
  await pg.waitForTimeout(1500);
  const cust = await pg.evaluate(() => ({ staff: !!document.querySelector('[data-gmt-modal="store-story-staff"]'), story: !!document.querySelector('[data-gmt-modal="store-story"]') }));
  ok(!cust.staff && cust.story, 'الزبون بيشوف شرح الستوري — مو ورقة الموظّف: ' + JSON.stringify(cust));
  await browser.close();

  console.log(`\nt_story_staff_link: ${pass} ✔ / ${fails} ✘`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
