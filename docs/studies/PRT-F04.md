# 📝 دراسة PRT-F04 — الطباعة والملصقات

> الحالة: مراجَعة ✅ — فحص `tools/cc_study_review.py` + مراجعة الجلسة B (B1695)
> البند: اختبارات t_print_every_site t_print_matrix (صورة متأخّرة ٢٫٥ث)
> المصدر: الخطّ٥·م٩ · الحجم: ص · الحالة بالخطّة: ⏳

## ① الطلب حرفياً
- ما في رسالة مالك خاصّة بالبند (مرحلة م٩ من الخطّ٥ = مضادّ لـPRT-F01). الشكوى اللي بيحرسها:
  - «شوف شو المشكله يلي عم بتصير ما عم بيحملوا المنتجات فعم تروح الفاتوره للطباعه وفي بنود ناقصه» (seq 913 · م-A1066)
  - seq 977 (منقول بـ`gmt-core.js:345`): «الصور عم تطوّل كثير أثناء الطباعة وأحياناً ما عم تظهر الفاتورة كاملة بسبب أنّ الصور ما حمّلت»
- الخطّة بتستشهد بـseq 1136 · م-A1275 «… فجمع كل مجموعه تحديثات مع بعضها في مره واحده …» (تجميع النشر — مو عن الاختبار).

## ② الموجود اليوم (ملفّ:سطر)
- `tests/harness/t_print_ready.js` (٤ فحوص): بيفحص `GMTPrintWhenReady` نفسه بإطار مخفي + صورة بطيئة 2.5ث (`ctx.route` على `img/t/catalog/f88a9047-…/07c75432802b.webp`) + صورة مكسورة + lazy — بـ`center.html`.
- `tools/copy_caps.js` + `tests/harness/t_copy_caps.js`: بيعدّ `print()` بس (سقف)، ما بيفحص إنّه بينطر الصور.
- ما في `t_print_every_site.js` ولا `t_print_matrix.js`.
- مواقع الطباعة بعد PRT-F01 (المرجع: دراسة PRT-F01 ②): كلّ `print()` تلقائي لازم يكون جوّا callback لـ`GMTPrintWhenReady` (أو `__gmtPrintReady` المضمّن بالملفّات اللي بتطلع بلا gmt-core) — والاستثناءات: أزرار `onclick="window.print()"` بنوافذ ورق بلا صور (`gmt-labels.js:82` · `gmt-transfer-print.js:233` · `purchase.html:5676/5919` · `inventory.html:16134`) · `gmt-sticker.js:213` (بعد `im.onload`) · `inventory.html:7462` (`window.onload=…print`).

## ③ الفجوة
بلا اختبار ثابت، أيّ موقع طباعة جديد بيرجع لـ`setTimeout(print, 300)` وما حدا بينتبه؛ و`t_print_ready` ما بيفحص المسارات الحقيقية (iframe بـ`srcdoc` · الصفحة نفسها بـ`thumbs:false` · المشاركة).

## ④ حالات المستعمل والحالات الطرفية
- صورة بطيئة 2.5ث · صورة مكسورة · صورة lazy بعيدة · ما في صور أبداً (لازم يطبع فوراً تقريباً) · الصفحة نفسها (الصور ما تتبدّل) · سقف الوقت.
- اختبار ثابت لازم ما يتأثّر بأرقام الأسطر (بيدوّر بالنصّ).

## ⑤ خريطة الأثر
- قراءة فقط لملفّات الطباعة · ما في كود إنتاج بيتغيّر.
- بيعتمد على تنفيذ PRT-F01 (a–e) قبل: `t_print_every_site` بيفشل على الوضع الحالي (وهاد المقصود).

## ⑥ الخطّة بمراحل
1. `PRT-F04a` — `t_print_every_site.js` ثابت (Node بلا متصفّح).
2. `PRT-F04b` — `t_print_matrix.js` بمتصفّح (أنماط الانتظار × أنواع الصور).

## ⑦ مواصفات المراحل (صيغة الحزمة)

