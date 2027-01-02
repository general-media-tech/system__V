#!/usr/bin/env node
/* tools/old/build.js — (SH-F67 · المالك seq 2660/2677/2683 «نسخة أصغر لموظّفين نقطة البيع … بحيث ما نخسر ولا ميزة») نقطة البيع لآيباد 2 · 3 · 4
   نفس كود نقطة البيع بالحرف، محوّل للغة قديمة (ES5) — ما في نسخة تانية من منطق البيع، ولا سطر بينكتب بالإيد.
     pos.html ⇒ old/pos.html · gmt-*.js ⇒ old/gmt-*.js · الستايل: بدائل grid/gap/inset · شيم النواقص: tools/old/shim.js
   التشغيل: node tools/old/build.js   (بيشتغل لحاله مع كلّ نشر من scripts/release.py · المكتبات بـ~/.cache/gmt-old، مو بالمستودع)
   --check ⇒ بيفحص إنّ المولّد مطابق للمصدر بلا ما يكتب. */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const OUTDIR = process.env.GMT_OLD_OUT, ROOT = process.env.GMT_ROOT || path.join(__dirname, '..', '..'), LIBS = process.env.GMT_OLD_LIBS || path.join(os.homedir(), '.cache', 'gmt-old'), CHECK = process.argv.includes('--check');
const PK = ['typescript@5.9.3', 'acorn@8.19.2', 'regexpu-core@6.6.0', 'core-js-bundle@3.52.0'];
if (!fs.existsSync(path.join(LIBS, 'node_modules', 'regexpu-core'))) { fs.mkdirSync(LIBS, { recursive: true }); cp.execFileSync('npm', ['i', '--silent', '--no-audit', '--no-fund', '--prefix', LIBS].concat(PK), { stdio: ['ignore', 'ignore', 'inherit'], timeout: 120000 }); }
const need = n => require(path.join(LIBS, 'node_modules', n)), ts = need('typescript'), acorn = need('acorn'), rx = need('regexpu-core');
/* ملفّات ما إلها شغل عند موظّف الفرع أو الجهاز القديم ما بيقدر عليها (كاميرا حيّة · تعرّف بالصورة) ⇒ ما بتنزل. باقي الملفّات كلّها بتنزل */
const SKIP = ['gmt-whatsnew.js', 'gmt-intro.js', 'gmt-pwa.js', 'gmt-perms.js', 'gmt-push.js', 'gmt-mic.js', 'gmt-lens.js', 'lib/zxing.min.js', 'gmt-adminscan.js', 'gmt-guide-updates.js', 'gmt-brain-load.js', 'gmt-selfcheck.js', 'gmt-warmup.js', 'gmt-image-guard.js', 'gmt-updater.js'];
const LAZY = ['gmt-scanner-setup.js', 'gmt-blind.js', 'gmt-serial-stock.js', 'gmt-scanrecv.js', 'pos-scantools.js', 'gmt-custody.js', 'gmt-btnguide.js', 'gmt-guidephoto.js', 'gmt-invsearch.js', 'gmt-scancard.js', 'gmt-basketbar.js', 'gmt-invraise.js', 'gmt-talk.js', 'gmt-pin.js'];

