# حزمة SH (دفعة ٢) — ترحيلات المكوّنات المشتركة اللي كانت «للجلسة A» — (Claude العادي / GPT)

> أمر المالك (٢٠ ك١): «ما بدي شي ينتظر الجلسات — خلّص كلّ شي ممكن يشتغله كلود العادي». هالبنود كانت معلَّمة «للجلسة» **بس لأنّها بتمسّ مال/أمن/ملفّ كبير مشترك** — الشغل نفسه ترحيل ميكانيكي بمواصفة ومحميّ باختبارات «القيمة قبل = بعد». **النموذج:** المنفّذ بيسلّم ملفّات كاملة؛ **الجلسة A بتراجع كلّ تسليم منها (مال/أمن) وبتشغّل اختبارات المتصفّح كاملة قبل ما تدمج** — فالبند «جاهز للتنفيذ الآن» لكن **ما بيُنشَر بلا مراجعة**.
> **تصحيحات للدراسات (مقيسة ٢٠ ك١):** مكوّن التراجع الحالي اسمه **`GMTUndoCore`** (`gmt-undo.js:2-5`) مو `GMTUndo` — الاسم `GMTUndo` لسّا بتعرّفه `orders.html:1752` و`inventory.html` ⇒ استعمل `GMTUndoCore.register(scope, {label, undo, redo, risky, summary})`.
> **ما انحزم هون:** SH-D14 (إطلاق تدريجي — بعد F07b) · SH-D17 (قرارات معماريّة معلّقة — المالك) · SH-D03 (نشر مجمّع — قرار معماري) · SH-D21-ثانية (حلقة تشغيل — بانتظار موافقة المالك).
> ممنوع بكلّ البنود: `sw.js` · `gmt-core.js` · `gmt-config.js` · رفع VERSION · تغيير أيّ رقم/نصّ يظهر للمستخدم · إضعاف أيّ فحص صلاحيات (RLS/Edge) · أيّ SQL.
> **اختبارك ما بيتجرّب عندك** (ما في متصفّح) — اكتبه بالأسلوب المذكور وسجّل بالتقرير لكلّ تأكيد «كتبته — ما فحصته». الملفّات الكبيرة (`inventory.html` ١٧ ألف سطر · `orders.html`): **عدّل بالمواضع المذكورة بالاسم** وسلّم الملفّ كاملاً؛ الدمج ثلاثي.

## ١. قواعد عامّة (اقرأها مرّة، تنطبق على كلّ بند)

**أ) جواب الأسئلة الثلاثة اللي وقّفت منفّذين قبل**

1. **قائمة الملفّات الكاملة:** كلّ بند بيذكر كلّ ملفّ ممكن يلزمك، **بما فيه ملفّ الاختبار** و`tests/harness/t_tool_charter.js` وين لزم. إذا حسّيت إنّك بدّك ملفّاً تانياً ⇐ **لا توقف ولا تسأل**: اعمل أقلّ تعديل ممكن بالملفّات المسموحة، واكتب بالـREPORT.md سطر «احتاج ملفّ X لسبب Y» وكمّل الباقي.
2. **كلّ مواصفة داخل البند:** أسماء الحقول · الدوالّ · نصوص الواجهة العربية · أرقام الأسطر. ما في «شوف الدراسة» ولا ملفّ ناقص. الأسطر **تقريبية ±٣٠** (الملفّات بتتحرّك): دوّر على اسم الدالّة/النصّ بدل الرقم.
3. **كتابة السجلّات المالية:** **ممنوع بالكامل.** ما في بند هون بيعمل POST/PATCH/PUT/DELETE على `products` · `invoices` · `invoice_items` · `cash_*` · `accounting_*` · `stock_*` أو أيّ جدول. الواجهة بتقرأ وبتعرض. إذا شفت إنّ البند «بدّه» كتابة مالية ⇐ وقّف ذاك الجزء بس واكتبه بالتقرير.
   - اختباراتك بتكتب **على الـmock المحلّي بس** (`H.call('/rest/v1/<table>', rows)` ⇐ منفذ 8197)، مو على القاعدة الحقيقية.

**ب) قواعد المنفّذ الخارجي (من `docs/دليل_المنفّذ_الخارجي.md`)**

