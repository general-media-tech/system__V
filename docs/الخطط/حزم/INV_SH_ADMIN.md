# حزم Claude العادي — الجرد (INV) · المكوّنات المشتركة (SH) · إدارة نقاط البيع (ADMIN)

> ثلاث حزم، 31 بنداً. كلّ بند **عرض/قراءة فقط**: لا حساب مال، لا قيود محاسبية، لا كتابة بالصندوق، لا DDL، لا RLS، لا حذف بيانات.
> طلب المالك: «حزم فيها بنود كتير (حوالي ٢٠ بالحزمة) مو ١–٢». المصدر: `docs/الخطط/حسب_الأداة.md` (أقسام INV · SH · ADMIN + «📥 دفعة المالك A1844») و`docs/studies/*`.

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

## ٣. الجدول والترتيب

| الرمز | الأداة | العنوان | الملفّات (تعديل) | الحجم |
|---|---|---|---|---|
| INV-X01 | INV | فلاتر «بلا كلفة / بلا حدّ أدنى / بلا سعر مبيع» + الكمّيّة صفر لتحت | `inventory.html` + `t_inv_missing_filters.js` | M |
| INV-X02 | INV | تقرير النقص: مجموعتين جديدتين + صور مصغّرة + صفر لتحت | `inventory.html` + `t_inv_missing_report.js` | M |
| INV-X03 | INV | نافذة الربط: صور أكبر + إخفاء منتجات المتجر الصفريّة | `bridge.html` + `t_bridge_link_img_stock.js` | M |
| INV-X04 | INV | تبويبي الربط: الكمّيّة صفر لتحت + شارة | `bridge.html` + `t_bridge_zero_last.js` | S |
| INV-X05 | INV | نافذة التسوية (العدّ): صورة المنتج + فلتر «يحتاج إصلاح» | `gmt-reconcile.js` + `t_reconcile_fixlist.js` | M |
| INV-X06 | INV | حركة المنتج: صورة المنتج بالترويسة | `gmt-prodmoves.js` + `t_prodmoves_img.js` | S |
| INV-X07 | INV | حارس: قوائم الفروع الخام (INV-F06c) | `t_branch_lists_static.js` (جديد) | S |
| INV-X08 | INV | تقرير فرق الأوردر مقابل العمود (INV-F15b) | `tools/audit/po_transit_report.js` + `t_po_transit_report.js` (جديدين) | M |
| INV-X09 | INV | إيموجي مسرّبة بالجرد (attributes + حوارات) | `inventory.html` + `t_inv_emoji_attrs.js` | S |
| INV-X10 | INV | ترحيل قوائم الفروع الخامّة بملفّات B إلى `GMTBranch` (INV-F06b) ⚠️ بعد موافقة B | `purchase.html` · `store.html` · `gmt-staff.js` · `gmt-pricereview.js` · `مراجعة_الأسعار_والمشتريات.html` + `t_branch_registry.js` | M |
| INV-X11 | INV | نافذة «سبب العجز» لحظة اعتماد التسوية (INV-D06d) | `gmt-reconcile.js` · `gmt-balance.js` + `t_inv_deficit_reason.js` | M |
| SH-X01 | SH | اختبار فكّ قفل الصوت (SH-D10a) | `t_sound_unlock.js` (جديد) | S |
| SH-X02 | SH | شريط تفعيل الصوت بلا إيموجي (SH-D10b) | `gmt-sound.js` + `t_sound_unlock.js` | S |
| SH-X03 | SH | حارس إيموجي صفحات الزبائن (SH-D15) | `t_no_emoji_icons.js` (جديد) | S |
| SH-X04 | SH | إزالة إيموجي store + track_order + guarantee | الثلاث صفحات + `t_no_emoji_icons.js` | L |
| SH-X05 | SH | إزالة إيموجي search + site + hiring | الثلاث صفحات + `t_no_emoji_icons.js` | M |
| SH-X06 | SH | اختبار النوافذ على الشاشات الصغيرة (تقرير فقط) | `t_modal_small_screen.js` (جديد) | M |
| SH-X07 | SH | `data-gmt-modal` لـgmt-browser و gmt-phomemo | الاثنين + `t_tool_charter.js` | S |
| SH-X08 | SH | `data-gmt-modal` لـgmt-sticker و gmt-learn | الاثنين + `t_tool_charter.js` | S |
| SH-X09 | SH | `data-gmt-modal` لواجهة كاميرا gmt-scan | `gmt-scan.js` + `t_tool_charter.js` | M |
| SH-X10 | SH | وحدة تنسيق المبالغ والتواريخ النقيّة `GMTFmt` (SH-D08) | `gmt-fmt.js` + `t_fmt_core.js` (جديدان) | S |
| SH-X11 | SH | وحدة ترجمة أخطاء الشبكة/القاعدة للعربي `GMTApiErr` (SH-D08) | `gmt-apierr.js` + `t_apierr_core.js` (جديدان) | S |
| ADM-X01 | ADMIN | اختبار: أدوات الأدمن مخفيّة عن الموظّف (ADMIN-F04b) | `t_admin_tools_hidden_from_staff.js` (جديد) | S |
| ADM-X02 | ADMIN | `confirm/alert` الأصلية ⇐ GMTAsk/toast | `admin_pos.html` + `t_admin_b2.js` | S |
| ADM-X03 | ADMIN | إيموجي مسرّبة بـplaceholder/title | `admin_pos.html` + `t_admin_b2.js` | S |
| ADM-X04 | ADMIN | صور المنتجات بتفاصيل الفاتورة وملفّ الزبون ومراجعة البيع | `admin_pos.html` + `t_admin_item_imgs.js` | M |
| ADM-X05 | ADMIN | اختبار دخان لكلّ تبويبات الأدمن | `t_admin_tabs_smoke.js` (جديد) | M |

**الحزم (ما بتتشارك ملفّات ⇐ بتشتغل بالتوازي):**

- **حزمة A — INV (١١):** `inventory.html` · `bridge.html` · `gmt-reconcile.js` · `gmt-prodmoves.js` · `tools/audit/` + اختبارات جديدة.
- **حزمة B — SH (٩):** `gmt-sound.js` · `store/track_order/guarantee/search/site/hiring.html` · `gmt-browser/phomemo/sticker/learn/scan.js` · `t_tool_charter.js` + اختبارات جديدة.
- **حزمة C — ADMIN (٥):** `admin_pos.html` · `t_admin_b2.js` + اختبارات جديدة.

**الترتيب الموصى به:**
- A: X07 → X08 (مستقلّين، سهلين) → X01 → X02 → X09 (كلّهم `inventory.html`، بالتسلسل) | X03 → X04 (`bridge.html`) | X05 | X06.
- B: X01 → X02 (نفس الاختبار) → X03 → X05 → X04 | X07 → X08 → X09 (كلّهم `t_tool_charter.js`، بالتسلسل) | X06.
- C: X01 → X05 (اختبارات) → X02 → X03 (`admin_pos.html` + `t_admin_b2.js`) → X04.
- **ملاحظة تعارض:** `store.html` و`track_order.html` و`guarantee.html` بتتبع جلسة B بالمركز — SH-X04 بيتسلَّم ويتدمج بدفعة منفصلة.

---

# حزمة A — الجرد (INV)

### INV-X01 — فلاتر «بلا كلفة / بلا حدّ أدنى / بلا سعر مبيع» والكمّيّة صفر لتحت
- منجز: ✅ GMT-PKG-0044 (متحقّق A 20 ك1 · اختباراته خضر)

**كلام المالك (دفعة A1844 · حسب_الأداة.md):** فلاتر «بلا كلفة / بلا حدّ أدنى / بلا سعر مبيع» بالجرد، والمنتجات اللي كمّيّتها صفر تنزل لتحت.

**الملفّات (تعديل):** `inventory.html` · `tests/harness/t_inv_missing_filters.js` (جديد)
**للقراءة بس:** `gmt-dist.js` (سطور 98 · 165 · 222: زرّ `.gd-nocost`) · `gmt-suggest.js` · `tests/harness/h.js`

**الوضع الحالي (verified):**
- شريط الفلاتر `#filter-bar` سطور 2524–2540: chips `data-filter="all"` (2525) / `instock` / `zero` (2531، نصّها «نفذ») ثمّ زرّ `inv-more-flt`.
- `let currentFilter='all'` سطر 4192. `sortCol` سطر 4199. `searchQuery` 4198.
- `applyFilters()` سطر 5775: بحث ⇐ `currentFilter` (instock/zero) ⇐ فرع ⇐ **سطر 5812:** `if (window.invNoCostOnly) items = items.filter(p => getTotal(p) > 0 && !(Number(p.cost_price) > 0));` ⇐ شجرة/ماركة/تصنيف ⇐ فرز (`sortCol`, `__total__`) ⇐ `filteredProducts = items` ⇐ `result-count` + `renderStoreOnly()` + `renderGroupChips()` + `renderBranchFilterRow()`.
- `invNoCostOnly` موجودة بـ`inventory.html` فقط: 5812 · 6536 · 6538. زرّ `onNoCost` بـ`updateStats()` (6520، استدعاء `GMTDist.render` من ~6528): بيقلب `window.invNoCostOnly` وبيعمل «B1520» (بيفضّي البحث وفلتر 'zero' وبيعمل toast «🧹 فضّيت … لتشوف كلّ المنتجات يلي بلا كلفة») ثمّ `renderAll()`.
- `setFilter(f, el)` سطر 6616 بيشيل `.active` من **كلّ** `.filter-chip` بالصفحة (لذلك الـchips الجديدة بدها إعادة مزامنة).
- **خطأ موجود:** `normalizeProduct(p)` (5645–5697) **ما بينسخ `min_stock`** (`min_stock` موجودة فقط بسطور 6176 · 6178 · 6995 · 7148 · 10948 · 11756 · 11845). يعني `p.min_stock` دايماً undefined بالجرد. لازم تنسخه هون، وإلّا فلتر «بلا حدّ أدنى» ما بيشتغل.
- `getTotal(p)` موجودة (مجموع كمّيّات الفروع).

**الخطوات:**
1. **`normalizeProduct`:** أضف `min_stock: p.min_stock` للكائن المرجَّع (بنفس طريقة نسخ باقي الحقول). **لا تغيّر** سطر الحفظ 7148 (`Number(...)||5`) ولا عتبة النقص «5» — هاد قرار للمالك (انظر «للجلسة»).
2. **حالة وحدة:** `window.invMissF = ''` (قيَمها: `''` · `'cost'` · `'min'` · `'price'`). استبدل كلّ استعمالات `invNoCostOnly` (5812 · 6536 · 6538) بها وشيل المتغيّر القديم.
3. **تعريفات «ناقص» (دالّة وحدة `invIsMissing(p,k)`):**
   - `cost`: `!(Number(p.cost_price) > 0)`
   - `min`: `!(Number(p.min_stock) > 0)`
   - `price`: `!(Number(p.price) > 0)`
4. **Chips جديدة:** بعد chip «نفذ» بـ#filter-bar أضف ثلاث chips بنفس كلاس `filter-chip` (لكن **مو** `data-filter` — استعمل `data-miss="cost|min|price"`):
   - «بلا كلفة» (`data-miss="cost"`) — **للأدمن بس:** `if(!(window.GMTRole && GMTRole.isAdmin && GMTRole.isAdmin())) chip.style.display='none'` (ملاحظة: `data-admin` بـgmt-core بيعتّم + toast ما بيخفي، فما تعتمد عليه).
   - «بلا حدّ أدنى» (`data-miss="min"`)
   - «بلا سعر مبيع» (`data-miss="price"`)
   - كلّ chip بتعرض عدّاد جنبها: `بلا كلفة (12)` — العدّ على `allProducts` كلّه (مو المفلتر).
   - الضغط: `invSetMiss(k)` ⇐ إذا نفس القيمة الحاليّة يطفيها، غير هيك يشغّلها ⇐ `renderAll()`.
5. **سلوك B1520:** عند تشغيل أيّ فلتر ناقص: فضّي `searchQuery` وصفّر حقل البحث، وإذا `currentFilter==='zero'` رجّعه `'all'`، واعرض toast «فضّيت البحث لتشوف كلّ المنتجات الناقصة» (من غير إيموجي، `showToast`).
6. **`applyFilters()`:** مكان سطر 5812 ضع `if (window.invMissF) items = items.filter(p => invIsMissing(p, window.invMissF));` — **من غير شرط** `getTotal>0` (المالك بدّه الصفريّة تبقى بس تنزل لتحت).
7. **الصفر لتحت:** بعد خطوة الفرز (بعد `sortCol`) وقبل `filteredProducts = items`، **فقط إذا `window.invMissF` مشغّل**: قسّم القائمة ثباتيّاً: `items = items.filter(p=>getTotal(p)>0).concat(items.filter(p=>getTotal(p)<=0))` (الترتيب الداخلي بيبقى حسب الفرز).
8. **زرّ الأدمن `onNoCost` بـ`updateStats`:** خلّيه يستدعي `invSetMiss('cost')` بدل القلب القديم، و`noCostActive: window.invMissF==='cost'`.
9. **مزامنة الشكل:** دالّة `invMissSync()` بتحدّث `.active` على الـchips الثلاث حسب `invMissF`؛ استدعها بنهاية `applyFilters()` (لأنّ `setFilter` بيشيل `.active` عن كلّ الـchips).
10. اكتب الاختبار (انظر القبول).

**ممنوع:** أيّ كتابة على `products` · تغيير سطر 7148 · لمس `gmt-dist.js` · تغيير تعريف «نفذ» · إيموجي جديدة.

**القبول — `tests/harness/t_inv_missing_filters.js`:** (seed + `H.call('/rest/v1/products', …)` بمنتجات: A كلفة 0 وكمّيّة 3 · B كلفة 0 وكمّيّة 0 · C كلفة 5 وmin_stock 2 وprice 10 · D بلا سعر)
1. `H.open('inventory.html',{init:H.ADMIN_INIT,w:1366,h:800,wait:2500})`. ثلاث chips `[data-miss]` موجودة.
2. `invSetMiss('cost')`: `filteredProducts` ما فيها C، وفيها A و B، وB **بعد** A (الصفر آخراً).
3. `invSetMiss('cost')` تاني ⇐ بترجع `invMissF===''`.
4. `invSetMiss('min')`: فيها كلّ منتج `min_stock` ≤0/undefined، وC مش فيها. (يثبت إصلاح `normalizeProduct`: `allProducts.find(p=>p.id===C).min_stock===2`).
5. `invSetMiss('price')`: D موجود، C غير موجود.
6. مع `STAFF_INIT`: chip «بلا كلفة» مخفيّة (`display:none`).
7. ما في `invNoCostOnly` بالمصدر: `fs.readFileSync('inventory.html').includes('invNoCostOnly')===false`.
8. ما في أخطاء JS.

