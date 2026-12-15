-- (ORD-D09e · موافقة المالك ١٦ ك١ «اعملوا لأنه انا بدي اياه وموافق») سجلّ حوالات شركات الشحن
-- لا حذف: الإلغاء بالحالة (void) مع سبب · القراءة/الإدراج/التعديل بس (بلا DELETE) · RLS متل gmt_eu_parcels
create table if not exists public.gmt_carrier_remits (
  id uuid primary key default gen_random_uuid(),
  company text not null,
  branch text,
  amount_usd numeric(12,2) not null check (amount_usd >= 0),
  expected_usd numeric(12,2) not null default 0,
  diff_usd numeric(12,2) generated always as (amount_usd - expected_usd) stored,
  diff_reason text,
  received_at date not null default current_date,
  ref text,
  method text,
  note text,
  order_ids bigint[] not null default '{}',
  status text not null default 'active' check (status in ('active','void')),
  void_reason text, voided_at timestamptz, voided_by text,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists gmt_carrier_remits_company_idx on public.gmt_carrier_remits (company, received_at desc);
alter table public.gmt_carrier_remits enable row level security;
revoke all on public.gmt_carrier_remits from anon, authenticated;
grant select, insert, update on public.gmt_carrier_remits to anon, authenticated;
drop policy if exists gmt_carrier_remits_select on public.gmt_carrier_remits;
drop policy if exists gmt_carrier_remits_insert on public.gmt_carrier_remits;
drop policy if exists gmt_carrier_remits_update on public.gmt_carrier_remits;
create policy gmt_carrier_remits_select on public.gmt_carrier_remits for select using (true);
create policy gmt_carrier_remits_insert on public.gmt_carrier_remits for insert with check (true);
create policy gmt_carrier_remits_update on public.gmt_carrier_remits for update using (true);
