-- SH-Y01 سجلّ القطع (المالك وافق على الجداول الأربعة: سجلّ 3141 · الدراسة docs/studies/SH-Y01.md)
-- الجداول الموجودة ما بتنلمس: لا عمود ولا مشغّل (trigger). السجلّ بيقراهم وبيضيف عنده الأحداث الناقصة لمّا ينفتح (gmt__unit_sync).
-- الجداول مسكّرة: ما بتنقرا ولا بتنكتب إلا من gmt_unit() بجلسة موظّف. إعادة التشغيل آمنة.

create table if not exists gmt_units (
  id bigint generated always as identity primary key,
  code text unique,
  kind text not null check (kind in ('stock','repair')),
  owner text not null check (owner in ('company','customer')),
  title text, product_id uuid, serial text, serial_norm text,
  state text, place text,
  src text not null check (src in ('serial','repair')), src_id text not null, src_ref text, src_sig text,
  created_at timestamptz not null default now(), last_at timestamptz,
  unique (src, src_id));
create index if not exists gmt_units_serial_i on gmt_units (serial_norm);

create table if not exists gmt_unit_events (
  id bigint generated always as identity primary key,
  unit_id bigint not null references gmt_units(id),
  ev text not null, from_state text, to_state text, off_flow boolean not null default false,
  branch_key text, ref text, by_name text, reason text, note text,
  src_at timestamptz, at timestamptz not null default now(),
  corrects bigint references gmt_unit_events(id),
  op_key text not null unique);
create index if not exists gmt_unit_events_unit_i on gmt_unit_events (unit_id, id);

create table if not exists gmt_unit_flows (
  kind text not null, from_state text not null, to_state text not null, primary key (kind, from_state, to_state));

create table if not exists gmt_unit_contacts (
  unit_id bigint primary key references gmt_units(id), name text, phone text, updated_at timestamptz not null default now());

alter table gmt_units enable row level security;
alter table gmt_unit_events enable row level security;
alter table gmt_unit_flows enable row level security;
alter table gmt_unit_contacts enable row level security;
revoke all on gmt_units, gmt_unit_events, gmt_unit_flows, gmt_unit_contacts from public, anon, authenticated;

insert into gmt_unit_flows (kind, from_state, to_state) values
  ('stock','-','in_stock'),('stock','-','sold'),('stock','in_stock','sold'),('stock','sold','returned'),('stock','returned','in_stock'),
  ('stock','returned','sold'),('stock','in_stock','void'),('stock','returned','void'),
  ('repair','-','new'),('repair','new','shipped'),('repair','new','received'),('repair','shipped','received'),('repair','received','checking'),
  ('repair','checking','report'),('repair','report','repairing'),('repair','repairing','ready'),('repair','report','ready'),('repair','ready','returned'),
  ('repair','new','cancelled'),('repair','shipped','cancelled'),('repair','received','cancelled'),('repair','checking','cancelled'),('repair','report','cancelled')
on conflict do nothing;

-- السجلّ إضافة فقط
create or replace function gmt__unit_ev_lock() returns trigger language plpgsql as $$
begin raise exception 'GMT: سجلّ القطع ما بيتعدّل ولا بينمسح. التصحيح سطر جديد'; end $$;
drop trigger if exists gmt_unit_ev_lock on gmt_unit_events;
create trigger gmt_unit_ev_lock before update or delete on gmt_unit_events for each row execute function gmt__unit_ev_lock();
drop trigger if exists gmt_unit_ev_lock_t on gmt_unit_events;
create trigger gmt_unit_ev_lock_t before truncate on gmt_unit_events for each statement execute function gmt__unit_ev_lock();

-- قبل كلّ سطر: الوضع السابق من القطعة نفسها · الوقت من الخادم · التصحيح لازم أصل من نفس القطعة وسبب
create or replace function gmt__unit_ev_before() returns trigger language plpgsql set search_path to 'public' as $$
declare u gmt_units;
begin
  select * into u from gmt_units where id = new.unit_id for update;
  new.at := now(); new.from_state := u.state; new.off_flow := false;
  if new.ev = 'correct' then
    if new.corrects is null or not exists (select 1 from gmt_unit_events e where e.id = new.corrects and e.unit_id = new.unit_id) then raise exception 'GMT: اختار السطر اللي بدّك تصحّحه'; end if;
    if length(btrim(coalesce(new.reason,''))) < 3 then raise exception 'GMT: اكتب سبب التصحيح'; end if;
    if length(btrim(coalesce(new.note,''))) < 2 then raise exception 'GMT: اكتب شو الصحيح'; end if;
    new.to_state := null;
  elsif new.corrects is not null then raise exception 'GMT: الربط بسطر قديم للتصحيح بس';
  end if;
  if new.to_state is not null and new.to_state is distinct from u.state then
    new.off_flow := not exists (select 1 from gmt_unit_flows f where f.kind = u.kind and f.from_state = coalesce(u.state,'-') and f.to_state = new.to_state);
  end if;
  return new;
end $$;
drop trigger if exists gmt_unit_ev_before on gmt_unit_events;
create trigger gmt_unit_ev_before before insert on gmt_unit_events for each row execute function gmt__unit_ev_before();

