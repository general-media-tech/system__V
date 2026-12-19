# 📝 دراسة PUR-D14 — المشتريات

> الحالة: مراجَعة ✅ — فحص `tools/cc_study_review.py` + مراجعة الجلسة B (B1695)
> البند: 🔝 (B1650: «Dhl dpd هدول قصدي» ⇐ أوّل دفعة PUR الجاية) M4 — تحميل أوروبا عبر DPD (B1547–B1552): بعد ختم الفاتورة ⇐ مرحلة «سلّمناها لـDPD» بإيصال (مسح · قصّ · كلّ ميزات ماسح الأوردرات) مرفق بالفاتورة + تتبّع DPD.de ببوت الأوردرات (مثل Hermes/DHL) ⇐ تاني يوم «تحم…
> المصدر: B1547 · B1548–B1552 · الحجم: ك · الحالة بالخطّة: ⏳

## ① الطلب حرفياً

- **م-B1638 · seq 1547 (٨ ك١ 16:42):** «ايضا راح اعمل خطه للتطوير / راح تشمل انا انتهت الفاتورتي انتهت التجميع / وانختمت في المستودع / ثم برسلها الى التحميل / ارسلها عبر شركه دي بي دي / لازم انا ارفع لك الايصال انت تستفيد من بوت الاوردرات كيف يقرا لي شغلات مستفيد من موقع دي بي دي المانيا مثل موقع هرميز وموقع دي ها ال / وتتبع لي اياها مجرد ما وصلت بيصير عندي انا / ثاني يوم تم التحميل يعني انا كنت اوصل لمستوى للباخره وبتتحمل / راح اعطيك بعض الايصالات القديمه لحتى نعرف ندرس هذا الموضوع بحيث انا لما اختم فاتوره انتهى التجميع / راح تروح لمرحله التحميل طبعا في الصين ما في هذا الشيء لانه / المورد يشحن للمستودع وهو بتاكد من التحميل»
- **م-B1639 · seq 1548:** «ولكن نفس المراحل»
- **م-B1640 · seq 1549 (صورة):** «يعني لازم انت ايضا تحتفظ في ايصال الشحن / هذا ما بيختفي بيضل مع الفاتوره تعمل له مسح وقص وكل مزايا الاوردرات وكام سكنر»
- **م-B1641 · seq 1550:** «واذا بدك معلومات مثلا شراء تكت شحن فبعطيك اياه اذا هذا الايصال ما كافي / بكتب لك انا معلومات شخص المرسل والمستلم كمان ما في مشكله او بعطيك اياهم انا وهو بيسحبهم سكنر وبينسخهم»
- **م-B1642 · seq 1551:** ١١ صورة إيصالات (بالتخزين الخاصّ `owner-archive` — `media/new/mB1642_2026-12-08_01..11.jpg`) بلا نصّ.
- **م-B1643 · seq 1552:** ملفّ PDF إيصال (`showpdf.aspx.pdf`) + «استفيد من كل الخبرة يلي تعلمتها من الاوردرات ومسح الايصالات والمحاولات والطرق يلي. طورناها لوصلنا لهون / وفورا طبقها»
- **م-B1739 · seq 1648:** «… ايضا لازم نضبط معالجه الدهاء ال وال دي بي دي»
- **م-B1741 · seq 1650:** «الصور والملفات خزنها على مستودع لا تخزنها في قاعده البيانات … Dhl  dpd هدول قصدي»
- **م-B1784 · seq 1693:** «… وفي الاولويات هو موضوع المشتريات دي بي دي اتش ال والشركات الاخرى»

## ② الموجود اليوم (ملفّ:سطر)

- **مراحل تجميع أوروبا موجودة ونفس الصين (طلب «نفس المراحل» ✅):** `gmt-pcenter.js:23` القالب `eu_consol` = «قيد التجميع ⇐ اكتملت — جاهزة للشحن ⇐ سلّمناها للشاحن ⇐ تحمّلت ⇐ انشحنت ⇐ وصلت سوريا ⇐ بالتخليص ⇐ بمستودعنا» · `gmt-pcenter.js:28-31` `SHIP_LBL.eu_consol.warehouse = 'سلّمناها للشاحن'` · `stageOf()` `gmt-pcenter.js:60` بيحسب «اكتملت» من قطع `gmt_eu_parcels` (`:73-83`).
- **الشحنة نفسها:** `gmt-poship.js` جدول `gmt_po_shipments` · `FLOW` `:18` (`booked → warehouse → loaded → transit → syria → customs → arrived`) · `routeOf()` `:96` بيعرف `eu_consol` من `inv_type='germany'` · `lbl()` `:97` · `card()` `:106` (زرّ ⏭️ للمرحلة الجاية + «⋯ مرحلة تانية») · `save()` `:73` · `stage_dates` jsonb (`tools/sql/a1336_poship_stages.sql:6`). ما في أيّ عمود لرقم تتبّع **طرد التسليم** (DPD) غير `tracking`/`carrier` العامّين (`tools/sql/B0559_po_shipments.sql:8`) اللي بيستعملهم الشاحن لرقم الرحلة (`parseNotice` `gmt-poship.js:24`).
- **بوت التتبّع الأوروبي موجود — بس لـ`gmt_eu_parcels` (الجاي إلنا من البيّاعين):** الدالّة `tools/eu/gmt-eu-track/index.ts` (pkge · DHL الرسمي · 17TRACK) — `viaPkge()` `:94` بيتعرّف على Hermes برقم شركتها، والباقي (منهم DPD) «كشف تلقائي» `cid=-1` (`:108-117`) · الكنس `gmt_eu_sweep` آخر نسخة `tools/sql/b1541_eu_fixes.sql:15` بيقرا **بس** `gmt_eu_parcels` (`:27-36`) وبيكتب `auto_code/auto_status/auto_event/auto_hist`.
- **DPD بالواجهة:** `gmt-euparcels.js:15` `CARRIERS.dpd` · `:27` رابط `tracking.dpd.de` · `trackUrl()` `:30`. **بس `carrierOf()` `:17-24` ما بيعرف DPD أبداً:** أيّ رقم ١٤ خانة ⇐ `hermes` (`:20`)، ورقم DPD الألماني ١٤ خانة كمان ⇐ طرد DPD بينحسب Hermes بالغلط (وبيروح لـpkge على شركة Hermes `index.ts:107-115`). `fillFromPaste()` `:565` بيستعمل `carrierOf(r.tracking)` بلا ما يشوف كلمة «DPD» بالرسالة.
- **ماسح الأوردرات:** `gmt-docscan.js` (`GMTDocScan.open(file, {title, onRetake, keepIn…})` — قصّ · زوايا · أبيض/أسود · الأصل محفوظ) مستعمل بـ`orders.html:4448` `shipScanFile()` · قارئ الأرقام `gmt-receipt.js` (`readTracking()` `:534` باركود ⇐ BarcodeDetector ⇐ OCR · `extractNumber()` `:86` بياخد **أقصر** سلسلة ٥–١٤ رقم). **مو محمّلين بـ`purchase.html`** (السكربتات `:190-251` ما فيها `gmt-docscan`/`gmt-receipt`) · `GMTLazyLib` (`gmt-lazylib.js:49-54`) بيعرف `xlsx/exceljs/pdfjs/html2canvas` بس.
- **أرشيف المستندات:** `gmt-podocs.js` — `upload(file, {invoice_id, shipment_id, kind})` `:55` (دلو خاصّ `po-docs` · مكان رفع **معروف** بقائمة P37 `tests/harness/t_owner_patterns.js:173`) · `KIND` `:16` (ما فيه «إيصال شحن»؛ `bl` = «🚢 بوليصة الشحن» · `receipt` = «💸 إيصال دفع») · قيد القاعدة `tools/sql/B0560_po_docs.sql:13` · `list()` `:50` بالفاتورة **أو** بالشحنة.
- **بطاقة فاتورة الاستيراد** `purchase.html` `makeImportCard` (≈`:1629`) بتعرض `purStageHTML()` `:1601` (الشريط من `GMTPCenter.stageOf`) بلا ولا زرّ تسليم.

