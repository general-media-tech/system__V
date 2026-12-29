# تطبيق أندرويد (SH-Y03)
غلاف رسمي (Trusted Web Activity): بيفتح `home.html` بمحرّك Chrome، فالطباعة والكاميرا والإشعارات من المتصفّح نفسه. المحتوى من الموقع ⇐ النشر العادي بيوصل للتطبيق بلا APK جديد؛ APK جديد بس إذا تغيّر الاسم/الأيقونة/الرابط (وقتها ارفع `versionCode`).

- الناتج المنشور: `gmt-android.apk` بجذر الموقع · بصفحة `install.html`.
- **المفتاح مو هون وممنوع ينرفع** (المستودع عامّ): عند المالك. بلاه ما في تحديث فوق النسخة المثبّتة.
- البناء: `ANDROID_HOME=… GMT_KEYSTORE=<ملفّ jks> GMT_KEYSTORE_PASS=<كلمته> gradle :app:assembleRelease` (JDK 17+ · SDK 36).
- شريط العنوان بيختفي لمّا `assetlinks.json` (الملفّ هون) ينحطّ على `https://general-media-tech.github.io/.well-known/assetlinks.json` — بمستودع اسمه `general-media-tech.github.io` ومعه ملفّ فاضي `.nojekyll`.
