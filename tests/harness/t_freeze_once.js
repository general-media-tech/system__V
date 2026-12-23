// (SH-F47) صفحتين مفتوحين وتجميد واحد ⇒ بلاغ واحد (كان ينكتب من كلّ صفحة) · تجميد تاني بعده بينكتب عادي
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed(); const o = await H.open('weekly_report.html', { w: 1200, h: 900, mobile: false, wait: 2500 }); const p2 = await o.ctx.newPage(); await p2.goto(H.BASE + 'morning.html'); await p2.waitForTimeout(2500);
  const n = async () => { let t = 0; for (const p of [o.pg, p2]) t += await p.evaluate(() => GMTBug.list().filter(e => e.type === 'تجميد').length); return t; };
  const jam = (p, ms) => p.evaluate((ms) => { setTimeout(() => { const e = Date.now() + ms; while (Date.now() < e) {} }, 0); }, ms);
  const n0 = await n(); await Promise.all([jam(o.pg, 3500), jam(p2, 3500)]); await p2.waitForTimeout(6500); const n1 = await n(); ok(n1 === n0 + 1, 'نفس التجميد بصفحتين ⇒ بلاغ واحد (' + (n1 - n0) + ')');
  await jam(p2, 5200); await p2.waitForTimeout(8000); const n2 = await n(); ok(n2 === n1 + 1, 'تجميد جديد بعده ⇒ بينكتب (' + (n2 - n1) + ')');
  await o.browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
