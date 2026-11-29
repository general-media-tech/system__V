-- (TASK-A0595 · المالك seq A1175 · A1178 · A1191–A1193 · المركز المالي F2) الديون v2 — إضافة فقط (لا حذف ولا تعديل لصفوف قديمة)
-- الدين = المبلغ الأصلي (gmt_manual_debts.amount) − مجموع الدفعات والشطب بسجلّ الأحداث ⇐ الباقي يُحسب من الأحداث دائماً.
-- سجلّ الأحداث إلحاق فقط: ما في سياسة تعديل ولا حذف — التصحيح حدث «عكس» جديد.
alter table public.gmt_manual_debts
  add column if not exists due_date date,          -- تاريخ الاستحقاق (اختياري)
  add column if not exists cash_box text,          -- هل تحرّك مال وقت التسجيل؟ null = لا (دين قديم/بلا كاش) · 'admin' = صندوق الإدارة
  add column if not exists updated_at timestamptz;

create table if not exists public.gmt_debt_events (
  id uuid primary key default gen_random_uuid(),
  debt_id uuid not null references public.gmt_manual_debts(id),
  direction text,                                  -- نسخة من اتّجاه الدين (owed_to_me · i_owe) لقراءة الصندوق بلا ربط
  person_name text,
  kind text not null check (kind in ('create', 'payment', 'writeoff', 'reverse', 'edit', 'void')),
  amount numeric not null default 0,               -- الدفعة/الشطب موجب · العكس = مبلغ الحدث المعكوس
  cash_box text,                                   -- null = بلا حركة صندوق · 'admin' = صندوق الإدارة
  ref_event uuid,                                  -- للعكس: الحدث المعكوس
  at date,                                         -- تاريخ العملية (مو تاريخ الإدخال)
  note text,
  before jsonb,
  after jsonb,
  created_by text,
  created_at timestamptz not null default now()
);
create index if not exists gmt_debt_events_debt_idx on public.gmt_debt_events (debt_id);
alter table public.gmt_debt_events enable row level security;
create policy gmt_debt_events_select on public.gmt_debt_events for select using (true);
create policy gmt_debt_events_insert on public.gmt_debt_events for insert with check (true);
