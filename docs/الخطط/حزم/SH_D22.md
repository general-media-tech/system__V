> ✅ **مسكّرة (A2 · ٢٣ ك١ · seq 2554):** `t_handlers_exist` بيفحص كلّ الأزرار سوا بلا متصفّح ⇒ ما عاد في لزوم لـ٢١ ملفّ reach. **ما عاد تنبعت لبرّا.**

# حزمة SH-D22 — الجولة الثانية لاختبار «الزرّ يفعل شيء»: وصول الأزرار المخفيّة والديناميكية — (Claude العادي / GPT)

> السياق: بعد SH-D21 (٢٢ ملفّ `t_btn_*`) التغطية الساكنة ٣٧٫٧٪ (٨٢٦ من ١٣٢٥ زرّ). المعايرة الحيّة (`data/btn_calib/SH-D21*.json`) بتقول: **١٦٢ زرّ آمن «مخفي»** (موجود بالصفحة بس مخفي) و**٢٣٨ «ديناميكي»** (بينبني بعد بيانات/حالة). الاختبارات الموجودة بتنقر المرئي بس.
> **الآلية الجديدة (جاهزة ومجرَّبة — نُشرت ٢٠ ك١):** `tests/harness/_btn_audit.js` بيحمّل (إن وُجد) `tests/harness/reach/<المهمّة>.js` ⇒ لكلّ زرّ مخفي دالّة `async (pg) => {…}` بتظهّره قبل النقر. أثناء الوصول **كلّ كتابة (POST/PATCH/PUT/DELETE) = فشل** («reach يكتب»). مثال مجرَّب: `tests/harness/reach/SH-D21a.js` (زرّ «طباعة ملصقات»: مغطّى — النقرات ٥⇒٦).
> **شغلك:** كتابة ملفّ `reach/<المهمّة>.js` واحد لكلّ تذكرة. **ما بتقدر تشغّله (Chromium)** — الجلسة بتشغّله وبترجّع لك أيّ فشل لتصلّحه (حلقة تشغيل). سجّل بالتقرير لكلّ زرّ: «كتبته — ما فحصته».
> **ثلاثة أسباب لإخفاء الزرّ (شخّص كلّ زرّ بقراءة الصفحة — لا تخمّن):**
> ① **حاوية مسكّرة** (نافذة/ورقة/تبويب/وضع): افتحها بدالّة الصفحة نفسها بـ`pg.evaluate(() => openXxx())` — الدالّة اسمها بحقل `fn`/`src` أدناه أو ابحث بالصفحة عن `id` الحاوية.
> ② **CSS لشاشة معيّنة** (`display:none` بـ`@media`): `await pg.setViewportSize({width:390,height:844})` (الاختبار بيرجّع الحجم الأصلي قبل الزرّ التالي).
> ③ **إخفاء inline بشرط** (`style="display:none"` + `data-needs-file=…`/`data-admin`/دور/وضع): اكشفه بالـDOM `b.style.display=''` أو فعّل الشرط (وضع التعديل مثلاً) — **بدون** نقر ولا كتابة.
> **الديناميكي (absent):** غالباً بيتبنى بدالّة (`src.fn`) من بيانات: استدعِ الدالّة بـ`pg.evaluate` بعد زرع بيانات الـmock (`H.call('/rest/v1/<جدول>', rows)` — الاختبار الأصلي بيزرع `H.seed()`)؛ إذا ما نفع بسهولة اتركه بتعليق `// تعذّر: <السبب>` ولا تعلّق بيه.
> **ممنوع:** نقر أيّ زرّ داخل دالّة الوصول (النقر للمدقّق) · استدعاء دالّة بتكتب (save/delete/send…) · أيّ شبكة خارجية · لمس الصفحات أو `_btn_audit.js` · الأزرار الخطرة (ما بتنضغط أصلاً).
> **القبول لكلّ تذكرة:** (١) الملفّ `module.exports = { '<صفحة>.html': { '<نصّ الزرّ بالضبط>': async (pg) => {…} } }` وكلّ مفتاح مطابق حرفياً لنصّ من القائمة (٢) كلّ دالّة ≤ ٨ أسطر ومعلَّقة بالسبب (١/٢/٣) (٣) `node -e "require('./tests/harness/reach/<المهمّة>.js')"` يحمّل بلا خطأ — فاحصه لو عندك Node (٤) تقرير: عدد الأزرار اللي كتبت لها وصول / اللي تعذّر + السبب.
> **ممنوع بكلّ البنود:** `sw.js` · `gmt-core.js` · `gmt-config.js` · رفع VERSION · أرقام/أسماء حقيقية.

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

| الرمز | يغطّي | الملفّ (جديد) | مخفي | ديناميكي |
|---|---|---|---|---|
| SH-D22a | SH-D21a (t_btn_inventory_a.js) | `tests/harness/reach/SH-D21a.js` | 21 | 1 |
| SH-D22b | SH-D21b (t_btn_inventory_b.js) | `tests/harness/reach/SH-D21b.js` | 13 | 0 |
| SH-D22c | SH-D21c (t_btn_inventory_c.js) | `tests/harness/reach/SH-D21c.js` | 0 | 25 |
| SH-D22d | SH-D21d (t_btn_inventory_d.js) | `tests/harness/reach/SH-D21d.js` | 1 | 16 |
| SH-D22e | SH-D21e (t_btn_orders_e.js) | `tests/harness/reach/SH-D21e.js` | 13 | 1 |
| SH-D22f | SH-D21f (t_btn_orders_f.js) | `tests/harness/reach/SH-D21f.js` | 3 | 21 |
| SH-D22g | SH-D21g (t_btn_orders_g.js) | `tests/harness/reach/SH-D21g.js` | 0 | 22 |
| SH-D22h | SH-D21h (t_btn_pos_h.js) | `tests/harness/reach/SH-D21h.js` | 21 | 3 |
| SH-D22i | SH-D21i (t_btn_pos_i.js) | `tests/harness/reach/SH-D21i.js` | 16 | 7 |
| SH-D22j | SH-D21j (t_btn_pos_j.js) | `tests/harness/reach/SH-D21j.js` | 1 | 23 |
| SH-D22k | SH-D21k (t_btn_admin_pos_k.js) | `tests/harness/reach/SH-D21k.js` | 0 | 14 |
| SH-D22l | SH-D21l (t_btn_admin_pos_l.js) | `tests/harness/reach/SH-D21l.js` | 0 | 16 |
| SH-D22m | SH-D21m (t_btn_admin_pos_m.js) | `tests/harness/reach/SH-D21m.js` | 0 | 16 |
| SH-D22n | SH-D21n (t_btn_purchase_n.js) | `tests/harness/reach/SH-D21n.js` | 12 | 0 |
| SH-D22o | SH-D21o (t_btn_purchase_o.js) | `tests/harness/reach/SH-D21o.js` | 6 | 11 |
| SH-D22p | SH-D21p (t_btn_center_p.js) | `tests/harness/reach/SH-D21p.js` | 16 | 2 |
| SH-D22q | SH-D21q (t_btn_admin_site_q.js) | `tests/harness/reach/SH-D21q.js` | 0 | 31 |
| SH-D22r | SH-D21r (t_btn_guarantee_r.js) | `tests/harness/reach/SH-D21r.js` | 18 | 2 |
| SH-D22s | SH-D21s (t_btn_system_tools_s.js) | `tests/harness/reach/SH-D21s.js` | 6 | 10 |
| SH-D22t | SH-D21t (t_btn_admin_sovereign_t.js) | `tests/harness/reach/SH-D21t.js` | 9 | 9 |
| SH-D22u | SH-D21u (t_btn_morning_u.js) | `tests/harness/reach/SH-D21u.js` | 2 | 4 |
| SH-D22v | SH-D21v (t_btn_misc_v.js) | `tests/harness/reach/SH-D21v.js` | 4 | 4 |

### SH-D22a
- العنوان: وصول الأزرار المخفيّة/الديناميكية لمهمّة SH-D21a (inventory.html)
- كلام المالك: س2006 «اختبار «الزرّ يفعل شيء» لـ٨٢٤ زرّ بلا اختبار (٥١ صفحة)» — الجولة الثانية للمخفي والديناميكي
- الملفّات: `tests/harness/reach/SH-D21a.js` (جديد)
- للقراءة: `tests/harness/_btn_audit.js` · `tests/harness/reach/SH-D21a.js` (المثال المجرَّب) · `tests/harness/t_btn_inventory_a.js` · `data/btn_calib/SH-D21a.json` · `tests/harness/h.js` · `inventory.html` · `labels.html`
- الحجم: و · للجلسة: لا
- الوضع الحالي: الاختبار t_btn_inventory_a.js بينقر المرئي بس؛ 21 زرّ مخفي و1 ديناميكي ما بتنقر. القائمة (من المعايرة الحيّة — النصّ بالضبط هو مفتاح الخريطة):
  - `inventory.html` · [مخفي] «الاتصال والبدء» · داخل `#supabase-config` · سلكته: `button` · المحدّد `[onclick="initSupabase()"]` · يُبنى بـ`setTimeout()` (inventory.html:2382)
  - `inventory.html` · [مخفي] «🎮 وضع التجربة المحلية» · داخل `#supabase-config` · سلكته: `button` · المحدّد `[onclick="initDemo()"]` · يُبنى بـ`setTimeout()` (inventory.html:2390)
  - `inventory.html` · [ديناميكي] «عدسة GMT — صوّر المنتج أو علبته فيجد اسمه في الجرد» · بيتبنى بـ`setTimeout()` (inventory.html:2430)
  - `inventory.html` · [مخفي] «🧐 بحاجة مراجعة» · داخل `#toolbar` · سلكته: `button` · المحدّد `#review-btn` · يُبنى بـ`invMoreFiltersSync()` (inventory.html:2688)
  - `inventory.html` · [مخفي] «📸 التصوير» · داخل `#toolbar` · سلكته: `button` · المحدّد `#photo-btn` · يُبنى بـ`setTimeout()` (inventory.html:2345)
  - `inventory.html` · [مخفي] «🔎 متصفّح المنتجات» · داخل `#toolbar` · سلكته: `button` · المحدّد `#browser-btn` · يُبنى بـ`invMoreFiltersSync()` (inventory.html:2701)
  - `inventory.html` · [مخفي] «🧾 مطابقة الجرد» · داخل `#toolbar` · سلكته: `button` · المحدّد `#reconcile-btn` · يُبنى بـ`invMoreFiltersSync()` (inventory.html:2696)
  - `inventory.html` · [مخفي] «بدون باركود» · داخل `#bulk-filter-row` · سلكته: `button` · المحدّد `[onclick="bulkSetFilter(this)"]` · يُبنى بـ`invMoreFiltersSync()` (inventory.html:2787)
  - `inventory.html` · [مخفي] «فيها باركود» · داخل `#bulk-filter-row` · سلكته: `button` · المحدّد `[onclick="bulkSetFilter(this)"]` · يُبنى بـ`invMoreFiltersSync()` (inventory.html:2788)
  - `inventory.html` · [مخفي] «مخزون منخفض ⚠️» · داخل `#bulk-filter-row` · سلكته: `button` · المحدّد `[onclick="bulkSetFilter(this)"]` · يُبنى بـ`invMoreFiltersSync()` (inventory.html:2790)
  - `inventory.html` · [مخفي] «بدون رابط متجر» · داخل `#bulk-filter-row` · سلكته: `button` · المحدّد `[onclick="bulkSetFilter(this)"]` · يُبنى بـ`invMoreFiltersSync()` (inventory.html:2791)
  - `inventory.html` · [مخفي] «فيها رابط متجر» · داخل `#bulk-filter-row` · سلكته: `button` · المحدّد `[onclick="bulkSetFilter(this)"]` · يُبنى بـ`invMoreFiltersSync()` (inventory.html:2792)
  - `inventory.html` · [مخفي] «💲 بدون سعر — تسعير» · داخل `#bulk-filter-row` · سلكته: `button` · المحدّد `[onclick="bulkSetFilter(this)"]` · يُبنى بـ`invMoreFiltersSync()` (inventory.html:2794)
  - `inventory.html` · [مخفي] «بلا مجموعة» · داخل `#bulk-filter-row` · سلكته: `button` · المحدّد `[onclick="bulkSetFilter(this)"]` · يُبنى بـ`invMoreFiltersSync()` (inventory.html:2642)
  - `inventory.html` · [مخفي] «مجموعة إضافيّة» · داخل `#bulk-bar` · سلكته: `button` · المحدّد `[onclick="bulkExtraGroup()"]` · يُبنى بـ`invMoreFiltersSync()` (inventory.html:2850)
  - `inventory.html` · [مخفي] «كتالوج PDF» · داخل `#bulk-bar` · سلكته: `button` · المحدّد `[onclick="bulkCatalog()"]` · يُبنى بـ`invMoreFiltersSync()` (inventory.html:2869)
  - `inventory.html` · [مخفي] «مواصفات وتوافقيات» · داخل `#bulk-bar` · سلكته: `button` · المحدّد `[onclick="bulkEnrich()"]` · يُبنى بـ`invMoreFiltersSync()` (inventory.html:2873)
  - `inventory.html` · [مخفي] «غير مرتبطة» · داخل `div` · سلكته: `button` · المحدّد `#gm-atab-free` · يُبنى بـ`invMoreFiltersSync()` (inventory.html:2979)
  - `inventory.html` · [مخفي] «تطبيق التغييرات» · داخل `div` · سلكته: `button` · المحدّد `[onclick="gmApplyAssign()"]` · يُبنى بـ`invMoreFiltersSync()` (inventory.html:2984)
  - `inventory.html` · [مخفي] «⚠️ نفذ المخزون» · داخل `#more-sheet` · سلكته: `button` · المحدّد `[onclick="closeMoreSheet(); setFilter('zero', document.querySelector('` · (inventory.html:3103)
  - `inventory.html` · [مخفي] «التصوير» · داخل `#toolbar` · سلكته: `button` · المحدّد `#photo-btn` · يُبنى بـ`setTimeout()` (inventory.html:2345)
  - `inventory.html` · [مخفي] «طباعة ملصقات» · داخل `#more-sheet` · سلكته: `button` · المحدّد `[onclick="window.location.href='labels.html'"]` · (inventory.html:3178)
- الخطوات: ① لكلّ زرّ بالقائمة: افتح الصفحة من المصدر المرفق وشخّص سبب الإخفاء (١/٢/٣ بالمقدّمة) ② اكتب دالّة الوصول بالمفتاح = النصّ حرفياً ③ الأزرار اللي تعذّر وصولها بتعليق `// تعذّر: <السبب>` ④ لا تنقر ولا تكتب ⑤ ملفّ واحد `tests/harness/reach/SH-D21a.js` بشكل `module.exports = { '<صفحة>.html': { '<نصّ>': async (pg) => {…} } }`.
- ممنوع: نقر · استدعاء دالّة كتابية · تعديل الصفحات أو `_btn_audit.js`.
- القبول: انظر المقدّمة (٤ بنود) + الجلسة بتشغّل `node tests/harness/t_btn_inventory_a.js` وبترجّع الفشل. · (اختبارات المتصفّح: كتابتها شرط تسليمك وتشغيلها عند الجلسة — لا تدّعي نجاحها)
- المزالق: مفتاح الخريطة = النصّ كما بالقائمة أعلاه حرفياً (الاختبار بيطابق النصّ الخام أو المنظَّف من الإيموجي) · `Escape` بيكبسها الاختبار بعد النقر · حجم الشاشة بيترجّع تلقائياً.

