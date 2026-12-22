> 📌 **اقرأ أوّلاً:** `docs/الخطط/حسب_الأداة.md` ← قسم «الأداة ١٩ — العقل `BRAIN`» (جدول BRAIN-D01…D05 + F01/F02) · `docs/معايير_Claude_العادي.md` §١ و§٢(ج) و§٣ و§٦.

# حزمة BRAIN — للتنفيذ الخارجي (Claude العادي / GPT)

> ⚠️ **درس ٢١ ك١ (خطأ حرج حيّ):** `ilike`/`like` على PostgREST بيشتغل على أعمدة **text** بس — عمود jsonb (مثل `products.invoice_names`) بيرجّع 42883 «operator does not exist: jsonb ~~* unknown». أعمدة الفلتر بكلّ تذاكر هالحزمة text (تحقّقت من القاعدة)؛ أيّ عمود جديد تفلتر عليه لازم تتأكّد من نوعه، ويدخل بفحص النوع الثابت بالاختبار (مثل `t_brain_purch.js`). المحاكاة `mock.py` ما بتفرض لا الأعمدة ولا الأنواع.

> قاعدة المالك (A1847): المنفّذ الخارجي بياخد بند **كامل** من أوّله لآخره. الجلسة ما بتبني نصّه.
> ست تذاكر صغيرة لـ«عقل النظام — المساعد الداخلي» (`gmt-brain.js` · `gmt-brainbank.js`) — **كلّها «المحلّي الفوري»**: جواب من بيانات حيّة مقروءة أو من شرح ثابت، **بلا ذكاء اصطناعي خارجي ولا رصيد ولا مفتاح بحث**. **لا مال · لا كتابة قاعدة · لا DDL · لا أسرار**.
> **ممنوع بكلّ التذاكر:** لمس `sw.js` أو `gmt-core.js` أو `gmt-config.js` · رفع `VERSION` · بطاقة «شو الجديد» · تغيير سلوك فرع الذكاء الاصطناعي الخارجي (`ask()` من سطر `LAST_SRC = 'llm'` وما بعده · `endpoint()` · `askJSON` · `postJSON` · `searchUrl` · مزوّدو البحث) · أرقام هواتف/تتبّع/سيريال **حقيقية** بأيّ ملفّ (المستودع عامّ — الاختبارات بأرقام وهميّة واضحة مثل `99999990001`) · أيّ تصدير جديد على `window.GMTBrain` (سطر `global.GMTBrain = {…}` سطر واحد ضخم — الاختبارات تستعمل `GMTBrain._localAnswer(q)` والواجهة فقط).
> **درس مهمّ (الأعمدة):** المحاكاة `tests/harness/mock.py` **ما بتفرض أعمدة الجداول** — خطأ سابق: `products.short_name` (غير موجود) ما انمسك. لذلك **كلّ تذكرة هون** بتسمّي الأعمدة الحقيقية لكلّ استعلام REST جديد (من `tools/sql/*.sql` أو من استعلام موجود بالكود) وبتطلب **فحصاً ثابتاً** للأعمدة بالاختبار (نمط آخر 5 أسطر بـ`tests/harness/t_brain_purch.js`: يقرا `gmt-brain.js` كنصّ ويطابق الأعمدة مع مجموعة مسموحة).
> **كلّ تذكرة لها ملفّ اختبار جديد** بصيغة `H = require('./h.js')` (`tests/harness/README.md`) — بيتضاف لـ`allowed_files`، وبتنبعت معه `h.js` و`mock.py` و`t_brain_purch.js` (نمط). **ملفّ جديد** مسموح فقط الاختبار المسمّى بالتذكرة.
> **الاستقلال:** `gmt-brain.js` ملفّ واحد ⇒ كلّ تذكرة بتلمس **دوالّ/مقاطع مختلفة تماماً** (جدول المراسي أدناه) ولا تذكرة بتعتمد على غيرها. تذكرة واحدة بس (X04) بتلمس `gmt-brainbank.js`. **لا تعدّل `<script>` بأيّ صفحة** (الملفّات موجودة ومحمّلة).
> المراسي ما بتعتمد على أرقام الأسطر (بتتغيّر بالدمج) — **انسخ النصّ المذكور حرفياً** وابحث عنه بـ`grep`.

| التذكرة | الموضع بـ`gmt-brain.js` (نصّ المرساة) | اختبار القبول |
|---|---|---|
| BRAIN-X01 | دوالّ جديدة **قبل** `async function purchLive()` · خطّاف **قبل** `if (shortageIntent(qn)) {` داخل `localAnswer` | `t_brain_track.js` |
| BRAIN-X02 | `function latinNum(s)` · `var qn = String(question \|\| '');` · `var nz = function` (مرّتين) · سطر بعد `var terms = (searchTerm(qs0)` | `t_brain_digits.js` |
| BRAIN-X03 | دوالّ جديدة **قبل** `async function compatAnswer(qn) {` · خطّاف **قبل** `/* (BRAIN-D01) سؤال توافق (بلا ميزانية/زبون)` | `t_brain_warranty.js` |
| BRAIN-X04 | `var FAQ = [` (إدخالات بأوّله) + `gmt-brainbank.js` (آخر المصفوفة) | `t_brain_faq_eu_notif.js` + `t_brain_bank.js` |
| BRAIN-X05 | دوالّ جديدة **قبل** `async function askJSON(` · سطر زرّ بعد `['📜 أسئلة ما عرف يجاوبها', '__BRAINLOG__'],` · مرشّح الأزرار · معالج `if (q === '__BRAINLOG__')` | `t_brain_failrep.js` |
| BRAIN-X06 | `if (!top.length) return html + '<b>ما لقيت شي ضمن هالشروط.</b>` داخل `adviseHTML` · نهاية `adviseCandidates` (`return { price: B ?`) | `t_brain_advise_empty.js` |

> **بعد التسليم (للجلسة، مو للمنفّذ):** دمج التذاكر بترتيب أيّ، وبعد الدمج: `node tests/harness/syntax.js` · `t_brain_bank.js` (=١٠٠٪) · `t_brain_purch.js` · `t_brain_stock.js` · `t_brain_advise.js` · `t_brain_advise2.js` · `t_brain_log.js` · `t_brain_log_types.js` · `t_brain_review_fixes.js` · `t_brain_autotest.js` · `t_brain_scope_system.js` · `t_owner_patterns.js`. بنود **ما بتنبعت** (بتحتاج المالك/الجلسة) بآخر الملفّ.

---

