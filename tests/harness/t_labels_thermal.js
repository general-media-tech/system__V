// (PRT-F18 · PRT-F28) labels.html: زرّ طابعة الملصقات بيفتح نافذة الطابعة بالمحدَّد وأعداده · وزرّ المهامّ بيفتح السجلّ
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed(); const o = await H.open('labels.html', { w: 390, wait: 2500 }), pg = o.pg;
  await pg.evaluate(() => lbThermal()); ok(/اختر منتجات/.test(await pg.innerText('#stat')), 'بلا اختيار ⇒ بيقول اختر منتجات');
  await pg.evaluate(() => selectAllShown()); await pg.waitForTimeout(300); const want = await pg.evaluate(() => _thinItems().filter(i => i.barcode).reduce((n, i) => n + (Number(i.qty) || 0), 0));
  await pg.evaluate(() => lbThermal()); await pg.waitForSelector('#gmt-pm [data-go]', { timeout: 9000 }); await pg.waitForTimeout(700);
  const t = await pg.innerText('#gmt-pm'); ok(want > 0 && t.includes(want + ' ملصق'), 'النافذة فتحت بـ' + want + ' ملصق');
  await pg.evaluate(() => { document.querySelector('#gmt-pm')._gmtClose(); lbJobs(); }); await pg.waitForSelector('#gmt-prs [data-jq]', { timeout: 9000 }); ok(true, 'المهامّ فتحت');
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '٣٩٠px بلا تمرير أفقي');
  const e = (o.errs || []).filter(x => !/favicon|404|400|406|Failed to load|net::ERR/.test(x)); ok(!e.length, 'لا أخطاء JS ' + JSON.stringify(e.slice(0, 2)));
  await o.browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
