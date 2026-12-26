# حزمة STO (دفعة ٣) — بنود المتجر اللي كانت «بانتظار دراسة الجلسات» وصارت مدروسة ومحزومة — (Claude العادي / GPT)

> أمر المالك (٢٠ ك١): «ما بدي شي ينتظر دراسة الجلسات — ادرسه انت هلّق وشغّله». **اتدرست هلّق** (دراسات `STO-D01` · `STO-D03` · `STO-F31` · `STO-F04` + قياس حيّ للتعاريف الفعلية بالقاعدة الرئيسية). التعاريف الحيّة محفوظة بـ`tools/sql/_live_snapshot/mk_functions_20261220.sql` **(مرجع للقراءة — لا تُنفَّذ)**.
> **نموذج الشغل بالبنود اللي فيها SQL:** المنفّذ بيكتب **مسوّدة SQL** بملفّ جديد بـ`tools/sql/` (مو بيعدّل القاعدة ولا بيعدّل اللقطة). الجلسة بتراجعها وبتجرّبها بمعاملة ملغاة (rollback) وبتنفّذها بعد موافقة المالك. **المسوّدة لازم:** idempotent (`create … if not exists` · `create or replace`) · `SECURITY DEFINER` + `set search_path = public` للدوالّ · RLS مفعّل بلا سياسات عامّة للجداول الجديدة · بلا `DROP`/`DELETE`/`TRUNCATE`.
> **أسئلة المالك (اسألها بمحادثتك قبل البند؛ التوصية افتراضية إذا ما جاوب):** D01: «إشعار التوفّر والسعر للزبون بالإشعار فقط (توصية) أم نقبل واتساب كمان؟» — D03: «إشعار وصول البضاعة لكلّ المشتريات (توصية: نعم) · ساعات هدوء ٢٣:٠٠–٠٨:٠٠ دمشق (توصية: نعم) · أسماء المنتجات حتى ٣ بالنصّ (توصية: نعم)».
> **ما انحزم هون:** بطاقة الهدية والحجز المسبق (مال — قرار المالك أوّلاً · STO-D01b/c) · F31 الواجهة الأمنية/الخلفية (جلسة B) · D15 (بعد F31) · D09 (نقل الدومين — المالك).
> ممنوع بكلّ البنود: `sw.js` · `gmt-core.js` · `gmt-config.js` · رفع VERSION · تنفيذ SQL · أرقام هواتف/أسماء حقيقية · تفاصيل أمنية (أطوال رموز · مهل · عدد محاولات) بأيّ ملفّ.
> صفحات الزبائن (`store.html` وما يظهر للزبون): فصحى بلا إيموجي · لوحة الإدارة: شامي.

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

| الرمز | الأداة | العنوان | الملفّات (جديد/تعديل) | الحجم |
|---|---|---|---|---|
| STO-D03a | المتجر | إشعار وصول البضاعة لكلّ أنواع الفواتير + ساعات هدوء + أسماء المنتجات — **مسوّدة SQL** | `tools/sql/sto_d03_arrival_all_types.sql` · `tests/harness/t_sto_d03_sql.js` | و |
| STO-D01d | المتجر | «أعلمني لمّا يتوفّر / راقب السعر» — جدول + RPC + دالّة المطابقة — **مسوّدة SQL** | `tools/sql/sto_d01a_watch.sql` · `tests/harness/t_sto_d01a_sql.js` | و |
| STO-D01e | المتجر | أزرار «أعلمني / راقب السعر» بصفحة المنتج + وحدة عميل | `gmt-store-watch.js` (جديد) · `store.html` · `tests/harness/t_store_watch_ui.js` (جديد) | و |
| STO-F31e | المتجر | واجهة «تحقّق من رقمك» **خلف علم مطفأ** (لا خلفية — الجلسة B توصلها) | `gmt-store-verify.js` (جديد) · `gmt-store-onboard.js` · `tests/harness/t_store_verify_ui.js` (جديد) | و |
| STO-F04a | المتجر | سجلّ تعديل إعدادات المتجر والكوبونات (`GMTAudit.log` + زرّ `GMTLogPanel`) | `admin_store.html` (+ صفحات الكوبونات بعد الاستكشاف) · `tests/harness/t_store_audit_log.js` (جديد) | و |

