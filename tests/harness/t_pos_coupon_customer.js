// (POS-D02 · seq A1436 · المالك س874 «ممكن اعطينا الزبون خصم او حسب او كوبون من اداره العميل مباشره»)
// الكوبون اللي انعمل للزبون من «إدارة العملاء» (أو ترحيب/ستوري) لازم يبيّن بنقطة البيع لمّا ينكتب رقمه ⇐ زرّ «طبّق» بدل ما الكاشير يحفظ الكود.
const H = require('./h.js');
const crypto = require('crypto'), fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const key = d => crypto.createHash('md5').update('gmt-welcome|' + d).digest('hex');
(async () => {
  await H.seed();
  const fut = '2099-01-01T00:00:00+00:00', past = '2020-01-01T00:00:00+00:00';
  await H.call('/rest/v1/gmt_coupons', [
    { code: 'GIFT10', discount_type: 'percent', discount_value: 10, is_used: false, expires_at: fut, phone_key: key('933111222'), kind: 'gift', customer_name: 'سامر' },
    { code: 'NAME5', discount_type: 'fixed', discount_value: 5, is_used: false, expires_at: fut, customer_name: 'سامر خليل' },
    { code: 'USED1', discount_type: 'fixed', discount_value: 7, is_used: true, expires_at: fut, phone_key: key('933111222') },
    { code: 'OLD1', discount_type: 'fixed', discount_value: 7, is_used: false, expires_at: past, phone_key: key('933111222') },
    { code: 'OTHER9', discount_type: 'percent', discount_value: 9, is_used: false, expires_at: fut, phone_key: key('944000111') }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 800, wait: 7000 });
  const codes = () => pg.evaluate(() => { const b = document.getElementById('custCoupons'); return b && b.style.display !== 'none' ? [...b.querySelectorAll('[data-cust-coupon-use]')].map(x => x.getAttribute('data-cust-coupon-use')) : []; });

  /* ① رقم الزبون + اسمه ⇐ كوبونه برقمه + كوبون باسمه بالضبط · لا المستعمل ولا المنتهي ولا تبع غيره */
  await pg.evaluate(() => { document.getElementById('custName').value = 'سامر خليل'; document.getElementById('custPhone').value = '0933111222'; refreshCustOwed('0933111222'); });
  await sleep(1800);
  let c = await codes();
  ok(c.includes('GIFT10') && c.includes('NAME5') && c.length === 2, '① بيطلعوا كوبوناته الصالحة بس (برقمه + باسمه): ' + c.join(','));
  const txt = await pg.evaluate(() => document.getElementById('custCoupons').innerText);
  ok(/خصم 10%/.test(txt) && /2099-01-01/.test(txt), '② بيبيّن قيمة الخصم والصلاحيّة: ' + txt.replace(/\s+/g, ' ').slice(0, 90));

  /* ③ نقرة «طبّق» ⇐ الكود بالحقل + تحقّق + الشريط بيختفي */
  await pg.evaluate(() => document.querySelector('[data-cust-coupon-use="GIFT10"]').click()); await sleep(1500);
  const st = await pg.evaluate(() => ({ v: document.getElementById('couponCode').value, s: document.getElementById('couponStatus').innerText, box: document.getElementById('custCoupons').style.display, act: !!(window._activeCoupon || (typeof _activeCoupon !== 'undefined' && _activeCoupon)) }));
  ok(st.v === 'GIFT10' && st.box === 'none', '③ «طبّق» حطّ الكود بالحقل والشريط اختفى: ' + st.v);
  ok(!/غير موجود|مستخدَم|انتهت/.test(st.s) && st.act, '④ الكوبون انتحقّق وتفعّل: ' + st.s.slice(0, 60));

  /* ⑤ فاتورة جديدة ⇐ الشريط بيفضى · رقم تاني بلا كوبونات ⇐ ما بيطلع شي */
  await pg.evaluate(() => { clearCart(); document.getElementById('custName').value = 'زبون'; document.getElementById('custPhone').value = '0955777888'; refreshCustOwed('0955777888'); });
  await sleep(1800);
  ok((await codes()).length === 0, '⑤ زبون بلا كوبونات ⇐ ما في شريط');
  /* ⑥ ردّ قديم ما بيغطّي على الجديد (الكاشير غيّر الرقم بسرعة) */
  await pg.evaluate(() => { document.getElementById('custName').value = ''; refreshCustCoupons('0933111222'); refreshCustCoupons('0944000111'); });
  await sleep(1800);
  c = await codes();
  ok(c.join(',') === 'OTHER9', '⑥ آخر رقم انكتب هو اللي بيبيّن: ' + c.join(','));

  /* ⑦ فحص ثابت: الدالّة بالقاعدة للموظّف بس */
  const sql = fs.readFileSync(path.join(__dirname, '../../tools/sql/a1436_pos_customer_coupons.sql'), 'utf8');
  ok(/if not gmt_session_ok\(\) then return jsonb_build_object\('ok', false, 'why', 'staff_only'\)/.test(sql), '⑦ gmt_customer_coupons للموظّف بس (جلسة الخادم)');
  const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource|favicon|net::/.test(e));
  ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
