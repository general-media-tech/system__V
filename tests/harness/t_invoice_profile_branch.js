/* (A1841) ملفّ الفاتورة لنقطة البيع: مفتاح الفرع · إعادة الطباعة بتاخد الملفّ الحالي · اسم المركز بدل اسم الفرع · اسم المستخدم = الشخص */
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '../../pos.html'), 'utf8');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('✔', m); } else { fail++; console.log('✘', m); } };
ok(/return 'branch_' \+ String\(branch\.key\)/.test(html), 'مفتاح الملفّ = branch_<الفرع>');
ok(/_invoiceProfileLegacyOwner\(\)/.test(html) && /key=in\.\(/.test(html), 'رجوع للمفتاح القديم (الأدمن/الموظّف) إذا ما في ملفّ فرع');
ok(/_savedProfile = _invoiceProfileCurrent\(\)/.test(html), 'إعادة الطباعة بلا لقطة ⇐ ملفّ الفرع الحالي');
ok((html.match(/data\.branch_name = _pd\.center_name\.replace/g) || []).length === 2, 'اسم المركز بيحلّ محلّ اسم الفرع (بيع جديد + إعادة طباعة)');
ok(/data\.username = escH\(invoiceRow\.cashier_name\)/.test(html), 'اسم المستخدم بإعادة الطباعة = الكاشير');
console.log(fail ? `FAIL ${fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