### SH-D22b
- العنوان: وصول الأزرار المخفيّة/الديناميكية لمهمّة SH-D21b (inventory.html)
- كلام المالك: س2006 «اختبار «الزرّ يفعل شيء» لـ٨٢٤ زرّ بلا اختبار (٥١ صفحة)» — الجولة الثانية للمخفي والديناميكي
- الملفّات: `tests/harness/reach/SH-D21b.js` (جديد)
- للقراءة: `tests/harness/_btn_audit.js` · `tests/harness/reach/SH-D21a.js` (المثال المجرَّب) · `tests/harness/t_btn_inventory_b.js` · `data/btn_calib/SH-D21b.json` · `tests/harness/h.js` · `inventory.html`
- الحجم: و · للجلسة: لا
- الوضع الحالي: الاختبار t_btn_inventory_b.js بينقر المرئي بس؛ 13 زرّ مخفي و0 ديناميكي ما بتنقر. القائمة (من المعايرة الحيّة — النصّ بالضبط هو مفتاح الخريطة):
  - `inventory.html` · [مخفي] «فرز القديمة» · داخل `#more-sheet` · سلكته: `button` · المحدّد `[onclick="openAthenaeumTool();"]` · (inventory.html:3185)
  - `inventory.html` · [مخفي] «📊 سجل الفرع» · داخل `#more-sheet` · سلكته: `button` · المحدّد `[onclick="closeMoreSheet(); openBranchLedger();"]` · (inventory.html:3197)
  - `inventory.html` · [مخفي] «🎓 إعادة الجولة» · داخل `#more-sheet` · سلكته: `button` · المحدّد `[onclick="closeMoreSheet(); restartTour();"]` · (inventory.html:3202)
  - `inventory.html` · [مخفي] «تحديد الكل» · داخل `#bulk-select-all-bar` · سلكته: `button` · المحدّد `[onclick="bulkSelectAllFiltered()"]` · يُبنى بـ`invMoreFiltersSync()` (inventory.html:2810)
  - `inventory.html` · [مخفي] «📦 حسب المخزون» · داخل `#cl-qty-section` · سلكته: `button` · المحدّد `[onclick="setCLQtyFromStock()"]` · (inventory.html:3891)
  - `inventory.html` · [مخفي] «تحميل PDF» · داخل `div` · سلكته: `button` · المحدّد `#cl-generate-btn` · (inventory.html:3916)
  - `inventory.html` · [مخفي] «📊 سجل الفرع الشامل» · داخل `#transfer-panel` · سلكته: `button` · المحدّد `[onclick="openBranchLedger()"]` · (inventory.html:3941)
  - `inventory.html` · [مخفي] «🏷️ باركودات عدّة فواتير» · داخل `#transfer-panel` · سلكته: `button` · المحدّد `#st-mlabels-btn` · (inventory.html:3948)
  - `inventory.html` · [مخفي] «📝 استئناف المسوّدة» · داخل `#transfer-panel` · سلكته: `button` · المحدّد `[onclick="stResumeDraft()"]` · (inventory.html:3951)
  - `inventory.html` · [مخفي] «🚚 من فاتورة شراء» · داخل `#st-products-section` · سلكته: `button` · المحدّد `[onclick="stOpenPicker('inv')"]` · (inventory.html:4031)
  - `inventory.html` · [مخفي] «🗂️ من مجموعة» · داخل `#st-products-section` · سلكته: `button` · المحدّد `[onclick="stOpenPicker('grp')"]` · (inventory.html:4032)
  - `inventory.html` · [مخفي] «📷 سكان باركود» · داخل `#st-products-section` · سلكته: `button` · المحدّد `[onclick="stOpenScanner()"]` · (inventory.html:4033)
  - `inventory.html` · [مخفي] «🔄 تحديث المنتجات» · داخل `div` · سلكته: `button` · المحدّد `#st-reload-btn` · (inventory.html:4101)
- الخطوات: ① لكلّ زرّ بالقائمة: افتح الصفحة من المصدر المرفق وشخّص سبب الإخفاء (١/٢/٣ بالمقدّمة) ② اكتب دالّة الوصول بالمفتاح = النصّ حرفياً ③ الأزرار اللي تعذّر وصولها بتعليق `// تعذّر: <السبب>` ④ لا تنقر ولا تكتب ⑤ ملفّ واحد `tests/harness/reach/SH-D21b.js` بشكل `module.exports = { '<صفحة>.html': { '<نصّ>': async (pg) => {…} } }`.
- ممنوع: نقر · استدعاء دالّة كتابية · تعديل الصفحات أو `_btn_audit.js`.
- القبول: انظر المقدّمة (٤ بنود) + الجلسة بتشغّل `node tests/harness/t_btn_inventory_b.js` وبترجّع الفشل.
- المزالق: مفتاح الخريطة = النصّ كما بالقائمة أعلاه حرفياً (الاختبار بيطابق النصّ الخام أو المنظَّف من الإيموجي) · `Escape` بيكبسها الاختبار بعد النقر · حجم الشاشة بيترجّع تلقائياً.

### SH-D22c
- العنوان: وصول الأزرار المخفيّة/الديناميكية لمهمّة SH-D21c (inventory.html)
- كلام المالك: س2006 «اختبار «الزرّ يفعل شيء» لـ٨٢٤ زرّ بلا اختبار (٥١ صفحة)» — الجولة الثانية للمخفي والديناميكي
- الملفّات: `tests/harness/reach/SH-D21c.js` (جديد)
- للقراءة: `tests/harness/_btn_audit.js` · `tests/harness/reach/SH-D21a.js` (المثال المجرَّب) · `tests/harness/t_btn_inventory_c.js` · `data/btn_calib/SH-D21c.json` · `tests/harness/h.js` · `inventory.html`
- الحجم: و · للجلسة: لا
- الوضع الحالي: الاختبار t_btn_inventory_c.js بينقر المرئي بس؛ 0 زرّ مخفي و25 ديناميكي ما بتنقر. القائمة (من المعايرة الحيّة — النصّ بالضبط هو مفتاح الخريطة):
  - `inventory.html` · [ديناميكي] «افتح بالجدول» · بيتبنى بـ`paint()` (inventory.html:4857)
  - `inventory.html` · [ديناميكي] «مكان النقص ←» · بيتبنى بـ`invStaleBlock()` (inventory.html:4831)
  - `inventory.html` · [ديناميكي] «🎨 برومبت صورةٍ للعرض» · بيتبنى بـ`bulkMakeOffer()` (inventory.html:5015)
  - `inventory.html` · [ديناميكي] «🖨 PDF / طباعة» · بيتبنى بـ`gmtBuyList()` (inventory.html:5335)
  - `inventory.html` · [ديناميكي] ««الجسر»» · بيتبنى بـ`item()` (inventory.html:5158)
  - `inventory.html` · [ديناميكي] «كيف تكوّن السعر — فواتير الشراء» · بيتبنى بـ`renderColCell()` (inventory.html:6327)
  - `inventory.html` · [ديناميكي] «باركود — عرض وطباعة»
  - `inventory.html` · [ديناميكي] «📶 طابعة الملصقات» · بيتبنى بـ`onclick()` (inventory.html:7507)
  - `inventory.html` · [ديناميكي] «👁️ أظهر الجملة والكلفة» · بيتبنى بـ`_mask()` (inventory.html:7616)
  - `inventory.html` · [ديناميكي] «إدارة هذا المنتج — الوصف · المتجر · التصنيف · المواصفات» · بيتبنى بـ`_mask()` (inventory.html:7690)
  - `inventory.html` · [ديناميكي] «مواصفات تلقائية من علي بابا — بصورة المنتج واسمه» · بيتبنى بـ`_mask()` (inventory.html:7691)
  - `inventory.html` · [ديناميكي] «📸 يحتاج تصوير — · صوّره الآن»
  - `inventory.html` · [ديناميكي] «طبّق على منتج»
  - `inventory.html` · [ديناميكي] «اطلبه من المتجر» · بيتبنى بـ`card()` (inventory.html:9689)
  - `inventory.html` · [ديناميكي] «اعرض ما وُجد الآن — والعقل يكمل خلفها» · بيتبنى بـ`show()` (inventory.html:11254)
  - `inventory.html` · [ديناميكي] «⏹ أوقف العقل» · بيتبنى بـ`btn()` (inventory.html:11441)
  - `inventory.html` · [ديناميكي] «◧ قارنها واحداً واحداً» · بيتبنى بـ`btn()` (inventory.html:11444)
  - `inventory.html` · [ديناميكي] «في الجسر» · بيتبنى بـ`btn()` (inventory.html:11462)
  - `inventory.html` · [ديناميكي] «أعد بحث العقل» · بيتبنى بـ`inp()` (inventory.html:11736)
  - `inventory.html` · [ديناميكي] «🧩 أنشئه في المتجر منتجاً واحداً بخيارات» · بيتبنى بـ`inp()` (inventory.html:11753)
  - `inventory.html` · [ديناميكي] «✕ ليست خيارات لمنتجٍ واحد» · بيتبنى بـ`inp()` (inventory.html:11754)
  - `inventory.html` · [ديناميكي] «⚡ اختلاف الأسعار بين الجرد والمتجر ←» · بيتبنى بـ`_bulkPriceHead()` (inventory.html:11876)
  - `inventory.html` · [ديناميكي] «% نسبة» · بيتبنى بـ`bulkBuildPriceModal()` (inventory.html:12006)
  - `inventory.html` · [ديناميكي] «$ قيمة ثابتة» · بيتبنى بـ`bulkBuildPriceModal()` (inventory.html:12007)
  - `inventory.html` · [ديناميكي] «تطبيق على منتج»
- الخطوات: ① لكلّ زرّ بالقائمة: افتح الصفحة من المصدر المرفق وشخّص سبب الإخفاء (١/٢/٣ بالمقدّمة) ② اكتب دالّة الوصول بالمفتاح = النصّ حرفياً ③ الأزرار اللي تعذّر وصولها بتعليق `// تعذّر: <السبب>` ④ لا تنقر ولا تكتب ⑤ ملفّ واحد `tests/harness/reach/SH-D21c.js` بشكل `module.exports = { '<صفحة>.html': { '<نصّ>': async (pg) => {…} } }`.
- ممنوع: نقر · استدعاء دالّة كتابية · تعديل الصفحات أو `_btn_audit.js`.
- القبول: انظر المقدّمة (٤ بنود) + الجلسة بتشغّل `node tests/harness/t_btn_inventory_c.js` وبترجّع الفشل.
- المزالق: مفتاح الخريطة = النصّ كما بالقائمة أعلاه حرفياً (الاختبار بيطابق النصّ الخام أو المنظَّف من الإيموجي) · `Escape` بيكبسها الاختبار بعد النقر · حجم الشاشة بيترجّع تلقائياً.

### SH-D22d
- العنوان: وصول الأزرار المخفيّة/الديناميكية لمهمّة SH-D21d (inventory.html)
- كلام المالك: س2006 «اختبار «الزرّ يفعل شيء» لـ٨٢٤ زرّ بلا اختبار (٥١ صفحة)» — الجولة الثانية للمخفي والديناميكي
- الملفّات: `tests/harness/reach/SH-D21d.js` (جديد)
- للقراءة: `tests/harness/_btn_audit.js` · `tests/harness/reach/SH-D21a.js` (المثال المجرَّب) · `tests/harness/t_btn_inventory_d.js` · `data/btn_calib/SH-D21d.json` · `tests/harness/h.js` · `inventory.html`
- الحجم: و · للجلسة: لا
- الوضع الحالي: الاختبار t_btn_inventory_d.js بينقر المرئي بس؛ 1 زرّ مخفي و16 ديناميكي ما بتنقر. القائمة (من المعايرة الحيّة — النصّ بالضبط هو مفتاح الخريطة):
  - `inventory.html` · [ديناميكي] «تعيين» · بيتبنى بـ`chip()` (inventory.html:3712)
  - `inventory.html` · [ديناميكي] «خصم −» · بيتبنى بـ`bulkBuildInventoryModal()` (inventory.html:12150)
  - `inventory.html` · [ديناميكي] «سلّة المحذوفات» · بيتبنى بـ`chip()` (inventory.html:3691)
  - `inventory.html` · [ديناميكي] «＋ فرعي» · بيتبنى بـ`_chip()` (inventory.html:6744)
  - `inventory.html` · [ديناميكي] «تغيير كلمة السرّ» · بيتبنى بـ`posRenderSec()` (inventory.html:12969)
  - `inventory.html` · [ديناميكي] «✔ حدّد الكل» · بيتبنى بـ`stPickRender()` (inventory.html:13509)
  - `inventory.html` · [ديناميكي] «🔄 أعِد العدّ» · بيتبنى بـ`stRcResultHtml()` (inventory.html:13815)
  - `inventory.html` · [ديناميكي] «فكّ العلق» · بيتبنى بـ`stOpenSettlements()` (inventory.html:14034)
  - `inventory.html` · [ديناميكي] «يفتح رصيد هذا الصنف في لتكتب الرصيد الصحيح هنا دون مغادرة الشاشة»
  - `inventory.html` · [ديناميكي] «🖨️ طباعة المحدَّد» · بيتبنى بـ`onclick()` (inventory.html:15142)
  - `inventory.html` · [ديناميكي] «📷 تصوير مباشر» · بيتبنى بـ`_movedOf()` (inventory.html:15686)
  - `inventory.html` · [ديناميكي] «الكلّ المفتوح» · بيتبنى بـ`stOpenMultiLabels()` (inventory.html:16209)
  - `inventory.html` · [ديناميكي] «تحديد كلّ الظاهر» · بيتبنى بـ`stOpenMultiLabels()` (inventory.html:16209)
  - `inventory.html` · [ديناميكي] «إزالة القطعة الإضافية» · بيتبنى بـ`stMlPreview()` (inventory.html:16250)
  - `inventory.html` · [ديناميكي] «🖨️ اطبع الملصقات» · بيتبنى بـ`printTransferLabels()` (inventory.html:16333)
  - `inventory.html` · [ديناميكي] «تخطي» · بيتبنى بـ`saveBulkImages()` (inventory.html:10024)
  - `inventory.html` · [مخفي] «تحديد الظاهر» · داخل `#ath-step1` · سلكته: `button` · المحدّد `[onclick="athToggleAll(true)"]` · يُبنى بـ`showWelcomeSlidesForce()` (inventory.html:17058)
- الخطوات: ① لكلّ زرّ بالقائمة: افتح الصفحة من المصدر المرفق وشخّص سبب الإخفاء (١/٢/٣ بالمقدّمة) ② اكتب دالّة الوصول بالمفتاح = النصّ حرفياً ③ الأزرار اللي تعذّر وصولها بتعليق `// تعذّر: <السبب>` ④ لا تنقر ولا تكتب ⑤ ملفّ واحد `tests/harness/reach/SH-D21d.js` بشكل `module.exports = { '<صفحة>.html': { '<نصّ>': async (pg) => {…} } }`.
- ممنوع: نقر · استدعاء دالّة كتابية · تعديل الصفحات أو `_btn_audit.js`.
- القبول: انظر المقدّمة (٤ بنود) + الجلسة بتشغّل `node tests/harness/t_btn_inventory_d.js` وبترجّع الفشل.
- المزالق: مفتاح الخريطة = النصّ كما بالقائمة أعلاه حرفياً (الاختبار بيطابق النصّ الخام أو المنظَّف من الإيموجي) · `Escape` بيكبسها الاختبار بعد النقر · حجم الشاشة بيترجّع تلقائياً.

