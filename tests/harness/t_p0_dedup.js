// (الخطّة الماليّة الموحّدة P0-أ · seq A1371–A1372) اختبار القبول ١٢: «إعادة إرسال دفعة تقنياً لا تنشئ حركة مكررة» + النسخ الاحتياطي
//  ① دفعة مورّد: الردّ ضاع بعد ما انسجّلت ⇐ صفّ واحد والنتيجة نجاح (مو «تعذّر» يخلّيك تعيد فتنسجّل مرّتين)
//  ② ضغطتين بنفس اللحظة على نفس الفاتورة ⇐ وحدة بس بتنسجّل
//  ③ «من جيبي» بنفس المرجع مرّتين ⇐ ضخّ واحد
//  ④ الجداول الماليّة كلّها داخلة بالنسخ الاحتياطي (الصفحة + التلقائي)
const H = require('./h.js'), fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const get = async (t, q) => (await fetch(H.M + '/rest/v1/' + t + '?' + q)).json();
(async () => {
  const ROOT = path.join(__dirname, '../..');
  const FIN = ['gmt_po_payments', 'gmt_fin_moves', 'gmt_debt_events', 'gmt_manual_debts', 'gmt_assets', 'gmt_fiscal_years', 'gmt_suppliers', 'import_log', 'invoice_commissions', 'gmt_shipments'];
  const bk = fs.readFileSync(path.join(ROOT, 'backup.html'), 'utf8'), ab = fs.readFileSync(path.join(ROOT, 'gmt-autobackup.js'), 'utf8');
  const missB = FIN.filter(t => !bk.includes("'" + t + "'")), missA = FIN.filter(t => !ab.includes("'" + t + "'"));
  ok(!missB.length && !missA.length, '④ كلّ جداول المال بالنسخ الاحتياطي: ' + JSON.stringify({ backup: missB, auto: missA }));

  await H.seed();
  await H.call('/__opts', { pk_unique: ['gmt_po_payments', 'gmt_fin_moves'] });
  const [I] = await H.call('/rest/v1/import_log', [{ inv_number: 'IMP-DEDUP-1', inv_type: 'china', supplier: 'مورد التكرار', inv_date: '2026-11-01', status: 'transit', total_amount: 100, cash_payment: 0, items_snapshot: [{ qty: 1 }] }]);
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 7000 });
  await pg.waitForFunction(() => !!(window.GMTPoPay && GMTPoPay.add), null, { timeout: 10000 });

  /* ① الردّ ضاع */
  await H.call('/__opts', { drop_reply: ['gmt_po_payments'] });
  const r1 = await pg.evaluate(async id => { const p = (await (await fetch(GMT_DB.MAIN.url + '/rest/v1/import_log?id=eq.' + id, { headers: { apikey: GMT_DB.MAIN.key } })).json())[0];
    try { const s = await GMTPoPay.add(p, { amount: 40, currency: 'USD', note: 'ردّ ضايع' }); return { ok: true, s }; } catch (e) { return { ok: false, e: e.message }; } }, I.id);
  let pays = (await get('gmt_po_payments', 'purchase_id=eq.' + I.id)).filter(x => !x.voided && x.kind !== 'opening');
  ok(r1.ok && pays.length === 1 && Number(pays[0].usd) === 40, '① الردّ ضاع ⇐ دفعة وحدة ونجاح (مو خطأ يخلّيك تعيدها): ' + JSON.stringify({ r1, n: pays.length }));

  /* ② ضغطتين بنفس اللحظة */
  const r2 = await pg.evaluate(async id => { const p = (await (await fetch(GMT_DB.MAIN.url + '/rest/v1/import_log?id=eq.' + id, { headers: { apikey: GMT_DB.MAIN.key } })).json())[0];
    const one = () => GMTPoPay.add(p, { amount: 10, currency: 'USD', note: 'ضغطتين' }).then(() => 'ok', e => 'err:' + e.message);
    return Promise.all([one(), one()]); }, I.id);
  pays = (await get('gmt_po_payments', 'purchase_id=eq.' + I.id)).filter(x => !x.voided && x.note === 'ضغطتين');
  ok(pays.length === 1 && r2.filter(x => x === 'ok').length === 1 && /عم تنسجّل هلّق/.test(r2.find(x => x !== 'ok') || ''), '② ضغطتين بنفس اللحظة ⇐ وحدة بس + التانية بتقلّك ليش: ' + JSON.stringify({ r2, n: pays.length }));

  /* ③ ضخّ بنفس المرجع مرّتين */
  const r3 = await pg.evaluate(async () => { const a = await GMTPoPay.srcApply('owner', '', 25, '2026-12-06', 'اختبار', 'po_pay:dedup-test'); const b = await GMTPoPay.srcApply('owner', '', 25, '2026-12-06', 'اختبار', 'po_pay:dedup-test');
    return { a: !!(a && a[0]), bDup: !!(b && b[0] && b[0].dup) }; });
  const fm = (await get('gmt_fin_moves', 'ref=eq.po_pay:dedup-test')).filter(x => !x.voided);
  ok(fm.length === 1 && r3.a && r3.bDup, '③ «من جيبي» بنفس المرجع مرّتين ⇐ ضخّ واحد: ' + JSON.stringify(Object.assign(r3, { n: fm.length })));

  const real = errs.filter(e => !/favicon|404|400|406|409|503|Failed to load|Failed to fetch|net::ERR/.test(e));
  ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
