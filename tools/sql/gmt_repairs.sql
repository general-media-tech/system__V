-- (المالك 2804–2808 · 2860 · «كمل طلب الصيانة») طلب صيانة من الموقع. إضافة بس.
-- الجدول مسكّر كلّياً (RLS بلا سياسات): الزبون بيشوف طلبه بمفتاحه أو برقم جواله، والموظّف بجلسته. الإيصال جوّا الجدول، مو برابط عامّ.
create table if not exists public.gmt_repairs (
  id bigint generated always as identity primary key, code text unique, key_hash text not null,
  status text not null default 'new' check (status in ('new','shipped','received','checking','report','repairing','ready','returned','cancelled')),
  name text not null, phone text not null, whatsapp text, province text, social text, email text,
  device text not null, serial text, problem text not null, extras text, from_us boolean not null default false,
  fee_usd numeric not null default 4, fee_syp numeric, fx numeric,
  carrier text, tracking text, receipt_img text, shipment_id uuid,
  report jsonb, note text, hist jsonb not null default '[]', created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists gmt_repairs_phone on public.gmt_repairs (right(phone, 9));
alter table public.gmt_repairs enable row level security;
revoke all on public.gmt_repairs from anon, authenticated, public;

create or replace function public.gmt__repair_out(r public.gmt_repairs) returns jsonb language sql stable set search_path = public as $$
  select jsonb_build_object('code', r.code, 'status', r.status, 'name', split_part(r.name, ' ', 1), 'device', r.device, 'problem', r.problem, 'fee_syp', r.fee_syp, 'fee_usd', r.fee_usd,
    'carrier', r.carrier, 'tracking', r.tracking, 'has_receipt', r.receipt_img is not null, 'report', case when r.status in ('report','repairing','ready','returned') then r.report end,
    'hist', (select coalesce(jsonb_agg(jsonb_build_object('s', h->>'s', 'at', h->>'at')), '[]') from jsonb_array_elements(r.hist) h), 'created_at', r.created_at) $$;

create or replace function public.gmt_repair_fee() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('usd', 4, 'fx', f.approved, 'syp', ceil(4 * f.approved / 5) * 5) from (select approved from gmt_fx_rates where status = 'approved' and approved > 0 order by decided_at desc, id desc limit 1) f $$;

create or replace function public.gmt_repair_new(p jsonb) returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare d text := right(regexp_replace(translate(coalesce(p->>'phone',''), '٠١٢٣٤٥٦٧٨٩', '0123456789'), '\D', '', 'g'), 9); k text := encode(gen_random_bytes(12), 'hex'); f jsonb := gmt_repair_fee(); r gmt_repairs;
begin
  if length(d) < 9 then raise exception 'GMT: رقم الجوال غير مكتمل'; end if;
  if length(btrim(coalesce(p->>'name',''))) < 2 or length(btrim(coalesce(p->>'device',''))) < 2 or length(btrim(coalesce(p->>'problem',''))) < 5 then raise exception 'GMT: يرجى إكمال الاسم ونوع الجهاز ووصف العطل'; end if;
  perform pg_advisory_xact_lock(hashtext('gmt_repair_new'));
  if (select count(*) from gmt_repairs where right(phone, 9) = d and created_at > now() - interval '1 day') >= 5 or (select count(*) from gmt_repairs where created_at > now() - interval '1 hour') >= 40 then
    raise exception 'GMT: طلبات كثيرة خلال وقت قصير، يرجى المحاولة لاحقاً أو مراسلتنا على واتساب'; end if;
  insert into gmt_repairs (key_hash, name, phone, whatsapp, province, social, email, device, serial, problem, extras, from_us, fee_syp, fx, hist)
  values (encode(digest(k, 'sha256'), 'hex'), left(btrim(p->>'name'), 80), '0' || d, left(nullif(btrim(p->>'whatsapp'), ''), 20), left(nullif(btrim(p->>'province'), ''), 40), left(nullif(btrim(p->>'social'), ''), 120), left(nullif(btrim(p->>'email'), ''), 120),
    left(btrim(p->>'device'), 120), left(nullif(btrim(p->>'serial'), ''), 40), left(btrim(p->>'problem'), 2000), left(nullif(btrim(p->>'extras'), ''), 300), coalesce((p->>'from_us')::boolean, false),
    (f->>'syp')::numeric, (f->>'fx')::numeric, jsonb_build_array(jsonb_build_object('s', 'new', 'at', now()))) returning * into r;
  update gmt_repairs set code = 'R-' || lpad(r.id::text, 5, '0') where id = r.id returning * into r;
  begin insert into gmt_push_queue (kind, topic, data, dedupe_key, send_after) values ('repair_new', 'admin', jsonb_build_object('t', 'طلب صيانة جديد ' || r.code, 'b', r.device, 'u', 'orders.html?repairs=1'), 'repair_new:' || r.id, now()) on conflict do nothing; exception when others then null; end;
  return gmt__repair_out(r) || jsonb_build_object('key', k);
end $$;

create or replace function public.gmt__repair_find(p_code text, p_key text) returns public.gmt_repairs language sql stable security definer set search_path = public, extensions as $$
  select r from gmt_repairs r where r.code = upper(btrim(p_code)) and (r.key_hash = encode(digest(coalesce(p_key, ''), 'sha256'), 'hex')
    or (p_key ~ '^[0-9٠-٩ +-]{9,20}$' and length(regexp_replace(translate(p_key, '٠١٢٣٤٥٦٧٨٩', '0123456789'), '\D', '', 'g')) >= 9 and right(r.phone, 9) = right(regexp_replace(translate(p_key, '٠١٢٣٤٥٦٧٨٩', '0123456789'), '\D', '', 'g'), 9))) limit 1 $$;

create or replace function public.gmt_repair_track(p_code text, p_key text) returns jsonb language plpgsql security definer set search_path = public as $$
declare r gmt_repairs := gmt__repair_find(p_code, p_key); begin if r.id is null then return null; end if; return gmt__repair_out(r); end $$;

create or replace function public.gmt_repair_ship(p_code text, p_key text, p_tracking text, p_img text) returns jsonb language plpgsql security definer set search_path = public as $$
declare r gmt_repairs := gmt__repair_find(p_code, p_key); t text := left(regexp_replace(translate(coalesce(p_tracking,''), '٠١٢٣٤٥٦٧٨٩', '0123456789'), '[^0-9A-Za-z-]', '', 'g'), 40); sid uuid;
begin
  if r.id is null then raise exception 'GMT: لم يُعثر على الطلب'; end if;
  if r.status not in ('new', 'shipped') then raise exception 'GMT: وصل الجهاز إلينا، ولا حاجة إلى إرسال الإيصال'; end if;
  if t = '' and coalesce(p_img, '') = '' then raise exception 'GMT: يرجى إدخال رقم الإيصال أو إرفاق صورته'; end if;
  if coalesce(p_img, '') <> '' and (length(p_img) > 1200000 or p_img !~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$') then raise exception 'GMT: الصورة غير صالحة أو حجمها كبير'; end if;
  sid := r.shipment_id;
  if t <> '' then   -- نفس طبقة «شحنة جاية إلي» بالأوردرات: الحالة الحيّة والتنبيه لمّا توصل. بلا اسم الزبون ورقمه
    if sid is null then insert into gmt_shipments (ref_type, ref_id, ref_no, shipping_company, tracking_number, sender_name, reason, dest_branch, link_ref, phone4, created_by, voided)
      values ('inbound', 'repair:' || r.id, r.code, 'المفتي', t, 'صيانة ' || r.code, 'repair', 'haleb', r.code, '3715', 'الموقع', false) returning id into sid;
    else update gmt_shipments set tracking_number = t, updated_at = now() where id = sid; end if;
  end if;
  update gmt_repairs set status = 'shipped', carrier = 'المفتي', tracking = coalesce(nullif(t, ''), tracking), receipt_img = coalesce(nullif(p_img, ''), receipt_img), shipment_id = sid, updated_at = now(),
    hist = case when status = 'new' then hist || jsonb_build_object('s', 'shipped', 'at', now()) else hist end where id = r.id returning * into r;
  begin insert into gmt_push_queue (kind, topic, data, dedupe_key, send_after) values ('repair_shipped', 'admin', jsonb_build_object('t', 'جهاز صيانة انشحن إلنا ' || r.code, 'b', r.device || coalesce(' · المفتي ' || r.tracking, ''), 'u', 'orders.html?repairs=1'), 'repair_shipped:' || r.id, now()) on conflict do nothing; exception when others then null; end;
  return gmt__repair_out(r);
end $$;

create or replace function public.gmt_repair_staff(p_op text, p jsonb default '{}') returns jsonb language plpgsql security definer set search_path = public as $$
declare c record; r gmt_repairs; v_s text := p->>'status';
begin
  select * into c from gmt__caller(); if c.role is null then raise exception 'GMT_LOGIN'; end if;
  if p_op = 'list' then
    return (select coalesce(jsonb_agg((to_jsonb(x) - 'key_hash' - 'receipt_img') || jsonb_build_object('has_receipt', x.receipt_img is not null,
      'warranty', exists (select 1 from warranties w where (x.serial is not null and x.serial in (w.serial_no, w.imei_no, w.serial_number)) or right(regexp_replace(coalesce(w.phone_no, w.customer_phone, ''), '\D', '', 'g'), 9) = right(x.phone, 9))) order by x.id desc), '[]')
      from (select * from gmt_repairs order by id desc limit 300) x);
  end if;
  select * into r from gmt_repairs where id = (p->>'id')::bigint for update; if r.id is null then raise exception 'GMT: الطلب مو موجود'; end if;
  if p_op = 'receipt' then return to_jsonb(r.receipt_img);
  elsif p_op = 'set' then
    update gmt_repairs set status = coalesce(v_s, status), note = coalesce(p->>'note', note), report = coalesce(p->'report', report), updated_at = now(),
      hist = case when v_s is not null and v_s <> status then hist || jsonb_build_object('s', v_s, 'at', now(), 'by', c.name) else hist end where id = r.id returning * into r;
    if v_s in ('received','checking','report','repairing','ready','returned') and r.shipment_id is not null then update gmt_shipments set received_at = coalesce(received_at, now()), received_by = coalesce(received_by, c.name) where id = r.shipment_id; end if;
    return to_jsonb(r) - 'key_hash' - 'receipt_img';
  end if;
  raise exception 'GMT: أمر غير معروف';
end $$;
revoke all on function public.gmt__repair_find(text, text), public.gmt__repair_out(public.gmt_repairs), public.gmt_repair_fee(), public.gmt_repair_new(jsonb), public.gmt_repair_track(text, text), public.gmt_repair_ship(text, text, text, text), public.gmt_repair_staff(text, jsonb) from public, anon, authenticated;
grant execute on function public.gmt_repair_fee(), public.gmt_repair_new(jsonb), public.gmt_repair_track(text, text), public.gmt_repair_ship(text, text, text, text), public.gmt_repair_staff(text, jsonb) to anon, authenticated;
