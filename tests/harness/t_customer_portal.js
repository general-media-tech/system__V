// (WEB-D03 م١) مدخل خدمات واحد بلا تسجيل دخول: المتجر · التتبّع · الكفالة · التوظيف · الدعم — كلّها من الصفحة العامّة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('site.html', { w: 1100, h: 800, wait: 3000 });
  const hrefs = await pg.$$eval('#svc-grid a', as => as.map(a => a.getAttribute('href') || ''));
  for (const need of ['store.html', 'track_order.html', 'search.html', 'hiring.html']) ok(hrefs.some(h => h.indexOf(need) === 0), 'بطاقة خدمة تفتح ' + need);
  ok(!(await pg.$('input[type=password]')), 'لا تسجيل دخول مطلوب بالمدخل');
  const m = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
  ok(m.sw <= m.iw, 'بلا طفح أفقي');
  const real = errs.filter(x => !/Failed to load|status of|AudioContext/.test(x)); ok(!real.length, 'لا أخطاء JS ' + JSON.stringify(real.slice(0, 1)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
