// (PRT-F03ba · B1970) GMTPrintFont.css(base): نصّ @font-face لـCairo بمسارات مطلقة — مكوّن مشترك بـgmt-core.js
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('guarantee.html', { init: H.ADMIN_INIT, w: 900, h: 900, wait: 4000, mobile: false });
  const r = await pg.evaluate(() => {
    const c = GMTPrintFont.css('https://x/');
    const d = GMTPrintFont.css();
    return { has: typeof GMTPrintFont, ar: c.includes('https://x/lib/fonts/Cairo-var-arabic.woff2'), la: c.includes('https://x/lib/fonts/Cairo-var-latin.woff2'), two: (c.match(/@font-face/g) || []).length, def: /^https?:/.test(GMTPrintFont.base()) && d.includes('lib/fonts/Cairo-var-arabic.woff2'), range: c.includes('U+0600-06FF') && c.includes('U+0020-007E') };
  });
  ok(r.has === 'object', 'GMTPrintFont موجود');
  ok(r.ar && r.la && r.two === 2, 'مسارين مطلقين (عربي + لاتيني) من الـbase المعطى');
  ok(r.def, 'بلا base ⇒ مجلّد gmt-core.js (مطلق)');
  ok(r.range, 'نطاقات الحروف نفسها');
  const real = errs.filter(e => !/Failed to load resource/.test(e)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real).slice(0, 150));
  await browser.close(); console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
