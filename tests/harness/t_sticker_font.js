// (B1920 · WAR-F06) ملصق الكفالة: خطّ Cairo لازم يكون مسجَّل بالصفحة الأمّ (مو بالإطار الخفيّ بس) وإلّا html2canvas بيرسم بخطّ بديل
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('guarantee.html', { init: H.ADMIN_INIT, w: 900, h: 900, wait: 4500, mobile: false });
  const r = await pg.evaluate(async () => {
    const cv = await GMTSticker._canvas({ link: 'https://example.com/w/ABC123', name: 'اختبار', size: '100x50' });
    const faces = [...document.fonts].filter(f => f.family.replace(/["']/g, '') === 'Cairo').map(f => f.status);
    return { w: cv.width, h: cv.height, faces };
  });
  ok(r.w === 1200 && r.h === 600, 'مقاس 100×50 ⇐ ' + r.w + '×' + r.h);
  ok(r.faces.length >= 2 && r.faces.every(s => s === 'loaded'), 'Cairo (عربي + لاتيني) محمَّل بالصفحة الأمّ: ' + r.faces.join(','));
  const real = errs.filter(e => !/Failed to load resource/.test(e)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real).slice(0, 150));
  await browser.close(); console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
