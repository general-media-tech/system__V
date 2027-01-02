// (CRIT-F60 · المالك seq 3291 «حاول كسر كل البرمجيات لحتى تنكسر معك») فوضى عشوائية بنقطة البيع: موظّف بيكبس كلّ شي، أرقام شاذّة، كبستين حفظ سوا،
//   والإنترنت بيقطع بنصّ الحفظ (ما وصل الطلب · وصل وضاع الردّ · خطأ خادم · تأخير) وتحديث الصفحة بالنصّ. بعد كلّ جولة: كلّ قرش وكلّ قطعة لازم تطلع مظبوطة.
//   SEED=7 N=12 node tests/harness/t_pos_chaos.js   — نفس الرقم ⇒ نفس الفوضى بالحرف (لإعادة أيّ كسر)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const SEED = +process.env.SEED || 3, N = +process.env.N || 10; let s = SEED;
const rnd = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }, pick = a => a[Math.floor(rnd() * a.length)], r2 = x => Math.round(x * 100) / 100;
const dump = () => H.call('/__dump', undefined, 'GET'), near = (a, b) => Math.abs(Number(a) - Number(b)) < 0.011;
const view = pg => pg.evaluate(() => (document.querySelector('.view.active') || {}).id || '');
const closeDlg = async pg => { for (let i = 0; i < 4 && await pg.evaluate(() => !!document.querySelector('.gmtask-ov')); i++) { await pg.click('.gmtask-ov .gmtask-b.pri', { timeout: 800 }).catch(() => pg.keyboard.press('Escape')); await pg.waitForTimeout(200); } };
(async () => {
  await H.seed();
  await H.call('/__opts', { stock_log: true });   /* سجلّ الحركات كالقاعدة الحقيقية */
  const P = await H.call('/rest/v1/products', Array.from({ length: 5 }, (_, i) => ({ name: 'فوضى ' + i, barcode: 'CHAOS' + i, price: [100, 33.33, 0.1, 250.5, 19.99][i], wholesale_price: [80, 20, 0.05, 200, 15][i], net_cost: [70, 15, 0.02, 180, 12][i], cost_price: [70, 15, 0.02, 180, 12][i], daraa: [9, 30, 40, 4, 1][i] })));
  const start = {}; P.forEach(p => start[p.id] = Number(p.daraa));
  const o = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 7000 }), { pg, ctx, errs } = o; pg.on('dialog', d => d.accept().catch(() => {}));
  let chaos = 0, hits = []; await ctx.route(/supabase\.co\/rest\/v1\//, async r => {
    const q = r.request(), m = q.method(), u = q.url(); if (!chaos || (m === 'GET' && rnd() > 0.15) || rnd() > chaos) return r.fallback();
    const k = pick(['cut', 'lost', '500', 'slow']); hits.push(m + ' ' + u.replace(/.*\/v1\//, '').split('?')[0] + ':' + k);
    if (k === 'cut') return r.abort('internetdisconnected');
    if (k === '500') return r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"chaos"}' });
    if (k === 'lost') { try { await r.fetch({ url: H.M + u.slice(u.indexOf('/rest/v1/')) }); } catch (_) {} return r.abort('connectionreset'); }
    await new Promise(z => setTimeout(z, 1500)); return r.fallback();
  });
  const sold = [];
  for (let n = 0; n < N; n++) {
    const nm = 'فوضى زبون ' + SEED + '-' + n; hits = []; chaos = 0;
    await pg.evaluate(() => { newInvoice(); goTo('v-products'); }); await pg.waitForTimeout(250);
    const lines = P.filter(() => rnd() < 0.5); if (!lines.length) lines.push(pick(P));
    for (const p of lines) await pg.evaluate(i => { toggleProd(i); }, p.id);
    await pg.evaluate(() => { goTo('v-cart'); renderCart(); }); await pg.waitForTimeout(200);
    for (const p of lines) {   /* كميات وأسعار متل ما بيكتبها مستعجل */
      const q = pick(['2', '0', '-3', '999', '1.7', '', '1e3', '3']), c = pick([null, null, '-5', '', '0', '0.001', '1e9', String(p.price * 1.1), '105.555']);
      await pg.evaluate(([id, q, c]) => { const Q = document.getElementById('cart-qinput-' + id), C = document.getElementById('cart-pinput-' + id); if (Q) { Q.value = q; Q.dispatchEvent(new Event('input')); } if (C && c !== null) { C.value = c; C.dispatchEvent(new Event('input')); } }, [p.id, q, c]);
    }
    const st = await pg.evaluate(() => ({ c: Object.values(cart).map(x => ({ id: x.prod.id, q: x.qty, p: x.price })), t: computeOrderLinkedTotal().finalTotal, shown: (document.getElementById('cartTotal') || {}).textContent }));
    if (!st.c.length) { ok(near(st.t, 0), n + ': القطعة خلصت ⇒ ما انضافت للسلّة'); continue; }
    const badL = st.c.filter(x => !(x.q >= 1 && Number.isInteger(x.q)) || !(x.p > 0) || !isFinite(x.p)); ok(!badL.length, n + ': ولا سطر بكمية أو سعر شاذّ ' + JSON.stringify(badL));
    await pg.evaluate(() => { goTo('v-checkout'); renderCheckout(); }); await pg.waitForTimeout(200);
    const credit = rnd() < 0.3; if (credit) { await pg.click('#saleTypeBtns [data-type="آجل (شحن)"]').catch(() => {}); await pg.fill('#partialPaymentAmount', String(r2(st.t * 0.3))).catch(() => {}); }
    await pg.fill('#custName', nm, { timeout: 4000 }).catch(async () => { ok(false, n + ': خانة الاسم مو ظاهرة ' + JSON.stringify(await pg.evaluate(() => ({ v: (document.querySelector('.view.active') || {}).id, cart: Object.keys(cart).length, top: ((document.elementFromPoint(195, 400) || {}).closest ? (document.elementFromPoint(195, 400).closest('[id]') || {}).id : ''), br: branch && branch.key })))); await pg.screenshot({ path: '/tmp/gmt-chaos.png' }); }); await pg.fill('#custPhone', '09440' + String(10000 + SEED * 100 + n));
    await pg.evaluate(() => { window.__said = ''; if (!GMTAsk.__w) { const a = GMTAsk.alert; GMTAsk.__w = 1; GMTAsk.alert = function (m) { window.__said += m; return a.apply(this, arguments); }; } });
    const go = await pg.evaluate(() => { const r = validateCheckout(); if (r) { goTo('v-print'); renderPrint(); } return !!r; }); if (!go) { ok(true, n + ': الحارس وقّفها قبل الحفظ'); await closeDlg(pg); continue; }
    await pg.waitForTimeout(200); chaos = pick([0, 0.25, 0.5, 0.9]); const lvl = chaos;
    await pg.evaluate(k => { for (let i = 0; i < k; i++) { const b = document.getElementById('btn-save-invoice'); if (b) b.click(); } }, pick([1, 2, 5]));
    const re = rnd() < 0.2; if (re) { await pg.waitForTimeout(Math.floor(rnd() * 900)); chaos = 0; await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(6000); }
    else for (let i = 0; i < 40 && (await view(pg)) !== 'v-success'; i++) { await pg.waitForTimeout(250); if (i % 8 === 7) await closeDlg(pg); if (i === 24) chaos = 0; }
    await closeDlg(pg); const v = re ? 'reload' : await view(pg); chaos = 0; sold.push({ nm, st, v, lvl, hits, credit });
    for (let i = 0; i < 20; i++) { const k = await pg.evaluate(async () => { _syncNextAt = 0; maybeSyncPending(); try { await posReleaseRun(); } catch (_) {} return (await getPendingInvoices()).length; }); if (!k && i > 0) break; await pg.waitForTimeout(400); }
    const said = await pg.evaluate(() => window.__said || ''), D = await dump(), I = (D.invoices || []).filter(i => i.customer_name === nm), tag = n + ' [' + lvl + (re ? ' تحديث' : '') + (credit ? ' آجل' : '') + ' · ' + v + '] ';
    ok(I.length <= 1, tag + 'فاتورة وحدة بس: ' + I.length + ' ' + (I.length > 1 ? hits : ''));
    if (v === 'v-success') ok(I.length === 1, tag + 'قال «تمّت» ⇒ موجودة بالقاعدة ' + (I.length ? '' : hits));
    for (const inv of I) { const it = (D.invoice_items || []).filter(x => String(x.invoice_id) === String(inv.id)), sum = it.reduce((a, x) => a + Number(x.total), 0);
      ok(near(sum - Number(inv.discount_amount || 0), inv.total) && near(inv.total, st.t), tag + 'مجموع القطع = الفاتورة = اللي شافه ' + [r2(sum), inv.total, st.t] + (near(sum, inv.total) ? '' : ' ' + hits));
      ok(near(Number(inv.paid_amount) + Number(inv.remaining_amount || 0), inv.total), tag + 'مقبوض + متبقّي = الإجمالي ' + [inv.paid_amount, inv.remaining_amount, inv.total]); }
    const q = {}; (D.invoices || []).filter(i => /^فوضى زبون/.test(i.customer_name)).forEach(i => (D.invoice_items || []).filter(x => String(x.invoice_id) === String(i.id)).forEach(x => q[x.product_id] = (q[x.product_id] || 0) + Number(x.quantity || x.qty)));
    const off = P.filter(p => { const c = D.products.find(x => x.id === p.id); return Number(c.daraa) !== start[p.id] - (q[p.id] || 0) || Number(c.daraa) < 0; }).map(p => p.name + ': ' + D.products.find(x => x.id === p.id).daraa + ' لازم ' + (start[p.id] - (q[p.id] || 0)));
    /* القاعدة ضلّت واقفة بعد الإعادة ⇒ مسموح بس إذا الفاتورة انكتب عليها شو ناقص وراحت لمراجعة الإدارة */
    const told = off.length && (I.some(i => i.review_status === 'pending' && /تعذّر خصم المخزون/.test(i.notes || '')) || /تعذّر خصم المخزون/.test(said)); if (told) console.log('  ℹ ' + tag + 'ما انخصمت والفاتورة موسومة للمراجعة: ' + off);
    ok(!off.length || told, tag + 'المخزون = البداية − المباع ' + off + (off.length ? ' ' + hits : ''));
    if (off.length) P.forEach(p => { start[p.id] = Number(D.products.find(x => x.id === p.id).daraa) + (q[p.id] || 0); });   /* ما يتراكم على اللي بعده */
  }
  const E = errs.filter(e => !/Failed to load|ERR_|500|net::|Failed to fetch/.test(e)); ok(!E.length, 'ولا خطأ برمجي ' + E.slice(0, 4));
  console.log(fails ? '✘ انكسر ' + fails + ' (SEED=' + SEED + ')' : 'ALL PASS (' + pass + ')'); await o.browser.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘', e.message); process.exit(1); });
