> 📌 **اقرأ أوّلاً:** [`docs/studies/NOTIF-S01.md`](../../studies/NOTIF-S01.md) (الدراسة: §① الطلبات حرفياً · §② الموجود · §③ الفجوة ف٢/ف٣/ف٤/ف١٥) و[`docs/خريطة_الإشعارات_الكاملة.md`](../../خريطة_الإشعارات_الكاملة.md). المواصفات أدناه بصيغة الحزمة؛ ثلاثة منها (X04 · X05 · X06) منسوخة ومحدَّثة من §⑦ بالدراسة (S01c · S01r · S01d)، والباقي مبنيّ على فحص الكود الحالي.

# حزمة NOTIF — للتنفيذ الخارجي (Claude العادي / GPT)

> قاعدة المالك (A1847): المنفّذ الخارجي بياخد بند **كامل** من أوّله لآخره. الجلسة ما بتبني نصّه.
> سبعة بنود **مستقلّة** عن بعضها (كلّ بند بملفّاته؛ ما في ملفّ مشترك بين بندين): واجهة مركز الإشعارات · تفضيلات الجهاز · نافذة «ينتظرك» · منبثقة الإجراء الحرج · قياس الحملات · اختبار تغطية الأنواع · توثيق الخريطة. **لا مال · لا كتابة قاعدة · لا DDL · لا أسرار · لا توكنات/محادثات تيليغرام.**
> **خارج هالحزمة (للجلسة/المالك):** قنوات تيليغرام المنفصلة (`NOTIF-F01`/`D01`/S01e–k) · واتساب/Push خارجي (`D02`/S01q) · أيّ تغيير على `gmt_notify_rules` أو الدوالّ/التريغرات · جدول تفضيلات المستخدم (`NOTIF-R01` — **ألغاه المالك نهائياً بـseq 810**: «جدول إعدادات لكل مستخدم بالقاعدة: فيه إسكات أي نوع، «المهم فقط»، ساعات هدوء، أيام عطلة، صوت لكل نوع، ومستوى الصوت هاد انساه نهائيا وكملة») ⇒ **ممنوع بكلّ البنود** إضافة: «المهم فقط» · ضبط ساعات الهدوء · اختيار صوت لكلّ نوع · مستوى صوت · أيّام عطلة.
> ممنوع بكلّ البنود: أرقام تتبّع/هواتف/محادثات حقيقية بأيّ ملفّ (المستودع عامّ) · لمس `sw.js` أو `gmt-core.js` أو `gmt-config.js` · رفع VERSION · بطاقة «شو الجديد» · تغيير `?v=` بوسوم `<script>` · تغيير قواعد الإشعارات الليلية (11م–8ص دمشق) · `alert/confirm/prompt` أصلية (`GMTAsk` بدلها).
> علّم كلّ تعديل بتعليق فيه رقم البند: `/* (NOTIF-X01) */`. الاختبار الجديد بصيغة `H = require('./h.js')` (`tests/harness/README.md`) ويُسلَّم مع الملفّات المعدَّلة.
> **ثوابت القبول لكلّ بند:** `node tests/harness/syntax.js` نظيف · الاختبار الجديد ⇒ `ALL PASS` · `node tests/harness/t_notify_kinds.js` ما تغيّر · `node tests/harness/t_tool_charter.js` ما تغيّر. تشغيل الاختبارات الحيّة: `python3 -m http.server 8765 --bind 127.0.0.1 &` ثمّ `python3 tests/harness/mock.py 8197 &` ثمّ `cd tests/harness && node <اختبار>.js`.
> **عقد الملفّات المشتركة بين البنود (لا يتغيّر بأيّ بند):** كتلة `var KINDS = {…}` بـ`مركز_الإشعارات.html` (:86-92) وكتلة `var CUE = {…}` بـ`gmt-push.js` (:16-21) و`tools/push/push_logic.mjs` — بنود X04/X05 بتقراها كنصّ.

### NOTIF-X01
- منجز: ✅ ٢٤ ك١ · b977 (الجلسة G) · `t_notify_all_kinds` · `t_notify_center_view` · `t_push_prefs_ext`
- العنوان: مركز الإشعارات — تجميع بالأيّام (اليوم · أمس · تاريخ) + فلتر أهمّية (الكلّ · مهم فأعلى · حرج فقط) + عدّاد نتائج + إتاحة التبويبات
- كلام المالك: «Notification Center Page: سجل كامل مع بحث وتصفية وأرشفة» · «Notification Bell: عدد غير المقروء · آخر الإشعارات · تصنيف · الوقت · فتح التفاصيل · تحديد الكل كمقروء» (seq 803 · م-B0957 · §سادساً) · «حتى لو نحن خارجين الاشعار يجينا» (seq 802)
- الملفّات: مركز_الإشعارات.html · tests/harness/t_notify_center_view.js (جديد)
- للقراءة: gmt-inbox.js (`list` :152 · `act` :154 — **لا تعدّله**) · tests/harness/t_inbox_center.js (القالب: `server()` :5-29 · الفتح :33-45) · docs/دستور_الأداة_الجديدة.md (الأحدث فوق · بحث واحد) · `t_inbox_sound.js`
- الوضع الحالي: `مركز_الإشعارات.html`: التبويبات `.tabs` :68-73 (بلا `role="tab"` ولا `aria-selected`) · شريط البحث `.bar` :74-78 · `row(x)` :116-124 (يحمل `x.p` = ١ عادي/٢ مهم/٣ حرج و`x.at` ISO و`x.read`) · `render()` :125-128 · `load()` :129-135 (يستدعي `GMTInbox.list({box,q,kind,before,limit:50})`) · معالج التبويبات :138-142. القائمة مسطّحة بلا رؤوس أيّام، ولا فلتر أهمّية، ولا سطر عدد.
- للجلسة: لا
- الحجم: و
- الخطوات:
  1. **فلتر الأهمّية:** تحت `.bar` (بعد :78) أضف `<div class="chips" id="prs" role="group" aria-label="الأهمّية">` بثلاثة أزرار `button.tab[type=button]` (نفس شكل `.tab`) `data-p="0"` «كلّ الأهمّيات» (الافتراضي `.on`) · `data-p="2"` «مهم فأعلى» · `data-p="3"` «حرج فقط». متغيّر `pmin = 0` بأعلى السكربت. النقر يغيّر `pmin` ويبدّل `.on` و`aria-pressed` ثمّ `render()` فقط (**بلا طلب شبكة جديد ولا حقل جديد بطلب `GMTInbox.list`** — الفلتر على `items` المحمَّلة). الفلتر `items.filter(x => (x.p || 1) >= pmin)`. يبقى الفلتر عند تبديل التبويبات.
  2. **رؤوس الأيّام:** بـ`render()` جمّع النتائج (المرتّبة أصلاً الأحدث فوق) بمفتاح اليوم **بتوقيت دمشق**: `dayKey(iso)` = `new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Damascus',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(iso))` (داخل `try/catch` ⇐ `String(iso).slice(0,10)`). `today()` = `window.GMTClock && GMTClock.today ? GMTClock.today() : dayKey(new Date())`. قبل أوّل عنصر بكلّ يوم أدخل `<div class="dh" data-day="YYYY-MM-DD">…</div>`: النصّ «اليوم» إذا المفتاح = `today()` · «أمس» إذا = اليوم −١ (احسبه: `dayKey(new Date(new Date(today()+'T12:00:00+03:00') - 864e5))`) · غير ذلك `new Date(k+'T12:00:00+03:00').toLocaleDateString('ar-SY-u-nu-latn',{weekday:'long',day:'2-digit',month:'2-digit',timeZone:'Asia/Damascus'})`. CSS: `.dh{padding:6px 14px;background:#f3f4f6;color:var(--mu);font-size:12px;font-weight:800;border-bottom:1px solid var(--line)}`. الرأس **ليس** `.it` (اختبارات `#list .it` الموجودة تعدّ العناصر فقط).
  3. **سطر العدد:** فوق `#list` أضف `<div id="cnt" class="meta" role="status" aria-live="polite"></div>`: بلا فلتر «N إشعار» · مع فلتر «N من M إشعار (حسب الأهمّية)» (M = المحمَّل). فلتر نشط لكنّ النتيجة صفر والمحمَّل > ٠ ⇒ داخل القائمة `<div class="empty">لا إشعارات بهذه الأهمّية ضمن المحمَّل — جرّب «المزيد» أو غيّر الفلتر</div>` (وزرّ «المزيد» يبقى حسب `more`). رسائل الفراغ الموجودة (:126) ما تتغيّر.
  4. **الإتاحة:** كلّ `.tab` (:69-72) يأخذ `role="tab"` و`aria-selected` (`true` للأوّل) ويتبدّل بمعالج النقر :138-142؛ `#list` يأخذ `aria-label="قائمة الإشعارات"`؛ زرّا `.ib` (:118-120) يأخذان `aria-label` = نفس نصّ `title` الحالي.
  5. الاختبار `t_notify_center_view.js` (٣٩٠px موبايل): انسخ `server()` من `t_inbox_center.js:5-29` بخمسة عناصر: (٥) `p:3` اليوم · (٤) `p:2` اليوم · (٣) `p:1` اليوم · (٢) `p:1` أمس الظهر · (١) `p:1` قبل يومين الظهر؛ احسب أوقاتها بتوقيت دمشق: `Date.parse(todayKey + 'T12:00:00+03:00') - n*864e5` (todayKey من `Intl en-CA Asia/Damascus` داخل الاختبار). افتح الصفحة بـ`H.STAFF_INIT + ";localStorage.setItem('gmt_inbox_token','" + 'c'.repeat(64) + "')"` ثمّ `o.ctx.route('**/functions/v1/notify-inbox**', S.handle)` ثمّ `o.pg.reload()` (نفس أسلوب `t_inbox_center.js:60-62`) فتظهر القائمة بلا بوابة كلمة السرّ.
