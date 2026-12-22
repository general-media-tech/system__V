// (A1862) الانترو داخل التطبيق المثبَّت: يظهر عند كلّ فتح (مرّة بالجلسة) وعند كلّ تحديث بلا خنق ٦ ساعات؛ لا يتكرّر بالتنقّل؛ بالمتصفّح العاديّ ما يظهر بعد أوّل مرّة
const H = require('./h.js');
let f = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) f++; };
const sl = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const APP = `window.print=()=>{};const _mm=window.matchMedia;window.matchMedia=function(q){return /display-mode:\\s*standalone/.test(q)?{matches:true,media:q,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}}:_mm.call(window,q)};
   try{ if(!sessionStorage.getItem('__w')){ localStorage.clear(); sessionStorage.setItem('__w','1'); localStorage.setItem('gmt_intro_seen_build','OLD'); localStorage.setItem('gmt_intro_seen_app','1'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now())); } }catch(e){}`;
  const st = pg => pg.evaluate(() => ({ intro: !!(document.getElementById('gmt-intro') || document.querySelector('[data-gi-video]')), sess: sessionStorage.getItem('gmt_intro_sess') }));
  let { browser, pg } = await H.open('home.html', { init: APP, w: 390, h: 800, wait: 1800, notap: false });
  let a = await st(pg); ok(a.intro, 'تحديثٌ جديد داخل التطبيق (رغم خنق ٦ساعات) ⇒ قرّر عرض الانترو · ' + JSON.stringify(a));
  await pg.evaluate(() => { try { GMTIntro.close ? GMTIntro.close() : GMTIntro.skip && GMTIntro.skip(); } catch (e) {} }); await sl(800);
  await pg.reload({ waitUntil: 'domcontentloaded' }); await sl(1800);
  a = await st(pg); ok(!a.intro, 'إعادة تحميل بنفس جلسة التطبيق (بلا تحديث) ⇒ لا انترو ثانٍ · ' + JSON.stringify(a));
  await pg.evaluate(() => sessionStorage.removeItem('gmt_intro_sess')); await pg.reload({ waitUntil: 'domcontentloaded' }); await sl(3000);
  a = await st(pg); ok(a.intro, 'فتح تطبيقٍ جديد (جلسة جديدة) ⇒ انترو عند الفتح · ' + JSON.stringify(a));
  await browser.close(); console.log(f ? 'FAIL ' + f : 'ALL PASS'); process.exit(f ? 1 : 0);
})();
