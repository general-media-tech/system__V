// (المالك seq 2384 «مع الجديد») بيعة ١٢–٣ بعد نصّ الليل ⇒ لليوم الجديد: الكشف (يوم/أسبوع/شهر) وملخّص القفل بنفس الجواب
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 1200, h: 800, mobile: false, wait: 7000 });
  const r = await pg.evaluate(() => {
    const S = GMTSettlements, bk = 'daraa', inv = (id, at, t) => ({ id, branch_key: bk, inv_number: '#' + id, total: t, paid_amount: t, sale_type: 'نقدي', customer_name: 'ز', created_at: at });
    // دمشق: 30/11 23:30 · 1/12 00:30 · 1/12 02:59 · 31/12 23:59 · 1/1 00:10
    const L = [inv(1, '2026-11-30T20:30:00+00:00', 10), inv(2, '2026-11-30T21:30:00+00:00', 20), inv(3, '2026-11-30T23:59:00.123+00:00', 40), inv(4, '2026-12-31T20:59:00+00:00', 80), inv(5, '2026-12-31T21:10:00+00:00', 160)];
    window.allInvoices = L; window.allTransfers = [{ id: 9, branch_key: bk, type: 'remit', status: 'received', amount: 5, transfer_date: '2026-12-01', created_at: '2026-12-01T09:00:00+00:00' }]; window.allComm = [];
    try { allInvoices = L; allTransfers = window.allTransfers; allComm = []; } catch (_) {}
    const R = S.statementCore({ invoices: L, transfers: window.allTransfers, commissions: [] });
    const st = k => { const M = S.statementMonth(R, k); return M.B.filter(x => x.eff > 0).map(x => x.eff).join('+') + '|' + M.open + '|' + M.close; };
    const ps = (f, t) => { const P = S.periodSummary(bk, f, t); return [P.sales, P.opening, P.closing, P.sent].join('|'); };
    return { nov: ps('2026-11-01', '2026-11-30'), dec: ps('2026-12-01', '2026-12-31'), jan: ps('2027-01-01', '2027-01-31'), sNov: st('2026-11'), sDec: st('2026-12'), sJan: st('2027-01'), day: st('D:2026-12-01'), w1: st('W:2026-11-26') };
  });
  console.log(JSON.stringify(r));
  ok(r.nov === '10|0|10|0', 'تشرين: بيعة ١١:٣٠ الليل بس'); ok(r.dec === '140|10|145|5', 'كانون: بيعات ١٢:٣٠ و٢:٥٩ لأوّل الشهر الجديد، و١١:٥٩ آخر يوم جوّاته'); ok(r.jan === '160|145|305|0', 'بيعة ١٢:١٠ ليلة راس السنة ⇒ كانون الثاني');
  ok(r.sNov === '10|0|10' && r.sDec === '20+40+80|10|145' && r.sJan === '160|145|305', 'الكشف بنفس أرقام القفل (شهر)'); ok(r.day === '20+40|10|65', 'وكشف اليوم كمان'); ok(r.w1 === '10+20+40|0|65', 'وأسبوع التحاسب');
  ok(!errs.filter(e => !/favicon|ERR_|Failed to load|404|400/.test(e)).length, 'بلا أخطاء JS'); await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
