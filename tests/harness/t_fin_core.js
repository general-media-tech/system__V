// (المركز المالي F1 · seq A1177–A1179 · A1183) مصدر المال لكلّ دفعة شراء + حساب المالك — بلا خوادم
global.window = globalThis; window.GMTCashTx = null; require('../../gmt-ledger.js');
const L = window.GMTLedger;
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const E = (pid, seq, amt, payer, at) => ({ note: '[PO:' + pid + ':g:' + seq + '] دفعها: ' + payer, amount: amt, currency: 'usd', approved: true, voided: false, is_general: true, created_at: at });
const exp = [E(1, 1, 1000, 'محمد خير', '2026-10-05T10:00:00Z'), E(1, 2, -200, 'محمد خير ', '2026-11-22T10:00:00Z'), E(2, 1, 500, 'الإدارة', '2026-06-01T10:00:00Z'),
  E(3, 1, 300, 'الإدارة', '2026-12-05T10:00:00Z'), E(4, 1, 100, 'تصحيح بأمر المالك (seq A1171: مدفوعة كلها)', '2026-11-29T10:00:00Z'),
  { note: 'مسحوبات · النوع: مسحوبات', kind: 'مسحوبات', amount: 80, currency: 'usd', approved: true, is_general: true, created_at: '2026-11-10T10:00:00Z' }];
