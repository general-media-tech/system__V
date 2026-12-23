// تحصيل دين الزبون ⇒ عمولة الموظّف بتتحرّر حتى لو النت قطع لحظة · وإذا ما تحرّرت أبداً ⇒ تنبيه (كانت بتضيع بصمت)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const inv = await H.call('/rest/v1/invoices', ['K-1', 'K-2'].map((n, i) => ({ inv_number: n, branch_key: 'haleb', total: 50, paid_amount: 0, remaining_amount: 50, sale_type: 'آجل (شحن)', created_at: '2026-11-0' + (i + 1) + 'T10:00:00Z' })));
  await H.call('/rest/v1/invoice_commissions', inv.map(x => ({ invoice_id: x.id, branch_key: 'haleb', amount: 4, approved: true, paid: false, awaiting_collection: true })));
  const { browser, pg } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 5000 });
  const st = async () => (await H.call('/__dump', undefined, 'GET')).invoice_commissions.map(c => c.awaiting_collection);
  const run = (id, n) => pg.evaluate(async ({ id, n }) => {
    const of = window.fetch; let left = n; window.__al = []; const oa = GMTAsk.alert; GMTAsk.alert = async m => { window.__al.push(m); };
    window.fetch = function (u, o) { if (/invoice_commissions/.test(String(u)) && o && o.method === 'PATCH' && left-- > 0) return Promise.reject(new TypeError('Failed to fetch')); return of.apply(this, arguments); };
    try { const r = await GMTCustLedger.allocate([{ id, remaining_amount: 50, created_at: '2026-11-01' }], 50); return { got: r.allocations.length, al: window.__al }; } finally { window.fetch = of; GMTAsk.alert = oa; }
  }, { id, n });
  const a = await run(inv[0].id, 1);
  ok(a.got === 1 && (await st())[0] === false && !a.al.length, 'النت قطع مرّة ⇒ أعاد لحاله والعمولة تحرّرت بلا إزعاج: ' + JSON.stringify(a));
  const b = await run(inv[1].id, 99);
  ok(b.got === 1 && (await st())[1] === true && b.al.length === 1 && /K-2/.test(b.al[0]), 'ما زبطت أبداً ⇒ التحصيل محفوظ وتنبيه برقم الفاتورة: ' + JSON.stringify(b));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
