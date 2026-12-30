/* مولّد صيغ العقل (BRAIN-F50 · س3172 «يتدرب على 100 نمط مشابه») — كلّ عملية أو طلب بيتعلّمه العقل بينضاف هون قوالبه،
   و t_brain_patterns بيمتحنه بـ100 صيغة على الأقلّ لكلّ واحد. بلا عشوائية: نفس الصيغ كلّ مرّة. */
'use strict';
const pick = (all, n) => { const out = [], seen = new Set(); for (let i = 0, k = 0; out.length < n && i < all.length * 3; i++, k = (k + 7919) % all.length) { const x = all[seen.has(k) ? i % all.length : k]; seen.add(k); if (!out.some(y => y.q === x.q)) out.push(x); } return out; };
const cross = (...ls) => ls.reduce((a, l) => a.flatMap(x => l.map(y => x.concat([y]))), [[]]);
const join = (...p) => p.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();

/* ── طلبات الزبائن ── */
const CATS = {
  'إضاءة': [/اضا/, ['اضاءه', 'إضاءة', 'اضاءة', 'ضو', 'ليد', 'لايت', 'إنارة', 'كشاف']],
  'مايك': [/مايك/, ['مايك', 'ميكروفون', 'مايكات']],
  'ستاند': [/ستاند/, ['ترايبود', 'ستاند', 'حامل']],
  'بطارية': [/بطاري/, ['بطارية', 'بطاريه', 'شاحن']],
  'كاميرا': [/كامير/, ['كاميرا', 'كاميره', 'كمرا']],
  'عدسة': [/عدس/, ['عدسة', 'عدسه', 'عدسات']]
};
const OPEN = ['زبون بدو', 'زبونه بدها', 'الزبونة بدها', 'بدها', 'بدو', 'وحده بدها', 'شب بدو', 'في زبون حابب', 'زبون عم يدور على', 'زبونة طالبة', 'رشحلي', 'اقترحلي', 'بدي لزبون', 'عندي زبون بده', 'شو عنا', 'زبائن بدهم', 'زبونة محتاجة', 'يا عقل زبونة بدها'];
const PRICE = [['ب 20 دولار', 20, 'around'], ['بـ20$', 20, 'around'], ['ب20', 20, 'around'], ['بحدود 20', 20, 'around'], ['حوالي ٢٠ دولار', 20, 'around'], ['بعشرين دولار', 20, 'around'], ['ميزانيتها 20', 20, 'around'], ['ما بدها تدفع اكتر من 20$', 20, 'max'], ['تحت ال 20 دولار', 20, 'max'], ['اقل من 20 دولار', 20, 'max'], ['بسعر 20 دولار', 20, 'around'], ['بين 15 و 25 دولار', null, 'between']];
exports.needs = Object.keys(CATS).map(cat => ({ cat, re: CATS[cat][0].source, list: pick(cross(OPEN, CATS[cat][1], PRICE).map(([o, it, p]) => ({ q: join(o, it, p[0]), v: p[1], mode: p[2] })), 120) }));

