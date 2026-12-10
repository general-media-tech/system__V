# 📝 دراسة PRT-F01 — الطباعة والملصقات

> الحالة: مراجَعة ✅ — فحص `tools/cc_study_review.py` + مراجعة الجلسة B (B1695)
> البند: GMTPrintWhenReady بالمواقع الـ٨ الناقصة + توحيد نسخة gmt-transfer-print + إزالة ~١٧ fallback
> المصدر: الخطّ٥·م١ · A977 · A913 · الحجم: و · الحالة بالخطّة: ⏳

## ① الطلب حرفياً
- «شوف شو المشكله يلي عم بتصير ما عم بيحملوا المنتجات فعم تروح الفاتوره للطباعه وفي بنود ناقصه» (seq 913 · م-A1066 · ٢١ ت٢)
- seq 977 (منقول حرفياً بتعليق `gmt-core.js:345`): «الصور عم تطوّل كثير أثناء الطباعة وأحياناً ما عم تظهر الفاتورة كاملة بسبب أنّ الصور ما حمّلت — الفواتير الجماعية · فواتير الشراء · فواتير النقل»
- (الخطّة بتستشهد كمان بـseq 1136 · م-A1275 «اذا النشر بياخذ منك توكينز … فجمع كل مجموعه تحديثات مع بعضها في مره واحده خلال اربع ساعات» — هاد عن تجميع النشر، مو عن الطباعة ⇐ بيعني: كلّ مراحل هالبند بنشر واحد.)

## ② الموجود اليوم (ملفّ:سطر)
- المكوّن: `window.GMTPrintWhenReady(win, cb, opts)` بـ`gmt-core.js:348` — بيحوّل `img/p/…` لـ`img/t/….webp` (و`opts.thumbs === false` بيلغيها)، بيلغي `loading=lazy`، بينطر كلّ الصور (وبالإطارات الداخلية) و`document.fonts.ready`، شريط «⏳ تحميل الصور قبل الطباعة… N / M» مخفي بالطباعة، سقف `opts.timeout || 15000`. اختباره: `tests/harness/t_print_ready.js` (صورة بطيئة 2.5ث).
- **fallback ميّت ×٩** (الصفحات كلّها بتحمّل `gmt-core.js` قبل) — النصّ `(window.GMTPrintWhenReady ? GMTPrintWhenReady : function (w, cb) { setTimeout(cb, 1200); })`:
  - `orders.html:11868` · `orders.html:12051` · `orders.html:12088`
  - `pos.html:4330` · `pos.html:4387` · `pos.html:4499` · `pos.html:4509`
  - `inventory.html:10061` · `purchase.html:4684`
- **مواقع بتطبع بمهلة ثابتة بلا انتظار صور** (الـ«٨ الناقصة» وغيرها):
  - `gmt-listtools.js:58-62` `print(t)` ⇐ `setTimeout(…,250)`.
  - `gmt-share.js:76-98` `printSheet(html,title)` ⇐ `fr.onload` ثمّ `setTimeout(…,260)` · حارس `setTimeout(finish, 9000)` (:96) بيشيل الإطار بعد 1200ms من `finish`.
  - `gmt-buyplans.js:718-736` `printPlan` ⇐ `Promise.race` صور/6ث (انتظار يدوي منسوخ).
  - `ما_يجب_شراؤه.html:482-503` `printDoc` ⇐ `setTimeout(go, 700)`.
  - `quote.html:186` زرّ `q-print` ⇐ `f.contentWindow.print()` فوراً (الإطار `pv` فيه صور QR من خدمة خارجية ممكن لسّا عم تحمّل).
  - `guarantee.html:539` `onclick="window.print()"` (الصفحة نفسها).
  - `labels.html:246` `printNow()` ⇐ بينطر `_qrReady` بس، مو صور الصفحة.
  - `pos.html:6385-6394` `printThermal()` ⇐ `setTimeout(…,400)` · `pos.html:10268-10280` (تقرير إقفال الصندوق) ⇐ `setTimeout(…,800)`.
  - `orders.html:9306` + `orders.html:9391` `printReservation` ⇐ `printHTMLDoc(buildResSheetHTML(r, true))` و`printHTMLDoc` (≈9269) بيحطّ `srcdoc` بس — الطباعة جاية من سكربت مضمّن بـ`buildOrderSheetHTML` (`orders.html:11746`: `load` + 320ms).