- ممنوع:
  - لا تعدّل كتلة `var KINDS = {…}` (:86-92) · ولا `gmt-inbox.js` · ولا شكل `row()` الموجود (الأزرار `data-a` · `.it[data-id]` · `.dot` · `.bd[data-go]`)
  - لا طلب شبكة جديد · لا حفظ بالقاعدة · لا `localStorage` جديد
  - لا تغيّر ترتيب العناصر (الأحدث فوق) ولا حجم الصفحة (`limit:50`)
- القبول:
  - `node t_notify_center_view.js` ينجح بالفحوص: (أ) رؤوس الأيّام الثلاثة بالترتيب «اليوم» ثمّ «أمس» ثمّ تاريخ، وعدد `.dh` = ٣ و`#list .it` = ٥ (ب) نقر «حرج فقط» ⇒ `.it` = ١ (id 5) ورأس «اليوم» وحده + `#cnt` يحوي «1 من 5» (ج) «مهم فأعلى» ⇒ ٢ (د) فلتر نشط + تبويب «غير المقروء» ⇒ يبقى الفلتر مفعّلاً (`.on`) (هـ) آخر طلب `list` بـ`S.calls` **لا يحوي** مفتاح `p` ولا `pmin` (و) `.tab[aria-selected="true"]` واحد فقط ويتبدّل بالنقر (ز) `document.documentElement.scrollWidth <= innerWidth` عند ٣٩٠px (ح) لا أخطاء JS
  - `node t_inbox_center.js` (١٣ فحص) · `node t_inbox_sound.js` بلا تغيّر
- المزالق:
  - `.it:last-child{border-bottom:0}` (:42): الرأس داخل `.list` — تأكّد أنّ آخر عنصر بالقائمة يبقى `.it` (لا تضف رأساً بعد آخر عنصر).
  - `x.at` ممكن يجي بلا منطقة زمنيّة من الـmock ⇒ `new Date(iso)` يفهمه محلّياً؛ بالاختبار أعطِه `toISOString()` دايماً.
  - `toLocaleDateString` بـ`ar-SY` ممكن يطلّع أرقاماً هنديّة بدون `-u-nu-latn` — اترك الوسم.
  - الليل: لا علاقة لهالبند بقواعد الإرسال الليلية؛ لا تعرض شي عن «ساعات الهدوء» هون.

