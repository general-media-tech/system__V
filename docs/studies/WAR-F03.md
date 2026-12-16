# 📝 دراسة WAR-F03 — الكفالة

> الحالة: مراجَعة ✅ — فحص `tools/cc_study_review.py` + مراجعة الجلسة B (B1695)
> البند: سجلّ الكفالة (GMTOpLog صفر بالصفحات) قبل/بعد + توقيع الزبون
> المصدر: الخطّ٢ §٨ج · الحجم: ص · الحالة بالخطّة: ⏳

## ① الطلب حرفياً
- «أشياء سخيفة: حذف مستخدم يطلب كتابة اسمه أو كلمة سرّ سياديّة لحساب أدمن ⇐ الأدمن ما في داعي يعمل شي — بدها دراسة · السجلّ وسّعه: كلّ أداة إلها سجلّ داخلها (للأدمن/كلمة السرّ الإداريّة فقط) ونقطة البيع كمان + سجلّ كامل» (seq 1160 — النصّ المربوط بالبند بالخطّة)
- بند الخطّة نفسه (الخطّ٢ §٨ج): «سجلّ الكفالة (`GMTOpLog` صفر بالصفحات) قبل/بعد + توقيع الزبون» · قبول الخطّة: «كلّ تعديل بسطر».
- ما في رسالة بـ`data/cc_ws/WAR.json` مربوطة مباشرة بـWAR-F03 (requests فاضية) — المعنى مأخوذ من س1160 + نصّ البند.

## ② الموجود اليوم (ملفّ:سطر)
- **سجلّ العمليات العامّ** `gmt-oplog.js`: بيتحمّل لحاله بكلّ صفحة داخلية من `gmt-account.js:862` (`loadOpLog`) — وصفحتي الكفالة داخليتين (`gmt-tools.js:60` `a:'staff'` · `:176` `a:'admin'`) ⇒ محمّل فيهن. بيصطاد كلّ POST/PATCH/DELETE (`install` :241) ويكتب `gmt_audit` بالقاعدة الرئيسية (`flush` :106 · `GMT_DB.MAIN`). جدول `warranties` موجود بخريطة `T` (:31) ⇒ الكتابات **بتنسجّل بس ناقصة**:
  - `classify` (:169) بيدوّر المعرّف بـ`id|key|username=eq.` بس — والكفالة بتتعدّل بـ`short_id=eq.` (guarantee.html:986 · :1059 · guarantee_admin.html:302) ⇒ السطر بلا `entity_id` ⇒ ما في طريقة تعرف أيّ كفالة.
  - ما في `GMTOpLog.before('warranties', …)` بأيّ صفحة ⇒ ما في «قبل».
  - تفعيل الزبون (`supabaseActivateWarranty` guarantee.html:1057 ← :1428) بينصطاد كمان ⇒ `summarize` (:153) بياخد أوّل ٨ حقول من `activationPayload` (:1400) وفيها `customer_typed_name` و`signature_base64` (مقصوص ٨٠ حرف) ⇒ بيانات زبون حسّاسة بسجلّ الموظفين بلا داعي.
  - `warranty_claims` (استخدام الضمان · `gmt-wclaims.js:138-139`) **مو** بخريطة `T` ⇒ ولا سطر.
- **ولا نداء صريح** `GMTOpLog.log` / `GMTAudit.log` بـguarantee.html ولا guarantee_admin.html ولا gmt-wclaims.js (grep = صفر).
- **توقيع الزبون موجود**: تفعيل الكفالة بلوحة توقيع `#signatureCanvas` (guarantee.html:747) ⇒ `signature_base64` + `customer_typed_name` + بصمة اختيارية (:1400-1425) + سجلّ قانوني منفصل `activation_logs` (`supabaseInsertActivationLog` :1467) + عقد PDF موقّع (:1599-1610) + عرض التوقيع على الشهادة `#signatureDisplayBlock` (:485 · :2231).
- الإلغاء: `confirmCancel` بالصفحتين (guarantee.html:2377 · guarantee_admin.html:499) ⇐ `supabaseUpdateStatus(shortId,'cancelled',reason)`.
- الإنشاء: guarantee.html:1988 `await supabaseInsert(row)` (أونلاين :915 أو طابور بلا نت :901).
- لوحة عرض السجلّ: `GMTOpLog.open(opts)` (:438 · بتطلب أدمن `GMTRole.requireAdmin`) و`mount` (:365) — فلتر حسب الفئة بس (`cat:'orders'` بيشمل `warranties` :40)، **ما في فلتر لكفالة وحدة**.

