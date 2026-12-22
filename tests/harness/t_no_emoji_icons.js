// GMT-PKG-0046 · SH-D15a: حارس الإيموجي الظاهر (لا يفحص التعليقات أو السكربتات أو SVG).
const H=require('./h.js');
const CAP={store:0,track_order:0,guarantee:0,orders:0,inventory:0,pos:0,admin_pos:0,purchase:0,bridge:0,search:0,site:0,hiring:0};
const PAGES=['store','track_order','guarantee','orders','inventory','pos','admin_pos','purchase','bridge','search','site','hiring'];
const RX='[\\u{1F300}-\\u{1FAFF}\\u2600-\\u2604\\u2607-\\u262F\\u2638-\\u27BF\\u2B50\\u2B55\\u2B06\\u2B07\\u23F0\\u23F3\\u231A\\u231B\\u2139]';
let fails=0,pass=0;const ok=(c,m)=>{console.log((c?'  ✔ ':'  ✘ ')+m);if(c)pass++;else fails++;};
(async()=>{
 await H.seed();
 console.log('الصفحة'.padEnd(18),'المقاس'.padEnd(12),'المرئي'.padEnd(8),'العناصر المرئية');
 for(const name of PAGES){
  const sizes=(['store','track_order','guarantee','search','site','hiring'].includes(name))?[390,1366]:[1366];
  for(const w of sizes){
   const init=H.ADMIN_INIT+`;try{localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now()))}catch(_){};`;
   const {browser,pg,errs}=await H.open(name+'.html',{init,w,h:w<700?844:820,mobile:w<700,wait:1800});
   const r=await pg.evaluate(rx=>{const re=new RegExp(rx+'[\\uFE0F\\u200D\\u{1F3FB}-\\u{1F3FF}]*','gu');let n=0,s=[];const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let x;while(x=walk.nextNode()){const p=x.parentElement;if(!p||/^(SCRIPT|STYLE|TEXTAREA|OPTION|PRE|CODE|SVG)$/.test(p.tagName)||p.closest('[data-keep-emoji],.gmt-ei'))continue;const b=p.getBoundingClientRect();if(b.width<1||b.height<1)continue;const m=x.nodeValue.match(re);if(m){n+=m.length;if(s.length<3)s.push(x.nodeValue.trim().slice(0,55));}}return {n,s,visible:document.querySelectorAll('body *').length};},RX);
   console.log(name.padEnd(18),(w+'px').padEnd(12),String(r.n).padEnd(8),r.visible);
   const cap=CAP[name];ok(r.n<=cap,`${name} ${w}px: ${r.n} ≤ CAP ${cap}${r.s.length?' · '+r.s.join(' / '):''}`);
   const real=errs.filter(e=>!/status of (400|401|404|406|503)|Failed to load resource|favicon|net::ERR/.test(e));ok(!real.length,`${name} ${w}px: أخطاء JS صفر`);
   await browser.close();
  }
 }
 console.log(fails?`FAIL ${fails} / ${pass+fails}`:`ALL PASS (${pass})`);process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(2);});
