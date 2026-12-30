// (CRIT-F06 · seq 2495) تسريع: «شو الجديد» مقسوم بلا ضياع · النشرة ما بترفع إلا اللي تغيّر · النسخ التلقائي لصفحة وحدة · بلاغ التجميد باسم السبب
const H = require('./h.js'), fs = require('fs'), path = require('path'), cp = require('child_process'); const R = path.join(__dirname, '..', '..');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  ok(fs.statSync(path.join(R, 'gmt-whatsnew.js')).size < 300 * 1024, '① gmt-whatsnew.js أصغر من ٣٠٠ ك.ب (أكبر ⇒ python3 tools/wn_split.py)');
  ok(/PASS/.test(cp.execSync('python3 scripts/release.py --self-test', { cwd: R }).toString()), '② النشرة: ملفّ ما تغيّر ⇒ رقمه ما بيتغيّر');
  await H.seed(); const o = await H.open('home.html', { init: H.ADMIN_INIT + ";try{localStorage.setItem('gmt_brain_x','1')}catch(e){}", wait: 2500 }), pg = o.pg;
  const n0 = await pg.evaluate(() => GMTWhatsNew.news.length), okOld = await pg.evaluate(() => GMTWhatsNew.loadOld()), n1 = await pg.evaluate(() => GMTWhatsNew.news.length);
  const cnt = f => (fs.readFileSync(path.join(R, f), 'utf8').match(/^\s*\{ v: \d+,/gm) || []).length;
  const slim = JSON.parse(/^  var SLIM = (\[.*\]);$/m.exec(fs.readFileSync(path.join(R, 'gmt-whatsnew.js'), 'utf8'))[1]).length;
  ok(okOld && n0 === cnt('gmt-whatsnew.js') + slim && n1 === cnt('gmt-whatsnew.js') + cnt('gmt-whatsnew-old.js'), '③ القديم بيتحمّل عند الطلب: ' + n0 + ' ⇐ ' + n1); await pg.evaluate(() => GMTWhatsNew.loadOld()); ok(await pg.evaluate(() => GMTWhatsNew.news.length) === n1, '③ مرّتين ما بتكرّر');
  const L = await pg.evaluate(async () => { const s = await GMTAutoBackup.snapshot(true), l = await GMTAutoBackup.list(); for (let i = 0; i < 8; i++) await GMTAutoBackup.snapshot(true); return { b: s.bytes, a: l.length, z: (await GMTAutoBackup.list()).length }; });
  ok(L.b > 100 && L.a >= 1 && L.z === 7, '④ النسخ المحلّي: الحجم محسوب (' + L.b + ') وبيضلّ آخر ٧ (' + L.z + ')');
  const w = await pg.evaluate(async () => { await new Promise(z => setTimeout(z, 300)); const a = performance.now(); await new Promise(z => setTimeout(function heavyLoop() { const e = performance.now() + 900; while (performance.now() < e); z(); }, 10)); await new Promise(z => setTimeout(z, 600)); return window.__gmtFreezeWho(a, a + 1500); });
  ok(/السبب: /.test(w), '⑤ بلاغ التجميد بيقول السبب:' + w);
  await o.browser.close();
  const p2 = await H.open('شو_الجديد.html', { wait: 1500 }); ok(await p2.pg.evaluate(() => GMTWhatsNew.news.length) === n1 && /تحديثاً/.test(await p2.pg.innerText('#sub')), '⑥ صفحة السجلّ الكامل فيها كلّ البنود'); ok(!p2.errs.length, '⑥ بلا أخطاء');
  await p2.browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
