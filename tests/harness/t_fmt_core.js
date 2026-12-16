// (SH-X10) GMTFmt: نقيّ (node) — المبالغ للعرض فقط
const F = require('../../gmt-fmt.js'); let pass = 0, fail = 0; const eq = (a, b, m) => { const c = a === b; console.log((c ? '  ✔ ' : '  ✘ ') + m + (c ? '' : ' ⇒ ' + JSON.stringify(a) + ' ≠ ' + JSON.stringify(b))); c ? pass++ : fail++; };
eq(F.money(250), '250.00$', 'money(250)'); eq(F.money('250.5'), '250.50$', 'نصّ رقمي');
eq(F.money(1.005), (Math.round(1.005 * 100) / 100).toFixed(2) + '$', 'تقريب 1.005 = Math.round (مو toFixed)');
eq(F.money(250, { pos: 'before' }), '$250.00', 'pos before'); eq(F.money(250, { cur: '€' }), '250.00€', '€ بلا مسافة');
eq(F.money(250, { cur: 'SYP' }), '250.00 SYP', 'عملة نصّية بمسافة'); eq(F.money(250, { cur: 'USD', pos: 'before' }), 'USD 250.00', 'USD before');
eq(F.money(1234.5, { group: true }), '1,234.50$', 'group'); eq(F.money(1234567, { group: true, dec: 0 }), '1,234,567$', 'group dec 0');
eq(F.money(12, { dec: 'auto' }), '12$', 'auto صحيح'); eq(F.money(12.5, { dec: 'auto' }), '12.50$', 'auto كسر');
eq(F.money(-5), '−5.00$', 'سالب بـ−'); eq(F.money(5, { sign: true }), '+5.00$', 'sign +'); eq(F.money(0, { sign: true }), '0.00$', 'صفر بلا إشارة');
eq(F.money(-0), '0.00$', '-0 ⇒ 0.00'); eq(F.money(-0.001), '0.00$', 'سالب صغير يتقرّب لصفر بلا إشارة');
for (const bad of [null, undefined, '', 'abc', NaN, Infinity, true]) eq(F.money(bad), '—', 'مدخل غير رقمي ' + String(bad));
eq(F.num(3.14159), '3.14', 'num'); eq(F.num(3, 0), '3', 'num dec0'); eq(F.num(-2.5), '-2.50', 'num سالب'); eq(F.num('x'), '—', 'num غير رقم');
eq(F.round2(2.675), Math.round(2.675 * 100) / 100, 'round2'); eq(Number.isNaN(F.round2('x')), true, 'round2 غير رقم ⇒ NaN');
eq(F.money(1e6, { group: true }), '1,000,000.00$', '١ مليون'); eq(/[٠-٩]/.test(F.money(1234.5, { group: true })), false, 'أرقام لاتينيّة');
console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
