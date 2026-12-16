// (CAT-F07a) tools/catalog/catalog_audit.js --from fixture: شذوذ الأسعار (⑤أ ⑤ب ⑤ج) + مقارنة بالتقرير السابق — بلا شبكة
const { spawnSync } = require('child_process'); const fs = require('fs'), path = require('path'); const ROOT = path.join(__dirname, '..', '..');
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fail++; };
const run = (args) => spawnSync('node', ['tools/catalog/catalog_audit.js', '--from', 'tests/harness/fixtures/catalog_mini.json', ...args], { cwd: ROOT, encoding: 'utf8' });
const md = '/tmp/catalog_audit_test.md'; try { fs.unlinkSync(md); } catch (_) {}
let r = run(['--md', md]); ok(r.status === 0, 'تشتغل بلا شبكة: ' + (r.stderr || '').slice(0, 80));
const rep = JSON.parse(r.stdout.trim().split('\n').pop());
ok(rep.products === 4 && rep.price.noPrice === 1 && rep.price.belowCost === 1 && rep.price.noCost === 2, 'العدّادات: ' + JSON.stringify(rep.price));
let t = fs.readFileSync(md, 'utf8');
ok(/⑤أ سعر بيع ≤ ٠ \| \*\*1\*\*/.test(t) && /⑤ب سعر البيع < الكلفة \| 1/.test(t) && /كفر سيليكون EOS 90D — سعر 5 · كلفة 9/.test(t), 'جدول ⑤ + قائمة سعر<كلفة');
ok(!/## ⑥ الفرق/.test(t), 'أوّل تقرير ⇒ بلا مقارنة');
r = run(['--md', md]); t = fs.readFileSync(md, 'utf8');
ok(/## ⑥ الفرق منذ آخر تقرير/.test(t) && /\| سعر ≤ ٠ \| 1 \| 1 \| \+0 \|/.test(t), 'التشغيل التاني ⇒ جدول الفرق (+0)');
console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
