// (PUR-D08d) اختبارات GMTPoHealth النقية
const H = require('../../gmt-pohealth.js'); let pass = 0, fail = 0;
function ok(v, label) { if (v) { pass++; console.log('  ✔ ' + label); } else { fail++; console.log('  ✘ ' + label); } }
let r = H.compute([{ id: 1, supplier: '', items_snapshot: [{ name: 'x', qty: 1, unit_price: 0 }, { id: 9, name: 'y', qty: 2, unit_price: 4 }] }], [], { today: '2026-12-17' });
ok(r.noSupplier === 1, 'فاتورة بلا مورّد'); ok(r.unlinkedItems === 1, 'بند بلا ربط منتج'); ok(r.missingCost === 1, 'بند بكلفة ناقصة');
r = H.compute([{ id: 1, supplier: 'ABC', items_snapshot: [{ id: 2, unit_price: 3, qty: 1 }] }], [], { today: '2026-12-17' });
ok(r.noSupplier === 0 && r.unlinkedItems === 0 && r.missingCost === 0, 'الحالات السليمة لا تُعدّ');
r = H.compute([{ id: 2, supplier_id: 'sup-2', items_snapshot: [] }], [], { today: '2026-12-17' }); ok(r.noSupplier === 0, 'معرّف المورّد يكفي عند غياب الاسم');
r = H.compute([{ id: 1, supplier: 'ABC', total_amount: 100, items_snapshot: [] }], [{ purchase_id: 1, usd: 20, due_at: '2026-12-16', voided: false }], { today: '2026-12-17' });
ok(r.latePayments === 1, 'دفعة مستحقة وفاتورتها ما زال عليها رصيد');
r = H.compute([{ id: 1, supplier: 'ABC', total_amount: 100, items_snapshot: [] }], [{ purchase_id: 1, usd: 20, due_at: '2026-12-15' }, { purchase_id: 1, usd: 20, due_at: '2026-12-20' }], { today: '2026-12-17' }); ok(r.latePayments === 0, 'اعتماد آخر موعد استحقاق مثل GMTPoPay');
r = H.compute([{ id: 1, supplier: 'ABC', total_amount: 100, items_snapshot: [] }], [{ purchase_id: 1, usd: 100, due_at: '2026-12-16', voided: false }], { today: '2026-12-17' });
ok(r.latePayments === 0, 'موعد قديم لكن الفاتورة مسددة');
r = H.compute([{ id: 1, supplier: 'ABC', total_amount: 100, items_snapshot: [] }], [{ purchase_id: 1, usd: 20, due_at: '2026-12-16', voided: true }], { today: '2026-12-17' });
ok(r.latePayments === 0, 'الدفعة الملغاة لا تُحسب');
r = H.compute([{ id: 1, supplier: 'ABC', total_amount: 100, items_snapshot: [] }], [{ purchase_id: 1, usd: 20, due_at: '2026-12-17' }], { today: '2026-12-17' });
ok(r.latePayments === 0, 'استحقاق اليوم ليس متأخراً');
r = H.compute([], [], { today: '2026-12-17' }); ok(r.noSupplier === 0 && r.unlinkedItems === 0 && r.missingCost === 0 && r.latePayments === 0, 'قوائم فارغة');
r = H.compute([{ id: 1, items_snapshot: '[{"id":1,"qty":1,"orig_unit_price":5}]' }], [], { today: '2026-12-17' }); ok(r.noSupplier === 1 && r.missingCost === 0, 'JSON محفوظ كنص وحقول مورّد ناقصة');
r = H.compute([{ id: 1, supplier: 'x', status: 'arrived', items_snapshot: [] }], [], { today: '2026-12-17' }); ok(r.arrivedNoReceive === null && r.notes.some(x => /arrivedNoReceive/.test(x)), 'لا اختراع لتمييز الوصول عن الاستلام');
r = H.compute([], [], {}); ok(r.latePayments === null && r.asOf === null && r.notes.length === 2, 'التاريخ غير الممرّر ينتج null مع تفسير');
r = H.compute(null, null, { today: '2026-12-17' }); ok(r.noSupplier === 0 && r.latePayments === 0, 'مدخلات غير مصفوفات لا ترمي');
console.log(fail ? `FAIL ${fail}/${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