### NOTIF-X02
- منجز: ✅ ٢٤ ك١ · b977 (الجلسة G) · `t_notify_all_kinds` · `t_notify_center_view` · `t_push_prefs_ext`
- العنوان: لوحة تفضيلات الجهاز (`GMTPush.openPanel`) — رجوع الهاتف/Esc/إتاحة + مفتاحان للأنواع التي بلا مجموعة + «فعّل الكلّ» + سطر ساعات الهدوء (عرض فقط)
- كلام المالك: «ادرس دراسه كامله عن كل شيء يجب ان نضع له اشعارا بحيث حتى لو نحن خارجين الاشعار يجينا» (seq 802) · «لا يُسمح بتعطيل التنبيهات الأمنية/الإدارية الإلزامية» (seq 803 §سابعاً) · «كلّ أداة بنعملها بنرجع نحسّنها بنفس النمط … حطّه كدستور» (seq B1117 — `t_tool_charter.js:1`) · ⚠️ ما يُلغيه: seq 810 (انظر أعلى الحزمة)
- الملفّات: gmt-push.js · tests/harness/t_push_prefs_ext.js (جديد)
- للقراءة: tools/push/push_logic.mjs (`GROUP` :27 · `wants` :137 · `isQuiet` :127 · `isHigh` :138 — **لا تعدّله**) · tests/harness/t_push_ui.js (`STUB` :4-12 · التفعيل :16-24) · gmt-back.js (:5-7 عقد النافذة) · docs/studies/NOTIF-S01.md §③ ف٢ · `pos.html` · `t_push_sw.js` · `t_push_pos.js`
- الوضع الحالي: `gmt-push.js`: `KINDS` (٩ مجموعات) :14-15 · `setPref(kind,on)` :84-87 (طلب `prefs` واحد لكلّ مفتاح) · `openPanel` :109-134: الغلاف `#gmt-push-ov` بلا `data-gmt-modal` ولا `role` ولا Esc، وإغلاقه بـ`ov.remove()` فقط (:122 و:132) ⇒ زرّ رجوع الهاتف يترك الصفحة بدل ما يسكّر اللوحة. ثمانية أنواع بلا مجموعة بـ`GROUP`: `carrier_arrived` `carrier_got` `carrier_returned` `po_arrived` `sales_weekly` `error_new` `error_reopened` `order_stuck` ⇒ **ما في مفتاح بلوحة الجهاز يكتمها** مع إنّ الخادم (`wants`) يقرأ `prefs[<النوع نفسه>] === false`.
- للجلسة: لا
- الحجم: و
- الخطوات:
  1. بعد `KINDS` (:15) أضف `var PSEUDO = [['ship', '🚚 الشحن والمشتريات الواصلة (وصلت لشركة الشحن · استلمتها · مرتجع · شحنة مشتريات)', ['carrier_arrived','carrier_got','carrier_returned','po_arrived']], ['reports', '📊 التقارير الدوريّة (تقرير المبيعات الأسبوعي · أوردرات عالقة)', ['sales_weekly','order_stuck']]];`. **لا** تضف `error_new`/`error_reopened` (تنبيهات أخطاء النظام للأدمن — ما بتنكتم من الواجهة) ولا `test`.
  2. أضف `async function setPrefs(map)` تدمج `map` (مفتاح ⇒ boolean) بـ`prefsOf()` وتحفظ بـ`lsSet('gmt_push_prefs', …)` وترسل **طلب `prefs` واحد** (نفس شكل `setPref` :86 — `endpoint` و`auth` و`prefs` الكاملة). أعد كتابة `setPref(kind,on)` لتستدعي `setPrefs({[kind]: on})` (السلوك والطلب نفسهما). صدّر `setPrefs` بـ`GMTPush = {…}` (:188) دون حذف أيّ مفتاح موجود.
  3. بـ`paint()` (:113) بعد حلقة `KINDS.map` مباشرةً (:119) أضف مربّعات `PSEUDO`: `<label class="tg"><input type="checkbox" data-kg="ship"…>نصّ</label>` — `checked` إذا **لا واحد** من أنواعها `=== false` بـ`prefsOf()`. معالج `change` (قرب :126): `setPrefs` بكلّ أنواع المجموعة بقيمة `i.checked`. **لا تستعمل `data-k`** لها (حتى لا تدخل بحلقة `input[data-k]` الموجودة وبـ`t_push_ui.js`).
  4. زرّ `<button class="go sec" data-all-on>✓ فعّل كلّ الأنواع</button>` يظهر **فقط** إذا يوجد أيّ مفتاح `=== false` بـ`prefsOf()`؛ نقره = `setPrefs` بـ`true` لكلّ مفاتيح `KINDS` وأنواع `PSEUDO` الموجودة بـ`prefsOf()` ثمّ `paint()`. (لا زرّ «أطفئ الكلّ».)
  5. سطر معلومات للقراءة فقط بعد المربّعات: `<p data-quiet>🌙 من الساعة 11 مساءً إلى 8 صباحاً (توقيت دمشق) لا يصلك إلا: أوردر جديد · تأكيد الزبون · فاتورة نقل · محادثة زبون — والباقي يصل صباحاً.</p>` (مطابق لـ`isQuiet`/`isHigh` وللخريطة :11). **بلا أيّ عنصر قابل للتعديل.**
  6. **النافذة:** قبل `doc.body.appendChild(ov)` (:133): `ov.setAttribute('data-gmt-modal','')` · `role="dialog"` · `aria-modal="true"` · `aria-labelledby="gmt-push-h"` (و`id="gmt-push-h"` على `h3` :114). دالّة `closeOv()` ترفع مستمع `keydown` (على `document` بمرحلة الالتقاط) وتعمل `ov.remove()`؛ استعملها بدل `ov.remove()` عند :122 وعند :132؛ `Escape` ⇒ `closeOv()`. الإغلاق بزرّ الرجوع يشتغل لوحده عبر `[data-close]` (gmt-back يضغطه). افتح اللوحة مرّتين ⇒ لا مستمعين مكرّرين (`old.remove()` :111 يمرّ بـ`closeOv` للقديمة).
  7. الاختبار `t_push_prefs_ext.js`: انسخ `STUB` من `t_push_ui.js:4-12` وافتح `pos.html` بـ`H.STAFF_INIT + STUB(true)` (٣٩٠px)، اعترض `**/functions/v1/push-subscribe**` كما بـ`t_push_ui.js:18` واجمع الطلبات، فعّل من `[data-en]`.
- ممنوع:
  - لا تعدّل `KINDS` (النصوص والمفاتيح) ولا `CUE` ولا `status()` ولا `enable()` ولا `disable()` ولا `feed()`
  - لا ملفّ آخر (لا `push_logic.mjs` ولا `sw.js` ولا Edge Function) — مفاتيح الأنواع تُرسَل كما هي والخادم يفهمها أصلاً
  - لا «المهم فقط» · لا ضبط ساعات هدوء · لا صوت/مستوى صوت لكلّ نوع · لا أيّام عطلة (ألغاها المالك seq 810)
  - لا `alert/confirm` أصلية
- القبول:
  - `node t_push_prefs_ext.js` ينجح بالفحوص: (أ) `#gmt-push-ov` يحمل `data-gmt-modal` و`role="dialog"` و`aria-modal="true"` والـid المشار إليه بـ`aria-labelledby` موجود (ب) على حالة نظيفة بلا تفضيلات سابقة: إطفاء `input[data-kg="ship"]` ⇒ **طلب `prefs` واحد** فيه `carrier_arrived` و`carrier_got` و`carrier_returned` و`po_arrived` كلّها `false` ولا يحوي `price` ولا `orders` (ج) إغلاق اللوحة وفتحها ⇒ `ship` غير معلَّم و`reports` معلَّم (د) بعد (ب) يظهر `[data-all-on]`؛ نقره ⇒ طلب `prefs` فيه كلّ المفاتيح `true` و`ship` معلَّم ويختفي الزرّ (هـ) `Escape` على `document` ⇒ تختفي اللوحة؛ فتحها ثمّ `pg.goBack()` ⇒ تختفي والرابط `pg.url()` ما تغيّر (و) `p[data-quiet]` يحوي «11 مساءً» و«8 صباحاً» (ز) لا أخطاء JS
  - `node t_push_ui.js` (كلّه) · `node t_push_sw.js` · `node t_push_pos.js` بلا تغيّر (خصوصاً `input[data-k="price"]` و`input[data-k="sales"]` وطلب `prefs.price === false`)
- المزالق:
  - الأنواع الستّة بمفاتيحها الفرديّة: الخادم `wants()` يفحص `sub.prefs[kind] === false` **أو** `sub.prefs[GROUP[kind] || kind] === false` ⇒ يكفي مفتاح النوع نفسه؛ لا تخترع مفتاح مجموعة جديداً (`ship`/`reports` أسماء واجهة بس ولا تُرسَل).
  - `push-subscribe` يدمج `prefs` (`{...sub.prefs, ...p}`) ⇒ لا تحتاج إرسال الباقي لكن `setPref` الحالي يرسل الكاملة — حافظ على نفس الشكل.
  - `closeOv` لازم تُستدعى من زرّ الإغلاق، وإلّا يعلق مستمع `Escape` ويسكّر نوافذ ثانية.
  - `paint()` يعيد بناء `ov.innerHTML` كلّه بعد كلّ تفعيل/إيقاف ⇒ اربط المعالجات بعد كلّ `paint` كما هو الحال (:122-130).
  - `gmt-push.js` معفى من `t_tool_charter.js` (قائمة `EXEMPT`) — لا تلمس ذلك الاختبار.