- **ممنوع تعدّل:** `sw.js` · `gmt-core.js` · `gmt-config.js` · `gmt-shell.js`. رفع `VERSION` و`?v=` بيعملها المركز.
- ما في `alert/confirm/prompt` الأصلية: استعمل `GMTAsk.alert/confirm/prompt/choose/form` (موجودة بـ`gmt-ask.js`) أو `showToast`.
- أيّ نافذة ملء الشاشة جديدة لازم `data-gmt-modal` (و`GMTUI.cover(el,css)` بيضيفها لحاله).
- وقت العملية: `GMTClock` مو `new Date()`. بعد أيّ تعديل بيانات: `GMTAudit.log` (ما في تعديل بيانات بهالحزم، بس للتذكير).
- أيّ نصّ جاي من القاعدة داخل HTML ⇐ `esc()` / `escH()` / `escHtml()` (حسب الملفّ، موجودة فيه).
- نصوص واجهة الموظّفين: لهجة شامية بسيطة. صفحات الزبائن (store · track_order · guarantee · search · site · hiring): فصحى **بلا إيموجي**.
- الأحدث فوق · موبايل ٣٩٠ ولابتوب ١٣٦٦ · بلا تمرير أفقي.
- الصور: `<img src="…" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">` تكفي — `GMTImageGuard` (gmt-image-guard.js) بيلتقط روابط Supabase تلقائياً. **لا ترفع صور ولا تضيف مواقع تخزين.**
- الأيقونات: `GMTIcon.svg(name,size)` أو `<i data-icon="name" data-icon-size="16"></i>`. الأسماء المتاحة فقط: box boxes tag cart store truck factory money scale coins receipt chart trend wallet user users branch building check alert error info clock shield search barcode print image camera share refresh bell doc trophy home settings plus edit trash clipboard pin pen link layers calendar globe key lock database briefcase brain flask bot grid book sparkle route palette keyboard logout menu close chevron star external volume mute monitor bag copy. **ما في اسم مناسب ⇐ احذف الرمز واترك النصّ.** لا تعدّل `gmt-icons.js`.
- الصفحات الداخلية (`window.GMT_INTERNAL=1`) بتتحوّل إيموجيها لأيقونات وقت التشغيل؛ **صفحات الزبائن (`GMT_PUBLIC=1`) لا** — لذلك إيموجي صفحات الزبائن لازم تنحذف من المصدر.

**ج) تسليم كلّ بند**

- ملفّات كاملة (مش diff) + تعليق `/* (CODE) … */` عند كلّ تغيير + `REPORT.md` + `manifest.json` (قائمة الملفّات المعدَّلة).
- **ما بتقدر تشغّل الاختبار** (ما في متصفّح). اكتبه بالأسلوب الموصوف (انظر ٢) والمركز بيشغّله. بالتقرير اكتب لكلّ تأكيد «كتبته — ما فحصته». **لا تدّعي إنّه نجح.**
- اختبار الجلسة بيشتغل هيك: `python3 -m http.server 8765` + `python3 tests/harness/mock.py 8197` ثمّ `node tests/harness/t_xxx.js`.

## ٢. أسلوب ملفّات الاختبار (نسخ حرفي)

```js
// tests/harness/t_xxx.js — (CODE) وصف
const H = require('./h');
let fails = 0, pass = 0;
const ok = (c, m) => { if (c) pass++; else { fails++; console.log('FAIL:', m); } };
(async () => {
  await H.seed();                       // 12 منتج «كاميرا تجربة i» + inv_columns haleb/daraa
  // اختيارياً: await H.call('/rest/v1/products', [{...}]);  // تعديل بيانات الـmock
  const { browser, pg, errs } = await H.open('inventory.html', { init: H.ADMIN_INIT, w: 1366, h: 800, wait: 2500 });
  // ... pg.evaluate(...) · pg.click(...) · ok(cond,'وصف')
  const real = errs.filter(e => !/favicon|404|Failed to load|net::ERR/.test(e));
  ok(real.length === 0, 'ما في أخطاء JS: ' + real.join(' | '));
  await browser.close();
  console.log(fails ? `FAIL (${fails})` : `ALL PASS (${pass})`);
  process.exit(fails ? 1 : 0);
})();
```

