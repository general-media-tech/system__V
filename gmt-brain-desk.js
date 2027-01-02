/* gmt-brain-desk.js — «مكتب المدير» بالعقل (BRAIN-F58 · المالك سجلّ 3287 «العقل لازم يتحكّم بكلّ النظام» · قاعدة 6ت)
   عيلات أسئلة كانت بتضيع وبتاخد جواب غلط:
     orders  «شو مجموع الأوردرات»            ⇐ الرقم (نفس حساب كشف الشركات: المبلغ المطلوب تحصيله، وإلا السعر)
     carrier «شقد النا مع شركات الشحن»       ⇐ GMTCarrierStmt.build نفسه (بانتظار التحصيل · بالطريق)
     errors  «شو الأخطاء يلي عم تصير»        ⇐ GMTSysErr (كلّ الأجهزة) بشرح بسيط: شو صار · شو الأثر · شو بتعمل
     net     «عطيني شبكة علاقات 24-105 RF»   ⇐ المنتج وشو بيركب عليه وزرّ بيفتح الشبكة
     fit     «في هود لل24*105 قطر 67»        ⇐ القطعة اللي بتناسب العدسة والقطر من حقل التوافق
   والمتابعة بتنفهم: «بقصد…» · «والمفتي؟» · «كم منهم بالطريق» · «اشرح التاني».
   intent() صافية وبتنفحص لحالها (t_brain_desk) — كلمة ما منعرفها ⇒ null والطريق القديم بيكمّل. قراءة بس. */
