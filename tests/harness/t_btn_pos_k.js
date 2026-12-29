// أزرار نقطة البيع (الدخول · رأس الصفحة · قائمة «المزيد») — كبسة حقيقية وأثر حقيقي على القاعدة الوهمية
const H = require('./h.js');
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? '✔ ' : '✘ ') + m); };
const dump = () => H.call('/__dump', undefined, 'GET');
const shown = (pg, sel) => pg.evaluate(s => { const e = document.querySelector(s); if (!e) return false; const cs = getComputedStyle(e), r = e.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0; }, sel);
const text = (pg, sel) => pg.evaluate(s => (document.querySelector(s) || {}).innerText || '', sel);
/* على الشاشة العريضة القائمة مثبّتة على الجنب؛ على الموبايل بتنفتح من زرّ «المزيد» */
const menu = async (pg, label) => { const it = () => pg.locator('button:visible').filter({ hasText: label }).first(); if (!(await it().count())) { await pg.click('#hdr-more-btn'); await pg.waitForTimeout(400); } await it().click({ timeout: 8000 }); await pg.waitForTimeout(1500); };
const real = errs => errs.filter(e => !/400 \(Bad Request\)/.test(e));   /* مجسّ add_branch_stock بالتحميل */
const home = async pg => { await pg.reload(); await pg.waitForTimeout(4500); };
const step = async (name, fn) => { try { await fn(); } catch (e) { ok(false, name + ' — ' + String(e).split('\n')[0].slice(0, 180)); } };
const NOSESSION = `try{ localStorage.setItem('gmt_whatsnew_seen','999999'); localStorage.setItem('gmt_intro_seen_build','x'); localStorage.setItem('gmt_intro_vid_ts', String(Date.now())); }catch(e){}
 window.print=()=>{}; window.open=()=>null;`;

