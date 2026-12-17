# 📝 دراسة PRT-D03 — الطباعة والملصقات

> الحالة: مراجَعة ✅ — فحص `tools/cc_study_review.py` + مراجعة الجلسة B (B1695)
> البند: 🏷️ باركودات عدّة فواتير مع بعض بلا دمج — اختيار فواتير نقل/تسوية/معلّقة لحلب (مع باقي الفروع) + «قطع إضافية» (منتج موجود + عدد) ⇐ ورقة ملصقات وحدة (قطعة = ملصق) · الفواتير بتضلّ متل ما وصلت للجرد والمطابقة
> المصدر: B1644 · الحجم: م · الحالة بالخطّة: ⏳ أوّل الدفعة الجاية

## ① الطلب حرفياً
«ايضا فرغنا نحن نقطه بيع حمص  فاعمل فيها نقل الى حلب  ايضا اعمل لي اداه لطباعه الباركودات لكل الفواتير التسويه والمعلقه في حلب يعني انا ما اضطر لاطبع كل فاتوره على حدة باركوداتها وانما  او قال لك ادمجهم بتسويه لانه انا راح اعطيك ايضا قطع ما انها موجوده او تسويات منها موجوده ايضا نحطها لحتى يكتمل عندنا ويطبع باركودات كل شيء سوا  فهمتني ؟ مثلا الفاتوره اللي جاي  من عالم الاكسسوار  او هيك يعني  من عندي اداه لتحديد فواتير وطباعه باركوداتها بدلا من دمج الفواتير  وهيك محافظ على الفواتير مثل ما وصلت لحتى اجردها او اطابقها او اطابق الموجود» (seq 1644 · م-B1735 · ٩ ك١)

## ② الموجود اليوم (ملفّ:سطر)
- `printTransferLabels(transferId)` (`inventory.html:16062`): بيفتح نافذة فوراً (قبل أيّ await) ⇐ `sbFetch('GET', '/rest/v1/stock_transfer_items?transfer_id=eq.'+id+'&select=*')` ⇐ بيفلتر `items.filter(i=>i.barcode)` (**اللي بلا باركود بينشالوا بصمت**) ⇐ إذا `GMTLabels` موجود: `GMTLabels.expand(withBc.map(it => ({ name: it.product_name, barcode: it.barcode, qty })))` ثمّ `GMTLabels.sheetHtml(L, { base, title: 'ملصقات — ' + transfer_number })` بالنافذة (:16087-16092)؛ غير هيك ورقة قديمة احتياط (:16094-16150). الزرّ الوحيد: بتفاصيل الفاتورة `inventory.html:4120` (`printTransferLabels(stCurrentDetail?.id)`).
- اختبار: `tests/harness/t_trf_labels_sheet.js` (بيعترض `window.open` بوثيقة وهمية وبيعدّ `"barcode":"TLS001"` بالـHTML).
- الورقة الموحّدة: `gmt-labels.js` — `expand(items)` (:22، ملصق لكلّ قطعة، سقف 9999) · `sheetHtml` (:32) · `openSheet(items, opts)` (:155، بيفتح نافذة متزامنة وبيرجّع `null` إذا انمنعت).
- قائمة فواتير النقل: `allStockTransfers` (تحميل ≈14518) · شريط الأدوات بلوحة النقل `inventory.html:3930-3949` (فيه «📊 سجل الفرع الشامل» · «🧾 تسوية معلّقة» `stOpenSettlements()` · …) · الفلاتر `switchStockTransferSubTab` (:14604) بالحالات `pending` («في الطريق») · `needs_settlement` («تحتاج تسوية») · `received` · `cancelled`. الحقول: `id` · `transfer_number` · `to_branch` · `to_branch_name` · `from_branch_name` · `status` · `received_at` · `title` · `created_at`.
- الفروع: `stBranchCols()` (:14500) ⇐ `{ key, displayName }` · `GMTBranch.isMgmt(keyOrName)` (`gmt-core.js:1559`) بيعرف فرع الإدارة (حلب) بلا كتابة اسم بإيد.
- المنتجات: `var allProducts` (:4182) · `GMTSuggest.filterProducts(q, items)` (مستعمل :5782) · `openProductModal(id)` (:6884) بيفتح ملفّ المنتج.
- السجلّ: `GMTAudit.log({...})` مستعمل بالجرد (:7973 · :8701) · ترجمة رموز العمليات بـ`gmt-oplog.js:59` (`transfer_cancel: …`).
- ما في أداة لعدّة فواتير مع بعض؛ «🧹 تفريغ نقطة بيع» بيعمل **فاتورة وحدة** (مش طباعة).