### SH-D22e
- العنوان: وصول الأزرار المخفيّة/الديناميكية لمهمّة SH-D21e (orders.html)
- كلام المالك: س2006 «اختبار «الزرّ يفعل شيء» لـ٨٢٤ زرّ بلا اختبار (٥١ صفحة)» — الجولة الثانية للمخفي والديناميكي
- الملفّات: `tests/harness/reach/SH-D21e.js` (جديد)
- للقراءة: `tests/harness/_btn_audit.js` · `tests/harness/reach/SH-D21a.js` (المثال المجرَّب) · `tests/harness/t_btn_orders_e.js` · `data/btn_calib/SH-D21e.json` · `tests/harness/h.js` · `orders.html`
- الحجم: و · للجلسة: لا
- الوضع الحالي: الاختبار t_btn_orders_e.js بينقر المرئي بس؛ 13 زرّ مخفي و1 ديناميكي ما بتنقر. القائمة (من المعايرة الحيّة — النصّ بالضبط هو مفتاح الخريطة):
  - `orders.html` · [ديناميكي] «الحجوزات 0»
  - `orders.html` · [مخفي] «المزيد من الأدوات ⋯» · داخل `#ord-tools` · سلكته: `button` · المحدّد `#ord-more-btn`
  - `orders.html` · [مخفي] «قيد التجهيز $0» · داخل `#stats-detail` · سلكته: `button` · المحدّد `[data-stat-tab="pending"]`
  - `orders.html` · [مخفي] «في الطريق $0» · داخل `#stats-detail` · سلكته: `button` · المحدّد `[data-stat-tab="shipped"]`
  - `orders.html` · [مخفي] «بانتظار التحصيل $0» · داخل `#stats-detail` · سلكته: `button` · المحدّد `[data-stat-tab="delivered"]`
  - `orders.html` · [مخفي] «تم التحصيل $0» · داخل `#stats-detail` · سلكته: `button` · المحدّد `[data-stat-tab="completed"]`
  - `orders.html` · [مخفي] «مرتجع لم يُستلم $0» · داخل `#stats-detail` · سلكته: `button` · المحدّد `[data-stat-tab="returned"]`
  - `orders.html` · [مخفي] «✕ إزالة الفلتر» · داخل `#appContent` · سلكته: `button` · المحدّد `#clear-filters-btn` · يُبنى بـ`setTimeout()` (orders.html:429)
  - `orders.html` · [مخفي] «⟳ افحص الآن» · داخل `#section-arrived` · سلكته: `button` · المحدّد `[onclick="carrierCheckNow(true)"]` · يُبنى بـ`setTimeout()` (orders.html:484)
  - `orders.html` · [مخفي] «⟳ حدّث الحالة» · داخل `#section-inbound` · سلكته: `button` · المحدّد `[onclick="GMTInbound && GMTInbound.refresh(null, true)"]` · (orders.html:539)
  - `orders.html` · [مخفي] «📊 تقرير المرتجعات» · داخل `#section-returned` · سلكته: `button` · المحدّد `[onclick="returnsReport()"]` · (orders.html:562)
  - `orders.html` · [مخفي] «🔗 تغيير رابط التتبع المُرسل للزبائن» · داخل `#section-completed` · سلكته: `button` · المحدّد `[onclick="resetTrackUrl()"]` · (orders.html:589)
  - `orders.html` · [مخفي] «⬇️ عبّي الحقول تلقائياً» · داخل `#addModal` · سلكته: `button` · المحدّد `[onclick="smartFillFromPaste()"]` · (orders.html:623)
  - `orders.html` · [مخفي] «إعادة الاقتراح» · داخل `#addModal` · سلكته: `button` · المحدّد `[onclick="resetShipFee()"]` · (orders.html:683)
- الخطوات: ① لكلّ زرّ بالقائمة: افتح الصفحة من المصدر المرفق وشخّص سبب الإخفاء (١/٢/٣ بالمقدّمة) ② اكتب دالّة الوصول بالمفتاح = النصّ حرفياً ③ الأزرار اللي تعذّر وصولها بتعليق `// تعذّر: <السبب>` ④ لا تنقر ولا تكتب ⑤ ملفّ واحد `tests/harness/reach/SH-D21e.js` بشكل `module.exports = { '<صفحة>.html': { '<نصّ>': async (pg) => {…} } }`.
- ممنوع: نقر · استدعاء دالّة كتابية · تعديل الصفحات أو `_btn_audit.js`.
- القبول: انظر المقدّمة (٤ بنود) + الجلسة بتشغّل `node tests/harness/t_btn_orders_e.js` وبترجّع الفشل.
- المزالق: مفتاح الخريطة = النصّ كما بالقائمة أعلاه حرفياً (الاختبار بيطابق النصّ الخام أو المنظَّف من الإيموجي) · `Escape` بيكبسها الاختبار بعد النقر · حجم الشاشة بيترجّع تلقائياً.

### SH-D22f
- العنوان: وصول الأزرار المخفيّة/الديناميكية لمهمّة SH-D21f (orders.html)
- كلام المالك: س2006 «اختبار «الزرّ يفعل شيء» لـ٨٢٤ زرّ بلا اختبار (٥١ صفحة)» — الجولة الثانية للمخفي والديناميكي
- الملفّات: `tests/harness/reach/SH-D21f.js` (جديد)
- للقراءة: `tests/harness/_btn_audit.js` · `tests/harness/reach/SH-D21a.js` (المثال المجرَّب) · `tests/harness/t_btn_orders_f.js` · `data/btn_calib/SH-D21f.json` · `tests/harness/h.js` · `orders.html`
- الحجم: و · للجلسة: لا
- الوضع الحالي: الاختبار t_btn_orders_f.js بينقر المرئي بس؛ 3 زرّ مخفي و21 ديناميكي ما بتنقر. القائمة (من المعايرة الحيّة — النصّ بالضبط هو مفتاح الخريطة):
  - `orders.html` · [مخفي] «📋 انسخ الرقم وافتح موقع المفتي» · داخل `#verifyShipModal` · سلكته: `button` · المحدّد `#vs-open` · (orders.html:975)
  - `orders.html` · [مخفي] «محجوز 0» · داخل `#reservationsPanel` · سلكته: `button` · المحدّد `#res-tab-reserved`
  - `orders.html` · [مخفي] «وصل 0» · داخل `#reservationsPanel` · سلكته: `button` · المحدّد `#res-tab-arrived`
  - `orders.html` · [ديناميكي] «اضغط ⇐ أوردرات بس»
  - `orders.html` · [ديناميكي] «$ · أوردر»
  - `orders.html` · [ديناميكي] «شُحنت بلا رقم تتبّع — اضغط لإضافته» · بيتبنى بـ`trackBtnHTML()` (orders.html:2358)
  - `orders.html` · [ديناميكي] «تتبّع الشحنة لدى» · بيتبنى بـ`trackBtnHTML()` (orders.html:2366)
  - `orders.html` · [ديناميكي] «لا رابط تتبّعٍ مسجَّلٌ لهذه الشركة عندنا» · بيتبنى بـ`trackBtnHTML()` (orders.html:2390)
  - `orders.html` · [ديناميكي] «↩️ أعادتها الشركة — أنشئ مرتجعاً» · بيتبنى بـ`cardHTML()` (orders.html:2450)
  - `orders.html` · [ديناميكي] «☀️ فكّ التجميد» · بيتبنى بـ`setTimeout()` (orders.html:451)
  - `orders.html` · [ديناميكي] «مرتبطة بفاتورة — مرتجع أو فكّ الارتباط» · بيتبنى بـ`cardHTML()` (orders.html:2468)
  - `orders.html` · [ديناميكي] «🧾 فاتورة # ↗» · بيتبنى بـ`cardHTML()` (orders.html:2479)
  - `orders.html` · [ديناميكي] «تبليغ التجميد» · بيتبنى بـ`add()` (orders.html:2527)
  - `orders.html` · [ديناميكي] «مراسلة الزبون على واتساب» · بيتبنى بـ`add()` (orders.html:2528)
  - `orders.html` · [ديناميكي] «مشاركة PDF — يذهب مباشرةً لواتساب» · بيتبنى بـ`add()` (orders.html:2539)
  - `orders.html` · [ديناميكي] «طباعة فاتورة» · بيتبنى بـ`add()` (orders.html:2542)
  - `orders.html` · [ديناميكي] «فرع شركة الشحن» · بيتبنى بـ`add()` (orders.html:2548)
  - `orders.html` · [ديناميكي] «عرض إيصال الشحن» · بيتبنى بـ`setTimeout()` (orders.html:161)
  - `orders.html` · [ديناميكي] «✅ إنهاء — محصَّل مسبقاً» · بيتبنى بـ`deliveredButtonsHTML()` (orders.html:2840)
  - `orders.html` · [ديناميكي] «أعد المحاولة» · بيتبنى بـ`row()` (orders.html:4672)
  - `orders.html` · [ديناميكي] «تخطَّ هذا الإيصال ⇐ التالي»
  - `orders.html` · [ديناميكي] «✔ صح» · بيتبنى بـ`setTimeout()` (orders.html:261)
  - `orders.html` · [ديناميكي] «✖ لا — اختر غيره» · بيتبنى بـ`esc()` (orders.html:5616)
  - `orders.html` · [ديناميكي] «تخطَّ هذا الإيصال» · بيتبنى بـ`esc()` (orders.html:5602)
- الخطوات: ① لكلّ زرّ بالقائمة: افتح الصفحة من المصدر المرفق وشخّص سبب الإخفاء (١/٢/٣ بالمقدّمة) ② اكتب دالّة الوصول بالمفتاح = النصّ حرفياً ③ الأزرار اللي تعذّر وصولها بتعليق `// تعذّر: <السبب>` ④ لا تنقر ولا تكتب ⑤ ملفّ واحد `tests/harness/reach/SH-D21f.js` بشكل `module.exports = { '<صفحة>.html': { '<نصّ>': async (pg) => {…} } }`.
- ممنوع: نقر · استدعاء دالّة كتابية · تعديل الصفحات أو `_btn_audit.js`.
- القبول: انظر المقدّمة (٤ بنود) + الجلسة بتشغّل `node tests/harness/t_btn_orders_f.js` وبترجّع الفشل.
- المزالق: مفتاح الخريطة = النصّ كما بالقائمة أعلاه حرفياً (الاختبار بيطابق النصّ الخام أو المنظَّف من الإيموجي) · `Escape` بيكبسها الاختبار بعد النقر · حجم الشاشة بيترجّع تلقائياً.

### SH-D22g
- العنوان: وصول الأزرار المخفيّة/الديناميكية لمهمّة SH-D21g (orders.html)
- كلام المالك: س2006 «اختبار «الزرّ يفعل شيء» لـ٨٢٤ زرّ بلا اختبار (٥١ صفحة)» — الجولة الثانية للمخفي والديناميكي
- الملفّات: `tests/harness/reach/SH-D21g.js` (جديد)
- للقراءة: `tests/harness/_btn_audit.js` · `tests/harness/reach/SH-D21a.js` (المثال المجرَّب) · `tests/harness/t_btn_orders_g.js` · `data/btn_calib/SH-D21g.json` · `tests/harness/h.js` · `orders.html`
- الحجم: و · للجلسة: لا
- الوضع الحالي: الاختبار t_btn_orders_g.js بينقر المرئي بس؛ 0 زرّ مخفي و22 ديناميكي ما بتنقر. القائمة (من المعايرة الحيّة — النصّ بالضبط هو مفتاح الخريطة):
  - `orders.html` · [ديناميكي] «استعمل المسجّل» · بيتبنى بـ`validatePhone()` (orders.html:5906)
  - `orders.html` · [ديناميكي] «عرض الشهور السابقة ▾» · بيتبنى بـ`toggleMonthArchive()` (orders.html:6125)
  - `orders.html` · [ديناميكي] «سجلّ المنتج: الحركة والفواتير» · بيتبنى بـ`openFollowUpDetail()` (orders.html:6661)
  - `orders.html` · [ديناميكي] «📎 أرفق الصورة الآن» · بيتبنى بـ`showAttachBar()` (orders.html:7359)
  - `orders.html` · [ديناميكي] «📋 انسخ النص» · بيتبنى بـ`showAttachBar()` (orders.html:7360)
  - `orders.html` · [ديناميكي] «إعادة تصوير» · بيتبنى بـ`paintShipFromSrc()` (orders.html:7997)
  - `orders.html` · [ديناميكي] «🏦 بنك فروع المفتي — الأسماء البديلة · التعطيل · مراجعة التصحيحات» · بيتبنى بـ`openOrdersSettings()` (orders.html:8083)
  - `orders.html` · [ديناميكي] «📤 مراسلة الفرع المُرسِل للتأكد من الحوالة» · بيتبنى بـ`add()` (orders.html:2551)
  - `orders.html` · [ديناميكي] «عرض بطاقة الأوردر» · بيتبنى بـ`vsCardHTML()` (orders.html:8623)
  - `orders.html` · [ديناميكي] «تشابه %»
  - `orders.html` · [ديناميكي] «📋 انسخهم» · بيتبنى بـ`mountUnknownPanel()` (orders.html:8855)
  - `orders.html` · [ديناميكي] «📍 عنوان/وجهة» · بيتبنى بـ`splitUnknown()` (orders.html:8894)
  - `orders.html` · [ديناميكي] «🔎 جرّب أرقام مشابهة» · بيتبنى بـ`carrierChipHTML()` (orders.html:9087)
  - `orders.html` · [ديناميكي] «🔍 العدسة: صوّر المنتج أو علبته» · بيتبنى بـ`addItemRow()` (orders.html:10301)
  - `orders.html` · [ديناميكي] «📦 القطعة وصلت» · بيتبنى بـ`resCardHTML()` (orders.html:10771)
  - `orders.html` · [ديناميكي] «طباعة فاتورة الحجز المبدئية» · بيتبنى بـ`resCardHTML()` (orders.html:10805)
  - `orders.html` · [ديناميكي] «مشاركة صورة الفاتورة المبدئية» · بيتبنى بـ`resCardHTML()` (orders.html:10805)
  - `orders.html` · [ديناميكي] «↺ إعادة فتح المرتجع» · بيتبنى بـ`cardMoreItems()` (orders.html:2624)
  - `orders.html` · [ديناميكي] «✅ استلمناه مباشرة» · بيتبنى بـ`d()` (orders.html:11374)
  - `orders.html` · [ديناميكي] «✕ ليس مرتجعاً» · بيتبنى بـ`d()` (orders.html:11374)
  - `orders.html` · [ديناميكي] «🏁 إغلاق نهائي — انتهى» · بيتبنى بـ`wrap()` (orders.html:11391)
  - `orders.html` · [ديناميكي] «تحديد الكل» · بيتبنى بـ`paint()` (orders.html:6397)
- الخطوات: ① لكلّ زرّ بالقائمة: افتح الصفحة من المصدر المرفق وشخّص سبب الإخفاء (١/٢/٣ بالمقدّمة) ② اكتب دالّة الوصول بالمفتاح = النصّ حرفياً ③ الأزرار اللي تعذّر وصولها بتعليق `// تعذّر: <السبب>` ④ لا تنقر ولا تكتب ⑤ ملفّ واحد `tests/harness/reach/SH-D21g.js` بشكل `module.exports = { '<صفحة>.html': { '<نصّ>': async (pg) => {…} } }`.
- ممنوع: نقر · استدعاء دالّة كتابية · تعديل الصفحات أو `_btn_audit.js`.
- القبول: انظر المقدّمة (٤ بنود) + الجلسة بتشغّل `node tests/harness/t_btn_orders_g.js` وبترجّع الفشل.
- المزالق: مفتاح الخريطة = النصّ كما بالقائمة أعلاه حرفياً (الاختبار بيطابق النصّ الخام أو المنظَّف من الإيموجي) · `Escape` بيكبسها الاختبار بعد النقر · حجم الشاشة بيترجّع تلقائياً.

