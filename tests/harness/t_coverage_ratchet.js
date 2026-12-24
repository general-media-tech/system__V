// (SH-X12 · SH-D07 · seq A1939) «لا ميزة بلا اختبار»: دالّة بزرّ بتكتب مال/مخزون بلا اختبار ما بتزيد عن الأساس (coverage_baseline.json). node نقيّ.
// المصفوفة قديمة أو طلع دين جديد عن حقّ؟  python3 tools/audit/coverage_matrix.py  (~٣ دقائق) وبعدها اكتب اختبار للدالّة.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), rd = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const M = rd(process.env.COVERAGE_JSON || path.join(ROOT, 'docs/audit/coverage_matrix.json')), B = rd(path.join(__dirname, 'coverage_baseline.json'));
let pass = 0, fails = 0; const ok = (c, m) => { if (c) pass++; else fails++; console.log((c ? '  ✔ ' : '  ✘ ') + m); };
const n = v => (v || []).length, pages = Object.keys(M), els = pages.flatMap(p => (M[p].elements || []).map(e => Object.assign({ p }, e)));
const tests = fs.readdirSync(__dirname).filter(f => /^t_.*\.js$/.test(f) && f !== path.basename(__filename)).map(f => fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/^\s*\/\/.*$/gm, '')).join('\n');
const named = fn => new RegExp('(?<![\\w$])' + fn.replace(/\$/g, '\\$') + '(?![\\w$])').test(tests);   /* الاختبار انكتب بعد آخر توليد ⇐ بينحسب */
const money = els.filter(e => e.fn && (e.money || e.stock) && (n(e.writes) || n(e.rpc))), debt = [...new Set(money.filter(e => !n(e.tests_fn) && !named(e.fn)).map(e => e.p + '::' + e.fn))].sort();
const fresh = debt.filter(k => !B.debt.includes(k)), paid = B.debt.filter(k => !debt.includes(k));
const bare = pages.filter(p => !n(M[p].tests_page) && n(M[p].elements)), miss = fs.readdirSync(ROOT).filter(f => f.endsWith('.html') && !(f in M));
ok(money.length > 50, 'المصفوفة مقروءة: ' + money.length + ' عنصر مال/مخزون بيكتب');
ok(!fresh.length, 'ولا دالّة مال/مخزون جديدة بلا اختبار' + (fresh.length ? ': ' + fresh.join(' · ') : ''));
ok(bare.length <= B.untested_pages_max, 'صفحات بلا أيّ اختبار ' + bare.length + ' (الحدّ ' + B.untested_pages_max + ')' + (bare.length > B.untested_pages_max ? ': ' + bare.join(' · ') : ''));
ok(!miss.length, 'كلّ صفحات المستودع بالمصفوفة' + (miss.length ? ' — ناقص: ' + miss.join(' · ') + ' ⇐ أعد توليدها: python3 tools/audit/coverage_matrix.py' : ''));
paid.forEach(k => console.log('  🎉 شُطبت من الدين — احذفها من coverage_baseline.json: ' + k));
console.log(`عناصر ${els.length} · مغطّى ${els.filter(e => n(e.tests_fn)).length} · دين مالي/مخزني ${debt.length} · صفحات بلا اختبار ${bare.length}`);
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
