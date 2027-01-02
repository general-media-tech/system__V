/* t_brain_voucher — (6ت) «قديش باقي بقسيمة …»: قراءة محلّية بلا ذكاء خارجي، والجوّال ما بيبقى بذاكرة المحادثة */
const { H, mkRunner, resetBase } = require('./_inv_adv_lib.js');
const P = require('./brain_patterns.js');
const T = mkRunner('t_brain_voucher'), ok = T.ok;
(async () => {
  await resetBase();
  const { browser, pg } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, wait: 5000 });
  let llm = 0, asked = [];
  await pg.route(/functions\/v1\/gmt-brain/, r => { llm++; r.fulfill({ status: 200, contentType: 'application/json', body: '{"answer":"x"}' }); });
  await pg.route(/rpc\/gmt_voucher_find/, r => { asked.push(JSON.parse(r.request().postData() || '{}').p_q); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, list: String(asked[asked.length - 1]).slice(-9) === '933000111' ? [{ code: 'V-TEST1', name: 'زبون تجربة', balance: 40 }, { code: 'V-TEST2', balance: 2.5 }] : [] }) }); });
  await pg.waitForFunction(() => window.GMTBrain && GMTBrain.ask, null, { timeout: 30000 });
  const ask = q => pg.evaluate(async x => String(await GMTBrain.ask(x)), q);
  for (const q of ['قديش باقي بقسيمة 0933000111', 'رصيد القسيمة 0933000111', 'شو رصيد الكوبون تبع 0933000111؟', 'كم ضل بقسايم 0933 000 111']) {
    const a = await ask(q); ok(/42\.5\$/.test(a) && /V-TEST1/.test(a), q + ' ⇒ ' + a.slice(0, 80));
  }
  ok(/ما في قسيمة فيها رصيد/.test(await ask('رصيد قسيمة V-NOPE1')), 'رمز بلا رصيد');
  ok(/اكتبلي رقم القسيمة/.test(await ask('قديش باقي بالقسيمة')), 'بلا رقم ⇒ بيسأل عن الرقم');
  const bad = await pg.evaluate(async L => { const f = []; for (const x of L) { const a = String(await GMTBrain.ask(x)); if (!/42\.5\$|ما في قسيمة فيها رصيد/.test(a)) f.push(x); } return f; }, P.voucherQ);
  ok(P.voucherQ.length >= 100 && !bad.length, 'صيغ رصيد القسيمة: ' + (P.voucherQ.length - bad.length) + '/' + P.voucherQ.length + ' ' + bad.slice(0, 3).join(' ¦ '));
  ok(llm === 0 && asked.indexOf('V-NOPE1') >= 0, 'بلا ذكاء خارجي ' + llm);
  await browser.close(); T.done();
})();
