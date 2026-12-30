/* ═════════════════════════════════════════════════════════════════════
   gmt-serial.js — قراءة وتحليل IMEI والرقم التسلسلي (محلّي فوري · بلا ذكاء اصطناعي ولا شبكة)
   TASK-B0537 · المالك seq B1038–B1039 «نظام GMT الذكي لإدارة IMEI و Serial Numbers».

   القواعد من نصّ المالك:
     • «حلّل محتوى القراءة · استخرج الرقم من النص · تعرّف على IMEI ضمن نصّ أطول · Serial حتى لو مسبوقاً
        بكلمات أو رموز · تعامل مع الفواصل والمسافات · لا تعتمد على طول الرقم وحده».
     • «إذا احتوت القراءة على أكثر من رقم اعرض الأرقام المستخرجة ليتم اعتمادها».
     • «إذا لم يكن نوع الرقم واضحاً لا تخمّن ولا تحفظ رقماً غير موثوق».
     • «لا تستخدم الذكاء الاصطناعي كشرط لكل عملية مسح» ⇒ هذا الملفّ محلّي بالكامل.

   GMTSerial.parse(raw) ⇒ { candidates:[{code, kind:'imei'|'serial', why, sure}], clear:bool }
     clear = مرشّحٌ واحد موثوق (sure) ⇒ يُعتمد مباشرة؛ غير ذلك ⇒ يُعرض للاختيار ولا يُحفظ تلقائياً.
   GMTSerial.luhn(d) · GMTSerial.norm(code) · GMTSerial.need(product) ⇒ ''|'serial'|'imei'|'both'
   ═════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  function luhn(d) {
    d = String(d || ''); if (!/^\d+$/.test(d)) return false;
    var s = 0, alt = false;
    for (var i = d.length - 1; i >= 0; i--) { var n = d.charCodeAt(i) - 48; if (alt) { n *= 2; if (n > 9) n -= 9; } s += n; alt = !alt; }
    return s % 10 === 0;
  }
  /* الأرقام العربية/الفارسية ⇒ لاتينية · حروف كبيرة · بلا فواصل داخلية */
  function latin(s) {
    return String(s == null ? '' : s).replace(/[٠-٩]/g, function (c) { return c.charCodeAt(0) - 0x660; }).replace(/[۰-۹]/g, function (c) { return c.charCodeAt(0) - 0x6F0; });
  }
  function norm(code) { return latin(code).toUpperCase().replace(/[\s\-_.:\/]/g, ''); }
  function add(list, code, kind, why, sure) {
    code = norm(code); if (!code || code.length < 5) return;
    if (list.some(function (c) { return c.code === code; })) return;
    list.push({ code: code, kind: kind, why: why, sure: !!sure });
  }

  /* (المالك ٢١ ك١ seq 2174/2176 «دَرِّب القارئ على أشكال أرقام العلب والمنتجات») عيّنات حقيقيّة:
       • ملصق DJI: «EAN: 6937224131774 · UPC: 190021157231 · S/N: 1581FA6QC261E01C34JJ · الموديل NE2003» ⇒ EAN/UPC = باركود الشركة (واحد لكلّ علب الموديل) · S/N = رقم القطعة.
       • ملصق قاعدة Canon: «NO. 063031001611 · DS126431 · DC 7.4V» ⇒ ١٢ رقماً بعد «NO.» = رقم القطعة · DS126431 = رمز الموديل (ما هو رقم قطعة!).
     ⇒ makers[] (EAN/UPC) و model[] (رموز موديل) بحقول منفصلة — ما بتدخل بـcandidates ولا بتأثّر على clear. */
  function eanOk(d) {
    d = String(d || ''); if (!/^\d+$/.test(d) || (d.length !== 13 && d.length !== 12 && d.length !== 8)) return false;
    var a = d.slice(0, -1).split('').reverse().map(Number), sum = 0; for (var i = 0; i < a.length; i++) sum += a[i] * (i % 2 === 0 ? 3 : 1);
    return (10 - sum % 10) % 10 === Number(d.slice(-1));
  }
  function modelLike(t) { return /^(?:DS\d{6}|[A-Z]{1,4}\d{3,6}|[A-Z]{2,4}-?\d{2,4}[A-Z]?)$/.test(String(t || '').toUpperCase()) && !/^\d+$/.test(t); }
  function parse(raw) {
    var s = latin(raw).replace(/ /g, ' ').trim(), out = [];
    if (!s) return { candidates: [], clear: false, makers: [], model: [] };
    var makers = [], model = [];
    var reMk = /\b(EAN|UPC|GTIN|BARCODE)\s*(?:-?\s*\d{1,2})?\s*[:#=\-]?\s*(\d{8,14})\b/gi, mk;
    while ((mk = reMk.exec(s))) { if (!makers.some(function (x) { return x.code === mk[2]; })) makers.push({ code: mk[2], type: mk[1].toUpperCase() === 'BARCODE' ? (mk[2].length === 12 ? 'UPC' : 'EAN') : mk[1].toUpperCase(), ok: eanOk(mk[2]) }); }
    var reMd = /\b(DS\d{6})\b/gi, md; while ((md = reMd.exec(s))) if (model.indexOf(md[1].toUpperCase()) < 0) model.push(md[1].toUpperCase());
    var reMd2 = /(?:MODEL|TYPE|موديل|الموديل)\s*(?:NO\.?)?\s*[:#=\-]?\s*([A-Z]{1,4}-?\d{2,6}[A-Z]?)\b/gi; while ((md = reMd2.exec(s))) if (model.indexOf(md[1].toUpperCase()) < 0) model.push(md[1].toUpperCase());
    /* ملصق Canon: «NO.» + ١٠–١٤ رقماً (بوجود كلمة CANON أو رمز DS…) ⇒ رقم قطعة موثوق */
    var reNo = /\bNO\.?\s*[:#=]?\s*([0-9]{10,14})\b/gi, no;
    if (/CANON/i.test(s) || model.length) while ((no = reNo.exec(s))) add(out, no[1], 'serial', 'ملصق Canon «NO.»', true);
    /* ① حقولٌ موسومة: «IMEI: …» · «IMEI1/IMEI2» · «S/N» · «SN» · «Serial No» · «الرقم التسلسلي» */
    var reImei = /IMEI\s*\d?\s*[:#=\-]?\s*([0-9][0-9\s\-]{13,20}[0-9])/gi, m;
    while ((m = reImei.exec(s))) { var d = m[1].replace(/\D/g, ''); if (d.length === 15 && luhn(d)) add(out, d, 'imei', 'موسوم IMEI · Luhn ✓', true); else if (d.length >= 14 && d.length <= 16) add(out, d, 'imei', 'موسوم IMEI لكن التحقّق (Luhn) لم ينجح', false); }
    var reSn = /(?:S\s*\/\s*N|\bSN\b|SERIAL\s*(?:NO|NUMBER|#)?|الرقم\s*التسلسلي|سيريال)\s*[:#=\-]?\s*([A-Z0-9][A-Z0-9\-]{3,30})/gi;
    while ((m = reSn.exec(s))) add(out, m[1], 'serial', 'موسوم S/N', true);
    /* ② GS1 (باركود ثنائي الأبعاد): المعرّف (21) = رقم تسلسلي · مفصولٌ بـ GS أو بين قوسين */
    var reGs = /\(21\)([A-Z0-9\-]{4,20})|\x1d21([A-Z0-9\-]{4,20})/gi;
    while ((m = reGs.exec(s))) add(out, m[1] || m[2], 'serial', 'GS1 (21)', true);
    if (out.length) return { candidates: out, clear: out.length === 1 && out[0].sure, makers: makers, model: model };
    /* ③ بلا وسم: كلّ «كلمة» مرشّحة — ١٥ رقماً تحقّق Luhn ⇒ IMEI · أحرف وأرقام مختلطة ⇒ رقم تسلسلي · رقمٌ صرف بغير ذلك ⇒ غير واضح */
    var toks = s.split(/[\s,;|]+/).map(function (t) { return t.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, ''); }).filter(Boolean);
    toks.forEach(function (t) {
      var d = t.replace(/\D/g, '');
      if (makers.some(function (x) { return x.code === d; }) || model.indexOf(t.toUpperCase()) >= 0) return;   /* باركود شركة/رمز موديل معروف بالقراءة ⇒ مو رقم قطعة */
      if (/^\d+$/.test(t.replace(/-/g, ''))) {
        if (d.length === 15 && luhn(d)) add(out, d, 'imei', '١٥ رقماً · Luhn ✓', true);
        else if (d.length === 13 && eanOk(d)) { if (!makers.some(function (x) { return x.code === d; })) makers.push({ code: d, type: 'EAN', ok: true }); }   /* EAN-13 سليم ⇒ باركود شركة */
        else if (d.length >= 8) add(out, d, 'serial', 'رقمٌ صرف — قد يكون باركود صنف لا رقم قطعة', false);
      } else if (modelLike(t)) { if (model.indexOf(t.toUpperCase()) < 0) model.push(t.toUpperCase()); }   /* رمز موديل (NE2003 · RC151 · DEN225) ⇒ مو رقم قطعة */
      else if (/[A-Za-z]/.test(t) && /\d/.test(t) && t.replace(/-/g, '').length >= 6) add(out, t, 'serial', 'أحرف وأرقام', true);
    });
    return { candidates: out, clear: out.length === 1 && out[0].sure, makers: makers, model: model };
  }
  /* ما يحتاجه المنتج: من إعداده (products.serial_req) — لا افتراض بالتصنيف (المالك: «لا تفترض … اجعل الإدارة قادرة على التحكم») */
  function need(p) { var v = String((p && p.serial_req) || '').trim(); return /^(serial|imei|both)$/.test(v) ? v : ''; }
  /* جهاز حسب تصنيفه (كاميرا · درون) — للاقتراح بس: الأدمن بيفعّل «الرقم عند البيع» بإيده (ما بنفترض) */
  function isDevice(p) {
    var c = String((p && p.category) || ''), n = String((p && p.name) || '');
    /* (PUR-F72 · seq 2537) والفلاشات نفسها — بلا إكسسواراتها اللي بنفس التصنيف */
    return /^\s*(الكاميرات|الدرونات\s*›\s*درونات)/.test(c) || (/فلاشات/.test(c) && !/سوفت|softbox|diffuser|دفيوزر|ستاند|stand|براكيت|bracket|تريغر|trigger|مُ?طلِ?ق|غطاء|LED/i.test(n));
  }
  /* (INV-F42 · المالك 3197) الدرونات اللي معها ريموت بس إلها رقمين: الجسم والريموت. «الدرون فقط» وملحقات الدرون وباقي الأجهزة رقم واحد */
  function hasRemote(p) {
    var c = String((p && p.category) || ''), n = String((p && p.name) || '');
    return /^\s*الدرونات\s*›\s*درونات/.test(c) && !/الدرون فقط|بدون ريموت|بلا ريموت/.test(n) && /ريموت|\bRC\b|\bRC[- ]?(N?\d|Pro|Motion)/i.test(n);
  }
  /* هل يناسب الرقمُ ما يحتاجه المنتج؟ (IMEI لمنتجٍ يطلب IMEI · رقم تسلسلي لمنتجٍ يطلبه · «both» يقبل الاثنين) */
  function fits(c, req) { return !req || req === 'both' || c.kind === req; }

  /* (TASK-B0544 · المالك seq B1038 «المرتجع/الاستبدال يطابق الرقم») الأجهزة المرتجعة ⇒ «مرتجع» بسجلّها + حدث بتاريخها.
     o = { url, headers() } · codes = الأرقام · info = { saleInvoiceId, refundInv, by }
     الشرط: الرقم مبيوع بنفس الفاتورة (لا نلمس جهازاً بِيع بفاتورة أخرى) ⇒ يرجع عدد ما تعلّم. */
  async function markReturned(o, codes, info) {
    info = info || {}; var n = 0;
    var H = function (x) { var h = typeof o.headers === 'function' ? o.headers() : (o.headers || {}); return Object.assign({ 'Content-Type': 'application/json' }, h, x || {}); };
    for (var i = 0; i < (codes || []).length; i++) {
      var code = norm(codes[i]); if (!code) continue;
      try {
        var q = o.url + '/rest/v1/gmt_serials?code=eq.' + encodeURIComponent(code) + '&status=eq.sold' + (info.saleInvoiceId != null ? '&sale_invoice_id=eq.' + encodeURIComponent(String(info.saleInvoiceId)) : '') + '&select=id,history&limit=1';
        var g = await fetch(q, { headers: H() }); var ex = g.ok ? (await g.json())[0] : null; if (!ex) continue;
        var ev = { at: new Date().toISOString(), ev: 'returned', ref: info.refundInv || '', by: info.by || '' };
        var r = await fetch(o.url + '/rest/v1/gmt_serials?id=eq.' + encodeURIComponent(ex.id) + '&status=eq.sold', { method: 'PATCH', headers: H({ Prefer: 'return=minimal' }),
          body: JSON.stringify({ status: 'returned', history: (Array.isArray(ex.history) ? ex.history : []).concat([ev]) }) });
        if (r.ok) n++;
      } catch (_) {}
    }
    return n;
  }
  /* أرقام بند فاتورة (invoice_items.serials — jsonb أو نصّ) */
  function codesOf(item) { var v = item && item.serials; if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) { v = []; } } return (Array.isArray(v) ? v : []).map(function (x) { return x && (x.code || x); }).filter(Boolean); }

  var api = { eanOk: eanOk, parse: parse, luhn: luhn, norm: norm, need: need, isDevice: isDevice, hasRemote: hasRemote, fits: fits, markReturned: markReturned, codesOf: codesOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') global.GMTSerial = api;
})(typeof window !== 'undefined' ? window : globalThis);
