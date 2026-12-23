// (INV-F40c · F41a · F41b) نقطة البيع/الأدمن: «➕ إضافة رقم» من بطاقة المسح · الكلفة الفعلية ببطاقة الجهاز · متوسط كلفة القطع بتفاصيل فاتورة البيع — للأدمن بس (أرقام اصطناعية)
const H = require('./h.js'), OUT = process.env.GMT_OUT || '/tmp/gmt-out';
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const T = (pg, q) => pg.evaluate(q => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }, q);
(async () => {
  await H.seed();
  const [A] = await H.call('/rest/v1/products', [{ name: 'كاميرا البيع', barcode: '9990000000011', price: 200, wholesale_price: 150, cost_price: 118, haleb: 3, daraa: 0, category: 'الكاميرات › كاميرات كانون جديدة' }]);
  await H.call('/rest/v1/gmt_serials', [
    { code: 'PSA0001X1', kind: 'serial', product_id: A.id, product_name: A.name, status: 'in_stock', branch_key: 'haleb', purchase_cost: 121.5, purchased_at: '2026-12-01T00:00:00Z', purchase_ref: 'EU-PS-1', history: [] },
    { code: 'PSA0002X2', kind: 'serial', product_id: A.id, product_name: A.name, status: 'sold', branch_key: 'haleb', purchase_cost: 110, sale_invoice_id: '7701', sale_inv_number: 'S-7701', history: [] },
    { code: 'PSA0003X3', kind: 'serial', product_id: A.id, product_name: A.name, status: 'sold', branch_key: 'haleb', purchase_cost: 130, sale_invoice_id: '7701', sale_inv_number: 'S-7701', history: [] }]);
  await H.call('/rest/v1/invoices', [{ id: 7701, inv_number: 'S-7701', branch_key: 'haleb', total: 400, sale_type: 'نقدي', created_at: new Date().toISOString() }]);
  await H.call('/rest/v1/invoice_items', [{ invoice_id: 7701, product_id: A.id, product_name: A.name, qty: 2, unit_price: 200, cost_price: 118, wholesale_price: 150, serials: [{ code: 'PSA0002X2', kind: 'serial' }, { code: 'PSA0003X3', kind: 'serial' }] }]);
  /* الأدمن داخل نقطة البيع: جلسة فرع + دور أدمن (متل t_serial_count_card) */
  const inv = () => { allHistoryInvoices = [{ id: 7701, inv_number: 'S-7701', total: 400, sale_type: 'نقدي', created_at: new Date().toISOString() }]; return openInvDetailModal(7701); };
  for (const W of [390, 1366]) {
    const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT.replace(/daraa/g, 'haleb').replace(/درعا/g, 'حلب'), w: W, h: W < 500 ? 844 : 900, mobile: W < 500, wait: 5000 });
    try {
      ok(await pg.evaluate(() => !window.GMTSerialStock), W + ': الوحدة ما بتنحمّل مع الصفحة (عند الحاجة بس)');
      await pg.evaluate(() => { window.GMTRole = Object.assign(window.GMTRole || {}, { isAdmin: () => true }); openAdminScanner(); }); await sleep(600);
      await pg.fill('[data-entry]', '9990000000011'); await pg.press('[data-entry]', 'Enter'); await pg.waitForSelector('[data-ser-add]', { timeout: 8000 });
      const n0 = W === 390 ? 1 : 2; ok(new RegExp(n0 + ' مسجَّلة من 3').test(await T(pg, '[data-ser-n]')), W + ': البطاقة ' + await T(pg, '[data-ser-n]') + ' (كاميرا بتصنيفها حتى بلا إعداد)');
      await pg.screenshot({ path: OUT + '/pos_scan_' + W + '.png' });
      if (W === 390) {
        await pg.click('[data-ser-add]'); await pg.waitForSelector('#gmt-serial-entry', { timeout: 8000 });
        ok(await pg.evaluate(() => { const w = document.querySelector('#gmt-serial-entry [data-se-in]'), r = w.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + 8) === w; }), 'نافذة الإضافة فوق الماسح (قابلة للكتابة)');
        await pg.fill('[data-se-in]', 'PSN77777777'); await pg.press('[data-se-in]', 'Enter'); await sleep(700); await pg.click('[data-se-ok]'); await sleep(1500);
        const g = (await H.call('/__dump', undefined, 'GET')).gmt_serials.find(x => x.code === 'PSN77777777') || {};
        ok(g.status === 'in_stock' && g.branch_key === 'haleb' && String(g.product_id) === String(A.id), 'انحفظ بفرع نقطة البيع'); ok(/2 مسجَّلة من 3/.test(await T(pg, '[data-ser-n]')), 'العدّاد تحدّث فوراً ٢ من ٣');
      }
      await pg.click('[data-ser-list]'); await sleep(300); await pg.click('[data-ser-code="PSA0001X1"]'); await pg.waitForSelector('#gmt-adminscan-serial-card [data-gss-cost]', { timeout: 8000 });
      const t = await T(pg, '#gmt-adminscan-serial-card'); ok(/\$121\.50/.test(t) && /2026-12-01/.test(t) && /EU-PS-1/.test(t) && /أغلى من المتوسط بـ3\.50\$/.test(t), W + ': بطاقة الجهاز — الكلفة الفعلية وتاريخ الشراء والفرق عن المتوسط');
      await pg.screenshot({ path: OUT + '/pos_card_' + W + '.png' }); await pg.click('#gmt-adminscan-serial-card [data-close]');
      await pg.evaluate(() => { const r = document.getElementById('gmt-admin-scanner'); r && (r._gmtModal ? r._gmtModal.close() : r.remove()); }); await pg.evaluate(inv); await pg.waitForSelector('[data-gss-sale]', { timeout: 8000 });
      const s = await T(pg, '[data-gss-sale]'); ok(/متوسط الكلفة الفعلية: 120\.00\$/.test(s) && /كلفة الفاتورة: 118\.00\$/.test(s) && /2 من 2/.test(s) && /110\.00\$/.test(s), W + ': فاتورة البيع — المتوسط ١٢٠ مقابل ١١٨ وكلفة كلّ رقم: ' + s.slice(0, 150));
      await pg.evaluate(() => document.querySelector('[data-gss-sale]').scrollIntoView({ block: 'center' })); await sleep(200); await pg.screenshot({ path: OUT + '/pos_sale_' + W + '.png' });
      ok(!errs.filter(e => !/favicon|404|400|406|Failed to load/.test(e)).length, W + ': لا أخطاء JS ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|Failed to load/.test(e)).slice(0, 2)));
    } finally { await browser.close(); }
  }
  const D = await H.call('/__dump', undefined, 'GET'); ok(Number(D.invoice_items.find(i => i.invoice_id == 7701).cost_price) === 118 && Number(D.products.find(p => p.id === A.id).cost_price) === 118 && Number(D.products.find(p => p.id === A.id).haleb) === 3, 'عرض فقط: كلفة الفاتورة والمنتج والكمّية ما تغيّروا');
  { const { browser, pg } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, wait: 5000 }); const urls = []; pg.on('request', q => urls.push(q.url())); await pg.evaluate(inv); await sleep(2000);
    ok(/PSA0002X2/.test(await T(pg, '#idm-items-list')) && !(await pg.$('[data-gss-sale]')) && !urls.some(u => /purchase_cost/.test(u)), 'موظّف: نفس الفاتورة بلا أيّ كلفة'); await browser.close(); }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.stack); process.exit(1); });