-- الوضع الحالي بيتحدّث من السجلّ بس
create or replace function gmt__unit_ev_after() returns trigger language plpgsql set search_path to 'public' as $$
begin
  update gmt_units set state = coalesce(new.to_state, state), place = coalesce(new.branch_key, place), last_at = greatest(coalesce(last_at, '-infinity'), coalesce(new.src_at, new.at)) where id = new.unit_id;
  return null;
end $$;
drop trigger if exists gmt_unit_ev_after on gmt_unit_events;
create trigger gmt_unit_ev_after after insert on gmt_unit_events for each row execute function gmt__unit_ev_after();

create or replace function gmt__ts(t text) returns timestamptz language plpgsql stable as $$
begin return t::timestamptz; exception when others then return null; end $$;

-- قراءة الأحداث الناقصة من سجلّ الأرقام وطلبات الصيانة. المفتاح = بصمة السطر الأصلي ⇒ نفس السطر مرّة وحدة، وسطر تغيّر بالأصل ⇒ حدث جديد والقديم بيضلّ
create or replace function gmt__unit_sync(p_max int default 200) returns int language plpgsql security definer set search_path to 'public' as $$
declare r record; u gmt_units; h jsonb; v_to text; v_br text; n int := 0; v_last bigint;
begin
  perform pg_advisory_xact_lock(hashtext('gmt_unit_sync'));
  for r in
    select * from (
      select 'serial' src, s.id::text sid, null::text ref, 'stock' kind, 'company' own, s.product_name title, s.product_id pid, s.code serial, s.status st, s.branch_key br,
             case when jsonb_typeof(s.history) = 'array' then s.history else '[]'::jsonb end hist, s.void_reason why, s.customer_name cn, s.customer_phone cp, s.created_at ca, s.created_by cb,
             md5(concat_ws('|', s.history::text, s.status, s.branch_key, s.product_name, s.code, s.customer_name, s.customer_phone)) sig
        from gmt_serials s
      union all
      select 'repair', x.id::text, x.code, 'repair', 'customer', x.device, null, x.serial, x.status, null,
             case when jsonb_typeof(x.hist) = 'array' then x.hist else '[]'::jsonb end, null, x.name, x.phone, x.created_at, null,
             md5(concat_ws('|', x.hist::text, x.status, x.device, x.serial, x.name, x.phone, x.code)) from gmt_repairs x) z
    where not exists (select 1 from gmt_units g where g.src = z.src and g.src_id = z.sid and g.src_sig = z.sig)
    order by z.ca limit greatest(1, least(coalesce(p_max, 200), 1000))
  loop
    insert into gmt_units (kind, owner, src, src_id) values (r.kind, r.own, r.src, r.sid) on conflict (src, src_id) do nothing;
    update gmt_units set code = coalesce(code, 'U-' || case when id < 1000000 then lpad(id::text, 6, '0') else id::text end), title = r.title, product_id = r.pid, serial = nullif(btrim(r.serial), ''),
      serial_norm = nullif(upper(regexp_replace(coalesce(r.serial,''), '[\s_.:/-]', '', 'g')), ''), src_ref = r.ref, src_sig = r.sig
      where src = r.src and src_id = r.sid returning * into u;
    if r.cn is not null or r.cp is not null then
      insert into gmt_unit_contacts (unit_id, name, phone) values (u.id, r.cn, r.cp) on conflict (unit_id) do update set name = excluded.name, phone = excluded.phone, updated_at = now()
        where (gmt_unit_contacts.name, gmt_unit_contacts.phone) is distinct from (excluded.name, excluded.phone);
    end if;
    for h in select e || jsonb_build_object('__last', o = jsonb_array_length(r.hist)) from jsonb_array_elements(r.hist) with ordinality t(e, o) where jsonb_typeof(e) = 'object' order by o loop
      v_br := case when (h->>'__last')::boolean then r.br end; h := h - '__last';   -- مكان القطعة هلّق بينكتب مع آخر سطر
      if r.src = 'repair' then v_to := h->>'s';
      else v_to := case h->>'ev' when 'registered' then 'in_stock' when 'purchase_received' then 'in_stock' when 'in_stock' then 'in_stock' when 'sold' then 'sold' when 'returned' then 'returned' when 'void' then 'void' end; end if;
      insert into gmt_unit_events (unit_id, ev, to_state, branch_key, ref, by_name, src_at, op_key)
        values (u.id, coalesce(case when r.src = 'repair' then 'state' else h->>'ev' end, 'note'), v_to, v_br, left(h->>'ref', 200), left(h->>'by', 80), gmt__ts(h->>'at'), r.src || ':' || r.sid || ':' || md5(h::text)) on conflict (op_key) do nothing;
      if found then n := n + 1; end if;
    end loop;
    select * into u from gmt_units where id = u.id;
    v_br := case when r.br is distinct from u.place then r.br end;
    -- أوّل تسجيل: المكان بس. بعدها: وضع أو مكان تغيّر والسجلّ الأصلي ما قال ليش ⇒ بيبيّن سطر لحاله
    if (r.st is not null and r.st is distinct from u.state) or v_br is not null then
      select max(id) into v_last from gmt_unit_events where unit_id = u.id;
      insert into gmt_unit_events (unit_id, ev, to_state, branch_key, reason, op_key)
        values (u.id, case when r.st is distinct from u.state then 'seen' else 'place' end, r.st, v_br, r.why, r.src || ':' || r.sid || ':now:' || coalesce(v_last, 0)) on conflict (op_key) do nothing;
      if found then n := n + 1; end if;
    end if;
  end loop;
  return n;