- **🐞 طباعة مزدوجة:** `window.printOrder` (`orders.html:12069-12089`) بيبني `buildOrderSheetHTML(o, true)` (فيه طباعة تلقائية بعد load+320ms) **و** بينادي `GMTPrintWhenReady(…print)` ⇐ نافذتين طباعة/طباعة قبل الصور.
- **نسخة transfer-print:** `gmt-transfer-print.js:241-270` سكربت مضمّن بنافذة `printWin` فيه نسخة يدوية `__gmtPrintReady` (:263، سقف 12ث، بلا تحويل للمصغّرات ولا إلغاء lazy). نفس النسخة منسوخة بـ`admin_pos.html:7103` · `inventory.html:16145` · `gmt-invoice-tpl.js:151` و`:189` · `store.html:2003`.
- مواقع ما بدها شي: `gmt-labels.js:82` (ورقة SVG بلا صور · زرّ بإيد المستخدم) · `gmt-sticker.js:213` (بينطر `im.onload` لصورة الملصق نفسها) · `gmt-invoice-tpl.js` و`store.html` (الملفّ بيطلع للزبون بلا `gmt-core` ⇐ النسخة المضمّنة لازمة).

## ③ الفجوة
1. ٩ fallback ميّتة بتخبّي إنّ المكوّن هو المصدر الوحيد.
2. ١٠ مواقع بتطبع بمهلة ثابتة ⇐ نفس شكوى seq 913/977 (بنود ناقصة/صور فاضية).
3. طباعة مزدوجة بـ`printOrder` + الحجز بيعتمد على سكربت مضمّن بمهلة 320ms.
4. فاتورة النقل (اللي ذكرها المالك بالاسم) لسّا بنسخة يدوية أضعف (بلا مصغّرات ⇐ أبطأ).
5. ملاحظة للجلسة (خارج البند): زرّ «🖨️ طباعة» بـ`inventory.html:3826` (`barcode-sheet-modal`) بيكتب بنافذة جديدة وبيطبع `window.frames[…]` من الصفحة نفسها — شكله غلط، بدّه فحص إذا النافذة لسّا مستعملة.

## ④ حالات المستعمل والحالات الطرفية
- موظّف بالفرع عالموبايل (نت بطيء) ⇐ الصور بتتأخّر ⇐ لازم الشريط «⏳» يبيّن وما يطبع قبل.
- صورة مكسورة/محذوفة ⇐ `error` بيحسبها خالصة ⇐ ما بيعلق؛ وبلا نسخة `img/t` ⇐ بيرجع للأصل.
- بلا نت أبداً ⇐ السقف 15ث وبعدين بيطبع (مو تعليق).
- منع النوافذ المنبثقة ⇐ ما بيتغيّر شي (النافذة بتنفتح قبل أيّ انتظار كما هي).
- طباعة الصفحة نفسها (guarantee/labels) ⇐ لازم `{ thumbs: false }` حتى ما تتبدّل صور الصفحة الظاهرة لمصغّرات.
- `gmt-share.js` محمّل بصفحات بلا `gmt-core.js` (`full_docs.html` · `hiring.html` · `خريطة_الطريق.html` · `دراسة_كيبورد_المبيعات.html` · `شو_الجديد.html`) ⇐ لازم تحقّق `typeof`.

## ⑤ خريطة الأثر
- `GMTPrintWhenReady` (قراءة فقط — ما بيتعدّل): مستعمل بـorders · pos · inventory · purchase وبيصير كمان بـgmt-listtools · gmt-share · gmt-buyplans · ما_يجب_شراؤه · quote · guarantee · labels · gmt-transfer-print (عبر `window.opener`).
- `buildOrderSheetHTML(o, withPrint)` قرّاؤها: `orders.html:6495 · 6745 · 9256 · 9313 · 9486 · 11826 · 11891 · 11957 · 12073` — كلّهم `false` إلّا 12073 و9313 (عبر `buildResSheetHTML`) ⇐ بعد التعديل ولا واحد بيحتاج `true`.
- `tools/copy_caps.js` بيعدّ `print()` (سقف بـ`tests/harness/copy_caps.json`) ⇐ أيّ مرحلة لازم ما تزيد العدد (كلّ `print()` بينشال مقابل كلّ واحد بينضاف).
- `t_print_ready.js` · `t_trf_labels_sheet.js` · `t_labels_qr.js` · `t_copy_caps.js` · `syntax.js` بيحرسوا.

