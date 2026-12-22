// (PRT-F02d) كلّ باركود CODE128 بالنظام بمنطقة هادئة ≥ ١٠ وحدات كلّ جانب (ملصقات صغيرة ما بتنقرا بدونها) — Node بلا متصفّح
const fs = require('fs'), path = require('path');
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fail++; };
const R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const FILES = ['inventory.html', 'labels.html', 'gmt-labels.js', 'gmt-transfer-print.js'];
/* استثناءات مكتوبة بسببها: gmt-labels.js:GMTBarcodeSvg.draw بتحسب الهامش بنفسها (max(quiet,10)×width) — بنفحصها نصّياً بالأسفل · gmt-phomemo.js بيرسم canvas ويوسّط بـmods+20 */
let n = 0;
FILES.forEach(f => {
  const s = R(f), re = /(?<![A-Za-z_$])JsBarcode\s*\(/g; let m;
  while ((m = re.exec(s))) {
    const line = s.slice(0, m.index).split('\n').length, seg = s.slice(m.index, m.index + 450), i = seg.indexOf('{');
    if (i < 0 || i > 120) { ok(false, f + ':' + line + ' — استدعاء بلا خيارات'); continue; }
    const o = seg.slice(i, seg.indexOf('}', i) + 1);
    if (f === 'gmt-labels.js' && /opt\)|, opt/.test(seg.slice(0, 120))) continue;   /* draw(): خيارات محسوبة — تحت */
    n++;
    const g = (r, d) => { const x = o.match(r); return x ? parseFloat(x[1]) : d; };
    const w = g(/width\s*:\s*([\d.]+)/, 2), mg = g(/(?<![A-Za-z])margin\s*:\s*([\d.]+)/, 10), l = g(/marginLeft\s*:\s*([\d.]+)/, mg), r = g(/marginRight\s*:\s*([\d.]+)/, mg);
    ok(l >= 10 * w - 0.01 && r >= 10 * w - 0.01, f + ':' + line + ' — width ' + w + ' · يسار ' + l + ' · يمين ' + r + ' (لازم ≥ ' + 10 * w + ')');
  }
});
ok(n >= 2, 'انفحصت ' + n + ' استدعاءات JsBarcode مباشرة (الباقي صار عبر المكوّن)');
let draws = 0; FILES.concat(FILES.indexOf('inv-combinedlabel.js') < 0 ? ['inv-combinedlabel.js'] : []).forEach(f => { draws += (R(f).match(/GMTBarcodeSvg\.draw\(/g) || []).length; });
ok(draws >= 5, 'استدعاءات GMTBarcodeSvg.draw (هامشها محسوب بالمكوّن): ' + draws + ' (≥٥: الجرد ٢ + inv-combinedlabel ٢ + الملصقات ١)');
const gl = R('gmt-labels.js');
ok(/Math\.max\(o\.quiet \|\| 10, 10\)/.test(gl) && /q \* w/.test(gl), 'GMTBarcodeSvg.draw: هامش = max(quiet,10) × width (محسوب)');
ok(/mods \+ 20/.test(R('gmt-phomemo.js')), 'gmt-phomemo.js: بيوسّط بـmods + 20 (٢٠ وحدة حول الشريط) — استثناء مكتوب');
console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
