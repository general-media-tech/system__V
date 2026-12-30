/* t_brain_notes — (BRAIN-Y09) دفتر الملاحظات: انكتبت · انعرضت · انشطبت · بلا سجلّ أسئلة وبلا ذكاء خارجي (القاعدة مزيّفة) */
const { H, mkRunner, resetBase } = require('./_inv_adv_lib.js');
const P = require('./brain_patterns.js');
const T = mkRunner('t_brain_notes'), ok = T.ok;
(async () => {
  await resetBase();
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, wait: 5000 });
  let llm = 0, logged = 0, denied = false; const notes = []; let n = 0;
  await pg.route(/functions\/v1\/gmt-brain/, r => { llm++; r.fulfill({ status: 200, contentType: 'application/json', body: '{"answer":"x"}' }); });
  await pg.route(/rest\/v1\/gmt_brain_log/, r => { if (r.request().method() === 'POST') logged++; r.fulfill({ status: 201, contentType: 'application/json', body: '[]' }); });
  await pg.route(/rpc\/gmt_note/, r => { const b = JSON.parse(r.request().postData() || '{}'); if (b.p_op === 'add') notes.push({ id: 'n' + (++n), body: b.p.body, at: '2026-12-30T08:00:00Z', done: false }); if (b.p_op === 'done') notes.find(x => x.id === b.p.id).done = true;
    r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(denied ? { ok: false, why: 'staff_only' } : { ok: true, list: notes.filter(x => !x.done).slice(-50).reverse() }) }); });
  await pg.waitForFunction(() => window.GMTBrain && GMTBrain.ask, null, { timeout: 30000 });
  const ask = q => pg.evaluate(async x => String(await GMTBrain.ask(x)), q);
  const bad = [];
  for (const c of P.noteAdd) { const before = notes.length, a = await ask(c.q); if (notes.length !== before + 1 || notes[notes.length - 1].body !== c.body || !/انكتبت بدفترك/.test(a)) bad.push(c.q + ' ⇒ ' + (notes.length > before ? notes[notes.length - 1].body : a.slice(0, 50))); }
  ok(P.noteAdd.length >= 100 && !bad.length, 'صيغ «ملاحظة»: ' + (P.noteAdd.length - bad.length) + '/' + P.noteAdd.length + ' ' + bad.slice(0, 3).join(' ¦ '));
  const bl = []; for (const q of P.noteList) if (!/ملاحظاتك المفتوحة/.test(await ask(q))) bl.push(q);
  ok(!bl.length, 'عرض الدفتر: ' + bl.join(' ¦ '));
  const c0 = notes.length, nb = []; for (const q of P.noteNot) { const a = await ask(q); if (/انكتبت بدفترك|ملاحظاتك المفتوحة/.test(a)) nb.push(q); }
  ok(!nb.length && notes.length === c0, 'جمل تانية ما بتروح عالدفتر: ' + nb.join(' ¦ '));
  llm = 0; denied = true; ok(/للداخل بحسابه/.test(await ask('ملاحظاتي')), 'بلا جلسة ⇒ بيقول ادخل'); denied = false;
  /* من اللوحة: التذكير · الكتابة · زرّ «خلصت» · بلا سجلّ ولا ذكاء */
  notes.length = 0; notes.push({ id: 'z1', body: 'رجع 100 لدرعا', at: '2026-12-29T08:00:00Z' });
  await pg.evaluate(() => GMTBrain.open());
  await pg.waitForFunction(() => /عندك[\s\S]*ملاحظة مفتوحة/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
  ok(await pg.evaluate(() => /ملاحظة مفتوحة/.test(document.body.innerText)), 'تذكير عند فتح العقل');
  logged = 0;
  await pg.evaluate(() => GMTBrain.open('ملاحظاتي'));
  await pg.locator('[data-bnote-done="z1"]').first().click({ timeout: 15000 }).catch(() => {});
  await pg.waitForFunction(() => /انشطبت/.test(document.body.innerText), null, { timeout: 10000 }).catch(() => {});
  ok(notes[0].done === true, '«خلصت» بتشطب الملاحظة');
  await pg.evaluate(() => GMTBrain.open('ملاحظة: جوال سامر 0933000111'));
  await pg.waitForFunction(() => /انكتبت بدفترك/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {});
  await pg.waitForTimeout(800);
  ok(logged === 0 && llm === 0, 'الملاحظة ما انسجّلت بسجلّ الأسئلة ولا راحت لذكاء خارجي ' + logged + '/' + llm);
  ok(!(await pg.evaluate(() => !!document.querySelector('#gmt-brain-panel [data-ga-act="llm"]'))), 'بلا زرّ «اسأل الذكاء» تحت الملاحظة');
  ok(!errs.filter(e => /pageerror/.test(e)).length, 'بلا أخطاء صفحة ' + errs.slice(0, 2).join(' | '));
  await browser.close(); T.done();
})();
