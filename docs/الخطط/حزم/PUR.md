> 📌 **اقرأ أوّلاً:** [`docs/studies/PUR-D14.md`](../../studies/PUR-D14.md) — الدراسة كاملة (الطلب حرفياً · الموجود · الخريطة). المواصفات أدناه منسوخة من §⑦ بصيغة الحزمة.

# حزمة PUR — للتنفيذ الخارجي (Claude العادي / GPT)

> قاعدة المالك (A1847): المنفّذ الخارجي بياخد بند **كامل** من أوّله لآخره. الجلسة ما بتبني نصّه.
> أربعة بنود صغيرة من «شحنات أوروبا عبر DPD» (PUR-D14): **لا مال · لا كتابة قاعدة · لا DDL**. D14a (عمود handover بالقاعدة) و D14f/g (بيعتمدوا عليه) **ما هنا** — للجلسة بعد موافقة المالك على الـDDL.
> الاختبار الجديد المشترك: `tests/harness/t_pur_d14_handover.js` (D14b بيبنيه؛ البقية بتضيف حالاتها إلو).
> ممنوع بكلّ البنود: أرقام تتبّع/هواتف حقيقية بأيّ ملفّ · لمس `sw.js` أو `gmt-core.js` أو `gmt-config.js` · رفع VERSION.

### PUR-D14b
- العنوان: بناء صغير — دوالّ صافية لقراءة رقم الطرد وشركته من نصّ الإيصال/الباركود
- كلام المالك: «تستفيد من بوت الاوردرات كيف يقرا لي شغلات» (seq 1547 · م-B1638)
- الملفّات: gmt-poship.js
- للقراءة: gmt-receipt.js · gmt-euparcels.js · tests/harness/t_poship_stages.js · `tests/harness/t_pur_d14_handover.js` · `t_poship.js`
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

### PUR-D14c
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

### PUR-D14d
- العنوان: تعديل — تحميل الماسح وقارئ الإيصال بالمشتريات عند الحاجة
- كلام المالك: «تعمل له مسح وقص وكل مزايا الاوردرات وكام سكنر» (seq 1549 · م-B1640)
- الملفّات: gmt-lazylib.js
- للقراءة: gmt-docscan.js · gmt-receipt.js · orders.html · `purchase.html`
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

### PUR-D14e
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
