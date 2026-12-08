-- (seq B1518) gmt_eu_sweep ما عاد يكتب «تلقائي: …» بـstatus_note (الملاحظة للمالك بس — الحالة الآلية بـauto_status/auto_event)
-- مطبَّق على الحيّ كـmigration b1518_eu_sweep_keep_note · + تنظيف status_note like 'تلقائي:%'
do $$ declare d text;
begin d := pg_get_functiondef('public.gmt_eu_sweep(text)'::regprocedure);
d := replace(d, 'status_note = case when ns is not null then ''تلقائي: '' || (x->>''status'') else status_note end', 'status_note = status_note');
execute d; end $$;
update public.gmt_eu_parcels set status_note = null where status_note like 'تلقائي:%';
