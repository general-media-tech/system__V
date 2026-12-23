// (POS-F30 · seq 2447/2514) اختبار القبول المالي: كلّ نوع حركة لحاله، وبعدها نفس الرقم بكلّ مكان —
// «صفحتي» = النظرة العامة = الصندوق = «كشفي» = نافذة العمولة = حساب الأدمن (compute · acctOf). فرق سنت ⇒ فشل
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const at = h => new Date(Date.now() - h * 36e5).toISOString(), U = () => require('crypto').randomUUID();
const S = (t, o) => Object.assign({ T: 'i', id: U(), inv_number: '80 1-1#' + String(Math.random()).slice(2, 8), total: t, paid_amount: t, remaining_amount: 0, payment_status: 'paid', sale_type: 'نقدي', customer_name: 'زبون', cashier_name: 'سامر', created_at: at(9) }, o);
const M = (type, kind, amount, o) => Object.assign({ T: 't', id: U(), type, kind, amount, status: 'received', created_at: at(5) }, o);
const C = (amount, o) => Object.assign({ T: 'c', amount, approved: true, approved_at: at(8), paid: false, awaiting_collection: false, cashier_name: 'سامر', created_at: at(9) }, o);
const wd = U(), sh = U();
/* [الاسم, الصفوف, الصندوق, المسلَّم, العمولة الناطرة] */
const CASES = [
  ['بيع نقدي', [S(100)], 100, 0, 0],
  ['بيع بكسور السنت ×3', [S(33.33), S(33.33), S(0.01)], 66.67, 0, 0],
  ['دفع جزئي (40 من 100)', [S(100, { paid_amount: 40, remaining_amount: 60, payment_status: 'partial' })], 40, 0, 0],
  ['دين كامل', [S(100, { paid_amount: 0, remaining_amount: 100, payment_status: 'unpaid', sale_type: 'آجل' })], 0, 0, 0],
  ['بيع بالليرة', [S(10, { currency: 'SYP', exchange_rate: 15000, syp_total: 150000 })], 10, 0, 0],
  ['قسم انحوّل لحساب الشركة (40 من 100)', [S(100, { paid_external: 40 })], 60, 0, 0],
  ['أوردر شحن انقبض', [S(200, { id: sh, paid_amount: 0, remaining_amount: 200, payment_status: 'unpaid', sale_type: 'آجل (شحن)' }), M('collection', null, 200, { status: 'pending', invoice_id: sh })], 200, 0, 0],
  ['مرتجع كامل', [S(100), S(-100, { sale_type: 'مرتجع', is_refund: true })], 0, 0, 0],
  ['مرتجع جزئي', [S(100), S(-30, { sale_type: 'مرتجع', is_refund: true })], 70, 0, 0],
  ['مرتجع فاتورة عليها دين (المقبوض 40 رجع)', [S(100, { paid_amount: 40, remaining_amount: 0, payment_status: 'refunded' }), S(-100, { paid_amount: -40, sale_type: 'مرتجع', is_refund: true })], 0, 0, 0],
  ['مصروف من الصندوق', [S(100), M('expense', null, -4)], 96, 0, 0],
  ['تسليم للإدارة مستلَم', [S(100), M('remit', 'pos_sent', 50)], 50, 50, 0],
  ['تسليم مرفوض (ما وصل)', [S(100), M('remit', 'pos_sent', 50, { status: 'cancelled' })], 100, 0, 0],
  ['سحب الإدارة', [S(100), M('remit', 'withdraw', 60)], 40, 60, 0],
  ['سحب وانعكس', [S(100), M('remit', 'withdraw', 60, { id: wd }), M('reversal', 'reversal:' + wd, 60, { reversed_of: wd, created_at: at(4) })], 100, 0, 0],
  ['حوّل أكتر من صندوقه', [S(100), M('remit', 'advance', 120)], -20, 120, 0],
  ['عمولة استحقّت', [S(100), C(7.35)], 100, 0, 7.35],
  ['عمولة قبضها من الصندوق', [S(100), C(7, { paid: true, paid_at: at(4), settlement_id: 71 }), M('expense', 'commission', -7, { settlement_id: 71 })], 93, 0, 0],
  ['عمولة من جيب الإدارة', [S(100), C(7, { paid: true, paid_at: at(4), settlement_id: 72 })], 100, 0, 0],
  ['عمولة تصفّرت', [S(100), C(7, { zeroed: true, status: 'zeroed' })], 100, 0, 0],
  ['عمولة ناطرة الزبون يدفع', [S(100), C(7, { awaiting_collection: true })], 100, 0, 0],
  ['عمولة ناطرة موافقة', [S(100), C(7, { approved: false, approved_at: null })], 100, 0, 0],
  ['عمولة انقبضت وبعدها رجعت البيعة', [S(100), S(-100, { sale_type: 'مرتجع', is_refund: true }), C(7, { paid: true, paid_at: at(6), settlement_id: 73 }), M('expense', 'commission', -7, { settlement_id: 73 }), C(-7, { created_at: at(3), approved_at: at(3) })], -7, 0, -7],
  ['فاتورة تدريب ما بتنحسب', [S(100), S(999, { customer_name: '[تدريب] تجربة' })], 100, 0, 0]];
