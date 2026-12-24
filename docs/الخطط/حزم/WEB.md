> ✅ **خلصت كلّها (A2 · ٢٣ ك١ · seq 2554):** WEB-X01…X06 نفّذتها الجلسة لأنّ الحزمة ما رجعت من الخارجي — `t_web_x_public` (١٨ فحص للستة سوا). الاسم انكتب «جنرال ميديا تيك» (WEB-F21). **ما عاد تنبعت لبرّا.**

> 📌 **اقرأ أوّلاً:** [`docs/الخطط/حسب_الأداة.md`](../حسب_الأداة.md) قسم «🌐 الأداة ٢٠ — الموقع الرسمي `WEB`» (سطر «④ مضادّ: 301 · Schema · هاتف · صفحة 404» ≈٤٣٥٥) · [`docs/معايير_Claude_العادي.md`](../../معايير_Claude_العادي.md) §١ و§٢(ب،ج) و§٣ و§٦.

# حزمة WEB — للتنفيذ الخارجي (Claude العادي / GPT)

> قاعدة المالك (A1847): المنفّذ الخارجي بياخد بند **كامل** من أوّله لآخره. الجلسة ما بتبني نصّه.
> ست تذاكر **جودة / إتاحة (a11y) / SEO / أداء قراءة** للصفحات العامّة للزبون (الموقع الرسمي · المتجر · التتبّع · الكفالة · التوظيف). **لا مال · لا كتابة قاعدة · لا DDL · لا قرار منتج.** كلّ تذكرة بملفّها هي: **ما في ملفّ مشترك بين تذكرتين** (لا يعتمد أيّ بند على غيره).
> الأساس بكلام المالك (م-A1592 · 12 ك١ 2026): «تحسين محركات البحث SEO وسرعة الموقع وإمكانية الوصول.» · «لا تنشئ وظيفة موجودة بالفعل بنسخة ثانية.» · «لا تضف ميزات لمجرد أنها شائعة في المتاجر الأخرى.» ⇐ كلّ تذكرة تحت **تصليح/تحسين لموجود فقط**، بلا ميزة جديدة.
> **مستثنى من هالحزمة عمداً (للمالك/الجلسة):** ٣ بانرات بلا صور · ZXing بالصفحة العامّة · قاعدة SITE (WEB-F01) · مستودع الموقع/SEO الكبير (WEB-D02 م٩ج) · الدخول الموحَّد وبوت تيليغرام (WEB-D03) · إعادة توليد الصور (WEB-D04).
> ممنوع بكلّ البنود: لمس `sw.js` أو `gmt-core.js` أو `gmt-config.js` · رفع `VERSION` أو تعديل `?v=` · بطاقة «شو الجديد» · أرقام هواتف/مفاتيح/روابط خاصّة بأيّ ملفّ · تغيير نصّ ظاهر للزبون غير المكتوب بالتذكرة · إيموجي أو لهجة عامّية بواجهة الزبون (نمط P15 بـ`docs/أنماط_تصحيحات_المالك.md`: الزبون فصحى بلا إيموجي) · أيّ قاعدة `prefers-color-scheme: dark` (النظام فاتح فقط · `t_no_dark.js`).
> **تشغيل الاختبارات:** `python3 -m http.server 8765 --bind 127.0.0.1 &` + `python3 tests/harness/mock.py 8197 &` ثمّ `cd tests/harness && node t_web_xNN_….js` (تفاصيل `tests/harness/README.md`). الاختبار الجديد بصيغة `H = require('./h.js')` (نمط `t_customer_portal.js`) وبآخره `console.log(fails ? 'FAIL …' : 'ALL PASS (n)'); process.exit(fails ? 1 : 0)`. كلّ تعديل معلَّم بتعليق فيه رقم البند `/* (WEB-X01) */`.
> **بوّابات قبل التسليم (كلّها لازم تنجح):** `node tests/harness/syntax.js` · `node tests/harness/t_owner_patterns.js` · `node tests/harness/t_wn_try.js` · `node tests/harness/t_tool_charter.js` + اختبارات التذكرة المذكورة بـ«القبول».

---

### WEB-X01
- منجز: ✅ ٢٤ ك١ · الجلسة A2 · `t_web_x_public`
- العنوان: إتاحة الموقع الرسمي — عنوان `h1` · إظهار رابط «تخطّي» عند التركيز · احترام «تقليل الحركة» بالتدوير التلقائي · أزرار الفروع/الوكلاء بحالة `aria-pressed`
- كلام المالك: «تحسين محركات البحث SEO وسرعة الموقع وإمكانية الوصول.» (م-A1592 · 12 ك١ 2026) · «لا تنشئ وظيفة موجودة بالفعل بنسخة ثانية.»
- الملفّات: `site.html` (وبس) · `tests/harness/t_web_x01_site_a11y.js` (جديد)
- للقراءة: `tests/harness/t_site_hero_mobile.js` (نمط الفتح + تجهيز `hero_slides` بالقاعدة الوهمية) · `tests/harness/t_site_legacy_links.js:7` (سطور `post('/rest/v1/hero_slides', …)` — انسخ حقولها) · `tests/harness/t_customer_portal.js` · `t_site.js` · `t_site2.js` · `t_site3.js` · `t_site_banner.js` · `t_site_banner_ratio.js` · `t_site_seo.js` · `t_selfcheck_site.js` · `t_no_dark.js`
- الوضع الحالي (كلّ رقم سطر متحقَّق بـ`site.html`):
  - **لا `<h1>` بالصفحة** (الشرائح تولّد `<h2>` بـ`:525`) ⇐ الصفحة بلا عنوان رئيسي.
  - رابط التخطّي موجود `:250` `<a class="sr" href="#main">تخطّي إلى المحتوى</a>` لكن `.sr` (`:50`) = `position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)` **بلا أيّ حالة `:focus`** ⇐ لمّا يوصله لوحة المفاتيح ما بيبيّن شي. والهدف `<main id="main">` `:306` بلا `tabindex`.
  - `@media(prefers-reduced-motion:reduce)` `:245` بيوقف CSS بس؛ **المؤقّتات بـJS بتظلّ تدوّر:** الهيرو `startHero()` `:535` (`setInterval` كلّ 6500ms) والبانرات `:609` (`bnTimers[slot] = setInterval(...)`).
  - الهيرو بيتوقّف بالتأشير بالفأرة بس (`pointerenter/leave` `:548`) — مو عند التركيز بلوحة المفاتيح على أزرار الهيرو (`.h-prev` `.h-next` `.h-dot`).
  - أزرار «الفروع (n) / الوكلاء (n)» `paintBranches()` `:664` (سلسلة `tabs.innerHTML` `:668`) = `<button class="tb on">` بلا حالة مقروءة لقارئ الشاشة (الاختيار باللون/`.on` بس).