(async () => {
  await H.seed();
  await H.call('/rest/v1/gmt_customers', { name: 'زبون فحص درعا', phone: '0999000333', branch_key: 'daraa', branch_name: 'درعا' });
  { // الدخول
    const { browser, pg, errs } = await H.open('pos.html', { init: NOSESSION, wait: 5000 });
    await step('دخول', async () => {
      await pg.locator('#picker-screen button, #picker-screen [onclick]').filter({ hasText: 'درعا' }).first().click(); await pg.waitForTimeout(800);
      await pg.fill('#login-password', 'abc');
      // زرّ «إظهار/إخفاء كلمة المرور»
      const eye = pg.locator('[aria-label="إظهار/إخفاء كلمة المرور"], button[onclick="toggleLoginPwd()"]').first(); await eye.click();
      ok(await pg.getAttribute('#login-password', 'type') === 'text', 'إظهار/إخفاء كلمة المرور: صارت ظاهرة');
      await eye.click(); ok(await pg.getAttribute('#login-password', 'type') === 'password', 'إظهار/إخفاء كلمة المرور: رجعت مخفية');
      await pg.locator('button:has-text("تغيير الفرع")').click(); await pg.waitForTimeout(400);
      ok(await shown(pg, '#picker-screen') && !(await shown(pg, '#login-screen')), 'تغيير الفرع: رجعنا لاختيار الفرع');
      ok(await pg.evaluate(() => localStorage.getItem('gmt_branch')) === null, 'تغيير الفرع: انمسح الفرع المحفوظ');
    });
    ok(!real(errs).length, 'بلا أخطاء JS (الدخول) ' + real(errs).slice(0, 2)); await browser.close();
  }
  { // موظّف داخل الفرع
    const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 1366, h: 900, mobile: false, wait: 6000 });
    pg.setDefaultTimeout(8000);
    pg.on('dialog', d => d.accept().catch(() => {}));
    await step('مزامنة', async () => {
      await H.call('/rest/v1/products', [{ name: 'منتج وصل بعد الفتح', barcode: 'NEWSYNC1', price: 9, daraa: 3 }]);
      // حالة الاتصال وآخر مرّة تحدّثت الأسعار والكمّيات
      await pg.click('#pos-sync'); await pg.waitForTimeout(3000);
      ok(await pg.evaluate(() => (document.getElementById('v-products') || document.body).innerText.includes('منتج وصل بعد الفتح')), 'حالة الاتصال (#pos-sync): الكبسة سحبت المنتج الجديد');
    });
    await step('زبائني', async () => {
      await menu(pg, 'زبائني');   // زرّ «👥 زبائني»
      await pg.waitForTimeout(1500);
      const t = await pg.evaluate(() => (document.getElementById('gmt-mycust-modal') || {}).textContent || '');
      ok(/زبون فحص درعا/.test(t), '👥 زبائني: فتحت قائمة زبائن فرع الموظّف');
      ok(!/زبون سابق|0999111222/.test(t), '👥 زبائني: زبائن فرع حلب ما بيبيّنوا لموظّف درعا');
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(500);
    });
    await step('إحصائيات', async () => {
      await home(pg);
      await menu(pg, 'إحصائيات الفرع');
      ok(await shown(pg, '#branch-stats-bar'), 'إحصائيات الفرع: فتحت صفحة الفرع من أوّل كبسة');
      ok(await pg.getAttribute('#branch-stats-bar [data-bp="overview"]', 'aria-selected') === 'true', 'إحصائيات الفرع: التبويب «نظرة عامة»');
    });
    await step('تقرير المبيعات', async () => {
      await pg.locator('#branch-stats-bar button:has-text("تقرير المبيعات")').first().click(); await pg.waitForTimeout(2500);
      const t = await pg.evaluate(() => document.body.innerText);
      ok(/تقرير المبيعات|المبيعات/.test(t) && await pg.evaluate(() => [...document.querySelectorAll('[data-gmt-modal], [id*="sales"]')].some(e => e.offsetHeight > 100)), 'تقرير المبيعات: ظهرت نافذة التقرير');
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(600);
      if (!(await shown(pg, '#branch-stats-bar'))) await menu(pg, 'إحصائيات الفرع');
    });
    await step('مصروف', async () => {
      await home(pg); await menu(pg, 'إحصائيات الفرع');
      await pg.locator('#branch-stats-bar button:has-text("تسجيل مصروف")').first().click(); await pg.waitForTimeout(1200);
      ok(await shown(pg, '#gmt-exp-req') || await shown(pg, '#ex-title'), 'تسجيل مصروف: فتحت النافذة');
      await pg.fill('#ex-title', 'قرطاسية فحص'); await pg.fill('#ex-amount', '15'); await pg.selectOption('#ex-cur', 'usd');
      await pg.click('#ex-save'); await pg.waitForTimeout(2500);
      const rows = ((await dump()).gmt_expenses || []).filter(r => r.title === 'قرطاسية فحص');
      ok(rows.length === 1 && Number(rows[0].amount) === 15 && rows[0].branch_key === 'daraa' && rows[0].status !== 'approved', 'تسجيل مصروف: سطر واحد معلّق بفرع درعا ' + JSON.stringify(rows.map(r => [r.amount, r.currency, r.status])));
      await pg.click('#ex-x').catch(() => {}); await pg.waitForTimeout(500);
      if (await shown(pg, '#branch-stats-bar')) { await pg.locator('#bp-back').click(); await pg.waitForTimeout(500); }
    });
    await step('تقرير المنتجات', async () => {
      await home(pg);
      await menu(pg, 'تقرير المنتجات (مبيعاً/راكد)');
      ok(await shown(pg, '#products-report-modal') && /تقرير المنتجات/.test(await text(pg, '#products-report-modal')), 'تقرير المنتجات (مبيعاً/راكد): فتح التقرير');
      await pg.evaluate(() => { const m = document.getElementById('products-report-modal'); m && m._gmtClose && m._gmtClose(); });
    });
    await step('الإشعارات', async () => {
      await home(pg);
      await menu(pg, 'الإشعارات');   // click «📥 صندوق الإشعارات»
      const t = await pg.evaluate(() => [...document.querySelectorAll('body > div')].filter(e => e.offsetHeight > 100 && getComputedStyle(e).position === 'fixed').map(e => e.innerText).join(' '));
      ok(/غير المقروء|مؤجّل|الإشعارات/.test(t), '📥 صندوق الإشعارات: فتح المركز');
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(500);
    });
    await step('تحديث البيانات', async () => {
      await home(pg);
      await H.call('/rest/v1/products', [{ name: 'منتج بعد التحديث', barcode: 'NEWSYNC2', price: 9, daraa: 3 }]);
      await menu(pg, 'تحديث البيانات');
      await pg.locator('.gmtask-ov .gmtask-b.pri, button:has-text("موافق"), button:has-text("متابعة"), button:has-text("نعم")').locator('visible=true').first().click(); await pg.waitForTimeout(5000);
      ok(await pg.evaluate(() => document.body.innerText.includes('منتج بعد التحديث') || (window.allProducts || []).some(p => p.name === 'منتج بعد التحديث')), 'تحديث البيانات: انسحب المنتج الجديد');
    });
    await step('شو هالزر', async () => {
      await home(pg);
      await menu(pg, 'شو هالزر؟');
      const t = await pg.evaluate(() => document.body.innerText);
      ok(await pg.evaluate(() => !!document.querySelector('[id*="guide"], [class*="guide"], [id*="hint"], [class*="hint"]')) && /زر/.test(t), 'شو هالزر؟: فتح دليل الأزرار');
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(500);
    });
    await step('الجولة', async () => {
      await home(pg);
      const before = await pg.evaluate(() => document.body.innerHTML.length);
      await menu(pg, 'الجولة التعليمية');
      const t = await pg.evaluate(() => [...document.querySelectorAll('body > *')].filter(e => e.offsetHeight > 0 && getComputedStyle(e).position === 'fixed').map(e => e.innerText).join(' | '));
      ok(/الدروس/.test(t), '🎓 الجولة التعليمية: فتحت فهرس الدروس ' + t.slice(0, 80).replace(/\n/g, ' '));
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(500);
    });
    await step('شرح النظام', async () => {
      await home(pg);
      await menu(pg, 'شرح النظام');
      const t = await pg.evaluate(() => [...document.querySelectorAll('body > *')].filter(e => e.offsetHeight > 200 && getComputedStyle(e).position === 'fixed').map(e => e.innerText).join(' | '));
      ok(/الدروس/.test(t), 'شرح النظام: فتحت فهرس الدروس ' + t.slice(0, 80).replace(/\n/g, ' '));
    });
    ok(!real(errs).length, 'بلا أخطاء JS (موظّف) ' + real(errs).slice(0, 3)); await browser.close();
  }
  console.log(fails ? `✘ ${fails} فشل` : '✔ الكلّ نجح'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
