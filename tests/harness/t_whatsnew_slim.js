// (SH-Y11) «شو الجديد» الخفيف: العدّ والنقاط متل ما كانوا · النافذة بتفتح فوراً وشرح القديم بيلحقها حرفياً · بلا نت ⇒ العناوين بتضلّ ورسالة واضحة
const H = require('./h.js'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  const src = fs.readFileSync(path.join(R, 'gmt-whatsnew.js'), 'utf8'), old = fs.readFileSync(path.join(R, 'gmt-whatsnew-old.js'), 'utf8'), g = {}; new Function('window', old)(g); const F = {}; g.GMT_WN_OLD.forEach(n => { F[n.v + '|' + n.t] = n; }); const fu = r => F[r[0] + '|' + r[3]];
  const S = JSON.parse(/^  var SLIM = (\[.*\]);$/m.exec(src)[1]); ok(S.length > 0 && S.every(r => fu(r) && fu(r).d && JSON.stringify(fu(r).go || null) === JSON.stringify(r[5] || null) && JSON.stringify(fu(r).pages || []) === JSON.stringify(r[4])), 'كلّ عنوان إله شرحه الكامل بالملفّ القديم، ونفس الصفحات و«جرّبها» (' + S.length + ')');
  await H.seed(); const OLDEST = S[S.length - 1][0] - 1;
  const o = await H.open('home.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 3500 }), pg = o.pg; let hits = 0, cut = true;
  await o.ctx.route(/gmt-whatsnew-old\.js/, r => { hits++; if (cut) r.abort(); else setTimeout(() => r.continue(), 1200); });
  const A = await pg.evaluate(() => ({ n: GMTWhatsNew.news.length, top: Math.max(...GMTWhatsNew.news.map(x => x.v)), slim: GMTWhatsNew.news.filter(x => x.slim).length, home: 0 })); A.home = await pg.evaluate(v => { localStorage.setItem('gmt_whatsnew_seen', String(v)); const d = document.createElement('div'); d.innerHTML = GMTWhatsNew.homeCard(); return d.querySelector('.gwn-n').textContent; }, OLDEST);
  ok(A.slim === S.length && +A.home === A.n && hits === 0, 'العدّ بالرئيسية فيه الكلّ، وبلا تحميل القديم ' + JSON.stringify(A));
  await pg.evaluate(() => { document.querySelectorAll('#gmt-wn-ov').forEach(x => x.remove()); GMTWhatsNew.open(); }); await pg.waitForTimeout(900);
  const b = await pg.evaluate(() => ({ cards: document.querySelectorAll('#gmt-wn-body > div').length, t: document.getElementById('gmt-wn-body').innerText })); ok(b.cards === A.n && /تأكّد من النت/.test(b.t) && b.t.includes(S[0][3].replace(/\*\*/g, '')), 'بلا نت ⇒ كلّ العناوين ظاهرة ورسالة واضحة (' + b.cards + ')');
  cut = false; await pg.evaluate(() => { document.getElementById('gmt-wn-ov').remove(); GMTWhatsNew.open(); }); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => /لحظة…/.test(document.getElementById('gmt-wn-body').innerText) && document.querySelectorAll('#gmt-wn-body > div').length > 100), 'النافذة بتفتح فوراً والشرح جاي'); await pg.waitForFunction(() => !document.querySelector('[data-wn-d]'), null, { timeout: 15000 }).catch(() => {});
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
  const c = await pg.evaluate(v => { const n = GMTWhatsNew.news.find(x => x.v === v[0] && x.t === v[3]); return { left: document.querySelectorAll('[data-wn-d]').length, d: n.d, slim: n.slim, t: document.getElementById('gmt-wn-body').innerText.replace(/\s+/g, ' ') }; }, S[0]);
  ok(!c.left && !c.slim && c.d === fu(S[0]).d && c.t.includes(c.d.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim().slice(0, 60)), 'وصل الشرح حرفياً لكلّ بطاقة');
  ok(await pg.evaluate(() => { const L = GMTWhatsNew.news.map(x => x.v + '|' + x.t); return new Set(L).size === L.length; }), 'ولا بطاقة مكرّرة');
  const E = o.errs.filter(x => !/Failed to load|status of|ERR_/.test(x)); ok(!E.length, 'بلا أخطاء ' + E.slice(0, 2).join('|').slice(0, 200));
  await o.browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
