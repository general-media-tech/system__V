/* t_brain_invoice — (BRAIN-Y10) «ورجيني/رجّع فاتورة N»: زرّ تفاصيلها بنقطة البيع، قراءة بس، بلا ذكاء خارجي ولا سجلّ أسئلة، والموظّف فرعه بس */
const { H, mkRunner, resetBase } = require('./_inv_adv_lib.js');
const P = require('./brain_patterns.js');
const T = mkRunner('t_brain_invoice'), ok = T.ok;
(async () => {
  await resetBase();
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, wait: 5000 });
  let llm = 0, logged = 0; const writes = [], urls = [];
  const ROWS = [{ id: 'aaa-1', inv_number: '12 30-12-2026#123456', branch_name: 'حلب', total: 55, currency: 'USD', created_at: '2026-12-01T10:00:00Z', customer_name: 'أحمد' }];
  await pg.route(/functions\/v1\/gmt-brain/, r => { llm++; r.fulfill({ status: 200, contentType: 'application/json', body: '{"answer":"x"}' }); });
  await pg.route(/rest\/v1\/gmt_brain_log/, r => { if (r.request().method() === 'POST') logged++; r.fulfill({ status: 201, contentType: 'application/json', body: '[]' }); });
  await pg.route(/rest\/v1\/invoices\?/, r => { const u = decodeURIComponent(r.request().url()); if (r.request().method() !== 'GET') writes.push(r.request().method()); urls.push(u); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(/inv_number\.eq\.12,/.test(u) ? ROWS : []) }); });
  await pg.waitForFunction(() => window.GMTBrain && GMTBrain.ask, null, { timeout: 30000 });
  const got = await pg.evaluate(async L => { const out = []; for (const x of L) out.push(String(await GMTBrain.ask(x.q))); return out; }, P.invQ);
  const bad = P.invQ.map((x, i) => ({ x, a: got[i] })).filter(o => !(/pos\.html\?view=aaa-1&(?:amp;)?inv=12/.test(o.a) && /أحمد/.test(o.a) && /بكبستك/.test(o.a) === o.x.ret));
  ok(P.invQ.length >= 100 && !bad.length, 'صيغ الفاتورة: ' + (P.invQ.length - bad.length) + '/' + P.invQ.length + ' ' + bad.slice(0, 4).map(o => o.x.q).join(' ¦ ') + (bad.length ? ' ⇒ ' + bad[0].a.slice(0, 120) : ''));
  ok(llm === 0 && !writes.length, 'بلا ذكاء خارجي وبلا كتابة ' + llm + ' ' + writes.join());
  urls.length = 0;
  const nb = await pg.evaluate(async L => { const f = []; for (const x of L) if (/pos\.html\?view=/.test(String(await GMTBrain.ask(x)))) f.push(x); return f; }, P.invNot);
  ok(!nb.length, 'جمل تانية ما بتفتح فاتورة: ' + nb.join(' ¦ '));
  const none = await pg.evaluate(async () => String(await GMTBrain.ask('افتح فاتورة 99')));
  ok(/ما لقيت/.test(none), 'رقم مو موجود ⇒ بيقول ما لقيت');
  logged = 0; await pg.evaluate(() => GMTBrain.open('افتح فاتورة 12')); await pg.waitForTimeout(3000);
  ok(logged === 0, 'ما انكتب بسجلّ الأسئلة ' + logged);
  ok(!errs.filter(e => /pageerror/.test(e)).length, 'بلا أخطاء صفحة ' + errs.slice(0, 2).join(' | '));
  await browser.close(); T.done();
})();
