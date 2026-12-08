-- (seq A1441 · 🐞 السبب الجذري لـ«حاسس في شي غلط بتتبع الشحنات يلي جاي النا» — seq A1440)
-- gmt_inbound_sweep: حفظ «تاريخ الحالة» (carrier_hist · ORD-F41 a74) كان يستعمل alias اسمه o لـwith ordinality
-- وo هو كمان متغيّر الحلقة (record) ⇐ «column reference "o" is ambiguous» ⇐ أوّل ما تتغيّر حالة أيّ شحنة جاية
-- بتوقع الدالّة كلّها ⇐ ولا شحنة بتتحدّث ولا إشعار «وصلت/بالطريق» بيطلع (وgmt_inbound_phone_retry كمان بيرجع لورا).
-- ما بان بسجلّ cron لأنّه من وقت a74 ما تغيّرت حالة ولا شحنة — أوّل تغيير (شحنة درعا بعد ما انحفظ رقم مستلمها) كشفه.
-- الإصلاح: alias اسمه q_ord. مُختبَر بـrollback (changed=1 · cls=road · hist=2) ثمّ طُبّق.
do $p$
declare d text := pg_get_functiondef('public.gmt_inbound_sweep(text)'::regprocedure);
begin
  d := replace(d, 'jsonb_agg(e order by o)', 'jsonb_agg(e order by q_ord)');
  d := replace(d, 'select e, o from jsonb_array_elements', 'select e, q_ord from jsonb_array_elements');
  d := replace(d, 'with ordinality q(e, o) order by o desc', 'with ordinality q(e, q_ord) order by q_ord desc');
  if position('q(e, o)' in d) > 0 then raise exception 'still ambiguous'; end if;
  execute d;
end $p$;
-- رقم مستلم فرع درعا (آخر ٤ بس) ⇐ gmt_inbound_phone_retry بيجرّبه أوّل شي لشحنات درعا: انحفظ مباشرة بـgmt_settings (mufti_phone4_daraa) — القيمة مو بالملفّ.