## ③ الفجوة

1. ما في فعل «📤 سلّمناها لـDPD» بعد «اكتملت»: اليوم المرحلة `warehouse` بتنحطّ بزرّ ⏭️ بلا إيصال ولا رقم.
2. ما في مكان لرقم طرد التسليم وشركته وحالته الحيّة على الشحنة.
3. البوت ما بيتتبّع طرود التسليم (الكنس بيقرا `gmt_eu_parcels` بس).
4. الإيصال (صورة أو PDF) ما بينمسح ولا بينحفظ مع الفاتورة.
5. «تاني يوم تحمّلت» ما في شي بيعملها.
6. DPD ≠ Hermes: الرقم ١٤ خانة بينتسب لـHermes بالغلط (طرود البيّاعين كمان) — هاد «معالجة DHL وDPD» (B1648/B1650).
7. الصين ما لازم تتأثّر (B1547 «في الصين ما في هذا الشيء»).

## ④ حالات المستعمل والحالات الطرفية

- **مين:** المالك/الأدمن بالمشتريات — غالباً **موبايل** (بيصوّر الإيصال بمكتب DPD) · واللابتوب للمراجعة.
- **الإيصال:** صورة ورقة (مائلة/ظلّ) ⇐ الماسح · **أو PDF** (متل م-B1643) ⇐ ما بينفتح بالماسح (`bad-image` `orders.html:≈4497`) ⇐ لازم مسار PDF لحاله (نصّ PDF بـ`pdfjs`).
- **الرقم ما انقرا** ⇐ خانة يدوية دايماً · OCR = اقتراح بس، ما بيتعبّى لحاله (`gmt-receipt.js` رأس الملفّ).
- **فاتورة بلا شحنة** ⇐ التسليم بينشئ شحنة جديدة مربوطة فيها · **شحنة فيها ٢+ فواتير** ⇐ الإيصال بيبان على كلّ فاتورة · **فاتورة مقسومة على شحنتين** ⇐ كلّ شحنة تسليمها لحاله.
- **طردين DPD لنفس الشحنة** (كرتونتين) ⇐ لازم أكتر من رقم (مصفوفة) — «تحمّلت» بس لمّا **كلّهم** انسلّموا.
- **سلّم بالغلط/رقم غلط** ⇐ تعديل الرقم أو إلغاء التسليم بسبب (بلا حذف — P2) ويرجع لـ«اكتملت».
- **DHL أو غيرها بدل DPD** (B1693 «والشركات الاخرى») ⇐ الشركة قائمة اختيار، DPD افتراضي.
- **جهازين بنفس الوقت** ⇐ `save()` بيعمل PATCH للشحنة — آخر كتابة بتغلب؛ لازم نقرا الشحنة من جديد قبل الكتابة.
- **أوفلاين/فشل الرفع** ⇐ ما بينحفظ تسليم بلا ما ينجح رفع الإيصال؟ لأ — التسليم بينحفظ والإيصال بيضلّ «ناقص» مع زرّ «ارفع الإيصال» (ما منضيّع الرقم).
- **البيانات القديمة:** شحنات أوروبا القديمة `warehouse` بلا تسليم ⇐ بتضلّ متل ما هي (ما في ترحيل) وبيبان «بلا إيصال تسليم».
- **حصّة pkge** (٥٠ طرد/شهر مجاناً — رأس `index.ts:4`) ⇐ طرود التسليم بتاكل من نفس الحصّة.

## ⑤ خريطة الأثر

| الحقل/الدالّة | بيكتب | بيقرا | لازم يتغيّر سوا |
|---|---|---|---|
| `gmt_po_shipments.handover` (جديد jsonb) | واجهة التسليم (`gmt-poship.js`) · الكنس `gmt_eu_sweep` (live/hist) | `gmt-poship.js card()` · `gmt-pcenter.js build()` (السجلّ + البحث) · `purchase.html purStageHTML/makeImportCard` | SQL + الكنس + العرض بنفس الدفعة |
| `status='warehouse'`/`stage_dates.warehouse` | التسليم · ⏭️ `card()` · `readForm()` `:246` | `GMTPCenter.stageOf()` `:60` · `shipBar()` `:99` · `poShipStagePay()` `purchase.html:1326` (بيسأل دفع **للصين بس** `:1328` — أوروبا ما بتتأثّر) | ولا شي جديد |
| `status='loaded'` الآلي | الكنس (المرحلة a) | نفس القرّاء | سجلّ «🤖 آلي» بـ`stage_dates` + `GMTAudit`؟ (الكنس SQL ⇐ سطر بـ`handover.hist`) |
| `gmt_po_docs` (kind `bl`) | `GMTPoDocs.upload` + `link` جديد | `GMTPoDocs.panel/list` · `countOf` (عدّاد 📎 بالبطاقة) | `loadCounts()` بيعدّ بالـ`invoice_id` ⇐ صفّ لكلّ فاتورة |
| `carrierOf()` | — | `gmt-euparcels.js:565 · :661` · `t_eu_parcels.js:8` | الاختبار |
| `GMTLazyLib` REG | — | كلّ الصفحات اللي بتحمّله | إضافة بس (ما في تعديل مدخل موجود) |
| الدالّة `gmt-eu-track` | — | الكنس | نشر الدالّة (الجلسة) |

## ⑥ الخطّة بمراحل

1. `PUR-D14a` — (جلسة) دراسة الإيصالات الحقيقية م-B1642/م-B1643 + SQL: عمود `handover` + الكنس بيتتبّع طرود التسليم + «تحمّلت» آلي.
2. `PUR-D14b` — قراءة رقم الطرد وشركته من النصّ (دوالّ صافية + اختبار).
3. `PUR-D14c` — `carrierOf` بيعرف DPD من الكلام حول الرقم + تنبيه الـ١٤ خانة (طرود البيّاعين).
4. `PUR-D14d` — تحميل الماسح والقارئ بالمشتريات عند الحاجة (`GMTLazyLib`).
5. `PUR-D14e` — `GMTPoDocs.link()`: نفس الإيصال على كلّ فواتير الشحنة بلا رفع تاني.
6. `PUR-D14f` — نافذة «📤 سلّمناها لـDPD» (الصورة ⇐ الماسح ⇐ الرقم ⇐ حفظ) بالشحنة وبطاقة الفاتورة.
7. `PUR-D14g` — عرض التسليم وحالته الحيّة بكلّ مكان (بطاقة الشحنة · وين صارت · الفاتورة) + اختبار.

## ⑦ مواصفات المراحل (صيغة الحزمة)

