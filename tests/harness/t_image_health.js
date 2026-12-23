// (CAT-F05a) اختبارات image_health.js محلياً — لا شبكة ولا حفظ صور.
'use strict';
const fs=require('fs'), os=require('os'), path=require('path');
const H=require('../../tools/catalog/image_health.js');
let pass=0,fail=0; const ok=(c,m)=>{console.log((c?'  ✔ ':'  ✘ ')+m); c?pass++:fail++;};
function png(w,h){const b=Buffer.alloc(24);Buffer.from([137,80,78,71,13,10,26,10]).copy(b);b.write('IHDR',12,'ascii');b.writeUInt32BE(w,16);b.writeUInt32BE(h,20);return b;}
function jpeg(w,h,marker=0xc0){return Buffer.concat([Buffer.from([0xff,0xd8,0xff,marker,0,17,8]),Buffer.from([h>>8,h&255,w>>8,w&255,3,1,0x11,0,2,0x11,0,3,0x11,0,0xff,0xd9])]);}
function webpX(w,h){const b=Buffer.alloc(30);b.write('RIFF',0);b.write('WEBP',8);b.write('VP8X',12);b.writeUIntLE(w-1,24,3);b.writeUIntLE(h-1,27,3);return b;}
function webpL(w,h){const b=Buffer.alloc(25);b.write('RIFF',0);b.write('WEBP',8);b.write('VP8L',12);b[20]=0x2f;b.writeUInt32LE((w-1)|((h-1)<<14),21);return b;}
function webpLossy(w,h){const b=Buffer.alloc(30);b.write('RIFF',0);b.write('WEBP',8);b.write('VP8 ',12);b[23]=0x9d;b[24]=0x01;b[25]=0x2a;b.writeUInt16LE(w,26);b.writeUInt16LE(h,28);return b;}
function response(status,type,bytes){return {status,headers:{get(k){return k==='content-type'?type:k==='content-length'?String(bytes?bytes.length:0):null;}},body:bytes?new ReadableStream({start(c){c.enqueue(bytes);c.close();}}):null};}
(async()=>{
 const p=H.parseImageDimensions(png(1,1)); ok(p&&p.width===1&&p.height===1&&p.format==='png','PNG IHDR أبعاد مربّعة');
 const j=H.parseImageDimensions(jpeg(1,1)); ok(j&&j.width===1&&j.height===1&&j.format==='jpeg','JPEG SOF0 أبعاد');
 const jp=H.parseImageDimensions(jpeg(320,240,0xc2)); ok(jp&&jp.width===320&&jp.height===240&&jp.format==='jpeg-progressive','JPEG SOF2 progressive أبعاد');
 const wx=H.parseImageDimensions(webpX(400,200)); ok(wx&&wx.width===400&&wx.height===200,'WebP VP8X أبعاد');
 const wl=H.parseImageDimensions(webpL(300,150)); ok(wl&&wl.width===300&&wl.height===150,'WebP VP8L أبعاد');
 const lossy=H.parseImageDimensions(webpLossy(640,480)); ok(lossy&&lossy.width===640&&lossy.height===480&&lossy.format==='webp-vp8','WebP VP8 lossy أبعاد');
 ok(H.parseImageDimensions(Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),Buffer.from('IHDR')]))===null,'ترويسة PNG مبتورة لا تُعامل كأبعاد صالحة');
 const webpShort=Buffer.alloc(25);webpShort.write('RIFF',0);webpShort.write('WEBP',8);webpShort.write('VP8X',12);ok(H.parseImageDimensions(webpShort)===null,'ترويسة WebP VP8X المبتورة لا ترمي استثناء');
 ok(H.classifyRatio({width:160,height:100})==='ok','النسبة 1.6 على الحدّ سليمة');
 ok(H.classifyRatio({width:161,height:100})==='poster','النسبة أعلى من 1.6 بوستر');
 ok(H.classifyRatio({width:62,height:100})==='ok','النسبة 0.62 على الحدّ سليمة');
 ok(H.classifyRatio({width:61,height:100})==='poster','النسبة أقلّ من 0.62 بوستر');
 ok(H.classifyRatio(null)==='unreadable','الأبعاد المفقودة غير مقروءة');
 ok(H.normaliseImageUrl('/img/a.png')==='https://general-media-tech.github.io/img/a.png','تطبيع الرابط النسبي');
 ok(H.imageUrls({image_url:'/a.png',images:[{url:'/b.png'},'/c.png',null]}).length===3,'جمع image_url وimages');
 const bad=await H.inspectRemote('https://host-does-not-exist.invalid/img.png',async()=>{throw new Error('getaddrinfo ENOTFOUND');});
 ok(bad.state==='broken'&&/تعذّر الوصول/.test(bad.reason),'host غير موجود يصير broken بلا استثناء');
 const requests=[]; const remote=await H.inspectRemote('https://img.example/a.png',async(url,opts)=>{requests.push({url,opts});return opts.method==='HEAD'?response(200,'image/png'):response(206,'image/png',png(100,100));});
 ok(remote.state==='ok'&&requests.length===2,'فحص الصورة يطلب HEAD ثم GET ويقرأ الأبعاد');
 ok(requests[1].opts.headers.Range==='bytes=0-65535','GET مقيّد بأول 64KB عبر Range');
 let clockCalls=0; const slow=await H.inspectRemote('https://img.example/slow.png',async(url,opts)=>opts.method==='HEAD'?response(200,'image/png'):response(206,'image/png',png(10,10)),()=>[0,0,8101][Math.min(clockCalls++,2)]);
 ok(slow.state==='slow'&&slow.slow===true,'استجابة تتجاوز 8 ثوانٍ تُصنّف بطيئة');
 const slowCount=await H.auditProducts([{id:1,name:'slow',image_url:'https://img.example/slow.png'}],{fetchImpl:async(url,opts)=>opts.method==='HEAD'?response(200,'image/png'):response(206,'image/png',png(10,10)),now:(()=>{let n=0;return()=>[0,0,8101][Math.min(n++,2)];})()});
 ok(slowCount.counts.slow===1,'عداد slow لا يكرر الحالة نفسها');
 let active=0,maxActive=0; const concurrentRows=Array.from({length:12},(_,i)=>({id:i,name:'p'+i,image_url:'https://img.example/'+i+'.png'}));
 const concurrent=await H.auditProducts(concurrentRows,{fetchImpl:async(url,opts)=>{active++;maxActive=Math.max(maxActive,active);await new Promise(r=>setTimeout(r,3));active--;return opts.method==='HEAD'?response(200,'image/png'):response(206,'image/png',png(10,10));}});
 ok(concurrent.counts.ok===12&&maxActive<=H.CONCURRENCY&&maxActive>1,'التزامن متعدد ولا يتجاوز ستة طلبات صور متزامنة');
 const local=H.inspectFixture('fixture://not-image',{'fixture://not-image':Buffer.from('not image').toString('base64')});
 ok(local.state==='unreadable','بايتات ليست صورة لا تُفسَّر كأبعاد');
 const fixture=path.join(__dirname,'fixtures','image_health_mini.json'); const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'gmt-img-')); const md=path.join(tmp,'out.md');
 let network=0; const saved=global.fetch; global.fetch=async()=>{network++;throw new Error('network forbidden');};
 try { const report=await H.main(['--from',fixture,'--md',md],{fetchImpl:global.fetch});
   ok(report.counts.total===4,'fixture يحصي 4 صور');
   ok(report.counts.ok===2&&report.counts.poster===1&&report.counts.unreadable===1,'تصنيفات fixture PNG/JPEG/بوستر/غير صورة');
   ok(network===0,'--from لا يصدر أيّ طلب شبكة');
   const text=fs.readFileSync(md,'utf8'); ok(/من 4 صورة: 2 سليمة \(50\.0%\)/.test(text)&&/نسبة غير مربّعة/.test(text),'تقرير Markdown والملخّص');
   ok(H.renderCsv(report).charCodeAt(0)===0xFEFF&&H.renderCsv(report).includes('\r\n'),'CSV يبدأ BOM ويستخدم CRLF');
 } finally {global.fetch=saved;fs.rmSync(tmp,{recursive:true,force:true});}
 console.log(fail?`FAIL ${fail} / ${pass+fail}`:`ALL PASS (${pass})`); process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(2);});
