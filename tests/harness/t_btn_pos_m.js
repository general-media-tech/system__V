// أزرار نقطة البيع — سجلّ الفواتير · تفاصيل الفاتورة · المرتجع (بيعة حقيقية ثمّ إرجاعها على القاعدة الوهمية)
const H = require('./h.js');
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? '✔ ' : '✘ ') + m); };
const dump = () => H.call('/__dump', undefined, 'GET');
const step = async (name, fn) => { try { await fn(); } catch (e) { ok(false, name + ' — ' + String(e).split('\n').slice(0, process.env.DBG ? 14 : 1).join(' ').slice(0, process.env.DBG ? 1200 : 180)); } };
const real = errs => errs.filter(e => !/400 \(Bad Request\)/.test(e));   /* مجسّ add_branch_stock بالتحميل */
const view = pg => pg.evaluate(() => [...document.querySelectorAll('.view.active')].map(e => e.id).join(','));
const vis = (pg, label) => pg.locator('button:visible').filter({ hasText: label }).first();

(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 390, h: 844, wait: 6000 });
  pg.setDefaultTimeout(8000);
  const ev = (f, a) => pg.evaluate(f, a);
  const sell = async (name, phone) => {
    await ev(() => goTo('v-products'));
    for (const i of [0, 1]) { await pg.locator('#v-products .prod-quick-add').nth(i).click(); await pg.waitForTimeout(300); }
    await ev(() => goTo('v-cart')); await pg.locator('#v-cart button[aria-label="زيد قطعة"]').first().click();
    await ev(() => { goTo('v-checkout'); renderCheckout(); }); await pg.fill('#custName', name); await pg.fill('#custPhone', phone);
    await vis(pg, 'التالي — مراجعة الفاتورة').click(); await pg.waitForTimeout(800);
    await pg.locator('#btn-save-invoice').click(); await pg.waitForTimeout(4000);
    await pg.locator('#v-success button[onclick="newInvoice()"]').click(); await pg.waitForTimeout(800);
  };
  const stock = async () => (await dump()).products.reduce((s, p) => s + Number(p.daraa || 0), 0);
  const row = async name => (await dump()).invoices.find(r => r.customer_name === name);
  const openDetail = async name => { await pg.locator('#v-invoices').getByText(name).first().click(); await pg.waitForTimeout(1500); };
  const history = async () => { await ev(() => openInvoiceHistory()); await pg.waitForTimeout(2000); };

  await step('بيع', async () => { await sell('زبون فحص أوّل', '0999000444'); await sell('زبون فحص تاني', '0999000555'); ok(!!(await row('زبون فحص أوّل')) && !!(await row('زبون فحص تاني')), 'بيعتين انحفظوا'); });

  await step('السجلّ', async () => {
    await history();
    ok(await view(pg) === 'v-invoices', 'سجلّ الفواتير فتح');
    const first = await row('زبون فحص أوّل');
    await H.call('/rest/v1/invoices', Object.assign({}, first, { id: undefined, client_ref: undefined, order_id: null, inv_number: 'TEST-HIST-9', customer_name: 'زبون وصل من جهاز تاني' }));
    await pg.click('#v-invoices button[onclick="loadInvoiceHistory()"]'); await pg.waitForTimeout(2500);   // تحديث قائمة الفواتير
    ok((await pg.textContent('#v-invoices')).includes('زبون وصل من جهاز تاني'), 'تحديث قائمة الفواتير (↻): ظهرت الفاتورة الجديدة');
    await pg.click('#v-invoices [data-ihf="مرتجع"]'); await pg.waitForTimeout(600);
    ok(!(await pg.locator('#v-invoices').getByText('زبون فحص أوّل').count()), 'فلتر «مرتجع»: البيع العادي مخفي');
    await pg.click('#v-invoices [data-ihf="نقدي"]'); await pg.waitForTimeout(600);
    ok(await pg.locator('#v-invoices').getByText('زبون فحص أوّل').count() > 0, 'فلتر «نقدي»: البيع ظاهر');
    await pg.click('#v-invoices [data-ihf="all"]'); await pg.waitForTimeout(600);
  });

  await step('التفاصيل', async () => {
    await openDetail('زبون فحص أوّل');
    const t = await pg.textContent('#inv-detail-modal');
    ok(await pg.isVisible('#inv-detail-modal') && t.includes('زبون فحص أوّل'), 'تفاصيل الفاتورة فتحت');
    await ev(() => { window.__prints = 0; window.print = () => window.__prints++; });
    await pg.locator('#inv-detail-modal button[onclick*="\'thermal\'"]').click(); await pg.waitForTimeout(2500);
    ok(await pg.isVisible('#gmt-receipt [data-r-prev]'), 'طباعة حرارية من التفاصيل: فتحت نافذة طباعة الفاتورة');
    await pg.waitForFunction(() => !document.querySelector('#gmt-receipt [data-r-go]').disabled, null, { timeout: 15000 }).catch(() => {});
    const rc = await ev(() => { const m = document.getElementById('gmt-receipt'); return [m.querySelector('[data-r-go]').disabled, m.querySelector('[data-r-roll]').textContent]; });
    ok(await pg.locator('#gmt-receipt [data-r-prev] canvas').count() === 1 && /مم/.test(rc[1]), 'معاينة الإيصال انبنت (الطباعة معطّلة بلا بلوتوث) ' + rc[1].slice(0, 30));
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(600); await ev(() => { const m = document.getElementById('gmt-receipt'); if (m) m.remove(); });
    const ord = pg.locator('#inv-detail-modal [data-order-from="sale"]');
    ok(await ord.count() === 1, 'زرّ «📦 أوردر شحن من هالفاتورة» موجود');
    const nav = pg.waitForURL(u => !/pos\.html/.test(String(u)), { timeout: 6000 }).then(() => 'nav').catch(() => 'stay');
    await ord.click(); await pg.waitForTimeout(2500);   // 📦 أوردر شحن من هالفاتورة
    const how = await nav;
    const after = how === 'nav' ? pg.url() : await ev(() => [...document.querySelectorAll('body > *')].filter(e => e.offsetHeight > 0 && getComputedStyle(e).position === 'fixed').map(e => e.id + ' ' + e.innerText).join(' '));
    ok(/أوردر|order/i.test(after), '📦 أوردر شحن من هالفاتورة: ' + after.replace(/\s+/g, ' ').slice(0, 90));
    await pg.goto(H.BASE + 'pos.html'); await pg.waitForTimeout(5000);
  });

  const startRefund = async name => {
    if (await pg.isVisible('#inv-detail-modal')) await ev(() => closeInvDetailModal());
    await history(); await openDetail(name);
    await pg.locator('#inv-detail-modal button[onclick^="startRefundFromHistory"]').click(); await pg.waitForTimeout(2000);
  };
  await step('مرتجع جزئي', async () => {
    const s0 = await stock();
    await startRefund('زبون فحص أوّل');
    ok(await view(pg) === 'v-refund', 'زرّ المرتجع بالتفاصيل: فتح شاشة الإرجاع');
    await pg.click('#refund-type-partial'); await pg.waitForTimeout(600);   // 🔄 مرتجع جزئي
    ok(await pg.isVisible('#refund-items-section'), '🔄 مرتجع جزئي: ظهرت بنود الفاتورة');
    await pg.click('#refund-type-full'); await pg.waitForTimeout(400);      // ↩️ مرتجع كلي
    ok(!(await pg.isVisible('#refund-items-section')), '↩️ مرتجع كلي: اختفت قائمة البنود');
    await pg.click('#refund-type-partial'); await pg.waitForTimeout(500);
    /* نختار بنداً واحداً ونعدّل كمّيته */
    const sec = pg.locator('#refund-items-section');
    let plus = sec.locator('button[aria-label="زيادة الكمية"]');
    if (!(await plus.first().isVisible().catch(() => false))) { await sec.locator('input[type="checkbox"], [onclick^="toggleRefundItem"]').first().click(); await pg.waitForTimeout(400); }
    const nums = () => ev(() => JSON.stringify(refundQtys || null)).catch(() => ev(() => document.getElementById('refund-items-section').innerText.replace(/\s+/g, ' ')));
    const i2 = await ev(() => { const b = [...document.querySelectorAll('#refund-items-section button[aria-label="زيادة الكمية"]')]; return b.findIndex(x => /,\s*\+1,\s*2\)/.test(x.getAttribute('onclick'))); });
    const minus = sec.locator('button[aria-label="إنقاص الكمية"]').nth(i2), pl = sec.locator('button[aria-label="زيادة الكمية"]').nth(i2);
    const before = await sec.innerText();
    await minus.click(); await pg.waitForTimeout(400); const mid = await sec.innerText();
    await pl.click(); await pg.waitForTimeout(400); const back = await sec.innerText();
    ok(mid !== before, 'إنقاص الكمية بالمرتجع: تغيّرت الكمية');
    ok(back === before, 'زيادة الكمية بالمرتجع: رجعت متل ما كانت');
  });
  await step('تأكيد الإرجاع (كلي)', async () => {
    const s0 = await stock();
    await pg.click('#refund-type-full'); await pg.waitForTimeout(500);
    await pg.click('#btn-confirm-refund'); await pg.waitForTimeout(1500);   // تأكيد الإرجاع
    for (let i = 0; i < 3; i++) { const y = pg.locator('.gmtask-ov .gmtask-b.pri'); if (await y.count()) { const inp = pg.locator('.gmtask-ov .gmtask-in'); if (await inp.count()) await inp.fill('سبب فحص'); await y.click(); await pg.waitForTimeout(1500); } }
    await pg.waitForTimeout(2500);
    const r = await row('زبون فحص أوّل'), d = await dump();
    const s1 = await stock();
    ok(s1 === s0 + 3, 'تأكيد الإرجاع: رجعت ٣ قطع للمخزون ' + s0 + ' → ' + s1);
    const back = d.invoices.filter(x => /مرتجع/.test(x.sale_type || ''));
    ok(back.length === 1 && Math.abs(Math.abs(Number(back[0].total)) - Math.abs(Number(r.total))) < 0.01, 'تأكيد الإرجاع: سطر مرتجع واحد بمبلغ الفاتورة ' + JSON.stringify(back.map(x => [x.sale_type, x.total])) + ' / ' + r.total);
    ok(await pg.isVisible('#gmt-refund-done [data-rd="hist"]'), 'نافذة «تمّ الإرجاع» ظهرت');
    await pg.click('#gmt-refund-done [data-rd="hist"]'); await pg.waitForTimeout(1500);   // 📜 سجلّ الفواتير
    ok(await view(pg) === 'v-invoices', 'تمّ الإرجاع ← 📜 سجلّ الفواتير: فتح السجلّ');
  });
  await step('إرجاع تاني لنفس الفاتورة', async () => {
    const s0 = await stock(); const n0 = (await dump()).invoices.filter(x => /مرتجع/.test(x.sale_type || '')).length;
    if (await pg.isVisible('#inv-detail-modal')) await ev(() => closeInvDetailModal());
    await openDetail('زبون فحص أوّل');
    const btn = pg.locator('#inv-detail-modal button[onclick^="startRefundFromHistory"]');
    if (await btn.count()) {
      await btn.click(); await pg.waitForTimeout(2000);
      if (await view(pg) === 'v-refund' && await pg.isVisible('#btn-confirm-refund') && !(await pg.isDisabled('#btn-confirm-refund'))) {
        await pg.click('#btn-confirm-refund'); await pg.waitForTimeout(1500);
        for (let i = 0; i < 3; i++) if (await pg.locator('.gmtask-ov .gmtask-b.pri').count()) { await pg.locator('.gmtask-ov .gmtask-b.pri').click(); await pg.waitForTimeout(1200); }
        await pg.waitForTimeout(2000);
      }
    }
    const n1 = (await dump()).invoices.filter(x => /مرتجع/.test(x.sale_type || '')).length;
    ok(n1 === n0 && await stock() === s0, 'تأكيد الإرجاع مرّة تانية لنفس الفاتورة مرفوض (مرتجعات ' + n0 + '→' + n1 + ')');
    await pg.goto(H.BASE + 'pos.html'); await pg.waitForTimeout(5000);
    if (await pg.isVisible('#inv-detail-modal')) await ev(() => closeInvDetailModal());
  });
  await step('إلغاء/إغلاق المرتجع', async () => {
    await startRefund('زبون فحص تاني');
    const s0 = await stock();
    await pg.locator('#v-refund button[onclick="closeRefundView()"]').filter({ hasText: 'إلغاء' }).click(); await pg.waitForTimeout(600);
    ok(await view(pg) !== 'v-refund' && await stock() === s0, 'إلغاء المرتجع: طلعنا بلا أيّ تغيير');
  });
  await step('فلتر العميل', async () => {
    await pg.reload(); await pg.waitForTimeout(5000);
    if (await pg.isVisible('#inv-detail-modal')) await ev(() => closeInvDetailModal());
    await history();
    await pg.locator('#v-invoices [data-inv-cust]:visible').first().click(); await pg.waitForTimeout(1500);   // فواتير هالزبون بس
    ok(await vis(pg, 'إلغاء فلتر العميل').count() === 1, 'فواتير العميل: ظهر شريط الفلتر');
    await vis(pg, 'إلغاء فلتر العميل').click(); await pg.waitForTimeout(800);
    const t = await pg.textContent('#v-invoices'); ok(await ev(() => !historyCustomerPhone) && t.includes('زبون فحص تاني') && !(await vis(pg, 'إلغاء فلتر العميل').count()), 'إلغاء فلتر العميل: رجعت كلّ الفواتير');
  });
  ok(!real(errs).length, 'بلا أخطاء JS ' + real(errs).slice(0, 3)); await browser.close();
  console.log(fails ? `✘ ${fails} فشل` : '✔ الكلّ نجح'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
