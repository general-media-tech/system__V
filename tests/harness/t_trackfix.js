// ORD-F46a — اختبار نقّي لتوليد بدائل باستبدال واحد فقط.
const assert=require('node:assert/strict'); const F=require('../../gmt-trackfix.js'); let n=0;
function eq(a,b,m){assert.deepEqual(a,b,m);n++;} function yes(v,m){assert.ok(v,m);n++;}
const want=['SAT700350511','SAT180350511','SAT108350511','SAT100550511','SAT100850511','SAT100330511','SAT100380511','SAT100358511','SAT100350311','SAT100350811','SAT100350571','SAT100350517'];
eq(F.variants('SAT100350511'),want,'القائمة والترتيب المحسوبان');
eq(F.variants('SAT100350511',{max:5}),want.slice(0,5),'الحد الأقصى يحافظ على مقدمة الترتيب');
eq(F.variants('sat 100-350.511'),want,'توحيد التنسيق قبل التوليد');
eq(F.normalize('SAT-١٢٣ 456'),'SAT123456','الأرقام العربية والفارسية');
yes(F.variants('٩٠٠٠٠١').length>0,'الأرقام العربية تنتج بدائل لاتينية');
eq(F.variants(''),[],'سلسلة فارغة'); eq(F.variants(null),[],'قيمة null'); eq(F.variants(undefined),[],'قيمة undefined'); eq(F.variants('SAT'),[],'لا أرقام قابلة للتبديل');
yes(!F.variants('SAT100350511').includes('SAT100350511'),'الأصل مستبعد');
const v=F.variants('SAT100350511'); eq(new Set(v).size,v.length,'لا تكرار');
yes(v.every(x=>x.startsWith('SAT')),'الأحرف لا تتغير');
yes(v.every(x=>{let d=0;for(let i=0;i<x.length;i++)if(x[i]!== 'SAT100350511'[i])d++;return d===1;}),'كل بديل يغيّر موضعاً واحداً فقط');
eq(F.variants('ABCD'),[],'الحروف بلا أرقام لا تنتج بدائل');
eq(F.variants('3',{max:0}),[],'max صفر يمنع النتائج');
yes(Object.isFrozen(F.MAP) && Object.isFrozen(F.MAP['3']),'الخريطة غير قابلة للتعديل');
eq(F.MAP['6'],undefined,'لا تُضاف خرائط غير مطلوبة');
console.log(`ALL PASS (${n})`);