**مزالق:** (أ) `setFilter` بيشيل `.active` عن chips تانية ⇒ مزامنة. (ب) لا تعدّ الناقص على `filteredProducts` (يفرغ). (ج) `min_stock` من القاعدة ممكن null ⇒ `Number(null)=0` ⇒ «ناقص» وهاد المطلوب. (د) لا تغيّر سلوك فلتر «نفذ».
**حجم:** M

---

### INV-X02 — تقرير النقص: مجموعتين جديدتين + صور مصغّرة + الصفر لتحت
- منجز: ✅ GMT-PKG-0044 (متحقّق A 20 ك1 · اختباراته خضر)

**كلام المالك (A1844):** تقرير يشوف الناقص كلّه (بلا كلفة / بلا حدّ أدنى) ومعه صور المنتجات، والصفريّة لتحت.

**الملفّات (تعديل):** `inventory.html` · `tests/harness/t_inv_missing_report.js` (جديد)
**للقراءة بس:** `tests/harness/t_inv_missing_filters.js` (من INV-X01) · `gmt-image-guard.js`
**يعتمد على:** INV-X01 (نفّذه بعدها، نفس الملفّ).

**الوضع الحالي (verified):**
- `openMissingReport()` سطر 4823. مصفوفة `groups` سطور 4826–4831: كلّ عنصر `{k,t,f}` (img / bc / price / grp). بيبني overlay بـ`GMTUI.cover(w,…)`، و`paint()` بيعرض لحدّ 300 صفّ، رفع صورة بـ`sbUploadImg` + PATCH `image_url` (موجود — **لا تلمسه**)، زرّ «مكان النقص ←» بيستدعي `openProductModal`. بيتفتح من زرّ «🔎 النقص» (سطر 2634 و3135)، وبـ`window.openMissingReport` سطر 4867.

**الخطوات:**
1. أضف عنصرين لـ`groups`: `{k:'cost', t:'بلا كلفة', f:p=>invIsMissing(p,'cost')}` و`{k:'min', t:'بلا حدّ أدنى', f:p=>invIsMissing(p,'min')}`. مجموعة «بلا كلفة» **تظهر للأدمن بس** (`GMTRole.isAdmin()`).
2. بسطر كلّ منتج بالتقرير أضف صورة مصغّرة 40×40: `<img src="${escHtml(p.image_url||IMG_PLACEHOLDER)}" width="40" height="40" loading="lazy" decoding="async" style="object-fit:cover;border-radius:6px">` (`IMG_PLACEHOLDER` سطر 6292).
3. رتّب كلّ مجموعة: الكمّيّة>0 أولاً ثمّ الصفريّة (`getTotal(p)`)، وبكلّ فئة رتّب بالاسم.
4. أضف زرّ صغير بكلّ مجموعة «افتح بالجدول»: يغلق التقرير (`w.remove()` أو `w._gmtClose`) ويستدعي `invSetMiss('cost'|'min'|'price')` (من INV-X01). المجموعتين img/bc/grp بدون زرّ.
5. حدّ الـ300 يبقى، مع سطر «عرضنا ٣٠٠ من N» إذا زاد.

**ممنوع:** تغيير منطق رفع الصورة · أيّ PATCH جديد · إيموجي جديدة (استعمل `GMTIcon.svg('search',14)` لو لزم أيقونة).

**القبول — `t_inv_missing_report.js`:**
1. بعد seed (منتجات بكلفة 0 وmin_stock null)، `openMissingReport()` ⇐ overlay موجود وله `data-gmt-modal`.
2. فيه مجموعتي «بلا كلفة» و«بلا حدّ أدنى» (ADMIN_INIT) وبـSTAFF_INIT «بلا كلفة» غير موجودة.
3. الصفوف فيها `img` (عدد `img` ≥ عدد الصفوف الظاهرة).
4. ترتيب مجموعة «بلا كلفة»: أوّل صفّ كمّيّته>0 وآخر صفّ الصفريّة (حسب بيانات الاختبار).
5. ضغط «افتح بالجدول» ⇐ الـoverlay اختفى و`window.invMissF==='cost'`.
6. ما في أخطاء JS.

**مزالق:** `escHtml` للأسماء. لا تعدّ النتائج قبل `paint()`.
**حجم:** M

---

### INV-X03 — نافذة الربط: صور أكبر وإخفاء منتجات المتجر الصفريّة
- منجز: ✅ GMT-PKG-0044 (متحقّق A 20 ك1 · اختباراته خضر)

**كلام المالك (A1844):** نافذة الربط بصور المنتجات، وما تطلّع منتجات المتجر اللي مخزونها صفر.

**الملفّات (تعديل):** `bridge.html` · `tests/harness/t_bridge_link_img_stock.js` (جديد)
**للقراءة بس:** `tests/harness/t_bridge_link_fields.js` (مرجع: seed لـ`gmt_store` بـ`products:[…]`، `H.open('bridge.html')`, `openLinkModal(id)`, `mlSelect`, `mlSave`) · `store.html` سطور 1618 و3873–3887 (للفهم فقط)

**الوضع الحالي (verified):**
- `invTotal(p)` سطر 570 (مجموع `BR_KEYS`)، `isInvLinked` 575.
- `openLinkModal(invId)` سطر 1155 (`mlDir='inv_to_store'`)، `openLinkFromStore(storeId)` 1170، `_mlInfoHtml` 1181 (صورة 44px)، `mlRender()` سطر 1265: بيعرض `storeProds` أو `invProds` بـ`.slice(0,40)` وصورة 36×36 + السعر، ترتيب `_mlScore`، شارة `_mlBadge` سطر 1323.
- HTML النافذة `#modal-link` سطر 313: `#ml-groups` · `#ml-search` · `#ml-ai-btn` · `#ml-smart-note` · `#ml-list`. CSS `.match-item` سطور 128–130. `IMG_PLACEHOLDER` 442.
- منتج المتجر: `stock` رقمي، `inv_id` للربط، `options[]` للخيارات. المتجر بيعتبر `stock` 0/undefined «غير محدود» بالسلّة (store.html:1618)، والمنتج البسيط المربوط بيقرأ مخزونه من الجرد (store.html:3873–3887).

**الخطوات:**
1. دالّة جديدة `mlStoreStock(sp)`:
   - إذا `sp.options` مصفوفة غير فاضية ⇒ `null` (مجهول، **لا تخفيه**).
   - إذا `sp.inv_id` ⇒ ابحث عن منتج الجرد بـ`allProducts` (اسم المصفوفة الفعلي بالملفّ؛ تأكّد منها بقراءة `isInvLinked`) وارجع `invTotal(thatProd)`؛ إذا ما لقيته ⇒ `null`.
   - غير هيك: `Number(sp.stock)` إذا رقم، وإلّا `null`.
2. بـ`mlRender()` وبحالة `mlDir==='inv_to_store'` (عرض منتجات المتجر): شيل العناصر اللي `mlStoreStock(sp)!==null && <=0` **لمّا الخيار مشغّل**، **إلّا** المنتج المربوط حالياً/المختار (`mlSel`/`inv_id` نفس منتج النافذة) — ما يختفي أبداً.
3. أضف بالنافذة (فوق `#ml-list`) خانة: `<label><input type="checkbox" id="ml-hide0" checked> إخفاء منتجات المتجر الصفريّة</label>` + نصّ صغير `<span id="ml-hide0-n"></span>` يعرض «مخفيّ N».
   - الافتراضي **مشغّل**. تغييرها بيعيد `mlRender()`. الخيار بيظهر بس لمّا بنعرض منتجات المتجر (بالاتّجاه الآخر ما بيظهر).
4. كبّر الصور: 36px ⇐ 56px بصفّ القائمة (`width/height` + CSS `.match-item img`) و44 ⇐ 72px بـ`_mlInfoHtml`. أضف `loading="lazy" decoding="async"` وuse `esc()` على الرابط. تأكّد إنّ ارتفاع الصفّ ما بيكسر موبايل ٣٩٠ (لا تمرير أفقي).
5. نفس القاعدة بالاتّجاه التاني (عرض منتجات الجرد): **لا تخفي شي** (طلب المالك بس للمتجر).

**ممنوع:** تغيير `mlSave` أو أيّ كتابة · تغيير ترتيب `_mlScore` · تعديل `store.html`.

**القبول — `t_bridge_link_img_stock.js`:** seed `gmt_store.products` بأربعة: S1 (stock 0، بلا inv_id) · S2 (stock 5) · S3 (options مع stock 0) · S4 (inv_id لمنتج جرد كمّيّته 0).
1. `openLinkModal(<id منتج جرد>)`: S1 و S4 غير ظاهرين، S2 و S3 ظاهرين.
2. الخانة `#ml-hide0` موجودة ومفعّلة؛ بإطفائها يظهر S1 و S4.
3. `#ml-hide0-n` يعرض العدد الصحيح (2).
4. حجم صورة الصفّ ≥ 56 (من `getBoundingClientRect` أو attribute).
5. على ٣٩٠ عرض: `document.documentElement.scrollWidth <= innerWidth`.
6. المنتج المربوط حالياً ما بيختفي حتى لو مخزونه 0.
7. ما في أخطاء JS.

**مزالق:** `options[]` ⇒ مجهول؛ لا تخفي منتجاً بخياراته. إذا ما لقيت اسم مصفوفة الجرد ارجع `null`.
**حجم:** M

---

### INV-X04 — تبويبي الربط: الكمّيّة صفر لتحت + شارة
- منجز: ✅ GMT-PKG-0044 (متحقّق A 20 ك1 · اختباراته خضر)

**كلام المالك (A1844):** الصفريّة لتحت وبصور، بكلّ مكان بيعرض منتجات.

**الملفّات (تعديل):** `bridge.html` · `tests/harness/t_bridge_zero_last.js` (جديد)
**يعتمد على:** INV-X03 (دالّة `mlStoreStock`).

**الوضع الحالي (verified):** `tab1List()` سطر 927 (فلاتر `f1Filter` linked/unlinked/nobc + بحث + مجموعة) · `renderTab1` 972 (كروت بصورة وكمّيّة) · `renderTab2` 1025 (`let list = storeProds.filter(…)` ثمّ `list.map` — راجع سطور 1027–1037 و«prod-card») · `setF2` 1023 · chips تبويب المتجر (`f2-all` / `f2-linked` / `f2-nocode`) سطر ~283.

**الخطوات:**
1. بنهاية `tab1List()` (قبل الإرجاع): قسّم ثباتيّاً: `invTotal(p)>0` أولاً ثمّ الباقي.
2. بـ`renderTab2` بعد الفلترة وقبل `const c=…`: قسّم ثباتيّاً: `mlStoreStock(sp)` غير صفريّ/مجهول أولاً، والصفريّ (`!==null && <=0`) آخراً.
3. على كرت المنتج الصفري (بالتبويبين): أضف شارة رماديّة صغيرة «الكمّيّة صفر» (span بلا إيموجي، لون `var(--text3)`).
4. لا تضف فلاتر جديدة. لا تغيّر العدّادات الإحصائيّة.

**ممنوع:** تغيير الربط/الحفظ · إخفاء أيّ منتج بهالتبويبين (بس ترتيب).

**القبول — `t_bridge_zero_last.js`:** seed منتجات جرد: P1 كمّيّة 0، P2 كمّيّة 4 (بترتيب P1 قبل P2 بالـseed).
1. `renderTab1()` ⇐ أوّل كرت P2 وآخرها P1.
2. شارة «الكمّيّة صفر» موجودة على P1 فقط.
3. تبويب المتجر: منتج stock 0 آخراً، منتج بـoptions ما بينزل.
4. عدد الكروت الكلّي ما اتغيّر (لا إخفاء).
5. ما في أخطاء JS.

**مزالق:** ثبات الترتيب (لا تستعمل `sort` غير مستقرّ — استعمل filter+concat).
**حجم:** S

---

### INV-X05 — نافذة التسوية (العدّ): صورة المنتج + فلتر «يحتاج إصلاح»
- منجز: ✅ GMT-PKG-0044 (متحقّق A 20 ك1 · اختباراته خضر)

**كلام المالك (A1844):** أداة التسوية تعرض قائمة بالأشياء اللي بدها إصلاح بدل ما تفتّح منتج منتج، ومع صور المنتجات.

**الملفّات (تعديل):** `gmt-reconcile.js` · `tests/harness/t_reconcile_fixlist.js` (جديد)
**للقراءة بس:** `tests/harness/t_reconcile.js` (مرجع: seed `stock_counts` id 77 بـ`details:{status:'draft',items:[…]}`، `pg.evaluate(()=>openReconcile())`، selector `#gmt-rc [data-ix]`) · `inventory.html` (`openReconcile` ~8685)

**الوضع الحالي (verified):**
- `GMTReconcile.open(ctx)` سطر 50. الحالة `S={rec,items,live,rest,f:'all',q,dirty}` سطر 66.
- قائمة الفلتر `[data-f]` (سطر ~57): `all/minus/plus/eq/nocount/unlinked/off/rest`.
- `pass(i)` سطر 136 · `summary()` 143 (chips: «غير مربوط»، «مستثنى»…) · `rowHtml(i,ix)` 165 (`.ph` صور العدّ؛ خلية `.pr` اسم المنتج أو «— غير مربوط بالجرد —») · `restHtml()` 180 (فيه صورة) · `paint()` 189.
- `liveQty(ids)` سطر 92 بيجلب `id,name,barcode,image_url,price,wholesale_price,cost_price,<bk>` إلى `S.live` (بالتالي صورة المنتج متوفّرة بـ`S.live[i.id].image_url`).

**الخطوات:**
1. بـ`rowHtml`: داخل خلية `.pr` أضف (إذا `i.id` و`S.live[i.id]`) صورة 44×44 قبل الاسم: `<img src="${esc(live.image_url||'')}" width="44" height="44" loading="lazy" decoding="async" style="object-fit:cover;border-radius:6px;flex:none">`؛ إذا ما في `image_url` ⇐ ما تعرض شي (لا placeholder). استعمل دالّة `esc` الموجودة بالملفّ.
2. أضف خيار فلتر جديد بقائمة `[data-f]`: `<option value="fix">يحتاج إصلاح</option>`، وشرطه بـ`pass(i)`: `!i.id || i.actual == null` (غير مربوط **أو** ما انعدّ). تأكّد من اسم حقل العدّ الفعلي بقراءة `pass()` الحاليّة و`nocount` (استعمل نفس شرطه) — هذا الفلتر = اتّحاد «غير مربوط» و«ما انعدّ».
3. بـ`summary()` أضف chip «يحتاج إصلاح N» (N عدد الصفوف اللي شرطها صحيح، ما عدا «المستثنى» `off`)، وضغطها بيحطّ `S.f='fix'` ويعيد `paint()`. إذا N=0 لا تعرضها.
4. **عرض فقط:** لا تضف أيّ كتابة ولا تغيّر `GMTReconcile.open/close` signature ولا `onApplied`.

