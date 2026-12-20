# حزمة ORD (دفعة ٤) — بنود كانت «للجلسة/بانتظار المالك» وصارت للمنفّذ الخارجي — (Claude العادي / GPT)

> أمر المالك (٢٠ ك١): «ما بدي شي ينتظر الجلسات — خلّص كلّ شي ممكن يشتغله كلود العادي فوراً». **القاعدة الجديدة:** المنفّذ بيسأل المالك مباشرةً بمحادثته (أسئلة قصيرة بأوّل الشغل) ما بيستنى الجلسة؛ والكتابة على `gmt_settings` بتتم **وقت التشغيل** من واجهة الأدمن بنفس نمط `openOrdersSettings` الموجود (ما فيها SQL ولا DDL) — يعني كتابة قاعدة بس بضغطة المالك، مو من المنفّذ.
> **ما انحزم هون وليش:** D09d/D09e (ختم السنة وتسوية الحوالات = مال + يعتمد BAL-B3) · D07 (يحتاج API سات/جلسة كروم) · D04 (المالك أجّله) · D11b (بصمات الصور تحتاج متصفّح + صور المالك — الجلسة بتشغّل سكربت جاهز؛ التذكرة D11b-script بالأسفل بتجهّز السكربت).
> **لا مال · لا DDL.** ممنوع: لمس `sw.js` · `gmt-core.js` · `gmt-config.js` · رفع VERSION · أرقام هواتف/أسماء حقيقية **بالمستودع** (الأرقام بتنكتب بقاعدة البيانات من واجهة الأدمن فقط).
> الواجهة (موظّفين) ⇒ لهجة شامية · أيقونات `GMTIcon` · نوافذ `data-gmt-modal` · `GMTAsk` بدل alert/confirm.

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
| ORD-F45e | الأوردرات | أرقام واتساب فروعنا ⇒ «بلّغ الفرع المستلم» يفتح محادثة الفرع مباشرة | `gmt-inbound.js` · `orders.html` · `tests/harness/t_ord_f45e_branch_wa.js` (جديد) | و |
| ORD-F04e | الأوردرات | زرّ رابع «💬 راسل الفرع المُرسِل» بمراجعة شحنات المفتي — **بشرط جواب المالك** | `gmt-mufti-review.js` · `tests/harness/t_mufti_review.js` | ص |
| ORD-F07c-a | الأوردرات | «ملفّ الشركة» قابل للتعديل: إضافة شركة جديدة وتبديل «تحويل» من ⚙️ الأدمن | `gmt-carrier-profile.js` · `orders.html` · `tests/harness/t_company_profile_overlay.js` (جديد) · `tests/harness/t_company_profile.js` | و |
| ORD-D11b-script | الأوردرات | سكربت المتصفّح لاستخراج بصمات الإيصالات (يشغّله المالك/الجلسة) | `tools/receipt_shape_extract.html` (جديد) · `tests/harness/t_receipt_shape_tool.js` (جديد) | ص |

الترتيب: مستقلّة. **أسئلة المالك (اسألها بمحادثتك قبل البند):** F45e: «أرقام واتساب فروعنا أدخلها بنفسك بالنموذج؟» (ما بدّك منه أرقام بالمحادثة) · F04e: «بمراجعة شحنات المفتي نضيف رابع «راسل الفرع المُرسِل»؟ (توصية الدراسة: لا — قرارك seq 150/151 حدّد ٣ أزرار)» ⇐ **إذا جاوب «لا» أو ما جاوب: لا تنفّذ F04e وسجّله بالتقرير «ملغى بقرار المالك».**

