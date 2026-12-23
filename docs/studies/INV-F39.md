# 📝 دراسة INV-F39 — الجرد — الأرقام التسلسلية

> الحالة: مراجَعة ✅ (جلسة الدراسات · ٢١ ك١ — أمر المالك «ادرسهم وجهزهم» · قياس بالكود (ملفّ:سطر ±٣٠)) ⇐ المراحل بصيغة الحزمة بقسم ⑦
> البند: 🔢 إدخال أرقام IMEI/S-N عند الشراء/الاستلام (كتابة · سكنر · كاميرا) + عرضها بتفاصيل سطر الفاتورة وطباعتها + أثر رجعي لمخزون الكاميرات والدرونات
> المصدر: الخطّة `حسب_الأداة.md` INV-F39 (دراسة INV-IMEI ~`:4705`) · NOW-A · الحجم: ك

## ① الطلب حرفياً
«أرقام IMEI/S-N عند الشراء/الاستلام (كتابة · سكنر · كاميرا) + عرضها بتفاصيل سطر الفاتورة وطباعتها + أثر رجعي لمخزون الكاميرات والدرونات» (نصّ الخطّة؛ التفاصيل بدراسة INV-IMEI بـ`حسب_الأداة.md`).

## ② الموجود اليوم (ملفّ:سطر)
- **الأساس:** المحلّل `gmt-serial.js` (parse · Luhn · GS1) · جدول `gmt_serials` (`tools/sql/B0537_serials.sql:7`) · `invoice_items.serials` jsonb (`:6`) · `products.serial_req` · اختبارات `t_serial_pos/parse/formats/scan/label`.
- **الإدخال موجود بنقطة البيع فقط:** `pos.html:8972-9090` (نافذة n/الكمية · منع التكرار · كتابة `gmt_serials` `:9085-9090`) — الأرقام بتنرسل مع بند البيع `:10197` وبتظهر بالملصق `:5548`.
- **INV-F38 (الاعتماد):** DDL مطبَّق (A2184) — أعمدة جديدة بـ`gmt_serials` و`products.maker_barcode` — **الكود ما بيقرأها ولا بيكتبها**.

## ③ الفجوة
- لا إدخال أرقام بالشراء/الاستلام (`purchase.html` · `gmt-scanrecv.js` · `gmt-poreceive.js` · `gmt-basketrecv.js` ⇒ صفر).
- لا كتابة `purchase_invoice_id/purchase_cost/purchased_at` ولا حالة `in_stock`.
- لا عرض/طباعة لأرقام سطر الشراء.
- `gmt_serials` فاضي ⇒ الأثر الرجعي = أرقام المالك (أرشيف خاصّ).

## ④ حالات المستعمل والحالات الطرفية
- منتج `serial_req=both` (درون: جسم + ريموت) ⇒ رقمين/قطعة — بانتظار تحديد الأجهزة.
- كرتونة كاميرا وحيدة ⇒ رقم واحد لكلّ كرتونة.
- لصق ١٠٠ رقم دفعة وحدة · قارئ USB سريع · تكرار رقم بين فاتورتين · IMEI بلا Luhn · S/N نصّ حرّ.
- فاتورة مختومة (`sealed_at`) ⇒ لا تعديل أرقام.

## ⑤ خريطة الأثر
**كتابة:** `purchase.html` (سطر الفاتورة) · `gmt_serials` (الجلسة). **قراءة/عرض:** تفاصيل السطر والطباعة · بطاقة الجهاز (F40) · كلفة القطعة (F41). **اعتماد:** F40 ثم F41 ينتظروا F39d.

## ⑥ الخطّة بمراحل
- F39a مكوّن الإدخال (واجهة) → F39b دمجه بسطر الشراء → F39c العرض والطباعة — **للخارجي**.
- F39d كتابة `gmt_serials` + حفظ DDL · F39e الأثر الرجعي — **للجلسة** (قاعدة/مال).

## ⑦ مواصفات المراحل (صيغة الحزمة)