## ⑥ الخطّة بمراحل
1. `PRT-F01a` — orders.html: شيل ٣ fallback + صلّح الطباعة المزدوجة + الحجز ينطر الصور.
2. `PRT-F01b` — pos.html · inventory.html · purchase.html: شيل ٦ fallback + `printThermal` وتقرير الإقفال ينطروا.
3. `PRT-F01c` — المكوّنات المشتركة: gmt-listtools · gmt-share · gmt-buyplans · ما_يجب_شراؤه.
4. `PRT-F01d` — الصفحات اللي بتطبع حالها: guarantee · labels · quote.
5. `PRT-F01e` — توحيد gmt-transfer-print مع المكوّن عبر `window.opener`.

## ⑦ مواصفات المراحل (صيغة الحزمة)

### PRT-F01a
- العنوان: إصلاح — الأوردرات: طباعة وحدة بعد تحميل الصور (شيل الاحتياط الميّت + الطباعة المزدوجة + الحجز)
- كلام المالك: «ما عم بيحملوا المنتجات فعم تروح الفاتوره للطباعه وفي بنود ناقصه» (seq 913 · م-A1066)
- الملفّات: orders.html
- للقراءة: gmt-core.js · tests/harness/t_print_ready.js · tools/copy_caps.js
- الوضع الحالي: `GMTPrintWhenReady` معرّف بـ`gmt-core.js:348` و`orders.html` بيحمّل `gmt-core.js` (سطر ≈132) قبل أيّ سكربت. ٣ نسخ من `(window.GMTPrintWhenReady ? GMTPrintWhenReady : function (w, cb) { setTimeout(cb, 1200); })` بـ≈11868 (الفواتير الجماعية) · ≈12051 · ≈12088 (`window.printOrder`). `window.printOrder` (≈12069) بينادي `buildOrderSheetHTML(o, true)` ⇐ السكربت المضمّن (≈11746: `(withPrint ? 'window.addEventListener("load",function(){setTimeout(function(){window.print();},320);});' : '')`) بيطبع مرّة، و`GMTPrintWhenReady` بيطبع مرّة تانية. `printReservation` (≈9391) بينادي `printHTMLDoc(buildResSheetHTML(r, true))`؛ `printHTMLDoc(html)` (≈9269) بيعمل iframe و`fr.srcdoc = html` وبيشيله بعد 60ث — بلا انتظار.
- للجلسة: لا
- الحجم: ص
- الخطوات:
  1. بالأسطر الـ٣ (≈11868 · ≈12051 · ≈12088) بدّل النصّ `(window.GMTPrintWhenReady ? GMTPrintWhenReady : function (w, cb) { setTimeout(cb, 1200); })` بـ`GMTPrintWhenReady` حرفياً، وخلّي الوسائط `(…)(w, …)` متل ما هي. علّم كلّ سطر `/* (PRT-F01) */`.
  2. بـ`window.printOrder` (≈12073): `buildOrderSheetHTML(o, true)` ⇐ `buildOrderSheetHTML(o, false)`.
  3. بـ`printReservation` (≈9391): `buildResSheetHTML(r, true)` ⇐ `buildResSheetHTML(r, false)`.
  4. بـ`printHTMLDoc(html)`: قبل `fr.srcdoc = html;` زيد:
     `fr.onload = function () { fr.onload = null; GMTPrintWhenReady(fr.contentWindow, function () { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (_) {} }); };   /* (PRT-F01) */`
  5. بـ`buildOrderSheetHTML` (≈11746) احذف السطر كلّه `(withPrint ? 'window.addEventListener("load",function(){setTimeout(function(){window.print();},320);});' : '') +` (ما عاد حدا بيمرّر `true`). خلّي اسم الوسيط `withPrint` بتوقيع الدالّة متل ما هو (ما تغيّر التوقيع).
