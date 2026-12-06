// (الخطّة الماليّة الموحّدة P0-أ · seq A1377) اختبار القبول «النسخ والاستعادة»: نسخ ⇐ القاعدة انمسحت ⇐ «♻️ استعادة كلّ الجداول»
//  ① كلّ صفّ رجع متل ما كان بالضبط (دفعات المورّدين · الضخّ · الديون وسجلّها · العمولات · المصاريف · المشتريات · الشحنات)
//  ② المجاميع الماليّة بالقاعدة = النسخة ⇐ «✅ … كلّ المجاميع مطابقة»
//  ③ دفعة ضاعت بصمت ⇐ بيطلع «ناقص» صريح (مو ✅)   ④ مبلغ تغيّر بالطريق ⇐ «المجاميع» بيطلع الفرق
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const dump = () => H.call('/__dump', undefined, 'GET');
const FIN = { gmt_po_payments: 'purchase_id', gmt_fin_moves: 'ref', gmt_manual_debts: 'person_name', gmt_debt_events: 'debt_id', invoice_commissions: 'invoice_id', gmt_expenses: 'title', import_log: 'inv_number', gmt_shipments: 'ref_type' };
const norm = rows => JSON.stringify((rows || []).map(r => JSON.stringify(Object.keys(r).sort().reduce((o, k) => (o[k] = r[k], o), {}))).sort());
async function seedFin() {
  await H.seed();
  await H.call('/rest/v1/import_log', [{ id: 501, inv_number: 'IMP-RS-1', inv_type: 'china', supplier: 'مورد', status: 'transit', total_amount: 1234.56, cash_payment: 200 }]);
  await H.call('/rest/v1/gmt_po_payments', Array.from({ length: 230 }, (_, i) => ({ id: 'p0000000-0000-4000-8000-' + String(i).padStart(12, '0'), purchase_id: 501, usd: 1 + i / 100, amount: 1 + i / 100, currency: 'USD', kind: i ? 'partial' : 'opening', voided: false })));
  await H.call('/rest/v1/gmt_fin_moves', [{ id: 'f0000000-0000-4000-8000-000000000001', kind: 'owner_in', amount: 300, ref: 'po_pay:x1', voided: false }, { id: 'f0000000-0000-4000-8000-000000000002', kind: 'owner_out', amount: -45.5, ref: null, voided: false }]);
  await H.call('/rest/v1/gmt_manual_debts', [{ id: 801, person_name: 'دين أ', amount: 150, direction: 'owed_to_us' }, { id: 802, person_name: 'دين ب', amount: 75.25, direction: 'we_owe' }]);
  await H.call('/rest/v1/gmt_debt_events', [{ id: 'e0000000-0000-4000-8000-000000000001', debt_id: 801, kind: 'payment', amount: 50 }]);
  await H.call('/rest/v1/invoice_commissions', [{ id: 'c0000000-0000-4000-8000-000000000001', invoice_id: 'i1', amount: 20, origin_key: 'sale:i1:0' }, { id: 'c0000000-0000-4000-8000-000000000002', invoice_id: 'i1', amount: -10, origin_key: 'refund:i1:20.00' }]);
  await H.call('/rest/v1/gmt_expenses', [{ id: 901, title: 'إيجار', amount: 250, currency: 'usd', approved: true, voided: false }]);
  await H.call('/rest/v1/gmt_shipments', [{ id: 's0000000-0000-4000-8000-000000000001', ref_type: 'inbound', sender_name: 'مرسل', fee_usd: 7, voided: false }]);
}
(async () => {
  await seedFin();
  const before = await dump();
  const { browser, pg, errs } = await H.open('backup.html', { w: 1366, h: 900, mobile: false, wait: 3000 });
  await pg.evaluate(() => { window.__alerts = []; window.alert = m => window.__alerts.push(String(m)); GMTAsk.confirm = async () => true; });
  /* النسخ: نفس fetchTable اللي بيبني ملفّ ZIP */
  const n = await pg.evaluate(async () => { const bag = {}; for (const t of DBS.main.tables) { try { bag[t] = await fetchTable(DBS.main, t); } catch (e) { bag[t] = { __error: e.message }; } }
    window.__bag = bag; restoreData = { 'main_x.json': bag }; return Object.values(bag).filter(Array.isArray).reduce((t, r) => t + r.length, 0); });
  /* الكارثة: القاعدة انمسحت */
  await H.call('/__reset', {});
  await pg.evaluate(() => doRestoreAll('main', 'main_x.json'));
  const after = await dump();
  const r = await pg.evaluate(() => ({ a: window.__alerts.slice(-1)[0] || '', rep: lastRestoreAll }));
  const diff = Object.keys(FIN).filter(t => norm(before[t]) !== norm(after[t]));
  ok(n >= 240 && !diff.length, '① كلّ الصفوف الماليّة رجعت متل ما كانت بالضبط (' + n + ' سجل): ' + JSON.stringify(diff));
  ok(r.rep && r.rep.bad === 0 && /✅ رجعت كلّ الجداول/.test(r.a) && /المجاميع الماليّة مطابقة/.test(r.a), '② ✅ + المجاميع مطابقة: ' + r.a.slice(0, 90));
  const btn = await pg.evaluate(() => { const el = document.getElementById('restore-body'); el.innerHTML = ''; return typeof doRestoreAll === 'function'; });
  ok(btn, 'زرّ «استعادة كلّ الجداول» موجود (الدالّة)');

  /* ③ دفعة ضاعت بصمت (الردّ نجح والقاعدة ما حفظت) */
  await H.call('/__reset', {});
  let k = 0;
  await pg.route('**/rest/v1/gmt_po_payments?on_conflict=*', async route => { if (route.request().method() === 'POST' && ++k === 2) return route.fulfill({ status: 201, body: '' }); return route.fallback(); });
  await pg.evaluate(() => doRestoreAll('main', 'main_x.json'));
  let r3 = await pg.evaluate(() => ({ a: window.__alerts.slice(-1)[0] || '', rep: lastRestoreAll }));
  const pp = (r3.rep && r3.rep.report || []).find(x => x.table === 'gmt_po_payments') || {};
  ok(r3.rep.bad >= 1 && pp.missing === 30 && /⚠️/.test(r3.a) && /gmt_po_payments/.test(r3.a), '③ دفعة ضاعت ⇐ «ناقص 30» صريح (مو ✅): ' + JSON.stringify(pp));
  await pg.unroute('**/rest/v1/gmt_po_payments?on_conflict=*');

  /* ④ مبلغ تغيّر بالطريق ⇐ المجاميع بتكشفه */
  await H.call('/__reset', {});
  await pg.route('**/rest/v1/gmt_fin_moves?on_conflict=*', async route => { if (route.request().method() !== 'POST') return route.fallback(); const b = JSON.parse(route.request().postData() || '[]'); if (Array.isArray(b) && b[0]) b[0].amount = 30;
    await H.call('/rest/v1/gmt_fin_moves', b); return route.fulfill({ status: 201, body: '' }); });
  await pg.evaluate(() => doRestoreAll('main', 'main_x.json'));
  const r4 = await pg.evaluate(() => ({ a: window.__alerts.slice(-1)[0] || '', rep: lastRestoreAll }));
  const fm = (r4.rep && r4.rep.report || []).find(x => x.table === 'gmt_fin_moves') || {};
  ok(/amount: بالنسخة 254\.5 · بالقاعدة -15\.5/.test(fm.sums || '') && /⚠️/.test(r4.a), '④ مبلغ تغيّر ⇐ المجاميع بتطلع الفرق: ' + (fm.sums || ''));

  const real = errs.filter(e => !/favicon|404|400|406|409|503|Failed to load|Failed to fetch|net::ERR/.test(e));
  ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