(function (g) {
  'use strict';
  if (g.GMTBrainDesk) return;
  function norm(s) {
    return String(s == null ? '' : s).replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); }).replace(/[\u064B-\u065F\u0670\u0640\u2066-\u2069\u200e\u200f]/g, '').toLowerCase()
      .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[؟?!.،,:؛«»"()]+(?!\d)/g, ' ')
      .replace(/(\d)\s*(?:[*×xX_\-–—\/\\]|الي|ل)\s*(?=\d)/g, '$1-').replace(/(^|\D)(\d{2,3})\s+(\d{2,3})(?=\D|$)/g, function (m, a, x, y) { return +x >= 8 && +y > +x && +y <= 800 ? a + x + '-' + y : m; })
      .replace(/(\d)(?=[\u0600-\u06FF])/g, '$1 ').replace(/([\u0600-\u06FF])(?=\d)/g, '$1 ').replace(/\s+/g, ' ').trim();
  }
  /* «بقصد / يعني / لا / طيب …» بأوّل الجملة = توضيح لنفس السؤال */
  var LEAD = /^(?:(?:يا عقل|يا|عقل|طيب|طب|هلق|هلا|لو سمحت|بليز|رجاء|كمان|لا|لالا|مو هيك|بقصد|بقصدي|قصدي|اقصد|يعني|خبرني|قلي|قللي|قول لي|احكيلي|ورجيني|فرجيني|اعطيني|عطيني|هات|هاتلي|بدي اعرف|بدي|بدنا|ممكن|فيك|بتقدر|مشان|انا|رساله زبون|زبون بيسال|زبون عم يسال|زبون سالني)\s+)+/;
  function clean(s) { return norm(s).replace(LEAD, '').trim(); }
  function w1(src) { return new RegExp('^[وف]?(?:' + src + ')$'); }
  function rest(t, list) { return t.split(' ').filter(function (w) { return w && !list.some(function (r) { return r.test(w); }); }); }
  var TIME = w1('(?:هال|ال|ب|بال|بهال|لل)?(?:يوم|شهر|اسبوع|سنه|جمعه)|اليوم|مبارح|امبارح|البارحه|امس|الماضي|الماضيه|الفايت|الفايته|فات|راح|هلق|هلا|حاليا|لهلق|لحد|هلقيت|الان|لسا|لسه|اخر');
  var ASK = w1('شو|ايش|كم|قديش|قدي|اديش|شقد|شكد|اشقد|بكم|هل|في|هي|هو|هن|هنن|هاي|هاد|هدول|كل|كله|كلها|كلهم|كلن|كلياتن|عنا|عندنا|النا|الي|لنا|الهم|من|مع|عند|علي|عن|ب|ال|و|يلي|اللي|الي|ما|كان|كانت|كانو|صار|صاروا|صارت|صاير|صايره|عم|يا|انا|نحن|طلع|طلعو|يطلع|بيطلع|مجموعهم|مجموعن|كامل|كامله|كاملا|تقريبا|بالضبط|بالزبط|النظام|بالنظام|بهالنظام|فيني|اعرف|هيك|يعني|بس|سوا|او|اذا');
  var SUM = w1('(?:ال|ب|بال|م)?(?:مجموع|اجمالي|مجمل|قيمه|قيمتهم|قيمتهن|قيمتن|مبلغ|مبالغ|توتال|مصاري|مصاريهم|فلوس|حجم|حساب|رقم|سعر|ثمن)|total|بكم|بقديش|دولار');
  var COUNT = w1('كم|عدد|عددهم|قديش|شقد|قدي|اديش|اشقد|شكد');
  var ORD = w1('(?:ال|ب|بال|لل|هال)?(?:اوردرات|اوردراتي|اوردراتنا|اوردرز|اوردر|طلبيات|طلبياتنا|طلبيه|طلبات|طلباتنا|orders?)');
  var ST = [['way', /(?:^| )(?:بال|عال|ع ال|علي ال|في ال)?طريق(?: |$)|(?:^| )(?:ال)?(?:مشحون|مشحونه|مشحونين|انشحنت|انشحنو|المشحونه)(?: |$)/, 'اللي بالطريق'], ['wait', /تحصيل|ما تحصل|ما قبضنا|غير محصل|مو محصل|ناطرين مصاري/, 'وصلت وناطرة التحصيل'],
    ['new', /(?:^| )(?:ال)?(?:معلق|معلقه|معلقين|جديد|جديده|ناطر|ناطره|تجهيز|مجهز|مجهزه)(?: |$)|ما انشحن/, 'قبل الشحن'], ['done', /(?:^| )(?:ال)?(?:مخلص|مخلصه|خلصت|خلصانه|مكتمل|مكتمله|منتهيه|محصله|محصل|مقبوضه|مسلمه|تسلمت|انقبضت|تحصلت)(?: |$)/, 'المخلّصة'], ['back', /(?:^| )(?:ال)?(?:مرتجع|مرتجعه|مرتجعات|رجعت|راجعه)(?: |$)/, 'المرتجعة']];
  var STW = w1('(?:بال|عال|ال|ع|في|قيد)?(?:طريق|تحصيل|تجهيز|معلق|معلقه|معلقين|جديد|جديده|ناطر|ناطره|ناطرين|مشحون|مشحونه|مشحونين|مرتجع|مرتجعه|مرتجعات|مخلص|مخلصه|مكتمل|مكتمله|منتهيه|محصل|محصله|مقبوضه|مسلمه|مجهز|مجهزه)|قيد|بانتظار|انشحن|انشحنت|انشحنو|تحصل|تحصلت|قبضنا|غير|مو|رجعت|راجعه|خلصت|خلصانه|تسلمت|انقبضت|وصل|وصلت|وصلو');
  function stOf(t) { for (var i = 0; i < ST.length; i++) if (ST[i][1].test(t)) return ST[i][0]; return ''; }
  /* شركات الشحن: الاسم بالأوردر ⇐ كتابات الناس */
  var CO = [['المفتي', 'مفتي|المفتي'], ['القدموس', 'قدموس|القدموس|قدمس'], ['الرافدين', 'رافدين|الرافدين'], ['هافال', 'هافال|الهافال|هفال'], ['سات', 'سات'], ['مسارات', 'مسارات'], ['الأهلية', 'الاهليه|اهليه'], ['بابل', 'بابل'], ['شوفير', 'شوفير']];
  function coOf(t) { for (var i = 0; i < CO.length; i++) if (new RegExp('(?:^| )(?:[وبلع]|مع|عند|لل|عال)?(?:' + CO[i][1] + ')(?= |$)').test(t)) return CO[i][0]; return ''; }
  var COW = w1('[وبلع]?(?:' + CO.map(function (x) { return x[1]; }).join('|') + ')');
  var SHIPCO = /(?:^| )(?:مع |عند |من )?[بلو]?(?:ال)?(?:شركات|شركه|مكاتب|مكتب) (?:ال)?(?:شحن|توصيل|نقل)(?: |$)/;
  var OWE = w1('(?:ال)?(?:النا|لنا|الي|الهم|عندهم|عندهن|عندن|عنده|عندو|معهم|معه|معو|ناطرين|ناطر|تحصيل|نحصل|محصل|حساب|حسابات|حسابنا|كشف|كشوف|رصيد|ارصده|باقي|ضايل|ضل|مصاري|مصارينا|فلوس|فلوسنا|بذمه|بذمتهم|بذمتو|ذمه|قبضنا|قبض|نقبض|مستحق|مستحقات|مستحقاتنا|دين|ديون|مدينين|بدنا|يدفعوا|يدفعو|يسلمونا|واقف|معلق|معلقه|عليهم|عليهن|عليه)');
  var SHW = w1('[بلو]?(?:ال)?(?:شركات|شركه|مكاتب|مكتب|شحن|توصيل|نقل)');
  var ERRW = /(?:^| )(?:ال|لل|بال|هال|ب)?(?:اخطاء|اخطائنا|خطا|مشاكل|مشكله|اعطال|عطل|اغلاط|غلط|غلطات|ايرور|ايرورات|errors?|bugs?)(?: |$)/;
  var ERRV = w1('(?:ال|لل|بال|هال|ب)?(?:اخطاء|اخطائنا|خطا|مشاكل|مشكله|اعطال|عطل|اغلاط|غلط|غلطات|سجل|ايرور|ايرورات|حرج|حرجه|خطير|خطيره|مهمه|مفتوح|مفتوحه|مرصوده|جديد|جديده|حاليه|اخيره|موجوده|تقنيه|برمجيه|صفحات|اجهزه)|errors?|bugs?|تصير|بتصير|بيصير|يصير|عم|صارو|تطلع|بتطلع|طالعه|يطلع|ظهرت|ظاهره|فسرلي|فسر|اشرح|اشرحلي|شرح|اشرحيلي|سببهم|سببها|ليش|وليش|تحصل|بتحصل|حصلت|تظهر|بتظهر|قائمه|ملخص|تقرير|وضع|معنا|ناس|الموظفين|مشان|شوف|شوفلي|شفلي|لي|راح|بعدها|منصلحه|انصلحت|مصلحه');
  var PAGES = [['نقطة البيع', 'نقطه البيع|نقاط البيع|البوس|بوس|pos'], ['المتجر', 'المتجر|متجر|الستور'], ['الجرد', 'الجرد|جرد|المخزون'], ['الرئيسية', 'الرييسيه|الرئيسيه'], ['المشتريات', 'المشتريات|مشتريات'], ['الأوردرات', 'الاوردرات|اوردرات|الطلبيات'], ['جهاز المستودع', 'جهاز المستودع|المستودع'], ['الملصقات', 'الملصقات|ملصقات|الطباعه'], ['إعدادات', 'الاعدادات']];
  function pageOf(t) { for (var i = 0; i < PAGES.length; i++) if (new RegExp('(?:^| )(?:ب|ل|في )?(?:' + PAGES[i][1] + ')(?= |$)').test(t)) return PAGES[i][0]; return ''; }
  var PAGEW = w1('[بل]?(?:' + PAGES.map(function (p) { return p[1]; }).join('|').split('|').join('|').replace(/ /g, '|') + ')');
  /* قطعة بتنحطّ على العدسة */
  var PART = [['hood', /(?:^| )(?:ال|ل)?(?:هود|هودات|hoods?|واقي شمس|شمسيه)(?: |$)/, 'هود', /هود|hood/i], ['cap', /(?:^| )(?:ال|ل)?(?:غطا|غطاء|غطايه|اغطيه|كاب|caps?)(?: |$)/, 'غطاء', /غطا|cap/i], ['filter', /(?:^| )(?:ال|ل)?(?:فلتر|فلاتر|filters?|uv|cpl|nd\d*)(?: |$)/, 'فلتر', /فلتر|filter/i]];
  var NETW = /(?:^| )(?:ال|ب|بال)?(?:شبكه|شبكات|خريطه|خارطه) (?:ال)?(?:علاقات|علاقه|ارتباطات|توافق|منتج)|(?:^| )(?:ال)?علاقات(?: |$)|(?:^| )شبكه(?: |$)/;
  var NETV = w1('(?:ال|ب|بال|ل|لل)?(?:شبكه|شبكات|خريطه|خارطه|علاقات|علاقه|ارتباطات|توافق|منتج|منتجات|قطعه)|افتح|افتحلي|شوف|شوفلي|طلع|طلعلي|طالعلي|رسم|ارسم|ارسملي|اعرض|اعرضلي|تبع|تبعه|تبعها|تبعت|تبعيت|خاصه|الخاصه|لهالمنتج|مشارك|شارك|لي');
  var LAST = null;   /* آخر جواب من هون — للمتابعة (١٠ دقايق) */

  function intent(text, now) {
    if (!text || String(text).length > 170 || /\n.*\n/.test(String(text))) return null;
    var t = clean(text), R; if (!t) return null;
    var L = LAST && (now || Date.now()) - LAST.at < 6e5 ? LAST : null;
    if (/^(?:كيف|شلون|وين|مين|ايمتي|امتي) /.test(t) && !(ERRW.test(t) && /^(?:وين) /.test(t))) return null;
    if (/(?:^| )(?:سجل(?! (?:ال)?(?:اخطاء|اعطال|مشاكل|غلط))|ضيف|اضف|احذف|الغي|عدل|اكتب|ابعت|ادفع|دفعت|قبضت|سحبت|استلمت|انسخ|اطبع)(?: |$)/.test(t)) return null;
    /* القطعة على العدسة: لازم رقم (مدى أو قطر) */
    for (var i = 0; i < PART.length; i++) if (PART[i][1].test(t)) {
      var rg = /(?:^|\D)(\d{1,3}-\d{2,3})(?!\d)/.exec(t), dm = /(?:قطر|قياس|مقاس|رينغ|رنغ|فاي)\D{0,12}(\d{2})(?!\d)/.exec(t) || /(?:^| )(\d{2}) ?(?:mm|مم|ملم|ميلي)(?: |$)/.exec(t) || (rg ? null : /(?:^| )(\d{2})(?: |$)/.exec(t));
      if (!rg && !dm) break; if (/(?:^| )\d{1,3}-\d{2,3} ?(?:mm|مم|ملم)/.test(t) && dm && rg && rg[1].split('-')[1] === dm[1] && !/قطر|قياس|مقاس/.test(t)) dm = null;
      return { kind: 'fit', part: PART[i][0], range: rg ? order(rg[1]) : '', diam: dm ? dm[1] : '', mount: /(?:^| )(?:rf|ار اف)(?: |$|-|\d)/.test(t) ? 'rf' : /(?:^| )(?:ef|اي اف)(?: |$|-|\d)/.test(t) ? 'ef' : '' };
    }
    if (NETW.test(t) && !/(?:^| )(?:واي|فاي|نت|انترنت|النت|wifi|موبايل|سيريتل|mtn)(?: |$)/.test(t)) { R = rest(t, [NETV, ASK]).join(' ').replace(/(?:^| )(?:لل|ل|ال)(?=\d)/g, ' ').trim(); return { kind: 'net', term: R }; }
    if (ERRW.test(t)) { R = rest(t, [ERRV, ASK, TIME, PAGEW, COUNT]); if (!R.length) return { kind: 'errors', page: pageOf(t) }; }
    var co = coOf(t), isCo = SHIPCO.test(t) || (co && t.split(' ').some(function (w) { return OWE.test(w) || COUNT.test(w) || SUM.test(w); }));
    if (isCo && !rest(t, [SHW, COW, OWE, ASK, SUM, COUNT, TIME, STW, ORD]).length && (co || t.split(' ').some(function (w) { return OWE.test(w) || SUM.test(w) || COUNT.test(w); }))) return { kind: 'carrier', co: co };
    var hasO = t.split(' ').some(function (w) { return ORD.test(w); });
    if (hasO && !rest(t, [ORD, SUM, COUNT, ASK, TIME, STW]).length) {
      var sum = t.split(' ').some(function (w) { return SUM.test(w); }), st = stOf(t), tm = t.split(' ').some(function (w) { return TIME.test(w) && !/^(?:هلق|هلا|حاليا|لهلق|لحد|هلقيت|الان|لسا|لسه)$/.test(w); });
      if (sum || (t.split(' ').some(function (w) { return COUNT.test(w); }) && !st && !tm)) return { kind: 'orders', st: st, per: t };
    }
    /* ── متابعة ── */
    if (!L || t.split(' ').length > 6) return null;
    if (L.kind === 'carrier') { var c2 = co; if (c2 && !rest(t, [COW, ASK, OWE, COUNT, SUM, SHW]).length) return { kind: 'carrier', co: c2, follow: 1 }; if (stOf(t) && !rest(t, [STW, ASK, COUNT, SUM, OWE, w1('منهم|منهن|منن|فيهم')]).length) return { kind: 'carrier', co: L.co || '', only: stOf(t), follow: 1 }; }
    if (L.kind === 'orders' && !rest(t, [STW, TIME, ASK, COUNT, SUM, ORD, w1('منهم|منهن|منن|فيهم')]).length && (stOf(t) || t.split(' ').some(function (w) { return TIME.test(w); }))) return { kind: 'orders', st: stOf(t), per: t, follow: 1 };
    if (L.kind === 'errors') { var n = nth(t); if (n) return { kind: 'errors', page: L.page || '', n: n, follow: 1 }; var pg = pageOf(t); if (pg && !rest(t, [PAGEW, ASK, ERRV]).length) return { kind: 'errors', page: pg, follow: 1 }; }
    return null;
  }
  function order(r) { var a = r.split('-'); return +a[0] > +a[1] ? a[1] + '-' + a[0] : r; }
  var NTH = [/اول|واحد/, /تاني|ثاني/, /تالت|ثالث/, /رابع/, /خامس/, /سادس/, /سابع/, /تامن|ثامن/];
  function nth(t) { if (rest(t, [ERRV, ASK, w1('(?:ال)?(?:اول|اولي|تاني|تانيه|ثاني|ثانيه|تالت|تالته|ثالث|ثالثه|رابع|رابعه|خامس|خامسه|سادس|سادسه|سابع|سابعه|تامن|ثامن)|رقم|\\d|حله|حلها|الحل|تفاصيل|اكتر|هاد|كيف|بينحل')]).length) return 0; var m = /(?:^| )(\d)(?: |$)/.exec(t); if (m) return +m[1]; for (var i = 0; i < NTH.length; i++) if (NTH[i].test(t)) return i + 1; return 0; }

  /* ── شرح الخطأ ببساطة: شو صار · الأثر · شو بتعمل ── */
  var EX = [
    [/phone.*(?:غير موجود|does not exist|column)|column .* does not exist|PGRST204|42703/i, 'الصفحة طلبت خانة مو موجودة بالقاعدة.', 'الحفظ أو القراءة اللي طلبتها ما كملت.', 'حدّث الصفحة. إذا رجع فهو بدّه إصلاح برمجي.', 1],
    [/مهلة|انقطع الطلب بعد|timeout|timed out/i, 'الخادم تأخّر بالردّ أكتر من الوقت المسموح.', 'العملية ما انعرف إذا كملت.', 'تأكّد إذا انحفظت قبل ما تعيدها، لحتى ما تنكتب مرّتين.', 0],
    [/storage.*Failed to fetch|object\/.*(?:jpg|png|webp)/i, 'صورة ما قدرت تنرفع أو تنزل لأنّ النت قطع.', 'المنتج محفوظ بس بلا الصورة الجديدة.', 'ارفع الصورة مرّة تانية لمّا يتحسّن النت.', 0],
    [/gmt_audit/i, 'سطر بسجلّ العمليات ما وصل لأنّ النت قطع.', 'الشغل نفسه ما تأثّر، بس السطر ناقص من السجلّ.', 'ما بدّها شي منك.', 0],
    [/Failed to fetch|NetworkError|Load failed|network/i, 'النت قطع لحظة على هالجهاز.', 'الطلب ما وصل للخادم.', 'جرّب مرّة تانية لمّا يرجع النت.', 0],
    [/\b(?:401|403)\b|permission|JWT|row-level/i, 'الخادم رفض الطلب لأنّ الحساب ما إله صلاحية، أو جلسته خلصت.', 'العملية ما صارت.', 'اطلع وارجع ادخل. إذا ضلّ الرفض فراجع صلاحيات المستخدم.', 0],
    [/\b(?:500|502|503|504|521|522)\b/, 'الخادم نفسه تعثّر لحظة.', 'العملية ما صارت.', 'جرّب بعد دقيقة.', 0],
    [/تجمّدت|تجميد|freeze/i, 'الشاشة علّقت كم ثانية من شغل تقيل.', 'المستخدم بيحسّها واقفة، بس ما بيضيع شي.', 'استنّى ثواني. التكرار بدّه تخفيف للصفحة.', 1],
    [/ازدواج|تكرّرت|تكرار/i, 'نفس العملية انبعتت مرّتين ورا بعض.', 'ممكن تنكتب مرّتين.', 'تأكّد إنّها مسجّلة مرّة وحدة.', 1],
    [/بطيء|استغرق|slow/i, 'طلب أخد وقت طويل.', 'انتظار أطول، بلا ضياع بيانات.', 'غالباً من ضعف النت.', 0],
    [/SyntaxError|Strict mode|Invalid flags|Unexpected (?:token|keyword)/i, 'الجهاز قديم وما فهم جزء من كود الصفحة.', 'أزرار بهالصفحة ممكن ما تشتغل على هالجهاز.', 'استعمل جهاز أحدث لبين ما ينصلح.', 1],
    [/iabjs|Java object is gone/i, 'خطأ من متصفّح فيسبوك أو إنستغرام نفسه.', 'ما بيأثّر على المتجر.', 'ما بدّها شي.', 0],
    [/TypeError|ReferenceError|undefined|null/i, 'كود الصفحة وقف بنقطة ما كانت محسوبة.', 'الزرّ اللي انكبس وقتها ممكن ما كمّل شغله.', 'حدّث الصفحة وجرّب. إذا رجع فهو بدّه إصلاح برمجي.', 1]];
  function explain(x) {
    var s = (x.msg || '') + ' ' + (x.type || '') + ' ' + (x.detail || ''); for (var i = 0; i < EX.length; i++) if (EX[i][0].test(s)) return { what: EX[i][1], effect: EX[i][2], act: EX[i][3], code: !!EX[i][4] };
    return { what: x.what || 'خطأ ما إله شرح محفوظ.', effect: 'الأثر مو معروف من السجلّ.', act: x.how || 'إذا تكرّر معك خبّر الإدارة شو كنت عم تعمل.', code: true };
  }

  var usd = function (v) { return '<b dir="ltr">$' + (Math.round((Number(v) || 0) * 100) / 100).toLocaleString('en-US') + '</b>'; };
  var foot = function (t) { return '<br><span style="font-size:11px;color:#526077">⚡ ' + t + '</span>'; };
  function askBtn(q, label) { return '<button type="button" data-ga-act="ask" data-q="' + q.replace(/"/g, '&quot;') + '" style="min-height:38px;margin:6px 0 0 6px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;border-radius:999px;padding:0 13px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer">' + label + '</button>'; }
  var ADMIN = '🔒 هاد السؤال للإدارة.';

  async function ordersA(w, io, h) {
    var me = null; if (!io.admin) { me = await io.branch(); if (!me) return ADMIN; }
    var L = await io.all('gmt_orders?select=id,name,status,branch,prepared_branch,created_at,shipped_at,price,collect_amount,shipping_company,return_info,notes,is_deleted&order=created_at.desc'); if (!L) return null;
    var S = await io.stmt(), P = io.period(' ' + w.per + ' '), today = /(?:^| )اليوم(?: |$)/.test(w.per);
    if (!P && today) P = { t: 'اليوم', a: new Date(new Date().setHours(0, 0, 0, 0)), b: null };
    L = L.filter(function (o) { var d = new Date(o.created_at); return !o.is_deleted && (!me || [me.key, me.name].indexOf(o.prepared_branch || o.branch) >= 0) && (!P || d >= P.a && (!P.b || d < P.b)); });
    var B = { new: [0, 0], way: [0, 0], wait: [0, 0], done: [0, 0], back: [0, 0] }, M = { transit: 'way', awaiting: 'wait', collected: 'done', returned: 'back', other: 'new' };
    L.forEach(function (o) { if (/^(?:cancelled|canceled|draft)$/.test(o.status || '')) return; var k = M[S.bucket(o)] || 'new'; B[k][0]++; B[k][1] += S.amountOf(o); });
    var NM = { new: 'قبل الشحن', way: 'بالطريق', wait: 'وصلت وناطرة التحصيل', done: 'مخلّصة ومقبوضة', back: 'مرتجعة' }, per = P ? ' ' + h(P.t) : '', mine = me ? ' بفرعك' : '';
    LAST = { kind: 'orders', at: Date.now() };
    if (w.st) return '📦 الأوردرات ' + NM[w.st] + per + mine + ': <b>' + B[w.st][0] + '</b> بقيمة ' + usd(B[w.st][1]) + '<br><a href="orders.html" style="font-weight:900">فتح الأوردرات</a>' + foot('من الأوردرات مباشرةً');
    var n = 0, s = 0; ['new', 'way', 'wait', 'done'].forEach(function (k) { n += B[k][0]; s += B[k][1]; });
    return '📦 مجموع الأوردرات' + per + mine + ': ' + usd(s) + ' بـ<b>' + n + '</b> أوردر' + (B.back[0] ? ' (المرتجع برّا المجموع)' : '') +
      ['done', 'wait', 'way', 'new', 'back'].filter(function (k) { return B[k][0]; }).map(function (k) { return '<br>• ' + NM[k] + ': <b>' + B[k][0] + '</b> · ' + usd(B[k][1]); }).join('') +
      '<br>' + (P ? '' : askBtn('مجموع الأوردرات هالشهر', 'هالشهر')) + (io.admin ? askBtn('شقد النا مع شركات الشحن', 'شو إلنا عند الشركات') : '') + foot('من الأوردرات مباشرةً — المبلغ المطلوب تحصيله لكلّ أوردر');
  }
  async function carrierA(w, io, h) {
    if (!io.admin) return ADMIN;
    var L = await io.all('gmt_orders?select=id,name,status,created_at,shipped_at,price,collect_amount,shipping_company,return_info,notes,is_deleted,serial_code,order_number,tracking_number&shipping_company=not.is.null&order=created_at.desc'); if (!L) return null;
    var S = await io.stmt(), R = S.build(L, {}), C = R.companies, T = R.totals; LAST = { kind: 'carrier', co: w.co || '', at: Date.now() };
    var stmt = '<br><a href="orders.html?stmt=1" style="font-weight:900">افتح كشف شركات الشحن</a>';
    if (w.co) {
      var c = C.filter(function (x) { return norm(x.name).replace(/^ال/, '') === norm(w.co).replace(/^ال/, ''); })[0];
      if (!c) return '🚚 ما في أوردرات مسجّلة مع «' + h(w.co) + '».' + stmt;
      var rows = c.rows.filter(function (r) { return w.only === 'way' ? r.bucket === 'transit' : w.only === 'wait' ? r.bucket === 'awaiting' : r.bucket === 'transit' || r.bucket === 'awaiting'; });
      return '🚚 <b>' + h(c.name) + '</b>: إلنا عندهم ' + usd(c.awaiting) + ' وصلت وناطرة التحصيل، و' + usd(c.transit) + ' لسّا بالطريق.' + rows.slice(0, 8).map(function (r) { return '<br>• ' + h(r.name || '—') + ' · <span dir="ltr">' + h(r.at) + '</span> · ' + usd(r.amount) + (r.bucket === 'awaiting' ? ' · ناطر التحصيل' : ' · بالطريق'); }).join('') + (rows.length > 8 ? '<br>… و' + (rows.length - 8) + ' غيرهم' : '') +
        '<br>قبضنا منهم لهلّق ' + usd(c.collected) + (c.returned ? ' · مرتجع ' + c.returned : '') + stmt + foot('نفس رقم كشف شركات الشحن');
    }
    var open = C.filter(function (x) { return x.awaiting || x.transit; });
    if (!open.length) return '🚚 ما إلنا شي عند شركات الشحن هلّق. كلّ اللي انشحن انقبض (' + usd(T.collected) + ').' + stmt + foot('نفس رقم كشف شركات الشحن');
    return '🚚 إلنا عند شركات الشحن ' + usd((T.awaiting || 0) + (T.transit || 0)) + ': ' + usd(T.awaiting) + ' وصلت وناطرة التحصيل، و' + usd(T.transit) + ' لسّا بالطريق.' +
      open.map(function (x) { return '<br>• <b>' + h(x.name) + '</b>: ' + (x.awaiting ? usd(x.awaiting) + ' ناطرة التحصيل' : '') + (x.awaiting && x.transit ? ' · ' : '') + (x.transit ? usd(x.transit) + ' بالطريق' : ''); }).join('') + stmt + foot('نفس رقم كشف شركات الشحن');
  }
  function errHtml(x, i, h, full) {
    var e = explain(x);
    return '<div style="margin-top:9px;padding-top:8px;border-top:1px solid #e5e7eb"><b>' + (i + 1) + '. ' + h(x.page || 'صفحة مو معروفة') + '</b>' + (x.sev === 'crit' ? ' <b style="color:#b91c1c">حرج</b>' : '') + ' · ' + x.hits + ' مرّة على ' + Math.max(1, x.devices || 0) + ' جهاز' +
      '<br>' + h(e.what) + ' ' + h(e.effect) + '<br><b>شو بتعمل:</b> ' + h(e.act) + (x.state === 'back' ? '<br>انصلح قبل ورجع.' : '') + (full ? '<br>أوّل مرّة: <span dir="ltr">' + h(String(x.first || '').slice(0, 10)) + '</span> · آخر مرّة: <span dir="ltr">' + h(String(x.last || '').slice(0, 16).replace('T', ' ')) + '</span>' + (e.code ? '<br>بدّه إصلاح بالكود.' : '<br>ما بدّه تعديل بالكود، إلّا إذا كتر.') + '<br><span dir="ltr" style="display:block;font-size:11.5px;color:#475569;overflow-wrap:anywhere;text-align:left">' + h(String(x.msg || '').slice(0, 260)) + '</span>' : '') + '</div>';
  }
  async function errorsA(w, io, h) {
    if (!io.admin) return null;   /* الموظّف: الجواب القديم المختصر */
    var G = await io.errors(7); if (!G) return '⚠️ ما قدرت اقرا سجلّ الأخطاء هلّق، وهاد مو معناه ما في أخطاء. جرّب بعد شوي.';
    var L = G.filter(function (x) { return x.state !== 'fixed' && (!w.page || String(x.page || '').indexOf(w.page) >= 0); }); LAST = { kind: 'errors', page: w.page || '', at: Date.now() };
    if (w.n) return L[w.n - 1] ? '<b>تفاصيل الخطأ ' + w.n + '</b>' + errHtml(L[w.n - 1], w.n - 1, h, true) : 'ما في خطأ رقمه ' + w.n + '. المفتوح ' + L.length + ' بس.';
    if (!L.length) return '✅ ما في أخطاء مفتوحة' + (w.page ? ' بـ«' + h(w.page) + '»' : '') + ' بآخر ٧ أيّام.';
    var crit = L.filter(function (x) { return x.sev === 'crit'; }).length, code = L.filter(function (x) { return explain(x).code; }).length;
    return '<b>في ' + L.length + ' نوع خطأ مفتوح' + (w.page ? ' بـ«' + h(w.page) + '»' : '') + ' بآخر ٧ أيّام</b>' + (crit ? '، منهم <b style="color:#b91c1c">' + crit + ' حرج</b>' : '') + '. ' + (code === L.length ? (code === 1 ? 'بدّه إصلاح بالكود.' : 'كلّهم بدهم إصلاح بالكود.') : code ? (code === 1 ? 'واحد بدّه' : code + ' بدهم') + ' إصلاح بالكود، والباقي من النت.' : 'السبب من النت، وما في شي بدّه تعديل بالكود.') +
      L.slice(0, 5).map(function (x, i) { return errHtml(x, i, h); }).join('') + (L.length > 5 ? '<div style="margin-top:8px">وفي ' + (L.length - 5) + ' غيرهم.</div>' : '') + askBtn('اشرح الخطأ الأول', 'تفاصيل الأوّل') + foot('من سجلّ أخطاء كلّ الأجهزة · للتفاصيل اكتب رقم الخطأ');
  }
  var qty = function (p, brs) { return (brs || []).reduce(function (s, b) { return s + (Number(p[b.key_name]) || 0); }, 0); };
  function prodLine(p, brs, h) { var q = qty(p, brs); return '<b>' + h(p.name) + '</b>' + (Number(p.price) > 0 ? ' · ' + usd(p.price) : ' · بلا سعر') + ' · ' + (q ? 'موجود ' + q + ' (' + brs.filter(function (b) { return Number(p[b.key_name]) > 0; }).map(function (b) { return h(b.display_name) + ' ' + p[b.key_name]; }).join('، ') + ')' : 'الكمّية صفر'); }
  var RANGE = function (r) { return new RegExp('(?:^|\\D)' + r.replace('-', '\\s?-\\s?') + '(?!\\d)'); };
  function pickFit(w, L) {
    var P = PART.filter(function (x) { return x[0] === w.part; })[0], all = (L || []).filter(function (p) { return P[3].test((p.group_name || '') + ' ' + (p.category || '') + ' ' + (p.name || '')); });
    var rows = all.map(function (p) {
      var parts = String(p.compat || '').split(/\s*[·•\n;]\s*/).concat(String(p.name || '')), hit = parts.filter(function (c) {
        return (!w.range || RANGE(w.range).test(c)) && (!w.diam || new RegExp('(?:^|\\D)' + w.diam + '\\s?(?:مم|mm|ملم)', 'i').test(c) || (c === String(p.name || '') && new RegExp('(?:^|\\D)' + w.diam + '(?!\\d)').test(c) && !w.range)) && (!w.mount || !/\b(?:RF|EF)\b/i.test(c) || new RegExp('\\b' + w.mount + '\\b', 'i').test(c)); });
      return { p: p, on: hit[0] || '' };
    }).filter(function (x) { return x.on; });
    return { name: P[2], rows: rows };
  }
  async function fitA(w, io, h) {
    var L = await io.products(), B = await io.branches(); if (!L) return null;
    var F = pickFit(w, L), by = function (a, b) { return (qty(b.p, B) > 0) - (qty(a.p, B) > 0) || qty(b.p, B) - qty(a.p, B); }, loose = null; F.rows.sort(by);
    if (!F.rows.length && w.range && w.diam) { loose = pickFit(Object.assign({}, w, { diam: '' }), L).rows.sort(by); }
    var t = F.name + (w.range ? ' لعدسة \u2066' + w.range + '\u2069' : '') + (w.diam ? ' قطر ' + w.diam + ' مم' : '');
    if (!F.rows.length) return loose && loose.length ? 'ما عنا ' + h(t) + '. بس عنا ' + F.name + ' لنفس العدسة بقطر تاني:' + loose.slice(0, 4).map(function (x) { return '<br>• ' + prodLine(x.p, B, h) + '<br>بيركب على ' + h(x.on); }).join('') + '<br>تأكّد من القطر المكتوب على العدسة.' + foot('من الجرد وتوافق المنتجات') : null;
    var ok = F.rows.filter(function (x) { return qty(x.p, B) > 0; }), one = (ok[0] || F.rows[0]), pz = Number(one.p.price) || 0, nm = h(one.p.name);
    var say = ok.length ? 'أهلاً بك، نعم يتوفّر ' + one.p.name + ' المناسب لـ' + one.on + (pz ? '، وسعره ' + pz + '$' : '') + '.' : 'أهلاً بك، القطعة المناسبة هي ' + one.p.name + ' (' + one.on + ')، وهي غير متوفّرة حالياً. يسعدنا إبلاغكم فور توفّرها.';
    return (ok.length ? '✅ إي، عنا ' : 'القطعة معروفة بس كمّيتها صفر: ') + h(t) + F.rows.slice(0, 5).map(function (x) { return '<br>• ' + prodLine(x.p, B, h) + (x.on === x.p.name ? '' : '<br>بيركب على ' + h(x.on)); }).join('') + (F.rows.length > 5 ? '<br>… و' + (F.rows.length - 5) + ' غيرهم' : '') +
      '<br><button type="button" data-ga-act="copy1" data-t="' + h(say) + '" style="min-height:38px;margin-top:8px;border:0;background:#0f172a;color:#fff;border-radius:999px;padding:0 14px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer">انسخ ردّ للزبون</button> <button type="button" data-ga-act="open" data-id="' + h(one.p.id) + '" style="min-height:38px;margin-top:8px;border:1px solid #cbd5e1;background:#fff;border-radius:999px;padding:0 14px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer" aria-label="افتح ' + nm + '">افتح المنتج</button>' + foot('من الجرد وتوافق المنتجات');
  }
  function toks(s) { return norm(s).replace(/(\d)-(?=\d)/g, '$1~').match(/\d+(?:~\d+)?|[a-z]+|[\u0600-\u06FF]+/g) || []; }
  function bestOf(term, L, S) {
    var T = toks(term).map(function (w) { return w.replace(/^(?:لل|ال)(?=[\u0600-\u06FF]{3})/, ''); }).filter(function (w) { return !/^(?:مم|mm|ملم|canon|كانون|عدسه|كاميرا|lens)$/.test(w); });
    var hard = T.filter(function (w) { return /\d/.test(w) || /^[a-z]{2,}$/.test(w); });
    var A = hard.length ? (L || []).filter(function (p) { var k = toks([p.name, p.alt_names].join(' ')); return hard.every(function (w) { return k.indexOf(w) >= 0; }); }) : [];
    var lens = /\d+~\d+/.test(T.join(' ')) || /عدس/.test(norm(term)), f = lens ? A.filter(function (p) { return /عدسات كانون|^عدسات|lens(?:es)?$/i.test((p.category || '').split('›').pop().trim()) || /^عدسات/.test(p.group_name || ''); }) : A;
    return (f.length ? f : A.length ? A : (S && S.search(term, L, 4)) || []).slice(0, 5);
  }
  async function netA(w, io, h) {
    var term = w.term || (io.last && io.last()) || ''; if (!term) return 'شبكة علاقات أيّ منتج؟ اكتب اسمه، مثلاً: شبكة علاقات عدسة \u206624-105 RF\u2069.';
    var L = await io.products(), B = await io.branches(), S = await io.suggest(); if (!L) return null;
    var F = bestOf(term, L, S); if (!F.length) return 'ما لقيت منتج باسم «' + h(term) + '». اكتبه متل ما هو بالجرد أو امسح باركوده.';
    var N = await io.relnet(), RL = null; try { RL = N && N.list ? (await N.list()).all : null; } catch (_) {}
    var out = F.slice(0, 3).map(function (p) {
      var c = ''; try { var me = (RL || []).filter(function (x) { return String(x.id) === String(p.id); })[0], R = me ? N.relate(me, RL) : null; if (R) { var K = {}; R.acc.forEach(function (r) { K[r.k] = (K[r.k] || 0) + 1; }); var ks = Object.keys(K); c = ks.length ? '<br>بيركب عليها: ' + ks.slice(0, 6).map(function (k) { return h(k) + ' ' + K[k]; }).join(' · ') : R.host.length ? '<br>بتركب على ' + R.host.length + ' منتج' : ''; } } catch (_) {}
      return '<div style="margin-top:8px">' + prodLine(p, B, h) + c + '<br><button type="button" data-desk-net="' + h(p.id) + '" style="min-height:40px;margin-top:6px;border:0;background:#D5001C;color:#fff;border-radius:999px;padding:0 15px;font:inherit;font-size:13px;font-weight:900;cursor:pointer">افتح الشبكة</button></div>'; });
    return '<b>شبكة العلاقات</b>' + (F.length > 1 ? ' · لقيت ' + F.length + ' بهالاسم' : '') + out.join('') + foot('من الجرد وتوافق المنتجات');
  }
  async function answer(w, io, h) { return w.kind === 'orders' ? ordersA(w, io, h) : w.kind === 'carrier' ? carrierA(w, io, h) : w.kind === 'errors' ? errorsA(w, io, h) : w.kind === 'fit' ? fitA(w, io, h) : netA(w, io, h); }
  /* التنبيه من حاله: سطر أوّل ما تنفتح شاشة العقل إذا في خطأ حرج جديد ما شفته */
  async function warn(io, h) {
    if (!io.admin) return ''; var G = await io.errors(2); if (!G) return ''; var L = G.filter(function (x) { return x.sev === 'crit' && x.state !== 'fixed'; }); if (!L.length) return '';
    var sig = L.map(function (x) { return x.page + x.type + String(x.msg).slice(0, 40).replace(/\d+/g, '#'); }).sort().join('|'), K = 'gmt_desk_warned'; try { if (localStorage.getItem(K) === sig) return ''; localStorage.setItem(K, sig); } catch (_) {}
    var x = L[0], e = explain(x); LAST = { kind: 'errors', page: '', at: Date.now() };
    return '⚠️ <b>في ' + L.length + ' خطأ حرج بآخر يومين.</b> أهمّهم بـ«' + h(x.page || '—') + '»: ' + h(e.what) + ' ' + h(e.act) + '<br>' + askBtn('شو الأخطاء يلي عم تصير', 'اشرحلي كلّ الأخطاء');
  }
  /* (سجلّ 3287) «24-105» كانت تطلع «105-24» بسطر عربي ⇐ كلّ مجموعة أرقام مع شرطة بتنعزل من اليسار لليمين (خارج الوسوم بس) */
  function ltrNums(html) {   /* المدى القصير بس (24-105 · 24×105 · 4-7.1) — التواريخ وأرقام الفواتير والهواتف بتضلّ متل ما هي (بتننسخ نضيفة) */
    return String(html == null ? '' : html).replace(/<[^>]*>|[A-Za-z0-9.\-–×*\/_]+(?:mm)?/g, function (m) { return m.charAt(0) !== '<' && /^\d{1,3}(?:\.\d)?[-–×*]\d{1,3}(?:\.\d)?(?:mm)?$/.test(m) ? '\u2066' + m + '\u2069' : m; });
  }
  if (g.document && g.document.addEventListener) g.document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-desk-net]'); if (!b) return; b.disabled = true;
    Promise.resolve(g.GMTRelNet || g.GMTBrainDesk._relnet()).then(function (N) { return N.openById(b.getAttribute('data-desk-net')); }).catch(function () { try { (g.GMTAsk && GMTAsk.alert) && GMTAsk.alert('ما فتحت الشبكة. تأكّد من النت وجرّب مرّة تانية.'); } catch (_) {} }).then(function () { b.disabled = false; });
  }, true);
  /* lib بيجي من gmt-brain.js (تحميل وقت الحاجة) */
  g.GMTBrainDesk = { intent: intent, answer: answer, explain: explain, warn: warn, ltrNums: ltrNums, norm: norm, _pickFit: pickFit, _best: bestOf, _last: function (x) { LAST = x; }, _relnet: function () { return g.GMTRelNet; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.GMTBrainDesk;
})(typeof window !== 'undefined' ? window : globalThis);
