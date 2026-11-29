-- (TASK-A0595 · المالك seq A1196 · A1200 · المركز المالي F1ب) حركات المال من/إلى الصندوق اللي مو بيع ولا شراء ولا مصروف:
--   «في حال انا دقيت مالي دخل للكاش … اضافات جديده بحيث الدفع ما يكون خارج الكاش او ينعرف من وين اندفع»
--   owner_in  = ضخّ من المالك للصندوق (نموّ مو ربح)      owner_out = المالك سحب من الصندوق
--   other_in  = مال دخل الصندوق من مصدر تاني (مذكور)      other_out = مال طلع لغير مصروف (مذكور)
--   (السلفة/الدين اللي دخل نقداً = دين «إلو عندي» + «دخل للصندوق» بتبويب الديون — gmt_debt_events)
-- إضافة فقط · ما في حذف: الإلغاء = voided + سبب.
create table if not exists public.gmt_fin_moves (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('owner_in', 'owner_out', 'other_in', 'other_out')),
  amount numeric not null check (amount > 0),
  box text not null default 'admin',
  at date not null default current_date,
  party text,
  note text,
  created_by text,
  created_at timestamptz not null default now(),
  voided boolean not null default false,
  voided_at timestamptz,
  voided_by text,
  void_reason text
);
alter table public.gmt_fin_moves enable row level security;
create policy gmt_fin_moves_select on public.gmt_fin_moves for select using (true);
create policy gmt_fin_moves_insert on public.gmt_fin_moves for insert with check (true);
create policy gmt_fin_moves_update on public.gmt_fin_moves for update using (true);

-- (seq A1201) ربط الضخّ التلقائي بمصدره: «من جيبي» بنافذة الدفعة ⇐ ref = 'po_pay:<id>' · 'exp:<id>' (إلغاء الدفعة بيلغي الضخّ)
alter table public.gmt_fin_moves add column if not exists ref text;
create index if not exists gmt_fin_moves_ref_idx on public.gmt_fin_moves (ref);
