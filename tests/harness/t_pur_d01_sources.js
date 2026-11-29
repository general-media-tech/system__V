// (PUR-D01 · seq 1176) مقارنة الشراء: نفس المنتج من سوريا/الصين/أوروبا — آخر سعر + الكلفة الواصلة (مع حصّة تكاليف فاتورته)
global.window = global; require('../../gmt-poreports.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const R = GMTPoReports.build([
  { id: 1, inv_number: 'PO-1', inv_type: 'instant', inv_date: '2026-10-01', currency: 'USD', items_snapshot: [{ id: 'A', name: 'كاميرا', qty: 2, unit_price: 100 }], cost_local: 10 },
  { id: 2, inv_number: 'CN-1', inv_type: 'china', inv_date: '2026-10-05', currency: 'USD', items_snapshot: [{ id: 'A', name: 'كاميرا', qty: 10, unit_price: 60 }, { id: 'B', name: 'حامل', qty: 5, unit_price: 20 }], cost_shipping: 140, cost_customs: 60 },
  { id: 3, inv_number: 'PO-2', inv_type: 'instant', inv_date: '2026-11-01', currency: 'USD', items_snapshot: [{ id: 'A', name: 'كاميرا', qty: 1, unit_price: 95 }] },
], { now: '2026-11-30T00:00:00Z' });
const A = (R.sources || []).find(x => x.id === 'A');
ok(A && A.src.sy && A.src.cn && !A.src.eu, 'كاميرا: إلها سوريا والصين');
ok(A && A.src.sy.u === 95 && A.src.sy.landed === 95 && A.src.sy.inv === 'PO-2', 'سوريا = آخر شراء (95) وما عليه تكاليف: ' + JSON.stringify(A && A.src.sy));
ok(A && A.src.cn.u === 60 && A.src.cn.landed === 77.14, 'الصين: 60 + حصّة التكاليف (200 ÷ 700 = 28.6%) ⇐ 77.14 ' + JSON.stringify(A && A.src.cn));
ok(A && A.best === 'cn', 'الأرخص واصل = الصين');
ok(!(R.sources || []).some(x => x.id === 'B'), 'منتج من مصدر واحد ما بيدخل المقارنة');
console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
