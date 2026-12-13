// (POS-D09k) اختبارات تنقية ملف الفاتورة دون DOM أو شبكة.
const P = require('../../gmt-invoice-profile.js');
let pass = 0, fail = 0;
function ok(value, label) { console.log((value ? '  ✔ ' : '  ✘ ') + label); value ? pass++ : fail++; }

const raw = P.sanitize({ center_name: '  مركز فوتو آرت  ', username_seller: ' Ayham ', header_extra: 'السطر الأول\nالسطر الثاني\nالسطر الثالث', footer_extra: '  شكراً لكم  ' });
ok(raw.center_name === 'مركز فوتو آرت' && raw.username_seller === 'Ayham', 'تنظيف الاسم والمسافات مع إبقاء العربي والإنجليزي');
ok(raw.header_extra.split('\n').length === 2 && !raw.header_extra.includes('السطر الثالث'), 'حدّ سطري الرأس بسطرين فقط');
ok(P.toData({ center_name: '<script>alert(1)</script>', username_seller: '<b>x</b>', header_extra: '<img src=x onerror=alert(1)>\nمرحبا GMT' }, {}).center_name === 'مركز &lt;script&gt;alert(1)&lt;/script&gt;', 'وسم script يُعرض كنصّ مهروب لا كـHTML');
const d = P.toData({ header_extra: '<b>x</b>', footer_extra: 'A & B' }, {});
ok(d.header_html.includes('&lt;b&gt;x&lt;/b&gt;') && !d.header_html.includes('<b>'), 'هروب HTML داخل سطور الرأس');
ok(d.footer_html.includes('A &amp; B') && d.footer_html.includes('<bdi dir="auto">'), 'تهريب التذييل وعزل اتجاه النص');
const base = { center_name: 'مركز الفرع', username_cashier: 'اسم الكاشير', header_html: '', footer_html: '' };
const empty = P.toData({}, base);
ok(empty.center_name === base.center_name && empty.username_seller === base.username_cashier && empty.header_html === base.header_html && empty.footer_html === base.footer_html, 'الملف الفارغ يمرّر القيم الافتراضية حرفياً');
ok(P.sanitize({ header_extra: 'A\u0000B\nC\u0007' }).header_extra === 'AB\nC', 'إزالة محارف التحكّم دون إفساد الأسطر');
ok(P.sanitize({ center_name: 'x'.repeat(100) }).center_name.length === P.limits.center_name, 'حدّ طول اسم المركز');
ok(P.sanitize({ center_name: 'مركز\nفرعي' }).center_name === 'مركز فرعي', 'اسم المركز يبقى في سطر واحد');
console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
