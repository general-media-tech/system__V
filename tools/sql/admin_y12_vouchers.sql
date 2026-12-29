-- ADMIN-Y12 · قسائم الشراء بدل ردّ المصاري (المالك seq 3112 · وافق على الإضافة seq 3123).
-- جدولين جداد ودوالّ؛ ما بيعدّل ولا جدول موجود. الوصول بالدوالّ بس، ولازم جلسة موظّف (x-gmt-session).
create table if not exists public.gmt_vouchers (
  id bigint generated always as identity primary key,
  code text not null unique,
  customer_name text, phone text, phone_key text,
  base_amount numeric not null check (base_amount > 0),
  bonus_pct numeric not null default 0 check (bonus_pct >= 0 and bonus_pct <= 50),
  amount numeric not null check (amount > 0),
  balance numeric not null check (balance >= 0),
  branch_key text,
  return_ref text,               -- فاتورة المرتجع (فاضي = قسيمة يدويّة من الأدمن)
  note text,
  op text not null unique,       -- نفس العمليّة ما بتصدر قسيمتين
  created_by text, created_at timestamptz not null default now(),
  voided_at timestamptz, void_reason text
);
create unique index if not exists gmt_vouchers_return_ref on public.gmt_vouchers (return_ref) where return_ref is not null;
create table if not exists public.gmt_voucher_moves (
  id bigint generated always as identity primary key,
  voucher_id bigint not null references public.gmt_vouchers(id),
  kind text not null check (kind in ('spend', 'restore', 'void')),
  amount numeric not null,
  ref text,                      -- «النقطة#رقم الفاتورة»
  op text not null unique,
  by_name text, at timestamptz not null default now()
);
alter table public.gmt_vouchers enable row level security;
alter table public.gmt_voucher_moves enable row level security;
revoke all on public.gmt_vouchers, public.gmt_voucher_moves from anon, authenticated;

create or replace function public.gmt_voucher_actor() returns public.gmt_sessions
language plpgsql stable security definer set search_path to 'public', 'extensions' as $$
declare t text; s public.gmt_sessions;
begin
  begin t := current_setting('request.headers', true)::json ->> 'x-gmt-session'; exception when others then t := null; end;
  if t is null or length(t) < 32 then return null; end if;
  select * into s from public.gmt_sessions g where g.th = encode(extensions.digest(t, 'sha256'), 'hex') and g.exp > now() limit 1;
  return s;
end $$;

create or replace function public.gmt_voucher_json(v public.gmt_vouchers) returns jsonb language sql stable as $$
  select jsonb_build_object('code', v.code, 'name', v.customer_name, 'phone', v.phone, 'base', v.base_amount, 'bonus_pct', v.bonus_pct, 'amount', v.amount,
    'balance', v.balance, 'branch_key', v.branch_key, 'return_ref', v.return_ref, 'note', v.note, 'by', v.created_by, 'at', v.created_at, 'voided', v.voided_at is not null)
$$;

