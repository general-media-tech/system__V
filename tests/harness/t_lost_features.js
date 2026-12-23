// (SH-F28 · المالك seq 2402 «بحيث ما نضيع مميزات») الحارس بيمسك دالّة/زرّ/ملفّ انحذف، وبيسمح بالمعلَن وبالنقل بين الملفّات
const cp = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const d = fs.mkdtempSync(path.join(os.tmpdir(), 'lost-')), tool = path.resolve(__dirname, '../../tools/lost_features.py');
const g = (...a) => cp.execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a], { cwd: d, encoding: 'utf8' }).trim();
const w = (f, t) => fs.writeFileSync(path.join(d, f), t), ci = m => { g('add', '-A'); g('commit', '-q', '-m', m); return g('rev-parse', 'HEAD'); };
const run = (a, b) => { const r = cp.spawnSync('python3', [tool, a, b], { cwd: d, encoding: 'utf8' }); return { c: r.status, o: r.stdout + r.stderr }; };
g('init', '-q'); w('a.html', '<button id="pay-btn" data-pay-now>x</button><script>function payNow(){}</script>'); w('b.js', 'function helperOne(){}'); const A = ci('أساس');
w('a.html', '<button id="pay-btn">x</button>'); const B = ci('تعديل'); let r = run(A, B); ok(r.c === 1 && /payNow/.test(r.o) && /data-pay-now/.test(r.o), 'دالّة وزرّ انحذفوا ⇒ بيوقف وبيسمّيهم');
g('reset', '-q', '--hard', A); w('a.html', '<button id="pay-btn" data-pay-now>x</button>'); w('b.js', 'function helperOne(){} function payNow(){}'); r = run(A, ci('نقل')); ok(r.c === 0, 'النقل من ملفّ لملفّ مو ضياع');
g('reset', '-q', '--hard', A); fs.unlinkSync(path.join(d, 'b.js')); r = run(A, ci('حذف')); ok(r.c === 1 && /b\.js/.test(r.o), 'ملفّ كامل انحذف ⇒ بيوقف');
g('reset', '-q', '--hard', A); fs.unlinkSync(path.join(d, 'b.js')); r = run(A, ci('حذف مقصود\n\nيشيل: b.js, helperOne — ما عاد مستعمل')); ok(r.c === 0, 'الحذف المعلَن «يشيل:» بيمرق');
fs.rmSync(d, { recursive: true, force: true });
ok(/no_lost\(a\.live\)/.test(fs.readFileSync(path.resolve(__dirname, '../../scripts/release.py'), 'utf8')), 'أداة النشر بتشغّل الحارس قبل الدفع');
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
