// (SH-D03) «صحّة النظام» بالتقرير الأسبوعي: دقّة العدسة · فجوات السجلّ · الاختبارات · الدستور — ومصدر واقع ما بيوقّع الباقي ولا بينعرض صفر
const H = require('./h.js'), W = require('../../gmt-weeklyhealth.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const iso = ms => new Date(ms).toISOString();
(async () => {
  const l = W._lens([{ picked_id: 1, picked_rank: 1 }, { picked_id: 2, picked_rank: 3 }, { picked_id: 3, picked_rank: 7 }, {}]);
  ok(l.n === 4 && l.picked === 3 && l.r1 === 33 && l.r3 === 67 && W._lens([]).r1 === null, 'دقّة العدسة من اللي انختار بس · فاضي ⇒ مو صفر');
  const g = W._gaps([{ action: 'update:products', entity: 'products', new_value: '{}', old_value: null }, { action: 'product_edit', entity: 'products', new_value: '{}', old_value: '{}' }, { action: 'create:products', new_value: '{}' }, { action: 'login' }]);
  ok(g.edits === 2 && g.missing === 1 && g.pct === 50 && g.top[0].k === 'products', 'الفجوات بتنعدّ من التعديلات بس (الإضافة ما إلها «قبل»)');
  await H.seed(); const now = Date.now();
  await H.call('/rest/v1/gmt_lens_log', [{ picked_id: 'a', picked_rank: 1, created_at: iso(now - 3600e3) }, { picked_id: 'b', picked_rank: 2, created_at: iso(now - 7200e3) }, { picked_id: 'c', picked_rank: 1, created_at: iso(now - 20 * 864e5) }]);
  await H.call('/rest/v1/gmt_audit', [{ action: 'update:products', entity: 'products', new_value: '{"price":5}', old_value: null, at: iso(now - 3600e3) }, { action: 'product_edit', entity: '<img src=x onerror=window.__xss=1>', new_value: '{"price":5}', old_value: null, at: iso(now - 3600e3) }, { action: 'product_edit', entity: 'products', new_value: '{"price":5}', old_value: '{"price":4}', at: iso(now - 3600e3) }]);
  const { browser, pg, errs } = await H.open('weekly_report.html', { init: H.ADMIN_INIT, w: 390, h: 844, wait: 3000 });
  const rows = async () => { await pg.evaluate(() => loadReport()); await pg.waitForSelector('#health [data-wh="charter"]', { timeout: 15000, state: 'attached' }); await pg.waitForTimeout(300); return pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('#health [data-wh]')].map(x => [x.dataset.wh, x.textContent]))); };
  let r = await rows();
  ok(/50%/.test(r.lens) && /2 بحث/.test(r.lens), 'العدسة: آخر ٧ أيام بس · ' + r.lens);
  ok(/33%/.test(r.log) && /2 بلا القيمة القديمة/.test(r.log) && /المنتجات 1/.test(r.log), 'السجلّ · ' + r.log);
  ok(/\d%/.test(r.tests) && /\d من \d/.test(r.tests) && /\d%/.test(r.charter) && /أداة/.test(r.charter), 'الاختبارات والدستور · ' + r.tests + ' | ' + r.charter);
  ok(!(await pg.evaluate(() => window.__xss)), 'نصّ القاعدة مهرَّب');
  ok(/ما في أخطاء/.test(await pg.evaluate(() => document.getElementById('out').innerText)), 'البطاقة ظاهرة حتى لو ما في أخطاء بالأسبوع');
  await pg.evaluate(() => { const e = document.getElementById('app'); if (e) e.classList.remove('hide'); const q = document.getElementById('gate'); if (q) q.classList.add('hide'); });
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'بلا تمرير أفقي بـ390');
  await (await pg.$('#health')).screenshot({ path: process.env.SHOT || '/tmp/wh.png' });
  await pg.route(/gmt_lens_log/, x => x.abort()); r = await rows();
  ok(/؟/.test(r.lens) && /ما قدرت أقرأها/.test(r.lens) && /33%/.test(r.log), 'العدسة وقعت ⇒ «ما قدرت أقرأها» والباقي تمام');
  const E = errs.filter(e => !/Failed to load|status of|ERR_FAILED/.test(e)); ok(!E.length, 'لا أخطاء JS ' + E.slice(0, 2).join('|'));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
