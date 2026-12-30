/* t_brain_stock — (BRAIN-Y10) «عدّل مخزون …» ⇒ بطاقة وفتح شاشة المنتج (بلا كتابة) · «شو صار بطلب فلان» ⇒ الأوردر مو المنتج */
const { H, mkRunner, resetBase } = require('./_inv_adv_lib.js');
const T = mkRunner('t_brain_stock'), ok = T.ok;
(async () => {
  await resetBase();
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, wait: 5000 });
  const writes = []; let llm = 0;
  await pg.route(/functions\/v1\/gmt-brain/, r => { llm++; r.fulfill({ status: 200, contentType: 'application/json', body: '{"answer":"x"}' }); });
  await pg.route(/rest\/v1\/products\?/, r => { if (r.request().method() !== 'GET') writes.push(r.request().method()); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id: 'p430', name: 'Flash Speedlite 430EX', price: 90, group_name: 'فلاشات', alt_names: 'فلاش 430' }]) }); });
  await pg.route(/rest\/v1\/gmt_orders/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ id: 'o1', name: 'أحمد الخطيب', status: 'shipped', shipping_company: 'القدموس', tracking_number: '778899', created_at: '2026-12-28T10:00:00Z', branch: 'حلب' }]) }));
  await pg.waitForFunction(() => window.GMTBrain && GMTBrain.ask, null, { timeout: 30000 });
  for (const q of ['عدل مخزون فلاش 430 بحلب', 'صار عنا 3 من فلاش 430']) {
    const a = await pg.evaluate(async q => String(await GMTBrain.ask(q)), q);
    ok(/data-bop-card="stock"/.test(a) && /Speedlite 430EX/.test(a) && /بتحفظ إنت/.test(a), q + ' ⇒ بطاقة وفيها المنتج');
  }
  const u = await pg.evaluate(() => GMTBrainOps.url ? GMTBrainOps.url({ op: 'stock', pid: 'p430' }) : null);
  ok(u === null || u === 'inventory.html?pid=p430&view=edit', 'الرابط لشاشة المنتج بس ' + u);
  const o = await pg.evaluate(async () => String(await GMTBrain.ask('شو صار بطلب أحمد')));
  ok(/أحمد الخطيب/.test(o) && /778899/.test(o), '«شو صار بطلب أحمد» بيجيب الأوردر');
  ok(llm === 0 && !writes.length, 'بلا ذكاء خارجي وبلا كتابة ' + llm + ' ' + writes.join());
  ok(!errs.filter(e => /pageerror/.test(e)).length, 'بلا أخطاء صفحة ' + errs.slice(0, 2).join(' | '));
  await browser.close(); T.done();
})();
