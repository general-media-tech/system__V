// (PUR-F106) ترحيل الواصل: بيعة بنفس اللحظة ما بتنمحي · ردّ ضايع ما بيضيف مرّتين · نت مقطوع ⇐ رسالة صريحة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/products', ['R-1', 'R-2', 'R-3', 'R-4'].map((b, i) => ({ name: 'قطعة ' + b, barcode: b, price: 50, haleb: i === 3 ? null : 10, china: 5 })));
  const all = async () => (await H.call('/__dump', undefined, 'GET')); const D = await all(); const P = b => D.products.find(x => x.barcode === b);
  await H.call('/rest/v1/import_log', ['R-1', 'R-2', 'R-3', 'R-4'].map(b => ({ inv_number: 'CN-' + b, inv_type: 'china', status: 'transit', source_branch: 'china', dest_branch: 'haleb', transfer_moved: {}, items_snapshot: [{ id: P(b).id, name: 'قطعة ' + b, barcode: b, qty: 3, unit_price: 10 }], created_at: '2026-12-20T00:00:00Z' })));
  const { browser, pg } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1200, mobile: false, wait: 5000 });
  await pg.waitForFunction(() => typeof executeArrival === 'function' && Array.isArray(ships) && ships.length >= 4, null, { timeout: 15000 });
  const run = (b, mode) => pg.evaluate(async ([pid, inv, mode]) => {
    const F = window.fetch; let n = 0; window.__msg = []; const T = window.toast; window.toast = (m, k) => { window.__msg.push(String(m)); return T && T(m, k); };
    window.fetch = async function (u, o) { const mine = o && o.method === 'PATCH' && /\/products\?id=eq\./.test(String(u)) && /haleb/.test(String(o.body || ''));
      if (mine && !n++) {
        if (mode === 'sale') await F(String(u).split('&')[0], Object.assign({}, o, { body: JSON.stringify({ haleb: 9 }) }));
        if (mode === 'lost') { await F(u, o); throw new TypeError('Failed to fetch'); }
        if (mode === 'drop') throw new TypeError('Failed to fetch');
      }
      return F.apply(this, arguments); };
    try { await executeArrival(ships.find(x => x.inv_number === inv), 'china', [{ pid: String(pid), mv: 3, dest: 'haleb' }]); } finally { window.fetch = F; window.toast = T; } return { n, m: window.__msg.join(' | ') }; }, [P(b).id, 'CN-' + b, mode]);
  const q = async b => { const d = await all(); return { q: d.products.find(x => x.barcode === b).haleb, st: d.import_log.find(x => x.inv_number === 'CN-' + b).status, rc: (d.stock_receipts || []).filter(x => String(x.product_id) === String(P(b).id)).reduce((a, x) => a + Number(x.qty), 0) }; };
  await run('R-1', 'sale'); let r = await q('R-1'); ok(r.q === 12 && r.st === 'arrived' && r.rc === 3, 'بيعة بالأثناء: 10−1+3 = 12 (البيعة ما انمحت) ' + JSON.stringify(r));
  await run('R-2', 'lost'); r = await q('R-2'); ok(r.q === 13 && r.rc === 3, 'انكتبت وضاع الردّ ⇒ 13 مو 16 ' + JSON.stringify(r));
  await run('R-3', 'drop'); r = await q('R-3'); ok(r.q === 13 && r.st === 'arrived', 'انقطع قبل ما يوصل ⇒ عادها وصارت 13 ' + JSON.stringify(r));
  await run('R-4', ''); r = await q('R-4'); ok(r.q === 3, 'فرع فاضي (null) ⇒ 3 ' + JSON.stringify(r));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