- للجلسة: لا
- الحجم: ص (≈٤٠ سطر)
- الخطوات:
  1. **CSS** — بعد سطر `.sr{…}` `:50` زيد: `.sr:focus{position:fixed;top:8px;inset-inline-start:8px;z-index:1000;width:auto;height:auto;clip:auto;overflow:visible;padding:10px 16px;background:#fff;color:#111;border:2px solid #D5001C;border-radius:10px;font-weight:800;text-decoration:none}`. (لا تعدّل قاعدة `.sr` نفسها — بتخدم الـ`h1` المخفيّ كمان.)
  2. **`h1`** — أوّل ابن بـ`<main id="main">` (قبل `<div class="wrap">` `:307`) زيد: `<h1 class="sr">General Media Tech — الوكيل المعتمد لمنتجات Canon في سوريا</h1>`. ولا تغيّر `<title>` ولا الشرائح (تبقى `<h2>`). ملاحظة: النصّ نفسه الموجود بـ`<meta name="description">` `:11` والـOrganization بـJSON-LD `:24` — ما تخترع صياغة تانية.
  3. **`<main id="main">`** ⇐ `<main id="main" tabindex="-1">` (لينتقل التركيز فعلاً عند الضغط على رابط التخطّي) ولا تضيف `outline:none` (الـ`:focus-visible` موجود `:51`).
  4. **تقليل الحركة** — أعلى `var hIdx = 0, …` `:508` زيد: `var RM = false; try { RM = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) {}`. بـ`startHero()` `:535`: بعد `clearInterval(hTimer);` زيد `if (RM) return;`. بسطر البانرات `:609` غيّر الشرط `if (imgs.length > 1)` ⇐ `if (imgs.length > 1 && !RM)`. **ما بيتغيّر**: الأزرار والنقاط والسحب بالإصبع بتشتغل يدوياً.
  5. **إيقاف الهيرو عند التركيز** — جنب سطر `pointerenter/pointerleave` `:548` زيد: `h.addEventListener('focusin', function () { hPause = true; }); h.addEventListener('focusout', function () { hPause = false; });`.
  6. **أزرار الفروع/الوكلاء** — بسلسلة `:668` ضيف لكلّ زرّ `aria-pressed="true|false"` حسب `BR.tab` (`'b'` للفروع · `'a'` للوكلاء — نفس شرط الصنف `on` الموجود) ⇐ مثال: `'<button type="button" class="tb' + (BR.tab === 'b' ? ' on' : '') + '" data-t="b" aria-pressed="' + (BR.tab === 'b') + '">'`. وبـ`<div class="tabs" id="bt-tabs">` `:370` ضيف `role="group" aria-label="نوع القائمة"`. **ما تستعمل `role="tab"`/`tablist`** (بتحتاج تنقّل بالأسهم = سلوك ما انطلب).
  7. اختبار جديد `tests/harness/t_web_x01_site_a11y.js` (القبول).
- ممنوع:
  - لا تلمس `gmt-core.js`/`sw.js`/`gmt-config.js` ولا أيّ `?v=` ولا `VERSION`.
  - لا تغيّر ids ولا أسماء الدوالّ (`hSet` `hGo` `startHero` `paintBranches`) ولا نصّ ظاهر غير الـ`h1` وعلامتي `aria-label`.
  - لا تضيف `role="tablist"`/`tab` ولا تنقّل بالأسهم ولا زرّ إيقاف/تشغيل جديد.
  - لا تحوّل نقاط البانرات `<i data-i>` (`:606`) لأزرار — خارج نطاق هالتذكرة.
  - لا إيموجي ولا ألوان داكنة.
- القبول: `node tests/harness/t_web_x01_site_a11y.js` (**٩ فحوص**):
  1. مصدر `site.html` فيه قاعدة `.sr:focus`.
  2. بالمتصفّح (كمبيوتر ١٢٨٠): عدد `h1` = ١ وهو داخل `main#main` ونصّه غير فاضي.
  3. `main#main` عنده `tabindex="-1"`.
  4. ضغطة `Tab` أولى ⇐ العنصر النشط = رابط `.sr` وعرضه المرسوم > ٥٠px.
  5. (تجهيز: شريحتان بـ`hero_slides` بالقاعدة الوهمية بنمط `t_site_legacy_links.js:7` (انسخ حقول الشريحة)) **مع `pg.emulateMedia({reducedMotion:'reduce'})` ثمّ `reload` ثمّ انتظار ٧٫٥ث** ⇐ الشريحة `.slide.on` ما تغيّرت (فهرسها ٠).
  6. **ضابط (تحكّم):** نفس التجهيز بلا reduced-motion ⇐ بعد ٧٫٥ث الشريحة `.slide.on` تغيّرت (يثبت إنّ الفحص ٥ مو فاضي).
  7. بلا reduced-motion: تركيز على `.h-dot` الأوّل ثمّ انتظار ٧٫٥ث ⇐ الشريحة ما تغيّرت (focusin بيوقف).
  8. مصدر `paintBranches` (من `function paintBranches` ≈١٥٠٠ حرف) فيه `aria-pressed` مرّتين و`#bt-tabs` فيه `role="group"`.
  9. بلا أخطاء JS (`errs` بعد تصفية `/Failed to load|status of|AudioContext|favicon/`).
  + **لازم تنجح بلا تعديل:** `t_site.js` · `t_site2.js` · `t_site3.js` · `t_site_hero_mobile.js` · `t_site_banner.js` · `t_site_banner_ratio.js` · `t_site_legacy_links.js` · `t_site_seo.js` · `t_customer_portal.js` · `t_selfcheck_site.js` · `t_no_dark.js`.
