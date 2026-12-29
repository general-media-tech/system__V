// (HOME-F22) دخول الإدارة والإنترنت ضعيف: لا «الاسم غير موجود — أنشئ حساباً»، والزرّ بيقول «لحظة…»، والرسالة بالعربي
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const J = { status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' } };
(async () => {
  await H.seed();
  const o = await H.open('home.html', { init: '', w: 412, h: 900, mobile: true, wait: 2500 }), pg = o.pg; let mode = 'cut', calls = 0;
  await pg.route('**/functions/v1/gmt-admin', async r => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } });
    calls++; await new Promise(z => setTimeout(z, 500));
    if (mode === 'cut') return r.abort('internetdisconnected');
    if (mode === '503') return r.fulfill(Object.assign({}, J, { status: 503, body: '{}' }));
    return r.fulfill(Object.assign({}, J, { body: JSON.stringify(mode === 'wrong' ? { ok: true, valid: false, known: false } : { ok: true, valid: true, name: 'مدير تجربة', token: 't', sess: 's' }) }));
  });
  const login = () => pg.evaluate(() => GMTAccount.login({ username: 'مدير تجربة', password: '0000' }).then(r => 'OK ' + (r.name || ''), e => e.message));
  let m = await login(); ok(/الإنترنت ضعيف/.test(m) && !/غير موجود/.test(m), 'خادم الإدارة مقطوع: ' + m);
  mode = '503'; m = await login(); ok(/تعذّر الاتصال/.test(m) && !/غير موجود/.test(m), 'خادم الإدارة رجّع خطأ: ' + m);
  mode = 'wrong'; m = await login(); ok(/غير موجود/.test(m), 'الخادم ردّ والاسم فعلاً مو موجود: الرسالة القديمة ضلّت: ' + m);
  mode = 'cut'; calls = 0;
  await pg.evaluate(() => { GMTAuth.admin.login(); }); await pg.waitForSelector('.gmtask-ov input[type=password]', { timeout: 8000 });
  const f = await pg.$$('.gmtask-ov input'); await f[0].fill('مدير تجربة'); await f[1].fill('0000');
  const st = () => pg.evaluate(() => { const b = document.querySelector('.gmtask-ov .pri'), ov = document.querySelector('.gmtask-ov'); return b ? { t: b.textContent, d: b.disabled, pw: ov.querySelector('input[type=password]').value, all: ov.textContent } : null; });
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(150); await pg.keyboard.press('Enter');
  let a = await st(); ok(a.d && a.t === 'لحظة…', 'وهو عم يستنّى: الزرّ «' + a.t + '»');
  await pg.waitForTimeout(900); a = await st();
  ok(!a.d && a.t === 'دخول' && /الإنترنت ضعيف/.test(a.all) && !/Failed/i.test(a.all) && a.pw === '0000' && calls === 1, 'بعد الفشل: الزرّ رجع «' + a.t + '»، والرسالة عربي، وكلمة السرّ ما انمسحت، وطلب واحد (' + calls + ')');
  mode = 'ok'; await pg.click('.gmtask-ov .pri'); await pg.waitForFunction(() => !document.querySelector('.gmtask-ov input[type=password]'), null, { timeout: 6000 }).catch(() => {});
  ok(!(await st()), 'رجع النت: نفس الضغطة بتدخّل'); await o.browser.close();
  console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 300)); process.exit(2); });
