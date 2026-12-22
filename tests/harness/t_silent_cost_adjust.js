// بلاغ المالك 16 ك١: «silent_write (cost_price)» بالمشتريات — سببه trigger القاعدة products_china_cost (تصميم) لا RLS ⇒ معلومة لا خطأ حرج
process.chdir(require('path').join(__dirname, '../..'));   // بيقرا ملفّات من جذر المشروع — بيمشي من أيّ مجلّد
const fs = require('fs');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const s = fs.readFileSync('gmt-staff.js', 'utf8');
ok(/var dbAdj = bad\.length && \/\\\/rest\\\/v1\\\/products\\\?\/\.test\(url\) && bad\.every\(function \(k\) \{ return k === 'cost_price'; \}\)/.test(s), 'تعديل cost_price لمنتج من القاعدة ⇒ يُصنَّف db_adjusted');
ok(/GMTBug\.log\('info'[\s\S]{0,160}db_adjusted/.test(s), 'يُسجَّل info (لا crit ⇒ لا تنبيه تيليغرام)');
ok(/else if \(bad\.length\) \{\s*rec\.verified = false;/.test(s), 'باقي الحقول الصامتة تبقى خطأ حرجاً كما كانت');
console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