- المزالق:
  - `.sr` بيُستعمل بمكانين (رابط التخطّي والـ`h1`) — الـ`:focus` ما بيأثّر على الـ`h1` (مو قابل للتركيز) بس لا تعطيه `tabindex`.
  - `t_site_legacy_links.js` بيحصي الروابط `a[href]` — ما تضيف أيّ رابط جديد بالصفحة.
  - `startHero()` بتنادى من `hSet` بعد كلّ تنقّل يدوي ⇐ مع `RM` الـ`return` المبكّر بيمنع إعادة التشغيل (المطلوب).
  - بالفحص ٥/٦/٧ استعمل `waitForTimeout(7500)` (المؤقّت ٦٥٠٠ms) وقارن **فهرس** `.slide.on` مو لونها.
  - أيّ تغيير بنصّ `<title>` أو الوصف بيكسر `t_site_seo.js`.

### WEB-X02
- منجز: ✅ ٢٤ ك١ · الجلسة A2 · `t_web_x_public`
- العنوان: صفحة تتبّع الشحنة العامّة — السماح بتكبير الصفحة · ربط التسمية بحقل البحث · اسم لزرّ البحث · ميتا SEO
- كلام المالك: «تحسين محركات البحث SEO وسرعة الموقع وإمكانية الوصول.» (م-A1592 · 12 ك١ 2026) · الخطّة: `حسب_الأداة.md` WEB-D03 «بوّابة عملاء موحّدة (تتبّع + كفالة + متجر + توظيف)» — هالصفحة هي واجهتها العامّة للتتبّع.
- الملفّات: `track_order.html` (وبس) · `tests/harness/t_web_x02_track_a11y.js` (جديد)
- للقراءة: `sitemap.xml` (فيه `track_order.html` ⇐ الـcanonical لازم يطابقه) · `tests/harness/t_site_seo.js` (نمط فحص الميتا) · `tests/harness/t_customer_portal.js` · `gmt-road.js` · `gmt-launch.js` · `t_site_legacy_links.js` · `t_ord_f46_trackfix.js` · `t_eu_track_link.js` · `t_intro_gate.js` · `t_launch_intro.js` · `t_public_no_update_bar.js`
- الوضع الحالي (متحقَّق):
  - `track_order.html:10`: `<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">` ⇐ **بيمنع الزبون ضعيف النظر من تكبير الصفحة** (WCAG 1.4.4).
  - `:11` `<title>GMT | تتبع الشحنة</title>` — وما في `description` ولا `canonical` ولا `og:*` (الصفحة موجودة بـ`sitemap.xml`).
  - `:253` `<label class="block …">أدخل رقم الشحنة أو الجوال</label>` **بلا `for`** ⇐ مو مربوطة بالحقل `<input id="searchInput">` `:255`.
  - `:256` زرّ البحث `<button onclick="searchOrder()" id="searchBtn">` فيه أيقونة `<i data-lucide="search">` بس ⇐ بلا اسم لقارئ الشاشة.
- للجلسة: لا
- الحجم: ص (≈١٥ سطر)
- الخطوات:
  1. سطر ١٠: احذف `, maximum-scale=1.0, user-scalable=no` ⇐ `content="width=device-width, initial-scale=1.0"`. **لا تغيّر أحجام الخطوط ولا الحقول** (آيفون بيكبّر الحقول <16px تلقائياً أصلاً بغضّ النظر).
  2. بعد سطر `<title>` (`:11`) زيد بالترتيب:
     - `<meta name="description" content="تتبّع شحنتك لدى جنرال ميديا تك: أدخل رقم الشحنة أو رقم الجوال لمعرفة حالة طلبك ومكان وصوله.">`
     - `<link rel="canonical" href="https://general-media-tech.github.io/system__V/track_order.html">`
     - `<meta name="robots" content="index,follow">`
     - `<meta property="og:type" content="website">` · `<meta property="og:site_name" content="General Media Tech">` · `<meta property="og:locale" content="ar_AR">` · `<meta property="og:title" content="GMT | تتبع الشحنة">` (نفس `<title>` حرفياً) · `<meta property="og:description" content="…">` (نفس نصّ الوصف حرفياً) · `<meta property="og:url" content="https://general-media-tech.github.io/system__V/track_order.html">` · `<meta property="og:image" content="https://general-media-tech.github.io/system__V/gmt-icon-512.png">` · `<meta name="twitter:card" content="summary">`.
  3. `:253` غيّر `<label class="block …">` ⇐ `<label for="searchInput" class="block …">` (باقي الصفوف كما هي).
  4. `:256` زيد على الزرّ `type="button" aria-label="بحث عن الشحنة"` (باقي الصفات كما هي).
  5. اختبار جديد `tests/harness/t_web_x02_track_a11y.js`.
- ممنوع:
  - لا تعدّل `<title>` ولا `<meta name="theme-color">` ولا `lib/*` ولا `@import` الخطّ.
  - لا تلمس منطق البحث (`searchOrder`) ولا ids ولا الانترو (`gmt-road.js`/`gmt-launch.js`).
  - لا `noindex` (الصفحة بالـsitemap).
  - لا إيموجي · لا أرقام تتبّع حقيقية بالاختبار.