### BRAIN-X01
- العنوان: بناء صغير — «وين وصل الطرد 99999990001؟»: العقل بيلاقي طرد أوروبا (أو أوردر) **برقم التتبّع** ويقول وين وصل، وإذا ما لقي بيقول وين يدوّر
- كلام المالك: «ادرس كلّ شي (الأوردرات · المشتريات · الباقي) مع كلّ طلباتي القديمة والجديدة …» (seq 1157 · BRAIN-D02) · «تستفيد من بوت الاوردرات كيف يقرا لي شغلات» (seq 1547 · م-B1638 · PUR-D14b) · «العقل دوما يطلع على الب عم يصير … اذا سالته عن طريقة. او زر او خطأ» (seq 1589 · م-B1680 · BRAIN-D05). مرتبط ببند الخطّة **BRAIN-D01** (م٢ بيانات حيّة).
- الملفّات: `gmt-brain.js` · `tests/harness/t_brain_track.js` (جديد)
- للقراءة: `gmt-brain.js`: `purchIntent` · `purchAnswer` (جدول `ST` بحالات الشحنة) · المقطع «④ «وين وصل / شو الحالة» بلا اسم ولا رقم» داخل `localAnswer` · كتلة «وين وصل|شو صار ب|حالة|تتبع» (استعلام `gmt_orders`) · `h()` (تهريب HTML) · `q('MAIN', …)` · `tools/sql/B1481_eu_parcels.sql` (أعمدة `gmt_eu_parcels`) · `tests/harness/t_brain_purch.js` (نمط الاختبار + الفحص الثابت للأعمدة) · `purchase.html` · `orders.html` · `home.html` · `t_brain_stock.js` · `t_brain_bank.js` · `t_brain_review_fixes.js`
- الوضع الحالي: سؤال فيه **رقم تتبّع** («وين وصل طرد 99999990001») ما بيلاقيه العقل: `purchAnswer` بيدوّر بعنوان الشحنة/المنتج مو برقم التتبّع ⇒ `null`؛ وكتلة الأوردرات بتدوّر `tracking_number` بس بعد شروط «اوردر|طلب|شحن»؛ ما في ولا معالج لـ`gmt_eu_parcels.tracking`. الجواب النهائي «ما لقيت هالمعلومة بالسياق» من الذكاء الاصطناعي. (فحص `GMTBrain._localAnswer('وين وصل طرد 99999990001')` الآن ⇒ نصّ فاضي.)
- الأعمدة الحقيقية (مسموح بس هي): `gmt_eu_parcels`: `title, tracking, carrier, status, status_note, stage_dates, bought_at` (+ `id, source, seller, invoice_id, items, eur_price, eur_protection, eur_shipping, eur_discount, eur_total, cancel_reason, photos, note, auto_status, auto_checked_at, auto_code, auto_event, auto_hist, created_by, created_at, updated_at, updated_by`) — `carrier ∈ hermes|dhl|dpd|gls|ups|post|other` · `status ∈ bought|shipped|transit|pickup|arrived|problem|cancelled` · `stage_dates` = jsonb `{status: 'YYYY-MM-DD'}`. `gmt_orders`: `name, status, shipping_company, tracking_number, created_at`. **ممنوع تختار أيّ عمود `eur_*`** (مال) ولا `phone` ولا `price`.
- الخطوات:
  1. **قبل** `async function purchLive()` (مرساة: نصّها حرفياً) زيد دالّتين صافيّتين:
     - `function trackToken(qn)`: `var t = latinNum(String(qn||''));` ابحث عن أوّل رمز بنمط `/\b(?:JJD\d{10,22}|1Z[0-9A-Z]{16}|\d{10,22}|[A-Z]{2}\d{9,12}[A-Z]{2})\b/i` **بعد حذف المسافات/الشرطات من بين أرقام متتالية** (`t.replace(/(\d)[\s-]+(?=\d)/g,'$1')`). ارجع النصّ بحروف كبيرة، أو `''`. **استبعد أرقام الهواتف:** إذا الرمز `^0?9\d{8}$` أو `^(00)?9639\d{8}$` ⇒ `''`.
     - `function trackIntent(qn)`: `var t = latinNum(qn)`; `return !!trackToken(t) && /(تتبع|تتبّع|طرد|الطرد|شحنة|الشحنة|tracking|وين\s+(?:وصل|صار|وصلت)|شو\s+صار)/i.test(t) && !/كفال|ضمان/.test(t) && !/^\s*(?:طيب[\s.،]+)?(كيف|شلون|ليش|ليه)(\s|$)/.test(t);`
  2. بعدهم زيد `async function trackAnswer(qn)` (نفس المرساة، قبل `purchLive`):
     - `var tk = trackToken(qn); if (!tk) return null;` `var adm = false; try { adm = !!(global.GMTRole && GMTRole.isAdmin && GMTRole.isAdmin()); } catch (_) {}`
     - طرود أوروبا: `var eu = await q('MAIN', 'gmt_eu_parcels?select=title,tracking,carrier,status,status_note,stage_dates,bought_at&tracking=ilike.*' + encodeURIComponent(tk) + '*&order=bought_at.desc&limit=5');` (الرمز أصلاً `[A-Z0-9]` فقط ⇒ آمن بالـURL). **اكتب المسار بسلسلة نصّية وحدة مفردة الاقتباس تبدأ بـ`'gmt_eu_parcels?select=`** (الاختبار بيطابقها بالنصّ).
     - أوردرات: `var od = await q('MAIN', 'gmt_orders?select=name,status,shipping_company,tracking_number,created_at&tracking_number=ilike.*' + encodeURIComponent(tk) + '*&order=created_at.desc&limit=3');` (سلسلة وحدة تبدأ بـ`'gmt_orders?select=`).
     - إذا `eu` و`od` ليسوا مصفوفتين (فشل الاستعلام) ⇒ `return null` (يكمل المسار القديم). 
     - جدول محلّي داخل الدالّة: `ST = {bought:'اشتريتها', shipped:'انبعتت', transit:'بالطريق', pickup:'بنقطة الاستلام', arrived:'وصلت', problem:'⚠️ مشكلة', cancelled:'ملغاة'}` و`CR = {hermes:'Hermes', dhl:'DHL', dpd:'DPD', gls:'GLS', ups:'UPS', post:'البريد', other:'شركة أخرى'}`.
     - سطر لكلّ طرد: `'📦 <b>' + h(r.title) + '</b> — ' + (CR[r.carrier]||'') + ' · <b>' + (ST[r.status]||h(r.status)) + '</b>' + (stage ? ' (من ' + h(stage) + ')' : '') + ' · رقم التتبّع <b dir="ltr">' + h(r.tracking) + '</b>' + (r.status_note ? '<br><span style="font-size:11px;color:#526077">' + h(r.status_note) + '</span>' : '')` حيث `stage = r.stage_dates && typeof r.stage_dates === 'object' ? r.stage_dates[r.status] : ''` (إذا `stage_dates` نصّ JSON ⇒ `try{JSON.parse}`). **بلا أيّ سعر.**
     - سطر لكلّ أوردر: `'🛒 أوردر <b>' + h(o.name) + '</b> · ' + h(o.status || '—') + (o.shipping_company ? ' · ' + h(o.shipping_company) : '') + ' · رقم التتبّع <b dir="ltr">' + h(o.tracking_number) + '</b>'`.
     - نهاية الجواب: `'<br><span style="font-size:11px;color:#526077">⚡ من «شحناتي بأوروبا» / الأوردرات مباشرةً — بلا استهلاك رصيد</span>'`.
     - **ولا نتيجة بالاثنين:** `return '🔎 ما لقيت رقم التتبّع <b dir="ltr">' + h(tk) + '</b> لا بشحناتي بأوروبا ولا بالأوردرات — تأكّد من الرقم (بلا مسافات)' + (adm ? '، أو دوّر فيها يدوياً: <a href="purchase.html?eu=1" style="font-weight:900">شحناتي بأوروبا</a> (خانة البحث بتقبل رقم التتبّع) · <a href="orders.html" style="font-weight:900">الأوردرات</a>.' : ' أو اسأل الإدارة.') + '<br><span style="font-size:11px;color:#526077">⚡ بحث فوري — بلا استهلاك رصيد</span>';`
  3. **خطّاف واحد** داخل `localAnswer`: **قبل** السطر `if (shortageIntent(qn)) {` (أي بعد كتلة ④ مباشرةً) زيد: `/* (BRAIN-X01 · seq 1157/1547) رقم تتبّع ⇒ طرد أوروبا/أوردر */ if (trackIntent(qn)) { try { var tka = await trackAnswer(qn); if (tka) return tka; } catch (_) {} }`.
  4. الاختبار `tests/harness/t_brain_track.js` (نمط `t_brain_purch.js`: `H.seed()` ثمّ `H.call('/rest/v1/<جدول>', [...])` ثمّ `H.open('purchase.html', { init: H.ADMIN_INIT, w: 430, h: 900, wait: 4000 })`):
     - بيانات وهميّة (فحصتها ببروفة): `gmt_eu_parcels`: `{title:'DJI Neo Test', carrier:'dpd', tracking:'99999990001', status:'pickup', bought_at:'2026-12-15', status_note:'جاهز للاستلام', eur_price: 777}` (**لا تبذر `stage_dates`**: المحاكاة تختمها لحالها بـ`2026-12-08` — `mock.py` الدالّة `_eu_fix` تقلّد الـtrigger) + `{title:'Cancelled Item', carrier:'hermes', tracking:'99999990004', status:'cancelled', bought_at:'2026-12-01', eur_price:1}` · `gmt_orders`: `{name:'زبون اختبار', status:'shipped', shipping_company:'شركة تجريبية', tracking_number:'99999990002', phone:'0900000000', price: 555}`.
     - (أ) `'وين وصل طرد 99999990001'` ⇒ يحوي `DJI Neo Test` و`DPD` و`بنقطة الاستلام` و`2026-12-08` (تاريخ المرحلة اللي ختمته المحاكاة) و`جاهز للاستلام`، **ولا يحوي** `777` ولا `€`.
     - (ب) `'حالة شحنة 99999990002'` ⇒ يحوي `زبون اختبار` و`shipped` و`شركة تجريبية`، **ولا يحوي** `0900000000` ولا `555`.
     - (ج) `'وين وصل طرد 99999990003'` (غير موجود) ⇒ يحوي `ما لقيت رقم التتبّع` و`99999990003` ورابط `purchase.html?eu=1` (أدمن).
     - (د) نفس (ج) بجلسة موظّف (`H.STAFF_INIT` على `home.html`) ⇒ يحوي `ما لقيت رقم التتبّع` **وما يحوي** `href="purchase.html`.
     - (هـ) `'وين وصل اوردر 0900000000'` (شكل هاتف) ⇒ **ما يحوي** `ما لقيت رقم التتبّع`. · `'كيف اتتبع الطرد 99999990001'` ⇒ **ما يحوي** `DJI Neo Test`. · `'وين وصل'` (بلا رقم) ⇒ لسّا بيرجع «أوردر مين؟» (كتلة ④ ما انكسرت). · `'كم فلاش 430 عنا بالمشتريات'` ⇒ لسّا `قطعة بالشحنات الأوروبية` (بس إذا بذرت بيانات الفلاش — أو اكتفِ بإعادة تشغيل `t_brain_purch.js`).
     - (و) فحص ثابت للأعمدة: اقرا `gmt-brain.js` كنصّ، طابق `/'gmt_eu_parcels\?select=([a-z_,]+)&tracking=ilike/` و`/'gmt_orders\?select=([a-z_,]+)&tracking_number=ilike/`؛ كلّ عمود ضمن المجموعة المسموحة أعلاه، **ولا عمود يبدأ بـ`eur_`**، ولا `phone`/`price`.
     - (ز) لا أخطاء JS (`errs` فاضية).
