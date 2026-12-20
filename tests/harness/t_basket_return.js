// (seq 2089 «منربط المرتجع») مرتجع من جهاز الجرد/سلّة المسح ⇒ مرتجع نقطة البيع نفسه على فاتورة المبيع الأصلية:
// فواتير المبيع يلي فيها القطع (الأكتر تطابقاً أوّلاً · بلا المرتجعات) ⇐ اختيار ⇐ شاشة المرتجع «جزئي» معبّاية ومسقوفة بكمّية الفاتورة · ما في شي بينحفظ قبل تأكيد الكاشير
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { prods } = await H.seed(); const P = prods.map(p => String(p.id)), BC = prods.map(p => p.barcode);
  const [A] = await H.call('/rest/v1/invoices', [{ inv_number: 'S-7001', customer_name: 'سامر', total: 300, branch_key: 'daraa', branch_name: 'درعا', sale_type: 'نقدي', created_at: '2026-12-18T10:00:00Z' }]);
  const [B] = await H.call('/rest/v1/invoices', [{ inv_number: 'S-7002', customer_name: 'رامي', total: 100, branch_key: 'daraa', branch_name: 'درعا', sale_type: 'نقدي', created_at: '2026-12-19T10:00:00Z' }]);
  const [Rf] = await H.call('/rest/v1/invoices', [{ inv_number: 'R-7003', customer_name: 'سامر', total: -50, branch_key: 'daraa', sale_type: 'مرتجع', created_at: '2026-12-19T12:00:00Z' }]);
  await H.call('/rest/v1/invoice_items', [
    { invoice_id: A.id, product_id: P[0], product_name: prods[0].name, qty: 1, unit_price: 100, total: 100, branch_key: 'daraa' },
    { invoice_id: A.id, product_id: P[1], product_name: prods[1].name, qty: 4, unit_price: 50, total: 200, branch_key: 'daraa' },
    { invoice_id: B.id, product_id: P[1], product_name: prods[1].name, qty: 2, unit_price: 50, total: 100, branch_key: 'daraa' },
    { invoice_id: Rf.id, product_id: P[0], product_name: prods[0].name, qty: -1, unit_price: 50, total: -50, branch_key: 'daraa' }]);
  const basket = { id: 'bR1', branch: 'daraa', name: 'مرتجع سامر', purpose: 'return', by: 'جهاز', at: Date.now(), items: [{ pid: P[0], barcode: BC[0], name: 'x', qty: 2, note: '' }, { pid: P[1], barcode: BC[1], name: 'y', qty: 3, note: 'علبة مفتوحة' }] };
  const init = H.STAFF_INIT + `try{localStorage.setItem('gmt_basket_v1',${JSON.stringify(JSON.stringify(basket))})}catch(e){}`;
  const { browser, pg } = await H.open('pos.html?go=basket&as=return', { init, w: 1100, h: 900, mobile: false, wait: 9000 });
  await pg.waitForFunction(() => document.querySelector('[data-brecv] [data-r="act-return"]'), null, { timeout: 12000 }).catch(() => {});
  ok(await pg.locator('[data-r="act-return"]').count() === 1, '?go=basket&as=return ⇒ سلّة الجهاز انفتحت لحالها بغرض «مرتجعات» + زرّ «دوّر على فاتورة المبيع»');
  await pg.locator('[data-r="act-return"]').click();
  await pg.waitForFunction(() => document.querySelectorAll('[data-r="ret-pick"]').length, null, { timeout: 8000 }).catch(() => {});
  const L = await pg.evaluate(() => [...document.querySelectorAll('[data-r="ret-pick"]')].map(b => b.innerText.replace(/\s+/g, ' ')));
  ok(L.length === 2 && /S-7001/.test(L[0]) && /2 من 2 صنف/.test(L[0]) && /S-7002/.test(L[1]), 'الفواتير: S-7001 (فيها الصنفين) أوّلاً ثمّ S-7002 — والمرتجع R-7003 مو ظاهر ' + JSON.stringify(L));
  ok(/4 قطعة بترجع/.test(L[0]), 'S-7001: 1 (مسقوف من 2) + 3 = 4 قطع بترجع');
  await pg.locator('[data-r="ret-pick"]').first().click();
  await pg.waitForFunction(() => typeof refundInvoice !== 'undefined' && refundInvoice && document.querySelectorAll('#refund-items-list [id^="rqty-"]').length, null, { timeout: 10000 }).catch(() => {});
  const st = await pg.evaluate(P => ({ inv: refundInvoice && refundInvoice.inv_number, type: refundType, sel: Object.assign({}, ...refundItems.map(it => ({ [String(it.product_id)]: refundSelections[it.id || it.product_id] }))), shown: getComputedStyle(document.getElementById('refund-items-section')).display }), P);
  ok(st.inv === 'S-7001' && st.type === 'partial' && st.shown !== 'none', 'شاشة المرتجع على S-7001 «جزئي» ' + JSON.stringify(st));
  ok(st.sel[P[0]] === 1 && st.sel[P[1]] === 3, 'الكمّيات معبّاية ومسقوفة بالفاتورة: ' + prods[0].name + '=1 (من 2) · ' + prods[1].name + '=3');
  const D = await H.call('/rest/v1/invoices', undefined, 'GET');
  ok((D || []).length === 3, 'ما انحفظ شي قبل تأكيد الكاشير (لسّا 3 فواتير)');
  await browser.close();
  // سلّة المسح (الرئيسية): غرض «مرتجعات» ⇒ أوّل إجراء «↩️ مرتجع على فاتورته»
  const h = await H.open('home.html', { init: H.ADMIN_INIT + `try{localStorage.setItem('gmt_basket_v1',${JSON.stringify(JSON.stringify(basket))})}catch(e){}`, w: 390, h: 900, mobile: true, wait: 6000 });
  const first = await h.pg.evaluate(async () => {
    for (let i = 0; i < 30 && !window.GMTBasketBar; i++) await new Promise(r => setTimeout(r, 200));
    if (window.GMTBasketBar && GMTBasketBar.open) GMTBasketBar.open(); await new Promise(r => setTimeout(r, 400));
    const d = document.querySelector('[data-bb-done]'); if (d) d.click(); await new Promise(r => setTimeout(r, 300));
    const a = document.querySelector('[data-bb-dest], [data-bb-act]'); return a ? { k: a.getAttribute('data-bb-dest') || a.getAttribute('data-bb-act'), h: a.getAttribute('href'), t: a.innerText } : null;
  });
  ok(first && first.k === 'ret' && first.h === 'pos.html?go=basket&as=return', 'سلّة المسح: أوّل إجراء للمرتجعات «↩️ مرتجع على فاتورته» ' + JSON.stringify(first));
  await h.browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
