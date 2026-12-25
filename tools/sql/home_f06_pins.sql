-- (HOME-F06 · موافقة المالك seq 2727) رمز فتح التطبيق: قفل شاشة بس، مو كلمة سرّ حساب. الجدول مسكّر، والأدمن بيشوف الرمز من دالّة وكلّ مشاهدة بتنكتب بالسجلّ (بلا الرمز).
-- بيحتاج gmt__caller() من lns_f57_talks.sql
create table if not exists public.gmt_pins (who text primary key, name text, pin text check (pin ~ '^[0-9]{4,6}$'), salt text, set_at timestamptz not null default now(), set_by text);
alter table public.gmt_pins enable row level security; revoke all on public.gmt_pins from public, anon, authenticated;

create or replace function public.gmt__pin_out(p_who text) returns jsonb language sql stable security definer set search_path to 'public','extensions' as $f$
  select coalesce((select jsonb_build_object('set', true, 'salt', salt, 'hash', encode(digest(salt || pin, 'sha256'),'hex')) from gmt_pins where who = p_who and pin is not null), '{"set":false}'::jsonb) $f$;
revoke all on function public.gmt__pin_out(text) from public, anon, authenticated;

create or replace function public.gmt_pin_mine() returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare c record;
begin
  select * into c from gmt__caller(); if c.role is null then raise exception 'GMT_LOGIN'; end if;
  return gmt__pin_out(case when c.role = 'admin' then 'a:' || c.name else 'u:' || c.uid end);
end $f$;

create or replace function public.gmt_pin_set(p_pin text) returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $f$
declare c record; w text;
begin
  select * into c from gmt__caller(); if c.role is null then raise exception 'GMT_LOGIN'; end if;
  if p_pin is not null and p_pin !~ '^[0-9]{4,6}$' then raise exception 'الرمز من ٤ لـ٦ أرقام'; end if;
  w := case when c.role = 'admin' then 'a:' || c.name else 'u:' || c.uid end;
  insert into gmt_pins(who, name, pin, salt, set_by) values (w, c.name, p_pin, encode(gen_random_bytes(8),'hex'), c.name)
    on conflict (who) do update set name = excluded.name, pin = excluded.pin, salt = excluded.salt, set_at = now(), set_by = excluded.set_by;
  insert into gmt_audit(actor, action, entity, entity_id, entity_name) values (c.name, case when p_pin is null then 'pin_off' else 'pin_set' end, 'pin', w, c.name);
  return gmt__pin_out(w);
end $f$;

create or replace function public.gmt_pin_list() returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare c record;
begin
  select * into c from gmt__caller(); if c.role is distinct from 'admin' then raise exception 'GMT_LOGIN'; end if;
  return coalesce((select jsonb_agg(to_jsonb(x) order by x.branch, x.name) from (select 'u:' || u.id as who, coalesce(u.display_name, u.username) as name, u.branch_key as branch, p.pin is not null as set, case when p.pin is not null then p.set_at end as at
    from gmt_users u left join gmt_pins p on p.who = 'u:' || u.id where u.is_active and coalesce(u.approved, true)) x), '[]'::jsonb);
end $f$;

create or replace function public.gmt_pin_show(p_who text) returns text language plpgsql security definer set search_path to 'public' as $f$
declare c record; r gmt_pins;
begin
  select * into c from gmt__caller(); if c.role is distinct from 'admin' then raise exception 'GMT_LOGIN'; end if;
  select * into r from gmt_pins where who = p_who and who like 'u:%'; if not found or r.pin is null then return null; end if;
  insert into gmt_audit(actor, action, entity, entity_id, entity_name) values (c.name, 'pin_view', 'pin', p_who, r.name);
  return r.pin;
end $f$;

create or replace function public.gmt_pin_clear(p_who text) returns boolean language plpgsql security definer set search_path to 'public' as $f$
declare c record; n text;
begin
  select * into c from gmt__caller(); if c.role is distinct from 'admin' then raise exception 'GMT_LOGIN'; end if;
  update gmt_pins set pin = null, set_at = now(), set_by = c.name where who = p_who and who like 'u:%' returning name into n; if not found then return false; end if;
  insert into gmt_audit(actor, action, entity, entity_id, entity_name) values (c.name, 'pin_off', 'pin', p_who, n);
  return true;
end $f$;
revoke all on function public.gmt_pin_mine(), public.gmt_pin_set(text), public.gmt_pin_list(), public.gmt_pin_show(text), public.gmt_pin_clear(text) from public;
grant execute on function public.gmt_pin_mine(), public.gmt_pin_set(text), public.gmt_pin_list(), public.gmt_pin_show(text), public.gmt_pin_clear(text) to anon, authenticated;
