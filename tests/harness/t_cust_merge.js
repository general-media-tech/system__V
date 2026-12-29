// (SH-Y10 · طلب المالك) «🔗 دمج زبونين»: الباقي بياخد الرقم التاني، اللي إله سندات قبض هو اللي بيبقى، والاتنين إلهم ⇒ لا دمج
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const get = p => H.call(p, undefined, 'GET');
(async () => {
  await H.seed();
  const [a, b] = await H.call('/rest/v1/gmt_customers', [{ name: 'براءة البيطار', phone: '0933900001' }, { name: 'براءة', phone: '0944111222', address: 'حلب', notes: 'ملاحظة' }]);
  await H.call('/rest/v1/invoices', [{ inv_number: 'INV-1', branch_key: 'haleb', total: 10, customer_name: 'براءة', customer_phone: '0944111222', created_at: new Date().toISOString() }]);
  await H.call('/rest/v1/gmt_receipts', [{ customer_id: b.id, customer_name: 'براءة', amount: 5, currency: 'USD' }]);
  const { browser, pg, errs } = await H.open('admin_pos.html?tab=customers', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 7000 });
  await pg.evaluate(k => { GMTAsk.prompt = async () => 'براءة'; GMTAsk.choose = async () => k; GMTAsk.confirm = async () => true; GMTAsk.alert = async m => { window.__alert = m; }; if (window.GMTAuth) GMTAuth.ask = async () => true; }, String(b.id));
  ok(await pg.evaluate(() => !!document.querySelector('[data-cust-merge]')), 'زرّ «🔗 دمج» على بطاقة العميل');
  await pg.evaluate(id => mergeCustomers(id), String(a.id)); await sleep(1500);
  const rows = (await get('/rest/v1/gmt_customers?select=*')).filter(r => /براءة/.test(r.name));
  ok(rows.length === 1 && String(rows[0].id) === String(b.id) && rows[0].phone2 === '0933900001' && rows[0].phone === '0944111222', 'بقي صاحب سندات القبض ومعه الرقمين: ' + JSON.stringify(rows.map(r => [r.phone, r.phone2])));
  const st = await pg.evaluate(async c => { const x = await GMTCustLedger.load(c); return x.invoices.length; }, rows[0]);
  ok(st === 1, 'كشف الحساب بيقرا فواتير الرقمين');
  const [c] = await H.call('/rest/v1/gmt_customers', [{ name: 'براءة ٣', phone: '0955000111' }]);
  await H.call('/rest/v1/gmt_receipts', [{ customer_id: c.id, amount: 1, currency: 'USD' }]);
  await pg.evaluate(async k => { await loadCustomers(); renderCustomers(); GMTAsk.choose = async () => k; window.__alert = ''; }, String(b.id));
  await pg.evaluate(id => mergeCustomers(id), String(c.id)); await sleep(800);
  ok(/سندات قبض/.test(await pg.evaluate(() => window.__alert)) && (await get('/rest/v1/gmt_customers?select=id')).some(r => String(r.id) === String(c.id)), 'الاتنين إلهم سندات ⇒ ما في دمج');
  const real = errs.filter(e => !/status of (400|401|404|406|409)|Failed to load resource/.test(e));
  ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
