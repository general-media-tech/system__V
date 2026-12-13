# 📝 دراسة POS-D09 — نقطة البيع: عملاء كجهات اتصال · ملفّ الفاتورة الحرّ · ماسح الأدمن الموحّد · زرّ المرتجع (طلبات A1797)

> الحالة: مراجَعة ✅ — الجلسة A (seq A1824 «خلي تركيزك على انهاء نقطه البيع … وضع خطط لكلاوت العادي») — التعديلات حسب أجوبة المالك A1800 تحت «🔁 المراجعة»
> البنود: POS-F23 · POS-F24 · POS-F25 · POS-F26 (قسم «🛒 الأداة ٦ — نقطة البيع» · «### 🆕 طلبات A1797»)
> المصدر: seq A1797 (٦ ك١ ٢٠٢٦-١٢-١٣ · `docs/أرشيف_المالك/١_برومبتات_وطريقة_العمل_والدستور_2026-12.md` م-A1823) · الحجم: ك (٢٤ مرحلة) · الحالة بالخطّة: ⏳
> ملاحظة تنفيذ: **لا مرحلة هنا تُنشر لحالها** — كلّها تُجمَّع بنشر واحد للأداة (٦ل/٦م). المراحل المعلَّمة «🧠 للجلسة» ما بتنعطى للخارجي (قاعدة/مال/قرار).

## ① الطلب حرفياً

### أ) طلب A1797 (نصّه الكامل — واحد، لأربعة بنود)
> «[seq 1797] نقطه البيع
> لازم يكون فيها ايضا زبائنها او عملائها وبحسب مصدرهم والى اخره كجهات اتصال
> ايضا بيحسن بيفوت على الملفه الشخصي نحن حاكين هذا الموضوع بكثير من زمان فوت على ملف الشخصي بيغير مثلا الاشياء اللي بتنكتب على الفاتوره اسم مركزه واسم الشخص والى اخره يعني لازم يكون عنده مساحه حريه نوعا ما
> اهم شيء سهوله الاسكنر وخاصه عند داخل نقطه البيع كادمن
> سواء الجرد النقل يعني ممكن يحدد كذا منتج وبعدين يختار اذا نقل او حذف او اضافه او ما بعرف شو الخيارات الموجوده يعني لازم تكون كلها موجوده يعني الاسكانر يكون شيء كثير حلو
> حتى ممكن يكون سكنر لجهاز ايمي مباع
> فورا يفتح لنا مثلا صفحته فاتورته كفالته الى اخره ما بعرف شو لازم تكون يعني انت لحالك لازم تكون تعرف هذا الموضوع
> انشاء المرتجع انا ما لقيتها وينها»

| البند | الجملة المقابلة بنص المالك | شرح الخطّة (حسب_الأداة.md) |
|---|---|---|
| POS-F23 | «لازم يكون فيها ايضا زبائنها او عملائها وبحسب مصدرهم … كجهات اتصال» | عملاء النقطة كجهات اتصال مع مصدر الزبون (واتساب · زيارة · إحالة · سوشال …) |
| POS-F24 | «فوت على ملف الشخصي بيغير … اسم مركزه واسم الشخص … مساحه حريه نوعا ما» | ملفّ حرّ للفاتورة: اسم المركز · اسم البائع · سطور رأس/تذييل — الشعار والاسم القانوني ثابتان |
| POS-F25 | «اهم شيء سهوله الاسكنر وخاصه … كادمن … ممكن يحدد كذا منتج وبعدين يختار نقل أو حذف أو اضافه … سكنر لجهاز ايمي مباع فورا يفتح … فاتورته كفالته» | ماسح الأدمن الموحّد |
| POS-F26 | «انشاء المرتجع انا ما لقيتها وينها» | زرّ «↩️ مرتجع» ظاهر بالترويسة |

### ب) طلبات أقدم على نفس المواضيع (من الأرشيف الحرفي — لا نكرّر ولا نناقض)
| seq | الموضوع | النصّ الحرفي |
|---|---|---|
| 164 (م-0201 · ٢٧ ت١) | جهات الاتصال | «تصدير جهات الاتصال عم يكون pdf وهذا الشيء غلط لازم يتصدر ملف جهات اتصال عشان يتثبت فورا … انكتب التالي: أ. ثم اسم العميل ثم المحترم» ⇐ **انعمل** (`customersVcf` بـadmin_pos.html:4726 · `t_customers_vcf`) |
| 164 | مزامنة | «وزامن جهات الاتصال من كل مكان الان موجود في سواء في الاوردرات القديمه او في الفواتير القديمه او في كل مكان … لازم نحتفظ في العملاء يكون عندنا قاعده» ⇐ **انعمل** (`syncCustomersEverywhere` admin_pos:5019) |
| 164 | ملف العميل | «ملف العميل لازم يطلع عندي اوردرات … شو اشترى من عندنا ومين ادخله انا مستخدم او اي نقطه تبيع» ⇐ ADMIN-F06 ✅ |
| 828 | عنوان/مكتب الزبون | «لما احط بيانات عميل باي مكان وفي شي اختلف يسالني فورا … كتير زبائن ما الهن عنوان او مكتب معين، لما عم ارجع حط ما عم ينحفظ» ⇐ `gmt-custsync.js` ✅ |
| 874 | اقتراح الأسماء | «بكلّ مكان لازم نكتب فيه اسم العميل لازم يطلع لي من السجلّ» ⇐ `gmt-custpick.js` ✅ |
| B1045 | عميل دائم/دين | «سجل لعملاء شراء دائمين … بالدين» ⇐ `is_regular` + `gmt-custledger.js` ✅ |
| 96 (م-0144 · ٢٥ ت١) | الملفّ الشخصي | «كل مستخدم له ملف الشخصي والادمن بيدخل على ملف الشخصي … المكتوب على الفاتوره اسم الفرع مو الفرع يعني مكتوب على الفاتوره اسم المركز بينكتب فوق في فرع كذا نقطه بيع واسم الشخص اللي بنكتب على الفاتوره واسم المستخدم وكلمه السر» ⇐ **انعمل جزئياً**: اسم المركز فقط (`centerLine`) · «اسم الشخص» = `display_name` بالحرارية بس |
| 1038 · 1039 (B) | IMEI/Serial | «نظام GMT الذكي لإدارة IMEI و Serial Numbers» (رأس `gmt-serial.js`) ⇐ ✅ تحليل محلّي + `gmt_serials` + ربط الكفالة والمرتجع |
| 972 | جرد النقطة | «نظام جرد قويّ في نقطة البيع … ترسل للإدارة، والإدارة إمّا بتعمل تسوية أو تراجعني — ما بتتنقص مباشرة» (رأس `gmt-reconcile.js`) ⇐ **قيد ملزِم لأيّ إجراء مخزون بالماسح** |
| 1722 (B) | جرد «امسح وامشي» | «بجرد نقطه البيع لازم يكون خلاص فورا افتح ودق الباركود وامشي باركود وامشي مثل النقل» ⇐ POS-F21 ✅ |
| B1468 (POS-D06) | نقل بالمسح كأدمن | «انا بدخل كادمن جوات نقطه بيع بدقه باركودات بنقلهم» ⇐ **⏳ للجلسة A** (يعتمد عليه F25 للنقل) |
| 189 | المرتجع | «انشاء المرتجع للفاتوره بالاوردر من الاوردرات فقط» (TASK-0261) — **حصراً لفواتير الأوردر**؛ فواتير النقطة العاديّة مرتجعها من السجلّ |
| A1209 | مرتجع تالف | كلّ مرتجع يبدأ «سليمة» (`refund-condition`) ✅ |

## ② الموجود اليوم (ملفّ:سطر — لا نكرّر)

### F23 — العملاء
- جدول `gmt_customers` (name · phone · address · branch_key · branch_name · last_invoice · is_blocked · is_regular · credit_limit · customer_type[wholesale/retail/maintenance] · notes · note). **عمود `source` موجود أصلاً** (SQL `tools/sql/B1317_store_signups.sql`: `source` · `signup_at` · `city` · `signup_coupon` · `contacted_at` · `contacted_by`) وقيمته الوحيدة المعروفة `store_signup` (`t_store_onboard`). ⚠️ **ما منعرف إذا SQL B1317 مطبَّق على القاعدة الحيّة** ⇐ تحقّق الجلسة (المرحلة a).
- RLS (`B0523_lock_customers.sql`): **القراءة والتعديل والحذف لمن معه جلسة خادم**، الإدراج مفتوح ⇐ شاشة العملاء بنقطة البيع لازم تتعامل مع «ما في جلسة خادم» (`GMTAccount.needsServerSession`) برسالة واضحة لا بصفر كاذب.
- POS اليوم: اقتراح الأسماء `custSearchLive` (pos.html:11203 · «زبائن فرعي أولاً» + `GMTCustCache` أوفلاين) · العملاء الدائمون `_posRegulars` (:8417) · الحفظ بعد البيع `saveCustomerAuto` (:11304) ⇐ `GMTCust.fill` (`gmt-custsync.js`) · إنشاء فوري `GMTCust.reconcile(..., {source:'pos'})` (:9252 — ⚠️ `source` هون **وسم المنادي للسؤال** مو العمود!). **ما في شاشة «العملاء» بنقطة البيع** (الـviews: products · cart · checkout · print · success · refund · invoices).
- التصدير: `customersVcf/_vcfPhone/_vcfEsc/exportCustomersVcf` **داخل admin_pos.html** (:4715–4750) بصيغة «أ. الاسم المحترم» + NOTE (الفرع · التصنيف · الملاحظة) — لا يحوي المصدر. تبويب العملاء بالأدمن: `loadCustomers` (:4592) · `setCustomerType` · `editCustomerNote` · `editCustomerInfo` · `_saveCustField` (:4645).
- اختبارات: `t_custsync` · `t_customers_vcf` · `t_customers_sync` · `t_custcache` · `t_store_onboard` · `t_store_signups` · `t_pos_coupon_customer` · `t_custpick`.

### F24 — ملفّ الفاتورة
- «الملفّ الشخصي» = مفتاح `user_profile_<id>` بـ`gmt_settings` (JSON: `center` · `photo` · `updated_at`) عبر `GMTAccount.saveProfile/profile` (`gmt-account.js:265–277`) + نسخة محلية `gmt_profile_<id>` + `gmt_session.center_name`. تحريره من **home.html** «حسابي» (`meDialog` :1243: الاسم · اسم الدخول · اسم المركز · الصورة · كلمة السرّ) ومن نموذج التسجيل (:734).
- الطباعة: `getInvoiceData()` (pos.html:4205) للسلّة الحالية · `getHistInvoiceData` (:4440) للسجلّ · `centerLine(invoiceRow)` (:4716) ⇒ `{{center_name}}` · قالب A4 (`GMTInvoiceTpl.B` بـgmt-invoice-tpl.js:20) مفاتيحه: `branch_name · center_name · username · notes · …` وقالب الحراري `CANON` مفاتيحه: `branch_name · username_cashier · notes · …` (**بلا `center_name`!**).
- ⚠️ **مفاتيح مضلِّلة اليوم:** `{{username}}` بقالب A4 = **اسم الفرع** (`username: branch.name` :4229) و`{{username_cashier}}` = `currentUser.display_name` (:4230) ولا يظهر إلّا بالحراري. فاتورة السجلّ تقرأ `invoiceRow.cashier_name` (:4463).
- ⚠️ `fill()` بـ`gmt-invoice-tpl.js:25–38` **لا تعمل escape** للقيم (تحقن النصّ خام بالنافذة) ⇒ أيّ نصّ حرّ جديد لازم ينعمل له escape **عند بناء البيانات** لا بالقالب.
- ثابت بالقالب (مطلوب بقاؤه): «مجموعة ميديا تيك التجارية» · الشعار · وسطر الشكر «شكراً لاختياركم شركة جنرال ميديا تك …».
- لا عمود صريح لـ`center_name` بأيّ SQL بالمستودع (pos.html ما بتحفظه بالـinsert؛ orders.html:6550 بتقراه `select=center_name` من الفاتورة) ⇒ **ما منعرف إذا الفاتورة بتحفظ لقطة المركز** — فإعادة طباعة فاتورة قديمة بتاخد مركز المستخدم الحالي (انحدار صامت). تحقّق 🧠.
- الأدمن داخل النقطة: `adminEnterBranch` (:3026) بيعمل `acting_admin` باسم المشغّل (`gmt_operator_name`) بدون `gmt_users.id` ⇒ ما له `user_profile_<id>`.

### F25 — الماسح
- كاميرا/سكانر: `GMTScan.camera(cb,{continuous,title})` · `GMTScan.listen/attach` (`gmt-scan.js`) · العدسة `GMTLens.open` (`posOpenLens` :5731) · ماسح الباركود القديم `openScanner/onScanResult` (:10136) · جرد: `openStockCount` (:5638) ⇒ `scHandleEnter` (:5897 — «امسح وامشي» + قائمة «❓ مو معروف») ⇒ `_scCounts`/`_scUnk`/`_scPersist` ⇒ `scSaveDraft/scFinishAndReport` (يرسل للمراجعة `stock_counts` details.status=submitted) · مطابقة الباركود المتسامحة `GMTScanRecv.index/match` (`gmt-scanrecv.js` — **غير محمّل بـpos.html**).
- IMEI/سيريال: `GMTSerial.parse(raw)` ⇒ `{candidates:[{code,kind,sure}],clear}` · `codesOf(item)` · `markReturned` · جدول `gmt_serials` (code · kind · product_id · product_name · status[in_stock/sold/returned/warranty/void] · sale_invoice_id · sale_inv_number · customer_name/phone · sold_at · **history jsonb [{at,ev,by,ref}]**) — قراءة مفتوحة (`select using(true)`) · فحص مركزي `posSerialCheck` (:8303).
- الفاتورة: `openInvDetailModal(invId)` (:5138) بأزرار طباعة/«🛡️ كفالة» `warrantyFromHistory`/«↩ مرتجع» · تقرأ من `allHistoryInvoices` **(فروع النقطة الحالية فقط، آخر ٤٠٠)**. الكفالة: جدول `warranties` بقاعدة **WARRANTY المنفصلة** (`GMT_DB.WARRANTY`) — أعمدة `serial_no · invoice_no · short_id` (:6828–6850) · رابط `guarantee.html?w=<short_id>`.
- إجراءات الأدمن: النقل `GMTStock.createTransfer({from,to,items,creator})` (`gmt-stock.js:555`) — «نقل بالمسح كأدمن» = POS-D06 ⏳ · التسوية: `GMTStock.rebuild` + مراجعة `gmt-reconcile.js`/`أداة_التسويات.html` (**لا تطبيق مباشر من النقطة** — seq 972) · سجلّ الحركة `openMovesLog` (:3163).
- مدخل أدمن النقطة: `GMTRole.isAdmin()` (مستعمل بـ٢٠ موضعاً) · قائمة «المزيد» `#hdr-more-menu` (:1432) فيها «📥 …/جرد/باركود/تقرير» (:1474–1482).

### F26 — المرتجع
- المسار الوحيد: سجلّ الفواتير `openInvoiceHistory` ⇒ بطاقة ⇒ `openInvDetailModal` ⇒ زرّ «↩ مرتجع» (:5301) ⇒ `startRefundFromHistory(invId)` (:5070) ⇒ `openRefundView(inv, items)` (:6712) ⇒ شاشة `#v-refund` ⇒ `_confirmRefundInner` (١٢ حماية — انظر POS-D01).
- ⚠️ `startRefundFromHistory` بيعمل `allHistoryInvoices.find(...)` وإذا ما لقى بيرمي «الفاتورة غير موجودة» ⇒ أيّ مدخل جديد **لازم** يدفع الفاتورة بالمصفوفة أوّلاً — النمط الجاهز بـpos.html:4910 (`allHistoryInvoices.push(inv)` بعد `findInvoice()`).
- مدخل خارجي موجود: `pos.html?refund=<id>&inv=<رقم>&order=<id>&then=none|edit|reinvoice` (:4833) و`?view=<id>` — **خاصّ بالأوردرات** (seq 189).
- الترويسة `.hdr-actions` (:1413): الأزرار الحالية «📒 سجل الحركة» · «الفواتير» · «إنشاء كفالة» · «المزيد» · خروج.

## ③ الفجوة
- **F23:** (١) ما في مكان بنقطة البيع تشوف فيه زبائنك ولا تتصل/تراسل أو تصدّرهم؛ (٢) ما في **مصدر** (واتساب/زيارة/إحالة/سوشال) — العمود موجود بس القيم والواجهة ما في؛ (٣) التصدير ما بيحمل المصدر وهو بالأدمن بس.
- **F24:** اسم الشخص/البائع ورأس وتذييل حرّين غير موجودين؛ `username` بالـA4 مضلِّل؛ الحراري بلا مركز؛ ما في معاينة؛ إعادة الطباعة بلا لقطة.
- **F25:** ما في ماسح موحّد: كلّ إجراء له مسح مستقلّ (جرد فقط)؛ النقل D06 ما انبنى؛ ما في تسوية بالمسح؛ ومسح IMEI مباع ما بيروح لشي.
- **F26:** ما في زرّ ظاهر ولا بحث برقم الفاتورة ولا مسح سيريال.

## ④ حالات المستعمل والحالات الطرفية
- كاشير عادي مقابل أدمن داخل النقطة (`acting_admin`): الماسح الموحّد **للأدمن فقط**؛ زرّ المرتجع للجميع (نفس صلاحية سجلّ الفواتير الحالية).
- لا اتصال: قائمة الزبائن بتقرأ `GMTCustCache` (قراءة فقط) وتنبّه «بدون إنترنت»؛ الماسح بيحتفظ بالقائمة محلياً (مسودّة) ولا يكتب مخزوناً.
- سيريال مكرّر ضمن القائمة ⇒ يتجاهل مع صوت/تنبيه (لا يزيد العدد). سيريال بمنتج `serial_req` فارغ ⇒ يُعامل كباركود عادي.
- سيريال «مباع» ببيع **فرع تاني** ⇒ الفاتورة تُجلب بالـid مو من `allHistoryInvoices`؛ الإرجاع لفرع آخر: `openRefundView` ما بيمنع — تحقّق بالقراءة قبل فتح الزرّ (المرحلة v) وإلّا اعرض «فاتورة فرع X — الإرجاع من هناك».
- فاتورة هي نفسها مرتجع (`is_refund`/سالبة) ⇒ ما فيها زرّ مرتجع.
- فاتورة أوردر (`order_id`/`order_serial`) ⇒ حسب seq 189 المرتجع من الأوردرات: عرض رسالة توجيه بدل فتح الشاشة (تحقّق بقراءة `openInvDetailModal` ما الذي يفعله اليوم قبل التقرير).
- حقول نصّ حرّ (مركز/سطور) بحروف RTL/LTR مختلطة ورموز HTML ⇒ escape + حدّ طول + سطر واحد لكلّ سطر.
- اسم عميل بلا رقم ⇒ ما بينعرض بقائمة جهات الاتصال/التصدير (لا vCard بلا TEL — `customersVcf` بيتخطّاه أصلاً).
- جهاز يقرأ الباركود كلوحة مفاتيح (`GMTScan.listen`) أثناء ما نافذة الماسح مفتوحة ⇒ ما يسرق الحروف من حقل البحث (حاجز ٣٥ms الموجود).

## ⑤ خريطة الأثر (كلّ قارئ وكاتب — قبل أيّ تعديل grep هالقوائم)

**`gmt_customers.source` (حقل جديد القيم):**
- كتّاب: `gmt-custsync.js` (`insertRow` :63 · `patchRow` :54) ⇐ منها pos.html:9252/11308 · orders.html:4221/8983 · الكفالة/المتجر عبر `GMTCust.fill` · `gmt_store_register` (SQL) · `syncCustomersEverywhere` (admin_pos:5064) · `gmt-quotes.js:45` (POST يدوي) · `editCustomerInfo` (admin_pos:4650).
- قرّاء: `loadCustomers` (admin_pos:4601 `select=*`) · `gmt-custpick.js:26` (select محدّد) · `gmt-custcache.js:155` · POS :11203/11217/8417/11285/11377 · `customersVcf` · `t_store_signups` (`source:'store_signup'`).
- القاعدة: **ما نكتب فوق `source` موجودة** (store_signup خاصّة) — ملء الفارغ فقط (نفس فلسفة B0511).

**`user_profile_<id>` (حقول جديدة: seller · header_lines · footer_lines):**
- كتّاب: `GMTAccount.saveProfile` (gmt-account.js:265) ⇐ home `meDialog` (:1264) · signup (:928) · `updateSelf` (:347).
- قرّاء: `GMTAccount.profile/profileCached` · `centerLine` (pos:4716) · gmt-account:158/254 (يعيد بناء `gmt_session.center_name`).
- `center_name` قرّاء إضافيون: pos:4215/4448 · orders:6550 · قوالب gmt-invoice-tpl:134/170 (`' '` ثابتة للمتجر/العرض ⇒ لا تُمَس).
- مفاتيح القالب `username/username_cashier/notes` قرّاؤها: `getInvoiceData` · `getHistInvoiceData` · `openPrintThermal` (:4362) · `gmt-invoice-tpl.js` `storeHTML/quoteHTML` (يفرضوا `username` خاصّتهم) ⇐ **أيّ تغيير بمعنى `username` لازم يضلّ مقصوراً على فاتورة نقطة البيع**.

**الماسح:** `_scCounts/_scUnk/_scOrder` (localStorage `_scKey()`) + `stock_counts` WIP على الخادم · `gmt_serials.history` · `GMTStock.*` · `branch_stock_transfers`/`stock_transfer_items` · `allHistoryInvoices` · `openInvDetailModal` · `warranties`.

**المرتجع:** `allHistoryInvoices` (يُقرأ بـ`startRefundFromHistory`/`printInvoiceFromDetail`/`executeAdminInvoice`/`toggleInvHistDetail`) · `refundInvoice/refundItems` (`openRefundView`) · `window.__gmtAfterRefund` (النمط :4850) · `exch-bar` (الاستبدال POS-D01 — لا يتأثّر).

## ⑥ الخطّة بمراحل (ترتيب التنفيذ المقترح)
| # | المرحلة | النوع | يعتمد | ملفّات رئيسية |
|---|---|---|---|---|
| a | تحقّق `source`/RLS + قاموس القيم | 🧠 للجلسة | — | (قاعدة · قراءة فقط) |
| b | `gmt-custsrc.js` قاموس المصدر | ص | a | ملفّ جديد |
| c | حفظ المصدر بـ`gmt-custsync.js` | و | b | custsync · pos.html صغير |
| d | حقل «مصدر الزبون» بنموذج الدفع | ص | c | pos.html |
| e | استخراج vCard لـ`gmt-vcf.js` | ص | — | gmt-vcf.js · admin_pos.html |
| f | شاشة «👥 زبائني» بالنقطة | و | b · e | pos.html |
| g | تصدير .vcf من النقطة (فلتر مصدر/فرع) | ص | e · f | pos.html |
| h | عمود/فلتر/تعديل المصدر بالأدمن | ص | b | admin_pos.html |
| i | تعبئة مصدر الزبائن القدامى | 🧠 للجلسة | a · h | (بيانات) |
| j | قرار مخطّط ملفّ الفاتورة + اللقطة | 🧠 للجلسة | — | — |
| k | `gmt-invoice-profile.js` (نقيّ) | ص | j | ملفّ جديد |
| l | محرّر «🧾 ملف الفاتورة» بالنقطة + معاينة | و | k | pos.html |
| m | ربط قالب A4 | و | k | gmt-invoice-tpl.js · pos.html |
| n | ربط القالب الحراري | و | k · m | gmt-invoice-tpl.js · pos.html |
| o | زرّ المحرّر بـ«حسابي» بالرئيسية | ص | l | home.html (⚠️ أداة B) |
| p | لقطة المركز على الفاتورة المحفوظة | 🧠 للجلسة | j | (قاعدة) |
| q | `gmt-adminscan.js` نواة نقيّة | و | — | ملفّ جديد |
| r | واجهة الماسح (قائمة + مسح متتالي) | و | q | pos.html |
| s | مسار الجهاز المباع (فاتورة+كفالة+سجلّ) | و | q · r · w | pos.html |
| t | إجراء «جرد» | و | r | pos.html |
| u | إجراء «نقل» (= POS-D06) | 🧠 للجلسة | r | gmt-stock/pos |
| v | إجراء «تسوية إضافة/حذف» | 🧠 للجلسة | r | gmt-reconcile/pos |
| w | زرّ «↩️ مرتجع» بالترويسة + بحث/مسح | و | — | pos.html |
| x | فحص متصفّح شامل + مسح مزالق + بطاقة «شو الجديد» | و | الكلّ | tests · gmt-whatsnew |

(الرمز: ص صغير · و وسط. **المرحلة `s` تحتاج `w` أوّلاً** (زرّ المرتجع داخل بطاقة الجهاز) ⇒ الترتيب الفعلي `…r ⇒ w ⇒ s`. أحرف المراحل بقسم ⑦ مطابقة لهذا الجدول حرفياً.)

## ⑦ مواصفات المراحل (صيغة الحزمة)

### POS-D09a
- العنوان: 🧠 تحقّق عمود `source` وقاموس القيم
- منجز: ✅ a111 (13 ك1) — `gmt_customers.source text` موجود · سياسات RLS `insert/select/update` موجودة · القيم الحيّة: فارغ ١٩٣ · `store_signup` ٢ · `owner` ١ · القاموس المعتمد تحت (جواب المالك ٣: «من وين انضاف»)
- للجلسة (لا يُسلَّم للخارجي): (١) تأكيد على القاعدة الحيّة أنّ `gmt_customers.source` موجود وسياسة RLS تسمح بـ`insert/update` بالعمود (قراءة فقط · `get_advisors`) (٢) اعتماد القاموس: `whatsapp` واتساب · `visit` زيارة للمحل · `referral` إحالة · `social` سوشال (انستغرام/فيسبوك) · `store_signup` (قائم) · `other` أخرى · (٣) قرار «هل العمود نصّ حرّ أم قيم محصورة» — الموصى به: **نصّ بقيم القاموس** + `other` مع ملاحظة، بلا enum بالقاعدة (ما في ترحيل).
- لا DDL إلّا إذا العمود غائب ⇐ حينها SQL بموافقة المالك.
- القبول: مذكرة قصيرة بخطّة الأداة بقرار القاموس.

### POS-D09b
- منجز: ✅ a114 (تسليم GMT-DLV-0042-r2)
- العنوان: وحدة قاموس مصدر الزبون
- كلام المالك: «زبائنها او عملائها وبحسب مصدرهم» (A1797)
- الملفّات: `gmt-custsrc.js` (جديد) · `tests/harness/t_cust_source_pure.js` (جديد)
- للقراءة: `gmt-serial.js` (نمط وحدة تُختبر بلا متصفّح: `module.exports` + `window`) · `tests/harness/t_serial_parse.js`
- الخطوات: ١) `GMTCustSrc = { LIST:[{k,t,ic}], label(k), norm(v), isKnown(k), fromCaller(tag) }` — **القاموس المعتمد (جواب المالك ٣ «من وين انضاف: نقطة بيع · متجر · أوردرات … إلخ» — مو واتساب/سوشال):** `pos` 🧾 نقطة بيع · `store_signup` 🛍️ تسجيل بالمتجر (قائم بالقاعدة) · `store` 🛒 طلب من المتجر · `orders` 📦 الأوردرات · `warranty` 🛡️ الكفالة · `admin` 🗂️ إضافة من الإدارة · `owner` 👤 المالك (قائم بالقاعدة) · `other` أخرى. `norm` يقبل المفتاح أو التسمية العربيّة ويرجع `''` للمجهول · `fromCaller(tag)` يحوّل وسم المنادي الموجود بـ`gmt-custsync.js` (`opts.source`: 'pos'/'orders'/'warranty'/'store'…) لمفتاح القاموس (المجهول ⇒ `''`) ٢) لا اعتماد على DOM ولا شبكة ٣) الاختبار: كلّ مفتاح له label · `norm('store_signup')` يبقى · المجهول ⇒ `''`.
- ممنوع: أيّ ملفّ غير الجديدين · أيّ مفتاح خارج القاموس المعتمد من a.
- القبول: `node t_cust_source_pure.js` ALL PASS · `syntax.js`.
- المزالق: لا تنشئ `source` بمعنى وسم المنادي (`opts.source:'pos'`) — هذا اسم مختلف.

