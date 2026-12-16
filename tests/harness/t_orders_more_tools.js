// (HOME-D01a · HOME-F02 · B1047) «المزيد من الأدوات» بالأوردرات: كمبيوتر (≥١٠٢٤) كلّ الأدوات ظاهرة وبلا زرّ · موبايل (≤١٠٢٣) الأقلّ استعمالاً مخفيّة خلف الزرّ ونقره بيفتح/بيسكّر
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const probe = () => ({
  btn: (() => { const b = document.getElementById('ord-more-btn'); return b ? { shown: b.offsetParent !== null, exp: b.getAttribute('aria-expanded') } : null; })(),
  open: document.getElementById('ord-tools').classList.contains('ord-open'),
  x: [...document.querySelectorAll('#ord-tools .ord-x')].length,
  xShown: [...document.querySelectorAll('#ord-tools .ord-x')].filter(e => e.offsetParent !== null).length
});
(async () => {
  await H.seed();
  for (const w of [1366, 1024]) {
    const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w, h: 900, mobile: false, wait: 4000 });
    const r = await pg.evaluate(probe);
    ok(r.btn && !r.btn.shown, w + 'px: زرّ «المزيد من الأدوات» مخفي (لا حاجة له)');
    ok(r.x >= 8 && r.xShown === r.x, w + 'px: كلّ الأدوات ظاهرة (' + r.xShown + '/' + r.x + ')');
    const real = errs.filter(e => !/Failed to load resource|favicon/.test(e)); ok(!real.length, w + 'px: بلا أخطاء JS ' + real.slice(0, 1).join(''));
    await browser.close();
  }
  for (const w of [390, 1023]) {
    const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w, h: 900, mobile: w < 700, wait: 4000 });
    const a = await pg.evaluate(probe);
    ok(a.btn && a.btn.shown && a.btn.exp === 'false' && !a.open, w + 'px: الزرّ ظاهر ومسكّر');
    ok(a.x >= 8 && a.xShown === 0, w + 'px: الأدوات الأقلّ استعمالاً مخفيّة (' + a.xShown + '/' + a.x + ')');
    await pg.evaluate(() => document.getElementById('ord-more-btn').click()); await pg.waitForTimeout(300);
    const b = await pg.evaluate(probe);
    ok(b.open && b.btn.exp === 'true' && b.xShown === b.x, w + 'px: نقر الزرّ ⇒ ord-open وaria-expanded=true وكلّها ظاهرة');
    await pg.evaluate(() => document.getElementById('ord-more-btn').click()); await pg.waitForTimeout(300);
    const c = await pg.evaluate(probe);
    ok(!c.open && c.btn.exp === 'false' && c.xShown === 0, w + 'px: نقر ثانٍ ⇒ بترجع مخفيّة');
    const real = errs.filter(e => !/Failed to load resource|favicon/.test(e)); ok(!real.length, w + 'px: بلا أخطاء JS ' + real.slice(0, 1).join(''));
    await browser.close();
  }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
