// ORD-F07b2 — فحص ساكن لاشتقاق قائمة الشركات ومزوّد التتبّع في الوارد.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'); const s=fs.readFileSync(path.join(__dirname,'..','..','gmt-inbound.js'),'utf8'); let n=0; const yes=(v,m)=>{assert.ok(v,m);n++;};
const p=s.match(/function providerOf\(co\)\s*\{([\s\S]*?)\n  \}/); yes(p && /^\s*if \(g\.GMTCarrierProfile\) return g\.GMTCarrierProfile\.liveOf\(co\);/.test(p[1]),'providerOf يبدأ بالمصدر الموحد');
yes(/var CO_LIST = g\.GMTCarrierProfile \? g\.GMTCarrierProfile\.names\(\) : \[([^\]]+)\];/.test(s) && ['المفتي','سات','بابل','القدموس','مسارات','هافال','الرافدين','شوفير'].every(function(c){return RegExp.$1.indexOf("'"+c+"'")>=0;}),'CO_LIST مشتق مع القائمة الاحتياطية');
yes(/options: CO_LIST\.map\(function \(c\) \{ return \{ v: c, t: c \}; \}\)/.test(s),'askNumber يستعمل CO_LIST');
yes(!/options:\s*\['المفتي',\s*'سات',\s*'بابل',\s*'القدموس',\s*'مسارات',\s*'هافال',\s*'الرافدين',\s*'شوفير'\]/.test(s),'لا توجد قائمة مكررة داخل askNumber');
yes(s.includes("branchMsgText: branchMsgText"),'تصدير اسم دالة رسالة الفرع');
console.log(`ALL PASS (${n})`);
