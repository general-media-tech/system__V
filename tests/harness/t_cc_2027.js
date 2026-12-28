// (seq 3052) خريطة 2027 بمركز القيادة: كم خطّة · كم بند · شو ناطر · كم بند لكلاود العادي
const { execFileSync } = require('child_process'), path = require('path'), H = require('./h.js'), ROOT = path.join(__dirname, '../..');
let f = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) f++; };
const MD = ['| المعرّف | البند | المصدر | الحجم | يعتمد | كلاود العادي | الحالة |', '|---|---|---|---|---|---|---|', '| WEB-F20 | كتاب | س | م | — | بعد الجواب — الصفحة | 🖐️ بدّه إيدك |', '| STO-D01e | زرّ | س | و | — | نعم — تشغيل | ❓ ناطر جوابك |', '| ACC-F01 | صندوق | س | و | ACC-F02 | لا | 🗓️ 2027 |'].join('\n');
(async () => {
  const run = (a, b) => JSON.parse(execFileSync('python3', ['-c', 'import sys,json;sys.path.insert(0,"tools");import cc_build as c;print(json.dumps(c.parse_2027(sys.argv[1],sys.argv[2])))', a, b], { cwd: ROOT, encoding: 'utf8' }).trim().split('\n').pop());
  const L = run(MD, '## أ) قرارات\n- [ ] **Q-01 — سؤال.** نصّ\n## ب) إجراءات يدويّة\n- [x] **Q-02 — خطوة.** نصّ');
  ok(L.map(x => [x.id, x.plan, x.wait, x.cc].join(':')).join('|') === 'WEB-F20:WEB:hand:after|STO-D01e:STO:ask:yes|ACC-F01:ACC:ready:no|Q-01:Q:ask:no|Q-02:Q:done:no', 'كلّ بند بخطّته وحالته وكلاود العادي: ' + L.map(x => x.id + ':' + x.wait + ':' + x.cc).join(' '));
  ok(run(MD.replace(/ كلاود العادي \|/, '').replace('|---|---|---|---|---|---|---|', '|---|---|---|---|---|---|'), '').every(x => x.cc === 'no'), 'جدول بلا العمود ⇐ ما بيخترع تصنيف');
  await H.seed();
  for (const w of [390, 1366]) {
    const { browser, pg, errs } = await H.open('مركز_القيادة.html#plans', { w, h: 900, mobile: w < 500, admin: true, wait: 3500 });
    const t = await pg.evaluate(() => { const c = document.getElementById('p2027'), g = [...c.querySelectorAll('[data-p27]')]; return { all: +c.dataset.n, plans: g.length, items: c.querySelectorAll('.it').length, sum: g.reduce((a, x) => a + parseInt(x.querySelector('.pc').textContent), 0), txt: c.querySelector('.row').textContent, over: document.documentElement.scrollWidth - innerWidth }; });
    ok(t.plans > 3 && t.all === t.items && t.sum === t.all && /كلاود العادي/.test(t.txt), w + ': الخريطة ومجموع الخطط = كلّ البنود ' + JSON.stringify([t.plans, t.all, t.sum])); ok(t.over <= 1 && !errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)).length, w + ': بلا طفح ولا أخطاء'); await browser.close();
  }
  console.log(f ? 'FAIL ' + f + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(f ? 1 : 0);
})().catch(e => { console.error('CRASH', e.message); process.exit(2); });
