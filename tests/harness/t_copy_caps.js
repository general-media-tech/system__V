// (SH-D12 · seq A1439) «حدّ أقصى للنسخ»: الكود المكرَّر (كاميرا · باركود · طباعة · نافذة يدويّة · toast) ما بيزيد خارج مكوّنه المشترك
// ① كلّ مقياس ≤ سقفه بـcopy_caps.json  ② السقف ما بيطلع فوق العدد الحالي بأكتر من اللازم (سقّاطة: إذا نقص العدد بينطبع تذكير تنزّله)
// ③ docs/نمو_الأدوات.md متولّد آلياً وأعداده = الحاليّة  ④ كاشف النمط بيلقط نسخة مزروعة (مضادّ)
const fs = require('fs'), path = require('path');
const C = require('../../tools/copy_caps.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const caps = JSON.parse(fs.readFileSync(path.join(__dirname, 'copy_caps.json'), 'utf8'));
const r = C.measure();
for (const m of C.METRICS) {
  const n = r.counts[m.key], cap = caps[m.key];
  const top = Object.entries(r.where[m.key]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([f, k]) => f + ' ' + k).join(' · ');
  ok(cap != null && n <= cap, `① ${m.key}: ${n} ≤ سقف ${cap}` + (n > (cap || 0) ? ' ⇐ في نسخة جديدة خارج المكوّن (' + m.plan + '): ' + top : ''));
  if (cap != null && n < cap) console.log(`     ↓ ${m.key} نقص لـ${n} — نزّل السقف بـcopy_caps.json`);
}
ok(caps.getUserMedia === 0, '② الكاميرا سقفها صفر (GMTCamera بس)');
const docF = path.join(__dirname, '../../docs/نمو_الأدوات.md');
const md = fs.existsSync(docF) ? fs.readFileSync(docF, 'utf8') : '';
const stale = C.METRICS.filter(m => !md.includes(`| ${m.label} | ${r.counts[m.key]} |`)).map(m => m.key);
ok(md && !stale.length, '③ docs/نمو_الأدوات.md محدَّث' + (stale.length ? ' — شغّل `node tools/copy_caps.js --doc` (' + stale.join(',') + ')' : ''));
/* ④ مضادّ: الأنماط بتلقط الأشكال الحقيقيّة وما بتلقط اللي مو نسخة */
const hit = (k, s) => (s.match(C.METRICS.find(m => m.key === k).re) || []).length;
ok(hit('getUserMedia', 'navigator.mediaDevices.getUserMedia ({video:true})') === 1 && hit('getUserMedia', 'if (md.getUserMedia) x') === 0, '④ الكاميرا: بيلقط الاستدعاء · ما بيلقط فحص الوجود');
ok(hit('print', 'w.print(); window.print();print()') === 3 && hit('print', 'GMTPrint.print(); doPrint(); blueprint()') === 0, '⑤ الطباعة: w.print/window.print/print() · مو GMTPrint.print ولا doPrint');
ok(hit('modal', "el.style.cssText='position:fixed; inset:0;z'") === 1 && hit('jsbarcode', 'JsBarcode(svg, v)') === 1, '⑥ النافذة اليدويّة والباركود');
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
