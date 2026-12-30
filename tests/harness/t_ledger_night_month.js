// ACC-F33 — حركة بعد نصّ الليل أوّل الشهر/السنة بتنحسب بشهرها (دمشق) بحساب المالك والنموّ، مو بالشهر اللي قبله
const fs = require('fs'), path = require('path'), vm = require('vm');
let bad = 0; const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) bad++; };
const g = { console, Date, Math, JSON, Set, Map, setTimeout }; g.window = g; g.globalThis = g; vm.createContext(g);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', '..', 'gmt-ledger.js'), 'utf8'), g); const L = g.GMTLedger;
const night = '2026-12-31T22:30:00+00:00', day = '2026-12-31T10:00:00+00:00';   // ١:٣٠ الصبح ١ ك٢ بدمشق · ظهر ٣١ ك١
const ctx = { invoices: [], expenses: [], finMoves: [{ id: 1, kind: 'owner_out', amount: 10, created_at: night }, { id: 2, kind: 'owner_out', amount: 7, created_at: day }, { id: 3, kind: 'owner_in', amount: 5, at: '2026-12-31', created_at: night }],
  transfers: [{ id: 't', type: 'drawing', amount: 4, created_at: night, status: 'approved' }] };
for (const f of ['ownerAccount', 'ownerGrowth']) {
  const r = JSON.parse(JSON.stringify(L[f](ctx, {}))), s = JSON.stringify(r), rows = r.months || r.rows || Object.values(r).find(Array.isArray) || [], of = ym => rows.find(x => x.ym === ym) || {};
  ok(of('2027-01').drawings === 14 && of('2026-12').drawings === 7, f + ': سحوبات ١ ك٢ = 14 و٣١ ك١ = 7 ← ' + s.slice(0, 260));
  ok((of('2026-12').funded || of('2026-12').deposits) === 5, f + ': التاريخ المكتوب باليد (at) بيضلّ متل ما هو');
}
console.log(bad ? 'FAIL ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