### POS-D09c
- منجز: ✅ a114 (تسليم GMT-DLV-0042-r2)
- العنوان: حفظ مصدر الزبون عبر `GMTCust`
- كلام المالك: «بحسب مصدرهم» (A1797) · قاعدة B0511 «ما كُتب فارغاً لا يمسح المحفوظ»
- الملفّات: `gmt-custsync.js` · `pos.html` (سطر `saveCustomerAuto` :11304 و:9252 فقط) · `tests/harness/t_cust_source_save.js` (جديد)
- للقراءة: `gmt-custsync.js` كلّه · `t_custsync.js` · `t_store_onboard.js`
- الخطوات: ٠) **المصدر تلقائي من مكان الإضافة — ما في سؤال ولا حقل** (جواب المالك ٣): القيمة = `GMTCustSrc.fromCaller(opts.source)` من وسم المنادي الموجود أصلاً (grep `source:` بمنادي `GMTCust` بكلّ الملفّات واكتب الجدول بالتقرير)، وإذا `input.cust_source` صريح بيغلب ١) `reconcile(input)` يقبل `input.cust_source` (قيمة من `GMTCustSrc.norm`) ٢) زبون جديد ⇒ يدخل بالـbody (`body.source`) ٣) زبون موجود **مصدره فارغ** ⇒ يُملأ بالـpatch بلا سؤال ٤) موجود **مصدره غير فارغ** ⇒ **لا يُمسّ** (لا سؤال ولا كتابة) ٥) `insertRow` الأدنى `min` (الاحتياطي عند فشل العمود) يتجاهل `source` ٦) `fetchRow` select يضيف `source` ٧) pos.html: ما في تعديل إلّا إذا مناديه ما بيمرّر `source:'pos'` ⇐ زيده (سطر واحد).
- ممنوع: تغيير سلوك `name`/`address`/السؤال الثلاثي · `source` يُكتب فوق `store_signup`.
- القبول: `t_cust_source_save` (جديد: زبون جديد بمصدر · قديم فارغ يُملأ · قديم `store_signup` يبقى · بلا مصدر ⇒ لا حقل) + `t_custsync` + `t_store_onboard` + `t_pos_coupon_customer` بلا تغيّر.
- المزالق: الملفّ مشترك مع الأوردرات/الكفالة/المتجر ⇒ ممنوع تغيير التوقيع القائم؛ `mock.py` يرجع PGRST204 لعمود غير معرّف — الاختبار يزرع `source` بالمخطّط عبر `H.call('/__opts', {reject_cols:[…]})` كما بـ`t_custsync`.

