// SH-F52 (المالك seq 2671 «خانة البحث بفاتورة الشراء اذا بنلاقي الها مكان تاني حطها … الفواتير الشجل وكلشي … زر عرض الفاتورة»)
// ① فاتورة النقل: بحث جوّا البنود (صفوف div) ② قائمة فواتير النقل: بحث بالرقم/الفرع/مين عملها + زرّ «عرض الفاتورة» ③ المنتجات: «📜 فواتير هالمنتج»
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed();
  const P = await H.call('/rest/v1/products', Array.from({ length: 7 }, (_, i) => ({ name: ['Canon 700D body', 'بطارية LP-E6', 'شاحن LC-E6E', 'عدسة 50mm', 'فلاش YN560', 'ترايبود', 'حقيبة كتف'][i], barcode: i === 1 ? '' : 'BC' + i, price: 10, haleb: 5, daraa: 0 })));
  await H.call('/rest/v1/branch_stock_transfers', [
    { id: 'sp-1', transfer_number: 'TRF-00901', from_branch: 'haleb', from_branch_name: 'حلب', to_branch: 'daraa', to_branch_name: 'درعا', status: 'pending', created_by: 'سامر', created_at: '2026-12-20T10:00:00Z' },
    { id: 'sp-2', transfer_number: 'TRF-00902', from_branch: 'daraa', from_branch_name: 'درعا', to_branch: 'haleb', to_branch_name: 'حلب', status: 'pending', created_by: 'ليلى', created_at: '2026-12-21T10:00:00Z' }]);
  await H.call('/rest/v1/stock_transfer_items', P.map((p, i) => ({ transfer_id: 'sp-1', product_id: p.id, product_name: p.name, barcode: p.barcode, qty: i + 1 })).concat([{ transfer_id: 'sp-1', product_id: P[0].id, product_name: P[0].name, barcode: 'BC0', qty: 1 }]));
  for (const [w, h, mobile] of [[390, 844, true], [1366, 850, false]]) {
    const W = w + '', o = await H.open('inventory.html', { init: H.ADMIN_INIT, w, h, mobile, wait: 6500 }), pg = o.pg;
    await pg.evaluate(id => openStockTransferDetail(id), 'sp-1'); await pg.waitForSelector('#st-detail-body .gis input', { timeout: 9000 });
    const vis = () => pg.evaluate(() => [...document.querySelectorAll('#st-detail-body [data-st-items] > div')].filter(d => getComputedStyle(d).display !== 'none').length);
    ok(await vis() === 8, W + ': فاتورة النقل: شريط البحث فوق البنود الـ٨');
    ok(await pg.evaluate(() => document.activeElement === null || !document.activeElement.matches('.gis input')), W + ': بلا تركيز تلقائي (المسحة بتضلّ لنوافذها)');
    await pg.fill('#st-detail-body .gis input', '700d'); await pg.waitForTimeout(300); ok(await vis() === 2, W + ': «700d» ⇒ السطرين');
    await pg.fill('#st-detail-body .gis input', 'بطاريه'); await pg.waitForTimeout(300); ok(await vis() === 1, W + ': «بطاريه» = «بطارية»');
    await pg.fill('#st-detail-body .gis input', ''); await pg.waitForTimeout(300);
    const chips = await pg.evaluate(() => [...document.querySelectorAll('#st-detail-body [data-gis-c]')].map(b => b.dataset.gisC + ':' + b.textContent.replace(/\D/g, '')).join());
    ok(/dup:2/.test(chips) && /bc:1/.test(chips), W + ': «شو ناقصها»: مكرّر 2 · بلا باركود 1 — ' + chips);
    ok(await pg.evaluate(() => !document.querySelector('#st-detail-body .gis').textContent.includes('$')), W + ': بلا مبالغ بالشريط (فاتورة النقل)');
    ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), W + ': بلا زحلقة عرضية');
    await pg.evaluate(() => closeModal('st-detail-modal'));
    // قائمة فواتير النقل
    await pg.evaluate(async () => { switchAppMode('transfer'); await loadStockTransfers(); }); await pg.waitForSelector('#st-list-q');
    const cards = () => pg.evaluate(() => document.querySelectorAll('#transfer-panel-list [data-st-view]').length);
    ok(await cards() >= 2, W + ': كلّ فاتورة بزرّ «عرض الفاتورة»');
    await pg.fill('#st-list-q', '٩٠٢'); await pg.waitForTimeout(400); ok(await cards() === 1 && await pg.evaluate(() => /TRF-00902/.test(document.getElementById('transfer-panel-list').textContent)), W + ': بحث برقم الفاتورة بأرقام عربية');
    await pg.fill('#st-list-q', 'سامر'); await pg.waitForTimeout(400); ok(await cards() === 1, W + ': بحث بمين عملها');
    await pg.fill('#st-list-q', 'zzz'); await pg.waitForTimeout(400); ok(/ما في فاتورة نقل/.test(await pg.evaluate(() => document.getElementById('transfer-panel-list').textContent)), W + ': ما في نتيجة ⇐ رسالة');
    await pg.fill('#st-list-q', 'سامر'); await pg.waitForTimeout(400); await pg.click('#transfer-panel-list [data-st-view]');
    await pg.waitForFunction(() => getComputedStyle(document.getElementById('st-detail-modal')).display === 'flex' && /TRF-00901/.test(document.getElementById('st-detail-body').textContent), null, { timeout: 9000 });
    ok(true, W + ': «عرض الفاتورة» بيفتحها');
    const js = o.errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)); ok(!js.length, W + ': بلا أخطاء ' + js.slice(0, 1)); await o.browser.close();
  }
  // إدارة نقطة البيع: تفاصيل فاتورة المبيع
  { const [I] = await H.call('/rest/v1/invoices', [{ inv_number: 'S-9101', customer_name: 'أحمد سالم', total: 500, branch_key: 'haleb', branch_name: 'حلب', payment_status: 'paid', created_at: new Date().toISOString() }]);
    await H.call('/rest/v1/invoice_items', P.slice(0, 6).map((p, i) => ({ invoice_id: I.id, product_id: p.id, product_name: p.name, qty: 1, unit_price: 50 + i, actual_price: 50 + i, total: 50 + i })));
    const o = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6000 }), pg = o.pg;
    await pg.evaluate(id => openInvoiceDetail(id), I.id); await pg.waitForSelector('#modal-body .gis input', { timeout: 9000 });
    const vis = () => pg.evaluate(() => [...document.querySelectorAll('#modal-body [data-adm-inv-items] .item-row')].filter(d => getComputedStyle(d).display !== 'none').length);
    ok(await vis() === 6, 'الإدارة: شريط البحث فوق بنود فاتورة المبيع');
    await pg.fill('#modal-body .gis input', 'شاحن'); await pg.waitForTimeout(300); ok(await vis() === 1 && /طلع 1 من 6/.test(await pg.evaluate(() => document.querySelector('#modal-body .gis-s').textContent)), 'الإدارة: «شاحن» ⇒ سطر واحد');
    const js = o.errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)); ok(!js.length, 'الإدارة: بلا أخطاء ' + js.slice(0, 1)); await o.browser.close(); }
  // المنتجات: «📜 فواتير هالمنتج»
  const o = await H.open('المنتجات.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 4000 }), pg = o.pg;
  await pg.waitForSelector('#grid .card, #grid [data-id], #grid > *:not(.empty)', { timeout: 9000 }).catch(() => {});
  const opened = await pg.evaluate(() => { const c = document.querySelector('#grid [data-id], #grid .card, #grid > div:not(.empty)'); if (c) c.click(); return !!c; });
  if (opened) await pg.waitForSelector('[data-invnet-open]', { timeout: 6000 }).catch(() => {});
  ok(await pg.evaluate(() => !!document.querySelector('[data-invnet-open]')) && await pg.evaluate(() => typeof GMTInvNet === 'object'), 'المنتجات: زرّ «📜 فواتير هالمنتج» بنافذة المنتج');
  await pg.click('[data-invnet-open]'); await pg.waitForSelector('[data-gmt-modal="invnet"] .gin-l', { timeout: 6000 });
  await pg.waitForFunction(() => !/جارٍ التحميل/.test(document.querySelector('.gin-l').textContent), null, { timeout: 9000 });
  ok(await pg.evaluate(() => /فاتورة|ولا فاتورة|ما قدرت/.test(document.querySelector('.gin').textContent)), 'المنتجات: النافذة فتحت وخلص تحميلها: ' + (await pg.evaluate(() => document.querySelector('.gin-sum').textContent || document.querySelector('.gin-l').textContent)).slice(0, 60));
  const js = o.errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)); ok(!js.length, 'المنتجات: بلا أخطاء ' + js.slice(0, 1)); await o.browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 600)); process.exit(2); });