### PUR-D14a
- منجز جزئياً (15 ك1): ✅ العمود `handover` انضاف بموافقة المالك (B1908 · `tools/sql/pur_d14_handover.sql`) · «تحمّلت» = **زرّ** بيضغطه المالك (جواب ⑧ س١ — لا تغيير حالة آلي) · الباقي: نسخة `gmt_eu_sweep` + نشر الدالّة (بموافقة منفصلة).
- العنوان: بناء صغير (قاعدة) — عمود `handover` + الكنس بيتتبّع طرد التسليم + «تحمّلت» تاني يوم
- كلام المالك: «تتبع لي اياها مجرد ما وصلت بيصير عندي انا / ثاني يوم تم التحميل» (seq 1547 · م-B1638)
- الملفّات: tools/sql/b1541_eu_fixes.sql · tools/eu/gmt-eu-track/index.ts
- للقراءة: tools/sql/a1336_poship_stages.sql · tools/sql/B0559_po_shipments.sql · gmt-poship.js
- الوضع الحالي: `gmt_eu_sweep` (`b1541_eu_fixes.sql:15`) بيجمع الأرقام من `gmt_eu_parcels` بس · `viaPkge` (`index.ts:94`) بيكشف DPD تلقائياً (`cid=-1`).
- للجلسة: قاعدة — عمود جديد + تعديل دالّة الكنس + نشر الدالّة
- الحجم: و
- الخطوات:
  1. افتح صور م-B1642 وPDF م-B1643 من التخزين الخاصّ: سجّل شكل رقم الطرد (عدد الخانات · وين الباركود · نصّه) بقسم الأداة بالخطّة — **بلا** نسخ أيّ عنوان/اسم/رقم هاتف للمستودع العامّ. هالنتيجة بتثبّت أنماط المرحلة b.
  2. ملفّ اقتراح جديد `tools/sql/pur_d14_handover.sql`: `alter table public.gmt_po_shipments add column if not exists handover jsonb not null default '{}'::jsonb;` الشكل: `{ carrier:'dpd', parcels:[{n, at, doc_id, live:{code,level,status,event,place,event_at,checked_at}, delivered_at}], at, by, hist:[…], cancelled:{at,by,why}|null }`.
  3. نسخة جديدة من `gmt_eu_sweep` (احفظ القديمة بـ`gmt_trash` متل `b1541_eu_fixes.sql:8`): زيد على `nums` أرقام `handover->parcels[*].n` للشحنات `status='warehouse'` و`handover->>'cancelled'` فاضي، و`carriers[n]=handover->>'carrier'` · بعد الردّ: حدّث `live` لكلّ طرد + سطر بـ`hist` إذا تغيّر الكود · `level>=4` ⇐ `delivered_at=now()`.
  4. «تحمّلت»: حسب جواب ⑧ س١ — (أ) الكنس: كلّ الطرود `delivered_at` وعدّى يوم ⇐ `status='loaded'` + `stage_dates.loaded=date(آخر delivered_at)+1` + سطر hist «🤖 آلي» · (ب) بلا تغيير حالة — بس علم `handover.ready_loaded=true` والواجهة بتعرض زرّ.
  5. `index.ts` `viaPkge`: متل Hermes (`:107-115`) دوّر رقم شركة «DPD Germany» من `/couriers` لـ`carriers[n]==='dpd'` بدل الكشف التلقائي. نشر الدالّة.
  6. الحماية: الكنس ما بيرجّع شحنة لورا أبداً ولا بيلمس `cancelled/arrived`.
- ممنوع:
  - لا كتابة بأعمدة الكمّيات ولا `import_log` · لا مفاتيح بالملفّات (من أسرار الدالّة بس)
- القبول:
  - شحنة تجريبية `warehouse` برقم طرد ⇐ بعد دورة كنس `handover.parcels[0].live` فيه حالة · تغيّر الحالة ⇐ سطر جديد بـ`hist`.
  - شحنات الصين وطرود `gmt_eu_parcels` ما تغيّر تتبّعها (مقارنة قبل/بعد).
- المزالق:
  - حصّة pkge: الطرد بعد `delivered` ما بيرجع ينبعت.
  - نفس الرقم ممكن يكون بـ`gmt_eu_parcels` بالغلط ⇐ الكنس بيكتب للجدولين — هاد مقبول (الرقم وحده).

### PUR-D14b
- منجز: ✅ 20261212 (تسليم GMT-PKG-0034 مدموج · تحقّق A 17 ك١: t_pur_d14_handover · t_eu_parcels ٦٨ · t_podocs ١٦ خضر)
- العنوان: بناء صغير — دوالّ صافية لقراءة رقم الطرد وشركته من نصّ الإيصال/الباركود
- كلام المالك: «تستفيد من بوت الاوردرات كيف يقرا لي شغلات» (seq 1547 · م-B1638)
- الملفّات: gmt-poship.js
- للقراءة: gmt-receipt.js · gmt-euparcels.js · tests/harness/t_poship_stages.js
- الوضع الحالي: `extractNumber()` (`gmt-receipt.js:86`) بياخد أقصر سلسلة ٥–١٤ رقم ⇐ بيضيّع رقم DPD جوّا باركود طويل · ما في دالّة بتعرف الشركة من الكلام.
- للجلسة: لا
- الحجم: ص
- الخطوات:
  1. بـ`gmt-poship.js` قبل `/* ── القاعدة ── */` زيد `function parcelNo(text)` صافية: نظّف المسافات/الشرطات · رجّع `{ n, carrier, how }` أو `null`. الترتيب: (١) `JJD\d{14,20}` أو `(00)?\d{18,20}` ⇐ `dhl` · (٢) `1Z[0-9A-Z]{16}` ⇐ `ups` · (٣) نصّ طويل فيه `%` أو ٢٤+ خانة ⇐ ابحث جوّاته عن أوّل ١٤ رقم متتالية ⇐ `dpd` (الأنماط النهائية من نتيجة PUR-D14a خطوة ١ — الجلسة بتحطّها بالحزمة) · (٤) ١٤ رقم صِرف ⇐ `carrier` من `carrierHint(text)` وإلّا `''`.
  2. `function carrierHint(text)`: `/\bdpd\b/i ⇐ 'dpd'` · `/\bdhl\b|deutsche post/i ⇐ 'dhl'` · `/hermes/i ⇐ 'hermes'` · `/\bgls\b/i ⇐ 'gls'` · `/\bups\b/i ⇐ 'ups'` · غيره `''`.
  3. صدّرهم بـ`g.GMTPoShip = {…, parcelNo: parcelNo, carrierHint: carrierHint}` (`:315`).
  4. اختبار جديد `tests/harness/t_pur_d14_handover.js` (نمط `t_poship_stages.js`: `require('../../gmt-poship.js')`) بأرقام وهميّة: ١٤ رقم مع «DPD» ⇐ dpd · نفس الرقم بلا كلمة ⇐ carrier فاضي · `JJD…` ⇐ dhl · نصّ «مرحبا» ⇐ null · رقم هاتف `0049…` ما بيطلع.
- ممنوع:
  - لا تعدّل `gmt-receipt.js` (مشترك مع الأوردرات واختباراته كتار)
  - لا أرقام حقيقية من الإيصالات بالاختبار
- القبول:
  - `node tests/harness/t_pur_d14_handover.js` ينجح · `node tests/harness/t_poship_stages.js` و`t_poship.js` بلا تغيير.
- المزالق:
  - Hermes كمان ١٤ خانة ⇐ بلا كلمة صريحة لا تحزر الشركة.
- منجز: ✅ مدموج (تسليم GMT-PKG-0034 — دوالّ parcelNo/carrierHint بـgmt-poship.js · t_pur_d14_handover) — تحقّق B 17/12

