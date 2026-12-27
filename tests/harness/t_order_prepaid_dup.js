// (ORD-F63) دفع مسبق بصندوق الإدارة + فاتورة مقبوضة بالدرج لنفس الأوردر ⇒ سؤال «نفس المصاري؟» — وما بينلغى شي لحاله
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); n++; if (!c) bad++; };
(async () => {
  await H.seed();
  const ords = [], inv = { cash: { total: 900, paid_amount: 900, paid_external: 0 }, sham: { total: 900, paid_amount: 900, paid_external: 900 }, rest: { total: 900, paid_amount: 600, paid_external: 0 }, over: { total: 900, paid_amount: 700, paid_external: 0 }, apart: { total: 900, paid_amount: 900, paid_external: 0 }, late: { total: 900, paid_amount: 0, paid_external: 0, sale_type: 'آجل' } };
  const pre = { cash: 900, sham: 900, rest: 300, over: 300, apart: 900, late: 900 }, id = {};
  for (const k in inv) {
    const [i] = await H.call('/rest/v1/invoices', [Object.assign({ inv_number: 'DUP-' + k, sale_type: 'نقدي', customer_name: 'ز ' + k, branch_key: 'daraa' }, inv[k])]);
    const [o] = await H.call('/rest/v1/gmt_orders', [{ name: 'ز ' + k, phone: '0933000000', address: 'حمص', product: 'عدسة', qty: 1, price: 900, collect_amount: 900 - pre[k], status: 'pending', is_deleted: false, created_at: '2099-01-01T00:00:00Z', invoice_id: i.id, invoice_number: i.inv_number, notes: '💵 الدفع المسبق ' + pre[k] + '$: شام كاش' }]);
    await H.call('/rest/v1/gmt_fin_moves', [{ kind: 'other_in', amount: pre[k], box: 'admin', at: '2026-12-27', note: 'دفع مسبق · طريقة الدفع: شام كاش', voided: false, ref: 'prepaid:' + o.id }]); id[k] = o.id;
  }
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 8000 });
  const mv = async k => ((await H.call('/__dump', undefined, 'GET')).gmt_fin_moves || []).filter(m => m.ref === 'prepaid:' + id[k]);
  const live = async k => (await mv(k)).filter(m => !m.voided).map(m => Number(m.amount));
  const chip = k => pg.evaluate(i => GMTPrepaid.chip(orders.find(o => o.id == i)), id[k]), run = k => pg.evaluate(i => GMTPrepaid.linked(i), id[k]);
  try {
    await pg.evaluate(() => { window.__q = []; window.__a = null; GMTAsk.choose = async m => { __q.push(m); return window.__a; }; });
    for (const k in id) await chip(k); await pg.waitForTimeout(2500);
    const C = {}; for (const k in id) C[k] = /محسوبين مرّتين/.test(await chip(k));
    ok(C.cash && C.apart && C.over, '① فاتورة نقدي بالدرج + دفع مسبق ⇒ شارة حمرا'); ok(!C.sham && !C.rest && !C.late, '② شام كاش · الباقي بالدرج · آجل ⇒ بلا شارة: ' + JSON.stringify(C));
    ok(/300\D*\$|100\$/.test(await chip('over')) && /100\$/.test(await chip('over')), '③ الزيادة بالظبط 100$ (700 درج + 300 مسبق − 900)');
    await run('cash'); ok((await live('cash')).join() === '900' && /900\$ زيادة/.test(await pg.evaluate(() => __q[0])), '④ «بعدين» ⇒ ما تغيّر شي');
    await pg.evaluate(() => { window.__a = 'same'; }); await run('cash'); const c = await mv('cash');
    ok(c.length === 1 && c[0].voided === true && /DUP-cash/.test(c[0].void_reason), '⑤ «نفسهم» ⇒ القيد ملغى بسببه (مو ممسوح)');
    await run('over'); ok((await live('over')).join() === '200', '⑥ زيادة جزئية ⇒ بيضلّ 200$'); 
    await pg.evaluate(() => { __q.length = 0; }); await run('cash'); await run('sham'); await run('rest'); await run('late'); ok(await pg.evaluate(() => __q.length) === 0, '⑦ جاوبنا أو ما في تكرار ⇒ ولا سؤال');
    await pg.evaluate(() => { window.__a = 'apart'; }); await run('apart'); await run('apart'); ok((await live('apart')).join() === '900' && await pg.evaluate(() => __q.length) === 1 && !(await chip('apart')), '⑧ «دفعتين مختلفتين» ⇒ بيضلّوا وما بيرجع يسأل');
    const e2 = errs.filter(e => !/favicon|ERR_|Failed to load|500|404/i.test(e)); ok(!e2.length, 'بلا أخطاء JS ' + e2.slice(0, 2));
  } finally { await browser.close(); }
  console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH ' + e.message); process.exit(1); });
