-- (PUR-F24 · المالك seq B1485/B1488/B1492) متوسّط سعر الصرف لكلّ فاتورة تجميع + كلّ قطعة بتنضاف لفاتورتها لحالها
-- «بكل فاتوره بحدد متوسط سعر الصرف · هو على اساسها بيحدد سعر مشترياته» · «سعر الصرف هذا ينطبق فقط على هذه الشحنه»
-- ① import_log.eur_rate — سعر فاتورة التجميع (فاضي ⇒ 1.10 لحدّ ما ينحدّد)
-- ② gmt_eu_set_rate(فاتورة, سعر) — بيعيد تسعير كلّ سطر يورو بالفاتورة (الدولار = اليورو × السعر) · قبل الاستلام بس · سبب بالسجلّ
-- ③ مشغّل gmt_eu_parcels ⇒ سطر الفاتورة (eur.from_parcel) بينضاف/بيتحدّث/بينشال لحاله — مصدر وحيد للسعر = القطعة
alter table public.import_log add column if not exists eur_rate numeric;

create or replace function public.gmt_eu_reprice(p_inv bigint) returns void language plpgsql security definer set search_path to 'public' as $$
declare inv public.import_log; r numeric; nt numeric; old_t numeric;
begin
  select * into inv from public.import_log where id = p_inv;
  if inv.id is null then return; end if;
  r := coalesce(inv.eur_rate, 1.10); old_t := coalesce(inv.total_amount, 0);
  update public.import_log set items_snapshot = (
      select coalesce(jsonb_agg(case when e->'eur' ? 'total' then
        e || jsonb_build_object('eur', (e->'eur') || jsonb_build_object('rate', r),
          'unit_price', round(round((e->'eur'->>'total')::numeric * r, 2) / coalesce(nullif((e->>'qty')::numeric, 0), 1), 4),
          'orig_unit_price', round(round((e->'eur'->>'total')::numeric * r, 2) / coalesce(nullif((e->>'qty')::numeric, 0), 1), 4))
        else e end order by o), '[]') from jsonb_array_elements(items_snapshot) with ordinality t(e, o))
  where id = p_inv;
  select round(sum(coalesce((e->>'unit_price')::numeric, 0) * coalesce((e->>'qty')::numeric, 1)), 2) into nt from public.import_log l, jsonb_array_elements(l.items_snapshot) e where l.id = p_inv;
  update public.import_log set total_amount = coalesce(nt, 0),
    cash_payment = case when cash_payment is not null and abs(cash_payment - old_t) < 0.011 then coalesce(nt, 0) else cash_payment end,
    items_count = jsonb_array_length(items_snapshot),
    total_qty = (select coalesce(sum(coalesce((e->>'qty')::numeric, 1)), 0) from jsonb_array_elements(items_snapshot) e)
  where id = p_inv;
end $$;
revoke all on function public.gmt_eu_reprice(bigint) from public, anon, authenticated;

