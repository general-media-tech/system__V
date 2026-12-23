// استلام فاتورة فورية والنت بيقطع: سجلّ الاستلام والكلفة بينعادوا لحالهم بلا تكرار · ما زبطوا ⇒ بينقال (كانوا بيضيعوا بصمت)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const [A] = await H.call('/rest/v1/products', [{ name: 'بطارية انقطاع', barcode: 'LST1', price: 20, cost_price: 10, haleb: 0 }]);
  const inv = (id, d) => ({ id, inv_number: 'PO-L-' + id, inv_type: 'instant', status: 'transit', currency: 'USD', items_count: 1, total_qty: 2, total_amount: 20, dest_branch: 'haleb', inv_date: d, items_snapshot: [{ id: A.id, name: A.name, qty: 2, unit_price: 10 }] });
  await H.call('/rest/v1/import_log', [inv(8101, '2026-12-01'), inv(8102, '2026-12-02'), inv(8103, '2026-12-03')]);
  await H.call('/rest/v1/gmt_settings', [{ key: 'count_mode', value: 'off' }]);
  const { browser, pg } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 7000 });
  await pg.waitForFunction(() => window.GMTPoReceive || (() => { const s = document.createElement('script'); s.src = 'gmt-poreceive.js'; document.head.appendChild(s); })(), null, { timeout: 10000, polling: 1500 });
  /* mode: drop = الطلب ما وصل · lost = وصل وانكتب بس الردّ ضاع */
  const run = (id, re, n, mode) => pg.evaluate(async ({ id, re, n, mode }) => {
    const of = window.fetch, R = new RegExp(re); let left = n; const al = []; GMTAsk.form = async () => ({ fee: '2', st: 'unpaid' }); GMTAsk.alert = async m => { al.push(m); }; GMTAsk.confirm = async () => false;
    window.fetch = async function (u, o) { const w = o && /POST|PATCH/.test(o.method || ''); if (w && R.test(String(u)) && left-- > 0) { if (mode === 'lost') await of.apply(this, arguments); throw new TypeError('Failed to fetch'); } return of.apply(this, arguments); };
    try { const s = (await (await of(GMT_DB.MAIN.url + '/rest/v1/import_log?id=eq.' + id, { headers: { apikey: GMT_DB.MAIN.key } })).json())[0]; const r = await GMTPoReceive.receive(s, { noLabels: true, skipRole: true }); return { ok: r.ok, lost: r.receiptsLost, t: r.feeText, al, err: r.error }; } finally { window.fetch = of; }
  }, { id, re, n, mode });
  const rc = async id => ((await H.call('/__dump', undefined, 'GET')).stock_receipts || []).filter(x => String(x.import_id) === String(id)).length;
  let r = await run(8101, 'stock_receipts', 1, 'lost');
  ok(r.ok && !r.lost && await rc(8101) === 1 && !r.al.length, 'انكتب بس الردّ ضاع ⇒ ما بينكتب مرّتين: ' + await rc(8101) + ' ' + JSON.stringify(r));
  r = await run(8102, 'stock_receipts|/products\\?id', 1, 'drop');
  ok(r.ok && !r.lost && await rc(8102) === 1 && !/ما انحفظ/.test(r.t), 'انقطاع مرّة ⇒ أعاد لحاله وانحفظ: ' + JSON.stringify(r));
  r = await run(8103, 'stock_receipts|/products\\?id', 99, 'drop');
  ok(r.ok && r.lost && /كلفة 1 منتج ما انحفظت/.test(r.t) && /سجلّ الاستلام ما انحفظ/.test(r.t) && r.al.length === 1 && /بطارية انقطاع/.test(r.al[0]), 'ما زبط أبداً ⇒ بينقال بالاسم: ' + JSON.stringify(r));
  const D = await H.call('/__dump', undefined, 'GET');
  ok((D.gmt_audit || []).some(a => a.action === 'stock_receipts_lost' && String(a.entity_id) === '8103'), 'والسطور الضايعة محفوظة بالسجلّ لترجع');
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
