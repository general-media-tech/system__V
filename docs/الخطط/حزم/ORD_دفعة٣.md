# حزمة ORD (دفعة ٣) — عيّنات حقيقية منظّفة لصفحات سات وبابل — للتنفيذ الخارجي (Claude العادي / GPT)

> المصدر: ORD-D09c (دراسة `docs/studies/ORD-D09.md`) — كان «للجلسة» لأنّه يحتاج شبكة؛ الآن بصلاحية الوصول المُوسَّع (قاعدة د) المنفّذ بيقدر يجلب الصفحة بنفسه إذا موقع الشركة بيفتح عنده، وإلّا بيطلب من المالك الملفّ.
> **ليش:** محلّلات `parseSat`/`parseBabel` (`tools/orders/gmt-carrier/index.ts`) اتبنت على عيّنات مصطنعة (`tests/fixtures/carriers/*.html` — ORD-D09a). لو الشركة غيّرت HTML صفحتها بيتعطّل التزامن بصمت. عيّنة حقيقية منظّفة بتثبت إنّ المحلّل شغّال على الشكل الفعلي.
> **لا مال · لا كتابة قاعدة · لا DDL.** ممنوع: تعديل `tools/orders/gmt-carrier/index.ts` (إذا العيّنة الحقيقية بتكسر المحلّل ⇐ سجّلها بـREPORT كـ«فشل حقيقي» ولا تصلّح) · `sw.js` · `gmt-core.js` · `gmt-config.js` · رفع VERSION · أيّ اسم أو هاتف أو عنوان أو رقم شحنة **حقيقي** بأيّ ملفّ.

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
| ORD-D09g | الأوردرات | عيّنات سات/بابل الحقيقية منظّفة + توسيع اختبار المحلّلين | `tests/fixtures/carriers/*_real.html` (جديد) · `tests/fixtures/carriers/README.md` · `tests/harness/t_carrier_fixtures.js` | ص |

### ORD-D09g
- العنوان: عيّنات HTML حقيقية منظّفة لسات وبابل (بجانب المصطنعة) + تأكيدات المحلّلين عليها
- كلام المالك: «ما عم يصير تزامن» (A1149) — الخطّة: «تفشل الصفحة إن تغيّر HTML الشركة»
- الملفّات: `tests/fixtures/carriers/sat_real_found.html` (جديد) · `tests/fixtures/carriers/sat_real_notfound.html` (جديد) · `tests/fixtures/carriers/babel_real_found.html` (جديد) · `tests/fixtures/carriers/babel_real_notfound.html` (جديد) · `tests/fixtures/carriers/README.md` · `tests/harness/t_carrier_fixtures.js`
- للقراءة: `tools/orders/gmt-carrier/index.ts` (`parseSat` `:17` ≈ · `parseBabel` `:32` ≈ · روابط الجلب `:58-59`: سات `https://sat-cargo.com/track?q=<رقم>` · بابل `https://www.babel-express.com/track?awb=<رقم>`) · `tests/harness/t_carrier_fixtures.js` (الموجود — ١٧ تأكيداً) · `tests/fixtures/carriers/README.md`
- الحجم: ص · للجلسة: لا
- **المطلوب من المالك أوّلاً (📮):** رقم شحنة **سات** واحد منتهي/وصل وآخر غير موجود، ورقم **بابل** كذلك — أو (إذا موقع الشركة ما بيفتح عندك) الصفحة محفوظة كملفّ HTML («حفظ الصفحة باسم»). ابدأ بطلب هالأرقام من المالك بـ`REPORT.md` قسم «📮 أسئلة للمالك» **وانتظر** — ما تخترع أرقاماً.
- الخطوات:
  1. اجلب الصفحة (أو استعمل الملفّ المحفوظ) لكلّ رقم: `curl -sL -A 'Mozilla/5.0' '<الرابط أعلاه>'`. إذا كان الرد **٤٠٤** لرقم غير موجود فاحفظ جسم الصفحة كما هو (المحلّل بيقبل 200/404 لسات).
  2. **التنظيف** (سكربت صغير `tools/sanitize_carrier_sample.py` تكتبه وتسلّمه — ينظّف نصّاً فقط، بلا شبكة): استبدل أيّ اسم شخص بـ«مستلم تجريبي» · الهواتف (`\+?\d[\d\s-]{7,}`) بـ`0000000000` · رقم الشحنة الحقيقي بـ`SAT000000001`/`BAB000000001` (كلّ مكان، بما فيه الروابط وجسم السكربتات و`__next_f`) · العناوين والمبالغ بقيم وهمية · شيل أيّ `token`/`csrf`/`nonce`/كوكي/معرّف جلسة/إيميل. **لا تلمس البنية** (الوسوم والـclasses وترتيب العناصر) — هي اللي بنختبرها. حجم كلّ عيّنة ≤ ٢٠٠ كيلوبايت (احذف سكربتات التحليلات والخطوط والـCSS الكبير إذا لزم **بدون** لمس السكربت اللي فيه البيانات `self.__next_f` ولا عنصر الحالة).
  3. بعد التنظيف: فتّش بـ`grep` نتيجة العيّنات عن الرقم الحقيقي وأيّ هاتف/اسم عرفته — لازم صفر نتائج. اكتب نتيجة الفحص بالتقرير.
  4. `t_carrier_fixtures.js`: أضف قسماً «عيّنات حقيقية منظّفة» (≥٨ تأكيدات): لكلّ عيّنة `found` و`level ≥ 1` و`steps.length === 4` للموجودة · `found === false` لغير الموجودة · **بدون** افتراض مستوى محدّد غير الذي طلع فعلياً (اطبع المستوى الفعلي بالتقرير). إذا فشل المحلّل على عيّنة حقيقية ⇒ لا تعدّل المحلّل: علّم التأكيد كـ`known-fail` (يطبع تحذيراً ولا يُفشل الاختبار) واكتب الحالة بالتقرير بقسم «🔴 المحلّل ما قرأ الصفحة الحقيقية».
  5. حدّث `README.md`: العيّنات `*_real*` منظّفة (تاريخ الجلب · كيف نُظّفت) والباقي مصطنع.
- ممنوع: تعديل المحلّلات · أيّ بيانات شخصية · نسخ صفحة كاملة بصور/خطوط · تسليم بلا فحص `grep` للتنظيف.
- القبول: `node tests/harness/t_carrier_fixtures.js` ⇒ ALL PASS (القديم + الجديد) · `node tests/harness/syntax.js` · الـ`grep` الصفري موثّق بالتقرير.
- المزالق: بابل صفحة Next.js — البيانات داخل `self.__next_f.push([1,"…"])` كسلسلة JSON-escaped؛ التنظيف لازم يحافظ على الهروب (`\"`) · موقع الشركة ممكن يحجب الجلب الآلي (Cloudflare/403) — هون ما تحاول تتحايل: اطلب الملفّ المحفوظ من المالك · الصفحة ممكن تكون تتغيّر بين الجلب والاختبار — أرّخ تاريخ الجلب.

**(للجلسة — مو للمنفّذ الخارجي) ORD-D09h**
- قرار الفحص الدوري للعيّنة الحيّة بالبوت (الإنذار «🛑 البوت واقف» موجود أصلاً — `carrier_sweep.sql`) + «شو الجديد».