/* ── العمليات اللي بيحكيها المالك ── */
const WHO = ['سامر', 'محمود', 'خالد', 'ابو علي', 'رامي'];
const AMT = [['40', 40], ['40 دولار', 40], ['40$', 40], ['٤٠', 40], ['اربعين', 40]];
const BR = [['درعا', 'daraa'], ['الفاخوري', 'fakhouri'], ['حلب', 'haleb']];
const PRE = ['', 'سجل', 'سجل انه', 'هلق', 'يا عقل سجل', 'لو سمحت سجل', 'ايضا سجل'];
const POST = ['', 'اليوم', 'هلق', 'من شوي', 'ايضا'];
const op = (key, frames, slots) => ({ op: key, list: pick(cross(PRE, frames, ...slots, POST).map(row => {
  const pre = row[0], f = row[1], post = row[row.length - 1], vals = row.slice(2, -1), r = f(...vals);
  return { q: join(pre, r[0], post), want: r[1] };
}), 120) });
exports.ops = [
  op('debt.new (إلي)', [
    (p, a) => ['دين على ' + p + ' ' + a[0], { op: 'debt.new', direction: 'owed_to_me', person: p, amount: a[1] }],
    (p, a) => ['سلفت ' + p + ' ' + a[0], { op: 'debt.new', direction: 'owed_to_me', person: p, amount: a[1] }],
    (p, a) => ['عطيت ' + p + ' ' + a[0] + ' دين', { op: 'debt.new', direction: 'owed_to_me', person: p, amount: a[1] }],
    (p, a) => ['داينت ' + p + ' ' + a[0], { op: 'debt.new', direction: 'owed_to_me', person: p, amount: a[1] }],
    (p, a) => [p + ' صار عليه ' + a[0], { op: 'debt.new', direction: 'owed_to_me', person: p, amount: a[1] }],
    (p, a) => ['اخد مني ' + p + ' ' + a[0] + ' دين', { op: 'debt.new', direction: 'owed_to_me', person: p, amount: a[1] }]
  ], [WHO, AMT]),
  op('debt.new (عليي)', [
    (p, a) => ['استلفت من ' + p + ' ' + a[0], { op: 'debt.new', direction: 'i_owe', person: p, amount: a[1] }],
    (p, a) => ['اخدت من ' + p + ' ' + a[0] + ' دين', { op: 'debt.new', direction: 'i_owe', person: p, amount: a[1] }],
    (p, a) => ['عطاني ' + p + ' ' + a[0] + ' دين', { op: 'debt.new', direction: 'i_owe', person: p, amount: a[1] }],
    (p, a) => ['انا مديون ل' + p + ' ' + a[0], { op: 'debt.new', direction: 'i_owe', person: p, amount: a[1] }],
    (p, a) => [p + ' بدو مني ' + a[0], { op: 'debt.new', direction: 'i_owe', person: p, amount: a[1] }],
    (p, a) => ['تداينت من ' + p + ' ' + a[0], { op: 'debt.new', direction: 'i_owe', person: p, amount: a[1] }]
  ], [WHO, AMT]),
  op('debt.pay (إلي)', [
    (p, a) => [p + ' دفعلي ' + a[0], { op: 'debt.pay', direction: 'owed_to_me', person: p, amount: a[1] }],
    (p, a) => [p + ' رجعلي ' + a[0], { op: 'debt.pay', direction: 'owed_to_me', person: p, amount: a[1] }],
    (p, a) => ['استلمت ' + a[0] + ' من دين ' + p, { op: 'debt.pay', direction: 'owed_to_me', person: p, amount: a[1] }],
    (p, a) => ['قبضت من ' + p + ' ' + a[0] + ' من حسابو', { op: 'debt.pay', direction: 'owed_to_me', person: p, amount: a[1] }]
  ], [WHO, AMT]),
  op('expense', [
    (t, a) => ['دفعت ' + a[0] + ' ' + t, { op: 'expense', amount: a[1] }],
    (t, a) => ['مصروف ' + a[0] + ' ' + t, { op: 'expense', amount: a[1] }],
    (t, a) => ['صرفت ' + a[0] + ' على ' + t, { op: 'expense', amount: a[1] }],
    (t, a) => ['دفعنا ' + a[0] + ' ' + t, { op: 'expense', amount: a[1] }],
    (t, a) => ['كلفني ' + t + ' ' + a[0], { op: 'expense', amount: a[1] }]
  ], [['بنزين', 'كهربا', 'انترنت', 'قهوة', 'اجار توصيل'], AMT]),
  op('branch.withdraw', [
    (b, a) => ['سحبت من ' + b[0] + ' ' + a[0], { op: 'branch.withdraw', branch: b[1], amount: a[1] }],
    (b, a) => ['استلمت من ' + b[0] + ' ' + a[0], { op: 'branch.withdraw', branch: b[1], amount: a[1] }],
    (b, a) => ['وصلني من ' + b[0] + ' ' + a[0], { op: 'branch.withdraw', branch: b[1], amount: a[1] }],
    (b, a) => [b[0] + ' حولت لي ' + a[0], { op: 'branch.withdraw', branch: b[1], amount: a[1] }],
    (b, a) => ['اخدت من صندوق ' + b[0] + ' ' + a[0], { op: 'branch.withdraw', branch: b[1], amount: a[1] }],
    (b, a) => [b[0] + ' بعتولنا ' + a[0], { op: 'branch.withdraw', branch: b[1], amount: a[1] }],
    (b, a) => [b[0] + ' حولولنا ' + a[0], { op: 'branch.withdraw', branch: b[1], amount: a[1] }]
  ], [BR, AMT]),
  op('branch.pay (رجعنا)', [
    (b, a) => [b[0] + ' رجعنالهم ال' + a[1] + ' النقص', { op: 'branch.pay', branch: b[1], type: 'return' }],
    (b, a) => ['رجعنا ل' + b[0] + ' ' + a[0], { op: 'branch.pay', branch: b[1], type: 'return' }],
    (b, a) => ['رجعت ل' + b[0] + ' ' + a[0], { op: 'branch.pay', branch: b[1], type: 'return' }]
  ], [BR, AMT]),
  op('استلام صيانة', [
    (d, w) => [w + ' جاب ' + d + ' للتصليح', { op: 'repair', device: d }],
    (d, w) => [w + ' جابت ' + d + ' للصيانة', { op: 'repair', device: d }],
    (d, w) => ['استلمنا ' + d + ' للصيانة', { op: 'repair', device: d }],
    (d, w) => ['استلمت ' + d + ' للتصليح', { op: 'repair', device: d }],
    (d, w) => ['جهاز صيانة ' + d, { op: 'repair', device: d }],
    (d, w) => [w + ' عنده ' + d + ' عطلانة', { op: 'repair', device: d }]
  ], [['كاميرا', 'كاميرا كانون', 'عدسة', 'درون', 'ضو', 'مايك'], ['زبون', 'زبونة', 'شب', 'الزبون']]),
  op('قسيمة', [
    (a, p) => ['اعمل قسيمة ب ' + a[0], { op: 'voucher', amount: a[1] }],
    (a, p) => ['سوي قسيمة شراء ' + a[0], { op: 'voucher', amount: a[1] }],
    (a, p) => ['بدي انشاء قسيمة لهذا الزبون رجع لي ' + a[0] + ' اضافه ' + p + '% من المبلغ', { op: 'voucher', amount: a[1], pct: p }],
    (a, p) => ['طلع قسيمة للزبون ' + a[0] + ' وزيادة ' + p + '%', { op: 'voucher', amount: a[1], pct: p }]
  ], [AMT, [5, 10, 3]]),
  op('باركود', [
    (n, c) => ['سجل هذا الباركود ' + c + ' لل' + n, { op: 'barcode', code: c }],
    (n, c) => ['حط باركود ' + n + ' ' + c, { op: 'barcode', code: c }],
    (n, c) => ['ضيف الباركود ' + c + ' لمنتج ' + n, { op: 'barcode', code: c }],
    (n, c) => ['احفظ باركود الشركة ' + c + ' تبع ' + n, { op: 'barcode', code: c }]
  ], [['فلاش كانون 430', 'كاميرا 700D', 'بطارية LP-E6', 'ضو Pl26', 'مايك SE MS2'], ['4960999617947', '12345678', '8800000000000']]),
  op('سيريال', [
    (n, c) => ['سجل السيريال ' + c + ' ل' + n, { op: 'serial', code: c }],
    (n, c) => ['سجل سيريال ' + n + ' ' + c, { op: 'serial', code: c }],
    (n, c) => ['هذا الايمي ' + c + ' ل' + n + ' سجله', { op: 'serial', code: c }],
    (n, c) => ['ضيف رقم القطعة ' + c + ' ل' + n, { op: 'serial', code: c }]
  ], [['فلاش كانون 430', 'كاميرا 700D', 'درون ميني', 'فلاش يونغنو 560'], ['123456789012345', 'SN00TEST123', '53350000000000']]),
  op('أجار وعمولة', [
    (t, a) => ['سجل ' + t + ' ' + a[0] + ' من صندوق الادارة', { op: 'expense', amount: a[1] }],
    (t, a) => ['سجل ' + t + ' ' + a[0], { op: 'expense', amount: a[1] }]
  ], [['اجار المحل', 'اجار توصيل', 'كهربا المحل', 'انترنت', 'ضيافة'], AMT]),
  op('عمولة لفرع', [
    (b, a) => ['سجل ل' + b[0] + ' عمولة ' + a[0], { op: 'branch.pay', branch: b[1], type: 'commission', amount: a[1] }],
    (b, a) => ['دفعت عمولة ' + a[0] + ' ل' + b[0], { op: 'branch.pay', branch: b[1], type: 'commission', amount: a[1] }]
  ], [BR, AMT]),
  op('سدد كلّ دينه', [
    (p) => [p + ' سدد كل دينه', { op: 'debt.pay', direction: 'owed_to_me', person: p }],
    (p) => [p + ' وفاني سجل انه سدد', { op: 'debt.pay', direction: 'owed_to_me', person: p }],
    (p) => [p + ' سدد كامل الدين', { op: 'debt.pay', direction: 'owed_to_me', person: p }]
  ], [WHO.concat(['بلال', 'احمد', 'ابو احمد', 'سمير', 'وليد'])]),
  op('بيع ومرتجع (من نقطة البيع)', [
    (n, x) => ['سجل بيع ' + n + ' ب ' + x + ' كاش', { op: 'sale' }],
    (n, x) => ['سجل عملية بيع ' + n + ' ' + x + ' دولار', { op: 'sale' }],
    (n, x) => ['سجل انه بلال اخد ' + n + ' على الحساب ب ' + x, { op: 'sale' }],
    (n) => ['رجع الزبون ' + n + ' سجل مرتجع', { op: 'return' }],
    (n) => ['سجل مرتجع ' + n, { op: 'return' }]
  ], [['كاميرا 700D', 'العدسة', 'فلاش كانون 430', 'ضو Pl26', 'مايك SE MS2', 'بطارية LP-E6'], ['45', '120', '250', '15', '900']]),
  op('تعديل كمية', [
    (p, n) => ['عدل مخزون ' + p, { op: 'stock', product: p }],
    (p, n) => ['صحح كمية ' + p + ' بحلب', { op: 'stock', product: p }],
    (p, n) => ['عدل عدد ' + p + ' لـ' + n, { op: 'stock', product: p, qty: n }],
    (p, n) => ['صار عنا ' + n + ' من ' + p, { op: 'stock', product: p, qty: n }]
  ], [['فلاش 430', 'كاميرا 700d', 'ترايبود صغير', 'مايك لاسلكي', 'بطاريه e17', 'عدسه 85'], [3, 7, 12]]),
  op('استلف مني', [
    (p, a) => [p + ' استلف مني ' + a[0], { op: 'debt.new', direction: 'owed_to_me', person: p, amount: a[1] }],
    (p, a) => ['خلصنا اليوم هيك صار: ' + p + ' استلف مني ' + a[0], { op: 'debt.new', direction: 'owed_to_me', person: p, amount: a[1] }],
    (p, a) => ['استلف مني ' + a[0] + ' ' + p, { op: 'debt.new', direction: 'owed_to_me', person: p, amount: a[1] }]
  ], [WHO.concat(['بلال', 'عبيدة', 'هادي']), AMT]),
  op('custody', [
    (p, i) => [i + ' عند ' + p, { op: 'custody', person: p }],
    (p, i) => ['عطيت ' + p + ' ' + i + ' إعارة', { op: 'custody', person: p, kind: 'loan' }],
    (p, i) => ['تركت ' + i + ' عند ' + p + ' امانة', { op: 'custody', person: p, kind: 'consign' }],
    (p, i) => ['سلمت ' + p + ' ' + i + ' وديعة', { op: 'custody', person: p, kind: 'consign' }]
  ], [WHO, ['الكاميرا', 'العدسة', 'هولدر تلسن', '2 بطارية', 'الترايبود', 'المايك']]),
  op('price', [
    (n, v) => ['غير سعر ' + n + ' ل ' + v, { op: 'price', amount: +v }],
    (n, v) => ['خلي سعر ' + n + ' ' + v, { op: 'price', amount: +v }],
    (n, v) => ['سعر ' + n + ' صار ' + v + ' دولار', { op: 'price', amount: +v }],
    (n, v) => ['عدل سعر ' + n + ' = ' + v, { op: 'price', amount: +v }],
    (n, v) => ['نزل سعر ' + n + ' ' + v + '$', { op: 'price', amount: +v }]
  ], [['بطارية LP-E17', 'كانون 250D', 'كاميرا R50', 'ضو Pl26', 'مايك SE MS2', 'ترايبود 3888'], ['25', '90', '430']])
];
/* أسئلة وكلام عادي — ممنوع تطلع منها عملية */
exports.notOps = ['افتح سجل المبيعات', 'شو سجل المبيعات اليوم', 'كم بعنا اليوم', 'شو باركود الفلاش', 'كم سيريال عنا', 'وين السيريال 123456789012345', 'قديش اجار المحل', 'كيف بعمل قسيمة', 'قديش رصيد القسيمة', 'وين شاشة الصيانة', 'العدسة عند التصليح', 'دفعت 20 تصليح عدسة؟', 'كم صار على الصيانة؟', 'كم دين سامر؟', 'شو عليي مصاري؟', 'كم صار سعر R50؟', 'سعر الصرف صار 15000', 'وين الهولدر؟ عند مين', 'محمود بدو مني 90؟', 'اعرض البطاريات عند بلال'].concat(exports.needs.flatMap(n => n.list.slice(0, 25).map(x => x.q)));