### PRT-F04a
- العنوان: بناء صغير — اختبار ثابت `t_print_every_site.js`: كلّ طباعة تلقائية بتنطر الصور
- كلام المالك: «فعم تروح الفاتوره للطباعه وفي بنود ناقصه» (seq 913 · م-A1066)
- الملفّات: tests/harness/t_print_every_site.js
- للقراءة: tools/copy_caps.js · tests/harness/t_copy_caps.js · gmt-core.js · orders.html · pos.html
- الوضع الحالي: (يتنفّذ بعد PRT-F01a…e — قبلها بيفشل عن قصد) ما في اختبار. regex الطباعة المعتمد بـ`tools/copy_caps.js:13`: `/(?:^|[^\w$.])(?:window\.|w\.|win\.|pw\.|wnd\.|frame\.contentWindow\.)?print\s*\(\s*\)/g` (بيفوّت `f.contentWindow.print()` و`fr.contentWindow.print()` و`iframe.contentWindow.print()` و`box.contentWindow.print()` لأنّ قبلها `.`).
- للجلسة: لا
- الحجم: ص
- منجز: ✅ 20261215b196 (الجلسة B) — t_print_every_site (31)
- الخطوات:
  1. أنشئ الملفّ بنمط الاختبارات (`ok(c,m)` · `ALL PASS (n)` / `FAIL f / n` · `process.exit`)، Node بس (`fs`/`path`).
  2. الملفّات المفحوصة: `orders.html · pos.html · inventory.html · purchase.html · admin_pos.html · guarantee.html · labels.html · quote.html · ما_يجب_شراؤه.html · gmt-listtools.js · gmt-share.js · gmt-buyplans.js · gmt-transfer-print.js · gmt-labels.js · gmt-sticker.js`.
  3. لكلّ ملفّ: كلّ تطابق لـ`/\.?print\s*\(\s*\)/g` اللي قبله مباشرة `window` أو `w` أو `win` أو `pw` أو `wnd` أو `contentWindow` (أي regex: `/\b(window|w|win|pw|wnd|contentWindow)\.print\s*\(\s*\)/g`). خود «السياق» = آخر ٤٠٠ حرف قبل التطابق + السطر نفسه.
  4. التطابق **مقبول** إذا السياق فيه واحد من: `GMTPrintWhenReady` · `__gmtPrintReady` · `__pw(` · `onclick="` (زرّ بإيد المستخدم بنفس السطر) · `im.onload` · `window.onload=function(){window.print();}`. غير هيك ⇐ `ok(false, f + ':' + السطر + ' طباعة بلا انتظار الصور')`.
  5. فحص تاني: `ok(!/window\.GMTPrintWhenReady \? GMTPrintWhenReady :/.test(نصّ كلّ ملفّ))` — ولا احتياط ميّت.
  6. فحص تالت: `orders.html` ما فيه `buildOrderSheetHTML(o, true)` ولا `buildResSheetHTML(r, true)`.
  7. اطبع بالآخر عدد المواقع المفحوصة لكلّ ملفّ (`console.log`).
- ممنوع:
  - تعديل أيّ ملفّ غير الاختبار · استثناء ملفّ كامل بلا سبب مكتوب جنبه بتعليق.
- القبول:
  - بعد PRT-F01: `node tests/harness/t_print_every_site.js` ⇐ `ALL PASS`.
  - قبل PRT-F01 (على النسخة الحالية) ⇐ بيفشل ويسمّي على الأقل `gmt-listtools.js` و`ما_يجب_شراؤه.html` و`pos.html` (printThermal).
- المزالق:
  - `GMTPrintWhenReady(fr.contentWindow, function () { … print() })` — الـcallback ممكن يطوّل ⇐ لهيك السياق ٤٠٠ حرف مو سطر واحد.
  - سكربتات مضمّنة جوّا نصوص (`gmt-invoice-tpl.js` · `store.html`) مش بالقائمة عن قصد (ملفّ للزبون بنسخته).

