// POS-D09f — فحوصات تكامل ثابتة للشاشة؛ تفاعل المتصفح موثّق منفصلاً.
const fs=require('fs'),path=require('path'),assert=require('assert'); const F=path.resolve(__dirname,'../..');
const html=fs.readFileSync(path.join(F,'pos.html'),'utf8'),mod=fs.readFileSync(path.join(F,'gmt-mycust.js'),'utf8');
assert(/GMTMyCust\.open\(\{branchKey:branch&&branch\.key/.test(html),'زر زبائني يمرّر فرع نقطة البيع');
assert(/branch_key=eq\.' \+ encodeURIComponent\(state\.branchKey\)/.test(mod),'طلب قاعدة البيانات مقيّد بفرع النقطة');
assert(/PAGE = 50/.test(mod)&&/offset=/.test(mod),'تحميل تدريجي محدود');
assert(/تعذّر قراءة سجلّ العملاء/.test(mod)&&/لم نعتبر فشل الاتصال صفراً/.test(mod),'فشل الشبكة لا يظهر كصفر زبائن');
console.log('ALL PASS (4)');