- مرجع الأسلوب: `tests/harness/t_pos_send_remit.js` و`tests/harness/t_a1174_inv_card.js`.
- `H.open(page,{init,w,h,mobile,wait})` ⇐ `{browser,ctx,pg,errs,reqs,r404}` · `H.ADMIN_INIT` / `H.STAFF_INIT` · `H.M` رابط الـmock.
- الاختبارات الستاتيكية الخالصة (Node بلا متصفّح) مسموحة وأسرع: `fs.readFileSync` + regex.
**د) الوصول المُوسَّع (أمر المالك ٢٠ ك١):** عندك **قراءة** كاملة لـGitHub (`general-media-tech/system__V` · الفرع الحيّ `claude/tender-tesla-1x135d`) وللموقع الحيّ المنشور. **بدون أيّ تعديل:** لا push · لا PR · لا كتابة على الموقع ولا القاعدة. شغلك = ملفّات تسلّمها (zip + `REPORT.md` + `manifest.json`) أو تعليمات. إذا احتجت ملفّاً/معلومة/صورة مو عندك (رقم تتبّع تجريبي · صور إيصالات · قرار) **لا تحزر**: اكتب بـ`REPORT.md` قسم «📮 أسئلة للمالك» نصّ الطلب بالضبط (شو الملفّ · من وين · ليش) وكمّل باقي البنود. أيّ SQL بتكتبه = **ملفّ مسودّة** (`tools/sql/…`) يراجعه الدمج ويوافق عليه المالك قبل التنفيذ — لا ينفَّذ أبداً من جهتك. المستودع عامّ: لا أسرار ولا مفاتيح ولا تفاصيل ثغرات. **ملاحظة واقعية (تقرير منفّذ ٢٠ ك١):** بعض بيئات المنفّذين **ما فيها وصول لـGitHub ولا نسخة كاملة من المستودع** — الحزمة (ZIP) هي كلّ اللي عندك. القاعدة: ① اشتغل بالمرفق فقط ولا تحزّر ملفّاً ناقصاً (اكتبه بـ«📮 أسئلة للمالك» بالاسم والمسار) ② **ممنوع تصنع نسخاً مصطنعة وتسمّيها «حقيقية»** (مثلاً صفحات سات/بابل) — اطلبها من المالك كملفّات محفوظة ③ بالتقرير فصّل بوضوح: «اختبارات شغّلتها (Node/صافية)» ≠ «اختبارات كتبتها ولم أشغّلها (تحتاج Chromium أو المستودع الكامل)» ④ ابنِ كلّ ما يمكن بناؤه من المرفق (الأدوات والاختبارات المستقلّة) وأجّل الباقي صراحةً. ⑤ بوّابات الجلسة (`syntax.js` · `t_owner_patterns` · `t_tool_charter` · `t_wn_try`) بتشغّلها الجلسة — **مو شرط تسليمك** ⑥ إذا ناقصك مسار: المالك عنده لقطة كود كاملة (`GMT-code-snapshot-*.zip`) بيعطيك إياها — اطلبها بـ«📮».

## ٣. الجدول والترتيب

| الرمز | الأداة | العنوان | الملفّات (تعديل) | الحجم | مراجعة |
|---|---|---|---|---|---|
| SH-D01b | المكوّنات | ترحيل `costOf` بـ٤ ملفّات مالية لـ`GMTFields` (غلاف بنفس الاسم) | `sales_log.html` · `أداة_التسويات.html` · `gmt-balance.js` · `gmt-reconcile.js` · `tests/harness/t_fields_migrate.js` (جديد) | و | A (مال) |
| SH-D01c | المكوّنات | ترحيل المخزون/الفروع بالجرد ونقطة البيع لـ`GMTFields` | `inventory.html` · `pos.html` · `tests/harness/t_fields_stock.js` (جديد) | و | A/B (مخزون) |
| SH-F07b | المكوّنات | ترحيل `posAskSecret` والبوّابات لـ`GMTGuard` | `inventory.html` · `admin_pos.html` · `admin_store.html` · `guarantee_admin.html` · `passwords.html` · `tests/harness/t_guard_gates.js` (جديد) | و | A (أمن) |
| SH-D05b | المكوّنات | ترحيل `orders.html` لمكوّن التراجع `GMTUndoCore` | `orders.html` · `tests/harness/t_undo_matrix.js` (جديد أو تعديل) · `tests/harness/t_orders_undo.js` | و | A (تحصيل) |
| SH-D13b | المكوّنات | استخراج ٣ نوافذ نادرة من `inventory.html` لملفّات تُحمَّل عند الفتح | `inv-bulkimg.js` · `inv-addcol.js` · `inv-<ثالثة>.js` (جدد) · `inventory.html` · `gmt-lazylib.js` · `tests/harness/t_inv_lazy_modals.js` (جديد) | و | A (ملفّ كبير) |