## ③ الفجوة
1. طباعة باركودات عدّة فواتير بورقة وحدة **بلا دمج** الفواتير.
2. «قطع إضافية» (منتج موجود + عدد) للبضاعة اللي إجت بلا فاتورة («عالم الإكسسوار») ⇐ طباعة بس، ما بتنكتب بأيّ فاتورة.
3. البنود بلا باركود بتنشال بصمت ⇐ لازم تحذير + زرّ يفتح المنتج (P10: ما في شي بيختفي بصمت).
4. أثر بالسجلّ: مين طبع شو (بلا أيّ تعديل كمّيات).

## ④ حالات المستعمل والحالات الطرفية
- المالك/أدمن حلب، لابتوب 1366 غالباً + موبايل 390 (النافذة عمود واحد، بلا تمرير أفقي).
- ولا فاتورة محدّدة وفي قطع إضافية بس ⇐ مسموح (طباعة الإضافي لحاله).
- ولا شي محدّد ⇐ زرّ الطباعة معطّل مع سبب «حدّد فاتورة أو ضيف قطعة».
- نفس الباركود بأكتر من فاتورة ⇐ سطر واحد بالمعاينة (العدد مجموع + «من: TRF-…، TRF-…»).
- بند بلا باركود ⇐ تحذير أصفر بالمعاينة + «فتح المنتج» (إذا عنده `product_id`)؛ ما بينطبع.
- فاتورة كبيرة (٥٠٠+ قطعة) ⇐ `expand` سقفه 9999 للبند؛ الورقة بتطلع أوراق كتير — طبيعي.
- فواتير «ملغاة» ⇐ ما بتنعرض.
- منع النوافذ المنبثقة ⇐ `openSheet` بيرجّع `null` ⇐ رسالة «اسمح بالنوافذ المنبثقة».
- جهازين بنفس الوقت ⇐ قراءة بس، ما في تضارب.
- بيانات قديمة: بنود فواتير قديمة فيها `barcode` قديم (لقطة وقت الفاتورة) ⇐ نفس سلوك `printTransferLabels` اليوم (بيطبع لقطة الفاتورة) — مكتوب بـ⑨.

## ⑤ خريطة الأثر
- قراءة فقط: `branch_stock_transfers` (من `allStockTransfers` بالذاكرة) · `stock_transfer_items` (GET) · `allProducts`.
- كتابة وحيدة: `gmt_audit` عبر `GMTAudit.log` (سطر لكلّ طباعة).
- `printTransferLabels` بيصير يستعمل نفس دالّة الجمع (مصدر واحد) ⇐ `t_trf_labels_sheet.js` لازم يضلّ أخضر.
- `gmt-oplog.js` خريطة الترجمة: رمز جديد `labels_print`.
- الأزرار: زرّ جديد بشريط النقل (لقطة `btn_snapshot.json` بتتحدّث بالجلسة).
- ما في أيّ PATCH/POST على `products` أو `stock_*` أو `branch_stock_transfers`.

## ⑥ الخطّة بمراحل
1. `PRT-D03a` — دالّة الجمع المشتركة `stLabelItemsFor(ids)` و`printTransferLabels` يستعملها (+ تحذير بلا باركود).
2. `PRT-D03b` — نافذة «🏷️ باركودات عدّة فواتير»: الفلاتر + اختيار الفواتير.
3. `PRT-D03c` — «+ قطع إضافية» + المعاينة الموحّدة + الطباعة + السجلّ.
4. `PRT-D03d` — اختبار `t_multi_labels.js`.