### SH-D22h
- العنوان: وصول الأزرار المخفيّة/الديناميكية لمهمّة SH-D21h (pos.html)
- كلام المالك: س2006 «اختبار «الزرّ يفعل شيء» لـ٨٢٤ زرّ بلا اختبار (٥١ صفحة)» — الجولة الثانية للمخفي والديناميكي
- الملفّات: `tests/harness/reach/SH-D21h.js` (جديد)
- للقراءة: `tests/harness/_btn_audit.js` · `tests/harness/reach/SH-D21a.js` (المثال المجرَّب) · `tests/harness/t_btn_pos_h.js` · `data/btn_calib/SH-D21h.json` · `tests/harness/h.js` · `pos.html`
- الحجم: و · للجلسة: لا
- الوضع الحالي: الاختبار t_btn_pos_h.js بينقر المرئي بس؛ 21 زرّ مخفي و3 ديناميكي ما بتنقر. القائمة (من المعايرة الحيّة — النصّ بالضبط هو مفتاح الخريطة):
  - `pos.html` · [ديناميكي] «إظهار/إخفاء كلمة المرور» · بيتبنى بـ`setTimeout()` (pos.html:1385)
  - `pos.html` · [مخفي] «تغيير الفرع» · داخل `#login-screen` · سلكته: `button` · المحدّد `[onclick="backToBranchPicker()"]` · يُبنى بـ`setTimeout()` (pos.html:1399)
  - `pos.html` · [مخفي] «📥 صندوق الإشعارات» · داخل `#hdr-more-menu` · سلكته: `a` · المحدّد `[data-gmt-bell]` · يُبنى بـ`setTimeout()` (pos.html:1455)
  - `pos.html` · [مخفي] «إحصائيات الفرع» · داخل `#hdr-more-menu` · سلكته: `button` · المحدّد `[onclick="closeHdrMoreMenu();openBranchStats()"]` · يُبنى بـ`setTimeout()` (pos.html:1467)
  - `pos.html` · [مخفي] «تحديث البيانات» · داخل `#hdr-more-menu` · سلكته: `button` · المحدّد `[onclick="closeHdrMoreMenu();forceRefreshCache()"]` · يُبنى بـ`setTimeout()` (pos.html:1480)
  - `pos.html` · [مخفي] «شرح النظام» · داخل `#hdr-more-menu` · سلكته: `button` · المحدّد `[onclick="closeHdrMoreMenu();showWelcomeSlidesForce()"]` · يُبنى بـ`setTimeout()` (pos.html:1484)
  - `pos.html` · [مخفي] «شو هالزر؟» · داخل `#hdr-more-menu` · سلكته: `button` · المحدّد `` · يُبنى بـ`setTimeout()` (pos.html:1495)
  - `pos.html` · [مخفي] «🎓 الجولة التعليمية» · داخل `#hdr-more-menu` · سلكته: `button` · المحدّد `` · يُبنى بـ`setTimeout()` (pos.html:1499)
  - `pos.html` · [مخفي] «طباعة باركود» · داخل `#hdr-more-menu` · سلكته: `button` · المحدّد `[onclick="closeHdrMoreMenu();openBarcodeModal()"]` · (pos.html:1209)
  - `pos.html` · [مخفي] «🧾 ملف الفاتورة» · داخل `#hdr-more-menu` · سلكته: `button` · المحدّد `#gmt-invoice-profile-menu` · يُبنى بـ`setTimeout()` (pos.html:1260)
  - `pos.html` · [مخفي] «👥 زبائني» · داخل `#hdr-more-menu` · سلكته: `button` · المحدّد `#gmt-mycust-menu` · يُبنى بـ`setTimeout()` (pos.html:1272)
  - `pos.html` · [مخفي] «جرد المخزون» · داخل `#hdr-more-menu` · سلكته: `button` · المحدّد `[onclick="closeHdrMoreMenu();openStockCount()"]` · يُبنى بـ`setTimeout()` (pos.html:1513)
  - `pos.html` · [مخفي] «📡 ماسح الأدمن» · داخل `#hdr-more-menu` · سلكته: `button` · المحدّد `#gmt-adminscan-menu` · يُبنى بـ`setTimeout()` (pos.html:1515)
  - `pos.html` · [مخفي] «تقرير المبيعات» · داخل `#branch-stats-bar` · سلكته: `button` · المحدّد `[onclick="openSalesReport()"]` · يُبنى بـ`setTimeout()` (pos.html:1582)
  - `pos.html` · [مخفي] «تقفيل اليوم» · داخل `#branch-stats-bar` · سلكته: `button` · المحدّد `[onclick="openDailyClose()"]` · يُبنى بـ`setTimeout()` (pos.html:1588)
  - `pos.html` · [مخفي] «عدسة GMT — صوّر المنتج» · داخل `#v-products` · سلكته: `button` · المحدّد `[onclick="posOpenLens()"]` · يُبنى بـ`setTimeout()` (pos.html:1607)
  - `pos.html` · [مخفي] «إتمام الفاتورة 0» · داخل `#v-products` · سلكته: `button` · المحدّد `#cartFab`
  - `pos.html` · [ديناميكي] «رجوع إلى المنتجات» · (pos.html:1655)
  - `pos.html` · [مخفي] «التالي — بيانات العميل» · داخل `#v-cart` · سلكته: `button` · المحدّد `[onclick="goTo('v-checkout'); renderCheckout()"]` · (pos.html:1701)
  - `pos.html` · [ديناميكي] «رجوع إلى السلة» · (pos.html:1712)
  - `pos.html` · [مخفي] «🔍 أوردر موجود» · داخل `#partialPaymentBox` · سلكته: `button` · المحدّد `#order-mode-existing` · (pos.html:1790)
  - `pos.html` · [مخفي] «💵 دولار أمريكي» · داخل `#currency-modal-box` · سلكته: `button` · المحدّد `#btn-curr-usd` · (pos.html:2234)
  - `pos.html` · [مخفي] «🇸🇾 ليرة سورية» · داخل `#v-checkout` · سلكته: `button` · المحدّد `#checkout-btn-syp` · (pos.html:1859)
  - `pos.html` · [مخفي] «التالي — مراجعة الفاتورة» · داخل `#v-checkout` · سلكته: `button` · المحدّد `[onclick="if(validateCheckout()){goTo('v-print');renderPrint()}"]` · (pos.html:1902)
- الخطوات: ① لكلّ زرّ بالقائمة: افتح الصفحة من المصدر المرفق وشخّص سبب الإخفاء (١/٢/٣ بالمقدّمة) ② اكتب دالّة الوصول بالمفتاح = النصّ حرفياً ③ الأزرار اللي تعذّر وصولها بتعليق `// تعذّر: <السبب>` ④ لا تنقر ولا تكتب ⑤ ملفّ واحد `tests/harness/reach/SH-D21h.js` بشكل `module.exports = { '<صفحة>.html': { '<نصّ>': async (pg) => {…} } }`.
- ممنوع: نقر · استدعاء دالّة كتابية · تعديل الصفحات أو `_btn_audit.js`.
- القبول: انظر المقدّمة (٤ بنود) + الجلسة بتشغّل `node tests/harness/t_btn_pos_h.js` وبترجّع الفشل.
- المزالق: مفتاح الخريطة = النصّ كما بالقائمة أعلاه حرفياً (الاختبار بيطابق النصّ الخام أو المنظَّف من الإيموجي) · `Escape` بيكبسها الاختبار بعد النقر · حجم الشاشة بيترجّع تلقائياً.

### SH-D22i
- العنوان: وصول الأزرار المخفيّة/الديناميكية لمهمّة SH-D21i (pos.html)
- كلام المالك: س2006 «اختبار «الزرّ يفعل شيء» لـ٨٢٤ زرّ بلا اختبار (٥١ صفحة)» — الجولة الثانية للمخفي والديناميكي
- الملفّات: `tests/harness/reach/SH-D21i.js` (جديد)
- للقراءة: `tests/harness/_btn_audit.js` · `tests/harness/reach/SH-D21a.js` (المثال المجرَّب) · `tests/harness/t_btn_pos_i.js` · `data/btn_calib/SH-D21i.json` · `tests/harness/h.js` · `pos.html`
- الحجم: و · للجلسة: لا
- الوضع الحالي: الاختبار t_btn_pos_i.js بينقر المرئي بس؛ 16 زرّ مخفي و7 ديناميكي ما بتنقر. القائمة (من المعايرة الحيّة — النصّ بالضبط هو مفتاح الخريطة):
  - `pos.html` · [ديناميكي] «سعر صرف الدولار» · (pos.html:1946)
  - `pos.html` · [مخفي] «🖨 اطبع بطابعتي» · داخل `#printer-profile-row` · سلكته: `button` · المحدّد `[onclick="printByProfile()"]` · (pos.html:2102)
  - `pos.html` · [مخفي] «طباعة A4» · داخل `#invoice-editor-wrap` · سلكته: `button` · المحدّد `[onclick="openPrintA4()"]` · (pos.html:2107)
  - `pos.html` · [مخفي] «صورة — A4» · داخل `#invoice-editor-wrap` · سلكته: `button` · المحدّد `[onclick="exportPNG('a4')"]` · (pos.html:2111)
  - `pos.html` · [مخفي] «طباعة حرارية» · داخل `#invoice-editor-wrap` · سلكته: `button` · المحدّد `[onclick="openPrintThermal()"]` · (pos.html:2115)
  - `pos.html` · [مخفي] «صورة — حراري» · داخل `#invoice-editor-wrap` · سلكته: `button` · المحدّد `[onclick="exportPNG('thermal')"]` · (pos.html:2119)
  - `pos.html` · [مخفي] «طباعة / تنزيل الفاتورة» · داخل `#v-success` · سلكته: `button` · المحدّد `[onclick="goTo('v-print')"]` · (pos.html:2172)
  - `pos.html` · [مخفي] «💵 دولار أمريكي USD - $» · داخل `#currency-modal-box` · سلكته: `button` · المحدّد `#btn-curr-usd`
  - `pos.html` · [مخفي] «🇸🇾 ليرة سورية SYP - S.P» · داخل `#currency-modal-box` · سلكته: `button` · المحدّد `#btn-curr-syp`
  - `pos.html` · [مخفي] «↩️ مرتجع كلي» · داخل `#v-refund` · سلكته: `button` · المحدّد `#refund-type-full` · (pos.html:2297)
  - `pos.html` · [مخفي] «🔄 مرتجع جزئي» · داخل `#v-refund` · سلكته: `button` · المحدّد `#refund-type-partial` · (pos.html:2300)
  - `pos.html` · [ديناميكي] «تحديث قائمة الفواتير» · (pos.html:2378)
  - `pos.html` · [ديناميكي] «قارئ الباركود — وجّه الكاميرا إلى باركود القطعة» · (pos.html:2434)
  - `pos.html` · [ديناميكي] «عدسة GMT — صوّر المنتج أو علبته فيجد اسمه في الجرد» · (pos.html:2436)
  - `pos.html` · [مخفي] «غير مجرود» · داخل `#sc-filters` · سلكته: `button` · المحدّد `#scf-uncounted` · (pos.html:2449)
  - `pos.html` · [مخفي] «فروقات» · داخل `#sc-filters` · سلكته: `button` · المحدّد `#scf-diff` · (pos.html:2450)
  - `pos.html` · [مخفي] «➕ منتج غير معرَّف» · داخل `#sc-admin` · سلكته: `button` · المحدّد `[onclick="scNewProduct()"]` · (pos.html:2454)
  - `pos.html` · [مخفي] «📦 منتجات فرعي» · داخل `#barcode-modal` · سلكته: `button` · المحدّد `#bc-tab-manual` · (pos.html:2481)
  - `pos.html` · [مخفي] «📶 طابعة الملصقات» · داخل `#barcode-modal` · سلكته: `button` · المحدّد `#bc-phomemo-btn` · (pos.html:2488)
  - `pos.html` · [مخفي] «🖨️ توليد وطباعة» · داخل `#barcode-modal` · سلكته: `button` · المحدّد `#bc-generate-btn` · (pos.html:1209)
  - `pos.html` · [ديناميكي] «استلم الآن» · بيتبنى بـ`loadIncomingTransfers()` (pos.html:3326)
  - `pos.html` · [ديناميكي] «🏷️ باركودات الفاتورة» · بيتبنى بـ`viewIncomingItems()` (pos.html:3427)
  - `pos.html` · [ديناميكي] «افتح الجرد» · بيتبنى بـ`_scReturnedNotice()` (pos.html:3783)
- الخطوات: ① لكلّ زرّ بالقائمة: افتح الصفحة من المصدر المرفق وشخّص سبب الإخفاء (١/٢/٣ بالمقدّمة) ② اكتب دالّة الوصول بالمفتاح = النصّ حرفياً ③ الأزرار اللي تعذّر وصولها بتعليق `// تعذّر: <السبب>` ④ لا تنقر ولا تكتب ⑤ ملفّ واحد `tests/harness/reach/SH-D21i.js` بشكل `module.exports = { '<صفحة>.html': { '<نصّ>': async (pg) => {…} } }`.
- ممنوع: نقر · استدعاء دالّة كتابية · تعديل الصفحات أو `_btn_audit.js`.
- القبول: انظر المقدّمة (٤ بنود) + الجلسة بتشغّل `node tests/harness/t_btn_pos_i.js` وبترجّع الفشل.
- المزالق: مفتاح الخريطة = النصّ كما بالقائمة أعلاه حرفياً (الاختبار بيطابق النصّ الخام أو المنظَّف من الإيموجي) · `Escape` بيكبسها الاختبار بعد النقر · حجم الشاشة بيترجّع تلقائياً.

### SH-D22j
- العنوان: وصول الأزرار المخفيّة/الديناميكية لمهمّة SH-D21j (pos.html)
- كلام المالك: س2006 «اختبار «الزرّ يفعل شيء» لـ٨٢٤ زرّ بلا اختبار (٥١ صفحة)» — الجولة الثانية للمخفي والديناميكي
- الملفّات: `tests/harness/reach/SH-D21j.js` (جديد)
- للقراءة: `tests/harness/_btn_audit.js` · `tests/harness/reach/SH-D21a.js` (المثال المجرَّب) · `tests/harness/t_btn_pos_j.js` · `data/btn_calib/SH-D21j.json` · `tests/harness/h.js` · `pos.html`
- الحجم: و · للجلسة: لا
- الوضع الحالي: الاختبار t_btn_pos_j.js بينقر المرئي بس؛ 1 زرّ مخفي و23 ديناميكي ما بتنقر. القائمة (من المعايرة الحيّة — النصّ بالضبط هو مفتاح الخريطة):
  - `pos.html` · [ديناميكي] «تحميل فواتير أقدم» · بيتبنى بـ`renderInvoiceHistory()` (pos.html:5147)
  - `pos.html` · [ديناميكي] «🧾 شوف السجلّ» · بيتبنى بـ`_posCashNotify()` (pos.html:5398)
  - `pos.html` · [ديناميكي] «📤 سجّل إنّي بعت» · بيتبنى بـ`openSendRemit()` (pos.html:5466)
  - `pos.html` · [مخفي] «🧾 حراري» · داخل `#invoice-editor-wrap` · سلكته: `button` · المحدّد `[onclick="openPrintThermal()"]` · (pos.html:2100)
  - `pos.html` · [ديناميكي] «عدسة GMT — صوّر المنتج أو علبته فيجد اسمه ويحدّده» · بيتبنى بـ`renderBcManualTab()` (pos.html:5955)
  - `pos.html` · [ديناميكي] «☑️ كل منتجات فرعي بكمياتها» · بيتبنى بـ`renderBcManualTab()` (pos.html:5958)
  - `pos.html` · [ديناميكي] «🧠 اسأل العقل عن « »»
  - `pos.html` · [ديناميكي] «📷 صوّره بالعدسة» · بيتبنى بـ`scRenderList()` (pos.html:6399)
  - `pos.html` · [ديناميكي] «عرض أخرى»
  - `pos.html` · [ديناميكي] «↩️ شيل» · (pos.html:2441)
  - `pos.html` · [ديناميكي] «وين أعداده؟ — الكمّية بكلّ فرع وآخر حركاته» · بيتبنى بـ`scRenderList()` (pos.html:6430)
  - `pos.html` · [ديناميكي] «🧠 اسأل العقل عن هالمنتج» · بيتبنى بـ`onclick()` (pos.html:6469)
  - `pos.html` · [ديناميكي] «صورة التوقيع» · بيتبنى بـ`scSaveDraft()` (pos.html:6554)
  - `pos.html` · [ديناميكي] «✅ ابدأ البيع» · بيتبنى بـ`render()` (pos.html:7092)
  - `pos.html` · [ديناميكي] «تخطي» · (pos.html:379)
  - `pos.html` · [ديناميكي] «إنقاص الكمية» · بيتبنى بـ`renderRefundItemsList()` (pos.html:7383)
  - `pos.html` · [ديناميكي] «زيادة الكمية» · بيتبنى بـ`renderRefundItemsList()` (pos.html:7386)
  - `pos.html` · [ديناميكي] «📜 سجلّ الفواتير» · بيتبنى بـ`_showRefundDone()` (pos.html:7826)
  - `pos.html` · [ديناميكي] «إزالة من الفاتورة» · بيتبنى بـ`renderCart()` (pos.html:8557)
  - `pos.html` · [ديناميكي] «↩️ تراجع آخر قراءة» · بيتبنى بـ`paint()` (pos.html:9037)
  - `pos.html` · [ديناميكي] «اختيار هذه الصورة» · بيتبنى بـ`posOfferGalleryHTML()` (pos.html:10678)
  - `pos.html` · [ديناميكي] «🧩 بيعها منتجات منفصلة بخصم العرض» · بيتبنى بـ`openProductDetail()` (pos.html:10780)
  - `pos.html` · [ديناميكي] «🧾 سجلّ الفواتير والحركة» · بيتبنى بـ`openProductDetail()` (pos.html:10781)
  - `pos.html` · [ديناميكي] «فاتورة # · · اضغط لفتح مسار المرتجع القائم»
