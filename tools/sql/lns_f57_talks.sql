-- (LNS-F57 · موافقة المالك seq 2727) رسائل بين النقطة والإدارة، كلّ محادثة مربوطة بشي. الجدولين مسكّرين: الوصول من الدوالّ بس وبجلسة خادم.
create or replace function public.gmt__caller(out role text, out uid uuid, out name text, out branch text)
language plpgsql stable security definer set search_path to 'public','extensions' as $f$
declare t text := gmt_req_hdr('x-gmt-session'); s gmt_sessions;
begin
  if t is null or length(t) < 32 then return; end if;
  select * into s from gmt_sessions x where x.th = encode(digest(t,'sha256'),'hex') and x.exp > now();
  if not found then return; end if;
  if s.role = 'admin' then role := 'admin'; name := s.name; return; end if;
  select 'staff', u.id, coalesce(u.display_name, u.username, ''), u.branch_key into role, uid, name, branch
    from gmt_users u where u.id = s.uid and u.is_active and coalesce(u.approved, true);
end $f$;
revoke all on function public.gmt__caller() from public, anon, authenticated;

create table if not exists public.gmt_talks (
  id bigint generated always as identity primary key, branch_key text not null, ref_type text not null default 'general', ref_id text, ref_label text,
  wait text not null default 'admin' check (wait in ('admin','branch','done')), created_by text, created_at timestamptz not null default now(),
  last_at timestamptz not null default now(), last_body text, un_admin int not null default 0, un_branch int not null default 0);
create table if not exists public.gmt_talk_msgs (
  id bigint generated always as identity primary key, talk_id bigint not null references public.gmt_talks(id), side text not null check (side in ('admin','branch')),
  who text, body text, img text, op text not null unique, at timestamptz not null default now());
create index if not exists gmt_talk_msgs_talk on public.gmt_talk_msgs(talk_id, id);
create index if not exists gmt_talks_last on public.gmt_talks(last_at desc);
alter table public.gmt_talks enable row level security; alter table public.gmt_talk_msgs enable row level security;
revoke all on public.gmt_talks, public.gmt_talk_msgs from public, anon, authenticated;

create or replace function public.gmt_talk_send(p jsonb) returns jsonb
language plpgsql security definer set search_path to 'public' as $f$
declare c record; t gmt_talks; m gmt_talk_msgs; side text; br text; txt text := left(btrim(coalesce(p->>'body','')), 2000); im text := nullif(p->>'img',''); o text := nullif(p->>'op','');
  rt text := left(coalesce(nullif(p->>'ref_type',''),'general'),20); ri text := nullif(left(p->>'ref_id',80),''); rl text := left(p->>'ref_label',160); bn text;
