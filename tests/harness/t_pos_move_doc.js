// (POS-F39) كلّ حركة مخزون من نقطة البيع (بيع · مرتجع · بيع بلا نت انبعت بعدين) بتحمل رقم فاتورتها، وما بتلزّق عالحركة اللي بعدها ·
// (SH-D18) الوارد/تقرير المبيعات/صورة العرض المكبّرة بيتسكّروا بزرّ الرجوع · (SH-F29) مسودّة جرد ما تسكّرت ⇒ رسالة وما بترجع
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = () => H.call('/__dump', undefined, 'GET');
const closeDialogs = async pg => { for (let i = 0; i < 5 && await pg.evaluate(() => !!document.querySelector('.gmtask-ov')); i++) { await pg.click('.gmtask-ov .gmtask-b.pri').catch(() => pg.keyboard.press('Escape')); await pg.waitForTimeout(250); } };
(async () => {
  await H.seed();
  const [P] = await H.call('/rest/v1/products', [{ name: 'كاميرا المستند', barcode: 'DOC1', price: 100, wholesale_price: 80, net_cost: 70, cost_price: 70, daraa: 20 }]);
  const { browser, ctx, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
  ok(await pg.evaluate(() => !![...document.scripts].length && localStorage.getItem('gmt_offers_store_url') !== '' && ![...document.querySelectorAll('iframe')].some(f => /store\.html/.test(f.src))), '(POS-F40) المتجر ما عاد ينفتح مخفي ورا نقطة البيع (كان بيعلّقها وبياكل أوّل رجوع)');
  const mv = []; pg.on('request', r => { const m = r.url().match(/rpc\/(add|deduct)_branch_stock/); if (m && String(r.postData() || '').includes(String(P.id)) /* مو فحص الفاحص الذاتي __probe__ */) { const h = r.headers(); mv.push({ op: m[1], src: h['x-gmt-src'], ref: decodeURIComponent(h['x-gmt-ref'] || '') }); } });
  const sale = async (cust) => {
    await pg.evaluate(([pid, cust]) => { newInvoice(); addToCartFromDetail(pid); saleType = 'نقدي'; document.getElementById('custName').value = cust; const ph = document.getElementById('custPhone'); if (ph) ph.value = '0999111222'; }, [P.id, cust]);
    await pg.evaluate(() => { saveAndFinish(); });
  };
  await sale('زبون المستند');
  let inv = null; for (let i = 0; i < 40 && !(inv && mv.length); i++) { await pg.waitForTimeout(250); await closeDialogs(pg); inv = ((await dump()).invoices || []).find(x => x.customer_name === 'زبون المستند'); }
  ok(inv && mv.length === 1 && mv[0].op === 'deduct' && mv[0].src === 'sale' && mv[0].ref === String(inv.id), 'البيع ⇒ حركة «بيع» برقم فاتورتها: ' + JSON.stringify(mv) + ' · ' + (inv && inv.id));
  for (let i = 0; i < 30; i++) { if (((await dump()).invoice_items || []).some(x => String(x.invoice_id) === String(inv.id))) break; await pg.waitForTimeout(250); }
  await pg.waitForTimeout(800); await closeDialogs(pg);
  ok(await pg.evaluate(() => !window.__gmtStockCtx), 'بعد البيع السياق انشال ⇒ حركة تانية ما بتنكتب على حساب الفاتورة');

  mv.length = 0;
  await pg.evaluate(async () => { openInvoiceHistory(); await new Promise(r => setTimeout(r, 1200)); });
  await pg.evaluate(id => startRefundFromHistory(id), inv.id); await pg.waitForTimeout(1200);
  await pg.evaluate(() => { setRefundType('full'); confirmRefund(); });
  let rf = null; for (let i = 0; i < 40 && !(rf && mv.length); i++) { await pg.waitForTimeout(250); await closeDialogs(pg); rf = ((await dump()).invoices || []).find(x => String(x.original_invoice_id) === String(inv.id)); }
  ok(rf && mv.length === 1 && mv[0].op === 'add' && mv[0].src === 'return' && mv[0].ref === String(rf.id), 'المرتجع ⇒ حركة «مرتجع» برقم فاتورة المرتجع: ' + JSON.stringify(mv) + ' · ' + (rf && rf.id));
  await pg.waitForTimeout(1000); const b = await pg.$('#gmt-refund-done [data-rd="ok"]'); if (b) await b.click(); await pg.waitForTimeout(600);

  /* رجوع الموبايل */
  const st = () => pg.evaluate(() => (document.querySelector('.view.active') || {}).id + '|' + location.pathname.split('/').pop());
  await pg.evaluate(() => goTo('v-products')); await pg.waitForTimeout(600);
  const base = await st(); const vis = s => pg.evaluate(q => { const e = document.querySelector(q); return !!e && getComputedStyle(e).display !== 'none'; }, s);
  await pg.evaluate(() => { const g = document.createElement('div'); g.id = 'pd-offer-gal'; g._imgs = ['data:image/gif;base64,R0lGODlhAQABAAAAACw=']; g.style.display = 'none'; document.body.appendChild(g); });
  for (const [n, q, f] of [['نقل وارد', '#inc-trf-ov', () => { openIncomingTransfers(); }], ['تقرير المبيعات', '#sales-report-modal', () => { openSalesReport(); }], ['صورة العرض', '#pos-offer-zoom', () => { posOfferZoom(0); }], ['نقل وارد مرّة تانية', '#inc-trf-ov', () => { openIncomingTransfers(); }]]) {
    await pg.evaluate(f); await pg.waitForTimeout(900); const o = await vis(q);
    await pg.goBack({ timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(700);
    ok(o && !await vis(q) && await st() === base, n + ' ⇒ رجوع ⇒ بتتسكّر هي بس، ومنضلّ بنفس الشاشة');
  }
  /* مسودّة الجرد ما تسكّرت */
  await pg.evaluate(() => { Object.keys(localStorage).filter(k => /^gmt_stockcount/.test(k)).forEach(k => localStorage.removeItem(k)); openStockCount(); }); await pg.waitForTimeout(1500);
  await pg.evaluate(id => scSetCount(id, '4'), P.id); await pg.evaluate(() => scSaveDraft()); await pg.waitForTimeout(1200);
  await ctx.route('**/rest/v1/stock_counts?id=eq.*', r => r.request().method() === 'PATCH' ? r.abort() : r.continue());
  await pg.evaluate(() => { document.getElementById('toast-wrap').innerHTML = ''; localStorage.removeItem(_scKey()); _scCounts = {}; return _scWipDone(); });
  ok(/مسودّته ما تسكّرت/.test(await pg.evaluate(() => document.getElementById('toast-wrap').innerText)), 'النت مقطوع بلحظة التسكير ⇒ الموظّف بيشوف رسالة (مو بصمت)');
  const n1 = await pg.evaluate(async () => { const a = await _scWipLoad(); return [a, Object.keys(_scCounts).length]; });
  ok(n1[0] === 0 && n1[1] === 0, 'والجرد الجاي ما بيسترجع أرقام الجرد المخلّص: ' + n1);
  await ctx.unroute('**/rest/v1/stock_counts?id=eq.*');
  await pg.evaluate(() => _scWipLoad());
  const w = ((await dump()).stock_counts || []).filter(r => r.details && r.details.source === 'pos_wip');
  ok(w.length === 1 && w[0].details.status === 'done' && await pg.evaluate(() => !localStorage.getItem(_scWipKey() + '_close')), 'رجع النت ⇒ المسودّة بتتسكّر لحالها');
  const real = errs.filter(e => !/status of|Failed to load resource|favicon|net::ERR/.test(e)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
