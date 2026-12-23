// (CRIT-D01/D02 · المالك seq 2405) البحث برقم الأوردر/التتبّع/الشركة/الفاتورة/التاريخ · أرقام مستقلّة بالتقرير الشهري والمرتجع مو «محصَّل»
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed(); const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 7000 });
  try {
    const r = await pg.evaluate(() => {
      const T = new Date(), iso = d => new Date(T.getFullYear(), T.getMonth(), d, 12).toISOString(), at = iso(2), dm = '2/' + (T.getMonth() + 1);
      const mk = (id, x) => Object.assign({ id, name: 'زبون ' + id, phone: '09440001' + id, product: 'عدسة', qty: 1, branch: 'حلب', status: 'completed', price: 0, collect_amount: null, created_at: at, serial_code: '02-12-2026#000' + id, notes: '' }, x);
      orders = [mk(243, { price: 200, collect_amount: 120, tracking_number: 'TRK278300', shipping_company: 'المفتي' }), mk(244, { price: 100, status: 'shipped', invoice_number: '80 15-12#7' }), mk(245, { price: 655, status: 'returned', returned_at: at }), mk(246, { price: 70, collect_amount: 0, notes: '💲 المراد تحصيله ٠ — السبب: كمالة أوردر' }), mk(247, { price: 50, collect_amount: 20, status: 'pending', created_at: iso(3) })];
      const f = q => orders.filter(o => ordHit(o, q)).map(o => o.id).join();
      const s = { ser: f('#243'), serAr: f('#٢٤٣'), trk: f('trk278300'), co: f('المفتي'), inv: f('80 15-12#7'), dt: f(dm), ph: f('0944 000 1244'), phI: f('+9639440001244'), nm: f('زبون 245'), none: f('#99'), all: f('') };
      const m = buildMonthlyReport()[0]; openMonthlyReport(); const el = document.getElementById('monthlyReport'), n = k => el.querySelector('[data-mo-nums] [data-n="' + k + '"]').textContent;
      return { s, m, ui: { pre: n('pre'), col: n('col'), due: n('due'), out: el.querySelector('[data-mo-out]').textContent }, over: el.scrollWidth - innerWidth };
    });
    const S = r.s; ok(S.ser === '243' && S.serAr === '243', 'رقم الأوردر #243 (وبالأرقام العربية) ⇒ هو بس'); ok(S.trk === '243' && S.co === '243' && S.inv === '244', 'رقم التتبّع · شركة الشحن · رقم الفاتورة'); ok(S.dt === '243,244,245,246', 'التاريخ يوم/شهر'); ok(S.ph === '244' && S.phI === '244' && S.nm === '245', 'الهاتف بفراغات أو بـ+963 · والاسم متل قبل'); ok(!S.none && S.all.split(',').length === 5, 'ما في ⇒ ولا شي · فاضي ⇒ الكلّ: ' + JSON.stringify(S));
    const m = r.m; ok(m.total === 420 && m.back === 1 && m.backAmt === 655, 'المرتجع 655$ برّا المبيعات (كان ينحسب محصَّل): المبيعات ' + m.total); ok(m.prepaid === 110 && m.collected === 120 && m.shippedAmt + m.pendingAmt === 120, 'مسبق 110 (80+30) · تحصّل 120 · باقي 120 ⇒ والكمالة 70 مو مال وصل: ' + JSON.stringify([m.prepaid, m.collected]));
    ok(/110/.test(r.ui.pre) && /120/.test(r.ui.col) && /120/.test(r.ui.due) && /مرتجع 1/.test(r.ui.out) && /70/.test(r.ui.out) && r.over <= 0, 'نفس الأرقام عالشاشة وبلا شي طالع: ' + JSON.stringify(r.ui));
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT }); const e2 = errs.filter(e => !/favicon|ERR_|Failed to load/i.test(e)); ok(!e2.length, 'بلا أخطاء JS ' + e2.slice(0, 2));
  } finally { await browser.close(); }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
