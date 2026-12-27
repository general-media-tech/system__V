// ملف الزبون بورقة موظّف الستوري: بعد معرفة الرقم ⇐ اسم · رقم · عدد الأوردرات والفواتير · المشتريات · المتبقّي · آخر ٥ + رابط واتساب (٠٩xxxxxxxx ⇐ 963…)
// وبلا إلغاء لمسار «أعطه الكوبون». بيانات زبون ثانٍ ما لازم تظهر.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const real = e => !/favicon|404|Failed to load resource|net::/i.test(e);
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_settings', [{ key: 'store_story', value: JSON.stringify({ on: true, handle: 'x', discount_type: 'fixed', discount_value: 3, min_purchase: 20, days: 14, every_days: 30 }) }]);
  await H.call('/rest/v1/gmt_orders', [
    { name: 'هادي سليم', phone: '0944555666', status: 'delivered', price: 80, branch: 'حلب', serial_code: 'STY-77', created_at: '2026-12-19T08:00:00Z' },
    { name: 'هادي سليم', phone: '+963944555666', status: 'shipped', price: 40, branch: 'حلب', serial_code: 'STY-78', created_at: '2026-12-20T08:00:00Z' },
    { name: 'غيره', phone: '0988111222', status: 'delivered', price: 999, branch: 'حلب', serial_code: 'OTHER-1', created_at: '2026-12-20T08:00:00Z' }]);
  const invs = [];
  for (let i = 1; i <= 7; i++) invs.push({ inv_number: 'INV-' + i, customer_name: 'هادي سليم', customer_phone: i % 2 ? '0944555666' : '944555666', total: 10 * i, paid_amount: i === 7 ? 20 : 10 * i, remaining_amount: i === 7 ? 50 : 0, created_at: '2026-12-0' + i + 'T10:00:00Z' });
  invs.push({ inv_number: 'INV-OTHER', customer_phone: '0988111222', total: 500, remaining_amount: 500, created_at: '2026-12-10T10:00:00Z' });
  await H.call('/rest/v1/invoices', invs);
  const CAP = "window.__wa=[];window.open=function(u){window.__wa.push(String(u));return null;};";
  const { browser, pg, errs } = await H.open('store.html?story=1&o=STY-77', { init: H.ADMIN_INIT + CAP, wait: 7000 });
  await pg.waitForSelector('[data-sg-profbox]', { timeout: 8000 }).catch(() => {});
  const t = await pg.evaluate(() => { const b = document.querySelector('[data-sg-profbox]'); return { t: b ? b.innerText : '', wa: (b && b.querySelector('a[href*="wa.me"]') || {}).href || '' }; });
  ok(/هادي سليم/.test(t.t) && /0944555666/.test(t.t), 'الاسم والرقم: ' + t.t.slice(0, 40).replace(/\n/g, ' '));
  ok(/أوردرات:\s*2\b/.test(t.t) && /فواتير:\s*7\b/.test(t.t), 'عدد الأوردرات ٢ والفواتير ٧ (الأرقام بصيغ مختلفة ومن غير الزبون الثاني)');
  ok(/\$280/.test(t.t) && /عليه:\s*\$50/.test(t.t), 'مجموع المشتريات ٢٨٠ والمتبقّي ٥٠');
  ok(/INV-7/.test(t.t) && /INV-3/.test(t.t) && !/INV-2\b/.test(t.t) && !/INV-OTHER|OTHER-1/.test(t.t), 'آخر ٥ فواتير فقط ولا بيانات زبون آخر');
  ok(/STY-77/.test(t.t) && /STY-78/.test(t.t), 'الأوردرات بالقائمة');
  ok(/wa\.me\/963944555666$/.test(t.wa), 'رابط واتساب 963…: ' + t.wa);
  // تغيير الرقم ⇒ تحديث الملف
  await pg.fill('[data-sg-phone]', '0988111222'); await pg.dispatchEvent('[data-sg-phone]', 'change'); await pg.waitForTimeout(1500);
  const t2 = await pg.evaluate(() => (document.querySelector('[data-sg-profbox]') || {}).innerText || '');
  ok(/فواتير:\s*1\b/.test(t2) && /INV-OTHER/.test(t2) && !/INV-7/.test(t2), 'تغيير الرقم ⇒ ملف الزبون الثاني');
  await pg.fill('[data-sg-phone]', '0944'); await pg.dispatchEvent('[data-sg-phone]', 'change'); await pg.waitForTimeout(500);
  ok(!(await pg.$('[data-sg-profbox]')), 'رقم ناقص ⇒ لا ملف');
  await pg.fill('[data-sg-phone]', '0944555666'); await pg.dispatchEvent('[data-sg-phone]', 'change'); await pg.waitForSelector('[data-sg-profbox]', { timeout: 5000 }).catch(() => {});
  ok(!!(await pg.$('[data-ac="sg-give"]')) && !!(await pg.$('[data-sg-value]')), 'زرّ إعطاء الكوبون سليم');
  ok(!errs.filter(real).length, 'بلا أخطاء: ' + errs.filter(real).slice(0, 2).join(' | '));
  await browser.close();
  console.log(`\nt_story_staff_profile: ${pass} ✔ / ${fails} ✘`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
