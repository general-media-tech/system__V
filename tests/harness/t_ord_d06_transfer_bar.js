// ORD-D06a2 — عداد الشارة الحمراء يخص delivered فقط.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');const s=fs.readFileSync(path.join(__dirname,'..','..','orders.html'),'utf8');let n=0;const yes=(v,m)=>{assert.ok(v,m);n++;};
yes(/const askN = groups\.delivered\.filter\(transferNeedsAsk\)\.length/.test(s),'العداد يحصي delivered فقط');yes(/chip\(askN, 'حوالة حصّلتها الشركة — ما راسلت الفرع'/.test(s),'العداد يحمل التسمية المطلوبة');yes(/🔔 المطلوب منك الآن/.test(s),'العداد في شريط المطلوب الآن');
yes(!/groups\.shipped\.filter\(transferNeedsAsk\)/.test(s),'لا يحصي شحنات الطريق');yes(/ORD-D06a2 · التنقيح المعتمد ORD-D06a1/.test(s),'توضيح التعارض لصالح التنقيح الأحدث');
console.log(`ALL PASS (${n})`);
