// POS-D09s — السيريال المباع يفتح بطاقة الجهاز ولا يدخل قائمة المسح.
const fs=require('fs'),path=require('path'),assert=require('assert');const F=path.resolve(__dirname,'../..');const h=fs.readFileSync(path.join(F,'pos.html'),'utf8')+fs.readFileSync(path.join(F,'pos-scantools.js'),'utf8');   /* (SH-D13) النوافذ بملفّها */
assert(/r\.type === 'serial-sold'\) \{ await openScanCard\(r\); return; \}/.test(h),'السيريال المباع يوجّه إلى البطاقة');
for(const x of ['data-card="invoice"','data-card="warranty"','data-card="refund"','السجلّ الزمني','gmt_serials?code=eq.']) assert(h.includes(x),'بطاقة السيريال: '+x);
assert(/status:\s*'wrong_branch'/.test(h),'تمييز جهاز فرع آخر');
console.log('ALL PASS (6)');
