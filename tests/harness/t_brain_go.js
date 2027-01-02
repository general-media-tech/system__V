/* t_brain_go — (BRAIN-Y10 · 6ت) «رجّع سامر الكاميرا» · «وين جهاز سامر» · «اعمل تسوية جرد»: العقل بيلاقي وبيفتح الشاشة، بلا ولا كتابة */
const { H, mkRunner, resetBase } = require('./_inv_adv_lib.js');
const P = require('./brain_patterns.js');
global.window = global.window || {}; require('../../gmt-brain-ops.js'); const O = global.window.GMTBrainOps;
const T = mkRunner('t_brain_go'), ok = T.ok;
(async () => {
  const run = q => O.isCommand(q) ? O.plan(q, []).ops[0] || {} : {};
  const bad = P.goQ.filter(x => { const r = run(x.q); return r.op !== x.op || (x.name && r.name !== x.name); });
  const per = {}; P.goQ.forEach(x => per[x.op] = (per[x.op] || 0) + 1);
  ok(Object.keys(per).length === 5 && Math.min(...Object.values(per)) >= 100 && !bad.length, 'الصيغ: ' + (P.goQ.length - bad.length) + '/' + P.goQ.length + ' ' + JSON.stringify(per) + ' ' + bad.slice(0, 4).map(x => x.q + ' ⇒ ' + JSON.stringify(run(x.q))).join(' ¦ '));
  const no = P.goNot.filter(q => /return|warranty|adjust|custmsg|damaged/.test(run(q).op || ''));
  ok(!no.length, 'جمل تانية ما بتنحسب: ' + no.join(' ¦ '));
  await resetBase();
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, wait: 5000 });
  const writes = []; let llm = 0;
  const json = b => ({ status: 200, contentType: 'application/json', body: JSON.stringify(b) });
  await pg.route(/functions\/v1\/gmt-brain/, r => { llm++; r.fulfill(json({ answer: 'x' })); });
  await pg.route(/rest\/v1\/invoices\?select=id,inv_number,customer_name,total,created_at/, r => { if (r.request().method() !== 'GET') writes.push('inv'); r.fulfill(json([{ id: 77, inv_number: 'H-12', customer_name: 'سامر', total: 90, created_at: '2026-12-01T10:00:00Z' }])); });
  await pg.route(/rest\/v1\/(invoices|gmt_orders|products)\b/, r => { if (r.request().method() !== 'GET') { writes.push('w'); return r.fulfill(json([])); } r.fallback(); });
  await pg.waitForFunction(() => window.GMTBrain && GMTBrain.ask, null, { timeout: 30000 });
  const ask = q => pg.evaluate(async q => String(await GMTBrain.ask(q)), q);
  let a = await ask('رجع سامر الكاميرا'); ok(/مرتجع/.test(a) && /pos\.html\?view=77&inv=H-12/.test(a) && /ما بيتسجّل شي/.test(a), 'مرتجع ⇒ فاتورة الزبون: ' + a.slice(0, 140));
  a = await ask('وين جهاز سامر'); ok(/orders\.html\?repairs=1/.test(a), 'وين جهاز سامر ⇒ طلبات الصيانة: ' + a.replace(/<[^>]+>/g, ' ').slice(0, 160));
  a = await ask('اعمل تسوية جرد'); ok(/inventory\.html\?settle=1/.test(a), 'تسوية جرد ⇒ شاشة التسوية: ' + a.replace(/<[^>]+>/g, ' ').slice(0, 160));
  a = await ask('دفعت للمورد 500'); ok(/purchase\.html\?aging=1/.test(a) && !/data-bk="amount"/.test(a), 'دفعة مورّد ⇒ ديون المورّدين');
  await pg.route(/rest\/v1\/gmt_orders\?select=id,name,status,created_at&name/, r => r.fulfill(json([{ id: 92, name: 'سامر', status: 'shipped', created_at: '2026-12-02T10:00:00Z' }])));
  a = await ask('ابعت لسامر رسالة انه طلبيته انشحنت'); ok(/رسالة للزبون/.test(a) && /orders\.html\?order=92/.test(a) && /زرّ الواتساب/.test(a) && !/wa\.me/.test(a), 'رسالة للزبون ⇒ أوردره: ' + a.replace(/<[^>]+>/g, ' ').slice(0, 120));
  await pg.route(/rest\/v1\/products\?select=id,name,price,group_name/, r => r.fulfill(json([{ id: 'p250', name: 'Canon 250D مع عدسة', price: 600, group_name: 'كاميرات', category: 'كاميرات', brand: 'Canon', alt_names: '' }])));
  a = await ask('سجل تالف كاميرا 250d'); ok(/inventory\.html\?pid=p250&view=edit/.test(a) && /قطعة تالفة/.test(a) && /السبب «قطعة تالفة»/.test(a) && !/data-bk="qty"/.test(a), 'تالف ⇒ الجرد: ' + a.replace(/<[^>]+>/g, ' ').slice(0, 160));
  let asked = '';
  await pg.route(/rest\/v1\/gmt_orders\?select=id,name/, r => { asked = decodeURIComponent(r.request().url()); r.fulfill(json([{ id: 91, name: 'سامر', status: 'shipped', created_at: '2026-12-01T10:00:00Z', is_deleted: false }])); });
  for (const q of ['أوردر سامر انشحن', 'افتح أوردر سامر']) {
    asked = ''; a = await ask(q);
    ok(/orders\.html\?order=91/.test(a) && /name=ilike/.test(asked) && !/نشحن|فتح/.test(asked), q + ' ⇒ أوردر سامر وزرّ «افتحه»: ' + a.replace(/<[^>]+>/g, ' ').slice(0, 90) + ' | ' + asked.split('name=')[1]);
  }
  ok(!writes.length && !llm && !errs.length, 'ولا كتابة ولا ذكاء خارجي ولا خطأ: ' + writes.length + '/' + llm + ' ' + errs.slice(0, 2).join(' ¦ '));
  await browser.close(); T.done();
})();
