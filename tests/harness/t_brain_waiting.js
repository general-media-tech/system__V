/* t_brain_waiting — (BRAIN-Y11) «شو ناطرني» ⇒ ملخّص اليوم وفيه: ديون فات موعدها · حجوزات · ملاحظات. قراءة بس، بلا ذكاء خارجي، وللإدارة */
const { H, mkRunner, resetBase } = require('./_inv_adv_lib.js');
const P = require('./brain_patterns.js');
const T = mkRunner('t_brain_waiting'), ok = T.ok;
(async () => {
  await resetBase();
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, wait: 5000 });
  let llm = 0; const writes = [];
  await pg.route(/functions\/v1\/gmt-brain/, r => { llm++; r.fulfill({ status: 200, contentType: 'application/json', body: '{"answer":"x"}' }); });
  await pg.route(/rest\/v1\/gmt_reservations/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ status: 'requested' }, { status: 'requested' }, { status: 'arrived' }]) }));
  await pg.route(/rest\/v1\/gmt_manual_debts/, r => { if (r.request().method() !== 'GET') writes.push(r.request().method()); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id: 1, direction: 'owed_to_me', person_name: 'أحمد', amount: 40, settled: false, due_date: '2020-01-01', created_at: '2019-12-01' }, { id: 2, direction: 'i_owe', person_name: 'سامر', amount: 15, settled: false, due_date: '2099-01-01', created_at: '2019-12-01' }]) }); });
  await pg.route(/rest\/v1\/rpc\/gmt_note/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, list: [{ id: 'a', body: 'x' }, { id: 'b', body: 'y' }] }) }));
  await pg.waitForFunction(() => window.GMTBrain && GMTBrain.ask, null, { timeout: 30000 });
  const first = await pg.evaluate(async () => String(await GMTBrain.ask('شو ناطرني')));
  ok(/ملخّص اليوم/.test(first) && /ديون إلك فات موعدها: 1/.test(first) && !/ديون عليك فات/.test(first), 'الدين اللي فات موعده بيبيّن، واللي لسا ما فات لأ');
  ok(/ناطرة عربون: 2/.test(first) && /وصلت قطعتها: 1/.test(first) && /ملاحظات مفتوحة: 2/.test(first), 'الحجوزات والملاحظات معدودة');
  ok(!/أحمد|سامر/.test(first), 'أعداد بلا أسماء');
  const bad = await pg.evaluate(async L => { const f = []; for (const q of L) if (!/ملخّص اليوم/.test(String(await GMTBrain.ask(q)))) f.push(q); return f; }, P.waitQ);
  ok(P.waitQ.length >= 100 && !bad.length, 'صيغ «شو ناطرني»: ' + (P.waitQ.length - bad.length) + '/' + P.waitQ.length + ' ' + bad.slice(0, 4).join(' ¦ '));
  const nb = await pg.evaluate(async L => { const f = []; for (const q of L) if (/ملخّص اليوم/.test(String(await GMTBrain.ask(q)))) f.push(q); return f; }, P.waitNot);
  ok(!nb.length, 'أسئلة تانية مو ملخّص: ' + nb.join(' ¦ '));
  ok(!writes.length, 'بلا كتابة على الديون ' + writes.join());
  ok(!errs.filter(e => /pageerror/.test(e)).length, 'بلا أخطاء صفحة ' + errs.slice(0, 2).join(' | '));
  await browser.close(); T.done();
})();