### POS-D09d
- العنوان: حقل «مصدر الزبون» بنموذج الدفع (اختياري)
- منجز: ✅ ملغاة (A1800 جواب ٣: المصدر تلقائي من مكان الإضافة — لا حقل ولا سؤال) — لا تنفّذها
- كلام المالك: «بحسب مصدرهم» (A1797)
- الملفّات: `pos.html` · `tests/harness/t_pos_cust_source_field.js` (جديد)
- للقراءة: pos.html حول `id="custName"`/`custPhone` (checkout `#v-checkout` :1656–1855) · `t_pos_coupon_customer.js`
- الخطوات: ١) `<select id="custSource">` صغير بجانب الهاتف بخيارات `GMTCustSrc.LIST` + «—» افتراضياً ٢) **اختياري** (لا يمنع البيع ولا يطلب تأكيد) ٣) يظهر فقط حين الاسم/الرقم مكتوبَين وزبون **جديد/بلا مصدر** (استعلم `_custCache`/اقتراح الاسم) ٤) يُحفظ آخر اختيار بـ`localStorage` للجلسة فقط (بدل سؤال كلّ مرّة) ٥) يصفَّر مع `newInvoice()`.
- ممنوع: جعله إلزامياً · تغيير التخطيط على ٣٩٠px بما يغطّي زرّ الحفظ.
- القبول: الاختبار الجديد (اختيار ⇒ `gmt_customers.source` بعد البيع) · `t_pos_e2e` · `t_pos_back` · لقطة ٣٩٠ بلا طفح (`H.open` w:390).
- المزالق: النقر المزدوج على «حفظ» (`__saveAndFinishBusy`) — لا تضف كتابة ثانية بمسار الحفظ.