**ممنوع:** تعبئة أسعار أو تعديل كمّيّات (هاد مال/مخزون — «للجلسة») · لمس زرّ الاعتماد.

**القبول — `t_reconcile_fixlist.js`:** seed `stock_counts` بـ٣ بنود: (أ) مربوط وانعدّ، (ب) غير مربوط (`id` null)، (ج) مربوط وما انعدّ؛ ومنتج مربوط له `image_url`.
1. `openReconcile()` ⇐ `#gmt-rc` ظاهر.
2. صف (أ) فيه `img` بـ`src` منتجه.
3. `<select [data-f]>` فيه option قيمته `fix`.
4. اختيار `fix` ⇐ بالضبط صفّين (ب) و(ج).
5. chip «يحتاج إصلاح 2» موجودة وبالضغط عليها نفس النتيجة.
6. `t_reconcile.js` القديم ما انكسر (شغّله بالتقرير بعبارة «لازم الجلسة تشغّله»).
7. لا PATCH/POST: `reqs` ما فيها طلب غير GET عدا اللي كان قبل (قارن بتشغيل بلا فلتر).

**مزالق:** `S.live` ممكن ما يتحمّل لسّا لحظة الرسم ⇒ تأكّد `live` موجود قبل الصورة.
**حجم:** M

---

### INV-X06 — حركة المنتج: صورة المنتج بالترويسة
- منجز: ✅ GMT-PKG-0044 (متحقّق A 20 ك1 · اختباراته خضر)

**كلام المالك (A1844):** صور المنتجات بكلّ مكان بيعرض منتج.

**الملفّات (تعديل):** `gmt-prodmoves.js` · `tests/harness/t_prodmoves_img.js` (جديد)
**للقراءة بس:** `tests/harness/t_move_log_links.js` (لازم يضلّ ينجح)

**الوضع الحالي (verified):** `open(id,o)` سطر 232 (نافذة `#movement-modal` بـ`data-gmt-modal='حركة المنتج'`، ترويسة فيها `[data-pm-name]`، `S=await load(id,o)`) · `rest(path)` سطر 28 · `esc` 22 · `close()` ~255 · التصدير `global.GMTProdMoves={open,close,_kindOf}` سطر 268.

**الخطوات:**
1. بقالب الترويسة قبل `[data-pm-name]` أضف `<img data-pm-img width="48" height="48" style="display:none;object-fit:cover;border-radius:8px;flex:none" alt="">`.
2. بعد رسم النافذة (بدون ما تأخّر ظهورها): `rest('products?id=eq.'+encodeURIComponent(id)+'&select=image_url&limit=1')` ثمّ إذا الرابط موجود ⇐ ضع `src` وأظهر الصورة (`display:block`). لو فشل الطلب ⇐ تجاهل بصمت (`try/catch`).
3. لا تغيّر `GMTProdMoves` API ولا استعلامات الحركة.

**ممنوع:** أيّ طلب غير GET · تأخير فتح النافذة بانتظار الصورة.

**القبول — `t_prodmoves_img.js`:** seed منتج بـ`image_url` (رابط وهمي مثل `https://example.invalid/a.jpg` — الصورة ما رح تتحمّل وهاد طبيعي، افحص الـ`src`).
1. `GMTProdMoves.open(<id>)` ⇐ `#movement-modal` ظاهر.
2. بعد 800ms: `[data-pm-img]` له `src` يحتوي رابط المنتج.
3. منتج بلا صورة ⇐ `[data-pm-img]` يضلّ `display:none`.
4. كلّ الطلبات `GET` فقط.
5. ما في أخطاء JS.

**حجم:** S

---

### INV-X07 — حارس القوائم الخام للفروع (INV-F06c)
- منجز: ✅ 20261215b201 (الجلسة A نفّذتها مباشرة — t_branch_lists_static (0 مخالفة))

**كلام المالك (سجلّ حسب_الأداة · INV-F06):** ما بدّي أسماء فروع مكتوبة يدوي بكلّ مكان — لازم من `GMTBranch`.

**الملفّات (تعديل):** `tests/harness/t_branch_lists_static.js` (جديد، **ملفّ واحد بس**)
**للقراءة بس:** `tests/harness/t_branch_registry.js` (43 سطر، مرجع الأسلوب) · `gmt-core.js` (مصدر `GMTBranch`)

**الوضع الحالي:** الملفّ غير موجود. القوائم الخام المعروفة: `bridge.html:560` (فيه fallback لـ`GMTBranch`) · `gmt-deep-inspector.js:74` · `gmt-lens.js:151` · `gmt-merge-review.js:25` · `gmt-pricereview.js:17` · `inventory.html:4230` (تعريف عمود `id:'kurani'`) · `purchase.html:1173/1579` · `store.html:3898` · `system_tools.html:532` · `gmt-dist.js` (ألوان) · `tools/store_stock_sync.js`.

**الخطوات:** سكربت Node خالص (بدون متصفّح):
1. اقرأ كلّ `*.html` و`*.js` بجذر المشروع (استثنِ `tests/ reference/ node_modules/ docs/ handoffs/`).
2. ضع علامة على كلّ سطر فيه `'kurani'` **أو** مصفوفة فيها ≥3 من الأسماء `haleb homs daraa sarmada fakhouri hny_sbyl` — إلّا إذا نفس السطر يحتوي `GMTBranch`، أو الملف:السطر ضمن `ALLOW`.
3. `ALLOW` = كائن `{ 'gmt-core.js': 'المصدر', 'gmt-dist.js': 'ألوان', 'inventory.html': 'تعريف الأعمدة', 'tools/store_stock_sync.js': 'أداة خارجية', … }` (مفتاح = ملفّ كامل مع سبب، أو `ملف:سطر`). أضف كلّ الملفّات المعروفة أعلاه التي بملفّات جلسة B (purchase · store · pricereview · system_tools · deep-inspector · lens · merge-review · bridge) بسبب يبدأ بـ`TODO INV-F06b`.
4. الاختبار **ينجح** على الوضع الحالي (القوائم الموجودة كلّها بـALLOW)، وينكسر لو أضاف أحد قائمة خام جديدة بملفّ مو بالقائمة.
5. اطبع بالنهاية قائمة ALLOW بعدد الأسطر.

**ممنوع:** تعديل أيّ ملفّ غير الاختبار · تغيير القوائم نفسها.

**القبول:** `ALL PASS`. وفرضياً: إذا أضفت سطراً `const x=['haleb','homs','daraa'];` بملفّ جديد ⇒ بيفشل (اكتب هالحالة كاختبار داخلي على نصّ وهمي بدالّة `scan(text,file)` مصدَّرة من نفس الملفّ بدون لمس الملفّات الحقيقيّة).

**مزالق:** لا تعتمد على أرقام أسطر ثابتة بالـALLOW الواسع — استعمل مفتاح الملفّ كامل للبساطة. استثنِ التعليقات الواضحة `//`/`/* */` إن أمكن.
**حجم:** S

---

### INV-X08 — تقرير فرق أوردر الشراء مقابل عمود الفرع (INV-F15b)
- منجز: ✅ GMT-PKG-0044 (متحقّق A 20 ك1 · اختباراته خضر)

**كلام المالك (EU-2026-0010 · A1844):** أوردر الشراء الأوروبي وحالة «بأوروبا» — أريد تقرير يقول إذا العمود مطابق للأوردر ولا لأ.

**الملفّات (تعديل):** `tools/audit/po_transit_report.js` (جديد) · `tests/harness/t_po_transit_report.js` (جديد)
**للقراءة بس:** `tools/audit/dup_detect.js` (مرجع أسلوب سكربتات التدقيق) · `docs/studies/INV-F15.md` (إن توفّر عندك — والمواصفة كاملة هون)

**المواصفة الكاملة (read-only):**
- سكربت Node يقرأ فقط (GET). الإعدادات من البيئة: `process.env.MU` (رابط Supabase الأساس) و`process.env.K` (مفتاح القراءة). **لا تكتب أيّ رابط/مفتاح حقيقي بالملفّ**؛ إذا غابا ⇒ اطبع «حدّد MU و K» وأخرج بكود 2.
- يقرأ من `import_log` الأوردر الأب (`id` أو `po` بالوسيط `--po=<رمز>`) والأبناء (`parent_po`)، ومن `products` عمود الفرع المصدر (الوسيط `--src=<اسم العمود>` والافتراضي `europe` — تأكّد من الاسم من `inv_columns` عبر GET واختر الأقرب، واكتب الافتراضي بالتقرير).
- يصدّر دالّة نقيّة `classify(po, children, prodById, srcCol)` (`module.exports.classify`) ترجع لكلّ بند حكماً:
  - «✅ بالعمود كامل» (كمّيّة العمود ≥ كمّيّة الأوردر)
  - «⚠️ ناقص بالعمود» (العمود < الأوردر)
  - «➕ زيادة من فواتير تانية» (العمود > الأوردر وفي أبناء تغطّي الفرق)
  - «❓ غير مربوط» (البند بلا `product_id`).
- **بلا عمود أسعار أبداً.** الإخراج جدول نصّي (`--json` بيطبع JSON بدل الجدول).
- ممنوع POST/PATCH/DELETE: ما تستعمل إلّا `fetch(url,{headers})` GET.
- الأسماء الفعليّة للحقول بـ`import_log` غير معروفة لك: **اقرأ أوّل صفّ** وعامل `items`/`lines`/`rows` (أيّهم موجود) كمصفوفة بنود فيها `product_id` و`qty`. إن ما لقيت شي ⇒ `classify` بترجع `[]` ومعها `warn` يقول «بنية غير متوقّعة».

**القبول — `t_po_transit_report.js`:**
1. استورد `classify` وجرّبها بمدخلات وهمية: (أ) عمود=10، أوردر=10 ⇒ ✅ · (ب) عمود=6، أوردر=10 ⇒ ⚠️ · (ج) عمود=14، أوردر=10 مع ابن ٤ ⇒ ➕ · (د) بند بلا product_id ⇒ ❓.
2. ما في أيّ عمود/حقل اسمه `price|cost` بالمخرجات (`JSON.stringify(out)` ما فيه هالكلمات).
3. تشغيل `child_process.execFileSync('node',['tools/audit/po_transit_report.js','--json','--po=TEST'],{env:{...process.env,MU:H.M,K:'x'}})` على الـmock (فرضيّة: إذا الـmock ما فيه `import_log` يرجع جدول فاضي بدون crash).
4. فحص ستاتيكي: `fs.readFileSync` للسكربت ما فيه `'POST'|'PATCH'|'DELETE'|'PUT'` ولا `eyJ` ولا `https://` غير ما كان بالتعليقات.

**مزالق:** لا تفترض أسماء حقول؛ دافع عن كلّ قراءة بـ`||`. الـmock فاضي ⇒ لا تتعطّل.
**حجم:** M

---

### INV-X09 — إيموجي مسرّبة بالجرد (attributes + حوارات أصلية)
- منجز: ✅ GMT-PKG-0044 (متحقّق A 20 ك1 · اختباراته خضر)

**كلام المالك:** (قاعدة مشروع) ما في إيموجي ظاهرة بالواجهة؛ الأيقونات لازم من `GMTIcon`.

**الملفّات (تعديل):** `inventory.html` · `tests/harness/t_inv_emoji_attrs.js` (جديد)
**يعتمد على:** نفّذه **بعد** INV-X01/X02 (نفس الملفّ).

**الوضع الحالي (verified — السطور تقريبية):** إيموجي بـattributes وحوارات أصلية لا يحوّلها التحويل التلقائي:
- 3442 `placeholder="🏪"` · 4018 `placeholder="📝 عنوان الفاتورة…"` · 6249 `title="🧮 كيف تكوّن السعر…"` · 6275 `title="يُعدَّل … 🔒"` · 6948 `title="🔒 الكمية تدخل…"` · 11597 `title="…➕ أضف منتجاً من الجرد خياراً هنا"`.
- حوارات أصلية: 7079 `alert('🔓 فُتحت حقول الكميات لهذه الجلسة — وسُجِّل…')` · 7085 `alert('⛔ السبب إجباري.')` · 7088 `alert('🔓 فُتحت حقول الكميات… كل حفظ سيُسجَّل مع السبب.')` · 13521 `alert('📷 كاميرا المتصفّح لا تدعم…')`.
- (طباعة `document.write` بالسطور 5333 · 9650 · 9799 · 10069 · 15132 · 16195 · 16234 فيها إيموجي: **اتركها** — نوافذ طباعة.)

**الخطوات:**
1. **attributes:** احذف الرمز الإيموجي فقط واترك النصّ (مثلاً `placeholder="عنوان الفاتورة…"`). `placeholder="🏪"` ⇐ `placeholder="المتجر"`.
2. **الحوارات:** حوّل كلّ `alert('…')` لـ`GMTAsk.alert('…')` (بدون `await` إلّا إذا السطر داخل دالّة async ويتبعه منطق بيعتمد على الإغلاق)، مع حذف الإيموجي من النصّ. إذا الدالّة غير async والسطر التالي مهمّ للتسلسل (مثل إعادة رسم) ⇐ اتركها بدون await — الإعادة فورية.
3. لا تغيّر المنطق حول 7079–7088 (فتح حقول الكمّيّات + السبب): **فقط** صيغة العرض.
4. بعد التعديل: كلّ ما غيّرته مُعلَّم `/* (INV-X09) */` حيث أمكن (بالـattributes ما في تعليق — اذكرها بالتقرير بالسطر).

**ممنوع:** لمس منطق الكمّيّات/السبب/الحفظ · تعديل نوافذ الطباعة · إضافة أيقونات جديدة.

**القبول — `t_inv_emoji_attrs.js`:** ستاتيكي (Node): اقرأ `inventory.html`، ابحث بـregex الإيموجي (`/[\u{1F300}-\u{1FAFF}\u{2600}-\u{2604}\u{2607}-\u{262F}\u{2638}-\u{27BF}\u{2B50}\u{2B55}\u{2B06}\u{2B07}\u{23F0}\u{23F3}]/gu`):
1. ما في تطابق داخل `placeholder="…"` أو `title="…"` (regex على الـattributes).
2. ما في تطابق داخل `alert('…')` / `confirm('…')` (سطر واحد).
3. ما في `alert(` أصلي بدون `GMTAsk` على السطور المعدَّلة (القائمة أعلاه).
4. فحص تشغيلي: `H.open('inventory.html',…)` بلا أخطاء JS.

