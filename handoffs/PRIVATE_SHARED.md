# المجلّد المشترك الخاصّ بين الجلسات (طلب المالك A1919)

الملفّات الخاصّة (فواتير الموردين · صور المالك · مرفقات فيها أسعار/بيانات زبائن) **ما بتنحطّ بالمستودع العامّ أبداً**. مكانها المستودع الخاصّ المشترك `amre-dev/gmt-archive`.

## كيف تاخد منه أيّ جلسة
1. `mcp__claude-code-remote__add_repo` بـ `owner: amre-dev` · `repo: gmt-archive` (قراءة تكفي) ⇐ بيتنسخ على `/home/user/gmt-archive`.
2. اقرأ من هناك. ما تنسخ المحتوى للمستودع العامّ ولا تعمله commit هنا.

## وين الملفّات
| المسار | شو فيه |
|---|---|
| `sessions/A/` | ملفّات رفعها المالك للجلسة A (مثلاً فاتورة SHIXIN proforma ZD20261107LZ) |
| `sessions/B/` | ملفّات رفعها المالك للجلسة B |
| `storage/owner-archive/…` | نسخة دلو `owner-archive` + نصوص رسائل المالك الكاملة (`messages/new/mA…`/`mB…`) |
| `packages/…` | تسليمات Claude العادي/GPT المؤرشفة (zip) |
| `req/` | نتائج فرز الطلبات (batch_*.jsonl) |

## قاعدة
أيّ ملفّ جديد من المالك ⇐ ينحفظ هناك فوراً (`python3 tools/owner_media_sync.py` للصور؛ الملفّات الأخرى: انسخها لـ`sessions/<حرف>/` + commit + push من `/home/user/gmt-archive`).
