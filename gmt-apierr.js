/* gmt-apierr.js — GMTApiErr: ترجمة أخطاء القاعدة/الشبكة لرسالة عربية للموظّف (SH-X11 · SH-D08 · بند ١٤ «رسالة واضحة») — نقيّ: بلا DOM ولا شبكة، ولا يرمي استثناء.
   GMTApiErr.explain({ status, text, error, code }) ⇒ { kind, msg, retry } · GMTApiErr.isDup(input) ⇒ bool
   الأولويّة لرمز Postgres/PostgREST بالنصّ ثمّ status. ما بيعرض نصّ تقني خام ولا اسم جدول/عمود. */
(function (global) {
  'use strict';
  if (global.GMTApiErr) return;
  var K = {
    dup: ['هالسجلّ انسجّل من قبل', false], conflict: ['سبقك تعديل تاني — حدّث وجرّب', false], ref: ['هالسجلّ مرتبط بسجلّ تاني — ما فيك تغيّره هلّق', false],
    bad: ['في قيمة غير صالحة — راجع الحقول', false], missing_field: ['في حقل ناقص', false], perm: ['ما عندك صلاحية لهالعمليّة', false], auth: ['انتهت الجلسة — سجّل دخولك من جديد', false],
    missing: ['ما لقيته — يمكن انحذف', false], size: ['الملفّ كبير — صغّره وجرّب', false], rate: ['طلبات كتيرة — استنّى شوي', true], server: ['مشكلة بالخادم — جرّب بعد شوي', true],
    net: ['ما في اتصال — جرّب لمّا يرجع النت', true], unknown: ['صار خطأ غير متوقّع', false] };
  function out(kind) { var k = kind === 'missing_field' ? 'bad' : kind; return { kind: k, msg: K[kind][0], retry: K[kind][1] }; }
  function str(x) { try { if (x == null) return ''; if (typeof x === 'string') return x; if (x && x.message) return String(x.message); return JSON.stringify(x); } catch (_) { return ''; } }
  function explain(input) {
    try {
      var i = input && typeof input === 'object' && !(input instanceof Error) ? input : { error: input }, txt = (str(i.text) + ' ' + str(i.error) + ' ' + str(i.code)), st = Number(i.status);
      var code = (/\b(23505|23503|23502|22P02|42501)\b/.exec(txt) || [])[1];
      if (!st) { var hm = /HTTP\s*(\d{3})/i.exec(txt); if (hm) st = Number(hm[1]); }
      if (code === '23505' || /duplicate key/i.test(txt)) return out('dup');
      if (code === '23503') return out('ref');
      if (code === '23502') return out('missing_field');
      if (code === '22P02') return out('bad');
      if (code === '42501') return out('perm');
      if (st === 409) return out('conflict');
      if (st === 400) return out('bad');
      if (st === 403) return out('perm');
      if (st === 401) return out('auth');
      if (st === 404) return out('missing');
      if (st === 413) return out('size');
      if (st === 429) return out('rate');
      if (st >= 500 && st <= 599) return out('server');
      if (i.status === 0 || /Failed to fetch|NetworkError|ERR_[A-Z_]+/i.test(txt)) return out('net');
      return out('unknown');
    } catch (_) { return out('unknown'); }
  }
  function isDup(input) { return explain(input).kind === 'dup'; }
  /* say(e) ⇒ نصّ جاهز للعرض: خطأ معروف ⇒ ترجمته · خطأ «غير معروف» برسالة عربيّة رماها كود التطبيق نفسه ⇒ رسالته كما هي · غيره ⇒ رسالة عامّة (بلا تقني خام) */
  function say(input) {
    var x = explain(input);
    if (x.kind !== 'unknown') return x.msg;
    var m = ''; try { m = (input && typeof input === 'object') ? str(input.message || input.error || input.text) : str(input); } catch (_) {}
    return /[\u0600-\u06FF]/.test(m) && m.length <= 200 && !/https?:|supabase|\bpg|\bSELECT\b|\bINSERT\b/i.test(m) ? m : x.msg;
  }
  var api = { explain: explain, isDup: isDup, say: say };
  global.GMTApiErr = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
