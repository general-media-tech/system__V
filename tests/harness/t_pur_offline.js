// PUR-F94 «ابني المشتريات بلا إنترنت»: شراء فوري والنت مقطوع ⇒ بينحفظ عالجهاز، بينفتح بعدين وبينحفظ مرّة وحدة بكلّ فحوصه
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();
  const [A] = await H.call('/rest/v1/products', [{ name: 'منتج بلا نت', barcode: 'OFF-1', price: 50, wholesale_price: 40, net_cost: 30, cost_price: 10, haleb: 0 }]);
  const { browser, pg, errs } = await (async () => { const o = await H.open('purchase.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 7000 }); return o; })();
  let down = false; await pg.context().route(/\/(rest|functions|storage)\/v1\//, r => down ? r.abort('internetdisconnected') : r.fallback());
  await pg.evaluate(async a => { GMTAsk.confirm = async () => true; openInstantModal(); await new Promise(r => setTimeout(r, 300)); insCart = []; insAddToCart(a); insCart[0].qty = 4; insCart[0].unitPrice = 25; renderInsCart();
    document.getElementById('ins-supplier').value = 'مورّد بلا نت'; document.getElementById('ins-cash-payment').value = '100'; document.getElementById('ins-branch').value = 'haleb'; const r = document.getElementById('ins-receive'); if (r) r.value = 'now'; }, A.id);
  down = true; await pg.context().setOffline(true);
  await pg.evaluate(() => saveInstantPurchase()); await sleep(1500);
  const held = await pg.evaluate(() => ({ n: GMTPurOffline.list().length, open: document.getElementById('instantModal').classList.contains('open'), box: (document.getElementById('gmt-pur-off') || {}).textContent || '' }));
  ok(held.n === 1 && !held.open && /مورّد بلا نت/.test(held.box), 'بلا إنترنت ⇒ انحفظت عالجهاز: ' + JSON.stringify(held));
  down = false; await pg.context().setOffline(false); await pg.reload(); await sleep(7000);
  ok(await pg.evaluate(() => !!document.querySelector('#gmt-pur-off [data-po-open]')), 'بعد إعادة فتح الصفحة: المحفوظة ظاهرة');
  await pg.evaluate(() => { GMTAsk.confirm = async () => true; document.querySelector('#gmt-pur-off [data-po-open]').click(); }); await sleep(1200);
  const form = await pg.evaluate(() => ({ s: document.getElementById('ins-supplier').value, c: document.getElementById('ins-cash-payment').value, b: document.getElementById('ins-branch').value, q: insCart[0] && insCart[0].qty }));
  ok(form.s === 'مورّد بلا نت' && form.c === '100' && form.b === 'haleb' && form.q === 4, '«افتحها» ⇒ النافذة معبّاية: ' + JSON.stringify(form));
  await pg.evaluate(() => saveInstantPurchase()); await sleep(5000);
  const D = await H.call('/__dump', undefined, 'GET'), I = (D.import_log || []).filter(x => x.supplier === 'مورّد بلا نت'), P = D.products.find(p => p.id === A.id);
  const left = await pg.evaluate(() => GMTPurOffline.list().length);
  ok(I.length === 1 && Number(P.haleb) === 4 && left === 0, `انحفظت مرّة وحدة (${I.length}) · المخزون ${P.haleb} · المحفوظ الباقي ${left}`);
  ok(!errs.filter(e => !/Failed to load resource|ERR_INTERNET/.test(e)).length, 'بلا أخطاء JS: ' + JSON.stringify(errs.filter(e => !/Failed to load/.test(e)).slice(0, 2)));
  await browser.close();
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 500)); process.exit(2); });
