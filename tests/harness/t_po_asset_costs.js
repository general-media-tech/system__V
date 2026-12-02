// (PUR-D03 · seq 832 «في فواتير الشراء الاصول لا تشملها التكاليف ولا توزع عليها ولا يطبع لها باركودات»)
//  ① أجرة الشحن الجاي (GMTPoReceive.distribute) ما بتنحطّ على الأصل · البضاعة بتاخد كلّ التكاليف
const path = require('path'); global.window = global;
require(path.join(__dirname, '..', '..', 'gmt-poreceive.js'));
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const D = global.GMTPoReceive.distribute;
const r = D([{ id: 1, qty: 2, unit_price: 10 }, { id: 2, qty: 1, unit_price: 100, asset: true }, { id: 3, qty: 1, unit_price: 30 }], 10);
ok(r[1].unit_price === 100 && r[1].asset === true, '① الأصل بسعره (100) — بلا حصّة: ' + r[1].unit_price);
ok(r[0].unit_price === 12 && r[2].unit_price === 36, '① البضاعة (50$) أخدت الـ10 كلّها: 10 ⇐ 12 · 30 ⇐ 36: ' + [r[0].unit_price, r[2].unit_price]);
const t = r.reduce((s, i) => s + i.total, 0);
ok(Math.abs(t - (50 + 100 + 10)) < 0.01, '① المجموع = البضاعة + الأصل + التكاليف (160): ' + t);
const a = D([{ id: 9, qty: 1, unit_price: 50, asset: true }], 5);
ok(a[0].unit_price === 50, '① فاتورة كلّها أصول ⇐ ما في توزيع (الأصل بسعره)');
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
