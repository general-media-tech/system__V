/* t_brain_center — (6ت) «قديش باقي عند المركز» وأخواتها: محلّي، بيعرض زرّ الشاشة، بلا ذكاء خارجي ولا كتابة */
const { H, mkRunner, resetBase } = require('./_inv_adv_lib.js');
const P = require('./brain_patterns.js');
const T = mkRunner('t_brain_center'), ok = T.ok;
(async () => {
  await resetBase();
  const { browser, pg } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, wait: 5000 });
  let llm = 0; const ops = [];
  await pg.route(/functions\/v1\/gmt-brain/, r => { llm++; r.fulfill({ status: 200, contentType: 'application/json', body: '{"answer":"x"}' }); });
  await pg.route(/rpc\/gmt_center/, r => { const b = JSON.parse(r.request().postData() || '{}'); ops.push(b.p_op); r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }); });
  await pg.waitForFunction(() => window.GMTBrain && GMTBrain.ask && window.GMTCenter, null, { timeout: 30000 });
  const bad = await pg.evaluate(async L => { const f = []; for (const x of L) { const a = String(await GMTBrain.ask(x)); if (!/data-bcen="admin"/.test(a) || !/ما في مراكز معتمدة لسّا/.test(a)) f.push(x + ' ⇒ ' + a.slice(0, 60)); } return f; }, P.centerQ);
  ok(P.centerQ.length >= 100 && !bad.length, 'صيغ المركز: ' + (P.centerQ.length - bad.length) + '/' + P.centerQ.length + ' ' + bad.slice(0, 3).join(' ¦ '));
  ok(llm === 0 && ops.every(o => o === 'list'), 'بلا ذكاء خارجي وبلا أيّ عملية غير القراءة ' + llm);
  const hit = await pg.evaluate(async L => { const f = []; for (const x of L) if (/data-bcen/.test(String(await GMTBrain.ask(x)))) f.push(x); return f; }, P.centerNot);
  ok(!hit.length, 'جمل مو عن المراكز ما بتفتحها: ' + hit.join(' ¦ '));
  await pg.evaluate(() => GMTBrain.open('قديش باقي عند المركز'));
  await pg.locator('[data-bcen="admin"]').first().click({ timeout: 20000 }).catch(() => {});
  await pg.waitForFunction(() => /المراكز المعتمدة[\s\S]*مركز جديد/.test(document.body.innerText), null, { timeout: 20000 }).catch(() => {});
  const top = await pg.evaluate(() => { const h = [...document.querySelectorAll('h3')].find(e => e.textContent.trim() === 'مركز جديد'); if (!h) return 'ما انفتحت'; h.scrollIntoView({ block: 'center' }); const r = h.getBoundingClientRect(), el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return el === h || h.contains(el) ? 'فوق' : 'تحت العقل'; });
  ok(top === 'فوق', 'الزرّ بيفتح شاشة المراكز فوق العقل: ' + top);
  await browser.close(); T.done();
})();
