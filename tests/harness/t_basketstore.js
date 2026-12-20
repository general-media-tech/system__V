// (INV-F36b) GMTBasket (ملاحظة/اسم/غرض/لقطة) + GMTBasketStore (سلال مسمّاة) — node مع shims بسيطة
const store = {}; global.window = global;
global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
global.CustomEvent = class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } };
global.document = { dispatchEvent() {}, addEventListener() {} };
require('../../gmt-scanbasket.js'); require('../../gmt-basketstore.js');
const B = GMTBasket, S = GMTBasketStore;
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fail++; };
B.setProducts([{ id: 'p1', name: 'كاميرا', barcode: '6901234567890' }, { id: 'p2', name: 'بطارية', barcode: '6900000000012' }]);
B.clear(); B.add('6901234567890'); B.add('p2', 4);
ok(B.setNote('p1', '  علبة مفتوحة ') && B.items()[0].note === 'علبة مفتوحة', 'setNote يقصّ ويحفظ');
ok(B.setNote('p1', '') && !('note' in B.items()[0]), 'ملاحظة فارغة ⇒ تُحذف');
ok(B.setNote('zzz', 'x') === false, 'بند غير موجود ⇒ false');
B.setNote('p2', 'x'.repeat(300)); ok(B.items()[1].note.length === 200, 'حدّ الملاحظة ٢٠٠');
let m = B.setMeta({ name: 'جرد الرف 3', purpose: 'count', branch: 'haleb', by: 'عمرو' });
ok(m.name === 'جرد الرف 3' && m.purpose === 'count' && m.branch === 'haleb', 'setMeta/meta');
m = B.setMeta({ purpose: 'غير_معروف' }); ok(m.purpose === '', 'غرض غير معروف ⇒ يُمسح');
B.setMeta({ purpose: 'transfer' });
// المخزن
ok(S.save().ok === true, 'save بالاسم الموجود بالسلّة'); ok(S.list().length === 1 && S.list()[0].purpose === 'transfer', 'list بسطر واحد وغرضه');
B.clear(); ok(S.save('x').ok === false && S.save('x').why === 'empty', 'سلّة فارغة ⇒ لا حفظ');
ok(S.open(S.list()[0].id).ok === true && B.count() === 5 && B.meta().name === 'جرد الرف 3', 'open يستعيد البنود والاسم');
// dirty: سلّة غير محفوظة فوقها فتح
B.clear(); B.add('6901234567890'); B.setMeta({ name: 'جديدة' });
const savedId = S.list()[0].id; let r = S.open(savedId); ok(r.ok === false && r.why === 'dirty', 'فتح فوق سلّة غير محفوظة ⇒ dirty');
ok(S.open(savedId, { force: true }).ok === true && B.meta().name === 'جرد الرف 3', 'force يستبدل');
// نفس الـid ⇒ تحديث لا تكرار
B.add('p2', 2); S.save(); ok(S.list().length === 1 && S.list()[0].basket.items.find(i => i.pid === 'p2').qty === 6, 'حفظ ثانٍ لنفس السلّة ⇒ تحديث');
// الحدّ ٣٠
for (let i = 0; i < 32; i++) { B.clear(); B.add('p2', 1); B.setMeta({ name: 'س' + i }); S.save(); }
ok(S.list().length === 30, 'الحدّ الأقصى ٣٠: ' + S.list().length);
ok(S.list()[0].name === 'س31', 'الأحدث أوّلاً');
// remove
const id0 = S.list()[0].id; ok(S.remove(id0) === true && S.list().length === 29 && S.remove(id0) === false, 'remove');
// تخزين تالف
store['gmt_baskets_v1'] = '{فاسد'; ok(Array.isArray(S.list()) && S.list().length === 0, 'JSON فاسد ⇒ قائمة فارغة بلا استثناء');
// open على id مفقود
ok(S.open('nope').why === 'missing', 'id مفقود');
// compat: الشكل القديم لا يتأثّر
B.clear(); B.add('6901234567890'); const it = B.items()[0]; ok(Object.keys(it).sort().join() === 'barcode,name,pid,qty,src', 'شكل items القديم سليم: ' + Object.keys(it).join());
console.log(`PASS ${pass}/${pass + fail}`); process.exit(fail ? 1 : 0);