**مزالق:** `GMTAsk.alert` بتعيد Promise — لا تحطّ `return alert(...)` بدالّة بتتوقّع قيمة.
**حجم:** S

---

### INV-X10 — ترحيل قوائم الفروع الخامّة بملفّات الجلسة B إلى `GMTBranch` (INV-F06b)
- منجز: ✅ 20261215b201 (الجلسة A نفّذتها مباشرة — ٣ ملفّات من GMTBranch · t_branch_registry)

> ⚠️ **بيلمس ملفّات الجلسة B** (`purchase.html` · `store.html`) ⇒ **ما بينبعت إلا بعد موافقة B** (`PLAN-B` «📨 مرفوعة إلك»). `store.html` كمان بتلمسه SH-X04 ⇒ دفعتين منفصلتين مو بنفس الوقت. بعد INV-X07 (الحارس).

**الوضع الحالي (مفحوص ١٤ ك١ على commit الحيّ):** القوائم الخامّة موجودة بالأسطر: `purchase.html:1173` (`ALL_BR_STATIC`) و`:1579` (كوراني بالسقوط) · `store.html:3898` · `gmt-staff.js:3356` (`lbl`) · `gmt-pricereview.js:17` (`LOCAL`) · `مراجعة_الأسعار_والمشتريات.html:73` (`BR`). الأرقام ±٣٠.

**كلام المالك:** «كوراني احذفها نهائيا هاتي سبيل واعظمية وفاخوري حاليا اخفيهم من الجدول» (س1145)
**الملفّات (تعديل):** `purchase.html` · `store.html` · `gmt-staff.js` · `gmt-pricereview.js` · `مراجعة_الأسعار_والمشتريات.html` · `tests/harness/t_branch_registry.js`
**للقراءة بس:** `gmt-core.js` (`GMTBranch` :1556–1697 — قراءة فقط) · `gmt-deep-inspector.js` (النمط :74) · `system_tools.html` (النمط :532) · `tests/harness/h.js` · `tests/harness/README.md`
**الخطوات:**
  1. `purchase.html:1173` ⇒ `const ALL_BR_STATIC = (window.GMTBranch && GMTBranch.keys) ? GMTBranch.keys('audit') : ['germany','china','haleb','homs','daraa','kurani','sarmada','fakhouri','hny_sbyl'];` (السقوط يبقى حرفياً — للتصفير بأعمدة موجودة).
  2. `purchase.html:1574` السقوط: إذا `window.GMTBranch` ⇒ `allBranches = GMTBranch.list('local').map(b => ({ key_name: b.key, display_name: b.name, icon: '🏪' }))`؛ وإلّا القائمة الحاليّة **بلا** `kurani` و`sarmada`.
  3. `purchase.html:5062` احذف سطر الخريطة الخامّة بعد `GMTBranch.label` واستبدله بـ`return (b && (b.display_name||b.label)) || k;`.
  4. `store.html:3898` ⇒ `let keys = (window.GMTBranch && GMTBranch.keys) ? GMTBranch.keys('local') : ['homs','daraa','haleb','kurani','sarmada','fakhouri'];` (القراءة الحيّة من `inv_columns` بعدها تبقى كما هي).
  5. `gmt-staff.js:3356` `lbl(k)` ⇒ بعد `b.display_name` جرّب `window.GMTBranch && GMTBranch.label(k)` قبل الخريطة الحاليّة؛ واترك الخريطة سقوطاً (مع «(بالطريق)» للعبور كما هي).
  6. `gmt-pricereview.js:17` ⇒ `var LOCAL = (global.GMTBranch && global.GMTBranch.keys) ? global.GMTBranch.keys('audit').filter(function (k) { return TRANSIT.indexOf(k) < 0; }) : [ …القائمة الحاليّة… ]` (عرّف `TRANSIT` قبله).
  7. `مراجعة_الأسعار_والمشتريات.html:73` ⇒ `var BR = Object.assign({ …الحاليّة… }, (window.GMTBranch && GMTBranch.names) ? GMTBranch.names('audit') : {});` ثمّ أعد إضافة لاحقة «(بالطريق)» لـgermany/china.
  8. أضف لـ`t_branch_registry.js` (القسم الساكن) فحصاً لكلّ ملفّ: `purchase.html` يحتوي `ALL_BR_STATIC = (window.GMTBranch` · `store.html` يحتوي `GMTBranch.keys('local')` · `gmt-staff.js` يحتوي `GMTBranch.label` · `gmt-pricereview.js` يحتوي `GMTBranch.keys('audit')` · `مراجعة_الأسعار_والمشتريات.html` يحتوي `GMTBranch.names`.
**ممنوع:** تعديل `gmt-core.js` · حذف عمود/فرع من القاعدة · تغيير `inv_columns` · تغيير `tools/store_stock_sync.js` (Node بلا GMTBranch — يقرأ القاعدة أوّلاً) · إزالة أيّ سقوط (كلّ نداء محميّ بـ`window.GMTBranch &&`).
**القبول:** `node tests/harness/t_branch_registry.js` ALL PASS (القديم + الجديد) · `node tests/harness/syntax.js` · `node tests/harness/scan_hidden.js` · `t_purchase*` و`t_store*` الموجودة بلا فشل جديد (شغّل `ls tests/harness | grep -E "t_(purchase|store)_"` واذكر النتيجة).
**مزالق:** `gmt-pricereview.js` بيتحمّل بلا DOM أحياناً (`global`) — استعمل `global.GMTBranch` مش `window` · ترتيب `ALL_BR_STATIC` بيأثّر على ترتيب أعمدة الطباعة (:5830) — `keys('audit')` مرتّب بـ`sort_order` وهذا مقبول.
**حجم:** M

---

### INV-X11 — نافذة «سبب العجز» لحظة اعتماد التسوية (INV-D06d)
- منجز: ✅ b190 (`t_inv_deficit_reason` ١٣)

> بلا قرار مالك: **العتبة بتنقرا من `gmt_settings.inv_deficit_alert` — غيابها = ما في نافذة أبداً** (ما في رقم افتراضي بالكود). المالك بيحدّدها لاحقاً بدون تعديل كود.

**الوضع الحالي (مفحوص بالقاعدة ١٤ ك١ — SELECT فقط):** الدالّة `gmt_stock_loss_classify(p_ids bigint[], p_reason text, p_note text, p_by text)` موجودة · الأسباب المسموحة بقيد CHECK = `damaged · ship_break · transfer_loss · personal · gift · entry_error · unknown` (نفس مفاتيح `GMTBalance.LOSS`) · جدول `gmt_stock_loss_reasons` بلا قيد فريد على `move_id` (فهرس `gmt_slr_move (move_id, id DESC)` ⇒ **آخر صفّ لكلّ حركة هو المعتمد**، التصنيف المكرّر مقبول) · `stock_moves.ref_id` = رقم فاتورة التسوية (`TRF-xxxxx`) بنوعَي `ref_type` = `transfer` / `transfer_out`. التسوية بتحفظ `deficit_number` بـ`gmt-reconcile.js` ≈`:341`.

**كلام المالك:** اقتراح ④ «عند اعتماد تسوية بعجز > حدّ (قطع/قيمة) يصل إشعار + يُطلب سبب من القائمة» (الخطّ٤ §٦-٤) — **ينفَّذ بس بعد ما b و c يصيروا ✅**
**الملفّات (تعديل):** `gmt-reconcile.js` · `gmt-balance.js` · `tests/harness/t_inv_deficit_reason.js` (جديد)
**للقراءة بس:** `gmt-trust.js` (نمط النوافذ `data-gmt-modal`) · `gmt-ask.js` · `docs/دستور_الأداة_الجديدة.md` · `tests/harness/h.js` · `tests/harness/README.md` · `tests/harness/t_inv_cycle_count.js` (نمط فتح المطابقة)
**الخطوات:**
  1. `gmt-balance.js`: صدّر القائمة بلا تغييرها: `global.GMTBalance = { open, close, LOSS: LOSS, lossName: lossName }` (`:331`).
  2. `gmt-reconcile.js`: دالّة نقيّة `deficitOver(items, th, costOf)` ⇒ `{ qty, usd, over }` حيث `qty = Σ|diff|` للنقص، `usd = Σ|diff|×كلفة` للي إلهم كلفة فقط، `over = qty >= th.qty || (th.usd > 0 && usd >= th.usd)`؛ صدّرها `GMTReconcile._deficitOver` للاختبار.
  3. العتبة: اقرأ `gmt_settings?key=eq.inv_deficit_alert&select=value` (JSON `{qty, usd}`)؛ غيابها/خطأ ⇒ **لا نافذة** (لا عتبة مخترعة).
  4. بعد `save({status:'applied', … deficit_number: dNum …})` الناجح (:340) وإذا `dNum && over`: اقرأ `stock_moves?ref_id=eq.<dNum>&delta=lt.0&select=id,item_name,delta` ثمّ `gmt_stock_loss_reasons?move_id=in.(<ids>)&select=move_id` واستثنِ المصنَّف.
  5. افتح نافذة (`data-gmt-modal` · Esc/✕ · ٣٩٠px): «🔻 عجز X قطعة (≈Y$) — شو السبب؟» · `<select>` من `GMTBalance.LOSS` (نفس المفاتيح) · ملاحظة اختياريّة · «💾 حفظ السبب» ⇒ `POST rpc/gmt_stock_loss_classify {p_ids, p_reason, p_note, p_by: ctx.operator||'الأدمن'}` ⇒ `audit('stock_loss_classify', …)` · «لاحقاً بالموازنة» يسكّر بلا كتابة.
  6. فشل الحفظ ⇒ رسالة واضحة والتسوية تضلّ مطبَّقة (لا rollback).
  7. `tests/harness/mock.py` **موجود فيه** `gmt_stock_loss_classify` (سطر ≈736) — **لا تعدّله**؛ بالاختبار اقرأ الصفوف من `/__dump` (`gmt_stock_loss_reasons`).
**ممنوع:** تعديل منطق `apply`/`GMTStock.rebuild`/النسخة الاحتياطيّة · جعل السبب شرطاً للاعتماد · قائمة أسباب ثانية (استعمل `GMTBalance.LOSS` حصراً) · عتبة افتراضيّة بالكود · أيّ PATCH على `stock_moves` · لمس `gmt-core.js`.
**القبول:** `t_inv_deficit_reason.js`: (أ) نقيّ: `_deficitOver` ٦ حالات (تحت/فوق بالقطع · فوق بالدولار · بلا كلفة ⇒ قطع بس · زيادة بس ⇒ صفر · عتبة usd=0 مطفأة) (ب) متصفّح على المحاكي: زرع `gmt_settings` + منتجات + جرد `stock_counts` مسودة بعجز ٥ ⇒ اعتماد ⇒ النافذة تطلع بخيارات = `GMTBalance.LOSS` ⇒ اختيار «تالف» ⇒ صفوف `gmt_stock_loss_reasons` = عدد حركات العجز (ج) بلا إعداد العتبة ⇒ ما في نافذة (د) عجز تحت العتبة ⇒ ما في نافذة · و`t_inv_cycle_count` · `t_tool_charter` · `syntax.js` بلا فشل جديد.
**مزالق:** `GMTAuth.ask('sovereign')` بيطلب كلمة سرّ — بالمحاكي استعمل `H.ADMIN_INIT` (حساب أدمن بيعدّي) · `gmt-balance.js` ممكن ما يكون محمَّل بنفس الصفحة ⇒ إذا `!global.GMTBalance` حمّله بـ`<script>` ديناميكي أو اقرأ القائمة بعد تحميله؛ لا تنسخ القائمة.
**حجم:** M

### INV-X12 — اختبارات «يفعل شيئاً» للعمليات الجماعيّة بالجرد (SH-D07)
- منجز: ✅ الجلسة A (22 ك1 · `t_inv_bulk_actions` — وطلع معه 6 أخطاء بالعمليات الجماعية وانصلحت)

**كلام المالك:** «اختبارات مضادّة لكلّ أداة وكلّ شاشة، مش كلّ الأزرار» (س1133) — هاي ٧ دوالّ بتكتب على `products` وما حدا بيختبرها.

**الملفّات (جديدة):** `tests/harness/t_inv_bulk_actions.js` (ملفّ واحد)
**للقراءة بس:** `inventory.html` (`bulkDoPrice` · `bulkDoInventory` · `bulkDoMeta` · `bulkDoGenBarcodes` · `bulkMoveToGroup` · `bulkExtraGroup` · `invPriceSave` — ابحث بالاسم) · `tests/harness/t_pos_send_remit.js` (نمط الاختبار) · `tests/harness/h.js` · `docs/audit/مصفوفة_التغطية.md`

**المواصفة:** بـ`H.ADMIN_INIT` و`H.seed()` (منتجات المحاكي) افتح `inventory.html`، ولكلّ دالّة: جهّز دخلها بالواجهة (حدّد منتجين أو ثلاثة) أو باستدعاء الدالّة مباشرة بعد ضبط حالة الصفحة، نفّذها، ثمّ اقرأ `/__dump` (`products` · `gmt_price_changes` · `stock_moves`) وتحقّق:
1. `bulkDoPrice`: سعر المبيع تغيّر **للمحدَّدين فقط**، وصفّ بـ`gmt_price_changes` لكلّ منتج (قديم → جديد)، وغير المحدَّد ثابت.
2. `bulkDoInventory`: الكمّيّة تغيّرت بالفرع المطلوب فقط + `stock_moves` تسجّل الفرق.
3. `bulkDoMeta`: الحقل المختار (مجموعة/ماركة…) تغيّر بالمحدَّدين فقط.
4. `bulkDoGenBarcodes`: كلّ منتج **بلا باركود** أخذ باركوداً فريداً، ومن عنده باركود ما تغيّر.
5. `bulkMoveToGroup` · `bulkExtraGroup`: المجموعة الأساسيّة / الإضافيّة تتغيّر بالمحدَّدين فقط.
6. `invPriceSave`: حفظ سعر واحد ⇒ تغيّر بالصفّ الصحيح؛ سعر غير رقميّ/سالب ⇒ رفض ورسالة بلا كتابة.
7. لكلّ دالّة: لا أخطاء JS (`errs` فارغ) والتطبيق على **قائمة فاضية** ⇒ ما يكتب شيئاً.

