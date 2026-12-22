// (ACC-D01 م١+م٢ · المالك س1178/س1179 + نموذج ChatGPT) GMTLedger.classify + ownerGrowth — دوالّ صرفة (بلا شبكة/متصفّح)
const fs = require('fs'), path = require('path'), vm = require('vm');
const sb = { window: {}, document: {}, localStorage: { getItem() { return null; }, setItem() {} }, console };
sb.window.window = sb.window; vm.createContext(sb); vm.runInContext(fs.readFileSync(process.env.LEDGER || path.join(__dirname, '..', '..', 'gmt-ledger.js'), 'utf8'), sb);
const L = sb.window.GMTLedger;
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
const exp = (o) => Object.assign({ approved: true, voided: false, currency: 'usd', created_at: '2026-11-10T10:00:00Z' }, o);
const OWN = 'من: جيب المالك';
// ── تصنيف مفرد (جدول ④ بالدراسة) ──
let c = L.classify(exp({ kind: 'مصروف', title: 'اشتراك Claude', amount: 30, note: OWN }));
ok(c.nature === 'subscription' && c.paidBy === 'owner' && c.ownerEffect === 30 && c.affectsCash === false, 'Cloud/Claude 30$ من جيبه ⇒ اشتراك + تمويل مالك (مو خروج من الصندوق)');
c = L.classify(exp({ kind: 'مشتريات', amount: 120, note: '[PO:77:g:1] ' + OWN }));
ok(c.nature === 'purchase' && c.paidBy === 'owner' && c.ownerEffect === 120, 'فاتورة شراء من جيبه ⇒ مشتريات + تمويل مالك');
c = L.classify({ kind: 'owner_out', amount: 300, note: 'سحب نقدي' });
ok(c.nature === 'personal_draw' && c.ownerEffect === -300, 'سحب 300$ ⇒ سحب مالك');
c = L.classify(exp({ kind: 'مصروف شخصي', title: 'غدا عائلة', amount: 40, note: 'من: الصندوق' }));
ok(c.nature === 'personal_draw' && c.paidBy === 'cash' && c.ownerEffect === -40, 'مصروف شخصي من صندوق الشركة ⇒ سحب شخصي (مو مصروف تشغيلي)');
c = L.classify({ kind: 'owner_out', amount: 500, note: 'تسوية مستحقات المالك — إعادة مبلغ سابق' });
ok(c.nature === 'owner_settlement' && c.ownerEffect === -500, 'إعادة مبلغ سابق لحسابه ⇒ تسوية مستحقّات (مو سحب)');
c = L.classify(exp({ kind: 'مصروف', title: 'إيجار المحلّ', amount: 200, note: 'من: الصندوق' }));
ok(c.nature === 'operating' && c.paidBy === 'cash' && c.ownerEffect === 0 && c.affectsCash === true, 'مصروف تشغيلي من الصندوق ⇒ تشغيلي بلا أثر على حساب المالك');
c = L.classify({ kind: 'owner_in', amount: 3000 });
ok(c.nature === 'owner_in' && c.ownerEffect === 3000, 'إيداع بالصندوق ⇒ ضخّ رأس مال');
c = L.classify({ kind: 'other_in', amount: 10 });
ok(c.nature === 'other' && c.ownerEffect === 0, 'مال من مصدر تاني ⇒ other (بلا أثر على المالك)');
c = L.classify(exp({ kind: 'استيراد', amount: 50, note: '[PO:5:c:1] دفعها: الإدارة', created_at: '2026-10-01T00:00:00Z' }));
ok(c.paidBy === 'unknown' && c.ownerEffect === 0, 'دفعة «الإدارة» قبل البداية ⇒ مجهولة المصدر (ما تدخل النموّ)');
// ── مثال نوفمبر حرفياً: إيداعات 3000 + مشتريات مدفوعة شخصياً 1500 + اشتراكات 100 − سحوبات 800 = 3800 ──
const ctx = {
  finMoves: [{ kind: 'owner_in', amount: 3000, at: '2026-11-05' }, { kind: 'owner_out', amount: 800, at: '2026-11-20', note: 'سحوبات' }, { kind: 'owner_in', amount: 999, at: '2026-11-06', voided: true }],
  expenses: [exp({ id: 'a', kind: 'مشتريات', amount: 1000, note: '[PO:1:g:1] ' + OWN }), exp({ id: 'b', kind: 'مشتريات', amount: 500, note: '[PO:2:g:1] ' + OWN }),
             exp({ id: 'c', kind: 'مصروف', title: 'اشتراك انستغرام', amount: 20, note: OWN }), exp({ id: 'd', kind: 'مصروف', title: 'اشتراك Claude', amount: 80, note: OWN }),
             exp({ id: 'e', kind: 'مصروف', title: 'إيجار', amount: 300, note: 'من: الصندوق' }), exp({ id: 'f', kind: 'مصروف', title: 'اشتراك ملغى', amount: 77, note: OWN, voided: true }),
             exp({ id: 'g', kind: 'مصروف', title: 'اشتراك غير معتمد', amount: 66, note: OWN, approved: false })]
};
const G = L.ownerGrowth(ctx), nov = G.months.find(m => m.ym === '2026-11');
ok(nov && nov.deposits === 3000 && nov.paidPurchases === 1500 && nov.paidSubs === 100 && nov.drawings === 800, 'نوفمبر: إيداعات 3000 · مشتريات شخصياً 1500 · اشتراكات 100 · سحوبات 800 ← ' + JSON.stringify(nov));
ok(nov.netInjected === 3800, 'صافي الضخّ = 3800 (المعادلة حرفياً من طلب المالك) ← ' + nov.netInjected);
ok(nov.paidOps === 0, 'مصروف الصندوق التشغيلي (إيجار) ما بيدخل حساب المالك · الملغى وغير المعتمد مستبعدان');
ok(nov.owedToOwner === 800 && nov.ownerBalance === 800 && nov.drawnFromCapital === 0 && nov.permanentCapital === 3000, 'قرار المالك «مستحقّ لأنّي أسحب شخصياً»: مدفوع من جيبه 1600 − سحوبات 800 = مستحقّ له 800 · رأس المال الدائم 3000 ← ' + nov.owedToOwner);
// ── تسوية مستحقّات + وضع «رأس مال دائم» ──
ctx.expenses.push(exp({ id: 'h', kind: 'مصروف', title: 'تسوية مستحقات المالك', amount: 500, note: 'من: الصندوق' }));
const G2 = L.ownerGrowth(ctx), n2 = G2.months.find(m => m.ym === '2026-11');
ok(n2.settlements === 500 && n2.owedToOwner === 300 && n2.netInjected === 3800, 'تسوية 500$ ⇒ المستحقّ له 1600−500−800 = 300 ولا تغيّر صافي الضخّ ← ' + n2.owedToOwner + ' / ' + n2.netInjected);
const bigDraw = L.ownerGrowth({ finMoves: [{ kind: 'owner_out', amount: 2000, at: '2026-11-25', note: 'سحوبات' }], expenses: ctx.expenses.slice(0, 2) }).months[0];
ok(bigDraw.ownerBalance === -500 && bigDraw.owedToOwner === 0 && bigDraw.drawnFromCapital === 500, 'سحب 2000 > المستحقّ 1500 ⇒ الرصيد −500 · المستحقّ 0 · 500 من رأس المال ← ' + bigDraw.ownerBalance + '/' + bigDraw.drawnFromCapital);
const G3 = L.ownerGrowth(ctx, { pocketPaid: 'capital' }), n3 = G3.months.find(m => m.ym === '2026-11');
ok(n3.owedToOwner === 0 && n3.ownerBalance === 0 && n3.permanentCapital === 4600, 'وضع «رأس مال دائم»: المستحقّ 0 · رأس المال 3000+1600 = 4600 ← ' + n3.permanentCapital);
ok(G2.total.netInjected === 3800 && G2.pocketPaid === 'owed', 'الإجمالي = الشهر الوحيد · الوضع الافتراضي owed');
// ── (م٤) عمود nature: الصريح بيغلب · NULL/فاضي/غلط ⇒ نفس الاستنتاج القديم بالحرف ──
const NAT = { purchase: 0, operating: 0, subscription: 0, personal_draw: 1, owner_settlement: 1, other: 0 };
Object.keys(NAT).forEach(n => { const x = L.classify(exp({ kind: 'تشغيلي', title: 'اشتراك Claude', amount: 10, nature: n })); ok(x.nature === n && x.ownerEffect === (NAT[n] ? -10 : 0), 'nature=' + n + ' على مصروف ⇒ بيغلب الاستنتاج'); });
c = L.classify({ kind: 'owner_out', amount: 70, note: 'أيّ كلام', nature: 'owner_settlement' });
ok(c.nature === 'owner_settlement' && c.ownerEffect === -70, 'owner_out + nature=owner_settlement ⇒ تسوية بلا اعتماد على النصّ');
c = L.classify({ kind: 'owner_out', amount: 70, note: 'رد للمالك', nature: 'personal_draw' });
ok(c.nature === 'personal_draw', 'owner_out + nature=personal_draw بيغلب نصّ «ردّ للمالك»');
c = L.classify({ kind: 'owner_in', amount: 70, nature: 'owner_settlement' });
ok(c.nature === 'owner_in' && c.ownerEffect === 70, 'nature ما بتناسب اتّجاه الحركة (دخل + تسوية) ⇒ بتنتجاهل');
{ const samples = [exp({ kind: 'مصروف', title: 'اشتراك Claude', amount: 30, note: OWN }), exp({ kind: 'مشتريات', amount: 120, note: '[PO:77:g:1] ' + OWN }), exp({ kind: 'مسحوبات شخصية للمدير', amount: 9 }), exp({ kind: 'رأسمالي (رفوف)', amount: 9 }),
    exp({ kind: 'تشغيلي', title: 'إيجار', amount: 9 }), { kind: 'owner_out', amount: 5, note: 'تسوية مستحقات' }, { kind: 'owner_out', amount: 5 }, { kind: 'other_in', amount: 5 }, { kind: 'other_out', amount: 5 }];
  const want = ['subscription/owner/30/false', 'purchase/owner/120/false', 'personal_draw/cash/-9/true', 'operating/cash/0/true', 'operating/cash/0/true', 'owner_settlement/cash/-5/true', 'personal_draw/cash/-5/true', 'other/cash/0/true', 'other/cash/0/true'];
  const sig = x => [x.nature, x.paidBy, x.ownerEffect, x.affectsCash].join('/');
  [undefined, null, '', 'كلمة_غلط'].forEach(nv => ok(samples.every((x, i) => sig(L.classify(Object.assign({}, x, { nature: nv }))) === want[i]), 'nature=' + JSON.stringify(nv) + ' ⇒ ' + samples.length + ' حالات بنفس الناتج القديم')); }