- القبول: `node tests/harness/t_web_x02_track_a11y.js` (**٨ فحوص**):
  1. `meta[name=viewport]` ما فيه `user-scalable` ولا `maximum-scale`.
  2. `meta[name=description]` موجود وغير فاضي وبلا إيموجي.
  3. `link[rel=canonical]` = `https://general-media-tech.github.io/system__V/track_order.html` **ومطابق لقيمة `<loc>` لـtrack_order بـ`sitemap.xml`** (اقرأه بـ`fs`).
  4. `og:title` = `<title>` حرفياً · `og:url` = الـcanonical · `og:image` موجود.
  5. `label[for="searchInput"]` موجود وبيشير لعنصر `input#searchInput`.
  6. `#searchBtn` عنده `aria-label` غير فاضي.
  7. بالمتصفّح (`H.open('track_order.html', {w:390, wait:3000})`): بلا طفح أفقي `scrollWidth <= innerWidth`.
  8. بلا أخطاء JS (تصفية `/Failed to load|status of|AudioContext|favicon/`).
  + **لازم تنجح بلا تعديل:** `t_customer_portal.js` · `t_site_legacy_links.js` · `t_ord_f46_trackfix.js` · `t_eu_track_link.js` · `t_intro_gate.js` · `t_launch_intro.js` · `t_public_no_update_bar.js`.
- المزالق:
  - الانترو بيعرض شاشة «المس للمتابعة» — `H.open` (الافتراضي `notap`) بيتخطّاها؛ لا تفتح الصفحة بـchromium مباشرة.
  - `lucide` بيستبدل `<i data-lucide>` بـ`<svg>` بعد التحميل — الـ`aria-label` على **الزرّ** مو على الأيقونة.
  - الوصف بالفصحى المكتوبة فوق حرفياً — ما تعيد صياغته ولا تضيف وعود (مثل «لحظياً»).

### WEB-X03
- منجز: ✅ ٢٤ ك١ · الجلسة A2 · `t_web_x_public`
- العنوان: المتجر العامّ — نصّ بديل (`alt`) لصور المنتجات والعروض الناقصة · canonical + robots
- كلام المالك: «تحسين محركات البحث SEO وسرعة الموقع وإمكانية الوصول.» (م-A1592 · 12 ك١ 2026) · بالخطّة: `SEO للموقع: meta description + وسوم og:` (`docs/أرشيف_المالك/٦_خطة_التنفيذ.md:2252`) — الوصف وـog موجودين بـ`store.html` وناقص canonical.
- الملفّات: `store.html` (وبس) · `tests/harness/t_web_x03_store_alt.js` (جديد)
- للقراءة: `store.html:1428` (`gmtThumbAttrs`) · `store.html:612` (`escHtml`) · `tests/harness/t_site_seo.js` (نمط) · `tests/harness/t_store_gallery.js` · `site.html` · `t_store_compare.js` · `t_store_inv_images.js` · `t_store_intro.js` · `t_price_store_sync.js`
- الوضع الحالي: بعد جرد كلّ وسم `<img` بالملفّ (٢٧ سطراً فيه `<img`) **٧ قوالب JS بلا خاصّية `alt` أصلاً** ⇐ قارئ الشاشة بيقرا اسم الملفّ، والمحرّكات بلا نصّ:
  - `:1700` صورة صفّ السلّة (`item.images[0]` · الاسم مكتوب جنبها `:1703`) — `<img ${gmtThumbAttrs(item.images[0])} class="w-full h-full object-contain img-blend">`
  - `:1927` صورة سطر الفاتورة المطبوعة (`item.images[0]` · الاسم جنبها)
  - `:2100` و`:3651` صورة بطاقة العرض (`offer.images?.[0]||offer.image` · العنوان `offer.title||'عرض مميز'` جنبها `:2105`/`:3656`)
  - `:2132` شريحة صور تفصيل العرض (`images.map((img,i)=>…`) داخل دالّة بها `offer` (`:2145` بيستعمل `offer.title`)
  - `:2728` بطاقة نتيجة البحث (`prod`، الاسم جنبها)
  - `:3000` بطاقة «منتجات مشابهة» (`sp`، الاسم جنبها)
  - (وسم `<img src="">` بـ`:377` **ليس وسماً فعلياً** — هو داخل تعليق HTML؛ تجاهله.)
  - الـ`<head>`: `:17` `og:url` · `:18` `og:image` · `:19` `twitter:card` — **ما في `rel="canonical"` ولا `name="robots"`**.
- للجلسة: لا
- الحجم: ص (≈١٢ سطر)
- الخطوات:
  1. **صور بجنبها نصّ الاسم (زخرفيّة — تتكرّر معلومتها ⇐ `alt=""` فاضي مقصود):** `:1700` · `:1927` · `:2728` · `:3000` ⇐ زيد `alt=""` للوسم.
  2. **صور العروض (الصورة هي المحتوى):** `:2100` · `:3651` ⇐ زيد `alt="${escHtml(offer.title||'عرض مميز')}"`. `:2132` ⇐ زيد `alt="${escHtml(offer.title||'عرض مميز')}"` أيضاً (الشريحة داخل نفس قالب `offer`). ⚠️ `escHtml` موجودة `:612` (تهريب الاقتباس مهم داخل خاصّية).
  3. بعد `:19` (`twitter:card`) زيد: `<link rel="canonical" href="https://general-media-tech.github.io/system__V/store.html">` و`<meta name="robots" content="index,follow,max-image-preview:large">` (نفس صيغة `site.html:22-23`).
  4. اختبار جديد `tests/harness/t_web_x03_store_alt.js`.
- ممنوع:
  - لا تغيّر `<title>` ولا `og:title` (نصّ ظاهر — بند تاني للمالك) ولا `description`.
  - لا تلمس `gmtThumbAttrs` ولا `gmtImgRetry` ولا ترتيب الخاصّيات (`src`/`data-orig`/`loading`/`onerror` بتنتجهم الدالّة).
  - لا تغيّر `alt=""` الموجودة أصلاً (`:1248` `:2774` `:2906` `:2957` `:3176` — صور بأزرار فيها نصّ).
  - لا تضيف `width/height` ولا `fetchpriority` ولا أيّ تغيير أداء بهالتذكرة.
  - المتجر ملفّ ٤٠٥KB — **ما تعيد كتابته كاملاً**؛ سلّم الملفّ كاملاً بعد تعديل مواضعه السبعة فقط.
