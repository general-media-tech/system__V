-- STO-D01 · بطاقات الهدايا فوق بطاقة الرصيد (المالك seq 745 · 3184) — ما بينطبق على القاعدة الحيّة قبل موافقته
-- البيع = قسيمة + حركة «دخل للدرج» بنفس العمليّة (يا التنتين يا ولا وحدة). مو فاتورة ⇒ لا مبيع ولا ربح ولا عمولة لحتى تنصرف.
alter table public.gmt_vouchers add column if not exists gift_from text;
alter table public.gmt_vouchers add column if not exists gift_tr uuid;

create or replace function public.gmt_voucher_json(v gmt_vouchers) returns jsonb
language sql stable set search_path to 'public' as $$
  select jsonb_build_object('code', v.code, 'name', v.customer_name, 'phone', v.phone, 'base', v.base_amount, 'bonus_pct', v.bonus_pct, 'amount', v.amount,
    'balance', v.balance, 'branch_key', v.branch_key, 'return_ref', v.return_ref, 'note', v.note, 'by', v.created_by, 'at', v.created_at, 'voided', v.voided_at is not null,
    'gift', v.gift_tr is not null, 'gift_from', v.gift_from)
$$;

create or replace function public.gmt_gift_sell(p jsonb) returns jsonb
language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare s public.gmt_sessions; v public.gmt_vouchers; v_op text := btrim(coalesce(p ->> 'op', '')); b numeric := round((p ->> 'amount')::numeric, 2);
  d text := regexp_replace(coalesce(p ->> 'phone', ''), '\D', '', 'g'); bk text := btrim(coalesce(p ->> 'branch_key', '')); bn text; tr uuid := gen_random_uuid();
  nm text := nullif(left(btrim(coalesce(p ->> 'name', '')), 120), ''); gf text := nullif(left(btrim(coalesce(p ->> 'from', '')), 120), '');
  cd text; i int := 0; abc constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  s := public.gmt_voucher_actor();
  if s.th is null then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  if length(v_op) < 8 then return jsonb_build_object('ok', false, 'why', 'op'); end if;
  perform pg_advisory_xact_lock(hashtext('gmt_gift:' || v_op));
  select * into v from gmt_vouchers where op = v_op;
  if found then return jsonb_build_object('ok', true, 'dup', true, 'voucher', gmt_voucher_json(v)); end if;
  if b is null or b <= 0 or b > 5000 then return jsonb_build_object('ok', false, 'why', 'amount'); end if;
  if length(d) < 9 then return jsonb_build_object('ok', false, 'why', 'phone'); end if;
  select display_name into bn from inv_columns where key_name = bk limit 1;
  if not found then return jsonb_build_object('ok', false, 'why', 'branch'); end if;
  loop
    i := i + 1;
    select 'V-' || string_agg(substr(abc, 1 + floor(random() * length(abc))::int, 1), '') into cd from generate_series(1, 6);
    exit when not exists (select 1 from gmt_vouchers where code = cd) or i > 20;
  end loop;
  insert into branch_transfers (id, transfer_number, from_branch, from_branch_name, to_branch, to_branch_name, branch_key, branch_name, type, kind, status, amount, currency, note, created_by)
  values (tr, 'CASH-GIFT-' || substr(cd, 3), bk, coalesce(bn, bk), 'central', 'الإدارة', bk, coalesce(bn, bk), 'collection', 'gift', 'received', b, 'usd',
    'بيع بطاقة هدية ' || cd || coalesce(' لـ' || nm, '') || coalesce(' — من ' || gf, ''), s.name);
  insert into gmt_vouchers (code, customer_name, phone, phone_key, base_amount, bonus_pct, amount, balance, branch_key, op, created_by, gift_from, gift_tr)
  values (cd, nm, d, md5('gmt-welcome|' || right(d, 9)), b, 0, b, b, bk, v_op, s.name, gf, tr) returning * into v;
  return jsonb_build_object('ok', true, 'voucher', gmt_voucher_json(v));
