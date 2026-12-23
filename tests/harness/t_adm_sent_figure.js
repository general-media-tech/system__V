// (seq 2450) «مُرحَّل للإدارة» بالأدمن = اللي وصل الإدارة بس: لا عمولة الموظّف من الدرج، ولا سحب معكوس، ولا تحصيل أوردر — ورصيد الصندوق ما بيتغيّر
const H = require('./h.js'); let f = 0, p = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? p++ : f++; };
(async () => {
  await H.seed(); const at = new Date(Date.now() - 36e5).toISOString(), B = 'daraa', id = n => 'cccccccc-0000-4000-8000-00000000000' + n, t = (n, type, amount, x) => Object.assign({ id: id(n), branch_key: B, type, amount, status: 'received', created_at: at, transfer_date: at.slice(0, 10) }, x || {});
  await H.call('/rest/v1/invoices', [{ id: 9401, inv_number: 'S-1', branch_key: B, total: 600, paid_amount: 600, remaining_amount: 0, payment_status: 'paid', customer_name: 'زبون', sale_type: 'نقدي', created_at: at }]);
  await H.call('/rest/v1/branch_transfers', [t(1, 'remit', 250, { kind: 'withdraw' }), t(2, 'comm_box', 22, { kind: 'commission' }), t(3, 'remit', 256, { kind: 'withdraw' }), t(4, 'reversal', 256, { kind: 'reversal:' + id(3), reversed_of: id(3) }), t(5, 'collection', 40)]);
  const { browser, pg } = await H.open('admin_pos.html', { init: H.ADMIN_INIT + ';window.GMTSandbox={active:true};', w: 390, h: 860, wait: 6000 });
  await pg.waitForFunction(() => window.allInvoices && allInvoices.length && window.GMTSettlements, null, { timeout: 20000 }).catch(() => {});
  const r = await pg.evaluate(() => { const T = window.allTransfers.filter(x => x.branch_key === 'daraa'), I = window.allInvoices.filter(x => x.branch_key === 'daraa'); const e = GMTCash.expected(I, T); return { sent: sentToAdmin(T, -1), bal: e.balance != null ? e.balance : e.expected, old: e.transferred, scr: [...document.querySelectorAll('[data-sent-adm]')].map(x => x.textContent.trim()) }; });
  ok(r.sent === 250, 'مُرحَّل = 250 (القديم كان ' + r.old + ')'); ok(Math.abs(r.bal - (600 + 40 - 250 - 22)) < 0.01, 'رصيد الصندوق ' + r.bal + ' = 368');
  ok(r.scr.length && r.scr[0] === '250.00$', 'الشاشة: ' + r.scr.slice(0, 3)); await browser.close();
  console.log(f ? `FAIL ${f}` : `ALL PASS (${p})`); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