### POS-D09e
- منجز: ✅ a114 (تسليم GMT-DLV-0042-r2)
- العنوان: وحدة vCard مشتركة
- كلام المالك: seq 164 «ملف جهات اتصال … أ. اسم العميل المحترم»
- الملفّات: `gmt-vcf.js` (جديد) · `admin_pos.html` (حذف النسخ المحلّية :4715–4733 + إضافة `<script>`) · `tests/harness/t_customers_vcf.js` (يُحدَّث إن لزم فقط)
- للقراءة: admin_pos.html:4715–4760 · `t_customers_vcf.js`
- الخطوات: ١) انقل `_vcfEsc/_vcfPhone/customersVcf(list, ctx)` حرفياً لـ`GMTVcf` (`ctx.branchName(c)` و`ctx.typeLabel(c)` تُمرَّر من المنادي) ٢) أضف `c.source` للـNOTE عبر `GMTCustSrc.label` إن حُمّلت ٣) admin_pos ينادي `GMTVcf.build(list, ctx)` بنفس المخرجات الحالية بايت ببايت لبيانات الاختبار القديمة.
- ممنوع: تغيير صيغة الاسم «أ. … المحترم» · تغيير اسم ملف التنزيل.
- القبول: `t_customers_vcf` بلا تغيير في النتائج المتوقّعة (يُسمح فقط بإضافة سطر المصدر بالـNOTE عند وجوده) · `syntax.js`.
- المزالق: هاتف بلا +963 · الاسم العربي بالملف (`GMT-customers-…vcf` لاتيني — لا تغيّره).