- ممنوع:
  - تعديل `gmt-core.js` أو `GMTPrintWhenReady`.
  - تغيير شكل الفاتورة/CSS/النصوص.
  - زيادة عدد `print()` بالملفّ: الخطوة ٤ بتزيد واحد والخطوة ٥ بتشيل واحد (الصافي صفر).
- القبول:
  - `grep -c "window.GMTPrintWhenReady ? GMTPrintWhenReady" orders.html` = 0.
  - `grep -n "buildOrderSheetHTML(o, true)\|buildResSheetHTML(r, true)" orders.html` ⇐ ولا نتيجة.
  - طباعة أوردر واحد ⇐ نافذة طباعة **وحدة** بعد ما تبيّن الصور؛ طباعة حجز ⇐ بتطلع بعد الصور (مع شريط «⏳ تحميل الصور…» إذا بطيئة).
  - `node tests/harness/syntax.js` نظيف · `node tests/harness/t_copy_caps.js` بينجح · `t_print_ready.js` بينجح.
- المزالق:
  - `printHTMLDoc` بيستعمل `srcdoc` ⇐ لازم `onload` قبل تعيين `srcdoc` (مو بعده) وإلّا بيفوت الحدث.
  - `buildOrderSheetHTML` بتنستعمل للمشاركة كصورة (`GMTShare.sheet` · `GMTRender.toCanvas`) — حذف سطر الطباعة المضمّنة ما بيأثّر عليهم لأنّهم كانوا `false`.
  - ملفّ ضخم — عدّل الأسطر المذكورة بس، لا إعادة تنسيق.

### PRT-F01b
- العنوان: إصلاح — نقطة البيع والجرد والمشتريات: المكوّن مباشرة + الفاتورة الحرارية وتقرير الإقفال ينطروا الصور
- كلام المالك: «الصور عم تطوّل كثير أثناء الطباعة وأحياناً ما عم تظهر الفاتورة كاملة» (seq 977 · منقول بـgmt-core.js:345)
- الملفّات: pos.html · inventory.html · purchase.html
- للقراءة: gmt-core.js · tests/harness/t_print_ready.js
- الوضع الحالي: نفس نصّ الاحتياط الميّت بـ`pos.html` ≈4330 · ≈4387 · ≈4499 · ≈4509 · `inventory.html` ≈10061 · `purchase.html` ≈4684 (كلّ الصفحات بتحمّل `gmt-core.js` قبل). `printThermal()` بـ`pos.html` ≈6385: `w.document.close(); w.focus(); setTimeout(()=>{ w.print(); w.close(); }, 400);`. تقرير الإقفال بـ`pos.html` ≈10279-10280: `win.document.write(html); win.document.close(); setTimeout(() => { try { win.focus(); win.print(); } catch(e){} }, 800);`.
- للجلسة: لا
- الحجم: ص
- الخطوات:
  1. بالأسطر الـ٦ بدّل `(window.GMTPrintWhenReady ? GMTPrintWhenReady : function (w, cb) { setTimeout(cb, 1200); })` بـ`GMTPrintWhenReady` حرفياً · علّم `/* (PRT-F01) */`.
  2. `printThermal()`: بدّل `w.focus();\n  setTimeout(()=>{ w.print(); w.close(); }, 400);` بـ`GMTPrintWhenReady(w, () => { try { w.focus(); w.print(); w.close(); } catch (_) {} });   /* (PRT-F01) */`. خلّي سطري `if (!w) { window.print(); return; }` متل ما هنّي.
  3. تقرير الإقفال (≈10280): بدّل `setTimeout(() => { try { win.focus(); win.print(); } catch(e){} }, 800);` بـ`GMTPrintWhenReady(win, () => { try { win.focus(); win.print(); } catch(e){} });   /* (PRT-F01) */`.
- ممنوع:
  - لمس الحسابات/الأرقام بتقرير الإقفال (عرض بس).
  - تغيير نصّ HTML المطبوع.
  - أيّ `print()` جديد زيادة.
