# 🔑 مفتاح التتبّع من DHL (PUR-Y08 · سجلّ 3253)

> ⚠️ **لا تعيد التسجيل من الأوّل.** المالك سجّل وعمل تطبيق وطلب «Shipment Tracking - Unified»، وDHL **رفضت** (سجلّ 1517): ضغط طلبات وسوء استعمال، وإذا في استعمال تجاري حقيقي ابعت تذكرة من Help Center وبيرجعوا يدرسوا الطلب. إيميل تاني لنفس الطلب = تحايل، ما منعمله.

## المطلوب: تذكرة وحدة من نفس الحساب
1. ادخل https://developer.dhl.com بنفس الحساب القديم ⇐ **Help Center** ⇐ تذكرة جديدة.
2. الصق النصّ (واكتب اسم التطبيق اللي انرفض):

> Subject: Review request – Shipment Tracking - Unified (rejected app)
>
> Hello, my request for "Shipment Tracking - Unified" was rejected and I was asked to submit a ticket with a business use case.
> We are General Media Tech, a camera and photo equipment retailer. We buy used equipment in Germany and receive it by DHL Paket. We want to show the delivery status of our own incoming parcels in our internal purchasing system.
> Volume: fewer than 50 parcels per month, at most 240 requests per day and never more than one every 5 seconds. Tracking data is used internally only and is not resold.
> Please review the request again. Thank you.

3. إذا وافقوا: My Apps ⇐ التطبيق ⇐ Show key. لا تبعت المفتاح بالمحادثة، قول «المفتاح جاهز» وبتنفتحلك خانة محميّة (`DHL_KEY`).

**فحص بعد الحفظ:** نداء `gmt-eu-track` برقم DHL لازم يرجّع `"dhl":"ok"`.

## شو انجرّب قبل
- Ship24 المجاني: ما أعطى مفتاح (1500) · 17TRACK: بدّو إيميل شركة (1495) · pkge: شغّال لهيرمس، وDHL بيضلّ «Pending» حتى بالرمز البريدي · 4tracking: محمي، ما منتجاوز حمايته · إضافة كروم: ما انجرّبت على الموقع الحقيقي.
