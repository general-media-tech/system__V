/* (TASK-0355 · المالك seq 534–538) «اعمل فاتورة تسوية ولكن لا تحذف القديم قبل ما نراجع الفرق والنقص» — «اشتغل على فاتورة المطابقة»
   مطابقة الجرد: مسودة جردٍ محفوظة في stock_counts (details.status = draft) ⇐ مراجعة سطراً سطراً (صورة الجرد · المنتج · المحلّ · المستودع ·
   الفعلي · النظام الحيّ · الفرق) ⇐ تعديل العدد/الربط/الاستثناء وحفظ المسودة ⇐ «اعتماد» وحده يكتب المخزون: فاتورة تسوية من الجرد عبر
   GMTStock.rebuild (الكمّية المطلقة · الفرق من قراءةٍ حيّة لحظة الاعتماد) بالكلمة السيادية، ثمّ تُختم المسودة «طُبّقت» بأرقام الفواتير.
   لا شيء يُكتب على المخزون قبل الاعتماد.
   (TASK-A0574 · المالك seq 972 «نظام جرد قويّ في نقطة البيع … ترسل للإدارة، والإدارة إمّا بتعمل تسوية أو تراجعني — ما بتتنقص مباشرة»)
   • جرد نقطة البيع يصل هنا «📥 بانتظار المراجعة» (details.status = submitted · source = pos) ⇐ «✅ اعتماد التسوية» أو «↩️ إرجاع للفرع» بملاحظة.
   • لكلّ سطرٍ من نقطة البيع «sys_at» = المسجّل لحظة العدّ ⇐ الفرق = الفعلي − sys_at، والتسوية تطبّق **الفرق** على الكمّية الحيّة لحظة الاعتماد
     (بيعٌ/نقلٌ بين العدّ والاعتماد لا يُمحى — كانت الكمّية تُكتب «= الفعلي» فيعود المباع).
   • جرد نقطة البيع جزئيّ ⇒ «تصفير الفرع» غير مؤشَّر افتراضياً (كان يصفّر كلّ ما لم يُعدّ). */
