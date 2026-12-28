// أزرار نقطة البيع — مسار البيع كلّه على الموبايل: المنتجات ← السلّة ← العميل ← المراجعة ← الحفظ ← الطباعة
const H = require('./h.js');
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? '✔ ' : '✘ ') + m); };
const dump = () => H.call('/__dump', undefined, 'GET');
const step = async (name, fn) => { try { await fn(); } catch (e) { ok(false, name + ' — ' + String(e).split('\n').slice(0, 1).join(' ').slice(0, 180)); } };
const real = errs => errs.filter(e => !/400 \(Bad Request\)/.test(e));   /* مجسّ add_branch_stock بالتحميل */
const view = pg => pg.evaluate(() => [...document.querySelectorAll('.view.active')].map(e => e.id).join(','));
const vis = (pg, label) => pg.locator('button:visible').filter({ hasText: label }).first();
const shown = (pg, sel) => pg.locator(sel).first().isVisible();

(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, wait: 6000 });
  pg.setDefaultTimeout(8000);
  const ev = f => pg.evaluate(f);
  const cartN = () => ev(() => Object.keys(cart).length);
  const addTwo = async () => { // زرّ «إضافة للفاتورة» على بطاقتين
    for (const i of [0, 1]) { await pg.locator('#v-products .prod-quick-add[aria-label="إضافة للفاتورة"]').nth(i).click(); await pg.waitForTimeout(400); } };

  await step('إضافة', async () => {
    await addTwo(); ok(await cartN() === 2, 'إضافة للفاتورة: صنفين بالسلّة');
  });
  await step('السلّة', async () => {
    /* السلّة صفحة واحدة تحت المنتجات (pos-split) ⇒ زرّ السلّة العائم مخفي بالتصميم */
    ok((await view(pg)).includes('v-cart'), 'السلّة ظاهرة تحت المنتجات');
    const id = await ev(() => Object.keys(cart)[0]);
    await pg.locator('#v-cart button[aria-label="زيد قطعة"]').first().click(); await pg.waitForTimeout(300);
    const q = await ev(() => Object.values(cart).map(i => i.qty));
    ok(q.includes(2), 'زيادة الكمية (زيد قطعة): الكمية 2 ' + q);
    await pg.locator('#v-cart button[aria-label="نقّص قطعة"]').first().click(); await pg.waitForTimeout(300);
    ok((await ev(() => Object.values(cart).map(i => i.qty))).every(x => x === 1), 'إنقاص الكمية (نقّص قطعة): رجعت 1');
    await pg.locator('#v-cart button[aria-label="إزالة من الفاتورة"]').first().click(); await pg.waitForTimeout(400);
    ok(await cartN() === 1, 'إزالة من الفاتورة: بقي صنف واحد');
    await vis(pg, 'مسح الكل').click(); await pg.waitForTimeout(500);
    const y = pg.locator('.gmtask-ov .gmtask-b.pri'); if (await y.count()) await y.click();
    ok(await cartN() === 0, 'مسح الكل: السلّة فضيت');
  });
  await step('العميل', async () => {
    await ev(() => goTo('v-products')); await pg.waitForTimeout(400); await addTwo();
    await ev(() => goTo('v-cart')); await pg.waitForTimeout(700);
    await vis(pg, 'التالي — بيانات العميل').click(); await pg.waitForTimeout(700);
    ok(await view(pg) === 'v-checkout', 'التالي — بيانات العميل: فتحت شاشة العميل');
    await pg.locator('button[aria-label="رجوع إلى السلة"]:visible').click(); await pg.waitForTimeout(500);
    ok((await view(pg)).includes('v-cart'), 'رجوع إلى السلة');
    await vis(pg, 'التالي — بيانات العميل').click(); await pg.waitForTimeout(700);
  });
  await step('العملة', async () => {
    await pg.click('#checkout-btn-syp'); await pg.waitForTimeout(400);   // S.P ليرة سورية
    ok(await ev(() => invoiceCurrency) === 'syp', 'S.P ليرة سورية: الفاتورة صارت بالليرة');
    await vis(pg, 'تعديل سعر الصرف لهالفاتورة').click(); await pg.waitForTimeout(500);   // ✏️ تعديل سعر الصرف لهالفاتورة
    ok(await shown(pg, '#currency-modal.open #exchange-rate-input'), '✏️ تعديل سعر الصرف لهالفاتورة: فتحت نافذة الصرف');
    await pg.click('#btn-curr-usd'); ok(await ev(() => invoiceCurrency) === 'usd', '💵 دولار أمريكي USD - $: صار دولار');
    await pg.click('#btn-curr-syp'); ok(await ev(() => invoiceCurrency) === 'syp', '🇸🇾 ليرة سورية SYP - S.P: صار ليرة');
    await pg.fill('#exchange-rate-input', '14000'); await vis(pg, 'تأكيد واستمرار').click(); await pg.waitForTimeout(400);
    ok(await shown(pg, '#currency-modal.open') && await ev(() => exchangeRate) !== 14000, '✓ تأكيد واستمرار: سعر بالليرة القديمة مرفوض');
    await pg.fill('#exchange-rate-input', '151'); await vis(pg, 'تأكيد واستمرار').click(); await pg.waitForTimeout(500);
    ok(!(await shown(pg, '#currency-modal.open')) && await ev(() => exchangeRate) === 151, '✓ تأكيد واستمرار: انحفظ السعر 151');
    await pg.click('#checkout-btn-usd'); await pg.waitForTimeout(300);
    ok(await ev(() => invoiceCurrency) === 'usd', '$ دولار: رجعت الفاتورة دولار');
  });
  await step('الشحن', async () => {
    ok(await shown(pg, '#cashShipBtn'), 'زرّ الشحن ظاهر للنقدي');
    await pg.click('#cashShipBtn'); await pg.waitForTimeout(600);   // 📦 شحن (مدفوعة نقداً)
    ok(await ev(() => _cashShip === true) && await shown(pg, '#order-mode-existing'), '📦 شحن (مدفوعة نقداً): ظهر صندوق الأوردر');
    await pg.click('#order-mode-existing'); await pg.waitForTimeout(600);
    ok(await shown(pg, '#order-search-input'), '🔍 أوردر موجود: ظهر البحث عن أوردر');
    await pg.click('#order-mode-new'); await pg.waitForTimeout(600);
    ok(await ev(() => _orderMode === 'new') && !(await shown(pg, '#order-search-input')), '➕ إنشاء أوردر جديد: تحوّل لوضع الجديد');
    await pg.click('#cashShipBtn'); await pg.waitForTimeout(500);
    ok(await ev(() => _cashShip === false && !_orderMode), '📦 شحن (مدفوعة نقداً): كبسة تانية بتلغيه');
  });
  await step('المراجعة', async () => {
    await vis(pg, 'التالي — مراجعة الفاتورة').click(); await pg.waitForTimeout(600);
    ok(await view(pg) === 'v-checkout', 'التالي — مراجعة الفاتورة: بلا اسم عميل ما بتنتقل');
    await pg.fill('#custName', 'زبون فحص البيع');
    await vis(pg, 'التالي — مراجعة الفاتورة').click(); await pg.waitForTimeout(900);
    ok(await view(pg) === 'v-print', 'التالي — مراجعة الفاتورة: فتحت المراجعة');
    await pg.locator('#v-print [data-price-edit-entry]').click(); await pg.waitForTimeout(500);   // تعديل الأسعار
    ok((await view(pg)).includes('v-cart'), 'تعديل الأسعار: رجعنا للسلّة');
    await vis(pg, 'التالي — بيانات العميل').click(); await pg.waitForTimeout(500);
    await vis(pg, 'التالي — مراجعة الفاتورة').click(); await pg.waitForTimeout(900);
    await pg.locator('#v-print button[onclick="openCurrencyModal()"]:visible').first().click();   // زرّ «سعر صرف الدولار»
    await pg.waitForTimeout(500);
    ok(await shown(pg, '#currency-modal.open'), 'سعر صرف الدولار: فتحت نافذة الصرف');
    await pg.locator('#currency-modal button[onclick="closeCurrencyModal()"]').click(); await pg.waitForTimeout(300);
  });
  const thermalOpen = () => ev(() => { const m = document.getElementById('thermal-modal'); const t = [...document.querySelectorAll('body > *')].filter(e => e.offsetHeight > 0 && getComputedStyle(e).position === 'fixed').map(e => e.textContent).join(' '); return ((m && m.offsetHeight > 0 ? m.textContent : '') + t).replace(/\s+/g, ' '); });
  const closeOv = async () => { await ev(() => { document.querySelectorAll('[data-gmt-modal]').forEach(m => { if (m._gmtClose) m._gmtClose(); }); try { closeThermalModal(); } catch (_) {} }); await pg.waitForTimeout(400); };
  const dl = async (label) => { const p = pg.waitForEvent('download', { timeout: 15000 }); await vis(pg, label).click(); const d = await p; return d.suggestedFilename(); };
  await step('الطباعة', async () => {
    const num = await ev(() => String(invNum));
    await vis(pg, 'طباعة حرارية').click(); await pg.waitForTimeout(2500);
    ok((await thermalOpen()).includes(num), 'طباعة حرارية: فتحت المعاينة برقم الفاتورة'); await closeOv();
    await ev(() => { window.__prints = 0; window.print = () => { window.__prints++; }; });
    await pg.selectOption('#printer-profile', 'th80'); await pg.waitForTimeout(300);
    await vis(pg, 'اطبع بطابعتي').click(); await pg.waitForTimeout(2500);   // 🖨 اطبع بطابعتي
    ok((await thermalOpen()).includes(num), '🖨 اطبع بطابعتي (طابعة حرارية ٨٠): فتحت المعاينة الحرارية'); await closeOv();
    await pg.selectOption('#printer-profile', 'a4');
    await ev(() => { window.__prints = 0; window.print = () => { window.__prints++; }; });
    await vis(pg, 'طباعة A4').click(); await pg.waitForTimeout(3000);
    const a4 = await ev(() => window.__prints || [...document.querySelectorAll('iframe, [data-gmt-modal], #print-area')].filter(e => e.textContent.length > 20 || e.tagName === 'IFRAME').length);
    ok(a4 > 0, 'طباعة A4: انبنت صفحة الطباعة (' + a4 + ')'); await closeOv();
  });
  await step('الصور', async () => {
    /* التصدير بيكتب صفحة بنافذة جديدة وهي بتبعت الصورة للأصل ⇒ نعطيه إطاراً مخفياً بدل النافذة */
    await ev(() => { window.open = () => { const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:-9999px;top:0;width:900px;height:1200px'; document.body.appendChild(f); return f.contentWindow; }; });
    const a = await dl('صورة — A4'); ok(/\.png$/i.test(a), 'صورة — A4: نزّل ملفّ ' + a);
    const b = await dl('صورة — حراري'); ok(/\.png$/i.test(b), 'صورة — حراري: نزّل ملفّ ' + b);
  });
  await step('الحفظ', async () => {
    const before = await dump(); const ids = await ev(() => Object.keys(cart));
    const q0 = ids.map(i => Number(before.products.find(p => String(p.id) === i).daraa));
    await pg.locator('#btn-save-invoice').click(); await pg.waitForTimeout(4000);
    const y = pg.locator('.gmtask-ov .gmtask-b.pri'); if (await y.count()) { await y.click(); await pg.waitForTimeout(3000); }
    const after = await dump();
    const tbl = Object.keys(after).find(k => /invoices$/.test(k) && (after[k] || []).some(r => r.customer_name === 'زبون فحص البيع'));
    const rows = tbl ? after[tbl].filter(r => r.customer_name === 'زبون فحص البيع') : [];
    ok(rows.length === 1, 'حفظ الفاتورة نهائياً: سطر فاتورة واحد بالقاعدة (' + tbl + ')');
    const q1 = ids.map(i => Number(after.products.find(p => String(p.id) === i).daraa));
    ok(q1.every((v, i) => v === q0[i] - 1), 'حفظ الفاتورة نهائياً: انخصمت قطعة من كلّ صنف ' + q0 + ' → ' + q1);
    ok(await view(pg) === 'v-success', 'ظهرت شاشة النجاح: ' + await view(pg));
  });
  await step('الرجوع للطباعة', async () => {
    await pg.locator('#v-success button[onclick="goTo(\'v-print\')"]').click(); await pg.waitForTimeout(600);   // طباعة / تنزيل الفاتورة
    ok(await view(pg) === 'v-print', 'طباعة / تنزيل الفاتورة: رجعنا لصفحة الفاتورة');
    await ev(() => goTo('v-success')); await pg.waitForTimeout(500);
  });
  await step('الكفالة', async () => {
    await ev(() => { window.__opened = []; window.open = u => { window.__opened.push(String(u)); return null; }; });
    const nav = pg.waitForURL(/guarantee\.html/, { timeout: 8000 }).then(() => true).catch(() => false);
    await pg.click('#success-warranty-manual'); await pg.waitForTimeout(2000);   // 🛡️ إنشاء كفالة لهذه الفاتورة
    const u = pg.url() + ' ' + await ev(() => (window.__opened || []).join(' ') + ' ' + [...document.querySelectorAll('iframe')].map(f => f.src).join(' ') + ' ' + document.body.innerText.slice(0, 0)).catch(() => '');
    const chooser = await ev(() => [...document.querySelectorAll('body > *')].filter(e => e.offsetHeight > 0 && getComputedStyle(e).position === 'fixed').map(e => e.innerText).join(' ')).catch(() => '');
    ok(/guarantee\.html/.test(u) || /كفالة/.test(chooser), '🛡️ إنشاء كفالة لهذه الفاتورة: ' + (u.match(/guarantee\.html[^ ]{0,60}/) || [chooser.slice(0, 60)])[0]);
  });
  await step('فاتورة جديدة', async () => {
    await pg.goto(H.BASE + 'pos.html'); await pg.waitForTimeout(5000);
    /* (B1860) الرجوع للصفحة بعد الحفظ بيفتح تفاصيل آخر فاتورة ⇒ منسكّرها */
    const det = pg.locator('#inv-detail-modal button[onclick="closeInvDetailModal()"]'); if (await det.first().isVisible()) await det.first().click();
    await ev(() => goTo('v-products')); await addTwo(); await ev(() => { goTo('v-checkout'); renderCheckout(); }); await pg.fill('#custName', 'زبون فحص تاني');
    await vis(pg, 'التالي — مراجعة الفاتورة').click(); await pg.waitForTimeout(900);
    await pg.locator('#btn-save-invoice').click(); await pg.waitForTimeout(4000);
    ok(await view(pg) === 'v-success', 'بيعة تانية وصلت لشاشة النجاح');
    const n0 = await ev(() => String(invNum));
    await pg.locator('#v-success button[onclick="newInvoice()"]').click(); await pg.waitForTimeout(800);   // فاتورة جديدة
    ok(await cartN() === 0 && await ev(() => String(invNum)) !== n0, 'فاتورة جديدة: سلّة فاضية ورقم جديد');
  });
  ok(!real(errs).length, 'بلا أخطاء JS ' + real(errs).slice(0, 3)); await browser.close();
  console.log(fails ? `✘ ${fails} فشل` : '✔ الكلّ نجح'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
