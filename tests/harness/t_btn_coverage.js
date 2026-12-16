// (SH-D07a) tools/btn_coverage.py: fixture صغير ⇒ ٢ من ٣ مغطّاة · والتشغيل على المستودع الحقيقي بلا خطأ
const { spawnSync } = require('child_process'); const path = require('path'); const ROOT = path.join(__dirname, '..', '..');
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fail++; };
let r = spawnSync('python3', ['tools/btn_coverage.py', '--index', 'tests/harness/fixtures/btn_index_mini.js', '--tests', 'tests/harness/fixtures/tests_mini'], { cwd: ROOT, encoding: 'utf8' });
ok(r.status === 0, 'fixture: يشتغل'); const s = JSON.parse(r.stdout || '{}');
ok(s.buttons === 3 && s.covered === 2 && s.uncovered === 1, 'fixture: ٣ أزرار · ٢ مغطّى · ١ بلا اختبار ⇒ ' + JSON.stringify(s));
r = spawnSync('python3', ['tools/btn_coverage.py'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }); ok(r.status === 0, 'المستودع الحقيقي: يشتغل');
const t = JSON.parse(r.stdout || '{}'); ok(t.buttons > 1000 && t.pct >= 0 && t.pct <= 100, 'الحقيقي: ' + t.buttons + ' زرّ · تغطية ' + t.pct + '٪');
console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
