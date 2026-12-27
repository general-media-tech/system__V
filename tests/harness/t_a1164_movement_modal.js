// (seq A1164 · A1165) ① «حركة المنتج»: بند شراء مربوط بمنتجٍ آخر يحمل باركود هذا المنتج لا يُنسب له · رقم فاتورة النقل TRF بدل المعرّف · التسوية بإشارتها
// ② نموذج GMTAsk.form طويل على شاشة موبايل: زرّ الحفظ ظاهر داخل الشاشة والنافذة قابلة للتمرير
// (معرّفات فواتير النقل UUID كالقاعدة الحيّة — الـmock يعطي أرقاماً والمكوّن يبحث بـUUID/TRF فقط)
// (نُقل الاختبار لمكوّن gmt-prodmoves.js — نافذة #movement-modal الجديدة: [data-pm-list] بدل #movement-body · التسوية «جرد/تسوية» بإشارة −)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/products', [{ name: 'منتج صيني لم يُشترَ', barcode: 'MV-U', price: 19, haleb: 0 }, { name: 'طقم مدى', barcode: 'MV-A', price: 24, haleb: 7 }]);
  const D0 = await H.call('/__dump', undefined, 'GET'); const prod = b => (D0.products || []).find(x => x.barcode === b);
  const U = prod('MV-U'), A = prod('MV-A');
  await H.call('/rest/v1/import_log', [{ inv_number: 'PO-MV-1', supplier: 'مدى', status: 'arrived', created_at: '2026-06-29T12:00:00Z',
    items_snapshot: [{ id: String(A.id), name: 'طقم مدى', barcode: 'MV-U', qty: 6 }] }]);
  await H.call('/rest/v1/branch_stock_transfers', [{ id: 'aaaaaaaa-0000-4000-8000-0000000000a1', transfer_number: 'TRF-MV1', from_branch: 'rebuild', to_branch: 'haleb', from_branch_name: 'تعديل سيادي', to_branch_name: 'حلب', status: 'received' },
    { id: 'aaaaaaaa-0000-4000-8000-0000000000a2', transfer_number: 'TRF-MV2', from_branch: 'haleb', to_branch: 'rebuild', from_branch_name: 'حلب', to_branch_name: 'تعديل سيادي', status: 'received' }]);
  const D1 = await H.call('/__dump', undefined, 'GET'); const tid = n => (D1.branch_stock_transfers || []).find(x => x.transfer_number === n).id;
  await H.call('/rest/v1/stock_transfer_items', [{ transfer_id: tid('TRF-MV1'), product_id: String(U.id), qty: 4 }, { transfer_id: tid('TRF-MV2'), product_id: String(U.id), qty: 4 }]);
  const { browser, pg } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 390, mobile: true, wait: 5000 });
  await pg.waitForFunction(() => typeof window.openProductMovement === 'function', null, { timeout: 15000 });
  await pg.evaluate((id) => openProductMovement(id, 'MV-U'), String(U.id));
  const body = () => ((document.querySelector('#movement-modal [data-pm-list]') || {}).textContent || '');
  await pg.waitForFunction(() => { const l = document.querySelector('#movement-modal [data-pm-list]'); return l && !/جارٍ تجميع/.test(l.textContent); }, null, { timeout: 10000 });
  const t = await pg.evaluate(body);
  ok(!/PO-MV-1/.test(t), '① شراء مربوط بمنتجٍ آخر (يحمل الباركود نفسه) لا يظهر بحركة هذا المنتج');
  ok(/TRF-MV1/.test(t) && /TRF-MV2/.test(t) && !/[0-9a-f]{8}-[0-9a-f]{4}-/.test(t), '① رقم فاتورة النقل (TRF-…) بدل المعرّف الطويل');
  ok(/\+4/.test(t) && /[−-]4/.test(t) && /تسوية/.test(t), '① التسوية: من التسوية +4 · إلى التسوية −4');
  await pg.evaluate((id) => { GMTProdMoves.close(); openProductMovement(id, 'MV-A'); }, String(A.id));
  await pg.waitForFunction(() => /PO-MV-1/.test(((document.querySelector('#movement-modal [data-pm-list]') || {}).textContent || '')), null, { timeout: 10000 }).catch(() => {});
  ok(/شراء .*\d+\/\d+\/\d{4}|PO-MV-1/.test(await pg.evaluate(body)), '① الشراء يظهر للمنتج المربوط فعلاً (بالمعرّف)');
  await pg.setViewportSize({ width: 390, height: 640 });
  await pg.evaluate(() => { window.__f = GMTAsk.form('كمّيات الفروع', { title: 'تعديل', okText: 'حفظ', fields: Array.from({ length: 10 }, (_, i) => ({ k: 'b' + i, label: 'فرع ' + i, value: '0' })).concat([{ k: 'r', label: 'السبب' }]) }); });
  await pg.waitForSelector('.gmtask-ft .gmtask-b.pri', { timeout: 5000 });
  await pg.waitForTimeout(400);
  const g = await pg.evaluate(() => { const b = document.querySelector('.gmtask-ft .gmtask-b.pri').getBoundingClientRect(), bx = document.querySelector('.gmtask-bx');
    return { bot: b.bottom, top: b.top, vh: innerHeight, scroll: bx.scrollHeight > bx.clientHeight, ov: getComputedStyle(bx).overflowY }; });
  ok(g.top >= 0 && g.bot <= g.vh, '② زرّ الحفظ ظاهر داخل الشاشة (' + Math.round(g.top) + '–' + Math.round(g.bot) + ' من ' + g.vh + ')');
  ok(g.scroll && g.ov === 'auto', '② النموذج الطويل قابل للتمرير');
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
