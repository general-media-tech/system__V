// (SH-F10a) tools/audit_coverage.py: المجموع = عدّ grep لـGMTAudit.log( · قراءة فقط
const { spawnSync } = require('child_process'); const path = require('path'); const ROOT = path.join(__dirname, '..', '..');
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fail++; };
const r = spawnSync('python3', ['tools/audit_coverage.py', '--json'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }); ok(r.status === 0, 'الأداة تشتغل');
const j = JSON.parse(r.stdout), s = j.summary;
const g = spawnSync('bash', ['-c', "git -c core.quotepath=off ls-files '*.html' 'gmt-*.js' | xargs grep -o 'GMTAudit\\.log(' 2>/dev/null | wc -l"], { cwd: ROOT, encoding: 'utf8' });
ok(s.total === +g.stdout.trim(), 'المجموع ' + s.total + ' = grep ' + g.stdout.trim());
ok(s.missing_before_after <= s.total && s.coverage_pct >= 0 && s.coverage_pct <= 100, 'نسبة التغطية ' + s.coverage_pct + '٪ · ناقص ' + s.missing_before_after);
ok(j.rows.every(x => x.file && x.line > 0), 'كلّ صفّ له ملفّ وسطر');
console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
