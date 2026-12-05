-- (BAL-B1 · BAL-F01/F02 · seq A1177 «بس نجرد كل المخزون … فواتير التسوية هي الإدخالات الحالية … آخر السنة موازنة عامة … العجز والنقص والربح»)
-- ① لقطة المخزون: gmt_stock_snapshots (الرأس) + gmt_stock_snapshot_lines (كلّ منتج × فرع بكمّيته وكلفته) — إضافة فقط، ما بتنعدّل ولا بتنحذف
--    (الغلط ⇐ «إلغاء بسبب» بالرأس). بصمة md5 للأسطر ⇐ أيّ عبث بيبان.
-- ② gmt_stock_snapshot(label, kind, by, note) ⇐ لقطة الآن (افتتاحي/ختامي/يدوي/شهري).
-- ③ gmt_stock_balance(snapshot, to, branch) ⇐ لكلّ منتج × فرع: الافتتاحي + شراء + نقل وارد − نقل صادر − مبيعات + مرتجعات ± تسويات الجرد ± تعديلات
--    = المتوقَّع · والحالي · والفرق (الحالي − المتوقَّع ≠ 0 ⇐ تغيّر كمّية بلا سطر بالسجلّ = خلل لازم ينفحص).
create table if not exists public.gmt_stock_snapshots (
  id bigserial primary key,
  taken_at timestamptz not null default now(),
  label text not null,
  kind text not null default 'manual' check (kind in ('opening','closing','manual','monthly')),
  taken_by text,
  note text,
  totals jsonb,
  hash text,
  voided_at timestamptz,
  voided_by text,
  void_reason text
);
create table if not exists public.gmt_stock_snapshot_lines (
  snapshot_id bigint not null references public.gmt_stock_snapshots(id),
  branch_key text not null,
  product_id text not null,
  product_name text,
  barcode text,
  qty numeric not null,
  cost_price numeric,
  primary key (snapshot_id, branch_key, product_id)
);
alter table public.gmt_stock_snapshots enable row level security;
alter table public.gmt_stock_snapshot_lines enable row level security;
drop policy if exists ss_read on public.gmt_stock_snapshots;
create policy ss_read on public.gmt_stock_snapshots for select using (true);
drop policy if exists ssl_read on public.gmt_stock_snapshot_lines;
create policy ssl_read on public.gmt_stock_snapshot_lines for select using (true);

create or replace function public.gmt_snapshot_lines_append_only() returns trigger language plpgsql as $$
begin raise exception 'أسطر لقطة المخزون إضافة فقط — ما بتنعدّل ولا بتنحذف (اعمل لقطة جديدة أو ألغِ اللقطة بسبب).'; end $$;
drop trigger if exists trg_ssl_append_only on public.gmt_stock_snapshot_lines;
create trigger trg_ssl_append_only before update or delete on public.gmt_stock_snapshot_lines for each row execute function public.gmt_snapshot_lines_append_only();

