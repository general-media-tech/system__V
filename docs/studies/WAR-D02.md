# 📝 دراسة WAR-D02 — الكفالة

> الحالة: مراجَعة ✅ — فحص `tools/cc_study_review.py` + مراجعة الجلسة B (B1695)
> البند: رقم الكفالة short_id على الفاتورة/الأوردر · إشعار «انتهت كفالتك» · QR بجانب الباركود
> المصدر: الخطّ٢ ب٦ · §٥-٥ · الحجم: و · الحالة بالخطّة: ⏳

## ① الطلب حرفياً
- **تنبيه:** النصّ المربوط بالبند بالخطّة (س1158 «الخطّة تكون على قدّ دفعة كلّ ٤ ساعات …») **ما إله علاقة** بالكفالة — ربط غلط بالخطّة. وما في رسالة بـ`data/cc_ws/WAR.json` مربوطة بـWAR-D02.
- الجزء ١ (رقم الكفالة على الفاتورة/الأوردر) من الخطّ٢ ب٦ «③ رقم الكفالة (`short_id`) على الفاتورة/الأوردر لربط التتبّع (§١٢ من A0524)» — ضمن طلبات ب٦ (133 … 1038 · 1039 · 1138). أقرب نصّ للمالك: «احتفظ بتاريخ الشراء والفرع والبيانات اللازمة للكفالة … اربطها بالفاتورة ومصدر الشراء» (seq 1038 · م-B1189 بند ٧) · «يعرض الكفالة المرتبطة» (seq 1039 · م-B1190 سابعاً).
- الجزء ٢ «إشعار انتهت كفالتك قريباً» = **اقتراح** بالخطّ٢ §٥ «اقتراحات (لم يطلبها المالك)» بند ٥: «إشعار «انتهت كفالتك قريباً» للزبون (فرصة بيع بطارية/صيانة)».
- الجزء ٣ «QR بجانب الباركود» = **اقتراح** بالخطّ٥ §٥ «اقتراحاتي» بند ٣: ««ملصق القطعة» يطبع QR للكفالة بجانب الباركود (سلسلة: باركود ⇐ كفالة ⇐ IMEI) لقطع الكاميرات».

## ② الموجود اليوم (ملفّ:سطر)
- الكفالة مربوطة بالفاتورة **بالنصّ** `warranties.invoice_no` (بتنكتب من `?inv=` — pos.html:11934 `window.__lastInvNo` = `inv.inv_number || inv.id` :4987) بقاعدة الكفالة المنفصلة `GMT_DB.WARRANTY`.
- قارئ موجود بنفس المفتاح: `cancelWarrantiesForRefund` (pos.html:6759) بيجيب `warranties?invoice_no=eq.<inv_number||id>&status=neq.cancelled&select=short_id,product_name` — يعني الربط فاتورة⇐كفالات بيشتغل.
- تفاصيل الفاتورة المحفوظة بنقطة البيع `openInvDetailModal(invId)` (pos.html:5115): قائمة `#idm-items-list` (:5191) + أزرار `#idm-actions` (:5262: طباعة · «كفالة» `warrantyFromHistory` · مرتجع) — **ما في ذكر للكفالات الصادرة**.
- ملخّص الفاتورة المرتبطة بالأوردر `openLinkedInvoice` (orders.html:10531): `GMTAsk.choose` بنصّ البنود والدفع + خيار «افتحها في نقطة البيع» (:10549) — **ما في كفالات**.
- لوحة الكفالات guarantee_admin.html: إحصاء (:98) · بحث (:105) · جدول `renderAdminTable` (:443) فيه عمود «تنتهي» `formatDate(row.expiry_date)` (:472) — **ما في فلتر «بتخلص قريباً» ولا تذكير**.
- إشعارات الزبون `gmt-cust-push.js` للأوردرات بس (صفحة التتبّع · الزبون بيشترك بجواله) — ما في اشتراك كفالة.
- QR: ملصق الكفالة فيه QR لرابط الكفالة أصلاً (gmt-sticker.js:146 `.qr-section`) · شهادة الكفالة فيها QR (guarantee.html:249 · :507) · ملصقات الباركود الجماعية `gmt-labels.js` بلا QR. وما في «ملصق قطعة» فردي — والمالك صريح: «لا نخصص باركوداً داخلياً مستقلاً لكل قطعة» (seq 1039).