## ③ الفجوة
1. ما في سطر سجلّ بيعرف «أيّ كفالة» (بلا `entity_id`) ولا «شو كانت قبل».
2. استخدام الضمان (صيانة/استبدال/استرجاع) ما بينسجّل أبداً.
3. التفعيل بتوقيع الزبون بينسجّل بشكل غلط (حقول حسّاسة) وبلا فاعل مفهوم («غير معروف»).
4. ما في «سجلّ داخل الأداة» (س1160): لا زرّ سجلّ بلوحة الكفالات ولا سجلّ كفالة وحدة.

## ④ حالات المستعمل والحالات الطرفية
- الموظّف بنقطة البيع/صفحة الكفالة (موبايل 390 غالباً) بيصدر كفالة — أحياناً **بلا نت** (طابور GMTSync) ⇒ السطر لازم ينكتب وقت الإصدار (طابور oplog نفسه محلّي :94 وبيرجع يبعت).
- الأدمن بلوحة الكفالات (لابتوب 1366) بيلغي/بيسجّل استخدام ضمان ⇒ بدّه يشوف تاريخ الكفالة وحدة.
- الزبون من جهازه (`guarantee.html?w=…`) بيوقّع ⇒ ما عنده جلسة ⇒ الفاعل لازم «الزبون: <الاسم المكتوب>».
- كفالة قديمة: سطورها القديمة بالسجلّ بلا `entity_id` ⇒ ما رح تطلع بسجلّ الكفالة الواحدة (بتضلّ بالسجلّ العامّ) — مقبول، بيتكتب بالنافذة «السجلّ من تاريخ …».
- جهازين بيلغوا نفس الكفالة: الإلغاء التاني بيرجع 204 بلا تغيير ⇒ سطر تاني «إلغاء» — مقبول (حارس النجاح الصامت بـoplog لجداول تانية).
- كفالة ملغاة بالمرتجع من نقطة البيع (`cancelWarrantiesForRefund` pos.html:6759) — مسار تاني (ملفّ أداة A) بيضلّ بالاصطياد الآلي؛ خارج هالبند.

## ⑤ خريطة الأثر
- كاتب `warranties`: guarantee.html (:895 إنشاء · :982 إلغاء · :1057 تفعيل) · guarantee_admin.html (:299 إلغاء) · pos.html:6774 (إلغاء بالمرتجع) · gmt-refund (أوردرات) بنفس الطريقة.
- كاتب `warranty_claims`: gmt-wclaims.js:138-139 بس.
- كاتب `gmt_audit`: gmt-oplog.js (`flush`) · gmt-staff.js:6566 (`GMTAudit.log`) — **نستعمل `GMTOpLog.log`** لأنّه بيكتب دايماً على `GMT_DB.MAIN` (`db()` :84) وبطابور بلا نت؛ `GMTAudit` بيقرا `SUPABASE_URL` العامّ أوّلاً (gmt-staff.js:6560) وبصفحات الكفالة هاد اسم قاعدة الكفالة ⇒ خطر يكتب بالقاعدة الغلط.
- قارئ `gmt_audit`: سجل_العمليات.html · `GMTOpLog.open/mount` · النافذة الجديدة بلوحة الكفالات.
- تسمية الأحداث: `actionLabel` (gmt-oplog.js:305) بتحوّل `update:warranties` ⇐ «تعديل كفالة» و`create:warranties` ⇐ «إنشاء كفالة» لحالها ⇒ ما في داعي نلمس gmt-oplog.js.
- منع التكرار: `classify` بيحترم `window.GMT_OPLOG_SKIP` (gmt-oplog.js:166) ⇒ الصفحة بتوقّف الاصطياد الآلي لـ`warranties` وبتكتب سطورها الصريحة (بـ`entity_id` = short_id).

