#!/usr/bin/env node
/* (SH-D04 · تصحيح 19 ك1) بوّابة القبول «بلا متصفّح» لحزمة ترحيل النوافذ إلى GMTModal — تُشغَّل من داخل الحزمة وحدها
   (Node ≥ 18 · بلا Playwright · بلا git · بلا شبكة). بتتحقّق بدل ما يتحقّق الاختبار الحيّ الغير قابل للتشغيل بالحزمة.

   الاستعمال (من جذر الحزمة، حيث files/ و reference/):
     node reference/tools/pkg_gate.js --selftest            # قبل ما تبدأ: الجدول مطابق للملفّات الأصليّة؟ (لازم SELFTEST OK)
     node reference/tools/pkg_gate.js --tickets SH-D04i,SH-D04j     # بعد تنفيذ هالمهامّ
     node reference/tools/pkg_gate.js --all                  # بعد تنفيذ كلّ المهامّ
     node reference/tools/pkg_gate.js --report --all         # يطبع جدول REPORT.md جاهز (كلّ موقع: مؤهَّل/مستثنى + السبب + الحالة)
   خيارات: --pkg <مجلّد الحزمة> (الافتراضي: المجلّد الحالي) · --root <مجلّد> (وضع المستودع: الملفّات بجذره بدل files/ والجدول بـdocs/studies/)

   ما بيفحص: (١) صياغة JS/HTML (٢) لكلّ سطر-إنشاء-نافذة: العدد بعد = قبل − اللي رحّلته (يعني المستثناة ما انلمست حرفياً)
   (٣) عدّاد copy_caps للملفّ (نفس نمط tools/copy_caps.js) نقص بعدد المرحَّل بالضبط (٤) GMTModal.open( موجود بعدد ≥ المرحَّل وكلّ استدعاء فيه bare
   (٥) كلّ id قديم لنافذة مرحَّلة ما زال مكتوباً بالملفّ (٦) ما في ملفّ خارج المسموح (manifest.json) ولا ملفّ محميّ.
   اختبارات المتصفّح (t_modal_contract وغيرها) = تشغّلها جلسة Claude Code بعد التسليم — مو جزء من هالبوّابة. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const args = process.argv.slice(2), has = (k) => args.includes(k), val = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const PKG = path.resolve(val('--pkg') || '.'), ROOTMODE = !!val('--root');
const BASEDIR = ROOTMODE ? path.resolve(val('--root')) : path.join(PKG, 'files');
const SITESF = ROOTMODE ? path.join(BASEDIR, 'docs/studies/SH-D04_sites.json') : path.join(PKG, 'reference/docs/studies/SH-D04_sites.json');
if (!fs.existsSync(SITESF)) { console.error('✘ ما لقيت جدول المواقع: ' + SITESF); process.exit(2); }
const S = JSON.parse(fs.readFileSync(SITESF, 'utf8'));
const RX = new RegExp(S.modal_rx, 'g');
const PROTECTED = ['sw.js', 'gmt-core.js', 'gmt-config.js'];
let fails = 0, pass = 0;
const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
const read = (f) => { const p = path.join(BASEDIR, f); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null; };
const lines = (t) => t.split('\n').map((s) => s.trim());
function syntax(f, t) {
  const bad = [];
  if (f.endsWith('.js')) { try { new vm.Script(t, { filename: f }); } catch (e) { bad.push(e.message.slice(0, 100)); } return bad; }
  const re = /<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi; let m;
  while ((m = re.exec(t))) {
    if (/type=["'](?!text\/javascript|module)/i.test(m[1] || '')) continue;
    const off = t.slice(0, m.index + m[0].indexOf('>') + 1).split('\n').length - 1;
    try { new vm.Script(m[2], { filename: f, lineOffset: off }); } catch (e) { bad.push(e.message.slice(0, 100)); }
  }
  return bad;
}
const selected = (has('--all') || has('--selftest') || has('--report')) && !val('--tickets') ? Object.keys(S.tickets).filter((k) => !S.tickets[k].cancelled) : (val('--tickets') || '').split(',').map((s) => s.trim()).filter(Boolean);
if (!selected.length) { console.error('حدّد --tickets SH-D04i,... أو --all أو --selftest'); process.exit(2); }
selected.forEach((t) => { if (!S.tickets[t]) { console.error('✘ مهمّة مجهولة: ' + t); process.exit(2); } });

/* العدد المتوقّع للترحيل لكلّ ملفّ/سطر حسب المهامّ المختارة */
const want = {};   /* file -> {total, anchors:{text:n}, ids:[]} */
selected.forEach((t) => S.tickets[t].sites.forEach((s) => {
  if (s.decision !== 'migrate') return;
  const w = (want[s.file] = want[s.file] || { total: 0, anchors: {}, ids: [] });
  w.total++; w.anchors[s.anchor] = (w.anchors[s.anchor] || 0) + 1;
  if (s.id && s.id !== '—') w.ids.push(s.id);
}));
const allFiles = [...new Set(selected.flatMap((t) => S.tickets[t].sites.map((s) => s.file)))];

