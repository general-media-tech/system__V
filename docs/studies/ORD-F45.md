# 📝 دراسة ORD-F45 — الأوردرات: «الشحنات الجاية لعندي فيها كتير ناقص»

> الحالة: مراجَعة ✅ (A · 14 ك١ — مطابقة لتذاكر `حزم/ORD.md` المتحقَّقة بالكود الحيّ) ⇐ F45a/b/c/d=تذاكر (d بالقرار الموصى به) · F45e بيانات مالك · F45f للجلسة
> البند: 📥 الشحنات الجاية لعندي «فيها كتير ناقص» (B1660) — الموجود: عرض الإيصال بنافذة (F32) · 💬 واتساب للمرسل (F39) · بحث · أرشيف · سجلّ مراحل · ٤ إشعارات. الناقص المؤكّد: ① مراسلة **الفرع المستلم** ② عرض الإيصال ظاهر بالبطاقة
> المصدر: B1660 · الحجم: و · الحالة بالخطّة: 📨 مرفوع للجلسة A · ⏳ دراسة
> ملاحظة تنفيذ: الملفّ الأساسي `gmt-inbound.js` (١١١١ سطر) — كلّ المراحل فيه. نشر واحد مع دفعة الأوردرات (6ل).

## ① الطلب حرفياً
| seq | النصّ الحرفي | المصدر |
|---|---|---|
| B1660 (م-B1751) | «شحنات اللي جايه لعندي فيها كثير ناقص مثلا عرض الايصال او مراسله الفرع او الى اخره اشياء اخرى كثيره يعني» | `docs/أرشيف_المالك/١_برومبتات_وطريقة_العمل_والدستور_2026-12.md:16518` |
| A1413 (ORD-F39) | «شو في شغلات موجوده في الاوردرات … نحتاجه» (مقارنة الجاية بالأوردر) | تعليق `gmt-inbound.js:780` |
| A1392 (ORD-F32) | «عرض ايصال الشحن ما عم يطلع مثل الاوردرات» | تعليق `gmt-inbound.js:262` |
| خطّة الأداة | «دراسة جنباً لجنب مع بطاقة الأوردر (كلّ زرّ بالأوردر ⇐ موجود بالجاية؟) وجدول فروقات كامل قبل أيّ زرّ (6ك)» | `docs/الخطط/حسب_الأداة.md:1618` |

## ② الموجود اليوم (ملفّ:سطر — `gmt-inbound.js`)
ثلاث بطاقات (ثلاث مصادر):
- **مشتريات (po)** `cardHTML(x)` `:640` — مصدرها `import_log` (status=transit · inv_type=instant) `:49`. أيقونات: تتبّع (map-pin) · 🏢 مكتب الوجهة `data-inbound-msg` ⇐ `contactOffice` `:990` · أجرة `data-inbound-fee` · 🧾 مستندات `data-inbound-docs` (بس إذا `docsN(x)>0`) · ⋮ `moreMenu('po')` `:802` (📜 المراسلات · تغيير الرقم · الفاتورة · الاستلام).
- **نقل (trf)** `trfCardHTML(x)` `:732` — `branch_stock_transfers` + `gmt_shipments(ref_type=transfer)` `:57`. أيقونات: تتبّع · 🏢 `data-trf-msg` ⇐ `contactTrfOffice` `:886` · 🧾 `data-trf-doc` (إذا `sh.doc_path`) · أجرة · ⋮ (عنوانه «خيارات أخرى: **المراسلات** · تغيير الرقم» `:748` — **بس القائمة ما فيها «المراسلات»**: `moreMenu` غير po `:805` = تغيير الرقم · الاستلام).
- **حرّة من أشخاص (free)** `freeCardHTML(x)` `:767` — `gmt_shipments(ref_type=inbound)`. أيقونات: تتبّع · 🏢 `data-free-msg` ⇐ `contactFreeOffice` `:399` · 🧾 `data-free-doc` (إذا `x.doc_path`) · 📞 · واتساب للمرسل (F39 `:780`) · أجرة · ⋮ `data-free-more` ⇐ `moreFree` `:384` (بلا «المراسلات»).
- **عرض الإيصال:** `viewRcpt(o)` `:263` (نافذة `#receiptViewer` · `data-gmt-modal` · روابط موقّعة من `GMTPoDocs.urlOf(path)` `:269`) · `rcptPo(id)` `:293` · `rcptShp(sh, sub, L)` `:301`. **الإيصال أيقونة صغيرة بين ٥–٧ أيقونات** — ما في شي بنصّ البطاقة بيقول إنّه في إيصال.
- **سجلّ المراسلات:** `contactLog(id)` `:1019` — **للمشتريات بس** (`entity=eq.import_log` · actions `order_contact,po_ship_link,po_doc_add`). المراسلات للنقل والحرّة **بتنكتب** (`:409` entity=gmt_shipments · `:895` entity=branch_stock_transfers) بس ما في مكان يعرضها.
- **مراسلة «الفرع»:** الموجود = **مكتب شركة الشحن بالوجهة** (🏢) — رقمه من `GMTOffices`. **ما في مراسلة لفرعنا المستلم** (الموظّف اللي لازم يروح يستلم). لا أرقام لفروعنا بالقاعدة (`inv_columns` ما فيها هاتف — تحقّق بـSQL قراءة: الأعمدة `id, display_name, key_name, col_type, …, is_branch, icon, options, sort_order`) ولا بـ`GMTBranch` (`gmt-core.js:1556`).
- اختبارات قائمة: `t_inbound*.js` (١٨ ملفّ: `t_inbound_f32.js` للإيصال · `t_inbound_tabs.js` · `t_inbound_free.js` · `t_inbound_trf.js` …).

