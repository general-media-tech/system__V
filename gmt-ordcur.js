/* ═══════════════════════════════════════════════════════════════════════════
   gmt-ordcur.js — عملة الأوردر: ليرة أو دولار (ORD-F51 · PRT-F23 · المالك 22 ك1 2026)
   «الاوردر انا فيني احطه في السوري وفيني احطه بالدولار … لما براسل الزبون ممكن اراسله دولار ممكن سوري … ملصقات الشحن تلقائيا بالسوري
    الا اذا انا حددت … خيارين قبل الطباعة ولكن التلقائي هو بالسوري دوما»
   • الحساب والتخزين بالدولار متل ما هو (price / collect_amount) — هون إدخال وعرض وطباعة بس.
   • أوردر انكتب بالليرة ⇒ سطر بملاحظاته «💱 بالليرة على سعر 140» ⇒ بيضلّ مبلغه ثابت ولو تغيّر السعر بعدين. السطر ما بينطبع للزبون.
   GMTOrdCur.syp(o, usd) · txt(o, usd, 'syp'|'usd') · msgCur(o) · ask(o, 'اطبع') ⇒ 'syp'|'usd'|null · attach(input) · noteFor(input) · mergeNote(notes, input)
   ═══════════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTOrdCur) return;
  var doc = g.document, LS = 'gmt_ord_entry_cur', RE = /^\s*💱 بالليرة على سعر ([\d.]+)\s*$/m, ST = {};
  var num = function (v) { return Number(String(v == null ? '' : v).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/[^\d.]/g, '')) || 0; };
  function rate() { return Number(g.GMTFx && g.GMTFx.rate && g.GMTFx.rate()) || Number(g.GMT_DEFAULT_RATE) || 0; }
  function noteRate(o) { var m = RE.exec(String(o && o.notes || '')); return m ? Number(m[1]) || 0 : 0; }
  /* المبلغ بالدولار محفوظ بسنتين ⇒ ممكن يرجع بالليرة ناقص/زايد ١ ⇒ منرجّعه لأقرب ٥ إذا الفرق ليرة وحدة */
  function syp(o, usd) { var r = noteRate(o) || rate(), x = Math.round((Number(usd) || 0) * r), n = Math.round(x / 5) * 5; return Math.abs(x - n) <= 1 ? n : x; }
  function txt(o, usd, cur) { return cur === 'syp' && (noteRate(o) || rate()) > 0 ? syp(o, usd).toLocaleString('en-US') + ' S.P' : '$' + (Math.round((Number(usd) || 0) * 100) / 100).toLocaleString('en-US'); }
  function msgCur(o) { return noteRate(o) ? 'syp' : (g.GMTFx && g.GMTFx.disp ? g.GMTFx.disp() : 'usd'); }
  /* خيارين قبل الطباعة/الإرسال — الأوّل هو التلقائي. usd=0 ⇒ ما في مبلغ ⇒ بلا سؤال */
  function ask(o, verb, usd, first) {
    first = first || 'syp'; if (!(Number(usd) > 0) && o) return Promise.resolve(first);
    var c = { syp: { k: 'syp', t: verb + ' بالليرة' + (o ? ' — ' + txt(o, usd, 'syp') : ''), pri: first === 'syp' ? 1 : 0 }, usd: { k: 'usd', t: verb + ' بالدولار' + (o ? ' — ' + txt(o, usd, 'usd') : ''), pri: first === 'usd' ? 1 : 0 } };
    if (!(g.GMTAsk && g.GMTAsk.choose)) return Promise.resolve(first);
    return g.GMTAsk.choose('المبلغ بأيّ عملة؟', { title: '💱 ' + verb, cancelText: 'رجوع', choices: first === 'syp' ? [c.syp, c.usd] : [c.usd, c.syp] });
  }

  /* ── خانة الإدخال: زرّ $ / S.P فوق خانة السعر · بالليرة بتطلع خانة ليرة وبتعبّي الدولار لحالها ── */
  function attach(id) {
    var inp = doc.getElementById(id); if (!inp || ST[id]) return; var s = ST[id] = { cur: 'usd', el: null, typed: '' };
    var box = doc.createElement('div'); box.setAttribute('data-ordcur', id); box.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:4px 0';
    box.innerHTML = '<span role="group" aria-label="عملة الإدخال" style="display:inline-flex;border:1px solid #cbd5e1;border-radius:999px;overflow:hidden;background:#fff"><button type="button" data-c="usd">$ دولار</button><button type="button" data-c="syp">S.P ليرة</button></span>' +
      '<input type="text" inputmode="numeric" autocomplete="off" data-syp aria-label="قيمة الطلب بالليرة" placeholder="قيمة الطلب بالليرة" style="display:none;flex:1 1 150px;min-width:0;padding:12px;border:1px solid #fecaca;border-radius:12px;font:inherit;font-weight:900;font-size:14px"><span data-h style="font-size:11px;font-weight:800;color:#475569;flex:1 1 100%"></span>';
    inp.parentNode.insertBefore(box, inp); var sy = box.querySelector('[data-syp]'), h = box.querySelector('[data-h]'); s.el = sy;
    function hint() { var r = s.rate || rate(); h.textContent = s.cur !== 'syp' ? '' : !r ? '⚠ سعر الصرف مو جاهز — اكتب بالدولار' : 'السعر 1$ = ' + r + (num(inp.value) ? ' · بينحفظ $' + num(inp.value) + ' = ' + syp({ notes: '💱 بالليرة على سعر ' + r }, num(inp.value)).toLocaleString('en-US') + ' S.P مع الأجور' : ''); }
    function paint() {
      box.querySelectorAll('[data-c]').forEach(function (b) { var on = b.getAttribute('data-c') === s.cur; b.setAttribute('aria-pressed', on); b.style.cssText = 'border:0;padding:8px 13px;min-height:36px;font:inherit;font-size:12px;font-weight:900;cursor:pointer;' + (on ? 'background:#D5001C;color:#fff' : 'background:#fff;color:#0f1219'); });
      sy.style.display = s.cur === 'syp' ? '' : 'none'; hint();
    }
    s.set = function (cur, r) { s.cur = cur === 'syp' ? 'syp' : 'usd'; s.rate = s.cur === 'syp' ? (r || rate()) : 0; if (s.cur === 'syp') { var v = num(inp.value); sy.value = v ? syp({ notes: '💱 بالليرة على سعر ' + s.rate }, v).toLocaleString('en-US') : ''; } paint(); };
    s.fire = function (t) { inp.dispatchEvent(new Event(t, { bubbles: true })); };
    box.addEventListener('click', function (e) { var b = e.target.closest('[data-c]'); if (!b) return; s.set(b.getAttribute('data-c')); try { localStorage.setItem(LS, s.cur); } catch (_) {} (s.cur === 'syp' ? sy : inp).focus(); });
    sy.addEventListener('input', function () { var v = num(sy.value); if (!s.rate) s.rate = rate(); if (!s.rate) return hint(); sy.value = v ? v.toLocaleString('en-US') : ''; inp.value = v ? Math.round(v / s.rate * 100) / 100 : ''; s.fire('input'); hint(); });
    sy.addEventListener('change', function () { s.fire('change'); hint(); });   /* الأجور بتنضاف هون متل الإدخال بالدولار */
    inp.addEventListener('input', function () { setTimeout(hint, 0); }); inp.addEventListener('change', function () { setTimeout(hint, 0); });
    s.hint = hint; paint();
  }
  /* عند فتح النافذة: إضافة ⇒ آخر عملة استعملتها على هالجهاز · تعديل ⇒ عملة الأوردر نفسه */
  function open(id, o) { attach(id); var s = ST[id]; if (!s) return; var r = noteRate(o), c = 'usd'; if (o) c = r ? 'syp' : 'usd'; else try { c = localStorage.getItem(LS) || 'usd'; } catch (_) {} s.set(c, r); if (!o) s.el.value = ''; s.hint(); }
  function noteFor(id) { var s = ST[id]; return s && s.cur === 'syp' && s.rate ? '💱 بالليرة على سعر ' + s.rate : ''; }
  function mergeNote(notes, id) { var L = String(notes || '').split('\n').filter(function (l) { return !RE.test(l); }), n = ST[id] ? noteFor(id) : (RE.exec(String(notes || '')) || [''])[0].trim(); if (n) L.push(n); return L.join('\n').trim(); }

  g.GMTOrdCur = { RE: RE, rate: rate, noteRate: noteRate, syp: syp, txt: txt, msgCur: msgCur, ask: ask, attach: attach, open: open, noteFor: noteFor, mergeNote: mergeNote };
})(window);