- ممنوع:
  - لا تعدّل `purchIntent` ولا `purchAnswer` ولا `purchRows` ولا كتلة الأوردرات القديمة (الخطّاف بيسبقها فقط).
  - لا `eur_*` ولا هاتف ولا سعر بالجواب · لا كتابة (`POST/PATCH`) · لا رقم تتبّع حقيقي بالاختبار.
  - ما تغيّر نصّ رسائل موجودة (كتلة ④ مثلاً).
- القبول: `node tests/harness/t_brain_track.js` ⇒ `ALL PASS` بفحوص (أ)–(ز). و`t_brain_purch.js` · `t_brain_stock.js` · `t_brain_bank.js` (١٠٠٪) · `t_brain_review_fixes.js` بلا تغيير.
- المزالق:
  - `purchIntent` بيمرّ أوّل (فيه «شحنة/وين») — بيرجع `null` لرقم تتبّع لأنّه ما بيلاقي عنوان فيه الرقم؛ إذا لقي (عنوان فيه الرقم) فجوابه صحيح، ما تغيّره.
  - أرقام هاتف سوريّة (`09…`/`963…`) لازم تنستثنى وإلّا «وين وصل اوردر 09…» بيروح لهالفرع بدل مساره القديم.
  - الرقم ممكن يجي بأرقام عربيّة («٩٩٩٩٩٩٩٠٠٠١») — `latinNum` بيحوّل (ويتحسّن بـX02).
  - `stage_dates` jsonb ممكن ييجي نصّاً من المحاكاة — اعمل `try/JSON.parse`.
  - ما تجرّب `or=(…)` بالمسار (الاستعلام عمود واحد) ⇒ أبسط وأضمن بالمحاكاة.
- الحجم: و (ملفّان · ≈٧٠ سطر)

### BRAIN-X02
- العنوان: تعديل — فهم الأرقام العربية والفارسية والتشكيل و«ال» بسؤال المخزون/السعر: دالّة تطبيع وحدة بدل نسخ مكرّرة
- كلام المالك: «كلمة مشتريات أو شحنات أو على الطريق · الأرقام عربي أو أجنبي لا يهم · لازم يعرف من التصنيف أو الأسماء البديلة أو حتى من الذكاء الاصطناعي» (19 ك1 — نصّ المالك المنقول بتعليق الكود فوق `var PURCH_WORDS`، ما له seq مؤرشف) · «شوف الغباء … اطلب 50 دولار وما حولها … سالته سؤال في النظام ما اعرفه» (س1077 · BRAIN-F01) · «هه حط تصليح للعقل» (seq 1762 · م-A1814 · BRAIN-F02).
- الملفّات: `gmt-brain.js` · `tests/harness/t_brain_digits.js` (جديد)
- للقراءة: `gmt-brain.js`: `function latinNum` (≈السطر 169) وكلّ مستعمليه (`parseNeed` · `wattOf` · `purchIntent` · `purchTerms` · `purchAnswer`) · `searchTerm` (≈151) · `localAnswer` (المقطع «`var terms = (searchTerm(qs0)`» وبعده `var nz = function`) · `purchProductTokens` (فيها `var nz = function` أيضاً) · `gmt-suggest.js:48-52` (نمط تحويل الأرقام العربية+الفارسية — **للقراءة بس، لا تعدّله**) · `tests/harness/t_brain_purch.js` · `orders.html` · `t_brain_stock.js` · `t_brain_bank.js` · `t_brain_advise.js` · `t_brain_advise2.js`
- الوضع الحالي (مفحوص): `GMTBrain._localAnswer('كم 250d عنا')` ⇒ جواب مخزون صحيح، لكن `'كم ٢٥٠d عنا'` و`'كم ۲۵۰d عنا'` و`'كم الكفر 250d عنا'` ⇒ **فاضي** (ويروح للعقل الخارجي). الأسباب: (١) `latinNum` (`gmt-brain.js:169`) بيحوّل `٠-٩` بس، مو الفارسية `۰-۹` ولا العرض الكامل · (٢) مسار المخزون بـ`localAnswer` بيستعمل `searchTerm(qs0)` على نصّ **ما انحوّلت أرقامه** · (٣) «الكفر» بتنطلب حرفياً بالاسم فما بتطابق «كفر Canon 250D» (بينما `purchTerms` بيشيل «ال») · (٤) دالّة `nz` (توحيد ا/أ/إ/آ · ة/ه · ى/ي) منسوخة مرّتين (`purchProductTokens` و`localAnswer`) وما بتشيل التشكيل ولا التطويل.
- الخطوات:
  1. **استبدل** سطر `function latinNum(s) { … }` الوحيد (مرساة: يبدأ بـ`function latinNum(s) { return String(s || '').replace(/[٠-٩]/g`) بثلاث دوالّ (كلّها صافية بنفس المكان):
     - `function normDigits(s)`: `String(s == null ? '' : s)` ثمّ `.replace(/[\u0660-\u0669]/g, c => c.charCodeAt(0) - 0x660)` · `.replace(/[\u06F0-\u06F9]/g, c => c.charCodeAt(0) - 0x6F0)` · `.replace(/[\uFF10-\uFF19]/g, c => c.charCodeAt(0) - 0xFF10)` · `.replace(/\u066B/g, '.')` (الفاصلة العشرية العربية `٫`) · `.replace(/\u066C/g, '')` (فاصل الآلاف `٬`). (اكتب دوالّ عاديّة `function (c) {…}` — الملفّ ES5 بالأسلوب.)
     - `function latinNum(s) { return normDigits(s); }` (الاسم محفوظ — كلّ المستعملين بيستفيدوا).
     - `function normAr(s)`: `normDigits(s)` ثمّ `.toLowerCase()` · `.replace(/[\u064B-\u065F\u0670\u0640]/g, '')` (تشكيل + تطويل) · `.replace(/[إأآا]/g, 'ا')` · `.replace(/ة/g, 'ه')` · `.replace(/ى/g, 'ي')`.
     - `function stripAl(w)`: `w = String(w || '').replace(/[\u064B-\u065F\u0670\u0640]/g, ''); var m = /^(?:[بوفلك])?ال(?=[\u0600-\u06FF]{3,}$)/.exec(w); return m ? w.slice(m[0].length) : w;` (بيشيل «ال/بال/وال/فال/لال/كال» فقط إذا الباقي ≥٣ حروف عربيّة بحتة).
  2. **أوّل `localAnswer`:** غيّر السطر `var qn = String(question || '');` (مرساة وحيدة) إلى `var qn = normDigits(String(question || ''));` (تعليق `/* (BRAIN-X02) */`).
  3. **مسار المخزون:** بعد سطر `var terms = (searchTerm(qs0) || []).filter(…);` (مرساة: `var terms = (searchTerm(qs0)`) زيد سطراً جديداً **منفصلاً** (ما تعدّل السطر الطويل): `terms = terms.map(stripAl).filter(Boolean);`.
  4. **توحيد `nz`:** بالمكانين (`var nz = function (x) {…}` بـ`purchProductTokens` و`var nz = function (s) {…}` بـ`localAnswer` — كلاهما بنفس المحتوى `String(x||'').toLowerCase().replace(/[إأآا]/g,'ا')…`) استبدل الجسم بـ`var nz = normAr;` (سطر لكلّ مكان).
  5. اختبار `tests/harness/t_brain_digits.js` (صفحة `orders.html` أدمن): بذور `products`: `{name:'Canon EOS 250D Kit', barcode:'C250', price:600, group_name:'كاميرات', haleb:2}` · `{name:'كفر Canon 250D', barcode:'C250C', price:20, group_name:'كفرات', haleb:1}`. الفحوص:
     - `'كم 250d عنا'` ⇒ يحوي `Canon EOS 250D Kit` (خط أساس) · `'كم ٢٥٠d عنا'` ⇒ نفسه · `'كم ۲۵۰d عنا'` (فارسية) ⇒ نفسه.
     - `'كم الكفر 250d عنا'` ⇒ يحوي `كفر Canon 250D` **ولا يحوي** `EOS`.
     - `'كم كَفر 250d عنا'` (تشكيل) ⇒ يحوي `كفر Canon 250D`.
     - مجال السعر بأرقام فارسية: `await GMTBrain._advise('زبون بدو اضاءة بحدود ۵۰ دولار')` ⇒ `r.price.target === 50`. وبعربية-هندية `٥٠` ⇒ نفسه.
     - فحص ثابت: النصّ المصدري لـ`gmt-brain.js` يحوي `\u06F0-\u06F9` (أو `۰-۹`) داخل `normDigits`، ولا يحوي `var nz = function` بعد التعديل.
     - لا أخطاء JS. وأعد تشغيل `t_brain_purch.js` (فيه «٤٣٠» عربية) ⇒ يمرّ.
