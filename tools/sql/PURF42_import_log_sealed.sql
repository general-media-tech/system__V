-- توثيق DDL **مطبَّق أصلاً** بالقاعدة (PUR-F42 · ختم التجميع ⇒ جاهزة للشحن · b287)
-- حُفظ بالمستودع ٢١ ك١ (كان بـSupabase فقط) — **لا يُنفَّذ** ثانية؛ idempotent للمرجع فقط. التعريفات من information_schema (قراءة).
alter table public.import_log add column if not exists sealed_at timestamptz;   -- لحظة الختم
alter table public.import_log add column if not exists sealed_by text;          -- مين ختم
