










(function (global) {
  'use strict';

  var PRIMARY = 'المفتي';



  var ORDER = ['المفتي', 'بابل', 'مسارات', 'سات', 'القدموس', '*', 'الرافدين', 'هافال', 'شوفير'];
  function orderOf(co) {
    var i = ORDER.indexOf(co); if (i < 0) i = ORDER.indexOf(canonCompany(co));
    return i < 0 ? ORDER.indexOf('*') : i;
  }
  function sortCompanies(list) {
    return (list || []).map(function (c, i) { return [c, i]; }).sort(function (a, b) { return (orderOf(a[0]) - orderOf(b[0])) || (a[1] - b[1]); }).map(function (x) { return x[0]; });
  }



  var SPEED = {
    'المفتي'  : { level: 'fastest', label: 'الأسرع', eta: true },
    'بابل'    : { level: 'fastest', label: 'الأسرع' },
    'مسارات'  : { level: 'fast',    label: 'سريع' },
    'سات'     : { level: 'mid',     days: '٣–٥ أيام' },
    'القدموس' : { level: 'mid',     days: '٣–٥ أيام' },
    'الرافدين': { level: 'slow',    days: '٤–٧ أيام' },
    'هافال'   : { level: 'slow',    days: '٤–٧ أيام' }
  };

  function speedOf(company, city) {
    var co = canonCompany(company), x = SPEED[co]; if (!x) return null;
    var time = x.days || '';
    if (x.eta && city && global.GMTEta) {
      try { time = global.GMTEta.text({ shipping_company: co, address: city }).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); } catch (_) {}
    }
    return { level: x.level, label: x.label || '', time: time, text: [x.label, time].filter(Boolean).join(' · ') };
  }














  var MAIN_OFFICE = {
    'المفتي': {
      'دمشق'    : 'فكتوريا',
      'حمص'     : 'الحضارة',
      'إدلب'    : 'دوار المحراب',
      'درعا'    : 'خلف دوار الحمامة',
      'حلب'     : 'شارع بارون',
      'حماة'    : 'ساحة العاصي',
      'اللاذقية': 'الزراعة',
      'طرطوس'   : 'مول الحمرات',
      'بانياس'  : 'بانياس'
    }
  };



  var TRACK_URLS = {
    'المفتي':  'http://90.153.255.28:8080/ords/f?p=102:03',
    'القدموس': 'https://www.alkadmous.com/',
    'بابل':    'https://www.babel-express.com/track',


    'سات':     'https://sat-cargo.com/track'
  };


  var TRACK_BY_NUM = { 'سات': 'https://sat-cargo.com/track?q={n}', 'بابل': 'https://www.babel-express.com/track?awb={n}' };










  var NO_TRACKING = { 'الرافدين': 'لا توفّر الرافدين تتبّعاً إلكترونياً — اتّصل بالمكتب' };

  var OFFICES = {
    'المفتي': {
      'دمشق': [
        { name: 'القدم',        addr: 'دوار البوابة بـ200 متر قبل محطة القطار',                          phone: '0965112162' },
        { name: 'البرامكة',     addr: 'شارع سانا مقابل كلية الهندسة المدنية',                            phone: '0965112158' },
        { name: 'فكتوريا',      addr: 'مقابل البريد جانب شركة الحافظ للحوالات المالية',                   phone: '0965112161' },
        { name: 'عربين',        addr: 'دوار الحلزونة مقابل الهرم جانب مكتب مسارات',                       phone: '0965112136' },
        { name: 'الزبلطاني',    addr: 'خلف مبنى الجوازات سابقاً — شارع التريكو مقسم (16)',                phone: '0965112148' },
        { name: 'جرمانا',       addr: 'الكورنيش الشمالي مقابل مطعم أوركيد',                              phone: '0965112163' },

        { name: 'القطيفة',      addr: 'الشارع العام — مقابل شنان — خلف المؤسسة السورية للتجارة',          phone: '0950002130' },
        { name: 'النبك',        addr: 'شارع المشفى — الإشارة — الطريق المؤدّي إلى الشارع الحكومي',          phone: '0965112146' },

        { name: 'الحريقة',      addr: 'نهاية سوق الذهب جانب شركة القدموس مقابل شركة العودة',              phone: '0965112139' },

        { name: 'الدحاديل',     addr: 'ساحة معامل الدفاع',                                               phone: '0950052439' }
      ],
      'حلب': [
        { name: 'شارع بارون',   addr: 'ساحة الكرنك',                                                     phone: '0965112156' },
        { name: 'كراج الراموسة',addr: 'كراج الراموسة',                                                   phone: '' },
        { name: 'السريان',      addr: 'السريان القديمة مقابل ثانوية مازن دباغ',                          phone: '0965112165' },
        { name: 'الفرقان',      addr: 'شارع دوار الشرطة بجانب مفرق جامع أهل',                            phone: '0965112169' },
        { name: 'منبج',         addr: 'شرقي جسر السرب جانب مؤسسة البطوشي للحج والعمرة',                   phone: '0965112170' },
        { name: 'الباب',        addr: 'بوابة السنتر مقابل مطعم علايا',                                   phone: '0965112144' },
        { name: 'السكن الجامعي وحدة 18', addr: 'منطقة الفرقان',                                          phone: '0965112166' }
      ],
      'حمص': [

        { name: 'الحضارة',      addr: 'شارع الحضارة الرئيسي — دخلة العبارة بازار الحضارة مقابل شركة MTN',    phone: '0950002115' },
        { name: 'جورة الشياح',  addr: 'مقابل مجمع تشرين خلف الهجرة والجوازات بجانب جامع الباشا',          phone: '0965112157' },
        { name: 'الكراج الشمالي', addr: 'مكتب الكراج الشمالي',                                           phone: '' }
      ],
      'حماة': [
        { name: 'ساحة العاصي',  addr: 'خلف شركة MTN جانب شركة القدموس',                                  phone: '0965112167' },
        { name: 'مصياف',        addr: 'مقابل استديو الربيع جانب ورشة فادي',                              phone: '0950052437' },
        { name: 'السلمية',      addr: 'شارع حماة غرب كازية الدولة',                                      phone: '0965112145' },
        { name: 'الحاضر',       addr: 'مقابل حلويات جنيد وعروني جانب قهوة جلالة',                         phone: '0965112147' },

        { name: 'باب طرابلس',   addr: 'مقابل كراجات مصياف',                                              phone: '' },
        { name: 'شطحة',         addr: 'الطريق العام فوق شركة الهرم للحوالات المالية',                     phone: '' }
      ],
      'اللاذقية': [
        { name: 'الزراعة',      addr: 'مفرق سبيرو',                                                      phone: '0965112141' },
        { name: 'الشيخ ضاهر',   addr: 'جانب جامع العجان',                                                phone: '0965112141' }
      ],
      'جبلة': [
        { name: 'جبلة',         addr: 'دوار الكراج الجديد مقابل دخلة الصناعة',                           phone: '0965112140' }
      ],
      'طرطوس': [
        { name: 'مول الحمرات',  addr: 'مقابل أمن الدولة سابقاً',                                         phone: '0965112160' },
        { name: 'دريكيش',       addr: 'الدريكيش بجانب المحكمة',                                          phone: '0965112168' },
        { name: 'صافيتا',       addr: 'مقابل كازية حداد',                                                phone: '0965112168' }
      ],
      'بانياس': [
        { name: 'بانياس',       addr: 'شارع القصور',                                                     phone: '0965112142' },
        { name: 'بانياس البلد', addr: 'بناية البرج مقابل دنيا للعطور بجانب ضوء القمر',                    phone: '0950052434' }
      ],
      'إدلب': [
        { name: 'دوار المحراب', addr: 'مقابل المتحف أول طريق بنش',                                       phone: '0965112164' },
        { name: 'أريحا',        addr: 'مقابل المحكمة — كازية الأهرام — مكتب البدوي سابقاً',                phone: '0950052438' }
      ],
      'سراقب': [
        { name: 'سراقب',        addr: 'غرب سوق الهال بـ200 متر', phone: '0965112150' }
      ],
      'سرمدا': [
        { name: 'سرمدا',        addr: 'ساحة باب الهوى القديمة بعد الكراج بـ50 متر مقابل مطعم حسكل',       phone: '0950052435' }
      ],
      'خان شيخون': [
        { name: 'خان شيخون',    addr: 'غرب مشفى العماد بـ100 متر',                                       phone: '0965112149' }
      ],
      'درعا': [
        { name: 'خلف دوار الحمامة', addr: 'جانب مدرسة الفالوجي',                                         phone: '0965112159' },
        { name: 'الصنمين',      addr: 'مدينة الصنمين دوار المحطة',                                       phone: '0965112138' },
        { name: 'جاسم',         addr: 'الساحة العامة شارع سويسرا',                                       phone: '' }
      ],
      'السويداء': [
        { name: 'دوار الشعلة',  addr: 'دوار الشعلة',                                                     phone: '0965112137' }
      ]    },


    'هافال': {
      'الحسكة':   [ { name:'الحسكة', addr:'خلف الجامع الكبير', phone:'0994577122' } ],
      'القامشلي': [ { name:'القامشلي', addr:'منتصف شارع الوحدة', phone:'0938761549' } ],
      'عامودا':   [ { name:'عامودا', addr:'مقابل صيدلية هيلين', phone:'0988603868' } ],
      'القحطانية':[ { name:'القحطانية', addr:'الشارع العام', phone:'0988603868' } ],
      'الجوادية': [ { name:'الجوادية', addr:'الشارع العام مقابل البلدية', phone:'0998976301' } ],
      'رميلان':   [ { name:'رميلان', addr:'باب العائلات', phone:'0937888147' } ],
      'المالكية': [ { name:'المالكية', addr:'دوار السوق ومكتب الكراج', phone:'0992788002' } ]
    },


    'مسارات': {
      'دمشق': [
        { name:'المنطقة الصناعية', addr:'تقاطع الكراج — جانب الهرم المالي', phone:'0989555831' },
        { name:'البرامكة', addr:'دخلة حلويات شامية — جانب نقليات باشورى', phone:'0989555848' },
        { name:'الحريقة', addr:'شارع غسان — قبل دخلة البريد', phone:'0989555794' },
        { name:'الحمرا', addr:'شارع الحمرا — مقابل مول لاميرادا', phone:'0989555834' },
        { name:'جرمانا', addr:'مقابل مفرق القريات الضيق على الشارع العام', phone:'0989555836' },
        { name:'نهر عيشة', addr:'خلف التاون سنتر — شارع المصانع', phone:'0989555839' },
        { name:'أشرفية صحنايا', addr:'مقابل المستوصف', phone:'0989555854' },
        { name:'عربين', addr:'ساحة الهرم — مقابل الهرم المالي', phone:'0989555724' },
        { name:'يبرود', addr:'مقابل جامع أبو بكر الصديق', phone:'0989555856' },
        { name:'الكسوة', addr:'مقابل الكازية العسكرية', phone:'0989555858' },
        { name:'القطيفة', addr:'محمصة ومجمع السلطان — جانب الهرم للحوالات المالية', phone:'0989555882' },
        { name:'معربا', addr:'حي الشرق — مقابل منتزه الخال', phone:'0989555780' },
        { name:'النبك', addr:'شارع أمين — جانب الفصول الأربعة', phone:'0989555806' }
      ],
      'حلب': [
        { name:'القوتلي', addr:'القوتلي', phone:'0989555816' },
        { name:'السفيرة', addr:'جانب الهرم للحوالات المالية', phone:'0989555826' },
        { name:'الفرقان', addr:'جانب إشارات الشرطة', phone:'0989555818' },
        { name:'بستان الباشا', addr:'جانب مسبح العروبة', phone:'0989555821' },
        { name:'السليمانية', addr:'جانب كازية تتان', phone:'0989555807' },
        { name:'بستان كلاب', addr:'شارع الكوكتيالت', phone:'0989555825' },
        { name:'الصالحين', addr:'جانب المقبرة', phone:'0989555811' },
        { name:'المشارقة', addr:'مقابل سوق الهال القديم', phone:'0989555824' },
        { name:'الباب', addr:'حي الريان — غرب دوار الراعي بـ100 متر', phone:'0989555893' },
        { name:'منبج', addr:'حي الحزاونة', phone:'0989555873' },
        { name:'الشيخ مقصود', addr:'طلعة فروج عمار', phone:'0989555815' },


        { name:'باب الفرج', addr:'', phone:'' }
      ],
      'حمص': [
        { name:'الصناعة', addr:'المدخل الأول — خلف الدفاع المدني — مقابل القدسي للزيت', phone:'0989555881' },
        { name:'شين', addr:'جانب مكتب الهرم للحوالات المالية', phone:'0989555895' },
        { name:'عين العجوز', addr:'الطريق العام — جانب مجوهرات رشيد', phone:'0989555890' },
        { name:'الرستن', addr:'الطريق العام', phone:'0989555779' },
        { name:'القصير', addr:'مدخل القصير الرئيسي — مقابل الجمعية السورية للتنمية الاجتماعية', phone:'0984265555' },
        { name:'الدبلان', addr:'غرب جامع الدروبي — دخلة مطعم أبو العز', phone:'0989555877' },
        { name:'مرمريتا', addr:'الطريق العام — جانب الهرم المالي', phone:'0989555787' }
      ],
      'حماة': [
        { name:'مغيلة', addr:'خلف نادي السيف', phone:'0989555778' },
        { name:'محردة', addr:'جانب الهرم المالي', phone:'0989555892' },
        { name:'الحاضر', addr:'خلف الهجرة والجوازات', phone:'0989555870' },
        { name:'السلمية', addr:'الكراج الجنوبي', phone:'0989555830' },
        { name:'السقيلبية', addr:'جنوب دوار الكراج', phone:'0989555889' },
        { name:'مصياف', addr:'شارع شتيوي سيفو — مقابل بناء الأسمر', phone:'0989555891' },
        { name:'سلحب', addr:'شارع البلدية — جانب بالة ياسر', phone:'0939823498' }
      ],
      'اللاذقية': [
        { name:'المنطقة الصناعية', addr:'طريق المخفر — مقابل ليزر تك', phone:'0989555866' },
        { name:'الريجة', addr:'خلف كراج البرلمان — مقابل رافي للحديد', phone:'0989555886' },
        { name:'جبلة', addr:'المنطقة الصناعية — جانب مسجد علي بن أبي طالب', phone:'0989555885' }
      ],
      'طرطوس': [
        { name:'الصناعة', addr:'قرب المخفر', phone:'0989555859' },
        { name:'شارع الثورة', addr:'مقابل السورية للتجارة', phone:'0989555857' },
        { name:'الصفصافة', addr:'مفرق الصفصافة — جانب معصرة الخليل', phone:'0989555878' },
        { name:'الخراب', addr:'خراب مرقية — أوتستراد طرطوس بانياس', phone:'0989555879' },
        { name:'دريكيش', addr:'شارع المحكمة — قرب الهرم للحوالات المالية', phone:'0989555897' },
        { name:'صافيتا', addr:'الشارع الرئيسي — جانب المستوصف', phone:'0989555896' },
        { name:'بانياس', addr:'أول طريق المنزلة — الطريق الخدمي', phone:'0989555884' }
      ],
      'السويداء': [ { name:'السويداء', addr:'خلف مسرح التربية', phone:'0989555889' } ],
      'درعا': [
        { name:'الصنمين', addr:'طريق دمشق درعا القديم', phone:'0989555806' },
        { name:'درعا', addr:'المنطقة الصناعية — الشارع الرئيسي', phone:'0989555887' }
      ],
      'إدلب': [
        { name:'سرمدا', addr:'طريق باب الهوى القديم — مقابل مكتبة الفداء', phone:'0989555872' },
        { name:'مدينة إدلب', addr:'جانب الجامع الكبير — مقابل المجمع التربوي — خلف الأمن الجنائي', phone:'0989555871' }
      ]
    },


    'بابل': {
      'دمشق': [
        { name:'القابون', addr:'خلف كراجات البولمان — جانب معمل أوكسيجين النبك', phone:'0987443334' },
        { name:'البرامكة / الحلبوني', addr:'خلف قهوة كمحة — شارع فلسطين — أبراج سورية', phone:'0987443334' }
      ],
      'حلب':     [ { name:'حلب الجديدة', addr:'دوار الشفا — عند الإشارة الضوئية', phone:'0987443334' } ],
      'حمص':     [ { name:'البغطاسية', addr:'مقابل المركز الثقافي — مجمع النورس', phone:'0987443334' } ],
      'حماة':    [ { name:'الأندلس', addr:'مقابل دار أبي الفداء للعلوم الشرعية', phone:'0987443334' } ],
      'اللاذقية':[ { name:'الجمهورية', addr:'أول شارع الجمهورية', phone:'0987443334' } ],
      'طرطوس':  [ { name:'الحمرات', addr:'مقابل مول الحمرات', phone:'0987443334' } ],
      'إدلب':    [ { name:'الغربي', addr:'شارع العشرين', phone:'0987443334' } ],
      'درعا':    [ { name:'الشهداء', addr:'شارع شكري القوتلي', phone:'0987443334' } ]
    },


    'القدموس': {
      'دمشق': [
        { name:'الحمرا', addr:'شارع الحمرا', phone:'0988003038' },
        { name:'البرامكة', addr:'زقاق الجن — مقابل ملعب تشرين — جانب وكالة مازدا', phone:'0993300904' },
        { name:'الحريقة', addr:'بالقرب من بنك سوريا والمهجر', phone:'0993307780' },
        { name:'شارع بغداد', addr:'مقابل كازية عوض', phone:'0993300935' },
        { name:'البحصة', addr:'جسر فكتوريا — جانب فندق القيروان', phone:'0993307798' },
        { name:'فكتوريا', addr:'مكتب النور', phone:'0997253866' },
        { name:'المرجة', addr:'بناء الشرابي — مدخل فندق نجمة الشرق', phone:'0932416672' },
        { name:'المزة 86', addr:'قبل ساحة عروس الجبل — جانب ملحمة الغدير', phone:'0993307815' },
        { name:'دحاديل', addr:'حي القدم — ساحة معامل الدفاع', phone:'0987214551' },
        { name:'قدسيا', addr:'نزلة الصفصاف — جانب مدرسة غسان حمود', phone:'0992881166' },
        { name:'أشرفية صحنايا', addr:'خلف البنك العربي', phone:'0965095515' },
        { name:'جديدة عرطوز', addr:'البلد — امتداد شارع البلدية', phone:'0993307787' },
        { name:'قطنا', addr:'شارع يوسف العظمة — مقابل المجمع التربوي', phone:'0937499444' },
        { name:'جرمانا', addr:'شارع الفارس — جانب الفاميلي فود', phone:'0993307816' },
        { name:'ضاحية حرستا', addr:'جزيرة D3 — جانب طعمة للاتصالات', phone:'0998769268' },
        { name:'يبرود', addr:'حي الصالحية — شارع رامي مقابل المخفر', phone:'0944977799' },
        { name:'القطيفة', addr:'شارع الثورة — خلف المالية', phone:'0992048571' },
        { name:'دير عطية', addr:'الحي الجنوبي — شارع يوسف العظمة — مول القلمون', phone:'0998817750' },
        { name:'النبك', addr:'الحي الغربي — شارع المشفى — تقاطع الإشارة', phone:'0996988832' }
      ],
      'اللاذقية': [
        { name:'المكتب الرئيسي', addr:'ساحة الأوقاف — بناء القدموس', phone:'0998769270' },
        { name:'مكتب الكراج', addr:'كراج البولمان — دوار اليمن', phone:'0991077022' },
        { name:'دوار الزراعة', addr:'بناية الياطر — جانب بوظة أمية', phone:'0988744800' },
        { name:'الرمل الشمالي', addr:'جانب نادي معلا الرياضي', phone:'0993307782' },
        { name:'حي الصليبة', addr:'سوق التجار', phone:'0932519486' },
        { name:'المحافظة', addr:'خلف بناء المحافظة الجديدة', phone:'0993307817' },
        { name:'القرداحة', addr:'دوار بيت جديد', phone:'0933520392' },
        { name:'جبلة', addr:'الملعب البلدي', phone:'0993300921' },
        { name:'كراج جبلة', addr:'الكراج الجديد', phone:'0993300926' },
        { name:'السخابة', addr:'جانب سوق الهال', phone:'0938980626' }
      ],
      'طرطوس': [
        { name:'المكتب الرئيسي', addr:'البلدية', phone:'0985077191' },
        { name:'الشيخ بدر', addr:'ساحة الشيخ بدر', phone:'0993300925' },
        { name:'الشيخ سعد', addr:'أوتوستراد طرطوس-الشيخ سعد — قبل كازية الشيخ سعد', phone:'0936412412' },
        { name:'الكراج القديم', addr:'الكورنيش الشرقي — جانب سوق الخضار', phone:'0993377780' },
        { name:'سوق الهال', addr:'سوق الهال', phone:'0939836630' },
        { name:'المنطار', addr:'طريق طرطوس-طرابلس — جانب البلدية', phone:'0993307810' },
        { name:'بانياس', addr:'الكورنيش — جانب مديرية النقل', phone:'0988950500' },
        { name:'محطة الرمال الذهبية', addr:'أوتوستراد طرطوس-اللاذقية — محطة القدموس الغربية', phone:'0930974212' },
        { name:'القدموس', addr:'السوق — دخلة توفير البريد', phone:'0993300919' },
        { name:'صافيتا', addr:'الحارة الشرقية — أول طريق البازار — مقابل سيرتيل', phone:'0993300918' },
        { name:'دريكيش', addr:'السوق — ساحة الجامع', phone:'0993300917' }
      ],
      'حمص': [
        { name:'الحضارة', addr:'مقابل بنك بيمو — قرب الإطفائية — بعد نزلة معهد الأمل', phone:'0993300924' },
        { name:'الزهراء', addr:'شارع مكاتب السيارات — غرب شارع إسكندرون — مقابل صيدلية البلسم', phone:'0998769273' },
        { name:'الحواش', addr:'الطريق العام — مقابل مطعم إريبكا', phone:'0938777831' },
        { name:'شين', addr:'غربي دوار الكهرباء 100 متر', phone:'0993307792' }
      ],
      'حماة': [
        { name:'كراج البولمان', addr:'كراج البولمان الجديد', phone:'0993300920' },
        { name:'ساحة العاصي', addr:'جانب المصالح العقارية — مقابل فندق برج حماة', phone:'0998764314' },
        { name:'مصياف', addr:'مقابل الصحة المدرسية', phone:'0930974211' },
        { name:'السلمية', addr:'شارع حمص — جانب مشفى فرج', phone:'0993307781' },
        { name:'سلحب', addr:'حي المشتل — كراج سلحب', phone:'0993307793' },
        { name:'سقيلبية', addr:'الأوتوستراد — الطريق العام — مقابل مديرية المنطقة', phone:'0937340095' },
        { name:'محردة', addr:'شارع صبرا — الأوتوستراد الفوقاني', phone:'0958331461' },
        { name:'كفربهم', addr:'الشارع الرئيسي — شمال كنيسة السيدة', phone:'0944545465' }
      ],
      'حلب': [
        { name:'الجميلية', addr:'ساحة سعد الله الجابري — مقابل البريد', phone:'0993300910' },
        { name:'الفرقان', addr:'خلف جامع أهل بدر — شارع صيدلية العناية', phone:'0944676555' },
        { name:'المتحف', addr:'أول شارع بارون — أمام المتحف الوطني', phone:'0937081096' },
        { name:'الجابرية', addr:'أمام حديقة ميسلون — عند مشفى ميسلون', phone:'0993307784' },
        { name:'السليمانية', addr:'جانب كازية تتان — شارع حج حبيب', phone:'0954797786' },
        { name:'الراموسة', addr:'كراج الراموسة', phone:'0993300913' }
      ],
      'السويداء': [ { name:'السويداء', addr:'شرق مبنى المحافظة — غرب دوار تشرين — طريق مشفى العناية', phone:'0993307805' } ],
      'درعا': [
        { name:'حي القصور', addr:'المحطة جنوب البانوراما — حي القصور', phone:'0965095528' },
        { name:'الصنمين', addr:'الحي الجنوبي — الطريق الرئيسي', phone:'0965095534' }
      ]
    },









    'الرافدين': {
      'دمشق': [
        { name:'دمشق شحن',      addr:'', phone:'0956666611' },
        { name:'دمشق شحن (٢)',  addr:'', phone:'0956666121' },
        { name:'دمشق كراج',     addr:'', phone:'0981766606' },
        { name:'دمشق واتساب',   addr:'', phone:'0956666106' },
        { name:'وادي المشاريع', addr:'', phone:'0999775691' }
      ],
      'حمص':     [ { name:'حمص',        addr:'', phone:'0956666101' } ],
      'حلب': [
        { name:'السليمانية', addr:'', phone:'0956666103' },
        { name:'الراموسة',   addr:'', phone:'0956666116' }
      ],
      'الحسكة': [
        { name:'الحسكة واتساب', addr:'', phone:'0956666108' },
        { name:'الحسكة أرضي',   addr:'', phone:'370684' },
        { name:'الحسكة أرضي (٢)', addr:'', phone:'370683' }
      ],
      'المالكية': [
        { name:'المالكية واتساب', addr:'', phone:'0932502024' },
        { name:'المالكية مدينة',  addr:'', phone:'759684' },
        { name:'المالكية مدينة (٢)', addr:'', phone:'759683' }
      ],
      'القامشلي': [
        { name:'الكراج واتساب', addr:'', phone:'0956666105' },
        { name:'شحن الوحدة',    addr:'', phone:'0956666123' },
        { name:'قطع الوحدة',    addr:'', phone:'0956666133' },
        { name:'القامشلي أرضي', addr:'', phone:'462221' },
        { name:'القامشلي أرضي (٢)', addr:'', phone:'462220' }
      ],
      'درباسية':      [ { name:'درباسية',      addr:'', phone:'0994055920' } ],
      'تل براك':      [ { name:'تل براك',      addr:'', phone:'0960969882' },
                        { name:'تل براك (٢)',  addr:'', phone:'0939132776' } ],
      'القحطانية':    [ { name:'قطانية',       addr:'', phone:'0939023738' } ],
      'السحمرا':      [ { name:'السحمرا',      addr:'', phone:'0994948806' } ],
      'معبدة':        [ { name:'معبدة',        addr:'', phone:'0994437936' } ],
      'سلمية':        [ { name:'زهيرية سلمية', addr:'', phone:'0984546070' } ],
      'تل تمر':       [ { name:'تل تمر',       addr:'', phone:'0938991121' } ],
      'عامودا':       [ { name:'عامودا',       addr:'', phone:'0988165598' },
                        { name:'عامودا (٢)',   addr:'', phone:'0988105951' } ],
      'الجوادية':     [ { name:'جوادية',       addr:'', phone:'0933980950' } ],
      'رميلان':       [ { name:'رميلان',       addr:'', phone:'0933710194' } ],
      'تل كوجر':      [ { name:'تل كوجر',      addr:'', phone:'0997683817' } ]
    }
  };



  var NORM = new Map();
  function norm(s) {
    s = String(s || ''); if (s.length > 60) return norm0(s);
    var v = NORM.get(s); if (v === undefined) { if (NORM.size > 4000) NORM.clear(); v = norm0(s); NORM.set(s, v); }
    return v;
  }
  function norm0(s) {
    return String(s || '')
      .replace(/[\u064B-\u0652\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ').trim().toLowerCase();
  }




  var EAST = ['دير الزور', 'الحسكة', 'القامشلي', 'الرقة'];
  function coRank(co, city) {
    if (co === PRIMARY) return 0;
    var east = EAST.some(function (e) { return norm(e) === norm(city); });
    return (east && co === 'سات') ? 0.5 : orderOf(co);
  }


  function autoRank(co, city) { return co === PRIMARY ? 0 : (coRank(co, city) === 0.5 ? 1 : 2); }
  function all(company) {
    var out = [];
    Object.keys(OFFICES).forEach(function (co) {
      if (company && norm(co) !== norm(company)) return;
      Object.keys(OFFICES[co]).forEach(function (city) {
        OFFICES[co][city].forEach(function (o) {
          out.push({ company: co, city: city, name: o.name, addr: o.addr, phone: o.phone, areas: o.areas,
                     label: city + ' — ' + o.name, full: city + ' — ' + o.name + (o.addr ? ' · ' + o.addr : '') });
        });
      });
    });
    out = out.map(function (o, i) { return [o, i]; }).sort(function (a, b) { return (coRank(a[0].company, a[0].city) - coRank(b[0].company, b[0].city)) || (a[1] - b[1]); }).map(function (x) { return x[0]; });
    return out;
  }



  function loose(s) { return norm(s).replace(/[يوا]/g, ''); }


  function bare(s) { return norm(s).replace(/^ال/, ''); }
  function sameName(a, b) { return norm(a) === norm(b) || bare(a) === bare(b); }










  function mapNorm(s) {
    var src = String(s || ''), out = '', idx = [], lastSpace = true, i, c;
    for (i = 0; i < src.length; i++) {
      c = src[i];
      if (/[ً-ْـ]/.test(c)) continue;
      if (/\s/.test(c)) { if (lastSpace) continue; lastSpace = true; out += ' '; idx.push(i); continue; }
      lastSpace = false;
      if (/[أإآٱ]/.test(c)) c = 'ا'; else if (c === 'ى') c = 'ي'; else if (c === 'ة') c = 'ه';
      out += c.toLowerCase(); idx.push(i);
    }
    while (out.length && out[out.length - 1] === ' ') { out = out.slice(0, -1); idx.pop(); }
    return { text: out, src: idx };
  }


  function removeNorm(text, needle) {
    var cur = String(text || ''), nd = norm(needle), g, m, k, from, to;
    if (!nd) return cur;
    for (g = 0; g < 8; g++) {
      m = mapNorm(cur);
      k = m.text.indexOf(nd);
      if (k < 0) break;
      from = m.src[k];
      to   = m.src[k + nd.length - 1] + 1;
      cur  = cur.slice(0, from) + ' ' + cur.slice(to);
    }
    return cur;
  }


  function meat(s) { return (String(s || '').match(/[\p{L}\p{N}]/gu) || []).length; }
  function hit(hay, needle) {
    var h = norm(hay), n = norm(needle);
    if (h.indexOf(n) !== -1) return true;
    var hl = loose(hay), nl = loose(needle);
    return nl.length >= 2 && hl.indexOf(nl) !== -1;
  }


  function search(q, company, limit) {
    var n = norm(q);
    var list = all(company);
    if (!n) return list.slice(0, limit || 12);
    var city = list.filter(function (o) { return hit(o.city, q); });
    var name = list.filter(function (o) { return city.indexOf(o) === -1 && hit(o.name, q); });
    var addr = list.filter(function (o) { return city.indexOf(o) === -1 && name.indexOf(o) === -1 && hit(o.addr, q); });
    var out = city.concat(name, addr);

    if (!company) {
      out.sort(function (a, b) {
        var pa = a.company === PRIMARY ? 0 : 1, pb = b.company === PRIMARY ? 0 : 1;
        return pa - pb;
      });
    }
    return out.slice(0, limit || 12);
  }



  function mainOffice(city, company) {
    var co = company || PRIMARY;
    var byCity = OFFICES[co];
    if (!byCity) return null;

    var key = null, i, ks = Object.keys(byCity);
    for (i = 0; i < ks.length; i++) { if (norm(ks[i]) === norm(city)) { key = ks[i]; break; } }
    if (!key) return null;
    var list = byCity[key];
    if (!list || !list.length) return null;
    var want = (MAIN_OFFICE[co] || {})[key];
    var pick = null;
    if (want) {
      for (i = 0; i < list.length; i++) { if (norm(list[i].name) === norm(want)) { pick = list[i]; break; } }
    }
    if (!pick) pick = list[0];
    return { company: co, city: key, name: pick.name, addr: pick.addr, phone: pick.phone,
             label: key + ' — ' + pick.name,
             full: key + ' — ' + pick.name + (pick.addr ? ' · ' + pick.addr : '') };
  }


  function isCity(name, company) {
    var co = company || PRIMARY, n = norm(name);
    var all = company ? [co] : Object.keys(OFFICES);
    for (var a = 0; a < all.length; a++) {
      var byCity = OFFICES[all[a]] || {};
      var ks = Object.keys(byCity);
      for (var i = 0; i < ks.length; i++) if (norm(ks[i]) === n) return true;
    }
    return false;
  }











  OFFICES['سات'] = {"إدلب":[{"name":"ادلب","addr":"","phone":"","areas":["ابلين","احسم","ارنبه","اريحا","البارة","الرامي","الفوعة","المسطومة","اورم الجوز","بلشون","بليون","بنش","بينين","تفتناز","جبل الزاوية","جوزف","دير سنبل","رام بليون","رام حمدان","زردنا","سرمين","سفوهن","شنان","طعوم","فركيا","قميناس","كفر جالس","كفر عويد","كفر نجد","كفريا","كنصفرة","محمبل","مدينة ادلب","مرعيان","مصيبين","معرة مصرين","معرشورين","نيرب ادلب"]},{"name":"سرمدا","addr":"","phone":"","areas":["ارمناز","اطمة","التح","التمانعة","الدانا","السعيدية","الهبيط","بابسقا","بابكة","باتبو","باريشا","بسينيا","ترمانين","تل الشيخ منصور","تل الكرامة","جسر الشغور","حارم","حتان","حربنوش","حزاريين","حزانو","حزرة","حير جاموس","حيش","خان شيخون","دركوش","دلبيا","دير حسان","سرمدا الجديدة","سلقين","عاتكة","عزمارين","عقربات","فطيرة","فيلون","قاح","قورقانيا","كفتين","كفر تخاريم","كفر شلايا","كفر عروق","كفر عميم","كفر لوسين","كفر هند","كفردريان","كفريحمول","كللي","مدينة سرمدا","معراتة","معرة الاخوان","نحليا"]},{"name":"سراقب","addr":"","phone":"","areas":["افس","الريان","ترنبة","تل مرديخ","جوباس","داديخ","سراقب","صالحية سراقب","كفر بطيخ","معر دبسة"]},{"name":"معرة النعمان","addr":"","phone":"","areas":["تل منس","جرجناز","حاس","خان السبل","كفر روما","كفرنبل","معر شمشة","معرة النعمان"]}],"الحسكة":[{"name":"دير الزور","addr":"","phone":"","areas":["الحسكة"]},{"name":"الرقة","addr":"","phone":"","areas":["راس العين"]}],"الرقة":[{"name":"الرقة","addr":"","phone":"","areas":["الطبقة","المنصورة","تل ابيض","سلوك","مدينة الرقة"]}],"القنيطرة":[{"name":"درعا","addr":"","phone":"","areas":["خان ارنبة","سويسة","عين التينة","مسحرة","نبه الصخر"]}],"اللاذقية":[{"name":"اللاذقية","addr":"","phone":"","areas":["اللاذقية"]}],"حلب":[{"name":"حلب","addr":"","phone":"","areas":["ادونيس","الابراج","الاسماعلية","الاشرفية","الاعظمية","الانصاري","الجابرية","الجزماتي","الجميلية","الحمدانية","الحيدرية","الخالدية","الزبدية","الزربة","الزهراء","السبيل","السحارة","السريان","السكري","السليمانية","الشعار","الشهباء","الشيخ سعد","الشيخ علي","الشيخ فارس","الشيخ مقصود","الصاخور","الصالحين","العزيزية","الغزالي","الفردوس","الفرقان","الكلاسة","المارتيني","المحافظة","المشارقة","المشهد","المنصورة","الموكامبو","الميدان","النيرب","الهلك","الوفاء","اورم الصغرى","اورم الكبرى","باب النيرب","بابيص","بستان القصر","بشنطرة","بعيدين","بيانون","تل حاصل","تل عرن","جبرين","جنديرس","حريتان","حلب الجديدة","حيان","خان العسل","دويرينة","سفيرة","سليمان الحلبي","سيف الدولة","صلاح الدين","طريق الباب","عنجارة","عندان","قبتان الجبل","كرم القاطرجي","كرم الميسر","كفر حلب","كفر حمرا","كفر داعل","كفرناها","محطة بغداد","مدينة حلب","مساكن هنانو","معارة الارتيق","معارة النعسان","نبل والزهراء","هنانو"]},{"name":"سرمدا","addr":"","phone":"","areas":["ابزمو","ابين سمعان","الاتارب","الجينة","تقاد","دارة عزة","كفر تعال","كفر عمي","كفركرمين","كفرناصح","معارة الاتارب"]},{"name":"عزاز","addr":"","phone":"","areas":["احتيملات","اخترين","ارشاف","الزيادية","المسعودية","تركمان بارح","تل رفعت","تلالين","جارز","حردتنين","حوار النهر","حور","دابق","دير جمال","رتيان","سجو","شيخ عيسى","صوران عزاز","عين دقنة","كفر كلبين","كفرة","كل جبرين","مارع","ماير","مدينة اعزاز","منغ","يحمول"]},{"name":"الباب","addr":"","phone":"","areas":["الراعي","الغندورة","بزاعة","تادف","جرابلس","سوسيان","قباسين","مدينة الباب","مشروع النهضة"]},{"name":"مستودع الباب","addr":"","phone":"","areas":["جامع عمر"]},{"name":"عفرين","addr":"","phone":"","areas":["عفرين"]},{"name":"منبج","addr":"","phone":"","areas":["عين العرب","منبج"]}],"حماة":[{"name":"حماة","addr":"","phone":"","areas":["اللطامنة","حلفايا","حماة","خطاب","شيزر","صوران حماة","طيبة الامام","قمحانة","كرناز","كفر زيتا","محردة","مورك"]},{"name":"سرمدا","addr":"","phone":"","areas":["السلمية"]}],"حمص":[{"name":"حمص","addr":"","phone":"","areas":["حمص"]}],"درعا":[{"name":"درعا","addr":"","phone":"","areas":["أم المياذن","أم ولد","إزرع","إنخل","الجيزة","الحارة","الحراك","الحريك","السهوة","الشجرة","الشيخ سعد","الشيخ مسكين","الصنمين","الصورة","الطيبة","الطيحة","العجمي","الغارية الشرقية","الغارية الغربية","الفقيع","الكرك الشرقي","المال","المتاعية","المزيريب","المسمية","المسمية الصغيرة","المسمية الكبيرة","المسيفرة","المليحة الشرقية","المليحة الغربية","النعيمة","اليادودة","بصر الحرير","بصرى الشام","بصير","تسيل","تل شهاب","جاسم","جباب","جدية","جلين","حيط","خربة غزالة","داعل","دلي","دير البخت","دير السلط","دير العدس","زمرين","زيزون","سحم الجولان","سملين","صماد","صيدا","طفس","عدوان","عقربا","عين ذكر","غباغب","غصم","قرفا","كحيل","كريم الجنوبي","كريم الشمالي","كفر شمس","كفر ناسج","محجة","مدينة درعا","معربة","منكت الحطب","موثبين","ناحتة","نافعة","نامر","نصيب","نمر","نوى"]}],"دمشق":[{"name":"دمشق","addr":"","phone":"","areas":["أبو رمانة","اشرفية صحنايا","البحصة","التجارة","التضامن","التل","الحريقة","الحميدية","الروضة","الزاهرة","السيدة زينب","الشاغور","الشعلان","الصالحية","العباسيين","العدوي","الفحامة","القابون","القدم","القصاع","القنوات","المالكي","المرجة","المزة","المزرعة","المليحة","المناخلية","المهاجرين","الميدان","الميسات","النشابية","الهامة","باب توما","باب شرقي","ببيلا","برزة","بيت سحم","جديدة عرطوز","جرمانا","جسرين","جوبر","حرستا","حمورية","داريا","دف الشوك","دمر","دوما","ركن الدين","زملكا","سقبا","شارع بغداد","ضاحية الشام","عربين","عرطوز","عين ترما","قدسيا","كفر سوسة","كفربطنا","مخيم اليرموك","مشروع دمر","معضمية الشام","منين","نهر عيشة","يلدا"]}],"دير الزور":[{"name":"دير الزور","addr":"","phone":"","areas":["البوكمال","الميادين","ديرالزور"]}],"طرطوس":[{"name":"طرطوس","addr":"","phone":"","areas":["مدينة طرطوس"]}]};

  var COMPANY_ALIASES = {
    'المفتي' : ['المفتي', 'مفتي', 'المفتى'],
    'القدموس': ['القدموس', 'قدموس', 'كدموس'],
    'مسارات' : ['مسارات', 'مسارات اكسبرس', 'مسارات إكسبرس'],
    'بابل'   : ['بابل', 'بابل اكسبرس', 'بابل إكسبرس'],
    'هافال'  : ['هافال', 'هفال'],
    'سات'    : ['سات', 'سات كارغو', 'سات كارجو', 'SAT Cargo', 'SAT للشحن']
  };




  function stripCompany(text, company) {
    var out = String(text || '');
    (COMPANY_ALIASES[company] || []).forEach(function (a) {
      var esc = a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      out = out.replace(new RegExp('(^|\\s)(مع\\s+|عبر\\s+|شركة\\s+|شركه\\s+)?ال?' + esc + '(\\s|$)', 'g'), ' ');
    });
    return out.replace(/\s+/g, ' ').trim();
  }


  function companyInText(text) {
    var hay = ' ' + norm(text) + ' ';
    var words = ' ' + hay.replace(/[^0-9a-z\u0621-\u064a]+/g, ' ') + ' ';
    var best = '', bestLen = 0;
    Object.keys(COMPANY_ALIASES).forEach(function (co) {
      COMPANY_ALIASES[co].forEach(function (a) {
        var n = norm(a);

        if (n.length < 4) { if (n.length > bestLen && (words.indexOf(' ' + n + ' ') !== -1 || words.indexOf(' ال' + n + ' ') !== -1)) { best = co; bestLen = n.length; } return; }
        if (n.length >= 4 && hay.indexOf(n) !== -1 && n.length > bestLen) { best = co; bestLen = n.length; }
      });
    });
    return best;
  }



  function resolve(regionName, formCompany, rawText) {
    if (!regionName) return null;
    var inText = rawText ? companyInText(rawText) : '';
    var co = formCompany || inText || '';


    if (co && OFFICES[co]) {
      var r = pickWithin(regionName, co);
      if (r) { r.source = formCompany ? 'form' : 'text'; return r; }

      return null;
    }


    var m = pickWithin(regionName, PRIMARY);
    if (m) { m.source = 'primary'; return m; }


    var others = Object.keys(OFFICES).filter(function (c) { return c !== PRIMARY; }).sort(function (a, b) { return autoRank(a, regionName) - autoRank(b, regionName); });
    for (var i = 0; i < others.length; i++) {
      var o = pickWithin(regionName, others[i]);
      if (o) { o.source = 'other'; return o; }
    }
    return null;
  }


  function pickWithin(regionName, company) {
    if (!OFFICES[company]) return null;
    var m = mainOffice(regionName, company);
    if (m) return m;
    var list = all(company);
    for (var i = 0; i < list.length; i++) {
      if (sameName(list[i].name, regionName)) return list[i];
    }

    for (var j = 0; j < list.length; j++) {
      var ar = list[j].areas || [];
      for (var k = 0; k < ar.length; k++) if (sameName(ar[k], regionName)) return list[j];
    }
    return null;
  }




  function coverage(company, region) {
    var co = canonCompany(company); if (!co || !OFFICES[co] || !region) return null;
    var cos = Object.keys(OFFICES), hits = {};
    cos.forEach(function (c) { var h = pickWithin(region, c); if (h) hits[c] = h; });
    var cityNs = {}; Object.keys(hits).forEach(function (c) { cityNs[norm(hits[c].city)] = 1; });
    if (!Object.keys(cityNs).length) return null;
    var has = function (c) { return !!hits[c] || Object.keys(OFFICES[c] || {}).some(function (k) { return cityNs[norm(k)]; }); };
    var covered = has(co);
    var others = covered ? [] : cos.filter(function (c) { return c !== co && has(c); }).sort(function (a, b) { return coRank(a, region) - coRank(b, region); });
    var anyHit = hits[Object.keys(hits)[0]];
    return { company: co, region: region, city: anyHit ? anyHit.city : region, covered: covered, others: others };
  }

  function cities(company) {
    var co = company && OFFICES[company] ? company : Object.keys(OFFICES)[0];
    return Object.keys(OFFICES[co] || {});
  }
  function companies() { return sortCompanies(Object.keys(OFFICES)); }


















  function canonCompany(c) {
    var raw = String(c == null ? '' : c).trim();
    if (!raw) return '';

    var cleaned = raw.replace(/^(شركة|شركه|مكتب|مؤسسة|مؤسسه)\s+/, '')
                     .replace(/\s+(للشحن|للنقل|للشحن والنقل|اكسبرس|إكسبرس|express)$/i, '')
                     .trim();
    var keys = Object.keys(OFFICES).concat(Object.keys(TRACK_URLS)).concat(Object.keys(NO_TRACKING));
    var seen = {};
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (seen[k]) continue; seen[k] = 1;
      if (sameName(cleaned, k) || sameName(raw, k)) return k;
    }

    var nc = norm(cleaned);
    for (var j = 0; j < keys.length; j++) {
      var kk = keys[j], nk = norm(kk), bk = bare(kk);
      if (!nk) continue;
      if (nc.indexOf(nk) !== -1 || nc.indexOf(bk) !== -1) return kk;
    }

    var al = Object.keys(COMPANY_ALIASES);
    for (var a2 = 0; a2 < al.length; a2++) {
      var list = COMPANY_ALIASES[al[a2]].concat(al[a2] === 'سات' ? ['SAT', 'SAT Express'] : []);
      for (var b2 = 0; b2 < list.length; b2++) if (sameName(cleaned, list[b2]) || sameName(raw, list[b2])) return al[a2];
    }
    return raw;
  }

  global.GMTOffices = { data: OFFICES, companyInText: companyInText, stripCompany: stripCompany, resolve: resolve, pickWithin: pickWithin, sameName: sameName, bare: bare, mapNorm: mapNorm, removeNorm: removeNorm, meat: meat, mainOffices: MAIN_OFFICE, mainOffice: mainOffice, isCity: isCity, trackUrls: TRACK_URLS, canonCompany: canonCompany, sortCompanies: sortCompanies, speedOf: speedOf,
    trackUrlOf: function (c, n) { try { var cp = window.GMTCarrierProfile && window.GMTCarrierProfile.trackOf && window.GMTCarrierProfile.trackOf(c, n); if (cp) return cp; } catch (_) {}   var k = canonCompany(c), t = TRACK_BY_NUM[k], num = String(n == null ? '' : n).trim(); return (t && num) ? t.replace('{n}', encodeURIComponent(num)) : (TRACK_URLS[k] || null); },
    trackOpensNumber: function (c) { return !!TRACK_BY_NUM[canonCompany(c)]; },
    noTracking: NO_TRACKING,
    noTrackingWhy: function (c) { try { if (window.GMTCarrierProfile && window.GMTCarrierProfile.trackOf && window.GMTCarrierProfile.trackOf(c, '')) return null; } catch (_) {} return NO_TRACKING[canonCompany(c)] || null; }, all: all, search: search, cities: cities, coverage: coverage, companies: companies, norm: norm };
})(window);
