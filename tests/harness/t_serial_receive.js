// (INV-F39d) gmt-serial-receive.js — وحدة نقيّة: بيانات **اصطناعية** (لا أرقام ولا عملاء حقيقيين)
const R = require('../../gmt-serial-receive.js');
let pass = 0, fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const U1 = '11111111-aaaa-bbbb-cccc-000000000001', U2 = '22222222-aaaa-bbbb-cccc-000000000002';
const inv = { id: 4321, inv_number: 'TEST-INV-1', dest_branch: 'haleb', arrived_at: '2026-12-21T10:00:00Z' };
const costOf = l => (l.alloc != null ? l.alloc : l.unit_price);
// ① الحالة العادية
let p = R.rowsFor(inv, [{ id: U1, name: 'منتج اصطناعي', qty: 2, unit_price: 100, alloc: 120.08333, serials: [{ code: 'SN-A1', kind: 'serial' }, { code: '490154203237518', kind: 'imei' }] }], { costOf, moved: { [U1]: 2 }, by: 'tester' });
ok(p.rows.length === 2 && !p.skipped.length, 'سطر بكمية ٢ ورقمين ⇒ صفّان');
const r0 = p.rows[0];
ok(r0.status === 'in_stock' && r0.product_id === U1 && r0.branch_key === 'haleb' && r0.purchase_invoice_id === 4321 && r0.purchase_ref === 'TEST-INV-1' && r0.created_by === 'tester', 'الحقول: in_stock · المنتج · الفرع · الفاتورة (رقم) · المرجع · المنشئ');
ok(r0.purchase_cost === 120.0833, 'الكلفة الواصلة تُقرَّب لـ٤ خانات: ' + r0.purchase_cost);
ok(p.rows[1].kind === 'imei' && r0.kind === 'serial', 'النوع محفوظ');
ok(r0.purchased_at === '2026-12-21T10:00:00.000Z' && r0.history[0].ev === 'purchase_received' && r0.history[0].ref === 'TEST-INV-1', 'تاريخ الشراء = وصول الفاتورة · سجلّ حدث');
// ② نصوص بدل كائنات + قصّ
p = R.rowsFor(inv, [{ id: U1, qty: 1, unit_price: 5, serials: [' SN-B ' ] }], { moved: { [U1]: 1 } });
ok(p.rows[0].code === 'SN-B' && p.rows[0].kind === 'serial', 'رقم نصّي ⇒ يُقصّ ويصير serial');
// ③ استلام جزئي ⇒ تخطّي
p = R.rowsFor(inv, [{ id: U1, qty: 3, unit_price: 5, serials: [{ code: 'P1' }, { code: 'P2' }, { code: 'P3' }] }], { moved: { [U1]: 2 } });
ok(!p.rows.length && p.skipped.length === 3 && p.skipped.every(x => x.why === 'partial'), 'نُقلت ٢ من ٣ ⇒ ما بنسجّل (partial) — لا تخمين');
// ④ منتج جديد لسّا ما انحفظ
p = R.rowsFor(inv, [{ id: -5, qty: 1, unit_price: 5, serials: [{ code: 'N1' }] }], { moved: { '-5': 1 } });
ok(!p.rows.length && p.skipped[0].why === 'pending_product', 'منتج بمعرّف سالب ⇒ pending_product');
// ⑤ تكرار بنفس الدفعة + أرقام زيادة عن الكمية
p = R.rowsFor(inv, [{ id: U1, qty: 1, unit_price: 5, serials: [{ code: 'D1' }, { code: 'D2' }] }, { id: U2, qty: 1, unit_price: 5, serials: [{ code: 'D2' }] }], { moved: { [U1]: 1, [U2]: 1 } });
ok(p.rows.length === 2 && p.skipped.length === 1 && p.skipped[0].code === 'D2' && p.skipped[0].why === 'over_qty', 'رقم زيادة عن كمية سطره ⇒ over_qty (ويُسجَّل بسطره الصحيح لو موجود)');
p = R.rowsFor(inv, [{ id: U1, qty: 2, unit_price: 5, serials: [{ code: 'D1' }] }, { id: U2, qty: 1, unit_price: 5, serials: [{ code: 'D1' }] }], { moved: { [U1]: 2, [U2]: 1 } });
ok(p.rows.length === 1 && p.skipped[0].why === 'dup_in_batch', 'نفس الرقم بسطرين ⇒ dup_in_batch');
// ⑥ كلفة غير صالحة ⇒ null (مو صفر)
p = R.rowsFor(inv, [{ id: U1, qty: 1, unit_price: 0, serials: [{ code: 'Z1' }] }], { moved: { [U1]: 1 } });
ok(p.rows[0].purchase_cost === null, 'بلا كلفة ⇒ null (ما بنكتب صفر)');
// ⑦ بلا moved ⇒ بنفترض كامل (الاستعمال الصريح)
p = R.rowsFor(inv, [{ id: U1, qty: 1, unit_price: 9, serials: [{ code: 'M1' }] }], {});
ok(p.rows.length === 1, 'بلا خريطة moved ⇒ ما في فحص جزئي');
// ⑧ register: إدخال · idempotent · تعارض
(async () => {
  const base = R.rowsFor(inv, [{ id: U1, qty: 2, unit_price: 10, serials: [{ code: 'R1' }, { code: 'R2' }] }], { moved: { [U1]: 2 } }).rows;
  let posted = null;
  let res = await R.register(base, { get: async () => [], post: async r => { posted = r; } });
  ok(res.inserted === 2 && posted.length === 2 && !res.conflicts.length, 'سجلّ فاضي ⇒ إدخال ٢ بدفعة وحدة');
  posted = null;
  res = await R.register(base, { get: async () => [{ code: 'R1', status: 'in_stock', product_id: U1, purchase_invoice_id: 4321 }, { code: 'R2', status: 'in_stock', product_id: U1, purchase_invoice_id: 4321 }], post: async r => { posted = r; } });
  ok(res.inserted === 0 && res.same === 2 && posted === null, 'إعادة الترحيل: نفس الفاتورة ⇒ تخطّي كامل بلا كتابة (idempotent)');
  posted = null;
  res = await R.register(base, { get: async () => [{ code: 'R2', status: 'sold', product_id: U1, purchase_invoice_id: 9 }], post: async r => { posted = r; } });
  ok(res.blocked && res.conflicts.length === 1 && res.conflicts[0].why === 'sold' && posted === null, 'رقم مباع ⇒ تعارض + ما بنكتب ولا واحد (كلّها أو ولا شي)');
  res = await R.register(base, { get: async () => [{ code: 'R1', status: 'in_stock', product_id: U2, purchase_invoice_id: 4321 }], post: async () => {} });
  ok(res.blocked && res.conflicts[0].why === 'other_product', 'رقم لمنتج تاني ⇒ other_product');
  res = await R.register(base, { get: async () => [{ code: 'R1', status: 'in_stock', product_id: U1, purchase_invoice_id: 77 }], post: async () => {} });
  ok(res.blocked && res.conflicts[0].why === 'other_invoice', 'نفس المنتج بفاتورة تانية ⇒ other_invoice');
  res = await R.register(base, { get: async () => [{ code: 'R1', status: 'void', product_id: U2, purchase_invoice_id: 1 }], post: async r => { posted = r; } });
  ok(res.inserted === 2 && !res.blocked, 'سجلّ ملغى (void) ما بيعتبر تعارض');
  res = await R.register(base, { get: async () => [], post: async () => { throw new Error('HTTP 500'); } });
  ok(res.inserted === 0 && /500/.test(res.error), 'فشل الكتابة ⇒ بيرجّع error ولا بيرمي');
  res = await R.register([], { get: async () => { throw new Error('ما لازم يُنادى'); }, post: async () => {} });
  ok(res.inserted === 0 && res.error === null, 'بلا صفوف ⇒ ما بيلمس الشبكة');
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})();
