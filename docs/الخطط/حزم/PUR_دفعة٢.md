# حزمة PUR (دفعة ٢) — بحث «شحناتي بأوروبا» الشامل — للتنفيذ الخارجي (Claude العادي / GPT)

> المصدر: PUR-R11a (س1534 · م-B1625 «طوّر البحث ليشمل جميع الحقول المهمة» — النصّ الكامل بـ`docs/الخطط/حسب_الأداة.md` «🔎 PUR-R11a — تفصيل») وطلب المالك seq 2045 «حزم جديدة … دفعة كاملة».
> **ليش بس ٣ بنود:** باقي بنود PUR المفتوحة إمّا مال/قاعدة/دفتر (F04 · F10 · F11 · F12 · F16 · F18 — ممنوعة على المنفّذ الخارجي) أو دراسة لسّا (F32 · F33 · D13 · D21 · D22 · F27 · D09) أو بحاجة ملفّات المالك (D04). هالبنود الثلاثة بحث/عرض فقط. **لا مال · لا كتابة قاعدة · لا DDL.**
> ممنوع بكلّ البنود: أرقام تتبّع/أسماء بائعين/هواتف حقيقية (استعمل وهميّة: `53338169402024` وأشباهها كما بـ`t_eu_parcels.js`) · لمس `sw.js` · `gmt-core.js` · `gmt-config.js` · رفع VERSION · تعديل `purchase.html` (البند كلّه بـ`gmt-euparcels.js`).
> واجهة موظّفين ⇐ لهجة شامية بسيطة.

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

**د) الوصول المُوسَّع (أمر المالك ٢٠ ك١):** عندك **قراءة** كاملة لـGitHub (`general-media-tech/system__V` · الفرع الحيّ `claude/tender-tesla-1x135d`) وللموقع الحيّ المنشور. **بدون أيّ تعديل:** لا push · لا PR · لا كتابة على الموقع ولا القاعدة. شغلك = ملفّات تسلّمها (zip + `REPORT.md` + `manifest.json`) أو تعليمات. إذا احتجت ملفّاً/معلومة/صورة مو عندك (رقم تتبّع تجريبي · صور إيصالات · قرار) **لا تحزر**: اكتب بـ`REPORT.md` قسم «📮 أسئلة للمالك» نصّ الطلب بالضبط (شو الملفّ · من وين · ليش) وكمّل باقي البنود. أيّ SQL بتكتبه = **ملفّ مسودّة** (`tools/sql/…`) يراجعه الدمج ويوافق عليه المالك قبل التنفيذ — لا ينفَّذ أبداً من جهتك. المستودع عامّ: لا أسرار ولا مفاتيح ولا تفاصيل ثغرات.

## ٣. الجدول والترتيب

| الرمز | الأداة | العنوان | الملفّات (تعديل) | الحجم |
|---|---|---|---|---|
| PUR-R11a1 | المشتريات | دالّة صافية `searchText` + توسيع `shown()` ليشمل ٨ حقول | `gmt-euparcels.js` · `tests/harness/t_eu_parcels.js` | ص |
| PUR-R11a2 | المشتريات | شارة «تطابق: …» على البطاقة (دالّة صافية `matchWhy`) | `gmt-euparcels.js` · `tests/harness/t_eu_parcels.js` | ص |
| PUR-R11a3 | المشتريات | اختبار متصفّح للبحث والشارة (موبايل + لابتوب) | `tests/harness/t_eu_search_ui.js` (جديد) | ص |

الترتيب: a1 ثمّ a2 ثمّ a3.