## ⑥ الخطّة بمراحل
1. `WAR-F03a` — guarantee.html: إيقاف الاصطياد الآلي للكفالات + سطور صريحة (إنشاء · إلغاء · تفعيل بتوقيع الزبون بلا بيانات حسّاسة).
2. `WAR-F03b` — guarantee_admin.html: سطر الإلغاء (قبل/بعد) + زرّ «🕘 السجلّ» لكلّ كفالة (نافذة) + زرّ «🕘 سجلّ الكفالات» العامّ.
3. `WAR-F03c` — gmt-wclaims.js: سطر لكلّ حفظ استخدام ضمان (قبل/بعد) على الكفالة نفسها.
4. `WAR-F03d` — اختبار ثابت جديد `tests/harness/t_warranty_oplog.js`.
5. `WAR-F03e` — 🧠 للجلسة: «توقيع الزبون» عند تسليم الجهاز بعد الصيانة/الاستبدال (ناطر ⑧ س١) + تنظيف/ربط السطور القديمة بلا `entity_id`.

## ⑦ مواصفات المراحل (صيغة الحزمة)

### WAR-F03a
- العنوان: تعديل — سجلّ الكفالة بصفحة الكفالة: سطر صريح لكلّ إنشاء/إلغاء/تفعيل بـ«رقم الكفالة» وبدون بيانات الزبون الحسّاسة
- كلام المالك: «السجلّ وسّعه: كلّ أداة إلها سجلّ داخلها … + سجلّ كامل» (seq 1160) · بند الخطّة: «سجلّ الكفالة … قبل/بعد + توقيع الزبون»
- الملفّات: guarantee.html
- للقراءة: gmt-oplog.js · gmt-account.js · tests/harness/t_warranty.js · tests/harness/t_warranty_offline.js
- الوضع الحالي: gmt-oplog.js محمّل لحاله (gmt-account.js:862) وبيصطاد كتابات `warranties` بلا `entity_id` (classify :169 بيعرف `id|key|username` بس، والصفحة بتكتب بـ`short_id=eq.` :986 · :1059) وبياخد حقول التفعيل الحسّاسة (`summarize` :153). الإنشاء :1988 (`await supabaseInsert(row)`؛ `row.short_id` · `row.product_name` · `row.customer_name` · `row.invoice_no` · `row.serial_no` · `row.expiry_date`) · الإلغاء `confirmCancel` :2377 (بعد `await supabaseUpdateStatus(shortId, 'cancelled', reason);` :2387) · التفعيل بعد `await supabaseActivateWarranty(currentShortId, activationPayload);` :1428 (`currentActivationData.p` المنتج · `activationPayload.customer_typed_name` · `activationPayload.biometric_verified`).
- للجلسة: لا
- الحجم: ص
- منجز: ✅ مدموج (تسليم 0036 WAR) وفُحص — t_warranty_oplog
- الخطوات:
  1. بأوّل `<script>` الكبير (بعد `const LOGS_TABLE_NAME = 'activation_logs';` :817) زيد سطر:
     `window.GMT_OPLOG_SKIP = (window.GMT_OPLOG_SKIP || []).concat(['warranties']);   /* (WAR-F03) سطور الكفالة صريحة بـshort_id — بلا اصطياد آلي */`
  2. زيد دالّة صغيرة جنبه (نفس الـscript):
     `function warLog(e) { try { if (window.GMTOpLog && GMTOpLog.log) GMTOpLog.log(Object.assign({ entity: 'warranties' }, e)); } catch (_) {} }`
  3. الإنشاء: مباشرة بعد `await supabaseInsert(row);` (:1988) زيد:
     `warLog({ action: 'create:warranties', entityId: row.short_id, entityName: (row.product_name || '') + ' — ' + (row.customer_name || ''), field: 'إصدار كفالة', newValue: 'فاتورة ' + (row.invoice_no || '—') + ' · الرقم ' + (row.serial_no || '—') + ' · تنتهي ' + (row.expiry_date || '—'), meta: { offline: !!window.__warrantyQueued } });`
  4. الإلغاء: بـ`confirmCancel` (:2377) مباشرة بعد `await supabaseUpdateStatus(shortId, 'cancelled', reason);` زيد:
     `warLog({ action: 'update:warranties', entityId: shortId, entityName: 'كفالة ' + shortId, field: 'الحالة', oldValue: 'فعّالة', newValue: 'ملغاة', reason: reason });`
  5. التفعيل: مباشرة بعد `await supabaseActivateWarranty(currentShortId, activationPayload);` (:1428) زيد:
     `warLog({ action: 'update:warranties', entityId: currentShortId, entityName: (currentActivationData && currentActivationData.p) || ('كفالة ' + currentShortId), field: 'تفعيل الكفالة بتوقيع الزبون', oldValue: 'بانتظار التفعيل', newValue: 'مفعّلة · توقيع ✓' + (activationPayload.biometric_verified ? ' · بصمة ✓' : ''), actor: 'الزبون: ' + (activationPayload.customer_typed_name || 'بلا اسم') });`