## ⑦ مواصفات المراحل (صيغة الحزمة)

### PRT-D03a
- العنوان: إعادة ترتيب — دالّة وحدة بتجمع بنود الملصقات لفاتورة أو أكتر (`stLabelItemsFor`) + تحذير البنود بلا باركود
- كلام المالك: «اداه لتحديد فواتير وطباعه باركوداتها بدلا من دمج الفواتير» (seq 1644 · م-B1735)
- الملفّات: inventory.html
- للقراءة: gmt-labels.js · tests/harness/t_trf_labels_sheet.js
- الوضع الحالي: `printTransferLabels(transferId)` (≈16062-16150) بيجيب البنود بنفسه (`sbFetch('GET', `/rest/v1/stock_transfer_items?transfer_id=eq.${transferId}&select=*`)` ⇐ `res?.data` أو المصفوفة)، وبيشيل اللي بلا باركود بصمت (`const withBc = items.filter(i=>i.barcode);`).
- للجلسة: لا
- الحجم: ص
- الخطوات:
  1. فوق `async function printTransferLabels` زيد:
     ```
     /* (PRT-D03 · المالك seq B1644) بنود الملصقات لفاتورة نقل أو أكتر — مصدر واحد لـprintTransferLabels ولنافذة «باركودات عدّة فواتير». قراءة فقط. */
     async function stLabelItemsFor(ids){
       ids = (ids || []).map(String).filter(Boolean);
       if (!ids.length) return { items: [], noBc: [] };
       let rows = [];
       try{
         const res = await sbFetch('GET', `/rest/v1/stock_transfer_items?transfer_id=in.(${ids.map(encodeURIComponent).join(',')})&select=*`);
         rows = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
       }catch(e){ rows = []; }
       const num = id => { const t = allStockTransfers.find(x => String(x.id) === String(id)); return (t && t.transfer_number) || ('#' + id); };
       const items = [], noBc = [];
       rows.forEach(it => {
         const q = Math.max(1, parseInt(it.qty, 10) || 1);
         const row = { transfer_id: it.transfer_id, from: num(it.transfer_id), product_id: it.product_id || null, name: it.product_name || '', barcode: String(it.barcode || '').trim(), qty: q };
         (row.barcode ? items : noBc).push(row);
       });
       return { items, noBc };
     }
     window.stLabelItemsFor = stLabelItemsFor;
     ```
  2. جوّا `printTransferLabels`: بدّل كتلة الجلب (`let items=[]; try{ const res = await sbFetch(…); items = …; }catch(e){}`) والسطر `const withBc = items.filter(i=>i.barcode);` بـ:
     `const _got = await stLabelItemsFor([transferId]);   /* (PRT-D03) */`
     `const withBc = _got.items.map(r => ({ product_name: r.name, barcode: r.barcode, qty: r.qty }));`
     (الباقي بيضلّ يقرا `withBc` بنفس الحقول `product_name` · `barcode` · `qty` ⇐ ما بيتغيّر شي تحت.) خلّي `showLoading`/`hideLoading` حوالين النداء متل ما كانوا.
  3. بعد `const withBc = …` زيد: `if (_got.noBc.length) showToast('⚠️ ' + _got.noBc.length + ' بند بلا باركود ما انطبع: ' + _got.noBc.slice(0, 3).map(r => r.name).join('، ') + (_got.noBc.length > 3 ? '…' : ''), 'warning');`
- ممنوع:
  - تغيير ترتيب فتح النافذة (لازم أوّل شي قبل أيّ `await`).
  - تغيير الورقة الاحتياطية القديمة أو `GMTLabels`.
  - أيّ كتابة للقاعدة.
- القبول:
  - `t_trf_labels_sheet.js` بينجح (٣ ملصقات + خيار ٨ بالصف).
  - فاتورة فيها بند بلا باركود ⇐ تنبيه أصفر باسمه، والباقي بينطبع.
  - `syntax.js` نظيف.
