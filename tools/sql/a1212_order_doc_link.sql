-- (TASK-A0595 · المالك seq A1212) «كلّ فاتورة ممكن ربطها بأوردر وكلّ أوردر مربوط بفاتورة شو ما كان — عدا الاستيراد (إلها شحنات لحالها)»
-- فاتورة المبيع بتضلّ على invoice_id/invoice_number (إلها أثر محاسبي: قفل · تحصيل للفاتورة) · فاتورة النقل على transfer_invoice_no (موجود)
-- الباقي (شراء فوري · دين …) ⇐ doc_type + doc_id + doc_ref — إضافة فقط
alter table public.gmt_orders
  add column if not exists doc_type text,
  add column if not exists doc_id text,
  add column if not exists doc_ref text;