- ممنوع:
  - لا تغيّر `kbNorm` ولا مفاتيح سجلّ المعرفة (`KB_KEY`) — تغييرها بيبطّل المخزّن عند الناس.
  - لا تلمس `gmt-suggest.js` ولا `GMTSuggest.fuzzyProducts`.
  - ما تحذف اسم `latinNum` (مستعمَل بـ٨ مواضع على الأقل).
  - ما تطبّق `stripAl` على الأرقام/اللاتينية ولا على الكلمات اللي الباقي منها <٣ حروف («الله» تضلّ «الله»).
- القبول: `node tests/harness/t_brain_digits.js` ⇒ `ALL PASS` · `t_brain_purch.js` · `t_brain_stock.js` · `t_brain_bank.js` (١٠٠٪) · `t_brain_advise.js` · `t_brain_advise2.js` بلا تغيير.
- المزالق:
  - تحويل الأرقام بأوّل `localAnswer` بيأثّر على كلّ الفروع تحته (مقصود) — بس `bank` entries من نوع `intent` بتستدعي `stockIntent(b.q)` مباشرةً (بلا `localAnswer`) فما بتتأثّر.
  - مسافة بين الرقم والواحدة («٢٥٠ d») مو مطلوبة هون — لا توسّع النطاق.
  - `\u066C` (فاصل الآلاف) حذفه بيدمج «١٬٠٠٠» ⇒ «1000» — تأكّد إنّه ما بيكسر `parseNeed`.
  - الملفّ بأسلوب ES5 (`var` · `function`) — لا أسهم ولا `let`.
- الحجم: ص (ملفّان · ≈٣٠ سطر)

### BRAIN-X03
- العنوان: بناء صغير — «كفالة السيريال SN123456 سارية؟»: العقل بيقرا جدول الكفالات (قراءة بس) ويقول سارية/منتهية/ملغاة بلا ما يكشف اسم الزبون ولا هاتفه
- كلام المالك: «ادرس كلّ شي (الأوردرات · المشتريات · الباقي) …» (seq 1157 · BRAIN-D02) · «نشغل ايضا العقل بقوه اكبر …» (س1176 · A1176 · BRAIN-D01 م٢ بيانات حيّة). مرتبط ببند الخطّة **BRAIN-D01**.
- الملفّات: `gmt-brain.js` · `tests/harness/t_brain_warranty.js` (جديد)
- للقراءة: `gmt-brain.js`: `compatIntent`/`compatAnswer` (نمط «نيّة + جواب» + `q('MAIN', …)`) · `FAQ` (إدخال `/كفال/` — سؤال «كيف» ما لازم يتغيّر) · `h()` · `guarantee_admin.html` (`TABLE_NAME = 'warranties'` ≈١٥٤ · حقول البحث `FIELDS` ≈٢٩٢ · `expiry_date` ≈٤٧٩) · `tests/harness/t_device_lookup.js` (نمط بذر `warranties`) · `سجل_الأجهزة.html` · `orders.html` · `home.html` · `guarantee.html` · `t_brain_bank.js` · `t_brain_compat.js` · `t_brain_stock.js`
- الوضع الحالي: ما في أيّ معالج للكفالة بـ`gmt-brain.js` (`grep -n "warranties" gmt-brain.js` ⇒ لا شي). سؤال «كفالة السيريال SN123456 سارية؟» ⇒ `GMTBrain._localAnswer(...)` فاضي ⇒ ذكاء خارجي بلا بيانات.
- الأعمدة الحقيقية (مسموح بس هي) من جدول `warranties`: `short_id, product_name, serial_no, invoice_no, status, activation_status, expiry_date` (+ `customer_name, phone_no, created_at, purchase_date, warranty_type, cancel_reason, created_by, id` — **ممنوع** اختيار `customer_name` و`phone_no` بالاستعلام). القيم: `status` ∈ `active|cancelled` · `activation_status` = `activated` أو غيره (بانتظار) · `expiry_date` تاريخ `YYYY-MM-DD` أو `null`.
- الخطوات:
  1. **قبل** `async function compatAnswer(qn) {` (مرساة) زيد:
     - `function warrantyToken(qn)`: `var t = latinNum(String(qn||'')).replace(/[؟?!,،:؛()«»"]/g,' ');` اقسم على المسافات، وخُد أوّل كلمة تطابق `/^[A-Za-z0-9][A-Za-z0-9\-\/]{3,39}$/` وفيها رقم واحد على الأقلّ **و**(حرف لاتيني واحد على الأقلّ **أو** ≥٦ أرقام). استبعد أشكال الهاتف (`^0?9\d{8}$` · `^(00)?9639\d{8}$`) وأشكال التاريخ (`^\d{4}-\d{2}-\d{2}$`). ارجع الكلمة أو `''`. (الأحرف المسموحة بتمنع كسر `or`/الفواصل بالـURL.)
     - `function warrantyIntent(qn)`: `/(كفال|ضمان|warranty)/i.test(qn) && !!warrantyToken(qn) && !/^\s*(?:طيب[\s.،]+)?(كيف|شلون|ليش|ليه|وين)(\s|$)/.test(String(qn||'').trim())`.
     - `async function warrantyAnswer(qn)`: `var tk = warrantyToken(qn); if (!tk) return null; var enc = encodeURIComponent('*' + tk + '*'); var rows = await q('MAIN', 'warranties?select=short_id,product_name,serial_no,invoice_no,status,activation_status,expiry_date&or=(serial_no.ilike.' + enc + ',short_id.ilike.' + enc + ',invoice_no.ilike.' + enc + ')&limit=5'); if (!Array.isArray(rows)) return null;` (سلسلة وحدة تبدأ بـ`'warranties?select=`). فضّل المطابقة **التامة** (حالة أحرف غير حسّاسة) على الجزئيّة: `var ex = rows.filter(r => [r.serial_no, r.short_id, r.invoice_no].some(v => String(v||'').toLowerCase() === tk.toLowerCase())); if (ex.length) rows = ex;`.
     - لا نتائج ⇒ `'🛡️ ما لقيت كفالة بالرقم <b dir="ltr">' + h(tk) + '</b> — تأكّد من السيريال/رقم الكفالة/رقم الفاتورة' + (adm ? '، أو دوّر بـ<a href="سجل_الأجهزة.html" style="font-weight:900">سجلّ الأجهزة</a> (IMEI أو الرقم التسلسلي).' : '، أو افتح الفاتورة ⇠ «🛡 كفالة».') + '<br><span …>⚡ بحث فوري — بلا استهلاك رصيد</span>'` (`adm` بنفس طريقة `GMTRole.isAdmin` بـtry/catch).
     - سطر لكلّ كفالة (أوّل ٣): `'🛡️ <b>' + h(r.product_name || '—') + '</b> · ' + label + (exp ? ' · ينتهي <b dir="ltr">' + h(exp) + '</b>' : ' · بلا تاريخ انتهاء') + ' · ' + (r.activation_status === 'activated' ? 'مفعّلة' : 'بانتظار التفعيل') + '<br><span style="font-size:11px;color:#526077">رقم الكفالة <span dir="ltr">' + h(r.short_id||'—') + '</span> · السيريال <span dir="ltr">' + h(r.serial_no||'—') + '</span></span>'` حيث `label`: `status==='cancelled'` ⇒ «<b style="color:#b91c1c">ملغاة</b>» · وإلّا إذا `exp` أقلّ من تاريخ اليوم المحلّي (سلسلة `YYYY-MM-DD` تُبنى من `getFullYear/getMonth/getDate`) ⇒ «<b style="color:#b91c1c">منتهية</b>» · وإلّا «<b style="color:#15803d">سارية</b>» (وإذا ≤٣٠ يوم للانتهاء: أضف « ⚠️ قريبة الانتهاء»). **ممنوع** ذكر اسم الزبون أو هاتفه.
     - ختام: `'<br><span style="font-size:11px;color:#526077">⚡ من جدول الكفالات (قراءة) — بلا استهلاك رصيد</span>'`.
  2. **خطّاف واحد** داخل `localAnswer` **قبل** التعليق `/* (BRAIN-D01) سؤال توافق (بلا ميزانية/زبون)`: `/* (BRAIN-X03 · seq 1157) سؤال كفالة بسيريال/رقم ⇒ من جدول الكفالات (قراءة) */ if (warrantyIntent(qn)) { try { var wa = await warrantyAnswer(qn); if (wa) return wa; } catch (_) {} }`.
  3. الاختبار `tests/harness/t_brain_warranty.js` (`orders.html` أدمن + `home.html` موظّف): بذور `warranties`: `{short_id:'WT-1', customer_name:'زبون سرّي اختبار', phone_no:'0900000001', product_name:'Canon 250D', serial_no:'SN123456', status:'active', activation_status:'activated', expiry_date:'2099-01-01', invoice_no:'S-1'}` · `{short_id:'WT-2', product_name:'Old Cam', serial_no:'SN654321', status:'active', expiry_date:'2020-01-01', invoice_no:'S-2'}` · `{short_id:'WT-3', product_name:'Cancelled Cam', serial_no:'SN777777', status:'cancelled', expiry_date:'2099-01-01', invoice_no:'S-3'}`. الفحوص:
     - `'كفالة السيريال SN123456 سارية؟'` ⇒ يحوي `Canon 250D` و`سارية` و`2099-01-01` و`مفعّلة`، **ولا يحوي** `زبون سرّي` ولا `0900000001`.
     - `'هل كفالة SN654321 منتهية'` ⇒ `منتهية` · `'كفالة WT-3'` ⇒ `ملغاة` · `'ضمان الجهاز SN999999'` ⇒ `ما لقيت كفالة` (أدمن: يحوي `سجل_الأجهزة.html` — موظّف: ما يحوي `href`).
     - `'كفالة 0900000001'` (شكل هاتف) ⇒ **ما يحوي** `زبون سرّي` (ولا يحوي `ما لقيت كفالة` — الدالّة بترجع `null`).
     - `'كيف بعمل كفالة'` ⇒ لسّا يحوي «🛡 كفالة» (إدخال FAQ القديم) · `'وين بعمل كفالة'` ⇒ لسّا يحوي `href="guarantee.html"` (بنك الأسئلة `where`).
     - فحص ثابت: طابق `/'warranties\?select=([a-z_,]+)&or=\(([^']+)/` بالمصدر؛ كلّ الأعمدة ضمن المسموح، **ولا `customer_name` ولا `phone_no`**.
     - لا أخطاء JS.
