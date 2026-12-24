// (CRIT · سجلّ الأخطاء «ضغطت «عقل النظام…» ولم يحدث شيء») جسم النافذة كان عليه onclick ⇒ لمسة على مكان فاضي جوّاها بتنحسب «زر بلا أثر» وبتطلع بلاغ كاذب
const H = require('./h.js'), fs = require('fs'), path = require('path');
let pass = 0, fails = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ✔', m); } else { fails++; console.log('  ✘', m); } };
(async () => {
  const R = path.join(__dirname, '../..'), bad = [];
  for (const f of fs.readdirSync(R).filter(x => /\.(html|js)$/.test(x) && !/btnindex|whatsnew/.test(x))) fs.readFileSync(path.join(R, f), 'utf8').split('\n').forEach((l, i) => { if (/<(div|section|form)\b[^>]*onclick="event\.stopPropagation\(\)"/.test(l)) bad.push(f + ':' + (i + 1)); });
  ok(!bad.length, 'ولا نافذة جسمها محسوب «زر»: ' + bad.join(' · '));
  await H.seed();
  const o = await H.open('home.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 3500 }), pg = o.pg;
  const rep = () => pg.evaluate(() => (localStorage.getItem('gmt_bugs_v3') || '').includes('بلا أثر'));
  /* شغل العقل بالخلفية بيتحسب «أثر» ⇒ منستنّى الهدوء قبل كلّ لمسة */
  const calm = () => pg.evaluate(() => new Promise(res => { let t = Date.now(); const t0 = t, m = new MutationObserver(() => { t = Date.now(); }); m.observe(document.documentElement, { childList: true, subtree: true, attributes: true, characterData: true }); let n = performance.getEntriesByType('resource').length; const i = setInterval(() => { const k = performance.getEntriesByType('resource').length; if (k !== n) { n = k; t = Date.now(); } if (Date.now() - t > 2300 || Date.now() - t0 > 14000) { clearInterval(i); m.disconnect(); localStorage.removeItem('gmt_bugs_v3'); res(); } }, 200); }));
  const tap = () => pg.evaluate(() => [...document.querySelectorAll('#gmt-brain-panel div')].find(x => /^مساعد داخلي/.test(x.textContent.trim()) && !x.children.length).click());
  await pg.click('[data-act="brain"]'); await pg.waitForSelector('#gmt-brain-panel');
  await calm(); await tap(); await pg.waitForTimeout(2500);
  ok(!(await rep()), 'لمسة على عنوان نافذة العقل ⇒ بلا بلاغ'); ok(await pg.evaluate(() => !!document.getElementById('gmt-brain-panel')), 'والنافذة بتضلّ مفتوحة');
  /* شاهد: لو رجع onclick على جسم النافذة بيرجع البلاغ الكاذب */
  await pg.evaluate(() => [...document.querySelectorAll('#gmt-brain-panel div')].find(x => /^مساعد داخلي/.test(x.textContent.trim()) && !x.children.length).parentNode.setAttribute('onclick', 'void 0'));
  await calm(); await tap(); await pg.waitForTimeout(2500); ok(await rep(), 'والكاشف لسّا بيمسك زرّ ميّت حقيقي');
  await pg.evaluate(() => { const p = document.getElementById('gmt-brain-panel'); p.dispatchEvent(new MouseEvent('click', { bubbles: true })); }); await pg.waitForTimeout(500); ok(await pg.evaluate(() => !document.getElementById('gmt-brain-panel')), 'الكبس برّا بيسكّرها');
  await o.browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
