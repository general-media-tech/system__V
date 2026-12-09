-- B1682 · REQ-D05 — صندوق تسليمات Claude العادي (إدخال فقط)
-- المالك وافق B1679 («نعم موافق») و B1682 («انت بدك تعدل كل شي … وخلاص»).
-- حارس صلاحيات جلسة Claude Code رفض إنشاءه مرّتين ⇐ بينفّذه المالك من محرّر SQL بـSupabase (القاعدة الرئيسية) مرّة وحدة.
-- آمن للتكرار · ما بيحذف ولا بيعدّل أيّ بيانات موجودة.
-- الفكرة: المركز بيضيف ملف التسليم بس — ما في قراءة ولا تعديل ولا حذف من برّا (نفس نمط صناديق الأرشيف والمستندات).
-- الجلسة بتقرا الصندوق بأداة القاعدة · ولا شي بيتنفّذ تلقائياً: مراجعة + دمج ثلاثي + رفض الملفّات الممنوعة.

create table if not exists public.gmt_cc_deliveries (
  id bigserial primary key,
  package text not null,
  file_name text not null,
  size integer not null,
  sha256 text,
  tool text,
  data_b64 text not null,
  uploaded_at timestamptz not null default now(),
  picked_at timestamptz,
  picked_by text,
  note text
);
alter table public.gmt_cc_deliveries enable row level security;
revoke all on public.gmt_cc_deliveries from anon, authenticated;
grant insert (package, file_name, size, sha256, tool, data_b64) on public.gmt_cc_deliveries to anon, authenticated;
grant usage on sequence public.gmt_cc_deliveries_id_seq to anon, authenticated;

drop policy if exists cc_dlv_insert_only on public.gmt_cc_deliveries;
create policy cc_dlv_insert_only on public.gmt_cc_deliveries for insert to anon, authenticated
  with check (
    package ~ '^GMT-PKG-[A-Za-z0-9._-]{1,120}$'
    and file_name ~ '^[A-Za-z0-9._-]{1,160}\.zip$'
    and size between 1 and 8388608
    and length(data_b64) <= 11300000
    and (tool is null or tool ~ '^[A-Z]{2,6}$')
  );

create or replace function public.gmt_cc_deliveries_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.gmt_cc_deliveries where uploaded_at > now() - interval '1 hour') >= 40 then
    raise exception 'كتير تسليمات بساعة وحدة';
  end if;
  new.uploaded_at := now(); new.picked_at := null; new.picked_by := null; new.note := null;
  return new;
end $$;
revoke all on function public.gmt_cc_deliveries_guard() from public, anon, authenticated;
drop trigger if exists trg_cc_deliveries_guard on public.gmt_cc_deliveries;
create trigger trg_cc_deliveries_guard before insert on public.gmt_cc_deliveries
  for each row execute function public.gmt_cc_deliveries_guard();
create index if not exists gmt_cc_deliveries_unpicked on public.gmt_cc_deliveries (uploaded_at) where picked_at is null;
