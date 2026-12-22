// POS-D09t — إجراء الجرد لا يكتب المخزون، بل يمرّر العدّ إلى شاشة الجرد الأصلية.
const fs=require('fs'),path=require('path'),assert=require('assert');const F=path.resolve(__dirname,'../..');const h=fs.readFileSync(path.join(F,'pos.html'),'utf8')+fs.readFileSync(path.join(F,'pos-scantools.js'),'utf8');   /* (SH-D13) النوافذ بملفّها */
assert(/registerAction\(\{ id:'count'/.test(h),'إجراء مسجل');assert(/_scCounts\[pid\] = next/.test(h)&&/_scPersist\(\)/.test(h),'تخزين العدّ في مسودة الجرد');assert(/openStockCount\(\)/.test(h),'فتح شاشة الجرد الأصلية');assert(/const countRows = rows\.concat\(_asUnknowns\.map/.test(h),'ترحيل المجهولات أيضاً إلى مسودة الجرد');assert(/_scUnk\[unknown\]/.test(h),'المجهول يذهب إلى _scUnk لا إلى المخزون');
assert(!/POST[^\n]*products|PATCH[^\n]*products/.test(h),'لا كتابة مباشرة إلى المنتجات');
console.log('ALL PASS (6)');
