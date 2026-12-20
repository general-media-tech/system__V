# 📝 دراسة ORD-F07 — الأوردرات: «ملفّ الشركة» (مصدر واحد لصفات كلّ شركة شحن)

> الحالة: مراجَعة ✅ (A · 14 ك١ — مطابقة لتذاكر `حزم/ORD.md` المتحقَّقة بالكود الحيّ) ⇐ F07a/b=تذاكر (a/b1/b2) · F07c/d للجلسة
> البند: جدول «ملفّ الشركة» بدل `|| MUFTI_CO` (١٠ مواضع) و`TRANSFER_COS` (يخفي سات/بابل) — 🟡 (تدقيق B1281: `transferCos()` من دليل المكاتب ✅ · باقي: «ملفّ الشركة» كجدول + `|| MUFTI_CO` ثابتة — المفتي الأساسي بطلب المالك فمقبول)
> المصدر: الخطّ١·ع٤ · س1149 · الحجم: و · الحالة بالخطّة: 🟡
> ملاحظة تنفيذ: المرحلتين a+b بلا قاعدة (ملفّ JS) — «الجدول» القابل للتعديل من الإعدادات = مرحلة c للجلسة.

## ① الطلب حرفياً
| seq | النصّ الحرفي | المصدر |
|---|---|---|
| A1149 (م-A1289) | «هلا انا مسجل دخول داخل سات فطلع الحاله الشحنه شو مكتوب وطلع شحنه مكتوب على موقعنا كيف في غلط يعني عم يصير ما عم يصير تزامن / ايضا طلبت منك موسع تدخل تطبيقهم او تدخل الموقع تبعهم شوف شو ممكن نستفيد نحن … الخريطه الجداول طريقه العرض الكتابات كل شيء … يعني مثلا مثل حركه الكشف» | `docs/أرشيف_المالك/٢_طلبات_التحديث_والميزات_2026-11.md` (م-A1289) |
| A1143 (م-A1283) | «شوف كل شيء له موقع حي بياخذ رقم التتبع مثل شركه سات او شركه المفتي او حتى شركه مسارات اعتقد وبابل انا متاكد منها هذول كلهم لازم تعطيهم نفس الاوبو تبع شركه المفتي» | نفس الملفّ (م-A1283) |
| 73 (TASK-0159) | «90% من الشحن من الفرقان بالنسبة للقدموس ومسارات … الافتراضي في حالة تعذّر القراءة، وموجود بالإعدادات الفرع الافتراضي فينا نغيّره» | تعليق `orders.html:7318–7319` |
| خطّة الأداة | «جدول «ملفّ الشركة» (اسم · تتبّع · قراءة · حوالة · فرع افتراضي) بدل `|| MUFTI_CO` ×١٠» · «إضافة شركة = سطر» | `docs/الخطط/حسب_الأداة.md:1690–1696` · `:1875` |