### POS-D09f
- منجز: ✅ a114 (تسليم GMT-DLV-0042-r2)
- العنوان: شاشة «👥 زبائني» بنقطة البيع
- كلام المالك: «لازم يكون فيها ايضا زبائنها او عملائها … كجهات اتصال» (A1797)
- الملفّات: `gmt-mycust.js` (جديد) · `pos.html` (سطرين: `<script src="gmt-mycust.js">` + عنصر القائمة) · `tests/harness/t_pos_customers_screen.js` (جديد)
- للقراءة: `custSearchLive` (:11203) · `_posRegulars` (:8417) · `GMTCustCache` · `gmt-account.js` `needsServerSession` · نمط نافذة بـ`data-gmt-modal` (:5846 `scWhere`/:10308) · `docs/دستور_الأداة_الجديدة.md` (البنود ١ ٣ ٤ ٩ ١٤)
- الخطوات: ٠) **الشاشة كلّها بوحدة `gmt-mycust.js`** (`GMTMyCust.open({branchKey, branchName, isAdmin})`) مو جوّا pos.html — اقتراح المالك A1816: نقطة البيع كاشير بس، و«زبائني» رح ينفتح كمان من الرئيسيّة (سطر واحد للجلسة B لاحقاً) ١) عنصر بقائمة «المزيد» (`#hdr-more-menu`) «👥 زبائني» + `data-hint` بينادي `GMTMyCust.open` ٢) نافذة بـ`data-gmt-modal` و«→ رجوع» ظاهر ٣) تقرأ `gmt_customers?branch_key=eq.<الفرع>` (+ دائمون `is_regular`) `select=id,name,phone,address,source,customer_type,is_blocked,last_invoice,created_at&order=created_at.desc&limit=…` بترقيم ٥٠ + «عرض المزيد» ٤) بحث واحد (الاسم/الرقم) + شرائح فلتر المصدر ٥) بطاقة: الاسم · الرقم · شارة المصدر · «📞 اتصال» (`tel:`) · «💬 واتساب» (`GMTWhatsApp.open`) · «🧾 فواتيره» (يفتح سجلّ الفواتير مفلتراً بالرقم) ٦) فشل القراءة (403 بلا جلسة خادم/شبكة) ⇒ رسالة عربية + «من الذاكرة المحلية» عبر `GMTCustCache.search` — **ممنوع عرض 0 زبون كأنه حقيقة** ٧) المحظور (`is_blocked`) بعلامة ولا زرّ واتساب.
- ممنوع: كتابة أيّ حقل · عرض زبائن فروع أخرى للكاشير (الأدمن داخل النقطة يشوف فرع النقطة فقط هلّق) · تضخيم `pos.html` بـCSS عام — استعمل صفوف موجودة.
- القبول: الاختبار الجديد (بذر ٣ زبائن بمصادر مختلفة ⇒ تظهر · فلتر المصدر · بحث · رسالة عند `rls_block`) · `t_pos_back` (رجوع الهاتف يسكّرها) · `t_all_buttons`/`t_pos_btn_labels` (كلّ زرّ له أثر) · لقطتا ٣٩٠/١٣٦٦.
- المزالق: `H.seed()` يزرع «زبون سابق» بفرع `haleb`؛ جلسة الاختبار بفرع `daraa` ⇒ أضف بذرك بالفرع الصحيح · الأحدث فوق (دستور ٣).

### POS-D09g
- منجز: ✅ a114 (تسليم GMT-DLV-0042-r2)
- العنوان: تصدير جهات الاتصال من نقطة البيع
- كلام المالك: seq 164 «لازم يتصدر ملف جهات اتصال عشان يتثبت فورا»
- الملفّات: `gmt-mycust.js` · `tests/harness/t_pos_customers_vcf.js` (جديد)
- للقراءة: `exportCustomersVcf` (admin_pos:4738) · `gmt-vcf.js` (من e) · `t_customers_vcf.js`
- الخطوات: ١) زرّ «⬇️ جهات اتصال (.vcf)» بنافذة f يصدّر **المعروض بعد الفلتر** (مصدر/بحث) ٢) تنزيل مباشر `Blob text/x-vcard` باسم لاتيني `GMT-customers-<تاريخ>.vcf` (نفس نمط الأدمن — ليس `GMTShare.deliver`) ٣) NOTE فيه «المصدر: …».
- ممنوع: تصدير زبائن فرع آخر · تضمين `credit_limit`/الدين بالـvCard (مال).
- القبول: الاختبار بنمط `t_customers_vcf` (`waitForEvent('download')`) · أسماء بلا رقم تُتخطّى.
- المزالق: صفحة ما `allCustomers` — تقرأ من قائمة f المحمّلة (جوّا `gmt-mycust.js`) · `<script src="gmt-vcf.js">` بيتحمّل من pos.html قبل `gmt-mycust.js` (سطر بالمرحلة f إذا مو موجود).

### POS-D09h
- منجز: ✅ a114 (تسليم GMT-DLV-0042-r2)
- العنوان: المصدر بإدارة العملاء (أدمن النقطة)
- كلام المالك: «بحسب مصدرهم» (A1797)
- الملفّات: `admin_pos.html` · `tests/harness/t_admin_cust_source.js` (جديد)
- للقراءة: `setCustomerType` (:4630) · `renderCustomers` · `_saveCustField` · `t_customer_profile.js`
- الخطوات: ١) عمود/شارة «المصدر» بجدول العملاء + فلتر (مثل `_custTypeFlt`) ٢) زرّ «تعيين المصدر» بنفس نمط `setCustomerType` (`GMTAsk.choose`) يكتب `{source}` عبر `_saveCustField` ٣) التعديل يُسجَّل `GMTAudit.log` (من/إلى) ٤) `store_signup` تظهر «تسجيل المتجر» ولا تُعدَّل إلّا بتأكيد صريح.
- ممنوع: مسح `source` (لا «بلا مصدر» من هون) · تغيير `is_regular`/`credit_limit`.
- القبول: الاختبار + `t_customer_profile` + `t_customers_vcf` + `t_store_signups`.
- المزالق: خطأ «column» ⇒ رسالة «شغّل SQL B1317» كما برسالة `setCustomerType` (نفس نمط الصياغة).

### POS-D09i
- العنوان: 🧠 تعبئة المصدر للقدامى (بيانات)
- منجز: ✅ a111 قرار بلا تعبئة جماعيّة — الدليل القاطع الوحيد (`store_signup` ٢ · `owner` ١) موجود أصلاً؛ الـ١٩٣ الباقيين بيضلّوا فاضيين وبينعرضوا «قديم — غير محدّد» وبيتحدّدوا من شاشة h (لا اختراع)
- للجلسة: لا اختراع — المصدر يُثبَّت فقط حيث في دليل قاطع: `store_signup` (قائم) · وما سواه يبقى فارغاً حتى يحدّده المالك من شاشة h. التقرير قبل/بعد (عدد/مصدر) + موافقة المالك قبل أيّ `UPDATE` جماعي. مرجع: دستور «لا اختراع لأصول الشركة · البيانات القديمة».

### POS-D09j
- العنوان: 🧠 قرار مخطّط «ملفّ الفاتورة» واللقطة
- منجز: ✅ a111 القرار (أجوبة المالك ٤ و٥): المخطّط بـ`user_profile_<id>` (بلا DDL): `{center, header_lines[≤2×≤60], footer_lines[≤2×≤80], history:[{from:ISO, center, header_lines, footer_lines}]}` · «اسم الشخص» = **اسم المستخدم** (`username`) مو حقل حرّ · **اللقطة بلا عمود:** كلّ حفظ للملف بيضيف سطر لـ`history` (آخر ٥٠) ⇐ إعادة طباعة فاتورة قديمة بتختار نسخة الملفّ اللي `from` تبعها ≤ `invoice.created_at` (جواب ٥ «ما بتتغيّر») · الثابت: الشعار · اسم المجموعة · سطر النشاط · الأرقام والمبالغ
- للجلسة: (١) المخطّط ضمن `user_profile_<id>` الحالي (بلا عمود): `{center, seller, header_lines:[≤2 × ≤60 حرف], footer_lines:[≤2 × ≤80 حرف]}` (٢) ما هو ثابت: الشعار · «مجموعة ميديا تيك التجارية» · سطر النشاط · سطر الشكر الأساسي · الأرقام/المبالغ (٣) **اللقطة:** هل نحفظ `center_name` + `seller_name` + السطور على الفاتورة عند البيع (جديد: عمود `invoices.print_profile jsonb` أو استعمال `center_name` إن وُجد) أم نكتفي بالحالي؟ — الموصى به: لقطة (فاتورة قديمة ما تتغيّر) = مرحلة p (٤) الأدمن داخل النقطة: مفتاح الملفّ = اسم المشغّل `gmt_operator_name` مو `user_id`.
- القبول: قرار مكتوب + أسئلة المالك §⑧ مجاوبة أو بقيم افتراضية معلنة.

