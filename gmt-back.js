/* ═════════════════════════════════════════════════════════════════════
   gmt-back.js — زرّ الرجوع بالهاتف بيسكّر النافذة المفتوحة بدل ما يطلّعك من الصفحة (seq B1115 · B1117)
   «لمّا داخل على الموردون ما في زرّ رجوع، والرجوع عم يصير تعسّفي وخطر».
   B1117 (دستور الأداة الجديدة — الملحق «ح» ١): صار محمّل بكلّ صفحة فيها gmt-core.js، وأيّ نافذة جديدة لازم تحمل data-gmt-modal.
   الرجوع ⇐ el._gmtBack() (خطوة جوّا النافذة، تُرجع true لتضلّ مفتوحة) ⇐ el._gmtClose() ⇐ [data-gmt-close] أو زرّ ✕ معروف
           ⇐ Escape (لاللي بتسكّر بـEsc) ⇐ وإذا لسّا موجودة: remove().
   نوافذ ثابتة بالصفحة (بتنظهر/بتنخفى بالـclass أو style — متل نقطة البيع): data-gmt-modal="static" + el._gmtClose — ما بتنمسح أبداً.
   تسكيرها بـ✕ ⇐ الخطوة بتنشال بهدوء — والمستمع بمرحلة الالتقاط وبيوقف غيره، فما بيسكّر طبقة الرئيسيّة اللي تحتها.
   ═════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTBack || !g.document) return;
  var doc = g.document, stack = [], silent = 0;
  var CLOSE = '[data-gmt-close],[data-sp-x],[data-pr-x],[data-ship-x],[data-pd-x],[data-bk-x],[data-popay-x],[data-pi-x],[data-x],[data-pe-x],[data-wc-x],[data-close]';
  function isModal(n) { return n && n.nodeType === 1 && n.hasAttribute && n.hasAttribute('data-gmt-modal'); }
  function isStatic(el) { return el.getAttribute && el.getAttribute('data-gmt-modal') === 'static'; }
  function shown(el) { try { return el.isConnected && getComputedStyle(el).display !== 'none'; } catch (_) { return false; } }
  function alive(el) { if (el === PG) return PG.on; return doc.body.contains(el) && (!isStatic(el) || shown(el)); }
  /* (ORD-D10 · t_rcpt_batch) خطوات التاريخ = النوافذ المفتوحة + «owe» (خطوات نوافذ انسكّرت لسّا ما انشالت).
     history.back() بطيء (غير متزامن) وpushState فوري ⇒ نافذة بتنسكّر وتانية بتنفتح وراها كان الرجوع بيشيل خطوة الجديدة ⇒ رجوع تاني
     بيطلّع من الصفحة. هلّق: النافذة الجديدة بتاخد خطوة مسكّرة لسّا موجودة، والباقي بينشال دفعة وحدة (history.go(-n)) بعد لحظة،
     وأيّ pushState وقت الرجوع الجاري بيستنّى لحتى يخلص */
  var owe = 0, owT = null, moving = false, queued = 0;
  /* (seq 2443/2444 «كل ما عم اكبس زر عم بخرجني من نقطة البيع») الصفحة مفتوحة «طبقة» جوّا الرئيسية (gmt-layers): سجلّ الرجوع مشترك بين الإطارين،
     وكلّ واحد كان يعدّ لحاله ⇒ history.go(-n) من جوّا بيشيل خطوة الرئيسية فبتتسكّر الطبقة كلّها. هلّق: جوّا الطبقة ما منلمس التاريخ أبداً —
     الرئيسية بتمسك خطوة وحدة وبتسأل GMTBack.back() أوّل ما يصير رجوع */
  function emb() { try { return g.parent !== g && !!g.parent.GMTLayers && !!g.frameElement && !!g.frameElement.closest('#gmt-lb'); } catch (_) { return false; } }
  /* شاشات جوّا الصفحة (مو نوافذ): الصفحة بتنادي GMTBack.page(true/false) لمّا تترك/ترجع لشاشتها الأساسية، وبتعرّف gmtPageBack() = خطوة لورا */
  var PG = { on: false, busy: false, _gmtBack: function () { PG.busy = true; try { if (typeof g.gmtPageBack === 'function') g.gmtPageBack(); else PG.on = false; } catch (_) { PG.on = false; } PG.busy = false; return PG.on; } };
  function page(on) { on = !!on; if (on === PG.on && (on === (stack.indexOf(PG) >= 0))) return; PG.on = on; if (PG.busy) return; if (on) push(PG); else gone(PG); }
  function pushState() { if (emb()) return; try { history.pushState({ gmtModal: stack.length }, ''); } catch (_) {} }
  function push(el) { if (stack.indexOf(el) >= 0) return; el.__gmtBackClosing = false; stack.push(el);
    if (owe > 0) { owe--; return; } if (moving) { queued++; return; } pushState(); }
  function flush() { owT = null; var n = owe; owe = 0; if (!n || emb()) return; moving = true; silent++; try { history.go(-n); } catch (_) { silent--; moving = false; } }
  function owed() { owe++; if (!owT) owT = setTimeout(flush, 150); }
  /* نافذة انسكّرت من جوّا (✕) ⇒ نشيل خطوتها من التاريخ بلا ما نسكّر شي تاني */
  function gone(el) { var i = stack.indexOf(el); if (i < 0) return; stack.splice(i, 1); owed(); }
  function closeEl(el) {
    if (el === PG) return;
    el.__gmtBackClosing = true;
    try { if (typeof el._gmtClose === 'function') { el._gmtClose('back'); if (!alive(el)) return; } } catch (_) {}
    var x = el.querySelector(CLOSE); if (x) { try { x.click(); } catch (_) {} if (!alive(el)) return; }
    try { doc.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); } catch (_) {}
    /* (SH-F21) GMTModal (data-gmt-modal="static") اللي ما إلها ✕ معروف: كانت تضلّ مفتوحة وخطوة التاريخ راحت ⇒ الرجوع التاني يطلّع من الصفحة. إغلاقها الرسمي بيرجّع التمرير كمان */
    if (doc.body.contains(el) && el.__gmtM) { el.__gmtM.close('back'); return; }
    if (doc.body.contains(el) && !isStatic(el)) el.remove();
  }
  /* بمرحلة الالتقاط ⇒ قبل مستمعي الصفحة (طبقات الرئيسيّة · gmt-layers) — وإذا الحدث إلنا بنوقفه عنهم */
  /* رجوع واحد جوّا الصفحة: true = انسكّر/رجع شي · false = ما في شي مفتوح (الرئيسية بتطلع من الطبقة) */
  function back() {
    while (stack.length && !alive(stack[stack.length - 1])) stack.pop();
    var el = stack[stack.length - 1]; if (!el) return false;
    if (typeof el._gmtBack === 'function' && el._gmtBack() === true) return true;
    var i = stack.indexOf(el); if (i >= 0) stack.splice(i, 1);
    closeEl(el); return true;
  }
  g.addEventListener('popstate', function (e) {
    if (emb()) return;
    if (silent > 0) { silent--; moving = false; while (queued > 0) { queued--; pushState(); } e.stopImmediatePropagation(); return; }
    while (stack.length && !alive(stack[stack.length - 1])) { stack.pop(); owe++; }   /* خطوتها لسّا بالتاريخ */
    var el = stack[stack.length - 1];
    if (!el) { if (owe > 0) { owe--; e.stopImmediatePropagation(); if (owe > 0 && !owT) owT = setTimeout(flush, 150); } return; }   /* الرجوع شال خطوة نافذة مسكّرة */
    if (owe > 0 && !owT) owT = setTimeout(flush, 150);
    e.stopImmediatePropagation();
    /* ملفّ داخلي (مثلاً ملفّ المورّد) ⇐ رجوع لخطوة جوّا النافذة وبتضلّ مفتوحة */
    if (typeof el._gmtBack === 'function' && el._gmtBack() === true) { try { history.pushState({ gmtModal: stack.length }, ''); } catch (_) {} return; }
    stack.pop();
    closeEl(el);
  }, true);
  /* (seq B1266 · t_inbound) نافذة بتنشال وبتنحطّ بدالها بنفس اللحظة (open() بيشيل القديمة ويحطّ الجديدة) ⇐ كان history.back() للقديمة
     ثمّ pushState للجديدة ⇐ التاريخ بيخرب ورجوع تاني بيطلّعك من الصفحة. هلّق: بنفس الدفعة ⇐ الجديدة بتاخد خطوة القديمة بلا لمس التاريخ */
  function batch(ms) {
    var rem = [], add = [];
    ms.forEach(function (m) {
      [].forEach.call(m.removedNodes || [], function (n) { if (isModal(n) && !n.__gmtBackClosing && stack.indexOf(n) >= 0 && !n.isConnected) rem.push(n); });
      [].forEach.call(m.addedNodes || [], function (n) { if (isModal(n) && n.isConnected && stack.indexOf(n) < 0 && (!isStatic(n) || shown(n))) add.push(n); });   /* (B · CRIT-F06) نافذة ثابتة انضافت مخفيّة كانت تنحسب مفتوحة ⇒ أوّل رجوع بيضيع. بتندخل لمّا تظهر (watchStatic) */
    });
    while (rem.length && add.length) { var o = rem.shift(), nw = add.shift(), i = stack.indexOf(o); if (i >= 0) { nw.__gmtBackClosing = false; stack[i] = nw; } else push(nw); }
    rem.forEach(gone); add.forEach(push);
  }
  new MutationObserver(batch).observe(doc.documentElement, { childList: true, subtree: false });
  function watchBody() { if (!doc.body) return setTimeout(watchBody, 50); new MutationObserver(batch).observe(doc.body, { childList: true }); }
  watchBody();
  /* النوافذ الثابتة: نراقب إظهارها/إخفاءها (class · style · hidden) */
  function watchStatic() {
    if (!doc.body) return setTimeout(watchStatic, 50);
    /* (ORD-D10 · t_rcpt_batch) نافذة ثابتة بتنخفى وتانية بتنظهر بنفس اللحظة (إيصالات الشحن: القائمة ⇐ شاشة الشحن) ⇒ الجديدة بتاخد
       خطوة القديمة بلا لمس التاريخ — كان history.back() للقديمة بيوصل بعد pushState للجديدة فبيشيل خطوتها ⇒ رجوع تاني بيطلّع من الصفحة */
    new MutationObserver(function (ms) {
      var seen = [], hide = [], show = [];
      ms.forEach(function (m) { var t = m.target; if (t && t.nodeType === 1 && isStatic(t) && seen.indexOf(t) < 0) seen.push(t); });
      seen.forEach(function (el) { var v = shown(el), was = stack.indexOf(el) >= 0;
        if (v && !was) show.push(el); else if (!v && was && !el.__gmtBackClosing) hide.push(el); });
      while (hide.length && show.length) { var o = hide.shift(), nw = show.shift(), i = stack.indexOf(o); nw.__gmtBackClosing = false; if (i >= 0) stack[i] = nw; else push(nw); }
      hide.forEach(gone); show.forEach(push);
    }).observe(doc.body, { attributes: true, subtree: true, attributeFilter: ['class', 'style', 'hidden'] });
  }
  watchStatic();
  g.GMTBack = { back: back, page: page, _stack: stack, CLOSE: CLOSE, isStatic: isStatic, _state: function () { return { owe: owe, moving: moving, queued: queued, silent: silent }; } };
})(typeof window !== 'undefined' ? window : globalThis);