### ORD-F45e
- العنوان: أرقام واتساب فروعنا — «📣 بلّغ الفرع المستلم» يفتح محادثة الفرع نفسها
- كلام المالك: B1660 «شحنات اللي جايه لعندي فيها كثير ناقص …» (النصّ الكامل بدراسة `docs/studies/ORD-F45.md` §①) — والمرحلة b (بلّغ الفرع المستلم) منفَّذة؛ الناقص: بتفتح `wa.me/?text=` بدون رقم ⇒ الموظّف بيختار المحادثة يدوياً.
- الملفّات: `gmt-inbound.js` · `orders.html` · `tests/harness/t_ord_f45e_branch_wa.js` (جديد) · للقراءة: `tests/harness/t_ord_f45_branch_msg.js` (أو أقرب اختبار لـ`branchMsg` — `grep -l branchMsg tests/harness/*.js`) · `docs/studies/ORD-F45.md`
- الحجم: و · للجلسة: لا
- الوضع الحالي: `branchMsg(kind,id)` (`gmt-inbound.js:1092`) بينسخ النصّ ويفتح `https://wa.me/?text=…` (`:1103`) بلا رقم وبعدها toast «اختار محادثة الفرع». ما في مكان بيخزّن رقم كلّ فرع. إعدادات الأوردرات بـ`openOrdersSettings` (`orders.html:8071`) بتخزّن مفاتيح `gmt_settings` بنمط: قراءة `GET /rest/v1/gmt_settings?key=in.(…)` (`:7885`) وحفظ `POST …?on_conflict=key` مع `Prefer: resolution=merge-duplicates,return=representation` والتحقّق من الصفوف الراجعة (`:8110-8118`) + كاش `localStorage`.
- الخطوات:
  1. **مفتاح جديد** `orders_branch_whatsapp` بـ`gmt_settings`: قيمته JSON نصّ `{"<مفتاح الفرع بحروف صغيرة>":"<أرقام فقط بصيغة دولية بلا + ولا مسافات>"}`. دالّة صافية بـ`gmt-inbound.js`: `function branchPhone(branchKey)` ⇒ ترجّع الرقم أو `''`، تقرأ من `g.GMTBranchWA` (كائن عامّ يملأه orders.html عند التحميل) وتطبّع المفتاح بـ`String(k||'').toLowerCase()` وتتعامل مع مرادفات `BRN` (`:44`: `haleb`/`aleppo` · `damascus`/`dimashq`) بحيث رقم «haleb» يخدم «aleppo». صدّرها بالـAPI (اقرأ آخر `g.GMTInbound = {…}`).
  2. بـ`branchMsg` (`:1092`): `var ph = branchPhone(kind === 'trf' ? x.to_branch : x.dest_branch);` ثمّ `g.open('https://wa.me/' + (ph || '') + '?text=' + encodeURIComponent(txt), '_blank')` — إذا فيه رقم ⇒ toast «📣 فتحنا محادثة <الفرع>» بدل «اختار محادثة الفرع». بدون رقم ⇒ السلوك القديم حرفياً.
  3. `orders.html`: عند التحميل (بجانب `loadShipFromSetting` `:7881`) حمّل المفتاح الجديد بنفس الطريقة واحفظ `window.GMTBranchWA = {…}` وكاش `localStorage` (`gmt_set_branch_wa`) واقرأ الكاش أوّلاً بشكل متزامن حتى يشتغل بدون انتظار الشبكة.
  4. واجهة الإدخال: بنافذة `openOrdersSettings` (`:8076-8100`) قسم جديد «📣 أرقام واتساب فروعنا» — حقل رقم لكلّ فرع من قائمة فروعنا (استعمل **نفس مصدر** قائمة الفروع اللي بيستعملها اختيار الفرع بالأوردرات — ابحث `shipFromFill` أو `ownBranches`/`BRANCHES` بـ`orders.html` — ولا تخترع قائمة)، `type="tel" dir="ltr" inputmode="numeric"`. عند «حفظ» (نفس زرّ `os-save`) أضف المفتاح الجديد لجسم `POST` الموجود **وتحقّق من الرجوع** كباقي المفاتيح. تحقّق صيغة: أرقام فقط ٨–١٥ خانة وإلّا رسالة حمراء «رقم واتساب غير صحيح لفرع X» وما يحفظ. حقل فاضي ⇒ يُشال رقم الفرع.
  5. `GMTAudit.log` عند التغيير: `action:'setting_change'` · `entity:'gmt_settings'` · `field:'orders_branch_whatsapp'` · **بدون الأرقام بالقيم المسجَّلة** (سجّل «عدّل N أرقام» فقط) — الأرقام شخصية.
  6. الاختبار (متصفّح + محاكاة، نمط اختبار `branchMsg` الموجود): ازرع `gmt_settings` بصفّ المفتاح بأرقام **وهمية** (`963000000001`) ⇒ `branchMsg('po', id)` بيفتح رابط `wa.me/963000000001?text=` (اعترض `window.open`) · فرع بلا رقم ⇒ `wa.me/?text=` · `haleb` و`aleppo` نفس الرقم · نافذة الإعدادات: إدخال رقم صحيح وحفظ ⇒ `POST` فيه المفتاح والـrepresentation متحقَّق · رقم بحروف ⇒ رسالة خطأ وما في POST · حقل فاضي ⇒ الفرع ينشال · `GMTAudit.log` ما بيحوي الرقم (افحص جسم طلب `gmt_audit`).
