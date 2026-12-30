// (SH-F50 · seq 2600) كتابة وبحث بالصوت بكلّ الصفحات: أيقونة ثابتة بخانات البحث · زرّ عند التركيز بباقي الخانات · كلمات السرّ والأرقام لأ · الكلام بيوصل للبحث وبيكمّل النصّ · الزبون بالفصحى.
const H = require('./h.js'), fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const SR = `window.__sr=null;window.__n=0;window.webkitSpeechRecognition=window.SpeechRecognition=function(){const me=this;window.__sr=me;this.start=function(){window.__n++;me.on=1};this.stop=function(){if(me.on){me.on=0;me.onend&&me.onend()}};};
window.__say=(t,end)=>{__sr.onresult({results:[[{transcript:t}]]});if(end!==false)__sr.stop()};window.__err=x=>{__sr.onerror({error:x});__sr.stop()};`;
const SHOT = process.env.SHOT;
(async () => {
  const R = path.join(__dirname, '../..'), miss = fs.readdirSync(R).filter(f => /\.html$/.test(f)).filter(f => { const t = fs.readFileSync(R + '/' + f, 'utf8'); return /src="(?:lite\/)?gmt-core\.js/.test(t) && !/src="gmt-mic\.js/.test(t) && f !== 'فحص_السعر.html' /* شاشة الزبون: قارئ وأرقام بس (data-no-mic قصداً) */; });
  ok(!miss.length, 'كلّ صفحة بالنظام فيها الميكروفون ' + miss.join(' '));
  await H.seed(); await H.call('/rest/v1/products', [{ name: 'كاميرا كانون R50', barcode: 'M1', price: 700, haleb: 3 }, { name: 'حقيبة ظهر', barcode: 'M2', price: 30, haleb: 3 }]);
  for (const [w, mob] of [[390, true], [1366, false]]) {
    const { browser, pg, errs } = await H.open('inventory.html', { init: SR + H.ADMIN_INIT, w, h: 850, mobile: mob, wait: 5500 });
    const q = '#search-input', box = async s => (await pg.$(s)).boundingBox();
    const hint = await pg.evaluate(q => { const e = document.querySelector(q); return { h: !!e.__micHint, vis: e.offsetWidth }; }, q); ok(hint.h, w + ': أيقونة الميكروفون ظاهرة بخانة البحث');
    if (SHOT) await pg.screenshot({ path: SHOT + '/mic_' + w + '.png' });
    const b = await box(q); await pg.mouse.click(b.x + 19, b.y + b.height / 2); await pg.waitForTimeout(150);
    ok(await pg.evaluate(() => __n === 1 && __sr.lang === 'ar-SY' && document.getElementById('gmt-mic').getAttribute('aria-pressed') === 'true' && /اسمعك/.test(document.getElementById('gmt-mic-tip').textContent)), w + ': كبسة عالأيقونة ⇒ عم يسمع');
    if (SHOT) await pg.screenshot({ path: SHOT + '/mic_on_' + w + '.png' });
    await pg.evaluate(() => __say('حقيبة ظهر.')); await pg.waitForTimeout(900);
    ok(await pg.evaluate(q => document.querySelector(q).value === 'حقيبة ظهر' && !document.body.innerText.includes('كاميرا كانون R50'), q), w + ': الكلام انكتب والبحث اشتغل، والنقطة انشالت');
    await pg.click('#gmt-mic'); await pg.waitForTimeout(100); ok(await pg.evaluate(() => __n === 2), w + ': الزرّ بيرجع يسمع'); await pg.click('#gmt-mic'); ok(await pg.evaluate(() => !__sr.on && document.getElementById('gmt-mic').getAttribute('aria-pressed') === 'false'), w + ': وكبسة تانية بتوقّف');
    /* خانات تجريبية: ملاحظة · سرّ · مبلغ · باركود */
    await pg.evaluate(() => { const d = document.createElement('div'); d.id = 'zz'; d.dir = 'rtl'; d.style.cssText = 'position:fixed;inset:60px 10px auto;z-index:99999;background:#fff;padding:14px;display:grid;gap:10px'; d.innerHTML = '<style>#zz input{height:42px;font-size:15px}#zz textarea{height:90px;font-size:15px}</style><textarea id="z1" rows="3">الزبون بدّه بكرا</textarea><input id="z2" type="password"><input id="z3" type="number"><input id="z4" placeholder="الباركود"><input id="z5" placeholder="اسم الزبون" maxlength="12"><input id="z6" type="tel"><input id="z7" inputmode="decimal"><input id="z8" readonly>'; document.body.appendChild(d); });
    ok(await pg.evaluate(() => ['z1', 'z5', 'z6'].every(i => GMTMic.can(document.getElementById(i))) && ['z2', 'z3', 'z4', 'z7', 'z8'].every(i => !GMTMic.can(document.getElementById(i)))), w + ': الملاحظات والاسم والهاتف فيها · السرّ والمبلغ والباركود لأ');
    await pg.focus('#z1'); await pg.evaluate(() => { const e = document.getElementById('z1'); e.setSelectionRange(6, 6); }); await pg.waitForTimeout(80); await pg.click('#gmt-mic'); await pg.evaluate(() => { __say('أحمد', false); __say('أحمد الخطيب'); });
    ok(await pg.evaluate(() => document.getElementById('z1').value) === 'الزبون أحمد الخطيب بدّه بكرا', w + ': بالملاحظات بيكتب مكان المؤشّر وما بيمحي المكتوب');
    /* SH-F70: الأيقونة ظاهرة قبل أيّ كبسة بالاسم والملاحظة والهاتف — ومو ع السرّ والمبلغ والباركود · وبالملاحظة بتشتغل من مكانها بس */
    await pg.evaluate(() => document.activeElement.blur()); await pg.waitForTimeout(300);
    ok(await pg.evaluate(() => ['z1', 'z5', 'z6'].every(i => document.getElementById(i).__micHint) && ['z2', 'z3', 'z4', 'z7', 'z8'].every(i => !document.getElementById(i).__micHint)), w + ': أيقونة الميكروفون ظاهرة لحالها بكلّ خانة كتابة');
    { const t = await box('#z1'), n0 = await pg.evaluate(() => { document.activeElement.blur(); return __n; }); await pg.waitForTimeout(200); await pg.mouse.click(t.x + 19, t.y + 12); await pg.waitForTimeout(500); const n1 = await pg.evaluate(() => __n); await pg.evaluate(() => document.activeElement.blur()); await pg.waitForTimeout(200); await pg.mouse.click(t.x + 19, t.y + t.height - 21); await pg.waitForTimeout(150);
      ok(n1 === n0 && await pg.evaluate(() => __n) === n0 + 1, w + ': الملاحظة: كبسة فوق للكتابة، وكبسة عالأيقونة بتسمع'); if (SHOT) await pg.screenshot({ path: SHOT + '/mic_all_' + w + '.png' }); await pg.waitForTimeout(450); await pg.click('#gmt-mic'); await pg.waitForTimeout(100); }
    await pg.focus('#z6'); await pg.waitForTimeout(80); await pg.click('#gmt-mic'); await pg.evaluate(() => __say('٠٩٣٣ 111 222')); ok(await pg.evaluate(() => document.getElementById('z6').value) === '0933111222', w + ': الهاتف أرقام بس');
    await pg.focus('#z2'); await pg.waitForTimeout(200); ok(await pg.evaluate(() => getComputedStyle(document.getElementById('gmt-mic')).display) === 'none', w + ': كلمة السرّ ⇒ الزرّ بيختفي');
    await pg.focus('#z5'); await pg.waitForTimeout(80); await pg.click('#gmt-mic'); await pg.evaluate(() => __err('not-allowed')); ok(/اسمح للمتصفّح/.test(await pg.evaluate(() => document.getElementById('gmt-mic-tip').textContent)), w + ': ما في إذن ⇒ بيقول شو تعمل');
    ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ': ما وسّع الصفحة');
    const js = errs.filter(e => !/Failed to load|favicon|status of/.test(e)); ok(!js.length, w + ': بلا أخطاء ' + js.slice(0, 1)); await browser.close();
  }
  const s = await H.open('search.html', { init: SR, w: 390, h: 844, mobile: true, wait: 2500 }), i = await s.pg.evaluate(() => { const e = [...document.querySelectorAll('input')].find(x => x.offsetWidth && GMTMic.can(x)); if (!e) return ''; e.focus(); GMTMic.start(e); return document.getElementById('gmt-mic-tip').textContent; });
  ok(/نستمع إليكم/.test(i), 'صفحة الزبون: النصّ بالفصحى «' + i + '»'); await s.browser.close();
  const n = await H.open('inventory.html', { init: 'delete window.SpeechRecognition;delete window.webkitSpeechRecognition;window.SpeechRecognition=undefined;window.webkitSpeechRecognition=undefined;' + H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 4000 });
  ok(await n.pg.evaluate(() => !window.GMTMic && !document.getElementById('gmt-mic')), 'متصفّح بلا دعم ⇒ ما بيطلع شي'); await n.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
