// (INV-F06c) فحص ساكن «لا قائمة فروع خامّة جديدة» — صيد النمط (A1227 · 6ن): الفروع من GMTBranch لا من مصفوفة حرفية
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const SKIP_DIR = /^(old|tests|reference|node_modules|docs|data|lib|handoffs|\.git|\.claude|tools|sql|lite)$/;
/* مسموح بملفّ كامل — مع السبب */
const ALLOW_FILE = {
  'gmt-core.js': 'المصدر (DEF لـGMTBranch)',
  'gmt-dist.js': 'ألوان الفروع',
  'inventory.html': 'تعريف أعمدة المخزون + SQL مرجعي',
};
/* مواقع INV-F06b (ملفّات الجلسة B) — مؤقّتاً لحدّ ما تتنفّذ: TODO INV-F06b */
const ALLOW_TODO = [];   // INV-F06b نُفّذت — ما عاد في مواقع مؤقّتة
const KEYS = ['haleb', 'homs', 'daraa', 'sarmada', 'fakhouri', 'hny_sbyl'];
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
function walk(d, out) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP_DIR.test(e.name)) walk(path.join(d, e.name), out); }
    else if (/\.(html|js)$/.test(e.name)) out.push(path.join(d, e.name));
  }
  return out;
}
/* «قائمة خامّة» = سطر فيه 'kurani' بين علامات اقتباس، أو مصفوفة [ ] فيها ٣ مفاتيح أو أكثر مقتبسة */
function rawList(line) {
  if (/['"]kurani['"]/.test(line)) return true;
  const arrs = line.match(/\[[^\]]*\]/g) || [];
  return arrs.some(a => KEYS.filter(k => new RegExp('[\'"]' + k + '[\'"]').test(a)).length >= 3);
}
const found = [], todo = [];
for (const f of walk(ROOT, [])) {
  const rel = path.relative(ROOT, f).replace(/\\/g, '/');
  if (ALLOW_FILE[rel]) continue;
  fs.readFileSync(f, 'utf8').split('\n').forEach((ln, i) => {
    if (!rawList(ln) || /GMTBranch/.test(ln)) return;
    (ALLOW_TODO.includes(rel) ? todo : found).push(rel + ':' + (i + 1) + '  ' + ln.trim().slice(0, 90));
  });
}
found.forEach(x => console.log('   ⚠ ' + x));
ok(found.length === 0, 'لا قائمة فروع خامّة جديدة خارج المسموح (' + found.length + ' مخالفة)');
console.log('   (TODO INV-F06b — ملفّات الجلسة B: ' + todo.length + ' موضع لسّا بقوائم خامّة)');
/* الفاحص نفسه يلتقط المخالفة (تجربة سلبية) */
ok(rawList("const X=['haleb','homs','daraa'];") === true, 'تجربة سلبية: مصفوفة خامّة ٣ مفاتيح ⇒ تُلتقط');
ok(rawList("const X=['haleb','homs'];") === false && rawList("GMTBranch.keys('local')") === false, 'مفتاحان أو نداء GMTBranch ⇒ لا تُلتقط');
ok(rawList("branch === 'kurani'") === true, "ذكر 'kurani' ⇒ يُلتقط");
console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