- ممنوع:
  - لا تمرّر لـ`warLog` ولا حقل من: `signature_base64` · `ip_address` · `user_agent` · `biometric_credential_id` · `phone_no` · أيّ صورة.
  - لا تعدّل gmt-oplog.js ولا gmt-account.js ولا gmt-core.js.
  - لا تغيّر `supabaseInsert` / `supabaseUpdateStatus` / `supabaseActivateWarranty` / `supabaseInsertActivationLog` ولا ترتيب خطوات التفعيل (الزبون لازم يشوف شاشة النجاح بنفس اللحظة).
  - لا تستعمل `GMTAudit.log` (بيقرا `SUPABASE_URL` العامّ = قاعدة الكفالة بهالصفحة).
  - لا `await` على `warLog` (السجلّ ما بيأخّر ولا بيكسر العملية).
- القبول:
  - إصدار كفالة ⇐ بعد ٣ ثواني بـ«سجل_العمليات.html» سطر «إنشاء كفالة» فيه رقم الكفالة بعمود المعرّف واسم المنتج والزبون.
  - إلغاء كفالة من صفحة الكفالة ⇐ سطر «تعديل كفالة» · الحالة: فعّالة ← ملغاة · السبب ظاهر.
  - تفعيل من رابط الزبون ⇐ سطر فاعله «الزبون: <الاسم>» وقيمته «مفعّلة · توقيع ✓» — وما في بأيّ سطر `data:image` ولا IP.
  - ولا سطر تاني «تعديل كفالة» بلا معرّف لنفس العملية (الاصطياد الآلي واقف).
  - إصدار بلا نت ⇐ السطر بيوصل لمّا يرجع النت (meta.offline = true).
  - `node tests/harness/t_warranty.js` · `t_warranty_offline.js` · `t_guarantee_custpick.js` بينجحوا متل قبل.
- المزالق:
  - `GMT_OPLOG_SKIP` لازم ينعرّف **قبل** أوّل كتابة — الـscript المضمَّن بيشتغل قبل ما يتحمّل gmt-oplog.js (defer) فمكانه بالخطوة ١ آمن.
  - `GMTOpLog` ممكن ما يكون تحمّل بأجزاء من الثانية الأولى ⇒ لهيك `warLog` بتتحقّق ومش بترمي.
  - صفحة الزبون (`?w=`) ما عليها واجهات داخلية (`GMT_SURFACE` gmt-core.js:826) بس gmt-oplog بيتحمّل — هاد المقصود؛ لا تحاول تمنعه.
  - النصوص لهجة الموظفين؛ الأرقام (short_id) بتنكتب كما هي.

