// (CEN-Y01) المركز المعتمد بنقطة البيع: سعرنا بدل الجملة · الربح كلّه إله بلا جبر · دفعتين بسعرين · بوّابة الحفظ · والنقطة العاديّة ما بيتغيّر عليها شي
const H = require('./h.js'), SHOT = process.env.SHOT; let bad = 0; const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); if (!c) bad++; };
const near = (a, b) => Math.abs(Number(a) - Number(b)) < 0.006, dump = () => H.call('/__dump', undefined, 'GET');
const close = async pg => { for (let i = 0; i < 5 && await pg.evaluate(() => !!document.querySelector('.gmtask-ov')); i++) { await pg.click('.gmtask-ov .gmtask-b.pri').catch(() => {}); await pg.waitForTimeout(300); } };
const view = pg => pg.evaluate(() => (document.querySelector('.view.active') || {}).id || '');
(async () => {
  for (const center of [true, false]) {
    await H.seed();
    const [A, B, C] = await H.call('/rest/v1/products', [{ name: 'كاميرا أ', barcode: 'CA', price: 130, wholesale_price: 90, net_cost: 80, cost_price: 70, daraa: 7 }, { name: 'عدسة ب', barcode: 'CB', price: 60, wholesale_price: 40, net_cost: 30, cost_price: 25, daraa: 3 }, { name: 'بلا سعر ج', barcode: 'CC', price: 50, wholesale_price: 30, net_cost: 20, cost_price: 20, daraa: 3 }]);
    const lots = [{ id: 1, product_id: A.id, left: 2, price: 100, guide: 130, at: '2027-01-01', serials: [] }, { id: 2, product_id: A.id, left: 5, price: 110.4, guide: 130, at: '2027-02-01', serials: [] }, { id: 3, product_id: B.id, left: 3, price: 50, guide: 60, at: '2027-01-01', serials: [] }];
    const o = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, wait: 5000, before: ctx => ctx.addInitScript(() => {}) }), pg = o.pg, h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    await o.ctx.route(/\/rpc\/gmt_center$/, x => x.request().method() === 'OPTIONS' ? x.fulfill({ status: 200, headers: h }) : x.fulfill({ status: 200, headers: h, contentType: 'application/json', body: JSON.stringify(center ? { center: true, active: true, lots } : { center: false }) }));
    await pg.evaluate(async () => { await GMTCenter.load('daraa'); renderProds(); });
    const put = async L => { await pg.evaluate(() => { newInvoice(); goTo('v-products'); }); for (const [id, n] of L) for (let k = 0; k < n; k++) { await pg.evaluate(i => toggleProd(i), id); await pg.waitForTimeout(80); } await pg.evaluate(() => { goTo('v-cart'); renderCart(); }); await pg.waitForTimeout(300); };
    const save = async () => { await pg.evaluate(() => { goTo('v-checkout'); renderCheckout(); document.getElementById('custName').value = 'زبون'; goTo('v-print'); renderPrint(); }); await pg.waitForTimeout(300); if (SHOT && center) await pg.screenshot({ path: SHOT + '/cen_print.png' }); await pg.click('#btn-save-invoice'); for (let i = 0; i < 26 && await view(pg) !== 'v-success'; i++) { await pg.waitForTimeout(200); if (i === 20) await close(pg); } await close(pg); return view(pg); };
    await put([[A.id, 3]]); await pg.fill('#cart-pinput-' + A.id, '125'); await pg.waitForTimeout(200); if (SHOT && center) await pg.screenshot({ path: SHOT + '/cen_cart.png' });
    { const c = await pg.evaluate(id => document.getElementById('cart-hint-' + id).textContent + '|' + document.querySelector('.pt-mini.ws').textContent, A.id); ok(center ? /64\.6/.test(c) && /سعرنا عليك/.test(c) : /68\.25/.test(c) && /جملة/.test(c), 'سطر السلّة: ' + c.replace(/\s+/g, ' ')); }
    const v = await save(), D = await dump(), inv = (D.invoices || []).slice(-1)[0] || {}, it = (D.invoice_items || []).filter(x => x.invoice_id === inv.id), cm = (D.invoice_commissions || []).filter(x => x.invoice_id === inv.id).reduce((s, x) => s + Number(x.amount), 0), st = D.products.find(p => p.id === A.id);
    ok(v === 'v-success' && near(inv.total, 375), 'انحفظت 375: ' + v + ' ' + inv.total);
    if (center) {
      ok(near(cm, 64.6), 'ربحه 64.60 (375 − 100×2 − 110.40) بلا جبر: ' + cm); ok(near(it[0].wholesale_price * 3, 310.4), 'سعرنا المحفوظ عالسطر = 310.40: ' + it[0].wholesale_price); ok(st.daraa === 4 && st.wholesale_price === 90, 'المخزون نزل وسعر المنتج بالقاعدة ما انلمس');
      await put([[B.id, 1]]); await pg.fill('#cart-pinput-' + B.id, '45'); await pg.waitForTimeout(250); const n0 = (await dump()).invoices.length, v2 = await save(), D2 = await dump(), i2 = D2.invoices.slice(-1)[0];
      ok(v2 === 'v-success' && D2.invoices.length === n0 + 1 && near(D2.invoice_commissions.filter(x => x.invoice_id === i2.id).reduce((s, x) => s + Number(x.amount), 0), -5), 'باع تحت سعرنا: مسموح والفرق 5 عليه');
      await put([[C.id, 1]]); const n1 = (await dump()).invoices.length; await save(); const D3 = await dump(); ok(D3.invoices.length === n1 && D3.products.find(p => p.id === C.id).daraa === 3, 'قطعة بلا سعر منّا ⇒ ما انحفظت الفاتورة ولا نزل المخزون');
      const g = await pg.evaluate(async id => { const p = allProducts.find(x => x.id === id), a = await GMTCenter.check([{ prod: p, qty: 9 }]), b = await GMTCenter.check([{ prod: { _is_offer: true, name: 'عرض' }, qty: 1 }]); return [a.code, b.code]; }, A.id); ok(g.join() === 'short,offer', 'أكتر من الموجود والعروض مرفوضين: ' + g);
      const c = await pg.evaluate(() => [commissionRate(), commissionSum([{ p: 133.2, ws: 100, q: 1 }])]); ok(c[0] === 1 && c[1] === 33.2, 'نسبته 100٪ وبلا جبر: ' + c);
    } else ok(near(cm, 69) && it[0].wholesale_price === 90, 'النقطة العاديّة: (125−90)×3×65٪ = 68.25 ⇐ 69 متل ما كانت: ' + cm);
    const E = o.errs.filter(x => !/Failed to load|status of|ERR_|vibrate|404/.test(x)); ok(!E.length, 'بلا أخطاء ' + E.slice(0, 2)); await o.browser.close();
  }
  console.log(bad ? '❌ ' + bad : '✅ الكلّ'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✘', e); process.exit(1); });
