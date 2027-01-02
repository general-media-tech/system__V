-- مقترَح المرحلة ٢ لبطاقة رصيد الشراء. لم يُنفَّذ. التنفيذ بعد موافقة المالك فقط.
-- إضافة: ٤ جداول ودوالّ جديدة. تعديل موجود واحد: gmt_voucher_spend (يحترم المحجوز والموقوف). لا حذف ولا تعديل على بيانات قائمة.
-- الرصيد يبقى في gmt_vouchers كما هو؛ البطاقة تجمع قسائم الشخص (phone_key) وتعطيه مفاتيح أجهزة.
begin;

create table if not exists public.gmt_cards (
  id bigint generated always as identity primary key,
  number text not null unique, phone_key text not null unique, customer_name text,
  created_by text, created_at timestamptz not null default now(),
  blocked_at timestamptz, block_reason text
);
create table if not exists public.gmt_card_keys (      -- مفتاح لكلّ جهاز: البصمة فقط
  id bigint generated always as identity primary key,
  card_id bigint not null references public.gmt_cards(id), kh text not null unique, label text,
  created_at timestamptz not null default now(), last_at timestamptz, revoked_at timestamptz
);
create table if not exists public.gmt_card_tokens (    -- رموز لمرّة واحدة: link = رابط التفعيل · device = جهاز آخر · pay = الدفع في الفرع
  id bigint generated always as identity primary key,
  card_id bigint not null references public.gmt_cards(id), th text not null unique,
  kind text not null check (kind in ('link', 'device', 'pay')), exp timestamptz not null,
  used_at timestamptz, used_kh text, created_by text, created_at timestamptz not null default now()
);
create table if not exists public.gmt_card_holds (     -- حجز مبلغ لطلب من المتجر
  id bigint generated always as identity primary key,
  card_id bigint not null references public.gmt_cards(id), order_ref text not null,
  amount numeric not null check (amount > 0), status text not null default 'held' check (status in ('held', 'spent', 'released')),
  exp timestamptz not null, created_at timestamptz not null default now(), closed_at timestamptz, closed_by text,
  unique (card_id, order_ref)
);
create index if not exists gmt_vouchers_phone_key on public.gmt_vouchers (phone_key);
create index if not exists gmt_card_holds_order on public.gmt_card_holds (order_ref);
alter table public.gmt_cards enable row level security;
alter table public.gmt_card_keys enable row level security;
alter table public.gmt_card_tokens enable row level security;
alter table public.gmt_card_holds enable row level security;
revoke all on public.gmt_cards, public.gmt_card_keys, public.gmt_card_tokens, public.gmt_card_holds from anon, authenticated;

-- ═══ داخلية ═══
create or replace function public.gmt_card_h(t text) returns text language sql immutable set search_path to 'public', 'extensions' as
$$ select encode(extensions.digest(t, 'sha256'), 'hex') $$;

create or replace function public.gmt_card_number(p_code text) returns text language plpgsql immutable set search_path to 'public' as $$
declare abc constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; c text := replace(upper(p_code), 'V-', ''); n bigint := 0; k int; b text; t int := 0; d int;
begin   -- نفس GMTCard.numberOf
  if length(c) <> 6 then return null; end if;
  for i in 1..6 loop k := strpos(abc, substr(c, i, 1)); if k = 0 then return null; end if; n := n * 31 + k - 1; end loop;
  b := '900010' || lpad(n::text, 9, '0');
  for i in 1..15 loop d := substr(b, 16 - i, 1)::int; if i % 2 = 1 then d := d * 2; if d > 9 then d := d - 9; end if; end if; t := t + d; end loop;
  return b || ((10 - t % 10) % 10)::text;
end $$;

