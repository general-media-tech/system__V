-- (فرع claude/eu-notify-diag · مطبَّق على الحيّ كـmigration b1556_eu_sweep_timeout بموافقة المالك)
-- مهلة استدعاء Edge function gmt-eu-track من gmt_eu_sweep: ٥ث (افتراضي http) ⇒ ٦٠ث (الدورة كل ٥ دقايق)، بعد فشل «Operation timed out after 5003 ms».
-- التعديل: سطر perform extensions.http_set_curlopt('CURLOPT_TIMEOUT','60') قبل extensions.http(...) بدالّة gmt_eu_sweep.
do $m$
declare d text;
begin
  d := pg_get_functiondef('public.gmt_eu_sweep(text)'::regprocedure);
  if position('CURLOPT_TIMEOUT' in d) > 0 then raise notice 'already'; return; end if;
  d := replace(d, E'  begin\n    select * into resp from extensions.http(', E'  begin\n    perform extensions.http_set_curlopt(''CURLOPT_TIMEOUT'', ''60'');\n    select * into resp from extensions.http(');
  if position('CURLOPT_TIMEOUT' in d) = 0 then raise exception 'patch point not found'; end if;
  execute d;
end $m$;
