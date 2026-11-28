// (TASK-A0594 · المالك seq A1151) جذر التضاعف: إعادة إرسال فاتورة النقل نفسها ⇒ المصدر صفر ⇒ «ارفع المصدر وأتمّ» يخلق بضاعة من لا شيء
// ① نقلٌ سابق للصنف نفسه بين الفرعين نفسيهما خلال ١٤ يوماً + المصدر لا يكفي ⇒ يُوقف (بلا كلمة السرّ السيادية) ولا تتغيّر الكمّيات
// ② بلا نقلٍ سابق ⇒ السلوك القديم (سؤال «ارفع المصدر») كما هو
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const P = await H.call('/rest/v1/products', [{ name: 'كاميرا تكرار', barcode: 'DUP1', price: 500, haleb: 0, daraa: 1 }, { name: 'كاميرا جديدة', barcode: 'DUP2', price: 500, haleb: 0, daraa: 0 }]);
  const D0 = await H.call('/__dump', undefined, 'GET'); const prod = b => (D0.products || []).find(x => x.barcode === b);
  const A = prod('DUP1'), B = prod('DUP2');
  const T = await H.call('/rest/v1/branch_stock_transfers', [{ transfer_number: 'TRF-T1', from_branch: 'haleb', to_branch: 'daraa', status: 'received', created_at: new Date(Date.now() - 2 * 864e5).toISOString() }]);
  const D1 = await H.call('/__dump', undefined, 'GET'); const tid = (D1.branch_stock_transfers || []).find(x => x.transfer_number === 'TRF-T1').id;
  await H.call('/rest/v1/stock_transfer_items', [{ transfer_id: tid, product_id: String(A.id), qty: 1, created_at: new Date(Date.now() - 2 * 864e5).toISOString() }]);
  const { browser, pg } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 1200, mobile: false, wait: 5000 });
  await pg.waitForFunction(() => !!window.GMTStock, null, { timeout: 15000 });
  const r1 = await pg.evaluate(async (id) => { window.__asked = []; window.GMTAuth = { ask: async (k, m) => { window.__asked.push([k, m]); return false; } };
    return await GMTStock.transfer({ productId: id, fromBranch: 'haleb', toBranch: 'daraa', qty: 1, productName: 'كاميرا تكرار' }); }, String(A.id));
  const asked = await pg.evaluate(() => window.__asked);
  ok(r1 && r1.ok === false && r1.cancelled && Array.isArray(r1.duplicate) && r1.duplicate[0].transfer_number === 'TRF-T1', '① نقلٌ سابق + المصدر صفر ⇒ أُوقف كتكرار: ' + JSON.stringify(r1 && { ok: r1.ok, err: r1.error }));
  ok(asked.length === 1 && asked[0][0] === 'sovereign' && /إعادة إرسال/.test(asked[0][1]), '① طُلبت كلمة السرّ السيادية مع شرح «إعادة إرسال»');
  const D2 = await H.call('/__dump', undefined, 'GET'); const a2 = (D2.products || []).find(x => x.barcode === 'DUP1');
  ok(a2.haleb === 0 && a2.daraa === 1, '① لا تغيير بالكمّيات (حلب 0 · درعا 1): ' + a2.haleb + ' · ' + a2.daraa);
  const r2 = await pg.evaluate(async (id) => { window.__conf = 0; window.GMTAsk = { confirm: async () => { window.__conf++; return false; } };
    return await GMTStock.transfer({ productId: id, fromBranch: 'haleb', toBranch: 'daraa', qty: 1, productName: 'كاميرا جديدة' }); }, String(B.id));
  ok(r2 && r2.cancelled && !r2.duplicate && await pg.evaluate(() => window.__conf === 1), '② بلا نقلٍ سابق ⇒ السؤال القديم «ارفع المصدر» كما هو');
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