-- الرصيد والمحجوز والمتاح (p_skip = طلب لا يُحسب حجزه)
create or replace function public.gmt_card_sum(p_card bigint, p_skip text default null) returns table (balance numeric, held numeric, avail numeric)
language sql stable set search_path to 'public' as $$
  select b, h, greatest(0, b - h) from
    (select coalesce(sum(v.balance), 0) b from gmt_vouchers v join gmt_cards c on c.phone_key = v.phone_key where c.id = p_card and v.voided_at is null) x,
    (select coalesce(sum(amount), 0) h from gmt_card_holds where card_id = p_card and status = 'held' and exp > now() and order_ref is distinct from p_skip) y
$$;

-- الزبون = جهاز بمفتاح فعّال
create or replace function public.gmt_card_by_key(p_key text) returns public.gmt_cards
language plpgsql security definer set search_path to 'public' as $$
declare k gmt_card_keys; c gmt_cards;
begin
  if p_key is null or p_key !~ '^[A-Za-z0-9_-]{43}$' then return null; end if;
  select * into k from gmt_card_keys where kh = gmt_card_h(p_key) and revoked_at is null;
  if not found then return null; end if;
  if k.last_at is null or k.last_at < now() - interval '1 hour' then update gmt_card_keys set last_at = now() where id = k.id; end if;
  select * into c from gmt_cards where id = k.card_id for update;
  if c.blocked_at is not null then return null; end if;
  return c;
end $$;

create or replace function public.gmt_card_token(p_card bigint, p_kind text, p_for interval, p_by text) returns text
language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare t text := translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/=' || chr(10), '-_');
begin
  update gmt_card_tokens set exp = now() where card_id = p_card and kind = p_kind and used_at is null and exp > now();   -- الأحدث فقط صالح
  insert into gmt_card_tokens (card_id, th, kind, exp, created_by) values (p_card, gmt_card_h(t), p_kind, now() + p_for, p_by);
  return t;
end $$;