### WAR-F03b
- العنوان: بناء صغير — لوحة إدارة الكفالات: سطر الإلغاء «قبل/بعد» + «🕘 السجلّ» لكلّ كفالة + «🕘 سجلّ الكفالات» العامّ
- كلام المالك: «كلّ أداة إلها سجلّ داخلها (للأدمن/كلمة السرّ الإداريّة فقط)» (seq 1160)
- الملفّات: guarantee_admin.html
- للقراءة: gmt-oplog.js · gmt-core.js · tests/harness/t_tool_charter.js · tests/harness/t_warranty_usage_view.js
- الوضع الحالي: الصفحة محميّة بكلمة سرّ الأدمن (`checkLock` :159). رأس الصفحة: زرّ «تحديث» (`onclick="loadAllWarranties()"` :91). الجدول يُرسم بـ`renderAdminTable` (:443)؛ عمود الإجراءات (:475) فيه `viewBtn` + زرّ «استخدام الضمان» (`openWarrantyClaims`) + `cancelBtn`؛ `esc` محلّية جوّا الدالّة (:447). الإلغاء `confirmCancel` (:499) ⇐ `await supabaseUpdateStatus(shortId, 'cancelled', reason);` (:506). الصفوف بـ`_allRows`. ما في `GMT_OPLOG_SKIP` ولا أيّ نداء سجلّ.
- للجلسة: لا
- الحجم: و
- منجز: ✅ مدموج (تسليم 0036 WAR) وفُحص — t_warranty_oplog
- الخطوات:
  1. بأوّل `<script>` (بعد `const TABLE_NAME = 'warranties';` :150): `window.GMT_OPLOG_SKIP = (window.GMT_OPLOG_SKIP || []).concat(['warranties']);` + نفس دالّة `warLog` تبع WAR-F03a الخطوة ٢.
  2. بـ`confirmCancel` (:499) قبل `await supabaseUpdateStatus(…)` خزّن الحالة القديمة: `const _old = (_allRows.find(r => String(r.short_id) === String(shortId)) || {});` وبعدها مباشرة:
     `warLog({ action: 'update:warranties', entityId: shortId, entityName: (_old.product_name || '') + ' — ' + (_old.customer_name || ''), field: 'الحالة', oldValue: _old.status === 'cancelled' ? 'ملغاة' : 'فعّالة', newValue: 'ملغاة', reason: reason });`
  3. رأس الصفحة: جنب زرّ «تحديث» (:91) زيد زرّ بنفس الـclass بس رمادي (`bg-gray-800 hover:bg-gray-700`): `<button type="button" onclick="openWarrantiesLog()" …><i class="fas fa-history"></i> سجلّ الكفالات</button>` و`function openWarrantiesLog() { if (window.GMTOpLog && GMTOpLog.open) GMTOpLog.open({ cat: 'orders' }); else (window.GMTAsk ? GMTAsk.alert('السجلّ لسّا عم يتحمّل — جرّب بعد ثانية.') : 0); }`
  4. بعمود الإجراءات (:475) زيد زرّ قبل `cancelBtn`: `<button onclick="openWarrantyLog('${esc(row.short_id)}')" class="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold px-2 py-1 rounded">🕘 السجلّ</button>` (بس إذا `row.short_id`).
  5. دالّة `async function openWarrantyLog(sid)`:
     - `const D = window.GMT_DB && GMT_DB.MAIN; if (!D) return GMTAsk.alert('إعدادات القاعدة الرئيسية مو محمّلة — حدّث الصفحة.');`
     - اجلب: `fetch(D.url + '/rest/v1/gmt_audit?entity=eq.warranties&entity_id=eq.' + encodeURIComponent(sid) + '&select=at,actor,action,field,old_value,new_value,reason&order=at.desc&limit=50', { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } })` — فشل/غير ok ⇐ قائمة فاضية + سطر «تعذّرت قراءة السجلّ — تحقّق من الاتصال.».
     - نافذة: `div` بـ`id="warLogModal"` و`data-gmt-modal` و`style="position:fixed;inset:0;z-index:300;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:12px"`؛ جوّاها صندوق أبيض `max-width:640px;width:100%;max-height:88vh;overflow:auto;border-radius:14px;padding:14px`.
     - العنوان: `🕘 سجلّ الكفالة <short_id>` + زرّ «إغلاق» (`data-x`) — الضغط عليه أو على الخلفية بيشيل النافذة.
     - كلّ سطر (الأحدث فوق): التاريخ `String(at).slice(0,16).replace('T',' ')` · الفاعل · الحقل (`field`) · `old_value ← new_value` لمّا الاتنين موجودين، أو `new_value` لحاله · السبب بسطر تحته إذا موجود. **كلّ قيمة بـ`esc()`** (اكتب esc محلّية بالدالّة نفس :447 لأنّ تبع renderAdminTable داخلية).
     - القائمة فاضية ⇐ «ما في عمليات مسجّلة لهالكفالة بعد. (السجلّ التفصيلي بلّش من تحديث WAR-F03 — الأقدم بـ«سجلّ الكفالات» العامّ.)»
