# 📝 دراسة SH-D04 (+ SH-F06) — نافذة مشتركة `GMTModal`

> الحالة: مراجَعة ✅ (A · 14 ك١) ⇐ **المكوّن = للجلسة** (يلمس `gmt-core.js`/`sw.js` + تصميم) · **الترحيلات = موجة ثانية خارجية بعد ما المكوّن يتنشر** (قاعدة A1764: ما بينبعت للعامل شي مخرجاته مو موجودة) · SH-F06 مندمج هنا (نفس العقد)
> البند: `GMTModal.open({title, body, footer, onBack, onClose, size})` يحلّ ٢١٨ تنفيذاً يدوياً لـ`position:fixed;inset:0` + عقد «رأس ثابت · جسم بيمرّر · تذييل ثابت · dvh» على الصفحات بلا حدّ ارتفاع
> المصدر: الخطّ٦·م٥ · seq 830 · A1165 · A1137-٣ · الحجم: ك

## ① الطلب حرفياً
«عائلة «نافذة بلا زرّ حفظ ظاهر/لا تمرّر» (SH-F06) · GMTModal.open … يحلّ ٨٨ تنفيذاً … وإنهاء الـ١٤ «دَين» (SH-D04)». + بلاغ المالك المتكرّر: نوافذ على الهاتف الزرّ تحتها مقصوص.

## ② الموجود اليوم (ملفّ:سطر)
- `gmt-core.js:2047 GMTUI.modal` = حوار صغير (أيقونة + عنوان + رسالة + حقل + ✔/✖) — **مو** نافذة محتوى (مو بيستوعب نموذج/قائمة).
- `gmt-core.js:2144 GMTUI.cover(el, css)` = تغطية الشاشة + `data-gmt-modal` بس؛ **ما فيها** رأس/تذييل/تمرير/dvh.
- `gmt-back.js` (بيتحمّل من `gmt-core.js:5538`): أيّ عنصر `data-gmt-modal` بياخد زرّ رجوع الهاتف تلقائياً (الملحق «ح» ١). `gmt-ask.js` للتأكيد.
- **العدّاد الحيّ:** `tools/copy_caps.js` ⇒ **٢١٨** نافذة يدوية (`position:fixed;inset:0`) خارج المكوّن، موزّعة: pos.html ٢٧ · inventory ٢٢ · gmt-staff ١٣ · purchase ٩ · admin_pos ٩ · store ٦ · orders ٦ · hiring ٤ · gmt-brain ٤ · admin_store ٤ · home ٣ · والباقي ١–٢ بـ~٤٠ ملفّ. السقف بـ`tests/harness/copy_caps.json`: **٢١٤**.
- ⚠️ **`t_copy_caps.js` فاشل أصلاً** (٢١٨ > ٢١٤ + `docs/نمو_الأدوات.md` قديم) — موجود قبل a123 (تحقّقت على commit `dcdcd1c`). ما بيتصلّح برفع السقف (بيكسر السقّاطة) — بتتصلّح بترحيل ٤ نوافذ جديدة للمكوّن، أو الجلسة بتحدّد مين زادهم.
- ما في `t_modal_small_screen` (مذكور بالخطّة ولا موجود): `tests/harness/` فيه بس اختبارات نوافذ مفردة (`t_ship_modal_scroll` · `t_pos_bc_modal` · `t_tour_modal` · `t_store_cats_modal`).

## ③ الفجوة
١) كلّ صفحة بتبني نافذتها بيدها ⇐ ٣٧ منها بلا حدّ ارتفاع/تمرير فتنقصّ على الهاتف 360×640 والزرّ بيضيع. ٢) ما في رأس/تذييل ثابت موحّد. ٣) ما في اختبار بيمسك «زرّ الحفظ مقصوص» بشكل عام. ٤) كلّ نافذة بتعيد كتابة الإغلاق (Esc/خلفية/رجوع الهاتف/تركيز).

## ④ العقد المقترح (للجلسة)
- ملفّ جديد `gmt-modal.js` (مو داخل `gmt-core.js`) بيتحمّل من نفس نمط `gmt-back.js` (سطر loader بـ`gmt-core.js` = الجلسة): `window.GMTModal = { open(opts) ⇒ { el, body, footer, close() } }`.
- `opts`: `title` · `body` (نصّ HTML أو عنصر) · `footer` (نصّ/عنصر/مصفوفة أزرار `{text, kind:'primary|danger|ghost', onClick}`) · `size:'sm|md|lg|full'` · `onBack` · `onClose` · `dismissible` (افتراضي true) · `id`.
- DOM: خلفية `cover` ⇐ صندوق `display:flex;flex-direction:column;max-height:100dvh;max-width` حسب `size` ⇐ رأس (`position:sticky;top:0` + ✕) ⇐ جسم (`flex:1;overflow:auto;overscroll-behavior:contain`) ⇐ تذييل (`position:sticky;bottom:0;padding-bottom:env(safe-area-inset-bottom)`).
- سلوك: `Esc` + نقر الخلفية + رجوع الهاتف (`data-gmt-modal` لحاله) · تركيز أوّل حقل · منع تمرير الخلفية (`body.gmt-modal-open{overflow:hidden}`) · تكديس (نافذة فوق نافذة) · RTL.
- **ما بيستبدل:** `GMTUI.modal` (الحوار الصغير) ولا `GMTAsk` (التأكيد) — طبقات مختلفة.

## ⑤ خريطة الأثر
- جديد: `gmt-modal.js` · `tests/harness/t_modal_contract.js` (نقيّ/متصفّح: ٣ أحجام شاشة) · سطر loader بـ`gmt-core.js` وإضافة الملفّ لـ`sw.js` (الجلسة).
- بعد النشر: ترحيل النوافذ ⇐ ملفّ ملفّ (الموجة الثانية) + `copy_caps.json` ⇐ ينزل السقف.
- SH-X07/X08/X09 (إضافة `data-gmt-modal` لـgmt-browser/phomemo/sticker/learn/scan) **مستقلّة** وتنزل الآن؛ بتصير جزء من الترحيل لاحقاً.

## ⑥ الخطّة بمراحل
| مرحلة | ما هي | من | تعتمد على |
|---|---|---|---|
| a | `gmt-modal.js` + `t_modal_contract.js` + loader + `sw.js` + بطاقة شو الجديد | **الجلسة** | — |
| b | `t_modal_small_screen` عامّ (تقرير فقط) — **تذكرة خارجية جاهزة `SH-X06`**؛ الجلسة بتشغّله بمتصفّح وبتقرأ تقريره | خارجي (SH-X06) + الجلسة بتشغّل | — (مستقلّ عن a) |
| f · g · h … | (c سابقاً) ترحيل ملفّ ملفّ (٩ تذاكر ≤ ٩ نوافذ بالملفّ؛ الكبار pos/inventory/gmt-staff ٣ تذاكر لكلّ ملفّ حسب الدوالّ) — **تُكتب بعد a بأرقام أسطر حيّة** | خارجي (بعد a) | a + b |
| d | تنزيل السقف + `node tools/copy_caps.js --doc` | الجلسة عند الدمج | c |
| e | حلّ فشل `t_copy_caps` الحالي (٤ نوافذ زيادة) | الجلسة | — |

## ⑦ مواصفات المراحل (صيغة الحزمة)
> a ✅ منجزة (gmt-modal.js + t_modal_contract ١٧). التذاكر c أدناه = ترحيل نوافذ **بنفس مظهرها** عبر `GMTModal.open({bare:true})` (التغطية + التمرير + Esc/خلفية/رجوع الهاتف + التكديس من المكوّن؛ الرأس/التذييل القديمة تبقى جوّا المحتوى). الوصفة الموحّدة لكلّ نافذة: `var w = document.createElement('div'); … w.style.cssText = 'position:fixed;inset:0…'; document.body.appendChild(w)` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم>' }); var w = M.el;` وكلّ `w.innerHTML = …` ⇒ `M.body.innerHTML = …` (أو `M.setBody(html)`) · كلّ `w.remove()` ⇒ `M.close()` · مستمعو `w.addEventListener('click', …)` يبقوا على `w` (الأحداث بتفقع لـ`M.el`).