## ② الموجود اليوم (ملفّ:سطر) — صفات الشركة مبعثرة بـ٨ أماكن
| الصفة | وين اليوم | القيم |
|---|---|---|
| الاسم الموحَّد + الأسماء البديلة | `gmt-shipping-offices.js:531` `COMPANY_ALIASES` + `canonCompany` `:649` | المفتي · القدموس · مسارات · بابل · هافال · سات |
| رابط التتبّع / يفتح بالرقم | `gmt-shipping-offices.js:46` `TRACK_URLS` · `:59` `TRACK_BY_NUM` · `trackUrlOf` `:680` | المفتي · القدموس · بابل · سات / سات · بابل |
| بلا تتبّع | `gmt-shipping-offices.js:67` `NO_TRACKING` | الرافدين |
| التتبّع الحيّ (بوت) | `orders.html:8594` `carrierProvider` · `gmt-inbound.js:17` `providerOf` (**نسختين بفرق**: orders فيها «سات كارغو» زيادة) | mufti · sat · babel |
| قارئ إيصال | `orders.html:4747` `OTHER_READ_CO` · `:4561` `KIND_CO` · `gmt-receipt.js:1319` `OTHER_CO` | المفتي (خاصّ) · القدموس · مسارات |
| الفرع المُرسِل + الحوالة | `orders.html:7748` `TRANSFER_COS` + `transferCos()` `:7751` (+ أيّ شركة إلها مكاتب بالدليل) | المفتي · القدموس · مسارات (+بابل…) |
| مفتاح الفرع الافتراضي بالإعدادات | `orders.html:7320` `SHIPFROM_CO_KEYS` (+ `SHIPFROM_SET_KEY` للمفتي `:7314`) | القدموس · مسارات |
| قائمة الشركات بالنوافذ | `gmt-inbound.js:104` `CO_LIST` · `:493` (askNumber — نسخة تانية) | ٨ أسماء |
| قائمة شركات نافذة الشحن | `orders.html:892–902` `<select id="ship-company">` (HTML ثابت) | ٩ أسماء — فيها «الأهلية» **مش موجودة** بـ`CO_LIST` · بتضلّ HTML ثابت بالمرحلة b (خارج النطاق — تغييرها بيمسّ قارئ الإيصال `shipCompanyFromReceipt`) |
- `MUFTI_CO` `orders.html:7304` (٥٢ استعمال · ١١ منها `|| MUFTI_CO`): **مقبولة** — المفتي الأساسي بطلب المالك (البند نفسه).
- اختبارات قائمة: `t_orders_company.js` · `t_ord_carrier_line.js` · `t_receipt_other.js` · `t_inbound*.js`.

## ③ الفجوة
إضافة شركة جديدة (مثلاً «سات» صارت إلها قارئ إيصال، أو شركة رابعة إلها فرع افتراضي) بدّها تعديل ٤–٦ أماكن بملفّين، وفي **نسختين مختلفتين** لكشف «التتبّع الحيّ» (`carrierProvider` ≠ `providerOf`). المطلوب: مصدر واحد «ملفّ الشركة» ⇐ إضافة شركة = سطر.

## ④ حالات المستعمل والحالات الطرفية
- شركة مكتوبة بأسماء بديلة («SAT Cargo» · «مفتي») ⇐ `canonCompany` أوّلاً ثمّ الملفّ.
- شركة مو معروفة ⇐ `get()` بيرجّع ملفّ فاضي آمن (`{name, live:null, reader:null, transfer:false, defaultFromKey:null}`) — ولا خطأ.
- «شوفير» (سائق) ⇐ مستثنى من الحوالة (اليوم `transferCos:7753`) — بيضلّ مستثنى بالملفّ.
- `GMTCarrierProfile` ما تحمّل (ملفّ ناقص/كاش قديم) ⇐ الثوابت بـorders.html بترجع لقيمها القديمة (احتياط مكتوب حرفياً).
- البيانات القديمة: ولا قيمة محفوظة بتتغيّر (ما في كتابة).

## ⑤ خريطة الأثر (كلّ قارئ للثوابت اللي رح تصير مشتقّة)
- `OTHER_READ_CO`: `orders.html:2569 · 4749 · 4815 · 4857 · 4987 · 5079 · 5082 · 5149 · 5178 · 5279 · 7459`.
- `KIND_CO`: `:4561–4562` بس.
- `TRANSFER_COS`/`transferCos()`: `:7753` · حفظ الأوردر `:4299` · `hasSenderInfo` `:7758` · `senderFilterKey` `:7762` · نافذة التعديل `:7876` · `contactSendingBranch` `:7973`.
- `SHIPFROM_CO_KEYS` (+`SHIPFROM_SET_KEY` `:7314` للمفتي): `:7325 · 7330 · 7525 · 7550`.
- `carrierProvider`: `orders.html:8505 · 8522 · 8603 · 8619 · 8623 · 8647` (+ تعريفه `:8594`).
- `providerOf`: `gmt-inbound.js:70–72 · 83 · 92 · 98 · 531 · 576` + مصدَّر `GMTInbound.providerOf`.
- **القاعدة:** الأسماء نفسها بتضلّ (`OTHER_READ_CO` · `TRANSFER_COS` · `SHIPFROM_CO_KEYS` · `KIND_CO` · `carrierProvider` · `providerOf`) — بس قيمتها بتنشتقّ من الملفّ ⇐ **ولا قارئ بيتغيّر**.