/* ── الستايل ── */
const cols = v => { v = v.replace(/!important/, '').trim(); let m; if ((m = /^repeat\(\s*(\d+)\s*,/.exec(v))) return { n: +m[1] }; if ((m = /^repeat\(\s*auto-fi(?:ll|t)\s*,\s*minmax\(\s*(?:min\([^)]*?,\s*)?(\d+)px/.exec(v))) return { min: +m[1] }; const L = v.replace(/minmax\([^)]*\)/g, 'M').split(/\s+/).filter(Boolean); return L.every(x => /^(1fr|M|auto)$/.test(x)) && L.length > 1 ? { n: L.length } : { row: L }; };
function decls(d) {   /* بديل قبل الأصلي: المتصفّح القديم بياخد البديل، والأصلي بينتجاهل */
  return d.replace(/(^|[;{\s"'])inset\s*:\s*([^;}"']+)/g, (m, p, v) => { const i = /!important/.test(v) ? '!important' : '', a = v.replace('!important', '').trim().split(/\s+/); return a.length > 4 ? m : p + 'top:' + a[0] + i + ';right:' + (a[1] || a[0]) + i + ';bottom:' + (a[2] || a[0]) + i + ';left:' + (a[3] || a[1] || a[0]) + i; })
    .replace(/(^|[;{\s"'])(margin|padding)-inline-(start|end)\s*:\s*([^;}"']+)/g, '$1-webkit-$2-$3:$4;$2-inline-$3:$4')
    .replace(/(^|[;{\s"'])(margin|padding)-inline\s*:\s*([^;}"']+)/g, (m, p, k, v) => { const a = v.replace('!important', '').trim().split(/\s+/); return p + k + '-right:' + a[0] + ';' + k + '-left:' + (a[1] || a[0]); })
    .replace(/(^|[;{\s"'])inset-inline-(start|end)\s*:\s*([^;}"']+)/g, (m, p, k, v) => p + (k === 'start' ? 'right' : 'left') + ':' + v)
    .replace(/(^|[;{\s"'])(width|max-width|height|max-height|min-width|min-height)\s*:\s*(min|max)\(([^;}"']*)\)/g, (m, p, k, f, a) => { const L = a.split(/,(?![^(]*\))/).map(x => x.trim()), fix = L.filter(x => !/%|v[wh]|calc|env|var/.test(x))[0], fl = L.filter(x => /%|v[wh]/.test(x))[0]; if (!fix || !fl || /calc|env/.test(a)) return p + k + ':' + (fix || fl || 'auto') + ';' + m.slice(p.length); return p + k + ':' + fl + ';' + (/^max-/.test(k) || /^min-/.test(k) ? '' : (f === 'min' ? 'max-' : 'min-') + k + ':' + fix + ';'); })
    .replace(/(^|[;{\s"'])padding-(bottom|top)\s*:\s*(?:max|calc)\(([^;}"']*env\([^;}"']*)\)/g, (m, p, k, a) => p + 'padding-' + k + ':' + ((/(\d+px)/.exec(a) || [])[1] || '10px') + ';' + m.slice(p.length));
}
function css(t) {
  t = decls(t.replace(/\/\*[\s\S]*?\*\//g, ''));
  return t.replace(/([^{}]+)\{([^{}]*)\}/g, (m, sel, d) => {
    if (/@(font-face|page|keyframes)/.test(sel) || /^\s*(\d+%|from|to)/.test(sel)) return m;
    const g = /(?:^|;)\s*(?:grid-)?gap\s*:\s*([^;]+)/.exec(d), S = sel.split(',').map(s => s.trim()).filter(Boolean), imp = /display\s*:\s*(?:inline-)?(grid|flex)\s*!important/.test(d) ? '!important' : ''; let out = m;
    if (/display\s*:\s*(inline-)?grid/.test(d)) {
      const c = /grid-template-columns\s*:\s*([^;]+)/.exec(d), k = c ? cols(c[1]) : { n: 1 }, gp = g ? g[1].replace('!important', '').trim().split(/\s+/) : ['0px'], gx = gp[1] || gp[0], kid = S.map(s => s + '>*').join(',');
      const cw = k.n ? 'box-sizing:border-box;-webkit-flex:0 0 auto;flex:0 0 auto;width:calc(' + (100 / k.n).toFixed(3) + '% - ' + gx + ')' : k.min ? 'box-sizing:border-box;-webkit-flex:1 1 ' + k.min + 'px;flex:1 1 ' + k.min + 'px' : '-webkit-flex:0 1 auto;flex:0 1 auto';
      out = m.replace(/display\s*:\s*grid/, 'display:-webkit-flex;display:flex;-webkit-flex-wrap:' + (k.row ? 'nowrap' : 'wrap') + ';flex-wrap:' + (k.row ? 'nowrap' : 'wrap') + ';display:grid').replace(/(^|[;{\s])gap\s*:/, '$1grid-gap:' + gp.join(' ') + ';gap:') + '\n@supports not (display:grid){' + kid + '{' + cw + ';margin:calc(' + gp[0] + ' / 2) calc(' + gx + ' / 2)}' + (k.row ? k.row.map((w, i) => /fr/.test(w) ? S.map(s => s + '>*:nth-child(' + (i + 1) + ')').join(',') + '{-webkit-flex:1 1 0px;flex:1 1 0px;min-width:0}' : /px/.test(w) ? S.map(s => s + '>*:nth-child(' + (i + 1) + ')').join(',') + '{-webkit-flex:0 0 ' + w + ';flex:0 0 ' + w + '}' : '').join('') : '') + '}';
    } else if (/grid-template-columns/.test(d) && !/display/.test(d)) { const k = cols(/grid-template-columns\s*:\s*([^;]+)/.exec(d)[1]); if (k.n || k.min) out += '\n@supports not (display:grid){' + S.map(s => s + '>*').join(',') + '{' + (k.n ? 'width:calc(' + (100 / k.n).toFixed(3) + '% - 10px)' : '-webkit-flex:1 1 ' + k.min + 'px;flex:1 1 ' + k.min + 'px') + '}}'; }
    else if (g && !/^\s*0/.test(g[1])) { const gp = g[1].replace('!important', '').trim().split(/\s+/), x = gp[1] || gp[0], col = /flex-direction\s*:\s*column/.test(d), wr = /flex-wrap\s*:\s*wrap/.test(d); if (!/var|calc/.test(gp[0])) out = m + '\n' + (wr ? S.map(s => s + '>*').join(',') + '{margin:calc(' + gp[0] + ' / 2) calc(' + x + ' / 2)}' : S.map(s => s + '>*+*').join(',') + '{' + (col ? 'margin-top:' + gp[0] : 'margin-right:' + x) + '}'); }
    return out;
  });
}

/* ── الكود ── */
const OPT = { compilerOptions: { target: 1, downlevelIteration: true, allowJs: true, noEmitHelpers: true, removeComments: true } };
const SRC = f => 'old/' + f.replace('/', '-');
const isMine = f => fs.existsSync(path.join(ROOT, f)) && !SKIP.includes(f);
function regexes(code) {   /* /…/u ما بينفهم ⇒ نفس المعنى بلا u */
  const sf = ts.createSourceFile('x.js', code, 99, true, 1), E = [];
  (function w(n) { if (n.kind === ts.SyntaxKind.RegularExpressionLiteral) { const t = n.getText(sf), i = t.lastIndexOf('/'), fl = t.slice(i + 1); if (/[us]/.test(fl) || /\(\?<[A-Za-z]/.test(t)) E.push([n.getStart(sf), n.getEnd(), '/' + rx(t.slice(1, i), fl, { unicodeFlag: 'transform', unicodePropertyEscapes: 'transform', dotAllFlag: 'transform', namedGroups: 'transform' }) + '/' + fl.replace(/[us]/g, '')]); }
    ts.forEachChild(n, w); })(sf);
  E.reverse().forEach(e => { code = code.slice(0, e[0]) + e[2] + code.slice(e[1]); }); return code;
}
/* دالّة async فيها `var x` بنفس اسم البارامتر: التحويل بيعمل متغيّر جديد فاضي بدل البارامتر (هيك ضاع جسم طلب المخزون) ⇒ منسمّي البارامتر اسم تاني ومنعرّف x منه. */
function shadow(name, code) {
  const K = ts.SyntaxKind, sf = ts.createSourceFile('x.js', code, 99, true, 1), E = [], fn = n => ts.isFunctionLike(n);
  const has = (n, t) => { let r = false; (function w(x) { if (r || fn(x)) return; if (x.kind === K.VariableDeclarationList && !(x.flags & 3) && x.declarations.some(d => d.name.kind === K.Identifier && d.name.text === t)) { r = true; return; } ts.forEachChild(x, w); })(n.body); return r; };
  (function w(n) {
    if (fn(n) && n.body && (n.asteriskToken || (n.modifiers || []).some(m => m.kind === K.AsyncKeyword))) {
      const P = n.parameters.filter(p => p.name.kind === K.Identifier && n.body.kind === K.Block && has(n, p.name.text));
      P.forEach(p => E.push([p.name.getStart(sf), p.name.getEnd(), p.name.text + '__p'])); if (P.length) E.push([n.body.getStart(sf) + 1, n.body.getStart(sf) + 1, 'var ' + P.map(p => p.name.text + ' = ' + p.name.text + '__p').join(', ') + ';']);
    }
    ts.forEachChild(n, w);
  })(sf);
  E.sort((a, b) => b[0] - a[0]).forEach(e => { code = code.slice(0, e[0]) + e[2] + code.slice(e[1]); }); if (E.length) SHADOW.push(name + ':' + E.length); return code;
}
const SHADOW = [];
/* (seq 3281) سفاري ٩ بالوضع الصارم ما بيقبل `function x(){}` جوّا if/for/try (كان gmt-sound.js كلّه بيوقع) ⇒ منرفعها لأوّل الكتلة: let x = function x(){} */
const strictBody = L => !!L && L.some(s => ts.isExpressionStatement(s) && ts.isStringLiteral(s.expression) && s.expression.text === 'use strict');
function blockFns(code) {
  const K = ts.SyntaxKind; let guard = 0;
  for (;;) {   /* وحدة ورا وحدة من برّا لجوّا — الدالّة المرفوعة ممكن يكون جوّاتها غيرها */
    const sf = ts.createSourceFile('x.js', code, 99, true, 1); let hit = null;
    (function w(n, st) {
      if (hit) return;
      if (n === sf) st = strictBody(sf.statements); else if (ts.isFunctionLike(n) && n.body && n.body.statements) st = st || strictBody(n.body.statements);
      const own = (n.kind === K.Block && !ts.isFunctionLike(n.parent)) || n.kind === K.CaseClause || n.kind === K.DefaultClause;
      if (st && own) { const F = n.statements.filter(s => s.kind === K.FunctionDeclaration && s.name); if (F.length) { hit = [n, F]; return; } }
      ts.forEachChild(n, c => w(c, st));
    })(sf, false);
    if (!hit) return code; if (++guard > 400) throw new Error('blockFns ما خلصت');
    const at = hit[0].statements[0].getStart(sf), top = hit[1].map(f => 'let ' + f.name.text + ' = ' + code.slice(f.getStart(sf), f.getEnd()) + ';').join('\n');
    hit[1].slice().reverse().forEach(f => { code = code.slice(0, f.getStart(sf)) + ';' + code.slice(f.getEnd()); });
    code = code.slice(0, at) + top + '\n' + code.slice(at);
  }
}
/* new RegExp(NAME, 'gu') واسمها نصّ ثابت بنفس الملفّ (الأيقونات) ⇒ /…/gu ⇒ وبعدها regexes() بتشيل الـu */
function rxCtor(code) {
  return code.replace(/new RegExp\((\w+),\s*'([a-z]*u[a-z]*)'\)/g, (m, v, fl) => { const d = new RegExp('(?:var|let|const) ' + v + " = ('(?:[^'\\\\\\n]|\\\\.)*');").exec(code); return d ? '/' + new Function('return ' + d[1])().replace(/\//g, '\\/') + '/' + fl : m; });
}
/* x.style.display = … 'grid' … ⇒ __gmtDisp(x, …) — الجهاز القديم ما بيقبل grid بالإسناد وبيضلّ العنصر مخفي */
function gridSet(code) {
  const sf = ts.createSourceFile('x.js', code, 99, true, 1), E = [], K = ts.SyntaxKind;
  (function w(n) {
    if (n.kind === K.BinaryExpression && n.operatorToken.kind === K.EqualsToken && /\.style\.display$/.test(n.left.getText(sf)) && /['"`](inline-)?grid['"`]/.test(n.right.getText(sf))) { E.push([n.getStart(sf), n.getEnd(), '__gmtDisp(' + n.left.expression.expression.getText(sf) + ', ' + n.right.getText(sf) + ')']); return; }
    ts.forEachChild(n, w); })(sf);
  E.reverse().forEach(e => { code = code.slice(0, e[0]) + e[2] + code.slice(e[1]); }); return code;
}
function strictCheck(name, r) {
  if (/\.display\s*=(?!=)[^;\n]{0,160}["'](inline-)?grid["']|setProperty\(["']display["'],\s*["'](inline-)?grid|display:\s*["'](inline-)?grid["']/.test(r)) throw new Error('✘ ' + name + ': display=grid بالإسناد — الجهاز القديم بيخلّيه مخفي');   /* حارس: أيّ شي بيوقّع سفاري ٩ ⇒ ما بيتولّد */
  if (/new RegExp\([^;\n]{0,120}?,\s*["'][a-z]*[uysdv][a-z]*["']\)/.test(r)) throw new Error('✘ ' + name + ': RegExp بعلم ما بيعرفه الجهاز القديم');
  /* (CRIT-F60) النمط ممكن يكون مجمّع على أسطر وفيه ; ⇒ منفحص الاستدعاء نفسه مو النصّ */
  (function w(n) { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(w);
    if ((n.type === 'NewExpression' || n.type === 'CallExpression') && n.callee.name === 'RegExp' && n.arguments[1] && /[^gim]/.test(n.arguments[1].value || '')) throw new Error('✘ ' + name + ': RegExp بعلم «' + n.arguments[1].value + '» ما بيعرفه الجهاز القديم');
    for (const k in n) if (k !== 'type') w(n[k]); })(acorn.parse(r, { ecmaVersion: 6, allowHashBang: true }).body);
  if (blockFns(r) !== r) throw new Error('✘ ' + name + ': دالّة جوّا كتلة بالوضع الصارم');
}
function js(name, code) {
  /* (seq 2752) الصفحة بـold/ و<base href="../">: الروابط النسبية بتنحسب من الأصل ⇒ روابط المتجر والكفالة اللي بيبعتها الآيباد القديم للزبون كانت /old/store.html (404) */
  code = code.replace(/(new URL\((?:(?!new URL)[^;\n]){1,80}?,\s*)(?:g\.|global\.|window\.)?location\.href\)/g, '$1document.baseURI)');
  code = blockFns(shadow(name, regexes(rxCtor(gridSet(code))))); let r = ts.transpileModule(code, OPT).outputText;
  const tree = acorn.parse(r, { ecmaVersion: 6, allowHashBang: true }), E = [];   /* النصوص: أسماء الملفّات ⇒ old/ · الستايل المكتوب جوّا الكود */
  (function w(n) { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(w); if (n.type === 'Literal' && typeof n.value === 'string') { let v = n.value, o = v; v = v.replace(/(^|["'^=(])((?:gmt-|pos-|inv-)[a-z0-9-]+\.js)(?=$|[?"'])/g, (m, a, f) => LAZYSET.has(f) ? a + SRC(f) : m); if (/[;{"'\s](inset|gap|grid|m\w+-inline|p\w+-inline|width|height|padding)/.test(' ' + v)) v = /\{[^{}]*:[^{}]*\}/.test(v) && !/<[a-z]/i.test(v) ? css(v) : decls(v); if (v !== o) E.push([n.start, n.end, JSON.stringify(v).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029').replace(/<\/script/g, '<\\/script')]); }
    for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end') w(n[k]); })(tree.body);
  E.sort((a, b) => b[0] - a[0]).forEach(e => { r = r.slice(0, e[0]) + e[2] + r.slice(e[1]); });
  /* (seq 2755 · بلاغ 404 old/p/index.json) الصفحة بـold/ وعليها <base href="../"> ⇒ الروابط النسبية تنحسب من القاعدة مو من عنوان الصفحة */
  r = r.replace(/new URL\(([^,()]+), (?:[A-Za-z]+\.)?location\.href\)/g, 'new URL($1, document.baseURI)');
  r = r.replace(/^[ \t]+/gm, ''); acornES5(name, r); strictCheck(name, r); return r;   /* ES5 ما فيها نصّ متعدّد الأسطر ⇒ المسافات بأوّل السطر زيادة بس */
}
function acornES5(name, r) { try { acorn.parse(r, { ecmaVersion: 5, allowHashBang: true }); } catch (e) { if (!/Redefinition/.test(e.message)) throw new Error('✘ ' + name + ' ما صار ES5: ' + e.message + ' | ' + r.slice(Math.max(0, e.pos - 60), e.pos + 60)); } }

let page = fs.readFileSync(path.join(ROOT, 'pos.html'), 'utf8');
const tags = [...page.matchAll(/<script[^>]*src="([^"?]+)/g)].map(m => m[1]).filter(isMine);
const LAZYSET = new Set(tags.concat(LAZY.filter(isMine)));
/* (seq 3281) ملفّ بينطلب وقت الكبسة (s.src = 'gmt-….js') كان ينزل بلا تحويل ⇒ الجهاز القديم بيوقع وما بيصير شي. هلّق كلّ اللي بينطلب من ملفّ منزّل بيتحوّل لحاله */
const asks = t => [...t.matchAll(/["']((?:gmt-|pos-|inv-)[a-z0-9-]+\.js)(?=["'?])/g)].map(m => m[1]).filter(isMine);
asks(page).forEach(f => LAZYSET.add(f));
for (const f of LAZYSET) asks(fs.readFileSync(path.join(ROOT, f), 'utf8')).forEach(x => LAZYSET.add(x));   /* الـSet بيكمّل على اللي بينضاف وهو ماشي */
const OUT = {};
for (const f of LAZYSET) OUT[SRC(f)] = js(f, fs.readFileSync(path.join(ROOT, f), 'utf8'));
const helpers = fs.readFileSync(path.join(__dirname, 'helpers.js'), 'utf8'), shim = fs.readFileSync(path.join(__dirname, 'shim.js'), 'utf8');
acornES5('shim', shim); acornES5('helpers', helpers);
OUT['old/base.js'] = '/* مولّد من tools/old/build.js — لا تعدّله بالإيد */\n' + fs.readFileSync(path.join(LIBS, 'node_modules/core-js-bundle/minified.js'), 'utf8').replace(/\/\/# sourceMappingURL.*/, '') + '\n' + helpers + '\n' + shim;
/* الصفحة: السكربتات لحالها، والباقي (HTML وستايل) لحاله — old/pos.html مع <base href="../"> ⇒ نفس الروابط ونفس اسم الصفحة لكلّ الفحوصات */
let nIn = 0;
const link = t => t.replace(/<link rel="stylesheet" href="(gmt-[a-z]+)\.css(\?[^"]*)?">/g, (m, f, q) => { OUT['old/' + f + '.css'] = css(fs.readFileSync(path.join(ROOT, f + '.css'), 'utf8')); return '<link rel="stylesheet" href="old/' + f + '.css' + (q || '') + '">'; });
const html = t => link(t).split(/(<style[^>]*>[\s\S]*?<\/style>)/).map(x => /^<style/.test(x) ? x.replace(/^(<style[^>]*>)([\s\S]*)(<\/style>)$/, (m, a, c, b) => a + css(c) + b) : x.replace(/\sstyle="([^"]*)"/g, (m, c) => ' style="' + decls(c) + '"')).join('');
page = page.split(/(<script\b[^>]*>[\s\S]*?<\/script>\n?)/).map(x => {
  if (!/^<script/.test(x)) return html(x);
  if (/^<script>\/\* \(LNS-F51\)/.test(x)) return '';
  const s = /^<script[^>]*?src="([^"?]+)(\?[^"]*)?"/.exec(x);
  if (s) return SKIP.includes(s[1]) ? '' : isMine(s[1]) ? x.replace('src="' + s[1], 'src="' + SRC(s[1])) : x;
  if (/^<script[^>]*(json|template)/.test(x)) return x;
  return x.replace(/^(<script[^>]*>)([\s\S]*?)(<\/script>\n?)$/, (m, a, c, b) => a + js('pos.html#' + (++nIn), c).replace(/<\/script/g, '<\\/script') + b);
}).join('').replace(/(<html[^>]*>)/, '$1<!-- مولّد من pos.html (tools/old/build.js) — لا تعدّله بالإيد -->')
  .replace('<head>', '<head>\n<base href="../">\n<script>window.GMT_OLD=1;try{localStorage.setItem("gmt_old_pos","1")}catch(e){}</script>\n<script src="old/base.js"></script>');
/* (CRIT-F61 · seq 3292) البياض ~١٠ ثواني: شاشة «جارٍ التجهيز» كانت بعد ~٥٦٠ك سكربتات وخطّ من الإنترنت ⇒ الجهاز القديم ما بيرسم شي قبلهن. هون منقدّمها لأوّل الصفحة (مع سطور المقاس) فبتطلع فوراً */
{ const sp = /<div id="gmt-first-splash"[\s\S]*?<\/style>\s*<\/div>/.exec(page), mt = (page.match(/<meta (?:charset|name="(?:viewport|apple-mobile-web-app[^"]*)")[^>]*>/g) || []).filter((x, i, a) => a.indexOf(x) === i);
  if (!sp) throw new Error('✘ شاشة التجهيز (gmt-first-splash) مو بـpos.html');
  page = page.replace(sp[0], '').replace('<script src="old/base.js"></script>', () => mt.join('\n') + '\n' + sp[0].replace('opacity:0;', '').replace(/animation:gmtFsIn[^;"]*/, '') + '\n<script src="old/base.js"></script>'); }
OUT['old/pos.html'] = page;
let ch = 0, sz = 0; for (const f in OUT) { const p = path.join(OUTDIR || ROOT, f), old = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null; sz += Buffer.byteLength(OUT[f]); if (old === OUT[f]) continue; ch++; if (!CHECK) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, OUT[f]); } }
console.log((CHECK ? 'فرق: ' : 'انكتب: ') + ch + ' من ' + Object.keys(OUT).length + ' ملفّ · ' + Math.round(sz / 1024) + ' ك'); if (CHECK && ch) process.exit(1);

if (process.env.GMT_OLD_V) console.log(SHADOW.join(' '));