- القبول: `node tests/harness/t_web_x03_store_alt.js` (**٦ فحوص**):
  1. (`fs` ثابت) استخرج كلّ وسم `<img` بمصدر `store.html` بعد حذف تعليقات `<!-- … -->`، وانهِ الوسم عند أوّل `>` **خارج** `${ … }` ولا يسبقه `=`؛ ⇐ **ولا وسم بلا `alt=`** (قبل التعديل: ٧ فاشلة).
  2. الوسوم الثلاثة للعروض (`offer.images`) فيها `alt="${escHtml(` (مطابقة نصّية).
  3. وسوم السلّة/الفاتورة/البحث/المشابهة الأربعة فيها `alt=""`.
  4. `<head>` فيه `rel="canonical"` = `https://general-media-tech.github.io/system__V/store.html` **ومطابق لـ`<loc>` المتجر بـ`sitemap.xml`**.
  5. `<head>` فيه `name="robots"` يبدأ بـ`index,follow`.
  6. حيّ: `H.open('store.html', {w:390, wait:4000})` بلا أخطاء JS (تصفية `/Failed to load|status of|AudioContext|favicon/`).
  + **لازم تنجح بلا تعديل:** `t_store_gallery.js` · `t_store_compare.js` · `t_store_inv_images.js` · `t_store_intro.js` · `t_site_seo.js` · `t_price_store_sync.js`.
- المزالق:
  - الفحص ١ لازم يتعامل مع `>` داخل `=>` وداخل `${…}` (مثل `item.images?.[0]?…`) — اتبع شرط «أوّل `>` خارج `${}` ولا يسبقه `=`».
  - `escHtml(x)` = `GMTUtil.esc` ⇐ بتحتاج `gmt-core.js` محمّل (محمّل أصلاً بالصفحة).
  - الصور بـ`gmtThumbAttrs` فيها `onerror` بيستبدل الوسم — ما تحطّ `alt` داخل `onerror`.

### WEB-X04
- منجز: ✅ ٢٤ ك١ · الجلسة A2 · `t_web_x_public`
- العنوان: صفحة `404.html` للموقع (GitHub Pages بتعرضها تلقائياً لأيّ رابط غلط) — عربية فصحى + روابط للصفحات الرئيسية
- كلام المالك: «تحسين محركات البحث SEO وسرعة الموقع وإمكانية الوصول.» (م-A1592 · 12 ك١ 2026) · الخطّة: `حسب_الأداة.md ≈٤٣٥٥` «④ مضادّ: 301 · Schema · هاتف · **صفحة 404**» + `tests/harness/t_site_legacy_links.js:1` (الروابط القديمة كانت «٤٠٤ على GitHub Pages» ولا صفحة تستقبل الزائر).
- الملفّات: `404.html` (جديد) (**جديد** — جذر المستودع بجنب `site.html`) · `tests/harness/t_web_x04_404.js` (جديد)
- للقراءة: `site.html:22-23` (canonical/robots) · `site.html:48-51` (ألوان/تركيز) · `sitemap.xml` · `tests/harness/t_no_dark.js:1-3` (النظام فاتح فقط) · `tests/harness/sweep.js:9` (بيمسح كلّ `*.html` فيشمل الصفحة الجديدة) · `ابق_على_اطلاع.html` · `store.html` · `track_order.html` · `search.html` · `t_assets_versions.js` · `t_site_seo.js`
- الوضع الحالي: `ls 404.html` ⇐ غير موجود. أيّ رابط غلط على `general-media-tech.github.io/system__V/…` بيعطي صفحة GitHub الافتراضية الإنجليزية بلا هوية ولا طريق للرجوع.
- للجلسة: لا (إضافة الملفّ الجديد إلى `sw.js` precache **لا لزوم لها** — GitHub Pages بتخدمه مباشرة)
- الحجم: ص (≈٥٥ سطر ملفّ جديد)
- الخطوات:
  1. `404.html` **ملفّ مستقلّ تماماً** (`<!DOCTYPE html><html lang="ar" dir="rtl">`): `<meta charset>` · `<meta name="viewport" content="width=device-width, initial-scale=1.0">` · `<title>الصفحة غير موجودة — General Media Tech</title>` · `<meta name="robots" content="noindex,follow">` · `<meta name="theme-color" content="#ffffff">` · `<link rel="icon" href="https://general-media-tech.github.io/system__V/favicon.ico">`. **كلّ CSS داخل `<style>` وبلا `<script>` أبداً وبلا `@import`/خطوط خارجية** (خطّ النظام: `font-family: Cairo, 'Segoe UI', Tahoma, system-ui, sans-serif` كما `ابق_على_اطلاع.html`).
  2. **كلّ الروابط والصور مطلقة** بالأساس `https://general-media-tech.github.io/system__V/` (الصفحة بتُخدَّم من مسارات عميقة مجهولة ⇒ أيّ مسار نسبي بينكسر).
  3. الجسم (ألوان فاتحة: خلفية `#fff` · نصّ `#111` · أحمر الهوية `#D5001C` · `max-width:560px` بالوسط):
     - شعار `<img src="https://general-media-tech.github.io/system__V/logo.png" alt="General Media Tech" height="48">`.
     - رقم `404` كبير بـ`aria-hidden="true"`.
     - `<h1>` نصّه: **«الصفحة غير موجودة»**.
     - فقرة: **«الرابط الذي فتحته غير صحيح أو لم يعد متاحاً. يمكنك المتابعة من إحدى الصفحات التالية.»**
     - قائمة روابط (`<nav aria-label="صفحات مقترحة">` فيها `<a>` كأزرار كبيرة ≥٤٤px ارتفاعاً): **«الموقع الرسمي»** ⇐ `…/site.html` · **«المتجر الإلكتروني»** ⇐ `…/store.html` · **«تتبّع طلبك»** ⇐ `…/track_order.html` · **«التحقّق من الكفالة»** ⇐ `…/search.html`.
     - `:focus-visible{outline:3px solid rgba(213,0,28,.45);outline-offset:2px}` (نفس `site.html:51`).
  4. **ولا إيموجي** ولا `prefers-color-scheme` ولا `position:fixed` ولا أزرار عائمة.
  5. اختبار جديد `tests/harness/t_web_x04_404.js`.
