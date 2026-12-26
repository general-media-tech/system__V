// seq 2894 «خطأ حرج أثناء العمل · HTTP 400 GMT_LOGIN · gmt_pin_mine»: دخول انتهت مدّته ⇒ مو خطأ حرج، والقفل بيضلّ شغّال برمز الجهاز
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const ST = H.STAFF_INIT + ";try{localStorage.setItem('gmt_sess_tok_v1',JSON.stringify({2:'tok-2-daraa'}))}catch(e){}", AD = H.ADMIN_INIT + ";try{if(!sessionStorage.getItem('zz1')){sessionStorage.setItem('zz1','1');sessionStorage.setItem('gmt_adm_sess','tok-old')}}catch(e){}";
(async () => {
  await H.seed();
  for (const [who, init, dead] of [['أدمن', AD, () => !sessionStorage.getItem('gmt_adm_sess')], ['موظّف', ST, () => !(JSON.parse(localStorage.getItem('gmt_sess_tok_v1') || '{}'))[2]]]) {
    const o = await H.open('home.html', { init, w: 390, h: 844, mobile: true, wait: 2500 }), pg = o.pg; let asked = 0; const tg = [];
    await pg.route('**/rpc/gmt_pin_mine', r => { asked++; return r.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"code":"P0001","details":null,"hint":null,"message":"GMT_LOGIN"}' }); });
    await pg.route('**/gmt-tg/**', r => { tg.push(r.request().postData() || ''); return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); });
    await pg.evaluate(() => { GMTPinCore.put({ salt: 'x', hash: 'y', done: 1 }); GMTPinCore.opened(); const w = document.getElementById('gmt-pin-set'); if (w) w.remove(); });
    const e = await pg.evaluate(() => GMTPinCore.sync(true).then(() => 'ok', x => x.message)); await pg.waitForTimeout(1200);
    ok(asked >= 1 && e === 'GMT_LOGIN', who + ': القاعدة ردّت «ادخل من جديد»');
    ok(!tg.some(t => /خطأ حرج/.test(t)) && !await pg.evaluate(() => /GMT_LOGIN/.test(JSON.stringify(Object.values(localStorage).filter(v => /"sev":"crit"/.test(v))))), who + ': ولا إنذار «خطأ حرج»');
    ok(await pg.evaluate(dead), who + ': الدخول المنتهي انشال ⇒ بيتجدّد وما بيرجع يسأل فيه'); const k = asked; await pg.evaluate(() => GMTPinCore.sync(true).catch(() => {})); await pg.waitForTimeout(300); ok(asked === k, who + ': وما عاد سأل');
    ok(await pg.evaluate(() => !!GMTPinCore.get()), who + ': رمز الجهاز ضلّ مكانه'); await pg.evaluate(() => GMTPinCore.lockNow()); ok(await pg.waitForSelector('#gmt-pin-lock', { timeout: 8000 }).then(() => 1, () => 0), who + ': والقفل بيضلّ شغّال'); await o.browser.close();
  }
  console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 400)); process.exit(1); });