الترتيب: D03a · D01a-sql ثمّ D01a-ui (عقد الـRPC بأسفل D01a-sql) · F31a-ui مستقلّ · F04a مستقلّ.

### STO-D03a
- العنوان: إشعار «وصلت البضاعة» لكلّ أنواع الفواتير (حتى الفورية) + ساعات هدوء + أسماء حتى ٣ منتجات — مسوّدة SQL
- كلام المالك: B1301 «عروض دوريه واشعارات دوريه … تذكيرات» (دراسة `docs/studies/STO-D03.md` §①)
- الملفّات: `tools/sql/sto_d03_arrival_all_types.sql` (جديد) · `tests/harness/t_sto_d03_sql.js` (جديد) · للقراءة: `tools/sql/_live_snapshot/mk_functions_20261220.sql` · `docs/studies/STO-D03.md` §② · `tools/notify/marketing/index.ts` · `purchase.html` (ابحث `items_snapshot` لتفهم بنية العناصر: اسم · كمّية · `product_id`)
- الحجم: و · للجلسة: لا (التنفيذ بعد موافقة المالك فقط)
- الوضع الحالي (مقيس حيّاً ١٩–٢٠ ك١): `gmt_mk_reminders()` (مجدولة كلّ ساعة د٣) فرع «وصلت شحنة جديدة» شرطه `inv_type in ('china','germany')` فقط ⇒ **فواتير `instant` (٥٧ واصلة · الأكثر نشاطاً) ما بتحرّك إشعاراً أبداً** و`gmt_mk_auto_log` ما فيه ولا سجلّ `arrival`. النصّ ثابت بلا أسماء. ما في ساعات هدوء.
- الخطوات:
  1. انسخ من اللقطة `create or replace function public.gmt_mk_reminders()` **كاملة حرفياً** لملفّك الجديد ثمّ عدّل **فرع الوصول فقط** (الحلقة الثانية `for r in select id, inv_number from import_log …`).
  2. الشرط الجديد: `inv_type` أيّ نوع شحن/استيراد (حدّد القائمة من `import_log.inv_type` بـ`purchase.html` — لا تدخل أنواع التسوية/الأوّل المدّة إن وُجدت؛ اذكر القائمة النهائية بالتقرير) · `arrived_at > now() - interval '2 days'` · `status ~* 'arriv|واصل'` · لم يُسجَّل بـ`gmt_mk_auto_log` · **وخارج ساعات الهدوء**: `extract(hour from now() at time zone 'Asia/Damascus') not in (23,0,1,2,3,4,5,6,7)` (الحلقة بتنتظر الساعة التالية لأنّ التسجيل بـ`auto_log` بيصير وقت الإرسال فقط).
  3. النصّ: إذا `items_snapshot` فيه أسماء: `'وصل: ' || اسم١ || ' · ' || اسم٢ || ' · ' || اسم٣ || (إذا أكتر: ' وغيرها')` (٣ كحدّ أقصى، كلّ اسم مقصوص ٣٠ حرف، بلا تكرار) وإلّا النصّ العامّ الحالي. **تحمّل `items_snapshot` null/فاضي/بنية غير متوقّعة بلا استثناء** (`begin … exception when others then` حول بناء الأسماء فقط).
  4. الهدف: نفس المواضيع الحالية `array['restock','new_products']`.
  5. **باقي الدالّة بايت-ببايت مطابق للّقطة.** اختبار `t_sto_d03_sql.js` (Node نقيّ): يقرأ اللقطة وملفّك ويقتطع الفرع المعدَّل بالتعبيرات النمطية ويثبت أنّ **باقي النصّ مطابق** (بعد حذف فرع الوصول من الاثنين) · أنّ الملفّ فيه `create or replace function public.gmt_mk_reminders()` و`security definer` و`search_path` · لا `drop`/`delete`/`truncate` · الساعات الهدوء مذكورة بالشرط · اسم المنتجات مقصوص ٣ · `exception when others` موجود حول الأسماء · ٢٠ تأكيداً على الأقلّ.
  6. بالتقرير: جدول «قبل/بعد» لأنواع الفواتير المشمولة + ملاحظة أنّ المسوّدة ما اتجرّبت على قاعدة (الجلسة بتجرّبها بمعاملة ملغاة).
