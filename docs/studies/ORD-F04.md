# 📝 دراسة ORD-F04 — الأوردرات: مراسلة المُرسِل نظامية — المتبقّي (سجلّ كلّ تبليغ · المراجعة · «السريان» الافتراضي)

> الحالة: مراجَعة ✅ (A · 14 ك١ — مطابقة لتذاكر `حزم/ORD.md` المتحقَّقة بالكود الحيّ) ⇐ F04a/b=تذاكر (a/a2/b) · F04c قرار مالك · F04d للجلسة
> البند: ✅ b57 مراسلة المُرسِل نظامية (✅ الورقة ⋮ a8) المتبقّي: البطاقة والمراجعة · سجلّ «مَن/متى/ماذا» لكلّ تبليغ (٤ تبليغات + المراجعة) · «نبلّغ المُرسِل؟» عند تعديل مشحون · لا فرع افتراضي «السريان» (١٢٧ بلا صريح)
> المصدر: الخطّ١·ع١ · A1163 · الحجم: و · الحالة بالخطّة: 🟡
> ملاحظة تنفيذ: لا نشر لحاله — مع دفعة الأوردرات بنشر واحد (6ل).

## ① الطلب حرفياً
| seq | النصّ الحرفي | المصدر |
|---|---|---|
| A1163 (م-A1297) | «الفرع المرسل مو لازم يكون عندي خيار لمراسلته سواء للتعديل او للحوالة / خلاص لقيت الزر ولكن ما بعرف ما مو نظامي في شيء غلط ادرس الموضوع» | `docs/أرشيف_المالك/٣_الأخطاء_والتصليحات_2026-11.md:2449` |
| 150/151 (TASK-0220/0221) | «ما طلبت منك جميع الازرار … فقط زر تاكيد الاستلام زر مثلا تبليغ الوصول وزر مراسله فرع الشركه الوجهه» (حدود أزرار «مراجعة شحنات المفتي») | تعليق `gmt-mufti-review.js:65–68` |
| 170/171 (TASK-0250) | «التبليغ بالوصول عندنا اول الشي تبليغ بعدين مراسلة … نفس الي برا» | تعليق `gmt-mufti-review.js:69–70` |
| خطّة الأداة | «سجلّ «مَن/متى/ماذا» لكلّ تبليغ (٤ تبليغات + المراجعة)» — صياغة الخطّة لا المالك | `docs/الخطط/حسب_الأداة.md:1591` |

## ② الموجود اليوم (ملفّ:سطر)
- ✅ «📤 راسل» على البطاقة جنب حالة الحوالة: `senderInfoHTML` `orders.html:7794–7808` (`data-sender-msg` · `data-transfer-chip`).
- ✅ نافذة الفرع المُرسِل (حوالة · تعديل · تغيير الحالة): `openSenderBranch` `orders.html:7955` · `contactSendingBranch` `:7971` (يسأل «من أيّ مكتب؟» إذا ما في فرع صريح `:7974–7981` · يضبط `transfer_state='asked'` `:7995` · `logContact` `:7996`).
- ✅ «نبلّغ المُرسِل؟» بعد تعديل مشحون: `askSenderAfterEdit` `:7922` (يُستدعى من `:4354`).
- ✅ سجلّ المراسلات: `CONTACT_KINDS` `:7900` · `logContact(o, kind, to, text)` `:7901` (سطر `gmt_audit` بـ`action=order_contact` · `field=<kind>`) · `openContactLog(id)` `:7905` (يقرأ `gmt_audit` + يضيف ٣ أسطر «extra» من أعمدة `notified_new_at/ship_at/arrival_at` `:7910–7912`).
- مَن بيسجّل اليوم: `contactCustomerArrival` `:7238` (cust_arrival) · `contactShipOffice` `:7258` (office) · `contactSendingBranch` (sender_money/sender_edit) · `contactCustomerPending` `:8781` (cust_pending) · `returnNotify` `:10842` (return_office).
- **التبليغات الأربعة للزبون (ما بتسجّل مين/شو):** `markNotified(o, mode)` `:9198` بيكتب العمود بس (`NOTIFY_COL` `:9197`) — يُستدعى من `openShipNotice` `:9227/:9235` (shipped) · `shareOrder` `:9244–9251` (arrived وغيره) · `notifyOrderReceived` `:9258`→`:9267` (new). و`notifyGoodsArrived` `:10711` بيكتب `notified_goods_at` بلا سجلّ. و`notifyOrderFrozen` `:10697` بيكتب `freeze_info.notified_at` بلا سجلّ.
- **المراجعة:** `gmt-mufti-review.js` بتعيد استعمال أزرار البطاقة نفسها (`KEEP` `:71`: `shareOrder(…,'arrived')` · `contactCustomerArrival` · `contactShipOffice` · `requestConfirm(…'delivered')`) ⇐ أيّ سجلّ بيندخل بالدوال الأصلية بيغطّي المراجعة تلقائياً.
- **«السريان» الافتراضي:** `shipFromOf(o)` `:7378–7383` بيرجّع `MUFTI_LEGACY_FROM` لأيّ أوردر مفتي مشحون بلا فرع صريح ⇐ البطاقة `senderInfoHTML:7801` بتعرضه كأنّه مؤكَّد (ولا فرق بالشكل عن الصريح). `shipFromExplicit(o)` `:7385` بيفرّق.
- اختبار قائم: `tests/harness/t_orders_sender_msg.js` (①–⑥) · `t_a1163_sender_branch.js` · `t_mufti_review.js`.

