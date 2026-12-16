// (LNS-D04b) fillMissing يكمّل حتى ٣ صور «catalog» للمنتج (مو الأولى بس) — الدالّة النقيّة planFill
const H = require('./h.js');
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fail++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('quote.html', { init: H.ADMIN_INIT, w: 430, h: 900, wait: 4000 });
  const loaded = await pg.evaluate(async () => { if (!window.GMTLensLocal) { await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'gmt-lens-local.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); } return !!(GMTLensLocal && GMTLensLocal._planFill); });
  ok(loaded, 'الوحدة محمّلة و_planFill موجودة');
  const R = await pg.evaluate(() => { const P = GMTLensLocal._planFill, o = {};
    const prods = [{ id: 1, image_url: 'a.jpg', images: ['a.jpg', 'b.jpg', 'c.jpg', 'd.jpg'] }, { id: 2, image_url: 'x.jpg', images: [] }, { id: 3, image_url: '', images: [] }, { id: 4, image_url: 'data:image/png;base64,AAA', images: ['e.jpg'] }];
    o.fresh = P(prods, {}, 50).map(x => x[0] + ':' + x[1]).join(',');
    o.partial = P(prods, { 1: [{ v: [0], kind: 'catalog' }], 2: [{ v: [0], kind: 'catalog' }] }, 50).map(x => x[0] + ':' + x[1]).join(',');
    o.sampleOnly = P([prods[1]], { 2: [{ v: [0], kind: 'sample' }] }, 50).length;
    o.limit = P(prods, {}, 2).length; return o; });
  ok(R.fresh === '1:a.jpg,1:b.jpg,1:c.jpg,2:x.jpg,4:e.jpg', 'منتج جديد ⇒ حتى ٣ صور (بلا تكرار وبلا data:) : ' + R.fresh);
  ok(R.partial === '1:b.jpg,1:c.jpg,4:e.jpg', 'عنده بصمة catalog وحدة ⇒ يكمّل الباقي بس: ' + R.partial);
  ok(R.sampleOnly === 1, 'عيّنة (sample) بس ⇒ بصمة الكتالوج لسّا ناقصة');
  ok(R.limit === 2, 'الحدّ الكلّي limit بيُحترم');
  ok(!errs.filter(e => !/favicon|404|Failed to load/.test(e)).length, 'بلا أخطاء جافاسكربت');
  await browser.close();
  console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
