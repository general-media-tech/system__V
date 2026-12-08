// seq B1592 — «🚨 خطأ حرج … مفتاح فرع غير صالح: __none__ (deduct_branch_stock)» من الفحص الشامل.
// الجذر: فحص وجود الدالّة بيبعت بيانات وهمية عمداً — والعلامة المعتمدة اللي بيستثنيها لاقط الأخطاء (gmt-core) هي «__probe__».
// الفاحص العميق كان يبعت «__none__» ⇒ الرفض المقصود انبلّغ كخطأ حرج. هالفحص: كلّ استدعاء RPC بمعرّف المنتج الصفري لازم يحمل «__probe__».
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const bad = [];
fs.readdirSync(ROOT).filter(f => /\.(js|html)$/.test(f)).forEach(f => {
  const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
  const re = /p_product_id:\s*'00000000-0000-0000-0000-000000000000'[\s\S]{0,120}?p_branch_key:\s*'([^']*)'/g; let m;
  while ((m = re.exec(s))) if (m[1] !== '__probe__') bad.push(f + ': ' + m[1]);
});
const core = fs.readFileSync(path.join(ROOT, 'gmt-core.js'), 'utf8');
const ok1 = !bad.length, ok2 = /__probe__/.test(core);
console.log((ok1 ? '  ✔ ' : '  ✘ ') + 'كلّ فحوص الدالّة بعلامة __probe__' + (bad.length ? ' — ' + bad.join(' · ') : ''));
console.log((ok2 ? '  ✔ ' : '  ✘ ') + 'لاقط الأخطاء بيستثني __probe__');
console.log(ok1 && ok2 ? 'ALL PASS (2)' : 'FAIL'); process.exit(ok1 && ok2 ? 0 : 1);
