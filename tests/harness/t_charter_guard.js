// (SH-D06b) حارس «لا تراجع بدرجة الأداة»: أيّ أداة تنقص درجتها > ٥ نقاط عن data/charter_scores.json المحفوظ ⇒ فشل
const { spawnSync } = require('child_process'); const fs = require('fs'), path = require('path'); const ROOT = path.join(__dirname, '..', '..');
const bp = path.join(ROOT, 'data/charter_scores.json'); let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fail++; };
if (!fs.existsSync(bp)) { console.log('  ✘ ما في baseline — شغّل: python3 tools/charter_audit.py --json data/charter_scores.json'); process.exit(1); }
const base = JSON.parse(fs.readFileSync(bp, 'utf8'));
const r = spawnSync('python3', ['tools/charter_audit.py', '--json', '/tmp/charter_now.json'], { cwd: ROOT, encoding: 'utf8' }); ok(r.status === 0, 'الفاحص يشتغل');
const now = JSON.parse(fs.readFileSync('/tmp/charter_now.json', 'utf8')); const bad = [];
for (const [t, v] of Object.entries(base)) { if (now[t] && now[t].score < v.score - 5) bad.push(t + ' ' + v.score + '⇒' + now[t].score + ' (' + now[t].fails.join('،') + ')'); }
ok(!bad.length, 'لا تراجع بالدرجة > ٥ نقاط: ' + (bad.join(' · ') || 'تمام'));
const avg = Math.round(Object.values(now).reduce((a, v) => a + v.score, 0) / Object.keys(now).length); console.log('   متوسّط الدرجة ' + avg + '٪ على ' + Object.keys(now).length + ' أداة');
console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
