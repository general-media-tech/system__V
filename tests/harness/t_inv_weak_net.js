// (سجلّ أخطاء الجرد ١٠–٢١ ك١ + INV-F02) نت ضعيف بصفحة الجرد: ① فواتير النقل ما بتختفي لمّا الطلب يفشل ② طلب واحد بالمرّة وبالخلفيّة ولا طلب
// ③ «هل تغيّر شي؟» الفاشل ما بيعيد تحميل كلّ المنتجات ④ «أعِد المحاولة» لبند وقف على انقطاع ⇐ ما بينخصم مرّتين ⑤ «فكّ العالقة» لتعديل انقطع ⇐ المصدر بيطابق البنود
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = () => H.call('/__dump', undefined, 'GET');
(async () => {
  await H.seed(); await H.call('/__opts', { stock_log: true }); const P = (await dump()).products, A = P[0], B = P[1];
  await H.call('/rest/v1/products?id=eq.' + A.id, { haleb: 8 }, 'PATCH'); await H.call('/rest/v1/products?id=eq.' + B.id, { haleb: 9 }, 'PATCH');
  await H.call('/rest/v1/branch_stock_transfers', [{ id: 'T1', transfer_number: 'TRF-00071', from_branch: 'haleb', to_branch: 'daraa', from_branch_name: 'حلب', to_branch_name: 'درعا', status: 'needs_settlement', sent_at: '2026-12-01T00:00:00Z', note: 'تعذّر خصم 1 صنف: ' + A.name },
    { id: 'T2', transfer_number: 'TRF-00072', from_branch: 'haleb', to_branch: 'daraa', from_branch_name: 'حلب', to_branch_name: 'درعا', status: 'reopening', sent_at: '2026-12-01T00:00:00Z' }]);
  await H.call('/rest/v1/stock_transfer_items', [{ transfer_id: 'T1', product_id: String(A.id), product_name: A.name, qty: 0, requested_qty: 2, waived_qty: 0, deduction_failed: true, failed_reason: 'انقطع الاتصال وما قدرنا نتأكّد' },
    { transfer_id: 'T2', product_id: String(B.id), product_name: B.name, qty: 1, requested_qty: 1, waived_qty: 0 }]);
  const mv = (p, d, ref) => ({ item_id: String(p.id), item_name: p.name, branch_key: 'haleb', delta: d, qty_before: 10, qty_after: 10 + d, reason: 'transfer_out', ref_type: 'transfer_out', ref_id: ref, created_at: '2026-12-02T00:00:00Z' });
  await H.call('/rest/v1/stock_moves', [mv(A, -2, 'TRF-00071'), mv(B, -1, 'TRF-00072'), mv(B, -4, 'EDIT:T2')]);   /* A: انخصم والبند ما انكتب · B: زيادة 4 انخصمت والتعديل وقف */
  const { browser, ctx, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 1366, h: 850, mobile: false, wait: 5500 });
  await pg.evaluate(async () => { window.__gmtStockWait = [20, 40, 60]; await loadStockTransfers(); });
  ok(await pg.evaluate(() => allStockTransfers.length) === 2, 'قبل: فاتورتين');
  let down = true, n = 0, prods = 0;
  await ctx.route('**/branch_stock_transfers?select=*&order**', async r => { n++; if (down) return r.abort(); await new Promise(z => setTimeout(z, 300)); return r.fallback(); });
  await pg.evaluate(() => loadStockTransfers()); ok(await pg.evaluate(() => allStockTransfers.length) === 2, '① الطلب فشل ⇐ الفاتورتين لسّا موجودين (كانت القائمة تفضى)');
  await pg.evaluate(async () => { allStockTransfers = []; await loadStockTransfers(); }); ok(await pg.evaluate(() => !!document.querySelector('#transfer-panel-list [data-st-loadfail] button')), '① ولا نسخة قديمة ⇐ «ما قدرنا نجيب» مع زرّ إعادة، مو «ما في فواتير»');
  down = false; n = 0; await pg.evaluate(() => Promise.all([loadStockTransfers(), loadStockTransfers(), loadStockTransfers()])); ok(n === 2, '② ٣ نداءات مع بعض ⇐ الشغّال + واحد جديد بعده بس: ' + n);
  ok(await pg.evaluate(() => allStockTransfers.length) === 2, '② ورجعت القائمة');
  await ctx.route('**/stock_moves?select=id&order=id.desc&limit=1', r => r.abort()); pg.on('request', r => { if (/products\?select=id,price/.test(decodeURIComponent(r.url()))) prods++; });
  await pg.evaluate(async () => { _invLiveSig = 'old|1|old'; _invLiveAt = 0; await invDistLive(false); }); ok(prods === 0 && await pg.evaluate(() => _invLiveSig === 'old|1|old'), '③ سؤال «تغيّر شي؟» فشل ⇐ ولا تحميل لكلّ المنتجات: ' + prods);
  await ctx.unroute('**/stock_moves?select=id&order=id.desc&limit=1');
  const it = (await dump()).stock_transfer_items;
  const r4 = await pg.evaluate(([i]) => stFill(i, 'T1', 'avail', { inBatch: true }), [it.find(x => x.transfer_id === 'T1').id]);
  let D = await dump(); const a = D.products.find(p => p.id === A.id), i1 = D.stock_transfer_items.find(x => x.transfer_id === 'T1');
  ok(r4.ok && a.haleb === 8 && i1.qty === 2 && !i1.deduction_failed, '④ البند اكتمل (2 من 2) والمخزون ما انخصم مرّة تانية: ' + a.haleb + ' ' + JSON.stringify(r4)); ok(D.branch_stock_transfers.find(t => t.id === 'T1').status === 'pending', '④ والفاتورة رجعت «بانتظار الاستلام»');
  const msg = await pg.evaluate(async () => { const q = []; const g = GMTAsk; const o = { p: g.prompt, c: g.confirm }; g.prompt = async () => 'تجربة'; g.confirm = async m => { q.push(m); return true; }; GMTRole.requireAdmin = async () => true; await stUnstick('T2'); g.prompt = o.p; g.confirm = o.c; return q; });
  D = await dump(); const b = D.products.find(p => p.id === B.id); ok(b.haleb === 13 && D.branch_stock_transfers.find(t => t.id === 'T2').status === 'pending', '⑤ رجعت الـ4 اللي انخصمت بالتعديل المقطوع (9 ⇐ 13): ' + b.haleb); ok(msg.length === 1 && /رجوع لحلب|رجوع لـ/.test(msg[0]), '⑤ وانسأل قبلها بالتفصيل: ' + (msg[0] || '').slice(0, 90).replace(/\n/g, ' '));
  const e = errs.filter(q => !/404|Failed to load|ERR_FAILED|fetch/.test(q)); ok(!e.length, 'بلا أخطاء JS ' + e.slice(0, 2).join(' | '));
  await H.call('/__opts', { stock_log: false }); await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
