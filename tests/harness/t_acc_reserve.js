// (ACC-D13 · seq A1224 · A1232) «الزيادة» عالأوردر = احتياط مرتجعات: المحصَّل (مكتملة) − خسائر المرتجعات (أجور + تالف) = الصافي
global.window = global; require('../../gmt-carrierstmt.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const O = [
  { id: 1, status: 'completed', notes: 'أجور شحن مضافة على التحصيل: $3', delivered_at: '2026-11-10' },
  { id: 2, status: 'completed', notes: 'أجور شحن ضمن الإجمالي: $5 (المبلغ الأصلي $95)', delivered_at: '2026-11-12' },
  { id: 3, status: 'shipped', notes: 'أجور شحن مضافة على التحصيل: $4' },                       // لسّا ما انحصّل
  { id: 4, status: 'completed', notes: 'أجور شحن مضافة على التحصيل: $2', is_deleted: true },   // محذوف
  { id: 5, status: 'completed', notes: 'أجور شحن مضافة على التحصيل: $7', delivered_at: '2026-10-01' }];
const E = [
  { kind: 'مصاريف الأوردرات المرتجعة', amount: 6, currency: 'usd', created_at: '2026-11-15' },
  { kind: 'خسائر', category: 'مرتجع تالف', amount: 10, currency: 'usd', created_at: '2026-11-16' },
  { kind: 'خسائر', category: 'مرتجع تالف', amount: 50, currency: 'usd', created_at: '2026-11-16', voided: true },
  { kind: 'تشغيلي', amount: 99, currency: 'usd', created_at: '2026-11-16' }];
const M = GMTCarrierStmt.reserve(O, E, { from: '2026-11-01' }), A = GMTCarrierStmt.reserve(O, E, {});
ok(M.extra === 8 && M.nExtra === 2, 'الزيادة المحصّلة بتشرين التاني = 3 + 5 (المشحون والمحذوف برّا): ' + M.extra);
ok(M.losses === 16 && M.nLoss === 2, 'خسائر المرتجعات = 6 أجور + 10 تالف (الملغى والتشغيلي برّا): ' + M.losses);
ok(M.net === -8, 'الصافي = 8 − 16 = −8 (الاحتياط ما غطّى): ' + M.net);
ok(A.extra === 15 && A.net === -1, 'من الأوّل: 15 − 16 = −1');
console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