- ممنوع: أيّ رقم هاتف حقيقي بأيّ ملفّ بالمستودع · تغيير نصّ الرسالة `branchMsgText` · جدول/عمود جديد · لمس سلوك «النسخ للحافظة».
- القبول: الاختبار ✔ (≥١٢) · اختبارات `t_inbound*` و`t_ord_f45_*` بلا تغيّر · `syntax.js` · `t_tool_charter` · `t_owner_patterns` (P«مبلغ»: ما في خانة مبلغ هون).
- المزالق: `orders.html` ضخم — ابحث بالأسماء · `wa.me` بيحتاج أرقاماً فقط (شيل `+` والمسافات والأصفار البادئة المحلّية: إذا الرقم بيبدأ بـ`0` + ٩ خانات سورية ⇒ حوّله `963…` بالواجهة قبل الحفظ) · الكاش المتزامن مهمّ حتى الزرّ ما ينتظر الشبكة · لا تكتب `window.open` داخل `await` بعد تأخير (المتصفّح بيحجب النوافذ المنبثقة) — الفتح لازم يبقى بنفس نقرة المستخدم.

### ORD-F04e
- العنوان: زرّ رابع «💬 راسل الفرع المُرسِل» بمراجعة شحنات المفتي (**بشرط جواب المالك «إي»**)
- كلام المالك: قيد قديم seq 150/151: «فقط زر تاكيد الاستلام زر مثلا تبليغ الوصول وزر مراسله فرع الشركه الوجهه» (ثلاثة أزرار) — مرجعه بـ`gmt-mufti-review.js:66-76`.
- الملفّات: `gmt-mufti-review.js` · `tests/harness/t_mufti_review.js`
- الحجم: ص · للجلسة: لا
- **الخطوة صفر:** اسأل المالك بمحادثتك حرفياً: «بمراجعة شحنات المفتي حدّدت ٣ أزرار بس (تبليغ الوصول · مراسلة فرع الوجهة · تأكيد الاستلام). بدّك نضيف رابع «💬 راسل الفرع المُرسِل (الحوالة)»؟ (التوصية: لا)». **جواب غير «إي» صريح ⇒ لا تعدّل شي وسجّل «ملغى بقرار المالك».**
- الخطوات (إذا «إي»): ① `KEEP` (`gmt-mufti-review.js:71`) زيد نمطاً رابعاً `/^openSenderBranch\([^)]*\)$/` بعد نمط `contactShipOffice` (الزرّ بالبطاقة: `onclick="openSenderBranch(${o.id})"` بـ`orders.html:8185` — اقرأ سطر الزرّ وتأكّد إنّه بالـcardHTML للأوردرات المحوَّلة) ② عدّل تعليق القيد بالأعلى (`:66-72`) ليذكر الزرّ الرابع وتاريخ قرار المالك ③ `t_mufti_review.js`: تأكيد إنّ الزرّ بيطلع على بطاقة أوردر بفرع مُرسِل وإنّ الأزرار الثلاثة الأصلية بترتيبها وما انضاف غيره.
- ممنوع: تعديل `cardHTML` أو `openSenderBranch` نفسهما · إضافة أيّ زرّ تاني.
- القبول: `t_mufti_review.js` ✔ · `t_a1163_sender_branch.js` و`t_orders_sender_msg.js` بلا تغيّر.

