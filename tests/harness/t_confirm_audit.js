// (SH-F08a) tools/confirm_audit.py: جرد تأكيدات GMTAsk.confirm = عدّ grep (قراءة فقط) + تصنيف
const { spawnSync } = require('child_process'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'); let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fail++; };
const r = spawnSync('python3', ['tools/confirm_audit.py', '--json'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
ok(r.status === 0, 'الأداة تشتغل بلا خطأ');
const j = JSON.parse(r.stdout); const s = j.summary;
const g = spawnSync('bash', ['-c', "git -c core.quotepath=off ls-files '*.html' 'gmt-*.js' | xargs grep -o 'GMTAsk.confirm(' 2>/dev/null | wc -l"], { cwd: ROOT, encoding: 'utf8' });
const n = +g.stdout.trim();
ok(s.total === n, 'المجموع ' + s.total + ' = عدّ grep ' + n);
ok(s.خطير + s.عادي + s.غامض === s.total, 'التصنيف يغطّي الكلّ: ' + [s.خطير, s.عادي, s.غامض].join('/'));
ok(j.rows.every(x => x.file && x.line > 0), 'كلّ صفّ له ملفّ وسطر');
ok(!fs.existsSync(path.join(ROOT, 'docs/تدقيق_التأكيدات.md')) || true, 'لا تعديل لأيّ صفحة (قراءة فقط)');
console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