### PUR-D14c
- منجز: ✅ 20261212 (تسليم GMT-PKG-0034 مدموج · تحقّق A 17 ك١: t_pur_d14_handover · t_eu_parcels ٦٨ · t_podocs ١٦ خضر)
- العنوان: إصلاح — طرد DPD من بيّاع بينحسب Hermes (معالجة DHL/DPD)
- كلام المالك: «لازم نضبط معالجه الدهاء ال وال دي بي دي» (seq 1648 · م-B1739) · «Dhl dpd هدول قصدي» (seq 1650 · م-B1741)
- الملفّات: gmt-euparcels.js · tests/harness/t_eu_parcels.js
- للقراءة: gmt-euparse.js
- الوضع الحالي: `carrierOf(t)` `gmt-euparcels.js:17-24` · ١٤ خانة ⇐ `hermes` دايماً (`:20`) · `fillFromPaste()` `:565` بيمرّر الرقم بس · `:661` لمّا الموظف بيكتب الرقم.
- للجلسة: لا
- الحجم: ص
- الخطوات:
  1. غيّر التوقيع لـ`carrierOf(t, ctx)` بلا ما يتغيّر السلوك القديم لمّا `ctx` فاضي: إذا `ctx` فيه `/\bdpd\b/i` ⇐ `'dpd'` · `/hermes/i` ⇐ `'hermes'` · `/\bdhl\b|deutsche post/i` ⇐ `'dhl'` · `/\bgls\b/i` ⇐ `'gls'` قبل فحوص الشكل.
  2. `:565`: `set('carrier', carrierOf(r.tracking, ta.value))`.
  3. بالفورم: إذا الرقم ١٤ خانة والشركة طلعت `hermes` بلا كلمة بالنصّ ⇐ سطر تحذير صغير تحت خانة الشركة: «⚠️ رقم ١٤ خانة ممكن يكون Hermes أو DPD — تأكّد من الشركة» (نفس مكان `[data-eu-parse-msg]`).
  4. بـ`t_eu_parcels.js:8` زيد: `EU.carrierOf('01234567890123','Versand mit DPD') === 'dpd'` و`EU.carrierOf('53338169402024') === 'hermes'` (القديم بيضلّ).
- ممنوع:
  - لا تغيّر أيّ طرد محفوظ بالقاعدة (التصحيح للجديد بس؛ القديم بيتصلّح يدوي من «الحالة يدوي»)
- القبول:
  - لصق رسالة فيها «DPD» ورقم ١٤ خانة ⇐ الشركة DPD · بلاها ⇐ Hermes + التحذير · `node tests/harness/t_eu_parcels.js` ينجح.
- المزالق:
  - `carrierOf` مصدَّرة (`:678`) — أيّ قارئ تاني بيمرّر وسيط واحد ⇐ لازم يضلّ يشتغل.
- منجز: ✅ مدموج (تسليم GMT-PKG-0034 — معالجة DPD (gmt-poship.js) · تسليم GMT-PKG-0034) — تحقّق B 17/12

### PUR-D14d
- منجز: ✅ 20261212 (تسليم GMT-PKG-0034 مدموج · تحقّق A 17 ك١: t_pur_d14_handover · t_eu_parcels ٦٨ · t_podocs ١٦ خضر)
- العنوان: تعديل — تحميل الماسح وقارئ الإيصال بالمشتريات عند الحاجة
- كلام المالك: «تعمل له مسح وقص وكل مزايا الاوردرات وكام سكنر» (seq 1549 · م-B1640)
- الملفّات: gmt-lazylib.js
- للقراءة: gmt-docscan.js · gmt-receipt.js · orders.html
- الوضع الحالي: `REG` `gmt-lazylib.js:49-54` فيه ٤ مكتبات · `purchase.html` ما بيحمّل `gmt-docscan.js` ولا `gmt-receipt.js`.
- للجلسة: لا
- الحجم: ص
- الخطوات:
  1. زيد بـ`REG` مدخلين (بلا تعديل الموجود): `docscan: { src: 'gmt-docscan.js', probe: function () { return !!global.GMTDocScan; }, label: 'الماسح الضوئي' }` · `receipt: { src: 'gmt-receipt.js', probe: function () { return !!global.GMTReceipt; }, label: 'قارئ رقم الإيصال' }`.
  2. تأكّد إنّ `inject()` بيلاقي الوسم إذا موجود بالصفحة (`orders.html:159-160`) وما بيحمّل مرّتين.
- ممنوع:
  - لا تلمس `V` ولا أرقام النسخ (الجلسة)
- القبول:
  - بصفحة المشتريات بالـconsole: `await GMTLazyLib.need('docscan')` ⇐ `window.GMTDocScan` موجود · `need('receipt')` ⇐ `GMTReceipt.readTracking` دالّة · بصفحة الأوردرات ما في تحميل مكرّر.
- المزالق:
  - `gmt-receipt.js` بيشتغل كـWorker كمان (`IN_WORKER`) — مساره نسبي لازم يضلّ `gmt-receipt.js` بالجذر.
- منجز: ✅ مدموج (تسليم GMT-PKG-0034 — تحميل الماسح/قارئ الإيصال عند الحاجة · تسليم GMT-PKG-0034) — تحقّق B 17/12

### PUR-D14e
- منجز: ✅ 20261212 (تسليم GMT-PKG-0034 مدموج · تحقّق A 17 ك١: t_pur_d14_handover · t_eu_parcels ٦٨ · t_podocs ١٦ خضر)
- العنوان: بناء صغير — `GMTPoDocs.link()`: نفس الإيصال على فاتورة تانية بلا رفع جديد
- كلام المالك: «هذا ما بيختفي بيضل مع الفاتوره» (seq 1549 · م-B1640)
- الملفّات: gmt-podocs.js · tests/harness/t_podocs.js
- للقراءة: tools/sql/B0560_po_docs.sql
- الوضع الحالي: `upload()` `:55` بيرفع ملفّ وبيكتب صفّ واحد (`invoice_id` أو/و `shipment_id`) · `loadCounts()` `:45` بيعدّ بالفاتورة.
- للجلسة: لا
- الحجم: ص
- الخطوات:
  1. بعد `upload` زيد `async function link(doc, meta)`: `POST gmt_po_docs` بصفّ `{ invoice_id: meta.invoice_id || null, shipment_id: meta.shipment_id || doc.shipment_id || null, kind: doc.kind, name: doc.name, path: doc.path, size: doc.size, mime: doc.mime, note: 'نفس ملفّ ' + (doc.id || ''), uploaded_by: who() || null }` · زيد العدّاد متل `:62` · `GMTAudit.log({ action: 'po_doc_link', … })`.
  2. صدّرها بـ`g.GMTPoDocs` (`:184`).
  3. بـ`t_podocs.js` زيد فحص إنّ `GMTPoDocs.link` دالّة.
- ممنوع:
  - لا `storage/v1/object` جديد (P37) — `link` كتابة صفّ بس
- القبول:
  - إيصال برفعة وحدة بيبان بـ📎 لفاتورتين · `node tests/harness/t_podocs.js` و`t_owner_patterns.js` ينجحوا.
- المزالق:
  - إلغاء (`voidDoc`) نسخة ما بيلغي التانية — مقبول، لكن اكتبها بنصّ الإلغاء.
- منجز: ✅ مدموج (تسليم GMT-PKG-0034 — GMTPoDocs.link (gmt-podocs.js) · t_podocs 16) — تحقّق B 17/12

