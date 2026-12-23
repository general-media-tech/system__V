// (CAT-D01a) اقتراح المجموعات: fixture وهمي، لا شبكة ولا كتابة.
'use strict';
const H=require('../../tools/catalog/section_proposals.js');let pass=0,fail=0;const ok=(c,m)=>{console.log((c?'  ✔ ':'  ✘ ')+m);c?pass++:fail++;};
const fixture=require('./fixtures/section_mini.json'),rows=fixture.products,groups=rows.map(p=>p.group_name).filter(Boolean);
const candidates=[
 {id:'a',name:'Tripod for camera',group_name:'متفرقات'},
 {id:'b',name:'ميكروفون Lavalier',group_name:'لوازم أخرى'},
 {id:'c',name:'Battery charger',group_name:''},
 {id:'d',name:'كفر كاميرا case',group_name:'متفرقات'},
 {id:'e',name:'ND filter فلتر',group_name:'متفرقات'},
 {id:'f',name:'Lens hood hood',group_name:'متفرقات'},
 {id:'g',name:'Camera bag',group_name:'متفرقات'},
 {id:'h',name:'SD memory card',group_name:'متفرقات'},
 {id:'i',name:'DJI drone propeller',group_name:'متفرقات'},
 {id:'j',name:'شيء بلا كلمات',group_name:'متفرقات'},
 {id:'k',name:'Tripod microphone stand',group_name:'متفرقات'}
];
const out=H.proposeProducts(rows.concat(candidates),{groups});
const byId=id=>out.find(x=>x.id===id);
ok(rows.length===12,'fixture يحوي 12 منتجاً وهمياً');
ok(H.proposeProducts(rows,{groups}).length===3,'غير الدلاء العامّة لا تظهر في التقرير');
ok(byId('a').proposed_group==='ستاندات وترايبود','tripod يقترح مجموعة الستاندات الموجودة');
ok(byId('b').proposed_group==='مايك وتوابعه','مصطلحات الصوت بالعربية والإنجليزية');
ok(byId('c').proposed_group==='بطاريات وشواحن','بطارية/شاحن لاتيني');
ok(byId('d').proposed_group==='كفرات','case يطابق كفرات');
ok(byId('e').proposed_group==='فلاتر','filter/فلتر يطابق فلاتر');
ok(byId('f').proposed_group==='هودات','hood يطابق هودات');
ok(byId('g').proposed_group==='حقائب','bag يطابق حقائب');
ok(byId('h').proposed_group==='كروت ذاكرة وملحقاتها ووصلات','SD/memory يطابق كروت الذاكرة');
ok(byId('i').proposed_group==='ملحقات واكسسوار درون','DJI/drone يطابق ملحقات الدرون');
ok(byId('j').proposed_group==='❓ بلا اقتراح','غير المطابق يبقى بلا اقتراح');
ok(byId('k').matched==='microphone'&&byId('k').proposed_group==='مايك وتوابعه','الأطول يفوز عند تعدّد الكلمات (microphone > stand)');
ok(H.proposeProducts([{id:1,name:'Tripod',group_name:'متفرقات'}],{groups:[]})[0].proposed_group==='❓ بلا اقتراح','لا اقتراح إن لم تكن المجموعة الهدف موجودة');
ok(H.proposeProducts([{id:1,name:'Tripod',group_name:'كاميرات'}],{groups})[0]===undefined,'مجموعة غير عامة لا تدخل التقرير');
const nullRows=H.proposeProducts([null,{id:2,name:null,group_name:null}],{groups});ok(nullRows.length===1&&nullRows[0].id===2&&nullRows[0].proposed_group==='❓ بلا اقتراح','سجل null يُتجاهل والمنتج ذو المجموعة الفارغة يُعرض بلا استثناء');
ok(H.containsKeyword('ترايبود','ترايبود')&&H.containsKeyword('DRONE mini','drone'),'تطبيع عربي/لاتيني');
const md=H.renderMarkdown(out),csv=H.renderCsv(out);ok(/قرارك/.test(md)&&/بلا اقتراح/.test(md),'Markdown يتضمن عمود قرارك وقسم بلا اقتراح');ok(csv.charCodeAt(0)===0xfeff&&csv.includes('الكلمة المطابقة'),'CSV UTF-8 BOM والعناوين العربية');
console.log(fail?`FAIL ${fail} / ${pass+fail}`:`ALL PASS (${pass})`);process.exit(fail?1:0);
