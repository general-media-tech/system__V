# 📦 حزمة ORD — الأوردرات والشحن (لـClaude العادي · ٢٠ تذكرة)

> **طلب المالك:** «حزم فيها بنود كتيرة (~٢٠) مو ١–٢» · seq B1694 «Claude العادي بينفّذ بس» · seq B1657 «تعطيهم خطّة منظّمة… ونرجع نضطر للإصلاح من أوّل وجديد».
> **لمين:** منفّذ خارجي (Claude العادي / ChatGPT) **بلا مستودع ولا متصفّح ولا قاعدة** — ما عنده غير الملفّات اللي بتنزل معه بالـzip.
> **المراجعة:** كلّ سطر/دالّة بهالملفّ راجعتها بقراءة الكود الحيّ (١٣ ك١ ٢٠٢٦) — أرقام الأسطر **تقريبية** (الملفّات بتتغيّر): دوّر على **اسم الدالّة/الثابت** مو على الرقم.
> **المصدر:** دراسات `docs/studies/ORD-*.md` (مسوّدات) + خطّة الأداة `docs/الخطط/حسب_الأداة.md` (قسم ORD) — **وصحّحت فيها أخطاء لقيتها بالمراجعة** (القسم ٠ تحت). المعيار: [`docs/معايير_Claude_العادي.md`](../../معايير_Claude_العادي.md) §١.

---

## ٠) شو صحّحت بالمراجعة (مقابل مسوّدات الدراسات) — لازم تعرفه
| التذكرة | الغلط بالمسوّدة | الصحيح (متحقَّق من الكود) |
|---|---|---|
| ORD-D06a | الشارة الحمرا للحوالة داخل `carrierChipHTML` | `carrierChipHTML` بيرجّع `''` لأيّ أوردر `delivered` (سطر `if (o.status === 'delivered' && c.cls !== 'ret') return ''`) ⇒ الشارة ما كانت رح تبان أبداً لحالة «بانتظار التحصيل». نحطّها بـ`senderInfoHTML` (بتتعرض لكلّ أوردر مشحون وما بعده). |
| ORD-F12a | سطر جديد `#res-live` بلوحة الشحن | الصفحة أصلاً فيها آليّة «ملاحظة جنب المرحلة الحاليّة» للمفتي (`data-mufti-note`) ⇒ منستعمل **نفس الآليّة** (`data-carrier-note`) — بلا عنصر HTML جديد وبتتحدّث لحالها لأنّ الخطّ الزمني بيُعاد رسمه كلّ مرّة. وصفحة الزبون **بلا إيموجي**. |
| ORD-D09a | استيراد `index.ts` بـ`--experimental-strip-types` | جرّبت: الأضمن قصّ المقطع وشيل التصنيفات `: string/number` بـregex واحد (مجرَّب بـnode 22.23 — النتائج المتوقّعة بالتذكرة محسوبة فعلاً). |
| ORD-F04a | ٥ مفاتيح | ٦ (ضفت `notify_thanks` لرسالة ما بعد الاستلام — بتكتب `notified_arrival_at` بلا سجلّ). وقسمتها لتذكرتين. |
| ORD-F07a | `canon` يعتمد `GMTOffices` | بالاختبار النقيّ ما في `GMTOffices` ⇒ التعرّف على الثلاثة الحيّين (مفتي/سات/بابل) بالـregex **أوّلاً** ثمّ `GMTOffices.canonCompany` — نفس سلوك `carrierProvider` الحالي حرفياً. |

---

## ١) جدول التذاكر

| الكود | العنوان | الملفّات المسموحة (تعديل) | الحجم |
|---|---|---|---|
| ORD-D09a | عيّنات HTML لسات/بابل + اختبار المحلّلين (نقيّ) | `tests/harness/t_carrier_fixtures.js` · `tests/fixtures/carriers/*` (جديدة) | M |
| ORD-F07a | سجلّ «ملفّ الشركة» (وحدة نقيّة) | `gmt-carrier-profile.js` · `tests/harness/t_company_profile.js` (جديدان) | M |
| ORD-F46a | وحدة «أرقام التتبّع المتشابهة» (نقيّة) | `gmt-trackfix.js` · `tests/harness/t_trackfix.js` (جديدان) | S |
| ORD-T01 | اختبار «الرقم الراكد ٤٨ ساعة» (اختبار فقط) | `tests/harness/t_orders_stale_track.js` (جديد) | S |
| ORD-F12a | صفحة تتبّع الزبون بتمشي مع حالة سات/بابل الحقيقية | `track_order.html` · `tests/harness/t_track_carrier_live.js` | M |
| ORD-F04a | كلّ تبليغ للزبون بيتسجّل بـ«📜 سجلّ المراسلات» (الثلاثة الأساسية) | `orders.html` · `tests/harness/t_ord_f04_notify_log.js` | M |
| ORD-F04a2 | نفس السجلّ لتبليغ «وصلت بضاعتك» و«التجميد» و«ما بعد الاستلام» | `orders.html` · `tests/harness/t_ord_f04_notify_log2.js` | S |
| ORD-F29c | تسميات التبليغ الآلي بالبوت بسجلّ المراسلات | `orders.html` · `tests/harness/t_ord_f29_contact_kinds.js` | S |
| ORD-F04b | «السريان» الافتراضي ما يبان كفرع مؤكَّد | `orders.html` · `tests/harness/t_ord_f04_default_from.js` | S |
| ORD-D06a1 | شارة حمرا على البطاقة: «حصّلتها الشركة — راسل الفرع للحوالة» | `orders.html` · `tests/harness/t_ord_d06_transfer_red.js` | S |
| ORD-D06a2 | نفس الشي بشريط «🔔 المطلوب منك الآن» | `orders.html` · `tests/harness/t_ord_d06_transfer_bar.js` | S |
| ORD-D09b | «⬇️ تصدير» لقائمة «طلبات تحتاج متابعة» CSV | `orders.html` · `tests/harness/t_ord_d09_late_csv.js` | S |
| ORD-F46b | زرّ «🔎 جرّب أرقام مشابهة» للشحنة اللي الشركة ما لقتها | `orders.html` · `tests/harness/t_ord_f46_trackfix.js` | M |
| ORD-F07b1 | `orders.html` بيشتقّ ثوابت الشركات من «ملفّ الشركة» | `orders.html` · `tests/harness/t_company_profile_wire.js` | M |
| ORD-F45a | «📜 المراسلات» بيشتغل للنقل والشحنات من أشخاص | `gmt-inbound.js` · `tests/harness/t_ord_f45_log.js` | S |
| ORD-F45b | «📣 بلّغ الفرع المستلم» بالبطاقات الثلاث | `gmt-inbound.js` · `tests/harness/t_ord_f45_branch_msg.js` | M |
| ORD-F45c | سطر «🧾 إيصال الشحن مرفق — اعرضه» ظاهر بالبطاقة | `gmt-inbound.js` · `tests/harness/t_ord_f45_rcpt_line.js` | S |
| ORD-F45d | مصغّرة الإيصال جنب السطر (تحميل كسول) — بعد F45c | `gmt-inbound.js` · `tests/harness/t_ord_f45_thumb.js` | M |
| ORD-F07b2 | `gmt-inbound.js` بيشتقّ ثوابت الشركات من «ملفّ الشركة» | `gmt-inbound.js` · `tests/harness/t_company_profile_wire2.js` | S |
| ORD-D08b | نموذج الأوردر بعمودين على الكمبيوتر (صنف مشترك `u-cols2`) | `gmt-ui.css` · `orders.html` · `tests/harness/t_orders_desktop.js` (جديد) | M |

### الترتيب المقترح (موجات)
- **الموجة ١ — بالتوازي (ما بيتقاطعوا بملفّ):** `ORD-D09a` · `ORD-F07a` · `ORD-F46a` · `ORD-T01` · `ORD-F12a`.
- **الموجة ٢ — سلسلة `orders.html` (بالتسلسل، واحدة ورا واحدة — نفس الملفّ):** `F04a` ⇒ `F04a2` ⇒ `F29c` ⇒ `F04b` ⇒ `D06a1` ⇒ `D06a2` ⇒ `D09b` ⇒ `F46b` (بعد `F46a`) ⇒ `F07b1` (بعد `F07a`) ⇒ `D08b` (بعد `F07b1` — بيعدّل `gmt-ui.css` كمان).
- **الموجة ٣ — سلسلة `gmt-inbound.js` (بالتسلسل):** `F45a` ⇒ `F45b` ⇒ `F45c` ⇒ `F45d` ⇒ `F07b2` (بعد `F07a` و`F07b1`).
- الموجتين ٢ و٣ بيمشوا **بالتوازي** مع بعض (ملفّين مختلفين).
- كلّ تذكرة بتنتهي بـ«تقرير» (§٣-٧) قبل ما تبلّش الجاية — الجلسة بتدمج وبتشغّل الاختبارات بين التذاكر.

---

## ٢) قواعد لكلّ التذاكر (جاوبت مسبقاً الأسئلة اللي بتوقّف المنفّذين)

1. **«هل بحقّ لي أكتب سجلّات؟»** — **لا** للمال والقاعدة الحقيقية: ولا تذكرة هون بتحسب مبلغاً ولا بتعدّل رصيد/مخزون/سعر ولا بتكتب SQL/جدول/صلاحية. **الكتابات الوحيدة المسموحة (مذكورة بتذاكرها حرفياً):** (أ) سطر سجلّ مراسلات `gmt_audit` عبر `GMTAudit.log(...)`/`logContact(...)` الموجودتين — F04a · F04a2 · F45a · F45b. (ب) تبديل **رقم تتبّع** أوردر بعد اختيار المستخدم صراحةً — F46b فقط. غير هيك ممنوع.
2. **الملفّات:** بتعدّل **بس** اللي مكتوب بـ«الملفّات». أيّ حاجة تانية تحتاجها (ملفّ/أيقونة/CSS) **مو مسموحة** — لو لقيت حالك محتاج ملفّ مو بالقائمة ⇐ وقّف وسجّلها بالتقرير (ما تخمّن). الملفّات الجديدة مسموحة **بس** اللي التذكرة سمّتها.
3. **ممنوع دايماً:** `sw.js` · أيّ `VERSION` · أرقام `?v=` الموجودة (التذاكر اللي بتضيف `<script>` جديد بتعطيك الـ`?v=` الجاهز) · `tests/harness/h.js` · `mock.py` · `_net_guard.js` · ملفّات `.sql` · `tools/`. الجلسة بتضيف الملفّات الجديدة لقائمة التخزين بـ`sw.js` وبترفع النسخة عند النشر.
4. **اللهجة:** صفحات الموظّفين (`orders.html` · `gmt-inbound.js`) = **لهجة سورية بسيطة** بإيموجي كالموجود. صفحة الزبون (`track_order.html`) = **فصحى بلا إيموجي**. نصوص الواجهة اللي التذكرة كتبتها **انسخها حرفياً** (ما تعيد صياغتها).
5. **المكوّنات المشتركة (إلزامي):** `GMTAsk.alert/choose/confirm/prompt` بدل `alert/confirm/prompt` · `escH(...)` (بـ`orders.html`) أو `esc(...)` (بـ`gmt-inbound.js`) لكلّ نصّ جاي من القاعدة · `showToast(msg, 'ok'|'err'|'inf')` للرسائل · ولا `innerHTML` لنصّ مستخدم بلا تهريب. ولا `console.log` بأسماء/أرقام زبائن.
6. **التعليق:** كلّ تعديل بـ`/* (ORD-xxxx) */` (أو `<!-- (ORD-xxxx) -->`) عشان الجلسة تلاقيه بالدمج.
7. **التقرير (`REPORT.md` جنب شغلك — إلزامي):** (أ) الملفّات اللي عدّلتها وعدد الأسطر. (ب) كلّ اختبار: **انشغّل ✅/ما انشغّل ⚠️** + السبب. (ج) أيّ مكان بالتذكرة كان مختلف عن الكود الحقيقي. (د) أيّ قرار اضطرّيت تاخده. **ما تكتب «تم» بلا ما تذكر شو شغّلت.**
8. **الاختبارات — بدون متصفّح:** اختبارات `node` النقيّة (D09a · F07a · F46a · F29c · جزء static بغيرها) **لازم تشغّلها وتنجح عندك**. اختبارات المتصفّح (`h.js` + Playwright) — إذا ما عندك Chromium: **اكتبها كاملة** بنفس القالب (§٤) وسجّل «ما انشغّل ⚠️»؛ الجلسة بتشغّلها. ممنوع تحذفها أو تخفّف تأكيداتها لأنّها ما انشغّلت.
9. **`node tests/harness/syntax.js`** لازم يبقى نظيف بعد كلّ تذكرة (بيفحص صياغة كلّ ملفّات JS وكتل `<script>` بالصفحات).
10. **ما بتخترع:** ما في أرقام هواتف/مفاتيح/أسعار بالكود ولا بالاختبارات. بيانات الاختبار تجريبية (أسماء «زبون تجربة» · هواتف `0900000001`…).
11. **مخرج التذكرة = فرق (diff) نظيف:** ما تعيد تنسيق ملفّ ولا تنقل كود ولا تشيل تعليقات موجودة. الملفّات كبيرة (`orders.html` ≈١٢ ألف سطر) والجلسة بتدمج دمج ثلاثي — أيّ تغيير زايد = تعارض.

---

## ٣) أشكال العيّنات (الصيغ اللي بتزرعها بالاختبارات — ما تخمّن أسماء أعمدة)

> بالقاعدة الوهمية `mock.py` **أيّ عمود مسموح** (ما في رفض أعمدة افتراضياً). `H.call('/rest/v1/<جدول>', [صفوف])` بيرجّع الصفوف مع `id` تلقائي للجداول الرقميّة؛ للجداول ذات المعرّف الـuuid (`gmt_shipments` · `branch_stock_transfers`) **مرّر `id` صريح** بشكل uuid.

```js
// أوردر (gmt_orders) — الحدّ الأدنى لبطاقة «مشحون»
{ name:'زبون تجربة', phone:'0900000001', product:'منتج تجربة', qty:1, price:100, status:'shipped',
  branch:'حلب', address:'دمشق', shipping_company:'المفتي', tracking_number:'900001', shipped_at:new Date().toISOString() }
// اختياري: ship_from_office:'<مفتاح مكتب من coOffices(co)>' · collect_amount:50 (المراد تحصيله؛ غيابه = price) · transfer_state:'asked'|'received'
//          notified_new_at / notified_ship_at / notified_arrival_at : ISO · delivered_at · frozen_at + freeze_info:{reason:'..'}
//          carrier_live:{ cls:'road'|'branch'|'got'|'ret'|'nf', provider:'mufti'|'sat'|'babel', level:1..4, status:'نصّ الشركة', status_at:'', checked_at:ISO, changed_at:ISO }
// الحالات (status): pending · prepared · shipped · delivered(=استلمها الزبون، بانتظار التحصيل) · completed · returned
// شحنة جاية (gmt_shipments) — ref_type:'inbound' (من شخص) أو 'transfer' (نقل)
{ id:'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa', ref_type:'inbound', ref_id:'<نفس id>', shipping_company:'المفتي', tracking_number:'555001',
  sender_name:'مرسل تجربة', reason:'sent', dest_branch:'haleb', voided:false, received_at:null, created_at:new Date().toISOString(),
  carrier_live:{ cls:'road', provider:'mufti', status:'بالطريق' } }
// نقل (branch_stock_transfers)
{ id:'33333333-3333-4333-8333-333333333333', transfer_number:'TRF-T-1', from_branch:'haleb', from_branch_name:'حلب', to_branch:'daraa', to_branch_name:'درعا', status:'pending', title:'نقل تجربة', created_at:new Date().toISOString() }
//   + شحنته: gmt_shipments { ref_type:'transfer', ref_id:<id النقل>, ref_no:'TRF-T-1', shipping_company, tracking_number, carrier_live, voided:false }
// فاتورة شراء جاية (import_log)
{ id:9901, inv_number:'PO-T-9901', inv_type:'instant', status:'transit', supplier:'مورّد تجربة', inv_date:'2026-12-05', total_amount:50, cash_payment:50, dest_branch:'haleb',
  items_count:1, total_qty:1, items_snapshot:[{name:'منتج تجربة', qty:1}], shipping_company:'المفتي', tracking_number:'600111' }
// سجلّ المراسلات (gmt_audit) — بيكتبه GMTAudit.log، وبتقراه من __dump:
//   { action:'order_contact', entity:'gmt_orders'|'import_log'|'gmt_shipments'|'branch_stock_transfers', entity_id:'<id>', entity_name, field:'<نوع>', new_value, reason, actor, at }
```
فروع القاعدة الوهمية (بعد `H.seed()`): `haleb`=حلب · `daraa`=درعا. شركات الشحن بالواجهة: المفتي · سات · بابل · القدموس · مسارات · هافال · الرافدين · شوفير.

