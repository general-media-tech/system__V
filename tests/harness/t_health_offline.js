// (NOTIF-F09 · seq 2619) نت الجهاز انقطع ⇒ ما بينبعت للمالك «لا اتصال بالقواعد» وبينعاد بعد ٢٠ دقيقة · مشكلة حقيقية مع نت ضعيف ⇒ بتنبعت لحالها بلا بنود النت
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed(); const { browser, pg } = await H.open('home.html', { init: H.ADMIN_INIT, w: 390, h: 800, wait: 2500 });
  const run = list => pg.evaluate(async list => { window.__tg = []; if (!window.__of) { window.__of = window.fetch; window.fetch = function (u, o) { if (/api\.telegram\.org/.test(String(u))) { window.__tg.push(JSON.parse(o.body).text); return Promise.resolve(new Response('{"ok":true}', { status: 200 })); } return window.__of.apply(this, arguments); }; }
    if (window.GMTMoneyGuard) GMTMoneyGuard.incidents = () => []; GMTSelfCheck.run = async () => list; const r = await GMTBrain.healthReport(); return { r, tg: window.__tg }; }, list);
  const NET = [{ level: 'warn', title: 'لا اتصال بالقواعد الآن', detail: 'MAIN · STORE · SITE تعذّر الاتصال' }, { level: 'warn', title: 'تعذّر فحص الدوال الذرّية', detail: 'Failed to fetch' }, { level: 'warn', title: 'تعذّر فحص حدّ الصفوف', detail: 'Failed to fetch' }];
  let x = await run(NET); ok(x.r.offline === true && !x.tg.length, 'نفس رسالة المالك (٣ بنود نت) ⇒ ولا رسالة: ' + JSON.stringify(x));
  x = await run(NET.concat([{ level: 'bad', title: 'دالّة add_branch_stock مفقودة', detail: '' }])); ok(!x.r.offline && x.r.issues.length === 1 && x.tg.length === 1 && /add_branch_stock/.test(x.tg[0]) && !/لا اتصال|Failed to fetch/.test(x.tg[0]), 'مشكلة حقيقية معها ⇒ بتنبعت لحالها');
  x = await run([{ level: 'bad', title: 'جداول مفقودة أو غير متاحة: 1', detail: 'MAIN.products مفقود' }]); ok(x.tg.length === 1 && x.r.issues.length === 1, 'المشاكل العادية متل ما كانت');
  x = await run([]); ok(!x.r.offline && !x.tg.length, 'سليم ⇒ بلا رسالة'); await browser.close();
  const s = require('fs').readFileSync(__dirname + '/../../gmt-brain.js', 'utf8'); ok(/if \(h && h\.offline\) return;/.test(s), 'التشغيل التلقائي ما بيعتبر اليوم انفحص ⇒ بيعيد');
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS ' + pass); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('CRASH', e.message); process.exit(2); });
