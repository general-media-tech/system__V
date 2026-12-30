/* t_brain_resv — (STO-Y14) الحجوزات بالعقل: قراءة، زرّ الشاشة، بلا كتابة ولا ذكاء خارجي ولا سجلّ أسئلة، والجوّال ما بينعرض */
const { H, mkRunner, resetBase } = require('./_inv_adv_lib.js');
const P = require('./brain_patterns.js');
const T = mkRunner('t_brain_resv'), ok = T.ok;
(async () => {
  await resetBase();
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, wait: 5000 });
  let llm = 0, logged = 0; const writes = [];
  const ROWS = [{ name: 'أحمد', phone: '0933000111', item: 'كاميرا 700D', qty: 1, full_price: 250, deposit: 0, status: 'requested' }, { customer_name: 'سامر', product_name: 'فلاش 430', qty: 2, deposit: 36, status: 'reserved' }, { name: 'هادي', item: 'درون ميني', qty: 1, deposit: 80, status: 'arrived' }];
  await pg.route(/functions\/v1\/gmt-brain/, r => { llm++; r.fulfill({ status: 200, contentType: 'application/json', body: '{"answer":"x"}' }); });
  await pg.route(/rest\/v1\/gmt_brain_log/, r => { if (r.request().method() === 'POST') logged++; r.fulfill({ status: 201, contentType: 'application/json', body: '[]' }); });
  await pg.route(/rest\/v1\/gmt_reservations/, r => { if (r.request().method() !== 'GET') writes.push(r.request().method()); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ROWS) }); });
  await pg.waitForFunction(() => window.GMTBrain && GMTBrain.ask, null, { timeout: 30000 });
  const got = await pg.evaluate(async L => { const out = []; for (const x of L) out.push(String(await GMTBrain.ask(x.q))); return out; }, P.resvQ);
  const good = { all: a => /أحمد/.test(a) && /سامر/.test(a) && /هادي/.test(a), pend: a => /أحمد/.test(a) && !/سامر/.test(a), open: a => /orders\.html\?bres=1/.test(a), paid: a => /أحمد/.test(a) && /بإيدك/.test(a) };
  const bad = P.resvQ.filter((x, i) => !(good[x.k](got[i]) && /bres/.test(got[i]) && got[i].indexOf('0933000111') < 0)).map(x => x.q);
  ok(P.resvQ.length >= 100 && !bad.length, 'صيغ الحجوزات: ' + (P.resvQ.length - bad.length) + '/' + P.resvQ.length + ' ' + bad.slice(0, 4).join(' ¦ ') + (bad.length ? ' ⇒ ' + got[P.resvQ.findIndex(x => x.q === bad[0])].slice(0, 90) : ''));
  ok(llm === 0 && !writes.length, 'بلا ذكاء خارجي وبلا كتابة ' + llm + ' ' + writes.join());
  const nb = await pg.evaluate(async L => { const f = []; for (const x of L) if (/bres/.test(String(await GMTBrain.ask(x)))) f.push(x); return f; }, P.resvNot);
  ok(!nb.length, 'جمل تانية ما بتروح عالحجوزات: ' + nb.join(' ¦ '));
  logged = 0; await pg.evaluate(() => GMTBrain.open('مين حاجز مسبقاً')); await pg.waitForTimeout(3000);
  ok(logged === 0, 'ما انكتب بسجلّ الأسئلة ' + logged);
  ok(!errs.filter(e => /pageerror/.test(e)).length, 'بلا أخطاء صفحة ' + errs.slice(0, 2).join(' | '));
  /* صفحة الأوردرات بـ?bres=1 بتفتح لوحة الحجوزات لحالها */
  await pg.goto((await pg.evaluate(() => location.origin + location.pathname.replace(/[^/]*$/, ''))) + 'orders.html?bres=1').catch(() => {});
  await pg.waitForFunction(() => !/bres=1/.test(location.search) && /أحمد/.test(document.body.innerText), null, { timeout: 40000 }).catch(() => {});
  ok(await pg.evaluate(() => !/bres=1/.test(location.search) && /أحمد/.test(document.body.innerText)), 'الرابط بيفتح الحجوزات بالأوردرات');
  await browser.close(); T.done();
})();
