-- PUR-F38 · موافقة المالك seq 2247 (٢٢ ك١) — مُطبَّق على القاعدة (migration a2247_eur_usd_market_notify)
-- إشعار تغيّر اليورو بالسوق مثل الليرة. لا يغيّر السعر المعتمد (يدوي).
create or replace function public.gmt_eur_notify() returns trigger
language plpgsql security definer set search_path to 'public' as $f$
declare o jsonb; n jsonb; v_prev numeric; v_new numeric; v_pct numeric; v_b text;
begin
  o := old.value::jsonb; n := new.value::jsonb;
  v_prev := (o->>'rate')::numeric; v_new := (n->>'rate')::numeric;
  if v_new is null or v_prev is null or v_new <= 0 or v_prev <= 0 or v_new = v_prev then return new; end if;
  v_pct := round((v_new - v_prev) / v_prev * 100, 2);
  v_b := case when v_new > v_prev then 'ارتفع اليورو من ' else 'انخفض اليورو من ' end || v_prev || ' إلى ' || v_new || ' دولار ('
         || case when v_pct > 0 then '+' else '' end || v_pct || '%) — سعر السوق فقط، سعرك المعتمد ما تغيّر.';
  insert into gmt_push_queue(kind, topic, data, dedupe_key, send_after)
  values ('fx', 'admin', jsonb_build_object('t', '💶 تحديث اليورو مقابل الدولار', 'b', v_b, 'u', 'home.html'), 'eur:' || coalesce(n->>'date', '') || ':' || v_new, now())
  on conflict do nothing;
  return new;
exception when others then return new;
end $f$;
revoke all on function public.gmt_eur_notify() from public, anon, authenticated;
create trigger gmt_eur_notify_trg after update on public.gmt_settings
  for each row when (new.key = 'eur_usd_market' and old.value is distinct from new.value)
  execute function public.gmt_eur_notify();
-- للتراجع: alter table public.gmt_settings disable trigger gmt_eur_notify_trg;
