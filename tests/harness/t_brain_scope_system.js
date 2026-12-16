// (BRAIN-D04 · B1466) أسئلة عن النظام نفسه (ملفّاته · استعلاماته · أخطاؤه) ليست «خارج نطاقي» — قاعدة النطاق بتستثنيها صراحةً + العقل بيتغذّى بسجلّ الأخطاء (GMTSysErr)
const fs = require('fs'); const s = fs.readFileSync(__dirname + '/../../gmt-brain.js', 'utf8');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const i = s.indexOf('var SYSTEM_PROMPT'), blk = s.slice(i, i + 4000);
ok(/داخل النطاق دائماً/.test(blk) && /ملفّاته وصفحاته وأدواته واستعلاماته/.test(blk), 'قاعدة النطاق: أسئلة النظام نفسه داخل النطاق');
ok(blk.indexOf('داخل النطاق دائماً') < blk.indexOf('خارج نطاقي'), 'الاستثناء قبل رسالة «خارج نطاقي»');
ok(/GMTSysErr\.load/.test(s), 'العقل بيقرا أخطاء النظام (GMTSysErr)');
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
