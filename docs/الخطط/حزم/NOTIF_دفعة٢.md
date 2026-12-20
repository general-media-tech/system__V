# حزمة NOTIF (دفعة ٢) — توجيه قنوات تيليغرام وتقرير أسبوعي بقناة — (Claude العادي / GPT)

> درستها هلّق بأمر المالك (٢٠ ك١): `docs/studies/NOTIF-F01.md` · `NOTIF-D01.md` (مراجَعة ✅). **الخلاصة المقيسة:** القنوات الأربع موجودة أصلاً كمجموعات منفصلة لكن بمعرّفات ثابتة مبعثرة بـ٥ صفحات؛ المطلوب مركزة + اختبار «لا إشعار لقناة غلط» + واجهة ضبط. **ما بيتغيّر أيّ وجهة حالية بالافتراض.**
> **ممنوع:** `gmt-core.js` (فيه `GMTUtil.tg` — لا تعدّله؛ لفّه) · `sw.js` · `gmt-config.js` · رفع VERSION · أيّ مفتاح/توكن · تغيير معرّفات المجموعات الحالية (تبقى افتراضياً بنفس القيم).
> الواجهة (موظّفين) ⇒ لهجة شامية · نوافذ `data-gmt-modal` · `GMTAsk` بدل alert/confirm.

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
| NOTIF-F01a | الإشعارات | وحدة توجيه القنوات `GMTTgRoute` + اختبار | `gmt-tgroute.js` (جديد) · `tests/harness/t_tgroute.js` (جديد) | ص |
| NOTIF-F01b | الإشعارات | ترحيل ٥ صفحات لاستعمال التوجيه + اختبار «لا إشعار لقناة غلط» | `orders.html` · `pos.html` · `admin_pos.html` · `store.html` · `guarantee.html` · `tests/harness/t_notify_channels.js` (جديد) | و |
| NOTIF-F01c | الإشعارات | واجهة «📣 قنوات تيليغرام» بمركز الإشعارات | `مركز_الإشعارات.html` · `tests/harness/t_tg_channels_ui.js` (جديد) | و |
| NOTIF-D01a | الإشعارات | تقرير أسبوعي بقناة قابلة للضبط (دالّة حافة) | `tools/edge/gmt-weekly-tg/index.ts` · `tests/harness/t_weekly_tg_channel.js` (جديد) | ص |

الترتيب: F01a ثمّ F01b ثمّ F01c · D01a مستقلّ. **تحقّق للجلسة قبل تفعيل أيّ مجموعة جديدة:** وسيط `gmt-tg` (خارج المستودع) بيقبل أيّ `chat_id`؟

### NOTIF-F01a
- منجز: ✅ ٢٠ ك١ — وحدة gmt-tgroute.js (٢٧ تأكيداً) · القنوات الأربع + fallback للأدمن
- العنوان: وحدة `GMTTgRoute` — توجيه قنوات تيليغرام (افتراضي = المعرّفات الحالية) + تجاوز من الإعدادات
- كلام المالك: س1176 «نشغل ايضا العقل بقوه اكبر ونشغل بوتات تيليجرام …» + خطّة NOTIF-F01 «فرز القنوات (الأدمن · الأوردرات · المتجر · الكفالات)»
- الملفّات: `gmt-tgroute.js` (جديد) · `tests/harness/t_tgroute.js` (جديد)
- للقراءة: `docs/studies/NOTIF-F01.md` · `gmt-core.js` (`GMTUtil.tg` `:157` — قراءة فقط) · `gmt-salefeed.js` (نمط وحدة UMD نقيّة) · `tests/harness/t_salefeed_core.js` (نمط اختبار نقيّ)
- الحجم: ص · للجلسة: لا
- الخطوات: ① وحدة UMD (`global.GMTTgRoute` + `module.exports`) بلا DOM إلّا `localStorage` بـtry ② `DEFAULTS = { admin:'-1003870992994', orders:'-1003859889022', store:'-1003815557954', warranty:'-5536441340' }` **حرفياً** ③ `chat(channel)`: تجاوز من كائن `override` (بيتعيّن بـ`setOverride(obj)` من إعدادات الصفحة، ويُحمَّل متزامناً من `localStorage['gmt_tg_channels']` وقت التحميل) وإلّا `DEFAULTS[channel]` وإلّا `DEFAULTS.admin` (fallback للأدمن) · تحقّق الصيغة: نصّ يطابق `^-?\d{5,20}$` أو `^@[A-Za-z0-9_]{5,32}$` وإلّا يتجاهل التجاوز ④ `channels()` ⇒ نسخة `{اسم: معرّف}` الفعّالة · `describe(ch)` ⇒ معرّف مقنَّع (آخر ٤ أرقام) للعرض ⑤ `send(text, channel, opts)` ⇒ `GMTUtil.tg(text, Object.assign({token:'gmt-relay', chat: chat(channel)}, opts))` (لا يعدّل `GMTUtil`) ⑥ اختبار نقيّ ≥١٥ تأكيد: القيم الأربع الافتراضية مطابقة حرفياً · قناة مجهولة ⇒ الأدمن · تجاوز صحيح بيغلب · تجاوز بصيغة غلط ⇒ يتجاهل · `describe` مقنَّع · `setOverride(null)` ⇒ الافتراضي · `send` بيستدعي `GMTUtil.tg` بالوسائط الصحيحة (mock) · لا استثناء لمدخلات null.
- ممنوع: تعديل `GMTUtil` · قيم غير الأربع · مفاتيح/توكن.
- القبول: `node tests/harness/t_tgroute.js` ⇒ ALL PASS · `syntax.js`.
- المزالق: المعرّفات بالمستودع عامّة وهاد مقبول (بلا مفتاح البوت ما بيرسل) · `localStorage` بـtry (وضع خاصّ) · لا تفرض `html:false` — اترك الخيارات للمستدعي.