- ممنوع:
  - لا تعدّل gmt-oplog.js (ما في فلتر كفالة وحدة هناك — الجلب الصغير هون مقصود).
  - لا تجيب `old_value/new_value` لجداول تانية ولا تكتب شي بـ`gmt_audit` من النافذة.
  - لا تغيّر `checkLock` ولا `supabaseUpdateStatus` ولا `renderAdminTable` غير إضافة الزرّ.
  - لا `alert/confirm` جداد — `GMTAsk`.
- القبول:
  - إلغاء كفالة من اللوحة ⇐ «🕘 السجلّ» لهالكفالة بيعرض فوق: «الحالة: فعّالة ← ملغاة» مع السبب والفاعل.
  - كفالة صادرة بعد WAR-F03a ⇐ سطر «إصدار كفالة» بآخر القائمة (الأقدم تحت).
  - النافذة بتتسكّر بزرّ «إغلاق» وبالخلفية وبزرّ رجوع الهاتف.
  - «سجلّ الكفالات» بالرأس بيفتح سجلّ العمليات على فئة «الأوردرات والزبائن».
  - اسم زبون فيه `<b>` بيطلع نصّ مو تنسيق.
  - موبايل 390: الأزرار بتلتفّ (`flex-wrap` موجود) بلا تمرير أفقي للصفحة.
  - `node tests/harness/t_tool_charter.js` و`t_warranty_usage_view.js` و`t_warranty_claims.js` بينجحوا.
- المزالق:
  - الصفحة فيها ثابت `SUPABASE_URL` = قاعدة الكفالة — السجلّ بالقاعدة **الرئيسية** ⇒ استعمل `GMT_DB.MAIN` حصراً.
  - `entity_id` نصّ ⇒ `eq.` مع `encodeURIComponent`.
  - Tailwind بالصفحة مبنيّ مسبقاً (`lib/tailwind.css`) ⇒ class جديد مو موجود ما رح يشتغل؛ للنافذة استعمل `style` مضمَّن متل الخطوة ٥.