---

## ٤) قالب اختبار المتصفّح (انسخه — هيك كلّ الاختبارات الموجودة مكتوبة)

```js
// (ORD-xxxx · المالك seq ...) ما بيختبره الاختبار — سطر أو سطرين
const H = require('./h.js');                       // يفتح الصفحة الحقيقية بـChromium مقابل قاعدة وهمية (127.0.0.1:8197) — بلا إنترنت
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await H.seed();                                                  // تصفير القاعدة الوهمية + فروع + مستخدم
  const rows = await H.call('/rest/v1/gmt_orders', [{ /* صفّ أو أكتر (§٣) */ }]);   // ازرع قبل ما تفتح الصفحة
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 390, h: 900, wait: 5000 });  // wait ≥ 5000 لـorders.html
  // دوال الصفحة (function/const بأعلى مستوى) بتنقرا بالاسم داخل evaluate:
  const v = await pg.evaluate(id => senderInfoHTML(orders.find(o => o.id == id)), rows[0].id);
  // استبدل الدوال الخارجية بدوال وهمية (لا واتساب ولا نافذة حقيقية):
  await pg.evaluate(() => { window.openWhatsAppChat = () => ({}); window.open = () => ({}); window.copyToClipboard = async () => true;
                            window.GMTAsk.choose = async () => 'go'; window.GMTAsk.alert = async m => { window.__al = m; }; });
  // اقرا اللي انكتب بالقاعدة الوهمية:
  const D = await H.call('/__dump', undefined, 'GET');             // { gmt_orders:[...], gmt_audit:[...], gmt_shipments:[...], ... }
  ok(/* شرط */ true, '① وصف التأكيد بالعربي — شو المتوقّع');
  ok(!errs.filter(e => !/favicon|404|400|406|status of 503/.test(e)).length, 'لا أخطاء JS');
  await browser.close();
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
```
- **تشغيل (للجلسة أو إذا عندك Chromium):** `mkdir -p /tmp/gmt-out; python3 -m http.server 8765 --bind 127.0.0.1 &` ثمّ `python3 tests/harness/mock.py 8197 &` ثمّ `cd tests/harness && node t_xxx.js`.
- **صفحات فيها «انترو/شاشة تحميل»** (`track_order.html`): انتظر `!document.getElementById('gmt-launch')` قبل ما تتفاعل (مثال بتذكرة F12a).
- **صفحة `orders.html`:** التبويبات بـ`switchTab('<اسم>')` (`pending` · `prepared` · `shipped` · `arrived` · `got` · `delivered` · `completed` · `returned` · `inbound`) والبطاقة `#card-<id>`.
- **تبويب «لازم نستلمها»:** `switchTab('inbound')` ثمّ تبويب فرعي: `[data-in-sub="po|trf|ret|in|all"]` (`in` = من أشخاص) — القوائم: `#list-in-arr`/`#list-in-road`/`#list-in-wait` (مشتريات) · `#list-in-trf` · `#list-in-free`. أوقف قراءة المفتي الحيّة بـ`await pg.route('**/functions/v1/gmt-mufti', r => r.fulfill({ status: 503, body: 'x' }))` قبل `reload`.

## ٥) قالب اختبار نقيّ (node — **بيشتغل عندك**)

```js
// (ORD-xxxx) اختبار نقيّ — بلا متصفّح ولا خادم
const assert = require('assert'); let pass = 0, fail = 0;
const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fail++; };
const M = require('../../gmt-xxx.js');     // الوحدات الجديدة مكتوبة بنمط UMD (انظر gmt-salefeed.js كمثال: آخرها module.exports)
// ... تأكيدات ...
console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
```
نمط الوحدة النقيّة (UMD) — **انسخه حرفياً** لكلّ ملفّ جديد (`gmt-carrier-profile.js` · `gmt-trackfix.js` · `gmt-satlabel.js`):
```js
(function (global) {
  'use strict';
  if (global.GMTXxx) return;                      // اسم الوحدة
  /* ... */
  const API = { /* الدوال */ };
  global.GMTXxx = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
```
> ⚠️ الاختبارات بتعمل `require('../../gmt-xxx.js')` — ما في `window`/`document`/`localStorage`/شبكة داخل الوحدة النقيّة أبداً.

---

## ٦) التذاكر

### ORD-D09a
- العنوان: عيّنات HTML لصفحتي تتبّع سات وبابل + اختبار المحلّلين (يفشل إذا تغيّر شكل الصفحة)
- كلام المالك: «ما عم يصير تزامن» (seq A1149) — والخطّة: «قائمة عالقة تصدر + **تفشل الصفحة إن تغيّر HTML الشركة**» (`docs/الخطط/حسب_الأداة.md` ORD-D09 ④)
- الملفّات: `tests/harness/t_carrier_fixtures.js` (جديد) · `tests/fixtures/carriers/sat_road.html` (جديد) · `tests/fixtures/carriers/sat_city.html` (جديد) · `tests/fixtures/carriers/sat_done.html` (جديد) · `tests/fixtures/carriers/sat_notfound.html` (جديد) · `tests/fixtures/carriers/babel_transit.html` (جديد) · `tests/fixtures/carriers/babel_done.html` (جديد) · `tests/fixtures/carriers/babel_notfound.html` (جديد) · `README.md`  — كلّها جديدة ومسموح تنشئها (ما عدا README إضافة سطر)
- للقراءة: `tools/orders/gmt-carrier/index.ts` (**ممنوع تعدّله**) · `tests/harness/t_carrierstmt_diff.js` (نمط اختبار نقيّ)
- الوضع الحالي: `parseSat(n, h)` (`index.ts` ≈السطر 17) و`parseBabel(n, h)` (≈32) بلا أيّ اختبار ولا عيّنة؛ لمّا يتغيّر شكل صفحة الشركة بيرجعوا `{ok:false, error:'page_changed'}` والبوت بيبعت إنذار «🛑 بوت تتبّع الشحن واقف» بس ما في شي بيكشف التغيّر قبل ما يحصل.
- الخطوات:
  1. أنشئ العيّنات **بهالمحتوى حرفياً** (مصطنعة؛ ما في أسماء/أرقام حقيقية — المستلم «مستلم تجريبي»):
     - `sat_road.html`: `<!doctype html>\n<html lang="ar"><head><meta charset="utf-8"><title>عيّنة مصطنعة</title></head>\n<body><header><h1 class="status">في الطريق</h1></header></body></html>`
     - `sat_city.html`: نفسه لكن `<h1 class="status">وصل مدينتك</h1><span class="eta">اليوم</span>` (داخل `<header>` قبل `</header>`).
     - `sat_done.html`: `<h1 class="status">وصلك</h1>` · `sat_notfound.html`: `<h1 class="status">لم نجد شحنة بهذا الرقم</h1>` (نفس الإطار).
     - `babel_transit.html` (**انسخه حرفياً — السطر الطويل لازم يبقى سطر واحد**):
       ```
       <!doctype html>
       <html lang="ar"><head><meta charset="utf-8"><title>عيّنة مصطنعة</title></head>
       <body><div id="__next"></div>
       <script>self.__next_f.push([1,"{\"step\":\"1\",\"shipmentStatus\":{\"text\":\"ضمن النقل\"},\"updates\":[{\"time\":\"1765000000000\",\"text\":\"ضمن النقل\"}],\"to\":{\"name\":\"مستلم تجريبي\"}}"])</script>
       </body></html>
       ```
     - `babel_done.html`: نفسه لكن `step` = `\"3\"` · النصّين `\"تم التسليم\"` · `time` = `\"1765100000000\"`.
     - `babel_notfound.html`: نفسه لكن السلسلة `"{\"message\":\"لم يتم العثور على شحنة بهذا الرقم\"}"`.
  2. `README.md` بالمجلّد (٥ أسطر): العيّنات مصطنعة · شو بتغطّي (٤ حالات سات + ٣ بابل + حالة «الصفحة تغيّرت») · «الجلسة رح تبدّلها بنسخ حقيقية منظّفة (ORD-D09c)» · ما تحط بيانات زبائن.
  3. الاختبار `t_carrier_fixtures.js` (نقيّ — node فقط). **طريقة التحميل (مجرَّبة بـnode 22.23):**
     ```js
     const fs = require('fs'), path = require('path'), os = require('os'), { pathToFileURL } = require('url');
     const src = fs.readFileSync(path.join(__dirname, '../../tools/orders/gmt-carrier/index.ts'), 'utf8');
     const a = src.indexOf('const dec ='), b = src.indexOf('async function get(');
     if (a < 0 || b < 0 || b < a) { console.log('✘ تغيّر هيكل index.ts — ما قدرت أقتطع المحلّلين'); process.exit(1); }
     const code = src.slice(a, b).replace(/:\s*(string\[\]|string|number)(?=\s*[,)])/g, '');   // شيل تصنيفات TypeScript
     const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gmt-carrier-')); const f = path.join(dir, 'p.mjs'); fs.writeFileSync(f, code);
     import(pathToFileURL(f).href).then(M => { /* M.parseSat · M.parseBabel · M.SAT_STEPS · M.BABEL_STEPS */ run(M); });
     ```
     (المقطع بيحوي `export function parseSat/parseBabel` و`export const SAT_STEPS/BABEL_STEPS` — ما بيحوي `Deno`.)
  4. **التأكيدات (محسوبة فعلاً على هالعيّنات بالضبط):** `fx(name)` = اقرا `tests/fixtures/carriers/<name>.html` بـ`fs`. بـ`parseSat('SAT000000001', fx(...))`:
     - `sat_road` ⇒ `ok:true, found:true, level:2, status:'في الطريق'` و`steps.length===4` و`steps[1].active===true`.
     - `sat_city` ⇒ `level:3, status:'وصل مدينتك — اليوم'`.
     - `sat_done` ⇒ `level:4, status:'وصلك'`.
     - `sat_notfound` ⇒ `ok:true, found:false, level:0, steps.length===0`.
     - `parseSat('x', '<html></html>')` ⇒ `{ok:false, error:'page_changed'}`.
     بـ`parseBabel('B000000001', fx(...))`:
     - `babel_transit` ⇒ `ok:true, found:true, level:2, status:'ضمن النقل', status_at:'2025-12-06 05:46', receiver:{desc:'مستلم تجريبي'}` و`steps.length===4`.
     - `babel_done` ⇒ `level:4, status:'تم التسليم', status_at:'2025-12-07 09:33'`.
     - `babel_notfound` ⇒ `found:false, level:0`.
     - `parseBabel('x', '<html></html>')` ⇒ `{ok:false, error:'page_changed'}`.
     - `SAT_STEPS.length===4` و`BABEL_STEPS.length===4`.
     عدّ ≥٢٠ `ok(...)` (كرّر `ok:true/found` لكلّ عيّنة بتأكيد منفصل) · رمز خروج 1 عند أيّ فشل.
- ممنوع: تعديل `index.ts` أو أيّ ملفّ خارج القائمة · طلبات شبكة · نسخ HTML من مواقعهم (ما عندك إنترنت أصلاً) · أسماء/هواتف حقيقية.
- القبول: `node tests/harness/t_carrier_fixtures.js` ⇒ `ALL PASS` **عندك** · `node tests/harness/syntax.js` نظيف · ٧ عيّنات + README موجودين.
- المزالق: regex بابل `self\.__next_f\.push\(\[1,("…")\]\)` — الوسيط التاني **سلسلة JSON** (لهيك الـ`\"` المهرَّبة بالعيّنة) · لا تحوّل `babel_*.html` لأسطر متعدّدة · `parseSat` بتقرا `eta` بس إذا بعدها `</header>` أو `<span` أو `<div`.

### ORD-F07a
- العنوان: سجلّ «ملفّ الشركة» واحد (وحدة نقيّة) — إضافة شركة = سطر واحد
- كلام المالك: «هذول كلهم لازم تعطيهم نفس الاوبو تبع شركه المفتي» (seq A1143) · الخطّة ORD-F07: «جدول ملفّ الشركة بدل `|| MUFTI_CO` و`TRANSFER_COS`»
- الملفّات (جديدة): `gmt-carrier-profile.js` (جديد — بتنخلق بتذكرتها) · `tests/harness/t_company_profile.js`
- للقراءة: `gmt-salefeed.js` (نمط UMD) · `tests/harness/t_salefeed_core.js` (نمط اختبار نقيّ) · `orders.html` (للقراءة بس: الثوابت `KIND_CO`≈4561 · `OTHER_READ_CO`≈4747 · `SHIPFROM_CO_KEYS`≈7320 · `TRANSFER_COS`≈7748 · `carrierProvider`≈8594) · `gmt-inbound.js` (`providerOf`≈17 · `CO_LIST`≈104) · `gmt-shipping-offices.js` (`canonCompany`≈649)
- الوضع الحالي: صفات الشركات مبعثرة بـ٨ أماكن (القيم الحالية بالجدول تحت) — إضافة شركة بدها تعديل ٨ أماكن.
- الخطوات:
  1. `gmt-carrier-profile.js` بنمط UMD (§٥)، الاسم `GMTCarrierProfile`.
  2. جدول ثابت `ROWS` **بالقيم الحالية حرفياً وبهالترتيب** (الترتيب = ترتيب `CO_LIST` بـ`gmt-inbound.js`):
     ```js
     { name:'المفتي',   live:'mufti', reader:'mufti',   transfer:true,  defaultFromKey:'orders_default_ship_from' }
     { name:'سات',      live:'sat',   reader:null,      transfer:false, defaultFromKey:null }
     { name:'بابل',     live:'babel', reader:null,      transfer:false, defaultFromKey:null }
     { name:'القدموس',  live:null,    reader:'qadmous', transfer:true,  defaultFromKey:'orders_default_ship_from_qadmous' }
     { name:'مسارات',   live:null,    reader:'masarat', transfer:true,  defaultFromKey:'orders_default_ship_from_masarat' }
     { name:'هافال',    live:null,    reader:null,      transfer:false, defaultFromKey:null }
     { name:'الرافدين', live:null,    reader:null,      transfer:false, defaultFromKey:null }
     { name:'شوفير',    live:null,    reader:null,      transfer:false, defaultFromKey:null, driver:true }
     ```
  3. `canon(co)` (داخلية): `const s = String(co||'').trim();` ثمّ **أوّلاً** بالـregex (نفس `carrierProvider` الحالي حرفياً): `/مفت/` ⇒ `'المفتي'` · `/(^|\s)(سات|sat)(\s|$)|sat[ -]?cargo|سات كارغو/i` ⇒ `'سات'` · `/بابل|babel/i` ⇒ `'بابل'` · وإلّا إذا `global.GMTOffices && GMTOffices.canonCompany` ⇒ `GMTOffices.canonCompany(s)` · وإلّا `s`.
  4. الـAPI (كلّ الإرجاعات **نسخ** — `Object.assign({}, row)` / `.slice()` — ما حدا بيعدّل الجدول من برّا):
     `get(co)` (نسخة السطر، أو `{ name: canon(co), live:null, reader:null, transfer:false, defaultFromKey:null }` إذا مو بالجدول) · `list()` · `liveOf(co)` (= `get(co).live`) · `readers()` ⇒ أسماء `reader` غير null وغير `'mufti'` بترتيب الجدول = `['القدموس','مسارات']` · `readerKinds()` ⇒ `{mufti:'المفتي', qadmous:'القدموس', masarat:'مسارات'}` · `transferBase()` ⇒ `['المفتي','القدموس','مسارات']` · `defaultFromKeys()` ⇒ `{'القدموس':'orders_default_ship_from_qadmous','مسارات':'orders_default_ship_from_masarat'}` (بلا المفتي) · `names()` ⇒ الثمانية بالترتيب · `isDriver(co)`.
  5. الاختبار `t_company_profile.js` (نقيّ) ≥١٢ تأكيد: القيم أعلاه حرفياً · `liveOf('SAT Cargo')==='sat'` · `liveOf('مفتي')==='mufti'` · `liveOf('بابل اكسبرس')==='babel'` · `liveOf('القدموس')===null` · `get('شركة غريبة').transfer===false` · تعديل نتيجة `list()` أو `readers()` ما بيأثّر على الاستدعاء التالي · `isDriver('شوفير')===true` و`isDriver('المفتي')===false` · **تطابق مع الكود الحيّ:** اقرا `orders.html` و`gmt-inbound.js` كنصّ بـ`fs` وطابق: `defaultFromKeys()` مع كائن `SHIPFROM_CO_KEYS` و`names()` مع `CO_LIST` و`transferBase()` مع `TRANSFER_COS` — **بهالـregex المرِن (بيشتغل قبل وبعد ما تتوصّل F07b)**:
     ```js
     const lit = (txt, name, open, close) => { const m = new RegExp(name + '\\s*=[^;]*?(\\' + open + '[^' + open + close + ']*\\' + close + ')\\s*;').exec(txt); return m && new Function('const MUFTI_CO="المفتي"; return ' + m[1])(); };
     // SHIPFROM_CO_KEYS → lit(orders, 'SHIPFROM_CO_KEYS', '{', '}')   ·  TRANSFER_COS → lit(orders, 'TRANSFER_COS', '[', ']')   ·  CO_LIST → lit(inbound, 'CO_LIST', '[', ']')
     ```