- القبول:
  - `grep -c "window.GMTPrintWhenReady ? GMTPrintWhenReady" pos.html inventory.html purchase.html` = 0 لكلّ ملفّ.
  - فاتورة حرارية بنقطة البيع بتنطبع وبتنسكّر النافذة بعدها متل قبل.
  - `syntax.js` · `t_copy_caps.js` · `t_print_ready.js` بينجحوا.
- المزالق:
  - `w.close()` لازم يضلّ **جوّا** نفس الدالّة بعد `print()` — إذا انحطّ برّا بتنسكّر النافذة قبل الطباعة.
  - السطور ≈ تقريبية (الملفّات كبيرة) — دوّر بالنصّ الحرفي.

### PRT-F01c
- العنوان: تعديل — المكوّنات المشتركة بتطبع بعد الصور (قوائم · مشاركة · خطط الشراء · «ما يجب شراؤه»)
- كلام المالك: «فعم تروح الفاتوره للطباعه وفي بنود ناقصه» (seq 913 · م-A1066)
- الملفّات: gmt-listtools.js · gmt-share.js · gmt-buyplans.js · ما_يجب_شراؤه.html
- للقراءة: gmt-core.js · tests/harness/t_print_ready.js
- الوضع الحالي: `gmt-listtools.js` `print(t)` (≈58-62): `setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (_) {} setTimeout(function () { f.remove(); }, 4000); }, 250);` — الملفّ بيتحمّل من `gmt-core.js:5393` ⇐ المكوّن دايماً موجود. `gmt-share.js` `printSheet` (≈76-98): بـ`fr.onload` `setTimeout(function () { try { w.focus(); w.print(); } catch (e) {} finish(); }, 260);` + حارس `setTimeout(finish, 9000)` و`finish` بيشيل الإطار بعد 1200ms — وgmt-share محمّل كمان بصفحات **بلا** gmt-core. `gmt-buyplans.js` `printPlan` (≈732-735): `var imgs = …; await Promise.race([… , 6000]); try { f.contentWindow.focus(); f.contentWindow.print(); } catch (_) {} setTimeout(function () { f.remove(); }, 60000);`. `ما_يجب_شراؤه.html` `printDoc` (≈502-503): `var go = function () {…print…}; setTimeout(go, 700);`.
- للجلسة: لا
- الحجم: ص
- الخطوات:
  1. `gmt-listtools.js`: بدّل `setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (_) {} setTimeout(function () { f.remove(); }, 4000); }, 250);` بـ`window.GMTPrintWhenReady(f.contentWindow, function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (_) {} setTimeout(function () { f.remove(); }, 4000); });   /* (PRT-F01) */`.
  2. `gmt-share.js` جوّا `fr.onload`: بدّل `setTimeout(function () { try { w.focus(); w.print(); } catch (e) {} finish(); }, 260);` بـ:
     `var go = function () { try { w.focus(); w.print(); } catch (e) {} finish(); };   /* (PRT-F01) */`
     `if (typeof global.GMTPrintWhenReady === 'function') global.GMTPrintWhenReady(w, go, { timeout: 7000 }); else setTimeout(go, 260);`
  3. `gmt-buyplans.js` `printPlan`: احذف سطري `var imgs = …` و`await Promise.race(…)` وبدّل سطر الطباعة بـ`g.GMTPrintWhenReady(f.contentWindow, function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (_) {} setTimeout(function () { f.remove(); }, 60000); });   /* (PRT-F01) */` (`g` = الكائن العامّ بالملفّ، نفس اللي بيكتب `g.GMTBuyPlans`).
  4. `ما_يجب_شراؤه.html` `printDoc`: بدّل `setTimeout(go, 700);` بـ`GMTPrintWhenReady(f.contentWindow, go);   /* (PRT-F01) */`.
- ممنوع:
  - تغيير HTML المطبوع أو أسماء الدوال المصدّرة (`GMTShare.print` · `GMTListTools.printHtml` · `GMTBuyPlans.*`).
  - حذف حارس `setTimeout(finish, 9000)` بـgmt-share.
