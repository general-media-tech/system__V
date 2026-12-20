# 📝 دراسة STO-D16 — «شارك ستوري»: صفحة تعليمات للزائر + زرّ إنستغرام مباشر

> الحالة: مراجَعة ✅ — فحص `tools/cc_study_review.py` + مراجعة الجلسة B (B1695)
> البند: إعادة تصميم «شارك ستوري»: رابط واحد ⇐ صفحة تعليمات واضحة ⇐ زرّ واحد بيفتح إنستغرام مباشرة (كاميرا الستوري) مع تاغ لحسابنا
> المصدر: B1462 · 📜س1462 · الحجم: م

## ① الطلب حرفياً
المالك (س1462 · م-B1454): «موضوع شارك ستوري وخذ كوبون ما هيك بدي يكون ابدا نحن لما بنبعث له بنبعث له مع رابط … بيدخل عليه وبيشوف شو التعليمات واذا اوكي في كبسه بتاخذها فورا على الانستقرام مع تاج …» — والأدمن «بيفتح نفس الرابط ⇐ بيطلعله زرّ أنشئ الكوبون».

## ② الموجود اليوم (ملفّ:سطر)
- الرابط `store.html?story=1&src=story` (`admin_pos.html:6386` `_storyLink`) بيفتح `story()` (`gmt-store-account.js:134`).
- **المشكلة:** `story()` بيطلب التسجيل **قبل** ما يوري أيّ تعليمات (`:135-139` ⇐ «سجّل حسابك وفعّل الإشعارات أوّلاً») — الزائر ما بيشوف شو المطلوب منه. اسم حسابنا `@handle` وقيمة الكوبون بيجوا من `gmt_store_me` (`:145`) اللي بيرجع `not_registered` للزائر.
- زرّ إنستغرام `data-ac="insta"` (`:68`) بيفتح `instagram.com/<handle>` (صفحة الحساب) مو كاميرا الستوري.
- **جديد من الجلسة (16 ك1):** دالّة قاعدة عامّة `gmt_story_public()` — بتجيب معلومات العرض بلا بيانات زبائن: `{on, handle, discount_type, discount_value, every_days}` (انضافت بهاد التحديث؛ كلّ من يقدر يقراها بالمفتاح العامّ).
- اختبارات موجودة: `tests/harness/t_store_account.js` (قسم ④ الستوري) · `t_store_story_grant.js`. الـmock: `tests/harness/mock.py:195` (قائمة دوال `gmt_store_me … gmt_story_grant`).

## ③ الفجوة
الزائر الجديد بيوصل للرابط وبيشوف شاشة تسجيل بدل تعليمات. المطلوب: يشوف الخطوات والمكافأة فوراً، وبزرّ وحدة بيفتح إنستغرام على الستوري، والتسجيل بيطلب **عند إرسال الطلب فقط**.

## ④ حالات المستعمل والحالات الطرفية
1. زائر بلا تسجيل + العرض شغّال ⇒ شاشة التعليمات كاملة (١ صوّر · ٢ انشر واذكر `@handle` + زرّ إنستغرام · ٣ زرّ «سجّل وأرسل طلبي»).
2. العرض مطفي/بلا `handle` ⇒ «العرض غير متاح حالياً» بلا زرّ.
3. زائر مسجّل ⇒ السلوك الحالي (`:141-163`) ما يتغيّر.
4. فشل `gmt_story_public` (شبكة/HTTP ≠ 200) ⇒ «تعذّر التحميل — أعد المحاولة» (مو «غير متاح»).
5. زرّ إنستغرام: الموبايل ⇒ `instagram://story-camera` مع رجوع لـ`https://instagram.com/` بعد ١٫٢ث إذا ما انفتح التطبيق؛ الكمبيوتر ⇒ فتح `https://instagram.com/` بنافذة جديدة.
6. زرّ ٣ للزائر: `_after = 'story'` ثمّ `GMTStoreOnboard.open()` (نفس المسار الحالي `:135-138` — بعد التسجيل بيرجع لـ`story()`).