## ③ الفجوة
١) التبليغات الأربعة للزبون (الطلب · الشحن · الوصول · وصول البضاعة) + تبليغ التجميد ما بتنكتب بـ«📜 سجلّ المراسلات» بـ«مين» و«شو انبعت» — بس وقت من العمود. ٢) البطاقة بتعرض «السريان» الافتراضي بنفس شكل الفرع المؤكَّد ⇐ المالك بيفكّر إنّه محفوظ. ٣) «المراجعة»: ما في نقص كود — أزرارها بتمرّ من نفس الدوال؛ إضافة زرّ «راسل المُرسِل» للمراجعة **بتخالف** حدّ المالك (seq 150/151: ٣ أزرار بس) ⇐ سؤال (§⑧-١).

## ④ حالات المستعمل والحالات الطرفية
- واتساب ما انفتح (منع النوافذ): `markNotified` ما بينستدعى أصلاً ⇐ ما في سطر سجلّ (صحيح: ما انبعت شي).
- العمود ناقص بالقاعدة (400): `markNotified` بيفشل بالحفظ ⇐ **السجلّ لازم ينكتب برضو** (التبليغ صار فعلاً) — `GMTAudit.log` مستقلّ ومحميّ بـtry.
- إعادة التبليغ (زرّ «أعد الإرسال» `:2538`) ⇐ سطر جديد كلّ مرّة (مو تحديث).
- أوردرات قديمة: إلها `notified_*_at` بلا أسطر سجلّ ⇐ `openContactLog` يضلّ يعرض سطر «extra» **بس إذا ما في سطر سجلّ من نفس النوع** (لا تكرار للجديد · لا ضياع للقديم).
- تعديل أوردر بيصفّر الأعمدة (`:4319`) ⇐ السجلّ ما بينمسح (تاريخ).
- أوردر غير المفتي (القدموس/مسارات) بلا فرع صريح: `shipFromOf` بيرجّع '' ⇐ ما في «افتراضي» لتعليمه.
- موظّف مو أدمن: `GMTAudit.log` بيسجّل `actor` لحاله (نفس سلوك `logContact` اليوم).

## ⑤ خريطة الأثر
- **`gmt_audit` (action=order_contact · entity=gmt_orders):** كتّاب: `logContact` (`orders.html:7901`) فقط من الأوردرات · `gmt-inbound.js:409/:895/:1001` (كيانات تانية: gmt_shipments/branch_stock_transfers/import_log) · قرّاء: `openContactLog` `:7905` · `gmt-inbound.js:1022` (import_log فقط). **الأنواع الجديدة بتنضاف لـ`CONTACT_KINDS` بس** — ما في قارئ تاني بيفلتر على `field`.
- **`notified_new_at/ship_at/arrival_at/goods_at`:** ما بيتغيّر كاتب ولا قارئ (المرحلة a بتضيف سجلّ جنبه بس). قرّاء للتذكير: `arrivalStageOf` `:8454` · `_wasNotified` `:4284` · track_order `:799` · شارات `:2538`.
- **`shipFromOf`/`shipFromExplicit`:** قرّاء: `senderInfoHTML` `:7801` · `senderFilterKey` (فلتر) · `contactSendingBranch` `:7983` · `askSenderAfterEdit` `:7926` · `openSenderBranch` `:7955`. **المرحلة b بتغيّر النصّ بالبطاقة بس** — ما بتغيّر `shipFromOf` (الفلتر والإحصاء بيضلّوا متل ما هنّي — قرار ١٨ ت١ بـ`:7307–7311`).