### NOTIF-X03
- منجز: ✅ ٢٤ ك١ · b977 (الجلسة G) · `t_notify_all_kinds` · `t_notify_center_view` · `t_push_prefs_ext`
- العنوان: نافذة «ينتظرك» (`GMTNotify.open`) — رجوع الهاتف + Esc + منع الفتح المكرّر + «آخر تحديث» + تعطيل «تحديث» أثناء السؤال + إتاحة
- كلام المالك: «لوحة إشعاراتٍ مركزية لكل حدثٍ في أي ملفّ» (طلب ٩١ — `gmt-notify.js:5`) · «كلّ أداة بنعملها بنرجع نحسّنها بنفس النمط … حطّه كدستور» (seq B1117)
- الملفّات: gmt-notify.js · tests/harness/t_notify_waiting_modal.js (جديد)
- للقراءة: gmt-back.js (:5-7 · `closeEl` :31-37) · tests/harness/t_notify_perm.js (:5-12 نمط فتح `GMTNotify.open()` على `home.html`) · docs/دستور_الأداة_الجديدة.md · `t_home_wait_items.js` · `t_inbound_deeplink.js`
- الوضع الحالي: `open()` `gmt-notify.js:419-473`: ينشئ `div.gn-ov` (:421-422) بلا `data-gmt-modal` ولا `role`؛ `close()` :436-442 (يخزّن `LAST_SEEN_KEY` ويصفّر الشارة ويُزيل العنصر بعد ١٨٠ms) ويُربط بـ`#gn-close` :443 وبالنقر على الخلفيّة :442؛ لا يوجد Esc؛ نقرتان على الزرّ ⇒ طبقتان فوق بعض؛ `fill()` :446-470 يعيد الرسم بلا إشارة وقت ولا يعطّل زرّ التحديث (نقرات متتالية ⇒ استعلامات متراكبة). الملفّ معفى من `t_tool_charter.js` لكن النافذة كاملة الشاشة فعلاً.
- للجلسة: لا
- الحجم: ص
- الخطوات:
  1. أوّل `open()` (قبل `style()` :420): `if (document.querySelector('.gn-ov')) return;`.
  2. بعد إنشاء `ov` وقبل `document.body.appendChild(ov)` (:433): `ov.setAttribute('data-gmt-modal','')` · `role="dialog"` · `aria-modal="true"` · `aria-labelledby="gn-title"` (و`id="gn-title"` على `h3` :425).
  3. زرّ `#gn-close` (:430) يأخذ `data-gmt-close`. عرّف `var closed = false;` وفي أوّل `close()`: `if (closed) return; closed = true;` وأضف `ov._gmtClose = close;` بعد تعريف `close` ورفع مستمع Escape داخلها.
  4. مستمع `keydown` على `document` (مرحلة الالتقاط): `Escape` ⇒ `close()`؛ يُضاف عند الفتح ويُرفع داخل `close()`.
  5. تذييل: أضف `<span class="gn-ts" id="gn-ts" aria-live="polite"></span>` بين زرّي `gn-ft` (:428-431)؛ بنهاية كلّ `fill()` ناجحة اكتب «آخر تحديث HH:MM» بـ`(window.GMTClock && GMTClock.now ? GMTClock.now() : new Date()).toLocaleTimeString('ar-SY-u-nu-latn',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Damascus'})`. CSS بدالّة `style()` (:374-411): `.gn-ts{flex:1;align-self:center;font-size:11.5px;color:#5b6472}`.
  6. بـ`fill()`: أوّلها `ov.querySelector('#gn-refresh').disabled = true` وآخرها (داخل `try/finally`) `disabled = false`. الإغلاق أثناء الاستعلام ⇒ لا خطأ (العناصر ممكن تكون اختفت: افحص `ov.isConnected`).
  7. الاختبار `t_notify_waiting_modal.js`: افتح `home.html` بـ`H.ADMIN_INIT` (٣٩٠px) كما بـ`t_notify_perm.js:5-8` ثمّ `GMTNotify.open()`.
- ممنوع:
  - لا تعدّل `ITEMS` (:70-338) ولا `collect()` ولا `visible()` ولا `mountButton()` ولا `quietCount()` ولا شكل `GMTNotify = {…}` (:549)
  - لا نصوص جديدة للعدّادات · لا طلبات شبكة جديدة · لا إضافة زرّ عائم
  - لا تغيّر ما يعرضه البند (`title`/`why`/`go`) لأيّ عدّاد
- القبول:
  - `node t_notify_waiting_modal.js` ينجح بالفحوص: (أ) `.gn-ov` يحمل `data-gmt-modal` و`role="dialog"` و`aria-modal="true"` و`#gn-title` موجود (ب) استدعاء `GMTNotify.open()` مرّتين متتاليتين ⇒ `document.querySelectorAll('.gn-ov').length === 1` (ج) بعد انتهاء الاستعلام `#gn-ts` نصّه «آخر تحديث» + وقت بصيغة `\d\d:\d\d` (د) **بعد انتهاء الاستعلام الأوّل** (زرّ معطَّل لا يستجيب لـ`click()`): `pg.evaluate(() => { const b = document.getElementById('gn-refresh'); b.click(); return b.disabled; })` ⇒ `true` ثمّ بعد انتهاء الاستعلام `false` (هـ) `Escape` ⇒ تختفي النافذة خلال ٤٠٠ms ويُخزَّن `localStorage.gmt_notify_seen_at` (و) فتحها من جديد ثمّ `pg.goBack()` ⇒ تختفي والرابط ما تغيّر (ز) بعد الإغلاق ضغط `Escape` ثانية لا يُحدث خطأ ولا يغلق شيئاً آخر (ح) لا أخطاء JS
  - `node t_notify_perm.js` · `node t_home_wait_items.js` · `node t_inbound_deeplink.js` بلا تغيّر
- المزالق:
  - `close()` يزيل العنصر بعد ١٨٠ms ⇒ بالاختبار انتظر ≥ ٤٠٠ms قبل فحص الغياب.
  - `fill()` تُستدعى مباشرةً من `open()` (:472) والزرّ معطَّل قبل أن يُرسم — إن جعلت `fill()` ترجع بدري عند `closed` تأكّد أنّ الزرّ لا يبقى معطَّلاً.
  - gmt-back يضغط `[data-gmt-close]` ثمّ (إن لم تُزَل) يرسل Esc اصطناعياً ثمّ `remove()`؛ حارس `closed` يمنع تكرار `paintBadge(0)`.
  - لا تضف `data-gmt-modal` لـ`#gmt-notify-btn` (زرّ الشريط) — النافذة فقط.

