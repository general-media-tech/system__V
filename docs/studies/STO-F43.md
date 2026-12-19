# 📝 دراسة STO-F43 — المتجر

> الحالة: 🔬 مدروسة ١٩ ك١ (جلسة ORD · قياس حيّ بالكود + لقطات ١٣٦٦/٣٩٠ · قراءة فقط) — بانتظار مراجعة «مراجَعة ✅»
> البند: 💳 إتمام الطلب بعمودين على الكمبيوتر — 📜 س1728 «ظهور نموذج إتمام الطلب بعمودين» ⇐ ≥1024: الحقول يمين وملخّص السلّة يسار (sticky) · نفس الحقول والتحقّق والإرسال بلا أيّ تغيير منطقي
> المصدر: A1728 · 📜س1728 · الحجم: ص · الحالة بالخطّة: ⏳ 🧾 كلاود عادي (store.html)

## ① الطلب حرفياً

| seq | النصّ الحرفي |
|---|---|
| A1728 · 📜س1728 | «ظهور نموذج إتمام الطلب بعمودين» |
| خطّة الأداة | ≥١٠٢٤: الحقول يمين وملخّص السلّة يسار (sticky) · نفس الحقول والتحقّق والإرسال بلا أيّ تغيير منطقي |

## ② الموجود اليوم (ملفّ:سطر)

**قياس حيّ ١٩ ك١ (قراءة فقط · `store.html` + لقطات ١٣٦٦×٨٢٠ و٣٩٠×٨٤٤):**
- الإتمام جزء من **نافذة السلّة** `#cart-modal` (`createModals()` ≈`store.html:2277`): `.modal-sheet` عمود وحيد `max-width:480px` (`:41`)، والنافذة **درج** بـ`translateX` (`.modal-overlay` `:33-40`). على ١٣٦٦ ⇐ عمود بعرض ٤٨٠ بنصّ الشاشة (x=٤٤٣) وحقول بعرض ٤٤٠ — **موبايل مكبَّر** (نفس ما اشتكى منه المالك بـF40).
- أبناء `.modal-sheet` المباشرين ٣: (١) رأس «سلّة التسوق» (٢) `#cart-items` (قائمة السلّة · `flex-1` تتمرّر) (٣) **حاوية التذييل** `div.flex-shrink-0.px-5.pb-8.pt-3.border-t` (inline `max-height:55vh` + تمرير) فيها **١٦ ابناً مباشراً**:
  - **الحقول (٩):** `#cust-name` · `#cust-phone` · `div` المحافظة (`#cust-gov`) · `#branch-dropdown-wrap` · `#cust-office-info` · `#cust-address` · `#cust-notes` · `h4` «طريقة الدفع» · `#payment-methods`
  - **الملخّص (٧):** `#cart-summary-wrap` · `#cart-delivery-display` · `#cart-coupon-display` · `#store-tier-bar` · `#store-welcome-hint` · `div` الكوبون (`#store-coupon-code`) · `#checkout-btn`.
- النتيجة بالقياس: على ١٣٦٦ زرّ «تأكيد الطلب» **تحت الطيّة** (التذييل بيتمرّر داخل ٥٥vh) والسلّة (`#cart-items` ٤٨٠×٣٠٤) فوق الحقول — الزبون بيشوف إمّا السلّة أو زرّ التأكيد.
- لا كود بيعتمد على ترتيب الأبناء (`grep` لـ`.children[`/`nth-child` على `#cart-modal` ⇒ لا شي؛ الكلّ بـ`getElementById`).
- `processCheckout()` (`store.html`) هو المرسل الوحيد — ما بنلمسه.
- **التبعيّة STO-F40** (المتجر على الكمبيوتر) لسّا ⏳ — بنفس الملفّ والقسم؛ التنفيذ **بعدها أو معها** (نفس media query ≥١٠٢٤ ونفس نمط `#product-modal`/`#package-modal` الموجود: مركز + `max-width:1180px;width:92vw;height:88vh;border-radius:22px` `:46` `:60`).

## ③ الفجوة

١) لا تخطيط ≥١٠٢٤ للسلّة/الإتمام (عمود ٤٨٠). ٢) الحقول والملخّص بحاوية واحدة بلا تغليف ⇒ ما ينفصلوا بـCSS لحاله بدون `display:contents` + أماكن بالـgrid (أو تغليف بـdivين بنفس الـids). ٣) الحاوية بـ`max-height:55vh` inline ⇒ لازم تتعطّل ≥١٠٢٤.

## ④ حالات المستعمل والحالات الطرفية

- سلّة فاضية (`#cart-items` فيها «السلّة فارغة») ⇒ العمودان يضلّوا ظاهرين؛ الزرّ معطّل/كما هو اليوم بلا تغيير.
- سلّة طويلة ⇒ `#cart-items` بيتمرّر **داخل** العمود الأيسر والملخّص sticky تحتها (ما يطلع برّا الشاشة).
- ٧٦٨–١٠٢٣ ⇒ عمود واحد كما اليوم (لا تغيير) · ≤٧٦٨ حرفياً بلا تغيير.
- خطأ تحقّق (حقل ناقص) ⇒ نفس رسائل `processCheckout` اليوم؛ الحقل لازم يكون ظاهر بدون تمرير أفقي.
- `#branch-dropdown-wrap`/`#cust-office-info` (hidden افتراضياً) ⇒ لمّا يظهروا بيزيدوا طول العمود الأيمن — بيتمرّر لحاله.
- RTL: العمود الأوّل بالـgrid = **اليمين** (الحقول) والثاني **اليسار** (السلّة + الملخّص) ⇐ طابق طلب المالك.
- لوحة المفاتيح/المتصفّح الداخلي: ما بتتأثّر (≥١٠٢٤ بس).

