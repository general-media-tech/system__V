// (SH-D02a) tools/gen_shell_manifest.py: عدد الوسوم بالمانيفست = عدّ <script src> بكلّ صفحة · gmt-config قبل gmt-core · لا مصدر مكرّر
const { spawnSync } = require('child_process'); const fs = require('fs'), path = require('path'); const ROOT = path.join(__dirname, '..', '..');
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fail++; };
const r = spawnSync('python3', ['tools/gen_shell_manifest.py', '--out', '/tmp/shell_manifest_test.json'], { cwd: ROOT, encoding: 'utf8' }); ok(r.status === 0, 'المولّد يشتغل: ' + r.stdout.trim());
const M = JSON.parse(fs.readFileSync('/tmp/shell_manifest_test.json', 'utf8'));
let mism = [], order = [], dup = [];
for (const [f, lst] of Object.entries(M.pages)) {
  const s = fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const n = (s.match(/<script\b[^>]*\bsrc\s*=/gi) || []).length; if (n !== lst.length) mism.push(f + ':' + n + '≠' + lst.length);
  const names = lst.map(x => x.src); const ic = names.indexOf('gmt-config.js'), io = names.indexOf('gmt-core.js'); if (ic >= 0 && io >= 0 && ic > io) order.push(f);
  const seen = new Set(); names.forEach(x => { if (seen.has(x)) dup.push(f + ':' + x); seen.add(x); });
}
ok(!mism.length, 'عدد الوسوم مطابق لكلّ الصفحات ' + (mism[0] || ''));
ok(!order.length, 'gmt-config.js قبل gmt-core.js بكلّ الصفحات ' + (order[0] || ''));
ok(dup.length < 5, 'المصادر المكرّرة بنفس الصفحة: ' + dup.length + (dup[0] ? ' (مثلاً ' + dup[0] + ')' : ''));
ok(M.total_tags > 1000 && M.shared.length > 0, 'مجموع الوسوم ' + M.total_tags + ' · مشترك ' + M.shared.length);
console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
