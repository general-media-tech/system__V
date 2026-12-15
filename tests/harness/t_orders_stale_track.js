// ORD-T01 — اختبار المتابعة للرقم الراكد عند 48 ساعة.
const H=require('./h.js');let fail=0,pass=0;const ok=(v,m)=>{console.log((v?'  ✔ ':'  ✘ ')+m);if(v)pass++;else fail++;};const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{await H.seed();const now=Date.now(), ago=d=>new Date(now-d*86400000).toISOString();const base={phone:'0990000000',product:'اختبار تتبع',qty:1,price:50,collect_amount:50,branch:'حلب',shipping_company:'سات'};
const cases=[
{name:'T01-ROAD-STALE',tracking_number:'SAT900000001',status:'shipped',shipped_at:ago(3),carrier_live:{cls:'road',provider:'sat',status:'في الطريق',changed_at:ago(3)}},
{name:'T01-NF-STALE',tracking_number:'SAT900000002',status:'shipped',shipped_at:ago(3),carrier_live:{cls:'nf',provider:'sat',status:'لم نجد شحنة',changed_at:ago(3)}},
{name:'T01-RECENT',tracking_number:'SAT900000003',status:'shipped',shipped_at:ago(3),carrier_live:{cls:'road',provider:'sat',status:'في الطريق',changed_at:ago(1)}},
{name:'T01-GENERAL-LATE',tracking_number:'SAT900000004',status:'shipped',shipped_at:ago(6),carrier_live:{cls:'road',provider:'sat',status:'في الطريق',changed_at:ago(3)}},
{name:'T01-DELIVERED',tracking_number:'SAT900000005',status:'delivered',shipped_at:ago(2),carrier_live:{cls:'road',provider:'sat',status:'في الطريق',changed_at:ago(3)}}
].map(x=>Object.assign({},base,x));
await H.call('/rest/v1/gmt_orders',cases);const {browser,pg,errs}=await H.open('orders.html',{init:H.ADMIN_INIT,w:390,h:900,wait:5000});await pg.evaluate(()=>openFollowUpModal());await sleep(700);const text=await pg.locator('#late-list').innerText();const visible=await pg.locator('#late-alert').evaluate(e=>!e.classList.contains('hidden'));
ok(visible,'قائمة المتابعة ظاهرة');ok(text.includes('T01-ROAD-STALE')&&text.includes('التتبّع ما تحرّك من ٤٨ ساعة'),'حالة road تدخل بسبب الركود');ok(text.includes('T01-NF-STALE')&&text.includes('رقم التتبّع مو موجود عند الشركة من ٤٨ ساعة'),'حالة nf تدخل بسبب الركود');ok(!text.includes('T01-RECENT'),'تحديث قبل 48 ساعة يمنع الإدراج');ok(text.includes('T01-GENERAL-LATE')&&text.includes('بالطريق ولم يصل')&&!/T01-GENERAL-LATE[\s\S]{0,180}ما تحرّك/.test(text),'بعد 5 أيام يظهر السبب العام لا سبب الركود');ok(!text.includes('T01-DELIVERED'),'delivered مستثنى من سبب الرقم الراكد');ok(!errs.some(e=>!/favicon|404|400|406/.test(e)),'لا أخطاء JavaScript: '+JSON.stringify(errs.slice(0,3)));await browser.close();console.log(fail?`FAIL ${fail}/${pass+fail}`:`ALL PASS (${pass})`);process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
