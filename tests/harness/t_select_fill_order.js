// (INV-X14) ماسح ساكن مرشّح: ترتيب select.value/options + استدعاء async بلا await.
// لا يعدّل الصفحات ولا يفشل بسبب نتيجة الصفحات الحقيقية؛ يختبر نفسه على ٣ أمثلة خطر و٣ سليمة ثم يولّد تقرير Markdown.
'use strict';
const fs = require('fs');
const path = require('path');

function findFile(root, name, preferred) {
  const candidates = [
    preferred && path.join(root, preferred),
    path.join(root, name),
    path.join(root, 'files', name),
    path.join(root, 'reference', name),
    path.resolve(root, '..', 'reference', name)
  ].filter(Boolean);
  return candidates.find(p => fs.existsSync(p) && fs.statSync(p).isFile()) || null;
}
function lineNo(src, offset) { return src.slice(0, offset).split('\n').length; }
function cleanLine(s, max = 180) { return String(s || '').trim().replace(/\s+/g, ' ').slice(0, max); }
function allMatches(re, src) { const out = []; let m; while ((m = re.exec(src))) out.push(m); return out; }

function selectInventory(src) {
  const ids = new Set();
  for (const m of allMatches(/<select\b[^>]*\bid\s*=\s*["']([^"']+)["'][^>]*>/gi, src)) ids.add(m[1]);
  return ids;
}
function variableSelectMap(src, ids) {
  const map = new Map();
  const re = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:document\s*\.\s*)?getElementById\s*\(\s*["']([^"']+)["']\s*\)|\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*document\s*\.\s*querySelector\s*\(\s*["']#([^"']+)["']\s*\)/g;
  for (const m of allMatches(re, src)) {
    const variable = m[1] || m[3], id = m[2] || m[4];
    if (ids.has(id)) map.set(variable, id);
  }
  return map;
}
function scanSelectOrder(file, src) {
  const lines = src.split('\n'), ids = selectInventory(src), vars = variableSelectMap(src, ids), hits = [];
  const assignRe = /(?:document\s*\.\s*getElementById\s*\(\s*["']([^"']+)["']\s*\)|document\s*\.\s*querySelector\s*\(\s*["']#([^"']+)["']\s*\)|\b([A-Za-z_$][\w$]*)\s*)\.\s*value\s*=|\b([A-Za-z_$][\w$]*)\s*\[\s*["']value["']\s*\]\s*=/g;
  const writeRe = /\b([A-Za-z_$][\w$]*)\s*\.\s*(?:innerHTML|innerText|textContent)\s*=|\b([A-Za-z_$][\w$]*)\s*\.\s*(?:appendChild|replaceChildren|add|insertAdjacentHTML)\s*\(/g;
  const directWriteRe = /(?:document\s*\.\s*getElementById\s*\(\s*["']([^"']+)["']\s*\)|document\s*\.\s*querySelector\s*\(\s*["']#([^"']+)["']\s*\))\s*\.\s*(?:innerHTML|innerText|textContent)\s*=|(?:document\s*\.\s*getElementById\s*\(\s*["']([^"']+)["']\s*\)|document\s*\.\s*querySelector\s*\(\s*["']#([^"']+)["']\s*\))\s*\.\s*(?:appendChild|replaceChildren|add|insertAdjacentHTML)\s*\(/g;
  const recorded = new Set();
  for (let i = 0; i < lines.length; i++) {
    assignRe.lastIndex = 0; let m;
    while ((m = assignRe.exec(lines[i]))) {
      const id = m[1] || m[2] || vars.get(m[3] || m[4]);
      const variable = m[3] || m[4] || null;
      if (!id || !ids.has(id)) continue;
      let later = -1;
      // Only count a later option mutation on the same variable or the same explicit element id.
      for (let j = i + 1; j < Math.min(lines.length, i + 100); j++) {
        let sameTarget = false, w;
        writeRe.lastIndex = 0;
        while ((w = writeRe.exec(lines[j]))) if (variable && (w[1] === variable || w[2] === variable)) { sameTarget = true; break; }
        if (!sameTarget) {
          directWriteRe.lastIndex = 0;
          while ((w = directWriteRe.exec(lines[j]))) if ((w[1] || w[3]) === id || (w[2] || w[4]) === id) { sameTarget = true; break; }
        }
        if (!sameTarget) {
          const helper = /\b(?:fill|load|render|populate)[A-Za-z_$\w]*\s*\(([^)]*)\)/gi;
          let hm;
          while ((hm = helper.exec(lines[j]))) {
            const callName = hm[0].slice(0, hm[0].indexOf('(')).toLowerCase();
            const idToken = id.toLowerCase().replace(/[^a-z0-9]/g, '');
            const argText = hm[1];
            if ((variable && new RegExp('\\b' + variable.replace(/[$]/g, '\\$') + '\\b').test(argText)) || (idToken.length >= 3 && callName.replace(/[^a-z0-9]/g, '').includes(idToken))) { sameTarget = true; break; }
          }
        }
        if (sameTarget) { later = j; break; }
      }
      if (later >= 0) {
        const key = `${id}:${i + 1}:${later + 1}`;
        if (!recorded.has(key)) {
          recorded.add(key);
          hits.push({ file, line: i + 1, type: 'select.value قبل خيارات العنصر نفسه', code: cleanLine(lines[i]), detail: `تعديل خيارات العنصر نفسه لاحقاً قرب السطر ${later + 1}` });
        }
      }
    }
  }
  return hits;
}

function asyncNames(src) {
  const names = new Set();
  for (const m of allMatches(/\basync\s+function\s+([A-Za-z_$][\w$]*)\s*\(/g, src)) names.add(m[1]);
  for (const m of allMatches(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*async\s*(?:function\b|\()/g, src)) names.add(m[1]);
  return names;
}
function scriptOnlySource(src) {
  // Preserve newlines and offsets, but blank everything outside inline script bodies.
  const out = src.split('').map(c => (c === '\n' || c === '\r') ? c : ' ');
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
  let m;
  while ((m = re.exec(src))) {
    if (/\bsrc\s*=/.test(m[1])) continue;
    const bodyStart = m.index + m[0].indexOf('>') + 1;
    for (let i = 0; i < m[2].length; i++) if (m[2][i] === '\n' || m[2][i] === '\r') out[bodyStart + i] = m[2][i]; else out[bodyStart + i] = m[2][i];
  }
  // For standalone JavaScript fixtures / source files, there may be no script tags.
  if (!/<script\b/i.test(src)) return src;
  return out.join('');
}
function maskJsLiteralsAndComments(src) {
  const out = src.split('');
  let state = 'code', quote = '', escaped = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i], n = src[i + 1];
    if (state === 'code') {
      if (c === '/' && n === '/') { out[i] = out[i + 1] = ' '; i++; state = 'lineComment'; continue; }
      if (c === '/' && n === '*') { out[i] = out[i + 1] = ' '; i++; state = 'blockComment'; continue; }
      if (c === '"' || c === "'" || c === '`') { quote = c; state = 'string'; escaped = false; out[i] = ' '; }
      continue;
    }
    if (state === 'lineComment') { if (c === '\n') state = 'code'; else out[i] = ' '; continue; }
    if (state === 'blockComment') { if (c === '*' && n === '/') { out[i] = out[i + 1] = ' '; i++; state = 'code'; } else if (c !== '\n') out[i] = ' '; continue; }
    if (state === 'string') {
      if (c !== '\n' && c !== '\r') out[i] = ' ';
      if (escaped) { escaped = false; continue; }
      if (c === '\\') { escaped = true; continue; }
      if (c === quote) { state = 'code'; quote = ''; }
    }
  }
  return out.join('');
}
function scanAsyncCalls(file, src) {
  const analysisSrc = maskJsLiteralsAndComments(scriptOnlySource(src));
  const lines = analysisSrc.split('\n'), names = asyncNames(analysisSrc), hits = [];
  if (!names.size) return hits;
  names.forEach(name => {
    const re = new RegExp('\\b' + name.replace(/[$]/g, '\\$') + '\\s*\\(', 'g');
    for (const m of allMatches(re, analysisSrc)) {
      const ln = lineNo(analysisSrc, m.index), line = lines[ln - 1] || '';
      const lineStart = analysisSrc.lastIndexOf('\n', m.index) + 1;
      const before = line.slice(0, m.index - lineStart);
      const after = line.slice(m.index - lineStart);
      // Exclude declaration sites and callback references. Treat then/catch/finally as handled chains.
      if (/\basync\s+function\s*$/.test(before) || /\bfunction\s*$/.test(before)) continue;
      if (/\b(await|return|yield)\s*$/.test(before)) continue;
      if (/^\s*\.(?:then|catch|finally)\b/.test(after) || /\)\s*\.\s*(?:then|catch|finally)\s*\(/.test(after)) continue;
      if (/^\s*(?:\/\/|\*)/.test(line)) continue;
      // A stored promise is handled when the binding is awaited/returned or joined later.
      const binding = before.match(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*$/);
      if (binding) {
        const v = binding[1], rest = analysisSrc.slice(m.index + m[0].length);
        const escaped = v.replace(/[$]/g, '\\$');
        if (new RegExp('\\bawait\\s+' + escaped + '\\b').test(rest) ||
            new RegExp('\\breturn\\s+' + escaped + '\\b').test(rest) ||
            new RegExp('\\bPromise\\.(?:all|allSettled|race|any)\\s*\([^)]*\b' + escaped + '\\b').test(rest) ||
            new RegExp('\\b' + escaped + '\\s*\.\s*(?:then|catch|finally)\\s*\(').test(rest)) continue;
      }
      hits.push({ file, line: ln, type: `استدعاء ${name}() بلا await/then`, code: cleanLine(src.split('\n')[ln - 1]), detail: 'مرشّح يحتاج مراجعة سياق الاستدعاء' });
    }
  });
  return hits;
}

function scan(file, src) { return scanSelectOrder(file, src).concat(scanAsyncCalls(file, src)); }

const unsafeFixtures = [
  { name: 'select-before-fill-direct', src: '<select id="branch"></select>\nconst branch = document.getElementById("branch");\nbranch.value = wanted;\nawait fillBranchOptions(branch);' },
  { name: 'select-before-fill-id', src: '<select id="status"></select>\nasync function open(){\n document.getElementById("status").value = v;\n fillStatusOptions();\n}' },
  { name: 'select-before-append', src: '<select id="kind"></select>\nconst kind = document.querySelector("#kind");\nkind.value = selected;\nkind.appendChild(new Option("A","a"));' },
  { name: 'async-unawaited-function', src: 'async function fillBranches(){ return []; }\nfunction show(){ fillBranches(); }' },
  { name: 'async-unawaited-arrow', src: 'const loadOptions = async () => [];\nfunction openForm(){ loadOptions(); }' },
  { name: 'async-event-callback', src: 'async function refreshRows(){ return []; }\nbutton.onclick = () => refreshRows();' }
];
const safeFixtures = [
  { name: 'fill-before-select', src: '<select id="branch"></select>\nconst branch=document.getElementById("branch");\nawait fillBranchOptions(branch);\nbranch.value = wanted;' },
  { name: 'static-options-before-select', src: '<select id="kind"><option value="a">A</option></select>\nconst kind=document.getElementById("kind");\nkind.value = "a";' },
  { name: 'not-a-select', src: '<input id="qty">\nconst qty=document.getElementById("qty");\nqty.value = 3;' },
  { name: 'async-awaited', src: 'async function fill(){ return []; }\nasync function open(){ await fill(); }' },
  { name: 'async-returned', src: 'async function load(){ return []; }\nfunction open(){ return load(); }' },
  { name: 'async-then', src: 'async function refresh(){ return []; }\nfunction open(){ refresh().then(done); }' }
];
function fixtureCheck() {
  const bad = unsafeFixtures.filter(x => scan(x.name, x.src).length > 0);
  const safe = safeFixtures.filter(x => scan(x.name, x.src).length === 0);
  return { bad: bad.length, safe: safe.length, badNames: bad.map(x => x.name), safeNames: safe.map(x => x.name) };
}

function markdownTable(items) {
  if (!items.length) return '| — | — | — | — |\n|---|---:|---|---|\n| لم يرصد الكاشف مرشّحات ضمن النمط المحدد | — | — | — |';
  return '| الملف | السطر | النمط المرصود | السطر المختصر |\n|---|---:|---|---|\n' + items.map(x => `| \`${x.file}\` | ${x.line} | ${x.type.replace(/\|/g, '\\|')} (${x.detail}) | \`${x.code.replace(/\|/g, '\\|')}\` |`).join('\n');
}
function main() {
  const root = process.cwd();
  const pageNames = ['inventory.html', 'pos.html', 'purchase.html', 'orders.html', 'admin_pos.html'];
  const results = [], missing = [];
  for (const name of pageNames) {
    const file = findFile(root, name);
    if (!file) { missing.push(name); continue; }
    const rel = path.relative(root, file).replace(/\\/g, '/');
    results.push(...scan(rel, fs.readFileSync(file, 'utf8')));
  }
  results.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.type.localeCompare(b.type));
  const fixtures = fixtureCheck();
  if (fixtures.bad < 3 || fixtures.safe < 3) throw new Error(`Fixture failure: unsafe=${fixtures.bad}, safe=${fixtures.safe}`);
  const report = [
    '# تقرير ترتيب ملء القوائم — INV-X14',
    '',
    `تاريخ التوليد: ${new Date().toISOString()}`,
    '',
    `الصفحات المفحوصة: ${pageNames.length - missing.length}/${pageNames.length} · المرشّحات: ${results.length} · أمثلة خطر التقطها الكاشف: ${fixtures.bad}/6 · أمثلة سليمة تجاهلها: ${fixtures.safe}/6.`,
    '',
    '## المرشّحات النصّية',
    '',
    markdownTable(results),
    '',
    '## الملفات غير المتاحة',
    '',
    missing.length ? missing.map(x => `- ${x}`).join('\n') : '- لا يوجد.',
    '',
    '## حدود الكاشف',
    '',
    '- هذا فحص ساكن بالنص والتعبيرات النمطية؛ لا يبني شجرة AST ولا يثبت وجود عطل وقت التشغيل.',
    '- وجود `.value=` قبل ملء لاحق أو استدعاء async بلا `await` يظهر كمرشّح للمراجعة، لا كحكم فشل.',
    '- قد يفوّت الكاشف ملء القوائم عبر دوالّ غير مسمّاة `fill/load/render`، وقد يعطي مرشّحات زائدة عند تداخل الدوالّ أو تغيير الخيارات من ملف خارجي.',
    '- لم تُعدّل أيّ صفحة من الصفحات الخمس؛ المخرجات تقرير فقط.',
    ''
  ].join('\n');
  const out = path.join(require('os').tmpdir(), 'gmt_select_fill_order.md');   /* التقرير مؤقّت — الاختبار ما بيكتب بالمستودع */
  fs.writeFileSync(out, report, 'utf8');
  console.log(`X14 REPORT: ${out}`);
  console.log(`SCANNED ${pageNames.length - missing.length}/${pageNames.length} · CANDIDATES ${results.length} · FIXTURES unsafe ${fixtures.bad}/6 safe ${fixtures.safe}/6`);
  if (missing.length) console.log('MISSING: ' + missing.join(', '));
  console.log('PASS — هذا الاختبار لا يحكم على الصفحات الحقيقية بالفشل.');
}

module.exports = { scan, fixtureCheck, main };
if (require.main === module) main();