- المزالق:
  - `transfer_id` ممكن يكون رقم أو uuid ⇐ `in.(…)` بلا تنصيص بيشتغل للاتنين بـPostgREST.
  - `allStockTransfers` بيتبدّل مؤقّتاً بـ`renderStockTransferListFiltered` (:14617-14620) ⇐ `num()` بتنادى وقت الجمع (بعد ما يرجع) — مقبول؛ وإذا ما لقيت ⇐ `#id`.
- منجز: ✅ مدموج (تسليم GMT-PKG-0017 — stLabelItemsFor) — تحقّق B 17/12 · t_multi_labels (13) ALL PASS

### PRT-D03b
- العنوان: بناء صغير — نافذة «🏷️ باركودات عدّة فواتير»: وجهة + حالة + بحث + اختيار فواتير بعدد قطعها
- كلام المالك: «اعمل لي اداه لطباعه الباركودات لكل الفواتير التسويه والمعلقه في حلب يعني انا ما اضطر لاطبع كل فاتوره على حدة» (seq 1644 · م-B1735)
- الملفّات: inventory.html
- للقراءة: gmt-balance.js · gmt-back.js · gmt-core.js · docs/دستور_الأداة_الجديدة.md
- الوضع الحالي: (يتنفّذ بعد PRT-D03a — بيستعمل `stLabelItemsFor`) شريط أدوات لوحة النقل `inventory.html` ≈3930-3949 (فيه `<button class="btn btn-ghost btn-sm" onclick="stOpenSettlements()" …>🧾 تسوية معلّقة …</button>`). `allStockTransfers` بالذاكرة. `stBranchCols()` (:14500). `GMTBranch.isMgmt` (gmt-core). نمط نافذة بـ`data-gmt-modal` + `root._gmtClose` بـ`gmt-balance.js:59-61`. `escHtml` موجودة بالجرد.
- للجلسة: لا
- الحجم: و
- الخطوات:
  1. بعد زرّ «🧾 تسوية معلّقة» زيد:
     `<!-- (PRT-D03 · seq B1644) -->`
     `<button class="btn btn-ghost btn-sm" id="st-mlabels-btn" onclick="stOpenMultiLabels()" title="اختار كذا فاتورة نقل/تسوية واطبع باركوداتها بورقة وحدة — الفواتير ما بتنمدج">🏷️ باركودات عدّة فواتير</button>`
  2. بسكربت الجرد (جنب `stLabelItemsFor`) زيد حالة: `const stML = { ids: new Set(), extra: [], counts: {}, dest: '', st: 'open', q: '' };` و`window.stML = stML;`.
  3. `function stOpenMultiLabels()`: إذا `#st-mlabels` موجود ⇐ لا تعيد. اعمل `div#st-mlabels` بـ`role="dialog"` · `aria-modal="true"` · `data-gmt-modal=""` · `root._gmtClose = stCloseMultiLabels`؛ ستايل: `position:fixed;inset:0;z-index:99990;background:var(--surface,#fff);display:flex;flex-direction:column;overflow:hidden`. المحتوى (عربي حرفياً):
     - رأس: زرّ `→ رجوع` (`onclick="stCloseMultiLabels()"`) + عنوان «🏷️ باركودات عدّة فواتير» + سطر صغير رمادي «بتختار الفواتير وبتنطبع باركوداتها بورقة وحدة — الفواتير ما بتتغيّر ولا بتنمدج».
     - شريط فلاتر (`display:flex;flex-wrap:wrap;gap:8px`): `<select id="st-ml-dest">` (أوّل خيار «كلّ الفروع» بقيمة '' ثمّ `stBranchCols()` بـ`value=c.key` ونصّ `c.displayName`؛ الافتراضي = أوّل `c` فيه `GMTBranch.isMgmt(c.key) || GMTBranch.isMgmt(c.displayName)`، وإذا ما في ⇐ '') · أزرار حالة (`data-st`): «الكلّ المفتوح» (`open` = `pending` + `needs_settlement`) · «🟡 في الطريق» (`pending`) · «🧾 تحتاج تسوية» (`needs_settlement`) · «✅ مستلمة اليوم» (`received` و`new Date(t.received_at) >= GMTClock.dayStart()`) · `<input id="st-ml-q" type="search" placeholder="رقم الفاتورة أو العنوان…">`.
     - أزرار: «تحديد كلّ الظاهر» · «مسح التحديد».
     - `<div id="st-ml-list">` (قائمة) · `<div id="st-ml-extra">` (فاضي هلّق — PRT-D03c) · `<div id="st-ml-preview">` (فاضي — c) · شريط سفلي ثابت فيه `<span id="st-ml-sum">` و`<button class="btn btn-primary" id="st-ml-print" disabled>🖨️ طباعة</button>` (زرّ الطباعة بيتوصل بـc).
  4. `stMlRender()`: القائمة = `allStockTransfers` بلا `cancelled`، مفلترة بالوجهة (`t.to_branch === stML.dest` لمّا مو فاضي) والحالة والبحث (`transfer_number` أو `title` يحتوي النصّ)، **الأحدث فوق** (`created_at` تنازلي)، أوّل 80. كلّ سطر: `<label>` فيه `<input type="checkbox" data-ml-id="${escHtml(t.id)}">` + `<b>${escHtml(t.transfer_number)}</b>` + `${escHtml(t.from_branch_name||'')} ← ${escHtml(t.to_branch_name||'')}` + حالة بكلمة («في الطريق» · «تحتاج تسوية» · «مستلمة») + `${escHtml(t.title||'')}` + عدد القطع `stML.counts[t.id]` («… قطعة» أو «…» لسّا عم يحسب). قائمة فاضية ⇐ «ما في فواتير بهالفلتر».
  5. `stMlCounts(list)`: جيب الأعداد مرّة وحدة للظاهر اللي ما إلهم عدد: `sbFetch('GET', '/rest/v1/stock_transfer_items?transfer_id=in.(' + ids + ')&select=transfer_id,qty')` ⇐ اجمع `qty` لكلّ `transfer_id` بـ`stML.counts` ⇐ `stMlRender()`.
  6. تغيير مربّع ⇐ `stML.ids.add/delete` ⇐ `#st-ml-sum` = «محدّد: N فاتورة» · زرّ الطباعة معطّل إذا ما في شي محدّد (c بيكمّل الشرط).
  7. `stCloseMultiLabels()`: بيشيل `#st-mlabels` (الحالة `stML` بتضلّ لمّا ترجع تفتح بنفس الجلسة).
  8. موبايل: كلّ سطر بالقائمة `display:flex;flex-wrap:wrap;gap:6px;min-width:0` · `<select>` و`<input>` بـ`max-width:100%` ⇐ بلا تمرير أفقي.
  9. صدّر: `window.stOpenMultiLabels = stOpenMultiLabels; window.stCloseMultiLabels = stCloseMultiLabels; window.stMlRender = stMlRender;`.