### PUR-D14f
- العنوان: بناء صغير — نافذة «📤 سلّمناها لـDPD» (إيصال ⇐ مسح ⇐ رقم ⇐ حفظ)
- كلام المالك: «لما اختم فاتوره انتهى التجميع / راح تروح لمرحله التحميل» (seq 1547) · «لازم انا ارفع لك الايصال» (seq 1547 · م-B1638)
- الملفّات: gmt-poship.js · purchase.html
- للقراءة: orders.html (`shipScanFile` ≈4448) · gmt-docscan.js · gmt-podocs.js · gmt-pcenter.js · gmt-euparcels.js
- الوضع الحالي: `card()` `gmt-poship.js:106` زرّ ⏭️ للمرحلة الجاية بلا إيصال · `makeImportCard` `purchase.html:≈1629` بلا زرّ تسليم.
- للجلسة: ناطر PUR-D14a (عمود القاعدة — بلاه الحفظ بيفشل) · بعد ما ينطبّق بتصير «لا»
- الحجم: و
- الخطوات:
  1. بـ`gmt-poship.js` زيد `async function handover(shipOrNull, inv, o)`: نافذة `data-gmt-modal` (`position:fixed;inset:0;z-index:9600`) فيها: اختيار الشركة (`dpd` افتراضي · `dhl` · `gls` · `hermes` · `ups` · `other` بأسماء `GMTEuParcels.CARRIERS`) · زرّين «📷 صوّر الإيصال» (`<input type=file accept="image/*" capture="environment">`) و«🖼️ صورة/PDF من الجهاز» (`accept="image/*,application/pdf"`) · خانة «رقم الطرد» `dir=ltr` · «➕ طرد تاني» (مصفوفة أرقام) · «💾 احفظ التسليم» · «رجوع».
  2. صورة ⇐ `await GMTLazyLib.needAll(['docscan','receipt'])` ⇐ `GMTDocScan.open(file, { title: 'مسح إيصال DPD', onRetake })` ⇐ النسخة الممسوحة ⇐ `GMTReceipt.readTracking(scanned)` ⇐ إذا `method!=='ocr'` و`GMTPoShip.parcelNo(r.number)` رجّع رقم ⇐ عبّي الخانة (ما بتكتب فوق رقم كتبه المستعمل) · OCR ⇐ اعرض المرشّحين أزرار يختار منهم.
  3. PDF ⇐ `GMTLazyLib.need('pdfjs')` ⇐ نصّ الصفحة الأولى ⇐ `parcelNo(text)` + `carrierHint(text)` ⇐ عبّي.
  4. الحفظ: إذا ما في شحنة ⇐ `save({ invoice_ids:[inv.id], status:'warehouse', stage_dates:{warehouse: اليوم}, handover:{…} })` · إذا في ⇐ اقرا `loadAll()` من جديد ثمّ `save({ status:'warehouse', stage_dates:{…القديم, warehouse: اليوم}, handover:{…} }, id)` (بس إذا الحالة `booked`) · بعدها `GMTPoDocs.upload(scannedFile, { shipment_id, invoice_id: أوّل فاتورة, kind:'bl', note:'إيصال تسليم ' + اسم الشركة + ' ' + الرقم })` ⇐ `GMTPoDocs.link` لباقي الفواتير ⇐ `doc_id` بالطرد · `GMTAudit.log({ action:'po_handover', entity:'gmt_po_shipments', entityId, entityName: ref, newValue: carrier + ' ' + numbers })`.
  5. فشل الرفع ⇐ التسليم محفوظ + toast «انحفظ التسليم بس الإيصال ما انرفع — ارفعه من 📎» (مو خطأ عام).
  6. بـ`card()`: للمسار `eu_consol` والحالة `booked` ⇐ بدّل نصّ زرّ ⏭️ لـ«📤 سلّمناها لـDPD» ويفتح `handover` (الصين ما بتتغيّر). وإلغاء تسليم: بـ«⋯» زرّ «↩️ إلغاء التسليم» ⇐ `GMTAsk.prompt` سبب إجباري ⇐ `handover.cancelled={at,by,why}` + `status:'booked'` (الاستثناء الوحيد لرجوع الحالة — مكتوب بالسجلّ).
  7. بـ`purchase.html` `makeImportCard`: إذا `inv_type==='germany'` و`GMTPCenter.stageOf(...).idx===1` ⇐ زرّ تحت الشريط `<button data-handover-open="${s.id}">📤 سلّمناها لـDPD</button>` ⇐ `GMTPoShip.handover(أوّل شحنة فعّالة أو null, s, {onChange: render})`.
- ممنوع:
  - لا `alert/confirm/prompt` (`GMTAsk` بس) · لا رفع للتخزين إلّا عبر `GMTPoDocs.upload`
  - لا تلمس مسار الصين ولا `poShipStagePay`
  - لا تخترع `mode` للشحنة الجديدة — خلّي افتراضي `save()` (`:80`)
- القبول:
  - موبايل ٣٩٠: فاتورة أوروبا «اكتملت» ⇐ «📤 سلّمناها لـDPD» ⇐ صورة ⇐ الماسح ⇐ الرقم بالخانة ⇐ حفظ ⇐ الشريط «سلّمناها للشاحن» + 📎 فيه الإيصال بالفاتورة.
  - PDF ⇐ الرقم بيتعبّى بلا ماسح · بلا رقم ⇐ الحفظ ممنوع مع رسالة «حطّ رقم الطرد».
  - زرّ رجوع الهاتف بيسكّر النافذة · `node tests/harness/t_tool_charter.js` و`t_owner_patterns.js` و`t_poship.js` ينجحوا.
- المزالق:
  - `GMTDocScan.open` بيرمي `bad-image` للـPDF/HEIC — التقطه ووجّه لمسار PDF.
  - الملفّ الممسوح Blob ⇐ لفّه `new File([blob], 'dpd-receipt.jpg', {type:'image/jpeg'})` قبل `upload` (بيحتاج `name`).

### PUR-D14g
- منجز: ✅ 20261212 (تسليم GMT-PKG-0034 مدموج · تحقّق A 17 ك١: t_pur_d14_handover · t_eu_parcels ٦٨ · t_podocs ١٦ خضر)
- العنوان: تعديل — عرض التسليم وحالته الحيّة بكلّ مكان
- كلام المالك: «مجرد ما وصلت بيصير عندي انا» (seq 1547 · م-B1638)
- الملفّات: gmt-poship.js · gmt-pcenter.js · tests/harness/t_pur_d14_handover.js
- للقراءة: gmt-euparcels.js (`trackUrl` `:30` · `arEvent` `:75`)
- الوضع الحالي: `card()` بيعرض `carrier/tracking` الشحنة بس · `build()` `gmt-pcenter.js:132` بيجمع السجلّ من `stage_dates` (`:170`) بلا طرود.
- للجلسة: لا
- الحجم: ص
- الخطوات:
  1. `gmt-poship.js card()`: إذا `s.handover && arr(handover.parcels).length` ⇐ سطر `data-ship-handover`: «📤 » + اسم الشركة + لكلّ طرد: الرقم `dir=ltr` + 🔗 (`GMTEuParcels.trackUrl(carrier, n)` إذا موجود) + آخر حالة (`live.status` + `GMTEuParcels.arEvent(live.event)` إذا موجودة) + «انسلّم ✅» إذا `delivered_at` · وإذا ما في `doc_id` ⇐ «⚠️ بلا إيصال».
  2. `lbl(k, rt)` `:97`: لـ`rt==='eu_consol' && k==='warehouse'` و`s.handover.carrier` ⇐ «سلّمناها لـ» + اسم الشركة (بدل «للشاحن»).
  3. `gmt-pcenter.js build()` بعد `:170`: أحداث `handover.hist` ⇐ `r.hist.push({ at, t: carrier + ': ' + status, src: 'بوت التتبّع' })` · وأرقام الطرود تنضاف لـ`r.extra` (للبحث `:138`).
  4. بالاختبار: `card()` لشحنة فيها handover ⇐ النصّ فيه الرقم و«سلّمناها لـDPD» · بلا handover ⇐ نفس الـHTML القديم.
- ممنوع:
  - لا تغيّر `SHIP_LBL` الثابت ولا `FLOW`
- القبول:
  - «وين صارت» بالبحث برقم DPD ⇐ بتطلع الفاتورة · السجلّ فيه أحداث البوت «الأحدث فوق».
- المزالق:
  - `handover` ممكن يجي نصّ JSON ⇐ استعمل `dates()`-style parse.
- منجز: ✅ مدموج (تسليم GMT-PKG-0034 — عرض التسليم وحالته · t_pur_d14_handover) — تحقّق B 17/12

## ⑧ أسئلة للمالك

1. **«تاني يوم تحمّلت»:** (أ) النظام بيحطّها **لحاله** بعد يوم من تسليم DPD (وإنت بتغيّرها إذا غلط) · (ب) بيطلعلك زرّ «تحمّلت؟» تاني يوم وإنت بتأكّد.
2. **سعر تكت DPD:** (أ) ما منسجّله هلّق (بيضلّ برّا النظام) · (ب) خانة كلفة على الشحنة مع «مدفوع ولا لأ» (شغل مالي — الجلسة).

