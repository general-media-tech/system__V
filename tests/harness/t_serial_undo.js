// WAR-D01e (GMT-DLV-0041 · فحص الجلسة A بمتصفّح حقيقي): نافذة أرقام القطع بنقطة البيع — المكرّر كهرماني «⚠️ مكرّر» مو أحمر ·
// عدّاد «المتبقي» · «✅ اكتملت الأرقام» · زرّ «تراجع عن آخر قراءة» بيشيل آخر رقم وبيرجّع التركيز.
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const A = '490154203237518', B = '353456789012348';
(async () => {
  await H.seed();
  const [P] = await H.call('/rest/v1/products', [{ name: 'هاتف تراجع', barcode: 'UN01', price: 300, wholesale_price: 250, cost_price: 200, daraa: 5, serial_req: 'imei' }]);
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 820, mobile: true, wait: 7000 });
  await pg.evaluate(pid => { newInvoice(); addToCartFromDetail(pid); cart[pid].qty = 2; renderCart(); posSerialOpen(pid); }, P.id);
  await pg.waitForTimeout(400);
  const typeIn = async v => { await pg.fill('#ps-in', v); await pg.press('#ps-in', 'Enter'); await pg.waitForTimeout(500); };
  await typeIn(A);
  let s = await pg.evaluate(() => ({ list: document.getElementById('ps-list').innerText, undo: getComputedStyle(document.querySelector('[data-ps-undo]')).display, focus: document.activeElement && document.activeElement.id }));
  ok(/المتبقي\s*1/.test(s.list), 'العدّاد: المُدخَل 1/2 · المتبقي 1: ' + s.list.slice(0, 60).replace(/\n/g, ' '));
  ok(s.undo !== 'none' && s.focus === 'ps-in', 'زرّ التراجع بيبيّن والتركيز رجع لخانة المسح');
  await typeIn(A);
  s = await pg.evaluate(() => { const m = document.getElementById('ps-msg'); return { t: m.textContent, c: getComputedStyle(m).color }; });
  ok(/مكرّر/.test(s.t) && s.c === 'rgb(180, 83, 9)', 'المكرّر كهرماني «⚠️ مكرّر» مو أحمر: ' + s.t.slice(0, 40) + ' ' + s.c);
  await typeIn(B);
  s = await pg.evaluate(() => document.getElementById('ps-list').innerText);
  ok(/اكتملت الأرقام/.test(s), '٢/٢ ⇐ «✅ اكتملت الأرقام» والنافذة مفتوحة');
  await pg.click('[data-ps-undo]'); await pg.waitForTimeout(300);
  s = await pg.evaluate(pid => ({ n: (cart[pid].serials || []).length, last: (cart[pid].serials || []).map(x => x.code).join(','), msg: document.getElementById('ps-msg').textContent, focus: document.activeElement && document.activeElement.id }), P.id);
  ok(s.n === 1 && s.last === A && /تراجعت عن 353456789012348/.test(s.msg) && s.focus === 'ps-in', 'التراجع شال آخر رقم (B) وبقي A والتركيز رجع: ' + JSON.stringify(s));
  const bad = errs.filter(e => !/favicon|Failed to load resource|404|400/.test(e));
  ok(!bad.length, 'لا أخطاء JS: ' + JSON.stringify(bad.slice(0, 2)));
  await browser.close();
  console.log(fails ? `FAIL=${fails} (pass ${pass})` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
