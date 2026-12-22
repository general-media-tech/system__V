// (PRT-F24/F25 · seq 2217) نافذة الطباعة: وحدات (كرتونة/منتج) + معاينة الرول كاملاً + وحدة بوحدة مع توقّف واستئناف
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 420, height: 900 } }); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(H.BASE + 'robots.txt').catch(() => {}); await pg.setContent('<html><body></body></html>');
  for (const f of ['lib/JsBarcode.all.min.js', 'gmt-modal.js', 'gmt-print.js', 'gmt-print-ui.js', 'gmt-phomemo.js']) await pg.addScriptTag({ url: H.BASE + f + '?t=' + Date.now() });
  const ITEMS = [{ grp: 'كرتونة 1', name: '700D', barcode: '6290000000011', qty: 3 }, { grp: 'كرتونة 1', name: 'بطارية', barcode: '6290000000028', qty: 2 }, { grp: 'كرتونة 2', name: 'فلاش 430EX', barcode: '6290000000035', qty: 4 }, { grp: 'كرتونة 3', name: 'DJI Flip', barcode: '6290000000042', qty: 1 }];
  const stub = () => { window.__w = []; const ch = { properties: { writeWithoutResponse: true }, writeValueWithoutResponse: async (u) => { window.__w.push(Array.from(u)); } }; const svc = { getCharacteristic: async (u) => { if (u === 0xff02) return ch; if (u === 0xff03) return { startNotifications: async () => {} }; throw new Error('x'); } }; const dev = { name: 'M110-1', id: 'd', addEventListener() {}, gatt: { connected: true, connect: async () => ({ getPrimaryService: async (u) => { if (u === 0xff00) return svc; throw new Error('no'); } }) } }; Object.defineProperty(navigator, 'bluetooth', { value: { requestDevice: async () => dev }, configurable: true }); };
  await pg.evaluate(stub); await pg.evaluate((I) => { localStorage.clear(); localStorage.setItem('gmt_phomemo_v1', JSON.stringify({ w: 40, h: 30, dens: 10, name: true, code: true, strip: true })); GMTPhomemo.open(I); }, ITEMS);
  await pg.waitForSelector('#gmt-pm [data-uk]', { timeout: 8000 }); await pg.waitForTimeout(800);
  const q = (s) => pg.evaluate((s) => document.querySelectorAll('#gmt-pm ' + s).length, s);
  ok(await q('[data-uk]') === 3, '① ثلاث وحدات (كرتونة ١ · ٢ · ٣) تظهر للاختيار');
  const sum = await pg.innerText('#gmt-pm [data-roll]'); ok(/10 ملصق/.test(sum) && /3 وحدة/.test(sum), '② ملخّص الرول: ١٠ ملصقات · ٣ وحدات — ' + sum.split('\n')[0].slice(0, 60));
  ok(await q('[data-rs] canvas') >= 1, '② معاينة الرول تعرض شريطاً فعلياً (لا الملصق الأوّل فقط)');
  const h1 = await pg.evaluate(() => document.querySelector('#gmt-pm [data-rs] canvas').height); ok(h1 > 30 * 8 * 5, '② ارتفاع الشريط يتّسع لملصقات كثيرة ورا بعضها (' + h1 + ' نقطة)');
  // اختيار وحدة واحدة فقط
  await pg.evaluate(() => document.querySelectorAll('#gmt-pm [data-uk]')[0].click()); await pg.waitForTimeout(500); await pg.evaluate(() => document.querySelectorAll('#gmt-pm [data-uk]')[2].click()); await pg.waitForTimeout(700);
  const sum2 = await pg.innerText('#gmt-pm [data-roll]'); ok(/4 ملصق/.test(sum2) && /1 وحدة/.test(sum2), '③ تحديد كرتونة ٢ فقط ⇒ ٤ ملصقات · وحدة واحدة');
  ok(/اطبع \(4 ملصق\)/.test(await pg.innerText('#gmt-pm [data-go]')), '③ زرّ الطباعة يعكس العدد المحدَّد');
  await pg.click('#gmt-pm [data-go]'); await pg.waitForFunction(() => /انبعت|طُبع/.test(document.querySelector('#gmt-pm [data-st]').textContent), null, { timeout: 20000 }); await pg.waitForTimeout(300);
  const printedBytes = await pg.evaluate(() => window.__w.filter(a => a[0] === 0x1d && a[1] === 0x76).length); ok(printedBytes >= 1, '③ طُبعت الكرتونة المحدَّدة فقط (مهمّة/مهامّ: ' + printedBytes + ')');
  // وضع وحدة بوحدة + توقّف + استئناف بعد إغلاق/فتح
  await pg.evaluate(() => { localStorage.removeItem('gmt_print_units_v1'); document.querySelector('#gmt-pm')._gmtClose(); }); await pg.waitForTimeout(300);
  await pg.evaluate((I) => { window.__w.length = 0; GMTPhomemo.open(I); }, ITEMS); await pg.waitForSelector('#gmt-pm [data-uk]'); await pg.waitForTimeout(700);
  await pg.evaluate(() => { document.querySelector('#gmt-pm [name="gmt-um"][value="step"]').click(); });
  ok(/كرتونة 1/.test(await pg.innerText('#gmt-pm [data-go]')), '④ وضع «وحدة بوحدة»: الزرّ يعرض الوحدة التالية (كرتونة ١)');
  await pg.click('#gmt-pm [data-go]'); await pg.waitForFunction(() => /توقّفت هنا/.test(document.querySelector('#gmt-pm [data-st]').textContent), null, { timeout: 20000 }); await pg.waitForTimeout(300);
  ok(/كرتونة 2/.test(await pg.innerText('#gmt-pm [data-go]')), '④ بعد الأولى يتوقّف ويعرض «كرتونة ٢» للتالية');
  ok(/1 مطبوعة/.test(await pg.innerText('#gmt-pm [data-units]')), '④ علامة ✔ مطبوعة على الأولى');
  await pg.evaluate(() => { document.querySelector('#gmt-pm')._gmtClose(); }); await pg.waitForTimeout(300);
  await pg.evaluate((I) => GMTPhomemo.open(I), ITEMS); await pg.waitForSelector('#gmt-pm [data-uk]'); await pg.waitForTimeout(700);
  ok(/1 مطبوعة/.test(await pg.innerText('#gmt-pm [data-units]')), '⑤ الاستئناف: بعد إغلاق وفتح النافذة تبقى الكرتونة ١ معلَّمة مطبوعة (لا تكرار)');
  await pg.evaluate(() => { document.querySelector('#gmt-pm [name="gmt-um"][value="step"]').click(); });
  ok(/كرتونة 2/.test(await pg.innerText('#gmt-pm [data-go]')), '⑤ والتالية المقترحة كرتونة ٢');
  await pg.evaluate(() => document.querySelector('#gmt-pm [data-ua="reset"]').click()); await pg.waitForTimeout(300);
  ok(!/مطبوعة/.test(await pg.innerText('#gmt-pm [data-units]')), '⑤ «مسح علامات المطبوع» يعيد الدفعة من الأوّل');
  ok(!errs.length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 2)));
  await pg.screenshot({ path: '/tmp/claude-0/s/484964160170/scratchpad/units.png' });
  await b.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
