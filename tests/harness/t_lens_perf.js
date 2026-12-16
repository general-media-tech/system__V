// (LNS-D04a) ميزانية أداء المطابقة: ٥٠٠٠ منتج × ٣ بصمات (١٢٨ بُعد) — زمن مقارنة لقطة بكلّ الفهرس (الوحدة sim بالمتصفّح) — تقرير + حدّ مرن
const H = require('./h.js');
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fail++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('quote.html', { init: H.ADMIN_INIT, w: 430, h: 900, wait: 4000 });
  await pg.evaluate(async () => { if (!window.GMTLensLocal) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'gmt-lens-local.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); });
  const R = await pg.evaluate(() => { const D = 128, norm = v => { let n = 0; for (let i = 0; i < D; i++) n += v[i] * v[i]; n = Math.sqrt(n) || 1; for (let i = 0; i < D; i++) v[i] /= n; return v; };
    const rnd = () => norm(Float32Array.from({ length: D }, () => Math.random() - 0.5)); const q = rnd(), out = {};
    for (const N of [1000, 2500, 5000]) { const idx = []; for (let i = 0; i < N * 3; i++) idx.push(rnd()); const t = []; for (let r = 0; r < 10; r++) { const a = performance.now(); let best = -9; for (let i = 0; i < idx.length; i++) { const s = GMTLensLocal.sim(q, idx[i]); if (s > best) best = s; } t.push(performance.now() - a); }
      t.sort((a, b) => a - b); out[N] = { avg: +(t.reduce((a, b) => a + b, 0) / t.length).toFixed(1), p95: +t[Math.min(t.length - 1, Math.floor(t.length * 0.95))].toFixed(1) }; }
    return out; });
  console.log('   ⏱️ ١٠٠٠: ' + JSON.stringify(R[1000]) + ' · ٢٥٠٠: ' + JSON.stringify(R[2500]) + ' · ٥٠٠٠: ' + JSON.stringify(R[5000]) + ' (م.ث)');
  ok(R[5000].avg <= 50, 'المطابقة على ٥٠٠٠ منتج × ٣ بصمات: المتوسّط ' + R[5000].avg + 'م.ث ≤ ٥٠ (الهدف ٢٠)');
  ok(R[5000].avg <= R[1000].avg * 8, 'النموّ شبه خطّي (٥× فهرس ⇒ ≤ ٨× زمن)');
  ok(!errs.filter(e => !/favicon|404|Failed to load/.test(e)).length, 'بلا أخطاء جافاسكربت');
  await browser.close();
  console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
