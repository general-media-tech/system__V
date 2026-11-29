// (F0 · seq A1171) «اخر فاتوره اوروبيه مدفوعه كلها … عم تطلع جزئية»: الدفتر ما بيكتب «تخفيض» بصمت من حفظ فاتورة
// ① cash_payment نزل ⇒ syncPurchase يرجع blocked ولا يكتب شي ② مع allowReduce (إلغاء دفعة صريح) ⇒ بيكتب ③ الزيادة بتنكتب عادي
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg } = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 1200, mobile: false, wait: 4000 });
  await pg.waitForFunction(() => !!window.GMTLedger && typeof sb === 'function', null, { timeout: 15000 });
  const r = await pg.evaluate(async () => {
    const api = { sb: (m, p, b, h) => sb(m, p, b, h) };
    const p = { id: 7701, inv_number: 'EU-T1', inv_type: 'germany', status: 'arrived', supplier: 'EU', total_amount: 1000, cash_payment: 1000, items_snapshot: [] };
    const a = await GMTLedger.syncPurchase(api, p, { payer: 'اختبار' });
    const b = await GMTLedger.syncPurchase(api, Object.assign({}, p, { cash_payment: 300 }), { payer: 'اختبار' });
    const rows1 = await sb('GET', '/rest/v1/gmt_expenses?note=like.*%5BPO:7701:*&select=amount');
    const c = await GMTLedger.syncPurchase(api, Object.assign({}, p, { cash_payment: 300 }), { payer: 'اختبار', allowReduce: true });
    const rows2 = await sb('GET', '/rest/v1/gmt_expenses?note=like.*%5BPO:7701:*&select=amount');
    const sum = rs => (rs || []).reduce((s, x) => s + Number(x.amount), 0);
    return { a: a.posted.length, bBlocked: !!(b.blocked && b.blocked.length), bPosted: b.posted.length, s1: sum(rows1), cPosted: c.posted.length, s2: sum(rows2) };
  });
  ok(r.a === 1 && r.s1 === 1000, '③ الدفعة الأولى بتنكتب (1000)');
  ok(r.bBlocked && r.bPosted === 0 && r.s1 === 1000, '① نزول المدفوع ⇒ محجوب · الدفتر باقي 1000');
  ok(r.cPosted === 1 && r.s2 === 300, '② مع السماح الصريح ⇒ تخفيض −700 ⇒ 300');
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
