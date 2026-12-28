// بطاقة المنتج وصفّ الجدول: تفاصيل · تعديل/حفظ · حذف/تراجع · باركود · حركة · علاقات — ضغط حقيقي على قاعدة وهمية
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
(async () => {
  await H.seed();
  const { browser, ctx, pg, errs } = await H.open('inventory.html', { w: 1366, h: 900, mobile: false, wait: 4500 });
  const db = p => H.call('/rest/v1/' + p, undefined, 'GET');
  const prod = async i => (await db('products?barcode=eq.BC000' + i))[0];
  const reload = async () => { await pg.evaluate(() => localStorage.removeItem('gmt_inv_view')).catch(() => {}); await pg.goto(H.BASE + 'inventory.html'); await pg.waitForFunction(() => document.querySelector('.sl-row'), null, { timeout: 15000 }); await pg.waitForTimeout(2000); };
  const click = async (label, sel) => { try { await pg.locator(sel).filter({ visible: true }).first().click({ timeout: 5000 }); await pg.waitForTimeout(900); return true; } catch (e) { ok(false, label + ' — ما انضغط: ' + e.message.split('\n')[0]); return false; } };
  const openCard = async i => { await reload(); await pg.locator('.sl-row', { hasText: `كاميرا تجربة ${i}` }).first().click(); await pg.waitForTimeout(1200); };
  const onTop = () => pg.evaluate(() => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); const o = e && (e.closest('.modal-overlay,[data-gmt-modal]') || (() => { let x = e; while (x && getComputedStyle(x).position !== 'fixed') x = x.parentElement; return x; })()); return o ? o.textContent.replace(/\s+/g, ' ') : ''; });

  await openCard(3);
  ok(await pg.locator('#detail-modal').isVisible(), 'صفّ القائمة ⇒ تفاصيل المنتج');
  const priv = () => pg.evaluate(() => document.querySelector('#detail-modal [data-priv-box]').classList.contains('gmt-priv-on'));
  const p0 = await priv();
  if (await click('أظهر الجملة والكلفة', '#detail-modal [data-priv-toggle]')) ok((await priv()) !== p0, 'أظهر الجملة والكلفة ⇒ بيتبدّل الإظهار');
  if (await click('من وين إجا ولوين راح', '#detail-modal [data-inv-chain-btn]')) { await pg.waitForTimeout(1500); const t = await pg.evaluate(() => document.querySelector('[data-inv-chain-btn]').nextElementSibling.textContent.trim()); ok(t.length > 5 && !/ما قدرنا|ما انحمّل/.test(t), 'من وين إجا ولوين راح ⇒ السلسلة: ' + t.replace(/\s+/g, ' ').slice(0, 60)); }
  if (await click('كشف حركة المنتج (بيع · إرجاع · نقل · شراء)', '#detail-modal button[onclick^="openProductMovement"]')) { await pg.waitForTimeout(1500); const t = await onTop(); ok(/حركة/.test(t) && /كاميرا تجربة 3/.test(t), 'كشف حركة المنتج ⇒ نافذة الحركة لنفس المنتج'); }
  await openCard(3);
  if (await click('شبكة العلاقات', '#detail-modal [data-relnet-open]')) { await pg.waitForTimeout(2500); ok(await pg.locator('#gmt-relnet').isVisible() && /علاق/.test(await pg.locator('#gmt-relnet').textContent()), 'شبكة العلاقات ⇒ نافذة العلاقات'); }
  await openCard(3);
  if (await click('إدارة هذا المنتج — الوصف · المتجر · التصنيف · المواصفات', '#detail-modal button[onclick^="gmtManageProduct"]')) { await pg.waitForTimeout(1500); ok(await pg.locator('#gmt-manage-ov').isVisible() && /كاميرا تجربة 3/.test(await pg.locator('#gmt-manage-ov').textContent()), 'إدارة هذا المنتج ⇒ لوحة الإدارة'); }
  await openCard(3);
  if (await click('📸 يحتاج تصوير — صوّره الآن', '#detail-modal [data-photo-need]')) { await pg.waitForTimeout(2000); const t = await onTop(); ok(/تصوير/.test(t) && /كاميرا تجربة 3/.test(t), 'صوّره الآن ⇒ لوحة التصوير على المنتج: ' + t.slice(0, 60)); }
  await openCard(3);
  const spy = () => pg.evaluate(() => { window.__opened = []; window.open = u => { window.__opened.push(String(u)); return null; }; });
  await spy();
  if (await click('ربط بالمتجر', '#detail-modal button[data-admin="ربط بالمتجر"]')) { const u = await pg.evaluate(() => window.__opened); ok(u.length === 1 && /bridge/.test(u[0]), 'ربط بالمتجر ⇒ يفتح أداة الربط: ' + u.join()); }

  // ✏️ تعديل ⇒ صفحة التعديل الكاملة ⇒ احفظ
  await openCard(4);
  if (await click('تعديل', '#detail-edit-btn')) {
    await pg.waitForTimeout(1500); ok(await pg.locator('#gmt-pe').isVisible(), 'تعديل ⇒ صفحة تعديل المنتج');
    const vals = await pg.evaluate(() => { const i = [...document.querySelectorAll('#gmt-pe input')].find(x => x.value === '104' && x.getClientRects().length); if (i) i.setAttribute('data-t-price', '1'); return !!i; });
    ok(vals, 'خانة السعر ظاهرة بقيمته الحاليّة');
    if (vals) { await pg.fill('#gmt-pe [data-t-price]', '555');
      if (await click('احفظ', '#gmt-pe [data-pe-save]')) { await pg.waitForTimeout(3000);
        const r = await prod(4); ok(Number(r.price) === 555 && r.name === 'كاميرا تجربة 4' && Number(r.haleb) === 6 && Number(r.daraa) === 2, `احفظ ⇒ السعر ${r.price} والكمّيات ثابتة ${r.haleb}/${r.daraa}`); } }
  }
  // ＋ إضافة منتج ⇒ حفظ المنتج
  await reload();
  if (await click('إضافة منتج', '#add-product-btn')) {
    await pg.waitForTimeout(1200); ok(await pg.locator('#product-modal').isVisible(), 'إضافة منتج ⇒ نافذة المنتج');
    await pg.evaluate(() => { const i = document.querySelector('#product-modal input#f-name, #product-modal input[id$="name"]'); i.setAttribute('data-t-name', '1'); });
    await pg.fill('#product-modal [data-t-name]', 'منتج مضاف بالفحص');
    if (await click('حفظ المنتج', '#product-modal button:has-text("حفظ المنتج")')) { await pg.waitForTimeout(2500);
      for (let k = 0; k < 2; k++) { const q = pg.locator('.gmtask-b.pri'); if (await q.count()) { await q.last().click(); await pg.waitForTimeout(1500); } }
      const r = await db('products?name=eq.' + encodeURIComponent('منتج مضاف بالفحص')); ok(r.length === 1, 'حفظ المنتج ⇒ صفّ واحد بالقاعدة: ' + r.length + ' · سعر ' + (r[0] && r[0].price)); }
  }
  // 🗑 حذف المنتج من نافذة الكمّيات السريعة (تُفتح بالدالّة: لا زرّ مباشر لها من الصفّ)
  await reload();
  const id5 = (await prod(5)).id;
  await pg.evaluate(id => openProductModal(id), String(id5)); await pg.waitForTimeout(1200);
  if (await click('🗑 حذف المنتج', '#pm2-del-btn')) {
    ok(await pg.locator('#delete-modal').isVisible(), 'حذف المنتج ⇒ نافذة التأكيد');
    if (await click('حذف (للسلّة)', '#delete-modal button[onclick="confirmDelete()"]')) { await pg.waitForTimeout(3000); ok(!(await prod(5)), 'تأكيد الحذف ⇒ المنتج انحذف'); }
  }
  // 🗑 حذف هذا المنتج (من التفاصيل) ثمّ «تراجع»
  await openCard(6);
  if (await click('🗑 حذف هذا المنتج', '#detail-modal button[onclick*="invGuardedDelete"]')) {
    ok(await pg.locator('#delete-modal').isVisible(), 'حذف هذا المنتج ⇒ نافذة التأكيد');
    await click('حذف (للسلّة)', '#delete-modal button[onclick="confirmDelete()"]'); await pg.waitForTimeout(2500);
    ok(!(await prod(6)), 'انحذف منتج ٦');
    if (await click('تراجع', 'button[onclick="gmtInvUndoPanel()"]')) { await pg.waitForTimeout(2000); const t = await onTop(); ok(/كاميرا تجربة 6/.test(t), 'تراجع ⇒ سجلّ التراجع فيه المحذوف: ' + t.slice(0, 80)); }
  }
  // أزرار صفّ الجدول
  await reload(); await click('جدول', 'button[onclick^="setView(\'table\'"]');
  if (await click('باركود — عرض وطباعة', 'button[onclick*="openBarcodeFor"]')) { await pg.waitForTimeout(1200); const t = await onTop(); ok(/BC00\d\d/.test(t) || await pg.locator('#bc-overlay').count() > 0, 'باركود — عرض وطباعة ⇒ نافذة الباركود'); }
  await reload(); await click('جدول', 'button[onclick^="setView(\'table\'"]');
  if (await click('معاينة', 'button[title="معاينة"]')) ok(await pg.locator('#detail-modal').isVisible(), 'معاينة ⇒ التفاصيل');
  await reload(); await click('جدول', 'button[onclick^="setView(\'table\'"]');
  await pg.evaluate(() => { window.__opened = []; window.open = u => { window.__opened.push(String(u)); return null; }; });
  if (await click('ربط بالمتجر (عبر أداة Bridge)', 'button[title="ربط بالمتجر (عبر أداة Bridge)"]')) { const u = await pg.evaluate(() => window.__opened); ok(u.length === 1 && /bridge/.test(u[0]), 'زرّ الربط بصفّ الجدول ⇒ يفتح أداة الربط: ' + u.join()); }

  ok(!errs.filter(e => !/^console:/.test(e)).length, 'بلا أخطاء JS: ' + errs.filter(e => !/^console:/.test(e)).slice(0, 3).join(' | '));
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
