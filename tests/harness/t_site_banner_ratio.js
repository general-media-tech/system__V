// (B1992 · لقطة المالك للموقع الرسمي) بانرات ٦:١ كانت بتنقصّ بصندوق 16/5 (cover) ⇒ صندوق بنسبة أطول صورة + contain
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('site.html', { w: 1280, h: 900, wait: 3500, mobile: false });
  const r = await pg.evaluate(() => {
    const b = document.getElementById('banner-bottom') || document.querySelector('.bn'); const im = document.createElement('img'); b.appendChild(im);
    const fit = getComputedStyle(im).objectFit; im.remove();
    return { a: _gmtBnRatio([6.15, 5.86, 4.4, 4.77]), e: _gmtBnRatio([]), lo: _gmtBnRatio([1.0]), hi: _gmtBnRatio([12]), one: _gmtBnRatio([5.3]), fit };
  });
  ok(r.a === 4.4, 'أنحف صورة بتحدّد النسبة: ' + r.a);
  ok(r.e === 3.2, 'بلا صور ⇒ ٣٫٢: ' + r.e);
  ok(r.lo === 2.4 && r.hi === 7, 'حدّ أدنى ٢٫٤ وأعلى ٧: ' + r.lo + '/' + r.hi);
  ok(r.one === 5.3, 'صورة وحدة ⇒ نسبتها: ' + r.one);
  ok(r.fit === 'contain', 'الصورة contain مو cover (ما بتنقصّ): ' + r.fit);
  const real = errs.filter(e => !/Failed to load resource|favicon/.test(e)); ok(!real.length, 'بلا أخطاء جافاسكربت: ' + real.slice(0, 2).join(' | '));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
