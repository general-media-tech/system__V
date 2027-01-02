// SH-F77 — مراقب الجلسة: جلسة قديمة ما بتنعاد، والإرسال مرّة لكلّ جديد.
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed(); const old = { session: 'IOLD', started: Date.now() - 39 * 864e5, steps: [{ t: 1, i: 'x', x: 'قديم' }], writes: [{ verified: false }, { verified: false }], silent: [{ kind: 'net_fail', msg: 'قديم' }], slow: [], feats: [] };
  const o = await H.open('robots.txt', { init: H.ADMIN_INIT, w: 390, h: 844, wait: 100 }), pg = o.pg, R = [];
  await o.ctx.route(/\/rest\/v1\/inspector_sessions/, r => { if (r.request().method() === 'POST') R.push(JSON.parse(r.request().postData())); return r.fulfill({ status: 201, headers: { 'access-control-allow-origin': '*' }, body: '' }); });
  await pg.evaluate(x => localStorage.setItem('gmt_inspect3_orders.html', JSON.stringify(x)), old);
  await pg.goto(H.BASE + 'orders.html', { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => window.GMTInspect); await pg.waitForTimeout(2500);
  const st = () => pg.evaluate(() => JSON.parse(localStorage.getItem('gmt_inspect3_orders.html'))); let s = await st();
  ok(s.session !== 'IOLD' && !s.silent.some(x => x.msg === 'قديم') && !s.writes.some(x => x.verified === false), 'جلسة عمرها ٣٩ يوم ⇒ بتبلّش وحدة جديدة نضيفة ' + JSON.stringify([s.session.slice(0, 4), s.writes.length, s.silent.length]));
  await pg.evaluate(() => { window.dispatchEvent(new Event('pagehide')); window.dispatchEvent(new Event('beforeunload')); }); await pg.waitForTimeout(600);
  ok(R.length === 1 && R[0].writes_failed === 0 && R[0].duration_min < 5, 'الخروج ⇒ تقرير واحد (كانوا اتنين) وبأرقام اليوم: ' + JSON.stringify(R.map(x => [x.writes_failed, x.duration_min])));
  await pg.evaluate(() => window.dispatchEvent(new Event('pagehide'))); await pg.waitForTimeout(400); ok(R.length === 1, 'ما صار شي جديد ⇒ ما بينعاد');
  const id = s.session; await pg.goto(H.BASE + 'orders.html', { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => window.GMTInspect); await pg.waitForTimeout(1500); s = await st();
  ok(s.session === id && s.steps.length >= 2, 'تحديث الصفحة بنفس اليوم ⇒ نفس الجلسة بتكمّل');
  await o.browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
