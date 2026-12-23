// (seq 528 · 2391) خيار «مع بطاريتين وشاحن» مربوط بنفس منتج الجرد: سعره ما بينكتب على الجرد · وتعديل سعر الجرد بيخلّي فرق الملحقات
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const [L, F] = await H.call('/rest/v1/products', [{ name: 'لوح ليد فحص', barcode: 'BP0001', price: 31.4, wholesale_price: 23, net_cost: 20, cost_price: 10 }, { name: 'فلتر فحص 58', barcode: 'BP0002', price: 11, wholesale_price: 7, net_cost: 5, cost_price: 1 }]);
  const wit = [{ name: 'بطارية', price: 3.8, qty: 2, inv_id: 'x1' }, { name: 'شاحن', price: 3.4, qty: 1, inv_id: 'x2' }];
  const list = [{ id: 'p_led', name: 'لوح ليد فحص', price: 31.4, options: [{ type: 'البطارية', name: 'البطارية', affectsPrice: true, values: [{ name: 'بدون بطارية', inv_id: L.id, price: 31.4 }, { name: 'مع بطاريتين وشاحن', inv_id: L.id, price: 42.4, with: wit }] }] },
    { id: 'p_flt', name: 'فلتر فحص', price: 11, options: [{ name: 'القطر', affectsPrice: true, values: [{ name: '58', inv_id: F.id, price: 11 }] }] }];
  await H.call('/rest/v1/gmt_store', { id: 1, updated_at: '2026-12-01T00:00:00Z', products: list });
  const { browser, pg, errs } = await H.open('admin_store.html', { w: 1366, h: 900, mobile: false, wait: 3500 });
  const price = id => pg.evaluate(async i => { const r = await fetch(window.__m + '/rest/v1/products?id=eq.' + i + '&select=price'); return Number((await r.json())[0].price); }, id);
  await pg.evaluate(m => { window.__m = m; }, 'http://127.0.0.1:' + (process.env.MOCK_PORT || 8197));
  const push = (o, n) => pg.evaluate(async ([a, b]) => GMTStoreSync.listingToInv(a, b), [o, n]);
  const cp = x => JSON.parse(JSON.stringify(x));
  await push(list, cp(list)); ok(await price(L.id) === 31.4, '① حفظ المتجر بلا أيّ تغيير ⇒ سعر الجرد بيضلّ 31.4 (كان يصير 42.4): ' + await price(L.id));
  const a = cp(list); a[0].options[0].values[1].price = 45; await push(list, a); ok(await price(L.id) === 31.4, '② تغيير سعر «مع بطاريتين» لحاله ⇒ ما بيلمس الجرد: ' + await price(L.id));
  const b = cp(list); b[0].options[0].values[0].price = 33.4; b[1].options[0].values[0].price = 12; await push(list, b);
  ok(await price(L.id) === 33.4 && await price(F.id) === 12, '③ تغيير «بدون بطارية» أو خيار عادي ⇒ بيوصل للجرد: ' + await price(L.id) + ' · ' + await price(F.id));
  await pg.evaluate(i => { GMTStoreSync.queuePrice(i, 29.4); return GMTStoreSync.flushPrices(); }, L.id); await sleep(500);
  const st = (await pg.evaluate(async () => (await (await fetch(window.__m + '/rest/v1/gmt_store?id=eq.1&select=products')).json())[0].products)).find(x => x.id === 'p_led');
  ok(st.price === 29.4 && st.options[0].values[0].price === 29.4 && st.options[0].values[1].price === 40.4, '④ سعر الجرد 29.4 ⇒ المتجر: بدون 29.4 · مع بطاريتين 40.4 (كان يصيروا متل بعض): ' + JSON.stringify([st.price, st.options[0].values.map(v => v.price)]));
  await pg.evaluate(i => GMTStoreSync.setValueFields(i, { price: 31.4 }), L.id); await sleep(300);
  const s2 = (await pg.evaluate(async () => (await (await fetch(window.__m + '/rest/v1/gmt_store?id=eq.1&select=products')).json())[0].products)).find(x => x.id === 'p_led');
  ok(s2.options[0].values[0].price === 31.4 && s2.options[0].values[1].price === 42.4 && s2.price === 31.4, '⑤ نفس الشي من شاشة المنتج: ' + JSON.stringify(s2.options[0].values.map(v => v.price)));
  const real = errs.filter(e => !/status of|Failed to load|favicon/.test(e)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close(); console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘', e.message); process.exit(1); });
