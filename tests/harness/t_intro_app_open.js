// (A1862/A1863) الانترو: ① وقت التحديث (الفيديو بقلب شاشة التحديث وبيتحرّك) ② بعد تحديث حقيقي (رقم النسخة المنشور تغيّر — بلا قيم مزوَّرة)
//  ③ كلّ فتح للتطبيق مرّة بالجلسة ④ الفيديو خلص بشاشة التحديث ⇒ ما بينعاد ⑤ تعذّر الانترو ⇒ كرت اللوجو القديم
const H = require('./h.js');
let f = 0, n = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); n++; if (!c) f++; };
const sl = ms => new Promise(r => setTimeout(r, ms));
// تجهيز الأدمن بيكتب gmt_intro_seen_build='x' بكلّ تحميل ⇒ كلّ فتحة كانت تبيّن «تحديث» كاذب — منشيله
const APP = H.ADMIN_INIT.replace(/localStorage\.setItem\('gmt_intro_seen_build','x'\);?/, '') + `;try{const _mm=window.matchMedia.bind(window);window.matchMedia=q=>/standalone/.test(q)?{matches:true,media:q,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}}:_mm(q);localStorage.setItem('gmt_intro_seen_app','1');}catch(e){}`;
const intro = pg => pg.evaluate(() => !!document.getElementById('gmt-intro'));
const shut = async pg => { await pg.evaluate(() => { try { GMTIntro.close(); } catch (_) {} }); await sl(900); };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('home.html', { init: APP, wait: 2500 });
  await shut(pg);
  await pg.evaluate(() => { GMTIntro.markSeen ? GMTIntro.markSeen() : 0; sessionStorage.setItem('gmt_intro_sess', '1'); });
  await pg.reload({ waitUntil: 'domcontentloaded' }); await sl(2500);
  ok(!(await intro(pg)), 'نفس النسخة ونفس الجلسة ⇒ لا انترو');
  // نشر حقيقي: نفس الصفحة برقم نسخة أعلى (كلّ ما بيتغيّر بكلّ نشر: gmt-pwa وgmt-whatsnew فقط)
  const bump = v => pg.context().route(/home\.html/, async r => { const x = await r.fetch(); const b = (await x.text()).replace(/(gmt-(?:pwa|whatsnew)\.js\?v=)[\w]+/g, '$1' + v); await r.fulfill({ response: x, body: b }); });
  await bump('zz900'); await pg.reload({ waitUntil: 'domcontentloaded' }); await sl(2500);
  ok(await intro(pg), 'نُشرت نسخة جديدة ⇒ الانترو طلع');
  await shut(pg); await pg.reload({ waitUntil: 'domcontentloaded' }); await sl(2500);
  ok(!(await intro(pg)), 'إعادة تحميل بعده ⇒ ما بينعاد');
  await pg.evaluate(() => sessionStorage.removeItem('gmt_intro_sess')); await pg.reload({ waitUntil: 'domcontentloaded' }); await sl(2500);
  ok(await intro(pg), 'فتح التطبيق من جديد ⇒ الانترو طلع'); await shut(pg);
  // وقت التحديث
  await pg.evaluate(() => window.__gmtUpdShow()); await sl(1800);
  const V = () => pg.evaluate(() => { const v = document.getElementById('gmt-upd-vid'); if (!v) return null; const r = v.getBoundingClientRect(), p = document.getElementById('gmt-upd-pct').getBoundingClientRect(); return { t: Math.max(...v.getAnimations({ subtree: true }).map(x => x.currentTime || 0)), full: Math.round(r.height) === innerHeight && Math.round(r.width) === innerWidth, pct: p.height > 0 && p.bottom <= innerHeight, vid: document.querySelectorAll('#gmt-upd-ov video').length }; });
  const a = await V(); await sl(700); const b = await V();
  ok(a && b && b.t > a.t && b.full && b.pct && !b.vid, 'وقت التحديث: الانترو مالي الشاشة وعم يتحرّك والنسبة ظاهرة فوقه ' + JSON.stringify([a, b]));
  if (process.argv[2]) await pg.screenshot({ path: process.argv[2] });
  await sl(5200);
  ok(await pg.evaluate(() => sessionStorage.getItem('gmt_upd_vid') === '1' && document.getElementById('gmt-upd-vid').getAnimations({ subtree: true }).some(x => x.playState === 'running')), 'طوّل التنزيل ⇒ اللوجو بيضلّ عم يتحرّك، ومسجَّل إنه انعرض كامل');
  await bump('zz901'); await pg.reload({ waitUntil: 'domcontentloaded' }); await sl(2500);
  ok(!(await intro(pg)), 'انعرض كامل وقت التحديث ⇒ ما بينعاد بعد فتح النسخة');
  // تحديث سريع: الفيديو ما لحق يخلص ⇒ بيطلع بعد الفتح، وبلا شاشة ثابتة فوقه
  await pg.evaluate(() => { sessionStorage.setItem('gmt_upd_done', '1'); sessionStorage.removeItem('gmt_upd_vid'); });
  await bump('zz902'); await pg.reload({ waitUntil: 'domcontentloaded' }); await sl(1300);
  ok(await pg.evaluate(() => !!document.getElementById('gmt-intro') && !document.getElementById('gmt-upd-done')), 'تحديث سريع ⇒ الانترو بعد الفتح وما في شاشة ثابتة تغطّيه'); await shut(pg);
  // من صفحة غير الرئيسية (الجرد): ضغطة «تحديث الآن» ⇒ الفيديو بعد الفتح
  await pg.goto(H.BASE + 'inventory.html', { waitUntil: 'domcontentloaded' }); await pg.evaluate(() => { sessionStorage.setItem('gmt_upd_done', '1'); sessionStorage.removeItem('gmt_upd_vid'); });
  await pg.reload({ waitUntil: 'domcontentloaded' }); await sl(2500);
  ok(await pg.evaluate(() => { const v = document.querySelector('#gmt-intro-vid .gmt-cine'); return !!v && !document.getElementById('gmt-upd-done'); }), 'تحديث من صفحة الجرد ⇒ الفيديو بيطلع بعد الفتح');
  await pg.reload({ waitUntil: 'domcontentloaded' }); await sl(1500); await pg.evaluate(() => { window.GMTCine = null; });
  await pg.evaluate(() => window.__gmtUpdShow()); await sl(1200);
  ok(await pg.evaluate(() => !document.getElementById('gmt-upd-vid') && document.getElementById('gmt-upd-card').getBoundingClientRect().height > 100), 'تعذّر الانترو ⇒ كرت اللوجو القديم');
  const E = errs.filter(e => !/40\d|Failed|ERR_/.test(e)); ok(!E.length, 'لا أخطاء JS ' + JSON.stringify(E.slice(0, 2)));
  await browser.close(); console.log(f ? 'FAIL ' + f + ' / ' + n : 'ALL PASS (' + n + ')'); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