## ③ الفجوة
1. الموظّف اللي فاتح فاتورة محفوظة أو أوردر ما بيعرف إذا انصدرلها كفالة ولا بيقدر يفتحها ⇒ لازم سطر «🛡️ كفالات هالفاتورة» برقمها ورابطها (قراءة فقط).
2. تذكير انتهاء الكفالة: ما في أيّ أداة — وهو اقتراح مو طلب ⇒ بدّه موافقة.
3. QR «ملصق القطعة»: بيتعارض مع قاعدة المالك (لا هوية/باركود لكلّ قطعة بالمخزون) — والـQR موجود أصلاً على ملصق الكفالة ⇒ بدّه قرار.

## ④ حالات المستعمل والحالات الطرفية
- كاشير بنقطة البيع (موبايل/لابتوب) بيفتح فاتورة قديمة من السجلّ ⇐ بيشوف الكفالات.
- موظّف الأوردرات بيفتح «بطاقة الفاتورة المرتبطة» ⇐ بيفتح الكفالة مباشرة.
- فاتورة بلا كفالة ⇐ ولا شي (بلا سطر فاضي).
- فاتورة فيها ٣ كفالات (٣ قطع) ⇐ ٣ سطور.
- كفالة ملغاة (مرتجع) ⇐ تنعرض «ملغاة» مو تختفي (P2).
- قاعدة الكفالة واقفة/بطيئة ⇐ النافذة ما بتتأخّر (الجلب بالخلفية · فشل = بلا سطر).
- فاتورة مرتجع ⇐ ما بنجيب كفالات (المرتجع إله رقمه).
- بيانات قديمة: كفالات `invoice_no` فيها رقم بصيغة تانية (مثلاً id بدل inv_number) ⇐ منجرّب المفتاحين.

## ⑤ خريطة الأثر
- قرّاء `warranties.invoice_no`: pos.html:6764 (إلغاء بالمرتجع) · gmt-refund.js (أوردرات) · المراحل الجديدة a/b (قراءة).
- ما في كاتب جديد. ما في عمود جديد (`short_id` موجود — tools/catalog/warranty_move_to_main.sql:18).
- pos.html وorders.html **ملفّات أداة A** ⇒ تعديل الأسطر اللازمة بس (نفس سياسة WAR-D01a/d).
- بعد WAR-F01 (نقل الكفالات للرئيسية) `GMT_DB.WARRANTY` بيتغيّر مصدره بس الكود نفسه.

## ⑥ الخطّة بمراحل
1. `WAR-D02a` — نقطة البيع: «🛡️ كفالات هالفاتورة» بنافذة تفاصيل الفاتورة المحفوظة (رقم · منتج · انتهاء · حالة · فتح).
2. `WAR-D02b` — الأوردرات: الكفالات بملخّص الفاتورة المرتبطة + زرّ «🛡️ افتح الكفالة».
3. `WAR-D02c` — لوحة الكفالات: فلتر «⏳ بتخلص خلال ٣٠ يوم» + «📲 ذكّر الزبون» (واتساب يدوي) — **ناطر ⑧ س١** (اقتراح مو طلب).
4. `WAR-D02d` — 🧠 للجلسة: إشعار آلي للزبون قبل انتهاء الكفالة (خادم + اشتراك).
5. `WAR-D02e` — 🧠 للجلسة: QR بجانب الباركود — ناطر ⑧ س٢.

## ⑦ مواصفات المراحل (صيغة الحزمة)

