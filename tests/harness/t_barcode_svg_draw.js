// (PRT-D01a · B1970) GMTBarcodeSvg.draw: منطقة هادئة ≥١٠ وحدات كلّ جانب جوّا الدالّة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('labels.html', { init: H.ADMIN_INIT, w: 1100, h: 900, wait: 4000, mobile: false });
  const r = await pg.evaluate(async () => {
    if (typeof GMTBarcodeSvg === 'undefined') return { none: true };
    await GMTBarcodeSvg.draw.ready();
    const mk = () => document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const a = mk(); document.body.appendChild(a);
    const okA = GMTBarcodeSvg.draw(a, 'ZU60', { width: 1.4, height: 30 });
    const b = mk(); document.body.appendChild(b);
    const okB = GMTBarcodeSvg.draw(b, 'ZU60', { width: 1.4, quiet: 3 });   /* quiet أقلّ من ١٠ ⇒ بيرفعها لـ١٠ */
    const fx = el => { const g = el.querySelector('g'); const m = /translate\(\s*([\d.]+)/.exec(g.getAttribute('transform') || ''); return m ? parseFloat(m[1]) : -1; };
    return { okA, okB, xA: fx(a), xB: fx(b), empty: GMTBarcodeSvg.draw(mk(), '', {}), nul: GMTBarcodeSvg.draw(null, 'A', {}) };
  });
  ok(!r.none, 'GMTBarcodeSvg موجود');
  ok(r.okA === true && r.okB === true, 'يرسم الكود: ' + r.okA + '/' + r.okB);
  ok(r.xA >= 14 - 0.01, 'أوّل شريط بإزاحة ≥ 14 (١٠ × 1.4): ' + r.xA);
  ok(r.xB >= 14 - 0.01, 'quiet=3 ⇒ ما بينزل عن ١٠ وحدات: ' + r.xB);
  ok(r.empty === false && r.nul === false, 'كود فاضي/عنصر null ⇒ false بلا رمي');
  const real = errs.filter(e => !/Failed to load resource/.test(e)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real).slice(0, 150));
  await browser.close(); console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
