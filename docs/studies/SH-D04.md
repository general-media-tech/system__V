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
- العنوان: ترحيل نوافذ المشتريات والشحن الصغيرة إلى GMTModal (11 موقع — مدقَّق؛ 1 مستثنى)
- الملفّات: gmt-podocs.js · gmt-poreports.js · gmt-poship.js · gmt-suppliers.js · gmt-carrierstmt.js · gmt-order-to-invoice.js · gmt-mufti-bank.js · gmt-reconcile.js · gmt-inbound.js · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tests/harness/syntax.js · tests/harness/t_tool_charter.js · tests/harness/t_copy_caps.js · tests/harness/copy_caps.json · tools/copy_caps.js · tools/pkg_gate.js · docs/studies/SH-D04_sites.json · docs/studies/SH-D04_تشغيل_الاختبارات.md · quote.html
- الحجم: و
- للجلسة: —
- الخطوات:
  0. **شرط مسبق (الجلسة تنفّذه قبل التسليم):** تحميل `gmt-modal.js` من `gmt-core.js` + `sw.js` (P0). ما تضيف `<script>` بأيّ صفحة.
  1. **المواقع المرحَّلة — بالضبط 11، لا أكثر ولا أقلّ** (ابحث بالدالّة/الـid لا بالرقم):
     - `gmt-podocs.js` سطر 142 (تقريبي — الأصل: النمط) · دالّة/موضع: panel · id قديم: بلا id
     - `gmt-poreports.js` سطر 167 (تقريبي — الأصل: النمط) · دالّة/موضع: open · id قديم: بلا id
     - `gmt-poship.js` سطر 302 (تقريبي — الأصل: النمط) · دالّة/موضع: form (تسليم DPD/ DHL) · id قديم: بلا id
     - `gmt-poship.js` سطر 406 (تقريبي — الأصل: النمط) · دالّة/موضع: open (القائمة) · id قديم: بلا id
     - `gmt-suppliers.js` سطر 123 (تقريبي — الأصل: النمط) · دالّة/موضع: open · id قديم: gmt-suppliers
     - `gmt-carrierstmt.js` سطر 71 (تقريبي — الأصل: النمط) · دالّة/موضع: open · id قديم: gmt-carrier
     - `gmt-order-to-invoice.js` سطر 171 (تقريبي — الأصل: النمط) · دالّة/موضع: open (host) · id قديم: gmt-o2i
     - `gmt-mufti-bank.js` سطر 152 (تقريبي — الأصل: النمط) · دالّة/موضع: openManager · id قديم: mufti-bank-ov
     - `gmt-reconcile.js` سطر 76 (تقريبي — الأصل: النمط) · دالّة/موضع: offerLossReason · id قديم: gmt-rc-loss
     - `gmt-inbound.js` سطر 194 (تقريبي — الأصل: النمط) · دالّة/موضع: freeWin · id قديم: gmt-inwin
     - `gmt-inbound.js` سطر 1166 (تقريبي — الأصل: النمط) · دالّة/موضع: open · id قديم: gmt-inbound
  2. الوصفة لكلّ موقع (بدّل **بس** إنشاء الغلاف، وما تلمس محتواه): إنشاء العنصر + `style.cssText='position:fixed;inset:0…'` + `appendChild` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> });` وسمِّ المتغيّر القديم (`w`/`ov`/…) = `M.el` · كلّ `X.innerHTML = …` ⇒ `M.body.innerHTML = …` · كلّ `X.remove()` ⇒ `M.close()` · لو الكود بيعمل `appendChild(box)` على الغلاف ⇒ مرّر `body: box`.
  3. **ممنوع إضافة `<script src="gmt-modal.js">` لأيّ صفحة** (الصفحات خارج نطاقك؛ التحميل بالمكوّن المركزي).
  4. **مستثنى — لا تلمسه (لا يُحسَب منفَّذاً)، 1 موقع:**
     - `gmt-inbound.js:277` · X2 · عارض إيصال الشحن (صورة/PDF) خلفية rgba(0,0,0,.8)
  5. شغّل `node reference/tools/pkg_gate.js --selftest` ثمّ `node reference/tools/pkg_gate.js --tickets SH-D04i` (البوّابة الرسميّة بلا متصفّح: صياغة + عدّ الأنماط + `bare:true` + عدم لمس المستثنى + ما في ملفّ خارج المسموح) وانسخ مخرجاتها بـREPORT.md مع `--report`.
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` أو أيّ صفحة HTML خارج `الملفّات:` · حذف أيّ id أو دالّة · ترحيل موقع مستثنى أو اختراع موقع بديل · `bare:false` · وضع أعداد تقديرية بالتقرير.
- القبول: `pkg_gate.js --tickets SH-D04i` GATE OK (العدد = 11 بالضبط) · `node tests/harness/syntax.js` ALL PASS إن توفّر ·  اختبارات المتصفّح (`t_modal_contract` + `ls tests/harness | grep -iE "popay|poship|suppliers|carrier|inbound|reconcile|mufti"`) تنفّذها الجلسة بعد التسليم — اكتب «ما تشغّل — ناطر فحص الجلسة» · REPORT.md فيه جدول لكلّ موقع (ملفّ · دالّة · id · قبل/بعد).
- المزالق: GMTModal فوق z-index القديم — لا تغيّر z-index المحتوى · `X.remove()` المنثور: ابحث `grep -n "<متغيّر>.remove()"` بالدالّة كلّها · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04j
- العنوان: ترحيل نوافذ أدوات JS المشتركة الصغيرة إلى GMTModal (10 موقع — مدقَّق؛ 5 مستثنى)
- الملفّات: gmt-endpoint.js · gmt-enrich-queue.js · gmt-oplog.js · gmt-phomemo.js · gmt-sticker.js · gmt-tools.js · gmt-nofab.js · gmt-logpanel.js · gmt-undo.js · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tests/harness/syntax.js · tests/harness/t_tool_charter.js · tests/harness/t_copy_caps.js · tests/harness/copy_caps.json · tools/copy_caps.js · tools/pkg_gate.js · docs/studies/SH-D04_sites.json · docs/studies/SH-D04_تشغيل_الاختبارات.md · quote.html
- الحجم: و
- للجلسة: —
- الخطوات:
  0. **شرط مسبق (الجلسة تنفّذه قبل التسليم):** تحميل `gmt-modal.js` من `gmt-core.js` + `sw.js` (P0). ما تضيف `<script>` بأيّ صفحة.
  1. **المواقع المرحَّلة — بالضبط 10، لا أكثر ولا أقلّ** (ابحث بالدالّة/الـid لا بالرقم):
     - `gmt-endpoint.js` سطر 242 (تقريبي — الأصل: النمط) · دالّة/موضع: prompt_ · id قديم: بلا id
     - `gmt-enrich-queue.js` سطر 534 (تقريبي — الأصل: النمط) · دالّة/موضع: open · id قديم: gmt-enrich-q
     - `gmt-enrich-queue.js` سطر 586 (تقريبي — الأصل: النمط) · دالّة/موضع: pick · id قديم: gmt-enrich-pick
     - `gmt-oplog.js` سطر 452 (تقريبي — الأصل: النمط) · دالّة/موضع: open · id قديم: gmt-oplog-ov
     - `gmt-phomemo.js` سطر 124 (تقريبي — الأصل: النمط) · دالّة/موضع: open · id قديم: gmt-pm
     - `gmt-sticker.js` سطر 239 (تقريبي — الأصل: النمط) · دالّة/موضع: open · id قديم: gmt-sticker
     - `gmt-tools.js` سطر 398 (تقريبي — الأصل: النمط) · دالّة/موضع: openSearch · id قديم: gmt-tsearch
     - `gmt-nofab.js` سطر 128 (تقريبي — الأصل: النمط) · دالّة/موضع: openTools · id قديم: gmt-tools-sheet
     - `gmt-logpanel.js` سطر 26 (تقريبي — الأصل: النمط) · دالّة/موضع: open · id قديم: gmt-logpanel
     - `gmt-undo.js` سطر 37 (تقريبي — الأصل: النمط) · دالّة/موضع: panel · id قديم: gmt-undo-panel
  2. الوصفة لكلّ موقع (بدّل **بس** إنشاء الغلاف، وما تلمس محتواه): إنشاء العنصر + `style.cssText='position:fixed;inset:0…'` + `appendChild` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> });` وسمِّ المتغيّر القديم (`w`/`ov`/…) = `M.el` · كلّ `X.innerHTML = …` ⇒ `M.body.innerHTML = …` · كلّ `X.remove()` ⇒ `M.close()` · لو الكود بيعمل `appendChild(box)` على الغلاف ⇒ مرّر `body: box`.
  3. **ممنوع إضافة `<script src="gmt-modal.js">` لأيّ صفحة** (الصفحات خارج نطاقك؛ التحميل بالمكوّن المركزي).
  4. **مستثنى — لا تلمسه (لا يُحسَب منفَّذاً)، 5 موقع:**
     - `gmt-enrich.js:343` · X2 · عارض صور داكن rgba(4,6,10,.86)
     - `gmt-lens.js:347` · X2 · معرض صور داكن rgba(2,6,23,.92) باختيار «هذا هو»
     - `gmt-mycust.js:46` · X5 · الجذر (سطر 152) مسجَّل أصلاً data-gmt-modal؛ السطر المعنيّ طبقة داخل قالب innerHTML لا إنشاء غلاف
     - `gmt-pwa.js:309` · X1 · شاشة نجاح عابرة تُغلق تلقائياً وموسومة data-gmt-modal="static"
     - `gmt-warmup.js:199` · X1 · شاشة انتظار/تسخين
  5. شغّل `node reference/tools/pkg_gate.js --selftest` ثمّ `node reference/tools/pkg_gate.js --tickets SH-D04j` (البوّابة الرسميّة بلا متصفّح: صياغة + عدّ الأنماط + `bare:true` + عدم لمس المستثنى + ما في ملفّ خارج المسموح) وانسخ مخرجاتها بـREPORT.md مع `--report`.
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` أو أيّ صفحة HTML خارج `الملفّات:` · حذف أيّ id أو دالّة · ترحيل موقع مستثنى أو اختراع موقع بديل · `bare:false` · وضع أعداد تقديرية بالتقرير.
- القبول: `pkg_gate.js --tickets SH-D04j` GATE OK (العدد = 10 بالضبط) · `node tests/harness/syntax.js` ALL PASS إن توفّر ·  اختبارات المتصفّح (`t_modal_contract` + `ls tests/harness | grep -iE "enrich|lens|sticker|phomemo|oplog|logpanel"`) تنفّذها الجلسة بعد التسليم — اكتب «ما تشغّل — ناطر فحص الجلسة» · REPORT.md فيه جدول لكلّ موقع (ملفّ · دالّة · id · قبل/بعد).
- المزالق: GMTModal فوق z-index القديم — لا تغيّر z-index المحتوى · `X.remove()` المنثور: ابحث `grep -n "<متغيّر>.remove()"` بالدالّة كلّها · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04k
- العنوان: ترحيل صفحات الأدوات والفحص الصغيرة (نافذة وحدة بالصفحة) إلى GMTModal — **٠ موقع قابل للترحيل (تدقيق 13 موقع: كلّها مستثناة)**
- الملفّات: —
- للقراءة: docs/studies/SH-D04_sites.json
- الحجم: —
- للجلسة: أُغلقت بالتدقيق — لا مواقع مؤهّلة (٠ من 13): ١٢ شاشة بدء `gmt-first-splash` مستثناة بنصّ القاعدة + `central_inspector.html:58` محدّد CSS ثابت — أُغلقت بالتدقيق ولا تُسلَّم للمنفّذ. ما تُحسَب منفَّذة ولا تُحوَّل لـGMTModal لتكميل العدد.
- الخطوات:
  1. مستثنى — `backup.html` · دالّة/موضع: — · id قديم: gmt-first-splash ← شاشة بدء/انتظار/تحميل/نجاح عابرة (مستثناة بنصّ القاعدة) (شاشة البدء gmt-first-splash)
  2. مستثنى — `center.html` · دالّة/موضع: — · id قديم: gmt-first-splash ← شاشة بدء/انتظار/تحميل/نجاح عابرة (مستثناة بنصّ القاعدة) (شاشة البدء gmt-first-splash)
  3. مستثنى — `central_inspector.html` · دالّة/موضع: — · id قديم: بلا id ← ليست إنشاء نافذة ديناميكياً: CSS داخل <style> · markup ثابت بالصفحة · قالب innerHTML (مستثناة بنصّ القاعدة) (سطر CSS داخل <style> لـ#gmt-inspect-hub (ليس إنشاء نافذة))
  4. مستثنى — `check.html` · دالّة/موضع: — · id قديم: بلا id ← رقم/سطر خاطئ بالخطّة الأصليّة أو عنصر مو نافذة (حاوية pointer-events:none) (السطر 37 وسم <script src> — الموقع الوحيد بالصفحة السطر 50: شاشة البدء gmt-first-splash)
  5. مستثنى — `deal.html` · دالّة/موضع: — · id قديم: gmt-first-splash ← شاشة بدء/انتظار/تحميل/نجاح عابرة (مستثناة بنصّ القاعدة) (شاشة البدء gmt-first-splash)
  6. مستثنى — `full_docs.html` · دالّة/موضع: — · id قديم: gmt-first-splash ← شاشة بدء/انتظار/تحميل/نجاح عابرة (مستثناة بنصّ القاعدة) (شاشة البدء gmt-first-splash)
  7. مستثنى — `guard_bots.html` · دالّة/موضع: — · id قديم: بلا id ← رقم/سطر خاطئ بالخطّة الأصليّة أو عنصر مو نافذة (حاوية pointer-events:none) (السطر 51 قاعدة CSS .empty — الموقع الوحيد بالصفحة السطر 64: شاشة البدء gmt-first-splash)
  8. مستثنى — `guard_bots_19.html` · دالّة/موضع: — · id قديم: بلا id ← رقم/سطر خاطئ بالخطّة الأصليّة أو عنصر مو نافذة (حاوية pointer-events:none) (السطر 48 قاعدة CSS .empty — الموقع الوحيد بالصفحة السطر 61: شاشة البدء gmt-first-splash)
  9. مستثنى — `system_tools.html` · دالّة/موضع: — · id قديم: gmt-first-splash ← شاشة بدء/انتظار/تحميل/نجاح عابرة (مستثناة بنصّ القاعدة) (شاشة البدء gmt-first-splash)
  10. مستثنى — `user_guide.html` · دالّة/موضع: — · id قديم: gmt-first-splash ← شاشة بدء/انتظار/تحميل/نجاح عابرة (مستثناة بنصّ القاعدة) (شاشة البدء gmt-first-splash)
  11. مستثنى — `سجل_العمليات.html` · دالّة/موضع: — · id قديم: gmt-first-splash ← شاشة بدء/انتظار/تحميل/نجاح عابرة (مستثناة بنصّ القاعدة) (شاشة البدء gmt-first-splash)
  12. مستثنى — `شو_الجديد.html` · دالّة/موضع: — · id قديم: gmt-first-splash ← شاشة بدء/انتظار/تحميل/نجاح عابرة (مستثناة بنصّ القاعدة) (شاشة البدء gmt-first-splash)
  13. مستثنى — `labels.html` · دالّة/موضع: — · id قديم: gmt-first-splash ← شاشة بدء/انتظار/تحميل/نجاح عابرة (مستثناة بنصّ القاعدة) (شاشة البدء gmt-first-splash)
- ممنوع: ترحيل أيّ موقع منها · اختراع مواقع بديلة.
- القبول: —
- المزالق: —

### SH-D04l
- العنوان: ترحيل صفحات إدارة صغيرة إلى GMTModal (3 موقع — مدقَّق؛ 10 مستثنى)
- الملفّات: الأمان_والمستخدمون.html · admin_store.html · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tests/harness/syntax.js · tests/harness/t_tool_charter.js · tests/harness/t_copy_caps.js · tests/harness/copy_caps.json · tools/copy_caps.js · tools/pkg_gate.js · docs/studies/SH-D04_sites.json · docs/studies/SH-D04_تشغيل_الاختبارات.md · quote.html
- الحجم: و
- للجلسة: —
- الخطوات:
  0. **شرط مسبق (الجلسة تنفّذه قبل التسليم):** تحميل `gmt-modal.js` من `gmt-core.js` + `sw.js` (P0). ما تضيف `<script>` بأيّ صفحة.
  1. **المواقع المرحَّلة — بالضبط 3، لا أكثر ولا أقلّ** (ابحث بالدالّة/الـid لا بالرقم):
     - `الأمان_والمستخدمون.html` سطر 802 (تقريبي — الأصل: النمط) · دالّة/موضع: openProfile · id قديم: u-prof
     - `الأمان_والمستخدمون.html` سطر 868 (تقريبي — الأصل: النمط) · دالّة/موضع: openPerms · id قديم: بلا id
     - `admin_store.html` سطر 3241 (تقريبي — الأصل: النمط) · دالّة/موضع: openMergeProducts · id قديم: merge-modal
  2. الوصفة لكلّ موقع (بدّل **بس** إنشاء الغلاف، وما تلمس محتواه): إنشاء العنصر + `style.cssText='position:fixed;inset:0…'` + `appendChild` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> });` وسمِّ المتغيّر القديم (`w`/`ov`/…) = `M.el` · كلّ `X.innerHTML = …` ⇒ `M.body.innerHTML = …` · كلّ `X.remove()` ⇒ `M.close()` · لو الكود بيعمل `appendChild(box)` على الغلاف ⇒ مرّر `body: box`.
  3. **ممنوع إضافة `<script src="gmt-modal.js">` لأيّ صفحة** (الصفحات خارج نطاقك؛ التحميل بالمكوّن المركزي).
  4. **مستثنى — لا تلمسه (لا يُحسَب منفَّذاً)، 10 موقع:**
     - `home.html:274` · X1 · شاشة البدء gmt-first-splash
     - `bridge.html:158` · X1 · شاشة البدء gmt-first-splash
     - `admin_site.html:344` · X1 · شاشة البدء gmt-first-splash
     - `admin_sovereign.html:90` · X1 · شاشة البدء gmt-first-splash
     - `guarantee_admin.html:33` · X1 · شاشة البدء gmt-first-splash
     - `admin_store.html:606` · X1 · شاشة البدء gmt-first-splash
     - `guarantee_admin.html:68` · X5 · شاشة قفل ثابتة بالـHTML (بوّابة كلمة سر) — ليست إنشاء ديناميكياً
     - `store.html:2493` · X8 · حاوية القائمة الجانبيّة pointer-events:none — ليست نافذة
     - `store.html:2533` · X7 · تُنشأ مخفيّة (display:none) وتُغلق بـdisplay:none
     - `track_order.html:761` · X2 · عارض إيصال خلفية rgba(0,0,0,.8)
  5. شغّل `node reference/tools/pkg_gate.js --selftest` ثمّ `node reference/tools/pkg_gate.js --tickets SH-D04l` (البوّابة الرسميّة بلا متصفّح: صياغة + عدّ الأنماط + `bare:true` + عدم لمس المستثنى + ما في ملفّ خارج المسموح) وانسخ مخرجاتها بـREPORT.md مع `--report`.
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` أو أيّ صفحة HTML خارج `الملفّات:` · حذف أيّ id أو دالّة · ترحيل موقع مستثنى أو اختراع موقع بديل · `bare:false` · وضع أعداد تقديرية بالتقرير.
- القبول: `pkg_gate.js --tickets SH-D04l` GATE OK (العدد = 3 بالضبط) · `node tests/harness/syntax.js` ALL PASS إن توفّر ·  اختبارات المتصفّح (`t_modal_contract` + `ls tests/harness | grep -iE "home|store|track|guarantee|sovereign"`) تنفّذها الجلسة بعد التسليم — اكتب «ما تشغّل — ناطر فحص الجلسة» · REPORT.md فيه جدول لكلّ موقع (ملفّ · دالّة · id · قبل/بعد).
- المزالق: GMTModal فوق z-index القديم — لا تغيّر z-index المحتوى · `X.remove()` المنثور: ابحث `grep -n "<متغيّر>.remove()"` بالدالّة كلّها · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04m
- العنوان: ترحيل نوافذ الدماغ إلى GMTModal (4 موقع — مدقَّق؛ 0 مستثنى)
- الملفّات: gmt-brain.js · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tests/harness/syntax.js · tests/harness/t_tool_charter.js · tests/harness/t_copy_caps.js · tests/harness/copy_caps.json · tools/copy_caps.js · tools/pkg_gate.js · docs/studies/SH-D04_sites.json · docs/studies/SH-D04_تشغيل_الاختبارات.md · quote.html
- الحجم: و
- للجلسة: —
- الخطوات:
  0. **شرط مسبق (الجلسة تنفّذه قبل التسليم):** تحميل `gmt-modal.js` من `gmt-core.js` + `sw.js` (P0). ما تضيف `<script>` بأيّ صفحة.
  1. **المواقع المرحَّلة — بالضبط 4، لا أكثر ولا أقلّ** (ابحث بالدالّة/الـid لا بالرقم):
     - `gmt-brain.js` سطر 749 (تقريبي — الأصل: النمط) · دالّة/موضع: productImportDialog · id قديم: بلا id
     - `gmt-brain.js` سطر 1101 (تقريبي — الأصل: النمط) · دالّة/موضع: kbPanel · id قديم: بلا id
     - `gmt-brain.js` سطر 1136 (تقريبي — الأصل: النمط) · دالّة/موضع: brainLogPanel · id قديم: gb-blog
     - `gmt-brain.js` سطر 1362 (تقريبي — الأصل: النمط) · دالّة/موضع: openPanel · id قديم: gmt-brain-panel
  2. الوصفة لكلّ موقع (بدّل **بس** إنشاء الغلاف، وما تلمس محتواه): إنشاء العنصر + `style.cssText='position:fixed;inset:0…'` + `appendChild` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> });` وسمِّ المتغيّر القديم (`w`/`ov`/…) = `M.el` · كلّ `X.innerHTML = …` ⇒ `M.body.innerHTML = …` · كلّ `X.remove()` ⇒ `M.close()` · لو الكود بيعمل `appendChild(box)` على الغلاف ⇒ مرّر `body: box`.
  3. **ممنوع إضافة `<script src="gmt-modal.js">` لأيّ صفحة** (الصفحات خارج نطاقك؛ التحميل بالمكوّن المركزي).
  4. **مستثنى — لا تلمسه (لا يُحسَب منفَّذاً)، 0 موقع:**
     - (لا شيء)
  5. شغّل `node reference/tools/pkg_gate.js --selftest` ثمّ `node reference/tools/pkg_gate.js --tickets SH-D04m` (البوّابة الرسميّة بلا متصفّح: صياغة + عدّ الأنماط + `bare:true` + عدم لمس المستثنى + ما في ملفّ خارج المسموح) وانسخ مخرجاتها بـREPORT.md مع `--report`.
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` أو أيّ صفحة HTML خارج `الملفّات:` · حذف أيّ id أو دالّة · ترحيل موقع مستثنى أو اختراع موقع بديل · `bare:false` · وضع أعداد تقديرية بالتقرير.
- القبول: `pkg_gate.js --tickets SH-D04m` GATE OK (العدد = 4 بالضبط) · `node tests/harness/syntax.js` ALL PASS إن توفّر ·  اختبارات المتصفّح (`t_modal_contract` + `ls tests/harness | grep -iE "brain"`) تنفّذها الجلسة بعد التسليم — اكتب «ما تشغّل — ناطر فحص الجلسة» · REPORT.md فيه جدول لكلّ موقع (ملفّ · دالّة · id · قبل/بعد).
- المزالق: GMTModal فوق z-index القديم — لا تغيّر z-index المحتوى · `X.remove()` المنثور: ابحث `grep -n "<متغيّر>.remove()"` بالدالّة كلّها · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04n
- العنوان: ترحيل نوافذ gmt-staff.js (الأولى) إلى GMTModal (1 موقع — مدقَّق؛ 4 مستثنى)
- الملفّات: gmt-staff.js · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tests/harness/syntax.js · tests/harness/t_tool_charter.js · tests/harness/t_copy_caps.js · tests/harness/copy_caps.json · tools/copy_caps.js · tools/pkg_gate.js · docs/studies/SH-D04_sites.json · docs/studies/SH-D04_تشغيل_الاختبارات.md · quote.html
- الحجم: و
- للجلسة: —
- الخطوات:
  0. **شرط مسبق (الجلسة تنفّذه قبل التسليم):** تحميل `gmt-modal.js` من `gmt-core.js` + `sw.js` (P0). ما تضيف `<script>` بأيّ صفحة.
  1. **المواقع المرحَّلة — بالضبط 1، لا أكثر ولا أقلّ** (ابحث بالدالّة/الـid لا بالرقم):
     - `gmt-staff.js` سطر 3354 (تقريبي — الأصل: النمط) · دالّة/موضع: open · id قديم: intg-ov
  2. الوصفة لكلّ موقع (بدّل **بس** إنشاء الغلاف، وما تلمس محتواه): إنشاء العنصر + `style.cssText='position:fixed;inset:0…'` + `appendChild` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> });` وسمِّ المتغيّر القديم (`w`/`ov`/…) = `M.el` · كلّ `X.innerHTML = …` ⇒ `M.body.innerHTML = …` · كلّ `X.remove()` ⇒ `M.close()` · لو الكود بيعمل `appendChild(box)` على الغلاف ⇒ مرّر `body: box`.
  3. **ممنوع إضافة `<script src="gmt-modal.js">` لأيّ صفحة** (الصفحات خارج نطاقك؛ التحميل بالمكوّن المركزي).
  4. **مستثنى — لا تلمسه (لا يُحسَب منفَّذاً)، 4 موقع:**
     - `gmt-staff.js:698` · X9 · لوحة فاحص/مراقب داكنة rgba(4,6,10,…)
     - `gmt-staff.js:1710` · X9 · لوحة فاحص/مراقب داكنة rgba(4,6,10,…)
     - `gmt-staff.js:2299` · X9 · لوحة فاحص/مراقب داكنة rgba(4,6,10,…)
     - `gmt-staff.js:2728` · X9 · لوحة فاحص/مراقب داكنة rgba(4,6,10,…)
  5. شغّل `node reference/tools/pkg_gate.js --selftest` ثمّ `node reference/tools/pkg_gate.js --tickets SH-D04n` (البوّابة الرسميّة بلا متصفّح: صياغة + عدّ الأنماط + `bare:true` + عدم لمس المستثنى + ما في ملفّ خارج المسموح) وانسخ مخرجاتها بـREPORT.md مع `--report`.
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` أو أيّ صفحة HTML خارج `الملفّات:` · حذف أيّ id أو دالّة · ترحيل موقع مستثنى أو اختراع موقع بديل · `bare:false` · وضع أعداد تقديرية بالتقرير.
- القبول: `pkg_gate.js --tickets SH-D04n` GATE OK (العدد = 1 بالضبط) · `node tests/harness/syntax.js` ALL PASS إن توفّر ·  اختبارات المتصفّح (`t_modal_contract` + `ls tests/harness | grep -iE "staff|cust"`) تنفّذها الجلسة بعد التسليم — اكتب «ما تشغّل — ناطر فحص الجلسة» · REPORT.md فيه جدول لكلّ موقع (ملفّ · دالّة · id · قبل/بعد).
- المزالق: GMTModal فوق z-index القديم — لا تغيّر z-index المحتوى · `X.remove()` المنثور: ابحث `grep -n "<متغيّر>.remove()"` بالدالّة كلّها · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04o
- العنوان: ترحيل نوافذ gmt-staff.js (الباقي) إلى GMTModal (4 موقع — مدقَّق؛ 0 مستثنى)
- الملفّات: gmt-staff.js · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tests/harness/syntax.js · tests/harness/t_tool_charter.js · tests/harness/t_copy_caps.js · tests/harness/copy_caps.json · tools/copy_caps.js · tools/pkg_gate.js · docs/studies/SH-D04_sites.json · docs/studies/SH-D04_تشغيل_الاختبارات.md · quote.html
- الحجم: و
- للجلسة: —
- الخطوات:
  0. **شرط مسبق (الجلسة تنفّذه قبل التسليم):** تحميل `gmt-modal.js` من `gmt-core.js` + `sw.js` (P0). ما تضيف `<script>` بأيّ صفحة.
  1. **المواقع المرحَّلة — بالضبط 4، لا أكثر ولا أقلّ** (ابحث بالدالّة/الـid لا بالرقم):
     - `gmt-staff.js` سطر 3874 (تقريبي — الأصل: النمط) · دالّة/موضع: render · id قديم: settl-ov
     - `gmt-staff.js` سطر 4549 (تقريبي — الأصل: النمط) · دالّة/موضع: dialog · id قديم: st-dlg
     - `gmt-staff.js` سطر 6928 (تقريبي — الأصل: النمط) · دالّة/موضع: openReport · id قديم: بلا id
     - `gmt-staff.js` سطر 7026 (تقريبي — الأصل: النمط) · دالّة/موضع: open · id قديم: gmt-cl-ov
  2. الوصفة لكلّ موقع (بدّل **بس** إنشاء الغلاف، وما تلمس محتواه): إنشاء العنصر + `style.cssText='position:fixed;inset:0…'` + `appendChild` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> });` وسمِّ المتغيّر القديم (`w`/`ov`/…) = `M.el` · كلّ `X.innerHTML = …` ⇒ `M.body.innerHTML = …` · كلّ `X.remove()` ⇒ `M.close()` · لو الكود بيعمل `appendChild(box)` على الغلاف ⇒ مرّر `body: box`.
  3. **ممنوع إضافة `<script src="gmt-modal.js">` لأيّ صفحة** (الصفحات خارج نطاقك؛ التحميل بالمكوّن المركزي).
  4. **مستثنى — لا تلمسه (لا يُحسَب منفَّذاً)، 0 موقع:**
     - (لا شيء)
  5. شغّل `node reference/tools/pkg_gate.js --selftest` ثمّ `node reference/tools/pkg_gate.js --tickets SH-D04o` (البوّابة الرسميّة بلا متصفّح: صياغة + عدّ الأنماط + `bare:true` + عدم لمس المستثنى + ما في ملفّ خارج المسموح) وانسخ مخرجاتها بـREPORT.md مع `--report`.
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` أو أيّ صفحة HTML خارج `الملفّات:` · حذف أيّ id أو دالّة · ترحيل موقع مستثنى أو اختراع موقع بديل · `bare:false` · وضع أعداد تقديرية بالتقرير.
- القبول: `pkg_gate.js --tickets SH-D04o` GATE OK (العدد = 4 بالضبط) · `node tests/harness/syntax.js` ALL PASS إن توفّر ·  اختبارات المتصفّح (`t_modal_contract` + `ls tests/harness | grep -iE "staff"`) تنفّذها الجلسة بعد التسليم — اكتب «ما تشغّل — ناطر فحص الجلسة» · REPORT.md فيه جدول لكلّ موقع (ملفّ · دالّة · id · قبل/بعد).
- المزالق: GMTModal فوق z-index القديم — لا تغيّر z-index المحتوى · `X.remove()` المنثور: ابحث `grep -n "<متغيّر>.remove()"` بالدالّة كلّها · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04p
- العنوان: ترحيل نوافذ الأوردرات إلى GMTModal (3 موقع — مدقَّق؛ 2 مستثنى)
- الملفّات: orders.html · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tests/harness/syntax.js · tests/harness/t_tool_charter.js · tests/harness/t_copy_caps.js · tests/harness/copy_caps.json · tools/copy_caps.js · tools/pkg_gate.js · docs/studies/SH-D04_sites.json · docs/studies/SH-D04_تشغيل_الاختبارات.md · quote.html
- الحجم: و
- للجلسة: —
- الخطوات:
  0. **شرط مسبق (الجلسة تنفّذه قبل التسليم):** تحميل `gmt-modal.js` من `gmt-core.js` + `sw.js` (P0). ما تضيف `<script>` بأيّ صفحة.
  1. **المواقع المرحَّلة — بالضبط 3، لا أكثر ولا أقلّ** (ابحث بالدالّة/الـid لا بالرقم):
     - `orders.html` سطر 2293 (تقريبي — الأصل: النمط) · دالّة/موضع: officesPanel · id قديم: officesPanel
     - `orders.html` سطر 11014 (تقريبي — الأصل: النمط) · دالّة/موضع: go · id قديم: gmt-linked-sheet
     - `orders.html` سطر 11507 (تقريبي — الأصل: النمط) · دالّة/موضع: returnsReport · id قديم: ret-report
  2. الوصفة لكلّ موقع (بدّل **بس** إنشاء الغلاف، وما تلمس محتواه): إنشاء العنصر + `style.cssText='position:fixed;inset:0…'` + `appendChild` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> });` وسمِّ المتغيّر القديم (`w`/`ov`/…) = `M.el` · كلّ `X.innerHTML = …` ⇒ `M.body.innerHTML = …` · كلّ `X.remove()` ⇒ `M.close()` · لو الكود بيعمل `appendChild(box)` على الغلاف ⇒ مرّر `body: box`.
  3. **ممنوع إضافة `<script src="gmt-modal.js">` لأيّ صفحة** (الصفحات خارج نطاقك؛ التحميل بالمكوّن المركزي).
  4. **مستثنى — لا تلمسه (لا يُحسَب منفَّذاً)، 2 موقع:**
     - `orders.html:112` · X1 · شاشة البدء gmt-first-splash
     - `orders.html:5464` · X6 · موسومة data-gmt-modal="static" وتُعاد (display:flex) وتُخفى (display:none) — منطق إظهار/إخفاء
  5. شغّل `node reference/tools/pkg_gate.js --selftest` ثمّ `node reference/tools/pkg_gate.js --tickets SH-D04p` (البوّابة الرسميّة بلا متصفّح: صياغة + عدّ الأنماط + `bare:true` + عدم لمس المستثنى + ما في ملفّ خارج المسموح) وانسخ مخرجاتها بـREPORT.md مع `--report`.
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` أو أيّ صفحة HTML خارج `الملفّات:` · حذف أيّ id أو دالّة · ترحيل موقع مستثنى أو اختراع موقع بديل · `bare:false` · وضع أعداد تقديرية بالتقرير.
- القبول: `pkg_gate.js --tickets SH-D04p` GATE OK (العدد = 3 بالضبط) · `node tests/harness/syntax.js` ALL PASS إن توفّر ·  اختبارات المتصفّح (`t_modal_contract` + `ls tests/harness | grep -iE "orders"`) تنفّذها الجلسة بعد التسليم — اكتب «ما تشغّل — ناطر فحص الجلسة» · REPORT.md فيه جدول لكلّ موقع (ملفّ · دالّة · id · قبل/بعد).
- المزالق: GMTModal فوق z-index القديم — لا تغيّر z-index المحتوى · `X.remove()` المنثور: ابحث `grep -n "<متغيّر>.remove()"` بالدالّة كلّها · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04q
- العنوان: ترحيل نوافذ المشتريات (الصفحة) إلى GMTModal (3 موقع — مدقَّق؛ 2 مستثنى)
- الملفّات: purchase.html · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tests/harness/syntax.js · tests/harness/t_tool_charter.js · tests/harness/t_copy_caps.js · tests/harness/copy_caps.json · tools/copy_caps.js · tools/pkg_gate.js · docs/studies/SH-D04_sites.json · docs/studies/SH-D04_تشغيل_الاختبارات.md · quote.html
- الحجم: و
- للجلسة: —
- الخطوات:
  0. **شرط مسبق (الجلسة تنفّذه قبل التسليم):** تحميل `gmt-modal.js` من `gmt-core.js` + `sw.js` (P0). ما تضيف `<script>` بأيّ صفحة.
  1. **المواقع المرحَّلة — بالضبط 3، لا أكثر ولا أقلّ** (ابحث بالدالّة/الـid لا بالرقم):
     - `purchase.html` سطر 3741 (تقريبي — الأصل: النمط) · دالّة/موضع: _exEditLink · id قديم: ex-img-pick
     - `purchase.html` سطر 5415 (تقريبي — الأصل: النمط) · دالّة/موضع: _canRecv · id قديم: gmt-arrival-ov
     - `purchase.html` سطر 5746 (تقريبي — الأصل: النمط) · دالّة/موضع: chHTML · id قديم: purHistModal
  2. الوصفة لكلّ موقع (بدّل **بس** إنشاء الغلاف، وما تلمس محتواه): إنشاء العنصر + `style.cssText='position:fixed;inset:0…'` + `appendChild` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> });` وسمِّ المتغيّر القديم (`w`/`ov`/…) = `M.el` · كلّ `X.innerHTML = …` ⇒ `M.body.innerHTML = …` · كلّ `X.remove()` ⇒ `M.close()` · لو الكود بيعمل `appendChild(box)` على الغلاف ⇒ مرّر `body: box`.
  3. **ممنوع إضافة `<script src="gmt-modal.js">` لأيّ صفحة** (الصفحات خارج نطاقك؛ التحميل بالمكوّن المركزي).
  4. **مستثنى — لا تلمسه (لا يُحسَب منفَّذاً)، 2 موقع:**
     - `purchase.html:197` · X1 · شاشة البدء gmt-first-splash
     - `purchase.html:7253` · X5 · markup ثابت بالـHTML (display:none) يُظهر/يُخفي بالأزرار
  5. شغّل `node reference/tools/pkg_gate.js --selftest` ثمّ `node reference/tools/pkg_gate.js --tickets SH-D04q` (البوّابة الرسميّة بلا متصفّح: صياغة + عدّ الأنماط + `bare:true` + عدم لمس المستثنى + ما في ملفّ خارج المسموح) وانسخ مخرجاتها بـREPORT.md مع `--report`.
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` أو أيّ صفحة HTML خارج `الملفّات:` · حذف أيّ id أو دالّة · ترحيل موقع مستثنى أو اختراع موقع بديل · `bare:false` · وضع أعداد تقديرية بالتقرير.
- القبول: `pkg_gate.js --tickets SH-D04q` GATE OK (العدد = 3 بالضبط) · `node tests/harness/syntax.js` ALL PASS إن توفّر ·  اختبارات المتصفّح (`t_modal_contract` + `ls tests/harness | grep -iE "purchase"`) تنفّذها الجلسة بعد التسليم — اكتب «ما تشغّل — ناطر فحص الجلسة» · REPORT.md فيه جدول لكلّ موقع (ملفّ · دالّة · id · قبل/بعد).
- المزالق: GMTModal فوق z-index القديم — لا تغيّر z-index المحتوى · `X.remove()` المنثور: ابحث `grep -n "<متغيّر>.remove()"` بالدالّة كلّها · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04r
- العنوان: ترحيل نوافذ إدارة نقطة البيع إلى GMTModal (5 موقع — مدقَّق؛ 1 مستثنى)
- الملفّات: admin_pos.html · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tests/harness/syntax.js · tests/harness/t_tool_charter.js · tests/harness/t_copy_caps.js · tests/harness/copy_caps.json · tools/copy_caps.js · tools/pkg_gate.js · docs/studies/SH-D04_sites.json · docs/studies/SH-D04_تشغيل_الاختبارات.md · quote.html
- الحجم: و
- للجلسة: —
- الخطوات:
  0. **شرط مسبق (الجلسة تنفّذه قبل التسليم):** تحميل `gmt-modal.js` من `gmt-core.js` + `sw.js` (P0). ما تضيف `<script>` بأيّ صفحة.
  1. **المواقع المرحَّلة — بالضبط 5، لا أكثر ولا أقلّ** (ابحث بالدالّة/الـid لا بالرقم):
     - `admin_pos.html` سطر 3196 (تقريبي — الأصل: النمط) · دالّة/موضع: esc · id قديم: _t9_ov
     - `admin_pos.html` سطر 4910 (تقريبي — الأصل: النمط) · دالّة/موضع: openCustomerProfile · id قديم: cust-profile
     - `admin_pos.html` سطر 6827 (تقريبي — الأصل: النمط) · دالّة/موضع: showOnboarding · id قديم: onboard-overlay
     - `admin_pos.html` سطر 7158 (تقريبي — الأصل: النمط) · دالّة/موضع: openStatement · id قديم: gmt-stmt
     - `admin_pos.html` سطر 8063 (تقريبي — الأصل: النمط) · دالّة/موضع: openBranchNames · id قديم: bn-ov
  2. الوصفة لكلّ موقع (بدّل **بس** إنشاء الغلاف، وما تلمس محتواه): إنشاء العنصر + `style.cssText='position:fixed;inset:0…'` + `appendChild` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> });` وسمِّ المتغيّر القديم (`w`/`ov`/…) = `M.el` · كلّ `X.innerHTML = …` ⇒ `M.body.innerHTML = …` · كلّ `X.remove()` ⇒ `M.close()` · لو الكود بيعمل `appendChild(box)` على الغلاف ⇒ مرّر `body: box`.
  3. **ممنوع إضافة `<script src="gmt-modal.js">` لأيّ صفحة** (الصفحات خارج نطاقك؛ التحميل بالمكوّن المركزي).
  4. **مستثنى — لا تلمسه (لا يُحسَب منفَّذاً)، 1 موقع:**
     - `admin_pos.html:505` · X1 · شاشة البدء gmt-first-splash
  5. شغّل `node reference/tools/pkg_gate.js --selftest` ثمّ `node reference/tools/pkg_gate.js --tickets SH-D04r` (البوّابة الرسميّة بلا متصفّح: صياغة + عدّ الأنماط + `bare:true` + عدم لمس المستثنى + ما في ملفّ خارج المسموح) وانسخ مخرجاتها بـREPORT.md مع `--report`.
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` أو أيّ صفحة HTML خارج `الملفّات:` · حذف أيّ id أو دالّة · ترحيل موقع مستثنى أو اختراع موقع بديل · `bare:false` · وضع أعداد تقديرية بالتقرير.
- القبول: `pkg_gate.js --tickets SH-D04r` GATE OK (العدد = 5 بالضبط) · `node tests/harness/syntax.js` ALL PASS إن توفّر ·  اختبارات المتصفّح (`t_modal_contract` + `ls tests/harness | grep -iE "admin_pos"`) تنفّذها الجلسة بعد التسليم — اكتب «ما تشغّل — ناطر فحص الجلسة» · REPORT.md فيه جدول لكلّ موقع (ملفّ · دالّة · id · قبل/بعد).
- المزالق: GMTModal فوق z-index القديم — لا تغيّر z-index المحتوى · `X.remove()` المنثور: ابحث `grep -n "<متغيّر>.remove()"` بالدالّة كلّها · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04s
- العنوان: ترحيل نوافذ الجرد (الأولى) إلى GMTModal (4 موقع — مدقَّق؛ 4 مستثنى)
- الملفّات: inventory.html · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tests/harness/syntax.js · tests/harness/t_tool_charter.js · tests/harness/t_copy_caps.js · tests/harness/copy_caps.json · tools/copy_caps.js · tools/pkg_gate.js · docs/studies/SH-D04_sites.json · docs/studies/SH-D04_تشغيل_الاختبارات.md · quote.html
- الحجم: و
- للجلسة: —
- الخطوات:
  0. **شرط مسبق (الجلسة تنفّذه قبل التسليم):** تحميل `gmt-modal.js` من `gmt-core.js` + `sw.js` (P0). ما تضيف `<script>` بأيّ صفحة.
  1. **المواقع المرحَّلة — بالضبط 4، لا أكثر ولا أقلّ** (ابحث بالدالّة/الـid لا بالرقم):
     - `inventory.html` سطر 4992 (تقريبي — الأصل: النمط) · دالّة/موضع: onSaved · id قديم: gmt-mk-offer
     - `inventory.html` سطر 5275 (تقريبي — الأصل: النمط) · دالّة/موضع: gmtManageProduct · id قديم: gmt-manage-ov
     - `inventory.html` سطر 5319 (تقريبي — الأصل: النمط) · دالّة/موضع: gmtBuyList · id قديم: gmt-buy
     - `inventory.html` سطر 5522 (تقريبي — الأصل: النمط) · دالّة/موضع: openUndoPanel · id قديم: بلا id
  2. الوصفة لكلّ موقع (بدّل **بس** إنشاء الغلاف، وما تلمس محتواه): إنشاء العنصر + `style.cssText='position:fixed;inset:0…'` + `appendChild` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> });` وسمِّ المتغيّر القديم (`w`/`ov`/…) = `M.el` · كلّ `X.innerHTML = …` ⇒ `M.body.innerHTML = …` · كلّ `X.remove()` ⇒ `M.close()` · لو الكود بيعمل `appendChild(box)` على الغلاف ⇒ مرّر `body: box`.
  3. **ممنوع إضافة `<script src="gmt-modal.js">` لأيّ صفحة** (الصفحات خارج نطاقك؛ التحميل بالمكوّن المركزي).
  4. **مستثنى — لا تلمسه (لا يُحسَب منفَّذاً)، 4 موقع:**
     - `inventory.html:2285` · X1 · شاشة البدء gmt-first-splash
     - `inventory.html:2878` · X5 · markup ثابت بالـHTML (display:none)
     - `inventory.html:4032` · X5 · markup ثابت بالـHTML (display:none)
     - `inventory.html:4051` · X3 · شاشة مسح/ماسح — markup ثابت (display:none)
  5. شغّل `node reference/tools/pkg_gate.js --selftest` ثمّ `node reference/tools/pkg_gate.js --tickets SH-D04s` (البوّابة الرسميّة بلا متصفّح: صياغة + عدّ الأنماط + `bare:true` + عدم لمس المستثنى + ما في ملفّ خارج المسموح) وانسخ مخرجاتها بـREPORT.md مع `--report`.
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` أو أيّ صفحة HTML خارج `الملفّات:` · حذف أيّ id أو دالّة · ترحيل موقع مستثنى أو اختراع موقع بديل · `bare:false` · وضع أعداد تقديرية بالتقرير.
- القبول: `pkg_gate.js --tickets SH-D04s` GATE OK (العدد = 4 بالضبط) · `node tests/harness/syntax.js` ALL PASS إن توفّر ·  اختبارات المتصفّح (`t_modal_contract` + `ls tests/harness | grep -iE "inv"`) تنفّذها الجلسة بعد التسليم — اكتب «ما تشغّل — ناطر فحص الجلسة» · REPORT.md فيه جدول لكلّ موقع (ملفّ · دالّة · id · قبل/بعد).
- المزالق: GMTModal فوق z-index القديم — لا تغيّر z-index المحتوى · `X.remove()` المنثور: ابحث `grep -n "<متغيّر>.remove()"` بالدالّة كلّها · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04t
- العنوان: ترحيل نوافذ الجرد (الثانية) إلى GMTModal (5 موقع — مدقَّق؛ 3 مستثنى)
- الملفّات: inventory.html · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tests/harness/syntax.js · tests/harness/t_tool_charter.js · tests/harness/t_copy_caps.js · tests/harness/copy_caps.json · tools/copy_caps.js · tools/pkg_gate.js · docs/studies/SH-D04_sites.json · docs/studies/SH-D04_تشغيل_الاختبارات.md · quote.html
- الحجم: و
- للجلسة: —
- الخطوات:
  0. **شرط مسبق (الجلسة تنفّذه قبل التسليم):** تحميل `gmt-modal.js` من `gmt-core.js` + `sw.js` (P0). ما تضيف `<script>` بأيّ صفحة.
  1. **المواقع المرحَّلة — بالضبط 5، لا أكثر ولا أقلّ** (ابحث بالدالّة/الـid لا بالرقم):
     - `inventory.html` سطر 7472 (تقريبي — الأصل: النمط) · دالّة/موضع: openBarcodeFor · id قديم: bc-overlay
     - `inventory.html` سطر 7730 (تقريبي — الأصل: النمط) · دالّة/موضع: openPurchaseInvoiceFor · id قديم: pi-modal
     - `inventory.html` سطر 7929 (تقريبي — الأصل: النمط) · دالّة/موضع: reportUnlinkedProducts · id قديم: unlinked-modal
     - `inventory.html` سطر 8607 (تقريبي — الأصل: النمط) · دالّة/موضع: openGroupImages · id قديم: gmt-grpimg
     - `inventory.html` سطر 8676 (تقريبي — الأصل: النمط) · دالّة/موضع: openReviewList · id قديم: gmt-review
  2. الوصفة لكلّ موقع (بدّل **بس** إنشاء الغلاف، وما تلمس محتواه): إنشاء العنصر + `style.cssText='position:fixed;inset:0…'` + `appendChild` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> });` وسمِّ المتغيّر القديم (`w`/`ov`/…) = `M.el` · كلّ `X.innerHTML = …` ⇒ `M.body.innerHTML = …` · كلّ `X.remove()` ⇒ `M.close()` · لو الكود بيعمل `appendChild(box)` على الغلاف ⇒ مرّر `body: box`.
  3. **ممنوع إضافة `<script src="gmt-modal.js">` لأيّ صفحة** (الصفحات خارج نطاقك؛ التحميل بالمكوّن المركزي).
  4. **مستثنى — لا تلمسه (لا يُحسَب منفَّذاً)، 3 موقع:**
     - `inventory.html:11317` · X4 · شاشة بيضاء كاملة (معالج المتشابهات) بعنصر مُعاد استعماله ويضبط body.overflow
     - `inventory.html:15712` · X3 · شاشة كاميرا getUserMedia
     - `inventory.html:17321` · X5 · markup ثابت بالـHTML (display:none)
  5. شغّل `node reference/tools/pkg_gate.js --selftest` ثمّ `node reference/tools/pkg_gate.js --tickets SH-D04t` (البوّابة الرسميّة بلا متصفّح: صياغة + عدّ الأنماط + `bare:true` + عدم لمس المستثنى + ما في ملفّ خارج المسموح) وانسخ مخرجاتها بـREPORT.md مع `--report`.
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` أو أيّ صفحة HTML خارج `الملفّات:` · حذف أيّ id أو دالّة · ترحيل موقع مستثنى أو اختراع موقع بديل · `bare:false` · وضع أعداد تقديرية بالتقرير.
- القبول: `pkg_gate.js --tickets SH-D04t` GATE OK (العدد = 5 بالضبط) · `node tests/harness/syntax.js` ALL PASS إن توفّر ·  اختبارات المتصفّح (`t_modal_contract` + `ls tests/harness | grep -iE "inv"`) تنفّذها الجلسة بعد التسليم — اكتب «ما تشغّل — ناطر فحص الجلسة» · REPORT.md فيه جدول لكلّ موقع (ملفّ · دالّة · id · قبل/بعد).
- المزالق: GMTModal فوق z-index القديم — لا تغيّر z-index المحتوى · `X.remove()` المنثور: ابحث `grep -n "<متغيّر>.remove()"` بالدالّة كلّها · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04u
- العنوان: ترحيل نوافذ نقطة البيع (الأولى) إلى GMTModal (1 موقع — مدقَّق؛ 6 مستثنى)
- الملفّات: pos.html · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tests/harness/syntax.js · tests/harness/t_tool_charter.js · tests/harness/t_copy_caps.js · tests/harness/copy_caps.json · tools/copy_caps.js · tools/pkg_gate.js · docs/studies/SH-D04_sites.json · docs/studies/SH-D04_تشغيل_الاختبارات.md · quote.html
- الحجم: و
- للجلسة: —
- الخطوات:
  0. **شرط مسبق (الجلسة تنفّذه قبل التسليم):** تحميل `gmt-modal.js` من `gmt-core.js` + `sw.js` (P0). ما تضيف `<script>` بأيّ صفحة.
  1. **المواقع المرحَّلة — بالضبط 1، لا أكثر ولا أقلّ** (ابحث بالدالّة/الـid لا بالرقم):
     - `pos.html` سطر 4910 (تقريبي — الأصل: النمط) · دالّة/موضع: (invoice profile) · id قديم: gmt-invoice-profile-modal
  2. الوصفة لكلّ موقع (بدّل **بس** إنشاء الغلاف، وما تلمس محتواه): إنشاء العنصر + `style.cssText='position:fixed;inset:0…'` + `appendChild` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> });` وسمِّ المتغيّر القديم (`w`/`ov`/…) = `M.el` · كلّ `X.innerHTML = …` ⇒ `M.body.innerHTML = …` · كلّ `X.remove()` ⇒ `M.close()` · لو الكود بيعمل `appendChild(box)` على الغلاف ⇒ مرّر `body: box`.
  3. **ممنوع إضافة `<script src="gmt-modal.js">` لأيّ صفحة** (الصفحات خارج نطاقك؛ التحميل بالمكوّن المركزي).
  4. **مستثنى — لا تلمسه (لا يُحسَب منفَّذاً)، 6 موقع:**
     - `pos.html:1235` · X1 · شاشة البدء gmt-first-splash
     - `pos.html:2379` · X5 · markup ثابت داخل قالب الصفحة (display:none)
     - `pos.html:2391` · X5 · markup ثابت داخل قالب الصفحة (display:none)
     - `pos.html:2457` · X5 · markup ثابت داخل قالب الصفحة (display:none)
     - `pos.html:3343` · X7 · تُنشأ مرّة وتُغلق بـdisplay:none وتُفتح بـdisplay:flex
     - `pos.html:3457` · X1 · شاشة تقدّم/انتظار (alertdialog)
  5. شغّل `node reference/tools/pkg_gate.js --selftest` ثمّ `node reference/tools/pkg_gate.js --tickets SH-D04u` (البوّابة الرسميّة بلا متصفّح: صياغة + عدّ الأنماط + `bare:true` + عدم لمس المستثنى + ما في ملفّ خارج المسموح) وانسخ مخرجاتها بـREPORT.md مع `--report`.
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` أو أيّ صفحة HTML خارج `الملفّات:` · حذف أيّ id أو دالّة · ترحيل موقع مستثنى أو اختراع موقع بديل · `bare:false` · وضع أعداد تقديرية بالتقرير.
- القبول: `pkg_gate.js --tickets SH-D04u` GATE OK (العدد = 1 بالضبط) · `node tests/harness/syntax.js` ALL PASS إن توفّر ·  اختبارات المتصفّح (`t_modal_contract` + `ls tests/harness | grep -iE "pos"`) تنفّذها الجلسة بعد التسليم — اكتب «ما تشغّل — ناطر فحص الجلسة» · REPORT.md فيه جدول لكلّ موقع (ملفّ · دالّة · id · قبل/بعد).
- المزالق: GMTModal فوق z-index القديم — لا تغيّر z-index المحتوى · `X.remove()` المنثور: ابحث `grep -n "<متغيّر>.remove()"` بالدالّة كلّها · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04v
- العنوان: ترحيل نوافذ نقطة البيع (الثانية) إلى GMTModal (6 موقع — مدقَّق؛ 1 مستثنى)
- الملفّات: pos.html · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tests/harness/syntax.js · tests/harness/t_tool_charter.js · tests/harness/t_copy_caps.js · tests/harness/copy_caps.json · tools/copy_caps.js · tools/pkg_gate.js · docs/studies/SH-D04_sites.json · docs/studies/SH-D04_تشغيل_الاختبارات.md · quote.html
- الحجم: و
- للجلسة: —
- الخطوات:
  0. **شرط مسبق (الجلسة تنفّذه قبل التسليم):** تحميل `gmt-modal.js` من `gmt-core.js` + `sw.js` (P0). ما تضيف `<script>` بأيّ صفحة.
  1. **المواقع المرحَّلة — بالضبط 6، لا أكثر ولا أقلّ** (ابحث بالدالّة/الـid لا بالرقم):
     - `pos.html` سطر 5187 (تقريبي — الأصل: النمط) · دالّة/موضع: openExpenseRequest · id قديم: gmt-exp-req
     - `pos.html` سطر 5348 (تقريبي — الأصل: النمط) · دالّة/موضع: openMyStatement · id قديم: gmt-mystmt
     - `pos.html` سطر 5370 (تقريبي — الأصل: النمط) · دالّة/موضع: openSendRemit · id قديم: gmt-send-remit
     - `pos.html` سطر 6320 (تقريبي — الأصل: النمط) · دالّة/موضع: (sc-where) · id قديم: sc-where
     - `pos.html` سطر 6948 (تقريبي — الأصل: النمط) · دالّة/موضع: showPOSOnboarding · id قديم: بلا id
     - `pos.html` سطر 7677 (تقريبي — الأصل: النمط) · دالّة/موضع: _showRefundDone · id قديم: gmt-refund-done
  2. الوصفة لكلّ موقع (بدّل **بس** إنشاء الغلاف، وما تلمس محتواه): إنشاء العنصر + `style.cssText='position:fixed;inset:0…'` + `appendChild` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> });` وسمِّ المتغيّر القديم (`w`/`ov`/…) = `M.el` · كلّ `X.innerHTML = …` ⇒ `M.body.innerHTML = …` · كلّ `X.remove()` ⇒ `M.close()` · لو الكود بيعمل `appendChild(box)` على الغلاف ⇒ مرّر `body: box`.
  3. **ممنوع إضافة `<script src="gmt-modal.js">` لأيّ صفحة** (الصفحات خارج نطاقك؛ التحميل بالمكوّن المركزي).
  4. **مستثنى — لا تلمسه (لا يُحسَب منفَّذاً)، 1 موقع:**
     - `pos.html:6753` · X7 · تُنشأ مخفيّة (display:none) وتُغلق بـdisplay:none
  5. شغّل `node reference/tools/pkg_gate.js --selftest` ثمّ `node reference/tools/pkg_gate.js --tickets SH-D04v` (البوّابة الرسميّة بلا متصفّح: صياغة + عدّ الأنماط + `bare:true` + عدم لمس المستثنى + ما في ملفّ خارج المسموح) وانسخ مخرجاتها بـREPORT.md مع `--report`.
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` أو أيّ صفحة HTML خارج `الملفّات:` · حذف أيّ id أو دالّة · ترحيل موقع مستثنى أو اختراع موقع بديل · `bare:false` · وضع أعداد تقديرية بالتقرير.
- القبول: `pkg_gate.js --tickets SH-D04v` GATE OK (العدد = 6 بالضبط) · `node tests/harness/syntax.js` ALL PASS إن توفّر ·  اختبارات المتصفّح (`t_modal_contract` + `ls tests/harness | grep -iE "pos"`) تنفّذها الجلسة بعد التسليم — اكتب «ما تشغّل — ناطر فحص الجلسة» · REPORT.md فيه جدول لكلّ موقع (ملفّ · دالّة · id · قبل/بعد).
- المزالق: GMTModal فوق z-index القديم — لا تغيّر z-index المحتوى · `X.remove()` المنثور: ابحث `grep -n "<متغيّر>.remove()"` بالدالّة كلّها · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

