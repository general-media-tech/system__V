(function (global) {
'use strict';
if (global.GMTTools)
return;
var GROUPS = [
{ id: 'sell', t: 'البيع اليومي', d: 'الفواتير والطلبات والكفالات والملصقات', ic: 'receipt' },
{ id: 'stock', t: 'المخزون والمنتجات', d: 'الجرد والشراء والربط بالمتجر', ic: 'box' },
{ id: 'money', t: 'المال والتقارير', d: 'الموافقات والصندوق والأرباح', ic: 'coins' },
{ id: 'online', t: 'المتجر والموقع', d: 'إدارة ما يراه الزبون', ic: 'store' },
{ id: 'team', t: 'الفريق والأمان', d: 'المستخدمون وكلمات السر والنسخ', ic: 'users' },
{ id: 'brain', t: 'عقل النظام والفحص', d: 'التشخيص والبوتات والتجريب', ic: 'brain' },
{ id: 'know', t: 'المعرفة والخطط', d: 'الأدلّة والتوثيق وما الجديد', ic: 'book' },
{ id: 'public', t: 'واجهات الزبون', d: 'صفحاتٌ عامّة يفتحها أيّ زبون', ic: 'globe' }
];
var TOOLS = [
{ f: 'pos.html', n: 'نقطة', t: 'نقطة البيع', d: 'فاتورة جديدة بالمنتجات والصور', ic: 'monitor', g: 'sell', a: 'staff',
k: 'كاشير فاتورة بيع صندوق مبيع pos' },
{ f: 'orders.html', n: 'الأوردرات', t: 'الأوردرات', d: 'طلبات الشحن والتبليغ والتحصيل', ic: 'clipboard', g: 'sell', a: 'staff',
k: 'اوردر طلبات شحن توصيل تحصيل تبليغ واتساب طلبات المتجر الالكتروني المتجر الاونلاين طلبات الزبائن اونلاين' },
{ f: 'guarantee.html', t: 'إنشاء كفالة', d: 'شهادة كفالة Canon للزبون', ic: 'shield', g: 'sell', a: 'staff',
k: 'كفالة ضمان شهادة كانون warranty ملصق الكفالة طباعة ملصق الكفالة' },
{ f: 'زبائن_المتجر.html', t: 'زبائن المتجر', d: 'المسجّلين بالمتجر ⇐ واتساب بكليشة الترحيب وكوبونهم', ic: 'users', g: 'sell', a: 'staff',
k: 'زبائن متجر تسجيل حساب مسجلين كوبون ترحيب واتساب كليشة رسالة زبون جديد' },
{ f: 'ردود_سريعة.html', t: 'ردود سريعة', d: 'ابحث عن المنتج ⇐ ردٌّ جاهز ⇐ واتساب بزنس أو إنستغرام', ic: 'copy', g: 'sell', a: 'staff',
k: 'ردود رد سريع واتساب انستغرام كليشة بوست كيبورد فقاعة زبون رسالة' },
{ f: 'scanner.html', t: 'الماسح الضوئي', d: 'صوّر مستنداً ⇐ قصّ وتصحيح ⇐ PDF أو صور أو نصّ', ic: 'scan', g: 'sell', a: 'staff',
k: 'ماسح مسح ضوئي سكانر scanner camscanner pdf مستند وثيقة ورقة تصوير ocr نص استخراج' },
{ f: 'قارئ_الباركود.html', t: 'قارئ الباركود', d: 'وصّل القارئ · كلّ إعداداته بالعربي (صوت · بلوتوث · لاسلكي) · تفريغ ذاكرته', ic: 'barcode', g: 'sell', a: 'staff',
k: 'سكانر سكنر قارئ باركود ماسح يدوي بلوتوث وصل ربط تعريف scanner barcode bluetooth usb hid' },
{ f: 'إعدادات_الأجهزة.html', t: 'إعدادات الأجهزة', d: 'ابحث عن الطابعة وقارئ الباركود ووصّلهم · الكاميرا والمايك والإشعارات', ic: 'settings', g: 'sell', a: 'staff',
k: 'اعدادات اجهزة جهاز طابعة قارئ باركود سكانر كاميرا مايك ميكروفون وصل ربط بلوتوث بحث تعريف devices printer scanner settings' },
{ f: 'فحص_السعر.html', t: 'شاشة فحص السعر', d: 'للزبون بالصالة: بيمسح القطعة وبيشوف سعرها', ic: 'tag', g: 'sell', a: 'public',
k: 'فحص سعر معرفة السعر زبون تابلت شاشة قارئ باركود كشك price checker' },
{ f: 'خدمة_ذاتية.html', t: 'شاشة خدمة ذاتية', d: 'للزبون بالمعرض: بيبحث وبيشوف السعر والتوفّر والخيارات لحاله وبتفتحله المتجر', ic: 'tag', g: 'sell', a: 'public',
k: 'خدمة ذاتية زبون شاشة كشك تابلت بحث توفر اسعار متجر معرض kiosk self service' },
{ f: 'price.html', t: 'أسعار للأجهزة القديمة', d: 'لآيباد قديم على الطاولة: بحث بالاسم أو مسح باركود ⇐ السعر والصورة · بتشتغل على آيباد 2 و3', ic: 'tag', g: 'sell', a: 'public',
k: 'ايباد قديم خفيف لايت سعر اسعار بحث تابلت ipad lite old price' },
{ f: 'old/pos.html', t: 'نقطة البيع للآيباد القديم', d: 'نفس نقطة البيع على آيباد 2 و3 و4 · الجهاز القديم بيفتحها لحاله', ic: 'store', g: 'sell', a: 'staff',
k: 'ايباد قديم خفيف لايت نقطة بيع كاشير ipad lite old pos' },
{ f: 'labels.html', t: 'طابعة الملصقات', d: 'باركود · أسعار · ملصق الكفالة', ic: 'barcode', g: 'sell', a: 'staff',
k: 'ملصق ملصقات باركود طباعة سعر label' },
{ f: 'أماكن_الوصول.html', t: 'أماكن الوصول', d: 'مكاتب شركات الشحن وأرقامها', ic: 'pin', g: 'sell', a: 'staff',
k: 'مكاتب شحن الرافدين المفتي عناوين استلام فروع' },
{ f: 'deal.html', t: 'العقود', d: 'عقود البيع والتوظيف والعهدة والتسليم', ic: 'pen', g: 'sell', a: 'admin',
k: 'عقد عقود توظيف عهدة تسليم تدريب nda' },
{ f: 'inventory.html?mode=products', t: 'إدارة المنتجات', d: 'الأسماء · الأسعار · الصور · المواصفات · العروض', ic: 'tag', g: 'stock', a: 'staff',
k: 'إدارة منتجات منتج اسم سعر صورة مواصفات products' },
{ f: 'مركز_الإشعارات.html', t: 'مركز الإشعارات', d: 'كلّ إشعاراتك بمكان واحد · غير المقروء أوّلاً', ic: 'bell', g: 'team', a: 'staff',
k: 'مركز الإشعارات اشعارات إشعاراتي تنبيهات رسائل النظام' },
{ f: 'إدارة_الإشعارات.html', t: 'إدارة الإشعارات', d: 'قواعد الإشعارات: مين بيوصله شو · تيليغرام · المجموعات', ic: 'bell', g: 'team', a: 'admin',
k: 'إدارة الإشعارات قواعد الإشعارات تيليغرام مجموعات الإشعارات مين بيوصله' },
{ f: 'home.html', t: 'الرئيسية', d: 'لوحة اليوم · ينتظرك الآن · الوصول السريع', ic: 'home', g: 'know', a: 'staff',
k: 'الرئيسية الصفحة الرئيسية البوابة لوحة المالك لوحة اليوم home' },
{ f: 'inventory.html', n: 'الجرد', t: 'الجرد والمخزون', d: 'المخزون حسب الفرع والمجموعة', ds: 'معاينة المنتجات والكمّيات — الإجراءات للإدارة',
ic: 'box', g: 'stock', a: 'staff', k: 'جرد مخزون منتجات مجموعات تصنيف كميات inventory' },
{ f: 'المنتجات.html', t: 'المنتجات', d: 'للعرض بس: ابحث أو امسح ⇐ التفاصيل والتوفّر بالفروع (التعديل من «الجرد والمخزون»)', ic: 'box', g: 'stock', a: 'staff',
k: 'منتجات كتالوج باركود بحث مواصفات توفر منتج تصنيفات التصنيفات اقسام الاقسام قسم تصنيف' },
{ f: 'purchase.html', t: 'المشتريات', d: 'فواتير الشراء والشحنات القادمة', ic: 'factory', g: 'stock', a: 'admin',
k: 'شراء مشتريات استيراد مورد المانيا الصين purchase موردين مورد موردون كشف حساب مورد دفعات للمورد الآجلة استلام بضاعة واصلة' },
{ f: 'أداة_التسويات.html', t: 'أداة التسويات', d: 'كل ما يحتاج تسوية: نقل · شراء · مخزون · أوردرات · مصاريف — مع الشرح والتصرّف الصحيح', ic: 'scale', g: 'money', a: 'admin',
k: 'تسوية تسويات نقل ناقص مختوم مضاعفة تدقيق فاتورة تعذر خصم فروقات اسعار ناقصة منتجات بلا سعر سعر فاضي منتجات ما الها سعر' },
{ f: 'مراجعة_الأسعار_والمشتريات.html', t: 'مراجعة الأسعار والمشتريات', d: 'المتجر مقابل الجرد · بلا مبيع/كلفة · بخسارة — ووين راح المشترى: اشتُري · بِيع · موجود بكلّ فرع · الفرق', ic: 'scale', g: 'money', a: 'admin' },
{ f: 'سجل_الأجهزة.html', t: 'سجلّ الأجهزة', d: 'ابحث عن أيّ جهاز بـ IMEI أو الرقم التسلسلي: لمن بِيع · بأيّ فاتورة · كفالته · تاريخه', ic: 'search', g: 'stock', a: 'admin', k: 'imei سيريال رقم تسلسلي جهاز كفالة بحث هاتف كاميرا' },
{ f: 'سجل_الأجهزة.html?tab=need', t: 'أجهزة بلا أرقام', d: 'كاميرات ودرونات بالمخزون: كم وحدة مسجَّل رقمها من كم بكلّ فرع — وإضافة الرقم بالماسح أو الكاميرا · وفلتر «ناقصها شي»', ic: 'boxes', g: 'stock', a: 'admin', p: 'سجل_الأجهزة.html',
k: 'imei سيريال اضافة رقم اجهزة بلا ارقام نواقص ناقصها كرتونة شاحن اثر رجعي كاميرات درونات' },
{ f: 'سجل_الأجهزة.html?tab=units', t: 'سجلّ القطع', d: 'كلّ جهاز برقمه وتاريخه: وصل · انتقل · انباع · رجع · تصلّح، ومين عملها. ما بينمسح منه شي', ic: 'search', g: 'stock', a: 'admin', p: 'سجل_الأجهزة.html', k: 'قطعة قطع تاريخ سجل صيانة تتبع جهاز سيريال وين راحت' },
{ f: 'purchase.html?tab=recv', t: 'استلام البضاعة (بالمسح)', d: 'استلام فواتير الشراء الواصلة بالمسح فقط — بلا قائمة المشتريات ولا أسعارها', ic: 'boxes', g: 'stock', a: 'admin', p: 'purchase.html',
k: 'استلام بضاعة واصلة مسح مستودع موظف صلاحية الاستلام' },
{ f: 'admin_pos.html?tab=accounting&books=1', t: 'السجلّ المالي الكامل', d: 'كلّ حركة مال بالسنة · المبيعات والمصاريف والمشتريات والأصول · ما لنا وما علينا · إقفال السنة والمدوّر', ic: 'wallet', g: 'money', a: 'admin',
k: 'سجل مالي دفتر يومية حركات المال سنة سنوي ميزانية ما لنا ما علينا ديون علينا دفعات مترتبة التزامات اصول مخزون صافي اقفال السنة مدور رصيد افتتاحي مبيعات مصاريف' },
{ f: 'purchase.html?ships=1', t: 'شحنات المشتريات', d: 'شحنة وحدة لعدّة فواتير · شركة الشحن والتتبّع · موعد الوصول والمتأخّرة · الاستلام', ic: 'truck', g: 'stock', a: 'admin',
k: 'شحنات شحنة شحن بحري جوي حاوية كونتينر تتبع بوليصة تراكينغ موعد وصول متأخرة وصلت جمارك ربط فواتير الشحنات' },
{ f: 'purchase.html?reports=1', t: 'تقارير المشتريات', d: 'الصرف بالشهر · نسبة التكاليف (شحن وجمارك) · الموردون · المنتجات · ارتفاع أسعار الشراء', ic: 'chart', g: 'stock', a: 'admin',
k: 'تقارير تقرير تحليل تحليلات المشتريات صرف مصروف شراء شهري نسبة التكاليف الشحن الجمارك ارتفاع الاسعار غلاء سعر الشراء احصائيات موردين اكثر مورد' },
{ f: 'مستودع.html', t: 'جهاز المستودع', d: 'استلام البضاعة بالمسح · الجرد · النقل · الملصقات — من الموبايل أو جهاز السكانر', ic: 'boxes', g: 'stock', a: 'staff',
k: 'مستودع جهاز المستودع استلام بضاعة واصلة مسح سكانر جرد نقل ملصقات باركود warehouse' },
{ f: 'طلبات_غير_متوفرة.html', t: 'ما يطلبه الزبائن ولا نملكه', d: 'الأصناف التي طُلبت ولم نجدها أو نفدت — الأكثر طلباً أولاً لنتسوّقها', ic: 'tag', g: 'stock', a: 'admin',
k: 'طلبات غير متوفرة مفقود الزبون يطلب لا نملك نفد طلب كثير نسوق تسوق ناقص طلبوها الزبائن ما عنا مو موجود ما عندنا غير متوفر طلبات زبائن' },
{ f: 'ما_يجب_شراؤه.html', t: 'خطط الشراء', d: 'خطط الشراء بدفعات (ملفّات المورّدين والأمنيات) + الناقص بالمخزون · فاتورة أو عرض سعر للمورّد Excel/PDF', ic: 'cart', g: 'stock', a: 'admin',
k: 'خطط الشراء خطة شراء دفعات دفعة امنيات أمنيات ملف مورد ما يجب أن نشتريه شراء اشتري نقص مخزون قليل قائمة شراء عرض سعر مورد طلب الصين المانيا سوريا اكسل rfq لازم نشتري شو نشتري نواقص خلصان طلبية' },
{ f: 'bridge.html', t: 'الجسر', d: 'ربط منتجات الجرد بالمتجر ومزامنة الأسعار', ic: 'link', g: 'stock', a: 'admin',
k: 'جسر ربط متجر مزامنة اسعار bridge' },
{ f: 'دليل_التوافقيات_والمواصفات.html', t: 'دليل التوافقيات', d: 'الهودات والأغطية والبطاريات المتوافقة', ic: 'layers', g: 'stock', a: 'staff',
k: 'توافق متوافق هود غطاء بطارية مواصفات' },
{ f: 'admin_pos.html?tab=customers', t: 'العملاء', d: 'سجلّ الزبائن الواحد · الرصيد والدين · الحظر', ic: 'users', g: 'money', a: 'admin',
k: 'عملاء زبائن زبون عميل سجل رصيد دين حظر customers عميل دائم عملاء دائمين كشف حساب عميل سند قبض دين زبون رصيد زبون' },
{ f: 'admin_pos.html?tab=offers', t: 'العروض', d: 'الباقات والعروض على المنتجات', ic: 'tag', g: 'money', a: 'admin', k: 'عروض عرض باقة باقات offers' },
{ f: 'admin_pos.html?tab=coupons', t: 'الكوبونات', d: 'كوبونات الخصم وحالتها', ic: 'tag', g: 'money', a: 'admin', k: 'كوبون كوبونات خصم coupons' },
{ f: 'admin_pos.html?tab=users', t: 'الموظفون', d: 'حسابات الموظفين وصلاحياتهم وفروعهم', ic: 'user', g: 'money', a: 'admin', k: 'موظفين موظف مستخدمين حسابات صلاحيات users' },
{ f: 'admin_pos.html?tab=assets', t: 'الأصول الثابتة', d: 'سجلّ أصول الشركة وقيمتها', ic: 'building', g: 'money', a: 'admin', k: 'اصول ثابتة اصل اثاث معدات assets' },
{ f: 'admin_pos.html?center=fin', n: 'المالي', t: 'المركز المالي', d: 'المحاسبة · الديون والودائع · المصاريف العامّة والمسحوبات · الأصول', ic: 'chart', g: 'money', a: 'admin',
k: 'مركز مالي المالية محاسبة ديون ودائع مصاريف عامة مسحوبات اصول دفاتر كشف حساب ارباح finance' },
{ f: 'admin_pos.html', n: 'أدمن', t: 'أدمن نقاط البيع', d: 'اليوم · الفواتير والعمولات · الصندوق · الفروع', ic: 'shield', g: 'money', a: 'admin',
k: 'ادمن نقاط بيع موافقة عمولة صندوق تسوية ديون مصاريف محاسبة نقل' },
{ f: 'الإدارة.html', n: 'الإدارة', t: 'الإدارة', d: 'الموظفون والعملاء · الفواتير والعروض والكوبونات · الصندوق والديون والمصاريف والمحاسبة · نقل المخزون والأصول', ic: 'grid', g: 'money', a: 'admin',
k: 'ادارة الادارة موظفين عملاء فواتير عروض كوبونات صندوق ديون مصاريف محاسبة تقفيل نقل مخزون اصول' },
{ f: 'admin_pos.html?tab=invoices', t: 'مراجعة الفواتير', d: 'فواتير الفروع بانتظارك: الموافقة والعمولة والاعتماد', ic: 'receipt', g: 'money', a: 'admin',
k: 'مراجعة فواتير موافقة اعتماد عمولة فواتير الفروع' },
{ f: 'admin_pos.html?tab=transfers', t: 'الصندوق والتسويات', d: 'صندوق كل فرع · التحصيل والنقل المالي للإدارة', ic: 'coins', g: 'money', a: 'admin',
k: 'صندوق تسويات تحصيل نقل مالي فرع' },
{ f: 'admin_pos.html?tab=stocktransfers', t: 'نقل المخزون بين الفروع', d: 'فواتير النقل الداخلي · التأكيد والتسوية', ic: 'truck', g: 'money', a: 'admin',
k: 'نقل مخزون فواتير نقل داخلي تحويل بين الفروع تسوية استلام' },
{ f: 'admin_pos.html?tab=closings', t: 'سجل التقفيلات', d: 'التقفيل اليومي · العجز والزيادة', ic: 'lock', g: 'money', a: 'admin',
k: 'تقفيل تقفيلات عجز زيادة يومي صندوق' },
{ f: 'admin_pos.html?tab=debts', t: 'الديون', d: 'الذمم الآجلة والدفعات الجزئية', ic: 'wallet', g: 'money', a: 'admin',
k: 'ديون دين آجل ذمم دفعات جزئية' },
{ f: 'admin_pos.html?tab=expenses', t: 'المصاريف', d: 'مصاريف الفروع والإدارة · المراجعة آخر الشهر', ic: 'receipt', g: 'money', a: 'admin',
k: 'مصاريف مصروف عام فرع موافقة سعر صرف' },
{ f: 'admin_pos.html?tab=accounting', t: 'المحاسبة وكشف الحساب', d: 'ملخّص الأرباح · كشف حساب الفرع الشهري', ic: 'chart', g: 'money', a: 'admin',
k: 'محاسبة كشف حساب ارباح شهري عمولات' },
{ f: 'quote.html', t: 'عرض سعر', d: 'منتجات من النظام أو مكتوبة يدوياً · صلاحية وعملة · بورقة الفاتورة ولا يُعدّ فاتورة', ic: 'doc', g: 'sell', a: 'staff',
k: 'عرض سعر عروض اسعار تسعيرة quotation quote بروفورما زبون' },
{ f: 'admin_pos.html?tab=adminInvoice', t: 'فاتورة من الإدارة', d: 'أنشئ فاتورةً باسمك لأي نقطة بيع، بعمولة أو بدونها', ic: 'plus', g: 'sell', a: 'admin',
k: 'فاتورة جديدة ادمن من الاداره انشاء فاتورة نقطة بيع' },
{ f: 'home.html?review=merge', t: 'مشابهات تنتظر قرارك', d: 'كل منتجين قد يكونان واحداً بالصور وكل التفاصيل — نعم ادمجهما / لا مختلفان · وتظهر وحدها عند الدخول', ic: 'search', g: 'stock', a: 'admin',
k: 'مشابهات متشابهات مكرر مكررة دمج تكرار منتجات متشابهة قرار مراجعة duplicate merge review' },
{ f: 'inventory.html?check=no_price', t: 'التسعير', d: 'كل منتجٍ بلا سعر بخانة سعره · ومنها «⚡ اختلاف الأسعار بين الجرد والمتجر» (الجسر)', ic: 'tag', g: 'money', a: 'admin',
k: 'تسعير اسعار بلا سعر بدون سعر منتجات جديدة فاتورة تسعير المنتجات price pricing اختلاف الاسعار فرق السعر الجرد المتجر الجسر' },
{ f: 'inventory.html?check=one_img', t: 'فحص المنتجات', d: 'صورة واحدة فقط · متشابهات المتجر والجرد للربط · بلا سعر/مجموعة/تصنيف/مواصفات/ربط · ومنها التسعير', ic: 'search', g: 'stock', a: 'admin',
k: 'فحص منتجات فلتر صورة واحدة متشابهات ربط بلا سعر بلا مجموعة بلا تصنيف بلا مواصفات تسعير اسعار' },
{ f: 'العروض_والتسعير.html', t: 'العروض والتسعير والكوبونات', d: 'الفعّال الآن في الثلاثة · ومنها لمحرّر كلٍّ منها', ic: 'tag', g: 'money', a: 'admin',
k: 'عروض عرض تسعير تخفيض مؤقت كوبون كوبونات خصم باقة offers coupons' },
{ f: 'sales_log.html', n: 'سجل', t: 'سجل المبيعات والأرباح', d: 'الأكثر مبيعاً والأرباح من كل الفروع', ds: 'مبيعات نقطة بيعك',
ic: 'chart', g: 'money', a: 'staff', k: 'مبيعات ارباح هامش سجل الاكثر مبيعا' },
{ f: 'morning.html', t: 'اللوحة الصباحية', d: 'مبيعات الأمس واليوم لكلّ فرع · آخر بيع · التحويلات والطلبات المعلّقة · ما يطلبه الزبائن ولا نملكه', ic: 'chart', g: 'money', a: 'admin',
k: 'صباح صباحية لوحة ملخص يومي مبيعات الامس معلق تحويلات طلبات dashboard' },
{ f: 'weekly_report.html', t: 'التقرير الأسبوعي وتقارير الحارس', d: 'ملخّص الأسبوع والأخطاء والتحذيرات · تقرير الحارس 🐞 (بدل الزرّ العائم)', ic: 'calendar', g: 'money', a: 'admin',
k: 'تقرير اسبوعي ملخص' },
{ f: 'المراجعة_المالية_الشاملة.html', t: 'المراجعة المالية الشاملة', d: 'تقريرٌ مكتوب بتاريخ ٢٦/٩ — للأرشيف، ليس فحصاً حيّاً', ic: 'coins', g: 'money', a: 'admin',
k: 'مراجعة مالية صندوق تحصيل فجوة' },
{ f: 'admin_store.html', t: 'أدمن المتجر', d: 'المنتجات · العروض · الكوبونات · الطلبات', ic: 'store', g: 'online', a: 'admin',
k: 'ادمن متجر عروض كوبونات بكج تقييم' },
{ f: 'admin_site.html', t: 'أدمن الموقع', d: 'محتوى الموقع الرسمي والأخبار', ic: 'globe', g: 'online', a: 'admin',
k: 'ادمن موقع اخبار فروع وكلاء' },
{ f: 'guarantee_admin.html', t: 'إدارة الكفالات', d: 'عرض الكفالات وإلغاؤها وتعديلها', ic: 'shield', g: 'online', a: 'admin',
k: 'ادارة كفالات ضمان الغاء' },
{ f: 'الأمان_والمستخدمون.html', t: 'الأمان والمستخدمون', d: 'المستخدمون حسب الفرع والأجهزة', ic: 'users', g: 'team', a: 'admin',
k: 'مستخدمين امان جهاز تثبيت صلاحيات موظفين' },
{ f: 'سجل_العمليات.html', t: 'سجل العمليات', d: 'من فعل ماذا ومتى — أوردرات وفواتير ومصاريف ومخزون وحسابات', ic: 'clock', g: 'team', a: 'admin',
k: 'سجل عمليات تدقيق من فعل متى تتبع audit log تاريخ تعديلات' },
{ f: 'home.html?sounds=1', t: 'معرض الأصوات', d: 'اسمع كل أصوات النظام · كتم أو تشغيل (أو اضغط مطوّلاً على زرّ الصوت في الشريط)', ic: 'volume', g: 'team', a: 'staff',
k: 'صوت اصوات معرض كتم تشغيل نغمة رنين sound sounds mute' },
{ f: 'سلة_المحذوفات.html', t: 'سلّة المحذوفات', d: 'كل ما حُذف في النظام — سجلّ دائم واسترجاع بنقرة', ic: 'layers', g: 'team', a: 'admin',
k: 'سلة محذوفات حذف استرجاع ارجاع محذوف trash' },
{ f: 'passwords.html', t: 'كلمات السر', d: 'كلّ كلمات سرّ النظام في مكانٍ واحد', ic: 'key', g: 'team', a: 'admin',
k: 'كلمة سر كلمات السر باسورد password' },
{ f: 'admin_sovereign.html', t: 'الأدمن الكلي', d: 'العمليات السياديّة وفكّ الأختام', ic: 'lock', g: 'team', a: 'admin',
k: 'سيادي سيادة ادمن كلي ختم' },
{ f: 'backup.html', t: 'النسخ الاحتياطي', d: 'نسخ البيانات واسترجاعها', ic: 'database', g: 'team', a: 'admin',
k: 'نسخ احتياطي backup استرجاع' },
{ f: 'أدمن_التوظيف.html', t: 'طلبات التوظيف', d: 'الطلبات الواردة · الفرز بالنتيجة · الحالة والملاحظات · واتساب', ic: 'briefcase', g: 'team', a: 'admin',
k: 'توظيف وظيفة سيرة ذاتية متقدمين hiring' },
{ f: 'تفعيل_عقل_النظام.html', t: 'تفعيل عقل النظام', d: 'رابط الوسيط ومفاتيح الذكاء', ic: 'brain', g: 'brain', a: 'admin',
k: 'عقل ذكاء وسيط مفتاح api' },
{ f: 'try/index.html', t: 'نسخة تجربة', d: 'شوف التعديل على بياناتك قبل ما يطلع للموظّفين · ما بينحفظ منها شي', ic: 'flask', g: 'team', a: 'admin', k: 'تجربة معاينة تعديل جديد قبل النشر بروفة' },
{ f: 'مركز_القيادة.html', t: 'مركز قيادة المشروع', d: 'كلّ الخطط ونسب إنجازها · طلباتي بنصّها الحرفي · شغل الجلستين · رحلة المشروع · تصدير للمراجعة', ic: 'chart', g: 'brain', a: 'admin',
k: 'مركز قيادة سيطرة خطط خطة انجاز نسبة طلباتي رسائل جلسات تطوير رحلة مشروع command center' },
{ f: 'sound_library.html', t: 'مكتبة الأصوات', d: '390 صوت جاهز CC0 — اسمع وابحث وانسخ الاسم لأيّ شاشة', ic: 'volume', g: 'brain', a: 'admin',
k: 'صوت اصوات مكتبة نغمة نغمات صدى كليك نقرة جرس نجاح خطأ عملة sound sfx audio' },
{ f: 'checks.html', t: 'الفحص الشامل', d: 'كل الفحوصات بالتتابع في مكانٍ واحد، وتقريرٌ كاملٌ واحدٌ يُنسخ', ic: 'flask', g: 'brain', a: 'admin',
k: 'فحص فحوصات بوتات تقرير' },
{ f: 'central_inspector.html', p: 'checks.html', t: 'مركز الفحص الشامل', d: 'يفتح كل صفحة ويفحص أزرارها وروابطها', ic: 'search', g: 'brain', a: 'admin',
k: 'فاحص مفتش شامل' },
{ f: 'check.html', p: 'checks.html', t: 'تشخيص سريع', d: 'حالة الاتصال والقواعد بلمحة', ic: 'info', g: 'brain', a: 'admin',
k: 'تشخيص اتصال قاعدة' },
{ f: 'guard_bots.html', p: 'checks.html', t: 'بوتات الحماية', d: 'الحرّاس الذين يراقبون الأخطاء', ic: 'bot', g: 'brain', a: 'admin',
k: 'بوت بوتات حماية حارس' },
{ f: 'test_board.html', p: 'checks.html', t: 'لوحة التجريب', d: 'تجريب الأدوات المنجَزة بأمان', ic: 'grid', g: 'brain', a: 'admin',
k: 'تجريب تجربة ساندبوكس' },
{ f: 'system_tools.html', t: 'أدوات المالك', d: 'ما تجرّبه · فحص النشر · العمل بلا إنترنت · الفاحص العميق · طبيب المخطط',
ic: 'settings', g: 'brain', a: 'admin', k: 'نشر 404 بلا انترنت تنزيل فاحص عميق مخطط اعمدة' },
{ f: 'user_guide.html', t: 'دليل المستخدم', d: 'كل زرّ وما يفعله', ic: 'book', g: 'know', a: 'staff',
k: 'دليل شرح تعليم مساعدة' },
{ f: 'شو_الجديد.html', t: 'شو الجديد', d: 'كل التحديثات وأين صارت', ic: 'sparkle', g: 'know', a: 'staff',
k: 'جديد تحديثات ما الجديد' },
{ f: 'center.html', t: 'مركز المعرفة', d: 'كل شيء عن النظام', ic: 'book', g: 'know', a: 'admin',
k: 'معرفة توثيق سجلات' },
{ f: 'full_docs.html', t: 'التوثيق الشامل', d: 'المرجع التقني للنظام', ic: 'doc', g: 'know', a: 'admin',
k: 'توثيق مرجع' },
{ f: 'خريطة_الطريق.html', t: 'خريطة الطريق', d: 'ما لم يكتمل وما نقترحه', ic: 'route', g: 'know', a: 'admin',
k: 'خطة طريق قادم ناقص' },
{ f: 'deploy_plan.html', t: 'خطة النشر', d: 'خطوات رفع النظام بالترتيب', ic: 'route', g: 'know', a: 'admin',
k: 'نشر رفع github' },
{ f: 'الهوية_البصرية_2.html', t: 'الهوية البصرية ٢٫٠', d: 'التقرير التصميميّ والرموز', ic: 'palette', g: 'know', a: 'admin',
k: 'هوية بصرية تصميم الوان' },
{ f: 'دراسة_كيبورد_المبيعات.html', t: 'كيبورد المبيعات', d: 'الدراسة المعماريّة للكيبورد والفقاعة', ic: 'keyboard', g: 'know', a: 'admin',
k: 'كيبورد فقاعة مبيعات' },
{ f: 'preview_ui2.html', t: 'معاينة الواجهة الجديدة', d: 'الإنترو الجديد من عناصر الشعار · الشاشة الرئيسية · الهيدرات المتحرّكة — للمعاينة قبل التطبيق', ic: 'image', g: 'know', a: 'admin',
k: 'معاينة واجهة جديدة انترو رئيسية هيدر تصميم' },
{ f: 'معاينة_النظام_الجديد.html', t: 'معاينة النظام الجديد', d: 'الشاشات المقترحة بلا خادم', ic: 'image', g: 'know', a: 'admin',
k: 'معاينة شاشات تصميم' },
{ f: 'store.html', t: 'المتجر الإلكتروني', d: 'التسوّق والطلب', ic: 'bag', g: 'public', a: 'public',
k: 'متجر تسوق سلة store' },
{ f: 'site.html', t: 'الموقع الرسمي', d: 'موزّع Canon الرسمي في سوريا', ic: 'globe', g: 'public', a: 'public',
k: 'موقع رسمي' },
{ f: 'repair.html', t: 'طلب صيانة', d: 'الزبون بيسجّل جهازه وبيشحنه لعنّا وبيتابع حالته', ic: 'wrench', g: 'public', a: 'public' },
{ f: 'track_order.html', t: 'تتبع الشحنة', d: 'حالة الطلب ورقم التتبع', ic: 'truck', g: 'public', a: 'public',
k: 'تتبع شحنة طلب' },
{ f: 'search.html', t: 'التحقّق من الكفالة', d: 'البحث برقم الكفالة أو الرقم التسلسلي', ic: 'search', g: 'public', a: 'public',
k: 'بحث كفالة تحقق تسلسلي' },
{ f: 'hiring.html', t: 'بوابة التوظيف', d: 'التقديم على وظيفة', ic: 'briefcase', g: 'public', a: 'public',
k: 'توظيف تقديم وظيفة' }
];
var PAGE_KIND = {
'home.html': 'gate', 'index.html': 'gate', 'pos.html': 'gate',
'ابق_على_اطلاع.html': 'customer', '404.html': 'customer', 'drone.html': 'customer', 'install.html': 'customer',
'plan.html': 'staff', 'guard_bots_19.html': 'staff', 'دراسة_الرئيسية.html': 'staff', 'معاينة_فاتورة.html': 'staff'
};
var CUSTOMER_FACE = { 'guarantee.html': /[?&]w=[^&#]/, 'أماكن_الوصول.html': /[?&]public=1/ };
function pageKind(f, search) {
f = String(f || 'index.html');
if (CUSTOMER_FACE[f] && CUSTOMER_FACE[f].test(String(search || '')))
return 'customer';
if (PAGE_KIND[f])
return PAGE_KIND[f];
var hits = TOOLS.filter(function (x) { return x.f === f; });
if (!hits.length)
return null;
if (hits.some(function (x) { return x.a === 'public'; }))
return 'customer';
return hits.every(function (x) { return x.a === 'admin'; }) ? 'admin' : 'staff';
}
var QUICK_DEFAULT = {
admin: ['pos.html', 'inventory.html', 'orders.html', 'admin_pos.html', 'الإدارة.html', 'store.html', 'track_order.html', 'inventory.html?check=no_price', 'admin_pos.html?tab=customers'],
staff: ['pos.html', 'inventory.html', 'orders.html', 'sales_log.html', 'track_order.html', 'guarantee.html']
};
var MOBILE_NAV = {
admin: ['pos.html', 'inventory.html', 'orders.html', 'admin_pos.html'],
staff: ['pos.html', 'inventory.html', 'orders.html', 'sales_log.html']
};
var INSIDE = {
'inventory.html': ['inventory.html?mode=products', 'inventory.html?check=no_price', 'inventory.html?check=one_img', 'home.html?review=merge', 'bridge.html'],
'purchase.html': ['purchase.html?ships=1', 'purchase.html?reports=1'],
'ما_يجب_شراؤه.html': ['طلبات_غير_متوفرة.html'],
'أداة_التسويات.html': ['مراجعة_الأسعار_والمشتريات.html'],
'admin_pos.html': ['الإدارة.html', 'admin_pos.html?tab=invoices', 'admin_pos.html?tab=transfers', 'admin_pos.html?tab=stocktransfers', 'admin_pos.html?tab=closings', 'admin_pos.html?tab=accounting', 'admin_pos.html?tab=accounting&books=1', 'admin_pos.html?tab=debts', 'admin_pos.html?tab=expenses', 'admin_pos.html?tab=customers', 'admin_pos.html?tab=users', 'admin_pos.html?tab=assets', 'admin_pos.html?tab=adminInvoice', 'العروض_والتسعير.html', 'admin_pos.html?tab=offers', 'admin_pos.html?tab=coupons'],
'morning.html': ['weekly_report.html', 'المراجعة_المالية_الشاملة.html'],
'مركز_الإشعارات.html': ['إدارة_الإشعارات.html'],
'pos.html': ['old/pos.html'],
'فحص_السعر.html': ['خدمة_ذاتية.html', 'price.html'],
'إعدادات_الأجهزة.html': ['قارئ_الباركود.html'],
'center.html': ['full_docs.html', 'خريطة_الطريق.html', 'deploy_plan.html', 'الهوية_البصرية_2.html', 'دراسة_كيبورد_المبيعات.html', 'preview_ui2.html', 'معاينة_النظام_الجديد.html'],
'home.html?sounds=1': ['sound_library.html']
};
var MOTHER = {};
Object.keys(INSIDE).forEach(function (m) { INSIDE[m].forEach(function (c) { MOTHER[c] = m; }); });
function visible(tool, role) {
if (tool.a === 'public')
return true;
if (role === 'admin')
return true;
if (role === 'staff')
return tool.a === 'staff';
return false;
}
function norm(s) {
return String(s || '').toLowerCase()
.replace(/[إأآا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
.replace(/[ًٌٍَُِّْـ]/g, '');
}
global.GMTTools = {
groups: GROUPS,
all: TOOLS,
quickDefault: QUICK_DEFAULT,
mobileNav: MOBILE_NAV,
visible: visible,
inside: INSIDE,
motherOf: function (f) { return MOTHER[f] || ''; },
pageKind: pageKind,
isCustomerPage: function (f, search) { return pageKind(f, search) === 'customer'; },
forRole: function (role) {
return TOOLS.filter(function (x) { return visible(x, role) && !x.p; });
},
find: function (f) {
for (var i = 0; i < TOOLS.length; i++) {
if (TOOLS[i].f === f && TOOLS[i].g !== 'public')
return TOOLS[i];
}
for (var j = 0; j < TOOLS.length; j++)
if (TOOLS[j].f === f)
return TOOLS[j];
return null;
},
search: function (q, role) {
var n = norm(q).trim();
var list = TOOLS.filter(function (x) { return visible(x, role) && !x.p; });
if (!n)
return list;
var words = n.split(/\s+/);
return list.map(function (x) {
var hay = norm(x.t + ' ' + x.d + ' ' + (x.ds || '') + ' ' + x.k + ' ' + x.f);
var title = norm(x.t);
var score = 0;
for (var i = 0; i < words.length; i++) {
if (hay.indexOf(words[i]) < 0)
return null;
score += title.indexOf(words[i]) === 0 ? 3 : title.indexOf(words[i]) > 0 ? 2 : 1;
}
return { x: x, s: score };
}).filter(Boolean).sort(function (a, b) { return b.s - a.s; }).map(function (r) { return r.x; });
},
norm: norm,
match: function (q, role) {
var STOP = /^(وين|فين|كيف|شلون|شو|ايش|بدي|بدو|بدنا|بعمل|اعمل|نعمل|يعمل|منعمل|اسوي|سوي|بسوي|نسوي|ساوي|اساوي|بساوي|نساوي|بحس|بقدر|فيني|ممكن|لاقي|القي|الاقي|بلاقي|صفحه|صفحة|اداه|اداة|زر|زرار|مكان|هون|هنا|في|من|على|عن|الى|إلى|لل|ل|و|يا|انا|أنا|هو|هي|شي|عم|رح|لحتى|حتى|بال|بس|كمان|منين|لوين|قديش|ليش|هل|يلي|اللي|الي|بشوف|شوف|اشوف|الاشياء|اشياء|الشي|لزبون|لزبونه|ابدا|هلق|هلا|بدّي)$/;
var words = norm(q).replace(/[؟?!.,،:]/g, ' ').split(/\s+/).filter(function (w) { return w.length >= 2 && !STOP.test(w); })
.map(function (w) { return w.replace(/^(بال|وال|ال|ب|و)(?=\S{3,})/, ''); }).map(function (w) { return w.length >= 5 ? w.replace(/(ها|هم|ه)$/, '') : w; });
if (!words.length)
return [];
var list = TOOLS.filter(function (x) { return visible(x, role) && !x.p; });
return list.map(function (x) {
var hay = norm(x.t + ' ' + x.d + ' ' + (x.ds || '') + ' ' + x.k), title = norm(x.t), hit = 0, sc = 0;
words.forEach(function (w) { if (hay.indexOf(w) >= 0) {
hit++;
sc += title.indexOf(w) >= 0 ? 3 : 1;
} });
if (title.indexOf(words.join(' ')) >= 0)
sc += 5;
return hit ? { x: x, s: sc, hit: hit } : null;
}).filter(function (r) { return r && r.hit >= Math.max(1, Math.ceil(words.length / 2)); })
.sort(function (a, b) { return b.s - a.s; }).map(function (r) { return r.x; });
}
};
function role() { try {
return global.GMTRole && GMTRole.isAdmin && GMTRole.isAdmin() ? 'admin' : 'staff';
}
catch (_) {
return 'staff';
} }
function escT(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
var IDX = null, IDX_LOADING = null;
function loadIndex() {
if (IDX)
return Promise.resolve(IDX);
if (global.GMT_BTN_INDEX) {
IDX = global.GMT_BTN_INDEX;
return Promise.resolve(IDX);
}
if (IDX_LOADING)
return IDX_LOADING;
IDX_LOADING = new Promise(function (res) {
var sc = document.createElement('script');
sc.src = "old/gmt-btnindex.js?v=" + (global.GMT_BTNIDX_V || '20261207a57');
sc.onload = function () { IDX = global.GMT_BTN_INDEX || []; res(IDX); };
sc.onerror = function () { IDX = []; res(IDX); };
document.head.appendChild(sc);
});
return IDX_LOADING;
}
var QSTOP = /^(وين|فين|كيف|شلون|شو|بدي|بدو|بعمل|اعمل|بحس|بقدر|فيني|لاقي|القي|الاقي|زر|زرار|صفحه|اداه|في|من|على|عن|الى|ل|و|يا|انا|هون|هنا|لنفرض|مثلا)$/;
function qwords(q) { return norm(q).replace(/[؟?!.,،:«»"']/g, ' ').split(/\s+/).filter(function (w) { return w && w.length >= 2 && !QSTOP.test(w); }).map(function (w) { return w.replace(/^(بال|وال|ال|ب|و)(?=\S{3,})/, ''); }); }
function score(hayRaw, titleRaw, words) {
if (!words.length)
return 0;
var hay = norm(hayRaw), title = norm(titleRaw), hit = 0, sc = 0;
words.forEach(function (w) { if (hay.indexOf(w) >= 0) {
hit++;
sc += title.indexOf(w) >= 0 ? 3 : 1;
} });
if (hit < Math.max(1, Math.ceil(words.length * 0.6)))
return 0;
return sc + (hit === words.length ? 4 : 0);
}
function here() { return decodeURIComponent((location.pathname.split('/').pop() || 'home.html')); }
function liveButtons() {
var out = [], seen = {};
[].forEach.call(document.querySelectorAll('button,a[href],[role="button"],[data-hint]'), function (el) {
if (el.closest('#gmt-tsearch'))
return;
var t = String(el.textContent || '').replace(/\s+/g, ' ').trim(), ti = el.getAttribute('title') || el.getAttribute('aria-label') || '', h = el.getAttribute('data-hint') || '';
var label = (t.length >= 2 && t.length <= 70 ? t : '') || ti;
if (!label || label.length > 90)
return;
var k = label + '|' + ti;
if (seen[k])
return;
seen[k] = 1;
out.push({ el: el, label: label, desc: ti !== label ? ti : h });
});
return out;
}
function flash(el, label, desc) {
if (el && el.offsetParent === null)
revealBtn(el);
var vis = el && el.offsetParent !== null && el.getClientRects().length;
if (!vis) {
banner('«' + label + '» موجود بهالصفحة جوّا نافذة أو تبويب' + (desc ? ' — ' + desc : '') + '. افتح النافذة/التبويب يلي فيه وبتلاقيه.');
return false;
}
el.scrollIntoView({ block: 'center', behavior: 'smooth' });
el.setAttribute('data-gofound', '1');
var o = el.style.outline, sh = el.style.boxShadow;
el.style.outline = '3px solid #D5001C';
el.style.boxShadow = '0 0 0 6px rgba(213,0,28,.25)';
setTimeout(function () { el.style.outline = o; el.style.boxShadow = sh; }, 3500);
return true;
}
function banner(msg) {
var b = document.getElementById('gmt-tsearch-banner');
if (b)
b.remove();
b = document.createElement('div');
b.id = 'gmt-tsearch-banner';
b.setAttribute('data-keep-fab', '1');
b.style.cssText = 'position:fixed;top:70px;left:50%;transform:translateX(-50%);z-index:2147483460;max-width:92vw;background:#0f1219;color:#fff;border-radius:14px;padding:10px 14px;font:inherit;font-size:13px;font-weight:800;direction:rtl;box-shadow:0 12px 30px rgba(0,0,0,.25)';
b.textContent = '🔎 ' + msg;
document.body.appendChild(b);
setTimeout(function () { b.remove(); }, 7000);
}
function pageName(f) { var x = global.GMTTools.find(f); return x ? x.t : f.replace('.html', '').replace(/_/g, ' '); }
var _mdlWait = null;
function needModal() {
return _mdlWait = _mdlWait || new Promise(function (res, rej) {
var s = document.createElement('script');
s.src = "old/gmt-modal.js?v=20261217b212";
s.onload = function () { global.GMTModal ? res() : rej(new Error('modal')); };
s.onerror = function () { s.remove(); rej(new Error('net')); };
document.head.appendChild(s);
}).then(function () { _mdlWait = null; }, function (e) { _mdlWait = null; throw e; });
}
function openSearch(initial) {
if (!global.GMTModal) {
needModal().then(function () { openSearch(initial); }, function () { if (global.GMTAsk && GMTAsk.alert)
GMTAsk.alert('ما فتح البحث. تأكّد من النت وجرّب مرّة تانية.'); });
return;
}
var old = document.getElementById('gmt-tsearch');
if (old) {
if (old._gmtClose)
old._gmtClose();
else
old.remove();
}
var _gmtM_SH_D04j_10 = GMTModal.open({ bare: true, id: 'gmt-tsearch' });
var w = _gmtM_SH_D04j_10.el;
w.id = 'gmt-tsearch';
w.setAttribute('data-keep-fab', '1');
_gmtM_SH_D04j_10.body.innerHTML = '<div style="width:100%;max-width:620px;background:#fff;border-radius:18px;padding:12px;box-shadow:0 30px 80px rgba(15,18,25,.25)">' +
'<div style="display:flex;gap:8px;align-items:center"><input data-ts-q placeholder="🔎 أيّ زرّ أو أداة أو إعداد… (مثلاً: تعديل فاتورة مشتريات · إنشاء عرض سعر · كلمات السرّ)" autocomplete="off" style="flex:1;border:1.5px solid #e2e8f0;border-radius:12px;padding:11px 12px;font:inherit;font-size:15px">' +
'<button type="button" data-ts-x style="border:0;background:#f1f5f9;border-radius:10px;padding:9px 12px;font:inherit;font-weight:800;cursor:pointer">✕</button></div>' +
'<div data-ts-res style="margin-top:8px;max-height:66vh;overflow:auto"></div>' +
'<div style="font-size:11.5px;color:#64748b;margin-top:6px">بيلاقي كلّ الأزرار — حتى يلي جوّا النوافذ وبصفحات تانية. للأسئلة والشرح: 🧠 العقل.</div></div>';
w.setAttribute('data-gmt-modal', '');
var inp = w.querySelector('[data-ts-q]'), res = w.querySelector('[data-ts-res]'), items = [], sel = 0, live = liveButtons(), cur = here();
function row(i, title, sub, tag) {
return '<a data-ts-i="' + i + '" href="#" style="display:block;text-decoration:none;color:inherit;border-radius:12px;padding:8px 11px;margin-bottom:4px;' + (i === sel ? 'background:#fef2f2;' : 'background:#f8fafc;') + '">' +
'<b style="font-size:14px">' + escT(title) + '</b>' + (tag ? ' <span style="font-size:11px;color:#b45309;font-weight:800">' + escT(tag) + '</span>' : '') + (sub ? '<div style="font-size:12px;color:#526077">' + escT(sub) + '</div>' : '') + '</a>';
}
function head(t) { return '<div style="font-size:12px;font-weight:900;color:#334155;margin:8px 2px 4px">' + t + '</div>'; }
function draw() {
var q = inp.value, r = role(), words = qwords(q), html = '';
items = [];
var tools = q.trim() ? global.GMTTools.search(q, r) : global.GMTTools.search('', r);
if (q.trim() && !tools.length)
tools = global.GMTTools.match(q, r);
tools = tools.slice(0, q.trim() ? 6 : 30);
if (tools.length) {
html += head('🧰 الأدوات');
tools.forEach(function (x) { items.push({ k: 'tool', x: x }); html += row(items.length - 1, x.t, x.d); });
}
if (q.trim()) {
var lv = live.map(function (b) { return { b: b, s: score(b.label + ' ' + b.desc, b.label, words) }; }).filter(function (z) { return z.s; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 8);
if (lv.length) {
html += head('📍 بهالصفحة');
lv.forEach(function (z) { items.push({ k: 'live', b: z.b }); html += row(items.length - 1, z.b.label, z.b.desc, z.b.el.offsetParent === null ? 'جوّا نافذة/تبويب' : ''); });
}
var ix = (IDX || []).filter(function (e) { return e[0] !== cur; }).map(function (e) { return { e: e, s: score(e[1] + ' ' + e[2] + ' ' + pageName(e[0]), e[1], words) }; })
.filter(function (z) { return z.s; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 15);
if (ix.length) {
html += head('🗂️ بصفحات تانية');
ix.forEach(function (z) { items.push({ k: 'idx', e: z.e }); html += row(items.length - 1, z.e[1], '📄 ' + pageName(z.e[0]) + (z.e[2] ? ' — ' + z.e[2] : '')); });
}
if (!IDX)
html += '<div style="font-size:12px;color:#64748b;padding:4px">⏳ عم حمّل فهرس كلّ الأزرار…</div>';
}
sel = Math.min(sel, Math.max(0, items.length - 1));
res.innerHTML = html || '<div style="padding:16px;text-align:center;color:#64748b">ما لقيت شي بهالاسم — جرّب كلمة تانية، أو اسأل 🧠 العقل.</div>';
}
function go(it, newTab) {
if (!it)
return;
if (it.k === 'tool') {
if (newTab)
window.open(it.x.f, '_blank');
else
location.href = it.x.f;
return;
}
if (it.k === 'live') {
_gmtM_SH_D04j_10.close();
flash(it.b.el, it.b.label, it.b.desc);
return;
}
var f = it.e[0], url = f + (f.indexOf('?') >= 0 ? '&' : '?') + 'gofind=' + encodeURIComponent(it.e[1]) + (it.e[2] ? '&gohint=' + encodeURIComponent(it.e[2]) : '');
if (newTab)
window.open(url, '_blank');
else
location.href = url;
}
inp.addEventListener('input', function () { sel = 0; draw(); });
inp.addEventListener('keydown', function (e) {
if (e.key === 'ArrowDown') {
sel = Math.min(items.length - 1, sel + 1);
draw();
e.preventDefault();
}
else if (e.key === 'ArrowUp') {
sel = Math.max(0, sel - 1);
draw();
e.preventDefault();
}
else if (e.key === 'Enter' && items[sel]) {
e.preventDefault();
go(items[sel], e.ctrlKey || e.metaKey);
}
else if (e.key === 'Escape')
_gmtM_SH_D04j_10.close();
});
w.addEventListener('click', function (e) {
if (e.target === w || e.target.closest('[data-ts-x]')) {
_gmtM_SH_D04j_10.close();
return;
}
var a = e.target.closest('[data-ts-i]');
if (a) {
e.preventDefault();
go(items[+a.getAttribute('data-ts-i')], e.ctrlKey || e.metaKey);
}
});
if (initial)
inp.value = initial;
draw();
setTimeout(function () { inp.focus(); }, 30);
loadIndex().then(function () { if (document.body.contains(w))
draw(); });
return w;
}
function revealBtn(el) {
try {
el.dispatchEvent(new CustomEvent('gmt:reveal', { bubbles: true }));
}
catch (_) { }
for (var p = el.parentElement; p && p !== document.body; p = p.parentElement)
if (p.tagName === 'DETAILS' && !p.open)
p.open = true;
}
function gofind() {
var p = null;
try {
p = new URLSearchParams(location.search);
}
catch (_) {
return;
}
var t = p && p.get('gofind');
if (!t)
return;
var hint = p.get('gohint') || '', tries = 0;
(function look() {
var bare = function (x) { return norm(x).replace(/(?:[\0-\/:-@\[-`\{-\xA9\xAB-\xB1\xB4\xB6-\xB8\xBB\xBF\xD7\xF7\u02C2-\u02C5\u02D2-\u02DF\u02E5-\u02EB\u02ED\u02EF-\u036F\u0375\u0378\u0379\u037E\u0380-\u0385\u0387\u038B\u038D\u03A2\u03F6\u0482-\u0489\u0530\u0557\u055A-\u055F\u0589\u058A\u058D-\u05CF\u05EB-\u05EE\u05F3-\u061F\u064B-\u065F\u066A-\u066D\u0670\u06D4\u06D6-\u06E4\u06E7-\u06ED\u06FD\u06FE\u0700-\u070F\u0711\u0730-\u074C\u07A6-\u07B0\u07B2-\u07BF\u07EB-\u07F3\u07F6-\u07F9\u07FB-\u07FF\u0816-\u0819\u081B-\u0823\u0825-\u0827\u0829-\u083F\u0859-\u085F\u086B-\u086F\u0888\u0890-\u089F\u08CA-\u0903\u093A-\u093C\u093E-\u094F\u0951-\u0957\u0962-\u0965\u0970\u0981-\u0984\u098D\u098E\u0991\u0992\u09A9\u09B1\u09B3-\u09B5\u09BA-\u09BC\u09BE-\u09CD\u09CF-\u09DB\u09DE\u09E2-\u09E5\u09F2\u09F3\u09FA\u09FB\u09FD-\u0A04\u0A0B-\u0A0E\u0A11\u0A12\u0A29\u0A31\u0A34\u0A37\u0A3A-\u0A58\u0A5D\u0A5F-\u0A65\u0A70\u0A71\u0A75-\u0A84\u0A8E\u0A92\u0AA9\u0AB1\u0AB4\u0ABA-\u0ABC\u0ABE-\u0ACF\u0AD1-\u0ADF\u0AE2-\u0AE5\u0AF0-\u0AF8\u0AFA-\u0B04\u0B0D\u0B0E\u0B11\u0B12\u0B29\u0B31\u0B34\u0B3A-\u0B3C\u0B3E-\u0B5B\u0B5E\u0B62-\u0B65\u0B70\u0B78-\u0B82\u0B84\u0B8B-\u0B8D\u0B91\u0B96-\u0B98\u0B9B\u0B9D\u0BA0-\u0BA2\u0BA5-\u0BA7\u0BAB-\u0BAD\u0BBA-\u0BCF\u0BD1-\u0BE5\u0BF3-\u0C04\u0C0D\u0C11\u0C29\u0C3A-\u0C3C\u0C3E-\u0C57\u0C5B\u0C5E\u0C5F\u0C62-\u0C65\u0C70-\u0C77\u0C7F\u0C81-\u0C84\u0C8D\u0C91\u0CA9\u0CB4\u0CBA-\u0CBC\u0CBE-\u0CDB\u0CDF\u0CE2-\u0CE5\u0CF0\u0CF3-\u0D03\u0D0D\u0D11\u0D3B\u0D3C\u0D3E-\u0D4D\u0D4F-\u0D53\u0D57\u0D62-\u0D65\u0D79\u0D80-\u0D84\u0D97-\u0D99\u0DB2\u0DBC\u0DBE\u0DBF\u0DC7-\u0DE5\u0DF0-\u0E00\u0E31\u0E34-\u0E3F\u0E47-\u0E4F\u0E5A-\u0E80\u0E83\u0E85\u0E8B\u0EA4\u0EA6\u0EB1\u0EB4-\u0EBC\u0EBE\u0EBF\u0EC5\u0EC7-\u0ECF\u0EDA\u0EDB\u0EE0-\u0EFF\u0F01-\u0F1F\u0F34-\u0F3F\u0F48\u0F6D-\u0F87\u0F8D-\u0FFF\u102B-\u103E\u104A-\u104F\u1056-\u1059\u105E-\u1060\u1062-\u1064\u1067-\u106D\u1071-\u1074\u1082-\u108D\u108F\u109A-\u109F\u10C6\u10C8-\u10CC\u10CE\u10CF\u10FB\u1249\u124E\u124F\u1257\u1259\u125E\u125F\u1289\u128E\u128F\u12B1\u12B6\u12B7\u12BF\u12C1\u12C6\u12C7\u12D7\u1311\u1316\u1317\u135B-\u1368\u137D-\u137F\u1390-\u139F\u13F6\u13F7\u13FE-\u1400\u166D\u166E\u1680\u169B-\u169F\u16EB-\u16ED\u16F9-\u16FF\u1712-\u171E\u1732-\u173F\u1752-\u175F\u176D\u1771-\u177F\u17B4-\u17D6\u17D8-\u17DB\u17DD-\u17DF\u17EA-\u17EF\u17FA-\u180F\u181A-\u181F\u1879-\u187F\u1885\u1886\u18A9\u18AB-\u18AF\u18F6-\u18FF\u191F-\u1945\u196E\u196F\u1975-\u197F\u19AC-\u19AF\u19CA-\u19CF\u19DB-\u19FF\u1A17-\u1A1F\u1A55-\u1A7F\u1A8A-\u1A8F\u1A9A-\u1AA6\u1AA8-\u1B04\u1B34-\u1B44\u1B4D-\u1B4F\u1B5A-\u1B82\u1BA1-\u1BAD\u1BE6-\u1BFF\u1C24-\u1C3F\u1C4A-\u1C4C\u1C7E\u1C7F\u1C8B-\u1C8F\u1CBB\u1CBC\u1CC0-\u1CE8\u1CED\u1CF4\u1CF7-\u1CF9\u1CFB-\u1CFF\u1DC0-\u1DFF\u1F16\u1F17\u1F1E\u1F1F\u1F46\u1F47\u1F4E\u1F4F\u1F58\u1F5A\u1F5C\u1F5E\u1F7E\u1F7F\u1FB5\u1FBD\u1FBF-\u1FC1\u1FC5\u1FCD-\u1FCF\u1FD4\u1FD5\u1FDC-\u1FDF\u1FED-\u1FF1\u1FF5\u1FFD-\u206F\u2072\u2073\u207A-\u207E\u208A-\u208E\u20A0-\u2101\u2103-\u2106\u2108\u2109\u2114\u2116-\u2118\u211E-\u2123\u2125\u2127\u2129\u212E\u213A\u213B\u2140-\u2144\u214A-\u214D\u214F\u218A-\u245F\u249C-\u24E9\u2500-\u2775\u2794-\u2BFF\u2CE5-\u2CEA\u2CEF-\u2CF1\u2CF4-\u2CFC\u2CFE\u2CFF\u2D26\u2D28-\u2D2C\u2D2E\u2D2F\u2D68-\u2D6E\u2D70-\u2D7F\u2D97-\u2D9F\u2DA7\u2DAF\u2DB7\u2DBF\u2DC7\u2DCF\u2DD7\u2DDF-\u2E2E\u2E30-\u3004\u3008-\u3020\u302A-\u3030\u3036\u3037\u303D-\u3040\u3097-\u309C\u30A0\u30FB\u3100-\u3104\u3130\u318F-\u3191\u3196-\u319F\u31C0-\u31EF\u3200-\u321F\u322A-\u3247\u3250\u3260-\u327F\u328A-\u32B0\u32C0-\u33FF\u4DC0-\u4DFF\uA48D-\uA4CF\uA4FE\uA4FF\uA60D-\uA60F\uA62C-\uA63F\uA66F-\uA67E\uA69E\uA69F\uA6F0-\uA716\uA720\uA721\uA789\uA78A\uA7DE-\uA7E1\uA7E3-\uA7F0\uA802\uA806\uA80B\uA823-\uA82F\uA836-\uA83F\uA874-\uA881\uA8B4-\uA8CF\uA8DA-\uA8F1\uA8F8-\uA8FA\uA8FC\uA8FF\uA926-\uA92F\uA947-\uA95F\uA97D-\uA983\uA9B3-\uA9CE\uA9DA-\uA9DF\uA9E5\uA9FF\uAA29-\uAA3F\uAA43\uAA4C-\uAA4F\uAA5A-\uAA5F\uAA77-\uAA79\uAA7B-\uAA7D\uAAB0\uAAB2-\uAAB4\uAAB7\uAAB8\uAABE\uAABF\uAAC1\uAAC3-\uAADA\uAADE\uAADF\uAAEB-\uAAF1\uAAF5-\uAB00\uAB07\uAB08\uAB0F\uAB10\uAB17-\uAB1F\uAB27\uAB2F\uAB5B\uAB6A\uAB6B\uAB6E\uAB6F\uABE3-\uABEF\uABFA-\uABFF\uD7A4-\uD7AF\uD7C7-\uD7CA\uD7FC-\uD7FF\uE000-\uF8FF\uFA6E\uFA6F\uFADA-\uFAFF\uFB07-\uFB12\uFB18-\uFB1C\uFB1E\uFB29\uFB37\uFB3D\uFB3F\uFB42\uFB45\uFBB2-\uFBD2\uFD3E-\uFD4F\uFD90\uFD91\uFDC8-\uFDEF\uFDFC-\uFE6F\uFE75\uFEFD-\uFF0F\uFF1A-\uFF20\uFF3B-\uFF40\uFF5B-\uFF65\uFFBF-\uFFC1\uFFC8\uFFC9\uFFD0\uFFD1\uFFD8\uFFD9\uFFDD-\uFFFF]|\uD800[\uDC0C\uDC27\uDC3B\uDC3E\uDC4E\uDC4F\uDC5E-\uDC7F\uDCFB-\uDD06\uDD34-\uDD3F\uDD79-\uDD89\uDD8C-\uDE7F\uDE9D-\uDE9F\uDED1-\uDEE0\uDEFC-\uDEFF\uDF24-\uDF2C\uDF4B-\uDF4F\uDF76-\uDF7F\uDF9E\uDF9F\uDFC4-\uDFC7\uDFD0\uDFD6-\uDFFF]|\uD801[\uDC9E\uDC9F\uDCAA-\uDCAF\uDCD4-\uDCD7\uDCFC-\uDCFF\uDD28-\uDD2F\uDD64-\uDD6F\uDD7B\uDD8B\uDD93\uDD96\uDDA2\uDDB2\uDDBA\uDDBD-\uDDBF\uDDF4-\uDDFF\uDF37-\uDF3F\uDF56-\uDF5F\uDF68-\uDF7F\uDF86\uDFB1\uDFC0-\uDFFF]|\uD802[\uDC06\uDC07\uDC09\uDC36\uDC39-\uDC3B\uDC3D\uDC3E\uDC56\uDC57\uDC77\uDC78\uDC9F-\uDCA6\uDCB0-\uDCDF\uDCF3\uDCF6-\uDCFA\uDD1C-\uDD1F\uDD3A-\uDD3F\uDD5A-\uDD7F\uDDB8-\uDDBB\uDDD0\uDDD1\uDE01-\uDE0F\uDE14\uDE18\uDE36-\uDE3F\uDE49-\uDE5F\uDE7F\uDEA0-\uDEBF\uDEC8\uDEE5-\uDEEA\uDEF0-\uDEFF\uDF36-\uDF3F\uDF56\uDF57\uDF73-\uDF77\uDF92-\uDFA8\uDFB0-\uDFFF]|\uD803[\uDC49-\uDC7F\uDCB3-\uDCBF\uDCF3-\uDCF9\uDD24-\uDD2F\uDD3A-\uDD3F\uDD66-\uDD6E\uDD86-\uDE5F\uDE7F\uDEAA-\uDEAF\uDEB2-\uDEC1\uDEC8-\uDED8\uDEEF-\uDEFF\uDF28-\uDF2F\uDF46-\uDF50\uDF55-\uDF6F\uDF82-\uDFAF\uDFCC-\uDFDF\uDFF7-\uDFFF]|\uD804[\uDC00-\uDC02\uDC38-\uDC51\uDC70\uDC73\uDC74\uDC76-\uDC82\uDCB0-\uDCCF\uDCE9-\uDCEF\uDCFA-\uDD02\uDD27-\uDD35\uDD40-\uDD43\uDD45\uDD46\uDD48-\uDD4F\uDD73-\uDD75\uDD77-\uDD82\uDDB3-\uDDC0\uDDC5-\uDDCF\uDDDB\uDDDD-\uDDE0\uDDF5-\uDDFF\uDE12\uDE2C-\uDE3E\uDE41-\uDE7F\uDE87\uDE89\uDE8E\uDE9E\uDEA9-\uDEAF\uDEDF-\uDEEF\uDEFA-\uDF04\uDF0D\uDF0E\uDF11\uDF12\uDF29\uDF31\uDF34\uDF3A-\uDF3C\uDF3E-\uDF4F\uDF51-\uDF5C\uDF62-\uDF7F\uDF8A\uDF8C\uDF8D\uDF8F\uDFB6\uDFB8-\uDFD0\uDFD2\uDFD4-\uDFFF]|\uD805[\uDC35-\uDC46\uDC4B-\uDC4F\uDC5A-\uDC5E\uDC62-\uDC7F\uDCB0-\uDCC3\uDCC6\uDCC8-\uDCCF\uDCDA-\uDD7F\uDDAF-\uDDD7\uDDDC-\uDDFF\uDE30-\uDE43\uDE45-\uDE4F\uDE5A-\uDE7F\uDEAB-\uDEB7\uDEB9-\uDEBF\uDECA-\uDECF\uDEE4-\uDEFF\uDF1B-\uDF2F\uDF3C-\uDF3F\uDF47-\uDFFF]|\uD806[\uDC2C-\uDC9F\uDCF3-\uDCFE\uDD07\uDD08\uDD0A\uDD0B\uDD14\uDD17\uDD30-\uDD3E\uDD40\uDD42-\uDD4F\uDD5A-\uDD9F\uDDA8\uDDA9\uDDD1-\uDDE0\uDDE2\uDDE4-\uDDFF\uDE01-\uDE0A\uDE33-\uDE39\uDE3B-\uDE4F\uDE51-\uDE5B\uDE8A-\uDE9C\uDE9E-\uDEAF\uDEF9-\uDF09\uDF0B-\uDFBF\uDFE1-\uDFEF\uDFFA-\uDFFF]|\uD807[\uDC09\uDC2F-\uDC3F\uDC41-\uDC4F\uDC6D-\uDC71\uDC90-\uDCFF\uDD07\uDD0A\uDD31-\uDD45\uDD47-\uDD4F\uDD5A-\uDD5F\uDD66\uDD69\uDD8A-\uDD97\uDD99-\uDD9F\uDDAA-\uDDAF\uDDDC-\uDDDF\uDDEA-\uDDF0\uDDF2-\uDEDF\uDEF3-\uDF01\uDF03\uDF11\uDF34-\uDF4F\uDF5A-\uDFAF\uDFB1-\uDFBF\uDFD5-\uDFFF]|\uD808[\uDF9A-\uDFFF]|\uD809[\uDC70-\uDC74\uDD44-\uDD4F\uDE87-\uDFFF]|[\uD80A\uD812-\uD817\uD819\uD825-\uD82A\uD82D\uD82E\uD830-\uD832\uD836\uD83D\uD83F\uD87C\uD87D\uD87F\uD88E-\uD8B3\uD8C0-\uDBFF][\uDC00-\uDFFF]|\uD80B[\uDC00-\uDF8F\uDFF1-\uDFFF]|\uD80D[\uDC30-\uDC40\uDC47-\uDC5F]|\uD810[\uDFFB-\uDFFF]|\uD811[\uDE47-\uDFFF]|\uD818[\uDC00-\uDCFF\uDD1E-\uDD2F\uDD3A-\uDFFF]|\uD81A[\uDE39-\uDE3F\uDE5F\uDE6A-\uDE6F\uDEBF\uDECA-\uDECF\uDEEE-\uDEFF\uDF30-\uDF3F\uDF44-\uDF4F\uDF5A\uDF62\uDF78-\uDF7C\uDF90-\uDFFF]|\uD81B[\uDC00-\uDD3F\uDD6D-\uDD6F\uDD7A-\uDE3F\uDE97-\uDE9F\uDEB9\uDEBA\uDED4-\uDEFF\uDF4B-\uDF4F\uDF51-\uDF92\uDFA0-\uDFDF\uDFE2\uDFE4-\uDFF1\uDFF7-\uDFFF]|\uD823[\uDCDB-\uDCFE\uDD21-\uDD7F\uDDF3-\uDDFF]|\uD824[\uDD92-\uDD9F\uDDD3-\uDFFF]|\uD82B[\uDC00-\uDFEF\uDFF4\uDFFC\uDFFF]|\uD82C[\uDD29-\uDD31\uDD33-\uDD4F\uDD53\uDD54\uDD56-\uDD63\uDD69-\uDD6F\uDEFC-\uDFFF]|\uD82F[\uDC6B-\uDC6F\uDC7D-\uDC7F\uDC89-\uDC8F\uDC9A-\uDFFF]|\uD833[\uDC00-\uDCEF\uDCFA-\uDFFF]|\uD834[\uDC00-\uDEBF\uDED4-\uDEDF\uDEF4-\uDF5F\uDF79-\uDFFF]|\uD835[\uDC55\uDC9D\uDCA0\uDCA1\uDCA3\uDCA4\uDCA7\uDCA8\uDCAD\uDCBA\uDCBC\uDCC4\uDD06\uDD0B\uDD0C\uDD15\uDD1D\uDD3A\uDD3F\uDD45\uDD47-\uDD49\uDD51\uDEA7\uDEC1\uDEDB\uDEFB\uDF15\uDF35\uDF4F\uDF6F\uDF89\uDFA9\uDFC3\uDFCC\uDFCD]|\uD837[\uDC00-\uDEFF\uDF82-\uDF8F\uDF97-\uDFCC]|\uD838[\uDC00-\uDC2F\uDC6E-\uDCFF\uDD2D-\uDD36\uDD3E\uDD3F\uDD4A-\uDD4D\uDD4F-\uDE8F\uDEAE-\uDEBF\uDEEC-\uDEEF\uDEFA-\uDFFF]|\uD839[\uDC00-\uDCCF\uDCEC-\uDCEF\uDCFA-\uDDCF\uDDEE\uDDEF\uDDFB-\uDEBF\uDEDF\uDEE3\uDEE6\uDEEE\uDEEF\uDEF5-\uDEFD\uDF00-\uDFDF\uDFE7\uDFEC\uDFEF\uDFFF]|\uD83A[\uDCC5\uDCC6\uDCD0-\uDCFF\uDD44-\uDD4A\uDD4C-\uDD4F\uDD5A-\uDFFF]|\uD83B[\uDC00-\uDC70\uDCAC\uDCB0\uDCB5-\uDD00\uDD2E\uDD3E-\uDDFF\uDE04\uDE20\uDE23\uDE25\uDE26\uDE28\uDE33\uDE38\uDE3A\uDE3C-\uDE41\uDE43-\uDE46\uDE48\uDE4A\uDE4C\uDE50\uDE53\uDE55\uDE56\uDE58\uDE5A\uDE5C\uDE5E\uDE60\uDE63\uDE65\uDE66\uDE6B\uDE73\uDE78\uDE7D\uDE7F\uDE8A\uDE9C-\uDEA0\uDEA4\uDEAA\uDEBC-\uDFFF]|\uD83C[\uDC00-\uDCFF\uDD0D-\uDFFF]|\uD83E[\uDC00-\uDFEF\uDFFA-\uDFFF]|\uD869[\uDEE0-\uDEFF]|\uD86E\uDC1F|\uD873[\uDEAE\uDEAF]|\uD87A[\uDFE1-\uDFEF]|\uD87B[\uDE5E-\uDFFF]|\uD87E[\uDE1E-\uDFFF]|\uD884[\uDF4B-\uDF4F]|\uD88D[\uDC7A-\uDFFF]|\uD8BF[\uDC40-\uDFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF])+/g, ' ').trim(); };
var nt = bare(t), hit = null, hidden = null;
if (!nt)
return;
[].forEach.call(document.querySelectorAll('button,a[href],[role="button"],[data-hint]'), function (el) {
if (hit)
return;
var s = bare((el.textContent || '') + ' ' + (el.getAttribute('title') || '') + ' ' + (el.getAttribute('aria-label') || ''));
if (s.indexOf(nt) < 0)
return;
if (el.offsetParent !== null)
hit = el;
else if (!hidden)
hidden = el;
});
if (hit)
return flash(hit, t, hint);
if (hidden && tries > 1)
revealBtn(hidden);
if (++tries < 16)
return setTimeout(look, 500);
banner('«' + t + '» بهالصفحة جوّا نافذة أو بيطلع بعد ما تفتح شي' + (hint ? ' — ' + hint : '') + '.');
})();
}
global.GMTTools.loadIndex = loadIndex;
global.GMTTools.qwords = qwords;
global.GMTTools.score = score;
global.GMTTools.openSearch = openSearch;
function mountSearch(tries) {
try {
if (!(global.GMT_INTERNAL === true || global.GMT_INTERNAL === 1))
return;
if (document.getElementById('gmt-tsearch-btn'))
return;
var host = document.querySelector('.gmt-refresh-bar') || document.getElementById('gmt-refresh-bar');
if (!host) {
if ((tries || 0) < 20)
setTimeout(function () { mountSearch((tries || 0) + 1); }, 500);
return;
}
var b = document.createElement('button');
b.id = 'gmt-tsearch-btn';
b.type = 'button';
b.title = '🔎 بحث بالأدوات والإعدادات';
b.setAttribute('aria-label', 'بحث بالأدوات والإعدادات');
b.setAttribute('data-keep-fab', '1');
b.textContent = '🔎';
b.style.cssText = 'position:relative;width:30px;height:30px;border-radius:9px;border:1px solid rgba(0,0,0,.08);background:#fff;color:#0f172a;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;font-size:15px;line-height:1;padding:0;flex:none';
b.onclick = function () { openSearch(''); };
host.insertBefore(b, host.firstChild);
var sync = function () { var q = document.querySelector('input#q[aria-label="بحث في النظام"]'), vis = !!(q && q.offsetParent !== null && q.getClientRects().length); if (vis)
b.style.setProperty('display', 'none', 'important');
else
b.style.removeProperty('display'); };
sync();
setTimeout(sync, 1200);
global.addEventListener('resize', sync);
}
catch (_) { }
}
if (typeof document !== 'undefined') {
var _boot = function () { mountSearch(0); setTimeout(gofind, 900); };
if (document.readyState === 'loading')
document.addEventListener('DOMContentLoaded', _boot);
else
_boot();
}
})(window);
(function (g) {
if (g.GMTAsk)
return;
var loading = false;
function real() { var A = g.GMTAsk; return A && !A.__stub ? A : null; }
function later(name) {
return function () {
var a = arguments, t0 = Date.now();
return new Promise(function (res) {
(function w() {
var A = real();
if (A && typeof A[name] === 'function')
return res(A[name].apply(A, a));
if (!loading && Date.now() - t0 > 2500) {
loading = true;
try {
var s = document.createElement('script');
s.src = "old/gmt-ask.js";
(document.head || document.documentElement).appendChild(s);
}
catch (_) { }
}
if (Date.now() - t0 > 8000)
return res(name === 'confirm' ? false : null);
setTimeout(w, 40);
})();
});
};
}
g.GMTAsk = { __stub: 1, alert: later('alert'), confirm: later('confirm'), choose: later('choose'), form: later('form'), prompt: later('prompt') };
})(typeof window !== 'undefined' ? window : globalThis);
(function () {
if (typeof document === 'undefined' || window.__gmtEarlyGuard)
return;
window.__gmtEarlyGuard = true;
var SKIP = { if: 1, return: 1, event: 1, this: 1, document: 1, window: 1, location: 1, history: 1, alert: 1, confirm: 1, var: 1, let: 1, const: 1, typeof: 1, void: 1, new: 1, try: 1 };
function defined(name) {
if (typeof window[name] !== 'undefined')
return true;
try {
return (0, eval)('typeof ' + name) !== 'undefined';
}
catch (e) {
return true;
}
}
function note() {
var n = document.getElementById('gmt-wait-note');
if (!n) {
n = document.createElement('div');
n.id = 'gmt-wait-note';
n.setAttribute('role', 'status');
n.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483000;background:#111827;color:#fff;padding:10px 16px;border-radius:12px;font:900 13px Cairo,Tahoma,sans-serif;direction:rtl;box-shadow:0 8px 24px rgba(0,0,0,.3)';
(document.body || document.documentElement).appendChild(n);
}
n.textContent = '⏳ الصفحة عم تتحمّل — لحظة وأعد الضغط';
n.style.display = 'block';
clearTimeout(n.__t);
n.__t = setTimeout(function () { n.style.display = 'none'; }, 2200);
}
document.addEventListener('click', function (e) {
var el = e.target && e.target.closest && e.target.closest('[onclick]');
if (!el)
return;
var m = String(el.getAttribute('onclick') || '').match(/^\s*(?:return\s+)?(?:window\.)?([A-Za-z_$][\w$]*)\s*[.(]/);
if (!m || SKIP[m[1]] || defined(m[1]))
return;
e.preventDefault();
e.stopPropagation();
note();
}, true);
})();
(function () {
if (typeof document === 'undefined' || !document.querySelector)
return;
var load = function () {
if (window.GMTModal || document.querySelector("script[src*=\"old/gmt-modal.js\"],script[src*=\"old/gmt-core.js\"]"))
return;
var m = document.createElement('script');
m.src = "old/gmt-modal.js?v=20261215b1565";
(document.head || document.documentElement).appendChild(m);
};
if (document.readyState === 'loading')
document.addEventListener('DOMContentLoaded', load);
else
load();
})();
(function (g) {
function sup(r) {
var s = String(r.supplier || '').replace(/\([^)]*\)/g, ' ').replace(/\s+لتجارة.*$/, '').replace(/^\s*(شركة|صالة|مؤسسة|محل)\s+/, '')
.replace(/,?\s*(Co\.?,?\s*)?Ltd\.?/i, '').replace(/\b(Trading|Photographic|Equipment)\b/gi, '').replace(/^\s*Shenzhen\s+/i, '').replace(/[\s,]+/g, ' ').trim();
if (r.inv_type === 'germany')
return !s || /^europe/i.test(s) ? 'أوروبا' : 'أوروبا ' + s;
if (r.inv_type === 'china')
return s ? 'الصين ' + s : 'الصين';
return s || 'مورّد مو مكتوب';
}
function day(r) { var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(r.inv_date || r.date || r.created_at || '')); return m ? +m[3] + '/' + +m[2] + '/' + m[1] : ''; }
function paper(r) { var m = /^(?:[^\d]*\d*\/)?\s*0*(\d{2,6})$/.exec(String(r.supplier_inv || '').trim()); return m ? 'ورقة ' + m[1] : ''; }
function num(r) { var p = paper(r); if (p)
return p; var m = /(\d+)\s*$/.exec(String(r.inv_number || '')); return m ? 'رقم ' + Number(m[1]) : ''; }
function of(r) { if (!r)
return ''; if (!r.supplier && !r.inv_date)
return String(r.inv_number || (r.id != null ? '#' + r.id : '')); return 'فاتورة ' + [sup(r), day(r), num(r)].filter(Boolean).join(' · '); }
function short(r) { return [day(r), num(r)].filter(Boolean).join(' · ') || String((r && r.inv_number) || ''); }
g.GMTPoName = { of: of, short: short, sup: sup, day: day };
})(window);