## ⑤ خريطة الأثر

`store.html` فقط: (CSS media query + تغليف ١٦ ابن بـdivين `#co-form` و`#co-sum` — الـids الأصليّة بتبقى). **قرّاء/كتّاب:** `processCheckout` · `onGovChange` · `renderCartItems` · `validateStoreCoupon` · `_updateCartSummary` (كلّها بـ`getElementById`) — **ما بتتأثّر**. لا أثر على `admin_store.html`/القاعدة/المال.

## ⑥ الخطّة بمراحل

| # | المرحلة | النوع | يعتمد |
|---|---|---|---|
| a | تغليف التذييل بـ`#co-form` + `#co-sum` (بلا تغيير سلوك) + CSS ≥١٠٢٤ (نافذة مركزية · grid عمودين · sticky) + اختبار | ص (خارجي) | STO-F40 |
| b | لقطات ٣٩٠/٧٦٨/١٣٦٦/١٩٢٠ + `t_store_*` + «شو الجديد» | للجلسة | a |

## ⑦ مواصفات المراحل (صيغة الحزمة)

### STO-F43a
- الملفّات: `store.html` · `tests/harness/t_store_checkout_2col.js` (جديد) · للقراءة: `docs/studies/STO-F43.md` §② · `tests/harness/h.js` · `tests/harness/t_store_*` (النمط)
- الحجم: ص · للجلسة: لا · يعتمد: STO-F40 (نفس media query — إذا F40 لسّا ما انتشرت، أضف query مستقلّة `@media (min-width:1024px)` خاصة بـ`#cart-modal`)
- الخطوات:
  ١) بـ`createModals()` داخل تذييل `#cart-modal`: غلّف الأبناء التسعة الأولى (من `#cust-name` لحدّ `#payment-methods` شاملاً) بـ`<div id="co-form">` والسبعة الباقية (من `#cart-summary-wrap` لحدّ `#checkout-btn` شاملاً) بـ`<div id="co-sum">` — **الـids الأصليّة بالضبط، والمحتوى حرفياً** ولا تغيّر ترتيب أيّ عنصر.
  ٢) CSS ≥١٠٢٤ (جنب `#product-modal` `:44-47`): `#cart-modal{align-items:center;background:rgba(15,18,25,.45)}` · `#cart-modal .modal-sheet{max-width:1080px;width:92vw;height:88vh;border-radius:22px;box-shadow:0 30px 80px rgba(0,0,0,.25);display:grid;grid-template-columns:minmax(0,1fr) 420px;grid-template-rows:auto minmax(0,1fr) auto}` · الرأس `grid-column:1/-1` · حاوية التذييل `display:contents` (بتتعطّل `max-height` inline بـ`!important` على أبنائها أو بـ`display:contents`) · `#co-form{grid-column:1;grid-row:2/4;overflow-y:auto;padding:16px 24px}` · `#cart-items{grid-column:2;grid-row:2;overflow-y:auto}` · `#co-sum{grid-column:2;grid-row:3;position:sticky;bottom:0;background:#fff;border-top:1px solid #f0f0f0;padding:12px 20px}` — (RTL: العمود ١ = يمين).
  ٣) الاختبار (متصفّح + محاكاة): ١٣٦٦×٨٢٠: `#co-form` يمين `#cart-items` (`x` أكبر) · زرّ `#checkout-btn` **ظاهر بدون تمرير** داخل الـviewport · `scrollWidth<=innerWidth` · ٣٩٠×٨٤٤ و٨٠٠×٩٠٠: التخطيط القديم (`#co-form` تحت `#cart-items` · عمود واحد) · ملء الحقول والضغط بنفس سلوك اليوم (`processCheckout` يتنادى مرّة · نفس الـPOST) · كلّ الـids الأصليّة موجودة وفريدة.
- ممنوع: تغيير `processCheckout`/التحقّق/الحقول/النصوص · لمس `admin_store.html` · `gmt-core.js` · إضافة حقل · أيّ فرق ≤١٠٢٣px.
- القبول: الاختبار ✔ (١٢ تأكيد على الأقلّ) · `syntax.js` · `t_store_*` الموجودة بلا تغيّر · لقطتان بالتقرير.
- المزالق: `max-height:55vh` inline على الحاوية — لا تحذفه (الموبايل بيحتاجه)، عطّله بـCSS ≥١٠٢٤ فقط · لا تستعمل `nth-child` (الأبناء بيتغيّروا) — استعمل الـwrappers · `#cart-modal` بيتحرّك بـ`translateX` ⇐ تأكّد إنّ الـ`active` على ١٣٦٦ بيعرض مركزياً بلا انزلاق جانبي ملحوظ.

### STO-F43b — للجلسة
- لقطات + بقية `t_store_*` + «شو الجديد» ضمن دفعة المتجر (مع F40).

## ⑧ أسئلة للمالك

لا أسئلة مالية ولا منطقية. (اختياري): الملخّص (المجموع · التوصيل · الكوبون · زرّ التأكيد) يسار تحت السلّة حسب نصّك — إذا بتفضّل الزرّ يضلّ تحت الحقول (يمين) خبّرنا قبل التنفيذ.

## ⑨ المخاطر

تغليف الأبناء بيكسر CSS يعتمد على `> child` (فحصت: ما في `nth-child`/`children[`) · على ٧٦٨–١٠٢٣ بيضلّ التخطيط القديم · الإرسال/التحقّق مالو علاقة (نفس الـids) · تعارض مع F40 على نفس الـmedia query ⇒ نفّذهم بنفس الحزمة أو F40 أولاً.