end $$;

-- إلغاء بطاقة هدية: للإدارة، وبس إذا ما انصرف منها شي، والمبلغ بيطلع من نفس الدرج
create or replace function public.gmt_voucher_void(p_code text, p_reason text) returns jsonb
language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare s public.gmt_sessions; v public.gmt_vouchers; t public.branch_transfers;
begin
  s := public.gmt_voucher_actor();
  if s.th is null or s.role is distinct from 'admin' then return jsonb_build_object('ok', false, 'why', 'admin_only'); end if;
  if length(btrim(coalesce(p_reason, ''))) < 3 then return jsonb_build_object('ok', false, 'why', 'reason'); end if;
  select * into v from gmt_vouchers where code = upper(btrim(coalesce(p_code, ''))) and voided_at is null for update;
  if not found then return jsonb_build_object('ok', false, 'why', 'missing'); end if;
  if v.gift_tr is not null and v.balance < v.amount then return jsonb_build_object('ok', false, 'why', 'gift_used'); end if;
  update gmt_vouchers set voided_at = now(), void_reason = left(btrim(p_reason), 300) where id = v.id returning * into v;
  insert into gmt_voucher_moves (voucher_id, kind, amount, ref, op, by_name) values (v.id, 'void', v.balance, btrim(p_reason), 'void:' || v.id || ':' || extract(epoch from now()), s.name);
  if v.gift_tr is not null then
    select * into t from branch_transfers where id = v.gift_tr;
    if found and t.status <> 'cancelled' and not exists (select 1 from branch_transfers where reversed_of = t.id) then
      insert into branch_transfers (transfer_number, from_branch, from_branch_name, to_branch, to_branch_name, branch_key, branch_name, type, kind, status, amount, currency, note, created_by, reversed_of)
      values ('CASH-GIFTX-' || substr(v.code, 3), t.from_branch, t.from_branch_name, t.to_branch, t.to_branch_name, t.branch_key, t.branch_name, 'reversal', 'reversal:' || t.id, 'received', t.amount, 'usd',
        'إلغاء بطاقة هدية ' || v.code || ' ورجوع مصاريها — ' || left(btrim(p_reason), 200), s.name, t.id);
    end if;
  end if;
  return jsonb_build_object('ok', true, 'voucher', gmt_voucher_json(v));
end $$;

-- إشعار المستلم: «وصلتكم هديّة» بدل «أُضيف رصيد»
create or replace function public.gmt_card_move_trg() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare v gmt_vouchers; f constant text := 'FM999999990.00';
begin
  begin
    if tg_table_name = 'gmt_vouchers' then
      perform gmt_card_event(new.phone_key, case when new.gift_tr is null then '➕ أُضيف إلى رصيد بطاقتكم' else '🎁 وصلتكم هديّة' || coalesce(' من ' || new.gift_from, '') end,
        to_char(new.amount, f) || ' $ — الرصيد المتاح الآن ' || to_char(gmt_card_balance(new.phone_key), f) || ' $');
    else
      select * into v from gmt_vouchers where id = new.voucher_id;
      perform gmt_card_event(v.phone_key, case new.kind when 'spend' then '💳 خُصم من رصيد بطاقتكم' when 'restore' then '↩️ أُعيد إلى رصيد بطاقتكم' else '⛔ أُلغي من رصيد بطاقتكم' end,
        to_char(new.amount, f) || ' $ — الرصيد المتاح الآن ' || to_char(gmt_card_balance(v.phone_key), f) || ' $');
    end if;
  exception when others then raise warning 'gmt_card_move_trg: %', sqlerrm;
  end;
  return null;
end $$;

revoke all on function public.gmt_card_move_trg() from public, anon, authenticated;
revoke all on function public.gmt_gift_sell(jsonb) from public;
grant execute on function public.gmt_gift_sell(jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