### NOTIF-X04
- منجز: ✅ ٢٤ ك١ · b977 (الجلسة G) · `t_notify_all_kinds` · `t_notify_center_view` · `t_push_prefs_ext`
- العنوان: اختبار تغطية — رسالة صالحة وخصوصية سليمة لكلّ نوع إشعار (من جدول `CUE` حيّاً) + حراسة «نوع جديد بلا مجموعة» (S01c)
- كلام المالك: «ادرس دراسه كامله عن كل شيء يجب ان نضع له اشعارا» (seq 802) · «لا ترسل بيانات العملاء أو الطلبات إلى القنوات العامة» (seq 803) · خطّة `NOTIF-F02`: «م٩ اختبارات شاملة» (`docs/الخطط/حسب_الأداة.md` الأداة ١٧) · الدراسة: `NOTIF-S01.md` §③ ف٣
- الملفّات: tests/harness/t_notify_all_kinds.js (جديد — لا غير)
- للقراءة: tools/push/push_logic.mjs (كلّه ١٣٨ سطراً) · tests/harness/t_push_logic.js (القالب النقيّ؛ `import()` :4) · tests/harness/t_notify_kinds.js (:5-12 اقتطاع كتلة `var CUE = {` بـ`indexOf`) · gmt-push.js :16-21 · `home.html` · `orders.html` · `مركز_الإشعارات.html`
- الوضع الحالي: `t_push_logic.js` يغطّي نقل/أوردر/عرض/سعر/نسخة/التوقيت (٥ أنواع من ٤١). `CUE` بـ`gmt-push.js` فيه ٤٢ مفتاحاً (٤١ نوعاً + `test`). **مقيس بالجلسة (٢٠ ك١):** ٣٣ نوعاً لها قالب بـ`buildMessage` · ٨ أنواع بلا قالب تحمل نصّها بنفسها (`t`/`b`/`u`): `carrier_arrived` `carrier_got` `carrier_returned` `po_arrived` `sales_weekly` `error_new` `error_reopened` `order_stuck` · وهي نفسها (مع `test`) بلا مجموعة بـ`GROUP`.
- للجلسة: لا
- الحجم: ص
- الخطوات:
  1. بنية الملفّ كـ`t_push_logic.js`: `let fails=0,pass=0; const ok=(c,m)=>{console.log((c?'  ✔ ':'  ✘ ')+m); if(c)pass++; else fails++;};` ثمّ `(async()=>{ const L = await import('../../tools/push/push_logic.mjs'); … })()` وآخره `console.log(fails?`FAIL ${fails} / ${pass+fails}`:`ALL PASS (${pass})`); process.exit(fails?1:0);`. **لا يحتاج خوادم.**
  2. الأنواع: اقرأ `gmt-push.js` بـ`fs` (المسار `path.join(__dirname,'..','..','gmt-push.js')`)، اقتطع كتلة `var CUE = {` حتى `};` كما بـ`t_notify_kinds.js:7`، واستخرج المفاتيح بـ`/(\w+):\s*'/g`. احذف `test`. افحص: العدد ≥ ٤١ وبلا تكرار.
  3. ثوابت أعلى الملفّ: `SELF_TEXT = ['carrier_arrived','carrier_got','carrier_returned','po_arrived','sales_weekly','error_new','error_reopened','order_stuck']` (تحمل `t/b/u` من الحدث) · `PRICE_OK = ['offer','price','sales_low']` (سعر منتج/مبلغ مبيعات جزء من نصّها المقصود — «سعر المنتج مو بيانات زبون»).
  4. لكلّ نوع: `const bad = { name_customer:'اسمزبون', phone:'0999999999', address:'عنوانزبون', wholesale_price:5, total:123 }` + عيّنة آمنة: للأنواع من `SELF_TEXT` `{t:'عنوان', b:'نصّ', u:'home.html'}` وللباقي `{num:'X-1', qty:2, name:'منتج', n:3, branch:'حلب', from:'حلب', to:'حمص'}`. `s = L.scrub(kind, Object.assign({}, عيّنة, bad))` ثمّ `m = L.buildMessage(kind, [{data:s}], {branch:'homs', ref_id:1})`. تحقّق: (أ) `typeof m.t === 'string' && m.t.length > 0` (ب) `typeof m.b === 'string'` (ج) `/\.html/.test(m.u)` (د) `['low','normal','high'].includes(m.urgency)` و`m.ttl > 0` و`m.topic.length <= 32` (هـ) `JSON.stringify(m)` لا يحوي `اسمزبون` ولا `0999999999` ولا `عنوانزبون` ولا `wholesale`؛ ولا الرقم `123` إلّا للأنواع بـ`PRICE_OK`.
  5. نوع غير معروف `zz_unknown`: بـ`{t:'ع',b:'ب',u:'home.html'}` ⇒ يرجع نفس `t/b/u`؛ بلا `t` ⇒ `m.t === ''` (ثبّت **الموجود**: الرسالة فاضية) — وثّق بتعليق «نوع بلا قالب ولا نصّ ⇒ رسالة فاضية (الخادم يتجاهلها؟ — للجلسة)».
  6. المجموعات: لكلّ نوع بـ`L.GROUP`: `L.wants({prefs:{[L.GROUP[k]]:false}}, k) === false` و`L.wants({prefs:{}}, k) === true`. **حراسة:** `UNGROUPED_KNOWN` = الأنواع الثمانية أعلاه (ثابت بالاختبار بتعليق «TODO 🧠 مجموعة تفضيل»)؛ أيّ نوع من `CUE` (غير `test`) ليس بـ`L.GROUP` وليس بـ`UNGROUPED_KNOWN` ⇒ **FAIL** باسم النوع. نوع من `UNGROUPED_KNOWN` صار بـ`GROUP` ⇒ FAIL «شيله من القائمة». ولكلّ نوع بلا مجموعة: `L.wants({prefs:{[k]:false}}, k) === false` (إطفاء النوع نفسه يعمل).
  7. تجميع: ١٠ أحداث `sale` لنفس الفرع **بلا حقل `n` بـ`data`** (`{data:{branch:'حلب'}}` — لأنّ `(d.n || n)` يقدّم `d.n` على العدد) ⇒ `L.groupEvents` مجموعة واحدة؛ `buildMessage('sale', ١٠ عناصر)` نصّه `b` يحوي «10». `isQuiet`: `new Date('2026-12-19T20:00:00Z')` (23:00 دمشق) و`'2026-12-19T04:59:00Z'` (07:59) هادئ؛ `'2026-12-19T05:00:00Z'` (08:00) و`'2026-12-19T09:00:00Z'` (12:00) لا. (`isHigh`: `order order_new transfer chat order_confirmed` فقط.)
  8. اطبع جدولاً «نوع · قالب؟ · مجموعة؟» وسطراً بعدد الأنواع بلا مجموعة.
- ممنوع:
  - تعديل أيّ ملفّ غير الاختبار (خصوصاً `push_logic.mjs` · `gmt-push.js` · `t_push_logic.js` · `t_notify_kinds.js`)
  - افتراض نصّ رسالة ما انقرأ — ثبّت الموجود فقط · تعديل `UNGROUPED_KNOWN` ليخفي نوعاً جديداً من غير كتابة سبب
  - أيّ رقم هاتف/توكن/محادثة حقيقي بالعيّنات (استعمل القيم الوهميّة أعلاه فقط)
- القبول:
  - `node t_notify_all_kinds.js` ⇒ `ALL PASS` ويطبع الجدول و«٨ أنواع بلا مجموعة»
  - تجربة محليّة (ثمّ ارجع): إضافة `zz_new: 'notify'` لنسخة مؤقّتة من `CUE` ⇒ الاختبار يفشل باسم `zz_new` (جرّبها وأرفق نتيجتها بالتقرير)
  - `node t_push_logic.js` · `node t_notify_kinds.js` بلا تغيّر
- المزالق:
  - `buildMessage('order', …)` يحتاج `opts.ref_id` لرابط الأوردر (`orders.html?order=…`) — مرّر `{ref_id:1}`.
  - `u` الافتراضي `./home.html` (يحتوي `.html` ⇒ يمرّ) · وبعض الأنواع `u` = `مركز_الإشعارات.html` (يمرّ أيضاً).
  - الاستيراد ESM داخل `async` كما بـ`t_push_logic.js`؛ لا `require` للـ`.mjs`.
  - فحص «لا 123» يطابق نصّاً داخل أرقام أخرى (مثل `1234`) — استعمل حدوداً: `/(^|\D)123(\D|$)/`.
  - `money()` يُرجع `''` لقيمة غير رقميّة ⇒ لا تفترض نصّاً للأنواع `price`/`sales_low` عيّنتك رقميّة (`old`,`new`,`today`,`avg`).