- ممنوع:
  - لا `<script>` ولا اتصال بقاعدة ولا `gmt-core.js`/`gmt-config.js`/أيّ `gmt-*.js` (الصفحة ثابتة بالكامل).
  - لا تضيف `404.html` للـ`sitemap.xml` (ولا تعدّل `sitemap.xml`).
  - لا روابط نسبية ولا `<base>`.
  - لا أرقام هاتف/واتساب ولا بريد.
  - لا صياغة عامّية/إيموجي (واجهة زبون: فصحى بلا إيموجي — نمط P15).
- القبول: `node tests/harness/t_web_x04_404.js` (**١٠ فحوص**):
  1. (`fs`) الملفّ موجود بجذر المستودع وفيه `<html lang="ar" dir="rtl">`.
  2. `meta[name=robots]` فيه `noindex`.
  3. لا `<script` ولا `@import` ولا `prefers-color-scheme` بالملفّ.
  4. كلّ `href` و`src` بالملفّ يبدأ بـ`https://general-media-tech.github.io/system__V/`.
  5. كلّ رابط من الأربعة (`site.html` `store.html` `track_order.html` `search.html`) **موجود فعلاً بالمستودع** (`fs.existsSync` بعد حذف الأساس).
  6. لا إيموجي (`/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u`).
  7. `404.html` **غير موجودة** بقائمة `<loc>` بـ`sitemap.xml`.
  8. حيّ: `H.open('404.html', {w:360, wait:800})` ⇐ `<h1>` نصّه «الصفحة غير موجودة» وبلا طفح أفقي (`scrollWidth <= innerWidth`).
  9. حيّ: لون خلفية `body` فاتح (متوسّط القنوات الثلاث > 200) — نمط `t_no_dark.js`.
  10. حيّ: بلا `pageerror` (أخطاء `Failed to load resource` للشعار الخارجي مسموحة — الـharness بيحجب المضيفات الخارجية).
  + **لازم تنجح بلا تعديل:** `node tests/harness/syntax.js` · `t_no_dark.js` · `t_assets_versions.js` · `t_site_seo.js` (يقرا `sitemap.xml`).
- المزالق:
  - `t_no_dark.js` وـ`sweep.js` بيعدّوا كلّ `*.html` بالمستودع — الصفحة الجديدة لازم تنجح بيهم (فاتحة · بلا طفح · بلا إيموجي).
  - GitHub Pages بيخدم `404.html` من **جذر** المستودع؛ لو سمّيته غير هيك ما بيشتغل (الاسم بالأرقام اللاتينية `404.html` بالضبط).
  - الـharness بيرجّع ٤٠٤ للصور الخارجية — عادي، ما تحاول تحمّل الشعار نسبياً عشان الاختبار.

### WEB-X05
- منجز: ✅ ٢٤ ك١ · الجلسة A2 · `t_web_x_public`
- العنوان: بوّابة التوظيف — ربط كلّ عنوان سؤال بحقله (`aria-labelledby` / `for`) + `aria-required` + ميتا SEO
- كلام المالك: «تحسين محركات البحث SEO وسرعة الموقع وإمكانية الوصول.» (م-A1592 · 12 ك١ 2026) · الخطّة: `حسب_الأداة.md` WEB-D03 «دمج التوظيف» (بوّابة عملاء موحّدة تشمل `hiring.html`).
- الملفّات: `hiring.html` (وبس) · `tests/harness/t_web_x05_hiring_labels.js` (جديد)
- للقراءة: `hiring.html:1038-1190` (`stepHtml`) · `hiring.html:842` (`STEPS`) · `hiring.html:1188` (`bindStepEvents` — ما تعدّله) · `tests/harness/t_hiring_counters.js` (نمط) · `sitemap.xml` · `t_public_no_update_bar.js` · `t_customer_portal.js` · `t_no_dark.js` · `t_emoji.js`
- الوضع الحالي (متحقَّق):
  - `stepHtml(step)` `:1038` بيبدأ بـ`<div class="q-label">${step.label}…</div>` `:1040` — **`div` مو `label`** ⇐ ولا حقل مربوط بسؤاله لقارئ الشاشة (٠ مرّة `aria-labelledby`/`for` بالملفّ).
  - الحقول المنتجة: `text :1047` · `number :1050` · `location` (مدخلان `…-gov` `:1057` و`…-city` `:1064`) · `contact` (`…-phone` `:1073` و`…-email` `:1077`) · `select :1087` · `social` (`…-link` `:1119`) · `textarea :1134` · `typingtest` (`#typingInput` `:1167`) · `referral` (`…-other` `:1178`). والـ`<label class="field-label">` الأربعة (`:1056 :1063 :1072 :1076`) **بلا `for`**.
  - الـ`<head>`: `:10` `<title>` · `:11` `description` موجود · **ما في `canonical` ولا `og:*` ولا `robots`** (الصفحة بـ`sitemap.xml`).
