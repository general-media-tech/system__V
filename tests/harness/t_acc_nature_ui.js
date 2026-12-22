// (ACC-D01 م٣+م٤ · قرارات المالك: من جيبه = مستحقّ له · السحب الشخصي مو مصروف) أزرار «💼 حساب المالك» + طبيعة المصروف + سطر «شو بيصير؟»
//  لقطات: SHOTS=<مجلّد>
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const iso = new Date().toISOString();
const nums = pg => pg.evaluate(() => { const c = accLctx(), g = GMTLedger.ownerGrowth(c).total, p = GMTLedger.profit(c, null, () => null); return { cash: GMTLedger.liveCash(c).cash, owed: g.ownerBalance, exp: p.expenses, dr: p.drawings, dep: g.deposits, settle: g.settlements, draws: g.drawings }; });
const fill = async (pg, vals) => { await pg.waitForFunction(() => document.querySelectorAll('.gmtask-ov').length === 1 && document.querySelector('.gmtask-ov.in'), null, { timeout: 5000 }); const ins = await pg.$$('.gmtask-ov.in .gmtask-in'); for (const [i, v] of Object.entries(vals)) await ins[i].fill(v); };
const live = pg => pg.evaluate(() => { const l = document.querySelector('.gmtask-ov [data-gmtask-live]'); return l ? { t: l.textContent, warn: l.classList.contains('warn') } : null; });
const gone = pg => pg.waitForFunction(() => !document.querySelector('.gmtask-ov'), null, { timeout: 8000 });
(async () => {
  for (const W of [390, 1366]) {
    await H.seed();
    /* صندوق 500 (مصدر تاني) · مصروف 120 من جيبه بآليّة F1ب */
    await H.call('/rest/v1/gmt_expenses', [{ id: 'aaaaaaaa-0000-4000-a000-000000000001', title: 'صيانة', amount: 120, currency: 'usd', approved: true, voided: false, is_general: true, kind: 'تشغيلي', created_at: iso }]);
    await H.call('/rest/v1/gmt_fin_moves', [{ kind: 'other_in', amount: 500, box: 'admin', at: iso.slice(0, 10), voided: false, note: 'تجربة' }, { kind: 'owner_in', amount: 120, box: 'admin', at: iso.slice(0, 10), voided: false, ref: 'exp:aaaaaaaa-0000-4000-a000-000000000001', note: 'ضخّ' }]);
    const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: W, h: W < 500 ? 844 : 900, mobile: W < 500, wait: 6000 });
    await pg.evaluate(() => switchTab('accounting')); await pg.waitForSelector('[data-own-draw]', { timeout: 8000 });
    let n = await nums(pg);
    ok(n.cash === 500 && n.owed === 120 && n.dep === 0, W + ': من جيبي 120 (F1ب) ⇒ الصندوق ما تغيّر (500) والمستحقّ 120 · مو «إيداع» ← ' + JSON.stringify(n));
    if (process.env.SHOTS) { await pg.evaluate(() => document.querySelector('[data-owner-card]').scrollIntoView()); await pg.screenshot({ path: process.env.SHOTS + '/owner_' + W + '.png' }); }
    // ── سحب شخصي ──
    await pg.click('[data-own-draw]'); await pg.waitForSelector('.gmtask-ov .gmtask-in', { timeout: 5000 });
    await fill(pg, { 0: '50', 2: 'غرض شخصي' });
    let l = await live(pg);
    ok(l && /500\.00\$ — بيصير 450\.00\$/.test(l.t) && /120\.00\$ إلك — بيصير 70\.00\$ إلك/.test(l.t) && !l.warn, W + ': «شو بيصير؟» الصندوق 500⇒450 والمستحقّ 120⇒70 قبل الحفظ ← ' + (l && l.t.replace(/\n/g, ' | ')));
    if (process.env.SHOTS) await pg.waitForTimeout(400), await pg.screenshot({ path: process.env.SHOTS + '/draw_' + W + '.png' });
    await pg.click('.gmtask-ov .gmtask-b.pri'); await gone(pg); await pg.waitForFunction(() => allFinMoves.length === 3, null, { timeout: 8000 });
    let rows = await H.call('/rest/v1/gmt_fin_moves?kind=eq.owner_out', undefined, 'GET');
    ok(rows.length === 1 && rows[0].nature === 'personal_draw' && rows[0].amount === 50 && rows[0].box === 'admin', W + ': انكتب owner_out · nature=personal_draw');
    n = await nums(pg); ok(n.cash === 450 && n.owed === 70 && n.exp === 120 && n.draws === 50, W + ': السحب الشخصي ما دخل مصاريف الربح (120 متل ما هي) ← ' + JSON.stringify(n));
    // ── ردّ مستحقّات أكبر من المستحقّ ⇒ تنبيه · رجوع بيرجّع المكتوب ──
    await pg.click('[data-own-settle]'); await pg.waitForSelector('.gmtask-ov .gmtask-in', { timeout: 5000 }); await fill(pg, { 0: '90' });
    l = await live(pg); ok(l.warn && /أكبر من اللي إلك \(70\.00\$\)/.test(l.t), W + ': ردّ 90 والمستحقّ 70 ⇒ تنبيه بنفس اللحظة');
    await pg.click('.gmtask-ov .gmtask-b.pri'); await pg.waitForFunction(() => [...document.querySelectorAll('.gmtask-b.sec')].some(b => b.textContent === 'رجوع'), null, { timeout: 5000 });
    await pg.evaluate(() => [...document.querySelectorAll('.gmtask-b.sec')].find(b => b.textContent === 'رجوع').click());
    await pg.waitForFunction(() => { const o = [...document.querySelectorAll('.gmtask-ov.in')]; return o.length === 1 && o[0].querySelector('.gmtask-in') && o[0].querySelector('.gmtask-in').value === '90'; }, null, { timeout: 5000 }).catch(() => {});
    ok(await pg.evaluate(() => (document.querySelector('.gmtask-ov.in .gmtask-in') || {}).value === '90') && (await H.call('/rest/v1/gmt_fin_moves?kind=eq.owner_out', undefined, 'GET')).length === 1, W + ': «رجوع» ⇒ ما انحفظ شي والمبلغ ضلّ مكتوب');
    await fill(pg, { 0: '30' }); await pg.click('.gmtask-ov.in .gmtask-b.pri'); await gone(pg); await pg.waitForFunction(() => allFinMoves.length === 4, null, { timeout: 8000 });
    rows = await H.call('/rest/v1/gmt_fin_moves?nature=eq.owner_settlement', undefined, 'GET');
    n = await nums(pg);
    ok(rows.length === 1 && rows[0].kind === 'owner_out' && n.cash === 420 && n.owed === 40 && n.settle === 30 && n.draws === 50, W + ': ردّ 30 ⇒ owner_out · nature=owner_settlement · الصندوق 420 · المستحقّ 40 ← ' + JSON.stringify(n));
    // ── الصندوق ما بيكفّي ──
    await pg.click('[data-own-draw]'); await pg.waitForSelector('.gmtask-ov .gmtask-in', { timeout: 5000 }); await fill(pg, { 0: '9999' });
    l = await live(pg); ok(l.warn && /الصندوق ما بيكفّي/.test(l.t), W + ': سحب أكبر من الصندوق ⇒ تنبيه');
    await pg.click('.gmtask-ov .gmtask-b.sec'); await gone(pg);
    // ── الإلغاء بسبب من نفس القائمة ──
    await pg.evaluate(() => { accFinMovesList(); GMTAsk.prompt = async () => 'غلط'; return accFinMoveVoid(allFinMoves.find(f => f.nature === 'owner_settlement').id); });
    n = await nums(pg); ok(n.cash === 450 && n.owed === 70, W + ': إلغاء الردّ بسبب ⇒ الأرقام رجعت');
    ok(/ردّ مستحقّات للمالك/.test(await pg.evaluate(() => document.getElementById('modal-body').innerText)) && /دفعها المالك من جيبه/.test(await pg.evaluate(() => document.getElementById('modal-body').innerText)), W + ': السجلّ بيسمّي كلّ حركة باسمها');
    await pg.evaluate(() => closeModal());
    // ── طبيعة المصروف ──
    await pg.evaluate(() => { window.gmtRefreshBox = () => null; window.GMT_BOX = { cash: 1e6 }; openAddExpenseModal(true); });
    const on = () => pg.evaluate(() => [...document.querySelectorAll('[data-exp-nature][aria-pressed="true"]')].map(b => b.dataset.expNature).join());
    const a0 = await on(); await pg.fill('#exp-title', 'اشتراك برنامج'); const a1 = await on(); await pg.click('[data-exp-nature="operating"]'); const a2 = await on();
    ok(a0 === 'operating' && a1 === 'subscription' && a2 === 'operating', W + ': الطبيعة بتتحدّد لحالها من السبب، والضغطة بتثبّتها ← ' + [a0, a1, a2].join('/'));
    if (process.env.SHOTS) { await pg.evaluate(() => document.getElementById('exp-nature-row').scrollIntoView({ block: 'center' })); await pg.screenshot({ path: process.env.SHOTS + '/exp_' + W + '.png' }); }
    await pg.selectOption('#exp-currency', 'usd'); await pg.fill('#exp-amount', '10'); await pg.evaluate(() => saveExpense(true));
    await pg.evaluate(() => openAddExpenseModal(true)); await pg.fill('#exp-title', 'كهربا'); await pg.selectOption('#exp-currency', 'usd'); await pg.fill('#exp-amount', '11'); await pg.evaluate(() => saveExpense(true));
    await pg.evaluate(() => openAddExpenseModal(true)); await pg.fill('#exp-title', 'سفرة'); await pg.selectOption('#exp-currency', 'usd'); await pg.fill('#exp-amount', '12'); await pg.click('[data-exp-nature="personal_draw"]');
    ok(await pg.evaluate(() => document.getElementById('exp-acct').value === 'drawing' && document.getElementById('exp-title').value === 'سفرة'), W + ': «شخصي» ⇒ حساب المسحوبات والمكتوب ضلّ');
    await pg.evaluate(() => saveExpense('drawing'));
    const E = await H.call('/rest/v1/gmt_expenses', undefined, 'GET'), by = t => E.find(e => e.title === t) || {};
    ok(by('اشتراك برنامج').nature === 'operating' && !('nature' in by('كهربا')) && by('سفرة').nature === 'personal_draw' && by('سفرة').kind === 'مسحوبات شخصية للمدير', W + ': اللي ضغطها انكتبت · اللي ما لمسها بلا nature (استنتاج متل قبل) · الشخصي سحب');
    n = await nums(pg); ok(n.exp === 141 && n.dr === 12, W + ': مصاريف الربح 120+10+11 بس · السحب 12 برّا ← ' + JSON.stringify([n.exp, n.dr]));
    // ── القاعدة لسّا بلا العمود ⇒ ما بيوقف الشغل ──
    await H.call('/__opts', { reject_cols: ['nature'] });
    await pg.evaluate(() => { switchTab('accounting'); }); await pg.waitForTimeout(400);
    await pg.click('[data-own-settle]'); await pg.waitForSelector('.gmtask-ov .gmtask-in', { timeout: 5000 }); await fill(pg, { 0: '5' }); await pg.click('.gmtask-ov .gmtask-b.pri'); await gone(pg);
    await pg.waitForFunction(() => allFinMoves.some(f => f.amount === 5), null, { timeout: 8000 });
    const F = (await H.call('/rest/v1/gmt_fin_moves', undefined, 'GET')).find(f => f.amount === 5);
    ok(F && !('nature' in F) && await pg.evaluate(f => GMTLedger.classify(f).nature === 'owner_settlement', F), W + ': قبل تطبيق الـSQL: بتنحفظ بلا العمود وبتنقرا «تسوية» من الملاحظة');
    await H.call('/__opts', { reject_cols: [] });
    ok(await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth) <= 1, W + ': بلا تمرير أفقي');
    const real = errs.filter(e => !/status of (400|503)|Failed to load resource|favicon/.test(e)); ok(!real.length, W + ': لا أخطاء JS ' + real.slice(0, 2).join(' / '));
    await browser.close();
  }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
