// الجرد: رسائل «المشتريات» بتنقبل من نفس الموقع بس
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed(); const { browser, pg } = await H.open('inventory.html', { wait: 4500, init: H.ADMIN_INIT });
  const send = (o, id) => pg.evaluate(([o, id]) => { window.dispatchEvent(new MessageEvent('message', { origin: o || location.origin, data: { source: 'gmt_purchases', type: 'products_sync', products: [{ id, name: 'منتج ' + id, barcode: id, group: 'تجربة' }] } })); }, [o, id]).then(() => pg.waitForTimeout(1200));
  const has = async id => (await H.call('/rest/v1/products?id=eq.' + id + '&select=id,group_name', undefined, 'GET'));
  await send('https://example.org', 'msg-out'); ok((await has('msg-out')).length === 0, 'موقع غريب ⇒ ولا شي');
  await send('', 'msg-in'); const r = await has('msg-in'); ok(r.length === 1 && r[0].group_name === 'تجربة', 'نفس الموقع ⇒ متل قبل، والمجموعة بتنحفظ');
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
