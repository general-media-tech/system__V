// العمليات الجماعية (فحص المنتجات · شرائح الفلتر · التحديد · نقل لمجموعة · الأسعار) + المجموعات والتصنيف — ضغط حقيقي على قاعدة وهمية
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/products', [
    { name: 'صنف بلا باركود', barcode: '', price: 10, haleb: 20, daraa: 0, group_name: 'إضاءة' },
    { name: 'صنف بلا سعر', barcode: 'NP-1', price: 0, haleb: 20, daraa: 0, group_name: 'إضاءة' },
    { name: 'صنف بلا مجموعة', barcode: 'NG-1', price: 5, haleb: 20, daraa: 0, group_name: '' },
    { name: 'صنف قليل', barcode: 'LOW-1', price: 5, haleb: 1, daraa: 0, group_name: 'إضاءة' },
    { name: 'صنف برابط', barcode: 'LNK-1', price: 5, haleb: 20, daraa: 0, group_name: 'إضاءة', store_url: 'store.html?p=1' }]);
  const { browser, pg, errs } = await H.open('inventory.html', { w: 1366, h: 900, mobile: false, wait: 4500 });
  await pg.waitForFunction(() => document.querySelector('.sl-row'), null, { timeout: 15000 });
  const db = p => H.call('/rest/v1/' + p, undefined, 'GET');
  const click = async (label, sel) => { try { await pg.locator(sel).filter({ visible: true }).first().click({ timeout: 5000 }); await pg.waitForTimeout(700); return true; } catch (e) { ok(false, label + ' — ما انضغط: ' + e.message.split('\n')[0]); return false; } };
  const ask = async (val) => { await pg.locator('.gmtask-in').first().fill(val); await pg.locator('.gmtask-b.pri').last().click(); await pg.waitForTimeout(1200); };
  const shown = () => pg.evaluate(() => [...document.querySelectorAll('#bulk-content [onclick^="bulkToggleRow"], #bulk-content [data-pr-save]')].map(e => (e.getAttribute('onclick').match(/'([^']*)'/) || [])[1]).sort());

  // 🧪 فحص المنتجات
  if (await click('🧪 فحص المنتجات', 'button[data-admin="فحص المنتجات"]')) { await pg.waitForTimeout(2500);
    ok(await pg.evaluate(() => bulkActiveFilter === 'one_img' && !!document.querySelector('#bulk-filter-row [data-bf="one_img"].active')), '🧪 فحص المنتجات ⇒ العمليات الجماعية بفلتر «صورة واحدة»'); }
  const all = await db('products?select=*');
  const tot = p => (Number(p.haleb) || 0) + (Number(p.daraa) || 0);
  const chips = [
    ['بدون باركود', 'no_barcode', p => !(p.barcode || '').trim()], ['فيها باركود', 'has_barcode', p => (p.barcode || '').trim()],
    ['مخزون منخفض ⚠️', 'low_stock', p => tot(p) <= (Number(p.min_stock) || 5)], ['بدون رابط متجر', 'no_link', p => !p.store_link && !p.store_url],
    ['فيها رابط متجر', 'has_link', p => p.store_link || p.store_url], ['💲 بدون سعر — تسعير', 'no_price', p => !(Number(p.price) > 0)],
    ['بلا مجموعة', 'no_group', p => !String(p.group_name || '').trim()]];
  for (const [label, f, fn] of chips) {
    if (!await click(label, `#bulk-filter-row button[data-bf="${f}"]`)) continue;
    const got = await shown(), exp = all.filter(fn).map(p => String(p.id)).sort();
    ok(JSON.stringify(got) === JSON.stringify(exp) && exp.length > 0, `شريحة «${label}»: المعروض ${got.length} = المتوقّع ${exp.length}`);
  }
  // 💲 حفظ سعر من أداة التسعير
  await click('💲 بدون سعر — تسعير', '#bulk-filter-row button[data-bf="no_price"]');
  const np = all.find(p => p.name === 'صنف بلا سعر');
  const inp = pg.locator('#bulk-content input').first();
  if (await inp.count()) { await inp.fill('33'); await click('حفظ السعر', '#bulk-content [data-pr-save]'); await pg.waitForTimeout(800);
    const r = (await db('products?id=eq.' + np.id))[0]; ok(Number(r.price) === 33, 'أداة التسعير ⇒ السعر انحفظ: ' + r.price); }

  // تحديد الكل ( N ) ثمّ نقل إلى مجموعة
  await click('بدون باركود', '#bulk-filter-row button[data-bf="no_barcode"]');
  await pg.locator('#bulk-content [onclick^="bulkToggleRow"]').first().click(); await pg.waitForTimeout(400);
  await click('مسح التحديد', '#bulk-select-all-bar button[onclick="bulkClearSelection()"]');
  ok(await pg.evaluate(() => bulkSelectedIds.size === 0), 'مسح التحديد ⇒ صفر');
  await pg.locator('#bulk-content [onclick^="bulkToggleRow"]').first().click(); await pg.waitForTimeout(400);
  await click('الكل', '#bulk-filter-row button[data-bf="all"]');
  if (await click('تحديد الكل ( N )', '#bulk-select-all-bar button[onclick="bulkSelectAllFiltered()"]')) ok(await pg.evaluate(() => bulkSelectedIds.size === bulkFiltered.length && bulkFiltered.length > 10), 'تحديد الكل ( N ) ⇒ كلّ النتائج محدّدة');
  await click('مسح التحديد', '#bulk-select-all-bar button[onclick="bulkClearSelection()"]');
  await click('بلا مجموعة', '#bulk-filter-row button[data-bf="no_group"]');
  await pg.locator('#bulk-content [onclick^="bulkToggleRow"]').first().click(); await pg.waitForTimeout(400);
  if (await click('نقل إلى مجموعة', 'button[data-admin="نقل إلى مجموعة"]')) { await ask('مجموعة منقولة');
    const r = await db('products?group_name=eq.' + encodeURIComponent('مجموعة منقولة'));
    ok(r.length === 1 && r[0].name === 'صنف بلا مجموعة', 'نقل إلى مجموعة ⇒ انحفظ بالقاعدة: ' + r.map(p => p.name).join()); }
  await click('بدون باركود', '#bulk-filter-row button[data-bf="no_barcode"]');
  await pg.locator('#bulk-content [onclick^="bulkToggleRow"]').first().click(); await pg.waitForTimeout(400);
  if (await click('مجموعة إضافيّة', 'button[data-admin="مجموعة إضافيّة"]')) { await ask('ثانوية');
    const r = (await db('products?name=eq.' + encodeURIComponent('صنف بلا باركود')))[0];
    ok(/ثانوية/.test(JSON.stringify(r.extra_groups)) && r.group_name === 'إضاءة', 'مجموعة إضافيّة ⇒ الأساسيّة ثابتة والإضافيّة انحفظت: ' + JSON.stringify(r.extra_groups)); }

  // إنشاء مجموعة → حفظ المجموعة → غير مرتبطة → تطبيق التغييرات
  await pg.goto(H.BASE + 'inventory.html'); await pg.waitForFunction(() => document.querySelector('.sl-row'), null, { timeout: 15000 }); await pg.waitForTimeout(2500);
  if (await click('إنشاء مجموعة', 'button[data-admin="إنشاء مجموعة"]')) {
    await pg.fill('#gc-name', 'مجموعة الفحص');
    await pg.locator('#gc-products-grid > *').first().click(); await pg.waitForTimeout(300);
    if (await click('حفظ المجموعة', '#group-create-modal button[onclick="saveGroupCreate()"]')) { await pg.waitForTimeout(1500);
      const r = await db('products?group_name=eq.' + encodeURIComponent('مجموعة الفحص'));
      ok(r.length === 1, 'حفظ المجموعة ⇒ منتج واحد صار فيها: ' + r.length); }
  }
  // تصنيف جديد
  await pg.goto(H.BASE + 'inventory.html'); await pg.waitForFunction(() => document.querySelector('.sl-row'), null, { timeout: 15000 }); await pg.waitForTimeout(2500);
  if (await click('إنشاء تصنيف', 'button[data-admin="إنشاء تصنيف"]')) { await pg.waitForTimeout(1500);
    await pg.fill('#cat-name', 'تصنيف الفحص');
    await pg.locator('#cat-groups-list > *').filter({ hasText: 'كاميرات' }).first().click(); await pg.waitForTimeout(300);
    if (await click('حفظ التصنيف', '#cat-save-btn')) { await pg.waitForTimeout(2000);
      const r = await db('products?category=eq.' + encodeURIComponent('تصنيف الفحص')), k = await db('products?group_name=eq.' + encodeURIComponent('كاميرات'));
      ok(k.length > 0 && r.length === k.length, `حفظ التصنيف ⇒ كلّ منتجات «كاميرات» أخذت التصنيف: ${r.length}/${k.length}`); }
  }
  ok(!errs.filter(e => !/^console:/.test(e)).length, 'بلا أخطاء JS: ' + errs.filter(e => !/^console:/.test(e)).slice(0, 3).join(' | '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
