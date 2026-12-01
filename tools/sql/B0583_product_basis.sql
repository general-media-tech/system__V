-- TASK-B0583 (PUR-B2 م٢ · المالك seq B1238 «ما في شي اسمه بلا مورّد … نضبطه ونربطه مع مورّد») · مطبَّق
-- منتج بالمخزون بلا فاتورة شراء ⇐ ربطه بمورّد كـ«بضاعة قديمة قبل النظام» (أساس الشراء) — بلا ما يغيّر أيّ مبلغ ولا فاتورة.
-- (الربط بفاتورة موجودة = تعديل الفاتورة نفسها وإضافة السطر — ما بيحتاج هالجدول.) · لا حذف: الإلغاء = voided.
create table if not exists public.gmt_product_basis (
  id uuid primary key default gen_random_uuid(),
  product_id text not null, product_name text,
  supplier_id uuid references public.gmt_suppliers(id), supplier_name text not null,
  kind text not null default 'old' check (kind in ('old')),
  qty numeric, unit_cost numeric, currency text default 'USD', note text,
  created_by text, created_at timestamptz not null default now(),
  voided boolean not null default false, voided_by text, voided_at timestamptz);
create index if not exists gmt_product_basis_pid on public.gmt_product_basis (product_id) where not voided;
alter table public.gmt_product_basis enable row level security;
create policy gmt_product_basis_select on public.gmt_product_basis for select using (true);
create policy gmt_product_basis_insert on public.gmt_product_basis for insert with check (true);
create policy gmt_product_basis_update on public.gmt_product_basis for update using (true);
