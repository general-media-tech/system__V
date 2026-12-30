/* t_brain_parcel — (6ت · س3229/3231) «وصلني طرد» · «وصل مع الطرد …» · «كرتونة فاضية» · «شو ناقص X بالعلبة» · «ليش ما إجا إشعار DHL»: قراءة بس، بلا ذكاء خارجي ولا سجلّ أسئلة */
const { H, mkRunner, resetBase } = require('./_inv_adv_lib.js');
const P = require('./brain_patterns.js');
const M = require('../../gmt-brain-parcel.js');
const T = mkRunner('t_brain_parcel'), ok = T.ok;
(async () => {
  const bad = P.parcelQ.filter(x => (M.intent(x.q) || {}).kind !== x.k);
  const per = {}; P.parcelQ.forEach(x => per[x.k] = (per[x.k] || 0) + 1);
  ok(Object.keys(per).length === 6 && Math.min(...Object.values(per)) >= 100 && !bad.length, 'الصيغ: ' + (P.parcelQ.length - bad.length) + '/' + P.parcelQ.length + ' ' + bad.slice(0, 4).map(x => x.q + ' ⇒ ' + JSON.stringify(M.intent(x.q))).join(' ¦ '));
  const no = P.parcelNot.filter(q => M.intent(q)); ok(!no.length, 'جمل تانية ما بتنحسب طرود: ' + no.map(q => q + ' ⇒ ' + M.intent(q).kind).join(' ¦ '));
  await resetBase();
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, wait: 5000 });
  let llm = 0, logged = 0; const writes = [];
  const json = b => ({ status: 200, contentType: 'application/json', body: JSON.stringify(b) });
  const old = new Date(Date.now() - 6 * 864e5).toISOString();
  const PARC = [{ title: 'فلاش كانون', status: 'bought', carrier: 'dhl', tracking: '358112843577', bought_at: old, created_at: old, auto_code: null, auto_event: null },
    { title: 'قاعدة فلاش', status: 'transit', carrier: 'hermes', tracking: '53357169400342', bought_at: old, created_at: old, auto_code: 'InTransit', auto_event: null }];
  const PRODS = [{ id: '11111111-1111-1111-1111-111111111111', name: 'DJI Avata 360 — Fly More Combo', group_name: 'درون', category: 'درون', brand: 'DJI', alt_names: 'افاتا 360', specs: { 'ما في العلبة': 'الطائرة · 3 بطاريات · مفك' } }];
  await pg.route(/functions\/v1\/gmt-brain/, r => { llm++; r.fulfill(json({ answer: 'x' })); });
  await pg.route(/rest\/v1\/gmt_brain_log/, r => { if (r.request().method() === 'POST') logged++; r.fulfill({ status: 201, contentType: 'application/json', body: '[]' }); });
  await pg.route(/rest\/v1\/gmt_eu_parcels/, r => { if (r.request().method() !== 'GET') writes.push('parcel'); const u = decodeURIComponent(r.request().url()); r.fulfill(json(PARC.filter(s => !/carrier=eq\.dhl/.test(u) || s.carrier === 'dhl').filter(s => { const m = /tracking=ilike\.\*(\d+)\*/.exec(u); return !m || s.tracking.includes(m[1]); }))); });
  await pg.route(/rest\/v1\/products\?/, r => { if (r.request().method() !== 'GET') writes.push('product'); r.fulfill(json(PRODS)); });
  await pg.waitForFunction(() => window.GMTBrain && GMTBrain.ask, null, { timeout: 30000 });
  const ask = q => pg.evaluate(async q => String(await GMTBrain.ask(q)), q);
  let a = await ask('وصلني طرد كذا اليوم'); ok(/أيّ طرد وصلك/.test(a) && /purchase\.html\?eu=1/.test(a) && /فلاش كانون/.test(a), 'وصلني طرد ⇒ الطرود وزرّ الاستلام');
  a = await ask('وصلني طرد 53357169400342'); ok(/لقيتها/.test(a) && /قاعدة فلاش/.test(a) && /scan=53357169400342/.test(a), 'برقم التتبّع ⇒ الطرد نفسه');
  a = await ask('وصل مع الطرد 5 ستاند فلاش'); ok(/5 ستاند فلاش/.test(a) && /data-bnote-run="ملاحظة: /.test(a) && /عدّل مخزون/.test(a), 'وصل مع الطرد');
  a = await ask('انحطّت كرتونة فاضية لفلاش'); ok(/data-bnote-run="ملاحظة: /.test(a) && /ما بيتغيّر/.test(a), 'كرتونة ⇒ زرّ ملاحظة بس');
  a = await ask('شو ناقص الأفاتا 360 بالعلبة؟'); ok(/3 بطاريات/.test(a) && /مفك/.test(a), 'محتويات العلبة من المواصفات: ' + a.slice(0, 120));
  a = await ask('وصلني طرد مو مسجّل'); ok(/سجّله كقطعة جديدة/.test(a) && /امسح واستلم/.test(a) && /purchase\.html\?eu=1/.test(a), 'طرد مو مسجّل ⇒ الخطوات: ' + a.slice(0, 120));
  a = await ask('ما في قطعة بهالرقم 99999999999999 شو أعمل'); ok(/سجّله كقطعة جديدة/.test(a) && /scan=99999999999999/.test(a), 'برقم مو مسجّل ⇒ الخطوات والرقم: ' + a.slice(0, 120));
  a = await ask('رقم التتبع 53357169400342 مو مسجل'); ok(/هالرقم مسجّل/.test(a) && /قاعدة فلاش/.test(a), 'رقم مسجّل أصلاً ⇒ بيقول: ' + a.slice(0, 120));
  a = await ask('ليش ما وصلني إشعار عن شحنة DHL؟'); ok(/بيتابع شحنات DHL/.test(a) && !/مفتاح|إضافة/.test(a) && /بلا خبر هلّق \(1\)/.test(a) && /6 أيام/.test(a), 'سبب غياب الإشعار: ' + a.slice(0, 120));
  ok(llm === 0 && !writes.length, 'بلا ذكاء خارجي وبلا كتابة ' + llm + ' ' + writes.join());
  logged = 0; await pg.evaluate(() => GMTBrain.open('وصلني طرد كذا اليوم')); await pg.waitForTimeout(3000); ok(logged === 0, 'ما انكتب بسجلّ الأسئلة ' + logged);
  ok(!errs.filter(e => /pageerror/.test(e)).length, 'بلا أخطاء صفحة ' + errs.slice(0, 2).join(' | '));
  await browser.close(); T.done();
})();
