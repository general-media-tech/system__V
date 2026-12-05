-- (BAL-B4 · BAL-F07 · F11 · seq A1177/A1345) «آخر السنة موازنة عامّة … نبدأ كأنّ النظام بدأ من الصفر»
-- ① gmt_stock_move_kind: فاتورة التصفير (to_branch = rebuild/count) تسوية كمان، مو بس الواردة منها.
-- ② gmt_stock_pending_transfers(): نقل طلع من فرع ولسّا ما وصل (pending/sent/shortage) ⇐ قطع «بالطريق بين الفروع» بالموازنة.
-- ③ إقفال الموازنة gmt_stock_close(snapshot, label, by): لقطة «ختامي» + تجميد نتيجة الفترة (الورقة · العجز بأسبابه · النقل المعلّق)
--    بجدول gmt_stock_closings (إضافة فقط · بصمة md5) ⇐ اللقطة الختاميّة نفسها بداية الفترة الجاية (افتتاحي ٢٠٢٧).
--    هاد إقفال المخزون — إقفال المال (السنة) بـgmt-books.js لحاله.
create or replace function public.gmt_stock_move_kind(p_reason text, p_ref_type text, p_ref_id text)
returns text language sql stable security definer set search_path = public as $$
  select case
    when p_ref_type in ('rebuild','count') then 'settle'
    when p_ref_id is not null and exists (select 1 from branch_stock_transfers t where (t.id::text = p_ref_id or t.transfer_number = p_ref_id)
                                           and (t.from_branch in ('rebuild','count') or t.to_branch in ('rebuild','count'))) then 'settle'
    when p_reason = 'purchase' then 'purchase'
    when p_reason = 'transfer_in' then 'transfer_in'
    when p_reason = 'transfer_out' then 'transfer_out'
    when p_reason in ('sale','store_order','admin_invoice') then 'sales'
    when p_reason = 'return' then 'returns'
    else 'manual' end
$$;

create or replace function public.gmt_stock_pending_transfers()
returns table(id text, transfer_number text, from_branch text, to_branch text, status text, created_at timestamptz, created_by text, items int, qty numeric, value numeric)
language sql stable security definer set search_path = public as $$
  select t.id::text, t.transfer_number, t.from_branch, t.to_branch, t.status, t.created_at, t.created_by,
         count(i.id)::int, coalesce(sum(i.qty), 0), coalesce(sum(i.qty * coalesce(p.cost_price, i.unit_cost, 0)), 0)
  from branch_stock_transfers t
  left join stock_transfer_items i on i.transfer_id = t.id
  left join products p on p.id::text = i.product_id::text
  where t.status in ('pending','sent','shortage') and coalesce(t.from_branch, '') not in ('rebuild','count') and coalesce(t.to_branch, '') not in ('rebuild','count')
  group by t.id order by t.created_at desc
$$;

create table if not exists public.gmt_stock_closings (
  id bigserial primary key,
  closed_at timestamptz not null default now(),
  label text not null,
  from_snapshot bigint not null references public.gmt_stock_snapshots(id),
  to_snapshot bigint not null references public.gmt_stock_snapshots(id),
  closed_by text,
  note text,
  summary jsonb,
  rows jsonb,
  losses jsonb,
  pending jsonb,
  hash text
);
alter table public.gmt_stock_closings enable row level security;
drop policy if exists sc_read on public.gmt_stock_closings;
create policy sc_read on public.gmt_stock_closings for select using (true);
drop trigger if exists trg_sc_append_only on public.gmt_stock_closings;
create trigger trg_sc_append_only before update or delete on public.gmt_stock_closings for each row execute function public.gmt_snapshot_lines_append_only();

