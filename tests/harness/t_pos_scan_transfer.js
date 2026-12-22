// POS-D06b — اختبار ثابت لخدمة النقل المشتركة وعدم إنشاء كتابات موازية.
const fs=require('fs'),path=require('path'),assert=require('assert');const F=path.resolve(__dirname,'../..');const h=fs.readFileSync(path.join(F,'pos.html'),'utf8')+fs.readFileSync(path.join(F,'pos-scantools.js'),'utf8');   /* (SH-D13) النوافذ بملفّها */
assert(h.includes('gmt-scantransfer-menu')&&h.includes('openScanTransfer'),'زر/واجهة نقل المسح');assert(h.includes("GMTStock.createTransfer({from:_stFrom"),'إنشاء عبر الخدمة المشتركة');assert(h.includes("stKey()")&&h.includes("stPersist()"),'مسودة محلية مرتبطة بالفرعين');assert(h.includes('failedItems'),'إظهار البنود التي تحتاج تسوية');assert(h.includes('GMTSuggest.hitsProduct'),'مطابقة الاقتراح الثانوي');assert(h.includes('GMTScan.camera(stAdd'),'الكاميرا');
assert(!h.includes("'/rest/v1/branch_stock_transfers")&&!h.includes('"/rest/v1/branch_stock_transfers'),'لا POST مباشر على جدول النقل');
console.log('ALL PASS (7)');