### ORD-F07c-a
- العنوان: «ملفّ الشركة» قابل للتعديل — إضافة شركة جديدة وتبديل «تحويل بين الفروع» من ⚙️ الأدمن (بلا مرتجع/تعويض)
- كلام المالك: A1143 «هذول كلهم لازم تعطيهم نفس الاوبو تبع شركه المفتي» — الخطّة: «إضافة شركة = سطر» (دراسة `docs/studies/ORD-F07.md` §⑥ المرحلة c)
- الملفّات: `gmt-carrier-profile.js` · `orders.html` · `tests/harness/t_company_profile_overlay.js` (جديد) · `tests/harness/t_company_profile.js`
- للقراءة: `docs/studies/ORD-F07.md` · `gmt-inbound.js` (`:17-23 · :104` اشتقاق الشركات) · `orders.html` (`SHIPFROM_CO_KEYS` `:7878` · `openOrdersSettings` `:8071`)
- الحجم: و · للجلسة: لا
- **نطاق مقصود (قرار تصميم):** تحرير **الموجود فقط** بالصفات الآمنة: ① إضافة شركة جديدة (اسم فقط ⇒ بلا قارئ إيصال ولا تحويل افتراضياً: `{name, live:null, reader:null, transfer:false, defaultFromKey:null}`) ② تبديل `transfer` لأيّ شركة. **ممنوع تحرير `reader`/`live`/`driver`** (بيربطوا بكود). **سياسة المرتجع/التعويض (ORD-S5) خارج هالبند — مال.**
- الخطوات:
  1. مفتاح `gmt_settings.orders_company_overlay`: JSON `{"add":["اسم شركة",…],"transfer":{"<اسم>":true|false}}`.
  2. `gmt-carrier-profile.js`: دالّة `applyOverlay(ov)` (صافية) تبني `ROWS` فعّالة = الأصلية + المضافة (بنهاية القائمة قبل «شوفير») مع تطبيق `transfer`؛ **الأصل ما يتغيّر** (`BASE_ROWS` ثابت) وكلّ المخرجات (`get/list/names/transferBase/…`) بتقرأ من الفعّالة. اقرأ الكاش `localStorage['gmt_company_overlay']` **بشكل متزامن عند تحميل الملفّ** حتى الثوابت المشتقّة بباقي الملفّات (`orders.html`/`gmt-inbound.js` بتحسبها وقت التحميل) تشوفها. تحقّق: اسم الشركة المضافة مطبَّع ومقصوص، ≤٣٠ حرف، بلا تكرار، ما بيطابق اسماً موجوداً. صدّر `applyOverlay` و`overlay()` و`_reset()`.
  3. `orders.html`: بعد تحميل الإعدادات احفظ المفتاح بالكاش (نمط `loadShipFromSetting` `:7881`)؛ إذا اختلف عن الكاش الحالي ⇒ toast «تغيّرت قائمة الشركات — حدّث الصفحة».
  4. واجهة بنافذة `openOrdersSettings`: قسم «🚚 شركات الشحن» (للأدمن `data-admin`): قائمة الشركات الحالية بمفتاح «تحويل بين الفروع» لكلّ شركة (مفتاح مقفول للمفتي/القدموس/مسارات كما هو إذا كان `reader` موجود) + حقل «أضف شركة» + زرّ. الحفظ بنفس `POST on_conflict=key` والتحقّق من الراجع. `GMTAudit.log` (`setting_change` · الحقل `orders_company_overlay` · الفرق نصّاً).
  5. الاختبارات: `t_company_profile_overlay.js` (نقيّ بـ`require` + متصفّح): overlay فاضي ⇒ كلّ مخرجات `t_company_profile.js` الحاليّة بدون تغيير · إضافة «شركة تجريبية» ⇒ `names()` فيها بآخر القائمة قبل «شوفير» و`get('شركة تجريبية').transfer===false` و`readers()` ما تغيّرت · `transfer:{"سات":true}` ⇒ `transferBase()` فيها «سات» · اسم مكرّر أو طويل ⇒ مرفوض · `applyOverlay(null)` ما بيرمي · وبالمتصفّح: حفظ شركة جديدة من النافذة ⇒ POST صحيح والراجع متحقَّق ورسالة «حدّث الصفحة».
