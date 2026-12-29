// (تدقيق C2514) أداة التسويات: قطعة انباعت وما نقصت من المخزون ⇒ بتبيّن، ومع اسم الصنف اللي نقص بدالها · والسليم ما بيطلع
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const P = await H.call('/rest/v1/products', ['بطارية', 'كاميرا أوبن', 'كاميرا بودي', 'عدسة', 'فلاش', 'حامل', 'معدودة'].map((n, i) => ({ id: 'sm-' + i, name: 'فحص ' + n, price: 10, cost_price: 5, haleb: 5 })));
  const at = h => new Date(Date.now() - 5 * 864e5 + h * 36e5).toISOString();
  const inv = (n, x) => Object.assign({ inv_number: 'S-' + n, branch_key: 'haleb', branch_name: 'حلب', total: 10, paid_amount: 10, remaining_amount: 0, created_at: at(0) }, x || {});
  const I = await H.call('/rest/v1/invoices', [inv(1), inv(2), inv(3), inv(4), inv(5, { notes: 'بيع من عهدة' }), inv(6, { total: -10 }), inv(7), inv(8)]);
  const it = (i, p, q) => ({ invoice_id: I[i].id, product_id: P[p].id, product_name: P[p].name, branch_key: 'haleb', qty: q, unit_price: 10, total: 10 });
  await H.call('/rest/v1/invoice_items', [it(0, 0, 2), it(1, 1, 1), it(2, 3, 1), it(3, 0, 1), it(4, 4, 1), it(5, 5, 1), it(6, 6, 1), Object.assign(it(7, 0, 1), { product_id: null, product_name: 'كفر بلا موديل' })]);
  const mv = (p, d, h, x) => Object.assign({ item_id: P[p].id, item_name: P[p].name, branch_key: 'haleb', delta: d, qty_before: 5, qty_after: 5 + d, reason: 'sale', ref_type: 'sale', ref_id: null, created_at: at(h) }, x || {});
  await H.call('/rest/v1/stock_moves', [mv(0, -2, 0, { ref_id: String(I[0].id) }), mv(2, -1, 0.01), mv(3, -1, 30, { ref_type: 'products_update', reason: 'adjust_down' }), mv(0, 3, 1, { ref_type: 'transfer_in' }), mv(6, 2, 0.2, { ref_type: 'products_update', reason: 'adjust_up' })]);
  const { browser, pg, errs } = await H.open('أداة_التسويات.html', { init: H.ADMIN_INIT, w: 390, h: 844, wait: 3000 });
  await pg.waitForFunction(() => [...document.querySelectorAll('.card')].some(c => /مصاريف بانتظار/.test(c.textContent)), null, { timeout: 25000 });
  const r = await pg.evaluate(() => { const c = [...document.querySelectorAll('.card')].find(x => /انباعت وما نقصت/.test(x.querySelector('b').textContent)); return c && { n: c.querySelector('.cnt').textContent, L: [...c.querySelectorAll('.ls > div')].map(e => e.textContent), over: document.documentElement.scrollWidth - innerWidth }; });
  ok(r && r.n === '3', 'تلاتة بس: ' + JSON.stringify(r && r.L));
  ok(r.L.some(l => /S-2/.test(l) && /كاميرا أوبن/.test(l) && /يمكن نقصت بدالها: «فحص كاميرا بودي»/.test(l)), 'بيقول شو نقص بدالها');
  ok(r.L.some(l => /S-4/.test(l) && /بطارية ×1/.test(l)), 'حركة فاتورة تانية (برقمها) ما بتنحسب لهالفاتورة');
  ok(!r.L.some(l => /S-1|S-3|S-5|S-6|S-7/.test(l)), 'السليم · اللي انصلح تاني يوم · بيع العهدة · المرتجع · اللي انضبط عدده بعد البيعة ⇒ ما بيطلعوا');
  ok(r.L.some(l => /S-8/.test(l) && /كفر بلا موديل ×1/.test(l) && /مو مربوط بمنتج/.test(l)), '(POS-F42) بند بيع بلا منتج ⇒ بيبيّن');
  ok(r.over <= 1, 'بلا طفح'); const js = errs.filter(e => !/Failed to load|favicon|status of/.test(e)); ok(!js.length, 'بلا أخطاء ' + js.slice(0, 1));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
