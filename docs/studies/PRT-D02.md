# 📝 دراسة PRT-D02 — الطباعة والملصقات

> الحالة: مراجَعة ✅ — فحص `tools/cc_study_review.py` + مراجعة الجلسة B (B1695)
> البند: طباعة الباركود «بصور المنتج» و«العدسة فيها»
> المصدر: 1041-٦ · الحجم: ص · الحالة بالخطّة: ⏳

## ① الطلب حرفياً
- «… اذا طباعه الباركود ايضا بحسن بصور المنتج يعني لازم احسن استخدم العدسه فيها» (seq 1041 · م-B1192 · ٢٤ ت٢ — آخر جملة من رسالة طويلة عن الأوردرات)
- «هون ممكن ابحث باسم اوبباركود او بالعدسة واحدد المنتج وعدد الباركودات» (seq 1131 · م-A1270 · على صورة نافذة «طباعة باركود» بنقطة البيع)
- «هون ممكن ابحث باسم اوبباركود او بالعدسة واحدد المنتج وعدد الباركودات / هون في شيء غلط بس ما بعرفه وقت المسح بالكاميرا … / موضوع البحث بالصوره ايضا لازم يكون في الجرد لازم يكون في كل مكان» (seq 1036 · م-B1187)

## ② الموجود اليوم (ملفّ:سطر)
- ✅ **نقطة البيع — نافذة «🔲 طباعة باركود»**: زرّ العدسة `#bc-lens-btn` (`pos.html:5326`) ⇐ `bcOpenLens()` (`pos.html:5363`) ⇐ `GMTLens.open({ products, branchKey, learn: _scLensLearn, onPick: … bcPickProduct(p) })` ⇐ المنتج بيتحدّد بعدده الافتراضي (مخزون الفرع أو ١) وبيتركّز خانة العدد (`bcPickProduct` :5369). اختبار `tests/harness/t_pos_bc_modal.js:42-45`. (TASK-A0590 · منشور).
- ❌ **صفحة «🏷️ طابعة الملصقات» `labels.html`** (المفتوحة من الجرد): بحث `#q` (سطر 115) بالاسم/الباركود بس، جدول بمربّعات اختيار + عدد (`renderTable` :215 · `toggle` :230 · `setQty` :231)، مصغّرة صورة بجنب الاسم (`thumb` :170) — **ما في عدسة**، وما بتحمّل `gmt-scan.js`/`gmt-lens.js` (السكربتات :14-17 · :67-101).
- نمط جاهز للنسخ بصفحة قراءة فقط: `المنتجات.html:149` — `GMTLens.open({ products: function () { return all; }, onPick: function (p) { … } })` بلا `learn` (ما بيكتب للقاعدة)، مع `<script src="gmt-scan.js?v=20261208a81" defer>` و`<script src="gmt-lens.js?v=20261208a81" defer>` (سطر 13-14).
- «بصور المنتج» على **الملصق المطبوع** نفسه: ما في بأيّ مقاس (`labels.html` `render` · `gmt-labels.js` الورقة الموحّدة · Phomemo) ⇐ غامض ⇐ ⑧ س١.

## ③ الفجوة
1. العدسة ناقصة بـ`labels.html` (صفحة الطباعة الجماعية) — الجرد ونقطة البيع فيهم.
2. معنى «بصور المنتج»: البحث بالصورة (= العدسة — هاد اللي بتقوله الجملة نفسها «يعني لازم احسن استخدم العدسه») أو صورة مطبوعة على الملصق ⇐ سؤال.

## ④ حالات المستعمل والحالات الطرفية
- موظّف عالموبايل 390 بصفحة الملصقات: الزرّ لازم يبيّن جنب البحث بلا تمرير أفقي (`.row` فيه `flex-wrap:wrap`).
- العدسة ما انحمّلت لسّا (`defer`) ⇐ رسالة «العدسة لسّا عم تتحمّل — جرّب بعد ثانية».
- منتج مختار من قبل ⇐ ما بيتغيّر عدده (بيضلّ `sel[id]`).
- منتج بلا باركود ⇐ بيتحدّد عادي (الورقة بتكتب «بلا باركود»/التحذير الموجود `#warn`).
- لابتوب بلا كاميرا ⇐ العدسة نفسها بتعرض «ارفع صورة» (سلوك `GMTLens`).

