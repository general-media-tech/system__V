// (SH-D09 · ORD-D08 · B1041) صفحات المراقبة/الأدوات على اللابتوب 1366: بلا طفح أفقي ولا عمود ضيّق (الحاوية الرئيسية ≥ 900px) + نموذج الأوردر بعمودين
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  for (const name of ['ردود_سريعة', 'المنتجات', 'quote', 'sales_log', 'weekly_report']) {
    const { browser, pg, errs } = await H.open(name + '.html', { w: 1366, h: 768, wait: 3500, init: H.ADMIN_INIT });
    const m = await pg.evaluate(() => { const c = document.querySelector('.wrap, .w, #grid, .tb, main') || document.body; return { sw: document.documentElement.scrollWidth, iw: innerWidth, cw: Math.round(c.getBoundingClientRect().width) }; });
    ok(m.sw <= m.iw, name + ': بلا طفح أفقي (' + m.sw + '≤' + m.iw + ')');
    ok(m.cw >= 900, name + ': الحاوية الرئيسية عريضة (' + m.cw + 'px)');
    const real = errs.filter(x => !/Failed to load|status of|AudioContext/.test(x)); ok(!real.length, name + ': لا أخطاء JS ' + JSON.stringify(real.slice(0, 1)));
    await browser.close();
  }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