**ممنوع:** تعديل أيّ ملفّ موجود (لا `inventory.html` ولا `mock.py`) · ضغط أيّ زرّ **حذف** (`bulkDoDelete` ثمّ `confirmDelete` خارج هالتذكرة) · أيّ اتصال بقاعدة حقيقيّة (المحاكي بس) · «تصليح» تطبيق تلقائي لفشل — سجّله بالتقرير بـملفّ:سطر.
**القبول:** `node tests/harness/t_inv_bulk_actions.js` ⇒ ٧ دوالّ × (فعل + حالة سلبيّة) كلّها PASS **عندك**؛ `node tests/harness/syntax.js` نظيف. بعدها يُضاف اسم الملف بالتقرير ليذكره `coverage_matrix` (الدوالّ تظهر باسمها بنصّ الاختبار).
**المزالق:** الدوالّ الجماعيّة غالباً تمرّ بـ`GMTAsk` (حوار تأكيد) ⇒ اضغط زرّ التأكيد بالـDOM أو استدعِ دالّة التنفيذ الداخليّة بعد التأكيد، ولا تعطّل الحوار · `bulkDoInventory` ممكن يستدعي RPC `add_branch_stock` ⇒ تأكّد أنّ المحاكي يدعمه قبل ما تفترض فشلاً · اسم الدالّة لازم **يظهر حرفيّاً** بنصّ الاختبار (`bulkDoPrice`) وإلّا ما تُحسب «مغطّى».
**حجم:** M

### INV-X13 — اختبارات «يفعل شيئاً» للمجموعات والتصنيفات والاستيراد (SH-D07)

**كلام المالك:** نفس INV-X12 — ١١ دالّة ثانية بالجرد تكتب بالقاعدة بلا اختبار.

**الملفّات (جديدة):** `tests/harness/t_inv_groups_import.js` (ملفّ واحد)
**للقراءة بس:** `inventory.html` (`gmSaveGroup` · `gmApplyAssign` · `saveGroupCreate` · `gmConfirmDeleteGroup` · `gmSetProdGroup` · `gmOpenProdGroupModal` · `gmCatDelete` · `importJsonData` · `saveBulkImages` · `openMissingReport` · `stHandleSignatureFile` — ابحث بالاسم) · `tests/harness/t_pos_send_remit.js` (النمط) · `tests/harness/h.js`

**المواصفة:** نفس أسلوب INV-X12 (`H.ADMIN_INIT` + `H.seed()` + قراءة `/__dump`):
1. `saveGroupCreate` ثمّ `gmSaveGroup`: مجموعة جديدة تظهر ثمّ تتعدّل باسمها الجديد؛ اسم فاضي/مكرّر ⇒ رفض.
2. `gmApplyAssign` · `gmSetProdGroup`: المنتجات المختارة صارت بالمجموعة وغيرها ثابت.
3. `gmOpenProdGroupModal`: تفتح النافذة بلا أخطاء وبتعرض مجموعات المنتج (قراءة).
4. `gmConfirmDeleteGroup` · `gmCatDelete`: حذف **مجموعة/تصنيف فاضي** يشتغل؛ والمجموعة اللي فيها منتجات إمّا ترفض أو تفكّ الربط **من غير ما تحذف المنتجات** (تحقّق من `products` ثابتة العدد). *(هذا حذف واجهة على المحاكي مو قاعدة حقيقيّة.)*
5. `importJsonData`: ملف JSON صغير (٣ منتجات تجريبيّة، أسماء مصطنعة) ⇒ تُضاف ٣ صفوف؛ JSON تالف ⇒ رسالة عربيّة بلا كتابة؛ إعادة نفس الملف ⇒ لا تكرار أو تحذير حسب سلوك الكود الحالي (**سجّل ما يحدث فعلاً**).
6. `saveBulkImages`: ربط صورة بمنتجين ⇒ `image` تغيّر بالصفّين فقط (صورة اختبار صغيرة base64 مصطنعة).
7. `openMissingReport`: يفتح التقرير بلا أخطاء، والعدّادات = حساب يدوي من بيانات `seed`.
8. `stHandleSignatureFile`: رفع صورة توقيع صغيرة على نقل موجود ⇒ يُحفظ بالنقل الصحيح؛ ملف غير صورة ⇒ رفض.

**ممنوع:** تعديل أيّ ملفّ موجود · بيانات حقيقيّة (أسماء/صور/أرقام زبائن — كلّه مصطنع؛ **المستودع عامّ**) · ضغط `bulkDoDelete`/`confirmDelete` (خارج النطاق) · قاعدة حقيقيّة.
**القبول:** `node tests/harness/t_inv_groups_import.js` ⇒ ١١ دالّة × (فعل + حالة سلبيّة) PASS **عندك** · `syntax.js` نظيف.
**المزالق:** `importJsonData` يتوقّع شكل ملفّ معيّن ⇒ اقرأ الدالّة أولاً واشتقّ الشكل منها (لا تخمّن) · رفع الملفّات بـPlaywright = `setInputFiles` على `<input type=file>` · اسم الدالّة حرفيّاً بنصّ الاختبار.
**حجم:** M
- منجز: ✅ ٢٤ ك١ (الجلسة B) `t_inv_groups_import` ٣١ — وطلع معه: «تمّ» كاذبة بالمجموعات والاستيراد (INV-F51)

---

# حزمة B — المكوّنات المشتركة (SH)

### SH-X01 — اختبار فكّ قفل الصوت (SH-D10a)
- منجز: ✅ مطابق SH-D10a/SH-D10b/SH-D15 (حزمة 0046/0055 متحقّقة A 20 ك1 · t_sound_unlock 14 · t_no_emoji_icons 36)

**كلام المالك (SH-D10):** الصوت ما بيطلع بصفحات الزبائن لأنّ المتصفّح بيقفله لحدّ أوّل لمسة — بدّي نتأكّد إنّه بينفكّ.

**الملفّات (تعديل):** `tests/harness/t_sound_unlock.js` (جديد، ملفّ واحد)
**للقراءة بس:** `tests/harness/t_sound_revive.js` (سطور 9–28: الـFAKE AudioContext — انسخه) · `tests/harness/t_store_sounds.js` (اعتراض `home.json`) · `gmt-sound.js` (`unlockBanner()` ~660، `unlock()` ~678، `GMTSound.ready()` ~1177: `unlocked && isOn()`، مفتاح `localStorage gmt_sound` = `'on'|'off'`)

**الوضع الحالي (verified):** الصفحات اللي بتحمّل gmt-sound: `track_order.html:203` · `store.html:316` · `guarantee.html:99`.

**الخطوات (الاختبار):**
1. انسخ الـFAKE AudioContext (بيعدّ `__au.osc`).
2. لكلّ صفحة من `['track_order.html','store.html','guarantee.html']`:
   - `H.open(page,{init: FAKE + "localStorage.setItem('gmt_sound','on')", w:390, h:800, mobile:true, wait:3000})`.
   - **قبل اللمس:** `__au.osc===0` و`GMTSound.ready()===false`.
   - `pg.mouse.click(10,10)` + انتظار 800ms ⇒ `GMTSound.ready()===true` و`__au.osc>0`.
3. حالة `gmt_sound='off'`: بعد اللمسة `__au.osc===0`.
4. صفحة store: اضبط `localStorage.setItem('gmt_intro_seen_build','x')` بالـinit (لتجاوز الـintro) واعترض `home.json` مثل `t_store_sounds.js`.
5. ما في أخطاء JS (فلتر favicon/404/Failed to load/net::ERR).

**القبول:** `ALL PASS`. إذا فشل شي بسلوك الصفحة (مو بالاختبار) ⇒ **لا تصلّح الكود**: اترك الاختبار فاشلاً واكتب بالتقرير ملفّ:سطر.

**مزالق:** الصفحات بتتأخّر ⇒ `wait:3000`. لا تفترض إنّ `GMTSound` معرّف قبل التحميل — استعمل `pg.waitForFunction`.
**حجم:** S

---

### SH-X02 — شريط تفعيل الصوت بلا إيموجي (SH-D10b)
- منجز: ✅ مطابق SH-D10a/SH-D10b/SH-D15 (حزمة 0046/0055 متحقّقة A 20 ك1 · t_sound_unlock 14 · t_no_emoji_icons 36)

**كلام المالك:** صفحات الزبائن بلا إيموجي.

**الملفّات (تعديل):** `gmt-sound.js` · `tests/harness/t_sound_unlock.js` (من SH-X01)
**يعتمد على:** SH-X01.

**الوضع الحالي (verified):** `unlockBanner()` سطور 660–676: `b.textContent = '🔈 فعّل الصوت'` سطر **668**، العنصر `id="gmt-snd-unlock"`، يظهر مرّة بالجلسة (`sessionStorage gmt_snd_unlock_shown`).

**الخطوات:**
1. غيّر النصّ إلى `'فعّل الصوت'` (بدون رمز). **لا** تغيّر المنطق ولا المعرّف.
2. أضف حالة للاختبار: FAKE context يرفض `resume()` (يرجع `Promise.reject`) ⇒ بعد ~400ms يظهر `#gmt-snd-unlock` ونصّه بلا إيموجي (`!/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(text)`). امسح `sessionStorage gmt_snd_unlock_shown` بين الحالات.

**ممنوع:** تغيير مفاتيح التخزين أو سلوك `unlock()`.

**القبول:** بالاختبار الموسّع: نصّ الشريط = `فعّل الصوت` حرفيّاً.

**حجم:** S

---

### SH-X03 — حارس إيموجي صفحات الزبائن (SH-D15)
- منجز: ✅ مطابق SH-D10a/SH-D10b/SH-D15 (حزمة 0046/0055 متحقّقة A 20 ك1 · t_sound_unlock 14 · t_no_emoji_icons 36)

**كلام المالك:** قاعدة المشروع (P15 بـ`t_owner_patterns.js`): ما بدّي إيموجي بصفحات الزبائن.

**الملفّات (تعديل):** `tests/harness/t_no_emoji_icons.js` (جديد، ملفّ واحد)
**للقراءة بس:** `tests/harness/t_emoji.js` · `tests/harness/t_owner_patterns.js` (سطور 80–86)

**المواصفة:**
- الصفحات: `store.html · track_order.html · guarantee.html · search.html · site.html · hiring.html` (**سقف 0**) + `orders.html · inventory.html · pos.html · admin_pos.html · purchase.html · bridge.html` (سقف = الرقم المقاس **الحالي** بتشغيل أوّلي — اكتب الثوابت بعد ما تقيسها من الكود تقريباً؛ المركز بيصحّحها بأوّل تشغيل).
- العدّ **على النصّ المرئي**: `H.open(page,…)` ثمّ `pg.evaluate` بـ`TreeWalker(SHOW_TEXT)` يعدّ تطابقات الـregex بالعناصر المرئيّة، **مع استثناء** أيّ عنصر داخل `[data-keep-emoji]` أو `.gmt-ei` وعناصر `script/style`، + `placeholder`/`title`/`aria-label` للعناصر.
- Regex الإيموجي: `/[\u{1F300}-\u{1FAFF}\u{2600}-\u{2604}\u{2607}-\u{262F}\u{2638}-\u{27BF}\u{2B50}\u{2B55}\u{2B06}\u{2B07}\u{23F0}\u{23F3}]/gu`.
- يحتاج `H.seed()` للصفحات الداخلية؛ بلا `init` أدمن لصفحات الزبائن.
- بالتقرير: **اكتب العدد الفعلي لكلّ صفحة** (الاختبار بيطبعه).

**القبول:** الاختبار يطبع جدول `صفحة | عدد | سقف` ويفشل إن زاد العدد عن السقف. صفحات الزبائن لازم تفشل **حالياً** (لحدّ ما SH-X04/X05 تنفّذ) — ضع علامة `EXPECTED_FAIL` على صفحة الزبائن بالطباعة بدل `fails++` بوضع `--baseline` (الافتراضي)، ويفشل فعلياً بوضع `--strict` (للجلسة بعد التنفيذ).

**مزالق:** عدّ الرموز المركّبة (ZWJ/VS16) كرمز واحد تقريباً — لا يهمّ الدقّة الكاملة.
**حجم:** S

---

### SH-X04 — إزالة إيموجي store + track_order + guarantee
- منجز: ✅ GMT-PKG-0046/0055 (متحقّق A 20 ك1 · اختباراته خضر)

**كلام المالك:** صفحات الزبائن فصحى وبلا إيموجي.

**الملفّات (تعديل):** `store.html` · `track_order.html` · `guarantee.html` (+ `tests/harness/t_no_emoji_icons.js` لتحديث سقف 0 فقط)
**للقراءة بس:** `gmt-icons.js` · `docs/معايير_Claude_العادي.md`
**ملاحظة تنسيق:** هالصفحات بإدارة جلسة B؛ سلّمها كدفعة لوحدها.

**الوضع الحالي (verified):** عدّ regex خام (يشمل التعليقات): `store.html` 158 · `track_order.html` 45 · `guarantee.html` 69. صفحات الزبائن (`GMT_PUBLIC=1`) **ما بتتحوّل** تلقائياً لأيقونات. `gmt-icons.js` محمّل: `store.html:317` · `track_order.html:204` · `guarantee.html:100`. حوارات أصلية بإيموجي بـ`guarantee.html`: سطور 1492 · 1499 · 2048.

**القاعدة:**
1. إيموجي **داخل النصّ المرئي أو attributes:** احذفها. إذا مكان أيقونة وظيفيّة (زرّ بلا نصّ) ⇒ `<i data-icon="الاسم" data-icon-size="18"></i>` من القائمة المتاحة (الأقرب: ✅⇐check · ⚠️⇐alert · 📦⇐box · 🚚⇐truck · 🛒⇐cart · 🔍⇐search · 📞⇐user أو احذف · 📷⇐camera · ⭐⇐star · 🔒⇐lock · 💰⇐money · 📅⇐calendar · 📍⇐pin · 🏠⇐home · ❌⇐error · ℹ️⇐info · 🔔⇐bell · 🔊⇐volume · 🔇⇐mute).
2. **ما في أيقونة مناسبة ⇒ احذف الرمز واترك النصّ.**
3. **داخل تعليقات الكود (`//` `/* */` `<!-- -->`) وأسماء مفاتيح/ثوابت JS:** اتركها (ما بتظهر).
4. **جاي من القاعدة (نصوص `home.json` مثلاً):** لا تعدّل (خارج النطاق).
5. حوارات `alert/confirm` الأصلية بـguarantee (1492 · 1499 · 2048) ⇐ `GMTAsk.alert` بدون إيموجي.
6. لا تغيّر أيّ منطق ولا CSS إلّا ما يلزم لتوازن أيقونة (حجم/محاذاة).
7. حدّث `t_no_emoji_icons.js`: سقف هالثلاث = 0 (الوضع `--strict` يصير الافتراضي لهالصفحات).