- ممنوع: تنفيذ SQL · تغيير أيّ فرع تاني بالدالّة · تغيير `gmt_mk_camp` · لمس `tools/notify/marketing/index.ts`.
- القبول: الاختبار ✔ · `syntax.js` · مراجعة الجلسة بمعاملة ملغاة.
- المزالق: التوقيت ساعة الإرسال الفعلية بتحدّدها دورة `gmt_mk_kick` (كلّ دقيقة) — مو بهالدالّة · قاعدة الـ٢٠ ساعة لحملات `auto_` (`marketing/index.ts:51`) بتخفّف التكرار · `status ~* 'arriv|واصل'` موجودة فلا تغيّرها.

### STO-D01d
- العنوان: «أعلمني لمّا يتوفّر / راقب السعر» — جدول اشتراك لكلّ منتج + RPC + دالّة مطابقة (مسوّدة SQL)
- كلام المالك: A684–685 «إشعار التوفّر · راقب السعر · الحجز المسبق · بطاقات الهدايا» (دراسة `docs/studies/STO-D01.md` §①). **هالبند = إشعار التوفّر + مراقبة السعر فقط.**
- الملفّات: `tools/sql/sto_d01a_watch.sql` (جديد) · `tests/harness/t_sto_d01a_sql.js` (جديد) · للقراءة: `tools/sql/_live_snapshot/mk_functions_20261220.sql` · `tools/sql/B1301_store_register_reminders.sql` (نمط الحملات الشخصية بـ`target_keys`) · `tools/notify/marketing/index.ts` (كيف بيُطابَق `phone_key` بأجهزة الزبون — **اقرأه لتعرف شو المفتاح الفعلي**) · `docs/studies/STO-D01.md` §②–⑤
- للقراءة: `inventory.html` · `store.html`
- الحجم: و · للجلسة: لا (التنفيذ بعد موافقة المالك)
- الوضع الحالي: الاشتراك عامّ بمواضيع (`restock/discounts…`) · «وصلت بضاعة» حملة وحدة · `gmt_mk_price_event` بيسجّل `price_drop` لكلّ المنتجات وبيطلع منها «ملخّص ٦ المسا» للكلّ. مفتاح الشخص بحملات `target_keys` = `md5('gmt-welcome|' || آخر ٩ أرقام الهاتف)` (انظر `gmt_welcome_claim`).
- الخطوات:
  1. جدول `gmt_store_watch(id bigserial pk, phone_key text not null, product_id text not null, kind text not null check (kind in ('avail','price')), target numeric null, created_at timestamptz default now(), notified_at timestamptz null, unique (phone_key, product_id, kind))` + `alter table … enable row level security` **بلا أيّ policy**.
  2. RPC للمتجر (anon): `gmt_watch_set(p_phone text, p_product_id text, p_kind text, p_target numeric default null) returns jsonb` — يطبّع الهاتف كما بـ`gmt_welcome_claim` (`right(regexp_replace(p_phone,'\D','','g'),9)` ثمّ `length>=8` وإلّا `{ok:false, why:'phone'}`) ويحسب `phone_key`؛ يتحقّق `p_kind` و`p_target` (سعر: رقم > 0 مطلوب، توفّر: يُهمَل)؛ **حدّ ٢٠ اشتراك فعّال لكلّ phone_key** (`{ok:false, why:'limit'}`)؛ يعمل upsert (تحديث الهدف وتصفير `notified_at`)؛ يرجّع `{ok:true}`. و`gmt_watch_clear(p_phone, p_product_id, p_kind)` (حذف **صفّ الاشتراك نفسه** — هذا مسموح لأنّه الإلغاء الشرعي للزبون؛ إذا تحفّظت اجعله `update set cancelled_at` بعمود إضافي بدل DELETE واذكر السبب). `grant execute … to anon, authenticated`؛ `revoke all on table … from anon, authenticated`.
  3. دالّة `gmt_mk_watch_tick() returns jsonb` (security definer): (أ) **توفّر:** اشتراكات `avail` بلا `notified_at` ومنتجها صار مخزونه > ٠ — مخزون المنتج من جدول `products` (اقرأ بنية أعمدة الفروع من `inventory.html:4233` أو `store.html` لتحدّد «متوفّر» بنفس منطق المتجر؛ اكتب المنطق بدالّة مساعدة `gmt_watch_in_stock(product_id)` واذكر افتراضك بالتقرير) ⇒ `perform gmt_mk_camp('وصل: ' || اسم المنتج, 'المنتج اللي طلبت إعلامك فيه صار متوفّراً.', 'store.html#product=' || product_id, '{}', array[phone_key], 'auto_watch')` ثمّ `notified_at = now()` (إشعار واحد لكلّ اشتراك) (ب) **سعر:** اشتراكات `price` بلا `notified_at` والسعر الحالي ≤ `target` ⇒ نفس الإرسال بنصّ «نزل سعر X إلى Y$ — تحت سعرك المطلوب» ثمّ `notified_at` · لا ترسل بساعات الهدوء (٢٣–٠٨ دمشق) · حدّ ٥٠ إشعار بالدورة. تحمّل أيّ منتج محذوف بلا استثناء.
  4. التشغيل: **لا تعدّل `gmt_mk_reminders`** — اقترح بتعليق أعلى الملفّ سطر جدولة منفصل (`cron.schedule('gmt_mk_watch_tick', '7 * * * *', 'select gmt_mk_watch_tick()')`) **كتعليق فقط** (الجلسة بتفعّله).
  5. `t_sto_d01a_sql.js` (Node نقيّ، ≥٢٥ تأكيداً): وجود الجدول وقيد الفريد والـRLS بلا policy · كلّ دالّة `security definer` و`set search_path` · الحدّ ٢٠ مذكور · لا `drop table`/`truncate` · `revoke` على الجدول · كلّ الـRPC فيها `grant execute` · ساعات الهدوء · `target_keys` يُمرَّر `array[phone_key]` · **عقد الواجهة (يعتمد عليه D01a-ui):** أسماء الدوالّ ووسائطها كما بالخطوة ٢ بالضبط.
