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
    await pg.evaluate(() => openEuParcels()); await pg.waitForSelector('[data-euparcels]', { timeout: 8000 }); await sleep(800);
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
    // سعر السوق اليومي (يتحدّث بالشاشة) + اعتماد يدوي بكبسة
    await pg.route('**/api.frankfurter.dev/**', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ amount: 1, base: 'EUR', start_date: '2026-12-14', end_date: '2026-12-18', rates: { '2026-12-14': { USD: 1.0610 }, '2026-12-15': { USD: 1.0650 }, '2026-12-16': { USD: 1.0690 }, '2026-12-17': { USD: 1.0730 }, '2026-12-18': { USD: 1.0704 } } }) }));
    await pg.evaluate(() => localStorage.removeItem('gmt_eurusd_mkt'));
    await pg.evaluate(async () => { await GMTEurUsd.market(true); GMTEurUsd.mount(document.querySelector('[data-eurusd-slot]')); }); await sleep(900);
    const mk = await pg.evaluate(() => (document.querySelector('[data-eurusd-mkt]') || { innerText: '' }).innerText.replace(/\s+/g, ' '));
    ok(/1€ = 1\.0704\$/.test(mk) && /البنك المركزي الأوروبي/.test(mk), 'سعر السوق ظاهر (1.0704$ · البنك المركزي) · ' + mk.slice(0, 120));
    ok(await pg.evaluate(() => !!document.querySelector('[data-eurusd-adopt]')), 'السعر المعتمد (1.20 اللي كتبته) غير السوق ⇒ زرّ «اعتمد»');
    const card = await pg.evaluate(() => { const c = document.querySelector('[data-eurusd]'); return { t: c.innerText.replace(/\s+/g, ' '), spark: !!c.querySelector('[data-eurusd-spark] svg polyline'), bg: getComputedStyle(c).backgroundColor, rad: getComputedStyle(c).borderRadius, set: !!c.querySelector('[data-eurusd-set]'), setRad: getComputedStyle(c.querySelector('[data-eurusd-set]')).borderRadius }; });
    ok(/▼ نزول 0\.24%/.test(card.t) && card.spark, 'نفس ميزات بطاقة الصرف: ▼ نزول 0.24% (عن القراءة السابقة) + خطّ آخر القراءات · ' + card.t.slice(0, 160));
    ok(/سعر مقترح 1\.10\$ بانتظار قرارك/.test(card.t) && card.rad === '16px' && card.bg === 'rgb(255, 255, 255)', 'صندوق «سعر مقترح» + بطاقة بيضا بحواف ١٦ (متل بطاقة الصرف)');
    ok(card.set && parseInt(card.setRad) > 50, 'زرّ «حدّث السعر» بفلسفة الأعلى (حبّة بيضا بحدّ رفيع)');
    // السعر اللي بتحدّثه القاعدة تلقائياً (gmt-eur-sync) أولى من جلب المتصفّح
    await pg.evaluate(async () => { await GMTEndpoint.setSetting('eur_usd_market', JSON.stringify({ rate: 1.0650, date: '2026-12-21', src: 'البنك المركزي الأوروبي', at: new Date().toISOString() })); localStorage.removeItem('gmt_eurusd_mkt'); });
    const dbm = await pg.evaluate(async () => JSON.stringify(await GMTEurUsd.market(true)));
    ok(/"rate":1\.065/.test(dbm) && /تلقائي/.test(dbm), 'سعر السوق من القاعدة (تلقائي) يتقدّم على جلب المتصفّح · ' + dbm.slice(0, 120));
    await pg.evaluate(async () => { await GMTEndpoint.setSetting('eur_usd_market', JSON.stringify({ rate: 1.0650, date: '2026-12-10', src: 'x', at: '2026-12-10T00:00:00Z' })); localStorage.removeItem('gmt_eurusd_mkt'); });
    const old = await pg.evaluate(async () => JSON.stringify(await GMTEurUsd.market(true)));
    ok(/"rate":1\.0704/.test(old), 'قيمة القاعدة أقدم من ٣٦ ساعة ⇒ رجوع لجلب المتصفّح · ' + old.slice(0, 100));
    await pg.evaluate(async () => { await GMTEndpoint.setSetting('eur_usd_market', ''); localStorage.removeItem('gmt_eurusd_mkt'); await GMTEurUsd.market(true); GMTEurUsd.mount(document.querySelector('[data-eurusd-slot]')); }); await sleep(700);
    await pg.click('[data-eurusd-adopt]'); await sleep(900);
    const t2 = await pg.evaluate(() => document.querySelector('[data-eurusd]').innerText.replace(/\s+/g, ' '));
    ok(/1€ = 1\.10\$/.test(t2) && /مطابق للسوق/.test(t2) && !/اعتمد 1\.10/.test(t2), 'بعد الاعتماد: 1.10 ومطابق للسوق وبلا زرّ · ' + t2.slice(0, 110));
    ok(errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length === 0, 'بلا أخطاء JS ' + errs.slice(0, 2));
  } finally { await browser.close(); }
  { /* الرئيسية: اللوحة للأدمن، بنفس القيمة المحفوظة */
    const h = await H.open('home.html', { init: H.ADMIN_INIT, w: 390, h: 900, mobile: true, wait: 5000 });
    try {
      await sleep(800);
      const t = await h.pg.evaluate(() => { const e = document.querySelector('[data-eurusd-slot] [data-eurusd]'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
      ok(/1€ = 1\.10\$/.test(t) && /آخر تحديث/.test(t), 'الرئيسية: اللوحة ظاهرة بالقيمة المحفوظة · ' + t.slice(0, 80));
      ok(await h.pg.evaluate(() => !!document.querySelector('[data-eurusd-set]')), 'الرئيسية: زرّ التحديث للأدمن');
    } finally { await h.browser.close(); }
  }
  console.log('\n' + pass + ' ✔ / ' + fails + ' ✘'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