**ممنوع:** لمس `sw.js`/`gmt-core.js` · تغيير نصوص بالمعنى · أيّ بند خارج عرض الإيموجي.

**القبول:** `t_no_emoji_icons.js` (الجزء الخاصّ بالثلاث) ⇐ عدد الإيموجي المرئي = 0 بـ٣٩٠ و١٣٦٦ (افتح كلّ صفحة بالاثنين؛ `store.html` يحتاج اعتراض `home.json` + `gmt_intro_seen_build`). + `t_owner_patterns.js` P15 ما بيفشل.

**مزالق:** الأيقونة بزرّ نصّه إيموجي لحاله ⇒ لازم `aria-label`. لا تحذف رمز بيكون «الرمز الوحيد» بزرّ إغلاق (✕): استبدله `GMTIcon.svg('close',16)`.
**حجم:** L

---

### SH-X05 — إزالة إيموجي search + site + hiring
- منجز: ✅ GMT-PKG-0046/0055 (متحقّق A 20 ك1 · اختباراته خضر)

**الملفّات (تعديل):** `search.html` · `site.html` · `hiring.html` (+ `t_no_emoji_icons.js` لسقف 0)
**للقراءة بس:** `gmt-icons.js`

**الوضع الحالي (verified):** عدّ خام: `search.html` 14 · `site.html` 4 · `hiring.html` 21. `gmt-icons.js` محمّل بـ`search.html:77` و`hiring.html:511`. **`hiring.html:1805`** فيه `alert` بإيموجي.

**الخطوات:** نفس قاعدة SH-X04 (الأيقونات من القائمة أو احذف الرمز) + استبدال `alert` بـ`GMTAsk.alert` (بـhiring تأكّد إنّ `gmt-ask.js` محمّل بالصفحة؛ إذا لا: `typeof GMTAsk!=='undefined'?GMTAsk.alert(msg):window.alert(msg)`).

**ممنوع:** تغيير الاستمارة/إرسال الطلبات · أيّ بند خارج الإيموجي.

**القبول:** `t_no_emoji_icons.js` ⇒ الثلاث صفحات عددها 0 بـ٣٩٠ و١٣٦٦. أخطاء JS صفر.
**حجم:** M

---

### SH-X06 — اختبار النوافذ على الشاشات الصغيرة (تقرير فقط)
- منجز: ✅ GMT-PKG-0046/0055 (متحقّق A 20 ك1 · اختباراته خضر)

**كلام المالك:** الموبايل واللابتوب لازم يشتغلوا بدون تمرير أفقي ولا أزرار مخفيّة.

**الملفّات (تعديل):** `tests/harness/t_modal_small_screen.js` (جديد، ملفّ واحد)
**قاعدة:** هذا **اختبار تشخيصي**: يطبع ما يفشل ولا يصلّح الكود، وبيخرج 0 دايماً (`--strict` يخرج 1 عند الفشل).

**المواصفة:** لكلّ مقاس `[360×640, 390×844, 1366×768]` افتح النوافذ التالية وافحص:
- (١) `GMTAsk.confirm('اختبار طويل … (سطر طويل مكرّر ٣٠ مرّة)')` على أيّ صفحة داخلية (`inventory.html`).
- (٢) `openMissingReport()` بـ`inventory.html` (ADMIN_INIT + seed).
- (٣) `GMTReconcile.open(...)` عبر `openReconcile()` مع seed `stock_counts` (مثل `t_reconcile.js`).
- (٤) `openLinkModal(<id>)` بـ`bridge.html`.
- (٥) `openInvoiceDetail(<id>)` بـ`admin_pos.html` (seed فاتورة).
لكلّ نافذة التأكيدات (بعد 600ms):
- `el.getBoundingClientRect()` للنافذة الأعلى (`[data-gmt-modal]` الأخير أو `#movement-modal`…) لا يتجاوز الـviewport أفقياً (`right<=innerWidth+1 && left>=-1`).
- زرّ الإغلاق/الإجراء الرئيسي (`button` أوّل/آخر) `bottom<=innerHeight` أو جسم النافذة قابل للتمرير (`scrollHeight>clientHeight` مع `overflow-y` auto/scroll).
- `document.documentElement.scrollWidth<=innerWidth`.
يطبع جدولاً `النافذة | المقاس | نجح/فشل | سبب`.

**ممنوع:** تعديل أيّ ملفّ آخر. لا تعمل `fix`.

**القبول:** الملفّ يشتغل بلا استثناء ويطبع الجدول. إذا نافذة ما تفتح (اسم دالّة مختلف) ⇒ علّمها `تخطّي` مع السبب، **لا تتوقّف**.

**حجم:** M

---

### SH-X07 — `data-gmt-modal` لـgmt-browser و gmt-phomemo
- منجز: ✅ GMT-PKG-0046/0055 (متحقّق A 20 ك1 · اختباراته خضر)

**كلام المالك (SH-F17 · قاعدة دستور الأداة الجديدة):** أيّ نافذة ملء الشاشة لازم تنغلق بزرّ الرجوع (`GMTBack`).

**الملفّات (تعديل):** `gmt-browser.js` · `gmt-phomemo.js` · `tests/harness/t_tool_charter.js`
**للقراءة بس:** `gmt-back.js` · `docs/دستور_الأداة_الجديدة.md`

**الوضع الحالي (verified):**
- `gmt-browser.js`: الـoverlay `#gmt-br` بسطر ~43–44 (`w.setAttribute('data-keep-fab','1')`)، الإغلاق بمعالج `[data-close]` (سطر ~124): `w.remove(); removeEventListener keydown; ctx.onClose()`.
- `gmt-phomemo.js`: `root` `#gmt-pm` سطر ~123–124، زرّ إغلاق `data-x`.
- `GMTBack` (gmt-back.js): بيغلق النافذة العليا: يحاول `el._gmtClose()` ثمّ يضغط أوّل عنصر من قائمة `[data-gmt-close],[data-sp-x],[data-pr-x],[data-ship-x],[data-pd-x],[data-bk-x],[data-popay-x],[data-pi-x],[data-x],[data-pe-x],[data-wc-x],[data-close]` ثمّ Escape ثمّ `remove()`.
- `t_tool_charter.js`: قائمة `LEGACY` (11 اسماً ~سطر 22: gmt-browser · gmt-camfinder · gmt-docscan · gmt-enrich-queue · gmt-learn · gmt-lists · gmt-phomemo · gmt-road · gmt-scan · gmt-sticker · gmt-studio). فحص (١ب) **يفشل** إذا ملفّ فيه `data-gmt-modal` وما زال بـLEGACY؛ فحص (١ج) يشترط `LEGACY.length ≤ 13`.

**الخطوات:**
1. `gmt-browser.js`: بعد إنشاء `w` أضف `w.setAttribute('data-gmt-modal','')` و`w._gmtClose = function(){ <نفس منطق معالج [data-close]: w.remove(); removeEventListener keydown; ctx.onClose && ctx.onClose() > };` — **أعد استعمال نفس الدالّة** (استخرج دالّة `close()` وخلّي المعالج والـ`_gmtClose` يستدعوها) كي ما يتكرّر `onClose`.
2. `gmt-phomemo.js`: `root.setAttribute('data-gmt-modal','')`؛ زرّ `data-x` موجود وبالقائمة فبكفي، لكن أضف `root._gmtClose` للإغلاق الصحيح إن كان في تنظيف إضافي (راجع معالج زرّ `data-x`).
3. `t_tool_charter.js`: احذف `'gmt-browser'` و`'gmt-phomemo'` من `LEGACY`.
4. لا تغيّر أيّ سلوك آخر.

**ممنوع:** لمس `gmt-back.js` · تغيير ما تعمله الأدوات.

**القبول (ضيفه داخل `t_tool_charter.js` أو ملفّ منفصل `t_back_legacy_modals.js` — ملفّ منفصل مسموح: أضفه لقائمة الملفّات):**
1. `t_tool_charter.js` ينجح (LEGACY 9 عناصر؛ لا ملفّ بـ`data-gmt-modal` وبـLEGACY).
2. فحص ستاتيكي: `gmt-browser.js` و`gmt-phomemo.js` يحتويان `data-gmt-modal`.
3. (اختياري إن قدرت) فتح `GMTBrowser` على صفحة داخلية ثمّ `GMTBack.closeTop && GMTBack.closeTop()` أو `history.back()` يغلق النافذة وما يتكرّر `onClose` مرّتين.

**مزالق:** لا تنسى `_gmtClose` بـgmt-browser وإلّا ضغط «رجوع» قد يستدعي الإغلاق مرّتين.
**حجم:** S

---

### SH-X08 — `data-gmt-modal` لـgmt-sticker و gmt-learn
- منجز: ✅ GMT-PKG-0046/0055 (متحقّق A 20 ك1 · اختباراته خضر)

**الملفّات (تعديل):** `gmt-sticker.js` · `gmt-learn.js` · `tests/harness/t_tool_charter.js`
**يعتمد على:** SH-X07 (نفس `t_tool_charter.js` — نفّذ بعده أو ادمج التعديلين).

**الوضع الحالي (verified):**
- `gmt-sticker.js`: `bg` `#gmt-sticker` سطر ~220–222، زرّ إغلاق `data-x`.
- `gmt-learn.js`: `open()` سطر ~323، العنصر `w` (`.gl-lib#gl-lib`) يُنشأ ~327، **الإغلاق بـ`w.remove()` عند ضغط الخلفية أو `[data-a]`/`[data-k]`** — زرّه `data-a="x"` **مو بقائمة** `GMTBack`، فلازم `w._gmtClose`.

**الخطوات:**
1. `gmt-sticker.js`: `bg.setAttribute('data-gmt-modal','')`.
2. `gmt-learn.js`: `w.setAttribute('data-gmt-modal','')` و`w._gmtClose = function(){ w.remove(); }` (+ أيّ تنظيف يعمله المعالج الحالي عند الإغلاق).
3. `t_tool_charter.js`: احذف `'gmt-sticker'` و`'gmt-learn'` من `LEGACY`.

**القبول:** نفس SH-X07 (الاثنان بـdata-gmt-modal، LEGACY 7 عناصر أو أقل، `t_tool_charter.js` ينجح).
**مزالق:** `gmt-learn` ممكن يفتح أكثر من `w` — تأكّد إنّ `_gmtClose` على العنصر الصحيح (آخر نافذة مفتوحة).
**حجم:** S

---

### SH-X09 — `data-gmt-modal` لواجهة كاميرا gmt-scan
- منجز: ✅ GMT-PKG-0046/0055 (متحقّق A 20 ك1 · اختباراته خضر)

**الملفّات (تعديل):** `gmt-scan.js` · `tests/harness/t_tool_charter.js`
**يعتمد على:** SH-X08 (نفس `t_tool_charter.js`).

**الوضع الحالي (verified):** `camera(onCode,opts)` سطر ~501؛ `ui` (`#gmt-scan-ui`) يُنشأ ~513–516؛ `close()` سطور ~560–565 (`done=true`، `stopStream`، `GMTCamera` idle، `ui.remove()`)؛ معالج `ui.addEventListener('click', … '[data-x]' → close())` سطر ~566.

**الخطوات:**
1. بعد إنشاء `ui`: `ui.setAttribute('data-gmt-modal','')` و`ui._gmtClose = close;`.
2. **ضروري:** `GMTBack` لازم يوقف الكاميرا فعلاً — لذلك `_gmtClose` يشير لنفس `close()` (مو `ui.remove()` المباشر) كي يوقف الـstream.
3. `t_tool_charter.js`: احذف `'gmt-scan'` من `LEGACY`.

**القبول:** ستاتيكي: `gmt-scan.js` يحتوي `data-gmt-modal` و`_gmtClose`؛ `t_tool_charter.js` ينجح. إن قدرت: بالمتصفّح الوهمي ما في كاميرا ⇒ تخطّى الاختبار التشغيلي وسجّل «ما فحصته».
**مزالق:** لا تغيّر شي بمنطق القراءة/BarcodeDetector. لا تنسَ `done=true`.
**حجم:** M

---

# حزمة C — إدارة نقاط البيع (ADMIN)

### SH-X10 — وحدة تنسيق المبالغ `GMTFmt` (نقيّة · عرض فقط)
- منجز: ✅ 20261215b190 (الجلسة A نفّذتها مباشرة — ملفّ + اختبار نقيّ)

**كلام المالك / الخطّة:** SH-D08 «GMTFmt.money بدل ٢١ helper» — كلّ شاشة بتكتب `toFixed(2)+'$'` بشكل مختلف.

**الملفّات (جديدة):** `gmt-fmt.js` · `tests/harness/t_fmt_core.js`
**للقراءة بس:** `gmt-debts.js:166` (`money`) · `gmt-buyplans.js:30` · `gmt-dist.js:30` · `gmt-balance.js:22` · `gmt-lists.js:17` · `admin_pos.html:8221` (`money(v, currency)`) · `gmt-salefeed.js` (نمط UMD) · `tests/harness/t_salefeed_core.js` (نمط اختبار نقيّ)

**الوضع الحالي (verified):** ما في `GMTFmt` بالمشروع. ٢١+ دالّة `money/fmt/usd` متفرّقة بصيغ مختلفة: `r2(v).toFixed(2)+'$'` (debts) · `'$'+n.toFixed(2)` (buyplans) · `'$'+Math.round(n).toLocaleString('en-US')` (dist) · `fmt(Math.round(n))+'$'` (balance) · `n.toFixed(2)+' '+cur` (admin_pos).

**الخطوات:**
1. UMD بنمط `gmt-salefeed.js` حرفياً (`global.GMTFmt` + `module.exports`). **بلا DOM، بلا شبكة، بلا تعديل أيّ ملفّ موجود.**
2. `GMTFmt.round2(v)` ⇒ `Math.round(Number(v) * 100) / 100` (غير رقم ⇒ `NaN`) — **نفس تقريب `GMTCash`** (لا تستعمل `toFixed` للتقريب).
3. `GMTFmt.money(v, o)`: `o = { cur:'$', pos:'after', dec:2, group:false, sign:false }`:
   - `cur`: `'$'` (الافتراضي) · `'€'` · `'SYP'` · `'USD'` · أيّ نصّ.
   - `pos`: `'after'` ⇒ `250.00$` (وللعملات النصّية `250.00 SYP` بمسافة) · `'before'` ⇒ `$250.00`.
   - `dec`: `2` · `0` · `'auto'` (صحيح بلا كسر، وإلّا ٢ خانة).
   - `group:true` ⇒ فواصل آلاف إنكليزية `1,234.50`.
   - `sign:true` ⇒ `+`/`−` (الناقص `−` U+2212) قبل الرقم؛ الصفر بلا إشارة.
   - مدخل غير رقميّ/`null`/`''`/`NaN`/`Infinity` ⇒ النصّ `'—'`.
   - الأرقام لاتينيّة دائماً (`0-9`) — مو عربية-هندية.
