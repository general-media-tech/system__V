// (seq B1289 «لا معلش عادي ينحسب عليه تكاليف» — يلغي استثناء b75) أجرة الشحن الجاي (GMTPoReceive.distribute): الأصل بياخد حصّته متل باقي البنود
const path = require('path'); global.window = global;
require(path.join(__dirname, '..', '..', 'gmt-poreceive.js'));
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const D = global.GMTPoReceive.distribute;
const r = D([{ id: 1, qty: 2, unit_price: 10 }, { id: 2, qty: 1, unit_price: 100, asset: true }, { id: 3, qty: 1, unit_price: 30 }], 15);
ok(r[1].unit_price === 110, '① الأصل (100 من 150) أخد حصّته 10: ' + r[1].unit_price);
ok(r[0].unit_price === 11 && r[2].unit_price === 33, '① البضاعة حسب قيمتها: 10 ⇐ 11 · 30 ⇐ 33: ' + [r[0].unit_price, r[2].unit_price]);
const t = r.reduce((s, i) => s + i.total, 0);
ok(Math.abs(t - 165) < 0.01, '① المجموع = البنود + التكاليف (165): ' + t);
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
