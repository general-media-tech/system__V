// ORD-F45b — اختبار نص الرسالة العربية بالترتيب المحدد لكل نوع.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');const s=fs.readFileSync(path.join(__dirname,'..','..','gmt-inbound.js'),'utf8');
const a=s.indexOf('function branchMsgText(kind, x) {'),b=s.indexOf('\n  function branchMsg(kind, id)',a);assert.ok(a>=0&&b>a,'branchMsgText موجود');
const ctx={trfShip:x=>x.shipment||{},brName:(k,n)=>n||k||'—',liveOf:x=>x.live||null,trfLive:x=>x.live||null,freeLive:x=>x.live||null,stageOf:x=>x&&x.stage||'road'};vm.runInNewContext(s.slice(a,b)+';this.fn=branchMsgText;',ctx);let n=0;const yes=(v,m)=>{assert.ok(v,m);n++;};
const po=ctx.fn('po',{dest_branch:'haleb',shipping_company:'سات',tracking_number:'SAT123456789',inv_number:'PUR-1',supplier:'Supplier',live:{stage:'branch'}});
yes(po.startsWith('مرحبا، في شحنة جاية لعندكم بالفرع:'),'افتتاحية ثابتة');yes(po.includes('🏢 الفرع: haleb'),'الوجهة تظهر');yes(po.includes('🚚 الشركة: سات')&&po.includes('🔖 رقم الإيصال: SAT123456789'),'الشركة والرقم يظهران');yes(po.includes('🧾 فاتورة شراء: PUR-1 · من Supplier'),'تفصيل فاتورة الشراء');yes(po.includes('📍 وصلت لمكتب الشركة — روحوا استلموها'),'مرحلة الفرع/got');yes(po.endsWith('وبعد الاستلام أكّدوه من النظام. شكراً'),'الخاتمة ثابتة');
const trf=ctx.fn('trf',{to_branch:'daraa',from_branch:'haleb',transfer_number:'TR-2',shipment:{shipping_company:'بابل',tracking_number:'B2'},live:{stage:'road'}});yes(trf.includes('🔁 نقل: TR-2 · من haleb'),'تفصيل النقل وفروعه');yes(trf.includes('🕓 لسّا بالطريق — بلّغونا لمّا توصل'),'مرحلة الطريق');
const free=ctx.fn('free',{dest_branch:'homs',sender_name:'مرسل',shipping_company:'سات',tracking_number:'S3'});yes(free.includes('👤 من: مرسل'),'تفصيل الشحنة الحرّة');
yes(/copyToClipboard\(txt\)/.test(s)&&/g\.open\('https:\/\/wa\.me\/.+encodeURIComponent\(txt\)/.test(s),'الرسالة تنسخ وتفتح واتساب برابط نصّي');yes(/field: 'branch'/.test(s)&&/reason: txt\.slice\(0, 300\)/.test(s),'سجل audit يحمل الفرع ونص الرسالة');
yes(/GMT_BRANCH_WA/.test(s)&&/g\.GMT_STORE_WHATSAPP/.test(s)&&/g\.open\('https:\/\/wa\.me\/' \+ bwa/.test(s),'(seq 2127) محادثة مباشرة برقم واتساب المتجر لكلّ الفروع هلّق + GMT_BRANCH_WA لرقم كلّ فرع لاحقاً');
for(const attr of ['data-inbound-branch','data-trf-branch','data-free-branch'])yes(s.includes(attr),'زرّ '+attr+' موجود');
console.log(`ALL PASS (${n})`);
