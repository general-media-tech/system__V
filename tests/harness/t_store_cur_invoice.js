// المالك ٢٧ ك١ (2959) «صيد هذا النمط بكل مكان لما نحول العملات حتى بالمتجر»: زبون بيتسوّق بالليرة ⇒ فاتورته ورسائل الواتساب بالليرة وبنفس مجموع السلّة · وبالدولار ما تغيّر شي
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed(); await H.call('/rest/v1/gmt_store', [{ id: 1, banners: [], categories: [{ id: 'c1', name: 'كاميرات' }], products: [{ id: 'p1', name: 'حقيبة', price: 40.33, images: ['logo.jpg'], category_ids: ['c1'] }] }]);
  const { browser, pg, errs } = await H.open('store.html', { wait: 5000 });
  const run = (cur, pay) => pg.evaluate(async ([cur, pay]) => {
    window.__wa = []; window.GMTOpenExt = u => window.__wa.push(decodeURIComponent(u)); window.__storeInvoiceHTML = ''; sendTG = async m => { window.__tg = m; return true; };
    if (window.GMTRelay) GMTRelay.jsonbinOrder = async () => false; GMTFx.setDisp(cur); _storeCoupon = null;
    store.cart = [{ id: 'p1', name: 'حقيبة', price: 40.33, qty: 3, categoryId: 'c1', images: [] }, { id: 'p9', name: 'قطعة', price: 11.11, qty: 1, images: [] }];
    const sub = sypCartSub(), fee = Math.round(storeOrderFee(132.1) * storeRate());
    await submitOrder('زبون', '0933000444', 'دمشق', '', pay); await new Promise(r => setTimeout(r, 2200));
    const t = String(window.__storeInvoiceHTML || '').replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const c = document.getElementById('inv-wa-confirm'); return { tot: (sub + fee).toLocaleString('en-US'), sub: sub.toLocaleString('en-US'), inv: t, conf: c ? decodeURIComponent(c.href) : '', wa: window.__wa.join('\n'), tg: window.__tg };
  }, [cur, pay]);
  const a = await run('syp', 'cod');
  ok(a.inv.includes(a.tot + ' S.P') && a.inv.includes(a.sub + ' S.P') && /ليرة سورية/.test(a.inv) && !/\$/.test(a.inv), 'ليرة ⇒ الفاتورة كلّها ليرة وبمجموع السلّة ' + a.tot);
  ok(a.conf.includes(a.tot + ' S.P') && !/\$/.test(a.conf), 'رسالة التأكيد بالليرة: ' + a.conf.slice(-60));
  ok(/\$/.test(a.tg), 'تيليغرام الموظّفين بضلّ بالدولار');
  const b = await run('syp', 'whatsapp'); ok(b.wa.includes(b.tot + ' S.P') && !/\$/.test(b.wa), 'رسالة الواتساب بالليرة: ' + b.wa.replace(/\s+/g, ' ').slice(-110));
  const c = await run('usd', 'cod'); ok(/134\.10 \$/.test(c.inv.replace(/134 ?\. ?10/, '134.10')) && !/S\.P/.test(c.inv) && /134\.10 \$/.test(c.conf), 'دولار ⇒ متل ما كان: 134.10');
  ok(!errs.filter(e => !/favicon|404|400|500|409|Failed to load|net::/.test(e)).length, 'بلا أخطاء JS ' + errs.filter(e => !/favicon|404|400|500|409|Failed to load|net::/.test(e)).slice(0, 2));
  await browser.close(); console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.stack); process.exit(1); });
