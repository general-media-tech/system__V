# خريطة بنية المشروع (للقراءة عند الحاجة)

> نظام ثابت HTML/JS بلا بناء على GitHub Pages + Supabase. **المستودع عامّ** ⇐ لا أسرار.
> الأعداد مقيسة 2026-12-13 — جدّدها بـ`ls`. التفاصيل الأعمق: [`../مقترح_البنية.md`](../مقترح_البنية.md) · [`../README.md`](../README.md).

## الجذر
| المسار | شو فيه | ملاحظة |
|---|---|---|
| `*.html` (~70) | صفحات النظام: `pos` · `admin_pos` · `inventory` · `orders` · `purchase` · `store` · `guarantee*` · `مركز_القيادة` · `home` … | كلّ صفحة ملفّ واحد كبير (`inventory.html` ~١٧ ألف سطر) ⇐ **لا تقرأها كاملة**: `grep -n` ثمّ `Read offset/limit` |
| `gmt-*.js` (~150) | مكوّنات مشتركة: `gmt-core` · `gmt-config` · `gmt-auth` · `gmt-staff` · `gmt-stock` · `gmt-pwa` · `gmt-intro` · `gmt-brain` · `gmt-icons` · `gmt-back` · `gmt-whatsnew` · `gmt-cc-ext` · `gmt-pcenter` · `gmt-transfer-print` … | **محميّة: `sw.js` · `gmt-core.js` · `gmt-config.js`** (تعديل بقرار صريح) |
| `sw.js` | Service Worker + `VERSION` | كلّ نشر يرفع `VERSION` و`?v=` |
| `manifest.json` | PWA | |
| `lib/` | مكتبات ثابتة: باركود · OCR (`tesseract`) · نموذج العدسة (`lens-model`) | ملفّات ضخمة — لا تفتحها |
| `img/` | صور وفيديو (`img/v` ~مئات MB) · `img/p` منتجات · `img/share` | لا تفتحها |
| `data/` | مخرجات مولَّدة: `command_center*.json` · `cc_packages.json` · `brain_digest.json` | تُولَّد بـ`tools/cc_build.py` — لا تُحرَّر يدوياً |

## الشيفرة المساندة
| المسار | شو فيه |
|---|---|
| `tests/harness/` | ~٧٤٦ ملفّ: `t_*.js` اختبارات Playwright على الصفحات الحقيقية + `mock.py` (PostgREST وهمي) + `syntax.js` · `sweep.js` — [README](../../tests/harness/README.md) |
| `tools/` | أدوات سطر الأوامر: `cc_*.py` (مركز القيادة والتسليم) · `ctx_brief.py` (قراءة موجزة) · `owner_archive_add.py` · `paste_guard.py` · `make_*` · `lens_*` · `sql/` (هجرات مرجعيّة) |
| `scripts/` | `gov.sh` (حوكمة: start · claim · next-id) + `gov.conf` (فرع التنسيق) |

## الوثائق والذاكرة
| المسار | شو فيه |
|---|---|
| `CLAUDE.md` | **مختصر** (تعليمات كلّ جلسة) — الأصل الكامل: [`CLAUDE_FULL.md`](CLAUDE_FULL.md) |
| `PROJECT_CONSTITUTION.md` | الدستور (١٥ مادّة + ملحق المالك) — ملخّص: [`RULES.md`](RULES.md) |
| `TASK_REGISTRY.md` | سجلّ المهامّ الوحيد (~١٫١ MB) ⇐ **لا يُقرأ**: `python3 tools/ctx_brief.py --tasks` |
| `handoffs/NOW-A.md` · `NOW-B.md` | **المهمّة النشطة** لكلّ جلسة (الخطّة · انعمل · الخطوة الجاية · منشور؟) |
| `handoffs/PLAN-B.md` · `SESSION_LOG.md` | خطّة B · تقارير الجلسات |
| `docs/التسليم_الشامل.md` | تسليم شامل (٢٥٠ KB) ⇐ اقرأ §١ «قيد العمل الآن» فقط |
| `docs/الخطط/حسب_الأداة.md` | خطط كلّ أداة (٦٧٤ KB) ⇐ `--section` للأداة المطلوبة فقط |
| `docs/studies/` | دراسات مراجَعة ✅ تتحوّل لتذاكر تنفيذ |
| `docs/أرشيف_المالك/` · جدول `gmt_owner_log` | رسائل المالك حرفياً |
| `docs/المشاكل_المعروفة.md` · `docs/احتمالات_الفشل.md` | سجلّ المشاكل والعوائق |

## قواعد البيانات (Supabase) — بلا مفاتيح
| الاسم | المعرّف | الاستخدام |
|---|---|---|
| الرئيسية «Inv excel» | `ysawzwtmodkqqbqoiojj` | مخزون · فواتير · أوردرات (`gmt_orders`) · `gmt_owner_log` |
| الكفالة | `abppuwylukzpqckazegk` | `warranties` (عمود `expiry_date`) |
| المتجر | `tupldwylzrkjzqtaiscv` | إعدادات المتجر |
| الموقع | `znpakcaizvkwqzhosxvm` | الموقع |

## تقسيم الأدوات بين الجلستين (A · B)
A: الجرد · التسويات · الموازنة · الأوردرات/الشحن · نقطة البيع وإدارتها · سجلّ المبيعات · المحاسبة · العدسة · المكوّنات المشتركة.
B: المشتريات · الكفالة · المتجر والزبائن · الطباعة · الكتالوج · المستودع · الرئيسية · الإشعارات · مساعد المبيعات · العقل · الموقع · طلبات المالك.
(الجدول الرسمي أعلى [`../الخطط/حسب_الأداة.md`](../الخطط/حسب_الأداة.md).)