- ممنوع:
  - لا كتابة/تعديل كفالات (لا `PATCH`) ولا استدعاء RPC (`warranty_event`…) · لا اسم زبون ولا هاتف بالجواب أو بالاستعلام.
  - لا تغيّر إدخال `FAQ /كفال/` ولا قاعدة «وين/كيف» · لا تلمس `guarantee_admin.html`.
  - لا رقم/سيريال حقيقي بالاختبار.
- القبول: `node tests/harness/t_brain_warranty.js` ⇒ `ALL PASS` · `t_brain_bank.js` (١٠٠٪) · `t_brain_compat.js` · `t_brain_stock.js` بلا تغيير.
- المزالق:
  - `or=(…)` بـPostgREST: الفواصل والأقواس بالقيمة بتكسره — لهيك قيد الأحرف بـ`warrantyToken` (لا تسمح بـ`,` `(` `)` `.` ).
  - سيريالات حقيقية فيها أقواس/مسافات (`S/N (21)490…` بـ`t_device_lookup.js`) **ما بتنلقط** بهالنسخة — مقبول (النسخة الأولى)؛ لا توسّع الأحرف.
  - مقارنة التاريخ نصّية `YYYY-MM-DD` — لا `new Date(exp)` بالمنطقة الزمنية (بيطلع يوم أقلّ).
  - الصلاحيات: `سجل_الأجهزة.html` أدمن فقط ⇒ رابطها للأدمن بس (`GMTRole.isAdmin`).
- الحجم: و (ملفّان · ≈٦٠ سطر)

