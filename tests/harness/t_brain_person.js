/* t_brain_person — (ACC-F03) «شو عليه فلان»: من GMTDebts.everyone() ، محلّي، بلا ذكاء خارجي ولا سجلّ أسئلة */
const { H, mkRunner, resetBase } = require('./_inv_adv_lib.js');
const P = require('./brain_patterns.js');
const T = mkRunner('t_brain_person'), ok = T.ok;
(async () => {
  await resetBase();
  await H.call('/rest/v1/gmt_manual_debts', [{ person_name: 'بلال', direction: 'owed_to_me', amount: 40 }, { person_name: 'هادي', direction: 'i_owe', amount: 15 }, { person_name: 'عبيدة', direction: 'owed_to_me', amount: 25 }, { person_name: 'رؤى', direction: 'owed_to_me', amount: 12 }]);
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, wait: 5000 });
  let llm = 0, logged = 0;
  await pg.route(/functions\/v1\/gmt-brain/, r => { llm++; r.fulfill({ status: 200, contentType: 'application/json', body: '{"answer":"x"}' }); });
  await pg.route(/rest\/v1\/gmt_brain_log/, r => { if (r.request().method() === 'POST') logged++; r.fulfill({ status: 201, contentType: 'application/json', body: '[]' }); });
  await pg.waitForFunction(() => window.GMTBrain && GMTBrain.ask && window.GMTDebts, null, { timeout: 30000 });
  const want = { 'بلال': /40\$/, 'هادي': /15\$/, 'عبيدة': /25\$/, 'رؤى': /12\$/ };
  const got = await pg.evaluate(async L => { const out = []; for (const x of L) out.push(String(await GMTBrain.ask(x.q))); return out; }, P.personQ);
  const bad = P.personQ.filter((x, i) => !(/👤/.test(got[i]) && got[i].indexOf(x.n) >= 0 && want[x.n].test(got[i]))).map((x, i) => x.q);
  ok(P.personQ.length >= 100 && !bad.length, 'صيغ الأشخاص: ' + (P.personQ.length - bad.length) + '/' + P.personQ.length + ' ' + bad.slice(0, 3).join(' ¦ ') + ' ' + (bad.length ? got[0].slice(0, 120) : ''));
  ok(llm === 0, 'بلا ذكاء خارجي ' + llm);
  const nb = await pg.evaluate(async L => { const f = []; for (const x of L) if (/👤/.test(String(await GMTBrain.ask(x)))) f.push(x); return f; }, P.personNot);
  ok(!nb.length, 'جمل تانية ما بتطلّع بطاقة شخص: ' + nb.join(' ¦ '));
  logged = 0;
  await pg.evaluate(() => GMTBrain.open('شو عليه بلال'));
  await pg.locator('[data-bperson]').first().click({ timeout: 20000 }).catch(() => {});
  await pg.waitForTimeout(2500);
  ok(await pg.evaluate(() => [...document.querySelectorAll('[data-gmt-modal], .gd-sheet, [role="dialog"]')].some(e => e.id !== 'gmt-brain-panel' && /بلال/.test(e.textContent))), '«افتح صفحته» بتفتح صفحة الشخص');
  ok(logged === 0, 'ما انكتب بسجلّ الأسئلة ' + logged);
  ok(!errs.filter(e => /pageerror/.test(e)).length, 'بلا أخطاء صفحة ' + errs.slice(0, 2).join(' | '));
  await browser.close(); T.done();
})();
