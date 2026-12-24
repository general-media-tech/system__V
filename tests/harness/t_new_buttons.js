// (س2597 · SH-D07b) الأزرار اللي انضافت بعد b211 بلا اختبار: كلّ زرّ بينكبس عن جد وبيطلع اللي لازم يطلع، بلا أخطاء JS.
// النصّ متل ما هو بفهرس الأزرار (gmt-btnindex.js) ⇐ بينحسب بـtools/btn_coverage.py. كلّهن فتح/عرض — ولا كتابة على القاعدة.
const H = require('./h.js');
let pass = 0, fails = 0; const ok = (c, m) => { if (c) { pass++; console.log('  ✔', m); } else { fails++; console.log('  ✘', m); } };
/* بيكبس الزرّ الظاهر (أو أوّل واحد بالصفحة إذا هو جوّا قائمة مسكّرة) وبيرجّع الكلام الجديد اللي بيّن */
const press = (pg, sel) => pg.evaluate(async sel => {
  const all = [...document.querySelectorAll(sel)]; if (!all.length) return null;
  const b = all.find(x => x.offsetHeight) || all[0], txt = () => new Set(document.body.innerText.split('\n').map(s => s.trim()).filter(Boolean)), a = txt();
  window.__name = (b.textContent + ' ' + (b.title || '') + ' ' + (b.getAttribute('data-hint') || '')).replace(/\s+/g, ' '); b.click();
  let n = []; for (let i = 0; i < 12; i++) { await new Promise(r => setTimeout(r, 200)); n = [...txt()].filter(x => !a.has(x)); if (n.length > 1 && i > 2) break; }
  return { name: window.__name, now: n.join(' | ') };
}, sel);
const PAGES = [
  ['inventory.html', [
    ['click', '📦 كراتين فارغة', '[onclick*="GMTSpareBoxes.open"]', /مخزون الكراتين/],
    ['click', '🧮 مخزون ≠ مستندات', '#sproof-more', /مستند|مطابق|ما في/],
    ['click', '📥 ملف جهاز الجرد', '#st-basket-btn', /استقبال جرد الجهاز/]]],
  ['orders.html', [['click', '💸 حوالات الشركات', '#btn-carrier-remits', /حوالات شركات الشحن/]]],
  ['labels.html', [
    ['click', '📋 مهامّ الطباعة', '#lb-jobs', /الطابعات/],
    ['click', '🏷️ طابعة الملصقات', '#lb-thermal', /اختر منتجات/]]],
  ['pos.html', [
    ['click', 'حالة الاتصال وآخر مرّة تحدّثت الأسعار والكميات — اضغط لتحدّث', '#pos-sync', /متصل/],
    ['click', 'S.P ليرة', '[onclick="posSetCur(\'syp\')"]', /14,000 S\.P/],
    ['click', '$ دولار', '[onclick="posSetCur(\'usd\')"]', /100\.00 \$/],
    ['click', '📥 استقبال سلّة جهاز', '[onclick*="GMTBasketRecv.open({target:\'pos\'})"]', /استقبال جرد الجهاز/],
    ['click', 'زبون طلب شي ما عنّا', '#pos-wanted-link', /شو طلب/],
    ['click', '📋 سجلّ الودائع', '[onclick*="posOpenCustody"]', /الودائع والإعارة/],
    ['click', 'موازنة السنة كلّ شهر لحاله كبسة ⇐ الأشهر والمجموع', '#bs-year-btn', /مجموع \d{4}/],
    ['click', 'عمولتك — ناطرة سحب — كبسة ⇐ فاتورة فاتورة', '[data-comm-ov="wait"]', /ناطرة سحب/],
    ['click', 'عمولة قبضتها — من أصل', '[data-comm-ov="got"]', /عمولتك/]]],
  ['admin_store.html', [['click', 'سجلّ التعديلات', '[onclick*="GMTStoreLog.open"]', /سجلّ تعديل المتجر/]]],
  ['العروض_والتسعير.html', [['click', 'عرض أو باقة جديدة', '#new-off', /اسم الباقة/]]],
  ['سجل_الأجهزة.html', [['click', '🔢 أجهزة بلا أرقام', 'button', /جهاز بالمخزون/, 'أجهزة بلا أرقام']]],
  ['home.html', [['click', 'اكتبها', 'button', /كلمة سرّ/, 'اكتبها']]],
  ['purchase.html', [
    ['click', 'تقرير التجهيز', '[onclick*="prepReport"]', /لا توجد بنود/],
    ['click', 'باركودات ورقة', '[onclick*="printBarcodes()"]', /لا توجد منتجات/],
    ['click', 'ختم التجميع', '[onclick*="sealCompile"]', /احفظ الفاتورة أولاً/]]]
];
(async () => {
  await H.seed();
  const one = async ([page, rows]) => {
    const o = await H.open(page, { init: page === 'pos.html' ? H.STAFF_INIT : H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 3500 }), pg = o.pg, wrote = [];
    pg.on('request', r => { if (/\/rest\/v1\/(products|invoices|gmt_expenses|branch_stock_transfers|orders)\b/.test(r.url()) && !/GET|HEAD|OPTIONS/.test(r.method())) wrote.push(r.method() + ' ' + r.url().split('/v1/')[1].slice(0, 60)); });
    for (const [, name, sel, want, only] of rows) {
      if (only) await pg.evaluate(([s, t]) => { const b = [...document.querySelectorAll(s)].filter(x => x.textContent.includes(t) && x.offsetHeight)[0]; if (b) b.setAttribute('data-nb', '1'); }, [sel, only]);
      const r = await press(pg, only ? '[data-nb]' : sel).catch(e => ({ now: 'ERR ' + e.message }));
      ok(r && want.test(r.now), page + ' ⇐ «' + name.slice(0, 40) + '»' + (r && want.test(r.now) ? '' : ': ' + (r ? r.now.slice(0, 160) : 'الزرّ مو موجود')));
      await pg.evaluate(() => { document.querySelectorAll('[data-nb]').forEach(b => b.removeAttribute('data-nb')); }); await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
    }
    if (page === 'pos.html') {
      const w = () => pg.evaluate(() => document.body.classList.contains('pos-side-on')), a = await w(); await pg.click('#pos-side-pin'); await pg.waitForTimeout(300); const b = await w();
      ok(a !== b, 'pos.html ⇐ «اطوي القائمة» click: القائمة بتنطوي'); await pg.evaluate(() => document.getElementById('pos-side-pin').click()); await pg.waitForTimeout(200); ok(await w() === a, 'وبترجع بنفس الزرّ');
    }
    const bad = o.errs.filter(e => !/favicon|Failed to load resource|net::/.test(e)); ok(!bad.length && !wrote.length, page + ': لا أخطاء ولا كتابة: ' + JSON.stringify(bad.concat(wrote).slice(0, 2)));
    await o.browser.close();
  };
  for (let i = 0; i < PAGES.length; i += 3) await Promise.all(PAGES.slice(i, i + 3).map(one));
  /* لوحة الأخطاء: تلات تبويبات */
  const o = await H.open('central_inspector.html', { init: H.ADMIN_INIT, w: 1366, h: 900, mobile: false, wait: 3000 });
  const tab = async t => { await o.pg.click('.ih-tab:has-text("' + t + '")'); await o.pg.waitForTimeout(500); return o.pg.evaluate(t => { const b = [...document.querySelectorAll('.ih-tab')].find(x => x.textContent.includes(t)); return /\bon\b|active/.test(b.className) || b.getAttribute('aria-selected') === 'true'; }, t); };
  ok(await tab('تشخيص'), 'central_inspector: «تشخيص»'); ok(await tab('فحص شامل'), 'central_inspector: «فحص شامل»'); ok(await tab('سجلّ الروابط'), 'central_inspector: «سجلّ الروابط»');
  await o.browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
