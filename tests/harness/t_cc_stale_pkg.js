/* (seq A1786 «هذول ليش هذا ناطر انه ارفع له اياهم ؟») حزمة نزلت عالجهاز وما إجت نتيجتها:
   ① بنودها كلّها خلصت بطريق تاني ⇐ «✅ بنودها خلصت» مو «ناطر نتيجته» · ② «⛔ ما رح اشتغلها» ⇐ البنود بترجع «جاهز للتنفيذ» */
const H = require('./h.js');
let pass = 0, fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
(async () => {
  const { browser, pg, errs } = await H.open('مركز_القيادة.html', { before: require('./cc_fixture.js').route, w: 390, h: 844, mobile: true, wait: 3000 });
  const pick = await pg.evaluate(async () => {
    const r = await fetch('data/command_center.json?x=' + Date.now()); const D = await r.json();
    const t = D.tools.find(t => (D.readiness[t.code] || { deleg: [] }).deleg.length && t.items.some(i => i.status === 'done'));
    return { code: t.code, deleg: D.readiness[t.code].deleg.slice(), done: t.items.filter(i => i.status === 'done').slice(0, 2).map(i => i.id) };
  });
  ok(!!pick.code, 'خطّة فيها بند جاهز وبنود خلصانة: ' + pick.code);
  await pg.evaluate(p => {
    const now = new Date().toISOString();
    const P = {};
    P['GMT-PKG-9901-P-' + p.code + '-x'] = { id: 'GMT-PKG-9901-P-' + p.code + '-x', tool: p.code, items: p.done, state: 'external', created: now, downloaded: now };
    P['GMT-PKG-9902-P-' + p.code + '-x'] = { id: 'GMT-PKG-9902-P-' + p.code + '-x', tool: p.code, items: p.deleg, state: 'external', created: now, downloaded: now };
    localStorage.setItem('cc_pkgs', JSON.stringify(P)); location.hash = '#ext'; location.reload();
  }, pick);
  await pg.waitForTimeout(4500);
  const sel = `#ccs .ccs-row[data-code="${pick.code}"]`;
  ok(await pg.isVisible(sel + ' [data-sdone]'), 'الحزمة اللي بنودها خلصت ⇐ «✅ بنودها خلصت بطريق تاني»');
  const waits = await pg.$$eval(sel + ' [data-sredl-was]', a => a.length);
  ok(waits === 1, 'بس الحزمة اللي بنودها مفتوحة ضلّت «ناطر نتيجته» (' + waits + ')');
  ok(!(await pg.isVisible(sel + ' [data-sdl]')), 'قبل الإلغاء: البند الجاهز محسوب بالحزمة');
  await pg.click(sel + ' [data-sdrop]');
  let clicked = false;
  for (let k = 0; k < 20 && !clicked; k++) { await pg.waitForTimeout(400); clicked = await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /رجّعها/.test(x.textContent) && x.offsetParent); if (b) b.click(); return !!b; }); }
  ok(clicked, 'بيسأل قبل ما يرجّعها («إيه، رجّعها»)');
  await pg.waitForTimeout(1200);
  ok(await pg.isVisible(sel + ' [data-sdl]'), '«⛔ ما رح اشتغلها» ⇐ البند رجع «جاهز للتنفيذ» (زرّ الرسالة رجع)');
  ok((await pg.$$eval(sel + ' [data-sredl-was]', a => a.length)) === 0, 'وما عاد في «ناطر نتيجته»');
  const je = errs.filter(e => !/Failed to load resource/.test(e)); ok(!je.length, 'بلا أخطاء JS: ' + JSON.stringify(je.slice(0, 3)));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
