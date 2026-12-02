// (LNS-F01 · seq A1008 «خلي عنده سجل في عمليات البحث لحتى يتدرب منها ولحتى انت تراجعها وتصلحها وتعطيها اخطاء»)
//  ① «📜 سجلّ بحوث العدسة»: الأحدث فوق + الدقّة (من أوّل اقتراح · أوّل ٣ · الذكاء) · ② ✅ صحّ ⇐ مراجَع
//  ③ ❌ غلط ⇐ «شو الصحّ؟» ⇐ العدسة بتتعلّم من نفس الصورة (عيّنة معتمدة للمنتج الصحّ) · ④ تعلّمات بانتظار الاعتماد ⇐ اعتمد · ⑤ بحث واحد
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
(async () => {
  await H.seed();
  const [P] = await H.call('/rest/v1/products', [{ name: 'مايك لافالير K9', barcode: 'LR1', price: 10 }]);
  const top = [{ id: 'a', name: 'MM4028 RGB', s: 0.5 }, { id: 'b', name: 'Q9 USB مايك', s: 0.4 }];
  await H.call('/rest/v1/gmt_lens_log', [
    { id: 1, created_at: '2026-11-25T10:00:00Z', page: 'pos.html', by_name: 'محمد', ms: 1200, top, picked_id: 'a', picked_name: 'MM4028 RGB', picked_rank: 1, used_ai: false, thumb: PNG },
    { id: 2, created_at: '2026-11-26T10:00:00Z', page: 'pos.html', by_name: 'محمد', ms: 3000, top, picked_id: 'b', picked_name: 'Q9 USB مايك', picked_rank: 5, used_ai: true, ocr: 'Lavalier', thumb: PNG },
    { id: 3, created_at: '2026-11-27T10:00:00Z', page: 'inventory.html', by_name: 'خالد', ms: 2000, top, used_ai: false, thumb: PNG },
    { id: 4, created_at: '2026-11-17T10:00:00Z', page: 'pos.html', by_name: 'محمد', ms: 1000, top, picked_id: 'b', picked_name: 'Q9 USB مايك', picked_rank: 5, used_ai: true, thumb: PNG },
    { id: 5, created_at: '2026-11-18T10:00:00Z', page: 'pos.html', by_name: 'محمد', ms: 1000, top, used_ai: false, thumb: PNG }]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 6000 });
  await pg.addScriptTag({ url: H.BASE + 'gmt-lens-review.js' });
  await pg.evaluate(() => { window.__learn = []; window.__rv = [];
    window.GMTLensLocal = { embed: async () => [0.1, 0.2], addSample: async (p, v, o) => { window.__learn.push({ p, o }); return true; },
      pending: async () => [{ id: 77, product_name: 'ستاند', by_name: 'سامر', created_at: '2026-11-27', thumb: null, names: 'ST-1' }], review: async (id, ok) => { window.__rv.push([id, ok]); return true; } };
    window.GMTAsk.prompt = async () => 'لافالير'; window.GMTAsk.choose = async (m, o) => o.choices[0].k;
    GMTLensReview.open(); });
  await sleep(1500);
  const r1 = await pg.evaluate(() => ({ ids: [...document.querySelectorAll('[data-lr-row]')].map(x => x.getAttribute('data-lr-row')), st: document.querySelector('[data-lr-stats]').innerText.replace(/\s+/g, ' ') }));
  ok(r1.ids.join() === '5,4,3,2,1', '① الأحدث فوق: ' + r1.ids);
  ok(/من أوّل اقتراح 33%/.test(r1.st) && /من أوّل ٣ 33%/.test(r1.st) && /احتاجت الذكاء 40%/.test(r1.st), '① الدقّة (٥ بحوث): أوّل اقتراح 33% · أوّل ٣ 33% · الذكاء 40%: ' + r1.st);
  const wk = await pg.evaluate(() => ({ f: GMTLensReview.weekly([
      { created_at: '2026-11-25T10:00:00', picked_id: 'a', picked_rank: 1, ms: 1000 }, { created_at: '2026-11-27T10:00:00', used_ai: true },
      { created_at: '2026-11-17T10:00:00', picked_id: 'b', picked_rank: 5, used_ai: true }, { created_at: '2026-11-22T10:00:00' }]),
    rows: [...document.querySelectorAll('[data-lr-weekly] [data-lr-week]')].map(x => x.getAttribute('data-lr-week')), has: !!document.querySelector('[data-lr-weekly]') }));
  ok(wk.f.map(w => w.week).join() === '2026-11-23,2026-11-16' && wk.f[0].n === 2 && wk.f[0].r1 === 100 && wk.f[0].ai === 50 && wk.f[1].n === 2 && wk.f[1].r1 === 0 && wk.f[1].r3 === 0 && wk.f[1].ai === 50, '(LNS-F03) weekly(): أسبوعين الأحدث فوق + نسب صحيحة: ' + JSON.stringify(wk.f.map(w => [w.week, w.n, w.r1, w.ai])));
  ok(wk.has && wk.rows.join() === '2026-11-23,2026-11-16', '(LNS-F03) [data-lr-weekly] فيه سطرين: ' + wk.rows);
  await pg.evaluate(() => document.querySelector('[data-lr-ok="1"]').click()); await sleep(600);
  let D = await H.call('/__dump', undefined, 'GET'), L1 = D.gmt_lens_log.find(x => x.id === 1);
  ok(L1.review && JSON.parse(L1.review).ok === true && L1.reviewed_by, '② ✅ صحّ ⇐ انسجّلت المراجعة ومين راجع');
  await pg.evaluate(() => document.querySelector('[data-lr-bad="2"]').click()); await sleep(1200);
  D = await H.call('/__dump', undefined, 'GET'); const L2 = D.gmt_lens_log.find(x => x.id === 2), v2 = L2.review ? JSON.parse(L2.review) : {};
  const lr = await pg.evaluate(() => window.__learn);
  ok(v2.ok === false && v2.name === 'مايك لافالير K9' && v2.taught === true, '③ ❌ غلط ⇐ الصحّ «مايك لافالير K9» انسجّل: ' + JSON.stringify(v2));
  ok(lr.length === 1 && lr[0].p.name === 'مايك لافالير K9' && lr[0].o.admin === true && /review:2/.test(lr[0].o.source), '③ العدسة تعلّمت من نفس الصورة (عيّنة معتمدة للمنتج الصحّ)');
  ok(await pg.evaluate(() => /غلط ⇐ الصحّ: مايك لافالير K9/.test(document.querySelector('[data-lr-row="2"]').innerText)), '③ البطاقة بتبيّن «❌ غلط ⇐ الصحّ» · 🧠');
  await pg.evaluate(() => document.querySelector('[data-lr-tab="pend"]').click()); await sleep(300);
  await pg.evaluate(() => document.querySelector('[data-lr-pok="77"]').click()); await sleep(500);
  ok(JSON.stringify(await pg.evaluate(() => window.__rv)) === '[[\"77\",true]]' && await pg.evaluate(() => !document.querySelector('[data-lr-p="77"]')), '④ تعلّم بانتظار الاعتماد ⇐ ✅ اعتمد');
  await pg.evaluate(() => document.querySelector('[data-lr-tab="log"]').click()); await sleep(200);
  await pg.evaluate(() => { const i = document.querySelector('[data-lr-q]'); i.value = 'خالد'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await sleep(300);
  ok(await pg.evaluate(() => [...document.querySelectorAll('[data-lr-row]')].map(x => x.getAttribute('data-lr-row')).join() === '3'), '⑤ بحث واحد: «خالد» ⇐ بحثه بس');
  ok(await pg.evaluate(() => document.getElementById('gmt-lrev').hasAttribute('data-gmt-modal')), 'دستور الأداة: رجوع الهاتف بيسكّرها (data-gmt-modal)');
  ok(!errs.filter(e => !/favicon|404|400|406|503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
