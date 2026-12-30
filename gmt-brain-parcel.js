/* gmt-brain-parcel.js — (6ت · سجلّ 3229 · 3231 · طلب G) جمل المالك عن الطرود:
   «وصلني طرد كذا اليوم» · «وصل مع الطرد 5 ستاند فلاش» · «انحطّت كرتونة فاضية لفلاش» ·
   «شو ناقص الأفاتا 360 بالعلبة؟» · «ليش ما وصلني إشعار عن شحنة DHL؟» · «وصلني طرد مو مسجّل» (PUR-F103).
   قراءة بس: الاستلام من شحنات أوروبا، والمخزون والدفتر بكبسة الإنسان. */
(function (global) {
  'use strict';
  function norm(t) {
    return String(t || '').replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u064B-\u0652ـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/[؟?!.،,:]/g, ' ').replace(/\s+/g, ' ').trim()
      .replace(/^(?:(?:يا عقل|عقل|لو سمحت|هلق|طيب|كمان|رجاء)\s+)+/, '');
  }
  var PARCEL = /(?:^|\s)(?:و|ب|ل)?(?:ال|لل|هال)?(?:طرد|طرود|طردين|شحنه|شحنات|بكج|باكج)(?=\s|$)/;
  var DHL = /dhl|دي\s?اتش\s?ال|دي\s?ايتش\s?ال|ديهشال/i;
  var QWORD = /^(?:هل|متي|ايمتي|امتي|وين|فين|كم|قديش|اديش|شو|ليش|ليه|كيف|مين)(?=\s|$)/;
  var ARRIVE = /(?:^|\s)(?:و|ف)?(?:وصلني|وصلتني|وصلنا|وصلتنا|وصل|وصلت|اجاني|اجتني|اجانا|اجتنا|اجا|اجت|استلمت|استلمنا)(?=\s|$)/;
  var MONEY = /\$|دولار|مصاري|فلوس|دفعه|ليره|يورو|اجار|تكلفه|مبلغ/;

  /* (PUR-F103) طرد/باكيت مو مسجّل ⇐ «امسح واستلم» ← «سجّله كقطعة جديدة» */
  var NOTREG = /(?:^|\s)(?:و)?(?:(?:مو|مش|غير|مانو|ماهو|ما هو)\s+(?:ال)?(?:مسجله?|مضافه?|موجوده?)|ما\s?(?:انسجل|تسجل|مسجله?)|ما\s?(?:طلع|بيطلع|طلعت)\s+(?:الو|له|الها|لها)|ما\s?(?:الو|له|الها|في|فيه)\s+(?:اي\s+)?قطعه)(?=\s|$)/;
  function unreg(t) {
    if (!NOTREG.test(t) || MONEY.test(t) || /زبون|زبونه|فاتوره|طلبيه/.test(t)) return false;
    return PARCEL.test(t) || /(?:^|\s)(?:و)?(?:ال|هال|لل|بهال|ب)?باكيت/.test(t) || /تتبع/.test(t) || (/رقم/.test(t) && /قطعه/.test(t));
  }

  function intent(text) {
    var t = norm(text), m;
    if (!t || t.length > 220 || /^(?:(?:سجل|اكتب|دون)(?:لي)?\s+)?(?:ملاحظه|ذكرني)/.test(t)) return null;   /* دفتر الملاحظات إلو طريقه */
    /* ليش ما وصلني إشعار عن شحنة DHL */
    if (/(?:اشعار|اشعارات|تنبيه|تنبيهات|نوتيفيكيشن)/.test(t) && (PARCEL.test(t) || DHL.test(t) || /(?:^|\s)(?:ال)?شحن(?=\s|$)/.test(t)) &&
        /(?:^|\s)(?:ليش|ليه|ما|مو|ماعم|مابيوصلني|ماوصلني|ماجاني)(?=\s|$)/.test(t)) return { kind: 'why', dhl: DHL.test(t) };
    if (unreg(t)) { var n = /(?:^|\D)(\d{10,22})(?!\d)/.exec(t); return { kind: 'unreg', track: n ? n[1] : '' }; }
    /* شو ناقص X بالعلبة · شو في بعلبة X · محتويات علبة X */
    if (/(?:^|\s)(?:ب|ل)?(?:ال)?(?:علبه|علبتها|علبتو|علبته|كرتونه|كرتونتها|كرتونتو)(?=\s|$)/.test(t) &&
        /(?:^|\s)(?:شو|ايش|محتويات|محتوي|ملحقات|اغراض)(?=\s|$)/.test(t) && !/(?:^|\s)(?:حط|حطيت|حطينا|انحط|انحطت|بدلنا|بدلت)(?=\s|$)/.test(t)) {
      var name = (' ' + t + ' ').replace(/(?:\s(?:شو|ايش|محتويات|محتوي|ملحقات|اغراض|ناقص|ناقصه|ناقصها|في|فيه|فيها|جوا|جوات|لازم|يكون|بتجي|بيجي|تجي|يجي|مع|تبع|من|ال|هي|هو|اللي|عن|(?:ب|ل)?(?:ال)?(?:علبه|علبتها|علبتو|علبته|كرتونه|كرتونتها|كرتونتو)))+(?=\s)/g, ' ').replace(/\s+/g, ' ').trim();
      return name.length > 1 ? { kind: 'box', name: name } : null;
    }
    if (QWORD.test(t)) return null;
    /* انحطّت كرتونة فاضية لفلاش */
    if (/(?:^|\s)(?:و)?(?:حط|حطيت|حطينا|حطوا|انحط|انحطت|ضفت|ضفنا|بدلت|بدلنا)(?=\s|$)/.test(t) && /(?:^|\s)(?:ال)?(?:كرتونه|علبه)(?=\s|$)/.test(t) &&
        /(?:^|\s)(?:ال)?(?:فاضيه|فارغه|جديده)(?=\s|$)|من\s+عنا|من\s+عندنا|من\s+عندي/.test(t)) return { kind: 'carton' };
    if (MONEY.test(t) || !PARCEL.test(t) || !ARRIVE.test(t)) return null;
    /* وصل مع الطرد 5 ستاند فلاش */
    m = /(?:مع|بقلب|جوا|جوات|ضمن|ب)\s*(?:ال)?(?:طرد|شحنه)(?:\s+(?:دي اتش ال|dhl|هيرمس|هرمس|dpd))?\s+(.+)$/i.exec(t) ||
        /(?:طرد|شحنه)(?:\s+(?:وصل|وصلت|اجا|اجت))?\s+(?:و)?(?:فيه|فيها|في قلبه|جواتو)\s+(.+)$/.exec(t);
    var items = m ? m[1].replace(/\s*(?:اليوم|هلق|مبارح|امبارح)\s*/g, ' ').trim() : '';
    if (items && !/^\d{8,}$/.test(items)) return { kind: 'with', items: items };
    var tr = /(?:^|\D)(\d{10,22})(?!\d)/.exec(t);
    return { kind: 'arrive', track: tr ? tr[1] : '' };
  }

  var ST = { bought: 'اشتريناها', shipped: 'انبعتت', transit: 'بالطريق', pickup: 'بنقطة الاستلام', delivered: 'واصلة', arrived: 'مستلَمة', problem: 'فيها مشكلة', cancelled: 'ملغاة' };
  var BTN = 'display:inline-block;margin-top:6px;min-height:44px;box-sizing:border-box;border-radius:11px;padding:10px 14px;font:inherit;font-size:14px;font-weight:800;text-decoration:none;border:0;';
  function link(label, track) { return '<br><a href="purchase.html?eu=1' + (track ? '&scan=' + encodeURIComponent(track) : '') + '" style="' + BTN + 'background:#1f348f;color:#fff">' + label + '</a>'; }
  function noteBtn(esc, text) {
    return '<br><button type="button" data-bnote-run="' + esc('ملاحظة: ' + String(text).trim()).replace(/"/g, '&quot;') + '" style="' + BTN + 'background:#eef2ff;color:#1f348f">📝 سجّلها بدفتر الملاحظات</button>';
  }
  var COLS = 'gmt_eu_parcels?select=title,status,tracking,carrier,bought_at,created_at,auto_code,auto_event';
  function quietDays(s) {   /* نفس قاعدة dhlQuiet بشاشة شحنات أوروبا (PUR-F102) */
    var code = s.auto_code || (s.auto_event || {}).code || '';
    if (s.carrier !== 'dhl' || !String(s.tracking || '').trim() || ['bought', 'shipped', 'transit'].indexOf(s.status) < 0 || (code && code !== 'NotFound' && code !== 'Registered')) return 0;
    var at = Date.parse(s.bought_at || s.created_at || ''), d = isFinite(at) ? Math.floor((Date.now() - at) / 864e5) : 0;
    return d >= 3 ? d : 0;
  }

  /* ctx: { admin, q(path) ⇒ مصفوفة|null, esc, search(name) ⇒ Promise<[{id,name}]> } */
  async function answer(want, text, ctx) {
    var esc = ctx.esc;
    if (want.kind === 'carton') {
      return '📦 هاي ملاحظة عن كرتونة، والمخزون ما بيتغيّر لحاله. إذا بدّك تضلّ محفوظة:' + noteBtn(esc, text);
    }
    if (want.kind === 'box') {
      var found = await ctx.search(want.name); if (!found || !found.length) return null;
      var ids = found.slice(0, 12).map(function (p) { return p.id; });
      var rows = await ctx.q('products?select=id,name,specs&id=in.(' + ids.join(',') + ')');
      if (!Array.isArray(rows)) return 'ما قدرت أقرا مواصفات المنتج هلّق.';
      var seen = {}, out = [];
      ids.forEach(function (id) {
        var r = rows.filter(function (x) { return x.id === id; })[0]; if (!r) return;
        var sp = r.specs; if (typeof sp === 'string') { try { sp = JSON.parse(sp); } catch (_) { sp = null; } }
        var box = sp && (sp['ما في العلبة'] || sp['محتويات العلبة']); if (!box || seen[box] || out.length >= 3) return;
        seen[box] = 1; out.push('<div style="margin-top:7px"><b>' + esc(r.name) + '</b><br>' + String(box).split(/\s*·\s*/).map(function (x) { return '• ' + esc(x); }).join('<br>') + '</div>');
      });
      if (!out.length) return 'محتويات العلبة مو مسجّلة على «' + esc(found[0].name) + '» — بتنكتب بمواصفاته بالجرد.';
      return '📦 اللي لازم يكون بالعلبة حسب المواصفات المسجّلة (قارن مع اللي وصلك):' + out.join('');
    }
    if (!ctx.admin) return 'شحنات أوروبا واستلامها من صلاحيّات الإدارة.';
    if (want.kind === 'why') {
      var L = await ctx.q(COLS + '&carrier=eq.dhl&status=in.(bought,shipped,transit)&order=bought_at.asc&limit=200');
      /* (PUR-F105 · سجلّ 3256) DHL ألمانيا صارت تتتابع من السيرفر متل هيرمس — بلا مفتاح وبلا إضافة */
      var head = '🚚 <b>النظام بيتابع شحنات DHL ألمانيا لحاله</b> متل هيرمس، وبيوصل إشعار لمّا تتحرّك. اللي بتضلّ 3 أيام أو أكتر بلا خبر من DHL بتطلع بشحنات أوروبا تحت «لازم تتصرّف».';
      if (!Array.isArray(L)) return head + link('افتح شحنات أوروبا');
      var S = L.filter(quietDays);
      return head + (S.length ? '<br><br>بلا خبر هلّق (' + S.length + '):<br>' + S.slice(0, 6).map(function (s) { return '• ' + esc(s.title || 'بلا اسم') + ' — ' + quietDays(s) + ' أيام · <span dir="ltr">…' + esc(String(s.tracking).slice(-6)) + '</span>'; }).join('<br>') + (S.length > 6 ? '<br>… و' + (S.length - 6) + ' كمان' : '') : '<br><br>ما في شحنة DHL بلا خبر هلّق.') + link('افتح شحنات أوروبا');
    }
    var keep = 'الاستلام بتثبّته إنت من شحنات أوروبا — العقل ما بيغيّر شي لحاله.';
    if (want.kind === 'unreg') {
      if (want.track) {
        var K = await ctx.q(COLS + '&tracking=ilike.*' + encodeURIComponent(want.track) + '*&limit=5');
        if (Array.isArray(K) && K.length) return '📦 هالرقم مسجّل:<br>' + K.map(function (s) { return '• ' + esc(s.title || 'بلا اسم') + ' — ' + (ST[s.status] || esc(s.status)); }).join('<br>') + '<br>' + keep + link('افتحها واستلمها', want.track);
      }
      return '📦 الطرد المو مسجّل بتسجّله من: المشتريات ← شحناتي ← «📷 امسح واستلم»<br>• امسح رقمه ⇐ «＋ سجّله كقطعة جديدة»<br>• اكتب اسم القطعة (الكلفة باليورو اختيارية) وأكّد الاستلام بنفس المكان<br>• بلا كلفة ما بينربط بفاتورة<br>' + keep + link('افتح شحنات أوروبا', want.track);
    }
    if (want.kind === 'with') {
      return '📦 إذا «' + esc(want.items) + '» من ضمن فاتورة الطرد، بتفوت مع استلامه. وإذا زيادة عنها اكتب: «عدّل مخزون» مع اسم القطعة.<br>' + keep + link('افتح شحنات أوروبا') + noteBtn(esc, text);
    }
    if (want.track) {
      var M = await ctx.q(COLS + '&tracking=ilike.*' + encodeURIComponent(want.track) + '*&limit=5');
      if (Array.isArray(M) && M.length) return '📦 لقيتها:<br>' + M.map(function (s) { return '• ' + esc(s.title || 'بلا اسم') + ' — ' + (ST[s.status] || esc(s.status)); }).join('<br>') + '<br>' + keep + link('افتحها واستلمها', want.track);
      return 'ما لقيت طرد بهالرقم بشحنات أوروبا — ممكن يكون مو مسجّل.<br>' + keep + link('افتح شحنات أوروبا', want.track) + noteBtn(esc, text);
    }
    var W = await ctx.q(COLS + '&status=in.(pickup,delivered,transit,shipped)&order=bought_at.desc&limit=8');
    var list = Array.isArray(W) && W.length ? '<br>اللي لسا ما انستلم:<br>' + W.map(function (s) { return '• ' + esc(s.title || 'بلا اسم') + ' — ' + (ST[s.status] || esc(s.status)) + (s.tracking ? ' · <span dir="ltr">…' + esc(String(s.tracking).slice(-6)) + '</span>' : ''); }).join('<br>') : '';
    return '📦 أيّ طرد وصلك؟ ' + keep + list + link('افتح شحنات أوروبا');
  }

  global.GMTBrainParcel = { intent: intent, answer: answer };
  if (typeof module !== 'undefined') module.exports = global.GMTBrainParcel;
})(typeof window !== 'undefined' ? window : this);
