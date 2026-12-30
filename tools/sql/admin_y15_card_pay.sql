-- ADMIN-Y15/Y16 · الدفع من رصيد البطاقة بالمتجر + الإشعارات (المالك seq 3156).
-- إضافة بس: ٦ جداول ودوالّ و٣ محفّزات. ما بيعدّل ولا دالّة ولا جدول موجود، ولا بيحذف شي.
-- الرصيد بيضلّ بـgmt_vouchers متل ما هو. الزبون بيدفع بمفتاح جهازه (رابط تفعيل لرقمه المسجَّل) — مو برقم البطاقة ولا الهاتف.

create table if not exists public.gmt_cards (
  id bigint generated always as identity primary key,
  number text not null unique, phone_key text not null unique, phone text, customer_name text,
  created_by text, created_at timestamptz not null default now(),
  blocked_at timestamptz, block_reason text
);
create table if not exists public.gmt_card_keys (      -- مفتاح لكلّ جهاز: البصمة بس
  id bigint generated always as identity primary key,
  card_id bigint not null references public.gmt_cards(id), kh text not null unique,
  created_at timestamptz not null default now(), last_at timestamptz, revoked_at timestamptz
);
create table if not exists public.gmt_card_tokens (    -- رابط التفعيل: مرّة وحدة
  id bigint generated always as identity primary key,
  card_id bigint not null references public.gmt_cards(id), th text not null unique,
  exp timestamptz not null, used_at timestamptz, used_kh text, created_by text, created_at timestamptz not null default now()
);
create table if not exists public.gmt_card_pays (      -- دفعة أوردر من المتجر
  id bigint generated always as identity primary key,
  card_id bigint not null references public.gmt_cards(id), order_ref text not null unique,
  amount numeric not null check (amount > 0), status text not null default 'paid' check (status in ('paid', 'reversed')),
  n int not null default 1,       -- رقم المحاولة (إعادة الخصم بعد إرجاع)
  created_at timestamptz not null default now(), reversed_at timestamptz, reversed_by text
);
create table if not exists public.gmt_card_push (      -- جهاز الزبون لإشعارات الرصيد
  id bigint generated always as identity primary key,
  card_id bigint not null references public.gmt_cards(id), endpoint text not null unique, p256dh text not null, auth text not null,
  created_at timestamptz not null default now(), disabled_at timestamptz, fail_count int not null default 0, last_sent_at timestamptz
);
create table if not exists public.gmt_card_oks (       -- إذن خصم بالفرع: من موبايل الزبون، مرّة وحدة ولوقت قصير
  id bigint generated always as identity primary key,
  th text not null unique, kind text not null check (kind in ('show', 'ask')),   -- show: الزبون بيعرض رمز · ask: الزبون بيمسح مبلغ الفاتورة وبيوافق
  card_id bigint references public.gmt_cards(id), amount numeric check (amount > 0), label text,
  created_by text, created_at timestamptz not null default now(), exp timestamptz not null,
  approved_at timestamptz, used_at timestamptz, used_ref text, used_amount numeric
);
create index if not exists gmt_vouchers_phone_key on public.gmt_vouchers (phone_key);
alter table public.gmt_cards enable row level security;
alter table public.gmt_card_keys enable row level security;
alter table public.gmt_card_tokens enable row level security;
alter table public.gmt_card_pays enable row level security;
alter table public.gmt_card_push enable row level security;
alter table public.gmt_card_oks enable row level security;
revoke all on public.gmt_cards, public.gmt_card_keys, public.gmt_card_tokens, public.gmt_card_pays, public.gmt_card_push, public.gmt_card_oks from anon, authenticated;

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

create or replace function public.gmt_card_balance(p_key text) returns numeric language sql stable set search_path to 'public' as
$$ select coalesce(sum(balance), 0) from gmt_vouchers where phone_key = p_key and voided_at is null $$;

-- الزبون = جهاز بمفتاح فعّال (وبيقفل صفّ البطاقة)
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

