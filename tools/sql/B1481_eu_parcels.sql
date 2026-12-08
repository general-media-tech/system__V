-- seq B1464 · B1481 (PUR-F24 م١) — «📦 شحناتي بأوروبا»: كلّ قطعة بشتريها المالك بأوروبا (Kleinanzeigen · eBay …)
-- لحالها: رقم التتبّع وشركته · السعر باليورو (السعر + حماية المشتري + الشحن داخل أوروبا − الخصم) · حالتها بالعربي.
-- مربوطة بفاتورة التجميع الأوروبية (import_log.id) اللي بتنشحن لسوريا لمّا تكمل. منفصل عن gmt_po_shipments (شحنة أوروبا⇐سوريا).
-- لا حذف: الإلغاء بالحالة cancelled مع سبب. auto_* محجوزة للتتبّع الآلي (بعد مفتاح رسمي من الشركة).
create table if not exists public.gmt_eu_parcels (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  tracking text, carrier text not null default 'other' check (carrier in ('hermes','dhl','dpd','gls','ups','post','other')),
  source text not null default 'kleinanzeigen' check (source in ('kleinanzeigen','ebay','shop','other')),
  seller text, item_url text,
  invoice_id bigint references public.import_log(id),
  items jsonb not null default '[]',
  eur_price numeric not null default 0, eur_protection numeric not null default 0, eur_shipping numeric not null default 0, eur_discount numeric not null default 0,
  eur_total numeric generated always as (eur_price + eur_protection + eur_shipping - eur_discount) stored,
  bought_at date not null default current_date,
  status text not null default 'bought' check (status in ('bought','shipped','transit','pickup','arrived','problem','cancelled')),
  stage_dates jsonb not null default '{}', status_note text, cancel_reason text,
  photos jsonb not null default '[]', note text,
  auto_status text, auto_checked_at timestamptz,
  created_by text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists gmt_eu_parcels_inv_idx on public.gmt_eu_parcels(invoice_id);
create index if not exists gmt_eu_parcels_trk_idx on public.gmt_eu_parcels(tracking);
alter table public.gmt_eu_parcels enable row level security;
drop policy if exists gmt_eu_parcels_select on public.gmt_eu_parcels;
drop policy if exists gmt_eu_parcels_insert on public.gmt_eu_parcels;
drop policy if exists gmt_eu_parcels_update on public.gmt_eu_parcels;
create policy gmt_eu_parcels_select on public.gmt_eu_parcels for select using (true);
create policy gmt_eu_parcels_insert on public.gmt_eu_parcels for insert with check (true);
create policy gmt_eu_parcels_update on public.gmt_eu_parcels for update using (true);
create or replace function public.gmt_eu_parcels_touch() returns trigger language plpgsql as $$
begin new.updated_at := now();
  if new.status is distinct from old.status then new.stage_dates := coalesce(new.stage_dates,'{}'::jsonb) || jsonb_build_object(new.status, to_char(now(),'YYYY-MM-DD')); end if;
  return new; end $$;
drop trigger if exists gmt_eu_parcels_touch on public.gmt_eu_parcels;
create trigger gmt_eu_parcels_touch before update on public.gmt_eu_parcels for each row execute function public.gmt_eu_parcels_touch();