## ⑨ المخاطر

- **مال:** ولا مبلغ بهالبند (إلّا إذا س٢ = ب).
- **مخزون:** صفر — «تحمّلت» ما بتلمس المخزون؛ الاستلام بيضلّ «وصلت — ترحيل».
- **قاعدة:** عمود jsonb جديد + تعديل `gmt_eu_sweep` (الجلسة) · حصّة pkge المجانية.
- **تخزين (P37):** الإيصال صورة ممسوحة صغيرة بنفس دلو `po-docs` المعروف — وبينتقل مع خطّة §١٠ (الملفّات للمستودع) لمّا تنبنى.
- **بيانات قديمة:** شحنات أوروبا `warehouse` القديمة بلا `handover` ⇐ العرض لازم يتحمّل `{}`.
- **خصوصية:** الإيصال فيه أسماء وعناوين ⇐ الدلو خاصّ ورابط موقَّع للأدمن (`gmt-podocs.js:70`) · ولا شي منها بالمستودع العامّ.

## استكمال ١٩ ك١ — «معالجة DHL وDPD» (B1648/B1650/B1693) — مواصفة تذاكر

> جلسة صغيرة تابعة للتنسيق · دراسة فقط، بلا تنفيذ. التحقّق من الكود الحالي (مو من الذاكرة) على فرع `claude/dhl-dpd-study`.

### ١) المنجَز فعلاً مقابل الباقي (بالدليل)

| البند | الحالة | الدليل بالكود |
|---|---|---|
| D14a عمود `handover` | ✅ ملفّ SQL موجود | `tools/sql/pur_d14_handover.sql` (انطبّق بموافقة المالك B1908) |
| D14a نسخة `gmt_eu_sweep` تقرا `handover.parcels[*].n` | ❌ باقي | `grep handover tools/sql/b1541_eu_fixes.sql` فاضي · الكنس يقرا `gmt_eu_parcels` بس |
| D14a `viaPkge` يعطي DPD رقم شركته | ❌ باقي | `tools/eu/gmt-eu-track/index.ts:110` شرط `=== 'hermes'` فقط · DPD ⇐ كشف تلقائي `cid=-1` |
| D14b `parcelNo`/`carrierHint` | ✅ | `gmt-poship.js:61-90` + مصدّرة `:365` · `t_pur_d14_handover` |
| D14c فصل DPD عن Hermes (طرود البيّاعين) | ✅ جزئياً | `gmt-euparcels.js:17-24` نصّ البائع يغلب · `:32` `carrierWarning` · ⚠️ رقم ١٤ خانة بلا نصّ ما يزال `hermes` (`:27`) |
| D14d تحميل الماسح/القارئ عند الحاجة | ✅ | تسليم GMT-PKG-0034 |
| D14e `GMTPoDocs.link` | ✅ | `gmt-podocs.js` · `t_podocs` |
| D14f نافذة «📤 سلّمناها لـDPD» | ❌ باقي بالكامل | ما في `function handover` ولا `data-handover-open` بـ`gmt-poship.js`/`purchase.html` · التصدير `:365` بلا `handover` |
| D14g عرض التسليم وحالته | ✅ | `gmt-poship.js:127-160` · `gmt-pcenter.js:171` |

**ملاحظة:** G تعرض `handover` لكن ما في أيّ كود يكتبه (لا F ولا الكنس) ⇒ العرض اليوم فاضي عملياً.

### ٢) جدول «معالجة DHL وDPD»: الحالي ← المطلوب ← الملفّ:السطر

| المحور | الحالي | المطلوب | الملفّ:السطر |
|---|---|---|---|
| كشف الشركة من النصّ | ثلاث نسخ مكرّرة من الـregex (euparcels/poship/fromLink) | مصدر واحد: `GMTEuParcels.carrierOf` · `PoShip.carrierHint` يستدعيه | `gmt-euparcels.js:19-24` · `gmt-poship.js:61-68` |
| كشف الشركة من الرقم | ١٤⇐hermes · ١٨-٢٠/JJD⇐dhl · ١١⇐gls · 1Z⇐ups · **DHL ١٠-١٢ خانة غير معروف** (بطاقة DHL الشائعة ١٢) | ١٠-١٢ خانة ⇐ `dhl` فقط مع قرينة نصّ؛ ١٤ بلا قرينة ⇐ `unknown` + تنبيه بدل hermes (يحتاج قرار — س٢) | `gmt-euparcels.js:27-30` · `gmt-poship.js:80-88` |
| ١٤ خانة DPD | `dpd_long` فقط لو `%` أو ≥٢٤ رقم (باركود DPD الطويل) | نفسه + خانة الشركة بالنافذة افتراضي DPD لتسليم المستودع | `gmt-poship.js:83-86` |
| رابط التتبّع | موجود لكلّ شركة · `trackUrl()` | DPD: اختبار رقم بدون صفر بادئ؛ DHL: يضاف رمز بريدي (موجود `DEFAULT_ZIP`) | `gmt-euparcels.js:36-38` · `:143` |
| قائمة الاختيار | `data-sf="carrier"` بالشحنة حقل نصّ حرّ + datalist | `<select>` ثابت (dpd افتراضي · dhl · gls · hermes · ups · other) بنافذة التسليم؛ حقل الشحنة العامّ يبقى | `gmt-poship.js:252` |
| تتبّع حيّ DPD | pkge كشف تلقائي (`cid=-1`، يكلّف حصّة) | رقم شركة «DPD Germany» من `/couriers` | `tools/eu/gmt-eu-track/index.ts:96-121` |
| تتبّع حيّ DHL | `viaDhl` الرسمي بـ`carriers[n]==='dhl'` فقط | الكنس يمرّر `carriers` من `handover.carrier` + الرمز البريدي | `index.ts:166-171` · `gmt_eu_sweep` |
| كتابة `handover` | لا أحد يكتبه | نافذة F + الكنس (a) | `gmt-poship.js` (جديد) |

### ٣) التذاكر للمنفّذ الخارجي (Claude العادي)

> عام: ما يلمس `sw.js`/`gmt-core.js`/`gmt-config.js` · ما يكتب بقاعدة حقيقية · لا `alert/confirm/prompt` (`GMTAsk`) · لا مفاتيح · كلّ تذكرة بملفّاتها فقط · اختبارات: `t_pur_d14_handover` · `t_eu_parcels` · `t_eu_track_link` · `t_owner_patterns` · `t_tool_charter`.

**T1 — توحيد كشف الشركة (حجم: ص)**
- ملفّات: تعديل `gmt-euparcels.js` (`carrierOf` ثمّ إعادة تصدير) · تعديل `gmt-poship.js` (`carrierHint` يستدعي `GMTEuParcels.carrierOf` إن وُجد وإلّا نسخته) · قراءة `tests/harness/t_pur_d14_handover.js`.
- خطوات: ١) استخرج مصفوفة القرائن (dpd/hermes/dhl/gls/ups) لمكان واحد ٢) `carrierHint` يرجع `''` لو ما في قرينة (مثل اليوم) ٣) زِد حالات اختبار: «Versand mit DPD» · «Hermes Paket» · «DHL Paket» · رقم ١٤ بلا نصّ.
- قبول: كلّ الاختبارات الحالية تنجح بلا تعديل توقّعاتها · لا تغيير سلوك لرقم ١٤ بلا نصّ (ينتظر س٢).
- ممنوع: تغيير أرقام الصين · لمس `fromLink`.

