// (SH-D03) سكربت النشر المجمّع scripts/release.py: دوالّه الصافية + dry-run بلا كتابة · نسيان العنوان ⇒ يوقف · sw.js صغير ⇒ يوقف
const { spawnSync } = require('child_process'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const run = (...a) => spawnSync('python3', ['scripts/release.py', ...a], { cwd: ROOT, encoding: 'utf8', timeout: 600000 });
let r = run('--self-test'); ok(r.status === 0 && /SELF-TEST PASS/.test(r.stdout), 'self-test للدوالّ الصافية');
r = run('--dry-run'); ok(r.status !== 0 && /--title/.test(r.stdout + r.stderr), 'بلا --title ⇒ يوقف');
const before = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
r = run('--dry-run', '--title', 'اختبار', '--pages', 'orders.html');
ok(r.status === 0 && /dry-run نظيف/.test(r.stdout), 'dry-run نظيف على الشجرة الحالية ⇒ جاهز: ' + (r.stdout || '').split('\n').filter(x => /النسخة|✔|✘|dry-run/.test(x)).slice(0, 3).join(' | '));
ok(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8') === before, 'dry-run ما كتب شي (sw.js كما هو)');
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
