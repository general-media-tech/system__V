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
    const a = await pg.evaluate(() => ({ txt: document.getElementById('app-content').innerText, n: allFinMoves.length,
      total: GMTLedger.centralCash({ invoices: allInvoices, transfers: allTransfers, comm: allComm, expenses: allExpenses, isMgmt: isHalebBranch, opening: accOpeningBalance, finMoves: allFinMoves }, null).total }));
    ok(a.n === 1 && Math.abs(a.total - before - 500) < 0.01 && /ضخّ المالك للصندوق/.test(a.txt), W + ': «💵 دخل مال» ضخّ 500 ⇐ الصندوق +500 بسطر «ضخّ المالك»: ' + (a.total - before));
    ok(/حساب المالك/.test(a.txt) && /500\.00/.test(a.txt), W + ': حساب المالك بيبيّن الضخّ');
    const ev = await H.call('/rest/v1/gmt_fin_moves', undefined, 'GET');
    ok(Array.isArray(ev) && ev.length === 1 && ev[0].kind === 'owner_in' && Number(ev[0].amount) === 500, W + ': انكتب بـgmt_fin_moves');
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
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
