-- NOTIF-F03 (B1934 · المالك «٣ و٧») تنبيه «أوردرات عالقة»: محضَّر ما انشحن بعد ٣ أيام · مشحون ما وصل بعد ٧ أيام.
-- طُبِّق بـmigrations: notif_f03_order_stuck + notif_f03_order_stuck_oldest_fix (القيد + دالّة gmt_notify_daily فرع 'order_stuck' + cron 06:19 UTC يومياً).
-- النوع الجديد order_stuck بيعدّي بـscrub الافتراضي (t,b,u) بـpush-dispatch ⇒ ما احتجنا نغيّر الدالّة الطرفية.
-- المرجع الكامل للدالّة: select pg_get_functiondef('public.gmt_notify_daily(text)'::regprocedure);
select cron.schedule('gmt_notify_order_stuck', '19 6 * * *', 'select public.gmt_notify_daily(''order_stuck'')');