/* (6ت) سؤال رصيد القسيمة — امتحانه t_brain_voucher (≥١٠٠ صيغة) */
exports.voucherQ = (function () {
  const frames = [n => 'قديش باقي بقسيمة ' + n, n => 'رصيد القسيمة ' + n, n => 'شو رصيد الكوبون تبع ' + n + '؟', n => 'كم ضل بقسايم ' + n,
    n => 'القسيمة ' + n + ' قديش فيها', n => 'اديش رصيد قسيمة ' + n, n => 'كم باقي بالقسيمة تبع الزبون ' + n, n => 'شو باقي بقسائم ' + n];
  const pre = ['', 'يا عقل ', 'لو سمحت ', 'هلق ', 'الزبون عم يسأل '], nums = ['0933000111', '0933 000 111', '+963933000111'], out = [];
  for (const f of frames) for (const p of pre) for (const n of nums) out.push(p + f(n));
  return out;
})();

/* (6ت) أسئلة «المركز المعتمد» — امتحانها t_brain_center (≥١٠٠ صيغة) */
exports.centerQ = (function () {
  const base = ['قديش باقي عند المركز', 'مين متأخر من المراكز', 'شو ضل بضاعة عند المركز', 'قديش ربح المركز', 'كشف المركز', 'حساب المركز',
    'افتح المراكز المعتمدة', 'شو وضع المركز المعتمد', 'قديش باقي على المراكز', 'بضاعة المركز', 'شو في بالمراكز', 'كم مركز معتمد عنا'];
  const pre = ['', 'يا عقل ', 'لو سمحت ', 'هلق ', 'ورجيني '], post = ['', ' ؟'], out = [];
  for (const b of base) for (const p of pre) for (const x of post) out.push(p + b + x);
  return out;
})();
exports.centerNot = ['افتح مركز القيادة', 'شو في بمركز الصيانة', 'سجل عند المركز 50', 'وين مركز المفتي باريحا', 'كم كاميرا بالمركز الرئيسي', 'قديش باقي عند درعا'];

