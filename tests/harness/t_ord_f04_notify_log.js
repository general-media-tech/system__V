// ORD-F04a — اختبار دقيق لدالة الوسم وترتيب كتابة سجلّ المراسلات.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'); const src=fs.readFileSync(path.join(__dirname,'..','..','orders.html'),'utf8'); let n=0; const yes=(v,m)=>{assert.ok(v,m);n++;};
function extract(start,end){const a=src.indexOf(start); if(a<0) throw Error('missing '+start); const b=src.indexOf(end,a); if(b<0) throw Error('missing end '+end); return src.slice(a,b);}
const kind=src.match(/const CONTACT_KINDS = \{[^\n]+\};/); yes(!!kind,'قاموس CONTACT_KINDS موجود بسطر واحد');
const mark=extract('async function markNotified(o, mode, text) {','\n}\n\n/* ══ (TASK-0179'); yes(mark.indexOf('logContact(')<mark.indexOf('await sbUpdate('),'التسجيل يسبق حفظ عمود الإشعار');
yes(/\(\{ new: 'notify_new', shipped: 'notify_ship', arrived: 'notify_arrival' \}\)\[mode\]/.test(mark),'تعيين نوع السجل حسب الحالة');
yes(/text \|\| ''/.test(mark),'حفظ نص الرسالة كاملاً قبل القصّ داخل logger');
yes(/markNotified\(o, 'shipped', txt\)/.test(src),'openShipNotice يمرر نص الرسالة');
yes(/markNotified\(o, mode \|\| 'arrived', txt\)/.test(src),'shareOrder يمرر النص بعد نجاح فتح واتساب');
yes(/if \(!win\) \{ showManualNotice\(o, txt\); return; \}/.test(src),'لا يسجّل في مسار منع نافذة واتساب');
yes(/markNotified\(o, 'new', txt\)/.test(src),'notifyOrderReceived يمرّر النص');
yes(/!rows\.some\(r => r\.field === 'notify_ship'\)/.test(src) && /!rows\.some\(r => r\.field === 'notify_arrival'\)/.test(src),'منع تكرار الأسطر القديمة عند وجود سجل مطابق');
const start=src.indexOf('async function markNotified(o, mode, text) {'), end=src.indexOf('\n}\n\n/* ══ (TASK-0179',start)+2; const fn=src.slice(start,end);
const calls=[]; const sandbox={NOTIFY_COL:{new:'notified_new_at',shipped:'notified_ship_at',arrived:'notified_arrival_at'},logContact:(o,k,to,t)=>calls.push(['log',k,to,t]),sbUpdate:async(id,p)=>{calls.push(['save',id,p]);},orders:[],render:()=>{}};
vm.runInNewContext(fn+';this.run=markNotified;',sandbox);
(async()=>{const o={id:77,name:'اسم تجريبي',phone:'0990000000'};await sandbox.run(o,'shipped','رسالة الاختبار');yes(calls[0][0]==='log'&&calls[0][1]==='notify_ship'&&calls[0][3]==='رسالة الاختبار','الدالة تسجل النوع والنص أولاً');yes(calls[1][0]==='save','بعد السجل تحفظ العمود');console.log(`ALL PASS (${n})`);})().catch(e=>{console.error(e);process.exit(1)});