### NOTIF-X05
- منجز: ✅ ٢٤ ك١ · b977 (الجلسة G) · `t_notify_all_kinds` · `t_notify_center_view` · `t_push_prefs_ext`
- العنوان: تحديث `docs/خريطة_الإشعارات_الكاملة.md` لتغطّي كلّ الأنواع الحاليّة (٤١) مع عمود `kind` + قسم «كيف تضيف نوعاً جديداً» + اختبار يحرسها (S01r)
- كلام المالك: «ادرس دراسه كامله عن كل شيء يجب ان نضع له اشعارا» (seq 802) · خطّة `NOTIF-F02`: «م١٠ توثيق» · الدراسة `NOTIF-S01.md` §③ ف١٥ («الخريطة قديمة: ما فيها `stock_low…` ولا `po_arrived`/`carrier_*`»)
- الملفّات: docs/خريطة_الإشعارات_الكاملة.md · tests/harness/t_notify_map_doc.js (جديد)
- للقراءة: tools/push/push_logic.mjs (`GROUP` :27 · `buildMessage` :58-123 — نصوص العناوين) · gmt-push.js :16-21 (`CUE`) · مركز_الإشعارات.html :86-92 (`KINDS` — التسميات) · tools/notify/01_center.sql · tools/notify/04_order_stuck.sql · tools/orders/carrier_sweep.sql · tools/orders/inbound_sweep.sql · tools/sql/a1758_sales_weekly.sql · tools/sql/b1555_eu_notify_delivered.sql · tools/monitor/error_watch.sql (للمصدر والمستلمين فقط) · docs/اختبار_سيناريوهات_الإشعارات_19ك1.md · `t_notify_kinds.js`
- الوضع الحالي: الوثيقة (٦١ سطراً): `## الكتالوج (28 نوعاً)` :21 بجدول من خمسة أعمدة (`النظام | الحدث | المصدر | لمن | نصّ الإشعار`) · `## التفضيلات (لكلّ جهاز)` :54 («تسع مجموعات») · `## الملفّات` :60. **ناقصة ١٣ نوعاً:** `stock_low` `stock_out` `order_late` `sales_low` `escalate` `carrier_arrived` `carrier_got` `carrier_returned` `po_arrived` `sales_weekly` `error_new` `error_reopened` `order_stuck`. لا عمود بكود النوع، ولا قسم «كيف تضيف نوعاً».
- للجلسة: لا
- الحجم: ص
- الخطوات:
  1. أضف عموداً سادساً `kind` (الكود بين علامتي `` ` ``) لكلّ صفّ بجدول الكتالوج ⇐ ٢٨ صفّاً حاليّاً: خُذ الكود من «جدول التحقّق» بـ`docs/اختبار_سيناريوهات_الإشعارات_19ك1.md` (عمود kind) — **مثلاً** الأوردر الجديد من المتجر `order` واليدويّ `order_new`.
  2. أضف صفوف الأنواع الـ١٣ الناقصة بنفس الجدول (نظام جديد «التنبيهات التلقائية» و«الشحن والمشتريات» و«النظام»): الحدث بالعربي = عنوان `buildMessage` (أو `KINDS` بـ`مركز_الإشعارات.html`) · «المصدر» و«لمن» من ملفّ الـSQL (grep لـ`'<kind>'`)؛ إن ما لقيت المصدر أو المستلمين بالملفّات المرفقة اكتب «—» ولا تحزر، واذكر القائمة بتقريرك.
  3. عنوان القسم ⇒ `## الكتالوج (41 نوعاً)` وأعد صياغة سطر التحقّق (:22) ليقول إنّ الـ٢٨ الأصليّة تحقّقت ١٩ ك١ وإنّ ١٣ أُضيفت لاحقاً (مصدرها `اختبار_سيناريوهات…` «إضافي (خارج الـ٢٨)»).
  4. عمود/فقرة «مجموعة التفضيل»: لكلّ نوع اسم مجموعته من `GROUP`؛ الأنواع التسعة بلا مجموعة (انظر القائمة بـX04: الثمانية أعلاه + `test`) تُكتب «— (تُكتم بمفتاح النوع نفسه إن وُجد بلوحة الجهاز)» ولا تدّعِ شيئاً عن واجهة لم تتأكّد منها.
  5. قسم جديد قبل «ما يبقى خارج سيطرتنا»: `## كيف تضيف نوع إشعار جديد` بستّ خطوات مأخوذة من الكود (اذكر اسم الملفّ لكلّ خطوة، **بلا أرقام أسطر للـSQL**): ١) التريغر/الدالّة تستدعي `gmt_push_enqueue(kind, …)` ٢) صفّ بـ`gmt_notify_rules` (🧠 الجلسة) ٣) مجموعة بـ`GROUP` (`push_logic.mjs`) ٤) الحقول الآمنة بـ`SAFE_FIELDS` ٥) القالب بـ`buildMessage` (أو الإرسال بـ`t/b/u` ذاتيّ) ٦) التسمية بـ`KINDS` (`مركز_الإشعارات.html`) والنغمة بـ`CUE` (`gmt-push.js`) وتحديث قائمة `t_notify_kinds.js`.
  6. أبقِ فقرات «كيف يعمل» و«المستلمون» و«ما يبقى خارج سيطرتنا» و«الملفّات» كما هي إلّا تصحيح الأرقام الخاطئة (مثلاً «28 نوعاً» بـ«كيف يعمل» إن وُجدت).
  7. الاختبار `t_notify_map_doc.js` (نقيّ، بلا خوادم): بـ`fs` اقرأ الوثيقة و`gmt-push.js` واقتطع `CUE` (كـ`t_notify_kinds.js:7`)؛ تحقّق: (أ) كلّ نوع بـ`CUE` ما عدا `test` يظهر بالوثيقة مرّة على الأقل بصيغة `` `kind` `` داخل سطر جدول يبدأ بـ`|` (ب) العنوان `## الكتالوج (N نوعاً)` حيث N = عدد أنواع `CUE` بلا `test` (ج) القسم «كيف تضيف نوع إشعار جديد» موجود وفيه `GROUP` و`SAFE_FIELDS` و`buildMessage` و`CUE` و`KINDS` (د) لا يوجد بالوثيقة `/-\d{9,}/` ولا `/\b\d{8,10}:[A-Za-z0-9_-]{30,}\b/` (اطبع «مطابقة محظورة» بلا طباعة القيمة) (هـ) كلّ رابط نسبي `](…md)` أو `](…html)` يشير لملفّ موجود بـ`fs.existsSync` نسبةً لمجلّد الوثيقة (و) العبارة «11م–8ص» ما زالت موجودة (لم تُحذف).
- ممنوع:
  - تعديل أيّ ملفّ غير الوثيقة والاختبار الجديد
  - اختراع نوع/مصدر/مستلم غير موجود بالكود · أرقام محادثات أو توكنات
  - تغيير قاعدة الليل الموثّقة (11م–8ص) أو قائمة الأنواع المسموحة ليلاً
  - كتابة «لا اسم زبون ولا مبالغ» لأنواع `offer`/`price`/`sales_low` (سعر المنتج/مبلغ مبيعات جزء من نصّها) — اكتب الاستثناء صراحةً
- القبول:
  - `node t_notify_map_doc.js` ⇒ `ALL PASS`
  - تجربة محليّة (ثمّ ارجع): حذف صفّ `order_stuck` من الوثيقة ⇒ الاختبار يفشل باسم `order_stuck`
  - الوثيقة تعرض كلّ الجداول سليمة (عدد الأعمدة بكلّ صفّ = عدد أعمدة الترويسة)