/* (BRAIN-Y12) «افتح <شاشة>» — امتحانها t_brain_open (≥١٠٠ صيغة) */
exports.openQ = (function () {
  const screens = [['الجرد', 'inventory.html'], ['المشتريات', 'purchase.html'], ['الأوردرات', 'orders.html'], ['نقطة البيع', 'pos.html'], ['سجل المبيعات', 'sales_log.html'],
    ['التسويات', 'أداة_التسويات.html'], ['الديون', 'admin_pos.html?tab=debts'], ['المصاريف', 'admin_pos.html?tab=expenses'], ['الإدارة', 'الإدارة.html'], ['مركز القيادة', 'مركز_القيادة.html']];
  const frames = [n => 'افتح ' + n, n => 'افتحلي ' + n, n => 'خدني على ' + n, n => 'وديني ع ' + n, n => 'افتح صفحة ' + n, n => 'افتح شاشة ' + n, n => 'فوت على ' + n];
  const pre = ['', 'يا عقل ', 'لو سمحت '], out = [];
  for (const [n, u] of screens) for (const f of frames) for (const p of pre) out.push({ q: p + f(n), u });
  return out;
})();
exports.openNot = ['افتح عرض سعر لكاميرا 700D لأبو محمد', 'وين الديون', 'قديش الديون', 'كيف بفتح فاتورة', 'افتح الفاتورة رقم 120', 'سجل دين 50 على سامر', 'شو سجل المبيعات اليوم'];