- للجلسة: لا
- الحجم: وسط (≈٥٠ سطر تغيير)
- الخطوات:
  1. `:1040` ⇐ أعطِ الـ`q-label` معرّفاً: `<div class="q-label" id="ql-${step.id}">…` (باقي المحتوى كما هو).
  2. لكلّ حقل «سؤال واحد» ضيف على الوسم: `aria-labelledby="ql-${step.id}"` وإذا `step.required` ⇐ `aria-required="true"` (استعمل تعبيراً شرطياً: `${step.required ? ' aria-required="true"' : ''}`). الأماكن: `text :1047` · `number :1050` · `select :1087` · `textarea :1134` · `typingtest` (`#typingInput` `:1167` — بلا `aria-required`) · `social` link input `:1119` · `referral` other `:1178` (هدول الاتنين `aria-labelledby` بس).
  3. الحقول المركّبة (عنوانها العامّ `q-label` + تسميات فرعية): اربط التسميات الأربع بـ`for` على ids الحقول: `:1056` ⇐ `for="input-${step.id}-gov"` · `:1063` ⇐ `for="input-${step.id}-city"` · `:1072` ⇐ `for="input-${step.id}-phone"` · `:1076` ⇐ `for="input-${step.id}-email"`؛ وضيف `aria-required="true"` على `…-phone` `…-gov` `…-city` فقط إذا `step.required`.
  4. بالـ`<head>` بعد `:11` (`description`) زيد: `<link rel="canonical" href="https://general-media-tech.github.io/system__V/hiring.html">` · `<meta name="robots" content="index,follow">` · `<meta property="og:type" content="website">` · `og:site_name` = `General Media Tech` · `og:locale` = `ar_AR` · `og:title` = نفس `<title>` حرفياً · `og:description` = نفس `description` حرفياً · `og:url` = الـcanonical · `og:image` = `https://general-media-tech.github.io/system__V/gmt-icon-512.png` · `<meta name="twitter:card" content="summary">`.
  5. اختبار جديد `tests/harness/t_web_x05_hiring_labels.js`.
- ممنوع:
  - لا تغيّر أيّ `id` موجود (`input-…` `group-…` `typingInput` …) ولا `bindStepEvents` ولا منطق التقييم/الحفظ.
  - لا تغيّر نصّ أيّ سؤال/تسمية/placeholder ولا تضيف `title` جديد.
  - لا تحوّل `div.switch`/`.pill`/`.check-item`/`.scale-opt` لعناصر قابلة للتركيز (بتحتاج منطق لوحة مفاتيح = خارج النطاق).
  - لا `JobPosting`/JSON-LD (بيتطلّب بيانات وظائف حقيقية).
  - لا تلمس الانترو ولا العدّادات (`t_hiring_counters.js` يحميهم).
- القبول: `node tests/harness/t_web_x05_hiring_labels.js` (**٧ فحوص**):
  1. `H.open('hiring.html', {w:1100, wait:2500})` ثمّ `page.evaluate`: لكلّ `s` من `STEPS` ⇐ `stepHtml(s)` (دالّة وـ`STEPS` عامّتان بالصفحة؛ لفّ كلّ استدعاء بـ`try/catch` وسجّل الخطوات اللي رمت) ⇒ حلّل الناتج بـ`DOMParser` وحقّق: **كلّ `input` (غير `file`/`hidden`) و`select` و`textarea`** إمّا له `label[for=id]` أو `aria-labelledby` يشير لـid موجود بنفس الناتج (أو `aria-label`).
  2. عدد الخطوات المفحوصة فعلاً ≥ ٨ أنواع مختلفة (`new Set(types).size >= 8`) — يثبت إنّ الفحص ١ مو فاضي.
  3. لكلّ `step.required` من نوع `text|number|select|textarea` ⇐ الحقل عنده `aria-required="true"`.
  4. الـ`label.field-label` الأربع (خطوتا `location` و`contact`) كلّها عندها `for` يطابق id حقل موجود.
  5. `<head>`: `canonical` = `https://general-media-tech.github.io/system__V/hiring.html` **ومطابق لـ`<loc>` التوظيف بـ`sitemap.xml`**.
  6. `og:title` = `<title>` و`og:description` = `description` حرفياً · `og:image` موجود.
  7. بلا أخطاء JS (تصفية `/Failed to load|status of|AudioContext|favicon/`).
  + **لازم تنجح بلا تعديل:** `t_hiring_counters.js` · `t_public_no_update_bar.js` · `t_customer_portal.js` · `t_no_dark.js` · `t_emoji.js`.
- المزالق:
  - `step.label` و`step.placeholder` بيدخلوا HTML خام بالقالب — **لا تغيّر ولا تهرّب** (مو بندك).
  - `val?.value` الفاضي ما لازم يكسر؛ أضف الخاصّيات **خارج** تعابير `${val…}`.
  - الخطوات اللي بلا حقل نصّي (`choice` `scale` `multicheck` `file`) **خارج** النطاق — الفحص ١ بيتجاهلها طبيعياً.
  - `typingtest` عنده حالتين (قبل/بعد) — `#typingInput` ما بيظهر إلا قبل الإنهاء؛ الفحص بيتعامل مع غيابه.
  - الصفحة بالـ`sitemap.xml` ⇒ لا `noindex`.

