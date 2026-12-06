// (SH-F13 · seq A1381 · س1134 «لازم يخلصوا» · B1069/B1085 «ميزة موجودة ورجعت مرّة تانية بغير شكل») — زرّ كان بنشر سابق وغاب ⇐ فشل
//  اللقطة: tests/harness/btn_snapshot.json (كلّ صفحة داخليّة ⇐ أزرارها) · اللي انشال عن قصد ⇐ سطر بـbtn_removed.json بسببه ورقم طلب المالك
//  ① الحالي مقابل اللقطة: ولا زرّ غاب بلا سبب ② مضادّ: نشيل زرّ بنسخة مؤقّتة ⇐ لازم ينمسك ③ صفحة كاملة بتروح ⇐ بتنمسك ④ كلّ سطر بالسجلّ إله سبب ورقم
//  حدّث اللقطة بعد ما تضيف أزرار: node tools/btn_snapshot.js --update
const fs = require('fs'), os = require('os'), path = require('path');
const B = require('../../tools/btn_snapshot.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const snap = B.load(B.SNAP, null), ledger = B.load(B.LEDGER, null);
ok(snap && Object.keys(snap).length > 30, 'اللقطة موجودة: ' + (snap ? Object.keys(snap).length : 0) + ' صفحة');
const now = B.current();
const d = B.diff(snap, now, ledger);
ok(!d.gone.length, '① ولا زرّ غاب عن النشر السابق بلا سبب مكتوب: ' + JSON.stringify(d.gone.slice(0, 6)) + (d.gone.length ? ' ⇐ رجّعه، أو سطر بـbtn_removed.json {page,label,why,seq}' : ''));
if (d.added.length) console.log('  ℹ️ أزرار جديدة ما بالّلقطة (' + d.added.length + ') ⇐ node tools/btn_snapshot.js --update');
/* ② + ③ مضادّ على نسخة مؤقّتة */
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'btn-'));
const pages = Object.keys(snap).filter(p => fs.existsSync(path.join(__dirname, '../..', p)));
pages.forEach(p => fs.copyFileSync(path.join(__dirname, '../..', p), path.join(tmp, p)));
const victim = 'quote.html', lbl = (snap[victim] || [])[0];
const src = fs.readFileSync(path.join(tmp, victim), 'utf8');
const idx = src.indexOf(lbl); fs.writeFileSync(path.join(tmp, victim), idx >= 0 ? src.split(lbl).join('') : src);
const gonePage = pages.find(p => p !== victim && p !== 'pos.html'); fs.unlinkSync(path.join(tmp, gonePage));
const d2 = B.diff(snap, B.current(tmp), ledger);
ok(idx >= 0 && d2.gone.some(g => g.page === victim && g.label === lbl), '② مضادّ: شلنا «' + lbl + '» من ' + victim + ' ⇐ انمسك');
ok(d2.gone.some(g => g.page === gonePage && g.pageGone), '③ مضادّ: صفحة كاملة راحت (' + gonePage + ') ⇐ انمسكت');
fs.rmSync(tmp, { recursive: true, force: true });
ok(Array.isArray(ledger) && ledger.every(r => r.page && r.label && String(r.why || '').length > 5 && r.seq), '④ كلّ زرّ مشال عن قصد إله سبب ورقم طلب: ' + (ledger || []).length);
/* ⑤ فهرس بحث الأزرار (🔎 بكلّ صفحة) محدّث — كان واقف من b93 والأزرار الجديدة ما كانت تطلع بالبحث */
{ const cp = require('child_process'); const fresh = JSON.parse(cp.execFileSync('python3', [path.join(__dirname, '../../tools/gen_btn_index.py'), '--json'], { encoding: 'utf8', maxBuffer: 64 << 20 }));
  const js = fs.readFileSync(path.join(__dirname, '../../gmt-btnindex.js'), 'utf8'); const m = js.match(/GMT_BTN_INDEX = (\[[\s\S]*\]);/);
  const have = m ? JSON.parse(m[1]) : [];
  ok(JSON.stringify(have) === JSON.stringify(fresh), '⑤ فهرس البحث gmt-btnindex.js محدّث (' + have.length + ' / ' + fresh.length + ') — إذا لأ: python3 tools/gen_btn_index.py'); }
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