### NOTIF-F01b
- منجز: ✅ ٢٠ ك١ — توجيه 5 صفحات (orders/pos/admin_pos/store/guarantee) عبر GMTTgRoute مع fallback القديم · ٤٥ تأكيداً
- العنوان: ترحيل الصفحات الخمس لـ`GMTTgRoute` + اختبار «لا إشعار لقناة غلط» (`t_notify_channels`)
- كلام المالك: خطّة NOTIF-F01 قبول: «لا إشعار يذهب لبوت الفواتير خطأً»
- الملفّات: `orders.html` (`TELEGRAM_CHAT_ID` `:1354`) · `pos.html` (`TG_CHAT_ID` `:29`) · `admin_pos.html` (`:1988` `TG_BOT`) · `store.html` (`CONFIG.TELEGRAM_CHAT_ID` `:590`) · `guarantee.html` (`TELEGRAM_CHAT_ID` `:827`) · `tests/harness/t_notify_channels.js` (جديد) · للقراءة: `gmt-tgroute.js` (بعد F01a) · `docs/studies/NOTIF-F01.md` §②
- الحجم: و · للجلسة: لا · مراجعة الجلسة قبل الدمج (صفحات حسّاسة) · يعتمد: NOTIF-F01a
- الخطوات: ① بكلّ صفحة أضف `<script src="gmt-tgroute.js?v=…">` (نمط باقي السكربتات) قبل أوّل استعمال ② استبدل **الثابت فقط**: `const TELEGRAM_CHAT_ID = GMTTgRoute.chat('orders')` (orders) · `'admin'` (pos · admin_pos) · `'store'` (store.html — داخل `CONFIG`) · `'warranty'` (guarantee) — **مع حارس** `window.GMTTgRoute ? … : '<القيمة القديمة حرفياً>'` حتى لو الوحدة ما حمّلت يبقى السلوك القديم ③ لا تلمس نصوص الرسائل ولا مواضع الاستدعاء ④ `t_notify_channels.js` (Node ثابت + متصفّح): ثابتاً: كلّ صفحة بتحوي `GMTTgRoute.chat('<القناة المتوقّعة>')` وبلا معرّف `-100…` خام خارج حارس الـfallback · المعرّفات الأربعة الافتراضية مختلفة · بالمتصفّح (mock لـ`GMTUtil.tg`) استدعِ دالّة الإرسال بكلّ صفحة (`sendTelegram`) واعترض `chat` ⇒ يساوي المعرّف المتوقّع · أحداث الأوردرات حصراً من `orders.html` ⑤ فحص عدم التغيير: القيم الافتراضية = الثوابت القديمة بالنصّ (احفظها بالاختبار).
- ممنوع: تغيير أيّ معرّف · نصّ رسالة · توقيت · `gmt-core.js`.
- القبول: الاختبار ✔ (≥١٨) · اختبارات الصفحات (`t_orders*`/`t_pos*`/`t_store*`/`t_guarantee*`) بلا تغيّر · `syntax.js` · `t_tool_charter`. · (اختبارات المتصفّح: كتابتها شرط تسليمك وتشغيلها عند الجلسة — لا تدّعي نجاحها)
- المزالق: `store.html` ثابتها داخل كائن `CONFIG` يتحدّد وقت التحميل — الوحدة لازم تتحمّل قبله · `pos.html` فيها نسخ `sendTelegram` عدّة (`:11475` الأساسية) — غيّر الثابت لا الدوالّ · `guarantee.html` بسكربت داخلي — عدّل بحذر.

