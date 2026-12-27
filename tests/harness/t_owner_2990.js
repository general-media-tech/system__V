// (المالك seq 2990 · 2996 · 2999) الجملة بنقطة البيع بكبسة · فاتورة ملغاة ما بتنعرض · أغراض بالطريق بتنتقل لفرعها لمّا توصل
const H = require('./h.js'); let bad = 0; const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); if (!c) bad = 1; };
(async () => {
  await H.seed();
  const [P] = await H.call('/rest/v1/products', [{ name: 'منتج جملة مخفية', barcode: 'WS90', category: 'فحص', price: 50, wholesale_price: 41, net_cost: 37, cost_price: 20, haleb: 4 }]);
  await H.call('/rest/v1/import_log', [{ id: 971, inv_number: 'EU-RD-1', inv_type: 'germany', status: 'transit', supplier: 'م', total_amount: 1, cash_payment: 0, items_snapshot: [{ name: 'كرتونة شحن فارغة DJI Air 3S', qty: 1, unit_price: 0 }] },
    { id: 972, inv_number: 'PO-VOID-1', inv_type: 'instant', status: 'arrived', supplier: 'ملغاة — قائمة عدّ', total_amount: 0, cash_payment: 0, items_snapshot: [] }]);
  await H.call('/rest/v1/gmt_settings', { key: 'spare_boxes', value: JSON.stringify([{ id: 'r1', name: 'كرتونة فارغة DJI Air 3S (شحن)', qty: 1, branch: 'transit', src: 'فاتورة EU-RD-1 · x' }]) });
  const both = await Promise.all([
    (async () => { const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
      try { await pg.waitForFunction(() => { try { return allProducts.some(p => p.barcode === 'WS90'); } catch (_) { return false; } }, null, { timeout: 20000 });
        const g = await pg.evaluate(id => { openProductDetail(id); const c = document.querySelector('#pd-content'), b = c.querySelector('[data-px-btn]'), t = () => c.innerText; const a = t(); b.click(); const o = t(); b.click(); return { a: /41\.|37\./.test(a), o: /41/.test(o) && /37/.test(o), z: /41\.|37\./.test(t()) }; }, P.id);
        ok(!g.a && g.o && !g.z, 'الجملة والأدنى مخفيين سوا، وزرّ واحد بيظهرهم وبيخبّيهم ' + JSON.stringify(g));
        const k = await pg.evaluate(id => { closeProductDetail(); const p = allProducts.find(x => x.id === id); cart[id] = { prod: p, qty: 1, price: 50, _seq: 1 }; goTo('v-cart'); renderCart(); const R = document.querySelector('#cartPriceRows'), a = R.innerText; posPx(true); const o = R.innerText; posPx(false); return { a, o }; }, P.id);
        ok(!/41\.|37\.|عمولتك/.test(k.a) && /41/.test(k.o) && /37/.test(k.o), 'والسلّة نفس الشي'); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '-cart.png' });
        await pg.evaluate(id => { delete cart[id]; openProductDetail(id); posPx(true); openProductDetail(id); }, P.id); await pg.waitForTimeout(400);
        ok(!/41\.|37\./.test(await pg.innerText('#pd-content')), 'فتح منتج جديد ⇒ بيرجعوا مخفيين');
        if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '-pos.png' });
        ok(!(await pg.evaluate(() => /جملة:/.test((document.getElementById('prodsGrid') || document.body).innerText))), 'كروت المنتجات بلا سعر جملة');
        ok(!errs.filter(e => !/favicon|ERR_|Failed to load/i.test(e)).length, 'نقطة البيع بلا أخطاء ' + errs.slice(0, 2));
      } finally { await browser.close(); } })(),
    (async () => { const { browser, pg } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1280, h: 860, mobile: false, wait: 6500 });
      try { await pg.waitForFunction(() => { try { return ships.length && window.GMTSpareBoxes; } catch (_) { return false; } }, null, { timeout: 20000 });
        ok(await pg.evaluate(() => ships.some(s => s.inv_number === 'EU-RD-1') && !ships.some(s => s.inv_number === 'PO-VOID-1')), 'الملغاة ما بتنعرض والباقي موجود');
        await pg.evaluate(() => GMTSpareBoxes.open()); await pg.waitForSelector('#gmt-spare-boxes [data-sb-row]');
        const d = await pg.evaluate(() => ({ w: document.querySelector('#gmt-spare-boxes [role=dialog]').getBoundingClientRect().width, t: document.querySelector('[data-sb-dist]').innerText })); ok(d.w > 900 && /بالطريق/.test(d.t), 'اللابتوب عريض، و«بالطريق» لحالها ' + JSON.stringify(d));
        if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '-box.png' });
        await pg.evaluate(async () => { document.getElementById('gmt-spare-boxes').remove(); GMTAsk.confirm = async () => true; await GMTSpareBoxes.arrive(ships.find(s => s.inv_number === 'EU-RD-1'), 'haleb'); });
        const L = JSON.parse((await H.call('/rest/v1/gmt_settings?key=eq.spare_boxes', undefined, 'GET'))[0].value); ok(L.length === 1 && L[0].branch === 'haleb' && L[0].qty === 1, 'وصلت ⇐ انتقلت لحلب بلا تكرار ' + JSON.stringify(L.map(x => [x.name, x.branch, x.qty])));
      } finally { await browser.close(); } })()]);
  process.exit(bad);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