### WAR-D02a
- العنوان: تعديل — نافذة تفاصيل الفاتورة المحفوظة بنقطة البيع بتعرض «🛡️ كفالات هالفاتورة» برقمها ورابطها
- كلام المالك: «يعرض الكفالة المرتبطة.» (seq 1039 · م-B1190 سابعاً) · «اربطها بالفاتورة» (seq 1038 · م-B1189 بند ٧)
- الملفّات: pos.html
- للقراءة: guarantee.html · tests/harness/t_serial_warranty.js
- الوضع الحالي: `openInvDetailModal(invId)` (pos.html:5115) — `inv` من `allHistoryInvoices` · `isRefund` (:5119). القالب فيه `<div style="…">🛒 المنتجات</div>` ثمّ `<div id="idm-items-list" …>…</div>` (:5190-5193). بعدها جلب البنود بـtry/catch (:5203-5260) ثمّ `const actEl = document.getElementById('idm-actions');` (:5262). نفس طريقة الوصول لقاعدة الكفالة موجودة بـ`cancelWarrantiesForRefund` (:6761-6764): `const W = window.GMT_DB && GMT_DB.WARRANTY;` وheaders `{ apikey: W.key, Authorization: 'Bearer ' + W.key }`. `escH` موجودة بالملفّ.
- للجلسة: لا
- الحجم: ص
- الخطوات:
  1. بالقالب، مباشرة بعد إغلاق `#idm-items-list` (:5193) زيد: `<div id="idm-warr"></div>`.
  2. زيد دالّة على مستوى الملفّ (جنب `cancelWarrantiesForRefund`):
     ```
     async function idmFillWarranties(inv) {
       const box = document.getElementById('idm-warr'); if (!box) return;
       const W = window.GMT_DB && GMT_DB.WARRANTY; if (!W || !W.url) return;
       const keys = [inv.inv_number, inv.id].filter(v => v != null && String(v).trim() !== '').map(v => String(v).trim());
       if (!keys.length) return;
       const h = { apikey: W.key, Authorization: 'Bearer ' + W.key };
       let rows = [];
       try {
         const q = keys.length > 1 ? 'invoice_no=in.(' + keys.map(encodeURIComponent).join(',') + ')' : 'invoice_no=eq.' + encodeURIComponent(keys[0]);
         const r = await fetch(W.url + '/rest/v1/warranties?' + q + '&select=short_id,product_name,serial_no,expiry_date,status&order=created_at.asc&limit=20', { headers: h });
         rows = r.ok ? (await r.json()) || [] : [];
       } catch (_) { rows = []; }
       if (!rows.length || !document.body.contains(box)) return;
       const d = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? (+m[3]) + '/' + (+m[2]) + '/' + m[1] : '—'; };
       box.innerHTML = '<div style="font-size:11px;font-weight:800;color:var(--text3);margin-bottom:6px;">🛡️ كفالات هالفاتورة</div>' +
         '<div style="background:#f8fafc;border-radius:8px;border:1px solid #e5e7eb;margin-bottom:12px;">' +
         rows.map((w, i) => '<div style="display:flex;align-items:center;gap:8px;padding:8px 12px;' + (i ? 'border-top:1px solid #e5e7eb;' : '') + '">' +
           '<div style="flex:1;min-width:0;font-size:12px;"><b dir="ltr">' + escH(w.short_id || '—') + '</b> · ' + escH(w.product_name || '') +
           (w.serial_no ? ' · <span dir="ltr" style="font-size:10.5px;color:#475569">' + escH(w.serial_no) + '</span>' : '') +
           '<div style="font-size:10.5px;color:var(--text3);">' + (w.status === 'cancelled' ? '<b style="color:#b91c1c">ملغاة</b>' : 'فعّالة') + ' · تنتهي ' + d(w.expiry_date) + '</div></div>' +
           (w.short_id ? '<a href="guarantee.html?w=' + encodeURIComponent(w.short_id) + '" target="_blank" rel="noopener" style="font-size:11.5px;font-weight:800;border:1.5px solid var(--border);border-radius:8px;padding:6px 10px;text-decoration:none;color:var(--text);white-space:nowrap">فتح</a>' : '') +
           '</div>').join('') + '</div>';
     }
     ```
  3. بـ`openInvDetailModal` مباشرة قبل `const actEl = …` (:5262): `if (!isRefund) idmFillWarranties(inv);` (بلا `await`).
- ممنوع:
  - لا تكتب بأيّ قاعدة · لا `select=*` على `warranties` (فيها صور التوقيع).
  - لا تلمس حساب العمولة ولا البنود ولا أزرار `#idm-actions`.
  - لا تعرض جوال الزبون.
