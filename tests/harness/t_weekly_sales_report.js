// (SALES-D01 · seq A1437) «تقرير أسبوعي للبيع (مبيعات · مرتجعات · عمولات · ربح)» بسجلّ المبيعات — تبويب «🗓️ الأسابيع»
// من نفس التجميع ⇐ مجموع الأسابيع = صافي السجلّ · الأسبوع سبت ← جمعة · المرتجع بينطرح وبيبان لحاله · العمولة من invoice_commissions · التغيّر عن الأسبوع قبله
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { prods } = await H.seed();
  const [pA] = prods;
  await H.call('/rest/v1/products?id=eq.' + pA.id, { price: 100, cost_price: 60 }, 'PATCH');
  await H.call('/rest/v1/inv_columns', [{ key_name: 'haleb', display_name: 'حلب', is_branch: true, include_in_total: true, show_table: true, sort_order: 2 }]);
  const inv = (id, total, at, extra) => Object.assign({ id, inv_number: id, branch_key: 'haleb', branch_name: 'حلب', total, sale_type: 'نقدي', customer_name: 'x', created_at: at }, extra || {});
  await H.call('/rest/v1/invoices', [
    inv('w-a1', 100, '2026-11-22T10:00:00Z'),                                   // أسبوع ٢١/١١ (سبت) ← ٢٧/١١
    inv('w-a2', 30, '2026-11-27T18:00:00Z'),                                    // الجمعة = نفس الأسبوع
    inv('w-b1', 200, '2026-11-28T09:00:00Z'),                                   // السبت ⇐ أسبوع جديد
    inv('w-b2', -50, '2026-12-01T12:00:00Z', { sale_type: 'مرتجع' })]);
  await H.call('/rest/v1/invoice_items', [
    { invoice_id: 'w-a1', product_id: pA.id, product_name: pA.name, qty: 1, unit_price: 100, total: 100, cost_price: 60 },
    { invoice_id: 'w-a2', product_id: pA.id, product_name: pA.name, qty: 1, unit_price: 30, total: 30, cost_price: 60 },
    { invoice_id: 'w-b1', product_id: pA.id, product_name: pA.name, qty: 2, unit_price: 100, total: 200, cost_price: 60 },
    { invoice_id: 'w-b2', product_id: pA.id, product_name: pA.name, qty: 1, unit_price: 50, total: 50, cost_price: 60 }]);
  await H.call('/rest/v1/invoice_commissions', [{ invoice_id: 'w-a1', branch_key: 'haleb', amount: 5, approved: true, paid: false }, { invoice_id: 'w-b1', branch_key: 'haleb', amount: 10, approved: true, paid: false }]);
  const o = await H.open('sales_log.html', { w: 390, h: 844, wait: 4500 });
  await o.pg.selectOption('#month', 'all'); await sleep(300);
  const net = await o.pg.evaluate(() => (document.querySelector('#kpis').innerText.match(/\$([\d,.]+)/) || [])[1]);
  await o.pg.click('.tab[data-t="weeks"]'); await sleep(1500);
  const W = await o.pg.evaluate(() => window.__salesWeeks().map(r => ({ key: r.key, label: r.label, revenue: +r.revenue.toFixed(2), returns: r.returns, profit: r.profit == null ? null : +r.profit.toFixed(2), comm: r.comm, delta: r.delta == null ? null : Math.round(r.delta), count: r.count })));
  const A = W.find(r => r.key === '2026-11-21'), B = W.find(r => r.key === '2026-11-28');
  ok(A && B && W.length === 2, '① أسبوعين (سبت ← جمعة): الجمعة ٢٧ بأسبوع ٢١ · السبت ٢٨ بأسبوع جديد: ' + W.map(r => r.key).join(','));
  ok(A && A.revenue === 130 && A.profit === 10 && A.count === 2, '② أسبوع ٢١/١١: مبيعات 130 · ربح 130−120 = 10: ' + JSON.stringify(A));
  ok(B && B.revenue === 150 && B.returns === 50, '③ أسبوع ٢٨/١١: صافي 200−50 = 150 · المرتجعات 50 لحالها: ' + JSON.stringify(B));
  ok(B && B.profit === 90, '④ الربح بعد المرتجع: 150 − (2−1)×60 = 90: ' + (B && B.profit));
  ok(A && B && A.comm === 5 && B.comm === 10, '⑤ العمولات من invoice_commissions لكلّ أسبوع: ' + (A && A.comm) + ' / ' + (B && B.comm));
  ok(B && B.delta === 15 && A.delta === null, '⑥ التغيّر عن الأسبوع قبله: (150−130)/130 ≈ ▲15%: ' + (B && B.delta));
  const sum = W.reduce((s, r) => s + r.revenue, 0);
  ok(net && Math.abs(Number(net.replace(/,/g, '')) - sum) < 0.01, '⑦ مجموع الأسابيع = صافي السجلّ (كلّ الفترة): ' + sum + ' = ' + net);
  const txt = await o.pg.evaluate(() => document.querySelector('#view').innerText);
  ok(/سبت 28\/11 ← جمعة 04\/12 2026/.test(txt) && /العمولات/.test(txt) && /▲ 15%/.test(txt), '⑧ الجدول بيعرض الأسبوع والعمولات والتغيّر');
  const head = await o.pg.evaluate(() => [...document.querySelectorAll('#view th')].map(t => t.textContent).join('|'));
  ok(/الأسبوع ▾/.test(head), '⑨ الأحدث فوق (ترتيب الأسبوع نازل): ' + head.slice(0, 40));
  const e = o.errs.filter(x => !/Failed to load resource|status of (400|404)/.test(x));
  ok(!e.length, 'بلا أخطاء JS ' + e.slice(0, 2).join(' / '));
  await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