- المزالق:
  - الجدول الحالي يستعمل خليّة فاضية للنظام (`|  |`) للصفوف التابعة لنفس النظام — حافظ على ذلك وأضف العمود السادس لها كلّها.
  - بعض صفوف الوثيقة فيها `|` داخل نصّ؟ لا (تحقّق) — إن أضفت `|` داخل خليّة اكتبه `\|`.
  - `test` بـ`CUE` ليس نوعاً حقيقيّاً (إشعار التجربة) — لا يُدرج بالكتالوج لكن اذكره بجملة بقسم «كيف تضيف».
  - الأنواع الثمانية ذاتيّة النصّ (`carrier_*` · `po_arrived` · `sales_weekly` · `error_*` · `order_stuck`) لا قالب لها بـ`buildMessage` — «نصّ الإشعار» لها من الـSQL (حقل `data.t/b`)؛ اقرأه أو اكتب «يحدّده التريغر/المهمّة».

### NOTIF-X06
- منجز: ✅ ٢٤ ك١ · b977 (الجلسة G) · `t_notify_all_kinds` · `t_notify_center_view` · `t_push_prefs_ext`
- العنوان: سجلّ الحملات بلوحة الإدارة — عمود «نسبة الضغط» (CTR) + تنزيل CSV + سطر «الفتح والشراء غير مقيسَين» (S01d)
- كلام المالك: «عدد المستلمين/المستلِمين/الفاتحين/الضاغطين/المشترين · سجل كامل للحملات» (seq 803 §عاشراً · م-B0957) · «Notification Management في لوحة الإدارة: إحصائيات · كل الإشعارات …» (§الثالث عشر) · الدراسة `NOTIF-S01.md` §③ ف٤ (`NOTIF-R03`)
- الملفّات: إدارة_الإشعارات.html · tests/harness/t_marketing_stats.js (جديد)
- للقراءة: tests/harness/t_marketing.js (القالب: `STUB` :5-10 · `route` :13-27 · فتح لوحة الإدارة والتبويب :48-53) · tools/notify/marketing/index.ts (`stats`/`clicks` — للقراءة فقط) · tests/harness/t_notify_admin.js
- الوضع الحالي: `loadCamps()` `إدارة_الإشعارات.html:249-258` يرسم جدول `#mk-list` بأعمدة `الحملة | الحالة | وصلت | ضغطات | (إلغاء)`: «وصلت» = `p.sent + '/' + p.targets` + `(N فشل)` من `c.stats.push` و«ضغطات» = `c.clicks || 0` (:256)؛ حالة تيليغرام من `c.stats.telegram` (:257). لا نسبة ضغط · لا تصدير · لا توضيح أنّ الفتح/الشراء غير مقيس. بطاقة السجلّ :115 `<div class="card"><b>سجلّ الحملات</b><div id="mk-list"></div></div>`. التسميات `ST` :246 و`MK_T` :245.
- للجلسة: لا
- الحجم: و
- الخطوات:
  1. أضف متغيّراً `var CAMPS = [];` قرب `ST` (:246) وفي `loadCamps()` بعد نجاح `camp_list` (:252) `CAMPS = r.items || [];`.
  2. حوّل `c.stats` لكائن آمن بدالّة `statsOf(c)`: إن كان نصّاً ⇒ `JSON.parse` بـ`try/catch` وإلّا `{}`؛ نفس الشيء لـ`stats.push` (قد يكون `undefined`).
  3. أضف عموداً `نسبة الضغط` بعد «ضغطات»: للحملة بحالة `sent` و`p.sent > 0` ⇒ `(clicks / p.sent * 100).toFixed(1) + '%'` داخل `<td data-ctr>`؛ غير ذلك `—` (**لا صفر مخترَع**؛ حقل ناقص ⇒ `—`). عدّل ترويسة الجدول (:254) لتصير ستّة أعمدة والصفوف كذلك (خليّة الإلغاء تبقى الأخيرة).
  4. تحت الجدول `<div class="mu" id="mk-note">الفتح والشراء غير مقيسَين بعد — المقيس: المستهدَف · الوصول · الفشل · الضغط.</div>` (فقط إذا في حملات).
  5. زرّ `<button class="btn" id="mk-csv" type="button" hidden>⬇️ CSV</button>` بجوار `<b>سجلّ الحملات</b>` (:115)، يُظهَر عند وجود حملات. نقره يبني CSV من `CAMPS` (**كلّ الحملات المحمَّلة**) بأعمدة `العنوان,الحالة,الموعد,القنوات,مستهدَف,وصل,فشل,ضغطات,نسبة الضغط` — `الموعد` = `scheduled_at` كما هو ISO · `الحالة` = `ST[c.status] || c.status` · `القنوات` = `(c.channels||[]).join('+')` · حقل ناقص ⇒ خليّة فاضية · النسبة كالعمود. اسم الملفّ `campaigns-<YYYY-MM-DD>.csv` بتاريخ `GMTClock.today()` (أو `new Date().toISOString().slice(0,10)` إن غاب). `\uFEFF` بأوّله · فاصل الأسطر `\r\n` · الخليّة التي فيها `,` أو `"` أو سطر جديد تُقتبَس بـ`"` وتُضاعَف `"` داخلها · الخليّة التي تبدأ بـ`=` أو `+` أو `-` أو `@` تُسبَق بـ`'` (حماية صيغ الإكسل). التنزيل بـ`Blob` + `<a download>` inline (بلا مكتبة).
  6. الاختبار `t_marketing_stats.js`: انسخ `STUB` و`route` من `t_marketing.js` وافتح اللوحة كما :48-53 بخمس حملات: (١) `sent` بـ`stats.push={targets:10,sent:8,failed:2}` و`clicks:2` ⇒ نسبة `25.0%` (٢) `sent` بلا `stats.push` و`clicks:5` ⇒ `—` (٣) `draft` بلا إحصاء ⇒ `—` (٤) `sent` و`stats` **نصّ JSON** `'{"push":{"targets":4,"sent":4,"failed":0}}'` و`clicks:1` ⇒ `25.0%` (٥) `sent` بعنوان `=1+1` و`stats.push={targets:2,sent:2,failed:0}` و`clicks:0` ⇒ `0.0%`.
- ممنوع:
  - لمس `tools/notify/marketing/index.ts` أو أيّ SQL · أيّ كتابة على `gmt_campaigns` · أيّ طلب `marketing` جديد (الأعمال على ما رجع بـ`camp_list`)
  - اختراع «فاتحين» أو «مشترين» أو استنتاجهم من الأوردرات (مال/خصوصية) — فقط السطر التوضيحي
  - إعادة رسم القائمة أثناء تحرير مسوّدة مفتوحة (لا تلمس حقول `#mk-title`/`#mk-body`)
  - `alert/confirm` أصلية
- القبول:
  - `node t_marketing_stats.js` ينجح: (أ) `[data-ctr]` للحملة ١ = `25.0%` وللثانية والثالثة `—` وللرابعة (stats نصّ) `25.0%` (ب) `#mk-note` يحوي «غير مقيسَين» (ج) نقر `#mk-csv` (بعد اعتراض `URL.createObjectURL` لالتقاط الـ`Blob`) ⇒ نصّ الـCSV يبدأ بـ`\uFEFF` ثمّ ترويسة الأعمدة التسعة، وعدد الأسطر = ٦ (ترويسة + ٥ حملات)، وسطر الحملة ١ يحوي `25.0%` (د) الحملة ٥ بعنوان `=1+1` ⇒ يظهر بالـCSV `'=1+1` (هـ) لا طفح أفقي عند ٣٩٠px و١٣٦٦px (`scrollWidth <= innerWidth` للصفحة؛ الجدول قابل للتمرير داخل البطاقة) (و) لا أخطاء JS
  - `node t_marketing.js` (١١ فحص — خصوصاً `4/5` و`chat not found` و`تلقائية`) · `node t_notify_admin.js` (٩) بلا تغيّر
