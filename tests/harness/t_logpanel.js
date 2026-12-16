// (SH-F10b) GMTLogPanel: الأحدث فوق · «من ⇒ إلى» · قناع الهاتف/كلمة السرّ · أدمن فقط · data-gmt-modal
const H = require('./h.js'); const fs = require('fs'), path = require('path');
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fail++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_audit', [
    { at: '2026-12-16T08:00:00Z', actor: 'سامر', page: 'pos.html', action: 'price_edit', entity: 'products', entity_name: 'كاميرا', old_value: '100', new_value: '120', meta: { device_kind: 'Android' } },
    { at: '2026-12-16T10:00:00Z', actor: 'محمد', page: 'pos.html', action: 'customer_edit', entity: 'products', entity_name: 'هاتف 0933123456', old_value: 'x', new_value: 'كلمة السر 1234', reason: 'تصحيح' },
    { at: '2026-12-16T09:00:00Z', actor: 'ليلى', page: 'orders.html', action: 'other', entity: 'gmt_orders' }]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 430, h: 900, wait: 3500 });
  await pg.addScriptTag({ content: fs.readFileSync(path.join(__dirname, '../../gmt-logpanel.js'), 'utf8') });
  await pg.evaluate(() => { GMTLogPanel.open({ entity: 'products', title: 'سجلّ المنتجات' }); });
  await pg.waitForSelector('#gmt-logpanel [data-lp-row]', { timeout: 6000 });
  const R = await pg.evaluate(() => ({ rows: [...document.querySelectorAll('#gmt-logpanel [data-lp-row]')].map(x => x.innerText.replace(/\s+/g, ' ')), modal: document.getElementById('gmt-logpanel').hasAttribute('data-gmt-modal') }));
  ok(R.rows.length === 2 && /customer_edit/.test(R.rows[0]) && /price_edit/.test(R.rows[1]), 'فلتر entity ⇒ ٢ بالأحدث فوق: ' + R.rows.map(x => x.slice(0, 40)).join(' | '));
  ok(/100 ⇒ 120/.test(R.rows[1]) && /Android/.test(R.rows[1]), '«من ⇒ إلى» + نوع الجهاز');
  ok(/0933•••••56/.test(R.rows[0]) && /••••/.test(R.rows[0]) && !/0933123456/.test(R.rows[0]) && /السبب: تصحيح/.test(R.rows[0]), 'قناع الهاتف وكلمة السرّ + السبب');
  ok(R.modal, 'النافذة بـdata-gmt-modal');
  const emp = await pg.evaluate(() => { const real = GMTRole.isAdmin; GMTRole.isAdmin = () => false; const o = { btn: GMTLogPanel.button({ entity: 'x' }), open: null }; return GMTLogPanel.open({ entity: 'products' }).then(r => { GMTRole.isAdmin = real; return { btn: o.btn, open: r }; }); });
  ok(emp.btn === null && emp.open === null, 'غير الأدمن ⇒ لا زرّ ولا نافذة');
  ok(!errs.filter(e => !/favicon|404|Failed to load/.test(e)).length, 'بلا أخطاء جافاسكربت');
  await browser.close();
  console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