## ⑥ الخطّة بمراحل
| # | المرحلة | النوع | يعتمد |
|---|---|---|---|
| a | `gmt-carrier-profile.js` — سجلّ الشركات (نقيّ) + اختبار تطابق مع القيم الحالية | و | — |
| b | orders.html + gmt-inbound.js بيشتقّوا ثوابتهم من السجلّ (نفس الأسماء) | و | a |
| c | 🧠 ملفّ الشركة قابل للتعديل من ⚙️ (مفتاح `gmt_settings`) + سياسة الشركة (المرتجع · التعويض — ORD-S5) | للجلسة | b · §⑧ |
| d | 🧠 تشغيل الاختبارات + «شو الجديد» ضمن دفعة الأوردرات | للجلسة | b |

## ⑦ مواصفات المراحل (صيغة الحزمة)

### ORD-F07a
- منجز: ✅ 20261216 — تسليم GMT-PKG-0045 مدموج · تحقّق A: اختباراته خضر (t_company_profile* · t_ord_f29_contact_kinds · t_ord_f45_*)
- العنوان: سجلّ «ملفّ الشركة» واحد بملفّ JS نقيّ
- كلام المالك: «هذول كلهم لازم تعطيهم نفس الاوبو تبع شركه المفتي» (A1143) — الخطّة: «إضافة شركة = سطر»
- الوضع الحالي: الصفات مبعثرة (جدول §②).
- الحجم: و
- للجلسة: لا
- الملفّات: gmt-carrier-profile.js (جديد) · tests/harness/t_company_profile.js (جديد)
- للقراءة: gmt-shipping-offices.js (`canonCompany` · `TRACK_URLS` · `NO_TRACKING` — لا تعديل) · gmt-salefeed.js (نمط الوحدة UMD) · tests/harness/t_salefeed_core.js (نمط اختبار نقيّ بـ`require`) · orders.html (الأسطر 4561 · 4747 · 7304–7320 · 7748–7754 · 8594–8600 للقراءة فقط) · gmt-inbound.js (الأسطر 17–23 · 104 للقراءة فقط)
- الخطوات:
  1. ملفّ جديد بنمط `gmt-salefeed.js` بالضبط: `(function (global) { 'use strict'; if (global.GMTCarrierProfile) return; … global.GMTCarrierProfile = API; if (typeof module !== 'undefined' && module.exports) module.exports = API; })(typeof window !== 'undefined' ? window : globalThis);`
  2. جدول ثابت `ROWS` (سطر لكلّ شركة) بالقيم الحالية حرفياً:
     (الترتيب = ترتيب `CO_LIST` بـ`gmt-inbound.js:104` حرفياً — مهمّ)
     `{ name: 'المفتي', live: 'mufti', reader: 'mufti', transfer: true, defaultFromKey: 'orders_default_ship_from' }`
     `{ name: 'سات', live: 'sat', reader: null, transfer: false, defaultFromKey: null }`
     `{ name: 'بابل', live: 'babel', reader: null, transfer: false, defaultFromKey: null }`
     `{ name: 'القدموس', live: null, reader: 'qadmous', transfer: true, defaultFromKey: 'orders_default_ship_from_qadmous' }`
     `{ name: 'مسارات', live: null, reader: 'masarat', transfer: true, defaultFromKey: 'orders_default_ship_from_masarat' }`
     `{ name: 'هافال', live: null, reader: null, transfer: false, defaultFromKey: null }`
     `{ name: 'الرافدين', live: null, reader: null, transfer: false, defaultFromKey: null }`
     `{ name: 'شوفير', live: null, reader: null, transfer: false, defaultFromKey: null, driver: true }`
  3. `canon(co)`: إذا `global.GMTOffices && GMTOffices.canonCompany` ⇐ استعملها؛ وإلّا ⇐ `String(co||'').trim()`. وكمان قبلها اكشف التتبّع الحيّ بنفس regex `carrierProvider` بـorders.html (`/مفت/` ⇐ المفتي · `/(^|\s)(سات|sat)(\s|$)|sat[ -]?cargo|سات كارغو/i` ⇐ سات · `/بابل|babel/i` ⇐ بابل) — هيك «SAT Cargo» بيوصل لـ«سات» حتى بلا GMTOffices.
  4. API: `get(co)` (نسخة من السطر أو ملفّ فاضي آمن `{ name: canon(co), live: null, reader: null, transfer: false, defaultFromKey: null }`) · `list()` (نسخ) · `liveOf(co)` (= `get(co).live`) · `readers()` (أسماء `reader` غير null وغير 'mufti' بترتيب الجدول ⇐ `['القدموس','مسارات']`) · `readerKinds()` (`{mufti:'المفتي', qadmous:'القدموس', masarat:'مسارات'}`) · `transferBase()` (`transfer:true` بالترتيب ⇐ `['المفتي','القدموس','مسارات']`) · `defaultFromKeys()` (بلا المفتي ⇐ `{'القدموس':'orders_default_ship_from_qadmous','مسارات':'orders_default_ship_from_masarat'}`) · `names()` (كلّ الأسماء بالترتيب ⇐ نفس `CO_LIST` بـgmt-inbound) · `isDriver(co)`.
  5. كلّ الإرجاعات نسخ (`Object.assign({}, r)` / `slice()`) — ما حدا بيقدر يعدّل الجدول من برّا.
