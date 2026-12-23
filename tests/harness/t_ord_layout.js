// (CRIT-D03) شاشة الأوردرات عالموبايل: مرصوصة وكلّ الأزرار موجودة وبتنكبس · الكمبيوتر متل ما كان
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_orders', [1, 2, 3].map(n => ({ name: 'زبون ' + n, phone: '093311100' + n, address: 'درعا', product: 'عدسة', qty: 1, price: 50 * n, branch: 'حلب', shipping_company: 'المفتي', status: ['pending', 'delivered', 'shipped'][n - 1], created_at: new Date(Date.now() - 864e5).toISOString() })));
  for (const w of [360, 390, 1366]) {
    const { browser, pg, errs } = await H.open('orders.html', { w, h: 844, wait: 5000 });
    await pg.waitForFunction(() => typeof orders !== 'undefined' && orders.length >= 3, null, { timeout: 15000 });
    const vis = () => pg.evaluate(() => { const q = s => document.querySelector(s), box = e => { if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 20 && r.height > 20 ? Math.round(r.top + scrollY) : null; };
      const T = { total: '#grandTotal', print: '[onclick^="openBulkPrint"]', add: '#ord-tools [onclick*="initAddModal"]', now: '[data-carrier-now]', cam: '[data-rcpt-cam]', files: '[data-rcpt-files]', res: '[onclick^="openReservationsPanel"]', fu: '[onclick^="openFollowUpModal"]', co: '#filter-company', br: '#filter-branch', sb: '#filter-sendbranch', tr: '#filter-transfer', tabs: '#tab-all', kinds: '#ord-kinds' };
      const c = [...document.querySelectorAll('.order-card')].find(e => e.getClientRects().length);
      return { miss: Object.keys(T).filter(k => box(q(T[k])) === null), first: c ? Math.round(c.getBoundingClientRect().top + scrollY) : -1, over: document.documentElement.scrollWidth - innerWidth, nowT: box(q(T.now)), moreT: box(q('#ord-more-btn')) }; });
    const v = await vis();
    ok(!v.miss.length && v.over <= 1, w + ': كلّ الأزرار ظاهرة وبلا طفح عرضي ' + JSON.stringify(v));
    if (w < 500) {
      ok(v.first > 0 && v.first < 960 && v.nowT === v.moreT, w + ': أوّل أوردر أعلى (' + v.first + ' بدل ~1120)');
      const n = await pg.evaluate(() => { const g = () => [...document.querySelectorAll('#ord-tools .ord-x')].filter(e => e.getClientRects().length).length, a = g(); document.getElementById('ord-more-btn').click(); return [a, g()]; });
      ok(n[0] === 0 && n[1] >= 12, w + ': «المزيد من الأدوات» بيفتح كلّ الأدوات (' + n[1] + ')');
      await pg.evaluate(() => { const s = document.getElementById('filter-transfer'); s.scrollIntoView({ inline: 'center', block: 'center' }); }); await pg.waitForTimeout(200);
      ok(await pg.evaluate(() => { const r = document.getElementById('filter-transfer').getBoundingClientRect(); return r.left >= -2 && r.right <= innerWidth + 2; }), w + ': فلتر الحوالة بيوصله السحب');
      await pg.evaluate(() => toggleStats()); await pg.waitForTimeout(250);
      ok(await pg.evaluate(() => document.getElementById('stats-detail').getBoundingClientRect().width > innerWidth * .8 && document.documentElement.scrollWidth <= innerWidth + 1), w + ': تفاصيل المجموع بعرض الشاشة');
    }
    const js = errs.filter(e => !/Failed to load|favicon|status of/.test(e)); ok(!js.length, w + ': بلا أخطاء ' + js.slice(0, 2)); await browser.close();
  }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