### NOTIF-F01c
- منجز: ✅ ٢٠ ك١ — لوحة «📣 قنوات تيليغرام» بمركز الإشعارات للأدمن (حفظ/تراجع/تجربة/قناع المعرّف/تدقيق) · اختبار متصفّح ٢٥ تأكيداً ✔
- العنوان: واجهة «📣 قنوات تيليغرام» بمركز الإشعارات (ضبط + رسالة تجربة)
- كلام المالك: س1176 (نفس F01)
- الملفّات: `مركز_الإشعارات.html` · `tests/harness/t_tg_channels_ui.js` (جديد) · للقراءة: `gmt-tgroute.js` · `orders.html` (`openOrdersSettings` `:8071` — نمط حفظ `gmt_settings` بـ`on_conflict=key` والتحقّق من الراجع)
- الحجم: و · للجلسة: لا · يعتمد: NOTIF-F01a
- الخطوات: ① قسم أدمن فقط (`data-admin`) «📣 قنوات تيليغرام»: جدول (القناة · المعرّف المقنَّع الفعّال · مصدره «افتراضي/معدَّل» · حقل تعديل · زرّ «أرسل رسالة تجربة») للقنوات الأربع ② مفتاح `gmt_settings.tg_channels` JSON `{"orders":"-100…",…}` — حفظ بنفس نمط الأوردرات + `GMTTgRoute.setOverride` + `localStorage['gmt_tg_channels']` ③ «رسالة تجربة»: `GMTTgRoute.send('✅ تجربة قناة <الاسم> — GMT', ch)` وتبليغ النتيجة ④ تحقّق الصيغة قبل الحفظ ⑤ `GMTAudit.log` (`setting_change` · الحقل `tg_channels` · «عدّل قناة X» **بدون** المعرّف الكامل) ⑥ الاختبار: عرض القنوات الأربع · تعديل صحيح ⇒ POST بالمفتاح والراجع متحقَّق · صيغة غلط ⇒ رسالة وبلا POST · «أرسل تجربة» بـmock ⇒ استدعاء بالمعرّف المتوقّع · موظّف (`H.STAFF_INIT`) ما بيشوف القسم.
- ممنوع: عرض المعرّف كاملاً بالسجلّ · أيّ توكن · حذف قناة (فقط تعديل/إعادة للافتراضي).
- القبول: الاختبار ✔ (≥١٢) · `t_tool_charter` · `syntax.js`.
- المزالق: `chat_id` المجموعات العادية سالب بدون `-100` — الصيغة تقبله · الحفظ مرّة وحدة لكلّ ضغطة (تعطيل الزرّ أثناءه).

### NOTIF-D01a
- (٢٠ ك١ — المنفَّذ: pickChat بدالّة gmt-weekly-tg + تعليق SQL مقترح بلا تنفيذ؛ **باقي**: معرّف مجموعة التقرير من المالك + صفّ push_config.tg_chat_reports + نشر الدالّة بموافقته)
- العنوان: التقرير الأسبوعي بقناة قابلة للضبط (fallback الأدمن)
- كلام المالك: س1176 + بند D01 «٣) تقرير أسبوعي بقناة»
- الملفّات: `tools/edge/gmt-weekly-tg/index.ts` · `tests/harness/t_weekly_tg_channel.js` (جديد) · للقراءة: `tools/sql/a1758_sales_weekly.sql` · `docs/studies/NOTIF-D01.md`
- الحجم: ص · للجلسة: لا (النشر للجلسة)
- الخطوات: ① بالدالّة: بدل `ADMIN_CHAT` الثابت (`:4`) اقرأ `push_config` المفتاح `tg_chat_reports` بنفس طريقة قراءة `cron_secret` (`secret()` `:8-12`) ⇒ إذا موجود وصيغته صحيحة (`^-?\d{5,20}$`) استعمله وإلّا `ADMIN_CHAT` ② **لا تغيّر** شي تاني (السرّ · الجدولة · النصّ) ③ دالّة نقيّة `pickChat(val, fallback)` ④ الاختبار: يقرأ الملفّ كنصّ ويقتطع `pickChat` ويقيّمها: قيمة صحيحة ⇒ هي · فاضية/غلط/null ⇒ الأدمن · الملفّ ما فيه توكن ⑤ بالتقرير: سطر SQL **كتعليق** لإضافة المفتاح — الجلسة بتنفّذه بموافقة المالك.
- ممنوع: تنفيذ SQL · تغيير السرّ/الجدولة · نشر الدالّة.
- القبول: الاختبار ✔ (≥٨) · `syntax.js`.
- المزالق: الدالّة Deno (`Deno.env`) — لا تستورد وحدات خارجية جديدة · `push_config.v` نصّ.