### جدول الفروقات (بطاقة الأوردر ⇐ الجاية)
| بالأوردر | po | trf | free | القرار |
|---|---|---|---|---|
| تتبّع بموقع الشركة | ✅ | ✅ | ✅ | — |
| مراسلة مكتب الوجهة | ✅ | ✅ | ✅ | — |
| مراسلة الزبون/المرسل | — (مورّد) | — | ✅ F39 | — |
| **مراسلة فرعنا المستلم** («وصلتكم شحنة … استلموها») | ❌ | ❌ | ❌ | **مرحلة b** |
| عرض الإيصال | أيقونة | أيقونة | أيقونة | **مرحلة c (ظاهر بالبطاقة) · d (مصغّرة)** |
| 📜 سجلّ المراسلات | ✅ ⋮ | ❌ (موعود بالعنوان) | ❌ | **مرحلة a** |
| تأكيد الاستلام | ✅ | ✅ (بنقطة البيع) | ✅ | — |
| أجرة الشحن | ✅ | ✅ | ✅ | — |
| سجلّ المراحل | ✅ `histHTML` | ✅ | ✅ | — |
| طباعة ورقة | ✅ | ❌ | ❌ | لا يلزم (مو مطلوب — لا زرّ زايد 6ك) |

## ③ الفجوة
١) مراسلة **فرعنا** المستلم مش موجودة (والمالك سمّاها بالاسم). ٢) الإيصال مخفي كأيقونة — بدّه يبان كسطر واضح (ومصغّرة إذا بيقبل). ٣) «📜 المراسلات» بيظهر بالعنوان للنقل وما بيشتغل، ومش موجود للحرّة — رغم إنّ المراسلات بتنكتب.

## ④ حالات المستعمل والحالات الطرفية
- شحنة بلا رقم تتبّع (bucket `wait`) ⇐ «بلّغ الفرع» مخفي (لسّا ما انشحنت).
- شحنة بلا فرع وجهة (`dest_branch` فاضي) ⇐ الرسالة بتقول «الفرع: —» والزرّ بيشتغل (المرسَل له بيختاره المستخدم من واتساب).
- ما في رقم لفرعنا ⇐ بيفتح واتساب «مشاركة» بلا رقم (`https://wa.me/?text=`) + نسخ النصّ — **ولا رقم مخترع**.
- الإيصال PDF ⇐ مصغّرة = أيقونة 📄 بدل صورة.
- رابط موقّع فشل/بلا نت ⇐ المصغّرة بتختفي والسطر «🧾 الإيصال» بيضلّ.
- ٣٠ بطاقة ⇐ المصغّرات بتتحمّل للظاهر بالشاشة بس، وكلّ مسار مرّة وحدة (ذاكرة).
- موبايل ٣٩٠: السطر الجديد سطر لحاله تحت «📍 الوجهة» — ما بيزيد أيقونات بالصفّ.

