// (HOME-F05 · المالك seq 2681) أذونات الجهاز كلّها مرّة وحدة بعد تثبيت التطبيق — بيانات اصطناعية
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const real = e => !/Failed to load|favicon|status of|ERR_|404|400/.test(e);
const FAKE = `window.__ask=[]; window.__st={camera:'prompt',microphone:'prompt',geolocation:'prompt'};
 try{ navigator.permissions.query=async o=>({state:__st[o.name]}); }catch(e){}
 Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition:(a,b)=>{__ask.push('geo');__st.geolocation='granted';a({coords:{latitude:1,longitude:1}});}},configurable:true});
 window.webkitSpeechRecognition=window.SpeechRecognition=function(){this.start=()=>{__ask.push('mic');__st.microphone='denied';setTimeout(()=>this.onerror({error:'not-allowed'}),30);};this.abort=()=>{};};
 window.Notification=function(){}; Notification.permission='default'; Notification.requestPermission=async()=>{__ask.push('push');return Notification.permission='granted';};
 document.addEventListener('DOMContentLoaded',()=>{ if(window.GMTCamera){GMTCamera.supported=()=>true;GMTCamera.open=async()=>{__ask.push('camera');__st.camera='granted';return {getTracks:()=>[]};};GMTCamera.stop=()=>{};} });`;
const APP = `const __mm=window.matchMedia.bind(window); window.matchMedia=q=>/standalone/.test(q)?{matches:true,addListener(){},addEventListener(){},removeEventListener(){}}:__mm(q);`;
(async () => {
  await H.seed();
  await Promise.all([(async () => {
    const { browser, pg, errs } = await H.open('home.html', { init: H.STAFF_INIT + FAKE + APP, wait: 5000 });
    await pg.waitForSelector('[data-perms] [data-perm]', { timeout: 25000 });
    ok(await pg.evaluate(() => document.querySelectorAll('[data-perm]').length === 4 && __ask.length === 0), 'التطبيق المثبّت: بتطلع لحالها، وما بتسأل قبل الكبسة');
    await pg.click('text=اسمح للكلّ'); await pg.waitForFunction(() => /ضلّ ممنوع|كلّه جاهز/.test(document.querySelector('[data-perm-note]').textContent), null, { timeout: 15000 });
    const r = await pg.evaluate(() => ({ a: __ask.join(), n: document.querySelector('[data-perm-note]').textContent, s: [...document.querySelectorAll('[data-perm]')].map(e => e.dataset.perm + ':' + e.dataset.s).join() }));
    ok(r.a === 'camera,mic,push,geo', 'كبسة وحدة ⇒ الأربعة ورا بعض: ' + r.a); ok(/mic:denied/.test(r.s) && /المايك/.test(r.n) && /إعدادات الجهاز/.test(r.n), 'اللي انرفض بيقول شو يعمل: ' + r.n);
    await pg.reload(); await pg.waitForTimeout(9000); ok(await pg.evaluate(() => !document.querySelector('[data-perms]')), 'مرّة وحدة بس');
    ok(!errs.filter(real).length, 'بلا أخطاء ' + JSON.stringify(errs.filter(real)).slice(0, 200)); await browser.close(); })(),
  (async () => { const { browser, pg } = await H.open('home.html', { init: H.STAFF_INIT + FAKE, wait: 11000 }); ok(await pg.evaluate(() => !document.querySelector('[data-perms]')), 'المتصفّح العادي (مو مثبّت) ⇒ ما بتطلع لحالها'); await browser.close(); })(),
  (async () => { const { browser, pg } = await H.open('إعدادات_الأجهزة.html', { init: H.STAFF_INIT + FAKE, wait: 4000 }); await pg.click('button:has-text("اسمح لكلّ أذونات الجهاز مرّة وحدة")'); await pg.waitForSelector('[data-perm]', { timeout: 5000 }); ok(true, 'ومن «إعدادات الأجهزة» بأيّ وقت'); await browser.close(); })()]);
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
