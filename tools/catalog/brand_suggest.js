#!/usr/bin/env node
/* (CAT-F03b) قائمة مراجعة اقتراح الماركة — قراءة فقط. لا يكتب إلى products.brand.
   التشغيل: node tools/catalog/brand_suggest.js [--from fixture.json] [--md report.md] [--csv report.csv]
   يستعمل GMTProductEdit.guessBrand كما هي من gmt-product-edit.js، بلا نسخة منطق بديلة.
*/
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.join(__dirname,'..','..');
function loadGuessBrand(){
 const src=fs.readFileSync(path.join(ROOT,'gmt-product-edit.js'),'utf8');
 const documentStub={createElement(){return{};},querySelector(){return null;},addEventListener(){}};
 const storage={getItem(){return null;},setItem(){},removeItem(){}};
 const windowStub={document:documentStub,localStorage:storage};
 const context={window:windowStub,document:documentStub,localStorage:storage,console,setTimeout(){return 0;},clearTimeout(){},Promise,Map,Set};
 vm.runInNewContext(src,context,{filename:'gmt-product-edit.js',timeout:3000});
 const fn=windowStub.GMTProductEdit&&windowStub.GMTProductEdit.guessBrand;
 if(typeof fn!=='function')throw new Error('تعذّر تحميل GMTProductEdit.guessBrand من gmt-product-edit.js');
 return fn;
}
function noBrand(p){const specs=p&&p.specs&&typeof p.specs==='object'?p.specs:{};return !String((p||{}).brand||'').trim()&&!String(specs.__brand||'').trim();}
function knownBrands(rows){const out=[],seen=new Set();(Array.isArray(rows)?rows:[]).forEach(p=>{const specs=p&&p.specs&&typeof p.specs==='object'?p.specs:{};const b=String((p||{}).brand||specs.__brand||'').trim(),k=b.toLowerCase();if(b&&!seen.has(k)){seen.add(k);out.push(b);}});return out;}
function buildReport(rows,guessBrand){const products=Array.isArray(rows)?rows:[],known=knownBrands(products),unbranded=products.filter(noBrand),suggested=[],none=[];
 unbranded.forEach(p=>{const guess=String(guessBrand(p,known)||'').trim();const row={id:p.id,name:String(p.name||''),group_name:String(p.group_name||'بلا مجموعة'),brand:guess};if(guess)suggested.push(row);else none.push(row);});
 const sort=(a,b)=>a.group_name.localeCompare(b.group_name,'ar')||a.name.localeCompare(b.name,'ar');suggested.sort(sort);none.sort(sort);
 return {unbranded_count:unbranded.length,suggested,none,known_brands:known,percent:unbranded.length?Math.round(suggested.length*1000/unbranded.length)/10:0};
}
function csvCell(v){return '"'+String(v==null?'':v).replace(/"/g,'""')+'"';}
function renderMarkdown(r){const L=['# اقتراحات الماركات — قائمة مراجعة فقط','','> لم تُعدَّل أيّ ماركة في الكتالوج. كلّ اقتراح يحتاج قرار المالك.','','## ✅ مقترحة ('+r.suggested.length+')','','| الاسم | المجموعة | الماركة المقترحة |','|---|---|---|',...r.suggested.map(x=>'| '+x.name.replace(/\|/g,' ')+' | '+x.group_name.replace(/\|/g,' ')+' | '+x.brand.replace(/\|/g,' ')+' |'),'','## ❔ بلا اقتراح ('+r.none.length+')','',...r.none.map(x=>'- '+x.name+' — '+x.group_name),'','من '+r.unbranded_count+' بلا ماركة: '+r.suggested.length+' عندها اقتراح ('+r.percent.toFixed(1)+'٪).',''];return L.join('\n');}
function renderCsv(r){const rows=[['التصنيف','الاسم','المجموعة','الماركة المقترحة']];r.suggested.forEach(x=>rows.push(['مقترحة',x.name,x.group_name,x.brand]));r.none.forEach(x=>rows.push(['بلا اقتراح',x.name,x.group_name,'']));return '\uFEFF'+rows.map(a=>a.map(csvCell).join(',')).join('\r\n');}
function parseArgs(argv){const out={from:'',md:'',csv:''};for(let i=0;i<argv.length;i++){const k=argv[i];if(['--from','--md','--csv'].includes(k)){if(argv[i+1]==null)throw new Error('القيمة مفقودة بعد '+k);out[k.slice(2)]=argv[++i];}}return out;}
async function fetchProducts(){global.window=globalThis;globalThis.location={href:'https://general-media-tech.github.io/system__V/'};globalThis.document=globalThis.document||{readyState:'complete',addEventListener(){}};globalThis.localStorage=globalThis.localStorage||{getItem(){return null;},setItem(){}};vm.runInThisContext(fs.readFileSync(path.join(ROOT,'gmt-config.js'),'utf8'),{filename:'gmt-config.js'});const M=GMT_DB.MAIN,H={apikey:M.key,Authorization:'Bearer '+M.key};let all=[];for(let off=0;;off+=1000){const u=M.url+'/rest/v1/products?select='+encodeURIComponent('id,name,alt_names,group_name,brand,specs')+'&order=name.asc&limit=1000&offset='+off;const r=await fetch(u,{headers:H});if(!r.ok)throw new Error('products HTTP '+r.status);const a=await r.json();all=all.concat(a);if(a.length<1000)break;}return all;}
async function main(argv,deps){const a=parseArgs(argv);let rows;if(a.from){const data=JSON.parse(fs.readFileSync(a.from,'utf8'));rows=Array.isArray(data)?data:(data.products||[]);}else rows=deps&&deps.rows?deps.rows:await fetchProducts();const guess=(deps&&deps.guessBrand)||loadGuessBrand();const report=buildReport(rows,guess),md=renderMarkdown(report),csv=renderCsv(report);if(a.md)fs.writeFileSync(a.md,md,'utf8');if(a.csv)fs.writeFileSync(a.csv,csv,'utf8');if(!a.md&&!a.csv)process.stdout.write(md);else process.stdout.write(JSON.stringify({unbranded:report.unbranded_count,suggested:report.suggested.length,none:report.none.length})+'\n');return report;}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error('ERR',e.message);process.exit(1);});
module.exports={loadGuessBrand,noBrand,knownBrands,buildReport,renderMarkdown,renderCsv,parseArgs,main};
