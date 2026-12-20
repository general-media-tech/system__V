/* (SH-D22a — مثال مرجعي مُجرَّب) أزرار inventory.html المخفيّة بورقة «المزيد». الأسباب الثلاثة للإخفاء كلّها هون:
   ① الحاوية مسكّرة ⇒ openMoreSheet() ② CSS للموبايل فقط ⇒ شاشة ٣٩٠ (الاختبار بيرجّع الحجم قبل الزرّ التالي)
   ③ زرّ مخفي inline (`style="display:none" data-needs-file=…`) بينكشف بفحص وجود الملفّ ⇒ منكشفه يدوياً بالاختبار (بلا طلب شبكة). بلا كتابة. */
const openMore = async (pg) => {
  await pg.setViewportSize({ width: 390, height: 844 });
  await pg.evaluate(() => { if (typeof openMoreSheet === 'function') openMoreSheet(); document.querySelectorAll('#more-sheet button[data-needs-file]').forEach((b) => { b.style.display = ''; }); });
};
module.exports = { 'inventory.html': { 'طباعة ملصقات': openMore } };
