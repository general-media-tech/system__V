// POS-D09g — مولّد vCard ومصدر جهة الاتصال.
const assert=require('assert'); const src=require('../../gmt-custsrc.js'); const vcf=require('../../gmt-vcf.js');
const body=vcf.build([{name:'أحمد, الحلبي; فريق',phone:'0933111222',address:'حلب - الفرقان',branch_name:'حلب',source:'pos'}]);
assert(/BEGIN:VCARD/.test(body)&&/END:VCARD/.test(body),'بطاقة كاملة');
assert(/TEL;TYPE=CELL:\+963933111222/.test(body),'توحيد رقم سوريا');
assert(/FN:أ\. أحمد\\, الحلبي\\; فريق المحترم/.test(body),'هروب علامات vCard');
assert(/ADR;TYPE=HOME:;;حلب - الفرقان;;;;/.test(body),'العنوان');
assert(/المصدر: 🧾 نقطة بيع/.test(body),'المصدر');
assert.strictEqual(vcf.build([{name:'بدون هاتف',phone:''}]),'','لا بطاقة بلا رقم');
assert.strictEqual(src.label('bad'),'','المصدر المجهول لا يظهر');
console.log('ALL PASS (7)');
