/* ═══════════════════════════════════════════════════════════════════════════
   gmt-print.js — GMT Print Engine (PRT-F07 · PROMPT 1 · المالك seq 2208)
   «محرك طباعة مركزي يفصل: تعريف الطابعة · إعدادات الوسائط · تصميم الملصقات · إرسال الأوامر · مراقبة النتائج»
   ─────────────────────────────────────────────────────────────────────────────
   الطبقات:
     ١) MODELS   : موديلات الطابعات المعروفة + ما هو مثبَت منها فعلاً (verified) وما هو غير مثبت — لا نفترض قصّاً آلياً ولا اكتشاف رول.
     ٢) MEDIA    : أنواع الوسائط (die-cut · continuous · gap · blackmark · thermal · a4) + مقاسات جاهزة/مخصّصة.
     ٣) config   : طابعات + رولات + إعدادات لكلّ (طابعة × رول) على حدة ⇒ localStorage + gmt_settings(print_config) فتبقى بعد تحديث الصفحة وتسجيل الدخول.
     ٤) validate : يمنع مهمّة مقاسها أكبر من قدرة الطابعة أو وسيطها غير صالح — ويشرح السبب قبل التنفيذ.
     ٥) drivers  : phomemo (بلوتوث · المثبَت) · system (طباعة النظام/A4). طابعة مستقبلية = driver جديد بلا مسّ التصميم.
     ٦) log      : سجلّ أخطاء/مهامّ تقنيّ (الطابعة · المهمّة · الوقت · السبب · نتيجة المعالجة).
   لا مفاتيح ولا بيانات اتّصال سريّة هنا — اسم الجهاز البلوتوثي فقط.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.GMTPrint) return;
  var LS = 'gmt_print_v1', LOGLS = 'gmt_print_log_v1', DONELS = 'gmt_print_done_v1', KEY = 'print_config', DB = 'gmt_print';
  var doc = global.document;
  var now = function () { return new Date().toISOString(); };
  var uid = function (p) { return (p || 'x') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); };
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var num = function (v, d) { var n = Number(v); return isFinite(n) ? n : d; };

  /* ══ ١) موديلات الطابعات ══ verified = ما تثبّت من الكود/البروتوكول المفتوح ولا نعرض غيره كحقيقة */
  var MODELS = {
    /* rollMaxD: أكبر قطر رول بيوسع (مم) — من دليل M110 «57×φ50» وصفحة الشركة؛ M102 نفس الشركة ونفس عرض الورق وما إلها رقم منشور لحالها (PRT-F26 · seq 2745) */
    'phomemo-m110': { rollMaxD: 50, name: 'Phomemo M110 / M110 Pro', protocol: 'phomemo', conns: ['bluetooth'], dpi: 203, maxW: 50, printW: 48, autoCut: false, mediaDetect: false,
      prefixes: ['M110', 'M1', 'Phomemo', 'Q'], paperTypes: ['die-cut', 'gap', 'blackmark', 'continuous', 'thermal'],
      verified: { dpi: true, protocol: true, gapCmd: true, maxW: false, autoCut: false, mediaDetect: false },
      note: '٢٠٣ نقطة/إنش (٨ نقاط/مم) والبروتوكول مثبتان بالاختبار على البايتات. عرض الرول ٢٠–٥٠مم والطباعة الفعلية ٤٨مم (مواصفات المصنّع — لم تُختبر على الجهاز). القصّ الآلي واكتشاف الرول: غير مدعومين/غير مثبتين.' },
    /* (PRT-F30 · طابعة المالك) QUIN M102 (عائلة Q485 · تطبيق Print Master): نفس أوامر M110/M120، وبتعطي «إذن» لكلّ دفعة على FF03 */
    'quin-m102': { rollMaxD: 50, name: 'QUIN M102', protocol: 'phomemo', conns: ['bluetooth'], dpi: 203, maxW: 50, printW: 48, autoCut: false, mediaDetect: false,
      prefixes: ['M102', 'Q485'], paperTypes: ['die-cut', 'gap', 'blackmark', 'continuous', 'thermal'], defMedia: [40, 30, 'die-cut'],   /* (C2351) رول المالك الدائم للباركودات: White-4030 مقطّع 40×30 */
      verified: { dpi: true, protocol: false, gapCmd: false, maxW: false, autoCut: false, mediaDetect: false },
      note: '٢٠٣ نقطة/إنش (من شاشة الطابعة). أوامرها من عائلة M110، والإرسال بينظّم حاله حسب إذن الطابعة. جرّب «دفعة مرقّمة» من 🧪 اختبارات للتأكّد على ورقك.' },
    /* (PRT-F96 · seq 3055) طابعة القطّة: رول حراري ٥٨ متّصل بس. بتنوصل من نفس محرّك البلوتوث، وأوامرها بيختارها المحرّك لمّا تنوصل */
    'yhk-58': { rollMaxD: 40, name: 'طابعة القطّة YHK (رول حراري ٥٨)', protocol: 'phomemo', conns: ['bluetooth'], dpi: 203, maxW: 58, printW: 48, autoCut: false, mediaDetect: false,
      prefixes: ['YHK'], paperTypes: ['continuous', 'thermal'], verified: { dpi: true, protocol: false, autoCut: false, mediaDetect: false },
      note: 'رولها حراري متّصل، والقصّ باليد. سكّر تطبيقها قبل ما تربطها، لأنّها بتقبل وصل واحد بس.' },
    'system': { name: 'طابعة النظام (ويندوز · أندرويد · A4)', protocol: 'system', conns: ['system'], dpi: null, maxW: null, autoCut: false, mediaDetect: false,
      prefixes: [], paperTypes: ['a4', 'sheet'], verified: {},
      note: 'تُرسَل المهمّة لنافذة طباعة النظام؛ اسم الطابعة وعرض الورق يظلّان بيد النظام (المتصفّح لا يكشفهما).' },
    'xprinter': { name: 'Xprinter (موديل عريض — تحقّق من الدليل)', protocol: 'transport', conns: ['usb', 'serial'], dpi: 203, maxW: 104, language: 'TSPL', languages: ['TSPL', 'ESC/POS'], prefixes: ['Xprinter', 'XP-'], paperTypes: ['die-cut', 'gap', 'blackmark', 'continuous', 'thermal'], verified: {}, note: 'اسم عائلة عامّ. TSPL هو الاختيار الابتدائي فقط؛ طابق لغة الطباعة ومعدل Serial مع دليل موديلك قبل الاستخدام. لا يُفترض PID/VID أو دعم كل موديل.' },
    'tsc': { name: 'TSC (موديل عريض — تحقّق من الدليل)', protocol: 'transport', conns: ['usb', 'serial'], dpi: 203, maxW: 104, language: 'TSPL', languages: ['TSPL', 'ESC/POS'], prefixes: ['TSC'], paperTypes: ['die-cut', 'gap', 'blackmark', 'continuous', 'thermal'], verified: {}, note: 'اسم عائلة عامّ. صيغة TSPL ومقاس الوسيط وسرعة Serial يجب تأكيدها من دليل الجهاز الفعلي.' },
    'zebra': { name: 'Zebra (موديل عريض — تحقّق من الدليل)', protocol: 'transport', conns: ['usb', 'serial'], dpi: 203, maxW: 104, language: 'TSPL', languages: ['TSPL', 'ESC/POS'], prefixes: ['Zebra', 'ZD', 'GK'], paperTypes: ['die-cut', 'gap', 'blackmark', 'continuous', 'thermal'], verified: {}, note: 'اسم عائلة عامّ. لا يُفترض أن كلّ أجهزة Zebra تقبل TSPL؛ اختر اللغة المطابقة لدليل الطابعة قبل الإرسال.' },
    'munbyn': { name: 'MUNBYN (موديل عريض — تحقّق من الدليل)', protocol: 'transport', conns: ['usb', 'serial'], dpi: 203, maxW: 104, language: 'TSPL', languages: ['TSPL', 'ESC/POS'], prefixes: ['MUNBYN', 'ITPP'], paperTypes: ['die-cut', 'gap', 'blackmark', 'continuous', 'thermal'], verified: {}, note: 'اسم عائلة عامّ. تأكّد من لغة الأوامر والطول والعرض وسرعة Serial من دليل الموديل المحدّد.' },
    'wide-label': { name: 'ملصقات عريضة (TSPL/ESC-POS)', protocol: 'transport', conns: ['usb', 'serial'], dpi: 203, maxW: 104, language: 'TSPL', languages: ['TSPL', 'ESC/POS'], prefixes: [], paperTypes: ['die-cut', 'gap', 'blackmark', 'continuous', 'thermal'], verified: {}, note: 'موديل عامّ للطابعات العريضة؛ فعّل USB/Serial بعد التحقّق من بروتوكول الطابعة الفعلي ومقاس الوسيط. لا VID/PID مفترض ولا إعداد baud موحّد.' },
    'other-bt': { name: 'طابعة أخرى (بلوتوث) — يدوي', protocol: 'none', conns: [], dpi: null, maxW: null, autoCut: false, mediaDetect: false,
      prefixes: [], paperTypes: [], verified: {}, note: 'تُسجَّل للمرجع فقط — لا driver لها بعد (لا يُعرض اتّصال غير قابل للتنفيذ).' }
  };

  /* (PRT-Y02) كيف منوصل لكلّ عيلة — منفصل عن أوامر الطباعة. القيم نفسها اللي بيستعملها محرّك البلوتوث (الاختبار بيقارنهم) */
  var LINKS = {
    phomemo: { via: 'بلوتوث', service: 'ff00', write: 'ff02', notify: 'ff03', chunk: 128, lang: 'Phomemo ESC' },
    yhk: { via: 'بلوتوث أو بلوتوث عادي', service: '49535343-fe7d-4ae5-8fa9-9fafd205e455', write: '49535343-8841', notify: '', chunk: 128, lang: 'ESC/POS' },
    transport: { via: 'كبل USB أو Serial', lang: '' }, system: { via: 'نافذة طباعة الجهاز', lang: '' }, none: { via: '', lang: '' }
  };

  /* ══ ٢) الوسائط ══ */
  var MEDIA_TYPES = {
    'die-cut':   { name: 'ملصقات مقصوصة مسبقاً (Die-cut)', fixedH: true,  gap: true,  mark: false, continuous: false },
    'gap':       { name: 'رول بفواصل (Gap)',               fixedH: true,  gap: true,  mark: false, continuous: false },
    'blackmark': { name: 'رول بعلامة سوداء (Black Mark)',  fixedH: true,  gap: false, mark: true,  continuous: false },
    'continuous':{ name: 'رول أبيض متّصل (Continuous) — قصّ يدوي', fixedH: false, gap: false, mark: false, continuous: true },
    'thermal':   { name: 'ورق حراري متّصل (Thermal)',      fixedH: false, gap: false, mark: false, continuous: true },
    'a4':        { name: 'أوراق ملصقات A4 (متعدّدة)',       fixedH: true,  gap: false, mark: false, continuous: false }
  };

  /* وقت الطباعة: «المحافظة — المنطقة» فقط، بلا أيّ تفصيل للموقع (المالك seq 2228/2231/2260/2261 · الدراسة: docs/studies/PRT-F22.md).
     ١) نشيل الهاتف وما بعد «·» والأقواس · ٢) نشيل اسم شركة الشحن وحشو «شحن/شركة/فرع/توصيل» (الشركة مكتوبة لحالها) · ٣) المحافظة من أيّ مكان بالنصّ وباسمها الموحّد
     ٤) المنطقة = أوّل جزء باقٍ، بلا «خلف/جانب…» بأوّله، ونوقف عند أوّل كلمة تفصيل (شارع/بناء/مقابل…) وبحدّ ٣ كلمات. */
  var words = function (x) { return String(x).trim().split(/\s+/).filter(Boolean); }, setOf = function (x) { var o = {}; words(x).forEach(function (w) { o[w] = 1; }); return o; };
  var PREP = setOf('خلف جانب جنب بجانب مقابل قرب أمام امام فوق تحت غرب شرق شرقي غربي شمال جنوب منتصف قبل بعد عند');
  var CUT = Object.assign(setOf('شارع ش بناء بناية طابق ط رقم مبنى ساحة هاتف موبايل فندق مول مفرق دخلة صيدلية كازية مدرسة جامع طريق أول اول'), PREP);
  var NOISE = setOf('شركة شركه شحن الشحن للمنزل للبيت مع فرع حصرا حصراً غالبا غالباً او أو توصيل الى إلى العنوان عنوان مدينة محافظة');
  var CARR = setOf('المفتي مفتي القدموس قدموس القدوس قدوس مسارات الرافدين الرافظين هافال سات شوفير الأهلية الاهلية بابل');
  var GOVS = [['ريف دمشق'], ['دير الزور', 'ديرالزور', 'دير الزور'], ['دمشق', 'الشام'], ['حلب'], ['حمص'], ['حماة', 'حماه'], ['اللاذقية', 'لاذقية', 'اللاذقيه', 'لاذقيه'], ['طرطوس'], ['إدلب', 'ادلب', 'أدلب'], ['درعا'], ['السويداء', 'سويداء', 'السويدا'], ['القنيطرة', 'قنيطرة'], ['الرقة', 'رقة', 'الرقه'], ['الحسكة', 'حسكة', 'الحسكه']];
  function findGov(w) {   /* أوّل محافظة بترتيب النصّ */
    for (var i = 0; i < w.length; i++) for (var g = 0; g < GOVS.length; g++) for (var k = 0; k < GOVS[g].length; k++) { var p = GOVS[g][k].split(' '); if (w.slice(i, i + p.length).join(' ') === p.join(' ')) return { name: GOVS[g][0], at: i, n: p.length }; }
    return null;
  }
  function shortArea(addr) {
    var t = String(addr || '').replace(/☎.*$/, '').replace(/(?:\+?[\d٠-٩][\d٠-٩\s-]{6,})/g, ' ').split('·')[0].replace(/[().\[\]«»"]/g, ' ').replace(/\s+/g, ' ').trim(), last = '', gov = '';
    var seg = t.split(/\s*[—–|،,\/\n]\s*|\s*-\s+|\s+-\s*/).map(function (x) { return words(x.replace(/[0-9٠-٩+]{4,}|\+/g, ' ')).filter(function (w) { if (CARR[w]) last = w; return !CARR[w] && !NOISE[w]; }); });
    for (var i = 0; i < seg.length && !gov; i++) { var g = findGov(seg[i]); if (g) { gov = g.name; seg[i] = seg[i].slice(0, g.at).concat(seg[i].slice(g.at + g.n)); } }
    var area = function (w) {
      w = w.slice(); while (w.length > 1 && PREP[w[0]]) w.shift(); if (w.length === 1 && CUT[w[0]]) return '';
      var n = w.length; for (var k = 1; k < w.length; k++) if (CUT[w[k]] || w[k] === w[0]) { n = k; break; }
      n = Math.min(n, 3); if (w[n] && /^[0-9٠-٩]{1,3}$/.test(w[n]) && !CUT[w[n]]) n++;   /* «وحدة 18» · «المزة 86»: الرقم من اسم المنطقة */
      w = w.slice(0, n); return w.every(function (x) { return /^[0-9٠-٩]+$/.test(x); }) ? '' : w.join(' ');
    };
    if (gov) {   /* «حلب فندق كذا» = تفصيل لا منطقة، أمّا «حلب — شارع كذا» فاسم فرع */
      var f = seg.filter(function (x) { return x.length; }), a = f.length ? area(f[0]) : '';
      if (a && seg.length < 2 && CUT[f[0][0]] && !PREP[f[0][0]] && !/^(ساحة|مول)$/.test(f[0][0])) a = '';
      var fg = a && findGov(words(a)); return a && !(fg && fg.name === gov && fg.n === words(a).length) ? gov + ' — ' + a : gov;   /* «حلب — حلب الجديدة» منطقة، «حلب — حلب» لأ */
    }
    var L = seg.filter(function (x) { return x.length; }), one = L.length ? area(L[0]) : ''; if (!one) return last;
    var two = L.length > 1 && !CUT[L[1][0]] ? area(L[1]) : ''; return two && two !== one ? one + ' — ' + two : one;
  }
  var PRESETS = [
    ['40×30 مم', 'die-cut', 40, 30], ['50×30 مم', 'die-cut', 50, 30], ['40×20 مم', 'die-cut', 40, 20], ['30×20 مم', 'die-cut', 30, 20],
    ['50×25 مم', 'die-cut', 50, 25], ['30×15 مم', 'die-cut', 30, 15], ['48×30 مم', 'die-cut', 48, 30], ['100×150 مم (ملصق شحنة)', 'die-cut', 100, 150], ['48×66 مم (ملصق أوردر)', 'die-cut', 48, 66], ['50×80 مم', 'die-cut', 50, 80], ['ورقة A4', 'a4', 210, 297]
  ];
  function newMedia(o) {
    o = o || {};
    return { id: o.id || uid('m'), name: o.name || 'رول جديد', type: MEDIA_TYPES[o.type] ? o.type : 'die-cut', w: num(o.w, 40), h: num(o.h, 30), gap: num(o.gap, 3),
      margins: { t: num(o.margins && o.margins.t, 2), r: num(o.margins && o.margins.r, 2), b: num(o.margins && o.margins.b, 2), l: num(o.margins && o.margins.l, 2) },
      orient: o.orient === 'landscape' ? 'landscape' : 'portrait', sensor: o.sensor || (o.type === 'blackmark' ? 'mark' : (o.type === 'continuous' || o.type === 'thermal') ? 'none' : 'gap'),
      feed: o.feed || 'auto', cutGap: num(o.cutGap, 3), printers: o.printers || [], at: now() };
  }
  /* منطقة الطباعة الفعلية = المقاس − الهوامش */
  function printArea(m) { return { w: +(m.w - m.margins.l - m.margins.r).toFixed(2), h: +(m.h - m.margins.t - m.margins.b).toFixed(2) }; }

  /* ══ ٣) الإعدادات ══ */
  function emptyCfg() { return { v: 1, at: '', printers: [], media: PRESETS.map(function (p) { return newMedia({ id: 'preset_' + p[2] + 'x' + p[3] + p[1], name: p[0], type: p[1], w: p[2], h: p[3] }); }), profiles: {}, def: { printer: '', media: '' } }; }
  var C = null;
  function load() {
    if (C) return C;
    try { C = JSON.parse(global.localStorage.getItem(LS) || 'null'); } catch (_) { C = null; }
    if (!C || !C.printers) C = emptyCfg();
    if (!C.profiles) C.profiles = {}; if (!C.def) C.def = { printer: '', media: '' };
    return C;
  }
  function emit() { try { global.dispatchEvent(new CustomEvent('gmt-print-changed')); } catch (_) {} }
  function store() { try { global.localStorage.setItem(LS, JSON.stringify(C)); } catch (_) {} }
  function save(noSync) {
    C.at = now(); if (!noSync) meta({ dirty: 1 });
    store(); emit(); if (!noSync) sync(); return C;
  }
  /* مزامنة gmt_settings(print_config) — لا تُرفع إلا الطابعات/الرولات/الإعدادات (بلا أيّ سرّ).
     (PRT-F46) كان «آخر كتابة تغلب»: جهاز جديد بيعمل طابعة افتراضية قبل ما يقرا المحفوظ وبيكتب فوقه ⇒ ضاع ضبط مكان الطباعة وتكرّرت «Phomemo M110».
     هلّق: كلّ جهاز بيتذكّر آخر نسخة شافها (seen) وإذا عنده تعديل ما انرفع (dirty)، وقبل أيّ كتابة بيقرا المحفوظ وبيدمج بنداً بنداً (الأحدث بيغلب، والمحذوف gone ما بيرجع). */
  var META = LS + '_sync', chain = Promise.resolve();
  function meta(patch) { var m = {}; try { m = JSON.parse(global.localStorage.getItem(META) || '{}') || {}; } catch (_) {} if (patch) { Object.assign(m, patch); try { global.localStorage.setItem(META, JSON.stringify(m)); } catch (_) {} } return m; }
  function autoPrinter(p, cfg) { return (p.auto || (p.model === 'phomemo-m110' && p.name === 'Phomemo M110')) && !p.device && !p.detected && !Object.keys(cfg.profiles || {}).some(function (k) { return k.indexOf(p.id + '|') === 0; }); }
  function bare(m) { var c = clone(m); delete c.at; return JSON.stringify(c); }
  function merge(L, R) {
    var out = clone(R), gone = Object.assign({}, R.gone || {}, L.gone || {}), fresh = {}; emptyCfg().media.forEach(function (m) { fresh[m.id] = bare(m); });
    out.profiles = out.profiles || {}; out.media = out.media || []; out.def = out.def || { printer: '', media: '' };
    var join = function (a, b, skip) { b.forEach(function (x) { var i = -1; a.forEach(function (y, k) { if (y.id === x.id) i = k; }); if (i < 0) { if (!skip(x, false)) a.push(clone(x)); } else if (!skip(x, true) && String(x.at || '') > String(a[i].at || '')) a[i] = clone(x); }); return a.filter(function (x) { return !gone[x.id]; }); };
    out.printers = join(out.printers, L.printers || [], function (p, both) { return !both && R.printers.length > 0 && autoPrinter(p, L); });
    out.media = join(out.media, L.media || [], function (m) { return fresh[m.id] === bare(m); });
    Object.keys(L.profiles || {}).forEach(function (k) { var a = out.profiles[k], b = L.profiles[k]; if (!a || String(b.at || '') >= String(a.at || '')) out.profiles[k] = clone(b); });
    Object.keys(out.profiles).forEach(function (k) { if (gone[k.split('|')[0]] || gone[k.split('|')[1]]) delete out.profiles[k]; });
    var has = function (l, id) { return !!id && l.some(function (x) { return x.id === id; }); }, d = L.def || {};
    if (has(out.printers, d.printer)) out.def.printer = d.printer; if (has(out.media, d.media) && d.media) out.def.media = d.media;
    if (!has(out.printers, out.def.printer)) out.def.printer = out.printers[0] ? out.printers[0].id : ''; if (out.def.media && !has(out.media, out.def.media)) out.def.media = out.media[0] ? out.media[0].id : '';
    if (d.route || out.def.route) { var rt = Object.assign({}, out.def.route, d.route); Object.keys(rt).forEach(function (k) { if (!has(out.printers, rt[k])) delete rt[k]; }); out.def.route = rt; }
    if (Object.keys(gone).length) out.gone = gone;
    return out;
  }
  function remote(d) {   /* ⇒ الإعدادات المحفوظة · null = ما في محفوظ · وبيرمي إذا القراءة فشلت (ما منكتب عالعمياني) */
    return global.fetch(d.url + '/rest/v1/gmt_settings?key=eq.' + KEY + '&select=value', { headers: { apikey: d.key, Authorization: 'Bearer ' + d.key } })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (rows) { var v = rows && rows[0] && rows[0].value; if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { v = null; } } return v && v.printers ? v : null; });
  }
  /* بياخد المحفوظ: ما عندي تعديل ⇒ بدّله كلّه · عندي ⇒ دمج. بيرجّع true إذا تغيّر شي */
  function take(v) {
    if (!v) return false; var m = meta(); load(); if (m.seen && v.at === m.seen) return false;
    var mine = m.dirty || (!m.seen && C.at && String(C.at) > String(v.at || ''));
    C = mine ? merge(C, v) : clone(v); if (!C.profiles) C.profiles = {}; if (!C.def) C.def = { printer: '', media: '' }; meta(mine && !m.dirty && JSON.stringify(C) !== JSON.stringify(v) ? { seen: v.at || '', dirty: 1 } : { seen: v.at || '' }); store(); emit(); return true;
  }
  function dbInfo() { var d = global.GMT_DB && global.GMT_DB.MAIN; return d && d.url ? d : null; }
  function sync() {
    var d = dbInfo(); if (!d) return Promise.resolve({ ok: false, why: 'لا اتصال بالقاعدة' });
    var H = { apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' };
    var go = function () {
      return remote(d).then(function (v) {
        take(v);
        /* (سجلّ الأخطاء «نفس عملية الكتابة تكرّرت» · الأوردرات وإعدادات الأجهزة) حفظين ورا بعض: الأوّل رفع كلّ شي ⇒ التاني ما عاد يكتب نفس المحتوى مرّة تانية */
        if (v && JSON.stringify(Object.assign({}, v, { at: '' })) === JSON.stringify(Object.assign({}, C, { at: '' }))) { C.at = v.at; store(); meta({ seen: v.at || '', dirty: 0 }); return { ok: true, why: '' }; }
        C.at = now(); store(); var at = C.at;
        return global.fetch(d.url + '/rest/v1/gmt_settings?on_conflict=key', { method: 'POST', headers: H, body: JSON.stringify({ key: KEY, value: JSON.stringify(C) }) })
          .then(function (r) { if (r.ok) meta(C.at === at ? { seen: at, dirty: 0 } : { seen: at }); return { ok: r.ok, why: r.ok ? '' : 'HTTP ' + r.status }; });
      }).catch(function (e) { return { ok: false, why: e && e.message }; });
    };
    return (chain = chain.then(go, go));   /* حفظين ورا بعض ⇒ واحد ورا التاني */
  }
  function pull() {
    var d = dbInfo(); if (!d) return Promise.resolve(false);
    var go = function () { return remote(d).then(take).catch(function () { return false; }); };
    return (chain = chain.then(go, go)).then(function (ch) { if (meta().dirty) sync(); return ch; });   /* تعديل ما انرفع (كان النت مقطوع) ⇒ بيرتفع هلّق */
  }

  /* — طابعات — */
  function newPrinter(o) {
    o = o || {}; var m = MODELS[o.model] || MODELS['phomemo-m110'], mid = MODELS[o.model] ? o.model : 'phomemo-m110';
    return { id: o.id || uid('p'), name: o.name || m.name, model: mid, conn: o.conn || (m.conns[0] || ''), enabled: o.enabled !== false, dpi: o.dpi || m.dpi, maxW: o.maxW || m.maxW,
      language: o.language || m.language || 'TSPL', serialBaudRate: Math.max(1200, Math.min(921600, parseInt(o.serialBaudRate, 10) || 9600)), device: o.device || null, detected: o.detected || null, lastError: '', lastOk: '', at: now() };
  }
  function printers() { return load().printers; }
  function getPrinter(id) { return printers().filter(function (p) { return p.id === id; })[0] || null; }
  function addPrinter(o) { var p = newPrinter(o); load().printers.push(p); if (!C.def.printer) C.def.printer = p.id; save(); return p; }
  function updatePrinter(id, patch) { var p = getPrinter(id); if (!p) return null; var was = p.model; Object.keys(patch || {}).forEach(function (k) { if (k !== 'id') p[k] = patch[k]; }); delete p.auto; p.at = now(); save();
    /* (C2351) أوّل ما تتعرّف الطابعة على موديلها ⇒ رولها المعروف يصير الافتراضي (مرّة وحدة — بعدها اختيار المالك بيضلّ) */
    var dm = patch && patch.model && patch.model !== was && MODELS[patch.model] && MODELS[patch.model].defMedia; if (dm && C.def.printer === p.id) { p.defMediaDone = true; mediaForSize(dm[0], dm[1], dm[2]); }
    return p; }
  function removePrinter(id) {
    load().printers = C.printers.filter(function (p) { return p.id !== id; }); (C.gone = C.gone || {})[id] = now();
    Object.keys(C.profiles).forEach(function (k) { if (k.indexOf(id + '|') === 0) delete C.profiles[k]; });   /* إعدادات الطابعة المحذوفة فقط — لا تمسّ غيرها */
    if (C.def.printer === id) C.def.printer = C.printers[0] ? C.printers[0].id : ''; var rt = C.def.route || {}; Object.keys(rt).forEach(function (k) { if (rt[k] === id) delete rt[k]; }); save(); return true;
  }
  function setDefaultPrinter(id) { if (getPrinter(id)) { load().def.printer = id; save(); } return C.def.printer; }

  /* — وسائط — */
  function mediaList() { return load().media; }
  function getMedia(id) { return mediaList().filter(function (m) { return m.id === id; })[0] || null; }
  function addMedia(o) { var m = newMedia(o); load().media.push(m); if (!C.def.media) C.def.media = m.id; save(); return m; }
  function updateMedia(id, patch) {
    var m = getMedia(id); if (!m) return null;
    Object.keys(patch || {}).forEach(function (k) { if (k === 'margins') Object.assign(m.margins, patch.margins); else if (k !== 'id') m[k] = patch[k]; }); m.at = now(); save(); return m;
  }
  function copyMedia(id, name) { var m = getMedia(id); if (!m) return null; var c = clone(m); c.id = uid('m'); c.name = name || (m.name + ' (نسخة)'); c.at = now(); load().media.push(c); save(); return c; }
  function removeMedia(id) {
    load().media = C.media.filter(function (m) { return m.id !== id; }); (C.gone = C.gone || {})[id] = now();
    Object.keys(C.profiles).forEach(function (k) { if (k.slice(-(id.length + 1)) === '|' + id) delete C.profiles[k]; });
    if (C.def.media === id) C.def.media = C.media[0] ? C.media[0].id : ''; save(); return true;
  }
  function setDefaultMedia(id) { if (getMedia(id)) { load().def.media = id; save(); } return C.def.media; }

  /* — إعدادات (طابعة × رول): كلّ زوج مستقلّ ولا تتداخل — */
  var PROF_DEF = { speed: 5, dens: 12, orient: 'portrait', offX: 0, offY: 0, head: 0, headX: 0, headY: 0, feed: 0, feedAfter: 0, copies: 1, dpi: 0, scale: 100 };
  function settingsFor(pid, mid) { return Object.assign({}, PROF_DEF, (load().profiles[pid + '|' + mid]) || {}); }
  function setSettings(pid, mid, patch) {
    var k = pid + '|' + mid, cur = load().profiles[k] || {};
    var n = Object.assign({}, cur, patch || {});
    n.speed = Math.max(1, Math.min(5, Math.round(num(n.speed, 5)))); n.dens = Math.max(1, Math.min(15, Math.round(num(n.dens, 12))));
    n.copies = Math.max(1, Math.min(500, Math.round(num(n.copies, 1)))); n.offX = Math.max(-10, Math.min(10, num(n.offX, 0))); n.offY = Math.max(-10, Math.min(10, num(n.offY, 0))); n.head = n.head ? 1 : 0; n.headX = Math.max(-10, Math.min(10, num(n.headX, 0))); n.headY = Math.max(-10, Math.min(10, num(n.headY, 0)));
    n.at = now(); C.profiles[k] = n; save(); return settingsFor(pid, mid);
  }
  /* أوّل استعمال: طابعة Phomemo افتراضية (الوحيدة المثبَتة) كي لا ينكسر المسار القائم — تُعدَّل/تُعرَّف من ⚙️ */
  function ensureDefaults() { load(); if (!C.printers.length) { var p = newPrinter({ model: 'phomemo-m110', name: 'Phomemo M110' }); p.auto = 1; C.printers.push(p); C.def.printer = p.id; save(true); }
    /* (PRT-F44) طابعة انعرفت M102 قبل b403 ⇒ رولها المعروف بيصير الافتراضي مرّة وحدة كمان (بعدها اختيار المالك بيضلّ) */
    var ap = getPrinter(C.def.printer), dm = ap && !ap.defMediaDone && MODELS[ap.model] && MODELS[ap.model].defMedia; if (dm) { ap.defMediaDone = true; save(); mediaForSize(dm[0], dm[1], dm[2]); }
    return active(); }
  function mediaForSize(w, h, type) {   /* رول بنفس المقاس (أو يُنشأ) ويُعتمد افتراضياً */
    var m = mediaList().filter(function (x) { return Math.abs(x.w - w) < .01 && Math.abs(x.h - h) < .01 && (!type || x.type === type); })[0];
    if (!m) m = addMedia({ name: w + '×' + h + ' مم', type: type || 'die-cut', w: w, h: h });
    setDefaultMedia(m.id); return m;
  }
  /* أمر نوع الورق لدرايفر Phomemo: بفواصل · متّصل · بعلامة سوداء */
  function paperOf(type) { var t = MEDIA_TYPES[type] || {}; return t.continuous ? 'cont' : t.mark ? 'mark' : type === 'a4' ? 'none' : 'gap'; }
  function active() {
    load(); var p = getPrinter(C.def.printer) || printers()[0] || null, m = getMedia(C.def.media) || mediaList()[0] || null;
    return { printer: p, media: m, settings: p && m ? settingsFor(p.id, m.id) : Object.assign({}, PROF_DEF) };
  }

  /* ══ قدرات المنصّة الفعلية — لا نعرض اتّصالاً غير قابل للتنفيذ ══ */
  function platform() {
    var n = global.navigator || {};
    return { bluetooth: !!n.bluetooth, usb: !!n.usb, serial: !!n.serial, system: typeof global.print === 'function', wifi: false,
      why: { usb: n.usb ? 'WebUSB متاح — سيُطلب اختيار الجهاز بعد نقرة المستخدم' : 'المتصفّح لا يدعم WebUSB', serial: n.serial ? 'Web Serial متاح — الإذن يُطلب بعد نقرة المستخدم' : 'المتصفّح لا يدعم Web Serial', wifi: 'المتصفّح لا يتصل مباشرةً بطابعة Wi-Fi (يلزم وسيط/تطبيق) — غير مدعوم',
             bluetooth: n.bluetooth ? '' : 'اطبع من موبايل أندرويد أو من الكمبيوتر — الآيباد والآيفون: احفظ المهمّة وبتطلع هونيك بنفس الحساب' } };
  }
  function connectionsFor(modelId) {
    var m = MODELS[modelId] || MODELS['phomemo-m110'], pl = platform();
    return m.conns.filter(function (c) { return pl[c]; });
  }

  /* ══ (PRT-Y02) تعريف الطابعة الكامل + مين بيطبع شو ══
     KINDS: الفاتورة بدّها رول متّصل · اللصقة بدّها رول لصقات · A4 لطابعة الجهاز. */
  var DOCS = { receipt: { name: 'الفواتير الحرارية' }, label: { name: 'اللصقات والباركود' }, page: { name: 'أوراق A4' } };
  var isCont = function (t) { return !!(MEDIA_TYPES[t] || {}).continuous; };
  function profileOf(p) {
    p = typeof p === 'string' ? getPrinter(p) : p; if (!p) return null; var M = MODELS[p.model] || MODELS['other-bt'], T = M.paperTypes, L = LINKS[p.model === 'yhk-58' ? 'yhk' : M.protocol] || LINKS.none, sheet = M.protocol === 'system', none = M.protocol === 'none';
    var maxW = p.maxW || M.maxW || 0, docs = none ? [] : sheet ? ['page'] : [].concat(T.some(isCont) ? ['receipt'] : [], T.some(function (t) { return !isCont(t); }) ? ['label'] : []);
    var ts = p.tests || {}, ks = Object.keys(ts), bad = ks.filter(function (k) { return !ts[k].ok; });
    return { id: p.id, name: p.name, model: p.model, link: L, lang: L.lang || p.language || M.language || '', dpi: p.dpi || M.dpi, maxW: maxW, printW: M.printW || maxW, docs: docs, only: docs.length === 1 ? docs[0] : '',
      receiptW: docs.indexOf('receipt') < 0 ? 0 : (!M.printW && maxW >= 72 ? 72 : 48), ready: p.enabled !== false && !none && connectionsFor(p.model).length > 0,
      state: bad.length ? 'bad' : ks.length ? 'ok' : 'none', tests: ts };   /* الحالة من جواب الإنسان بعد ما شاف الورقة — مو من «انبعتت» */
  }
  /* الطابعة الموصولة هلّق بالبلوتوث ⇒ تعريفها عنّا */
  function linked() { try { var i = global.GMTPhomemo && global.GMTPhomemo.deviceInfo(); if (!i || !i.connected) return ''; return i.cat ? 'yhk-58' : (modelFromName(i.name) || ''); } catch (_) { return ''; } }
  /* مين الأنسب؟ الترتيب: الموصولة هلّق ← اللي ثبّتها المالك لهالنوع ← المخصّصة لهالنوع بس ← الافتراضية ← الباقي. ما بيغيّر أيّ إعداد.
     o: { w: عرض الورقة مم · among: طابعات محدّدة · idle: تجاهل الموصولة } */
  function pick(kind, o) {
    o = o || {}; var A = active().printer, all = (o.among || printers()).map(profileOf), on = o.idle ? '' : linked(), rt = (load().def.route || {})[kind], w = o.w || 0;
    var fit = all.filter(function (f) { return f.ready && f.docs.indexOf(kind) >= 0 && (!w || !f.maxW || w <= f.maxW + .01); });
    var by = [['موصولة هلّق', function (f) { return on && f.model === on; }], ['إنت اخترتها لهالشغلة', function (f) { return f.id === rt; }], ['مخصّصة لهالنوع', function (f) { return f.only === kind && kind !== 'page'; }], ['الافتراضية', function (f) { return A && f.id === A.id; }], ['المتوفّرة', function () { return true; }]];
    for (var i = 0; i < by.length; i++) { var h = fit.filter(by[i][1]); h = h.filter(function (f) { return A && f.id === A.id; })[0] || h[0]; if (h) return { ok: true, printer: getPrinter(h.id), profile: h, why: by[i][0] }; }
    return { ok: false, printer: null, profile: null, why: !all.length ? 'ما في طابعات' : w && all.some(function (f) { return f.ready && f.docs.indexOf(kind) >= 0; }) ? 'الورقة أعرض من كلّ الطابعات' : 'ما في طابعة بتطبعها من هالجهاز' };
  }
  function setRoute(kind, id) { if (!DOCS[kind]) return; var r = Object.assign({}, load().def.route); if (id && getPrinter(id)) r[kind] = id; else delete r[kind]; C.def.route = r; save(); }
  function setTest(pid, kind, good) { var p = getPrinter(pid); if (!p) return null; var t = Object.assign({}, p.tests); t[kind] = { ok: !!good, at: now() }; return updatePrinter(pid, { tests: t }); }

  /* ══ ٤) التحقّق قبل الإرسال ══ */
  /* (PRT-F44 · C2356) هل الشغلة بتناسب الورق المركّب؟ — الطابعة ما بتبلّغ قياس الرول، فالمرجع «الرول الحالي» بالإعدادات (بيتعبّى تلقائياً للموديل المعروف)
     المقطّع: لازم القياس يطابق (±1مم) — أصغر ⇒ فراغ/انزياح، أكبر ⇒ بيقطع الفاصل · المتّصل: العرض بس · بالطول (portrait قالب أطول من عرض الرول) مقبول إذا انقلب */
  var KIND_AR = { barcode: 'الباركود', order: 'ملصق الأوردر', shipment: 'ملصق الشحنة', warranty: 'الكفالة', price: 'بطاقة السعر', box: 'لصقة الكرتونة' };
  function paperFit(m, w, h, tpl) {
    if (!m || !(w > 0) || !(h > 0)) return { ok: true };
    var T = MEDIA_TYPES[m.type] || {}, nm = (tpl && (KIND_AR[tpl.kind] || tpl.name)) || 'هالشغلة', need = w + '×' + h + 'مم', have = m.w + '×' + (T.continuous ? '∞' : m.h) + 'مم ' + (T.continuous ? 'متّصل' : 'مقطّع');
    var fit = function (a, b) { return T.continuous ? a <= m.w + .01 : (Math.abs(a - m.w) <= 1 && Math.abs(b - m.h) <= 1); };
    if (m.type === 'a4' || fit(w, h) || fit(h, w)) return { ok: true, have: have, need: need };
    var why = T.continuous ? 'أعرض من الرول' : (w * h < m.w * m.h ? 'أصغر من اللصقة ⇒ رح يطلع مزاح وبفراغ' : 'أكبر من اللصقة ⇒ رح يقطع الفاصل');
    return { ok: false, have: have, need: need, msg: '🧻 الورق المركّب ' + have + ' ما بينفع لـ' + nm + ' (' + need + ' — ' + why + '). بدّل الورق ثمّ اختر رولاً بقياسه من ⚙️ إعدادات الطباعة، أو اختر قالباً بقياس الورق الموجود.' };
  }
  function validate(job) {
    var er = [], wr = [], A = active();
    var p = job && job.printerId ? getPrinter(job.printerId) : A.printer, m = job && job.mediaId ? getMedia(job.mediaId) : A.media;
    if (!p) er.push('ما في طابعة معرّفة — أضف طابعة من ⚙️ إعدادات الطباعة');
    if (!m) er.push('ما في وسيط/رول محدّد — اختر رولاً من ⚙️ إعدادات الطباعة');
    if (p && !p.enabled) er.push('الطابعة «' + p.name + '» معطّلة');
    if (p && m) {
      var M = MODELS[p.model] || MODELS['phomemo-m110'];
      if (!(m.w > 0) || !(m.h > 0)) er.push('مقاس الوسيط غير صالح (' + m.w + '×' + m.h + ')');
      if (m.h > 2000) er.push('طول الملصق أكبر من ٢٠٠٠مم');
      if (m.margins.l + m.margins.r >= m.w || m.margins.t + m.margins.b >= m.h) er.push('الهوامش تأكل كامل الملصق — صغّرها');
      var maxW = (M.printW && p.maxW === M.printW) ? M.maxW : (p.maxW || M.maxW);   /* طابعات محفوظة قديماً بـ٤٨ ⇒ نرفعها لعرض الرول ٥٠ */
      if (M.printW && job && job.labelW && job.labelW > M.printW + 0.01 && job.labelW <= (maxW || 999)) wr.push('منطقة الطباعة الفعلية ' + M.printW + 'مم — الزيادة عنها (' + job.labelW + 'مم) قد تُقصّ على الأطراف');
      if (maxW && m.w > maxW) er.push('عرض الرول ' + m.w + 'مم أكبر من أقصى عرض تطبعه «' + p.name + '» (' + maxW + 'مم)');
      if (M.paperTypes.length && M.paperTypes.indexOf(m.type) < 0) {
        if (m.type === 'a4') er.push('«' + p.name + '» طابعة ملصقات — ورق A4 لطابعة النظام');
        else wr.push('نوع الوسيط «' + MEDIA_TYPES[m.type].name + '» لم يثبت أمره لـ«' + M.name + '» — سيطبع بوضع الطابعة الحالي بلا أمر نوع الورق، جرّب «اختبار المعايرة» أوّلاً');
      }
      if (M.protocol === 'system' && m.type !== 'a4' && m.type !== 'continuous') wr.push('طابعة النظام: عرض الورق بيد إعدادات نافذة الطباعة');
      if (M.protocol === 'none') er.push('«' + p.name + '» بلا driver — لا يمكن الطباعة عليها بعد');
      if (job && job.labelW && job.labelH) {
        var fits = m.type === 'continuous' || m.type === 'thermal' ? (job.labelW <= m.w + 0.01) : (job.labelW <= m.w + 0.01 && job.labelH <= m.h + 0.01);   /* المتّصل: الطول حرّ */
        if (!fits) er.push('التصميم ' + job.labelW + '×' + job.labelH + 'مم أكبر من الوسيط ' + m.w + '×' + (m.type === 'continuous' || m.type === 'thermal' ? '∞' : m.h) + 'مم');
        else if (!(m.type === 'continuous' || m.type === 'thermal') && m.type !== 'a4') { var pf = paperFit(m, job.labelW, job.labelH, { kind: job.kind }); if (!pf.ok) wr.push(pf.msg); }   /* (PRT-F44) أصغر من اللصقة ⇒ تنبيه */
      }
      if (job && job.copies != null && !(job.copies >= 1)) er.push('عدد النسخ غير صالح');
    }
    return { ok: !er.length, errors: er, warnings: wr, printer: p, media: m };
  }

  /* ══ ٦) السجلّ التقني ══ */
  function getLog() { try { return JSON.parse(global.localStorage.getItem(LOGLS) || '[]'); } catch (_) { return []; } }
  /* (PRT-F12) سجلّ الطباعة: من · ماذا · كم · أيّ طابعة ورول · متى · النتيجة — سطر لكلّ مهمّة (لا لكلّ ملصق).
     محلّياً دائماً (gmt_print_log_v1)، ونسخة بسجلّ العمليات المشترك GMTOpLog إن كان محمَّلاً — بلا هاتف ولا عنوان ولا اسم زبون ولا اسم مجموعة يكتبه الموظّف. */
  var JOB_KIND = { receipt: 'فاتورة حرارية', 'print-labels': 'ملصقات باركود', 'print-group': 'مجموعة ملصقات', 'order-slip': 'ملصق أوردر', 'template-sample': 'عيّنة قالب', 'test-print': 'اختبار طباعة', 'test-dims': 'اختبار أبعاد', 'test-calib': 'اختبار معايرة', 'test-full': 'ورقة شاملة', 'test-batch': 'دفعة مرقّمة', print: 'طباعة' };
  function isJob(e) { return !!(e && JOB_KIND[e.op] && e.result !== 'تجاهل'); }
  function who() {
    try { if (global.GMTRole && global.GMTRole.isAdmin && global.GMTRole.isAdmin()) { var n = global.GMTRole.name && global.GMTRole.name(); return n ? 'الأدمن ' + n : 'الأدمن'; } } catch (_) {}
    try { var u = global.currentUser || JSON.parse(global.localStorage.getItem('gmt_session') || 'null'); if (u && (u.display_name || u.username)) return u.display_name || u.username; } catch (_) {}
    try { return global.localStorage.getItem('gmt_operator_name') || 'غير معروف'; } catch (_) { return 'غير معروف'; }
  }
  var noPhone = function (t) { return String(t == null ? '' : t).replace(/(?:\+|\b00)\d[\d\s-]{7,16}\d|\b0?9\d{8}\b/g, '•••'); };
  function audit(e) {   /* لا يعطّل الطباعة مهما حصل */
    try {
      var O = global.GMTOpLog; if (!O || typeof O.log !== 'function' || !isJob(e)) return;
      if (O.labels && O.labels.actions && !O.labels.actions.print_job) O.labels.actions.print_job = 'طباعة';
      O.log({ action: 'print_job', entity: 'print', entityId: e.ref != null && e.ref !== '' ? noPhone(e.ref).slice(0, 40) : (e.job || null), entityName: JOB_KIND[e.op] + (e.title ? ' — ' + noPhone(e.title).slice(0, 60) : ''),
        newValue: { 'النتيجة': e.ok ? 'أُرسلت' : 'فشلت', 'العدد': e.count == null ? '—' : e.count, 'الطابعة': noPhone(e.printer) || '—', 'الرول': noPhone(e.media) || '—' },
        reason: e.ok ? null : noPhone(e.reason).slice(0, 160), meta: { op: e.op, job: e.job || null, link: e.link || null, ok: !!e.ok, count: e.count == null ? null : e.count } });
    } catch (_) {}
  }
  function log(e) {
    var L = getLog(); e = Object.assign({ at: now(), ok: true }, e || {});
    if (isJob(e)) {
      var lp = e.printerId && getPrinter(e.printerId), lm = e.mediaId && getMedia(e.mediaId);
      ['ref', 'title', 'reason'].forEach(function (k) { if (e[k] != null && e[k] !== '') e[k] = noPhone(e[k]); });
      if (!e.who) e.who = who(); if (!e.printer && lp) e.printer = lp.name; if (!e.media && lm) e.media = lm.name + (lm.name.indexOf(String(lm.w)) < 0 ? ' ' + lm.w + '×' + lm.h : '');
      audit(e);
    }
    L.unshift(e); if (L.length > 300) L.length = 300;
    try { global.localStorage.setItem(LOGLS, JSON.stringify(L)); } catch (_) {}
    if (e.printerId && getPrinter(e.printerId)) { var p = getPrinter(e.printerId); if (e.ok) p.lastOk = e.at; else p.lastError = (e.reason || '') + ' · ' + e.at.slice(0, 16); try { global.localStorage.setItem(LS, JSON.stringify(C)); } catch (_) {} }
    emit(); return e;
  }
  function clearLog() { try { global.localStorage.removeItem(LOGLS); } catch (_) {} emit(); }

  /* تحميل محوّل TSPL/ESC-POS عند الحاجة فقط — لا يطلب أيّ جهاز هنا. */
  var _tsplLoading = null;
  function tsplEngine() {
    if (global.GMTPrintTspl) return Promise.resolve(global.GMTPrintTspl);
    if (_tsplLoading) return _tsplLoading;
    _tsplLoading = new Promise(function (resolve, reject) {
      if (!doc || !doc.createElement || !doc.head) { _tsplLoading = null; reject(new Error('تعذّر تحميل gmt-print-tspl.js')); return; }
      var sc = doc.createElement('script'); sc.src = 'gmt-print-tspl.js?v=20261215b342';
      sc.onload = function () { if (global.GMTPrintTspl) resolve(global.GMTPrintTspl); else { _tsplLoading = null; reject(new Error('لم يُنشأ GMTPrintTspl')); } };
      sc.onerror = function () { _tsplLoading = null; reject(new Error('تعذّر تحميل gmt-print-tspl.js')); };
      doc.head.appendChild(sc);
    }); return _tsplLoading;
  }
  /* ══ ٥) السائقون (drivers) ══ */
  var drivers = {
    phomemo: {
      connect: function () { return global.GMTPhomemo ? global.GMTPhomemo.connect() : Promise.reject(new Error('محرّك Phomemo غير محمَّل')); },
      info: function () { return global.GMTPhomemo ? global.GMTPhomemo.deviceInfo() : { connected: false, name: '', id: '' }; },
      print: function (cv, st, onChunk) { return global.GMTPhomemo.printCanvas(cv, st, onChunk); },
      disconnect: function () { if (global.GMTPhomemo) global.GMTPhomemo.disconnect(); }
    },
    usb: (function () {
      var device = null, endpoint = null, iface = null;
      /* (LNS-F90 · المالك 3301) طابعة انختارت مرّة ⇒ بتنوصل لحالها بلا نافذة الاختيار. ما منمسكها إلّا وقت الطباعة، لأنّ السلك لصفحة وحدة بس */
      async function known(id) {
        var nav = global.navigator || {}; if (!nav.usb || !nav.usb.getDevices) return null; var p = getPrinter(id) || active().printer, w = (p && p.conn === 'usb' && p.device) || {}, L = []; try { L = await nav.usb.getDevices(); } catch (_) {}
        return L.filter(function (d) { return w.id && d.serialNumber === w.id; })[0] || L.filter(function (d) { return w.name && (d.productName || d.manufacturerName || 'USB printer') === w.name; })[0] || (!w.id && !w.name && L.length === 1 ? L[0] : null);
      }
      async function take(d) { if (!d.opened) await d.open(); if (!d.configuration) await d.selectConfiguration(1); var ep = outEndpoint(d); if (!ep) throw new Error('لم يظهر منفذ إرسال USB (OUT) في الجهاز المختار'); await d.claimInterface(ep.iface); if (ep.alternate) { try { await d.selectAlternateInterface(ep.iface, ep.alternate); } catch (_) {} } device = d; iface = ep.iface; endpoint = ep.endpoint; return true; }
      function outEndpoint(dev) { var cfg = dev && dev.configuration; if (!cfg) return null; for (var i = 0; i < cfg.interfaces.length; i++) { var it = cfg.interfaces[i]; for (var j = 0; j < it.alternates.length; j++) { var alt = it.alternates[j], ep = (alt.endpoints || []).filter(function (e) { return e.direction === 'out'; })[0]; if (ep) return { iface: it.interfaceNumber, alternate: alt.alternateSetting, endpoint: ep.endpointNumber }; } } return null; }
      return {
        seen: async function (id) { return !!(await known(id)); },
        connect: async function (id, o) {
          var nav = global.navigator || {}; if (!nav.usb || !nav.usb.requestDevice) throw new Error('WebUSB غير متاح في هذا المتصفّح');
          if (!o || !o.ask) { var k = await known(id); if (k) { if (k === device && device.opened && endpoint != null) return true; return take(k); } if (o && o.quiet) return false; }
          return take(await nav.usb.requestDevice({ filters: [{}] }));
        },
        info: function () { return { connected: !!(device && device.opened && endpoint != null), name: device && (device.productName || device.manufacturerName || 'USB printer') || '', id: device && device.serialNumber || '' }; },
        print: async function (cv, st) { if (!device || !device.opened || endpoint == null) await this.connect(st && st.printerId, { quiet: true }); if (!device || !device.opened || endpoint == null) throw new Error('اربط طابعة USB أوّلاً من إعدادات الطباعة'); var eng = await tsplEngine(), ctx = cv.getContext('2d'), img = ctx.getImageData(0, 0, cv.width, cv.height), opts = { widthMm: st.widthMm || st.labelW || 100, heightMm: st.heightMm || st.labelH || 150, gapMm: st.gapMm, dens: st.dens, speed: st.speed, copies: 1 }; var lang = String(st.language || 'TSPL').toUpperCase(), data = lang === 'ESC/POS' ? eng.escpos(img.data, cv.width, cv.height, opts) : eng.tspl(img.data, cv.width, cv.height, opts); var sent = await device.transferOut(endpoint, data); if (sent && sent.status && sent.status !== 'ok') throw new Error('USB transfer: ' + sent.status); return true; },
        disconnect: async function () { if (!device) return; try { if (iface != null) await device.releaseInterface(iface); } catch (_) {} try { if (device.opened) await device.close(); } catch (_) {} device = null; endpoint = null; iface = null; }
      };
    })(),
    serial: (function () {
      var port = null;
      /* منفذ واحد مسموح (مو بلوتوث القطّة) ⇒ هو الطابعة. أكتر من واحد ⇒ ما منخمّن */
      async function known() { var nav = global.navigator || {}, L = []; if (!nav.serial || !nav.serial.getPorts) return null; try { L = await nav.serial.getPorts(); } catch (_) {} L = L.filter(function (p) { try { return !p.getInfo().bluetoothServiceClassId; } catch (_) { return true; } }); return L.length === 1 ? L[0] : null; }
      return {
        seen: async function () { return !!(await known()); },
        connect: async function (printerId, o) { var nav = global.navigator || {}; if (!nav.serial || !nav.serial.requestPort) throw new Error('Web Serial غير متاح في هذا المتصفّح'); if (port && port.writable) return true; var pr = getPrinter(printerId) || active().printer || {}; var baud = Math.max(1200, Math.min(921600, parseInt(pr.serialBaudRate, 10) || 9600)); var requested = o && o.ask ? null : await known(); if (!requested) { if (o && o.quiet) return false; requested = await nav.serial.requestPort(); } try { await requested.open({ baudRate: baud }); port = requested; return true; } catch (e) { try { await requested.close(); } catch (_) {} port = null; throw e; } },
        info: function () { return { connected: !!(port && port.writable), name: port && port.writable ? 'Web Serial printer' : '', id: '' }; },
        print: async function (cv, st) { if (!port || !port.writable) await this.connect(st && st.printerId, { quiet: true }); if (!port || !port.writable) throw new Error('اربط طابعة Serial أوّلاً من إعدادات الطباعة'); var eng = await tsplEngine(), img = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height), opts = { widthMm: st.widthMm || st.labelW || 100, heightMm: st.heightMm || st.labelH || 150, gapMm: st.gapMm, dens: st.dens, speed: st.speed, copies: 1 }; var lang = String(st.language || 'TSPL').toUpperCase(), data = lang === 'ESC/POS' ? eng.escpos(img.data, cv.width, cv.height, opts) : eng.tspl(img.data, cv.width, cv.height, opts), writer = port.writable.getWriter(); try { await writer.write(data); } finally { writer.releaseLock(); } return true; },
        disconnect: async function () { if (port) { try { await port.close(); } catch (_) {} port = null; } }
      };
    })(),
    system: {
      connect: function () { return Promise.resolve(true); },
      info: function () { return { connected: true, name: 'طابعة النظام', id: '' }; },
      print: function (cv) {
        var w = global.open('', '_blank'); if (!w) return Promise.reject(new Error('المتصفّح منع نافذة الطباعة — اسمح بالنوافذ المنبثقة'));
        w.document.write('<html dir="rtl"><body style="margin:0"><img src="' + cv.toDataURL('image/png') + '" style="max-width:100%"><script>onload=function(){print()}<\/script></body></html>'); w.document.close(); return Promise.resolve(true);
      },
      disconnect: function () {}
    }
  };
  function driverOf(p) { var M = MODELS[p.model] || MODELS['phomemo-m110']; if (M.protocol === 'transport') return p.conn === 'serial' ? drivers.serial : drivers.usb; return drivers[M.protocol] || null; }

  /* ══ تعرّف الطابعة: اسم الجهاز البلوتوثي ⇒ الموديل. اكتشاف الرول/القصّ: غير مثبت ⇒ إعداد يدوي صريح ══ */
  function modelFromName(name) {
    name = String(name || ''); var hit = null, hl = 0;   /* أطول بادئة بتربح: M102 قبل M1 */
    Object.keys(MODELS).forEach(function (k) { MODELS[k].prefixes.forEach(function (px) { if (name.toLowerCase().indexOf(px.toLowerCase()) === 0 && (!hit || px.length > hl)) { hit = k; hl = px.length; } }); });
    return hit;
  }
  function identify(printerId) {
    var p = getPrinter(printerId || active().printer && active().printer.id); if (!p) return Promise.reject(new Error('اختر طابعة أوّلاً'));
    var drv = driverOf(p); if (!drv) return Promise.reject(new Error('لا driver لهذه الطابعة'));
    return drv.connect(p.id).then(function () {
      var inf = drv.info(), mid = modelFromName(inf.name); if (mid === 'yhk-58' && p.model !== mid) p = printers().filter(function (x) { return x.model === mid; })[0] || addPrinter({ model: mid });   /* القطّة طابعة لحالها — ما بتغيّر اسم طابعة اللصقات ولا رولها */
      var M = MODELS[mid || p.model];
      var det = { name: inf.name || '(بلا اسم)', model: mid, modelName: mid ? MODELS[mid].name : '', via: 'اسم جهاز البلوتوث', at: now(),
        mediaDetect: M.verified && M.verified.mediaDetect ? true : false, autoCut: M.verified && M.verified.autoCut ? true : false,
        note: mid ? ('تعرّفت على «' + MODELS[mid].name + '» من اسم الجهاز «' + inf.name + '».') : ('اسم الجهاز «' + inf.name + '» غير معروف عندي — اختر الموديل يدوياً.') + ' نوع الرول وعرضه لا يُقرآن من الطابعة: يُدخلان يدوياً.' };
      updatePrinter(p.id, { device: { name: inf.name, id: inf.id }, detected: det, model: mid || p.model, dpi: p.dpi || M.dpi });
      log({ op: 'identify', printerId: p.id, ok: true, reason: det.note }); return det;
    }).catch(function (e) { log({ op: 'identify', printerId: p.id, ok: false, reason: e && e.message || String(e), result: 'لم يُغيَّر شيء' }); throw e; });
  }

  /* ══ صور الاختبار (حسب دقة الطابعة) ══ */
  function dpm(p) { return ((p && p.dpi) || 203) / 25.4; }
  function testCanvas(kind, p, m, st) {
    var d = dpm(p), W = Math.round(m.w * d / 8) * 8, H = Math.round(Math.min(m.h, 200) * d), cv = doc.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#000'; g.strokeStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle';
    var offX = Math.round((st && st.offX || 0) * d), offY = Math.round((st && st.offY || 0) * d);
    g.save(); g.translate(offX, offY);
    var f = function (px, wgt) { g.font = (wgt || 800) + ' ' + px + 'px Cairo, Tahoma, Arial, sans-serif'; };
    if (kind === 'dims') {   /* اختبار أبعاد: إطار على حدود منطقة الطباعة + تدريج كلّ ٥مم + المقاس نصّاً */
      var ar = printArea(m), L = Math.round(m.margins.l * d), T = Math.round(m.margins.t * d), aw = Math.round(ar.w * d), ah = Math.round(ar.h * d);
      g.lineWidth = 2; g.strokeRect(L + 1, T + 1, aw - 2, ah - 2);
      for (var x = 0; x <= ar.w; x += 5) { var xx = L + Math.round(x * d); g.fillRect(xx, T, 2, x % 10 === 0 ? 14 : 8); }
      for (var y = 0; y <= ar.h; y += 5) { var yy = T + Math.round(y * d); g.fillRect(L, yy, y % 10 === 0 ? 14 : 8, 2); }
      f(Math.max(12, Math.round(H * 0.12))); g.fillText(m.w + '×' + m.h + ' مم', W / 2, H / 2 - 8); f(Math.max(10, Math.round(H * 0.07)), 700); g.fillText(Math.round(d * 8) / 8 + ' نقطة/مم · ' + W + '×' + H, W / 2, H / 2 + Math.round(H * 0.1));
    } else if (kind === 'calib') {   /* معايرة: خطّ سميك أعلى وأسفل الملصق + صليب بالمركز + مسطرة إزاحة ±٣مم */
      g.restore(); g.save(); g.translate(offX, offY);
      g.fillRect(0, 0, W, 4); g.fillRect(0, H - 4, W, 4); g.fillRect(W / 2 - 1, 0, 2, H); g.fillRect(0, H / 2 - 1, W, 2);
      for (var k = -3; k <= 3; k++) { g.fillRect(W / 2 + Math.round(k * d), H / 2 - 8, 2, 16); g.fillRect(W / 2 - 8, H / 2 + Math.round(k * d), 16, 2); }
      f(Math.max(10, Math.round(H * 0.09)), 700); g.fillText('معايرة · إزاحة ' + (st ? st.offX : 0) + '/' + (st ? st.offY : 0) + ' مم', W / 2, Math.round(H * 0.25));
    } else if (kind === 'full') {   /* (PRT-Y02) ورقة شاملة: عربي · أرقام · خطوط رفيعة · أسود كامل · تدريج · وعلى المتّصل بتطوّل */
      var row = function (at, px, t, wt) { f(px, wt); g.fillText(t, W / 2, at, W - 12); }, u = H / 12;
      row(u * 1.2, Math.round(u * 1.3), 'فاتورة تجربة · كاميرا'); row(u * 2.8, Math.round(u), '١٢٣٤٥ · 12345 · $99.50', 700);
      for (var i = 0; i < 6; i++) g.fillRect(8, Math.round(u * 3.7) + i * 5, W - 16, 1 + (i >> 1));
      g.fillRect(8, Math.round(u * 5), Math.round(W / 4), Math.round(u * 3)); for (var q = 0; q < 3; q++) for (var yy2 = 0; yy2 < u * 3; yy2 += 2) for (var xx2 = (yy2 / 2 % 2) * (q + 2); xx2 < W / 5; xx2 += (q + 2) * 2) g.fillRect(Math.round(W * (.3 + q * .23) + xx2), Math.round(u * 5 + yy2), 2, 2);
      row(u * 9, Math.round(u), 'تسليم درعا — ضمان سنة', 700); g.fillRect(8, H - Math.round(u * 1.6), W - 16, 3); row(H - u * .8, Math.round(u * .9), 'آخر سطر', 800);
    } else {   /* اختبار طباعة */
      f(Math.max(14, Math.round(H * 0.16))); g.fillText('GMT · اختبار طباعة', W / 2, Math.round(H * 0.3)); f(Math.max(10, Math.round(H * 0.09)), 700);
      g.fillText((p ? p.name : '') + ' · ' + m.w + '×' + m.h + 'مم', W / 2, Math.round(H * 0.52)); g.fillText(new Date().toLocaleString('ar'), W / 2, Math.round(H * 0.7));
    }
    g.restore(); return cv;
  }

  /* ══ إرسال مهمّة: تحقّق ⇒ سجلّ ⇒ driver ⇒ سجلّ النتيجة · معرّف فريد يمنع التكرار بالضغط المتكرّر/التحديث ══ */
  var busy = {};
  function done() { try { return JSON.parse(global.sessionStorage.getItem(DONELS) || '{}'); } catch (_) { return {}; } }
  function markDone(id) { var d = done(); d[id] = Date.now(); try { global.sessionStorage.setItem(DONELS, JSON.stringify(d)); } catch (_) {} }
  async function printCanvas(cv, job, onChunk) {
    job = job || {}; var id = job.id || uid('job'), A = active(), v = validate(Object.assign({ labelW: job.labelW, labelH: job.labelH }, job.printerId ? { printerId: job.printerId } : {}, job.mediaId ? { mediaId: job.mediaId } : {}));
    var base = { op: job.op || 'print', job: id, kind: job.kind || '', printerId: v.printer && v.printer.id, mediaId: v.media && v.media.id, ref: job.ref, count: job.count || Math.max(1, job.copies || 1) };
    if (done()[id]) { log(Object.assign(base, { ok: false, reason: 'مهمّة منفّذة سابقاً — لم تُعد', result: 'تجاهل' })); return { ok: false, duplicate: true, id: id }; }
    if (busy[id]) return { ok: false, duplicate: true, id: id };
    if (!v.ok) { log(Object.assign(base, { ok: false, reason: v.errors.join(' · '), result: 'مُنعت قبل الإرسال' })); return { ok: false, errors: v.errors, id: id }; }
    var p = v.printer, m = v.media, drv = driverOf(p), st = Object.assign(settingsFor(p.id, m.id), job.settings || {});
    base.count = job.count || Math.max(1, job.copies || st.copies || 1);
    var paper = (MODELS[p.model].paperTypes.indexOf(m.type) < 0) ? 'none' : paperOf(m.type), lk = function () { try { return MODELS[p.model].protocol === 'phomemo' && global.GMTPhomemo && GMTPhomemo.linkInfo ? GMTPhomemo.linkInfo() : p.conn || ''; } catch (_) { return ''; } };   /* (PRT-F98) من كمبيوتر ولّا موبايل وكيف الوصل — بالسجلّ */
    busy[id] = 1;
    /* (PRT-F28) كلّ مهمّة صورة (ملصق أوردر · قالب · اختبار) بتدخل سجلّ الطباعة الموحّد */
    var rec = function (res) { try { if (global.GMTPrint.queue) global.GMTPrint.queue.record(cv, job, res, { printer: p, media: m }); } catch (_) {} };
    try {
      for (var c = 0; c < Math.max(1, job.copies || st.copies || 1); c++) await drv.print(cv, Object.assign({}, st, { printerId: p.id, paper: paper, model: p.model, language: p.language || MODELS[p.model].language || 'TSPL', widthMm: m.w, heightMm: m.h, gapMm: (MEDIA_TYPES[m.type] || {}).continuous ? 0 : m.gap, labelW: job.labelW, labelH: job.labelH }), onChunk);
      markDone(id); rec({ ok: true, id: id }); log(Object.assign(base, { link: lk(), ok: true, result: 'أُرسلت للطابعة (' + (job.copies || st.copies || 1) + ' نسخة) — لا تأكيد فعلي بالورق' }));
      return { ok: true, id: id, warnings: v.warnings };
    } catch (e) { rec({ ok: false, id: id, error: e && e.message || String(e) }); log(Object.assign(base, { link: lk(), ok: false, reason: e && e.message || String(e), result: 'فشل — لم تُعلَّم مكتملة (يمكن إعادة المحاولة)' })); return { ok: false, error: e && e.message || String(e), id: id }; }
    finally { delete busy[id]; }
  }
  async function runTest(kind, printerId, mediaId) {
    var p = getPrinter(printerId) || active().printer, m = getMedia(mediaId) || active().media;
    if (kind === 'connect') {
      if (!p) throw new Error('ما في طابعة'); var drv = driverOf(p); if (!drv) throw new Error('لا driver');
      try { await drv.connect(p.id); var inf = drv.info(); log({ op: 'test-connect', printerId: p.id, ok: true, reason: 'متّصل: ' + inf.name }); return { ok: true, info: inf }; }
      catch (e) { log({ op: 'test-connect', printerId: p.id, ok: false, reason: e && e.message, result: 'فشل الاتّصال' }); return { ok: false, error: e && e.message }; }
    }
    if (!p || !m) return { ok: false, error: 'اختر طابعة ورول' };
    var st = settingsFor(p.id, m.id);
    /* (PRT-F30) دفعة مرقّمة ١–٥: نقص رقم أو فراغ بيناتهم ⇒ المشكلة بالإرسال أو بحسّاس الفاصل، مو بالتصميم */
    if (kind === 'batch') {
      for (var b = 1; b <= 5; b++) {
        var bc = doc.createElement('canvas'); bc.width = Math.round(m.w * dpm(p) / 8) * 8; bc.height = Math.round(Math.min(m.h, 200) * dpm(p)); var bg = bc.getContext('2d'); bg.fillStyle = '#fff'; bg.fillRect(0, 0, bc.width, bc.height); bg.fillStyle = '#000'; bg.textAlign = 'center'; bg.textBaseline = 'middle'; bg.font = '900 ' + Math.round(bc.height * 0.6) + 'px Arial, sans-serif'; bg.fillText(String(b), bc.width / 2, bc.height / 2); bg.fillRect(16, 12, bc.width - 32, 4); bg.fillRect(16, bc.height - 16, bc.width - 32, 4);
        var br = await printCanvas(bc, { op: 'test-batch', kind: 'test', id: uid('test'), labelW: m.w, labelH: Math.min(m.h, 200), printerId: p.id, mediaId: m.id, copies: 1 }); if (!br.ok) return Object.assign(br, { error: 'توقّف عند الملصق ' + b + ' من 5 — ' + (br.error || (br.errors || []).join(' · ')) });
      }
      var fi = driverOf(p).info(), fl = fi && fi.flow; return { ok: true, flow: fl || null, note: 'انبعت ٥ ملصقات' + (fl && fl.on ? ' والطابعة نظّمت الإرسال' : ' على مهل') + ' — لازم يطلعوا 1 2 3 4 5 ورا بعض بلا فراغ' };
    }
    var cv = testCanvas(kind, p, m, st);
    return printCanvas(cv, { op: 'test-' + kind, kind: 'test', id: uid('test'), labelW: m.w, labelH: Math.min(m.h, 200), printerId: p.id, mediaId: m.id, copies: 1 });
  }

  /* ══ الرول المتّصل: ملصقات متتالية على شريط واحد بلا هدر + أماكن قصّ بين كلّ باركود وباركود (طلب المالك seq 2209) ══
     الفاصل الأدنى بين ملصقين = gapMm (٣مم افتراضياً: خطّ القصّ بالمنتصف ⇒ ١٫٥مم كلّ جهة) — لا هوامش فارغة كبيرة. تغيير المجموعة (كرتونة/حزمة) = خطّ كامل سميك + فاصل أعرض قليلاً
     داخل المجموعة: خطّ متقطّع رفيع. الشريط يُقسَّم تلقائياً كلّ maxMm (الحدّ الأقصى لطول مهمّة واحدة على M110 غير مثبت ⇒ ٤٠٠مم افتراضياً قابلة للتعديل). */
  function stripCanvas(cvs, o) {
    o = o || {}; var d = o.dpm || 8, gap = Math.round((o.gapMm == null ? 3 : o.gapMm) * d), ggap = Math.round((o.groupGapMm == null ? 5 : o.groupGapMm) * d), gr = o.groups || [];
    var W = 0, H = 0, i; for (i = 0; i < cvs.length; i++) { W = Math.max(W, cvs[i].width); H += cvs[i].height; }
    var gaps = []; for (i = 0; i < cvs.length - 1; i++) { gaps.push(gr[i] !== gr[i + 1] ? ggap : gap); H += gaps[i]; }
    var cv = doc.createElement('canvas'); cv.width = W; cv.height = Math.max(1, H); var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#000';
    var y = 0, cuts = [];
    for (i = 0; i < cvs.length; i++) {
      g.drawImage(cvs[i], Math.round((W - cvs[i].width) / 2), y); y += cvs[i].height;
      if (i < cvs.length - 1) {
        var my = y + Math.floor(gaps[i] / 2), grp = gr[i] !== gr[i + 1]; cuts.push({ y: my, group: grp });
        if (o.cutMarks !== false) {
          if (grp) { g.fillRect(0, my - 1, W, 3); }                       /* حدّ مجموعة: خطّ سميك كامل */
          else { for (var x = 0; x < W; x += 12) g.fillRect(x, my, 6, 1); }   /* داخل المجموعة: متقطّع رفيع */
          g.fillRect(0, my - 3, 5, 7); g.fillRect(W - 5, my - 3, 5, 7);   /* علامتا قصّ بالحافّتين */
        }
        y += gaps[i];
      }
    }
    return { canvas: cv, heightMm: +(H / d).toFixed(1), count: cvs.length, cuts: cuts };
  }
  function stripsFor(cvs, o) {   /* تقسيم لشرائط ≤ maxMm — الحدّ يُفضَّل عند تغيّر المجموعة */
    o = o || {}; var d = o.dpm || 8, max = Math.round((o.maxMm || 400) * d), gap = Math.round((o.gapMm == null ? 3 : o.gapMm) * d), gr = o.groups || [], out = [], cur = [], curG = [], h = 0;
    cvs.forEach(function (c, i) { var add = c.height + (cur.length ? gap : 0); if (cur.length && h + add > max) { out.push({ c: cur, g: curG }); cur = []; curG = []; h = 0; add = c.height; } cur.push(c); curG.push(gr[i]); h += add; });
    if (cur.length) out.push({ c: cur, g: curG });
    return out.map(function (x) { return stripCanvas(x.c, Object.assign({}, o, { groups: x.g })); });
  }
  /* مقدار الطول المستهلك من رول متّصل (للتقدير) */
  function continuousLength(count, labelH, gap) { return +(count * (labelH + (gap || 0))).toFixed(1); }

  load();
  global.GMTPrint = {
    shortArea: shortArea,
    MODELS: MODELS, MEDIA_TYPES: MEDIA_TYPES, PRESETS: PRESETS, PROF_DEF: PROF_DEF,
    config: load, save: save, sync: sync, pull: pull,
    printers: printers, getPrinter: getPrinter, addPrinter: addPrinter, updatePrinter: updatePrinter, removePrinter: removePrinter, setDefaultPrinter: setDefaultPrinter,
    media: mediaList, getMedia: getMedia, addMedia: addMedia, updateMedia: updateMedia, copyMedia: copyMedia, removeMedia: removeMedia, setDefaultMedia: setDefaultMedia, printArea: printArea,
    ensureDefaults: ensureDefaults, mediaForSize: mediaForSize, settingsFor: settingsFor, setSettings: setSettings, active: active, platform: platform, connectionsFor: connectionsFor,
    LINKS: LINKS, DOCS: DOCS, profileOf: profileOf, pick: pick, setRoute: setRoute, setTest: setTest,
    paperOf: paperOf, validate: validate, paperFit: paperFit, log: log, getLog: getLog, isJob: isJob, JOB_KIND: JOB_KIND, clearLog: clearLog, identify: identify, modelFromName: modelFromName,
    testCanvas: testCanvas, runTest: runTest, printCanvas: printCanvas, continuousLength: continuousLength, stripCanvas: stripCanvas, stripsFor: stripsFor, drivers: drivers, newMedia: newMedia
  };
  try { pull(); } catch (_) {}
  /* (PRT-F28) الطابور والسجلّ واستهلاك الرول — يتحمّل مع المحرّك بكلّ مكان بلا ما كلّ صفحة تضيفه */
  try {
    if (!global.GMTPrint.queue && doc && doc.head) {
      var me = doc.currentScript && doc.currentScript.src || '', at = me.indexOf('gmt-print.js'), qs = doc.createElement('script');
      qs.src = (at > 0 ? me.slice(0, at) : '') + 'gmt-print-queue.js?v=20261215b2114'; doc.head.appendChild(qs);
    }
  } catch (_) {}
})(window);
