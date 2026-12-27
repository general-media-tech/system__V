// (HOME-F19 · المالك seq 2943) مايك خانة البحث بالرئيسية: الكلام بينكتب بنافذة البحث وبيبحث، مو بالخانة الخلفية
const H = require('./h.js'); let bad = 0; const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); if (!c) bad = 1; };
const SR = `window.__n=0;window.webkitSpeechRecognition=window.SpeechRecognition=function(){const me=this;window.__sr=me;this.start=function(){window.__n++;me.on=1};this.stop=function(){if(me.on){me.on=0;me.onend&&me.onend()}};};window.__say=t=>{__sr.onresult({results:[[{transcript:t}]]});__sr.stop()};`;
(async () => {
  await H.seed();
  await Promise.all([[1100, false], [1366, false]].map(async ([w, mob]) => {
    const { browser, pg, errs } = await H.open('home.html', { init: SR + H.ADMIN_INIT, w, h: 850, mobile: mob, wait: 5000 });
    try {
      await pg.waitForFunction(() => { const q = document.getElementById('q'); return q && q.__micHint && q.offsetWidth; }, null, { timeout: 12000 });
      const b = await (await pg.$('#q')).boundingBox(); await pg.mouse.click(b.x + 19, b.y + b.height / 2); await pg.waitForTimeout(400);
      ok(await pg.evaluate(() => !!document.querySelector('#gmt-tsearch [data-ts-q]') && __n === 1), w + ': كبسة المايك ⇒ نافذة البحث فتحت وعم يسمع');
      await pg.evaluate(() => __say('مركز قيادة المشروع')); await pg.waitForTimeout(500);
      const r = await pg.evaluate(() => ({ in: document.querySelector('#gmt-tsearch [data-ts-q]').value, back: document.getElementById('q').value, first: (document.querySelector('#gmt-tsearch [data-ts-i="0"]') || {}).innerText || '', wins: document.querySelectorAll('#gmt-tsearch').length }));
      ok(r.in === 'مركز قيادة المشروع' && r.back === '' && r.wins === 1, w + ': انكتب بخانة النافذة والخلفية فاضية ' + JSON.stringify(r.in + '|' + r.back)); ok(/قيادة/.test(r.first), w + ': والنتيجة طلعت: ' + r.first.split('\n')[0]);
      ok(!errs.filter(e => !/favicon|ERR_|Failed to load resource/i.test(e)).length, w + ': بلا أخطاء JS');
      if (process.env.SHOT && w === 1366) await pg.screenshot({ path: process.env.SHOT });
    } finally { await browser.close(); }
  }));
  process.exit(bad);
})().catch(e => { console.log('✘ ' + e.message); process.exit(1); });