- القبول:
  - فاتورة انصدرلها كفالة ⇐ تحت «🛒 المنتجات» قسم «🛡️ كفالات هالفاتورة» فيه رقم الكفالة والمنتج و«فعّالة · تنتهي d/m/yyyy» وزرّ «فتح» بيفتح الشهادة بتبويب جديد.
  - كفالة ملغاة ⇐ «ملغاة» بالأحمر (ما بتختفي).
  - فاتورة بلا كفالة أو قاعدة الكفالة واقفة ⇐ ولا شي ظاهر، والنافذة بتفتح بنفس السرعة.
  - فاتورة مرتجع ⇐ ما في قسم.
  - `node tests/harness/t_serial_warranty.js` و`node tests/harness/t_pos_e2e.js` بينجحوا.
- المزالق:
  - الملفّ من أدوات الجلسة A — عدّل الأسطر اللازمة بس (الدمج الثلاثي بيحمي شغلهم).
  - النافذة ممكن تتسكّر قبل ما يرجع الجلب ⇒ الفحص `document.body.contains(box)` مقصود.
  - `in.(…)` لقيم فيها مسافة أو فاصلة بيخرب — `inv_number` متل `S-77`؛ إذا فيه رموز غريبة القيمة بتتشفّر بـ`encodeURIComponent`.
  - ينفَّذ بالتسلسل مع WAR-D01a/WAR-D01e (نفس الملفّ) — مو بالتوازي.

### WAR-D02b
- العنوان: تعديل — ملخّص الفاتورة المرتبطة بالأوردر بيذكر الكفالات + زرّ «🛡️ افتح الكفالة»
- كلام المالك: «يعرض الكفالة المرتبطة.» (seq 1039 · م-B1190 سابعاً) · قبول الخطّة: «الأوردر يفتح كفالته»
- الملفّات: orders.html
- للقراءة: pos.html · gmt-ask.js
- الوضع الحالي: `window.openLinkedInvoice` (orders.html:10531): بيجيب `inv` ثمّ `items` (:10537-10538)، بيبني `lines` (:10542) ثمّ `const k = await GMTAsk.choose(<نصّ>, { title: 'فاتورة #…', choices: [{ k: 'pos', t: 'افتحها في نقطة البيع — طباعة · كفالة · مرتجع', pri: 1 }, { k: 'x', t: 'إغلاق' }] });` (:10544-10549) ثمّ `if (k === 'pos') location.href = …` (:10550). `GMTAsk.choose` بترجع `k` أو null (gmt-ask.js:290).
- للجلسة: لا
- الحجم: ص
- الخطوات:
  1. بعد جلب `items` (جوّا نفس الـtry :10536-10539 أو try جديد بعده) زيد جلب الكفالات بنفس مفتاحي WAR-D02a: `const W = window.GMT_DB && GMT_DB.WARRANTY; let wr = [];` ⇐ إذا `W && W.url && inv` ⇐ `fetch(W.url + '/rest/v1/warranties?invoice_no=in.(' + [inv.inv_number, inv.id].filter(v => v != null && String(v) !== '').map(v => encodeURIComponent(String(v))).join(',') + ')&select=short_id,product_name,expiry_date,status&order=created_at.asc&limit=10', { headers: { apikey: W.key, Authorization: 'Bearer ' + W.key } })` ⇐ ok ⇐ `wr = await r.json() || []` · أيّ فشل ⇐ `wr = []` (catch).
  2. بآخر نصّ `GMTAsk.choose` (بعد `'\n\nالبنود:\n' + lines`) زيد: `+ (wr.length ? '\n\n🛡️ الكفالات:\n' + wr.map(w => '• ' + (w.short_id || '—') + ' — ' + (w.product_name || '') + ' — تنتهي ' + String(w.expiry_date || '—').slice(0, 10) + (w.status === 'cancelled' ? ' (ملغاة)' : '')).join('\n') : '')`.
  3. الخيارات: بين `pos` و`x` زيد لأوّل ٣ كفالات فيها `short_id`: `{ k: 'w:' + w.short_id, t: '🛡️ افتح الكفالة ' + w.short_id }`.
  4. بعد سطر `if (k === 'pos') …` زيد: `if (k && String(k).indexOf('w:') === 0) window.open('guarantee.html?w=' + encodeURIComponent(String(k).slice(2)), '_blank');`