### POS-D09k
- منجز: ✅ a114 (تسليم GMT-DLV-0042-r2)
- العنوان: وحدة ملفّ الفاتورة النقيّة
- كلام المالك: «اسم مركزه واسم الشخص والى اخره … مساحه حريه نوعا ما» (A1797) · seq 96
- الملفّات: `gmt-invoice-profile.js` (جديد) · `tests/harness/t_invoice_profile_pure.js` (جديد)
- للقراءة: `gmt-account.js:265–277` · `gmt-invoice-tpl.js:22–23` (`esc`) · قرار j
- الخطوات: `GMTInvoiceProfile.sanitize(p)` (trim · إزالة محارف التحكّم/`\n` ضمن السطر · حدود الطول/العدد · بلا HTML) · `toData(p, base)` يرجع `{center_name, username_seller, header_html, footer_html}` **بعد escape** (لأنّ `fill()` ما بتعمل) · فارغ ⇒ يرجع القيم الأصلية حرفياً (لا تغيير بالمخرجات الافتراضية).
- ممنوع: لمس أيّ قالب أو صفحة.
- القبول: اختبار نقيّ: `<script>` ⇒ مُهرَّب · ٣ أسطر ⇒ يُقصّ لـ٢ · عربي/إنجليزي مختلط سليم · الفارغ ⇒ مطابق للأصل · `syntax.js`.
- المزالق: اتجاه النصّ — `<bdi>` حول السطر الحرّ.

### POS-D09l
- منجز: ✅ a114 (تسليم GMT-DLV-0042-r2)
- العنوان: محرّر «🧾 ملف الفاتورة» + معاينة حيّة
- كلام المالك: «بيفوت على الملفه الشخصي … بيغير الاشياء اللي بتنكتب على الفاتوره» (A1797)
- الملفّات: `pos.html` · `gmt-invoice-profile.js` (إضافة `open()` للواجهة) · `tests/harness/t_invoice_profile_ui.js` (جديد)
- للقراءة: `home.html` `meDialog` (:1243) للنمط · `GMTAccount.saveProfile/profile/session` · `adminEnterBranch` (:3026) · `GMTInvoiceTpl.fill/B`
- الخطوات: ١) بند «🧾 ملف الفاتورة» بقائمة المزيد ٢) نافذة `data-gmt-modal`: اسم المركز · اسم البائع · سطرا رأس · سطرا تذييل (+ «استعادة الافتراضي») ٣) معاينة حيّة صغيرة (iframe/`srcdoc` بالقالب B وبيانات تجريبية بلا أسماء/أسعار حقيقية) ٤) الحفظ ⇒ `GMTAccount.saveProfile(session.id, {…})` (+ يحدّث `gmt_session.center_name` كما `updateSelf`) ٥) **أدمن داخل النقطة** (`acting_admin`): مفتاح الملفّ حسب قرار j (اسم المشغّل) — لا تكتب `user_profile_undefined`.
- ممنوع: تغيير كلمة السرّ/اسم الدخول · رفع الصورة (هذا بـ«حسابي») · كتابة الشعار/الاسم القانوني.
- القبول: الاختبار (حفظ ⇒ `gmt_settings.user_profile_<id>` فيه الحقول · إعادة فتح ⇒ القيم · الافتراضي ⇒ يمسحها) · `t_tool_charter` · لقطتا ٣٩٠/١٣٦٦.
- المزالق: `GMTAccount.saveProfile` يدمج مع القديم (لا يحذف `photo`) ✔ · فشل الحفظ بالشبكة ⇒ يحفظ محلياً + رسالة (نمط `updateSelf`).

### POS-D09m
- منجز: ✅ a114 (تسليم GMT-DLV-0042-r2)
- العنوان: ربط قالب A4
- كلام المالك: «اسم مركزه واسم الشخص» (A1797) · seq 96 «واسم الشخص اللي بنكتب على الفاتوره»
- الملفّات: `gmt-invoice-tpl.js` (القالب B فقط) · `pos.html` (`getInvoiceData` :4205 · `getHistInvoiceData` :4440 · `centerLine` :4716) · `tests/harness/t_invoice_profile_a4.js` (جديد)
- للقراءة: `t_invoice_tpl.js` · `t_invoice_onepage.js` · `t_pos_a4_onepage_dim.js` · `gmt-invoice-tpl.js:25–51` (`fill`/`fitOnePage`)
- الخطوات: ١) حقل `{{username}}` بقالب A4 لنقطة البيع: **اسم البائع** إن حُدّد وإلّا اسم الفرع كما اليوم ٢) أضف `{{header_extra}}` تحت `{{center_name}}` و`{{footer_extra}}` تحت سطر الشكر (فارغان افتراضياً) ٣) البيانات من `GMTInvoiceProfile.toData` (escape) ٤) فاتورة السجلّ: **لقطة الفاتورة** (`print_profile`/`center_name`) إن وُجدت (قرار j/p) وإلّا مركز البائع الأصلي مو الطابع الحالي.
- ممنوع: لمس الشعار/الاسم القانوني/سطر الشكر الأساسي · تغيير `storeHTML/quoteHTML` (المتجر والعروض يفرضوا قيمهم).
- القبول: مخرجات الفاتورة بملفّ فارغ **مطابقة حرفياً** لما قبل (لقطة `fill(B, data)` قبل/بعد بالاختبار الجديد) · `t_invoice_tpl` · `t_invoice_onepage` · `t_pos_a4_onepage_dim` (صفحة A4 واحدة مع ٢+٢ سطر) · escape: اسم مركز `<b>x</b>` ⇒ يظهر نصّاً.
- المزالق: القالب B نصّ طويل مرمَّز بـ`\uXXXX` — الاستبدال بـEdit بنصّ مطابق حرفياً/سكربت صغير لا يدويّ · `fitOnePage` يصغّر عند الطول — تحقّق بـ٦ بنود + ٢+٢ سطر.

### POS-D09n
- منجز: ✅ a114 (تسليم GMT-DLV-0042-r2)
- العنوان: ربط القالب الحراري (Canon)
- كلام المالك: نفس m
- الملفّات: `gmt-invoice-tpl.js` (CANON فقط) · `pos.html` (`openPrintThermal` :4362) · `tests/harness/t_invoice_profile_thermal.js` (جديد)
- للقراءة: `t_pos_*thermal*` إن وُجد (`ls tests/harness | grep -i thermal`) · قرار j
- الخطوات: CANON ما فيه `center_name` أصلاً ⇒ أضف سطر المركز + `{{username_cashier}}` = البائع بحقل واحد وسطور الرأس/التذييل بنفس منطق m.
- ممنوع: تغيير عرض ٧٠mm.
- القبول: الاختبار + قيم افتراضية مطابقة.
- المزالق: `dir="ltr"` بالـCANON ⇒ نصّ عربي بسطر حرّ لازم `dir="rtl"` محلي.

### POS-D09o
- منجز: ✅ a114 (تسليم GMT-DLV-0042-r2)
- للجلسة: الجلسة B — `home.html` أداتها (سطرين بعد ما تخلص l) · مرفوعة بـPLAN-B · مو شرط للمراحل بعدها
- العنوان: زرّ المحرّر من «حسابي» بالرئيسية
- كلام المالك: «بيفوت على الملفه الشخصي» (A1797)
- الملفّات: `home.html` (سطران: زرّ داخل `meDialog` + `<script src="gmt-invoice-profile.js">`) · `tests/harness/t_home_invoice_profile_link.js` (جديد)
- للقراءة: home.html:1243–1270 · `t_home_custom.js` · `t_home.js`
- الخطوات: زرّ «🧾 ما يُطبع على فاتورتي» بنهاية قسم المركز ⇒ `GMTInvoiceProfile.open()`.
- ممنوع: أيّ تعديل آخر بـhome.html (الأداة للجلسة B) — **أبلغ الجلسة B قبل الدمج**.
- القبول: `t_home` · `t_home_btn` · `t_home_custom` بلا تغيّر.
- المزالق: الرئيسية لا تحمّل gmt-pos؛ المحرّر لازم يكتفي بـ`GMTAccount` + `GMTAsk`.

### POS-D09p
- منجز: ✅ ملغاة — اللقطة صارت بـ`history` بقرار j (بلا عمود ولا DDL)
- العنوان: 🧠 لقطة ملفّ الفاتورة على السجلّ
- للجلسة: إن اعتُمدت اللقطة (j-٣): عمود جديد = DDL + موافقة المالك + سلوك الفواتير القديمة (بلا لقطة ⇒ تعرض مركز البائع الأصلي من `created_by` إن عُرف وإلّا فارغ — لا اختراع). ثمّ تُنفَّذ كتابة اللقطة بـ`saveAndFinish` (مسار مال/فاتورة ⇒ ما يُفوَّض).

