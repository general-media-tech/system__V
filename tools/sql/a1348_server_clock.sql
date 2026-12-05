-- (POS-F05 · seq A1157/A1348) ساعة الخادم: الجهاز بساعة غلط ما بيأثّر على التواريخ اللي بتنكتب (إقفال اليوم · الاستلام · الكوبون …)
create or replace function public.gmt_server_now() returns timestamptz language sql stable as $$ select now() $$;
grant execute on function public.gmt_server_now() to anon, authenticated;