if (has('--selftest')) {
  console.log('SELFTEST — الجدول مقابل الملفّات الأصليّة (' + S.baseline + ' · ' + S.version + ')');
  Object.keys(S.files).forEach((f) => {
    const t = read(f); if (t == null) { if (!ROOTMODE) { console.log('  ℹ ' + f + ' ⇐ مو بـfiles/ (مو ضمن نطاق مهمّاتك) — تجاوز'); return; } ok(false, f + ' ⇐ مفقود'); return; }
    const F = S.files[f], L = lines(t);
    const n = (t.match(RX) || []).length;
    const anchorsOk = F.anchors.every((a) => L.filter((x) => x === a.text).length === a.base);
    ok(n === F.base_count && anchorsOk && t.split('GMTModal.open(').length - 1 === F.gmtmodal_base, f + ' ⇐ عدّاد النوافذ ' + n + ' (المتوقّع ' + F.base_count + ') · الأسطر المرجعيّة ' + (anchorsOk ? 'مطابقة' : 'مختلفة'));
  });
  console.log(fails ? '\nSELFTEST FAIL ' + fails + ' — الملفّات اللي بين إيديك مو نفس الأساس ' + S.baseline + ': لا تبدأ، بلّغ.' : '\nSELFTEST OK (' + pass + ' ملفّ)'); process.exit(fails ? 1 : 0);
}
if (has('--report')) {
  console.log('| المهمّة | الملفّ:السطر (الأساس) | الدالّة/الموضع | id | القرار | السبب | الحالة بالملفّ الحالي |\n|---|---|---|---|---|---|---|');
  selected.forEach((t) => S.tickets[t].sites.forEach((s) => {
    const tx = read(s.file), L = tx ? lines(tx) : [], still = L.filter((x) => x === s.anchor).length > 0;
    console.log('| ' + [t, '`' + s.file + ':' + s.line + '`' + (s.plan_line ? ' (الخطّة قالت ' + s.plan_line + ')' : ''), s.fn, s.id, s.decision === 'migrate' ? 'ترحيل' : 'مستثنى ' + s.cat, s.reason || '—',
      s.decision === 'migrate' ? (still ? 'لسّا قديم (احتمال ما اترحّل)' : 'ترحّل') : (still ? 'سليم (ما انلمس)' : '⚠️ اتغيّر!')].join(' | ') + ' |');
  })); process.exit(0);
}