### SH-D04w
- العنوان: ترحيل نوافذ نقطة البيع (الثالثة) إلى GMTModal (5 موقع — مدقَّق؛ 2 مستثنى)
- الملفّات: pos.html · tests/harness/t_modal_contract.js
- للقراءة: gmt-modal.js · tests/harness/h.js · tests/harness/README.md · tests/harness/syntax.js · tests/harness/t_tool_charter.js · tests/harness/t_copy_caps.js · tests/harness/copy_caps.json · tools/copy_caps.js · tools/pkg_gate.js · docs/studies/SH-D04_sites.json · docs/studies/SH-D04_تشغيل_الاختبارات.md · quote.html
- الحجم: و
- للجلسة: —
- الخطوات:
  0. **شرط مسبق (الجلسة تنفّذه قبل التسليم):** تحميل `gmt-modal.js` من `gmt-core.js` + `sw.js` (P0). ما تضيف `<script>` بأيّ صفحة.
  1. **المواقع المرحَّلة — بالضبط 5، لا أكثر ولا أقلّ** (ابحث بالدالّة/الـid لا بالرقم):
     - `pos.html` سطر 8047 (تقريبي — الأصل: النمط) · دالّة/موضع: offerAddChoice · id قديم: gmt-offer-choice
     - `pos.html` سطر 8868 (تقريبي — الأصل: النمط) · دالّة/موضع: posSerialOpen · id قديم: pos-serial-ov
     - `pos.html` سطر 9571 (تقريبي — الأصل: النمط) · دالّة/موضع: posImportQuote · id قديم: pos-quote-sheet
     - `pos.html` سطر 10845 (تقريبي — الأصل: النمط) · دالّة/موضع: (daily close) · id قديم: daily-close-modal
     - `pos.html` سطر 12817 (تقريبي — الأصل: النمط) · دالّة/موضع: modal (helper) · id قديم: بلا id
  2. الوصفة لكلّ موقع (بدّل **بس** إنشاء الغلاف، وما تلمس محتواه): إنشاء العنصر + `style.cssText='position:fixed;inset:0…'` + `appendChild` ⇒ `var M = GMTModal.open({ bare: true, id: '<نفس id القديم إن وُجد>', dismissible: <false إذا النافذة القديمة ما بتسكّر بالخلفية/Esc> });` وسمِّ المتغيّر القديم (`w`/`ov`/…) = `M.el` · كلّ `X.innerHTML = …` ⇒ `M.body.innerHTML = …` · كلّ `X.remove()` ⇒ `M.close()` · لو الكود بيعمل `appendChild(box)` على الغلاف ⇒ مرّر `body: box`.
  3. **ممنوع إضافة `<script src="gmt-modal.js">` لأيّ صفحة** (الصفحات خارج نطاقك؛ التحميل بالمكوّن المركزي).
  4. **مستثنى — لا تلمسه (لا يُحسَب منفَّذاً)، 2 موقع:**
     - `pos.html:10519` · X2 · عارض تكبير صور rgba(0,0,0,.88)
     - `pos.html:11151` · X7 · تُنشأ مخفيّة (display:none) وتُغلق بـdisplay:none
  5. شغّل `node reference/tools/pkg_gate.js --selftest` ثمّ `node reference/tools/pkg_gate.js --tickets SH-D04w` (البوّابة الرسميّة بلا متصفّح: صياغة + عدّ الأنماط + `bare:true` + عدم لمس المستثنى + ما في ملفّ خارج المسموح) وانسخ مخرجاتها بـREPORT.md مع `--report`.
