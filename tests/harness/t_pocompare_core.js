// (PUR-D08a) اختبارات GMTPoCompare النقية
const A = require('../../gmt-pocompare.js'); let pass = 0, fail = 0;
function ok(v, label) { if (v) { pass++; console.log('  ✔ ' + label); } else { fail++; console.log('  ✘ ' + label); } }
const forms = A.parse('كاميرا × 10\nعدسة x10\nحامل: 3\nبطارية - 4\n2 فلاش\nكرت ذاكرة 5 pcs');
ok(forms.length === 6 && forms.map(x => x.qty).join(',') === '10,10,3,4,2,5', 'صيغ الكمية الست');
ok(A.parse('عدسة ١٠ قطع')[0].qty === 10, 'الأرقام الهندية');
ok(A.parse('كاميرا')[0].qty === 1, 'سطر بلا عدد');
ok(A.parse('---\nكاميرا 2').length === 1, 'تجاهل الترويسة');
ok(A.parse('المجموع 20\nالإجمالي: 30\ntotal 2\nكاميرا')[0].name === 'كاميرا', 'تجاهل أسطر المجموع');
ok(A.norm('أإآ ة ى ١٢') === 'ااا ه ي 12', 'تطبيع الحروف والأرقام');
let r = A.compare(A.parse('Canon R50 3'), [{ name: 'Canon R50', qty: 3 }]); ok(r.matched.length === 1, 'مطابقة تامة');
r = A.compare(A.parse('Canon R50 3'), [{ name: 'Canon EOS R50 Camera', qty: 3 }]); ok(r.matched.length === 1, 'مطابقة جزئية بالكلمات');
r = A.compare(A.parse('Canon R50 2'), [{ name: 'Canon EOS R50 Camera', qty: 2 }]); ok(r.matched.length === 1, 'مطابقة موديل');
r = A.compare(A.parse('R50 2'), [{ name: 'Canon R50', qty: 2 }, { name: 'R50 Camera', qty: 2 }]); ok(r.ambiguous.length === 1 && r.matched.length === 0, 'المطابقة الملتبسة لا تخمّن');
r = A.compare(A.parse('كاميرا × 5'), [{ name: 'كاميرا', qty: 3 }]); ok(r.less.length === 1, 'كمية الفاتورة أقل');
r = A.compare(A.parse('كاميرا 2'), [{ name: 'كاميرا', qty: 4 }]); ok(r.more.length === 1, 'كمية الفاتورة أكثر');
r = A.compare(A.parse('كاميرا 2'), []); ok(r.missing.length === 1, 'بند مفقود من الفاتورة');
r = A.compare([], [{ name: 'كاميرا', qty: 2 }]); ok(r.extra.length === 1, 'بند زائد بالفاتورة');
ok(A.parse('').length === 0, 'رسالة فارغة');
ok(A.compare([], []).matched.length === 0, 'فاتورة فارغة');
ok(A.parse(null).length === 0, 'مدخل غير نصي لا يرمي');
ok(A.compare('كاميرا 1', [{ product_name: 'كاميرا', qty: 1 }]).matched.length === 1, 'دعم product_name');
console.log(fail ? `FAIL ${fail}/${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