- ممنوع: تنفيذ SQL · لمس `gmt_mk_reminders` · `drop`/`truncate` · تخزين هاتف بنصّ صريح (فقط `phone_key` المشتقّ) · تفاصيل أمنية بالتعليقات.
- القبول: الاختبار ✔ · `syntax.js` · مراجعة الجلسة بمعاملة ملغاة + اختبار RPC.
- المزالق: `p_product_id` نصّ (معرّفات المتجر نصّية `p123`) · الاشتراك مرتبط بالمنتج مو الخيار · لا تخزّن الهاتف الخام · الحماية من الإساءة (إغراق اشتراكات برقم غيرك) = حدّ ٢٠ + الإشعار الواحد؛ سجّل بالتقرير «خطر: الهاتف غير متحقَّق لحدّ ما F31 يخلّص».

### STO-D01e
- العنوان: أزرار «أعلمني لمّا يتوفّر» و«راقب السعر» بصفحة المنتج + وحدة `GMTStoreWatch`
- كلام المالك: نفس D01 (A684–685)
- الملفّات: `gmt-store-watch.js` (جديد) · `store.html` · `tests/harness/t_store_watch_ui.js` (جديد) · للقراءة: `gmt-store-onboard.js` (التسجيل المحلّي `gmt_store_reg` اسم+رقم+مدينة · `sub_set` ≈`:81`) · `tools/sql/sto_d01a_watch.sql` (عقد الـRPC — بعد D01a-sql) · `tests/harness/t_store_onboard.js` (نمط)
- الحجم: و · للجلسة: لا · يعتمد: STO-D01d (للعقد فقط — اشتغل بالـmock)
- الوضع الحالي: بصفحة المنتج النافد بيظهر «متوفّر بتاريخ …» (من `p.incoming.eta`) بلا أيّ زرّ. ما في تخزين اشتراك لكلّ منتج.
- الخطوات:
  1. `gmt-store-watch.js` (IIFE بنمط باقي الوحدات): `GMTStoreWatch.set(productId, kind, target)` و`clear(productId, kind)` و`has(productId, kind)` (حالة محلّية بـ`localStorage['gmt_store_watch']` مغلَّفة بـtry) · النداء: `POST {GMT_DB.MAIN.url}/rest/v1/rpc/gmt_watch_set` بجسم `{p_phone, p_product_id, p_kind, p_target}` بمفتاح القراءة العامّ (نفس ترويسات باقي المتجر) · الهاتف من `gmt_store_reg` المحلّي؛ إذا غير مسجَّل ⇒ اطلب منه التسجيل بنفس مسار الـonboard (لا تخترع نموذجاً جديداً — استعمل `GMTStoreOnboard` المصدَّر؛ اقرأ ما يصدّر).
  2. `store.html`: بنافذة المنتج (`openProductModal`) للمنتج **غير المتوفّر**: زرّ «أعلمني عند توفّره» (مفتاح تبديل: «سنعلمك عند توفّره» + «إلغاء») · لكلّ منتج متوفّر: زرّ «راقب السعر» ⇒ نافذة صغيرة (`GMTModal`) فيها حقل «السعر المطلوب $» (افتراضي = السعر الحالي − ١٠٪ مقرَّباً) وزرّ «احفظ». فصحى بلا إيموجي (صفحة زبائن). نقاط لمس ≥٤٤px.
  3. رسائل: نجاح «تم تسجيل طلبك — سنرسل لك إشعاراً» · فشل `why:'limit'` «بلغت الحدّ الأقصى لعدد التنبيهات (٢٠)» · `why:'phone'` «تحقّق من رقم هاتفك» · شبكة «تعذّر الحفظ، حاول لاحقاً». لا alert/confirm الأصلية (استعمل `showToast` + `GMTAsk`).
  4. لا يظهر الزرّان إذا الإشعارات غير مفعّلة؟ **لا** — الاشتراك مفتاحه الهاتف؛ لكن اعرض سطراً تحت الزرّ «لتصلك التنبيهات فعّل الإشعارات» إذا `Notification.permission !== 'granted'` (يفتح مسار التفعيل الموجود).
  5. الاختبار (متصفّح + محاكاة؛ اعترض `/rpc/gmt_watch_set` بـ`pg.route` وارجع `{ok:true}`): منتج نافد ⇒ زرّ «أعلمني» ظاهر وبالضغط طلب بالجسم الصحيح (`p_kind:'avail'`، رقم هاتف وهمي مسجَّل بـ`gmt_store_reg`) · منتج متوفّر ⇒ «راقب السعر» ونافذة الهدف بقيمة افتراضية صحيحة · `why:'limit'` ⇒ الرسالة · بلا تسجيل ⇒ يفتح مسار التسجيل ولا يرسل طلباً · إلغاء ⇒ `clear` · لا أخطاء JS · ٣٩٠ و١٣٦٦ بلا تمرير أفقي · `t_store_*` الموجودة بلا تغيّر.