### BRAIN-X04
- العنوان: تعديل — بنك الأسئلة: شحناتي بأوروبا + الإشعارات (إدخالات `FAQ` + ٨ أسئلة بالبنك) من وثائق موجودة
- كلام المالك: «العقل درّبه أنت على كلّ شي — حتى على الأسئلة والاقتراحات» (seq B1078 · TASK-B0553 — مقتبس بترويسة `gmt-brainbank.js`) · «ادرس كلّ شي (الأوردرات · المشتريات · الباقي) …» (seq 1157 · BRAIN-D02: «بنك الأسئلة ٥٧ ⇒ ١٥٠» ✅ — هالتذكرة توسعة).
- الملفّات: `gmt-brain.js` (إدخالان بأوّل `FAQ` فقط) · `gmt-brainbank.js` · `tests/harness/t_brain_faq_eu_notif.js` (جديد)
- للقراءة: `gmt-brain.js`: `var FAQ = [` + بوّابة «كيف/شلون/وين بلاقي…» داخل `localAnswer` (`if (/^(كيف|شلون|وين بلاقي|من وين|كيفية|شو بعمل|شو أعمل|شو اعمل)/.test(qn.trim())`) · `selfTest` (نوع `how`: `b.has.test(نصّ الجواب بلا وسوم)`) · `gmt-brainbank.js` (صيغة `{ q, t:'how', has:/…/ }` ≈ السطر ٩٨–١٠١ · آخر المصفوفة) · `docs/خريطة_الإشعارات_الكاملة.md` (§التفضيلات) · `مركز_الإشعارات.html:64-65,153` (زرّ «⚙️ الإعدادات» ⇒ `GMTPush.openPanel()`) · `purchase.html:395,1445` (زرّ «📦 شحناتي بأوروبا» و`?eu=1`) · `gmt-euparcels.js:273,315,383,394` (نصوص الأزرار والبحث) · `tests/harness/t_brain_bank.js` · `إدارة_الإشعارات.html` · `orders.html`
- الوضع الحالي: سؤال «كيف اطفي اشعارات المبيعات» ⇒ العقل بيعرض **قائمة أدوات** (مركز/إدارة الإشعارات) بلا ما يقول وين الإعدادات ولا شو المجموعات (`GMTBrain._localAnswer` ⇒ «📍 لقيتلك هالأدوات»)؛ وأسئلة «كيف بضيف شحنة من اوروبا» ما إلها إدخال بـ`FAQ` ولا بالبنك (`grep -c "اوروبا" gmt-brainbank.js` ⇒ ٠). البنك الحالي ٢٦٦ سؤال: `where` ١٢٢ · `intent` ٧٠ · `advise` ٤٤ · `how` ٣٠.
- الخطوات:
  1. **أوّل `var FAQ = [`** (مرساة، بعد السطر مباشرةً — قبل إدخال `/مرتجع|ارجاع…/`) زيد **إدخالين حرفياً** (لا تغيّر نصّهم — مأخوذين من الوثائق أعلاه):
     ```js
     /* (BRAIN-X04) شحناتي بأوروبا — purchase.html:395 · gmt-euparcels.js:273/315/394 */
     [/(قطعة|شحنة|شحنات|طرد|طرود|تتبع|تتبّع|اشتريت|شراء).*(اوروبا|أوروبا|اوربا|أوربا)|(اوروبا|أوروبا|اوربا|أوربا).*(قطعة|شحنة|شحنات|طرد|طرود|تتبع|تتبّع)/, 'شحناتي بأوروبا (للإدارة): «المشتريات» ⇠ زرّ «📦 شحناتي بأوروبا» — أو افتحها مباشرةً: <a href="purchase.html?eu=1" style="font-weight:900">شحناتي بأوروبا</a>. لقطعة جديدة: «＋ قطعة جديدة» ⇠ الصق رسالة الشراء (Kleinanzeigen · eBay) أو اكتب: اسم القطعة + كلفتها + رقم التتبّع. بلا رقم تتبّع؟ زرّ «🔢 أضف رقم التتبّع» على القطعة. والبحث بالاسم أو رقم التتبّع أو البائع.'],
     /* (BRAIN-X04) الإشعارات — docs/خريطة_الإشعارات_الكاملة.md §التفضيلات · مركز_الإشعارات.html:64-65 */
     [/(اشعار|إشعار|تنبيه)/, 'إعدادات الإشعارات لكلّ جهاز: <a href="مركز_الإشعارات.html" style="font-weight:900">مركز الإشعارات</a> ⇠ زرّ «⚙️ الإعدادات» — فيها تسع مجموعات بتطفّي أيّ وحدة منها: الأوردرات · النقل · العروض · الأسعار · المخزون · المبيعات · المالية · المتجر · التحديثات. وقواعد «مين بيوصله شو» للإدارة بـ<a href="إدارة_الإشعارات.html" style="font-weight:900">إدارة الإشعارات</a>.'],
     ```
  2. بآخر مصفوفة `B` بـ`gmt-brainbank.js` (قبل `];` الأخيرة، بعد آخر إدخال `where`) زيد قسماً بتعليق `/* ── (BRAIN-X04) شحنات أوروبا + الإشعارات ── */` و٨ إدخالات `how`:
     - `{ q: 'كيف بضيف شحنة من اوروبا', t: 'how', has: /شحناتي بأوروبا/ }`
     - `{ q: 'كيف بضيف رقم تتبع لطرد اشتريته من اوروبا', t: 'how', has: /أضف رقم التتبّع/ }`
     - `{ q: 'كيف بسجل قطعة اشتريتها من اوروبا', t: 'how', has: /الصق رسالة الشراء/ }`
     - `{ q: 'كيف ببحث عن شحنة اوروبا برقم التتبع', t: 'how', has: /رقم التتبّع/ }`
     - `{ q: 'كيف اطفي اشعارات المبيعات', t: 'how', has: /تسع مجموعات/ }`
     - `{ q: 'كيف اوقف الاشعارات عن جهازي', t: 'how', has: /⚙️ الإعدادات/ }`
     - `{ q: 'كيف بغير اعدادات الإشعارات', t: 'how', has: /مركز الإشعارات/ }`
     - `{ q: 'كيف بعرف مين بيوصله اشعار الطلب الجديد', t: 'how', has: /إدارة الإشعارات/ }`
     (كلّها تبدأ بـ«كيف» عمداً — بتمرّ من بوّابة `FAQ`. إذا سؤال انلقط بفرع أبكر وفشل بالبنك ⇐ **غيّر صياغة السؤال** بس، ما تغيّر `purchIntent` ولا غيره.)
  3. الاختبار `tests/harness/t_brain_faq_eu_notif.js` (`orders.html` أدمن): (أ) كلّ سؤال من الـ٨ عبر `GMTBrain._localAnswer(q)` ⇒ نصّه (بلا وسوم) يطابق `has` تبعه. (ب) `await GMTBrain.selfTest()` ⇒ `score === 100` و`byType.how.total >= 38` (كان ٣٠). (ج) **عدم التأثير على الجوار:** `'كيف بعمل كفالة'` ⇒ لسّا «🛡 كفالة» · `'كيف اعمل مصروف'` ⇒ لسّا فيه «تسجيل مصروف» · `'وين مركز الإشعارات'` ⇒ لسّا فيه `href="مركز_الإشعارات.html"` · `'كم باقي r100'` (أو أيّ سؤال مخزون) ⇒ ما يحوي `تسع مجموعات`. (د) فحص ثابت: كلّ رابط `href="…"` داخل الإدخالين الجديدين بـ`FAQ` هو ملفّ موجود فعلاً (`fs.existsSync` بجذر المستودع، بعد حذف `?…`): `purchase.html` · `مركز_الإشعارات.html` · `إدارة_الإشعارات.html`. (هـ) لا أخطاء JS.
- ممنوع:
  - لا تغيّر نصّ الإدخالين (الحقائق متحقَّقة من الوثائق) ولا تضيف حقائق جديدة (مثلاً عن «الموازنة» — ما في أداة موازنة بسجلّ الأدوات تتحقّق منها).
  - لا تعدّل إدخالات `FAQ` أو أسئلة البنك الموجودة · لا تلمس `selfTest` · لا تضيف أنواعاً جديدة للبنك.
  - ما تحذف/تغيّر أيّ سؤال بالبنك (العلامة لازم تضلّ ١٠٠٪).
- القبول: `node tests/harness/t_brain_faq_eu_notif.js` ⇒ `ALL PASS` · `node tests/harness/t_brain_bank.js` ⇒ ١٠٠٪ (٢٧٤ سؤال).
- المزالق:
  - إدخال الإشعارات بأوّل `FAQ` لأنّ `/كفال|مصروف/`… ما بتحوي «إشعار» لكن لو انحطّ آخراً أيّ إدخال أبكر بيسبقه — خلّيه أوّلاً.
  - البنك بيشتغل على `localAnswer` كلّه (مو `FAQ` وحدها) — فرع `purchIntent` بيستثني أسئلة «كيف…» بأوّل ٨ حروف؛ «شلون…» ما بيستثنيها (لهيك كلّها «كيف»).
  - `has` بيُفحص على النصّ **بلا وسوم** (فالرابط ما بيظهر كنصّ) — لا تكتب `has: /href/`.
  - الإيموجي والنقاط `·` والأقواس «» لازم تنكتب حرفياً (Unicode)، ما تبدّلها بنصّ لاتيني.
- الحجم: ص (٣ ملفّات · ≈٢٥ سطر)

