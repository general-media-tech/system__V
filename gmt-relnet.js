/* ═══════════════════════════════════════════════════════════════════════════
   gmt-relnet.js — «شبكة العلاقات» لأيّ منتج (المالك seq 2603 «اعملي لها الان شبكه علاقات»)
   كلّ علاقة طالعة من بيانات المنتج نفسه (التوافقات · الموديل · القسم · المواصفات) ومطابقة الموديل بالمساواة، مو بالتشابه:
     ملحقات  = شو بيركب عليه / بيشتغل معه        تركب   = على شو بيركب هو
     نفس     = نفس الموديل بحالة أو نسخة تانية     بدائل  = نفس النوع والاستعمال، موديل تاني
   ما بنعرف علاقة أكيدة ⇒ ما بنعرض شي. ما بيقرا ولا بيعرض كلفة شراء.
   صافٍ (بيشتغل بـNode كمان): GMTRelNet.relate(prod, all) ⇒ { acc:[{p,why,k}], host:[…], same:[…], alt:[…] }
   متجر: GMTRelNet.fromStore · relateStore · openStore (نصوص فصحى · بلا كمّيات)
   واجهة: GMTRelNet.open(prod, all, { stock(p) }) — كبسة على أيّ قطعة بتصير هي النصّ، ورجوع خطوة خطوة.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTRelNet) return;
  function T(s) { return String(s == null ? '' : s).replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); }).replace(/[–—−－]/g, '-'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function uniq(a) { return a.filter(function (x, i) { return x && a.indexOf(x) === i; }); }

  /* ── كاميرات كانون المذكورة بنصّ: «EOS M50 Mark II» ≠ «M50» · «R6 Mark II» ≠ «R6» · R وRP بس لمّا يكونوا لحالهم ── */
  var CAM_RE = /(^|[^A-Za-z0-9])(?:EOS\s*)?(\d{1,4}D|M\d{1,3}|R\d{1,3}|RP|R|M)(?:\s*(?:Mark|Mk)?\s*(II|III|IV)(?![A-Za-z]))?(?=$|[^A-Za-z0-9])/g;
  function cams(t) {
    var out = [], m; t = T(t).replace(/(\d{1,4})d(?![a-z0-9])/g, '$1D').replace(/\b(eos)\b/gi, 'EOS'); CAM_RE.lastIndex = 0;
    while ((m = CAM_RE.exec(t))) { out.push((m[2] + (m[3] || '')).toUpperCase()); CAM_RE.lastIndex = m.index + m[0].length; }
    return uniq(out);
  }
  /* ── عدسات: القاعدة + البعد + أوّل فتحة (إن انكتبت) ── */
  var LENS_RE = /(EF-S|EF-M|EF|RF-S|RF)\s*(\d{1,3}(?:\s*-\s*\d{1,3})?)\s*(?:mm|مم)?(?:\s*f\s*\/?\s*([\d.]+))?/gi;
  function lenses(t) {
    var out = [], m; t = T(t); LENS_RE.lastIndex = 0;
    while ((m = LENS_RE.exec(t))) out.push({ mt: m[1].toUpperCase(), f: m[2].replace(/\s/g, ''), a: m[3] ? String(parseFloat(m[3])) : '' });
    return out;
  }
  function lensSame(a, b) { return a.mt === b.mt && a.f === b.f && (!a.a || !b.a || a.a === b.a); }
  function drones(t) { var K = g.GMTKit; return K && K.droneModels ? K.droneModels(t).models : []; }
  function diam(t) { var out = [], re = /(\d{2})\s*(?:mm|مم|ملم)/gi, m; t = T(t); while ((m = re.exec(t))) out.push(+m[1]); return uniq(out); }
  function hoodOf(t) { return uniq((T(t).toUpperCase().match(/\b(?:ET|EW|ES)[- ]?\d{2,3}\s?(?:B|C|D|F|II|III)?(?![A-Z0-9])/g) || []).map(function (x) { return x.replace(/[- ]/g, ''); })); }
  function batOf(t) { return uniq((T(t).toUpperCase().replace(/LC[- ]?E/g, 'LP-E').match(/LP[- ]?E\s?\d{1,2}/g) || []).map(function (x) { return x.replace(/[- ]/g, ''); })); }

  var SKIP_SHOE = /^(M|M2|M10|M100|M200)$/, NO_PIN = /^(2000D|4000D|250D|R100)$/;   /* بلا قاعدة فلاش (M10/M100/M200) · قاعدتها بلا الدبّوس الأوسط ⇒ فلاش من غير كانون ما بيومض عليها */
  /* (CAT-Y06 · seq 3112) ما إلها مدخل مايك 3.5 · مايك مكتوب عليه كاميرات و3.5 (بلا «حيث يتوفر/محوّل إن وجد») · قطعة بتقعد على قاعدة الفلاش */
  var NO_MIC = /^(5D|10D|20D|30D|40D|50D|[34]50D|[45]00D|1[01235]00D|1000D|[234]000D|M10|M100|M200)$/, SHOE = /قاعدة الحذاء|حذاء ساخن|حذاء بارد|الحذاء (الساخن|البارد)|(hot|cold) ?shoe/i;
  function mic35(a) { return a.t === 'pmic' && /كاميرات|DSLR/i.test(a.cp) && /3[.,]5/.test(a.cp) && !/حيث يتوفر|محو[ّ]?ل مناسب|مع محو[ّ]?ل إن/.test(a.cp); }
  var MEMO = null;
  var SMALLF = /\bv1\b|\bi[ta]\d{2}|^\s*i?m30\b/i;   /* فلاشات أسماؤها موديل بس (V1 · iT30 · iA32 · M30) — رأسها مدوّر أو صغير ⇒ ملحقات الرأس المستطيل ما بتركب */
  var PHONE = /هاتف|هواتف|موبايل|آيفون|iphone|smartphone/i;
  /* (CAT-Y06) بضاعة جاية لسّا بلا قسم (خطط الشراء · منتج جديد) ⇒ القسم من الاسم، لتطلع شبكتها من أوّل يوم. ما انعرف ⇒ بيضلّ فاضي */
  var GUESS = [[/(^|[^A-Z])E[TWS][\s-]?\d{2,3}\s?[A-Z]{0,3}\b.*(hood|هود)|^هود/i, 'إكسسوارات الكاميرا', 'هودات العدسات'], [/lens cap|غطا.*عدس/i, 'إكسسوارات الكاميرا', 'أغطية الكاميرا والعدسة'], [/silicon|سيليكون|feathery/i, 'إكسسوارات الكاميرا', 'كفرات سيليكون'],
    [/(شاحن|بطاري|charger|battery).*(LP|NP|\bE\s?\d{1,2}\b|NB)|LP-?E\d+ ?(copy|charger)/i, 'إكسسوارات الكاميرا', 'بطاريات وشواحن'], [/\b(TT|V)\s?\d{3}|\bIT32|speedlite|yn-?\s?\d{3}.*(flash|فلاش)/i, 'الإضاءة', 'فلاشات'],
    [/soft ?box|سوفت|reflector|عاكس|backdrop|خلفي|photo studio box|صندوق تصوير/i, 'الإضاءة', 'سوفت بوكس وعواكس وملحقات الرأس'], [/tripod|ترايبود/i, 'المثبّتات والترايبود', 'ترايبود'], [/microphone stand|ستاند مايك/i, 'الصوت', 'كروت صوت وستاندات مايك'],
    [/^(light )?stand|^ستاند|\d ?(m|cm).{0,18}stand$|^\d{4} stand/i, 'الإضاءة', 'ستاندات الإضاءة'], [/camera.*bag|bag.*camera|شنط?ة.*كاميرا|حقيبة.*كاميرا/i, 'إكسسوارات الكاميرا', 'حقائب الكاميرا'], [/pocket light/i, 'الإضاءة', 'إضاءة كفّ وصغيرة'], [/^(YM|SY|ZSYB)-|^\d+w sy/i, 'الإضاءة', 'هيد لايت ورؤوس إضاءة'], [/^(LED|RL|PL|RGBW)[\s-]?\d{2,4}/i, 'الإضاءة', 'بانيل ليد']];
  function guess(n) { for (var i = 0; i < GUESS.length; i++) if (GUESS[i][0].test(n)) return GUESS[i]; return null; }
  function ent(p) {
    if (MEMO) { var c = MEMO.get(p); if (c) return c; }
    var n = T(p.rel_name || p.name), main = T(p.cat_main), sub = T(p.cat_sub), cp = T(typeof p.compat === 'string' ? p.compat : ''), sp = p.specs && typeof p.specs === 'object' && !Array.isArray(p.specs) ? p.specs : {};
    if (!main && p.category) { var pt = T(p.category).split('›'); main = (pt[0] || '').trim(); sub = (pt[1] || '').trim(); }
    if (!main && !sub) { var gs = guess(n); if (gs) { main = gs[1]; sub = gs[2]; } }
    var md = T(sp.__model || sp['الموديل'] || ''), all = n + ' ' + md, desc = T(sp.__desc), e = { p: p, main: main, sub: sub, n: n, cp: cp, md: md, t: 'other' };
    var spt = Object.keys(sp).filter(function (k) { return k.indexOf('__') !== 0; }).map(function (k) { return k + ' ' + (typeof sp[k] === 'object' ? '' : sp[k]); }).join(' · '); e.spt = T(spt);
    if (/^كاميرات كانون|أوبن بوكس/.test(sub) && main === 'الكاميرات') e.t = /فلاش/.test(n) ? 'other' : 'cam';
    else if (main === 'العدسات') e.t = 'lens';
    else if (main === 'الدرونات') e.t = sub === 'درونات' ? 'drone' : 'dacc';
    else if (sub === 'فلاشات') { var fk = g.GMTKit ? g.GMTKit.flashKind(p.name) : ''; e.t = /ستاند|stand/i.test(n) ? 'fmod' : fk === 'trig' ? 'trig' : fk === 'mod' ? 'fmod' : fk === 'studio' ? 'studio' : /speedlite|فلاش|flash|yn ?\d|tt ?\d|v\d{3}/i.test(n) ? 'flash' : SMALLF.test(n) ? 'flash' : 'other'; e.round = SMALLF.test(n); }
    /* (CAT-F28) مايكات سلكية وستاندها وكرتها */
    else if (/^مايكات سلكية/.test(sub)) e.t = 'wmic';
    else if (/ستاندات مايك/.test(sub)) e.t = 'maud';
    else if (/^هيد لايت/.test(sub)) e.t = 'head';
    else if (sub === 'بانيل ليد' || sub === 'تيوب لايت') e.t = 'panel';
    else if (/^سوفت بوكس/.test(sub)) e.t = GRIP.test(n) ? 'lbat' : 'mod';
    else if (/^ستاندات الإضاءة/.test(sub)) e.t = 'stand';
    else if (sub === 'بطاريات وشواحن') e.t = /قبض|grip|BG-?E/i.test(n) ? 'grip' : /شاحن|charger|LC-?E/i.test(n) ? 'charger' : /وهمي|dummy/i.test(n) ? 'dummy' : /بطاري|battery|LP-?\s?E/i.test(n) ? 'bat' : 'other';
    else if (/^هودات/.test(sub)) e.t = 'hood';
    else if (/^أغطية/.test(sub)) e.t = 'cap';
    else if (/^فلاتر/.test(sub)) e.t = 'filter';
    else if (/^كفرات/.test(sub)) e.t = 'skin';
    else if (/^ادابتر/.test(sub)) e.t = 'adapter';
    else if (sub === 'حقائب الكاميرا' && !/جيمبال|ستاند|حقيبة حمل|gimbal/i.test(n)) e.t = 'bag';
    /* (CAT-F22) طقم تصوير الموبايل (مايك · ضوّ · حامل) + أقسام كانت شبكتها فاضية — من نصّ التوافق المحفوظ بس */
    else if (/^حقائب/.test(sub) && /ستاند/.test(n + ' ' + cp) && Number((/طول (\d+)/.exec(cp) || [0, 0])[1]) >= 100) e.t = 'sbag';   /* القصيرة ما منعرف إذا بتساع الستاند */
    else if (/^مايكات لاسلكية/.test(sub)) e.t = 'pmic';   /* (seq 2981) كلّ اللاسلكية، مو بس اللي مكتوب عليها «هواتف» */
    else if (/^(إضاءة كفّ|إضاءة دائرية)/.test(sub) && (PHONE.test(cp) || /1\/4/.test(cp))) e.t = 'plight';
    else if (/^(ترايبود|هولدرات)/.test(sub) && main !== 'متفرقات' && !/سيار|car\b/i.test(n) && (PHONE.test(cp) || /1\/4/.test(cp))) e.t = 'phold';
    else if (/أكشن/.test(sub)) e.t = 'action';
    else if (/رونين/.test(sub) && /\bRS ?\d/i.test(n)) e.t = 'gimbal';
    else if (/أوزمو موبايل|جيمبال هاتف/.test(sub + ' ' + n) && /osmo mobile|جيمبال هاتف/i.test(n)) e.t = 'phold';
    /* (seq المهبط/ستاند المايك) «كروت صوت وستاندات مايك» مو كروت ذاكرة — «Microphone» كانت تنقرا microSD */
    else if (/^(كروت|ذواكر)/.test(sub) && !/صوت|مايك/.test(sub)) e.t = /reader|قارئ|قارئة|ريدر/i.test(n) ? 'reader' : /وصل|كبل|كابل|علبة/i.test(n) ? 'other' : /micro ?sd|micro\b|مايكرو|\btf\b/i.test(n) ? 'msd' : /ذاكر|\bsd|كرت|كارت|card/i.test(n) ? 'sd' : 'other';
    else if (main === 'إكسسوارات الكاميرا') e.t = /ستراب|حزام|قشاط|strap/i.test(n) ? 'strap' : 'cacc';
    if (e.t === 'cam') { e.key = cams(md || n)[0] || cams(n)[0] || ''; e.bat = batOf(e.spt + ' ' + cp); }
    if (e.t === 'lens') { e.L = lenses(md)[0] || lenses(n)[0] || lenses(T(p.alt_names))[0] || null; e.on = cams(cp); e.mot = (/STM|USM/i.exec(md + ' ' + n + ' ' + T(p.alt_names)) || [''])[0].toUpperCase(); var fd = /قطر الفلتر\s*(\d{2})/.exec(e.spt) || /(\d{2})\s*(?:mm|مم)\s*$/.exec(''); e.d = fd ? +fd[1] : 0; e.hood = hoodOf(e.spt); }
    if (e.t === 'drone') { var K = g.GMTKit; e.key = K ? K.droneModels(n).first || K.droneModels(md).first || '' : ''; }
    if (e.t === 'dacc') e.on = uniq(drones(cp.split(/لا (?:ت|ي)ناسب|ولا (?:ت|ي)ناسب|مو ل/)[0]).concat(cp ? [] : drones(n)));
    if (/^(bat|charger|grip|dummy|skin|cacc|strap|adapter)$/.test(e.t)) { e.on = cams((e.t === 'strap' ? n : '') + ' ' + cp.split(/لا (?:ت|ي)ناسب/)[0]); e.bat = batOf(n + ' ' + md);
      /* بلا نصّ توافق (بضاعة جديدة) ⇒ الموديل من الاسم، والبطارية من الدليل */
      if (!cp) { if (/^(bat|charger)$/.test(e.t) && !e.bat.length) { var bc = /(?:^|[^A-Za-z])E\s?(\d{1,2})(?!\d)/i.exec(n); if (bc) e.bat = ['LPE' + bc[1]]; }
        if (!e.on.length) e.on = cams(n); var KB = g.GMTCompatKB; if (!e.on.length && e.bat[0] && KB && KB.refFor) (KB.refFor({ key: e.bat[0], kind: 'battery' }) || []).forEach(function (c) { e.on = uniq(e.on.concat(cams(c))); }); } }
    if (/^(hood|cap|filter)$/.test(e.t)) { e.LL = lenses(cp); e.dd = diam(n); e.hood = hoodOf(all);
      if (!cp && e.t === 'hood' && e.hood[0] && g.GMTCompatKB) (g.GMTCompatKB._lenses || []).forEach(function (l) { if (hoodOf(l[2] || '')[0] === e.hood[0]) e.LL = e.LL.concat(lenses(l[0])); }); }
    /* (seq 3014) الحربة الصغيرة (Mini Bowens · ZU60 وYM-S60) مو Bowens كاملة: السوفت الكبير بدّه محوّل */
    if (/^(head|studio|mod)$/.test(e.t)) { var bt = cp + ' ' + e.spt + ' ' + n + ' ' + desc, b2 = bt.replace(MINIB, ' '); e.bow = /bowens|باونز|بوينز|بونز/i.test(e.t === 'mod' ? bt : b2); e.mini = e.t === 'head' && b2 !== bt && !e.bow; }
    e.brand = /yongnuo|يونغ|يونق|\byn ?\d/i.test(all) ? 'yongnuo' : /godox|جودوكس/i.test(all) ? 'godox' : /canon|كانون/i.test(all) ? 'canon' : '';
    if (e.t === 'other' && /كاميرا جيمبال/.test(cp)) e.t = 'action';   /* Insta360 Luna متل Osmo Pocket */
    if (/بوصلة FM/.test(cp)) e.t = 'fmadp';   /* محوّل FM→Bowens: السوفت بوكس بيتركّب عليه، وما بيركب على إضاءة حربتها Bowens ولا بيحمل فلاش */
    if (MEMO) MEMO.set(p, e); return e;
  }

  var BRK = /براكيت|bracket/i;
  var NO_SD = /^(5D|5DII|5DMARKII|5DS|5DSR|7D|7DMARKII|10D|20D|30D|40D|50D|1D.*|R1)$/;   /* بطاقتها CF أو CFexpress بس */
  var CARM = /حامل[^·]*سيار/, POLE = /عصا تمديد/;
  /* حقيبة قصيرة: بتبيّن بس مع اللي طوله مطوي مكتوب وبتساعه */
  function bagFits(a, b) { var m = /حقيبة/.test(a.n) && /حتى طول (\d+) ?سم/.exec(a.cp), f = m && /(?:الطول مطوي\S*|طول الطي|أبعاد الطي)\s*:?\s*(\d+)/.exec(b.spt); return !!f && +f[1] <= +m[1]; }
  var CLEAN = /تنظيف|clean/i, PAD = /منص[ةه] هبوط|مهبط|landing ?(pad|mat|apron)/i, DSLR = /DSLR|ميرورلس|مي?رور ?ليس|mirrorless/i;
  var MINIB = /mini[ -]?bowens|bowens\s*الصغيرة|حربة صغيرة/gi, MAYBEF = 'بيكبّر حربتها الصغيرة للسوفت الكبير — جرّبه عليها أوّل', isMaybe = function (w) { return w === MAYBE || w === MAYBEB || w === MAYBEF; };
  var GRIP = /بور ?غريب|power ?grip|قبضة (طاقة|بطارية)/i, MAYBE = 'بطارية NP-F — تأكّد من قاعدتها', MAYBEB = 'تأكّد إنّ قاعدته Bowens';
  var RF603 = /RF[\s-]?603/i, HEADMOD = /سوفت|soft ?box|قمع|snoot|polished|octa/i;
  /* لوح «كهرباء وبطارية» ومو مكتوب نوعها ولا إنها مدمجة ⇒ منعرضها للموظّف مع «تأكّد»، والمتجر ما بيعرضها */
  function maybeF(b) { var t = b.spt; return b.t === 'panel' && !/تيوب|tube/i.test(b.sub + ' ' + b.n) && /مصدر الطاقة[^·]*(بطاري[^·]*(كهرباء|محو)|(كهرباء|محو)[^·]*بطاري)/.test(t) && !/مدمج|داخلي|mah|مللي ?أمبير|type-?c|\bAA|ليثيوم|لا يعمل ببطارية/i.test(t); }
  var NPF = /np-?f\b|سوني الفئة f\b|\bf-?(550|570|750|770|960|970)\b/i;
  /* ── a ملحق لـ b؟ ⇒ نصّ السبب أو '' ── */
  function fits(a, b) {
    if (a.t === 'fmadp') return b.mini ? MAYBEF : '';
    if (/(مواد|سائل) دخان/.test(a.n)) return /آلة دخان/.test(b.n) && !/(مواد|سائل) دخان/.test(b.n) ? 'سائل لآلة الدخان' : '';
    if (b.t === 'fmadp') return a.t === 'mod' && a.bow && /سوفت|soft ?box/i.test(a.n) ? 'بيتركّب على المحوّل' : '';
    if (b.t === 'cam' && !b.key && /\bC(100|200|300)\b/.test(b.n)) return a.t === 'lens' && a.L && /^EF(-S)?$/.test(a.L.mt) ? 'عدسة بحربة EF' : '';
    if (b.t === 'cam' && b.key) {
      if (a.t === 'cacc' && CLEAN.test(a.n)) return 'لتنظيف الكاميرا';
      if (a.t === 'cap' && /زوج/.test(a.n)) return cams(a.cp).indexOf(b.key) >= 0 ? 'غطاء للبودي وللعدسة' : '';
      if (a.t === 'adapter' && /ماكرو/.test(a.n) && /\bEF\b/.test(a.n + ' ' + a.cp)) return /^\d+D/.test(b.key) ? 'حلقات ماكرو بين الكاميرا والعدسة' : '';
      if (a.t === 'cacc' && /تيليبرومبتر|teleprompter/i.test(a.n)) return DSLR.test(a.cp) ? 'تيليبرومبتر للكاميرا' : '';
      if (a.t === 'fmod' && BRK.test(a.n)) return 'براكيت بيحمل الفلاش مع الكاميرا';
      if (a.t === 'bag') return !/جيمبال|ستاند/.test(a.n) && (DSLR.test(a.cp) || /حقيبة كانون|شنت|كاميرا/.test(a.n)) ? 'حقيبة للكاميرا' : '';
      if (a.t === 'strap' && !a.on.length && !cams(a.n).length) return /DSLR|mirrorless|كانون|canon|EOS|كمرا|كاميرا/i.test(a.n + ' ' + a.cp) ? 'حزام بيناسب الكاميرا' : '';
      if (a.sub === 'ترايبود') return DSLR.test(a.cp) || /ترايبود كاميرات|professional tripod/i.test(a.cp) || !a.cp && !/هاتف|موبايل|ذكي|سيلفي|ميني|mini/i.test(a.n) ? 'ترايبود للكاميرا' : '';
      if (a.t === 'stand') return /مونوبود|monopod/i.test(a.n) && DSLR.test(a.cp) ? 'مونوبود للكاميرا' : '';
      if (a.t === 'pmic') return mic35(a) && !NO_MIC.test(b.key) ? 'مايك بمدخل 3.5 مم' : '';
      if (/^(plight|panel|head)$/.test(a.t)) return SHOE.test(a.cp) && !SKIP_SHOE.test(b.key) ? 'ضوّ على قاعدة الكاميرا' : '';
      if (a.t === 'other' && /ماكرو|macro/i.test(a.n) && SHOE.test(a.cp)) return SKIP_SHOE.test(b.key) ? '' : 'إضاءة ماكرو على قاعدة الكاميرا';
      if (a.t === 'other' && CARM.test(a.n)) return DSLR.test(a.cp) ? 'حامل تثبيت على السيارة' : '';
      if (a.t === 'gimbal') return /^(R|RP|M)/.test(b.key) || /^\d+D/.test(b.key) && !/mini/i.test(a.n) ? 'جيمبال بيحملها' : '';
      if (a.t === 'lens') { if (a.on.indexOf(b.key) < 0) return '';   /* عدسة EF (مذكور معها كاميرا D) على جسم R أو M ⇒ بدّها محوّل */
        var ef = a.L ? /^EF(-S)?$/.test(a.L.mt) : a.on.some(function (k) { return /^\d+D/.test(k); }); return ef && /^R/.test(b.key) ? 'بتركب بمحوّل EF-RF' : ef && /^M/.test(b.key) ? 'بتركب بمحوّل EF-M' : 'عدسة بتركب عليها'; }
      if (/^(bat|charger|dummy)$/.test(a.t)) { if (a.on.indexOf(b.key) >= 0) return a.bat[0] ? a.bat[0].replace('LPE', 'LP-E') : 'مذكورة بالتوافق'; return a.bat.length && b.bat.length === 1 && a.bat[0] === b.bat[0] ? b.bat[0].replace('LPE', 'LP-E') : ''; }
      if (/^(grip|skin|cacc|strap|adapter)$/.test(a.t)) return a.on.indexOf(b.key) >= 0 ? 'لنفس الموديل بالاسم' : '';
      if (a.t === 'flash') { if (SKIP_SHOE.test(b.key)) return ''; if (a.brand === 'canon') return 'فلاش كانون'; return NO_PIN.test(b.key) || !/hot ?shoe|كانون|canon/i.test(a.cp) ? '' : 'على قاعدة الفلاش'; }
      if (a.t === 'trig') return SKIP_SHOE.test(b.key) || NO_PIN.test(b.key) || !/كانون|canon|hot ?shoe/i.test(a.n + ' ' + a.cp) ? '' : 'تريغر على قاعدة الكاميرا';   /* (seq 2994) */
      if (a.t === 'sd') return /\bSD\b/i.test(b.spt + ' ' + b.cp) || !NO_SD.test(b.key) ? 'بطاقة SD' : '';
      return '';
    }
    if (POLE.test(a.n) && /جيمبال/.test(a.n)) return b.t === 'gimbal' || b.t === 'phold' && /osmo mobile|جيمبال هاتف/i.test(b.n) ? 'عصا تمديد للجيمبال' : '';
    if ((b.t === 'stand' || b.sub === 'ترايبود') && bagFits(a, b)) return 'حقيبة بتساعه مطوي';
    if (b.t === 'sd' && a.t === 'other' && /علبة حفظ/.test(a.n) && /\bSD\b/i.test(a.n + ' ' + a.cp)) return 'علبة لحفظ البطاقة';
    if (b.t === 'gimbal' && /حافظة جيمبال|gimbal holster/i.test(a.n)) return 'حافظة للجيمبال';
    if (b.t === 'plight' && /magic arm|ذراع سحري/i.test(a.n)) return 'ذراع لتثبيته';
    if (b.t === 'sd' || b.t === 'msd') return a.t === 'reader' && (b.t === 'msd' ? /micro|\btf\b/i : /\bSD/i).test(a.n + ' ' + a.cp) ? 'بيقرا هالبطاقة' : '';
    if (b.t === 'lens' && b.L) {
      if (a.t === 'cacc' && CLEAN.test(a.n)) return 'لتنظيف العدسة';
      if (a.t === 'hood') { if (b.hood.length && a.hood.length) return a.hood.some(function (h) { return b.hood.indexOf(h) >= 0; }) ? 'هود ' + a.hood[0].replace(/^(E[TWS])/, '$1-') : ''; return a.LL.some(function (l) { return lensSame(l, b.L); }) ? 'هود لهالعدسة' : ''; }
      if (a.t === 'cap' || a.t === 'filter') { if (b.d && a.dd.indexOf(b.d) >= 0) return b.d + ' مم'; return !a.dd.length && a.LL.some(function (l) { return lensSame(l, b.L); }) ? 'مذكورة بالتوافق' : ''; }
      return '';
    }
    if (b.t === 'drone') {
      if (a.t === 'dacc') {
        if (b.key && a.on.indexOf(b.key) >= 0) return 'لنفس الموديل بالضبط';
        if (PAD.test(a.n)) return 'منصّة هبوط لأيّ درون';
        /* (المالك) جهاز الإسقاط والحامل العلوي للكاميرا عامّين لكلّ الدرونات — إلا الحامل المكتوب إلو موديل معروف */
        if (/airdrop|إسقاط|اسقاط/i.test(a.n)) return 'جهاز إسقاط لأيّ درون';
        return /Strap Mount|Expander|حامل (تمديد )?علوي/i.test(a.n) && !a.on.length ? 'حامل علوي لأيّ درون' : '';
      }
      return a.t === 'msd' && (/micro ?sd/i.test(b.spt) || /^(flip|mini4k|litox1)$/.test(b.key)) ? 'بطاقة microSD' : '';
    }
    if (b.t === 'flash') {
      if (a.t === 'fmod' && BRK.test(a.n)) return 'براكيت للفلاش';
      if (a.t === 'fmod' && b.round && !/ستاند|stand|diffus|دفيوز|ديفيوز|سوفت ?بوكس|soft ?box/i.test(a.n)) return '';   /* المالك: الدفيوزرات بتركب على كلّ الفلاشات، حتى الرأس المدوّر */
      if (a.t === 'fmod') return /ستاند|stand/i.test(a.n) ? 'ستاند فلاش' : 'بيركب عراس الفلاش';
      if (a.t === 'trig' && RF603.test(a.n) && !/حلقي|ring|macro|ماكرو/i.test(b.n) && !(b.brand === 'yongnuo' && /2[.,]4|مستقبل/.test(b.spt + ' ' + b.cp))) return 'بيومضه عن بُعد (قطعتين: وحدة عالكاميرا ووحدة تحت الفلاش)';
      if (a.t === 'trig') return a.brand && a.brand === b.brand && (a.brand !== 'yongnuo' && !/\bia\d{2}|\bi?m30\b/i.test(b.n) || /2[.,]4|مستقبل/.test(b.spt + ' ' + b.cp)) ? 'تريغر نفس الماركة' : '';   /* YN560 II بلا مستقبل مدمج ⇒ الما بيشغّله لحاله */
      return '';
    }
    /* (CAT-F22) */
    if (b.t === 'dacc') {
      var ka = kindD(a.n), kb = kindD(b.n); if (a.t === 'dacc' && kb === 'bat' && ka === 'chg') return a.on.some(function (m) { return b.on.indexOf(m) >= 0; }) ? 'بيشحنها' : '';
      if (a.t === 'dacc' && kb === 'gog' && ka === 'rc') return /goggles\s*n3/i.test(b.n) && /(motion|fpv remote controller)\s*3/i.test(a.n) ? 'بتتحكّم فيها' : '';   /* (seq 2971) N3 ما بتشتغل مع Motion 2 */
      if (a.t === 'dacc' && kb === 'rc' && ka !== 'rc') { if (/كبل|كابل/.test(a.n) && /ريموتات DJI/i.test(a.cp)) return /dji/i.test(b.n) && !/motion|fpv/i.test(b.n) ? 'كبل للريموت' : ''; var rb = rcs(b.n)[0], ra = rcs(a.cp); return rb && ra.indexOf(rb) >= 0 ? 'ملحق لهالريموت' : ''; }   /* (CAT-F24) محوّل الآيباد · الدبابيس · حامل التابلت */
      return '';
    }
    if (b.t === 'wmic' && a.t === 'maud') return /ستاند|stand/i.test(a.n) ? 'ستاند للمايك' : /كرت صوت|sound card/i.test(a.n) && !/كرت صوت|طقم/.test(b.n) ? 'كرت صوت للمايك' : '';
    if (b.t === 'pmic' && a.t === 'maud') return /mic handle/i.test(a.n) && !/يدوي|USB ?مايك/i.test(b.n) ? 'مقبض مقابلات للمايك' : '';   /* (seq 2981) القبضة لكلّ مايك لاسلكي بمشبك · اليدوي وUSB المكتبي لأ */
    if (b.t === 'action') {
      var om = /osmo\s*(pocket|action)\s*(\d)?/i.exec(b.n);
      if (om && a.t === 'pmic') return /كاميرات DJI Osmo/i.test(a.cp) || om[2] && new RegExp('osmo ' + om[1] + ' ' + om[2] + '(?!\\d)', 'i').test(a.cp) ? 'مايك لهالكاميرا' : '';
      if (om && a.t === 'maud') return new RegExp('osmo ' + om[1], 'i').test(a.cp) ? 'محوّل مايك للكاميرا' : '';
      if (/أكشن|action/i.test(b.n) && a.t === 'phold' && /أكشن/.test(a.cp)) return 'ترايبود صغير للكاميرا';
      if (/أكشن|action/i.test(b.n) && CARM.test(a.n) && /الحركة|أكشن|action/i.test(a.cp)) return 'حامل تثبيت على السيارة';
    }
    if (b.t === 'action') return a.t === 'msd' && /micro ?sd/i.test(b.spt + ' ' + b.cp) ? 'بطاقة microSD' : '';
    if (b.t === 'mod' && a.t === 'stand') { if (/عاكس/.test(a.n) && /ذراع/.test(a.n) && /عاكس/.test(b.n)) return 'ذراع بيحمل العاكس'; if (/سوفت ?بوكس/.test(b.n) && /لمبة|E27/i.test(b.n) && /ستاند|stand/i.test(a.n) && !/ذراع|boom|عاكس/i.test(a.n)) return 'ستاند إضاءة'; }
    if (b.t === 'plight' && a.t === 'stand') return /ستاند|stand/i.test(a.n) && !/ذراع|boom|عاكس/i.test(a.n) ? 'ستاند إضاءة' : '';   /* (seq 2994) حتى كفّ الإضاءة */
    if (b.t === 'phold') return a.t === 'plight' ? 'ضوّ لتصوير الموبايل' : a.t === 'pmic' && PHONE.test(b.cp) ? 'مايك لتصوير الموبايل' : '';
    if (b.t === 'stand') return a.t === 'sbag' && !/ذراع|boom|عاكس/i.test(b.n) ? 'حقيبة ستاندات' : /ذراع/.test(a.n) && a.t === 'stand' && !/ذراع/.test(b.n) && /ستاند|stand/i.test(b.n) ? 'ذراع بيركب عالستاند' : '';
    if (b.t === 'mod' && /حامل خلفي|مجموعة كاملة/.test(b.n)) return a.t === 'mod' && /^خلفي/.test(a.n) ? 'خلفية بتتعلّق عليه' : '';
    if (b.t === 'bat' && NPF.test(b.n + ' ' + b.cp)) return a.t === 'charger' && NPF.test(a.n + ' ' + a.cp) ? 'بيشحنها (NP-F)' : '';
    if ((b.t === 'head' || b.t === 'panel') && a.t === 'bat' && NPF.test(a.n + ' ' + a.cp)) return NPF.test(b.spt + ' ' + b.cp) ? 'بطارية NP-F' : maybeF(b) ? MAYBE : '';
    if ((b.t === 'head' || b.t === 'panel') && a.t === 'charger' && NPF.test(a.n + ' ' + a.cp)) return NPF.test(b.spt + ' ' + b.cp) ? 'شاحن بطارياتها' : '';
    /* (CAT-F25 · seq 2969 «ZU60 له بطاريات») قبضة طاقة إلها إضاءة محدّدة بالاسم */
    if (b.t === 'head' || b.t === 'panel') { var gm = GRIP.test(a.n) && /إضاءة\s*([a-z]{1,3})[\s-]?(\d{2,3})/i.exec(a.cp); if (gm) return new RegExp('(^|[^a-z])' + gm[1] + '[\\s-]?' + gm[2] + '(?!\\d)', 'i').test(b.n + ' ' + b.md) ? 'قبضة بطارية إلها' : ''; }
    if (b.t === 'bat') return a.t === 'charger' && a.bat.length && a.bat[0] === b.bat[0] ? 'بيشحنها' : '';
    if (b.t === 'studio' && a.t === 'trig') return a.brand === 'godox' && /Godox X\b|X1T|X2T|XPro/i.test(b.cp) && !/x5/i.test(a.n) ? 'تريغر نفس النظام' : '';
    /* (seq 2994) السوفت بوكس والقمع لكلّ رؤوس الإضاءة: المكتوب إنها Bowens ⇒ مؤكّد · الباقي ⇒ للموظّف مع «تأكّد» والمتجر ما بيعرضها */
    if (b.t === 'head' || b.t === 'studio') { if (a.t === 'mod' && b.mini) return !HEADMOD.test(a.n) || /E27|لمبة|فلاش/i.test(a.n) ? '' : /\bmini\b|ميني/i.test(a.n) ? 'صغير لحربتها الصغيرة' : a.bow ? 'بيركب بمحوّل Bowens' : ''; if (a.t === 'mod') return a.bow && b.bow ? 'حربة Bowens' : HEADMOD.test(a.n) && !/flashlight|كشاف/i.test(b.n) && !/E27|لمبة|فلاش/i.test(a.n) ? MAYBEB : ''; return a.t === 'stand' && g.GMTKit && /ستاند|stand/i.test(a.n) && !/ذراع|boom|عاكس/i.test(a.n) ? 'ستاند إضاءة' : ''; }
    if (b.t === 'panel') return a.t === 'stand' && /ستاند|stand/i.test(a.n) && !/ذراع|boom|عاكس/i.test(a.n) ? 'ستاند إضاءة' : '';
    return '';
  }
  function sameModel(a, b) {
    if (a.t !== b.t) return false;
    if (a.t === 'cam' || a.t === 'drone') return !!a.key && a.key === b.key;
    if (a.t === 'lens') return !!(a.L && b.L && a.L.a && b.L.a && lensSame(a.L, b.L) && a.mot === b.mot);
    var x = a.md.toLowerCase().replace(/[^a-z0-9]/g, ''), y = b.md.toLowerCase().replace(/[^a-z0-9]/g, '');
    return x.length >= 4 && /\d/.test(x) && x === y;
  }
  var LOOSE = /^(other|wmic|maud|pmic|plight|phold|action|sbag)$/;
  function altOk(a, b) {
    if (a.t === 'action' && b.t === 'action') return /pocket|luna/i.test(a.n) === /pocket|luna/i.test(b.n) || a.sub === b.sub;
    if (LOOSE.test(a.t) && LOOSE.test(b.t)) return !!a.sub && a.sub === b.sub;
    if (a.t !== b.t || a.sub !== b.sub && !(a.t === 'cam')) return false; if (a.t === 'other') return !!a.sub;
    if (a.t === 'dacc') return a.on.some(function (m) { return b.on.indexOf(m) >= 0; }) && kindD(a.n) === kindD(b.n) && !!kindD(a.n);
    if (/^(bat|charger|dummy|grip)$/.test(a.t)) return !!a.bat[0] && a.bat[0] === b.bat[0] || a.t === 'grip' && a.on.some(function (m) { return b.on.indexOf(m) >= 0; });
    if (/^(skin|strap|hood|cap|adapter|cacc|trig)$/.test(a.t)) return false;
    if (a.t === 'filter') return a.dd.some(function (d) { return b.dd.indexOf(d) >= 0; });
    if (a.t === 'lens') { if (!a.L || !b.L || a.L.mt.slice(0, 2) !== b.L.mt.slice(0, 2) || (a.L.f.indexOf('-') > 0) !== (b.L.f.indexOf('-') > 0) || !a.on.some(function (c) { return b.on.indexOf(c) >= 0; })) return false; var m = function (l) { var x = l.f.split('-').map(Number); return (x[0] + (x[1] || x[0])) / 2; }, r = m(a.L) / m(b.L); return r > .6 && r < 1.67; }
    if (a.t === 'mod') return !!kindM(a.n) && kindM(a.n) === kindM(b.n);
    if (a.t === 'cam') return series(a.key) === series(b.key);
    if (a.t === 'head' || a.t === 'studio') return a.bow === b.bow;
    return true;
  }
  function kindM(n) { return /سوفت|softbox/i.test(n) ? 'soft' : /عاكس|reflector/i.test(n) ? 'ref' : /صندوق تصوير/.test(n) ? 'box' : ''; }
  function series(k) { return /^C?\d+D/.test(k) ? 'D' : String(k).charAt(0); }
  function knum(k) { return parseInt(String(k).replace(/^\D+/, ''), 10) || 0; }
  /* موديلات الريموت المذكورة بالنصّ: n1 · n2 · n3 · 2 · pro · rc */
  function rcs(t) { var o = [], m, re = /\brc(?:[\s_-]*(n\s?[123]|2(?!\d)|pro|motion\s?\d?|plus))?/gi; while ((m = re.exec(String(t || '')))) o.push((m[1] || 'rc').toLowerCase().replace(/\s/g, '')); return uniq(o); }
  var RCN = /^\s*(dji\s*)?rc|^\s*ريمون?ت|^\s*موشن|fpv remote/i, GOG = /^\s*(نظارة|(dji\s*)?goggles)/i;   /* الريموت نفسه، مو كفره ولا محوّله */
  var GMB = /gimbal (guard|protector|cover|lock)|(حماية|حامي|واقي|غطا|غطاء|قفل)[^·]{0,20}(جيمبل|جيمبال|الكاميرا|درون)/i;
  function kindD(n) { return PAD.test(n) ? 'pad' : RCN.test(n) ? 'rc' : GOG.test(n) ? 'gog' : /ايباد|آيباد|ipad|تابلت|tablet/i.test(n) ? 'adp' : /بطاري|battery/i.test(n) ? 'bat' : /شاحن|charg/i.test(n) ? 'chg' : GMB.test(n) ? 'gmb' : /واقي|guard|مصد|bumper/i.test(n) ? 'grd' : /مراوح|prop/i.test(n) ? 'prp' : /حقيب|شنط|حافظ|case|bag/i.test(n) ? 'bag' : /فلتر|فلاتر|filter/i.test(n) ? 'flt' : /هبوط|landing/i.test(n) ? 'leg' : /حامل علوي|حامل تمديد|إسقاط|airdrop|strap mount/i.test(n) ? 'mnt' : ''; }
  /* (المالك seq 3112) ترتيب ملحقات الدرون: البطارية أوّل · مراوح · أرجل هبوط · حماية الجيمبال · كرت الذاكرة · بعدها الأجهزة العامّة (ريموت · نظّارة · محوّلات) · وبالآخر الحقائب والقطع العامّة */
  var DORD = ['bat', 'chg', 'prp', 'leg', 'gmb', 'grd', 'msd', 'flt', 'rc', 'gog', 'adp', 'bag', '', 'mnt', 'pad'];
  function dRank(p) { var e = ent(p), i = DORD.indexOf(e.t === 'msd' ? 'msd' : kindD(e.n)); return i < 0 ? DORD.indexOf('') : i; }
  var KIND = { fmadp: 'محوّلات الإضاءة', wmic: 'مايكات', maud: 'ملحقات المايك', lbat: 'بطاريات وشواحن', pmic: 'مايكات', plight: 'إضاءة صغيرة', phold: 'ترايبودات وحوامل', sbag: 'حقائب', gimbal: 'جيمبالات', reader: 'قارئات بطاقات', action: 'كاميرات أكشن', lens: 'عدسات', bat: 'بطاريات وشواحن', charger: 'بطاريات وشواحن', dummy: 'بطاريات وشواحن', grip: 'قبضات', flash: 'فلاشات', trig: 'تريغر', fmod: 'ملحقات الفلاش', skin: 'كفرات', strap: 'أحزمة', hood: 'هودات', cap: 'أغطية', filter: 'فلاتر', adapter: 'محوّلات', sd: 'بطاقات ذاكرة', msd: 'بطاقات ذاكرة', mod: 'سوفت بوكس وعواكس', stand: 'ستاندات', cam: 'كاميرات', drone: 'درونات', dacc: 'ملحقات الدرون', head: 'إضاءة استوديو', studio: 'إضاءة استوديو', panel: 'ألواح إضاءة', cacc: 'لوازم كاميرا', bag: 'حقائب' };
  var ORD = ['cam', 'drone', 'lens', 'bat', 'lbat', 'charger', 'dummy', 'grip', 'adapter', 'flash', 'trig', 'fmod', 'fmadp', 'hood', 'filter', 'cap', 'mod', 'stand', 'skin', 'strap', 'sd', 'gimbal', 'cacc', 'dacc', 'msd', 'reader', 'phold', 'plight', 'pmic', 'action', 'sbag'];
  /* (seq 2994) الستاندات: للقطعة الصغيرة الأخفّ أوّلاً، وللكبيرة الأثقل أوّلاً — من الارتفاع الأقصى المكتوب (سم) */
  function wr(x) { return x.why === MAYBEB ? 2 : /محوّل/.test(x.why) ? 1 : 0; }
  function standH(p) { var e = ent(p), t = (/الارتفاع الأقصى\s*([\d.]+)\s*(م|سم|m|cm)/.exec(e.spt) || /([\d.]+)\s*(cm|سم|m|م)(?![\wء-ي])/i.exec(e.n)); if (!t) return 0; var v = parseFloat(t[1]); return v < 10 ? v * 100 : v; }
  function words(n) { return uniq(String(n).toLowerCase().split(/[^a-z0-9\u0600-\u06ff]+/).filter(function (w) { return w.length > 2 && !/^(dji|canon|كانون)$/.test(w); })); }
  function relate(prod, all) {
    MEMO = MEMO || new WeakMap();
    var a = ent(prod), R = { acc: [], host: [], same: [], alt: [], near: [] }, price = Number(prod.price) || 0;
    (all || []).forEach(function (q) {
      if (!q || q === prod || String(q.id) === String(prod.id)) return; var b = ent(q), w;
      if (sameModel(a, b)) { R.same.push({ p: q, why: 'نفس الموديل', k: KIND[b.t] || 'أخرى', t: b.t }); return; }
      if ((w = fits(b, a))) { R.acc.push({ p: q, why: w, k: b.t === 'dacc' ? KD[kindD(b.n)] || 'ملحقات تانية' : KIND[b.t] || 'أخرى', t: b.t }); return; }
      if ((w = fits(a, b))) { R.host.push({ p: q, why: w, k: KIND[b.t] || 'أخرى', t: b.t }); return; }
      if (altOk(a, b)) R.alt.push({ p: q, why: a.t === 'other' ? 'من نفس القسم' : 'نفس النوع', k: KIND[b.t] || 'أخرى', t: b.t });
    });
    var o = function (x) { var i = ORD.indexOf(x.t); return i < 0 ? 99 : i; }, img = function (x) { return x.p.image_url ? 0 : 1; };
    var small = a.t === 'plight' || /تيوب/.test(a.sub), sd = function (x, y) { var h = standH(x.p), k = standH(y.p); return !h || !k ? (h ? 0 : 1) - (k ? 0 : 1) : small ? h - k : k - h; };
    ['acc', 'host', 'same'].forEach(function (k) { R[k].sort(function (x, y) { return (k === 'acc' && a.t === 'drone' ? dRank(x.p) - dRank(y.p) : o(x) - o(y)) || (x.t === 'stand' && y.t === 'stand' ? sd(x, y) : 0) || (x.t === 'mod' && y.t === 'mod' ? wr(x) - wr(y) : 0) || (x.k < y.k ? -1 : x.k > y.k ? 1 : 0) || img(x) - img(y) || (Number(x.p.price) || 0) - (Number(y.p.price) || 0); }); });
    R.alt.sort(function (x, y) { var d = function (z) { var v = Number(z.p.price) || 0; return price && v ? Math.abs(v - price) : 1e6 + (z.t === 'cam' ? Math.abs(knum(ent(z.p).key) - knum(a.key)) : 0); }; return d(x) - d(y) || img(x) - img(y); }); R.alt = R.alt.slice(0, 8);
    if (a.t === 'other' && GENERIC.test(a.sub)) R.alt = [];   /* قسم عامّ (متفرقات) ⇒ مو «بدائل»، بس «من القسم نفسه» */
    /* (المالك seq 3118 «لكلّ المنتجات بدون استثناء») ما إله ولا علاقة أكيدة ⇒ أقرب قطع من القسم نفسه، ومكتوب إنها من القسم مو توافق */
    if (!(R.acc.length + R.host.length + R.same.length + R.alt.length) && a.sub) {
      var mine = words(a.n), sc = function (z) { return words(ent(z.p).n).filter(function (w) { return mine.indexOf(w) >= 0; }).length; }, dp = function (z) { var v = Number(z.p.price) || 0; return price && v ? Math.abs(v - price) : 1e6; };
      R.near = (all || []).filter(function (q) { if (!q || q === prod || String(q.id) === String(prod.id)) return false; var b = ent(q); return b.sub === a.sub && b.main === a.main; })
        .map(function (q) { return { p: q, why: 'من القسم نفسه', k: a.sub, t: ent(q).t }; }).sort(function (x, y) { return sc(y) - sc(x) || dp(x) - dp(y) || img(x) - img(y); }).slice(0, 8);
    }
    return R;
  }
  var KD = { bat: 'بطاريات', chg: 'شواحن', grd: 'حماية', prp: 'مراوح', bag: 'حقائب وحوافظ', rc: 'ريموتات', gog: 'نظارات', mnt: 'حوامل وأجهزة إسقاط', flt: 'فلاتر', leg: 'أرجل هبوط', pad: 'منصّات هبوط', gmb: 'حماية الجيمبال', adp: 'محوّلات الآيباد والتابلت' };

  /* ── الرسم: القطعة بالنصّ وحواليها الأقرب من كلّ مجموعة (لغاية ١٢)، والقائمة الكاملة تحت ── */
  var G = [['acc', 'بيركب عليها وبيمشي معها', '#D5001C'], ['host', 'هي بتركب على', '#0f1219'], ['same', 'نفس الموديل', '#64748b'], ['alt', 'بدائل (بدل هالقطعة، ما بتركب معها)', '#94a3b8'], ['near', 'من القسم نفسه', '#cbd5e1']];
  function pick(R, max) {
    var out = [], q = G.map(function (x) { var seen = {}, first = [], rest = []; R[x[0]].forEach(function (r) { (seen[r.k] ? rest : first).push(r); seen[r.k] = 1; }); return { c: x[2], g: x[0], l: first.concat(rest) }; }), i = 0;
    while (out.length < max && q.some(function (z) { return z.l.length; })) { var z = q[i++ % q.length]; if (z.l.length) out.push({ r: z.l.shift(), c: z.c, g: z.g }); }
    return out.sort(function (x, y) { return G.findIndex(function (v) { return v[0] === x.g; }) - G.findIndex(function (v) { return v[0] === y.g; }); });
  }
  function pic(p, cls) { return p.image_url ? '<img class="' + cls + '" src="' + esc(p.image_url) + '" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement(\'span\'),{className:\'' + cls + '\'}))">' : '<span class="' + cls + '"></span>'; }
  function css() {
    if (document.getElementById('gmt-relnet-css')) return; var s = document.createElement('style'); s.id = 'gmt-relnet-css';
    s.textContent = '.rn{direction:rtl;font-family:inherit;color:#0f1219}.rn-map{position:relative;width:100%;max-width:560px;margin:0 auto;aspect-ratio:1}.rn-map svg{position:absolute;inset:0;width:100%;height:100%}' +
      '.rn-n{position:absolute;transform:translate(-50%,-50%);width:19%;border:0;background:none;padding:0;font:inherit;cursor:pointer;text-align:center;color:inherit}.rn-i{display:block;width:62%;aspect-ratio:1;margin:0 auto;border-radius:50%;background:#fff;border:2.5px solid var(--c);object-fit:contain;box-sizing:border-box}' +
      '.rn-n b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:10.5px;line-height:1.3;font-weight:700;margin-top:3px;background:rgba(255,255,255,.88);border-radius:6px;overflow-wrap:anywhere}.few .rn-n{width:25%}.few .rn-c,.rn-c{width:29%;cursor:default}.rn-c .rn-i{width:88%;border-width:4px}.rn-c b{font-size:12px;font-weight:900}' +
      '.rn-n[data-rn-kind="alt"] .rn-i{border-style:dashed;opacity:.62;filter:grayscale(.6)}.rn-n[data-rn-kind="alt"] b{color:#64748b}.rn-n em{display:inline-block;font-style:normal;font-size:10px;font-weight:900;color:#fff;background:#64748b;border-radius:99px;padding:1px 8px;margin-top:2px}' +
      '.rn-leg{display:flex;flex-wrap:wrap;gap:6px 14px;justify-content:center;font-size:11.5px;font-weight:800;margin:8px 0 2px}.rn-leg span{display:inline-flex;align-items:center;gap:5px}.rn-leg i{width:11px;height:11px;border-radius:50%;border:2.5px solid var(--c);box-sizing:border-box}' +
      '.rn-dg{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px}.rn-d{border:1px solid #e5e7eb;border-radius:14px;background:#fff;padding:10px 6px;font:inherit;cursor:pointer;color:inherit;--c:#e5e7eb}.rn-d b{display:block;font-size:12px;margin-top:6px}.rn-d small{color:#64748b;font-size:11px}.rn-s{margin-top:14px}.rn-s h4{margin:0 0 4px;font-size:14px;font-weight:900;border-inline-start:4px solid var(--c);padding-inline-start:8px}.rn-k{font-size:12px;color:#64748b;font-weight:800;margin:8px 0 2px}' +
      '.rn-r{display:flex;gap:10px;align-items:center;width:100%;border:0;border-bottom:1px solid #f1f5f9;background:none;padding:7px 0;font:inherit;color:inherit;text-align:start;cursor:pointer;min-height:44px}.rn-t{width:38px;height:38px;flex:none;border-radius:9px;object-fit:contain;background:#f8fafc}.rn-r span.x{flex:1;min-width:0;overflow-wrap:anywhere;font-size:13px;font-weight:700;line-height:1.4}.rn-r small{display:block;color:#64748b;font-weight:500;font-size:11.5px}.rn-r em{font-style:normal;font-size:12px;font-weight:800;white-space:nowrap;text-align:end}' +
      '.rn-m{border:1px solid #e2e8f0;background:#fff;border-radius:10px;padding:8px 14px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;margin-top:6px;min-height:44px}.rn-go{background:#D5001C;border-color:#D5001C;color:#fff}.rn-n:focus-visible,.rn-r:focus-visible,.rn-m:focus-visible{outline:3px solid #D5001C;outline-offset:2px}';
    document.head.appendChild(s);
  }
  function compatBox(p, store) {
    var L = uniq(String(p.compat || '').split('·').map(function (x) { return x.trim(); })).slice(0, 14);
    return L.length ? '<section class="rn-s" data-rn-compat style="--c:#0f1219"><h4>' + (store ? 'التوافق المسجّل' : 'التوافق المكتوب') + '</h4><div style="display:flex;flex-wrap:wrap;gap:6px">' + L.map(function (x) { return '<span style="border:1px solid #e2e8f0;background:#fff;border-radius:99px;padding:5px 11px;font-size:12px;font-weight:700">' + esc(x) + '</span>'; }).join('') + '</div></section>' : '';
  }
  function view(p, all, o) {
    var R = o.store ? relateStore(p, all) : relate(p, all), F = function (t) { return o.store ? FS[t] || t : t; }, N = pick(R, (g.innerWidth || 999) < 600 ? 8 : 12), n = N.length, stock = o.stock || function () { return null; };
    var pos = N.map(function (x, i) { var a = -Math.PI / 2 + 2 * Math.PI * i / n; return [50 + 39 * Math.cos(a), 48 + 38 * Math.sin(a)]; });
    var map = n ? '<div class="rn-map' + (n <= 8 ? ' few' : '') + '" data-rn-map><svg viewBox="0 0 100 100" aria-hidden="true">' + N.map(function (x, i) { return '<line x1="50" y1="48" x2="' + pos[i][0].toFixed(1) + '" y2="' + pos[i][1].toFixed(1) + '" stroke="' + x.c + '" stroke-width=".55"' + (x.g === 'alt' ? ' stroke-dasharray="1.5 1.5"' : '') + '/>'; }).join('') + '</svg>' +
      '<div class="rn-n rn-c" style="left:50%;top:48%;--c:#D5001C">' + pic(p, 'rn-i') + '<b>' + esc(p.name) + '</b></div>' +
      N.map(function (x, i) { return '<button type="button" class="rn-n" data-rn="' + esc(x.r.p.id) + '" data-rn-kind="' + x.g + '" title="' + esc(x.r.p.name + ' — ' + x.r.why) + '" style="left:' + pos[i][0].toFixed(1) + '%;top:' + pos[i][1].toFixed(1) + '%;--c:' + x.c + '">' + pic(x.r.p, 'rn-i') + (x.g === 'alt' ? '<em>بديل</em>' : '') + '<b>' + esc(x.r.p.name) + '</b></button>'; }).join('') + '</div>' +
      '<div class="rn-leg">' + G.filter(function (z) { return N.some(function (x) { return x.g === z[0]; }); }).map(function (z) { return '<span style="--c:' + z[2] + '"><i></i>' + esc(F(z[1])) + '</span>'; }).join('') + '</div>' : '';
    if (o.mapOnly) return map ? '<div class="rn">' + map + '</div>' : '';
    var row = function (r) { var s = stock(r.p), v = Number(r.p.price) || 0; return '<button type="button" class="rn-r" data-rn="' + esc(r.p.id) + '">' + pic(r.p, 'rn-t') + '<span class="x">' + esc(r.p.name) + '<small>' + esc(r.why) + '</small></span><em>' + (o.price ? '<span dir="ltr">' + esc(o.price(r.p)) + '</span>' : v ? '<span dir="ltr">' + esc(cash(v, r.p.id)) + '</span>' : '<span style="color:#64748b">بلا سعر</span>') + (s == null ? '' : '<small style="color:' + (s > 0 ? '#047857' : '#b91c1c') + '">' + (s > 0 ? 'متوفّر ' + s : 'مو متوفّر') + '</small>') + '</em></button>'; };
    var lists = G.map(function (x) {
      var L = R[x[0]]; if (!L.length) return ''; var ks = uniq(L.map(function (r) { return r.k; }));
      return '<section class="rn-s" data-rn-g="' + x[0] + '" style="--c:' + x[2] + '"><h4>' + F(x[1]) + ' (' + L.length + ')</h4>' + ks.map(function (k) {
        var l = L.filter(function (r) { return r.k === k; }); return (ks.length > 1 ? '<div class="rn-k">' + esc(k) + ' (' + l.length + ')</div>' : '') + l.slice(0, 4).map(row).join('') + (l.length > 4 ? '<div hidden>' + l.slice(4).map(row).join('') + '</div><button type="button" class="rn-m" data-rn-more>' + (o.store ? 'عرض البقية (' + (l.length - 4) + ')' : 'باقي ' + (l.length - 4)) + '</button>' : '');
      }).join('') + '</section>';
    }).join('');
    return '<div class="rn" data-relnet="' + esc(p.id) + '">' + (map || '<div style="text-align:center;color:#64748b;padding:28px 10px">' + (o.store ? 'لا توجد منتجات مرتبطة بهذا المنتج حالياً.' : 'ما في علاقات مؤكّدة لهالقطعة. إذا بتكتب توافقاتها بمواصفاتها بتطلع هون لحالها.') + '</div>') + compatBox(p, o.store) + lists + '</div>';
  }
  /* ── (المالك seq 2721 «شبكة العلاقات للمتجر») منتج المتجر ⇐ نفس شكل منتج الجرد: أقسام المتجر أسماؤها غير، والمواصفات قائمة سطور ──
     fromStore(p, path) · path(category_id) ⇒ [الرئيسي، الفرعي]. ما بينقل غير اللي الزبون شايفه أصلاً: بلا كمّيات ولا أرقام داخلية. */
  function fromStore(p, path) {
    var ids = (p.category_ids && p.category_ids.length ? [p.category_id].concat(p.category_ids) : [p.category_id]), P = ids.map(path).filter(function (x) { return x && x[0]; });
    var c = P.filter(function (x) { return !/حسب الاستخدام|كلّ الحقائب|مخفية/.test(x[0]); })[0] || P[0] || ['', ''], top = c[0], sub = c[1] || c[0], n = T(p.name), main = top, sp = {};
    (Array.isArray(p.specs) ? p.specs : []).forEach(function (x) { if (x && x.label) sp[x.label] = x.value; });
    if (/^كاميرات$/.test(sub) && /كانون|أوبن بوكس/.test(top)) { main = 'الكاميرات'; sub = 'كاميرات كانون'; }
    else if (/^عدسات|سيغما/.test(sub) || top === 'العدسات') { main = 'العدسات'; }
    else if (/^الدرونات/.test(top)) main = 'الدرونات';
    else if (/^إكسسوارات الكاميرا/.test(top)) {
      main = 'إكسسوارات الكاميرا';
      if (/^هودات/.test(sub)) sub = /فلتر|فلاتر|filter/i.test(n) ? 'فلاتر' : /كفر/.test(n) ? 'كفرات' : /غطا|اغطي|أغطي/.test(n) ? 'أغطية' : 'هودات';
      else if (/^ذواكر/.test(sub)) sub = /علبة/.test(n) ? 'حفظ الذواكر' : 'كروت';
      else if (sub === 'حقائب') sub = 'حقائب الكاميرا';
      else if (/قبض|battery grip|BG-?E|بطارية وهمية/i.test(n)) sub = 'بطاريات وشواحن';
      else if (/^\s*(?:ادابتر|أدابتر|adapter)/i.test(n)) sub = 'ادابتر';
    }
    else if (/^رؤوس الإضاءة/.test(sub)) sub = 'هيد لايت';
    else if (/^ألواح LED/.test(sub)) sub = 'بانيل ليد';
    else if (/^تيوب/.test(sub)) sub = 'تيوب لايت';
    else if (sub === 'سوفت بوكس ومعدّلات') sub = 'سوفت بوكس';
    else if (sub === 'ستاندات' && /إضاءة/.test(top)) sub = /حقيبة/.test(n) ? 'حقائب الستاندات' : 'ستاندات الإضاءة';
    else if (/^كروت/.test(sub)) sub = 'لوازم الصوت';
    var cp = [p.compat || ''], O = []; (p.options || []).forEach(function (t) { (t && t.values || []).forEach(function (v) { if (v && typeof v === 'object') { if (v.compat) cp.push(v.compat); O.push(v.name || ''); } }); });
    var q = { id: p.id, name: p.name, price: Number(p.price) || 0, cat_main: main, cat_sub: sub, compat: uniq(cp).join(' · '), alt_names: p.alt_names || '', brand: p.brand || '', specs: sp, image_url: (p.images || [])[0] || '' };
    if (main === 'إكسسوارات الكاميرا' && /هودات|فلاتر|أغطية/.test(sub) && O.length) q.rel_name = q.name + ' ' + O.join(' ');   /* «فلتر UV» بخيارات القطر */
    return q;
  }
  /* نصوص الزبون بالفصحى (6ع⁵) — نفس العلاقات بالضبط */
  var FS = { 'مايك بمدخل 3.5 مم': 'ميكروفون يعمل عبر مدخل 3.5 مم', 'ضوّ على قاعدة الكاميرا': 'إضاءة تُركَّب على قاعدة الفلاش في الكاميرا', 'إضاءة ماكرو على قاعدة الكاميرا': 'إضاءة ماكرو تُركَّب على قاعدة الفلاش في الكاميرا', 'مايك لهالكاميرا': 'ميكروفون متوافق مع الكاميرا', 'محوّل مايك للكاميرا': 'محوّل ميكروفون للكاميرا', 'عصا تمديد للجيمبال': 'عصا تمديد للمثبّت', 'كبل للريموت': 'كبل لجهاز التحكّم', 'حقيبة بتساعه مطوي': 'حقيبة تتّسع له مطويّاً', 'صغير لحربتها الصغيرة': 'مقاس صغير للحربة الصغيرة', 'بيركب بمحوّل Bowens': 'يُركَّب باستخدام محوّل Bowens مناسب', 'بيتركّب على المحوّل': 'يُركَّب على المحوّل', 'بيركب عليها وبيمشي معها': 'ملحقات متوافقة معه', 'هي بتركب على': 'يُستخدم مع', 'نفس الموديل': 'الموديل نفسه', 'بدائل (بدل هالقطعة، ما بتركب معها)': 'بدائل عنه (لا تُركَّب معه)', 'لتنظيف الكاميرا': 'لتنظيف الكاميرا', 'حزام بيناسب الكاميرا': 'حزام مناسب للكاميرا', 'جيمبال بيحملها': 'مثبّت (جيمبال) مناسب', 'بيقرا هالبطاقة': 'قارئ لهذه البطاقة', 'غطاء للبودي وللعدسة': 'غطاء لجسم الكاميرا وللعدسة', 'حلقات ماكرو بين الكاميرا والعدسة': 'حلقات ماكرو تُركَّب بين الكاميرا والعدسة', 'علبة لحفظ البطاقة': 'علبة لحفظ البطاقة', 'حافظة للجيمبال': 'حافظة لحمل المثبّت', 'ذراع لتثبيته': 'ذراع لتثبيتها', 'منصّة هبوط لأيّ درون': 'منصّة هبوط مناسبة', 'جهاز إسقاط لأيّ درون': 'جهاز إسقاط مناسب', 'حامل علوي لأيّ درون': 'حامل علوي مناسب', 'ذراع بيحمل العاكس': 'ذراع لحمل العاكس', 'قارئات بطاقات': 'قارئات البطاقات', 'عدسة بتركب عليها': 'عدسة متوافقة', 'بتركب بمحوّل EF-RF': 'متوافقة عبر محوّل EF-RF', 'بتركب بمحوّل EF-M': 'متوافقة عبر محوّل EF-M', 'مذكورة بالتوافق': 'مذكور في قائمة التوافق', 'لنفس الموديل بالاسم': 'مخصّص لهذا الموديل', 'لنفس الموديل بالضبط': 'مخصّص لهذا الموديل', 'هود لهالعدسة': 'هود لهذه العدسة', 'بيركب عراس الفلاش': 'يُركَّب على رأس الفلاش', 'تريغر نفس الماركة': 'مشغّل لاسلكي من العلامة نفسها', 'تريغر نفس النظام': 'مشغّل لاسلكي من النظام نفسه', 'تريغر على قاعدة الكاميرا': 'يُركَّب على قاعدة الفلاش في الكاميرا', 'بيومضه عن بُعد (قطعتين: وحدة عالكاميرا ووحدة تحت الفلاش)': 'تشغيل الفلاش عن بُعد (قطعتان: واحدة على الكاميرا وأخرى أسفل الفلاش)', 'بيشحنها': 'شاحن لهذه البطارية', 'نفس النوع': 'من النوع نفسه', 'من نفس القسم': 'من القسم نفسه', 'عدسة بحربة EF': 'عدسة بحربة EF مباشرة', 'حربة Bowens': 'تركيب Bowens', 'على قاعدة الفلاش': 'يُركَّب على قاعدة الفلاش', 'ملحقات تانية': 'ملحقات أخرى', 'ضوّ لتصوير الموبايل': 'إضاءة مناسبة لتصوير الهاتف', 'مايك لتصوير الموبايل': 'ميكروفون مناسب لتصوير الهاتف', 'ذراع بيركب عالستاند': 'ذراع يُركَّب على الستاند', 'خلفية بتتعلّق عليه': 'خلفية تُعلَّق عليه', 'بيشحنها (NP-F)': 'شاحن لبطاريات NP-F', 'مايكات': 'ميكروفونات', 'ملحقات المايك': 'ملحقات الميكروفون', 'ستاند للمايك': 'ستاند للميكروفون', 'كرت صوت للمايك': 'بطاقة صوت للميكروفون', 'مقبض مقابلات للمايك': 'مقبض مقابلات للميكروفون', 'ريموتات': 'أجهزة تحكّم', 'حوامل وأجهزة إسقاط': 'حوامل وأنظمة إسقاط', 'بطارية NP-F': 'بطارية NP-F مناسبة لها', 'شاحن بطارياتها': 'شاحن لبطارياتها', 'قبضة بطارية إلها': 'قبضة ببطارية مخصّصة لها', 'بتتحكّم فيها': 'جهاز التحكّم المتوافق معها', 'ملحق لهالريموت': 'ملحق لجهاز التحكّم هذا', 'براكيت بيحمل الفلاش مع الكاميرا': 'حامل (براكيت) للفلاش مع الكاميرا', 'براكيت للفلاش': 'حامل (براكيت) للفلاش', 'تريغر': 'مشغّلات لاسلكية' };
  var GENERIC = /متفرقات|لوازم أخرى|ملحقات أخرى|مخفية|^$/;
  function relateStore(p, all) {
    var R = relate(p, all); ['acc', 'host'].forEach(function (k) { R[k] = R[k].filter(function (r) { return !isMaybe(r.why); }); }); var f = function (r) { return { p: r.p, t: r.t, why: FS[r.why] || r.why, k: FS[r.k] || r.k }; };
    var pr = function (L) { var seen = {}, i = 0; L.forEach(function (r) { if (!(r.k in seen)) seen[r.k] = i++; }); return L.map(function (r, j) { return [seen[r.k], r.p.price > 0 ? 0 : 1, j, r]; }).sort(function (x, y) { return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; }).map(function (x) { return x[3]; }); };   /* المسعّر أوّلاً ضمن كلّ نوع */
    return { acc: pr(R.acc.map(f)), host: pr(R.host.map(f)), same: pr(R.same.map(f)), alt: pr(R.alt.map(f)), near: pr(R.near.map(f)) };
  }
  /* واجهة المتجر: كبسة على قطعة ⇒ بتصير بالنصّ · «عرض المنتج» ⇒ o.show(id) · السعر من o.price(p) تبع المتجر (بعملة الزبون) */
  function openStore(p, all, o) {
    return open(p, all, { store: true, price: o.price, show: o.show, onClose: o.onClose, link: o.link });
  }
  /* تجهيز منتج وحدة (بيتخزّن) — ليتوزّع الشغل على دفعات قبل count */
  /* مشاركة الشبكة: o.link(p) ⇒ رابط المتجر إن وُجد · بلا رابط ⇒ نصّ بالأسماء والأسعار (بلا كمّيات ولا كلفة) */
  function shareText(p, all, o) {
    var R = o.store ? relateStore(p, all) : relate(p, all), F = function (t) { return o.store ? FS[t] || t : t; }, out = [(o.store ? 'المنتجات المرتبطة بـ: ' : 'شبكة علاقات: ') + p.name];
    G.forEach(function (x) { var L = R[x[0]]; if (!L.length) return; out.push('', F(x[1]) + ':'); L.slice(0, 15).forEach(function (r) { var v = Number(r.p.price) || 0; out.push('• ' + r.p.name + (v ? ' — ' + (o.price && !o.cur ? o.price(r.p) : cash(v, r.p.inv_id || r.p.id, o.cur || 'usd')) : '')); }); });
    return out.join('\n');
  }
  /* (SH-F80 · سجلّ 3294) سعر العرض بالدولار أو بالليرة — cur فاضي = اختيار الشاشة */
  function curNow() { try { return g.GMTFx && g.GMTFx.disp ? g.GMTFx.disp() : 'usd'; } catch (_) { return 'usd'; } }
  function cash(v, pid, cur) { try { if (g.GMTFx && g.GMTFx.money) return g.GMTFx.money(v, { cur: cur || curNow(), pid: pid }); } catch (_) {} return '$' + v; }
  /* سؤال صغير مكان زرّ المشاركة: بأيّ عملة بيشوفها اللي رح توصله */
  function askCur(btn, o, go) {
    if (!(g.GMTFx && g.GMTFx.money)) { go(''); return; }
    var d = g.document, box = d.createElement('span'); box.setAttribute('data-rn-cur', ''); box.style.cssText = 'display:inline-flex;gap:6px;flex-wrap:wrap;align-items:center';
    box.innerHTML = '<b style="font-size:13px">' + (o.store ? 'المشاركة بالأسعار:' : 'شاركها بالأسعار:') + '</b><button type="button" class="rn-m" data-c="usd" style="margin:0">' + (o.store ? 'بالدولار' : 'بالدولار $') + '</button><button type="button" class="rn-m" data-c="syp" style="margin:0">' + (o.store ? 'بالليرة السورية' : 'بالليرة السورية') + '</button>';
    btn.hidden = true; btn.parentNode.insertBefore(box, btn);
    box.addEventListener('click', function (e) { var b = e.target.closest('[data-c]'); if (!b) return; e.stopPropagation(); box.remove(); btn.hidden = false; go(b.getAttribute('data-c')); });
  }
  function share(p, all, o) {
    o = o || {}; var url = o.link ? o.link(p) || '' : ''; if (url && o.cur) url = url.replace(/#|$/, function (h) { return (url.indexOf('?') < 0 ? '?' : '&') + 'cur=' + o.cur + h; }); var d = url ? { title: p.name, text: (o.store ? 'المنتجات المرتبطة بـ ' : 'شبكة علاقات ') + p.name, url: url } : { title: p.name, text: shareText(p, all, o) };
    var copy = function () { var t = url ? d.text + '\n' + url : d.text; g.navigator.clipboard.writeText(t).then(function () { say(o.store ? 'تم النسخ' : 'انتسخت'); }, function () { g.prompt('انسخ:', t); }); };
    var say = function (m) { if (g.showToast) g.showToast(m, 'success'); };
    if (g.navigator.share) g.navigator.share(d).catch(function (e) { if (!e || e.name !== 'AbortError') copy(); }); else copy();
  }
  /* (المالك) «اختار درونك»: موديلات الدرون اللي إلها ملحقات ⇒ كبسة بتفتح شبكتها */
  /* (STO-F115) كم ملحق لكلّ جهاز: بينحسب مرّة لكلّ قائمة منتجات. prep(all) بتحسبهم على دفعات قصيرة قبل ما تنفتح الصفحة ⇐ الشاشة ما بتعلّق */
  var AN = new WeakMap(), PAUSE = {}, till = 0, did = 0;
  function accN(p, all) { var M = AN.get(all); if (!M) AN.set(all, M = new Map()); var k = String(p.id), n = M.get(k); if (n === undefined) { if (till && did && performance.now() > till) throw PAUSE; did++; n = relate(p, all).acc.length; M.set(k, n); } return n; }
  async function prep(all) {
    for (var i = 0; i < 2000; i++) { till = performance.now() + 100; did = 0; try { devices(all); till = 0; return; } catch (e) { till = 0; if (e !== PAUSE) throw e; } await new Promise(function (r) { setTimeout(r, 0); }); }
  }
  function drones_(all) {
    MEMO = MEMO || new WeakMap(); var M = {};
    all.forEach(function (p) { var e = ent(p); if (e.t !== 'drone' || !e.key) return; var n = accN(p, all); if (!n) return; var c = M[e.key]; if (!c || n > c.n || n === c.n && !c.p.image_url && p.image_url) M[e.key] = { p: p, n: n, key: e.key, name: DNAME[e.key] || p.name.split(/\s*[—–|(]\s*/)[0].trim() }; });
    all.forEach(function (p) { var e = ent(p); if (e.t !== 'dacc') return; e.on.forEach(function (k) { if (M[k] || !DNAME[k]) return; var v = { id: 'drone:' + k, name: DNAME[k], cat_main: 'الدرونات', cat_sub: 'درونات', virtual: true, price: 0 }; M[k] = { p: v, n: accN(v, all), key: k, name: DNAME[k], virtual: true }; }); });
    return Object.keys(M).map(function (k) { return M[k]; }).filter(function (d) { return d.n; }).sort(function (a, b) { return a.name.localeCompare(b.name, 'en', { numeric: true }); });
  }
  /* (المالك «في عنّا قطع لدرونات ما منبيعها») موديل مذكور بتوافق قطعة وما عنّا درونه ⇒ بيبيّن كمان، بعنصر وهمي للشبكة */
  var DNAME = { mavicmini: 'DJI Mavic Mini', mavicair2: 'DJI Mavic Air 2', mavic3: 'DJI Mavic 3', mavic2: 'DJI Mavic 2', mavicpro: 'DJI Mavic Pro', litox1: 'DJI Lito X1', lito1: 'DJI Lito 1', djifpv: 'DJI FPV Drone', fimi: 'FIMI X8SE', tello: 'DJI Tello', air2: 'DJI Air 2', air2s: 'DJI Air 2S', air3: 'DJI Air 3', air3s: 'DJI Air 3S', avata: 'DJI Avata', avata2: 'DJI Avata 2', avata360: 'DJI Avata 360', mini2: 'DJI Mini 2', mini2se: 'DJI Mini 2 SE', minise: 'DJI Mini SE', mini3: 'DJI Mini 3', mini3pro: 'DJI Mini 3 Pro', mini4pro: 'DJI Mini 4 Pro', mini4k: 'DJI Mini 4K', mini5pro: 'DJI Mini 5 Pro', neo: 'DJI Neo', neo2: 'DJI Neo 2', flip: 'DJI Flip' };
  /* (المالك seq 3112) الأجهزة اللي الزبون بيكتب اسمها: الدرونات · الكاميرات (حتى اللي ما منبيعها ومذكورة بتوافق قطعة) · أجهزة التحكّم */
  function camName(k) { return 'Canon EOS ' + String(k).replace(/(II|III|IV)$/, ' Mark $1'); }
  function devices(all) {
    var out = drones_(all).map(function (d) { return { key: d.key, kind: 'drone', name: d.name, p: d.p, n: d.n }; }), cam = {}, rc = [];
    all.forEach(function (p) { var e = ent(p); if (e.t === 'cam' && e.key && (!cam[e.key] || !cam[e.key].image_url && p.image_url)) cam[e.key] = p; if (e.t === 'dacc' && kindD(e.n) === 'rc') rc.push(p); });
    all.forEach(function (p) { var e = ent(p); if (!/^(lens|bat|charger|grip|skin)$/.test(e.t)) return; (e.on || []).forEach(function (k) { if (!cam[k]) cam[k] = { id: 'cam:' + k, name: camName(k), cat_main: 'الكاميرات', cat_sub: 'كاميرات كانون', virtual: true, price: 0 }; }); });
    Object.keys(cam).sort(function (a, b) { return a.localeCompare(b, 'en', { numeric: true }); }).forEach(function (k) { var n = accN(cam[k], all); if (n) out.push({ key: k, kind: 'cam', name: camName(k), p: cam[k], n: n }); });
    rc.forEach(function (p) { var n = accN(p, all); if (n) out.push({ key: 'rc:' + p.id, kind: 'rc', name: p.name, p: p, n: n }); });
    return out;
  }
  function deviceKey(p) { MEMO = MEMO || new WeakMap(); var e = ent(p); return (e.t === 'drone' || e.t === 'cam') && e.key ? e.key : ''; }
  function chooseDrone(all, o) {
    o = o || {}; css(); MEMO = new WeakMap(); var L = drones_(all);
    var m = g.GMTModal.open({ title: 'اختر طائرتك', size: 'lg', id: 'gmt-drones', body: '<div class="rn"><p style="margin:0 0 10px;color:#64748b;font-size:13px">اختر الطائرة لترى الملحقات المتوافقة معها.</p><div class="rn-dg">' +
      L.map(function (d) { return '<button type="button" class="rn-d" data-rn-drone="' + esc(d.p.id) + '">' + pic(d.p, 'rn-i') + '<b>' + esc(d.name) + '</b><small>' + d.n + ' ملحقاً</small></button>'; }).join('') + (L.length ? '' : '<p>لا تتوفّر طائرات حالياً.</p>') + '</div></div>' });
    m.el.addEventListener('click', function (e) { var x = e.target.closest('[data-rn-drone]'); if (!x) return; var id = x.getAttribute('data-rn-drone'), d = L.find(function (z) { return String(z.p.id) === id; }); if (d) open(d.p, all, o); });
    return m;
  }
  function warm(p) { MEMO = MEMO || new WeakMap(); ent(p); }
  function count(p, all) { MEMO = MEMO || new WeakMap(); var R = relateStore(p, all); return R.acc.length + R.host.length + R.same.length + R.alt.length + R.near.length; }

  function open(p, all, o) {
    o = o || {}; css(); MEMO = new WeakMap(); var path = [p], m, TT = o.store ? 'المنتجات المرتبطة' : 'شبكة العلاقات';
    function back() { if (path.length < 2) return false; path.pop(); draw(); return true; }
    function draw() { var c = path[path.length - 1], sh = m.el.querySelector('[data-rn-show]'); if (sh) sh.hidden = !!c.virtual; m.setTitle(TT + (!o.store && path.length > 1 ? ' · ' + (path.length - 1) + ' خطوة' : '')); m.setBody(view(c, all, o)); m.body.scrollTop = 0; b.hidden = path.length < 2; }
    m = g.GMTModal.open({ title: TT, body: '', size: 'lg', id: 'gmt-relnet', onBack: back, onClose: o.onClose, footer: (o.store ? '<span class="cur-seg" role="group" aria-label="عملة عرض الأسعار"><button type="button" data-store-cur="usd"><b>$</b></button><button type="button" data-store-cur="syp"><b>ل.س</b></button></span>' : g.GMTFx && g.GMTFx.toggleHTML ? '<span data-fx-toggle>' + g.GMTFx.toggleHTML() + '</span>' : '') + (o.store ? '<button type="button" class="rn-m rn-go" data-rn-show style="margin:0">عرض هذا المنتج</button>' : '') + '<button type="button" class="rn-m" data-rn-share style="margin:0">' + (o.store ? 'مشاركة' : 'شارك الشبكة') + '</button><button type="button" class="rn-m" data-rn-back hidden style="margin:0">' + (o.store ? 'العودة إلى المنتج السابق' : 'رجوع للقطعة اللي قبل') + '</button>' });
    var b = m.el.querySelector('[data-rn-back]');
    m.el.addEventListener('click', function (e) {
      if (e.target.closest('[data-rn-back]')) { back(); return; }
      var sb = e.target.closest('[data-rn-share]'); if (sb) { askCur(sb, o, function (c) { share(path[path.length - 1], all, c ? Object.assign({}, o, { cur: c }) : o); }); return; }
      if (o.show && e.target.closest('[data-rn-show]')) { var id = path[path.length - 1].id; m.close(); o.show(id); return; }
      var mo = e.target.closest('[data-rn-more]'); if (mo) { mo.previousElementSibling.hidden = false; mo.remove(); return; }
      var x = e.target.closest('[data-rn]'); if (!x) return; var q = all.find(function (z) { return String(z.id) === x.getAttribute('data-rn'); }); if (q) { path.push(q); draw(); }
    });
    /* تبديل العملة والنافذة مفتوحة ⇐ الأسعار بتتبدّل مكانها */
    var rp = function () { if (!m.el || !g.document.contains(m.el)) { g.document.removeEventListener('gmt-fx-disp', rp); return; } var t = m.body.scrollTop; draw(); m.body.scrollTop = t; };
    g.document.addEventListener('gmt-fx-disp', rp);
    draw(); if (o.store && g.paintStoreCur) g.paintStoreCur(); return m;
  }
  /* (LNS-F61 · seq 2755 «لما نكتب أوردر بطارية إضافية قصدنا اللي بتتوافق مع المنتج، كاميرا أو إضاءة») «بطارية إضافية» · «شاحن دبل» بلا موديل ⇐ اللي بتركب على منتجات نفس الأوردر.
     generic(نصّ) ⇒ 'bat' | 'chg' | '' · extra(نصّ, منتجات الأوردر, الكلّ) ⇒ [{ p, on, sure }] — sure = مذكورة بالتوافق */
  function generic(t) {
    var s = String(t == null ? '' : t).toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/[ةه]/g, 'ه').replace(/[×x*]\s*\d+|\d+\s*[×x*]/g, ' ').replace(/[^a-z\u0600-\u06ff ]+/g, ' ').trim();
    if (/\d/.test(String(t).replace(/[×x*]\s*\d+|\d+\s*[×x*]/g, ' '))) return '';   /* فيه رقم موديل ⇐ مو عامّ */
    var W = s.split(/\s+/).filter(function (w) { return !/^(ال)?(اضافيه?|احتياطيه?|احتياط|تانيه?|ثانيه?|زياده|زايده|مع|و|عدد|واحده?|اصليه?|دبل|مزدوج|ثنائي|extra|spare|backup|dual|double|original|orgenal|second|usb|for|the|with)$/.test(w); });
    if (W.length !== 1) return ''; return /^(ال)?(بطاريه?|بطاريات|battery|batteries|battary|batary)$/.test(W[0]) ? 'bat' : /^(ال)?(شاحن|شواحن|charger)$/.test(W[0]) ? 'chg' : '';
  }
  function extra(t, hosts, all) {
    var k = generic(t), out = [], seen = {}; if (!k) return out;
    (hosts || []).forEach(function (h) {
      if (!h) return; var b = ent(h), add = function (p, sure) { if (seen[p.id]) { seen[p.id].sure = seen[p.id].sure || sure; return; } out.push(seen[p.id] = { p: p, on: h, sure: sure }); };
      relate(h, all).acc.forEach(function (r) { var e = ent(r.p); if (e.t === (k === 'bat' ? 'bat' : 'charger') || e.t === 'dacc' && kindD(e.n) === (k === 'bat' ? 'bat' : 'chg')) add(r.p, true); });
      if (/^(panel|head|tube|studio)$/.test(b.t) || h.cat_main === 'الإضاءة') { var np = /np-?f|f-?(550|570|750|770|960|970)/i, says = np.test([h.name, h.compat, h.description, b.spt].join(' ')); (all || []).forEach(function (p) { if ((k === 'bat' ? /بطاري|battery/i : /شاحن|charger/i).test(p.name || '') && /بطاريات/.test(p.cat_sub || '') && np.test((p.name || '') + ' ' + (p.compat || ''))) add(p, says); }); }
    });
    return out.sort(function (x, y) { return (y.sure - x.sure) || (/اصلي|أصلي|original|orgenal/i.test(y.p.name) - /اصلي|أصلي|original|orgenal/i.test(x.p.name)); });
  }

  /* (CAT-F21 · seq 2950 «شبكة علاقات المنتج تطلع في كل مكان حتى في الجرد») openById(معرّف) من أيّ شاشة: بيجيب اللي ناقصه لحاله (المحرّك + النافذة + المنتجات بلا كلفة).
     o.all = قائمة الصفحة إذا عندها كلّ المنتجات بمواصفاتها · o.stock(p) = عدّ المخزون تبعها */
  var LIB = null, SETP = null;
  function lib(n, u) { return g[n] ? Promise.resolve() : new Promise(function (ok, bad) { var x = g.document.createElement('script'); x.src = u; x.onload = ok; x.onerror = function () { bad(new Error(n)); }; g.document.head.appendChild(x); }); }
  function libs() { return LIB = LIB || Promise.all([lib('GMTCompatKB', 'gmt-compat-kb.js?v=20261215b2747'), lib('GMTKit', 'gmt-kit.js?v=20261215b2747'), lib('GMTModal', 'gmt-modal.js?v=20261215b1565'), lib('GMTFx', 'gmt-fx.js?v=20261215b1964').catch(function () {})]).catch(function (e) { LIB = null; throw e; }); }
  async function api(q) { var D = g.GMT_DB.MAIN, r = await fetch(D.url + '/rest/v1/' + q, { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }
  function setp() {
    if (SETP && Date.now() - SETP.at < 3e5) return SETP.p;
    var p = (async function () {
      var C = await api('inv_columns?select=key_name&is_branch=eq.true'), K = C.map(function (c) { return c.key_name; }).filter(function (k) { return /^[a-z_]+$/.test(k); }), A = [];
      for (var i = 0; ; i += 1000) { var L = await api('products?select=id,name,price,image_url,category,cat_main,cat_sub,compat,specs,alt_names,brand,store_url' + (K.length ? ',' + K.join(',') : '') + '&order=id.asc&limit=1000&offset=' + i); A = A.concat(L); if (L.length < 1000) break; }
      return { all: A, stock: function (x) { return K.reduce(function (s, k) { return s + (Number(x[k]) || 0); }, 0); } };
    })();
    SETP = { at: Date.now(), p: p }; p.catch(function () { SETP = null; }); return p;
  }
  /* رابط المتجر من الجرد: من store_url المحفوظ بالمنتج (#product=) */
  function storeLink(p) {
    var su = String(p.store_url || ''), m = /#product=([^&\s]+)/.exec(su), k = deviceKey(p) || (m ? 'p:' + decodeURIComponent(m[1]) : '');
    if (!k) return '';
    var base = m ? su : g.location && /^https?:/.test(g.location.protocol) ? new URL('store.html', g.location.href).href : '';   /* (seq 3112/3118) لكلّ منتج صفحة «كلّ ما يتوافق معه» بالمتجر */
    return base ? base.split('#')[0].split('?')[0] + '?direct=1#fit=' + encodeURIComponent(k) : '';
  }
  async function openById(id, o) {
    o = o || {}; var S; await libs(); S = o.all ? { all: o.all, stock: o.stock } : await setp();
    var p = S.all.find(function (x) { return String(x.id) === String(id); }); if (!p) { SETP = null; throw new Error('المنتج مو بالقائمة'); }
    return open(p, S.all, { stock: S.stock, onClose: o.onClose, link: storeLink });
  }

  g.GMTRelNet = { prep: prep, share: share, askCur: askCur, shareText: shareText, storeLink: storeLink, chooseDrone: chooseDrone, drones: drones_, compatBox: compatBox, devices: devices, deviceKey: deviceKey, view: function (p, all, o) { css(); MEMO = MEMO || new WeakMap(); return view(p, all, o || {}); }, openById: openById, list: function () { return libs().then(setp); }, warm: warm, generic: generic, extra: extra, relate: relate, open: open, fromStore: fromStore, relateStore: relateStore, openStore: openStore, count: count, _ent: ent, _cams: cams, _lenses: lenses };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.GMTRelNet;
})(typeof window !== 'undefined' ? window : globalThis);
