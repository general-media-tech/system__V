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

## ⑧ أسئلة للمالك (ما بتمنع)
١. تغيير شكل النوافذ شوي (رأس وتذييل موحّدين) مقبول؟ — **الموصى به:** إي (نفس الألوان والأيقونات، بس ثابتة الرأس والتذييل).
٢. نبدأ ترحيل مين أوّل؟ — **الموصى به:** `purchase.html` (٩) ثمّ `admin_pos.html` (٩) ثمّ `store.html` (٦) — أقلّ مخاطرة قبل pos.

## ⑨ المخاطر
- نوافذ pos فيها ماسح/كاميرا/لوحة مفاتيح مخصّصة ⇐ ما تنرحّل إلا بعد `t_modal_small_screen` وبأيد الجلسة (متصفّح).
- التكديس مع `GMTAsk`/`gmt-back` ⇐ اختبار صريح.
- كلّ ترحيل بينزل `copy_caps.json` ⇐ تعارض بين تذاكر موازية ⇐ الجلسة بتنزّل السقف عند الدمج، مو العامل.