- ممنوع:
  - كتابة أيّ شي على `branch_stock_transfers` أو `stock_transfer_items` أو `products`.
  - كتابة اسم فرع بإيدك (حلب/hlb) — الافتراضي من `GMTBranch.isMgmt`.
  - `alert()`/`confirm()` · نافذة بلا `data-gmt-modal`.
  - تعديل `allStockTransfers` (قراءة بس).
- القبول:
  - لوحة النقل ⇐ «🏷️ باركودات عدّة فواتير» ⇐ النافذة بالوجهة حلب افتراضياً و«الكلّ المفتوح»؛ الفواتير الأحدث فوق مع عدد قطع كلّ وحدة.
  - زرّ رجوع الهاتف بيسكّر النافذة (مش الصفحة).
  - 390px ⇐ `document.documentElement.scrollWidth <= 390` والنافذة مفتوحة.
  - `t_tool_charter.js` · `syntax.js` بينجحوا.
- المزالق:
  - بالجرد `z-index` نوافذ تانية لحدّ 99996 (`#st-pick-ov`) ⇐ 99990 كافي فوق اللوحة.
  - `allStockTransfers` ممكن يكون فاضي لسّا (التحميل غير متزامن) ⇐ اعرض «جاري التحميل…» وإذا فاضي بعدها «ما في فواتير بهالفلتر».
  - `GMTClock.dayStart()` بتوقيت دمشق ⇐ لا تستعمل `new Date().toISOString().slice(0,10)`.