(async () => {
  await H.seed(); const inv = [], tr = [], cm = [];
  CASES.forEach((c, i) => { const f = c[1].find(x => x.T === 'i'); c[1].forEach(r => { const x = Object.assign({ branch_key: 'mm' + i }, r); delete x.T; if (r.T === 'c') { x.invoice_id = f.id; x.id = U(); } (r.T === 'i' ? inv : r.T === 't' ? tr : cm).push(x); }); });
  await H.call('/rest/v1/invoices', inv); await H.call('/rest/v1/branch_transfers', tr); await H.call('/rest/v1/invoice_commissions', cm);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, mobile: true, wait: 5000 });
  await pg.evaluate(() => { window.__b0 = branch; document.getElementById('branch-stats-bar').style.display = 'block'; });
  for (let i = 0; i < CASES.length; i++) {
    const [name, , box, sent, owed] = CASES[i];
    const r = await pg.evaluate(async k => {
      branch = Object.assign({}, window.__b0, { key: k, name: k });
      const D = await _stmtFetch({ noGoods: true }), R = D.R, n = posMyNumbers(R), g = posCommGroups(D.comms, D.invs, D.trs).sum, all = GMTSettlements.statementMonth(R, 'ALL');
      await loadBranchStats(); const num = id => { const m = document.getElementById(id).textContent.replace(/[−–]/g, '-').match(/-?\d+(\.\d+)?(?=\s*\$)/g); return m ? Number(m[m.length - 1]) : NaN; };
      window.allInvoices = D.invs; window.allTransfers = D.trs; window.allComm = D.comms;
      const c = GMTSettlements.compute(k, '', '2000-01-01', '2999-01-01'), a = GMTSettlements.acctOf(k);
      return { box: { 'صفحتي': n.box, 'النظرة العامة': num('bs-pending'), 'الكشف': all.close, 'كاشف الصندوق': R.expected, 'الأدمن': c.cashBox, 'بطاقة الأدمن': a.R.box },
        sent: { 'صفحتي': n.sentAll, 'النظرة العامة': num('bs-transferred-sub'), 'الكشف': -((all.cats.wd || { sum: 0 }).sum) },
        owed: { 'صفحتي': n.owed, 'النظرة العامة': num('bs-comm-due'), 'الكشف': all.cclose, 'نافذة العمولة': (g.wait || { v: 0 }).v, 'الأدمن': c.owed, 'بطاقة الأدمن': a.comm - a.back },
        net: { 'الكشف': all.net, 'الأدمن': c.net, 'بطاقة الأدمن': a.net } };
    }, 'mm' + i);
    const off = []; [['box', box], ['sent', sent], ['owed', owed], ['net', box - owed]].forEach(([k, e]) => Object.keys(r[k]).forEach(w => { if (!(Math.abs(r[k][w] - e) < 0.005)) off.push(k + ' «' + w + '» ' + r[k][w] + ' بدل ' + e); }));
    ok(!off.length, name + ' ⇒ الصندوق ' + box + ' · سلّم ' + sent + ' · عمولة ' + owed + (off.length ? ' — مختلف: ' + off.join(' · ') : ' بكلّ الشاشات'));
  }
  const real = errs.filter(e => !/status of|Failed to load resource|favicon|net::ERR/.test(e)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join(' / '));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message.slice(0, 400)); process.exit(1); });
