// (TASK-B0523) الرئيسية تطلب من الموظّف الداخل بلا «جلسة خادم» أن يدخل مرّةً بكلمة سرّه — وتختفي حين يأخذها
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  let o = await H.open('home.html', { wait: 4000, init: H.STAFF_INIT + ';try{localStorage.removeItem("gmt_sess_tok_v1")}catch(e){}' });
  ok(await o.pg.evaluate(() => !!document.getElementById('sess-note') && /خطوة أمان/.test(document.getElementById('sess-note').innerText)), 'بلا جلسة ⇒ «خطوة أمان» في الرئيسية');
  await o.browser.close();
  o = await H.open('home.html', { wait: 4000, init: H.STAFF_INIT + ';try{var s=JSON.parse(localStorage.getItem("gmt_session")||"null");if(s&&s.id){var m={};m[s.id]="' + 'b'.repeat(64) + '";localStorage.setItem("gmt_sess_tok_v1",JSON.stringify(m));}}catch(e){}' });
  ok(await o.pg.evaluate(() => !document.getElementById('sess-note')), 'معه جلسة ⇒ لا تنبيه');
  await o.browser.close();
  /* (CRIT-F02 م٢) النافذة: غلط ⇒ رسالة · صح ⇒ رمز وبتختفي · «بعدين» ⇒ ما بترجع فوراً */
  const R = `window.GMT_SESS_ASK=1;try{localStorage.removeItem("gmt_sess_tok_v1")}catch(e){};(function(){var f=window.fetch;window.fetch=function(u,i){var x=String(u&&u.url||u);if(x.indexOf('gmt_session_open')>=0){var b=JSON.parse(i.body);return Promise.resolve(new Response(JSON.stringify(b.p_pw==='sah'?'c'.repeat(64):null),{status:200,headers:{'content-type':'application/json'}}));}return f.apply(this,arguments);};})();`;
  for (const p of ['pos.html', 'orders.html']) {
    o = await H.open(p, { wait: 3000, w: 390, h: 844, mobile: true, init: H.STAFF_INIT + ';' + R });
    const seen = await o.pg.waitForSelector('#gmt-sess-ask', { timeout: 30000 }).then(() => true, () => false); ok(seen, p + ': النافذة طلعت'); if (!seen) { await o.browser.close(); continue; }
    if (process.env.SHOT) await o.pg.screenshot({ path: process.env.SHOT });
    await o.pg.fill('#gmt-sess-ask [data-pw]', 'ghalat'); await o.pg.click('#gmt-sess-ask [data-ok]'); await o.pg.waitForTimeout(500);
    ok(await o.pg.evaluate(() => /غلط/.test((document.querySelector('#gmt-sess-ask [data-er]') || {}).textContent) && GMTAccount.needsServerSession()), 'غلط ⇒ رسالة وبلا رمز');
    if (p === 'pos.html') { await o.pg.fill('#gmt-sess-ask [data-pw]', 'sah'); await o.pg.click('#gmt-sess-ask [data-ok]'); await o.pg.waitForFunction(() => !document.getElementById('gmt-sess-ask'), null, { timeout: 9000 }).catch(() => {});
      ok(await o.pg.evaluate(() => !document.getElementById('gmt-sess-ask') && !GMTAccount.needsServerSession() && !!localStorage.getItem('gmt_session')), 'صح ⇒ أخد الدخول وضلّ بحسابه'); }
    else { await o.pg.click('#gmt-sess-ask [data-later]'); ok(await o.pg.evaluate(() => !document.getElementById('gmt-sess-ask') && +localStorage.getItem('gmt_sess_later_v1') > 0), '«بعدين» ⇒ بتسكّر وبيكمّل شغله'); }
    await o.browser.close();
  }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})();
