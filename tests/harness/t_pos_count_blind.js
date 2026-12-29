// (INV-F76) جرد الفرع بنقطة البيع: عدّ أعمى للموظّف (رقم النظام والفرق ما بينشافوا) · مطفي ⇐ متل ما كان
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { prods } = await H.seed(); const id = String(prods[0].id);
  await H.call('/rest/v1/products?id=eq.' + id, { haleb: 7, daraa: 7 }, 'PATCH');
  const run = async mode => {
    if (mode === 'on') await H.call('/rest/v1/gmt_settings', [{ key: 'stocktake_blind', value: mode }]); else await H.call('/rest/v1/gmt_settings?key=eq.stocktake_blind', { value: mode }, 'PATCH');
    const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, mobile: true, wait: 6000 });
    await pg.evaluate(() => { Object.keys(localStorage).filter(k => /^gmt_stockcount/.test(k)).forEach(k => localStorage.removeItem(k)); openStockCount(); });
    await sleep(2000); await pg.fill('#sc-search', 'كاميرا تجربة 0'); await pg.dispatchEvent('#sc-search', 'input'); await sleep(400);
    const r = await pg.evaluate(id => { const vis = s => [...document.querySelectorAll('#stockcount-modal ' + s)].some(e => e.offsetParent !== null); const inp = document.querySelector('[data-sc-id="' + id + '"]');
      scYes(id); inp.value = ''; scCountKey({ key: 'Enter', preventDefault() {}, target: inp }, id);
      return { sys: vis('.sc-k'), yes: vis('[data-sc-yes]'), where: vis('[data-sc-where]'), filled: (document.querySelector('[data-sc-id="' + id + '"]') || {}).value, inp: !!inp }; }, id);
    await browser.close(); return { ...r, errs: errs.filter(e => !/favicon|net::|Failed to load resource/.test(e)) };
  };
  const on = await run('on');
  ok(on.inp && !on.sys && !on.yes && !on.where, 'أعمى: ولا رقم نظام ولا زرّ «نعم» ولا «وين أعداده» ' + JSON.stringify(on));
  ok(on.filled === '' && !on.errs.length, 'أعمى: Enter على خانة فاضية ما بيعبّيها برقم النظام');
  const off = await run('off');
  ok(off.sys && off.yes && off.where && off.filled !== '', 'مطفي: الشاشة متل ما كانت ' + JSON.stringify(off));
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
