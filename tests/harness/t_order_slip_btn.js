// (PRT-F22 · seq 2216) زرّ «🏷️ ملصق» ببطاقة الأوردر ⇒ يطبع ملصق ٤٨×٨٢ فعلاً (الرسم يعبر لطابعة Bluetooth وهمية)
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const [o] = await H.call('/rest/v1/gmt_orders', [{ name: 'لوجين الأحمد', phone: '0933000999', product: 'كاميرا', qty: 1, price: 142, collect_amount: 142, status: 'pending', branch: 'حلب', address: 'حلب — الفرقان شارع الأمير', shipping_company: 'الأمل' }]);
  const { browser, pg, errs } = await H.open('orders.html', { w: 390, h: 844, wait: 4500 });
  await pg.evaluate(() => { window.__w = []; const ch = { properties: { writeWithoutResponse: true }, writeValueWithoutResponse: async (u) => { window.__w.push(Array.from(u)); } }; const svc = { getCharacteristic: async (u) => { if (u === 0xff02) return ch; if (u === 0xff03) return { startNotifications: async () => {} }; throw new Error('x'); } }; const dev = { name: 'M110-1', id: 'd', addEventListener() {}, gatt: { connected: true, connect: async () => ({ getPrimaryService: async (u) => { if (u === 0xff00) return svc; throw new Error('no'); } }) } }; Object.defineProperty(navigator, 'bluetooth', { value: { requestDevice: async () => dev }, configurable: true }); });
  const has = await pg.evaluate(() => typeof window.printOrderSlip === 'function'); ok(has, 'الدالّة printOrderSlip معرَّفة بصفحة الأوردرات');
  const btns = await pg.evaluate((id) => document.querySelectorAll('button[onclick="printOrderSlip(' + id + ')"]').length, o.id); ok(btns >= 1, 'زرّ «🏷️ ملصق» ظاهر ببطاقة الأوردر (' + btns + ')');
  await pg.evaluate((id) => window.printOrderSlip(id), o.id); await pg.waitForFunction(() => window.__w.some(a => a[0] === 0x1d && a[1] === 0x76), null, { timeout: 20000 }).catch(() => {});
  const heads = await pg.evaluate(() => window.__w.filter(a => a[0] === 0x1d && a[1] === 0x76).map(a => [a[4] | a[5] << 8, a[6] | a[7] << 8]));
  ok(heads.length === 1 && heads[0][0] === 40 && heads[0][1] === 640, 'أُرسلت صورة ٤٠ بايت × ٦٤٠ سطر (٨٠×٣٤ بالطول على رول متّصل ٤٠) للطابعة: ' + JSON.stringify(heads));
  const log = await pg.evaluate(() => JSON.parse(localStorage.getItem('gmt_print_log_v1') || '[]')[0]); ok(log && log.ok !== false, 'سُجّلت المهمّة بسجلّ الطباعة');
  ok(!errs.filter(e => !/favicon|manifest|Failed to load resource/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 2)));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