- ممنوع: تغيير أيّ نصّ أو حساب أو منطق أو تنسيق داخل النوافذ · لمس `gmt-core.js`/`sw.js`/`gmt-config.js` أو أيّ صفحة HTML خارج `الملفّات:` · حذف أيّ id أو دالّة · ترحيل موقع مستثنى أو اختراع موقع بديل · `bare:false` · وضع أعداد تقديرية بالتقرير.
- القبول: `pkg_gate.js --tickets SH-D04w` GATE OK (العدد = 5 بالضبط) · `node tests/harness/syntax.js` ALL PASS إن توفّر ·  اختبارات المتصفّح (`t_modal_contract` + `ls tests/harness | grep -iE "pos"`) تنفّذها الجلسة بعد التسليم — اكتب «ما تشغّل — ناطر فحص الجلسة» · REPORT.md فيه جدول لكلّ موقع (ملفّ · دالّة · id · قبل/بعد).
- المزالق: GMTModal فوق z-index القديم — لا تغيّر z-index المحتوى · `X.remove()` المنثور: ابحث `grep -n "<متغيّر>.remove()"` بالدالّة كلّها · حافظ على `id` القديم لأنّ الاختبارات بتدوّر عليه.

## ⑧ أسئلة للمالك (ما بتمنع)
١. تغيير شكل النوافذ شوي (رأس وتذييل موحّدين) مقبول؟ — **الموصى به:** إي (نفس الألوان والأيقونات، بس ثابتة الرأس والتذييل).
٢. نبدأ ترحيل مين أوّل؟ — **الموصى به:** `purchase.html` (٩) ثمّ `admin_pos.html` (٩) ثمّ `store.html` (٦) — أقلّ مخاطرة قبل pos.

## ⑨ المخاطر
- نوافذ pos فيها ماسح/كاميرا/لوحة مفاتيح مخصّصة ⇐ ما تنرحّل إلا بعد `t_modal_small_screen` وبأيد الجلسة (متصفّح).
- التكديس مع `GMTAsk`/`gmt-back` ⇐ اختبار صريح.
- كلّ ترحيل بينزل `copy_caps.json` ⇐ تعارض بين تذاكر موازية ⇐ الجلسة بتنزّل السقف عند الدمج، مو العامل.
