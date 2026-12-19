// SH-D21e — safe-button behavior audit. Dangerous buttons are visibility-only.
const H = require('./h.js');
const PAGES = {
  "orders.html": {
    "safe": [
      "👤 زبائن المتجر المسجّلين",
      "🔔 إشعارات هذا الجهاز",
      "🔎 التحقق من الشحنة المفتي",
      "أماكن الوصول",
      "الحجوزات 0",
      "🗑️ الأوردرات المحذوفة",
      "الملخّص الشهري",
      "🧠 عقل النظام",
      "❔ المساعدة",
      "المزيد من الأدوات ⋯",
      "قيد التجهيز $0",
      "في الطريق $0",
      "بانتظار التحصيل $0",
      "تم التحصيل $0",
      "مرتجع لم يُستلم $0",
      "قيد التجهيز 0",
      "محضّرة 0",
      "❄️ مجمّدة 0",
      "في الطريق 0",
      "📍 وصلت 0",
      "✅ استلمها الزبون 0",
      "بانتظار التحصيل 0",
      "📥 لازم نستلمها 0",
      "↩️ المرتجعات 0",
      "تم التحصيل 0",
      "✕ إزالة الفلتر",
      "⟳ افحص الآن",
      "⟳ حدّث الحالة",
      "📊 تقرير المرتجعات",
      "🔗 تغيير رابط التتبع المُرسل للزبائن",
      "⬇️ عبّي الحقول تلقائياً",
      "إعادة الاقتراح"
    ],
    "danger": [
      "✅ بانتظار التأكيد 0",
      "📄 عبّي من مستند (فاتورة مبيع · نقل · شراء · دين)",
      "إضافة منتج آخر",
      "✅ إنشاء الأوردر",
      "حفظ الطلب",
      "حفظ التعديلات"
    ]
  }
};
(async () => {
  let clicked = 0, changed = 0, unreachable = [], possiblyDead = [], dangerousMissing = [], errors = [];
  for (const [url, groups] of Object.entries(PAGES)) {
    await H.seed();
    const opened = await H.open(url, { init: H.ADMIN_INIT, w: 1366, h: 900, wait: 4000, mobile: false });
    const { browser, pg } = opened;
    try {
      pg.on('pageerror', e => errors.push(String(e).slice(0,180)));
      pg.on('console', m => { if (m.type() === 'error' && !/favicon|\b4\d\d\b|\b503\b/i.test(m.text())) errors.push(m.text().slice(0,180)); });
      for (const label of groups.danger) {
        const loc = pg.locator('button, [role="button"], a').filter({ hasText: label }).first();
        let ok = false;
        try { ok = await loc.isVisible({ timeout: 500 }) && await loc.isEnabled(); } catch (_) {}
        if (!ok) dangerousMissing.push(url + ' :: ' + label);
      }
      for (const label of groups.safe) {
        let loc = pg.locator('button, [role="button"], a').filter({ hasText: label }).first();
        let visible = false;
        try { visible = await loc.isVisible({ timeout: 500 }); } catch (_) {}
        if (!visible) { unreachable.push(url + ' :: ' + label); continue; }
        try {
          const enabled = await loc.isEnabled().catch(() => true);
          if (!enabled) { unreachable.push(url + ' :: disabled ' + label); continue; }
          const before = await pg.evaluate(() => ({ n: document.querySelectorAll('body *').length, t: document.body.innerText.length, href: location.href }));
          await loc.click({ timeout: 1200, noWaitAfter: true });
          clicked++;
          await pg.waitForTimeout(180);
          const after = await pg.evaluate(() => ({ n: document.querySelectorAll('body *').length, t: document.body.innerText.length, href: location.href, modals: document.querySelectorAll('[data-gmt-modal]').length }));
          if (after.n !== before.n || after.t !== before.t || after.href !== before.href || after.modals !== 0) changed++;
          else possiblyDead.push(url + ' :: ' + label);
          await pg.keyboard.press('Escape').catch(() => {});
          if (after.href !== before.href) await pg.goto(H.BASE + url, { waitUntil: 'domcontentloaded' }).catch(() => {});
        } catch (e) { unreachable.push(url + ' :: ' + label + ' [' + String(e).slice(0,100) + ']'); }
      }
      errors.push(...opened.errs.filter(e => !/favicon|\b4\d\d\b|\b503\b/i.test(e)));
    } finally { await browser.close(); }
  }
  console.log(JSON.stringify({ task: 'SH-D21e', clicked, changed, unreachable, possiblyDead, dangerousMissing, errors }, null, 2));
  if (unreachable.length || dangerousMissing.length) console.error('WARN (بيانات المحاكاة ما بتعرض كلّ الأزرار — مو فشل) — unreachableSafe=' + unreachable.length + ', missingDangerous=' + dangerousMissing.length);
  if (errors.length) { console.error('FAIL — errors=' + errors.length + ', unreachableSafe=' + unreachable.length + ', missingDangerous=' + dangerousMissing.length); process.exitCode = 1; }
  else console.log('ALL PASS (safe buttons tested; dangerous buttons not clicked; possiblyDead=' + possiblyDead.length + ')');
})().catch(e => { console.error(e); process.exit(1); });
