// (seq A1174) الجرد: العرض الافتراضي «القائمة بالصور» · البطاقة: السعر + الجملة + الكلفة (للأدمن) بدل الباركود · صفّ الفروع تحت «فلاتر أخرى»
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/products', [{ name: 'منتج بطاقة', barcode: 'CARD-BC-1', price: 50, wholesale_price: 40, cost_price: 22.5, haleb: 3, group_name: 'إضاءة' }]);
  const { browser, pg } = await H.open('inventory.html', { init: H.ADMIN_INIT + "localStorage.removeItem('gmt_inv_view');", w: 1366, h: 900, mobile: false, wait: 4500 });
  await pg.waitForFunction(() => document.querySelector('.sl-row'), null, { timeout: 15000 });
  const r = await pg.evaluate(() => { const row = [...document.querySelectorAll('.sl-row')].find(x => /منتج بطاقة/.test(x.textContent)); const br = document.getElementById('branch-filter-row');
    return { view: currentView, txt: row ? row.textContent : '', brHidden: !br || getComputedStyle(br).display === 'none' }; });
  ok(r.view === 'list', 'العرض الافتراضي = القائمة بالصور: ' + r.view);
  ok(/جملة \$40/.test(r.txt) && /كلفة \$22\.5/.test(r.txt) && /\$50/.test(r.txt), 'البطاقة فيها السعر + الجملة + الكلفة: ' + r.txt.replace(/\s+/g, ' ').slice(0, 90));
  ok(!/CARD-BC-1/.test(r.txt), 'الباركود مو بالبطاقة');
  ok(r.brHidden, 'صفّ الفروع مخفي (تحت «فلاتر أخرى»)');
  await pg.click('#inv-more-flt'); await pg.waitForTimeout(300);
  ok(await pg.evaluate(() => { const br = document.getElementById('branch-filter-row'); br.classList.add('has-branches'); document.body.classList.remove('inv-stats-open');
    return document.body.classList.contains('inv-flt-open') && getComputedStyle(br).display !== 'none'; }), '«فلاتر أخرى» بيفتح صفّ الفروع');
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