- ممنوع:
  - لا تغيّر زرّ «افتحها في نقطة البيع» ولا المبالغ ولا الروابط الموجودة.
  - لا HTML جوّا نصّ `GMTAsk.choose` (نصّ عادي).
  - لا كتابة بأيّ قاعدة.
- القبول:
  - أوردر مربوط بفاتورة إلها كفالة ⇐ بالملخّص «🛡️ الكفالات:» وتحتها السطر، وزرّ «🛡️ افتح الكفالة W-…» بيفتح الشهادة بتبويب جديد.
  - بلا كفالات أو قاعدة الكفالة واقفة ⇐ الملخّص متل قبل بالضبط (خياران).
  - `node tests/harness/t_orders1_card.js` و`node tests/harness/t_all_buttons.js` بينجحوا.
- المزالق:
  - الملفّ من أدوات الجلسة A — عدّل الأسطر اللازمة بس.
  - `inv.id` رقم — حوّله لنصّ قبل `encodeURIComponent`.
  - `t_all_buttons`/لقطة الأزرار (P27): الخيارات جوّا `GMTAsk` مو أزرار صفحة — ما لازم تتأثّر؛ إذا فشلت، لا تعدّل اللقطة — بلّغ.

### WAR-D02c
- العنوان: بناء صغير — لوحة الكفالات: «⏳ بتخلص خلال ٣٠ يوم» + «📲 ذكّر الزبون» (رسالة واتساب جاهزة)
- كلام المالك: — (اقتراح الخطّ٢ §٥ بند ٥ «إشعار انتهت كفالتك قريباً … فرصة بيع بطارية/صيانة» — **مو طلب مالك**)
- الملفّات: guarantee_admin.html
- للقراءة: gmt-core.js · gmt-oplog.js · tests/harness/t_warranty.js
- الوضع الحالي: شريط البحث (guarantee_admin.html:104-107): `#adminSearch` + زرّ 🔍. `renderAdminTable(rows, term)` (:443) — `term` بيطلّع شريط «نتائج البحث عن «…» — n كفالة» (:450). `_allRows` (:390). `getWarrantyViewUrl()` (:430) بيرجّع `'guarantee.html'` أو المحفوظ. عمود الإجراءات (:475). `GMTPhone.wa(p)` بـgmt-core.js:1047 (بيحوّل جوال سوري لصيغة واتساب). الجوال بالصفّ `row.phone_no`.
- للجلسة: ناطر قرار المالك ⑧ س١ (اقتراح مو طلب) — المواصفة جاهزة، بتتحوّل «لا» بعد الموافقة
- الحجم: ص
- منجز: ✅ ملغى بقرار المالك (B1971 — «لا مافي داعي نذكّره · لا QR»)
- الخطوات:
  1. بشريط البحث (:104-107) بعد زرّ 🔍 زيد: `<button type="button" onclick="showExpiringSoon()" class="bg-white border border-gray-300 text-gray-800 px-3 py-2 rounded text-sm font-bold hover:bg-gray-50">⏳ بتخلص خلال ٣٠ يوم</button>`.
  2. دالّة `showExpiringSoon()`: `const today = (window.GMTClock && GMTClock.today) ? GMTClock.today() : new Date().toISOString().slice(0, 10);` · `const lim = new Date(today + 'T00:00:00Z'); lim.setUTCDate(lim.getUTCDate() + 30); const limS = lim.toISOString().slice(0, 10);` · `const rows = _allRows.filter(r => r.status !== 'cancelled' && r.expiry_date && String(r.expiry_date).slice(0, 10) >= today && String(r.expiry_date).slice(0, 10) <= limS).sort((a, b) => String(a.expiry_date).localeCompare(String(b.expiry_date)));` ⇐ `renderAdminTable(rows, 'بتخلص خلال ٣٠ يوم')` (فاضي ⇐ نفس `renderEmpty(true)` الموجود).
  3. بعمود الإجراءات (:475) زيد زرّ لكلّ صفّ **فعّال** تاريخ انتهائه ضمن الـ٣٠ يوم (نفس الشرط) وفيه `phone_no` و`short_id`: `<a href="…" target="_blank" rel="noopener" onclick="warRemindLog('${esc(row.short_id)}')" class="text-xs bg-green-100 hover:bg-green-200 text-green-800 font-bold px-2 py-1 rounded">📲 ذكّر الزبون</a>` حيث الرابط `'https://wa.me/' + GMTPhone.wa(row.phone_no) + '?text=' + encodeURIComponent(msg)` و`msg` (فصحى رسمية لأنها للزبون، بلا إيموجي):
     `'مرحباً ' + (row.customer_name || '') + '،\nنودّ إعلامكم بأنّ كفالة ' + (row.product_name || 'جهازكم') + ' (رقم الكفالة ' + row.short_id + ') تنتهي بتاريخ ' + formatDate(row.expiry_date) + '.\nلعرض شهادة الكفالة: ' + new URL(getWarrantyViewUrl() + '?w=' + encodeURIComponent(row.short_id), location.href).href + '\nGeneral Media Tech'`
  4. `function warRemindLog(sid) { try { if (window.GMTOpLog && GMTOpLog.log) GMTOpLog.log({ action: 'update:warranties', entity: 'warranties', entityId: sid, entityName: 'كفالة ' + sid, field: 'تذكير انتهاء الكفالة (واتساب)', newValue: 'انبعت تذكير' }); } catch (_) {} }`