- ممنوع: تعديل `gmt-store-onboard.js` (قراءة فقط) · تخزين الهاتف خارج `gmt_store_reg` · إيموجي · كتابة قاعدة بغير الـRPC.
- القبول: الاختبار ✔ (≥١٥) · `syntax.js` · `t_tool_charter` (النافذة الجديدة `data-gmt-modal`). · (اختبارات المتصفّح: كتابتها شرط تسليمك وتشغيلها عند الجلسة — لا تدّعي نجاحها)
- المزالق: `store.html` ضخم ومتغيّر — ابحث بالأسماء · نافذة المنتج بتنبني بعد حدث — انتظر العنصر · الخيارات (`options`): الاشتراك على المنتج الأمّ · لا تضيف طلب شبكة عند فتح الصفحة (فقط بالضغط).

### STO-F31e
- العنوان: واجهة «تحقّق من رقمك» خلف علم مطفأ — الخلفية والأمن للجلسة B
- كلام المالك: A1352 «ايضا الحساب. لازم ينعمل نظامي. وتحقق والى اخره · مبدأيا كود تلغرام. لانه مجاني» · A1354 «ايه تمام بس اعمل لنا بوت معناها للناس للتبليغ بالكودات وهيك»
- الملفّات: `gmt-store-verify.js` (جديد) · `gmt-store-onboard.js` · `tests/harness/t_store_verify_ui.js` (جديد) · للقراءة: `docs/studies/STO-F31.md` · `gmt-store-account.js` (`:22-23` هويّة الجهاز) · `tests/harness/t_store_onboard.js`
- الحجم: و
- الوضع الحالي: (٢٦ ك١) قسم الخادم خلص عند الجلسة A ومطفي. الناقل الحقيقي بتوصله الجلسة بعد التسليم، وإنت بتشتغل على ناقل وهمي بالاختبار.
- للجلسة: لا
- **قاعدة أمنية:** المستودع عامّ — **ما بتنكتب أيّ تفاصيل حماية** (أطوال رموز · مهل · محاولات · أسماء جداول/دوالّ أمنية). الواجهة بتتكلّم مع «ناقل» مجرّد (`transport`) وكلّ القيم الأمنية بتجي منه.
- الخطوات:
  1. `gmt-store-verify.js`: `GMTStoreVerify = { enabled(), start(phone), confirm(phone, code), state() }` · `enabled()` = `window.GMT_STORE_VERIFY === true` (**العلم افتراضياً غير معرَّف ⇒ مطفأ ⇒ المتجر يعمل كما اليوم حرفياً**) · الناقل: `GMTStoreVerify.transport = { start(phone) → Promise<{ok, why?, token, hint}>, confirm(phone, code, token) → Promise<{ok, why?}> }` · `hint` = رابط البوت اللي بينفتح للزبون · `token` بينحفظ **بالذاكرة بس** (لا localStorage ولا console) وبينبعت نفسه مع `confirm` — **ما في تنفيذ افتراضي** (يرمي «غير مهيّأ») والجلسة B بتوصله لاحقاً.
  2. `gmt-store-onboard.js`: **فقط إذا `GMTStoreVerify.enabled()`**: بعد خطوة الاسم والرقم أضف شاشة «تحقّق من رقمك عبر تيليغرام» (زرّ «أرسل الرمز» ⇒ `transport.start` ثمّ حقل «ادخل الرمز» ⇒ `transport.confirm`) · رسائل أخطاء عامّة (`why` ⇒ نصّ من جدول داخلي: `phone` «تحقّق من رقم الهاتف» · `wait` «انتظر قليلاً ثمّ أعد المحاولة» · `code` «الرمز غير صحيح» · غيره «تعذّر التحقّق، حاول لاحقاً») · ما بتعرض ولا بتسجّل أيّ مهلة/عدّاد · نجاح ⇒ `localStorage['gmt_store_verified']='1'` + شارة «تم التحقّق» بـ«حسابي» (ابحث مكان عرض الاسم بـ`gmt-store-account.js` — **قراءة فقط**: اعرض الشارة من `onboard` أو من `GMTStoreVerify` بلا تعديل الحساب) · علم مطفأ ⇒ صفر فرق بالسلوك.
  3. شارة تذكير للحسابات القديمة «تحقّق من رقمك» (مرحلة c بالدراسة) — **فقط عند `enabled()`** وبنصّ لطيف مرّة كلّ ١٤ يوماً (مخزَّن محلّياً).
  4. الاختبار: العلم مطفأ ⇒ كلّ اختبارات `t_store_onboard*` ونتائجها بالضبط كما قبل (شغّلها) + لا أثر للوحدة بالـDOM · العلم مشغّل + ناقل وهمي بالاختبار (`pg.evaluate` يعيّن `GMTStoreVerify.transport`): مسار نجاح · `code` خطأ · `wait` · شبكة فاشلة · زرّ الرجوع/Esc يغلق الشاشة · لا alert/confirm · لا تسريب هاتف بالـconsole.
  5. بعد `start` الناجح: زرّ واضح «افتح تيليغرام لاستلام الرمز» بيفتح `hint` بـ`target="_blank" rel="noopener"` (بس إذا بيبلّش بـ`https://t.me/`، وإلّا اعتبره فشل)، وتحته خانة الرمز. رجع الزبون للصفحة ⇒ الخانة والرقم لسّا محلّهم.
  6. قيم `why` الممكنة: `phone` · `wait` · `code` · `net` · `not_configured`. `net` ⇒ «تعذّر الاتصال، تحقّق من الإنترنت ثمّ أعد المحاولة» · `not_configured` ⇒ خبّي شاشة التحقّق كلّها وكمّل التسجيل متل اليوم.
