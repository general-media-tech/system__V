// (INV-F39d · seq 2173–2176) ترحيل الفاتورة كاملةً ⇒ أرقام الأجهزة المسجَّلة بسطورها تدخل gmt_serials (in_stock + فاتورة + سعر السطر)
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
(async () => {
  await H.seed();
  const [A] = await H.call('/rest/v1/products', [{ name: 'كاميرا اختبار', barcode: 'SRH-A', price: 100, china: 0, haleb: 0 }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1200, h: 900, mobile: false, wait: 6500 });
  try {
    const run = (moved) => pg.evaluate(async ({ pid, moved }) => {
      window.toast = () => {};
      const s = { id: 977, inv_number: 'EU-SRH-1', dest_branch: 'china', inv_date: '2026-12-20' };
      const items = [{ id: pid, name: 'كاميرا اختبار', qty: 2, unit_price: 91.5, serials: [{ code: '350000000000001', kind: 'imei' }, 'SN-TEST-0002'] }];
      const m = {}; m[pid] = moved; await _registerSerials(s, items, m); return true;
    }, { pid: A.id, moved });
    await run(1); await pg.waitForTimeout(600);
    let rows = ((await H.call('/__dump', undefined, 'GET')).gmt_serials || []);
    ok(rows.length === 0, 'استلام جزئي (١ من ٢) ⇒ ما انكتب أيّ رقم');
    await run(2); await pg.waitForTimeout(800);
    rows = ((await H.call('/__dump', undefined, 'GET')).gmt_serials || []);
    ok(rows.length === 2, 'ترحيل كامل ⇒ سجّل رقمين بـgmt_serials (' + rows.length + ')');
    const r = rows.find(x => x.code === '350000000000001') || {};
    ok(r.status === 'in_stock' && r.kind === 'imei' && r.purchase_ref === 'EU-SRH-1' && Number(r.purchase_cost) === 91.5 && String(r.purchase_invoice_id) === '977', 'الصفّ: in_stock · imei · فاتورة EU-SRH-1 · كلفة السطر 91.5');
    await run(2); await pg.waitForTimeout(800);
    rows = ((await H.call('/__dump', undefined, 'GET')).gmt_serials || []);
    ok(rows.length === 2, 'إعادة الترحيل ما بتكرّر (idempotent)');
    ok(errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length === 0, 'بلا أخطاء JS ' + errs.slice(0, 2));
  } finally { await browser.close(); }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
