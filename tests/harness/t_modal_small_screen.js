// GMT-PKG-0046 · SH-X06: تشخيص النوافذ فقط؛ لا يصلح ولا يغيّر أيّ ملفّ.
const H=require('./h.js');
const STRICT=process.argv.includes('--strict');
const SIZES=[[360,640],[390,844],[1366,768]];
const cases=[
 {page:'inventory.html',name:'GMTAsk.confirm',run:()=>window.GMTAsk&&GMTAsk.confirm('اختبار طويل لفحص التفاف النص داخل النافذة. '.repeat(30),{title:'اختبار شاشة صغيرة'})},
 {page:'inventory.html',name:'openMissingReport',run:()=>typeof openMissingReport==='function'&&openMissingReport()},
 {page:'inventory.html',name:'openReconcile',run:()=>typeof openReconcile==='function'&&openReconcile()},
 {page:'bridge.html',name:'openLinkModal',run:()=>typeof openLinkModal==='function'&&openLinkModal('1')},
 {page:'admin_pos.html',name:'openInvoiceDetail',run:()=>typeof openInvoiceDetail==='function'&&openInvoiceDetail('1')}
];
(async()=>{
 await H.seed();let failures=0,checked=0,skips=0;
 console.log('الحالة | المقاس | النافذة | السبب/القياس');
 for(const [w,h] of SIZES){
  for(const c of cases){
   const {browser,pg,errs}=await H.open(c.page,{init:H.ADMIN_INIT,w,h,mobile:w<700,wait:1600});
   let result;
   try{
    result=await pg.evaluate(async ({name,source})=>{let fn;try{fn=(0,eval)('('+source+')');}catch(e){return {skip:'تعذّر تجهيز الاستدعاء: '+e.message};}try{const v=fn();if(v&&typeof v.then==='function')await Promise.race([v,new Promise(r=>setTimeout(r,700))]);}catch(e){return {skip:'الدالة رفضت الفتح: '+e.message};}const all=[...document.querySelectorAll('[data-gmt-modal],#movement-modal,#missing-report-modal,#reconcile-modal,#link-modal,#invoice-detail-modal,[role="dialog"]')].filter(x=>{const r=x.getBoundingClientRect();return r.width>0&&r.height>0;});const el=all[all.length-1];if(!el)return {skip:'لم تُفتح نافذة مرئية'};const r=el.getBoundingClientRect(),body=el.querySelector('[data-body],.modal-body,.modal-content')||el;const b=body.getBoundingClientRect();const btn=[...el.querySelectorAll('button')].find(x=>x.offsetWidth&&x.offsetHeight);return {left:r.left,right:r.right,bottom:r.bottom,innerWidth,innerHeight,scrollWidth:document.documentElement.scrollWidth,btnBottom:btn?btn.getBoundingClientRect().bottom:null,bodyScroll:body.scrollHeight>body.clientHeight,overflow:getComputedStyle(body).overflowY};},{name:c.name,source:c.run.toString()});
   }catch(e){result={skip:'استثناء القياس: '+e.message};}
   if(result.skip){skips++;console.log(`تخطّي | ${w}×${h} | ${c.name} | ${result.skip}`);}
   else{checked++;const good=result.left>=-1&&result.right<=w+1&&result.scrollWidth<=w&&(result.btnBottom==null||result.btnBottom<=h||result.bodyScroll&&/auto|scroll/.test(result.overflow));if(!good)failures++;console.log(`${good?'PASS':'FAIL'} | ${w}×${h} | ${c.name} | ${JSON.stringify(result)}`);}
   const js=errs.filter(e=>!/status of (400|401|404|406|503)|Failed to load resource|favicon|net::ERR/.test(e));if(js.length){failures++;console.log(`JS ERROR | ${w}×${h} | ${c.name} | ${js.slice(0,2).join(' / ')}`);}
   await browser.close();
  }
 }
 console.log(`SUMMARY checked=${checked} skipped=${skips} failed=${failures}`);
 process.exit(STRICT&&failures?1:0);
})().catch(e=>{console.error(e);process.exit(STRICT?1:0);});
