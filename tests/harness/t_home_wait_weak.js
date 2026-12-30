// (HOME-F24) «ينتظرك الآن» عالنت الضعيف: آخر معروف بيبيّن فوراً مع وقته · ما بيقول «لا شيء» وهو ما قرا · ولا بيبيّن لشخص تاني
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed(); const o = await H.open('home.html', { init: H.ADMIN_INIT, w: 390, h: 844, wait: 1500 }), pg = o.pg;
  const T = () => pg.evaluate(() => { const s = document.getElementById('wait-slot'); return { t: s.textContent.replace(/\s+/g, ' '), n: s.querySelectorAll('.wr-i').length, old: s.querySelectorAll('.wr-i[data-old]').length, retry: !!s.querySelector('[data-wait-retry]'), sk: !!s.querySelector('.sk'), wide: s.scrollWidth > s.clientWidth + 1 }; });
  const until = async f => { let r; for (let k = 0; k < 40; k++) { r = await T(); if (f(r)) break; await pg.waitForTimeout(250); } return r; };
  /* نتحكّم بالقراءات: ok = 3 بنود فيهن شغل · part = نصّهن بيوقع · down = كلّهن · hang = ما بيرجعوا */
  const install = mode => pg.evaluate(mode => { window.__m = mode; const L = GMTNotify.items; L.forEach((it, i) => { it.run = () => window.__m === 'hang' ? new Promise(() => {}) : window.__m === 'down' || (window.__m === 'part' && i % 2) ? Promise.resolve({ err: 'net' }) : Promise.resolve({ n: window.__m === 'zero' ? 0 : i < 3 ? i + 2 : 0 }); }); }, mode);
  const fill = async mode => { await install(mode); await pg.waitForTimeout(50); };
  await pg.waitForFunction(() => window.GMTNotify && !document.querySelector('#wait-slot .sk') && document.getElementById('wait-slot').textContent, null, { timeout: 15000 });
  await pg.evaluate(() => localStorage.removeItem('gmt_home_wait')); await fill('down');
  await pg.evaluate(() => { const s = document.getElementById('wait-slot'); s.innerHTML = '<button data-x></button>'; return GMTNotify.collect().then(() => window.dispatchEvent(new CustomEvent('gmt-notify-count', { detail: { n: 0 } }))); });
  let r = await until(x => x.retry); ok(/ما قدرنا نقرا شي/.test(r.t) && !/لا شيء معلّق/.test(r.t) && r.retry, 'ما انقرا شي وما في ذاكرة ⇒ بيقولها صراحة: ' + r.t.slice(0, 90));
  await fill('ok'); await pg.click('[data-wait-retry]'); r = await until(x => x.n === 3); ok(r.n === 3 && !r.retry && !/النت ضعيف/.test(r.t), '«جرّب من جديد» والنت رجع ⇒ البنود التلاتة بلا تنبيه');
  await pg.evaluate(() => { const c = JSON.parse(localStorage.getItem('gmt_home_wait')); Object.keys(c.v).forEach(k => { c.v[k][1] -= 5 * 60000; }); localStorage.setItem('gmt_home_wait', JSON.stringify(c)); });
  const again = m => pg.evaluate(m => { window.__m = m; return GMTNotify.collect().then(() => window.dispatchEvent(new CustomEvent('gmt-notify-count', { detail: { n: 0 } }))); }, m);
  await again('down'); r = await T(); ok(r.n === 3 && r.old === 3 && /النت ضعيف/.test(r.t) && /قبل 5 د/.test(r.t) && r.retry, 'النت وقع ⇒ آخر معروف بوقته: ' + r.t.slice(-90)); ok(!r.wide, 'بلا طفح عالموبايل');
  await again('part'); r = await T(); ok(r.n === 3 && r.old === 1, 'نصّهن وصل ⇒ الجديد جديد والباقي آخر معروف (' + r.old + ')');
  await again('zero'); r = await T(); ok(r.n === 0 && /لا شيء معلّق الآن/.test(r.t) && !r.retry, 'انقرا كلّشي وما في شي ⇒ «لا شيء معلّق الآن»');
  /* فتحة جديدة والنت معلّق: من الذاكرة فوراً بلا هيكل فاضي */
  await again('ok'); await pg.route(/supabase\.co\/|127\.0\.0\.1:8197/, () => {}); await pg.reload({ waitUntil: 'domcontentloaded' });
  r = await until(x => x.n > 0); ok(r.n === 3 && !r.sk && /عم يتحدّث/.test(r.t), 'فتحة جديدة والنت معلّق ⇒ بيبيّن فوراً: ' + r.t.slice(-60));
  /* شخص تاني على نفس الجهاز */
  await pg.evaluate(() => { const c = JSON.parse(localStorage.getItem('gmt_home_wait')); c.who = 'S|غيره|x'; localStorage.setItem('gmt_home_wait', JSON.stringify(c)); }); await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(2500); r = await T(); ok(r.n === 0, 'محفوظ لشخص تاني ⇒ ما بيبيّن');
  const e = o.errs.filter(x => !/Failed to|favicon|status of|ERR_/.test(x)); ok(!e.length, 'بلا أخطاء ' + e.slice(0, 1)); await o.browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 300)); process.exit(1); });
