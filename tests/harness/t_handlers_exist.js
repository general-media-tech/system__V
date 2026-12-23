// (SH-D22 · seq 2006) كلّ زرّ — حتى المخفي واللي بينبني وقت الفتح — الأمر اللي بينادي عليه معرَّف بالصفحة أو بملفّاتها. ثابت بلا متصفّح (ثواني) ⇒ بوّابة نشر.
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..') + '/';
const JSW = new Set('if,for,while,switch,return,typeof,function,catch,new,void,await,async,confirm,alert,prompt,setTimeout,clearTimeout,setInterval,parseInt,parseFloat,Number,String,Boolean,Array,Object,Date,encodeURIComponent,decodeURIComponent,fetch,open,print,close,scrollTo,stop,focus,blur,requestAnimationFrame,isNaN,Promise,RegExp,Set,Map,URL,Blob,Event,CustomEvent,getComputedStyle,matchMedia,esc,escH,escHtml,encodeURI,click'.split(','));
const SAMPLE = /^(gmt-lessons|gmt-whatsnew|gmt-whatsnew-old)\.js$/, SKIP = /^(test_board|index_old)/;   // دروس: أزرار أمثلة بنصّ الشرح
const cache = {}, rd = f => cache[f] || (cache[f] = fs.readFileSync(R + f, 'utf8'));   // بلا شيل التعليقات: «image/*» بالنصوص كانت تاكل نصّ الملفّ
const defs = {}, defOf = f => defs[f] || (defs[f] = new Set([...rd(f).matchAll(/function\s*\*?\s*([A-Za-z_$][\w$]*)|([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:function|\([^()]*\)\s*=>|[A-Za-z_$][\w$]*\s*=>)|(?:window|global|g|w)\.([A-Za-z_$][\w$]*)\s*=|([A-Za-z_$][\w$]*)\s*:\s*(?:async\s*)?function/g)].map(m => m[1] || m[2] || m[3] || m[4]).concat([...rd(f).matchAll(/\[((?:\s*'[\w$]+'\s*,?)+)\]\.forEach/g)].flatMap(m => m[1].match(/[\w$]+/g)))));   // ['a','b'].forEach(n => window[n] = …) = تحميل كسول
let bad = [], n = 0; if (process.env.PROBE) cache['home.html'] = rd('home.html') + '<button onclick="noSuchFnXyz()">x</button>';   // ضابط: لازم يفشل
const pages = fs.readdirSync(R).filter(f => f.endsWith('.html') && !SKIP.test(f));
for (const f of pages) {
  const files = [f, ...[...rd(f).matchAll(/<script[^>]+src="([^"?]+)/g)].map(m => m[1])].filter(s => !/^https?:|^lib\//.test(s) && fs.existsSync(R + s));
  const has = new Set(); files.forEach(s => defOf(s).forEach(x => has.add(x)));
  for (const s of files) { if (SAMPLE.test(s)) continue; const t = rd(s);
    for (const m of t.matchAll(/\bon(?:click|change|input|submit|keydown)\s*=\s*\\?(["'])([\s\S]{1,400}?)\\?\1/g)) {
      const code = m[2].replace(/\$\{[^}]*\}/g, '0').replace(/'[^']*'|"[^"]*"/g, "''");
      for (const c of code.matchAll(/(^|[^.\w$])([A-Za-z_$][\w$]*)\s*\(/g)) { const k = c[2]; if (JSW.has(k)) continue; n++; if (!has.has(k) && !new RegExp('window\\.' + k.replace(/\$/g, '\\$') + '\\b|typeof\\s+' + k.replace(/\$/g, '\\$') + '\\b').test(code)) bad.push(f + ' ⇒ ' + k + '()  ' + s + ':' + t.slice(0, m.index).split('\n').length); } } }
}
bad = [...new Set(bad)]; const uniq = [...new Set(bad.map(b => b.replace(/^[^⇒]*⇒ /, '')))];
console.log((uniq.length ? '  ✘ ' : '  ✔ ') + 'أزرار بتنادي أمر مو موجود: ' + uniq.length + ' (من ' + n + ' نداء بـ' + pages.length + ' صفحة)'); uniq.slice(0, 20).forEach(b => console.log('     ' + b.slice(0, 160)));
console.log(uniq.length ? 'FAIL ' + uniq.length : 'ALL PASS (1)'); process.exit(uniq.length ? 1 : 0);