- ممنوع:
  - لا إرسال آلي ولا جدولة (التذكير يدوي بكبسة).
  - لا رقم جوال مكتوب بالكود · لا كتابة بقاعدة الكفالة.
  - لا عروض/أسعار بالرسالة (المالك ما قرّر محتوى بيعي).
- القبول:
  - «⏳ بتخلص خلال ٣٠ يوم» ⇐ الجدول بيعرض الفعّالة اللي بتنتهي من اليوم لـ٣٠ يوم، الأقرب انتهاءً فوق، مع شريط «نتائج البحث عن «بتخلص خلال ٣٠ يوم»» وزرّ الرجوع للكلّ الموجود.
  - صفّ منهن فيه جوال ⇐ «📲 ذكّر الزبون» بيفتح واتساب بالرسالة معبّاية؛ صفّ بلا جوال ⇐ ما في زرّ.
  - كفالة ملغاة أو منتهية أو بعد ٣١ يوم ⇐ ما بتطلع بالفلتر ولا إلها زرّ.
  - بعد الكبس ⇐ سطر «تذكير انتهاء الكفالة (واتساب)» بسجلّ الكفالة (WAR-F03b).
  - موبايل 390 بلا تمرير أفقي للصفحة · `node tests/harness/t_warranty.js` بينجح.
- المزالق:
  - `expiry_date` ممكن يرجع `YYYY-MM-DD` أو timestamp ⇒ المقارنة على أوّل ١٠ حروف.
  - `esc` محلّية جوّا `renderAdminTable` (:447) — استعملها هناك؛ الرسالة بتتشفّر بـ`encodeURIComponent` مش `esc`.
  - `GMTPhone.wa` بترجّع `''` لجوال فاضي ⇒ تحقّق قبل ما ترسم الزرّ.

### WAR-D02d
- العنوان: 🧠 للجلسة — إشعار آلي للزبون قبل انتهاء كفالته
- كلام المالك: — (اقتراح الخطّ٢ §٥ بند ٥)
- الملفّات: gmt-cust-push.js · guarantee.html
- للقراءة: tools/push/04_all_events.sql
- الوضع الحالي: `gmt-cust-push.js` بيشترك برقم الأوردر/الجوال من صفحة التتبّع بس، ودالّة الخادم `customer-push`؛ ما في اشتراك من شهادة الكفالة ولا مهمّة مجدولة.
- للجلسة: قاعدة/خادم — مهمّة مجدولة + اشتراك جديد + ناطر ⑧ س١
- الحجم: و
- منجز: ✅ ملغى بقرار المالك (B1971 — «لا مافي داعي نذكّره · لا QR»)
- الخطوات:
  1. بعد موافقة ⑧ س١: زرّ «🔔 ذكّرني قبل انتهاء كفالتي» بشهادة الكفالة (فصحى) ⇐ اشتراك بجوال الكفالة ⇐ مهمّة يومية بالخادم بتبعت قبل ٣٠ يوم (اقتراح SQL/دالّة نصّي).
