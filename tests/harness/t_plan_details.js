// (REQ-F02 · A1180) كلّ بند بالخطّة عنده كتلة «🔎 تفصيل» (نصّ المالك الحرفي + الخطّة) — الناقص = رفض
const { spawnSync } = require('child_process');
const r = spawnSync('python3', ['tools/plan_details.py', '--check'], { cwd: __dirname + '/../..', encoding: 'utf8' });
const out = (r.stdout || '').trim();
console.log((r.status === 0 ? '  ✔ ' : '  ✘ ') + out + (r.status ? ' — شغّل: python3 tools/plan_details.py' : ''));
console.log(r.status === 0 ? 'ALL PASS (1)' : 'FAIL'); process.exit(r.status === 0 ? 0 : 1);