4. `GMTFmt.num(v, dec)` ⇒ الرقم بلا عملة بنفس قواعد التقريب (`dec` افتراضي ٢).
5. `tests/harness/t_fmt_core.js` (نمط `t_salefeed_core.js`، **node نقيّ**) ≥ ١٦ حالة: `money(250)`=`250.00$` · `money(1.005)`=`1.01$`؟ (**اكتب ما يعطيه `Math.round(1.005*100)/100` فعلاً — تحقّق بـnode وسجّله**) · `money(-6, {sign:true})`=`−6.00$` · `money(6,{pos:'before'})`=`$6.00` · `money(278,{dec:'auto'})`=`278$` · `money(278.5,{dec:'auto'})`=`278.50$` · `money(1234.5,{group:true})`=`1,234.50$` · `money(5,{cur:'SYP'})`=`5.00 SYP` · `money(null)`/`money('abc')`/`money(NaN)`=`—` · `money('12.3')`=`12.30$` · `money(0,{sign:true})`=`0.00$` · `round2` لقيم سالبة.

**ممنوع:** DOM · شبكة · حساب مال (هاد **عرض فقط** — لا تستعمله لجمع أو مقارنة) · لمس `gmt-core.js` · استبدال أيّ `money` موجودة (الاعتماد = جلسة لاحقاً).
**القبول:** `node tests/harness/t_fmt_core.js` ⇒ `ALL PASS` **عندك** (بيشتغل بلا متصفّح) · `node tests/harness/syntax.js` نظيف.
**المزالق:** `toFixed` بيقرّب غلط بقيم زي 1.005 ⇒ استعمل `round2` أوّلاً ثمّ `toFixed(dec)` · المفتاح `−` (U+2212) مو `-` · الصفر السالب `-0` ⇒ `0.00` بلا إشارة.
**الحجم:** S

### SH-X11 — وحدة ترجمة الأخطاء `GMTApiErr` (نقيّة)
- منجز: ✅ 20261215b190 (الجلسة A نفّذتها مباشرة — ملفّ + اختبار نقيّ)

**كلام المالك / الخطّة:** SH-D08 «يترجم 409/403/400 بالعربي — بند ١٤» — رسائل `HTTP 409` و`23505` بتطلع للموظّف بالإنكليزي أو بنصّ خام.

**الملفّات (جديدة):** `gmt-apierr.js` · `tests/harness/t_apierr_core.js`
**للقراءة بس:** `pos.html:2720` (`gmtIsDupErr`) · `gmt-sync.js:239` (`CONFLICT_MSG`) · `gmt-salefeed.js` (نمط UMD) · `t_salefeed_core.js`

**الوضع الحالي (verified):** ما في مترجم موحّد. `pos.html:2721` بيكشف التكرار بـ`/23505|duplicate key|HTTP 409/i`؛ `gmt-sync.js` عنده رسالة تعارض وحدة.

**الخطوات:**
1. UMD بنمط `gmt-salefeed.js` (`global.GMTApiErr`)، بلا DOM/شبكة.
2. `GMTApiErr.explain(input)`: `input` = `{ status, text, error, code }` (أيّ منها اختياريّ؛ `text` = جسم الردّ كنصّ/JSON، `error` = `Error`/نصّ). بيترجع `{ kind, msg, retry }`:
   - بالأولويّة من **رمز Postgres/PostgREST** إن لقيته بالنصّ (`23505` أو `duplicate key`) ثمّ من `status`:
   - `23505` أو `409` بنصّ «duplicate» ⇒ `kind:'dup'` · «هالسجلّ انسجّل من قبل» · `retry:false`
   - `409` بغيرها ⇒ `kind:'conflict'` · «سبقك تعديل تاني — حدّث وجرّب» · `retry:false`
   - `23503` ⇒ `kind:'ref'` · «هالسجلّ مرتبط بسجلّ تاني — ما فيك تغيّره هلّق»
   - `23502` ⇒ `kind:'bad'` · «في حقل ناقص»
   - `22P02` أو `400` ⇒ `kind:'bad'` · «في قيمة غير صالحة — راجع الحقول»
   - `42501` أو `403` ⇒ `kind:'perm'` · «ما عندك صلاحية لهالعمليّة»
   - `401` ⇒ `kind:'auth'` · «انتهت الجلسة — سجّل دخولك من جديد»
   - `404` ⇒ `kind:'missing'` · «ما لقيته — يمكن انحذف»
   - `413` ⇒ `kind:'size'` · «الملفّ كبير — صغّره وجرّب»
   - `429` ⇒ `kind:'rate'` · «طلبات كتيرة — استنّى شوي» · `retry:true`
   - `5xx` ⇒ `kind:'server'` · «مشكلة بالخادم — جرّب بعد شوي» · `retry:true`
   - `status` = 0 أو `Failed to fetch`/`NetworkError`/`ERR_` بالنصّ ⇒ `kind:'net'` · «ما في اتصال — جرّب لمّا يرجع النت» · `retry:true`
   - غير هيك ⇒ `kind:'unknown'` · «صار خطأ غير متوقّع» + `retry:false`.
3. `GMTApiErr.isDup(input)` ⇒ `explain(input).kind === 'dup'` (يغطّي نفس `gmtIsDupErr`: `23505` · `duplicate key` · `HTTP 409`).
4. **لا تعرض نصّاً تقنياً خاماً بالرسالة** (ولا اسم جدول/عمود) — المستودع عامّ والرسالة بتطلع للموظّف.
5. `tests/harness/t_apierr_core.js` (node نقيّ) ≥ ١٦ حالة: `{status:409,text:'duplicate key value violates unique constraint'}` ⇒ dup · `{status:409,text:'{"code":"23505"}'}` ⇒ dup · `{status:409,text:'conflict'}` ⇒ conflict · `{error:'HTTP 409'}` ⇒ يلقطها (نصّ فقط) · `{status:403,text:'{"code":"42501"}'}` ⇒ perm · `{status:401}` ⇒ auth · `{status:400}` ⇒ bad · `{error:'Failed to fetch'}` ⇒ net retry · `{status:503}` ⇒ server retry · `{status:429}` ⇒ rate · `{}`/`null`/`undefined` ⇒ unknown بلا رمي · كلّ `msg` عربي (regex عربي) وخالٍ من `23505`/`HTTP`/`SQL`.

**ممنوع:** DOM · شبكة · تعديل أيّ ملفّ موجود (الاعتماد لاحقاً) · رمي استثناء على أيّ مدخل.
**القبول:** `node tests/harness/t_apierr_core.js` ⇒ `ALL PASS` **عندك** · `syntax.js` نظيف.
**المزالق:** `409` اللي عليه `23505` لازم يتصنّف dup مو conflict · الأولويّة للرمز مو للـstatus (PostgREST بيرجع 409 لعدّة أسباب) · `JSON.parse` بـtry/catch.
**الحجم:** S

### SH-X12 — حارس «الدين لا يزيد»: عدّاد الميزات بلا اختبار (SH-D07)

**كلام المالك:** «كلّ الطلبات وكلّ شيء بالاختبارات لازم يخلصوا» (س1134) + «لا ميزة بلا اختبار».

**الملفّات (جديدة):** `tests/harness/t_coverage_ratchet.js` · `tests/harness/coverage_baseline.json` (جديد)
**للقراءة بس:** `docs/audit/coverage_matrix.json` (الناتج المنشور) · `tools/audit/coverage_matrix.py` (شكل الحقول: `elements[].{fn,status,money,stock,writes,rpc,tests_fn}`) · `docs/audit/مصفوفة_التغطية.md` · `docs/studies/SH-D07.md`

**الخطوات:**
1. `t_coverage_ratchet.js` **node نقيّ** (بلا متصفّح): يقرأ `coverage_matrix.json` ويحسب «دين مالي/مخزني» = العناصر اللي `(money || stock)` و`(writes.length || rpc.length)` و`tests_fn` فاضي. المفتاح لكلّ عنصر = `<صفحة>::<fn>`.
2. `coverage_baseline.json` = `{ "untested_pages_max": 2, "debt": ["inventory.html::bulkDoPrice", …] }` — ضع فيه **الـ٢٣ الحاليّة** (القائمة بـ`docs/studies/SH-D07.md` §③؛ ولّدها من الـJSON نفسه لا من الدراسة).
3. الفشل: (أ) عنصر دين **غير موجود بالأساس** (ميزة جديدة تكتب مال/مخزون بلا اختبار) · (ب) صفحات `untested` أكثر من `untested_pages_max` · (ج) صفحة `.html` موجودة بالمستودع وغير موجودة بالـJSON (المصفوفة قديمة ⇒ رسالة «أعد توليدها: python3 tools/audit/coverage_matrix.py» وتستغرق نحو ٣ دقائق).
4. تحذير (ما يفشل): عنصر بالأساس صار مغطّى ⇒ اطبع «🎉 شُطبت من الدين — احذفها من الأساس» حتى يتقلّص الأساس مع الوقت.
5. اطبع بالنهاية ملخّصاً: `عناصر X · مغطّى Y · دين مالي/مخزني Z · صفحات بلا اختبار W`.

**ممنوع:** تعديل `coverage_matrix.py` أو توليد/تعديل `coverage_matrix.json` (الجلسة بتعيد توليده) · شبكة · متصفّح · تعديل أيّ ملفّ موجود.
**القبول:** `node tests/harness/t_coverage_ratchet.js` ⇒ `ALL PASS` **عندك** على الـJSON المنشور · جرّب يدويّاً: أضف اسماً وهميّاً للدين بنسخة مؤقّتة من الـJSON ⇒ يفشل (ثمّ ارجع) · `syntax.js` نظيف.
**المزالق:** الـJSON فيه عناصر بلا `fn` (أزرار inline) ⇒ تجاهلها بالدين · نفس الدالّة ممكن تتكرّر بزرّين (`invPriceSave` ×٢) ⇒ المفتاح فريد بالاسم، لا تكرّر · مسار الـJSON نسبيّ لجذر المستودع (`path.resolve(__dirname,'..','..')`).
**حجم:** S
- منجز: ✅ ٢٤ ك١ (الجلسة B) `t_coverage_ratchet` ٤ — المصفوفة تولّدت من جديد، والدين المالي/المخزني = ٠

### ADM-X01 — اختبار: أدوات الأدمن مخفيّة عن الموظّف (ADMIN-F04b)
- منجز: ✅ GMT-PKG-0047 (متحقّق A 20 ك1 · اختباراته خضر)

**كلام المالك (ADMIN-F04):** ما بدّي الموظّف يشوف أدوات الإدارة.

**الملفّات (تعديل):** `tests/harness/t_admin_tools_hidden_from_staff.js` (جديد، ملفّ واحد)
**للقراءة بس:** `gmt-tools.js` (`visible(tool,role)` سطر 268 · `forRole` 288 · 14 مدخل `admin_pos.html?tab=…` سطور 93 و113–148) · `tests/harness/h.js`

**المواصفة:**
1. **Node خالص:** حمّل `gmt-tools.js` بـ`vm`/`require` مع `window` وهميّ؛ `GMTTools.forRole('staff')` ما فيه أيّ مدخل `f` يبدأ بـ`admin_pos.html`؛ `forRole('admin')` فيها ≥10 مداخل لـadmin_pos.
2. **متصفّح:** `home.html` مع `H.STAFF_INIT` على ٣٩٠ و١٣٦٦ ⇒ عدد `a[href*="admin_pos.html"]` **المرئيّة** = 0؛ مع `H.ADMIN_INIT` ≥1.
3. لتبويبات `customers · coupons · offers · users · assets · debts · expenses`: افتح `admin_pos.html?tab=<t>` بـSTAFF_INIT ⇒ `#app-content` مخفي أو `#login-screen` ظاهر؛ بـADMIN_INIT ⇒ `#app-content` ظاهر.
4. أخطاء JS: صفر (فلتر favicon|404|Failed to load|net::ERR).

**قاعدة:** إذا فشل سلوك الصفحة ⇒ **لا تصلّح الكود** — اترك الفشل واكتب ملفّ:سطر بالتقرير.

**حجم:** S

---

### ADM-X02 — `confirm/alert` الأصلية ⇐ GMTAsk/toast
- منجز: ✅ GMT-PKG-0047 (متحقّق A 20 ك1 · اختباراته خضر)

**كلام المالك:** (قاعدة المشروع) ما في نوافذ المتصفّح الأصلية.

**الملفّات (تعديل):** `admin_pos.html` · `tests/harness/t_admin_b2.js`
**للقراءة بس:** `gmt-ask.js` (`alert` سطر 281 · `confirm` 286 · `choose` 293؛ `window.alert` مُعاد تعريفه بسطر 326)

**الوضع الحالي (verified — بالضبط 3 مواضع):**
- **سطر 6473** بـ`async function giveStoryCoupon(force)` (سطر 6463): `confirm('آخر كوبون ستوري …')`.
- **سطر 7990** بـ`window.restartTour`: `alert('النظام التعليمي غير محمَّل…')`.
- **سطر 8048:** `alert(n ? ('✓ حُدِّث '+n+…) : 'لا تغييرات')` يتبعه `ov.remove()`.

**الخطوات:**
1. 6473: استبدل بـ:
   ```js
   const _again = window.GMTAsk && GMTAsk.confirm
     ? await GMTAsk.confirm('آخر كوبون ستوري إله انعطى بتاريخ ' + _sgDay(r.last_at) + ' — والإعداد مرّة كلّ ' + r.every_days + ' يوم.\nبدّك تعطيه كوبون كمان؟', { title: 'كوبون ستوري قبل المدّة', okText: 'إي — أعطيه', cancelText: 'لا' })
     : window.confirm(/* نفس النص القديم */);
   if (_again) return giveStoryCoupon(true);
   ```
   (احتفظ بالمنطق المحيط **كما هو** — اقرأ السطور 6463–6490 وحافظ على أسماء المتغيّرات الفعليّة `r`/`_sgDay` إن اختلفت.) الدالّة async أصلاً.
