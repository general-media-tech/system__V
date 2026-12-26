// HOME-F14 (المالك seq 2856 «ليش هذا التحميل أنا أعطيتك الانترو … وخلّي فوراً تطلع البصمة»): فتح التطبيق ⇒ الانترو من أوّل لحظة فوق القفل، والبصمة بتنطلب فوراً
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const APP = ";try{const m0=window.matchMedia.bind(window);window.matchMedia=q=>/standalone/.test(q)?{matches:true,media:q,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}}:m0(q)}catch(e){}" +
  ";window.__pl=0;let __c;Object.defineProperty(window,'GMTCine',{configurable:true,get:()=>__c,set:v=>{const p=v.play;v.play=function(){window.__pl++;return p.apply(this,arguments)};__c=v}});" +
  "if(window.name!=='seen'){}else{sessionStorage.removeItem('gmt_intro_sess');sessionStorage.removeItem('gmt_pin_ok')}";
const ST = H.STAFF_INIT + ";try{localStorage.setItem('gmt_sess_tok_v1',JSON.stringify({2:'tok-2-daraa'}))}catch(e){}" + APP;
const sl = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed(); const L = H.BASE.replace('127.0.0.1', 'localhost');
  const o = await H.open('home.html', { init: ST, w: 390, h: 844, mobile: true, wait: 1000 }), pg = o.pg, cdp = await pg.context().newCDPSession(pg);
  await cdp.send('WebAuthn.enable'); const { authenticatorId: id } = await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
  await pg.goto(L + '/home.html'); await sl(2000);
  await pg.evaluate(() => GMTPinGo()); await pg.waitForSelector('[data-s-a]', { timeout: 9000 }); await pg.fill('[data-s-a]', '4821'); await pg.fill('[data-s-b]', '4821'); await pg.click('[data-s-save]'); await pg.waitForSelector('[data-s-lock]', { timeout: 9000 }).catch(() => {}); await sl(900);
  const noBio = () => pg.evaluate(() => { const e = GMTPinCore.get(); delete e.bio; GMTPinCore.put(e); });
  /* شو ظاهر للعين بنصّ الشاشة */
  const top = () => pg.evaluate(() => { const v = e => !!e && getComputedStyle(e).visibility === 'visible' && +getComputedStyle(e).opacity > .5, k = document.getElementById('gmt-pin-lock'), i = document.querySelector('#gmt-intro,#gmt-first-splash'); const z = e => +getComputedStyle(e).zIndex; return { lock: !!k, intro: v(i), over: v(i) ? (!k || z(i) > z(k)) : false, plays: window.__pl, cine: !!document.querySelector('.gmt-cine') }; });
  const cold = async () => { await pg.evaluate(() => { window.name = 'seen'; }); await pg.goto('about:blank'); await pg.goto(L + '/home.html', { waitUntil: 'commit' }); };
  await noBio(); await cold(); await pg.waitForSelector('.gmt-cine', { state: 'attached', timeout: 9000 }); let t = await top(); ok(t.intro && t.over && t.cine, 'فتح التطبيق ⇒ الانترو أوّل شي بيبيّن، مو دوّارة ' + JSON.stringify(t));
  await pg.waitForSelector('#gmt-pin-lock', { state: 'attached', timeout: 9000 }); t = await top(); ok(t.over, 'القفل موجود تحته، ولسّا الانترو فوق ' + JSON.stringify(t)); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/il1.png' });
  ok(await pg.evaluate(() => ![...document.querySelectorAll('#gmt-intro>*,#gmt-first-splash>*')].some(x => !x.classList.contains('gmt-cine') && x.tagName !== 'STYLE' && getComputedStyle(x).visibility === 'visible')), 'ولا دوّارة ولا نصّ تحميل فوق الانترو');
  await pg.waitForFunction(() => document.documentElement.classList.contains('gmt-pin-ask'), null, { timeout: 9000 }).catch(() => {}); t = await top(); ok(t.lock && !t.over, 'بلا بصمة: خلص الانترو ⇒ شاشة الرمز ' + JSON.stringify(t)); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/il2.png' });
  for (const k of '4821') await pg.click(`[data-p-n="${k}"]`); await sl(1500); ok(!(await top()).lock, 'الرمز بيفتح'); ok((await top()).plays === 1, 'الانترو انعرض مرّة وحدة بس: ' + (await top()).plays);
  await cold(); await pg.waitForSelector('#gmt-pin-lock', { state: 'attached', timeout: 9000 }); await pg.mouse.click(195, 300); await sl(150); t = await top(); ok(t.lock && !t.over, 'لمس الشاشة ⇒ الرمز فوراً');
  for (const k of '4821') await pg.click(`[data-p-n="${k}"]`); await sl(2500); await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'فعّلها'); if (b) b.click(); }); await sl(1500);
  ok(await pg.evaluate(() => !!GMTPinCore.get().bio), 'تفعّلت البصمة');
  await cold(); const t0 = Date.now(); await pg.waitForFunction(() => window.GMTPinCore && sessionStorage.getItem('gmt_pin_ok') && !document.documentElement.classList.contains('gmt-pin-on'), null, { timeout: 9000 }).catch(() => {}); const ms = Date.now() - t0; t = await top(); ok(!t.lock && t.intro && ms < 4000, 'بصمة صحيحة ⇒ فتح والانترو لسّا شغّال، بلا ما تبيّن شاشة الرمز (' + ms + 'ms) ' + JSON.stringify(t));
  await sl(6500); t = await top(); ok(!t.intro && t.plays === 1, 'الانترو خلص وراح لحاله ' + JSON.stringify(t));
  await cdp.send('WebAuthn.setUserVerified', { authenticatorId: id, isUserVerified: false }); await cold(); await pg.waitForFunction(() => document.documentElement.classList.contains('gmt-pin-ask'), null, { timeout: 9000 }).catch(() => {}); t = await top(); ok(t.lock && !t.over, 'بصمة غلط أو لغاها ⇒ الرمز فوراً');
  const E = o.errs.filter(x => !/Failed to|favicon|status of|ERR_/.test(x)); ok(!E.length, 'بلا أخطاء ' + E.slice(0, 1)); await o.browser.close(); console.log(bad ? 'FAIL ' + bad + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 400)); process.exit(2); });
