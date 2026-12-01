// (المالك seq B1249) «هافال والرافدين ما في داعي نقرا شي — بس نضيف الإيصال ونعمل له مسح وقصّ» + «ألغِ عيّنة بإذن المسؤول»
const fs = require('fs'), path = require('path');
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const rows = await H.call('/rest/v1/gmt_orders', [{ name: 'زبون هافال', phone: '0933000999', product: 'x', qty: 1, price: 10, status: 'pending', branch: 'haleb', shipping_company: 'هافال' }]);
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 4500 });
  await pg.evaluate(id => openShipModal(id), rows[0].id); await pg.waitForTimeout(800);
  const r = await pg.evaluate(() => { const s = document.getElementById('ship-company'), out = {};
    ['هافال', 'الرافدين', 'المفتي'].forEach(c => { s.value = c; s.dataset.auto = '1'; out[c + '·تلقائي'] = shipCanRead(); s.dataset.auto = ''; out[c + '·يدوي'] = shipCanRead(); });
    return out; });
  ok(r['هافال·تلقائي'] === false && r['هافال·يدوي'] === false && r['الرافدين·تلقائي'] === false && r['الرافدين·يدوي'] === false, 'هافال والرافدين: بلا قراءة أبداً (تلقائي أو يدوي): ' + JSON.stringify(r));
  ok(r['المفتي·تلقائي'] === true && r['المفتي·يدوي'] === true, 'المفتي بيضلّ يقرا متل قبل');
  const lens = fs.readFileSync(path.join(__dirname, '..', '..', 'gmt-lens.js'), 'utf8');
  ok(/addSample\(p, S\.vec, \{ admin: true/.test(lens) && !/data-learnq/.test(lens), 'العدسة: عيّنة أيّ موظّف معتمدة فوراً · ما في «تنتظر اعتمادك»');
  ok(!errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
