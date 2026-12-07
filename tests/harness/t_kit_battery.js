// (POS-D03 · seq A1436 «كمّل طقمك جودة لكلّ فئة») بطارية كاميرا كانون ⇄ شاحنها من نفس العائلة · الأصلي مع الأصلي · الطقم «مع شواحن» لا مصدر ولا مقترح
// (بلا متصفّح: GMTKit + GMTCompatKB بـNode — نفس كود المتجر ونقطة البيع)
global.window = globalThis; global.GMT_COMPAT_NOLOAD = true;
require('../../gmt-compat-kb.js'); const Kit = require('../../gmt-kit.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const C = [{ id: 't', name: 'إكسسوارات الكاميرا' }, { id: 'b', name: 'بطاريات وشواحن', parent_id: 't' }, { id: 'l', name: 'إضاءة الاستوديو' }];
const catPath = id => { const c = C.find(x => x.id === id); if (!c) return ['', '']; const t = c.parent_id ? C.find(x => x.id === c.parent_id) : null; return t ? [t.name, c.name] : [c.name, '']; };
const P = (id, name, price = 10, cat = 'b') => ({ id, name, price, category_id: cat, images: ['x'] });
const products = [P(1, 'Canon LP-E6NH بطارية أصلية'), P(2, 'Canon LC-E6E شاحن أصلي'), P(3, 'Lp e17 battry copy1 canon'), P(4, 'شاحن كوبي LC-E17 قوي (شكل الأصلي)'),
  P(5, 'Canon LC-17 Orginal'), P(6, 'CANON LP-E17 orginal'), P(7, 'بطاريات LP-E17 كوبي مع شواحن — بطاريتين وشاحن'), P(8, 'بطارية F550/F570 لإضاءة الليد'),
  P(9, 'Light battry charger'), P(10, 'بطارية كانون LP-E12 أصلية (M50)'), P(11, 'شاحن كانون LC-E8 أصلي لبطارية LP-E8')];
const ctx = { products, catPath, KB: global.GMTCompatKB };
const sug = id => Kit.complements(products.find(p => p.id === id), ctx).map(p => p.id);
ok(sug(1).join() === '2', '① LP-E6NH ⇐ شاحنها LC-E6E: ' + sug(1));
ok(sug(2).join() === '1', '② LC-E6E ⇐ بطارية E6: ' + sug(2));
ok(sug(6).join() === '5', '③ LP-E17 الأصلية ⇐ الشاحن الأصلي (مو الكوبي «شكل الأصلي»): ' + sug(6));
ok(sug(3).join() === '4', '④ LP-E17 الكوبي ⇐ الشاحن الكوبي: ' + sug(3));
ok(!sug(6).includes(7) && !sug(3).includes(7) && sug(7).length === 0, '⑤ طقم «بطاريات مع شواحن» لا بيُقترح ولا بيقترح');
ok(sug(8).length === 0 && sug(9).length === 0, '⑥ بطاريات/شواحن الإضاءة (NP-F) ⇐ لا اقتراح من هالقاعدة');
ok(sug(10).length === 0, '⑦ LP-E12 بلا شاحن بالمتجر ⇐ ولا شي (مو شاحن عيلة تانية)');
ok(!sug(1).some(id => [4, 5, 11].includes(id)) && !sug(11).includes(1), '⑧ ما في خلط عائلات (E6 ≠ E17 ≠ E8)');
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
