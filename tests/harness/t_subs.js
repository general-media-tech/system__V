// (ACC-D05 · المالك س1179) الاشتراكات والمصاريف المتكرّرة — gmt-subs.js
//  ① حساب صافٍ: موعد 31 بشهر قصير · سنوي · توقيف/إلغاء · سعر جديد من الدورة الجاية · تشابه
//  ② حيّ (٣٩٠ و١٣٦٦): إضافة · غير مدفوع ما بيمسّ رقم · ضغطتين/جهازين ⇒ مصروف واحد · من جيبي ⇒ الصندوق ثابت والمستحقّ بيزيد · إلغاء ثمّ إعادة دفع · جهازين بنفس القائمة · الجرس
//  لقطات: SHOTS=<مجلّد>
const H = require('./h.js');
global.window = globalThis; require('../../gmt-ledger.js'); const S = require('../../gmt-subs.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const J = JSON.stringify, UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/;
const sub = o => Object.assign({ id: 's1', name: 'خدمة تجربة', cycle: 'month', day: 31, start: '2026-01-31', payer: 'pocket', states: [], skips: {}, prices: [{ from: '2026-01', amount: 20, currency: 'usd' }] }, o);
/* ── ① ── */
{
  const seq = S.schedule(sub(), {}, '2026-04-15').map(x => x.due);
  ok(J(seq) === J(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']), 'يوم 31 ⇒ آخر يوم بالشهر القصير ← ' + seq.join(' '));
  ok(S.dueOf(sub(), '2028-02') === '2028-02-29', 'شباط كبيس ⇒ 29');
  const st = S.schedule(sub({ day: 10, start: '2026-04-10' }), {}, '2026-05-10').map(x => x.ym + x.state + x.remind);
  ok(J(st) === J(['2026-04latetrue', '2026-05duetrue', '2026-06nextfalse']), 'متأخّر · مستحقّ اليوم · القادم ← ' + st.join(' '));
  ok(S.schedule(sub({ day: 10, start: '2026-05-10' }), {}, '2026-05-07')[0].remind && !S.schedule(sub({ day: 10, start: '2026-05-10' }), {}, '2026-05-06')[0].remind, 'التذكير قبل 3 أيام بالضبط (مو 4)');
  ok(S.firstPeriod(sub({ day: 5, start: '2026-01-20' })) === '2026-02', 'يوم الاستحقاق قبل يوم البداية ⇒ أوّل دورة بالشهر الجاي');
  const y = S.schedule(sub({ cycle: 'year', day: 29, start: '2024-02-29' }), {}, '2026-03-01').map(x => x.due);
  ok(J(y) === J(['2024-02-29', '2025-02-28', '2026-02-28', '2027-02-28']), 'سنوي من 29 شباط ← ' + y.join(' '));
  const paid = { '2026-04': { live: { id: 1 }, voided: [] } };
  ok(!S.schedule(sub({ day: 10, start: '2026-04-10' }), paid, '2026-05-01').some(x => x.ym === '2026-04'), 'المدفوعة ما بتنطلب');
  const c1 = sub({ day: 10, start: '2026-04-10', states: [{ at: '2026-05-09', state: 'cancelled' }] });
  ok(J(S.schedule(c1, {}, '2026-08-01').map(x => x.ym)) === J(['2026-04']), 'إلغاء قبل التجديد ⇒ ولا دورة جديدة · القديمة غير المدفوعة بتضلّ ظاهرة');
  const p1 = sub({ day: 10, start: '2026-04-10', states: [{ at: '2026-05-01', state: 'paused' }, { at: '2026-07-01', state: 'active' }] });
  ok(J(S.schedule(p1, {}, '2026-07-15').map(x => x.ym)) === J(['2026-04', '2026-07', '2026-08']), 'توقيف ⇒ دورات التوقيف ما بتنطلب بعد الرجوع');
  const pr = sub({ day: 10, start: '2026-04-10', prices: [{ from: '2026-04', amount: 20, currency: 'usd' }, { from: '2026-06', amount: 25, currency: 'usd' }] });
  ok(J(S.schedule(pr, {}, '2026-06-01').map(x => x.price.amount)) === J([20, 20, 25]) && S.nextFrom(pr, '2026-05-10') === '2026-06', 'السعر الجديد من الدورة الجاية · المتأخّر بيضلّ بسعره');
  const e = (o) => Object.assign({ id: 'z', amount: 20, currency: 'usd', created_at: '2026-06-01T10:00:00Z', kind: 'تشغيلي', title: 'شي' }, o);
  ok(S.similar([e({ title: 'دفعة خدمة تجربة' })], sub(), 99, '2026-06-05').length === 1 && S.similar([e({ kind: 'اشتراك', amount: 20.5 })], sub(), 20, '2026-06-05').length === 1, 'تشابه: نفس الاسم · أو اشتراك بنفس المبلغ تقريباً');
  ok(!S.similar([e({}), e({ title: 'دفعة خدمة تجربة', voided: true }), e({ title: 'اشتراك: خدمة تجربة', note: '[SUB:s1:2026-05] ' }), e({ kind: 'اشتراك', title: 'اشتراك: غيره', note: '[SUB:s2:2026-06] ' }), e({ title: 'دفعة خدمة تجربة', created_at: '2026-01-01T10:00:00Z' })], sub(), 20, '2026-06-05').length, 'مو تشابه: مصروف عادي · ملغى · دورة تانية لنفس الاشتراك · اشتراك تاني بنفس السعر · قديم');
  const v = { amount: 20, currency: 'usd', date: '2026-06-05', src: 'owner' }, a = S.buildRow(sub(), '2026-06', v, 0), b = S.buildRow(sub(), '2026-06', v, 0), c = S.buildRow(sub(), '2026-06', v, 1), d = S.buildRow(sub(), '2026-07', v, 0);
  ok(a.id === b.id && a.id !== c.id && a.id !== d.id && UUID.test(a.id), 'المعرّف uuid حتميّ من (الاشتراك، الدورة، عدد الملغى) ← ' + a.id);
  /* (ACC-Y01② · seq 3197) يورو ⇒ الدفعة بالدولار على سعر يومها، والأصل مكتوب */
  const eu = S.buildRow(sub(), '2026-06', { amount: 20, currency: 'eur', rate: 1.17, date: '2026-06-05', src: 'box' }, 0); ok(eu.amount === 23.4 && eu.currency === 'usd' && eu.exchange_rate === null && /بالأصل 20\.00€ \(1€ = 1\.17\$\)/.test(eu.note) && GMTLedger.usd(eu) === 23.4, 'يورو: 20€ × 1.17 ⇒ 23.40$ ← ' + eu.note);
  ok(S.priceAt(sub({ prices: [{ from: '2026-01', amount: 20, currency: 'eur' }] }), '2026-06').currency === 'eur', 'السعر بيضلّ باليورو');
  const cols = ['id', 'branch_key', 'title', 'amount', 'currency', 'exchange_rate', 'note', 'is_general', 'approved', 'approved_at', 'created_at', 'voided', 'voided_at', 'voided_by', 'void_reason', 'category', 'created_by', 'kind', 'requested_by', 'nature'];
  ok(Object.keys(a).every(k => cols.includes(k)), 'كلّ عمود بينكتب موجود بـgmt_expenses الحيّة');
  const cl = GMTLedger.classify(Object.assign({}, a, { nature: null })); ok(GMTLedger.classify(a).nature === 'subscription' && cl.nature === 'subscription' && cl.paidBy === 'cash', 'الدفعة اشتراك (بالعمود أو بلاه) · والدفتر ما بيقرا «من جيبي» من النصّ (الضخّ المربوط بيعدّها مرّة)');
}
const nums = pg => pg.evaluate(async () => { const c = accLctx(), g = GMTLedger.ownerGrowth(c).total; return { cash: GMTLedger.liveCash(c).cash, owed: g.ownerBalance, exp: GMTLedger.profit(c, null, () => null).expenses, subs: g.paidSubs, dep: g.deposits }; });
const exps = async () => (await H.call('/rest/v1/gmt_expenses', undefined, 'GET')).filter(e => /\[SUB:/.test(e.note || ''));
const moves = async () => (await H.call('/rest/v1/gmt_fin_moves', undefined, 'GET')).filter(m => /^exp:/.test(m.ref || ''));
const ready = pg => pg.waitForFunction(() => document.querySelectorAll('.gmtask-ov').length === 1 && document.querySelector('.gmtask-ov.in'), null, { timeout: 8000 });
const gone = pg => pg.waitForFunction(() => !document.querySelector('.gmtask-ov'), null, { timeout: 8000 });
const set = (pg, label, v) => pg.evaluate(([label, v]) => { const lb = [...document.querySelectorAll('.gmtask-ov.in .gmtask-lb')].find(x => x.textContent.indexOf(label) === 0), el = lb.nextElementSibling; el.value = v; el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [label, v]);
const live = pg => pg.evaluate(() => (document.querySelector('.gmtask-ov.in [data-gmtask-live]') || {}).textContent || '');
const shot = async (pg, n) => { if (process.env.SHOTS) { await pg.waitForTimeout(350); await pg.screenshot({ path: process.env.SHOTS + '/' + n + '.png' }); } };
/* ── ② ── */
(async () => {
  for (const W of [390, 1366]) {
    await H.seed(); await H.call('/__opts', { pk_unique: ['gmt_expenses', 'gmt_fin_moves'], unique_cols: {}, reject_cols: [] });
    const O = { init: H.ADMIN_INIT, w: W, h: W < 500 ? 844 : 900, mobile: W < 500, wait: 6000 };
    const today = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10), ym = today.slice(0, 7);
    await H.call('/rest/v1/gmt_fin_moves', [{ kind: 'other_in', amount: 500, box: 'admin', at: today, voided: false, note: 'تجربة' }]);
    const { browser, ctx, pg, errs } = await H.open('admin_pos.html?tab=accounting&subs=1', O);
    await pg.waitForSelector('#gmt-subs [data-sub-add]', { timeout: 15000 });
    ok(true, W + ': الرابط ?tab=accounting&subs=1 بيفتح الشاشة · والقائمة فاضية (بلا أسماء مخترعة)');
    const n0 = await nums(pg);
    // إضافة
    await pg.click('[data-sub-add]'); await ready(pg); await set(pg, 'اسم', 'خدمة <b>تجربة</b>'); await set(pg, 'المبلغ', '20');
    ok(new RegExp('أوّل دورة: ' + today).test(await live(pg)), W + ': النموذج بيقول إيمتى أوّل دورة ← ' + (await live(pg)).replace(/\n/g, ' | ')); await shot(pg, 'sub_add_' + W);
    await pg.click('.gmtask-ov.in .gmtask-b.pri'); await gone(pg); await pg.waitForSelector('[data-sub]', { timeout: 8000 });
    const cfg = async () => JSON.parse((await H.call('/rest/v1/gmt_settings?key=eq.acc_subscriptions', undefined, 'GET'))[0].value);
    let D = await cfg(), id = D.items[0].id;
    ok(D.v === 1 && D.items.length === 1 && D.items[0].payer === 'pocket', W + ': انحفظ بمفتاح واحد بإصدار');
    ok(await pg.evaluate(() => !document.querySelector('[data-sub] b b') && /<b>تجربة<\/b>/.test(document.querySelector('[data-sub]').innerText)), W + ': الاسم بينعرض نصّاً (بلا HTML)');
    ok(J(await nums(pg)) === J(n0) && !(await exps()).length, W + ': مستحقّ وما اندفع ⇒ ولا رقم مالي تغيّر ولا مصروف انكتب');
    ok(/20\.00\$/.test(await pg.evaluate(() => document.querySelector('[data-subs-monthly]').innerText)) && /20\.00\$/.test(await pg.evaluate(() => document.querySelector('[data-subs-now]').innerText)), W + ': متوقّع بالشهر 20 · لازم يندفع هلّق 20');
    await pg.waitForFunction(() => document.querySelector('[data-subs-remind]'), null, { timeout: 8000 });
    ok(await pg.evaluate(() => document.querySelectorAll('[data-subs-remind]').length) === 1, W + ': بطاقة المحاسبة بتذكّر — مرّة وحدة للدورة');
    ok(await pg.evaluate(() => GMTNotify.items.find(i => i.id === 'subs_due').run().then(r => r.n)) === 1, W + ': جرس الإشعارات عدّها 1');
    await shot(pg, 'sub_list_' + W);
    // دفع من جيبي + كبستين على «سجّل»
    await pg.click('[data-sub-pay]'); await ready(pg);
    const l = await live(pg); ok(/500\.00\$ — بيصير 500\.00\$/.test(l) && /0\.00\$ إلك — بيصير 20\.00\$ إلك/.test(l), W + ': «شو بيصير؟» الصندوق 500⇒500 والمستحقّ 0⇒20 ← ' + l.replace(/\n/g, ' | ')); await shot(pg, 'sub_pay_' + W);
    await pg.evaluate(() => { const b = document.querySelector('.gmtask-ov.in .gmtask-b.pri'); b.click(); b.click(); }); await gone(pg);
    await pg.waitForFunction(() => document.querySelector('[data-subs-year]') && /20\.00/.test(document.querySelector('[data-subs-year]').innerText), null, { timeout: 10000 });
    let E = await exps(), F = await moves();
    ok(E.length === 1 && UUID.test(E[0].id) && E[0].nature === 'subscription' && E[0].note.indexOf('[SUB:' + id + ':' + ym + ']') === 0 && F.length === 1 && F[0].kind === 'owner_in' && F[0].ref === 'exp:' + E[0].id, W + ': مصروف واحد + ضخّ واحد مربوط (F1ب) ← ' + J([E.length, F.length]));
    await pg.waitForTimeout(500); let n = await nums(pg);
    ok(n.cash === n0.cash && n.owed === n0.owed + 20 && n.exp === n0.exp + 20 && n.subs === 20 && n.dep === n0.dep, W + ': من جيبي ⇒ الصندوق ثابت · المستحقّ +20 · المصروف 20 · مو إيداع ← ' + J(n));
    // نفس الدورة من الواجهة البرمجيّة مرّتين مع بعض + جهاز تاني ما شاف الدفعة
    const P = { amount: 20, currency: 'usd', date: today, src: 'owner' };
    const R = await pg.evaluate(async ([P, ym]) => { const D = await GMTSubs.load(), s = D.doc.items[0]; const r = await Promise.all([GMTSubs.pay(s, ym, P), GMTSubs.pay(s, ym, P)]); return r.map(x => !!x.dup); }, [P, ym]);
    ok(R.every(Boolean) && (await exps()).length === 1 && (await moves()).length === 1, W + ': دفع نفس الدورة مرّة تانية ⇒ «مدفوعة من قبل» ولا صفّ جديد');
    // إلغاء الدفعة ثمّ إعادة الدفع
    const back = await pg.evaluate(async () => { await GMTSubs.refresh(); document.querySelector('[data-sub-open]').click(); return !!document.querySelector('[data-sub-void]'); });
    ok(back, W + ': التفاصيل فيها سجلّ الدفعات وزرّ الإلغاء'); await shot(pg, 'sub_detail_' + W);
    await pg.click('[data-sub-void]'); await ready(pg); await pg.fill('.gmtask-ov.in .gmtask-in', 'غلط'); await pg.click('.gmtask-ov.in .gmtask-b.pri'); await gone(pg);
    await pg.waitForFunction(ym => document.querySelector('[data-sub-period="' + ym + '"]'), ym, { timeout: 8000 }); await pg.waitForTimeout(400);
    E = await exps(); F = await moves(); n = await nums(pg);
    ok(E.length === 1 && E[0].voided === true && E[0].void_reason === 'غلط' && F[0].voided === true && J(n) === J(n0), W + ': إلغاء الدفعة ⇒ الضخّ انلغى معها وكلّ الأرقام رجعت · والدورة رجعت «ما اندفعت»');
    await pg.click('[data-sub-period="' + ym + '"] [data-sub-pay]'); await ready(pg); await set(pg, 'من وين', 'box'); ok(/500\.00\$ — بيصير 480\.00\$/.test(await live(pg)), W + ': من الصندوق ⇒ «شو بيصير؟» 500⇒480');
    await pg.click('.gmtask-ov.in .gmtask-b.pri'); await gone(pg); await pg.waitForFunction(() => document.querySelector('[data-sub-void]'), null, { timeout: 8000 }); await pg.waitForTimeout(400);
    E = await exps(); n = await nums(pg);
    ok(E.length === 2 && E.filter(e => !e.voided).length === 1 && E[0].id !== E[1].id && n.cash === n0.cash - 20 && n.owed === n0.owed, W + ': الدورة الملغاة اندفعت من جديد (معرّف جديد) · من الصندوق −20 · المستحقّ ما تغيّر');
    ok(await pg.evaluate(() => document.querySelectorAll('[data-subs-remind]').length) === 0, W + ': اندفعت ⇒ التذكير راح');
    // جهازين: دفع بنفس اللحظة + تعديل القائمة بنفس اللحظة
    const p2 = await ctx.newPage(); await p2.goto(H.BASE + 'admin_pos.html?tab=accounting', { waitUntil: 'domcontentloaded' }); await p2.waitForFunction(() => window.GMTSubs && window.GMTModal, null, { timeout: 15000 });
    const mk = (pp, name) => pp.evaluate(name => GMTSubs.addSub({ name, amount: 5, currency: 'usd', cycle: 'month', day: 1, start: '2026-01-01', payer: 'pocket' }).then(s => s.id), name);
    await Promise.all([mk(pg, 'أ'), mk(p2, 'ب'), mk(pg, 'ت'), mk(p2, 'ث')]); D = await cfg();
    ok(D.items.length === 5, W + ': جهازين ضافوا 4 بنفس اللحظة ⇒ ولا واحد انمسح ← ' + D.items.length);
    const race = await Promise.all([pg, p2].map(pp => pp.evaluate(async P => { const D = await GMTSubs.load(), s = D.doc.items.find(x => x.name === 'أ'); const r = await GMTSubs.pay(s, '2026-01', Object.assign(P, { amount: 5 })); return !!r.dup; }, P)));
    E = (await exps()).filter(e => e.note.includes(':2026-01]')); F = (await moves()).filter(m => !m.voided);
    ok(E.length === 1 && F.length === 1 && race.filter(Boolean).length === 1, W + ': جهازين دفعوا نفس الدورة سوا ⇒ مصروف واحد وضخّ واحد ← ' + J([race, E.length, F.length]));
    // ضخّ ناقص (النت انقطع بالنصّ) ⇒ بيبيّن وبيتكمّل مرّة وحدة
    await H.call('/__opts', { fail_post: ['gmt_fin_moves'] });
    const mv = await pg.evaluate(async P => { const D = await GMTSubs.load(), s = D.doc.items.find(x => x.name === 'ب'); return !!(await GMTSubs.pay(s, '2026-01', Object.assign(P, { amount: 5 }))).moveErr; }, P);
    await pg.evaluate(async () => { await GMTSubs.refresh(); const b = document.querySelector('[data-sub-back]'); if (b) b.click(); [...document.querySelectorAll('[data-sub]')].find(c => c.innerText.trim().startsWith('ب')).querySelector('[data-sub-open]').click(); });
    ok(mv && !!(await pg.$('[data-sub-fix]')), W + ': المصروف انكتب والضخّ لأ ⇒ تنبيه «كمّل التسجيل»');
    await pg.click('[data-sub-fix]'); await pg.waitForFunction(() => !document.querySelector('[data-sub-fix]'), null, { timeout: 8000 });
    ok((await moves()).filter(m => !m.voided).length === 2, W + ': اكتمل — ضخّ واحد زيادة');
    // تعديل السعر من الدورة الجاية · إلغاء الاشتراك · لا حذف
    const ed = await pg.evaluate(async id => { const D = await GMTSubs.load(), s = D.doc.items.find(x => x.id === id); await GMTSubs.editSub(id, { name: s.name, amount: 25, currency: 'usd', day: s.day, payer: 'box' }, false); await GMTSubs.setState(D.doc.items.find(x => x.name === 'ث').id, 'cancelled', 'ما عاد لازم'); const D2 = await GMTSubs.load(), s2 = D2.doc.items.find(x => x.id === id); return { p: s2.prices, year: D2.T.year, log: s2.log.length, n: D2.doc.items.length, can: D2.V.find(v => v.s.name === 'ث').state, last: D2.V.map(v => v.s.name).length }; }, id);
    ok(ed.p.length === 2 && ed.p[0].amount === 20 && ed.p[1].amount === 25 && ed.p[1].from > ym && ed.log === 2, W + ': تعديل السعر من الدورة الجاية بس، والمدفوع متل ما هو ← ' + J(ed.p));
    ok(ed.n === 5 && ed.can === 'cancelled' && ed.year === 30, W + ': إلغاء الاشتراك بسبب — بيضلّ بالقائمة · اندفع هالسنة 30 ← ' + J(ed));
    // تحذير الازدواج + ليرة
    await H.call('/rest/v1/gmt_expenses', { title: 'دفعة إعلان تجربة', amount: 7, currency: 'usd', approved: true, voided: false, is_general: true, kind: 'تشغيلي', created_at: new Date().toISOString() });
    await pg.evaluate(async t => { await GMTSubs.addSub({ name: 'إعلان تجربة', amount: 1400, currency: 'syp', cycle: 'month', day: +t.slice(8), start: t, payer: 'box' }); await GMTSubs.refresh(); const b = document.querySelector('[data-sub-back]'); if (b) b.click(); [...document.querySelectorAll('[data-sub]')].find(c => /إعلان تجربة/.test(c.innerText)).querySelector('[data-sub-pay]').click(); }, today);
    await ready(pg); ok(/بيشبه هالدفعة[\s\S]*دفعة إعلان تجربة/.test(await pg.evaluate(() => document.querySelector('.gmtask-ov.in').innerText)), W + ': مصروف قريب بنفس الاسم ⇒ تحذير ازدواج قبل الدفع');
    await pg.click('.gmtask-ov.in .gmtask-b.pri'); await pg.waitForFunction(() => document.querySelector('.gmtask-ov.in [data-gmtask-live]'), null, { timeout: 5000 }); await ready(pg);
    await set(pg, 'سعر الصرف', '140'); const ls = await live(pg); await pg.click('.gmtask-ov.in .gmtask-b.pri'); await gone(pg); await pg.waitForTimeout(1200);
    const sy = (await exps()).find(e => /إعلان/.test(e.title)); ok(/بيصير 470\.00\$/.test(ls) && sy && sy.currency === 'syp' && sy.amount === 1400 && sy.exchange_rate === 140, W + ': اشتراك بالليرة ⇒ 1400 ÷ 140 = 10$ من الصندوق ← ' + ls.replace(/\n/g, ' | '));
    ok(await pg.evaluate(() => { const b = document.querySelector('#gmt-subs .gmt-modal-body'); return document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1 && b.scrollWidth <= b.clientWidth + 1; }), W + ': بلا تمرير أفقي'); await shot(pg, 'sub_full_' + W);
    // يورو من الواجهة: السعر المقترح من السوق، وفينا نغيّره
    { const c0 = (await nums(pg)).cash; await pg.evaluate(async t => { localStorage.setItem('gmt_eurusd_mkt', JSON.stringify({ rate: 1.17, hist: [1.17], t: Date.now() })); await GMTSubs.addSub({ name: 'يورو تجربة', amount: 10, currency: 'eur', cycle: 'month', day: +t.slice(8), start: t, payer: 'box' }); await GMTSubs.refresh(); const b = document.querySelector('[data-sub-back]'); if (b) b.click(); [...document.querySelectorAll('[data-sub]')].find(x => /يورو تجربة/.test(x.innerText)).querySelector('[data-sub-pay]').click(); }, today);
      await ready(pg); const d = await live(pg), card = await pg.evaluate(() => [...document.querySelectorAll('[data-sub]')].find(x => /يورو تجربة/.test(x.innerText)).innerText); ok(/10\.00€ = 11\.70\$/.test(d) && /10\.00€/.test(card), W + ': 10€ على سعر السوق = 11.70$ ← ' + d.replace(/\n/g, ' | ')); await shot(pg, 'sub_eur_' + W);
      await set(pg, 'سعر اليورو', '9'); await pg.click('.gmtask-ov.in .gmtask-b.pri'); await pg.waitForTimeout(300); ok(/مو منطقي/.test(await pg.evaluate(() => document.querySelector('.gmtask-ov.in').innerText)), W + ': سعر غلط ⇒ بيرفض'); await set(pg, 'سعر اليورو', '1.2'); await pg.click('.gmtask-ov.in .gmtask-b.pri'); await gone(pg); await pg.waitForTimeout(1200);
      const z = (await exps()).find(e => /يورو/.test(e.title)); ok(z && z.amount === 12 && z.currency === 'usd' && Math.abs((await nums(pg)).cash - (c0 - 12)) < 0.005, W + ': اندفعت على 1.2 ⇒ 12$ من الصندوق'); }
    // الرجوع: تفاصيل ⇐ قائمة ⇐ تسكير
    const bk = await pg.evaluate(() => { const o = document.getElementById('gmt-subs'); document.querySelector('[data-sub-open]').click(); o._gmtClose(); const list = !!document.querySelector('[data-subs-list]'); o._gmtClose(); return [list, !document.getElementById('gmt-subs')]; });
    ok(bk[0] && bk[1], W + ': رجوع الهاتف: من التفاصيل للقائمة ثمّ بتسكّر');
    // قائمة مكسورة ⇒ ما منكتب فوقها
    await H.call('/rest/v1/gmt_settings?key=eq.acc_subscriptions', { value: '{مكسور' }, 'PATCH');
    const br = await mk(pg, 'ج').catch(e => 'رفض'); ok(/رفض/.test(String(br)) && (await H.call('/rest/v1/gmt_settings?key=eq.acc_subscriptions', undefined, 'GET'))[0].value === '{مكسور', W + ': قائمة ما بتنقرا ⇒ رفض بدل ما نمسحها');
    const real = errs.filter(e => !/status of (400|409|500|503)|Failed to load resource|favicon/.test(e)); ok(!real.length, W + ': لا أخطاء JS ' + real.slice(0, 2).join(' / '));
    await browser.close();
  }
  // الجرس بصفحة ما فيها الوحدة (الرئيسيّة) ⇒ بيحمّلها لحاله
  await H.seed(); const t = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
  await H.call('/rest/v1/gmt_settings', { key: 'acc_subscriptions', value: J({ v: 1, items: [sub({ day: +t.slice(8), start: t, prices: [{ from: '2026-01', amount: 9, currency: 'usd' }] })] }), updated_at: '2026-01-01T00:00:00+00:00' });
  const { browser, pg } = await H.open('home.html', { init: H.ADMIN_INIT, w: 390, h: 844, wait: 5000 });
  const r = await pg.evaluate(async () => { const it = GMTNotify.items.find(i => i.id === 'subs_due'); return [await it.run(), !!window.GMTSubs]; });
  ok(r[0].n === 1 && r[1], 'الرئيسيّة: الجرس حمّل الوحدة لحاله وعدّ 1 ← ' + J(r)); await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