/* السحب الشخصي ما بيدخل مصاريف الربح · وبينقص الصندوق */
{ const X = { expenses: [exp({ id: 'p1', is_general: true, kind: 'تشغيلي', title: 'غدا', amount: 40, nature: 'personal_draw' }), exp({ id: 'p2', is_general: true, kind: 'تشغيلي', title: 'إيجار', amount: 10 })], finMoves: [{ kind: 'owner_out', amount: 25, at: '2026-11-20', nature: 'personal_draw' }], invoices: [], transfers: [], comm: [], opening: 100 };
  const pr = L.profit(X, null, () => null), cc = L.centralCash(X, null);
  ok(pr.expenses === 10 && pr.drawings === 40 && pr.profit === -10 && cc.total === 25, 'سحب شخصي (مصروف أو حركة) ⇒ برّا مصاريف الربح وبينقص الصندوق ← ' + JSON.stringify([pr.expenses, pr.drawings, pr.profit, cc.total])); }
// ── (ج · F1ب) «من جيبي» = ضخّ مربوط + دفعة من الصندوق ⇒ مستحقّ له مرّة وحدة، مو إيداع رأس مال · والصندوق ما بيتغيّر ──
{ const base = { invoices: [], transfers: [], comm: [], opening: 0 }, mv = (ref, a, o) => Object.assign({ id: 'm-' + ref, kind: 'owner_in', amount: a, at: '2026-12-05', box: 'admin', ref: ref, voided: false }, o);
  const g = (ex, fm, more) => L.ownerGrowth(Object.assign({}, base, { expenses: ex, finMoves: fm }, more)).total, cash = (ex, fm) => L.centralCash(Object.assign({}, base, { expenses: ex, finMoves: fm }), null).total;
  const E = o => exp(Object.assign({ id: 'x1', is_general: true, kind: 'تشغيلي', title: 'اشتراك Claude', amount: 20, created_at: '2026-12-05T10:00:00Z' }, o));
  let t = g([E()], [mv('exp:x1', 20)]);
  ok(t.deposits === 0 && t.paidSubs === 20 && t.ownerBalance === 20 && t.netInjected === 20 && cash([E()], [mv('exp:x1', 20)]) === 0, 'مصروف من جيبه (ref=exp) ⇒ مستحقّ 20 · إيداع 0 · صافي الضخّ 20 · الصندوق ثابت ← ' + JSON.stringify([t.deposits, t.paidSubs, t.ownerBalance]));
  t = g([E({ note: OWN })], [mv('exp:x1', 20)]);
  ok(t.paidSubs === 20 && t.ownerBalance === 20, 'العلامة «من: جيب» + ضخّ مربوط لنفس المصروف ⇒ مرّة وحدة ← ' + t.ownerBalance);
  t = g([E()], [mv('exp:x1', 20, { voided: true })]);
  ok(t.ownerBalance === 0 && t.deposits === 0 && cash([E()], [mv('exp:x1', 20, { voided: true })]) === -20, 'انلغى الضخّ وبقي المصروف ⇒ من الصندوق: لا مستحقّ والصندوق −20');
  t = g([E({ voided: true })], [mv('exp:x1', 20)]);
  ok(t.deposits === 20 && t.ownerBalance === 0 && cash([E({ voided: true })], [mv('exp:x1', 20)]) === 20, 'انلغى المصروف وبقي الضخّ ⇒ المال بالصندوق = إيداع (متل قبل) مو مستحقّ');
  t = g([], [mv('exp:x1', 20)]);
  ok(t.deposits === 20, 'المصروف مو بالقائمة (لوحة الإدارة بتخفي الملغى) ⇒ متل الملغى');
  const PO = o => exp(Object.assign({ id: 'q1', is_general: true, kind: 'مشتريات', amount: 300, note: '[PO:9:g:1] دفعها: فلان · من: الصندوق', created_at: '2026-12-05T10:00:00Z' }, o));
  ['po:9', 'po_pay:77'].forEach(ref => { t = g([PO()], [mv(ref, 300)]); ok(t.deposits === 0 && t.paidPurchases === 300 && t.ownerBalance === 300 && cash([PO()], [mv(ref, 300)]) === 0, 'دفعة مورّد من جيبه (' + ref + ') ⇒ مستحقّ 300 مرّة وحدة · الصندوق ثابت'); });
  t = g([PO({ note: '[PO:9:c:1] من: الصندوق', kind: 'استيراد' })], [mv('po_cost:9:cost_customs', 300)]);
  ok(t.paidPurchases === 300 && t.deposits === 0, 'تكاليف فاتورة من جيبه (po_cost) ⇒ مستحقّ');
  t = g([PO()], [mv('po_pay:77', 300)], { poPays: [{ id: 77, purchase_id: 9, voided: true }] });
  ok(t.deposits === 300 && t.ownerBalance === 0, 'الدفعة ملغاة والضخّ ضلّ ⇒ إيداع مو مستحقّ');
  t = g([PO(), PO({ id: 'q2', amount: -300, note: '[PO:9:g:2] تصحيح' })], [mv('po:9', 300)]);
  ok(t.deposits === 300 && t.ownerBalance === 0, 'الفاتورة انعكست كلّها ⇒ إيداع مو مستحقّ');
  t = g([PO({ note: '[PO:9:g:1] ' + OWN })], [mv('po:9', 300)]);
  ok(t.paidPurchases === 300, 'قيد عليه «من: جيب المالك» + ضخّ مربوط بنفس اليوم والمبلغ ⇒ مرّة وحدة ← ' + t.paidPurchases);
  t = g([], [mv(null, 500)]); ok(t.deposits === 500 && t.ownerBalance === 0 && t.permanentCapital === 500, 'إيداع عادي بلا ref ⇒ رأس مال (ما تغيّر)');
}
// ── توافق رجعي ──
ok(typeof L.ownerAccount === 'function' && typeof L.centralCash === 'function', 'ownerAccount/centralCash لسا موجودين (طبقة قراءة فقط)');
/* (ACC-D03 × F1ب) ربح وديعة دفعه المالك من جيبه = مستحقّ له (مو إيداع) — والضخّ الملغى ما بينعدّ */
{ const mv2 = v => ({ kind: 'owner_in', amount: 70, box: 'admin', at: '2026-12-05', ref: 'dep-own:e1', voided: v });
  let q = L.ownerGrowth({ expenses: [], finMoves: [mv2(false)] }).total;
  ok(q.deposits === 0 && q.paidOps === 70 && q.ownerBalance === 70, 'ربح وديعة من جيبه ⇒ مستحقّ 70 مو إيداع');
  q = L.ownerGrowth({ expenses: [], finMoves: [mv2(true)] }).total;
  ok(q.deposits === 0 && q.ownerBalance === 0, 'انعكس الحدث ⇒ صفر'); }
const oa = L.ownerAccount({ expenses: ctx.expenses, finMoves: ctx.finMoves });
ok(oa && typeof oa.net === 'number', 'ownerAccount بيشتغل كالسابق ← net=' + oa.net);
console.log(fails ? `FAIL ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