-- خصم من قسائم صاحب البطاقة (الأقدم أوّلاً). المنادي قافل صفّ البطاقة. false = الرصيد ما بيكفي
create or replace function public.gmt_card_draw(p_card bigint, p_ref text, p_op text, p_amount numeric, p_by text) returns boolean
language plpgsql security definer set search_path to 'public' as $$
declare c gmt_cards; r record; rest numeric := p_amount; take numeric;
begin
  select * into c from gmt_cards where id = p_card;
  perform 1 from gmt_vouchers where phone_key = c.phone_key and voided_at is null and balance > 0 order by created_at, id for update;
  if gmt_card_balance(c.phone_key) < p_amount then return false; end if;
  for r in select id, balance from gmt_vouchers where phone_key = c.phone_key and voided_at is null and balance > 0 order by created_at, id loop
    exit when rest <= 0; take := least(rest, r.balance);
    insert into gmt_voucher_moves (voucher_id, kind, amount, ref, op, by_name) values (r.id, 'spend', take, p_ref, p_op || ':' || r.id, p_by);
    update gmt_vouchers set balance = balance - take where id = r.id; rest := rest - take;
  end loop;
  return true;
end $$;

-- إرجاع دفعة أوردر: الصافي المصروف على هالأوردر (لو الموظّف رجّع قسم قبل ما بيتكرّر). ⇒ المبلغ الراجع
create or replace function public.gmt_card_reverse(p_order text, p_by text) returns numeric
language plpgsql security definer set search_path to 'public' as $$
declare p gmt_card_pays; r record; done numeric := 0;
begin
  select * into p from gmt_card_pays where order_ref = p_order;
  if not found or p.status <> 'paid' then return 0; end if;
  perform 1 from gmt_cards where id = p.card_id for update;
  select * into p from gmt_card_pays where id = p.id for update;
  if p.status <> 'paid' then return 0; end if;
  for r in select voucher_id, sum(case when kind = 'spend' then amount else -amount end) net from gmt_voucher_moves
           where ref = 'order:' || p_order and kind in ('spend', 'restore') group by voucher_id order by voucher_id loop
    continue when r.net <= 0;
    insert into gmt_voucher_moves (voucher_id, kind, amount, ref, op, by_name) values (r.voucher_id, 'restore', r.net, 'order:' || p_order, 'cardrev:' || p_order || ':' || p.n || ':' || r.voucher_id, p_by);
    update gmt_vouchers set balance = balance + r.net where id = r.voucher_id;
    done := done + r.net;
  end loop;
  update gmt_card_pays set status = 'reversed', reversed_at = now(), reversed_by = p_by where id = p.id;
  return done;
end $$;

create or replace function public.gmt_card_reapply(p_order text) returns boolean
language plpgsql security definer set search_path to 'public' as $$
declare p gmt_card_pays;
begin
  select * into p from gmt_card_pays where order_ref = p_order;
  if not found or p.status <> 'reversed' then return false; end if;
  perform 1 from gmt_cards where id = p.card_id for update;
  select * into p from gmt_card_pays where id = p.id for update;
  if p.status <> 'reversed' or not gmt_card_draw(p.card_id, 'order:' || p_order, 'cardpay:' || p_order || ':' || (p.n + 1), p.amount, 'المتجر') then return false; end if;
  update gmt_card_pays set status = 'paid', n = p.n + 1, reversed_at = null, reversed_by = null where id = p.id;
  return true;
end $$;