- ممنوع: DOM · شبكة · `localStorage` · تعديل أيّ ملفّ موجود · إضافة شركة أو صفة مو بالجدول (لا اختراع — مثلاً ما في قارئ إيصال لسات).
- القبول: `node tests/harness/t_company_profile.js` ⇒ `ALL PASS` **عندك** · `syntax.js` نظيف.
- المزالق: الاختبار بيحمّل الملفّ بـ`require` **بلا `GMTOffices`** ⇒ الـregex بالخطوة ٣ لازم يكفّي لوحده · ترتيب المصفوفات مهم (الواجهة بتعرضها بنفس الترتيب) · الـregex المرِن بالاختبار ما بيشتغل على كائن فيه `{}` متداخلة — الكائنات هون مسطّحة.

### ORD-F46a
- العنوان: وحدة «أرقام التتبّع المتشابهة» — بتقترح أرقام مشابهة لرقم قرأه الماسح غلط (نقيّة)
- منجز: ✅ 20261216 — تسليم GMT-PKG-0045 مدموج · تحقّق A: اختباره خضر
- كلام المالك: بلاغ B1553 «الأوردر … انحفظ SAT035051566 والصحيح SAT033051566 ⇒ لم نجد شحنة» ⇐ خطّة ORD-F46: «لمّا الشركة تقول ما لقينا ⇐ يجرّب الأرقام المتشابهة بالخطّ (3↔5↔8 · 1↔7 · 0↔8) ويقترح الصحيح — بلا تعديل لحاله، المستخدم بيأكّد»
- الملفّات (جديدة): `gmt-trackfix.js` (جديد — بتنخلق بتذكرتها) · `tests/harness/t_trackfix.js`
- للقراءة: `gmt-salefeed.js` (نمط UMD) · `tests/harness/t_salefeed_core.js`
- الوضع الحالي: ما في أيّ دالّة بتولّد أرقام بديلة. (الربط بالواجهة = ORD-F46b.)
- الخطوات:
  1. وحدة UMD (§٥) اسمها `GMTTrackFix` بدالّتين:
     - `normalize(raw)` ⇒ نصّ: حوّل الأرقام العربية-الهندية `٠-٩` والفارسية `۰-۹` للاتينية · شيل كلّ حرف مو `[0-9A-Za-z]` (مسافات/شرطات/نقاط) · كبّر الأحرف. `null`/`undefined` ⇒ `''`.
     - `variants(raw, opts)` ⇒ مصفوفة أرقام بديلة: `s = normalize(raw)`؛ لكلّ موضع `i` من اليسار لليمين، إذا الحرف رقم وإلو بدائل بهالخريطة **حرفياً** (بهالترتيب): `3:['5','8'] · 5:['3','8'] · 8:['3','5','0'] · 0:['8'] · 1:['7'] · 7:['1']` ⇐ ولّد `s` مع **استبدال واحد بس** بذاك الموضع. استبعد الرقم الأصلي والمكرّر. القصّ بعدد `opts.max` (الافتراضي ٣٠). الحروف (مثل `SAT`) ما بتتغيّر أبداً. بلا أرقام قابلة للاستبدال أو فاضي ⇒ `[]`.
     - صدّر الخريطة كنسخة: `MAP` (قراءة فقط).
  2. **ما في استبدالين مع بعض** (لا اختراع) — استبدال واحد فقط.
  3. الاختبار `t_trackfix.js` (نقيّ) ≥١٥ تأكيد، مثال محسوب: `variants('SAT100350511')` ⇒ **١٢ بديل** بالترتيب، أوّلها `SAT700350511` وفيها `SAT100330511` و`SAT100380511` و`SAT100550511`؛ `variants('SAT100350511', {max:5}).length===5` وهي أوّل ٥ من نفس القائمة؛ `variants('sat 100-350.511')` = نفس نتيجة الأصل (توحيد) · `variants('٩٠٠٠٠١')` (أرقام عربية) ⇒ بدائل بأرقام لاتينية · `variants('')`/`null` ⇒ `[]` · `variants('SAT')` ⇒ `[]` · لا تكرار ولا الأصلي بالنتيجة · الحروف ما تتغيّر · `normalize('SAT-١٢٣ 456')==='SAT123456'`.
- ممنوع: DOM · شبكة · أيّ خريطة تشابه غير الستّة (مثلاً 6↔8 مو مطلوبة) · تعديل أيّ ملفّ موجود.
- القبول: `node tests/harness/t_trackfix.js` ⇒ `ALL PASS` **عندك** · `syntax.js` نظيف.
- المزالق: الخريطة بتتطبّق على **الأرقام فقط** (الحرف `O` مو `0`) · ترتيب النتيجة مهم (F46b بتفحص أوّل ٣٠ بالترتيب) · لا تولّد مجموعات (permutations).

### ORD-T01
- العنوان: اختبار «الرقم الراكد ٤٨ ساعة» لقائمة المتابعة (اختبار فقط — ولا تعديل كود)
- منجز: ✅ 20261216 — تسليم GMT-PKG-0045 مدموج · تحقّق A: اختباره خضر
- كلام المالك: الخطّة ORD-F02 «وقاية R3: رقم لم يتحرّك ٤٨س والأوردر مشحون ⇒ تنبيه» (✅ منفّذ بالكود، **اسم الاختبار `t_orders_stale_track` مذكور بالخطّة وما موجود**)
- الملفّات (جديد): `tests/harness/t_orders_stale_track.js`
- للقراءة: `orders.html` (دالّة `render()` ≈١٨٩٦ — الفرع `type:'stale'` ≈١٩٧٣–١٩٨٠ · رسم القائمة `#late-list` ≈٢٠٤٨) · `tests/harness/t_orders_sender_msg.js` (نمط) · `h.js` · `mock.py` · `README.md`
- الوضع الحالي (القاعدة الحيّة بالكود): أوردر `shipped` (مو مرتجع قائم) له `carrier_live` بـ`cls` ∈ `road|nf` ومرّ أكتر من ٤٨ ساعة على `carrier_live.changed_at` (أو `shipped_at` إذا ما في `changed_at`) **وما تجاوز حدّ التأخير العام (٥ أيام من `shipped_at`)** ⇒ بيدخل «طلبات تحتاج متابعة» بنوع `stale` وبسبب: `nf` ⇒ «رقم التتبّع مو موجود عند الشركة من ٤٨ ساعة — تأكّد من الرقم» · `road` ⇒ «التتبّع ما تحرّك من ٤٨ ساعة — تأكّد من الرقم أو اسأل الشركة». إذا تجاوز ٥ أيام ⇒ بيدخل بالسبب العادي «بالطريق ولم يصل».
- الخطوات:
  1. ازرع (اسم مختلف لكلّ حالة، `shipping_company:'سات'`، `tracking_number` مختلف، `status:'shipped'`):
     (أ) `shipped_at` قبل ٣ أيام + `carrier_live:{cls:'road',provider:'sat',status:'في الطريق',changed_at: قبل ٣ أيام}` ⇒ **stale-road**.
     (ب) نفسه بـ`cls:'nf'` ⇒ **stale-nf**.
     (ج) `shipped_at` قبل ٣ أيام + `changed_at` قبل يوم واحد (`cls:'road'`) ⇒ **ما يدخل**.
     (د) `shipped_at` قبل ٦ أيام + `cls:'road'` + `changed_at` قبل ٣ أيام ⇒ يدخل **بسبب «بالطريق ولم يصل»** (مو stale).
     (هـ) نفس (أ) لكن `status:'delivered'` ⇒ ما يدخل بسبب الرقم الراكد (`stale` بس للمشحون).
  2. افتح `orders.html` (w:390, wait:5000) ثمّ `await pg.evaluate(() => openFollowUpModal())` + `sleep(600)`.
  3. اقرا `#late-list` (`innerText`) و`#late-alert` (غير مخفي): تأكّد: (أ) فيه «التتبّع ما تحرّك من ٤٨ ساعة» · (ب) فيه «رقم التتبّع مو موجود عند الشركة من ٤٨ ساعة» · (ج) اسمه **مو** بالقائمة · (د) اسمه بالقائمة والسبب «بالطريق ولم يصل» **وبلا** «ما تحرّك» · (هـ) ما بالقائمة بسبب راكد (ممكن يظهر بقائمة «بانتظار التحصيل» تحت — فحص `#late-list` بس).
  4. لا أخطاء JS.
- ممنوع: تعديل `orders.html` أو أيّ ملفّ تاني · تغيير عتبة ٤٨ ساعة أو ٥ أيام.
- القبول: الاختبار مكتوب بقالب §٤ ومقروء؛ بتشغّله الجلسة (⚠️ «ما انشغّل» مقبول إذا ما عندك متصفّح — مع شرح).
- المزالق: `changed_at`/`shipped_at` لازم **ISO** · `FollowUp` بيعتمد على الفلاتر الحاليّة (ما في فلتر افتراضياً) · ما تعتمد على ترتيب القائمة — فتّش بالاسم.

### ORD-F12a
- العنوان: صفحة تتبّع الزبون بتتحرّك مع حالة سات/بابل الحقيقية (مو بالساعتين) + سطر نصّ الشركة جنب المرحلة
- كلام المالك: «هنا المفروض هناك مرحله اللي هي في الشحن اثناء الشحن» (seq 520) · «هذول كلهم لازم تعطيهم نفس الاوبو تبع شركه المفتي» (seq A1143) · «وكتابة المفتي الحيّة تبقى بجانب المرحلة الحاليّة» (seq 153 — المرجع لشكل الملاحظة)
- الملفّات: `track_order.html` · `tests/harness/t_track_carrier_live.js` (جديد)
- للقراءة: `tests/harness/t_track_mufti.js` (**خصوصاً دالّة `view()` وطريقة البحث**) · `tests/harness/t_track_road.js` · `h.js` · `mock.py` · `README.md` · `gmt-mufti-live.js` (`cls` للمقارنة — لا تعديل)
- الوضع الحالي: `showTimeline(o, mufti, update)` (`track_order.html` ≈٧٦٧): `currentStepIndex` لغير المفتي = ٣ («في الطريق») **بعد ساعتين من `shipped_at`** (≈٨٠٢) بغضّ النظر عن الواقع؛ المفتي بس بيتحرّك من القراءة الحيّة (`mk` ≈٨١٠–٨١٤) وبتنكتب ملاحظته `data-mufti-note` جنب المرحلة (≈٨٧٤). **`o.carrier_live` (حالة سات/بابل اللي بيكتبها البوت كلّ ٥–١٥ دقيقة) بتوصل للصفحة بس (`select=*` سطر ≈٥٨٧) وما حدا بيقراها.** المراحل الستّ (فهرس ٠–٥): ٠ قيد التجهيز · ١ تمت الفوترة · ٢ تم الشحن · ٣ في الطريق — قيد النقل · ٤ وصلت — بانتظار الاستلام · ٥ تم الاستلام.
- الخطوات:
  1. بـ`showTimeline` بعد سطر `if (mk === 'got') … else if (mk === 'road') …` (≈٨١٢–٨١٤) وقبل `const isMuftiShip`: احسب
     ```js
     /* (ORD-F12a) حالة سات/بابل الحيّة من البوت — نفس مبدأ المفتي */
     let cl = o.carrier_live; if (typeof cl === 'string') { try { cl = JSON.parse(cl); } catch (_) { cl = null; } }
     if (!(cl && typeof cl === 'object' && cl.cls && !muftiOrder && (cl.provider === 'sat' || cl.provider === 'babel'))) cl = null;
     ```
     (**بلا شرط عمر** — البوت بيكتب بس عند التغيّر). `muftiOrder` معرَّف فوق بالدالّة.
  2. إذا `cl && o.status === 'shipped'`: `cl.cls==='got'` ⇒ `currentStepIndex = 5` · `'branch'` ⇒ `Math.max(currentStepIndex, 4)` · `'road'` ⇒ `Math.max(currentStepIndex, (Number(cl.level)||0) >= 2 ? 3 : 2)` · `ret`/`nf`/`err` ⇒ **ولا تغيير**. (لا رجوع للخلف أبداً — `Math.max`.)
  3. مؤقّت الوصول (≈٨٢٨): `const inTransit = o.status === 'shipped' && o.shipped_at && !isMuftiShip && !cl;` (بوجود حالة حيّة ما في مؤقّت).
  4. **ملاحظة جنب المرحلة الحاليّة** (نفس آليّة `data-mufti-note` بالسطر ≈٨٧٤ — انسخ هيكلها): بعد كتلة `if (mk && stepsData[currentStepIndex]) {…}` ضيف
     ```js
     if (cl && cl.status && cl.cls !== 'ret' && cl.cls !== 'nf' && cl.cls !== 'err' && o.status === 'shipped' && stepsData[currentStepIndex]) {
       stepsData[currentStepIndex].note = '<div data-carrier-note class="mt-2 rounded-xl px-3 py-2 text-[11px] font-black leading-relaxed" style="background:#fff1f2;border-right:3px solid #D5001C;color:#111">حالة شحنتك لدى شركة ' + (cl.provider === 'sat' ? 'سات' : 'بابل') + ' الآن: ' + _esc(cl.status) + (cl.status_at ? ' <span dir="ltr" style="white-space:nowrap;unicode-bidi:isolate;color:#6b7280">(' + _esc(cl.status_at) + ')</span>' : '') + '</div>';
     }
     ```
     (**بلا إيموجي** — صفحة زبون · **ما تعرض `receiver`** ولا أيّ اسم/هاتف.)
  5. تعليق `/* (ORD-F12a) */` على كلّ كتلة.
- ممنوع: لمس منطق المفتي أو `lookupOrder` أو نصوص المراحل الستّ · أيّ طلب شبكة جديد · أيّ عنصر HTML جديد خارج الملاحظة · إظهار اسم/هاتف المستلم · تغيير الانترو/الأنيميشن.
- القبول (اختبار `t_track_carrier_live.js` — مرجع الهيكل `t_track_mufti.js`، w:390 بس):
  - أرسل `await pg.route('**/functions/v1/gmt-mufti', r => r.fulfill({ status: 503, body: 'x' }))` · انتظر `!document.getElementById('gmt-launch') && getComputedStyle(document.getElementById('layer1')).display === 'none'` (حتى ١٥ث) قبل البحث · البحث: `fill('#searchInput', String(order.id))` ثمّ `evaluate(() => searchOrder())` ثمّ انتظر `#resultCard` غير مخفي ثمّ `sleep(300)`.
  - `view()` = `{ active: [...document.querySelectorAll('#timelineContainer > div')].findIndex(x => x.classList.contains('step-active')), note: [...document.querySelectorAll('#timelineContainer [data-carrier-note]')].map(n => n.innerText).join(' | ') }`.
  - الحالات (كلّها `shipping_company:'سات'` أو `'بابل'`، `status:'shipped'`، `shipped_at` قبل ٣٠ دقيقة): ① `carrier_live:{cls:'branch',provider:'sat',level:3,status:'وصل مدينتك'}` ⇒ `active===4` والملاحظة فيها «وصل مدينتك» و«شركة سات» ② `cls:'got',provider:'babel',level:4,status:'تم التسليم'` ⇒ `active===5` ③ `cls:'road',level:2` ⇒ `active===3` (كان ٢ قبل ساعتين) ④ `cls:'road',level:1` ⇒ `active===2` ⑤ بلا `carrier_live` ⇒ `active===2` وبلا ملاحظة (سلوك قديم) ⑥ `cls:'nf'` ⇒ `active===2` وبلا ملاحظة ⑦ `cls:'ret'` ⇒ `active===2` وبلا ملاحظة ⑧ نفس ① لكن `shipped_at` قبل ٣ ساعات ⇒ `active===4` (الحيّة بتغلب الوقت) ⑨ `carrier_live` كنصّ JSON (`JSON.stringify({...})` كقيمة نصّية) ⇒ نفس ① ⑩ أوردر **مفتي** `carrier_live:{cls:'got',provider:'mufti'}` ⇒ ما في `[data-carrier-note]` (المفتي مسارو تاني) ⑪ `#res-eta` مخفي بالحالات ①–④ · ⑫ لا أخطاء JS.
