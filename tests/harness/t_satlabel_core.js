// ORD-D04b — تطبيع ملصق SAT والتحقق من شكله حصراً.
const assert=require('node:assert/strict'); const S=require('../../gmt-satlabel.js'); let n=0;
function yes(v,m){assert.ok(v,m);n++;} function eq(a,b,m){assert.deepEqual(a,b,m);n++;}
for (const raw of ['sat123456789','SAT 123 456 789','SAT-123456789','SAT١٢٣٤٥٦٧٨٩','SAT۱۲۳۴۵۶۷۸۹']) eq(S.parse(raw).number,'SAT123456789',raw+' يتوحّد');
yes(S.parse('123456789').ok===false,'الأرقام العارية تحتاج تحديد سات');
eq(S.parse('123456789',{company:'سات'}),{ok:true,number:'SAT123456789'},'الأرقام العارية عند اختيار سات');
for(const raw of ['SAT12345678','SAT1234567890','SATX123456789','SAT12345678A','SAT-12 34']) yes(!S.parse(raw).ok,raw+' غير صالح');
for(const raw of ['',null,undefined]) yes(!S.parse(raw).ok, String(raw)+' فارغ/غير موجود');
eq(S.normalize(' sat-١٢٣.٤٥٦ ٧٨٩ '),'SAT123456789','التطبيع يحذف الفواصل فقط ويحافظ على الحروف');
yes(S.looksSat('SAT123456789'),'looksSat يختبر الشكل مع البادئة فقط');
yes(!S.looksSat('123456789'),'looksSat بلا شركة لا يقبل أرقاماً مجردة');
console.log(`ALL PASS (${n})`);
