-- (PUR-F24 م٣/م٤ · المالك seq B1464 · B1489) تفكيك الكومبو لقطع + صور الوصول
-- «اشتري نفره كومبو ولكن انا احولها لكل قطعه … فتتوزع التكلفه فهي لازم تكون ذكيه وتدرب … لما بتوصل بصورها وبصور كل القطعه اللي معها»
-- parts: [{ name, product_id, barcode, qty, sale, pct, eur, usd }] — التكلفة بتتوزّع حسب سعر مبيع كلّ قطعة × كمّيتها (قابل للتعديل)
-- القالب (التدريب): gmt_combo_templates — آخر تفكيك لنفس الكومبو (المنتج أو الاسم) بينقترح بالمرّة الجاية
-- التطبيق على فاتورة التجميع: gmt_eu_apply_split — بيبدّل سطر الكومبو بسطور القطع (نفس المجموع بالسنت) · وبيتراجع بـgmt_eu_undo_split
alter table public.gmt_eu_parcels add column if not exists parts jsonb not null default '[]';
alter table public.gmt_eu_parcels add column if not exists split_line jsonb;
alter table public.gmt_eu_parcels add column if not exists split_applied_at timestamptz;

create table if not exists public.gmt_combo_templates (
  key text primary key, title text, parts jsonb not null default '[]', uses int not null default 1,
  updated_by text, updated_at timestamptz not null default now());
alter table public.gmt_combo_templates enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where tablename = 'gmt_combo_templates' and policyname = 'ct_sel') then create policy ct_sel on public.gmt_combo_templates for select using (true); end if;
  if not exists (select 1 from pg_policies where tablename = 'gmt_combo_templates' and policyname = 'ct_ins') then create policy ct_ins on public.gmt_combo_templates for insert with check (true); end if;
  if not exists (select 1 from pg_policies where tablename = 'gmt_combo_templates' and policyname = 'ct_upd') then create policy ct_upd on public.gmt_combo_templates for update using (true) with check (true); end if;
end $$;