2. 7990: `showToast('النظام التعليمي غير محمَّل — جرّب بعد ثواني')` (الدالّة `showToast` سطر 6737).
3. 8048: `showToast(n ? ('تمّ تحديث '+n+' …') : 'ما في تغييرات')` — **أبقِ** `ov.remove()` بعدها. (احذف الرمز ✓.)
4. **`t_admin_b2.js`:** أضف فحصاً ستاتيكياً (Node): اقرأ `admin_pos.html` وأيّ سطر فيه `/(?<![.\w])(confirm|prompt|alert)\(/` **وما فيه `GMTAsk`** ⇒ فشل مع رقم السطر. (حاليّاً بالضبط هالـ3 + السطر نفسه بالـfallback `window.confirm(` بـ1 — الـregex يتجاهله لأنّ `window.` قبله، و`GMTAsk` بنفس السطر.) النتيجة بعد الإصلاح 0 أسطر.

**ممنوع:** تغيير المنطق (إعطاء الكوبون/جدول القاعدة) · لمس أيّ كتابة.

**القبول:** `t_admin_b2.js` ينجح (5 فحوص القديمة + الستاتيكي). أخطاء JS صفر.
**مزالق:** `ov.remove()` لازم يبقى بعد الإشعار. لا تضف `await` على `showToast`.
**حجم:** S

---

### ADM-X03 — إيموجي مسرّبة بـplaceholder/title
- منجز: ✅ GMT-PKG-0047 (متحقّق A 20 ك1 · اختباراته خضر)

**كلام المالك:** الواجهة بأيقونات مو إيموجي.

**الملفّات (تعديل):** `admin_pos.html` · `tests/harness/t_admin_b2.js`
**يعتمد على:** ADM-X02 (نفس الملفّين، سطر 8048 مشترك).

**الوضع الحالي (verified):** `placeholder="🔍 بحث بالاسم..."` سطور **5790** و**5936** · `title="… «📦 أوردرات بانتظار التحصيل» …"` سطر **7486**.

**الخطوات:**
1. 5790 و5936: `placeholder="بحث بالاسم..."` (احذف 🔍).
2. 7486: احذف 📦 من الـtitle واترك النصّ: `«أوردرات بانتظار التحصيل»`.
3. (سطر 8048 انحلّ بـADM-X02.)
4. أضف فحصاً ستاتيكياً بـ`t_admin_b2.js`: ما في إيموجي (regex الإيموجي الموحّد) داخل `placeholder="…"` أو `title="…"` بـ`admin_pos.html`.

**القبول:** الفحص الجديد 0 تطابقات. لا أخطاء JS.
**ممنوع:** لمس إيموجي النصوص المرئيّة العاديّة (بتتحوّل لأيقونات تلقائياً بالصفحات الداخلية).
**حجم:** S

---

### ADM-X04 — صور المنتجات بتفاصيل الفاتورة وملفّ الزبون ومراجعة البيع
- منجز: ✅ GMT-PKG-0047 (متحقّق A 20 ك1 · اختباراته خضر)

**كلام المالك (A1844):** صور المنتجات تظهر بكلّ مكان بيتعرض فيه منتج.

**الملفّات (تعديل):** `admin_pos.html` · `tests/harness/t_admin_item_imgs.js` (جديد)
**للقراءة بس:** `tests/harness/t_customer_profile.js` · `tests/harness/t_admin_invoice.js` · `tests/harness/t_admin_sale_review.js`

**الوضع الحالي (verified):**
- `sb(method,path,body)` سطر 776 · `escH` 6736 · `showToast` 6737.
- `openInvoiceDetail(invId)` سطر 1839: بنود الفاتورة بـ`sb('GET', '/rest/v1/invoice_items?invoice_id=eq.${inv.id}&select=*')`؛ عرض البند سطور 1856–1865 (`.item-row/.item-name/.item-qty/.item-price`، CSS سطور 153–156) — **بلا صور**.
- `openCustomerProfile(phone,name)` سطر 4893: استعلام «كلّ ما اشتراه» ~4944 بـ`select=invoice_id,product_name,qty,unit_price,total` (**ما فيه `product_id`**)، العرض ~5020–5035 (`data-cp-bought`).
- `openSaleReview(invId)` سطر 8222: صفوف البنود ~8240–8252 بلا صور.
- بند الفاتورة فيه `product_id` (تحقّق بقراءة 1856–1865 أو من `select=*`).

**الخطوات:**
1. دالّة مساعدة مرّة وحدة (قرب `escH` سطر 6736): `window.admProdImgs = async function(ids)`:
   - `ids` ⇐ فريدة، بلا فارغ، تقسيم لـ60.
   - لكلّ دفعة: `await sb('GET','/rest/v1/products?id=in.('+chunk.join(',')+')&select=id,image_url')` (أو الصيغة المستعملة بالملفّ للـin — تأكّد منها من استعلامات موجودة).
   - كاش `window._admImgCache = {}` (id ⇐ url أو '').
   - ترجع `{id:url}`. كلّ الأخطاء `try/catch` وترجع {}.
2. دالّة عرض `admThumb(url)` ⇐ `url ? '<img src="'+escH(url)+'" width="36" height="36" loading="lazy" decoding="async" style="object-fit:cover;border-radius:6px;flex:none" alt="">' : ''`.
3. **تفاصيل الفاتورة (1856–1865):** بعد جلب البنود استدعِ `admProdImgs(items.map(x=>x.product_id))` ثمّ ضع `admThumb(map[x.product_id])` قبل `.item-name`. (العرض ما بيتأخّر: ارسم البنود أولاً ثمّ حدّث الصور بعد وصولها إذا بنية الكود بتسمح، أو انتظر مرّة وحدة.)
4. **ملفّ الزبون:** أضف `product_id` للـselect (~4944) ثمّ نفس الصور بالسطور ~5020–5035.
5. **مراجعة البيع:** نفس الشي بالسطور ~8240–8252 (`items` فيها `product_id`).
6. اللون/الاتجاه: الصورة بأوّل الصفّ (يمين بـRTL). لا تغيّر ترتيب الأعمدة المالية ولا الأرقام.

**ممنوع:** أيّ حساب أو تغيير على السعر/الكمّيّة/الإجمالي · أيّ كتابة · إضافة `product_id` لجدول.

**القبول — `t_admin_item_imgs.js`:** seed: منتج بـ`image_url` + فاتورة + `invoice_items` بـ`product_id` يشير له (بالـmock بـ`H.call`).
1. `openInvoiceDetail(<id>)` ⇒ بعد 1000ms في `.item-row` عنصر `img` بـ`src` المنتج.
2. `openCustomerProfile(<phone>,<name>)` (`admin_pos.html?tab=customers`) ⇒ `#cust-profile [data-cp-bought]` فيه `img`.
3. `openSaleReview(<id>)` ⇒ صفوف البنود فيها `img`.
4. بند بلا `product_id` أو منتج بلا صورة ⇒ لا `img` ولا خطأ.
5. كلّ طلبات الاختبار `GET` فقط (فلتر `reqs`).
6. الاختبارات القديمة (`t_admin_invoice.js` · `t_customer_profile.js` · `t_admin_sale_review.js`) ما انكسرت — اذكر «لازم الجلسة تشغّلها».

**مزالق:** `product_id` ممكن null بفواتير قديمة. UUID بالـin بدون اقتباس ⇒ تأكّد من صيغة id بالجدول (نصّ/uuid) من استعلام موجود بالملفّ.
**حجم:** M

---

### ADM-X05 — اختبار دخان لكلّ تبويبات الأدمن
- منجز: ✅ GMT-PKG-0047 (متحقّق A 20 ك1 · اختباراته خضر)

**كلام المالك:** (قاعدة) ما أحد يكتشف الخطأ بدلنا.

**الملفّات (تعديل):** `tests/harness/t_admin_tabs_smoke.js` (جديد، ملفّ واحد)
**للقراءة بس:** `admin_pos.html` (شريط التبويبات سطور 594–617؛ `switchTab(tab)` سطر 1024؛ `bootApp()` 841)

**المواصفة:** بـ`H.ADMIN_INIT` و`H.seed()`، لكلّ مقاس (٣٩٠×٨٤٤ موبايل · ١٣٦٦×٧٦٨):
1. افتح `admin_pos.html` وانتظر `#app-content` ظاهراً.
2. لكلّ تبويب من: `overview · invoices · transfers · stocktransfers · openPosCounts · closings · debts · expenses · accounting` استدعِ `switchTab('<t>')` (فقط التبويبات اللي لها زرّ موجود بالـDOM — تخطّى غير الموجود).
3. بعد 800ms: لا أخطاء JS جديدة، `document.documentElement.scrollWidth<=innerWidth+1`، والتبويب المختار له محتوى (`innerText.length>0` للـpanel).
4. تبويبات solo (`assets · customers · users · offers · coupons`): افتح `admin_pos.html?tab=<t>` وافحص نفس الأمور.
5. اطبع جدولاً بالنتائج. **لا تصلّح الكود** — الفشل بيتسجّل بالتقرير بـملفّ:سطر.

**ممنوع:** نقر أزرار بتنفّذ كتابة (حفظ/اعتماد/حذف). قراءة وتنقّل فقط.

**حجم:** M

### ADM-X06 — اختبارات «يفعل شيئاً» لأربع دوالّ بنقطة البيع/الأدمن (SH-D07)

**كلام المالك:** نفس INV-X12 — ٤ دوالّ بتلمس مصاريف/فواتير/نقل مخزون بلا اختبار.

**الملفّات (جديدة):** `tests/harness/t_pos_admin_writers.js` (ملفّ واحد)
**للقراءة بس:** `pos.html` (`openExpenseRequest` · `openPrintThermal` · `executeAdminInvoice`) · `admin_pos.html` (`openStockTransferDetailAdmin`) · `tests/harness/t_pos_send_remit.js` · `tests/harness/t_pos_print_transfer.js` (نمطان) · `tests/harness/h.js`

**المواصفة:**
1. `openExpenseRequest` (`H.STAFF_INIT`): تفتح نافذة طلب مصروف؛ تعبئة مبلغ + سبب ⇒ صفّ `gmt_expenses` بحالة «طلب» لفرع الموظّف؛ مبلغ صفر/سالب ⇒ رفض.
2. `openPrintThermal`: لفاتورة من `seed` تفتح معاينة الطباعة بلا أخطاء وبمجموع يطابق الفاتورة (**قراءة فقط — لا طباعة فعليّة**، اعترض `window.print`).
3. `executeAdminInvoice` (`H.ADMIN_INIT`): تنفيذ فاتورة أدمن صغيرة ⇒ صفّ `invoices` + بنودها بالمجموع الصحيح؛ سلّة فاضية ⇒ رفض.
4. `openStockTransferDetailAdmin` (أدمن): يفتح تفاصيل نقل موجود بـ`seed` بلا أخطاء، وبنوده = صفوف النقل (**قراءة فقط** — لا ضغط إلغاء).

**ممنوع:** تعديل أيّ ملفّ موجود · ضغط `cancelStockTransferAdmin` أو أيّ زرّ تأكيد/اعتماد نقل · مال حقيقي · «تصليح» الكود.
**القبول:** `node tests/harness/t_pos_admin_writers.js` ⇒ ٤ دوالّ PASS **عندك** · `syntax.js` نظيف.
**المزالق:** `executeAdminInvoice` ممكن يتطلّب سياق بيع كامل (زبون/دفع) ⇒ اقرأ الدالّة وجهّز الحالة منها وسجّل بالتقرير لو ما قدرت بدون تعديل كود · اعتراض الطباعة: `page.addInitScript(()=>{window.print=()=>{window.__printed=1}})` · اسم الدالّة حرفيّاً بنصّ الاختبار.
**حجم:** M
- منجز: ✅ ٢٤ ك١ (الجلسة B) `t_pos_admin_writers` ١٧ — وطلع معه: تفاصيل النقل كانت تعرض صفر لمّا البنود ما بتوصل

---

# 🧠 للجلسة (ما بتتفوّض)

- **أداة التسوية — قائمة «يحتاج إصلاح» بدل منتج منتج + تعبئة الأسعار من الفواتير + «التعديل ما بيثبت»** — تعبئة الأسعار من الفواتير = حساب مال، و«ما بيثبت» عَرَض خطأ يلزمه إعادة إنتاج (INV-X05 بيغطّي بس العرض والفلتر).
- **INV-F32 عمود حدّ دائم** — DDL (تغيير مخطّط).
- **INV-F31 «امسح أوّلاً»** — تصميم + مستندات مخزون.
- **مستودع «كراتين فارغة» للأدمن** — `inv_columns`/صلاحيّات/بيانات.
- **شراء EU-2026-0010 وحالة «بأوروبا»** — دراسة حالة مشتريات/مخزون (INV-X08 بيعطي تقرير قراءة فقط).
- **مهامّ البيانات (باركود 700D · فاتورة Q10 · كلفة 250D · الروابط · أرشفة Telesin/T9S2 · كيتات البطاريات · الصور)** — بيانات/أسعار/حذف.
- **«تقرير المنتجات بيضلّ واقف»** — خطأ بـ`pos.html` (خارج هالأدوات) ولازم إعادة إنتاج.
- **POS: الأدمن يشوف «كأنّه المستخدم» + سجلّ حركة لكلّ نقطة (دخول/خروج/مدوّر) + فاتورة نقل درعا للحقيبة بلا أوردر نقل** — مال/صندوق/أمان/مخزون.
- **ADMIN-F04c تحميل تبويبات كسول** — معمارية + مال.
- **ADMIN-F04e فصل صفحات الزبائن** — معمارية/نشر + `gmt-core.js` محمي.
- **ADMIN-F03c تراجع (Undo)** — يحتاج SH-D05 `GMTUndo` أولاً.
- **INV-D06 (b/c/e/f)** — قرارات مالك + قاعدة بيانات.
- **INV-D06d حوار سبب العجز** — بيكتب تصنيف خسارة بالقاعدة.
- **INV-F06b القوائم الخام بملفّات جلسة B (purchase/store/pricereview…)** — ملفّات B؛ INV-X07 بيحرسها كـTODO.
- **مكوّن صورة مصغّرة مشترك `GMTThumb`** — معمارية، بعد دمج الحزم (INV-X02/X03/X05/X06/ADM-X04 فيها نسخ محلّية متشابهة).
- **SH-D04 `GMTModal` · SH-D05 `GMTUndo` · SH-F07 `GMTGuard`** — معمارية/أمان.
- **سلوك حفظ `min_stock` (`||5` بـinventory.html:7148) وعتبة النقص 5** — دلالة بيانات، قرار مالك (INV-X01 بيصلّح القراءة فقط).
- **نوافذ LEGACY المتبقيّة (camfinder · lists · studio · docscan · enrich-queue · road)** — تبديلات `.on` ثابتة/أدوات B وثقيلة.
