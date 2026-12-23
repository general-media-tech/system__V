// PUR-F51 «تغيّر أسعار الشراء … اشتريت أكثر من قطعة بأسعار متفاوتة» + PUR-F53 «لما بدي اضيف منتج يدويا … يعرض لي منتجات اختارها» (المالك seq 2337)
const H = require('./h.js'); require('../../gmt-buytrend.js'); const T = globalThis.GMTBuyTrend;
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  /* حساب صافٍ */
  const inv = (id, no, d, its, x) => Object.assign({ id, inv_number: no, inv_date: d, status: 'arrived', items_snapshot: its }, x || {});
  const P = [inv(1, 'EU-A', '2026-11-22', [{ id: 'f', qty: 1, unit_price: 76 }]),
    inv(2, 'EU-B', '2026-12-04', [{ id: 'f', qty: 5, unit_price: 41.4 }, { id: 'f', qty: 1, unit_price: 44.08 }, { id: 'f', qty: 1, unit_price: 38.87 }, { id: 'z', qty: 1, unit_price: 9 }]),
    inv(3, 'EU-C', '2026-12-09', [{ id: 'f', qty: 1, unit_price: 1 }], { status: 'cancelled' }), inv(4, 'ST-1', '2026-12-10', [{ id: 'f', qty: 1, unit_price: 2 }], { supplier: 'تسوية جرد' }),
    inv(5, 'EU-D', '2026-12-11', [{ id: 'f', qty: 1, unit_price: 0 }])];
  const t = T.calc(T.fromPurchases('f', P));
  ok(t.last === 41.42 && t.lastInv === 'EU-B' && t.lastMixed, 'آخر شراء = وسطي قطع نفس الفاتورة 41.42 (' + t.last + ')');
  ok(t.low === 38.87 && t.high === 76, 'أوطى 38.87 · أعلى 76 — كلّ سعر أصلي محفوظ'); ok(t.prev === 76 && t.dir === -1 && t.diff === -34.58, 'نزل عن اللي قبلها 34.58');
  ok(t.avg === 45.74 && t.n === 2 && t.qty === 8, 'الوسطي مرجَّح بالكمّية 45.74 (' + t.avg + ')'); ok(T.calc([]) === null && T.line(null) === '', 'بلا شراء ⇐ ولا شي');
  ok(T.calc(T.fromPurchases('f', [inv(1, 'A', '2026-01-01', [{ id: 'f', qty: 2, unit_price: 12, orig_unit_price: 10 }])])).last === 10, 'سعر المورّد مو الواصل');
  ok(T.sameItem('Canon Speedlite 430EX II — جديد (٥ قطع)', 'Canon Speedlite 430EX II (فلاش جديد)'), 'نفس الفلاش'); ok(!T.sameItem('T602', 'BD-600X'), 'T602 غير BD-600X');
  ok(!/<img/.test(T.line(T.calc([{ unit: 1, qty: 1, at: '2026-01-01', inv: '"><img src=x>' }]))), 'اسم الفاتورة مهروب');
  /* المشتريات */
  await H.seed();
  const fl = (await H.call('/rest/v1/products', { name: 'فلاش سبيدلايت تجريبي ZQ77', barcode: 'ZQ77BAR', price: 90, cost_price: 55, haleb: 1 }))[0];
  await H.call('/rest/v1/import_log', { inv_number: 'EU-T-1', inv_type: 'germany', inv_date: '2026-11-22', status: 'arrived', currency: 'USD', items_snapshot: [{ id: fl.id, name: fl.name, qty: 1, unit_price: 76, orig_unit_price: 76 }] });
  await H.call('/rest/v1/import_log', { inv_number: 'EU-T-2', inv_type: 'germany', inv_date: '2026-12-04', status: 'arrived', currency: 'USD', items_snapshot: [{ id: fl.id, name: fl.name, qty: 1, unit_price: 40 }, { id: fl.id, name: fl.name, qty: 1, unit_price: 44 }] });
  const { browser, pg, errs } = await H.open('purchase.html', { init: H.ADMIN_INIT, wait: 4500, w: 1366, h: 900, mobile: false });