الترتيب: مستقلّة؛ يفضّل D01b ثمّ D01c (نفس المكوّن) ثمّ F07b ثمّ D05b ثمّ D13b (الأكبر خطراً).

**قالب كلّ بند** — المصدر الكامل لكلّ بند بدراسته (`docs/studies/SH-D01.md` · `SH-F07.md` · `SH-D05.md` · `SH-D13.md` §⑦) ؛ هون الخلاصة + التصحيحات المقيسة. **ابدأ بقراءة المكوّن المستهدف كاملاً** (`gmt-fields.js` ٣٧ سطر · `gmt-guard.js` · `gmt-undo.js` · `gmt-lazylib.js`) لتعرف الـAPI الفعلي.

### SH-D01b
- العنوان: ترحيل `costOf` المحلّي بـ٤ ملفّات مالية إلى `GMTFields.cost/costAt` — **مع إبقاء الاسم المحلّي كغلاف**
- كلام المالك: خطّة SH-D01 «GMTFields كمكوّن (cost(p) · minPrice(p) · stock(p,branch) · branches() من inv_columns)» (دراسة `docs/studies/SH-D01.md` §①)
- الملفّات: `sales_log.html` · `أداة_التسويات.html` (`:154` ≈ `function costOf(p) { return Math.round(num(p && p.cost_price) * 100) / 100; }`) · `gmt-balance.js` · `gmt-reconcile.js` · `tests/harness/t_fields_migrate.js` (جديد) · للقراءة: `gmt-fields.js` (`API = { cost, costAt, stock, total, branches, _rawCost }` `:37`) · `docs/studies/SH-D01.md`
- الحجم: و · مراجعة: الجلسة A (مال)
- الوضع الحالي: تعريفات `costOf` محلّية مبعثرة (`أداة_التسويات.html:154` تقرّب لسنتين؛ `sales_log.html` بسكربت داخلي مضغوط — ابحث `costOf` بالنصّ؛ `gmt-balance.js`/`gmt-reconcile.js` ابحث `cost_price`/`costOf`/اسم الدالّة المكافئة). **قارن كلّ تعريف بـ`GMTFields.cost` سطراً بسطر قبل التفويض**: إذا اختلف التقريب أو التعامل مع `null`/نصّ ⇒ الغلاف لازم يحافظ على **سلوك الملفّ المحلّي** (مثلاً `Math.round(GMTFields.cost(p)*100)/100`) — لا تغيّر أيّ رقم.
- الخطوات: ① لكلّ ملفّ: استبدل جسم الدالّة المحلّية بتفويض لـ`GMTFields` (والاسم المحلّي يبقى) ② ما تحذف الدالّة المحلّية ولا تعدّل مواضع الاستدعاء ③ `gmt-reconcile.js`: عتبة العجز بالدولار (INV-D06d) تعتمد `cost_price` — **المقارنة نفسها ما تتغيّر** ④ `t_fields_migrate.js` (متصفّح + محاكاة): لكلّ ملفّ، على مجموعة منتجات وهمية فيها كلّ الحالات (cost_price رقم/نصّ/null/سالب/٠.٠٠٥/كسور طويلة/فاضي) قارن **خرج الدالّة الجديدة بخرج نسخة قديمة منسوخة حرفياً داخل الاختبار** (احفظ التعريف القديم كنصّ بالاختبار) ⇒ مساواة تامّة لكلّ حالة · وتأكيد إنّ `GMTFields` محمَّل بكلّ صفحة قبل أوّل استخدام (ترتيب `<script>`).
- ممنوع: تغيير أيّ رقم ظاهر · لمس ملفّات غير المذكورة · تغيير توقيع الدالّة المحلّية.
- القبول: `t_fields_migrate` ✔ (≥٢٠) · `t_sales_*` و`t_reconcile*` و`t_balance*` بلا تغيّر · `t_owner_patterns` ٧٨/٧٨ · `syntax.js`. · (اختبارات المتصفّح: كتابتها شرط تسليمك وتشغيلها عند الجلسة — لا تدّعي نجاحها)
- المزالق: سكربت `sales_log.html` الداخلي مضغوط بسلسلة نصّية ضخمة — عدّل بحذر (استبدال نصّي دقيق وسلّم الملفّ كاملاً) · ترتيب تحميل `gmt-fields.js` قبل الاستعمال (أضف وسم `<script>` بنفس نمط الصفحات الأخرى بـ`?v=`) · `gmt-balance.js` ممكن يستعمل دالّة تكلفة باسم تاني.