-- إصدار: من مرتجع (المبلغ ما بيتجاوز قيمة فاتورة المرتجع) أو يدويّ (أدمن بس)
create or replace function public.gmt_voucher_issue(p jsonb) returns jsonb
language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare s public.gmt_sessions; v public.gmt_vouchers; v_op text := btrim(coalesce(p ->> 'op', '')); v_ref text := nullif(btrim(coalesce(p ->> 'return_ref', '')), '');
  b numeric := round((p ->> 'base')::numeric, 2); pct numeric := coalesce((p ->> 'bonus_pct')::numeric, 0); d text := regexp_replace(coalesce(p ->> 'phone', ''), '\D', '', 'g');
  inv record; cd text; i int := 0; abc constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  s := public.gmt_voucher_actor();
  if s.th is null then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  if length(v_op) < 8 then return jsonb_build_object('ok', false, 'why', 'op'); end if;
  select * into v from gmt_vouchers where op = v_op or (v_ref is not null and return_ref = v_ref) limit 1;
  if found then return jsonb_build_object('ok', true, 'dup', true, 'voucher', gmt_voucher_json(v)); end if;
  if s.role is distinct from 'admin' then   -- الموظّف ما بيختار النسبة: من إعداد الإدارة
    pct := coalesce((select case when value ~ '^\d+(\.\d+)?$' then value::numeric end from gmt_settings where key = 'voucher_bonus_pct'), 0);
    pct := least(pct, 50);
  end if;
  if b is null or b <= 0 or b > 100000 or pct < 0 or pct > 50 then return jsonb_build_object('ok', false, 'why', 'amount'); end if;
  if length(d) < 9 then return jsonb_build_object('ok', false, 'why', 'phone'); end if;
  if v_ref is null then
    if s.role <> 'admin' then return jsonb_build_object('ok', false, 'why', 'admin_only'); end if;
  else
    select total, paid_amount, notes into inv from invoices where id::text = v_ref;
    if not found or coalesce(inv.total, 0) >= 0 then return jsonb_build_object('ok', false, 'why', 'return'); end if;
    -- ما بيطلع قسيمة عن مصاري انردّت كاش أو انخصمت من دين
    if b > abs(inv.total) - greatest(0, -coalesce(inv.paid_amount, 0)) - coalesce(substring(inv.notes from 'أُلغي من الدين: \$?([0-9]+(?:\.[0-9]+)?)')::numeric, 0) + 0.005 then
      return jsonb_build_object('ok', false, 'why', 'over'); end if;
  end if;
  loop
    i := i + 1;
    select 'V-' || string_agg(substr(abc, 1 + floor(random() * length(abc))::int, 1), '') into cd from generate_series(1, 6);
    exit when not exists (select 1 from gmt_vouchers where code = cd) or i > 20;
  end loop;
  insert into gmt_vouchers (code, customer_name, phone, phone_key, base_amount, bonus_pct, amount, balance, branch_key, return_ref, note, op, created_by)
  values (cd, nullif(left(btrim(coalesce(p ->> 'name', '')), 120), ''), d, md5('gmt-welcome|' || right(d, 9)), b, pct, round(b * (1 + pct / 100), 2), round(b * (1 + pct / 100), 2),
    nullif(p ->> 'branch_key', ''), v_ref, nullif(left(btrim(coalesce(p ->> 'note', '')), 300), ''), v_op, coalesce(nullif(p ->> 'by', ''), s.name))
  returning * into v;
  return jsonb_build_object('ok', true, 'voucher', gmt_voucher_json(v));
end $$;

-- البحث: برمز القسيمة أو رقم الهاتف
create or replace function public.gmt_voucher_find(p_q text) returns jsonb
language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare s public.gmt_sessions; q text := upper(btrim(coalesce(p_q, ''))); d text := regexp_replace(coalesce(p_q, ''), '\D', '', 'g');
begin
  s := public.gmt_voucher_actor();
  if s.th is null then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  return jsonb_build_object('ok', true, 'list', (select coalesce(jsonb_agg(gmt_voucher_json(v) order by v.created_at), '[]') from gmt_vouchers v
    where v.voided_at is null and v.balance > 0 and (v.code = q or v.code = 'V-' || q or (length(d) >= 9 and v.phone_key = md5('gmt-welcome|' || right(d, 9))))));
end $$;

-- صرف (جزئي أو كامل) — مرّة وحدة لكلّ op
create or replace function public.gmt_voucher_spend(p jsonb) returns jsonb
language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare s public.gmt_sessions; v public.gmt_vouchers; m public.gmt_voucher_moves; a numeric := round((p ->> 'amount')::numeric, 2); v_op text := btrim(coalesce(p ->> 'op', ''));
begin
  s := public.gmt_voucher_actor();
  if s.th is null then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  if length(v_op) < 8 or a is null or a <= 0 or a > 100000 then return jsonb_build_object('ok', false, 'why', 'amount'); end if;
  select * into v from gmt_vouchers where code = upper(btrim(coalesce(p ->> 'code', ''))) for update;
  if not found then return jsonb_build_object('ok', false, 'why', 'missing'); end if;
  select * into m from gmt_voucher_moves where op = v_op;
  if found then
    if m.voucher_id <> v.id or m.kind <> 'spend' or m.amount <> a then return jsonb_build_object('ok', false, 'why', 'op'); end if;
    return jsonb_build_object('ok', true, 'dup', true, 'voucher', gmt_voucher_json(v));
  end if;
  if v.voided_at is not null then return jsonb_build_object('ok', false, 'why', 'voided'); end if;
  if a > v.balance + 0.005 then return jsonb_build_object('ok', false, 'why', 'balance', 'balance', v.balance); end if;
  insert into gmt_voucher_moves (voucher_id, kind, amount, ref, op, by_name) values (v.id, 'spend', a, p ->> 'ref', v_op, coalesce(nullif(p ->> 'by', ''), s.name));
  update gmt_vouchers set balance = greatest(0, balance - a) where id = v.id returning * into v;
  return jsonb_build_object('ok', true, 'voucher', gmt_voucher_json(v));