/* فحص «هل الدالّة موجودة» عند فتح الصفحة (__probe__ بمعرّف وهمي) بيرجّع 400 من القاعدة الوهمية — مو خطأ */
  let probe = 0; pg.on('response', r => { if (r.status() === 400 && /__probe__/.test(r.request().postData() || '')) probe++; });
  try {
    const r = await pg.evaluate(async id => {
      const z = ms => new Promise(r => setTimeout(r, ms)), o = {}, n0 = prods.length;
      doAC('ZQ77'); o.ac = document.getElementById('ac-list').textContent;
      openNpModal(''); const f = document.getElementById('np-name'); f.value = 'سبيدلايت تجريبي'; f.dispatchEvent(new Event('input', { bubbles: true })); await z(400);
      const b = document.querySelector('#np-sugg [data-np-use="' + id + '"]'); o.sugg = b ? b.textContent : ''; if (b) b.click(); await z(200);
      o.closed = document.getElementById('npModal').classList.contains('hidden'); o.cart = cart.filter(c => String(c.product.id) === String(id)).length; o.price = (cart.find(c => String(c.product.id) === String(id)) || {}).unitPrice; o.same = prods.length === n0;
      openNpModal(''); f.value = 'xx'; f.dispatchEvent(new Event('input', { bubbles: true })); await z(400); o.none = document.getElementById('np-sugg').classList.contains('hidden');
      f.value = 'سبيدلايت تجريبي'; f.dispatchEvent(new Event('input', { bubbles: true })); await z(400); closeNpModal(); o.cleared = !document.querySelector('#np-sugg [data-np-use]');
      const L = (k, q, u) => ({ product: { id: k }, qty: q, unitPrice: u }); o.land = computeLandedCosts([L('a', 5, 41.4), L('a', 1, 38.87), L('a', 1, 44.08), L('b', 2, 10), L('a', 1, 0)]);
      GMTPoItem.open(id, { line: { name: 'فلاش سبيدلايت تجريبي ZQ77', qty: 1, unit_price: 50 } }); await z(900); o.pi = (document.querySelector('[data-pi-summary]') || {}).textContent || ''; return o;
    }, String(fl.id));
    ok(/آخر شراء 42\.00\$.*▼ 34\.00.*أوطى 40\.00\$.*أعلى 76\.00\$/.test(r.ac), 'البحث: آخر · أوطى · أعلى + السهم'); ok(/ZQ77BAR/.test(r.sugg) && /أوطى 40/.test(r.sugg), 'اقتراح وقت كتابة الاسم: باركود + سعر الشراء');
    ok(r.closed && r.cart === 1 && r.same, 'اختيار الاقتراح ⇐ بينضاف الموجود بلا منتج مكرّر'); ok(r.price === 42, 'سعر الشراء معبّأ بوسطي آخر فاتورة 42 (' + r.price + ')'); ok(r.none && r.cleared, 'بلا نتائج/بعد التسكير ⇐ القائمة فاضية');
    ok(/بأسعار متفاوتة/.test(r.pi) && /42\.00\$/.test(r.pi) && !/منتجين مختلفين/.test(r.pi), 'بند الفاتورة: نفس القطعة بأسعار متفاوتة ⇐ مقارنة بالوسطي'); let k = probe; const E = errs.filter(e => !(k > 0 && /status of 400/.test(e) && k--)); ok(!E.length, 'بلا أخطاء صفحة ' + E.slice(0, 2).join('|'));
    ok(Math.abs(r.land.a - 41.4214) < 0.001 && r.land.b === 10, 'الكلفة: نفس المنتج بأسعار متفاوتة ⇐ الوسطي 41.42 مو آخر سطر (' + r.land.a + ')');
    if (fails) console.log(JSON.stringify(r).slice(0, 1500));
  } finally { await browser.close(); }
  console.log(fails ? '✘ ' + fails + ' فشل' : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
