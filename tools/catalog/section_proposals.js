#!/usr/bin/env node
/* (CAT-D01a) اقتراح مجموعة لمنتجات الدلاء العامّة — قراءة فقط.
   لا ينشئ مجموعات ولا يحدّث products.group_name. عند تعدّد الكلمات: الأطول يفوز، والتعادل حسب ترتيب القاموس أدناه.
   التشغيل: node tools/catalog/section_proposals.js [--from fixture.json] [--buckets "متفرقات,لوازم أخرى,"] [--md report.md] [--csv report.csv]
*/
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.join(__dirname,'..','..');
const DEFAULT_BUCKETS=['متفرقات','لوازم أخرى',''];
// ترتيب القواعد ثابت؛ وبعد جمع التطابقات تُقدَّم الكلمة الأطول، ثمّ ترتيب هذه القائمة.
const RULES=[
 {target:'ستاندات وترايبود',words:['tripod','stand','ترايبود','تريبود','ستاند']},
 {target:'مايك وتوابعه',words:['lavalier','microphone','mic','مايك','ميكروفون']},
 {target:'بطاريات وشواحن',words:['battery','charger','بطارية','شاحن']},
 {target:'كفرات',words:['case','كفر']},
 {target:'فلاتر',words:['filter','فلتر']},
 {target:'هودات',words:['hood','هود']},
 {target:'حقائب',words:['bag','حقيبة','شنطة']},
 {target:'كروت ذاكرة وملحقاتها ووصلات',words:['memory','sd card','sd','كرت','ذاكرة']},
 {target:'ملحقات واكسسوار درون',words:['drone','dji','درون']}
];
function norm(value){return String(value==null?'':value).normalize('NFD').replace(/[\u064B-\u065F\u0670]/g,'').replace(/[أإآ]/g,'ا').toLowerCase().replace(/\s+/g,' ').trim();}
function containsKeyword(hay,keyword){const h=norm(hay),k=norm(keyword);if(!h||!k)return false;if(/^[a-z0-9 ]+$/i.test(k)){const esc=k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s+');return new RegExp('(^|[^a-z0-9])'+esc+'(?=$|[^a-z0-9])','i').test(h);}return h.includes(k);}
function collectGroups(rows,explicit){const s=new Set();(Array.isArray(explicit)?explicit:[]).forEach(x=>{const v=String(x||'').trim();if(v)s.add(v);});(Array.isArray(rows)?rows:[]).forEach(p=>{const v=String((p||{}).group_name||'').trim();if(v)s.add(v);});return s;}
function proposeOne(product,knownGroups,buckets){
 product=product||{};const current=String(product.group_name||'').trim();const bucketSet=new Set((buckets||DEFAULT_BUCKETS).map(x=>String(x||'').trim()));
 if(!bucketSet.has(current))return null;
 const hay=[product.name,product.alt_names].filter(Boolean).join(' · ');const candidates=[];
 RULES.forEach((rule,ruleIndex)=>{
   if(!knownGroups.has(rule.target))return;
   rule.words.forEach((word,wordIndex)=>{if(containsKeyword(hay,word))candidates.push({target:rule.target,word,ruleIndex,wordIndex,length:norm(word).length});});
 });
 candidates.sort((a,b)=>b.length-a.length||a.ruleIndex-b.ruleIndex||a.wordIndex-b.wordIndex);
 const best=candidates[0];return {id:product.id,name:String(product.name||''),current_group:current||'بلا مجموعة',proposed_group:best?best.target:'❓ بلا اقتراح',matched:best?best.word:'',decision:'',matched_rule:best?best.ruleIndex:-1};
}
function proposeProducts(rows,options){options=options||{};const buckets=options.buckets||DEFAULT_BUCKETS;const groups=collectGroups(rows,options.groups);return (Array.isArray(rows)?rows:[]).filter(p=>p&&typeof p==='object').map(p=>proposeOne(p,groups,buckets)).filter(Boolean).sort((a,b)=>{const aa=a.proposed_group==='❓ بلا اقتراح'?'~':a.proposed_group,bb=b.proposed_group==='❓ بلا اقتراح'?'~':b.proposed_group;return aa.localeCompare(bb,'ar')||a.name.localeCompare(b.name,'ar');});}
function csvCell(v){return '"'+String(v==null?'':v).replace(/"/g,'""')+'"';}
function renderMarkdown(rows){const suggested=rows.filter(x=>x.proposed_group!=='❓ بلا اقتراح'),none=rows.filter(x=>x.proposed_group==='❓ بلا اقتراح');const lines=['# اقتراحات مجموعات المنتجات — مراجعة فقط','','> لم تُنشأ مجموعة ولم يتغيّر أيّ سجلّ. عمود «قرارك» متروك للمالك.','','## ✅ مقترحة ('+suggested.length+')','','| الاسم | المجموعة الحالية | المقترحة | الكلمة المطابقة | قرارك |','|---|---|---|---|---|',...suggested.map(x=>'| '+x.name.replace(/\|/g,' ')+' | '+x.current_group+' | '+x.proposed_group+' | '+x.matched+' |  |'),'','## ❓ بلا اقتراح ('+none.length+')','',...none.map(x=>'- '+x.name+' — '+x.current_group),'','ملخّص: '+rows.length+' منتج بدلاء عامّة · '+suggested.length+' اقتراح · '+none.length+' بلا اقتراح.',''];return lines.join('\n');}
function renderCsv(rows){const data=[['الاسم','المجموعة الحالية','المقترحة','الكلمة المطابقة','قرارك'],...rows.map(x=>[x.name,x.current_group,x.proposed_group,x.matched,''])];return '\uFEFF'+data.map(r=>r.map(csvCell).join(',')).join('\r\n');}
function parseArgs(argv){const out={from:'',buckets:DEFAULT_BUCKETS.slice(),md:'',csv:''};for(let i=0;i<argv.length;i++){const k=argv[i];if(['--from','--buckets','--md','--csv'].includes(k)){if(argv[i+1]==null)throw new Error('القيمة مفقودة بعد '+k);const v=argv[++i];if(k==='--buckets')out.buckets=v.split(',').map(x=>x.trim());else out[k.slice(2)]=v;}}return out;}
async function fetchProducts(){global.window=globalThis;globalThis.location={href:'https://general-media-tech.github.io/system__V/'};globalThis.document=globalThis.document||{readyState:'complete',addEventListener(){}};globalThis.localStorage=globalThis.localStorage||{getItem(){return null;},setItem(){}};vm.runInThisContext(fs.readFileSync(path.join(ROOT,'gmt-config.js'),'utf8'),{filename:'gmt-config.js'});const M=GMT_DB.MAIN,H={apikey:M.key,Authorization:'Bearer '+M.key};let all=[];for(let off=0;;off+=1000){const r=await fetch(M.url+'/rest/v1/products?select=id,name,alt_names,group_name&order=name.asc&limit=1000&offset='+off,{headers:H});if(!r.ok)throw new Error('products HTTP '+r.status);const a=await r.json();all=all.concat(a);if(a.length<1000)break;}return all;}
async function main(argv,deps){const a=parseArgs(argv);let rows,groups=[];if(a.from){const v=JSON.parse(fs.readFileSync(a.from,'utf8'));rows=Array.isArray(v)?v:(v.products||[]);groups=v.groups||[];}else rows=deps&&deps.rows?deps.rows:await fetchProducts();const report=proposeProducts(rows,{buckets:a.buckets,groups});const md=renderMarkdown(report),csv=renderCsv(report);if(a.md)fs.writeFileSync(a.md,md,'utf8');if(a.csv)fs.writeFileSync(a.csv,csv,'utf8');if(!a.md&&!a.csv)process.stdout.write(md);else process.stdout.write(JSON.stringify({total:report.length,suggested:report.filter(x=>x.proposed_group!=='❓ بلا اقتراح').length,none:report.filter(x=>x.proposed_group==='❓ بلا اقتراح').length})+'\n');return report;}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error('ERR',e.message);process.exit(1);});
module.exports={RULES,DEFAULT_BUCKETS,norm,containsKeyword,collectGroups,proposeOne,proposeProducts,renderMarkdown,renderCsv,parseArgs,main};
