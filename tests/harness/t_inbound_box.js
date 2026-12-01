// (ORD-F16 م٣ · المالك seq B1267 «المربع اللي فوق يصير فيه اشعارات … المرتجعات او الفواتير المشتريه وصلت بانتظار الاستلام»)
//  ① «📥 لازم نستلم»: 🔴 مشتريات وصلت (من الحالة المحفوظة carrier_live بلا قراءة حيّة) · 🔴 مرتجع وصل لمكتب الشحن · بالطريق · لسّا ما انشحنت
//  ② ضغط «مرتجع وصل» ⇐ تبويب المرتجعات · ضغط «مشتريات» ⇐ نافذة 📥
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const base = { inv_type: 'instant', status: 'transit', dest_branch: 'haleb', currency: 'USD', items_snapshot: [], total_qty: 1, total_amount: 10, cash_payment: 10, inv_date: '2026-12-01' };
  await H.call('/rest/v1/import_log', [
    Object.assign({}, base, { id: 7301, inv_number: 'PO-B-1', supplier: 'مورّد وصل', shipping_company: 'هافال', tracking_number: '11', carrier_live: { cls: 'branch', provider: 'mufti', status: 'وصلت', checked_at: new Date().toISOString() } }),
    Object.assign({}, base, { id: 7302, inv_number: 'PO-B-2', supplier: 'مورّد بالطريق', shipping_company: 'هافال', tracking_number: '22' }),
    Object.assign({}, base, { id: 7303, inv_number: 'PO-B-3', supplier: 'مورّد بلا إيصال' })]);
  const ob = { phone: '0933000555', product: 'x', qty: 1, price: 10, branch: 'حلب', shipping_company: 'المفتي', tracking_number: '9001', shipped_at: new Date().toISOString() };
  await H.call('/rest/v1/gmt_orders', [Object.assign({ name: 'مرتجع وصل', status: 'shipped', return_info: { stage: 'arrived', reason: 'رفض', at: new Date().toISOString() } }, ob),
    Object.assign({ name: 'مرتجع بالطريق', status: 'shipped', tracking_number: '9002', return_info: { stage: 'transit', reason: 'رفض', at: new Date().toISOString() } }, ob)]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 9000 });
  await pg.waitForFunction(() => document.querySelectorAll('#inbound-strip [data-inbound-k]').length >= 5, null, { timeout: 15000 }).catch(() => {});
  const L = await pg.evaluate(() => [...document.querySelectorAll('#inbound-strip [data-inbound-k]')].map(b => b.getAttribute('data-inbound-k') + ':' + b.textContent.replace(/\s+/g, ' ').trim()));
  const has = (k, rx) => L.some(x => x.indexOf(k + ':') === 0 && rx.test(x));
  ok(has('po_arr', /1 شحنة مشتريات وصلت.*روح استلمها/), '① 🔴 مشتريات وصلت (من الحالة المحفوظة): ' + JSON.stringify(L.filter(x => /po_arr/.test(x))));
  ok(has('ret_arr', /1 مرتجع وصل لمكتب الشحن/), '① 🔴 مرتجع وصل لمكتب الشحن — روح استلمه');
  ok(has('po_road', /1 شحنة مشتريات بالطريق/) && has('ret_road', /1 مرتجع بالطريق/) && has('po_wait', /1 فاتورة شراء لسّا ما انشحنت/), '① وللعلم: بالطريق (مشتريات · مرتجع) · لسّا ما انشحنت');
  ok(await pg.evaluate(() => /لازم نستلم/.test(document.getElementById('inbound-strip').innerText) && /2/.test(document.querySelector('#inbound-strip [data-inbound-box]').innerText)), '① العنوان «📥 لازم نستلم» مع عدّاد الأحمر 2');
  await pg.evaluate(() => document.querySelector('#inbound-strip [data-inbound-k="ret_arr"]').click()); await sleep(500);
  ok(await pg.evaluate(() => currentTab === 'returned'), '② «مرتجع وصل» ⇐ تبويب المرتجعات');
  await pg.evaluate(() => document.querySelector('#inbound-strip [data-inbound-k="po_arr"]').click()); await sleep(1500);
  ok(await pg.evaluate(() => currentTab === 'inbound'), '② «مشتريات وصلت» ⇐ تبويب «📥 لازم نستلمها» (ORD-F18)');
  ok(!errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