(function (global) {
  'use strict';
  var doc = global.document;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* (ADJ-F03 · P17) رقم صحيح بس: «12abc» أو «-3» أو «2.5» ما بينقروا «12» بصمت */
  function num(v) { if (v === '' || v == null) return null; var t = String(v).trim().replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }); return /^\d{1,6}$/.test(t) ? parseInt(t, 10) : null; }
  function css() {
    if (doc.getElementById('gmt-rc-css')) return;
    var s = doc.createElement('style'); s.id = 'gmt-rc-css';
    s.textContent =
      '#gmt-rc{position:fixed;inset:0;z-index:2147483000;background:#f3f4f6;display:flex;flex-direction:column;direction:rtl;font-family:Cairo,Tajawal,system-ui,sans-serif;color:#0f1219}' +
      '#gmt-rc .top{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 12px;background:#fff;border-bottom:1px solid #e5e7eb}' +
      '#gmt-rc .top b{font-size:15px}#gmt-rc button{font-family:inherit;font-weight:800;border-radius:9px;border:1.5px solid #d1d5db;background:#fff;padding:6px 10px;cursor:pointer;font-size:12.5px}' +
      '#gmt-rc button.p{background:#1d4ed8;border-color:#1d4ed8;color:#fff}#gmt-rc button.g{background:#047857;border-color:#047857;color:#fff}' +
      '#gmt-rc select,#gmt-rc input{font-family:inherit;font-size:12.5px;border:1.5px solid #d1d5db;border-radius:8px;padding:5px 7px;background:#fff;min-width:0}' +
      '#gmt-rc .sum{display:flex;flex-wrap:wrap;gap:6px;padding:8px 12px;background:#fff;border-bottom:1px solid #e5e7eb;font-size:12px}' +
      '#gmt-rc .chip{padding:3px 9px;border-radius:999px;background:#f3f4f6;font-weight:800}#gmt-rc .chip.r{background:#fee2e2;color:#b91c1c}#gmt-rc .chip.b{background:#dbeafe;color:#1d4ed8}#gmt-rc .chip.k{background:#dcfce7;color:#047857}' +
      '#gmt-rc .body{flex:1;overflow:auto;padding:8px 10px 90px}' +
      '#gmt-rc .row{display:grid;grid-template-columns:26px 96px minmax(0,1.4fr) minmax(0,1.6fr) 54px 54px 66px 54px 58px;gap:8px;align-items:center;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:8px;margin-bottom:6px}' +
      '#gmt-rc .row.off{opacity:.55}#gmt-rc .row.hd{background:transparent;border:0;font-size:11px;font-weight:800;color:#6b7280;padding:2px 8px;margin:0}' +
      '#gmt-rc .ph{display:flex;gap:3px;flex-wrap:wrap}#gmt-rc .ph img{width:44px;height:44px;object-fit:cover;border-radius:7px;border:1px solid #e5e7eb;cursor:zoom-in;background:#f9fafb}' +
      '#gmt-rc .ph .pg{font-size:10px;font-weight:800;color:#1d4ed8;background:#eff6ff;border-radius:6px;padding:2px 5px;cursor:zoom-in}' +
      '#gmt-rc .lbl{font-size:12.5px;font-weight:800;line-height:1.35}#gmt-rc .note{font-size:11px;color:#92400e;margin-top:2px;line-height:1.35}' +
      '#gmt-rc .pr{font-size:12px}#gmt-rc .pr .nm{font-weight:800}#gmt-rc .pr .nm.none{color:#b91c1c}#gmt-rc .pr input{width:100%;margin-top:3px}' +
      '#gmt-rc .n{text-align:center;font-weight:800;font-size:13px}#gmt-rc .n small{display:block;font-size:10px;color:#6b7280;font-weight:700}' +
      '#gmt-rc .act input{width:100%;text-align:center;font-weight:900}#gmt-rc .d{text-align:center;font-weight:900;font-size:14px;border-radius:8px;padding:4px 0}' +
      '#gmt-rc .d.m{background:#fee2e2;color:#b91c1c}#gmt-rc .d.p{background:#dbeafe;color:#1d4ed8}#gmt-rc .d.z{background:#dcfce7;color:#047857}' +
      '#gmt-rc .foot{position:fixed;left:0;right:0;bottom:0;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;padding:10px 12px;background:#fff;border-top:1px solid #e5e7eb;z-index:2}' +
      '#gmt-rc .msg{font-size:12px;font-weight:800;color:#374151}#gmt-rc[aria-busy=true] .foot button,#gmt-rc[aria-busy=true] .top button{opacity:.55;cursor:progress}' +
      '#gmt-rc details.lg{font-size:11.5px}#gmt-rc details.lg summary{cursor:pointer;font-weight:800}#gmt-rc details.lg div{color:#374151;padding:1px 0}' +
      '#gmt-rc-lb{position:fixed;inset:0;z-index:2147483100;background:rgba(0,0,0,.85);display:flex;align-items:center;justify-content:center;cursor:zoom-out}#gmt-rc-lb img{max-width:96vw;max-height:94vh;border-radius:8px;background:#fff}' +
      '@media (max-width:820px){#gmt-rc .row{grid-template-columns:repeat(5,minmax(0,1fr));grid-auto-rows:auto;row-gap:6px}#gmt-rc .row.hd{display:none}' +
      '#gmt-rc .row>input[data-inc]{grid-column:1/2;justify-self:start}#gmt-rc .ph{grid-column:2/6}#gmt-rc .cnt{grid-column:1/6}#gmt-rc .pr{grid-column:1/6}#gmt-rc .top input[data-q]{flex:1 1 100%;width:auto!important}}';
    doc.head.appendChild(s);
  }
  function close() { var o = doc.getElementById('gmt-rc'); if (o) o.remove(); }
  var ST_LBL = { applied: '✅ طُبّقت', submitted: '📥 بانتظار المراجعة', returned: '↩️ أُرجعت للفرع', resubmitted: '🔁 أُعيد إرسالها', draft: '📝 مسودة' };
  function snd(k) { try { if (global.GMTSound && GMTSound.cue) GMTSound.cue(k); } catch (_) {} }   /* (OWN-12#13) أصوات الجرد */

  /* (INV-D06d · seq A1387 — موافقة المالك ١٦ ك١) عجز التسوية فوق العتبة ⇒ نافذة «شو السبب؟» (بلا إلزام · العتبة من gmt_settings.inv_deficit_alert {qty,usd} · غيابها ⇒ لا نافذة) */
  function deficitOver(items, th, costOf) {
    var qty = 0, usd = 0; th = th || {};
    (items || []).forEach(function (i) { var d = Number(i.diff != null ? i.diff : i.delta) || 0; if (d >= 0) return; qty += -d; var c = costOf ? Number(costOf(i)) || 0 : 0; if (c > 0) usd += -d * c; });
    var tq = Number(th.qty) || 0, tu = Number(th.usd) || 0;
    return { qty: qty, usd: Math.round(usd * 100) / 100, over: !!((tq > 0 && qty >= tq) || (tu > 0 && usd >= tu)) };
  }
  function lossList() { return global.GMTBalance && GMTBalance.LOSS ? GMTBalance.LOSS : null; }
  function ensureBalance() {
    if (lossList()) return Promise.resolve(true);
    return new Promise(function (res) {
      try { var ex = doc.querySelector('script[src*="gmt-balance.js"]'), sc = doc.createElement('script'); sc.src = ex ? ex.getAttribute('src') : 'gmt-balance.js'; sc.onload = function () { res(!!lossList()); }; sc.onerror = function () { res(false); }; doc.head.appendChild(sc); } catch (_) { res(false); }
    });
  }
  async function offerLossReason(ctx, sb, dNum, info, audit) {
    try {
      if (!info.over) return;
      if (!(await ensureBalance())) return;
      var mv = ((await sb('GET', '/rest/v1/stock_moves?ref_id=eq.' + encodeURIComponent(dNum) + '&delta=lt.0&select=id,item_name,delta')) || {}).data || [];
      if (!mv.length) return;
      var cl = ((await sb('GET', '/rest/v1/gmt_stock_loss_reasons?move_id=in.(' + mv.map(function (m) { return m.id; }).join(',') + ')&select=move_id')) || {}).data || [];
      var done = {}; cl.forEach(function (c) { done[c.move_id] = 1; });
      mv = mv.filter(function (m) { return !done[m.id]; });
      if (!mv.length) return;
      var old = doc.getElementById('gmt-rc-loss'); if (old) { if (old._gmtClose) old._gmtClose(); else old.remove(); }
var _gmtM_SH_D04i_9 = GMTModal.open({ bare: true, id: 'gmt-rc-loss' });
      var w = _gmtM_SH_D04i_9.el; w.id = 'gmt-rc-loss'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('data-gmt-modal', 'سبب العجز');
      /* GMTModal supplies the overlay wrapper. */
      var opts = lossList().map(function (x) { return '<option value="' + x[0] + '">' + x[1] + '</option>'; }).join('');
      _gmtM_SH_D04i_9.body.innerHTML = '<div style="background:#fff;border-radius:16px;max-width:420px;width:100%;padding:16px;direction:rtl;font-family:inherit">' +
        '<div style="display:flex;justify-content:space-between;align-items:center"><b>🔻 عجز ' + info.qty + ' قطعة' + (info.usd ? ' (≈' + info.usd + '$)' : '') + ' — شو السبب؟</b><button type="button" data-lx aria-label="إغلاق" style="border:0;background:none;font-size:18px;cursor:pointer">✕</button></div>' +
        '<div style="font-size:12px;color:#64748b;margin:6px 0">فاتورة العجز ' + dNum + ' · ' + mv.length + ' حركة بلا سبب</div>' +
        '<select data-lr style="width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:10px;margin:6px 0"><option value="">— السبب —</option>' + opts + '</select>' +
        '<input data-ln placeholder="ملاحظة (اختياري)" style="width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:10px;margin:6px 0">' +
        '<div data-lm style="font-size:12px;color:#b91c1c;min-height:16px"></div>' +
        '<div style="display:flex;gap:8px;margin-top:8px"><button type="button" data-ls style="flex:1;padding:10px;border:0;border-radius:10px;background:#0f172a;color:#fff;font-weight:800;cursor:pointer">💾 حفظ السبب</button><button type="button" data-lx style="padding:10px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;cursor:pointer">لاحقاً بالموازنة</button></div></div>';
      
      var closeW = function () { _gmtM_SH_D04i_9.close(); doc.removeEventListener('keydown', onKey, true); };
      var onKey = function (e) { if (e.key === 'Escape') closeW(); };
      doc.addEventListener('keydown', onKey, true);
      w.querySelectorAll('[data-lx]').forEach(function (b) { b.onclick = closeW; });
      w.querySelector('[data-ls]').onclick = async function () {
        var r = w.querySelector('[data-lr]').value, note = w.querySelector('[data-ln]').value.trim(), msg = w.querySelector('[data-lm]');
        if (!r) { msg.textContent = '⚠️ اختار السبب'; return; }
        try {
          var k = await sb('POST', '/rest/v1/rpc/gmt_stock_loss_classify', { p_ids: mv.map(function (m) { return m.id; }), p_reason: r, p_note: note || null, p_by: ctx.operator || 'الأدمن' });
          if (k && k.error) throw new Error(k.error);
          audit('stock_loss_classify', (GMTBalance.lossName ? GMTBalance.lossName(r) : r) + ' × ' + mv.length + (note ? ' — ' + note : ''));
          closeW();
        } catch (e) { msg.textContent = '❌ تعذّر الحفظ: ' + (e && e.message || e) + ' — التسوية تبقى مطبَّقة، صنّفها لاحقاً من الموازنة'; }
      };
    } catch (e) {   /* النافذة اختيارية — ما بتكسر الاعتماد، بس ما بتسكت (SH-F29) */
      var em = 'العجز انطبّق، بس نافذة «شو السبب؟» ما فتحت (' + (e && e.message || e) + ') — صنّفه من الموازنة ← العجز';
      try { if (window.GMTBug && GMTBug.log) GMTBug.log('error', em, { type: 'stock_write' }); } catch (_) {}
      try { if (typeof window.showToast === 'function') window.showToast('⚠️ ' + em, 'warning'); } catch (_) {}
    }
  }

  async function open(ctx) {
    ctx = ctx || {};
    css(); close();
    var sb = ctx.sb, bk = ctx.branchKey || 'haleb', bn = ctx.branchName || 'حلب';
    var root = doc.createElement('div'); root.id = 'gmt-rc'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('data-keep-fab', '1');
    root.innerHTML = '<div class="top"><button type="button" data-x aria-label="إغلاق">✕</button><b>🧾 مطابقة الجرد — فاتورة تسوية</b>' +
      '<select data-draft aria-label="المسودة"></select><span style="flex:1"></span>' +
      '<select data-f aria-label="الفلتر"><option value="all">الكلّ</option><option value="minus">نقص</option><option value="plus">زيادة</option><option value="eq">مطابق</option><option value="nocount">بلا عدد</option><option value="unlinked">غير مربوط بالجرد</option><option value="fix">يحتاج إصلاح</option><option value="off">مستثنى</option><option value="rest">في النظام ولم يُعدّ</option></select>' +
      '<input data-q type="search" placeholder="بحث…" style="width:150px"></div>' +
      '<div class="sum" data-sum></div><div class="body" data-body><div class="msg" style="padding:20px">⏳ جارٍ التحميل…</div></div>' +
      '<div class="foot"><span class="msg" data-msg></span><span style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button type="button" data-print>🖨️ فاتورة التسوية</button><button type="button" data-labels>🏷️ باركودات (العدد الكلّي)</button><button type="button" data-csv title="الفروق بملف Excel/CSV">⬇️ الفروق</button><button type="button" data-save>💾 حفظ المسودة</button>' +
      '<label style="font-size:12px;font-weight:800;display:flex;gap:4px;align-items:center" title="ما في النظام ولم يُعدّ يصير 0 — مع نسخة احتياط للرجوع"><input type="checkbox" data-zero checked> تصفير الفرع</label><button type="button" data-return hidden title="إرجاع الجرد لنقطة البيع بملاحظة — لا شيء يتغيّر في المخزون">↩️ إرجاع للفرع…</button><button type="button" data-reopen hidden title="الجرد مرجوع للفرع — كمّله إنت بدل ما تستنّى">🔓 إعادة فتح…</button><button type="button" class="g" data-apply>✅ اعتماد التسوية…</button><button type="button" data-revert hidden>↩️ استرجاع النسخة الاحتياطية…</button></span></div>' +
      '<datalist id="gmt-rc-dl"></datalist>';
    root.setAttribute('data-gmt-modal', '');   /* زرّ رجوع الهاتف بيسكّرها (الملحق «ح» ١ · seq B1117) — بالحفظ التلقائي تحت (safeClose) */
    doc.body.appendChild(root);
    var $ = function (s) { return root.querySelector(s); };
    var S = { rec: null, items: [], live: {}, rest: [], f: 'all', q: '', dirty: false };
    var prods = (typeof ctx.products === 'function' ? ctx.products() : ctx.products) || [];
    var byName = {}; prods.forEach(function (p) { if (p && p.name) byName[String(p.name).trim()] = p; });
    $('#gmt-rc-dl').innerHTML = prods.slice(0, 4000).map(function (p) { return '<option value="' + esc(p.name) + '">'; }).join('');
    function say(t) { $('[data-msg]').textContent = t || ''; }
    /* (ADJ-F03 · P17) كلّ زرّ بيكتب = عمليّة وحدة: الكبسة التانية وهو شغّال ما بتعمل شي (كانت كبستين «اعتماد» ⇐ فاتورتين تسوية) */
    var busy = false;
    function guard(fn) { return async function () { if (busy) return; busy = true; root.setAttribute('aria-busy', 'true'); try { return await fn.apply(this, arguments); } finally { busy = false; root.removeAttribute('aria-busy'); } }; }
    function locked() { var st = S.rec && S.rec.details && S.rec.details.status; return st === 'applied' || st === 'returned'; }
    /* (ADJ-F03 · seq 1160 «الأدمن ما في داعي يعمل شي») الإغلاق ⇐ المسودة بتنحفظ لحالها بدل سؤال «إغلاق دون حفظ؟» — وزرّ رجوع الهاتف كمان (كان بيسكّر وبيضيّع التعديل) */
    async function autoSave(why) { if (!S.dirty || !S.rec || locked()) return true; say('⏳ حفظ المسودة…'); var okS = await save(null, why || 'حفظ تلقائي'); if (okS) say('💾 انحفظت المسودة لحالها — المخزون ما تغيّر'); return okS; }
    var safeClose = guard(async function () { if (!(await autoSave('حفظ تلقائي عند الإغلاق'))) return; close(); if (ctx.onClose) ctx.onClose(); });
    root._gmtClose = function () { safeClose(); };
    $('[data-x]').onclick = safeClose;

    var lr = await sb('GET', '/rest/v1/stock_counts?select=id,branch_key,branch_name,counted_by,created_at,details&order=id.desc&limit=30');
    var recs = (lr && Array.isArray(lr.data) ? lr.data : []).filter(function (r) { return r && r.details && Array.isArray(r.details.items); });
    if (!recs.length) { $('[data-body]').innerHTML = '<div class="msg" style="padding:20px">لا مسودات جرد بعد.</div>'; return; }
    $('[data-draft]').innerHTML = recs.map(function (r) { var st = ST_LBL[r.details.status] || '📝 مسودة'; return '<option value="' + r.id + '">' + st + ' · #' + r.id + ' · ' + esc(r.branch_name || r.branch_key) + ' · ' + esc(String(r.created_at || '').slice(0, 10)) + '</option>'; }).join('');
    /* (ADJ-F03) تبديل المسودة كان بيمسح التعديل غير المحفوظ بصمت ⇐ بتنحفظ أوّلاً */
    $('[data-draft]').onchange = guard(async function () {
      var v = this.value, sel = this;
      if (!(await autoSave('حفظ تلقائي عند تبديل المسودة'))) { sel.value = String(S.rec.id); return; }
      await load(recs.find(function (r) { return String(r.id) === v; }));
    });

    async function liveQty(ids) {
      for (var k = 0; k < ids.length; k += 60) {
        var part = ids.slice(k, k + 60);
        var r = await sb('GET', '/rest/v1/products?id=in.(' + part.map(encodeURIComponent).join(',') + ')&select=id,name,barcode,image_url,price,wholesale_price,cost_price,' + bk);
        (r && Array.isArray(r.data) ? r.data : []).forEach(function (p) { S.live[String(p.id)] = p; });
      }
    }
    async function load(rec) {
      S.rec = rec; S.items = JSON.parse(JSON.stringify(rec.details.items)); S.dirty = false;
      bk = rec.branch_key || bk; bn = rec.branch_name || bn;
      say('⏳ قراءة مخزون «' + bn + '» الحيّ…');
      await liveQty(S.items.filter(function (i) { return i.id; }).map(function (i) { return String(i.id); }));
      S.items.forEach(function (i) { if (i.id && S.live[i.id]) i.system = Number(S.live[i.id][bk]) || 0; });
      await loadRest();
      await loadHeld();
      var _d = rec.details, _who = /^(pos|cycle|blind)$/.test(_d.source) ? (_d.source === 'cycle' ? ' · 🔄 العدّ الدوّار «' : _d.source === 'blind' ? ' · جرد أعمى «' : ' · جرد نقطة البيع «') + (rec.branch_name || rec.branch_key) + '» بواسطة ' + (rec.counted_by || '—') + ' · ' + String(rec.created_at || '').slice(0, 16).replace('T', ' ') : '';
      say(_d.status === 'applied' ? '✅ طُبّقت هذه التسوية ' + (_d.applied_at || '').slice(0, 16).replace('T', ' ') + ' — ' + (_d.numbers || []).join(' + ')
        : _d.status === 'returned' ? '↩️ أُرجعت للفرع: ' + (_d.returned_note || '') + _who
        : _d.status === 'submitted' ? '📥 بانتظار مراجعتك' + _who + ' — لا شيء يُكتب على المخزون قبل «اعتماد التسوية»'
        : '📝 مسودة — لا شيء يُكتب على المخزون قبل «اعتماد التسوية»' + (_d.reopened_note ? ' · 🔓 أُعيد فتحها: ' + String(_d.reopened_note).slice(0, 80) + (String(_d.reopened_note).length > 80 ? '…' : '') + (_d.reopened_by ? ' (' + _d.reopened_by + ')' : '') : '' /* (ADJ-D01) سبب إعادة الفتح ظاهر وين بيشتغل الأدمن — مو بس بالسجلّ */));
      var _z = $('[data-zero]'); if (_z) _z.checked = !_d.partial && ['pos', 'cycle', 'device', 'blind'].indexOf(_d.source) < 0;   /* (LNS-F53) وجرد الجهاز والجرد الأعمى: «تصفير ما لم يُعدّ» كان شغّال لحاله على جرد جزئي */   /* جرد نقطة البيع والعدّ الدوّار (INV-D06 ②) جزئيّين ⇒ لا تصفير افتراضياً */
      paint();
    }
    /* ما في الفرع الآن (كمّية ≠ 0) ولا سطر له في الجرد ⇐ «لم يُعدّ» — يصير 0 عند «تصفير الفرع» */
    /* (A1941 · seq 2327) 🧊 المودعات مجمّدة: محسوبة على الفرع بس مو على الرفّ ⇐ اللي بيعدّ بيعدّ الرفّ بس، والمطابقة بتجمعها لحالها فوق «الفعلي»
       (لا عجز ولا تصفير). فشل القراءة ⇐ الاعتماد بيوقف (وإلا بتتصفّر بالغلط). */
    async function loadHeld() {
      var m = {}, ok = false;
      try {
        var hr = await sb('GET', '/rest/v1/gmt_custody?status=eq.open&branch_key=eq.' + encodeURIComponent(bk) + '&select=holder_name,items&limit=1000');
        if (hr && Array.isArray(hr.data)) { ok = true; hr.data.forEach(function (c) { (c.items || []).forEach(function (x) { var q = (Number(x.qty) || 0) - (Number(x.back) || 0) - (Number(x.sold) || 0); if (!x.held || q <= 0) return; var h = m[String(x.pid)] = m[String(x.pid)] || { n: 0, who: [] }; h.n += q; h.who.push(c.holder_name + ' × ' + q); }); }); }
      } catch (_) {}
      if (ok || !S.held) S.held = m; return ok;
    }
    /* تسوية معتمدة ⇐ الرقم يلي انحسب وقتها (ما بيتغيّر إذا رجعت الوديعة بعدين) */
    function heldN(id) {
      var d = (S.rec && S.rec.details) || {};
      if (d.status === 'applied') return Number((d.held_used || {})[String(id)]) || 0;
      return ((S.held || {})[String(id)] || {}).n || 0;
    }
    function restDrop(p) { return Math.max(0, (Number(p[bk]) || 0) - heldN(p.id)); }
    async function loadRest() {
      var path = '/rest/v1/products?' + bk + '=neq.0&select=id,name,barcode,image_url,price,wholesale_price,cost_price,' + bk;
      /* (ARC-MD-06#19) كلّ ما في الفرع صفحةً صفحة — كان limit=5000 يُقطع عند 1000 فيُستثنى الباقي من «تصفير الفرع» */
      var r = window.GMTFetchAll
        ? await GMTFetchAll(function (p) { return sb('GET', p).then(function (x) { if (!x || x.error) throw new Error((x && x.error) || 'err'); return x.data; }); }, path)
            .then(function (d) { return { data: d }; }, function () { return { data: [] }; })
        : await sb('GET', path + '&limit=5000');
      var inDraft = {}; S.items.forEach(function (i) { if (i.id) inDraft[String(i.id)] = 1; });
      S.rest = (r && Array.isArray(r.data) ? r.data : []).filter(function (p) { S.live[String(p.id)] = p; return !inDraft[String(p.id)]; });
    }
    function diffOf(i) {
      if (i.actual == null || !i.id) return null;
      if (i.sys_at != null) return i.actual + heldN(i.id) - i.sys_at;          /* (TASK-A0574) فرق الجرد لحظة العدّ */
      return i.system != null ? i.actual + heldN(i.id) - i.system : null;
    }
    /* الكمّية بعد التسوية: سطر نقطة البيع ⇒ الحيّ + فرق العدّ · غيره ⇒ «= الفعلي» كما كان */
    function afterOf(i) {
      if (i.sys_at != null) { var live = Number((S.live[i.id] || {})[bk]); if (!isFinite(live)) live = Number(i.system) || 0; return Math.max(0, live + diffOf(i)); }
      return i.actual + heldN(i.id);
    }
    function cls(i) { var d = diffOf(i); return d == null ? '' : d < 0 ? 'm' : d > 0 ? 'p' : 'z'; }
    function pass(i) {
      var d = diffOf(i), f = S.f;
      if (f === 'minus' && !(d < 0)) return false; if (f === 'plus' && !(d > 0)) return false; if (f === 'eq' && d !== 0) return false;
      if (f === 'nocount' && i.actual != null) return false; if (f === 'unlinked' && i.id) return false; if (f === 'fix' && i.id && i.actual != null) return false; if (f === 'off' && i.include) return false;
      if (S.q) { var t = (i.counted_as + ' ' + (i.name || '') + ' ' + (i.note || '')).toLowerCase(); if (t.indexOf(S.q.toLowerCase()) < 0) return false; }
      return true;
    }
    function summary() {
      var on = S.items.filter(function (i) { return i.include && i.id && i.actual != null; });
      var mi = on.filter(function (i) { return diffOf(i) < 0; }), pl = on.filter(function (i) { return diffOf(i) > 0; });
      var sm = function (a) { return a.reduce(function (s, i) { return s + Math.abs(diffOf(i)); }, 0); };
      var fixCount = S.items.filter(function (i) { return i.include && (!i.id || i.actual == null); }).length;
      $('[data-sum]').innerHTML = '<span class="chip">' + S.items.length + ' سطراً</span><span class="chip k">داخل التسوية ' + on.length + '</span>' +
        '<span class="chip r">نقص ' + mi.length + ' بنداً (−' + sm(mi) + ' قطعة)</span><span class="chip b">زيادة ' + pl.length + ' بنداً (+' + sm(pl) + ' قطعة)</span>' +
        '<span class="chip r" title="في النظام ولم يُعدّ — يصير 0 عند «تصفير الفرع»">لم يُعدّ ' + S.rest.length + ' (−' + S.rest.reduce(function (s, p) { return s + restDrop(p); }, 0) + ' قطعة)</span>' +
        '<span class="chip">غير مربوط ' + S.items.filter(function (i) { return !i.id; }).length + '</span><span class="chip">مستثنى ' + S.items.filter(function (i) { return !i.include; }).length + '</span>' +
        (fixCount ? '<button type="button" class="chip" data-fix-filter style="border:0;cursor:pointer;font:inherit">يحتاج إصلاح ' + fixCount + '</button>' : '') +
        (S.rec.details.sources ? '<span class="chip">' + S.rec.details.sources.map(function (s) { return esc(s.label); }).join(' · ') + '</span>' : '') +
        unkHtml() + logHtml();
      var fixBtn = $('[data-fix-filter]'); if (fixBtn) fixBtn.onclick = function () { S.f = 'fix'; var sel = $('[data-f]'); if (sel) sel.value = 'fix'; paint(); };
    }
    /* (POS-F21 · seq A1722) باركودات انمسحت بالنقطة ومو معروفة ⇐ الأدمن بيعرّفها (منتج جديد أو باركود لمنتج موجود) */
    function unkHtml() {
      var D0 = S.rec.details, ns = D0.no_serial || [], sb0 = D0.serials_bad || [], U = D0.unknown || [], nt = (D0.items || []).filter(function (i) { return i.staff_note; });
      var ex = (nt.length ? '<details class="lg" data-notes open><summary>ملاحظات الفرع (' + nt.length + ')</summary>' + nt.map(function (i) { return '<div>' + esc(i.name) + ': <b>' + esc(i.staff_note) + '</b></div>'; }).join('') + '</details>' : '') + (ns.length ? '<details class="lg" data-noserial><summary>أجهزة بلا رقم (' + ns.length + ')</summary>' + ns.map(function (x) { return '<div>' + esc(x.name) + ' × ' + (Number(x.n) || 0) + '</div>'; }).join('') + '</details>' : '') + (sb0.length ? '<details class="lg" open><summary>أرقام قطع ما تسجّلت (' + sb0.length + ')</summary>' + sb0.map(function (x) { return '<div>' + esc(x) + '</div>'; }).join('') + '</details>' : '');
      if (!U.length) return ex; return ex + unk0(U);
    }
    function unk0(U) {
      return '<details class="lg" data-unknown open><summary>❓ باركود مو معروف من الفرع (' + U.length + ') — عرّفها قبل الاعتماد</summary>' + U.map(function (u) { return '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' + (u.photos || []).filter(function (x) { return /^https:/.test(x); }).map(function (x) { return '<a href="' + esc(x) + '" target="_blank" rel="noopener"><img src="' + esc(x) + '" alt="صورة القطعة" style="width:56px;height:56px;object-fit:contain;border-radius:8px;background:#fff"></a>'; }).join('') + (u.name ? '<b>' + esc(u.name) + '</b>' : '') + '<span dir="ltr">' + esc(u.barcode || 'بلا باركود') + ' × ' + (Number(u.qty) || 0) + '</span></div>'; }).join('') + '</details>';
    }
    /* (ADJ-D02 · الملحق «ح» ٦) سجلّ المسودة: مين · إيمتى · شو — الأحدث فوق */
    function logHtml() {
      var L = (S.rec.details.log || []).slice().reverse(); if (!L.length) return '';
      return '<details class="lg" data-log><summary>🕓 السجلّ (' + L.length + ')</summary>' + L.slice(0, 30).map(function (x) { return '<div>' + esc(String(x.at || '').slice(0, 16).replace('T', ' ')) + ' · ' + esc(x.by || '—') + ' · ' + esc(x.act || '') + (x.note ? ' — ' + esc(x.note) : '') + '</div>'; }).join('') + '</details>';
    }
    function audit(action, reason) { try { if (global.GMTAudit && GMTAudit.log) GMTAudit.log({ action: action, entity: 'stock_counts', entityId: S.rec.id, entityName: bn, reason: reason }); } catch (_) {} }
    function heldNote(id) {
      var n = id ? heldN(id) : 0; if (!n) return '';
      var w = ((S.held || {})[String(id)] || {}).who || [];
      return '<div class="note" data-rc-held style="color:#0e7490;font-weight:800">🧊 ' + n + ' مجمّد عند ناس' + (w.length && !locked() ? ' (' + esc(w.join(' · ')) + ')' : '') + ' — محسوبين لحالهم، عدّ الموجود على الرفّ بس</div>';
    }
    function rowHtml(i, ix) {
      var lk = locked() ? ' disabled' : '', d = diffOf(i), photos = (i.photos || []).slice(0, 3).map(function (u) { return '<img src="' + esc(u) + '" loading="lazy" data-lb="' + esc(u) + '" alt="">'; }).join('') +
        (i.pages || []).map(function (u) { var m = /page-(\d+)/.exec(u); return '<span class="pg" data-lb="' + esc(u) + '">مستودع ص' + (m ? +m[1] : '') + '</span>'; }).join('');
      var liveImg = (i.id && S.live[i.id] && S.live[i.id].image_url) ? S.live[i.id].image_url : '';
      return '<div class="row' + (i.include ? '' : ' off') + '" data-ix="' + ix + '">' +
        '<input type="checkbox" data-inc ' + (i.include ? 'checked' : '') + ' ' + (i.id && !lk ? '' : 'disabled') + ' title="داخل التسوية">' +
        '<div class="ph">' + (photos || '<span style="font-size:11px;color:#9ca3af">—</span>') + '</div>' +
        '<div class="cnt"><div class="lbl">' + esc(i.counted_as) + '</div>' + heldNote(i.id) + (i.note ? '<div class="note">' + esc(i.note) + '</div>' : '') + '</div>' +
        '<div class="pr" style="display:flex;align-items:center;gap:8px;min-width:0">' + (liveImg ? '<img src="' + esc(liveImg) + '" width="44" height="44" loading="lazy" decoding="async" style="width:44px;height:44px;object-fit:cover;border-radius:6px;flex:none">' : '') + '<div style="flex:1;min-width:0"><div class="nm' + (i.id ? '' : ' none') + '">' + (i.id ? esc(i.name) : '— غير مربوط بالجرد —') + '</div><input list="gmt-rc-dl" data-link' + lk + ' placeholder="' + (i.id ? 'تغيير المنتج…' : 'اربطه بمنتج…') + '"></div></div>' +
        '<div class="n">' + (i.shop == null ? '—' : i.shop) + '<small>المحلّ</small></div>' +
        '<div class="n">' + (i.store == null ? '—' : i.store) + '<small>المستودع</small></div>' +
        '<div class="act"><input data-act' + lk + ' inputmode="numeric" value="' + (i.actual == null ? '' : i.actual) + '" aria-label="الفعلي"><small style="display:block;text-align:center;font-size:10px;color:#6b7280;font-weight:700">الفعلي</small></div>' +
        '<div class="n">' + (i.sys_at != null ? i.sys_at : (i.system == null ? '—' : i.system)) + '<small>' + (i.sys_at != null ? 'المسجّل عند العدّ' : 'النظام') + '</small>' +
          (i.sys_at != null && i.system != null && i.system !== i.sys_at ? '<small style="color:#b45309" title="تغيّر بعد العدّ (بيع/نقل) — التسوية تطبّق الفرق على الحاليّ">الآن ' + i.system + '</small>' : '') + '</div>' +
        '<div class="d ' + cls(i) + '">' + (d == null ? '—' : (d > 0 ? '+' : '') + d) + '</div></div>';
    }
    function restHtml() {
      var q = S.q.toLowerCase(), G = global.GMTSuggest;   /* (CAT-F02) البحث المشترك */
      return (q && G && G.filter ? G.filter(S.q, S.rest) : S.rest.filter(function (p) { return !q || String(p.name).toLowerCase().indexOf(q) >= 0; })).map(function (p) {
        var v = Number(p[bk]) || 0;
        return '<div class="row off"><span></span><div class="ph">' + (p.image_url ? '<img src="' + esc(p.image_url) + '" loading="lazy" data-lb="' + esc(p.image_url) + '" alt="">' : '') + '</div>' +
          '<div class="cnt"><div class="lbl">لم يُعدّ في الجرد</div><div class="note">' + (heldN(p.id) ? 'بيضلّ ' + heldN(p.id) + ' (المودع) عند «تصفير الفرع»' : 'يصير 0 عند «تصفير الفرع»') + '</div>' + heldNote(p.id) + '</div><div class="pr"><div class="nm">' + esc(p.name) + '</div></div>' +
          '<div class="n">—<small>المحلّ</small></div><div class="n">—<small>المستودع</small></div><div class="n">0<small>الفعلي</small></div><div class="n">' + v + '<small>النظام</small></div><div class="d m">' + (restDrop(p) ? -restDrop(p) : 0) + '</div></div>';
      }).join('');
    }
    function paint() {
      summary();
      var det = S.rec.details || {};
      $('[data-revert]').hidden = !(det.status === 'applied' && det.backup && !det.reverted_at);
      $('[data-return]').hidden = !(det.status === 'submitted' || det.status === 'resubmitted') || det.source === 'cycle';   /* العدّ الدوّار من الجرد مو من نقطة بيع ⇐ ما في «إرجاع للفرع» (عدّل الرقم هون واعتمد) */
      $('[data-reopen]').hidden = det.status !== 'returned';
      var isAdd = det.mode === 'add'; $('[data-zero]').parentNode.hidden = isAdd; $('[data-apply]').textContent = isAdd ? '➕ إصدار فاتورة إضافية…' : '✅ اعتماد التسوية…';
      if (S.f === 'rest') { $('[data-body]').innerHTML = restHtml() || '<div class="msg" style="padding:20px">كلّ ما في الفرع معدود.</div>'; $('[data-apply]').disabled = det.status === 'applied'; $('[data-save]').disabled = det.status === 'applied'; return; }
      var idx = S.items.map(function (i, ix) { return ix; }).filter(function (ix) { return pass(S.items[ix]); });
      idx.sort(function (a, b) { var A = S.items[a], B = S.items[b]; if (!!A.id !== !!B.id) return A.id ? -1 : 1; var da = diffOf(A), db = diffOf(B); return (db == null ? -1 : Math.abs(db)) - (da == null ? -1 : Math.abs(da)); });
      $('[data-body]').innerHTML = '<div class="row hd"><span></span><span>صورة الجرد</span><span>المعدود</span><span>المنتج في الجرد</span><span>المحلّ</span><span>المستودع</span><span>الفعلي</span><span>النظام</span><span>الفرق</span></div>' +
        (idx.map(function (ix) { return rowHtml(S.items[ix], ix); }).join('') || '<div class="msg" style="padding:20px">لا أسطر بهذا الفلتر.</div>');
      var locked = S.rec.details.status === 'applied' || S.rec.details.status === 'returned';
      $('[data-apply]').disabled = locked; $('[data-save]').disabled = locked;
    }
    function lightbox(u) { var lb = doc.createElement('div'); lb.id = 'gmt-rc-lb'; lb.innerHTML = '<img src="' + esc(u) + '" alt="">'; lb.onclick = function () { lb.remove(); }; doc.body.appendChild(lb); }
    $('[data-body]').addEventListener('click', function (e) { var t = e.target.closest('[data-lb]'); if (t) lightbox(t.getAttribute('data-lb')); });
    $('[data-body]').addEventListener('change', async function (e) {
      var row = e.target.closest('[data-ix]'); if (!row || locked()) return; var i = S.items[+row.getAttribute('data-ix')];
      if (e.target.matches('[data-act]')) {
        var raw = String(e.target.value || '').trim(), v = num(raw);
        if (raw !== '' && v == null) { e.target.value = i.actual == null ? '' : i.actual; say('⚠️ «' + raw + '» مو عدد — اكتب أرقام بس (0 أو أكتر)'); return; }
        S.dirty = true; i.actual = v; if (v == null) i.include = false; paint(); return;
      }
      S.dirty = true;
      if (e.target.matches('[data-inc]')) { i.include = e.target.checked; paint(); return; }
      if (e.target.matches('[data-link]')) {
        var p = byName[String(e.target.value || '').trim()]; if (!p) { say('⚠️ اختر اسم منتجٍ من القائمة كما هو'); return; }
        i.id = String(p.id); i.name = p.name; await liveQty([i.id]); i.system = Number((S.live[i.id] || {})[bk]) || 0; if (i.actual != null) i.include = true;
        i.note = (i.note ? i.note + ' · ' : '') + 'رُبط يدوياً'; paint(); say('🔗 رُبط «' + i.counted_as + '» بـ«' + p.name + '» — احفظ المسودة');
      }
    });
    $('[data-f]').onchange = function () { S.f = this.value; paint(); };
    $('[data-q]').oninput = function () { S.q = this.value.trim(); paint(); };
    async function save(extra, act, note) {
      var now = new Date().toISOString(), log = (S.rec.details.log || []).slice(-199);
      if (act) log.push({ at: now, by: ctx.operator || 'الأدمن', act: act, note: note || undefined });
      var det = Object.assign({}, S.rec.details, { items: S.items, edited_at: now, edited_by: ctx.operator || null, log: log }, extra || {});
      var r = await sb('PATCH', '/rest/v1/stock_counts?id=eq.' + encodeURIComponent(S.rec.id), { details: det }, { Prefer: 'return=representation' });
      if (r && !r.error && Array.isArray(r.data) && r.data[0]) { S.rec.details = r.data[0].details; S.dirty = false; return true; }
      say('❌ لم تُحفظ المسودة: ' + ((r && r.error && (r.error.message || r.error)) || 'تعذّر')); return false;
    }
    $('[data-save]').onclick = guard(async function () { say('⏳ حفظ…'); if (await save(null, 'حفظ المسودة')) say('💾 حُفظت المسودة — المخزون لم يتغيّر'); });
    /* (TASK-A0574) «أو تراجعني»: إرجاع الجرد لنقطة البيع بملاحظة — تراه عند فتح الجرد وتعيد عدّ ما طُلب ثمّ ترسل من جديد */
    $('[data-return]').onclick = guard(async function () {
      var note = global.GMTAsk && GMTAsk.prompt ? await GMTAsk.prompt('ماذا يعيد الفرع؟ (مثال: أعد عدّ العدسات — الفرق كبير)', { title: '↩️ إرجاع الجرد لـ«' + bn + '»', okText: 'إرجاع' }) : global.prompt('ملاحظة للفرع');
      if (note == null) return;
      note = String(note).trim() || 'راجع العدّ وأعد الإرسال';
      var flagged = S.items.filter(function (i) { return i.include === false || (diffOf(i) || 0) !== 0; }).map(function (i) { return i.id; }).filter(Boolean);
      if (!(await save({ status: 'returned', returned_note: note, returned_at: new Date().toISOString(), returned_by: ctx.operator || 'الأدمن', returned_items: flagged }, 'إرجاع للفرع', note))) return;
      audit('stock_count_return', note);
      paint(); say('↩️ أُرجع الجرد #' + S.rec.id + ' لـ«' + bn + '»: ' + note + ' — المخزون لم يتغيّر');
      optLabel();
    });
    function optLabel() { var o = $('[data-draft] option[value="' + S.rec.id + '"]'); if (o) o.textContent = (ST_LBL[S.rec.details.status] || ST_LBL.draft) + ' · #' + S.rec.id + ' · ' + bn + ' · ' + String(S.rec.created_at || '').slice(0, 10); }
    /* (ADJ-D01) «إعادة فتح بسبب»: الجرد المرجوع للفرع ⇐ الأدمن بيكمّله هوّ (بلا ما يستنّى إعادة الإرسال) — السبب بالسجلّ */
    $('[data-reopen]').onclick = guard(async function () {
      var why = global.GMTAsk && GMTAsk.prompt ? await GMTAsk.prompt('ليش عم تفتحها؟', { title: '🔓 إعادة فتح الجرد #' + S.rec.id, okText: 'افتح', suggest: ['بكمّل المراجعة أنا', 'الفرع ما رح يعيد العدّ', 'تصحيح ربط منتجات'] }) : global.prompt('ليش عم تفتحها؟');
      if (why == null) return; why = String(why).trim() || 'إعادة فتح من الإدارة';
      if (!(await save({ status: 'draft', reopened_at: new Date().toISOString(), reopened_by: ctx.operator || 'الأدمن', reopened_note: why }, 'إعادة فتح', why))) return;
      audit('stock_count_reopen', why); paint(); optLabel(); say('🔓 انفتحت المسودة #' + S.rec.id + ' — عدّل واعتمد (المخزون ما تغيّر)');
    });
    /* (ADJ-D01 · الملحق «ح» ١١) ⬇️ الفروق CSV: كلّ سطر فيه فرق + غير المربوط + ما لم يُعدّ */
    function csvRows() {
      /* (INV-D04 · seq B1034 «الصورة · الاسم · الحاليّ · السابق · الفرق») عمود «الصورة»: رابط صورة المنتج (أو صورة العدّ) — بيفتح من Excel */
      var abs = function (u) { if (!u) return ''; try { return new URL(u, location.href).href; } catch (_) { return String(u); } };
      var out = [['المعدود', 'المنتج', 'الباركود', 'المحلّ', 'المستودع', 'الفعلي', 'النظام', 'الفرق', 'داخل التسوية', 'ملاحظة', 'الصورة']];
      S.items.forEach(function (i) { var d = diffOf(i); if (i.id && d === 0) return; var L = S.live[i.id] || {}; out.push([i.counted_as, i.name || 'غير مربوط', L.barcode || '', i.shop, i.store, i.actual, i.sys_at != null ? i.sys_at : i.system, d, i.include ? 'نعم' : 'لا', i.note || '', abs(L.image_url || (i.photos || [])[0])]); });
      S.rest.forEach(function (p) { var v = Number(p[bk]) || 0; out.push(['لم يُعدّ', p.name, p.barcode || '', '', '', 0, v, -restDrop(p), $('[data-zero]').checked ? 'تصفير' : 'لا', '', abs(p.image_url)]); });
      return out;
    }
    $('[data-csv]').onclick = function () {
      var rows = csvRows(); if (rows.length < 2) { say('ما في فروق'); return; }
      var q = function (v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      var txt = '\ufeff' + rows.map(function (r) { return r.map(q).join(','); }).join('\n');
      var dl = true; /* (ADJ-D01) ما نقول «نزّل» إذا التنزيل فشل فعلاً (P10) */
      try { var a = doc.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); a.download = 'فروق-الجرد-' + bn + '-' + S.rec.id + '.csv'; doc.body.appendChild(a); a.click(); a.remove(); } catch (_) { dl = false; }
      root._lastCsv = txt; say(dl ? '⬇️ ' + (rows.length - 1) + ' سطر فروق' : '⚠️ تعذّر تنزيل الملف على هالجهاز — جرّب من الكمبيوتر');
    };
    /* (seq 540) «ممكن يطلع عندي أشياء لسه ما مجرودة … فاتورة تسوية أخرى ولكن إضافة فوقها وباركوداتها» — مسودة mode=add:
       الاعتماد ⇐ فاتورةٌ واردة إلى الفرع (بانتظار «استلام» نقطة البيع) بكمّية كلّ سطرٍ مربوط — تُضاف فوق الموجود · لا تصفير */
    /* فاتورة تسوية واردة إلى الفرع (بانتظار «استلامها» في نقطة البيع · ومنها «🏷️ باركودات الفاتورة») — مشتركة بين «الإضافة» و«زيادة الجرد» */
    async function pendingSettle(rows, title, note) {
      if (!global.GMTStock || !GMTStock.newTransferNumber) return { error: 'وحدة المخزون لم تُحمَّل' };
      var num = await GMTStock.newTransferNumber();
      var by = ctx.operator || 'الأدمن';
      var h = await sb('POST', '/rest/v1/branch_stock_transfers?select=*', { transfer_number: num, from_branch: 'rebuild', from_branch_name: 'تسوية من الجرد', to_branch: bk, to_branch_name: bn, status: 'pending', is_locked: true,
        title: title, created_by: by, note: note }, { Prefer: 'return=representation' });
      var hd = h && Array.isArray(h.data) && h.data[0]; if (!hd) return { error: 'تعذّر إنشاء الفاتورة' };
      var r = await sb('POST', '/rest/v1/stock_transfer_items?select=id', rows.map(function (x) { var L = S.live[x.id] || {}; return { transfer_id: hd.id, product_id: x.id, product_name: x.name || L.name || '', barcode: L.barcode || null, image_url: (L.image_url && !/^data:/.test(L.image_url)) ? L.image_url : null, qty: x.qty, requested_qty: x.qty, unit_cost: Number(L.cost_price) || 0 /* (د١) الكلفة الواصلة */, sale_price: Number(L.price) || 0, notes: x.note || ('+' + x.qty) }; }), { Prefer: 'return=representation' });
      if (!(r && Array.isArray(r.data) && r.data.length === rows.length)) { await sb('DELETE', '/rest/v1/branch_stock_transfers?id=eq.' + encodeURIComponent(hd.id)); return { error: 'تعذّر كتابة البنود — أُلغيت' }; }
      return { num: num, id: hd.id };
    }
    async function applyAdd() {
      var on = S.items.filter(function (i) { return i.include && i.id && i.actual > 0; });
      if (!on.length) { say('لا أسطر مربوطة بعدد — اربط المعدود بمنتجاته أوّلاً'); return; }
      var t = 'فاتورة تسوية إضافية إلى «' + bn + '»: ' + on.length + ' منتجاً (+' + on.reduce(function (s, i) { return s + i.actual; }, 0) + ' قطعة) — تُضاف فوق الموجود عند «استلامها» في نقطة البيع.';
      var ok = global.GMTAsk && GMTAsk.confirm ? await GMTAsk.confirm(t, { title: '➕ فاتورة تسوية إضافية', okText: 'إصدار' }) : global.confirm(t); if (!ok) return;
      var pw = global.GMTAuth && GMTAuth.ask ? await GMTAuth.ask('sovereign', '🔒 فاتورة تسوية إضافية «' + bn + '»') : true; if (!pw) return;
      if (!(await save())) return;
      await liveQty(on.map(function (i) { return String(i.id); }));
      var by = ctx.operator || 'الأدمن';
      var ps = await pendingSettle(on.map(function (i) { return { id: i.id, name: i.name, qty: i.actual, note: 'إضافة من الجرد +' + i.actual }; }),
        'فاتورة تسوية من الجرد — ' + bn + ' · إضافة', 'إضافة فوق الموجود — مطابقة الجرد #' + S.rec.id + ' · تُضاف عند «استلام» الفاتورة في نقطة البيع');
      if (ps.error) { say('❌ ' + ps.error); return; }
      var num = ps.num;
      await save({ status: 'applied', applied_at: new Date().toISOString(), applied_by: by, numbers: [num], settle_status: 'pending_receive' }, 'إصدار فاتورة إضافية', num); audit('stock_count_apply', num);
      paint(); say('✅ صدرت ' + num + ' — بانتظار «استلامها» في نقطة بيع «' + bn + '» (ومنها «🏷️ باركودات الفاتورة»)');
    }
    $('[data-apply]').onclick = guard(async function () {
      if (locked()) return;
      if ((S.rec.details || {}).mode === 'add') return applyAdd();
      var zero = $('[data-zero]').checked;
      await loadRest();
      if (!(await loadHeld())) { say('❌ ما انقرت القطع المودعة عند الناس — ما انطبّق شي (حتى ما تنحسب عجز). جرّب من جديد'); return; }
      var heldUsed = {}; Object.keys(S.held).forEach(function (k) { heldUsed[k] = S.held[k].n; });
      var on = S.items.filter(function (i) { return i.include && i.id && i.actual != null && diffOf(i) !== 0; });
      var zr = zero ? S.rest.filter(function (p) { return restDrop(p) !== 0; }) : [];
      if (!on.length && !zr.length) { snd('countMatch'); say('لا فروقات داخل التسوية'); return; }
      var mi = on.filter(function (i) { return diffOf(i) < 0; }), pl = on.filter(function (i) { return diffOf(i) > 0; });
      /* (ADJ-F03) ملخّص أرقام بس — بلا شرح طويل */
      var txt = '🔻 نقص: ' + mi.length + ' بند (−' + mi.reduce(function (s, i) { return s - diffOf(i); }, 0) + ' قطعة)\n🔺 زيادة: ' + pl.length + ' بند (+' + pl.reduce(function (s, i) { return s + diffOf(i); }, 0) + ' قطعة)\n' +
        (zero ? '⓪ تصفير ما لم يُعدّ: ' + zr.length + ' بند (−' + zr.reduce(function (s, p) { return s + restDrop(p); }, 0) + ' قطعة)\n' : '') +
        (S.items.some(function (i) { return i.sys_at != null; }) ? '⇐ فاتورة عجز (بتنخصم هلّق) + فاتورة زيادة (بتستنّى استلام «' + bn + '»)\n' : '') +
        '💾 نسخة احتياطية تلقائية · ↩️ فيك ترجع.';
      var ok = global.GMTAsk && GMTAsk.confirm ? await GMTAsk.confirm(txt, { title: '✅ اعتماد التسوية', okText: 'اعتماد' }) : global.confirm(txt);
      if (!ok) return;
      var pw = global.GMTAuth && GMTAuth.ask ? await GMTAuth.ask('sovereign', '🔒 اعتماد فاتورة تسوية «' + bn + '» من الجرد') : true;
      if (!pw) return;
      /* النسخة الاحتياطية: كمّيات الفرع الحاليّة لكلّ منتجٍ ستلمسه التسوية (قراءة حيّة) */
      await liveQty(S.items.filter(function (i) { return i.id; }).map(function (i) { return String(i.id); }));
      var backup = {}; on.forEach(function (i) { backup[i.id] = Number((S.live[i.id] || {})[bk]) || 0; }); zr.forEach(function (p) { backup[String(p.id)] = Number(p[bk]) || 0; });
      if (!(await save({ backup: backup, backup_at: new Date().toISOString(), zero_mode: zero, held_used: heldUsed }))) return;
      if (!global.GMTStock || !GMTStock.rebuild) { say('❌ وحدة المخزون لم تُحمَّل'); return; }
      var by = ctx.operator || 'الأدمن';
      /* (TASK-A0576 · المالك seq 974) جرد نقطة البيع ⇐ فاتورتان: «فاتورة عجز» (النقص — يُخصم الآن) و«فاتورة تسوية جديدة» (الزيادة — واردةٌ إلى
         النقطة بانتظار «استلامها» ومنها باركوداتها، كأيّ فاتورة تسوية). الاثنتان مربوطتان برقم الجرد · والجرد يحفظ الرقمين. */
      if (S.items.some(function (i) { return i.sys_at != null; })) {
        var minus = on.filter(function (i) { return diffOf(i) < 0; }), plus = on.filter(function (i) { return diffOf(i) > 0; });
        var nums2 = [], dNum = null, sNum = null, R2 = { applied: 0, failed: [] };
        if (minus.length || zr.length) {
          R2 = await GMTStock.rebuild({ branch: { key: bk, name: bn }, mode: 'local', by: by, receivedBy: by, titleTag: 'فاتورة عجز — جرد #' + S.rec.id,
            kind: 'فاتورة عجز (نقص) من الجرد — #' + S.rec.id,
            lines: minus.map(function (i) { return lineOf(i.id, i.name, afterOf(i)); }).concat(zr.map(function (p) { return lineOf(String(p.id), p.name, heldN(p.id)); })),
            onProgress: function (k, n, name) { say('🔻 ' + k + ' / ' + n + ' — ' + name); } }) || R2;
          dNum = (R2.numbers || [])[0] || null; if (dNum) nums2.push(dNum);
        }
        if (plus.length) {
          var ps2 = await pendingSettle(plus.map(function (i) { var d = diffOf(i); return { id: i.id, name: i.name, qty: d, note: 'زيادة الجرد +' + d + ' (المسجّل عند العدّ ' + i.sys_at + ' · الفعلي ' + i.actual + (heldN(i.id) ? ' + ' + heldN(i.id) + ' مودع' : '') + ')' }; }),
            'فاتورة تسوية من الجرد — ' + bn + ' · زيادة — جرد #' + S.rec.id, 'فاتورة تسوية جديدة بالزيادة — جرد #' + S.rec.id + (dNum ? ' · مع فاتورة العجز ' + dNum : '') + ' · تُضاف عند «استلامها» في نقطة البيع · اعتمدها ' + by);
          if (ps2.error) say('❌ فاتورة الزيادة: ' + ps2.error); else { sNum = ps2.num; nums2.push(sNum); }
        }
        if (nums2.length) snd('countMismatch');
        await save({ status: nums2.length ? 'applied' : S.rec.details.status, applied_at: nums2.length ? new Date().toISOString() : null, applied_by: by, numbers: nums2,
          deficit_number: dNum, surplus_number: sNum, settle_status: sNum ? 'pending_receive' : null, failed: R2.failed || [] }, nums2.length ? 'اعتماد التسوية' : null, nums2.join(' + '));
        if (nums2.length) audit('stock_count_apply', nums2.join(' + '));
        if (dNum) {
          var _items = minus.map(function (i) { return { diff: diffOf(i), id: i.id }; });
          var _cost = function (i) { var L = S.live[i.id] || {}; return Number(L.cost_price) || 0; };
          var _thr = null; try { var _tr = ((await sb('GET', '/rest/v1/gmt_settings?key=eq.inv_deficit_alert&select=value')) || {}).data; var _tv = _tr && _tr[0] && _tr[0].value; _thr = typeof _tv === 'string' ? JSON.parse(_tv) : _tv; } catch (_) {}
          var _info = deficitOver(_items, _thr, _cost);
          if (_info.over) offerLossReason(ctx, sb, dNum, _info, audit); }
        optLabel();
        await liveQty(S.items.filter(function (i) { return i.id; }).map(function (i) { return String(i.id); }));
        S.items.forEach(function (i) { if (i.id && S.live[i.id]) i.system = Number(S.live[i.id][bk]) || 0; });
        await loadRest(); paint();
        say(nums2.length ? '✅ ' + (dNum ? '🔻 فاتورة عجز ' + dNum + ' (خُصمت)' : '') + (dNum && sNum ? ' · ' : '') + (sNum ? '🔺 فاتورة تسوية جديدة ' + sNum + ' — بانتظار استلامها في نقطة «' + bn + '» (ومنها الباركودات)' : '') + ((R2.failed || []).length ? ' · تعذّر ' + R2.failed.length : '') : '❌ لم تصدر فاتورة');
        if (ctx.onApplied) try { ctx.onApplied({ numbers: nums2, deficit: dNum, surplus: sNum }); } catch (_) {}
        return;
      }
      var R = await GMTStock.rebuild({ branch: { key: bk, name: bn }, mode: 'local', by: by, receivedBy: by, titleTag: 'تسوية من الجرد',
        kind: 'فاتورة تسوية من الجرد — مطابقة #' + S.rec.id,
        lines: on.map(function (i) { return lineOf(i.id, i.name, afterOf(i)); }).concat(zr.map(function (p) { return lineOf(String(p.id), p.name, heldN(p.id)); })),
        onProgress: function (k, n, name) { say('🧾 ' + k + ' / ' + n + ' — ' + name); } });
      var nums = (R && R.numbers) || [];
      if (nums.length) snd('countMismatch');   /* (OWN-12#13) اعتُمدت تسويةٌ بفروقات ⇒ «الجرد غير مطابق» */
      await save({ status: nums.length ? 'applied' : S.rec.details.status, applied_at: nums.length ? new Date().toISOString() : null, applied_by: by, numbers: nums, failed: (R && R.failed) || [] }, nums.length ? 'اعتماد التسوية' : null, nums.join(' + '));
      if (nums.length) audit('stock_count_apply', nums.join(' + ')); optLabel();
      await liveQty(S.items.filter(function (i) { return i.id; }).map(function (i) { return String(i.id); }));
      S.items.forEach(function (i) { if (i.id && S.live[i.id]) i.system = Number(S.live[i.id][bk]) || 0; });
      await loadRest(); paint();
      say(nums.length ? '✅ صدرت فاتورة التسوية: ' + nums.join(' + ') + ' · طُبّق ' + R.applied + (R.failed.length ? ' · تعذّر ' + R.failed.length : '') : '❌ ' + ((R && R.error) || 'لم تُطبَّق'));
      if (ctx.onApplied) try { ctx.onApplied(R); } catch (_) {}
    });
    function lineOf(pid, name, after) { var L = S.live[pid] || {}; return { product_id: pid, name: name || L.name || '', barcode: L.barcode || '', image_url: (L.image_url && !/^data:/.test(L.image_url)) ? L.image_url : '', after: after, unit_cost: Number(L.cost_price) || 0 /* (د١) الكلفة الواصلة */, sale_price: Number(L.price) || 0 }; }
    /* ↩️ الرجوع إلى النسخة الاحتياطية: كلّ منتجٍ لمسته التسوية يعود لكمّيته قبلها — بفاتورة تسويةٍ عكسية */
    $('[data-revert]').onclick = guard(async function () {
      var det = S.rec.details || {}, bkp = det.backup || {}, ids = Object.keys(bkp); if (!ids.length) return;
      var t = 'استرجاع كمّيات «' + bn + '» كما كانت قبل التسوية (' + String(det.backup_at || '').slice(0, 16).replace('T', ' ') + '):\n' + ids.length + ' منتجاً — بفاتورة تسويةٍ عكسية.';
      var ok = global.GMTAsk && GMTAsk.confirm ? await GMTAsk.confirm(t, { title: '↩️ استرجاع النسخة الاحتياطية', okText: 'استرجاع' }) : global.confirm(t);
      if (!ok) return;
      var pw = global.GMTAuth && GMTAuth.ask ? await GMTAuth.ask('sovereign', '🔒 استرجاع نسخة «' + bn + '» قبل التسوية') : true; if (!pw) return;
      await liveQty(ids);
      var by = ctx.operator || 'الأدمن';
      var R = await GMTStock.rebuild({ branch: { key: bk, name: bn }, mode: 'local', by: by, receivedBy: by, titleTag: 'استرجاع ما قبل التسوية', kind: 'استرجاع النسخة الاحتياطية — مطابقة #' + S.rec.id,
        lines: ids.map(function (pid) { return lineOf(pid, '', Number(bkp[pid]) || 0); }), onProgress: function (k, n, name) { say('↩️ ' + k + ' / ' + n + ' — ' + name); } });
      var nums = (R && R.numbers) || [];
      if (nums.length || (R && R.ok)) { await save({ reverted_at: new Date().toISOString(), reverted_by: by, revert_numbers: nums, status: 'draft' }, 'استرجاع النسخة الاحتياطية', nums.join(' + ')); audit('stock_count_revert', nums.join(' + ')); optLabel(); }
      await liveQty(S.items.filter(function (i) { return i.id; }).map(function (i) { return String(i.id); }));
      S.items.forEach(function (i) { if (i.id && S.live[i.id]) i.system = Number(S.live[i.id][bk]) || 0; });
      await loadRest(); paint();
      say(R && R.ok ? '↩️ عادت الكمّيات كما كانت — ' + (nums.join(' + ') || 'لا فرق') : '❌ ' + ((R && (R.error || (R.failed[0] && R.failed[0].why))) || 'تعذّر'));
    });
    /* 🏷️ باركودات الفاتورة: كلّ منتجٍ مربوط بعدده الكلّي (المحلّ + المستودع) */
    $('[data-labels]').onclick = function () {
      var it = S.items.filter(function (i) { return i.id && i.actual > 0; }).map(function (i) { var L = S.live[i.id] || {}; return { name: i.name || L.name || '', barcode: L.barcode || '', qty: i.actual }; }).filter(function (x) { return x.barcode; });
      var miss = S.items.filter(function (i) { return i.actual > 0 && (!i.id || !(S.live[i.id] || {}).barcode); }).length;
      if (!it.length) { say('لا منتجات مربوطة بباركود'); return; }
      if (global.GMTLabels && GMTLabels.openSheet && GMTLabels.openSheet(it, { title: 'ملصقات باركود — فاتورة تسوية «' + bn + '» #' + S.rec.id })) say('🏷️ ' + it.length + ' منتجاً · ' + it.reduce(function (s, x) { return s + x.qty; }, 0) + ' ملصقاً' + (miss ? ' · ' + miss + ' سطراً بلا باركود (غير مربوط) لم يُطبع' : ''));
      else say('⚠️ وحدة الملصقات لم تُحمَّل');
    };
    /* 🖨️ فاتورة التسوية للطباعة: العدد الكلّي مقابل الموجود حاليّاً · غير المعرّف بصورته وعدده · ما لم يُعدّ */
    $('[data-print]').onclick = function () {
      var w = global.open('', '_blank'); if (!w) { say('⚠️ اسمح بالنوافذ المنبثقة للطباعة'); return; }
      var row = function (i, n) { var d = diffOf(i), img = (i.photos && i.photos[0]) || (i.pages && i.pages[0]) || ((S.live[i.id] || {}).image_url) || '';
        return '<tr><td>' + n + '</td><td>' + (img ? '<img src="' + esc(img) + '">' : '') + '</td><td><b>' + esc(i.name || '— غير معرّف —') + '</b><div class="s">' + esc(i.counted_as) + '</div></td><td>' + (i.shop == null ? '—' : i.shop) + '</td><td>' + (i.store == null ? '—' : i.store) + '</td><td class="b">' + (i.actual == null ? '—' : i.actual) + '</td><td>' + (i.system == null ? '—' : i.system) + '</td><td class="' + (d < 0 ? 'm' : d > 0 ? 'p' : '') + '">' + (d == null ? '—' : (d > 0 ? '+' : '') + d) + '</td><td class="s">' + (i.include ? '' : 'مستثنى · ') + esc(i.note || '') + '</td></tr>'; };
      var linked = S.items.filter(function (i) { return i.id; }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'ar'); });
      var unk = S.items.filter(function (i) { return !i.id; });
      var head = '<tr><th>#</th><th>صورة</th><th>المنتج</th><th>المحلّ</th><th>المستودع</th><th>العدد الكلّي</th><th>الموجود حاليّاً</th><th>الفرق</th><th>ملاحظة</th></tr>';
      w.document.write('<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>فاتورة تسوية ' + esc(bn) + ' #' + S.rec.id + '</title><style>body{font-family:Cairo,Tahoma,sans-serif;margin:14px;color:#111}h1{font-size:18px;margin:0 0 4px}h2{font-size:15px;margin:18px 0 6px}.meta{font-size:12px;color:#444}table{width:100%;border-collapse:collapse;font-size:11.5px}th,td{border:1px solid #bbb;padding:3px 5px;text-align:center;vertical-align:middle}th{background:#f1f5f9}td:nth-child(3){text-align:right}img{width:46px;height:46px;object-fit:cover;border-radius:4px}.b{font-weight:800}.m{color:#b91c1c;font-weight:800}.p{color:#1d4ed8;font-weight:800}.s{font-size:10px;color:#555;text-align:right}@media print{button{display:none}tr{page-break-inside:avoid}}</style></head><body>' +
        '<button onclick="print()">🖨️ طباعة</button><h1>🧾 فاتورة تسوية من الجرد — ' + esc(bn) + ' · مسودة #' + S.rec.id + '</h1><div class="meta">' + esc((S.rec.details.sources || []).map(function (s) { return s.label; }).join(' + ')) + ' · العدد الكلّي = مجموع الملفات · الموجود حاليّاً = مخزون النظام لحظة الطباعة · ' + new Date().toLocaleString('ar-SY') + '</div>' +
        '<h2>① المنتجات المعرّفة (' + linked.length + ')</h2><table data-gmt-notools>' + head + linked.map(function (i, k) { return row(i, k + 1); }).join('') + '</table>' +
        '<h2>② معدودٌ غير معرّف — الاسم أو الربط من المالك (' + unk.length + ')</h2><table data-gmt-notools>' + head + unk.map(function (i, k) { return row(i, k + 1); }).join('') + '</table>' +
        '<h2>③ في النظام ولم يُعدّ — يصير 0 عند تصفير الفرع (' + S.rest.length + ')</h2><table data-gmt-notools><tr><th>#</th><th>صورة</th><th>المنتج</th><th>الموجود حاليّاً</th></tr>' + S.rest.map(function (p, k) { return '<tr><td>' + (k + 1) + '</td><td>' + (p.image_url ? '<img src="' + esc(p.image_url) + '">' : '') + '</td><td>' + esc(p.name) + '</td><td class="m">' + (Number(p[bk]) || 0) + '</td></tr>'; }).join('') + '</table></body></html>');
      w.document.close();
    };
    await load((ctx.pick && recs.find(function (r) { return String(r.id) === String(ctx.pick); })) || recs.find(function (r) { return r.details.status === 'submitted'; }) || recs.find(function (r) { return r.details.status === 'draft'; }) || recs[0]);
    $('[data-draft]').value = String(S.rec.id);
  }
  global.GMTReconcile = { open: open, close: close, _deficitOver: deficitOver, _offerLoss: offerLossReason };
})(window);