- منجز: ✅ مدموج (تسليم GMT-PKG-0017 — نافذة عدّة فواتير stOpenMultiLabels) — تحقّق B 17/12 · t_multi_labels (13) ALL PASS

### PRT-D03c
- العنوان: بناء صغير — «+ قطع إضافية» + معاينة موحّدة (نفس الباركود سطر واحد) + تحذير «بلا باركود» + الطباعة بورقة وحدة + سطر بالسجلّ
- كلام المالك: «انا راح اعطيك ايضا قطع ما انها موجوده … نحطها لحتى يكتمل عندنا ويطبع باركودات كل شيء سوا … مثلا الفاتوره اللي جاي من عالم الاكسسوار» (seq 1644 · م-B1735)
- الملفّات: inventory.html · gmt-oplog.js
- للقراءة: gmt-labels.js · gmt-suggest.js
- الوضع الحالي: (يتنفّذ بعد PRT-D03b) `stML = { ids, extra, counts, … }` و`#st-ml-extra` · `#st-ml-preview` · `#st-ml-sum` · `#st-ml-print` بالنافذة. `allProducts` (:4182) · `GMTSuggest.filterProducts(q, items)` · `openProductModal(id)` (:6884) · `GMTLabels.openSheet(items, { title })` (`gmt-labels.js:155`: `null` = انمنعت النافذة · `false` = فاضي). خريطة ترجمة العمليات بـ`gmt-oplog.js:59` (سطر `subscribe: 'اشتراك بالإشعارات', … transfer_cancel: …`).
- للجلسة: لا
- الحجم: و
- الخطوات:
  1. `#st-ml-extra`: عنوان «➕ قطع إضافية (بلا فاتورة — بتنطبع بس، ما بتنكتب بأيّ فاتورة)» + `<input id="st-ml-pq" type="search" placeholder="اسم المنتج أو الباركود…">` ⇐ نتائج (أوّل 8 من `GMTSuggest.filterProducts(q, allProducts)` أو فلتر الاسم/الباركود إذا ما في) كلّ وحدة زرّ «+ ${escHtml(p.name)}» ⇐ `stMlAddExtra(p.id, 1)`. تحت: قائمة `stML.extra` (`{ product_id, name, barcode, qty }`) كلّ سطر: الاسم · الباركود (أو «بلا باركود») · `<input type="number" min="1" data-ml-xq>` للعدد · زرّ «✕» بيشيله. نفس المنتج مرّتين ⇐ بيزيد العدد بدل سطر جديد.
  2. `async function stMlPreview()`: `const got = await stLabelItemsFor([...stML.ids]);` ⇐ ضيف `stML.extra` (من: «قطع إضافية»؛ اللي بلا باركود ⇐ `noBc`) ⇐ جمّع حسب `barcode`: `{ name, barcode, qty: مجموع, from: Set أرقام الفواتير/«قطع إضافية» }` ⇐ `total` = مجموع `qty` ⇐ ارسم `#st-ml-preview`: جدول «المنتج · الباركود · من · العدد» + سطر مجموع «المجموع: N ملصق من M فاتورة + K قطعة إضافية»؛ إذا `noBc.length` ⇐ صندوق أصفر «⚠️ بنود بلا باركود — ما رح تنطبع:» وكلّ واحد اسمه + «من» + زرّ «فتح المنتج» (`onclick="openProductModal('${escHtml(id)}')"`) لمّا في `product_id`، وبلاه نصّ «(ما إله منتج مربوط)». خزّن النتيجة بـ`stML.last = { rows, noBc, total }` وارجعها.
  3. نادِ `stMlPreview()` بعد كلّ تغيير تحديد/إضافة/عدد (مع إلغاء النداء القديم: رقم طلب متزايد، والنتيجة الأقدم بتنهمل).
  4. `#st-ml-sum` = «محدّد: N فاتورة · K قطعة إضافية · المجموع T ملصق» · زرّ الطباعة `🖨️ طباعة T ملصق` معطّل إذا `T === 0` (مع `title="حدّد فاتورة أو ضيف قطعة"`).
  5. `function stMlPrint()` (متزامنة — مربوطة بـ`#st-ml-print`): `const L = (stML.last && stML.last.rows) || []; if (!L.length) return;` ⇐ `const r = GMTLabels.openSheet(L.map(x => ({ name: x.name, barcode: x.barcode, qty: x.qty })), { title: 'ملصقات — ' + nums.join('، ') + (extraN ? ' + قطع إضافية' : '') });` ⇐ `r === null` ⇐ `showToast('اسمح بالنوافذ المنبثقة للطباعة','warning')` و`return` ⇐ غير هيك سجّل:
     `try { window.GMTAudit && GMTAudit.log({ action: 'labels_print', entity: 'branch_stock_transfers', entityId: [...stML.ids].join(','), entityName: nums.join('، '), reason: 'طُبعت باركودات الفواتير ' + (nums.join('، ') || '—') + (extraN ? ' + ' + extraN + ' قطعة إضافية' : '') + ' — ' + total + ' ملصق' }); } catch (_) {}` ثمّ `showToast('🖨️ انفتحت ورقة ' + total + ' ملصق', 'success')`.
  6. `gmt-oplog.js:59` بخريطة الترجمة زيد `labels_print: 'طباعة باركودات فواتير', ` جنب `transfer_cancel` (نفس الصيغة).
  7. صدّر: `window.stMlAddExtra = stMlAddExtra; window.stMlPreview = stMlPreview; window.stMlPrint = stMlPrint;`.
