// (CEN-Y01) حساب المركز المعتمد: الدفعات · ربحه وحقّنا · المرتجع — بلا متصفّح وبلا قاعدة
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
/* الكشف — بنفس GMTCash الحقيقي */
{ const src = require('fs').readFileSync(require('path').join(__dirname, '../../gmt-core.js'), 'utf8'), e = src.indexOf('window.GMTCash = {'), b0 = src.lastIndexOf('\n(function', e); global.window = global; (0, eval)(src.slice(b0, src.indexOf('})();', e) + 5));
  const now = Date.parse('2027-03-20'), A = { due: 300, fees: [{ usd: 7 }], sales: [{ pool: '1', at: '2027-03-01', due: 200 }, { pool: '2', at: '2027-03-18', due: 100 }, { pool: '9', at: '2027-03-02', due: 50, ord: true }] };
  const I = [{ id: '1', total: 260, paid_amount: 260, paid_external: 40 }, { id: '2', total: 130, paid_amount: 0, remaining_amount: 130, sale_type: 'آجل (شحن)' }, { id: '9', total: 80, paid_amount: 80, order_id: 5 }, { id: 'r', total: -20, paid_amount: 0, original_invoice_id: '1', notes: 'مرتجع | قسيمة شراء: $20.00' }];
  const TR = [{ id: 'a', type: 'remit', status: 'received', amount: 100 }, { id: 'b', type: 'remit', status: 'pending', amount: 30 }, { id: 'c', type: 'comm_box', status: 'received', amount: 25 }, { id: 'd', type: 'remit', status: 'received', amount: 60 }, { id: 'e', type: 'reversal', status: 'received', amount: 60, reversed_of: 'd' }, { id: 'f', type: 'expense', status: 'received', amount: -9 }, { id: 'h', type: 'expense', status: 'received', amount: -8, note: 'مصروف: أجور أوردر مرتجع 77 — زبون' }, { id: 'g', type: 'collection', status: 'received', amount: 15, invoice_id: '9' }];
  const s = C.statement(A, I, TR, now); ok(s.got === 108 && s.waiting === 30 && s.ext === 40 && s.orders === 95 && s.vouchers === 20 && s.balance === 274, 'الكشف: 300+7+95+20−108−40 = 274، وأجور مرتجع أوردرنا علينا، وسحب ربحه ومصروفه والحوالة المعكوسة ما بينحسبوا: ' + J(s));
  ok(s.late === 174, 'المتأخّر بلا بيعة هالأسبوع: ' + s.late); const z = C.statement({ due: 0, fees: [], sales: [] }, [], [], now); ok(z.balance === 0 && z.late === 0, 'فاضي ⇒ صفر'); const G = { id: 'g', type: 'collection', kind: 'gift', status: 'received', amount: 50 }, g1 = C.statement({ due: 0, fees: [], sales: [] }, [{ id: 'gi', total: 50, paid_amount: 50, paid_external: 50, notes: 'دفع بقسيمة V-A: $50.00' }], [G], now), g2 = C.statement({ due: 0, fees: [], sales: [] }, [], [G, { id: 'gr', type: 'reversal', kind: 'reversal:g', reversed_of: 'g', status: 'received', amount: 50 }], now); ok(g1.orders === 50 && g1.vouchers === 0 && g1.ext === 50 && g2.orders === 0 && g2.balance === 0, 'بطاقة هدية باعها المركز ⇒ كاشها إلنا مرّة وحدة، وإلغاؤها بيصفّرها: ' + J([g1, g2])); const o = C.statement(A, [], [{ id: 'x', type: 'remit', status: 'received', amount: 500 }], now); ok(o.balance === -193 && o.late === 0, 'دفع زيادة ⇒ إله، وما في تأخير'); }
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