## ⑥ الخطّة بمراحل
| # | المرحلة | النوع | يعتمد |
|---|---|---|---|
| a | سجلّ «مين/إيمتى/شو» للتبليغات الخمسة (طلب · شحن · وصول · بضاعة · تجميد) | ص | — |
| b | البطاقة: «السريان» الافتراضي بيبان «افتراضي — مو مؤكَّد» | ص | — |
| c | 🧠 زرّ مراسلة المُرسِل داخل «مراجعة شحنات المفتي»؟ | للجلسة | §⑧-١ |
| d | 🧠 تشغيل اختبارات المتصفّح + بطاقة «شو الجديد» ضمن دفعة الأوردرات | للجلسة | a · b |

## ⑦ مواصفات المراحل (صيغة الحزمة)

### ORD-F04a
- منجز: ✅ 20261215b190 (تسليم GMT-DLV-0045 دُمج · t_ord_f04_notify_log/log2 · t_ord_f04_default_from خضر)
- العنوان: كلّ تبليغ للزبون بينكتب بـ«📜 سجلّ المراسلات» (مين · إيمتى · شو)
- كلام المالك: «لقيت الزر ولكن … مو نظامي في شيء غلط ادرس الموضوع» (A1163) — والخطّة: «سجلّ «مَن/متى/ماذا» لكلّ تبليغ»
- الوضع الحالي: `markNotified(o, mode)` (`orders.html` ≈9198) بيكتب عمود `notified_*_at` بس · `notifyGoodsArrived` (≈10711) و`notifyOrderFrozen` (≈10697) كمان بلا `logContact` · `openContactLog` (≈7905) بيعرض أسطر «extra» من الأعمدة دايماً.
- الحجم: ص
- للجلسة: لا
- الملفّات: orders.html · tests/harness/t_ord_f04_notify_log.js (جديد)
- للقراءة: tests/harness/t_orders_sender_msg.js (نمط الاختبار) · tests/harness/h.js · tests/harness/mock.py · tests/harness/README.md · gmt-mufti-review.js (للتأكّد إنّه بيستدعي نفس الدوال — لا تعديل)
- الخطوات:
  1. `CONTACT_KINDS` (≈7900): ضيف ٥ مفاتيح بالنصوص هي حرفياً: `notify_new: '📲 تبليغ الزبون — استلمنا طلبه'` · `notify_ship: '🚚 تبليغ الزبون — انشحن'` · `notify_arrival: '📍 تبليغ الزبون — وصلت شحنته'` · `notify_goods: '📦 تبليغ الزبون — وصلت بضاعته'` · `notify_frozen: '❄️ تبليغ الزبون — تجميد الأوردر'`. لا تغيّر المفاتيح الموجودة.
  2. `markNotified(o, mode)` ⇐ صير `markNotified(o, mode, text)` (معامل ثالث اختياري). **أوّل سطر بعد التحقّق من `col`** (قبل `sbUpdate`): `logContact(o, {new:'notify_new', shipped:'notify_ship', arrived:'notify_arrival'}[mode], (o.name || '') + ' · ' + (o.phone || ''), text || '')` — حتى لو فشل حفظ العمود بعدين.
  3. مرّر النصّ من المستدعين: `openShipNotice` (السطرين اللي فيهم `markNotified(o, 'shipped')`) ⇐ `markNotified(o, 'shipped', txt)` · `shareOrder` ⇐ `markNotified(o, mode || 'arrived', txt)` · `notifyOrderReceived` ⇐ `markNotified(o, 'new', txt)`. لا تغيّر أيّ شي تاني بهالدوال.
  4. `notifyGoodsArrived`: بعد `openWhatsAppChat(...)` ⇐ `logContact(o, 'notify_goods', (o.name || '') + ' · ' + (o.phone || ''), goodsArrivedMessage(o.name, String(o.product || '').slice(0, 120)))`.
  5. `notifyOrderFrozen`: بعد `openWhatsAppChat(o.phone, frozenMessage(o))` ⇐ `logContact(o, 'notify_frozen', (o.name || '') + ' · ' + (o.phone || ''), frozenMessage(o))`.
  6. `openContactLog`: سطر «extra» لعمود ما بينعرض إذا بالـ`rows` في سطر `field` مقابل (`notified_new_at`↔`notify_new` · `notified_ship_at`↔`notify_ship` · `notified_arrival_at`↔`notify_arrival`). الأوردرات القديمة (بلا أسطر) بتضلّ تعرضه.
  7. علّم كلّ تعديل بتعليق `/* (ORD-F04a) */`.
