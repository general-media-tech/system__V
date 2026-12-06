// (INV-F01 · seq A1233) «من وين إجت كلّ حركة مخزون؟» — كلّ كتابة كمّية بتحمل الصفحة · مين · المصدر · رقم المستند (المشغّل بيكتبهم بـstock_moves)
// (نُقل جزء «حركة المنتج» لمكوّن gmt-prodmoves.js: القائمة [data-pm-list] · «نقل صادر» · (5 ⇐ 3) · الرقم TRF-… بخانة المرجع)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  const { prods } = await H.seed();
  const seen = [];
  for (const [page, w] of [['pos.html', 390], ['inventory.html', 1366]]) {
    const { browser, pg } = await H.open(page, { init: H.ADMIN_INIT, w, h: 900, mobile: w < 700, wait: 5000 });
    await pg.route(/\/rest\/v1\/(rpc\/(add|deduct)_branch_stock|products\?)/, r => { const q = r.request(); if (q.method() !== 'GET') seen.push({ page, url: q.url().replace(/^.*\/rest\/v1\//, '').slice(0, 40), h: q.headers() }); r.continue(); });
    await pg.evaluate(async (pid) => { const M = GMT_DB.MAIN, H = { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json' };
      await fetch(M.url + '/rest/v1/rpc/deduct_branch_stock', { method: 'POST', headers: H, body: JSON.stringify({ p_product_id: pid, p_branch_key: 'haleb', p_qty: 0 }) }).catch(() => {});
      if (window.GMTStockCtx) GMTStockCtx('transfer_out', 'TRF-T-1');
      await fetch(M.url + '/rest/v1/rpc/add_branch_stock', { method: 'POST', headers: H, body: JSON.stringify({ p_product_id: pid, p_branch_key: 'haleb', p_qty: 0 }) }).catch(() => {}); window.__gmtStockCtx = null;
      await fetch(M.url + '/rest/v1/products?id=eq.' + pid, { method: 'PATCH', headers: H, body: JSON.stringify({ note_probe: 1 }) }).catch(() => {});
    }, prods[0].id);
    await pg.waitForTimeout(300); await browser.close();
  }
  const P = seen.filter(x => x.page === 'pos.html'), I = seen.filter(x => x.page === 'inventory.html');
  const d0 = P.find(x => /deduct/.test(x.url));
  ok(d0 && d0.h['x-gmt-page'] === 'pos.html' && d0.h['x-gmt-src'] === 'sale' && !!d0.h['x-gmt-actor'], 'نقطة البيع: الخصم ⇐ الصفحة pos.html · المصدر «بيع» · مين: ' + JSON.stringify(d0 && { p: d0.h['x-gmt-page'], s: d0.h['x-gmt-src'], a: decodeURIComponent(d0.h['x-gmt-actor'] || '') }));
  const a0 = P.find(x => /add_branch/.test(x.url));
  ok(a0 && a0.h['x-gmt-src'] === 'transfer_out' && decodeURIComponent(a0.h['x-gmt-ref'] || '') === 'TRF-T-1', 'سياق صريح (GMTStockCtx) بيغلب الافتراضي + رقم المستند: ' + JSON.stringify(a0 && { s: a0.h['x-gmt-src'], r: a0.h['x-gmt-ref'] }));
  const ip = I.find(x => /products\?/.test(x.url));
  ok(ip && decodeURIComponent(ip.h['x-gmt-page']) === 'inventory.html' && ip.h['x-gmt-src'] === 'correction', 'الجرد: تعديل كمّية يدوي ⇐ «تصحيح» من inventory.html');
  // INV-D01: «حركة المنتج» بتعرض سجلّ الكمّيات من القاعدة (stock_moves) بمصدره ومين
  await H.call('/rest/v1/stock_moves', [{ item_id: String(prods[0].id), item_name: 'x', branch_key: 'haleb', delta: -2, qty_before: 5, qty_after: 3, reason: 'transfer_out', ref_type: 'transfer_out', ref_id: 'TRF-00099', user_name: 'سامر', note: 'inventory.html', created_at: new Date().toISOString() }]);
  { const { browser, pg } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 5000 });
    await pg.evaluate(id => openProductMovement(String(id), '', 'x'), prods[0].id); await pg.waitForTimeout(2500);
    const t = await pg.evaluate(() => { const b = document.querySelector('#movement-modal [data-pm-row]'); return b ? b.innerText.replace(/\s+/g, ' ') : ''; });
    ok(/نقل صادر/.test(t) && /TRF-00099/.test(t) && /سامر/.test(t) && /5 ⇐ 3/.test(t), 'حركة المنتج ⇐ القائمة: نقل صادر · 5 ⇐ 3 · سامر · TRF-00099: ' + t.slice(0, 120));
    await browser.close(); }
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
