// (INV-F02 · A1940) رقم عمليّة لكلّ حركة مخزون: ردّ ضايع أو جهازين ⇐ الكمّية بتتغيّر مرّة وحدة بس
const H = require('./h.js');
let pass = 0, fails = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✔', m); } else { fails++; console.log('  ✘', m); } };
const get = q => H.call('/rest/v1/' + q, undefined, 'GET');
(async () => {
  await H.seed();
  const [A, B] = await H.call('/rest/v1/products', [{ name: 'عملية أ', barcode: 'OP1', haleb: 10, daraa: 0 }, { name: 'عملية ب', barcode: 'OP2', haleb: 10, daraa: 0 }]);
  const [T] = await H.call('/rest/v1/branch_stock_transfers', [{ transfer_number: 'TRF-OP1', from_branch: 'haleb', to_branch: 'daraa', status: 'pending' }]);
  await H.call('/rest/v1/stock_transfer_items', [
    { transfer_id: T.id, product_id: A.id, product_name: A.name, qty: 4, requested_qty: 4 },
    { transfer_id: T.id, product_id: B.id, product_name: B.name, qty: 2, requested_qty: 2 }]);
  const { browser, pg, errs } = await H.open('inventory.html', { w: 1366, h: 900, wait: 5000, mobile: false });
  const q = async (p, b) => (await get('products?id=eq.' + p.id + '&select=' + b))[0][b];
  /* يضيّع ردّ أوّل n نداء للدالّة بعد ما تتنفّذ فعلاً */
  await pg.evaluate(() => { const f = window.fetch; window.__lose = 0; window.__calls = 0;
    window.fetch = async function (u, o) { const s = /rpc\/(add|deduct)_branch_stock/.test(String(u && u.url || u)); if (s) __calls++; const r = await f.apply(this, arguments); if (s && __lose > 0) { __lose--; throw new TypeError('Failed to fetch'); } return r; }; });
  let r = await pg.evaluate(async id => { __lose = 1; __calls = 0; const x = await GMTStock.move('deduct', id, 'haleb', 3); return { x, n: __calls }; }, A.id);
  ok(r.x.ok && r.n >= 2 && await q(A, 'haleb') === 7, 'ردّ ضايع بالخصم ⇐ إعادة بنفس الرقم، وانخصم مرّة: ' + await q(A, 'haleb') + ' ' + JSON.stringify(r));
  r = await pg.evaluate(async id => { __lose = 2; const x = await GMTStock.move('add', id, 'haleb', 3); __lose = 0; return x; }, A.id);
  ok(!r.ok && r.net && await q(A, 'haleb') === 10, 'النت مقطوع بالمرّتين ⇐ بيقول ما تأكّد، وما بيكتب بمسار تاني: ' + await q(A, 'haleb'));
  await pg.evaluate(async id => { await GMTStock.move('add', id, 'haleb', 1); await GMTStock.move('add', id, 'haleb', 1); }, A.id);
  ok(await q(A, 'haleb') === 12, 'إضافتين مقصودتين بنفس الكمّية ⇐ التنتين بينحسبوا');
  /* جهازين يستلموا نفس الفاتورة بنفس اللحظة */
  const s2 = await H.open('inventory.html', { w: 1366, h: 900, wait: 5000, mobile: false });
  const rc = p => p.evaluate(id => GMTStock.receiveTransfer({ transferId: id, toBranch: 'daraa', transferNumber: 'TRF-OP1' }), T.id);
  const [x, y] = await Promise.all([rc(pg), rc(s2.pg)]);
  ok(await q(A, 'daraa') === 4 && await q(B, 'daraa') === 2, 'جهازين استلموا سوا ⇐ كلّ بند انضاف مرّة: ' + [await q(A, 'daraa'), await q(B, 'daraa')]);
  ok(x.ok && y.ok && x.added.length + y.added.length === 2, 'والتاني بيقول «استُلم سابقاً»: ' + JSON.stringify([x.added.length, y.added.length, x.skipped.length, y.skipped.length]));
  /* انضاف وما انختم (وقف الجهاز بالنص) ثمّ انعاد الاستلام */
  const its = await get('stock_transfer_items?transfer_id=eq.' + T.id + '&select=id');
  for (const i of its) await H.call('/rest/v1/stock_transfer_items?id=eq.' + i.id, { received_at: null }, 'PATCH');
  await rc(pg);
  ok(await q(A, 'daraa') === 4 && (await get('stock_transfer_items?transfer_id=eq.' + T.id + '&select=received_at')).every(i => i.received_at), 'إعادة استلام بند انضاف وما انختم ⇐ بيختمو بس');
  ok(!errs.filter(e => !/favicon|Failed to load resource/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 3)));
  await browser.close(); await s2.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
