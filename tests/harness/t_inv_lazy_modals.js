// (SH-D13b) نافذة «رفع صور عدّة منتجات» انتقلت لـinv-bulkimg.js وتُحمَّل عند أوّل فتح — بنفس السلوك
process.chdir(require('path').join(__dirname, '../..'));   // بيقرا ملفّات من جذر المشروع — بيمشي من أيّ مجلّد
const H = require('./h.js'); const fs = require('fs');
let pass = 0, fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const inv = fs.readFileSync('inventory.html', 'utf8');
  ok(!/let bulkImgFiles/.test(inv) && !/async function saveBulkImages/.test(inv), 'الجرد ما عاد يحمل جسم النافذة (inline JS نقص)');
  ok(/function openBulkImgModal\(/.test(inv) && /function handleBulkImgSelect\(/.test(inv) && /function saveBulkImages\(/.test(inv), 'stubs بنفس الأسماء العامّة (onclick بالـHTML)');
  ok(/invbulkimg:/.test(fs.readFileSync('gmt-lazylib.js', 'utf8')), 'مسجَّلة بـGMTLazyLib');
  await H.seed();
  const o = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 6000 });
  const pg = o.pg;
  ok(await pg.evaluate(() => !window.GMTInvBulkImg && !document.querySelector('script[src*="inv-bulkimg"]')), 'غير محمَّلة عند الإقلاع');
  await pg.evaluate(() => openBulkImgModal()); await sleep(1200);
  ok(await pg.evaluate(() => !!window.GMTInvBulkImg), 'حُمِّلت عند أوّل فتح');
  ok(await pg.evaluate(() => document.getElementById('bulk-img-modal').style.display === 'flex'), 'النافذة ظهرت');
  ok(await pg.evaluate(() => typeof openBulkImgModal === 'function' && openBulkImgModal.toString().indexOf('_invBulkStub') < 0), 'الاسم العامّ صار النسخة الفعليّة (الstub لا يُنفَّذ مرّتين)');
  await pg.evaluate(() => openBulkImgModal()); await sleep(300);
  ok(await pg.evaluate(() => document.querySelectorAll('script[src*="inv-bulkimg"]').length) === 1, 'ضغطتان ⇒ تحميل واحد فقط');
  // اختيار ملفّ ⇒ صفّ + قائمة المنتجات
  await pg.evaluate(() => { const f = new File([new Uint8Array([137, 80, 78, 71])], 'تجربة.png', { type: 'image/png' }); handleBulkImgSelect([f]); });
  ok(await pg.evaluate(() => document.querySelectorAll('#bulk-img-rows [data-ib-row]').length === 1 && document.getElementById('bulk-img-footer').style.display === 'flex'), 'اختيار صورة ⇒ صفّ ربط + زرّ الحفظ');
  ok(await pg.evaluate(() => document.getElementById('bulk-img-drop').dataset.invBulkBound === '1'), 'السحب والإفلات مربوط');
  // ② نافذة إضافة/تعديل عمود
  ok(!/async function saveColumn\(/.test(inv) && /function saveColumn\(/.test(inv) && /invaddcol:/.test(fs.readFileSync('gmt-lazylib.js', 'utf8')), 'إضافة عمود: الجسم خرج من الصفحة + stub + مسجَّلة');
  ok(await pg.evaluate(() => !window.GMTInvAddCol && !document.querySelector('script[src*="inv-addcol"]')), 'إضافة عمود: غير محمَّلة عند الإقلاع');
  await pg.evaluate(() => openAddColumnModal()); await sleep(1200);
  ok(await pg.evaluate(() => !!window.GMTInvAddCol && document.getElementById('add-column-modal').style.display === 'flex'), 'إضافة عمود: حُمِّلت عند الفتح والنافذة ظهرت');
  ok(await pg.evaluate(() => !String(onColTypeChange).includes('_invLazyStub') && !String(saveColumn).includes('_invLazyStub')), 'إضافة عمود: الأسماء العامّة صارت الفعليّة');
  await pg.evaluate(() => { document.getElementById('col-type').value = 'select'; onColTypeChange('select'); });
  ok(await pg.evaluate(() => document.getElementById('col-select-options').style.display === 'block'), 'نوع «اختيار» بيُظهر خانة الخيارات');
  const before = await pg.evaluate(() => columns.length);
  await pg.evaluate(() => { document.getElementById('col-display-name').value = 'عمود اختبار كسول'; return saveColumn(); }); await sleep(1500);
  ok(await pg.evaluate(b => columns.length === b + 1 && columns.some(c => c.displayName === 'عمود اختبار كسول') && document.getElementById('add-column-modal').style.display === 'none', before), 'حفظ عمود جديد يشتغل (يُضاف + تُغلق النافذة)');
  // ③ الملصق المدمج (QR + باركود)
  ok(!/async function generateCombinedLabelPDF/.test(inv) && /function generateCombinedLabelPDF\(/.test(inv) && /invcombinedlabel:/.test(fs.readFileSync('gmt-lazylib.js', 'utf8')), 'الملصق المدمج: الجسم خرج من الصفحة + stub + مسجَّل');
  ok(/function loadLibAsync/.test(inv), 'loadLibAsync بقيت بالصفحة (يستعملها غيره)');
  ok(await pg.evaluate(() => !window.GMTInvCombinedLabel && !document.querySelector('script[src*="inv-combinedlabel"]')), 'الملصق المدمج: غير محمَّل عند الإقلاع');
  await pg.evaluate(() => openCombinedLabelModal('full')); await sleep(1500);
  ok(await pg.evaluate(() => !!window.GMTInvCombinedLabel && document.getElementById('combined-label-modal').style.display !== 'none'), 'الملصق المدمج: حُمِّل عند الفتح والنافذة ظهرت');
  ok(await pg.evaluate(() => !String(setCLQty).includes('_invLazyStub') && !String(generateCombinedLabelPDF).includes('_invLazyStub') && !String(onCLProductChange).includes('_invLazyStub')), 'الملصق المدمج: الأسماء العامّة صارت الفعليّة');
  await pg.evaluate(() => setCLQty(5)); ok(await pg.evaluate(() => document.getElementById('cl-qty').value) === '5', 'setCLQty(5) يضبط الكمّية');
  console.log(`\nنجح ${pass} · فشل ${fails}`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
