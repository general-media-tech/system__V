// (٢٣ ك١) نافذة المنتج: أدنى سعر أو جملة أعلى من المبيع ⇒ سؤال قبل الحفظ · «رجوع» ما بيحفظ · والأسعار السليمة أو تعديل بلا أسعار ⇒ بلا سؤال
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const [P, Q] = await H.call('/rest/v1/products', [{ name: 'درون فحص', price: 498, wholesale_price: 450, net_cost: 430, cost_price: 300 }, { name: 'قديم غلط', price: 200, wholesale_price: 175, net_cost: 1775, cost_price: 100 }]);
  const row = async id => (await H.call('/rest/v1/products?id=eq.' + id + '&select=net_cost,short', undefined, 'GET'))[0];
  const { browser, pg, errs } = await H.open('inventory.html', { w: 390, h: 844, wait: 5000, init: H.ADMIN_INIT });
  await pg.waitForFunction(() => typeof allProducts !== 'undefined' && allProducts.some(p => p.name === 'درون فحص'), null, { timeout: 20000 });
  const go = async (id, set, ans) => { await pg.evaluate(async ([id, set, ans]) => { window.__q = ''; window.__c = window.__c || GMTAsk.confirm; GMTAsk.confirm = async m => { __q = m; return ans; }; await openProductModal(id); await new Promise(r => setTimeout(r, 300)); for (const k in set) { const e = document.getElementById(k); e.value = set[k]; e.dispatchEvent(new Event('input', { bubbles: true })); } window.__m = document.getElementById('pm2-margins').textContent; await saveProduct(); }, [id, set, ans]); await pg.waitForTimeout(900); return pg.evaluate(() => ({ q: __q, m: __m, f: (document.activeElement || {}).id })); };
  let r = await go(P.id, { 'f-net-cost': '4430' }, false);
  ok(/4430/.test(r.q) && /498/.test(r.q) && Number((await row(P.id)).net_cost) === 430, '٤٤٣٠ بدل ٤٣٠ ⇒ بيسأل، و«رجوع» ما حفظ: ' + r.q.split('\n')[0]);
  ok(r.f === 'f-net-cost' && /أدنى سعر بيع أعلى/.test(r.m), 'المؤشّر رجع عالخانة، والتنبيه بيبيّن وأنت عم تكتب');
  r = await go(P.id, { 'f-net-cost': '440' }, false); ok(!r.q && Number((await row(P.id)).net_cost) === 440, 'رقم سليم ⇒ بلا سؤال وانحفظ');
  r = await go(P.id, { 'f-wholesale-price': '4500' }, true); ok(/الجملة/.test(r.q), 'الجملة أعلى من المبيع ⇒ بيسأل');
  r = await go(Q.id, { 'f-short': 'وصف' }, false); ok(!r.q && (await row(Q.id)).short === 'وصف', 'تعديل وصف لمنتج سعره غلط من قبل ⇒ ما بيزعجك');
  const js = errs.filter(e => !/Failed to load|favicon|status of/.test(e)); ok(!js.length, 'بلا أخطاء ' + js.slice(0, 1));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
