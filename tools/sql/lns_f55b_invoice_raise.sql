-- (LNS-F55 م٢ · موافقة المالك seq 2727) رفع سعر قطعة بفاتورة محفوظة: للأعلى بس، البند والفاتورة بضربة وحدة.
-- الصندوق تراكمي (GMTCash.expected) ⇐ زيادة paid_amount بتبيّن فيه فوراً، وما في حركة صندوق زيادة.
create or replace function public.gmt_invoice_raise(p jsonb) returns jsonb
language plpgsql security definer set search_path to 'public' as $f$
declare it invoice_items; v invoices; op text := nullif(p->>'op',''); np numeric; d numeric; was_paid numeric; prev jsonb;
  got boolean := coalesce((p->>'collected')::boolean, false); ext boolean := coalesce((p->>'external')::boolean, false);
  why text := nullif(btrim(p->>'reason'),''); who text := left(coalesce(nullif(btrim(p->>'actor'),''),'موظّف'),80); mon text;
begin
  if op is null or length(op) < 8 then raise exception 'رقم العملية ناقص'; end if;
  if why is null then raise exception 'اكتب سبب رفع السعر'; end if;
  perform set_config('gmt.reason', why, true);   -- BAL-F06: سنة مقفولة ⇐ السبب والأثر بيكفوا
  np := round((p->>'price')::numeric, 2);
  select * into it from invoice_items where id = (p->>'item_id')::uuid;
  if not found then raise exception 'القطعة مو موجودة بالفاتورة'; end if;
  select * into v from invoices where id = it.invoice_id for update;
  if not found then raise exception 'الفاتورة مو موجودة'; end if;
  select a.meta into prev from gmt_audit a where a.entity = 'invoice' and a.entity_id = v.id::text and a.action = 'invoice_raise' and a.meta->>'op' = op limit 1;
  if prev is not null then return prev || jsonb_build_object('again', true); end if;
  select * into it from invoice_items where id = it.id for update;
  if coalesce(v.is_refund,false) or v.original_invoice_id is not null or coalesce(v.total,0) <= 0 or coalesce(v.sale_type,'') like '%مرتجع%' then raise exception 'هي فاتورة مرتجع، ما بيترفع سعرها'; end if;
  if v.order_id is not null or v.order_serial is not null then raise exception 'فاتورة أوردر: السعر بيتعدّل من الأوردر نفسه'; end if;
  if coalesce(v.customer_name,'') like '[تدريب]%' then raise exception 'هي فاتورة تدريب'; end if;
  mon := to_char(v.created_at at time zone 'Asia/Damascus', 'YYYY-MM');
  if exists (select 1 from gmt_settlements s where s.branch_key = v.branch_key and s.kind = 'month_close' and left(s.period_from::text,7) = mon) then raise exception 'شهر % مقفول، ما بيتغيّر سعر فيه', mon; end if;
  if exists (select 1 from invoices r join invoice_items x on x.invoice_id = r.id
       where r.total < 0 and (r.original_invoice_id = v.id::text or (r.original_invoice_id is null and coalesce(r.notes,'') ~ ('فاتورة أصل: #' || regexp_replace(coalesce(v.inv_number,'-'), '([^0-9A-Za-z])', '\\\1', 'g') || '([^0-9]|$)')))
         and ((x.product_id is not null and x.product_id = it.product_id) or x.product_name = it.product_name)) then raise exception 'القطعة رجع منها مرتجع، ما بيترفع سعرها'; end if;
  if np is null or np <= round(it.unit_price,2) then raise exception 'السعر الجديد لازم يكون أعلى من % — النقصان بيصير بمرتجع', round(it.unit_price,2); end if;
  if np > 1000000 then raise exception 'السعر مو منطقي'; end if;   -- وبيمسك NaN وInfinity كمان
  if round((p->>'seen')::numeric,2) is distinct from round(it.unit_price,2) then raise exception 'السعر تغيّر من جهاز تاني، افتح الفاتورة من جديد'; end if;
  if coalesce(it.qty,0) <= 0 then raise exception 'كمّية القطعة غلط'; end if;
  d := round((np - it.unit_price) * it.qty, 2);
  -- فواتير نقدي قديمة paid_amount=0 وهي مقبوضة كلّها (نفس قاعدة invCash)
  was_paid := coalesce(v.paid_amount, 0);
  if was_paid = 0 and coalesce(v.sale_type,'') not like '%آجل%' then was_paid := v.total - coalesce(v.remaining_amount,0); end if;
  update invoice_items set unit_price = np, actual_price = np, sale_price = np, total = round(coalesce(total, unit_price*qty) + d, 2) where id = it.id;
  update invoices set total = round(total + d, 2),
      paid_amount = round(was_paid + case when got then d else 0 end, 2),
      paid_external = round(coalesce(paid_external,0) + case when got and ext then d else 0 end, 2),
      remaining_amount = round(coalesce(remaining_amount,0) + case when got then 0 else d end, 2),
      payment_status = case when coalesce(remaining_amount,0) + case when got then 0 else d end <= 0.004 then 'paid'
                            when was_paid + case when got then d else 0 end > 0.004 then 'partial' else 'unpaid' end,
      syp_total = case when syp_total is not null and coalesce(exchange_rate,0) > 0 then syp_total + round(d * exchange_rate) else syp_total end
    where id = v.id returning * into v;
  prev := jsonb_build_object('op', op, 'ok', true, 'item_id', it.id, 'product', it.product_name, 'qty', it.qty, 'was', it.unit_price, 'now', np, 'diff', d,
      'collected', got, 'external', got and ext, 'total', v.total, 'paid_amount', v.paid_amount, 'paid_external', v.paid_external, 'remaining_amount', v.remaining_amount, 'payment_status', v.payment_status);
  insert into gmt_audit(actor, page, action, entity, entity_id, entity_name, field, old_value, new_value, reason, meta)
    values (who, left(coalesce(p->>'page',''),60), 'invoice_raise', 'invoice', v.id::text, '#' || coalesce(v.inv_number,''), it.product_name, it.unit_price::text, np::text, left(why,300), prev);
  perform gmt_push_enqueue('inv_raise', v.branch_key, 'admin', 'invoices', v.id::text, jsonb_build_object(
      't', 'انرفع سعر بفاتورة #' || coalesce(v.inv_number,''),
      'b', coalesce(v.branch_name,'') || ' · ' || who || ' · ' || coalesce(it.product_name,'') || ': ' || trim_scale(it.unit_price) || ' ⇐ ' || trim_scale(np) || '$ · ' || case when got then 'انقبض الفرق' else 'الفرق دين عالزبون' end,
      'u', 'admin_pos.html'), 'raise:' || op, interval '0');
  return prev;
end $f$;
revoke all on function public.gmt_invoice_raise(jsonb) from public;
grant execute on function public.gmt_invoice_raise(jsonb) to anon, authenticated;
insert into gmt_notify_rules(kind, label, enabled, priority, to_admin, to_branch, groups, popup, mandatory, updated_at)
  values ('inv_raise', 'انرفع سعر بفاتورة محفوظة', true, 2, true, false, '{}', false, false, now()) on conflict (kind) do nothing;
