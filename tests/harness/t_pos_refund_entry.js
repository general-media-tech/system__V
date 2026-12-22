// POS-D09w — مدخل المرتجع وفحوصات أهلية الفاتورة.
const fs=require('fs'),path=require('path'),assert=require('assert');const F=path.resolve(__dirname,'../..');const h=fs.readFileSync(path.join(F,'pos.html'),'utf8')+fs.readFileSync(path.join(F,'pos-scantools.js'),'utf8');   /* (SH-D13) النوافذ بملفّها */
for(const x of ['↩️ مرتجع','openPosRefundFinder','GMTSerial.parse','startRefundFromHistory','order_id','is_refund','branch_key']) assert(h.includes(x),'مسار المرتجع: '+x);
assert(/هذه الفاتورة تخص نقطة بيع أخرى/.test(h),'منع مرتجع فرع آخر');assert(/مرتبطة بأوردر/.test(h),'استثناء الأوردرات');assert(/فاتورة مرتجع وليست فاتورة بيع أصلية/.test(h),'منع إعادة مرتجع');
console.log('ALL PASS (10)');
