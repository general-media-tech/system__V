// (SH-D13 · A1945) زرّ «إعادة الجولة» بالجرد بيفتح «دليل الجرد» بعد شيل الجولة القديمة الميّتة
const H = require('./h.js');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
(async () => {
  await H.seed();
  for (const [w, h] of [[390, 844], [1366, 850]]) {
    const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w, h, mobile: w < 700, wait: 6000 });
    const before = await pg.evaluate(() => { const S = new Set(document.body.children); window.__S = S; return S.size; });
    await pg.evaluate(() => [...document.querySelectorAll('.more-action-btn')].find(b => /restartTour/.test(b.getAttribute('onclick'))).click()); await pg.waitForTimeout(1500);
    const r = await pg.evaluate(() => { const n = [...document.body.children].filter(e => !window.__S.has(e) && e.offsetWidth >= innerWidth * .9 && e.offsetHeight > innerHeight * .5); return { n: n.length, t: n.map(e => e.innerText).join(' ').replace(/\s+/g, ' ').slice(0, 90) }; });
    ok(r.n >= 1 && r.t.length > 10, w + ': فتح الدليل بشاشة كاملة: ' + r.t);
    const js = errs.filter(e => !/404|Failed to load|favicon|ERR_/.test(e)); ok(!js.length, w + ': بلا أخطاء JS ' + js.slice(0, 2).join('|'));
    await browser.close();
  }
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('  ✘ Error ' + e.message.slice(0, 200)); process.exit(1); });
