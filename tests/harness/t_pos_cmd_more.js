// (HOME-F07 · المالك seq 2683) ورقة الأوامر: الفواتير · تقفيل اليوم · الأوردرات بالصلاحية (زيادة على t_pos_cmd) — بيانات اصطناعية
const H = require('./h.js'), fs = require('fs'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const src = fs.readFileSync(__dirname + '/t_wedge.js', 'utf8'), SCAN = eval('`' + /const SCAN = `([\s\S]*?)`;/.exec(src)[1] + '`');
(async () => {
  await H.seed();
  await Promise.all([390, 1366].map(async w => {
    const { browser, pg } = await H.open('pos.html', { init: H.STAFF_INIT + SCAN, w, h: 850, mobile: w < 700, wait: 6000 }), W = ms => pg.waitForTimeout(ms);
    const run = async (c, fn) => { await pg.evaluate(c => __scan('GMT-DO-' + c, {}), c); return pg.waitForFunction(fn, null, { timeout: 8000 }).then(() => 1, () => 0); };
    await pg.evaluate(() => { window.__o = []; window.openInvoiceHistory = () => __o.push('BILLS'); window.openDailyClose = () => __o.push('CLOSE'); });
    for (const c of ['BILLS', 'CLOSE']) await run(c, 'window.__o.length');
    ok(await pg.evaluate(() => __o.join()) === 'BILLS,CLOSE', w + ': مسح «الفواتير · تقفيل اليوم» بيفتح كلّ وحدة: ' + await pg.evaluate(() => __o.join()));
    await pg.evaluate(() => { document.getElementById('orders-link').style.display = 'none'; }); await run('ORD', () => true); await W(500); ok(/pos\.html/.test(pg.url()), w + ': الأوردرات مو مفتوحة لحسابه ⇒ ما بتفتح');
    await pg.evaluate(() => { document.getElementById('orders-link').style.display = ''; __scan('GMT-DO-ORD', {}); }); ok(await pg.waitForURL(/orders\.html/, { timeout: 9000 }).then(() => 1, () => 0), w + ': مسح «الأوردرات» بيفتحها'); await browser.close();
  }));
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
