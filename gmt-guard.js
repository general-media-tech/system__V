/* ═══════════════════════════════════════════════════════════════════════════
   gmt-guard.js — GMTGuard «قاعدة التأكيد الموحّدة» (SH-F07a · الدراسة docs/studies/SH-F07.md)
   مكوّن فقط — بلا ترحيل أيّ بوّابة (المرحلة SH-F07b للجلسة: أمن).
     GMTGuard.require({ level:'safe'|'normal'|'danger', summary, title, scope, okText }) ⇒ Promise<{ok, level, by?, reason?}>
       safe   ⇐ يمرّ فوراً (الواجهة تعرض «↶ تراجع ٨ث» عند اللزوم)
       normal ⇐ تأكيد واحد بملخّص الأثر (GMTAsk.confirm)
       danger ⇐ تأكيد واحد بملخّص أثر + كلمة السرّ عبر GMTAuth.ask(scope) — الأدمن المسجَّل (accountAdmin) بلا كلمة سرّ (منطق GMTAuth.ask نفسه، مو إعفاء محلّي)
     GMTGuard.classify(text) ⇒ 'danger' (حذف·إلغاء·تصفير·ترحيل·تسوية·مبلغ·دفع·إغلاق·صرف·سحب·مرتجع) وإلّا 'normal'
   كلّ تجاوز أو رفض ⇐ GMTAudit.log (guard_pass / guard_deny). لا يخزّن كلمات سرّ. بلا GMTAsk ⇒ يرفض (لا يمرّر بصمت).
   ═══════════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTGuard) return;
  var DANGER = /حذف|إلغاء|الغاء|تصفير|ترحيل|تسوية|مبلغ|دفع|إغلاق|اغلاق|تقفيل|صرف|سحب|مرتجع|نهائي|لا رجعة/;
  function classify(text) { return DANGER.test(String(text || '')) ? 'danger' : 'normal'; }
  function log(action, o, extra) { try { if (g.GMTAudit && g.GMTAudit.log) g.GMTAudit.log(Object.assign({ action: action, entity: 'guard', entityName: String(o.scope || ''), newValue: String(o.summary || '').slice(0, 120), sovereign: false }, extra || {})); } catch (_) {} }
  async function require_(opts) {
    var o = opts || {}, level = o.level || classify(o.summary);
    if (level === 'safe') return { ok: true, level: level };
    if (!g.GMTAsk || !g.GMTAsk.confirm) { log('guard_deny', o, { reason: 'no_ask' }); return { ok: false, level: level, reason: 'no_ask' }; }
    var yes = await g.GMTAsk.confirm(String(o.summary || 'متأكّد؟'), { title: o.title || (level === 'danger' ? '⚠️ عملية حسّاسة' : 'تأكيد'), danger: level === 'danger', okText: o.okText });
    if (!yes) { log('guard_deny', o, { reason: 'cancel' }); return { ok: false, level: level, reason: 'cancel' }; }
    if (level === 'danger') {
      if (!g.GMTAuth || !g.GMTAuth.ask) { log('guard_deny', o, { reason: 'no_auth' }); return { ok: false, level: level, reason: 'no_auth' }; }
      var pass = false; try { pass = await g.GMTAuth.ask(o.scope || 'pos', o.title || '🔒 مطلوب كلمة السرّ'); } catch (_) { pass = false; }
      if (!pass) { log('guard_deny', o, { reason: 'auth' }); return { ok: false, level: level, reason: 'auth' }; }
    }
    log('guard_pass', o);
    return { ok: true, level: level };
  }
  g.GMTGuard = { require: require_, classify: classify };
})(window);