## ⑤ خريطة الأثر
`gmt-store-account.js` (دالّة `story()` + `act('insta')`) · `tests/harness/mock.py` (دالّة rpc جديدة بالـmock) · لا لمس لصفحات الأدمن ولا للقاعدة (الدالّة العامّة انعملت وانفحصت).

## ⑥ الخطّة بمراحل
أ) شاشة الزائر + زرّ كاميرا الستوري + mock + اختبار. (ميكانيكي — يتفوَّض)
ب) زرّ «أنشئ الكوبون» للأدمن عند فتح نفس الرابط: **للجلسة** (تحديد هويّة الأدمن + `gmt_story_grant` + قرار لمين بالضبط بينعطى الكوبون).

## ⑦ مواصفات المراحل (صيغة الحزمة)

### STO-D16a
- منجز: ✅ b252–b254: `gmt-store-account.js` (شاشة الزائر: خطوات + زرّ كاميرا إنستغرام + نسخ التاغ) · `gmt-story-staff.js` · `gmt_story_registered` — اختبارات `t_store_story_guest` · `t_story_staff_link`
- العنوان: شاشة «شارك ستوري» للزائر بلا تسجيل مسبق + زرّ يفتح كاميرا ستوري إنستغرام + اختبار
- الملفّات: `gmt-store-account.js` · `tests/harness/mock.py` · `tests/harness/t_store_story_guest.js` (جديد)
- للقراءة: `tests/harness/t_store_account.js` · `gmt-store-account.js:134` · `tests/harness/h.js`
- الحجم: ص
- للجلسة: لا
- الخطوات:
  1. `tests/harness/mock.py`: بنفس مكان `gmt_store_me` (`:195`) زيد معالجة `gmt_story_public` (بلا معاملات): ارجع `{ 'on': bool(j.get('on')) and bool(j.get('handle')) and float(j.get('discount_value') or 0) > 0, 'handle': j.get('handle'), 'discount_type': j.get('discount_type') or 'fixed', 'discount_value': float(j.get('discount_value') or 0), 'every_days': int(j.get('every_days') or 30) }` (نفس `j` المقروء من `gmt_settings.store_story`). لا تغيّر باقي الدوال.
  2. `gmt-store-account.js`: دالّة `pub()` تنادي `rpc('gmt_story_public', {})` (نفس `rpc(` الموجودة `:17`) وترجع الوعد؛ فشل ⇒ `{ err: true }`.
  3. بـ`story()` (`:134`): بالفرع `if (!regd())` بدّل الرسالة الحالية: اعرض `sheet('store-story', …)` بعنوان «شارك ستوري واحصل على <money(discount_type, discount_value)>» وزرّين: (أ) `data-ac="insta"` «افتح إنستغرام» (ب) `data-ac="reg"` «سجّل وأرسل طلبي» + الخطوتين ١ و٢ بنفس HTML الموجود (`data-ac-step="photo"` و`data-ac-step="post"`، حسابنا `@handle` من `pub()`). الخطوة ٣ للزائر = الزرّ (ب) فقط (لا حقل حساب قبل التسجيل). ما في `_after` جديد: خلّي `_after = 'story'` كما هو.
  4. `pub()` يرجع `on:false` ⇒ «العرض غير متاح حالياً» · `err` ⇒ «تعذّر التحميل — أعد المحاولة» (زرّ `data-ac="back"` ما بينعرض للزائر غير المسجّل؛ استعمل `data-ac="close"`).
  5. `act('insta')` (`:68`): خزّن `handle` بمتغيّر `_pubHandle` (من `pub()` للزائر أو من `_me.story.handle` للمسجّل). على الموبايل (`/Android|iPhone|iPad/i.test(navigator.userAgent)`): `location.href = 'instagram://story-camera'` ثمّ `setTimeout` ١٢٠٠ms: إذا الصفحة لسّا ظاهرة (`!document.hidden`) افتح `https://instagram.com/` + handle كما هو اليوم. غير هيك ⇒ السلوك الحالي.
  6. `tests/harness/t_store_story_guest.js` (Playwright بنمط `t_store_account.js`: `H.seed()` ثمّ `H.call('/rest/v1/gmt_settings', { key: 'store_story', value: JSON.stringify({ on: true, handle: 'gmt.shop', discount_type: 'fixed', discount_value: 5 }) })`، فتح `store.html?story=1` بـ`GUEST` (ليست مسجّل) ⇒ تحقّق: (١) الشاشة فيها `@gmt.shop` و«5$» وزرّ `[data-ac="insta"]` وزرّ `[data-ac="reg"]` (٢) ما ظهر «سجّل حسابك وفعّل الإشعارات أوّلاً» (٣) نقر `[data-ac="reg"]` ⇒ `GMTStoreOnboard` فتح (٤) `store_story.on=false` ⇒ «غير متاح» بلا زرّ إنستغرام (٥) مسجّل (`REG(...)`) ⇒ نفس خطوات الـ٣ القديمة (`data-ac-step="claim"` موجودة).
- ممنوع:
  - تعديل أيّ ملفّ بالقاعدة أو SQL · تغيير `claim()` أو `gmt_story_claim` · لمس `admin_pos.html` · إظهار رقم هاتف/اسم زبون · `alert/confirm/prompt` (استعمل `toast`/`sheet`).
- القبول:
  - `node tests/harness/t_store_story_guest.js` ⇒ `ALL PASS`.
  - `t_store_account` و`t_store_story_grant` و`t_owner_patterns` و`syntax.js` ما بتتغيّر نتيجتهم.
- المزالق:
  - `rpc()` بتلفّ الدوال بنفس شكل الـmock؛ دالّة بلا معاملات بتنبعت `{}` (مو null).
  - `instagram://story-camera` ما بتنفتح على الكمبيوتر ⇒ شرط الـUA ضروري؛ ما تعتمد على `navigator.platform`.
  - الاختبار بيحجب شبكة خارجية — لا تفتح `instagram.com` فعلياً (اعترض `window.open`/`location` بالـinit).

### STO-D16b
- العنوان: 🧠 للجلسة — زرّ «أنشئ الكوبون» للأدمن على نفس رابط الستوري
- الملفّات: `gmt-store-account.js` · `admin_pos.html`
- للجلسة: أمان/مال — تحديد هويّة الأدمن بصفحة زبون عامّة (`GMTAuth`)، ولمين بينعطى الكوبون (`gmt_story_grant(p_phone,…)` بيحتاج رقم الزبون)، وعدم كشف أيّ بيانات زبائن. لا يُسلَّم للخارجي.
- الحجم: ص
- منجز: ✅ مغطّى بالموجود — زرّ «📸 ستوري» بملفّ العميل بـadmin_pos.html:4887 ⇐ openStoryForCustomer ⇐ gmt_story_grant (للموظّف بس) بيصدر الكوبون لحساب الزبون + إشعار؛ ولا حاجة لزرّ تاني على رابط الزبون (قرار الجلسة B 16 ك1 — المالك ما اعترض)

## ⑧ أسئلة للمالك
زرّ «أنشئ الكوبون» للأدمن: من وين بيعرف الأدمن لمين الكوبون (رقم الزبون بالرابط؟ أو بيختاره من قائمة طلبات الستوري؟).

## ⑨ المخاطر
- لا مال ولا قاعدة بالمرحلة أ (الدالّة العامّة بتكشف بس اسم الحساب وقيمة المكافأة).
- خطر وحيد: `instagram://` على أجهزة بلا إنستغرام ⇒ الرجوع التلقائي للرابط العادي.
