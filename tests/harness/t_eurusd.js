// PUR-F39 — لوحة سعر الدولار مقابل اليورو: يدوي، جبر للأعلى لأقرب 5 سنت، «آخر تحديث»، بالرئيسية وبالمشتريات فقط
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const now = new Date().toISOString();
  await H.call('/rest/v1/import_log', [{ id: 981, inv_number: 'EU-T', inv_type: 'germany', supplier: 'x', inv_date: '2026-12-01', status: 'transit', total_amount: 0, eur_rate: 1.1, items_snapshot: [], created_at: now }]);
  await H.call('/rest/v1/gmt_eu_parcels', [{ id: 'b1', title: 'قطعة للاستلام', tracking: '53349169402891', carrier: 'hermes', status: 'pickup', eur_price: 94, bought_at: '2026-12-15', invoice_id: 981, stage_dates: {}, created_at: now, updated_at: now }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 900, mobile: true, wait: 4500 });
  try {
    await pg.click('#btn-eu-parcels'); await pg.waitForSelector('[data-euparcels]', { timeout: 8000 }); await sleep(800);
    ok(await pg.evaluate(() => !!window.GMTEurUsd), 'الوحدة محمّلة');
    ok(await pg.evaluate(() => { const E = GMTEurUsd; return E.ceil5(1.17) === 1.2 && E.ceil5(1.2) === 1.2 && E.ceil5(1.201) === 1.25 && E.ceil5(1.15) === 1.15 && E.ceil5(1.1700001) === 1.2 && E.ceil5(0.999) === 1; }), 'الجبر للأعلى لأقرب ٠٫٠٥ (١٫١٧⇐١٫٢٠ · ١٫٢٠ تبقى)');
    ok(await pg.evaluate(() => GMTEurUsd.parseNum('١٫١٧') === 1.17 && GMTEurUsd.parseNum('1,17') === 1.17), 'أرقام عربية وفاصلة');
    ok(await pg.evaluate(() => !!document.querySelector('[data-euparcels] [data-eurusd]') && /ما في سعر/.test(document.querySelector('[data-eurusd]').innerText)), 'لوحة بالمشتريات: «ما في سعر محدّد بعد» قبل التحديث');
    ok(await pg.evaluate(() => !!document.querySelector('[data-eurusd-set]')), 'الأدمن عنده زرّ «حدّث السعر»');
    const r = await pg.evaluate(async () => JSON.stringify(await GMTEurUsd.save('1.17')));
    ok(/"system":true/.test(r) && /"rate":1.2/.test(r), 'الحفظ بالقاعدة ' + r);
    const bad = await pg.evaluate(async () => JSON.stringify(await GMTEurUsd.save('7')));
    ok(/"system":false/.test(bad), 'رقم غير منطقي بيُرفض');
    await pg.evaluate(() => GMTEurUsd.mount(document.querySelector('[data-eurusd-slot]'))); await sleep(500);
    const t = await pg.evaluate(() => document.querySelector('[data-eurusd]').innerText);
    ok(/1€ = 1\.20\$/.test(t.replace(/\s+/g, ' ')) && /كتبت 1\.17/.test(t) && /آخر تحديث/.test(t), 'اللوحة: 1€ = 1.20$ + (كتبت 1.17) + آخر تحديث · ' + t.replace(/\s+/g, ' ').slice(0, 90));
    ok(await pg.evaluate(() => !window.__eurusdTimer && !/setInterval/.test(GMTEurUsd.mount.toString() + GMTEurUsd.load.toString())), 'بلا تحديث تلقائي (لا مؤقّت)');
    ok(errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length === 0, 'بلا أخطاء JS ' + errs.slice(0, 2));
  } finally { await browser.close(); }
  { /* الرئيسية: اللوحة للأدمن، بنفس القيمة المحفوظة */
    const h = await H.open('home.html', { init: H.ADMIN_INIT, w: 390, h: 900, mobile: true, wait: 5000 });
    try {
      await sleep(800);
      const t = await h.pg.evaluate(() => { const e = document.querySelector('[data-eurusd-slot] [data-eurusd]'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
      ok(/1€ = 1\.20\$/.test(t) && /آخر تحديث/.test(t), 'الرئيسية: اللوحة ظاهرة بالقيمة المحفوظة · ' + t.slice(0, 80));
      ok(await h.pg.evaluate(() => !!document.querySelector('[data-eurusd-set]')), 'الرئيسية: زرّ التحديث للأدمن');
    } finally { await h.browser.close(); }
  }
  console.log('\n' + pass + ' ✔ / ' + fails + ' ✘'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
