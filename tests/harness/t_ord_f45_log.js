// ORD-F45a — تسجيل المراسلات للمشتريات والنقل والشحنات الحرة.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');const s=fs.readFileSync(path.join(__dirname,'..','..','gmt-inbound.js'),'utf8');let n=0;const yes=(v,m)=>{assert.ok(v,m);n++;};
const f=s.match(/async function contactLog\(kind, id\) \{([\s\S]*?)\n  \}/);yes(!!f,'دالة السجل متعددة الأنواع موجودة');
yes(/arguments\.length === 1/.test(f[1]),'يحافظ على التوقيع القديم contactLog(id)');
yes(/kind === 'po' \? 'import_log' : kind === 'trf' \? 'branch_stock_transfers' : 'gmt_shipments'/.test(f[1]),'كل نوع مرتبط بالكيان الصحيح');
yes(/kind === 'po' \? \(x\.inv_number/.test(f[1])&&/kind === 'trf' \? \(x\.transfer_number/.test(f[1])&&/x\.sender_name/.test(f[1]),'العنوان من سجل كل نوع');
yes(/entity=eq\.' \+ entity/.test(f[1])&&/entity_id=eq\./.test(f[1]),'الاستعلام يطابق الكيان والمعرّف');
yes(/field === 'branch' \? lbl\.branch/.test(f[1]),'تبليغ الفرع له تسمية مستقلة');
yes(/\{ k: 'log', t: '📜 المراسلات' \}/.test(s),'قائمة النقل/الشراء/الحرّة تحتوي المراسلات');
yes(/contactLog\('trf', id\)/.test(s)&&/contactLog\('free', id\)/.test(s)&&/contactLog\('po', id\)/.test(s),'كلّ menu يمرّر نوعه');
yes(/data-trf-more/.test(s)&&/data-free-more/.test(s),'مستمعو القوائم لم يُحذفوا');
console.log(`ALL PASS (${n})`);
