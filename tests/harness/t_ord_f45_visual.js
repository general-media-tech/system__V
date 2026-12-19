// ORD-F45/F04 — فحص بصري آلي (١٩ ك١): بطاقة الجاية على ٣٩٠ و١٣٦٦ — بلا تمرير أفقي · زرّ «أجرة الشحن» نصّي مقروء (مو مربّع ٣٦px) · ما بيتراكب مع الأزرار الجارة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  for (const [w, h] of [[390, 900], [1366, 900]]) {
    await H.seed();
    const base = { inv_type: 'instant', status: 'transit', currency: 'USD', items_snapshot: [], total_qty: 5, items_count: 1, total_amount: 50, cash_payment: 50, inv_date: '2026-11-30' };
    await H.call('/rest/v1/import_log', [Object.assign({}, base, { id: 7501, inv_number: 'PO-Y-1', supplier: 'مورّد حلب', dest_branch: 'haleb', shipping_company: 'هافال', tracking_number: '1234567890' })]);
    const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w, h, mobile: w < 600, wait: 9000 });
    await pg.evaluate(() => switchTab('inbound')); await sleep(1200);
    await pg.evaluate(() => { const el = [...document.querySelectorAll('*')].find(e => e.children.length < 6 && /1 شحنة مشتريات بالطريق/.test(e.textContent) && e.textContent.length < 80); if (el) el.click(); }); await sleep(1500);
    const r = await pg.evaluate(() => {
      const row = document.querySelector('[data-card-icons]'); if (!row) return { noRow: true };
      const b = [...row.children].map(e => { const q = e.getBoundingClientRect(); return { t: (e.textContent || '').trim().slice(0, 12), l: Math.round(q.left), r: Math.round(q.right), w: Math.round(q.width), h: Math.round(q.height) }; }).sort((a, b) => a.l - b.l);
      const fee = row.querySelector('[data-inbound-fee]'); const fq = fee && fee.getBoundingClientRect();
      let overlap = false; for (let i = 1; i < b.length; i++) if (b[i].l < b[i - 1].r - 1) overlap = true;
      return { n: b.length, feeW: fq ? Math.round(fq.width) : 0, feeH: fq ? Math.round(fq.height) : 0, feeScroll: fee ? fee.scrollWidth <= fee.clientWidth + 1 : false, overlap, hscroll: document.documentElement.scrollWidth > innerWidth + 1 };
    });
    ok(!r.noRow && r.feeW >= 70 && r.feeScroll && !r.overlap && !r.hscroll, w + '×' + h + ': زرّ «أجرة الشحن» مقروء (' + r.feeW + 'px) · بلا تراكب · بلا تمرير أفقي: ' + JSON.stringify(r));
    ok(errs.filter(e => !/Failed to load resource/.test(e)).length === 0, w + ': لا أخطاء JS');
    await browser.close();
  }
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