- القبول:
  - طباعة قائمة (زرّ 🖨️ من أدوات القوائم) وخطّة شراء فيها صور ⇐ الصور ظاهرة بالمعاينة.
  - `full_docs.html` (بلا gmt-core) ⇐ زرّ الطباعة لسّا بيشتغل بلا خطأ بالـconsole.
  - `syntax.js` · `t_copy_caps.js` بينجحوا (عدد `print()` ما تغيّر).
- المزالق:
  - بـgmt-share لازم `timeout: 7000` < حارس 9000 — وإلّا الحارس بيشيل الإطار (بعد 10.2ث) قبل ما يطبع.
  - `printPlan` دالّة `async` — بعد حذف `await` ما في مشكلة، بس لا تحذف كلمة `async`.

### PRT-F01d
- العنوان: تعديل — الصفحات اللي بتطبع حالها (شهادة الكفالة · الملصقات · عرض السعر) بتنطر الصور
- كلام المالك: «ما عم بيحملوا المنتجات فعم تروح الفاتوره للطباعه وفي بنود ناقصه» (seq 913 · م-A1066)
- الملفّات: guarantee.html · labels.html · quote.html
- للقراءة: gmt-core.js · tests/harness/t_labels_qr.js
- الوضع الحالي: الثلاث صفحات بتحمّل `gmt-core.js`. `guarantee.html` ≈539: `<button onclick="window.print()" …>… تحميل الشهادة (PDF)</button>`. `labels.html` `printNow()` ≈246: `Promise.resolve(window._qrReady).then(() => window.print());` (نمط «thin» بيروح لـ`GMTLabels.openSheet` قبله وما بيتأثّر). `quote.html` ≈186: `if (e.target.id === 'q-print') { var f = $('pv'); try { f.contentWindow.focus(); f.contentWindow.print(); } catch (_) { …window.open… autoPrint … } }`.
- للجلسة: لا
- الحجم: ص
- الخطوات:
  1. `guarantee.html`: `onclick="window.print()"` ⇐ `onclick="GMTPrintWhenReady(window, function () { window.print(); }, { thumbs: false })"` وزيد قبل الزرّ `<!-- (PRT-F01) -->`. لا تغيّر نصّ الزرّ ولا الـclass.
  2. `labels.html` `printNow()`: `Promise.resolve(window._qrReady).then(() => window.print());` ⇐ `Promise.resolve(window._qrReady).then(() => GMTPrintWhenReady(window, () => window.print(), { thumbs: false }));   /* (PRT-F01) */`.
  3. `quote.html` زرّ `q-print`: جوّا `try { … }` بدّل `f.contentWindow.focus(); f.contentWindow.print();` بـ`GMTPrintWhenReady(f.contentWindow, function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (_) {} });   /* (PRT-F01) */`. خلّي فرع `catch` (النافذة الاحتياطية) متل ما هو.
- ممنوع:
  - `thumbs` بالصفحات نفسها — لازم `{ thumbs: false }` (وإلّا صور الصفحة الظاهرة بتتبدّل لمصغّرات).
  - تغيير نمط «thin» أو `GMTLabels.openSheet`.
- القبول:
  - شهادة كفالة بصورة منتج بطيئة ⇐ شريط «⏳ تحميل الصور…» ثمّ الطباعة؛ وصور الصفحة بعد الطباعة نفس الروابط الأصلية (`img/p/…`).
  - `labels.html` بمقاس «3 بالصف» + QR ⇐ الملصقات فيها QR بالمعاينة.
  - عرض سعر ⇐ «🖨️» بتطبع ورقة فيها رموز QR ظاهرة.
  - `syntax.js` · `t_labels_qr.js` · `t_copy_caps.js` بينجحوا.
- المزالق:
  - بالصفحة نفسها الشريط «⏳» بيبيّن فوق الصفحة لثواني — طبيعي ومخفي بالطباعة.
  - الكلام بالـHTML (`onclick`) بعلامات تنصيص مزدوجة ⇐ استعمل `function () {…}` بلا `'` داخلية متضاربة.

