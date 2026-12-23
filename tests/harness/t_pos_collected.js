// (POS-F44) أوردر شحن انقبض (تحصيل بـbranch_transfers) والفاتورة لسّا remaining_amount كامل:
// ① ما بينطبع للزبون «رصيد سابق» ② مرتجعه بيرجّع مصاري من الصندوق (نقطة البيع والأوردرات) ③ اللي ما انقبض أو انعكس تحصيله ⇒ إلغاء دين متل قبل
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const U = () => require('crypto').randomUUID(), at = h => new Date(Date.now() - h * 36e5).toISOString(), dump = () => H.call('/__dump', undefined, 'GET');
const closeDialogs = async pg => { for (let i = 0; i < 5 && await pg.evaluate(() => !!document.querySelector('.gmtask-ov')); i++) { await pg.click('.gmtask-ov .gmtask-b.pri').catch(() => pg.keyboard.press('Escape')); await pg.waitForTimeout(250); } };
(async () => {
  await H.seed(); const B = 'daraa';
  const [P] = await H.call('/rest/v1/products', [{ name: 'كاميرا الشحن', barcode: 'COL1', price: 300, wholesale_price: 200, cost_price: 150, daraa: 5 }]);
  const I = (n, ph) => ({ id: U(), inv_number: '80 2-2#00000' + n, customer_name: 'زبون ' + n, customer_phone: ph, total: 300, paid_amount: 0, remaining_amount: 300, payment_status: 'unpaid', sale_type: 'آجل (شحن)', branch_key: B, cashier_name: 'سامر', items_count: 1, created_at: at(20 + n) });
  const [paid, open_, rev, viaOrd] = [I(1, '0933111000'), I(2, '0933111000'), I(3, '0933222000'), I(4, '0933333000')], L = [paid, open_, rev, viaOrd], cid = U();
  await H.call('/rest/v1/invoices', L); await H.call('/rest/v1/invoice_items', L.map(v => ({ invoice_id: v.id, product_id: P.id, product_name: P.name, branch_key: B, qty: 1, unit_price: 300, total: 300 })));
  const col = (inv, o) => Object.assign({ id: U(), branch_key: B, type: 'collection', kind: null, reversed_of: null, status: 'pending', amount: 300, invoice_id: inv.id, created_at: at(5) }, o);
  await H.call('/rest/v1/branch_transfers', [col(paid), col(viaOrd), col(rev, { id: cid }), { id: U(), branch_key: B, type: 'reversal', kind: 'reversal:' + cid, reversed_of: cid, status: 'received', amount: 300, created_at: at(4) }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
  const owed = await pg.evaluate(async () => [await fetchCustOwed('0933111000'), await fetchCustOwed('0933222000'), await fetchCustOwed('0933333000')]);
  ok(owed[0] === 300 && owed[1] === 300 && owed[2] === 0, '① رصيد الزبون السابق: دفع وحدة من تنتين 300 · تحصيله انعكس 300 · دافع كلّ شي 0 ⇐ ' + owed);
  const refund = async (inv) => {
    await pg.evaluate(async () => { openInvoiceHistory(); await new Promise(r => setTimeout(r, 1200)); }); await pg.evaluate(id => startRefundFromHistory(id), inv.id); await pg.waitForTimeout(1200);
    await pg.evaluate(() => { setRefundType('full'); confirmRefund(); }); let r = null, d;
    for (let i = 0; i < 40 && !r; i++) { await pg.waitForTimeout(250); await closeDialogs(pg); d = await dump(); r = (d.invoices || []).find(x => String(x.original_invoice_id) === String(inv.id)); }
    await pg.waitForTimeout(1500); await closeDialogs(pg); const b = await pg.$('#gmt-refund-done [data-rd="ok"]'); if (b) await b.click(); await pg.waitForTimeout(400); d = await dump();
    return { r, src: (d.invoices || []).find(x => String(x.id) === String(inv.id)) }; };
  const box = () => pg.evaluate(async () => (await _stmtFetch({ noGoods: true })).R.box), b0 = await box();
  let x = await refund(paid); ok(x.r && Number(x.r.paid_amount) === -300 && b0 - await box() === 300, '② مرتجع أوردر مقبوض ⇒ 300 طلعت من الصندوق: مقبوض المرتجع ' + (x.r && x.r.paid_amount));
  const b1 = await box(); x = await refund(open_); ok(x.r && Number(x.r.paid_amount) === 0 && Number(x.src.remaining_amount) === 0 && await box() === b1, '③ أوردر ما انقبض ⇒ إلغاء دين والصندوق متل ما هو');
  x = await refund(rev); ok(x.r && Number(x.r.paid_amount) === 0 && Number(x.src.remaining_amount) === 0, '③ تحصيل انعكس ⇒ متل اللي ما انقبض');
  const b2 = await box(), g = await pg.evaluate(async id => { if (!window.GMTRefund) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'gmt-refund.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    const r = await GMTRefund.full({ url: CONFIG.SUPABASE_URL, headers: () => sbHeaders(), invoiceId: id, orderLinked: true }); return [r.cashBack, r.debtCancelled, r.issues]; }, viaOrd.id);
  ok(g[0] === 300 && g[1] === 0 && b2 - await box() === 300, '② نفس الشي من شاشة الأوردرات: رجّع 300 من الصندوق ' + JSON.stringify(g));
  await pg.route('**/rest/v1/branch_transfers?type=eq.collection*', r => r.abort()); const e = I(5, '0933444000'); await H.call('/rest/v1/invoices', [e]); await H.call('/rest/v1/invoice_items', [{ invoice_id: e.id, product_id: P.id, product_name: P.name, branch_key: B, qty: 1, unit_price: 300, total: 300 }]);
  await pg.evaluate(async () => { openInvoiceHistory(); await new Promise(r => setTimeout(r, 1200)); }); await pg.evaluate(id => startRefundFromHistory(id), e.id); await pg.waitForTimeout(1000); await pg.evaluate(() => { setRefundType('full'); confirmRefund(); }); await pg.waitForTimeout(2500);
  ok(!((await dump()).invoices || []).some(v => String(v.original_invoice_id) === String(e.id)) && /ما قدرنا نتأكّد/.test(await pg.evaluate(() => document.body.innerText)), 'ما انقرا التحصيل (نت ضعيف) ⇒ المرتجع بيوقف برسالة، وما بيتغيّر شي');
  const real = errs.filter(v => !/status of|Failed to load resource|favicon|net::ERR/.test(v)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message.slice(0, 300)); process.exit(1); });
