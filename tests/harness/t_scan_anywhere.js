// (LNS-F46 · المالك seq 2630 + 2636 + 2637 + 2644) «مجرد ما ادق باركود لحاله يقراه وين ما كنا»: منتج · قطعة · أوردر · نقل · شحنة أوروبا · كفالة، حسب الصفحة والصلاحية — بيانات اصطناعية
const H = require('./h.js'), fs = require('fs');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const src = fs.readFileSync(__dirname + '/t_wedge.js', 'utf8'), SCAN = eval('`' + /const SCAN = `([\s\S]*?)`;/.exec(src)[1] + '`');
const real = e => !/Failed to load|favicon|status of|ERR_|404|400/.test(e);
(async () => {
  await H.seed();
  const [P] = await H.call('/rest/v1/products', [{ name: 'كاميرا الشبكة', barcode: '4549292000016', maker_barcode: 'MKR-778899', price: 300, wholesale_price: 251, cost_price: 199, daraa: 3, haleb: 5 }]);
  await H.call('/rest/v1/gmt_serials', [{ code: 'NETSN10001', kind: 'serial', product_id: P.id, product_name: P.name, status: 'in_stock', branch_key: 'daraa' }, { code: '356938035643809', kind: 'imei', product_id: P.id, product_name: P.name, status: 'sold', branch_key: 'haleb', sale_inv_number: 'INV-HL-9', sale_invoice_id: 'x9', purchase_invoice_id: 951 }]);
  await H.call('/rest/v1/gmt_orders', [{ id: 88001, name: 'زبون درعا', branch: 'درعا', status: 'shipped', tracking_number: '771234', serial_code: '24-12-2026#000881', items_json: [{ name: P.name, qty: 2 }] }, { id: 88002, name: 'زبون حلب السرّي', branch: 'حلب', status: 'shipped', tracking_number: '771235', items_json: [] }]);
  await H.call('/rest/v1/branch_stock_transfers', [{ id: 't-net-1', transfer_number: 'TRF-77001', from_branch: 'haleb', from_branch_name: 'حلب', to_branch: 'daraa', to_branch_name: 'درعا', status: 'pending' }]);
  await H.call('/rest/v1/stock_transfer_items', [{ transfer_id: 't-net-1', product_name: P.name, qty: 4 }]);
  await H.call('/rest/v1/gmt_eu_parcels', [{ title: 'فلاش أوروبا', tracking: '01234567890123', status: 'delivered', seller: 'بائع', eur_price: 77 }]);
  await H.call('/rest/v1/warranties', [{ short_id: 'wnet1', product_name: 'عدسة مكفولة', serial_no: 'WSN556677', customer_name: 'صاحب الكفالة', branch_name: 'حلب', expiry_date: '2099-01-01', status: 'active' }]);
  const S = (pg, c, o) => pg.evaluate(([c, o]) => __scan(c, o), [c, o || {}]);
  const card = async pg => { await pg.waitForFunction(() => { const e = document.querySelector('[data-scan-card]'); return e && !/عم دوّر/.test(e.textContent); }, null, { timeout: 12000 }).catch(() => {}); return pg.evaluate(() => (document.querySelector('[data-scan-card]') || {}).textContent || ''); };
  const only = process.env.ONLY || '';

  /* ① الرئيسية: أدمن وموظّف */
  if (!only || only === 'home') for (const [who, init] of [['أدمن', H.ADMIN_INIT], ['موظّف', H.STAFF_INIT]]) {
    const { browser, pg, errs } = await H.open('home.html', { init, w: 1366, h: 900, mobile: false, wait: 5000 }); await pg.evaluate(SCAN); const A = who === 'أدمن'; let t;
    await S(pg, '4549292000016'); t = await card(pg); ok(/كاميرا الشبكة/.test(t) && /\$300/.test(t) && !/199|251/.test(t), who + ' · باركود منتج ⇒ اسمه وسعره وبلا كلفة ولا جملة');
    await S(pg, 'mkr-778899', { lay: 'ar' }); t = await card(pg); ok(A ? true : /انقرأ/.test(t), who + ' · والبطاقة مفتوحة: مسحة تانية بتبدّلها');
    await S(pg, '014549292000016210'.length ? '0104549292000016' + '21NETSN10001' : ''); t = await card(pg); ok(/كاميرا الشبكة/.test(t) && /القطعة عنّا/.test(t), who + ' · باركود العلبة الطويل (GS1) ⇒ المنتج ورقم القطعة');
    await S(pg, 'NETSN10001'); t = await card(pg); ok(/رقم قطعة/.test(t) && /القطعة عنّا/.test(t), who + ' · سيريال ⇒ القطعة ووين');
    await S(pg, '356938035643809'); t = await card(pg); ok(/مباعة/.test(t) && (A ? /INV-HL-9/.test(t) && /فاتورة الشراء/.test(t) : !/INV-HL-9|فاتورة الشراء/.test(t)), who + ' · IMEI مباع بفرع تاني ⇒ ' + (A ? 'فاتورة بيعه وشرائه' : 'مباع بس، بلا فاتورة فرع تاني'));
    await S(pg, '771234'); t = await card(pg); ok(/أوردر زبون درعا/.test(t) && /كاميرا الشبكة/.test(t), who + ' · رقم تتبّع أوردر ⇒ الأوردر وقطعه');
    await S(pg, '771235'); t = await card(pg); ok(A ? /زبون حلب السرّي/.test(t) : /لفرع حلب/.test(t) && !/السرّي/.test(t), who + ' · أوردر فرع تاني ⇒ ' + (A ? 'كامل' : 'بلا اسم الزبون'));
    await S(pg, 'TRF-77001'); t = await card(pg); ok(/من حلب إلى درعا/.test(t) && /4 قطعة/.test(t) && (A || /استلمها/.test(t)), who + ' · فاتورة نقل ⇒ من وين لوين وشو فيها');
    await S(pg, '%0050670' + '01234567890123' + '101276'); t = await card(pg); ok(A ? /فلاش أوروبا/.test(t) && /استلمها/.test(t) : /شحنة جاية من أوروبا/.test(t) && !/فلاش أوروبا|77/.test(t.replace(/انقرأ.*/, '')), who + ' · باركود DPD الطويل ⇒ ' + (A ? 'الشحنة وزرّ استلامها' : 'بلا تفاصيل، ما إله وصول للمشتريات'));
    await S(pg, 'WSN556677'); t = await card(pg); ok(/عدسة مكفولة/.test(t) && /سارية/.test(t) && (A ? /صاحب الكفالة/.test(t) : !/صاحب الكفالة/.test(t)), who + ' · سيريال مكفول ⇒ الكفالة' + (A ? '' : ' بلا اسم زبون فرع تاني'));
    await S(pg, 'NOPE998877'); t = await card(pg); ok(/مو معروف/.test(t), who + ' · باركود غريب ⇒ بيقول مو معروف');
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(400); ok(!(await pg.$('[data-scan-card]')), who + ' · Esc بيسكّر البطاقة');
    /* بلا Enter بالآخر */
    await pg.evaluate(async () => { for (const ch of '4549292000016') { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: ch, code: 'Digit' + ch, bubbles: true, cancelable: true })); await new Promise(r => setTimeout(r, 8)); } }); t = await card(pg); ok(/كاميرا الشبكة/.test(t), who + ' · قارئ بلا Enter ⇒ بيشتغل كمان');
    ok(/انسجّلت · العدد/.test(await card(pg)), who + ' · انمسحت ⇒ انسجّلت لحالها بالقائمة (LNS-F52)'); if (A) { await pg.click('button:has-text("اطبع باركوده")'); await pg.waitForSelector('.gmtask-ov input', { timeout: 5000 }); ok(true, 'أدمن · «اطبع باركوده» بيسأل كم ملصق'); await pg.keyboard.press('Escape'); await pg.screenshot({ path: process.env.SHOT || '/tmp/scan_home.png' }); }
    ok(!errs.filter(real).length, who + ' · الرئيسية بلا أخطاء ' + errs.filter(real).slice(0, 2)); await browser.close();
  }

  /* ② نقطة البيع: بلا أيّ كبسة */
  if (!only || only === 'pos') {
    const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 1366, h: 900, mobile: false, wait: 8000 }); await pg.evaluate(SCAN); await pg.evaluate(() => { document.activeElement && document.activeElement.blur(); newInvoice(); goTo('v-products'); });
    const qty = () => pg.evaluate(id => (cart[id] || {}).qty || 0, P.id);
    await S(pg, '4549292000016'); await pg.waitForTimeout(300); ok(await qty() === 1, 'نقطة البيع · مسحة برّا خانة البحث ⇒ بالسلّة');
    await S(pg, '4549292000016', { lay: 'ar' }); await pg.waitForTimeout(300); ok(await qty() === 2, 'مسحة تانية ⇒ ٢');
    await pg.evaluate(() => goTo('v-cart')); await S(pg, '4549292000016'); await pg.waitForTimeout(400); ok(await qty() === 3 && await pg.evaluate(() => /كاميرا الشبكة/.test(document.getElementById('v-cart').textContent)), 'وإنت بالسلّة ⇒ ٣ وبتبيّن');
    await pg.evaluate(() => { newInvoice(); goTo('v-products'); }); await S(pg, 'NETSN10001'); await pg.waitForTimeout(1500); ok(await pg.evaluate(id => (cart[id].serials || []).some(s => s.code === 'NETSN10001'), P.id), 'سيريال ⇒ بالسلّة برقمه');
    await S(pg, '771234'); ok(/أوردر زبون درعا/.test(await card(pg)), 'رقم أوردر بنقطة البيع ⇒ بطاقة الأوردر'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
    await pg.evaluate(() => { newInvoice(); }); await pg.focus('#searchInput'); await S(pg, '4549292000016', { el: '#searchInput' }); await pg.waitForTimeout(500); await S(pg, '4549292000016', { el: '#searchInput' }); await pg.waitForTimeout(500); ok(await qty() === 2, 'جوّا خانة البحث: مسحتين ورا بعض ⇒ ٢');
    /* إعدادات القارئ والطابعة جوّا نقطة البيع */
    for (const [id, re] of [['gmt-scanner-menu', /إعدادات القارئ/], ['gmt-devices-menu', /أجهزتنا المعرّفة/], ['gmt-addprinter-menu', /كيف موصولة الطابعة/]]) {
      await pg.evaluate(() => { const b = document.getElementById('gmt-scanner-menu'); for (let e = b; e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).display === 'none') e.style.display = 'block'; });
      if (id === 'gmt-scanner-menu') await pg.click('button:has-text("إعدادات قارئ الباركود")', { force: true }); else if (id === 'gmt-devices-menu') await pg.click('button:has-text("إعدادات الأجهزة")', { force: true }); else await pg.click('button:has-text("أضف طابعة")', { force: true });
      await pg.waitForSelector('#pos-devices iframe, .gmt-modal-ov iframe', { timeout: 5000 }); await pg.waitForTimeout(2500); const f = pg.frames().find(x => /in=1/.test(x.url()));
      ok(f && re.test(await f.evaluate(() => document.body.innerText)) && await f.evaluate(() => getComputedStyle(document.querySelector('.top')).display === 'none' && document.documentElement.scrollWidth <= innerWidth + 1), 'نقطة البيع · ' + id + ' ⇒ جوّا نافذة، والسلّة محلّها');
      await pg.click('.gmt-modal-x'); await pg.waitForTimeout(300); }
    ok(await qty() === 2, 'السلّة ما راحت'); ok(!errs.filter(real).length, 'نقطة البيع بلا أخطاء ' + errs.filter(real).slice(0, 2)); await browser.close();
  }

  /* ③ باقي الصفحات */
  if (!only || only === 'rest') {
    for (const [p, code, re] of [['orders.html', '771234', /أوردر زبون درعا/], ['inventory.html', '4549292000016', /كاميرا الشبكة/], ['مستودع.html', 'TRF-77001', /من حلب إلى درعا/], ['admin_pos.html', 'NETSN10001', /القطعة عنّا/], ['المنتجات.html', '4549292000016', /كاميرا الشبكة/]]) {
      const { browser, pg, errs } = await H.open(p, { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 6000 }); await pg.evaluate(SCAN); await pg.evaluate(() => document.activeElement && document.activeElement.blur());
      await S(pg, code); const t = await card(pg); ok(re.test(t), p + ' ⇒ ' + t.slice(0, 60)); ok(!errs.filter(real).length, p + ' بلا أخطاء ' + errs.filter(real).slice(0, 1)); await browser.close(); }
  }
  if (!only || only === 'eu') {
    const { browser, pg, errs } = await H.open('purchase.html?eu=1&scan=01234567890123', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 7000 });
    await pg.waitForSelector('[data-sc-row]', { timeout: 15000 }).catch(() => {}); ok(/فلاش أوروبا/.test(await pg.evaluate(() => (document.querySelector('[data-sc-list]') || {}).textContent || '')), 'استلام شحنة أوروبا من البطاقة ⇒ القطعة جاهزة للتأكيد');
    await pg.evaluate(SCAN); await pg.evaluate(() => document.activeElement && document.activeElement.blur()); await S(pg, '99998888777766'); await pg.waitForTimeout(500); ok(await pg.evaluate(() => document.querySelectorAll('[data-sc-row]').length) === 2, 'مسحة جوّا شاشة الاستلام ⇒ سطر واحد (مو مرّتين)');
    ok(!errs.filter(real).length, 'المشتريات بلا أخطاء ' + errs.filter(real).slice(0, 2)); await browser.close();
  }
  /* ④ أوامر القارئ بالعربي: الباركود المرسوم = كود الدليل · أمر ما عرفه القارئ · تحذير قبل المحي */
  if (!only || only === 'cmd') {
    const { browser, pg, errs } = await H.open('قارئ_الباركود.html', { init: H.STAFF_INIT, w: 390, h: 844, wait: 4000 }); await pg.evaluate(SCAN);
    const L = await pg.evaluate(() => GMTScannerSetup.LIST.reduce((a, G) => a.concat(G[1].map(c => c[0])), [])); ok(L.length === 55 && new Set(L).size === L.length && L.every(c => /^(%%)?[0-9A-F]{2}$/.test(c)), 'كلّ أوامر الدليل موجودة وبلا تكرار: ' + L.length);
    ok(await pg.evaluate(() => GMTScannerSetup.LIST.every(G => G[1].every(c => /[\u0600-\u06FF]/.test(c[1]) || /Tab|Enter/.test(c[1])))), 'أسماؤها بالعربي');
    await pg.waitForFunction(() => document.querySelectorAll('.ss-q svg').length >= 40, null, { timeout: 8000 }); ok(await pg.evaluate(() => [...document.querySelectorAll('.ss-i')].every(b => !!b.querySelector('svg') !== /رجّعه متل|امحي المخزّن|ضيف قبل|ضيف بعد|خبّي من|كم باقي شحن|معلومات القارئ|كم باركود محفوظ/.test(b.textContent))), 'متل الكتالوك: كلّ باركود ظاهر وتحته اسمه · المحي وضبط المصنع مخبّايين');
    await S(pg, '%%SpecCode97'); await pg.waitForTimeout(300); ok(/ما عرف هالأمر/.test(await pg.evaluate(() => document.body.innerText)), 'مسح من الصفحة مباشرة وما عرفه ⇒ بنقولها'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
    if (process.env.SHOT) { await pg.evaluate(() => document.getElementById('cmds').scrollIntoView()); await pg.screenshot({ path: process.env.SHOT.replace('.png', '_g.png') }); }
    await pg.click('button:has-text("Enter (الصحّ لنظامنا)")'); await pg.waitForSelector('.gmt-modal-ov svg', { timeout: 8000 });
    const dec = await pg.evaluate(async () => { if (!window.ZXing) await new Promise(r => { const z = document.createElement('script'); z.src = 'lib/zxing.min.js'; z.onload = r; document.head.appendChild(z); }); const s = document.querySelector('.gmt-modal-ov [data-q] svg'), i = new Image(), x = new XMLSerializer().serializeToString(s).replace('<svg ', '<svg width="330" height="330" '); await new Promise(r => { i.onload = r; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(x.replace('viewBox', 'data-a="1" viewBox')); }); const c = document.createElement('canvas'); c.width = c.height = 330; const q = c.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, 330, 330); q.drawImage(i, 0, 0, 330, 330); const Z = ZXing, b = new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(c))); return new Z.QRCodeReader().decode(b).getText(); });
    ok(dec === '%%SpecCode9C', 'الباركود المرسوم بينقرا: ' + dec);
    await S(pg, '%%SpecCode9C'); await pg.waitForTimeout(200); ok(/ما عرف هالأمر/.test(await pg.evaluate(() => document.querySelector('.gmt-modal-ov').innerText)), 'وصل الأمر كتابة ⇒ القارئ ما عرفه، وبنقولها');
    ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'الموبايل بلا تمرير بالعرض'); await pg.screenshot({ path: (process.env.SHOT || '/tmp/scan_cmd.png') }); await pg.click('.gmt-modal-foot button:has-text("تمّ")');
    await pg.click('.ss-n button:has-text("معلومات وضبط المصنع")'); await pg.click('button:has-text("رجّعه متل ما إجا من المصنع")'); await pg.waitForTimeout(500); ok(!(await pg.$('.gmt-modal-ov [data-q]')) && /رح ترجع كلّ إعدادات/.test(await pg.evaluate(() => document.body.innerText)), 'ضبط المصنع بيسأل أوّل');
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(400); await pg.click('button:has-text("كم باقي شحن")'); await pg.waitForSelector('[data-out]'); await pg.waitForTimeout(400); await pg.keyboard.type('90%', { delay: 6 }); await pg.keyboard.press('Enter'); ok(await pg.inputValue('[data-out]') === '90%', 'نسبة البطّارية بتبيّن'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
await pg.fill('#ss-ch', 'A'); await pg.click('button:has-text("طلّع باركود الحرف")'); ok(/الحرف A/.test(await pg.evaluate(() => (document.querySelector('.gmt-modal-ov') || {}).innerText || '')), 'باركود حرف للإضافة'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
    ok(!errs.filter(real).length, 'صفحة القارئ بلا أخطاء ' + errs.filter(real).slice(0, 2)); await browser.close();
    /* آيباد: أيّ لمسة بتخلّي المسحة تنلقط، بلا ما يطلع الكيبورد */
    const I = await H.open('home.html', { init: H.STAFF_INIT + ";try{localStorage.setItem('gmt_wedge_v1',JSON.stringify({at:new Date().toISOString(),n:3,end:'Enter'}));Object.defineProperty(navigator,'userAgent',{get:()=>'Mozilla/5.0 (iPad; CPU OS 13_6 like Mac OS X) AppleWebKit/605.1.15 Version/13.1 Safari/604.1'})}catch(e){}", w: 820, h: 1100, wait: 5000 });
    await I.pg.evaluate(() => document.querySelector('main,body').click()); await I.pg.waitForTimeout(200); ok(await I.pg.evaluate(() => document.activeElement.id === 'gmt-wedge-catch' && document.activeElement.getAttribute('inputmode') === 'none'), 'آيباد: خانة الالتقاط جاهزة بلا كيبورد');
    await I.pg.keyboard.type('4549292000016', { delay: 8 }); await I.pg.keyboard.press('Enter'); ok(/كاميرا الشبكة/.test(await card(I.pg)), 'آيباد: المسحة ⇒ البطاقة'); await I.browser.close();
  }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
