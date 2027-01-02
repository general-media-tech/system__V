// ADM-X04 — صور المنتجات في تفاصيل الفاتورة وملف الزبون ومراجعة البيع؛ قراءة فقط.
const H = require('./h.js');
let fails = 0, pass = 0;
const ok = (condition, message) => {
  console.log((condition ? '  ✔ ' : '  ✘ ') + message);
  if (condition) pass++; else fails++;
};
const ignoredError = /favicon|404|Failed to load|Failed to fetch|net::ERR/i;
const IMAGE = 'https://img.example.invalid/adm-x04-product.jpg';

(async () => {
  await H.seed();
  const products = await H.call('/rest/v1/products', [
    { name: 'منتج بصورته', barcode: 'ADM-X04-IMG', price: 90, wholesale_price: 70, cost_price: 50, image_url: IMAGE },
    { name: 'منتج بلا صورة', barcode: 'ADM-X04-NOIMG', price: 40, wholesale_price: 30, cost_price: 20 }
  ]);
  const imageProduct = products[0], noImageProduct = products[1];
  const [invoice] = await H.call('/rest/v1/invoices', [{
    inv_number: 'ADM-X04-1', branch_key: 'haleb', branch_name: 'حلب', total: 170, items_count: 3,
    customer_name: 'زبون اختبار الصور', customer_phone: '0933900047', created_at: '2026-12-14T10:00:00Z',
    sale_type: 'نقدي', cashier_name: 'فاحص الصور', paid_amount: 170, remaining_amount: 0
  }]);
  await H.call('/rest/v1/invoice_items', [
    { invoice_id: invoice.id, product_id: imageProduct.id, product_name: 'منتج بصورته', qty: 1, unit_price: 90, total: 90 },
    { invoice_id: invoice.id, product_id: noImageProduct.id, product_name: 'منتج بلا صورة', qty: 1, unit_price: 40, total: 40 },
    { invoice_id: invoice.id, product_name: 'بند قديم بلا product_id', qty: 1, unit_price: 40, total: 40 }
  ]);

  const opened = await H.open('admin_pos.html?tab=customers', { init: H.ADMIN_INIT, w: 390, h: 900, mobile: true, wait: 6000 });
  const { browser, pg, errs } = opened;
  try {
    const apiMethods = [];
    pg.on('request', request => {
      const url = request.url();
      if (url.includes('/rest/v1/') && !/gmt_telemetry/.test(url) && !/__probe__/.test(request.postData() || '')) apiMethods.push({ method: request.method(), url: url.split('?')[0], body: (request.postData() || '').slice(0, 120) });   /* (B مراجعة 0047) القياس والفحص الذاتي (كمية 0 لـ__probe__) مو كتابة */
    });
    await pg.evaluate(async () => { await loadInvoices(); });

    await pg.evaluate(id => openInvoiceDetail(id), invoice.id);
    await pg.waitForTimeout(1000);
    const invoiceImages = await pg.locator('#modal-body .item-row img').evaluateAll(els => els.map(el => el.getAttribute('src')));
    ok(invoiceImages.length === 1 && invoiceImages[0] === IMAGE,
      'openInvoiceDetail: صورة واحدة للمنتج ذي image_url، ولا صور للبندين الآخرين — ' + JSON.stringify(invoiceImages));

    await pg.evaluate(() => { const m = document.getElementById('modal'); if (m) m.style.display = 'none'; });
    await pg.evaluate(([phone, name]) => openCustomerProfile(phone, name), ['0933900047', 'زبون اختبار الصور']);
    await pg.waitForFunction(() => document.querySelectorAll('#cust-profile [data-cp-bought]').length === 3, null, { timeout: 15000 }).catch(() => {});
    await pg.waitForFunction(() => ![...document.querySelectorAll('#cust-profile [data-cp-bought] img')].some(i => /^data:/.test(i.getAttribute('src') || '')), null, { timeout: 8000 }).catch(() => {});   /* (مراجعة 0047) الصورة الكسولة بتبدأ بنقطة مؤقّتة */
    const customerRows = await pg.locator('#cust-profile [data-cp-bought]').evaluateAll(rows => rows.map(row => ({ text: row.innerText, imgs: [...row.querySelectorAll('img')].map(img => img.getAttribute('src')) })));
    ok(customerRows.length === 3 && customerRows.filter(row => row.imgs.length === 1 && row.imgs[0] === IMAGE).length === 1 && customerRows.filter(row => row.imgs.length === 0).length === 2,
      'openCustomerProfile: الصورة للمنتج المطابق فقط؛ بلا صورة لبند بلا product_id أو لمنتج بلا image_url — ' + JSON.stringify(customerRows));

    await pg.evaluate(() => { const p = document.getElementById('cust-profile'); if (p) p.remove(); });
    await pg.evaluate(id => openSaleReview(id), invoice.id);
    await pg.waitForTimeout(1000);
    const reviewImages = await pg.locator('#modal-body img').evaluateAll(els => els.map(el => el.getAttribute('src')).filter(Boolean));
    ok(reviewImages.length === 1 && reviewImages[0] === IMAGE,
      'openSaleReview: صورة المنتج المطابق فقط — ' + JSON.stringify(reviewImages));

    const writes = apiMethods.filter(x => x.method !== 'GET' && !/rpc\/gmt_voucher_find/.test(x.url));   /* قراءة رصيد القسيمة بتنبعت POST (ADMIN-Y13) */
    ok(writes.length === 0, 'كل طلبات REST الناتجة عن وظائف عرض الصور GET فقط؛ طلبات غير GET=' + writes.length + ' ' + JSON.stringify(writes.slice(0, 4)));
    const real = errs.filter(e => !ignoredError.test(e));
    ok(real.length === 0, 'لا أخطاء JavaScript غير المتجاهلة: ' + JSON.stringify(real.slice(0, 3)));
  } finally {
    await browser.close();
  }

  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
