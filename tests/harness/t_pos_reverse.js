// (POS-S01h) ↩️ عكس حركة صندوق غلط بلا حذف: سبب إجباري · مرّة وحدة · عكس comm_box بيرجّع دين العمولة · الأصل مشطوب.
const H = require('./h.js');
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✔ ' + m); } else { fail++; console.log('  ✘ ' + m); } };
const BK = 'daraa';
const INV = '11111111-1111-4111-8111-111111111111';
(async () => {
  await H.seed();
  await H.call('/rest/v1/invoices', [{ id: INV, inv_number: 'T-1', branch_key: BK, branch_name: 'درعا', total: 300, paid_amount: 300, remaining_amount: 0, payment_status: 'paid', customer_name: 'زبون', created_at: '2026-12-10T10:00:00Z' }]);
  await H.call('/rest/v1/branch_transfers', [
    { id: 7801, branch_key: BK, type: 'remit', kind: 'withdraw', status: 'received', amount: 50, note: 'سحب غلط', created_at: '2026-12-11T10:00:00Z' },
    { id: 7802, branch_key: BK, type: 'comm_box', kind: 'withdraw', status: 'received', amount: 20, settlement_id: 55, note: 'عمولة من الصندوق', created_at: '2026-12-11T11:00:00Z' },
    { id: 7803, branch_key: BK, type: 'remit', kind: 'advance', status: 'received', amount: 30, note: 'سلفة', created_at: '2026-12-12T10:00:00Z' }]);
  await H.call('/rest/v1/invoice_commissions', [{ id: 'c1', invoice_id: INV, branch_key: BK, amount: 20, approved: true, paid: true, settlement_id: 55, paid_from: 'branch_box', zeroed: false, cashier_name: 'سمر', created_at: '2026-12-10T10:00:00Z' }]);
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT + `;window.GMTSandbox={active:true};`, w: 390, h: 860, wait: 6000 });
  await pg.waitForFunction(() => window.branches && window.branches.length && window.allTransfers && window.allTransfers.length, null, { timeout: 20000 }).catch(() => {});
  const bal = () => pg.evaluate((bk) => { const i = allInvoices.filter(x => x.branch_key === bk), t = allTransfers.filter(x => x.branch_key === bk); return GMTCash.expected(i, t).balance; }, BK);
  const b0 = await bal();
  await pg.evaluate((bk) => GMTSettlements.open(bk), BK); await pg.waitForTimeout(700);
  await pg.evaluate(() => { document.getElementById('st-moves').open = true; });
  const reason = async (txt) => { await pg.waitForTimeout(500); const inp = await pg.$('.gmtask-ov input, .gmtask-ov textarea'); if (inp && txt != null) await inp.fill(txt); await pg.click('.gmtask-ov .gmtask-b.pri').catch(() => {}); await pg.waitForTimeout(1800); const m = await pg.evaluate(() => (document.querySelector('.gmtask-bd') || {}).textContent || ''); if (await pg.$('.gmtask-ov .gmtask-b.pri')) await pg.click('.gmtask-ov .gmtask-b.pri').catch(() => {}); return m; };
  const wrong = async () => { await pg.waitForTimeout(500); await pg.evaluate(() => [...document.querySelectorAll('.gmtask-ov button')].find(b => /انكتبت بالغلط/.test(b.innerText)).click()); };   // (seq 3126) سحبة: رجعت ولّا غلط؟
  // بلا سبب ⇐ ما في شي
  await pg.click('[data-rev="7801"]'); await wrong(); await reason('');
  let d = await H.call('/__dump', undefined, 'GET');
  ok(!(d.branch_transfers || []).some(t => t.type === 'reversal'), 'بلا سبب ⇐ ولا كتابة');
  // عكس remit 50
  await pg.evaluate(() => { const x = document.getElementById('st-moves'); if (x) x.open = true; });
  await pg.click('[data-rev="7801"]'); await wrong(); await reason('سحب مكرّر بالغلط');
  d = await H.call('/__dump', undefined, 'GET');
  const rv = (d.branch_transfers || []).filter(t => t.type === 'reversal');
  ok(rv.length === 1 && rv[0].kind === 'reversal:7801' && Number(rv[0].amount) === 50 && /سحب مكرّر/.test(rv[0].note || ''), 'عكس remit 50 ⇐ صفّ reversal:7801 بالسبب');
  const b1 = await bal();
  ok(Math.abs(b1 - b0 - 50) < 0.01, 'الصندوق رجع +50: ' + b0 + ' ⇐ ' + b1);
  ok((d.branch_transfers || []).some(t => t.id === 7801), 'الأصل ما انحذف');
  const struck = await pg.evaluate(() => { const x = document.getElementById('st-moves'); if (x) x.open = true; return x ? x.innerText : ''; });
  ok(/معكوسة/.test(struck) && !(await pg.$('[data-rev="7801"]')), 'السجلّ بيعرض الأصل «معكوسة» وبلا زرّ عكس تاني');
  // عكس مرّتين (من جهاز تاني) ⇐ مرفوض
  await pg.evaluate(() => { allTransfers = allTransfers.filter(t => t.type !== 'reversal'); });
  const p2 = pg.evaluate(() => GMTSettlements.reverseMove(7801)); await wrong(); const m2 = await reason('مرّة تانية'); await p2.catch(() => {});
  d = await H.call('/__dump', undefined, 'GET');
  ok((d.branch_transfers || []).filter(t => t.type === 'reversal').length === 1 && /انعكست قبل/.test(m2), JSON.stringify((d.branch_transfers || []).filter(t => t.type === 'reversal').map(t => [t.id, t.kind])) + ' ' + 'عكس تاني من جهاز قديم ⇐ مرفوض: ' + m2.slice(0, 50));
  // عكس comm_box ⇐ عمولة موجبة unpay
  await pg.evaluate((bk) => GMTSettlements.open(bk), BK); await pg.waitForTimeout(600);
  await pg.evaluate(() => { const x = document.getElementById('st-moves'); if (x) x.open = true; });
  await pg.click('[data-rev="7802"]'); await reason('العمولة ما انقبضت فعلاً');
  d = await H.call('/__dump', undefined, 'GET');
  const un = (d.invoice_commissions || []).filter(c => c.origin_key === 'unpay:7802');
  ok(un.length === 1 && Number(un[0].amount) === 20 && un[0].paid === false && un[0].approved === true, 'عكس comm_box ⇐ عمولة 20 رجعت دين (unpay:7802)');
  ok((d.branch_transfers || []).some(t => t.kind === 'reversal:7802'), 'وصفّ reversal:7802');
  /* (seq 3126 «رجّعنا له الـ100 ولسّا بيطلع إنّا ساحبين منه») رجّعت المصاري فعلاً */
  const s0 = await bal(); await pg.evaluate((bk) => GMTSettlements.open(bk), BK); await pg.waitForTimeout(600); await pg.evaluate(() => { const x = document.getElementById('st-moves'); if (x) x.open = true; });
  await pg.click('[data-rev="7803"]'); await pg.waitForTimeout(500); await pg.evaluate(() => [...document.querySelectorAll('.gmtask-ov button')].find(b => /رجّعت المصاري/.test(b.innerText)).click()); await pg.waitForTimeout(1800);
  d = await H.call('/__dump', undefined, 'GET'); const bk = (d.branch_transfers || []).filter(t => t.kind === 'reversal:7803');
  ok(bk.length === 1 && bk[0].method === 'cash_back' && Number(bk[0].amount) === 30 && await bal() === s0 + 30, 'رجّعت المصاري ⇐ بلا سؤال «ليش»، والصندوق +30');
  const st = await pg.evaluate((b) => { const R = GMTSettlements.statementRows(b, ''), M = GMTSettlements.statementMonth(R, 'ALL'), e = document.createElement('div'); e.innerHTML = GMTSettlements.cashHtml(R, { period: 'all', self: true }); return { t: e.innerText || e.textContent, bal: R.box, exp: R.expected, inn: M.inSum, out: M.outSum, back: (M.cats.back || {}).sum }; }, BK);
  ok(/الإدارة سحبت من الصندوق — ورجّعتها \d\d\/\d\d/.test(st.t) && /الإدارة رجّعت المصاري لصندوقك/.test(st.t) && st.back === 30, 'الكشف: السحبة ظاهرة ومكتوب إيمتى رجعت، والترجيع سطر لحاله');
  ok(Math.abs(st.bal - st.exp) < 0.01 && Math.abs(st.inn - st.out - st.bal) < 0.01, 'داخل − طالع = الصندوق ' + JSON.stringify([st.inn, st.out, st.bal]));
  ok(!errs.filter(e => !/404|400|Failed|favicon|ERR_/.test(e)).length, 'بلا أخطاء JS');
  await browser.close();
  console.log(fail ? 'FAIL ' + fail + ' / ' + (pass + fail) : 'ALL PASS (' + pass + ')');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
