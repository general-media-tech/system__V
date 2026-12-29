/* BRAIN-Y04 — «انقل …»: فهم الأمر والفرعين · معاينة برصيد المصدر · صفحة الجرد بتتعبّى · مسوّدة محفوظة ما بتنمحى بلا سؤال · ولا حركة مخزون */
const { H, mkRunner, resetBase, mkProducts } = require('./_inv_adv_lib.js');
const R = mkRunner('t_brain_move'); const ok = R.ok;
(async () => {
  await resetBase({ cols: [['haleb', 'حلب'], ['daraa', 'درعا'], ['fakhouri', 'الفاخوري']] });
  const P = await mkProducts(3, { haleb: 10, daraa: 1, fakhouri: 0, in_transit: {} });
  const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, wait: 5500 });
  const writes = []; pg.on('request', r => { if (/rest\/v1\/(products|branch_stock_transfers|rpc\/)/.test(r.url()) && !/^(GET|HEAD|OPTIONS)$/.test(r.method())) writes.push(r.method() + ' ' + r.url().split('/v1/')[1].slice(0, 60)); });
  await pg.waitForFunction(() => Array.isArray(allProducts) && allProducts.length >= 3 && !!window.GMTAsk, null, { timeout: 20000 });
  for (const [f, n] of [['gmt-suggest.js', 'GMTSuggest'], ['gmt-brain-prep.js', 'GMTBrainPrep']]) if (!await pg.evaluate(n => !!window[n], n)) await pg.addScriptTag({ url: f });
  const I = q => pg.evaluate(q => { const w = GMTBrainPrep.intent(q); return w ? w.kind + '|' + w.verb + '|' + w.text : 'null'; }, q);
  ok(await I('انقل 2 بطارية من المستودع لدرعا') === 'move|true|2 بطارية من المستودع لدرعا', '«انقل …» نقل');
  ok((await I('جهّز نقل من حلب للفاخوري: R50')).startsWith('move|false|من حلب'), '«جهّز نقل …» نقل');
  ok(await I('حوّل 100 دولار من صندوق درعا') === 'null' && await I('كيف بعمل نقل بضاعة') === 'null', 'تحويل المصاري والسؤال مو نقل');
  const B = [{ key_name: 'haleb', display_name: 'حلب' }, { key_name: 'daraa', display_name: 'درعا' }, { key_name: 'fakhouri', display_name: 'الفاخوري' }, { key_name: 'china', display_name: 'الصين' }];
  const RT = t => pg.evaluate(([t, B]) => { const r = GMTBrainPrep.route(t, B); return [r.from, r.to, r.rest].join('|'); }, [t, B]);
  ok(await RT('2 بطارية من المستودع لدرعا') === 'haleb|daraa|2 بطارية', 'المستودع = حلب');
  ok(await RT('من فرع درعا إلى الفاخوري: R50 و2 بطارية') === 'daraa|fakhouri|R50 و2 بطارية', 'من فرع … إلى …');
  ok(await RT('R50 عالفاخوري من حلب') === 'haleb|fakhouri|R50' || await RT('R50 للفاخوري من حلب') === 'haleb|fakhouri|R50', 'الترتيب بعد القطع');
  const run = (q, admin) => pg.evaluate(async ([q, admin, B, id0, id1]) => {
    const PR = [{ id: id0, name: 'كاميرا Canon R50', haleb: 10, daraa: 1, fakhouri: 0 }, { id: id1, name: 'بطارية LP-E17', haleb: 1, daraa: 0, fakhouri: 0 }];
    document.getElementById('x') && document.getElementById('x').remove();
    const out = await GMTBrainPrep.answer(GMTBrainPrep.intent(q), { admin, products: async () => PR, search: (t, l, n) => GMTSuggest.search(t, l, n), branches: async () => B }, GMTUtil.esc);
    if (out === null) return null;
    const d = document.createElement('div'); d.id = 'x'; d.style.cssText = 'position:fixed;top:0;left:0;background:#fff;z-index:2147483647;padding:8px'; d.innerHTML = out; document.body.appendChild(d);
    return { text: d.textContent, href: [...d.querySelectorAll('a')].map(a => decodeURIComponent(a.getAttribute('href'))) };
  }, [q, admin !== false, B, String(P[0].id), String(P[1].id)]);
  let a = await run('انقل R50 و2 بطارية LP-E17 من حلب لدرعا');
  ok(a.href[0] === `inventory.html?trf=haleb:daraa:${P[0].id},${P[1].id}*2#transfer`, 'الرابط: ' + a.href[0]);
  ok(/المتاح 10/.test(a.text) && /المتاح بالمصدر 1/.test(a.text), 'رصيد المصدر وتنبيه النقص');
  ok(!/الصين/.test(a.text), 'البضاعة بالطريق مو خيار');
  await pg.selectOption('#x [data-gbm="from"]', 'daraa');
  ok(/trf=daraa:daraa/.test(await pg.evaluate(() => decodeURIComponent(document.querySelector('#x a').getAttribute('href')))) && /المتاح بالمصدر 0/.test(await pg.textContent('#x')), 'تغيير المصدر بيحدّث الرابط والرصيد');
  ok(await run('حوّل الصورة لـ pdf') === null, '«حوّل» بلا فرع ⇒ مو إلنا');
  a = await run('انقل بطارية من حلب لدرعا', false); ok(/للإدارة/.test(a.text) && !a.href.length, 'الموظّف ⇒ للإدارة');
  await pg.evaluate(() => document.getElementById('x').remove());

  /* من العقل نفسه (مو بس الوحدة): الأمر ما بيسبقه ترشيح المنتجات */
  const full = await pg.evaluate(async () => String(await GMTBrain.ask('انقل بطارية من حلب لدرعا')));
  ok(/data-gbm-box/.test(full) && /trf=haleb%3Adaraa/.test(full), 'العقل بيرجّع معاينة النقل: ' + full.replace(/<[^>]+>/g, ' ').slice(0, 90));
  /* صفحة الجرد بتتعبّى من الرابط */
  await pg.goto(pg.url().split(/inventory\.html/)[0] + `inventory.html?trf=haleb:daraa:${P[0].id},${P[1].id}*2#transfer`).catch(() => {});
  const filled = () => pg.evaluate(() => ({ open: (document.getElementById('new-stock-transfer-modal') || {}).style?.display, f: document.getElementById('st-from-select').value, t: document.getElementById('st-to-select').value, q: Object.values(stState.items).map(i => i.qty).sort().join(), url: location.search }));
  await pg.waitForFunction(() => { try { return Object.keys(stState.items).length === 2; } catch (_) { return false; } }, null, { timeout: 30000 }).catch(() => {});
  let s = await filled();
  ok(s.open === 'flex' && s.f === 'haleb' && s.t === 'daraa' && s.q === '1,2', 'الفاتورة معبّاية: ' + JSON.stringify(s));
  ok(!/trf=/.test(s.url), 'الرابط بينستهلك مرّة');
  /* مسوّدة محفوظة ⇒ «لا» ما بتستبدلها */
  const kept = await pg.evaluate(async ([id]) => {
    document.getElementById('new-stock-transfer-modal').style.display = 'none';
    const before = localStorage.getItem('gmt_st_draft_v1'); window.GMTAsk.confirm = async () => false;
    history.replaceState(null, '', location.pathname + '?trf=daraa:haleb:' + id + location.hash);
    const r = await GMTBrainPrep.fill(8); return { r, same: localStorage.getItem('gmt_st_draft_v1') === before };
  }, [String(P[2].id)]);
  ok(kept.r === false && kept.same, 'المسوّدة ما انمحت بلا موافقة');
  ok(!writes.filter(w => /transfer|PATCH products|POST products|apply_stock|adjust/i.test(w)).length, 'ولا حركة مخزون: ' + writes.join(' | ').slice(0, 200));
  const je = errs.filter(e => !/Failed to load resource/.test(e)); ok(!je.length, 'بلا أخطاء: ' + JSON.stringify(je.slice(0, 3)));
  await browser.close(); R.done && R.done();
})().catch(e => { console.error(e.message.slice(0, 300)); process.exit(1); });