## ⑤ خريطة الأثر
- **`gmt_audit` (action=order_contact):** كتّاب بالجاية: `contactFreeOffice:409` (entity=gmt_shipments) · `contactTrfOffice:895` (entity=branch_stock_transfers) · `contactOffice:1001` (entity=import_log) + الجديد (مرحلة b: `field='branch'`). قرّاء: `contactLog:1019` (import_log) ⇐ بيصير `contactLog(kind,id)` للثلاثة · `openContactLog` بالأوردرات (entity=gmt_orders — ما بيتأثّر).
- **`GMTPoDocs.urlOf`/`countOf`/`list`** (`gmt-podocs.js`): قراءة فقط · المرحلة d بتستدعي `urlOf` لكلّ بطاقة ظاهرة (مرّة لكلّ مسار).
- **`moreMenu`/`moreFree`:** بس بيضافلهم خيار «📜 المراسلات» — باقي الخيارات كما هي.
- **التسميات `data-*` الجديدة:** `data-inbound-branch` · `data-trf-branch` · `data-free-branch` · `data-in-rcpt-line` · `data-in-thumb` — ما في مستعمل قديم بنفس الاسم (تحقّق بـgrep قبل).

## ⑥ الخطّة بمراحل
| # | المرحلة | النوع | يعتمد |
|---|---|---|---|
| a | «📜 المراسلات» للنقل والحرّة (دالّة وحدة للثلاثة) | ص | — |
| b | «📣 بلّغ الفرع المستلم» على البطاقات الثلاث | و | — |
| c | سطر «🧾 إيصال الشحن مرفق — اعرضه» ظاهر بالبطاقة | ص | — |
| d | مصغّرة الإيصال (تحميل كسول للظاهر) | و | c · §⑧-٢ |
| e | 🧠 أرقام فروعنا (إن أعطاها المالك) ⇐ مكانها بالإعدادات | للجلسة | §⑧-١ |
| f | 🧠 اختبارات المتصفّح + «شو الجديد» ضمن دفعة الأوردرات | للجلسة | a–d |

## ⑦ مواصفات المراحل (صيغة الحزمة)

### ORD-F45a
- منجز: ✅ 20261216 — تسليم GMT-PKG-0045 مدموج · تحقّق A: اختباراته خضر (t_company_profile* · t_ord_f29_contact_kinds · t_ord_f45_*)
- العنوان: «📜 المراسلات» بيشتغل للنقل والحرّة متل المشتريات
- كلام المالك: «فيها كثير ناقص … او الى اخره اشياء اخرى كثيره» (B1660)
- الوضع الحالي: `contactLog(id)` (`gmt-inbound.js` ≈1019) بيقرا `entity=eq.import_log` بس · قائمة ⋮ للنقل (`moreMenu` غير po ≈805) وللحرّة (`moreFree` ≈384) ما فيها «المراسلات» رغم إنّ عنوان زرّ ⋮ للنقل بيوعد فيها (≈748).
- الحجم: ص
- للجلسة: لا
- الملفّات: gmt-inbound.js · tests/harness/t_ord_f45_log.js (جديد)
- للقراءة: tests/harness/t_inbound_trf.js · tests/harness/t_inbound_free.js · tests/harness/h.js · tests/harness/mock.py · tests/harness/README.md
- الخطوات:
  1. حوّل `contactLog(id)` لـ`contactLog(kind, id)` حيث `kind ∈ {'po','trf','free'}`: الكيان = `{po:'import_log', trf:'branch_stock_transfers', free:'gmt_shipments'}[kind]` · العنوان من `ROWS`/`TRF`/`FREE` (po: `inv_number` · trf: `transfer_number` · free: `sender_name`). نفس الاستعلام ونفس الـactions ونفس `lbl` ونفس `GMTAsk.alert`.
  2. حدّث كلّ مستدعٍ: `moreMenu` (po ⇐ `contactLog('po', id)`) · مستمع `[data-inbound-log]` (≈1034) ⇐ `contactLog('po', …)`.
  3. `moreMenu` لغير po: ضيف `{ k: 'log', t: '📜 المراسلات' }` أوّل خيار ⇐ `contactLog('trf', id)`.
  4. `moreFree`: ضيف نفس الخيار أوّل خيار ⇐ `contactLog('free', id)`. لا تغيّر باقي خياراته.
  5. تعليق `/* (ORD-F45a) */`.
