// (CRIT-Y04) بعد ما تتسكّر جولة «شو هالزرّ» لازم الكبسة توصل للزرّ اللي تحتها، والجولة بترجع تفتح عادي
const H = require('./h.js'); let f = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) f++; };
(async () => {
  await H.seed();
  for (const w of [390, 1366]) {
    const { browser, pg, errs } = await H.open('admin_pos.html', { w, h: 900, admin: true, wait: 2500 });
    const at = () => pg.evaluate(() => { const b = document.querySelector('[data-gmt-hints] [data-h="next"]'); if (!b) return null; const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, e = document.elementFromPoint(x, y); return { x, y, mine: !!(e && e.closest('[data-gmt-hints]')) }; });
    for (const round of [1, 2]) {
      await pg.evaluate(() => { GMTHints.tour(); }); await pg.waitForTimeout(900);
      const a = await at(); ok(a && a.mine, w + ' · ' + round + ': الجولة مفتوحة وأزرارها بتنكبس');
      await pg.evaluate(() => document.querySelector('[data-gmt-hints] [data-h="end"]').click()); await pg.waitForTimeout(400);
      const z = await at(); ok(!z || !z.mine, w + ' · ' + round + ': بعد الإغلاق الكبسة بتوصل للصفحة');
    }
    await pg.evaluate(() => { GMTHints.tour(); document.querySelector('[data-gmt-hints] [data-h="end"]') && document.querySelector('[data-gmt-hints] [data-h="end"]').click(); }); await pg.waitForTimeout(600);
    const q = await at(); ok(!q || !q.mine, w + ': إغلاق فوري قبل ما تنرسم ⇐ ما بترجع تطلع');
    ok(!errs.filter(e => !/status of|Failed to|favicon|ERR_|غير متاحة/.test(e)).length, w + ': بلا أخطاء');
    await browser.close();
  }
  console.log(f ? 'FAIL ' + f + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(f ? 1 : 0);
})().catch(e => { console.error('CRASH', e.message); process.exit(2); });
