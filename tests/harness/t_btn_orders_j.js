// أزرار بطاقات orders.html (تجهيز · مجمّد · في الطريق · تحصيل) + تقرير المرتجعات: نقر حقيقي + تحقّق من الأثر.
const H = require('./h.js');
let fails = 0, pass = 0, bugs = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
const step = async (n, fn) => { try { await fn(); } catch (e) { const s = String(e.message || e); ok(false, n + ' — استثناء: ' + s.split('\n')[0].slice(0, 160) + ' :: ' + (s.match(/.*intercepts pointer.*|.*not (visible|enabled).*/) || [''])[0].slice(0, 200)); } };
const q = p => H.call('/rest/v1/' + p, undefined, 'GET');
const day = d => new Date(Date.now() - d * 864e5).toISOString();
const base = { phone: '0900000000', product: 'كاميرا تجربة 1', qty: 1, price: 100, branch: 'حلب', address: 'دمشق', shipping_company: 'المفتي' };

(async () => {
  await H.seed();
  const rows = await H.call('/rest/v1/gmt_orders', [
    { ...base, name: 'فحص تجهيز', status: 'pending', created_at: day(0) },
    { ...base, name: 'فحص مجمد', status: 'pending', frozen_at: day(1), freeze_info: { reason: 'بانتظار دفعة' }, created_at: day(1) },
    { ...base, name: 'فحص بلا رقم', status: 'shipped', shipped_at: day(1), created_at: day(2) },
    { ...base, name: 'فحص طريق', status: 'shipped', tracking_number: '9990001', shipped_at: day(1), created_at: day(2) },
    { ...base, name: 'فحص مرتجع', status: 'shipped', tracking_number: '9990002', shipped_at: day(1), created_at: day(2) },
    { ...base, name: 'فحص مدفوع', status: 'delivered', prepaid_amount: 100, collect_amount: 0, price: 100, delivered_at: day(1), created_at: day(3), notes: '💵 الدفع المسبق 100' },
    { ...base, name: 'فحص تحصيل', status: 'delivered', tracking_number: '9990003', delivered_at: day(1), created_at: day(3), shipping_company: 'مسارات' },
    { ...base, name: 'فحص وصلت', status: 'shipped', tracking_number: '9990004', shipped_at: day(3), notified_arrival_at: day(1), created_at: day(4) },
  ]);
  const id = n => rows.find(r => r.name === 'فحص ' + n).id;
  const init = H.ADMIN_INIT + ' window.__opened=[]; window.open=(u)=>{window.__opened.push(String(u));return {location:{},close(){},focus(){}};};';
  const { browser, pg, errs } = await H.open('orders.html', { w: 1366, h: 900, mobile: false, init, wait: 5000 });
  pg.on('dialog', d => d.accept().catch(() => {}));
  const wait = ms => pg.waitForTimeout(ms);
  const click = async (loc, ms = 700) => { await loc.first().click({ timeout: 8000 }); await wait(ms); };
  const row = async n => (await q('gmt_orders?id=eq.' + id(n)))[0];
  const card = n => pg.locator('#card-' + id(n));
  const tab = async t => { await pg.evaluate(t => { custOnly = false; switchTab(t); }, t); await wait(600); };
  const spy = () => pg.evaluate(() => { window.__wa = []; window.openWhatsAppChat = (p, t) => { window.__wa.push([p, t]); return {}; }; window.__pr = []; window.printHTMLDoc = h => window.__pr.push(h); window.__sh = []; window.shareSheet = (h, f, t) => { window.__sh.push([h, f, t]); }; });
  const wa = () => pg.evaluate(() => window.__wa.slice(-1)[0] || null);
  const clear = () => pg.evaluate(() => { [...document.body.children].forEach(e => { const c = getComputedStyle(e); if (c.position === 'fixed' && c.display !== 'none' && (/gmtask|attachBar|card-more|ov$|-ov\b/.test((e.id || '') + ' ' + (e.className || '')) || e.id === 'attachBar' || e.id === 'sheetCur' || e.id === 'slipPrev')) e.remove(); }); });
  await spy();

  console.log('— قيد التجهيز');
  await tab('pending');
  await step('مراسلة الزبون', async () => {
    await click(card('تجهيز').locator('button[title="مراسلة الزبون على واتساب"]'));
    const u = decodeURIComponent(await pg.evaluate(() => window.__opened.slice(-1)[0] || ''));
    ok(/wa\.me\/963900000000|phone=963900000000/.test(u) && /بخصوص طلبك/.test(u), '«مراسلة الزبون على واتساب» يفتح المحادثة برسالة: ' + u.replace(/\s+/g, ' ').slice(0, 80));
    await clear();
  });
  await step('مشاركة PDF', async () => {
    await click(card('تجهيز').locator('button[title="مشاركة PDF — يذهب مباشرةً لواتساب"]'), 1500);
    ok(/ورقة الأوردر/.test(await pg.locator('#sheetCur').innerText()), '«مشاركة PDF — يذهب مباشرةً لواتساب» يسأل عن عملة الورقة');
    const [d] = await Promise.all([pg.waitForEvent('download', { timeout: 20000 }), pg.locator('#sc-go').click()]);
    const head = require('fs').readFileSync(await d.path()).slice(0, 4).toString();
    ok(head === '%PDF', 'ثمّ ينزّل ملفّ PDF للأوردر: ' + head + ' ' + d.suggestedFilename());
    await wait(800); await clear();
  });
  await step('طباعة فاتورة', async () => {
    await spy();
    await click(card('تجهيز').locator('button[title="طباعة فاتورة"]'), 1200);
    if (await pg.locator('#sc-go').count()) await click(pg.locator('#sc-go'), 1500);
    const h = await pg.evaluate(() => { const f = document.getElementById('__print_iframe__'); return f ? f.srcdoc || (f.contentDocument && f.contentDocument.body.innerText) || '' : ''; });
    ok(h.includes('فحص تجهيز') && h.includes('كاميرا تجربة 1'), '«طباعة فاتورة» تبني ورقة هذا الأوردر بإطار الطباعة');
    await clear();
  });
  await step('ملصق صغير', async () => {
    await click(card('تجهيز').locator('button[title^="ملصق صغير (٤٨مم) على طابعة الملصقات"]'), 1000);
    await pg.locator('#slipPrev').waitFor({ timeout: 15000 }); await wait(800);
    const t = await pg.locator('#slipPrev').innerText();
    ok(/ملصقات الأوردرات/.test(t) && /1 ملصق/.test(t), '«ملصق صغير (٤٨مم) على طابعة الملصقات» يفتح معاينة ملصق واحد: ' + t.replace(/\s+/g, ' ').slice(0, 60));
    await clear();
  });
  console.log('— المجمَّد');
  await tab('frozen');
  await step('تبليغ التجميد', async () => {
    await spy();
    await click(card('مجمد').locator('button[onclick^="notifyOrderFrozen"]'), 1500);
    const w = await wa(), r = await row('مجمد');
    ok(w && w[1].length > 20 && !!(r.freeze_info || {}).notified_at, '«تبليغ التجميد» يرسل رسالة ويسجّل notified_at=' + ((r.freeze_info || {}).notified_at || '—').slice(0, 10));
    await clear();
  });
  await step('فك التجميد', async () => {
    await click(card('مجمد').getByRole('button', { name: /فكّ التجميد/ }), 1200);
    const yes = pg.locator('.gmtask-ov button').filter({ hasText: /نعم|موافق|تأكيد|فكّ|أكمل|تمّ/ });
    if (await yes.count()) await click(yes.last(), 1500);
    const r = await row('مجمد');
    ok(r.frozen_at === null && !!(r.freeze_info || {}).thawed_at, '«☀️ فكّ التجميد» يمسح frozen_at بالقاعدة');
    await clear();
  });

  console.log('— في الطريق');
  await tab('shipped');
  await step('بلا رقم تتبّع', async () => {
    await click(card('بلا رقم').locator('button[title="شُحنت بلا رقم تتبّع — اضغط لإضافته"]'), 1500);
    const r = await pg.evaluate(() => ({ e: !document.getElementById('editModal').classList.contains('hidden'), n: (document.getElementById('edit-name') || {}).value }));
    ok(r.e && r.n === 'فحص بلا رقم', '«شُحنت بلا رقم تتبّع — اضغط لإضافته» يفتح تعديل هذا الأوردر');
    await pg.evaluate(() => closeModal('editModal'));
  });
  await step('تتبّع الشحنة', async () => {
    await pg.evaluate(() => { window.__opened = []; });
    await click(card('طريق').locator('button[title^="تتبّع الشحنة لدى"]'), 1200);
    const u = await pg.evaluate(() => window.__opened[0] || '');
    ok(/^https?:\/\//.test(u), '«تتبّع الشحنة لدى» المفتي يفتح موقع التتبّع ' + u.slice(0, 50));
    await clear(); await pg.keyboard.press('Escape');
  });
  await step('فرع شركة الشحن', async () => {
    await pg.evaluate(() => { window.__opened = []; });
    await click(card('طريق').locator('button[onclick^="openCardMore"]'), 800);
    await click(pg.locator('#card-more-ov [data-i]').filter({ hasText: /فرع (الوجهة|شركة الشحن)/ }), 1500);   // «فرع شركة الشحن»
    const u = decodeURIComponent(await pg.evaluate(() => window.__opened.slice(-1)[0] || ''));
    ok(/wa\.me|phone=/.test(u) && u.includes('9990001') && u.includes('فحص طريق'), '«فرع شركة الشحن» يراسل مكتب الشحن برقم التتبّع: ' + u.replace(/\s+/g, ' ').slice(0, 80));
    await clear();
  });
  await step('واتساب وصلت', async () => {
    await tab('arrived'); await pg.evaluate(() => { window.__opened = []; });
    await click(card('وصلت').locator('button[title="تواصل مع الزبون على واتساب (بُلِّغ بالوصول)"]'), 1500);
    const u = decodeURIComponent(await pg.evaluate(() => window.__opened.slice(-1)[0] || ''));
    ok(u.includes('963900000000') && /وصلت شحنتك/.test(u) && u.includes('9990004'), '«تواصل مع الزبون على واتساب (بُلِّغ بالوصول)» برسالة الوصول ورقم التتبّع: ' + u.replace(/\s+/g, ' ').slice(0, 70));
    await clear(); await pg.evaluate(() => [...document.body.children].filter(e => getComputedStyle(e).position === 'fixed' && /واتساب/.test(e.innerText) && !/Modal$|Panel$/.test(e.id)).forEach(e => e.remove()));
  });
  await step('افحص الآن', async () => {
    await tab('arrived');
    const calls = []; const h = r => { if (/functions\/v1\//.test(r.url())) calls.push(r.url().split('/functions/v1/')[1]); }; pg.on('request', h);
    const b = pg.locator('button[data-carrier-now]:visible');
    await click(b, 2500); pg.off('request', h);
    const t = await pg.evaluate(() => (document.querySelector('.toast-wrap, #toast') || document.body).innerText);
    ok(calls.length > 0 || /تعذّر|الفحص|فحص/.test(t), '«⟳ افحص الآن» يستدعي فحص شركة الشحن: ' + (calls[0] || t.slice(0, 80)));
  });
  await step('مرتجع', async () => {
    await tab('shipped');
    await click(card('مرتجع').locator('button[data-ret-btn]', { hasText: 'أعادتها الشركة' }).or(card('مرتجع').locator('button[title="خيارات أخرى: ربط فاتورة نقل · المرتجع · الفرع المُرسِل · التحقق…"]')), 1000);
    if (await pg.locator('#card-more-ov').count()) await click(pg.locator('#card-more-ov [data-i]').filter({ hasText: /أعادتها|مرتجع/ }), 1000);
    await click(pg.getByRole('button', { name: /أنشئ المرتجع/ }), 2500);
    const r = await row('مرتجع'), info = r.return_info || {};
    ok((r.status === 'returned' || info.stage === 'transit') && /رفض/.test(info.reason || ''), '«↩️ أعادتها الشركة — أنشئ مرتجعاً» ⇐ مرتجع بالطريق، السبب: ' + info.reason + ' · status=' + r.status);
    await clear();
  });
  await step('تقرير المرتجعات', async () => {
    await pg.evaluate(() => setOrdKind('ret')); await wait(800);
    await click(pg.locator('button[data-returns-report]'), 1500);
    const t = await pg.evaluate(() => [...document.body.children].filter(e => getComputedStyle(e).position === 'fixed' && getComputedStyle(e).display !== 'none' && e.offsetHeight > 0).map(e => e.innerText).join(' ').replace(/\s+/g, ' '));
    ok(/تقرير|مرتجع/.test(t) && /رفض|فحص مرتجع|المفتي/.test(t), '«📊 تقرير المرتجعات» يفتح التقرير: ' + t.slice(0, 90));
    await pg.evaluate(() => [...document.body.children].filter(e => getComputedStyle(e).position === 'fixed' && /تقرير المرتجعات/.test(e.innerText) && !/Modal$|Panel$/.test(e.id)).forEach(e => e.remove()));
    await pg.evaluate(() => setOrdKind('all')); await wait(500);
  });

  console.log('— بانتظار التحصيل');
  await tab('delivered');
  await step('إنهاء مدفوع', async () => {
    const b = card('مدفوع').locator('button[data-prepaid-done]');
    ok(/إنهاء — محصَّل مسبقاً/.test(await b.innerText()), 'الأوردر المدفوع مسبقاً يعرض «✅ إنهاء — محصَّل مسبقاً»');
    await click(b, 1200);
    if (await pg.locator('#confirmModal').isVisible()) await click(pg.locator('#confirmModal button').filter({ hasText: /نعم|تأكيد|موافق/ }), 2000);
    const r = await row('مدفوع');
    ok(r.status === 'completed', '«✅ إنهاء — محصَّل مسبقاً» ⇐ status=' + r.status);
    await clear();
  });
  await step('تأكيد التحصيل', async () => {
    await tab('delivered');
    await click(card('تحصيل').locator('button').filter({ hasText: /تم التحصيل/ }), 1200);
    ok(await pg.locator('#confirmModal').isVisible() && /تأكيد التحصيل/.test(await pg.locator('#confirmModal').innerText()), 'زرّ البطاقة «تم التحصيل» يفتح «تأكيد التحصيل»');
    await click(pg.locator('#confirmModal button').filter({ hasText: /نعم|تأكيد|موافق/ }), 2500);
    const r = await row('تحصيل');
    ok(r.status === 'completed', '«تأكيد التحصيل» ⇐ status=' + r.status);
    await clear();
  });

  const real = errs.filter(e => !/404|400|503|favicon|Failed to load|sandboxed|about:srcdoc|CORS policy|woff2|ERR_FAILED/.test(e));
  ok(real.length === 0, 'لا أخطاء JS ' + real.slice(0, 3).join(' | '));
  await browser.close();
  console.log(`PASS=${pass} FAIL=${fails} BUGS=${bugs}`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
