// (seq 3052) خريطة 2027 بمركز القيادة: كم خطّة · كم بند · شو ناطر · كم بند لكلاود العادي
const { execFileSync } = require('child_process'), path = require('path'), H = require('./h.js'), ROOT = path.join(__dirname, '../..');
let f = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) f++; };
const MD = ['| المعرّف | البند | المصدر | الحجم | يعتمد | كلاود العادي | الحالة |', '|---|---|---|---|---|---|---|', '| WEB-F20 | كتاب | س | م | — | بعد الجواب — الصفحة | 🖐️ بدّه إيدك |', '| STO-D01e | زرّ | س | و | — | نعم — تشغيل | ❓ ناطر جوابك |', '| ACC-F01 | صندوق | س | و | ACC-F02 | لا | 🗓️ 2027 |'].join('\n');
(async () => {
  const run = (a, b) => JSON.parse(execFileSync('python3', ['-c', 'import sys,json;sys.path.insert(0,"tools");import cc_build as c;print(json.dumps(c.parse_2027(sys.argv[1],sys.argv[2])))', a, b], { cwd: ROOT, encoding: 'utf8' }).trim().split('\n').pop());
  const L = run(MD, '## أ) قرارات\n- [ ] **Q-01 — سؤال.** نصّ\n## ب) إجراءات يدويّة\n- [x] **Q-02 — خطوة.** نصّ');
  ok(L.map(x => [x.id, x.plan, x.wait, x.cc].join(':')).join('|') === 'WEB-F20:WEB:hand:after|STO-D01e:STO:ask:yes|ACC-F01:ACC:ready:no|Q-01:Q:ask:no|Q-02:Q:done:no', 'كلّ بند بخطّته وحالته وكلاود العادي: ' + L.map(x => x.id + ':' + x.wait + ':' + x.cc).join(' '));
  ok(run(MD.replace(/ كلاود العادي \|/, '').replace('|---|---|---|---|---|---|---|', '|---|---|---|---|---|---|'), '').every(x => x.cc === 'no'), 'جدول بلا العمود ⇐ ما بيخترع تصنيف');
  const G = JSON.parse(execFileSync('python3', ['tests/harness/log27_fixture.py'], { cwd: ROOT, encoding: 'utf8' }));
  ok(G.open.join() === '2026-12-26,3,0' && G.ev.join('|') === '12-27 INV-Y01 ask>ready  0>0|12-27 INV-Y02 ready>done b2200 0>33.3|12-27 POS-Y02 >ready  33.3>25|now INV-Y01 ready>partial  25>37.5', 'سجلّ التقدّم: كلّ تغيير بتاريخه ونسبته، واللي رجع انفتح ما بينحسب ' + JSON.stringify(G));
  const C = JSON.parse(require('fs').readFileSync(ROOT + '/data/command_center.json', 'utf8')), last = C.log27.events.slice(-1)[0];
  ok((last ? last.a1 : C.log27.all0) === C.kpi.overall_progress, 'آخر نسبة بالسجلّ = نسبة الخطّة ' + C.kpi.overall_progress + '%');
  await H.seed();
  for (const w of [390, 1366]) {
    const { browser, pg, errs } = await H.open('مركز_القيادة.html#plans', { w, h: 900, mobile: w < 500, admin: true, wait: 3500 });
    const read = () => pg.evaluate(() => ({ n: +document.getElementById('p2027').dataset.n, tools: document.querySelectorAll('#pl .tool').length, its: document.querySelectorAll('#pl .it').length, who: [...new Set([...document.querySelectorAll('#pl [data-w27]')].map(x => x.dataset.w27))].sort().join(), pc: [...document.querySelectorAll('#pl .pc')].map(x => parseFloat(x.textContent)).every(x => x >= 0 && x <= 100), over: document.documentElement.scrollWidth - innerWidth }));
    const t = await read(); ok(t.its === t.n && t.tools > 10 && t.pc && t.who === 'ext,opus,owner,sonnet', w + ': كلّ بنود 2027 بخططها، ولكلّ بند مين بيشتغله ' + JSON.stringify(t));
    const lg = await pg.evaluate(() => ({ all: !!document.querySelector('#p2027 [data-log="ALL"][open] .ev'), per: document.querySelectorAll('#pl [data-log]').length, tools: CCH.D.tools.filter(t => t.n27).length, ev: document.querySelectorAll('#p2027 [data-ev]').length, n: CCH.D.log27.events.length, link: document.querySelector('#t-INV a[target]').href }));
    ok(lg.all && lg.per === lg.tools && lg.ev === lg.n && /2027\.md\?plain=1#L\d+$/.test(decodeURIComponent(lg.link)), w + ': سجلّ تقدّم عام + سجلّ بكلّ خطّة ' + JSON.stringify(lg));
    await pg.click('[data-who="sonnet"]'); await pg.waitForTimeout(200); const q = await read(); ok(q.who === 'sonnet' && q.its > 5 && q.its < t.n, w + ': كبسة Sonnet بتعرض بنوده بس (' + q.its + ')');
    await pg.selectOption('#pw', 'y26'); await pg.waitForTimeout(300); const y = await read(); ok(y.its > 500 && y.who === '', w + ': أرشيف 2026 موجود كامل (' + y.its + ')');
    ok(t.over <= 1 && q.over <= 1 && !errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)).length, w + ': بلا طفح ولا أخطاء ' + t.over);
    await pg.selectOption('#pw', ''); await pg.evaluate(() => { location.hash = '#ext'; }); await pg.waitForTimeout(1500);
    const x = await pg.evaluate(() => { const r = document.querySelector('.ccs-row[data-code="MIX"]'), D = CCH.D; return { mix: r && r.querySelectorAll('li').length, all: new Set(Object.keys(D.readiness).flatMap(c => D.readiness[c].deleg || [])).size, first: document.querySelector('.ccs-row') === r }; });
    ok(x.mix === x.all && x.first, w + ': حزمة وحدة فيها كلّ الجاهز من كلّ الخطط ' + JSON.stringify(x));
    if (w === 1366) {   // الحزمة الكبيرة فعلياً: كلّ البنود وملفّاتها، وبعدها ما بتنعرض مرّتين
      const [d] = await Promise.all([pg.waitForEvent('download', { timeout: 45000 }), pg.click('.ccs-row[data-code="MIX"] [data-sdl]')]), z = path.join(require('fs').mkdtempSync(path.join(require('os').tmpdir(), 'mix_')), 'k.zip'); await d.saveAs(z);
      const K = JSON.parse(execFileSync('python3', ['-I', '-c', 'import zipfile,json,sys\nk=zipfile.ZipFile(sys.argv[1]);N=k.namelist();m=json.loads(k.read([n for n in N if n.endswith("manifest.json")][0]));P=k.read([n for n in N if n.endswith("PLAN.md")][0]).decode()\nprint(json.dumps({"items":len(m["items"]),"miss":[k.read(n).decode()[:300] for n in N if "MISSING" in n],"plan":all(i in P for i in m["items"]),"files":sum("files/" in n for n in N)}))', z], { encoding: 'utf8' }));
      ok(K.items === x.all && K.plan && !K.miss.length && K.files > 8, 'الحزمة الكبيرة كاملة: ' + JSON.stringify(K));
      await pg.waitForTimeout(1500); const aft = await pg.evaluate(() => ({ fresh: CCH.D.tools.reduce((n, t) => n + CCX.planState(t.code).fresh.length, 0), open: CCX.planState('MIX').open.length, dl: document.querySelectorAll('[data-sdl]').length }));
      ok(aft.fresh === 0 && aft.open === 1 && aft.dl === 0, 'بعد التنزيل: البنود محجوزة وناطرين نتيجة وحدة ' + JSON.stringify(aft));
    }
    if (process.env.SHOT) { await pg.screenshot({ path: process.env.SHOT + '/ext' + w + '.png' }); await pg.evaluate(() => { location.hash = '#plans'; }); await pg.waitForTimeout(800); await pg.screenshot({ path: process.env.SHOT + '/plans' + w + '.png' }); }
    await browser.close();
  }
  console.log(f ? 'FAIL ' + f + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(f ? 1 : 0);
})().catch(e => { console.error('CRASH', e.message); process.exit(2); });
