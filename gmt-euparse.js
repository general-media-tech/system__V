/* gmt-euparse.js — «الصق رسالة الشراء وهو بيعرف» (PUR-F24 · المالك seq B1490):
   «مدرب البوت عندنا لما اضيفني هيك اضيفها هيك الرساله اضيفها وهو يعرف».
   بياخد نصّ ملخّص الشراء من Kleinanzeigen/eBay (ألماني) كيف ما انلصق — العناوين والأرقام ممكن يجوا سطر سطر أو بنفس السطر —
   وبيطلّع: العنوان · السعر · حماية المشتري · الشحن · الخصم · الإجمالي · رقم التتبّع · المصدر · ملاحظة المالك (السطور العربية).
   صافٍ (بلا DOM) — بيشتغل بالمتصفّح (window.GMTEuParse) وبـnode (require) للاختبار.
   GMTEuParse.parse(text) ⇒ { title, eur_price, eur_protection, eur_shipping, eur_discount, total, tracking, source, status, note, landed, check, warnings[] } */
(function (g) {
  'use strict';
  var LABELS = [
    ['eur_price', /^(betrag|artikelpreis|preis|kaufpreis|artikel)$/i],
    ['eur_protection', /^(käuferschutz|kauferschutz|kaeuferschutz|käuferschutzgebühr|servicegebühr)$/i],
    ['eur_shipping', /^(versand|versandkosten|porto|lieferung)$/i],
    ['eur_discount', /^(aktionsrabatt|rabatt|gutschein|nachlass|ersparnis)$/i],
    ['total', /^(gesamt|gesamtbetrag|summe|total|bezahlt|zu zahlen)$/i]];
  var NOISE = /^(reserviert|verkauft|bezahlt|verfügbarkeit bestätigt|verfuegbarkeit bestaetigt|versendet|verschickt|zugestellt|angekommen|direkt kaufen|sicher bezahlen|bestellt)\.?$/i;
  function money(s) {
    var m = /^(-|−)?\s*(?:(?:€|eur)\s*)?(\d{1,6}(?:[.\s]\d{3})*(?:,\d{1,2})?|\d+(?:\.\d{1,2})?)\s*(?:€|eur)?$/i.exec(String(s).trim());
    if (!m || !/€|eur|,\d{2}$|\.\d{2}$/i.test(s)) return null;
    var t = m[2];
    t = /,\d{1,2}$/.test(t) ? t.replace(/[.\s]/g, '').replace(',', '.') : t.replace(/\s/g, '');
    var v = Number(t); if (!isFinite(v)) return null;
    return m[1] ? -v : v;
  }
  function toLatin(s) { return String(s).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/٫/g, ','); }
  function labelOf(s) { s = String(s).trim().replace(/:$/, ''); for (var i = 0; i < LABELS.length; i++) if (LABELS[i][1].test(s)) return LABELS[i][0]; return null; }
  function r2(x) { return Math.round(x * 100) / 100; }
  function parse(text) {
    var out = { title: '', eur_price: 0, eur_protection: 0, eur_shipping: 0, eur_discount: 0, total: null, tracking: '', source: 'kleinanzeigen', status: 'bought', note: '', landed: false, check: null, warnings: [] };
    var raw = String(text || '').replace(/\r/g, '').split('\n').map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
    if (/ebay/i.test(text)) out.source = 'ebay';
    if (/versendet|verschickt|unterwegs/i.test(text)) out.status = 'shipped';
    var labels = [], vals = [], titleParts = [], notes = [], seenMoney = false, seenLabel = false, got = {};
    raw.forEach(function (l) {
      if (/[؀-ۿ]/.test(l)) { notes.push(l); return; }
      var tr = /^(?:sendungsnummer|tracking|trackingnummer|sendungsverfolgung)?:?\s*([0-9]{10,22}|[A-Z]{2}[0-9]{9}[A-Z]{2}|1Z[0-9A-Z]{16}|JJD[0-9]{14,20})$/i.exec(l.replace(/\s/g, ''));
      if (tr && money(l) === null) { if (!out.tracking) out.tracking = tr[1]; return; }
      var same = /^(.+?)[:\s]+((?:-|−)?\s*(?:(?:€|eur)\s*)?[\d.,\s]+\s*(?:€|eur)?)$/i.exec(l);
      if (same && labelOf(same[1]) && money(same[2]) !== null) { got[labelOf(same[1])] = money(same[2]); seenLabel = true; return; }
      var lb = labelOf(l); if (lb) { labels.push(lb); seenLabel = true; return; }
      var mv = money(l); if (mv !== null) { vals.push(mv); seenMoney = true; return; }
      if (NOISE.test(l)) return;
      var l2 = l.replace(/^(reserviert|verkauft|bezahlt)\.?\s*/i, '');
      if (!seenLabel && !seenMoney && l2) titleParts.push(l2);
    });
    /* العناوين لحال والأرقام لحال: إذا الأرقام أكتر بوحدة ⇒ الأوّل هو الإجمالي (متل ملخّص Kleinanzeigen) */
    if (labels.length) {
      var v = vals.slice();
      if (v.length === labels.length + 1 && labels.indexOf('total') < 0) got.total = v.shift();
      else if (v.length > labels.length) { if (labels.indexOf('total') < 0) got.total = v.shift(); }
      labels.forEach(function (k, i) { if (i < v.length && got[k] == null) got[k] = v[i]; });
      if (v.length < labels.length) out.warnings.push('عدد الأرقام أقلّ من عدد العناوين — راجع القيم');
    } else if (vals.length === 1) { got.eur_price = vals[0]; }
    out.title = titleParts.join(' ').replace(/\s+/g, ' ').trim().slice(0, 160);
    out.note = notes.join(' ').slice(0, 300);
    /* (seq B1491) «ممكن اعطيك السعر الأصلي مع الملحقات … او خلاص السعر بيكلفني شو هو · وبعطيك اسم القطعه مع رقم التتبع»
       ⇐ نصّ حرّ (عربي/لاتيني): مبلغ واحد = الكلفة كلّها (واصلة) · مبالغ متعدّدة بكلمات (حماية · شحن · خصم) ⇐ تفصيل */
    if (!labels.length && !Object.keys(got).length) {
      var T = toLatin(String(text || ''));
      var AMT = /(?:(€|eur|euro|يورو)\s*(\d+(?:[.,]\d{1,2})?))|(?:(\d+(?:[.,]\d{1,2})?)\s*(€|eur\b|euro|يورو|اورو|أورو))/gi, m, found = [];
      while ((m = AMT.exec(T))) found.push({ v: Number(String(m[2] || m[3]).replace(',', '.')), at: m.index, len: m[0].length, ctx: T.slice(found.length ? found[found.length - 1].at + found[found.length - 1].len : Math.max(0, m.index - 24), m.index) });
      if (!out.tracking) { var tm = /(?:^|\D)(\d{12,22})(?:\D|$)/.exec(T.replace(/(\d)[ ](?=\d)/g, '$1')); if (tm) out.tracking = tm[1]; }
      if (found.length) {
        found.forEach(function (f, i) {
          var c = f.ctx;
          if (/حماي|käuferschutz|حمايه/i.test(c)) got.eur_protection = f.v;
          else if (/شحن|توصيل|versand/i.test(c)) got.eur_shipping = f.v;
          else if (/خصم|حسم|rabatt/i.test(c)) got.eur_discount = f.v;
          else if (got.eur_price == null) got.eur_price = f.v;
        });
        if (found.length === 1 || /كلفتني|بيكلفني|واصل|شامل|الكلفة|التكلفة/.test(T)) out.landed = true;
        var rest = T; found.slice().sort(function (a, b) { return b.at - a.at; }).forEach(function (f) { rest = rest.slice(0, f.at) + ' ' + rest.slice(f.at + f.len); });
        if (out.tracking) rest = rest.replace(new RegExp(out.tracking.split('').join('\\s?')), ' ');
        var FILL = /(\s)و?(رقم\s*(ال)?تتب[عّ]+|تتب[عّ]+|كلفتني|بيكلفني|واصلة?|واصلي|شاملة?|السعر|سعرها|سعره|سعر|الكلفة|التكلفة|اشتريت|شريت|حماية(\s*المشتري)?|الحماية|الشحن|شحن|خصم|حسم|مع|ب|و|:|·|-|—|\+)(?=\s)/g; rest = (' ' + rest + ' ').replace(FILL, '$1 ').replace(FILL, '$1 ').replace(/\s+/g, ' ').trim();
        if (!out.title) out.title = rest.slice(0, 160);
        out.note = '';
      }
    }
    ['eur_price', 'eur_protection', 'eur_shipping'].forEach(function (k) { if (got[k] != null) out[k] = r2(Math.abs(got[k])); });
    if (got.eur_discount != null) out.eur_discount = r2(Math.abs(got.eur_discount));
    if (got.total != null) out.total = r2(Math.abs(got.total));
    var calc = r2(out.eur_price + out.eur_protection + out.eur_shipping - out.eur_discount);
    out.check = { calc: calc, total: out.total, ok: out.total == null || Math.abs(calc - out.total) < 0.011 };
    if (!out.check.ok) out.warnings.push('المجموع المحسوب ' + calc.toFixed(2) + '€ مو متل الإجمالي بالرسالة ' + out.total.toFixed(2) + '€');
    if (!out.title) out.warnings.push('ما لقيت اسم القطعة — اكتبه');
    if (!out.eur_price) out.warnings.push('ما لقيت السعر — اكتبه');
    return out;
  }
  var api = { parse: parse, money: money };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (g) g.GMTEuParse = api;
})(typeof window !== 'undefined' ? window : null);
