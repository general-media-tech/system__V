// (A1916 · المالك: «ما في مربع للمجهّزة بانتظار الشحن») مربع «محضّرة · بانتظار الشحن» بإحصائيات الأوردرات + دخولها بالمجموع الكلّي
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const base = { phone: '0933000700', product: 'كاميرا', qty: 1, branch: 'حلب', address: 'دمشق', shipping_company: 'المفتي' };
  await H.call('/rest/v1/gmt_orders', [
    { ...base, name: 'P1', price: 100, collect_amount: 100, status: 'pending' }, { ...base, name: 'R1', price: 80, collect_amount: 80, status: 'prepared' },
    { ...base, name: 'R2', price: 40, collect_amount: 40, status: 'prepared' }, { ...base, name: 'S1', price: 60, collect_amount: 60, status: 'shipped', tracking_number: '123456' }]);
  const { browser, pg, errs } = await H.open('orders.html', { w: 390, h: 844, wait: 5000, init: H.ADMIN_INIT });
  const v = await pg.evaluate(() => ({ p: sumPending.textContent, r: sumPrepared.textContent, s: sumShipped.textContent, g: grandTotal.textContent, box: !!document.querySelector('[data-stat-tab="prepared"]') }));
  ok(v.box, 'مربع «محضّرة» موجود');
  ok(v.p === '$100' && v.r === '$120' && v.s === '$60', 'قيد التجهيز $100 · محضّرة $120 · في الطريق $60: ' + JSON.stringify(v));
  ok(v.g === '$280', 'المجموع الكلّي يشمل المحضّرة ($280): ' + v.g);
  await pg.evaluate(() => { document.getElementById('stats-detail').classList.remove('hidden'); document.querySelector('[data-stat-tab="prepared"]').click(); });
  await pg.waitForTimeout(500);
  ok(await pg.evaluate(() => currentTab === 'prepared'), 'الضغط على المربع ⇐ تبويب «محضّرة»');
  const real = errs.filter(x => !/Failed to load|status of/.test(x)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
