/* t_brain_link — (6ت · سجلّ العقل 67) «اعطيني ربطه من المتجر» ⇒ رابط المنتج من الجرد، بلا ذكاء خارجي */
const { H, mkRunner, resetBase } = require('./_inv_adv_lib.js');
const P = require('./brain_patterns.js');
const T = mkRunner('t_brain_link'), ok = T.ok;
(async () => {
  await resetBase();
  const { browser, pg, errs } = await H.open('admin_pos.html', { init: H.ADMIN_INIT, wait: 5000 });
  let llm = 0; const writes = [];
  const json = b => ({ status: 200, contentType: 'application/json', body: JSON.stringify(b) });
  const PRODS = [{ id: 'a1', name: '3160 tripod ترايبود', price: 20, store_url: 'https://example.invalid/store.html#product=s31', group_name: 'ستاندات وترايبود', category: 'ترايبود', brand: '', alt_names: '' },
    { id: 'a2', name: 'Canon 250D مع عدسة', price: 600, store_url: '', group_name: 'كاميرات', category: 'كاميرات', brand: 'Canon', alt_names: '' },
    { id: 'a3', name: 'مايك K9', price: 15, store_url: 'https://example.invalid/store.html#product=s9', group_name: 'مايكات', category: 'مايك', brand: '', alt_names: '' }];
  await pg.route(/functions\/v1\/gmt-brain/, r => { llm++; r.fulfill(json({ answer: 'x' })); });
  await pg.route(/rest\/v1\/products\?/, r => { if (r.request().method() !== 'GET') writes.push(1); r.fulfill(json(PRODS)); });
  await pg.waitForFunction(() => window.GMTBrain && GMTBrain._link, null, { timeout: 30000 });
  const got = await pg.evaluate(l => l.map(x => GMTBrain._link(x.q)), P.linkQ);
  const bad = P.linkQ.filter((x, i) => !got[i] || got[i].term.replace(/\s+/g, ' ') !== x.term);
  ok(P.linkQ.length >= 100 && !bad.length, 'الصيغ: ' + (P.linkQ.length - bad.length) + '/' + P.linkQ.length + ' ' + bad.slice(0, 4).map(x => x.q + ' ⇒ ' + JSON.stringify(got[P.linkQ.indexOf(x)])).join(' ¦ '));
  const no = await pg.evaluate(l => l.filter(q => GMTBrain._link(q)), P.linkNot);
  ok(!no.length, 'جمل تانية ما بتنحسب: ' + no.join(' ¦ '));
  const ask = q => pg.evaluate(async q => String(await GMTBrain.ask(q)), q);
  let a = await ask('3160 tripod'); a = await ask('اعطيني ربطه من المتجر'); ok(/store\.html#product=s31/.test(a), 'ربطه ⇒ رابط المنتج اللي قبله: ' + a.replace(/<[^>]+>/g, ' ').slice(0, 140));
  a = await ask('ابعتلي رابط مايك k9 من المتجر'); ok(/product=s9/.test(a) && !/product=s31/.test(a), 'رابط منتج بالاسم');
  a = await ask('اعطيني رابط كاميرا 250d من المتجر'); ok(/مو منشور بالمتجر/.test(a), 'بلا رابط ⇒ بيقول مو منشور');
  a = await ask('زبونه سالتني عن ترايبوت بسعر 20 دولار تقريبا اقل شوي اعلى شوي ما باثر'); ok(/3160 tripod/.test(a) && !/ما في منتج بهالاسم/.test(a), 'ترايبوت ⇒ ترشيح من الجرد: ' + a.replace(/<[^>]+>/g, ' ').slice(0, 140));
  ok(!llm && !writes.length && !errs.length, 'ولا ذكاء خارجي ولا كتابة ولا خطأ: ' + llm + '/' + writes.length + ' ' + errs.slice(0, 2).join(' ¦ '));
  await browser.close(); T.done();
})();