- ممنوع: تغيير نصوص الخيارات الموجودة · حذف أيّ خيار · كتابة بالقاعدة · تغيير شكل الاستعلام غير `entity`.
- القبول: اختبار `h.js` على `orders.html` (نمط `t_inbound_trf.js` لزرع نقل + شحنة، و`t_inbound_free.js` لزرع حرّة) بيزرع سطر `gmt_audit` (`action:'order_contact'`, `entity:'branch_stock_transfers'`, `entity_id:<id النقل>`) وسطر لـ`gmt_shipments` ⇐ `GMTAsk.choose` وهمية ترجع 'log' و`GMTAsk.alert` وهمية بتلتقط النصّ ⇐ النصّ فيه «💬 مراسلة» للاتنين · مشتريات بلا أسطر ⇐ «ما في مراسلات مسجّلة». `syntax.js` نظيف. **ما في متصفّح عند المنفّذ:** الجلسة بتشغّل الاختبار + `t_inbound*.js`.
- المزالق: `moreMenu` بتفرّق بـ`kind === 'po'` — النقل بيوصل بـ`kind='trf'` من مستمع `data-trf-more` (≈1045: `moreMenu('trf', …)`) · لا تكسر `GMTInbound` المصدَّر (`:1109`) — إذا كان `contactLog` مصدَّر غيّر توقيعه بحذر وابقِ القديم شغّال (`contactLog(id)` بلا kind ⇐ po).

### ORD-F45b
- منجز: ✅ 20261216 — تسليم GMT-PKG-0045 مدموج · تحقّق A: اختباراته خضر (t_company_profile* · t_ord_f29_contact_kinds · t_ord_f45_*)
- العنوان: «📣 بلّغ الفرع المستلم» — رسالة جاهزة لفرعنا اللي لازم يستلم
- كلام المالك: «مراسله الفرع» (B1660)
- الوضع الحالي: الموجود 🏢 = مكتب **شركة الشحن** بالوجهة (`contactOffice` ≈990 · `contactTrfOffice` ≈886 · `contactFreeOffice` ≈399). ما في أرقام لفروعنا بأيّ مكان بالنظام.
- الحجم: و
- للجلسة: لا
- الملفّات: gmt-inbound.js · tests/harness/t_ord_f45_branch_msg.js (جديد)
- للقراءة: tests/harness/t_inbound_free.js · tests/harness/t_inbound_trf.js · tests/harness/h.js · tests/harness/mock.py
- الخطوات:
  1. دالّة جديدة `branchMsgText(kind, x)` ترجع النصّ (عربي، لهجة موظّفين) بهالترتيب حرفياً:
     `مرحبا، في شحنة جاية لعندكم بالفرع:` ⇐ سطر `🏢 الفرع: <brName(الوجهة)>` ⇐ `🚚 الشركة: <shipping_company>` ⇐ `🔖 رقم الإيصال: <tracking_number>` ⇐ (po) `🧾 فاتورة شراء: <inv_number> · من <supplier>` / (trf) `🔁 نقل: <transfer_number> · من <brName(from_branch, from_branch_name)>` / (free) `👤 من: <sender_name>` ⇐ (إذا المرحلة عند الشركة `branch` أو `got`) `📍 وصلت لمكتب الشركة — روحوا استلموها` وإلّا `🕓 لسّا بالطريق — بلّغونا لمّا توصل` ⇐ `وبعد الاستلام أكّدوه من النظام. شكراً`.
     الوجهة: po ⇐ `x.dest_branch` · trf ⇐ `x.to_branch`/`x.to_branch_name` · free ⇐ `x.dest_branch`. المرحلة من `stageOf(liveOf(x))` / `stageOf(trfLive(x))` / `stageOf(freeLive(x))`.
  2. دالّة `branchMsg(kind, id)`: تلاقي السطر ⇐ `txt = branchMsgText(...)` ⇐ `copyToClipboard(txt)` (إذا معرّفة) ⇐ `g.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank')` ⇐ `GMTAudit.log({ action: 'order_contact', entity: <نفس كيان F45a>, entityId: String(id), entityName: <نفس عنوان F45a>, field: 'branch', newValue: 'الفرع ' + brName(...), reason: txt.slice(0, 300), sovereign: false })` (محميّ بـtry) ⇐ `showToast('📋 الرسالة منسوخة — اختار محادثة الفرع بواتساب', 'ok')`.
  3. زرّ بالأيقونات (بعد زرّ 🏢 مباشرة) بالبطاقات الثلاث، بس إذا في رقم تتبّع: `icoBtn('data-inbound-branch'|'data-trf-branch'|'data-free-branch', id, 'bg-white border border-gray-200 text-gray-600 hover:text-red-600', 'بلّغ فرعنا المستلم', '📣')`. إذا البطاقة bucket `arr` ⇐ نفس الصنف بس `bg-red-50 border-red-300 text-red-700`.
  4. مستمعات بنفس مكان مستمعات `data-*-msg` (≈1033/1043/1052).
  5. ضيف `branch: '📣 الفرع المستلم'` لـ`lbl` بـ`contactLog` (مفتاح بـ`field` مو `action` ⇐ اعرض `field==='branch'` بنصّ «📣 تبليغ الفرع»).
  6. تعليق `/* (ORD-F45b) */`.
