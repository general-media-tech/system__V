// (ORD-F31 · B1914) أوردر (فرع حلب) بيتربط بفاتورة مبيع من درعا ⇒ فرع الأوردر بيصير «درعا» (فرع الفاتورة) فبينحسب بمجمل درعا · فرع مجهول ⇒ ما بيتغيّر
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const base = { phone: '0933000700', product: 'كاميرا', qty: 1, address: 'دمشق', shipping_company: 'المفتي', status: 'shipped', tracking_number: '123456' };
  const [o1, o2] = await H.call('/rest/v1/gmt_orders', [{ ...base, name: 'ربط درعا', branch: 'حلب', price: 100, collect_amount: 100 }, { ...base, name: 'ربط مجهول', branch: 'حلب', price: 50, collect_amount: 50 }]);
  const { browser, pg, errs } = await H.open('orders.html', { w: 390, h: 844, wait: 5000, init: H.ADMIN_INIT });
  const pure = await pg.evaluate(() => ({ a: invoiceBranchPatch({ branch: 'حلب' }, { branch: 'درعا' }), b: invoiceBranchPatch({ branch: 'درعا' }, { branch: 'درعا' }), c: invoiceBranchPatch({ branch: 'حلب' }, { branch: 'فرع غير موجود' }), d: invoiceBranchPatch({ branch: 'حلب' }, {}) }));
  ok(pure.a === 'درعا' && pure.b === null && pure.c === null && pure.d === null, 'invoiceBranchPatch: ' + JSON.stringify(pure));
  await pg.evaluate(([id]) => applyDocLink(id, 'sale', { id: 9001, ref: 'INV-9001', name: '', phone: '', amount: 0, branch: 'درعا' }), [o1.id]); await pg.waitForTimeout(1200);
  await pg.evaluate(([id]) => applyDocLink(id, 'sale', { id: 9002, ref: 'INV-9002', name: '', phone: '', amount: 0, branch: 'فرع غير موجود' }), [o2.id]); await pg.waitForTimeout(1200);
  const D = await H.call('/__dump', undefined, 'GET'); const g = id => D.gmt_orders.find(o => o.id === id);
  ok(g(o1.id).branch === 'درعا' && String(g(o1.id).invoice_id) === '9001', 'الأوردر المربوط بفاتورة درعا ⇒ فرعه «درعا»: ' + g(o1.id).branch);
  ok(g(o2.id).branch === 'حلب' && String(g(o2.id).invoice_id) === '9002', 'فرع فاتورة مجهول ⇒ فرع الأوردر ما اتغيّر (حلب)');
  const tot = await pg.evaluate(() => { const o = orders.find(x => x.name === 'ربط درعا'); return o && o.branch; });
  ok(tot === 'درعا', 'نسخة الصفحة محدّثة فوراً');
  const real = errs.filter(x => !/Failed to load|status of/.test(x)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
