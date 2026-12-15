// ORD-F07b1 — فحص ساكن لترتيب تحميل ملف الشركة والاشتقاق مع الاحتياط.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'..','..','orders.html'),'utf8'); let n=0; const yes=(v,m)=>{assert.ok(v,m);n++;};
const office=html.indexOf('src="gmt-shipping-offices.js'); const profile=html.indexOf('src="gmt-carrier-profile.js'); const inbound=html.indexOf('src="gmt-inbound.js');
yes(office>=0 && profile>office && inbound>profile,'وسم ملف الشركة بعد المكاتب وقبل الوارد');
yes(/gmt-carrier-profile\.js\?v=20261214ord07/.test(html),'نسخة ملف الشركة المحددة في ORD-F07b1');
yes(/const OTHER_READ_CO = window\.GMTCarrierProfile \? GMTCarrierProfile\.readers\(\) : \['القدموس', 'مسارات'\];/.test(html),'OTHER_READ_CO مشتق مع احتياط حرفي');
yes(/const KIND_CO = window\.GMTCarrierProfile \? GMTCarrierProfile\.readerKinds\(\) : \{ mufti: MUFTI_CO, qadmous: 'القدموس', masarat: 'مسارات' \};/.test(html),'KIND_CO مشتق مع احتياط حرفي');
yes(/const SHIPFROM_CO_KEYS = window\.GMTCarrierProfile \? GMTCarrierProfile\.defaultFromKeys\(\) : \{ 'القدموس': 'orders_default_ship_from_qadmous', 'مسارات': 'orders_default_ship_from_masarat' \};/.test(html),'مفاتيح الفروع مشتقة مع الاحتياط');
yes(/const TRANSFER_COS = window\.GMTCarrierProfile \? GMTCarrierProfile\.transferBase\(\) : \[MUFTI_CO, 'القدموس', 'مسارات'\];/.test(html),'مجموعة التحويل مشتقة مع الاحتياط');
const cp=html.match(/function carrierProvider\(o\)\s*\{([\s\S]*?)\n\}/); yes(cp && /^\s*\/\* \(ORD-F07b1\) \*\/\s*if \(window\.GMTCarrierProfile\)/.test(cp[1]),'carrierProvider يبدأ بملف الشركة');
yes(/GMTCarrierProfile\.isDriver\(co\)/.test(html),'استثناء الشوفير من ملف الشركة');
yes(!/GMTCarrierProfile\.isDriver\(co\)\s*&&\s*co !== 'شوفير'/.test(html),'لا يوجد استثناء قديم مكرر للشوفير');
// جزء المتصفح اختياري: لا نعلن نجاحه إن لم تتوفر مكتبة harness.
try { require('./h.js'); console.log('⚠️ متصفح: يُنفّذ ضمن harness الكامل عند تشغيل الاختبارات التكاملية.'); } catch (_) { console.log('⚠️ بلا Playwright/h.js محلياً — تخطّيت جزء المتصفح.'); }
console.log(`ALL PASS (${n} static)`);