end $$;

-- الباب الوحيد: track بحث وتاريخ · list قائمة · note ملاحظة · correct تصحيح (للإدارة)
create or replace function gmt_unit(p_op text, p jsonb default '{}'::jsonb) returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare c record; q text; qn text; ids bigint[]; v_u bigint; v_op text; e gmt_unit_events;
begin
  select * into c from gmt__caller(); if c.role is null then raise exception 'GMT_LOGIN'; end if;
  if p_op in ('track','list') then
    perform gmt__unit_sync(200);
    q := left(btrim(translate(coalesce(p->>'q',''), '٠١٢٣٤٥٦٧٨٩', '0123456789')), 80); qn := upper(regexp_replace(q, '[\s_.:/-]', '', 'g'));
    if p_op = 'track' then
      if length(qn) < 3 then return jsonb_build_object('units', '[]'::jsonb); end if;
      select array_agg(id) into ids from gmt_units where code = upper(q) or src_ref = upper(q) or serial_norm = qn;
      if ids is not null then select array_agg(distinct g.id) into ids from gmt_units g where g.id = any(ids) or g.serial_norm in (select serial_norm from gmt_units where id = any(ids)); end if;
    else
      select array_agg(id) into ids from (select id from gmt_units where (coalesce(p->>'kind','') = '' or kind = p->>'kind') and (coalesce(p->>'state','') = '' or state = p->>'state')
        and (q = '' or title ilike '%' || replace(replace(replace(q, '\', '\\'), '%', '\%'), '_', '\_') || '%' or (length(qn) >= 3 and serial_norm like '%' || replace(qn, '\', '') || '%') or code = upper(q) or src_ref = upper(q))
        order by last_at desc nulls last, id desc limit 100) z;
    end if;
    return jsonb_build_object('admin', c.role = 'admin', 'total', (select count(*) from gmt_units), 'units', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', u.id, 'code', u.code, 'kind', u.kind, 'owner', u.owner, 'title', u.title, 'product_id', u.product_id, 'serial', u.serial, 'state', u.state, 'place', u.place, 'ref', u.src_ref, 'last_at', u.last_at,
        'who', k.name, 'phone', case when c.role = 'admin' or (u.place is not null and u.place = c.branch) then k.phone end,
        'events', case when p_op = 'track' then (select jsonb_agg(jsonb_build_object('id', x.id, 'ev', x.ev, 'from', x.from_state, 'to', x.to_state, 'off', x.off_flow, 'branch', x.branch_key, 'ref', x.ref, 'by', x.by_name,
            'reason', x.reason, 'note', x.note, 'at', coalesce(x.src_at, x.at), 'corrects', x.corrects) order by coalesce(x.src_at, x.at), x.id) from gmt_unit_events x where x.unit_id = u.id) end)
        order by u.last_at desc nulls last, u.id desc), '[]'::jsonb) from gmt_units u left join gmt_unit_contacts k on k.unit_id = u.id where u.id = any(ids)));
  end if;
  if p_op not in ('note','correct') then raise exception 'GMT: أمر غير معروف'; end if;
  v_op := btrim(coalesce(p->>'op','')); if length(v_op) < 8 or length(v_op) > 80 then raise exception 'GMT: حدّث الصفحة وجرّب من جديد'; end if;
  if p_op = 'correct' and c.role <> 'admin' then raise exception 'GMT: التصحيح للإدارة. اكتب ملاحظة والإدارة بتصحّح'; end if;
  if p_op = 'note' and length(btrim(coalesce(p->>'note',''))) < 2 then raise exception 'GMT: اكتب الملاحظة'; end if;
  select id into v_u from gmt_units where id = (p->>'unit')::bigint; if v_u is null then raise exception 'GMT: القطعة مو موجودة'; end if;
  insert into gmt_unit_events (unit_id, ev, by_name, reason, note, corrects, op_key)
    values (v_u, p_op, c.name, left(btrim(p->>'reason'), 300), left(btrim(p->>'note'), 500), case when p_op = 'correct' then (p->>'event')::bigint end, 'op:' || v_op) on conflict (op_key) do nothing returning * into e;
  return jsonb_build_object('ok', true, 'again', e.id is null);
end $$;

revoke all on function gmt__unit_ev_lock(), gmt__unit_ev_before(), gmt__unit_ev_after(), gmt__ts(text), gmt__unit_sync(int), gmt_unit(text, jsonb) from public, anon, authenticated;
grant execute on function gmt_unit(text, jsonb) to anon, authenticated;
