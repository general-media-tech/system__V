// ORD-F49a — اختبارات صافية لوحدة قرار رقم سات من الباركود والنصّ المطبوع.
const assert = require('node:assert/strict');
const S = require('../../gmt-satlabel.js');
let pass = 0;
const eq = (a, b, m) => { assert.deepEqual(a, b, m); pass++; };
const ok = (v, m) => { assert.ok(v, m); pass++; };
const none = { status: 'none', number: null, candidates: [] };

// استخراج نصّي: بادئة إلزامية، أرقام عربية/فارسيّة، فراغات مطبوعة، والتباس OCR.
eq(S.fromText('SAT 115 861 072'), ['SAT115861072'], 'أرقام مجمّعة بمسافات');
eq(S.fromText('SAT1158610O2'), ['SAT115861002'], 'O ضمن الخانات التسع تصبح صفراً');
eq(S.fromText('SATI15861072'), ['SAT115861072'], 'I ضمن الخانات التسع تصبح واحداً');
eq(S.fromText('SATl15861072'), ['SAT115861072'], 'l ضمن الخانات التسع تصبح واحداً');
eq(S.fromText('sat-115861072'), ['SAT115861072'], 'بادئة صغيرة وشرطة');
eq(S.fromText('SAT١١٥٨٦١٠٧٢'), ['SAT115861072'], 'أرقام عربية');
eq(S.fromText('SAT۱۲۳۴۵۶۷۸۹'), ['SAT123456789'], 'أرقام فارسية');
eq(S.fromText('SAT 115 861 0|2'), ['SAT115861012'], 'الشرطة العمودية ضمن خانة OCR');
eq(S.fromText('SAT115861072 ثم SAT220000001'), ['SAT115861072', 'SAT220000001'], 'رقمان بترتيب الظهور');
eq(S.fromText('SAT115861072 SAT115861072'), ['SAT115861072'], 'إزالة التكرار');
eq(S.fromText('رقم الهاتف 0944444444'), [], 'الهاتف بلا بادئة سات لا يُلتقط');
eq(S.fromText('115861072'), [], 'تسع خانات بلا بادئة سات');
eq(S.fromText('SAT1158610720'), [], 'عشر خانات بعد البادئة لا تطابق');
eq(S.fromText('SAT115861072O'), [], 'خانة OCR عاشرة ملتبسة لا تُقصّ بصمت');
eq(S.fromText('SAT1158610'), [], 'ثماني خانات بعد البادئة لا تطابق');
eq(S.fromText('SAT: 115861072'), ['SAT115861072'], 'نقطتان بعد البادئة');
eq(S.fromText(null), [], 'null آمن');
eq(S.fromText(123456789), [], 'رقم خام آمن ولا يتحول إلى SAT');

// الحالات الستّ لقرار المصدرين.
eq(S.decide({ barcode: 'SAT115861072', text: 'SAT 115 861 072' }),
  { status: 'match', number: 'SAT115861072', candidates: ['SAT115861072'] }, 'match');
eq(S.decide({ barcode: 'SAT115861072', text: '' }),
  { status: 'barcode', number: 'SAT115861072', candidates: ['SAT115861072'] }, 'barcode فقط');
eq(S.decide({ barcode: 'SAT115861072', text: 'SAT220000001' }),
  { status: 'differ', number: null, candidates: ['SAT115861072', 'SAT220000001'] }, 'differ');
eq(S.decide({ text: 'ملصق SAT 115 861 072' }),
  { status: 'printed', number: 'SAT115861072', candidates: ['SAT115861072'] }, 'printed');
eq(S.decide({ text: 'SAT115861072 ثم SAT220000001' }),
  { status: 'ambiguous', number: null, candidates: ['SAT115861072', 'SAT220000001'] }, 'ambiguous');
eq(S.decide({ text: 'رقم الهاتف 0944444444' }), none, 'none');
eq(S.decide({}), none, 'decide({})');
eq(S.decide(), none, 'decide()');
eq(S.decide(null), none, 'decide(null)');
eq(S.decide(17), none, 'decide(number)');
eq(S.decide({ barcode: 123456789, text: null }), none, 'مدخلات غير نصية آمنة');
eq(S.decide({ barcode: '115861072', company: 'سات' }),
  { status: 'barcode', number: 'SAT115861072', candidates: ['SAT115861072'] }, 'تطبيع باركود تسع خانات للشركة سات');
const d=S.decide({ barcode: 'SAT115861072', text: 'SAT115861072 و SAT220000001' });
ok(d.status === 'differ' && d.number === null && d.candidates.length === 2, 'وجود رقم مطابق وآخر مختلف يحسم differ');
ok(Array.isArray(S.decide({ barcode: 'SAT115861072' }).candidates), 'candidates مصفوفة دائماً');
console.log(`ALL PASS (${pass})`);