-- ═══ الزبون (بمفتاح الجهاز، لا برقم الهاتف ولا برقم البطاقة) ═══
create or replace function public.gmt_card_activate(p_token text, p_key text, p_label text default null) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare t gmt_card_tokens; h text;
begin
  if p_key is null or p_key !~ '^[A-Za-z0-9_-]{43}$' then return jsonb_build_object('ok', false, 'why', 'key'); end if;
  h := gmt_card_h(p_key);
  select * into t from gmt_card_tokens where th = gmt_card_h(coalesce(p_token, '')) and kind in ('link', 'device') for update;
  if not found then return jsonb_build_object('ok', false, 'why', 'link'); end if;
  if t.used_at is not null then return jsonb_build_object('ok', t.used_kh = h, 'why', case when t.used_kh = h then null else 'used' end); end if;   -- إعادة من الجهاز نفسه بعد انقطاع
  if t.exp <= now() then return jsonb_build_object('ok', false, 'why', 'expired'); end if;
  perform 1 from gmt_cards where id = t.card_id and blocked_at is null for update;
  if not found then return jsonb_build_object('ok', false, 'why', 'blocked'); end if;
  if (select count(*) from gmt_card_keys where card_id = t.card_id and revoked_at is null) >= 5 then return jsonb_build_object('ok', false, 'why', 'devices'); end if;
  insert into gmt_card_keys (card_id, kh, label, last_at) values (t.card_id, h, left(p_label, 60), now());
  update gmt_card_tokens set used_at = now(), used_kh = h where id = t.id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.gmt_card_me(p_key text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare c gmt_cards; s record;
begin
  c := gmt_card_by_key(p_key); if c.id is null then return jsonb_build_object('ok', false, 'why', 'card'); end if;
  select * into s from gmt_card_sum(c.id);
  return jsonb_build_object('ok', true, 'number', c.number, 'name', c.customer_name, 'balance', s.balance, 'held', s.held, 'avail', s.avail, 'at', now(),
    'holds', (select coalesce(jsonb_agg(jsonb_build_object('order', order_ref, 'amount', amount) order by created_at desc), '[]') from gmt_card_holds where card_id = c.id and status = 'held' and exp > now()),
    'moves', (select coalesce(jsonb_agg(m order by m.at desc), '[]') from (
       select * from (select 'add' kind, amount, created_at at from gmt_vouchers where phone_key = c.phone_key
         union all select m.kind, m.amount, m.at from gmt_voucher_moves m join gmt_vouchers v on v.id = m.voucher_id where v.phone_key = c.phone_key) q order by at desc limit 30) m));
end $$;

-- حجز مبلغ لطلب. نفس الطلب مرّة ثانية = تعديل الحجز نفسه، لا حجز جديد
create or replace function public.gmt_card_hold(p_key text, p_order text, p_amount numeric) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare c gmt_cards; a numeric := round(p_amount, 2); s record; h gmt_card_holds;
begin
  c := gmt_card_by_key(p_key); if c.id is null then return jsonb_build_object('ok', false, 'why', 'card'); end if;
  if coalesce(p_order, '') !~ '^ORD-[0-9]{10,16}$' or a is null or a <= 0 then return jsonb_build_object('ok', false, 'why', 'amount'); end if;
  select * into h from gmt_card_holds where card_id = c.id and order_ref = p_order;
  if h.status = 'spent' then return jsonb_build_object('ok', false, 'why', 'spent'); end if;
  select * into s from gmt_card_sum(c.id, p_order);
  if a > s.avail then return jsonb_build_object('ok', false, 'why', 'balance', 'avail', s.avail); end if;
  insert into gmt_card_holds (card_id, order_ref, amount, exp) values (c.id, p_order, a, now() + interval '14 days')
    on conflict (card_id, order_ref) do update set amount = excluded.amount, status = 'held', exp = excluded.exp, closed_at = null, closed_by = null;
  return jsonb_build_object('ok', true, 'held', a, 'avail', s.avail - a);
end $$;

-- الزبون يلغي الحجز فقط إذا لم يصل الطلب أصلاً؛ بعد وصوله الإلغاء للموظّف
create or replace function public.gmt_card_unhold(p_key text, p_order text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare c gmt_cards;
begin
  c := gmt_card_by_key(p_key); if c.id is null then return jsonb_build_object('ok', false, 'why', 'card'); end if;
  if exists (select 1 from gmt_orders where order_number = p_order) then return jsonb_build_object('ok', false, 'why', 'order'); end if;
  update gmt_card_holds set status = 'released', closed_at = now(), closed_by = 'customer' where card_id = c.id and order_ref = p_order and status = 'held';
  return jsonb_build_object('ok', true);
end $$;

-- رمز لمرّة واحدة: pay = ٥ دقائق للفرع · device = ١٠ دقائق لجهاز آخر أو للتطبيق على الشاشة الرئيسيّة
create or replace function public.gmt_card_once(p_key text, p_kind text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare c gmt_cards; f interval := case p_kind when 'pay' then interval '5 minutes' when 'device' then interval '10 minutes' end;
begin
  c := gmt_card_by_key(p_key); if c.id is null or f is null then return jsonb_build_object('ok', false, 'why', 'card'); end if;
  return jsonb_build_object('ok', true, 'token', gmt_card_token(c.id, p_kind, f, 'customer'), 'exp', now() + f);
end $$;

create or replace function public.gmt_card_stop(p_key text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare c gmt_cards;
begin
  c := gmt_card_by_key(p_key); if c.id is null then return jsonb_build_object('ok', false, 'why', 'card'); end if;
  perform gmt_card_block(c.id, 'أوقفها صاحبها');
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.gmt_card_block(p_card bigint, p_why text) returns void
language sql security definer set search_path to 'public' as $$
  update gmt_cards set blocked_at = now(), block_reason = left(p_why, 300) where id = p_card;
  update gmt_card_keys set revoked_at = now() where card_id = p_card and revoked_at is null;
  update gmt_card_tokens set exp = now() where card_id = p_card and used_at is null and exp > now();
$$;

-- ═══ الموظّف (جلسة x-gmt-session) ═══
-- إصدار/إعادة تفعيل: يرجّع الرابط ورقم الهاتف المسجّل فقط (لا يُرسل لرقم يكتبه الموظّف)
create or replace function public.gmt_card_link(p_q text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare s gmt_sessions; v gmt_vouchers; c gmt_cards; d text := regexp_replace(coalesce(p_q, ''), '\D', '', 'g');
begin
  s := gmt_voucher_actor(); if s.th is null then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  select * into v from gmt_vouchers where voided_at is null and phone_key is not null and
    (code = upper(btrim(p_q)) or gmt_card_number(code) = d or (length(d) between 9 and 15 and phone_key = md5('gmt-welcome|' || right(d, 9)))) order by created_at limit 1;
  if not found then return jsonb_build_object('ok', false, 'why', 'missing'); end if;
  select * into v from gmt_vouchers where phone_key = v.phone_key order by created_at, id limit 1;   -- رقم البطاقة = أوّل قسيمة للشخص
  insert into gmt_cards (number, phone_key, customer_name, created_by) values (gmt_card_number(v.code), v.phone_key, v.customer_name, s.name) on conflict (phone_key) do nothing;
  update gmt_cards set blocked_at = null, block_reason = null where phone_key = v.phone_key returning * into c;
  return jsonb_build_object('ok', true, 'token', gmt_card_token(c.id, 'link', interval '72 hours', s.name), 'phone', v.phone, 'number', c.number, 'name', c.customer_name);
end $$;

create or replace function public.gmt_card_find(p_q text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare s gmt_sessions; c gmt_cards; k text; d text := regexp_replace(coalesce(p_q, ''), '\D', '', 'g'); m record; tk gmt_card_tokens; v_live boolean := false;
begin
  s := gmt_voucher_actor(); if s.th is null then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  if length(coalesce(p_q, '')) = 43 then   -- رمز الدفع المعروض على جهاز الزبون: لمرّة واحدة
    update gmt_card_tokens set used_at = now(), used_kh = 'staff' where th = gmt_card_h(p_q) and kind = 'pay' and used_at is null and exp > now() returning * into tk;
    if not found then return jsonb_build_object('ok', false, 'why', 'expired'); end if;
    select * into c from gmt_cards where id = tk.card_id; v_live := true;
  else
    select phone_key into k from gmt_vouchers where code = upper(btrim(coalesce(p_q, ''))) or gmt_card_number(code) = d or (length(d) between 9 and 15 and phone_key = md5('gmt-welcome|' || right(d, 9))) limit 1;
    select * into c from gmt_cards where phone_key = k;
  end if;
  if c.id is null then return jsonb_build_object('ok', false, 'why', 'missing'); end if;
  select * into m from gmt_card_sum(c.id);
  return jsonb_build_object('ok', true, 'verified', v_live, 'number', c.number, 'name', c.customer_name, 'blocked', c.blocked_at is not null, 'balance', m.balance, 'held', m.held, 'avail', m.avail,
    'devices', (select count(*) from gmt_card_keys where card_id = c.id and revoked_at is null),
    'phone', (select phone from gmt_vouchers where phone_key = c.phone_key order by created_at limit 1),
    'holds', (select coalesce(jsonb_agg(jsonb_build_object('order', order_ref, 'amount', amount, 'exp', exp)), '[]') from gmt_card_holds where card_id = c.id and status = 'held' and exp > now()));
end $$;

-- الحجوزات لقائمة طلبات (شارة الأوردرات) — استعلام واحد للصفحة كلّها
create or replace function public.gmt_card_holds_of(p_orders text[]) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare s gmt_sessions;
begin
  s := gmt_voucher_actor(); if s.th is null then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  return jsonb_build_object('ok', true, 'list', (select coalesce(jsonb_agg(jsonb_build_object('order', h.order_ref, 'amount', h.amount, 'status', h.status, 'live', h.status = 'held' and h.exp > now(), 'number', c.number, 'name', c.customer_name)), '[]')
    from gmt_card_holds h join gmt_cards c on c.id = h.card_id where h.order_ref = any (p_orders[1:500])));
end $$;

-- صرف من البطاقة: الأقدم أوّلاً على قسائم الشخص. p = {number, amount, ref, op, order?, by?}. الإرجاع بـgmt_voucher_restore الموجودة كما هي.
create or replace function public.gmt_card_spend(p jsonb) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare s gmt_sessions; c gmt_cards; a numeric := round((p ->> 'amount')::numeric, 2); v_op text := btrim(coalesce(p ->> 'op', '')); v_ref text := btrim(coalesce(p ->> 'ref', ''));
  v_ord text := nullif(p ->> 'order', ''); m record; r record; rest numeric; take numeric; was numeric;
begin
  s := gmt_voucher_actor(); if s.th is null then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  if length(v_op) < 8 or v_ref = '' or a is null or a <= 0 or a > 100000 then return jsonb_build_object('ok', false, 'why', 'amount'); end if;
  select * into c from gmt_cards where number = regexp_replace(coalesce(p ->> 'number', ''), '\D', '', 'g') for update;
  if not found then return jsonb_build_object('ok', false, 'why', 'missing'); end if;
  select sum(x.amount) into was from gmt_voucher_moves x join gmt_vouchers v on v.id = x.voucher_id where starts_with(x.op, v_op || ':') and x.kind = 'spend' and v.phone_key = c.phone_key;
  if was is not null then
    if was <> a then return jsonb_build_object('ok', false, 'why', 'op'); end if;
    select * into m from gmt_card_sum(c.id); return jsonb_build_object('ok', true, 'dup', true, 'avail', m.avail);
  end if;
  if c.blocked_at is not null then return jsonb_build_object('ok', false, 'why', 'blocked'); end if;
  select * into m from gmt_card_sum(c.id, v_ord);
  if a > m.avail then return jsonb_build_object('ok', false, 'why', 'balance', 'balance', m.avail); end if;
  rest := a;
  for r in select id, balance from gmt_vouchers where phone_key = c.phone_key and voided_at is null and balance > 0 order by created_at, id for update loop
    exit when rest <= 0; take := least(rest, r.balance);
    insert into gmt_voucher_moves (voucher_id, kind, amount, ref, op, by_name) values (r.id, 'spend', take, v_ref, v_op || ':' || r.id, coalesce(nullif(p ->> 'by', ''), s.name));
    update gmt_vouchers set balance = balance - take where id = r.id; rest := rest - take;
  end loop;
  if rest > 0 then raise exception 'card balance changed'; end if;   -- يرجع كلّ شيء
  if v_ord is not null then update gmt_card_holds set status = 'spent', closed_at = now(), closed_by = s.name where card_id = c.id and order_ref = v_ord and status = 'held'; end if;
  select * into m from gmt_card_sum(c.id);
  return jsonb_build_object('ok', true, 'avail', m.avail, 'number', c.number);
end $$;

create or replace function public.gmt_card_release(p_order text) returns jsonb   -- طلب أُلغي قبل الفاتورة
language plpgsql security definer set search_path to 'public' as $$
declare s gmt_sessions; n int;
begin
  s := gmt_voucher_actor(); if s.th is null then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  update gmt_card_holds set status = 'released', closed_at = now(), closed_by = s.name where order_ref = p_order and status = 'held';
  get diagnostics n = row_count; return jsonb_build_object('ok', true, 'released', n);
end $$;

create or replace function public.gmt_card_block_staff(p_number text, p_why text) returns jsonb   -- هاتف ضائع
language plpgsql security definer set search_path to 'public' as $$
declare s gmt_sessions; c gmt_cards;
begin
  s := gmt_voucher_actor(); if s.th is null then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  select * into c from gmt_cards where number = regexp_replace(coalesce(p_number, ''), '\D', '', 'g') for update;
  if not found then return jsonb_build_object('ok', false, 'why', 'missing'); end if;
  perform gmt_card_block(c.id, coalesce(nullif(btrim(p_why), ''), 'هاتف ضائع') || ' · ' || coalesce(s.name, ''));
  return jsonb_build_object('ok', true);
end $$;

-- ═══ التعديل الوحيد على الموجود: صرف قسيمة برمزها يحترم المحجوز للطلبات والبطاقة الموقوفة ═══
create or replace function public.gmt_voucher_spend(p jsonb) returns jsonb
language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare s public.gmt_sessions; v public.gmt_vouchers; m public.gmt_voucher_moves; a numeric := round((p ->> 'amount')::numeric, 2); v_op text := btrim(coalesce(p ->> 'op', ''));
  c public.gmt_cards; w record;
begin
  s := public.gmt_voucher_actor();
  if s.th is null then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  if length(v_op) < 8 or a is null or a <= 0 or a > 100000 then return jsonb_build_object('ok', false, 'why', 'amount'); end if;
  select k.* into c from gmt_cards k join gmt_vouchers x on x.phone_key = k.phone_key where x.code = upper(btrim(coalesce(p ->> 'code', ''))) for update of k;   -- جديد: البطاقة أوّلاً ثمّ القسيمة
  select * into v from gmt_vouchers where code = upper(btrim(coalesce(p ->> 'code', ''))) for update;
  if not found then return jsonb_build_object('ok', false, 'why', 'missing'); end if;
  select * into m from gmt_voucher_moves where op = v_op;
  if found then
    if m.voucher_id <> v.id or m.kind <> 'spend' or m.amount <> a then return jsonb_build_object('ok', false, 'why', 'op'); end if;
    return jsonb_build_object('ok', true, 'dup', true, 'voucher', gmt_voucher_json(v));
  end if;
  if v.voided_at is not null then return jsonb_build_object('ok', false, 'why', 'voided'); end if;
  if c.id is not null then   -- جديد
    if c.blocked_at is not null then return jsonb_build_object('ok', false, 'why', 'blocked'); end if;
    select * into w from gmt_card_sum(c.id);
    if a > w.avail then return jsonb_build_object('ok', false, 'why', 'balance', 'balance', least(v.balance, w.avail)); end if;
  end if;
  if a > v.balance + 0.005 then return jsonb_build_object('ok', false, 'why', 'balance', 'balance', v.balance); end if;
  insert into gmt_voucher_moves (voucher_id, kind, amount, ref, op, by_name) values (v.id, 'spend', a, p ->> 'ref', v_op, coalesce(nullif(p ->> 'by', ''), s.name));
  update gmt_vouchers set balance = greatest(0, balance - a) where id = v.id returning * into v;
  return jsonb_build_object('ok', true, 'voucher', gmt_voucher_json(v));
end $$;

-- ═══ الصلاحيات: الداخلية مغلقة، والباقي يتحقّق بنفسه من المفتاح أو من جلسة الموظّف ═══
revoke all on function public.gmt_card_h(text), public.gmt_card_number(text), public.gmt_card_sum(bigint, text), public.gmt_card_by_key(text),
  public.gmt_card_token(bigint, text, interval, text), public.gmt_card_block(bigint, text) from public, anon, authenticated;
revoke all on function public.gmt_card_activate(text, text, text), public.gmt_card_me(text), public.gmt_card_hold(text, text, numeric), public.gmt_card_unhold(text, text), public.gmt_card_once(text, text), public.gmt_card_stop(text),
  public.gmt_card_link(text), public.gmt_card_find(text), public.gmt_card_holds_of(text[]), public.gmt_card_spend(jsonb), public.gmt_card_release(text), public.gmt_card_block_staff(text, text) from public;
grant execute on function public.gmt_card_activate(text, text, text), public.gmt_card_me(text), public.gmt_card_hold(text, text, numeric), public.gmt_card_unhold(text, text), public.gmt_card_once(text, text), public.gmt_card_stop(text),
  public.gmt_card_link(text), public.gmt_card_find(text), public.gmt_card_holds_of(text[]), public.gmt_card_spend(jsonb), public.gmt_card_release(text), public.gmt_card_block_staff(text, text) to anon, authenticated;
commit;
