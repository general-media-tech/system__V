// (STO-Y21) النسخ الخفيفة: نفس الكود بلا شروحات — القوالب والنصوص والأنماط ما بتنلمس، وأرقام السطور نفسها
const cp = require('child_process'), path = require('path'), fs = require('fs'), R = path.join(__dirname, '../..');
if (!process.execArgv.includes('--expose-internals')) process.exit(cp.spawnSync(process.execPath, ['--expose-internals', __filename], { stdio: 'inherit' }).status);
const { lite, files } = require('../../tools/make_lite.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const S = ["var a = 'http://x.test/*مو شرح*/'; // شرح", "/* سطر", "   تاني */ var b = /\\/\\*[/*]/g.test('/*')   ", "var c = `سطر // مو شرح   ", "  /* ولا هاد */ ${ a /* هاد شرح */ + 1 }   ", "`;", "function f() { return /* x", "*/ 5 } var d = f(), e = 4 /2/ 1; // آخر"].join('\n');
const out = lite(S), run = s => JSON.stringify(new Function(s + '\nreturn [a,b,c,d === undefined ? "u" : d,e]')());
ok(run(out) === run(S), 'نفس النتيجة بالضبط: ' + run(out).slice(0, 90)); ok(!/شرح$|سطر\n|هاد شرح/m.test(out.replace(/مو شرح/g, '')) && /مو شرح/.test(out) && /ولا هاد/.test(out), 'الشروحات راحت والنصوص ضلّت');
ok(out.split('\n').length === S.split('\n').length, 'أرقام السطور نفسها'); ok(run(S).includes('"u"'), 'والسطر الجديد جوّا الشرح ضلّ سطر جديد (return وراه شرح بسطرين)');
let threw = false; try { lite('var x = ;'); } catch (_) { threw = true; } ok(threw, 'كود مكسور ⇒ بيوقف وما بيولّد');
const L = files(); ok(L.length >= 20 && L.includes('gmt-core.js'), L.length + ' ملفّ خفيف مستعمل');
const st = fs.readFileSync(R + '/store.html', 'utf8'); ok(L.every(f => !new RegExp('src="' + f.replace('.', '\\.') + '\\?').test(st)), 'ولا ملفّ بينزل مرّتين (الأصل والخفيف)');
const c = cp.spawnSync('node', ['tools/make_lite.js', '--check'], { cwd: R, encoding: 'utf8' }); ok(c.status === 0, 'المنشور مطابق للأصل: ' + c.stdout.trim().split('\n').pop());
console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
