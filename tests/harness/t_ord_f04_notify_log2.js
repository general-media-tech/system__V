// ORD-F04a2 — وصول البضاعة والتجميد والشكر منسّجة في السجل.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');const s=fs.readFileSync(path.join(__dirname,'..','..','orders.html'),'utf8');let n=0;const yes=(v,m)=>{assert.ok(v,m);n++;};
function fn(start,end){const a=s.indexOf(start);const b=s.indexOf(end,a);if(a<0||b<0)throw Error(start);return s.slice(a,b);}
const frozen=fn('window.notifyOrderFrozen = async (id) => {','\n};'); const goods=fn('window.notifyGoodsArrived = async (id) => {','\n};'); const thanks=fn('function openAfterDeliveryMessage(o) {','\n}\nwindow.openAfterDeliveryMessage');
yes(frozen.indexOf('openWhatsAppChat')<frozen.indexOf("logContact(o, 'notify_frozen'"),'التجميد يُسجّل بعد فتح الواتساب');
yes(goods.indexOf('openWhatsAppChat')<goods.indexOf("logContact(o, 'notify_goods'"),'وصول البضاعة يُسجّل بعد فتح الواتساب');
yes(thanks.indexOf('openWhatsAppChat')<thanks.indexOf("logContact(o, 'notify_thanks'"),'رسالة الشكر تُسجّل بعد فتح الواتساب');
yes(/if \(!o\.phone\) \{ showToast\('لا رقم لهذا الزبون'/.test(frozen),'التجميد لا يسجل بلا هاتف');yes(/if \(!o\.phone\) \{ showToast\('لا رقم لهذا الزبون'/.test(goods),'وصول البضاعة لا يسجل بلا هاتف');
yes(/if \(isFrozen\(o\)\)/.test(goods),'لا يرسل إشعار البضاعة لأوردر مجمّد');
yes(/notify_goods/.test(s)&&/notify_frozen/.test(s)&&/notify_thanks/.test(s),'المفاتيح الثلاثة معرفة في القاموس');
console.log(`ALL PASS (${n})`);
