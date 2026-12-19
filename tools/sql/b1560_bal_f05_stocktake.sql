-- (BAL-F05 · المالك 19 ك1: «تاريخ البدء 1/1/2027 · الخسارة بند منفصل») — قيود الجرد stocktake من إقفال الموازنة
-- إضافة فقط: جدول جديد (append-only) + دالّة ترحيل. ما بيلمس gmt_expenses ولا الصندوق ولا الربح النقدي — الخسارة/الزيادة غير نقدية ⇒ بند منفصل بتقرير الموازنة.
-- كلّ إقفال (gmt_stock_closings) ⇒ لكلّ فرع قيدان على الأكثر: shortage (عجز = خسارة مخزون، أثر سالب) · overage (زيادة = فرق جرد، أثر موجب). إعادة التقييم: بند مستقبلي (revaluation) بنفس الجدول.
-- القيد = مجموع التقرير: sum(effect_usd) = short_value-over_value المفسَّر بملخّص الإقفال (تحقّق داخل الدالّة). ترحيل مكرّر لنفس الإقفال مرفوض (unique closing+branch+type).

create table if not exists public.gmt_stocktake_entries (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  closing_id bigint not null references public.gmt_stock_closings(id),
  branch_key text not null,
  entry_type text not null check (entry_type in ('shortage','overage','revaluation')),
  qty numeric not null default 0,
  value_usd numeric not null default 0 check (value_usd >= 0),
  effect_usd numeric not null,                -- سالب للعجز · موجب للزيادة
  posted_by text,
  note text,
  unique (closing_id, branch_key, entry_type)
);
alter table public.gmt_stocktake_entries enable row level security;
drop policy if exists ste_read on public.gmt_stocktake_entries;
create policy ste_read on public.gmt_stocktake_entries for select using (true);
drop trigger if exists trg_ste_append_only on public.gmt_stocktake_entries;
create trigger trg_ste_append_only before update or delete on public.gmt_stocktake_entries for each row execute function public.gmt_snapshot_lines_append_only();

create or replace function public.gmt_stocktake_post(p_closing bigint, p_by text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c gmt_stock_closings; v_n int := 0; v_eff numeric; v_exp numeric;
begin
  select * into c from gmt_stock_closings where id = p_closing;
  if c.id is null then raise exception 'الإقفال % مو موجود', p_closing; end if;
  if exists (select 1 from gmt_stocktake_entries where closing_id = p_closing) then raise exception 'قيود الجرد للإقفال «%» انرحّلت قبل', c.label; end if;
  with b as (
    select r->>'branch_key' as branch_key,
           -sum(least((r->>'settle_down')::numeric, 0)) as sq,
           -sum(least((r->>'settle_down')::numeric, 0) * (r->>'cost_price')::numeric) as sv,
           sum(greatest((r->>'settle_up')::numeric, 0)) as oq,
           sum(greatest((r->>'settle_up')::numeric, 0) * (r->>'cost_price')::numeric) as ov
    from jsonb_array_elements(c.rows) r group by 1
  ), ins as (
    insert into gmt_stocktake_entries(closing_id, branch_key, entry_type, qty, value_usd, effect_usd, posted_by, note)
      select p_closing, branch_key, 'shortage', sq, round(sv, 2), -round(sv, 2), p_by, 'خسارة مخزون — عجز جرد «' || c.label || '»' from b where sv > 0
      union all
      select p_closing, branch_key, 'overage', oq, round(ov, 2), round(ov, 2), p_by, 'فرق جرد (زيادة) «' || c.label || '»' from b where ov > 0
    returning effect_usd)
  select count(*), coalesce(sum(effect_usd), 0) into v_n, v_eff from ins;
  v_exp := round(coalesce((c.summary->>'over_value')::numeric, 0) - coalesce((c.summary->>'short_value')::numeric, 0), 2);
  if abs(v_eff - v_exp) > 0.05 then raise exception 'مجموع القيود (%) ما بيطابق ملخّص الإقفال (%) — الترحيل مرفوض', v_eff, v_exp; end if;
  return jsonb_build_object('closing', p_closing, 'entries', v_n, 'net_effect_usd', v_eff, 'summary_net_usd', v_exp);
end $$;