create or replace function public.gmt_eu_set_rate(p_inv bigint, p_rate numeric, p_actor text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare inv public.import_log;
begin
  select * into inv from public.import_log where id = p_inv for update;
  if inv.id is null or inv.inv_type is distinct from 'germany' then return jsonb_build_object('ok', false, 'error', 'مو فاتورة تجميع أوروبية'); end if;
  if inv.status is distinct from 'transit' then return jsonb_build_object('ok', false, 'error', 'الفاتورة انستلمت — سعرها ثابت'); end if;
  if p_rate is null or p_rate < 0.5 or p_rate > 2 then return jsonb_build_object('ok', false, 'error', 'سعر الصرف لازم يكون بين 0.5 و2 (مثلاً 1.10)'); end if;
  perform set_config('gmt.reason', 'متوسّط سعر صرف الفاتورة ' || coalesce(inv.inv_number, '') || ': ' || coalesce(inv.eur_rate::text, '—') || ' ⇐ ' || p_rate || ' (seq B1492)', true);
  perform set_config('gmt.actor', coalesce(nullif(p_actor, ''), 'شحناتي بأوروبا'), true);
  update public.import_log set eur_rate = p_rate where id = p_inv;
  perform public.gmt_eu_reprice(p_inv);
  select * into inv from public.import_log where id = p_inv;
  return jsonb_build_object('ok', true, 'inv', inv.inv_number, 'rate', p_rate, 'total', inv.total_amount);
end $$;
revoke all on function public.gmt_eu_set_rate(bigint, numeric, text) from public;
grant execute on function public.gmt_eu_set_rate(bigint, numeric, text) to anon, authenticated;

create or replace function public.gmt_eu_parcel_sync() returns trigger language plpgsql security definer set search_path to 'public' as $$
declare inv public.import_log; li int; nl jsonb; pid text; old_inv bigint;
begin
  if NEW.split_applied_at is not null then return NEW; end if;   -- بعد التفكيك السطور للقطع (gmt_eu_apply_split)
  old_inv := case when TG_OP = 'UPDATE' then OLD.invoice_id else null end;
  perform set_config('gmt.reason', 'مزامنة «' || NEW.title || '» من شحناتي بأوروبا (seq B1492)', true);
  perform set_config('gmt.actor', coalesce(nullif(current_setting('gmt.actor', true), ''), 'شحناتي بأوروبا'), true);
  -- انتقلت لفاتورة تانية ⇒ تنشال من القديمة (إذا لسّا ما انستلمت)
  if old_inv is not null and old_inv is distinct from NEW.invoice_id then
    update public.import_log set items_snapshot = (select coalesce(jsonb_agg(e order by o), '[]') from jsonb_array_elements(items_snapshot) with ordinality t(e, o) where coalesce(e->'eur'->>'from_parcel', '') <> NEW.id::text)
      where id = old_inv and status = 'transit';
    perform public.gmt_eu_reprice(old_inv);
  end if;
  if NEW.invoice_id is null then return NEW; end if;
  select * into inv from public.import_log where id = NEW.invoice_id;
  if inv.id is null or inv.inv_type is distinct from 'germany' or inv.status is distinct from 'transit' then return NEW; end if;
  select o - 1 into li from jsonb_array_elements(inv.items_snapshot) with ordinality t(e, o) where e->'eur'->>'from_parcel' = NEW.id::text limit 1;
  if NEW.status = 'cancelled' then
    if li is not null then
      update public.import_log set items_snapshot = (select coalesce(jsonb_agg(e order by o), '[]') from jsonb_array_elements(items_snapshot) with ordinality t(e, o) where o - 1 <> li) where id = inv.id;
      perform public.gmt_eu_reprice(inv.id);
    end if;
    return NEW;
  end if;
  if li is not null then
    nl := (inv.items_snapshot->li) || jsonb_build_object('tracking', coalesce(NEW.tracking, ''), 'carrier', NEW.carrier,
      'eur', coalesce(inv.items_snapshot->li->'eur', '{}') || jsonb_build_object('price', NEW.eur_price, 'protection', NEW.eur_protection, 'eu_shipping', NEW.eur_shipping, 'discount', -NEW.eur_discount, 'total', NEW.eur_total, 'from_parcel', NEW.id));
    update public.import_log set items_snapshot = jsonb_set(items_snapshot, array[li::text], nl) where id = inv.id;
  else
    pid := nullif(NEW.items->0->>'product_id', '');
    nl := jsonb_build_object('id', pid, 'name', NEW.title, 'qty', 1, 'unit_price', 0, 'orig_unit_price', 0, 'is_new', false, 'unlinked', pid is null,
      'tracking', coalesce(NEW.tracking, ''), 'carrier', NEW.carrier, 'seller', NEW.seller,
      'notes', 'من «شحناتي بأوروبا» · ' || NEW.eur_total || '€' || coalesce(' · ' || nullif(NEW.note, ''), ''),
      'eur', jsonb_build_object('price', NEW.eur_price, 'protection', NEW.eur_protection, 'eu_shipping', NEW.eur_shipping, 'discount', -NEW.eur_discount, 'total', NEW.eur_total, 'from_parcel', NEW.id));
    update public.import_log set items_snapshot = coalesce(items_snapshot, '[]') || jsonb_build_array(nl) where id = inv.id;
  end if;
  perform public.gmt_eu_reprice(inv.id);
  return NEW;
end $$;

drop trigger if exists gmt_eu_parcel_sync on public.gmt_eu_parcels;
create trigger gmt_eu_parcel_sync after insert or update of title, tracking, carrier, invoice_id, status, eur_price, eur_protection, eur_shipping, eur_discount on public.gmt_eu_parcels
  for each row execute function public.gmt_eu_parcel_sync();

-- apply_split: سطر الكومبو بيتلاقى بـfrom_parcel أوّلاً ثمّ بمنتج القطعة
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
  for k in 0 .. coalesce(jsonb_array_length(inv.items_snapshot), 0) - 1 loop   -- (B1492) سطر القطعة نفسها أوّلاً (from_parcel) ثمّ بمنتجها
    if inv.items_snapshot->k->'eur'->>'from_parcel' = pr.id::text then li := k; exit; end if;
  end loop;
  if li < 0 then for k in 0 .. coalesce(jsonb_array_length(inv.items_snapshot), 0) - 1 loop
    if lid <> '' and inv.items_snapshot->k->>'id' = lid then li := k; exit; end if;
  end loop; end if;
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


-- ربط السطور الموجودة بقطعها (EU-2026-0010: 700D · الفلاش · الفليب) + سعر الفاتورة 1.10 (B1485/B1488)
do $$ declare p record; begin
  perform set_config('gmt.reason', 'ربط سطور EU-2026-0010 بشحناتي بأوروبا + سعر الفاتورة 1.10 (seq B1485/B1492)', true);
  perform set_config('gmt.actor', 'Claude (B)', true);
  update public.import_log set eur_rate = 1.10 where id = 114 and eur_rate is null;
  for p in select id, items->0->>'product_id' pid from public.gmt_eu_parcels where invoice_id = 114 and coalesce(items->0->>'product_id', '') <> '' loop
    update public.import_log set items_snapshot = (select jsonb_agg(case when e->>'id' = p.pid and not (e->'eur' ? 'from_parcel') then e || jsonb_build_object('eur', (e->'eur') || jsonb_build_object('from_parcel', p.id)) else e end order by o) from jsonb_array_elements(items_snapshot) with ordinality t(e, o)) where id = 114;
  end loop;
end $$;