- ممنوع: DOM · شبكة · localStorage · تعديل أيّ ملفّ موجود · إضافة شركة أو صفة مش بالجدول فوق (لا اختراع: مثلاً ما في قارئ إيصال لسات).
- القبول: `node tests/harness/t_company_profile.js` (نقيّ — **بيشتغل بلا متصفّح عند المنفّذ**) بيأكّد ≥١٢ حالة: `readers()` = `['القدموس','مسارات']` · `readerKinds()` = `{mufti:'المفتي',qadmous:'القدموس',masarat:'مسارات'}` · `transferBase()` = `['المفتي','القدموس','مسارات']` · `defaultFromKeys()` مساوي حرفياً لـ`SHIPFROM_CO_KEYS` (اقرا `orders.html` كنصّ بالاختبار واستخرج السطر بـregex وقارن) · `names()` مساوي لـ`CO_LIST` بـ`gmt-inbound.js` (نفس الطريقة) · `liveOf('SAT Cargo')==='sat'` · `liveOf('مفتي')==='mufti'` · `liveOf('بابل اكسبرس')==='babel'` · `liveOf('القدموس')===null` · `get('شركة غريبة').transfer===false` · تعديل نتيجة `list()` ما بيأثّر على `get` · `isDriver('شوفير')`. + `node tests/harness/syntax.js` نظيف.
- المزالق: بالاختبار حمّل الملفّ بـ`require('../../gmt-carrier-profile.js')` (بلا GMTOffices ⇐ لازم regex الخطوة ٣ يكفي) · ترتيب المصفوفات مهمّ (الواجهة بتعرضها بالترتيب).