### WEB-X06
- منجز: ✅ ٢٤ ك١ · الجلسة A2 · `t_web_x_public`
- العنوان: صفحة البحث عن الكفالة العامّة — السماح بالتكبير · ربط التسمية بالحقل · أسماء للأزرار الأيقونية · دور حوار لنافذة «أنواع الكفالات» · ميتا SEO
- كلام المالك: «تحسين محركات البحث SEO وسرعة الموقع وإمكانية الوصول.» (م-A1592 · 12 ك١ 2026) · الخطّة: `حسب_الأداة.md` WEB-D03 «بوّابة عملاء موحّدة (تتبّع + كفالة + …)» — `search.html` هي الواجهة العامّة للكفالة (بالـ`sitemap.xml`).
- الملفّات: `search.html` (وبس) · `tests/harness/t_web_x06_search_a11y.js` (جديد)
- للقراءة: `search.html:98-120` · `search.html:136-142` · `search.html:233-248` (`openWarrantyModal`/`closeWarrantyModal`) · `tests/harness/t_compat_search.js` · `sitemap.xml` · `guarantee.html` · `t_site.js` · `t_site_legacy_links.js` · `t_customer_portal.js` · `t_public_no_update_bar.js`
- الوضع الحالي (متحقَّق):
  - `search.html:9`: `<meta name="viewport" … maximum-scale=1.0, user-scalable=no">` ⇐ يمنع التكبير.
  - `:10` `<title>Canon General Media Tech - البحث عن الكفالة</title>` — وما في `description` ولا `canonical` ولا `og:*`.
  - `:102` `<label class="block …">` (نصّها «أدخل رقم الكفالة أو رقم الفاتورة») **بلا `for`** والحقل `<input id="searchInput">` `:108`.
  - زرّ البحث `#searchBtn` `:113-115` أيقونة `<i class="fas fa-search">` بلا اسم. زرّ ✕ إغلاق النافذة `:140` (`onclick="closeWarrantyModal()"`) أيقونة `<i class="fas fa-times">` بلا اسم.
  - النافذة `#warrantyTypesModal` `:136` (`<div … class="fixed inset-0 z-50 hidden …">`) بلا `role="dialog"` ولا `aria-modal` ولا ربط بعنوانها `<h2 class="text-xl font-black text-gray-900">أنواع الكفالات</h2>` `:139`. **هي نافذة موجودة أصلاً — ما بتنبني نافذة جديدة.**
- للجلسة: لا
- الحجم: ص (≈٢٥ سطر)
- الخطوات:
  1. `:9` ⇐ احذف `, maximum-scale=1.0, user-scalable=no` ⇐ `content="width=device-width, initial-scale=1.0"`.
  2. بعد `<title>` `:10` زيد: `<meta name="description" content="تحقّق من كفالة منتجك لدى جنرال ميديا تك، الوكيل المعتمد لمنتجات Canon في سوريا: أدخل رقم الكفالة أو رقم الفاتورة لمعرفة حالة الكفالة.">` · `<link rel="canonical" href="https://general-media-tech.github.io/system__V/search.html">` · `<meta name="robots" content="index,follow">` · `og:type` `website` · `og:site_name` `General Media Tech` · `og:locale` `ar_AR` · `og:title` = نفس `<title>` حرفياً · `og:description` = نفس الوصف حرفياً · `og:url` = الـcanonical · `og:image` = `https://general-media-tech.github.io/system__V/gmt-icon-512.png` · `twitter:card` `summary`.
  3. `:102` ⇐ `<label for="searchInput" class="block …">` (الباقي كما هو).
  4. `#searchBtn` `:113` ⇐ زيد `type="button" aria-label="بحث عن الكفالة"`؛ زرّ ✕ `:140` ⇐ زيد `type="button" aria-label="إغلاق"`.
  5. `#warrantyTypesModal` `:136` ⇐ زيد `role="dialog" aria-modal="true" aria-labelledby="warrantyTypesTitle"`، و`<h2>` `:139` ⇐ زيد `id="warrantyTypesTitle"`. **لا تضيف `data-gmt-modal`** (النافذة قديمة ما بتمرّ بـ`gmt-*.js`؛ `t_tool_charter` بيفحص ملفّات `gmt-*.js` بس) **ولا تضيف إغلاق بـEsc ولا فخّ تركيز** (سلوك ما انطلب).
  6. اختبار جديد `tests/harness/t_web_x06_search_a11y.js`.
- ممنوع:
  - لا تغيّر ids (`searchInput` `searchBtn` `warrantyTypesModal`) ولا أسماء الدوالّ (`searchWarranty` `openWarrantyModal` `closeWarrantyModal`) ولا منطق البحث.
  - لا تغيّر `<title>` ولا أحجام الخطوط/الحقول.
  - لا `noindex` · لا إيموجي · لا أرقام كفالة/فواتير حقيقية بالاختبار (استعمل قيماً وهميّة مثل `TEST-0001`).
  - لا تلمس `guarantee.html` (صفحة داخلية للموظفين).
- القبول: `node tests/harness/t_web_x06_search_a11y.js` (**٩ فحوص**):
  1. `meta[name=viewport]` بلا `user-scalable` ولا `maximum-scale`.
  2. `meta[name=description]` غير فاضي وبلا إيموجي.
  3. `canonical` = `https://general-media-tech.github.io/system__V/search.html` ومطابق لـ`<loc>` `search.html` بـ`sitemap.xml`.
  4. `og:title` = `<title>` · `og:url` = canonical · `og:image` موجود.
  5. `label[for="searchInput"]` موجود ويشير لـ`input#searchInput`.
  6. `#searchBtn` عنده `aria-label` غير فاضي.
  7. `#warrantyTypesModal`: `role="dialog"` و`aria-modal="true"` و`aria-labelledby` يشير لعنصر موجود نصّه «أنواع الكفالات»؛ وزرّ ✕ (`button[onclick="closeWarrantyModal()"]` الأوّل) عنده `aria-label`.
  8. حيّ: `H.open('search.html', {w:390, wait:3000})` ثمّ تنفيذ `openWarrantyModal()` ثمّ `closeWarrantyModal()` ⇐ النافذة بتظهر ثمّ بتختفي (الصنف `hidden`) كما قبل، وبلا طفح أفقي.
  9. بلا أخطاء JS (تصفية `/Failed to load|status of|AudioContext|favicon/`).
  + **لازم تنجح بلا تعديل:** `t_compat_search.js` · `t_site.js` · `t_site_legacy_links.js` (`/warranty ⇒ search.html`) · `t_customer_portal.js` · `t_public_no_update_bar.js` · `t_tool_charter.js`.
- المزالق:
  - `class="hidden"` من Tailwind بيخفي النافذة؛ ما تضيف `aria-hidden` ثابتة (بتحتاج تبديل بالدوالّ = تعديل منطق).
  - الوصف مكتوب فوق حرفياً — ما تضيف «لحظياً/مجاناً/أفضل» ولا وعود.
  - `t_compat_search.js` بيستعمل `#searchInput` — سلّم الحقل بنفس الـid والـclasses.
