// PUR-F40 — رقم تتبّع بلا شركة معروفة («غيرها») ⇒ صفّ «حدّد الشركة» باقتراح من شكل الرقم، وبعد التحديد يظهر زرّ «تتبّع»
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const now = new Date().toISOString();
  await H.call('/rest/v1/import_log', [{ id: 981, inv_number: 'EU-T', inv_type: 'germany', supplier: 'x', inv_date: '2026-12-01', status: 'transit', total_amount: 0, eur_rate: 1.1, items_snapshot: [], created_at: now }]);
  await H.call('/rest/v1/gmt_eu_parcels', [
    { id: 'n1', title: 'فلاش بلا شركة', tracking: 'XYZ123456', carrier: 'other', status: 'bought', eur_price: 38.04, bought_at: '2026-12-16', invoice_id: 981, stage_dates: {}, created_at: now, updated_at: now },
    { id: 'n3', title: 'فلاش ١٢ رقم', tracking: '358108151114', carrier: 'other', status: 'bought', eur_price: 31, bought_at: '2026-12-21', invoice_id: 981, stage_dates: {}, created_at: now, updated_at: now },
    { id: 'n2', title: 'هيرميس معروفة', tracking: '53353169400672', carrier: 'hermes', status: 'transit', eur_price: 37, bought_at: '2026-12-18', invoice_id: 981, stage_dates: {}, created_at: now, updated_at: now }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 900, mobile: true, wait: 4500 });
  try {
    await pg.evaluate(() => openEuParcels()); await pg.waitForSelector('[data-euparcels]', { timeout: 8000 }); await sleep(700);
    ok(await pg.evaluate(() => { const c = document.querySelector('[data-eu-card="n1"]'); return !!c && !!c.querySelector('[data-eu-nocarrier]') && !c.querySelector('[data-eu-track]'); }), 'رقم بلا شركة: تنبيه «غير محدّدة» وما في زرّ تتبّع');
    ok(await pg.evaluate(() => { const b = document.querySelector('[data-eu-card="n1"] [data-eu-setcarr="dhl"]'); return !!b && /DHL/.test(b.innerText) && !document.querySelector('[data-eu-card="n1"] .u-btn--primary[data-eu-setcarr]'); }), 'رقم غير معروف الشكل: كلّ الشركات أزرار عادية (بلا اقتراح رئيسي)');
    ok(await pg.evaluate(() => !document.querySelector('[data-eu-card="n2"] [data-eu-nocarrier]')), 'الشحنة المعروفة شركتها: بلا تنبيه');
    await pg.click('[data-eu-card="n1"] [data-eu-setcarr="dhl"]'); await sleep(900);
    const d = JSON.parse(await H.call('/__dump', undefined, 'GET').then(x => typeof x === 'string' ? x : JSON.stringify(x)));
    ok((d.gmt_eu_parcels || []).find(x => x.id === 'n1').carrier === 'dhl', 'انحفظت الشركة DHL بالقاعدة');
    ok(await pg.evaluate(() => { const c = document.querySelector('[data-eu-card="n1"]'); return !c.querySelector('[data-eu-nocarrier]') && !!c.querySelector('[data-eu-track]') && /dhl\.de/.test(c.querySelector('[data-eu-track]').href); }), 'بعد التحديد: اختفى التنبيه وظهر زرّ «تتبّع» (رابط DHL)');
    ok(await pg.evaluate(() => { const l = document.querySelector('[data-eu-card="n1"] [data-eu-track4]'); return !!l && l.href === 'https://www.4tracking.net/ar/tjax/track?nums=XYZ123456' && l.target === '_blank'; }), 'كلّ كرت: رابط 4tracking بصيغة المالك (?nums=الرقم)');
    await pg.evaluate(() => { window.__clip = ''; window.__opened = ''; navigator.clipboard.writeText = t => { window.__clip = t; return Promise.resolve(); }; window.open = u => { window.__opened = u; return null; }; });
    await pg.click('[data-eu-track4all]'); await sleep(300);
    ok(await pg.evaluate(() => window.__clip.split('\n').sort().join('|') === '358108151114|53353169400672|XYZ123456' && /4tracking\.net/.test(window.__opened)), 'تتبّع الكل: ينسخ الأرقام رقم بكلّ سطر ويفتح 4tracking');
    const d3 = JSON.parse(await H.call('/__dump', undefined, 'GET').then(x => typeof x === 'string' ? x : JSON.stringify(x)));
    ok((d3.gmt_eu_parcels || []).find(x => x.id === 'n3').carrier === 'dhl' && await pg.evaluate(() => !document.querySelector('[data-eu-card="n3"] [data-eu-nocarrier]') && !!document.querySelector('[data-eu-card="n3"] [data-eu-track]')), 'تلقائياً: رقم ١٢ خانة بلا شركة ⇒ DHL بالقاعدة وبالكرت (بلا ضغط)');
    ok(errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length === 0, 'بلا أخطاء JS ' + errs.slice(0, 2));
  } finally { await browser.close(); }
  console.log('\n' + pass + ' ✔ / ' + fails + ' ✘'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
