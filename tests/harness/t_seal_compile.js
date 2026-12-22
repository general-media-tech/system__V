// المالك ٢١ ك١ (seq 2189-2190): «بس تنتهي الفاتورة من التجميع تنختم وتصير جاهزة للشحن» ⇒ sealed_at + تقرير التجهيز
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const [A] = await H.call('/rest/v1/products', [{ name: 'منتج مربوط', barcode: 'SEAL-A', price: 10, china: 2, haleb: 0 }]);
  await H.call('/rest/v1/import_log', [{ id: 971, inv_number: 'EU-SEAL-1', inv_type: 'germany', status: 'transit', supplier: 'م', total_amount: 10, cash_payment: 0, transferred: false,
    items_snapshot: [{ id: A.id, name: A.name, qty: 1, unit_price: 10, notes: '⚠️ ناقصها شاحن' }] }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 7000 });
  try {
    await pg.evaluate(() => { window.__w = ''; window.open = () => ({ document: { write: s => { window.__w += s; }, close() {} } });
      GMTAsk.confirm = async () => true; GMTAsk.prompt = async () => 'تعديل'; window.alert = () => {};
      window._invOpen = { id: 971, kind: 'germany' };
      d_items_ref = [{ name: 'منتج مربوط', qty: 1, barcode: 'SEAL-A', product: { id: 'x', barcode: 'SEAL-A' }, notes: '⚠️ ناقصها شاحن' }]; });
    await pg.evaluate(() => sealCompile()); await pg.waitForTimeout(800);
    let row = (await H.call('/__dump', undefined, 'GET')).import_log.find(r => r.id === 971);
    ok(!!row.sealed_at && row.sealed_by === 'purchases', 'الختم انكتب (sealed_at + sealed_by)');
    const w = await pg.evaluate(() => window.__w);
    ok(/جاهزة للشحن/.test(w) && /شاحن/.test(w), 'طلع تقرير التجهيز مع شارة «جاهزة للشحن»');
    // (PUR-F42) الشارة بقائمة المشتريات
    ok(await pg.evaluate(() => { try { render(); } catch (_) {} return !!document.querySelector('[data-seal-badge]'); }), 'بطاقة الفاتورة بالقائمة عليها شارة «🔒 جاهزة للشحن»');
    // (PUR-F42) وهي مختومة: الحفظ مقفول
    const guard = await pg.evaluate(() => { window.__t = ''; window.toast = (m) => { window.__t += m; }; const r = (typeof _sealGuard === 'function') ? _sealGuard() : null; return { r, t: window.__t }; });
    ok(guard.r === true && /مختومة/.test(guard.t), 'الفاتورة المختومة: الحفظ مقفول برسالة «افتح الختم أولاً»');
    await pg.evaluate(() => sealCompile()); await pg.waitForTimeout(800);
    row = (await H.call('/__dump', undefined, 'GET')).import_log.find(r => r.id === 971);
    ok(!row.sealed_at, 'ختم مرّة تانية ⇒ فتح الختم (بسبب إجباري) والعلامة انمسحت');
    const open2 = await pg.evaluate(() => _sealGuard());
    ok(open2 === false, 'بعد فتح الختم الحفظ مسموح');
    ok(errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length === 0, 'بلا أخطاء JS ' + errs.slice(0, 2));
  } finally { await browser.close(); }
  console.log('\n' + pass + ' ✔ / ' + fails + ' ✘'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
