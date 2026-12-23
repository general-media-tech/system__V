// زرّ «دخول» بإدارة النقطة والخانة فاضية ⇒ رسالة وتركيز بدل السكوت (سجلّ الأخطاء)
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed(); const { browser, pg } = await H.open('admin_pos.html', { init: H.STAFF_INIT, wait: 4000 });
  const r = await pg.evaluate(async () => { const e = document.getElementById('login-err'), i = document.getElementById('pwd-input'); document.getElementById('login-screen').style.display = 'flex'; for (let x = i; x; x = x.parentElement) x.style.setProperty('display', x === i ? 'block' : 'flex', 'important'); document.documentElement.classList.remove('gmt-locked');
    i.value = ''; await doLogin(); const a = [e.style.display, e.textContent, document.activeElement === i]; i.value = 'غلط-تجربة'; await doLogin(); return { a, b: [e.style.display, e.textContent], btn: document.querySelector('.login-btn').disabled }; });
  ok(r.a[0] === 'block' && /اكتب كلمة السرّ/.test(r.a[1]) && r.a[2], 'فاضية ⇒ رسالة + المؤشّر بالخانة: ' + JSON.stringify(r.a)); ok(r.b[0] === 'block' && /غير صحيحة/.test(r.b[1]) && !r.btn, 'غلط ⇒ «غير صحيحة» والزرّ رجع: ' + JSON.stringify(r.b));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