- المزالق: `showTimeline` بتنستدعى مرّتين (`update`) والخطّ الزمني بيُعاد رسمه كلّ مرّة ⇒ الملاحظة بتتحدّث ولا بتتكرّر (لهيك ما منحطّها بعنصر ثابت) · `carrier_live` ممكن يوصل نصّ بالقاعدة الوهمية · الألوان نفس ملاحظة المفتي `#fff1f2` / `#D5001C` (هوية) · ما تستعمل `innerHTML` بنصّ غير مهرَّب (`_esc`).

### ORD-F04a
- العنوان: كلّ تبليغ للزبون (استلمنا طلبه · انشحن · وصلت شحنته) بينكتب بـ«📜 سجلّ المراسلات» — مين · إيمتى · شو الرسالة
- كلام المالك: «لقيت الزر ولكن … مو نظامي في شيء غلط ادرس الموضوع» (seq A1163) — والخطّة: «سجلّ مَن/متى/ماذا لكلّ تبليغ»
- الملفّات: `orders.html` · `tests/harness/t_ord_f04_notify_log.js` (جديد)
- للقراءة: `tests/harness/t_orders_sender_msg.js` (**نفس هيكل الاختبار — انسخه**) · `h.js` · `mock.py` · `README.md` · `gmt-mufti-review.js` (بيستدعي نفس الدوال — لا تعديل) · `t_mufti_review.js`
- الوضع الحالي: `markNotified(o, mode)` (≈٩١٩٨) بيكتب العمود `notified_*_at` بس (`NOTIFY_COL` ≈٩١٩٧) بلا أيّ سجلّ · `CONTACT_KINDS` (≈٧٩٠٠، **سطر واحد طويل**) فيه ٦ أنواع بس · `openContactLog` (≈٧٩٠٥) بيعرض ٣ أسطر «extra» من الأعمدة (`notified_new_at/ship_at/arrival_at`) دايماً حتى لو في سطر سجلّ للتبليغ نفسه ⇒ تكرار. المستدعون: `openShipNotice` (سطرين `markNotified(o, 'shipped')` ≈٩٢٢٧ و٩٢٣٥) · `shareOrder` (≈٩٢٥٠) · `notifyOrderReceived` (≈٩٢٦٧) · و`gmt-mufti-review.js` بيعيد استعمال `shareOrder` فبيتغطّى تلقائياً.
- الخطوات:
  1. `CONTACT_KINDS`: ضيف **٦ مفاتيح بآخره قبل `}`** (بلا ما تغيّر ولا مفتاح موجود، وبلا ما تحوّله لعدّة أسطر):
     `notify_new: '📲 تبليغ الزبون — استلمنا طلبه'` · `notify_ship: '🚚 تبليغ الزبون — انشحن'` · `notify_arrival: '📍 تبليغ الزبون — وصلت شحنته'` · `notify_goods: '📦 تبليغ الزبون — وصلت بضاعته'` · `notify_frozen: '❄️ تبليغ الزبون — تجميد الأوردر'` · `notify_thanks: '💌 رسالة ما بعد الاستلام'`.
  2. `markNotified(o, mode)` ⇒ `markNotified(o, mode, text)` (معامل ثالث اختياري). **مباشرةً بعد سطر `if (!o || !o.id || !col) return;` وقبل `const patch`:**
     `try { logContact(o, { 'new': 'notify_new', shipped: 'notify_ship', arrived: 'notify_arrival' }[mode], (o.name || '') + ' · ' + (o.phone || ''), text || ''); } catch (_) {}` — بيسجّل حتى لو فشل حفظ العمود بعدين.
  3. مرّر النصّ من المستدعين (**بس هالأسطر، بلا أيّ تغيير تاني بالدوال**): `openShipNotice`: السطرين ⇒ `markNotified(o, 'shipped', txt)` · `shareOrder`: ⇒ `markNotified(o, mode || 'arrived', txt)` · `notifyOrderReceived`: ⇒ `markNotified(o, 'new', txt)`.
  4. `openContactLog`: سطر «extra» لعمود **ما بينعرض** إذا بالـ`rows` سطر `field` مقابل: عرّف `const has = f => rows.some(r => r.field === f);` وغيّر الشروط الثلاثة: `if (o.notified_new_at && !has('notify_new')) …` · `notified_ship_at` ↔ `notify_ship` · `notified_arrival_at` ↔ `notify_arrival`. الأوردرات القديمة (بلا أسطر) بتضلّ تعرض السطر القديم.
  5. تعليق `/* (ORD-F04a) */` على كلّ تعديل.
- ممنوع: تغيير نصوص الرسائل للزبون (`buildNoticeText` · `afterDeliveryText` …) · تغيير **متى** بتنستدعى `markNotified` · أيّ عمود/جدول جديد · لمس `gmt-mufti-review.js` · تغيير `logContact` نفسها · تسجيل بمسار `showManualNotice` (واتساب ما انفتح = ما صار تبليغ).
- القبول (الاختبار `t_ord_f04_notify_log.js` بصيغة §٤ — استبدل `openWhatsAppChat` بدالّة وهمية ترجع `{}`، و`GMTAsk.choose` بدالّة ترجع `'go'`، و`GMTAsk.alert` بدالّة تلتقط النصّ؛ اقرا `gmt_audit` من `__dump` فلتر `action==='order_contact'`):
  ① `shareOrder(id,'arrived')` ⇒ سطر `field==='notify_arrival'` و`reason` فيه «وصلت» (نصّ الرسالة) ② `shipNoticeManual(id)` (انتظر ١٥٠٠ms) ⇒ سطر `notify_ship` ③ `markNotified(order,'new','نصّ تجربة')` مباشرةً ⇒ سطر `notify_new` و`reason==='نصّ تجربة'` ④ بعد ① `openContactLog(id)` ⇒ النصّ فيه «📍 تبليغ الزبون — وصلت شحنته» **مرّة وحدة** وما فيه «📍 تبليغ الوصول للزبون» (القديم) ⑤ أوردر عليه `notified_ship_at` قديم بلا سطر سجلّ ⇒ `openContactLog` بيعرض «🚚 تبليغ الشحن للزبون» (القديم ضلّ) ⑥ `openWhatsAppChat` وهمية ترجع `null` ⇒ `shareOrder` **ما بيكتب** سطر سجلّ (لا `notify_arrival` جديد) ⑦ لا أخطاء JS.
  + `node tests/harness/syntax.js` نظيف (عندك). **الجلسة بتشغّل** معه `t_orders_sender_msg.js` و`t_mufti_review.js` (لازم يضلّوا أخضر).
- المزالق: `shareOrder` بيستدعي `showManualNotice` لمّا ما ينفتح واتساب — لا تسجّل هناك · `markNotified` بتنستدعى بلا `await` بأماكن ⇒ `logContact` متزامنة ومحميّة بـtry (تمام) · `CONTACT_KINDS` سطر واحد — عدّله بدون ما تكسر الأقواس · `openShipNotice` فيها مساران (مباشر إذا `waClickAlive()` أو عبر `GMTAsk.choose`) — بالاختبار الحالتين بيوصّلوا لنفس السطر.

### ORD-F04a2
- العنوان: نفس السجلّ لتبليغ «وصلت بضاعتك» و«التجميد» و«رسالة ما بعد الاستلام»
- منجز: ✅ 20261216 — تسليم GMT-PKG-0045 مدموج · تحقّق A: اختباره خضر
- كلام المالك: نفس ORD-F04a (seq A1163 «مو نظامي… ادرس الموضوع») — الثلاثة دول بيفتحوا واتساب بلا أثر بالسجلّ
- الملفّات: `orders.html` · `tests/harness/t_ord_f04_notify_log2.js` (جديد) — **بيعتمد على ORD-F04a (المفاتيح الستّ لازم تكون موجودة بـ`CONTACT_KINDS`)**
- للقراءة: `tests/harness/t_orders_sender_msg.js` · `h.js` · `mock.py`
- الوضع الحالي: `notifyGoodsArrived(id)` (≈١٠٧١١) بيفتح واتساب ويكتب `notified_goods_at` بلا سجلّ · `notifyOrderFrozen(id)` (≈١٠٦٩٧) نفس الشي (يكتب `freeze_info.notified_at`) · `openAfterDeliveryMessage(o)` (≈٩٠٩٤) بيفتح واتساب ويكتب `notified_arrival_at` بلا سجلّ.
- الخطوات:
  1. `notifyGoodsArrived`: بعد سطر `openWhatsAppChat(o.phone, goodsArrivedMessage(…))` ⇒ `try { logContact(o, 'notify_goods', (o.name || '') + ' · ' + (o.phone || ''), goodsArrivedMessage(o.name, String(o.product || '').slice(0, 120))); } catch (_) {}`.
  2. `notifyOrderFrozen`: بعد `openWhatsAppChat(o.phone, frozenMessage(o))` ⇒ `try { logContact(o, 'notify_frozen', (o.name || '') + ' · ' + (o.phone || ''), frozenMessage(o)); } catch (_) {}`.
  3. `openAfterDeliveryMessage`: بعد `openWhatsAppChat(o.phone, text)` ⇒ `try { logContact(o, 'notify_thanks', (o.name || '') + ' · ' + (o.phone || ''), text); } catch (_) {}`.
  4. تعليق `/* (ORD-F04a2) */`.
- ممنوع: تغيير نصوص الرسائل · تغيير كتابة الأعمدة (`notified_goods_at` · `freeze_info` · `notified_arrival_at`) · أيّ ملفّ تاني.
- القبول (§٤): ① أوردر `pending` + هاتف ⇒ `notifyGoodsArrived(id)` ⇒ سطر `field==='notify_goods'` و`reason` فيه «وصلت منتجاتك المحجوزة» ② أوردر `pending` + `frozen_at` + `freeze_info:{reason:'بانتظار الحوالة'}` ⇒ `notifyOrderFrozen(id)` ⇒ `notify_frozen` و`reason` فيه «تم تجميد أوردرك» ③ `openAfterDeliveryMessage(orders.find(...))` ⇒ `notify_thanks` ④ `openContactLog` بيعرض الثلاثة بتسمياتها العربية من `CONTACT_KINDS` ⑤ أوردر بلا هاتف ⇒ ما في سطر (الدالّة بترجع قبلها) ⑥ لا أخطاء JS · `syntax.js` نظيف.
- المزالق: `notifyGoodsArrived` بترجع بدري إذا الأوردر مجمَّد (`isFrozen`) ⇒ ازرع حالة `pending` **بلا** `frozen_at` للاختبار ① · `openAfterDeliveryMessage` ما بتنتظر `await` للكتابة — اقرا الـaudit بعد `sleep(1200)`.

### ORD-F29c
- العنوان: تسميات التبليغ الآلي عبر البوت بسجلّ المراسلات (`CONTACT_KINDS`)
- كلام المالك: «اعمل لنا بوت معناها للناس للتبليغ بالكودات وهيك» (seq 1354)
- الملفّات: `orders.html` · `tests/harness/t_ord_f29_contact_kinds.js` (جديد) — **بعد ORD-F04a (نفس السطر)**
- للقراءة: `orders.html` (الأسطر ≈٧٨٩٥–٧٩٢٠: `CONTACT_KINDS` · `logContact` · `openContactLog`) · `README.md`
- الوضع الحالي: لمّا يشتغل البوت (لاحقاً، بالجلسة) رح يكتب أسطر `gmt_audit` بـ`field='bot_arrival'` … ما في أسماء عربية إلها ⇒ بتظهر بالسجلّ بالاسم الخام. نثبّت العقد من هلّق.
- الخطوات:
  1. بـ`CONTACT_KINDS` ضيف ٣ مفاتيح بآخره (بعد مفاتيح F04a): `bot_ship: '🤖 البوت — انشحن + رقم التتبّع'` · `bot_arrival: '🤖 البوت — وصلت، تعال استلمها'` · `bot_thanks: '🤖 البوت — شكراً + تقييم'`.
  2. **ولا تعديل تاني بـ`orders.html`** (لا `logContact` ولا `openContactLog` ولا أيّ دالّة).
  3. الاختبار (node صافي، بلا متصفّح): اقرا `orders.html` بـ`fs` ⇒ اقتطع من `const CONTACT_KINDS = {` لحدّ أوّل `};` ⇒ `require('vm').runInNewContext('(' + objText.replace(/^const CONTACT_KINDS = /, '').replace(/;\s*$/, '') + ')')` ⇒ تأكّد: (أ) الثلاثة موجودين وقيمهم بتبدأ بـ«🤖 البوت» (ب) المفاتيح القديمة `sender_money` · `sender_edit` · `office` · `cust_arrival` · `cust_pending` · `return_office` لسّا موجودة (ج) لا تكرار بالقيم (د) كلّ القيم نصّ فاضيّ-مو.
- ممنوع: تعديل أيّ ملفّ غير الاتنين · لمس `notified_*_at` أو `markNotified` أو `arrivalStageOf` · أيّ SQL/دالّة خادم/توكن · هواتف · رفع `VERSION`.
- القبول: `node tests/harness/t_ord_f29_contact_kinds.js` ⇒ `ALL PASS` **عندك** · `syntax.js` نظيف.
- المزالق: السطر طويل (سطر واحد) — عدّل بآخره قبل `}` بالضبط ولا تحوّله لعدّة أسطر (اختبارات تانية بتقتطعه) · إذا ORD-F04a ما اندمجت بعد، الاختبار لازم يشتغل برضو (ما بيعتمد على مفاتيحها).

### ORD-F04b
- العنوان: «السريان» الافتراضي ما بيبان كأنّه فرع مُرسِل مؤكَّد
- كلام المالك: «في شيء غلط ادرس الموضوع» (seq A1163) — والخطّة: «لا فرع افتراضي «السريان» (١٢٧ أوردر بلا فرع صريح)»
- الملفّات: `orders.html` · `tests/harness/t_ord_f04_default_from.js` (جديد)
- للقراءة: `tests/harness/t_orders_sender_msg.js` · `h.js` · `mock.py`
- الوضع الحالي: `senderInfoHTML(o)` (≈٧٧٩٤) بيكتب `🏢 المُرسِل: <اسم الفرع>` من `shipFromOf(o)` (≈٧٣٧٨) — اللي بيرجّع `MUFTI_LEGACY_FROM` لأيّ أوردر مفتي مشحون **بلا فرع محفوظ**، فبيبان بنفس شكل الفرع الصريح. `shipFromExplicit(o)` (≈٧٣٨٥) بيفرّق (القاعدة `ship_from_office` أو اختيار محلّي على الجهاز).
- الخطوات:
  1. بـ`senderInfoHTML` (بعد `if (!hasSenderInfo(o)) return '';`): `const ex = shipFromExplicit(o);`.
  2. جنب `<span class="font-black text-gray-700">${escH(shipFromLabel(shipFromOf(o)))}</span>` ضيف `${ex ? '' : '<span data-sender-default class="text-amber-700 font-black">(افتراضي — مو مؤكَّد)</span>'}`.
  3. زرّ `data-sender-msg`: إذا `!ex` ⇒ `data-hint` = «ما في فرع مُرسِل محفوظ — بالمراسلة بيسألك من أيّ مكتب سلّمت وبيحفظه»؛ إذا `ex` ⇒ النصّ الحالي بلا تغيير.
  4. تعليق `/* (ORD-F04b) */`.