### ORD-F07b
- منجز: ✅ 20261216 — تسليم GMT-PKG-0045 مدموج · تحقّق A: اختباراته خضر (t_company_profile* · t_ord_f29_contact_kinds · t_ord_f45_*)
- العنوان: الأوردرات والجاية بيشتقّوا ثوابت الشركات من «ملفّ الشركة»
- كلام المالك: «هذول كلهم لازم تعطيهم نفس الاوبو» (A1143)
- الوضع الحالي: الثوابت مكتوبة باليد: `orders.html` `KIND_CO` (≈4561) · `OTHER_READ_CO` (≈4747) · `SHIPFROM_CO_KEYS` (≈7320) · `TRANSFER_COS` (≈7748) · `carrierProvider` (≈8594) · `gmt-inbound.js` `providerOf` (≈17) · `CO_LIST` (≈104).
- الحجم: و
- للجلسة: لا
- الملفّات: orders.html · gmt-inbound.js · tests/harness/t_company_profile_wire.js (جديد)
- للقراءة: gmt-carrier-profile.js (من المرحلة a — **لازم يكون منجز قبل**) · tests/harness/t_orders_company.js · tests/harness/t_ord_carrier_line.js · tests/harness/h.js · tests/harness/mock.py · tests/harness/README.md
- الخطوات:
  1. `orders.html`: بعد سطر `<script src="gmt-shipping-offices.js?v=…">` (≈148) ضيف `<script src="gmt-carrier-profile.js?v=20261213ord07"></script>` (بلا defer — الثوابت بتنقرا وقت التحميل).
  2. بدّل التعريفات (نفس الاسم · احتياط بالقيمة القديمة حرفياً):
     `const OTHER_READ_CO = window.GMTCarrierProfile ? GMTCarrierProfile.readers() : ['القدموس', 'مسارات'];`
     `const KIND_CO = window.GMTCarrierProfile ? GMTCarrierProfile.readerKinds() : { mufti: MUFTI_CO, qadmous: 'القدموس', masarat: 'مسارات' };` (جوّا الدالّة نفسها ≈4561)
     `const SHIPFROM_CO_KEYS = window.GMTCarrierProfile ? GMTCarrierProfile.defaultFromKeys() : { 'القدموس': 'orders_default_ship_from_qadmous', 'مسارات': 'orders_default_ship_from_masarat' };`
     `const TRANSFER_COS = window.GMTCarrierProfile ? GMTCarrierProfile.transferBase() : [MUFTI_CO, 'القدموس', 'مسارات'];`
     `carrierProvider(o)`: أوّل سطر `if (window.GMTCarrierProfile) return GMTCarrierProfile.liveOf(o && o.shipping_company);` والباقي كما هو (احتياط).
     `transferCos()`: الاستثناء `co !== 'شوفير'` ⇐ `!(window.GMTCarrierProfile && GMTCarrierProfile.isDriver(co)) && co !== 'شوفير'`.
  3. `gmt-inbound.js`: `providerOf(co)`: أوّل سطر `if (g.GMTCarrierProfile) return GMTCarrierProfile.liveOf(co);` (الباقي احتياط) · `CO_LIST` ⇐ `g.GMTCarrierProfile ? GMTCarrierProfile.names() : [القائمة الحالية حرفياً]` · القائمة التانية بـ`askNumber` (≈493) ⇐ نفس `CO_LIST`.
  4. كلّ تعديل بتعليق `/* (ORD-F07b) */`.
- ممنوع: تغيير أيّ قارئ للثوابت (الأسطر بـ§⑤) · لمس `MUFTI_CO` أو `|| MUFTI_CO` (مقبولة) · لمس `gmt-receipt.js` · رفع `VERSION` بـ`sw.js` (الجلسة بالنشر).
- القبول: (١) `node tests/harness/t_company_profile.js` أخضر (من a). (٢) اختبار `h.js` جديد على `orders.html`: `pg.evaluate` ⇐ `OTHER_READ_CO`, `TRANSFER_COS`, `SHIPFROM_CO_KEYS` بيساووا القيم القديمة حرفياً · `carrierProvider({shipping_company:'سات كارغو'})==='sat'` · `GMTInbound.providerOf('مفتي')==='mufti'` · `transferCos()` ما فيها «شوفير» · ولا خطأ JS بالصفحة (`errs` فاضي). (٣) `syntax.js` · `scan_hidden.js` نظيفين. **ما في متصفّح عند المنفّذ:** (١)+(٣) بيشتغلوا عندك؛ (٢) والقديمة (`t_orders_company.js` · `t_ord_carrier_line.js` · `t_receipt_other.js` · `t_inbound_tabs.js`) بتشغّلها الجلسة.
- المزالق: `KIND_CO` معرّفة **جوّا دالّة** (≈4561) — بدّلها بمكانها · `TRANSFER_COS` بيستعمل `MUFTI_CO` المعرَّف قبل بـ≈7304 (تمام بالاحتياط) · `gmt-inbound.js` بيتحمّل `defer` بعد السجلّ ⇐ `g.GMTCarrierProfile` موجود.