### PRT-F04b
- العنوان: بناء صغير — اختبار `t_print_matrix.js` بمتصفّح: انتظار الصور بكلّ شكل طباعة
- كلام المالك: «الصور عم تطوّل كثير أثناء الطباعة …» (seq 977 · gmt-core.js:345)
- الملفّات: tests/harness/t_print_matrix.js
- للقراءة: tests/harness/t_print_ready.js · tests/harness/h.js · gmt-core.js · gmt-share.js
- الوضع الحالي: (يتنفّذ بعد PRT-F01c — حالة المشاركة) `t_print_ready.js` بيستعمل `H.open('center.html', { init: H.ADMIN_INIT.replace('window.open=()=>null;', ''), w: 1000, mobile: false, wait: 4000 })` و`ctx.route('**/img/t/catalog/f88a9047-1532-41f7-96ee-29dacae1ff3d/07c75432802b.webp', …2500ms…)` (صورة موجودة بالمستودع). `GMTShare.print(html, title)` مصدّر (`gmt-share.js:298`).
- للجلسة: لا
- الحجم: و
- الخطوات:
  1. انسخ هيكل `t_print_ready.js` (نفس `H.seed()` · نفس الصفحة · نفس الـroute البطيء 2500ms).
  2. حالة ① **iframe بـsrcdoc**: إطار مخفي، `fr.srcdoc = '<!doctype html><body><img id="a" src="/img/p/catalog/f88a9047-1532-41f7-96ee-29dacae1ff3d/07c75432802b.jpg"></body>'`؛ بـ`fr.onload` نادِ `GMTPrintWhenReady(fr.contentWindow, cb)` ⇐ `ok(ms >= 2400 && a.complete)`.
  3. حالة ② **الصفحة نفسها بـ`{ thumbs: false }`**: زيد `<img id="pz" src="/img/p/catalog/…/07c75432802b.jpg">` للصفحة ⇐ `GMTPrintWhenReady(window, cb, { thumbs: false })` ⇐ `ok(pz.getAttribute('src')` لسّا `/img/p/…`)` (ما تبدّلت).
  4. حالة ③ **بلا صور**: إطار فيه نصّ بس ⇐ `ok(ms < 1500)`.
  5. حالة ④ **سقف الوقت**: route تاني بيعلّق صورة للأبد (`route` ما بيرد) + `{ timeout: 1500 }` ⇐ `ok(ms >= 1400 && ms < 3000)`.
  6. حالة ⑤ **المشاركة**: قبل النداء ركّب مراقب: `const mo = new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.tagName === 'IFRAME') { const hook = () => { try { n.contentWindow.print = () => { window.__pAt = window.__pAt || Date.now(); }; } catch (_) {} }; hook(); n.addEventListener('load', hook, true); } }))); mo.observe(document.body, { childList: true });` ⇐ `const s = Date.now(); GMTShare.print('<img src="/img/p/catalog/f88a9047-1532-41f7-96ee-29dacae1ff3d/07c75432802b.jpg">', 'x')` ⇐ استنّى ٦ث ⇐ `ok(window.__pAt && window.__pAt - s >= 2400)` ⇐ `mo.disconnect()`.
  7. بكلّ حالة رسالة عربية واضحة فيها الزمن.
- ممنوع:
  - تعديل كود الإنتاج · شبكة حقيقية.
- القبول:
  - بخوادم الاختبار: `node t_print_matrix.js` ⇐ `ALL PASS (5)`.
- المزالق:
  - بالحالة ⑤: `srcdoc` بيبدّل `contentWindow` بعد التحميل ⇐ لهيك `hook()` بينعاد بحدث `load` بالـcapture (بيسبق نداء `print` اللي جاي بعد انتظار الصور). إذا ما انلقط ⇐ الاختبار بيقول «ما انطبع» — افحص الترتيب، لا تحذف الحالة.
  - `GMTShare` بيتحمّل `defer` بـ`center.html`؟ تأكّد `await pg.waitForFunction(() => window.GMTShare && GMTShare.print)`.
  - الصورة البطيئة بعد التحويل لـ`img/t/….webp` — لهيك الـroute على نسخة `img/t` (متل t_print_ready)؛ بالحالة ② (thumbs:false) لازم route تاني على `img/p/…jpg`.
- منجز: ✅ 20261215b209 (الجلسة B — t_print_matrix 5 ALL PASS)

## ⑧ أسئلة للمالك
ما في.

## ⑨ المخاطر
- ما في مال/مخزون/قاعدة — اختبارات بس.
- `t_print_every_site` ممكن يطلع حسّاس لصيغ جديدة (مثلاً `frame.print()`) ⇐ إضافة الاستثناء بسبب مكتوب، مو إطفاء الاختبار.
