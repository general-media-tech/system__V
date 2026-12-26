# ACC-F26 — سعر الصرف الآلي بلا موافقة (seq 2863)

لأعلى ٥ ثمّ +٥ (142 ⇐ 145 ⇐ 150) · بيتطبّق لحاله مع تنبيه · الرقم اليدوي ما بيتغيّر لحاله. **تنفّذ 26/12 بموافقة المالك (seq 2867)** — migration `fx_auto_rate_seq_2863`.

```sql
-- ACC-F26 (seq 2863) السعر الآلي: لأعلى ٥ ثمّ +٥، بيتطبّق لحاله مع تنبيه · الرقم اليدوي ما حدا بيغيّره
create or replace function public.gmt_fx_propose(p_raw numeric, p_source text default 'manual', p_actor text default null, p_note text default null, p_buy numeric default null, p_sell numeric default null, p_market text default null)
 returns bigint language plpgsql security definer set search_path to 'public' as $function$
declare v_id bigint; v_prop numeric; v_app numeric := gmt_fx_current(); v_auto boolean := coalesce(p_source,'manual') <> 'manual'; v_hold boolean; v_st text;
begin
  if p_raw is null or p_raw < 50 or p_raw > 1000 then raise exception 'سعر غير منطقي (%): المتوقّع بالليرة الجديدة بين 50 و1000', p_raw; end if;
  perform pg_advisory_xact_lock(hashtext('gmt_fx_propose'));
  v_prop := case when v_auto then ceil(p_raw / 5.0) * 5 + 5 else p_raw end;
  -- الرقم اليدوي المعتمد شغّال ⇒ القراءة الآلية تنبيه بس
  v_hold := v_auto and coalesce((select source = 'manual' from gmt_fx_rates where status='approved' and pair='USD/SYP' order by decided_at desc nulls last, id desc limit 1), false);
  v_st := case when v_prop = v_app then 'same' when v_hold then 'kept' else 'proposed' end;
  update gmt_fx_rates set status='superseded' where status='proposed' and pair='USD/SYP';
  insert into gmt_fx_rates(source, market, raw_buy, raw_sell, raw, proposed, status, note)
    values (coalesce(p_source,'manual'), p_market, p_buy, p_sell, p_raw, v_prop, v_st, p_note) returning id into v_id;
  insert into gmt_fx_log(actor, action, rate_id, old_rate, new_rate, detail)
    values (p_actor, 'propose', v_id, v_app, v_prop, jsonb_build_object('raw', p_raw, 'source', p_source, 'buy', p_buy, 'sell', p_sell, 'same', v_prop = v_app, 'hold', v_hold));
  if v_auto and v_st = 'proposed' then perform gmt_fx_decide(v_id, 'approve', 'آلي', v_prop, null); end if;
  return v_id;
end $function$;
create or replace function public.gmt_fx_notify() returns trigger language plpgsql security definer set search_path to 'public' as $function$
declare v_prev numeric; v_app numeric := gmt_fx_current(); v_b text;
begin
  if new.source <> 'sp-today' or new.raw is null then return new; end if;
  select raw into v_prev from gmt_fx_rates where id < new.id and raw is not null and status <> 'error' and source = 'sp-today' order by id desc limit 1;
  if v_prev is not null and v_prev = new.raw and new.status <> 'proposed' then return new; end if;
  v_b := 'السوق ' || new.raw || case when v_prev is not null and v_prev <> new.raw then ' (كان ' || v_prev || ')' else '' end
      || case new.status when 'proposed' then ' ⇐ سعرنا صار ' || new.proposed || coalesce(' بدل ' || v_app, '')
                         when 'kept' then ' · سعرك اليدوي ' || v_app || ' ما تغيّر (الآلي كان بيصير ' || new.proposed || ')'
                         else ' · سعرنا ضلّ ' || v_app end
      || ' · ' || to_char(new.fetched_at at time zone 'Asia/Damascus', 'HH24:MI');
  insert into gmt_push_queue(kind, topic, data, dedupe_key, send_after)
  values ('fx', 'admin', jsonb_build_object('t', '💵 تحديث سعر الصرف', 'b', v_b, 'u', 'home.html?fx=1'), 'fx:' || new.id, now()) on conflict do nothing;
  return new;
exception when others then return new;
end $function$;
```

```sql
-- «رجّعه آلي»: يرفع الرقم اليدوي ويعتمد آخر قراءة سوق حقيقية بنفس القاعدة (لأعلى ٥ ثمّ +٥)
create or replace function public.gmt_fx_auto(p_actor text) returns numeric language plpgsql security definer set search_path to 'public' as $function$
declare v_id bigint; v_raw numeric; v_new numeric;
begin
  if coalesce(trim(p_actor),'') = '' then raise exception 'لازم اسم المعتمِد'; end if;
  perform pg_advisory_xact_lock(hashtext('gmt_fx_propose'));
  if (select source from gmt_fx_rates where status='approved' and pair='USD/SYP' order by decided_at desc nulls last, id desc limit 1) is distinct from 'manual' then return gmt_fx_current(); end if;
  select id, raw into v_id, v_raw from gmt_fx_rates where source='sp-today' and raw is not null and status <> 'error' and pair='USD/SYP' order by id desc limit 1;
  if v_id is null then raise exception 'ما في قراءة سوق لنرجع عليها'; end if;
  v_new := ceil(v_raw / 5.0) * 5 + 5;
  update gmt_fx_rates set status='superseded' where status='proposed' and pair='USD/SYP' and id <> v_id;
  update gmt_fx_rates set status='proposed', proposed=v_new where id=v_id;
  return gmt_fx_decide(v_id, 'approve', p_actor, v_new, 'رجوع للسعر الآلي');
end $function$;
```