### BRAIN-X05
- العنوان: بناء صغير — «📊 تقرير الأسئلة الفاشلة» للأدمن: الأسئلة اللي ما عرف يجاوبها مجمَّعة بالتكرار وبالنوع (رسالة بالمحادثة، قراءة بس)
- كلام المالك: «العقل دوما يطلع على الب عم يصير وعم يتحدث ليعرف يجاوب ويتدرب …» (seq 1589 · م-B1680) · «ويعرف يفرز» (seq 1590 · م-B1681) — وخطّة **BRAIN-D05**: «الجاي: يتعلّم من الأسئلة الفاشلة المفروزة (تقرير حسب النوع)» · BRAIN-D02: «سجلّ الأسئلة الفاشلة» ✅.
- الملفّات: `gmt-brain.js` · `tests/harness/t_brain_failrep.js` (جديد)
- للقراءة: `gmt-brain.js`: `BL_TYPES` + `blType(q)` (فرز النوع) · `brainLogPanel` (نمط جلب `gmt_brain_log` بـ`db('MAIN')` وترويسات `apikey`/`Authorization`) · `kbNorm` · `brainLog` (الكتابة — لا تلمسها) · مصفوفة `chips` بـ`openPanel` (سطر `['📜 أسئلة ما عرف يجاوبها', '__BRAINLOG__']` ومرشّح `_admChip`) · معالج `__SELFTEST__` داخل `send` (نمط `add('bot', …)` ثمّ `.querySelector('div').innerHTML`) · `tests/harness/t_brain_log.js` و`t_brain_log_types.js` (نمط الاختبار وبذور `gmt_brain_log`) · `home.html` · `t_brain_autotest.js`
- الوضع الحالي: لوحة «📜 أسئلة ما عرف يجاوبها» بتعرض الأسئلة **واحد واحد** (آخر ٢٠٠) مع فلتر النوع — بس ما في تجميع للأسئلة المتكرّرة (نفس السؤال بصيغ مختلفة ٥ مرّات = ٥ أسطر) ولا ملخّص «وين العقل بيفشل أكتر». الأعمدة المستعملة فعلاً بالكود: `gmt_brain_log`: `id, page, by_name, q, src, answer, reviewed, reviewed_by, created_at` (`src` ∈ `local|shared|kb|llm|nf|err|cc`).
- الخطوات:
  1. **قبل** `async function askJSON(` (مرساة) زيد:
     - `function blGroup(rows)` صافية: لكلّ صفّ `k = kbNorm(r.q)` (فاضي ⇒ تجاهل)؛ جمّع بالمفتاح ⇒ `{ k, q: أحدث نصّ للسؤال, n: العدد, src: {nf:n,err:n,llm:n}, last: أكبر created_at كنصّ, type: blType(q) , pages: عدد الصفحات المختلفة }` ثمّ رتّب **تنازلياً بـ`n`** ثمّ بأحدث `last`. ارجع المصفوفة.
     - `async function blReport()`: `var d = db('MAIN'); if (!d) return '<i>ما في اتصال بالقاعدة هلّق.</i>'; var rows = []; try { var r = await fetch(d.url + '/rest/v1/gmt_brain_log?select=id,q,src,page,created_at&src=in.(nf,err,llm)&reviewed=is.null&order=id.desc&limit=500', { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } }); rows = r.ok ? await r.json() : []; } catch (_) {}` (سلسلة REST وحدة تبدأ بـ`/rest/v1/gmt_brain_log?select=id,q,src,page,created_at`). إذا `!rows.length` ⇒ `'✅ ما في أسئلة فاشلة معلّقة.'`.
     - الناتج HTML: (١) سطر عنوان `📊 <b>N سؤال فاشل بـM صيغة</b> (آخر ٥٠٠ سجلّ غير مراجَع)`؛ (٢) سطر الأنواع: لكلّ نوع من `BL_TYPES` فيه عدد>٠ ⇒ `label + ' ' + العدد` مرتّبة تنازلياً — وبعدها سطر `<b>الأكثر فشلاً:</b> <label أعلى نوع>`؛ (٣) أعلى ١٥ مجموعة: `'<b>' + g.n + '×</b> «' + h(g.q.slice(0,90)) + '» <span style="font-size:11px;color:#64748b">' + (label النوع) + ' · آخر مرّة ' + h(String(g.last).slice(0,10)) + '</span>'` سطر لكلّ مجموعة؛ (٤) تذييل: `'<span style="font-size:11px;color:#526077">لتعليم العقل جواب: «📜 أسئلة ما عرف يجاوبها» ⇠ ✍️ علّمه — القائمة هون للقراءة بس.</span>'`. كلّ نصّ من القاعدة بـ`h(...)`.
  2. **زرّ:** بعد السطر `['📜 أسئلة ما عرف يجاوبها', '__BRAINLOG__'],` زيد `['📊 تقرير الأسئلة الفاشلة', '__BRAINREP__'],`. **المرشّح:** بسطر `chips = chips.filter(function (c) { return (…` استبدل النصّ الحرفي `(c[1] !== '__BRAINLOG__' || _admChip)` بـ`(c[1] !== '__BRAINLOG__' || _admChip) && (c[1] !== '__BRAINREP__' || _admChip)` (الأدمن بس).
  3. **المعالج:** بعد السطر `if (q === '__BRAINLOG__') { brainLogPanel(); return; }` زيد: `if (q === '__BRAINREP__') { add('me', '📊 تقرير الأسئلة الفاشلة'); var rp = add('bot', '<span style="opacity:.5">عم أجمّع السجلّ…</span>'); try { rp.querySelector('div').innerHTML = await blReport(); } catch (e) { rp.querySelector('div').innerHTML = 'تعذّر: ' + h(e.message); } log.scrollTop = log.scrollHeight; return; }` (نمط `__SELFTEST__` بالضبط).
  4. الاختبار `tests/harness/t_brain_failrep.js` (نمط `t_brain_log.js`): بذور `gmt_brain_log`: ٣ صفوف لنفس السؤال بصيغ مختلفة (`'كم عندنا dji neo ؟'` · `'كم عندنا DJI neo'` · `'كم عندنا  dji neo؟'`) `src:'nf'` · صفّ `src:'llm'` سؤال `'وين وصل طرد 99999990001'` · صفّ `src:'local'` (**يُستبعد**) · صفّ `src:'nf', reviewed:'taught'` (**يُستبعد**). الفحوص: (أ) أدمن: افتح `GMTBrain.open()` ثمّ زرّ فيه `تقرير الأسئلة الفاشلة` موجود وبنقرته بيطلع نصّ فيه `3×` و`2 صيغة` و`الأكثر فشلاً` و`99999990001` (سؤال الـllm) **ولا يحوي** `سؤال محلّي جاوبه` ولا `سؤال معلّم` (المستبعدين) · (ب) جلسة موظّف (`H.STAFF_INIT` على `home.html`): الزرّ **غير موجود** · (ج) سجلّ فاضي ⇒ `ما في أسئلة فاشلة` (امسح البذور بـ`H.seed()` جديد) · (د) فحص ثابت: طابق `/\/rest\/v1\/gmt_brain_log\?select=([a-z_,]+)&src=in/` بالمصدر ⇒ أعمدة ضمن `id,q,src,page,created_at,reviewed,by_name,answer` · (هـ) لا أخطاء JS · (و) `t_brain_log.js` و`t_brain_log_types.js` بلا تغيير.
- ممنوع:
  - لا كتابة بـ`gmt_brain_log` (لا `PATCH/POST`) ولا علامة «مراجَع» — القراءة فقط.
  - لا تلمس `brainLog` ولا `brainLogPanel` ولا `BL_TYPES`/`blType` (استعملهم كما هم).
  - لا يظهر الزرّ لغير الأدمن · لا اسم موظّف (`by_name`) بالتقرير.
- القبول: `node tests/harness/t_brain_failrep.js` ⇒ `ALL PASS` (أ–هـ) · `t_brain_log.js` · `t_brain_log_types.js` · `t_brain_autotest.js` بلا تغيير.
- المزالق:
  - `kbNorm` بتشيل علامات الترقيم والهمزات فالصيغ الثلاث بتتجمّع — لا تكتب تطبيعاً جديداً.
  - `blType` بتعتمد على `stockIntent`… داخلها `try/catch` — لا تستدعيها خارج `blGroup`.
  - ترتيب المرشّح: الزرر الجديد لازم ينضاف للمرشّح وإلّا بيظهر لكلّ الموظّفين.
  - `log`/`add` متاحين فقط داخل `send` (نطاق `openPanel`) — حطّ المعالج هناك، مو برّا.
- الحجم: و (ملفّان · ≈٥٥ سطر)