### WAR-F03c
- العنوان: تعديل — كلّ حفظ «استخدام ضمان» (صيانة/استبدال/استرجاع) بينسجّل على الكفالة نفسها مع «قبل/بعد»
- كلام المالك: «السجلّ وسّعه … + سجلّ كامل» (seq 1160) · بند الخطّة «قبل/بعد»
- الملفّات: gmt-wclaims.js
- للقراءة: gmt-oplog.js · tests/harness/t_warranty_claims.js
- الوضع الحالي: نافذة الاستخدام `open(row, onDone)` (gmt-wclaims.js:77)؛ `sid` رقم الكفالة · `editing` السطر اللي عم يتعدّل أو null · خريطة النتائج `RES` (:22) · الحفظ (:138-139): `if (editing) await req('PATCH', …) else await req('POST', 'warranty_claims', …)` ثمّ `await load(); close();`. جدول `warranty_claims` مو بخريطة oplog ⇒ ولا سطر اليوم.
- للجلسة: لا
- الحجم: ص
- منجز: ✅ مدموج (تسليم 0036 WAR) وفُحص — t_warranty_oplog
- الخطوات:
  1. مباشرة بعد سطر الـ`else await req('POST', …)` (:139) وقبل `await load();` زيد:
     ```
     try {
       if (global.GMTOpLog && GMTOpLog.log) GMTOpLog.log({ action: 'update:warranties', entity: 'warranties', entityId: sid,
         entityName: 'كفالة ' + sid, field: editing ? 'تحديث استخدام الضمان' : 'استخدام ضمان جديد',
         oldValue: editing ? (RES[editing.resolution] || editing.resolution || '') + (editing.consumed ? ' · استُفيد' : '') : null,
         newValue: (RES[body.resolution] || body.resolution) + (body.consumed ? ' · استُفيد' : '') + ' · استلام ' + dmy(body.received_at) + (body.delivered_at ? ' · تسليم ' + dmy(body.delivered_at) : ''),
         reason: body.complaint ? String(body.complaint).slice(0, 120) : null });
     } catch (_) {}
     ```
- ممنوع:
  - لا تزيد `warranty_claims` لخريطة gmt-oplog.js.
  - لا تسجّل `inspection_report` كامل (طويل) ولا `replacement_serial` بالـreason.
  - لا تغيّر التحقّقات (تواريخ · استبدال بلا رقم · «الضمان مرّة وحدة»).
- القبول:
  - تسجيل استخدام جديد «إصلاح» ⇐ بـ«🕘 السجلّ» لهالكفالة (WAR-F03b) سطر «استخدام ضمان جديد · إصلاح · استُفيد · استلام …».
  - تعديل نفس الاستخدام لـ«استبدال» ⇐ سطر «تحديث استخدام الضمان» قيمته القديمة «إصلاح …» والجديدة «استبدال …».
  - فشل الحفظ ⇐ ولا سطر (لأنّ السطر بعد نجاح `req`).
  - `node tests/harness/t_warranty_claims.js` بينجح.
- المزالق:
  - الملفّ بينحمّل بصفحة الزبون كمان (عرض فقط) — الحفظ بس بالنافذة تبع الموظف، فالسطر ما بيطلع من الزبون.
  - `dmy` و`RES` موجودين بنفس الـclosure (:22 · :25) — لا تعيد تعريفهم.

### WAR-F03d
- العنوان: اختبار — `t_warranty_oplog.js` يحرس سطور سجلّ الكفالة
- كلام المالك: «ليش ما تعرف هذا النمط وتتدرب عليه» (seq A1227 — كلّ إصلاح إله فحص)
- الملفّات: tests/harness/t_warranty_oplog.js (جديد)
- للقراءة: tests/harness/t_oplog.js · tests/harness/t_owner_patterns.js · guarantee.html · guarantee_admin.html · gmt-wclaims.js
- الوضع الحالي: ما في اختبار بيحرس سجلّ الكفالة.
- للجلسة: لا
- الحجم: ص
- منجز: ✅ مدموج (تسليم 0036 WAR) وفُحص — t_warranty_oplog
- الخطوات:
  1. أنشئ `tests/harness/t_warranty_oplog.js` (Node بلا متصفّح، `fs` بس) بنفس شكل الطباعة: `✔`/`✘` لكلّ فحص و`ALL PASS (n)` أو `FAIL k / n` و`process.exit(fails ? 1 : 0)`.
  2. الفحوص: (أ) guarantee.html وguarantee_admin.html فيهن `GMT_OPLOG_SKIP` و`'warranties'` · (ب) guarantee.html فيها `'تفعيل الكفالة بتوقيع الزبون'` و`'create:warranties'` · (ج) ولا نداء `warLog(`/`GMTOpLog.log(` بأيّ ملفّ من التلاتة فيه ضمن نفس النداء (لحدّ أوّل `});`) الكلمات `signature_base64` أو `ip_address` أو `user_agent` · (د) guarantee_admin.html فيها `openWarrantyLog` و`data-gmt-modal` و`entity=eq.warranties` · (هـ) gmt-wclaims.js فيها `'استخدام ضمان جديد'`.
