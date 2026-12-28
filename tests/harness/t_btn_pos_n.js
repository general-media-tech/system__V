// أزرار نقطة البيع — جرد المخزون · طباعة الباركود · أدوات الأدمن داخل النقطة
const H = require('./h.js');
let fails = 0; const ok = (c, m) => { if (!c) fails++; console.log((c ? '✔ ' : '✘ ') + m); };
const dump = () => H.call('/__dump', undefined, 'GET');
const step = async (name, fn) => { try { await fn(); } catch (e) { ok(false, name + ' — ' + String(e).split('\n').slice(0, process.env.DBG ? 14 : 1).join(' ').slice(0, process.env.DBG ? 1200 : 180)); } };
const real = errs => errs.filter(e => !/400 \(Bad Request\)/.test(e));   /* مجسّ add_branch_stock بالتحميل */
const vis = (pg, label) => pg.locator('button:visible').filter({ hasText: label }).first();
const menu = async (pg, label) => { const it = () => vis(pg, label); if (!(await it().count())) { await pg.click('#hdr-more-btn'); await pg.waitForTimeout(400); } await it().click(); await pg.waitForTimeout(1500); };
const yes = async pg => { const y = pg.locator('.gmtask-ov .gmtask-b.pri'); if (await y.count()) { await y.first().click(); await pg.waitForTimeout(900); return true; } return false; };

