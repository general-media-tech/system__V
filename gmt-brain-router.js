/* ═══ gmt-brain-router.js — (BRAIN-D06 · seq 2204) «العقل يفهم السؤال ثمّ يوزّعه» ═══
   ① rules(): فهم فوري بالقواعد (بلا رصيد)   ② understand(): إذا القواعد مو أكيدة ⇐ الذكاء بيرجّع «خانات» JSON بس (نيّة · منتج · فرع…)
   ③ route(): الخانات ⇐ GMTBrainSources (أرقام حقيقية من القاعدة). الذكاء ما بيعطي ولا رقم مخزون/سعر/أوردر.
   بيتحمّل من gmt-brain.js عند أوّل سؤال (بلا <script> بالصفحات). ما بيكتب شي بالقاعدة. */
(function (global) {
  'use strict';
  if (global.GMTBrainRouter) return;

  var INTENTS = ['stock', 'inbound', 'price', 'order', 'shortage', 'compat', 'average', 'source', 'sales', 'warranty', 'errors', 'howto', 'where', 'advise', 'post', 'chat', 'unknown'];
  var STATUS = ['on_way', 'arrived', 'bought', 'any'];
  var LIVE = ['stock', 'inbound', 'price', 'average', 'source', 'sales'];   /* نيّات بتكفّي بسؤال المتابعة */
  var KINDS = [   /* على النصّ المطبَّع (ه بدل ة · ا بدل أ) — الكلمة لحالها بلا بادئات */
    ['camera', /^(كاميرا|كاميرات|كمرا|كمرات|كميرا|كاميره|camera|cameras)$/], ['lens', /^(عدسه|عدسات|lens|lenses)$/],
    ['battery', /^(بطاريه|بطاريات|battery)$/], ['charger', /^(شاحن|شواحن|charger)$/], ['case', /^(كفر|كفرات|غلاف|case)$/],
    ['hood', /^(هود|هودات|hood)$/], ['cap', /^(غطا|غطاء|اغطيه|cap)$/], ['filter', /^(فلتر|فلاتر|filter)$/], ['bag', /^(حقيبه|حقائب|شنطه|شنته|شنط|bag)$/],
    ['flash', /^(فلاش|فلاشات|فلش|flash)$/], ['light', /^(اضاءه|اضاءات|اضائه|اناره|ليد|led)$/], ['mic', /^(مايك|مايكات|ميكروفون|ميك|mic)$/],
    ['tripod', /^(ترايبود|حامل|tripod)$/], ['stand', /^(ستاند|ستاندات|stand)$/], ['memory', /^(كرت|كروت|ميموري|sd)$/], ['gimbal', /^(جيمبال|مثبت|gimbal)$/],
    ['drone', /^(درون|درونات|دروان|drone)$/], ['softbox', /^(سوفت|سوفتبوكس|softbox)$/], ['protector', /^(لزقه|لزقات|protector)$/], ['propeller', /^(مروحه|مراوح|ريش|propeller|propellers)$/], ['box', /^(علبه|كرتونه|box)$/]];
  var BRANCHES = ['درعا', 'حلب', 'فاخوري', 'سريان', 'فرقان', 'المانيا', 'صين', 'رئيسي', 'رئيسيه'];
  var STOP = {};
  ('منوين مصدر مصدره مصدرها مصدرهم شراؤه شراؤها شراؤهم شراوه شرائه شرائها شراءه شراءها مورد مورده موردها اشتريناه اشتريناهم اشتريته شريناه شريناها جبناه جبناها جبناهم جايبينه جايبينها جايبين مين ' +
   'كم قديش قدي قديه قدش ايش شو وين فين منين اين هل في فيه ما مو من الى على عن مع هو هي هن هنن هنه هنين هم هيه هاد هاي هدول هدا هذا هذه يلي اللي الي لي لنا الك الكن عنا عندنا عندك عندكن عندكم عندي معنا معك سواء ' +
   'موجود موجوده موجودين متوفر متوفره متوفرين باقي باقيه بقي بقيان ضايل ضايله ضل ضلت قطعه قطع حبه حبات وحده وحدات واحد عدد عددها عددهم مجموع اجمالي الكل كل كلها كلهم هلق هلا الان حاليا اليوم لسا لسه لساتها بعد بس فقط لازم ' +
   'بدي بدنا طيب طب يعني اي لا ولا او و يا لو سمحت ممكن سالتك سالت قصدي اقصد بقصد المقصود سعر سعره سعرها سعرهم اسعار بكم بقديش ثمن حقه حقها دولار مخزون مخزن مستودع جرد فرع فروع طريق عالطريق شحنات شحنه مشتريات مشترى ' +
   'اشترينا اشتريت اشتريناها شرا شراء شرينا طلبنا جبنا جاي جايه جايين جايينا واصل واصله واصلين وصل وصلت وصلو وصلوا انبعت انبعتت منها منه منهم فيها فيهم صار صارو صاروا صارت اوروبا اوروبيه بعنا بعت بعتو انباع انباعت مبيعات مبيوع هالشهر الشهر شهر متوسط متوسطها متوسطه وسطي معدل كلفه كلفتها كلفته تكلفه ' +
   'تمام اوكي يلا ايوا ايه بعدين ثم افريج الافريج افرج افريدج افريجها average نواقص ناقص ناقصه ناقصين كمان ايضا مثلا شي منتج منتجات غرض اعطيني عطيني قلي قللي خبرني شوف اجمال جديد مستعمل هون هنيك هناك تبع تبعها حاله احسن الاحسن افضل الافضل مجمل المجمل المجموع لساته لساتهم مستودعنا مستودعكم تجميع التجميع متوافق متوافقه موافقه موفقه وفي منو منوي ناطرين منستنا مستنيين باركود الباركود باركوده').split(' ').forEach(function (w) { if (w) STOP[w.replace(/ى$/, 'ي')] = 1; });

  function digits(s) { return String(s == null ? '' : s).replace(/[٠-٩]/g, function (c) { return c.charCodeAt(0) - 0x660; }).replace(/[۰-۹]/g, function (c) { return c.charCodeAt(0) - 0x6F0; }).replace(/٫/g, '.'); }
  function nrm(s) {
    return digits(s).toLowerCase().replace(/[\u064B-\u065F\u0640]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى(?=\s|$)/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[^a-z0-9$.\-\u0600-\u06ff]+|[؟،؛]+/g, ' ').replace(/(^|\s)[.\-]+|[.\-]+(?=\s|$)/g, ' ')
      .replace(/(^|\s)(\d{2,4}) ([dlmw])(?=\s|$)/g, '$1$2$3').replace(/(^|\s)([rmg]) (\d{1,4})(?=\s|$)/g, '$1$2$3').replace(/\s+/g, ' ').trim();
  }
  /* الكلمة وأشكالها بلا بادئات: «وبالدرعا» ⇐ و · ب · ال */
  function forms(w) {
    var o = [w], p = function (x) { if (x && x.length > 1 && o.indexOf(x) < 0) o.push(x); };
    p(w.replace(/^ال/, '')); p(w.replace(/^لل/, '')); p(w.replace(/^(?:عال|بال|وال|فال|كال)/, ''));
    p(w.replace(/^[وبلعف]/, '')); p(w.replace(/^و(?:بال|عال|ال|لل|ب|ل|ع)/, ''));
    return o;
  }
  function anyForm(w, f) { var L = forms(w); for (var i = 0; i < L.length; i++) if (f(L[i])) return L[i]; return ''; }
  function kindOf(w) { for (var i = 0; i < KINDS.length; i++) { var re = KINDS[i][1]; if (anyForm(w, function (x) { return re.test(x); })) return KINDS[i][0]; } return null; }
  function branchOf(w) { return anyForm(w, function (x) { return BRANCHES.indexOf(x) >= 0; }).replace(/^رئيسيه$/, 'رئيسي'); }
  /* «نيو» ⇐ neo: القاموس واحد بـgmt-brain-sources.js */
  var ALN = null, ALN_OF = null;
  function aliasOf(w) {
    var A = (global.GMTBrainSources && GMTBrainSources.ALIAS) || {};
    if (ALN_OF !== A) { ALN = {}; ALN_OF = A; Object.keys(A).forEach(function (k) { if (typeof A[k] === 'string') ALN[nrm(k)] = A[k]; }); }
    var f = anyForm(w, function (x) { return typeof ALN[x] === 'string'; }); return f ? ALN[f] : '';
  }
  function clean(w) { return String(w || '').replace(/[^a-z0-9.\-\u0600-\u06ff]/gi, '').slice(0, 30); }
  function strong(w) { return /[a-z0-9]/i.test(w); }   /* كلمة موديل: لاتيني أو رقم */
  function blank() { return { intent: 'unknown', product: null, terms: [], raw: [], kind: null, status: null, branch: null, supplier: null, customer: null, orderNo: null, budget: null, count: false, followUp: false, confidence: 0.2, by: 'rules' }; }
  function has(re, t) { return re.test(' ' + t + ' '); }

  /* النيّة من الكلمات — t نصّ مطبَّع */
  function intentOf(t) {
    if ((has(/ (?:كيف|شلون|كيفيه) /, t) || /^(?:طريقه|خطوات|شرح|اشرح)/.test(t)) && !has(/ (?:بيركب|يركب|بتركب) /, t)) return ['howto', 0.9];
    if (has(/ (?:وين|فين|منين) (?:بلاقي|لاقي|بعمل|اعمل|بحس|بحط|بسجل|بضيف|بشوف|بفتح|بطبع|بغير|زر|الزر|صفحه|اداه|اعدادات)/, t)) return ['where', 0.9];
    if (/^(?:(?:رجاء|لو سمحت|ممكن|بدي|بدنا) )*(?:اكتب|صيغ|جهز|حضر|اعمل|تكتب|تعمل|نكتب|بوست|كابشن|منشور)/.test(t) && has(/بوست|منشور|كابشن|ستوري|ريلز|اعلان|هاشتاغ|برومبت|رساله| رد /, t)) return ['post', 0.95];
    if (has(/كفال|ضمان/, t)) return ['warranty', 0.9];
    if (has(/زبون (?:بدو|بيدور|بده|عم يدور|طالب)|رشح|اقترح|ميزاني|بديل /, t)) return ['advise', 0.85];
    if (has(/بيركب|يركب|بتركب| تركب|بيناسب|يناسب|بتناسب|مناسب|متوافق|توافق|بيلبس/, t)) return ['compat', 0.85];
    /* (seq 2741) «منوين مصدر شراؤه» · «من مين اشتريناه» · «مين المورد» ⇐ فواتير الشراء */
    if (has(/ و?(?:من ?وين|منوين|منين|من مين|من اي (?:شركه|محل|مورد)) .*(?:مصدر|شرا|اشتر|شرين|جبنا|جايبين)|(?:شرا|اشتر|شرين|جبنا|جايبين)\S* .*(?:من ?وين|منوين|منين|من مين|من اي (?:شركه|محل|مورد)) | و?(?:مين|شو|اي) (?:هو |هي )?(?:ال)?مورد(?:ه|ها|هم)? |مصدر (?:ال)?شرا| مصدر(?:ه|ها|هم) /, t) && !has(/نواقص|ناقص| زبون/, t)) return ['source', 0.92];
    if (has(/افريج|افرج|افريدج| average |متوسط|وسطي|معدل (?:ال)?(?:شرا|سعر|كلف|تكلف)|كلفت|كلفه|راس ?مال|بكم (?:اشترينا|شرينا|جبنا)/, t)) return ['average', 0.9];
    if (has(/نواقص|ناقص|خلصان|قرب يخلص|تحت الحد|لازم نشتري|شو نشتري/, t)) return ['shortage', 0.85];
    if (has(/اوردر|طلبيه|رقم التتبع|رقم تتبع/, t)) return ['order', 0.85];
    if (has(/ و?(?:بعنا|بعت|بعتو|انباع|انباعت|المبيعات|مبيعات|مبيوع) /, t)) return ['sales', 0.85];
    if (has(/ [وبف]?(?:ال)?مانيا /, t) && has(/ (?:ال)?مجموع | كل ?شي| الكل /, t)) return ['inbound', 0.9];   /* (BRAIN-Y01) «اعطيني مجموع كلّ شي بألمانيا» كان يروح للذكاء */
    var road = has(/(?:عال|بال|في ال|علي ال|ع ال)طريق/, t);
    if (road && has(/مخزون| سواء | عنا .* او | او .* عنا /, t)) return ['stock', 0.9];   /* «سواء عنا أو عالطريق» ⇐ الاتنين */
    if (road || has(/شحنات|شحنه|شحنتنا|مشتريات| اشترينا| اشتريت| شرينا| جاي(?:ه|ين|ينا)? | واصل(?:ه|ين)? |لس[اه] ما وصل| انبعت| اوروبا|باوروبا| و?وصل(?:ت|و|وا)? /, t)) return ['inbound', 0.9];
    if (has(/ [بو]?سعر(?:ه|ها|هم)? |بكم|بقديش|اسعار| ثمن| حقها | حقه /, t)) return ['price', 0.9];
    if (has(/ و?(?:كم|قديش|قدي) | عنا | عندنا | عندي | عندك(?:م|ن)? |موجود|متوفر|باقي|مخزون| ضايل| ضل /, t)) return ['stock', 0.9];
    return null;
  }
  function partIn(t) { var B = global.GMTBrainSources; try { return B && B.partOf ? B.partOf(t) : null; } catch (_) { return null; } }
  function statusOf(t, intent) {
    if (intent === 'stock') return has(/طريق/, t) ? 'any' : null;
    var pt = partIn(t); if (pt && pt !== 'hub') return 'on_way';   /* «اللي لساته ما وصل» · «اللي وصل واللي ما وصل» (seq 2707) */
    if (pt === 'hub' && /مستودع|تجميع/.test(t)) return 'on_way';   /* واصل مستودع أوروبا = لسّا عالطريق لسوريا */
    if (has(/(?:عال|بال|في ال|علي ال|ع ال)طريق|لس[اه] ما وصل| جاي| انبعت/, t)) return 'on_way';
    if (has(/ و?(?:وصل|وصلت|وصلو|وصلوا|واصل|واصله|واصلين) /, t)) return 'arrived';
    if (has(/ اشترينا| اشتريت| شرينا/, t)) return 'bought';
    return null;
  }
  /* آخر سؤال إله منتج/نوع بالمحادثة (آخر ٤ أدوار) — من الخانات المحفوظة أو بنفهمه من جديد */
  function prevOf(history) {
    var L = (Array.isArray(history) ? history : []).slice(-4), p = null;
    for (var i = 0; i < L.length; i++) {
      if (!L[i]) continue;
      var s = L[i].slots || rules(L[i].q, p ? [{ slots: p }] : []);
      if (s && (s.notFound || /^\d{8,}$/.test(String(s.product || '').trim()))) { p = null; continue; }   /* منتج ما انلقى ⇐ ما منبني عليه */
      if (s && (s.product || s.kind) && LIVE.concat('compat', 'post').indexOf(s.intent) >= 0) p = s;
    }
    return p;
  }
  function rules(question, history) {
    var s = blank(), q0 = String(question || ''), t = nrm(q0);
    if (!t) return s;
    if (/بدل هالجمل[ةه]/.test(q0)) { s.intent = 'chat'; s.hint = 'template'; s.confidence = 1; return s; }
    /* نصّ تعليمات «اعتمد وسجّل … بالذاكرة» مو سؤال (كان يطلع ترشيح إضاءة) */
    if (/^(?:يا عقل |رجاء |من فضلك )?و?(?:اعتمد|سجل|احفظ|خزن|تذكر|تعلم|حط ببالك|خلي ببالك|من (?:اليوم|هلق))(?: |$)/.test(t) && has(/ذاكر|ببالك|المعلومات|القواعد|القاعده|التعليمات|السياس|دايما|دائما/, t)) { s.intent = 'chat'; s.hint = 'policy'; s.confidence = 1; return s; }
    if (t.length > 350) return s;   /* نصّ ملصوق طويل ⇐ مو للمطابقة بالكلمات */
    if (/^(?:مرحبا|مرحبتين|اهلا|اهلين|هلا|سلام|السلام|شلونك|كيفك|صباح|مسا|شكرا|يسلمو|تمام|اوكي|ok|لا|نعم)(?: |$)/.test(t) && t.split(' ').length <= 4 && !has(/ عنا | كم | سعر| بس | قصدي | لازم | هي | هو /, t)) { s.intent = 'chat'; s.confidence = 0.95; return s; }
    if (has(/ذكاء اصطناعي|ردود تلقا|روبوت|مين انت|شو انت|شو بتعرف تعمل|شو فيك تعمل/, t)) { s.intent = 'chat'; s.hint = 'self'; s.confidence = 0.95; return s; }

    s.part = partIn(t);
    var it = intentOf(t), words = t.split(' '), brs = [], lead = /^(?:طيب |طب |و)/.test(t);
    var pron = has(/ و?(?:هن|هنن|هنه|هنين|هم|هي|هيه|هو|هاد|هاي|هدول|منها|منه|منهم|فيها|فيهم|عددها|عددهم|سعرها|سعره|سعرهم|حقها|حقه|متوسطها|متوسطه|افريجها|كلفتها|كلفته|اشتريناها|لساتها|تبعها) /, t);
    s.count = has(/ و?(?:كم|قديش|قدي|عدد) /, t); s.status = statusOf(t, it && it[0]);
    var bm = t.match(/(\d+(?:\.\d+)?) ?(?:\$|دولار|usd)|\$ ?(\d+(?:\.\d+)?)|ميزاني\S* (\d+)/), bv = bm && (bm[1] || bm[2] || bm[3]); if (bv) s.budget = +bv;
    words.forEach(function (w, wi) {
      var c = clean(w), b;
      if (!c || c === bv || /\$/.test(w)) return;
      if ((b = branchOf(c))) { if (brs.indexOf(b) < 0) brs.push(b); return; }
      if (anyForm(c, function (x) { return STOP[x] === 1; })) return;
      var k = kindOf(c); if (k && /^و?مع$/.test(words[wi - 1] || '')) return;   /* «R50 مع عدسة 18-45» ⇐ المنتج كاميرا مو عدسة */
      if (k && (!s.kind || s.kind === k)) { s.kind = k; return; }
      var term = aliasOf(c) || c.replace(/^(?:وال|بال|عال|لل|ال)(?=.{3})/, '').replace(/^[وبل](?=[a-z0-9])/i, '');
      if (term.length < 2 && !/\d/.test(term)) return;
      if (s.terms.indexOf(term) < 0) { s.terms.push(term); s.raw.push(c); }
    });
    s.terms = s.terms.slice(0, 8); s.raw = s.raw.slice(0, 8);
    s.branch = brs.length === 1 ? brs[0] : null;
    if (it) { s.intent = it[0]; s.confidence = it[1]; }
    /* الجملة الكاملة: قراءة المصادر (gmt-brain-sources.js fromQuestion) هي المرجع لكلمات المنتج/النوع ⇐ قاموس واحد وفهم واحد */
    if (s.intent !== 'source' && (!it || LIVE.concat('shortage').indexOf(s.intent) >= 0)) {
      var fq = null; try { fq = global.GMTBrainSources && GMTBrainSources.fromQuestion ? GMTBrainSources.fromQuestion(q0) : null; } catch (_) {}
      if (fq && (fq.product || !s.terms.some(strong))) {
        s.terms = (fq.terms || []).slice(0, 8); s.raw = s.terms.slice(); s.kind = fq.kind || s.kind; s.supplier = fq.supplier || null;
        if (!fq.bare && s.intent !== 'average') { it = [fq.intent, 0.9]; s.intent = fq.intent; s.confidence = 0.9; s.status = fq.status || statusOf(t, fq.intent); }
        if (fq.intent === 'shortage' && fq.supplier) return s;
      }
    }
    var strongs = s.terms.filter(strong), P = null;

    if (['howto', 'where', 'post', 'warranty', 'advise', 'compat'].indexOf(s.intent) >= 0) {   /* كلمات الشرح مو اسم منتج */
      if (s.terms.length !== strongs.length) { s.terms = strongs; s.raw = strongs.slice(); }
      s.product = strongs.join(' ') || null; if (s.intent === 'compat' && !s.product && !s.kind) s.confidence = 0.5;
      if (s.intent !== 'compat' || s.product || !prevOf(history)) return s;
    }
    if (s.intent === 'order') {
      var on = t.match(/\d{4,}/); s.orderNo = on ? on[0] : null;
      s.customer = s.orderNo ? null : (s.terms.filter(function (w) { return !/اوردر|طلبيه|تتبع|رقم|زبون|حاله/.test(w); }).join(' ') || null);
      s.terms = []; s.raw = []; if (!s.orderNo && !s.customer) s.confidence = 0.5; return s;
    }
    if (s.intent === 'shortage') {
      s.supplier = strongs.length ? null : (s.terms.filter(function (w) { return !/نشتري|يخلص|قرب|تحت|حد|خلصان/.test(w); }).join(' ') || null);
      if (!strongs.length) { s.terms = []; s.raw = []; } s.product = s.terms.join(' ') || null; return s;
    }

    /* ── متابعة: السؤال ناقص (بلا منتج) والمنتج بالسؤال اللي قبله ── */
    if (words.length <= 12) P = prevOf(history);
    if (P) {
      var clarif = has(/ (?:سالتك|سالت|قصدي|اقصد|بقصد|بس|فقط|لازم|سواء) /, t), noTerms = !s.terms.length, weak = !strongs.length && pron;
      var fullKind = noTerms && s.kind && !clarif && !pron && has(/ (?:كم|قديش|شو|في|عنا|عندنا) /, t);      /* «كم كاميرا عنا» سؤال جديد كامل */
      var needsPron = ['sales', 'average'].indexOf(s.intent) >= 0 && !pron && !lead;                          /* «كم بعنا اليوم» مو متابعة */
      if ((noTerms || weak) && !fullKind && !needsPron && (pron || clarif || brs.length || s.kind || it || has(/ (?:وين|فين) /, t))) {
        s.followUp = true; s.terms = P.terms.slice(); s.raw = (P.raw || []).slice(); s.product = P.product;
        if (!s.kind) s.kind = P.kind;
        if (!it || (s.intent === 'stock' && P.intent === 'inbound' && !brs.length && !s.status && !has(/مخزون/, t))) s.intent = LIVE.indexOf(P.intent) >= 0 ? P.intent : 'stock';
        if (brs.length && s.intent !== 'stock' && !(it && it[0] === s.intent)) s.intent = 'stock';   /* سؤال عن فرع = مخزون */
        if (s.intent === 'inbound' && !s.status) s.status = P.status || 'any';
        s.confidence = noTerms ? 0.9 : 0.75; return s;
      }
      if (!it && lead && strongs.length && words.length <= 5) {   /* «طيب والـ r100؟» ⇐ نفس السؤال لمنتج تاني */
        s.followUp = true; s.intent = LIVE.indexOf(P.intent) >= 0 ? P.intent : 'stock';
        if (s.intent === 'inbound' && !s.status) s.status = P.status || 'any'; s.product = s.terms.join(' '); s.confidence = 0.85; return s;
      }
    }
    /* (BRAIN-Y01) «مجموع كلّ شي بألمانيا» بلا منتج ⇒ كلّ اللي لسّا ما وصل من هنيك، من النظام */
    if (s.intent === 'inbound' && /^(?:المانيا|صين)$/.test(s.branch || '') && !s.kind && has(/ (?:ال)?مجموع | كل ?شي| الكل /, t) && !strongs.length) {
      s.terms = []; s.raw = []; s.product = null; if (!s.status || s.status === 'any') s.status = 'on_way'; s.confidence = 0.85; return s;
    }
    s.product = s.terms.join(' ') || null;
    if (s.intent === 'inbound' && !s.status) s.status = 'any';
    if (s.intent === 'source') { s.terms = s.terms.filter(function (w) { return !/^(?:ال)?(?:شركه|محل|بضاعه)$/.test(w); }); s.raw = s.terms.slice(); s.product = s.terms.join(' ') || null; strongs = s.terms.filter(strong); }
    if (['stock', 'inbound', 'price', 'average', 'source'].indexOf(s.intent) >= 0) {
      if (!s.product && !s.kind) { s.confidence = s.intent === 'inbound' && /^(?:المانيا|صين)$/.test(s.branch || '') && s.status === 'on_way' ? 0.8 : 0.5; if (['stock', 'price', 'average', 'source'].indexOf(s.intent) >= 0 && words.length <= 6) { s.hint = 'need_product'; s.confidence = 0.75; } }
      else if (!strongs.length && !s.kind && s.intent !== 'source') s.confidence = 0.6;               /* «كم موظف عنا» ⇐ ممكن مو منتج */
      return s;
    }
    if (it) return s;
    if (/^(?:وين|فين) /.test(t)) { if (strongs.length || s.kind) { s.intent = 'stock'; s.confidence = 0.75; } else { s.intent = 'where'; s.confidence = 0.6; } return s; }
    if (words.length <= 5 && (strongs.length || s.kind) && !/[؟?]/.test(q0) && s.terms.length - strongs.length <= 1) { s.intent = 'stock'; s.confidence = 0.85; }   /* اسم منتج لحاله */
    return s;
  }

  /* ── الذكاء: خانات بس ── */
  var AI_SYS = 'أنت محلّل أسئلة لنظام شركة كاميرات ودرونات بسوريا (جرد · مشتريات وشحنات من أوروبا · أوردرات · مبيعات). مهمّتك **تفهم السؤال بس** وترجع JSON واحد بلا أيّ كلام. ممنوع تجاوب أو تعطي رقم مخزون أو سعر.\n' +
    'الشكل: {"intent":"…","product":"…"|null,"terms":["…"],"kind":"…"|null,"status":"…"|null,"branch":"…"|null,"supplier":"…"|null,"customer":"…"|null,"orderNo":"…"|null,"budget":رقم|null,"count":true|false,"followUp":true|false,"confidence":0..1}\n' +
    'intent: stock (كم عنا/وين موجود) · inbound (مشتريات/شحنات/عالطريق/وصلت) · price · order (أوردر زبون) · shortage (نواقص/شو نشتري) · compat (شو بيركب) · average (متوسط/كلفة الشراء) · source (من وين/من مين اشتريناه · المورّد) · sales (بعنا) · warranty (كفالة) · errors (خطأ بالنظام) · howto (كيف أعمل) · where (وين الأداة) · advise (ترشيح لزبون) · post (كتابة بوست/رسالة) · chat (كلام عامّ أو سؤال عنك) · unknown.\n' +
    'kind: ' + KINDS.map(function (k) { return k[0]; }).join('|') + '. إذا قال «بس الكمرا» ⇐ camera.\nstatus: on_way|arrived|bought|any.\n' +
    'product: اسم المنتج باللاتيني إذا معروف («نيو ٢ كومبو» ⇐ "neo 2 combo"). terms: كلمات البحث بالاسم بس، بلا فرع ولا حالة. branch/supplier/customer: متل ما انكتبوا بالسؤال.\n' +
    'followUp=true إذا السؤال تكملة للي قبله («وين هنن» · «سألتك بس عن الكمرا» · «لازم بدرعا») ⇐ خود المنتج من المحادثة. ما بتعرف؟ intent=unknown وconfidence واطي.';
  function s1(v, n) { if (typeof v !== 'string' && typeof v !== 'number') return null; v = String(v).replace(/[<>"'`*(),&%\\]/g, ' ').replace(/\s+/g, ' ').trim(); return v && v.length <= n && !/^(null|none|undefined)$/i.test(v) ? v : null; }
  /* فحص صارم: أيّ شي برّا القائمة بينشال، ورقم/اسم زبون/مورّد/فرع ما ورد بالسؤال بينشال */
  function validate(j, question, history) {
    if (!j || typeof j !== 'object' || Array.isArray(j) || INTENTS.indexOf(j.intent) < 0) return null;
    var s = blank(), P = prevOf(history), t = nrm(question), said = t + ' ' + (P ? nrm([P.product, P.branch].join(' ')) : '');
    var inQ = function (v) { return v && nrm(v).split(' ').some(function (w) { return w.length > 1 && said.indexOf(w.replace(/^ال/, '')) >= 0; }) ? v : null; };
    s.by = 'ai'; s.intent = j.intent;
    s.product = s1(j.product, 80); if (s.product) s.product = nrm(s.product) || null;
    s.terms = (Array.isArray(j.terms) ? j.terms : []).slice(0, 12).map(function (x) { return s1(x, 30); }).filter(Boolean).reduce(function (a, x) { return a.concat(nrm(x).split(' ')); }, []).map(clean).filter(function (x, i, A) { return x && A.indexOf(x) === i; }).slice(0, 8);
    if (!s.terms.length && s.product) s.terms = s.product.split(' ').map(clean).filter(Boolean).slice(0, 8);
    if (!s.product && s.terms.length) s.product = s.terms.join(' ');
    s.raw = s.terms.slice();
    s.kind = KINDS.some(function (k) { return k[0] === j.kind; }) ? j.kind : null;
    s.status = STATUS.indexOf(j.status) >= 0 ? j.status : null;
    s.branch = inQ(s1(j.branch, 30)); if (s.branch) s.branch = branchOf(nrm(s.branch)) || nrm(s.branch).replace(/^(?:بال|ال|ب)(?=.{3})/, '');
    s.supplier = inQ(s1(j.supplier, 40)); s.customer = inQ(s1(j.customer, 40));
    var on = s1(j.orderNo, 40); s.orderNo = on && t.indexOf(nrm(on)) >= 0 ? nrm(on) : null;
    var bu = Number(j.budget); s.budget = j.budget != null && isFinite(bu) && bu > 0 && bu < 1e7 && t.indexOf(String(bu)) >= 0 ? bu : null;
    s.count = j.count === true; s.followUp = j.followUp === true;
    s.part = partIn(question);
    var c = typeof j.confidence === 'number' ? j.confidence : 0.5; s.confidence = isFinite(c) ? Math.max(0, Math.min(1, c)) : 0.5;
    if (s.followUp && !s.product && P) { s.product = P.product; s.terms = P.terms.slice(); s.raw = (P.raw || []).slice(); if (!s.kind) s.kind = P.kind; }
    if (s.intent === 'unknown') s.confidence = Math.min(s.confidence, 0.3);
    return s;
  }
  var CACHE = {}, KEYS = [], OFF_UNTIL = 0;
  function ctxKey(question, history) { var P = prevOf(history); return nrm(question) + '|' + (P ? P.intent + ':' + (P.product || P.kind) : ''); }
  function withTimeout(p, ms) { return new Promise(function (res) { var tm = setTimeout(function () { res(null); }, ms); Promise.resolve(p).then(function (v) { clearTimeout(tm); res(v); }, function () { clearTimeout(tm); res(null); }); }); }
  async function understand(question, history) {
    var r = rules(question, history);
    if (r.confidence >= 0.7) return r;
    var B = global.GMTBrain; if (!B || !B.askJSON || (B.isReady && !B.isReady())) return r;
    if (String(question).length > 600 || Date.now() < OFF_UNTIL || (global.navigator && navigator.onLine === false)) return r;
    var k = ctxKey(question, history); if (CACHE[k]) return JSON.parse(CACHE[k]);
    /* (BRAIN-LEARN · seq 2742) نفس السؤال انفهم من قبل ⇐ بلا رصيد. المحفوظ خانات بس، وبينفحص متل ردّ الذكاء؛ الأرقام دايماً من القاعدة */
    var k0 = nrm(question) + '|';
    if (B.learned) { var lj = null; try { lj = JSON.parse(await B.learned('s', k) || await B.learned('s', k0) || 'null'); } catch (_) {} var ls = lj && validate(lj, question, history); if (ls && ls.confidence >= 0.4) { ls.by = 'learned'; return ls; } }
    var turns = (Array.isArray(history) ? history : []).slice(-3).map(function (x) { return '- ' + String((x && x.q) || '').slice(0, 160); }).join('\n');
    var failed = false, j = await withTimeout(B.askJSON((turns ? 'الأسئلة اللي قبله:\n' + turns + '\n\n' : '') + 'السؤال: ' + String(question).slice(0, 1200) + '\n\nارجع JSON بس.', AI_SYS, { mode: 'understand', onFail: function () { failed = true; } }), API.timeoutMs);
    var s = validate(j, question, history);
    if (!s) { if (!j && failed) OFF_UNTIL = Date.now() + 60000; return r; }   /* الذكاء مشغول ⇐ ما منعيد ندقّ عليه دقيقة */
    if (B.learn && s.confidence >= 0.6 && s.intent !== 'unknown') { try { B.learn('s', s.followUp ? k : k0, question, JSON.stringify(j).slice(0, 1500)); } catch (_) {} }
    CACHE[k] = JSON.stringify(s); KEYS.push(k); if (KEYS.length > 200) delete CACHE[KEYS.shift()];
    return s;
  }

  /* ── الجواب ── */
  function hx(x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var FOOT = '<br><span style="font-size:11px;color:#526077">⚡ من النظام مباشرةً — بلا استهلاك رصيد</span>';
  function hintHTML(s, question) {
    if (s.hint === 'template') return '✍️ هالجملة <b>قالب</b> ولسّا ما انكتب فيها شي: امسح اللي بين القوسين واكتب مكانه ' + (/مواصفات/.test(question) ? '<b>المواصفات</b> اللي بدّو ياها الزبون' : /زبون|أوردر|اوردر/.test(question) ? '<b>اسم الزبون</b> أو رقم التتبّع' : '<b>اسم المنتج</b> أو الباركود') + '، وبعدين ارسل.' + FOOT;
    if (s.hint === 'policy') return '📌 فهمت إنّو هاد <b>نصّ تعليمات</b> بدّك ياني أمشي عليه، مو سؤال — فما دوّرت على منتجات.<br>بصراحة: أنا <b>ما بحفظ لحالي</b> من المحادثة. التعليمات الدايمة بتنضاف على «دليل العمليات»، والجواب لسؤال محدّد بيعلّمني ياه الأدمن من «📜 أسئلة ما عرف يجاوبها ⇐ ✍️ علّمه».' + FOOT;
    if (s.hint === 'need_product') return '🔎 عن أيّ منتج؟ اكتب <b>اسمه أو الباركود</b>' + (s.intent === 'price' ? ' وبعطيك سعره' : s.intent === 'source' ? ' وبقلّك من مين اشتريناه' : ' وبقلّك كم باقي وبأيّ فرع') + ' — مثلاً: «كم 250D عنا بدرعا».' + FOOT;
    return '';
  }
  var SRC_L = { stock: ['الجرد', 'inventory.html'], price: ['الجرد', 'inventory.html'], inbound: ['المشتريات والشحنات', 'purchase.html'], average: ['المشتريات', 'purchase.html'], source: ['فواتير الشراء', 'purchase.html'], order: ['الأوردرات', 'orders.html'], shortage: ['ما يجب شراؤه', 'ما_يجب_شراؤه.html'], sales: ['نقطة البيع', 'pos.html'] };
  function honest(s, question) {
    var w = SRC_L[s.intent] || SRC_L.stock, what = s.product || s.customer || s.orderNo || s.supplier || '';
    return '🔎 دوّرت بـ<b>' + hx(w[0]) + '</b>' + (what ? ' على «<b dir="auto">' + hx(what) + '</b>»' : '') + (s.branch ? ' بفرع ' + hx(s.branch) : '') + ' وما لقيت شي.<br>جرّب اكتب الاسم متل ما هو بالنظام أو الباركود، أو شوف بإيدك: <a href="' + hx(w[1]) + '" style="font-weight:900">' + hx(w[0]) + '</a>' +
      '<div style="margin-top:6px"><button type="button" data-ga-act="llm" data-q="' + hx(String(question).slice(0, 300)) + '" style="border:1.5px solid #e5e7eb;background:#fff;border-radius:9px;padding:5px 10px;font:inherit;font-size:12px;font-weight:800;cursor:pointer">🧠 اسأل الذكاء عنه</button></div>' + FOOT;
  }
  function getCtx() { var B = global.GMTBrain; return (B && B._srcCtx && B._srcCtx()) || { q: function () { return Promise.resolve(null); }, h: hx, role: 'staff', branchKey: '' }; }
  /* ai=false ⇐ قواعد بس (بلا رصيد). بيرجّع دايماً {slots, html?, src?, empty?} */
  async function resolve(question, history, ai) {
    var s = ai === false ? rules(question, history) : await understand(question, history);
    if (s.hint === 'template' || s.hint === 'policy') return { slots: s, html: hintHTML(s, question), src: s.hint === 'policy' ? 'nf' : 'route' };
    if (s.confidence < (ai === false ? 0.7 : 0.4)) return { slots: s };
    if (s.hint === 'need_product') return { slots: s, html: hintHTML(s, question), src: 'route' };
    var c = getCtx(), S = global.GMTBrainSources;
    if ((s.intent === 'average' || s.intent === 'source') && c.role !== 'admin') return { slots: s, html: (s.intent === 'source' ? '🔒 مصدر الشراء والمورّد للإدارة بس.' : '🔒 متوسط الشراء والكلفة للإدارة بس.') + FOOT, src: 'route' };
    var a = null; try { if (S && S.answer && (!S.can || S.can(s))) a = await S.answer(s, c); } catch (_) { a = null; }
    if (!a) return { slots: s };
    if (a.empty) return { slots: s, html: a.html || honest(s, question), src: a.need ? 'route' : 'nf', empty: !a.need };
    if (!a.html) return { slots: s };
    var html = a.html;
    if (API.wording && a.facts) { var w = await word(question, a.facts); if (w) html = '<div style="font-weight:800;margin-bottom:6px">' + hx(w) + '</div>' + html; }
    return { slots: s, html: html, src: s.by === 'ai' ? 'route_ai' : 'route' };
  }
  async function route(question, history) { var r = await resolve(question, history, true); return r.html ? { html: r.html, src: r.src, slots: r.slots, empty: !!r.empty } : null; }
  /* أسئلة localAnswer (بيقرا الجملة لحالها) بيفهمها غلط أكيد ⇐ الموزّع قبله: متابعة · قالب · نصّ تعليمات · متوسط · فرع محدّد · «الكاميرا» */
  function first(s) { return !!s && s.confidence >= 0.75 && (s.hint === 'template' || s.hint === 'policy' || s.followUp || s.intent === 'average' || (s.intent === 'source' && (!!s.product || !!s.kind || !!s.hint)) || (['stock', 'price'].indexOf(s.intent) >= 0 && (!!s.branch || s.kind === 'camera' || s.status === 'any') && !!s.product)); }
  /* كتابة بوست ⇐ منتخطّى localAnswer (كان يطلع ترشيح منتجات بدل البوست) */
  function skipLocal(s) { return !!s && s.intent === 'post' && s.confidence >= 0.9; }

  /* ── حارس الأرقام: أيّ رقم بنصّ الذكاء لازم يكون موجود بالحقائق ── */
  var NUM_W = { 'اتنين': 2, 'اثنين': 2, 'قطعتين': 2, 'حبتين': 2, 'تلاته': 3, 'ثلاثه': 3, 'تلات': 3, 'ثلاث': 3, 'اربعه': 4, 'اربع': 4, 'خمسه': 5, 'خمس': 5, 'سته': 6, 'ست': 6, 'سبعه': 7, 'سبع': 7, 'تمانيه': 8, 'ثمانيه': 8, 'تمن': 8, 'تسعه': 9, 'تسع': 9, 'عشره': 10, 'عشر': 10, 'عشرين': 20, 'تلاتين': 30, 'خمسين': 50, 'ميه': 100, 'مئه': 100, 'الف': 1000 };
  function nums(x) { return (digits(x).replace(/(\d)[,٬](?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/g) || []).map(Number); }
  function guard(text, facts) {
    if (!text) return false;
    var ok = nums(typeof facts === 'string' ? facts : JSON.stringify(facts || {})), has2 = function (n) { return ok.indexOf(n) >= 0; };
    if (!nums(text).every(has2)) return false;
    return nrm(text).split(' ').every(function (w) { var f = anyForm(w, function (x) { return NUM_W[x] != null; }); return !f || has2(NUM_W[f]); });
  }
  /* صياغة اختيارية (مطفية: حارس الأرقام ما بيمسك رقمين صحّ مبدّلين ببعض) */
  async function word(question, facts) {
    var B = global.GMTBrain; if (!B || !B.askJSON || Date.now() < OFF_UNTIL) return '';
    var j = await withTimeout(B.askJSON('السؤال: ' + String(question).slice(0, 400) + '\nالحقائق (JSON): ' + JSON.stringify(facts).slice(0, 1400), 'صيغ جواب بجملة أو جملتين بالعامية الشامية من «الحقائق» بس. ممنوع أيّ رقم أو اسم مو موجود فيها. ارجع JSON: {"text":"…"}'), API.timeoutMs);
    var t = j && typeof j.text === 'string' ? j.text.trim().slice(0, 400) : '';
    return guard(t, facts) ? t : '';
  }
  /* بوست من الذكاء: سعر ما ورد بالسؤال ولا ببيانات النظام ⇐ بينشال وبينبّه */
  function priceGuard(text, known) {
    var ok = nums(known), bad = 0, N = '[\\d٠-٩۰-۹](?:[\\d٠-٩۰-۹.,٬٫]*[\\d٠-٩۰-۹])?';
    var out = String(text || '').replace(new RegExp('[$€]\\s*(' + N + ')|(' + N + ')\\s*(?:\\$|€|دولار|دولر|usd|يورو|ليرة|ل\\.س)', 'gi'), function (m, a, b) { if (ok.indexOf(nums(a || b)[0]) >= 0) return m; bad++; return '[اكتب السعر]'; });
    return { text: out, bad: bad };
  }

  /* نيّة الذكاء فهمها ومصدرها عند localAnswer (توافق/أوردر) ⇐ نفس السؤال بصيغة واضحة */
  function canon(s) { return !s || (s.by !== 'ai' && s.by !== 'learned') ? '' : s.intent === 'compat' && s.product ? 'شو بيركب على ' + s.product + '؟' : s.intent === 'order' && (s.orderNo || s.customer) ? 'وين وصل أوردر ' + (s.orderNo || s.customer) : ''; }
  /* الذكاء مشغول والطلب بوست ⇐ كليشة الشركة بالاسم والسعر الحقيقيين (بلا رصيد) */
  function localPost(p) {
    var pr = Number(p && p.price) || 0;
    return '🧠 الذكاء مشغول هلّق — هي كليشة جاهزة من عنّا، عدّلها متل ما بدّك:<br><div style="border:1.5px dashed #cbd5e1;border-radius:12px;padding:10px;margin-top:6px">احصل من مجموعة ميديا تيك التجارية على العرض:<br>📸 ' + hx(p.name) + '<br>💵 السعر: ' + (pr ? '<b dir="ltr">$' + pr + '</b>' : '[اكتب السعر]') + '<br>📩 للطلب والاستفسار راسلنا<br>الحساب الرسمي بوكالة كانون — ميديا تيك</div>' + FOOT;
  }

  var API = { rules: rules, understand: understand, route: route, resolve: resolve, first: first, skipLocal: skipLocal, validate: validate, guard: guard, priceGuard: priceGuard, word: word, canon: canon, localPost: localPost, wording: false, timeoutMs: 7000, _reset: function () { CACHE = {}; KEYS = []; OFF_UNTIL = 0; } };
  global.GMTBrainRouter = API;
})(window);