- ممنوع: أيّ رقم هاتف مكتوب بالكود · قراءة/كتابة جدول جديد · تغيير أزرار 🏢 الموجودة · تغيير ترتيب `rowOf` (الزيادة بتنزل لسطر تاني لحالها).
- القبول: اختبار `h.js`: (١) بطاقة حرّة برقم ⇐ فيها `[data-free-branch]` · بلا رقم ⇐ ما فيها (٢) استبدال `window.open` بدالّة بتلتقط الرابط ⇐ الضغط بيفتح `https://wa.me/?text=` والنصّ فيه رقم الإيصال واسم الفرع (٣) سطر `gmt_audit` بـ`field:'branch'` (٤) نفس الشي لبطاقة نقل وبطاقة مشتريات (٥) bucket `arr` ⇐ الصنف فيه `bg-red-50`. `syntax.js` · `scan_hidden.js` نظيفين (الجلسة بتشغّل اختبارات المتصفّح — ما في متصفّح عند المنفّذ).
- المزالق: `copyToClipboard` معرّفة بـ`orders.html` مو بالملفّ ⇐ `typeof copyToClipboard === 'function'` · `brName` بياخد `(key, name)` · النصّ فيه أسماء أشخاص ⇐ لا تكتبه بـ`console`.

### ORD-F45c
- منجز: ✅ 20261216 — تسليم GMT-PKG-0045 مدموج · تحقّق A: اختباراته خضر (t_company_profile* · t_ord_f29_contact_kinds · t_ord_f45_*)
- العنوان: سطر «🧾 إيصال الشحن مرفق — اعرضه» ظاهر بنصّ البطاقة
- كلام المالك: «عرض الايصال» (B1660)
- الوضع الحالي: الإيصال أيقونة `rcptI()` بالصفّ بس: po `data-inbound-docs` (إذا `docsN(x)`) · trf `data-trf-doc` (إذا `sh.doc_path`) · free `data-free-doc` (إذا `x.doc_path`).
- الحجم: ص
- للجلسة: لا
- الملفّات: gmt-inbound.js · tests/harness/t_ord_f45_rcpt_line.js (جديد)
- للقراءة: tests/harness/t_inbound_f32.js · tests/harness/h.js · tests/harness/mock.py
- الخطوات:
  1. دالّة `rcptLineHTML(attr, id, n)` ترجع: `<button type="button" data-in-rcpt-line ' + attr + '="' + esc(id) + '" class="w-full text-right bg-amber-50 border border-amber-200 rounded-lg px-2 py-1 text-[11px] font-black text-amber-800">🧾 إيصال الشحن مرفق' + (n > 1 ? ' (' + n + ')' : '') + ' — اعرضه</button>'`.
  2. حطّه بنصّ البطاقة **بعد سطر «📍 الوجهة»** بالبطاقات الثلاث بنفس شرط الأيقونة: po ⇐ `rcptLineHTML('data-inbound-docs', id, docsN(x))` · trf ⇐ `rcptLineHTML('data-trf-doc', id, 1)` · free ⇐ `rcptLineHTML('data-free-doc', id, 1)` — **نفس الـattr** ⇐ نفس المستمع القائم بيفتح نفس النافذة (لا مستمع جديد).
  3. الأيقونة الصغيرة بالصفّ **بتنشال** (صار في سطر أوضح) — شيل عنصر الأيقونة من مصفوفة `icons` بالثلاثة.
  4. تعليق `/* (ORD-F45c) */`.
