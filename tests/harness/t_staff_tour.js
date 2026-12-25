// (HOME-F07 · المالك seq 2683) جولة الموظّف الجديد بنقطة البيع + باركودات الخيارات المخفيّة بورقة الحيط — بيانات اصطناعية
const H = require('./h.js'), fs = require('fs'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const src = fs.readFileSync(__dirname + '/t_wedge.js', 'utf8'), SCAN = eval('`' + /const SCAN = `([\s\S]*?)`;/.exec(src)[1] + '`');
(async () => {
  await H.seed();
  await Promise.all([390, 1366].map(async w => {
    const { browser, pg } = await H.open('pos.html', { init: H.STAFF_INIT + SCAN, w, h: 850, mobile: w < 700, wait: 6000 }), W = ms => pg.waitForTimeout(ms);
    await pg.evaluate(() => GMTLearn.begin('staff-tour')); await W(700); const N = await pg.evaluate(() => GMTLearn.steps().length); let miss = [], seen = [];
    for (let i = 0; i < N; i++) { const s = await pg.evaluate(() => { const a = GMTLearn.active(); if (!a) return null; const st = GMTLearn.steps()[a.step], e = GMTLearn._find(st.sel); return { i: a.step, t: st.title, v: !!(e && e.getClientRects().length), d: st.do }; });
      if (!s) break; seen.push(s.t); if (!s.v) miss.push(s.t);
      if (s.d === 'click') await pg.evaluate(() => document.querySelector('#hdr-more-btn').click()); else await pg.evaluate(() => { const c = [...document.querySelectorAll('.gl-card button')].find(b => /التالي|تمام|إنهاء|انتهيت/.test(b.textContent)); c && c.click(); }); await W(650); }
    ok(seen.length === N && !miss.length, w + ': الجولة ' + seen.length + '/' + N + ' خطوة وكلّ خطوة عزرّ ظاهر ' + (miss.length ? '— ناقص: ' + miss.join() : ''));
    await pg.evaluate(() => { GMTLearn.stop(); document.querySelectorAll('.gl-card,.gl-end').forEach(e => e.remove()); closeHdrMoreMenu(); document.activeElement && document.activeElement.blur(); }); await W(400);
    const run = async (c, fn) => { await pg.evaluate(c => __scan('GMT-DO-' + c, {}), c); return pg.waitForFunction(fn, null, { timeout: 8000 }).then(() => 1, () => 0); };
    await pg.evaluate(() => { window.__o = []; window.openInvoiceHistory = () => __o.push('BILLS'); window.openPosRefundFinder = () => __o.push('BACK'); window.openDailyClose = () => __o.push('CLOSE'); });
    for (const c of ['BILLS', 'BACK', 'CLOSE']) await run(c, 'window.__o.length');
    ok(await pg.evaluate(() => __o.join()) === 'BILLS,BACK,CLOSE', w + ': مسح «الفواتير · مرتجع · تقفيل اليوم» بيفتح كلّ وحدة: ' + await pg.evaluate(() => __o.join()));
    await pg.evaluate(() => { document.getElementById('orders-link').style.display = 'none'; }); await run('ORD', () => true); await W(500); ok(/pos\.html/.test(pg.url()), w + ': الأوردرات مو مفتوحة لحسابه ⇒ ما بتفتح');
    await pg.evaluate(() => { document.getElementById('orders-link').style.display = ''; __scan('GMT-DO-ORD', {}); }); ok(await pg.waitForURL(/orders\.html/, { timeout: 9000 }).then(() => 1, () => 0), w + ': مسح «الأوردرات» بيفتحها'); await browser.close();
  }));
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