(async () => {
  await H.seed();
  { // موظّف
    const { browser, pg, errs } = await H.open('pos.html', { init: H.STAFF_INIT, w: 1366, h: 900, mobile: false, wait: 6000 });
    pg.setDefaultTimeout(8000);
    const ev = (f, a) => pg.evaluate(f, a);
    const count = (i, v) => pg.locator('input[data-sc-id]').nth(i).fill(String(v));
    const rows = () => pg.locator('input[data-sc-id]').count();
    await step('جرد', async () => {
      await menu(pg, 'جرد المخزون');
      const n = await rows(); ok(n > 2, 'جرد المخزون فتح بـ' + n + ' منتج');
      const first = await pg.locator('input[data-sc-id]').first().getAttribute('data-sc-id');
      await count(0, 9); await pg.waitForTimeout(500);
      ok(!(await pg.isVisible('#scf-uncounted')) && !(await pg.isVisible('#sc-admin')), 'جرد الموظّف أعمى: لا فلاتر ولا أدوات أدمن');
      await vis(pg, 'حفظ ومتابعة لاحقاً').click(); await pg.waitForTimeout(2000);   // 💾 حفظ ومتابعة لاحقاً
      const d = await dump(); const wip = (d.stock_counts || []).filter(r => r.details && r.details.source === 'pos_wip' && r.branch_key === 'daraa');
      ok(wip.length === 1 && !(await pg.locator('input[data-sc-id]:visible').count()), '💾 حفظ ومتابعة لاحقاً: مسودّة على الخادم والنافذة تسكّرت (' + wip.length + ')');
      await menu(pg, 'جرد المخزون');
      ok(await pg.inputValue(`input[data-sc-id="${first}"]`) === '9', 'الرجوع للجرد: العدد محفوظ');
    });
    await step('إرسال للإدارة', async () => {
      const q0 = (await dump()).products.map(p => p.daraa).join();
      await vis(pg, 'إرسال للإدارة للمراجعة').click(); await pg.waitForTimeout(2000);   // 📤 إرسال للإدارة للمراجعة
      const c = pg.locator('canvas:visible').last(); ok(await c.count() > 0, '📤 إرسال للإدارة للمراجعة: طلب التوقيع');
      const b = await c.boundingBox(); await pg.mouse.move(b.x + 20, b.y + 20); await pg.mouse.down();
      for (let i = 1; i < 12; i++) await pg.mouse.move(b.x + 20 + i * 12, b.y + 20 + (i % 3) * 14);
      await pg.mouse.up(); await pg.waitForTimeout(300);
      await pg.check('[data-sg-ok]'); if ((await pg.inputValue('[data-sg-name]')).trim().length < 2) await pg.fill('[data-sg-name]', 'فاحص');
      await pg.click('[data-sg-go]'); await pg.waitForTimeout(3500);
      const d = await dump(); const sent = (d.stock_counts || []).filter(r => r.branch_key === 'daraa' && !(r.details && r.details.source === 'pos_wip'));
      ok(sent.length === 1, '📤 إرسال للإدارة: تقرير جرد واحد بالقاعدة (' + (d.stock_counts || []).map(r => [r.status, r.details && r.details.source]).join('|') + ')');
      ok(d.products.map(p => p.daraa).join() === q0, 'المخزون ما تغيّر (بانتظار مراجعة الإدارة)');
      await pg.reload(); await pg.waitForTimeout(5000);
    });
    await step('باركود', async () => {
      await pg.reload(); await pg.waitForTimeout(5000);
      await menu(pg, 'طباعة باركود');
      ok(await pg.isVisible('#barcode-modal') && await pg.isDisabled('#bc-generate-btn'), 'نافذة الباركود: التوليد معطّل بلا تحديد');
      await vis(pg, 'منتجات فرعي').click(); await pg.waitForTimeout(500);   // 📦 منتجات فرعي
      await pg.click('#bc-all-stock'); await pg.waitForTimeout(700);   // ☑️ كل منتجات فرعي بكمياتها
      const sel = await ev(() => ({ n: Object.keys(_bcSelectedProducts).length, want: allProducts.filter(p => Number(p.daraa) > 0).length }));
      ok(sel.n === sel.want && sel.n > 0 && !(await pg.isDisabled('#bc-generate-btn')), '☑️ كل منتجات فرعي بكمياتها: تحدّدت ' + sel.n);
      await vis(pg, 'مسح التحديد').click(); await pg.waitForTimeout(600);
      ok(await ev(() => Object.keys(_bcSelectedProducts).length) === 0 && await pg.isDisabled('#bc-generate-btn'), 'مسح التحديد: رجع فاضي والزرّ معطّل');
      await pg.click('#bc-all-stock'); await pg.waitForTimeout(500);
      await ev(() => { window.__sheet = []; const o = GMTLabels.openSheet; GMTLabels.openSheet = (items, opt) => { window.__sheet.push(items); return o.call(GMTLabels, items, opt); }; });
      await pg.click('#bc-generate-btn'); await pg.waitForTimeout(2500);   // 🖨️ توليد وطباعة
      const t = await ev(() => (window.__sheet[0] || []).length);
      ok(t === sel.n, '🖨️ توليد وطباعة: انبنت ورقة الملصقات بـ' + t + ' صنف');
    });
    ok(!real(errs).length, 'بلا أخطاء JS (موظّف) ' + real(errs).slice(0, 3)); await browser.close();
  }
  { // أدمن داخل النقطة
    await H.seed();
    const { browser, pg, errs } = await H.open('pos.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 6000 });
    pg.setDefaultTimeout(8000);
    const ev = (f, a) => pg.evaluate(f, a);
    await step('دخول الأدمن', async () => {
      await pg.locator('#picker-screen button, #picker-screen [onclick]').filter({ hasText: 'درعا' }).first().click();
      await pg.waitForURL(/acting=1/); await pg.waitForTimeout(5000);
      ok(await ev(() => !!(currentUser && currentUser.acting_admin) && branch.key === 'daraa'), 'الأدمن دخل نقطة درعا');
    });
    await step('منتج غير معرَّف', async () => {
      await menu(pg, 'جرد المخزون');
      await vis(pg, 'منتج غير معرَّف').click(); await pg.waitForTimeout(900);   // ➕ منتج غير معرَّف
      const ins = pg.locator('.gmtask-ov input:visible');
      await ins.nth(0).fill('منتج فحص جديد'); await ins.nth(3).fill('4'); await yes(pg); await pg.waitForTimeout(2000);
      const p = (await dump()).products.find(x => x.name === 'منتج فحص جديد');
      ok(!!p, '➕ منتج غير معرَّف: انعمل منتج بالقاعدة');
      ok(!!p && await pg.inputValue(`input[data-sc-id="${p.id}"]`) === '4', '➕ منتج غير معرَّف: انكتب عدّه 4 بالجرد');
    });
    await step('فلاتر الجرد', async () => {
      await ev(() => closeStockCount()); await pg.waitForTimeout(800); await yes(pg); await menu(pg, 'جرد المخزون');   // بلا بحث المنتج الجديد
      const all = () => pg.locator('input[data-sc-id]').count();
      const n = await all();
      const inp = pg.locator('input[data-sc-id]').nth(1), first = await inp.getAttribute('data-sc-id');
      await inp.fill('9'); await pg.waitForTimeout(1500);
      await pg.waitForTimeout(3000);   // مسودّة الخادم بترجع لحالها
      await pg.click('#scf-uncounted'); await pg.waitForTimeout(800);   // غير مجرود
      const counted = await ev(() => Object.keys(_scCounts).length);
      ok(await all() === n - counted && !(await pg.locator(`input[data-sc-id="${first}"]`).count()), 'غير مجرود: المعدود اختفى من اللائحة (' + n + '−' + counted + ')');
      await pg.click('#scf-diff'); await pg.waitForTimeout(500);   // فروقات
      ok(await all() >= 1 && await all() <= counted && await pg.locator(`input[data-sc-id="${first}"]`).count() === 1, 'فروقات: بس المنتج اللي عدده مختلف');
      await pg.click('#scf-all'); await pg.waitForTimeout(500);
      ok(await all() === n, 'الكلّ: رجعت اللائحة كاملة');
    });
    await step('تصفير', async () => {
      await pg.locator('#sc-admin button[onclick="scBulk(\'zero\')"]').click(); await yes(pg);   // ⓪ تصفير ما لم يُعَدّ
      const v = await ev(() => [...document.querySelectorAll('input[data-sc-id]')].map(i => i.value));
      ok(v.filter(x => x === '0').length >= 5 && v.includes('4') && v.includes('9'), '⓪ تصفير ما لم يُعَدّ: الباقي صفر والمعدود محفوظ ' + v.join(','));
    });
    await step('المسجّل', async () => {
      await ev(() => { closeStockCount(); localStorage.removeItem(_scKey()); }); await pg.waitForTimeout(800); await yes(pg); await menu(pg, 'جرد المخزون');
      await pg.locator('#sc-admin button[onclick="scBulk(\'sys\')"]').click(); await yes(pg);   // = المسجّل لما لم يُعَدّ
      const m = await ev(() => { const q = [...document.querySelectorAll('input[data-sc-id]')].filter(i => { const p = allProducts.find(x => String(x.id) === i.dataset.scId); return p && p.name !== 'منتج فحص جديد'; }); return [q.length, q.filter(i => { const p = allProducts.find(x => String(x.id) === i.dataset.scId); return p && i.value === String(Number(p.daraa) || 0); }).length]; });
      ok(m[0] > 0 && m[0] === m[1], '= المسجّل لما لم يُعَدّ: كلّ العدد متل المسجّل ' + m.join('/'));
      await ev(() => closeStockCount()); await pg.waitForTimeout(800); await yes(pg);
    });
    await step('خروج للإدارة', async () => {
      await pg.goto(H.BASE + 'pos.html?acting=1'); await pg.waitForTimeout(5000);
      await menu(pg, 'خروج للإدارة');
      await pg.waitForURL(/admin_pos\.html/); 
      ok(await ev(() => !sessionStorage.getItem('gmt_acting')), 'خروج للإدارة: رجع لإدارة نقاط البيع وانمسحت جلسة النقطة');
    });
    ok(!real(errs).length, 'بلا أخطاء JS (أدمن) ' + real(errs).slice(0, 3)); await browser.close();
  }
  console.log(fails ? `✘ ${fails} فشل` : '✔ الكلّ نجح'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