## ⑤ خريطة الأثر
- `labels.html` بس: المتغيّرات `products` · `sel` · الدوال `renderTable` · `render` · `toggle`.
- `GMTLens` (قراءة فقط) — بلا `learn` ⇐ ما في كتابة `alt_names`.
- `tests/harness/btn_snapshot.json` (P27) بيلقط الزرّ الجديد — المنفّذ ما بيعدّله (الجلسة بتحدّث اللقطة إذا لزم).

## ⑥ الخطّة بمراحل
1. `PRT-D02a` — زرّ «📷 عدسة» بـ`labels.html` + اختبار.
2. `PRT-D02b` — صورة المنتج على الملصق — ناطر قرار المالك ⑧ س١.

## ⑦ مواصفات المراحل (صيغة الحزمة)

### PRT-D02a
- العنوان: بناء صغير — العدسة بصفحة «طابعة الملصقات»: صوّر المنتج ⇐ يتحدّد ⇐ حدّد عدد الملصقات
- كلام المالك: «هون ممكن ابحث باسم اوبباركود او بالعدسة واحدد المنتج وعدد الباركودات» (seq 1131 · م-A1270) · «يعني لازم احسن استخدم العدسه فيها» (seq 1041 · م-B1192)
- الملفّات: labels.html · tests/harness/t_labels_lens.js
- للقراءة: المنتجات.html · pos.html · gmt-lens.js · tests/harness/t_pos_bc_modal.js
- الوضع الحالي: `labels.html` السطر 115-118: `<input type="search" id="q" placeholder="ابحث بالاسم أو الباركود…">` ثمّ زرّين `class="btn-g"` («تحديد كل الظاهر» · «مسح التحديد») ثمّ `<span class="muted" id="stat">`. ما في `gmt-scan.js`/`gmt-lens.js`. الحالة: `let products = [], sel = {};` (:166) · `renderTable()` (:215) بيرسم `#tb` وكلّ سطر فيه `<input class="qty" … onchange="setQty('${p.id}',this.value)">` · `render()` بيرسم الورقة.
- للجلسة: لا
- الحجم: ص
- الخطوات:
  1. بعد سطر `<script src="gmt-sticker.js?v=20261210b119" defer></script>` (سطر 17) زيد:
     `<script src="gmt-scan.js?v=20261208a81" defer></script><!-- (PRT-D02) العدسة -->`
     `<script src="gmt-lens.js?v=20261208a81" defer></script>`
  2. بعد `<input type="search" id="q" …>` زيد زرّ: `<button class="btn-g" id="lb-lens-btn" type="button" onclick="lbOpenLens()" title="عدسة GMT — صوّر المنتج أو علبته فيلاقيه ويحدّده">📷 عدسة</button>` مع `<!-- (PRT-D02) -->`.
  3. بعد `function clearSel(){…}` (:233) زيد:
     ```
     /* (PRT-D02 · المالك seq 1131 · 1041) العدسة: صوّر المنتج ⇒ يتحدّد بالقائمة ⇒ اكتب عدد الملصقات — قراءة فقط (بلا تعليم أسماء) */
     function lbOpenLens(){
       if(!window.GMTLens){ alertBox('العدسة لسّا عم تتحمّل — جرّب بعد ثانية'); return; }
       GMTLens.open({ products: () => products, onPick: p => {
         if(!p) return;
         if(!sel[p.id]) sel[p.id] = 1;
         const q = document.getElementById('q'); if(q) q.value = p.barcode || p.name;
         renderTable(); render();
         setTimeout(() => { const i = document.querySelector('#tb tr input.qty:not([disabled])'); if(i){ try{ i.scrollIntoView({block:'nearest'}); i.focus(); i.select(); }catch(_){} } }, 30);
         const s = document.getElementById('stat'); if(s){ s.textContent = '🔍 ' + p.name + ' — حدّد عدد الملصقات'; s.style.color = ''; }
       } });
     }
     window.lbOpenLens = lbOpenLens;
     ```
  4. أنشئ `tests/harness/t_labels_lens.js` على نمط `t_pos_bc_modal.js:42-45`: `H.seed()` ⇐ `H.call('/rest/v1/products', [{ name: 'منتج عدسة ملصقات', barcode: 'LBL777', price: 5 }])` ⇐ `H.open('labels.html', { init: H.ADMIN_INIT, w: 390, mobile: true, wait: 5000 })` ⇐ `ok(!!document.getElementById('lb-lens-btn'))` ⇐ بدّل `window.GMTLens = { open: ctx => { window.__lens = ctx; } }` ⇐ `pg.click('#lb-lens-btn')` ⇐ `ok(typeof __lens.onPick === 'function' && !__lens.learn)` ⇐ `__lens.onPick(products.find(p => p.barcode === 'LBL777'))` ⇐ `ok(sel[id] === 1 && document.getElementById('q').value === 'LBL777')` ⇐ `ok(document.activeElement.classList.contains('qty'))` ⇐ فحص عرض: `document.documentElement.scrollWidth <= 390`.
