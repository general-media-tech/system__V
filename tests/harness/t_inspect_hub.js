// SH-D11b — static routing contract. Browser redirect/iframe behavior remains for the external Chromium run.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
let pass = 0, fail = 0;
function ok(v, msg) { console.log((v ? '  ✔ ' : '  ✘ ') + msg); v ? pass++ : fail++; }
const pages = { 'check.html':'diag', 'checks.html':'full', 'guard_bots.html':'guard', 'guard_bots_19.html':'guard', 'test_board.html':'lab' };
for (const [file, tab] of Object.entries(pages)) {
  const s = fs.readFileSync(path.join(ROOT, file), 'utf8');
  ok(s.includes("q.get('embed') !== '1'") && s.includes("location.replace('central_inspector.html#tab=" + tab + "')"), file + ' يحوّل إلى تبويبه الصحيح عند الفتح المباشر');
  ok(s.includes("q.get('embed') !== '1'") && s.includes('gmt-inspect-embed'), file + ' يحتفظ بوضع embed ويخفي الرأس');
}
const hub = fs.readFileSync(path.join(ROOT, 'central_inspector.html'), 'utf8');
ok(['diag','full','guard','lab'].every(k => hub.includes('data-tab="' + k + '"')), 'المركز يحتوي أربعة تبويبات محدّدة');
ok(['check.html?embed=1','checks.html?embed=1','guard_bots.html?embed=1','test_board.html?embed=1'].every(x => hub.includes(x)), 'كل تبويب يحمّل الصفحة الأصلية بوضع embed=1');
ok(/GMTRole\s*&&\s*GMTRole\.isAdmin/.test(hub) && /data-denied/.test(hub), 'المركز يحافظ على حارس الأدمن ويعرض رفضاً واضحاً');
ok(/hashchange/.test(hub) && /history\.replaceState/.test(hub), 'التبويب يتزامن مع hash ويمكن فتح رابط مباشر');
console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