- ممنوع:
  - كتابة القطع الإضافية بأيّ فاتورة أو جدول (طباعة بس).
  - أيّ PATCH/POST غير `GMTAudit.log`.
  - `await` قبل `GMTLabels.openSheet` بـ`stMlPrint` (المتصفّح بيمنع النافذة).
  - إنشاء منتج جديد من هالنافذة («منتج موجود» بس — البند).
- القبول:
  - ٣ فواتير (منتج مشترك بين تنتين) + قطعتين إضافيّتين ⇐ المعاينة: سطر واحد للمنتج المشترك بالعدد المجموع و«من» فيها الرقمين؛ المجموع = مجموع كلّ القطع.
  - ورقة الطباعة فيها نفس العدد (ملصق لكلّ قطعة) بمقاسات الورقة الموحّدة (فيها «٨ بالصف»).
  - بند بلا باركود ⇐ بالصندوق الأصفر مع «فتح المنتج» بيفتح ملفّه.
  - سجل العمليات بيبيّن «طباعة باركودات فواتير» بالعربي.
  - الفواتير بعد الطباعة نفس حالتها وكمّياتها.
- المزالق:
  - `GMTLabels.openSheet` بيفتح النافذة بنفسه ⇐ لازم يكون أوّل شي بالـclick (البيانات جاهزة من المعاينة).
  - `escHtml` إجباري لأسماء المنتجات والعناوين.
  - `in.(…)` بطول كبير ⇐ لو المحدّد > 100 فاتورة قسّم الطلب لدفعات 50 (نادراً).
- منجز: ✅ مدموج (تسليم GMT-PKG-0017 — قطع إضافية + معاينة موحّدة) — تحقّق B 17/12 · t_multi_labels (13) ALL PASS

