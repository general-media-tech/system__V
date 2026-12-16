-- (A1916 · المالك: «ما في مكان لوضع رابط التتبع») رابط التتبّع (يرسله البائع) + الرمز البريدي للمستلم (DHL ما بيعطي تفاصيل بلاه)
alter table public.gmt_eu_parcels add column if not exists track_url text, add column if not exists recipient_zip text;
