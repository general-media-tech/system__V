// (CAT-F03b) اختبار اقتراح الماركات بـfixture وهمي، بلا شبكة أو تطبيق إلى المنتجات.
'use strict';
const fs=require('fs'),os=require('os'),path=require('path');const H=require('../../tools/catalog/brand_suggest.js');let pass=0,fail=0;const ok=(c,m)=>{console.log((c?'  ✔ ':'  ✘ ')+m);c?pass++:fail++;};
(async()=>{const fixture=path.join(__dirname,'fixtures','brand_mini.json'),rows=require('./fixtures/brand_mini.json').products,guess=H.loadGuessBrand();
 ok(rows.length===8,'fixture يحوي 8 سجلات اختبار');
 const r=H.buildReport(rows,guess);ok(r.unbranded_count===7,'عداد بلا ماركة يستبعد المنتج المعرّف مسبقاً');
 const byName=n=>r.suggested.find(x=>x.name===n);
 ok(byName('عينة Canon X')?.brand==='Canon','التقاط Canon بالاسم اللاتيني');
 ok(byName('عينة Sony Y')?.brand==='Sony','التقاط Sony بالاسم اللاتيني');
 ok(byName('عينة Godox Z')?.brand==='Godox','التقاط Godox بالاسم اللاتيني');
 ok(byName('عينة كانون A')?.brand==='Canon','التقاط كانون بالعربية بواسطة AR');
 ok(byName('عينة K&F Concept Filter')?.brand==='K&F Concept','الأطول K&F Concept يُلتقط كاملاً');
 ok(r.suggested.length===5&&r.none.length===2,'5 اقتراحات مطابقة للمواصفة و2 بلا دليل');
 ok(!r.suggested.some(x=>x.name==='عينة مملوكة مسبقاً')&&r.unbranded_count===7,'المنتج الذي له brand لا يظهر');
 ok(r.percent===71.4,'النسبة محسوبة من 7 منتجات غير معرّفة');
 ok(guess({name:'HP Printer'},[])==='HP','اختبار حدّ HP Printer');
 ok(guess({name:'ShopHPS'},[])==='','ShopHPS لا يطابق HP داخل كلمة');
 const md=H.renderMarkdown(r);ok(/مقترحة \(5\)/.test(md)&&/بلا اقتراح \(2\)/.test(md)&&/من 7 بلا ماركة: 5 عندها اقتراح/.test(md),'Markdown يعرض القسمين والملخّص');
 const csv=H.renderCsv(r);ok(csv.charCodeAt(0)===0xfeff&&csv.includes('الماركة المقترحة')&&csv.includes('K&F Concept'),'CSV يبدأ BOM ويحوي عناوين عربية واقتباساً');
 const no=H.buildReport([{id:1,name:'بلا شيء',brand:'',specs:{__brand:'Canon'}}],guess);ok(no.unbranded_count===0,'specs.__brand يستبعد السجلّ حتى لو brand فارغة');
 ok(H.knownBrands([{brand:'',specs:{__brand:'Nikon'}},{brand:'nikon',specs:{}}]).join(',')==='Nikon','قراءة الماركات المعروفة من brand أو specs.__brand دون تكرار');
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'gmt-brand-')),mdPath=path.join(tmp,'x.md'),csvPath=path.join(tmp,'x.csv');let network=0;const saved=global.fetch;global.fetch=async()=>{network++;throw Error('network forbidden');};
 try{await H.main(['--from',fixture,'--md',mdPath,'--csv',csvPath],{guessBrand:guess});ok(network===0,'--from ينجح دون أيّ طلب شبكة');ok(fs.readFileSync(mdPath,'utf8').includes('مقترحة')&&fs.readFileSync(csvPath,'utf8').charCodeAt(0)===0xfeff,'الكتابة محصورة بمساري --md و--csv');}finally{global.fetch=saved;fs.rmSync(tmp,{recursive:true,force:true});}
 console.log(fail?`FAIL ${fail} / ${pass+fail}`:`ALL PASS (${pass})`);process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(2);});
