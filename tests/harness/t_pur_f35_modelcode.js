// (PUR-F35 · B1953) مطابقة بند الإكسل بكود الموديل: «EW-60C lens hood» ⇒ منتج «EW-60C lens hood هود» (بدل ما يتكرّر)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1100, h: 900, wait: 6000, mobile: false });
  const r = await pg.evaluate(() => {
    prods.length = 0;
    [['p1', 'EW-60C lens hood هود'], ['p2', 'ET－65 III lens hood هود'], ['p3', 'ET-60II lens hood هود'], ['p4', 'Ew 73c هود'], ['p5', 'NP8850 ترايبود'], ['p6', '8819 stand ستاند'], ['p7', 'M160 RGB'],
     ['p8', 'ET-77 lens hood هود'], ['p9', 'ET-77 II lens hood هود'], ['p10', 'ستاند 1.6م']].forEach(x => prods.push({ id: x[0], name: x[1] }));
    const m = n => { const x = _exMatch({ name: n }); return x.prod ? x.prod.id + ':' + x.how : 'new'; };
    return { a: m('EW-60C lens hood'), b: m('ET-65 III lens hood'), c: m('ET-60 II lens hood'), d: m('EW-73C lens hood'), e: m('NP-8850'), f: m('8819 stand'), g: m('M160RGB pocket light'),
      h: m('ET-77 lens hood'), i: m('ET-77 II lens hood'), j: m('1.6M stand'), k: m('XX-99 something'), l: m('EW-60D lens hood'), man: (() => { const x = _exMatch({ name: 'EW-60C lens hood', linkId: 'p2' }); return x.prod.id + ':' + x.how; })() };
  });
  ok(r.a === 'p1:code', 'EW-60C lens hood ⇒ p1 (code): ' + r.a);
  ok(r.b === 'p2:code', 'ET-65 III (شرطة عريضة) ⇒ p2: ' + r.b);
  ok(r.c === 'p3:code', 'ET-60 II ⇒ ET-60II: ' + r.c);
  ok(r.d === 'p4:code', 'EW-73C ⇒ «Ew 73c هود»: ' + r.d);
  ok(r.e === 'p5:code', 'NP-8850 ⇒ NP8850: ' + r.e);
  ok(r.f === 'p6:code', '8819 stand ⇒ كود رقمي: ' + r.f);
  ok(r.g === 'p7:code', 'M160RGB ⇒ «M160 RGB»: ' + r.g);
  ok(r.h === 'p8:code', 'ET-77 ⇒ p8 فقط (ET-77 II منتج تاني): ' + r.h);
  ok(r.i === 'p9:code', 'ET-77 II ⇒ p9: ' + r.i);
  ok(r.j === 'new', 'بلا كود موديل («1.6M stand») ⇒ جديد (ما بيحزر): ' + r.j);
  ok(r.k === 'new' && r.l === 'new', 'كود غير موجود (XX-99 · EW-60D) ⇒ جديد: ' + r.k + ' / ' + r.l);
  ok(r.man === 'p2:manual', 'الربط اليدوي بيتقدّم: ' + r.man);
  const real = errs.filter(e => !/Failed to load resource/.test(e)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real).slice(0, 200));
  await browser.close(); console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
