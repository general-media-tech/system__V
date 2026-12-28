// أزرار رأس الجرد وشريط أدواته والأعمدة — ضغط حقيقي + أثر حقيقي (قاعدة وهمية فقط)
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  await H.call('/rest/v1/products', { name: 'منتج بلا سعر', price: 0, haleb: 0, daraa: 0 });
  const { browser, pg, errs } = await H.open('inventory.html', { w: 1366, h: 900, mobile: false, wait: 4500 });
  await pg.waitForFunction(() => document.querySelector('.sl-row'), null, { timeout: 15000 });
  const db = p => H.call('/rest/v1/' + p, undefined, 'GET');
  const vis = s => pg.evaluate(q => { const e = document.querySelector(q); return !!(e && e.getClientRects().length && getComputedStyle(e).display !== 'none'); }, s);
  const click = async (label, sel) => { try { await pg.locator(sel).filter({ visible: true }).first().click({ timeout: 5000 }); await pg.waitForTimeout(700); return true; } catch (e) { ok(false, label + ' — ما انضغط: ' + e.message.split('\n')[0]); return false; } };
  const closeAll = () => pg.evaluate(() => { document.querySelectorAll('.modal-overlay').forEach(m => { m.style.display = 'none'; m.classList.remove('open', 'active'); }); document.querySelectorAll('[data-gmt-modal]').forEach(m => { if (!m.id) m.remove(); }); });

  // ▾ إخفاء الملخّص
  const before = await pg.locator('#stats-toggle-tx').textContent();
  if (await click('▾ إخفاء الملخّص', '#stats-toggle')) { const a = await pg.locator('#stats-toggle-tx').textContent(); ok(a !== before, `«${before.trim()}» بيتبدّل لـ«${a.trim()}»`); }
  // قائمة: صورة كبيرة + العدد + السعر
  await click('جدول', 'button[onclick^="setView(\'table\'"]');
  if (await click('قائمة: صورة كبيرة + العدد + السعر', 'button[data-view="list"]')) ok(await pg.evaluate(() => currentView === 'list' && !!document.querySelector('.sl-row')), 'قائمة: صورة كبيرة + العدد + السعر ⇒ عرض القائمة');

  // إدارة الأعمدة → + عمود جديد → حفظ العمود
  if (await click('إدارة الأعمدة', 'button[title="إدارة الأعمدة"]')) ok(await vis('#columns-modal') && /حلب/.test(await pg.locator('#column-list').textContent()), 'إدارة الأعمدة ⇒ نافذة فيها أعمدة الفروع');
  if (await click('+ عمود جديد', '#columns-modal button:has-text("عمود جديد")')) {
    await pg.waitForTimeout(800); ok(await vis('#add-column-modal'), 'عمود جديد ⇒ نافذة إضافة العمود');
    await pg.fill('#col-display-name', 'رف التخزين'); await pg.fill('#col-key', 'shelf_t');
    await pg.selectOption('#col-type', 'text');
    if (await click('حفظ العمود', '#add-column-modal button:has-text("حفظ العمود")')) {
      await pg.waitForTimeout(800);
      const c = await db('inv_columns?key_name=eq.shelf_t');
      ok(c.length === 1 && c[0].display_name === 'رف التخزين' && c[0].col_type === 'text', 'حفظ العمود ⇒ صفّ بـinv_columns: ' + JSON.stringify(c[0] || null).slice(0, 90));
      ok(/رف التخزين/.test(await pg.locator('#column-list').textContent()), 'العمود ظهر بقائمة الأعمدة');
    }
  }
  await closeAll();

  // استيراد بيانات / رفع صور bulk
  if (await click('استيراد بيانات', 'button[data-admin="استيراد بيانات"]')) { await pg.waitForTimeout(800); ok(await vis('#import-modal'), 'استيراد بيانات ⇒ نافذة الاستيراد'); }
  await closeAll();
  if (await click('رفع صور bulk', 'button[title="رفع صور bulk"], button[data-admin="رفع الصور"]')) { await pg.waitForTimeout(1200);
    ok(await pg.evaluate(() => [...document.querySelectorAll('.modal-overlay, [data-gmt-modal]')].some(m => m.getClientRects().length && /صور/.test(m.textContent))), 'رفع صور bulk ⇒ نافذة رفع الصور'); }
  await closeAll();
  if (await click('ربط القطع بفواتير الشراء', 'button[data-admin="ربط القطع بفواتير الشراء"]')) { await pg.waitForTimeout(1500);
    ok(await pg.evaluate(() => /(مربوط|فاتورة شراء)/.test([...document.body.children].filter(e => e.getClientRects().length && getComputedStyle(e).position === 'fixed').map(e => e.textContent).join(' '))), 'ربط القطع بفواتير الشراء ⇒ تقرير الربط ظاهر'); }
  await closeAll(); await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => document.querySelector('.sl-row'), null, { timeout: 15000 }); await pg.waitForTimeout(2500);

  // قائمة الشراء
  if (await click('قائمة الشراء', 'button[onclick="gmtBuyList()"]')) { await pg.waitForTimeout(1200);
    const t = await pg.evaluate(() => [...document.body.querySelectorAll('div')].filter(e => getComputedStyle(e).position === 'fixed' && e.getClientRects().length).map(e => e.textContent).join(' '));
    ok(/منتج بلا سعر/.test(t), 'قائمة الشراء ⇒ فيها المنتج النافد: ' + t.replace(/\s+/g, ' ').slice(0, 80)); }
  await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => document.querySelector('.sl-row'), null, { timeout: 15000 }); await pg.waitForTimeout(2500);

  // سجل العمليات
  if (await click('سجل العمليات', 'button[onclick="gmtOpLogOpen()"]')) { await pg.waitForTimeout(1500);
    ok(await pg.evaluate(() => [...document.body.querySelectorAll('div')].some(e => getComputedStyle(e).position === 'fixed' && e.getClientRects().length && /سجل.?.? العمليات/.test(e.textContent))) , 'سجل العمليات ⇒ نافذة السجلّ'); }
  ok(!errs.filter(e => !/^console:/.test(e)).length, 'بلا أخطاء JS: ' + errs.filter(e => !/^console:/.test(e)).slice(0, 3).join(' | '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
