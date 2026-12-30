/* gmt-brain-center.js — العقل بيعرف المراكز المعتمدة (BRAIN-F54 · CEN-Y07 · المالك seq 3259 · قاعدة 6ت)
   الإدارة: كم باقي · مين متأخّر · شو لازم نبعت · شو واقف · ربحه · ربحنا · بكم مسعّرين كذا · شو الأكتر مبيع · نسكّر التعامل؟ · كيف وشو القواعد
   المركز نفسه: شو باقي عليّ · كم ربحي · شو قرب يخلص · بكم محسوبة عليّ كذا
   قراءة بس، والأرقام من GMTCenter.account وGMTCenterPlus نفسهم (ما في حساب تاني هون). الحفظ بإيد الإنسان. */
(function (global) {
  'use strict';
  if (global.GMTBrainCenter) return;
  function norm(t) {
    return String(t || '').toLowerCase().replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); }).replace(/[\u064B-\u0652ـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/[؟?!.،,:«»"]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(?:(?:يا عقل|عقل|لو سمحت|هلق|طيب|كمان|رجاء|بليز|خبرني|قلي|قوللي|ورجيني|فرجيني)\s+)+/, '');
  }
  var W = '(?:^|\\s)', E = '(?=\\s|$)';
  function re(s) { return new RegExp(W + '(?:و|ف)?(?:' + s + ')' + E); }
  var NOT = /(?:مركز|مراكز)\s+(?:ال)?(?:قياد|صيان|نشر|شحن|تسليم|مدين|رئيسي|مفتي|خدمه العملا)/;
  var STRONG = /(?:مركز|مراكز)\s+(?:ال)?معتمد|(?:^|\s)(?:و|ب|ل|ع|عال|بال|لل|هال)?(?:ال)?مراكز(?=\s|$)|(?:^|\s)(?:عند|علي|عال|ربح|حساب|كشف|بضاعه|من|مع|عن|لل|بال|هال|مبيعات|شو وضع|وضع|تبع|اشتراك)\s*(?:ال)?مركز(?=\s|$)|^(?:ال)?مركز\s/;
  /* مال أو حركة ⇐ مو شغلنا (عمليات العقل ٦ وفاتورة النقل) */
  var CMD = /^(?:سجل|سجلي|ادفع|دفعت|دفعنا|قبضت|قبضنا|استلمت|وصلني|وصلنا|اضف|حط|حول|حولت|انقل|نقلت|ملاحظه|ذكرني)(?=\s|$)|^(?:ابعت|بعتت|بعتنا|جهز)\s+(?!(?:ال)?كشف)/;

  var K = [   /* الخانة التالتة 1 = جواب للإدارة بس */  /* قرارات المالك (2811–2819) — شروط العقد المالية بالسجلّ الخاصّ وما بتنكتب هون */
    [/(?:شرط جزائي|تامين|سند امانه|سندات)/, 'شروط العقد المالية (التأمين والسندات والشرط الجزائي) محفوظة بسجلّك الخاصّ وبالعقد نفسه، وما بكتبها هون.', 1],
    [/(?:فرق|يختلف|بيختلف).*(?:نقط|فرع|مركز)/, 'النقطة العاديّة بتاخد <b>نسبة من الربح</b> فوق سعر الجملة. المركز المعتمد إله <b>سعرنا المكتوب بكلّ فاتورة</b>، وكلّ اللي فوقه ربحه كامل بلا نسبة.', 1],
    [/(?:باقل|اقل|تحت|ارخص|خسار).*(?:سعر|باع|يبيع|بيبيع)|(?:باع|يبيع|بيبيع).*(?:باقل|اقل|تحت|ارخص|بخسار)/, 'مسموح يبيع بالسعر اللي بدّه. إلنا <b>سعرنا كامل</b>، وإذا باع بأقلّ منه الفرق عليه.'],
    [/(?:باع|يبيع|بيبيع|بيع).*(?:دين|بالدين|اجل|تقسيط)|(?:دين|بالدين).*(?:زبون|زباين)/, 'إذا باع لزبونه بالدين فهو ملزم يبعتلنا سعرنا <b>خلال أسبوع</b>، ولو زبونه ما دفع. وبعد الأسبوع بيبيّن المبلغ متأخّر وبيوصلك إشعار الصبح.'],
    [/(?:مرتجع|رجع|ترجيع|يرجع|بترجع|تالف|انكسر|خربان)/, 'المرتجع <b>على حساب المركز</b>، والقطعة السليمة بترجع لدفعتها بنفس سعرها. إلّا أوردرات الشحن تبعنا: أجورها علينا. وبضاعتنا اللي ما باعها بيقدر يرجّعها لأنّها أمانة.'],
    [/كفال/, 'الكفالة <b>كفالتنا حصراً</b> وعلى نظامنا، ولو المطبوعات باسم المركز ولوغوه.'],
    [/(?:صيان|تصليح)/, 'المركز بيستلم أجهزة الصيانة من الزباين وبيبعتها إلنا، وما إله أجرة عليها. الحالة والتقرير والسعر منّا.'],
    [/(?:بضاعته|بضاعتو|بضاعه تاني|من عنده|من غيرنا|بضاعه خاص)/, 'مسموح يبيع بضاعته الخاصّة بشرط ما تكون <b>نفس الصنف</b> اللي عطيناه ياه، لحتى ما تختلط.'],
    [/(?:يشوف|بيشوف|بيعرف|يعرف|بتبين|بيبين).*(?:كلف|جمله|ربحنا)|(?:كلفتنا|سعر الجمله).*(?:مركز|بيشوف|مخفي)/, 'المركز بيشوف <b>سعرنا عليه والاسترشادي بس</b>. الكلفة والجملة والحدّ الأدنى ما بيبيّنوا بأيّ شاشة عنده.', 1],
    [/(?:سقف|حد اعلي|لقديش|كم قطعه مسموح)/, 'ما في سقف لقيمة البضاعة اللي بتنعطى للمركز (هيك قرّرت).', 1],
    [/(?:كيف|شلون|وين).*(?:سعر|اسعر|نسعر)/, 'السعر بينكتب بفاتورة النقل نفسها: اختار المركز كوجهة، وبتطلع خانة «سعرنا عليه» و«الاسترشادي» لكلّ قطعة، وفي أزرار بتعبّي الكلّ بكبسة (متل آخر مرّة · الجملة · الكلفة + نسبة). بلا سعر ما بتنبعت.', 1],
    [/(?:كيف|شلون|وين).*(?:اعمل|نعمل|اضيف|افتح|نفتح|سوي|ساوي)/, 'من شاشة المراكز المعتمدة: اختار النقطة واكبس «خلّيها مركز معتمد». إذا المحلّ جديد، ضيفه أوّل كنقطة بيع. بعدها ابعتله بضاعة بفاتورة نقل ومعها سعرنا عليه.', 1],
    [/^(?:شو|ايش|ما)\s+(?:هو|يعني|معني|قصه|نظام)?\s*(?:ال)?(?:مركز|مراكز)\s+(?:ال)?معتمد\S*$|(?:شو يعني|شو معني|اشرح|شرح|شو نظام|شو قصه|كيف بيشتغل|كيف بيمشي|شو قواعد|قواعد|شروط)/, 'المركز المعتمد نقطة بيع بضاعتها <b>أمانة</b>: بنكتب سعرنا على كلّ قطعة بفاتورتها، وهو بيبيع بالسعر اللي بدّه. لمّا يبيع إلنا سعرنا، والباقي ربحه.']
  ];
  /* الترتيب مهمّ: الأخصّ أوّلاً */
  var Q = [
    ['close', /(?:نسكر|سكر|اسكر|تسكير|نفسخ|افسخ|فسخ|ننهي|انهي|انهاء|نوقف|وقف|اوقف)/],
    ['late', /(?:متاخر|تاخر|متاخرين|ما دفع|ما بعت|ما حول|مرق عليه|فات عليه|صرله)/],
    ['need', /(?:ناقص|ناقصه|ناقصو|نقصان|قرب يخلص|قربت تخلص|يخلص|خلصان|خلص من|بدو بضاعه|بده بضاعه|محتاج|بيحتاج|بيلزم|لازمه|لازمو|(?:لازم|بدنا|شو|ايش|فينا)\s+(?:\S+\s+)?(?:نبعت|ابعت|نبعته|نبعتلو|نبعتله|ابعتلو|ابعتله|نودي|اودي|نرسل|ارسل|نزود|يوصل))/],
    ['slow', /(?:واقف|واقفه|راكد|راكده|نايم|نايمه|كاسد|كاسده|معفن|ما عم ينباع|ما عم تنباع|ما بتنباع|ما بينباع|ما انباع|ما انباعت|ما عم يمشي|ما عم تمشي)/],
    ['ours', /(?:ربحنا|مربحنا|ارباحنا|كسبنا|استفدنا|طلعلنا|طلع لنا|منربح|عم نربح|نربح)/],
    ['top', /(?:اكتر|اكثر|احسن|افضل)\s+(?:\S+\s+){0,2}(?:ينباع|بينباع|مبيع|مبيعا|انباع|بيبيع|باع|منتج|قطعه|شي)/],
    ['price', /(?:بكم|بقديش|بكام|قديش سعر|كم سعر|شو سعر|اديش سعر|مسعر|مسعرين|مسعرينه|سعرنا|سعرناه|محسوب|محسوبه|محسوبين|استرشادي|^سعر)/],
    ['his', /(?:ربح|ربحه|ربحو|ارباح|مربح|كسب|ربحان|بيربح|ربحي)/],
    ['sales', /(?:مبيعات|مبيعاته|مبيع|باع|بايع|باعوا|بيع|فواتير)/],
    ['goods', /(?:بضاعه|بضاعتنا|بضاعته|قطع|قطعه|موجود|مخزون|جرد|عنده|عندو|عندهن|عندهم|شو في|شو ضل|شو عند)/],
    ['bal', /(?:باقي|عليه|عليهن|عليهم|حساب|كشف|دين|مستحق|رصيد|صافي|بدنا منه|لنا عند|النا عند|قديش عند|كم عند|يدفع|ياخد|ناخد|(?:قديش|كم|شو)\s+علي(?:نا)?$)/]
  ];
  function kindOf(t) { for (var i = 0; i < Q.length; i++) if (new RegExp(W + '(?:و|ال|ب|لل|ل|بال)?' + Q[i][1].source.replace(/^\(\?:/, '(?:')).test(t)) return Q[i][0]; return 'all'; }
  function rule(t, ctr) { for (var i = 0; i < K.length; i++) if (K[i][0].test(t)) return ctr && K[i][2] ? '🔒 هاد السؤال للإدارة.' : K[i][1]; return ''; }
  /* سؤال عن القاعدة، مو عن رقم */
  function asksRule(t) { return /(?:^|\s)(?:اذا|لو|كيف|شلون|ليش|هل|مين بيتحمل|علي مين|عمين|مسموح|بيقدر|بيحق|بصير|بيصير|فيه|شو يعني|شو معني|شو هو|شو هي|شو نظام|شو قصه|شو قواعد|قواعد|شروط|اشرح|شرح|فرق|الفرق|سقف|السقف|التامين|تامين|شرط جزائي|سندات|كفاله|الكفاله|مخفي|بيشوف|يشوف)(?=\s|$)/.test(t) || /^(?:شو|ايش|ما)\s+(?:ال)?(?:مركز|مراكز)\s+(?:ال)?معتمد\S*$/.test(t); }

  var L0 = null, L0at = 0, AC = {};
  async function centers(C) {
    if (L0 && Date.now() - L0at < 60000) return L0;
    var R = await Promise.all([C.list(), C.branches()]), N = {}; (R[1] || []).forEach(function (b) { N[b.key_name] = b.display_name; });
    L0 = { list: (R[0] || []).map(function (c) { return { key: c.branch_key, name: N[c.branch_key] || c.branch_key, active: c.active !== false }; }), all: (R[1] || []).map(function (b) { return { key: b.key_name, name: b.display_name }; }) }; L0at = Date.now(); return L0;
  }
  function named(t, L) { return (L || []).filter(function (c) { var n = norm(c.name).replace(/^ال/, ''); return n.length > 1 && new RegExp(W + '(?:و|ب|ل|ع|عال|بال|لل)?(?:ال)?' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + E).test(t); }); }
  async function acc(C, k) { var a = AC[k]; if (a && Date.now() - a.at < 45000) return a.v; var v = await C.account(k); AC[k] = { at: Date.now(), v: v }; return v; }

  /* اسم المنتج من السؤال عن السعر */
  var STOP = /^(?:بكم|بقديش|بكام|قديش|كم|شو|اديش|ايش|سعر|السعر|سعرنا|سعرناه|مسعر|مسعره|مسعرين|مسعرينه|محسوب|محسوبه|محسوبين|الاسترشادي|استرشادي|علي|علينا|عليه|عال|ع|عند|ل|لل|من|في|ب|المركز|مركز|المراكز|مراكز|معتمد|المعتمد|المعتمده|معتمده|هو|هي|يا|عقل|هلق|تبع|للمركز|للمراكز|عالمركز|بالمركز|نحن|انا|اله|الها|لعنده|نقطه|الاداره|للاداره|اداره|بتاخدوا|بتاخدو|بناخد|مناخد|حاسبينه|حاسبين|حسابه)$/;
  function term(t, names) { var s = ' ' + t + ' '; (names || []).forEach(function (n) { s = s.replace(new RegExp('\\s(?:و|ب|ل|ع|عال|بال|لل)?(?:ال)?' + norm(n).replace(/^ال/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=\\s)'), ' '); }); return s.trim().split(/\s+/).filter(function (w) { return w && !STOP.test(w); }); }
  function match(words, lots, nameOf) {
    if (!words.length) return []; var W0 = words.map(function (w) { return w.replace(/^(?:ال|لل)/, ''); });
    var R = lots.map(function (l) { var n = norm(nameOf(l)).replace(/[-_]/g, ''); return { l: l, s: W0.filter(function (w) { return n.indexOf(w.replace(/[-_]/g, '')) > -1; }).length }; }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s; });
    return R.filter(function (x) { return x.s === R[0].s && x.s * 2 >= W0.length; }).map(function (x) { return x.l; });
  }

  function btn(k, label, b) { return '<br><button type="button" data-bcen="' + k + '"' + (b ? ' data-b="' + b + '"' : '') + ' style="margin-top:8px;min-height:44px;border:0;border-radius:11px;padding:8px 14px;font:inherit;font-size:14px;font-weight:800;background:#1f348f;color:#fff;cursor:pointer">' + label + '</button>'; }
  function list(a) { return a.map(function (x) { return '<br>• ' + x; }).join(''); }
  function bal(st, usd, who) { return Math.abs(st.balance) < 0.005 ? 'الحساب مسكّر' : st.balance > 0 ? 'باقي ' + (who === 'me' ? 'عليك' : 'عنده') + ' <b dir="ltr">' + usd(st.balance) + '</b>' + (st.late > 0 ? '، منهم <b dir="ltr">' + usd(st.late) + '</b> متأخّرين أكتر من أسبوع' : '') : 'باقي ' + (who === 'me' ? 'إلك عند الإدارة' : 'له عنّا') + ' <b dir="ltr">' + usd(-st.balance) + '</b>'; }
  function days(x) { return x.left <= 0 ? 'خلص' : 'ضلّ ' + x.left + ' بيكفّوا ' + (x.cover < 1 ? 'أقلّ من يوم' : 'حوالي ' + x.cover + ' يوم'); }

  /* جواب مركز واحد */
  async function one(kind, t, c, C, P, adm, h, names) {
    var usd = P.usd, A = await acc(C, c.key), n = '<b>' + h(c.name) + '</b>', open = adm ? btn('admin', 'افتح حساب ' + h(c.name), c.key) : btn('mine', 'افتح «حسابي مع الإدارة»'), me = adm ? '' : 'me';
    if (kind === 'price') {
      var w = term(t, names), L = (A.lots || []).filter(function (l) { return !(Number(l.left_qty) === 0 && Number(l.got) > 0); }), M = match(w, L.length ? L : A.lots || [], function (l) { return l.product_name; });
      if (!w.length) return 'اكتبلي اسم القطعة كمان، مثلاً: «بكم مسعّرين R50 على ' + h(c.name) + '».' + open;
      if (!M.length) return 'ما لقيت «' + h(w.join(' ')) + '» ببضاعة ' + (adm ? n : 'الإدارة عندك') + '.' + open;
      return (adm ? 'سعرنا على ' + n + ':' : 'سعر الإدارة عليك:') + list(M.slice(0, 6).map(function (l) { return h(l.product_name) + ': <b dir="ltr">' + usd(l.price) + '</b>' + (l.guide ? ' · الاسترشادي <span dir="ltr">' + usd(l.guide) + '</span>' : '') + ' · ضلّ ' + l.left_qty; })) + open;
    }
    if (kind === 'bal' || kind === 'late' || kind === 'all') {
      if (kind === 'late' && !(A.st.late > 0)) return n + ' ما عليه شي متأخّر أكتر من أسبوع. ' + bal(A.st, usd, me) + '.' + open;
      var x = [bal(A.st, usd, me)]; if (A.st.waiting > 0) x.push('في <span dir="ltr">' + usd(A.st.waiting) + '</span> انبعتت وناطرة تأكيد'); if (kind === 'all') { x.push('مبيعاته <span dir="ltr">' + usd(A.net) + '</span> · ربحه <span dir="ltr">' + usd(A.profit) + '</span>'); x.push((adm ? 'بضاعتنا عنده' : 'بضاعة الإدارة عندك') + ' <span dir="ltr">' + usd(A.goods) + '</span>'); }
      return (adm ? n : 'حسابك مع الإدارة') + ':' + list(x) + open;
    }
    if (kind === 'goods') { var G = (A.lots || []).filter(function (l) { return l.left_qty > 0; }), q = G.reduce(function (s, l) { return s + Number(l.left_qty); }, 0); return (adm ? n + ' عنده ' : 'عندك ') + q + ' قطعة بقيمة <b dir="ltr">' + usd(A.goods) + '</b> بسعر' + (adm ? 'نا' : ' الإدارة') + (G.length ? ':' + list(G.slice(0, 8).map(function (l) { return h(l.product_name) + ' × ' + l.left_qty; })) + (G.length > 8 ? '<br>و' + (G.length - 8) + ' غيرهن بالشاشة' : '') : '.') + open; }
    var I = await P.load(c.key, A, adm);
    if (kind === 'need') return (I.need.length ? (adm ? 'لازم نبعت لـ' + n : 'قرب يخلص عندك') + ' (حسب بيع آخر ٣٠ يوم):' + list(I.need.slice(0, 8).map(function (x) { return h(x.name) + ' × ' + x.want + ' — ' + days(x) + (x.wh === 0 ? ' · ما في بالمستودع' : ''); })) : (adm ? n + ' ما بيلزمه شي هلّق' : 'ما في شي قرب يخلص عندك') + ' حسب بيع آخر ٣٠ يوم.') + (adm && P.sendable(I).length ? '<br><a href="' + h(P.turl(c.key, P.sendable(I))) + '" style="display:inline-block;margin-top:8px;min-height:44px;box-sizing:border-box;border-radius:11px;padding:11px 14px;font-size:14px;font-weight:800;background:#1f348f;color:#fff;text-decoration:none">جهّز فاتورة نقل فيهن</a>' : open);
    if (kind === 'slow') return (I.slow.length ? 'بضاعة واقفة ' + (adm ? 'عند ' + n : 'عندك') + ' بقيمة <b dir="ltr">' + usd(I.slowValue) + '</b>:' + list(I.slow.slice(0, 8).map(function (x) { return h(x.name) + ' × ' + x.left + ' — من ' + x.idle + ' يوم'; })) : 'ما في بضاعة واقفة ' + (adm ? 'عند ' + n : 'عندك') + ' (أكتر من ٤٥ يوم بلا بيع).') + open;
    if (kind === 'top') return (I.top.length ? 'الأكتر مبيع ' + (adm ? 'عند ' + n : 'عندك') + ':' + list(I.top.map(function (x) { return h(x.name) + ' — انباع ' + x.sold; })) : 'لسّا ما في مبيعات.') + open;
    if (kind === 'close') {
      if (!adm) return null; var Z = P.closing(A, I, await P.repairs(c.key)); return (Z.ready ? n + ' كلّ شي عنده مسكّر، وفيك توقّفه من شاشته.' : 'قبل ما نسكّر مع ' + n + ' لسّا ناقص:' + list(Z.list.filter(function (x) { return !x.ok; }).map(function (x) { return h(x.t); }))) + open; }
    if (kind === 'ours') return adm ? 'ربحنا نحن من ' + n + ': <b dir="ltr">' + usd(I.ours.profit) + '</b>' + (I.ours.noCost ? ' (ما فيه كلفة ' + Math.abs(I.ours.noCost) + ' قطعة ما إلها كلفة مكتوبة)' : '') + open : null;
    /* his · sales */
    var m = I.months[0]; return (adm ? n : 'إنت') + ':' + list([(kind === 'his' ? (adm ? 'ربحه' : 'ربحك') + ' كلّه <b dir="ltr">' + usd(A.profit) + '</b>' : 'المبيع كلّه <b dir="ltr">' + usd(A.net) + '</b>') ].concat(I.months.slice(0, 3).map(function (m) { return 'شهر ' + Number(m.m.slice(5)) + ': ' + m.n + ' فاتورة · المبيع <span dir="ltr">' + usd(m.net) + '</span> · الربح <span dir="ltr">' + usd(m.profit) + '</span>'; }))) + open;
  }
  /* كلّ المراكز سوا */
  async function every(kind, t, L, C, P, h, names) {
    var usd = P.usd, R = await Promise.all(L.map(function (c) { return acc(C, c.key).then(function (a) { return { c: c, a: a }; }, function () { return { c: c }; }); })), good = R.filter(function (x) { return x.a; }), miss = R.length - good.length, out = '';
    function sum(f) { return good.reduce(function (s, x) { return s + Math.round(f(x.a) * 100); }, 0) / 100; }
    function rows(f, by) { return list(good.slice().sort(function (x, y) { return by(y.a) - by(x.a); }).map(function (x) { return '<b>' + h(x.c.name) + '</b>: ' + f(x.a); })); }
    if (kind === 'late') { var T = good.filter(function (x) { return x.a.st.late > 0; }); out = T.length ? 'متأخّرين أكتر من أسبوع:' + list(T.sort(function (x, y) { return y.a.st.late - x.a.st.late; }).map(function (x) { return '<b>' + h(x.c.name) + '</b>: <b dir="ltr">' + usd(x.a.st.late) + '</b>'; })) : 'ما في ولا مركز متأخّر أكتر من أسبوع.'; }
    else if (kind === 'goods') out = 'بضاعتنا عند المراكز <b dir="ltr">' + usd(sum(function (a) { return a.goods; })) + '</b>:' + rows(function (a) { return '<span dir="ltr">' + usd(a.goods) + '</span>'; }, function (a) { return a.goods; });
    else if (kind === 'his' || kind === 'sales') out = 'المراكز:' + rows(function (a) { return 'المبيع <span dir="ltr">' + usd(a.net) + '</span> · ربحه <span dir="ltr">' + usd(a.profit) + '</span>'; }, function (a) { return kind === 'his' ? a.profit : a.net; });
    else if (kind === 'price') { var w = term(t, names); if (!w.length) return 'اكتبلي اسم القطعة، مثلاً: «بكم مسعّرين R50 عالمراكز».'; var hit = []; good.forEach(function (x) { match(w, x.a.lots || [], function (l) { return l.product_name; }).slice(0, 2).forEach(function (l) { hit.push('<b>' + h(x.c.name) + '</b> — ' + h(l.product_name) + ': <b dir="ltr">' + usd(l.price) + '</b>'); }); }); out = hit.length ? 'سعرنا عالمراكز:' + list(hit.slice(0, 12)) : 'ما لقيت «' + h(w.join(' ')) + '» عند أيّ مركز.'; }
    else if (kind === 'need' || kind === 'slow' || kind === 'ours' || kind === 'top' || kind === 'close') {
      if (kind === 'close') return 'أيّ مركز بدّك تسكّر معه؟ اكتب اسمه: ' + L.map(function (c) { return h(c.name); }).join(' · ');
      var X = await Promise.all(good.map(function (x) { return P.load(x.c.key, x.a, true).then(function (I) { return { c: x.c, I: I }; }, function () { return null; }); })); miss += X.filter(function (x) { return !x; }).length; X = X.filter(Boolean);
      out = (kind === 'need' ? 'شو لازم نبعت (حسب بيع آخر ٣٠ يوم):' : kind === 'slow' ? 'البضاعة الواقفة:' : kind === 'ours' ? 'ربحنا نحن من المراكز:' : 'الأكتر مبيع:') + list(X.map(function (x) { var I = x.I, s = function (a, f) { return a.length ? a.slice(0, 3).map(f).join('، ') + (a.length > 3 ? ' و' + (a.length - 3) + ' غيرهن' : '') : 'ما في شي'; }; return '<b>' + h(x.c.name) + '</b>: ' + (kind === 'need' ? s(I.need, function (i) { return h(i.name) + ' × ' + i.want; }) : kind === 'slow' ? s(I.slow, function (i) { return h(i.name) + ' × ' + i.left; }) : kind === 'ours' ? '<b dir="ltr">' + usd(I.ours.profit) + '</b>' : s(I.top, function (i) { return h(i.name) + ' (' + i.sold + ')'; })); }));
    } else out = 'باقي عند المراكز <b dir="ltr">' + usd(sum(function (a) { return Math.max(0, a.st.balance); })) + '</b>:' + rows(function (a) { return bal(a.st, usd); }, function (a) { return a.st.balance; });
    return out + (miss ? '<br>⚠️ ما انجاب حساب ' + miss + '، فالجواب ناقص.' : '');
  }

  /* هل الجملة إلنا؟ بلا أيّ طلب شبكة إلّا إذا في كلمة «مركز» */
  function maybe(text, on) {
    var t = norm(text); if (!t || t.length > 200) return false; if (/(?:مركز|مراكز)/.test(t)) return !NOT.test(t);
    if (/حساب(?:ي|نا) (?:مع|عند) (?:ال)?اداره|(?:باقي|ضل) (?:علي|علينا) (?:لل|ل)(?:ال)?اداره/.test(t)) return true;
    return !!on && (/(?:^|\s)(?:ربحي|ارباحي|استرشادي|الاسترشادي)(?=\s|$)/.test(t) || /(?:محسوب|محسوبه|محسوبين)\s+علي/.test(t) || /(?:باقي|ضل|كم|قديش|شو)\s+علي(?:نا)?(?=\s|$)/.test(t) || /(?:قرب|قربت|عم)\s+(?:ي|ت)خلص\s*(?:عندي|عنا|من عندي)?$/.test(t) || /سعر(?:كم| الاداره)\s+علي/.test(t));
  }
  async function answer(text, o) {
    var t = norm(text), h = o.esc, adm = !!o.adm, G = global.GMTCenter; if (!maybe(text, G && G.on && G.on()) || CMD.test(t)) return null;
    var C = G || await o.center(); if (!C) return 'ما قدرت أحمّل «المركز المعتمد» — جرّب كمان شوي.';
    var mine = !/(?:مركز|مراكز)/.test(t);
    if (!adm) {
      if (!(C.on && C.on())) return mine ? 'هالنقطة مو «مركز معتمد»، أو الكشف بيتفتح من نقطة البيع نفسها.' : STRONG.test(' ' + t) ? '🔒 حسابات المراكز للإدارة بس.' : null;
      if (asksRule(t)) { var r0 = rule(t, 1); if (r0) return r0; }
      var P0 = await C.plus(), k0 = kindOf(t); if (k0 === 'ours' || k0 === 'close') return '🔒 هاد السؤال للإدارة.';
      try { return await one(k0, t, { key: '', name: 'حسابك' }, C, P0, false, h, []); } catch (e) { return 'ما قدرت أجيب حسابك هلّق — جرّب بعد شوي.' + btn('mine', 'افتح «حسابي مع الإدارة»'); }
    }
    if (mine) return 'هالسؤال للمركز نفسه. إذا بدّك حساب مركز معيّن اكتب اسمه: «كم باقي على مركز كذا».' + btn('admin', 'افتح المراكز المعتمدة');
    var N; try { N = await centers(C); } catch (_) { return STRONG.test(' ' + t) ? (asksRule(t) && rule(t) || 'ما قدرت أقرا المراكز هلّق — جرّب بعد شوي.') + btn('admin', 'افتح المراكز المعتمدة') : null; }
    var hit = named(t, N.list), names = N.all.map(function (b) { return b.name; }), other = named(t, N.all);
    if (!STRONG.test(' ' + t) && !hit.length) return null;
    /* «خلّي الفاخوري مركز معتمد» ⇐ الشاشة وهي محدّدة، والكبسة بإيد الإنسان */
    var wh = other.filter(function (b) { return ['haleb', 'germany', 'china'].indexOf(b.key) > -1; })[0];
    if (/^(?:خلي|خليلي|اعمل|اعملي|ساوي|سوي|حول|ضيف|بدي اعمل|بدي خلي)(?=\s)/.test(t) && /معتمد/.test(t)) return wh && !hit.length ? '«' + h(wh.name) + '» مستودع إلنا، وما بيصير مركز معتمد. المركز بيكون نقطة بيع.' : other[0] && !hit.length ? 'بفتحلك الشاشة و«' + h(other[0].name) + '» محدّدة، وإنت بتكبس «خلّيها مركز معتمد». البضاعة اللي عندها من قبل ما بتنباع إلّا إذا وصلتها بفاتورة نقل جديدة ومسعّرة.' + btn('admin', 'افتح الشاشة', other[0].key) : hit[0] ? '«' + h(hit[0].name) + '» مركز معتمد من قبل.' + btn('admin', 'افتح حسابه', hit[0].key) : 'أيّ نقطة؟ إذا المحلّ جديد ضيفه أوّل كنقطة بيع.' + btn('admin', 'افتح المراكز المعتمدة');
    if (!hit.length && asksRule(t)) { var r = rule(t); if (r) return r + btn('admin', 'افتح المراكز المعتمدة'); }
    if (!N.list.length) return 'ما في مراكز معتمدة لسّا — بتنضاف من نفس الشاشة.' + btn('admin', 'افتح المراكز المعتمدة');
    if (/(?:^|\s)كم مركز|(?:مين|شو|اسما|اسماء|عدد)\s+(?:\S+\s+)?(?:ال)?مراكز(?:\s+(?:ال)?معتمد\S*)?(?:\s+(?:عنا|عندي|عندنا))?$/.test(t) && kindOf(t.replace(/عن(?:ا|دي|دنا)/g, '')) === 'all') return 'عندك ' + N.list.length + ' مركز معتمد:' + list(N.list.map(function (c) { return '<b>' + h(c.name) + '</b>' + (c.active ? '' : ' (موقّف)'); })) + btn('admin', 'افتح المراكز المعتمدة');
    var P = await C.plus(), k = kindOf(t), L = hit.length ? hit : N.list;
    try {
      if (L.length === 1) return await one(k, t, L[0], C, P, true, h, names);
      return await every(k, t, L, C, P, h, names) + btn('admin', 'افتح المراكز المعتمدة');
    } catch (e) { return 'ما قدرت أجيب حساب المراكز هلّق — جرّب بعد شوي.' + btn('admin', 'افتح المراكز المعتمدة'); }
  }
  global.GMTBrainCenter = { answer: answer, maybe: maybe, kindOf: function (x) { return kindOf(norm(x)); }, rule: function (x) { x = norm(x); return asksRule(x) ? rule(x) : ''; }, term: function (x, n) { return term(norm(x), n); }, _reset: function () { L0 = null; AC = {}; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.GMTBrainCenter;
})(typeof window !== 'undefined' ? window : globalThis);
