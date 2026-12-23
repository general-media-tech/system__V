// (POS-F30f · seq 2447) سجلّ الفواتير: الباقي على الزبون ظاهر (وأوردر الشحن المقبوض ما بيطلع عليه باقي) · فلتر «عليه باقي» · بحث · الوقت بتوقيت دمشق
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const U = () => require('crypto').randomUUID(), SHOT = process.env.SHOT;
(async () => {
  await H.seed(); const B = 'daraa', ship = U(), day = new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10), next = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const I = (n, name, total, o) => Object.assign({ id: U(), inv_number: '80 1-1#00000' + n, customer_name: name, customer_phone: '09330000' + n, total, paid_amount: total, remaining_amount: 0, payment_status: 'paid', sale_type: 'نقدي', branch_key: B, cashier_name: 'سامر', items_count: 1, created_at: day + 'T1' + n + ':00:00+00:00' }, o);
  const L = [I(1, 'أحمد الخطيب', 120, { created_at: day + 'T22:30:00+00:00' }), I(2, 'محل النور', 300, { paid_amount: 100, remaining_amount: 200, payment_status: 'partial', sale_type: 'آجل' }),
    I(3, 'ليث', 945, { id: ship, paid_amount: 0, remaining_amount: 945, payment_status: 'unpaid', sale_type: 'آجل (شحن)' }), I(4, 'سارة', 60, { paid_amount: 0, remaining_amount: 60, payment_status: 'unpaid', sale_type: 'آجل (شحن)' }), I(5, 'أحمد الخطيب', -45, { paid_amount: -45, sale_type: 'مرتجع', is_refund: true })];
  await H.call('/rest/v1/invoices', L); await H.call('/rest/v1/invoice_items', L.map(v => ({ invoice_id: v.id, product_name: 'منتج', qty: 1, unit_price: Math.abs(v.total) })));
  await H.call('/rest/v1/branch_transfers', [{ branch_key: B, type: 'collection', status: 'pending', amount: 945, invoice_id: ship, created_at: day + 'T20:00:00+00:00' }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 5000 });
  await pg.evaluate(() => openInvoiceHistory()); await pg.waitForSelector('#inv-hist-list [data-invid]', { timeout: 15000 });
  const cards = () => pg.evaluate(() => [...document.querySelectorAll('#inv-hist-list [data-invid]')].map(e => ({ t: e.innerText.replace(/\s+/g, ' '), left: (e.querySelector('[data-inv-left]') || {}).textContent || '' })));
  let c = await cards(); const of = n => c.find(x => x.t.includes(n)) || {};
  ok(c.length === 5 && of('محل النور').left === 'باقي $200.00' && of('سارة').left === 'باقي $60.00', 'كم باقي على الزبون مكتوب بالبطاقة: ' + c.map(x => x.left || '—').join(' | '));
  ok(!of('ليث').left && !of('أحمد').left, 'أوردر الشحن المقبوض والمدفوع والمرتجع ⇒ ما عليهم باقي');
  ok(of('120.00').t.includes(next + ' 01:30'), 'بيعة ٢٢:٣٠ بالتوقيت العالمي ⇒ مكتوبة ' + next + ' 01:30 بتوقيت دمشق');
  if (SHOT) await pg.screenshot({ path: SHOT + '/invlist.png' });
  const chip = await pg.evaluate(() => { const b = document.querySelector('[data-ihf="__left"]'); const r = [getComputedStyle(b).display !== 'none', b.textContent]; b.click(); return r; }); c = await cards();
  ok(chip[0] && /· 2$/.test(chip[1]) && c.length === 2 && c.every(x => x.left), 'فلتر «عليه باقي · 2» ⇒ فاتورتين بس');
  await pg.evaluate(() => document.querySelector('[data-ihf="all"]').click());
  await pg.fill('#inv-hist-q', 'احمد الخطيب'); c = await cards(); ok(c.length === 2 && c.every(x => /أحمد/.test(x.t)), 'بحث «احمد» بلا همزة ⇒ فواتير أحمد: ' + c.length);
  await pg.fill('#inv-hist-q', '٠٩٣٣٠٠٠٠4'); c = await cards(); ok(c.length === 1 && /سارة/.test(c[0].t), 'بحث برقم الموبايل (وأرقام عربية) ⇒ سارة');
  await pg.fill('#inv-hist-q', 'ما في هيك'); ok(/ما في فاتورة بهالكلمة/.test(await pg.evaluate(() => document.getElementById('inv-hist-list').innerText)), 'بلا نتيجة ⇒ رسالة واضحة');
  await pg.fill('#inv-hist-q', 'النور'); await pg.click('#inv-hist-list [data-invid]'); await pg.waitForSelector('[data-idm-left]', { timeout: 8000 });
  const d = await pg.evaluate(() => document.querySelector('[data-idm-left]').innerText.replace(/\s+/g, ' ')); ok(/واصل \$100\.00/.test(d) && /باقي على الزبون \$200\.00/.test(d), 'بالتفاصيل: ' + d);
  if (SHOT) await pg.screenshot({ path: SHOT + '/invdet.png' });
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'بلا تمرير أفقي');
  const real = errs.filter(e => !/status of|Failed to load resource|favicon|net::ERR/.test(e)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message.slice(0, 300)); process.exit(1); });
