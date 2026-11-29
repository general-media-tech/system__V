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
window.GMT_FIN = { ownerNames: ['شخص آخر'], cutover: '2026-01-01' };
ok(L.fundSource(exp[0]) === 'cash' && L.fundSource(exp[2]) === 'cash', 'الإعداد (fin_cfg) بيغيّر التصنيف');
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
