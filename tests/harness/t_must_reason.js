// (SH-Y02) السبب الإلزامي: كبسة وحدة · «.» و«44» ما بينقبلوا · والسبب بيوصل لسطر السجلّ نفسه
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '✔ ' : '✘ ') + m); if (c) pass++; else fails++; };
const dump = async t => ((await H.call('/__dump', undefined, 'GET'))[t] || []);
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_manual_debts', { id: 'dbt-1', direction: 'owed_to_me', person_name: 'شخص تجربة', amount: 50, voided: false });
  await H.call('/rest/v1/gmt_orders', { id: 9001, serial_code: 'T-9001', name: 'زبون تجربة', phone: '0999000111', status: 'pending', price: 10 });
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, wait: 5000 });
  const W = ms => pg.waitForTimeout(ms), box = pg.locator('.gmtask-bx, [class*="gmtask"][role="dialog"]').last();
  /* ① النافذة */
  await pg.evaluate(() => { window.__r = 'open'; GMTAsk.prompt('ليش؟', { must: true, suggest: ['مكرّر', 'انسجّل بالغلط'] }).then(v => { window.__r = v; }); }); await W(400);
  const okB = pg.locator('.gmtask-ft .pri').last(), inp = pg.locator('input.gmtask-in').last(), er = pg.locator('[data-gmtask-must]').last();
  for (const bad of ['', '.', '44', '....', 'بببب', ' - ']) {
    await inp.fill(bad); await okB.click(); await W(80);
    ok(await pg.evaluate(() => window.__r) === 'open' && /سبب/.test(await er.textContent()), '«' + bad + '» مرفوض والنافذة مفتوحة وبتشرح');
  }
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/must1.png' });
  await pg.locator('[data-gmtask-suggest] button', { hasText: 'مكرّر' }).last().click();
  ok(await er.textContent() === '', 'كبسة على سبب جاهز ⇒ التنبيه راح');
  await okB.click(); await W(300);
  ok(await pg.evaluate(() => window.__r) === 'مكرّر', 'السبب الجاهز انقبل');
  ok(await pg.evaluate(() => ['DHL', 'رجع', 'غلط بالرقم 5', 'falsch'].every(GMTAsk.realReason)), 'أسباب قصيرة حقيقية مقبولة');
  await pg.evaluate(() => { window.__r = 'open'; GMTAsk.prompt('عادي؟').then(v => { window.__r = v; }); }); await W(300);
  await pg.locator('input.gmtask-in').last().fill('44'); await pg.locator('.gmtask-ft .pri').last().click(); await W(300);
  ok(await pg.evaluate(() => window.__r) === '44', 'النوافذ العادية (بلا must) متل ما كانت');
  await pg.evaluate(() => { window.__r = 'open'; GMTAsk.prompt('ليش؟', { must: true }).then(v => { window.__r = v; }); }); await W(300);
  await pg.keyboard.press('Escape'); await W(300);
  ok(await pg.evaluate(() => window.__r) === null, 'إلغاء ⇒ ولا شي بيصير');
  /* ② حذف أوردر */
  await pg.evaluate(() => { requestConfirm(9001, 'delete'); }); await W(700);
  const md = pg.locator('#deleteReasonModal');
  ok(await md.isVisible(), 'نافذة سبب الحذف طلعت');
  await pg.locator('#deleteReasonInput').fill('.'); await md.getByRole('button', { name: /تأكيد الحذف/ }).click(); await W(400);
  ok(await md.isVisible() && (await dump('gmt_orders')).some(o => o.id == 9001), '«.» ما بتحذف الأوردر');
  await md.getByRole('button', { name: 'أوردر مكرّر' }).click();
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/must2.png' });
  await md.getByRole('button', { name: /تأكيد الحذف/ }).click(); await W(1800);
  ok(!(await dump('gmt_orders')).some(o => o.id == 9001), 'الأوردر انحذف');
  await pg.evaluate(() => GMTOpLog.flush()); await W(400);
  let a = (await dump('gmt_audit')).filter(x => x.action === 'delete:gmt_orders');
  ok(a.length === 1 && a[0].reason === 'أوردر مكرّر', 'السبب وصل لسطر السجلّ: ' + JSON.stringify(a.map(x => x.reason)));
  ok((await dump('gmt_trash')).some(t => /أوردر مكرّر/.test(t.label || '')), 'وبسلّة المحذوفات كمان');
  /* ③ إبطال: السبب من حقله */
  await pg.evaluate(async () => { const d = GMT_DB.MAIN; const h = { apikey: d.key, 'Content-Type': 'application/json' };
    await fetch(d.url + '/rest/v1/gmt_manual_debts?id=eq.dbt-1', { method: 'PATCH', headers: h, body: JSON.stringify({ voided: true, void_reason: 'مكرّر' }) });
    await fetch(d.url + '/rest/v1/gmt_manual_debts?id=eq.dbt-1', { method: 'PATCH', headers: h, body: JSON.stringify({ amount: 60 }) }); await GMTOpLog.flush(); }); await W(500);
  a = (await dump('gmt_audit')).filter(x => x.entity === 'gmt_manual_debts');
  ok(a.length === 2 && a[0].reason === 'مكرّر' && !a[1].reason, 'إبطال ⇒ سببه بخانة السبب · تعديل عادي ⇒ بلا سبب مخترع: ' + JSON.stringify(a.map(x => x.reason)));
  const E = errs.filter(x => !/status of 400/.test(x));   /* فحص المكدّس __probe__ متل t_oplog_before */
  ok(!E.length, 'بلا أخطاء: ' + E.slice(0, 3).join(' | '));
  await browser.close();
  console.log(`\nنجح ${pass} | فشل ${fails}`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