- ممنوع: تغيير `viewRcpt`/`rcptPo`/`rcptShp` · مستمع جديد · طلبات شبكة جديدة.
- القبول: اختبار `h.js` (نمط `t_inbound_f32.js`): حرّة فيها `doc_path` ⇐ `[data-in-rcpt-line]` موجود والضغط بيفتح `#receiptViewer` · حرّة بلا `doc_path` ⇐ مش موجود · `t_inbound_f32.js` بيضلّ أخضر (إذا كان بيدوّر على الأيقونة بالـ`data-free-doc` ⇐ السطر نفس الـattr فبيلاقيه). الجلسة بتشغّل.
- المزالق: `querySelector('[data-free-doc]')` بالاختبارات القديمة بيلاقي السطر — تمام · `docsN` ممكن ترجع 0 قبل تحميل `GMTPoDocs` ⇐ نفس سلوك الأيقونة اليوم.

### ORD-F45d
- منجز: ✅ 20261216 — تسليم GMT-PKG-0045 مدموج · تحقّق A: اختباراته خضر (t_company_profile* · t_ord_f29_contact_kinds · t_ord_f45_*)
- العنوان: مصغّرة الإيصال جنب السطر (تحميل كسول)
- كلام المالك: «عرض الايصال» (B1660) — الخطّة: «ظاهر بالبطاقة نفسها (مصغّرة)»
- الحجم: و
- للجلسة: لا — **بيستنّى جواب §⑧-٢** (إذا «السطر بيكفّي» ⇐ تنلغى)
- الملفّات: gmt-inbound.js · tests/harness/t_ord_f45_thumb.js (جديد)
- للقراءة: gmt-podocs.js (`urlOf` — لا تعديل) · tests/harness/t_inbound_f32.js · tests/harness/h.js · tests/harness/mock.py
- الخطوات:
  1. جوّا زرّ `data-in-rcpt-line` (مرحلة c) ضيف قبل النصّ `<img data-in-thumb="<path>" alt="" width="40" height="40" style="width:40px;height:40px;object-fit:cover;border-radius:6px;display:none;vertical-align:middle;margin-left:6px">` بس إذا المسار مو PDF (`!/\.pdf$/i.test(path)`). المسار: free ⇐ `x.doc_path` · trf ⇐ `sh.doc_path` · po ⇐ ما في مسار بالسطر ⇐ **بلا مصغّرة للمشتريات** (بدها `GMTPoDocs.list` — مكلفة).
  2. بعد كلّ رسم للبطاقات: `IntersectionObserver` واحد (rootMargin `200px`) على كلّ `img[data-in-thumb]` ⇐ لمّا يبين: `GMTPoDocs.urlOf(path)` ⇐ `img.src = url; img.style.display = ''` · ذاكرة `THUMB = {}` (path ⇐ url) ما بتنطلب مرّتين · حدّ ٤ طلبات بنفس الوقت · فشل ⇐ الصورة بتضلّ مخفيّة بلا رسالة.
  3. بلا `IntersectionObserver` (متصفّح قديم) ⇐ ولا مصغّرة.
  4. تعليق `/* (ORD-F45d) */`.
- ممنوع: تحميل مصغّرات لبطاقات مو ظاهرة · `GMTPoDocs.list` بالرسم · تخزين الروابط الموقّعة بـlocalStorage (بتنتهي).
- القبول: اختبار `h.js`: ٣ حرّات بصور ⇐ بعد التمرير لأوّلها `GMTPoDocs.urlOf` انطلبت ≤ عدد الظاهر (التقط بدالّة وهمية) · نفس المسار مرّتين ⇐ طلب واحد · `urlOf` بترمي ⇐ لا خطأ JS. الجلسة بتشغّل (ما في متصفّح عند المنفّذ).
- المزالق: `render()` بيعيد كتابة HTML ⇐ لازم تعيد ربط المراقب بعد كلّ رسم (افصل القديم `disconnect()`) · الرابط الموقّع بيحتاج `GMT_DB` — بالاختبار بيمرّ على القاعدة الوهمية.