create or replace function public.gmt_stock_snapshot(p_label text, p_kind text default 'manual', p_by text default null, p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_id bigint; k text; v_tot jsonb := '{}'::jsonb; n int; q numeric; val numeric; v_hash text;
begin
  if coalesce(trim(p_label), '') = '' then raise exception 'اسم اللقطة مطلوب'; end if;
  insert into gmt_stock_snapshots(label, kind, taken_by, note) values (trim(p_label), coalesce(nullif(p_kind, ''), 'manual'), p_by, p_note) returning id into v_id;
  for k in select key_name from inv_columns where col_type = 'number' and key_name ~ '^[a-z_][a-z0-9_]*$' order by key_name loop
    execute format('insert into gmt_stock_snapshot_lines(snapshot_id, branch_key, product_id, product_name, barcode, qty, cost_price)
                    select $1, %L, id::text, name, barcode, %I, cost_price from products where coalesce(%I, 0) <> 0', k, k, k) using v_id;
    select count(*), coalesce(sum(l.qty), 0), coalesce(sum(l.qty * coalesce(l.cost_price, 0)), 0) into n, q, val
      from gmt_stock_snapshot_lines l where l.snapshot_id = v_id and l.branch_key = k;
    if n > 0 then v_tot := v_tot || jsonb_build_object(k, jsonb_build_object('items', n, 'qty', q, 'value', round(val, 2))); end if;
  end loop;
  select md5(coalesce(string_agg(l.branch_key || '|' || l.product_id || '|' || l.qty, ',' order by l.branch_key, l.product_id), '')) into v_hash
    from gmt_stock_snapshot_lines l where l.snapshot_id = v_id;
  update gmt_stock_snapshots set totals = v_tot, hash = v_hash where id = v_id;
  return jsonb_build_object('id', v_id, 'totals', v_tot, 'hash', v_hash);
end $$;

create or replace function public.gmt_stock_snapshot_void(p_id bigint, p_reason text, p_by text default null)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if coalesce(trim(p_reason), '') = '' then raise exception 'سبب الإلغاء مطلوب'; end if;
  update gmt_stock_snapshots set voided_at = now(), voided_by = p_by, void_reason = trim(p_reason) where id = p_id and voided_at is null;
  return found;
end $$;

create or replace function public.gmt_stock_balance(p_snapshot bigint, p_to timestamptz default null, p_branch text default null)
returns table(branch_key text, product_id text, product_name text, opening numeric, purchase numeric, transfer_in numeric, transfer_out numeric,
              sales numeric, returns numeric, settle_up numeric, settle_down numeric, manual numeric, expected numeric, current_qty numeric, gap numeric, cost_price numeric)
language plpgsql stable security definer set search_path = public as $$
declare v_at timestamptz;
begin
  select s.taken_at into v_at from gmt_stock_snapshots s where s.id = p_snapshot;
  if v_at is null then raise exception 'اللقطة % مو موجودة', p_snapshot; end if;
  return query
  with op as (select l.branch_key, l.product_id, l.qty from gmt_stock_snapshot_lines l where l.snapshot_id = p_snapshot and (p_branch is null or l.branch_key = p_branch)),
  mv as (
    select m.branch_key, m.item_id as product_id,
      coalesce(sum(m.delta) filter (where m.reason = 'purchase'), 0) pur,
      coalesce(sum(m.delta) filter (where m.reason = 'transfer_in'), 0) tin,
      coalesce(sum(m.delta) filter (where m.reason = 'transfer_out'), 0) tout,
      coalesce(sum(m.delta) filter (where m.reason in ('sale','store_order','admin_invoice')), 0) sal,
      coalesce(sum(m.delta) filter (where m.reason = 'return'), 0) ret,
      coalesce(sum(m.delta) filter (where m.ref_type in ('rebuild','count') and m.delta > 0), 0) sup,
      coalesce(sum(m.delta) filter (where m.ref_type in ('rebuild','count') and m.delta < 0), 0) sdn,
      coalesce(sum(m.delta) filter (where m.reason in ('adjust_up','adjust_down','correction','damage') and coalesce(m.ref_type, '') not in ('rebuild','count')), 0) man,
      coalesce(sum(m.delta), 0) tot
    from stock_moves m
    where m.created_at > v_at and m.created_at <= coalesce(p_to, now()) and (p_branch is null or m.branch_key = p_branch)
    group by m.branch_key, m.item_id),
  ks as (select op.branch_key, op.product_id from op union select mv.branch_key, mv.product_id from mv)
  select ks.branch_key, ks.product_id, coalesce(p.name, sl.product_name, '(منتج محذوف)'),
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

grant execute on function public.gmt_stock_snapshot(text, text, text, text) to anon, authenticated;
grant execute on function public.gmt_stock_snapshot_void(bigint, text, text) to anon, authenticated;
grant execute on function public.gmt_stock_balance(bigint, timestamptz, text) to anon, authenticated;
