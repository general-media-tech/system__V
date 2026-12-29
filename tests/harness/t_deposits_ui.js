// (ACC-D03 · ACC-D11 تذكير) الودائع بتبويب الديون — ٣٩٠ و١٣٦٦: الجدول مو موجود ⇒ هدوء تامّ · إضافة · ضغطتين = سجلّ واحد · دفع · سحب · نسبة · عكس · الصندوق مرّة وحدة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const NOISE = /status of (400|503)|Failed to load resource/;
const get = (t, q) => H.call('/rest/v1/' + t + (q ? '?' + q : ''), undefined, 'GET');
const SHOT = process.env.SHOT_DIR; const shot = (pg, n, f) => SHOT ? pg.screenshot({ path: SHOT + '/' + n + '.png', fullPage: !!f }) : null;
const UNIQ = { missing: [], unique_cols: { gmt_deposit_events: ['id', 'ref_event'], gmt_deposits: ['id'] } };
const pad = n => String(n).padStart(2, '0');
(async () => {
  const boot = async (W, tab = 'debts', pre) => {
    const o = await H.open('admin_pos.html', { init: H.ADMIN_INIT + ';' + (pre || ''), w: W, h: W < 500 ? 844 : 900, mobile: W < 500, wait: 5500 });
    await o.pg.evaluate(t => switchTab(t, 'fin'), tab); await o.pg.waitForTimeout(600); return o;
  };
  const fill = async (pg, v) => { for (const k of Object.keys(v)) { const s = '#gdp-' + k; if (await pg.evaluate(x => document.querySelector(x).tagName === 'SELECT', s)) await pg.selectOption(s, v[k]); else await pg.fill(s, v[k]); } };
  const err = pg => pg.evaluate(() => (document.querySelector('[data-dep-err]') || {}).textContent || '');
  const what = pg => pg.evaluate(() => (document.querySelector('[data-dep-what]') || {}).textContent || '');
  const over = pg => pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const txt = (pg, s) => pg.evaluate(x => (document.querySelector(x) || {}).textContent, s);
  const saved = pg => pg.waitForFunction(() => !document.querySelector('[data-dep-save]'), null, { timeout: 8000 });

  for (const W of [390, 1366]) {
    // ── أ) الجدول مو موجود ──
    await H.seed(); await H.call('/__opts', Object.assign({}, UNIQ, { missing: ['gmt_deposits', 'gmt_deposit_events'] }));
    const today = await (async () => { const d = new Date(); return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Damascus' }).format(d); })();
    const add = n => new Date(Date.parse(today + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
    let A = await boot(W, 'debts', 'window.__sent=[];');
    const m0 = await A.pg.evaluate(() => ({ s: GMTDeposits.status(), sec: document.getElementById('gdep-sec').innerHTML, due: document.getElementById('gdue-sec').innerHTML, l: GMTDeposits.liability(), t: document.body.innerText.includes('ودائع بربح') }));
    ok(m0.s === 'missing' && m0.sec === '' && m0.due === '' && m0.l === null && !m0.t, W + ': الجدول مو موجود ⇒ البطاقة مخفيّة وولا رقم: ' + JSON.stringify(m0));
    const vis = await A.pg.evaluate(async () => await GMTNotify.items.find(x => x.id === 'deposits_due').run()); ok(vis.n === 0 && !vis.err, W + ': التذكير صفر بلا خطأ: ' + JSON.stringify(vis));
    /* شاهد مضادّ: نفس الـ404 بلا gmtMaybeMissing بينسجّل حرج ⇒ الفحص مو فاضي */
    await A.pg.evaluate(async () => { await fetch(GMT_DB.MAIN.url + '/rest/v1/nonexistent_tbl?select=id', { headers: { apikey: GMT_DB.MAIN.key } }); }); await A.pg.waitForTimeout(1500);
    const tel = JSON.stringify(await get('gmt_telemetry')); ok(/nonexistent_tbl/.test(tel) && !/gmt_deposit/.test(tel), W + ': ولا «خطأ حرج» مسجّل عن الودائع (والشاهد المضادّ انسجّل)');
    ok(!A.errs.filter(e => !NOISE.test(e)).length, W + ': بلا أخطاء JS والجدول مو موجود ' + A.errs.filter(e => !NOISE.test(e)).slice(0, 2).join('|'));
    ok(A.reqs.filter(r => /gmt_deposit/.test(r)).length === 0, W + ': ولا تنبيه تيليغرام');
    const nProbe = A.r404.filter(u => /gmt_deposits\?/.test(u)).length; await A.pg.evaluate(async () => { await loadManualDebts(); await loadManualDebts(); }); ok(nProbe <= 2 && A.r404.filter(u => /gmt_deposits\?/.test(u)).length === nProbe, W + ': السؤال عن الجدول ما بينعاد بنفس الصفحة (' + nProbe + ')');
    await A.browser.close();

    // ── ب) الجدول موجود ──
    await H.seed(); await H.call('/__opts', UNIQ);
    await H.call('/rest/v1/gmt_manual_debts', [{ direction: 'i_owe', person_name: 'دائن تجريبي', amount: 40, settled: false, due_date: add(-2), created_at: '2026-10-01T10:00:00Z' }, { direction: 'owed_to_me', person_name: 'مدين تجريبي', amount: 15, settled: false, due_date: add(2), created_at: '2026-10-01T10:00:00Z' }, { direction: 'owed_to_me', person_name: 'بعيد', amount: 15, settled: false, due_date: add(20), created_at: '2026-10-01T10:00:00Z' }]);
    let B = await boot(W); let pg = B.pg;
    ok(/ما في ودائع مسجّلة/.test(await txt(pg, '[data-dep-card]') || '') && await pg.evaluate(() => GMTDeposits.liability()) === null, W + ': موجود وفاضي ⇒ البطاقة بزرّ «وديعة جديدة» وولا رقم بالميزانية');
    const due = await pg.evaluate(() => [...document.querySelectorAll('[data-due]')].map(x => x.innerText.replace(/\s+/g, ' '))); ok(due.length === 2 && /دائن تجريبي.*متأخّر 2 يوم/.test(due[0]) && /مدين تجريبي.*بعد 2/.test(due[1]), W + ': «مستحقّات قريبة»: المتأخّر أوّلاً ثمّ القريب، بلا البعيد: ' + JSON.stringify(due));
    await pg.click('[data-due-go^="debt"]'); await pg.waitForTimeout(400); ok(await pg.evaluate(() => document.querySelectorAll('[data-debt-row]').length === 1 && document.querySelector('[data-gd-q]').value === 'دائن تجريبي'), W + ': «افتح» بيوصّل للدين نفسه'); await pg.evaluate(() => { GMTDebts.setFilter({ q: '' }); renderDebts(); });

    // نموذج جديد: رفض واضح + «شو بيصير؟» قبل الحفظ
    const cash0 = await pg.evaluate(() => gmtRefreshBox().cash);
    await pg.click('[data-dep-new]'); await pg.waitForSelector('[data-dep-save]');
    await fill(pg, { name: 'مودِع تجريبي', amount: '1000', rate: '7' }); await pg.click('[data-dep-save]');
    ok(/دخل المال الصندوق/.test(await err(pg)), W + ': ما جاوب «دخل الصندوق؟» ⇒ رسالة واضحة وما بينحفظ');
    await fill(pg, { name: 'دائن تجريبي' }); ok(/انتبه.*40\.00\$.*مرّتين/.test(await what(pg)), W + ': مسجّل إله دين «إلو عندي» بنفس الاسم ⇒ تنبيه «رح تنحسب مرّتين»'); await fill(pg, { name: 'مودِع تجريبي' });
    await fill(pg, { cash: 'admin' }); const w1 = await what(pg);
    ok(/1000\.00\$/.test(w1) && /مو ربح ولا رأس مال/.test(w1) && /70\.00\$/.test(w1) && /الصندوق بيزيد/.test(w1), W + ': «شو بيصير؟» حيّ: ' + w1.slice(0, 130)); await shot(pg, 'new-' + W);
    ok(await pg.evaluate(() => !!document.querySelector('[data-gmt-modal] [data-dep-save]')) && await over(pg) <= 0, W + ': النافذة بـdata-gmt-modal وبلا تمرير أفقي');
    await pg.evaluate(() => { const b = document.querySelector('[data-dep-save]'); b.click(); b.click(); b.click(); }); await saved(pg); await pg.waitForTimeout(500);
    const dp = await get('gmt_deposits'), ev = await get('gmt_deposit_events'), mv = await get('gmt_fin_moves');
    ok(dp.length === 1 && ev.length === 3 && mv.length === 1 && mv[0].kind === 'other_in' && mv[0].amount === 1000 && mv[0].ref === 'dep:' + ev.find(e => e.kind === 'deposit').id, W + ': ٣ كبسات عالحفظ ⇒ وديعة وحدة + ٣ أحداث + حركة صندوق وحدة: ' + [dp.length, ev.length, mv.length]);
    ok(await pg.evaluate(() => gmtRefreshBox().cash) === cash0 + 1000, W + ': صندوق الإدارة زاد 1000 مرّة وحدة');
    ok(await pg.evaluate(() => GMTLedger.profit({ invoices: allInvoices, comm: allComm, expenses: allExpenses, isExcluded: isExcludedBranch }, null, invCost).profit) === 0 && (await get('gmt_expenses')).length === 0, W + ': مو إيراد ولا مصروف');
    ok(await txt(pg, '[data-dep-total]') === '1000.00$' && await over(pg) <= 0, W + ': البطاقة 1000 بلا تمرير أفقي');
    await B.browser.close();

    // ── ج) وديعة من ٥ أشهر + فتح الصفحة مرّات ──
    await H.seed(); await H.call('/__opts', UNIQ);
    const t = new Date(today + 'T12:00:00Z'), y = t.getUTCFullYear(), mo = t.getUTCMonth(), day = Math.min(t.getUTCDate(), 28), s0 = new Date(Date.UTC(y, mo - 5, day)).toISOString().slice(0, 10), idOf = n => '00000000-0000-4000-8000-0000000000' + pad(n);
    await H.call('/rest/v1/gmt_deposits', { id: idOf(1), person_name: 'مودِع <b>قديم</b>', phone: '0900000000', pay_day: day, created_at: '2026-01-01T00:00:00Z' });
    await H.call('/rest/v1/gmt_deposit_events', [{ id: idOf(2), kind: 'deposit', amount: 1000 }, { id: idOf(3), kind: 'rate', amount: 0, rate_pct: 7 }, { id: idOf(4), kind: 'mode', amount: 0, payout_mode: 'accumulate' }].map(e => Object.assign({ deposit_id: idOf(1), at: s0, created_at: '2026-01-01T00:00:00Z' }, e)));
    await H.call('/rest/v1/gmt_fin_moves', { id: idOf(9), kind: 'other_in', amount: 5000, box: 'admin', at: today, voided: false, note: 'رصيد تجربة' });
    let C1 = await boot(W), C2 = await boot(W); await C1.pg.evaluate(async () => { for (let i = 0; i < 3; i++) await loadManualDebts(); }); await C2.browser.close(); pg = C1.pg; await pg.evaluate(() => renderDebts()); await pg.waitForTimeout(300);
    const acc = (await get('gmt_deposit_events')).filter(e => e.kind === 'accrue'); ok(acc.length === 5 && new Set(acc.map(a => a.period_key)).size === 5 && acc.every(a => a.amount === 70), W + ': جهازين + ٤ فتحات ⇒ ٥ استحقاقات بس (70 لكلّ شهر): ' + acc.length);
    ok(await txt(pg, '[data-dep-total]') === '1350.00$' && /1000\.00\$ \(بيربح\).*350\.00\$ \(ما بتربح\)/.test((await txt(pg, '[data-dep-parts]')).replace(/\s+/g, ' ')), W + ': المجموع 1350 أوّلاً وتحته الأصل (بيربح) + الأرباح (ما بتربح)');
    ok(await pg.evaluate(() => !document.querySelector('[data-dep-card] [data-dep] b b') && document.querySelector('[data-dep]').innerText.includes('<b>قديم</b>')), W + ': الاسم من القاعدة مهرَّب (esc)'); await shot(pg, 'list-' + W, true);

    // سحب 500: الأرباح أوّلاً ثمّ الأصل + ضياع الردّ ⇒ ما بيتكرّر
    await pg.click('[data-dep-out]'); await pg.waitForSelector('[data-dep-save]'); await fill(pg, { amount: '9999' }); await pg.click('[data-dep-save]'); ok(/بس/.test(await err(pg)), W + ': أكتر من اللي إله ⇒ ' + await err(pg));
    await fill(pg, { amount: '500' }); const w2 = await what(pg); ok(/من أرباحه 350\.00\$/.test(w2) && /من الأصل 150\.00\$/.test(w2) && /850\.00\$/.test(w2) && /بينقص 500/.test(w2), W + ': شرح السحب قبل الحفظ: ' + w2.slice(0, 150)); await shot(pg, 'out-' + W);
    await H.call('/__opts', { drop_reply: ['gmt_deposit_events'] }); await pg.click('[data-dep-save]'); await saved(pg); await pg.waitForTimeout(500);
    let E = await get('gmt_deposit_events'); const outs = E.filter(e => e.kind === 'pay_profit' || e.kind === 'withdraw'); ok(outs.length === 2 && outs.find(e => e.kind === 'pay_profit').amount === 350 && outs.find(e => e.kind === 'withdraw').amount === 150, W + ': الردّ ضاع ⇒ الحدثين انكتبوا مرّة وحدة: ' + outs.length);
    let F = (await get('gmt_fin_moves')).filter(f => /^dep/.test(f.ref || '')); ok(F.length === 2 && F.every(f => f.kind === 'other_out') && F.reduce((s, f) => s + f.amount, 0) === 500, W + ': الصندوق طلع منه 500 (حركتين مربوطتين)');
    ok(await txt(pg, '[data-dep-total]') === '850.00$', W + ': بيضلّ إله 850');

    // الكشف: عكس السحب بسبب
    await pg.click('[data-dep-stmt]'); await pg.waitForSelector('#gdp-stmt [data-ev]'); const st = await pg.evaluate(() => ({ t: document.querySelector('[data-stmt-total]').textContent, d: [...document.querySelectorAll('#gdp-stmt [data-ev-kind]')].map(x => x.getAttribute('data-ev-kind')) }));
    ok(st.t === '850.00$' && st.d.slice(0, 2).sort().join() === 'pay_profit,withdraw' && st.d.slice(-3).sort().join() === 'deposit,mode,rate' && await over(pg) <= 0, W + ': الكشف: المجموع فوق والأحدث أوّلاً، بلا تمرير أفقي'); await shot(pg, 'stmt-' + W);
    await pg.click('#gdp-stmt [data-ev-kind="withdraw"] [data-st-rev]'); await pg.waitForSelector('[data-dep-save]'); await pg.click('[data-dep-save]'); ok(/السبب/.test(await err(pg)), W + ': العكس بلا سبب ⇒ مرفوض'); await fill(pg, { why: 'سحب مسجّل غلط' }); await pg.click('[data-dep-save]'); await saved(pg); await pg.waitForTimeout(500);
    F = (await get('gmt_fin_moves')).filter(f => /^dep/.test(f.ref || '')); ok(F.length === 2 && F.filter(f => f.voided).length === 1 && F.find(f => f.voided).amount === 150 && /سحب مسجّل غلط/.test(F.find(f => f.voided).void_reason) && await txt(pg, '[data-stmt-total]') === '1000.00$', W + ': العكس ⇒ الأصل رجع 1000 وحركة الصندوق تبعه انلغت بس'); E = await get('gmt_deposit_events'); ok(E.filter(e => e.kind === 'withdraw').length === 1 && E.filter(e => e.kind === 'reverse').length === 1, W + ': ما انحذف شي — حدث عكس فوقه');
    await pg.evaluate(() => document.querySelector('#gdp-stmt [data-gmt-modal-x]').click());
    await pg.click('[data-dep-stmt]'); await pg.click('#gdp-stmt [data-ev-kind="pay_profit"] [data-st-rev]'); await pg.waitForSelector('[data-dep-save]'); await fill(pg, { why: 'تجربة' }); await pg.click('[data-dep-save]'); await saved(pg); await pg.waitForTimeout(500); await pg.evaluate(() => document.querySelector('#gdp-stmt [data-gmt-modal-x]').click());
    ok(await txt(pg, '[data-dep-total]') === '1350.00$', W + ': عكس دفع الربح ⇒ رجع 1350');

    // نسبة بتاريخ قديم ⇒ الأثر ظاهر قبل الحفظ والاستحقاقات بتتصحّح بصفوف جديدة
    const cut = new Date(Date.UTC(y, mo - 2, day)).toISOString().slice(0, 10); await pg.evaluate(() => { document.querySelector('[data-dep] details').open = true; }); await shot(pg, 'more-' + W); await pg.click('[data-dep-rate]'); await pg.waitForSelector('[data-dep-save]'); await fill(pg, { v: '5', at: cut });
    const w3 = await what(pg); ok(/التاريخ قديم/.test(w3) && /310\.00\$ بدل 350\.00\$/.test(w3), W + ': تغيير بتاريخ قديم بيقول شو رح يتغيّر: ' + w3.slice(0, 170)); await pg.click('[data-dep-save]'); await saved(pg); await pg.waitForTimeout(500);
    E = await get('gmt_deposit_events'); const fx = E.filter(e => e.kind === 'accrue' && e.rev_no === 1); ok(fx.length === 2 && fx.every(e => e.amount === 50 && e.before.amount === 70) && await txt(pg, '[data-dep-total]') === '1310.00$', W + ': شهرين تصحّحوا 70 ⇐ 50 بصفوف جديدة · المجموع 1310');

    // «يُصرف شهرياً» من تاريخ قديم ⇒ بيطلع بالمستحقّات وبالتذكير
    await pg.evaluate(() => { document.querySelector('[data-dep] details').open = true; }); await pg.click('[data-dep-mode]'); await pg.waitForSelector('[data-dep-save]'); await fill(pg, { v: 'monthly', at: cut }); await pg.click('[data-dep-save]'); await saved(pg); await pg.waitForTimeout(500);
    const dn = await pg.evaluate(async () => ({ card: document.querySelectorAll('[data-due^="00000000"]').length, n: (await GMTNotify.items.find(x => x.id === 'deposits_due').run()).n })); ok(dn.card === 3 && dn.n === 3, W + ': الربح غير المدفوع بـ«مستحقّات قريبة» وبلوحة «ينتظرك» بنفس العدد: ' + JSON.stringify(dn));

    // دفع من جيبي ⇒ الصندوق ما بيتغيّر
    const c1 = await pg.evaluate(() => gmtRefreshBox().cash); await pg.click('[data-dep-pay]'); await pg.waitForSelector('[data-dep-save]'); await fill(pg, { amount: '10', cash: 'owner' }); await pg.click('[data-dep-save]'); await saved(pg); await pg.waitForTimeout(600);
    F = (await get('gmt_fin_moves')).filter(f => /^dep/.test(f.ref || '') && !f.voided && f.amount === 10); ok(F.map(f => f.kind).sort().join() === 'other_out,owner_in' && await pg.evaluate(() => gmtRefreshBox().cash) === c1, W + ': «من جيبي» = ضخّ + دفع ⇒ الصندوق نفسه');
    // إلغاء حركة الصندوق من برّا الوديعة ممنوع
    await pg.evaluate(id => accFinMoveVoid(id), F[0].id); await pg.waitForTimeout(300); ok(!(await get('gmt_fin_moves', 'id=eq.' + F[0].id))[0].voided, W + ': حركة وديعة ما بتنلغى من «حركات الصندوق» — من كشف الوديعة بس');

    // الميزانية وبطاقة الربح
    await pg.evaluate(() => { switchTab('accounting'); }); await pg.waitForTimeout(900); const fc = await txt(pg, '[data-fin-cost]'); ok(/كلفة التمويل/.test(fc || '') && / 50\.00\$/.test(fc), W + ': المحاسبة: كلفة تمويل هالشهر (50) سطر مستقلّ: ' + (fc || '').slice(0, 110));
    await pg.evaluate(() => openBooks()); await pg.waitForSelector('[data-bk-tab="pos"]', { timeout: 9000 }); await pg.click('[data-bk-tab="pos"]'); await pg.waitForTimeout(300); const fb = await txt(pg, '[data-bk-financing]'); ok(/ودائع/.test(fb || '') && /1,300\.00/.test(fb), W + ': الميزانية: «علينا» فيها الودائع 1300: ' + fb); await shot(pg, 'books-' + W); ok(await over(pg) <= 0, W + ': الميزانية بلا تمرير أفقي');
    ok(!C1.errs.filter(e => !NOISE.test(e)).length, W + ': بلا أخطاء JS بكلّ الرحلة ' + C1.errs.filter(e => !NOISE.test(e)).slice(0, 3).join(' | '));
    if (process.env.DUMP) require('fs').writeFileSync(process.env.DUMP + '-' + W + '.json', JSON.stringify({ d: await get('gmt_deposits'), e: await get('gmt_deposit_events'), f: await get('gmt_fin_moves') }));
    await C1.browser.close();

    // ── د) القاعدة وقعت ⇒ مو «صفر» ──
    await H.seed(); await H.call('/__opts', UNIQ); const D = await H.open('admin_pos.html', { w: W, h: 844, mobile: W < 500, wait: 300 }); await D.ctx.route('**/rest/v1/gmt_deposits**', r => r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"x"}' })); await D.pg.reload(); await D.pg.waitForTimeout(5500); await D.pg.evaluate(() => switchTab('debts', 'fin')); await D.pg.waitForTimeout(500);
    ok(await D.pg.evaluate(() => (!!document.querySelector('[data-dep-error]') || /ما قدرنا نحمّل: [^\n]*الديون/.test(document.getElementById('app-content').innerText)) && GMTDeposits.liability().error === true), W + ': فشل القراءة ⇒ «ما تحمّلت — مو يعني صفر» والميزانية بتعرف'); await D.browser.close();
  }
  await H.call('/__opts', { missing: [], unique_cols: {} });
  console.log('\n' + (fails ? '✘ فشل ' + fails : '✔ نجح الكلّ') + ' — ' + pass + ' فحص'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
