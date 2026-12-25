// SH-F52 (المالك seq 2671 «خانة البحث … الفواتير السجل وكلشي … زر عرض الفاتورة … وابني شبكة»): «حركة المنتج»
// بحث بسطور الحركة · فاتورة المبيع فيها «عرض الفاتورة» و«👤 كلّ فواتير الزبون» (فوق النافذة، وEsc بيسكّر العليا بس)
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed();
  const [P] = await H.call('/rest/v1/products', [{ name: 'عدسة البحث', barcode: 'MVQ1', price: 100, haleb: 5 }]);
  const names = ['أحمد سالم', 'ليلى', 'رامي', 'هبة', 'أحمد سالم', 'سوزان'];
  const inv = await H.call('/rest/v1/invoices', names.map((c, i) => ({ inv_number: 'S-8' + (10 + i), customer_name: c, branch_key: 'haleb', branch_name: 'حلب', total: 100, created_at: '2026-12-' + (10 + i) + 'T10:00:00Z' })));
  await H.call('/rest/v1/invoice_items', inv.map((v, i) => ({ invoice_id: v.id, product_id: P.id, product_name: P.name, qty: 1, unit_price: 100, created_at: '2026-12-' + (10 + i) + 'T10:00:00Z' })));
  for (const [w, h, mobile] of [[390, 844, true], [1366, 850, false]]) {
    const W = w + '', o = await H.open('inventory.html', { init: H.ADMIN_INIT, w, h, mobile, wait: 6000 }), pg = o.pg;
    await pg.waitForFunction(() => typeof window.openProductMovement === 'function', null, { timeout: 15000 });
    await pg.evaluate(id => openProductMovement(id, 'MVQ1'), String(P.id));
    await pg.waitForFunction(() => { const l = document.querySelector('#movement-modal [data-pm-list]'); return l && !/جارٍ تجميع/.test(l.textContent); }, null, { timeout: 10000 });
    await pg.evaluate(() => document.querySelectorAll('#movement-modal details').forEach(d => d.open = true));
    const vis = () => pg.evaluate(() => [...document.querySelectorAll('#movement-modal [data-pm-row], #movement-modal [data-pm-lrow]')].filter(r => r.style.display !== 'none').length);
    ok(await vis() === 6 && await pg.evaluate(() => getComputedStyle(document.querySelector('[data-pm-q]')).display !== 'none'), W + ': خانة بحث فوق الحركة (٦ سطور)');
    await pg.fill('[data-pm-q]', 'S-812'); await pg.waitForTimeout(300);
    const one = await vis();
    ok(one === 1, W + ': بحث برقم الفاتورة ⇒ سطر واحد (' + one + ')');
    await pg.fill('[data-pm-q]', 'zzzz'); await pg.waitForTimeout(300);
    ok(await vis() === 0 && await pg.evaluate(() => !!document.querySelector('[data-pm-none]')), W + ': ما في نتيجة ⇒ رسالة');
    await pg.fill('[data-pm-q]', ''); await pg.waitForTimeout(300);
    ok(await vis() === 6, W + ': مسح البحث بيرجّع الكلّ');
    // مستند المبيع
    await pg.evaluate(() => { const r = [...document.querySelectorAll('#movement-modal [data-pm-row], #movement-modal [data-pm-lrow]')].find(x => /S-814/.test(x.textContent)); r.querySelector('[data-pm-doc]').click(); });
    await pg.waitForSelector('[data-pm-view]', { timeout: 8000 });
    const href = await pg.evaluate(() => document.querySelector('[data-pm-view]').getAttribute('href'));
    ok(/^pos\.html\?view=/.test(href) && /inv=S-814/.test(href), W + ': «عرض الفاتورة» ⇒ ' + href);
    await pg.click('[data-pm-cust]'); await pg.waitForSelector('.gin-ov [data-gin-row]', { timeout: 8000 });
    ok(await pg.evaluate(() => document.querySelectorAll('.gin-ov [data-gin-row]').length) === 2 && await pg.evaluate(() => { const a = document.querySelector('.gin-ov').getBoundingClientRect(); const el = document.elementFromPoint(innerWidth / 2, innerHeight - 40); return !!el.closest('.gin-ov'); }), W + ': «👤 كلّ فواتير الزبون» (أحمد سالم · ٢) فوق نافذة الحركة');
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
    ok(await pg.evaluate(() => !document.querySelector('.gin-ov') && !!document.getElementById('movement-modal')), W + ': Esc بيسكّر نافذة الزبون بس، ونافذة الحركة بتضلّ');
    ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), W + ': بلا زحلقة عرضية');
    const js = o.errs.filter(e => !/Failed to|favicon|status of|ERR_/.test(e)); ok(!js.length, W + ': بلا أخطاء ' + js.slice(0, 1)); await o.browser.close();
  }
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 600)); process.exit(2); });