### SH-D04a
- منجز: ✅ 20261217 (الجلسة A — `gmt-modal.js` + `t_modal_contract` ١٧: ٣ مقاسات شاشة · الزرّ ظاهر ٣٦٠×٦٤٠ · Esc/خلفية/رجوع · تكديس · bare)
- العنوان: المكوّن GMTModal
- للجلسة: منجز (انعمل)
- الحجم: و

### SH-D04f
- منجز: ✅ 20261219 · b214–b216 (الخارجي GMT-DLV-0052-0054-r1 · دُمج ونُشر · تحقّقت منه الجلسة C1 بالمتصفّح)
- العنوان: ترحيل نافذة «السجلّ المالي» (`gmt-books.js`) إلى GMTModal
- الملفّات: gmt-books.js · admin_pos.html · purchase.html · tests/harness/t_books.js
- للقراءة: gmt-modal.js · tests/harness/t_modal_contract.js · tests/harness/h.js · tests/harness/README.md
- الحجم: ص
- للجلسة: —
- الخطوات:
  1. `gmt-books.js` بدالّة `open(getCtx, o)` (≈:186–194): استبدل إنشاء `w` (`document.createElement('div')` + `w.style.cssText='position:fixed;inset:0…'` + `w.appendChild(box)` + `w.setAttribute('data-gmt-modal','')` + `document.body.appendChild(w)`) بـ`var M = GMTModal.open({ bare: true, id: 'gmt-books', body: box }); var w = M.el; w.setAttribute('data-books', '');` — الـ`box` (وكلّ تنسيقه ومحتواه) يبقى كما هو بلا تغيير.
  2. أيّ `w.remove()` بالملفّ ⇒ `M.close()`.
  3. تحقّق إنّو `old = document.querySelector('[data-books]')` بأوّل الدالّة بيضلّ يلاقي النافذة القديمة ويسكّرها (استعمل `old.remove()` كما هي).
  4. أضف `<script src="gmt-modal.js?v=…"></script>` **قبل** `gmt-books.js` بـ`admin_pos.html` و`purchase.html` (نفس رقم `?v=` المستعمل لأخواتها بالصفحة).
- ممنوع: تغيير أيّ حساب أو نصّ أو تنسيق داخل النافذة · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · تحويل النافذة لـGMTModal بالرأس/التذييل (لا `bare:false`).
- القبول: `node tests/harness/t_books.js` ALL PASS · `node tests/harness/syntax.js` · `node tests/harness/t_tool_charter.js` · `node tools/copy_caps.js` ⇒ عدّاد modal ينقص ١ على الأقلّ.
- المزالق: `box` لازم ينضاف قبل ما تنقرأ أبعاده · النافذة بتنفتح فوق `gmt-ask` (z-index) — GMTModal z-index 99000 أعلى من القديم 9600 وهاد مقبول.

### SH-D04g
- منجز: ✅ 20261219 · b214–b216 (الخارجي GMT-DLV-0052-0054-r1 · دُمج ونُشر · تحقّقت منه الجلسة C1 بالمتصفّح)
- العنوان: ترحيل نافذتي بطاقة بند الشراء والتصريح الجمركي (`gmt-poitem.js`) إلى GMTModal
- الملفّات: gmt-poitem.js · purchase.html · admin_pos.html · tests/harness/t_poitem.js
- للقراءة: gmt-modal.js · tests/harness/t_modal_contract.js · tests/harness/h.js · tests/harness/README.md
- الحجم: ص
- للجلسة: —
- الخطوات:
  1. `open(pid, o)` (≈:116–134): النافذة `#gmt-poitem` — طبّق الوصفة: `var M = GMTModal.open({ bare: true, id: 'gmt-poitem' }); var w = M.el; w.setAttribute('data-keep-fab','1');` · `w.innerHTML = …` ⇒ `M.body.innerHTML = …` (بكلّ مواضعها، بما فيها حالة «جارٍ التحميل…») · سطر `if (e.target === w || e.target.closest('[data-pi-x]')) { w.remove(); return; }` ⇒ `… { M.close(); return; }`.
  2. نافذة `#gmt-decl` (≈:247–259): نفس الوصفة (`id:'gmt-decl'`)، `w.remove()` ⇒ `M.close()`.
  3. أضف `<script src="gmt-modal.js?v=…"></script>` قبل `gmt-poitem.js` بالصفحتين إن ما كان موجود.
- ممنوع: تغيير محتوى النافذتين أو نصوصهما أو حسابات الجمارك · لمس `gmt-core.js`/`sw.js`.
- القبول: `node tests/harness/t_poitem.js` ALL PASS · `syntax.js` · `t_tool_charter.js` · عدّاد modal ينقص ٢.
- المزالق: `w.innerHTML` بيعيد رسم كلّ شي بما فيه المستمعين المعلّقين على عناصر داخلية — المستمع المفوَّض على `w` سليم؛ إذا في مستمع مباشر على عنصر داخلي أعد ربطه بعد كلّ رسم كما كان.

### SH-D04h
- منجز: ✅ 20261219 · b214–b216 (الخارجي GMT-DLV-0052-0054-r1 · دُمج ونُشر · تحقّقت منه الجلسة C1 بالمتصفّح)
- العنوان: ترحيل نافذتي دفعات الشراء والآجلة (`gmt-popay.js`) إلى GMTModal
- الملفّات: gmt-popay.js · purchase.html · admin_pos.html · tests/harness/t_popay.js
- للقراءة: gmt-modal.js · tests/harness/t_modal_contract.js · tests/harness/t_popay_legacy.js · tests/harness/t_popay_new_unpaid.js · tests/harness/h.js · tests/harness/README.md
- الحجم: ص
- للجلسة: —
- الخطوات:
  1. `#gmt-popay` (≈:229–232) و`#gmt-poaging` (≈:357–360): طبّق الوصفة على كلّ وحدة (`id` نفس القديم) · `w.innerHTML` ⇒ `M.body.innerHTML` · `w.remove()` ⇒ `M.close()`.
  2. دالّة `paint()` بنافذة الدفعات بتعيد الرسم بعد كلّ حفظ ⇒ اتأكّد إنّها بتكتب على `M.body` (مو على عنصر انحذف).
  3. أضف `<script src="gmt-modal.js?v=…"></script>` قبل `gmt-popay.js` بالصفحتين إن ما كان موجود.
- ممنوع: تغيير أيّ منطق دفع أو حساب أو نصّ · لمس `gmt-core.js`/`sw.js`.
- القبول: `t_popay.js` · `t_popay_legacy.js` · `t_popay_new_unpaid.js` ALL PASS · `syntax.js` · `t_tool_charter.js` · عدّاد modal ينقص ٢.
- المزالق: الاختبارات القديمة بتدور على `#gmt-popay`/`#gmt-poaging` بالـid — لازم تضلّ نفس الـids على `M.el`.

