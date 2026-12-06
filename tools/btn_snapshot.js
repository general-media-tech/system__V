#!/usr/bin/env node
// (SH-F13 · seq A1381) «ميزة كانت بنشر سابق وغابت» — لقطة أزرار كلّ صفحة + سجلّ الأزرار المشالة عن قصد
//  node tools/btn_snapshot.js          ⇐ يقارن الحالي باللقطة ويطبع اللي غاب/انضاف (ما بيكتب شي)
//  node tools/btn_snapshot.js --update ⇐ يحدّث اللقطة — بيرفض إذا في زرّ غاب وما إله سطر بـtests/harness/btn_removed.json (السبب + seq)
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..');
const SNAP = path.join(ROOT, 'tests/harness/btn_snapshot.json'), LEDGER = path.join(ROOT, 'tests/harness/btn_removed.json');
function current(root) {
  const out = cp.execFileSync('python3', [path.join(ROOT, 'tools/gen_btn_index.py'), '--json'].concat(root ? ['--root', root] : []), { encoding: 'utf8', maxBuffer: 64 << 20 });
  const by = {}; JSON.parse(out).forEach(([p, l]) => { (by[p] = by[p] || new Set()).add(l); });
  const o = {}; Object.keys(by).sort().forEach(p => { o[p] = [...by[p]].sort(); }); return o;
}
const load = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (_) { return d; } };
function diff(snap, now, ledger) {
  const ok = new Set((ledger || []).map(r => r.page + '\u0001' + r.label)), pageOk = new Set((ledger || []).filter(r => r.label === '*').map(r => r.page));
  const gone = [], added = [];
  for (const p of Object.keys(snap)) {
    const have = new Set(now[p] || []);
    for (const l of snap[p]) if (!have.has(l) && !ok.has(p + '\u0001' + l) && !pageOk.has(p)) gone.push({ page: p, label: l, pageGone: !now[p] });
  }
  for (const p of Object.keys(now)) { const was = new Set(snap[p] || []); for (const l of now[p]) if (!was.has(l)) added.push({ page: p, label: l }); }
  return { gone, added };
}
module.exports = { current, diff, load, SNAP, LEDGER };
if (require.main === module) {
  const now = current(), snap = load(SNAP, null), ledger = load(LEDGER, []);
  if (!snap) { fs.writeFileSync(SNAP, JSON.stringify(now, null, 0).replace(/\],"/g, '],\n"') + '\n'); console.log('أوّل لقطة:', Object.keys(now).length, 'صفحة'); process.exit(0); }
  const { gone, added } = diff(snap, now, ledger);
  gone.forEach(g => console.log('✘ غاب:', g.page, '·', g.label, g.pageGone ? '(الصفحة كلّها راحت)' : ''));
  console.log('غاب بلا سبب:', gone.length, '· انضاف:', added.length);
  if (process.argv.includes('--update')) {
    if (gone.length) { console.log('⛔ ما تحدّثت اللقطة: سجّل كلّ زرّ غاب بـtests/harness/btn_removed.json {page,label,why,seq} — أو رجّعه'); process.exit(1); }
    fs.writeFileSync(SNAP, JSON.stringify(now, null, 0).replace(/\],"/g, '],\n"') + '\n'); console.log('✅ اللقطة تحدّثت');
  }
  process.exit(gone.length ? 1 : 0);
}
