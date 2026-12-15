// ORD-D06a1 — التنبيه الأحمر يظهر عند تحصيل الشركة فقط وبشروطه.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');const s=fs.readFileSync(path.join(__dirname,'..','..','orders.html'),'utf8');let n=0;const yes=(v,m)=>{assert.ok(v,m);n++;};
const a=s.indexOf('function transferNeedsAsk(o) {'),b=s.indexOf('\n}',a)+2;assert.ok(a>=0&&b>a);const ctx={moneyStateOf:o=>o.money,hasSenderInfo:o=>!!o.sender,transferStateOf:o=>o.transfer||'none'};vm.runInNewContext(s.slice(a,b)+';this.fn=transferNeedsAsk;',ctx);
yes(ctx.fn({status:'delivered',money:2,sender:true,transfer:'none'}),'مستوفٍ لكلّ الشروط');yes(!ctx.fn({status:'shipped',money:2,sender:true}),'المشحون مستثنى');yes(!ctx.fn({status:'delivered',money:1,sender:true}),'لم تُحصّل الشركة بعد');yes(!ctx.fn({status:'delivered',money:2,sender:false}),'لا فرع مرسل');yes(!ctx.fn({status:'delivered',money:2,sender:true,transfer:'asked'}),'سبق مراسلة الفرع');yes(!ctx.fn(null),'المدخل الفارغ آمن');
yes(/data-transfer-ask/.test(s)&&/🔴 حصّلتها الشركة — راسل الفرع للحوالة/.test(s),'شارة النصّ الأحمر ضمن بيانات المرسل');
const info=s.slice(s.indexOf('function senderInfoHTML(o) {'),s.indexOf('\n}\n',s.indexOf('function senderInfoHTML(o) {')));yes(info.includes('${transferNeedsAsk(o) ?'),'الشارة تضاف داخل senderInfoHTML');
console.log(`ALL PASS (${n})`);
