// PUR-F47 — تتبّع حيّ عبر إضافة كروم: الجسر postMessage (الإضافة مُحاكاة) ⇒ زرّ «تحديث حيّ» يرسل الأرقام ⇒ النتيجة تظهر شارةً على الكرت (عرض فقط)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed(); const now = new Date().toISOString();
  await H.call('/rest/v1/import_log', [{ id: 982, inv_number: 'EU-L', inv_type: 'germany', supplier: 'x', inv_date: '2026-12-01', status: 'transit', total_amount: 0, eur_rate: 1.1, items_snapshot: [], created_at: now }]);
  await H.call('/rest/v1/gmt_eu_parcels', [{ id: 'l1', title: 'فلاش', tracking: '358110318601', carrier: 'dhl', status: 'transit', eur_price: 38, bought_at: '2026-12-16', invoice_id: 982, stage_dates: {}, created_at: now }, { id: 'l2', title: 'هيرميس', tracking: '53353169400672', carrier: 'hermes', status: 'transit', eur_price: 37, bought_at: '2026-12-18', invoice_id: 982, stage_dates: {}, created_at: now }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1280, h: 900, wait: 4500 });
  try {
    await pg.evaluate(() => { const o = document.getElementById('gmt-wn-ov'); if (o) o.remove(); }); await pg.evaluate(() => openEuParcels()); await pg.waitForSelector('[data-euparcels]', { timeout: 8000 }); await sleep(700);
    ok(await pg.evaluate(() => !!document.querySelector('[data-eu-live-go]') && !!document.querySelector('a[data-eu-ext][href="gmt-track-ext.zip"]')), 'زرّ «🔄 تحديث حيّ» + «🧩 تثبيت الإضافة» (رابط الـzip) ظاهران');
    await pg.click('[data-eu-live-go]'); await sleep(300);
    ok(await pg.evaluate(() => !document.querySelector('.eu-live')), 'بلا إضافة: ما في شارات + تنبيه بالتثبيت (لا يتظاهر بتحديث)');
    // محاكاة الإضافة: تعلن جاهزيتها، وتردّ على الطلب بنتيجة
    await pg.evaluate(() => { window.__ask = null; window.addEventListener('message', e => { if (e.source === window && e.data && e.data.gmtTrackAsk) { window.__ask = e.data.gmtTrackAsk.nums; setTimeout(() => window.postMessage({ gmtTrackResult: [{ number: '358110318601', text: 'Shipment 358110318601 — Delivered to recipient 21.12.2026' }, { number: '53353169400672', text: 'Parcel in transit, arrived at sorting center' }] }, location.origin), 50); } }); window.postMessage({ gmtTrackReady: '1.0.0' }, location.origin); });
    await sleep(300);
    ok(await pg.evaluate(() => { const a = document.querySelector('[data-eu-ext]'); return !a || a.style.display === 'none'; }), 'بعد جاهزية الإضافة يختفي «تثبيت الإضافة»');
    await pg.click('[data-eu-live-go]'); await sleep(700);
    ok(await pg.evaluate(() => (window.__ask || []).sort().join('|') === '358110318601|53353169400672'), 'الزرّ يرسل أرقام الشحنات المفتوحة للإضافة');
    const b1 = await pg.evaluate(() => (document.querySelector('[data-eu-card="l1"] .eu-live') || {}).textContent || ''), b2 = await pg.evaluate(() => (document.querySelector('[data-eu-card="l2"] .eu-live') || {}).textContent || '');
    ok(/سُلّمت/.test(b1), 'DHL «Delivered» ⇒ شارة «سُلّمت — تأكّد ثمّ اضغط وصلتني»: ' + b1.slice(0, 50));
    ok(/بالطريق/.test(b2), 'Hermes «in transit» ⇒ شارة «بالطريق»: ' + b2.slice(0, 40));
    const d = JSON.parse(await H.call('/__dump', undefined, 'GET').then(x => typeof x === 'string' ? x : JSON.stringify(x)));
    ok((d.gmt_eu_parcels || []).filter(x => x.id === 'l1' || x.id === 'l2').every(x => x.status === 'transit'), 'عرض فقط: حالة الشحنتين بالقاعدة ما تغيّرت (القرار بيدك)');
    ok(errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length === 0, 'بلا أخطاء JS ' + errs.slice(0, 2));
  } finally { await browser.close(); }
  // (PUR-F101) الموبايل: إضافات كروم ما بتشتغل ⇒ الزرّين مخفيين
  { const m = await H.open('purchase.html', { init: H.ADMIN_INIT + ";Object.defineProperty(navigator,'userAgent',{get:()=>'Mozilla/5.0 (Linux; Android 14) Chrome/130 Mobile'});", w: 390, h: 900, mobile: true, wait: 4500 });
    try {
      await m.pg.evaluate(() => { const o = document.getElementById('gmt-wn-ov'); if (o) o.remove(); }); await m.pg.evaluate(() => openEuParcels()); await m.pg.waitForSelector('[data-euparcels] [data-eu-card]', { timeout: 8000 }); await sleep(700);
      ok(await m.pg.evaluate(() => ['[data-eu-live-go]', '[data-eu-ext]'].every(q => { const b = document.querySelector(q); return b && b.offsetParent === null; })), 'على الموبايل: زرّ الإضافة و«تحديث حيّ» مخفيين');
    } finally { await m.browser.close(); } }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
