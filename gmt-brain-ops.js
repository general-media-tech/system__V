/* gmt-brain-ops.js — «احكيلي شو صار» (BRAIN-Y07 · دراسة BRAIN-Y07): جملة عادية ⇐ عمليات ⇐ بطاقات ⇐ الشاشة معبّاية.
   البنية (حتى يقدر يشتغلها أيّ فهم أذكى لاحقاً):
     ① CATALOG: كلّ عملية وخاناتها، ومستعدّة ولّا لسّا.
     ② plan(نصّ) ⇒ {ops:[{op,…خانات}], left:[…]} — هلّق بالقواعد؛ أيّ مصدر تاني لازم يرجّع نفس الشكل.
     ③ check(عملية) ⇒ الناقص/الغلط. ولا شي بيتنفّذ من أيّ مصدر قبل ما يمرق منها وقبل كبسة إنسان.
     ④ answer() بطاقات · fill() بتفتح شاشة النظام نفسها معبّاية، والحفظ بزرّها.
   ⛔ هالملفّ ما بيكتب ولا دولار: قراءة (فرع · تكرار) وتعبئة خانات بس. */
(function (g) {
  'use strict';
  if (g.GMTBrainOps) return;

  var CATALOG = [
    { op: 'debt.new', t: 'دين جديد', ready: 1, slots: { direction: 'owed_to_me | i_owe', person: 'نصّ', amount: 'رقم $', cash: 'admin أو فاضي' } },
    { op: 'debt.pay', t: 'دفعة دين', ready: 1, slots: { direction: 'owed_to_me | i_owe', person: 'نصّ', amount: 'رقم $' } },
    { op: 'expense', t: 'مصروف', ready: 1, slots: { kind: 'general | drawing | branch', title: 'نصّ', amount: 'رقم', currency: 'usd | syp', branch: 'مفتاح الفرع' } },
    { op: 'branch.withdraw', t: 'سحب من صندوق فرع', ready: 1, slots: { branch: 'مفتاح الفرع', amount: 'رقم $' } },
    { op: 'branch.pay', t: 'مصاري لفرع', ready: 0, slots: { branch: 'مفتاح الفرع', amount: 'رقم $', type: 'commission | advance | return' } },
    { op: 'ask.paid', t: 'دفعت لحدا (شو هي؟)', ready: 1, slots: { as: 'debt.pay | debt.new | expense', person: 'نصّ', amount: 'رقم $' } },
    { op: 'custody', t: 'وديعة / إعارة عند حدا', ready: 1, slots: { kind: 'loan | consign', person: 'نصّ', items: 'نصّ (المنتج بيختاره الإنسان)' } },
    { op: 'eu.parcel', t: 'رسالة شراء أوروبي ملصوقة', ready: 1, slots: { raw: 'نصّ الرسالة' } },
    { op: 'supplier.pay', t: 'دفعة لمورّد / شحن', ready: 0, go: 1 }, { op: 'commission', t: 'عمولة موظّف', ready: 0, go: 1 },
    { op: 'stock.move', t: 'نقل بضاعة', ready: 1, by: 'gmt-brain-prep' },
    { op: 'quote', t: 'عرض سعر', ready: 1, by: 'gmt-brain-prep' },
    { op: 'purchase', t: 'فاتورة شراء / شحنة', ready: 0, go: 1 }, { op: 'price', t: 'تغيير سعر', ready: 1, slots: { product: 'نصّ', pid: 'رقم المنتج (بيختاره الإنسان)', amount: 'السعر الجديد $' } }, { op: 'adjust', t: 'تسوية جرد', ready: 0, go: 1 },
    { op: 'return', t: 'مرتجع / تبديل', ready: 0, go: 1 }, { op: 'sale', t: 'عملية بيع', ready: 0, go: 1 }, { op: 'order', t: 'حالة أوردر', ready: 0, go: 1 }, { op: 'warranty', t: 'صيانة / كفالة', ready: 0, go: 1 },
    { op: 'custmsg', t: 'رسالة للزبون', ready: 0, go: 1 }, { op: 'damaged', t: 'قطعة تالفة', ready: 0, go: 1 },
    { op: 'repair', t: 'استلام جهاز صيانة', ready: 1, slots: { device: 'نصّ', person: 'نصّ', phone: 'رقم (ما بينحطّ برابط)', problem: 'نصّ' } },
    { op: 'barcode', t: 'باركود الشركة لمنتج', ready: 1, slots: { product: 'نصّ', pid: 'رقم المنتج', code: '8–14 رقم' } },
    { op: 'serial', t: 'رقم قطعة (سيريال/IMEI)', ready: 1, slots: { product: 'نصّ', pid: 'رقم المنتج', code: 'الرقم' } },
    { op: 'stock', t: 'تعديل كمية منتج', ready: 1, slots: { product: 'نصّ', pid: 'رقم المنتج (بيختاره الإنسان)', qty: 'العدد الجديد' } },
    { op: 'voucher', t: 'قسيمة شراء', ready: 1, slots: { amount: 'رقم $', pct: 'زيادة %' } }
  ];
  var SALE = /(?:^|\s)سجل(?:لي)?\s+(?:عملي[ةه]\s+)?(?:بيع[ةه]?|مبيع)(?=\s|$)|(?:^|\s)(?:اخد|اخذ)\s.*عل[ىي]\s+(?:ال)?حساب/;
  var LATER = [['sale', SALE], ['purchase', /فاتور[ةه]\s*(?:ال)?شرا|وصلت\s+(?:ال)?شحن[ةه]/], ['adjust', /تسوي[ةه]\s*(?:ال)?جرد/],
    ['return', /مرتجع|(?:^|\s)(?:رج[ّ]?ع)\s+(?:ال)?(?:كاميرا|عدس|منتج|بضاع)|تبديل/], ['order', /(?:ال)?[اأ]وردر|انشحن/], ['warranty', /صيان[ةه]|كفال[ةه]/]];

  function digits(s) { return String(s || '').replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); }).replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); }); }
  /* توحيد بنفس الطول ما عدا التشكيل: أإآ→ا · ى→ي */
  function norm(s) { return digits(s).replace(/[\u064B-\u0652ـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي'); }

  var WORDS = [[/(?:^|\s)ميتين(?=\s|$)/, 200], [/(?:^|\s)تلتميه|(?:^|\s)تلتمي[ةه]/, 300], [/(?:^|\s)خمسمي[ةه]/, 500], [/(?:^|\s)مي[ةه](?=\s|$)/, 100], [/(?:^|\s)خمسين(?=\s|$)/, 50], [/(?:^|\s)الفين(?=\s|$)/, 2000], [/(?:^|\s)الف(?=\s|$)/, 1000]];
  /* (BRAIN-F50) «اربعين» · «خمسه وعشرين» · «ميه وخمسين» ⇒ أرقام، وحشو الكلام («يا عقل · هلق · من شوي») بينشال — امتحانه t_brain_patterns */
  var UNIT = { 'واحد': 1, 'تنين': 2, 'تلات[ةه]': 3, 'ثلاث[ةه]': 3, 'اربع[ةه]': 4, 'خمس[ةه]': 5, 'ست[ةه]': 6, 'سبع[ةه]': 7, 'تماني[ةه]': 8, 'ثماني[ةه]': 8, 'تسع[ةه]': 9 };
  var TEN = { 'عشر[ةه]': 10, 'خمسطعشر?': 15, 'عشرين': 20, 'تلاتين': 30, 'ثلاثين': 30, 'اربعين': 40, 'خمسين': 50, 'ستين': 60, 'سبعين': 70, 'تمانين': 80, 'ثمانين': 80, 'تسعين': 90 };
  var HUN = { 'مي[ةه]': 100, 'ميتين': 200, 'تلتمي[ةه]': 300, 'تلاتمي[ةه]': 300, 'اربعمي[ةه]': 400, 'خمسمي[ةه]': 500, 'ستمي[ةه]': 600, 'سبعمي[ةه]': 700, 'تمنمي[ةه]': 800, 'تسعمي[ةه]': 900, 'الف': 1000, 'الفين': 2000 };
  function alt(o) { return '(?:' + Object.keys(o).join('|') + ')'; }
  var WNUM = new RegExp('(^|\\s)(ب|و)?((?:' + alt(HUN) + '(?:\\s+و\\s*(?:' + alt(UNIT) + '\\s+و\\s*)?' + alt(TEN) + ')?|(?:' + alt(UNIT) + '\\s+و\\s*)?' + alt(TEN) + ')(?:\\s+(?:الف|الاف))?)(?=\\s|$|[،,.؟?])', 'g');
  function wordVal(w) { var m = [HUN, TEN, UNIT]; for (var i = 0; i < 3; i++) for (var k in m[i]) if (new RegExp('^(?:' + k + ')$').test(w)) return m[i][k]; return 0; }
  function numWords(s) {
    return s.replace(WNUM, function (all, a, pre, body) {
      var w = body.split(/\s+و?\s*|\s+/).filter(Boolean), mult = w.length > 1 && /^(?:الف|الاف)$/.test(w[w.length - 1]) ? (w.pop(), 1000) : 1;
      var v = w.reduce(function (t, x) { return t + (wordVal(x) || wordVal(x.replace(/^و/, ''))); }, 0);
      return v ? a + (pre === 'ب' ? 'ب ' : pre === 'و' ? 'و' : '') + v * mult : all;
    });
  }
  var FILLER = /(^|\s)(?:يا\s+(?:عقل|معلم|زلم[ةه]|حبيبي)|لو\s+سمحت|من\s+فضلك|رجاء|هلق|هلا|هسا|من\s+شوي|قبل\s+شوي|اليوم|طيب|تمام|ايضا|كمان|\S*\*\S*)(?=\s|$)/g;
  function clean(s) { return numWords(norm(s).replace(FILLER, '$1').replace(FILLER, '$1').replace(/(^|\s)(?:ال|هال|لل)\s*(?=\d)/g, '$1')).replace(/[ \t]+/g, ' ').trim(); }
  function amountOf(c) {
    var m = /(?:^|[\s$ـب])(\d{1,3}(?:,\d{3})+|\d+(?:\.\d{1,2})?)(?:\s*(الف|k))?(?![\d\/\-:a-z]|\s?(?:مم|mm|ملم|واط)(?=\s|$))/i.exec(c);   /* «250D» و«50 مم» مو مبالغ */
    if (m) return { v: Number(m[1].replace(/,/g, '')) * (m[2] ? 1000 : 1), raw: m[0] };
    for (var i = 0; i < WORDS.length; i++) { var w = WORDS[i][0].exec(c); if (w) return { v: WORDS[i][1], raw: w[0] }; }
    return null;
  }
  var SYP = /(?:^|\s|\d)(?:ليره|ليرة|ليرات|ل\.\s?س\.?|سوري[ةه]?)(?=\s|$|[،,])/;   /* «سجل سحبت» مو ليرة */

  /* الفروع: [{key_name,display_name}] — «المستودع» = حلب · «درعه» = درعا */
  function branchRe(b) {
    var names = [norm(b.display_name).replace(/^ال/, ''), b.key_name];
    if (b.key_name === 'haleb') names.push('مستودع', 'مخزن');
    if (b.key_name === 'daraa') names.push('درعه');
    return new RegExp('(?:^|\\s)(?:من\\s+|لل|لـ|ل|ب)?(?:\\s*(?:ال)?(?:فرع|صندوق)\\s+)?(?:ال)?(?:' + names.filter(Boolean).map(function (n) { return n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[ةه]$/, '[ةه]'); }).join('|') + ')(?=\\s|$|[:،,.؟])');
  }
  function branchIn(c, brs) {
    for (var i = 0; i < (brs || []).length; i++) { if (/^(china|germany)$/.test(brs[i].key_name)) continue; var m = branchRe(brs[i]).exec(c); if (m) return { key: brs[i].key_name, raw: m[0], name: brs[i].display_name }; }
    return null;
  }

  var STOPW = /^(?:من|على|علي|عند|مع|في|و|ب|اليوم|مبارح|امس|هلق|دين|دينو|دينه|دفعه|دفعة|دولار|\$|ليره|ليرة|سوري|اله|إله|الو|الي|إلي|عندي|مني|كاش|نقدي|مصاري|منهم|منها|صندوق|بدين|بالدين|انا|احنا|نحن|مي[ةه]|ميتين|خمسين|خمسمي[ةه]|الف|الفين)$/;
  /* الاسم بعد حرف/فعل: لحدّ ٣ كلمات بلا أرقام ولا كلمات وقف */
  function nameAfter(c, re) {
    var m = re.exec(c); if (!m) return '';
    var w = c.slice(m.index + m[0].length).trim().split(/\s+/), out = [];
    for (var i = 0; i < w.length && out.length < 3; i++) { var x = w[i].replace(/[،,.:؟?!]+$/, ''); /* «علي» اسم إذا إجى أوّل أو بعد «أبو/أم/عبد» */
      var isName = x === 'علي' && (!out.length || /^(?:ابو|ام|ابن|عبد)$/.test(out[out.length - 1]));
      if (!x || /\d/.test(x) || !isName && STOPW.test(x) || GOODS.test(x) || LEND.test(x) || /^(?:دفع|سحب|اخد|اخذ|عطي|سجل|رجع|استلم|قبض)/.test(x)) break; out.push(x); if (x !== w[i]) break; }
    return out.join(' ').replace(/^(?:ال)?(?:زبون|سيد|استاذ|معلم)\s+/, '');
  }

  var QUESTION = /^\s*(?:كيف|شلون|شو|قديش|قدي\s|كم|ليش|وين|هل|مين|ايمت|امتى|متى|اي[ةه]?\s)|[؟?]\s*$/;
  var ACT = /^\s*(?:مصروف|مصاريف|مصروفي|مسحوبات)\s|(?:^|\s)(?:اله\s+عندي|الي\s+عند|اعطاني|عطاني|سلفني|داينني|دينني|صار\s+علي[ه]?|مديون|(?:بدو|بده|بدها)\s+مني|بيطلعلي|حولت?\s+لي|حولي|وصلني|وصلتني|بعتلي|كلفني|كلفتني|(?:اخد|اخذ)\s+مني|(?:استلف|تسلف|استقرض)(?=\s)|رجع\s?لي|سدد|بعتولنا|بعتولي|بعتوا\s+(?:لنا|لي)|بعتلنا|بعتتلنا|حولولنا|حولولي|حولوا\s+(?:لنا|لي)|حولتلنا|دزولنا|وصلنا|(?:رجعنا|رجعت)(?:ل(?:هم|و|ه|ها)|\s+ل(?:هم|و)))(?=\s|$)|(?:^|\s)(?:غير|عدل|خلي|حط|سوي|زيد|نزل|صار)\s+سعر(?=\s)|^\s*سعر\s.+\s(?:صار|يصير|خليه)\s|(?:^|\s)و?(?:داينت|دينت|تداينت|طلعت|حطيت|اشتريت|وفيت|سجل(?:لي)?|دفعت|دفعنا|دفعلي|دفعولي|سددت|عطيت|اعطيت|عطينا|سحبت|سحبنا|اخدت|اخذت|اخدنا|استلمت|استلمنا|قبضت|قبضنا|صرفت|صرفنا|رجعت|رجعنا|استلفت|استدنت|سلفت|دين(?:\s+جديد)?\s+(?:على|علي|ل))/;
  /* فعل ماضي + (مبلغ أو «سجل … دين») ⇒ أمر تسجيل؛ السؤال مو أمر */
  /* (BRAIN-Y10) العمليات اللي شاشتها هي اللي بتسجّلها: العقل بيلاقي السجلّ وبيفتح الشاشة، ما بيعبّي ولا بيحفظ */
  var GO = { 'return': ['pos.html', 'افتح نقطة البيع'], sale: ['pos.html', 'افتح نقطة البيع'], warranty: ['orders.html?repairs=1', 'افتح طلبات الصيانة'],
    order: ['orders.html', 'افتح الأوردرات'], purchase: ['purchase.html', 'افتح المشتريات'], adjust: ['inventory.html?settle=1', 'افتح تسوية الجرد'],
    'supplier.pay': ['purchase.html?aging=1', 'افتح ديون المورّدين'], commission: ['admin_pos.html', 'افتح إدارة نقطة البيع'],
    custmsg: ['orders.html', 'افتح الأوردرات'], damaged: ['inventory.html', 'افتح الجرد'] };
  var STAFF_GO = /^(?:return|sale|warranty)$/;
  var OST = { pending: 'قيد التجهيز', prepared: 'محضّرة', shipped: 'بالطريق', delivered: 'بانتظار التحصيل', completed: 'تم التحصيل', returned: 'مرتجع' };
  var THING = '(?:كاميرا|كاميره|كمرا|عدس[ةه]|درون|مايك|ستاند|ترايبود|فلاش|بطاري[ةه]|شاحن|منتج|بضاع[ةه]|قطع[ةه]|جهاز)';
  var NOTWHO = new RegExp('^(?:سجل|سجلي|سجلت|انه|هلق|هلا|ايضا|اليوم|من|شوي|يا|عقل|لو|سمحت|طيب|رجع|رجعت|رجعلي|يرجع|ترجع|مرتجع|تبديل|بدل|بدلت|يبدل|تبدل|بدو|بده|بدها|اعمل|عمل|في|ل|لل|تبع|عند|عن|وين|صار|صارت|شو|مع|صيان[ةه]|بصيان[ةه]|افتح|' + THING + '|كانون|نيكون|سوني|فوجي|غودوكس|dji|افاتا|ميني|نيو|هيرو|اوسمو|بوكيت)$', 'i');
  function goName(c) {
    var out = [];
    c.replace(/[؟?]/g, ' ').split(/\s+/).forEach(function (w) {
      var bare = w.replace(/^و?(?:بال|لل|ال)/, '');
      if (!w || /[\d$]/.test(w) || NOTWHO.test(w) || NOTWHO.test(bare) || out.length > 1) return;
      if (!out.length && /^(?:ال|بال|لل)/.test(w)) return;
      out.push(!out.length && w.charAt(0) === 'ل' && w.length > 3 ? w.slice(1) : w);
    });
    return out.join(' ');
  }
  /* «ابعت لسامر رسالة إنه طلبيته انشحنت» — الصيغة بزرّ الواتساب بالأوردر نفسه، العقل بس بيلاقيه */
  var MSGW = /^(?:و|ب)?(?:ال)?(?:ابعت\S*|ابعث\S*|جهز\S*|اكتب\S*|خبر|خبرو|بلغ|بلغو|رساله|رسالة|واتس|واتساب|انه|ان|انو|زبون|للزبون|طلبي\S*|اوردر\S*|انشحن\S*|وصل\S*|جاهز\S*|تتبع|رقم|على|عالواتس|ع)$/;
  function msgIn(c) {
    if (!/(?:^|\s)(?:ابعت|ابعث|ابعتله|جهز|جهزلي|اكتب|اكتبلي|خبر|بلغ)/.test(c) || !/رسال[ةه]|واتس|طلبي|اوردر/.test(c)) return null;
    if (/(?:ال|لل)(?:ادار|مدير|موظف|فرع|مورد|شرك)|تيلي|جديد|عرض\s+سعر|اعلان|منشور|كل\s+(?:ال)?زباين/.test(c)) return null;
    var out = [];
    c.split(/\s+/).forEach(function (w) {
      if (!w || /[\d$]/.test(w) || MSGW.test(w) || NOTWHO.test(w) || out.length > 1) return;
      if (!out.length && /^(?:ال|بال|لل)/.test(w)) return;
      out.push(!out.length && w.charAt(0) === 'ل' && w.length > 3 ? w.slice(1) : w);
    });
    return out.length ? { op: 'custmsg', text: c, name: out.join(' ') } : null;
  }
  /* «سجل تالف كاميرا 250d» · «انكسرت عدسة 50 بالمحل» — الكمّية بتتعدّل من الجرد بسبب «قطعة تالفة» */
  var DMG = /(?:^|\s)(?:تالف[ةه]?|تلفت?|انكسرت?)(?=\s|$)/;
  function dmgIn(c) {
    if (!DMG.test(c) || /زبون|صيان|كفال|دولار|\$|مصاري|دين/.test(c)) return null;
    var name = c.replace(/(?:^|\s)(?:سجلي?|انه|انو|في|عندنا|عنا|صار|صارت|تالف[ةه]?|تلفت?|انكسرت?|وحد[ةه]|قطع[ةه]|كسر)(?=\s|$)/g, ' ')
      .replace(/(?:^|\s)(?:بال\S+|بدرعا|بحلب|بالفاخوري|من\s+(?:ال)?(?:محل|فرع|مستودع))(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
    return name.length > 1 ? { op: 'damaged', text: c, product: name } : null;
  }
  /* «بطاريتين» ⇒ «بطارية» ×2 · «3 قطع» ⇒ ×3 */
  var DUAL = { 'كاميرتين': 'كاميرا', 'عدستين': 'عدسة', 'بطاريتين': 'بطارية', 'فلاشين': 'فلاش', 'مايكين': 'مايك', 'ستاندين': 'ستاند', 'شاحنين': 'شاحن', 'درونين': 'درون', 'جهازين': 'جهاز' };
  function countOf(c) {
    var q = 1; c = c.replace(/(^|\s)(\d{1,2})\s+قطع(?=\s|$)/, function (_, a, d) { q = Number(d) || 1; return a; }).replace(/(^|\s)(?:قطعتين|تنتين|تنين)(?=\s|$)/, function (_, a) { q = 2; return a + 'قطعة'; })
      .replace(new RegExp('(^|\\s)(ال)?(' + Object.keys(DUAL).join('|') + ')(?=\\s|$)'), function (_, a, al, w) { q = 2; return a + DUAL[w]; });
    return { t: c.replace(/\s+/g, ' ').trim(), qty: q };
  }
  function goIn(c) {
    if (/دولار|\$|مصاري|دين|اعار[ةه]|امان[ةه]|وديع[ةه]/.test(c)) return null;
    if (/(?:^|\s)(?:وين(?:\s+صارت?)?|شو\s+صار\s+ب)\s*(?:جهاز|صيان[ةه](?:\s+جهاز)?)\s+(?!ال)\S/.test(c) && !/مستودع|قارئ|باركود|طابع|كاشير/.test(c)) {
      var wn = goName(c); return wn ? { op: 'warranty', text: c, name: wn } : null;
    }
    if (QUESTION.test(c)) return null;
    var other = msgIn(c) || dmgIn(c); if (other) return other;
    if (/تسوي[ةه]\s*(?:ال)?جرد/.test(c) && /(?:^|\s)(?:سجل|اعمل|سوي|ابدا|بدي|بدنا)(?=\s|$)/.test(c)) return { op: 'adjust', text: c };
    if (/تقرير|قائم[ةه]|لائح[ةه]|اعرض|فرجيني|ورجيني|جدول|احصا|(?:^|\s)كم\s/.test(c)) return null;
    if (!/(?:^|\s)(?:رجع|رجعت|يرجع|ترجع|بدل|بدلت|يبدل|تبدل|تبديل|مرتجع)(?=\s|$)/.test(c)) return null;
    var raw = c, cnt = countOf(c); c = cnt.t;
    if (!new RegExp('(?:^|\\s)(?:ال)?' + THING + '(?=\\s|$)').test(c) && !/(?:^|\s)(?:مرتجع|تبديل)(?=\s|$)/.test(c)) return null;
    var ph = (/(?:^|\s)((?:\+?963|0)?9\d{8})(?=\s|$)/.exec(c) || [])[1] || '', n = goName((ph ? c.replace(ph, ' ') : c).replace(/[a-z][a-z0-9.\-_]*/gi, ' ').replace(/(^|\s)(?:مم|ملم|متر|واط|سم|قطع)(?=\s|$)/g, '$1')), it = retItem(c, n); it.qty = cnt.qty;
    return n || ph || it.name ? Object.assign({ op: 'return', text: raw, name: n }, ph ? { phone: ph } : {}, it.name ? { product: it.name } : {}, it.qty > 1 ? { qty: it.qty } : {}) : null;
  }
  /* (BRAIN-F57) شو رجع وقدّيش: «رجع سامر عدسة 50 مم» ⇒ «عدسة 50 مم» · «رجع خالد بطاريتين» ⇒ بطارية ×2. كلمة عامّة لحالها («الكاميرا») ⇒ الإنسان بيختار البند */
  var RETW = /^(?:و|ب|ف)?(?:ال)?(?:سجل|سجلي|سجلت|انه|انو|هلق|هلا|ايضا|كمان|اليوم|مبارح|من|شوي|يا|عقل|لو|سمحت|طيب|رجع|رجعت|رجعلي|رجعوا|رجعو|يرجع|ترجع|رجعنا|مرتجع|تبديل|بدل|بدلت|يبدل|تبدل|بدو|بده|بدها|بدي|اعمل|عمل|في|ل|لل|تبع|عند|عن|مع|علي|على|زبون|زبونه|الزبون|زبونة|فاتوره|فاتورة|محل|انا|هو|هي|كل|هاد|هي|هديك|اله|الها|لانها|لانه|ما)$/;
  function retItem(c, name) {
    var own = {}; norm(name || '').split(/\s+/).forEach(function (w) { if (w) { own[w] = 1; own['ل' + w] = 1; } });
    var t = c.replace(/[؟?.،,!]/g, ' ').replace(/(?:^|\s)(?:\+?963|0)?9\d{8}(?=\s|$)/, ' ').replace(/(^|\s)قطع[ةه]?(?=\s|$)/g, '$1');
    var w = t.split(/\s+/).filter(function (x) { return x && !RETW.test(x) && !own[x]; }).map(function (x) { return x.replace(/^(?:بال|لل|ال)(?=\S{2})/, ''); }).slice(0, 7);
    return { name: w.join(' ') };
  }
  var GENERIC = new RegExp('^' + THING + '$');
  /* بنود الفاتورة اللي بتطابق الكلام · كلمة عامّة لحالها ما بتكفي إلا إذا الفاتورة بند واحد */
  function retPick(items, product) {
    var w = norm(product || '').toLowerCase().split(/\s+/).filter(function (x) { return x && !GENERIC.test(x); }); if (!w.length) return items.length === 1 ? items : [];
    var R = items.map(function (x) { var n = norm(x.product_name).toLowerCase().replace(/[-_]/g, ''); return { x: x, s: w.filter(function (k) { return n.indexOf(k.replace(/[-_]/g, '')) > -1; }).length }; }).sort(function (a, b) { return b.s - a.s; });
    return R.length && R[0].s && R[0].s * 2 >= w.length ? R.filter(function (r) { return r.s === R[0].s; }).map(function (r) { return r.x; }) : [];
  }
  function retUrl(x, ret) { return 'pos.html?view=' + encodeURIComponent(x.id) + '&inv=' + encodeURIComponent(x.inv_number || '') + '&ret=' + encodeURIComponent(ret); }
  function retBtns(o, x) {
    var I = (x.items || []).filter(function (i) { return i.product_id && Number(i.qty) > 0; }), hit = retPick(I, o.product), L = (hit.length ? hit : I).slice(0, 5);
    var b = function (href, t, on) { return '<a data-bop-ret href="' + H(href) + '" style="display:inline-flex;align-items:center;min-height:44px;box-sizing:border-box;margin:5px 0 0 6px;padding:8px 12px;border-radius:11px;font-size:13px;font-weight:800;text-decoration:none;' + (on ? 'background:#1f348f;color:#fff' : 'border:1.5px solid #cbd5e1;background:#fff;color:#0f172a') + '">' + t + '</a>'; };
    return I.length ? '<div>' + L.map(function (i) { var q = Math.min(Number(o.qty) || 1, Number(i.qty)); return b(retUrl(x, i.product_id + '*' + q), 'رجّع ' + H(i.product_name || 'القطعة') + (q > 1 ? ' ×' + q : ''), hit.length > 0); }).join('') + (I.length > 1 || Number(I[0].qty) > 1 ? b(retUrl(x, 'all'), 'رجّع الفاتورة كلّها') : '') + '</div>' : '';
  }
  function goCard(o) {
    var def = CATALOG.filter(function (c) { return c.op === o.op; })[0], to = GO[o.op];
    var found = (o.orders || []).map(function (x) {
      return '<div style="margin-top:6px;font-size:13px">📦 <b>' + H(x.name || '') + '</b> · ' + H(OST[x.status] || x.status || '') + ' · ' + H(String(x.created_at || '').slice(0, 10)) +
        ' <a href="orders.html?order=' + encodeURIComponent(x.id) + '" style="font-weight:900;color:#1f348f">افتح الأوردر</a></div>';
    }).join('') + (o.orders && !o.orders.length ? '<div style="color:#b45309;font-size:12.5px;margin-top:4px">ما لقيت أوردر بهالاسم.</div>' : '') +
      (o.op === 'custmsg' && o.orders && o.orders.length ? '<div style="font-size:12px;color:#526077;margin-top:4px">الرسالة بزرّ الواتساب على الأوردر نفسه.</div>' : '') +
      (o.choices || []).slice(0, 4).map(function (x) {
        return '<div style="margin-top:6px;font-size:13px">📦 ' + H(x.name) + ' <a href="inventory.html?pid=' + encodeURIComponent(x.id) + '&view=edit" style="font-weight:900;color:#1f348f">عدّل الكمية</a></div>';
      }).join('') + (o.op === 'damaged' ? '<div style="font-size:12px;color:#526077;margin-top:4px">بتعديل الكمية اختار السبب «قطعة تالفة».</div>' : '') +
      (o.invoices || []).map(function (x) {
      return '<div style="margin-top:6px;font-size:13px">🧾 ' + H(x.inv_number || x.id) + ' · <b>' + H(x.customer_name || '') + '</b> · ' + Number(x.total || 0) + '$ · ' + H(String(x.created_at || '').slice(0, 10)) +
        ' <a href="pos.html?view=' + encodeURIComponent(x.id) + '&inv=' + encodeURIComponent(x.inv_number || '') + '" style="font-weight:900;color:#1f348f">افتح الفاتورة</a>' + (o.op === 'return' ? retBtns(o, x) : '') + '</div>';
    }).join('');
    return '<div data-bop-go="' + H(o.op) + '" style="border:1px solid #e2e8f0;border-radius:12px;padding:9px;margin-top:8px"><b>' + H(def.t) + '</b>' + (o.name ? ' — ' + H(o.name) : '') + (o.op === 'return' && o.product ? ' · ' + H(o.product) + (o.qty > 1 ? ' ×' + o.qty : '') : '') +
      (found || (o.invoices ? '<div style="color:#b45309;font-size:12.5px;margin-top:4px">' + (o.name || o.phone ? 'ما لقيت فاتورة بهالاسم. جرّب رقم الهاتف: «مرتجع 09…»، أو دوّر بسجلّ الفواتير.' : 'ما لقيت فاتورة فيها هالقطعة. اكتب اسم الزبون كمان.') + '</div>' : '')) +
      (/data-bop-ret/.test(found) ? '<div' : '<br><a href="' + to[0] + '" style="' + BTN + '">' + to[1] + '</a><div') + ' style="font-size:11px;color:#64748b;margin-top:4px">ما بيتسجّل شي من هون · «' + H(o.text) + '»</div></div>';
  }
  function isCommand(text) {
    var t = clean(String(text).replace(TRY, ''));
    if (isEu(String(text))) return true;
    if (split(t).some(function (c) { return goIn(c); })) return true;
    if (/سعر\s+(?:ال)?(?:صرف|دولار)(?=\s|$)/.test(t)) return false;
    if (!QUESTION.test(t) && EXPLIST.test(t) && amountOf(t)) return true;
    if (!QUESTION.test(t) && (SALE.test(t) || /(?:^|\s)سجل(?:لي)?(?=\s).*مرتجع/.test(t) || /مرتجع.*(?:^|\s)سجل(?:ه|و)?(?=\s|$)/.test(t))) return true;
    if (!QUESTION.test(t) && split(t).some(function (c) { return custody(c, []) || repairIn(c) || voucher(c) || codeOp(c) || stockOp(c); })) return true;
    return !QUESTION.test(t) && ACT.test(t) && (!!amountOf(t) || /دفع[ةه](?:\s|$)|سدد\s+(?:(?:كامل|كل)\s+)?(?:ال)?دين|(?:انه|سجل)\s+سدد/.test(t) || /سجل/.test(t) && /دين|مصروف|سحب|دفع/.test(t));
  }
  /* (BRAIN-Y10) «هولدر تلسن عند بلال» · «عطيت سامر الكاميرا إعارة» ⇒ فاتورة تسليم (وديعة/إعارة) — بضاعة مو مصاري */
  var LEND = /^(?:ال|ك)?(?:وديعه|وديعة|اعاره|اعارة|امانه|امانة)$/;
  function custody(c, brs) {
    var lend = /(?:^|\s)(?:ال|ك)?(?:وديعه|وديعة|اعاره|اعارة|امانه|امانة)(?=\s|$)/.exec(c);
    if (/^\s*(?:اعرض|فرجيني|ورجيني|اعطيني|عطيني|قائم[ةه]|لائح[ةه]|بدي|بدنا|ابحث|دور|جرد)/.test(c)) return null;   /* طلب عرض مو تسليم */
    if (/دولار|\$|مصاري|دين|(?:^|\s)(?:عند|ل)\s*(?:ال)?(?:مورد|صين|تصليح|صيانه|صيانة|شحن)/.test(c)) return null;
    var at = /(?:^|\s)عند\s+/.exec(c), person = '', items = '';
    if (at && (GOODS.test(c.slice(0, at.index)) || lend)) {
      person = nameAfter(c, /(?:^|\s)عند\s+/); items = c.slice(0, at.index);
    } else if (lend) {
      person = nameAfter(c, /(?:^|\s)(?:عطيت|اعطيت|سلمت|عطينا|سلمنا)\s+(?:ل|لـ)?\s*/) || nameAfter(c, /(?:^|\s)ل(?!ي\s)(?=\S{2})/); items = c.replace(person, ' ');
    } else return null;
    if (!person || /^(?:ال)?(?:مورد|صين|تصليح|صيانة)$/.test(person) || branchIn(c, brs)) return null;
    items = items.replace(/(?:^|\s)(?:سجل(?:لي)?|انه|تركت|تركنا|حطيت|سلمت|سلمنا|عطيت|اعطيت|عطينا|ل|لـ|(?:ال|ك)?(?:وديعه|وديعة|اعاره|اعارة|امانه|امانة))(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
    return { op: 'custody', kind: lend && /وديع|امان/.test(lend[0]) ? 'consign' : 'loan', person: person, items: items, text: c };
  }
  /* (BRAIN-Y10 · س3169) «زبون جاب كاميرا للتصليح» · «سجل جهاز صيانة» ⇒ شاشة استلام الصيانة معبّاية · (6ت من C · س3112) «اعمل قسيمة ب500 وزيادة 5%» */
  var FIX = '(?:ال|لل|ل|ع)?\\s*(?:تصليح|صيان[ةه])';
  var REP = [new RegExp('(?:^|\\s)(?:زبون[ةه]?|الزبون[ةه]?|شخص|واحد|وحد[ةه]|شب)\\s+(?:\\S+\\s+){0,3}?(?:جاب|جابت|جايب|جايبه|جايب[ةه]|سلم|سلمنا|عنده|عندها|معه|معها)\\s+(.+?)\\s+(?:' + FIX + '|يتصلح|تتصلح|نصلحها|نصلحه|عطلان[ةه]?|خربان[ةه]?)'),
    new RegExp('(?:^|\\s)(?:استلمت|استلمنا|اخدت|اخدنا|خدنا)\\s+(.+?)\\s+' + FIX + '(?=\\s|$)'),
    new RegExp('^\\s*(?:(?:سجل(?:لي)?|بدي|بدنا|اعمل)\\s+)+(?:(?:استلام|اسجل|نسجل|سجل)\\s+)*(?:جهاز\\s+(?:لل?)?)?(?:ال)?(?:صيان[ةه]|تصليح)(?=\\s|$)\\s*(.*)$'),
    new RegExp('^\\s*(?:سجل(?:لي)?\\s+)?(?:استلام\\s+)?جهاز\\s+(?:لل?)?(?:صيان[ةه]|تصليح)\\s*(.*)$')];
  function repairIn(c) {
    if (/دفع|مصروف|صرف|دولار|\$|عمول/.test(c)) return null;   /* أجرة تصليح = مصروف مو استلام */
    for (var i = 0; i < REP.length; i++) {
      var m = REP[i].exec(c); if (!m) continue;
      var rest = String(m[1] || ''), name = nameAfter(c, /(?:^|\s)(?:و)?اسم(?:ه|ها|و)\s+/), ph = (/(?:^|\s)(09\d{8})(?=\s|$)/.exec(c) || [])[1] || '';
      var pr = (/(?:^|\s)((?:ما\s+(?:عم\s+|ع\s*م\s+)?(?:ب?ت|ب?ي)\S+|مكسور\S*|عطل\S*|مشكلت\S*|مشكلة|المشكلة)(?:\s.*)?)$/.exec(c) || [])[1] || '';
      var dev = rest.replace(pr, ' ').replace(/(?:^|\s)(?:و?اسم(?:ه|ها|و)\s+\S+|ورقم\S*|رقم\S*|09\d{8}|تبعو|تبعها|تبعه|من\s+(?:ال)?زبون\S*|عنا)(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
      return { op: 'repair', device: dev, person: name, phone: ph, problem: pr.replace(/\s*(?:و?رقم\S*\s*)?09\d{8}/g, '').trim(), text: c };
    }
    return null;
  }
  function voucher(c) {
    if (!/قسيم[ةه]/.test(c) || !/(?:^|\s)(?:و)?(?:سجل|اعمل|سوي|طلع|اصدر|انشاء|انشئ|انشي|عطيه|اعطيه|بدي|بدنا|حضر)/.test(c)) return null;
    var pct = (/(\d+(?:\.\d+)?)\s*(?:%|بالمي[ةه]|بالما?ي[ةه]|100 بال)/.exec(c) || [])[1];
    var am = (c.replace(/\d+(?:\.\d+)?\s*(?:%|بالمي[ةه])/g, ' ').match(/\d+(?:\.\d{1,2})?/) || [])[0];
    return { op: 'voucher', amount: am ? Number(am) : null, pct: pct ? Number(pct) : null, text: c };
  }
  /* (6ت · من أوامر المالك س2763 · س2537) «سجل هذا الباركود … للفلاش» · «سجل السيريال … لفلاش …» */
  var SAVEW = /(?:^|\s)(?:و)?(?:سجل(?:لي|ه|و|يه)?|حط|ضيف|احفظ|احفظه|اربط|دخل)(?=\s|$)/;
  function codeOp(c) {
    var isBar = /باركود/.test(c), isSer = /(?:^|\s)(?:ال|لل)?(?:سيريال|سريال|ايمي|imei|رقم\s+(?:ال)?(?:قطعه|قطعة|جهاز))(?=\s|$)/i.test(c);
    if (!(isBar || isSer) || !SAVEW.test(c)) return null;
    var m = isSer ? /(?:^|\s)((?=[A-Za-z-]*\d)[A-Za-z0-9-]{6,20})(?=\s|$)/.exec(c) : /(?:^|\s)(\d{8,14})(?=\s|$)/.exec(c);
    var code = m ? m[1] : '', name = (m ? c.replace(m[1], ' ') : c)
      .replace(/(?:^|\s)(?:و)?(?:سجل(?:لي|ه|و|يه)?|حط|ضيف|احفظ|احفظه|اربط|دخل|انه|هذا|هاد|هاي|هي|كباركود|فرعي|الشركه|الشركة|النظام|بالنظام|تبع|تبعو|تبعها|للمنتج|لمنتج|المنتج|منتج|رقم|القطعه|القطعة|الجهاز|في|كمان|(?:ال|لل)?(?:باركود|سيريال|سريال|ايمي|imei))(?=\s|$)/gi, ' ')
      .replace(/(^|\s)(?:لل|ل|لـ)\s*(?=\S{2})/g, '$1').replace(/\s+/g, ' ').trim();
    return { op: isSer ? 'serial' : 'barcode', product: name, code: code, text: c };
  }
  /* (BRAIN-Y10) «عدّل مخزون فلاش 430 بحلب لـ3» · «صار عنا 3 من …» ⇒ بيفتح المنتج، والعدد بيكتبه الإنسان ويحفظه */
  function stockOp(c) {
    var name = '', qty = null, m = /(?:^|\s)(?:و)?(?:عدل|عدلي|صحح|صححلي|ظبط|زبط|حدث)(?:لي)?\s+(?:لي\s+)?(?:ال)?(?:مخزون|كميه|كمية|عدد|رصيد|جرد)(?:\s+(?:تبع|ال))?\s+(.+)$/.exec(c);
    if (m) name = m[1];
    else if ((m = /(?:^|\s)صار(?:\s+في)?\s+(?:عنا|عندنا|عندي)\s+(\d{1,4})\s+(?:(?:قطعه|قطعة|قطع|حبه|حبة|حبات|وحده|وحدة|وحدات)\s+)?من\s+(.+)$/.exec(c))) { qty = Number(m[1]); name = m[2]; }
    else return null;
    name = name.replace(/(?:^|\s)(?:ب|بال|في\s+|ع|بفرع\s+|فرع\s+)?(?:حلب|درعا|الفاخوري|فاخوري|المستودع|مستودع)(?=\s|$)/g, ' ');
    var q = /(?:^|\s)(?:(?:لـ|ل|الي|إلى|صار|يصير|خليه|خليها)\s*)(\d{1,4})\s*(?:قطعه|قطعة|قطع|حبه|حبة|حبات)?\s*$/.exec(name);
    if (q && qty == null) { qty = Number(q[1]); name = name.slice(0, q.index); }
    name = name.replace(/(?:^|\s)(?:قطعه|قطعة|هلق|لو سمحت|عنا|عندنا)(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
    return name.length > 1 ? { op: 'stock', product: name, qty: qty, text: c } : null;
  }
  /* (BRAIN-Y11 «يومي بالحكي») «خلصنا اليوم هيك صار: …» · «مصاريف اليوم: مازوت 20، غدا 8» */
  var DAY = /^\s*(?:(?:يا عقل|سجلي|سجل|انه|خلصنا|خلص|اليوم|هيك|صار|اللي صار|شو صار|ملخص|يومي|يوميتي|حساب اليوم)\s*)+[:：\-]\s*/, EXPLIST = /^\s*(?:(?:يا عقل)\s+)?(?:(?:سجل(?:لي)?)\s+)?(?:مصاريف|مصروفات|مصاريفي|يومي|يوميتي)(?:\s+(?:اليوم|مبارح))?\s*[:：\-]\s*/;
  function split(text) {
    return norm(text).replace(DAY, '')
      .replace(/(\d[^،,\n]*?)\s+و(?=[\u0621-\u064A]{2,}\s+(?:استلف|اخد\s+مني|اخذ\s+مني|سدد|وفاني|عطاني|اعطاني|سلفني)(?=\s|$))/g, '$1\n')   /* «… 200 وبلال سدد» — بلا lookbehind (آيباد قديم) */
      .split(/\n|[،؛]|,(?!\d)|\.(?!\d)|(?:^|\s)(?:وبعدين|بعدين|وكمان|ثم|وبعدها)(?=\s)|\s+و(?=(?:سجل|دفعت|دفعنا|عطيت|اعطيت|سحبت|اخدت|اخذت|استلمت|قبضت|صرفت|رجعت|رجعنا|استلفت|سلفت)(?:\s|$))/)
      .map(function (s) { return s.trim().replace(/^و(?=[\u0621-\u064A]{4,}\s+(?:استلف|اخد\s+مني|اخذ\s+مني|سدد|وفاني|عطاني|اعطاني|سلفني)(?=\s|$))/, ''); }).filter(function (s) { return s.length > 2; }).slice(0, 8);
  }

  /* صيغ «مين أعطى مين» بلهجتنا — الاسم قبل الفعل أو بعده. [regex, op, direction, cash] */
  var NM = '((?:(?:ابو|ام|ابن|عبد)\\s+)?[\\u0621-\\u064A]{2,})', ST = '^\\s*(?:(?:سجل(?:لي)?|انه)\\s+)*', NUM = '(?:\\S*\\d\\S*\\s+(?:دولار\\s+)?)?', E = '(?=\\s|$)';
  var RULES = [
    [ST + NM + '\\s+(?:رجع(?:\\s?لي)?|سدد(?:\\s?لي)?|وفاني)' + E, 'debt.pay', 'owed_to_me'],
    ['(?:^|\\s)(?:رجع\\s?لي|سدد\\s?لي)\\s+' + NUM + NM, 'debt.pay', 'owed_to_me'],
    ['(?:^|\\s)(?:رجعت|رجعنا|سددت|وفيت)\\s+' + NUM + 'ل(?!ي\\s)\\s*' + NM, 'debt.pay', 'i_owe'],
    [ST + NM + '\\s+(?:اعطاني|عطاني|سلفني|داينني|دينني)' + E, 'debt.new', 'i_owe', 'admin'],
    ['(?:^|\\s)(?:اعطاني|عطاني|سلفني|داينني|دينني|تداينت\\s+من)\\s+' + NUM + NM, 'debt.new', 'i_owe', 'admin'],
    ['(?:^|\\s)(?:اخد|اخذ)\\s+مني\\s+' + NUM + NM, 'debt.new', 'owed_to_me', 'admin'],
    [ST + NM + '\\s+(?:اخد|اخذ)\\s+مني' + E, 'debt.new', 'owed_to_me', 'admin'],
    [ST + NM + '\\s+(?:استلف|تسلف|استقرض)\\s+مني' + E, 'debt.new', 'owed_to_me', 'admin'],
    ['(?:^|\\s)(?:استلف|تسلف|استقرض)\\s+مني\\s+' + NUM + NM, 'debt.new', 'owed_to_me', 'admin'],
    ['(?:^|\\s)(?:داينت|دينت)\\s+' + NUM + NM, 'debt.new', 'owed_to_me', 'admin'],
    ['(?:^|\\s)سجل(?:لي)?\\s+علي\\s+' + NUM + NM, 'debt.new', 'owed_to_me', ''],
    ['(?:^|\\s)سجل(?:لي)?\\s+ل(?!ي\\s)' + NM + '.*(?:^|\\s)علي[ي]?' + E, 'debt.new', 'i_owe', ''],
    [ST + NM + '\\s+صار\\s+عليه' + E, 'debt.new', 'owed_to_me', ''],
    ['(?:^|\\s)مديون\\s+ل\\s*' + NM, 'debt.new', 'i_owe', ''],
    [ST + NM + '\\s+(?:بدو|بده|بدها)\\s+مني' + E, 'debt.new', 'i_owe', ''],
    [ST + NM + '\\s+بيطلعلي\\s+(?:منه|منو|معو)' + E, 'debt.new', 'owed_to_me', '']
  ].map(function (r) { return { re: new RegExp(r[0]), op: r[1], dir: r[2], cash: r[3] }; });
  var NOTNAME = /^(?:دولار|ليره|ليرة|سوري|سجل|سجلي|انه|من|مني|علي|عليه|لي|الي|انا|احنا|نحن|هو|هي|اليوم|مبارح|كامل|دين|صندوق)$/;
  /* كلمات بتدلّ على مصروف تشغيل مو بضاعة */
  var EXP = /(?:^|\s)(?:ال|لل|عل|عال)?(?:ضياف[ةه]|قهو[ةه]|شاي|بنزين|مازوت|كهربا\S*|انترنت|نت|اجار|ايجار|توصيل|شحن|اكل|غدا|فطور|قرطاسي[ةه]|نظاف[ةه]|تصليح|مواصلات|تكسي)(?=\s|$)/;

  /* عنوان المصروف: الجملة بلا أفعال وحشو */
  function title(t) {
    var own = /من\s+جيبي/.test(t);
    var x = t.replace(/من\s+(?:ال)?صندوق\s+(?:ال)?(?:ادار[ةه]|عام)/g, ' ').replace(/من\s+(?:جيبي|(?:ال)?صندوق)/g, ' ').replace(/(?:^|\s)(?:سجل(?:لي)?|انه|دفعت|دفعنا|صرفت|صرفنا|طلعت|حطيت|اشتريت|كلفني|كلفتني|مصروف|مصاريف|مصروفي|اليوم|عام|دولار|\$|ليره|ليرة|سوري|ل\.?س|علي|حق|ب|مسحوبات|شخصي|لفرع|فرع)(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
    return own && x ? x + ' (من جيبي)' : x;
  }
  /* «وصلني من حلب ٢ بطارية» بضاعة مو مصاري */
  var GOODS = /(?:^|\s)(?:ال)?(?:كاميرا|كاميرات|عدس\S*|بطاري\S*|فلاش\S*|درون\S*|قطع[ةه]?|قطعتين|منتج\S*|كرتون\S*|كراتين|شنط\S*|حب[ةه]|حبات|بضاع[ةه]|ميكروفون\S*|شاحن\S*|هولدر\S*|حامل|ستاند|ترايبود|كيبل|مثبت|جيمبال|شريح[ةه]|فلاش[ةه]|اضاء[ةه]|مايك\S*|ضو|لمب[ةه]|كشاف|عد[ةه]|اغراض|غراض)(?=\s|$)/;
  /* (BRAIN-Y10) «غيّر سعر X لـ ٢٠٠» · «سعر X صار ٢٠٠» — آخر رقم هو السعر (اسم المنتج فيه أرقام) */
  var PRICE = /(?:^|\s)(?:(?:غير|عدل|خلي|حط|سوي|زيد|نزل)\s+سعر|صار\s+سعر)(?=\s)|^\s*(?:(?:سجل(?:لي)?|انه)\s+)*سعر\s+(?!(?:ال)?(?:صرف|دولار)).+\s(?:صار|يصير|خليه)\s/;
  function priceOp(c) {
    if (!PRICE.test(c) || /سعر\s+(?:ال)?(?:صرف|دولار)(?=\s|$)/.test(c)) return null;
    var nums = c.match(/(?:^|\s|\$|ل|ـ)\d+(?:\.\d{1,2})?(?=\s|\$|$)/g) || [], last = nums.length ? nums[nums.length - 1] : '', at = last ? c.lastIndexOf(last) : -1;
    var name = (at >= 0 ? c.slice(0, at) + ' ' + c.slice(at + last.length) : c).replace(/(?:^|\s)(?:سجل|سجلي|انه|غير|عدل|خلي|خليه|حط|سوي|زيد|نزل|سعر|السعر|صار|يصير|بدو|ل|لل|الي|علي|=|ـ|دولار|\$|ليره|ليرة|ل\.س)(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
    var o = { op: 'price', product: name, amount: last ? Number(last.replace(/[^\d.]/g, '')) : null, text: c }; if (SYP.test(c)) o.currency = 'syp'; return o;
  }
  /* جملة وحدة ⇒ عملية أو null */
  function one(c, brs, prev) {
    var am = amountOf(c), a = am ? am.v : null, rest = am ? c.replace(am.raw, ' ') : c, br = branchIn(rest, brs), cur = SYP.test(c) ? 'syp' : 'usd', m;
    var O = function (op, extra) { var o = { op: op, amount: a, text: c }; if (cur === 'syp') o.currency = 'syp'; for (var k in extra) o[k] = extra[k]; return o; };
    var rp = codeOp(c) || stockOp(c) || repairIn(c) || voucher(c); if (rp) return rp;
    var cu = custody(c, brs); if (cu) return cu;
    var pr = priceOp(c); if (pr) return pr;
    var go = goIn(c); if (go) return go;
    for (var i = 0; i < LATER.length; i++) if (LATER[i][1].test(c) && !/دين/.test(c)) return { op: LATER[i][0], text: c };

    var paid = /(?:^|\s)و?(?:دفعت|دفعنا|سددت|عطيت|اعطيت|عطينا)/.test(c), got = /(?:^|\s)و?(?:اخدت|اخذت|اخدنا|استلمت|استلمنا|قبضت|قبضنا|دفعلي|دفعولي)/.test(c);
    var pulled = /(?:^|\s)و?(?:سحبت|سحبنا)/.test(c), back = /(?:^|\s)و?(?:رجعت|رجعنا)/.test(c);
    var goods = GOODS.test(c) && !/دولار|\$|مصاري|دين/.test(c);
    if (goods && (br && (pulled || got || /(?:^|\s)(?:حولت?\s+لي|حولي|وصلني|وصلتني|بعتت?\s+لي|بعتلي|بعتولنا|بعتولي|بعتوا\s+(?:لنا|لي)|بعتلنا|بعتتلنا|حولولنا|حولولي|حولوا\s+(?:لنا|لي)|حولتلنا|دزولنا|وصلنا)(?=\s|$)/.test(c)) || /رجع|اخد|اخذ|اعطا|عطا|بدو|بده/.test(c))) return null;
    if (br && /(?:^|\s)(?:حولت?\s+لي|حولي|وصلني|وصلتني|بعتت?\s+لي|بعتلي|بعتولنا|بعتولي|بعتوا\s+(?:لنا|لي)|بعتلنا|بعتتلنا|حولولنا|حولولي|حولوا\s+(?:لنا|لي)|حولتلنا|دزولنا|وصلنا)(?=\s|$)/.test(c)) return O('branch.withdraw', { branch: br.key, note: '' });
    if (br && paid && EXP.test(c)) pulled = false;
    else if (!br) for (var j = 0; j < RULES.length; j++) {
      var hit = RULES[j].re.exec(c); if (!hit || NOTNAME.test(hit[1]) || EXP.test(hit[1])) continue;
      var R = RULES[j], sure = R.op !== 'debt.new' || R.cash !== 'admin' || R.dir !== 'i_owe' || /دين|سلف|داين/.test(c);
      return O(R.op, R.op === 'debt.pay' ? { person: hit[1], direction: R.dir } : { person: hit[1], direction: sure ? R.dir : '', cash: R.cash, unsure: sure ? 0 : 1 });
    }
    /* دفعة المورّد والعمولة إلهم شاشاتهم — ما بيتسجّلوا مصروف حتى ما ينحسبوا مرّتين */
    if (paid && /مورد|شرك[ةه]\s+(?:ال)?شحن/.test(c)) return { op: 'supplier.pay', text: c };
    if (paid && !br && /عمول/.test(c)) return { op: 'commission', text: c };

    /* مصروف صريح · أو دفعة على شغلة تشغيل لفرع («دفعت كهربا الفاخوري») */
    var spent = /(?:^|\s)و?(?:طلعت|حطيت|اشتريت)(?=\s)|(?:^|\s)(?:كلفني|كلفتني)(?=\s)/.test(c);
    if (spent && /اشتريت/.test(c) && !EXP.test(c)) return { op: 'purchase', text: c };
    if (br && a && /عمول/.test(c) && !pulled && !got) return O('branch.pay', { branch: br.key, type: 'commission' });
    if (/مصروف|مصاريف|مسحوبات/.test(c) || br && paid && EXP.test(c) || a && !pulled && !got && /(?:^|\s)سجل/.test(c) && EXP.test(c) && !/دين|سلف/.test(c) || spent && a && (EXP.test(c) || /صندوق/.test(c))) {
      var kind = /مسحوبات|مصروفي|شخصي|الي(?:\s|$)/.test(c) ? 'drawing' : br ? 'branch' : 'general';
      var ttl = title(rest.replace(br ? br.raw : '', ' '));
      return O('expense', { kind: kind, branch: kind === 'branch' ? br.key : '', title: ttl });
    }
    /* فرع: سحب منه · مصاري إله */
    if (br && /(?:^|\s)من\s/.test(br.raw.replace(/^\s*/, ' ')) && (pulled || got) && !/دين(?:و|ه)?(?:\s|$)|بالدين/.test(c)) return O('branch.withdraw', { branch: br.key, note: /اله\s+(?:علي|عندي)|دين\s+علي/.test(c) ? 'debt' : '' });
    if (br && pulled) return O('branch.withdraw', { branch: br.key, note: /اله\s+(?:علي|عندي)|دين\s+علي/.test(c) ? 'debt' : '' });
    if (br && (paid || back)) return O('branch.pay', { branch: br.key, type: back ? 'return' : /عمول/.test(c) ? 'commission' : /سلف/.test(c) ? 'advance' : '' });

    /* دفعة من دين */
    if ((m = /(?:من|علي)\s+(?:ال)?(?:دين(?:و|ه|ها)?|حساب(?:و|ه|ها))(?=\s|$)/.exec(c)) && (paid || got || /(?:^|\s)دفع/.test(c))) {
      var who = nameAfter(c, /(?:من|علي)\s+(?:ال)?دين\s+/) || nameAfter(c, /(?:^|\s)(?:دفعت|عطيت|استلمت|اخدت|قبضت)\s+(?:ل|لـ)/) || nameAfter(c, /(?:استلمت|اخدت|اخذت|قبضت)\s+(?:\S*\d\S*\s+)?من\s+(?!(?:ال)?(?:دين|حساب))/) || (prev && prev.person) || '';
      var dir = paid ? 'i_owe' : got ? 'owed_to_me' : '';
      if (/دفعلي|دفعولي/.test(c)) dir = 'owed_to_me';
      return O('debt.pay', { person: who, direction: dir });
    }
    if (/(?:دفعلي|دفعولي)/.test(c)) return O('debt.pay', { person: nameAfter(c, /^(?:\s*(?:سجل(?:لي)?|انه)\s+)*/), direction: 'owed_to_me' });

    /* دين جديد */
    var debtWord = /(?:^|\s)(?:ال)?(?:دين|بالدين|سلف[ةه])(?:\s|$)|استلفت|استدنت|سلفت|(?:^|\s)اله\s+(?:عندي|علي)|(?:^|\s)الي\s+(?:عند|علي)/.test(c) || paid && /(?:^|\s)عليه(?=\s|$)/.test(c);
    if (debtWord) {
      var dirn = '', person = '', cash = 'admin';
      if (/استلفت|استدنت/.test(c)) { dirn = 'i_owe'; person = nameAfter(c, /(?:^|\s)من\s+/); }
      else if (/سلفت/.test(c)) { dirn = 'owed_to_me'; person = nameAfter(c, /سلفت\s+/); }
      else if (/(?:دين|سلف[ةه])\s+(?:جديد\s+)?(?:على|علي)\s+(?!\d)/.test(c) && !/دين\s+علي\s*$/.test(c)) { dirn = 'owed_to_me'; person = nameAfter(c, /(?:دين|سلف[ةه])\s+(?:جديد\s+)?(?:على|علي)\s+/); cash = ''; }
      else if (/(?:^|\s)اله\s+(?:عندي|علي)/.test(c)) { dirn = 'i_owe'; person = nameAfter(c, /^(?:\s*(?:سجل(?:لي)?|انه)\s+)*/) || nameAfter(c, /(?:^|\s)من\s+/); cash = got ? 'admin' : ''; }
      else if (/(?:^|\s)الي\s+عند/.test(c)) { dirn = 'owed_to_me'; person = nameAfter(c, /الي\s+عند\s+/); cash = ''; }
      else if (got) { dirn = 'i_owe'; person = nameAfter(c, /(?:^|\s)من\s+/); if (/بالدين/.test(c) && /بضاع/.test(c)) cash = ''; }
      else if (paid) { dirn = 'owed_to_me'; person = nameAfter(c, /(?:^|\s)(?:دفعت|عطيت|اعطيت|عطينا)\s+(?:ل|لـ)?\s*/); }
      else if ((m = /(?:^|\s)ل(?!ي\s)(\S{2,})\s+عندي/.exec(c))) { dirn = 'i_owe'; person = m[1]; cash = ''; }
      else { person = nameAfter(c, /(?:دين|سلف[ةه])\s+(?:ل|لـ)\s*/); if (person) dirn = 'i_owe'; cash = ''; }
      return O('debt.new', { person: person, direction: dirn, cash: cash });
    }
    /* «أخدت من فلان ٥٠٠» بلا كلمة دين ⇒ مو واضح: دين عليّ أو دفعة من دينه */
    if (got && !br) { var p2 = nameAfter(c, /(?:^|\s)من\s+/); if (p2) return O('debt.new', { person: p2, direction: '', cash: 'admin', unsure: 1 }); }
    /* دفعت/صرفت على شي ⇒ مصروف عام */
    if ((paid || /(?:^|\s)و?صرف/.test(c)) && a) {
      var t2 = title(rest);
      /* «دفعت لفلان ١٠٠» ⇒ ما منخمّن: دين ولا سلفة ولا مصروف */
      var to = /^(?:ل|لـ)\s*(?!ي\s)\S/.test(t2) && nameAfter(c, /(?:^|\s)و?(?:دفعت|دفعنا|عطيت|اعطيت|عطينا|سددت)\s+(?:\S*\d\S*\s+(?:دولار\s+|\$\s*)?)?(?:ل|لـ)\s*/);
      if (to) return O('ask.paid', { person: to, as: '' });
      return t2 ? O('expense', { kind: 'general', branch: '', title: t2 }) : null;
    }
    return null;
  }

  /* (BRAIN-Y10) رسالة Kleinanzeigen/eBay ملصوقة ⇒ «قطعة جديدة» بشحنات أوروبا. خانة العقل سطر واحد ⇒ منرجّع الأسطر لتقراها gmt-euparse */
  function isEu(t) { return /€/.test(t) && /(?:Betrag|Artikelpreis|Käuferschutz|Versand|Aktionsrabatt)/i.test(t); }
  function euLines(t) {
    return String(t).replace(/\s*(?=(?:Betrag|Artikelpreis|Käuferschutz|Versand|Aktionsrabatt|Details|Heute|Gestern|Automatische|سجل|سجّل)(?![a-zA-Zäöü]))/g, '\n').replace(/\s*[·•]\s*/g, '\n')
      .replace(/(Betrag|Artikelpreis|Käuferschutz|Versand|Aktionsrabatt)[ \t]+(?=-?\d)/g, '$1\n').replace(/→\s*/g, '→\n').replace(/(€)\s+(?=-?\d)/g, '$1\n').replace(/(\d{8,})\s+/g, '$1\n').replace(/\n{2,}/g, '\n').trim();
  }
  function plan(text, brs) {
    if (isEu(String(text))) return { ops: [{ op: 'eu.parcel', raw: euLines(text).slice(0, 1500), text: String(text).slice(0, 90) + '…' }], left: [] };
    var ops = [], left = [], prev = null, lastBr = '', list = EXPLIST.exec(norm(text));
    split(clean(list ? norm(text).slice(list[0].length) : text)).forEach(function (c) {
      var o = one(c, brs, prev);
      if (list && !o) {   /* «مصاريف اليوم: مازوت 20، غدا 8» ⇒ كلّ قطعة مصروف */
        var am = amountOf(c), title = am ? c.replace(am.raw, ' ').replace(/(?:^|\s)(?:دولار|ليره|ليرة|سوري|و(?=\s))(?=\s|$)|\$/g, ' ').replace(/^\s*و(?=\S{3})/, '').replace(/\s+/g, ' ').trim() : '';
        if (am && title) { o = { op: 'expense', kind: 'general', title: title, amount: am.v, text: c }; if (SYP.test(c)) o.currency = 'syp'; }
      }
      /* «ورجعنالهم 100» بلا اسم الفرع ⇒ فرع الجملة اللي قبلها */
      if (lastBr && (!o || !o.branch) && /(?:^|\s)(?:رجعنالهم|رجعتلهم|ردينالهم|رديتلهم|عطيناهم|دفعنالهم)(?=\s|$)/.test(c) && amountOf(c)) o = { op: 'branch.pay', branch: lastBr, amount: amountOf(c).v, type: /عمول/.test(c) ? 'commission' : /(?:رجعنالهم|رجعتلهم|ردينالهم|رديتلهم)/.test(c) ? 'return' : '', text: c };
      if (!o) { if (ACT.test(c) || amountOf(c)) left.push(c); return; }
      if (o.branch) lastBr = o.branch;
      /* «وعطيت منهم ١٠٠ لدرعا» بيورث العملة */
      ops.push(o); if (o.person) prev = o;
    });
    return { ops: ops, left: left };
  }

  /* الناقص والغلط — نفس الفحص لأيّ مصدر خطّة (قواعد أو نموذج) */
  function check(o, brs) {
    var bad = [], def = CATALOG.filter(function (c) { return c.op === (o && o.op); })[0];
    if (!def) return ['op'];
    if (!def.ready && o.op !== 'branch.pay') return ['later'];
    if (o.op === 'eu.parcel') return String(o.raw || '').trim() ? [] : ['raw'];
    if (o.op === 'repair' || o.op === 'voucher') return [];
    if (o.op === 'stock') return /^[\w-]{1,64}$/.test(String(o.pid || '')) ? [] : ['pid'];
    if (o.op === 'barcode' || o.op === 'serial') return [!/^[\w-]{1,64}$/.test(String(o.pid || '')) && 'pid', !String(o.code || '').trim() && 'code', o.op === 'barcode' && o.code && !/^\d{8,14}$/.test(o.code) && 'code'].filter(Boolean);
    if (o.op === 'custody') return [!String(o.person || '').trim() && 'person', !/^(loan|consign)$/.test(o.kind) && 'kind'].filter(Boolean);
    var needAmount = o.op !== 'branch.withdraw';
    if (needAmount ? !(Number(o.amount) > 0) : o.amount != null && !(Number(o.amount) > 0)) bad.push('amount');
    if ((o.op === 'debt.new' || o.op === 'debt.pay') && !String(o.person || '').trim()) bad.push('person');
    if (o.op === 'debt.new' && !/^(owed_to_me|i_owe)$/.test(o.direction)) bad.push('direction');
    if (o.op === 'ask.paid') bad.push('as');
    if (o.op === 'price' && !/^[\w-]{1,64}$/.test(String(o.pid || ''))) bad.push('pid');
    if (o.op === 'expense' && !/^(general|drawing|branch)$/.test(o.kind)) bad.push('kind');
    if ((o.op === 'branch.withdraw' || o.op === 'branch.pay' || o.op === 'expense' && o.kind === 'branch') && !(brs || []).some(function (b) { return b.key_name === o.branch; })) bad.push('branch');
    if (o.op === 'branch.pay' && !/^(commission|advance|return)$/.test(o.type)) bad.push('type');
    if (o.currency === 'syp' && o.op !== 'expense') bad.push('currency');
    return bad;
  }

  var TAB = { 'debt.new': 'debts', 'debt.pay': 'debts', 'expense': 'expenses', 'branch.withdraw': 'transfers', 'branch.pay': 'transfers' };
  var KEYS = ['op', 'amount', 'person', 'direction', 'cash', 'kind', 'title', 'branch', 'currency'];
  function url(o) {
    if (o.op === 'eu.parcel') return 'purchase.html?eu=1&bop=' + encodeURIComponent(JSON.stringify({ op: o.op, raw: o.raw }));
    if (o.op === 'voucher') return 'admin_pos.html?bop=' + encodeURIComponent(JSON.stringify({ op: o.op }));
    if (o.op === 'stock') return 'inventory.html?pid=' + encodeURIComponent(o.pid) + '&view=edit';
    if (o.op === 'barcode') return 'inventory.html?pid=' + encodeURIComponent(o.pid) + '&view=edit&bbar=' + encodeURIComponent(o.code);
    if (o.op === 'serial') return '';
    if (o.op === 'repair') return '';   /* الهاتف ما بينحطّ برابط — الزرّ بيفتح الشاشة بنفس الصفحة */
    if (o.op === 'custody') return 'inventory.html?bop=' + encodeURIComponent(JSON.stringify({ op: o.op, kind: o.kind, person: o.person, items: o.items || '' }));
    if (o.op === 'price') return 'inventory.html?pid=' + encodeURIComponent(o.pid) + '&view=edit&bprice=' + encodeURIComponent(o.amount);
    if (o.op === 'branch.pay') return o.type === 'commission' ? url({ op: 'branch.withdraw', branch: o.branch }) : 'admin_pos.html?tab=transfers';
    var x = {}; KEYS.forEach(function (k) { if (o[k] != null && o[k] !== '') x[k] = o[k]; });
    return 'admin_pos.html?tab=' + TAB[o.op] + '&bop=' + encodeURIComponent(JSON.stringify(x));
  }

  /* ── البطاقات ─────────────────────────────────────────── */
  var IN = 'border:1px solid #cbd5e1;border-radius:8px;padding:5px 7px;font:700 12.5px Cairo,sans-serif;max-width:100%';
  var BTN = 'display:inline-block;background:#D5001C;color:#fff;border-radius:10px;padding:8px 14px;font-weight:800;font-size:13px;text-decoration:none;margin-top:8px';
  var H = null, BRS = [], wired = false;
  function sel(k, v, opts) { return '<select data-bk="' + k + '" style="' + IN + '"><option value="">— اختر —</option>' + opts.map(function (x) { return '<option value="' + H(x[0]) + '"' + (x[0] === v ? ' selected' : '') + '>' + H(x[1]) + '</option>'; }).join('') + '</select>'; }
  function inp(k, v, ph, num) { return '<input data-bk="' + k + '"' + (num ? ' type="number" step="0.01" min="0" inputmode="decimal"' : ' type="text"') + ' value="' + H(v == null ? '' : v) + '" placeholder="' + H(ph) + '" style="' + IN + ';width:' + (num ? '92px' : '150px') + '">'; }
  var brOpts = function () { return BRS.filter(function (b) { return !/^(china|germany)$/.test(b.key_name); }).map(function (b) { return [b.key_name, b.display_name]; }); };
  var WHY = { pid: 'المنتج', as: 'شو هي', amount: 'المبلغ', person: 'الاسم', direction: 'مين إلو عند مين', branch: 'الفرع', type: 'نوعها', kind: 'نوع المصروف', currency: 'المبلغ بالدولار (كتبت ليرة)' };
  function body(o) {
    var amount = inp('amount', o.amount, 'المبلغ', 1);
    if (o.op === 'eu.parcel') {
      var r = o.parsed || {}, n = function (v) { return Number(v || 0).toFixed(2) + '€'; };
      return ['<input type="hidden" data-bk="raw" value="' + H(String(o.raw).replace(/\n/g, '\\n')) + '">',
        '<div style="font-size:12.5px;font-weight:800">' + (r.eur_price ? 'السعر ' + n(r.eur_price) + ' · حماية ' + n(r.eur_protection) + ' · شحن ' + n(r.eur_shipping) + (r.eur_discount ? ' · خصم ' + n(r.eur_discount) : '') + (r.total ? ' · المجموع ' + n(r.total) : '') : 'بقرا الأرقام بشاشة القطعة') + (r.title ? '' : ' · اسم القطعة بتكتبه') + '</div>'];
    }
    if (o.op === 'repair') return [inp('device', o.device, 'الجهاز'), inp('person', o.person, 'اسم الزبون'), inp('phone', o.phone, 'رقمه'), inp('problem', o.problem, 'العطل')];
    if (o.op === 'voucher') {
      var tot = o.amount && o.pct ? Math.round(o.amount * (100 + o.pct)) / 100 : o.amount;
      return ['<div style="font-size:13px;font-weight:800">' + (o.amount ? 'المبلغ ' + o.amount + '$' + (o.pct ? ' + زيادة ' + o.pct + '% ⇒ ' + tot + '$' : '') : 'المبلغ بتكتبه بشاشة القسائم') + '</div>'];
    }
    if (o.op === 'custody') return [sel('kind', o.kind, [['loan', 'إعارة (بترجع)'], ['consign', 'وديعة عنده']]), inp('person', o.person, 'عند مين'), inp('items', o.items, 'شو')];
    if (o.op === 'barcode' || o.op === 'serial') {
      var C = o.choices || [];
      if (!C.length) return ['<span style="color:#b91c1c">ما لقيت منتج باسم «' + H(o.product) + '» — اكتب اسمه أوضح.</span>'];
      return [sel('pid', C.length === 1 ? String(C[0].id) : '', C.map(function (x) { return [String(x.id), x.name]; })), inp('code', o.code, o.op === 'serial' ? 'السيريال / IMEI' : 'باركود الشركة')];
    }
    if (o.op === 'stock') {
      var S = o.choices || [];
      if (!S.length) return ['<span style="color:#b91c1c">ما لقيت منتج باسم «' + H(o.product) + '» — اكتب اسمه أوضح.</span>'];
      return [sel('pid', S.length === 1 ? String(S[0].id) : '', S.map(function (x) { return [String(x.id), x.name]; })), '<span style="font-size:12.5px;font-weight:800">' + (o.qty != null ? 'العدد الجديد ' + Number(o.qty) + ' — ' : '') + 'بتكتب العدد بشاشة المنتج وبتحفظ إنت</span>'];
    }
    if (o.op === 'price') {
      var L = o.choices || [];
      if (!L.length) return ['<span style="color:#b91c1c">ما لقيت منتج باسم «' + H(o.product) + '» — اكتب اسمه أوضح.</span>'];
      return [sel('pid', L.length === 1 ? String(L[0].id) : '', L.map(function (x) { return [String(x.id), x.name + ' — هلّق ' + Number(x.price || 0) + '$']; })), 'السعر الجديد ' + amount + ' $'];
    }
    if (o.op === 'debt.new') return [sel('direction', o.direction, [['owed_to_me', 'إلي عنده (بيدفعلي)'], ['i_owe', 'إلو عندي (بدفعله)']]), inp('person', o.person, 'الاسم'), amount + ' $', sel('cash', o.cash || 'none', [['admin', 'تحرّك كاش بصندوق الإدارة'], ['none', 'بلا كاش']])];
    if (o.op === 'debt.pay') return [sel('direction', o.direction, [['owed_to_me', 'هو دفعلي'], ['i_owe', 'أنا دفعتله']]), inp('person', o.person, 'الاسم'), amount + ' $'];
    if (o.op === 'expense') return [sel('kind', o.kind, [['general', 'مصروف عام'], ['drawing', 'مسحوبات شخصية'], ['branch', 'مصروف فرع']]), inp('title', o.title, 'شو المصروف'), amount + ' ' + (o.currency === 'syp' ? 'ل.س' : '$'), sel('branch', o.branch, brOpts())];
    if (o.op === 'branch.withdraw') return [sel('branch', o.branch, brOpts()), amount + ' $'];
    if (o.op === 'ask.paid') return [sel('as', o.as, [['debt.pay', 'دفعة من دين إله عندي'], ['debt.new', 'سلفة / دين عليه'], ['expense', 'مصروف']]), inp('person', o.person, 'الاسم'), amount + ' $'];
    if (o.op === 'branch.pay') return [sel('branch', o.branch, brOpts()), amount + ' $', sel('type', o.type, [['commission', 'عمولة'], ['advance', 'سلفة'], ['return', 'ردّ مصاري سحبتها']])];
    return [];
  }
  var TITLE = { 'stock': '📦 تعديل كمية', 'barcode': '🏷️ باركود الشركة', 'serial': '🔢 رقم قطعة', 'repair': '🛠️ استلام جهاز صيانة', 'voucher': '🎫 قسيمة شراء', 'debt.new': '💸 دين جديد', 'debt.pay': '💵 دفعة دين', 'expense': '🧾 مصروف', 'branch.withdraw': '🏪 سحب من صندوق فرع', 'ask.paid': '❓ دفعت لحدا — شو هي؟', 'price': '🏷️ تغيير سعر', 'custody': '🤝 بضاعة عند حدا', 'eu.parcel': '📦 قطعة من أوروبا', 'branch.pay': '🏪 مصاري لفرع' };
  /* (BRAIN-Y08) «بيتعلّم من تصحيحك»: غيّرت الاسم بالبطاقة وفتحتها ⇒ بيتذكّر على هالجهاز، ورجّعته متل ما كان ⇒ بينسى */
  var AKEY = 'gmt_bop_alias';
  function aliases() { try { return JSON.parse(g.localStorage.getItem(AKEY)) || {}; } catch (_) { return {}; } }
  function learn(heard, now) {
    var A = aliases(), k = norm(heard).trim(); if (!k || !String(now || '').trim()) return;
    if (norm(now).trim() === k) delete A[k]; else A[k] = String(now).trim();
    try { g.localStorage.setItem(AKEY, JSON.stringify(A)); } catch (_) {}
  }
  /* (BRAIN-Y08) «جرّب: …» ⇒ بيفرجيك شو فهم بلا ما يفتح شي */
  var TRY = /^\s*(?:جر[ّ]?ب|تجربة|تجربه|وضع التجربة)(?:\s*[:：،\-]\s*|\s+)/;
  function card(o, warn, dry) {
    var def = CATALOG.filter(function (c) { return c.op === o.op; })[0];
    if (def.go && GO[o.op]) return goCard(o);
    if (!def.ready && o.op !== 'branch.pay') return '<div style="border:1px dashed #cbd5e1;border-radius:12px;padding:9px;margin-top:8px"><b>' + H(def.t) + '</b> — لسّا ما بقدر أعبّيها، سجّلها من ' + (o.op === 'sale' || o.op === 'return' ? 'نقطة البيع <a href="pos.html" style="font-weight:900;color:#1f348f">(افتحها)</a>.' : 'شاشتها.') + '<br><small style="color:#64748b">' + H(o.text) + '</small></div>';
    var foot = !dry && o.op === 'serial' ? '<button type="button" data-bop-serial style="' + IN + ';margin-top:8px;background:#1f348f;color:#fff">افتح إضافة الأرقام</button>' : !dry && o.op === 'repair' ? '<button type="button" data-bop-repair style="' + IN + ';margin-top:8px;background:#1f348f;color:#fff">افتح استلام الصيانة</button>' : dry ? '<div style="display:flex;gap:6px;margin-top:8px"><button type="button" data-bop-ok style="' + IN + ';background:#f0fdf4">✓ فهمت صح</button><button type="button" data-bop-bad style="' + IN + ';background:#fef2f2">✗ غلط</button></div>' : '<a data-bop-go href="#" style="' + BTN + '"></a>';
    return '<div data-bop-card="' + H(o.op) + '" data-heard="' + H(o.heard || o.person || '') + '" data-cur="' + H(o.currency || '') + '" style="border:1px solid #e2e8f0;border-radius:12px;padding:9px;margin-top:8px"><b>' + TITLE[o.op] + '</b><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">' + body(o).join('') + '</div>' +
      (o.unsure ? '<div style="color:#b45309;font-size:12px;margin-top:4px">ما قلت «دين» — إذا هو عم يدفعلك من دين قديم اكتب «من دين ' + H(o.person) + '».</div>' : '') +
      (o.note === 'debt' ? '<div style="color:#b45309;font-size:12px;margin-top:4px">قلت إنها دين عليك: بنافذة السحب اختار «بتضلّ دين عليّ» — وما تسجّلها دين لحالها حتى ما تنحسب مرّتين.</div>' : '') +
      (o.heard ? '<div style="color:#1f348f;font-size:12px;margin-top:4px">«' + H(o.heard) + '» بتقصد فيها «' + H(o.person) + '» (من تصحيحك) — غيّرها إذا لأ.</div>' : '') +
      (warn ? '<div style="color:#b91c1c;font-size:12px;font-weight:800;margin-top:4px">⚠️ ' + H(warn) + '</div>' : '') +
      '<div data-bop-miss style="color:#b91c1c;font-size:12px;margin-top:4px"></div>' + foot + '<div style="font-size:11px;color:#64748b">«<span data-bop-text>' + H(o.text) + '</span>»</div></div>';
  }
  function read(c) {
    var o = { op: c.getAttribute('data-bop-card') }; if (c.getAttribute('data-cur')) o.currency = c.getAttribute('data-cur');
    c.querySelectorAll('[data-bk]').forEach(function (e) { var v = e.value.trim(), k = e.getAttribute('data-bk'); o[k] = k === 'amount' ? (v === '' ? null : Number(v)) : k === 'cash' ? (v === 'admin' ? 'admin' : '') : k === 'raw' ? v.replace(/\\n/g, '\n') : v; });
    return o;
  }
  /* بعد ما يختار «شو هي» بتصير عملية من الكتالوغ */
  function resolve(o) {
    if (o.op !== 'ask.paid' || !o.as) return o;
    var x = { op: o.as, amount: o.amount, person: o.person };
    if (o.currency) x.currency = o.currency;
    if (o.as === 'debt.pay') x.direction = 'i_owe';
    if (o.as === 'debt.new') { x.direction = 'owed_to_me'; x.cash = 'admin'; }
    if (o.as === 'expense') { x.kind = 'general'; x.title = o.person; delete x.person; }
    return x;
  }
  function sync(c) {
    var o = resolve(read(c)), bad = check(o, BRS), a = c.querySelector('[data-bop-go]'), br = c.querySelector('[data-bk="branch"]');
    if (o.op === 'expense' && br) br.style.display = o.kind === 'branch' ? '' : 'none';
    c.querySelector('[data-bop-miss]').textContent = bad.length ? 'ناقص: ' + bad.map(function (k) { return WHY[k] || k; }).join(' · ') : '';
    if (!a) return o;
    var manual = o.op === 'branch.pay' && o.type && o.type !== 'commission';
    a.textContent = o.op === 'branch.pay' ? (o.type === 'commission' ? 'افتح نافذة السحب (العمولة فيها)' : 'افتح صفحة الفرع (سجّلها بإيدك)') : 'افتح معبّاية';
    if (bad.length && !manual) { a.removeAttribute('href'); a.style.opacity = '.4'; } else { a.setAttribute('href', url(o)); a.style.opacity = '1'; }
    return o;
  }
  /* (6ت) رقم قطعة: نفس نافذة «إضافة الأرقام» (GMTSerialStock) — الحفظ جوّاها بإيد الإنسان */
  function startSerial(v) {
    if (!/^[\w-]{1,64}$/.test(String(v.pid || ''))) return say('اختار المنتج أوّل', 'err');
    var ses = {}; try { ses = JSON.parse(g.localStorage.getItem('gmt_session') || '{}') || {}; } catch (_) {}
    var go = function () { if (g.GMTBrain && g.GMTBrain.close) try { g.GMTBrain.close(); } catch (_) {} g.GMTSerialStock.addFor(v.pid, g.localStorage.getItem('gmt_branch') || ses.branch_key || 'haleb', { first: String(v.code || '') }); };
    if (g.GMTSerialStock) return go();
    var sc = g.document.createElement('script'); sc.src = 'gmt-serial-stock.js?v=20261215b3041'; sc.onload = go; g.document.head.appendChild(sc);
  }
  /* (س3169) استلام الصيانة: نفس شاشة نقطة البيع (GMTRepairs.intake) وبنعبّي خاناتها — «سجّل الاستلام» بإيد الموظّف */
  function startRepair(v) {
    var ses = {}; try { ses = JSON.parse(g.localStorage.getItem('gmt_session') || '{}') || {}; } catch (_) {}
    var go = function () {
      if (g.GMTBrain && g.GMTBrain.close) try { g.GMTBrain.close(); } catch (_) {}
      g.GMTRepairs.intake({ branch: ses.branch_name || '', by: g.localStorage.getItem('gmt_operator_name') || ses.display_name || ses.username || '', list: true });
      var n = 0, t = setInterval(function () {
        if (!g.document.getElementById('ri-name')) { if (++n > 40) clearInterval(t); return; }
        clearInterval(t);
        [['ri-device', v.device], ['ri-name', v.person], ['ri-phone', v.phone], ['ri-problem', v.problem]].forEach(function (f) { var el = g.document.getElementById(f[0]); if (el && f[1]) { el.value = f[1]; el.dispatchEvent(new Event('input', { bubbles: true })); } });
      }, 100);
    };
    if (g.GMTRepairs) return go();
    var sc = g.document.createElement('script'); sc.src = 'gmt-repairs.js?v=20261215b3041'; sc.onload = go; g.document.head.appendChild(sc);
  }
  var REPORT = null;   /* (BRAIN-Y08) «ما فهمت» والـ✗ ⇒ سجلّ «أسئلة ما عرف يجاوبها» */
  function clicked(e) {
    var t = e.target, c = t.closest && t.closest('[data-bop-card]'); if (!c) return;
    if (t.closest('[data-bop-repair]')) { e.preventDefault(); startRepair(read(c)); return; }
    if (t.closest('[data-bop-serial]')) { e.preventDefault(); startSerial(read(c)); return; }
    var go = t.closest('[data-bop-go]');
    if (go) { var ai = c.closest('[data-bop-ai]'); if (ai && go.hasAttribute('href')) try { sugMem(ai.getAttribute('data-bop-ai'), JSON.parse(ai.getAttribute('data-bop-j'))); } catch (_) {}   /* الإنسان وافق ⇒ المرّة الجاية بلا رصيد (على هالجهاز بس) */
      var h0 = c.getAttribute('data-heard'), p = c.querySelector('[data-bk="person"]'); if (go.hasAttribute('href') && h0 && p) learn(h0, p.value); return; }
    var ok = t.closest('[data-bop-ok]'), bad = t.closest('[data-bop-bad]'); if (!ok && !bad) return;
    e.preventDefault();
    if (bad && REPORT) { var q = c.querySelector('[data-bop-text]').textContent; REPORT(q, 'فهمها غلط: ' + JSON.stringify(read(c))); }
    var box = (ok || bad).parentNode; box.textContent = ok ? '✓ تمام' : '✗ انسجّلت بقائمة «ما فهمت» ليتعلّمها';
  }
  function wire() {
    if (wired) return; wired = true;
    var on = function (e) { var c = e.target.closest && e.target.closest('[data-bop-card]'); if (c) sync(c); };
    /* capture: لوحة العقل بتوقّف انتشار الضغطة */
    g.document.addEventListener('input', on, true); g.document.addEventListener('change', on, true); g.document.addEventListener('click', clicked, true);
  }

  async function bills(o, io) {   /* فواتير المرتجع مع بنودها */
    try { o.invoices = await io.invoices(o.name, o) || []; if (!o.invoices.length || !io.items) return; var I = await io.items(o.invoices.map(function (x) { return x.id; })) || []; o.invoices.forEach(function (x) { x.items = I.filter(function (i) { return String(i.invoice_id) === String(x.id); }); }); } catch (_) {}
  }
  /* الأزرار بتتفعّل أوّل ما تنرسم البطاقات باللوحة */
  function arm() { var n = 0, t = setInterval(function () { var L = g.document.querySelectorAll('[data-bop-card]:not([data-ready])'); L.forEach(function (c) { c.setAttribute('data-ready', '1'); sync(c); }); if (L.length || ++n > 40) clearInterval(t); }, 60); }
  /* io = { branches(): Promise<[]>, admin: bool, recent(op): Promise<نصّ تنبيه | ''>, report(q, a) } */
  async function answer(text, io, h) {
    H = h; REPORT = io.report || null;
    var dry = TRY.test(text); if (dry) text = text.replace(TRY, '');
    BRS = await io.branches() || [];
    var p = plan(text, BRS); if (!p.ops.length) return null;
    if (!io.admin && !p.ops.every(function (x) { return STAFF_GO.test(x.op); })) return p.ops.some(function (x) { return /^(?:custmsg|damaged|adjust)$/.test(x.op); }) ? '🔒 هالعملية للإدارة.' : '🔒 تسجيل المصاري للإدارة.';
    var cards = [], A = aliases();
    for (var i = 0; i < p.ops.length; i++) {
      var o = p.ops[i], warn = '', real = o.person && A[norm(o.person).trim()];
      if (real) { o.heard = o.person; o.person = real; }
      if (o.op === 'custmsg' && o.name && io.admin && io.orders) try { o.orders = await io.orders(o.name) || []; } catch (_) {}
      if (o.op === 'damaged' && io.admin && io.find) try { o.choices = await io.find(o.product) || []; } catch (_) { o.choices = []; }
      if (o.op === 'return' && io.invoices) await bills(o, io);
      if (o.op === 'eu.parcel' && io.parse) try { o.parsed = await io.parse(o.raw) || null; } catch (_) {}
      if (/^(price|barcode|serial|stock)$/.test(o.op) && io.find && o.product) try { o.choices = await io.find(o.product) || []; } catch (_) { o.choices = []; }
      if (!dry && io.recent && Number(o.amount) > 0) try { warn = await io.recent(o) || ''; } catch (_) {}
      cards.push(card(o, warn, dry));
    }
    wire();
    if (p.left.length && REPORT) REPORT(p.left.join(' · '), 'ما فهمت هالجزء من: ' + text);
    var html = '<div data-bops>' + (dry ? '🧪 <b>وضع التجربة</b> — ما رح يفتح شي ولا ينسجّل. ' : '🗂️ ') + '<b>فهمت ' + p.ops.length + (p.ops.length === 1 ? ' عملية' : ' عمليات') + '</b>' + (dry ? ':' : ' — راجعها وافتحها وحدة وحدة:') + cards.join('') +
      (p.left.length ? '<div style="color:#b91c1c;font-size:12.5px;margin-top:8px">ما فهمت: ' + p.left.map(h).join(' · ') + '</div>' : '') +
      (dry ? '' : '<div style="font-size:11px;color:#64748b;margin-top:6px">ما بينحفظ شي لحدّ ما تكبس حفظ بالشاشة.</div>') + '</div>';
    arm();
    return html;
  }

  /* ── صفحة الإدارة: ?bop={…} ⇒ شاشة النظام نفسها معبّاية ───────── */
  function sleep(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  async function until(f, n) { for (var i = 0; i < n; i++) { try { if (f()) return true; } catch (_) {} await sleep(250); } return false; }
  function set(id, v) { var e = g.document.getElementById(id); if (!e || v == null || v === '') return; e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }
  function say(m, kind) { if (typeof showToast === 'function') showToast(m, kind || 'success'); }
  async function fill(wait) {
    var q = new URLSearchParams(g.location.search), raw = q.get('bop'), np = q.get('bprice'), bar = q.get('bbar');
    if (bar) {   /* (6ت) الباركود: ما منكتب فوق باركود موجود غيره */
      q.delete('bbar'); g.history.replaceState(g.history.state, '', g.location.pathname + (String(q) ? '?' + q : '') + g.location.hash);
      if (!/^\d{8,14}$/.test(bar)) return false;
      var box = function () { return g.document.querySelector('input[data-f="maker_barcode"]'); };
      if (!await until(function () { return box(); }, wait || 1200)) return false;
      await sleep(300);
      var bx = box(); if (!bx) return false;
      if (bx.value && bx.value.trim() !== bar) { say('🧠 المنتج عنده باركود شركة غيره (' + bx.value + ') — ما غيّرته', 'warn'); return false; }
      bx.value = bar; bx.dispatchEvent(new Event('input', { bubbles: true })); bx.dispatchEvent(new Event('change', { bubbles: true }));
      try { bx.scrollIntoView({ block: 'center' }); } catch (_) {}
      say('🧠 حطّيت الباركود بخانة «باركود الشركة». راجعه ثمّ «حفظ»'); return true;
    }
    if (np) {   /* (BRAIN-Y10) صفحة الجرد فتحت التعديل بـ?pid&view=edit ⇒ منعبّي خانة السعر وبس */
      var pid = q.get('pid'); q.delete('bprice'); g.history.replaceState(g.history.state, '', g.location.pathname + (String(q) ? '?' + q : '') + g.location.hash);
      if (!(Number(np) > 0)) return false;
      var field = function () { return g.document.querySelector('input[data-f="price"]'); };
      if (!await until(function () { return field() && typeof allProducts !== 'undefined'; }, wait || 1200)) return false;
      await sleep(300);
      var pr0 = allProducts.find(function (x) { return String(x.id) === String(pid); }), el = field();
      if (!pr0 || !el || Number(el.value || 0) !== Number(pr0.price || 0)) return false;   /* مو نفس المنتج ⇒ ما منلمس */
      el.value = String(Number(np)); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
      try { el.scrollIntoView({ block: 'center' }); } catch (_) {}
      say('🧠 السعر كان ' + Number(pr0.price || 0) + '$ — حطّيت ' + Number(np) + '$ بالخانة. راجعه ثمّ «حفظ»'); return true;
    }
    if (!raw) return false;
    q.delete('bop'); g.history.replaceState(g.history.state, '', g.location.pathname + (String(q) ? '?' + q : '') + g.location.hash);   /* مرّة وحدة */
    var o; try { o = JSON.parse(raw); } catch (_) { return false; }
    var W = wait || 1200;
    if (o.op === 'eu.parcel') {   /* (BRAIN-Y10) صفحة المشتريات فتحت شحنات أوروبا بـ?eu=1 ⇒ «قطعة جديدة» + لصق + قراءة */
      if (check(o).length || !await until(function () { return g.GMTRole && g.GMTEuParse && g.document.querySelector('[data-eu-new]'); }, W)) return false;
      if (!await g.GMTRole.requireAdmin('تسجيل قطعة من أوروبا من العقل')) return false;
      g.document.querySelector('[data-eu-new]').click();
      if (!await until(function () { return g.document.querySelector('[data-eu-paste]'); }, 40)) return false;
      var ta = g.document.querySelector('[data-eu-paste]'); ta.value = o.raw; ta.dispatchEvent(new Event('input', { bubbles: true }));
      var btn = g.document.querySelector('[data-eu-parse]'); if (btn) btn.click();
      say('🧠 راجع الأرقام والاسم، ثمّ «حفظ»'); return true;
    }
    if (o.op === 'voucher') {   /* شاشة القسائم بإدارة نقطة البيع */
      if (!await until(function () { return g.GMTRole && g.GMTVoucher; }, W)) return false;
      if (!await g.GMTRole.requireAdmin('قسيمة شراء من العقل')) return false;
      g.GMTVoucher.open(); return true;
    }
    if (o.op === 'custody') {   /* (BRAIN-Y10) بصفحة الجرد: نفس زرّ «➕ سلّم معدّات لحدا» */
      if (check(o).length || !await until(function () { return g.GMTRole && g.GMTCustody && g.document.querySelector('[data-out-new]'); }, W)) return false;
      if (!await g.GMTRole.requireAdmin('تسليم بضاعة من العقل')) return false;
      g.document.querySelector('[data-out-new]').click();
      if (!await until(function () { return g.document.querySelector('[data-ho-name]'); }, 40)) return false;
      var put = function (sel0, v, ev) { var e = g.document.querySelector(sel0); if (e && v) { e.value = v; e.dispatchEvent(new Event(ev || 'input', { bubbles: true })); } };
      put('[data-ho-kind]', o.kind, 'change'); put('[data-ho-name]', o.person); put('[data-ho-q]', o.items);
      say('🧠 اختار الفرع والمنتج من القائمة وراجع، ثمّ «سلّم»'); return true;
    }
    if (!await until(function () { return g.GMTRole && g.GMTAsk && (g.branches || []).length; }, W)) return false;
    if (check(o, g.branches).filter(function (k) { return k !== 'amount' || o.op !== 'branch.withdraw'; }).length) return false;
    if (!await g.GMTRole.requireAdmin('تسجيل عملية من العقل')) return false;
    if (o.op === 'debt.new' || o.op === 'debt.pay') {
      if (!await until(function () { return g.GMTDebts && g.document.getElementById('gd-sec') && typeof allManualDebts !== 'undefined'; }, W)) return false;
      if (o.op === 'debt.new') { g.GMTDebts.openNew({ direction: o.direction, person_name: o.person, amount: o.amount, cash_box: o.cash || '' }); say('🧠 راجع الدين ثمّ «حفظ»'); return true; }
      var D = g.GMTDebts, key = D.normName(o.person), open = allManualDebts.filter(function (d) { return !d.voided && D.isOpen(d) && (!o.direction || d.direction === o.direction); });
      var hit = open.filter(function (d) { return D.normName(d.person_name) === key; });
      if (!hit.length) hit = open.filter(function (d) { return D.normName(d.person_name).indexOf(key) >= 0; });
      if (!hit.length) { say('🧠 ما لقيت دين مفتوح باسم «' + o.person + '»', 'warning'); return false; }
      if (new Set(hit.map(function (d) { return D.normName(d.person_name); })).size > 1) { say('🧠 في أكتر من اسم بيشبه «' + o.person + '» — اختار من القائمة', 'warning'); return false; }
      hit.sort(function (a, b) { return String(a.created_at).localeCompare(String(b.created_at)); });
      D.pay(hit[0]);
      var rem = D.remainOf(hit[0]);
      if (!await until(function () { var L = g.document.querySelectorAll('[data-gmt-modal]'), ov = L[L.length - 1]; if (!ov) return false; var f = ov.querySelectorAll('input,select,textarea'); if (f.length < 4) return false; f[1].value = String(o.amount); f[1].dispatchEvent(new Event('input', { bubbles: true })); return true; }, 40)) return false;
      say(o.amount > rem + 0.005 ? '🧠 المبلغ أكبر من الباقي (' + rem + '$) — راجعه' : hit.length > 1 ? '🧠 عنده ' + hit.length + ' ديون — فتحت الأقدم' : '🧠 راجع الدفعة ثمّ «سجّل»', hit.length > 1 || o.amount > rem ? 'warning' : 'success');
      return true;
    }
    if (o.op === 'expense') {
      if (!await until(function () { return typeof openAddExpenseModal === 'function' && g.document.getElementById('modal-body'); }, W)) return false;
      await sleep(400);
      openAddExpenseModal(o.kind === 'drawing' ? 'drawing' : o.kind === 'general');
      if (!await until(function () { return g.document.getElementById('exp-amount'); }, 40)) return false;
      set('exp-title', o.title); set('exp-amount', o.amount); set('exp-currency', o.currency === 'syp' ? 'syp' : 'usd'); if (o.kind === 'branch') set('exp-branch', o.branch);
      say('🧠 راجع المصروف ثمّ «حفظ»'); return true;
    }
    if (o.op === 'branch.withdraw') {
      if (!await until(function () { return g.GMTSettlements && g.GMTBoxOps; }, W)) return false;
      await g.GMTSettlements.open(o.branch);
      await g.GMTSettlements.doWithdraw(o.amount ? { received: o.amount } : {});
      say('🧠 راجع السحب واختار شو بتعمل بالعمولة'); return true;
    }
    return false;
  }

  /* ── (BRAIN-Y12) جملة تسجيل ما فهمتها القواعد ⇒ الذكاء بيقترح العملية، والإنسان بيراجع ويفتح ──
     بيروح للذكاء: الجملة لحالها وأسماء الفروع. المبالغ والأرقام بتنشال قبل الإرسال (#1 · #2) وبترجع من الجملة ⇒ ما بيقدر يخترع مبلغ. ولا رقم من النظام بينبعت */
  var RECORD = /(?:^|\s)و?(?:سجل(?:لي|ي)?|سجلت|قيد(?:لي|ي)?|دون(?:لي)?|ضيف(?:لي|ي)?|حاسبت|حاسبنا|سلمت|سلمنا|استلمت|صرفت|صرفنا|عطيت|عطينا|حولت|حولنا|بعتت|بعتنا|شريت|شرينا|جبت|جبنا|قبضت|قبضنا|خصمت|ناولت|مررت|زتيت|كبيت|نقدت|سكرت|كفيت|غطيت|لميت|لمينا|حصلت|حصلنا|طلعنا|نزلت|فكيت|رديت|ردينا|دفعت|دفعنا|سحبت|سحبنا|اخدت|اخذت|اخدنا|كلفني|كلفنا|تدينت|اشتريت|اشترينا|رجع|رجعت|رجعنا)(?=\s)/;
  var SUG = { 'debt.new': 1, 'debt.pay': 1, expense: 1, 'branch.withdraw': 1, 'branch.pay': 1, 'supplier.pay': 1, commission: 1, 'return': 1, price: 1, damaged: 1 }, SKEY = 'gmt_bop_ai';
  function wants(text) { var t = clean(text); return t.length > 5 && t.length < 260 && !/\n.*\n/.test(text) && !QUESTION.test(t) && !/(?:^|\s)(?:كم|قديش|شو|وين|ليش|كيف|شلون|مين|ملاحظ[ةه]|ذكرني|اكتب|بوست|افتح)(?=\s|:|$)/.test(t) && RECORD.test(t) && (!!amountOf(t) || /(?:^|\s)و?(?:سجل|قيد|دون)/.test(t)); }
  function mask(text) { var nums = [], t = clean(text).replace(/(^|[\s$ـ(])(\+?\d[\d,.]*)(?=[\s$)،,.]|دولار|ليره|ليرة|$)/g, function (_, a, n) { nums.push(n.replace(/,/g, '').replace(/\.$/, '')); return a + '#' + nums.length; }); return { t: t, nums: nums }; }
  function sugPrompt(brs) {
    return 'أنت مترجم جمل تسجيل لمحلّ كاميرات بسوريا (عامّية). حوّل الجملة لعمليات JSON، وارجع JSON بس: {"ops":[{"op":"","amount":"#1","person":"","direction":"","kind":"","title":"","branch":"","type":"","product":""}]}.\n' +
      'الأرقام مخفيّة برموز (#1 #2): حطّ الرمز نفسه بـamount وما تكتب أيّ رقم. person وproduct وtitle كلمات من الجملة نفسها. خانة ما بتعرفها اتركها فاضية. مو متأكّد أو الجملة مو تسجيل: {"ops":[]}.\n' +
      'op: debt.new دين جديد (direction: owed_to_me إلنا عنده · i_owe علينا إله) · debt.pay دفعة من دين قديم (نفس direction) · expense مصروف (kind: general للمحلّ · drawing شخصي · branch لفرع؛ title شو هو) · branch.withdraw سحبنا من صندوق فرع · branch.pay أعطينا فرع مصاري (type: commission · advance · return) · supplier.pay دفعنا لمورّد أو شحن · commission عمولة موظّف · return زبون رجّع قطعة (person الزبون · product القطعة) · price تغيير سعر منتج (product) · damaged قطعة تالفة (product).\n' +
      'الفروع: ' + (brs || []).map(function (b) { return b.key_name + '=' + b.display_name; }).join(' · ').slice(0, 900);
  }
  /* ردّ الذكاء ما بينوثق فيه: عمليات معروفة بس · كلّ مبلغ من أرقام الجملة · كلّ اسم من كلماتها */
  function accept(j, m, brs) {
    var t = ' ' + norm(m.t) + ' ', out = [];
    var word = function (v, n) { v = norm(typeof v === 'string' ? v : '').replace(/[#<>"{}]/g, '').replace(/\s+/g, ' ').trim().slice(0, n || 40); if (!v) return ''; return v.split(' ').every(function (w) { return t.indexOf(w.replace(/^(?:ال|لل|ل|ب|و)(?=\S{3})/, '')) > -1; }) ? v : ''; };
    (j && Array.isArray(j.ops) ? j.ops : []).slice(0, 5).forEach(function (x) {
      if (!x || !SUG[x.op]) return; var o = { op: x.op, text: m.raw }, am = /^#(\d{1,2})$/.exec(String(x.amount || '').trim()), v = am && Number(m.nums[am[1] - 1]);
      if (v > 0 && v < 1e9 && !/^\+?0?\d{9,}$|^0\d/.test(m.nums[am[1] - 1])) o.amount = v; /* رقم الهاتف مو مبلغ */ var p = word(x.person); if (p) o.person = p;
      if (/^(owed_to_me|i_owe)$/.test(x.direction)) o.direction = x.direction; if (/^(general|drawing|branch)$/.test(x.kind)) o.kind = x.kind; if (/^(commission|advance|return)$/.test(x.type)) o.type = x.type;
      if (x.op === 'expense') { o.title = word(x.title, 60); o.kind = o.kind || 'general'; } var b = (brs || []).filter(function (r) { return r.key_name === x.branch || r.display_name === x.branch; })[0]; if (b) o.branch = b.key_name;
      var pr = word(x.product, 60); if (pr) o.product = pr; if (x.op === 'return') { o.name = p; if (!p && !pr) return; } if (SYP.test(m.t)) o.currency = 'syp';
      if (/^(?:price|damaged)$/.test(x.op) && !pr) return; if (/^(?:debt|branch|expense)/.test(x.op) && o.amount == null && !o.person && !o.branch && !o.title) return;
      out.push(o);
    });
    return out;
  }
  function sugMem(k, v) { var M = {}; try { M = JSON.parse(g.localStorage.getItem(SKEY)) || {}; } catch (_) {} if (!v) return M[k]; delete M[k]; M[k] = v; var K = Object.keys(M); K.slice(0, Math.max(0, K.length - 60)).forEach(function (x) { delete M[x]; }); try { g.localStorage.setItem(SKEY, JSON.stringify(M)); } catch (_) {} }
  /* io.ai(question, system) ⇒ JSON أو null. رجع null ⇒ العقل بيكمّل بطريقه العادي */
  async function suggest(text, io, h) {
    if (!io.admin || !io.ai || !wants(text)) return null;
    H = h; REPORT = io.report || null; BRS = await io.branches() || [];
    var m = mask(text), j = sugMem(m.t), mem = !!j; m.raw = text; if (!j) j = await io.ai(m.t, sugPrompt(BRS)); if (!j) return null;
    var ops = accept(j, m, BRS), left = '<div style="font-size:12px;color:#64748b;margin-top:6px">ما بينحفظ شي لحدّ ما تكبس حفظ بالشاشة.</div></div>';
    if (!ops.length) return '<div data-bops>ما قدرت أعرف شو العملية. اكتبها أوضح، متل: «دفعت لأحمد 50 من دينه» أو «مصروف مازوت 20» أو «سحبت 100 من درعا».</div>';
    for (var i = 0; i < ops.length; i++) { var o = ops[i];
      if (/^(?:price|damaged)$/.test(o.op) && io.find) try { o.choices = await io.find(o.product) || []; } catch (_) { o.choices = []; }
      if (o.op === 'return' && io.invoices) await bills(o, io); if (Number(o.amount) > 0 && io.recent) try { o.warn = await io.recent(o) || ''; } catch (_) {} }
    wire(); arm();
    return '<div data-bops data-bop-ai="' + H(m.t) + '" data-bop-j="' + H(JSON.stringify(j).slice(0, 1500)) + '"><b>' + (mem ? 'هيك فهمتها المرّة الماضية' : 'اقتراح من الذكاء') + '</b> — راجع كلّ خانة قبل ما تفتحها:' + ops.map(function (o) { return card(o, o.warn, false); }).join('') + left;
  }

  g.GMTBrainOps = { suggest: suggest, wants: wants, mask: mask, accept: accept, CATALOG: CATALOG, plan: plan, check: check, isCommand: isCommand, url: url, answer: answer, fill: fill, TRY: TRY };
})(window);
