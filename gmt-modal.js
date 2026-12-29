/* ═══════════════════════════════════════════════════════════════════════════
   gmt-modal.js — GMTModal «نافذة المحتوى الموحّدة» (SH-D04 مرحلة a · الدراسة docs/studies/SH-D04.md)
   تحلّ ما بين ٨٨ نافذة يدويّة (position:fixed;inset:0) بنفس العقد: رأس ثابت · جسم يتمرّر · تذييل ثابت (الزرّ ما بينقصّ على الهاتف) ·
   Esc + نقر الخلفية + رجوع الهاتف (data-gmt-modal) · تركيز أوّل حقل · منع تمرير الخلفية · تكديس · RTL.
   ما بيستبدل GMTUI.modal (حوار صغير) ولا GMTAsk (تأكيد) — طبقات مختلفة.

     const m = GMTModal.open({ title, body, footer, size:'sm|md|lg|full', onBack, onClose, dismissible:true, id });
       body   = نصّ HTML | عنصر           footer = نصّ HTML | عنصر | [{ text, kind:'primary|danger|ghost', onClick(m), keepOpen }]
       ⇒ { el, box, head, body, footer, close(reason), setTitle(t), setBody(b), setFooter(f) }
     GMTModal.closeAll() · GMTModal.count()
   bare:true ⇒ بلا رأس/تذييل/خلفية بيضاء (للنوافذ القديمة اللي عندها رأسها وتذييلها جوّا المحتوى): بس تغطية + تمرير + Esc/خلفية/رجوع + تكديس.
   onBack: يُستدعى بدل الإغلاق عند Esc/رجوع الهاتف (لنافذة بخطوات)؛ يرجّع false ⇒ يُغلق.
   بلا اعتماد على gmt-core.js. نصوص العنوان تُهرَّب (textContent)؛ body/footer النصّية HTML يتحمّل مسؤوليتها المستدعي.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTModal) return;
  var doc = g.document, stack = [], seq = 0;
  var SIZES = { sm: '380px', md: '520px', lg: '760px', full: '100vw' };
  var STYLE_ID = 'gmt-modal-style';

  function css() {
    if (doc.getElementById(STYLE_ID)) return;
    var s = doc.createElement('style'); s.id = STYLE_ID;
    s.textContent =
      'body.gmt-modal-open{overflow:hidden}' +
      /* (PUR-F48 · 22 ك1) رسائل الصفحات وشاشة «جارٍ…» طبقتها 90–9999 ⇒ كانت تطلع **ورا** النافذة (99000) وما بتنشاف. طول ما في نافذة مفتوحة ⇒ فوقها */
      /* (PUR-F48) .gmt-modal-bg مستعمل بلوحة نقطة البيع (شاشة «جارٍ…») و«فحص صحّة القاعدة» وما كان إله تعريف بأيّ مكان ⇒ كان ينكتب أسفل الصفحة */
      '.gmt-modal-bg{position:fixed;inset:0;z-index:9500;background:rgba(15,18,25,.6);display:flex;align-items:center;justify-content:center;padding:12px;direction:rtl}' +
      '.gmt-modal-bg>.gmt-card,.gmt-modal-bg>.gmt-modal{background:#fff;color:#0f172a;border-radius:16px;box-shadow:0 20px 50px rgba(0,0,0,.3);max-height:calc(100vh - 24px);overflow:auto}' +
      '.gmt-modal-bg>.gmt-card{padding:18px 20px}.gmt-modal-bg>.gmt-modal{width:100%}' +
      'body.gmt-modal-open :is(#toast-box,#toast-wrap,#toast-container,#admin-toast,#toast){z-index:2147481000!important}' +
      'body.gmt-modal-open :is(#loading-overlay,.gmt-modal-bg[style*="9800"]){z-index:99900!important}' +
      '.gmt-modal-ov{position:fixed;inset:0;z-index:99000;background:rgba(15,18,25,.6);display:flex;align-items:center;justify-content:center;padding:12px;direction:rtl;font-family:inherit}' +
      '.gmt-modal-box{background:#fff;color:#0f172a;border-radius:16px;width:100%;display:flex;flex-direction:column;max-height:calc(100dvh - 24px);max-height:calc(100vh - 24px);overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.35)}' +
      '@supports (height:100dvh){.gmt-modal-box{max-height:calc(100dvh - 24px)}}' +
      '.gmt-modal-full .gmt-modal-box{max-width:100vw;max-height:100dvh;height:100dvh;border-radius:0}.gmt-modal-full{padding:0}' +
      '.gmt-modal-head{position:sticky;top:0;display:flex;align-items:center;gap:8px;padding:11px 14px;background:#0f1219;color:#fff;border-bottom:3px solid #D5001C;flex:0 0 auto}' +
      '.gmt-modal-title{flex:1;min-width:0;font-weight:900;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.gmt-modal-x{border:0;background:transparent;color:#fff;font-size:20px;line-height:1;cursor:pointer;padding:2px 6px;font-family:inherit}' +
      '.gmt-modal-body{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;padding:12px 14px;-webkit-overflow-scrolling:touch}' +
      '.gmt-modal-foot{position:sticky;bottom:0;flex:0 0 auto;display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-start;padding:10px 14px;padding-bottom:calc(10px + env(safe-area-inset-bottom));background:#fff;border-top:1px solid #e2e8f0}' +
      '.gmt-modal-foot:empty{display:none}' +
      '.gmt-modal-bare .gmt-modal-box{background:transparent;box-shadow:none;border-radius:0;overflow:auto;overscroll-behavior:contain}.gmt-modal-bare .gmt-modal-body{padding:0;overflow:visible;flex:0 0 auto}' +
      /* (seq 2821) نافذة bare أضيق من الشاشة كانت تلزق عاليمين ⇐ بالنصّ. ‎:where‎ = بلا وزن، فأيّ نافذة حاطّة هامشها بيضلّ */
      ':where(.gmt-modal-bare .gmt-modal-body)>:where(*){margin-inline:auto}' +
      '.gmt-modal-btn{border:1.5px solid #cbd5e1;background:#f8fafc;color:#0f172a;border-radius:10px;padding:9px 16px;font-weight:800;font-size:14px;cursor:pointer;font-family:inherit;min-height:40px}' +
      '.gmt-modal-btn.primary{background:#D5001C;border-color:#D5001C;color:#fff}.gmt-modal-btn.danger{background:#b91c1c;border-color:#b91c1c;color:#fff}.gmt-modal-btn.ghost{background:transparent}';
    doc.head.appendChild(s);
  }
  function put(host, v) {
    host.textContent = '';
    if (v == null || v === '') return;
    if (typeof v === 'string') host.innerHTML = v; else if (v.nodeType) host.appendChild(v);
  }
  function putFooter(host, f, m) {
    host.textContent = '';
    if (Array.isArray(f)) {
      f.forEach(function (b) {
        var el = doc.createElement('button'); el.type = 'button'; el.className = 'gmt-modal-btn ' + (b.kind || '');
        el.textContent = b.text || ''; if (b.id) el.id = b.id;
        el.addEventListener('click', function () { var r; try { if (b.onClick) r = b.onClick(m); } catch (e) { try { console.warn('[GMTModal]', e); } catch (_) {} } if (!b.keepOpen && r !== false) m.close('button'); });
        host.appendChild(el);
      });
    } else put(host, f);
  }
  function top() { return stack[stack.length - 1] || null; }
  /* (seq 2586) Esc والتركيز برّا النافذة (كبس على نصّ، أو إعادة رسم رجّعت التركيز للصفحة) ⇒ بتسكّر اللي فوق كمان.
     ضغطة حقيقية بس (gmt-back بيبعت Escape مصطنع لنوافذ قديمة) · وإذا في شي تاني فوقها (سؤال · نافذة قديمة) ما منلمسها */
  doc.addEventListener('keydown', function (e) {
    var m = top(); if (e.key !== 'Escape' || !e.isTrusted || e.defaultPrevented || !m || !m._esc) return;
    var at = doc.elementFromPoint(g.innerWidth / 2, g.innerHeight / 2);
    if (at && m.el.contains(at)) m._esc();
  });
  function sync() { try { doc.body.classList.toggle('gmt-modal-open', stack.length > 0); } catch (_) {} if (stack.length) watch(); else unwatch(); }

  /* (SH-D04 · 22 ك1) «آخر نافذة انفتحت = فوق»: نوافذ الصفحات القديمة طبقتها 130–9700 ⇒ لو انفتحت **من جوّا** GMTModal (99000) كانت تطلع وراها.
     طول ما في GMTModal مفتوحة منراقب: نافذة ([data-gmt-modal] أو .modal-overlay) ظهرت بعدها ⇒ طبقتها فوق، وGMTModal تالية فوقها كمان.
     اللي كانت مفتوحة قبل (تحتها) ما بتنلمس · عند إغلاق الكلّ أو إخفاء النافذة بترجع طبقتها الأصلية · GMTAsk والرسائل أعلى دايماً. */
  var SEL = '[data-gmt-modal],.modal-overlay', BASE = 99000, zTop = BASE, raised = [], under = [], mo = null;
  function shown(el) { var c = g.getComputedStyle(el); return c.display !== 'none' && c.visibility !== 'hidden' && c.position === 'fixed'; }
  function isRaised(el) { return raised.some(function (r) { return r.el === el; }); }
  function lower(r) { if (r.v) r.el.style.setProperty('z-index', r.v, r.p); else r.el.style.removeProperty('z-index'); }
  function check(el) {
    if (!el || el.nodeType !== 1 || !el.matches(SEL) || el.classList.contains('gmt-modal-ov')) return;
    if (!shown(el)) { under = under.filter(function (x) { return x !== el; }); raised = raised.filter(function (r) { if (r.el !== el) return true; lower(r); return false; }); return; }
    if (under.indexOf(el) >= 0 || isRaised(el) || (parseInt(g.getComputedStyle(el).zIndex, 10) || 0) > zTop || zTop > BASE + 700) return;
    raised.push({ el: el, v: el.style.getPropertyValue('z-index'), p: el.style.getPropertyPriority('z-index') });
    el.style.setProperty('z-index', String(++zTop), 'important');
  }
  function beforeOpen(ov) {   /* اللي ظاهر هلّق بيضلّ تحت النافذة الجديدة */
    try { [].forEach.call(doc.querySelectorAll(SEL), function (el) { if (!el.classList.contains('gmt-modal-ov') && !isRaised(el) && under.indexOf(el) < 0 && shown(el)) under.push(el); }); } catch (_) {}
    if (zTop > BASE) ov.style.zIndex = String(++zTop);
  }
  function watch() {
    if (mo || !g.MutationObserver) return;
    mo = new g.MutationObserver(function (ms) { try { ms.forEach(function (x) { if (x.type === 'childList') [].forEach.call(x.addedNodes, check); else check(x.target); }); } catch (_) {} });
    mo.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
  }
  function unwatch() { if (mo) { mo.disconnect(); mo = null; } raised.forEach(lower); raised = []; under = []; zTop = BASE; }

  function open(o) {
    o = o || {}; css();
    /* (SH-F23 · 22 ك1) نفس النافذة (نفس id) مفتوحة أصلاً ⇒ الجديدة بتاخد محلّها. كانت تتكدّس فوقها: لوحة «الحساب والتسويات» بتنرسم من جديد بعد كلّ
       دفع/عكس/تغيير موظّف ⇒ لمّا تسكّرها بتطلع تحتها نسخة بأرقام قديمة. مكان التمرير والتركيز بينتقلوا للجديدة. */
    var old = o.id ? stack.filter(function (z) { return z.el.id === o.id; })[0] : null, keep = null;
    if (old) { keep = { ov: old.el.scrollTop, box: old.box.scrollTop, body: old.body.scrollTop, prev: old._prev }; old.close('replaced'); }
    var ov = doc.createElement('div'); ov.className = 'gmt-modal-ov' + (o.size === 'full' ? ' gmt-modal-full' : '') + (o.bare ? ' gmt-modal-bare' : '');
    ov.setAttribute('data-gmt-modal', 'static'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.id = o.id || ('gmt-modal-' + (++seq));
    var box = doc.createElement('div'); box.className = 'gmt-modal-box'; box.style.maxWidth = SIZES[o.size] || (o.bare ? 'none' : SIZES.md);
    var head = doc.createElement('div'); head.className = 'gmt-modal-head';
    var title = doc.createElement('span'); title.className = 'gmt-modal-title'; title.textContent = o.title || '';
    var x = doc.createElement('button'); x.type = 'button'; x.className = 'gmt-modal-x'; x.setAttribute('aria-label', 'إغلاق'); x.setAttribute('data-gmt-modal-x', '1'); x.textContent = '✕';
    head.appendChild(title); if (o.dismissible !== false) head.appendChild(x);
    var body = doc.createElement('div'); body.className = 'gmt-modal-body'; put(body, o.body);
    var foot = doc.createElement('div'); foot.className = 'gmt-modal-foot';
    if (!o.bare) box.appendChild(head); box.appendChild(body); if (!o.bare) box.appendChild(foot); ov.appendChild(box);
    var closed = false, m = { el: ov, box: box, head: head, body: body, footer: foot };
    m.close = function (reason) {
      if (closed) return; closed = true;
      var i = stack.indexOf(m); if (i >= 0) stack.splice(i, 1);
      try { ov.remove(); } catch (_) {} sync();
      try { if (m._prev && m._prev.focus && doc.contains(m._prev)) m._prev.focus(); } catch (_) {}
      try { if (typeof o.onClose === 'function') o.onClose(reason || 'api', m); } catch (e) { try { console.warn('[GMTModal]', e); } catch (_) {} }
    };
    m.setTitle = function (t) { title.textContent = t || ''; };
    m.setBody = function (b) { put(body, b); };
    m.setFooter = function (f) { putFooter(foot, f, m); };
    /* رجوع/Esc: onBack أوّلاً (نافذة بخطوات) وإلا إغلاق — dismissible:false ⇒ لا Esc ولا خلفية ولا رجوع */
    function back(reason) {
      if (typeof o.onBack === 'function' && !m._asked) { var r; try { r = o.onBack(m); } catch (_) {} if (r !== false) return; }
      m._asked = false;
      if (o.dismissible !== false) m.close(reason);
    }
    /* (SH-F21) زرّ رجوع الهاتف بيبعت 'back' (gmt-back.js) ⇒ dismissible:false بترفض · النداء من الكود (بعد الحفظ · استبدال نافذة قديمة) ⇒ بيسكّر فعلاً —
       كان يرفض الاتنين فتضلّ «إغلاق اليوم» مفتوحة بعد التأكيد والنوافذ تتكدّس فوق بعضها */
    ov._gmtClose = function (why) { if (o.dismissible === false && why !== 'back') m.close('api'); else back('back'); };
    ov.__gmtM = m;
    /* رجوع الهاتف بنافذة فيها خطوات: true ⇒ ضلّت مفتوحة وgmt-back بيرجّع خطوة التاريخ (بلاها الرجوع التاني كان يطلّع من الصفحة) */
    ov._gmtBack = function () { if (typeof o.onBack !== 'function') return false; var r; try { r = o.onBack(m); } catch (_) {} if (r !== false) return true; m._asked = true; return false; };
    x.addEventListener('click', function () { m.close('x'); });
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) ov.__down = true; else ov.__down = false; });
    ov.addEventListener('click', function (e) { if (e.target === ov && ov.__down) back('backdrop'); });
    m._esc = function () { back('esc'); };
    /* (seq 2821 «لمّا مرّر بالماوس لتحت فيها تعليق») البكرة فوق الراس أو الأزرار أو الفراغ حوالين النافذة ⇐ بتحرّك محتواها */
    ov.addEventListener('wheel', function (e) {
      if (e.ctrlKey || e.defaultPrevented || !e.deltaY || top() !== m) return;
      var can = function (n) { return n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY); };
      for (var n = e.target; n && n !== ov; n = n.parentElement) if (can(n) || n.tagName === 'IFRAME') return;
      var best = null; [].forEach.call(ov.querySelectorAll('div,section,ul,table,form,main'), function (x) { if (can(x) && (!best || x.clientHeight > best.clientHeight)) best = x; });
      if (best) best.scrollTop += e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * best.clientHeight : e.deltaY;
    }, { passive: true });
    ov.addEventListener('keydown', function (e) { if (e.key === 'Escape' && top() === m) { e.stopPropagation(); back('esc'); } });
    putFooter(foot, o.footer, m);
    m._prev = keep ? keep.prev : doc.activeElement; beforeOpen(ov); stack.push(m); doc.body.appendChild(ov); sync();
    if (keep) setTimeout(function () { ov.scrollTop = keep.ov; box.scrollTop = keep.box; body.scrollTop = keep.body; }, 0);
    setTimeout(function () {
      if (keep) return;   /* إعادة رسم ⇒ ما منسحب المستخدم لأوّل خانة */
      try { var f = body.querySelector('[autofocus],input:not([type=hidden]),textarea,select') || foot.querySelector('.primary') || x; if (f && f.focus) f.focus(); } catch (_) {}
    }, 30);
    return m;
  }
  g.GMTModal = {
    open: open,
    closeAll: function () { stack.slice().reverse().forEach(function (m) { m.close('all'); }); },
    count: function () { return stack.length; },
    top: top,
    /* (SH-F21) النافذة اللي فيها العنصر — لأزرار onclick بالنصّ: `onclick="GMTModal.of(this).close()"`. متغيّر محلّي (_gmtM_…) بـonclick ما بينشاف ⇒ زرّ ميّت */
    of: function (el) { var o = el && el.closest && el.closest('.gmt-modal-ov'); return (o && o.__gmtM) || { close: function () {} }; },
  };
  try { css(); } catch (_) {}   /* (PUR-F48) الطبقات و.gmt-modal-bg لازم يكونوا جاهزين قبل أوّل نافذة */
})(typeof window !== 'undefined' ? window : this);