end $$;

-- إرجاع للقسيمة: فاتورة انصرفت فيها قسيمة ورجعت (أو ما انحفظت). ما بيرجّع أكتر من المصروف على نفس الفاتورة.
create or replace function public.gmt_voucher_restore(p jsonb) returns jsonb
language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare s public.gmt_sessions; v_ref text := btrim(coalesce(p ->> 'ref', '')); v_op text := btrim(coalesce(p ->> 'op', '')); want numeric := round((p ->> 'amount')::numeric, 2);
  r record; left_ numeric; take numeric; done numeric := 0; codes text[] := '{}';
  v_dry boolean := coalesce((p ->> 'dry')::boolean, false);   -- سؤال بس: قدّيش بيرجع، بلا كتابة
begin
  s := public.gmt_voucher_actor();
  if s.th is null then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  if v_ref = '' or length(v_op) < 8 or want is null or want <= 0 then return jsonb_build_object('ok', false, 'why', 'amount'); end if;
  perform pg_advisory_xact_lock(hashtext('gmt_voucher:' || v_ref));
  if exists (select 1 from gmt_voucher_moves where op like v_op || ':%') then
    return jsonb_build_object('ok', true, 'dup', true, 'restored', (select coalesce(sum(amount), 0) from gmt_voucher_moves where op like v_op || ':%'),
      'codes', (select coalesce(jsonb_agg(v.code), '[]') from gmt_voucher_moves m join gmt_vouchers v on v.id = m.voucher_id where m.op like v_op || ':%'));
  end if;
  for r in select voucher_id, sum(case when kind = 'spend' then amount else -amount end) net from gmt_voucher_moves where ref = v_ref and kind in ('spend', 'restore') group by voucher_id loop
    left_ := want - done; exit when left_ <= 0.004;
    take := least(left_, r.net); continue when take <= 0.004;
    if not v_dry then
      insert into gmt_voucher_moves (voucher_id, kind, amount, ref, op, by_name) values (r.voucher_id, 'restore', take, v_ref, v_op || ':' || r.voucher_id, coalesce(nullif(p ->> 'by', ''), s.name));
      update gmt_vouchers set balance = balance + take where id = r.voucher_id;
    end if;
    codes := codes || (select code from gmt_vouchers where id = r.voucher_id);
    done := done + take;
  end loop;
  return jsonb_build_object('ok', true, 'restored', done, 'codes', to_jsonb(codes));
end $$;

-- للأدمن: القائمة والإلغاء (ما في حذف)
create or replace function public.gmt_voucher_list(p_limit int default 200) returns jsonb
language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare s public.gmt_sessions;
begin
  s := public.gmt_voucher_actor();
  if s.th is null or s.role <> 'admin' then return jsonb_build_object('ok', false, 'why', 'admin_only'); end if;
  return jsonb_build_object('ok', true,
    'open_total', (select coalesce(sum(balance), 0) from gmt_vouchers where voided_at is null),
    'list', (select coalesce(jsonb_agg(gmt_voucher_json(v) order by v.created_at desc), '[]') from (select * from gmt_vouchers order by created_at desc limit least(greatest(coalesce(p_limit, 200), 1), 1000)) v));
end $$;

create or replace function public.gmt_voucher_void(p_code text, p_reason text) returns jsonb
language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare s public.gmt_sessions; v public.gmt_vouchers;
begin
  s := public.gmt_voucher_actor();
  if s.th is null or s.role <> 'admin' then return jsonb_build_object('ok', false, 'why', 'admin_only'); end if;
  if length(btrim(coalesce(p_reason, ''))) < 3 then return jsonb_build_object('ok', false, 'why', 'reason'); end if;
  update gmt_vouchers set voided_at = now(), void_reason = left(btrim(p_reason), 300) where code = upper(btrim(coalesce(p_code, ''))) and voided_at is null returning * into v;
  if not found then return jsonb_build_object('ok', false, 'why', 'missing'); end if;
  insert into gmt_voucher_moves (voucher_id, kind, amount, ref, op, by_name) values (v.id, 'void', v.balance, btrim(p_reason), 'void:' || v.id || ':' || extract(epoch from now()), s.name);
  return jsonb_build_object('ok', true, 'voucher', gmt_voucher_json(v));
end $$;

revoke all on function public.gmt_voucher_actor() from public, anon, authenticated;