### PUR-R11a1
- العنوان: بحث شحناتي بأوروبا يشمل شركة الشحن · رقم الفاتورة · القطع المفكّكة · الحالة · المصدر
- كلام المالك: س1534 (م-B1625): «المرحلة الإضافية: المقارنة المرجعية وتطوير تجربة المستخدم الذكية في PUR-F24 … أريد … تجربة تجعل إدارة المشتريات الأوروبية أسرع وأوضح وأكثر ذكاءً» · والخطّة: بحث يشمل «جميع الحقول المهمة» (B1534)
- الملفّات: `gmt-euparcels.js` · `tests/harness/t_eu_parcels.js` · للقراءة: `docs/الخطط/حسب_الأداة.md` (PUR-R11a)
- الحجم: ص · للجلسة: لا
- الوضع الحالي: `shown()` (`gmt-euparcels.js:346-351` ≈) بيفلتر بـ`[s.title, s.tracking, s.seller, s.note]` فقط، وخانة البحث (`:394` ≈) نصّها «🔍 ابحث: القطعة · رقم التتبّع · البائع · ملاحظة». غير مبحوث: شركة الشحن (`s.carrier` ⇐ `CARRIERS` `:17` {hermes:'Hermes',dhl:'DHL',dpd:'DPD',gls:…,ups:…,post:'Deutsche Post',other:'غيرها'}) · رقم الفاتورة (`s.invoice_id` ⇐ الكرت بيعرض «🧾 » + `inv.inv_number` أو `'#'+inv.id` (`:248` و`:266`) حيث `inv = invById[String(s.invoice_id)]` — استعمل **نفس** القيمتين: `inv_number` و`#id` و`s.invoice_id` نفسه) · القطع المفكّكة (`parts(s)` `:166` ⇐ كلّ `p.name` و`p.pname`) · الحالة (`STATUS[s.status][0]` `:13` — نصّها العربي مع الإيموجي) · المصدر (`SOURCES[s.source]` `:18`).
- الخطوات:
  1. دالّة صافية `function searchText(s, invById)` (بجانب `parts` `:166`) ترجّع **سلسلة واحدة صغيرة الحروف** تجمع: `title · tracking · seller · note` (الموجودة) + اسم الشركة بالمفتاح والتسمية (`s.carrier` + `CARRIERS[s.carrier]`) + نصّ الفاتورة المربوطة (`invById[String(s.invoice_id)]` بالحقول الظاهرة على الكرت) + `parts(s).map(p => p.name + ' ' + p.pname)` + تسمية الحالة العربية بلا الإيموجي (`STATUS[s.status][0]` بعد إزالة الرموز غير الحرفية) + `SOURCES[s.source]`. كلّ حقل ممكن يكون null/undefined ⇒ `String(x||'')`.
  2. صدّرها: أضفها لـ`return {…}` الأخير (`:774` ≈: `g.GMTEuParcels = { … carrierOf: carrierOf, … }`) باسم `searchText`.
  3. غيّر `shown()` ليبني `byId` مرّة وحدة (نفس بناء `paintList` `:355`) ويستعمل `searchText(s, byId).indexOf(q) >= 0`. **لا تغيّر** سلوك الفلاتر (`st.f`) ولا الترتيب `byNewest`.
  4. غيّر نصّ الـplaceholder (`:394`) لـ«🔍 ابحث: القطعة · رقم التتبّع · البائع · الشركة · الفاتورة · الحالة · الملاحظة».
  5. بـ`t_eu_parcels.js` (القسم الصافي أعلى الملفّ) زيد ≥١٠ تأكيدات بأرقام وهمية: بحث `dpd` يلاقي طرداً `carrier:'dpd'` وحتى لو العنوان ما فيه DPD · بحث بقطعة من `parts` بتلاقي الطرد الأمّ · بحث «بالطريق» بيلاقي `status:'transit'` · بحث `kleinanzeigen` ⇐ المصدر · بحث برقم/اسم الفاتورة (أنشئ `invById` وهمي) · الأحرف الكبيرة/الصغيرة · `searchText({})` و`searchText(null,{})` ما بيرموا · الحقول القديمة (`title`/`tracking`/`seller`/`note`) لسّا بتلاقي.
- ممنوع: تغيير شكل الكرت · `purchase.html` · أيّ طلب شبكة جديد · تغيير `carrierOf`/`trackUrl`/`STATUS`/`CARRIERS` (فقط قراءتهم).
- القبول: `node tests/harness/t_eu_parcels.js` ⇐ ALL PASS (القديم + الجديد) · `node tests/harness/syntax.js` · `t_owner_patterns`.
- المزالق: الإيموجي بتسمية الحالة بيخرّب المطابقة («بالطريق» ما بتطابق «🚚 بالطريق» إلا بعد إزالته) · `invoice_id` رقم أو نصّ — حوّله `String` · `parts` ممكن تكون سلسلة JSON بملفّات قديمة — `arr()` الموجودة (`:166` بتستعملها) بتعالج.

