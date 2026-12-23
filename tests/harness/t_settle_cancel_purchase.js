// إلغاء تسوية فيها بضاعة مشتراة ومستلمة (صارت: PO-2026-0064 · ٦ قطع ضاعت مع TRF-00035) ⇒ بيسأل · «زيدهم» ⇒ بيدخلوا المخزون مرّة وحدة · «رجوع» ⇒ ما بينلغى شي
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = () => H.call('/__dump', undefined, 'GET');
(async () => {
  await H.seed();
  const [A, B] = await H.call('/rest/v1/products', [{ name: 'بطارية مستلمة', barcode: 'SC1', price: 20, haleb: 3 }, { name: 'سطر تسوية عادي', barcode: 'SC2', price: 9, haleb: 7 }]);
  const mk = async (n, po) => { const [t] = await H.call('/rest/v1/branch_stock_transfers', [{ transfer_number: n, from_branch: 'rebuild', from_branch_name: 'تسوية من الجرد', to_branch: 'haleb', to_branch_name: 'حلب', status: 'pending', created_at: new Date().toISOString() }]);
    await H.call('/rest/v1/stock_transfer_items', [{ transfer_id: t.id, product_id: B.id, product_name: B.name, qty: 5, requested_qty: 5, notes: 'جرد' }].concat(po ? [{ transfer_id: t.id, product_id: A.id, product_name: A.name, qty: 2, requested_qty: 2, notes: 'استلام PO-2026-0064 — ضُمّ للتسوية الجارية (seq A1199)' }] : [])); return t; };
  const [T1, T2, T3] = [await mk('TRF-9001', true), await mk('TRF-9002', true), await mk('TRF-9003', false)];
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
  const run = (id, pick) => pg.evaluate(async ({ id, pick }) => { const q = []; GMTAsk.confirm = async m => { q.push('C:' + m); return true; }; GMTAsk.alert = async m => { q.push('A:' + m); }; GMTAsk.choose = async m => { q.push('Q:' + m); return pick; }; await loadStockTransfersAdmin(); await cancelStockTransferAdmin(id); return q; }, { id, pick });
  const st = async id => (await dump()).branch_stock_transfers.find(x => x.id === id).status, qty = async id => Number((await dump()).products.find(x => x.id === id).haleb);
  let q = await run(T1.id, null);
  ok(q.some(x => /2 قطعة مشتراة/.test(x) && /PO-2026-0064/.test(x) && /بطارية مستلمة/.test(x)) && await st(T1.id) === 'pending', 'بيسأل بالاسم والفاتورة · «رجوع» ⇒ التسوية متل ما هي: ' + await st(T1.id));
  q = await run(T1.id, 'add');
  ok(await st(T1.id) === 'cancelled' && await qty(A.id) === 5 && await qty(B.id) === 7, '«زيدهم» ⇒ انلغت والبضاعة دخلت حلب (3⇐5) وسطر التسوية ما انلمس: ' + await qty(A.id) + ' · ' + await qty(B.id) + ' ' + q.filter(x => /^A/.test(x)).join('|').slice(0, 160));
  await run(T1.id, 'add'); ok(await qty(A.id) === 5, 'إلغاء تاني ⇒ ما بتزيد مرّتين: ' + await qty(A.id));
  await run(T2.id, 'count'); ok(await st(T2.id) === 'cancelled' && await qty(A.id) === 5, '«رح ينعدّوا بالجردة» ⇒ انلغت بلا ما يتغيّر المخزون');
  ok((await dump()).gmt_audit.filter(a => a.action === 'settle_cancel_purchase').length === 2, 'والقرار مسجَّل بالسجلّ بالحالتين');
  q = await run(T3.id, 'add'); ok(await st(T3.id) === 'cancelled' && !q.some(x => /^Q/.test(x)), 'تسوية بلا بضاعة مستلمة ⇒ بتنلغي بلا سؤال زيادة (كانت بتفشل دايماً): ' + await st(T3.id));
  const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource|favicon/.test(e)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