- ممنوع: تغيير نصوص الرسائل للزبون (`buildNoticeText` · `goodsArrivedMessage` · `frozenMessage`) · تغيير متى بينستدعى `markNotified` · أيّ عمود/جدول جديد · لمس `gmt-mufti-review.js` · تغيير `logContact` نفسها.
- القبول: (أ) `node tests/harness/syntax.js` نظيف. (ب) الاختبار الجديد بصيغة `h.js` (نفس هيكل `t_orders_sender_msg.js`: `H.seed` ⇐ `H.call('/rest/v1/gmt_orders', …)` ⇐ استبدال `openWhatsAppChat`/`copyToClipboard` بدوال وهمية ⇐ `H.call('/__dump', undefined, 'GET')`) بيأكّد: ① `shareOrder(id,'arrived')` ⇐ سطر `gmt_audit` بـ`action=order_contact` و`field=notify_arrival` و`reason` فيه «وصلت» ② `shipNoticeManual(id)` مع `GMTAsk.choose` وهمية ترجع 'go' ⇐ `notify_ship` ③ `notifyGoodsArrived(id)` ⇐ `notify_goods` ④ `openContactLog` (مع `GMTAsk.alert` وهمية) بيعرض «📍 تبليغ الزبون — وصلت شحنته» **مرّة وحدة** (مو كمان سطر «📍 تبليغ الوصول للزبون» القديم) ⑤ أوردر عليه `notified_ship_at` قديم بلا سطر سجلّ ⇐ السطر القديم «🚚 تبليغ الشحن للزبون» بيضلّ ظاهر ⑥ `openWhatsAppChat` وهمية بترجع `null` ⇐ `shareOrder` ما بيكتب سطر سجلّ. (ج) **ما في متصفّح عند المنفّذ:** اكتب الاختبار واذكر بـREPORT إنّه ما انشغّل؛ الجلسة بتشغّله مع `t_orders_sender_msg.js` و`t_mufti_review.js` (لازم يضلّوا أخضر).
- المزالق: `shareOrder` بيستدعي `showManualNotice` لمّا ما ينفتح واتساب — لا تسجّل هناك · `markNotified` بتنستدعى بلا `await` بأماكن ⇐ `logContact` متزامنة ومحميّة بـtry (تمام) · `CONTACT_KINDS` سطر طويل واحد — عدّله بدون ما تكسر الأقواس.

### ORD-F04b
- منجز: ✅ 20261215b190 (تسليم GMT-DLV-0045 دُمج · t_ord_f04_notify_log/log2 · t_ord_f04_default_from خضر)
- العنوان: «السريان» الافتراضي ما بيبان كأنّه فرع مؤكَّد
- كلام المالك: «في شيء غلط ادرس الموضوع» (A1163) — والخطّة: «لا فرع افتراضي «السريان» (١٢٧ بلا صريح)»
- الوضع الحالي: `senderInfoHTML(o)` (`orders.html` ≈7801) بيكتب `🏢 المُرسِل: <اسم>` من `shipFromOf(o)` اللي بيرجّع الافتراضي القديم لأوردرات المفتي المشحونة بلا فرع محفوظ.
- الحجم: ص
- للجلسة: لا
- الملفّات: orders.html · tests/harness/t_ord_f04_default_from.js (جديد)
- للقراءة: tests/harness/t_orders_sender_msg.js · tests/harness/h.js · tests/harness/mock.py
- الخطوات:
  1. بـ`senderInfoHTML`: احسب `const ex = shipFromExplicit(o);`.
  2. إذا `!ex` ⇐ بعد الاسم مباشرة ضيف `<span data-sender-default class="text-amber-700 font-black">(افتراضي — مو مؤكَّد)</span>` وغيّر `data-hint` لزرّ `data-sender-msg` لـ«ما في فرع مُرسِل محفوظ — بالمراسلة بيسألك من أيّ مكتب سلّمت وبيحفظه». إذا `ex` ⇐ ولا تغيير.
  3. تعليق `/* (ORD-F04b) */`.
