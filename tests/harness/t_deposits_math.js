// (ACC-D03 · seq A1179 · A1183–A1187) الودائع بربح شهري — النواة الصرفة (بلا متصفّح ولا قاعدة): كلّ رقم من GMTDeposits.calc
//  «مافي ارباح على تراكم الارباح» ⇒ 1000 بـ7٪ تتراكم 12 شهر = 840 بالضبط (لا 1252)
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ' = ' + JSON.stringify(a) + (JSON.stringify(a) === JSON.stringify(b) ? '' : ' (المتوقَّع ' + JSON.stringify(b) + ')'));
global.window = globalThis; const D = require('../../gmt-deposits.js');
let n = 0; const ev = (kind, at, x) => Object.assign({ id: 'e' + (++n), deposit_id: 'd', kind, at, amount: 0, created_at: 'A' + String(n).padStart(4, '0') }, x);
const dep = (pay_day = 1) => ({ id: 'd', person_name: 'مودِع تجريبي', pay_day });
const open = (amt, rate, at, mode = 'accumulate') => [ev('deposit', at, { amount: amt }), ev('rate', at, { rate_pct: rate }), ev('mode', at, { payout_mode: mode })];
/* محاكاة الكتابة بالقاعدة: مفتاح فريد (وديعة · دورة · تصحيح) مع تجاهل المكرّر */
const post = (d, evs, today) => { const rows = D.accrualRows(D.calc(d, evs, today)); let k = 0; rows.forEach(r => { if (evs.some(e => e.kind === 'accrue' && e.period_key === r.period_key && e.rev_no === r.rev_no)) return; evs.push(ev('accrue', r.at, r)); k++; }); return k; };

