// (NOTIF-F07 · نفس POS-F46) «اليوم» = يوم دمشق بكلّ مكان: الساعة 01:30 بدمشق وUTC لسّا باليوم اللي قبله
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const o = await H.open('home.html', { init: H.ADMIN_INIT + ";localStorage.setItem('gmt_boxcount_seen','1');", wait: 2500 }), pg = o.pg, asked = [];
  pg.on('request', r => { const u = decodeURIComponent(r.url()); if (/due_date|eta=lt/.test(u)) asked.push(u); });
  await pg.evaluate(async () => { for (const f of ['gmt-quotes.js', 'gmt-jamiya.js']) await new Promise((a, b) => { const s = document.createElement('script'); s.src = f; s.onload = a; s.onerror = b; document.head.appendChild(s); }); });
  const T = Date.UTC(2099, 2, 4, 22, 30);   /* 5 آذار 01:30 بدمشق */
  const r = await pg.evaluate(async T => {
    const real = Date.now; Date.now = () => T; if (window.GMTClock) { GMTClock.now = () => new Date(T); }
    const q = GMTQuotes.due([{ status: 'open', follow_up_at: '2099-03-05' }]).length;
    if (window.GMTNotify) { const it = GMTNotify.visibleItems(); for (const x of it) if (x.run && /debt|ship|po/.test(x.id)) { try { await x.run(); } catch (_) {} } }
    Date.now = real; return { q, today: GMTClock.today() };
  }, T);
  await pg.waitForTimeout(500);
  ok(r.today === '2099-03-05', 'GMTClock: ' + r.today); ok(r.q === 1, 'عرض سعر موعد متابعته اليوم بيبيّن من أوّل اليوم');
  ok(asked.some(u => /due_date=lt\.2099-03-05/.test(u)) && asked.some(u => /due_date=gte\.2099-03-05&due_date=lte\.2099-03-08/.test(u)), 'تنبيه الديون: اليوم 5 آذار و٣ أيّام بعده');
  ok(asked.filter(u => /2099/.test(u)).every(u => !/2099-03-04/.test(u)), 'ولا سؤال بيوم مبارح (' + asked.filter(u => /2099/.test(u)).length + ')');
  await o.browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
