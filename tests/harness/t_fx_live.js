// (seq 2861) نقطة البيع مفتوحة والمالك اعتمد سعر جديد ⇒ بيوصل لحاله بلا إعادة تحميل · فاتورة ليرة مفتوحة ما بيتغيّر سعرها، وبيبان إنه مختلف · بلا طلبات زيادة
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const rate = (id, v, at) => H.call('/rest/v1/gmt_fx_rates', { id, pair: 'USD/SYP', source: 'manual', raw: v, proposed: v, approved: v, status: 'approved', decided_by: 'تجربة', decided_at: at });
(async () => {
  await H.seed(); await rate(1, 140, '2026-12-20T00:00:00+00:00');
  const [P] = await H.call('/rest/v1/products', [{ name: 'كابل', barcode: 'FXL1', price: 10, cost_price: 2, daraa: 20 }]);
  const clock = "(()=>{const n=Date.now.bind(Date);window.__sk=0;Date.now=()=>n()+window.__sk;const si=window.setInterval;window.__iv=[];window.setInterval=function(f,t){if(t===600000)window.__iv.push(f);return si.apply(window,arguments)}})();";
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT + clock + 'try{localStorage.removeItem("gmt_fx_rate_v1")}catch(e){};', w: 390, mobile: true, wait: 7000 });
  let n = 0; pg.on('request', r => { if (/gmt_fx_rates/.test(r.url())) n++; });
  const back = ms => pg.evaluate(ms => { window.__sk += ms; document.dispatchEvent(new Event('visibilitychange')); }, ms), now = () => pg.evaluate(() => [GMTFx.rate(), Number(exchangeRate)]);
  ok((await now()).join() === '140,140', 'البداية 140: ' + await now());
  await rate(2, 150, '2026-12-21T00:00:00+00:00');
  await back(1000); await pg.waitForTimeout(700); ok(n === 0, 'رجع للصفحة بعد لحظة ⇒ بلا طلب زيادة: ' + n);
  await back(200000); await pg.waitForTimeout(1200); ok((await now()).join() === '150,150' && n === 1, 'رجع بعد ٣ دقايق ⇒ السعر الجديد وصل بطلب واحد: ' + await now() + ' · ' + n);
  await rate(3, 155, '2026-12-22T00:00:00+00:00'); await pg.evaluate(() => { window.__iv.forEach(f => f()); }); await pg.waitForTimeout(1200);
  ok((await now()).join() === '155,155', 'الصفحة مفتوحة قدّامه ⇒ بيوصل كلّ ١٠ دقايق: ' + await now());
  /* فاتورة ليرة مفتوحة فيها قطعة */
  await pg.evaluate(id => { newInvoice(); addToCartFromDetail(id); quickCurrency('syp'); }, P.id); await pg.waitForTimeout(500);
  const a = await pg.evaluate(() => [invoiceCurrency, Number(exchangeRate), Object.keys(cart).length]);
  await rate(4, 160, '2026-12-23T00:00:00+00:00'); await back(200000); await pg.waitForTimeout(1200);
  const b = await pg.evaluate(() => [invoiceCurrency, Number(exchangeRate), GMTFx.rate(), posRateDiffers()]);
  ok(a.join() === 'syp,155,1' && b.join() === 'syp,155,160,160', 'فاتورة ليرة مفتوحة ⇒ سعرها ضلّ 155، والنظام عارف إنه صار 160: ' + a + ' ⇐ ' + b);
  /* النت مقطوع ⇒ ما بيبعت · رجع ⇒ بيقرا */
  await rate(5, 165, '2026-12-24T00:00:00+00:00'); n = 0;
  await pg.context().setOffline(true); await back(200000); await pg.waitForTimeout(500); const off = n;
  await pg.context().setOffline(false); await pg.waitForTimeout(3200);
  ok(off === 0 && await pg.evaluate(() => GMTFx.rate()) === 165, 'النت مقطوع ⇒ ولا طلب · رجع ⇒ السعر وصل: ' + off + ' · ' + await pg.evaluate(() => GMTFx.rate()));
  const real = errs.filter(e => !/favicon|status of|net::ERR|Failed to/.test(e)); ok(!real.length, 'بلا أخطاء ' + real.slice(0, 2));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.message.slice(0, 300)); process.exit(1); });
