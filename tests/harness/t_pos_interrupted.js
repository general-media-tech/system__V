// (CRIT-F60) الصفحة انحدّثت/الجهاز طفى بنصّ حفظ الفاتورة — بكلّ مرحلة لحالها. بعد ما تنفتح: يا الفاتورة كاملة (قطع · مخزون · عمولة) مرّة وحدة، يا ما صارت أبداً.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = () => H.call('/__dump', undefined, 'GET');
(async () => {
  await H.seed(); await H.call('/__opts', { stock_log: true });
  const [A, B] = await H.call('/rest/v1/products', [{ name: 'قطع أ', barcode: 'CUTA', price: 100, wholesale_price: 80, net_cost: 70, cost_price: 70, daraa: 20 }, { name: 'قطع ب', barcode: 'CUTB', price: 50, wholesale_price: 30, net_cost: 20, cost_price: 20, daraa: 20 }]);
  const o = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 7000 }), { pg, ctx } = o;
  let cut = null, hit = 0; await ctx.route(/supabase\.co\/rest\/v1\//, async r => {
    const q = r.request(), u = q.url(); if (!cut || q.method() !== 'POST' || !cut.re.test(u)) return r.fallback(); hit++;
    if (cut.done) { try { await r.fetch({ url: H.M + u.slice(u.indexOf('/rest/v1/')) }); } catch (_) {} } cut.at(); await new Promise(z => setTimeout(z, 60000)); try { await r.abort(); } catch (_) {}
  });
  let a = 20, b = 20;
  const S = [['الفاتورة وصلت والردّ ضاع', /\/v1\/invoices(\?|$)/, 1, 1], ['قبل ما توصل القطع', /invoice_items/, 0, 1], ['القطع انكتبوا والردّ ضاع', /invoice_items/, 1, 1], ['أوّل خصم مخزون ما وصل', /deduct_branch_stock/, 0, 1], ['أوّل خصم انعمل والردّ ضاع', /deduct_branch_stock/, 1, 1], ['العمولة ما وصلت', /invoice_commissions/, 0, 1], ['العمولة انكتبت والردّ ضاع', /invoice_commissions/, 1, 1], ['الفاتورة نفسها ما وصلت', /\/v1\/invoices(\?|$)/, 0, 0]];
  for (let n = 0; n < S.length; n++) {
    const [t, re, done, want] = S[n], nm = 'انقطاع ' + n; cut = null; hit = 0;
    await pg.evaluate(() => { newInvoice(); goTo('v-products'); }); await pg.waitForTimeout(300);
    await pg.evaluate(([x, y]) => { toggleProd(x); toggleProd(y); goTo('v-cart'); renderCart(); updQtyCart(x, 2); goTo('v-checkout'); renderCheckout(); }, [A.id, B.id]);
    await pg.fill('#custName', nm); await pg.fill('#custPhone', '094411100' + n); await pg.evaluate(() => { if (validateCheckout()) { goTo('v-print'); renderPrint(); } }); await pg.waitForTimeout(300);
    const at = new Promise(z => { cut = { re, done, at: z }; }); await pg.click('#btn-save-invoice');
    await Promise.race([at, new Promise(z => setTimeout(z, 15000))]); await pg.waitForTimeout(200);
    ok(hit > 0, t + ': انقطعت بالمكان المطلوب'); cut = null; await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(6000);
    if (!want) await pg.evaluate(async () => { for (const p of await getPendingInvoices()) await updatePendingInvoice(p._localId, { _savedAt: Date.now() - 120000 }); });
    for (let i = 0; i < 25; i++) { const k = await pg.evaluate(async () => { _syncNextAt = 0; maybeSyncPending(); return (await getPendingInvoices()).length; }); if (!k) break; await pg.waitForTimeout(400); }
    const D = await dump(), I = (D.invoices || []).filter(x => x.customer_name === nm), left = await pg.evaluate(async () => (await getPendingInvoices()).length), st = p => Number(D.products.find(x => x.id === p.id).daraa);
    if (want) { a -= 2; b -= 1; }
    ok(I.length === want && !left, t + ': فواتير ' + I.length + ' · معلّق ' + left);
    if (want && I[0]) { const it = D.invoice_items.filter(x => x.invoice_id === I[0].id), cm = (D.invoice_commissions || []).filter(x => x.invoice_id === I[0].id);
      ok(it.length === 2 && it.reduce((s, x) => s + Number(x.total), 0) === 250 && Number(I[0].total) === 250, t + ': القطع كاملة مرّة وحدة ' + it.length); ok(cm.length === 1 || cm.length === 2, t + ': العمولة موجودة ' + cm.length);
      ok(new Set(cm.map(x => x.origin_key)).size === cm.length, t + ': العمولة ما تكرّرت'); }
    ok(st(A) === a && st(B) === b, t + ': المخزون ' + [st(A), st(B)] + ' لازم ' + [a, b]);
  }
  /* نفس القطعة بسطرين (لحالها وجوّا باقة) بالطابور ⇒ تنخصم كلّها */
  await pg.evaluate(async ([id]) => { await savePendingInvoice({ invoiceData: { inv_number: 'DUP-1', branch_key: 'daraa', branch_name: 'درعا', total: 300, items_count: 3, client_ref: 'pos-dup-1', customer_name: 'سطرين' }, items: [1, 2].map(q => ({ id: rowUuid(), product_id: id, product_name: 'قطع أ', branch_key: 'daraa', qty: q, unit_price: 100, total: 100 * q })), stockUpdates: [] }); _syncNextAt = 0; await syncPendingInvoices(); }, [A.id]);
  ok(Number((await dump()).products.find(x => x.id === A.id).daraa) === a - 3, 'قطعة بسطرين (١ + ٢) ⇒ انخصموا التلاتة');
  console.log(fails ? '✘ ' + fails : 'ALL PASS (' + pass + ')'); await o.browser.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘', e.message.slice(0, 300)); process.exit(1); });
