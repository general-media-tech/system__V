-- (BAL-B2 · BAL-F03/F04 · D01 · ADJ-D01 · seq A1177/A1344)
-- ① التسوية تنعرف من مصدرها: فاتورة تسوية (branch_stock_transfers.from_branch = rebuild/count) لمّا تنستلم بنقطة البيع
--    بتنسجّل «transfer_in» ⇐ كانت تنحسب «نقل وارد» بالموازنة. الحلّ بمكان واحد (gmt_stock_move_kind) يقرأه الكلّ.
-- ② سبب الفقد: gmt_stock_loss_reasons (إضافة فقط · آخر تصنيف للحركة هو المعتمد · الغلط ⇐ تصنيف جديد).
-- ③ gmt_stock_moves_list(snapshot, to, branch, kind): حركات العجز (loss) أو «بلا مستند» (unsourced) مع السبب والكلفة والقسم.
-- ④ gmt_stock_balance + القسم (category) للتقارير.
create or replace function public.gmt_stock_move_kind(p_reason text, p_ref_type text, p_ref_id text)
returns text language sql stable security definer set search_path = public as $$
  select case
    when p_ref_type in ('rebuild','count') then 'settle'
    when p_ref_id is not null and exists (select 1 from branch_stock_transfers t where (t.id::text = p_ref_id or t.transfer_number = p_ref_id) and t.from_branch in ('rebuild','count')) then 'settle'
    when p_reason = 'purchase' then 'purchase'
    when p_reason = 'transfer_in' then 'transfer_in'
    when p_reason = 'transfer_out' then 'transfer_out'
    when p_reason in ('sale','store_order','admin_invoice') then 'sales'
    when p_reason = 'return' then 'returns'
    else 'manual' end
$$;

create table if not exists public.gmt_stock_loss_reasons (
  id bigserial primary key,
  move_id bigint not null,
  reason text not null check (reason in ('damaged','ship_break','transfer_loss','personal','gift','entry_error','unknown')),
  note text,
  by_name text,
  at timestamptz not null default now()
);
create index if not exists gmt_slr_move on public.gmt_stock_loss_reasons(move_id, id desc);
alter table public.gmt_stock_loss_reasons enable row level security;
drop policy if exists slr_read on public.gmt_stock_loss_reasons;
create policy slr_read on public.gmt_stock_loss_reasons for select using (true);
drop trigger if exists trg_slr_append_only on public.gmt_stock_loss_reasons;
create trigger trg_slr_append_only before update or delete on public.gmt_stock_loss_reasons for each row execute function public.gmt_snapshot_lines_append_only();

create or replace function public.gmt_stock_loss_classify(p_ids bigint[], p_reason text, p_note text default null, p_by text default null)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if coalesce(array_length(p_ids, 1), 0) = 0 then raise exception 'ما في حركات محدّدة'; end if;
  insert into gmt_stock_loss_reasons(move_id, reason, note, by_name)
    select m.id, p_reason, nullif(trim(p_note), ''), p_by from stock_moves m where m.id = any(p_ids) and m.delta < 0;
  get diagnostics n = row_count; return n;
end $$;

create or replace function public.gmt_stock_moves_list(p_snapshot bigint, p_to timestamptz default null, p_branch text default null, p_kind text default 'loss')
returns table(id bigint, created_at timestamptz, branch_key text, item_id text, item_name text, delta numeric, kind text, reason text, ref_type text, ref_label text,
              user_name text, page text, cost_price numeric, category text, loss_reason text, loss_note text, loss_by text)
language plpgsql stable security definer set search_path = public as $$
declare v_at timestamptz;
begin
  select s.taken_at into v_at from gmt_stock_snapshots s where s.id = p_snapshot;
  if v_at is null then raise exception 'اللقطة % مو موجودة', p_snapshot; end if;
  return query
  select m.id, m.created_at, m.branch_key, m.item_id, coalesce(p.name, m.item_name), m.delta, k.kind, m.reason, m.ref_type,
         coalesce(t.transfer_number, m.ref_id), coalesce(m.user_name, m.actor), coalesce(m.detail->>'page', m.note),
         coalesce(p.cost_price, 0), coalesce(nullif(p.group_name, ''), nullif(p.category, ''), 'بلا قسم'),
         lr.reason, lr.note, lr.by_name
  from stock_moves m
  cross join lateral (select public.gmt_stock_move_kind(m.reason, m.ref_type, m.ref_id) kind) k
  left join products p on p.id::text = m.item_id
  left join branch_stock_transfers t on m.ref_id is not null and (t.id::text = m.ref_id or t.transfer_number = m.ref_id)
  left join lateral (select r.reason, r.note, r.by_name from gmt_stock_loss_reasons r where r.move_id = m.id order by r.id desc limit 1) lr on true
  where m.created_at > v_at and m.created_at <= coalesce(p_to, now()) and (p_branch is null or m.branch_key = p_branch)
    and case when p_kind = 'loss' then m.delta < 0 and k.kind in ('settle','manual')
             when p_kind = 'unsourced' then k.kind = 'manual'
             else true end
  order by m.created_at desc, m.id desc
  limit 3000;