{ // ① المثال الإلزامي
  const E = open(1000, 7, '2026-01-01'), S = D.calc(dep(), E, '2027-01-01');
  eq([S.principal, S.profit, S.total, S.cycles.length], [1000, 840, 1840, 12], '1000 بـ7٪ تتراكم 12 شهر ⇒ أرباح 840 بالضبط (لا 1252)');
  const S2 = D.calc(dep(), open(2300, 7, '2026-01-01'), '2027-01-01'); eq([S2.principal, S2.profit, S2.total], [2300, 1932, 4232], '«شو إله معي»: المجموع = الأصل (بيربح) + الأرباح (ما بتربح)');
  const S24 = D.calc(dep(), E, '2028-01-01'); eq(S24.profit, 1680, 'سنتين = 1680 — الربح ما بينضاف للأصل أبداً');
}
{ // ② توليد متكرّر ⇒ استحقاق واحد لكلّ دورة
  const E = open(1000, 7, '2026-01-15'), d = dep(15);
  const k = [post(d, E, '2026-04-20'), post(d, E, '2026-04-20'), post(d, E, '2026-04-20')];
  eq(k, [3, 0, 0], 'التوليد ٣ مرّات ⇒ ٣ استحقاقات بالمرّة الأولى وصفر بعدها');
  const E2 = E.filter(e => e.kind !== 'accrue'), r1 = D.accrualRows(D.calc(d, E2, '2026-04-20')), r2 = D.accrualRows(D.calc(d, E2, '2026-04-20'));
  eq(r1.map(r => r.period_key + '#' + r.rev_no), r2.map(r => r.period_key + '#' + r.rev_no), 'جهازين بنفس اللحظة ⇒ نفس المفاتيح (القاعدة بتقبل واحد)');
  eq(D.calc(d, E, '2026-04-20').profit, D.calc(d, E2, '2026-04-20').profit, 'الرقم نفسه انكتب الاستحقاق ولا لسّا');
  eq(D.calc(d, E, '2026-02-14').profit, 0, 'قبل يوم الاستحقاق بيوم ⇒ ما في ربح مستحقّ'); eq(D.calc(d, E2, '2026-02-15').profit, 70, 'بيوم الاستحقاق ⇒ 70');
}
{ // ③ تغيير النسبة بنصّ المدّة وبنصّ الدورة
  const E = open(1000, 7, '2026-01-01').concat([ev('rate', '2026-04-01', { rate_pct: 5 })]); eq(D.calc(dep(), E, '2026-07-01').profit, 360, '٣ أشهر 7٪ + ٣ أشهر 5٪ = 210 + 150');
  const M = open(1000, 7, '2026-04-01').concat([ev('rate', '2026-04-16', { rate_pct: 4 })]); eq(D.calc(dep(), M, '2026-05-01').profit, 55, 'نيسان: 15 يوم 7٪ + 15 يوم 4٪ = 35 + 20');
  eq(D.calc(dep(), open(1000, 7, '2026-01-01').concat([ev('rate', '2026-09-01', { rate_pct: 0 })]), '2026-07-01').profit, 420, 'نسبة بتاريخ جاي ما بتأثّر قبل وقتها');
}
{ // ④ سحب جزئي من الأصل بينقّص القاعدة من تاريخه
  const E = open(1000, 7, '2026-04-01').concat([ev('withdraw', '2026-05-01', { amount: 400 })]), S = D.calc(dep(), E, '2026-06-01'); eq([S.principal, S.profit], [600, 112], 'سحب 400 بيوم الاستحقاق ⇒ 70 ثمّ 42');
  const H = open(1000, 7, '2026-04-01').concat([ev('withdraw', '2026-04-16', { amount: 400 })]); eq(D.calc(dep(), H, '2026-05-01').profit, 56, 'سحب 400 بنصّ نيسان ⇒ 35 + 21 (بالأيّام)');
  const W = open(1000, 7, '2026-04-01').concat([ev('withdraw', '2026-04-16', { amount: 1000 })]), w = D.calc(dep(), W, '2026-04-20'); eq([w.principal, w.total, w.status, w.next.amount], [0, 0, 'open', 35], 'سحب كلّ الأصل بنصّ الدورة ⇒ ربح أيّامه 35 لسّا جاي ⇒ الوديعة مفتوحة');
  eq(D.calc(dep(), W.concat([ev('pay_profit', '2026-05-01', { amount: 35 })]), '2026-07-01').status, 'closed', 'وبعد ما ياخدهن ⇒ خالصة وما بتولّد شي');
  eq(D.principalGap(E.concat([ev('withdraw', '2026-04-10', { amount: 700 })])), { at: '2026-05-01', short: 100 }, 'سحب بتاريخ قديم بيخلّي الأصل سالب بعدين ⇒ مرفوض');
}
{ // ⑤ الأرباح أوّلاً ثمّ الأصل
  const S = D.calc(dep(), open(1000, 7, '2026-01-01'), '2026-06-01'); eq(S.profit, 350, '٥ أشهر = 350');
  eq(D.split(S, 500, 'auto'), { profit: 350, principal: 150 }, 'سحب 500 افتراضي ⇒ 350 أرباح + 150 أصل'); eq(D.split(S, 200, 'auto'), { profit: 200, principal: 0 }, 'سحب 200 ⇒ كلّها من الأرباح');
  eq(D.split(S, 200, 'principal'), { profit: 0, principal: 200 }, 'اختار «من الأصل»'); ok(D.split(S, 351, 'profit').error && D.split(S, 1351, 'auto').error && D.split(S, 1001, 'principal').error && D.split(S, 0, 'auto').error, 'أكتر من الموجود أو صفر ⇒ مرفوض');
  const E = open(1000, 7, '2026-01-01').concat([ev('pay_profit', '2026-06-01', { amount: 350 }), ev('withdraw', '2026-06-01', { amount: 150 })]), A = D.calc(dep(), E, '2026-07-01'); eq([A.principal, A.profit, A.accrued], [850, 59.5, 409.5], 'بعد السحب الربح على 850 بس ⇒ 59.50');
}
{ // ⑥ تبديل صرف/تراكم
  const E = open(1000, 7, '2026-01-01', 'monthly').concat([ev('mode', '2026-03-15', { payout_mode: 'accumulate' })]), S = D.calc(dep(), E, '2026-05-02');
  eq(S.dues.map(d => d.key + ':' + d.amount), ['2026-02:70', '2026-03:70'], 'قبل التبديل بينطلب دفعهن · بعده بيتراكموا بلا تذكير'); eq([S.profit, S.dueNow, S.mode], [280, 140, 'accumulate'], 'المجموع ما بيتغيّر بالتبديل');
  const P = D.calc(dep(), E.concat([ev('pay_profit', '2026-05-02', { amount: 100 })]), '2026-05-02'); eq(P.dues.map(d => d.key + ':' + d.amount), ['2026-03:40'], 'دفعة 100 بتسكّر الأقدم أوّلاً ⇒ باقي 40');
  const B = open(1000, 7, '2026-01-01').concat([ev('mode', '2026-03-15', { payout_mode: 'monthly' })]); eq(D.calc(dep(), B, '2026-04-01').dues.map(d => d.key), ['2026-04'], 'من تراكم لصرف ⇒ القديم بيضلّ متراكم والجديد بينطلب');
}
{ // ⑦ يوم ٣١ والسنة الكبيسة
  eq([2, 3, 4].map(m => D.dueOf(2026, m, 31)), ['2026-02-28', '2026-03-31', '2026-04-30'], 'يوم ٣١: آخر يوم بالشهر القصير وبيرجع ٣١ (ما بينجرف)'); eq([D.dueOf(2028, 2, 31), D.dueOf(2028, 2, 29), D.dueOf(2027, 2, 29), D.dueOf(2026, 13, 31)], ['2028-02-29', '2028-02-29', '2027-02-28', '2027-01-31'], 'سنة كبيسة ٢٩ شباط · عاديّة ٢٨ · تقليب السنة');
  const S = D.calc(dep(31), open(1000, 7, '2026-01-31'), '2027-01-31'); eq([S.profit, S.cycles.length, S.cycles[0].due, S.cycles[1].due], [840, 12, '2026-02-28', '2026-03-31'], 'وديعة بيوم ٣١ ⇒ سنة = 840 بالضبط وكلّ شهر دورة كاملة');
  const L = D.calc(dep(31), open(1000, 7, '2028-01-31'), '2028-02-29'); eq([L.profit, L.cycles[0].due], [70, '2028-02-29'], 'شباط الكبيس دورة كاملة = 70'); eq(D.calc(dep(29), open(1000, 7, '2028-02-29'), '2029-02-28').profit, 840, 'من ٢٩ شباط لـ٢٨ شباط السنة الجاية = 840');
  const F = D.calc(dep(1), open(1000, 7, '2026-12-20'), '2027-01-01'); eq([F.profit, F.cycles[0].parts[0].days, F.cycles[0].parts[0].of], [27.1, 12, 31], 'يوم استحقاق غير يوم الاستلام ⇒ أوّل دورة ناقصة بالأيّام (12 من 31)');
}
{ // ⑧ العكس
  const E = open(1000, 7, '2026-01-01').concat([ev('withdraw', '2026-02-01', { amount: 500 })]), w = E[E.length - 1]; post(dep(), E, '2026-04-01'); eq(D.calc(dep(), E, '2026-04-01').profit, 140, 'قبل العكس 70 + 35 + 35');
  E.push(ev('reverse', '2026-04-01', { ref_event: w.id, amount: 500, note: 'غلط' })); const S = D.calc(dep(), E, '2026-04-01');
  eq([S.principal, S.profit], [1000, 210], 'عكس السحب ⇒ الأصل 1000 والأرباح بترجع 210'); eq(D.accrualRows(S).map(r => [r.period_key, r.rev_no, r.amount, r.before.amount]), [['2026-03', 1, 70, 35], ['2026-04', 1, 70, 35]], 'الاستحقاقات القديمة بتتصحّح بصفّ جديد (من 35 إلى 70) بلا تعديل القديم');
  eq([post(dep(), E, '2026-04-01'), post(dep(), E, '2026-04-01')], [2, 0], 'التصحيح مرّة وحدة'); eq(D.calc(dep(), E, '2026-04-01').profit, 210, 'وبعده نفس الرقم');
  const a = E.find(e => e.kind === 'accrue' && e.period_key === '2026-02'); E.push(ev('reverse', '2026-04-01', { ref_event: a.id, amount: 70, note: 'اتّفقنا بلا ربح' })); const X = D.calc(dep(), E, '2026-04-01');
  eq([X.profit, post(dep(), E, '2026-04-01')], [140, 0], 'عكس استحقاق ⇒ بينقص وما بيرجع لحاله بالتوليد'); eq(X.cycles[0].skipped, true, 'الدورة معلّمة «معكوسة»');
  const Z = open(1000, 7, '2026-01-01'); post(dep(), Z, '2026-03-01'); Z.push(ev('reverse', '2026-03-01', { ref_event: Z[0].id, amount: 1000, note: 'انسجّلت غلط' })); const z = D.calc(dep(), Z, '2026-03-01'); eq([z.principal, z.profit, z.status], [0, 0, 'void'], 'عكس الإيداع الأوّل ⇒ كلّ شي صفر والاستحقاقات بتتصحّح لصفر');
  ok(D.principalGap(open(1000, 7, '2026-01-01')) === null, 'ما في فجوة بلا سحب');
  const old = open(1000, 7, '2026-01-01'); old.push(ev('accrue', '2026-02-01', { period_key: '2026-02', period_from: '2026-01-01', amount: 69.99, rev_no: 0 })); eq([D.calc(dep(), old, '2026-02-01').profit, D.accrualRows(D.calc(dep(), old, '2026-02-01')).length], [69.99, 0], 'استحقاق مكتوب ما بيتغيّر لحاله إذا ما انسجّل بعده تغيير');
}
{ // ⑨ السنت: بلا أخطاء تقريب
  const S = D.calc(dep(), open(333.33, 6.75, '2026-01-01'), '2027-01-01'); eq(S.cycles.map(c => c.amount).every(a => a === 22.5), true, '333.33 × 6.75٪ = 22.499775 ⇒ 22.50 كلّ شهر'); eq(S.profit, 270, '12 × 22.50 = 270.00 (مو 269.99999)');
  eq(D.calc(dep(), open(1234567.89, 7, '2026-01-01'), '2026-02-01').profit, 86419.75, 'مبلغ كبير'); eq(D.calc(dep(), open(0.07, 7, '2026-01-01'), '2026-03-01').profit, 0, 'أقلّ من نصّ سنت ⇒ صفر وما بينكتب صفّ'); eq(D.accrualRows(D.calc(dep(), open(0.07, 7, '2026-01-01'), '2026-03-01')).length, 0, 'ما في صفوف صفر');
  const T = open(0.1, 0, '2026-01-01').concat([ev('deposit', '2026-01-02', { amount: 0.2 })]); eq(D.calc(dep(), T, '2026-01-03').principal, 0.3, '0.1 + 0.2 = 0.30');
}
{ // ⑩ أرباح قديمة متراكمة (وديعة قديمة قبل التسجيل)
  const E = open(2300, 7, '2026-12-01').concat([ev('profit_open', '2026-12-01', { amount: 1700 })]), S = D.calc(dep(), E, '2026-12-22'); eq([S.total, S.principal, S.profit], [4000, 2300, 1700], '«له معي 4000$ لكن الـ2300 هيه يلي بتنمو فقط»');
  const J = D.calc(dep(), E, '2027-01-01'); eq([J.profit, D.costOf([J])], [1861, 161], 'الشهر الجاي 161 (7٪ من 2300) · والقديمة مو كلفة هالفترة');
}
{ // ⑪ الصندوق: حركة وحدة لكلّ حدث، مو مصروف
  const E = open(1000, 7, '2026-01-01'); E[0].cash_box = 'admin'; const p = ev('pay_profit', '2026-02-01', { amount: 70, cash_box: 'owner' }); E.push(p); const d = dep(), A = D.movesDiff([d], E, []);
  eq(A.add.map(m => m.kind + ':' + m.amount), ['other_in:1000', 'owner_in:70', 'other_out:70'], 'إيداع = دخل · «من جيبي» = ضخّ + طلع (صافي الصندوق صفر)'); const live = A.add.map((m, i) => Object.assign({ id: 'm' + i }, m)); eq(D.movesDiff([d], E, live), { add: [], drop: [] }, 'بعد الكتابة ما بينكتب شي تاني');
  E.push(ev('reverse', '2026-02-02', { ref_event: p.id, note: 'غلط', amount: 70 })); eq(D.movesDiff([d], E, live).drop.sort(), ['dep-own:' + p.id, 'dep:' + p.id], 'العكس بيلغي حركتيه بس'); eq(D.movesOf(ev('deposit', '2026-01-01', { amount: 5 }), d), [], 'بلا صندوق ⇒ ولا حركة');
  global.GMTDebts = undefined; require('../../gmt-ledger.js'); const L = window.GMTLedger, c = { invoices: [], transfers: [], comm: [], expenses: [], isMgmt: () => true, isExcluded: () => false, opening: 0 }; const x = L.centralCash(Object.assign({}, c, { finMoves: live }), null);
  eq([x.total, x.lines.otherIn, x.lines.otherOut, x.lines.ownerIn, x.lines.expCentral], [1000, 1000, 70, 70, 0], 'صندوق الإدارة: +1000 مرّة وحدة · ربح من الجيب صافيه صفر · ولا مصروف'); eq(L.profit(Object.assign({}, c, { finMoves: live }), null, () => ({ cost: 0, known: true })).profit, 0, 'الوديعة مو إيراد: ربح الشغل ما تغيّر');
  eq(L.ownerGrowth(Object.assign({}, c, { finMoves: live.slice(0, 1) })).total.deposits, 0, 'الوديعة مو رأس مال المالك');
}
{ // ⑫ التذكير
  const M = open(1000, 7, '2026-01-10', 'monthly'), at = t => D.dueRows([D.calc(dep(10), M, t)], [], t).map(r => r.due + ':' + r.days + ':' + r.amount);
  eq([at('2026-02-06'), at('2026-02-07'), at('2026-02-10'), at('2026-02-12')], [[], ['2026-02-10:3:70'], ['2026-02-10:0:70'], ['2026-02-10:-2:70']], 'قبل ٣ أيّام · بيومه · متأخّر — سطر واحد لكلّ استحقاق'); eq(D.dueRows([D.calc(dep(10), open(1000, 7, '2026-01-10'), '2026-02-12')], [], '2026-02-12').length, 0, 'وديعة بتتراكم ⇒ ما في «لازم تدفع»');
  eq(D.dueRows([], [{ id: 1, person_name: 'أ', amount: 50, due_date: '2026-02-01', direction: 'i_owe' }, { id: 2, person_name: 'ب', amount: 50, remaining: 0, due_date: '2026-02-01' }, { id: 3, person_name: 'ج', amount: 20, due_date: '2026-02-14' }, { id: 4, person_name: 'د', amount: 20, due_date: '2026-02-20' }, { id: 5, person_name: 'هـ', amount: 9, due_date: '2026-02-01', voided: true }], '2026-02-12').map(r => r.id), [1, 3], 'ديون: المتأخّر والقريب بس (بلا المسدَّد والمبطَل والبعيد)');
}
{ // ⑬ الميزانية: التزام + كلفة تمويل — وبلا ودائع ولا رقم بيتغيّر
  global.GMTDebts = undefined; const B = require('../../gmt-books.js'), base = { invoices: [], transfers: [], comm: [], expenses: [], purchases: [], manualDebts: [{ direction: 'i_owe', amount: 100, settled: false }], debts: [], reservations: [], orders: [], assetsList: [], isMgmt: () => true, isExcluded: () => false, opening: 5000 };
  const P0 = B.position(base), P1 = B.position(Object.assign({}, base, { financing: null })); eq(P1, P0, 'بلا ودائع ⇒ «ما لنا وما علينا» نفسه حرفياً'); ok(!('financing' in P0.payables), 'وما في خانة زايدة باللقطة المحفوظة');
  const P2 = B.position(Object.assign({}, base, { financing: { total: 1840, principal: 1000, profit: 840, n: 1 } })); eq([P2.payables.total - P0.payables.total, P2.payables.financing, P0.net - P2.net, P2.payables.manual], [1840, 1840, 1840, 100], 'مع وديعة: «علينا» بيزيد 1840 والصافي بينقص 1840 والديون نفسها');
  const Y = { from: '2026-01-01', to: '2026-12-31' }, fc = r => 770, s0 = B.summary(base, Y), s1 = B.summary(Object.assign({}, base, { financeCost: fc }), Y); eq([s1.financeCost, s1.expenses, s1.netCash], [770, s0.expenses, s0.netCash], 'كلفة التمويل سطر لحالها — المصاريف والصافي ما تغيّروا'); ok(!('financeCost' in s0), 'وبلا ودائع ما في سطر');
}
console.log('\n' + (fails ? '✘ فشل ' + fails : '✔ نجح الكلّ') + ' — ' + pass + ' فحص'); process.exit(fails ? 1 : 0);