### POS-D09q
- منجز: ✅ a114 (تسليم GMT-DLV-0042-r2)
- العنوان: نواة الماسح الموحّد (نقيّة)
- كلام المالك: «ممكن يحدد كذا منتج وبعدين يختار …» (A1797)
- الملفّات: `gmt-adminscan.js` (جديد) · `tests/harness/t_adminscan_core.js` (جديد)
- للقراءة: `gmt-serial.js` · `gmt-scanrecv.js` (`index/match`) · `scHandleEnter` (pos:5897) · قسم ② F25
- الخطوات: ١) `GMTAdminScan.create({ products, resolveSerial })` ⇒ نموذج: `add(raw)` ⇒ `{type:'product'|'serial-new'|'serial-sold'|'unknown'|'dup', …}` ٢) المنتج: مطابقة باركود متسامحة (صفر بادئ/٠-٩ عربية) ٣) سيريال: `GMTSerial.parse` — `clear` ⇒ يُعتمد · غير واضح ⇒ `{type:'pick', candidates}` ٤) قائمة بنود `{key, pid|code, qty, at}` — الأحدث فوق · `inc/dec/remove/clear/undo` ٥) تخزين مسودّة محلية (`gmt_ascan_<branch>`) ٦) سجلّ إجراءات: `registerAction({id,label,icon,when,run(list)})` — **لا يظهر إجراء بلا `run`** (قاعدة «كلّ زرّ له أثر»).
- ممنوع: DOM · شبكة · كتابة مخزون.
- القبول: اختبار نقيّ (٢٠+ حالة: باركود EAN مع صفر · سيريال Luhn IMEI · مكرّر · مجهول · مباع · undo · مسودّة) · `syntax.js`.
- المزالق: سيريال «رقم صرف ≥٨» غير موثوق (`sure:false`) ⇒ لا يُضاف تلقائياً (نصّ المالك B1038 «لا تخمّن»).

### POS-D09r
- منجز: ✅ a114 (تسليم GMT-DLV-0042-r2)
- العنوان: واجهة الماسح: مسح متتالي ⇒ قائمة ⇒ اختيار إجراء
- كلام المالك: «اهم شيء سهوله الاسكنر وخاصه عند داخل نقطه البيع كادمن» (A1797)
- الملفّات: `pos.html` · `tests/harness/t_adminscan_ui.js` (جديد)
- للقراءة: `scStartScan` (:6236) · `GMTScan.camera/listen` · `docs/دستور_الأداة_الجديدة.md` · `t_pos_count_where.js`
- الخطوات: ١) بند «📡 ماسح الأدمن» بقائمة المزيد **للأدمن فقط** (`GMTRole.isAdmin()`) ٢) نافذة `data-gmt-modal`: زرّ كاميرا (`GMTScan.camera` متتالي `continuous:true`) + إنصات السكانر المربوط + حقل بحث/يدوي واحد ٣) القائمة: الأحدث فوق · اسم المنتج · الكمّية ± · حذف · «تراجع» ٤) شريط الإجراءات من `registerAction` فقط (المسجَّل منها بالمراحل t · u · v) ٥) صوت/اهتزاز عند كلّ مسح (`GMTSound`/`_scBeep` نمط) ٦) إغلاق ⇒ تأكيد إن القائمة غير فارغة (المسودّة محفوظة).
- ممنوع: كتابة مخزون · أزرار بلا أثر · تعديل `scHandleEnter`.
- القبول: الاختبار (مسح ٣ باركودات ⇒ ٣ أسطر · مكرّر يزيد الكمّية · مجهول بخانة «❓» · رجوع الهاتف يسكّر) · `t_pos_count_camera` · `t_pos_all_buttons` · `t_tool_charter`.
- المزالق: محاكاة المسح بالاختبار عبر `window.dispatchEvent(KeyboardEvent)` بفاصل <٣٥ms + Enter (انظر `t_pos_scan_go.js`)؛ الكاميرا غير متاحة بـChromium headless ⇒ اختبر المسار اليدوي/لوحة المفاتيح.

### POS-D09s
- منجز: ✅ a114 (تسليم GMT-DLV-0042-r2)
- العنوان: الجهاز المباع ⇒ فاتورته وكفالته وسجلّه
- كلام المالك: «سكنر لجهاز ايمي مباع فورا يفتح … صفحته فاتورته كفالته» (A1797)
- الملفّات: `pos.html` (+ تسجيل بنواة q) · `tests/harness/t_adminscan_sold.js` (جديد)
- للقراءة: `posSerialCheck` (:8303) · `openInvDetailModal` (:5138) · `warrantyFromHistory` · قسم ② (WARRANTY) · `t_serial_pos.js` · `t_serial_warranty.js`
- الخطوات: ١) عند `type:'serial-*'` استعلم `gmt_serials?code=eq.<norm>&status=neq.void&select=*&limit=1` ٢) `sold`/`returned`/`warranty` ⇒ **بطاقة** (لا تُضاف للقائمة): الاسم · المنتج · الزبون · رقم الفاتورة · تاريخ البيع · الحالة ٣) أزرار: «🧾 الفاتورة» (اجلب `invoices?id=eq.<sale_invoice_id>` أو `inv_number` ثمّ `allHistoryInvoices.push` ثمّ `openInvDetailModal` — نمط pos:4910) · «🛡️ الكفالة» (`warranties?serial_no=eq.` من `GMT_DB.WARRANTY` ⇒ رابط `guarantee.html?w=<short_id>`، وإلّا زرّ «إنشاء كفالة» `warrantyFromHistory`) · «🕘 السجلّ» (مخطّط زمني من `history[]`: `ev · at · ref · by` الأحدث فوق) · «↩️ مرتجع» (من w) ٤) `in_stock` ⇒ «بالمخزون» تُضاف للقائمة كجهاز ٥) غير موجود بـ`gmt_serials` ⇒ «رقم غير مسجَّل» (لا اختراع سجلّ).
- ممنوع: كتابة `gmt_serials` · تغيير حالة جهاز.
- القبول: الاختبار (بذر جهاز `sold` بفاتورة ⇒ ٣ أزرار تعمل · `history` بترتيب الأحدث · جهاز فرع آخر · رقم مجهول) · `t_serial_*` بلا تغيّر.
- المزالق: `sale_invoice_id` نصّ (قد يكون uuid أو رقم) ⇒ جرّب `id` ثمّ `inv_number` · `warranties` بقاعدة منفصلة قد تفشل ⇒ لا تُسقط البطاقة (قسم كفالة «تعذّر الجلب» فقط).

### POS-D09t
- منجز: ✅ a114 (تسليم GMT-DLV-0042-r2)
- العنوان: إجراء «جرد» من الماسح
- كلام المالك: «سواء الجرد النقل …» (A1797) · seq 972 «ترسل للإدارة … ما بتتنقص مباشرة»
- الملفّات: `pos.html` · `tests/harness/t_adminscan_count.js` (جديد)
- للقراءة: `openStockCount` · `scSetCount` (:5885) · `_scPersist` · `_scUnk` · `t_pos_count_wip.js` · `t_pos_count_review.js`
- الخطوات: ١) `registerAction('count')`: لكلّ بند منتج ⇒ ضبط `_scCounts[pid]` — إن كان للمنتج عدّ سابق اسأل `GMTAsk.choose` «أضف على المعدود / استبدله» (الافتراضي: أضف) ٢) المجهولات ⇒ `_scUnk` ٣) افتح شاشة الجرد على الأسطر **بدون إرسال** — الإرسال بقي عبر `scFinishAndReport` (مراجعة الإدارة).
- ممنوع: كتابة `branch_stock`/`stock_moves` · إرسال تلقائي.
- القبول: الاختبار + `t_pos_count_wip` + `t_pos_count_review` + `t_pos_live_count` بلا تغيّر.
- المزالق: مسودّة الجرد على الخادم (`_scWipLoad`) — لا تتجاوزها · سيريال داخل الجرد: يُعدّ كقطعة للمنتج.

### POS-D09u
- منجز: ✅ a114 (تسليم GMT-DLV-0042-r2)
- العنوان: 🧠 إجراء «نقل» (= POS-D06)
- للجلسة: الماسح يبني القائمة؛ النقل نفسه من `GMTStock.createTransfer` بوضع نقل الأدمن (D06 ⏳): الفرع المُرسِل/المستلم · منع نقل أكثر من المتاح · سيريالات الأجهزة (`gmt_serials.branch_key`) تتبع النقل؟ ⇒ قرار (حالياً النقل لا يلمس `gmt_serials`). لا يُنفَّذ قبل اعتماد D06. · مو شرط للمراحل بعدها (الجلسة بتضيف الإجراء بنواة q بعد r)

### POS-D09v
- منجز: ✅ a114 (تسليم GMT-DLV-0042-r2)
- العنوان: 🧠 إجراء «تسوية إضافة/حذف»
- للجلسة: التسوية = تعديل كمّية فرع (`adj_in/adj_out` بسجلّ الحركة) — **مخزون ومحاسبة** ⇒ لا تطبيق مباشر من النقطة (seq 972)؛ المقترح: القائمة ⇒ مسودّة «طلب تسوية» تُرسَل لـ`gmt-reconcile` (`stock_counts` submitted · source=pos) ويعتمدها الأدمن؛ وبند IMEI يحتاج قراراً: هل «حذف» جهاز = `gmt_serials.status='void'` بسبب مكتوب؟ (لا حذف — قاعدة «إلغاء بسبب»). · مو شرط للمراحل بعدها (الجلسة بتضيف الإجراء بنواة q بعد r)