### SH-D01c
- العنوان: ترحيل `stock/total/branches` بالجرد ونقطة البيع لـ`GMTFields` (أغلفة بنفس الأسماء)
- كلام المالك: نفس SH-D01 (مكوّن حقول مشتركة)
- الملفّات: `inventory.html` · `pos.html` · `tests/harness/t_fields_stock.js` (جديد) · للقراءة: `gmt-fields.js` · `docs/studies/SH-D01.md` §⑦ SH-D01c
- الحجم: و · مراجعة: الجلسة A/B (مخزون/نقطة بيع) · يعتمد: SH-D01b (نفس المكوّن؛ لا تتعارضا بالملفّات)
- الخطوات: ① `getTotal` بالجرد ⇒ غلاف على `GMTFields.total` بنفس الاسم ② قوائم الفروع المكتوبة بإيد (ابحث `['homs','daraa','haleb'` ونحوها بـ`inventory.html` و`pos.html`) ⇒ `GMTFields.branches()` **بشرط** إنّ الناتج مطابق للقائمة الحالية بالترتيب والأسماء (إذا اختلف ⇒ لا تبدّل وسجّل «اختلاف» بالتقرير) ③ `t_fields_stock.js`: على بيانات mock (`H.seed()` + منتجات بأعمدة فروع متنوّعة: ٠ · سالب · نصّ · null) لقطة مجموع المخزون لكلّ منتج وللكلّ قبل/بعد (خزّن القديم كنصّ منسوخ) ⇒ مساواة.
- ممنوع: تغيير أيّ رقم مخزون ظاهر · `sw.js`/`gmt-core.js` · تغيير أعمدة الفروع أو ترتيبها.
- القبول: `t_fields_stock` ✔ · `t_inventory*` و`t_pos*` ALL PASS · `syntax.js`.
- المزالق: `inventory.html` ضخم (ابحث بالأسماء) · الفروع بـ`inv_columns` ديناميكية (`inventory.html:4233` تعريف الأعمدة) — `GMTFields.branches()` بتقرأ منها؛ تأكّد إنّها جاهزة وقت الاستدعاء (قبل `loadColumns`؟) وإلّا اترك القائمة اليدوية كاحتياط.

