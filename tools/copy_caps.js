#!/usr/bin/env node
/* (SH-D12 · seq A1439) «حدّ أقصى للنسخ» — كم مرّة الكود المكرَّر لسّا منسوخ خارج مكوّنه المشترك.
   كلّ مقياس: نمط + المكوّن المسموح (اللي هو المدخل الوحيد) ⇒ العدد خارجه.
   - tests/harness/t_copy_caps.js بيفشل إذا أيّ عدد زاد عن سقفه بـtests/harness/copy_caps.json (السقف بس بينزل — سقّاطة)
   - `node tools/copy_caps.js --doc` ⇒ بيكتب docs/نمو_الأدوات.md (حجم كلّ أداة + عدّاد النسخ) — آلي قبل كلّ نشر
   - `node tools/copy_caps.js --json` ⇒ الأعداد الحاليّة */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const SKIP = /^(lite|lib|tests|tools|docs|old|handoffs|\.claude|node_modules|supabase)\//;
const METRICS = [
  { key: 'getUserMedia', label: '📷 فتح الكاميرا `getUserMedia(`', re: /getUserMedia\s*\(/g, home: ['gmt-core.js'], plan: 'LNS-D02 ✅ (GMTCamera)' },
  { key: 'jsbarcode', label: '▮▮ رسم باركود `JsBarcode(`', re: /\bJsBarcode\s*\(/g, home: ['gmt-labels.js', 'gmt-print-tpl.js'], plan: 'PRT-D01 (GMTBarcodeSvg.draw)' },
  { key: 'print', label: '🖨️ طباعة مباشرة `print()`', re: /(?:^|[^\w$.])(?:window\.|w\.|win\.|pw\.|wnd\.|frame\.contentWindow\.)?print\s*\(\s*\)/g, home: ['gmt-print-open.js'], plan: 'PRT-D01 (GMTPrintOpen)' },
  { key: 'modal', label: '🪟 نافذة يدويّة `position:fixed;inset:0`', re: /position\s*:\s*fixed\s*;\s*inset\s*:\s*0/g, home: [], plan: 'SH-D04 (`GMTUI.modal` بـgmt-core.js)' },
  { key: 'toast', label: '🔔 تعريف `function showToast(`', re: /function\s+showToast\s*\(/g, home: [], plan: 'SH-D08 (`GMTUI.toast` بـgmt-core.js)' },
];
function files() {
  return execFileSync('git', ['-c', 'core.quotepath=off', 'ls-files', '-z', '*.js', '*.html'], { cwd: ROOT }).toString().split('\0').filter(f => f && !SKIP.test(f));
}
function measure() {
  const out = {}, where = {}, sizes = [];
  METRICS.forEach(m => { out[m.key] = 0; where[m.key] = {}; });
  for (const f of files()) {
    let s; try { s = fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (_) { continue; }
    sizes.push({ f, lines: s.split('\n').length, kb: Math.round(Buffer.byteLength(s) / 1024) });
    for (const m of METRICS) {
      if (m.home.includes(f)) continue;
      const n = (s.match(m.re) || []).length;
      if (n) { out[m.key] += n; where[m.key][f] = n; }
    }
  }
  sizes.sort((a, b) => b.lines - a.lines);
  return { counts: out, where, sizes };
}
function doc(r, caps) {
  const top = r.sizes.slice(0, 25), tot = r.sizes.reduce((a, x) => a + x.lines, 0);
  let md = '# 📈 نمو الأدوات — ملفّ آلي (لا تعدّله باليد)\n\n';
  md += '> بيتولّد بـ`node tools/copy_caps.js --doc` (SH-D12 · seq A1439). الفحص: `tests/harness/t_copy_caps.js` — أيّ نسخة جديدة خارج المكوّن المشترك بتفشّله؛ ولمّا ينقص العدد نزّل السقف بـ`tests/harness/copy_caps.json` (السقف ما بيطلع).\n\n';
  md += '## 🧬 النسخ خارج المكوّن المشترك\n\n| المقياس | العدد الحالي | السقف | المكوّن/الخطّة | أكتر الملفّات |\n|---|---|---|---|---|\n';
  for (const m of METRICS) {
    const w = Object.entries(r.where[m.key]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([f, n]) => '`' + f + '` ' + n).join(' · ') || '—';
    md += `| ${m.label} | ${r.counts[m.key]} | ${caps[m.key] == null ? '—' : caps[m.key]} | ${m.plan} | ${w} |\n`;
  }
  md += `\n## 📏 أكبر ${top.length} ملفّ (من ${r.sizes.length} · مجموع ${tot.toLocaleString('en')} سطر)\n\n| الملفّ | أسطر | KB |\n|---|---|---|\n`;
  top.forEach(x => { md += `| \`${x.f}\` | ${x.lines.toLocaleString('en')} | ${x.kb} |\n`; });
  return md;
}
module.exports = { measure, METRICS, doc };
if (require.main === module) {
  const r = measure(), capsF = path.join(ROOT, 'tests/harness/copy_caps.json');
  const caps = fs.existsSync(capsF) ? JSON.parse(fs.readFileSync(capsF, 'utf8')) : {};
  if (process.argv.includes('--doc')) { fs.writeFileSync(path.join(ROOT, 'docs/نمو_الأدوات.md'), doc(r, caps)); console.log('docs/نمو_الأدوات.md ✓'); }
  else console.log(JSON.stringify(process.argv.includes('--json') ? r.counts : { counts: r.counts, where: r.where }, null, 1));
}
