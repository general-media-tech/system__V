// (PUR-F35 ⑰ · B1911) منتج جديد بفاتورة إكسل ⇐ مجموعة مقترحة من أقرب منتج موجود
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1100, h: 900, wait: 6000, mobile: false });
  const r = await pg.evaluate(() => {
    const keep = prods.slice(); prods.length = 0;
    prods.push({ id: 1, name: 'Canon lens hood EW-60C', group_name: 'أغطية العدسات' }, { id: 2, name: 'Canon lens hood ET-74B', group_name: 'أغطية العدسات' }, { id: 3, name: 'Tripod stand 280cm', group_name: 'ستاندات' });
    const out = { hood: _suggestGroup('Nikon lens hood HB-32'), stand: _suggestGroup('Light stand 280cm black'), none: _suggestGroup('xyz qqq'), empty: _suggestGroup('') };
    prods.length = 0; keep.forEach(p => prods.push(p)); return out;
  });
  ok(r.hood === 'أغطية العدسات', 'lens hood ⇐ أغطية العدسات: ' + r.hood);
  ok(r.stand === 'ستاندات', 'stand 280cm ⇐ ستاندات: ' + r.stand);
  ok(r.none === '' && r.empty === '', 'بلا تشابه ⇐ فاضي (ما بيخمّن)');
  const real = errs.filter(e => !/Failed to load resource/.test(e)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real).slice(0, 150));
  await browser.close(); console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
