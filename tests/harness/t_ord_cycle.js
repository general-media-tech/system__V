// (seq A1221 · دورة الأوردرات ORD) «خلي كلش موجود وبسجل ما بيصير ينقص» + F01 · F02 · F05 — اختبار الدورة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/__opts', { reject_cols: [], rls_block: [] });
  const old = new Date(Date.now() - 3 * 86400000).toISOString(), recent = new Date(Date.now() - 3600000).toISOString();
  const base = { phone: '0933000031', product: 'كاميرا', qty: 1, price: 100, branch: 'حلب', address: 'حمص', shipping_company: 'مسارات', return_info: null, carrier_live: null };
  const rows = await H.call('/rest/v1/gmt_orders', [
    { ...base, name: 'راكد', status: 'shipped', tracking_number: '7001', shipped_at: old, carrier_live: { cls: 'road', changed_at: old, status: 'بالطريق' } },
    { ...base, name: 'ماشي', status: 'shipped', tracking_number: '7002', shipped_at: recent, carrier_live: { cls: 'road', changed_at: recent, status: 'بالطريق' } },
    { ...base, name: 'عليه مرتجع', status: 'shipped', tracking_number: '7003', shipped_at: recent, price: 40, return_info: { stage: 'transit', at: recent } },
    { ...base, name: 'مكتمل', status: 'completed', tracking_number: '7004', shipped_at: recent },
  ]);
  const idOf = n => (rows.find(r => r.name === n) || {}).id;
  const STALE = idOf('راكد'), RET = idOf('عليه مرتجع'), DONE = idOf('مكتمل');
  const { browser, pg, errs } = await H.open('orders.html', { w: 390, mobile: true, h: 900, wait: 4500, init: H.ADMIN_INIT });

  // ① ما في شي بينحذف بالجملة · المحذوف إله رابط
  const ui = await pg.evaluate((id) => ({
    trash: (document.querySelector('[data-orders-trash]') || {}).getAttribute && document.querySelector('[data-orders-trash]').getAttribute('href'),
    bulk: !!document.querySelector('[onclick="executeExport(true)"]'),
    doneLbl: !!document.querySelector('#card-' + id + ' [data-done-label]'),
    archive: /أرشفة نهائية/.test((document.getElementById('card-' + id) || {}).innerText || ''),
  }), DONE);
  ok(/سلة_المحذوفات\.html\?tbl=gmt_orders/.test(ui.trash || ''), 'رابط «🗑️ الأوردرات المحذوفة» بيفتح السلّة على الأوردرات: ' + ui.trash);
  ok(!ui.bulk, 'ما في «تصدير + حذف المكتملة»');
  ok(ui.doneLbl && !ui.archive, 'المكتمل: «✅ مكتمل ومحصَّل» بدل «🗂 أرشفة نهائية» (كانت بتحذف)');
  const before = (await H.call('/__dump', undefined, 'GET')).gmt_orders.length;
  await pg.evaluate(() => executeExport(true)); await pg.waitForTimeout(600);
  ok((await H.call('/__dump', undefined, 'GET')).gmt_orders.length === before, 'حتى لو انطلب «حذف المكتملة» من الكود ⇐ ما بينحذف شي');

  // ② F02: رقم ما تحرّك ٤٨ ساعة ⇐ بالمتابعة
  const late = await pg.evaluate(() => (document.getElementById('late-list') || {}).innerText || '');
  ok(/راكد/.test(late) && /ما تحرّك من ٤٨ ساعة/.test(late) && !/ماشي/.test(late), 'التتبّع الراكد ٤٨ ساعة بيطلع بالمتابعة (والماشي لا)');

  // ③ F01: المرتجع القائم برّا مبلغ «بالطريق» بالشهر
  const m = await pg.evaluate((rid) => {
    const mk = o => { const d = new Date(o.created_at); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
    const R = orders.find(o => o.id == rid), key = mk(R), row = buildMonthlyReport().find(x => x.key === key);
    const same = orders.filter(o => mk(o) === key && o.status === 'shipped');
    return { got: row && row.shippedAmt, want: same.filter(o => !returnActive(o)).reduce((s, o) => s + orderDue(o), 0), withRet: same.reduce((s, o) => s + orderDue(o), 0) };
  }, RET);
  ok(m.got === m.want && m.want < m.withRet, 'الملخّص الشهري: «بالطريق» بلا المرتجع القائم: ' + JSON.stringify(m));

  // ④ F05: الحفظ وهو شغّال ⇐ ما بيعمل أوردر تاني
  const n0 = (await H.call('/__dump', undefined, 'GET')).gmt_orders.length;
  await pg.evaluate(() => { window.__ordAdding = true; document.getElementById('formAdd').dispatchEvent(new Event('submit', { cancelable: true })); });
  await pg.waitForTimeout(500);
  ok((await H.call('/__dump', undefined, 'GET')).gmt_orders.length === n0, 'نقرة تانية والحفظ شغّال ⇐ ولا أوردر زيادة');
  await pg.evaluate(() => { window.__ordAdding = false; });

  // ⑤ F02: تبديل رقم التتبّع ⇐ التتبّع القديم بينمسح + سطر بالسجلّ من/إلى
  await pg.evaluate(id => openEditModal(id), STALE); await pg.waitForTimeout(500);
  await pg.evaluate(() => { document.getElementById('edit-tracking').value = '7999'; document.getElementById('saveEditBtn').click(); });
  await pg.waitForTimeout(1800);
  await pg.evaluate(() => { const o = [...document.querySelectorAll('.gmtask-ov')].find(x => /نرجع نبلّغ/.test(x.innerText)); if (o) [...o.querySelectorAll('button')].find(b => b.textContent.trim() === 'لا').click(); });
  await pg.waitForTimeout(800);
  const d = await H.call('/__dump', undefined, 'GET'), so = d.gmt_orders.find(o => o.id == STALE);
  ok(so && so.tracking_number === '7999' && !so.carrier_live, 'الرقم الجديد انحفظ والتتبّع القديم انمسح (البوت بيفحص الجديد): ' + JSON.stringify(so && so.carrier_live));
  const au = (d.gmt_audit || []).find(a => a.action === 'tracking_fix');
  ok(au && au.old_value === '7001' && au.new_value === '7999', 'السجلّ: tracking_fix من 7001 إلى 7999 ' + JSON.stringify(au && { o: au.old_value, n: au.new_value }));

  // ⑥ ORD-B2: ملفّ الشركة (شركات المكاتب) + سطر المال على البطاقة
  const b2 = await pg.evaluate(() => ({ cos: transferCos(), chip: (() => { const o = { id: 1, status: 'shipped', price: 100, notes: 'أجور شحن مضافة على التحصيل: $5', shipping_company: 'مسارات' }; return carrierChipHTML(o); })() }));
  ok(b2.cos.indexOf('بابل') !== -1 && b2.cos.indexOf('المفتي') !== -1 && b2.cos.indexOf('شوفير') === -1, 'شركات الفرع المُرسِل من دليل المكاتب (بابل صارت فيها): ' + b2.cos.join('·'));
  ok(/منها زيادة \$5 \(احتياط مرتجعات\)/.test(b2.chip), 'بطاقة الأوردر: «💵 الحوالة … · منها زيادة $5 (احتياط مرتجعات)» — seq A1224');

  const real = errs.filter(e => !/Failed to load resource/.test(e)); ok(!real.length, 'لا أخطاء JS: ' + JSON.stringify(real.slice(0, 3)));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