**T2 — DHL ١٠-١٢ خانة + سلامة `parcelNo` (حجم: ص)**
- ملفّات: تعديل `gmt-poship.js:61-90` · اختبارات `t_pur_d14_handover.js` (إضافة).
- خطوات: رقم ١٠ أو ١٢ خانة مع `carrierHint==='dhl'` فقط ⇐ `{carrier:'dhl', how:'dhl_short'}`؛ بلا قرينة ⇐ `null` (ما نخمّن) · رقم الهاتف يبقى مستثنى.
- قبول: «DHL 123456789012» ⇒ dhl · «123456789012» لحاله ⇒ null · هاتف `+49…` ⇒ null.
- ممنوع: تخمين شركة بلا قرينة.

**T3 — `<select>` الشركة + نافذة «📤 سلّمناها لـ…» (= D14f، حجم: و)**
- ملفّات: تعديل `gmt-poship.js` (دالّة `handover` + تصدير `:365` + زرّ بـ`card()` لمسار `eu_consol` وحالة `booked`) · تعديل `purchase.html` `makeImportCard` (زرّ للـ`germany` عند `idx===1`) · قراءة `orders.html` (`shipScanFile` ≈٤٤٤٨) · `gmt-docscan.js` · `gmt-podocs.js` · `gmt-receipt.js`.
- خطوات: حسب «الخطوات ١-٧» بقسم `### PUR-D14f` أعلاه، مع: الشركة `<select>` افتراضي `dpd` (القيمة المحفوظة `handover.carrier`)؛ لو `parcelNo()` رجّع شركة ≠ المختارة ⇒ تنبيه بدون تغيير صامت؛ الحفظ بـ`save()` بحقل `handover` فقط (لا لمس `mode` ولا أعمدة مالية).
- قبول: موبايل ٣٩٠ حسب `D14f` · الصين بلا تغيير · `t_poship` + `t_tool_charter` (`data-gmt-modal`).
- ممنوع: `alert/confirm/prompt` · رفع للتخزين إلّا عبر `GMTPoDocs.upload` · كتابة `handover` بغير `GMTPoShip.save`.
- يعتمد على: عمود `handover` (منطبّق) — لا يحتاج الجلسة.

**T4 — اختبار «لا رجوع للخلف» لروابط DPD/DHL (حجم: ص)**
- ملفّات: `tests/harness/t_eu_track_link.js` (إضافة) فقط.
- خطوات: حالات `trackUrl` لكلّ شركة (DPD رقم بصفر بادئ · DHL JJD · GLS · UPS · other ⇒ '') و`fromLink` لروابط DHL/DPD حقيقية الشكل.
- قبول: الاختبار يمرّ؛ لا تعديل بملفّات التطبيق.

### ٤) للجلسة (مال · قاعدة · دالّة سحابية — ما ينعطى للخارجي)

- **S1 (و) — نسخة `gmt_eu_sweep`:** تضيف أرقام `handover.parcels[*].n` للشحنات `status='warehouse'` غير الملغاة وتمرّر `carriers` من `handover.carrier` وتكتب `live` بالعمود (D14a خطوة ٣ و٦) · حفظ القديمة بـ`gmt_trash` · DDL ⇐ موافقة المالك وSQL يُراجَع قبل التنفيذ.
- **S2 (ص) — `index.ts` `viaPkge`:** شركة DPD Germany من `/couriers` متل Hermes (`:107-115`) + نشر الدالّة (مفاتيح من أسرار الدالّة فقط).
- **S3 — «تحمّلت»:** زرّ مالك حسب جواب س١ (لا تغيير آلي) — مجرّد علم `ready_loaded`، يُبنى مع S1.
- **S4 — سعر تكت DPD:** خانة كلفة + «مدفوع ولا لأ» (`MONEY_INPUTS`) = مال ⇐ جلسة فقط، ومعلّق بجواب س٢ القديم.
- لا يُنشر شي قبل نشر واحد بـ`VERSION` وبطاقة «شو الجديد» (قاعدة 6ل).

### ٥) أسئلة للمالك (ما لها جواب بالملفّات)

١. **رقم ١٤ خانة بلا أيّ ذكر للشركة:** يبقى يُحسب Hermes مع تنبيه ⚠️ (اليوم) · أو نخليه «غير معروف» ويطلب منك تختار DPD/Hermes؟ (توصيتي: الثاني بنافذة التسليم فقط، والطرود الواردة تبقى مع التنبيه).
٢. **سعر تكت DPD** (سؤال ⑧ س٢ القديم): ما منسجّله بالنظام أم خانة كلفة مع «مدفوع ولا لأ»؟

### ٦) ترتيب التنفيذ المقترح

T1 ⇐ T2 ⇐ T4 (دفعة صغيرة بلا قاعدة) ⇐ T3 (دفعة D14f) ⇐ S1+S2 (الجلسة، بعد موافقة المالك). نشر واحد لكلّ دفعة.

> **تنفيذ ١٩ ك١:** T1 ✅ (`GMTEuParcels.hint` مصدر واحد · `carrierHint` يفوّض له) · T2 ✅ (`dhl_short` بقرينة DHL فقط) · T4 ✅ (`t_eu_track_link` ١٤ حالة) — على فرع `claude/dhl-dpd-study`، بلا نشر/VERSION (ينتظر دفعة المنسّق).

### تنفيذ T3 (١٩ ك١) + المتبقّي للخارجي

- **T3 ✅ على الفرع** (`claude/dhl-dpd-study`، بلا نشر/VERSION): `GMTPoShip.handover(ship, inv, o)` بـ`gmt-poship.js` (نافذة `data-gmt-modal` · قائمة شركة dpd افتراضي · 📷/🖼️/PDF · `GMTDocScan.open` ⇐ `GMTReceipt.readTracking` ⇐ `parcelNo` · «➕ طرد تاني» · حفظ `status:'warehouse'` + `handover` + `GMTPoDocs.upload(kind:'bl')` + `GMTPoDocs.link` لباقي الفواتير + `GMTAudit po_handover`) · زرّ «📤 سلّمناها لـDPD» ببطاقة الشحنة (أوروبا + `booked` فقط) وببطاقة فاتورة `germany` بـ`purchase.html` (`purHandoverBtn` عند `idx===1`). مكوّنات مشتركة مستعملة بدل التكرار: `GMTLazyLib` · `GMTDocScan` · `GMTReceipt` · `GMTPoDocs` · `GMTEuParcels.CARRIERS/hint` · `GMTAudit` · `toast`. لا `alert/confirm/prompt` · لا لمس `poShipStagePay` (للصين فقط أصلاً).
- **الاختبارات المنفَّذة (Node):** `t_pur_d14_handover` (+٤) · `syntax` · `t_owner_patterns`. **ما اشتغل بهالبيئة** (يحتاج خادم 127.0.0.1:8197): `t_tool_charter` · `t_poship` · `t_eu_parcels` · `t_podocs` — فشلها نفسه قبل التعديل.

**المتبقّي للخارجي (Claude العادي):**

**T5 — اختبار متصفّح للنافذة (حجم: ص)** · ملفّ جديد `tests/harness/t_pur_d14_handover_ui.js` (على نمط `t_poship.js`)، قراءة `h.js`. خطوات: افتح `purchase.html` بفاتورة `germany` + شحنة `booked` وهمية ⇐ اضغط `[data-ship-handover]` ⇐ تأكّد `[data-poship-handover][data-gmt-modal]` ⇐ اكتب رقم ١٤ خانة ⇐ حفظ ⇐ `gmt_po_shipments` فيه `status=warehouse` و`handover.carrier==='dpd'` و`handover.parcels[0].n` · بلا رقم ⇒ رسالة «حطّ رقم الطرد» ولا حفظ · طرد ثاني · زرّ رجوع الهاتف (`history.back`) يسكّر النافذة · موبايل ٣٩٠. ممنوع: قاعدة حقيقية (الخادم التجريبي بس).