- الخطوات: ① لكلّ زرّ بالقائمة: افتح الصفحة من المصدر المرفق وشخّص سبب الإخفاء (١/٢/٣ بالمقدّمة) ② اكتب دالّة الوصول بالمفتاح = النصّ حرفياً ③ الأزرار اللي تعذّر وصولها بتعليق `// تعذّر: <السبب>` ④ لا تنقر ولا تكتب ⑤ ملفّ واحد `tests/harness/reach/SH-D21j.js` بشكل `module.exports = { '<صفحة>.html': { '<نصّ>': async (pg) => {…} } }`.
- ممنوع: نقر · استدعاء دالّة كتابية · تعديل الصفحات أو `_btn_audit.js`.
- القبول: انظر المقدّمة (٤ بنود) + الجلسة بتشغّل `node tests/harness/t_btn_pos_j.js` وبترجّع الفشل.
- المزالق: مفتاح الخريطة = النصّ كما بالقائمة أعلاه حرفياً (الاختبار بيطابق النصّ الخام أو المنظَّف من الإيموجي) · `Escape` بيكبسها الاختبار بعد النقر · حجم الشاشة بيترجّع تلقائياً.

### SH-D22k
- العنوان: وصول الأزرار المخفيّة/الديناميكية لمهمّة SH-D21k (admin_pos.html)
- كلام المالك: س2006 «اختبار «الزرّ يفعل شيء» لـ٨٢٤ زرّ بلا اختبار (٥١ صفحة)» — الجولة الثانية للمخفي والديناميكي
- الملفّات: `tests/harness/reach/SH-D21k.js` (جديد)
- للقراءة: `tests/harness/_btn_audit.js` · `tests/harness/reach/SH-D21a.js` (المثال المجرَّب) · `tests/harness/t_btn_admin_pos_k.js` · `data/btn_calib/SH-D21k.json` · `tests/harness/h.js` · `admin_pos.html`
- الحجم: و · للجلسة: لا
- الوضع الحالي: الاختبار t_btn_admin_pos_k.js بينقر المرئي بس؛ 0 زرّ مخفي و14 ديناميكي ما بتنقر. القائمة (من المعايرة الحيّة — النصّ بالضبط هو مفتاح الخريطة):
  - `admin_pos.html` · [ديناميكي] «إدارة الحساب ↗» · بيتبنى بـ`renderUsersList()` (admin_pos.html:1332)
  - `admin_pos.html` · [ديناميكي] «مصاريف بانتظار موافقتك مراجعة ←»
  - `admin_pos.html` · [ديناميكي] «أظهرها وحدها» · بيتبنى بـ`need()` (admin_pos.html:1671)
  - `admin_pos.html` · [ديناميكي] «✅ الموافقة على العمولة وإخطار الفرع» · بيتبنى بـ`serialCodesOf()` (admin_pos.html:1937)
  - `admin_pos.html` · [ديناميكي] «🔄 تحصيل فاتورة — إبقاء العمولة ديناً للفرع» · بيتبنى بـ`serialCodesOf()` (admin_pos.html:1951)
  - `admin_pos.html` · [ديناميكي] «✅ موافقة وإخطار الفرع» · بيتبنى بـ`approveCommission()` (admin_pos.html:2025)
  - `admin_pos.html` · [ديناميكي] «✅ موافقة على العمولة» · بيتبنى بـ`serialCodesOf()` (admin_pos.html:1937)
  - `admin_pos.html` · [ديناميكي] «إعادة ضبط» · بيتبنى بـ`renderCommissions()` (admin_pos.html:2970)
  - `admin_pos.html` · [ديناميكي] «راجِعها وصفّرها» · بيتبنى بـ`_t9_scan()` (admin_pos.html:3175)
  - `admin_pos.html` · [ديناميكي] «صفّر الـ عمولة وسجّل السبب»
  - `admin_pos.html` · [ديناميكي] «💵 سحب من صندوق» · بيتبنى بـ`onclick()` (admin_pos.html:3341)
  - `admin_pos.html` · [ديناميكي] «💵 سحب من الصندوق» · بيتبنى بـ`onclick()` (admin_pos.html:3378)
  - `admin_pos.html` · [ديناميكي] «💰 بدون عمولات» · بيتبنى بـ`onclick()` (admin_pos.html:3367)
  - `admin_pos.html` · [ديناميكي] «💵 مع خصم العمولات» · بيتبنى بـ`openPartialCollectModal()` (admin_pos.html:3427)
- الخطوات: ① لكلّ زرّ بالقائمة: افتح الصفحة من المصدر المرفق وشخّص سبب الإخفاء (١/٢/٣ بالمقدّمة) ② اكتب دالّة الوصول بالمفتاح = النصّ حرفياً ③ الأزرار اللي تعذّر وصولها بتعليق `// تعذّر: <السبب>` ④ لا تنقر ولا تكتب ⑤ ملفّ واحد `tests/harness/reach/SH-D21k.js` بشكل `module.exports = { '<صفحة>.html': { '<نصّ>': async (pg) => {…} } }`.
- ممنوع: نقر · استدعاء دالّة كتابية · تعديل الصفحات أو `_btn_audit.js`.
- القبول: انظر المقدّمة (٤ بنود) + الجلسة بتشغّل `node tests/harness/t_btn_admin_pos_k.js` وبترجّع الفشل.
- المزالق: مفتاح الخريطة = النصّ كما بالقائمة أعلاه حرفياً (الاختبار بيطابق النصّ الخام أو المنظَّف من الإيموجي) · `Escape` بيكبسها الاختبار بعد النقر · حجم الشاشة بيترجّع تلقائياً.

### SH-D22l
- العنوان: وصول الأزرار المخفيّة/الديناميكية لمهمّة SH-D21l (admin_pos.html)
- كلام المالك: س2006 «اختبار «الزرّ يفعل شيء» لـ٨٢٤ زرّ بلا اختبار (٥١ صفحة)» — الجولة الثانية للمخفي والديناميكي
- الملفّات: `tests/harness/reach/SH-D21l.js` (جديد)
- للقراءة: `tests/harness/_btn_audit.js` · `tests/harness/reach/SH-D21a.js` (المثال المجرَّب) · `tests/harness/t_btn_admin_pos_l.js` · `data/btn_calib/SH-D21l.json` · `tests/harness/h.js` · `admin_pos.html`
- الحجم: و · للجلسة: لا
- الوضع الحالي: الاختبار t_btn_admin_pos_l.js بينقر المرئي بس؛ 0 زرّ مخفي و16 ديناميكي ما بتنقر. القائمة (من المعايرة الحيّة — النصّ بالضبط هو مفتاح الخريطة):
  - `admin_pos.html` · [ديناميكي] «🔄 تحصيل مع اقتطاع العمولة» · بيتبنى بـ`branchDebtInvoiceRowHtml()` (admin_pos.html:3970)
  - `admin_pos.html` · [ديناميكي] «🏪 مصروف فرع» · بيتبنى بـ`_isDr()` (admin_pos.html:4163)
  - `admin_pos.html` · [ديناميكي] «📇 جهات الاتصال» · بيتبنى بـ`renderCustomers()` (admin_pos.html:4766)
  - `admin_pos.html` · [ديناميكي] «🔄 مزامنة العملاء من كل مكان» · بيتبنى بـ`renderCustomers()` (admin_pos.html:4767)
  - `admin_pos.html` · [ديناميكي] «تعيين المصدر» · بيتبنى بـ`totalSpent()` (admin_pos.html:4875)
  - `admin_pos.html` · [ديناميكي] «🚫 حظر العميل» · بيتبنى بـ`totalSpent()` (admin_pos.html:4887)
  - `admin_pos.html` · [ديناميكي] «📋 فواتيره» · بيتبنى بـ`exportCustomersVcf()` (admin_pos.html:4807)
  - `admin_pos.html` · [ديناميكي] «✏️ الاسم والعنوان» · بيتبنى بـ`editCustomerInfo()` (admin_pos.html:4730)
  - `admin_pos.html` · [ديناميكي] «👤 الملف الكامل» · بيتبنى بـ`totalSpent()` (admin_pos.html:4894)
  - `admin_pos.html` · [ديناميكي] «📦 من أوردر» · بيتبنى بـ`row()` (admin_pos.html:5073)
  - `admin_pos.html` · [ديناميكي] «🏷️ عرض على منتج» · بيتبنى بـ`renderOffers()` (admin_pos.html:5714)
  - `admin_pos.html` · [ديناميكي] «📋 نسخ للنشر» · بيتبنى بـ`renderOffers()` (admin_pos.html:5751)
  - `admin_pos.html` · [ديناميكي] «✅ تحديد الكل» · بيتبنى بـ`renderProductSelector()` (admin_pos.html:5813)
  - `admin_pos.html` · [ديناميكي] «🏷️ منتج فردي» · بيتبنى بـ`openCreateOfferModal()` (admin_pos.html:5900)
  - `admin_pos.html` · [ديناميكي] «📦 باقة منتجات» · بيتبنى بـ`renderOffers()` (admin_pos.html:5721)
  - `admin_pos.html` · [ديناميكي] «📋 نسخ الكود» · بيتبنى بـ`renderCoupons()` (admin_pos.html:6152)
- الخطوات: ① لكلّ زرّ بالقائمة: افتح الصفحة من المصدر المرفق وشخّص سبب الإخفاء (١/٢/٣ بالمقدّمة) ② اكتب دالّة الوصول بالمفتاح = النصّ حرفياً ③ الأزرار اللي تعذّر وصولها بتعليق `// تعذّر: <السبب>` ④ لا تنقر ولا تكتب ⑤ ملفّ واحد `tests/harness/reach/SH-D21l.js` بشكل `module.exports = { '<صفحة>.html': { '<نصّ>': async (pg) => {…} } }`.
- ممنوع: نقر · استدعاء دالّة كتابية · تعديل الصفحات أو `_btn_audit.js`.
- القبول: انظر المقدّمة (٤ بنود) + الجلسة بتشغّل `node tests/harness/t_btn_admin_pos_l.js` وبترجّع الفشل.
- المزالق: مفتاح الخريطة = النصّ كما بالقائمة أعلاه حرفياً (الاختبار بيطابق النصّ الخام أو المنظَّف من الإيموجي) · `Escape` بيكبسها الاختبار بعد النقر · حجم الشاشة بيترجّع تلقائياً.

### SH-D22m
- العنوان: وصول الأزرار المخفيّة/الديناميكية لمهمّة SH-D21m (admin_pos.html)
- كلام المالك: س2006 «اختبار «الزرّ يفعل شيء» لـ٨٢٤ زرّ بلا اختبار (٥١ صفحة)» — الجولة الثانية للمخفي والديناميكي
- الملفّات: `tests/harness/reach/SH-D21m.js` (جديد)
- للقراءة: `tests/harness/_btn_audit.js` · `tests/harness/reach/SH-D21a.js` (المثال المجرَّب) · `tests/harness/t_btn_admin_pos_m.js` · `data/btn_calib/SH-D21m.json` · `tests/harness/h.js` · `admin_pos.html`
- الحجم: و · للجلسة: لا
- الوضع الحالي: الاختبار t_btn_admin_pos_m.js بينقر المرئي بس؛ 0 زرّ مخفي و16 ديناميكي ما بتنقر. القائمة (من المعايرة الحيّة — النصّ بالضبط هو مفتاح الخريطة):
  - `admin_pos.html` · [ديناميكي] «✓ تعليم كمستخدَم» · بيتبنى بـ`renderCoupons()` (admin_pos.html:6153)
  - `admin_pos.html` · [ديناميكي] «% نسبة مئوية» · بيتبنى بـ`openCreateCouponModal()` (admin_pos.html:6195)
  - `admin_pos.html` · [ديناميكي] «👥 زبائن المتجر ⇐ 📸 طلبات الستوري»
  - `admin_pos.html` · [ديناميكي] «✅ شارك ستوري — أعطه الكوبون» · بيتبنى بـ`openStoryForCustomer()` (admin_pos.html:6472)
  - `admin_pos.html` · [ديناميكي] «📊 قياس الحملة» · بيتبنى بـ`st()` (admin_pos.html:6543)
  - `admin_pos.html` · [ديناميكي] «✅ ابدأ الاستخدام» · بيتبنى بـ`render()` (admin_pos.html:6852)
  - `admin_pos.html` · [ديناميكي] «تخطي الشرح» · بيتبنى بـ`render()` (admin_pos.html:6855)
  - `admin_pos.html` · [ديناميكي] «عرض الكشف وطباعته» · بيتبنى بـ`openStatement()` (admin_pos.html:7176)
  - `admin_pos.html` · [ديناميكي] «✏️ رصيد افتتاحيّ» · بيتبنى بـ`accEditOpening()` (admin_pos.html:7056)
  - `admin_pos.html` · [ديناميكي] «💵 دخل مال للصندوق» · بيتبنى بـ`accFinMove()` (admin_pos.html:6988)
  - `admin_pos.html` · [ديناميكي] «➖ طلع مال» · بيتبنى بـ`accFinMove()` (admin_pos.html:6988)
  - `admin_pos.html` · [ديناميكي] «⚙️ مصدر المال» · بيتبنى بـ`accLoadOpening()` (admin_pos.html:6974)
  - `admin_pos.html` · [ديناميكي] «اعرض كل الفترة» · بيتبنى بـ`_row()` (admin_pos.html:7504)
  - `admin_pos.html` · [ديناميكي] «راجعها وأخصمها» · بيتبنى بـ`_row()` (admin_pos.html:7518)
  - `admin_pos.html` · [ديناميكي] «🧾 تفاصيل كاملة» · بيتبنى بـ`openSaleReview()` (admin_pos.html:8344)
  - `admin_pos.html` · [ديناميكي] «⏭️ لاحقاً» · بيتبنى بـ`offerCustomerFeedback()` (admin_pos.html:2152)
- الخطوات: ① لكلّ زرّ بالقائمة: افتح الصفحة من المصدر المرفق وشخّص سبب الإخفاء (١/٢/٣ بالمقدّمة) ② اكتب دالّة الوصول بالمفتاح = النصّ حرفياً ③ الأزرار اللي تعذّر وصولها بتعليق `// تعذّر: <السبب>` ④ لا تنقر ولا تكتب ⑤ ملفّ واحد `tests/harness/reach/SH-D21m.js` بشكل `module.exports = { '<صفحة>.html': { '<نصّ>': async (pg) => {…} } }`.
- ممنوع: نقر · استدعاء دالّة كتابية · تعديل الصفحات أو `_btn_audit.js`.
- القبول: انظر المقدّمة (٤ بنود) + الجلسة بتشغّل `node tests/harness/t_btn_admin_pos_m.js` وبترجّع الفشل.
- المزالق: مفتاح الخريطة = النصّ كما بالقائمة أعلاه حرفياً (الاختبار بيطابق النصّ الخام أو المنظَّف من الإيموجي) · `Escape` بيكبسها الاختبار بعد النقر · حجم الشاشة بيترجّع تلقائياً.

