// ⚠️ ثغرات مثبتة بأرقام مال معروضة — **بتفشل عمداً** (الاسم مو t_* كي ما تدخل بالحزم): تصليحها بيغيّر أرصدة موجودة ⇒ بدّه قرار، ما انصلّحت بصمت.
// التشغيل: node tests/harness/known_pos_money_gaps.js  (بلا خوادم) · لمّا وحدة تنصلح انقلها لـt_fin_core.js / t_pos_stmt_admin.js.
global.window = globalThis; window.GMTCashTx = null; require('../../gmt-ledger.js');
const L = window.GMTLedger; let open = 0;
const gap = (fixed, m) => { console.log((fixed ? '  ✔ انصلحت: ' : '  ✘ لسّا مفتوحة: ') + m); if (!fixed) open++; };
const cash = (T) => L.centralCash({ invoices: [], transfers: T, comm: [], expenses: [], isMgmt: (k) => k === 'hq', opening: 0 }, null);
const at = '2026-12-01T10:00:00Z';
{ const R = cash([{ id: 'p', branch_key: 'daraa', type: 'remit', kind: 'pos_sent', status: 'pending', amount: 50, created_at: at }]);
  gap(R.lines.branchIn === 0, 'S01b-①: «بعت للإدارة» لسّا بالطريق (ما أكّدها الأدمن) لازم ما تدخل صندوق الإدارة — هلّق داخلة: ' + R.lines.branchIn); }
{ const O = L.ownerAccount({ expenses: [], finMoves: [], transfers: [{ id: 'd', branch_key: 'daraa', type: 'drawing', status: 'received', amount: 50, created_at: at }] });
  gap(O.drawings === 50, 'S01b-②: سحب المالك لجيبه من درج فرع (drawing 50) لازم يبيّن بـ«سحوباته» بحساب المالك — هلّق: ' + O.drawings); }
{ /* نفس قصّ statementMonth/periodSummary: أوّل ١٠ حروف من وقت UTC */
  const sale = '2026-11-30T22:30:00+00:00', local = new Date(sale).toLocaleDateString('en-CA', { timeZone: 'Asia/Damascus' }), src = require('fs').readFileSync(require('path').join(__dirname, '../../gmt-staff.js'), 'utf8');
  const utcCut = /: \(x\) => String\(x\.at \|\| ''\)\.slice\(0, 10\)/.test(src);
  gap(!utcCut, 'S01m-③: بيع الساعة ١:٣٠ بالليل بدمشق (' + local + ') بينحسب بكشف الأسبوع/الشهر على يوم ' + sale.slice(0, 10) + ' (توقيت UTC) — الرصيد صحيح، بس الشهر غلط لبيوع ١٢–٣ بالليل'); }
console.log(open ? 'مفتوح ' + open + ' / 3' : 'كلّهم انصلحوا — انقلهم لاختبار دائم'); process.exit(open ? 1 : 0);