- المزالق:
  - `c.stats` أحياناً نصّ JSON وأحياناً `null` و`c.clicks` أحياناً `null` ⇒ `Number(c.clicks) || 0`.
  - لا تقسم على صفر؛ ولا تحسب النسبة لحملة غير `sent`.
  - الجدول بالبطاقة عرضه ضيّق على الهاتف — لفّه بـ`<div style="overflow-x:auto">` بدل ما تتسع الصفحة.
  - `toFixed(1)` بأرقام غربية (لا `toLocaleString('ar')`) كي يطابق الاختبار وملفّ الإكسل.
  - اختبار `t_marketing.js` يتحقّق من `innerText` الجدول بـ`/4\/5/` — لا تغيّر صيغة خليّة «وصلت».

### NOTIF-X07
- منجز: ✅ ٢٤ ك١ · b977 (الجلسة G) · `t_notify_all_kinds` · `t_notify_center_view` · `t_push_prefs_ext`
- العنوان: منبثقة الإجراء الحرج (`gmt-inbox.js` — «افتح الآن / لاحقاً») — زرّ الرجوع = «لاحقاً» (تأجيل) + Esc + إتاحة + تركيز
- كلام المالك: «Popup للمهم الذي يحتاج إجراء (مثل طلب يحتاج موافقة المدير). Critical Alerts لا تختفي قبل الإجراء أو تأكيد الاطلاع» (seq 803 §سادساً · م-B0957) · «كلّ أداة بنعملها بنرجع نحسّنها بنفس النمط … حطّه كدستور» (seq B1117)
- الملفّات: gmt-inbox.js · tests/harness/t_inbox_popup_a11y.js (جديد)
- للقراءة: gmt-back.js (:5-7 و`CLOSE` :14 و`closeEl` :31-37) · tests/harness/t_inbox_center.js (القالب: `server()` :5-29 · جزء الرئيسية :60-69) · tests/harness/t_inbox_sound.js (:12 و:57-59) · `home.html`
- الوضع الحالي: `popup(id)` `gmt-inbox.js:118-131`: الغلاف `#gmt-pop-bg` بـ`role="alertdialog"` و`data-gmt-modal` (:123,126) بلا `aria-modal` ولا اسم ولا تركيز ولا Esc؛ زرّ «لاحقاً» `.later` (:130) يزيل الغلاف ويؤجّل ٣٠ دقيقة بالخادم، لكنّه **بلا `data-gmt-close`** ⇒ عند ضغط رجوع الهاتف يمسح `gmt-back` الغلاف بـ`el.remove()` **بلا تأجيل**: `shownPopup` يبقى مضبوطاً فلا تظهر المنبثقة ثانيةً حتى لو الإشعار الحرج لم يُعالَج (اختفى قبل الإجراء أو التأجيل).
- للجلسة: لا
- الحجم: ص
- الخطوات:
  1. بنص المنبثقة (:125) أعطِ `<b>` المعرّف `id="gmt-pop-t"`؛ ثمّ على `bg`: `aria-modal="true"` و`aria-labelledby="gmt-pop-t"`.
  2. زرّ `.later` (:125) يأخذ `data-gmt-close` (فيصير الرجوع/الإغلاق = «لاحقاً» + التأجيل ٣٠ دقيقة نفسه).
  3. دالّة `onKey(e)` على `document` (مرحلة الالتقاط): `Escape` ⇒ `bg.querySelector('.later').click()`. ارفع المستمع بكلّ مسار إغلاق: عند `.later` (:130) وعند `.go` (:129) وعند إزالة الغلاف من خارج (راقب بـ`MutationObserver` صغير على `doc.body` أو افحص `bg.isConnected` داخل `onKey` وارفع نفسك إذا غاب).
  4. بعد `doc.body.appendChild(bg)` (:127): `bg.querySelector('.go').focus()` داخل `try/catch`.
  5. الاختبار `t_inbox_popup_a11y.js` على `home.html` بتوكن مسجَّل (`H.STAFF_INIT + ";localStorage.setItem('gmt_inbox_token','" + 'c'.repeat(64) + "')"`) والخادم `server()` المنسوخ من `t_inbox_center.js:5-29` مع عنصر `pop:true` (id 3) كما بذلك الملفّ (:6).
- ممنوع:
  - لا تعدّل منطق الجرس/العدّاد/الصوت (`badge` · `newSound` · `paint` · `start`) ولا واجهة `GMTInbox = {…}`
  - لا تغيّر نصوص الأزرار («افتح الآن» · «لاحقاً») ولا مدّة التأجيل (٣٠ دقيقة) ولا `act` عند «افتح الآن»
  - لا منبثقة بصفحة المركز نفسها (`GMT_INBOX_PAGE` :119 يبقى)
  - لا زرّ ✕ جديد (حتى ما يُفهَم كإغلاق بلا تأجيل)
- القبول:
  - `node t_inbox_popup_a11y.js` ينجح بالفحوص: (أ) `#gmt-pop-bg` يحمل `role="alertdialog"` و`aria-modal="true"` و`aria-labelledby` يشير لعنصر موجود نصّه عنوان الإشعار (ب) `document.activeElement` = `.go` (ج) `Escape` ⇒ تختفي المنبثقة و`S.items[id 3].snz > Date.now()` وطلب `snooze` بـ`minutes: 30` (د) بصفحة جديدة وخادم `server()` جديد (حالة نظيفة بلا `snz`): تظهر المنبثقة ثمّ `pg.goBack()` ⇒ تختفي **والتأجيل مسجَّل بالخادم** (`snz` مضبوط وطلب `snooze`) والرابط لم يتغيّر (هـ) بعد الإغلاق `Escape` ثانية لا يُحدث طلباً ولا خطأً (و) زرّ «افتح الآن» يعمل كما كان (طلب `act` ثمّ التنقّل — راقب `S.calls`) (ز) لا أخطاء JS
  - `node t_inbox_center.js` (١٣) · `node t_inbox_sound.js` · `node t_tool_charter.js` بلا تغيّر
- المزالق:
  - `gmt-back` يضغط `[data-gmt-close]` ثمّ إن بقي الغلاف يرسل Esc اصطناعياً ثمّ `remove()` — بما إنّ `.later` يزيل الغلاف تزامنيّاً فالمسار ينتهي عند الضغطة؛ لا تجعل إزالة الغلاف غير متزامنة.
  - `Escape` الاصطناعي من `gmt-back` ممكن يصل مستمعك بعد إزالة الغلاف ⇒ افحص `bg.isConnected` قبل أيّ نقر.
  - `shownPopup`/`gmt_inbox_popup_seen` (:122,130) يُصفَّران بعد نجاح التأجيل فقط — لا تغيّر ذلك (يمنع تكرار المنبثقة لنفس الإشعار أثناء ٣٠ دقيقة).
  - التركيز على `.go` لا يجوز أن يفتح لوحة المفاتيح بالهاتف — الزرّ ليس حقل نصّ فالأمر آمن، لكنّه يُلغي أيّ تركيز سابق: لا بأس.