### SH-F07b
- العنوان: ترحيل `posAskSecret` وبوّابات كلمة السرّ لـ`GMTGuard.require({level:'danger',…})`
- كلام المالك: خطّة SH-F07 «GMTGuard قاعدة التأكيد الموحّدة» (دراسة `docs/studies/SH-F07.md` §①)
- الملفّات: `inventory.html` · `admin_pos.html` · `admin_store.html` · `guarantee_admin.html` · `passwords.html` · `tests/harness/t_guard_gates.js` (جديد) · للقراءة: `gmt-guard.js` (`require_({level,summary,title,scope,okText})` ⇒ `{ok,level,by?,reason?}` · `danger` ⇐ تأكيد بملخّص + كلمة السرّ عبر `GMTAuth.ask(scope)` والأدمن المسجَّل بلا كلمة سرّ) · `gmt-staff.js` · `gmt-auth.js`
- للقراءة: `weekly_report.html`
- الحجم: و · مراجعة: الجلسة A (**أمن** — مراجعة المالك قبل النشر)
- الوضع الحالي (مقيس): `posAskSecret(msg)` (`inventory.html:13018`) = `GMTAsk.prompt` بحقل كلمة سرّ؛ ٣ مواضع باستعمالها بالجرد · بوّابات `GMTAuth.check(...)`: `admin_pos.html:816` (scope `pos`) · `admin_store.html:1203` (`store`) · `guarantee_admin.html:170` (`warranty`) · `passwords.html:237` (`pos`). `weekly_report.html` بسكربت داخلي مضغوط (افحصه — إذا فيه بوّابة مشابهة أدخله وإلّا اذكر عدم الوجود).
- الخطوات: ① لكلّ موضع بدّل **منطق السؤال** بـ`await GMTGuard.require({level:'danger', scope:'<نفس scope>', summary:'<ملخّص أثر بالعربي: شو بينعمل>'})` وإذا `!r.ok` ⇒ نفس رسالة الخطأ الحالية حرفياً ② **أبقِ** `GMTAuth.check` الخادمي/أيّ تحقّق RLS أو Edge كما هو (هاد تغيير واجهة فقط) ③ `t_guard_gates.js` لكلّ صفحة: أدمن مسجَّل (`H.ADMIN_INIT`) يدخل بلا كلمة سرّ · موظّف (`H.STAFF_INIT`) يُرفض · كلمة غلط تُرفض · الإلغاء ⇒ لا تنفيذ.
- ممنوع: إضعاف أيّ فحص صلاحية · تغيير scope · تخزين كلمة سرّ · تفاصيل أمنية بتعليق.
- القبول: `t_guard_gates` ✔ (≥١٥) · اختبارات الصفحات الخمس بلا تغيّر · `t_owner_patterns` ٧٨/٧٨ · `syntax.js`.
- المزالق: الأدمن «المسجَّل» معرَّف بـ`GMTAuth` (accountAdmin) — لا تعرّف منطقاً جديداً · نصّ الملخّص لازم يوصف الأثر (الدستور) لا يكون عامّاً «متأكّد؟» · `await` داخل معالجات `onclick` الموجودة — لا تكسر الربط.

### SH-D05b
- منجز: ✅ ٢٠ ك١ — محوّل GMTUndoCore.attach (المخزن والتأكيد والتحذيرات بقيت بالأوردرات) · gmt-undo.js محمّل بـorders · t_undo_matrix ١٤ تأكيداً ✔ · t_orders_undo ٨ ✔ بلا تعديل توقّعاته · t_undo_core ✔
- العنوان: ترحيل `orders.html` لمكوّن التراجع الموحّد `GMTUndoCore` (محوّل يحافظ على السلوك الحالي)
- كلام المالك: خطّة SH-D05 «GMTUndo (٦ تنفيذات ⇒ ١) + Ctrl+Z/Y»
- الملفّات: `orders.html` · `tests/harness/t_undo_matrix.js` (جديد) · `tests/harness/t_orders_undo.js` · للقراءة: `gmt-undo.js` (`GMTUndoCore.register/undo/redo/list/panel/clear/bindKeys`) · `docs/studies/SH-D05.md`
- للقراءة: `inventory.html`
- الحجم: و · مراجعة: الجلسة A (تحصيل/مال)
- الوضع الحالي: `orders.html:1752` `window.GMTUndo = { undo: () => _ouApply('undo'), redo: …, panel … }` (تنفيذ محلّي) والأزرار `:279` ≈ بتنادي `GMTUndo.panel()`.
- الخطوات: ① **حافظ على `window.GMTUndo` بالاسم نفسه** (غلاف) واجعل تنفيذه يستدعي `GMTUndoCore` عبر `GMTUndoCore.register('orders', {label:'الأوردرات', undo:()=>_ouApply('undo'), redo:()=>_ouApply('redo'), risky:OU_RISKY…, summary})` ② أبقِ `OU_RISKY` و`_ouRecord` كما هي · مفاتيح `localStorage` الحالية ما تنحذف ③ `t_undo_matrix.js`: صفّ «orders» بمصفوفة (تراجع/إعادة/اختصار Ctrl+Z/Y/عملية خطرة) ④ `t_orders_undo.js` **بدون تعديل توقّعاته** لازم ينجح.
- ممنوع: تغيير ما يُكتب بالقاعدة · حذف مفاتيح localStorage · تغيير `GMTUndo.panel()` للأزرار.
- القبول: `t_orders_undo` ✔ دون تعديل توقّعاته · `t_undo_matrix` صفّ orders ✔ · `syntax.js` · `t_tool_charter`.
- المزالق: `inventory.html` كمان بيعرّف `GMTUndo` — **لا تلمسه** (خارج البند) ولا تخلّي `gmt-undo.js` يفرض اسم عامّ يتعارض · ترتيب تحميل `gmt-undo.js` قبل التسجيل (أضف `<script>` إذا ناقص).