### PRT-F01e
- العنوان: تعديل — فاتورة النقل المطبوعة بتستعمل نفس المكوّن (عبر النافذة الأمّ) بدل نسختها اليدوية
- كلام المالك: «… فواتير النقل» (seq 977) · «فعم تروح الفاتوره للطباعه وفي بنود ناقصه» (seq 913 · م-A1066)
- الملفّات: gmt-transfer-print.js
- للقراءة: gmt-core.js · inventory.html · admin_pos.html · tests/harness/t_print_ready.js
- الوضع الحالي: `GMTTransferPrint.print(t, o)` (≈20) بيفتح `printWin = window.open('', '_blank', …)` وبيكتب فيه HTML بآخره سكربت (≈241-270): `draw()` بترسم الباركودات بـ`JsBarcode` وبعدين `if (!window.__noAutoPrint) __gmtPrintReady(function(){ window.print(); });` (≈261)؛ `__gmtPrintReady` نسخة يدوية (≈263) بلا مصغّرات ولا إلغاء lazy وسقف 12ث. النافذة مفتوحة بـ`window.open` بلا `noopener` ⇐ `window.opener` = الجرد/أدمن نقاط البيع، واللتنين بيحمّلوا `gmt-core.js`.
- للجلسة: لا
- الحجم: ص
- الخطوات:
  1. جوّا `draw()` بدّل السطر `if (!window.__noAutoPrint) __gmtPrintReady(function(){ window.print(); });` بـ:
     `var __pw = null; try { __pw = window.opener && window.opener.GMTPrintWhenReady; } catch (e) {}   /* (PRT-F01) نفس مكوّن النظام: مصغّرات + بلا lazy + شريط */`
     `if (!window.__noAutoPrint) { if (__pw) __pw(window, function(){ window.print(); }); else __gmtPrintReady(function(){ window.print(); }); }`
  2. خلّي دالّة `__gmtPrintReady` المضمّنة متل ما هي (احتياط لمّا النافذة الأمّ تنسكّر).
  3. انتبه إنّ السكربت جوّا template string بـJS ⇐ `<\/script>` محفوظة وما في `${` جديد.
- ممنوع:
  - تغيير ترتيب فتح النافذة (لازم تضلّ أوّل شي قبل أيّ `await`).
  - تعديل `inventory.html:16145` أو `admin_pos.html:7103` أو `gmt-invoice-tpl.js` أو `store.html` (نسخهم لازمة: ملفّ للزبون أو احتياط).
  - إضافة `print()` جديد (السطر الجديد فيه `window.print()` مرّتين بدل مرّة ⇐ **لاحظ**: هيك العدد بيزيد ١ — لتجنّبه اكتب `var __go = function(){ window.print(); };` مرّة وحدة ومرّره للاتنين: `if (__pw) __pw(window, __go); else __gmtPrintReady(__go);`).
- القبول:
  - فاتورة نقل فيها صور ⇐ الصور بروابط `img/t/….webp` بالنافذة المطبوعة (أو الأصل إذا ما في مصغّرة) وشريط «⏳» لمّا بطيئة.
  - لمّا تسكّر الصفحة الأمّ قبل ما تخلص ⇐ لسّا بتطبع (الاحتياط).
  - `syntax.js` · `t_copy_caps.js` · `t_trf_labels_sheet.js` بينجحوا.
- المزالق:
  - الوصول لـ`window.opener` ممكن يرمي استثناء ⇐ لازم `try`.
  - `GMTPrintWhenReady` بيشتغل من سياق الأمّ على وثيقة الابن — هاد نفس اللي بيصير بـ`pos.html` (`win` من `window.open`) ⇐ مجرّب.

## ⑧ أسئلة للمالك
ما في.

## ⑨ المخاطر
- مال/مخزون/قاعدة: ولا شي — عرض وطباعة بس.
- صفحات ضخمة (orders/pos/inventory): خطر تعارض دمج مع شغل الجلسات ⇐ تعديلات سطرية بس مع علامة `(PRT-F01)`.
- `t_copy_caps` بيفشل إذا زاد عدد `print()` ⇐ كلّ مرحلة مكتوب فيها كيف الصافي يضلّ صفر.
- بيانات قديمة: ما في.