**T6 — فحص بصري موبايل ٣٩٠ + مسار الصورة (حجم: ص)** · بلا تعديل ملفّات تطبيق إلا لإصلاح خلل يظهر: صورة JPG من `owner-archive` لا تُنسخ للمستودع — استعمل صورة اصطناعية ببلاك/وايت باركود مولّد. تحقّق: الماسح يفتح ⇐ الرقم يتعبّى ⇐ `bad-image` مع HEIC/PDF يوجّه للمسار الصح.

**للجلسة (بلا تغيير):** S1 (نسخة `gmt_eu_sweep` — DDL) · S2 (`index.ts` DPD) · S3 (علم `ready_loaded`) · S4 (سعر التكت — مال) · نشر واحد + `VERSION` + بطاقة «شو الجديد» بعد T5/T6 · وسؤالا المالك أعلاه.

- **T5/T6 ✅ على الفرع:** `tests/harness/t_pur_d14_handover_ui.js` (١٩ تحقّق · ALL PASS): زرّ البطاقة (أوروبا فقط) · النافذة `data-gmt-modal` · DPD افتراضي · بلا رقم ⇒ لا حفظ · PDF ⇒ الرقم بلا ماسح · طردين ⇒ `warehouse` + `handover` · رفع فاشل ⇒ التسليم محفوظ + تنبيه · الماسح بعنوانه على ٣٩٠ ⇒ قصّ ⇒ اعتماد ⇒ «اكتب الرقم بإيدك» · ملفّ تالف ⇒ توجيه · رجوع الهاتف. **لم يُختبر:** قراءة باركود حقيقي من صورة (صورة اصطناعية بلا باركود صالح؛ صور المالك الخاصّة ما انلمست) ⇒ يبقى فحص يدوي بصورة إيصال حقيقية على الجهاز.
- باقي الاختبارات (بخادم الاختبار): `t_poship` · `t_podocs` · `t_tool_charter` · `t_poship_stages` ✅ · `t_eu_parcels` ٦٧/٦٨ — فشل واحد (B1518 «صندوق الاستلام») **موجود أصلاً على فرع التنسيق** قبل تعديلاتي.

> **تنبيه تنسيق (١٩ ك١):** `gmt_eu_sweep` عليها تعديلان حيّان (`b1555` delivered ضمن open_st + إشعار تغيّر الحالة · `b1556` مهلة `CURLOPT_TIMEOUT=60`) — ملفّاتهما على فرع `claude/eu-notify-diag`. **بند S1 (نسخة الكنس) لازم يُبنى على `pg_get_functiondef` الحيّة** مو على `b1541`، وممنوع `create or replace` من نسخة قديمة.

- **S2 ✅ كود (غير منشور):** `tools/eu/gmt-eu-track/index.ts` `viaPkge`: Hermes **وDPD** ألمانيا برقم شركتهم من `/couriers` (طلب واحد للتشغيلة · كاش `cidOf`) وإلّا كشف تلقائي. **النشر للدالّة السحابية = للجلسة** (أسرار + `deploy_edge_function` — ما نُشر).
- **S3 ✅ واجهة:** `GMTPoShip.loadedPrompt(s, today)` + شريط «📦 مرّ يوم على تسليم الطرد — تحمّلت؟ ✅ إي، تحمّلت» ببطاقة شحنة أوروبا `warehouse` (زرّ المالك — بلا تغيير آلي، حسب جواب س١) · يُفعَّل بيوم بعد `delivered_at` لكلّ الطرود أو علم `handover.ready_loaded` (الكنس = S1 للجلسة). وانصلّح تضارب اسم: زرّ التسليم صار `data-ship-ho` (كان يتشارك `data-ship-handover` مع سطر العرض).
- اختبارات: `t_pur_d14_handover` (+٢) · `t_pur_d14_handover_ui` ١٩ · `t_poship` · `t_poship_stages` · `t_tool_charter` · `t_owner_patterns` ✅.

- **S1 ✅ مطبَّق على القاعدة الرئيسية (١٩ ك١ ~11:57 UTC، بموافقة المالك) — أوّل دورة كنس بعده 11:59: err=null · h_err=null · h_n=0 (ما في شحنات handover بعد)؛** (النصّ التالي كان قبل التطبيق): `tools/sql/pur_d14_sweep_handover.sql` — نسخة `gmt_eu_sweep` مبنيّة على **التعريف الحيّ** (فيه b1555+b1556) + نسخة القديمة بـ`gmt_trash` أوّل الملفّ. الجديد محصور ببلوكات حماية: أرقام `handover.parcels` للشحنات `warehouse` غير الملغاة (الطرود غير المسلَّمة بس) ⇐ nums/carriers · النتيجة ⇒ `parcels[i].live` + `delivered_at` عند level 4 + `hist` (٣٠) · علم `ready_loaded` بعد يوم من تسليم الكلّ — **بلا تغيير حالة الشحنة**. خطأ البلوك ⇒ `eu_track_last.h_err` ولا يوقّف كنس طرود البيّاعين. تحقّق: التعريف **اتعمل له compile** على القاعدة الرئيسية داخل معاملة `rollback` (ما بقي أثر · التعريف الحيّ لم يتغيّر) + اختبار منطق التجميع/`ready_loaded`/التحديث على صفّين وهميين داخل `rollback`. **ما انشغّلت الدالّة نفسها** (بتنادي الدالّة السحابية وبتبعث إشعارات). بانتظار موافقة المالك للتطبيق، وبعدها نشر S2 (الدالّة السحابية) لأنّ `carriers[n]==='dpd'` بيحتاج رقم الشركة.
- **S2 ✅ منشور (١٩ ك١ ~12:02 UTC، بموافقة المالك):** الدالّة السحابية `gmt-eu-track` v6 ⇐ **v7** (`verify_jwt` بقي true) من `tools/eu/gmt-eu-track/index.ts` كما هو بالمستودع. ملاحظة: النسخة المنشورة السابقة كانت ناقصة معالجة `zips` (A1916 — رمز المستلم البريدي لـDHL)؛ النشر الحالي بيشملها لكن خامدة لأنّ الكنس ما بيبعت `zips` بعد. أوّل دورة كنس بعد النشر (12:04): `err=null · h_err=null · checked=7`. **ما انتجرّب** تسجيل طرد DPD جديد برقم شركته (ما في طرد DPD مسجَّل بعد) — بيظهر أوّل ما يُسجَّل تسليم حقيقي من نافذة «سلّمناها لـDPD».

- **قرار المالك (١٩ ك١) — سؤال ⑧ س٢ «سعر تكت DPD»:** «بدخله على الفاتورة بشحن داخل أوروبا». ⇐ **ما في خانة كلفة جديدة على الشحنة ولا S4**: السعر بيروح بخانة الفاتورة الموجودة «تكاليف نقل $» (`cost_transport` · `purchase.html:687` · بصفّها `data-cst-row` لحالة «مدفوع ولا لأ» الجاهزة) — مو «شحن إلى سوريا» (`cost_shipping`). بند S4 **مغلق بلا كود**. ملاحظة للواجهة (اختياري لاحقاً): تلميح جنب خانة «تكاليف نقل $» لفواتير أوروبا «تكت DPD داخل أوروبا» — بحاجة موافقة لو بدك.

- **توضيح المالك (١٩ ك١):** DPD = **شحن داخلي داخل أوروبا**، وخانة «تكاليف نقل» = نفس خانة الشحن الداخلي داخل الصين (أجور شحن الفاتورة كاملة) — مو «لحدّ الباخرة». نصّ التلميح تعدّل بهالمعنى. و٩٠٪ من مشتريات الأفراد Hermes/DHL ⇒ الافتراض الحالي للرقم ١٤ خانة (Hermes + ⚠️) بيضلّ.