- ممنوع: تغيير `shipFromOf` · `shipFromExplicit` · `senderFilterKey` · الفلاتر · الإحصاءات · `MUFTI_LEGACY_FROM` · أيّ كتابة بالقاعدة · لا تستعمل `o.ship_from_office` مباشرة.
- القبول (§٤): `KEY = await pg.evaluate(() => coOffices('المفتي').find(x => x.phone).key)` · ازرع أوردرين مفتي `shipped`: (أ) بلا `ship_from_office` (ب) `ship_from_office: KEY` ⇒ `d.innerHTML = senderInfoHTML(o)`: (أ) فيه `[data-sender-default]` وبـ`data-hint` للزرّ كلمة «ما في فرع مُرسِل محفوظ» (ب) **ما فيه** `[data-sender-default]` · (ج) أوردر بشركة `'شركة تجربة'` (مو بالدليل) ⇒ `senderInfoHTML` فاضي (hasSenderInfo=false) · لا أخطاء JS.
- المزالق: الاختيار المحلّي بـlocalStorage (`shipFromLocal`) بيحسب «صريح» كمان — هيك مقصود · `senderInfoHTML` بعدها بتتعدّل بـORD-D06a1 (نفس الدالّة) — عدّل **أسطرك بس**.

### ORD-D06a1
- العنوان: شارة حمرا على بطاقة الأوردر: «🔴 حصّلتها الشركة — راسل الفرع للحوالة»
- منجز: ✅ 20261216 — تسليم GMT-PKG-0045 مدموج · تحقّق A: اختباره خضر
- كلام المالك: «او لما يكون استلموا بدي الحوالي يعطيني عليها شعار احمر لحتى اشاهدها» (seq 892)
- الملفّات: `orders.html` · `tests/harness/t_ord_d06_transfer_red.js` (جديد) — **بعد ORD-F04b (نفس الدالّة `senderInfoHTML`)**
- للقراءة: `tests/harness/t_orders_sender_msg.js` · `t_orders_arrived.js` (بيفحص `data-red-ribbon` — **لا تكسره**) · `h.js` · `mock.py`
- الوضع الحالي: الأحمر على البطاقة (`_red` داخل `carrierChipHTML` ≈٨٥٢٤) لثلاث حالات بس (بلّغ الزبون · أكّد الاستلام · مرتجع) — **وبتتجاوز الأوردر `delivered`** (`if (o.status === 'delivered' && c.cls !== 'ret') return ''` ≈٨٤٩٩)، فأوردر «بانتظار التحصيل» اللي حصّلته الشركة وما راسلنا فرع الحوالة ما إلو أحمر. `moneyStateOf(o)` (≈٨٥٣١) بترجّع ٢ (= «حصّلته الشركة») لـ`delivered` وللمشحون اللي الشركة قالت «استلمه» · `transferStateOf(o)` (≈٧٧٣٩): `none|asked|received` · `hasSenderInfo(o)` (≈٧٧٥٥).
- الخطوات:
  1. دالّة جديدة قرب `moneyStateOf` (≈٨٥٣١): `function transferNeedsAsk(o) { try { return !!o && o.status === 'delivered' && moneyStateOf(o) === 2 && hasSenderInfo(o) && transferStateOf(o) === 'none'; } catch (_) { return false; } }`. (**`delivered` فقط** — الأوردر المشحون اللي الشركة قالت «استلمه» أوّل مطلوب منه «أكّد الاستلام» وبيطلع له أحمر حالياً؛ ما منحط شارتين بنفس البطاقة.)
  2. بـ`senderInfoHTML` بعد زرّ `📤 راسل` (قبل `</div>`): `${transferNeedsAsk(o) ? '<span data-transfer-ask class="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[10.5px] font-black shadow-sm">🔴 حصّلتها الشركة — راسل الفرع للحوالة</span>' : ''}` (بلا أنيميشن — عجقة، A1817).
  3. تعليق `/* (ORD-D06a1) */`.
  - بتختفي لحالها لمّا المستخدم يكبس «📤 راسل» (`contactSendingBranch` بتضبط `transfer_state='asked'`) — **ولا تكتب** هالانتقال بنفسك.
- ممنوع: تغيير `moneyStateOf` · `transferStateOf` · `hasSenderInfo` · `carrierChipHTML` · `_red` · أيّ push/تيليغرام · كتابة بالقاعدة · تغيير نصوص الشارات القديمة.
- القبول (§٤ — اختبار `h.js`، w:390): ازرع (كلّها `shipping_company:'المفتي'`، `price:100` بلا `collect_amount` ⇒ المراد تحصيله ١٠٠): ① `status:'delivered'` بلا `transfer_state` ⇒ `senderInfoHTML(o)` فيه `[data-transfer-ask]` بنصّ «راسل الفرع للحوالة» **وكمان** بالبطاقة الحقيقية: `switchTab('delivered')` ثمّ `#card-<id> [data-transfer-ask]` موجود ② نفسه بـ`transfer_state:'asked'` ⇒ لا ③ `collect_amount:0` (مدفوع مسبقاً) ⇒ لا ④ `status:'completed'` ⇒ لا ⑤ `transfer_state:'received'` ⇒ لا ⑥ `delivered` بشركة `'شركة تجربة'` ⇒ لا (ما في مُرسِل) ⑦ `status:'shipped'` + `carrier_live:{cls:'got',provider:'mufti',status:'..'}` ⇒ بالبطاقة `[data-red-ribbon]` نصّه «أكّد الاستلام» **ولا** `[data-transfer-ask]` ⑧ بعد ① `contactSendingBranch(id)` (مع `window.openWhatsAppChat = () => ({})`) ⇒ الشارة اختفت ⑨ لا أخطاء JS. الجلسة بتشغّل + `t_orders_sender_msg.js` · `t_orders_arrived.js`.
- المزالق: `senderInfoHTML` بتتعرض لكلّ حالة مشحون وما بعد ⇒ `transferNeedsAsk` هي اللي بتحصر الحالة · `moneyStateOf` بترجّع ٠ لمرتجع قائم/أوردر نقل فروع/مرتجع عند الشركة (تمام).

### ORD-D06a2
- العنوان: عدّاد «حوالة حصّلتها الشركة — ما راسلت الفرع» بشريط «🔔 المطلوب منك الآن»
- منجز: ✅ 20261216 — تسليم GMT-PKG-0045 مدموج · تحقّق A: اختباره خضر
- كلام المالك: نفس seq 892 («لما يكون استلموا بدي الحوالي يعطيني عليها شعار احمر»)
- الملفّات: `orders.html` · `tests/harness/t_ord_d06_transfer_bar.js` (جديد) — **بعد ORD-D06a1 (بيستعمل `transferNeedsAsk`)**
- للقراءة: `tests/harness/t_orders_arrived.js` · `h.js` · `mock.py`
- الوضع الحالي: `paintActionBadges(groups)` (≈٨٥٥٨): بيبني chips بـ`chip(n, txt, sub, tab, extra)` للشريط `#action-bar`؛ آخر chip «بانتظار التحصيل» (`groups.delivered.length` ⇒ `chip(…, 'بانتظار التحصيل', '💵 ' + money(groups.delivered), 'delivered')`).
- الخطوات:
  1. بعد سطر chip «بانتظار التحصيل» بـ`paintActionBadges`: `const askN = groups.delivered.filter(transferNeedsAsk).length; if (askN) parts.push(chip(askN, 'حوالة حصّلتها الشركة — ما راسلت الفرع', '', 'delivered'));`.
  2. تعليق `/* (ORD-D06a2) */`.
- ممنوع: تغيير باقي الـchips أو ترتيبها · تغيير `groups` · الإحصاءات والمجاميع.
- القبول (§٤): ازرع أوردرين `delivered` مفتي (أ) بلا `transfer_state` (ب) `transfer_state:'asked'` ⇒ `#action-bar` غير مخفي ونصّه فيه «حوالة حصّلتها الشركة — ما راسلت الفرع» والرقم `1` · بعد `contactSendingBranch` على (أ) ⇒ الـchip اختفى (والشريط لسّا فيه «بانتظار التحصيل» للأوردرين) · بلا أوردرات مستحقّة ⇒ ما في chip · لا أخطاء JS.
- المزالق: `groups` بتتبنى **بعد** فلاتر البحث/الشركة/الفرع (متل باقي الـchips — مقصود) · `#action-bar` بيتخفى إذا `parts` فاضي.

### ORD-D09b
- العنوان: «⬇️ تصدير» لقائمة «طلبات تحتاج متابعة» (CSV)
- كلام المالك: الخطّة ORD-D09 ①: «فاحص عالق موحّد … **قائمة عالقة تصدر**» (مبنيّ على seq 1040 «نسيطر على المخزون وما بيصير شيء يضيع عندنا»)
- الملفّات: `orders.html` · `tests/harness/t_ord_d09_late_csv.js` (جديد)
- للقراءة: `tests/harness/t_orders_returns.js` (نمط زرع أوردرات) · `h.js` · `mock.py` · `README.md`
- الوضع الحالي: نافذة `#followUpModal` (≈٩٥٥) فيها `#late-alert` (≈٩٦٥) و`#late-list` (≈٩٧٠)؛ `render()` (≈١٨٩٦) بيبني `lateOrders` (عناصر `{o, days, type, reason}`) ويرسمها (≈٢٠٤٨–٢٠٦٦) — **بلا تصدير**. بيتأثّر بالفلاتر الحاليّة (بحث/شركة/فرع) — وهيك رح يضلّ (القرار مع المالك لاحقاً، ما منلمسه).
- الخطوات:
  1. داخل `#late-alert` (رأسه ≈٩٦٦–٩٦٩، السطر اللي فيه `<p class="text-xs font-black text-amber-700">`): ضيف زرّ `<button type="button" data-late-csv class="mr-auto text-[11px] font-black text-amber-800 bg-white border border-amber-300 rounded-lg px-2 py-1">⬇️ تصدير</button>` **بنفس سطر الرأس** (الـ`div.flex` الأوّل).
  2. بـ`render()` بعد `lateOrders.sort(...)` (≈٢٠٥٢): `window.__lateRows = lateOrders.map(({o, days, type, reason}) => [ (typeof getOrderSerial === 'function' && getOrderSerial(o)) || o.order_number || o.id, o.name || '', o.shipping_company || '', o.tracking_number || '', LATE_TYPE_AR[type] || type, reason || '', days ]);` وبفرع `else` (القائمة فاضية) ⇒ `window.__lateRows = [];`. عرّف `const LATE_TYPE_AR = { pending:'قيد الانتظار', prepared:'جاهز ولم يُشحن', shipped:'مشحون', delivered:'سُلّم بانتظار التحصيل', returned:'مرتجع', frozen:'مجمَّد', stale:'رقم تتبّع راكد' };` **خارج** `render()` (بأعلى مستوى، قبل `render` أو جنب `statusAr` ≈٥٨٨٠).
  3. **مستمع واحد برّا `render()`** (ضعه قبل سطر `// ══ Helpers ══` ≈٥٨٧٩): 
     ```js
     document.addEventListener('click', e => {
       if (!e.target.closest || !e.target.closest('[data-late-csv]')) return;
       const cell = v => { v = String(v == null ? '' : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };   // مسافة الحماية من صيغ Excel
       const head = ['الأوردر', 'الزبون', 'الشركة', 'رقم التتبّع', 'الحالة', 'السبب', 'الأيام'];
       const today = (window.GMTClock && GMTClock.today) ? GMTClock.today() : new Date().toISOString().slice(0, 10);
       const csv = '﻿' + '# حسب الفلتر الحالي — ' + today + '\n' + head.map(cell).join(',') + '\n' + (window.__lateRows || []).map(r => r.map(cell).join(',')).join('\n');
       const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'متأخرة-' + today + '.csv';
       document.body.appendChild(a); a.click(); a.remove();
     });
     ```
  4. تعليق `/* (ORD-D09b) */`.
- ممنوع: تغيير شروط `lateOrders` أو الفلاتر أو المجاميع أو الأعداد · كتابة بالقاعدة · الهاتف بالملفّ (اسم الزبون والأوردر بيكفّوا) · مستمع جوّا `render()`.
- القبول (§٤): ازرع أوردر `shipped` بـ`shipped_at` قبل ١٠ أيام (شركة `'سات'`، اسم `'زبون تجربة'`) + أوردر `pending` طازج (ما بيدخل) ⇒ `openFollowUpModal()` ⇒ زرّ `[data-late-csv]` ظاهر ⇒ **التقط الـBlob**: قبل الكبس `await pg.evaluate(() => { window.__blobs = []; const o = URL.createObjectURL; URL.createObjectURL = b => { window.__blobs.push(b); return o.call(URL, b); }; HTMLAnchorElement.prototype.click = function () { window.__dl = this.download; }; })` ثمّ اقرا نصّ الـBlob (`await blob.text()`) ⇒ يبدأ بـBOM `﻿` ثمّ `# حسب الفلتر الحالي` · فيه الرأس «الأوردر,الزبون,…» · فيه سطر «زبون تجربة» و«بالطريق ولم يصل» و`10` · `window.__dl` يبدأ بـ«متأخرة-» وينتهي `.csv` · خليّة بـ`=cmd` ما بتبدأ بـ`=` (ازرع اسم `'=1+1'`) · القائمة فاضية ⇒ `#late-alert` مخفي · لا أخطاء JS.
- المزالق: `render()` بتنستدعى كتير ⇒ `window.__lateRows` بيتجدّد كلّ مرّة (تمام) · `escH` للعرض **مو** للـCSV · الاسم العربي بالـdownload مسموح · ما تستعمل `GMTAsk` هون.

