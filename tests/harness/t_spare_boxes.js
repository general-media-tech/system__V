// (PUR-F43 · seq 2171/2187) مخزون الكراتين الاحتياطي: أدمن فقط + مكان + عدّاد + استيراد من الفواتير
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/import_log', [{ id: 981, inv_number: 'EU-BOX-1', inv_type: 'germany', status: 'transit', supplier: 'م', total_amount: 10, cash_payment: 0, items_snapshot: [{ name: 'كرتونة 700D فارغة', qty: 2, unit_price: 0 }, { name: 'منتج عادي', qty: 1, unit_price: 5 }] }]);
  const a = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1200, h: 900, mobile: false, wait: 6500 });
  try {
    await a.pg.waitForFunction(() => { const b = document.getElementById('btn-po-boxes'); return b && b.style.display !== 'none'; }, null, { timeout: 12000 }).catch(() => {});
    ok(await a.pg.evaluate(() => { const b = document.getElementById('btn-po-boxes'); return !!b && b.style.display !== 'none'; }), 'زرّ «📦 كراتين» ظاهر للأدمن');
    await a.pg.evaluate(() => { GMTAsk.confirm = async () => true; GMTAsk.prompt = async (q, d) => /اسم/.test(q) ? 'كرتونة Canon 700D' : /العدد/.test(q) ? '3' : 'رفّ 2 / مستودع الصين'; });
    await a.pg.evaluate(() => GMTSpareBoxes.open()); await a.pg.waitForSelector('#gmt-spare-boxes [data-sb-add]', { timeout: 8000 });
    ok(await a.pg.evaluate(() => document.getElementById('gmt-spare-boxes').hasAttribute('data-gmt-modal')), 'النافذة بـdata-gmt-modal');
    await a.pg.evaluate(() => document.querySelector('[data-sb-add]').click()); await a.pg.waitForSelector('[data-sb-row]', { timeout: 8000 });
    ok(await a.pg.evaluate(() => /Canon 700D/.test(document.querySelector('[data-sb-row]').innerText) && /رفّ 2/.test(document.querySelector('[data-sb-row]').innerText) && document.querySelector('[data-sb-qty]').textContent === '3'), 'أُضيفت: الاسم + المكان + العدد ٣');
    await a.pg.evaluate(() => document.querySelector('[data-sb-dec]').click()); await a.pg.waitForTimeout(400);
    ok(await a.pg.evaluate(() => document.querySelector('[data-sb-qty]').textContent === '2'), 'زرّ − نقّص لـ٢');
    const saved = await H.call('/__dump', undefined, 'GET'); const row = (saved.gmt_settings || []).find(r => r.key === 'spare_boxes');
    ok(!!row && JSON.parse(row.value)[0].qty === 2, 'انحفظ بـgmt_settings.spare_boxes (العدد ٢)');
    await a.pg.evaluate(() => document.querySelector('[data-sb-imp]').click()); await a.pg.waitForTimeout(900);
    ok(await a.pg.evaluate(() => /كرتونة 700D فارغة/.test(document.getElementById('gmt-spare-boxes').innerText)), 'الاستيراد من الفواتير جاب «كرتونة 700D فارغة»');
    ok(a.errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length === 0, 'بلا أخطاء JS ' + a.errs.slice(0, 2));
    const s = await H.open('purchase.html', { init: H.STAFF_INIT, w: 1200, h: 900, mobile: false, wait: 5000 });
    await s.pg.waitForTimeout(2500);
    ok(await s.pg.evaluate(() => { const b = document.getElementById('btn-po-boxes'); return !b || b.style.display === 'none'; }), 'الموظّف ما بيشوف الزرّ');
    await s.browser.close();
  } finally { await a.browser.close(); }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
