// (ORD-F11 · المالك seq 160 «النظام بلّش يعلّق … خاصّة نظام الأوردرات صلحه أو خفّف فيه») — حارس أداء:
// ٤٥٠ أوردر (مزيج حالات وشركات) ⇐ رسم الصفحة كلّها أقلّ من ٢٠٠ م.ث · بلا مهمّة طويلة > ٣٠٠ م.ث بالتحميل
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const st = ['pending', 'prepared', 'shipped', 'delivered', 'completed', 'completed', 'completed', 'returned'];
  const rows = []; for (let i = 0; i < 450; i++) rows.push({ name: 'زبون ' + i, phone: '09330' + String(10000 + i), product: 'منتج ' + (i % 30), qty: 1 + i % 3, price: 20 + i, status: st[i % st.length], branch: 'حلب', shipping_company: ['المفتي', 'سات', 'بابل', 'هافال'][i % 4], tracking_number: i % 3 ? String(200000 + i) : null, address: 'دمشق', created_at: new Date(Date.now() - i * 3600e3).toISOString(), shipped_at: new Date(Date.now() - i * 3000e3).toISOString(), carrier_live: i % 8 === 2 ? { cls: ['road', 'branch', 'got'][i % 3], status: 'حالة ' + i, status_at: '01-12-2026', changed_at: new Date().toISOString() } : null });
  for (let i = 0; i < rows.length; i += 100) await H.call('/rest/v1/gmt_orders', rows.slice(i, i + 100));
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 6000 });
  await pg.evaluate(() => { window.__lt = []; try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__lt.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true }); } catch (_) {} });
  /* نفَس بين الرسمات: الخمسة ورا بعض كانوا ينحسبوا «مهمّة طويلة» وحدة ويفشّلوا الفحص بلا سبب */
  const r = await pg.evaluate(async () => { const t = []; for (let k = 0; k < 5; k++) { const a = performance.now(); render(); t.push(Math.round(performance.now() - a)); await new Promise(z => setTimeout(z, 250)); } return { n: orders.length, t }; });
  const med = r.t.slice().sort((a, b) => a - b)[2];
  ok(r.n >= 450, 'الأوردرات انحمّلت كلّها (' + r.n + ')');
  ok(med < 200, 'رسم الصفحة كلّها: ' + med + ' م.ث (الحدّ ٢٠٠) · ' + JSON.stringify(r.t));
  await pg.waitForTimeout(3000);
  const lt = await pg.evaluate(() => window.__lt || []);
  ok(!lt.some(x => x > 300), 'بلا تعليق (مهمّة طويلة > ٣٠٠ م.ث): ' + JSON.stringify(lt.slice().sort((a, b) => b - a).slice(0, 5)));
  ok(!errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