### SH-D22n
- العنوان: وصول الأزرار المخفيّة/الديناميكية لمهمّة SH-D21n (purchase.html)
- كلام المالك: س2006 «اختبار «الزرّ يفعل شيء» لـ٨٢٤ زرّ بلا اختبار (٥١ صفحة)» — الجولة الثانية للمخفي والديناميكي
- الملفّات: `tests/harness/reach/SH-D21n.js` (جديد)
- للقراءة: `tests/harness/_btn_audit.js` · `tests/harness/reach/SH-D21a.js` (المثال المجرَّب) · `tests/harness/t_btn_purchase_n.js` · `data/btn_calib/SH-D21n.json` · `tests/harness/h.js` · `purchase.html`
- الحجم: و · للجلسة: لا
- الوضع الحالي: الاختبار t_btn_purchase_n.js بينقر المرئي بس؛ 12 زرّ مخفي و0 ديناميكي ما بتنقر. القائمة (من المعايرة الحيّة — النصّ بالضبط هو مفتاح الخريطة):
  - `purchase.html` · [مخفي] «⚡ مشتريات فورية تنزيل فوري على نقطة البيع» · داخل `#purchase-type-modal` · سلكته: `button` · المحدّد `[onclick="openInstantMode()"]`
  - `purchase.html` · [مخفي] «🇩🇪 أوروبية / ألمانيا» · داخل `#addModal` · سلكته: `button` · المحدّد `#btn-germany` · يُبنى بـ`setTimeout()` (purchase.html:492)
  - `purchase.html` · [مخفي] «🇨🇳 صينية» · داخل `#addModal` · سلكته: `button` · المحدّد `#btn-china` · يُبنى بـ`setTimeout()` (purchase.html:274)
  - `purchase.html` · [مخفي] «🚢 دخلت الشحن اليوم» · داخل `#addModal` · سلكته: `button` · المحدّد `[onclick="markShippedToday()"]` · يُبنى بـ`setTimeout()` (purchase.html:588)
  - `purchase.html` · [مخفي] «↩️ تراجع عن آخر زيادة» · داخل `#addModal` · سلكته: `button` · المحدّد `[onclick="GMTPoExtra.undo()"]` · (purchase.html:619)
  - `purchase.html` · [مخفي] «🔍 العدسة: صوّر المنتج أو علبته» · داخل `#addModal` · سلكته: `button` · المحدّد `[onclick="purLens('cart')"]` · (purchase.html:624)
  - `purchase.html` · [مخفي] «تحميل النموذج» · داخل `#addModal` · سلكته: `button` · المحدّد `[onclick="dlTemplate()"]` · (purchase.html:652)
  - `purchase.html` · [مخفي] «توزيع على سعر الشراء» · داخل `#addModal` · سلكته: `button` · المحدّد `[onclick="calcCosts()"]` · (purchase.html:683)
  - `purchase.html` · [مخفي] «معاينة وطباعة الفاتورة» · داخل `#addModal` · سلكته: `button` · المحدّد `[onclick="openInvModal()"]` · (purchase.html:749)
  - `purchase.html` · [مخفي] «الشحن والمرفقات» · داخل `#inv-edit-tools` · سلكته: `button` · المحدّد `#inv-ship-btn` · (purchase.html:1004)
  - `purchase.html` · [مخفي] «💡 عبّئ الأسعار الناقصة» · داخل `#inv-edit-tools` · سلكته: `button` · المحدّد `#inv-fill-btn` · (purchase.html:1008)
  - `purchase.html` · [مخفي] «نسخة HTML» · داخل `#inv-toolbar` · سلكته: `button` · المحدّد `[onclick="exportInvHTML()"]` · (purchase.html:1048)
- الخطوات: ① لكلّ زرّ بالقائمة: افتح الصفحة من المصدر المرفق وشخّص سبب الإخفاء (١/٢/٣ بالمقدّمة) ② اكتب دالّة الوصول بالمفتاح = النصّ حرفياً ③ الأزرار اللي تعذّر وصولها بتعليق `// تعذّر: <السبب>` ④ لا تنقر ولا تكتب ⑤ ملفّ واحد `tests/harness/reach/SH-D21n.js` بشكل `module.exports = { '<صفحة>.html': { '<نصّ>': async (pg) => {…} } }`.
- ممنوع: نقر · استدعاء دالّة كتابية · تعديل الصفحات أو `_btn_audit.js`.
- القبول: انظر المقدّمة (٤ بنود) + الجلسة بتشغّل `node tests/harness/t_btn_purchase_n.js` وبترجّع الفشل.
- المزالق: مفتاح الخريطة = النصّ كما بالقائمة أعلاه حرفياً (الاختبار بيطابق النصّ الخام أو المنظَّف من الإيموجي) · `Escape` بيكبسها الاختبار بعد النقر · حجم الشاشة بيترجّع تلقائياً.

### SH-D22o
- العنوان: وصول الأزرار المخفيّة/الديناميكية لمهمّة SH-D21o (purchase.html)
- كلام المالك: س2006 «اختبار «الزرّ يفعل شيء» لـ٨٢٤ زرّ بلا اختبار (٥١ صفحة)» — الجولة الثانية للمخفي والديناميكي
- الملفّات: `tests/harness/reach/SH-D21o.js` (جديد)
- للقراءة: `tests/harness/_btn_audit.js` · `tests/harness/reach/SH-D21a.js` (المثال المجرَّب) · `tests/harness/t_btn_purchase_o.js` · `data/btn_calib/SH-D21o.json` · `tests/harness/h.js` · `purchase.html`
- الحجم: و · للجلسة: لا
- الوضع الحالي: الاختبار t_btn_purchase_o.js بينقر المرئي بس؛ 6 زرّ مخفي و11 ديناميكي ما بتنقر. القائمة (من المعايرة الحيّة — النصّ بالضبط هو مفتاح الخريطة):
  - `purchase.html` · [مخفي] «طباعة النشرة» · داخل `#inv-toolbar` · سلكته: `button` · المحدّد `[onclick="printPriceList()"]` · (purchase.html:1075)
  - `purchase.html` · [مخفي] «JSON هذه الفاتورة» · داخل `#inv-toolbar` · سلكته: `button` · المحدّد `[onclick="exportInvJSON()"]` · (purchase.html:1123)
  - `purchase.html` · [مخفي] «✔ تطبيق الكلفة الواصلة على الفاتورة» · داخل `#packModal` · سلكته: `button` · المحدّد `#pack-apply` · (purchase.html:1160)
  - `purchase.html` · [ديناميكي] «➕ أنشئ شحنة للفاتورة» · بيتبنى بـ`paint()` (purchase.html:1407)
  - `purchase.html` · [ديناميكي] «🔄 جرّب هلّق» · بيتبنى بـ`purLoadFail()` (purchase.html:1526)
  - `purchase.html` · [ديناميكي] «🛃 البيان الجمركي: الكراتين · البند الجمركي · الوزن · الرسوم» · بيتبنى بـ`makeImportCard()` (purchase.html:1742)
  - `purchase.html` · [ديناميكي] «عرض الفاتورة» · بيتبنى بـ`makeImportCard()` (purchase.html:1755)
  - `purchase.html` · [ديناميكي] «🔄 غيّر المرحلة» · بيتبنى بـ`poShipStagePay()` (purchase.html:1351)
  - `purchase.html` · [ديناميكي] «📎 المستندات: فاتورة المورّد الورقية» · بيتبنى بـ`makeInstantCard()` (purchase.html:1787)
  - `purchase.html` · [ديناميكي] «ℹ️ تفاصيل»
  - `purchase.html` · [ديناميكي] «رجّع للتلقائي» · بيتبنى بـ`_exEditLink()` (purchase.html:3730)
  - `purchase.html` · [ديناميكي] «طبّق على الكل» · بيتبنى بـ`_canRecv()` (purchase.html:5432)
  - `purchase.html` · [ديناميكي] «📥 استيراد للنظام» · بيتبنى بـ`onerror()` (purchase.html:5955)
  - `purchase.html` · [مخفي] «✅ تطبيق القرارات المختارة» · داخل `#conflictModal` · سلكته: `button` · المحدّد `[onclick="applyConflictDecisions()"]` · يُبنى بـ`gmtAutoCompat()` (purchase.html:7277)
  - `purchase.html` · [مخفي] «✏️ كل شيء من الفاتورة» · داخل `#conflictModal` · سلكته: `button` · المحدّد `[onclick="applyAllFromInv()"]` · يُبنى بـ`gmtAutoCompat()` (purchase.html:7280)
  - `purchase.html` · [مخفي] «💾 احتفظ بالمخزون» · داخل `#conflictModal` · سلكته: `button` · المحدّد `[onclick="skipAllConflicts()"]` · يُبنى بـ`skipAllConflicts()` (purchase.html:7128)
  - `purchase.html` · [ديناميكي] «تخطي» · بيتبنى بـ`importAllInvoicesJSON()` (purchase.html:7209)
- الخطوات: ① لكلّ زرّ بالقائمة: افتح الصفحة من المصدر المرفق وشخّص سبب الإخفاء (١/٢/٣ بالمقدّمة) ② اكتب دالّة الوصول بالمفتاح = النصّ حرفياً ③ الأزرار اللي تعذّر وصولها بتعليق `// تعذّر: <السبب>` ④ لا تنقر ولا تكتب ⑤ ملفّ واحد `tests/harness/reach/SH-D21o.js` بشكل `module.exports = { '<صفحة>.html': { '<نصّ>': async (pg) => {…} } }`.
- ممنوع: نقر · استدعاء دالّة كتابية · تعديل الصفحات أو `_btn_audit.js`.
- القبول: انظر المقدّمة (٤ بنود) + الجلسة بتشغّل `node tests/harness/t_btn_purchase_o.js` وبترجّع الفشل.
- المزالق: مفتاح الخريطة = النصّ كما بالقائمة أعلاه حرفياً (الاختبار بيطابق النصّ الخام أو المنظَّف من الإيموجي) · `Escape` بيكبسها الاختبار بعد النقر · حجم الشاشة بيترجّع تلقائياً.

### SH-D22p
- العنوان: وصول الأزرار المخفيّة/الديناميكية لمهمّة SH-D21p (center.html, admin_store.html)
- كلام المالك: س2006 «اختبار «الزرّ يفعل شيء» لـ٨٢٤ زرّ بلا اختبار (٥١ صفحة)» — الجولة الثانية للمخفي والديناميكي
- الملفّات: `tests/harness/reach/SH-D21p.js` (جديد)
- للقراءة: `tests/harness/_btn_audit.js` · `tests/harness/reach/SH-D21a.js` (المثال المجرَّب) · `tests/harness/t_btn_center_p.js` · `data/btn_calib/SH-D21p.json` · `tests/harness/h.js` · `center.html` · `admin_store.html`
- الحجم: و · للجلسة: لا
- الوضع الحالي: الاختبار t_btn_center_p.js بينقر المرئي بس؛ 16 زرّ مخفي و2 ديناميكي ما بتنقر. القائمة (من المعايرة الحيّة — النصّ بالضبط هو مفتاح الخريطة):
  - `center.html` · [مخفي] «ما نُشر للمستخدمين» · داخل `#jr-tabs` · سلكته: `button` · المحدّد `[data-j="news"]` · يُبنى بـ`setTimeout()` (center.html:155)
  - `center.html` · [مخفي] «🛡️ افتح صفحة بوتات الحماية» · داخل `#p-bots` · سلكته: `a` · المحدّد `[data-gwn-pos="1"]` · يُبنى بـ`setTimeout()` (center.html:298)
  - `center.html` · [مخفي] «🧪 شغّل كل الاختبارات الآن» · داخل `#p-tests` · سلكته: `button` · المحدّد `#run-tests` · يُبنى بـ`setTimeout()` (center.html:316)
  - `center.html` · [مخفي] «👔 تقرير المالك» · داخل `#p-reports` · سلكته: `button` · المحدّد `[data-doc="تقرير_المالك_بلغة_واضحة.md"]` · يُبنى بـ`setTimeout()` (center.html:326)
  - `center.html` · [مخفي] «🗄️ أخطاء SQL» · داخل `#p-reports` · سلكته: `button` · المحدّد `[data-doc="سجل_أخطاء_SQL_الخفية.md"]` · يُبنى بـ`setTimeout()` (center.html:327)
  - `center.html` · [مخفي] «🔧 خطة الصيانة» · داخل `#p-reports` · سلكته: `button` · المحدّد `[data-doc="خطة_الصيانة.md"]` · يُبنى بـ`setTimeout()` (center.html:328)
  - `center.html` · [مخفي] «🏗️ خطة إعادة التأهيل الشاملة» · داخل `#p-changelog` · سلكته: `button` · المحدّد `[data-doc="خطة_إعادة_التأهيل_الشاملة.md"]` · يُبنى بـ`setTimeout()` (center.html:336)
  - `center.html` · [مخفي] «🚀 دليل النشر والتحديث» · داخل `#p-changelog` · سلكته: `button` · المحدّد `[data-doc="دليل_النشر_والتحديث_2026-07-24.md"]` · يُبنى بـ`setTimeout()` (center.html:338)
  - `center.html` · [مخفي] «🔑 افتح صفحة إدارة كلمات السر» · داخل `#p-passwords` · سلكته: `a` · المحدّد `[data-gwn-pos="1"]` · يُبنى بـ`setTimeout()` (center.html:358)
  - `center.html` · [مخفي] «📌 ملخص الجلسة الكامل» · داخل `#p-docs` · سلكته: `button` · المحدّد `[data-doc="📌_ملخص_الجلسة_الكامل_2026-08-03.md"]` · يُبنى بـ`setTimeout()` (center.html:372)
  - `center.html` · [مخفي] «🧭 خطة الأسئلة والنقاش» · داخل `#p-docs` · سلكته: `button` · المحدّد `[data-doc="خطة_الأسئلة_والنقاش.md"]` · يُبنى بـ`setTimeout()` (center.html:373)
  - `center.html` · [مخفي] «📒 سجل النواقص والقرارات» · داخل `#p-docs` · سلكته: `button` · المحدّد `[data-doc="سجل_النواقص_وسجل_القرارات.md"]` · يُبنى بـ`setTimeout()` (center.html:374)
  - `center.html` · [مخفي] «🔍 التدقيق الشامل» · داخل `#p-docs` · سلكته: `button` · المحدّد `[data-doc="التدقيق_الشامل_2026-08-03.md"]` · يُبنى بـ`setTimeout()` (center.html:375)
  - `center.html` · [مخفي] «🔑 ملخص التسليم» · داخل `#p-docs` · سلكته: `button` · المحدّد `[data-doc="ملخص_تسليم_الجلسة_2026-08-03.md"]` · يُبنى بـ`setTimeout()` (center.html:376)
  - `center.html` · [مخفي] «🗄️ سجل أخطاء SQL» · داخل `#p-docs` · سلكته: `button` · المحدّد `[data-doc="سجل_أخطاء_SQL_الخفية.md"]` · يُبنى بـ`setTimeout()` (center.html:381)
  - `center.html` · [مخفي] «📋 سجل الجلسة» · داخل `#p-docs` · سلكته: `button` · المحدّد `[data-doc="سجل_الجلسة_الكامل_2026-07-16.md"]` · يُبنى بـ`setTimeout()` (center.html:384)
  - `admin_store.html` · [ديناميكي] «رابط URL» · بيتبنى بـ`_veBuildProductForm()` (admin_store.html:2721)
  - `admin_store.html` · [ديناميكي] «🔗 ادمج» · بيتبنى بـ`onclick()` (admin_store.html:3220)
- الخطوات: ① لكلّ زرّ بالقائمة: افتح الصفحة من المصدر المرفق وشخّص سبب الإخفاء (١/٢/٣ بالمقدّمة) ② اكتب دالّة الوصول بالمفتاح = النصّ حرفياً ③ الأزرار اللي تعذّر وصولها بتعليق `// تعذّر: <السبب>` ④ لا تنقر ولا تكتب ⑤ ملفّ واحد `tests/harness/reach/SH-D21p.js` بشكل `module.exports = { '<صفحة>.html': { '<نصّ>': async (pg) => {…} } }`.
- ممنوع: نقر · استدعاء دالّة كتابية · تعديل الصفحات أو `_btn_audit.js`.
- القبول: انظر المقدّمة (٤ بنود) + الجلسة بتشغّل `node tests/harness/t_btn_center_p.js` وبترجّع الفشل.
- المزالق: مفتاح الخريطة = النصّ كما بالقائمة أعلاه حرفياً (الاختبار بيطابق النصّ الخام أو المنظَّف من الإيموجي) · `Escape` بيكبسها الاختبار بعد النقر · حجم الشاشة بيترجّع تلقائياً.

