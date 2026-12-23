// (SH-D01a) GMTFields: أدمن/موظّف · cost_price/net_cost/صفر · فرع محذوف · قيمة نصّية · costAt بكلفة يوم البيع
const H = require('./h.js'); const fs = require('fs'), path = require('path');
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fail++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 430, h: 900, wait: 3500 });
  await pg.addScriptTag({ content: fs.readFileSync(path.join(__dirname, '../../gmt-fields.js'), 'utf8') });
  const E = (fn) => pg.evaluate(fn);
  const F = await E(() => { const o = {}; o.admin = GMTRole.isAdmin();
    o.c1 = GMTFields.cost({ cost_price: '12.345', net_cost: 9 }); o.c2 = GMTFields.cost({ cost_price: 0, net_cost: 7 }); o.c3 = GMTFields.cost({}); o.c4 = GMTFields.cost(null);
    o.at1 = GMTFields.costAt({ cost_price: 5 }, { cost_price: 12 }); o.at2 = GMTFields.costAt({ cost_price: 0 }, { cost_price: 12 });
    o.s1 = GMTFields.stock({ haleb: '3' }, 'haleb'); o.s2 = GMTFields.stock({}, 'haleb'); o.s3 = GMTFields.stock({ haleb: 'abc' }, 'haleb');
    const ks = GMTBranch.keys('stock'); const p = {}; ks.forEach((k, i) => p[k] = i + 1); o.keys = ks.length; o.tot = GMTFields.total(p); o.exp = ks.reduce((a, k, i) => a + i + 1, 0);
    o.br = GMTFields.branches().length;
    const real = GMTRole.isAdmin; GMTRole.isAdmin = () => false; o.emp = GMTFields.cost({ cost_price: 12 }); o.empAt = GMTFields.costAt({ cost_price: 5 }, {}); GMTRole.isAdmin = real; return o; });
  ok(F.admin === true, 'أدمن (H.ADMIN_INIT)');
  ok(F.c1 === 12.35 && F.c2 === 0 && F.c3 === 0 && F.c4 === 0, 'cost: cost_price أو 0 — net_cost (الحدّ الأدنى للبيع) مو كلفة: ' + [F.c1, F.c2, F.c3, F.c4]);
  ok(F.at1 === 5 && F.at2 === 12, 'costAt: كلفة يوم البيع أوّلاً وإلّا الحاليّة: ' + [F.at1, F.at2]);
  ok(F.s1 === 3 && F.s2 === 0 && F.s3 === 0, 'stock: نصّ ⇒ رقم · ناقص ⇒ 0 · غير رقم ⇒ 0');
  ok(F.keys > 0 && F.tot === F.exp, 'total = مجموع الفروع (' + F.keys + ' فرع): ' + F.tot);
  ok(F.br === F.keys, 'branches() = نفس عدد المفاتيح');
  ok(F.emp === null && F.empAt === null, 'غير الأدمن ⇒ null (cost و costAt)');
  ok(!errs.filter(e => !/favicon|404|Failed to load/.test(e)).length, 'بلا أخطاء جافاسكربت');
  await browser.close();
  console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
