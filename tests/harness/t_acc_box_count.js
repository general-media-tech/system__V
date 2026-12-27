// (ACC-F21 · seq 2505) بروفة «جرد الصناديق»: عدّ بالعملتين ⇐ اعتماد ⇐ الرصيد = المعدود بالزبط · الربح ما تغيّر · بلا تكرار · تراجع · مسكّر قبل 1/1/2027
const H = require('./h.js'); let fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
const at = '2026-12-10T10:00:00Z', iv = (id, bk, t) => ({ id, inv_number: 'B-' + id, branch_key: bk, total: t, paid_amount: t, remaining_amount: 0, payment_status: 'paid', customer_name: 'ز', sale_type: 'نقدي', created_at: at });
(async () => {
  await H.seed(); await H.call('/rest/v1/inv_columns', [{ key_name: 'homs', display_name: 'حمص', col_type: 'number', is_branch: true, include_in_total: true, show_form: true, show_table: true, sort_order: 5 }]); await H.call('/rest/v1/invoices', [iv(9601, 'daraa', 150), iv(9602, 'homs', 100)]);
  await H.call('/rest/v1/branch_transfers', [{ id: 'abababab-0000-4000-8000-000000000001', branch_key: 'homs', type: 'remit', kind: 'advance', status: 'received', amount: 130, created_at: at, transfer_number: 'T1' }]);
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
  await pg.evaluate(() => { window.GMT_FIN = Object.assign({}, window.GMT_FIN, { cashFrom: '2026-12-01', cashOpening: 0 }); if (window.GMTFx) GMTFx.rate = () => 140; switchTab('accounting'); }); await pg.waitForTimeout(700);
  const st = () => pg.evaluate(() => ({ main: GMTLedger.liveCash(accLctx()).cash, daraa: GMTSettlements.statementRows('daraa', '').box, homs: GMTSettlements.statementRows('homs', '').box, profit: GMTLedger.profit(accLctx(), null, () => ({ cost: 0, known: true })).profit }));
  const card = (k) => `[data-bc="${k}"]`, T = (s) => pg.evaluate((q) => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }, s);
  const fill = async (k, f, v) => { await pg.fill(`${card(k)} [data-f="${f}"]`, String(v)); await pg.dispatchEvent(`${card(k)} [data-f="${f}"]`, 'change'); await pg.waitForTimeout(250); };
  const press = async (sel) => { await pg.click(sel); await pg.waitForTimeout(1600); if (await pg.$('.gmtask-ov')) throw new Error('طلع سؤال — لازم فوراً + تراجع (SH-F08)'); };
  const bar = async () => { await pg.click('[data-gmt-undo-bar] [data-u]'); await pg.waitForTimeout(1600); };
  // قبل السنة الجديدة: بتجرّب وما بتعتمد
  ok(await pg.evaluate(() => !!document.querySelector('[data-box-count]')), 'الزرّ بالمحاسبة'); await pg.evaluate(() => accBoxCount({ now: () => '2026-12-28' })); await pg.waitForSelector(card('homs'));
  await fill('daraa', 'usd', 100); await fill('daraa', 'syp', 7000);
  ok(await pg.evaluate(() => document.querySelector('[data-bc="daraa"] [data-bc-ok]').disabled && !!document.querySelector('[data-bc-early]')), 'الاعتماد مسكّر قبل 01/01/2027'); ok(/7,000 ليرة ÷ 140 = \$150\.00/.test(await T(card('daraa'))) && /مطابق/.test(await T(card('daraa'))), 'دولار + ليرة: 100 + 7000 ÷ 140 = 150: ' + (await T(card('daraa'))).slice(0, 260));
  await pg.selectOption(card('daraa') + ' [data-f="old"]', '1'); await fill('daraa', 'syp', 700000); ok(/= \$150\.00/.test(await T(card('daraa'))), 'الليرة القديمة ÷ 100');
  // يوم الجرد
  await pg.evaluate(() => accBoxCount({ now: () => '2027-01-01' })); await pg.waitForSelector(card('homs')); ok(await pg.$eval(card('daraa') + ' [data-f="syp"]', e => e.value) === '700000', 'العدّ محفوظ مسوّدة وبيرجع');
  const b0 = await st(); await fill('homs', 'usd', 25); await fill('_main', 'usd', 640); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '-count.png' });
  ok(b0.homs === -30 && /الإدارة سحبت زيادة \$30\.00/.test(await T(card('homs'))) && /زيادة \$55\.00/.test(await T(card('homs'))), 'صندوق مسجَّل بالسالب ⇐ كلام + فرق 55: ' + (await T(card('homs'))).slice(0, 200));
  await press(card('homs') + ' [data-bc-ok]'); await press(card('daraa') + ' [data-bc-ok]'); await press(card('_main') + ' [data-bc-ok]'); const a = await st();
  ok(a.homs === 25 && a.daraa === 150 && a.main === 640, 'بعد الاعتماد الرصيد = المعدود بكلّ صندوق ' + JSON.stringify(a)); ok(a.profit === b0.profit, 'الربح ما تغيّر');
  let tr = await H.call('/rest/v1/branch_transfers?kind=eq.opening_diff', undefined, 'GET'); ok(tr.length === 1 && tr[0].branch_key === 'homs' && Number(tr[0].amount) === -55 && /^OPEN-20270101-homs-0$/.test(tr[0].transfer_number), 'سطر فرق واحد (المطابق بلا سطر) ' + JSON.stringify(tr.map(t => [t.branch_key, t.amount, t.transfer_number])));
  ok(/فرق افتتاحي/.test(await pg.evaluate(() => GMTSettlements.cashHtml(GMTSettlements.statementRows('homs', ''), { period: 'all' }))), 'مكتوب بالكشف «فرق افتتاحي»');
  ok(await pg.evaluate(() => document.querySelectorAll('[data-bc-done]').length) === 3 && !(await pg.$(card('homs') + ' [data-bc-ok]')), 'المعتمد ما بينعتمد مرّة تانية'); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '-count2.png' });
  await press(card('homs') + ' [data-bc-undo]'); await press(card('_main') + ' [data-bc-undo]'); const u = await st(); tr = await H.call('/rest/v1/branch_transfers?kind=eq.opening_diff', undefined, 'GET');
  ok(u.homs === -30 && u.main === b0.main && tr[0].status === 'cancelled', 'التراجع بيرجّع القديم، والسطر ملغى مو ممسوح ' + JSON.stringify(u));
  /* (SH-F08) شريط «↶ تراجع»: بيرجّع التراجع (اعتماد من جديد) وبيرجّع الاعتماد — بالصندوقين */
  await bar(); ok((await st()).main === 640, 'شريط التراجع بعد إلغاء الاعتماد ⇒ رجع الاعتماد (المركزي)');
  await press(card('homs') + ' [data-bc-ok]'); ok((await st()).homs === 25, 'وبينعتمد من جديد بعد التراجع');
  await bar(); const z = await st(); tr = await H.call('/rest/v1/branch_transfers?kind=eq.opening_diff', undefined, 'GET');
  ok(z.homs === -30 && z.profit === b0.profit && tr.length === 2 && tr.every(x => x.status === 'cancelled'), 'شريط التراجع بعد الاعتماد ⇒ الرصيد متل قبل والسطور ملغاة ' + JSON.stringify(z));
  ok(await pg.evaluate(() => { const e = document.getElementById('gmt-boxcount'); return !(e.innerText.match(/\p{Extended_Pictographic}/gu)) && document.documentElement.scrollWidth <= innerWidth + 1; }), 'بلا إيموجي وبلا تمرير عرضي');
  const real = errs.filter(e => !/status of|Failed to load|favicon/.test(e)); ok(!real.length, 'بلا أخطاء JS ' + real.slice(0, 2).join('|'));
  await browser.close(); console.log(fails ? `FAIL ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message.slice(0, 400)); process.exit(1); });