### ORD-F46b
- العنوان: زرّ «🔎 جرّب أرقام مشابهة» على بطاقة أوردر الشركة ما لقت رقمه — بيسأل الشركة ويقترح، والمستخدم بيأكّد
- منجز: ✅ 20261216 — تسليم GMT-PKG-0045 مدموج · تحقّق A: اختباره خضر
- كلام المالك: بلاغ B1553 (رقم قرأه الماسح غلط ⇒ «لم نجد شحنة»): «الوقاية: لمّا الشركة تقول ما لقينا ⇐ يجرّب الأرقام المتشابهة … ويقترح الصحيح (**بلا تعديل لحاله — المستخدم بيأكّد**)»
- الملفّات: `orders.html` · `tests/harness/t_ord_f46_trackfix.js` (جديد) — **بعد ORD-F46a (لازم `gmt-trackfix.js` (جديد — بتنخلق بتذكرتها) يكون موجود)**
- للقراءة: `gmt-trackfix.js` (جديد — بتنخلق بتذكرتها) (من F46a) · `tests/harness/t_receipt_mismatch.js` · `h.js` · `mock.py` · `gmt-shipping-offices.js`
- الوضع الحالي: بطاقة المشحون اللي `carrier_live.cls==='nf'` بتعرض `❔ الرقم غير موجود عند الشركة` (`carrierChipHTML` ≈٨٤٩٥ `map.nf` والسطر الأخير ≈٨٥٢٥ بيرسم `<span …>${escH(m[0])}</span>`) — بلا أيّ مخرج. `carrierFetch(provider, nums)` (≈٨٦٠٧) بتسأل شركة سات/بابل (حدّ **١٠ أرقام بالطلب**) وبترجّع خريطة `{ [رقم]: {ok, found, level, status…} }` · `carrierProvider(o)` · `carrierNum(o)` (≈٨٦٠١، بيرجّع الرقم مكبَّر) · تبديل الرقم بتعديل الأوردر بيعمل: `data.carrier_live = null` + `GMTAudit.log({ action:'tracking_fix', … field:'tracking_number', oldValue, newValue, reason:'تبديل رقم التتبّع' })` (≈٤٢٨٩–٤٢٩٤) — **نفس النمط منتبعه**.
- الخطوات:
  1. بـ`orders.html` حمّل الوحدة: `<script src="gmt-trackfix.js?v=20261214ord46"></script>` **مباشرةً بعد** سطر `<script src="gmt-shipping-offices.js?v=…">` (≈١٤٨).
  2. بـ`carrierChipHTML` (السطر الأخير ≈٨٥٢٥) بعد `<span …>${escH(m[0])}</span>` مباشرةً: `${(c.cls === 'nf' && o.status === 'shipped' && (carrierProvider(o) === 'sat' || carrierProvider(o) === 'babel')) ? '<button type="button" data-trackfix onclick="trackFixTry(' + o.id + ')" class="inline-block border border-amber-300 bg-amber-50 text-amber-800 rounded-lg px-2 py-0.5 text-[11px] font-black">🔎 جرّب أرقام مشابهة</button>' : ''}` (المفتي مستثنى: بيحتاج آخر ٤ أرقام جوال).
  3. دالّة عامّة بأعلى مستوى قرب `carrierApply` (≈٨٦١٥):
     ```js
     /* (ORD-F46b) */
     window.trackFixTry = async (id) => {
       const o = orders.find(x => x.id == id); if (!o || !window.GMTTrackFix) return;
       const pv = carrierProvider(o); if (pv !== 'sat' && pv !== 'babel') return;
       const cur = carrierNum(o), list = GMTTrackFix.variants(cur, { max: 30 });
       if (!list.length) { showToast('ما في أرقام مشابهة أجرّبها لهالرقم', 'inf'); return; }
       showToast('🔎 عم جرّب ' + list.length + ' رقم مشابه عند الشركة…', 'inf');
       const hits = [];
       for (let i = 0; i < list.length; i += 10) {
         try { const m = await carrierFetch(pv, list.slice(i, i + 10)); list.slice(i, i + 10).forEach(n => { const r = m && (m[n] || m[n.toLowerCase()]); if (r && r.ok !== false && r.found) hits.push({ n, status: r.status || '' }); }); } catch (_) {}
       }
       if (!hits.length) { showToast('ما لقيت رقم مشابه عند الشركة — راجع الإيصال بإيدك وعدّل الرقم من ✏️', 'inf'); return; }
       const k = await GMTAsk.choose('الشركة لقت ' + (hits.length === 1 ? 'رقم مشابه' : hits.length + ' أرقام مشابهة') + ' لـ«' + cur + '» — الرقم ما بيتبدّل إلّا إذا اخترته:', { title: '🔎 أرقام مشابهة', cancelText: 'ما بدّل', choices: hits.slice(0, 5).map(h => ({ k: h.n, t: h.n + (h.status ? ' — ' + h.status : '') })) });
       if (!k) return;
       try { await sbUpdate(o.id, { tracking_number: k, carrier_live: null }); Object.assign(o, { tracking_number: k, carrier_live: null }); } catch (e) { showToast('⚠️ ما انحفظ الرقم: ' + (e && e.message || ''), 'err'); return; }
       try { window.GMTAudit && GMTAudit.log({ action: 'tracking_fix', entity: 'gmt_orders', entityId: String(o.id), entityName: o.name || '', field: 'tracking_number', oldValue: cur, newValue: k, reason: 'تصحيح رقم قرأه الماسح غلط — الشركة لقت الرقم المشابه' }); } catch (_) {}
       render(); showToast('✅ تبدّل رقم التتبّع لـ' + k + ' — البوت بيفحصه بالدورة الجاية', 'ok');
     };
     ```
  4. تعليق `/* (ORD-F46b) */`.
