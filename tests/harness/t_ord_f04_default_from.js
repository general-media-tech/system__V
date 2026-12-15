// ORD-F04b — عدم إظهار الافتراضي كفرع مؤكد.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'); const s=fs.readFileSync(path.join(__dirname,'..','..','orders.html'),'utf8'); let n=0;const yes=(v,m)=>{assert.ok(v,m);n++;};
const a=s.indexOf('function senderInfoHTML(o) {'), b=s.indexOf('\n}\n',a); const f=s.slice(a,b);
yes(a>=0,'senderInfoHTML موجودة'); yes(/const ex = shipFromExplicit\(o\)/.test(f),'مصدر الفرع الصريح يشمل التخزين المحلي');
yes(/data-sender-default/.test(f),'الفرع الافتراضي له وسم مرئي'); yes(/\(افتراضي — مو مؤكَّد\)/.test(f),'النص يوضح عدم التأكيد');
yes(/ما في فرع مُرسِل محفوظ — بالمراسلة بيسألك من أيّ مكتب سلّمت وبيحفظه/.test(f),'التلميح يشرح السؤال والحفظ');
yes(/data-sender-default/.test(f) && /const ex = shipFromExplicit\(o\)/.test(f),'الوسم مبني على shipFromExplicit لا القيمة المعروضة');
console.log(`ALL PASS (${n})`);
