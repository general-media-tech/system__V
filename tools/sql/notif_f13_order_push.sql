-- NOTIF-F13 (المالك seq 2902 «أوردرات المتجر ما بيعطيني إشعار»)
-- السبب: دالّتا إشعار الأوردر كانتا تعملان بصلاحية من يُدخل الأوردر (المتصفّح)، وهو بلا حقّ الكتابة بطابور الإشعارات ⇒ خطأ صامت من ٢٩ ت٢.
-- كلّ دوالّ الإشعارات الباقية تعمل بصلاحية النظام؛ هاتان فقط خارج القاعدة. لا يتغيّر أيّ جدول ولا أيّ بيانات.
-- ⚠️ ما بيتطبّق قبل موافقة المالك. الرجوع: نفس السطرين مع security invoker.
alter function public.gmt_push_on_order()     security definer set search_path = public;
alter function public.gmt_push_on_order_all() security definer set search_path = public;
