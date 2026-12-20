// (ACC-D14 · seq 2056 + 2073) رسم الأوردر = احتياط مرتجعات: 2$ لكلّ أوردر، و1$ تحت 20$ (20$ بالضبط ⇐ 2$) — الأوردرات والمتجر نفس القاعدة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const o = await H.open('orders.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 4500 });
  const r = await o.pg.evaluate(() => [0, 5, 19.99, 20, 90, 500, 500.01, 2000].map(p => suggestShippingFee(p, 6)));
  ok(r.join() === '0,1,1,2,2,2,5,5', 'الأوردرات (seq 2108): 0⇐0 · 5 و19.99⇐1$ · 20 و90 و500⇐2$ · فوق 500 (500.01 و2000)⇐5$ (بلا أثر للكمّية): ' + r.join());
  const f = await o.pg.evaluate(() => { const p = document.getElementById('in-price'); p.value = '90'; foldShipFee(); return { price: p.value, fee: document.getElementById('in-ship-fee').value, lbl: document.getElementById('in-ship-fee').closest('div.rounded-xl').querySelector('label').textContent }; });
  ok(f.price === '92' && f.fee === '2' && /احتياط مرتجعات/.test(f.lbl), 'مبلغ 90 ⇐ بينضاف 2$ تلقائياً ⇐ 92 · العنوان «رسم الأوردر — احتياط مرتجعات»: ' + JSON.stringify(f));
  await o.browser.close();
  const s = await H.open('store.html', { init: '', w: 1366, h: 900, mobile: false, wait: 4000 });
  const st = await s.pg.evaluate(() => [0, 12, 19.99, 20, 150, 500, 501].map(p => storeOrderFee(p)));
  ok(st.join() === '0,1,1,2,2,2,5', 'المتجر نفس القاعدة: ' + st.join());
  await s.browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
