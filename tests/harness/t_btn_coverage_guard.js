// (SH-D07b) حارس تراجع تغطية الأزرار — قراءة فقط
const fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.resolve(__dirname, '../..');
const baseline = JSON.parse(fs.readFileSync(path.join(root, 'data/btn_coverage_baseline.json'), 'utf8'));
cp.execFileSync('python3', ['tools/btn_coverage.py', '--json', 'data/btn_coverage.json'], { cwd: root, stdio: 'pipe' });
const current = JSON.parse(fs.readFileSync(path.join(root, 'data/btn_coverage.json'), 'utf8')).summary;
let pass = 0, fail = 0;
function ok(v, label) { if (v) { pass++; console.log('  ✔ ' + label); } else { fail++; console.log('  ✘ ' + label); } }
function evaluate(now, base) { return { fail: now.uncovered > base.uncovered, refresh: now.uncovered < base.uncovered, delta: now.uncovered - base.uncovered }; }
const actual = evaluate(current, baseline.summary);
ok(actual.fail === false, 'الوضع الحالي لا يزيد الأزرار غير المغطّاة');
ok(evaluate({ uncovered: baseline.summary.uncovered + 1 }, baseline.summary).fail, 'زيادة زرّ واحد بلا تغطية تفشل');
ok(evaluate({ uncovered: baseline.summary.uncovered - 1 }, baseline.summary).refresh, 'انخفاض غير المغطّى يطلب تحديث baseline فقط');
ok(evaluate({ uncovered: baseline.summary.uncovered }, baseline.summary).delta === 0, 'عدم التغيير يمرّ');
ok(current.buttons === current.covered + current.uncovered, 'مجموع الأزرار يطابق المغطّى وغير المغطّى');
console.log('CURRENT ' + JSON.stringify(current));
console.log(fail ? `FAIL ${fail}/${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
