// (ACC-D01 م١+م٢ · المالك س1178/س1179 + نموذج ChatGPT) GMTLedger.classify + ownerGrowth — دوالّ صرفة (بلا شبكة/متصفّح)
const fs = require('fs'), path = require('path'), vm = require('vm');
const sb = { window: {}, document: {}, localStorage: { getItem() { return null; }, setItem() {} }, console };
sb.window.window = sb.window; vm.createContext(sb); vm.runInContext(fs.readFileSync(path.join(__dirname, '..', '..', 'gmt-ledger.js'), 'utf8'), sb);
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
// ── توافق رجعي ──
ok(typeof L.ownerAccount === 'function' && typeof L.centralCash === 'function', 'ownerAccount/centralCash لسا موجودين (طبقة قراءة فقط)');
const oa = L.ownerAccount({ expenses: ctx.expenses, finMoves: ctx.finMoves });
ok(oa && typeof oa.net === 'number', 'ownerAccount بيشتغل كالسابق ← net=' + oa.net);
console.log(fails ? `FAIL ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