console.log('GATE — ' + selected.join(' · ') + ' (الأساس ' + S.baseline + ')');
allFiles.forEach((f) => {
  const t = read(f), F = S.files[f], W = want[f] || { total: 0, anchors: {}, ids: [] };
  if (t == null && !W.total) { console.log('  ℹ ' + f + ' ⇐ كلّ مواقعه مستثناة بهالمهامّ — مو موجود بـfiles/ (طبيعي، لا تضفه)'); return; }
  if (t == null) { ok(false, f + ' ⇐ مفقود من files/'); return; }
  const L = lines(t), bad = syntax(f, t);
  ok(!bad.length, f + ' ⇐ الصياغة سليمة' + (bad.length ? ': ' + bad[0] : ''));
  if (!W.total) { /* ملفّ كلّ مواقعه مستثناة بهالمهامّ: لازم ما ينلمس */
    const unchanged = F.anchors.every((a) => L.filter((x) => x === a.text).length === a.base) && (t.match(RX) || []).length === F.base_count;
    ok(unchanged, f + ' ⇐ ما فيه ترحيل بهالمهامّ — لازم ما ينلمس (' + (unchanged ? 'سليم' : 'اتغيّر!') + ')'); return;
  }
  const bads = F.anchors.filter((a) => L.filter((x) => x === a.text).length !== a.base - (W.anchors[a.text] || 0));
  ok(!bads.length, f + ' ⇐ أسطر الإنشاء: المرحَّل ' + W.total + ' والمستثنى/غير المختار ما انلمس' + (bads.length ? ' — مخالف: «' + bads[0].text.slice(0, 70) + '…» (المتوقّع ' + (bads[0].base - (W.anchors[bads[0].text] || 0)) + ' · الفعلي ' + L.filter((x) => x === bads[0].text).length + ')' : ''));
  /* copy_caps الكلّي بالملفّ = قبل − المرحَّل (بكلّ المهامّ المختارة بهالملفّ) */
  const n = (t.match(RX) || []).length;
  ok(n === F.base_count - W.total, f + ' ⇐ عدّاد copy_caps ' + F.base_count + ' → ' + n + ' (المتوقّع ' + (F.base_count - W.total) + ')');
  const calls = t.split('GMTModal.open(').length - 1;
  ok(calls >= F.gmtmodal_base + W.total, f + ' ⇐ استدعاءات GMTModal.open( = ' + calls + ' (الأدنى ' + (F.gmtmodal_base + W.total) + ')');
  const noBare = []; let i = -1; while ((i = t.indexOf('GMTModal.open(', i + 1)) >= 0) { if (!/bare\s*:\s*true/.test(t.slice(i, i + 400))) noBare.push(t.slice(0, i).split('\n').length); }
  ok(!noBare.length, f + ' ⇐ كلّ استدعاء بـbare:true' + (noBare.length ? ' — ناقص بالسطور ' + noBare.join(',') : ''));
  const lostIds = W.ids.filter((id) => t.indexOf(id) < 0);
  ok(!lostIds.length, f + ' ⇐ كلّ id قديم باقي' + (lostIds.length ? ' — ضاع: ' + lostIds.join(' · ') : ''));
});
/* ملفّات خارج المسموح */
if (!ROOTMODE) {
  let man = null; try { man = JSON.parse(fs.readFileSync(path.join(PKG, 'manifest.json'), 'utf8')); } catch (_) {}
  const walk = (d, p) => fs.readdirSync(path.join(d, p), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(d, path.join(p, e.name)) : [path.join(p, e.name).split(path.sep).join('/')]);
  const present = walk(BASEDIR, '');
  const allowed = man ? man.allowed_files || [] : null;
  const extra = allowed ? present.filter((f) => allowed.indexOf(f) < 0) : [];
  ok(!extra.length, 'ملفّات خارج المسموح بـfiles/: ' + (extra.length ? extra.join(' · ') : 'لا شيء'));
  const prot = present.filter((f) => PROTECTED.indexOf(f) >= 0);
  ok(!prot.length, 'ملفّات محميّة بـfiles/: ' + (prot.length ? prot.join(' · ') : 'لا شيء'));
}
console.log(fails ? '\nGATE FAIL ' + fails + ' / ' + (pass + fails) : '\nGATE OK (' + pass + ')');
process.exit(fails ? 1 : 0);
