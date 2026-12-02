/* PUR-F07 — اختبارات عدائية لـGMTPoReceive.distribute (توزيع التكاليف على البنود) */
global.window = global;
require('../../gmt-poreceive.js');
const D = (l, c) => window.GMTPoReceive.distribute(l, c);
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const near = (a, b, e) => Math.abs(a - b) <= (e || 0.01);
const sum = (r, f) => r.reduce((s, i) => s + f(i), 0);
const goodsOf = l => l.reduce((s, i) => s + (Number(i.qty) || 0) * (Number(i.orig_unit_price != null ? i.orig_unit_price : i.unit_price) || 0), 0);

let L = [{ id: 1, qty: 10, unit_price: 5 }, { id: 2, qty: 5, unit_price: 20 }]; /* 50 + 100 = 150 */
let r = D(L, 30);
ok(near(r[0].unit_price, 6), 'سطر1 (50/150) ياخد 10 ⇒ سعر الوحدة 6');
ok(near(r[1].unit_price, 24), 'سطر2 (100/150) ياخد 20 ⇒ سعر الوحدة 24');
ok(near(sum(r, i => i.total), 180), 'المجموع = بضاعة 150 + تكاليف 30');
ok(r[0].orig_unit_price === 5 && r[1].orig_unit_price === 20, 'orig_unit_price محفوظ من unit_price');
ok(L[0].unit_price === 5 && L[0].orig_unit_price === undefined, 'لا يعدّل المدخلات (immutability)');
ok(r[0].id === 1 && r[1].id === 2, 'بقيّة الحقول محفوظة');

/* لا تراكم */
let r2_ = D(r, 30);
ok(r2_.every((x, i) => x.unit_price === r[i].unit_price && x.total === r[i].total), 'توزيع مرّتين بنفس المصاريف ⇒ نفس النتيجة (لا تراكم)');
let r3 = D(D(D(L, 30), 30), 30);
ok(near(sum(r3, i => i.total), 180), 'ثلاث مرّات ⇒ المجموع يبقى 180');
let r4 = D(r, 50);
ok(near(sum(r4, i => i.total), 200) && r4[0].orig_unit_price === 5, 'تغيير المصاريف 30⇒50 يُعاد من الأصل: مجموع 200');
let r5 = D(r, 0);
ok(r5[0].unit_price === 5 && r5[1].unit_price === 20, 'مصاريف 0 ⇒ ترجع للأسعار الأصلية');
let r6 = D(r, -10);
ok(near(sum(r6, i => i.total), 140), 'مصاريف سالبة (خصم) تُوزَّع بالتناسب ⇒ 140');

/* orig_unit_price أولوية */
let M = [{ id: 1, qty: 2, unit_price: 99, orig_unit_price: 10 }, { id: 2, qty: 2, unit_price: 99, orig_unit_price: 30 }];
r = D(M, 40); /* goods 80 */
ok(near(r[0].unit_price, 15) && near(r[1].unit_price, 45), 'يُستعمل orig_unit_price ويتجاهل unit_price المحسوب سابقاً');
ok(near(sum(r, i => i.total), 120), 'مجموع 80 + 40 = 120');
M = [{ id: 1, qty: 1, unit_price: 10, orig_unit_price: 0 }];
r = D(M, 10);
ok(r[0].orig_unit_price === 0 && r[0].unit_price === 0, 'orig_unit_price = 0 صريح ⇒ لا يرجع لـunit_price (الصفر قيمة) ولا يأخذ شي');

/* أسعار صفر وكمّيات صفر */
let Z = [{ id: 1, qty: 10, unit_price: 10 }, { id: 2, qty: 5, unit_price: 0 }];
r = D(Z, 20);
ok(r[1].unit_price === 0 && r[1].total === 0, 'سطر سعره صفر ما ياخد من التكاليف');
ok(near(r[0].unit_price, 12) && near(sum(r, i => i.total), 120), 'السطر الوحيد ذو القيمة ياخد كلّ التكاليف (12/وحدة)');
Z = [{ id: 1, qty: 0, unit_price: 50 }, { id: 2, qty: 4, unit_price: 25 }];
r = D(Z, 10);
ok(r[0].unit_price === 50 && r[0].total === 0, 'سطر كمّيته 0: سعره يبقى أصلي، total=0');
ok(near(r[1].unit_price, 27.5) && near(sum(r, i => i.total), 110), 'الباقي ياخد كلّ التكاليف ⇒ 110');
Z = [{ id: 1, qty: 3, unit_price: 0 }, { id: 2, qty: 3, unit_price: 0 }];
r = D(Z, 15);
ok(r.every(i => i.unit_price === 0), 'كلّ البنود سعرها صفر ⇒ ما في قاعدة توزيع، لا NaN');
ok(sum(r, i => i.total) === 0, 'التكاليف تضيع بلا مقياس (مجموع 0) — سلوك معروف');
r = D([], 10);
ok(Array.isArray(r) && r.length === 0, 'قائمة فاضية ⇒ مصفوفة فاضية');
r = D([{ id: 1, qty: '4', unit_price: '2.5' }], 5);
ok(near(r[0].unit_price, 3.75) && near(r[0].total, 15), 'قيم نصّية (qty "4"، سعر "2.5") تُحوَّل لأرقام');
r = D([{ id: 1, qty: null, unit_price: null }, { id: 2 }], 5);
ok(r.every(i => Number.isFinite(i.unit_price) && Number.isFinite(i.total)), 'حقول null/غايبة ⇒ لا NaN');

/* مجموع كبير وكسور */
let B = [{ id: 1, qty: 3, unit_price: 3.33 }, { id: 2, qty: 7, unit_price: 1.17 }, { id: 3, qty: 11, unit_price: 9.99 }];
r = D(B, 77.77);
ok(near(sum(r, i => i.total), goodsOf(B) + 77.77, 0.01), 'كسور: مجموع الأسطر = بضاعة + 77.77 (±0.01)');
let q = D(D(B, 77.77), 77.77);
ok(q.every((x, i) => x.unit_price === r[i].unit_price), 'كسور: إعادة التوزيع مستقرّة بالكسور');
let many = Array.from({ length: 40 }, (_, i) => ({ id: i + 1, qty: (i % 7) + 1, unit_price: 0.37 + i * 1.13 }));
r = D(many, 1234.56);
ok(near(sum(r, i => i.total), goodsOf(many) + 1234.56, 0.05), '40 سطر: المجموع = بضاعة + تكاليف (±0.05)');
ok(r.every(i => i.unit_price >= i.orig_unit_price), 'التكاليف الموجبة ما تنقّص سعر أيّ سطر');
/* تناسب: حصّة كلّ سطر من التكاليف = نسبة قيمته */
r = D([{ id: 1, qty: 1, unit_price: 100 }, { id: 2, qty: 1, unit_price: 300 }], 40);
ok(near(r[0].unit_price - 100, 10) && near(r[1].unit_price - 300, 30), 'التوزيع نسبي بحسب قيمة السطر (10 و30 من 40)');
/* qty كسري */
r = D([{ id: 1, qty: 0.5, unit_price: 100 }, { id: 2, qty: 2, unit_price: 25 }], 10); /* goods 50+50 */
ok(near(sum(r, i => i.total), 110), 'كمّيات كسرية: مجموع 110');
/* الدقّة 4 خانات */
ok(String(D([{ id: 1, qty: 3, unit_price: 1 }], 1)[0].unit_price).replace(/^\d+\./, '').length <= 4, 'unit_price مقصوص على 4 خانات');

console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
