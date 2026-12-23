// (المالك seq A1200) «علّمني الطريقة: لمّا يدخل مال للكاش — ضخّ · دين · إضافات — لحتى الدفع ما يكون برّا الكاش أو ينعرف من وين اندفع»
//  زرّ «💵 دخل مال للصندوق» بالمحاسبة: ضخّ المالك ⇐ الصندوق يزيد + حساب المالك · «دين/سلفة» ⇐ نافذة دين «إلو عندي» مع «دخل للصندوق» · إلغاء بسبب
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  for (const W of [390, 1366]) {
    await H.seed();
    const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: W, h: W < 500 ? 844 : 900, mobile: W < 500, wait: 6000 });
    await pg.evaluate(() => switchTab('accounting')); await pg.waitForTimeout(600);
    const before = await pg.evaluate(() => GMTLedger.centralCash({ invoices: allInvoices, transfers: allTransfers, comm: allComm, expenses: allExpenses, isMgmt: isHalebBranch, opening: accOpeningBalance, finMoves: allFinMoves }, null).total);
    await pg.click('[data-fin-in]'); await pg.waitForSelector('.gmtask-ov .gmtask-in', { timeout: 5000 });
    let ins = await pg.$$('.gmtask-ov .gmtask-in'); await ins[1].fill('500'); await ins[3].fill('تسكير فاتورة الصين');
    await pg.click('.gmtask-ov .gmtask-b.pri'); await pg.waitForTimeout(1200);
    const a = await pg.evaluate(() => ({ txt: (() => { const d = document.querySelector('[data-book-balance]'); if (d) d.open = true; return document.getElementById('app-content').innerText; })(), n: allFinMoves.length,
      total: GMTLedger.centralCash({ invoices: allInvoices, transfers: allTransfers, comm: allComm, expenses: allExpenses, isMgmt: isHalebBranch, opening: accOpeningBalance, finMoves: allFinMoves }, null).total }));
    ok(a.n === 1 && Math.abs(a.total - before - 500) < 0.01 && /ضخّ المالك للصندوق/.test(a.txt), W + ': «💵 دخل مال» ضخّ 500 ⇐ الصندوق +500 بسطر «ضخّ المالك»: ' + (a.total - before));
    ok(/حساب المالك/.test(a.txt) && /500\.00/.test(a.txt), W + ': حساب المالك بيبيّن الضخّ');
    const ev = await H.call('/rest/v1/gmt_fin_moves', undefined, 'GET');
    ok(Array.isArray(ev) && ev.length === 1 && ev[0].kind === 'owner_in' && Number(ev[0].amount) === 500, W + ': انكتب بـgmt_fin_moves');
    if (W > 500) {   /* (ACC-D04d) الجمعية بسطرين لحالها، والدين العادي بسطره — والمجموع ما تغيّر */
      const j = await pg.evaluate(() => {
        const E = GMTDebts.events, at = new Date().toISOString().slice(0, 10), ev = (id, person_name, direction, kind, amount) => ({ id, debt_id: id, person_name, direction, kind, amount, cash_box: 'admin', at, created_at: at + 'T10:00:00Z' });
        GMTDebts.events = () => [ev(1, 'جمعية: تجربة', 'owed_to_me', 'create', 40), ev(2, 'أبو علي', 'owed_to_me', 'create', 25)];
        switchTab('accounting'); const d = document.querySelector('[data-book-balance]'); if (d) d.open = true; const t = document.getElementById('app-content').innerText; GMTDebts.events = E; return t; });
      const g = k => ((j.match(new RegExp(k + '[^\\d]*([\\d.,]+)')) || [])[1] || '');
      ok(g('أقساط دفعتها').startsWith('40') && g('ديون طلعت من الصندوق \\(سلّفت / سدّدت\\)').startsWith('25'), W + ': قسط الجمعية 40 بسطره والدين 25 بسطره: ' + g('أقساط دفعتها') + ' · ' + g('ديون طلعت من الصندوق \\(سلّفت / سدّدت\\)'));
      await pg.evaluate(() => switchTab('accounting'));
    }
    // «دين/سلفة استلمتها نقداً» ⇐ نافذة الدين مع «دخل للصندوق»
    await pg.click('[data-fin-in]'); await pg.waitForSelector('.gmtask-ov select', { timeout: 5000 });
    await pg.selectOption('.gmtask-ov select', 'loan'); ins = await pg.$$('.gmtask-ov .gmtask-in'); await ins[1].fill('300');
    await pg.click('.gmtask-ov .gmtask-b.pri'); await pg.waitForTimeout(600);
    const d = await pg.evaluate(() => ({ ov: !!document.getElementById('gdebt-ov'), cash: (document.getElementById('gd-cash') || {}).value, dir: (document.querySelector('#gdebt-ov [data-gd-d][aria-pressed="true"]') || {}).getAttribute && document.querySelector('#gdebt-ov [data-gd-d][aria-pressed="true"]').getAttribute('data-gd-d'), amt: (document.getElementById('gd-amount') || {}).value }));
    ok(d.ov && d.cash === 'admin' && d.dir === 'i_owe' && d.amt === '300', W + ': «دين/سلفة» بيفتح دين «إلو عندي» 300 مع «دخل لصندوق الإدارة»: ' + JSON.stringify(d));
    await pg.evaluate(() => { const o = document.getElementById('gdebt-ov'); o && o.remove(); });
    // إلغاء بسبب
    await pg.evaluate(() => accFinMovesList()); await pg.waitForTimeout(300);
    await pg.evaluate(() => { const b = document.querySelector('[data-fin-row] button'); b && b.click(); });
    await pg.waitForSelector('.gmtask-ov .gmtask-in', { timeout: 5000 }); await (await pg.$('.gmtask-ov .gmtask-in')).fill('غلط بالمبلغ');
    await pg.click('.gmtask-ov .gmtask-b.pri'); await pg.waitForTimeout(900);
    const v = await pg.evaluate(() => ({ voided: allFinMoves[0].voided, total: GMTLedger.centralCash({ invoices: allInvoices, transfers: allTransfers, comm: allComm, expenses: allExpenses, isMgmt: isHalebBranch, opening: accOpeningBalance, finMoves: allFinMoves }, null).total }));
    ok(v.voided && Math.abs(v.total - before) < 0.01, W + ': إلغاء بسبب ⇐ الصندوق رجع متل ما كان (والحركة بالسجلّ مشطوبة)');
    const hs = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ok(hs <= 1, W + ': لا تمرير أفقي');
    const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource|favicon/.test(e));
    ok(!real.length, W + ': لا أخطاء JS ' + real.slice(0, 2).join(' / '));
    await browser.close();
  }
  // (A1201) «من وين؟» داخل نافذة دفعة المورّد والمصروف: «من جيبي» = ضخّ مربوط (ref) + الدفعة · إلغاء الدفعة/المصروف بيلغي الضخّ
  {
    await H.seed();
    await H.call('/rest/v1/import_log', [{ id: 9401, inv_number: 'CN-2026-9401', inv_type: 'instant', status: 'arrived', supplier: 'مورّد الصين', total_amount: 300, cash_payment: 0, items_snapshot: [], created_at: '2026-11-20T10:00:00Z' }]);
    const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
    await pg.evaluate(async () => { const p = allPurchases.find(x => String(x.id) === '9401'); await GMTPoPay.open(p, {}); });
    await pg.waitForSelector('[data-popay-add]', { timeout: 5000 }); await pg.click('[data-popay-add]');
    await pg.waitForSelector('.gmtask-ov .gmtask-in', { timeout: 5000 });
    const lab = await pg.evaluate(() => [...document.querySelectorAll('.gmtask-ov .gmtask-lb')].map(x => x.textContent));
    ok(!lab.some(t => /من وين/.test(t)), '(A1215) نافذة الدفعة ما فيها «من وين؟» دايماً — بيسأل بس لمّا الكاش ما بيكفّي');
    /* الكاش ما بيكفّي (50 < 300) ⇒ السؤال ⇒ «💼 ضخّ منّي» */
    await pg.evaluate(() => { window.GMT_BOX = { cash: 50, from: '2026-11-29' }; window.__q = ''; const C = GMTAsk.choose; GMTAsk.choose = async (m, o) => { window.__q = m; GMTAsk.choose = C; return 'owner'; }; });
    await pg.click('.gmtask-ov .gmtask-b.pri'); await pg.waitForTimeout(1500);
    ok(/الكاش الفعلي بالصندوق 50\.00\$ بس/.test(await pg.evaluate(() => window.__q)), '(A1215) الكاش 50 والدفعة 300 ⇐ سؤال «من وين المصاري؟»');
    let fm = await H.call('/rest/v1/gmt_fin_moves', undefined, 'GET'); const pays = await H.call('/rest/v1/gmt_po_payments', undefined, 'GET');
    ok(fm.length === 1 && fm[0].kind === 'owner_in' && Number(fm[0].amount) === 300 && fm[0].ref === 'po_pay:' + pays[0].id, '«من جيبي» ⇐ دفعة 300 + ضخّ مالك 300 مربوط بالدفعة: ' + JSON.stringify(fm.map(f => [f.kind, f.amount, f.ref])));
    await pg.click('[data-popay-void]'); await pg.waitForSelector('.gmtask-ov .gmtask-in', { timeout: 5000 });
    await (await pg.$('.gmtask-ov .gmtask-in')).fill('غلط'); await pg.click('.gmtask-ov .gmtask-b.pri'); await pg.waitForTimeout(1200);
    fm = await H.call('/rest/v1/gmt_fin_moves', undefined, 'GET');
    ok(fm[0].voided === true, 'إلغاء الدفعة ⇐ الضخّ المربوط انلغى معها');
    // (A1203 · A1215) الكاش ما بيكفّي ⇐ «🤝 دين من شخص» + اسمه
    await pg.evaluate(() => { window.GMT_BOX = { cash: 50, from: '2026-11-29' }; const C = GMTAsk.choose, P = GMTAsk.prompt; GMTAsk.choose = async () => { GMTAsk.choose = C; return 'loan'; }; GMTAsk.prompt = async () => { GMTAsk.prompt = P; return 'أبو سامر'; }; });
    await pg.click('[data-popay-add]'); await pg.waitForSelector('.gmtask-ov .gmtask-in', { timeout: 5000 });
    await pg.click('.gmtask-ov .gmtask-b.pri'); await pg.waitForTimeout(1600);
    // والكاش بيكفّي ⇐ ما في سؤال أبداً
    await pg.evaluate(() => { window.GMT_BOX = { cash: 1e6, from: '2026-11-29' }; window.__asked2 = 0; const C = GMTAsk.choose; GMTAsk.choose = async (...a) => { window.__asked2++; return C(...a); }; });
    const dd = (await H.call('/rest/v1/gmt_manual_debts', undefined, 'GET')).filter(d => d.person_name === 'أبو سامر');
    const de = (await H.call('/rest/v1/gmt_debt_events', undefined, 'GET')).filter(e => dd[0] && String(e.debt_id) === String(dd[0].id));
    ok(dd.length === 1 && dd[0].direction === 'i_owe' && Number(dd[0].amount) === 300 && de.length === 1 && de[0].cash_box === 'admin' && de[0].kind === 'create',
      '«🤝 دين من شخص» ⇐ دين «إلو عندي» 300 لأبو سامر + دخل لصندوق الإدارة');
    const C3 = await pg.evaluate(async () => { await loadManualDebts(); return GMTDebts.cashMoves(GMTDebts.events()).in; });
    ok(C3 === 300, 'الصندوق شاف السلفة داخلة 300 (والدفعة بتطلع منه ⇐ صافي صفر)');
    await pg.evaluate(() => { const w = document.getElementById('gmt-popay'); w && w.remove(); });
    // مصروف عام: الكاش ما بيكفّي ⇐ «💼 ضخّ منّي»
    await pg.evaluate(() => { window.GMT_BOX = { cash: 5, from: '2026-11-29' }; const C = GMTAsk.choose; GMTAsk.choose = async () => { GMTAsk.choose = C; return 'owner'; }; });
    await pg.evaluate(() => openAddExpenseModal(true)); await pg.waitForTimeout(300);
    ok(!(await pg.$('#exp-src')), '(A1215) نافذة المصروف ما فيها خانة «من وين؟» دايمة');
    await pg.fill('#exp-title', 'اشتراك انستغرام'); await pg.selectOption('#exp-currency', 'usd'); await pg.fill('#exp-amount', '20');
    await pg.evaluate(() => saveExpense(true)); await pg.waitForTimeout(1200); await pg.evaluate(() => { window.GMT_BOX = null; });
    fm = await H.call('/rest/v1/gmt_fin_moves?voided=eq.false', undefined, 'GET');
    const exp = (await H.call('/rest/v1/gmt_expenses', undefined, 'GET')).find(e => e.title === 'اشتراك انستغرام');
    ok(exp && fm.length === 1 && Number(fm[0].amount) === 20 && fm[0].ref === 'exp:' + exp.id, 'مصروف «من جيبي» 20$ ⇐ ضخّ 20 مربوط بالمصروف');
    const box = await pg.evaluate(() => { const c = GMTLedger.centralCash({ invoices: [], transfers: [], comm: [], expenses: allExpenses, isMgmt: isHalebBranch, opening: 0, finMoves: allFinMoves }, null); return { t: c.total, oi: c.lines.ownerIn, ex: c.lines.expCentral }; });
    ok(Math.abs(box.t) < 0.01 && box.oi === 20 && box.ex === 20, 'الصندوق: ضخّ 20 − مصروف 20 = 0 (ما بيتأثّر): ' + JSON.stringify(box));
    await pg.evaluate(id => { window.GMTAsk.prompt = async () => 'غلط'; return deleteExpense(id); }, exp.id); await pg.waitForTimeout(1000);
    fm = await H.call('/rest/v1/gmt_fin_moves?voided=eq.false', undefined, 'GET');
    ok(fm.length === 0, 'إبطال المصروف ⇐ ضخّه المربوط انبطل');
    const real = errs.filter(e => !/status of (400|401|404|406|503)|Failed to load resource|favicon/.test(e));
    ok(!real.length, 'لا أخطاء JS ' + real.slice(0, 2).join(' / '));
    await browser.close();
  }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
