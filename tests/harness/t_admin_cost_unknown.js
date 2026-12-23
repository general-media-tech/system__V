// (POS-F45) كلفة قطعة مو معروفة ⇒ «كلفة ناقصة» بدل ربح منفوخ — بطاقة الفاتورة وشاشة العمولات، ونفس رقم invProfit
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const [A, B, C] = await H.call('/rest/v1/products', ['أ', 'ب', 'ج'].map((n, i) => ({ name: 'قطعة كلفة ' + n, cost_price: [0, 30, 0][i], net_cost: 45, wholesale_price: 45, price: 60 })));
  const inv = (n) => ({ inv_number: 'C-' + n, branch_key: 'haleb', branch_name: 'حلب', total: 100, paid_amount: 100, remaining_amount: 0, payment_status: 'paid', customer_name: 'زبون ' + n, sale_type: 'مفرق', created_at: new Date().toISOString() });
  const I = await H.call('/rest/v1/invoices', [inv(1), inv(2), inv(3)]);
  const it = (i, p, c) => ({ invoice_id: I[i].id, product_id: p.id, product_name: p.name, qty: 1, unit_price: 100, actual_price: 100, total: 100, purchase_price: c, cost_price: c, commission: 0 });
  await H.call('/rest/v1/invoice_items', [it(0, A, null), it(1, B, null), it(2, C, 70)]);
  for (const w of [390, 1366]) {
    const { browser, pg, errs } = await H.open('admin_pos.html', { w, h: 844, wait: 5000, init: H.ADMIN_INIT });
    await pg.evaluate(async () => { await loadCostData(); if (!allInvoices.some(i => i.inv_number === 'C-1')) await loadInvoices(); });
    const r = await pg.evaluate(async () => {
      const f = n => allInvoices.find(i => i.inv_number === n), card = n => { const i = f(n), d = document.createElement('div'); d.innerHTML = invoiceCardHtml(i); return d.textContent; };
      const o = { c1: card('C-1'), c2: card('C-2'), p: ['C-1', 'C-2', 'C-3'].map(n => invProfit(f(n))) };
      await renderCommissions(); await new Promise(r => setTimeout(r, 500));
      o.v = ['C-1', 'C-2', 'C-3'].map(n => _cv3_invProfit(_cv3_all.find(i => i.inv_number === n)));
      _cv3_refreshStats(); o.na = (document.getElementById('cv3-s-na') || {}).textContent; o.txt = document.getElementById('app-content').textContent; o.over = document.documentElement.scrollWidth - innerWidth; return o;
    });
    ok(/كلفة ناقصة/.test(r.c1) && !/ربح/.test(r.c1), w + ': بطاقة بلا كلفة ⇒ «كلفة ناقصة» بلا «ربح ممتاز»');
    ok(/ربح ممتاز/.test(r.c2) && !/ناقصة/.test(r.c2), w + ': كلفة المنتج معروفة (30) ⇒ الربح متل قبل');
    ok(r.v[0] === null && r.v[1] === 70 && r.v[2] === 30 && JSON.stringify(r.v) === JSON.stringify(r.p), w + ': العمولات = نفس ربح الفاتورة ' + JSON.stringify(r.v));
    ok(/كلفة ناقصة/.test(r.txt) && /فاتورة كلفتها ناقصة/.test(r.na), w + ': الشاشة بتقولها والمجموع بيذكر المستثنى: ' + r.na);
    /* (ACC-F22 · seq 2553) سنة الفاتورة مقفولة ⇒ بلا تنبيه، والأرقام نفسها */
    await H.call('/rest/v1/gmt_fiscal_years', [{ year: new Date().getFullYear(), snapshot: {} }]);
    const z = await pg.evaluate(async () => { await loadCostData(); const i = allInvoices.find(i => i.inv_number === 'C-1'), d = document.createElement('div'); d.innerHTML = invoiceCardHtml(i); _cv3_refreshStats(); return { y: window.GMT_CLOSED_THROUGH, c: d.textContent, na: (document.getElementById('cv3-s-na') || {}).textContent, p: _cv3_invProfit(_cv3_all.find(x => x.inv_number === 'C-2')) }; });
    ok(z.y === new Date().getFullYear() && !/كلفة ناقصة/.test(z.c) && !z.na && z.p === 70, w + ': بعد إقفال السنة ⇒ بلا تنبيه والربح نفسه ' + JSON.stringify({ y: z.y, na: z.na, p: z.p }));
    await H.call('/rest/v1/gmt_fiscal_years?year=gt.0', undefined, 'DELETE').catch(() => {});
    const js = errs.filter(e => !/Failed to load|favicon|status of/.test(e)); ok(!js.length, w + ': بلا أخطاء ' + js.slice(0, 1)); await browser.close();
  }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
