> 📌 **اقرأ أوّلاً:** [`docs/studies/POS-S01_المرجع_الموحّد.md`](../../studies/POS-S01_المرجع_الموحّد.md) — كلّ طلبات المالك المالية بحرفيّتها وحالة كلّ مرحلة.

# حزمة POS — للتنفيذ الخارجي (Claude العادي / GPT)

> قاعدة المالك (A1847): المنفّذ الخارجي بياخد بند **كامل** من أوّله لآخره. الجلسة ما بتبني نصّه.

### POS-S01m — 📒 كشف حركة الصندوق (سجلّ المال الكامل) بنقطة البيع وبأدمن النقاط
- العنوان: كشف حركة صندوق النقطة: كلّ حركة مال مع الرصيد بعدها
- كلام المالك: «يعني مثلا باع دخل له كذا ثم رحل منه كذا وبقي له كذا ومثلا اموال سحبت له لانها نسبته او عمولته … ثم يعني حركه ماليه كامله» (A1847) · «لا تنعرض للارباح في نقطه البيع» (A1806) · «عادي لو اخد بيانات حقيقية للاختبار»
- الملفّات: `gmt-cashstmt.js` (جديد) · `pos.html` (سطر `<script src="gmt-cashstmt.js?v=1">` بعد gmt-core.js + زرّ + فتح) · `admin_pos.html` (نفس سطر الـscript بعد gmt-core.js بس) · `gmt-staff.js` (زرّ بـ`movesHtml` بس) · `tests/harness/t_cash_statement.js` (جديد)
- للقراءة: `gmt-core.js` (`GMTCash.log` — ممنوع تعدّله) · `docs/دستور_الأداة_الجديدة.md`
- الوضع الحالي: `GMTCash.log(invoices, transfers)` بـ`gmt-core.js` بترجّع سطور مرتّبة من الأقدم: `{at, kind, ref, amount, balance, status, cancelled, src}`. `kind` = `sale` · `refund` · `remit` · `drawing` · `comm_box` · `kasr` · `emp_debt` · `collection` · `expense` · `reversal`. `amount` موجب = دخل الصندوق، سالب = طلع. `balance` = الرصيد بعد السطر. بالأدمن البيانات جاهزة: `window.allInvoices` و`window.allTransfers` (فلتر `branch_key`). بنقطة البيع: `fetchBranchInvoices(CONFIG.SUPABASE_URL+'/rest/v1', sbHeaders(), 'id,inv_number,total,paid_amount,customer_name,sale_type,created_at')` و`/rest/v1/branch_transfers?branch_key=eq.<key>&select=*` بـ`sbFetchTimeout` (شوف `_posCashFeed` بـpos.html كمثال).
- الخطوات:
  1. `gmt-cashstmt.js` (ملفّ جديد، IIFE): `window.GMTCashStatement = { open(opts) }` · `opts = {title, invoices, transfers}` ⇐ `rows = GMTCash.log(invoices, transfers)` ⇐ نافذة `data-gmt-modal` (زرّ ✕ + Esc) فيها:
  2. ملخّص فوق (٦ أرقام): مبيع · مرتجعات · مرحّل للإدارة (`remit`+`drawing`) · عمولات طلعت من الصندوق (`comm_box`) · ⏳ بالطريق (`remit` بحالة `pending`) · **الرصيد الآن** (آخر `balance`: موجب «معك للشركة»، سالب «الإدارة سحبت قبل المبيع»).
  3. فلتر: «الكلّ · هالشهر · الشهر الماضي» (حدود الشهر بالتوقيت المحلّي). مع فلتر ⇐ أوّل سطر «رصيد مدوَّر» = `balance` آخر سطر قبل بداية الفترة.
  4. السطور الأحدث فوق، مجمّعة باليوم. كلّ سطر: الساعة · البيان بالعربي · داخل (أخضر) أو طالع (أحمر) · الرصيد بعده. البيان: `sale` «🧾 بيع #ref» · `refund` «↩️ مرتجع #ref» · `remit` «📤 ترحيل للإدارة» (+« ⏳ بالطريق» إذا pending) · `drawing` «💵 الإدارة سحبت من الصندوق» · `comm_box` «💜 عمولة الموظّف من الصندوق» · `kasr` «🧩 كسر على الشركة» · `emp_debt` «👤 على الموظّف» · `collection` «📥 تحصيل» · `expense` «🧾 مصروف» · `reversal` «↩️ عكس حركة». الملغى (`cancelled`) مشطوب بلا أثر. ملاحظة الحركة (`src.notes`) بخطّ صغير.
  5. زرّ «🖨️ طباعة» (`window.print` على النافذة بس).
  6. `pos.html`: زرّ «📒 كشف الصندوق» بـ`#branch-stats-bar` جنب «📤 بعت للإدارة» ⇐ يجيب البيانات ويستدعي `GMTCashStatement.open`.
  7. `gmt-staff.js`: بآخر `movesHtml` زرّ «📒 الكشف الكامل» ⇐ `GMTCashStatement.open({title: اسم الفرع, invoices: allInvoices للفرع, transfers: allTransfers للفرع})`.
- ممنوع: أيّ كتابة على القاعدة · كلمة «ربح» أو «كلفة» · لمس `gmt-core.js` و`sw.js` (الجلسة بتضيف الملفّ الجديد لـsw.js وقت النشر).
- القبول: `t_cash_statement.js` (نمط `tests/harness/t_pos_send_remit.js`): بيع 100 + remit 60 + comm_box 20 ⇒ الرصيد 20 وآخر سطر فوق · فلتر «الشهر الماضي» مع بيع قديم ⇒ «رصيد مدوَّر» صحيح · remit pending ⇒ «⏳ بالطريق 60» · grep «ربح» بالنافذة = 0 · 390px بلا تمرير أفقي · `node tests/harness/syntax.js` نظيف. ما في Chromium؟ اكتب الاختبار وقول «ما انشغّل».
- المزالق: `GMTCash.log` بتشيل فواتير `[تدريب]` لحالها · ما تعيد حساب الرصيد بإيدك — خود `balance` من السطر.
- الحجم: و