-- ═══ الزبون (بمفتاح الجهاز) ═══
create or replace function public.gmt_card_activate(p_token text, p_key text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare t gmt_card_tokens; h text; c gmt_cards;
begin
  if p_key is null or p_key !~ '^[A-Za-z0-9_-]{43}$' then return jsonb_build_object('ok', false, 'why', 'key'); end if;
  h := gmt_card_h(p_key);
  select * into t from gmt_card_tokens where th = gmt_card_h(coalesce(p_token, '')) for update;
  if not found then return jsonb_build_object('ok', false, 'why', 'link'); end if;
  select * into c from gmt_cards where id = t.card_id for update;
  if t.used_at is not null then   -- إعادة من الجهاز نفسه بعد انقطاع
    return case when t.used_kh = h then jsonb_build_object('ok', true, 'number', c.number) else jsonb_build_object('ok', false, 'why', 'used') end;
  end if;
  if t.exp <= now() then return jsonb_build_object('ok', false, 'why', 'expired'); end if;
  if c.blocked_at is not null then return jsonb_build_object('ok', false, 'why', 'blocked'); end if;
  if (select count(*) from gmt_card_keys where card_id = c.id and revoked_at is null) >= 5 then return jsonb_build_object('ok', false, 'why', 'devices'); end if;
  insert into gmt_card_keys (card_id, kh, last_at) values (c.id, h, now());
  update gmt_card_tokens set used_at = now(), used_kh = h where id = t.id;
  begin perform gmt_card_event(c.phone_key, '🔐 أُضيفت بطاقتكم إلى جهاز جديد', 'إن لم تكونوا أنتم، أوقفوا البطاقة من صفحتها أو راسلونا فورًا.'); exception when others then null; end;
  return jsonb_build_object('ok', true, 'number', c.number);
end $$;

-- الرصيد وكلّ الحركات
create or replace function public.gmt_card_me(p_key text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare c gmt_cards; r record;
begin
  c := gmt_card_by_key(p_key); if c.id is null then return jsonb_build_object('ok', false, 'why', 'card'); end if;
  -- دفعة أوردرها ما وصل من ٣١ يوم (صندوق الصادر بيجرّب ٣٠) ⇒ بترجع
  for r in select order_ref from gmt_card_pays p where p.card_id = c.id and p.status = 'paid' and p.created_at < now() - interval '31 days'
           and not exists (select 1 from gmt_orders o where o.order_number = p.order_ref) loop
    perform gmt_card_reverse(r.order_ref, 'sweep');
  end loop;
  return jsonb_build_object('ok', true, 'number', c.number, 'name', c.customer_name, 'balance', gmt_card_balance(c.phone_key), 'at', now(),
    'waiting', (select coalesce(jsonb_agg(jsonb_build_object('order', p.order_ref, 'amount', p.amount)), '[]') from gmt_card_pays p
                where p.card_id = c.id and p.status = 'paid' and p.created_at < now() - interval '15 minutes' and not exists (select 1 from gmt_orders o where o.order_number = p.order_ref)),
    'moves', (select coalesce(jsonb_agg(jsonb_build_object('kind', q.kind, 'amount', q.amount, 'at', q.at, 'order', q.ord) order by q.at desc, q.seq desc), '[]') from (
        select * from (
          select 'add' kind, v.amount, v.created_at at, null::text ord, v.id seq from gmt_vouchers v where v.phone_key = c.phone_key
          union all
          select m.kind, m.amount, m.at, case when m.ref like 'order:%' then substr(m.ref, 7) end, m.id from gmt_voucher_moves m join gmt_vouchers v on v.id = m.voucher_id where v.phone_key = c.phone_key
        ) u order by at desc, seq desc limit 50) q));
end $$;

-- الدفع: قبل إرسال الأوردر. نفس الأوردر والمبلغ مرّة تانية = نفس الدفعة
create or replace function public.gmt_card_pay(p_key text, p_order text, p_amount numeric) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare c gmt_cards; a numeric := round(p_amount, 2); p gmt_card_pays;
begin
  c := gmt_card_by_key(p_key); if c.id is null then return jsonb_build_object('ok', false, 'why', 'card'); end if;
  if coalesce(p_order, '') !~ '^ORD-[0-9]{10,16}$' or a is null or a <= 0 or a > 100000 then return jsonb_build_object('ok', false, 'why', 'amount'); end if;
  select * into p from gmt_card_pays where order_ref = p_order;
  if found then
    if p.card_id <> c.id then return jsonb_build_object('ok', false, 'why', 'order'); end if;
    if p.status = 'paid' then
      if p.amount = a then return jsonb_build_object('ok', true, 'dup', true, 'paid', a, 'balance', gmt_card_balance(c.phone_key)); end if;
      return jsonb_build_object('ok', false, 'why', 'order');
    end if;
    if exists (select 1 from gmt_orders where order_number = p_order) then return jsonb_build_object('ok', false, 'why', 'order'); end if;
    if not gmt_card_draw(c.id, 'order:' || p_order, 'cardpay:' || p_order || ':' || (p.n + 1), a, 'المتجر') then return jsonb_build_object('ok', false, 'why', 'balance', 'balance', gmt_card_balance(c.phone_key)); end if;
    update gmt_card_pays set status = 'paid', amount = a, n = p.n + 1, reversed_at = null, reversed_by = null where id = p.id;
  else
    if exists (select 1 from gmt_orders where order_number = p_order) then return jsonb_build_object('ok', false, 'why', 'order'); end if;
    if not gmt_card_draw(c.id, 'order:' || p_order, 'cardpay:' || p_order || ':1', a, 'المتجر') then return jsonb_build_object('ok', false, 'why', 'balance', 'balance', gmt_card_balance(c.phone_key)); end if;
    insert into gmt_card_pays (card_id, order_ref, amount) values (c.id, p_order, a);
  end if;
  return jsonb_build_object('ok', true, 'paid', a, 'balance', gmt_card_balance(c.phone_key), 'number', c.number);
end $$;

-- الزبون بيسترجع دفعة أوردر ما وصل أصلاً (بعد وصوله الإلغاء للموظّف)
create or replace function public.gmt_card_unpay(p_key text, p_order text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare c gmt_cards;
begin
  c := gmt_card_by_key(p_key); if c.id is null then return jsonb_build_object('ok', false, 'why', 'card'); end if;
  if not exists (select 1 from gmt_card_pays where order_ref = p_order and card_id = c.id) then return jsonb_build_object('ok', false, 'why', 'order'); end if;
  if exists (select 1 from gmt_orders where order_number = p_order) then return jsonb_build_object('ok', false, 'why', 'order'); end if;
  return jsonb_build_object('ok', true, 'restored', gmt_card_reverse(p_order, 'customer'), 'balance', gmt_card_balance(c.phone_key));
end $$;

-- إيقاف البطاقة من صاحبها (ضاع الموبايل): كلّ الأجهزة بتطلع. رابط جديد من الموظّف بيرجّعها
create or replace function public.gmt_card_stop(p_key text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare c gmt_cards;
begin
  c := gmt_card_by_key(p_key); if c.id is null then return jsonb_build_object('ok', false, 'why', 'card'); end if;
  update gmt_cards set blocked_at = now(), block_reason = 'أوقفها صاحبها' where id = c.id;
  update gmt_card_keys set revoked_at = now() where card_id = c.id and revoked_at is null;
  update gmt_card_tokens set exp = now() where card_id = c.id and used_at is null and exp > now();
  update gmt_card_push set disabled_at = now() where card_id = c.id and disabled_at is null;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.gmt_card_subscribe(p_key text, p_endpoint text, p_p256dh text, p_auth text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare c gmt_cards;
begin
  c := gmt_card_by_key(p_key); if c.id is null then return jsonb_build_object('ok', false, 'why', 'card'); end if;
  if coalesce(p_endpoint, '') !~ '^https://(fcm\.googleapis\.com|web\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com|[a-z0-9.-]+\.push\.apple\.com)/' or length(p_endpoint) > 1000
     or coalesce(p_p256dh, '') !~ '^[A-Za-z0-9_-]{87}$' or coalesce(p_auth, '') !~ '^[A-Za-z0-9_-]{22}$' then return jsonb_build_object('ok', false, 'why', 'push'); end if;
  insert into gmt_card_push (card_id, endpoint, p256dh, auth) values (c.id, p_endpoint, p_p256dh, p_auth)
    on conflict (endpoint) do update set card_id = excluded.card_id, p256dh = excluded.p256dh, auth = excluded.auth, disabled_at = null, fail_count = 0;
  return jsonb_build_object('ok', true);
end $$;

-- ═══ الموظّف (جلسة x-gmt-session) ═══
-- رابط التفعيل لصاحب قسيمة: الرقم المرجَّع هو المسجَّل على القسيمة بس
create or replace function public.gmt_card_link(p_code text) returns jsonb
language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare s gmt_sessions; v gmt_vouchers; c gmt_cards; t text;
begin
  s := gmt_voucher_actor(); if s.th is null then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  select * into v from gmt_vouchers where code = upper(btrim(coalesce(p_code, ''))) and voided_at is null and phone_key is not null;
  if not found then return jsonb_build_object('ok', false, 'why', 'missing'); end if;
  select * into v from gmt_vouchers where phone_key = v.phone_key order by created_at, id limit 1;   -- رقم البطاقة = أوّل قسيمة للشخص
  insert into gmt_cards (number, phone_key, phone, customer_name, created_by) values (gmt_card_number(v.code), v.phone_key, v.phone, v.customer_name, s.name) on conflict (phone_key) do nothing;
  update gmt_cards set blocked_at = null, block_reason = null where phone_key = v.phone_key returning * into c;
  t := translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/=' || chr(10), '-_');
  update gmt_card_tokens set exp = now() where card_id = c.id and used_at is null and exp > now();   -- الأحدث بس صالح
  insert into gmt_card_tokens (card_id, th, exp, created_by) values (c.id, gmt_card_h(t), now() + interval '72 hours', s.name);
  return jsonb_build_object('ok', true, 'token', t, 'phone', c.phone, 'number', c.number);
end $$;

-- حقيقة دفعات الأوردرات (الملاحظة اللي بالأوردر ما بتكفي)
create or replace function public.gmt_card_pays_of(p_orders text[]) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare s gmt_sessions;
begin
  s := gmt_voucher_actor(); if s.th is null then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  return jsonb_build_object('ok', true, 'list', (select coalesce(jsonb_agg(jsonb_build_object('order', p.order_ref, 'amount', p.amount, 'status', p.status, 'number', c.number, 'name', c.customer_name)), '[]')
    from gmt_card_pays p join gmt_cards c on c.id = p.card_id where p.order_ref = any (p_orders[1:500])));
end $$;

create or replace function public.gmt_card_refund_order(p_order text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare s gmt_sessions;
begin
  s := gmt_voucher_actor(); if s.th is null then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  return jsonb_build_object('ok', true, 'restored', gmt_card_reverse(p_order, coalesce(s.name, 'موظّف')));
end $$;

-- ═══ الدفع بالفرع: الخصم بصير مع حفظ الفاتورة، وبإذن من موبايل صاحب البطاقة ═══
-- أ) الزبون بيعرض رمز (٣ دقايق) والموظّف بيمسحه
create or replace function public.gmt_card_show(p_key text) returns jsonb
language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare c gmt_cards; v text;
begin
  c := gmt_card_by_key(p_key); if c.id is null then return jsonb_build_object('ok', false, 'why', 'card'); end if;
  update gmt_card_oks set exp = now() where card_id = c.id and kind = 'show' and approved_at is null and exp > now();   -- الأحدث بس صالح
  loop
    v := lpad((('x' || encode(extensions.gen_random_bytes(5), 'hex'))::bit(40)::bigint % 100000000)::text, 8, '0');
    begin
      insert into gmt_card_oks (th, kind, card_id, exp) values (gmt_card_h('show:' || v), 'show', c.id, now() + interval '3 minutes'); exit;
    exception when unique_violation then null; end;
  end loop;
  return jsonb_build_object('ok', true, 'code', v, 'secs', 180, 'balance', gmt_card_balance(c.phone_key));
end $$;

create or replace function public.gmt_card_take(p_code text) returns jsonb   -- الموظّف مسح الرمز
language plpgsql security definer set search_path to 'public' as $$
declare s gmt_sessions; o gmt_card_oks; c gmt_cards;
begin
  s := gmt_voucher_actor(); if s.th is null then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  select * into o from gmt_card_oks where th = gmt_card_h('show:' || coalesce(p_code, '')) and kind = 'show' for update;
  if not found then return jsonb_build_object('ok', false, 'why', 'code'); end if;
  if o.used_at is not null then return jsonb_build_object('ok', false, 'why', 'used'); end if;
  if o.exp <= now() then return jsonb_build_object('ok', false, 'why', 'expired'); end if;
  select * into c from gmt_cards where id = o.card_id and blocked_at is null;
  if not found then return jsonb_build_object('ok', false, 'why', 'blocked'); end if;
  if o.approved_at is null then update gmt_card_oks set approved_at = now(), created_by = s.name, exp = now() + interval '30 minutes' where id = o.id; end if;
  return jsonb_build_object('ok', true, 'id', o.id, 'name', c.customer_name, 'phone', c.phone, 'number', c.number, 'balance', gmt_card_balance(c.phone_key));
end $$;

-- ب) الشاشة بتعرض QR بمبلغ الفاتورة، والزبون بيمسحه وبيوافق من موبايله (١٠ دقايق)
create or replace function public.gmt_card_ask(p_amount numeric, p_label text) returns jsonb
language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare s gmt_sessions; t text; a numeric := round(p_amount, 2); i bigint;
begin
  s := gmt_voucher_actor(); if s.th is null then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  if a is null or a <= 0 or a > 100000 then return jsonb_build_object('ok', false, 'why', 'amount'); end if;
  t := translate(encode(extensions.gen_random_bytes(18), 'base64'), '+/=', '-_');
  insert into gmt_card_oks (th, kind, amount, label, created_by, exp) values (gmt_card_h('ask:' || t), 'ask', a, left(p_label, 80), s.name, now() + interval '10 minutes') returning id into i;
  return jsonb_build_object('ok', true, 'id', i, 'token', t);
end $$;

create or replace function public.gmt_card_ask_see(p_key text, p_token text, p_ok boolean default false) returns jsonb   -- p_ok = الزبون كبس «ادفع»
language plpgsql security definer set search_path to 'public' as $$
declare c gmt_cards; o gmt_card_oks; b numeric;
begin
  c := gmt_card_by_key(p_key); if c.id is null then return jsonb_build_object('ok', false, 'why', 'card'); end if;
  select * into o from gmt_card_oks where th = gmt_card_h('ask:' || coalesce(p_token, '')) and kind = 'ask' for update;
  if not found then return jsonb_build_object('ok', false, 'why', 'code'); end if;
  if o.approved_at is not null then
    if o.card_id = c.id then return jsonb_build_object('ok', true, 'done', true, 'pay', o.amount); end if;
    return jsonb_build_object('ok', false, 'why', 'used');
  end if;
  if o.exp <= now() then return jsonb_build_object('ok', false, 'why', 'expired'); end if;
  b := gmt_card_balance(c.phone_key);
  if b <= 0 then return jsonb_build_object('ok', false, 'why', 'balance', 'balance', b); end if;
  if p_ok then update gmt_card_oks set card_id = c.id, amount = least(o.amount, b), approved_at = now(), exp = now() + interval '30 minutes' where id = o.id; end if;
  return jsonb_build_object('ok', true, 'done', p_ok, 'total', o.amount, 'pay', least(o.amount, b), 'label', o.label, 'balance', b);   -- الرصيد أقلّ ⇒ الباقي كاش
end $$;

create or replace function public.gmt_card_ask_state(p_id bigint) returns jsonb   -- الشاشة بتسأل: وافق؟
language plpgsql security definer set search_path to 'public' as $$
declare s gmt_sessions; o gmt_card_oks; c gmt_cards;
begin
  s := gmt_voucher_actor(); if s.th is null then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  select * into o from gmt_card_oks where id = p_id and kind = 'ask'; if not found then return jsonb_build_object('ok', false, 'why', 'code'); end if;
  if o.approved_at is null then return jsonb_build_object('ok', true, 'wait', o.exp > now()); end if;
  select * into c from gmt_cards where id = o.card_id;
  return jsonb_build_object('ok', true, 'id', o.id, 'pay', o.amount, 'name', c.customer_name, 'phone', c.phone, 'number', c.number, 'balance', gmt_card_balance(c.phone_key));
end $$;

-- الخصم نفسه (مع حفظ الفاتورة). الإرجاع بعدين بـgmt_voucher_restore الموجودة على نفس ref
create or replace function public.gmt_card_sale(p_id bigint, p_amount numeric, p_ref text) returns jsonb
language plpgsql security definer set search_path to 'public' as $$
declare s gmt_sessions; o gmt_card_oks; c gmt_cards; a numeric := round(p_amount, 2);
begin
  s := gmt_voucher_actor(); if s.th is null then return jsonb_build_object('ok', false, 'why', 'staff_only'); end if;
  if a is null or a <= 0 or coalesce(p_ref, '') !~ '^sale:.{3,80}$' then return jsonb_build_object('ok', false, 'why', 'amount'); end if;
  select * into o from gmt_card_oks where id = p_id for update; if not found then return jsonb_build_object('ok', false, 'why', 'code'); end if;
  if o.used_at is not null then
    if o.used_ref = p_ref and o.used_amount = a then return jsonb_build_object('ok', true, 'dup', true, 'paid', a); end if;
    return jsonb_build_object('ok', false, 'why', 'used');
  end if;
  if o.approved_at is null or o.exp <= now() then return jsonb_build_object('ok', false, 'why', 'expired'); end if;
  if o.amount is not null and a > o.amount then return jsonb_build_object('ok', false, 'why', 'over', 'max', o.amount); end if;
  select * into c from gmt_cards where id = o.card_id for update;
  if c.blocked_at is not null then return jsonb_build_object('ok', false, 'why', 'blocked'); end if;
  if not gmt_card_draw(c.id, p_ref, 'cardsale:' || o.id, a, coalesce(s.name, 'موظّف')) then return jsonb_build_object('ok', false, 'why', 'balance', 'balance', gmt_card_balance(c.phone_key)); end if;
  update gmt_card_oks set used_at = now(), used_ref = p_ref, used_amount = a where id = o.id;
  return jsonb_build_object('ok', true, 'paid', a, 'balance', gmt_card_balance(c.phone_key), 'number', c.number);
end $$;

-- ═══ المحفّزات (فشلها ما بيوقف الأوردر ولا الصرف) ═══
-- أوردر رجع أو انحذف (بجلسة موظّف) ⇒ المبلغ بيرجع للبطاقة · رجع من الحذف ⇒ بينخصم من جديد · وصل متأخّر بعد استرجاع ⇒ بينخصم
create or replace function public.gmt_card_order_trg() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare s gmt_sessions; was boolean; gone boolean;
begin
  begin
    if new.order_number is null then return new; end if;
    if tg_op = 'INSERT' then
      if exists (select 1 from gmt_card_pays where order_ref = new.order_number and status = 'reversed' and reversed_by in ('customer', 'sweep')) then
        perform gmt_card_reapply(new.order_number);
      end if;
      return new;
    end if;
    was := coalesce(old.status, '') = 'returned' or coalesce(old.is_deleted, false);
    gone := coalesce(new.status, '') = 'returned' or coalesce(new.is_deleted, false);
    if was = gone then return new; end if;
    if not exists (select 1 from gmt_card_pays where order_ref = new.order_number) then return new; end if;
    s := gmt_voucher_actor(); if s.th is null then return new; end if;
    if gone then perform gmt_card_reverse(new.order_number, coalesce(s.name, 'موظّف'));
    else perform gmt_card_reapply(new.order_number); end if;
  exception when others then raise warning 'gmt_card_order_trg: %', sqlerrm;
  end;
  return new;
end $$;
drop trigger if exists gmt_card_order on public.gmt_orders;
create trigger gmt_card_order after insert or update on public.gmt_orders for each row execute function public.gmt_card_order_trg();

-- إشعار بكلّ حركة على رصيد صاحب بطاقة (بينبعت بنفس صفّ إشعارات الزبائن)
create or replace function public.gmt_card_event(p_phone_key text, p_title text, p_body text) returns void
language plpgsql security definer set search_path to 'public' as $$
declare c gmt_cards;
begin
  select * into c from gmt_cards where phone_key = p_phone_key;
  if not found or not exists (select 1 from gmt_card_push where card_id = c.id and disabled_at is null) then return; end if;
  insert into gmt_customer_events (order_id, kind, data) values ('card:' || c.id, 'card',
    jsonb_build_object('title', p_title, 'num', p_body));
end $$;

create or replace function public.gmt_card_move_trg() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare v gmt_vouchers; f constant text := 'FM999999990.00';
begin
  begin
    if tg_table_name = 'gmt_vouchers' then
      perform gmt_card_event(new.phone_key, '➕ أُضيف إلى رصيد بطاقتكم', to_char(new.amount, f) || ' $ — الرصيد المتاح الآن ' || to_char(gmt_card_balance(new.phone_key), f) || ' $');
    else
      select * into v from gmt_vouchers where id = new.voucher_id;
      perform gmt_card_event(v.phone_key, case new.kind when 'spend' then '💳 خُصم من رصيد بطاقتكم' when 'restore' then '↩️ أُعيد إلى رصيد بطاقتكم' else '⛔ أُلغي من رصيد بطاقتكم' end,
        to_char(new.amount, f) || ' $ — الرصيد المتاح الآن ' || to_char(gmt_card_balance(v.phone_key), f) || ' $');
    end if;
  exception when others then raise warning 'gmt_card_move_trg: %', sqlerrm;
  end;
  return null;
end $$;
-- مؤجَّل لآخر العمليّة: الرصيد بالإشعار هو الرصيد بعد الحركة
drop trigger if exists gmt_card_move on public.gmt_voucher_moves;
create constraint trigger gmt_card_move after insert on public.gmt_voucher_moves deferrable initially deferred for each row execute function public.gmt_card_move_trg();
drop trigger if exists gmt_card_add on public.gmt_vouchers;
create constraint trigger gmt_card_add after insert on public.gmt_vouchers deferrable initially deferred for each row execute function public.gmt_card_move_trg();

-- ═══ الصلاحيات ═══
revoke all on function public.gmt_card_h(text), public.gmt_card_number(text), public.gmt_card_balance(text), public.gmt_card_by_key(text),
  public.gmt_card_draw(bigint, text, text, numeric, text), public.gmt_card_reverse(text, text), public.gmt_card_reapply(text), public.gmt_card_event(text, text, text),
  public.gmt_card_order_trg(), public.gmt_card_move_trg() from public, anon, authenticated;
revoke all on function public.gmt_card_activate(text, text), public.gmt_card_me(text), public.gmt_card_pay(text, text, numeric), public.gmt_card_unpay(text, text),
  public.gmt_card_stop(text), public.gmt_card_subscribe(text, text, text, text), public.gmt_card_link(text), public.gmt_card_pays_of(text[]), public.gmt_card_refund_order(text),
  public.gmt_card_show(text), public.gmt_card_take(text), public.gmt_card_ask(numeric, text), public.gmt_card_ask_see(text, text, boolean), public.gmt_card_ask_state(bigint), public.gmt_card_sale(bigint, numeric, text) from public;
grant execute on function public.gmt_card_activate(text, text), public.gmt_card_me(text), public.gmt_card_pay(text, text, numeric), public.gmt_card_unpay(text, text),
  public.gmt_card_stop(text), public.gmt_card_subscribe(text, text, text, text), public.gmt_card_link(text), public.gmt_card_pays_of(text[]), public.gmt_card_refund_order(text),
  public.gmt_card_show(text), public.gmt_card_take(text), public.gmt_card_ask(numeric, text), public.gmt_card_ask_see(text, text, boolean), public.gmt_card_ask_state(bigint), public.gmt_card_sale(bigint, numeric, text) to anon, authenticated;
