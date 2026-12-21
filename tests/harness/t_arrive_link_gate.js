// المالك ٢١ ك١ (seq 2174): «بكلّ فاتورة شراء بعد ما نستلم المنتج لازم ينربط بمنتج عنّا» ⇒ قفل الاستلام على البنود غير المربوطة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/__opts', { transit_trigger: true });
  const [A] = await H.call('/rest/v1/products', [{ name: 'منتج مربوط', barcode: 'LNK-A', price: 10, china: 2, haleb: 0 }]);
  await H.call('/rest/v1/import_log', [
    { id: 961, inv_number: 'IMP-GATE-1', inv_type: 'china', status: 'transit', supplier: 'م', total_amount: 30, cash_payment: 0, transferred: false,
      items_snapshot: [{ id: A.id, name: A.name, qty: 1, unit_price: 10 }, { id: null, name: 'فلاش أوبن بوكس بلا ملفّ', qty: 2, unit_price: 10, unlinked: true }] },
    { id: 962, inv_number: 'IMP-GATE-2', inv_type: 'china', status: 'transit', supplier: 'م', total_amount: 10, cash_payment: 0, transferred: false,
      items_snapshot: [{ id: A.id, name: A.name, qty: 1, unit_price: 10 }] }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT + ";try{localStorage.setItem('gmt_blind_recv','0')}catch(e){}", w: 1366, h: 900, mobile: false, wait: 7000 });
  try {
    await pg.evaluate(() => { window.__al = []; window.alert = (m) => { window.__al.push(String(m)); }; });
    await pg.evaluate(() => markArrived('961')); await pg.waitForTimeout(700);
    const al = await pg.evaluate(() => window.__al.join('|'));
    ok(/غير مربوط بمنتج/.test(al) && /فلاش أوبن بوكس بلا ملفّ/.test(al) && /×2/.test(al), 'بند بلا منتج ⇒ رسالة منع تذكر اسمه وكمّيته · ' + al.slice(0, 90));
    ok(await pg.evaluate(() => !document.getElementById('gmt-arrival-ov')), 'ما انفتحت نافذة الاستلام');
    ok(!(await H.call('/__dump', undefined, 'GET')).import_log.find(r => r.id === 961).transferred, 'الفاتورة ما انرحّلت');
    await pg.evaluate(() => markArrived('962')); await pg.waitForSelector('#gmt-arrival-ov', { timeout: 15000 });
    ok(true, 'الفاتورة المربوطة كلّها ⇒ تفتح نافذة الاستلام عادي');
    ok(errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length === 0, 'بلا أخطاء JS ' + errs.slice(0, 2));
  } finally { await browser.close(); }
  console.log('\n' + pass + ' ✔ / ' + fails + ' ✘'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
