// STO-Y17 — المتجر أسرع عالنت الضعيف: الإنترو بيبلّش قبل ما تخلص الملفّات · والملفّات اللي ما بتلزم لأوّل شاشة بتنزل بعد المنتجات وكلّها بتوصل
const H = require('./h.js');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const NEED = ['GMT_BRAND', 'GMTInvoiceTpl', 'GMTSound', 'GMTHints', 'GMTShopAssistant'];
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('store.html', { wait: 200, init: `
    window.__log = {}; document.addEventListener('DOMContentLoaded', () => { __log.dcl = performance.now(); __log.cineAtDcl = !!document.querySelector('.gmt-cine'); __log.brandAtDcl = !!window.GMT_BRAND; });
    document.addEventListener('gmt-late-done', () => { __log.late = performance.now(); });` });
  try {
    await pg.waitForFunction(() => window.__gmtLateDone, null, { timeout: 25000 });
    const r = await pg.evaluate(N => ({ log: __log, miss: N.filter(n => !window[n]), left: document.querySelectorAll('script[type="text/gmt-late"]').length, ready: _contentReady }), NEED);
    ok(r.log.cineAtDcl, 'الإنترو شغّال قبل ما تخلص الصفحة تحميل');
    ok(!r.log.brandAtDcl && r.log.late > r.log.dcl, 'الملفّات المؤجّلة ما بتأخّر أوّل شاشة');
    ok(!r.miss.length && !r.left, 'وبعدها كلّها بتوصل: ' + (r.miss.join(' ') || 'كاملة'));
    ok(r.ready, 'المنتجات جاهزة');
    ok(!errs.filter(e => /ReferenceError|TypeError|is not/.test(e)).length, 'بلا أخطاء JS ' + errs.slice(0, 2));
  } finally { await browser.close(); }
  for (const q of ['preview=1', 'skip_intro=1']) {
    const x = await H.open('store.html?' + q, { wait: 1500 });
    ok(await x.pg.evaluate(() => !document.querySelector('.gmt-cine')), 'بلا إنترو مع ' + q); await x.browser.close();
  }
  console.log(bad ? 'FAIL ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
