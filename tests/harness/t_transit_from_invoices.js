// (TASK-A0595 · seq A1154 · A1168 · د١) «بالطريق» = فواتير الشراء غير الواصلة فقط — العمود مشتقّ بالقاعدة (مشغّل مُحاكى بالقاعدة الوهمية)
// ① ترحيل جزئي من فاتورة صين: الوجهة +3 · العبور ينزل وحده إلى 2 · لا «فشل» رغم أنّ الصفحة لم تكتب العبور
// ② ترحيل الباقي ⇒ الفاتورة «واصلة» · العبور 0 · الوجهة 5
// ③ كتابة يدويّة على العبور تُستبدل بقيمة الفواتير
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/__opts', { transit_trigger: true });
  await H.call('/rest/v1/products', [{ name: 'فلاش عبور', barcode: 'TR-1', price: 50, haleb: 0, china: 99 }]);
  const D0 = await H.call('/__dump', undefined, 'GET'); const P = (D0.products || []).find(x => x.barcode === 'TR-1');
  ok(P.china === 0, '③ منتج جديد بعبور 99 بلا فاتورة ⇒ 0: ' + P.china);
  await H.call('/rest/v1/import_log', [{ inv_number: 'CN-TR-1', inv_type: 'china', status: 'transit', source_branch: 'china', dest_branch: 'haleb', transfer_moved: {},
    items_snapshot: [{ id: P.id, name: 'فلاش عبور', barcode: 'TR-1', qty: 5, unit_price: 10 }], created_at: '2026-11-20T00:00:00Z' }]);
  const prod = async () => ((await H.call('/__dump', undefined, 'GET')).products || []).find(x => x.barcode === 'TR-1');
  ok((await prod()).china === 5, 'فاتورة صين مفتوحة بـ5 ⇒ العبور 5');
  const { browser, pg } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1200, mobile: false, wait: 5000 });
  await pg.waitForFunction(() => typeof executeArrival === 'function' && Array.isArray(ships) && ships.length, null, { timeout: 15000 });
  const r1 = await pg.evaluate(async (pid) => { const s = ships.find(x => x.inv_number === 'CN-TR-1'); window.__alerts = []; window.alert = m => window.__alerts.push(m);
    await executeArrival(s, 'china', [{ pid: String(pid), mv: 3, dest: 'haleb' }]); return { a: window.__alerts.slice() }; }, P.id);
  await pg.waitForTimeout(500);
  let p1 = await prod(); const inv1 = ((await H.call('/__dump', undefined, 'GET')).import_log || []).find(x => x.inv_number === 'CN-TR-1');
  ok(p1.haleb === 3 && p1.china === 2, '① ترحيل جزئي: حلب ' + p1.haleb + ' · العبور ' + p1.china);
  ok(inv1.status === 'transit' && Number((inv1.transfer_moved || {})[P.id]) === 3, '① الفاتورة باقية مفتوحة ومسجَّل المرحَّل 3');
  ok(!r1.a.some(m => /لم تُحفظ|فشل|تعذّر/.test(m)), '① بلا تنبيه فشل: ' + JSON.stringify(r1.a).slice(0, 120));
  await pg.evaluate(async (pid) => { const s = ships.find(x => x.inv_number === 'CN-TR-1'); await executeArrival(s, 'china', [{ pid: String(pid), mv: 2, dest: 'haleb' }]); }, P.id);
  await pg.waitForTimeout(500);
  const p2 = await prod(); const inv2 = ((await H.call('/__dump', undefined, 'GET')).import_log || []).find(x => x.inv_number === 'CN-TR-1');
  ok(p2.haleb === 5 && p2.china === 0 && inv2.status === 'arrived', '② الباقي: حلب ' + p2.haleb + ' · العبور ' + p2.china + ' · ' + inv2.status);
  await H.call('/rest/v1/products?id=eq.' + P.id, { china: 40 }, 'PATCH');
  ok((await prod()).china === 0, '③ كتابة يدويّة على العبور تُستبدل بقيمة الفواتير (0)');
  await browser.close();
  await H.call('/__opts', { transit_trigger: false });
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
