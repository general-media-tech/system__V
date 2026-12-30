// (CEN-Y01) حساب المركز المعتمد: الدفعات · ربحه وحقّنا · المرتجع · الحساب والتأخير — بلا متصفّح وبلا قاعدة
const C = require('../../gmt-center.js');
let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '✔ ' : '✘ ') + m); if (!c) bad++; };
const J = JSON.stringify, lots = () => [{ id: 'b', product_id: 1, left: 5, price: 110, at: '2027-02-01', serials: ['SN9'] }, { id: 'a', product_id: 1, left: 2, price: 100, at: '2027-01-01' }, { id: 'c', product_id: 2, left: 1, price: 33.33, at: '2027-01-05' }];
let L = lots(), r = C.allocate(L, [{ product_id: 1, qty: 3 }]);
ok(r.ok && J(r.lines[0].uses.map(u => [u.lot_id, u.qty, u.price])) === '[["a",2,100],["b",1,110]]', 'بيع 3 بيقطع دفعتين: الأقدم أوّل');
ok(J(L) === J(lots()), 'الدفعات الأصلية ما انلمست');
ok(J(C.split(375, r.lines[0].uses)) === '{"net":375,"due":310,"profit":65}', 'إلنا 310 وربحه 65');
r = C.allocate(lots(), [{ product_id: 1, qty: 1, serials: ['sn9'] }]); ok(r.lines[0].uses[0].lot_id === 'b', 'الرقم التسلسلي من دفعته مو الأقدم');
r = C.allocate([{ id: 'x', product_id: 1, left: 1, price: 50, at: '1', serials: ['S1'] }, { id: 'y', product_id: 1, left: 1, price: 60, at: '2' }], [{ product_id: 1, qty: 1 }, { product_id: 1, qty: 1, serials: ['S1'] }]);
ok(r.ok && r.lines[0].uses[0].lot_id === 'y' && r.lines[1].uses[0].lot_id === 'x', 'سطر بلا رقم ما بياخد القطعة المحجوزة لرقمها');
ok(C.allocate(lots(), [{ product_id: 1, qty: 2, serials: ['SN9', 'SN9'] }]).code === 'serial_twice', 'رقم مكرّر مرفوض');
ok(C.allocate(lots(), [{ product_id: 1, qty: 8 }]).code === 'short' && C.allocate(lots(), [{ product_id: 9, qty: 1 }]).code === 'short', 'أكتر من الموجود أو منتج بلا دفعة ⇒ ما بينباع');
ok(C.allocate(lots(), [{ product_id: 1, qty: 4 }, { product_id: 1, qty: 4 }]).code === 'short', 'نفس المنتج بسطرين ما بينحسب مرّتين');
ok([0, -1, 1.5, 'x'].every(q => C.allocate(lots(), [{ product_id: 1, qty: q }]).code === 'qty'), 'كمّية غلط مرفوضة');
ok([null, '', undefined, 'x', -5].every(p => C.allocate([{ id: 1, product_id: 1, left: 1, price: p }], [{ product_id: 1, qty: 1 }]).code === 'no_price'), 'دفعة بلا سعر ⇒ ما بينباع بصفر');
ok(C.split(95, [{ price: 100, qty: 1 }]).profit === -5 && C.split(95, [{ price: 100, qty: 1 }]).due === 100, 'باع تحت سعرنا ⇒ إلنا كامل والفرق عليه');
ok(C.split(133.2, [{ price: 100, qty: 1 }]).profit === 33.2, 'بلا جبر: 33.20 بتضلّ 33.20');
const u = [{ lot_id: 'a', product_id: 1, qty: 2, price: 100 }, { lot_id: 'b', product_id: 1, qty: 1, price: 110 }];
let b1 = C.giveBack(u, 1), b2 = C.giveBack(u, 2, b1.back);
ok(b1.due === 110 && b1.back[0].lot_id === 'b' && b2.due === 200 && C.giveBack(u, 1, b1.back.concat(b2.back)).code === 'over', 'مرتجع على مرّتين: كلّ قطعة لدفعتها بسعر البيع، والرابعة مرفوضة');
let A = C.account({ now: '2027-03-20', sales: [{ no: 2, at: '2027-03-15', due: 50 }, { no: 1, at: '2027-03-01', due: 100 }], paid: [{ amount: 60 }], fees: [{ amount: 3 }] });
ok(A.balance === 93 && J(A.overdue) === '[{"no":1,"at":"2027-03-01","rest":40}]', 'باقي 93، والمتأخّر القديمة بس: ' + J(A));
/* آلاف العمليّات العشوائية: ولا قطعة ولا سنت بيضيع */
let seed = 7; const R = k => (seed = (seed * 1103515245 + 12345) % 2147483648) % k; let leak = 0;
for (let t = 0; t < 3000; t++) {
  const X = Array.from({ length: 1 + R(5) }, (_, i) => ({ id: i, product_id: R(2), left: R(6), price: R(50000) / 100, at: String(R(9)) })), I = [{ product_id: 0, qty: 1 + R(6) }, { product_id: 1, qty: 1 + R(6) }];
  const a = C.allocate(X, I), have = p => X.filter(x => x.product_id === p).reduce((s, x) => s + x.left, 0), can = I.every(i => have(i.product_id) >= i.qty);
  if (a.ok !== can) { leak++; continue; } if (!a.ok) continue;
  const U = a.lines.flatMap(l => l.uses), net = R(300000) / 100, s = C.split(net, U);
  if (Math.round((s.due + s.profit) * 100) !== Math.round(net * 100) || a.left.some(l => l.left < 0) || U.reduce((q, x) => q + x.qty, 0) !== I[0].qty + I[1].qty) leak++;
  const g = C.giveBack(a.lines[0].uses, I[0].qty); if (!g.ok || Math.round(g.due * 100) !== Math.round(C.split(0, a.lines[0].uses).due * 100)) leak++;
}
ok(!leak, '3000 بيعة عشوائية: ولا قطعة ولا سنت بيضيع (' + leak + ')');
console.log(bad ? '❌ ' + bad : '✅ ' + n + ' فحص'); process.exit(bad ? 1 : 0);