/* (BRAIN-Y09) دفتر الملاحظات — امتحانه t_brain_notes (≥١٠٠ صيغة) */
exports.noteAdd = (function () {
  const frames = [b => 'ملاحظة: ' + b, b => 'ملاحظة ' + b, b => 'سجل ملاحظة ' + b, b => 'اكتب ملاحظة ' + b, b => 'دون عندك ' + b, b => 'دوّنلي ' + b, b => 'ذكرني ' + b, b => 'ذكّرني إنه ' + b, b => 'سجلها ملاحظة: ' + b, b => 'حط ملاحظة ' + b, b => 'خليها ملاحظة ' + b];
  const bodies = ['لازم رجع 100 لدرعا', 'حكيت مع فلان عالعدسة', 'بكرا جيب كرتونة شواحن', 'سامر وعدني يدفع الخميس', 'دفع الزبون 50 ولسا باقي'];
  const out = [];
  for (const f of frames) for (const b of bodies) for (const p of ['', 'يا عقل ']) out.push({ q: p + f(b), body: b });
  return out;
})();
exports.noteList = ['ملاحظاتي', 'شو ملاحظاتي', 'ورجيني ملاحظاتي', 'اعرض الملاحظات', 'دفتر الملاحظات', 'افتح دفتر ملاحظاتي', 'يا عقل شو ملاحظاتي؟', 'افتحلي الملاحظات', 'وين دفتري', 'هات ملاحظاتي'];
exports.noteNot = ['ملاحظة على الفاتورة 120', 'سجل مصروف 20 مازوت', 'شو ملاحظات الزبون سامر', 'كيف بضيف ملاحظة بالبيع', 'قديش باقي عند درعا', 'اكتب بوست عن الكاميرا'];