### SH-D22q
- العنوان: وصول الأزرار المخفيّة/الديناميكية لمهمّة SH-D21q (admin_site.html, home.html, مركز_القيادة.html)
- كلام المالك: س2006 «اختبار «الزرّ يفعل شيء» لـ٨٢٤ زرّ بلا اختبار (٥١ صفحة)» — الجولة الثانية للمخفي والديناميكي
- الملفّات: `tests/harness/reach/SH-D21q.js` (جديد)
- للقراءة: `tests/harness/_btn_audit.js` · `tests/harness/reach/SH-D21a.js` (المثال المجرَّب) · `tests/harness/t_btn_admin_site_q.js` · `data/btn_calib/SH-D21q.json` · `tests/harness/h.js` · `admin_site.html` · `home.html` · `مركز_القيادة.html`
- الحجم: و · للجلسة: لا
- الوضع الحالي: الاختبار t_btn_admin_site_q.js بينقر المرئي بس؛ 0 زرّ مخفي و31 ديناميكي ما بتنقر. القائمة (من المعايرة الحيّة — النصّ بالضبط هو مفتاح الخريطة):
  - `admin_site.html` · [ديناميكي] «نظرة عامة» · بيتبنى بـ`setTimeout()` (admin_site.html:386)
  - `admin_site.html` · [ديناميكي] «إعدادات الموقع» · بيتبنى بـ`setTimeout()` (admin_site.html:392)
  - `admin_site.html` · [ديناميكي] «وكلاؤنا المعتمدون» · بيتبنى بـ`setTimeout()` (admin_site.html:400)
  - `admin_site.html` · [ديناميكي] «السلايدر الرئيسي» · بيتبنى بـ`setTimeout()` (admin_site.html:404)
  - `admin_site.html` · [ديناميكي] «بطاقات الخدمات» · بيتبنى بـ`setTimeout()` (admin_site.html:408)
  - `admin_site.html` · [ديناميكي] «البانرات» · بيتبنى بـ`setTimeout()` (admin_site.html:412)
  - `admin_site.html` · [ديناميكي] «الروابط السريعة» · بيتبنى بـ`setTimeout()` (admin_site.html:416)
  - `admin_site.html` · [ديناميكي] «لماذا تختارنا» · بيتبنى بـ`setTimeout()` (admin_site.html:420)
  - `admin_site.html` · [ديناميكي] «الأخبار والعروض» · بيتبنى بـ`setTimeout()` (admin_site.html:424)
  - `admin_site.html` · [ديناميكي] «الفوتر / السوشيال» · بيتبنى بـ`setTimeout()` (admin_site.html:428)
  - `admin_site.html` · [ديناميكي] «معاينة الموقع» · بيتبنى بـ`setTimeout()` (admin_site.html:444)
  - `admin_site.html` · [ديناميكي] «اختبار الاتصال» · بيتبنى بـ`setTimeout()` (admin_site.html:469)
  - `home.html` · [ديناميكي] «مركز الإشعارات» · بيتبنى بـ`topbar()` (home.html:456)
  - `home.html` · [ديناميكي] «فتح مساعد عقل النظام» · بيتبنى بـ`home()` (home.html:611)
  - `home.html` · [ديناميكي] «إزالة من هذا الجهاز» · بيتبنى بـ`acctRows()` (home.html:648)
  - `home.html` · [ديناميكي] «تتبّع الشحنة» · بيتبنى بـ`auth()` (home.html:729)
  - `home.html` · [ديناميكي] «أكمل الآن» · بيتبنى بـ`fillDevice()` (home.html:1094)
  - `مركز_القيادة.html` · [ديناميكي] «أعد المحاولة» · بيتبنى بـ`load()` (مركز_القيادة.html:178)
  - `مركز_القيادة.html` · [ديناميكي] «القسم بالخطّة ↗» · بيتبنى بـ`draw()` (مركز_القيادة.html:420)
  - `مركز_القيادة.html` · [ديناميكي] «📦 جهّز حزمة لذراع خارجي» · بيتبنى بـ`draw()` (مركز_القيادة.html:428)
  - `مركز_القيادة.html` · [ديناميكي] «انسخ الحزمة» · بيتبنى بـ`onclick()` (مركز_القيادة.html:440)
  - `مركز_القيادة.html` · [ديناميكي] «نزّلها .md» · بيتبنى بـ`onclick()` (مركز_القيادة.html:440)
  - `مركز_القيادة.html` · [ديناميكي] «📋 انسخ نصّ الاستئناف» · بيتبنى بـ`stateHTML()` (مركز_القيادة.html:546)
  - `مركز_القيادة.html` · [ديناميكي] «📦 انسخ الحزمة» · بيتبنى بـ`onclick()` (مركز_القيادة.html:440)
  - `مركز_القيادة.html` · [ديناميكي] «📋 انسخ الطلب للجلسة» · بيتبنى بـ`vReady()` (مركز_القيادة.html:578)
  - `مركز_القيادة.html` · [ديناميكي] «✔ سلّمت ⇐ الجاية»
  - `مركز_القيادة.html` · [ديناميكي] «كلّ شي JSON» · بيتبنى بـ`vExport()` (مركز_القيادة.html:835)
  - `مركز_القيادة.html` · [ديناميكي] «الرسائل JSON» · بيتبنى بـ`vExport()` (مركز_القيادة.html:835)
  - `مركز_القيادة.html` · [ديناميكي] «البنود CSV» · بيتبنى بـ`vExport()` (مركز_القيادة.html:835)
  - `مركز_القيادة.html` · [ديناميكي] «ملخّص Markdown» · بيتبنى بـ`vExport()` (مركز_القيادة.html:835)
  - `مركز_القيادة.html` · [ديناميكي] «انسخ التعليمات» · بيتبنى بـ`vExport()` (مركز_القيادة.html:836)
- الخطوات: ① لكلّ زرّ بالقائمة: افتح الصفحة من المصدر المرفق وشخّص سبب الإخفاء (١/٢/٣ بالمقدّمة) ② اكتب دالّة الوصول بالمفتاح = النصّ حرفياً ③ الأزرار اللي تعذّر وصولها بتعليق `// تعذّر: <السبب>` ④ لا تنقر ولا تكتب ⑤ ملفّ واحد `tests/harness/reach/SH-D21q.js` بشكل `module.exports = { '<صفحة>.html': { '<نصّ>': async (pg) => {…} } }`.
- ممنوع: نقر · استدعاء دالّة كتابية · تعديل الصفحات أو `_btn_audit.js`.
- القبول: انظر المقدّمة (٤ بنود) + الجلسة بتشغّل `node tests/harness/t_btn_admin_site_q.js` وبترجّع الفشل.
- المزالق: مفتاح الخريطة = النصّ كما بالقائمة أعلاه حرفياً (الاختبار بيطابق النصّ الخام أو المنظَّف من الإيموجي) · `Escape` بيكبسها الاختبار بعد النقر · حجم الشاشة بيترجّع تلقائياً.

### SH-D22r
- العنوان: وصول الأزرار المخفيّة/الديناميكية لمهمّة SH-D21r (guarantee.html, bridge.html, quote.html)
- كلام المالك: س2006 «اختبار «الزرّ يفعل شيء» لـ٨٢٤ زرّ بلا اختبار (٥١ صفحة)» — الجولة الثانية للمخفي والديناميكي
- الملفّات: `tests/harness/reach/SH-D21r.js` (جديد)
- للقراءة: `tests/harness/_btn_audit.js` · `tests/harness/reach/SH-D21a.js` (المثال المجرَّب) · `tests/harness/t_btn_guarantee_r.js` · `data/btn_calib/SH-D21r.json` · `tests/harness/h.js` · `guarantee.html` · `bridge.html` · `quote.html`
- الحجم: و · للجلسة: لا
- الوضع الحالي: الاختبار t_btn_guarantee_r.js بينقر المرئي بس؛ 18 زرّ مخفي و2 ديناميكي ما بتنقر. القائمة (من المعايرة الحيّة — النصّ بالضبط هو مفتاح الخريطة):
  - `guarantee.html` · [مخفي] «تفاصيل الضمان» · داخل `#warranty-view` · سلكته: `button` · المحدّد `[onclick="toggleDetailsView()"]` · (guarantee.html:208)
  - `guarantee.html` · [مخفي] «من نحن» · داخل `#warranty-view` · سلكته: `a` · المحدّد `[data-gmt-link="site#about"]` · (guarantee.html:549)
  - `guarantee.html` · [مخفي] «زيارة موقعنا الالكتروني» · داخل `#warranty-view` · سلكته: `a` · المحدّد `[data-gmt-link="site"]` · (guarantee.html:553)
  - `guarantee.html` · [مخفي] «وكلاؤنا» · داخل `#warranty-view` · سلكته: `a` · المحدّد `[data-gmt-link="site#agents"]` · (guarantee.html:557)
  - `guarantee.html` · [مخفي] «العودة للشهادة» · داخل `#details-view` · سلكته: `button` · المحدّد `[onclick="toggleDetailsView()"]` · (guarantee.html:574)
  - `guarantee.html` · [مخفي] «فهمت، العودة للوثيقة» · داخل `#details-view` · سلكته: `button` · المحدّد `[onclick="toggleDetailsView()"]` · (guarantee.html:614)
  - `guarantee.html` · [مخفي] «ابدأ» · داخل `#activation-welcome-view` · سلكته: `button` · المحدّد `[onclick="goToAgreementView()"]` · (guarantee.html:636)
  - `guarantee.html` · [مخفي] «تحقق الآن» · داخل `#biometricBox` · سلكته: `button` · المحدّد `#biometricBtn` · (guarantee.html:767)
  - `guarantee.html` · [مخفي] «تفعيل الكفالة» · داخل `#signature-view` · سلكته: `button` · المحدّد `#activateBtn` · (guarantee.html:487)
  - `guarantee.html` · [مخفي] «عرض شهادة الكفالة» · داخل `#activation-success-view` · سلكته: `button` · المحدّد `[onclick="finishActivationFlow()"]` · (guarantee.html:633)
  - `bridge.html` · [مخفي] «💲 المنتجات بلا سعر — سعّرها ←» · داخل `#tab-diff` · سلكته: `a` · المحدّد `[data-gwn-pos="1"]` · يُبنى بـ`setTimeout()` (bridge.html:301)
  - `bridge.html` · [مخفي] «🧠 اسأل العقل: أيّها نفس المنتج؟» · داخل `#modal-link` · سلكته: `button` · المحدّد `#ml-ai-btn` · يُبنى بـ`setTimeout()` (bridge.html:338)
  - `bridge.html` · [مخفي] «سعر الجرد — يُطبَّق على المتجر» · داخل `#ml-price-section` · سلكته: `button` · المحدّد `#ml-btn-inv`
  - `bridge.html` · [مخفي] «سعر المتجر — يُطبَّق على الجرد» · داخل `#ml-price-section` · سلكته: `button` · المحدّد `#ml-btn-store`
  - `bridge.html` · [ديناميكي] «⚡ مزامنة» · بيتبنى بـ`setTimeout()` (bridge.html:417)
  - `quote.html` · [مخفي] «↩ البوابة» · داخل `None` · سلكته: `a` · المحدّد `[data-gmt-dup-home="1"]` · (quote.html:63)
  - `quote.html` · [مخفي] «صارت فاتورة» · داخل `#q-list-f` · سلكته: `button` · المحدّد `[data-f="converted"]` · (quote.html:100)
  - `quote.html` · [مخفي] «ما تمّت» · داخل `#q-list-f` · سلكته: `button` · المحدّد `[data-f="lost"]` · (quote.html:100)
  - `quote.html` · [ديناميكي] «📅 تذكير بكرا» · بيتبنى بـ`w()` (quote.html:266)
  - `quote.html` · [مخفي] «❌ ما تمّ» · داخل `#q-list-f` · سلكته: `button` · المحدّد `[data-f="lost"]` · (quote.html:100)
- الخطوات: ① لكلّ زرّ بالقائمة: افتح الصفحة من المصدر المرفق وشخّص سبب الإخفاء (١/٢/٣ بالمقدّمة) ② اكتب دالّة الوصول بالمفتاح = النصّ حرفياً ③ الأزرار اللي تعذّر وصولها بتعليق `// تعذّر: <السبب>` ④ لا تنقر ولا تكتب ⑤ ملفّ واحد `tests/harness/reach/SH-D21r.js` بشكل `module.exports = { '<صفحة>.html': { '<نصّ>': async (pg) => {…} } }`.
- ممنوع: نقر · استدعاء دالّة كتابية · تعديل الصفحات أو `_btn_audit.js`.
- القبول: انظر المقدّمة (٤ بنود) + الجلسة بتشغّل `node tests/harness/t_btn_guarantee_r.js` وبترجّع الفشل.
- المزالق: مفتاح الخريطة = النصّ كما بالقائمة أعلاه حرفياً (الاختبار بيطابق النصّ الخام أو المنظَّف من الإيموجي) · `Escape` بيكبسها الاختبار بعد النقر · حجم الشاشة بيترجّع تلقائياً.

### SH-D22s
- العنوان: وصول الأزرار المخفيّة/الديناميكية لمهمّة SH-D21s (system_tools.html, checks.html, scanner.html, إدارة_الإشعارات.html, الأمان_والمستخدمون.html)
- كلام المالك: س2006 «اختبار «الزرّ يفعل شيء» لـ٨٢٤ زرّ بلا اختبار (٥١ صفحة)» — الجولة الثانية للمخفي والديناميكي
- الملفّات: `tests/harness/reach/SH-D21s.js` (جديد)
- للقراءة: `tests/harness/_btn_audit.js` · `tests/harness/reach/SH-D21a.js` (المثال المجرَّب) · `tests/harness/t_btn_system_tools_s.js` · `data/btn_calib/SH-D21s.json` · `tests/harness/h.js` · `system_tools.html` · `checks.html` · `scanner.html` · `إدارة_الإشعارات.html` · `الأمان_والمستخدمون.html`
- الحجم: و · للجلسة: لا
- الوضع الحالي: الاختبار t_btn_system_tools_s.js بينقر المرئي بس؛ 6 زرّ مخفي و10 ديناميكي ما بتنقر. القائمة (من المعايرة الحيّة — النصّ بالضبط هو مفتاح الخريطة):
  - `system_tools.html` · [ديناميكي] «📋 انسخ SQL» · بيتبنى بـ`run()` (system_tools.html:662)
  - `checks.html` · [مخفي] «📋 نسخ التقرير الكامل» · داخل `None` · سلكته: `button` · المحدّد `#copyall` · (checks.html:90)
  - `checks.html` · [ديناميكي] «الفاحص المركزي — صفحةً صفحة» · (checks.html:104)
  - `checks.html` · [ديناميكي] «بوتات الحماية» · (checks.html:105)
  - `checks.html` · [ديناميكي] «لوحة التجريب» · (checks.html:106)
  - `checks.html` · [ديناميكي] «التشخيص القديم» · (checks.html:107)
  - `checks.html` · [ديناميكي] «أدوات المالك» · (checks.html:108)
  - `checks.html` · [ديناميكي] «🧠 اسأل العقل عن هذا التقرير» · بيتبنى بـ`handToBrain()` (checks.html:452)
  - `scanner.html` · [مخفي] «⬇ تنزيل نصّ» · داخل `#ocrout` · سلكته: `button` · المحدّد `#b-txt` · (scanner.html:122)
  - `scanner.html` · [مخفي] «التالي: ضعه على الصفحة» · داخل `#sig-1` · سلكته: `button` · المحدّد `#sig-next` · (scanner.html:138)
  - `scanner.html` · [مخفي] «↩ إعادة الرسم» · داخل `#sig-2` · سلكته: `button` · المحدّد `#sig-back` · (scanner.html:146)
  - `إدارة_الإشعارات.html` · [مخفي] «فحص البوت» · داخل `#t-camps` · سلكته: `button` · المحدّد `#mk-ch-test` · (إدارة_الإشعارات.html:107)
  - `إدارة_الإشعارات.html` · [ديناميكي] «مركز الإشعارات» · بيتبنى بـ`loadCamps()` (إدارة_الإشعارات.html:251)
  - `الأمان_والمستخدمون.html` · [مخفي] «أنشئ مستخدم التجربة في كل الفروع» · داخل `#s-users` · سلكته: `button` · المحدّد `[onclick="makeTestUsers()"]` · (الأمان_والمستخدمون.html:227)
  - `الأمان_والمستخدمون.html` · [ديناميكي] «اعرض الكل» · بيتبنى بـ`renderUsers()` (الأمان_والمستخدمون.html:606)
  - `الأمان_والمستخدمون.html` · [ديناميكي] «✓ موافقة على الحساب» · بيتبنى بـ`cardOf()` (الأمان_والمستخدمون.html:631)
