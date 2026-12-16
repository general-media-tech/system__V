// (HOME · B1983 «احصرها عادي») النقطة الحمرا/«لم تجرّبها» بس لتحديثات آخر ٧ أيّام — القديم بيضلّ بـ«ما الجديد» بلا نقطة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('home.html', { init: H.ADMIN_INIT + ";window.GMT_WN_TRY_DAYS=7;try{localStorage.removeItem('gmt_wn_tried')}catch(_){}", w: 1366, h: 900, wait: 5000, mobile: false });
  const r = await pg.evaluate(() => {
    const N = GMTWhatsNew.news, U = new Set(GMTWhatsNew.untried());
    const age = x => (Date.now() - Date.parse(x.at)) / 864e5;
    return { has: Array.isArray(N) && N.length > 100, fresh: U.size, old: N.filter(x => age(x) > 8 && U.has(x.v)).length, recent: N.filter(x => age(x) <= 7 && x.v >= 57).length };
  });
  ok(r.has, 'GMTWhatsNew يكشف news/untried للفحص');
  if (r.has) {
    ok(r.old === 0, 'بند أقدم من ٧ أيّام ما بيعدّ «لم تجرّبها» (' + r.old + ')');
    ok(r.fresh > 0 && r.fresh <= r.recent, 'الحديث بس: ' + r.fresh + ' من ' + r.recent + ' (بدل مئات)');
    ok(r.fresh < 200, 'العدد معقول (<٢٠٠): ' + r.fresh);
  }
  const real = errs.filter(e => !/Failed to load resource|favicon/.test(e)); ok(!real.length, 'بلا أخطاء جافاسكربت: ' + real.slice(0, 2).join(' | '));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
