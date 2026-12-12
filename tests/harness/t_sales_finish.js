// SALES-F02 + SALES-D01 — إنهاء سجلّ المبيعات: تخطيط لابتوب حقيقي (مو عمود هاتف ضيّق) · كلّ نافذة بتنسكّر بزرّ الرجوع (data-gmt-modal) · التقرير الأسبوعي كامل
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const real = e => e.filter(x => !/Failed to load resource|status of (400|404|406|503)|favicon/.test(x));
(async () => {
  const { prods } = await H.seed();
  const [pA] = prods;
  await H.call('/rest/v1/products?id=eq.' + pA.id, { price: 100, cost_price: 60 }, 'PATCH');
  await H.call('/rest/v1/inv_columns', [{ key_name: 'haleb', display_name: 'حلب', is_branch: true, include_in_total: true, show_table: true, sort_order: 2 }]);
  const inv = (id, total, at, extra) => Object.assign({ id, inv_number: id, branch_key: 'haleb', branch_name: 'حلب', total, sale_type: 'نقدي', customer_name: 'x', created_at: at }, extra || {});
  await H.call('/rest/v1/invoices', [inv('f-a1', 100, '2026-11-22T10:00:00Z'), inv('f-b1', 200, '2026-11-28T09:00:00Z'), inv('f-b2', -50, '2026-12-01T12:00:00Z', { sale_type: 'مرتجع' }), inv('f-c1', 40, '2026-11-15T10:00:00Z'), inv('f-c2', 60, '2026-11-16T10:00:00Z')]);
  await H.call('/rest/v1/invoice_items', [
    { invoice_id: 'f-a1', product_id: pA.id, product_name: pA.name, qty: 1, unit_price: 100, total: 100, cost_price: 60 },
    { invoice_id: 'f-b1', product_id: pA.id, product_name: pA.name, qty: 2, unit_price: 100, total: 200, cost_price: 60 },
    { invoice_id: 'f-b2', product_id: pA.id, product_name: pA.name, qty: 1, unit_price: 50, total: 50, cost_price: 60 },
    { invoice_id: 'f-c1', product_id: prods[1].id, product_name: prods[1].name, qty: 1, unit_price: 40, total: 40, cost_price: 20 },
    { invoice_id: 'f-c2', product_id: prods[2].id, product_name: prods[2].name, qty: 1, unit_price: 60, total: 60, cost_price: 20 }]);
  await H.call('/rest/v1/invoice_commissions', [{ invoice_id: 'f-a1', branch_key: 'haleb', amount: 5, approved: true, paid: false }, { invoice_id: 'f-b1', branch_key: 'haleb', amount: 10, approved: true, paid: false }]);

  /* ═══ سطح المكتب ١٣٦٦ ═══ */
  const d = await H.open('sales_log.html', { w: 1366, h: 800, wait: 4500, mobile: false });
  await d.pg.evaluate(() => { window.GMTSandbox = window.GMTSandbox || {}; window.GMTSandbox.active = true; });
  await d.pg.selectOption('#month', 'all'); await sleep(300);
  const L = await d.pg.evaluate(() => {
    const w = document.querySelector('.wrap'), r = w.getBoundingClientRect(), cs = getComputedStyle(w);
    const cards = [...w.children].filter(c => c.classList.contains('card'));
    return { w: r.width, cols: cs.gridTemplateColumns.split(' ').length, disp: cs.display, cards: cards.length, sw: document.documentElement.scrollWidth, iw: innerWidth };
  });
  ok(L.w > 1000, '① على ١٣٦٦px الصفحة بتستعمل العرض (.wrap ' + Math.round(L.w) + 'px مو عمود هاتف ~480)');
  ok(L.disp === 'grid' && L.cols === 2, '② شبكة بعمودين على اللابتوب: ' + L.disp + ' / ' + L.cols);
  ok(L.sw <= L.iw + 1, '③ ١٣٦٦px بلا تمرير أفقي');
  const kp = await d.pg.evaluate(() => { const k = document.querySelector('#kpis'); const r = k.getBoundingClientRect(); return { w: r.width, n: k.children.length, h: r.height }; });
  ok(kp.w > 900 && kp.n >= 4, '④ بطاقات المؤشّرات بعرض الصفحة (' + Math.round(kp.w) + 'px · ' + kp.n + ' بطاقة)');
  const tw = await d.pg.evaluate(() => Math.round(document.querySelector('#view').getBoundingClientRect().width));
  ok(tw > 500, '⑤ الجدول بعرض نصف الشبكة أو أكثر (مو عمود هاتف 390): ' + tw + 'px');

  /* نوافذ: كلّ وحدة بتفتح نافذة بالصفحة ⇐ الرجوع بيسكّرها وبنضلّ بالصفحة */
  const url0 = d.pg.url();
  const backCheck = async (label, open, sel) => {
    await d.pg.evaluate(open); await sleep(500);
    const isOpen = await d.pg.evaluate(s => !!document.querySelector(s), sel);
    const tagged = await d.pg.evaluate(s => { const e = document.querySelector(s); return !!e && e.hasAttribute('data-gmt-modal'); }, sel);
    await d.pg.goBack(); await sleep(700);
    const closed = await d.pg.evaluate(s => !document.querySelector(s), sel);
    ok(isOpen && tagged && closed && d.pg.url() === url0, label + ' ⇐ مفتوحة=' + isOpen + ' · data-gmt-modal=' + tagged + ' · الرجوع سكّرها=' + closed + ' · ضلّينا بالصفحة=' + (d.pg.url() === url0));
  };
  await backCheck('⑥ بحث الأدوات (GMTTools.openSearch)', () => window.GMTTools.openSearch(''), '#gmt-tsearch');
  const hasListTools = await d.pg.evaluate(() => !!window.GMTListTools && !!document.querySelector('[data-glt-csv]'));
  await d.pg.waitForTimeout(300);
  ok(hasListTools, '⑧ شريط الجدول (بحث/طباعة/إكسل) موجود بسجلّ المبيعات');
  ok(await d.pg.evaluate(() => !!window.GMTBack), '⑨ gmt-back محمّل بالصفحة');
  ok(real(d.errs).length === 0, '⑩ سطح المكتب بلا أخطاء JS ' + JSON.stringify(real(d.errs).slice(0, 2)));
  await backCheck('⑦ نافذة حوار GMTAsk', () => { window.GMTAsk.alert('تجربة الرجوع'); }, '.gmtask-ov');
  await d.browser.close();

  /* ═══ الهاتف ٣٩٠ + التقرير الأسبوعي ═══ */
  const o = await H.open('sales_log.html', { w: 390, h: 844, wait: 4500 });
  await o.pg.selectOption('#month', 'all'); await sleep(300);
  const M = await o.pg.evaluate(() => ({ cols: getComputedStyle(document.querySelector('.wrap')).gridTemplateColumns.split(' ').length, sw: document.documentElement.scrollWidth, iw: innerWidth }));
  ok(M.cols === 1 && M.sw <= M.iw + 1, '⑪ ٣٩٠px: عمود واحد وبلا تمرير أفقي (أعمدة=' + M.cols + ')');
  await o.pg.click('.tab[data-t="weeks"]'); await sleep(1500);
  const W = await o.pg.evaluate(() => window.__salesWeeks().map(r => ({ key: r.key, revenue: +r.revenue.toFixed(2), returns: r.returns, comm: r.comm, profit: r.profit == null ? null : +r.profit.toFixed(2) })));
  ok(W.length === 3, '⑫ تقرير الأسابيع: ٣ أسابيع: ' + W.map(r => r.key).join(','));
  const head = await o.pg.evaluate(() => [...document.querySelectorAll('#view th')].map(t => t.textContent.trim()).join('|'));
  ok(/الأسبوع/.test(head) && /العمولات/.test(head) && /مرتجع|المرتجعات/.test(head) && /ربح/.test(head), '⑬ أعمدة التقرير: أسبوع · مرتجعات · عمولات · ربح: ' + head.slice(0, 80));
  const A = W.find(r => r.key === '2026-11-21'), B = W.find(r => r.key === '2026-11-28');
  ok(A && B && A.revenue === 100 && B.revenue === 150 && B.returns === 50 && A.comm === 5 && B.comm === 10, '⑭ أرقام الأسابيع صحيحة (مبيعات · مرتجع · عمولة): ' + JSON.stringify(W));
  ok(await o.pg.evaluate(() => document.querySelectorAll('#view tbody tr').length >= 2 && !!document.querySelector('[data-glt-csv]')), '⑮ صفوف الأسابيع + زرّ إكسل');
  ok(!/NaN|undefined|Infinity/.test(await o.pg.evaluate(() => document.body.innerText)) && await o.pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '⑯ بلا NaN/undefined وبلا تمرير أفقي بالتقرير على الهاتف');
  ok(real(o.errs).length === 0, '⑰ الهاتف بلا أخطاء JS ' + JSON.stringify(real(o.errs).slice(0, 2)));
  await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
