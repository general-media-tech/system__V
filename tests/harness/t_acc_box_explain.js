// (ACC-F01 · seq 2487) صندوق الإدارة مفسَّر: كان + داخل − طالع = هلّق · يوم بيوم · السالب بالكلام · بلا إيموجي
const H = require('./h.js'); let fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
  const run = (paid) => pg.evaluate(async (paid) => { window.GMT_FIN = { cashFrom: '2026-12-01', cashOpening: 180, explicitFrom: '2026-11-29', cutover: '2026-12-01' };
    allInvoices = []; allComm = []; allTransfers = [{ id: 'c1', branch_key: 'haleb', type: 'collection', status: 'pending', amount: 300, created_at: '2026-12-02T10:00:00Z' }, { id: 'r1', branch_key: 'daraa', type: 'remit', kind: 'withdraw', status: 'received', amount: 250, created_at: '2026-12-03T10:00:00Z' }];
    allExpenses = [{ id: 1, amount: paid, currency: 'usd', approved: true, note: '[PO:9:g:1] دفعها: محمد خير', title: 'دفعة شراء', created_at: '2026-12-03T12:00:00Z' }]; allFinMoves = [{ id: 1, kind: 'other_in', amount: 67, at: '2026-12-04', created_at: '2026-12-04T10:00:00Z' }];
    switchTab('accounting'); await new Promise(r => setTimeout(r, 500)); const c = document.querySelector('[data-box-card]'), d = document.querySelector('[data-box-days]'); if (!c) return null; d.open = true; await new Promise(r => setTimeout(r, 200)); c.scrollIntoView();
    const T = e => e.innerText.replace(/\s+/g, ' '); return { t: T(c), d: T(d), days: d.querySelectorAll('[data-box-day]').length, cash: GMTLedger.liveCash(accLctx()).cash, ok: GMTLedger.boxDays(accLctx()).ok, emo: (c.innerText + d.innerText).match(/\p{Extended_Pictographic}/gu), arw: c.querySelectorAll('[data-arw]').length, over: document.documentElement.scrollWidth > innerWidth + 1, sides: ['in', 'out'].map(k => T(c.querySelector('[data-box-' + k + ']'))) }; }, paid);
  let r = await run(500);
  ok(r && r.cash === 297 && /\$297\.00/.test(r.t) && /داخل \$617\.00/.test(r.sides[0]) && /طالع \$500\.00/.test(r.sides[1]) && /جرد 01\/12\/2026 موجود \$180\.00/.test(r.t), '180 + 617 − 500 = 297: ' + (r && r.t));
  ok(r.ok && r.days === 3 && /\$480\.00 \+ \$250\.00 − \$500\.00 = \$230\.00/.test(r.d), 'يوم بيوم: ' + r.d.slice(0, 260)); ok(!r.emo && r.arw === 2 && !r.over, 'بلا إيموجي · سهمين · بلا تمرير عرضي');
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '-box.png' });
  r = await run(900);
  ok(r.cash === -103 && /مسجَّل إنّه طلع أكتر من اللي دخل/.test(r.t) && /ما تسجّلوا/.test(r.t) && !/−\$103|-103/.test(r.t), 'السالب صار كلام مفهوم: ' + r.t.slice(0, 230));
  r = await pg.evaluate(() => { const c = accLctx(); c.expenses = [Object.assign({}, allExpenses[0], { amount: 900 })]; c.transfers = allTransfers.concat([{ id: 'r9', branch_key: 'daraa', type: 'remit', kind: 'withdraw', status: 'received', amount: 600, created_at: '2026-12-05T10:00:00Z' }]); const D = GMTLedger.boxDays(c), h = document.createElement('div'); h.innerHTML = GMTLedger.boxUI(GMTLedger.liveCash(c), D) + GMTLedger.boxDaysUI(c); return { cash: D.cash, low: h.querySelector('[data-box-low]').textContent, n: h.querySelectorAll('[data-box-short]').length }; });
  ok(r.cash === 497 && /03\/12\/2026/.test(r.low) && /\$170\.00/.test(r.low) && /\$667\.00/.test(r.low) && r.n === 1, 'رجع موجب بعد ما نقص ⇐ بينبّه: ' + r.low);
  const real = errs.filter(e => !/status of|Failed to load|favicon/.test(e)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join('|'));
  await browser.close(); console.log(fails ? `FAIL ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