### SH-D04i
- العنوان: ترحيل نوافذ المشتريات والشحن الصغيرة إلى GMTModal (11 موقع)
- الملفّات: gmt-podocs.js · gmt-poreports.js · gmt-poship.js · gmt-suppliers.js · gmt-carrierstmt.js · gmt-order-to-invoice.js · gmt-mufti-bank.js · gmt-reconcile.js · gmt-inbound.js · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tools/copy_caps.js
- الحجم: و
- للجلسة: —
- الخطوات:
  1. المواقع (أرقام أسطر تقريبية — دوّر بالنمط `position:fixed;inset:0` بنفس الدالّة): `gmt-podocs.js` ← السطور 142 ؛ `gmt-poreports.js` ← السطور 167 ؛ `gmt-poship.js` ← السطور 277 ؛ `gmt-suppliers.js` ← السطور 123 ؛ `gmt-carrierstmt.js` ← السطور 71 ؛ `gmt-order-to-invoice.js` ← السطور 171 ؛ `gmt-mufti-bank.js` ← السطور 152 ؛ `gmt-reconcile.js` ← السطور 76 ؛ `gmt-inbound.js` ← السطور 194 · 277 · 1163.
  2. الوصفة لكلّ نافذة (بدّل **بس** إنشاء الغلاف، وما تلمس محتواها): `var w = document.createElement('div'); … w.style.cssText='position:fixed;inset:0…'; … document.body.appendChild(w)` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> }); var w = M.el;` · كلّ `w.innerHTML = …` ⇒ `M.body.innerHTML = …` (أو `M.setBody(…)`) · كلّ `w.remove()` ⇒ `M.close()` · مستمعو الأحداث المعلّقين على `w` بيضلّوا (الفقع لـ`M.el`) · لو الكود بيعمل `appendChild(box)` على `w` ⇒ مرّر `body: box` بـ`open`.
  3. أضف `<script src="gmt-modal.js?v=…"></script>` بكلّ صفحة HTML بتحمّل ملفّات هالتذكرة (قبل أوّل ملفّ بيستعمل `GMTModal`) بنفس رقم `?v=` لأخواتها — الملفّات `.js` بتتحمّل من صفحاتها: ابحث `grep -l "<اسم الملفّ>.js" *.html` وأضف السطر لكلّ صفحة تحمّله.
  4. **تجاهل (لا ترحّل) وسجّل بـREPORT.md السبب:** عارض صور داكن (`background:rgba(4,6,10,…)`) · نوافذ الكاميرا/المسح (`getUserMedia`) · الشاشات الكاملة اللي بتخفي الصفحة (`data-full`) · شاشات البدء/الانتظار · أيّ موقع نصّه CSS داخل `<style>` أو سلسلة selector مو إنشاء نافذة.
  5. شغّل `node tools/copy_caps.js` قبل وبعد: عدّاد modal لازم ينقص بعدد ما رحّلت (اذكر الرقمين بـREPORT.md).
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · حذف أيّ id أو دالّة · ترحيل نافذة فيها `getUserMedia` · `bare:false` (الرأس/التذييل القديمة تبقى).
- القبول: `node tests/harness/syntax.js` ALL PASS · `node tests/harness/t_tool_charter.js` · `node tests/harness/t_modal_contract.js` · اختبارات الصفحات المعنيّة بالأسماء (`ls tests/harness | grep -iE "popay|poship|suppliers|carrier|inbound|reconcile|mufti"`) — اذكر ما اشتغل وما ما اشتغل (ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة») · العدّاد نقص.
- المزالق: النوافذ القديمة اللي بتنفتح بـz-index أعلى من 99000 بتغطّي GMTModal — اتركها إذا في نافذة تانية فوقها · `w.remove()` المنثور بمستمعين كثيرة: ابحث عنها كلّها بـ`grep -n "w.remove()"` بالدالّة · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04j
- العنوان: ترحيل نوافذ أدوات JS المشتركة الصغيرة إلى GMTModal (15 موقع)
- الملفّات: gmt-endpoint.js · gmt-enrich.js · gmt-enrich-queue.js · gmt-lens.js · gmt-mycust.js · gmt-oplog.js · gmt-phomemo.js · gmt-sticker.js · gmt-tools.js · gmt-pwa.js · gmt-warmup.js · gmt-nofab.js · gmt-logpanel.js · gmt-undo.js · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tools/copy_caps.js
- الحجم: و
- للجلسة: —
- الخطوات:
  1. المواقع (أرقام أسطر تقريبية — دوّر بالنمط `position:fixed;inset:0` بنفس الدالّة): `gmt-endpoint.js` ← السطور 242 ؛ `gmt-enrich.js` ← السطور 343 ؛ `gmt-enrich-queue.js` ← السطور 534 · 586 ؛ `gmt-lens.js` ← السطور 347 ؛ `gmt-mycust.js` ← السطور 46 ؛ `gmt-oplog.js` ← السطور 449 ؛ `gmt-phomemo.js` ← السطور 124 ؛ `gmt-sticker.js` ← السطور 239 ؛ `gmt-tools.js` ← السطور 398 ؛ `gmt-pwa.js` ← السطور 309 ؛ `gmt-warmup.js` ← السطور 199 ؛ `gmt-nofab.js` ← السطور 128 ؛ `gmt-logpanel.js` ← السطور 26 ؛ `gmt-undo.js` ← السطور 37.
  2. الوصفة لكلّ نافذة (بدّل **بس** إنشاء الغلاف، وما تلمس محتواها): `var w = document.createElement('div'); … w.style.cssText='position:fixed;inset:0…'; … document.body.appendChild(w)` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> }); var w = M.el;` · كلّ `w.innerHTML = …` ⇒ `M.body.innerHTML = …` (أو `M.setBody(…)`) · كلّ `w.remove()` ⇒ `M.close()` · مستمعو الأحداث المعلّقين على `w` بيضلّوا (الفقع لـ`M.el`) · لو الكود بيعمل `appendChild(box)` على `w` ⇒ مرّر `body: box` بـ`open`.
  3. أضف `<script src="gmt-modal.js?v=…"></script>` بكلّ صفحة HTML بتحمّل ملفّات هالتذكرة (قبل أوّل ملفّ بيستعمل `GMTModal`) بنفس رقم `?v=` لأخواتها — الملفّات `.js` بتتحمّل من صفحاتها: ابحث `grep -l "<اسم الملفّ>.js" *.html` وأضف السطر لكلّ صفحة تحمّله.
  4. **تجاهل (لا ترحّل) وسجّل بـREPORT.md السبب:** عارض صور داكن (`background:rgba(4,6,10,…)`) · نوافذ الكاميرا/المسح (`getUserMedia`) · الشاشات الكاملة اللي بتخفي الصفحة (`data-full`) · شاشات البدء/الانتظار · أيّ موقع نصّه CSS داخل `<style>` أو سلسلة selector مو إنشاء نافذة.
  5. شغّل `node tools/copy_caps.js` قبل وبعد: عدّاد modal لازم ينقص بعدد ما رحّلت (اذكر الرقمين بـREPORT.md).
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · حذف أيّ id أو دالّة · ترحيل نافذة فيها `getUserMedia` · `bare:false` (الرأس/التذييل القديمة تبقى).
- القبول: `node tests/harness/syntax.js` ALL PASS · `node tests/harness/t_tool_charter.js` · `node tests/harness/t_modal_contract.js` · اختبارات الصفحات المعنيّة بالأسماء (`ls tests/harness | grep -iE "enrich|lens|sticker|phomemo|oplog|logpanel"`) — اذكر ما اشتغل وما ما اشتغل (ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة») · العدّاد نقص.
- المزالق: النوافذ القديمة اللي بتنفتح بـz-index أعلى من 99000 بتغطّي GMTModal — اتركها إذا في نافذة تانية فوقها · `w.remove()` المنثور بمستمعين كثيرة: ابحث عنها كلّها بـ`grep -n "w.remove()"` بالدالّة · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04k
- العنوان: ترحيل صفحات الأدوات والفحص الصغيرة (نافذة وحدة بالصفحة) إلى GMTModal (13 موقع)
- الملفّات: backup.html · center.html · central_inspector.html · check.html · deal.html · full_docs.html · guard_bots.html · guard_bots_19.html · system_tools.html · user_guide.html · سجل_العمليات.html · شو_الجديد.html · labels.html · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tools/copy_caps.js
- الحجم: و
- للجلسة: —
- الخطوات:
  1. المواقع (أرقام أسطر تقريبية — دوّر بالنمط `position:fixed;inset:0` بنفس الدالّة): `backup.html` ← السطور 61 ؛ `center.html` ← السطور 69 ؛ `central_inspector.html` ← السطور 58 ؛ `check.html` ← السطور 37 ؛ `deal.html` ← السطور 26 ؛ `full_docs.html` ← السطور 81 ؛ `guard_bots.html` ← السطور 51 ؛ `guard_bots_19.html` ← السطور 48 ؛ `system_tools.html` ← السطور 55 ؛ `user_guide.html` ← السطور 38 ؛ `سجل_العمليات.html` ← السطور 39 ؛ `شو_الجديد.html` ← السطور 63 ؛ `labels.html` ← السطور 78.
  2. الوصفة لكلّ نافذة (بدّل **بس** إنشاء الغلاف، وما تلمس محتواها): `var w = document.createElement('div'); … w.style.cssText='position:fixed;inset:0…'; … document.body.appendChild(w)` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> }); var w = M.el;` · كلّ `w.innerHTML = …` ⇒ `M.body.innerHTML = …` (أو `M.setBody(…)`) · كلّ `w.remove()` ⇒ `M.close()` · مستمعو الأحداث المعلّقين على `w` بيضلّوا (الفقع لـ`M.el`) · لو الكود بيعمل `appendChild(box)` على `w` ⇒ مرّر `body: box` بـ`open`.
  3. أضف `<script src="gmt-modal.js?v=…"></script>` بكلّ صفحة HTML بتحمّل ملفّات هالتذكرة (قبل أوّل ملفّ بيستعمل `GMTModal`) بنفس رقم `?v=` لأخواتها — الملفّات `.js` بتتحمّل من صفحاتها: ابحث `grep -l "<اسم الملفّ>.js" *.html` وأضف السطر لكلّ صفحة تحمّله.
  4. **تجاهل (لا ترحّل) وسجّل بـREPORT.md السبب:** عارض صور داكن (`background:rgba(4,6,10,…)`) · نوافذ الكاميرا/المسح (`getUserMedia`) · الشاشات الكاملة اللي بتخفي الصفحة (`data-full`) · شاشات البدء/الانتظار · أيّ موقع نصّه CSS داخل `<style>` أو سلسلة selector مو إنشاء نافذة.
  5. شغّل `node tools/copy_caps.js` قبل وبعد: عدّاد modal لازم ينقص بعدد ما رحّلت (اذكر الرقمين بـREPORT.md).
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · حذف أيّ id أو دالّة · ترحيل نافذة فيها `getUserMedia` · `bare:false` (الرأس/التذييل القديمة تبقى).
- القبول: `node tests/harness/syntax.js` ALL PASS · `node tests/harness/t_tool_charter.js` · `node tests/harness/t_modal_contract.js` · اختبارات الصفحات المعنيّة بالأسماء (`ls tests/harness | grep -iE "tool|check|guide|labels"`) — اذكر ما اشتغل وما ما اشتغل (ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة») · العدّاد نقص.
- المزالق: النوافذ القديمة اللي بتنفتح بـz-index أعلى من 99000 بتغطّي GMTModal — اتركها إذا في نافذة تانية فوقها · `w.remove()` المنثور بمستمعين كثيرة: ابحث عنها كلّها بـ`grep -n "w.remove()"` بالدالّة · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04l
- العنوان: ترحيل صفحات إدارة صغيرة إلى GMTModal (13 موقع)
- الملفّات: home.html · bridge.html · admin_site.html · admin_sovereign.html · guarantee_admin.html · الأمان_والمستخدمون.html · admin_store.html · store.html · track_order.html · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tools/copy_caps.js
- الحجم: و
- للجلسة: —
- الخطوات:
  1. المواقع (أرقام أسطر تقريبية — دوّر بالنمط `position:fixed;inset:0` بنفس الدالّة): `home.html` ← السطور 274 ؛ `bridge.html` ← السطور 158 ؛ `admin_site.html` ← السطور 344 ؛ `admin_sovereign.html` ← السطور 90 ؛ `guarantee_admin.html` ← السطور 33 · 68 ؛ `الأمان_والمستخدمون.html` ← السطور 802 · 868 ؛ `admin_store.html` ← السطور 606 · 3240 ؛ `store.html` ← السطور 2492 · 2532 ؛ `track_order.html` ← السطور 761.
  2. الوصفة لكلّ نافذة (بدّل **بس** إنشاء الغلاف، وما تلمس محتواها): `var w = document.createElement('div'); … w.style.cssText='position:fixed;inset:0…'; … document.body.appendChild(w)` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> }); var w = M.el;` · كلّ `w.innerHTML = …` ⇒ `M.body.innerHTML = …` (أو `M.setBody(…)`) · كلّ `w.remove()` ⇒ `M.close()` · مستمعو الأحداث المعلّقين على `w` بيضلّوا (الفقع لـ`M.el`) · لو الكود بيعمل `appendChild(box)` على `w` ⇒ مرّر `body: box` بـ`open`.
  3. أضف `<script src="gmt-modal.js?v=…"></script>` بكلّ صفحة HTML بتحمّل ملفّات هالتذكرة (قبل أوّل ملفّ بيستعمل `GMTModal`) بنفس رقم `?v=` لأخواتها — الملفّات `.js` بتتحمّل من صفحاتها: ابحث `grep -l "<اسم الملفّ>.js" *.html` وأضف السطر لكلّ صفحة تحمّله.
  4. **تجاهل (لا ترحّل) وسجّل بـREPORT.md السبب:** عارض صور داكن (`background:rgba(4,6,10,…)`) · نوافذ الكاميرا/المسح (`getUserMedia`) · الشاشات الكاملة اللي بتخفي الصفحة (`data-full`) · شاشات البدء/الانتظار · أيّ موقع نصّه CSS داخل `<style>` أو سلسلة selector مو إنشاء نافذة.
  5. شغّل `node tools/copy_caps.js` قبل وبعد: عدّاد modal لازم ينقص بعدد ما رحّلت (اذكر الرقمين بـREPORT.md).
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · حذف أيّ id أو دالّة · ترحيل نافذة فيها `getUserMedia` · `bare:false` (الرأس/التذييل القديمة تبقى).
- القبول: `node tests/harness/syntax.js` ALL PASS · `node tests/harness/t_tool_charter.js` · `node tests/harness/t_modal_contract.js` · اختبارات الصفحات المعنيّة بالأسماء (`ls tests/harness | grep -iE "home|store|track|guarantee|sovereign"`) — اذكر ما اشتغل وما ما اشتغل (ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة») · العدّاد نقص.
- المزالق: النوافذ القديمة اللي بتنفتح بـz-index أعلى من 99000 بتغطّي GMTModal — اتركها إذا في نافذة تانية فوقها · `w.remove()` المنثور بمستمعين كثيرة: ابحث عنها كلّها بـ`grep -n "w.remove()"` بالدالّة · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04m
- العنوان: ترحيل نوافذ الدماغ إلى GMTModal (4 موقع)
- الملفّات: gmt-brain.js · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tools/copy_caps.js
- الحجم: ص
- للجلسة: —
- الخطوات:
  1. المواقع (أرقام أسطر تقريبية — دوّر بالنمط `position:fixed;inset:0` بنفس الدالّة): `gmt-brain.js` ← السطور 749 · 1101 · 1136 · 1362.
  2. الوصفة لكلّ نافذة (بدّل **بس** إنشاء الغلاف، وما تلمس محتواها): `var w = document.createElement('div'); … w.style.cssText='position:fixed;inset:0…'; … document.body.appendChild(w)` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> }); var w = M.el;` · كلّ `w.innerHTML = …` ⇒ `M.body.innerHTML = …` (أو `M.setBody(…)`) · كلّ `w.remove()` ⇒ `M.close()` · مستمعو الأحداث المعلّقين على `w` بيضلّوا (الفقع لـ`M.el`) · لو الكود بيعمل `appendChild(box)` على `w` ⇒ مرّر `body: box` بـ`open`.
  3. أضف `<script src="gmt-modal.js?v=…"></script>` بكلّ صفحة HTML بتحمّل ملفّات هالتذكرة (قبل أوّل ملفّ بيستعمل `GMTModal`) بنفس رقم `?v=` لأخواتها — الملفّات `.js` بتتحمّل من صفحاتها: ابحث `grep -l "<اسم الملفّ>.js" *.html` وأضف السطر لكلّ صفحة تحمّله.
  4. **تجاهل (لا ترحّل) وسجّل بـREPORT.md السبب:** عارض صور داكن (`background:rgba(4,6,10,…)`) · نوافذ الكاميرا/المسح (`getUserMedia`) · الشاشات الكاملة اللي بتخفي الصفحة (`data-full`) · شاشات البدء/الانتظار · أيّ موقع نصّه CSS داخل `<style>` أو سلسلة selector مو إنشاء نافذة.
  5. شغّل `node tools/copy_caps.js` قبل وبعد: عدّاد modal لازم ينقص بعدد ما رحّلت (اذكر الرقمين بـREPORT.md).
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · حذف أيّ id أو دالّة · ترحيل نافذة فيها `getUserMedia` · `bare:false` (الرأس/التذييل القديمة تبقى).
- القبول: `node tests/harness/syntax.js` ALL PASS · `node tests/harness/t_tool_charter.js` · `node tests/harness/t_modal_contract.js` · اختبارات الصفحات المعنيّة بالأسماء (`ls tests/harness | grep -iE "brain"`) — اذكر ما اشتغل وما ما اشتغل (ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة») · العدّاد نقص.
- المزالق: النوافذ القديمة اللي بتنفتح بـz-index أعلى من 99000 بتغطّي GMTModal — اتركها إذا في نافذة تانية فوقها · `w.remove()` المنثور بمستمعين كثيرة: ابحث عنها كلّها بـ`grep -n "w.remove()"` بالدالّة · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04n
- العنوان: ترحيل نوافذ gmt-staff.js (الأولى) إلى GMTModal (5 موقع)
- الملفّات: gmt-staff.js · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tools/copy_caps.js
- الحجم: ص
- للجلسة: —
- الخطوات:
  1. المواقع (أرقام أسطر تقريبية — دوّر بالنمط `position:fixed;inset:0` بنفس الدالّة): `gmt-staff.js` ← السطور 698 · 1710 · 2299 · 2728 · 3354.
  2. الوصفة لكلّ نافذة (بدّل **بس** إنشاء الغلاف، وما تلمس محتواها): `var w = document.createElement('div'); … w.style.cssText='position:fixed;inset:0…'; … document.body.appendChild(w)` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> }); var w = M.el;` · كلّ `w.innerHTML = …` ⇒ `M.body.innerHTML = …` (أو `M.setBody(…)`) · كلّ `w.remove()` ⇒ `M.close()` · مستمعو الأحداث المعلّقين على `w` بيضلّوا (الفقع لـ`M.el`) · لو الكود بيعمل `appendChild(box)` على `w` ⇒ مرّر `body: box` بـ`open`.
  3. أضف `<script src="gmt-modal.js?v=…"></script>` بكلّ صفحة HTML بتحمّل ملفّات هالتذكرة (قبل أوّل ملفّ بيستعمل `GMTModal`) بنفس رقم `?v=` لأخواتها — الملفّات `.js` بتتحمّل من صفحاتها: ابحث `grep -l "<اسم الملفّ>.js" *.html` وأضف السطر لكلّ صفحة تحمّله.
  4. **تجاهل (لا ترحّل) وسجّل بـREPORT.md السبب:** عارض صور داكن (`background:rgba(4,6,10,…)`) · نوافذ الكاميرا/المسح (`getUserMedia`) · الشاشات الكاملة اللي بتخفي الصفحة (`data-full`) · شاشات البدء/الانتظار · أيّ موقع نصّه CSS داخل `<style>` أو سلسلة selector مو إنشاء نافذة.
  5. شغّل `node tools/copy_caps.js` قبل وبعد: عدّاد modal لازم ينقص بعدد ما رحّلت (اذكر الرقمين بـREPORT.md).
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · حذف أيّ id أو دالّة · ترحيل نافذة فيها `getUserMedia` · `bare:false` (الرأس/التذييل القديمة تبقى).
- القبول: `node tests/harness/syntax.js` ALL PASS · `node tests/harness/t_tool_charter.js` · `node tests/harness/t_modal_contract.js` · اختبارات الصفحات المعنيّة بالأسماء (`ls tests/harness | grep -iE "staff|cust"`) — اذكر ما اشتغل وما ما اشتغل (ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة») · العدّاد نقص.
- المزالق: النوافذ القديمة اللي بتنفتح بـz-index أعلى من 99000 بتغطّي GMTModal — اتركها إذا في نافذة تانية فوقها · `w.remove()` المنثور بمستمعين كثيرة: ابحث عنها كلّها بـ`grep -n "w.remove()"` بالدالّة · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04o
- العنوان: ترحيل نوافذ gmt-staff.js (الباقي) إلى GMTModal (4 موقع)
- الملفّات: gmt-staff.js · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tools/copy_caps.js
- الحجم: ص
- للجلسة: —
- الخطوات:
  1. المواقع (أرقام أسطر تقريبية — دوّر بالنمط `position:fixed;inset:0` بنفس الدالّة): `gmt-staff.js` ← السطور 3874 · 4549 · 6928 · 7026.
  2. الوصفة لكلّ نافذة (بدّل **بس** إنشاء الغلاف، وما تلمس محتواها): `var w = document.createElement('div'); … w.style.cssText='position:fixed;inset:0…'; … document.body.appendChild(w)` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> }); var w = M.el;` · كلّ `w.innerHTML = …` ⇒ `M.body.innerHTML = …` (أو `M.setBody(…)`) · كلّ `w.remove()` ⇒ `M.close()` · مستمعو الأحداث المعلّقين على `w` بيضلّوا (الفقع لـ`M.el`) · لو الكود بيعمل `appendChild(box)` على `w` ⇒ مرّر `body: box` بـ`open`.
  3. أضف `<script src="gmt-modal.js?v=…"></script>` بكلّ صفحة HTML بتحمّل ملفّات هالتذكرة (قبل أوّل ملفّ بيستعمل `GMTModal`) بنفس رقم `?v=` لأخواتها — الملفّات `.js` بتتحمّل من صفحاتها: ابحث `grep -l "<اسم الملفّ>.js" *.html` وأضف السطر لكلّ صفحة تحمّله.
  4. **تجاهل (لا ترحّل) وسجّل بـREPORT.md السبب:** عارض صور داكن (`background:rgba(4,6,10,…)`) · نوافذ الكاميرا/المسح (`getUserMedia`) · الشاشات الكاملة اللي بتخفي الصفحة (`data-full`) · شاشات البدء/الانتظار · أيّ موقع نصّه CSS داخل `<style>` أو سلسلة selector مو إنشاء نافذة.
  5. شغّل `node tools/copy_caps.js` قبل وبعد: عدّاد modal لازم ينقص بعدد ما رحّلت (اذكر الرقمين بـREPORT.md).
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · حذف أيّ id أو دالّة · ترحيل نافذة فيها `getUserMedia` · `bare:false` (الرأس/التذييل القديمة تبقى).
- القبول: `node tests/harness/syntax.js` ALL PASS · `node tests/harness/t_tool_charter.js` · `node tests/harness/t_modal_contract.js` · اختبارات الصفحات المعنيّة بالأسماء (`ls tests/harness | grep -iE "staff"`) — اذكر ما اشتغل وما ما اشتغل (ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة») · العدّاد نقص.
- المزالق: النوافذ القديمة اللي بتنفتح بـz-index أعلى من 99000 بتغطّي GMTModal — اتركها إذا في نافذة تانية فوقها · `w.remove()` المنثور بمستمعين كثيرة: ابحث عنها كلّها بـ`grep -n "w.remove()"` بالدالّة · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04p
- العنوان: ترحيل نوافذ الأوردرات إلى GMTModal (5 موقع)
- الملفّات: orders.html · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tools/copy_caps.js
- الحجم: ص
- للجلسة: —
- الخطوات:
  1. المواقع (أرقام أسطر تقريبية — دوّر بالنمط `position:fixed;inset:0` بنفس الدالّة): `orders.html` ← السطور 112 · 2292 · 5463 · 11013 · 11506.
  2. الوصفة لكلّ نافذة (بدّل **بس** إنشاء الغلاف، وما تلمس محتواها): `var w = document.createElement('div'); … w.style.cssText='position:fixed;inset:0…'; … document.body.appendChild(w)` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> }); var w = M.el;` · كلّ `w.innerHTML = …` ⇒ `M.body.innerHTML = …` (أو `M.setBody(…)`) · كلّ `w.remove()` ⇒ `M.close()` · مستمعو الأحداث المعلّقين على `w` بيضلّوا (الفقع لـ`M.el`) · لو الكود بيعمل `appendChild(box)` على `w` ⇒ مرّر `body: box` بـ`open`.
  3. أضف `<script src="gmt-modal.js?v=…"></script>` بكلّ صفحة HTML بتحمّل ملفّات هالتذكرة (قبل أوّل ملفّ بيستعمل `GMTModal`) بنفس رقم `?v=` لأخواتها — الملفّات `.js` بتتحمّل من صفحاتها: ابحث `grep -l "<اسم الملفّ>.js" *.html` وأضف السطر لكلّ صفحة تحمّله.
  4. **تجاهل (لا ترحّل) وسجّل بـREPORT.md السبب:** عارض صور داكن (`background:rgba(4,6,10,…)`) · نوافذ الكاميرا/المسح (`getUserMedia`) · الشاشات الكاملة اللي بتخفي الصفحة (`data-full`) · شاشات البدء/الانتظار · أيّ موقع نصّه CSS داخل `<style>` أو سلسلة selector مو إنشاء نافذة.
  5. شغّل `node tools/copy_caps.js` قبل وبعد: عدّاد modal لازم ينقص بعدد ما رحّلت (اذكر الرقمين بـREPORT.md).
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · حذف أيّ id أو دالّة · ترحيل نافذة فيها `getUserMedia` · `bare:false` (الرأس/التذييل القديمة تبقى).
- القبول: `node tests/harness/syntax.js` ALL PASS · `node tests/harness/t_tool_charter.js` · `node tests/harness/t_modal_contract.js` · اختبارات الصفحات المعنيّة بالأسماء (`ls tests/harness | grep -iE "orders"`) — اذكر ما اشتغل وما ما اشتغل (ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة») · العدّاد نقص.
- المزالق: النوافذ القديمة اللي بتنفتح بـz-index أعلى من 99000 بتغطّي GMTModal — اتركها إذا في نافذة تانية فوقها · `w.remove()` المنثور بمستمعين كثيرة: ابحث عنها كلّها بـ`grep -n "w.remove()"` بالدالّة · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04q
- العنوان: ترحيل نوافذ المشتريات (الصفحة) إلى GMTModal (5 موقع)
- الملفّات: purchase.html · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tools/copy_caps.js
- الحجم: ص
- للجلسة: —
- الخطوات:
  1. المواقع (أرقام أسطر تقريبية — دوّر بالنمط `position:fixed;inset:0` بنفس الدالّة): `purchase.html` ← السطور 197 · 3725 · 5399 · 5730 · 7237.
  2. الوصفة لكلّ نافذة (بدّل **بس** إنشاء الغلاف، وما تلمس محتواها): `var w = document.createElement('div'); … w.style.cssText='position:fixed;inset:0…'; … document.body.appendChild(w)` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> }); var w = M.el;` · كلّ `w.innerHTML = …` ⇒ `M.body.innerHTML = …` (أو `M.setBody(…)`) · كلّ `w.remove()` ⇒ `M.close()` · مستمعو الأحداث المعلّقين على `w` بيضلّوا (الفقع لـ`M.el`) · لو الكود بيعمل `appendChild(box)` على `w` ⇒ مرّر `body: box` بـ`open`.
  3. أضف `<script src="gmt-modal.js?v=…"></script>` بكلّ صفحة HTML بتحمّل ملفّات هالتذكرة (قبل أوّل ملفّ بيستعمل `GMTModal`) بنفس رقم `?v=` لأخواتها — الملفّات `.js` بتتحمّل من صفحاتها: ابحث `grep -l "<اسم الملفّ>.js" *.html` وأضف السطر لكلّ صفحة تحمّله.
  4. **تجاهل (لا ترحّل) وسجّل بـREPORT.md السبب:** عارض صور داكن (`background:rgba(4,6,10,…)`) · نوافذ الكاميرا/المسح (`getUserMedia`) · الشاشات الكاملة اللي بتخفي الصفحة (`data-full`) · شاشات البدء/الانتظار · أيّ موقع نصّه CSS داخل `<style>` أو سلسلة selector مو إنشاء نافذة.
  5. شغّل `node tools/copy_caps.js` قبل وبعد: عدّاد modal لازم ينقص بعدد ما رحّلت (اذكر الرقمين بـREPORT.md).
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · حذف أيّ id أو دالّة · ترحيل نافذة فيها `getUserMedia` · `bare:false` (الرأس/التذييل القديمة تبقى).
- القبول: `node tests/harness/syntax.js` ALL PASS · `node tests/harness/t_tool_charter.js` · `node tests/harness/t_modal_contract.js` · اختبارات الصفحات المعنيّة بالأسماء (`ls tests/harness | grep -iE "purchase"`) — اذكر ما اشتغل وما ما اشتغل (ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة») · العدّاد نقص.
- المزالق: النوافذ القديمة اللي بتنفتح بـz-index أعلى من 99000 بتغطّي GMTModal — اتركها إذا في نافذة تانية فوقها · `w.remove()` المنثور بمستمعين كثيرة: ابحث عنها كلّها بـ`grep -n "w.remove()"` بالدالّة · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04r
- العنوان: ترحيل نوافذ إدارة نقطة البيع إلى GMTModal (6 موقع)
- الملفّات: admin_pos.html · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tools/copy_caps.js
- الحجم: ص
- للجلسة: —
- الخطوات:
  1. المواقع (أرقام أسطر تقريبية — دوّر بالنمط `position:fixed;inset:0` بنفس الدالّة): `admin_pos.html` ← السطور 505 · 3194 · 4908 · 6825 · 7156 · 8061.
  2. الوصفة لكلّ نافذة (بدّل **بس** إنشاء الغلاف، وما تلمس محتواها): `var w = document.createElement('div'); … w.style.cssText='position:fixed;inset:0…'; … document.body.appendChild(w)` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> }); var w = M.el;` · كلّ `w.innerHTML = …` ⇒ `M.body.innerHTML = …` (أو `M.setBody(…)`) · كلّ `w.remove()` ⇒ `M.close()` · مستمعو الأحداث المعلّقين على `w` بيضلّوا (الفقع لـ`M.el`) · لو الكود بيعمل `appendChild(box)` على `w` ⇒ مرّر `body: box` بـ`open`.
  3. أضف `<script src="gmt-modal.js?v=…"></script>` بكلّ صفحة HTML بتحمّل ملفّات هالتذكرة (قبل أوّل ملفّ بيستعمل `GMTModal`) بنفس رقم `?v=` لأخواتها — الملفّات `.js` بتتحمّل من صفحاتها: ابحث `grep -l "<اسم الملفّ>.js" *.html` وأضف السطر لكلّ صفحة تحمّله.
  4. **تجاهل (لا ترحّل) وسجّل بـREPORT.md السبب:** عارض صور داكن (`background:rgba(4,6,10,…)`) · نوافذ الكاميرا/المسح (`getUserMedia`) · الشاشات الكاملة اللي بتخفي الصفحة (`data-full`) · شاشات البدء/الانتظار · أيّ موقع نصّه CSS داخل `<style>` أو سلسلة selector مو إنشاء نافذة.
  5. شغّل `node tools/copy_caps.js` قبل وبعد: عدّاد modal لازم ينقص بعدد ما رحّلت (اذكر الرقمين بـREPORT.md).
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · حذف أيّ id أو دالّة · ترحيل نافذة فيها `getUserMedia` · `bare:false` (الرأس/التذييل القديمة تبقى).
- القبول: `node tests/harness/syntax.js` ALL PASS · `node tests/harness/t_tool_charter.js` · `node tests/harness/t_modal_contract.js` · اختبارات الصفحات المعنيّة بالأسماء (`ls tests/harness | grep -iE "admin_pos"`) — اذكر ما اشتغل وما ما اشتغل (ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة») · العدّاد نقص.
- المزالق: النوافذ القديمة اللي بتنفتح بـz-index أعلى من 99000 بتغطّي GMTModal — اتركها إذا في نافذة تانية فوقها · `w.remove()` المنثور بمستمعين كثيرة: ابحث عنها كلّها بـ`grep -n "w.remove()"` بالدالّة · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04s
- العنوان: ترحيل نوافذ الجرد (الأولى) إلى GMTModal (8 موقع)
- الملفّات: inventory.html · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tools/copy_caps.js
- الحجم: و
- للجلسة: —
- الخطوات:
  1. المواقع (أرقام أسطر تقريبية — دوّر بالنمط `position:fixed;inset:0` بنفس الدالّة): `inventory.html` ← السطور 2285 · 2877 · 4031 · 4050 · 4991 · 5274 · 5318 · 5521.
  2. الوصفة لكلّ نافذة (بدّل **بس** إنشاء الغلاف، وما تلمس محتواها): `var w = document.createElement('div'); … w.style.cssText='position:fixed;inset:0…'; … document.body.appendChild(w)` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> }); var w = M.el;` · كلّ `w.innerHTML = …` ⇒ `M.body.innerHTML = …` (أو `M.setBody(…)`) · كلّ `w.remove()` ⇒ `M.close()` · مستمعو الأحداث المعلّقين على `w` بيضلّوا (الفقع لـ`M.el`) · لو الكود بيعمل `appendChild(box)` على `w` ⇒ مرّر `body: box` بـ`open`.
  3. أضف `<script src="gmt-modal.js?v=…"></script>` بكلّ صفحة HTML بتحمّل ملفّات هالتذكرة (قبل أوّل ملفّ بيستعمل `GMTModal`) بنفس رقم `?v=` لأخواتها — الملفّات `.js` بتتحمّل من صفحاتها: ابحث `grep -l "<اسم الملفّ>.js" *.html` وأضف السطر لكلّ صفحة تحمّله.
  4. **تجاهل (لا ترحّل) وسجّل بـREPORT.md السبب:** عارض صور داكن (`background:rgba(4,6,10,…)`) · نوافذ الكاميرا/المسح (`getUserMedia`) · الشاشات الكاملة اللي بتخفي الصفحة (`data-full`) · شاشات البدء/الانتظار · أيّ موقع نصّه CSS داخل `<style>` أو سلسلة selector مو إنشاء نافذة.
  5. شغّل `node tools/copy_caps.js` قبل وبعد: عدّاد modal لازم ينقص بعدد ما رحّلت (اذكر الرقمين بـREPORT.md).
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · حذف أيّ id أو دالّة · ترحيل نافذة فيها `getUserMedia` · `bare:false` (الرأس/التذييل القديمة تبقى).
- القبول: `node tests/harness/syntax.js` ALL PASS · `node tests/harness/t_tool_charter.js` · `node tests/harness/t_modal_contract.js` · اختبارات الصفحات المعنيّة بالأسماء (`ls tests/harness | grep -iE "inv"`) — اذكر ما اشتغل وما ما اشتغل (ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة») · العدّاد نقص.
- المزالق: النوافذ القديمة اللي بتنفتح بـz-index أعلى من 99000 بتغطّي GMTModal — اتركها إذا في نافذة تانية فوقها · `w.remove()` المنثور بمستمعين كثيرة: ابحث عنها كلّها بـ`grep -n "w.remove()"` بالدالّة · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04t
- العنوان: ترحيل نوافذ الجرد (الثانية) إلى GMTModal (8 موقع)
- الملفّات: inventory.html · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tools/copy_caps.js
- الحجم: و
- للجلسة: —
- الخطوات:
  1. المواقع (أرقام أسطر تقريبية — دوّر بالنمط `position:fixed;inset:0` بنفس الدالّة): `inventory.html` ← السطور 7471 · 7729 · 7928 · 8606 · 8675 · 11316 · 15711 · 17320.
  2. الوصفة لكلّ نافذة (بدّل **بس** إنشاء الغلاف، وما تلمس محتواها): `var w = document.createElement('div'); … w.style.cssText='position:fixed;inset:0…'; … document.body.appendChild(w)` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> }); var w = M.el;` · كلّ `w.innerHTML = …` ⇒ `M.body.innerHTML = …` (أو `M.setBody(…)`) · كلّ `w.remove()` ⇒ `M.close()` · مستمعو الأحداث المعلّقين على `w` بيضلّوا (الفقع لـ`M.el`) · لو الكود بيعمل `appendChild(box)` على `w` ⇒ مرّر `body: box` بـ`open`.
  3. أضف `<script src="gmt-modal.js?v=…"></script>` بكلّ صفحة HTML بتحمّل ملفّات هالتذكرة (قبل أوّل ملفّ بيستعمل `GMTModal`) بنفس رقم `?v=` لأخواتها — الملفّات `.js` بتتحمّل من صفحاتها: ابحث `grep -l "<اسم الملفّ>.js" *.html` وأضف السطر لكلّ صفحة تحمّله.
  4. **تجاهل (لا ترحّل) وسجّل بـREPORT.md السبب:** عارض صور داكن (`background:rgba(4,6,10,…)`) · نوافذ الكاميرا/المسح (`getUserMedia`) · الشاشات الكاملة اللي بتخفي الصفحة (`data-full`) · شاشات البدء/الانتظار · أيّ موقع نصّه CSS داخل `<style>` أو سلسلة selector مو إنشاء نافذة.
  5. شغّل `node tools/copy_caps.js` قبل وبعد: عدّاد modal لازم ينقص بعدد ما رحّلت (اذكر الرقمين بـREPORT.md).
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · حذف أيّ id أو دالّة · ترحيل نافذة فيها `getUserMedia` · `bare:false` (الرأس/التذييل القديمة تبقى).
- القبول: `node tests/harness/syntax.js` ALL PASS · `node tests/harness/t_tool_charter.js` · `node tests/harness/t_modal_contract.js` · اختبارات الصفحات المعنيّة بالأسماء (`ls tests/harness | grep -iE "inv"`) — اذكر ما اشتغل وما ما اشتغل (ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة») · العدّاد نقص.
- المزالق: النوافذ القديمة اللي بتنفتح بـz-index أعلى من 99000 بتغطّي GMTModal — اتركها إذا في نافذة تانية فوقها · `w.remove()` المنثور بمستمعين كثيرة: ابحث عنها كلّها بـ`grep -n "w.remove()"` بالدالّة · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04u
- العنوان: ترحيل نوافذ نقطة البيع (الأولى) إلى GMTModal (7 موقع)
- الملفّات: pos.html · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tools/copy_caps.js
- الحجم: و
- للجلسة: —
- الخطوات:
  1. المواقع (أرقام أسطر تقريبية — دوّر بالنمط `position:fixed;inset:0` بنفس الدالّة): `pos.html` ← السطور 1235 · 2378 · 2390 · 2456 · 3342 · 3456 · 4909.
  2. الوصفة لكلّ نافذة (بدّل **بس** إنشاء الغلاف، وما تلمس محتواها): `var w = document.createElement('div'); … w.style.cssText='position:fixed;inset:0…'; … document.body.appendChild(w)` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> }); var w = M.el;` · كلّ `w.innerHTML = …` ⇒ `M.body.innerHTML = …` (أو `M.setBody(…)`) · كلّ `w.remove()` ⇒ `M.close()` · مستمعو الأحداث المعلّقين على `w` بيضلّوا (الفقع لـ`M.el`) · لو الكود بيعمل `appendChild(box)` على `w` ⇒ مرّر `body: box` بـ`open`.
  3. أضف `<script src="gmt-modal.js?v=…"></script>` بكلّ صفحة HTML بتحمّل ملفّات هالتذكرة (قبل أوّل ملفّ بيستعمل `GMTModal`) بنفس رقم `?v=` لأخواتها — الملفّات `.js` بتتحمّل من صفحاتها: ابحث `grep -l "<اسم الملفّ>.js" *.html` وأضف السطر لكلّ صفحة تحمّله.
  4. **تجاهل (لا ترحّل) وسجّل بـREPORT.md السبب:** عارض صور داكن (`background:rgba(4,6,10,…)`) · نوافذ الكاميرا/المسح (`getUserMedia`) · الشاشات الكاملة اللي بتخفي الصفحة (`data-full`) · شاشات البدء/الانتظار · أيّ موقع نصّه CSS داخل `<style>` أو سلسلة selector مو إنشاء نافذة.
  5. شغّل `node tools/copy_caps.js` قبل وبعد: عدّاد modal لازم ينقص بعدد ما رحّلت (اذكر الرقمين بـREPORT.md).
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · حذف أيّ id أو دالّة · ترحيل نافذة فيها `getUserMedia` · `bare:false` (الرأس/التذييل القديمة تبقى).
- القبول: `node tests/harness/syntax.js` ALL PASS · `node tests/harness/t_tool_charter.js` · `node tests/harness/t_modal_contract.js` · اختبارات الصفحات المعنيّة بالأسماء (`ls tests/harness | grep -iE "pos"`) — اذكر ما اشتغل وما ما اشتغل (ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة») · العدّاد نقص.
- المزالق: النوافذ القديمة اللي بتنفتح بـz-index أعلى من 99000 بتغطّي GMTModal — اتركها إذا في نافذة تانية فوقها · `w.remove()` المنثور بمستمعين كثيرة: ابحث عنها كلّها بـ`grep -n "w.remove()"` بالدالّة · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04v
- العنوان: ترحيل نوافذ نقطة البيع (الثانية) إلى GMTModal (7 موقع)
- الملفّات: pos.html · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tools/copy_caps.js
- الحجم: و
- للجلسة: —
- الخطوات:
  1. المواقع (أرقام أسطر تقريبية — دوّر بالنمط `position:fixed;inset:0` بنفس الدالّة): `pos.html` ← السطور 5186 · 5347 · 5369 · 6319 · 6752 · 6947 · 7676.
  2. الوصفة لكلّ نافذة (بدّل **بس** إنشاء الغلاف، وما تلمس محتواها): `var w = document.createElement('div'); … w.style.cssText='position:fixed;inset:0…'; … document.body.appendChild(w)` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> }); var w = M.el;` · كلّ `w.innerHTML = …` ⇒ `M.body.innerHTML = …` (أو `M.setBody(…)`) · كلّ `w.remove()` ⇒ `M.close()` · مستمعو الأحداث المعلّقين على `w` بيضلّوا (الفقع لـ`M.el`) · لو الكود بيعمل `appendChild(box)` على `w` ⇒ مرّر `body: box` بـ`open`.
  3. أضف `<script src="gmt-modal.js?v=…"></script>` بكلّ صفحة HTML بتحمّل ملفّات هالتذكرة (قبل أوّل ملفّ بيستعمل `GMTModal`) بنفس رقم `?v=` لأخواتها — الملفّات `.js` بتتحمّل من صفحاتها: ابحث `grep -l "<اسم الملفّ>.js" *.html` وأضف السطر لكلّ صفحة تحمّله.
  4. **تجاهل (لا ترحّل) وسجّل بـREPORT.md السبب:** عارض صور داكن (`background:rgba(4,6,10,…)`) · نوافذ الكاميرا/المسح (`getUserMedia`) · الشاشات الكاملة اللي بتخفي الصفحة (`data-full`) · شاشات البدء/الانتظار · أيّ موقع نصّه CSS داخل `<style>` أو سلسلة selector مو إنشاء نافذة.
  5. شغّل `node tools/copy_caps.js` قبل وبعد: عدّاد modal لازم ينقص بعدد ما رحّلت (اذكر الرقمين بـREPORT.md).
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · حذف أيّ id أو دالّة · ترحيل نافذة فيها `getUserMedia` · `bare:false` (الرأس/التذييل القديمة تبقى).
- القبول: `node tests/harness/syntax.js` ALL PASS · `node tests/harness/t_tool_charter.js` · `node tests/harness/t_modal_contract.js` · اختبارات الصفحات المعنيّة بالأسماء (`ls tests/harness | grep -iE "pos"`) — اذكر ما اشتغل وما ما اشتغل (ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة») · العدّاد نقص.
- المزالق: النوافذ القديمة اللي بتنفتح بـz-index أعلى من 99000 بتغطّي GMTModal — اتركها إذا في نافذة تانية فوقها · `w.remove()` المنثور بمستمعين كثيرة: ابحث عنها كلّها بـ`grep -n "w.remove()"` بالدالّة · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04w
- العنوان: ترحيل نوافذ نقطة البيع (الثالثة) إلى GMTModal (7 موقع)
- الملفّات: pos.html · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tools/copy_caps.js
- الحجم: و
- للجلسة: —
- الخطوات:
  1. المواقع (أرقام أسطر تقريبية — دوّر بالنمط `position:fixed;inset:0` بنفس الدالّة): `pos.html` ← السطور 8046 · 8867 · 9570 · 10518 · 10844 · 11150 · 12816.
  2. الوصفة لكلّ نافذة (بدّل **بس** إنشاء الغلاف، وما تلمس محتواها): `var w = document.createElement('div'); … w.style.cssText='position:fixed;inset:0…'; … document.body.appendChild(w)` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> }); var w = M.el;` · كلّ `w.innerHTML = …` ⇒ `M.body.innerHTML = …` (أو `M.setBody(…)`) · كلّ `w.remove()` ⇒ `M.close()` · مستمعو الأحداث المعلّقين على `w` بيضلّوا (الفقع لـ`M.el`) · لو الكود بيعمل `appendChild(box)` على `w` ⇒ مرّر `body: box` بـ`open`.
  3. أضف `<script src="gmt-modal.js?v=…"></script>` بكلّ صفحة HTML بتحمّل ملفّات هالتذكرة (قبل أوّل ملفّ بيستعمل `GMTModal`) بنفس رقم `?v=` لأخواتها — الملفّات `.js` بتتحمّل من صفحاتها: ابحث `grep -l "<اسم الملفّ>.js" *.html` وأضف السطر لكلّ صفحة تحمّله.
  4. **تجاهل (لا ترحّل) وسجّل بـREPORT.md السبب:** عارض صور داكن (`background:rgba(4,6,10,…)`) · نوافذ الكاميرا/المسح (`getUserMedia`) · الشاشات الكاملة اللي بتخفي الصفحة (`data-full`) · شاشات البدء/الانتظار · أيّ موقع نصّه CSS داخل `<style>` أو سلسلة selector مو إنشاء نافذة.
  5. شغّل `node tools/copy_caps.js` قبل وبعد: عدّاد modal لازم ينقص بعدد ما رحّلت (اذكر الرقمين بـREPORT.md).
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` · حذف أيّ id أو دالّة · ترحيل نافذة فيها `getUserMedia` · `bare:false` (الرأس/التذييل القديمة تبقى).
- القبول: `node tests/harness/syntax.js` ALL PASS · `node tests/harness/t_tool_charter.js` · `node tests/harness/t_modal_contract.js` · اختبارات الصفحات المعنيّة بالأسماء (`ls tests/harness | grep -iE "pos"`) — اذكر ما اشتغل وما ما اشتغل (ما في متصفّح عندك: اكتب «ما تشغّل — ناطر فحص الجلسة») · العدّاد نقص.
- المزالق: النوافذ القديمة اللي بتنفتح بـz-index أعلى من 99000 بتغطّي GMTModal — اتركها إذا في نافذة تانية فوقها · `w.remove()` المنثور بمستمعين كثيرة: ابحث عنها كلّها بـ`grep -n "w.remove()"` بالدالّة · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

## ⑧ أسئلة للمالك (ما بتمنع)
١. تغيير شكل النوافذ شوي (رأس وتذييل موحّدين) مقبول؟ — **الموصى به:** إي (نفس الألوان والأيقونات، بس ثابتة الرأس والتذييل).
٢. نبدأ ترحيل مين أوّل؟ — **الموصى به:** `purchase.html` (٩) ثمّ `admin_pos.html` (٩) ثمّ `store.html` (٦) — أقلّ مخاطرة قبل pos.

## ⑨ المخاطر
- نوافذ pos فيها ماسح/كاميرا/لوحة مفاتيح مخصّصة ⇐ ما تنرحّل إلا بعد `t_modal_small_screen` وبأيد الجلسة (متصفّح).
- التكديس مع `GMTAsk`/`gmt-back` ⇐ اختبار صريح.
- كلّ ترحيل بينزل `copy_caps.json` ⇐ تعارض بين تذاكر موازية ⇐ الجلسة بتنزّل السقف عند الدمج، مو العامل.
