// (PRT-F55) ورقة النقل والنت مقطوع: بتقول وما بتطبع ورقة فاضية — نقطة البيع والجرد، والورقة السليمة ضلّت متل ما هي
const H = require('./h.js'); let bad = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const W = " window.__b=[]; window.open=function(){ var b={h:[],closed:false}; __b.push(b); return {get closed(){return b.closed},close:function(){b.closed=true},document:{write:function(h){b.h.push(h)},open:function(){b.h.length=0},close:function(){}},focus:function(){},print:function(){}}; };";
(async () => {
  await H.seed();
  const [P] = await H.call('/rest/v1/products', [{ name: 'منتج نقل', barcode: 'TP-1', price: 25, wholesale_price: 20, daraa: 4 }]);
  const [T] = await H.call('/rest/v1/branch_stock_transfers', [{ transfer_number: 'TRF-OFF', from_branch: 'haleb', from_branch_name: 'حلب', to_branch: 'daraa', to_branch_name: 'درعا', status: 'received', created_at: new Date().toISOString() }]);
  await H.call('/rest/v1/stock_transfer_items', [{ transfer_id: T.id, product_id: P.id, product_name: P.name, barcode: P.barcode, qty: 2 }]);
  const page = async (n, file, init, go) => {
    const { browser, pg } = await H.open(file, { init: init + W, w: 1200, h: 800, wait: 5000 }); let down = false;
    await pg.route(/stock_transfer_items/, r => down ? r.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"down"}' }) : r.fallback());
    const run = async () => { await pg.evaluate(() => { __b.length = 0; }); await pg.evaluate(go, T); await pg.waitForTimeout(1200); return pg.evaluate(() => ({ n: __b.length, closed: !!(__b[0] || {}).closed, h: ((__b[0] || {}).h || []).join('') })); };
    let r = await run(); ok(r.n === 1 && !r.closed && /منتج نقل/.test(r.h), n + ': النت شغّال ⇐ الورقة فيها القطعة');
    down = true; r = await run(); ok(r.closed && !/TRF-OFF/.test(r.h) && /تعذّر جلب/.test(await pg.evaluate(() => document.body.innerText)), n + ': النت مقطوع ⇐ بيقول وما بيطبع ورقة فاضية');
    await browser.close();
  };
  await Promise.all([page('نقطة البيع', 'pos.html', H.STAFF_INIT, t => { _moves = [{ tr: t, items: [] }]; return posPrintTransfer(t.id); }), page('الجرد', 'inventory.html', H.ADMIN_INIT || H.STAFF_INIT, t => { stCurrentDetail = t; return printStockTransferInvoice(t.id); })]);
  console.log(bad ? '❌ ' + bad : '✅ الكل'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✘', e); process.exit(1); });
