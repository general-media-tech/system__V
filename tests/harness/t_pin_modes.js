// HOME-F11 (المالك seq 2774 «كل مستخدم يحدد كلمه سر على كل جهاز … كل ما طلع يقفل ولا مره واحده في النهار ولا بس اذا سكر التطبيق واذا طلع منه وحافه بالخلفيه» · 2778 «الجديدة بعد الموافقة»)
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const clean = e => e.filter(x => !/Failed to|favicon|status of|ERR_|gmt_telemetry/.test(x)), S = process.env.SHOT;
const ST = H.STAFF_INIT + ";try{localStorage.setItem('gmt_sess_tok_v1',JSON.stringify({2:'tok-2-daraa'}))}catch(e){}", AD = H.ADMIN_INIT + ";try{sessionStorage.setItem('gmt_adm_sess','tok-admin')}catch(e){}";
(async () => {
  await H.seed();
  for (const [who, init] of [['موظّف', ST], ['أدمن', AD]]) {
    const o = await H.open('home.html', { init, w: 390, h: 844, mobile: true, wait: 2000 }), pg = o.pg, vis = (s, t = 15000) => pg.waitForSelector(s, { timeout: t }).then(() => true, () => false), locked = () => pg.evaluate(() => !!document.getElementById('gmt-pin-lock') || document.documentElement.classList.contains('gmt-pin-on')), shot = async k => { if (S) await pg.screenshot({ path: S + '/' + k + (who === 'أدمن' ? '-a' : '-s') + '.png' }); };
    ok(await vis('#gmt-pin-set [data-s-a]') && !await pg.$('#gmt-pin-set [data-gmt-close]'), who + ': بلا رمز ⇒ بينطلب لحاله'); await shot('m1');
    await pg.route('**/rpc/gmt_pin_set', r => r.abort()); await pg.fill('[data-s-a]', '4821'); await pg.fill('[data-s-b]', '4821'); await pg.click('[data-s-save]'); ok(await vis('[data-s-later]', 6000), who + ': انقطع النت ⇒ بيقدر يكمّل شغله'); await pg.unroute('**/rpc/gmt_pin_set');
    await pg.click('[data-s-save]'); ok(await vis('[data-s-how="screen"]', 6000), who + ': بعد الرمز ⇒ «إيمت بيقفل؟»'); await shot('m2');
    const names = await pg.$$eval('[data-s-how]', a => a.map(x => x.getAttribute('data-s-how')).join()); ok(names === 'screen,leave,day,idle' && await pg.isChecked('[data-s-how="screen"]'), who + ': الخيارات الأربعة، والتلقائي «شاشة الجهاز» ' + names);
    await pg.check('[data-s-how="day"]'); await pg.click('[data-s-done]'); await pg.waitForTimeout(300); ok(!await pg.$('#gmt-pin-set') && await pg.evaluate(() => GMTPinCore.how()) === 'day', who + ': انحفظ الخيار');
    await pg.click('[data-act="drawer"]'); await pg.click('.drw [data-act="me"]'); await pg.click('[data-me-pin]'); await pg.waitForTimeout(1500); ok(await pg.isVisible('#gmt-pin-set [data-s-lock]') && await pg.isChecked('[data-s-how="day"]'), who + ': وبيتغيّر من إعدادات الحساب (بنفس الصفحة)'); await pg.click('#gmt-pin-set [data-gmt-close]');
    await pg.reload(); await pg.waitForTimeout(9000); ok(!await pg.$('#gmt-pin-set') && !await locked(), who + ': جهّزه ⇒ ما بيرجع يسأل');
    const unlock = async () => { await pg.waitForSelector('[data-p-n="4"]', { timeout: 9000 }); await pg.waitForTimeout(300); for (const d of '4821') await pg.click('[data-p-n="' + d + '"]'); await pg.waitForTimeout(400); return !await locked(); };
    const ago = m => pg.evaluate(m => localStorage.setItem('gmt_pin_at', String(Date.now() - m * 6e4)), m), how = h => pg.evaluate(h => GMTPinCore.how(h), h), tick = async () => { await pg.evaluate(() => GMTPinCore.tick()); await pg.waitForTimeout(300); return locked(); };
    const hide = v => pg.evaluate(v => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }, v);
    const closeApp = async m => { await ago(m); await pg.evaluate(() => sessionStorage.removeItem('gmt_pin_ok')); };
    await pg.evaluate(() => localStorage.setItem('gmt_pin_scr_ask', '1'));   // بطاقة الإذن إلها فحصها تحت
    // مرّة بالنهار
    await ago(300); ok(!await tick(), who + ' · مرّة بالنهار: بعد ٥ ساعات بنفس اليوم ⇒ مفتوح'); await closeApp(300); ok(!await tick(), who + ' · مرّة بالنهار: سكّره وفتحه بنفس اليوم ⇒ مفتوح');
    await pg.evaluate(() => { const e = GMTPinCore.get(); e.day = '2020-01-01'; GMTPinCore.put(e); }); await ago(300); ok(await tick(), who + ' · مرّة بالنهار: يوم جديد ⇒ بيطلب'); await pg.reload(); ok(await vis('#gmt-pin-lock', 9000), who + ': التحديث ما بيتخطّاه'); ok(await unlock() && !await tick(), who + ': وفتح، وما بيرجع يطلب اليوم');
    // كلّ ما طلعت
    await how('leave'); await ago(300); ok(!await tick(), who + ' · كلّ ما طلعت: ما طلع ⇒ مفتوح مهما طوّل'); const s5 = () => pg.evaluate(() => { const t = Date.now() - 5000; sessionStorage.setItem('gmt_pin_away', String(t)); localStorage.setItem('gmt_pin_at', String(t - 1000)); });
    await hide('hidden'); await s5(); await hide('visible'); await pg.waitForTimeout(300); ok(await locked(), who + ' · كلّ ما طلعت: طلع ورجع ⇒ بيقفل'); ok(await unlock(), who + ': بيفتح'); await hide('visible'); await pg.waitForTimeout(300); ok(!await locked(), who + ': وما بيرجع يقفل لحاله');
    await pg.goto(H.BASE + '/orders.html'); await pg.waitForTimeout(2500); ok(!await locked(), who + ' · كلّ ما طلعت: من صفحة لصفحة ⇒ مو طلعة');
    await pg.evaluate(() => { const d = document.createElement('div'); d.setAttribute('data-gmt-modal', ''); d.id = 'zz'; d.style.cssText = 'position:fixed;inset:0;background:#fff'; d.textContent = 'x'; document.body.appendChild(d); }); await hide('hidden'); await s5(); await hide('visible'); await pg.waitForTimeout(300); ok(!await locked(), who + ' · كلّ ما طلعت: شغل مفتوح وطلعة قصيرة ⇒ ما بيقطعه'); await pg.evaluate(() => document.getElementById('zz').remove());
    const away = s => pg.evaluate(s => { const t = Date.now() - s * 1000; sessionStorage.setItem('gmt_pin_away', String(t)); localStorage.setItem('gmt_pin_at', String(t - 1000)); }, s);
    await pg.evaluate(() => { const d = document.createElement('div'); d.setAttribute('data-gmt-modal', ''); d.id = 'zz2'; d.style.cssText = 'position:fixed;inset:0;background:#fff'; d.textContent = 'x'; document.body.appendChild(d); }); await hide('hidden'); await away(30); await hide('visible'); await pg.waitForTimeout(300); ok(await locked(), who + ' · نافذة مفتوحة وغاب ٣٠ ثانية ⇒ بيقفل'); ok(await unlock(), who + ': بيفتح'); ok(await pg.evaluate(() => { const x = !!document.getElementById('zz2'); if (x) document.getElementById('zz2').remove(); return x; }), who + ': والنافذة ضلّت مكانها، ما ضاع شي');
    await away(10); await pg.evaluate(() => window.dispatchEvent(new Event('focus'))); await pg.waitForTimeout(300); ok(await locked(), who + ' · موبايل ما بعت «رجعت» إلا بالتركيز ⇒ بيقفل كمان'); ok(await unlock(), who + ': بيفتح');
    // seq 2881: الأساس (وكلّ الخيارات القديمة) = شاشة الجهاز
    for (const h of ['out', 'close', undefined]) { await pg.evaluate(h => { const e = GMTPinCore.get(); if (h) e.how = h; else delete e.how; GMTPinCore.put(e); GMTPinCore.scr.on = false; localStorage.removeItem('gmt_pin_scr'); }, h); ok(await pg.evaluate(() => GMTPinCore.how()) === 'screen', who + ' · ' + (h || 'بلا اختيار') + ' ⇒ شاشة الجهاز'); }
    await hide('hidden'); await away(20); await hide('visible'); await pg.waitForTimeout(300); ok(!await locked(), who + ' · شاشة الجهاز: طلع ٢٠ ثانية لتطبيق تاني ⇒ ما بيسأل');
    await hide('hidden'); await away(90); await hide('visible'); await pg.waitForTimeout(300); ok(await locked(), who + ' · جهاز ما بيخبّر: غاب دقيقة ونصّ ⇒ بيقفل'); ok(await unlock(), who + ': بيفتح');
    await pg.evaluate(() => { GMTPinCore.scr.on = true; localStorage.setItem('gmt_pin_scr', '1'); }); await hide('hidden'); await away(900); await hide('visible'); await pg.waitForTimeout(300); ok(!await locked(), who + ' · جهاز بيخبّر وما انقفلت شاشته: ربع ساعة برّا ⇒ ما بيسأل');
    await pg.evaluate(async () => { GMTPinCore.scr.on = false; localStorage.removeItem('gmt_pin_scr'); window.IdleDetector = class extends EventTarget { static async requestPermission() { return 'granted'; } async start() { window._idd = this; } }; navigator.permissions.query = async () => ({ state: 'granted' }); await GMTPinCore.scr.allow(); });
    await pg.evaluate(() => { _idd.screenState = 'unlocked'; _idd.dispatchEvent(new Event('change')); }); await pg.waitForTimeout(200); ok(!await locked(), who + ' · الشاشة مفتوحة ⇒ ما بيقفل');
    await pg.evaluate(() => { _idd.screenState = 'locked'; _idd.dispatchEvent(new Event('change')); }); await pg.waitForTimeout(300); ok(await locked() && await pg.evaluate(() => localStorage.getItem('gmt_pin_scr')) === '1', who + ' · انقفلت شاشة الجهاز ⇒ بيقفل فوراً'); ok(await unlock(), who + ': بيفتح');
    // بالخلفية / بلا لمس
    await how('idle'); await ago(5); ok(!await tick(), who + ' · بالخلفية: ٥ دقايق من ربع ساعة ⇒ مفتوح'); await ago(20); ok(await tick(), who + ' · بالخلفية: ٢٠ دقيقة ⇒ بيقفل');
    ok(!clean(o.errs).length, 'بلا أخطاء ' + clean(o.errs).slice(0, 1)); await o.browser.close();
  }
  { // جهاز تاني لنفس الحساب: الرمز موجود ⇒ بيكمّل التجهيز · حساب معلّق ⇒ بينطر الموافقة
    const o = await H.open('home.html', { init: ST + ";if(!sessionStorage._p){sessionStorage._p=1;localStorage.setItem('gmt_pending_2','1')}", w: 390, h: 844, mobile: true, wait: 9000 }), pg = o.pg; ok(!await pg.$('#gmt-pin-set'), 'حساب ناطر الموافقة ⇒ ما بينطلب منه شي');
    await pg.evaluate(() => { localStorage.setItem('gmt_pending_2', '0'); document.dispatchEvent(new CustomEvent('gmt:approval', { detail: { pending: false } })); }); ok(await pg.waitForSelector('#gmt-pin-set [data-s-how]', { timeout: 20000 }).then(() => 1, () => 0) && !await pg.$('[data-s-a]'), 'توافق عليه، وإله رمز من جهاز تاني ⇒ بيختار إعدادات هالجهاز بس'); await o.browser.close();
  }
  { // seq 2881: اللي مجهّز من قبل ⇒ بعد الفتح بطاقة الإذن مرّة وحدة · «تمام» بيطلب الإذن
    const IDD = ";window.IdleDetector=class extends EventTarget{static async requestPermission(){window._asked=(window._asked||0)+1;return 'granted'}async start(){}};navigator.permissions.query=async()=>({state:window._asked?'granted':'prompt'})";
    const o = await H.open('home.html', { init: ST + IDD, w: 390, h: 844, mobile: true, wait: 2500 }), pg = o.pg; await pg.waitForSelector('#gmt-pin-set [data-s-how="screen"]', { timeout: 15000 });
    ok(await pg.waitForSelector('[data-s-scr-on]', { timeout: 4000 }).then(() => 1, () => 0), 'الإذن معروض تحت «شاشة الجهاز»'); if (S) await pg.screenshot({ path: S + '/scr.png' }); await pg.evaluate(() => { GMTPinCore.done(); document.getElementById('gmt-pin-set').remove(); GMTPinCore.lockNow(); });
    const un = async () => { await pg.waitForSelector('[data-p-n="4"]', { timeout: 9000 }); await pg.waitForTimeout(300); for (const d of '4821') await pg.click('[data-p-n="' + d + '"]'); };
    await un(); ok(await pg.waitForSelector('#gmt-pin-set [data-s-scr-on]', { timeout: 6000 }).then(() => 1, () => 0), 'فتح ⇒ بطاقة الإذن'); await pg.click('[data-s-scr-on]'); await pg.waitForTimeout(500); ok(await pg.evaluate(() => _asked === 1 && GMTPinCore.scr.on) && !await pg.$('[data-s-scr-on]'), 'وافق ⇒ اشتغل المراقب'); await pg.click('#gmt-pin-set [data-gmt-close]');
    await pg.evaluate(() => { window._asked = 0; GMTPinCore.lockNow(); }); await un(); await pg.waitForTimeout(3500); ok(!await pg.$('#gmt-pin-set'), 'مرّة وحدة بس، ما بترجع تطلع'); await o.browser.close();
  }
  console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 400)); process.exit(1); });
