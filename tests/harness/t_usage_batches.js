// (CAT-F04a) tools/catalog/usage_batches.js: ٦٠ منتج لاتيني ⇒ ٣ دفعات (٢٥+٢٥+١٠) · مجموعة مجهولة ⇒ «❓ عرّفه» · الاسم العربي ما بيدخل
const { spawnSync } = require('child_process'); const fs = require('fs'), path = require('path'); const ROOT = path.join(__dirname, '..', '..');
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fail++; };
const out = '/tmp/usage_batches_test'; fs.rmSync(out, { recursive: true, force: true });
const r = spawnSync('node', ['tools/catalog/usage_batches.js', '--from', 'tests/harness/fixtures/usage_60.json', '--out', out], { cwd: ROOT, encoding: 'utf8' });
ok(r.status === 0, 'يشتغل بلا شبكة: ' + (r.stderr || '').slice(0, 80));
const s = JSON.parse(r.stdout.trim().split('\n').pop());
ok(s.noArabic === 60 && s.batches === 3, 'اللاتيني ٦٠ ⇒ ٣ دفعات: ' + JSON.stringify(s));
ok(s.unknown === 15 && s.suggestions === 45, 'المجهولة ١٥ (❓) والمقترحة ٤٥');
const b1 = fs.readFileSync(path.join(out, 'batch-01.md'), 'utf8'), b3 = fs.readFileSync(path.join(out, 'batch-03.md'), 'utf8');
ok((b1.match(/^\| \d+ \|/gm) || []).length === 25 && (b3.match(/^\| \d+ \|/gm) || []).length === 10, 'الدفعات ٢٥ و١٠');
ok(/عدسة Mod-1/.test(b1) && /❓ عرّفه/.test(b1) && !/كفر عربي/.test(b1 + b3), 'مقترح «عدسة Mod-1» · «❓ عرّفه» · الاسم العربي ما دخل');
console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
