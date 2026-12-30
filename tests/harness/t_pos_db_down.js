// (seq 2788 «لما توقف الأساسية عم يسكّر كلّ التطبيق») النت شغّال والقاعدة واقفة (402 تقييد · 503 · انقطاع):
// نقطة البيع بتفتح من جديد وبتبيع، والفاتورة بتنحفظ عالجهاز وبتتسجّل **مرّة وحدة** لمّا ترجع القاعدة، والمخزون بينقص مرّة وحدة
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const MODES = { 402: r => r.fulfill({ status: 402, contentType: 'application/json', body: '{"message":"Service for this project is restricted due to the following violations: exceed_egress_quota."}' }), 503: r => r.fulfill({ status: 503, contentType: 'text/html', body: '<html>upstream</html>' }), 'انقطاع': r => r.abort(),
  /* (CRIT-F17) أخطر حالة: الفاتورة انكتبت بالقاعدة والردّ وصل 503 ⇒ عالجهاز، ولمّا ترجع بتنتبنّى نفسها مو فاتورة تانية */
  'انكتبت والردّ ضاع': async r => { const q = r.request(); if (q.method() === 'POST' && /\/rest\/v1\/invoices(\?|$)/.test(q.url())) await H.call('/rest/v1/invoices', JSON.parse(q.postData())); return r.fulfill({ status: 503, contentType: 'text/html', body: '<html>upstream</html>' }); } };
(async () => {
  for (const mode of Object.keys(MODES).sort().filter(m => !process.env.MODE || m === process.env.MODE)) {
    await H.seed(); const [P] = await H.call('/rest/v1/products', [{ name: 'بطارية LP-E17', barcode: 'LPE17', price: 30, wholesale_price: 20, net_cost: 18, cost_price: 15, daraa: 10 }]);
    const o = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 6000 }), pg = o.pg; let down = true;
    await o.ctx.route(/\/(rest|functions|storage)\/v1\//, r => down ? MODES[mode](r) : r.fallback());
    await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(6000);
    const have = await pg.evaluate(id => (typeof allProducts !== 'undefined' && allProducts || []).some(x => String(x.id) === String(id)), P.id); ok(have, mode + ': سكّر الصفحة وفتحها والقاعدة واقفة ⇐ المنتجات موجودة من الجهاز');
    await pg.evaluate(() => { newInvoice(); goTo('v-products'); }); await pg.waitForTimeout(300); await pg.evaluate(i => { toggleProd(i); toggleProd(i); }, P.id); await pg.waitForTimeout(300);
    await pg.evaluate(() => { goTo('v-cart'); renderCart(); }); await pg.waitForTimeout(300); await pg.evaluate(() => { goTo('v-checkout'); renderCheckout(); }); await pg.waitForTimeout(300);
    await pg.fill('#custName', 'زبون الانقطاع'); const v = await pg.evaluate(() => { const r = validateCheckout(); if (r) { goTo('v-print'); renderPrint(); } return !!r; }); await pg.waitForTimeout(300);
    const t0 = Date.now(); if (v) await pg.click('#btn-save-invoice'); let vw = '', dl = '';
    for (let i = 0; i < 80; i++) { await pg.waitForTimeout(400); vw = await pg.evaluate(() => (document.querySelector('.view.active') || {}).id || ''); if (vw === 'v-success') break; const d = await pg.evaluate(() => { const x = document.querySelector('.gmtask-ov'); return x ? x.innerText.replace(/\s+/g, ' ').slice(0, 160) : ''; }); if (d) { dl = d; await pg.click('.gmtask-ov .gmtask-b.pri').catch(() => {}); } }
    const q = await pg.evaluate(async () => (await getPendingInvoices()).length); const toast = await pg.evaluate(() => (document.getElementById('successMsg') || {}).textContent || document.getElementById('toast-wrap').innerText);
    ok(vw === 'v-success' && q === 1, mode + `: البيعة كمّلت وانحفظت عالجهاز (${Math.round((Date.now() - t0) / 1000)}ث) — شاشة ${vw} · بالطابور ${q} · ${String(toast).slice(0, 90)} ${dl ? '· حوار: ' + dl : ''}`);
    down = false; await pg.evaluate(() => { _syncNextAt = 0; return syncPendingInvoices(); }).catch(() => {}); for (let i = 0; i < 20 && await pg.evaluate(async () => (await getPendingInvoices()).length); i++) { await pg.waitForTimeout(700); await pg.evaluate(() => { _syncNextAt = 0; maybeSyncPending(); }); }
    const D = await H.call('/__dump', undefined, 'GET'), I = (D.invoices || []).filter(x => /زبون الانقطاع/.test(JSON.stringify(x))), st = (D.products || []).find(x => x.id === P.id).daraa;
    ok(I.length === 1 && Number(st) === 8, mode + `: رجعت القاعدة ⇐ فاتورة وحدة والمخزون نقص مرّة (${I.length} · ${st})`); await o.browser.close();
  }
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 500)); process.exit(2); });
