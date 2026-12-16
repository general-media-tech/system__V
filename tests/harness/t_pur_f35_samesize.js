// (PUR-F35 · B1967) تلميح «بنفس المقاس» للبنود الجديدة — بيمنع تكرار منتج بلغة تانية (عاكس 150x200)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1100, h: 900, wait: 6000, mobile: false });
  const r = await pg.evaluate(() => {
    prods.length = 0;
    [['a', 'عاكس 5 في 1 150x200'], ['b', 'عاكس 5 في 1 120x180'], ['c', 'سوفت بوكس 65cm']].forEach(x => prods.push({ id: x[0], name: x[1] }));
    const n = s => _sameSizeProds(s).map(p => p.id).join(',');
    return { a: n('5 in 1 reflector 150*200cm'), b: n('reflector 120 × 180'), c: n('65cm softbox with grid'), d: n('DSLR camera bag'), e: [..._dimKeys('90*120cm')].join() };
  });
  ok(r.a === 'a', '150*200 ⇒ عاكس 150x200: ' + r.a);
  ok(r.b === 'b', '120 × 180 ⇒ 120x180: ' + r.b);
  ok(r.c === '' && r.d === '', 'مقاس واحد (65cm) أو بلا مقاس ⇒ ما في تلميح (ما بيخلط سوفت بوكس): [' + r.c + '][' + r.d + ']');
  ok(r.e === '90x120', 'مفتاح المقاس: ' + r.e);
  const real = errs.filter(e => !/Failed to load resource/.test(e)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real).slice(0, 200));
  await browser.close(); console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