- ممنوع: تبديل الرقم بلا اختيار المستخدم · أيّ حقل غير `tracking_number` و`carrier_live` · المفتي · أكتر من ٣٠ رقم · كتابة بجدول تاني · تعديل `gmt-trackfix.js` (من F46a).
- القبول (§٤): ازرع (`shipping_company:'سات'` ما لم يُذكر، `status:'shipped'`): (أ) `tracking_number:'SAT100350511'` + `carrier_live:{cls:'nf',provider:'sat',status:'لم نجد شحنة'}` (ب) نفس (أ) بشركة `'بابل'` + `provider:'babel'` (ج) `cls:'road'` (د) شركة المفتي + `cls:'nf'`. **استبدل** `window.carrierFetch = async (pv, nums) => { window.__calls.push({ pv, nums }); const m = {}; nums.forEach(n => { m[n] = n === 'SAT100330511' ? { n, ok: true, found: true, level: 2, status: 'في الطريق' } : { n, ok: true, found: false, level: 0 }; }); return m; }` ⇒ ① الزرّ `[data-trackfix]` بـ(أ) و(ب) فقط · ما بـ(ج) ولا (د) ② `trackFixTry(idأ)` مع `GMTAsk.choose = async () => 'SAT100330511'` ⇒ كلّ طلب `nums.length ≤ 10` و`pv==='sat'` والرقم الصحيح مرّ بأحد الطلبات · `__dump().gmt_orders` الصفّ: `tracking_number==='SAT100330511'` و`carrier_live===null` · سطر `gmt_audit` بـ`action:'tracking_fix'` و`old_value==='SAT100350511'` و`new_value==='SAT100330511'` ③ `GMTAsk.choose = async () => null` (إلغاء) ⇒ **ما تبدّل ولا شي انكتب** ④ `carrierFetch` ما بيلاقي ولا رقم ⇒ ما في `choose` ولا كتابة (toast بس) ⑤ لا أخطاء JS. الجلسة بتشغّل.
- المزالق: `carrierChipHTML` سطر طويل واحد — عدّل **بس** بإدخال `${…}` بعد الـspan (قالب `` ` `` مفتوح؛ استعمل نفس أسلوب `${cond ? '…' : ''}` المجاور) · `o.id` رقم (مو uuid) بالـ`onclick` · `carrierFetch` بيرجّع مفاتيح بالحالة اللي انبعتت فيها (مكبَّرة) · لا تنادي `carrierCheckNow` (طلبات شبكة زايدة) · الكتابة بـ`sbUpdate` (مو `_sbUpdateRaw`) عشان تدخل «تراجع» متل باقي التعديلات.

### ORD-F07b1
- العنوان: `orders.html` بيشتقّ ثوابت الشركات من «ملفّ الشركة» (نفس الأسماء والقيم — بلا تغيير سلوك)
- منجز: ✅ 20261216 — تسليم GMT-PKG-0045 مدموج · تحقّق A: اختباره خضر
- كلام المالك: «هذول كلهم لازم تعطيهم نفس الاوبو» (seq A1143) — الخطّة ORD-F07 ⇐ «إضافة شركة = سطر»
- الملفّات: `orders.html` · `tests/harness/t_company_profile_wire.js` (جديد) — **بعد ORD-F07a (لازم `gmt-carrier-profile.js` (جديد — بتنخلق بتذكرتها) موجود)**
- للقراءة: `gmt-carrier-profile.js` (جديد — بتنخلق بتذكرتها) (من F07a) · `tests/harness/t_orders_company.js` · `t_ord_carrier_line.js` · `t_receipt_other.js` · `h.js` · `mock.py` · `gmt-shipping-offices.js` · `gmt-inbound.js` · `t_inbound_tabs.js` · `t_orders_sender_msg.js`
- الوضع الحالي: ثوابت مكتوبة بالإيد: `KIND_CO` (داخل `shipReadPaint` ≈٤٥٦١) · `OTHER_READ_CO` (≈٤٧٤٧) · `SHIPFROM_CO_KEYS` (≈٧٣٢٠) · `TRANSFER_COS` (≈٧٧٤٨) · `carrierProvider(o)` (≈٨٥٩٤) · وبـ`transferCos()` (≈٧٧٥١) الاستثناء `co !== 'شوفير'`.
- الخطوات:
  1. حمّل: `<script src="gmt-carrier-profile.js?v=20261214ord07"></script>` بعد سطر `gmt-shipping-offices.js` (≈١٤٨) — **بلا defer** (الثوابت بتنقرا وقت التحميل).
  2. بدّل **الأسطر نفسها** (نفس الاسم · احتياط بالقيمة القديمة حرفياً):
     - `const OTHER_READ_CO = window.GMTCarrierProfile ? GMTCarrierProfile.readers() : ['القدموس', 'مسارات'];`
     - بـ`shipReadPaint`: `const KIND_CO = window.GMTCarrierProfile ? GMTCarrierProfile.readerKinds() : { mufti: MUFTI_CO, qadmous: 'القدموس', masarat: 'مسارات' };`
     - `const SHIPFROM_CO_KEYS = window.GMTCarrierProfile ? GMTCarrierProfile.defaultFromKeys() : { 'القدموس': 'orders_default_ship_from_qadmous', 'مسارات': 'orders_default_ship_from_masarat' };`
     - `const TRANSFER_COS = window.GMTCarrierProfile ? GMTCarrierProfile.transferBase() : [MUFTI_CO, 'القدموس', 'مسارات'];`
     - `carrierProvider(o)`: **أوّل سطر** `if (window.GMTCarrierProfile) return GMTCarrierProfile.liveOf(o && o.shipping_company);` والباقي (الـregex) يضلّ احتياط.
     - `transferCos()`: شرط `co !== 'شوفير'` ⇐ `!(window.GMTCarrierProfile ? GMTCarrierProfile.isDriver(co) : co === 'شوفير')`.
  3. تعليق `/* (ORD-F07b1) */`.
- ممنوع: تغيير أيّ قارئ للثوابت (`OTHER_READ_CO.indexOf(...)` الكتير…) · لمس `MUFTI_CO` أو `|| MUFTI_CO` (مقبولة — المفتي الأساسي بطلب المالك) · `gmt-receipt.js` · رفع `VERSION` · تغيير `<select id="ship-company">` (خارج النطاق).
- القبول: الاختبار `t_company_profile_wire.js` بجزءين: **(١) static — بيشتغل عندك:** اقرا `orders.html` كنصّ: وسم `gmt-carrier-profile.js` موجود **بعد** وسم `gmt-shipping-offices.js` و**قبل** وسم `gmt-inbound.js` · كلّ من الأسطر الخمسة فيها `GMTCarrierProfile` **و**احتياطها القديم حرفياً · `carrierProvider` أوّل سطر فيها `GMTCarrierProfile`. **(٢) متصفّح (يتخطّى بـ`try { H = require('./h.js') } catch (_) { console.log('⚠️ بلا Playwright — تخطّيت جزء المتصفّح') }`):** `pg.evaluate` ⇒ `OTHER_READ_CO` = `['القدموس','مسارات']` · `TRANSFER_COS` = `['المفتي','القدموس','مسارات']` · `SHIPFROM_CO_KEYS` بالمفتاحين الحرفيين · `carrierProvider({shipping_company:'سات كارغو'})==='sat'` · `'مفتي'` ⇒ `'mufti'` · `'القدموس'` ⇒ `null` · `transferCos()` ما فيها `'شوفير'` وفيها الثلاثة · لا أخطاء JS. **الجلسة بتشغّل** القديمة: `t_orders_company.js` · `t_ord_carrier_line.js` · `t_receipt_other.js` · `t_inbound_tabs.js` · `t_orders_sender_msg.js`.
- المزالق: `KIND_CO` معرّفة **جوّا دالّة** (`shipReadPaint`) — بدّلها بمكانها · `TRANSFER_COS` بيستعمل `MUFTI_CO` المعرَّف قبله بـ≈٧٣٠٤ (تمام بالاحتياط) · ترتيب الوسوم: الملفّ الجديد غير مؤجَّل ولازم يسبق السكربت المضمَّن.

### ORD-F45a
- العنوان: «📜 المراسلات» بيشتغل للنقل والشحنات من أشخاص متل المشتريات
- كلام المالك: «شحنات اللي جايه لعندي فيها كثير ناقص مثلا عرض الايصال او مراسله الفرع او الى اخره اشياء اخرى كثيره» (seq B1660)
- الملفّات: `gmt-inbound.js` · `tests/harness/t_ord_f45_log.js` (جديد)
- للقراءة: `tests/harness/t_inbound_trf.js` (زرع نقل + شحنته) · `t_inbound_free.js` (زرع شحنة من شخص) · `h.js` · `mock.py` · `README.md`
- الوضع الحالي: `contactLog(id)` (`gmt-inbound.js` ≈١٠١٩) بيقرا `gmt_audit` بـ`entity=eq.import_log` **بس** (مشتريات) · قائمة ⋮ للمشتريات (`moreMenu('po')` ≈٨٠٢) فيها «📜 المراسلات»؛ **للنقل** (`moreMenu('trf')`) والحرّة (`moreFree` ≈٣٨٤) **ما فيها** — رغم إنّ عنوان زرّ ⋮ للنقل بيقول «خيارات أخرى: المراسلات · تغيير الرقم» (≈٧٤٨) والمراسلات بتنكتب فعلاً (`contactTrfOffice` ≈٨٩٥ بـ`entity:'branch_stock_transfers'` · `contactFreeOffice` ≈٤٠٩ بـ`entity:'gmt_shipments'`).
- الخطوات:
  1. `contactLog(id)` ⇒ `contactLog(kind, id)`: `if (id === undefined) { id = kind; kind = 'po'; }` (يحافظ على الاستدعاء القديم). الكيان: `{ po: 'import_log', trf: 'branch_stock_transfers', free: 'gmt_shipments' }[kind]` · الصفّ: po `ROWS.find(...)` (العنوان `inv_number`) · trf `TRF.find(...)` (العنوان `transfer_number`) · free `freeOf(id)` (العنوان `sender_name || 'شحنة'`). **نفس الاستعلام ونفس الـactions (`order_contact,po_ship_link,po_doc_add`) ونفس `lbl` ونفس `GMTAsk.alert`** — بس `entity` والعنوان بيتغيّروا.
  2. حدّث المستدعين: `moreMenu` (po ⇐ `contactLog('po', id)`) · مستمع `[data-inbound-log]` (≈١٠٣٤) ⇐ `contactLog('po', …)`.
  3. `moreMenu` لغير po: ضيف `{ k: 'log', t: '📜 المراسلات' }` **أوّل خيار** بمصفوفة `ch`، وبفرع `else` ضيف `if (k === 'log') return contactLog('trf', id);`.
  4. `moreFree`: ضيف نفس الخيار أوّل خيار بـ`choices` و`if (k === 'log') return contactLog('free', id);`. لا تغيّر باقي خياراته.
  5. تعليق `/* (ORD-F45a) */`.
- ممنوع: تغيير نصوص الخيارات الموجودة أو حذف أيّ خيار · كتابة بالقاعدة · تغيير شكل الاستعلام غير `entity` · كسر `GMTInbound` المصدَّر.
- القبول (§٤ — ازرع نقل+شحنته (بنمط `t_inbound_trf.js`) وشحنة حرّة (نمط `t_inbound_free.js`) وسطر `gmt_audit` لكلّ: `{ action:'order_contact', entity:'branch_stock_transfers', entity_id:<id النقل>, field:'office', new_value:'مكتب تجربة · 0900000000', at:ISO }` و`{ …entity:'gmt_shipments', entity_id:<id الحرّة> }`؛ `GMTAsk.choose = async () => 'log'` و`GMTAsk.alert = async m => { window.__al = m; }`؛ بلا نت للمفتي: `route('**/functions/v1/gmt-mufti', 503)`): `switchTab('inbound')` ⇒ `[data-in-sub="trf"]` ⇒ كبس `[data-trf-more="<id>"]` ⇒ `__al` فيه «💬 مراسلة» وـ«مكتب تجربة» · نفس الشي لـ`[data-in-sub="in"]` و`[data-free-more="<id>"]` · مشتريات بلا أسطر (`[data-inbound-more]`) ⇒ «ما في مراسلات مسجّلة» · `syntax.js` نظيف. **ما في متصفّح؟** اكتب الاختبار واذكر «ما انشغّل»؛ الجلسة بتشغّله + `t_inbound*.js`.
- المزالق: `moreMenu` بتفرّق بـ`kind === 'po'` — النقل بيوصل بـ`'trf'` من مستمع `data-trf-more` (≈١٠٤٥) · `contactLog` مو بالـexport (`GMTInbound`) لكن احتفظ بتوافق الاستدعاء القديم · ما تغيّر `lbl` (التسمية بحسب `field` بتيجي بـORD-F45b).

### ORD-F45b
- العنوان: «📣 بلّغ الفرع المستلم» — رسالة جاهزة لفرعنا اللي لازم يستلم الشحنة (على البطاقات الثلاث)
- كلام المالك: «شحنات اللي جايه لعندي فيها كثير ناقص مثلا عرض الايصال **او مراسله الفرع** …» (seq B1660)
- الملفّات: `gmt-inbound.js` · `tests/harness/t_ord_f45_branch_msg.js` (جديد) — **بعد ORD-F45a (بيستعمل `contactLog(kind,id)`)**
- للقراءة: `tests/harness/t_inbound_free.js` · `t_inbound_trf.js` · `h.js` · `mock.py` · `scan_hidden.js` · `tests/harness/scan_hidden.js` · `orders.html`
- الوضع الحالي: الموجود 🏢 = مكتب **شركة الشحن** بالوجهة (`contactOffice` ≈٩٩١ · `contactTrfOffice` ≈٨٨٥ · `contactFreeOffice` ≈٣٩٩). **ما في ولا رقم لفروعنا بأيّ مكان بالنظام** (مو بالقاعدة ولا بـ`GMTBranch`) ⇒ ما منخترع رقم: منفتح واتساب «اختار المحادثة» والرسالة جاهزة.
- الخطوات:
  1. دالّة `branchMsgText(kind, x, arrived)` (نصّ بسطور، لهجة موظّفين) **بهالترتيب حرفياً**:
     `مرحبا، في شحنة جاية لعندكم بالفرع:` ⇐ `🏢 الفرع: <الوجهة>` ⇐ `🚚 الشركة: <الشركة أو —>` ⇐ `🔖 رقم الإيصال: <الرقم>` ⇐ حسب النوع: po `🧾 فاتورة شراء: <inv_number> · من <supplier>` · trf `🔁 نقل: <transfer_number> · من <brName(from_branch, from_branch_name)>` · free `👤 من: <sender_name>` ⇐ إذا `arrived` `📍 وصلت لمكتب الشركة — روحوا استلموها` وإلّا `🕓 لسّا بالطريق — بلّغونا لمّا توصل` ⇐ `وبعد الاستلام أكّدوه من النظام. شكراً`.
     الوجهة: po/free `brName(x.dest_branch)` · trf `brName(x.to_branch, x.to_branch_name)`. الشركة والرقم: po/free من `x.shipping_company`/`x.tracking_number` · trf من `trfShip(x)` (`.shipping_company`/`.tracking_number`). `arrived` = الـbucket `'arr'` (po `bucketOf(x)` · trf `trfBucket(x)` · free `freeBucket(x)`).
  2. `branchMsg(kind, id)`: الصفّ (po `ROWS` · trf `TRF` · free `freeOf(id)`) ⇐ `txt` ⇐ `try { if (typeof copyToClipboard === 'function') copyToClipboard(txt); } catch (_) {}` ⇐ `g.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank')` ⇐ `GMTAudit.log({ action:'order_contact', entity:<po 'import_log' · trf 'branch_stock_transfers' · free 'gmt_shipments'>, entityId:String(id), entityName:<inv_number | transfer_number | sender_name>, field:'branch', newValue:'الفرع ' + <اسم الوجهة>, reason:txt.slice(0, 300), sovereign:false })` (بـtry) ⇐ `showToast('📋 الرسالة منسوخة — اختار محادثة الفرع بواتساب', 'ok')`.
  3. زرّ بالأيقونات **بعد زرّ 🏢 مباشرةً** بالبطاقات الثلاث وبنفس شرطه (**إذا في رقم تتبّع**): `icoBtn('data-inbound-branch' | 'data-trf-branch' | 'data-free-branch', id, <cls>, 'بلّغ فرعنا المستلم', '📣')` — الـ`cls`: إذا الـbucket `arr` ⇒ `'bg-red-50 border border-red-300 text-red-700'` وإلّا `'bg-white border border-gray-200 text-gray-600 hover:text-red-600'`.
  4. المستمعات: بنفس مكان مستمعات `data-*-msg`: po (مستمع `#section-inbound` ≈١٠٣٣) · trf (`#section-intrf` ≈١٠٤٣) · free (`#section-infree` ≈١٠٥٢) — كلّ واحد بمستمعه (**ولا مستمع جديد**): `if ((b = t.closest('[data-inbound-branch]'))) { branchMsg('po', b.getAttribute('data-inbound-branch')); return; }` وهكذا.
  5. بـ`contactLog` (من F45a): عند عرض سطر `field === 'branch'` اعرضه «📣 تبليغ الفرع» بدل «💬 مراسلة» (`lbl` بيعتمد على `action` — خلّي `(a.field === 'branch' ? '📣 تبليغ الفرع' : lbl[a.action] || a.action)`).
  6. تعليق `/* (ORD-F45b) */`.
- ممنوع: أيّ رقم هاتف مكتوب بالكود · قراءة/كتابة جدول جديد · تغيير أزرار 🏢 الموجودة · تغيير `rowOf` (الزيادة بتنزل لسطر تاني لحالها) · كتابة الرسالة بـ`console`.
- القبول (§٤): (١) شحنة حرّة برقم ⇒ فيها `[data-free-branch]` · بلا رقم ⇒ ما فيها (٢) `window.open = u => { window.__u = u; return {}; }` ⇒ الكبس بيفتح `https://wa.me/?text=` والنصّ المفكوك (`decodeURIComponent`) فيه رقم الإيصال واسم الفرع والسطر «روحوا استلموها» لـ`arr` و«لسّا بالطريق» لغيره (٣) سطر `gmt_audit` بـ`field:'branch'` و`entity` الصحيح لكلّ نوع (٤) نفس الشي لبطاقة نقل (`[data-trf-branch]`) وبطاقة مشتريات (`[data-inbound-branch]`) (٥) bucket `arr` ⇒ صنف الزرّ فيه `bg-red-50` (٦) `contactLog` بيعرض «📣 تبليغ الفرع» لسطر `field:'branch'` (٧) لا أخطاء JS · `syntax.js` + `scan_hidden.js` نظيفين (`node tests/harness/scan_hidden.js`).
- المزالق: `copyToClipboard` معرَّفة بـ`orders.html` مو بالملفّ ⇒ `typeof copyToClipboard === 'function'` · `brName(key, name)` بياخد الاتنين · النصّ فيه أسماء أشخاص (مرسل/مورّد) ⇒ بتنبعت لموظّفينا بس (الاختيار بإيد المستخدم) · `rowOf` بيحطّ ≤٣ أيقونات بالصفّ والباقي بسطر تاني — طبيعي.

### ORD-F45c
- العنوان: سطر «🧾 إيصال الشحن مرفق — اعرضه» ظاهر بنصّ البطاقة (مو بس أيقونة صغيرة)
- كلام المالك: «…فيها كثير ناقص مثلا **عرض الايصال** …» (seq B1660)
- الملفّات: `gmt-inbound.js` · `tests/harness/t_ord_f45_rcpt_line.js` (جديد) — **بعد ORD-F45b (نفس الملفّ والدوال)**
- للقراءة: `tests/harness/t_inbound_f32.js` (**بيفحص عرض الإيصال — لازم يضلّ أخضر**) · `h.js` · `mock.py`
- الوضع الحالي: الإيصال أيقونة `rcptI()` بين الأيقونات فقط: po `data-inbound-docs` (إذا `docsN(x)`) · trf `data-trf-doc` (إذا `sh.doc_path`) · free `data-free-doc` (إذا `x.doc_path`) ⇒ ما في شي بنصّ البطاقة بيقول إنّه في إيصال. المستمعات بتفتح `rcptPo`/`rcptShp` (نافذة `#receiptViewer`).
- الخطوات:
  1. دالّة: `function rcptLineHTML(attr, id, n) { return '<button type="button" data-in-rcpt-line ' + attr + '="' + esc(id) + '" class="w-full text-right bg-amber-50 border border-amber-200 rounded-lg px-2 py-1 text-[11px] font-black text-amber-800">🧾 إيصال الشحن مرفق' + (n > 1 ? ' (' + n + ')' : '') + ' — اعرضه</button>'; }`.
  2. حطّه بنصّ البطاقة **بعد فقرة «📍 الوجهة»** بالبطاقات الثلاث وبنفس شرط الأيقونة: po `(nd ? rcptLineHTML('data-inbound-docs', id, nd) : '')` · trf `(sh && sh.doc_path ? rcptLineHTML('data-trf-doc', id, 1) : '')` · free `(x.doc_path ? rcptLineHTML('data-free-doc', id, 1) : '')` — **نفس الـattr** ⇒ المستمع القائم بيفتح نفس النافذة (لا مستمع جديد).
  3. **شيل** عنصر الأيقونة القديمة (`icoBtn('data-inbound-docs'…)` / `data-trf-doc` / `data-free-doc`) من مصفوفة `icons` بالثلاثة (صار في سطر أوضح).
  4. تعليق `/* (ORD-F45c) */`.
- ممنوع: تغيير `viewRcpt`/`rcptPo`/`rcptShp` · مستمع جديد · طلبات شبكة جديدة · تغيير شرط ظهور الإيصال.
- القبول (§٤): حرّة فيها `doc_path` ⇒ `[data-in-rcpt-line]` موجود وبكبسه بيفتح `#receiptViewer` (بالاختبار: `GMTPoDocs.urlOf = async () => 'data:image/gif;base64,R0lGODlhAQABAAAAACw='`) · حرّة بلا `doc_path` ⇒ مش موجود · نقل فيه `sh.doc_path` ⇒ موجود · `[data-free-doc]` بتلاقي **عنصر واحد** (السطر) مو اتنين · `t_inbound_f32.js` بيضلّ أخضر (**الجلسة بتشغّله**) · لا أخطاء JS.
- المزالق: الاختبارات القديمة اللي بتعمل `querySelector('[data-free-doc]')` بتلاقي السطر — تمام · `docsN` ممكن ترجع ٠ قبل ما يتحمّل `GMTPoDocs` (نفس سلوك الأيقونة اليوم) · لا تضيف مصغّرة/صورة (مرحلة منفصلة بتستنّى جواب المالك).

### ORD-F45d
- العنوان: مصغّرة الإيصال جنب السطر (تحميل كسول)
- كلام المالك: «عرض الايصال» (B1660) — الخطّة: «ظاهر بالبطاقة نفسها (مصغّرة)»
- الحجم: و
- ✅ **القرار:** الموصى به ماخوذ (السطر + مصغّرة للحرّة والنقل · المشتريات سطر بس) — إذا المالك قال «السطر بيكفّي» الجلسة بتلغي هالتذكرة قبل الإصدار. **بعد ORD-F45c** (نفس الملفّ `gmt-inbound.js` — بالتسلسل).
- الملفّات: gmt-inbound.js · tests/harness/t_ord_f45_thumb.js (جديد)
- للقراءة: gmt-podocs.js (`urlOf` — لا تعديل) · tests/harness/t_inbound_f32.js · tests/harness/h.js · tests/harness/mock.py
- الخطوات:
  1. جوّا زرّ `data-in-rcpt-line` (مرحلة c) ضيف قبل النصّ `<img data-in-thumb="<path>" alt="" width="40" height="40" style="width:40px;height:40px;object-fit:cover;border-radius:6px;display:none;vertical-align:middle;margin-left:6px">` بس إذا المسار مو PDF (`!/\.pdf$/i.test(path)`). المسار: free ⇐ `x.doc_path` · trf ⇐ `sh.doc_path` · po ⇐ ما في مسار بالسطر ⇐ **بلا مصغّرة للمشتريات** (بدها `GMTPoDocs.list` — مكلفة).
  2. بعد كلّ رسم للبطاقات: `IntersectionObserver` واحد (rootMargin `200px`) على كلّ `img[data-in-thumb]` ⇐ لمّا يبين: `GMTPoDocs.urlOf(path)` ⇐ `img.src = url; img.style.display = ''` · ذاكرة `THUMB = {}` (path ⇐ url) ما بتنطلب مرّتين · حدّ ٤ طلبات بنفس الوقت · فشل ⇐ الصورة بتضلّ مخفيّة بلا رسالة.
  3. بلا `IntersectionObserver` (متصفّح قديم) ⇐ ولا مصغّرة.
  4. تعليق `/* (ORD-F45d) */`.
- ممنوع: تحميل مصغّرات لبطاقات مو ظاهرة · `GMTPoDocs.list` بالرسم · تخزين الروابط الموقّعة بـlocalStorage (بتنتهي).
- القبول: اختبار `h.js`: ٣ حرّات بصور ⇐ بعد التمرير لأوّلها `GMTPoDocs.urlOf` انطلبت ≤ عدد الظاهر (التقط بدالّة وهمية) · نفس المسار مرّتين ⇐ طلب واحد · `urlOf` بترمي ⇐ لا خطأ JS. الجلسة بتشغّل (ما في متصفّح عند المنفّذ).
- المزالق: `render()` بيعيد كتابة HTML ⇐ لازم تعيد ربط المراقب بعد كلّ رسم (افصل القديم `disconnect()`) · الرابط الموقّع بيحتاج `GMT_DB` — بالاختبار بيمرّ على القاعدة الوهمية.

### ORD-F07b2
- العنوان: `gmt-inbound.js` بيشتقّ قائمة الشركات و`providerOf` من «ملفّ الشركة»
- منجز: ✅ 20261216 — تسليم GMT-PKG-0045 مدموج · تحقّق A: اختباره خضر
- كلام المالك: «هذول كلهم لازم تعطيهم نفس الاوبو» (seq A1143) — نفس ORD-F07
- الملفّات: `gmt-inbound.js` · `tests/harness/t_company_profile_wire2.js` (جديد) — **بعد ORD-F07a و ORD-F07b1 و ORD-F45c (نفس الملفّ)**
- للقراءة: `gmt-carrier-profile.js` (جديد — بتنخلق بتذكرتها) · `tests/harness/t_inbound_tabs.js` · `h.js` · `mock.py`
- الوضع الحالي: `providerOf(co)` (≈١٧) و`var CO_LIST = ['المفتي','سات','بابل','القدموس','مسارات','هافال','الرافدين','شوفير'];` (≈١٠٤) و**نسخة تانية** حرفية للقائمة نفسها داخل `askNumber` (≈٤٩٣: `options: ['المفتي', … 'شوفير'].map(…)`). (`gmt-inbound.js` بيتحمّل بـ`defer` بعد وسم الملفّ الجديد اللي أضافته F07b1 ⇒ `g.GMTCarrierProfile` موجود.)
- الخطوات:
  1. `providerOf`: **أوّل سطر** `if (g.GMTCarrierProfile) return GMTCarrierProfile.liveOf(co);` (الباقي احتياط).
  2. `var CO_LIST = g.GMTCarrierProfile ? GMTCarrierProfile.names() : ['المفتي', 'سات', 'بابل', 'القدموس', 'مسارات', 'هافال', 'الرافدين', 'شوفير'];`
  3. `askNumber` (≈٤٩٣): بدّل القائمة الحرفية بـ`CO_LIST.map(function (c) { return { v: c, t: c }; })` (نفس الـmap).
  4. تعليق `/* (ORD-F07b2) */`.
- ممنوع: تغيير أيّ استدعاء لـ`providerOf` · لمس `gmt-carrier-profile.js` · رفع `VERSION`.
- القبول: **(١) static (عندك):** اقرا `gmt-inbound.js`: `providerOf` أوّل سطر بالجسم فيها `GMTCarrierProfile` · `CO_LIST` فيها `GMTCarrierProfile.names()` **و** الاحتياط الحرفي · القائمة الحرفية الثانية ما عادت موجودة بـ`askNumber` (ما في تكرار للثمانية أسماء بسلسلة وحدة خارج `CO_LIST`). **(٢) متصفّح (يتخطّى إذا بلا Playwright):** `GMTInbound.providerOf('مفتي')==='mufti'` · `'SAT Cargo'` ⇒ `'sat'` · `'بابل اكسبرس'` ⇒ `'babel'` · `'القدموس'` ⇒ `null` · `''` ⇒ `null` · لا أخطاء JS. الجلسة بتشغّل `t_inbound*.js`.
- المزالق: `providerOf` بترجّع `null` (مو undefined) لغير الثلاثة — `liveOf` بالملفّ الجديد بترجّع `null` فمتطابق · `'سات كارغو'` بالـregex القديم بـinbound بتتعرّف (`sat[ -]?cargo` أو `(^|\s)سات(\s|$)`) ⇒ متطابقة.

---

### ORD-D08b
- العنوان: نموذج إدخال/تعديل الأوردر بعمودين على الكمبيوتر (مكوّن SH-D09 المشترك — الصنف `u-cols2`)
- كلام المالك: «طلع العرض على اللاب توب كيف مثل الهاتف … لازم تصيد هذا النمط وتصلحه في كل مكان» (seq 1041) · O-11
- ✅ **القرار:** الموصى به (عمودين هلّق · المعاينة الحيّة بعدين) + مكوّن التخطيط المشترك **محسوم ومكتوب هون** (دراسة SH-D09 §٧-a) — ما في انتظار.
- الملفّات: `gmt-ui.css` (إضافة كتلة بآخر الملفّ) · `orders.html` · `tests/harness/t_orders_desktop.js` (جديد)
- للقراءة: `tests/harness/t_orders_card.js` (نمط فتح الصفحة بعرضين) · `h.js` · `mock.py` · `README.md` · `docs/دستور_الأداة_الجديدة.md`
- الوضع الحالي: `#formAdd` (`orders.html` ≈٦١٦) و`#formEdit` (≈٧٦٨) عمود واحد بكلّ العروض (`class="space-y-3"`). `gmt-ui.css` محمّلة بالصفحة (≈١٠٠) وبتستعمل بادئة `u-` — ما فيها تخطيط عمودين للابتوب (فيها `@media (max-width:1024px)` للتابلت فقط).
- الخطوات:
  1. `gmt-ui.css`: أضف **حرفياً بآخر الملفّ** (بعد كتلة `@media print` أو قبلها، المهم برّا أيّ `@media` تانية):
     ```css
     /* (SH-D09 · ORD-D08b) تخطيط عمودين للابتوب — صنف مشترك: الأب u-cols2 · عنصر بعرض كامل u-col-full */
     .u-cols2 { display: block; }
     @media (min-width: 1024px) {
       .u-cols2 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px; align-items: start; }
       .u-cols2 > .u-col-full { grid-column: 1 / -1; }
     }
     ```
     (الصفحة RTL ⇐ العمود الأوّل بيطلع **يمين** تلقائياً.)
  2. `#formAdd`: لفّ حقول النموذج بـ`<div class="u-cols2">` فيه مجموعتين، كلّ وحدة `<div class="space-y-3">`: **المجموعة ١ (يمين):** اسم الزبون · الهاتف · العنوان/المدينة · الفرع · **المجموعة ٢ (يسار):** المنتجات · المبلغ/التحصيل · الملاحظات. أزرار الحفظ/الإلغاء **برّا** الشبكة تحتها بعرض كامل (أو جوّاها بـ`class="u-col-full"`). ما تغيّر ترتيب الحقول بالمجموعة ولا الـids ولا الـnames ولا `onclick/oninput`.
  3. نفس الشي لـ`#formEdit`.
  4. تعليق `<!-- (ORD-D08b) -->` وCSS بتعليقه أعلاه.
- ممنوع: تغيير أيّ `id`/`name`/ترتيب حقول · CSS مكتوب بـ`orders.html` بدل الصنف المشترك · تغيير اللصق الذكي · تغيير السلوك على الهاتف (≤١٠٢٣ = عمود واحد متل اليوم) · لمس `?v=` (الجلسة بتعمله).
- القبول: اختبار `t_orders_desktop.js` (`h.js` بعرضين): 1366×820 ⇐ `#in-name` وخانة المنتجات (أوّل عنصر بالمجموعة ٢) |Δtop| < 40px وΔleft > 200px · 390×844 ⇐ عمود واحد (Δleft < 20px) · ولا طفح أفقي (`scrollWidth <= innerWidth`) بالعرضين · إرسال النموذج بعد التعبية بيعمل أوردر (نفس اختبار الإنشاء الموجود). الجلسة بتشغّل اختبارات المتصفّح.
- المزالق: أيّ حقل مخفي بشرط (`hidden`) لازم يضلّ بمجموعته · القوائم المنسدلة `absolute` (اقتراحات الزبون) جوّا `relative` — الغلاف الجديد **ما لازم** يكون `overflow:hidden` · `space-y-3` بيحطّ هامش بين الأبناء المباشرين بس ⇒ حطّه على كلّ مجموعة مو على الشبكة.
- الحجم: و

## ٧) 🧠 للجلسة (ما بتتفوّض) — سطر لكلّ بند والسبب

- **ORD-D04d** (مخزون الملصقات `gmt_prelabels`) — جدول جديد DDL + RLS + موافقة المالك.
- **ORD-D04e / ORD-D07** (إنشاء الشحنة تلقائياً عند سات) — سرّ/مفتاح حساب + دالّة خادم + ردّ سات.
- **ORD-D06b** (قنوات تيليغرام منفصلة) — أداة الإشعارات = الجلسة B · بوتات/أسرار/دوالّ خادم.
- **ORD-D09c** (عيّنات HTML حقيقية منظّفة + فحص دوري) — جلب من موقع الشركة (شبكة) + حذف بيانات.
- **ORD-D09d** (ختم سنة الأوردرات المفتوحة) — مع إقفال الموازنة BAL-B3 (مال) + قرار المالك.
- **ORD-D09e** (تسوية حوالات الشركات مع الكشف) — مطابقة مبالغ = مال.
- **ORD-D09 س٣** (قائمة المتابعة تتجاهل الفلتر) — بنفس حلقة `render()` اللي بتحسب المجاميع (مال) — بالجلسة بحذر.
- **ORD-F04c** (زرّ «راسل المُرسِل» بمراجعة المفتي) — قرار المالك (حدّ الأزرار الثلاثة seq 150/151).
- **ORD-F07c** (ملفّ الشركة قابل للتعديل من ⚙️ + سياسة كلّ شركة: مرتجع/تعويض/أجور) — كتابة بـ`gmt_settings` + سياسة = مال.
- **ORD-F12b** (قارئ إيصالات سات/بابل) — بيستنّى عيّنات المالك (بلاها = اختراع شكل) والصور فيها بيانات زبائن.
- **ORD-F12c** (تتبّع القدموس/مسارات) — ما إلهم موقع تتبّع (بوت تيليغرام/SMS) — قرار «غير ممكن آلياً».
- **ORD-F29a/b/d** (تبليغ الزبون عبر بوت الزبائن) — توكن بوت + دالّة خادم + جدول ربط زبون↔تيليغرام (STO-F31 · الجلسة B) — سرّ + قاعدة + RLS. (`F29c` اللي فوق = التسميات بس.)
- **ORD-F45e** (أرقام واتساب فروعنا) — بيانات المالك + مكانها `gmt_settings` (كتابة بالقاعدة) — المستودع عامّ فما بتنكتب بالكود.
- **ORD-R01 · R02 · R03 · R04** (كتابة مزدوجة · كتابة صامتة الفشل · تجمّد الواجهة · زرّ «الموافقة على العمولة») — إصلاحات P0/P1 بتحتاج تشخيص بالقاعدة (RLS/أداء/اختبار حيّ) وتمسّ المال والعمولات.
- **ORD-R05 · R12 · R13 · R14 · R18** (قاموس/بنك الفروع وأسمائها البديلة) — كتابة بالقاعدة + صلاحيات + دمج فروع = قرار.
- **ORD-R07 · R08 · R21 · R22 · R23 · R24 · R25 · R26** (دراسات تكامل الشركات · مركز شحن موحّد · نظام تتبّع موحّد · واجهة مستوحاة) — دراسات/معمارية (6م — ممنوع على Claude العادي).
- **ORD-R09** (نظام مراحل مرن بقوالب لكلّ نوع شحنة) — تصميم + DDL.
- **ORD-R10** (تكبير زرّ الحوالة ومراسلة الفرع وإخفاء الأزرار الزايدة بعد الاستلام) — لازم دراسة 6ك أوّلاً (تضارب أزرار) — وإزالة أزرار = قرار.
- **ORD-R19** (سؤال «العنوان القديم أم الجديد؟» لزبون معروف) — بيانات زبائن بالقاعدة (حفظ/حذف عنوان) + قرار.
- **ORD-R20** (واجهة إنشاء شحنة بخيارات SAT الحقيقية) — بيستنّى حساب/عيّنات SAT.
- **ORD-R17 · R27** (معاينة قبل الاعتماد — العدسة · إثبات تسليم ومرتجعات بتكلفة) — أداة العدسة (قسم تاني) + مرتجعات بتمسّ المال.
- **ORD-S1 · S3 · S5** (كود التسليم لسات · عملة التحصيل بالليرة · سياسة الشركة) — بيستنّوا بيانات من الشركة/المالك + مال.
- **A1817** («شريط التحصيل شو شغلته غير زيادة — عجقة؟») — بيستنّى لقطة شاشة من المالك لتحديد أيّ شريط.
- **نشر الدفعة** — الجلسة: رفع `VERSION` بـ`sw.js` + إضافة الملفّات الجديدة (`gmt-carrier-profile.js` · `gmt-trackfix.js` · `gmt-satlabel.js`) لقائمة التخزين + بطاقة «شو الجديد» وحدة + تشغيل `t_owner_patterns.js` · `scan_hidden.js` · `sweep.js` وكلّ `t_orders_*`/`t_inbound*`/`t_track_*` + `cc_plan_review.py ORD`.

## ٨) ⏸ مؤجَّل بقرار المالك (A1854) — لا تُصدَر ولا تُنفَّذ
> قال المالك: «أجّل دراسة D04 لأنّه هيك هيك ما عم نستخدمه» (الملصقات المسبقة من سات). التذكرتان جاهزتان ومتحقَّقتان بالكود، وبتنرجعان للجدول والموجات عند طلبه — فقط: انقلهما فوق `### ORD-T01` وأضف صفّيهما للجدول.
- **ORD-D04b** وحدة `gmt-satlabel.js` النقيّة · **ORD-D04c** مسح باركود الملصق بنافذة الشحن (جواب §⑧-١ وصل: باركود الملصق = SAT + ٩ أرقام).
- ORD-D04d (مخزون الملصقات) و D04e (إنشاء تلقائي عند سات) كانتا للجلسة أصلاً — مؤجَّلتان كذلك.

### ORD-D04b
- العنوان: وحدة نقيّة بتتعرّف على رقم شحنة سات وبتوحّده (SAT + ٩ أرقام)
- منجز: ✅ 20261216 — تسليم GMT-PKG-0045 مدموج · تحقّق A: اختباره خضر
- كلام المالك: «فورا ارسال الشحن امسح الباركود لحاله …» (seq A1027) — والشكل المعروف «SAT + ٩ أرقام» من طلب seq 880 (موثَّق بـ`gmt-shipping-offices.js` سطر ≈٥٠)
- الملفّات (جديدة): `gmt-satlabel.js` (جديد — بتنخلق بتذكرتها) · `tests/harness/t_satlabel_core.js`
- للقراءة: `gmt-salefeed.js` (نمط UMD) · `tests/harness/t_salefeed_core.js`
- الوضع الحالي: ما في دالّة بتوحّد رقم سات؛ `gmt-receipt.js` (≈٧٠٢) بيكشف الاسم بس. (الربط بنافذة الشحن مؤجَّل لحدّ جواب المالك على سؤال «باركود الملصق = رقم الشحنة؟» — ما بتلمسه.)
- الخطوات:
  1. UMD (§٥) باسم `GMTSatLabel`.
  2. `normalize(raw)`: حوّل الأرقام العربية/الفارسية للاتينية · شيل المسافات والشرطات والنقاط **فقط (مو الحروف)** · كبّر الأحرف ⇒ نصّ.
  3. `parse(raw, opts)` ⇒ `{ ok:true, number:'SAT#########' }` إذا بعد `normalize` طابق `/^SAT\d{9}$/` · أو إذا `opts && opts.company === 'سات'` والنصّ `/^\d{9}$/` ⇒ `'SAT'+النصّ` · غير هيك `{ ok:false }`.
  4. `looksSat(raw)` ⇒ `parse(raw).ok` (بلا `opts`).
  5. الاختبار `t_satlabel_core.js` ≥١٢ حالة: `'sat123456789'` · `'SAT 123 456 789'` · `'SAT-123456789'` · `'SAT١٢٣٤٥٦٧٨٩'` ⇒ كلّها `SAT123456789` · `'123456789'` بلا شركة ⇒ `ok:false` · مع `{company:'سات'}` ⇒ `ok:true, number:'SAT123456789'` · `'SAT12345678'` (٨) ⇒ false · `'SAT1234567890'` (١٠) ⇒ false · `'SATX123456789'` ⇒ false · `''`/`null`/`undefined` ⇒ false.
- ممنوع: DOM · شبكة · أيّ شكل غير «SAT + ٩ أرقام» (لا اختراع) · تعديل ملفّ موجود.
- القبول: `node tests/harness/t_satlabel_core.js` ⇒ `ALL PASS` **عندك** · `syntax.js` نظيف.
- المزالق: `normalize` ما بتشيل **الحروف** وإلّا `SATX123456789` بيصير صالح · الأرقام بدون `SAT` ما بتُعتبر سات إلّا إذا الشركة سات صراحةً.

### ORD-D04c
- العنوان: نافذة الشحن بتتعرّف على رقم سات وبتختار الشركة لحالها (مسح باركود الملصق المسبق ⇒ الرقم والشركة)
- منجز: ✅ 20261216 — تسليم GMT-PKG-0045 مدموج · تحقّق A: اختباره خضر
- كلام المالك: «اصور هذا الملصق … امسح الباركود لحاله …» (seq A1027) — **جواب §⑧-١ وصل (A1854):** صوّر ملصقاً مسبقاً فارغاً: نصّ الباركود عليه «SAT» + ٩ أرقام، **بنفس شكل رقم الإيصال المطبوع** (SAT + ٩ أرقام) ⇒ الربط مؤكَّد.
- الملفّات: `orders.html` · `tests/harness/t_satlabel_ship.js` (جديد)
- للقراءة: `gmt-satlabel.js` (من ORD-D04b — **لازم منجز قبل**) · `tests/harness/t_receipt_other.js` (فتح نافذة الشحن وتعبيتها) · `h.js` · `mock.py` · `README.md` · `gmt-shipping-offices.js` · `t_mufti2.js`
- الوضع الحالي: خانة رقم التتبّع `#ship-tracking` (`orders.html:863` · `oninput="_shipRcptAuto=false"`) · `#ship-track-auto` (`:864` سطر حالة) · الشركة `#ship-company` (`:892`) · `shipCurCo()` `:4748` · `shipCoByUser()` `:4901` · نمط الاختيار التلقائي `shipCompanyFromReceipt` `:4994–5003`.
- الخطوات:
  1. `<script src="gmt-satlabel.js?v=20261213ord04"></script>` بعد `gmt-shipping-offices.js` (≈148).
  2. على `#ship-tracking`: مستمع `change` و`paste` (بعد `setTimeout 0`) ⇐ `const r = GMTSatLabel.parse(input.value, { company: shipCurCo() })`: إذا `r.ok` ⇐ `input.value = r.number` · إذا `!shipCoByUser()` والشركة مش «سات» ⇐ نفس أسطر `shipCompanyFromReceipt` (`:4999–5002`): إضافة الخيار إذا ناقص · `sel.value = 'سات'; sel.dataset.auto = '1';` · `try { window.syncShipFromBox(null, true); } catch (_) {}` · إذا الشركة غير سات و`shipCoByUser()` ⇐ بـ`#ship-track-auto` (شيل `hidden`) نصّ «🚚 الرقم شكله سات — أُبقيت «<الشركة>» كما اخترتها.» + زرّ `<button type="button" data-satlabel-switch>بدّل لسات</button>` بيعمل نفس التبديل (بدون تبديل تلقائي).
  3. تعليق `/* (ORD-D04c) */`.
- ممنوع: تغيير الحفظ · قارئ الإيصالات · منطق المفتي · أيّ طلب شبكة · ضمّ صورة ملصق أو اسم/هاتف زبون بأي ملفّ (المستودع عام).
- القبول: اختبار `h.js`: فتح نافذة شحن أوردر محضّر ⇒ كتابة `sat 123-456-789` + `change` ⇒ الخانة `SAT123456789` والشركة «سات» · شركة «المفتي» مختارة يدوياً ⇒ ظهر التنبيه وما تبدّلت · `SAT12345` ⇒ ولا تغيير. **ما في متصفّح عند المنفّذ:** الجلسة بتشغّل + `t_receipt_other.js` · `t_mufti2.js`.
- المزالق: قارئ إيصال المفتي بيكتب بنفس الخانة ⇒ المستمع ما يتدخّل إلّا إذا `parse.ok` · لا تطلق `change` من جوّا المستمع (حلقة) · أرقام الاختبار وهميّة (`123456789`) لا من صورة المالك.

