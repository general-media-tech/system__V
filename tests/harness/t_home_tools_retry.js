// (seq B1471) 🐞 «navB: Cannot read properties of undefined (reading 'find')» — gmt-tools.js ما وصل ⇒ الرئيسية كانت بتوقع كلّها
// الإصلاح: سجلّ أدوات فاضي مؤقّت + إعادة تحميل الملفّ وإعادة الرسم أوّل ما يوصل
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('home.html', { wait: 3000 });
  let _n = 0; await pg.route(/gmt-tools\.js\?v=2026/, r => (_n++ === 0 ? r.abort() : r.continue()));   /* أوّل طلب بس يفشل · إعادة المحاولة لازم تنجح */
  errs.length = 0;
  await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(4500);
  const bad = errs.filter(e => /reading 'find'|navB|GMTTools/.test(e));
  ok(!bad.length, 'الملفّ ما وصل بأوّل مرّة ⇐ ولا خطأ navB: ' + bad.slice(0, 1).join(''));
  ok(await pg.evaluate(() => !!window.GMTTools && document.querySelectorAll('.ni').length > 3), 'انحمل مرّة تانية والقائمة رجعت انرسمت (' + await pg.evaluate(() => document.querySelectorAll('.ni').length) + ' زرّ)');
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
