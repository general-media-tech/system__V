// PUR-F21 دَين ①: شارة «🛒 بخطّة شراء» بصفحات المنتج (inventory.html تفاصيل المنتج · المنتجات.html نافذة المنتج)
const H = require('./h.js');
let fails = 0; /* ضجيج سابق للصفحة (ليس من الشارة): استعلام دوريّ بالجرد يرجع 400 من القاعدة الوهمية — نتجاهل «Failed to load resource … 400» ونفشل على أيّ خطأ JS غيره */
const real = e => e.filter(x => !/Failed to load resource.*400/.test(x));
const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { prods } = await H.seed();
  const [pW, pB, pD, pV, pN] = prods;
  await H.call('/rest/v1/gmt_buy_plans', { id: 'p-1', name: 'الصين — خطّة تجربة', origin: 'china', voided: false, batch_names: { 1: 'الدفعة ١ — عرض ZD' }, updated_at: '2026-12-01T00:00:00Z' });
  const it = (id, p, st, v) => ({ id, plan_id: 'p-1', product_id: p.id, name: p.name, qty: 12, status: st, batch: 1, sort: 1, voided: !!v });
  await H.call('/rest/v1/gmt_buy_plan_items', [it('i-w', pW, 'want'), it('i-b', pB, 'bought'), it('i-d', pD, 'dropped'), it('i-v', pV, 'want', true)]);

  /* ── inventory.html ── */
  let o = await H.open('inventory.html', { w: 390, h: 844, wait: 4500 });
  const inv = id => (o.pg.evaluate(async id => { await GMTPlanBadge.load(); openDetailModal(id); await new Promise(r => setTimeout(r, 500)); const el = document.querySelector('#detail-modal-body [data-plan-badge]'); return { txt: el ? el.innerText : null, href: el && el.querySelector('a') ? el.querySelector('a').getAttribute('href') : '' }; }, id));
  let r = await inv(pW.id);
  ok(r.txt && /12 بـالصين/.test(r.txt) && /الدفعة ١ — عرض ZD/.test(r.txt) && /ما_يجب_شراؤه\.html/.test(r.href), 'inventory: منتج بخطّة (want) ⇒ شارة ' + JSON.stringify(r.txt));
  for (const [p, n] of [[pB, 'bought'], [pD, 'dropped'], [pV, 'voided'], [pN, 'بلا بند']]) { r = await inv(p.id); ok(r.txt === '', 'inventory: ' + n + ' ⇒ بلا شارة'); }
  ok(await o.pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'inventory: ٣٩٠px بلا تمرير أفقي');
  ok(real(o.errs).length === 0, 'inventory: بلا أخطاء JS ' + JSON.stringify(real(o.errs).slice(0, 3)));
  await o.browser.close();

  /* ── المنتجات.html ── */
  o = await H.open('المنتجات.html', { w: 390, h: 844, wait: 3500 });
  const open = async p => { await o.pg.evaluate(async () => { await GMTPlanBadge.load(); }); await o.pg.fill('#q', p.name); await sleep(300); await o.pg.click('.card'); await sleep(500);
    const t = await o.pg.evaluate(() => { const e = document.querySelector('.ov [data-plan-badge]'); return e ? e.innerText : null; }); await o.pg.click('.ov [data-x]'); return t; };
  let t = await open(pW);
  ok(t && /12 بـالصين/.test(t), 'المنتجات: منتج بخطّة ⇒ شارة ' + JSON.stringify(t));
  for (const [p, n] of [[pB, 'bought'], [pD, 'dropped'], [pV, 'voided']]) { t = await open(p); ok(t === '', 'المنتجات: ' + n + ' ⇒ بلا شارة'); }
  ok(await o.pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'المنتجات: ٣٩٠px بلا تمرير أفقي');
  ok(real(o.errs).length === 0, 'المنتجات: بلا أخطاء JS ' + JSON.stringify(real(o.errs).slice(0, 3)));
  await o.browser.close();
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