### BRAIN-X06
- العنوان: تعديل — رسالة «ما لقيت شي ضمن هالشروط» أذكى: أقرب خيارين خارج الميزانية + وين تسجّل الطلب
- كلام المالك: «شوف الغباء … اطلب 50 دولار وما حولها يعني بحوالي 50 دولار ما ممكن اكثر شوي ممكن اقل شوي … غلط ايضا سالته سؤال في النظام ما اعرفه» (س1077 · BRAIN-F01) · B1086 «رسالته جامدة بلا خيارات ولا شغل» (مقتبس بتعليق `adviseHTML`).
- الملفّات: `gmt-brain.js` · `tests/harness/t_brain_advise_empty.js` (جديد)
- للقراءة: `gmt-brain.js`: `adviseCandidates` (متغيّرات `inGroup` · `keys` · `B`/`W` · `out` وسطر `return { price: B ?` بآخرها) · `adviseHTML` (سطر `if (!top.length) return html + '<b>ما لقيت شي ضمن هالشروط.</b>…`) · `chips(qs, empty)` · `btn(act, label, data, strong)` · معالج `a === 'open'` بنافذة الأزرار · `gmt-tools.js` (إدخال `طلبات_غير_متوفرة.html` — `a:'admin'`) · `tests/harness/t_brain_advise.js` (نمط) · `orders.html` · `home.html` · `t_brain_advise2.js` · `t_brain_review_fixes.js` · `t_brain_bank.js`
- الوضع الحالي (مفحوص): `GMTBrain._localAnswer('زبون بدو اضاءة بحدود 5 دولار')` ⇒ «🧩 فهمت: النوع: إضاءة · حوالي 5$ (3–7) … **ما لقيت شي ضمن هالشروط.**» + أزرار «بس المتوفّر / اسأل العقل» فقط — ما بيقول إذا في خيار قريب بره الميزانية ولا وين تتسجّل الحاجة اللي الزبون طلبها ومش عندنا.
- الأعمدة الحقيقية: **ما في استعلام REST جديد** — بيستعمل نفس `ALL` (`products?select=*&price=gt.0&limit=3000`) و`inv_columns` اللي بـ`adviseCandidates` (أعمدة المنتجات المستعملة: `id, name, barcode, price, group_name` + أعمدة الفروع من `keys`).
- الخطوات:
  1. **`adviseCandidates`:** **قبل** السطر `return { price: B ? { target: B.target …` (مرساة: `return { price: B ?`) زيد:
     ```js
     /* (BRAIN-X06 · س1077) ما في ضمن الشروط ⇒ أقرب خيارين من نفس النوع (خارج الميزانية) */
     var near = [];
     if (!out.length && inGroup.length && B) {
       var ref = B.target != null ? B.target : (B.max != null ? B.max : B.min);
       if (ref != null) near = inGroup.slice().sort(function (a, b) { return Math.abs((Number(a.price) || 0) - ref) - Math.abs((Number(b.price) || 0) - ref); }).slice(0, 2).map(function (p) {
         return { id: p.id, name: p.name, price: Number(p.price) || 0, stock: keys.reduce(function (s, k) { return s + (Number(p[k]) || 0); }, 0) }; });
     }
     ```
     وبآخر سطر الـ`return` غيّر النصّ الحرفي `rows: out, relaxed: relaxed, need: need };` إلى `rows: out, relaxed: relaxed, need: need, near: near, groupEmpty: !inGroup.length };`.
  2. **`adviseHTML`:** استبدل السطر `if (!top.length) return html + '<b>ما لقيت شي ضمن هالشروط.</b><div style="margin-top:6px">' + chips(qs, true) + '</div></div>';` بكتلة: `if (!top.length) { var adm0 = false; try { adm0 = !!(global.GMTRole && GMTRole.isAdmin && GMTRole.isAdmin()); } catch (_) {}` ثمّ نفس العبارة الأولى `html += '<b>ما لقيت شي ضمن هالشروط.</b>'` (النصّ ما بيتغيّر) ثمّ:
     - إذا `adv.near && adv.near.length`: `'<div style="font-size:12.5px;margin-top:6px">أقرب خيارات من نفس النوع (خارج الميزانية):</div>' +` سطر لكلّ واحد: `'• <b>' + esc2(n.name) + '</b> — <b dir="ltr">$' + n.price + '</b> · ' + (n.stock > 0 ? 'متوفّر ' + n.stock : 'مو متوفّر هلّق') + ' ' + btn('open', '🔎 فتح', { id: n.id })`.
     - وإلّا إذا `adv.groupEmpty`: `'<div style="font-size:12.5px;margin-top:6px">ما عندنا أصلاً صنف بهالنوع بالجرد هلّق.</div>'`.
     - ثمّ سطر «لو الزبون بيصرّ»: `'<div style="font-size:12px;color:#475569;margin-top:6px">📝 إذا الزبون طلب شي ما عندنا: ' + (adm0 ? 'سجّله بـ<a href="طلبات_غير_متوفرة.html" style="font-weight:900">طلبات غير متوفّرة</a> (بيظهر الأكثر طلباً أوّلاً).' : 'خبّر الإدارة تسجّله بـ«طلبات غير متوفّرة».') + '</div>'` ثمّ `+ '<div style="margin-top:6px">' + chips(qs, true) + '</div></div>'; return html;` ويتسكّر الشرط `}`.
  3. الاختبار `tests/harness/t_brain_advise_empty.js` (نمط `t_brain_advise.js`: `orders.html` أدمن + `home.html` موظّف): بذور `products`: `{name:'LED Panel 300', barcode:'E1', price:120, group_name:'بانيل ليد', haleb:1}` · `{name:'LED Panel 500', barcode:'E2', price:200, group_name:'بانيل ليد', haleb:0}`. الفحوص: (أ) `'زبون بدو اضاءة بحدود 5 دولار'` ⇒ يحوي `ما لقيت شي ضمن هالشروط` (النصّ الأصلي سليم) **و**`LED Panel 300` و`$120` و`متوفّر 1` و`LED Panel 500` و`مو متوفّر` · (ب) أدمن ⇒ `href="طلبات_غير_متوفرة.html"` · (ج) موظّف ⇒ ما يحوي `href="طلبات_غير_متوفرة.html"` ويحوي `خبّر الإدارة` · (د) `'زبون بدو مايك بحدود 5 دولار'` (بلا منتج مايك مبذور) ⇒ يحوي `ما عندنا أصلاً صنف` · (هـ) **عدم الانكسار:** `'زبون بدو اضاءة بحدود 120 دولار'` ⇒ فيه نتائج عادية (`LED Panel 300`) **وما يحوي** `ما لقيت شي ضمن هالشروط` · (و) `await GMTBrain._advise('زبون بدو اضاءة بحدود 5 دولار')` ⇒ `r.near.length === 2` وكلّ عنصر فيه `name,price,stock,id` فقط · (ز) لا أخطاء JS.
- ممنوع:
  - لا تغيّر ترتيب/ترشيح/ترقية `rows` ولا منطق `inBudget` ولا `relaxed` (الجواب العادي لازم يضلّ مطابق).
  - لا حساب مالي جديد (بس عرض `price` الموجود بالمنتج) ولا خصم/هامش/جملة (`wholesale_price` ما بيظهر).
  - لا تغيّر نصّ «ما لقيت شي ضمن هالشروط.» ولا `chips()` ولا أزرار الحالة العاديّة.
  - ما تستدعي العقل الخارجي من هالمسار.
- القبول: `node tests/harness/t_brain_advise_empty.js` ⇒ `ALL PASS` (أ–ز) · `t_brain_advise.js` · `t_brain_advise2.js` · `t_brain_review_fixes.js` · `t_brain_bank.js` (١٠٠٪، نوع `advise` ٤٤/٤٤) بلا تغيير.
- المزالق:
  - `near` لازم يكون `[]` (مو `undefined`) عند وجود نتائج — بعض الاختبارات القديمة بتقارن شكل ناتج `_advise` (راجع `t_brain_advise*.js` قبل التسليم؛ الحقل الجديد إضافة، لا حذف).
  - مرجع السعر لوضع `max` = سقف الميزانية؛ لـ`between` = `B.max`؛ لـ`min` = `B.min` — الدالّة بتاخد `target ?? max ?? min` (مقصود).
  - الحالة «واط فقط» (`B == null`) ⇒ `near` فاضي بس يضلّ سطر «طلبات غير متوفّرة».
  - `keys` معرَّف قبل `inGroup` بالدالّة — تأكّد إنّك ما حطّيت الكتلة قبل تعريفهم.
- الحجم: و (ملفّان · ≈٤٥ سطر)

---

## بنود مستبعدة (ما بتنبعت — بتحتاج المالك/الجلسة)
- **«كم بعنا هالشهر/أمس/هالأسبوع»** (توسيع معالج «كم بعنا اليوم» الموجود بـ`localAnswer`): مجاميع مبيعات = مال ⇒ للجلسة بعد قرار المالك (لا ينبعت — `docs/معايير_Claude_العادي.md` §١).
- **الديون / الموازنة / «شو علينا وشو لنا»:** مال + جداول المحاسبة (A) — ما في أداة «موازنة» بسجلّ `gmt-tools.js` لحدّ هلّق لنحقّق منها أسئلة البنك؛ تنتظر اكتمال أداة الموازنة بجلسة A.
- **مزوّدو البحث (Brave/Google/Tavily) وأيّ تغيير بفرع الذكاء الخارجي/الرصيد:** مفاتيح محجوزة للمالك (BRAIN-D01 «❓ مفتاح بحث»).
- **حالة طرد أوروبا بعد ما يتعبّأ عمود التسليم (`handover`):** PUR-D14a (DDL بقاعدة) ⇒ للجلسة بعد موافقة المالك.
- **فهرسة أسئلة أخطاء النظام (`GMTSysErr`/`brain_digest.json`) بتقرير تلقائي:** BRAIN-D05 بنده «🟡 م١» بدراسة عند الجلسة (ملفّات `data/*.json` ممنوعة على المنفّذ).