### ORD-F07c
- منجز: ✅ 20261220b249 (المالك seq 2092 «إي هلّق») — ⚙️ «🚚 شركات الشحن»: إضافة شركة · رابط تتبّع بـ{n} · «إلها حوالة» ⇒ `gmt_settings.company_profiles` فوق ROWS (القاعدة بتغلب) · الأسماء الأصلية ثابتة · الفرع الافتراضي للشركات اللي إلها مكاتب بالدليل · `t_company_profiles_ui` 9 · سياسة المرتجع/التعويض (مال) ما انكتبت — بتنتظر تأكيد المالك للأرقام
- العنوان: 🧠 ملفّ الشركة قابل للتعديل + سياسة كلّ شركة
- الحجم: و
- للجلسة: كتابة بالقاعدة (مفتاح `gmt_settings.company_profiles` + واجهة ⚙️ للأدمن) + سياسة المرتجع/التعويض (ORD-S5 — مال) ⇐ قرار المالك §⑧ · لا يُسلَّم للخارجي.
- القبول: جواب §⑧ مكتوب ⇐ إذا «إي» ⇐ دراسة صغيرة لدمج قيم القاعدة فوق `ROWS` (القاعدة بتغلب) + مواصفات جديدة.

### ORD-F07d
- منجز: ✅ 20261220b249 — t_company_profile 18 · t_company_profile_wire 9 · wire2 5 · t_orders_company 31 · t_ord_f29_contact_kinds 36
- العنوان: 🧠 تشغيل الاختبارات + «شو الجديد» ضمن دفعة الأوردرات
- الحجم: ص
- للجلسة: `t_company_profile*.js` · `t_orders_company.js` · `t_ord_carrier_line.js` · `t_receipt_other.js` · `t_inbound*.js` · `t_orders_sender_msg.js` · `syntax.js` · `sweep.js` · `scan_hidden.js` · `t_owner_patterns.js` + رفع `?v=` للملفّ الجديد ضمن نشر الدفعة.

## ⑧ أسئلة للمالك
١. بدك تقدر **تضيف/تعدّل شركة شحن من ⚙️ إعدادات الأوردرات** (اسم · رابط التتبّع · هل إلها حوالة · الفرع الافتراضي) بلا ما نرجع للكود؟ — **الموصى به:** مش هلّق؛ الملفّ الواحد (a+b) بيخلّي إضافة شركة سطر واحد عندنا، والإعدادات بعدين إذا كترت الشركات.
٢. سياسة كلّ شركة (بابل: ترجيع أجرة التوصيل · خصم ٥٠٪ على المرتجع · تعويض ١٠٪) — نسجّلها بملفّ الشركة وننبّهك عالمرتجع إذا «يحقّلك»؟ — **الموصى به:** إي بس بعد ما تأكّدها إنت (مال ⇐ ما منكتبها من موقعهم بلا تأكيدك).

## ⑨ المخاطر
- b: ترتيب التحميل — لو انحمّل السجلّ بعد السكربت الرئيسي ⇐ الاحتياط بيشتغل (نفس القيم) ⇐ لا كسر.
- b: `carrierProvider` بيصير يعتمد `canonCompany` ⇐ أسماء ما كانت تتطابق ممكن تصير تتطابق (مثلاً «مفتى») ⇐ أحسن؛ الاختبار بيغطّي.
- c: مال/قاعدة ⇐ للجلسة.
