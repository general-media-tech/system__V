// (CAT-F03a) اختبارات دالّة aliasConflicts؛ الفحص المتصفّحي الحقيقي مشروط بتوفّر harness Chromium.
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');let pass=0,fail=0;const ok=(c,m)=>{console.log((c?'  ✔ ':'  ✘ ')+m);c?pass++:fail++;};
const source=fs.readFileSync(path.join(__dirname,'..','..','gmt-product-edit.js'),'utf8');
const doc={createElement(){return{};},querySelector(){return null;},addEventListener(){}};
const win={document:doc,localStorage:{getItem(){return null;},setItem(){}}};
vm.runInNewContext(source,{window:win,document:doc,localStorage:win.localStorage,console,setTimeout(){return 0;},clearTimeout(){},Promise,Map,Set},{filename:'gmt-product-edit.js',timeout:3000});
const api=win.GMTProductEdit,fn=api&&api.aliasConflicts;
const inv={id:1,name:'عدسة اختبار',group_name:'عدسات',alt_names:'Tripod، تْرايبود | 50mm\nHolder'};
const other={id:2,name:'حامل تجريبي',group_name:'ستاندات',alt_names:'tripod, ترايبود · 50mm'};
const hit=fn(inv,[other]);
ok(typeof fn==='function','GMTProductEdit.aliasConflicts مُصدّرة');
ok(hit.length===3&&hit[0].phrase==='Tripod','تجميع العبارات من الفواصل العربية واللاتينية والسطر الجديد');
ok(hit[0].products.length===1&&hit[0].products[0].id===2,'تعارض عبر مجموعتين يعيد المنتج الآخر');
ok(fn(inv,[{...other,group_name:'عدسات'}]).length===0,'المجموعة نفسها لا تُعدّ تعارضاً');
ok(fn({...inv,id:'2'},[other]).length===0,'معرّف المنتج نفسه يُستثنى بالمقارنة النصية');
ok(fn({...inv,group_name:''},[other]).length===0,'مجموعة المنتج الحالي الفارغة لا تنتج تعارضاً');
ok(fn(inv,[{...other,group_name:''}]).length===0,'مجموعة المنتج الآخر الفارغة لا تنتج تعارضاً');
ok(fn({...inv,alt_names:'abc'},[{...other,alt_names:'abc'}]).length===0,'العبارة الأقل من 4 حروف تُستبعد');
ok(fn({...inv,alt_names:'ترايبود'},[{...other,alt_names:'حامل ثلاثي'}]).length===0,'الاسم الأساسي للآخر لا يطابق؛ المقارنة على alt_names فقط');
ok(fn({...inv,alt_names:' تْرايبود '},[{...other,alt_names:'ترايبود'}]).length===1,'إزالة التشكيل وتوحيد حالة الأحرف في المقارنة');
ok(fn(inv,[null,other]).length===3,'عنصر null ضمن القائمة لا يسبب استثناء');
ok(fn(null,[other]).length===0&&fn(inv,null).length===0,'مدخلات null آمنة');
const many=Array.from({length:8},(_,i)=>({id:i+10,name:'بديل '+i,group_name:'مجموعة '+i,alt_names:'Tripod'}));
ok(fn({...inv,alt_names:'Tripod'},many)[0].products.length===5,'الحد الأعلى خمسة منتجات لكل عبارة');
const phrases=Array.from({length:8},(_,i)=>'عبارة'+i).join(',');
ok(fn({...inv,alt_names:phrases},[{id:20,group_name:'مجموعة مختلفة',alt_names:phrases}]).length===5,'الحد الأعلى خمس عبارات في النتيجة');
ok(api.open&&api.guessBrand,'واجهتا open وguessBrand القديمتان ما زالتا موجودتين');
ok(/'alt_names' in patch/.test(source)&&/global\.GMTAsk\.confirm/.test(source)&&/أسماء بديلة مشتركة/.test(source),'معالج الحفظ يطلب التأكيد فقط بعد تغيير alt_names');
ok(/ارجع أعدّل/.test(source)&&/if \(!_aliasOK\)/.test(source)&&/b\.disabled = false/.test(source),'إلغاء التأكيد يرجّع قبل مسار الكتابة ويعيد تفعيل الزر');
ok(source.indexOf('global.GMTAsk.confirm')<source.indexOf('b.disabled = true; b.textContent = \'⏳ …\''),'التأكيد يسبق قفل زرّ الحفظ وأيّ كتابة');
async function runBrowser(){
 const H=require('./h.js'),{prods}=await H.seed(),A=prods[0],B=prods[1];
 await H.call('/rest/v1/products?id=eq.'+A.id,{group_name:'عدسات',alt_names:'قديم'},'PATCH');
 await H.call('/rest/v1/products?id=eq.'+B.id,{group_name:'ستاندات',alt_names:'Tripod'},'PATCH');
 const {browser,ctx,pg,errs}=await H.open('inventory.html',{w:390,h:844,mobile:true,wait:5000,init:H.ADMIN_INIT});
 const writes=[]; pg.on('request',r=>{if(/\/rest\/v1\/products(?:\?|$)/.test(r.url())&&['PATCH','POST','DELETE'].includes(r.method()))writes.push({method:r.method(),url:r.url()});});
 try{
  await pg.evaluate(id=>invOpenFullEdit(id),A.id);
  await pg.locator('#gmt-pe [data-f="alt_names"]').waitFor({timeout:10000});
  await pg.locator('#gmt-pe [data-f="alt_names"]').fill('Tripod');
  await pg.locator('#gmt-pe [data-pe-save]').click();
  await pg.locator('[data-gmt-modal] .gmtask-bx').waitFor({timeout:10000});
  const dialog=await pg.locator('[data-gmt-modal]').innerText(),box390=await pg.locator('[data-gmt-modal] .gmtask-bx').boundingBox();
  ok(dialog.includes('أسماء بديلة مشتركة')&&dialog.includes('كاميرا تجربة 1')&&dialog.includes('ستاندات'),'المحرّر الحقيقي يعرض اسم المنتج الآخر والمجموعة عند التعارض');
  ok(!!box390&&box390.x>=0&&box390.y>=0&&box390.x+box390.width<=390&&box390.y+box390.height<=844,'نافذة التعارض داخل مساحة الهاتف 390×844');
  const beforeCancel=writes.length;
  await pg.locator('[data-gmt-modal] button.gmtask-b.sec').click();
  await pg.waitForTimeout(300);
  const afterCancel=await H.call('/rest/v1/products?id=eq.'+A.id+'&select=alt_names',undefined,'GET');
  ok(writes.length===beforeCancel&&afterCancel[0].alt_names==='قديم','«ارجع أعدّل» يلغي بلا PATCH/POST وبلا تغيير في الجرد');
  await pg.locator('#gmt-pe [data-f="alt_names"]').fill('Tripod');
  await pg.locator('#gmt-pe [data-pe-save]').click();
  await pg.locator('[data-gmt-modal] .gmtask-bx').waitFor({timeout:10000});
  const writesBeforeAccept=writes.length;
  await pg.locator('[data-gmt-modal] button.gmtask-b.pri').click();
  await pg.waitForFunction(()=>/حُفظ|❌/.test((document.querySelector('#gmt-pe [data-pe-msg]')||{}).textContent||''),null,{timeout:15000});
  const accepted=await H.call('/rest/v1/products?id=eq.'+A.id+'&select=alt_names',undefined,'GET');
  ok(writes.length>writesBeforeAccept&&accepted[0].alt_names==='Tripod','«احفظ» يبقي الخيار متاحاً ويكتب الأسماء بعد الموافقة');
  await pg.locator('#gmt-pe [data-f="alt_names"]').fill('عبارة خاصة فريدة');
  await pg.locator('#gmt-pe [data-pe-save]').click();
  await pg.waitForTimeout(500);
  ok(!(await pg.locator('[data-gmt-modal]').count()),'تغيير الأسماء إلى عبارة بلا تعارض لا يعرض نافذة');
  await pg.locator('#gmt-pe [data-pe-x]').click();
  await pg.evaluate(id=>invOpenFullEdit(id),A.id);
  await pg.locator('#gmt-pe [data-f="price"]').waitFor({timeout:10000});
  const current=Number(await pg.locator('#gmt-pe [data-f="price"]').inputValue());
  await pg.locator('#gmt-pe [data-f="price"]').fill(String(current+1));
  await pg.locator('#gmt-pe [data-pe-save]').click();
  await pg.waitForTimeout(500);
  ok(!(await pg.locator('[data-gmt-modal]').count()),'تعديل السعر فقط لا يعرض نافذة تعارض الأسماء');
  await pg.locator('#gmt-pe [data-pe-x]').click();
  await pg.setViewportSize({width:1366,height:900});
  await pg.evaluate(id=>invOpenFullEdit(id),A.id);
  await pg.locator('#gmt-pe [data-f="alt_names"]').waitFor({timeout:10000});
  await pg.locator('#gmt-pe [data-f="alt_names"]').fill('Tripod');
  await pg.locator('#gmt-pe [data-pe-save]').click();
  await pg.locator('[data-gmt-modal] .gmtask-bx').waitFor({timeout:10000});
  const box1366=await pg.locator('[data-gmt-modal] .gmtask-bx').boundingBox(),wide=await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
  ok(!!box1366&&box1366.x>=0&&box1366.y>=0&&box1366.x+box1366.width<=1366&&box1366.y+box1366.height<=900&&wide,'نافذة التعارض ضمن 1366×900 بلا تمرير أفقي');
  await pg.locator('[data-gmt-modal] button.gmtask-b.sec').click();
  const real=errs.filter(e=>!/Failed to load resource|status of (400|401|404|406|409)/.test(e));
  ok(!real.length,'لا أخطاء JavaScript فعلية في اختبار المتصفح: '+real.slice(0,2).join(' / '));
 } finally { await browser.close(); }
}
(async()=>{
 if(process.env.GMT_RUN_BROWSER==='1'){
  try { await runBrowser(); }
  catch(e){ console.error('BROWSER TEST ERROR — '+(e&&e.stack||e)); fail++; }
 } else console.log('BROWSER NOT RUN — GMT_RUN_BROWSER=1 وPlaywright/Chromium وملف _net_guard.js مطلوبة.');
 console.log(fail?`FAIL ${fail} / ${pass+fail}`:`ALL PASS (${pass})`);process.exit(fail?1:0);
})();
