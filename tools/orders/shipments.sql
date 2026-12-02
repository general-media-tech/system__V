-- (ORD-F20 · المالك seq B1271 «الهدف ان تكون صفحة الأوردرات تدير كل شيء في الشحن») · مطبَّق
-- طبقة شحن وحدة (ملك ORD) لأيّ شي ما إلو مكان شحن بجدوله — هلّق النقل بين الفروع (branch_stock_transfers تبع الموديل التاني ما بتنلمس).
-- شحنة = شركة + رقم + حالة حيّة (carrier_live — نفس شكل الأوردر) + صورة الإيصال (الدلو الخاصّ po-docs). لا حذف: voided.
create table if not exists public.gmt_shipments (
  id uuid primary key default gen_random_uuid(),
  ref_type text not null check (ref_type in ('transfer')), ref_id text not null, ref_no text,
  shipping_company text, tracking_number text, carrier_live jsonb, doc_path text, note text,
  created_by text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  voided boolean not null default false, voided_by text, voided_at timestamptz);
create index if not exists gmt_shipments_ref on public.gmt_shipments (ref_type, ref_id) where not voided;
alter table public.gmt_shipments enable row level security;
create policy gmt_shipments_select on public.gmt_shipments for select using (true);
create policy gmt_shipments_insert on public.gmt_shipments for insert with check (true);
create policy gmt_shipments_update on public.gmt_shipments for update using (true);

-- (ORD-F26 · seq B1280 «فاتورة النقل اجور شحنها مصروف من المستلم») · مطبَّق (b1280_shipment_fee_expense)
alter table public.gmt_shipments add column if not exists fee_usd numeric, add column if not exists fee_expense_id uuid;

-- (ORD-F28 · seq B1285 «فيني اكتب فيها كتابة يدوية شقد اجور الشحن وفيها تعديل») · مطبَّق (b1285_import_ship_fee)
alter table public.import_log add column if not exists ship_fee_usd numeric;