- ممنوع: تعديل ROWS الأصلية · أيّ صفة غير `transfer`/الاسم · مال/مرتجع · DDL · كتابة قاعدة بغير مسار حفظ الإعدادات الموجود.
- القبول: الاختبار الجديد ✔ (≥١٥) · `t_company_profile.js` وباقي `t_company_profile*` و`t_orders_company.js` بلا تغيّر · `syntax.js` · `t_tool_charter`.
- المزالق: الثوابت المشتقّة وقت التحميل (`orders.html:4618 · :7878` + `gmt-inbound.js:17-23 · 104`) — لهيك الكاش المتزامن؛ وبعد التعديل فعلياً بياخد مفعوله بالتحديث (مقبول، ورسالة توضّح) · لا تبدّل ترتيب القائمة الأصلية (واجهات كتير بتعتمد) · شركة مضافة ما إلها `defaultFromKey` فمسار «الفرع الافتراضي» لازم ما يكسر (`defaultFromKeys()` بتستثنيها أصلاً).

### ORD-D11b-script
- العنوان: أداة متصفّح تحسب بصمة إيصال من صورة محلّية (أرقام فقط) — للمالك/الجلسة يشغّلوها
- كلام المالك: هافال/الرافدين — «مسح وقصّ بلا قراءة»؛ تنبيه عدم تطابق الشركة (دراسة `docs/studies/ORD-D11.md`)
- الملفّات: `tools/receipt_shape_extract.html` (جديد) · `tests/harness/t_receipt_shape_tool.js` (جديد) · للقراءة: `gmt-receipt-shape.js` (`signature` · `classify` · `classifyImage` · `isBlank`) · `tests/harness/t_receipt_shape_core.js`
- الحجم: ص · للجلسة: لا
- الوضع الحالي: `gmt-receipt-shape.js` (النواة النقيّة، مدموجة) بتحسب بصمة ٣٣ رقم لصورة. ما في أداة بتشغّلها على صور المالك الحقيقية وبتطلّع الأرقام بدون ما تحفظ/ترفع الصورة.
- الخطوات: ① صفحة HTML مستقلّة (ملف واحد + `<script src="../gmt-receipt-shape.js">`): اختيار عدّة صور محلّية (`<input type="file" multiple accept="image/*">`) + حقل «اسم الشركة (هافال/الرافدين/غيره)» لكلّ دفعة ② لكلّ صورة: ارسمها على `canvas` (بتكبير ≤١٢٠٠px) وطبّق `GMTReceiptShape.signature(imageData.data, w, h)` (التوقيع `gmt-receipt-shape.js:34`: `rgba, w, h`) ③ اعرض جدولاً (اسم ملفّ مقطوع · الـ٣٣ رقم) وزرّ «نسخ JSON» يطلّع `{"company":"…","signatures":[[…٣٣ رقم…],…]}` بدون أيّ صورة ولا اسم ملفّ ④ **ما في أيّ طلب شبكة ولا حفظ** (الصور بالذاكرة فقط) ⑤ أضف سطر تعليمات عربي: «صوّر الإيصال مسطّحاً بإضاءة عادية — ٣ إلى ٥ صور لكلّ شركة».
- الاختبار `t_receipt_shape_tool.js` (متصفّح): افتح `tools/receipt_shape_extract.html` عبر خادم الـharness، ولّد صورتين بـcanvas (بيضاء + مخطّطة) كـ`File`، ارفعهما بـ`setInputFiles`، تأكّد: جدول صفّين · JSON فيه `signatures.length===2` وكلّ بصمة ٣٣ رقم · **`reqs` ما فيها طلب غير تحميل الصفحة والسكربت** · ما في اسم الملفّ بالـJSON.
- ممنوع: رفع/تخزين الصور · تعديل `gmt-receipt-shape.js` · ربط بأيّ صفحة إنتاج.
- القبول: الاختبار ✔ (≥٨) · `t_receipt_shape_core.js` بلا تغيّر · `syntax.js` (ملفّ HTML بسكربت inline بيفحصه `syntax.js` — تأكّد).
- المزالق: بصمة تعتمد على أبعاد/دوران — `classifyImage` بتجرّب ٤ اتجاهات لكن `signature` لا؛ استعمل صورة بالاتجاه الأصلي وسجّل ذلك بالتعليمات · الصور الكبيرة من الموبايل (١٢MP) — صغّرها قبل الرسم لتفادي نفاد الذاكرة · `canvas.getContext('2d',{willReadFrequently:true})`.
