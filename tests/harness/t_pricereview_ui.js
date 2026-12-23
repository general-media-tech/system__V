// (TASK-B0536 · seq B1040) صفحة «مراجعة الأسعار والمشتريات»: الفروق تُكشف · «⇐ وحّد» يكتب سعر الجرد في المتجر عبر GMTStoreSync ·
//   «وين راح المشترى»: المُشترى بلا أثر بعد بدء تسجيل المبيعات = فاقد بتفاصيله (الفروع · الفواتير)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const P = await H.call('/rest/v1/products', [
    { name: 'لوح 660 تجربة', barcode: 'PR1', price: 77.4, cost_price: 40, haleb: 3 },
    { name: 'بطارية F550 تجربة', barcode: 'PR2', price: 7.5, cost_price: 3, haleb: 5, daraa: 2 },
    { name: 'شاحن بلا سعر', barcode: 'PR3', price: 0, cost_price: 0, haleb: 4 }]);
  await H.call('/rest/v1/gmt_store', { id: 1, products: [{ id: 's1', inv_id: P[0].id, name: 'لوح 660 تجربة', price: 77.4, options: [{ type: 'البطارية', affectsPrice: true, values: [{ name: 'بدون بطارية', inv_id: P[0].id, price: 77.4 }, { name: 'مع بطاريتين', inv_id: P[0].id, price: 77.4, with: [{ name: 'بطارية', price: 3.8, qty: 2 }, { name: 'شاحن', price: 3.4, qty: 1 }] }] }] }] });
  await H.call('/rest/v1/gmt_settings', [{ key: 'price_review', value: JSON.stringify({ v: 1, items: [{ id: P[0].id, name: 'لوح 660 تجربة', old: 77.4, new: 66.4, extra: 11, note: 'تجربة', status: 'pending' }, { id: P[1].id, name: 'بطارية F550 تجربة', old: 7.5, new: 6, extra: 0, status: 'pending' }] }) }]);
  await H.call('/rest/v1/invoices', [{ inv_number: 'S-1', branch_key: 'haleb', total: 15, created_at: '2026-04-24T10:00:00Z' }]);
  await H.call('/rest/v1/import_log', [{ inv_number: 'CN-2026-0801', inv_type: 'china', status: 'arrived', transferred: true, arrived_at: '2026-06-01T10:00:00Z', items_snapshot: [{ id: P[1].id, name: 'بطارية F550 تجربة', qty: 20 }] }]);
  const { browser, pg, errs } = await H.open('مراجعة_الأسعار_والمشتريات.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 6000 });
  await pg.waitForSelector('[data-prop]', { timeout: 15000 }).catch(() => {});
  /* (seq 2408) أسعار مقترحة ناطرة موافقة المالك · وبطاقة «المتجر ≠ الجرد» انلغت (السعر واحد) */
  const r1 = await pg.evaluate(() => ({ n: document.querySelectorAll('[data-prop]').length, one: (document.querySelector('[data-prop]') || {}).innerText, sum: document.getElementById('pr-sum').innerText, txt: document.getElementById('pr-list').innerText, wide: document.documentElement.scrollWidth > innerWidth + 1 }));
  ok(r1.n === 2 && /هلق 77\.40/.test(r1.one) && /77\.40/.test(r1.one.split('مع بطارية')[1] || ''), 'بطاقة «ناطرة موافقتك» بسطرين: السعر هلق · ومع البطارية: ' + String(r1.one).replace(/\s+/g, ' '));
  ok(!/مختلف عن الجرد|المتجر ≠ الجرد/.test(r1.txt + r1.sum) && !r1.wide, 'ما ضلّ «سعر المتجر مختلف عن الجرد» · وبلا طفح');
  ok(/شاحن بلا سعر/.test(r1.txt), '«بلا سعر مبيع» يذكر الشاحن (له مخزون)');
  const d0 = await H.call('/__dump', undefined, 'GET');
  ok(Number(d0.products.find(x => x.id === P[0].id).price) === 77.4, 'مجرّد فتح الصفحة ما بيغيّر ولا سعر');
  const live = await pg.evaluate(() => { const b = document.querySelector('[data-prop]'), i = b.querySelector('[data-prop-in]'); i.value = '70'; i.dispatchEvent(new Event('input', { bubbles: true })); return b.querySelector('[data-prop-bat]').innerText; });
  ok(/81\.00/.test(live), 'كتبت 70 ⇒ «مع بطارية» صار 81 فوراً: ' + live);
  await pg.evaluate(async () => { document.querySelector('[data-prop] [data-prop-ok]').click(); await new Promise(z => setTimeout(z, 1500)); });
  const d1 = await H.call('/__dump', undefined, 'GET'), pv = d1.gmt_store[0].products[0], st1 = JSON.parse(d1.gmt_settings.find(x => x.key === 'price_review').value).items;
  ok(Number(d1.products.find(x => x.id === P[0].id).price) === 70 && st1[0].status === 'approved' && st1[0].final === 70, '«اعتمد» ⇒ الجرد 70 والاقتراح انقفل: ' + JSON.stringify(st1[0]));
  ok(pv.options[0].values[0].price === 70 && pv.options[0].values[1].price === 81 && pv.price === 70, 'والمتجر: لحاله 70 · مع البطارية 81: ' + JSON.stringify(pv.options[0].values.map(v => v.price)));
  await pg.evaluate(async () => { document.querySelector('[data-prop] [data-prop-skip]').click(); await new Promise(z => setTimeout(z, 1000)); });
  const dk = await H.call('/__dump', undefined, 'GET'), st2 = JSON.parse(dk.gmt_settings.find(x => x.key === 'price_review').value).items;
  ok(st2[1].status === 'kept' && Number(dk.products.find(x => x.id === P[1].id).price) === 7.5 && await pg.evaluate(() => !document.querySelector('[data-prop]')), '«خلّيه متل ما هو» ⇒ السعر ما تغيّر والسطر راح من الانتظار');
  /* بلا سعر مبيع: اكتب السعر و Enter */
  await pg.evaluate(async () => { const tr = [...document.querySelectorAll('#pr-list tr')].find(t => /شاحن بلا سعر/.test(t.textContent)); const i = tr.querySelector('[data-pin]'); i.value = '15'; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await new Promise(z => setTimeout(z, 800)); });
  const d2 = await H.call('/__dump', undefined, 'GET');
  ok(Number(d2.products.find(x => x.name === 'شاحن بلا سعر').price) === 15, '«بلا سعر مبيع»: كتبت 15 وEnter ⇒ صار سعره 15');
  await pg.evaluate(() => document.querySelector('[data-tab="tr"]').click()); await pg.waitForTimeout(400);
  const r2 = await pg.evaluate(() => ({ sum: document.getElementById('tr-sum').innerText, rows: [...document.querySelectorAll('[data-tr]')].map(d => { d.open = true; return d.innerText.replace(/\s+/g, ' '); }) }));
  ok(r2.rows.length === 1 && /بطارية F550 تجربة/.test(r2.rows[0]) && /ناقص 13/.test(r2.rows[0]) && /39\.00\$/.test(r2.rows[0]), '«وين راح»: اشتُري 20 · موجود 7 ⇒ فاقد 13 (×3$ = 39$): ' + (r2.rows[0] || '').slice(0, 120));
  ok(/حلب: 5/.test(r2.rows[0]) && /درعا: 2/.test(r2.rows[0]) && /CN-2026-0801/.test(r2.rows[0]), 'التفاصيل: الموجود بكلّ فرع (حلب 5 · درعا 2) وفاتورة دخوله');
  ok(!errs.filter(e => !/favicon|404|400|406|Failed to load/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
