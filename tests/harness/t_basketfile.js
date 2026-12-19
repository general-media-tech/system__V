// (INV-F36a) GMTBasketFile: بناء/قراءة ملف تبادل السلّة — node بلا متصفّح
const XLSX = require('../../lib/xlsx.full.min.js'); global.XLSX = XLSX; global.window = global;
require('../../gmt-basketfile.js');
const B = global.GMTBasketFile;
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fail++; };
const rt = wb => B.parse(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
const bask = { id: 'b1x', branch: 'haleb', by: 'عمرو', at: 1766000000000, items: [
  { pid: 'p1', barcode: '0123456789012', name: 'كاميرا', qty: 3, note: 'علبة مفتوحة' },
  { pid: 'p2', barcode: '6901234567890', name: 'بطارية', qty: 10, serial: 'S1' }] };
// (أ) toRows
const R = B.toRows(bask, { name: 'جرد الرف 3', purpose: 'count' });
ok(R.rows[0].join('|') === 'الباركود|الاسم|الكمية|ملاحظة|سيريال|وقت المسح', 'رؤوس الأعمدة بالترتيب الحرفي');
const info = Object.fromEntries(R.info);
ok(info.gmt_basket_file === '1' && info.version === '1' && info.basket_id === 'b1x' && info.name === 'جرد الرف 3' && info.purpose === 'count' && info.items === '2' && info.qty === '13' && info.by === 'عمرو', 'ورقة المعلومات: ' + JSON.stringify(info));
ok(R.info.map(r => r[0]).join() === 'gmt_basket_file,version,basket_id,name,branch,purpose,by,created_at,items,qty', 'ترتيب مفاتيح المعلومات');
// (ب) دورة كاملة
const P = rt(B.build(bask, { name: 'جرد الرف 3', purpose: 'count' }));
ok(P.ok && P.items.length === 2 && P.items[0].qty === 3 && P.items[1].qty === 10 && P.meta.purpose === 'count' && P.meta.name === 'جرد الرف 3', 'دورة بناء ⇒ قراءة سليمة');
ok(P.items[1].serial === 'S1' && P.items[0].note === 'علبة مفتوحة', 'السيريال والملاحظة تُحفظان');
// (ج) باركود بصفر أوّل يبقى نصّاً
ok(P.items[0].barcode === '0123456789012', 'الصفر الأوّل محفوظ: ' + P.items[0].barcode);
// (د) رؤوس إنكليزية
const wb2 = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb2, XLSX.utils.aoa_to_sheet([['Barcode', 'QTY', 'Notes'], ['111111', 2, 'x'], ['222222', '٣', '']]), 'Sheet1');
const E = rt(wb2); ok(E.ok && E.items.length === 2 && E.items[1].qty === 3 && E.items[0].note === 'x', 'رؤوس إنكليزية + أرقام هندية تُقرأ');
// (هـ) كمّيات سيّئة
const wb3 = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb3, XLSX.utils.aoa_to_sheet([['الباركود', 'الكمية'], ['111111', -1], ['222222', 'abc'], ['333333', 0], ['444444', 2.5], ['555555', 4]]), 'السلّة');
const Q = rt(wb3); ok(Q.ok && Q.items.length === 1 && Q.errors.length === 4 && Q.errors[0].row === 2, 'كمّيات غير صالحة ⇒ ٤ أخطاء بأرقام أسطرها وتُستبعد: ' + JSON.stringify(Q.errors.map(e => e.row)));
// (و) تكرار الباركود
const wb4 = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb4, XLSX.utils.aoa_to_sheet([['الباركود', 'الكمية', 'ملاحظة'], ['777', 2, 'أ'], ['777', 3, 'ب'], ['777', 1, 'أ']]), 'السلّة');
const D = rt(wb4); ok(D.items.length === 1 && D.items[0].qty === 6 && D.items[0].note === 'أ · ب', 'تكرار ⇒ جمع وملاحظات بلا تكرار: ' + JSON.stringify(D.items[0]));
// (ز) إصدار أحدث
const wb5 = B.build(bask, {}); wb5.Sheets['معلومات'] = XLSX.utils.aoa_to_sheet([['gmt_basket_file', '1'], ['version', '2']]);
const V = rt(wb5); ok(!V.ok && /أحدث/.test(V.errors[0].why), 'إصدار أحدث ⇒ رفض');
// (ح) عمود ناقص
const wb6 = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb6, XLSX.utils.aoa_to_sheet([['الباركود', 'ملاحظة'], ['1', 'x']]), 'السلّة');
const N = rt(wb6); ok(!N.ok && /الكمية/.test(N.errors[0].why), 'بلا عمود كمّية ⇒ ok:false بالاسم');
// (ط) ملف غير إكسل وسطور فارغة
const G = B.parse(new Uint8Array([1, 2, 3]).buffer); ok(G.ok === false || G.items.length === 0, 'ملف عشوائي لا يرمي استثناءً');
const wb7 = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb7, XLSX.utils.aoa_to_sheet([['الباركود', 'الكمية'], ['', ''], ['88', 1], ['', '']]), 'السلّة');
ok(rt(wb7).items.length === 1 && rt(wb7).errors.length === 0, 'السطور الفارغة تُتخطّى بلا أخطاء');
console.log(`PASS ${pass}/${pass + fail}`); process.exit(fail ? 1 : 0);
