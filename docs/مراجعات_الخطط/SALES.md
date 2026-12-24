# مراجعة خطّة سجلّ المبيعات والتقارير (`SALES`) — 536709e1 2026-12-12

> (seq B1684) كلّ بند قدّام طلب المالك الحرفي — مهما مين اشتغله. **الحكم** بيتعبّى بعد التجربة الفعلية (مو من التقرير).
>
> **الختم (٢٤ ك١ 2026 · seq 2626 · الجلسة G):** ٧ بنود كلّها ✅ — ولا بند ناطر. فحوص القسم التسعة انشغّلت ونجحت (`t_sales_customers` · `t_sales_finish` · `t_sales_log` · `t_sales_panel` · `t_weekly_*`).

| البند | الحالة | مين اشتغله | طلب المالك (seq · أوّله) | الحكم |
|---|---|---|---|---|
| SALES-F01 | ✅ a70: تهريب الخطورة + قصّ الر | — | 1133 «[٢٣‏/١١، ٤:١٦ م] ايضا بدي منك تفحص انت موضوع تقرير الاسبوعي والاختبارا…» م-A1272 · 977 | ✅ `t_weekly_report` ينجح — طلب A1133 (فحص التقرير الأسبوعي + اختبارات مضادّة) متحقّق |
| SALES-F02 | ✅ a94 | — | — | ✅ `t_sales_finish` (17): 1366px شبكة عمودين 1360px بلا تمرير أفقي · 390px عمود واحد · رجوع الهاتف بيسكّر كلّ النوافذ (صلّحت `gmt-ask.js` — كانت نافذة التنبيه ما بتنسكّر) · شريط البحث/الطباعة/الإكسل |
| SALES-F03 | ✅ | — | — | ✅ رجوع الكلفة موجود (`sales_log.html`) |
| SALES-D01 | ✅ A1758: بيوصل كلّ سبت | 1 commit (آخر 7ac02739) | — | ✅ التقرير (تبويب الأسابيع · `t_weekly_sales_report` 10 + `t_sales_finish` ⑪–⑰) · ✅ الإرسال التلقائي كلّ سبت (إشعار + تيليغرام · A1758) |
| SALES-D02 | ✅ a70: تبويب «⚠️ فجوات» (للأدم | — | — | ✅ تبويب «⚠️ فجوات» للأدمن |
| SALES-D03 | ✅ a70: الأوردرات المشحونة/المس | — | 1405 «كمل…» م-A1528 | ✅ الأوردرات تنحسب مبيعات مرّة وحدة · فلتر نقطة بيع/أوردرات (A1405) |
| SALES-D04 | ✅ b902 | — | 1175 (ربح كلّ زبون) | ✅ `t_sales_customers` |

## الفحص
- الكود: `node tests/harness/syntax.js` · `node tests/harness/t_weekly_report.js` · `node tests/harness/t_assets_versions.js` · `node tests/harness/t_crit_alert.js` · `node tests/harness/t_morning.js` · `node tests/harness/t_sales_finish.js` · `node tests/harness/t_admin_b2.js` · `node tests/harness/t_back_btn_all_internal.js` · `node tests/harness/t_emoji.js`
- البنية بمتصفّح حقيقي: `node tests/harness/plan_browser.js sales_log.html weekly_report.html morning.html`


## الحكم النهائي (seq A1755 «انهي الخطط … بتفحصها حرفيا»)
✅ **الخطّة مسكّرة** — كلّ البنود متحقّقة قدّام طلب المالك. أيّ طلب جديد لسجلّ المبيعات = خطّة جديدة.
