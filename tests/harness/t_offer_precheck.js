// (CAT-D03a) اختبار فحص العرض — fixture وهمي، لا شبكة ولا عمليات بيع/نشر.
'use strict';
const fs=require('fs'),os=require('os'),path=require('path');const H=require('../../tools/catalog/offer_precheck.js');let pass=0,fail=0;const ok=(c,m)=>{console.log((c?'  ✔ ':'  ✘ ')+m);c?pass++:fail++;};
const data=require('./fixtures/offer_mini.json'),now=new Date('2026-01-01T00:00:00Z');
const args={products:['TEST-A001','TEST-B003'],price:799,regular:860,hours:72,now};
const r=H.buildReport(data,args);
const transitCases=[{key_name:'de',display_name:'ألمانيا',is_branch:true,include_in_total:true},{key_name:'zhongguo',display_name:'الصين',is_branch:true,include_in_total:true},{key_name:'deirezzor',display_name:'دير الزور',is_branch:true,include_in_total:true}];ok(H.branchKeys(data.branches.concat(transitCases)).join(',')==='haleb,daraa,deirezzor','مطابقة مفاتيح GMTTransit لألمانيا/الصين وعدم استبعاد deirezzor ككلمة أطول');
ok(H.inventoryTotal(data.products[0],data.branches)===2,'مجموع المخزون يحسب فروع البيع المحلية فقط');
ok(H.findMatches('TEST-A001',data.products).length===1,'بحث الباركود الجزئي');
ok(H.findMatches('كاميرا تجريبية',data.products).length===2,'الاسم الجزئي يعيد المرشّحين');
const amb=H.buildReport(data,{...args,products:['كاميرا تجريبية']});ok(amb.status==='blocked'&&amb.problems[0].kind==='ambiguous'&&amb.problems[0].candidates.length===2,'تعدد التطابق يوقف الفحص ويعرض مرشحين');
const miss=H.resolveProducts(['غير موجود'],data.products);ok(miss.problems[0].kind==='not_found','الاسم غير الموجود يظهر بوضوح');
ok(r.rows.length===2&&r.rows[0].stock===2&&r.rows[1].stock===1,'صفوف المنتجين مع المخزون');
ok(r.regular_sum===860&&r.regular_input===860,'مجموع الأسعار العادية يطابق المدخل');
ok(r.judgement==='✅ جاهز'&&r.status==='ready','الحكم الجاهز عندما تنجح الفحوص');
ok(r.expires_at==='2026-01-04T00:00:00.000Z','72 ساعة تضاف بدقة إلى لحظة البداية');
ok(/٣:٠٠/.test(r.expires_damascus)&&/غرينتش\+٣/.test(r.expires_damascus)&&/Asia\/Damascus/.test(H.renderMarkdown(r)),'توقيت دمشق يطابق +03:00 ويُسمّى صراحة في التقرير');
const under=H.buildReport(data,{...args,products:['TEST-A001','TEST-B003'],price:400,regular:860});ok(under.warnings.some(x=>x.includes('تحت مجموع الكلفة'))&&under.judgement==='⚠️ بتحفّظات','تحت الكلفة تحذير وليس منعاً');
const emptyStock=H.buildReport(data,{...args,products:['TEST-A002']});ok(emptyStock.judgement==='❌ لا'&&emptyStock.warnings.some(x=>x.includes('نافد')),'المخزون صفر يمنع الجاهزية');
const wrongRegular=H.buildReport(data,{...args,regular:900});ok(wrongRegular.warnings.some(x=>x.includes('يختلف عن السعر العادي')),'مجموع الأسعار المختلف عنه تحذير');
const wrongOffer=H.buildReport(data,{...args,price:860});ok(wrongOffer.judgement==='❌ لا'&&wrongOffer.warnings.some(x=>x.includes('أقلّ')),'سعر العرض يجب أن يكون أقلّ من العادي');
const noCost=JSON.parse(JSON.stringify(data));delete noCost.products[0].cost_price;const unknown=H.buildReport(noCost,{...args,products:['TEST-A001']});ok(unknown.warnings.some(x=>x.includes('الكلفة غير مكتملة')),'الكلفة المفقودة تنبّه ولا تخمّن صفراً');
const md=H.renderMarkdown(r);ok(/الحكم: ✅ جاهز/.test(md)&&/داخلي فقط/.test(md)&&/بتوقيت دمشق/.test(md),'التقرير يذكر الحكم والكلفة الداخلية والمنطقة الزمنية');
// --from لا يستدعي الشبكة: main يتلقى fetchImpl ممنوعاً، ومسار fixture لا يستعمله.
(async()=>{let calls=0;const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'gmt-offer-'));const out=path.join(tmp,'report.md');try{const run=await H.main(['--products','TEST-A001','--price','799','--regular','500','--hours','72','--from',path.join(__dirname,'fixtures','offer_mini.json'),'--md',out],{fetchImpl:async()=>{calls++;throw Error('network forbidden');},now});ok(calls===0,'--from لا يصدر طلب شبكة');ok(fs.readFileSync(out,'utf8').includes('الحكم:'),'--md يكتب التقرير إلى المسار المطلوب');}finally{fs.rmSync(tmp,{recursive:true,force:true});}console.log(fail?`FAIL ${fail} / ${pass+fail}`:`ALL PASS (${pass})`);process.exit(fail?1:0);})().catch(e=>{console.error(e);process.exit(2);});