begin
  select * into c from gmt__caller(); if c.role is null then raise exception 'GMT_LOGIN'; end if;
  if o is null or length(o) < 8 then raise exception 'رقم الرسالة ناقص'; end if;
  if txt = '' and im is null then raise exception 'الرسالة فاضية'; end if;
  if im is not null and (im !~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$' or length(im) > 900000) then raise exception 'الصورة كبيرة أو نوعها غلط'; end if;
  side := case when c.role = 'admin' then 'admin' else 'branch' end;
  perform pg_advisory_xact_lock(hashtext('gmt_talk'), hashtext(o));
  select * into m from gmt_talk_msgs x where x.op = o;
  if found then select * into t from gmt_talks where id = m.talk_id;
    if side = 'branch' and t.branch_key is distinct from c.branch then raise exception 'المحادثة مو لنقطتك'; end if;
    return jsonb_build_object('talk', t.id, 'msg', m.id, 'again', true); end if;
  if nullif(p->>'talk','') is not null then
    select * into t from gmt_talks where id = (p->>'talk')::bigint for update; if not found then raise exception 'المحادثة مو موجودة'; end if;
    if side = 'branch' and t.branch_key is distinct from c.branch then raise exception 'المحادثة مو لنقطتك'; end if;
  else
    br := case when side = 'branch' then c.branch else nullif(left(p->>'branch',40),'') end; if br is null then raise exception 'اختار النقطة'; end if;
    perform pg_advisory_xact_lock(hashtext('gmt_talk_ref'), hashtext(br || '|' || rt || '|' || coalesce(ri,'')));
    -- نفس الشي ونفس النقطة ⇐ نفس المحادثة. السؤال العامّ كلّ مرّة محادثة جديدة
    if ri is not null then select * into t from gmt_talks x where x.branch_key = br and x.ref_type = rt and x.ref_id = ri order by x.id desc limit 1 for update; end if;
    if t.id is null then insert into gmt_talks(branch_key, ref_type, ref_id, ref_label, created_by) values (br, rt, ri, rl, c.name) returning * into t; end if;
  end if;
  insert into gmt_talk_msgs(talk_id, side, who, body, img, op) values (t.id, side, c.name, txt, im, o) returning * into m;
  update gmt_talks set last_at = now(), last_body = coalesce(nullif(left(txt,140),''),'صورة'), wait = case when side = 'admin' then 'branch' else 'admin' end,
    un_admin = case when side = 'admin' then 0 else un_admin + 1 end, un_branch = case when side = 'admin' then un_branch + 1 else 0 end where id = t.id;
  select v.branch_name into bn from invoices v where v.branch_key = t.branch_key and v.branch_name <> v.branch_key order by v.created_at desc limit 1;
  perform gmt_push_enqueue(case when side = 'admin' then 'talk_branch' else 'talk_admin' end, t.branch_key, case when side = 'admin' then 'pos' else 'admin' end, 'gmt_talks', t.id::text,
    jsonb_build_object('t', case when side = 'admin' then 'رسالة من الإدارة' else 'رسالة من ' || coalesce(bn, t.branch_key) end || coalesce(' · ' || t.ref_label,''), 'b', c.name || ': ' || coalesce(nullif(left(txt,120),''),'صورة'),
      'u', case when side = 'admin' then 'pos.html?talk=' else 'admin_pos.html?talk=' end || t.id), 'talk:' || side || ':' || t.id, interval '0');
  return jsonb_build_object('talk', t.id, 'msg', m.id);
end $f$;

create or replace function public.gmt_talk_list(p_ref_type text default null, p_ref_id text default null) returns jsonb
language plpgsql stable security definer set search_path to 'public' as $f$
declare c record;
begin
  select * into c from gmt__caller(); if c.role is null then raise exception 'GMT_LOGIN'; end if;
  return coalesce((select jsonb_agg(to_jsonb(x) order by x.k, x.last_at desc) from (
    select t.id, t.branch_key, t.ref_type, t.ref_id, t.ref_label, t.wait, t.last_at, t.last_body, case when c.role = 'admin' then t.un_admin else t.un_branch end as un,
      case when t.wait = case when c.role = 'admin' then 'admin' else 'branch' end then 0 when t.wait = 'done' then 2 else 1 end as k
    from gmt_talks t where (c.role = 'admin' or t.branch_key = c.branch) and (p_ref_type is null or (t.ref_type = p_ref_type and t.ref_id = p_ref_id))
    order by 10, t.last_at desc limit 200) x), '[]'::jsonb);
end $f$;

create or replace function public.gmt_talk_open(p_id bigint) returns jsonb
language plpgsql security definer set search_path to 'public' as $f$
declare c record; t gmt_talks;
begin
  select * into c from gmt__caller(); if c.role is null then raise exception 'GMT_LOGIN'; end if;
  select * into t from gmt_talks where id = p_id;
  if not found or (c.role <> 'admin' and t.branch_key is distinct from c.branch) then raise exception 'المحادثة مو موجودة'; end if;
  if c.role = 'admin' and t.un_admin > 0 then update gmt_talks set un_admin = 0 where id = p_id; end if;
  if c.role <> 'admin' and t.un_branch > 0 then update gmt_talks set un_branch = 0 where id = p_id; end if;
  return jsonb_build_object('talk', to_jsonb(t), 'side', case when c.role = 'admin' then 'admin' else 'branch' end, 'msgs', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'side', m.side, 'who', m.who, 'body', m.body, 'img', m.img is not null, 'at', m.at) order by m.id)
    from (select * from gmt_talk_msgs where talk_id = p_id order by id desc limit 300) m), '[]'::jsonb));
end $f$;

create or replace function public.gmt_talk_img(p_msg bigint) returns text
language plpgsql stable security definer set search_path to 'public' as $f$
declare c record;
begin
  select * into c from gmt__caller(); if c.role is null then raise exception 'GMT_LOGIN'; end if;
  return (select m.img from gmt_talk_msgs m join gmt_talks t on t.id = m.talk_id where m.id = p_msg and (c.role = 'admin' or t.branch_key = c.branch));
end $f$;

create or replace function public.gmt_talk_done(p_id bigint, p_done boolean) returns boolean
language plpgsql security definer set search_path to 'public' as $f$
declare c record;
begin
  select * into c from gmt__caller(); if c.role is null then raise exception 'GMT_LOGIN'; end if;
  update gmt_talks t set wait = case when p_done then 'done' when c.role = 'admin' then 'admin' else 'branch' end where t.id = p_id and (c.role = 'admin' or t.branch_key = c.branch);
  return found;
end $f$;

create or replace function public.gmt_talk_count() returns int
language plpgsql stable security definer set search_path to 'public' as $f$
declare c record;
begin
  select * into c from gmt__caller(); if c.role is null then return null; end if;
  return (select count(*) from gmt_talks t where case when c.role = 'admin' then t.un_admin > 0 else t.branch_key = c.branch and t.un_branch > 0 end);
end $f$;
revoke all on function public.gmt_talk_send(jsonb), public.gmt_talk_list(text,text), public.gmt_talk_open(bigint), public.gmt_talk_img(bigint), public.gmt_talk_done(bigint,boolean), public.gmt_talk_count() from public;
grant execute on function public.gmt_talk_send(jsonb), public.gmt_talk_list(text,text), public.gmt_talk_open(bigint), public.gmt_talk_img(bigint), public.gmt_talk_done(bigint,boolean), public.gmt_talk_count() to anon, authenticated;
insert into gmt_notify_rules(kind, label, enabled, priority, to_admin, to_branch, groups, popup, mandatory, updated_at) values
  ('talk_admin', 'رسالة من نقطة بيع', true, 2, true, false, '{}', false, false, now()), ('talk_branch', 'رسالة من الإدارة للنقطة', true, 2, false, true, '{}', false, false, now()) on conflict (kind) do nothing;