/* (ACC-F03 · 6ت) أسئلة الأشخاص — امتحانها t_brain_person (≥١٠٠ صيغة) */
exports.personQ = (function () {
  const frames = [n => 'شو إلو ' + n, n => 'شو عليه ' + n, n => 'قديش عليه ' + n, n => 'شو معه ' + n, n => 'أمانة ' + n, n => 'وديعة ' + n, n => 'كشف حساب ' + n, n => 'قديش باقي على ' + n, n => 'شو إلها ' + n];
  const names = ['بلال', 'هادي', 'عبيدة', 'رؤى'], pre = ['', 'يا عقل ', 'لو سمحت '], out = [];
  for (const f of frames) for (const n of names) for (const p of pre) out.push({ q: p + f(n), n });
  return out;
})();
exports.personNot = ['قديش على درعا', 'شو عنده حلب من الكاميرات', 'أمانة عند بلال هولدر', 'كشف المركز', 'شو له سعر كانون 700', 'كم حساب عنا'];

/* (BRAIN-Y11 «يومي بالحكي») قائمة مصاريف بجملة وحدة ⇒ بطاقة لكلّ سطر (≥١٠٠ صيغة) */
exports.dayList = (function () {
  const heads = ['مصاريف اليوم: ', 'يومي: ', 'سجل مصاريف اليوم: ', 'مصاريفي: ', 'يا عقل مصاريف: '], seps = ['، ', '\n', ' وبعدين '];
  const a = ['مازوت', 'كهربا المحل', 'غدا', 'تكسي', 'ضيافة', 'انترنت', 'اجار'], b = ['قهوة', 'شحن', 'قرطاسية', 'نظافة', 'مي'], out = [];
  for (const h of heads) for (const sp of seps) for (const x of a) for (const y of b.slice(0, 2)) out.push({ q: h + x + ' 20' + sp + y + ' 8', want: [20, 8] });
  return out;
})();