create or replace function public.gmt_stock_close(p_snapshot bigint, p_label text, p_by text default null, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_from gmt_stock_snapshots; v_to jsonb; v_to_id bigint; v_at timestamptz; v_rows jsonb; v_loss jsonb; v_pend jsonb; v_sum jsonb; v_hash text; v_id bigint;
begin
  select * into v_from from gmt_stock_snapshots where id = p_snapshot;
  if v_from.id is null then raise exception 'اللقطة % مو موجودة', p_snapshot; end if;
  if v_from.voided_at is not null then raise exception 'اللقطة «%» ملغاة — ما بتنقفل موازنة منها', v_from.label; end if;
  if coalesce(trim(p_label), '') = '' then raise exception 'اسم الإقفال مطلوب'; end if;
  if exists (select 1 from gmt_stock_closings c where c.from_snapshot = p_snapshot) then raise exception 'الفترة من «%» انقفلت قبل — خذ الموازنة من اللقطة الختاميّة', v_from.label; end if;
  v_to := gmt_stock_snapshot(trim(p_label), 'closing', p_by, coalesce(p_note, 'إقفال موازنة من «' || v_from.label || '»'));
  v_to_id := (v_to->>'id')::bigint;
  select taken_at into v_at from gmt_stock_snapshots where id = v_to_id;
  select coalesce(jsonb_agg(to_jsonb(b) order by b.branch_key, b.product_name), '[]') into v_rows from gmt_stock_balance(p_snapshot, v_at, null) b;
  select coalesce(jsonb_agg(to_jsonb(l) order by l.created_at), '[]') into v_loss from gmt_stock_moves_list(p_snapshot, v_at, null, 'loss') l;
  select coalesce(jsonb_agg(to_jsonb(x)), '[]') into v_pend from gmt_stock_pending_transfers() x;
  select jsonb_build_object(
      'from', jsonb_build_object('id', v_from.id, 'label', v_from.label, 'at', v_from.taken_at),
      'to', jsonb_build_object('id', v_to_id, 'at', v_at),
      'opening_value', coalesce(sum((r->>'opening')::numeric * (r->>'cost_price')::numeric), 0),
      'closing_value', coalesce(sum((r->>'expected')::numeric * (r->>'cost_price')::numeric), 0),
      'short_qty', coalesce(-sum((r->>'settle_down')::numeric), 0),
      'short_value', coalesce(-sum((r->>'settle_down')::numeric * (r->>'cost_price')::numeric), 0),
      'over_qty', coalesce(sum((r->>'settle_up')::numeric), 0),
      'over_value', coalesce(sum((r->>'settle_up')::numeric * (r->>'cost_price')::numeric), 0),
      'manual_qty', coalesce(sum((r->>'manual')::numeric), 0),
      'rows', count(*),
      'unclassified', (select count(*) from jsonb_array_elements(v_loss) e where e->>'loss_reason' is null),
      'pending_transfers', jsonb_array_length(v_pend))
    into v_sum from jsonb_array_elements(v_rows) r;
  v_hash := md5(v_rows::text || v_loss::text || v_pend::text);
  insert into gmt_stock_closings(label, from_snapshot, to_snapshot, closed_by, note, summary, rows, losses, pending, hash)
    values (trim(p_label), p_snapshot, v_to_id, p_by, p_note, v_sum, v_rows, v_loss, v_pend, v_hash) returning id into v_id;
  return jsonb_build_object('id', v_id, 'to_snapshot', v_to_id, 'hash', v_hash, 'summary', v_sum);
end $$;

grant execute on function public.gmt_stock_move_kind(text, text, text) to anon, authenticated;
grant execute on function public.gmt_stock_pending_transfers() to anon, authenticated;
grant execute on function public.gmt_stock_close(bigint, text, text, text) to anon, authenticated;

-- رسالة «إضافة فقط» عامّة (صارت تحمي اللقطات وأسباب العجز والإقفالات)
create or replace function public.gmt_snapshot_lines_append_only() returns trigger language plpgsql as $$
begin raise exception 'سجلّ «%» إضافة فقط — ما بينعدّل ولا بينحذف (الغلط ⇐ سطر جديد أو إلغاء بسبب).', TG_TABLE_NAME; end $$;

-- لقطة دخلت بإقفال (بدايته أو نهايته) ما بتنلغى — الإقفال محفوظ عليها
create or replace function public.gmt_stock_snapshot_void(p_id bigint, p_reason text, p_by text default null)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if coalesce(trim(p_reason), '') = '' then raise exception 'سبب الإلغاء مطلوب'; end if;
  if exists (select 1 from gmt_stock_closings c where c.from_snapshot = p_id or c.to_snapshot = p_id) then
    raise exception 'هاللقطة جزء من إقفال موازنة — ما بتنلغى'; end if;
  update gmt_stock_snapshots set voided_at = now(), voided_by = p_by, void_reason = trim(p_reason) where id = p_id and voided_at is null;
  return found;
end $$;