### POS-D09w
- منجز: ✅ a114 (تسليم GMT-DLV-0042-r2)
- العنوان: زرّ «↩️ مرتجع» ظاهر بالترويسة + بحث برقم الفاتورة أو مسح السيريال
- كلام المالك: «انشاء المرتجع انا ما لقيتها وينها» (A1797) · seq 189
- الملفّات: `pos.html` · `tests/harness/t_pos_refund_entry.js` (جديد)
- للقراءة: `startRefundFromHistory` (:5070) · pattern pos:4833–4912 (`findInvoice` + push) · `openInvDetailModal` · `GMTSerial.parse` · `t_pos_exchange.js` (`openRefund`) · `t_adv_pos_refund.js`
- الخطوات: ١) `<button class="hdr-btn" id="refund-btn">↩️ مرتجع</button>` **قبل «الفواتير»** (أيقونة SVG لا إيموجي بالمصدر — SH-D15) ٢) نافذة `data-gmt-modal`: حقل بحث **واحد** (رقم الفاتورة / رقم IMEI-سيريال / اسم الزبون) + 📷 مسح ٣) رقم ⇒ `invoices?inv_number=eq.<x>` (+ بحث بـ`allHistoryInvoices` أولاً) ؛ سيريال ⇒ `gmt_serials` ⇒ `sale_invoice_id` ٤) النتائج بطاقات (رقم · زبون · تاريخ · إجمالي) ٥) الاختيار ⇒ تحقّقات: ليست `is_refund` · ليست فاتورة أوردر (وإلّا رسالة «المرتجع من الأوردرات» seq 189) · فرعها = فرع النقطة (وإلّا رسالة) ⇒ `allHistoryInvoices.push(inv)` إن غابت ⇒ `startRefundFromHistory(inv.id)` ٦) لا مرتجع جديد ينشأ هون — فقط يفتح المسار القائم (لا نسخة ثالثة من منطق المرتجع).
- ممنوع: لمس `_confirmRefundInner`/`openRefundView`/`gmt-refund.js` · كتابة أيّ شيء قبل «تأكيد المرتجع».
- القبول: الاختبار (بيع فاتورة ⇒ زرّ الترويسة ⇒ بحث برقمها ⇒ تفتح شاشة المرتجع بنفس البنود؛ بحث بسيريال؛ فاتورة مرتجع/أوردر/فرع آخر ⇒ رسالة) · `t_pos_exchange` · `t_adv_pos_refund` · `t_a1209_pos_damaged_refund` · `t_pos_all_buttons` · `t_pos_btn_labels` · لقطة ٣٩٠ (الترويسة بلا طفح: قد يلزم نقل زرّ أقلّ استعمالاً للمزيد — لا تشيل «الفواتير»).
- المزالق: ازدحام الترويسة على ٣٩٠px (انظر `t_pos_btn_labels`) · `allHistoryInvoices` آخر ٤٠٠ فقط — فاتورة أقدم تتطلّب الجلب بالـid · مرتجع سابق لنفس الفاتورة (حماية «مرّتين» بالمرتجع تعمل — لا تكرّرها).

### POS-D09x
- منجز: ✅ a114 (تسليم GMT-DLV-0042-r2)
- العنوان: فحص متصفّح شامل + مسح مزالق + بطاقة «شو الجديد»
- الملفّات: `tests/harness/*` (الجديدة فقط) · `gmt-whatsnew.js` (بطاقة واحدة) · `docs/سجل_الاختبارات.md` (سطر)
- الخطوات: ١) شغّل كلّ الاختبارات الجديدة + القائمة بـ«القبول» أعلاه ٢) `node syntax.js` · `node sweep.js` (صفر أخطاء JS) · `node scan_hidden.js` · `node t_owner_patterns.js` · `node t_tool_charter.js` ٣) لقطات ٣٩٠×٨٤٤ و١٣٦٦×٨٢٠ لكلّ نافذة جديدة (زبائني · ملفّ الفاتورة · الماسح · المرتجع) ٤) بطاقة واحدة بـ«شو الجديد» (`go` لكلّ ميزة) ٥) **ما ترفع VERSION ولا تدفع** — الجلسة تنشر مرّة (6ل).
- القبول: كلّ ما سبق أخضر + تقرير بالأرقام.

## ⑧ أسئلة للمالك (تُسجَّل بـ`docs/أسئلة_مؤجلة_للمالك.md` — لا تُسأل قبل ما يفتح الموضوع)
١. قاموس المصدر (واتساب · زيارة · إحالة · سوشال · أخرى) صحيح؟ بدّك «إعلان»/«تيليغرام»؟ وهل المصدر يُسأل كلّ بيع أو مرّة وحدة عند إنشاء الزبون؟
٢. «اسم الشخص» على الفاتورة = اسم **البائع** (الكاشير) بدل اسم الفرع بخانة «اسم المستخدم» بقالب A4؟ وهل بدّك تبقى خانة اسم الفرع/المستودع كما هي؟
٣. سطور الرأس/التذييل: **إضافة** تحت الثابت (الموصى به) أو **استبدال** لسطر «شكراً لاختياركم …»؟ وكم سطر (٢+٢)؟
٤. فاتورة قديمة تنعاد طباعتها: تحتفظ بمركز/بائع وقتها (لقطة — تحتاج عمود) أم تاخد الحالي؟
٥. الماسح الموحّد: «حذف» = تسوية إنقاص مسودّة تراجعها الإدارة (الموصى به) — صح؟ و«إضافة» نفس الشي؟
٦. مرتجع من النقطة لفاتورة فرع آخر: ممنوع (الموصى به) أو مسموح للأدمن فقط؟
٧. زرّ المرتجع بالترويسة للكاشير كمان أو للأدمن بس؟

## ⑨ المخاطر
- **c** (ملفّ custsync مشترك مع الأوردرات/الكفالة/المتجر): متوسّطة ⇒ مراجعة diff كاملة + `t_custsync` و`t_store_onboard`.
- **m · n** (قوالب الفاتورة): متوسّطة-عالية — الفاتورة وثيقة رسمية ⇒ شرط «المخرجات الافتراضية مطابقة حرفياً» + A4 صفحة واحدة؛ نصّ حرّ = حقن ⇒ escape إلزامي.
- **r · s · w** (pos.html ضخم ١٢ ألف سطر + ازدحام الترويسة ٣٩٠px): تعارض دمج مع جلسات أخرى ⇒ كلّ مرحلة تُدمج لحالها محلياً قبل التالية.
- **u · v · p · i**: مخزون/مال/بيانات ⇒ للجلسة فقط + موافقة المالك.
- الاعتماد على `source` بالقاعدة الحيّة قبل التحقّق (a) = خطر «عمود غائب فيسقط الحفظ» — الكود الاحتياطي `min` يغطّيه لكن بدون مصدر.

## ✅ أجوبة المالك (A1800 · 13 ك1)
1. «خصّصها» = **تعديل مبلغ العمولة أو الموافقة عليها**.
2. قنوات إشعار البيع: **إي** (تيليغرام + push + اللوحة الجديدة كلّهن بيضلّوا).
3. مصدر الزبون = **من وين انضاف: نقطة بيع · متجر · أوردرات … إلخ** (مو واتساب/سوشال) ⇐ بيتعبّى تلقائياً من المكان، مو سؤال.
4. الملف الشخصي: اسم المركز حرّ (مثال: «كاميرا درعا» ⇐ «مركز دبي موبايل») · «اسم الشخص» = **اسم المستخدم**.
5. إعادة طباعة فاتورة قديمة: **ما بتتغيّر** ⇐ بتحتفظ بمركز وقتها (لقطة على الفاتورة).

## 🔁 المراجعة (الجلسة A · seq A1824 · 13 ك1)
- **a** نُفّذت: العمود والسياسات موجودين (قراءة فقط) — ما في DDL.
- **القاموس** تغيّر لجواب المالك ٣: مصدر = مكان الإضافة (نقطة بيع/متجر/أوردرات/كفالة/إدارة) — تلقائي من وسم المنادي، **d ملغاة**.
- **f/g** صاروا بوحدة `gmt-mycust.js` (اقتراح المالك A1816: النقطة كاشير بس · «زبائني» كمان من الرئيسيّة لاحقاً للجلسة B بسطر).
- **i** بلا تعبئة جماعيّة · **j** القرار مكتوب (history بدل عمود) · **p** ملغاة.
- الباقي للجلسة: **u** (نقل = POS-D06) · **v** (تسوية بالمسح) — مخزون.
- الترتيب للخارجي: b ⇐ c ⇐ e ⇐ f ⇐ g ⇐ h · k ⇐ l ⇐ m ⇐ n · q ⇐ r ⇐ w ⇐ s ⇐ t · x آخر شي. o (الرئيسيّة) للجلسة B.
