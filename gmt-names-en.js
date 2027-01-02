/* gmt-names-en.js — (PRT-F61 · المالك seq 2792) «كل أسامي المنتجات على الفواتير تكون بالإنجليزي… واللي ما لها ينكتب لها»
   GMTNameEn(name) ⇒ الاسم الإنجليزي للطباعة. حسب نصّ الاسم (مو الرقم) ⇒ بيمشي على الفواتير القديمة كمان.
   ① بلا عربي ⇒ كما هو · ② اسم خاصّ بالجدول X · ③ جمل بالترتيب R · ④ ضلّ حرف عربي ⇒ الاسم الأصلي كامل (ولا مرّة اسم ناقص:
   «أرجل هبوط DJI Mini 4 Pro» ما بتصير «DJI Mini 4 Pro»). اسم جديد ما انترجم؟ ضيفه بـX. */
(function (g) {
  'use strict';
  if (g.GMTNameEn) return;
  var AR = /[\u0600-\u06ff]/;
  var X = {
    /* منتجات انضافت أو تغيّر اسمها بعد ٢٥ ك١ */
    'NP-588 مونوبود وعصا سيلفي 2 في 1 مع قاعدة ترايبود': 'NP-588 2-in-1 Monopod and Selfie Stick with Tripod Base',
    'Telesin C03 إضاءة سيلفي دائرية مغناطيسية': 'Telesin C03 Magnetic Round Selfie Light',
    'تريغر Yongnuo RF603C II لاسلكي': 'Yongnuo RF603C II Wireless Trigger',
    'حقيبة DJI الأصلية — قياس L (Air / Avata)': 'DJI Original Bag, Size L (Air / Avata)',
    'حقيبة DJI الأصلية — قياس S (Mini / Neo / Flip)': 'DJI Original Bag, Size S (Mini / Neo / Flip)',
    'ريموت DJI FPV Remote Controller 3': 'DJI FPV Remote Controller 3',
    'محوّل Nanlite إلى Bowens': 'Nanlite to Bowens Mount Adapter',
    'موشن DJI RC Motion 3': 'DJI RC Motion 3',
    'نظارة DJI Goggles N3 للدرون (FPV)': 'DJI Goggles N3 (FPV)',
    '15*17cm diffuser softboxes دفيوزر فلاش': '15x17cm Flash Softbox Diffuser',
    '200W T200PROهيد': 'T200PRO 200W Moving Head Light', '300W TJ300Ⅱهيد': 'TJ300 II 300W Moving Head Light',
    '4 in 1 E27 Base Socket Light Lamp 50*70cm softbox سوفت بوكس لمبات كيت': '50x70cm Softbox Kit with 4-in-1 E27 Lamp Socket',
    '50cm x 70cm with Grids سوفت مع غريد': '50x70cm Softbox with Grid', '60cm -with grids -سوفت مع غريد اوكتا': '60cm Octagonal Softbox with Grid',
    '2 Propeller Holder مراوح دي جي آي ميني 2-4k se': '2x Propeller Holder for DJI Mini 2 / 4K / SE',
    'AY-49 طقم صناعة الفيديو — ترايبود · إضاءة LED · مايك · حامل هاتف · ريموت': 'AY-49 Video Making Kit (Tripod, LED Light, Microphone, Phone Holder, Remote)',
    'BAFANG BF-100W إضاءة COB ثنائية اللون 100 واط': 'BAFANG BF-100W Bi-Color COB Light 100W',
    'Banxyeمايك الغني عن التعريف مغناطيسي مع عزل الضوضاء': 'Banxye Magnetic Wireless Microphone with Noise Cancellation',
    'Bbc 9 قبضة تصوير': 'BBC 9 Shooting Grip', 'BD-300D RGB حامل تصوير منتجات مضيئ rgp': 'BD-300D RGB Illuminated Product Photography Stand',
    'BD-300D حامل تصوير منتجات. مضيئ': 'BD-300D Illuminated Product Photography Stand', 'BD-600X / T602 COB رأس إضاءة ابيض شمسي': 'BD-600X / T602 COB Light Head (Daylight)',
    'BD400-SS رأس اضائة ابيض شمسي': 'BD400-SS Light Head (Daylight)', 'BediroT40 هيد لايت موجه مدمج بطارية': 'Bediro T40 Spot Head Light with Built-in Battery',
    'BFT-02B حامل تصوير منتجات معدني': 'BFT-02B Metal Product Photography Stand', 'Canon 430ex iiفلاش': 'Canon Speedlite 430EX II Flash',
    'Canon 70D — جديد بودي أونلي': 'Canon 70D — New (Body Only)', 'Canon EOS M50 Mark II Content Creator Kit (نسخة الكرياتيف)': 'Canon EOS M50 Mark II Content Creator Kit',
    'DJIAvataCharerCP.FP.00000073.01 شاحن رباعي': 'DJI Avata 4-Battery Charging Hub (CP.FP.00000073.01)',
    'DJI Mini: 2_4k-se_2se_mini-se مجموعة فلاتر': 'Filter Set for DJI Mini 2 / 4K / SE / 2SE', 'Dji rc motion2 موشن': 'DJI RC Motion 2',
    'Dji rc ريمونت شاشة': 'DJI RC Remote with Screen', 'Dji rc شاشة': 'DJI RC Remote with Screen', 'حقيبة كتف DJI Neo 2': 'DJI Neo 2 Shoulder Bag', 'حقيبة كتف DJI Neo': 'DJI Neo Shoulder Bag',
    'بطارية درون DJI Neo 2': 'DJI Neo 2 Battery', 'بطارية درون dji neo': 'DJI Neo Battery', 'شاحن ثلاثي DJI Neo 2 — Charging Hub': 'DJI Neo 2 Triple Charging Hub', 'شاحن ثلاثي DJI Neo — Two-Way Charging Hub': 'DJI Neo Triple Two-Way Charging Hub', 'مصد حماية dji neo2': 'Collision Protection Bumper for DJI Neo 2',
    'Dji rc2 ريمونت بشاشة الاصدار الثاني': 'DJI RC 2 Remote with Screen',
    'E30 RGB حامل تصوير منتجات': 'E30 RGB Product Photography Stand', 'HONGDAK HD-130 إضاءة LED حلقية للماكرو': 'HONGDAK HD-130 Macro LED Ring Light',
    'Godox X5C مُطلِق لفلاش iT32 — كانون': 'Godox X5C Flash Trigger for iT32 — Canon',
    'Koson لوح اضائة ضخم ٢٤ انش rgp 100w مع ريمونت': 'Koson 24" RGB Light Panel 100W with Remote',
    'L13Dترايبود ذكي مع ريمونت واضائة. دوران 360 درجة للتبع': 'L13D Smart Tripod with Remote and Light, 360° Tracking',
    'Q01ترايبود ذكي مع ريمونت واضائة. دوران 360 درجة للتبع': 'Q01 Smart Tripod with Remote and Light, 360° Tracking',
    'Q02 Dترايبود ذكي مع ريمونت واضائة. دوران 360 درجة للتبع': 'Q02D Smart Tripod with Remote and Light, 360° Tracking',
    'Legendary Vocal زوج من مايكات البودكاست الاحترافية :': 'Legendary Vocal Professional Podcast Microphones (Pair)',
    'LJ-S02 كف إضاءة موبايل RGB': 'LJ-S02 RGB Mobile Light Panel', 'Mamen LED-M1SE كف إضاءة RGB': 'Mamen LED-M1SE RGB Light Panel',
    'M-66 RGB Pro هيد لايت موجّه يعمل بالبطارية': 'M-66 RGB Pro Battery-Powered Spot Head Light', 'M8518 رأس موجه. 500w rgp': 'M8518 Spot Head 500W RGB',
    'MCCELرأس اضائة مستمرة 300w مع ريمونت': 'MCCEL 300W Continuous Light Head with Remote', 'Microphone Stand PROFESSIONAL ستاند مايك': 'Professional Microphone Stand',
    'MJ-27RGB إضاءة يوتيوب RGB عصا بعاكسين': 'MJ-27RGB RGB Stick Light with Two Reflectors', 'MS 300 فلاش استوديو': 'MS 300 Studio Flash',
    'N-432PRO LED ليد اضائة ابيض شمسي يعمل بالبطارية والكهرباء': 'N-432PRO LED Light (Daylight), Battery and AC Powered',
    'Nek holder max هولدر رقبة. ماغ سيف ماكس': 'Neck Holder Max (MagSafe)', 'NiceFoto TC-210RGB.W كف إضاءة احترافي': 'NiceFoto TC-210RGB.W Professional Light Panel',
    'NP-3160S.ترايبود': 'NP-3160S Tripod', 'QIRUI QL-80pro رأس إضاءة LED مع ريموت': 'QIRUI QL-80pro LED Light Head with Remote',
    'RL- (BatteryPowered) يعمل بالبطارية مع ريمونت 100w': 'RL Battery-Powered Ring Light 100W with Remote', 'RL1100 RGB Light Stick — عصا إضاءة RGB': 'RL1100 RGB Light Stick',
    'RL-260 إضاءة LED على شكل قلب USB': 'RL-260 Heart-Shaped LED Light (USB)', 'Sc-02 حامل كاميرا تثبيت على السيارة': 'SC-02 Car Camera Mount',
    'SNB130-RGB تيوب صغير': 'SNB130-RGB Small Tube Light', 'Telesin P5-BGP-04 إضاءة سيلفي بمرآة': 'Telesin P5-BGP-04 Selfie Light with Mirror',
    'TOKQI P03 ترايبود ذكي تتبّع الوجه 360°': 'TOKQI P03 Smart Tripod, 360° Face Tracking', 'Ulanzi VL120 RGB LED كف اضائة يولنزي': 'Ulanzi VL120 RGB LED Light Panel',
    'VL-68RGB إضاءة موبايل RGB بمشبك': 'VL-68RGB Clip-On RGB Mobile Light', 'VL60 إضاءة موبايل LED بمشبك': 'VL60 Clip-On LED Mobile Light',
    'VocalStents حامل متعدد الوظائف لتصوير مراجعات': 'VocalStents Multi-Function Review Shooting Stand', 'X68 Vacuum Suction ستاند شفط': 'X68 Vacuum Suction Stand',
    'YM-S100 RGBهيد': 'YM-S100 RGB Head Light', 'YM-S60 RGBهيد': 'YM-S60 RGB Head Light', 'Ym 1000 رأس موجه اشكال': 'YM 1000 Spot Head (Pattern Projector)', 'Ym 800 رأس موجه اشكال': 'YM 800 Spot Head (Pattern Projector)',
    'Ym-600ss رأس موجه ابيض شمسي': 'YM-600SS Spot Head (Daylight)', 'آلة دخان 500 واط للمسرح والحفلات': 'Smoke Machine 500W for Stage and Events', 'آلة دخان محمولة LENSGO Smoke GO': 'LENSGO Smoke GO Portable Smoke Machine',
    'إضاءة LED دائرية 6 إنش USB (الموديل الثاني)': 'Round LED Light 6" USB (Model 2)', 'إضاءة LED دائرية 10 إنش USB 5V': 'Round LED Light 10" USB 5V',
    'إضاءة ماغ سيف دائرية (Circular mobile LED light)': 'Round MagSafe Mobile LED Light', 'إضاءة ماغ سيف مربّعة (Mobile LED light square)': 'Square MagSafe Mobile LED Light',
    'ادابتر Canon ef _r': 'Canon EF to EOS R Adapter', 'ادابتر سيغما تصحيح عدسة': 'Sigma Lens Calibration Adapter (Dock)', 'اضائة هيد اشكال M10 Portable Flashlight': 'M10 Portable Pattern Head Light',
    'براكيت فلاش بذراع مرن وقاعدة فلاش': 'Flash Bracket with Flexible Arm and Shoe Mount', 'براكيت للسوفت': 'Softbox Bracket', 'براكيت معدني V لفلاشين': 'V-Shaped Metal Bracket for Two Flashes',
    'بطارية dji flip : BWX141-3110-7.16': 'DJI Flip Battery BWX141-3110-7.16', 'بطارية DJI Mini 2 / 4K / SE / 2SE Battery BWX161-2250-7.7': 'DJI Mini 2 / 4K / SE / 2SE Battery BWX161-2250-7.7',
    'بطارية F550/F570 لإضاءة الليد (بطارية واحدة)': 'F550/F570 Battery for LED Light (Single)', 'بطارية درون dji neo': 'DJI Neo Battery', 'بطارية كانون LP-E12 أصلية (M50)': 'Canon LP-E12 Original Battery (M50)',
    'بطارية كانون LP-E8 أصلية': 'Canon LP-E8 Original Battery', 'بطارية وهمية e12': 'LP-E12 Dummy Battery', 'بطارية وهمية e17': 'LP-E17 Dummy Battery', 'بور غريب zu 60': 'Power Grip ZU 60',
    'ترايبود ذكي للهاتف والكمرا مع اضائة وريمونت': 'Smart Tripod for Phone and Camera with Light and Remote', 'تريغر فلاش يونغو': 'Yongnuo Flash Trigger', 'تيليبرومبتر LENSGO TC12 12.9 إنش': 'LENSGO TC12 Teleprompter 12.9"',
    'تيوب لايت ذكي مع قاعدة': 'Smart Tube Light with Base', 'جلدة دائرية تحكم للكمرا': 'Camera Control Dial Rubber', 'جلدة عين': 'Eyecup', 'جهاز تنظيف كهربائي للكاميرا والعدسات LENSGO — نفخ وشفط': 'LENSGO Electric Camera and Lens Cleaner (Blow and Suction)',
    'حافظة Sunnylife لدرون DJI Neo — شكل فراشة (NE-SN908) أسود': 'Sunnylife Butterfly Case for DJI Neo (NE-SN908), Black', 'حافظة جيمبال LENSGO LYNCA 80D — على الخصر أو الكتف (Gimbal Holster)': 'LENSGO LYNCA 80D Gimbal Holster (Waist or Shoulder)',
    'حامل تابلت 7–10.5 إنش لريموت الدرون': 'Tablet Holder 7–10.5" for Drone Remote', 'حامل تمديد علوي عام للدرون (Expander)': 'Universal Top Extension Mount for Drones', 'حامل خلفية تصوير 2x3م مع خلفية 2x2م وحقيبة': 'Backdrop Stand 2x3m with 2x2m Backdrop and Bag',
    'حامل علوي (Strap Mount) لـ DJI Mini 5 Pro': 'Top Strap Mount for DJI Mini 5 Pro', 'حامل علوي (Strap Mount) للدرون — Mavic Air 2 / FIMI X8SE / Mavic Pro / Mavic 2': 'Top Strap Mount for Mavic Air 2 / FIMI X8SE / Mavic Pro / Mavic 2',
    'حامل علوي عام (Strap Mount) للدرون': 'Universal Top Strap Mount for Drones', 'حزام رقبة لجهاز تحكم درون DJi مبطن': 'Padded Neck Strap for DJI Remote Controller', 'حزام كتف مزدوج لكاميرتين K Quick Strap': 'K Quick Strap Dual Camera Shoulder Strap',
    'حقيبة dji flip مخصصة': 'Dedicated Bag for DJI Flip', 'حقيبة dji اصلية لكل فئة Dji mini-neo-flip': 'DJI Original Bag for DJI Mini / Neo / Flip', 'حقيبة حمل 120x38x43': 'Carrying Bag 120x38x43', 'حقيبة ستاند 83x8x8 مقاومة للماء': 'Stand Bag 83x8x8, Water-Resistant',
    'حقيبة ظهر للكاميرا الاحترافية TARION PB-01': 'TARION PB-01 Professional Camera Backpack', 'حقيبة كانون أساسي سوداء': 'Canon Original Bag, Black', 'حقيبة كانون اكس لارج': 'Canon Bag, X-Large', 'حقيبة كتف سمول': 'Shoulder Bag, Small', 'حقيبة كتف لارج': 'Shoulder Bag, Large',
    'حلقات ماكرو أوتوفوكس Canon EF (13/21/31mm)': 'Autofocus Macro Extension Tubes for Canon EF (13/21/31mm)', 'خلفية تصوير قطن 2x3م': 'Cotton Backdrop 2x3m', 'دبوس ريمونت جوز': 'Remote Control Sticks (Pair)',
    'درون DM90 بكاميرا مزدوجة': 'DM90 Drone with Dual Camera', 'درون E99 بكاميرا مزدوجة': 'E99 Drone with Dual Camera', 'درون Sky Master ذكي بكاميرا وتفادي عوائق': 'Sky Master Smart Drone with Camera and Obstacle Avoidance',
    'ذراع تعليق أفقي 74-135cm': 'Horizontal Boom Arm 74-135cm', 'ذراع عاكس أفقي 66-170cm': 'Horizontal Reflector Arm 66-170cm', 'رأسية ستاند موبايل 360': '360° Phone Holder Head for Stand', 'رأسية ستاند موبايل U-CLIP': 'U-Clip Phone Holder Head for Stand',
    'ريموت BETAFPV LiteRadio 2 — محاكي طيران FPV': 'BETAFPV LiteRadio 2 Remote (FPV Simulator)', 'زوج أغطية EF-M (غطاء بودي + غطاء عدسة خلفي) لكاميرات Canon EOS M': 'EF-M Cap Pair (Body Cap + Rear Lens Cap) for Canon EOS M',
    'زوج اغطية rf': 'RF Body and Rear Lens Cap (Pair)', 'زوج اغطية كمرا': 'Camera Body and Rear Lens Cap (Pair)', 'زوج مايك هوليلاند لارك m2sمغناطيسي مع عزل حقيقي للضوضاء': 'Hollyland Lark M2S Magnetic Microphone (Pair) with Noise Cancellation',
    'ستاند ستانلس 2.8م': 'Stainless Steel Stand 2.8m', 'ستاند مايك W11747 — Microphone Stand Professional Recording': 'W11747 Professional Recording Microphone Stand', 'ستراب كانون Canon — Strap for Canon': 'Strap for Canon', 'ستراب نظارة fvp': 'FPV Goggles Strap',
    'سترة حمل كاميرتين (حزام صدر + حافظة جانبية على الخصر)': 'Dual Camera Carrying Harness (Chest Strap + Waist Holster)', 'سترة صحفي': 'Photographer / Press Vest', 'سوفت بالون 75 cm': 'Lantern Softbox 75cm',
    'سوفت بوكس 50x70 مع قاعدة لمبة ومفتاح (قابس أوروبي)': 'Softbox 50x70 with Lamp Socket and Switch (EU Plug)', 'سوفت بوكس 50x70 مع لمبة 135W E27': 'Softbox 50x70 with 135W E27 Lamp', 'سوفت بوكس 60x90 بايونت معدني': 'Softbox 60x90 with Metal Bowens Mount',
    'سوفت بوكس تركيب سريع 65cm مع غريد نايس فوتو': 'NiceFoto Quick-Setup Softbox 65cm with Grid', 'سوفت بوكس تركيب سريع 90cm مع غريد نايس فوتو': 'NiceFoto Quick-Setup Softbox 90cm with Grid', 'سوفت بوكس جريد 90×70': 'Softbox 90x70 with Grid', 'سوفت بوكس عادي 90×70': 'Softbox 90x70',
    'سوفت بوكس فلاش 25x25سم': 'Flash Softbox 25x25cm', 'سوفت بوكس فلاش ثماني 20سم': 'Octagonal Flash Softbox 20cm', 'سوفت بوكس فلاش مخروطي قابل للطي 44سم': 'Foldable Conical Flash Softbox 44cm', 'سوفت بوكس مدور مع غريد 75cm': 'Round Softbox 75cm with Grid',
    'شاحن lp e8 كوبي': 'LP-E8 Charger (Copy)', 'شاحن ثلاثي LP-E17 USB بشاشة (وحده)': 'LP-E17 Triple USB Charger with Display (Charger Only)', 'شاحن ثلاثيDJI Mini: 2_4k-se_2se_mini-se Two-Way Charging Hub': 'DJI Mini 2 / 4K / SE / 2SE Two-Way Charging Hub (3 Batteries)',
    'شاحن دبل lc 17 usb': 'LC-E17 Dual USB Charger', 'شاحن دبل lp e12 usb': 'LP-E12 Dual USB Charger', 'شاحن دبل lp e8 usb': 'LP-E8 Dual USB Charger', 'شاحن كانون LC-E8 أصلي لبطارية LP-E8': 'Canon LC-E8 Original Charger for LP-E8 Battery', 'شاحن كوبي LC-E17 قوي (شكل الأصلي)': 'LC-E17 Charger (Copy, High Quality)',
    'شاحن مزدوج درون dji flip': 'DJI Flip Dual Battery Charger', 'شنتاية ظهر كانون قياس سمول': 'Canon Backpack, Small', 'شنتاية ظهر كانون قياس لارج': 'Canon Backpack, Large', 'شنتاية ظهر كانون قياس ميديوم': 'Canon Backpack, Medium', 'شنتة كتف اساسي': 'Original Shoulder Bag',
    'طقم M8 مع 2 مايك BM800': 'M8 Kit with 2x BM800 Microphones', 'طقم بطاريتين LP-E17 كوبي + شاحن ثنائي USB': '2x LP-E17 Battery (Copy) + Dual USB Charger', 'طقم فلاتر ND لـ DJI Avata 2 (5 قطع)': 'ND Filter Set for DJI Avata 2 (5 pcs)', 'طقم فلاتر لـ DJI Neo (6 قطع)': 'Filter Set for DJI Neo (6 pcs)',
    'طقم مراوح DJI Mini 2 / Mini SE': 'Propeller Set for DJI Mini 2 / Mini SE', 'عدة تنظيف كاميرا': 'Camera Cleaning Kit', 'عدة تنظيف كانون اصلية': 'Canon Original Cleaning Kit', 'عصا تمديد للجيمبال 73cm': 'Gimbal Extension Rod 73cm', 'عصا سيلفي بإضاءة Q11s': 'Q11s Selfie Stick with Light',
    'علبة حفظ بطاقات الذاكرة LYNCA KH15C (CFexpress A/B + SD)': 'LYNCA KH15C Memory Card Case (CFexpress A/B + SD)', 'غطا 82mm lens cap for CANON': '82mm lens cap for CANON', 'غطا درون مبني4': 'DJI Mini 4 Drone Cover', 'غطاء فلاش كاميرا': 'Camera Hot Shoe Cover', 'فريم علوي dji avata': 'DJI Avata Top Frame',
    'فلاش يونغو YN560 III بكج كامل — مع ريموت وتريغر ودفيوزر مربّع وحقيبة': 'Yongnuo YN560 III Flash Full Package (Remote, Trigger, Square Diffuser, Bag)', 'قاعدة Rp': 'EOS RP Base Grip', 'قشاط اكسترا سماكة': 'Extra-Thick Strap', 'قشاط يد كمرا': 'Camera Hand Strap', 'قمع اضاءة': 'Light Snoot',
    'كاميرا M11 Pets 4K صغيرة مغناطيسية': 'M11 Pets 4K Mini Magnetic Camera', 'كاميرا أكشن Serounder 4K Ultra HD بواي فاي': 'Serounder 4K Ultra HD Action Camera with Wi-Fi', 'كاميرا أكشن Serounder Full HD 1080P مقاومة للماء 30 م': 'Serounder Full HD 1080P Action Camera, Waterproof 30m',
    'كاميرا جيب Pocket Camera بشاشة 1.69 إنش': 'Pocket Camera with 1.69" Screen', 'كاميرا للسيارة dvr full hdT 626 Vehicle BlackBOX DVR': 'T626 Full HD Vehicle BlackBOX DVR', 'كبل USB-C dji قصير 15سم': 'DJI USB-C Short Cable 15cm', 'كروما مجموعة كاملة': 'Chroma Key Backdrop Full Set', 'كف اضائة Vl': 'VL Light Panel',
    'كفر سيليكون لريموت DJI rc (أسود)': 'Silicone Case for DJI RC Remote (Black)', 'كلاكيت تصوير 30x24.5': 'Film Clapperboard 30x24.5', 'كلاكيت تصوير أسود': 'Film Clapperboard, Black', 'لدات انارة Telesin LED P5-BGD-17': 'Telesin P5-BGD-17 LED Light', 'لدات انارة Telesin LED S5-BGD-07': 'Telesin S5-BGD-07 LED Light',
    'لزقات شاشة m50': 'Screen Protector for Canon M50', 'لزقة شاشة 250d': 'Screen Protector for Canon 250D', 'لوح إضاءة LED صغير 6 إنش USB مع 4 فلاتر ألوان': 'Small LED Light Panel 6" USB with 4 Color Filters', 'لوح إضاءة LED صغير 8 إنش USB مع 4 فلاتر ألوان': 'Small LED Light Panel 8" USB with 4 Color Filters', 'لوح إضاءة LED مربّع 11 إنش USB 5V': 'Square LED Light Panel 11" USB 5V',
    'مايك اف 11-2': 'F11-2 Wireless Microphone', 'مايك زوج K35': 'K35 Microphone (Pair)', 'مايك لاسلكي Lavalier بعلبة شحن (مرسلان)': 'Wireless Lavalier Microphone with Charging Case (2 TX)', 'مايك لاسلكي Lavalier يدعم مرسلين': 'Wireless Lavalier Microphone (Supports 2 TX)', 'مايك لاسلكي SX9 (مرسلان + مستقبل)': 'SX9 Wireless Microphone (2 TX + 1 RX)',
    'مايك لاسلكي يدوي JBL 30S مع مستقبل (UHF)': 'JBL 30S Handheld Wireless Microphone with Receiver (UHF)', 'مايك متعدد المآخذ SX26 زوج': 'SX26 Multi-Connector Microphone (Pair)', 'مايك مزدوج من شركة Remax k12 اصلي مع عزل حقيقي للضوضاء': 'Remax K12 Original Dual Microphone with Noise Cancellation',
    'مجموعة تنظيف الكاميرا من "Shomex"': 'Shomex Camera Cleaning Kit', 'مجموعة فلاتر dji avata': 'Filter Set for DJI Avata', 'مجموعة فلاتر NEEWER ND&CPL قياس 58': 'NEEWER ND & CPL Filter Set 58mm', 'مجموعة كاملة للاستوديو': 'Complete Studio Set', 'محول rc ل ايباد': 'RC to iPad Adapter', 'محول مايك من تايب سي الى ايفون (JAYMATEX)': 'JAYMATEX USB-C to iPhone Microphone Adapter',
    'مراوح air3 3s': 'Propellers for DJI Air 3 / 3S', 'مراوح DJI Neo الأصلية (4 مراوح)': 'DJI Neo Original Propellers (4 pcs)', 'مراوح Mini: 2_4k-se_2se_mini-se Propellers 4726 FM': 'DJI Mini 2 / 4K / SE / 2SE Propellers 4726 FM', 'مروحة يد صغيرة USB (زهري/أزرق)': 'Mini USB Hand Fan (Pink/Blue)', 'مشبك تثبيت (كلامب) مع حامل هاتف': 'Mounting Clamp with Phone Holder',
    'مقبض تصوير Telesin Magsafe P5-MP-001BK': 'Telesin MagSafe Shooting Grip P5-MP-001BK', 'منصة هبوط درون 50*50': 'Drone Landing Pad 50x50cm', 'مواد دخان (سائل لآلة الدخان)': 'Smoke Fluid (for Smoke Machine)', 'ميني ترايبود قابل للطي — قياس صغير': 'Foldable Mini Tripod — Small', 'ميني ترايبود قابل للطي — قياس صغير جداً': 'Foldable Mini Tripod — Extra Small',
    'نظام إسقاط (Airdrop) للدرون Mavic / Air 2S': 'Airdrop System for Mavic / Air 2S', 'نظام إسقاط مزدوج (Airdrop) عام للدرون': 'Universal Dual Airdrop System for Drones', 'نظام ميكروفون لاسلكي مدمج لشخصين Godox MoveLink II M2.': 'Godox MoveLink II M2 Compact Wireless Microphone System (2-Person)', 'هوليلاند لارك m1': 'Hollyland Lark M1', 'كفر سيليكون مع إضاءة (الموديل غير محدّد)': 'Silicone Case with Light', 'وصلة داتا': 'Data Cable',
    'حقيبة صلبة مقاومة للماء DJI Air 3 / DJI Air 3S': 'Waterproof Hard Case for DJI Air 3 / Air 3S', 'Canon Speedlite Mini Stand ستاند فلاش صغير': 'Canon Speedlite Mini Stand', 'Yongnuo Speedlite YN560 II فلاش': 'Yongnuo Speedlite YN560 II Flash', 'M1 فلاش صغير': 'M1 Mini Flash'
  };
  /* جمل ثابتة: [نمط، بديل] بالترتيب — P = بادئة بتنتقل: «كفر سيليكون EOS R» ⇒ «Silicone Case for EOS R» */
  var P = [
    ['أرجل هبوط مرتفعة', 'Extended Landing Gear for '], ['حقيبة صلبة مقاومة للماء', 'Waterproof Hard Case for '], ['حقيبة ظهر إسفنجية مخصّصة', 'Custom Foam Backpack for '], ['واقي مراوح', 'Propeller Guard for '],
    ['مصدّ حماية من الاصطدام', 'Collision Protection Bumper for '], ['كفر سيليكون', 'Silicone Case for Canon '], ['مراوح', 'Propellers for '], ['بطاقة ذاكرة', '', ' Memory Card'], ['قارئة ذواكر', '', ' Card Reader'], ['ستراب كانون', 'Canon Strap '],
    ['جيمبال هاتف', '', ' Phone Gimbal'], ['ترايبود ذكي', '', ' Smart Tripod'], ['ترايبود', '', ' Tripod'], ['سيلفي موبايل', '', ' Selfie Stick'], ['صندوق تصوير', 'Photo Light Box '], ['كوب حراري', 'Thermal Cup '], ['عاكس 5 في 1', '5-in-1 Reflector '], ['سوفت بوكس', 'Softbox '],
    ['ستاند', 'Light Stand '], ['فلتر CPL مستقطب دائري قطر', 'Circular Polarizer (CPL) Filter '], ['مايك لاسلكي', '', ' Wireless Microphone'], ['عدسة', '', ' Lens'], ['كرت صوت', ''], ['هود معدن', 'Metal Lens Hood ']
  ];
  var R = [
    [/(\d)\s*(?:إنش|انش)/g, '$1"'], [/(\d)\s*سم(?![\u0600-\u06ff])/g, '$1cm'], [/(\d)\s*م(?![\u0600-\u06ff])/g, '$1m'],
    [/\((\d+) بطاريات \+ حقيبة\)/g, '($1 Batteries + Bag)'], [/\((\d+) بطاريات\)/g, '($1 Batteries)'], [/\(طقم (\d+) قطع · بديلة\)/g, '(Set of $1, Compatible)'], [/\(طقم (\d+) قطع\)/g, '(Set of $1)'], [/\(طقم\)/g, '(Set)'],
    [/نظارة Goggles Integra/g, 'Goggles Integra'], [/\(ريموت RC 2 \+ نظارة\)/g, '(RC 2 Remote + Goggles)'], [/مع عدسة 18-55 الإصدار الثالث/g, 'with 18-55 III Lens'], [/\(الخط الأحمر\)/g, '(L-Series)'], [/\(جسم الكاميرا فقط\)/g, '(Body Only)'],
    [/بطارية إير 3S|بطارية أفاتا 2/g, ''], [/شاحن متعدد (?:إير 3S|أفاتا 2)/g, ''], [/قياسي \(Standard Combo\)/g, 'Standard Combo'], [/كومبو قياسي/g, 'Standard Combo'], [/فلاي مور كومبو/g, 'Fly More Combo'], [/كومبو/g, 'Combo'], [/قياسي/g, 'Standard'],
    [/مع ريموت DJI RC 2/g, 'with DJI RC 2 Remote'], [/مع ريموت (RC-N\d)/g, 'with $1 Remote'], [/مع ريموت/g, 'with Remote'], [/الدرون فقط/g, 'Drone Only'], [/أوبن بوكس/g, 'Open Box'], [/مستعملة?/g, 'Used'], [/جديد/g, 'New'],
    [/شاحن أصلي/g, 'Original Charger'], [/بطارية أصلية/g, 'Original Battery'], [/قبضة بطارية/g, ''], [/ترايبود ذكي/g, 'Smart Tripod'], [/مع ستاند 1\.6m/g, 'Ring Light with 1.6m Stand'], [/ستاند مايك \(كبير\)/g, 'Microphone Stand (Large)'], [/ستاند 2 في 1/g, '2-in-1 Stand'],
    [/ايزي اوكتا سوفت بوكس/g, ''], [/رأس اضاءة/g, 'Light Head'], [/إضاءة سيلفي مغناطيسية/g, 'Magnetic Selfie Light'], [/إضاءة جيب/g, ''], [/فلاش ماكرو حلقي/g, 'Macro Ring Flash'], [/فلاش/g, 'Flash'], [/تريغر/g, 'Trigger'], [/مونوبود/g, 'Monopod'],
    [/قبضة تصوير تلسن|هولدر رقبة|ذراع سحري|كبل شحن|صندوق تصوير منتجات|غطا/g, ''], [/كومبو/g, 'Combo'], [/هيد/g, 'Head Light'], [/قطر/g, ''], [/زهري/g, 'Pink'], [/أسود/g, 'Black'], [/أبيض/g, 'White'], [/أحمر/g, 'Red'], [/أصفر/g, 'Yellow'], [/أخضر/g, 'Green'], [/أزرق/g, 'Blue'], [/رمادي/g, 'Gray'], [/مايك/g, 'Microphone'], [/ترايبود/g, 'Tripod'], [/بطارية/g, 'Battery'], [/مع غريد/g, 'with Grid'], [/فلتر/g, 'Filter']
  ];
  /* كلمة عربية زايدة لأنّ معناها مكتوب أصلاً بالإنجليزي بالاسم نفسه */
  var DUP = [[/hood/i, /هود/g], [/reflector/i, /عاكس/g], [/tripod/i, /ترايبود/g], [/stand/i, /ستاند/g], [/adapter/i, /ادابتر/g], [/battery/i, /بطارية/g], [/filter/i, /فلتر/g]];
  var cache = {};
  function tidy(s) { return s.replace(/－/g, '-').replace(/\bIens\b/g, 'lens').replace(/(\d)lens\b/g, '$1 lens').replace(/\s+([,)])/g, '$1').replace(/\(\s+/g, '(').replace(/\s{2,}/g, ' ').replace(/^[\s·:.\-—]+|[\s·:\-—]+$/g, '').trim(); }
  function build(n) {
    var s = n, i, p, pre = '', post = '';
    s = s.replace(/([A-Za-z0-9.])(?=[\u0621-\u064a])/g, '$1 ').replace(/([\u0621-\u064a])(?=[A-Za-z0-9])/g, '$1 ');
    if (/gold & silver/i.test(s)) s = s.replace(/عاكس/g, 'Reflector');
    s = s.replace(/بطارية إير 3S|بطارية أفاتا 2|قبضة بطارية/g, ' ');
    for (i = 0; i < DUP.length; i++) if (DUP[i][0].test(s)) s = s.replace(DUP[i][1], ' ');
    if (/^ew/i.test(s)) s = s.replace(/هود/g, 'Lens Hood');
    s = s.trim();
    for (i = 0; i < P.length; i++) { p = P[i]; if (s.indexOf(p[0]) === 0) { pre = p[1]; post = p[2] || ''; s = s.slice(p[0].length); break; } }
    for (i = 0; i < R.length; i++) s = s.replace(R[i][0], R[i][1]);
    s = tidy(s);
    if (post && s.indexOf(' — ') > 0) { s = s.replace(' — ', post + ' — '); post = ''; }
    return tidy(pre + s + post).replace(/for Canon EOS EOS/g, 'for Canon EOS').replace(/\/ DJI /g, '/ ');
  }
  g.GMTNameEn = function (name) {
    var n = String(name == null ? '' : name).replace(/\s+/g, ' ').trim(); if (!AR.test(n)) return name == null ? '' : name;
    if (cache[n] != null) return cache[n];
    var r = X[n] || ''; if (!r) { try { r = build(n); } catch (_) { r = ''; } }
    return (cache[n] = (r && !AR.test(r) && /[A-Za-z]{2}/.test(r)) ? r : n);
  };
  /* للجداول العربية: الاسم الإنجليزي معزول باتّجاهه (حتى ما ينقلب القوس الأخير) — esc = دالّة الهروب عند المنادي */
  g.GMTNameEnHTML = function (name, esc) { var r = g.GMTNameEn(name), h = esc(r); return AR.test(String(r)) ? h : '<bdi dir="ltr">' + h + '</bdi>'; };
})(typeof window !== 'undefined' ? window : globalThis);