### PUR-R11a2
- العنوان: شارة «تطابق: …» تظهر على الطرد اللي طلع بالبحث بغير العنوان
- كلام المالك: نفس س1534 (البحث الذكي «أوضح»)؛ الخطّة: «شارة «تطابق: …»»
- الملفّات: `gmt-euparcels.js` · `tests/harness/t_eu_parcels.js` · للقراءة: `gmt-euparcels.js` (`card()` ≈`:248-270` لموضع الشارات)
- الحجم: ص · للجلسة: لا · يعتمد: PUR-R11a1
- الوضع الحالي: لما الطرد يطلع بالنتائج بسبب حقل غير العنوان (مثلاً قطعة مفكّكة أو الشركة) الموظّف ما بيعرف ليش طلع.
- الخطوات:
  1. دالّة صافية `function matchWhy(s, q, invById)` ترجّع مصفوفة تسميات (فاضية إذا `q` فاضي أو المطابقة بالعنوان فقط): تفحص كلّ حقل **على حدة** (نفس حقول `searchText`) وترجّع للأوّل حتى ٣ تسميات من: `'الشركة'` · `'الفاتورة'` · `'قطعة مفكّكة: <اسم القطعة المطابقة مقصوص ٢٤ حرف>'` · `'الحالة'` · `'المصدر'` · `'التتبّع'` · `'البائع'` · `'الملاحظة'`. **العنوان لا يُذكر** (هو الظاهر أصلاً).
  2. صدّرها `matchWhy`.
  3. `card(s, byId, more)` ما بيعرف `q` — مرّر `st.q` عبر وسيط رابع اختياري `q` (`card(s, byId, more, q)`) (`paintList` `:355` بينادي `C(s)`؛ عدّل `C` ليمرّر `st.q`)، وإذا `matchWhy(...)` غير فاضية ⇒ ضيف سطر صغير تحت العنوان: `<div data-eu-why style="font-size:11px;color:#b45309;margin-top:2px">🔎 تطابق: ' + esc(list.join(' · ')) + '</div>'`. بلا بحث (`q` فاضي) ⇒ لا شارة ولا تغيير بالكرت.
  4. تأكيدات بـ`t_eu_parcels.js` (≥٨): كلّ تسمية من المذكورة · `q` فاضي ⇒ `[]` · مطابقة بالعنوان فقط ⇒ `[]` · أكتر من ٣ حقول ⇒ ٣ فقط · قطعة بنصّ فيه `<` ⇒ التسمية فيها النصّ كما هو (التهريب بـ`esc` بالعرض مو بالدالّة).
- ممنوع: تغيير بنية `card` الحاليّة أو ترتيب عناصرها · إيموجي غير 🔎 · تفعيل الشارة بلا بحث.
- القبول: `t_eu_parcels.js` ⇒ ALL PASS · `syntax.js`.
- المزالق: `card()` بتتنادى من أماكن تانية (`paintList` والتفاصيل) بوسيطين/ثلاثة — الوسيط الرابع **اختياري** · الـesc واجب (نصّ القطعة من المستخدم).

### PUR-R11a3
- العنوان: اختبار متصفّح — بحث الشحنات + الشارة على الموبايل واللابتوب
- كلام المالك: نفس س1534
- الملفّات: `tests/harness/t_eu_search_ui.js` (جديد) · للقراءة: `tests/harness/t_eu_parcels.js` (القسم المتصفّح — كيف بيفتح النافذة ويزرع `gmt_eu_parcels`) · `tests/harness/h.js`
- الحجم: ص · للجلسة: لا · يعتمد: PUR-R11a1 · a2
- الخطوات: اتبع أسلوب `t_eu_parcels.js` بالضبط لفتح «شحناتي بأوروبا» وزرع ٤ طرود وهمية بالمحاكاة: (١) `carrier:'dpd'` وعنوانها بلا كلمة DPD (٢) طرد بـ`parts:[{name:'بطارية LP-E6 وهميّة'}]` (٣) طرد `status:'arrived'` (٤) طرد `source:'ebay'`. لكلّ من ٣٩٠×٨٤٤ و١٣٦٦×٨٢٠: اكتب بخانة `[data-eu-q]` ⇒ `dpd` ⇒ بيظهر الطرد (١) فقط وفيه `[data-eu-why]` نصّه «الشركة» · «LP-E6» ⇒ الطرد (٢) وشارة «قطعة مفكّكة» · «ebay» ⇒ (٤) · مسح الخانة ⇒ كلّ الطرود ترجع وما في أيّ `[data-eu-why]` · `scrollWidth <= innerWidth` · لا أخطاء JS.
- ممنوع: تعديل أيّ ملفّ غير الاختبار · أرقام حقيقية.
- القبول: ≥١٤ تأكيد ⇒ ALL PASS (ما بتقدر تشغّله — اكتبه بالأسلوب وبالتقرير «كتبته — ما فحصته») · `t_eu_parcels.js` بلا تغيّر.
- المزالق: التمرير بعد `paintList` بيكون متزامن — لكن انتظر ٣٠٠ms بعد الكتابة · النافذة بتنفتح بزرّ — شوف كيف `t_eu_parcels.js` بيفتحها (`GMTEuParcels.open({...})` بـ`pg.evaluate`) ولا تخترع طريقة.
