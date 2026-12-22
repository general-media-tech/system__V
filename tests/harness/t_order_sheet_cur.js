// (PRT-F23 · seq 2330) ورقة الأوردر الكبيرة: المبلغ بالليرة تلقائياً مع اختيار الدولار قبل الطباعة — مفرد · جماعي · PDF · معاينة
const H = require('./h.js'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const [o] = await H.call('/rest/v1/gmt_orders', [{ name: 'زبون تجربة', phone: '0900000000', product: 'كاميرا', qty: 1, price: 1420, collect_amount: 1420, status: 'pending', branch: 'حلب', address: 'حلب — الفرقان', shipping_company: 'الأمل' }]);
  const { browser, pg, errs } = await H.open('orders.html', { w: 390, h: 844, wait: 4500 });
  await pg.evaluate(() => { window.__p = []; window.GMTPrintWhenReady = w => { window.__p.push(w.document.documentElement.outerHTML + [...w.document.querySelectorAll('iframe')].map(f => f.srcdoc).join('')); }; GMTFx.setDisp && GMTFx.setDisp('usd'); });
  const amt = h => (/class="v">([^<]*)</.exec(h) || [])[1], want = await pg.evaluate(() => Math.round(1420 * GMTFx.rate()).toLocaleString('en-US') + ' S.P');
  const last = async n => { await pg.waitForFunction(k => window.__p.length >= k, n, { timeout: 15000 }); return amt(await pg.evaluate(() => window.__p[window.__p.length - 1])); };
  pg.evaluate(id => { printOrder(id); }, o.id); await pg.waitForSelector('#sheetCur #sc-go');
  ok(await pg.inputValue('#sc-cur') === 'syp' && (await pg.textContent('#sc-amt')) === want, 'النافذة تفتح على الليرة ولو الشاشة بالدولار: ' + await pg.textContent('#sc-amt'));
  ok(await pg.evaluate(() => { const b = document.querySelector('#sheetCur').firstChild.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight; }), 'النافذة ضمن شاشة الهاتف');
  await pg.click('#sc-go'); let a = await last(1); ok(a === want, 'الورقة المفردة تنطبع بالليرة: ' + a);
  await pg.evaluate(id => { printOrder(id); }, o.id); await pg.waitForSelector('#sc-go'); await pg.selectOption('#sc-cur', 'usd'); await pg.click('#sc-go'); a = await last(2); ok(a === '$1,420.00', 'واختيار الدولار يطبعها بالدولار: ' + a);
  await pg.evaluate(id => { printOrder(id); }, o.id); await pg.waitForSelector('#sc-x'); await pg.click('#sc-x'); await pg.waitForTimeout(400); ok(await pg.evaluate(() => window.__p.length === 2 && !document.querySelector('#sheetCur')), 'الإغلاق لا يطبع شيئاً');
  await pg.evaluate(id => { window.__s = null; GMTShare.sheet = async h => { window.__s = h; return 'x'; }; shareOrderPdf(id); }, o.id); await pg.waitForSelector('#sc-go'); await pg.click('#sc-go'); await pg.waitForFunction(() => window.__s); ok(amt(await pg.evaluate(() => window.__s)) === want, 'PDF الأوردر بالليرة');
  for (const [c, w] of [['syp', want], ['usd', '$1,420.00']]) {
    const n = await pg.evaluate(() => window.__p.length); await pg.evaluate(id => { openBulkPrint(); document.querySelectorAll('.bp-chk').forEach(x => { x.checked = x.value === String(id); }); }, o.id);
    if (c === 'syp') ok(await pg.inputValue('#bp-cur') === 'syp', 'الجماعية: الافتراضي ليرة'); else await pg.selectOption('#bp-cur', c);
    await pg.evaluate(() => { doBulkPrint(); }); a = await last(n + 1); ok(a === w, 'الجماعية ' + c + ': ' + a);
  }
  await pg.evaluate(() => { window.blockIfUnconfirmed = () => false; window.getItemsFromModal = () => [{ name: 'كاميرا', qty: 1, price: 1420 }]; window.draftOrderFromForm = () => orders[0]; return openOrderPreview(); });
  const pv = () => pg.evaluate(() => document.getElementById('prevFrame').srcdoc), exp = await pg.evaluate(() => [sheetAmount(orders[0], 'syp'), sheetAmount(orders[0], 'usd')]);
  ok(amt(await pv()) === exp[0], 'المعاينة قبل الإنشاء بالليرة: ' + amt(await pv())); await pg.evaluate(() => { const s = document.getElementById('prev-cur'); s.value = 'usd'; s.dispatchEvent(new Event('change')); }); await pg.waitForTimeout(500);
  ok(amt(await pv()) === exp[1] && exp[1][0] === '$', 'وبتتبدّل للدولار فوراً: ' + amt(await pv()));
  const same = await pg.evaluate(id => { const x = orders.find(y => y.id == id); return [buildOrderSheetHTML(x, false), buildResSheetHTML({ id: 1, name: 'x', item: 'y', full_price: 100, deposit: 30 }, false)]; }, o.id);
  ok(amt(same[0]) === '$1,420.00', 'صورة الزبون/تيليغرام كما كانت (دولار)'); ok(amt(same[1]) === '$70.00', 'ورقة الحجز كما كانت (دولار)');
  const box = await pg.evaluate(async id => { const x = Object.assign({}, orders.find(y => y.id == id), { price: 12500, collect_amount: 12500, notes: 'ملاحظة طويلة للتجربة '.repeat(8) }); const f = document.createElement('iframe'); f.style.cssText = 'width:794px;height:1123px;position:fixed;left:0;top:0'; document.body.appendChild(f); f.srcdoc = buildOrderSheetHTML(x, false, 'syp'); await new Promise(r => f.onload = r); const d = f.contentDocument, v = d.querySelector('.pay-t .v'), n = d.querySelector('.pay-n'), r = v.getBoundingClientRect(), t = d.querySelector('.pay-t').getBoundingClientRect(); window.__shot = f.srcdoc; const tn = v.firstChild, rg = (a, b) => { const g = d.createRange(); g.setStart(tn, a); g.setEnd(tn, b); return g.getBoundingClientRect().left; }; const spRight = rg(tn.length - 1, tn.length) > rg(0, 1); const out = { spRight, v: v.textContent, one: r.height < 60, inn: r.left >= t.left && r.right <= t.right, notes: Math.round(n.getBoundingClientRect().width), over: d.documentElement.scrollWidth <= 795 }; f.remove(); return out; }, o.id);
  ok(box.spRight, '«S.P» يمين الرقم مو مقلوبة (seq 2105)'); ok(box.one && box.inn && box.over && box.notes > 200, 'مبلغ بسبع خانات بسطر واحد داخل المربّع والملاحظات إلها مكان: ' + JSON.stringify(box));
  if (process.env.SHOT) { const h = await pg.evaluate(() => window.__shot); const q = await browser.newPage({ viewport: { width: 794, height: 800 } }); await q.setContent(h); await q.waitForTimeout(800); await q.screenshot({ path: process.env.SHOT }); await pg.evaluate(id => { printOrder(id); openBulkPrint(); }, o.id); await pg.waitForTimeout(600); await pg.screenshot({ path: process.env.SHOT.replace('.png', '2.png') }); }
  ok(!errs.filter(e => !/favicon|manifest|Failed to load resource|is sandboxed/.test(e)).length, 'لا أخطاء JS: ' + JSON.stringify(errs.slice(0, 2)));
  await browser.close(); console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
