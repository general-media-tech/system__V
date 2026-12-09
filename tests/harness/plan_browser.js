/* (seq B1684 «فحص للبنيه داخل متصفح حقيقي … بعد ما تكتمل عندك خطه بتراجع كل شيء فيها») — صفحات أداة وحدة بمتصفّح حقيقي
   لكلّ صفحة × (موبايل 390 · لابتوب 1366): أخطاء JS · تمرير أفقي · صورة شاشة ⇐ JSON على stdout
   الاستعمال: node tests/harness/plan_browser.js page1.html page2.html … (السيرفرات: 8765 + mock 8197 — tests/harness/README.md) */
const { open } = require('./h.js');
const fs = require('fs'), path = require('path');
(async () => {
  const pages = process.argv.slice(2), out = [], dir = process.env.SHOT_DIR || '/tmp/gmt-out/plan_review';
  fs.mkdirSync(dir, { recursive: true });
  for (const p of pages) for (const w of [390, 1366]) {
    let r = { page: p, w };
    try {
      const { browser, pg, errs } = await open(encodeURI(p), { w, h: w < 700 ? 800 : 900, mobile: w < 700, wait: 3500 });
      r.overflow = await pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      r.title = await pg.title();
      r.errors = errs.slice(0, 8);
      r.shot = path.join(dir, p.replace(/[^\w؀-ۿ.-]/g, '_') + '_' + w + '.png');
      await pg.screenshot({ path: r.shot });
      await browser.close();
    } catch (e) { r.fail = String(e).slice(0, 200); }
    r.ok = !r.fail && !(r.errors || []).length && (r.overflow || 0) <= 2;
    out.push(r);
  }
  console.log(JSON.stringify(out));
})();