- الخطوات: ① لكلّ زرّ بالقائمة: افتح الصفحة من المصدر المرفق وشخّص سبب الإخفاء (١/٢/٣ بالمقدّمة) ② اكتب دالّة الوصول بالمفتاح = النصّ حرفياً ③ الأزرار اللي تعذّر وصولها بتعليق `// تعذّر: <السبب>` ④ لا تنقر ولا تكتب ⑤ ملفّ واحد `tests/harness/reach/SH-D21s.js` بشكل `module.exports = { '<صفحة>.html': { '<نصّ>': async (pg) => {…} } }`.
- ممنوع: نقر · استدعاء دالّة كتابية · تعديل الصفحات أو `_btn_audit.js`.
- القبول: انظر المقدّمة (٤ بنود) + الجلسة بتشغّل `node tests/harness/t_btn_system_tools_s.js` وبترجّع الفشل.
- المزالق: مفتاح الخريطة = النصّ كما بالقائمة أعلاه حرفياً (الاختبار بيطابق النصّ الخام أو المنظَّف من الإيموجي) · `Escape` بيكبسها الاختبار بعد النقر · حجم الشاشة بيترجّع تلقائياً.

### SH-D22t
- العنوان: وصول الأزرار المخفيّة/الديناميكية لمهمّة SH-D21t (admin_sovereign.html, ما_يجب_شراؤه.html, backup.html, guarantee_admin.html, sales_log.html, مركز_الإشعارات.html, central_inspector.html, guard_bots.html)
- كلام المالك: س2006 «اختبار «الزرّ يفعل شيء» لـ٨٢٤ زرّ بلا اختبار (٥١ صفحة)» — الجولة الثانية للمخفي والديناميكي
- الملفّات: `tests/harness/reach/SH-D21t.js` (جديد)
- للقراءة: `tests/harness/_btn_audit.js` · `tests/harness/reach/SH-D21a.js` (المثال المجرَّب) · `tests/harness/t_btn_admin_sovereign_t.js` · `data/btn_calib/SH-D21t.json` · `tests/harness/h.js` · `admin_sovereign.html` · `ما_يجب_شراؤه.html` · `backup.html` · `guarantee_admin.html` · `sales_log.html` · `مركز_الإشعارات.html` · `central_inspector.html` · `guard_bots.html`
- الحجم: و · للجلسة: لا
- الوضع الحالي: الاختبار t_btn_admin_sovereign_t.js بينقر المرئي بس؛ 9 زرّ مخفي و9 ديناميكي ما بتنقر. القائمة (من المعايرة الحيّة — النصّ بالضبط هو مفتاح الخريطة):
  - `admin_sovereign.html` · [ديناميكي] «↗ نافذة مستقلة» · بيتبنى بـ`buildPane()` (admin_sovereign.html:350)
  - `ما_يجب_شراؤه.html` · [مخفي] «تحديد الكلّ» · داخل `#tab-low` · سلكته: `button` · المحدّد `#f-all` · (ما_يجب_شراؤه.html:93)
  - `ما_يجب_شراؤه.html` · [مخفي] «تحديث البيانات» · داخل `#tab-low` · سلكته: `button` · المحدّد `#f-rs` · (ما_يجب_شراؤه.html:93)
  - `ما_يجب_شراؤه.html` · [مخفي] «طباعة / PDF» · داخل `#bar` · سلكته: `button` · المحدّد `#b-pr` · (ما_يجب_شراؤه.html:108)
  - `ما_يجب_شراؤه.html` · [مخفي] «نسخ كنصّ» · داخل `#bar` · سلكته: `button` · المحدّد `#b-cp` · (ما_يجب_شراؤه.html:109)
  - `ما_يجب_شراؤه.html` · [مخفي] «استيراد عرض السعر ←» · داخل `#bar` · سلكته: `button` · المحدّد `#b-im` · (ما_يجب_شراؤه.html:110)
  - `backup.html` · [ديناميكي] «⬇ تنزيل JSON» · بيتبنى بـ`paint()` (backup.html:506)
  - `guarantee_admin.html` · [ديناميكي] «عرض الكلّ» · بيتبنى بـ`esc()` (guarantee_admin.html:458)
  - `guarantee_admin.html` · [ديناميكي] «عرض شهادة الكفالة» · بيتبنى بـ`esc()` (guarantee_admin.html:473)
  - `sales_log.html` · [مخفي] «↩ البوابة» · داخل `None` · سلكته: `a` · المحدّد `[data-gmt-dup-home="1"]` · يُبنى بـ`__GMT_SHELL_EXEC_INLINE()` (sales_log.html:84)
  - `مركز_الإشعارات.html` · [مخفي] «المؤجّل» · داخل `#main` · سلكته: `button` · المحدّد `[data-box="snoozed"]` · (مركز_الإشعارات.html:71)
  - `مركز_الإشعارات.html` · [مخفي] «✓ تحديد الكل كمقروء» · داخل `#main` · سلكته: `button` · المحدّد `#b-all` · (مركز_الإشعارات.html:25)
  - `مركز_الإشعارات.html` · [ديناميكي] «إرجاع من الأرشيف» · بيتبنى بـ`row()` (مركز_الإشعارات.html:118)
  - `مركز_الإشعارات.html` · [ديناميكي] «أجّله ساعتين» · بيتبنى بـ`row()` (مركز_الإشعارات.html:120)
  - `central_inspector.html` · [مخفي] «📋 نسخ التقرير الكامل» · داخل `None` · سلكته: `button` · المحدّد `#copyall` · يُبنى بـ`setTimeout()` (central_inspector.html:169)
  - `guard_bots.html` · [ديناميكي] «🧪 تشغيل الاختبارات الوهمية» · بيتبنى بـ`setTimeout()` (guard_bots.html:99)
  - `guard_bots.html` · [ديناميكي] «📋 نسخ كل التقارير» · بيتبنى بـ`setTimeout()` (guard_bots.html:99)
  - `guard_bots.html` · [ديناميكي] «💰 دفتر المال فقط» · بيتبنى بـ`setTimeout()` (guard_bots.html:110)
- الخطوات: ① لكلّ زرّ بالقائمة: افتح الصفحة من المصدر المرفق وشخّص سبب الإخفاء (١/٢/٣ بالمقدّمة) ② اكتب دالّة الوصول بالمفتاح = النصّ حرفياً ③ الأزرار اللي تعذّر وصولها بتعليق `// تعذّر: <السبب>` ④ لا تنقر ولا تكتب ⑤ ملفّ واحد `tests/harness/reach/SH-D21t.js` بشكل `module.exports = { '<صفحة>.html': { '<نصّ>': async (pg) => {…} } }`.
- ممنوع: نقر · استدعاء دالّة كتابية · تعديل الصفحات أو `_btn_audit.js`.
- القبول: انظر المقدّمة (٤ بنود) + الجلسة بتشغّل `node tests/harness/t_btn_admin_sovereign_t.js` وبترجّع الفشل.
- المزالق: مفتاح الخريطة = النصّ كما بالقائمة أعلاه حرفياً (الاختبار بيطابق النصّ الخام أو المنظَّف من الإيموجي) · `Escape` بيكبسها الاختبار بعد النقر · حجم الشاشة بيترجّع تلقائياً.

### SH-D22u
- العنوان: وصول الأزرار المخفيّة/الديناميكية لمهمّة SH-D21u (morning.html, weekly_report.html, أدمن_التوظيف.html, أماكن_الوصول.html, مراجعة_الأسعار_والمشتريات.html, deal.html, guard_bots_19.html, labels.html, preview_ui2.html, العروض_والتسعير.html, المنتجات.html, تفعيل_عقل_النظام.html)
- كلام المالك: س2006 «اختبار «الزرّ يفعل شيء» لـ٨٢٤ زرّ بلا اختبار (٥١ صفحة)» — الجولة الثانية للمخفي والديناميكي
- الملفّات: `tests/harness/reach/SH-D21u.js` (جديد)
- للقراءة: `tests/harness/_btn_audit.js` · `tests/harness/reach/SH-D21a.js` (المثال المجرَّب) · `tests/harness/t_btn_morning_u.js` · `data/btn_calib/SH-D21u.json` · `tests/harness/h.js` · `morning.html` · `weekly_report.html` · `أدمن_التوظيف.html` · `أماكن_الوصول.html` · `مراجعة_الأسعار_والمشتريات.html` · `deal.html` · `guard_bots_19.html` · `labels.html` · `preview_ui2.html` · `العروض_والتسعير.html` · `المنتجات.html` · `تفعيل_عقل_النظام.html`
- الحجم: و · للجلسة: لا
- الوضع الحالي: الاختبار t_btn_morning_u.js بينقر المرئي بس؛ 2 زرّ مخفي و4 ديناميكي ما بتنقر. القائمة (من المعايرة الحيّة — النصّ بالضبط هو مفتاح الخريطة):
  - `morning.html` · [مخفي] «↩ البوابة» · داخل `None` · سلكته: `a` · المحدّد `[data-gmt-dup-home="1"]` · (morning.html:52)
  - `morning.html` · [ديناميكي] «… طلبات معلّقة»
  - `deal.html` · [مخفي] «🔓 تحرير النص» · داخل `#actions` · سلكته: `button` · المحدّد `#btn-edit` · يُبنى بـ`setTimeout()` (deal.html:114)
  - `guard_bots_19.html` · [ديناميكي] «🧪 تشغيل الاختبارات الوهمية» · بيتبنى بـ`setTimeout()` (guard_bots_19.html:87)
  - `guard_bots_19.html` · [ديناميكي] «📋 نسخ كل التقارير» · بيتبنى بـ`setTimeout()` (guard_bots_19.html:87)
  - `guard_bots_19.html` · [ديناميكي] «💰 دفتر المال فقط» · بيتبنى بـ`setTimeout()` (guard_bots_19.html:97)
- الخطوات: ① لكلّ زرّ بالقائمة: افتح الصفحة من المصدر المرفق وشخّص سبب الإخفاء (١/٢/٣ بالمقدّمة) ② اكتب دالّة الوصول بالمفتاح = النصّ حرفياً ③ الأزرار اللي تعذّر وصولها بتعليق `// تعذّر: <السبب>` ④ لا تنقر ولا تكتب ⑤ ملفّ واحد `tests/harness/reach/SH-D21u.js` بشكل `module.exports = { '<صفحة>.html': { '<نصّ>': async (pg) => {…} } }`.
- ممنوع: نقر · استدعاء دالّة كتابية · تعديل الصفحات أو `_btn_audit.js`.
- القبول: انظر المقدّمة (٤ بنود) + الجلسة بتشغّل `node tests/harness/t_btn_morning_u.js` وبترجّع الفشل.
- المزالق: مفتاح الخريطة = النصّ كما بالقائمة أعلاه حرفياً (الاختبار بيطابق النصّ الخام أو المنظَّف من الإيموجي) · `Escape` بيكبسها الاختبار بعد النقر · حجم الشاشة بيترجّع تلقائياً.

### SH-D22v
- العنوان: وصول الأزرار المخفيّة/الديناميكية لمهمّة SH-D21v (زبائن_المتجر.html, مستودع.html, passwords.html, أداة_التسويات.html, ردود_سريعة.html, طلبات_غير_متوفرة.html, deploy_plan.html, plan.html, user_guide.html, خريطة_الطريق.html, دليل_التوافقيات_والمواصفات.html, سلة_المحذوفات.html, شو_الجديد.html)
- كلام المالك: س2006 «اختبار «الزرّ يفعل شيء» لـ٨٢٤ زرّ بلا اختبار (٥١ صفحة)» — الجولة الثانية للمخفي والديناميكي
- الملفّات: `tests/harness/reach/SH-D21v.js` (جديد)
- للقراءة: `tests/harness/_btn_audit.js` · `tests/harness/reach/SH-D21a.js` (المثال المجرَّب) · `tests/harness/t_btn_misc_v.js` · `data/btn_calib/SH-D21v.json` · `tests/harness/h.js` · `زبائن_المتجر.html` · `مستودع.html` · `passwords.html` · `أداة_التسويات.html` · `ردود_سريعة.html` · `طلبات_غير_متوفرة.html` · `deploy_plan.html` · `plan.html` · `user_guide.html` · `خريطة_الطريق.html` · `دليل_التوافقيات_والمواصفات.html` · `سلة_المحذوفات.html` · `شو_الجديد.html`
- الحجم: و · للجلسة: لا
- الوضع الحالي: الاختبار t_btn_misc_v.js بينقر المرئي بس؛ 4 زرّ مخفي و4 ديناميكي ما بتنقر. القائمة (من المعايرة الحيّة — النصّ بالضبط هو مفتاح الخريطة):
  - `زبائن_المتجر.html` · [مخفي] «↩️ الافتراضية» · داخل `#tplbox` · سلكته: `button` · المحدّد `[data-sg-tpl-reset]` · (زبائن_المتجر.html:48)
  - `زبائن_المتجر.html` · [ديناميكي] «✅ موافقة — أعطه الكوبون» · بيتبنى بـ`paintStory()` (زبائن_المتجر.html:96)
  - `ردود_سريعة.html` · [ديناميكي] «فتح في المتجر» · بيتبنى بـ`search()` (ردود_سريعة.html:196)
  - `طلبات_غير_متوفرة.html` · [ديناميكي] «تمّ توفيره / عولج» · بيتبنى بـ`paint()` (طلبات_غير_متوفرة.html:160)
  - `user_guide.html` · [مخفي] «🖨️ طباعة / PDF» · داخل `None` · سلكته: `button` · المحدّد `[onclick="window.print()"]` · (user_guide.html:677)
  - `خريطة_الطريق.html` · [مخفي] «→ رجوع للبوابة» · داخل `None` · سلكته: `a` · المحدّد `[data-gmt-dup-home="1"]` · (خريطة_الطريق.html:70)
  - `سلة_المحذوفات.html` · [ديناميكي] «↺ استرجاع» · (سلة_المحذوفات.html:21)
  - `شو_الجديد.html` · [مخفي] «→ رجوع للبوابة» · داخل `None` · سلكته: `a` · المحدّد `[data-gmt-dup-home="1"]` · يُبنى بـ`setTimeout()` (شو_الجديد.html:80)
- الخطوات: ① لكلّ زرّ بالقائمة: افتح الصفحة من المصدر المرفق وشخّص سبب الإخفاء (١/٢/٣ بالمقدّمة) ② اكتب دالّة الوصول بالمفتاح = النصّ حرفياً ③ الأزرار اللي تعذّر وصولها بتعليق `// تعذّر: <السبب>` ④ لا تنقر ولا تكتب ⑤ ملفّ واحد `tests/harness/reach/SH-D21v.js` بشكل `module.exports = { '<صفحة>.html': { '<نصّ>': async (pg) => {…} } }`.
- ممنوع: نقر · استدعاء دالّة كتابية · تعديل الصفحات أو `_btn_audit.js`.
- القبول: انظر المقدّمة (٤ بنود) + الجلسة بتشغّل `node tests/harness/t_btn_misc_v.js` وبترجّع الفشل.
- المزالق: مفتاح الخريطة = النصّ كما بالقائمة أعلاه حرفياً (الاختبار بيطابق النصّ الخام أو المنظَّف من الإيموجي) · `Escape` بيكبسها الاختبار بعد النقر · حجم الشاشة بيترجّع تلقائياً.