- ممنوع:
  - أيّ تنفيذ قبل الموافقة.
- القبول:
  - زبون مشترك ⇐ إشعار واحد قبل ٣٠ يوم.
- المزالق:
  - الكفالات بقاعدة منفصلة لحدّ WAR-F01 ⇐ نفّذ بعده.

### WAR-D02e
- العنوان: 🧠 للجلسة — «QR بجانب الباركود» (ملصق القطعة)
- كلام المالك: — (اقتراح الخطّ٥ §٥ بند ٣) · وتعارض محتمل مع «لا نخصص باركوداً داخلياً مستقلاً لكل قطعة» (seq 1039)
- الملفّات: gmt-labels.js · gmt-sticker.js
- للقراءة: labels.html
- الوضع الحالي: ملصق الكفالة فيه QR لرابطها أصلاً (gmt-sticker.js:146) · ملصقات الصنف الجماعية (gmt-labels.js) بلا QR وما في ملصق لكلّ قطعة.
- للجلسة: ناطر قرار المالك ⑧ س٢
- الحجم: ص
- منجز: ✅ ملغى بقرار المالك (B1971 — «لا مافي داعي نذكّره · لا QR»)
- الخطوات:
  1. حسب الجواب: (أ) إلغاء الجزء (الـQR موجود على ملصق الكفالة) · أو (ب) سطر QR صغير لرابط الكفالة على **ملصق الكفالة** فقط جنب الرقم التسلسلي — بدون أيّ ملصق قطعة بالمخزون.
- ممنوع:
  - ملصق/باركود لكلّ قطعة بالمخزون (seq 1039).
- القبول:
  - قرار مكتوب بالخطّة.
- المزالق:
  - شكل ملصق الكفالة محميّ بطلب المالك «رجّعه مثل القديم حرفياً» (WAR-F02) ⇒ أيّ تعديل عليه بعد WAR-F02.

## ⑧ أسئلة للمالك
- س١: تذكير «كفالتك قرّبت تخلص» للزبون (اقتراح منّا مو طلبك) — بدّك ياه؟ (أ) يدوي: زرّ «📲 ذكّر الزبون» بلوحة الكفالات بيفتح واتساب برسالة جاهزة (WAR-D02c) · (ب) آلي: إشعار على جوال الزبون قبل ٣٠ يوم إذا اشترك من شهادته (WAR-D02d، أكبر).
- س٢: «QR جنب الباركود» (اقتراح منّا): (أ) نلغيه — الـQR موجود أصلاً على ملصق الكفالة · (ب) نزيده بس على ملصق الكفالة جنب الرقم التسلسلي (بلا أيّ ملصق قطعة بالمخزون).

## ⑨ المخاطر
- **مال/مخزون:** صفر بكلّ المراحل النظيفة (قراءة فقط).
- **خصوصيّة:** a/b ما بيجيبوا جوال ولا توقيع (أعمدة محدّدة)؛ c بيستعمل جوال الكفالة جوّا لوحة الأدمن بس.
- **القاعدة:** ولا عمود/جدول جديد؛ `short_id` موجود.
- **بيانات قديمة:** كفالات `invoice_no` فيها id بدل الرقم ⇐ منجرّب المفتاحين؛ كفالات بلا `invoice_no` ما بتنربط (مقبول).
- **ربط غلط بالخطّة:** النصّ «س1158» المربوط بالبند ما إله علاقة — لازم ينصلح بتفصيل البند بالخطّة (للجلسة).
- **ملفّات أداة A:** a بـpos.html وb بـorders.html ⇒ تعديل نقطي + بالتسلسل مع WAR-D01a/d/e.
