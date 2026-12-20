// (seq 2097 «هدول ما تحولو») صفحة الأوردرات: المجاميع وبطاقات الفروع والحجوزات بتتبع زرّ $ / S.P — عرض بس
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_fx_rates', { id: 1, pair: 'USD/SYP', source: 'manual', raw: 140, proposed: 140, approved: 140, status: 'approved', decided_by: 'النظام', decided_at: '2026-12-20T00:00:00Z' });
  await H.call('/rest/v1/gmt_orders', [
    { name: 'زبون مجموع', phone: '0933900011', status: 'pending', price: 100, branch: 'حلب', serial_code: 'OFX-1', created_at: '2026-12-20T08:00:00Z' },
    { name: 'زبون مكتمل', phone: '0933900012', status: 'completed', price: 50, branch: 'حلب', serial_code: 'OFX-2', created_at: '2026-12-19T08:00:00Z' }]);
  const A = 'try{if(!sessionStorage.__fxd){sessionStorage.__fxd=1;localStorage.removeItem("gmt_fx_rate_v1");localStorage.removeItem("gmt_disp_cur");Object.keys(localStorage).filter(k=>/^gmt_disp_cur/.test(k)).forEach(k=>localStorage.removeItem(k))}}catch(e){};';
  const a = await H.open('orders.html', { init: H.ADMIN_INIT + A, w: 1366, h: 900, mobile: false, wait: 6000 });
  const pg = a.pg;
  await pg.waitForFunction(() => document.querySelector('[data-fx-disp="syp"]') && /\$/.test((document.getElementById('grandTotal') || {}).textContent || ''), null, { timeout: 8000 }).catch(() => {});
  const read = () => pg.evaluate(() => ({ g: document.getElementById('grandTotal').textContent, p: document.getElementById('sumPending').textContent, c: document.getElementById('sumCompleted').textContent, res: (document.getElementById('res-stat-total') || {}).textContent || '' }));
  let s = await read();
  ok(/\$/.test(s.g) && !/S\.P/.test(s.g), 'بالدولار أوّلاً: ' + JSON.stringify(s));
  await pg.evaluate(() => document.querySelector('[data-fx-disp="syp"]').click());
  await pg.waitForTimeout(900);
  s = await read();
  ok(/S\.P/.test(s.g) && !/\$/.test(s.g), 'كبسة S.P ⇒ الإجمالي بالليرة: ' + s.g);
  ok(/S\.P/.test(s.p) && /S\.P/.test(s.c), 'بطاقات الحالات بالليرة: ' + s.p + ' · ' + s.c);
  ok(/S\.P/.test(s.res) || s.res === '', 'إحصاء الحجوزات بيتبع: ' + s.res);
  const cards = await pg.evaluate(() => [...document.querySelectorAll('[data-due-line], .text-red')].map(e => e.textContent).filter(t => /\d/.test(t)).slice(0, 6));
  ok(cards.some(t => /S\.P/.test(t)), 'سعر البطاقات بالليرة: ' + JSON.stringify(cards));
  const left = await pg.evaluate(() => [...document.querySelectorAll('body *')].filter(e => !e.children.length && /\$\s?\d|\d\s?\$/.test(e.textContent) && e.offsetParent).map(e => (e.id || e.className.toString().slice(0, 30)) + '=' + e.textContent.trim().slice(0, 40)).slice(0, 8));
  ok(!left.length, 'ولا مبلغ ظاهر بالدولار بعد S.P: ' + JSON.stringify(left));
  await pg.evaluate(() => document.querySelector('[data-fx-disp="usd"]').click());
  await pg.waitForTimeout(900);
  s = await read();
  ok(/\$/.test(s.g) && /\$/.test(s.c), 'رجعة $ ⇒ رجعت المجاميع دولار: ' + s.g);
  const errs = (a.errors || []).filter(e => !/favicon|ERR_|net::/.test(e));
  ok(!errs.length, 'بلا أخطاء JS: ' + errs.slice(0, 2).join(' | '));
  await a.browser.close();
  console.log(`\nt_orders_fx_disp: ${pass} ✔ / ${fails} ✘`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