/* (STO-Y14 · 6ت) أسئلة الحجز المسبق — امتحانها t_brain_resv (≥١٠٠ صيغة) */
exports.resvQ = (function () {
  const pre = ['', 'يا عقل ', 'لو سمحت ', 'هلق ', 'عقل '], out = [];
  const all = ['مين حاجز مسبقا', 'مين حاجز مسبقاً؟', 'شو الحجوزات', 'ورجيني الحجوزات', 'كم حجز عنا', 'اعرض الحجوزات', 'الحجوزات المسبقة', 'مين الحاجزين', 'شو في حجوزات', 'قديش عنا حجوزات'];
  const pend = ['شو الحجوزات الناطرة عربون', 'مين ناطر عربون', 'مين لسا ما دفع العربون', 'حجوزات بانتظار العربون', 'كم حجز ناطر عربون', 'شو الحجوزات بدون عربون'];
  const open = ['افتح الحجوزات', 'خدني على الحجوزات', 'وديني ع الحجوزات'];
  const paid = ['وصل عربون حجز أحمد', 'أحمد دفع العربون تبع الحجز', 'وصلنا عربون حجز أحمد', 'سجل عربون حجز أحمد'];
  for (const p of pre) { for (const b of all) out.push({ q: p + b, k: 'all' }); for (const b of pend) out.push({ q: p + b, k: 'pend' }); for (const b of open) out.push({ q: p + b, k: 'open' }); for (const b of paid) out.push({ q: p + b, k: 'paid' }); }
  return out;
})();
exports.resvNot = ['جهز عرض سعر لزبون', 'كم كاميرا عنا', 'قديش عليه أحمد', 'سجل مصروف 20 مازوت'];

/* (BRAIN-Y11 «يبادر») «شو ناطرني» ⇒ ملخّص اليوم (≥١٠٠ صيغة) — امتحانها t_brain_waiting */
exports.waitQ = (function () {
  const pre = ['', 'يا عقل ', 'عقل ', 'لو سمحت ', 'هلق '], post = ['', ' اليوم', '؟'];
  const base = ['شو ناطرني', 'شو في ناطرني', 'شو عندي معلق', 'شو المعلق', 'شو المعلقات', 'شو لازم أعمل', 'شو لازم انتبه له', 'شو لازم اتابع', 'شو المطلوب مني', 'شو علي اعمل'];
  const out = ['ملخص اليوم', 'خلاصة اليوم'];
  for (const p of pre) for (const b of base) for (const x of post) out.push(p + b + x);
  return out;
})();
exports.waitNot = ['شو لازم لتصوير فيديو', 'شو المطلوب من الكاميرا', 'شو لازم اشتري مع الدرون', 'شو عندي فلاشات', 'كيف بسكر الصندوق'];

/* (BRAIN-Y10) «ورجيني/رجّع فاتورة N» ⇒ الفاتورة وزرّ تفاصيلها (≥١٠٠ صيغة) — امتحانها t_brain_invoice */
exports.invQ = (function () {
  const pre = ['', 'يا عقل ', 'لو سمحت ', 'بدي '], out = [];
  const show = ['افتح فاتورة 12', 'ورجيني الفاتورة رقم 12', 'اعرض فاتورة ١٢', 'هات فاتورة #12', 'وين الفاتورة 12', 'شوف فاتورة البيع رقم 12', 'فاتورة 12', 'الفاتورة رقم ١٢', 'دور على الفاتورة 12', 'اطبع فاتورة 12', 'فاتورة 12 اطبعها', 'افتحلي الفاتورة 12؟'];
  const ret = ['رجع فاتورة 12', 'رجّع الفاتورة رقم 12', 'ارجع فاتورة 12', 'مرتجع فاتورة 12', 'مرتجع الفاتورة #12', 'فاتورة 12 رجعها', 'رجعلي فاتورة ١٢'];
  for (const p of pre) for (const q of show) out.push({ q: p + q, ret: false });
  for (const p of pre) for (const q of ret) out.push({ q: p + q, ret: true });
  for (const b of show.slice(0, 6)) for (const tail of [' هلق', ' لو سمحت', ' شو فيها', ' يا عقل']) out.push({ q: b.replace('؟', '') + tail, ret: false });
  return out;
})();
exports.invNot = ['ورجيني فاتورة الشراء 12', 'ملاحظة على الفاتورة 12', 'فاتورة صيانة 12', 'كم فاتورة اليوم', 'فاتورة 12 سدد فيها 20 دولار', 'اعمل فاتورة بيع', 'آخر فاتورة بيع', 'جهز عرض سعر'];