- ممنوع: تغيير `shipFromOf` · `senderFilterKey` · الفلاتر · الإحصاءات · `MUFTI_LEGACY_FROM` · أيّ كتابة بالقاعدة.
- القبول: اختبار `h.js`: أوردر مفتي `status:'shipped'` بلا `ship_from_office` ⇐ `senderInfoHTML` فيه `[data-sender-default]` · أوردر بـ`ship_from_office` = أوّل مفتاح من `coOffices('المفتي')` ⇐ ما فيه · `syntax.js` نظيف · `t_orders_sender_msg.js` بيضلّ أخضر (بتشغّله الجلسة — ما في متصفّح عند المنفّذ).
- المزالق: localStorage (`shipFromLocal`) بيحسب «صريح» كمان — هيك مقصود (اختيار على الجهاز) · لا تستعمل `o.ship_from_office` مباشرة.

### ORD-F04c
- منجز: ✅ 20261220b249 (المالك seq 2092 «إي ضيفه») — زرّ رابع 💬 «راسل الفرع المُرسِل» بمراجعة المفتي (openSenderBranch) قبل «تأكيد الاستلام» · `t_mufti_review` 58
- العنوان: 🧠 زرّ «راسل المُرسِل» بمراجعة شحنات المفتي
- الحجم: ص
- للجلسة: قرار المالك — حدّ الأزرار الثلاثة (seq 150/151) بيمنع الإضافة بلا إذن صريح
- القبول: جواب §⑧-١ مكتوب؛ إذا «إي» ⇐ مواصفة جديدة `ORD-F04e` (إضافة `openSenderBranch` لـ`KEEP` بـ`gmt-mufti-review.js:71`).

### ORD-F04d
- منجز: ✅ 20261216b198 (كلّ الاختبارات خضر: notify_log · default_from · sender_msg · a1163 · mufti_review · scan_hidden)
- العنوان: 🧠 تشغيل اختبارات المتصفّح + بطاقة «شو الجديد» ضمن دفعة الأوردرات
- الحجم: ص
- للجلسة: تشغيل `t_ord_f04_notify_log.js` · `t_ord_f04_default_from.js` · `t_orders_sender_msg.js` · `t_a1163_sender_branch.js` · `t_mufti_review.js` · `syntax.js` · `scan_hidden.js` · `t_owner_patterns.js` + سطر واحد ببطاقة «شو الجديد» للدفعة (6ل).

## ⑧ أسئلة للمالك
١. بمراجعة شحنات المفتي حدّدت ٣ أزرار بس (تبليغ الوصول · مراسلة فرع الوجهة · تأكيد الاستلام). بدك نضيف رابع «💬 راسل الفرع المُرسِل (الحوالة)»؟ — **الموصى به: لا** (الزرّ موجود على البطاقة وبـ⋮ · المراجعة للوصول والاستلام بس).
٢. «السريان» الافتراضي لأوردرات المفتي القديمة (بلا فرع محفوظ): بيضلّ بالفلتر والإحصاء متل هلّق، بس البطاقة بتقول «افتراضي — مو مؤكَّد»؟ — **الموصى به: إي** (المرحلة b) · والمراسلة أصلاً بتسأل وبتحفظ.

## ⑨ المخاطر
- a: سطر سجلّ لكلّ تبليغ ⇐ حجم `gmt_audit` بيزيد شوي (تبليغ واحد لكلّ مرحلة) — مقبول.
- a: لو انكسر `CONTACT_KINDS` (سطر طويل) ⇐ `openContactLog` بيوقف ⇐ `syntax.js` + اختبار ④.
- لا مال · لا مخزون · لا DDL.
