/* ═════════════════════════════════════════════════════════════════════
   gmt-brain-sources.js — مصادر جواب العقل من بيانات النظام الحيّة (BRAIN-D06 · المالك seq 2204
   «كم نيو 2 كومبو عندنا عالطريق» ⇐ الجواب لازم يكون من عنّا بأرقام حقيقية)

   GMTBrainSources.answer(slots, ctx) ⇒ { html, rows, facts, empty } | null
     null  = النيّة مو إلنا (الكفالة · التتبّع · الشرح …) ⇒ الطريق القديم بيكمّل
     empty = دوّرنا وما لقينا (html فيه جواب صريح)
   ctx = { q(db, path), h(escape), role:'admin'|'staff', branchKey }
   GMTBrainSources.fromQuestion(q)  ⇒ slots من الجملة لحالها (بلا ذكاء ولا سياق) أو null
   GMTBrainSources.searchProducts(slots) ⇒ منتجات مطابقة (الأقرب أوّلاً)

   قواعد ثابتة:
   • قراءة بس. الأرقام من القاعدة — ما في رقم من عنّا.
   • «عالطريق» الحقيقي = عمودا ألمانيا والصين بالمنتج. الطرود الأوروبية (gmt_eu_parcels) تفصيل لجزء منه ⇒ ما بينجمعوا مع بعض،
     والطرد اللي وصل ما بينحسب عالطريق — بينكتب لحاله.
   • الكلفة/الأفريج/نواقص المورّد للإدارة بس · الموظّف بيشوف مبيعات وأوردرات فرعه بس.
   ═════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.GMTBrainSources) return;

  /* ── الأسماء اللاتينية المكتوبة بحروف عربية — القائمة الوحيدة (gmt-brain.js purchTerms والموجّه بيقروا منها) ── */
  var ALIAS = {
    'فلاش': 'speedlite', 'فلاشات': 'speedlite', 'الفلاش': 'speedlite', 'فلش': 'speedlite', 'سبيدلايت': 'speedlite', 'كاميرا': 'camera', 'درون': 'dji', 'دروان': 'dji',
    'نيو': 'neo', 'كومبو': 'combo', 'كومبوو': 'combo', 'كمبو': 'combo', 'فلاي': 'fly', 'مور': 'more', 'ميني': 'mini', 'مني': 'mini', 'اير': 'air', 'ايار': 'air', 'إير': 'air',
    'بوكيت': 'pocket', 'بوكت': 'pocket', 'افاتا': 'avata', 'أفاتا': 'avata', 'اڤاتا': 'avata', 'فلب': 'flip', 'فليب': 'flip', 'اوسمو': 'osmo', 'أوسمو': 'osmo', 'اوزمو': 'osmo', 'أوزمو': 'osmo',
    'ماجيك': 'mavic', 'مافيك': 'mavic', 'مافك': 'mavic', 'برو': 'pro', 'الترا': 'ultra', 'بلس': 'plus', 'ماكس': 'max', 'اكشن': 'action', 'أكشن': 'action', 'رونين': 'ronin',
    'كانون': 'canon', 'سوني': 'sony', 'نيكون': 'nikon', 'سيغما': 'sigma', 'سيجما': 'sigma', 'تامرون': 'tamron', 'جودكس': 'godox', 'غودوكس': 'godox', 'جودوكس': 'godox',
    'يونغنو': 'yongnuo', 'يونجنو': 'yongnuo', 'يانجو': 'yongnuo', 'يانغو': 'yongnuo', 'يونغو': 'yongnuo', 'يونجو': 'yongnuo', 'ينجو': 'yongnuo', 'يانغنو': 'yongnuo', 'بويا': 'boya', 'رود': 'rode', 'هوليلاند': 'hollyland', 'انستا': 'insta', 'جوبرو': 'gopro', 'ديجي': 'dji', 'دجي': 'dji',
    'وايرلس': 'wireless', 'وايرليس': 'wireless', 'لاسلكي': 'wireless', 'لاسلكية': 'wireless', 'لاسلكيه': 'wireless'
  };

  /* ── التطبيع ── */
  function norm(s) {
    return String(s == null ? '' : s)
      .replace(/[\u0660-\u0669]/g, function (c) { return c.charCodeAt(0) - 0x660; })
      .replace(/[\u06F0-\u06F9]/g, function (c) { return c.charCodeAt(0) - 0x6F0; })
      .replace(/\u066B/g, '.').replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/([a-z])([A-Z][a-z])/g, '$1 $2').replace(/([A-Z]{2,})([A-Z][a-z])/g, '$1 $2')   /* «DJIAvata» = «DJI Avata» */
      .toLowerCase().replace(/[إأآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ڤ]/g, 'ف').replace(/گ/g, 'ك')
      .replace(/(\d)\.(?=\d)/g, '$1\u0001').replace(/[^a-z0-9\u0600-\u06FF\u0001]+/g, ' ').replace(/[؟،؛٪]/g, ' ').replace(/\u0001/g, '.')
      .replace(/(^|\s)(?:دي جي اي|دي جاي اي|ديجي اي|دي جي|دي جاي)(?=\s|$)/g, '$1dji')
      .replace(/(\d{1,4})\s*(?:اي اكس|اى اكس)(?=\s|$)/g, '$1ex').replace(/(\d{1,4})\s*(?:دي)(?=\s|$)/g, '$1d')   /* (C2585) «700 دي» = 700D */
      .replace(/\s+/g, ' ').trim();
  }
  /* مقاطع النصّ: حروف لاتينية · أرقام · حروف عربية («250d» ⇒ 250 + d · «2250» مقطع واحد فما بيطابق «250») */
  function runs(s) { return String(s || '').match(/\d+(?:\.\d+)?|[a-z]+|[\u0600-\u06FF]+/g) || []; }
  function stem(w) { return w.replace(/^(?:و|ف)?(?:بال|عال|لل|هال|ال)(?=[\u0600-\u06FF]{3,})/, '').replace(/(?:ات|يات|ين|ه)$/, function (m, i) { return i >= 3 ? '' : m; }); }

  /* ── الأنواع: كلمة السؤال ونوع المنتج من نفس الجدول ── */
  var KINDS = [
    ['camera', /^(?:كمر|كمير|كامير|camera|cam$|body$|بودي$)/, 'كاميرات'], ['lens', /^(?:عدس|lens)/, 'عدسات'], ['battery', /^(?:بطار|batter)/, 'بطاريات'],
    ['charger', /^(?:شاحن|شواحن|charger|charging)/, 'شواحن'], ['hood', /^(?:هود|hood)/, 'هودات'], ['cap', /^(?:غطا|اغطي|cap$|caps$)/, 'أغطية'],
    ['case', /^(?:كفر|غلاف|حافظه$|case$|cover$)/, 'كفرات'], ['bag', /^(?:حقيب|حقائب|حقايب|شنط|شنت|شناتي|bag)/, 'حقائب'], ['filter', /^(?:فلتر|فلاتر|filter)/, 'فلاتر'],
    ['protector', /^(?:لزق|لصق|protector|سكرين$)/, 'لزقات حماية'], ['propeller', /^(?:مراوح|مروح|شفرات|propeller)/, 'مراوح'], ['box', /^(?:كرتون|كراتين|علبه$|box$|originalverpackung)/, 'كراتين فارغة'],
    ['flash', /^(?:فلاش|فلش|سبيدلايت|speedlite|flash)/, 'فلاشات'], ['softbox', /^(?:سوفت|softbox|عاكس|عواكس)/, 'سوفت بوكس وعواكس'], ['mic', /^(?:مايك|ميكروفون|ميكرفون|mic$|microphone|wireless$)/, 'مايكات'],
    ['tripod', /^(?:ستاند|ترايبود|ترايبوت|حامل|حوامل|tripod|stand$)/, 'ستاندات وترايبود'], ['memory', /^(?:كرت$|كروت|ذاكر|ميموري|memory)/, 'كروت ذاكرة'], ['gimbal', /^(?:جيمبال|gimbal|ronin|رونين|مثبت)/, 'جيمبالات'],
    ['light', /^(?:اضا(?:ء|ئ|يه)|ضوء$|انار|لايت|ليد$|بانيل|light|led$|panel)/, 'إضاءة'], ['drone', /^(?:درون|دروان|طايره|طائره|drone)/, 'درونات']];
  var KIND_AR = {}; KINDS.forEach(function (k) { KIND_AR[k[0]] = k[2]; });
  var ONE_AR = { camera: 'كاميرا', lens: 'عدسة', battery: 'بطارية', charger: 'شاحن', hood: 'هود', cap: 'غطاء', 'case': 'كفر', bag: 'حقيبة', filter: 'فلتر', flash: 'فلاش', mic: 'مايك', gimbal: 'جيمبال' };
  var MAIN = { camera: 1, lens: 1, drone: 1, flash: 1, gimbal: 1, mic: 1, light: 1 };   /* جهاز أساسي — الباقي ملحقات */
  function kindWord(w) { var x = w.replace(/^(?:و|ف)?(?:بال|عال|لل|هال|ال|ب|ل)(?=[\u0600-\u06FF]{3,})/, ''); for (var i = 0; i < KINDS.length; i++) if (KINDS[i][1].test(w) || KINDS[i][1].test(x)) return KINDS[i][0]; return null; }
  var KIT_RE = /(?:^|\s)(?:مع|و)\s?(?:ال)?عدس\S*/;   /* «250d مع عدسة» = كاميرا مع عدستها، مو «عدسات» */
  function kindOf(q) {
    var n = norm(q), kit = KIT_RE.test(n); if (kit) n = n.replace(KIT_RE, ' ');
    var ws = n.split(' '), k = null; ws.forEach(function (w) { if (!k) k = kindWord(w); });
    return k || (kit ? 'camera' : null);
  }
  /* نوع المنتج: من تصنيفه الحيّ، وإذا عامّ/فاضي من أوّل كلمة نوع باسمه */
  function productKind(p) {
    var name = norm(cleanName(p.name)), head = name.split(' مع ')[0].replace(/(?:^|\s)(?:body only|only)(?=\s|$)/, ' body '), byName = null;
    head.split(' ').forEach(function (w) { w = (runs(w)[0] === undefined ? w : w); if (!byName) byName = kindWord(w) || runs(w).map(kindWord).filter(Boolean)[0] || null; });
    var c = norm([p.category, p.cat_main, p.cat_sub].filter(Boolean).join(' ')) || norm(p.group_name);
    var g = norm(p.group_name);
    if (byName === 'box') return 'box';
    if (/هودات/.test(c)) return 'hood'; if (/كفرات/.test(c)) return 'case'; if (/اغطيه/.test(c)) return 'cap'; if (/حقائب/.test(c)) return 'bag'; if (/كروت ذاكره/.test(c)) return 'memory';
    if (/ملحقات الدرون|اكسسوار|لوازم/.test(c)) return byName && !/^(?:drone|camera|lens)$/.test(byName) ? byName : 'accessory';
    if (/بطاريات|شواحن/.test(c)) return byName === 'charger' ? 'charger' : 'battery';
    if (/فلاتر/.test(c)) return 'filter'; if (/فلاشات/.test(c)) return /براكيت|bracket/.test(name) ? 'accessory' : name.split(' ').some(function (w) { return kindWord(w) === 'tripod'; }) ? 'tripod' : byName === 'softbox' ? 'softbox' : 'flash'; if (/سوفت|عواكس/.test(c)) return 'softbox'; if (/ستاندات|ترايبود/.test(c)) return 'tripod';
    if (/الدرونات|درونات/.test(c)) return 'drone'; if (/العدسات|^عدسات/.test(c)) return 'lens'; if (/الكاميرات|^كاميرات|اوبن بوكس/.test(c)) return 'camera';
    if (/الصوت|مايك/.test(c)) return 'mic'; if (/جيمبال|اوزمو|رونين/.test(c) || /اوزمو ورونين/.test(g)) return 'gimbal'; if (/الاضاءه|ليد|لايت/.test(c)) return 'light';
    if (byName) return byName;
    if (/(?:^|\s)(?:canon|eos|nikon|sony)(?:\s|$).*\d/.test(name) && /(?:^|\s)(?:\d{1,4}d|r\d{1,3}|rp|m\d{2,3}|z\d{1,2}|a\d{1,4})(?:\s|$)/.test(name)) return 'camera';
    if (/(?:^|\s)dji(?:\s|$)/.test(name) && /(?:^|\s)(?:mini|neo|air|avata|flip|mavic)(?:\s|\d|$)/.test(name)) return 'drone';
    return null;
  }

  /* ── كلمات السؤال اللي مو من اسم المنتج ── */
  var STOP = {};
  ('كم قديش قدي اديش يوجد بيوجد توجد عدد عددها عددن كميه الكميه كميات شو ايش هل في فيه في منه منها منو من مع على عال عن الى لل ل ب و يا او ولا سواء اذا لو انا انت انتو نحنا هو هي هاد هاي هيه هنن هالمنتج هذا هذه عنا عندنا عندما عندي عندك عندكن عندكم لنا معنا الكن ' +
   'باقي بقي ضايل ضل موجود موجوده موجودين متوفر متوفره متوفرين مخزون مخزن مستودع محل محلات جرد فرع فروع الفرع قطعه قطع حبه حبات وحده وحدات نوع انواع موديل منتج منتجات منتجاتنا بضاعه شي اشي ' +
   'طريق عالطريق بالطريق جاي جايي جايه جايين جاييه جايينا جاينا جايتنا ناطرين منتظرين ناطر وصل وصلت وصلو وصلوا واصل واصله وصلنا لسا لسه ما ماوصل لساته مشتريات مشترى شحنات شحنه شحن اشترينا اشتريت شرينا شريت مشتري اوروبا اوروبيه اوروبي ' +
   'جمله الجمله بالجمله سعر سعرو سعره سعرها اسعار بكم بقديش حق حقه حقها ثمن بيطلع كلفه كلفته كلفتها كلفنا تكلفه افريج الافريج افرج افريدج افيريج متوسط وسطي معدل average avg price stock تبعنا تبع تبعت تبعيت تبعون تبعات ' +
   'بدي بدنا بدك اعرف تعرف تعرفلي تعرفو بتعرف شوف شوفلي اعطيني عطيني قلي قللي قول خبرني فيك فيني ممكن لوسمحت سمحت طلبت سالتك قصدي قصدك بس فقط طيب طب تمام اوكي ok okay يلا ايوا ايوه اي نعم بعدين ثم حاليا يعني هلق هلا اليوم حاليا الان كلها كلهم كلن كلو كل اجمالي اجمالا بالاجمال مجموع بالمجموع المجموع تماما ارخص الارخص اغلي الاغلي رخيص رخيصه منيح منيحه مبتدي مبتدئ مبتدئين المبتدئين للمبتدئين احسن الاحسن افضل الافضل حلو حلوه تصوير للتصوير باركود الباركود باركوده وفي منو منوي ناطرين ناطر منستنا مستنيين ' +
   'وين وينا وينن باي اي اين كان كانت صار صارت حاله الحاله لحد لازم رح عم بيركب يركب بتركب ركب بيناسب مناسب مناسبه متوافق بالله والله يسلمو شكرا مرحبا اهلا اهلين سلام معلم استاذ please ' +
   'اللي يلي الي شيء اشياء كلشي مجمل المجمل اجمالي مجموع المجموع متوافقه متوافقين موافقه موفقه موافق مستودعنا مستودعكم تجميع التجميع لحقنا جايبين قادم قادمه قادمين').split(' ').forEach(function (w) { w = norm(w); if (w) STOP[w] = 1; });
  /* فروعنا + مواقع العبور — بتنقرا من جدول الأعمدة وقت الجواب؛ هون بس لنشيلها من اسم المنتج */
  var BRANCH_W = ['حلب', 'درعا', 'حمص', 'سرمدا', 'فاخوري', 'كوراني', 'هاني', 'رييسي', 'رئيسي', 'صين', 'المانيا', 'دمشق', 'شام', 'ادلب', 'اعظميه', 'سبيل'];
  /* (BRAIN-F33) «بالمانيا» = ب + المانيا: «ال» من الاسم نفسه ⇒ منجرّب كلّ البادئات مو أطولها بس */
  function branchWord(w) {
    var L = [w, w.replace(/^[وف](?=[\u0600-\u06FF]{3,})/, '')];
    for (var i = 0; i < L.length; i++) { if (BRANCH_W.indexOf(L[i]) >= 0) return L[i]; for (var j = 0; j < PRE.length; j++) if (L[i].indexOf(PRE[j]) === 0 && BRANCH_W.indexOf(L[i].slice(PRE[j].length)) >= 0) return L[i].slice(PRE[j].length); }
    return null;
  }
  var PRE = ['بال', 'عال', 'هال', 'لل', 'ال', 'ب', 'ل', 'ع'];
  function stopWord(w) {
    if (STOP[w]) return true;
    var x = w.replace(/^(?:و|ف)?(?:بال|عال|لل|هال|ال|ب|ل|ع)(?=[\u0600-\u06FF]{2,})/, '');
    if (x !== w && STOP[x]) return true;
    x = w.replace(/^[وف](?=[\u0600-\u06FF]{3,})/, ''); return x !== w && !!STOP[x];   /* «واللي» · «ومنهم» */
  }
  function words(q) {
    var n = norm(q), kit = KIT_RE.test(n); if (kit) n = n.replace(KIT_RE, ' ');
    var out = []; n.split(' ').forEach(function (w) {
      if (!w || branchWord(w) || stopWord(w) || kindWord(w)) return;
      if (/[\u0600-\u06FF]/.test(w)) {
        var x = w.replace(/^(?:و|ف)?(?:بال|عال|لل|هال|ال)(?=[\u0600-\u06FF]{3,})/, ''), y = x.replace(/^[بل](?=[\u0600-\u06FF]{3,})/, '');
        w = al(x) || al(y) || x;
        if (w === 'كي' && out.length && /^\d+$/.test(out[out.length - 1])) w = 'k';       /* «ميني 4 كي» */
        if (/^(?:دي|د)$/.test(w) && out.length && /^\d+$/.test(out[out.length - 1])) w = 'd'; /* «250 دي» */
        if (w.length < 2 && !/[a-z]/.test(w)) return;
      }
      if (/^(?:d|k|s|x|ex|ii|mm)$/.test(w) && out.length && /^\d+$/.test(out[out.length - 1])) { out[out.length - 1] += w; return; }   /* «250 d» = «250d» */
      if (/^[a-z]$/.test(w)) return;
      if (BRAND_W.indexOf(w) >= 0 && out.indexOf(w) >= 0) return;
      out.push(w);
    });
    if (kit) out.push('عدسه');
    return out;
  }
  var ALN = {}; Object.keys(ALIAS).forEach(function (k) { ALN[norm(k)] = ALIAS[k]; });
  function al(w) { return Object.prototype.hasOwnProperty.call(ALN, w) ? ALN[w] : null; }

  /* ── المطابقة ── */
  function hitAt(tok, q, i) {   /* المقطع q بيطابق مقطع المنتج رقم i؟ */
    var t = tok[i]; if (t === q) return true;
    if (/^\d/.test(q) || /^\d/.test(t)) return false;                                      /* الأرقام كلمة كاملة: «2» مو «250» */
    if (/^[a-z]/.test(q)) return /^[a-z]/.test(t) && ((q.length >= 4 && (t.indexOf(q) === 0 || (q.length >= 5 && t.indexOf(q) > 0))) || (t.length >= 4 && q === t + 's'));
    if (!/^[\u0600-\u06FF]/.test(t)) return false;
    if (al(t) && al(t) === q) return true;
    var a = stem(q), b = stem(t); return a === b || (a.length >= 3 && b.indexOf(a) === 0 && b.length - a.length <= 3) || (b.length >= 4 && a.indexOf(b) === 0 && a.length - b.length <= 2);
  }
  function hayRuns(text) { var o = []; runs(norm(text)).forEach(function (r) { o.push(/^[\u0600-\u06FF]/.test(r) ? (al(r) || al(r.replace(/^ال/, '')) || r) : r); }); return o; }
  /* هل كلمة السؤال موجودة: مقاطعها ورا بعض («250d» = 250 ثمّ d) */
  function findTerm(tok, term, from) {
    var rs = runs(term); if (!rs.length) return -1;
    for (var i = from || 0; i + rs.length <= tok.length; i++) { var ok = true; for (var j = 0; j < rs.length && ok; j++) ok = hitAt(tok, rs[j], i + j); if (ok) return i; }
    return -1;
  }
  function hasAll(tok, terms) { return terms.every(function (t) { return findTerm(tok, t) >= 0; }); }
  /* رقم موديل صغير جنب اسمه: «neo 2» ⇒ لازم 2 ورا neo، مو «neo … 2 بطاريات» */
  function adjacent(tok, terms) {
    for (var i = 1; i < terms.length; i++) if (/^\d{1,2}[a-z]?$/.test(terms[i]) && /[a-z]$/.test(terms[i - 1])) {
      if (findTerm(tok, terms[i - 1] + ' ' + terms[i]) < 0) return false;
    }
    return true;
  }
  function cleanName(n) { return String(n == null ? '' : n).replace(/\s*\d+(?:[.,]\d+)?\s*€[\s\S]*$/, '').replace(/\s*\(سعر البائع[\s\S]*$/, '').trim() || String(n || ''); }   /* كلفة الشراء مكتوبة بآخر بعض الأسماء ⇒ ما بتطلع لحدا */
  function normTerms(slots) {
    var t = Array.isArray(slots && slots.terms) ? slots.terms : [];
    if (!t.length && slots && slots.product) t = words(slots.product);
    var o = []; t.forEach(function (x) { var w = norm(x); if (w) w.split(' ').forEach(function (z) { z = al(z) || z; if (/^[a-z]{1,2}$/.test(z) && o.length && /^\d+$/.test(o[o.length - 1])) o[o.length - 1] += z; else o.push(z); }); });
    return o;
  }
  var isModel = function (t) { return /[a-z0-9]/.test(t); };

  /* اسم سلسلة لازم يكون بالاسم نفسه — «اوزمو 360» كان يطلّع Insta360 لأنّ مجموعتها «اوزمو ورونين» وفيها 360 */
  var BRAND_W = ['canon', 'sony', 'nikon', 'sigma', 'tamron', 'godox', 'yongnuo', 'boya', 'rode', 'hollyland', 'insta', 'gopro', 'neewer', 'smallrig'];
  function brandsOf(terms) { return terms.filter(function (t, i) { return BRAND_W.indexOf(t) >= 0 && terms.indexOf(t) === i; }); }
  /* كلمة عربية ما طابقت ولا منتج والسؤال إله نوع أو موديل («الموفقة لكانون») ⇒ منتجاهلها ومنقولها، بدل «ما في منتج» */
  function loosen(all, slots) {
    var terms = normTerms(slots); if (!terms.length || pickProducts(all, slots).length) return slots;
    var keep = terms.filter(function (t) { return isModel(t) || pickProducts(all, { terms: [t] }).length; });
    if (keep.length === terms.length || !(keep.length || slots.kind)) return slots;
    return Object.assign({}, slots, { terms: keep, product: keep.join(' ') || null, dropped: terms.filter(function (t) { return keep.indexOf(t) < 0; }) });
  }
  function dropNote(slots, h) { return slots.dropped && slots.dropped.length ? '<span style="font-size:12px;color:#92400e">ما عرفت كلمة «' + h(slots.dropped.join(' ')) + '» فما حسبتها.</span><br>' : ''; }
  var LINE_W = ['osmo', 'ronin', 'mavic', 'avata', 'pocket', 'neo', 'action'];
  function pickProducts(all, slots) {
    var terms = normTerms(slots), kind = (slots && slots.kind) || null, L = [];
    if (!terms.length && !kind) return L;
    var bs = brandsOf(terms);
    if (bs.length > 1) {   /* «كانون أو يونغنو» ⇒ وحدة منهم بتكفّي */
      var seen = [], O = []; bs.forEach(function (b) { pickProducts(all, { terms: terms.filter(function (t) { return t === b || bs.indexOf(t) < 0; }), kind: kind }).forEach(function (x) { if (seen.indexOf(x.p) < 0) { seen.push(x.p); O.push(x); } }); });
      return O;
    }
    var code = terms.length === 1 && /^\d{6,}$/.test(terms[0]) ? terms[0] : null;
    all.forEach(function (p) {
      if (code) { if (String(p.barcode || '') === code) L.push({ p: p, tier: 0, k: productKind(p) }); return; }
      var nm = hayRuns(cleanName(p.name)), alt = null, tier = -1;
      if (!terms.length || hasAll(nm, terms)) tier = 0;
      else {
        alt = String(p.alt_names || '').split(/[،,\n·|]+/).map(hayRuns);                    /* كلّ اسم بديل لحاله: ما منخلط رقم من اسم مع كلمة من اسم تاني */
        if (alt.some(function (a) { return hasAll(a, terms) && adjacent(a, terms); })) tier = 1;
        else { var mix = nm.concat(['¦'], hayRuns([p.brand, p.group_name, p.category].filter(Boolean).join(' '))); if (terms.some(function (t) { return findTerm(nm, t) >= 0; }) && terms.filter(isModel).every(function (t) { return findTerm(nm, t) >= 0 || !/\d/.test(t); }) && !terms.some(function (t) { return LINE_W.indexOf(t) >= 0 && findTerm(nm, t) < 0; }) && hasAll(mix, terms)) tier = 2; }
      }
      if (tier < 0) return;
      L.push({ p: p, tier: tier, k: productKind(p), adj: tier !== 0 || adjacent(nm, terms) });
    });
    if (L.some(function (x) { return x.tier === 0 && x.adj; })) L = L.filter(function (x) { return x.adj !== false; });
    /* «50mm» = عدسة 50 نفسها، مو زوم آخره 50 («17-50mm») — إلا إذا ما في غيره */
    var foc = terms.filter(function (t) { return /^\d{2,3}mm$/.test(t); });
    if (foc.length === 1 && !terms.some(function (t) { return /^\d+$/.test(t); })) {
      var zoom = new RegExp('\\d\\s*[-–—]\\s*' + parseInt(foc[0], 10) + '(?!\\d)'), FL = L.filter(function (x) { return !zoom.test(String(x.p.name)); });
      if (FL.length) L = FL;
    }
    if (kind) {
      var K = L.filter(function (x) { return x.k === kind; });
      if (!K.length && kind === 'lens') K = L.filter(function (x) { return x.k === 'camera' && /عدس|lens/.test(norm(x.p.name)); });   /* «250d مع عدسة» */
      if (!K.length && kind === 'camera' && !terms.length) K = [];
      if (!K.length && terms.length) K = L.filter(function (x) { return x.k == null; });
      L = K;
    } else {
      /* بلا نوع: الجهاز نفسه أوّلاً. الملحق اللي طابق باسم بديل/تصنيف بس (بطارية «تناسب 250D») ما بيدخل إذا في مطابقة بالاسم */
      if (L.some(function (x) { return x.tier === 0; })) L = L.filter(function (x) { return x.tier === 0 || MAIN[x.k]; });
    }
    return L;
  }

  /* ── قراءة القاعدة ── */
  var COLS = 'id,name,alt_names,barcode,price,wholesale_price,group_name,category,cat_main,cat_sub,brand,min_stock,germany,china';
  async function getCols(c) {
    var a = await c.q('MAIN', 'inv_columns?select=key_name,display_name,is_branch');
    a = Array.isArray(a) ? a : [];
    var T = function (x) { try { if (global.GMTTransit && GMTTransit.is) return GMTTransit.is(x.key_name); } catch (_) {} return /^(germany|china)$/.test(x.key_name); };
    return { all: a, br: a.filter(function (x) { return (x.is_branch === true || x.is_branch === 'true') && !T(x); }) };
  }
  async function getProducts(c, cols) {
    var ks = cols.br.map(function (b) { return b.key_name; }).filter(function (k) { return /^[a-z_0-9]+$/i.test(k); }), sel = COLS + (ks.length ? ',' + ks.join(',') : ''), out = [], bad = false;
    for (var off = 0; off < 20000; off += 1000) {
      var r = await c.q('MAIN', 'products?select=' + sel + '&order=id.asc&limit=1000&offset=' + off);
      if (!Array.isArray(r)) { bad = true; break; }
      out = out.concat(r); if (r.length < 1000) break;
    }
    if (bad && !out.length) { var f = await c.q('MAIN', 'products?select=*&limit=3000'); return Array.isArray(f) ? f : null; }
    return out;
  }
  function ctxOf(ctx) {
    ctx = ctx || {}; var c = { q: ctx.q || defQ, h: ctx.h || esc, role: ctx.role, branchKey: ctx.branchKey };
    if (!c.role) { try { c.role = global.GMTRole && GMTRole.isAdmin && GMTRole.isAdmin() ? 'admin' : 'staff'; } catch (_) { c.role = 'staff'; } }
    if (c.branchKey == null) { try { c.branchKey = (JSON.parse(localStorage.getItem('gmt_session') || 'null') || {}).branch_key || ''; } catch (_) { c.branchKey = ''; } }
    c.admin = c.role === 'admin'; return c;
  }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  async function defQ(dbName, path) {
    var C = global.GMT_CONFIG || {}, d = (global.GMT_DB && global.GMT_DB[dbName]) || (C.DATABASES && C.DATABASES[dbName]) || (global.SUPABASE_URL && global.SUPABASE_KEY ? { url: global.SUPABASE_URL, key: global.SUPABASE_KEY } : null);
    if (!d || !d.url || !d.key) return null;
    try { var r = await fetch(d.url + '/rest/v1/' + path, { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } }); return r.ok ? await r.json() : null; } catch (_) { return null; }
  }
  var num = function (x) { return Number(x) || 0; };
  function foot(t) { return '<br><span style="font-size:11px;color:#526077">⚡ ' + t + ' — بلا استهلاك رصيد</span>'; }
  function label(slots, h) {
    var T0 = normTerms(slots), B0 = brandsOf(T0), t = (B0.length > 1 ? [B0.join(' أو ')].concat(T0.filter(function (x) { return B0.indexOf(x) < 0; })) : T0).map(function (x) { return x === 'عدسه' ? 'مع عدسة' : x; }).join(' '), k = slots && slots.kind;
    return (k && KIND_AR[k] ? KIND_AR[k] : '') + (t ? (k ? ' ' : '') + '«' + h(t) + '»' : '');
  }
  /* الفرع اللي انذكر بالسؤال ⇐ عمود من جدول الأعمدة */
  function findBranch(cols, name) {
    var n = norm(name).replace(/^(?:بال|ال|ب)(?=[\u0600-\u06FF]{3,})/, ''); if (!n) return null;
    return cols.all.filter(function (b) { var d = norm(b.display_name).replace(/^ال/, ''), k = norm(b.key_name); return k === n || d === n || (n.length >= 3 && d.split(' ').some(function (w) { return w.replace(/^ال/, '') === n; })); })[0] || null;
  }

  /* ── الطرود الأوروبية (تفصيل) ── */
  var PST = { bought: 'اشتريت', shipped: 'انبعتت', transit: 'بالطريق', pickup: 'بنقطة الاستلام', delivered: 'سلّمتها الشركة', arrived: 'وصلت', problem: 'مشكلة' };
  async function parcels(c, slots) {
    var a = await c.q('MAIN', 'gmt_eu_parcels?select=title,status,tracking,bought_at,invoice_id,items,source,seller&status=neq.cancelled&order=bought_at.desc&limit=400');
    if (!Array.isArray(a)) return null;
    return pickProducts(a.map(function (r) { return { name: r.title, _r: r }; }), slots).filter(function (x) { return x.k !== 'box' || slots.kind === 'box'; }).map(function (x) { return x.p._r; });
  }
  var openP = function (r) { return r.status !== 'arrived' && r.status !== 'cancelled'; };

  /* كم قطعة بالطرد: من بنوده، وإلا من «× 2» بالعنوان، وإلا وحدة */
  function unitsOf(r) {
    var L = r && r.items; if (typeof L === 'string') try { L = JSON.parse(L); } catch (_) { L = []; }
    var q = (Array.isArray(L) ? L : []).reduce(function (s, i) { return s + num(i && i.qty); }, 0); if (q > 0) return q;
    var m = /[×x]\s*(\d{1,3})(?!\d)/i.exec(String((r && r.title) || '')); return m ? +m[1] : 1;
  }
  function unitSum(L) { return L.reduce(function (s, r) { return s + unitsOf(r); }, 0); }

  /* ══ المخزون والسعر (ومعه العالطريق) ══ */
  async function stock(slots, c) {
    var terms = normTerms(slots), h = c.h, both = slots.status === 'any', price = slots.intent === 'price';
    if (!terms.length && !slots.kind) return { html: '🔎 عن أيّ منتج؟ اكتب اسمه (مثل <b>Mini 4K</b> أو <b>250D</b>) وبقلّك قدّيش بالمخزون وقدّيش عالطريق.' + foot('سؤال ناقص اسم المنتج'), rows: [], facts: {}, empty: true, need: 'product' };
    var cols = await getCols(c), all = await getProducts(c, cols); if (!all) return null;
    slots = loosen(all, slots); terms = normTerms(slots);
    var L = pickProducts(all, slots), near = false, note = '';
    if (!L.length && slots.kind && terms.length) {                                         /* النوع المطلوب مو موجود بس الموديل إلو ملحقات ⇒ منقولها بصراحة */
      var oth = pickProducts(all, { terms: slots.terms, product: slots.product }).filter(function (x) { return x.tier === 0; });   /* بالاسم نفسه بس — «كاميرا سوني» كانت تطلّع بطارية إضاءة */
      if (oth.length) { var o1 = rowsOf(oth, cols); return { html: '❌ ما في <b>' + h(KIND_AR[slots.kind] || slots.kind) + '</b> بهالاسم ' + label({ terms: slots.terms, product: slots.product }, h) + ' بقائمتنا.<br>الموجود بنفس الموديل: ' + o1.slice(0, 5).map(function (r) { return h(r.name) + ' (' + r.total + ')'; }).join(' · ') + foot('من الجرد مباشرةً'), rows: [], facts: { product: label(slots, String), found: 0 }, empty: true }; }
    }
    if (!L.length && !(terms.length === 1 && /^\d+$/.test(terms[0]))) {                     /* غلطة حرف («60ss») ⇒ أقرب اسم — ومنقول إنّه تقريبي */
      /* «Avata 2» مو عنا بس «Avata» عنا ⇒ أقرب شي بنفس العيلة، ومنقولها صراحةً */
      var base = terms.map(function (t) { return t.replace(/^([a-z]{3,})\d{1,2}$/, '$1'); }).filter(function (t) { return !/^\d{1,2}$/.test(t); });
      if (base.some(function (t) { return /[a-z]{3,}/.test(t) && !/^(?:dji|canon|sony|nikon|godox|sigma|tamron|yongnuo|neewer|smallrig|gopro|insta|combo|lens|pro|max|plus|mark)$/.test(t); }) && base.join(' ') !== terms.join(' ')) { L = pickProducts(all, { terms: base, kind: slots.kind }).filter(function (x) { return slots.kind || MAIN[x.k]; }); near = L.length > 0; }
      if (!L.length) try { if (global.GMTSuggest && GMTSuggest.fuzzyProducts) { L = GMTSuggest.fuzzyProducts(all, terms.join(' ')).slice(0, 6).map(function (p) { return { p: p, k: productKind(p) }; }); if (slots.kind) L = L.filter(function (x) { return x.k === slots.kind || x.k == null; }); near = L.length > 0; } } catch (_) {}
    }
    var ps = terms.length ? await parcels(c, slots) : null, open = (ps || []).filter(openP).length, arr = (ps || []).length - open;
    if (!L.length) {
      if (open || arr) return { html: '📦 ' + label(slots, h) + ' مو مسجَّل بقائمة المنتجات، بس لقيته بطرود أوروبا: <b>' + open + '</b> لسا ما وصلت' + (arr ? ' · ' + arr + ' وصلت' : '') + '.' + foot('من الجرد و«شحناتي بأوروبا»'), rows: [], facts: { product: label(slots, String), found: 0, parcels_open: open, parcels_arrived: arr }, empty: false };
      return { html: '❌ ما في منتج بهالاسم ' + label(slots, h) + ' بقائمتنا — جرّب اسم أقصر أو الباركود.' + foot('من الجرد مباشرةً'), rows: [], facts: { product: label(slots, String), found: 0 }, empty: true };
    }
    var bw = slots.branch ? findBranch(cols, slots.branch) : null, trB = null;
    if (slots.branch && !bw) note = '⚠️ ما عرفت أيّ فرع قصدك بـ«' + h(slots.branch) + '» — هاي الكمّيات على كلّ الفروع.<br>';
    if (bw && /^(germany|china)$/.test(bw.key_name)) { trB = bw; bw = null; }
    var R = rowsOf(L, cols, bw);
    var main = R.filter(function (r) { return MAIN[r.kind] || r.kind == null; }), acc = [];
    if (!slots.kind && main.length && main.length < R.length) { acc = R.filter(function (r) { return main.indexOf(r) < 0; }); R = main; }
    var tot = R.reduce(function (s, r) { return s + r.total; }, 0), way = R.reduce(function (s, r) { return s + r.onWay; }, 0), inB = bw ? R.reduce(function (s, r) { return s + r.here; }, 0) : null;
    if (slots.sort) {
      var P1 = R.filter(function (r) { return r.price > 0 && (bw ? r.here : r.total) > 0; }).sort(function (a, b) { return slots.sort === 'asc' ? a.price - b.price : b.price - a.price; });
      if (P1.length) { R = P1.slice(0, 5); way = 0; note += (slots.sort === 'asc' ? '⬇️ الأرخص' : '⬆️ الأغلى') + ' من المتوفّر:<br>'; tot = R.reduce(function (s, r) { return s + r.total; }, 0); }
    }
    var max = 6, more = R.length > max ? R.length - max : 0, html = dropNote(slots, h) + note;
    if (near) html += '🔎 ما لقيت ' + label(slots, h) + ' بالاسم نفسه — أقرب شي:<br>';
    if (R.length > 1 && !near && !slots.sort) html += '📦 <b>' + label(slots, h) + '</b>: ' + (bw ? 'بـ' + h(bw.display_name) + ' <b>' + inB + '</b> · ' : '') + 'بالمخزون <b>' + tot + '</b>' + (way || both ? ' · عالطريق <b>' + way + '</b>' : '') + ' (' + R.length + ' موديل)<br><br>';
    html += R.slice(0, max).map(function (r) {
      var o = '<b>' + h(r.name) + '</b>';
      if (price || slots.showPrice !== false) o += r.price > 0 ? ' — السعر <b dir="ltr">$' + r.price + '</b>' + (c.admin && r.wholesale > 0 ? ' · الجملة $' + r.wholesale : '') : ' — <span style="color:#92400e">بلا سعر</span>';
      if (bw) o += '<br>بـ' + h(bw.display_name) + ' <b>' + r.here + '</b>' + (r.here ? '' : ' (ما في عندو)');
      o += '<br>المجموع <b>' + r.total + '</b>' + (r.parts.length ? ' · ' + r.parts.map(function (x) { return h(x[0]) + ' ' + x[1]; }).join(' · ') : ' · موجود بالقائمة بس الكمّية 0');
      if (r.onWay) o += '<br>🚚 بالطريق: ' + wayTxt(r); else if (both || trB) o += '<br>🚚 ما في شي منه عالطريق';
      return o;
    }).join('<br><br>') + (more ? '<br><br>… و' + more + ' منتج كمان بنفس الاسم — اكتب الاسم أدقّ' : '');
    if (acc.length) html += '<br><br>🧩 ملحقات لنفس الموديل: ' + acc.slice(0, 5).map(function (r) { return h(r.name) + ' (' + r.total + (r.onWay ? ' · عالطريق ' + r.onWay : '') + ')'; }).join(' · ') + (acc.length > 5 ? ' … و' + (acc.length - 5) + ' كمان' : '');
    if (ps && ps.length && (both || !way) && open) html += '<br>📦 طرود أوروبا: <b>' + open + '</b> لسّا بالبريد';
    return { html: html + foot('جواب فوريّ من بيانات النظام'), rows: R.concat(acc), empty: false,
      facts: { product: label(slots, String), found: R.length, stock_total: tot, on_way: way, branch: bw ? bw.display_name : null, branch_qty: inB, near: near, parcels_open: ps ? open : null, parcels_arrived: ps ? arr : null, items: R.slice(0, max).map(function (r) { return { name: r.name, stock: r.total, on_way: r.onWay, price: r.price }; }) } };
  }
  function wayTxt(r) { return (r.china ? 'الصين ' + r.china : '') + (r.china && r.germany ? ' · ' : '') + (r.germany ? 'ألمانيا ' + r.germany : ''); }
  function rowsOf(L, cols, bw) {
    return L.map(function (x) {
      var p = x.p, parts = cols.br.map(function (b) { return [b.display_name || b.key_name, num(p[b.key_name])]; }), t = parts.reduce(function (s, a) { return s + a[1]; }, 0);
      return { id: p.id, name: cleanName(p.name), barcode: p.barcode || '', price: num(p.price), wholesale: num(p.wholesale_price), kind: x.k || null, tier: x.tier, total: t, parts: parts.filter(function (a) { return a[1]; }), here: bw ? num(p[bw.key_name]) : 0, china: num(p.china), germany: num(p.germany), onWay: num(p.china) + num(p.germany) };
    }).sort(function (a, b) { return ((b.kind == null || MAIN[b.kind]) ? 1 : 0) - ((a.kind == null || MAIN[a.kind]) ? 1 : 0) || (b.here > 0) - (a.here > 0) || (b.total > 0) - (a.total > 0) || (b.onWay > 0) - (a.onWay > 0) || a.tier - b.tier || a.name.length - b.name.length; });
  }

  /* ══ عالطريق / المشتريات ══ */
  async function inbound(slots, c) {
    var terms = normTerms(slots), h = c.h, has = terms.length || slots.kind, road = !slots.status || slots.status === 'on_way';
    var cols = await getCols(c), all = await getProducts(c, cols); if (!all) return null;
    slots = loosen(all, slots); terms = normTerms(slots); has = terms.length || slots.kind;
    var R = rowsOf(has ? pickProducts(all, slots) : all.map(function (p) { return { p: p, k: null }; }), cols).filter(function (r) { return r.onWay > 0; });
    if (has && !slots.kind && R.some(function (r) { return MAIN[r.kind] || r.kind == null; })) R = R.filter(function (r) { return MAIN[r.kind] || r.kind == null; });
    R.sort(function (a, b) { return b.onWay - a.onWay; });
    var P = has ? await parcels(c, slots) : ((await c.q('MAIN', 'gmt_eu_parcels?select=title,status,tracking,bought_at,invoice_id,items&status=neq.cancelled&order=bought_at.desc&limit=400')) || []);
    P = Array.isArray(P) ? P : [];
    var trB = slots.branch ? findBranch(cols, slots.branch) : null, only = trB && /^(germany|china)$/.test(trB.key_name) ? trB.key_name : null;
    if (only) R = R.filter(function (r) { return r[only] > 0; });
    var sum = function (k) { return R.reduce(function (s, r) { return s + r[k]; }, 0); }, way = only ? sum(only) : sum('onWay'), open = P.filter(openP), arr = P.length - open.length;
    var facts = { product: has ? label(slots, String) : null, on_way: way, china: only === 'germany' ? 0 : sum('china'), germany: only === 'china' ? 0 : sum('germany'), parcels_open: open.length, parcels_arrived: arr, items: R.slice(0, 6).map(function (r) { return { name: r.name, on_way: r.onWay }; }) };
    var src = foot('من الجرد (ألمانيا/الصين) و«شحناتي بأوروبا» مباشرةً');
    /* «بالمشتريات/بالشحنات» (مو عالطريق): الطرود بكلّ حالاتها */
    if (!road && has && P.length) {
      var want = slots.status === 'arrived' ? P.filter(function (r) { return !openP(r); }) : slots.status === 'bought' ? P : P;
      var by = {}, trk = {}; want.forEach(function (r) { by[r.status] = (by[r.status] || 0) + 1; if (r.tracking) trk[r.tracking] = 1; });
      return { rows: want, facts: facts, empty: !want.length, html: '🛒 <b>' + unitSum(want) + ' قطعة</b> بالشحنات الأوروبية تخصّ ' + label(slots, h) + (want.length ? ' (' + Object.keys(by).map(function (k) { return (PST[k] || k) + ' ' + by[k]; }).join(' · ') + ')' : '') +
        (want.length && Object.keys(trk).length < want.length ? ' <span style="font-size:11px;color:#92400e">— ' + Object.keys(trk).length + ' أرقام تتبّع مختلفة بس (ممكن طردين بنفس الرقم)</span>' : '') + '<br>' + plist(want, h, c) + (way ? '<br>🚚 وبالجرد عالطريق إلنا: <b>' + way + '</b> (' + wayTxt({ china: facts.china, germany: facts.germany }) + ')' : '') + src };
    }
    if (!way && !open.length && !arr) {
      if (!has) return { html: '🚚 ما في شي عالطريق هلّق.' + src, rows: [], facts: facts, empty: false };
      var known = pickProducts(all, slots); if (!known.length) return { html: '❌ ما في منتج بهالاسم ' + label(slots, h) + ' لا بالجرد ولا بالشحنات — جرّب اسم أقصر.' + src, rows: [], facts: Object.assign(facts, { found: 0 }), empty: true };
      var kr = rowsOf(known, cols), st = kr.reduce(function (s, r) { return s + r.total; }, 0);
      return { html: '🚚 ما في شي من ' + label(slots, h) + ' عالطريق هلّق. بالمخزون عنّا <b>' + st + '</b>.' + src, rows: kr, facts: Object.assign(facts, { stock_total: st }), empty: false };
    }
    var html;
    if (way) {
      html = '🚚 <b>' + way + ' قطعة</b> ' + (has ? 'من ' + label(slots, h) + ' ' : '') + '<b>على الطريق</b> (' + wayTxt({ china: facts.china, germany: facts.germany }) + ')' + (has ? '' : ' من ' + R.length + ' منتج') + '<br>' +
        R.slice(0, 8).map(function (r) { return '• <b>' + h(r.name) + '</b> — ' + wayTxt(r) + (r.total ? ' · بالمخزون ' + r.total : ''); }).join('<br>') + (R.length > 8 ? '<br>… و' + (R.length - 8) + ' منتج كمان' : '');
      var inv = await openInvoices(c);
      if (inv && c.admin) html += invLines(inv, R, h);
      /* (C2585) الطرد الواصل لمستودع التجميع بأوروبا لسّا عالطريق لسوريا — منعدّ بس طرود الفواتير اللي ما انستلمت */
      var openIds = {}; (inv || []).forEach(function (i) { openIds[i.id] = 1; });
      var mine = P.filter(function (r) { return openP(r) || !r.invoice_id || !!openIds[r.invoice_id]; });
      if (mine.length && only !== 'china') html = stages(mine, R, slots, h, facts) + html.replace(/^🚚 /, '📋 حسب المنتج: ');
    } else if (open.length) {
      html = '🛒 <b>' + unitSum(open) + ' قطعة</b> <b>على الطريق</b> (لسا ما وصلت) بالشحنات الأوروبية' + (has ? ' من ' + label(slots, h) : '') + (arr ? ' — ومجموع ما اشتريناه منه ' + P.length + ' (منها ' + arr + ' وصلت)' : '') + '<br>' + plist(open, h, c);
    } else html = '🚚 ما في شي من ' + label(slots, h) + ' عالطريق هلّق — ' + arr + ' اشتريناها من أوروبا ووصلت.';
    return { html: dropNote(slots, h) + html + src, rows: way ? R : open, facts: facts, empty: false };
  }
  /* (BRAIN-F33 · seq 2707) وين صارت القطع: بالبريد · انشروا ولسّا ما انشحنوا · بمستودع التجميع — والمطلوب بالسؤال (part) هو العنوان */
  function stages(mine, R, slots, h, facts) {
    var hub = unitSum(mine.filter(function (r) { return !openP(r); })), buy = unitSum(mine.filter(function (r) { return r.status === 'bought'; })), post = unitSum(mine.filter(function (r) { return openP(r) && r.status !== 'bought'; }));
    var ger = R.reduce(function (s, r) { return s + r.germany; }, 0), all = hub + buy + post, who = label(slots, h), p = slots.part;
    facts.stage_post = post; facts.stage_bought = buy; facts.stage_hub = hub; facts.stage_total = all;
    var N = function (n) { return '<b>' + n + '</b>'; };
    return (p === 'pending' ? '📦 لسّا ما وصل مستودع التجميع بأوروبا: ' + N(post + buy) + ' قطعة' + (who ? ' من ' + who : '') : p === 'hub' ? '📦 وصل مستودع التجميع بأوروبا: ' + N(hub) + ' قطعة' + (who ? ' من ' + who : '') : '📦 من أوروبا: ' + N(all) + ' قطعة' + (who ? ' ' + who : '')) + '<br>' +
      '• بالبريد لعند مستودع التجميع: ' + N(post) + '<br>' + (buy ? '• انشروا ولسّا البائع ما شحنهم: ' + N(buy) + '<br>' : '') + '• واصلين مستودع التجميع وناطرين سوريا: ' + N(hub) + '<br>' + (p === 'pending' || p === 'hub' ? '• المجموع: ' + N(all) + '<br>' : '') +
      (ger !== all ? '<span style="font-size:12px;color:#92400e">بالجرد مكتوب ' + ger + ' من ألمانيا، والطرود المسجّلة فيها ' + all + '.</span><br>' : '') + '<br>';
  }
  /* (C2585) فواتير الاستيراد اللي لسّا ما انستلمت بسوريا (مختومة أو عم تتجمّع) */
  async function openInvoices(c) {
    var a = await c.q('MAIN', 'import_log?select=id,inv_number,inv_type,sealed_at,items_snapshot&status=eq.transit&inv_type=in.(germany,china)&order=id.asc&limit=100');
    return Array.isArray(a) ? a : null;
  }
  function invQty(i, ids) {
    var L = i.items_snapshot; if (typeof L === 'string') { try { L = JSON.parse(L); } catch (_) { L = []; } }
    return (Array.isArray(L) ? L : []).reduce(function (s, l) { return s + (l && ids[String(l.id)] ? num(l.qty) : 0); }, 0);
  }
  function invLines(inv, R, h) {
    var ids = {}; R.forEach(function (r) { ids[String(r.id)] = 1; });
    var L = inv.map(function (i) { var q = invQty(i, ids); return q ? '• فاتورة <b dir="ltr">' + h(i.inv_number || '#' + i.id) + '</b> (' + (i.inv_type === 'china' ? 'الصين' : 'أوروبا') + (i.sealed_at ? ' · مختومة' : ' · لسّا مفتوحة') + '): <b>' + q + '</b>' : ''; }).filter(Boolean);
    return L.length ? '<br>🧾 حسب الفاتورة:<br>' + L.join('<br>') : '';
  }
  function plist(a, h, c) { return a.slice(0, 6).map(function (r) { return '• ' + h(cleanName(r.title)) + ' — ' + (PST[r.status] || h(r.status)) + (c.admin ? ' · ' + h(String(r.bought_at || '').slice(0, 10)) + (r.tracking ? '' : ' · <i>بلا رقم تتبّع</i>') : ''); }).join('<br>') + (a.length > 6 ? '<br>… و' + (a.length - 6) + ' كمان' : ''); }

  /* الاسم بالقاعدة ممكن ينكتب ة/ه · أ/ا · ى/ي — «_» بـilike = أيّ حرف واحد */
  function like(w) { return encodeURIComponent(String(w).replace(/[%_\\]/g, '').replace(/[اأإآهةيىئ]/g, '_')); }
  /* ══ الأوردرات ══ */
  var OST = { pending: 'قيد التجهيز', prepared: 'محضّرة', shipped: 'بالطريق', delivered: 'بانتظار التحصيل', completed: 'تم التحصيل', returned: 'مرتجع' };
  async function order(slots, c) {
    var h = c.h, enc = encodeURIComponent, no = String(slots.orderNo || '').trim();
    /* (BRAIN-Y10) «أوردر سامر انشحن» · «افتح أوردر سامر»: كلمة الحالة والأمر مو من اسم الزبون */
    var who = String(slots.customer || '').replace(/(^|\s)(?:انشحنت?|وصلت?|تسلّ?مت?|انسلمت?|استلمت?|انلغى|انلغي|انلغت|التغى|التغت|رجعت?|افتحلي|افتح|فرجيني|ورجيني|اعرض)(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
    if (!who && !no) return null;
    var near = false;
    var SEL = 'gmt_orders?select=id,name,phone,status,shipping_company,tracking_number,created_at,branch,order_number,is_deleted&', END = '&order=created_at.desc&limit=20', rows = null;
    var clean = function (x) { return x.replace(/[*(),."\\]/g, ' ').trim(); };
    if (!no && /^\+?\d[\d\s-]{3,}$/.test(norm(who))) no = norm(who);
    no = clean(norm(no)).replace(/\s+/g, no && /[a-z]/i.test(no) ? '-' : ''); who = clean(who);
    if (no) rows = await c.q('MAIN', SEL + 'or=(phone.ilike.*' + enc(no) + '*,tracking_number.ilike.*' + enc(no) + '*,order_number.ilike.*' + enc(no) + '*)' + END);
    else {
      rows = await c.q('MAIN', SEL + 'name=ilike.*' + who.split(/\s+/).map(like).join('*') + '*' + END);
      if (Array.isArray(rows) && !rows.length && /\s/.test(who)) { near = true; rows = await c.q('MAIN', SEL + 'name=ilike.*' + like(who.split(/\s+/).sort(function (a, b) { return b.length - a.length; })[0]) + '*' + END); }
    }
    if (!Array.isArray(rows)) return null;
    rows = rows.filter(function (o) { return o.is_deleted !== true; });
    var mine = '';
    if (!c.admin) { var cols = await getCols(c), me = cols.all.filter(function (b) { return b.key_name === c.branchKey; })[0]; mine = me ? me.display_name : ''; rows = rows.filter(function (o) { return o.branch && (o.branch === mine || o.branch === c.branchKey); }); }
    if (!rows.length) return { html: '📦 ما لقيت أوردر باسم/رقم «' + h(no || who) + '»' + (c.admin ? '' : ' بفرعك') + '. جرّب رقم الهاتف أو رقم التتبّع.' + foot('من الأوردرات مباشرةً'), rows: [], facts: { found: 0 }, empty: true };
    var top = rows.slice(0, 4);
    return { rows: top, empty: false, facts: { found: rows.length, near: near, orders: top.map(function (o) { return { status: OST[o.status] || o.status, company: o.shipping_company || null }; }) },
      html: (near ? '🔎 ما في أوردر باسم «' + h(who) + '» بالكامل — أقرب الأسماء:<br>' : '') + top.map(function (o) { return '<b>' + h(o.name) + '</b> · ' + h(OST[o.status] || o.status || '—') + (o.shipping_company ? ' · ' + h(o.shipping_company) : '') + (o.tracking_number ? ' · رقم التتبّع <b dir="ltr">' + h(o.tracking_number) + '</b>' : '') + ' · ' + new Date(o.created_at).toLocaleDateString('ar-SY') + (o.id != null ? ' · <a href="orders.html?order=' + enc(o.id) + '" style="font-weight:900;color:#1f348f">افتحه</a>' : ''); }).join('<br>') + (rows.length > 4 ? '<br>… و' + (rows.length - 4) + ' كمان' : '') + foot('من الأوردرات مباشرةً') };
  }

  /* ══ مبيعات اليوم ══ */
  async function sales(slots, c) {
    if (!c.admin && !c.branchKey) return { html: '🔒 ما قدرت أعرف فرعك — ادخل بحسابك وارجع اسألني.' + foot('من فواتير اليوم'), rows: [], facts: {}, empty: true };
    var d = new Date(); d.setHours(0, 0, 0, 0);
    var bk = c.admin ? '' : c.branchKey, nm = '';
    if (c.admin && slots.branch) { var b = findBranch(await getCols(c), slots.branch); if (b) { bk = b.key_name; nm = b.display_name; } }
    var inv = await c.q('MAIN', 'invoices?select=total,branch_key,customer_name&created_at=gte.' + encodeURIComponent(d.toISOString()) + (bk ? '&branch_key=eq.' + encodeURIComponent(bk) : '') + '&limit=3000');
    if (!Array.isArray(inv)) return null;
    inv = inv.filter(function (r) { return String(r.customer_name || '').indexOf('[تدريب]') !== 0; });
    var sum = inv.reduce(function (s, r) { return s + num(r.total); }, 0);
    return { rows: inv, empty: false, facts: { today_total: Math.round(sum * 100) / 100, invoices: inv.length, branch: nm || null },
      html: (c.admin ? (nm ? 'مبيعات اليوم بـ' + c.h(nm) : 'مبيعات اليوم في كل الفروع') : 'مبيعات فرعك اليوم') + ': <b dir="ltr">$' + sum.toFixed(2) + '</b> · ' + inv.length + ' فاتورة' + foot('من فواتير اليوم مباشرةً') };
  }

  /* ══ النواقص (الحدّ الأدنى) · نواقص فرع معلّقة · نواقص مورّد ══ */
  async function shortage(slots, c) {
    var h = c.h, who = String(slots.supplier || slots.branch || '').trim(), cols = await getCols(c);
    if (who) return shortageOf(who, c, cols);
    var rows = await c.q('MAIN', 'products?select=*&min_stock=gt.0&limit=3000'); if (!Array.isArray(rows)) return null;
    var brs = cols.all.filter(function (b) { return b.is_branch === true || b.is_branch === 'true'; });
    var low = lowOf(rows, brs);
    if (!low.length) return { html: '✅ ما في منتج تحت حدّه الأدنى هلّق (من ' + rows.length + ' منتج إلو حدّ أدنى).' + foot('من الجرد مباشرةً'), rows: [], facts: { low: 0 }, empty: false };
    var zero = low.filter(function (x) { return x.t <= 0; }).length;
    return { rows: low, empty: false, facts: { low: low.length, zero: zero }, html: '📉 <b>' + low.length + ' منتج تحت حدّه الأدنى</b> (منهم ' + zero + ' خلصان تماماً):<br>' + lowList(low, h) + '<br>📋 التفصيل وخطّة الشراء: <a href="ما_يجب_شراؤه.html" style="font-weight:900">ما يجب شراؤه</a>' + foot('من الجرد مباشرةً (الحدّ الأدنى مقابل مجموع الفروع)') };
  }
  function lowOf(rows, brs) { return rows.map(function (p) { return { p: p, t: brs.reduce(function (s, b) { return s + num(p[b.key_name]); }, 0), m: num(p.min_stock) }; }).filter(function (x) { return x.t <= x.m; }).sort(function (a, b) { return (a.t - a.m) - (b.t - b.m); }); }
  function lowList(low, h) { return low.slice(0, 10).map(function (x) { return '• <b>' + h(cleanName(x.p.name)) + '</b> — عندنا ' + x.t + ' · الحدّ ' + x.m; }).join('<br>') + (low.length > 10 ? '<br>… و' + (low.length - 10) + ' كمان' : ''); }
  async function shortageOf(who, c, cols) {
    var h = c.h, n = norm(who), hit = function (s) { return s != null && (' ' + norm(s).replace(/(^|\s)ال/g, '$1') + ' ').indexOf(' ' + n.replace(/^ال/, '') + ' ') >= 0; };
    var brHit = cols.all.filter(function (b) { return hit(b.display_name); });
    if (!c.admin && !brHit.some(function (b) { return b.key_name === c.branchKey; })) return { html: '🔒 نواقص الفروع التانية والمورّدين للإدارة بس.' + foot('صلاحيات'), rows: [], facts: { denied: true }, empty: false };
    /* ① «فاتورة نواقص» معلّقة على الفرع (seq B1034): بضاعة استلمها وما رجعت */
    var html = '', facts = { who: who }, out = [];
    var tr = await c.q('MAIN', 'branch_stock_transfers?select=id,transfer_number,from_branch,from_branch_name,title&status=eq.shortage&order=created_at.desc&limit=100');
    var off = !Array.isArray(tr);   /* القاعدة ما ردّت ⇒ ما منقول «ما لقيت» */
    tr = (off ? [] : tr).filter(function (t) { return (c.admin || t.from_branch === c.branchKey) && (hit(t.from_branch_name) || hit(t.title) || brHit.some(function (b) { return b.key_name === t.from_branch; })); });
    if (tr.length) {
      var it = await c.q('MAIN', 'stock_transfer_items?select=transfer_id,product_name,qty&transfer_id=in.(' + tr.map(function (t) { return t.id; }).join(',') + ')&limit=2000'); if (!Array.isArray(it)) return null;
      var pcs = it.reduce(function (s, x) { return s + num(x.qty); }, 0); facts.pending_items = it.length; facts.pending_pieces = pcs; out = it.slice().sort(function (a, b) { return num(b.qty) - num(a.qty); });
      html = '🟠 <b>نواقص ' + h(who) + ' المعلّقة: ' + pcs + ' قطعة</b> من ' + it.length + ' صنف (' + tr.map(function (t) { return h(t.transfer_number || '—') + (t.from_branch_name ? ' · ' + h(t.from_branch_name) : ''); }).join(' ، ') + '):<br>' +
        out.slice(0, 8).map(function (x) { return '• ' + h(cleanName(x.product_name)) + ' — ' + num(x.qty); }).join('<br>') + (it.length > 8 ? '<br>… و' + (it.length - 8) + ' كمان' : '') + '<br>📋 التفصيل: <a href="inventory.html?tab=transfers" style="font-weight:900">فواتير النقل</a>' + (c.admin ? ' · <a href="أداة_التسويات.html" style="font-weight:900">أداة التسويات</a>' : '');
    }
    /* ② مورّد بهالاسم: منتجاته اللي تحت الحدّ الأدنى */
    if (c.admin) {
      var hist = await c.q('MAIN', 'v_product_purchase_history?select=product_id,supplier&supplier=ilike.*' + who.replace(/[*(),"]/g, ' ').trim().split(/\s+/).map(like).join('*') + '*&limit=5000');
      if (!Array.isArray(hist)) off = true;
      var ids = {}; (Array.isArray(hist) ? hist : []).forEach(function (r) { if (r.product_id) ids[r.product_id] = 1; });
      if (Object.keys(ids).length) {
        var rows = await c.q('MAIN', 'products?select=*&min_stock=gt.0&limit=3000'), low = lowOf((Array.isArray(rows) ? rows : []).filter(function (p) { return ids[p.id]; }), cols.all.filter(function (b) { return b.is_branch === true || b.is_branch === 'true'; }));
        facts.supplier_products = Object.keys(ids).length; facts.low = low.length; if (!out.length) out = low;
        html += (html ? '<br><br>' : '') + '📉 من منتجات المورّد «' + h(who) + '» (' + Object.keys(ids).length + ' منتج): ' + (low.length ? '<b>' + low.length + ' تحت حدّها الأدنى</b>:<br>' + lowList(low, h) : '✅ ما في شي تحت الحدّ الأدنى') + '<br>📋 خطّة الشراء: <a href="ما_يجب_شراؤه.html" style="font-weight:900">ما يجب شراؤه</a>';
      }
    }
    if (!html && off) return null;
    if (!html) return brHit.length ? { html: '✅ ما في نواقص معلّقة على «' + h(who) + '» هلّق.' + foot('من فواتير النقل مباشرةً'), rows: [], facts: Object.assign(facts, { pending_pieces: 0 }), empty: false }
      : { html: '❌ ما لقيت فرع ولا مورّد باسم «' + h(who) + '».' + foot('من فواتير النقل والمشتريات'), rows: [], facts: facts, empty: true };
    return { html: html + foot('من فواتير النقل والمشتريات مباشرةً'), rows: out, facts: facts, empty: false };
  }

  /* ══ الأفريج (متوسّط الكلفة) — نفس مصدر الموازنة v_product_avg_cost (PUR-D01) · للإدارة بس ══ */
  async function average(slots, c) {
    var h = c.h;
    if (!c.admin) return { html: '🔒 الأفريج والكلفة للإدارة بس.' + foot('صلاحيات'), rows: [], facts: { denied: true }, empty: false };
    var A = await c.q('MAIN', 'v_product_avg_cost?select=product_id,buys,qty,avg_cost,min_cost,max_cost,last_cost,last_at&limit=5000'); if (!Array.isArray(A)) return null;
    if (!normTerms(slots).length && !slots.kind) return { html: '✅ إي بعرفه: الأفريج (متوسّط الكلفة الواصلة، مرجَّح بالكمّية من فواتير الشراء) محسوب لـ<b>' + A.length + ' منتج</b>.<br>اكتبلي اسم المنتج، مثل «أفريج 250d».' + foot('نفس رقم الموازنة'), rows: [], facts: { products_with_average: A.length }, empty: false };
    var cols = await getCols(c), all = await getProducts(c, cols); if (!all) return null;
    var R = rowsOf(pickProducts(all, slots), cols), by = {}; A.forEach(function (a) { by[a.product_id] = a; });
    if (!R.length) return { html: '❌ ما في منتج بهالاسم ' + label(slots, h) + ' بقائمتنا.' + foot('من الجرد مباشرةً'), rows: [], facts: { found: 0 }, empty: true };
    var f2 = function (x) { return '<b dir="ltr">$' + (Math.round(num(x) * 100) / 100) + '</b>'; }, W = R.filter(function (r) { return by[r.id]; }), N = R.length - W.length;
    return { rows: W, empty: false, facts: { found: R.length, items: W.slice(0, 6).map(function (r) { return { name: r.name, avg_cost: num(by[r.id].avg_cost), last_cost: num(by[r.id].last_cost) }; }) },
      html: (W.length ? W.slice(0, 6).map(function (r) { var a = by[r.id]; return '<b>' + h(r.name) + '</b><br>الأفريج ' + f2(a.avg_cost) + ' · آخر شراء ' + f2(a.last_cost) + (num(a.buys) > 1 ? ' · بين ' + f2(a.min_cost) + ' و' + f2(a.max_cost) : '') + ' · ' + num(a.qty) + ' قطعة بـ' + num(a.buys) + ' مرّة شراء'; }).join('<br><br>') + (W.length > 6 ? '<br>… و' + (W.length - 6) + ' كمان' : '') : 'ما في فواتير شراء محسوب منها أفريج لـ' + label(slots, h) + '.') +
        (W.length && N ? '<br><span style="font-size:12px;color:#475569">' + N + ' منتج بنفس الاسم بلا أفريج (ما إلو فاتورة شراء)</span>' : '') + foot('نفس رقم الموازنة (متوسّط الكلفة الواصلة)') };
  }

  /* ══ (seq 2741) من وين اشتريناه: المورّد من فواتير الشراء + البائع من شحنات أوروبا — للإدارة بس ══ */
  function dayOf(x) { return String(x || '').slice(0, 10).split('-').reverse().join('/').replace(/\b0(\d)/g, '$1'); }
  async function source(slots, c) {
    var h = c.h;
    if (!c.admin) return { html: '🔒 مصدر الشراء والمورّد للإدارة بس.' + foot('صلاحيات'), rows: [], facts: { denied: true }, empty: false };
    var cols = await getCols(c), all = await getProducts(c, cols); if (!all) return null;
    var K = pickProducts(all, slots), bad = false;
    if (!K.length && slots.kind && normTerms(slots).length) K = pickProducts(all, { terms: slots.terms });   /* «STAND FOR Ring Light»: النوع ملتبس ⇐ الاسم لحاله */
    var R = rowsOf(K, cols), T = R.slice(0, 5);
    var P = await parcels(c, slots) || [];
    if (!R.length && !P.length) return { html: '❌ ما في منتج بهالاسم ' + label(slots, h) + ' بقائمتنا ولا بشحنات أوروبا.' + foot('من الجرد مباشرةً'), rows: [], facts: { found: 0 }, empty: true };
    var out = await Promise.all(T.map(async function (r) {
      var L = await c.q('MAIN', 'import_log?select=inv_number,supplier,inv_date,created_at,status,items_snapshot&items_snapshot=cs.' + encodeURIComponent(JSON.stringify([{ id: r.id }])) + '&order=created_at.desc&limit=100');
      if (!Array.isArray(L)) { bad = true; return ''; }
      var by = {}, ord = [];
      L.forEach(function (v) {
        var its = (v.items_snapshot || []).filter(function (x) { return x && String(x.id) === String(r.id); }), q = its.reduce(function (s, x) { return s + num(x.qty); }, 0), k = String(v.supplier || '').trim() || 'بلا اسم مورّد';
        if (!by[k]) { by[k] = { q: 0, inv: [] }; ord.push(k); }
        by[k].q += q; by[k].inv.push({ n: v.inv_number, d: dayOf(v.inv_date || v.created_at), q: q, p: its.length ? num(its[0].unit_price) : 0, way: v.status === 'transit' });
      });
      return '<b>' + h(r.name) + '</b><br>' + (ord.length ? ord.map(function (k) {
        var b = by[k]; return '🏪 من <b>' + h(k) + '</b> — ' + b.q + ' قطعة بـ' + b.inv.length + (b.inv.length === 1 ? ' فاتورة' : ' فواتير') + b.inv.slice(0, 5).map(function (i) {
          return '<br>&nbsp;&nbsp;🧾 <bdi>' + h(i.n || 'بلا رقم') + '</bdi> · ' + h(i.d) + ' · ' + i.q + ' قطعة' + (i.p ? ' × <bdi>$' + (Math.round(i.p * 100) / 100) + '</bdi>' : '') + (i.way ? ' · لسّا عالطريق' : ''); }).join('') + (b.inv.length > 5 ? '<br>&nbsp;&nbsp;… و' + (b.inv.length - 5) + ' كمان' : '');
      }).join('<br>') : 'ما إلو ولا فاتورة شراء مسجّلة — ممكن انضاف بالجرد باليد.'); }));
    if (bad) return null;
    var S = {}, so = []; P.forEach(function (r) { var k = [r.source, r.seller].filter(Boolean).join(' · ') || 'بلا اسم بائع'; if (!S[k]) { S[k] = 0; so.push(k); } S[k] += unitsOf(r); });
    var eu = so.length ? '📦 من أوروبا: ' + so.slice(0, 6).map(function (k) { return h(k) + ' (' + S[k] + ')'; }).join(' · ') + (so.length > 6 ? ' … و' + (so.length - 6) + ' بائع كمان' : '') : '';
    return { rows: T, empty: false, facts: { found: R.length }, html: out.join('<br><br>') + (R.length > T.length ? '<br><br>… و' + (R.length - T.length) + ' منتج كمان بنفس الاسم — اكتب الاسم أدقّ' : '') + (eu ? (out.length ? '<br><br>' : '') + eu : '') +
      '<div style="margin-top:6px"><a href="purchase.html" style="font-weight:800;color:#1d4ed8">افتح المشتريات</a></div>' + foot('من فواتير الشراء مباشرةً') };
  }

  /* ══ التوافق — نفس compatAnswer بالعقل (ما في نسخة تانية) ══ */
  async function compat(slots) {
    var t = normTerms(slots); if (!t.length || !global.GMTBrain || !GMTBrain._localAnswer) return null;
    var a = await GMTBrain._localAnswer('شو ' + (ONE_AR[slots.kind] ? 'ال' + ONE_AR[slots.kind] + ' ' : '') + 'المناسب على ' + t.join(' '));
    return a && /دليل التوافقيات/.test(a) ? { html: a, rows: [], facts: { product: t.join(' ') }, empty: false } : null;
  }

  var MAP = { stock: stock, price: stock, inbound: inbound, order: order, sales: sales, shortage: shortage, average: average, source: source, compat: compat };
  function can(slots) { return !!(slots && Object.prototype.hasOwnProperty.call(MAP, slots.intent)); }
  async function answer(slots, ctx) {
    if (!can(slots)) return null;
    try { return await MAP[slots.intent](slots, ctxOf(ctx)); } catch (e) { try { console.warn('GMTBrainSources', e && e.message); } catch (_) {} return null; }
  }
  async function searchProducts(slots, ctx) {
    var c = ctxOf(ctx), cols = await getCols(c), all = await getProducts(c, cols); if (!all) return [];
    return rowsOf(pickProducts(all, slots || {}), cols).map(function (r) { if (!c.admin) delete r.wholesale; return r; });
  }

  /* ══ الجملة لحالها ⇒ خانات (بلا سياق ولا ذكاء). شي مو واضح ⇒ null والطريق القديم بيكمّل ══ */
  var ROAD = /طريق(?!ه|ت)|(?:^|\s)(?:جاي|جايي|جايه|جايين|جاييه|جايينا|جاينا|جايتنا|ناطرين|ناطرينه|منتظرين)(?:\s|$)|(?:لسا|لسه|لساته) ما وصل/;
  var BUY = /(?:مشتريات|مشترى|شحنات|شحنه|اشترينا|اشتريت|شرينا|اوروبا)/;
  var HAVE = /(?:^|\s)(?:عنا|عندنا|عندما|عندي|عندك|عندكن|عندكم|معنا|موجود\S*|متوفر\S*|باقي|بقي|ضايل|ضل|في منه|فيه منه)(?:\s|$)/;
  var STORE = /مخزون|مخزن|بالمحل|بالجرد/;
  var COUNT = /(?:^|\s)(?:كم|قديش|قدي|اديش|عدد|كميه)(?:\s|$)/;
  var PRICE = /(?:^|\s)(?:سعر\S*|بسعر|اسعار|بكم|بقديش|ثمن|(?:قديش|شو) (?:حق\S*|سعر\S*))(?:\s|$)/;
  var OTHER = /زبون|زباين|فاتور|فواتير|اوردر|طلبات|طلبيه|موظف|مصروف|مصاريف|ديون|(?:^|\s)دين(?:\s|$)|صندوق|عمول|كوبون|خصم|(?:^|\s)عرض(?:\s|$)|عروض|كفال|سيريال|imei|تتبع|ترحيل|تقفيل|راتب|صلاحي|مهام|نسخ|بوست|اشعار|رساله|خطا|اخطا|ميزاني|دولار|دولر|رشح|اقترح|مرتجع|تسويه|بعنا|مبيعات|ارباح|ربح|مورد/;
  var HOW = /^(?:كيف|شلون|ليش|ليه|لماذا|فين|منين|وين|من وين|مين|متي|امتي|ايمتي|اكتب|اعمل|ابحث|دور|اطبع|سجل|افتح|ضيف|حط|شو يعني|شو الفرق|اشرح|فسر\S*|ساعدني)(?:\s|$)/;
  var FIT = /(?:^|\s)(?:بيركب|يركب|بتركب|تركب|بيناسب|يناسب|بتناسب|مناسب\S*|متوافق\S*|توافق|بيلبس|بيصلح|بيشتغل|بتشتغل)(?:\s|$)/;
  /* «اللي ما وصل» = pending · «اللي وصل المستودع» = hub · الاتنين = all */
  var NOT_YET = /(?:^|\s)(?:(?:لسا|لسه|لساته|لساتها|لساتهم|بعدو|بعده|بعدها|بعدهم) )?(?:ما|لم|مو) (?:وصل\S*|واصل\S*)/;
  function partOf(q) {
    var n = norm(q), no = NOT_YET.test(n), yes = /(?:^|\s)و?(?:وصل|وصلت|وصلو|وصلوا|واصل|واصله|واصلين)(?:\s|$)/.test(n.replace(new RegExp(NOT_YET.source, 'g'), ' '));
    return no && yes ? 'all' : no ? 'pending' : yes ? 'hub' : null;
  }
  function fromQuestion(q) {
    if (String(q || '').length > 350 || /\$/.test(q)) return null;
    var n = norm(q); if (!n) return null;
    var terms = words(q), kind = kindOf(q), br = null; n.split(' ').forEach(function (w) { if (!br) br = branchWord(w); });
    var S = function (intent, o) { return Object.assign({ intent: intent, product: terms.join(' ') || null, terms: terms, kind: kind, status: null, branch: br, supplier: null, customer: null, orderNo: null, budget: null, count: COUNT.test(n), followUp: false, confidence: 0.8, by: 'rules', part: partOf(q) }, o || {}); };
    if (kind === 'camera') terms = terms.filter(function (t) { return t !== 'فيديو' && t !== 'للفيديو'; });
    var model = terms.some(isModel), has = terms.length > 0 || !!kind;
    if (/(?:افريج|افرج|افريدج|افيريج|(?:^|\s)average)/.test(n) && !HOW.test(n) || /(?:متوسط|وسطي|معدل)\s\S*(?:كلف|تكلف|شرا)/.test(n) && !HOW.test(n)) return S('average', { terms: terms.filter(function (t) { return !/كلف|شرا/.test(t); }), product: terms.join(' ') || null });
    if ((/(?:كم|قديش|شو)\s(?:بعنا|بعت|بعتو|المبيعات|مبيعات)|مبيعات اليوم|مبيعاتنا اليوم/.test(n)) && !model && !kind) return /(?:شهر|اسبوع|امبارح|مبارح|سنه|الماضي)/.test(n) ? null : S('sales', { terms: [], product: null });
    if (/(?:^|\s)(?:ال)?(?:نواقص|ناقص\S*|نقص)(?:\s|$)/.test(n) && !HOW.test(n)) {
      var sup = n.replace(/.*?(?:^|\s)(?:ال)?(?:نواقص|ناقص\S*|نقص)(?=\s|$)/, '').split(' ').filter(function (w) { return w && !/^(?:ال)?(?:مورد|فرع|شركه|محل)$/.test(w) && (branchWord(w) || !stopWord(w)); }).map(function (w) { return branchWord(w) || w.replace(/^(?:لل|ل|ب)(?=[\u0600-\u06FF]{3,})/, ''); });
      return sup.length ? S('shortage', { supplier: sup.join(' '), terms: [], product: null, kind: null, branch: null }) : null;
    }
    if (HOW.test(n)) return null;
    if (FIT.test(n) && !COUNT.test(n)) return null;
    /* (C2585) «بكلّ فواتير أوروبا القادمة كم 700D» = كلّ شي لسّا ما وصل سوريا — مو سؤال عن فاتورة */
    if (model && /اوروبا|المانيا|الصين/.test(n) && /فواتير|فاتوره|قادم|جاي/.test(n) && COUNT.test(n) && !PRICE.test(n) && !/زبون|زباين|اوردر|دفع|اشتر|كلف/.test(n))
      return S('inbound', { status: 'on_way', terms: terms.filter(function (t) { return !/^(?:[وبل]*)(?:ال)?(?:فواتير|فاتوره|اوروبا|المانيا|الصين|قادم\S*|كل)$/.test(t); }) });
    var road = ROAD.test(n), store = STORE.test(n);
    if (road && (store || brandsOf(terms).length < 2 && /سواء|(?:^|\s)(?:او|ولا)(?:\s|$)/.test(n)) && !OTHER.test(n)) return S('stock', { status: 'any' });
    if (OTHER.test(n)) return null;
    if (road && (has || /جايينا|جاينا|عالطريق|علي الطريق|بالطريق|في الطريق/.test(n))) return S('inbound', { status: 'on_way' });
    if (BUY.test(n) && has && !store) return S('inbound', { status: /(?:^|\s)(?:وصل|وصلت|وصلو|واصل)(?:\s|$)/.test(n) ? 'arrived' : 'any' });
    if (!has) return null;
    /* «شو أرخص مايك عنا» · «أغلى كاميرا» ⇐ مرتّبة بالسعر من المتوفّر (سعر المبيع بس — «أرخص سعر دفعناه» إله جوابه) */
    var srt = /(?:^|\s)(?:ال)?ارخص(?:\s|$)/.test(n) ? 'asc' : /(?:^|\s)(?:ال)?اغلي(?:\s|$)/.test(n) ? 'desc' : '';
    if (srt && kind && !/دفع|شرا|اشتر|مورد/.test(n)) return S('price', { sort: srt });
    if (/(?:^|\s)(?:شحن|توصيل) (?:ع|علي|ل|لل)/.test(n)) return null;                        /* «بكم شحن على حمص» أجرة شحن مو منتج */
    if (PRICE.test(n)) return S('price');
    if (/^(?:في|فيه|عندك|عندكم|عندكن)\s/.test(n) && model) return S('stock');                 /* «في بطارية 80d» كانت تطلّع ترشيح بطارية إضاءة */
    if (COUNT.test(n) || store) return S('stock');
    if (HAVE.test(n) && model) return S('stock');
    if (n.split(' ').length <= 5 && (model || kind) && !/^(?:شو|هل|بدي|بدنا|بدو|لا|نعم|اي)(?:\s|$)/.test(n) && !/[؟?]\s*$/.test(String(q).replace(/^\S+\s*[؟?]$/, ''))) return S('stock', { confidence: 0.6, bare: true });
    return null;
  }

  global.GMTBrainSources = { ALIAS: ALIAS, KINDS: KIND_AR, can: can, answer: answer, searchProducts: searchProducts, fromQuestion: fromQuestion, words: words, kindOf: kindOf, partOf: partOf, norm: norm, _pick: pickProducts, _productKind: productKind, _cleanName: cleanName };
})(typeof window !== 'undefined' ? window : globalThis);