### INV-F39a
- منجز: ✅ 22 ك١ 2026 (b331)
- العنوان: مكوّن إدخال الأرقام التسلسلية `GMTSerialEntry` (كتابة · سكنر · كاميرا) — واجهة فقط، بلا كتابة قاعدة
- الوضع الحالي: إدخال الأرقام موجود **بنقطة البيع فقط** (`pos.html:8972-9090`) ومكتوب داخل `pos.html` — ما في مكوّن قابل لإعادة الاستعمال بالشراء/الاستلام. المحلّل `gmt-serial.js` جاهز.
- الحجم: و
- للجلسة: لا
- الملفّات: `gmt-serial-entry.js` (جديد) · `tests/harness/t_serial_entry.js` (جديد)
- للقراءة: `pos.html` (نافذة الأرقام `:8972-9090`: n/الكمية · منع التكرار) · `gmt-serial.js` (parse · Luhn · GS1) · `tests/harness/t_serial_pos.js` · `tests/harness/t_serial_scan.js` · `tests/harness/h.js` · `tests/harness/mock.py` · `gmt-salefeed.js`
- الخطوات: ١) نمط UMD كـ`gmt-salefeed.js` · `window.GMTSerialEntry.open` (جديد) `({ product, qty, existing:[{code,kind}], check(code):Promise<{ok,why}> /* اختياري — منع تكرار على مستوى النظام بيوفّره المستدعي (نموذجه `posSerialCheck` `pos.html:8987-8997`: قراءة `gmt_serials` فقط) */, onSave(list:[{code,kind}]) })` · نوع المطلوب `GMTSerial.need(product)` (serial · imei · both) · الأرقام تُحفظ ككائنات `{code, kind}` (نفس صيغة `invoice_items.serials`) مو نصوص · يرجّع الأرقام بالـcallback **بس** (ما بيكتب بالقاعدة) ٢) نافذة `data-gmt-modal` (دستور ٦ي): n/الكمية · حقل كتابة + لصق متعدّد الأسطر · زرّ سكنر (قارئ USB = لوحة المفاتيح) · زرّ كاميرا (يستعمل `GMTScan` إن وُجد، وإلّا يخفي الزرّ) ٣) تحقّق بـ`GMTSerial.parse(raw).candidates` ثمّ `GMTSerial.fits(c, req)` (Luhn للـIMEI) + منع التكرار داخل القائمة + `check(code)` إن وُجد + رسالة عربية لكلّ رفض · قراءة غير واضحة (أكتر من مرشّح/غير `sure`) ⇒ `GMTAsk.choose` كما `posSerialAccept` (`pos.html:8998-9014`) — «لا يُحفظ رقمٌ غير موثوق» ٤) ما يلمس `pos.html` (استخراجها لاحقاً بقرار الجلسة).
- ممنوع: أيّ DDL أو SQL تنفيذي · أيّ كتابة على `gmt_serials` أو `warranties` أو أرقام مالية (كلفة/سعر) · تعديل `sw.js`/`gmt-core.js`/`gmt-config.js` · تفاصيل أمنية/مفاتيح · بيانات زبائن/أرقام حقيقية بالاختبارات (اصطناعية فقط) · تعديل `pos.html` (هذا مكوّن جديد بس)
- القبول: `node tests/harness/t_serial_entry.js` ✔ (متصفّح حقيقي 390 و1366: فتح · لصق ٣ أسطر ⇒ ٣ أرقام · IMEI بـLuhn غلط ⇒ رفض برسالة · تكرار ⇒ رفض · n/الكمية · Escape/رجوع الهاتف يغلق) · `node tests/harness/syntax.js` · `node tests/harness/t_tool_charter.js` (اختبارات المتصفّح: كتابتها شرط تسليمك وتشغيلها عند الجلسة — لا تدّعي نجاحها)
- المزالق: القارئ USB بيكتب الرقم + Enter بسرعة ⇒ لا تعتمد على `change` بس (استعمل `keydown Enter`) · IMEI 15 خانة وS/N نصّ حرّ — `kind` بيحدّد القاعدة · كاميرا بلا HTTPS/إذن ⇒ أخفِ الزرّ ولا تكسر.
### INV-F39b
- منجز: ✅ 22 ك١ 2026 (b331)
- العنوان: إدخال الأرقام بسطر الشراء/الاستلام بـ`purchase.html` — حفظها داخل سطر الفاتورة فقط (`it.serials`)
- الوضع الحالي: ما في أيّ إدخال أرقام بالشراء/الاستلام: grep `serial` بـ`purchase.html` ⇒ صفر عملياً · `gmt-scanrecv.js`/`gmt-poreceive.js`/`gmt-basketrecv.js` كمان صفر. سطر الفاتورة (`items_snapshot` بـ`import_log`) فيه `qty`/`unit_price` وما فيه `serials`.
- الحجم: و
- للجلسة: لا
- الملفّات: `purchase.html` · `tests/harness/t_purchase_serials_ui.js` (جديد)
- للقراءة: `gmt-serial-entry.js` (من F39a — لازم منجز) · `gmt-poitem.js` · `gmt-scanrecv.js` · `gmt-poreceive.js` · `tests/harness/t_prep_report.js` · `tests/harness/h.js` · `tests/harness/mock.py` · `gmt-basketrecv.js` · `t_seal_compile.js`
- الخطوات: ٠) `purchase.html` **ما بيحمّل** `gmt-serial.js` ولا `GMTScan` حالياً (grep `serial` ⇒ صفر): أضف `<script src="gmt-serial.js">` و`<script src="gmt-scan.js">` و`<script src="gmt-serial-entry.js">` بنفس نمط باقي الـ`<script>` (النسخة `?v=` بيرفعها `release.py` — حطّ نفس رقم جيرانها) ١) بكلّ سطر منتج `serial_req != null` (اقرأه من `prods`) زرّ «🔢 أرقام (n/m)» بجانب الكمية (يظهر فقط إذا `GMTSerial.need(prod)` غير فاضي — حمّل عمود `serial_req` مع المنتجات؛ `prods` بـ`purchase.html:1575/1586` بيجيب `products?order=name.asc` كاملة فيجب إنو العمود موجود فيها — تحقّق) ⇒ يفتح `GMTSerialEntry` مع `check` يقرأ `gmt_serials` (كما `posSerialCheck`): رقم مسجَّل أصلاً بحالة `sold` أو لمنتج غير هاد ⇒ رفض بسببه ٢) الأرقام بتنحفظ **داخل سطر الفاتورة** `serials: [{code,kind}]` ضمن نفس حفظ الفاتورة الحالي (نفس `PATCH`/`POST` الموجود — بلا استدعاء جديد ولا عمود جديد). **تحذير:** سطر الفاتورة بيُعاد بناؤه حقلاً حقلاً بعدّة أماكن — لو ما مرّ `serials` من كلّ واحد بيضيع بالحفظ: **بناء السطر:** `purchase.html:2251` (فاتورة فورية) · `:2315` · `:2938` (`_snapAdd` الاستلام) · `:6605` (`_snapCur`) · وفاتورة عادية قرب `:5084` (`coreEntry`) و`saveInvEdits :4559` و`saveInvCloud :6327` (تأكّد بـ`grep -n items_snapshot purchase.html`) · **قراءة السطر للسلّة:** `:1843` و`:2340` (`_raw:i` بيحفظ الأصل بالتعديل لكن اقرأ `serials` للعرض). الاختبار لازم يثبت «أرقام ⇒ حفظ ⇒ إعادة فتح ⇒ باقية» **لكلّ مسار حفظ** (عادية · فورية · استلام) مو مسار واحد ٣) شارة «n/m أرقام» بالسطر وتحذير ناعم (مش مانع) إذا n<m عند الاستلام ٤) ما يكتب `gmt_serials` (مرحلة F39d للجلسة).
- ممنوع: أيّ DDL أو SQL تنفيذي · أيّ كتابة على `gmt_serials` أو `warranties` أو أرقام مالية (كلفة/سعر) · تعديل `sw.js`/`gmt-core.js`/`gmt-config.js` · تفاصيل أمنية/مفاتيح · بيانات زبائن/أرقام حقيقية بالاختبارات (اصطناعية فقط) · تغيير حساب المبالغ/الكلفة/الشحن بالفاتورة · أيّ عمود جديد بـ`import_log`
- القبول: `node tests/harness/t_purchase_serials_ui.js` ✔ (فاتورة بسطر بكمية ٣ ومنتج `serial_req` ⇒ الزرّ ظاهر · إدخال ٣ أرقام ⇒ `it.serials.length===3` بالـPATCH الوهمي · منتج بلا `serial_req` ⇒ ما في زرّ) · `t_prep_report.js` و`t_seal_compile.js` ما انكسروا · `syntax.js` · `t_tool_charter` (اختبارات المتصفّح: كتابتها شرطك وتشغيلها عند الجلسة)
- المزالق: `purchase.html` كبير جداً: ابحث بالأسماء (`grep -n`) لا تقرأه كاملاً · الفاتورة المختومة (`sealed_at`) — لا تفتح الإدخال عليها · لا تغيّر `it.grp` ولا ترتيب الأسطر.
### INV-F39c
- منجز: ✅ 22 ك١ 2026 (t_serial_recv_flow ٢٨)
- العنوان: عرض أرقام الفاتورة بتفاصيل سطر الشراء وبالطباعة (البند ٢٣)
- الوضع الحالي: تفاصيل سطر الشراء = نافذة `gmt-poitem.js` (`open(pid, o)` `:116` — صفوف `kv(…)` قرب `:175`) واللي بيفتحها `purchase.html:1322` بتمرير `line:{ name, qty, unit_price, orig_unit_price, notes, alloc }` — **بدون `serials`**؛ والطباعة = `doPrint()` بـ`purchase.html` (~`:4949`، iframe + `GMTPrintWhenReady` `:4962`). الأرقام (من F39b) ما إلها أيّ عرض.
- الحجم: ص
- للجلسة: لا
- الملفّات: `purchase.html` · `gmt-poitem.js` · `tests/harness/t_purchase_serials_print.js` (جديد)
- للقراءة: `gmt-invoice-tpl.js` (قالب الفاتورة) · `tests/harness/t_prep_report.js` · `tests/harness/h.js`
- الخطوات: ١) `purchase.html:1322`: أضف `serials: it.serials || (it._raw && it._raw.serials) || []` لكائن `line` المُمرَّر لـ`GMTPoItem.open` ٢) `gmt-poitem.js`: بنافذة التفاصيل صفّ `kv("الأرقام", …)` «a · b · c» (من `.code` لكلّ عنصر `{code,kind}` — حتى ١٠ ثمّ «+n») إذا `line.serials.length` ٣) `purchase.html` `doPrint()`: تحت اسم المنتج بصفّ الفاتورة سطر أصغر بنفس الأرقام (ابحث بـ`grep -n "doPrint\|items_snapshot" purchase.html` عن بناء صفوف الطباعة) ٤) سطر بلا `serials` ⇒ لا شي (النسخ القديمة بلا تغيير) ٥) `esc()` قبل الحقن.
- ممنوع: أيّ DDL أو SQL تنفيذي · أيّ كتابة على `gmt_serials` أو `warranties` أو أرقام مالية (كلفة/سعر) · تعديل `sw.js`/`gmt-core.js`/`gmt-config.js` · تفاصيل أمنية/مفاتيح · بيانات زبائن/أرقام حقيقية بالاختبارات (اصطناعية فقط)
- القبول: `node tests/harness/t_purchase_serials_print.js` ✔ (سطر بـ٣ أرقام ⇒ ظاهرة بالتفاصيل وبالطباعة · سطر بلا أرقام ⇒ بلا فرق عن قبل) · `syntax.js` (اختبارات المتصفّح: كتابتها شرطك)
- المزالق: الأرقام نصوص ⇒ `esc()` قبل الحقن بـHTML · IMEI 15 خانة ما بيتكسر بالطباعة (`word-break:break-all`).
### INV-F39d
- منجز: ✅ 22 ك١ 2026 (t_serial_recv_flow ٢٨)
- العنوان: 🧠 كتابة `gmt_serials` عند الاستلام (purchase_invoice_id · purchase_cost · purchased_at · in_stock) + حفظ ملفّ DDL المطبَّق A2184
- الوضع الحالي: **فُتح ٢١ ك١:** وحدة `gmt-serial-receive.js` (نقيّة: `rowsFor` تبني صفوف `gmt_serials` · `classify` · `register` بحقن `io`) + `tests/harness/t_serial_receive.js` (٢٠ تأكيداً ✔) — **منجزة ومنشورة**. الأعمدة جاهزة بالقاعدة (migration A2184 — حفظتُ ملفّه `tools/sql/A2184_inv_imei_maker_barcode.sql`)؛ الفهرس الفريد `gmt_serials_code_uq (code) where status<>'void'` بيمنع التكرار. **الباقي: ربطها بـ`purchase.html`** بعد تسليم INV-F39b (لأنو `serials` لسّا ما بتنكتب بسطر الفاتورة).
- الحجم: و
- للجلسة: نعم — كتابة قاعدة + كلفة القطعة (خطّ أحمر)
- الملفّات: `purchase.html` · `tools/sql/A2184_inv_imei_maker_barcode.sql` (جديد)
- للقراءة: `tools/sql/B0537_serials.sql` · `gmt-serial.js`
- الخطوات: للجلسة بعد دمج F39b: ١) بمساري الاستلام **`markArrived(id)` (`purchase.html:5261`)** و**`executeArrival(s, src, plan)` (`:5489`)** — بعد نجاح نقل المخزون وتحديث `transferred`/`transfer_moved` بالضبط (مو قبله): `const pl = GMTSerialReceive.rowsFor(s, items, { moved, by:'purchases', costOf: l => (_allocOf(l) ?? l.unit_price) })` (الكلفة الواصلة بعد توزيع المصاريف — نفس القيمة اللي بتروح لـ`cost_price` `:4658`) ٢) `await GMTSerialReceive.register(pl.rows, { get: codes => sb("GET", "/rest/v1/gmt_serials?code=in.(…)&status=neq.void&select=code,status,product_id,purchase_invoice_id"), post: rows => sb("POST", "/rest/v1/gmt_serials", rows, { Prefer: "return=minimal" }) })` ٣) النتيجة بتُعرض بسطر بعد الاستلام: «🔢 سُجّلت n رقماً» · تعارض ⇒ «⚠ رقم X مباع/لمنتج تاني — ما انسجّل» (بلا كتابة أيّ رقم من الدفعة) · skipped «partial» ⇒ «أرقام سطر Y تنتظر اكتمال استلامه» ٤) فشل الكتابة **ما بيوقف الاستلام** (المخزون انتقل): زرّ «🔁 سجّل الأرقام» بالفاتورة يعيد المحاولة (idempotent: نفس الفاتورة ⇒ تخطّي) ٥) استلام جزئي (خطر D13 اللي وثّقه المنفّذ): الوحدة بتسجّل بس السطور اللي انرحّلت كمّيتها كاملة؛ إعادة الترحيل لاحقاً بتكمّل الباقي ٦) اختبار متصفّح: فاتورة اصطناعية بـ٢ رقم ⇒ ترحيل ⇒ صفّان بـ`gmt_serials` (mock) · إعادة ترحيل ⇒ بلا تكرار · رقم مباع ⇒ تحذير بلا كتابة.
- ممنوع: مو للخارجي.
- القبول: مراجعة الجلسة + اختبار على نسخة بيانات.
- المزالق: كلفة القطعة = كلفة الفاتورة الموزّعة (PUR-F41: كلفة FO ≈ 120.0833$ للواحدة) — ما بنخمّن.
### INV-F39e
- منجز: ✅ 22 ك١ 2026 (الأداة جاهزة «أجهزة بلا أرقام»؛ المسح الفعلي عند المالك · t_serial_stock ٣٦)
- العنوان: 🧠 الأثر الرجعي: تسجيل أرقام مخزون الكاميرات والدرونات القائم
- الوضع الحالي: `gmt_serials` فاضي اليوم؛ الأرقام الفعلية عند المالك بأرشيف خاصّ (NOW-A).
- الحجم: ك
- للجلسة: نعم — أرقام المالك بأرشيف خاصّ + كتابة قاعدة
- الملفّات: (جلسة)
- الخطوات: للجلسة: أداة استيراد من ملفّ أرقام المالك ⇒ `gmt_serials` بحالة `in_stock` + تقرير فرق (مسجَّل مقابل المخزون).
- ممنوع: مو للخارجي.
- القبول: تقرير فرق + موافقة المالك.
- المزالق: لا تخترع أرقام.

## ⑧ أسئلة للمالك
١) أيّ أجهزة `serial_req=both`؟ (التوصية: الدرون «جسم + ريموت» فقط) ٢) أيّ كاميرا لها رقم الكرتونة وحدها؟ (التوصية: نعتمد رقم الجسم بس) ٣) `imei2` عمود مستقل أو داخل `notes`؟ (التوصية: داخل `notes` الآن بلا DDL) ٤) الأرقام الفعلية للأثر الرجعي — ارفعها/حدّد مكانها.

## ⑨ المخاطر
- **مالي/قاعدة:** كلفة القطعة وكتابة `gmt_serials` ⇒ الجلسة فقط.
- تداخل مع PUR-F41 (توزيع الكلفة) — F39d بعده.
- `purchase.html` ضخم — مراحل F39b/c بتعدّل أماكن محدّدة بالأسماء.