create or replace function public.gmt_eu_apply_split(p_id uuid, p_actor text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare
  pr public.gmt_eu_parcels; inv public.import_log; line jsonb; li int := -1; k int; lid text;
  usd_t numeric; eur_t numeric; rate numeric; n int; acc_u numeric := 0; acc_e numeric := 0; x jsonb; i int := 0;
  nl jsonb := '[]'; out jsonb := '[]'; pu numeric; pe numeric; pct_sum numeric;
begin
  select * into pr from public.gmt_eu_parcels where id = p_id for update;
  if pr.id is null then return jsonb_build_object('ok', false, 'error', 'القطعة مو موجودة'); end if;
  if pr.split_applied_at is not null then return jsonb_build_object('ok', false, 'error', 'التفكيك مطبّق على الفاتورة من قبل'); end if;
  n := jsonb_array_length(pr.parts);
  if n < 2 then return jsonb_build_object('ok', false, 'error', 'لازم قطعتين عالأقلّ'); end if;
  if exists (select 1 from jsonb_array_elements(pr.parts) e where coalesce(e->>'product_id', '') = '') then return jsonb_build_object('ok', false, 'error', 'كلّ قطعة لازم تكون مربوطة بمنتج'); end if;
  select sum(coalesce((e->>'pct')::numeric, 0)) into pct_sum from jsonb_array_elements(pr.parts) e;
  if abs(pct_sum - 100) > 0.05 then return jsonb_build_object('ok', false, 'error', 'مجموع النسب لازم يكون ١٠٠٪ (هلّق ' || round(pct_sum, 2) || '٪)'); end if;
  if pr.invoice_id is null then return jsonb_build_object('ok', false, 'error', 'القطعة مو مربوطة بفاتورة تجميع'); end if;
  select * into inv from public.import_log where id = pr.invoice_id for update;
  if inv.status is distinct from 'transit' then return jsonb_build_object('ok', false, 'error', 'الفاتورة انستلمت — التفكيك بيصير قبل الاستلام بس'); end if;
  lid := coalesce(pr.items->0->>'product_id', '');
  for k in 0 .. coalesce(jsonb_array_length(inv.items_snapshot), 0) - 1 loop
    if lid <> '' and inv.items_snapshot->k->>'id' = lid then li := k; exit; end if;
  end loop;
  if li < 0 then return jsonb_build_object('ok', false, 'error', 'ما لقيت سطر الكومبو بالفاتورة ' || coalesce(inv.inv_number, '')); end if;
  line := inv.items_snapshot->li;
  if coalesce((line->>'qty')::numeric, 1) <> 1 then return jsonb_build_object('ok', false, 'error', 'سطر الكومبو كمّيته أكتر من ١ — فكّكه يدوي'); end if;
  usd_t := round(coalesce((line->>'unit_price')::numeric, 0), 2);
  eur_t := coalesce((line->'eur'->>'total')::numeric, pr.eur_total);
  rate := coalesce((line->'eur'->>'rate')::numeric, case when eur_t > 0 then round(usd_t / eur_t, 4) else null end);
  for x in select e from jsonb_array_elements(pr.parts) e loop
    i := i + 1;
    if i < n then pu := round(usd_t * (x->>'pct')::numeric / 100, 2); pe := round(eur_t * (x->>'pct')::numeric / 100, 2);
    else pu := usd_t - acc_u; pe := round(eur_t - acc_e, 2); end if;
    acc_u := acc_u + pu; acc_e := acc_e + pe;
    nl := nl || jsonb_build_array(jsonb_build_object('id', x->>'product_id', 'name', coalesce(nullif(x->>'pname', ''), x->>'name'), 'barcode', coalesce(x->>'barcode', ''),
      'qty', coalesce((x->>'qty')::numeric, 1), 'unit_price', round(pu / coalesce(nullif((x->>'qty')::numeric, 0), 1), 4), 'orig_unit_price', round(pu / coalesce(nullif((x->>'qty')::numeric, 0), 1), 4),
      'sale_price', coalesce((x->>'sale')::numeric, 0), 'is_new', false, 'unlinked', false,
      'eur', jsonb_build_object('rate', rate, 'total', pe, 'from_parcel', pr.id, 'from_combo', pr.title, 'pct', (x->>'pct')::numeric),
      'notes', 'من تفكيك «' || pr.title || '» — ' || (x->>'pct') || '٪ من الكلفة'));
    out := out || jsonb_build_array(x || jsonb_build_object('usd', pu, 'eur', pe));
  end loop;
  perform set_config('gmt.reason', 'تفكيك كومبو «' || pr.title || '» لـ' || n || ' قطع (PUR-F24 · seq B1464)', true);
  perform set_config('gmt.actor', coalesce(nullif(p_actor, ''), 'شحناتي بأوروبا'), true);
  update public.import_log set
    items_snapshot = (select coalesce(jsonb_agg(e order by o), '[]') from jsonb_array_elements(items_snapshot) with ordinality t(e, o) where o - 1 < li)
                  || nl
                  || (select coalesce(jsonb_agg(e order by o), '[]') from jsonb_array_elements(items_snapshot) with ordinality t(e, o) where o - 1 > li),
    items_count = coalesce(items_count, 0) + n - 1,
    total_qty = coalesce(total_qty, 0) - 1 + (select sum(coalesce((e->>'qty')::numeric, 1)) from jsonb_array_elements(pr.parts) e)
  where id = inv.id;
  update public.gmt_eu_parcels set parts = out, split_line = line, split_applied_at = now() where id = pr.id;
  return jsonb_build_object('ok', true, 'inv', inv.inv_number, 'n', n, 'usd', usd_t);
end $$;

create or replace function public.gmt_eu_undo_split(p_id uuid, p_actor text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare pr public.gmt_eu_parcels; inv public.import_log; first_i int; nrm int;
begin
  select * into pr from public.gmt_eu_parcels where id = p_id for update;
  if pr.id is null or pr.split_applied_at is null or pr.split_line is null then return jsonb_build_object('ok', false, 'error', 'ما في تفكيك مطبّق'); end if;
  select * into inv from public.import_log where id = pr.invoice_id for update;
  if inv.status is distinct from 'transit' then return jsonb_build_object('ok', false, 'error', 'الفاتورة انستلمت — ما بيصير تراجع'); end if;
  select min(o) - 1, count(*) into first_i, nrm from jsonb_array_elements(inv.items_snapshot) with ordinality t(e, o) where e->'eur'->>'from_parcel' = pr.id::text;
  if coalesce(nrm, 0) = 0 then return jsonb_build_object('ok', false, 'error', 'سطور القطع مو موجودة بالفاتورة'); end if;
  perform set_config('gmt.reason', 'تراجع عن تفكيك كومبو «' || pr.title || '»', true);
  perform set_config('gmt.actor', coalesce(nullif(p_actor, ''), 'شحناتي بأوروبا'), true);
  update public.import_log set
    items_snapshot = (select coalesce(jsonb_agg(e order by o), '[]') from jsonb_array_elements(items_snapshot) with ordinality t(e, o) where o - 1 < first_i and coalesce(e->'eur'->>'from_parcel', '') <> pr.id::text)
                  || jsonb_build_array(pr.split_line)
                  || (select coalesce(jsonb_agg(e order by o), '[]') from jsonb_array_elements(items_snapshot) with ordinality t(e, o) where o - 1 > first_i and coalesce(e->'eur'->>'from_parcel', '') <> pr.id::text),
    items_count = coalesce(items_count, 0) - nrm + 1,
    total_qty = coalesce(total_qty, 0) + 1 - (select sum(coalesce((e->>'qty')::numeric, 1)) from jsonb_array_elements(items_snapshot) e where e->'eur'->>'from_parcel' = pr.id::text)
  where id = inv.id;
  update public.gmt_eu_parcels set split_applied_at = null where id = pr.id;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.gmt_eu_apply_split(uuid, text) from public;
revoke all on function public.gmt_eu_undo_split(uuid, text) from public;
grant execute on function public.gmt_eu_apply_split(uuid, text) to anon, authenticated;
grant execute on function public.gmt_eu_undo_split(uuid, text) to anon, authenticated;