- ممنوع: أيّ نداء شبكة حقيقي أو endpoint · أرقام/أطوال/مهل أمنية · تعديل `gmt-store-account.js` · تفعيل العلم افتراضياً · تخزين الرمز.
- القبول: الاختبار ✔ (≥١٥) · `t_store_onboard*` بلا تغيّر · `syntax.js` · `t_tool_charter`.
- المزالق: الوحدة لازم ما تغيّر شي لمّا العلم مطفأ (حتى ما تدخل بمسار تسجيل الزبائن الحالي) · الرقم قبل التحقّق = غير موثوق: لا تستعمله كهويّة بأيّ مكان جديد · نصوص عربية فصحى بلا إيموجي.

### STO-F04a
- العنوان: سجلّ «مَن/متى/ماذا» لتعديل إعدادات المتجر والكوبونات + زرّ «📜 سجلّ»
- كلام المالك: خطّة STO-F04 «سجلّ تعديل إعدادات المتجر وكوبوناته» (الخطّ١ §٨ج)
- الملفّات: `admin_store.html` · ثمّ صفحات كتابة الكوبونات/إعدادات المتجر **بعد الاستكشاف** (الخطوة ١: `زبائن_المتجر.html` · `العروض_والتسعير.html` · `admin_pos.html` · `system_tools.html`) · `tests/harness/t_store_audit_log.js` (جديد) · للقراءة: `gmt-logpanel.js` (`GMTLogPanel.open({entity,title})` · `GMTLogPanel.button(opts)` — أدمن فقط) · `gmt-staff.js` (تعريف `GMTAudit.log` وحقوله)
- الحجم: و · للجلسة: لا · (SH-F10b اللوحة موجودة؛ `GMTDevice` غير موجودة — **لا تعتمد عليها**)
- الوضع الحالي: `admin_store.html` فيه `GMTAudit.log` بموضعين بس (`:2110 · :2119` تسعير .99) · الكتابات على الإعدادات والكوبونات بلا تسجيل.
- الخطوات:
  1. **استكشاف أوّلاً** (وثّقه بـREPORT): `grep -n "gmt_coupons\|gmt_settings\|store_settings" ` بالصفحات الأربع ⇒ جدول (ملفّ:سطر · الجدول/المفتاح · نوع الكتابة POST/PATCH/DELETE · دالّة الحفظ). اشمل فقط إعدادات **المتجر** (مفاتيح `store_`/`welcome_`/`mk_`/`public_site_base` … اللي بتخصّ المتجر والتسويق) والكوبونات؛ **لا تلمس** إعدادات الصندوق/الأوردرات/الأسعار.
  2. لكلّ دالّة حفظ بالجدول: بعد نجاح الكتابة (الرجوع الفعلي) `GMTAudit.log({action:'update'|'create'|'delete', entity:'store_settings'|'store_coupon', entityId, entityName, field, oldValue, newValue, reason})` — **كتلة `try` بلا كسر الحفظ** · قيم المفاتيح/الأكواد نصّاً مختصراً (≤١٦٠) وبلا أسرار/هواتف (اللوحة بتقنّع لكن لا تعتمد عليها).
  3. بكلّ صفحة معنية ضيف `GMTLogPanel.button({entity:'store_settings', title:'سجلّ إعدادات المتجر'})` و`({entity:'store_coupon', title:'سجلّ الكوبونات'})` بجانب عنوان القسم (يرجّع null لغير الأدمن — تعامل مع null).
  4. الاختبار `t_store_audit_log.js` (متصفّح + محاكاة): لكلّ دالّة حفظ بالجدول: نفّذها وراقب `reqs` ⇒ فيه طلب POST لـ`gmt_audit` بـ`entity` الصحيح بعد طلب الكتابة وحقل `new_value` · فشل الكتابة (٥٠٠) ⇒ لا سطر سجلّ · زرّ «📜 سجلّ» ظاهر للأدمن وغائب للموظّف (`H.STAFF_INIT`) · نقر الزرّ يفتح لوحة فيها آخر ٥٠ (ازرع صفوف `gmt_audit`) · لا أخطاء JS.
- ممنوع: تغيير منطق الحفظ/القيم · تسجيل أسرار · إضافة جدول/عمود · `GMTDevice`.
- القبول: الاختبار ✔ (≥١٢) · اختبارات الصفحات الأربع الموجودة بلا تغيّر · `syntax.js` · `t_tool_charter`. · (اختبارات المتصفّح: كتابتها شرط تسليمك وتشغيلها عند الجلسة — لا تدّعي نجاحها)
- المزالق: بعض الحفظ بـ`navigator.sendBeacon`/debounce — سجّل عند الإرسال الفعلي مرّة لا مرّتين · الكوبونات بصفحات متعدّدة — لا تسجّل مرّتين لنفس العملية (إذا صفحة بتنادي دالّة مشتركة سجّل بالمشتركة) · اللوحة `limit 50` ثابتة.