- ممنوع:
  - لا تعدّل t_oplog.js ولا أيّ اختبار موجود.
- القبول:
  - `node tests/harness/t_warranty_oplog.js` ⇐ ALL PASS بعد a–c، وبيفشل إذا انشال `GMT_OPLOG_SKIP` من أيّ صفحة.
- المزالق:
  - الملفّات فيها عربي — اقرا بـ`'utf8'`.

### WAR-F03e
- العنوان: 🧠 للجلسة — «توقيع الزبون» عند التسليم بعد الصيانة/الاستبدال + سطور السجلّ القديمة بلا معرّف
- كلام المالك: بند الخطّة «… + توقيع الزبون»
- الملفّات: gmt-wclaims.js · gmt-signpad.js
- للقراءة: gmt-oplog.js · guarantee.html
- الوضع الحالي: التوقيع موجود للتفعيل بس (guarantee.html:747). `GMTSignPad.ask/upload` (gmt-signpad.js:7-8) بيرفع صورة للتخزين — وأيّ رفع جديد ممنوع للخارجي (P37).
- للجلسة: ناطر قرار المالك ⑧ س١ + رفع ملفّات للتخزين (P37)
- الحجم: و
- منجز: ✅ ملغى بقرار المالك (B1971 — «لا» — يكفي توقيع التفعيل)
- الخطوات:
  1. بعد جواب ⑧ س١: إذا «توقيع عند التسليم» ⇐ بنافذة الاستخدام لمّا `delivered_at` بينعبّى أوّل مرّة ⇐ `GMTSignPad.ask({ title: 'استلام الجهاز', … })` ⇐ وين بينحفظ التوقيع (عمود جديد بـ`warranty_claims` = SQL ⇐ اقتراح نصّي بس) + سطر سجلّ «تسليم بتوقيع الزبون».
  2. قرار: هل نربط سطور `gmt_audit` القديمة (entity=warranties بلا entity_id) بكفالاتها من `entity_name`/`new_value`؟ (قراءة/تحديث بالقاعدة — للجلسة).
- ممنوع:
  - أيّ تنفيذ قبل جواب المالك · أيّ SQL من غير موافقة.
- القبول:
  - قرار مكتوب بالخطّة + (إذا انعمل) استلام جهاز بيطلب توقيع وبيطلع بالسجلّ.
- المزالق:
  - حجم التخزين (P37) — صورة التوقيع صغيرة (PNG) بس لازم مكانها يكون معروف وبيتنضّف.

## ⑧ أسئلة للمالك
- س١: «توقيع الزبون» بالسجلّ قصدك شو؟ (أ) يكفي التوقيع الموجود وقت **التفعيل** (بينسجّل بالسجلّ من WAR-F03a) · (ب) كمان توقيع الزبون وقت **استلام جهازه** بعد الصيانة/الاستبدال (بدّه مكان حفظ جديد).

## ⑨ المخاطر
- **بيانات الزبون:** أكبر خطر = يتسرّب توقيع/IP/جهاز الزبون لسجلّ الموظفين — المراحل بتمنعه صراحةً وبتوقّف الاصطياد الآلي على `warranties`.
- **القاعدة:** ولا جدول ولا عمود جديد بـa–d؛ السجلّ بـ`gmt_audit` الموجود بالرئيسية. بعد WAR-F01 (نقل الكفالات للرئيسية) ما بيتغيّر شي هون لأنّنا منكتب صراحةً على `GMT_DB.MAIN`.
- **بيانات قديمة:** السطور قبل هالتحديث بلا `entity_id` — ما بتنعرض بسجلّ الكفالة الواحدة (مكتوب بالنافذة).
- **صلاحيات:** اللوحة أصلاً وراء كلمة سرّ الأدمن؛ `GMTOpLog.open` بيطلب أدمن لحاله. (أيّ ملاحظة صلاحيات تانية ⇐ للجلسة.)
- مال/مخزون: ما في.
