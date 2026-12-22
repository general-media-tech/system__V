// (PRT-F22b · seq 2229) ملصقات الأوردرات الجماعية: معاينة ثمّ طباعة + المبلغ بالليرة S.P (ست خانات) (الرسم يعبر لطابعة Bluetooth وهمية)
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const [o] = await H.call('/rest/v1/gmt_orders', [{ name: 'لوجين الأحمد', phone: '0933000999', product: 'كاميرا', qty: 1, price: 142, collect_amount: 142, status: 'pending', branch: 'حلب', address: 'حلب — الفرقان شارع الأمير', shipping_company: 'الأمل' }]);
  const { browser, pg, errs } = await H.open('orders.html', { w: 390, h: 844, wait: 4500 });
  await pg.evaluate(() => { window.__w = []; const ch = { properties: { writeWithoutResponse: true }, writeValueWithoutResponse: async (u) => { window.__w.push(Array.from(u)); } }; const svc = { getCharacteristic: async (u) => { if (u === 0xff02) return ch; if (u === 0xff03) return { startNotifications: async () => {} }; throw new Error('x'); } }; const dev = { name: 'M110-1', id: 'd', addEventListener() {}, gatt: { connected: true, connect: async () => ({ getPrimaryService: async (u) => { if (u === 0xff00) return svc; throw new Error('no'); } }) } }; Object.defineProperty(navigator, 'bluetooth', { value: { requestDevice: async () => dev }, configurable: true }); });
  const [o2] = await H.call('/rest/v1/gmt_orders', [{ name: 'سارة', phone: '0944111222', product: 'عدسة', qty: 1, price: 9000, collect_amount: 9000, status: 'pending', branch: 'حمص', address: 'حمص — جرة شياح — شارع الحمرا بناء 5', shipping_company: 'المفتي' }]);
  await pg.evaluate(() => { try { localStorage.setItem('gmt_disp_cur', 'syp'); } catch (_) {} });
  await pg.evaluate(() => window.openBulkPrint()); await pg.waitForSelector('#bulkPrint [data-bulk-slips]', { timeout: 8000 });
  ok(true, 'زرّ «ملصقات صغيرة» موجود بنافذة الطباعة الجماعية');
  await pg.evaluate(() => window.bulkSlipPrint()); await pg.waitForSelector('#slipPrev canvas', { timeout: 25000 }).catch(() => {});
  const n = await pg.evaluate(() => document.querySelectorAll('#slipPrev canvas').length); ok(n >= 1, 'معاينة الملصقات ظهرت (' + n + ' صورة)');
  await pg.evaluate(() => document.getElementById('slipGo').click()); await pg.waitForFunction(() => window.__w.some(a => a[0] === 0x1d && a[1] === 0x76), null, { timeout: 25000 }).catch(() => {});
  const heads = await pg.evaluate(() => window.__w.filter(a => a[0] === 0x1d && a[1] === 0x76).map(a => [a[4] | a[5] << 8, a[6] | a[7] << 8]));
  ok(heads.length >= 1 && heads.every(h => h[0] === 40), 'أُرسلت صور بعرض الرول ٤٠ بايت للطابعة: ' + JSON.stringify(heads).slice(0, 80));
  // وحدات (seq 2238): ذاكرة المطبوع + وضع «أوردراً أوردراً» + تخطّي ما طُبع
  await pg.waitForFunction(() => !document.getElementById('slipPrev'), null, { timeout: 15000 }).catch(() => {});
  const mem = await pg.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('gmt_order_slips_printed') || '{}')).length); ok(mem >= 1, 'بعد الطباعة انحفظ الأوردر كـ«طُبع ملصقه» (' + mem + ')');
  await pg.evaluate(() => window.openBulkPrint()); await pg.waitForSelector('#bulkPrint .bp-chk', { timeout: 6000 });
  ok(await pg.evaluate(() => /طُبع ملصقه/.test(document.getElementById('bulkPrint').innerText)), 'قائمة الجماعية تعلّم «🏷️ طُبع ملصقه»');
  await pg.evaluate(() => window.bulkSlipPrint()); await pg.waitForSelector('#slipPrev #slipGo', { timeout: 20000 });
  ok(await pg.evaluate(() => document.getElementById('sp-skip').checked && document.getElementById('slipGo').disabled), 'تخطّي المطبوع مفعّل افتراضياً ⇒ لا شيء للطباعة');
  await pg.evaluate(() => { const k = document.getElementById('sp-skip'); k.checked = false; k.dispatchEvent(new Event('change')); const m = document.getElementById('sp-mode'); m.value = 'step'; m.dispatchEvent(new Event('change')); });
  ok(await pg.evaluate(() => /اطبع التالي \(1 \/ 1\)/.test(document.getElementById('slipGo').textContent)), 'وضع أوردراً أوردراً: «اطبع التالي (1 / 1)»');
  for (const v of ['cut', 'cont']) { await pg.selectOption('#sp-roll', v); const d = await pg.evaluate(() => { const c = document.querySelector('#slipPrevBody canvas'); return [c.width, c.height]; }); ok(d[1] > d[0] && d[1] === 640, 'المعاينة بالطول متل الورق (' + v + '): ' + d.join('×')); }
  const n0 = await pg.evaluate(() => window.__w.filter(a => a[0] === 0x1d && a[1] === 0x76).length);
  await pg.evaluate(() => document.getElementById('slipGo').click()); await pg.waitForFunction((n) => window.__w.filter(a => a[0] === 0x1d && a[1] === 0x76).length > n, n0, { timeout: 25000 }).catch(() => {});
  ok(await pg.evaluate((n) => window.__w.filter(a => a[0] === 0x1d && a[1] === 0x76).length === n + 1, n0), 'كبسة «اطبع التالي» أرسلت ملصقاً واحداً فقط');
  const amt = await pg.evaluate(async () => { await slipLoad(); const o = orders.find(x => /لوجين/.test(x.name)); return o ? slipAmount(o) : null; });
  ok(amt && /S\.P/.test(amt) && !/[\u2066\u2069]/.test(amt), 'المبلغ بالليرة S.P بلا رموز اتّجاه: ' + amt);
  const fit = await pg.evaluate(async () => { const t = slipTpl(), r = await GMTTpl.renderTemplate(t, Object.assign(slipData(orders.find(x => /لوجين/.test(x.name))), { amount: '12,500,000 S.P' }), { dpm: 8 }); return r.errors.length; }); ok(fit === 0, 'مبلغ طويل (ثماني خانات) يمرّ بلا أخطاء رسم');
  ok(!errs.filter(e => !/favicon|manifest|Failed to load resource/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 2)));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