- ممنوع:
  - تمرير `learn` (ممنوع كتابة `alt_names` من هالصفحة) · أيّ كتابة للقاعدة.
  - تغيير `renderTable`/`render`/`printNow` أو ids الموجودة.
  - `alert()`/`confirm()`.
- القبول:
  - موبايل 390 + لابتوب 1366: زرّ «📷 عدسة» جنب البحث بلا تمرير أفقي.
  - العدسة ⇐ «هذا هو» ⇐ المنتج محدَّد بالجدول بعدد ١ وخانة العدد مركّزة، والورقة بالمعاينة فيها ملصقه.
  - `node tests/harness/t_labels_lens.js` ⇐ ALL PASS · `syntax.js` · `t_labels_size.js` · `t_labels_qr.js` بينجحوا.
- المزالق:
  - `products` معرّف بـ`let` بأعلى السكربت (مو `window.products`) ⇐ بالاختبار استعمل `pg.evaluate(() => products…)` (نفس نطاق السكربت العامّ — بيشتغل لأنّو سكربت عادي مو module).
  - البحث `#q` بعد تعبئته بالباركود بيفلتر الجدول لسطر واحد ⇐ أوّل `input.qty` غير معطّل هو المنتج نفسه.
  - `?v=` لازم نفس اللي بباقي الصفحات (`20261208a81`) حتى الكاش ما يجيب نسختين.
- منجز: ✅ مدموج (تسليم GMT-PKG-0017 — زرّ العدسة بصفحة الملصقات `#lb-lens-btn`) — تحقّق B 17/12

### PRT-D02b
- العنوان: تعديل — صورة المنتج على الملصق المطبوع (اختياري)
- منجز: ✅ مسكَّر بلا تنفيذ (ملغى) — المالك seq 2414 «امشي برأيك واختم الطباعة»
- كلام المالك: «اذا طباعه الباركود ايضا بحسن بصور المنتج» (seq 1041 · م-B1192)
- الملفّات: labels.html
- للقراءة: gmt-labels.js
- الوضع الحالي: ولا مقاس فيه صورة (`render` بـlabels.html · `sheetHtml` بـgmt-labels.js).
- للجلسة: ناطر قرار المالك ⑧ س١
- الحجم: ص
- الخطوات: بعد القرار — إذا «أ»: ما في شي (البند خالص بـD02a). إذا «ب»: خانة `<label class="muted"><input type="checkbox" id="showImg" onchange="render()"> الصورة</label>` جنب «QR» + `<img>` صغيرة بالملصق للمقاسات ٢ و٣ و50×30 بس (الطباعة بتنطر الصور — PRT-F01d).
- ممنوع: صورة بالمقاس «thin» أو ورقة gmt-labels (الملصقات الرفيعة).
- القبول: حسب القرار.
- المزالق: صور كبيرة ⇐ استعمل نسخة `img/t` (بيعملها `GMTPrintWhenReady` تلقائياً إلّا مع `thumbs:false`).

## ⑧ أسئلة للمالك
- س١: «طباعة الباركود بصور المنتج» — قصدك:
  - أ) **البحث بالصورة** (العدسة: بتصوّر القطعة وبيلاقيها لتطبع باركودها) — هاد اللي انعمل بنقطة البيع وبينضاف لصفحة الملصقات (PRT-D02a).
  - ب) **صورة المنتج مطبوعة على الملصق** نفسه جنب الباركود (بالمقاسات الكبيرة بس؛ الرفيعة ما بتساع).

## ⑨ المخاطر
- مال/مخزون/قاعدة/صلاحيات: ما في (بلا `learn` ⇐ ولا كتابة).
- أداء: `gmt-lens.js` بيتحمّل `defer` ⇐ ما بيبطّئ أوّل رسم.
- لقطة الأزرار (`btn_snapshot.json`) بتتحدّث بالجلسة.