end $$;

drop function if exists public.gmt_stock_balance(bigint, timestamptz, text);
create function public.gmt_stock_balance(p_snapshot bigint, p_to timestamptz default null, p_branch text default null)
returns table(branch_key text, product_id text, product_name text, category text, opening numeric, purchase numeric, transfer_in numeric, transfer_out numeric,
              sales numeric, returns numeric, settle_up numeric, settle_down numeric, manual numeric, expected numeric, current_qty numeric, gap numeric, cost_price numeric)
language plpgsql stable security definer set search_path = public as $$
declare v_at timestamptz;
begin
  select s.taken_at into v_at from gmt_stock_snapshots s where s.id = p_snapshot;
  if v_at is null then raise exception 'اللقطة % مو موجودة', p_snapshot; end if;
  return query
  with op as (select l.branch_key, l.product_id, l.qty from gmt_stock_snapshot_lines l where l.snapshot_id = p_snapshot and (p_branch is null or l.branch_key = p_branch)),
  mk as (select m.branch_key, m.item_id, m.delta, public.gmt_stock_move_kind(m.reason, m.ref_type, m.ref_id) kind from stock_moves m
         where m.created_at > v_at and m.created_at <= coalesce(p_to, now()) and (p_branch is null or m.branch_key = p_branch)),
  mv as (
    select mk.branch_key, mk.item_id as product_id,
      coalesce(sum(mk.delta) filter (where mk.kind = 'purchase'), 0) pur,
      coalesce(sum(mk.delta) filter (where mk.kind = 'transfer_in'), 0) tin,
      coalesce(sum(mk.delta) filter (where mk.kind = 'transfer_out'), 0) tout,
      coalesce(sum(mk.delta) filter (where mk.kind = 'sales'), 0) sal,
      coalesce(sum(mk.delta) filter (where mk.kind = 'returns'), 0) ret,
      coalesce(sum(mk.delta) filter (where mk.kind = 'settle' and mk.delta > 0), 0) sup,
      coalesce(sum(mk.delta) filter (where mk.kind = 'settle' and mk.delta < 0), 0) sdn,
      coalesce(sum(mk.delta) filter (where mk.kind = 'manual'), 0) man,
      coalesce(sum(mk.delta), 0) tot
    from mk group by mk.branch_key, mk.item_id),
  ks as (select op.branch_key, op.product_id from op union select mv.branch_key, mv.product_id from mv)
  select ks.branch_key, ks.product_id, coalesce(p.name, sl.product_name, '(منتج محذوف)'),
         coalesce(nullif(p.group_name, ''), nullif(p.category, ''), 'بلا قسم'),
         coalesce(op.qty, 0), coalesce(mv.pur, 0), coalesce(mv.tin, 0), coalesce(mv.tout, 0), coalesce(mv.sal, 0), coalesce(mv.ret, 0),
         coalesce(mv.sup, 0), coalesce(mv.sdn, 0), coalesce(mv.man, 0),
         coalesce(op.qty, 0) + coalesce(mv.tot, 0),
         case when p_to is null then coalesce((to_jsonb(p) ->> ks.branch_key)::numeric, 0) end,
         case when p_to is null then coalesce((to_jsonb(p) ->> ks.branch_key)::numeric, 0) - (coalesce(op.qty, 0) + coalesce(mv.tot, 0)) end,
         coalesce(p.cost_price, sl.cost_price, 0)
  from ks
  left join op on op.branch_key = ks.branch_key and op.product_id = ks.product_id
  left join mv on mv.branch_key = ks.branch_key and mv.product_id = ks.product_id
  left join products p on p.id::text = ks.product_id
  left join gmt_stock_snapshot_lines sl on sl.snapshot_id = p_snapshot and sl.branch_key = ks.branch_key and sl.product_id = ks.product_id;
end $$;

grant execute on function public.gmt_stock_move_kind(text, text, text) to anon, authenticated;
grant execute on function public.gmt_stock_loss_classify(bigint[], text, text, text) to anon, authenticated;
grant execute on function public.gmt_stock_moves_list(bigint, timestamptz, text, text) to anon, authenticated;
grant execute on function public.gmt_stock_balance(bigint, timestamptz, text) to anon, authenticated;