### ORD-F45e
- العنوان: 🧠 أرقام واتساب فروعنا
- الحجم: ص
- للجلسة: بيانات المالك (أرقام) + مكان تخزينها (مفتاح `gmt_settings` = كتابة بالقاعدة) — المستودع عامّ ⇐ الأرقام ما بتنكتب بالكود.
- القبول: جواب §⑧-١ ⇐ إذا أعطاها ⇐ مواصفة جديدة: `branchMsg` بيفتح محادثة الفرع مباشرة بدل «اختار المحادثة».

### ORD-F45f
- العنوان: 🧠 تشغيل الاختبارات + «شو الجديد» ضمن دفعة الأوردرات
- الحجم: ص
- للجلسة: تشغيل `t_ord_f45_*.js` + كلّ `t_inbound*.js` + `syntax.js` · `sweep.js` (orders 390/1366) · `scan_hidden.js` · `t_owner_patterns.js` · `t_tool_charter.js` + سطر ببطاقة الدفعة.

## ⑧ أسئلة للمالك
١. «مراسلة الفرع» = **فرعنا** اللي لازم يستلم (مو مكتب شركة الشحن — هاد موجود 🏢)؟ وإذا إي: بتعطينا أرقام واتساب الفروع؟ — **الموصى به:** إي فرعنا · وبلا أرقام بنفتح واتساب «اختار محادثة» مع الرسالة جاهزة (المرحلة b) لحدّ ما تعطينا الأرقام.
٢. عرض الإيصال: يكفي **سطر واضح** «🧾 إيصال الشحن مرفق — اعرضه» بالبطاقة، أو بدك كمان **صورة مصغّرة**؟ — **الموصى به:** السطر + مصغّرة للحرّة والنقل (المشتريات سطر بس).
٣. «اشياء اخرى كثيره»: بعد جدول الفروقات فوق ما لقينا غير هالتلاتة — في شي تاني بدك ياه بالجاية؟ (مثال جاهز للاختيار: طباعة ورقة الشحنة · تذكير إذا ما انستلمت بعد ٣ أيام من وصولها).

## ⑨ المخاطر
- d: طلبات روابط موقّعة ⇐ حمل على التخزين ⇐ كسول + ذاكرة + حدّ ٤.
- b: رسالة فيها اسم مورّد/مرسل ⇐ بتنبعت لموظّفينا فقط (الاختيار بإيد المستخدم).
- c: شيل الأيقونة ممكن يكسر اختبار قديم بيعدّ الأيقونات — الجلسة بتراجع `t_inbound*.js`.
- لا مال · لا مخزون · لا DDL.


## جدول التكافؤ — بطاقة الأوردر مقابل بطاقة «الجاية» (١٩ ك١ · 6ك)
المصدر: أزرار بطاقة الأوردر (`orders.html` ~٢٤٩٠–٢٥٥٢) مقابل `gmt-inbound.js` `icoBtn`/`data-inbound-*`.

| زرّ بطاقة الأوردر | معناه | بالجاية | الحالة |
|---|---|---|---|
| `contactShipOffice` «فرع شركة الشحن» | مراسلة مكتب الوجهة | `data-inbound-msg` | ✅ |
| `contactSendingBranch` | مراسلة الفرع المُرسِل | واتساب المُرسِل (F39) | ✅ |
| (جديد F45a) مراسلة **الفرع المستلم** | — | `data-inbound-branch` | ✅ |
| `viewReceipt` «عرض إيصال الشحن» | صورة الإيصال | `data-inbound-rcpt` + `data-inbound-file` + سطر/مصغّرة (F45c/d) | ✅ |
| `openCardMore` ⋮ | تعديل/سجلّ/خيارات | `data-inbound-more` (📜 المراسلات · ✏️ تعديل · تغيير الرقم) | ✅ |
| تغيير/كتابة رقم التتبّع | | `data-inbound-num` | ✅ |
| أجرة الشحن | | `data-inbound-fee` (+ فحص بصري ١٩ ك١: صُلّح تضييق الزرّ) | ✅ |
| `custNotify` · `contactCustomerPending/Arrival` · `openAfterDeliveryMessage` · `notifyOrderFrozen` · `shareOrder/Pdf` · `printOrder` · `storeOrderInvoice` | كلّها للزبون/الفاتورة | — | لا ينطبق (الجاية بلا زبون) |

الخلاصة: كلّ إجراء ينطبق على شحنة جاية موجود. الناقص الوحيد المحتمل = مراجعة حيّة بإيصال حقيقي (المصغّرة الكسولة) — مو ثغرة زرّ.