### PRT-D03d
- العنوان: بناء صغير — اختبار `t_multi_labels.js` (العدد · الدمج بالمعاينة · بلا باركود · ولا كتابة كمّيات)
- كلام المالك: «وهيك محافظ على الفواتير مثل ما وصلت لحتى اجردها او اطابقها» (seq 1644 · م-B1735)
- الملفّات: tests/harness/t_multi_labels.js
- للقراءة: tests/harness/t_trf_labels_sheet.js · tests/harness/h.js
- الوضع الحالي: (يتنفّذ بعد PRT-D03c) `t_trf_labels_sheet.js` بيزرع منتج + فاتورة (`branch_stock_transfers` بـ`to_branch: 'haleb'`) + بند، وبيفتح `inventory.html?trf=…` بـ`H.ADMIN_INIT` (1366)، وبيعترض `window.open` بوثيقة وهمية `{ document: { open, write, close }, close }`.
- للجلسة: لا
- الحجم: ص
- الخطوات:
  1. ازرع: منتجات P1 (`MLB001`) · P2 (بلا باركود) · P3 (`MLB003`) · P4 (`MLB004`) · فواتير لـ`haleb`: T1 `pending` (P1×2) · T2 `needs_settlement` (P1×1 + P2×1) · T3 `received` مع `received_at` = الآن (P3×3) · T4 لفرع تاني `pending` (P3×5) · T5 `cancelled` لـ`haleb`.
  2. افتح `inventory.html` (لابتوب 1366)، استنّى `allStockTransfers.length >= 4`، نادِ `stOpenMultiLabels()`.
  3. `ok`: النافذة `#st-mlabels[data-gmt-modal]` موجودة · T5 مش بالقائمة · بالوجهة الافتراضية T4 مش بالقائمة.
  4. حدّد T1 · T2 · T3 (بالضغط على `[data-ml-id]`) + `stMlAddExtra(P4.id, 2)` ⇐ `const r = await stMlPreview()` ⇐ `ok(r.total === 8)` · سطر `MLB001` عدده 3 و«من» فيه رقمين · `ok(r.noBc.length === 1)`.
  5. راقب الشبكة من أوّل الاختبار: أيّ طلب `PATCH`/`POST`/`DELETE` لـ`/rest/v1/(products|stock_transfer_items|branch_stock_transfers)` ⇐ فشل.
  6. اعترض `window.open` بالوثيقة الوهمية ⇐ `stMlPrint()` ⇐ `ok((html.match(/"barcode"\s*:\s*"MLB0/g) || []).length === 8)`.
  7. `ok`: طلب `POST` واحد لـ`gmt_audit` فيه `labels_print`.
  8. موبايل: افتح من جديد بـ`w: 390, mobile: true` ⇐ `stOpenMultiLabels()` ⇐ `ok(document.documentElement.scrollWidth <= 390)`.
- ممنوع: تعديل ملفّات غير الاختبار.
- القبول: بخوادم الاختبار `node t_multi_labels.js` ⇐ ALL PASS · `t_trf_labels_sheet.js` لسّا أخضر.
- المزالق:
  - القاعدة الوهمية `tests/harness/mock.py` بتدعم `in.(…)` (≈62) — إذا طلع فرق ⇐ اكتبه بالتقرير ولا تغيّر كود الإنتاج لتلفّ عليه.
  - `GMTAudit.log` ممكن يكتب عبر طابور غير متزامن ⇐ استنّى ~800ms قبل فحص الخطوة ٧.
- منجز: ✅ مدموج (تسليم GMT-PKG-0017 — t_multi_labels 13) — تحقّق B 17/12 · t_multi_labels (13) ALL PASS

## ⑧ أسئلة للمالك
ما في (الخطّة ماشية بكلامه الحرفي: فواتير «التسوية والمعلّقة» + قطع إضافية من منتجات موجودة؛ «مستلمة اليوم» زيادة مفيدة بنفس الفلتر).

## ⑨ المخاطر
- مخزون: صفر كتابة — الاختبار بيحرس (الخطوة ٥ بـD03d).
- مال: ما في (ولا سعر بالملصق).
- قاعدة: قراءة + `gmt_audit` بس. رمز `labels_print` جديد ⇐ الجلسة تتأكّد ما في قيد على عمود `action` (نمط P28) قبل النشر.
- بيانات قديمة: الباركود من لقطة البند بالفاتورة (`stock_transfer_items.barcode`) — إذا المنتج تغيّر باركوده بعدين، بينطبع القديم (نفس سلوك `printTransferLabels` اليوم) ⇐ ملاحظة للجلسة: ممكن لاحقاً نفضّل `allProducts[product_id].barcode` الحالي.
- صلاحيات: الزرّ بلوحة النقل (أدمن) — ما في فتح جديد لأيّ بيانات.