ok(L.fundSource(exp[0]) === 'owner' && L.fundSource(exp[1]) === 'owner' && L.fundSource(exp[4]) === 'owner', 'دفعها المالك (حتى بمسافة زايدة وقيد التصحيح) = تمويل منه');
ok(L.fundSource(exp[2]) === 'unknown', '«الإدارة» قبل البداية النظيفة = مصدر غير موثَّق (A1183)');
ok(L.fundSource(exp[3]) === 'cash', '«الإدارة» بعد البداية النظيفة = من الصندوق');
const C = L.centralCash({ invoices: [], transfers: [], comm: [], expenses: exp, isMgmt: () => true, opening: 0 }, null);
ok(C.lines.ownerFunded === 900 && C.lines.unknownFunded === 500 && C.lines.purchasesPaid === 300, 'الصندوق: من جيب المالك 900 · غير موثَّق 500 · من الصندوق 300: ' + JSON.stringify({ o: C.lines.ownerFunded, u: C.lines.unknownFunded, p: C.lines.purchasesPaid }));
ok(C.total === -380, 'الرصيد = −300 (مشتريات من الصندوق) −80 (سحب) فقط: ' + C.total);
const OA = L.ownerAccount({ expenses: exp });
ok(OA.funded === 900 && OA.drawings === 80 && OA.net === 820 && OA.unknown === 500, 'حساب المالك: ضخّ 900 · سحب 80 · صافي 820 · غير موثَّق 500');
ok(OA.months[0].ym >= OA.months[OA.months.length - 1].ym, 'الأشهر: الأحدث أوّلاً');
// (A1200) «دفعها: X» = اسم الفاتح للنظام مو مصدر المال: علامة «من:» بتغلب · من explicitFrom وطالع بلا علامة = الصندوق · التخفيض بيورث مصدر الدفعة
const e5 = E(5, 1, 180, 'محمد خير', '2026-11-29T08:15:00Z'), e6 = { ...E(6, 1, 100, 'محمد خير', '2026-11-29T09:00:00Z') }; e6.note += ' · من: جيب المالك';
const e7 = { ...E(5, 2, 50, 'محمد خير', '2026-11-20T09:00:00Z') }; e7.note += ' · من: الصندوق';
ok(L.fundSource(e5) === 'cash' && L.fundSource(e6) === 'owner' && L.fundSource(e7) === 'cash', 'A1200: بعد 29 ت2 بلا علامة = الصندوق · «من: جيب» = المالك · «من: الصندوق» بتغلب الاسم القديم');
const red = [E(8, 1, 400, 'محمد خير', '2026-11-07T10:00:00Z'), { ...E(8, 2, -100, 'محمد خير · تخفيض', '2026-11-29T08:13:00Z') }];
const srcOf = L.sourcesOf(red);
ok(srcOf(red[1]) === 'owner', 'التخفيض بيورث مصدر الدفعة الأصلية (CN-0007 −400) — ما بينحسب «رجع للصندوق»');
const FM = [{ kind: 'owner_in', amount: 500, at: '2026-11-29' }, { kind: 'owner_out', amount: 50, at: '2026-11-29' }, { kind: 'other_in', amount: 20, at: '2026-11-29' }, { kind: 'owner_in', amount: 999, at: '2026-11-29', voided: true }];
const C2 = L.centralCash({ invoices: [], transfers: [], comm: [], expenses: [], finMoves: FM, isMgmt: () => true, opening: 0 }, null);
ok(C2.total === 470 && C2.lines.ownerIn === 500 && C2.lines.ownerOut === 50 && C2.lines.otherIn === 20, 'الصندوق: ضخّ 500 − سحب 50 + دخل 20 = 470 (الملغاة ما بتنحسب): ' + C2.total);
const OA2 = L.ownerAccount({ expenses: [], finMoves: FM });
ok(OA2.funded === 500 && OA2.drawings === 50 && OA2.net === 450, 'حساب المالك: الضخّ المسجّل 500 · السحب 50 · صافي 450');
window.GMT_FIN = { ownerNames: ['شخص آخر'], cutover: '2026-01-01' };
ok(L.fundSource(exp[0]) === 'cash' && L.fundSource(exp[2]) === 'cash', 'الإعداد (fin_cfg) بيغيّر التصنيف');
/* (POS-S01b · حالة درعا) تسوية + عمولتين مدفوعتين من الدرج + حركة alias + remit ⇒ الإدارة تستلم المحوَّل فقط */
(function () {
  window.GMT_FIN = undefined;
  const T = [
    { id: 't1', branch_key: 'daraa', type: 'remit', amount: 100, status: 'confirmed', created_at: '2026-12-01T10:00:00Z' },
    { id: 't2', branch_key: 'daraa', type: 'expense', kind: 'commission', amount: -10, settlement_id: 's1', status: 'confirmed', created_at: '2026-12-01T11:00:00Z' },
    { id: 't3', branch_key: 'daraa', type: 'drawing', amount: 22, status: 'confirmed', created_at: '2026-12-02T10:00:00Z' },
    { id: 't4', branch_key: 'daraa', type: 'comm_box', amount: 5, status: 'confirmed', created_at: '2026-12-02T11:00:00Z' },
    { id: 't5', branch_key: 'daraa', type: 'remit', amount: 50, status: 'cancelled', created_at: '2026-12-03T10:00:00Z' }
  ];
  const CM = [{ id: 1, amount: 6, paid: true, paid_at: '2026-12-01T12:00:00Z', settlement_id: 's1' }, { id: 2, amount: 4, paid: true, paid_at: '2026-12-01T12:00:00Z', settlement_id: 's1' }];
  const R = L.centralCash({ invoices: [], transfers: T, comm: CM, expenses: [], isMgmt: (k) => k === 'hq', opening: 0 }, null);
  ok(R.lines.branchIn === 100, 'درعا: الإدارة تستلم المحوَّل (remit) فقط = 100 — السحب/comm_box/الملغاة ما بتدخل');
  ok(R.lines.commPaid === 0, 'درعا: عمولات مدفوعة من الدرج بنفس التسوية ما بتنطرح من صندوق الإدارة');
})();
/* (POS-S01b · باقي القبول) عكوس الأنواع الجديدة · alias بلا تسوية بالقائمة · pending قديم بلا kind = واصل */
(function () {
  const cash = (T, CM) => L.centralCash({ invoices: [], transfers: T, comm: CM || [], expenses: [], isMgmt: (k) => k === 'hq', opening: 0 }, null);
  const x = (id, type, amount, o) => Object.assign({ id, branch_key: 'daraa', type, amount, status: 'received', created_at: '2026-12-01T10:00:00Z' }, o || {});
  let R = cash([x('a', 'remit', 50), x('b', 'reversal', 50, { kind: 'reversal:a' })]);
  ok(R.lines.branchIn === 0 && R.total === 0, 'عكس ترحيل (زرّ ↩️ عكس) ⇒ صندوق الإدارة بيرجع صفر');
  R = cash([x('a', 'drawing', 50), x('b', 'comm_box', 5), x('c', 'kasr', 3), x('d', 'emp_debt', 2)].concat(['a', 'b', 'c', 'd'].map((k) => x('r' + k, 'reversal', 9, { reversed_of: k }))));
  ok(R.total === 0 && R.lines.branchIn === 0, 'drawing/comm_box/kasr/emp_debt وعكوسها ⇒ ولا أثر على صندوق الإدارة');
  R = cash([x('b', 'comm_box', 10, { kind: 'commission', settlement_id: 7 })], [{ id: 1, amount: 10, paid: true, settlement_id: 7, paid_at: '2026-12-01T12:00:00Z' }, { id: 2, amount: 4, paid: true, settlement_id: 8, paid_at: '2026-12-01T12:00:00Z' }]);
  ok(R.lines.commPaid === 4 && R.total === -4, 'عمولة من الدرج ما بتنطرح · واللي دفعتها الإدارة من جيبها (تسوية تانية) بتنطرح 4');
  ok(cash([x('a', 'remit', 30, { status: 'pending' })]).lines.branchIn === 30, 'صفّ قديم pending بلا kind = واصل (30)');
})();
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