### SH-D13b
- العنوان: استخراج ٣ نوافذ نادرة من `inventory.html` لملفّات `inv-*.js` تُحمَّل عند الفتح (تخفيف ١٧ ألف سطر)
- كلام المالك: خطّة SH-D13 «ميزانية أداء + تقسيم lazy لـinventory.html» (دراسة `docs/studies/SH-D13.md`)
- الملفّات: `inv-bulkimg.js` (جديد) · `inv-addcol.js` (جديد) · `inv-<ثالثة>.js` (جديد) · `inventory.html` · `gmt-lazylib.js` · `tests/harness/t_inv_lazy_modals.js` (جديد) · للقراءة: `inventory.html` (`openBulkImgModal` `:9946` ≈ · `openAddColumnModal` `:8311` ≈ · `openColumnsModal` `:8277` ≈) · `gmt-lazylib.js` (جدول `REG` وطريقة تسجيل `xlsx`) · `docs/studies/SH-D13.md`
- الحجم: و · مراجعة: الجلسة A (ملفّ كبير مشترك)
- الخطوات: ① **اختر النوافذ الثلاث** الأقلّ ارتباطاً بمتغيّرات الصفحة (افحص كلّ مرجع خارجي للدوالّ قبل النقل؛ المرشّحتان `openBulkImgModal` و`openAddColumnModal`؛ الثالثة اختارها بالقياس واذكر السبب بالتقرير) ② لكلّ نافذة: انقل دوالّها وCSS الخاصّ بها لـ`inv-*.js` وسجّله بـ`REG` بـ`gmt-lazylib.js` بنفس طريقة `xlsx` (`?v=` يتحدّث مع النشر) ③ اترك بالصفحة **stub بنفس الاسم العامّ** `function openBulkImgModal(...a){ return GMTLazyLib.need('inv-bulkimg').then(()=>window.__invBulkImg(...a)); }` — `onclick="openBulkImgModal()"` بالـHTML لازم يبقى شغّال ④ فشل الشبكة ⇒ `GMTAsk.alert` + إعادة محاولة ⑤ الاختبار: فتح كلّ نافذة ⇒ تظهر ومحتواها مطابق لقبل · الـstub لا يُنفَّذ مرّتين عند ضغطتين سريعتين · اعتراض فشل تحميل الملفّ ⇒ رسالة.
- ممنوع: تغيير سلوك/نصوص النوافذ · نقل دوالّ يستعملها الجدول الرئيسي · لمس `sw.js` (غير VERSION).
- القبول: `t_inv_lazy_modals` ✔ · `t_all_buttons` · `t_tool_charter` (`data-gmt-modal`) · `t_assets_versions` · inline JS ينقص ≥ ٤٠ ألف حرف (اطبع الأرقام قبل/بعد بالتقرير).
- المزالق: دوالّ داخلية بتتشارك متغيّرات الصفحة (`allProducts` وغيرها) — مرّرها وسيطاً أو اقرأها من `window` صراحةً (الصفحة بتعرّض `allProducts` على window) · `lazylib` ملفّات جديدة لازم تنضاف لقائمة `sw.js` precache؟ **لا تلمس sw.js** — اذكر بالتقرير «بدّها إضافة لـprecache (الجلسة)».
