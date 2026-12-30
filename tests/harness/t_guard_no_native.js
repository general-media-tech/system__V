// (SH-F09 · seq A1380) ما في «alert» أصلي بيوقف الصفحة: كلّ صفحة فيها alert( (أو بتحمّل سكربت فيه) لازم تحمّل gmt-ask.js (بيستبدل window.alert بنافذة النظام)
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const RX = /(^|[^.\w$])alert\(/m;
const jsHas = {}; fs.readdirSync(ROOT).filter(f => /^gmt-.*\.js$/.test(f)).forEach(f => { jsHas[f] = RX.test(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')); });
const bad = [];
for (const f of fs.readdirSync(ROOT).filter(f => f.endsWith('.html'))) {
  const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
  const uses = RX.test(s.replace(/<!--[\s\S]*?-->/g, '')) || (s.match(/src="(?:lite\/)?(gmt-[^"?]+\.js)/g) || []).map(m => m.replace(/^src="(?:lite\/)?/, '')).some(m => jsHas[m] && m !== 'gmt-ask.js');
  if (uses && !/src="(?:lite\/)?gmt-ask\.js/.test(s)) bad.push(f);
}
ok(!bad.length, 'كلّ صفحة فيها alert بتحمّل gmt-ask.js (نافذة النظام بدل الأصليّة): ' + JSON.stringify(bad));
const ask = fs.readFileSync(path.join(ROOT, 'gmt-ask.js'), 'utf8');
ok(/global\.alert = function/.test(ask) && /__nativeAlert/.test(ask), 'gmt-ask.js بيستبدل window.alert (والأصلي محفوظ __nativeAlert)');
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
