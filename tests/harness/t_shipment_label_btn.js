// (PRT-F13 · تسليم 0072) ملصق الشحنة 100×150: مخفيّ بلا طابعة عريضة · يظهر معها · طابور يطبع ويستثني المرتجع · الإرسال لطابعة USB وهمية بصيغة TSPL
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const row = (name, x) => Object.assign({ name, phone: '0933000999', product: 'كاميرا', qty: 1, price: 142, collect_amount: 142, status: 'pending', branch: 'حلب', address: 'حلب — الفرقان شارع الأمير', shipping_company: 'الأمل' }, x || {});
  for (const r of [row('زبون شحنة أول'), row('زبون شحنة ثاني', { phone: '0933000998' }), row('زبون مرتجع', { status: 'returned', phone: '0933000997' })]) console.log('seed', JSON.stringify(await H.call('/rest/v1/gmt_orders', [r])).slice(0, 80));
  const { browser, pg, errs } = await H.open('orders.html', { w: 390, h: 844, wait: 4500 });
  const btns = () => pg.evaluate(() => document.querySelectorAll('[onclick^="printShipmentLabel("]').length);
  await pg.evaluate(() => window.openBulkPrint()); await pg.waitForSelector('#bulkPrint [data-bulk-slips]', { timeout: 8000 });
  ok(await btns() === 0 && await pg.evaluate(() => !document.querySelector('[data-bulk-ship]')), 'بلا طابعة عريضة: لا زرّ شحنة أبداً');
  await pg.evaluate(async () => { document.getElementById('bulkPrint').remove(); await slipLoad(); const p = GMTPrint.addPrinter({ model: 'wide-label', conn: 'usb' }); GMTPrint.updatePrinter(p.id, { language: 'TSPL' }); _shipPt = 0;
    window.__usb = []; const dev = { opened: false, productName: 'Fake', configuration: { interfaces: [{ interfaceNumber: 0, alternates: [{ alternateSetting: 0, endpoints: [{ direction: 'out', endpointNumber: 1 }] }] }] }, open: async () => { dev.opened = true; }, claimInterface: async () => {}, transferOut: async (e, d) => { window.__usb.push([d.length, new TextDecoder('latin1').decode(d.slice(0, 90))]); return { status: 'ok' }; } };
    Object.defineProperty(navigator, 'usb', { configurable: true, value: { requestDevice: async () => dev, getDevices: async () => [dev] } }); render(); });
  await pg.waitForTimeout(800); ok(await btns() >= 1, 'مع طابعة عريضة: زرّ 📦 ظهر على بطاقات الأوردرات (' + await btns() + ')');
  await pg.evaluate(() => window.openBulkPrint()); await pg.waitForSelector('[data-bulk-ship]', { timeout: 8000 }); ok(true, 'زرّ «ملصقات شحنة» بنافذة الطباعة الجماعية');
  const r = await pg.evaluate(() => printShipmentLabels(orders.filter(o => /زبون/.test(o.name))));
  ok(r && r.sent === 2 && r.failed === 0, 'الطابور أرسل ٢ واستثنى المرتجع: ' + JSON.stringify(r && { s: r.sent, f: r.failures.map(f => f.error) }));
  const u = await pg.evaluate(() => window.__usb); ok(u.length === 2 && /^SIZE 100 mm,150 mm\r\nGAP 3 mm,0 mm/.test(u[0][1]) && u[0][0] > 100000, 'وصل الطابعة أمر TSPL بمقاس 100×150: ' + JSON.stringify(u[0] && u[0][1].slice(0, 40)));
  ok(await pg.evaluate(() => /أُرسل 2/.test(document.getElementById('shq-t').textContent)), 'النافذة بتعرض النتيجة');
  const png = await pg.evaluate(async () => { const o = orders.find(x => /أول/.test(x.name)); const q = await GMTTpl.renderTemplate(GMTTpl.get('sys_shipment'), { order: '2026-12-20#000247', tracking: '2026-12-20#000247', sender: o.branch, branch: o.branch, receiver: o.name, phone: o.phone, address: o.address, carrier: o.shipping_company, amount: slipAmount(o) }, { dpm: 8 }); return [q.errors, q.warnings, q.canvas.toDataURL()]; });
  ok(!png[0].length, 'القالب بلا أخطاء · تنبيهات: ' + JSON.stringify(png[1])); if (process.env.OUT) require('fs').writeFileSync(process.env.OUT, Buffer.from(png[2].split(',')[1], 'base64'));
  ok(!errs.filter(e => !/favicon|manifest|Failed to load resource/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 2)));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
