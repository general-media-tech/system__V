/* ═════════════════════════════════════════════════════════════════════
   gmt-scanrecv.js — الاستلام بالمسح (P4 · A1004 · الخطّة 1.6 · TASK-A0587 «جهاز إدارة المستودعات» · طابور Q1)
   «الموظّف يمسح كلّ قطعة ⇐ يظهر المنتج ⇐ عدد ⇐ مطابقة الفاتورة ⇐ صحّ/نقص/زيادة».
   لا مسار مخزون جديد: المسح يعبّي خانات «ينقل الآن» بنافذة «وصلت» نفسها ⇒ ✅ نفّذ الترحيل ⇒ executeArrival
   (الإدخال مرّة واحدة · دفتر stock_receipts · الختم فقط عند الوصول الكامل) — كما هو.

   GMTScanRecv.index(items) ⇒ فهرس الباركودات (يتسامح بصفر EAN/UPC البادئ وبالمسافات والحروف الكبيرة)
   GMTScanRecv.match(code, idx) ⇒ pid | null           (صافٍ · يُختبر بلا متصفّح)
   GMTScanRecv.summary(counts, need) ⇒ { scanned, need, ok, short:[pid], over:[pid] }
   (LNS-F47 · seq 2636) امسح ⇐ «كم قطعة؟» ⇐ مقارنة فورية مع الفاتورة. مو إجباري. أوّل مسحة بتبلّش العدّ لحالها · «صوّر المنتج» بفواتير الاستلام بس (GMTGuidePhoto)
   GMTScanRecv.check({ title, label, items:[{id,name,barcode,qty,image_url}], onSave(report), onReceive() }) — نفس العدّ لفاتورة نقل (بلا أيّ تغيير بالمخزون)
   GMTScanRecv.attach(ov, items, { remainOf(pid), extraBarcodes(pid), productOf(pid), label }) — شريط المسح فوق جدول «وصلت»
   ═════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTScanRecv) return;
  function normCode(c) { return String(c == null ? '' : c).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/\s+/g, '').toUpperCase(); }
  function variants(c) { c = normCode(c); if (!c) return []; var v = [c]; if (/^\d+$/.test(c)) { var t = c.replace(/^0+/, ''); if (t && t !== c) v.push(t); if (c.length === 12) v.push('0' + c); } return v; }
  function index(items, extra) {
    var idx = Object.create(null);
    (items || []).forEach(function (it) {
      if (!it || it.id == null || String(it.id) === '') return;
      var codes = [it.barcode, g.GMTOldCodes ? g.GMTOldCodes.to(it.barcode) : ''].concat(extra ? (extra(String(it.id)) || []) : []).filter(Boolean);
      codes.forEach(function (c) { variants(c).forEach(function (v) { if (!idx[v]) idx[v] = String(it.id); }); });
    });
    return idx;
  }
  function match(code, idx) { var v = variants(code); for (var i = 0; i < v.length; i++) if (idx[v[i]]) return idx[v[i]]; return null; }
  function summary(counts, need) {
    var s = { scanned: 0, need: 0, ok: 0, short: [], over: [] };
    Object.keys(need).forEach(function (pid) {
      var n = Number(need[pid]) || 0, c = Number(counts[pid]) || 0; s.need += n; s.scanned += c;
      if (c === n) s.ok++; else if (c < n) s.short.push(pid); else s.over.push(pid);
    });
    return s;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function cue(n) { try { if (g.GMTSound && GMTSound.cue) GMTSound.cue(n); } catch (_) {} try { if (navigator.vibrate) navigator.vibrate(n === 'error' ? [60, 40, 60] : 25); } catch (_) {} }

  function attach(ov, items, o) {
    o = o || {};
    var body = ov.querySelector('#arr-body'); if (!body) return null;
    var scroll = body.closest('.overflow-auto'); if (!scroll || !scroll.parentNode) return null;
    var host = document.createElement('div'); host.setAttribute('data-sr', '');
    host.style.cssText = 'border:1.5px dashed #0f1219;border-radius:14px;padding:10px 12px;margin-bottom:10px;background:#f8fafc';
    host.innerHTML = '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button type="button" data-sr-start style="background:#0f1219;color:#fff;border:0;border-radius:10px;padding:8px 12px;font:inherit;font-size:13px;font-weight:900;cursor:pointer">📷 تقفيل بالمسح</button>' +
      '<span style="font-size:11.5px;color:#475569">امسح أيّ قطعة وبيبلّش العدّ لحاله. مو إجباري: إذا وصل كلّ شي اترك الكمّيات متل ما هي.</span></div><div data-sr-box style="display:none;margin-top:8px">' +
      '<div style="display:flex;gap:6px"><input data-sr-in placeholder="امسح القطعة، أو اكتب باركودها" aria-label="باركود القطعة" autocomplete="off" style="flex:1;border:1.5px solid #cbd5e1;border-radius:10px;padding:9px 11px;font:inherit;font-size:14px;direction:ltr;text-align:right">' +
      '<button type="button" data-sr-cam style="border:1.5px solid #cbd5e1;background:#fff;border-radius:10px;padding:0 12px;font:inherit;font-size:16px;cursor:pointer" title="كاميرا">📷</button><button type="button" data-sr-undo style="border:1.5px solid #cbd5e1;background:#fff;border-radius:10px;padding:0 10px;font:inherit;font-size:12px;font-weight:800;cursor:pointer" title="تراجع عن آخر مسحة">↶</button></div>' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px"><label style="display:flex;gap:5px;align-items:center;font-size:12px;font-weight:800;color:#334155;cursor:pointer"><input type="checkbox" data-sr-blind> 🙈 عدّ أعمى (كمّية الفاتورة مخفيّة لحدّ ما تخلّص)</label><button type="button" data-sr-lens style="border:1.5px solid #cbd5e1;background:#fff;border-radius:10px;padding:4px 10px;font:inherit;font-size:12px;font-weight:800;cursor:pointer" title="صوّر القطعة ⇐ بتطلع من أصناف هالفاتورة ⇐ اكتب العدد ⇐ اللي بعدها">🔍 صوّر القطع بالعدسة</button><button type="button" data-sr-reveal style="display:none;border:0;background:#0f1219;color:#fff;border-radius:10px;padding:5px 12px;font:inherit;font-size:12.5px;font-weight:900;cursor:pointer">👁️ خلّصت العدّ — قارن مع الفاتورة</button></div>' +
      '<div data-sr-one></div><div data-sr-draft></div><div data-sr-q></div><div data-sr-last style="min-height:1.6em;margin-top:6px;font-size:13px;font-weight:900"></div><div data-sr-sum style="font-size:12.5px;font-weight:800;color:#334155"></div><div data-sr-unk style="font-size:12px;color:#b91c1c;font-weight:700;margin-top:4px"></div></div>';
    scroll.parentNode.insertBefore(host, scroll);
    var FB = null; if (items.length >= 5) { var mk = function () { if (body.isConnected) FB = g.GMTInvSearch.bar({ key: 'recv', host: scroll.parentNode, before: scroll, tbody: function () { return body; }, data: function (i, tr) { return tr && tr.dataset.pid ? Object.assign({}, itemOf(tr.dataset.pid), { serials: [], notes: ((o.extraBarcodes && o.extraBarcodes(tr.dataset.pid)) || []).join(' ') }) : {}; }, chips: ['left', 'over'] }); };   /* (PUR-F86) بحث جوّا نافذة الوصول والتقفيل */
      if (g.GMTInvSearch) setTimeout(mk, 0); else { var fs = document.createElement('script'); fs.src = 'gmt-invsearch.js?v=20261215b3034'; fs.onload = mk; document.head.appendChild(fs); } }
    var idx = index(items, o.extraBarcodes), counts = {}, need = {}, names = {}, unknown = [], hist = [], on = false, confirmSeq = 0, blind = false, revealed = false; /* (SH-D16c) لا ينطبق: hist سجلّ مسح لحظيّ append-only بلا timestamp؛ ترتيبه هو تسلسل المسح لا قائمة سجلات تاريخية */
    var blindPref = function () { try { return localStorage.getItem('gmt_blind_recv') === '1'; } catch (_) { return false; }   /* (seq 2636) المقارنة فوراً هي الأصل */ };
    var bx = host.querySelector('[data-sr-blind]'); blind = o.blind != null ? !!o.blind : blindPref(); bx.checked = blind;
    bx.addEventListener('change', function () { blind = bx.checked; revealed = false; try { localStorage.setItem('gmt_blind_recv', blind ? '1' : '0'); } catch (_) {} paint(); });
    items.forEach(function (it) { var pid = String(it.id), r = o.remainOf ? o.remainOf(pid) : (Number(it.qty) || 0); if (r > 0) { need[pid] = r; counts[pid] = 0; names[pid] = it.name || pid; } });
    /* (seq 2532) مسودّة العدّ على الجهاز: مكالمة أو تحديث بنصّ مئات القطع ما بيضيّع شي. المتبقّي تغيّر (انترحّل جزء) ⇐ المسودّة القديمة ما بترجع، حتى ما تنعدّ القطع مرّتين */
    var DK = o.label ? 'gmt_recv_draft:' + o.label : '', needSig = JSON.stringify(need), restoring = false;
    function save() {
      if (!DK || !on || restoring) return;
      var c = {}, d = {}; Object.keys(counts).forEach(function (k) { if (counts[k] > 0) c[k] = counts[k]; });
      body.querySelectorAll('tr[data-pid]').forEach(function (tr) { var x = tr.querySelector('[data-dest]'); if (x) d[tr.dataset.pid] = x.value; });
      try { localStorage.setItem(DK, JSON.stringify({ sig: needSig, c: c, u: unknown, h: hist.slice(-60), d: d, rev: revealed, at: Date.now() })); delete host.dataset.nosave; }
      catch (_) { if (!host.dataset.nosave) { host.dataset.nosave = '1'; host.querySelector('[data-sr-draft]').innerHTML = '<div style="background:#fef2f2;color:#991b1b;border-radius:10px;padding:8px 10px;margin-top:6px;font-size:12.5px;font-weight:900">⚠️ الهاتف ما عم يحفظ العدّ (الذاكرة ممتلئة). لا تسكّر الصفحة قبل الترحيل.</div>'; } }
    }
    function scanned() { return Object.keys(counts).reduce(function (a, k) { return a + counts[k]; }, 0) + unknown.length; }
    function resetCount() { on = true; revealed = false; delete host.dataset.ack; confirmSeq++; delete host.dataset.confirming; Object.keys(counts).forEach(function (k) { counts[k] = 0; }); unknown = []; hist = []; one(null); host.querySelector('[data-sr-draft]').innerHTML = ''; host.querySelector('[data-sr-box]').style.display = ''; paint(); host.querySelector('[data-sr-in]').focus(); }
    function askReset() {
      if (!scanned()) return resetCount();
      if (!g.GMTAsk || typeof GMTAsk.confirm !== 'function') { host.querySelector('[data-sr-last]').textContent = 'في عدّ شغّال — كمّل عليه.'; return; }
      /* (SH-F08) العدّ مسوّدة على الجهاز (ما انرحّل شي) ⇒ فوراً + تراجع */
      if (g.GMTUndoCore && GMTUndoCore.offer) {
        var n0 = scanned(), c0 = Object.assign({}, counts), u0 = unknown.slice(), h0 = hist.slice(), r0 = revealed; resetCount();
        GMTUndoCore.offer('scanrecv', { label: 'انمحى العدّ (' + n0 + ' قطعة) وبلّشنا من الصفر', undo: function () {
          if (!host.isConnected) throw new Error('شاشة الاستلام تسكّرت'); if (scanned() || !on) throw new Error('بلّشت عدّ جديد، فما لمسته');
          Object.keys(c0).forEach(function (k) { counts[k] = c0[k]; }); unknown = u0; hist = h0; revealed = r0; paint(); save(); } });
        return;
      }
      GMTAsk.confirm('معدود لهلّق ' + scanned() + ' قطعة. بدّك تمحيهم وتبلّش العدّ من الصفر؟', { title: 'الاستلام بالمسح' }).then(function (y) { if (y) resetCount(); });
    }
    function restore() {
      if (!DK) return; var j = null; try { j = JSON.parse(localStorage.getItem(DK) || 'null'); } catch (_) {}
      if (!j || !j.c) return;
      if (j.sig !== needSig || !(Date.now() - j.at < 7 * 864e5)) { try { localStorage.removeItem(DK); } catch (_) {} return; }
      restoring = true;
      Object.keys(j.c).forEach(function (k) { if (need[k] != null) counts[k] = Math.max(0, Math.floor(Number(j.c[k]) || 0)); });
      unknown = Array.isArray(j.u) ? j.u.map(String) : []; hist = Array.isArray(j.h) ? j.h : []; revealed = !!j.rev;
      if (!scanned()) { restoring = false; return; }
      Object.keys(j.d || {}).forEach(function (k) { var tr = row(k), x = tr && tr.querySelector('[data-dest]'); if (x && !x.disabled && [].some.call(x.options, function (q) { return q.value === j.d[k]; })) x.value = j.d[k]; });
      on = true; host.querySelector('[data-sr-box]').style.display = ''; paint(); restoring = false;
      var m = Math.round((Date.now() - j.at) / 60000), ago = m < 1 ? 'هلّق' : m < 60 ? 'قبل ' + m + ' دقيقة' : m < 1440 ? 'قبل ' + Math.round(m / 60) + ' ساعة' : 'قبل ' + Math.round(m / 1440) + ' يوم';
      host.querySelector('[data-sr-draft]').innerHTML = '<div style="background:#ecfdf5;color:#065f46;border-radius:10px;padding:8px 10px;margin-top:6px;font-size:12.5px;font-weight:900;line-height:1.8">↩️ رجّعنا عدّك: ' + scanned() + ' قطعة (آخر مسحة ' + ago + '). كمّل من محلّ ما وقفت. <button type="button" data-sr-zero style="border:1px solid #065f46;background:#fff;color:#065f46;border-radius:8px;padding:4px 9px;font:inherit;font-size:12px;cursor:pointer">ابدأ من الصفر</button></div>';
    }
    function row(pid) { return body.querySelector('tr[data-pid="' + (g.CSS && CSS.escape ? CSS.escape(pid) : pid) + '"]'); }
    function paint() { try { paint0(); if (FB) FB.run(); } finally { save(); } }
    function paint0() {
      Object.keys(need).forEach(function (pid) {
        var tr = row(pid); if (!tr) return; var inp = tr.querySelector('[data-mv]'), c = counts[pid], n = need[pid];
        if (inp) inp.value = Math.min(c, n);   /* الترحيل ما بيتجاوز المطلوب — الزيادة بتنذكر لتسوّيها */
        var b = tr.querySelector('[data-sr-badge]'); if (!b) { b = document.createElement('div'); b.setAttribute('data-sr-badge', ''); b.style.cssText = 'font-size:11px;font-weight:900;margin-top:2px'; tr.cells[0].appendChild(b); }
        if (blind && !revealed) { b.textContent = '🔢 ' + c; b.style.color = '#334155'; tr.style.background = ''; }   /* (WAREH-D01) أعمى: بلا كمّية الفاتورة ولا ✅/⚠️ */
        else { b.textContent = (c === n ? '✅ ' : c > n ? '⚠️ زيادة · ' : '⏳ ') + c + '/' + n; b.style.color = c === n ? '#15803d' : c > n ? '#b45309' : '#64748b';
        tr.style.background = c === n ? '#f0fdf4' : c > n ? '#fffbeb' : ''; }
      });
      var s = summary(counts, need);
      var tbl = body.closest('table'); if (tbl) { tbl.classList.toggle('sr-blind', !!(blind && !revealed && on)); if (!document.getElementById('sr-blind-css')) { var st0 = document.createElement('style'); st0.id = 'sr-blind-css'; st0.textContent = 'table.sr-blind th:nth-child(2),table.sr-blind th:nth-child(3),table.sr-blind th:nth-child(4),table.sr-blind td:nth-child(2),table.sr-blind td:nth-child(3),table.sr-blind td:nth-child(4){visibility:hidden}'; document.head.appendChild(st0); } }
      var rv = host.querySelector('[data-sr-reveal]'); if (rv) rv.style.display = (blind && !revealed && on) ? '' : 'none';
      if (blind && !revealed) { host.querySelector('[data-sr-sum]').textContent = 'مسحت ' + s.scanned + ' قطعة · ' + Object.keys(counts).filter(function (k) { return counts[k] > 0; }).length + ' صنف (الكمّيات المطلوبة مخفيّة)'; host.querySelector('[data-sr-unk]').textContent = unknown.length ? '❓ مو بالفاتورة: ' + unknown.slice(-8).join(' · ') : ''; return; }
      host.querySelector('[data-sr-sum]').textContent = 'مسحت ' + s.scanned + ' من ' + s.need + ' قطعة · ✅ كامل ' + s.ok + ' صنف' + (s.short.length ? ' · ⏳ ناقص ' + s.short.length : '') + (s.over.length ? ' · ⚠️ زيادة ' + s.over.length : '') + (unknown.length ? ' · ❓ غير معروف ' + unknown.length : '');
      host.querySelector('[data-sr-unk]').textContent = unknown.length ? '❓ مو بالفاتورة: ' + unknown.slice(-8).join(' · ') : '';
    }
    /* (WAREH-D01 ٣) قطعة بلا باركود ⇒ بتنعدّ بالمعرّف (العدسة) — نفس منطق المسح */
    function countPid(pid, nm, n) {
      n = Math.max(1, Math.floor(Number(n) || 1));
      delete host.dataset.ack; confirmSeq++; delete host.dataset.confirming;
      var last = host.querySelector('[data-sr-last]'); on = true; host.querySelector('[data-sr-box]').style.display = '';
      if (need[pid] == null) { last.innerHTML = '<span style="color:#b91c1c">❓ ' + esc(nm || pid) + ' — مو بالفاتورة</span>'; unknown.push(String(nm || pid)); cue('error'); paint(); return; }
      counts[pid] += n; hist.push({ p: pid, n: n }); last.innerHTML = '<span style="color:#15803d">✓ ' + esc(names[pid]) + ' — ' + counts[pid] + (blind && !revealed ? '' : '/' + need[pid]) + ' (بالعدسة)</span>'; cue('scan'); paint();
    }
    /* (WAREH-D01 ١+٢) كشف المقارنة بعد العدّ الأعمى + توثيق العجز/الزيادة بسجلّ التدقيق (كرتونة كاملة بلا تصوير ⇒ عجز موثَّق) */
    function reveal() {
      revealed = true; paint();
      var s = summary(counts, need), lines = [];
      s.short.forEach(function (pid) { lines.push((names[pid] || pid) + ': مطلوب ' + need[pid] + ' · عدّيت ' + counts[pid] + ' ⇒ عجز ' + (need[pid] - counts[pid])); });
      s.over.forEach(function (pid) { lines.push((names[pid] || pid) + ': مطلوب ' + need[pid] + ' · عدّيت ' + counts[pid] + ' ⇒ زيادة ' + (counts[pid] - need[pid])); });
      host.dataset.blindDiff = lines.length ? lines.join(' | ') : '';
      try { if (g.GMTAudit && GMTAudit.log) GMTAudit.log({ action: 'blind_receive', entity: 'stock_receipts', entityName: 'استلام أعمى', reason: lines.length ? lines.join(' | ').slice(0, 900) : 'مطابق بالكامل · ' + s.scanned + ' قطعة' }); } catch (_) {}
      host.querySelector('[data-sr-last]').innerHTML = lines.length ? '<span style="color:#b45309">⚠️ فروقات انسجّلت: ' + esc(lines.join(' · ')) + '</span>' : '<span style="color:#15803d">✅ العدّ مطابق للفاتورة</span>' + '<div data-sr-notyet style="margin-top:6px;padding:8px 10px;border-radius:10px;background:#fef9c3;color:#713f12;font-weight:900">⚠️ لسّا ما دخل شي للمخزون. اضغط «نفّذ الترحيل» ليدخل.</div>';
      try { host.querySelector('[data-sr-notyet]').scrollIntoView({ block: 'center' }); } catch (_) {}
    }
    /* ── (seq 2475 «جرد الاستلام في تصوير كل قطعه») صوّر ⇐ أصناف هالفاتورة بس ⇐ العدد ⇐ اللي بعدها. اللي ما عرفتها العدسة بتنختار من القائمة وبتتعلّمها، واللي مو بالفاتورة بتنحفظ صورتها.
       كان الزرّ يقول «لسّا ما تحمّلت» دايماً: المشتريات بتحمّل gmt-lens.js عند الطلب بس. ── */
    function itemOf(pid) { return items.filter(function (it) { return String(it.id) === pid; })[0] || {}; }
    function prodOf(it) {
      var p = (o.productOf && o.productOf(String(it.id))) || {};
      return { id: it.id, name: it.name || p.name, barcode: it.barcode || p.barcode || '', image_url: it.image_url || it.image || p.image_url || '', images: p.images, images_hidden: p.images_hidden, alt_names: p.alt_names, brand: p.brand, compat: p.compat, category: p.category, group_name: p.group_name, cat_sub: p.cat_sub };
    }
    function openLens(opts) {
      if (g.GMTLens && GMTLens.open) return GMTLens.open(opts);
      if (typeof g.gmtLensOpen === 'function') return g.gmtLensOpen(opts);
      var l = host.querySelector('[data-sr-last]'); l.textContent = '⏳ عم تتحمّل العدسة…';
      var sc = document.createElement('script'); sc.src = 'gmt-lens.js?v=20261215b3034';
      sc.onload = function () { l.textContent = ''; GMTLens.open(opts); }; sc.onerror = function () { l.textContent = 'ما انحمّلت العدسة — تأكّد من النت وجرّب مرّة تانية'; };
      document.head.appendChild(sc);
    }
    function by() { try { return (g.GMTRole && GMTRole.name && GMTRole.name()) || ''; } catch (_) { return ''; } }
    function lens() {
      qbox('');
      var list = items.filter(function (it) { return need[String(it.id)] != null; }).map(prodOf);
      openLens({ products: function () { return list; }, includeTransit: true, by: by(), source: ('استلام ' + (o.label || '')).trim(), onPick: function (p) { if (p && p.id != null) which(String(p.id)); } });
      /* زرّ «ما لقيتها» داخل العدسة (بلا لمس gmt-lens.js): اللقطة وبصمتها من root._S */
      var t0 = Date.now(), iv = setInterval(function () {
        var R = document.getElementById('gmt-lens'); if (!R) { if (Date.now() - t0 > 20000) clearInterval(iv); return; }
        clearInterval(iv); if (R.querySelector('[data-sr-none]')) return;
        var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-sr-none', ''); b.textContent = '❓ ما لقيتها — اختارها من الفاتورة';
        b.style.cssText = 'display:block;width:100%;margin-top:8px;background:#0f1219;color:#fff;border:0;border-radius:12px;padding:12px;font:inherit;font-size:13.5px;font-weight:900;cursor:pointer';
        b.onclick = function () { var S = R._S || {}, info = { vec: S.vec, words: S.words, canvas: S.shot, logP: S.logP || null }; if (R._gmtClose) R._gmtClose(); else R.remove(); manual(info); };
        var res = R.querySelector('[data-res]'); if (res && res.parentNode) res.parentNode.insertBefore(b, res.nextSibling);
      }, 120);
    }
    function qbox(h) { var q = host.querySelector('[data-sr-q]'); q.innerHTML = h ? '<div style="border:2px solid #0f1219;border-radius:12px;padding:10px;margin-top:8px;background:#fff">' + h + '</div>' : ''; if (h) try { q.scrollIntoView({ block: 'nearest' }); } catch (_) {} return q; }
    var BTN = 'border:1.5px solid #cbd5e1;background:#fff;border-radius:10px;padding:9px 12px;font:inherit;font-size:13px;font-weight:900;cursor:pointer';
    function thumb(it) { var u = String(it.image_url || it.image || '').replace(/\/img\/p\/(.+)\.(?:jpe?g|png|webp)$/i, '/img/t/$1.webp'); return u ? '<img src="' + esc(u) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'" style="width:44px;height:44px;object-fit:contain;border-radius:8px;background:#f8fafc;flex-shrink:0">' : '<span style="width:44px;flex-shrink:0"></span>'; }
    /* نفس الصورة لعدّة قياسات (فلاتر 43…82mm): الصورة ما بتفرّق بينهم ⇐ بنسأل أيّ واحد */
    function stem(n) { return String(n || '').replace(/(قطر\s*)?\d+(\.\d+)?\s*(mm|مم|ملم)/gi, '').replace(/\s+/g, ' ').trim(); }
    function which(pid) {
      var me = itemOf(pid), im = String(me.image_url || ''), st = stem(me.name);
      var sib = items.filter(function (it) { return need[String(it.id)] != null && (String(it.id) === pid || (im && String(it.image_url || '') === im) || (st !== String(me.name || '').trim() && stem(it.name) === st)); });
      if (sib.length < 2) return askQty(pid);
      var q = qbox('<div style="font-size:13px;font-weight:900;margin-bottom:6px">هالصنف إله أكتر من قياس. أيّ واحد بإيدك؟</div><div style="display:flex;flex-wrap:wrap;gap:6px">' + sib.map(function (it) { return '<button type="button" data-w="' + esc(it.id) + '" style="' + BTN + '">' + esc(it.name) + '</button>'; }).join('') + '</div>');
      q.querySelectorAll('[data-w]').forEach(function (b) { b.onclick = function () { askQty(b.getAttribute('data-w')); }; });
    }
    function askQty(pid) {
      var it = itemOf(pid), left = need[pid] - counts[pid], open = !(blind && !revealed);
      var q = qbox('<div style="display:flex;gap:8px;align-items:center">' + thumb(it) + '<b style="font-size:13.5px;min-width:0;overflow-wrap:anywhere">' + esc(names[pid]) + '</b></div>' +
        '<div style="display:flex;gap:6px;align-items:center;margin:8px 0;flex-wrap:wrap"><span style="font-size:13px;font-weight:900">كم قطعة؟</span><button type="button" data-m style="' + BTN + '" aria-label="نقّص">−</button><input data-n inputmode="numeric" value="1" aria-label="العدد" style="width:70px;text-align:center;border:1.5px solid #cbd5e1;border-radius:10px;padding:8px;font:inherit;font-size:17px;font-weight:900"><button type="button" data-p style="' + BTN + '" aria-label="زِد">+</button>' +
        (open && left > 1 ? '<button type="button" data-all style="' + BTN + '">كلّ الباقي ' + left + '</button>' : '') + '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" data-next style="' + BTN + ';background:#15803d;border-color:#15803d;color:#fff">✅ سجّل وصوّر اللي بعدها</button><button type="button" data-fin style="' + BTN + '">سجّل بس</button><button type="button" data-no style="' + BTN + '">إلغاء</button></div>');
      var inp = q.querySelector('[data-n]'), val = function () { var v = String(inp.value).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }).trim(); return /^\d{1,5}$/.test(v) && Number(v) > 0 ? Number(v) : 0; };
      q.querySelector('[data-m]').onclick = function () { inp.value = Math.max(1, val() - 1); }; q.querySelector('[data-p]').onclick = function () { inp.value = val() + 1; };
      var al = q.querySelector('[data-all]'); if (al) al.onclick = function () { inp.value = left; };
      function go(next) { var n = val(); if (!n) { inp.style.borderColor = '#dc2626'; inp.focus(); return; } qbox(''); countPid(pid, names[pid], n); if (next) lens(); }
      q.querySelector('[data-next]').onclick = function () { go(true); }; q.querySelector('[data-fin]').onclick = function () { go(false); }; q.querySelector('[data-no]').onclick = function () { qbox(''); };
      inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); go(false); } }; inp.focus(); try { inp.select(); } catch (_) {}
    }
    function manual(info) {
      var L = g.GMTLensLocal, open = items.filter(function (it) { return need[String(it.id)] != null; });
      var q = qbox('<div style="font-size:13px;font-weight:900;margin-bottom:6px">اختار القطعة من أصناف الفاتورة، والعدسة بتتعلّمها للمرّة الجاية:</div><input data-f placeholder="فتّش بالاسم…" style="width:100%;box-sizing:border-box;border:1.5px solid #cbd5e1;border-radius:10px;padding:8px 10px;font:inherit;font-size:14px;margin-bottom:6px"><div data-l style="max-height:260px;overflow:auto"></div>' +
        '<div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"><button type="button" data-alien style="' + BTN + ';color:#b91c1c">🚫 مو بهالفاتورة أصلاً</button><button type="button" data-re style="' + BTN + '">🔄 صوّرها من جديد</button></div>');
      var nrm = function (x) { return String(x || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي'); };
      function paintL(t) {
        var w = nrm(t).split(/\s+/).filter(Boolean);
        q.querySelector('[data-l]').innerHTML = open.filter(function (it) { var n = nrm(it.name + ' ' + (it.barcode || '')); return w.every(function (x) { return n.indexOf(x) >= 0; }); })
          .sort(function (a, b) { return (counts[String(a.id)] ? 1 : 0) - (counts[String(b.id)] ? 1 : 0); })
          .map(function (it) { return '<button type="button" data-i="' + esc(it.id) + '" style="display:flex;width:100%;gap:8px;align-items:center;text-align:right;border:0;border-bottom:1px solid #f1f5f9;background:#fff;padding:6px;font:inherit;font-size:13px;font-weight:800;cursor:pointer">' + thumb(it) + '<span style="min-width:0;overflow-wrap:anywhere">' + esc(it.name) + (counts[String(it.id)] ? ' <small style="color:#15803d">✓ ' + counts[String(it.id)] + '</small>' : '') + '</span></button>'; }).join('') || '<div style="padding:10px;font-size:13px;color:#64748b">ما في صنف بهالاسم بالفاتورة</div>';
        q.querySelectorAll('[data-i]').forEach(function (b) { b.onclick = function () {
          var pid = b.getAttribute('data-i'), it = itemOf(pid);
          if (L && info.vec) L.addSample({ id: it.id, name: it.name }, info.vec, { admin: true, by: by() || null, source: ('استلام ' + (o.label || '')).trim(), words: info.words, canvas: info.canvas });
          if (L && info.logP) info.logP.then(function (id) { if (id) L.logPatch(id, { picked_id: pid, picked_name: String(it.name || '').slice(0, 120), picked_rank: 0 }); });
          askQty(pid);
        }; });
      }
      paintL(''); q.querySelector('[data-f]').oninput = function () { paintL(this.value); };
      q.querySelector('[data-re]').onclick = lens;
      q.querySelector('[data-alien]').onclick = function () {
        var tag = '📸 قطعة غريبة ' + (unknown.length + 1), row = { typed: ('مو بفاتورة ' + (o.label || '')).trim() };
        unknown.push(tag); hist.push({ u: tag }); on = true; paint(); cue('error'); qbox('');
        var last = host.querySelector('[data-sr-last]'); last.innerHTML = '<span style="color:#b91c1c">❓ ' + tag + ' — مو بهالفاتورة. حطّها على جنب</span>';
        if (L) (info.logP || Promise.resolve(null)).then(function (id) { return id ? L.logPatch(id, row) : L.logSearch(Object.assign({ page: ('استلام ' + (o.label || '')).trim(), by_name: by() || null, canvas: info.canvas }, row)); })
          .then(function (ok) { if (!ok) last.innerHTML += ' <span style="color:#b45309">(الصورة ما انحفظت — تأكّد من النت)</span>'; else last.innerHTML += ' <span style="color:#475569">· صورتها محفوظة بسجلّ العدسة</span>'; });
      };
    }
    /* آخر مسحة: كم قطعة؟ العدد بيحلّ محلّ الـ«١» تبع هالمسحة، فكلّ كرتونة إلها عددها وكلّهم بينجمعوا */
    var cur = null;
    function commit() { if (!cur) return; var x = host.querySelector('[data-one-n]'); if (x) setN(x.value, true); }
    function setN(v, quiet) {
      v = normCode(v); if (!cur || !/^\d{1,4}$/.test(v)) { if (cur && !quiet) one(cur); return false; } v = Number(v); if (v === cur.n) return true;
      counts[cur.p] = Math.max(0, counts[cur.p] - cur.n + v); cur.n = v; delete host.dataset.ack; confirmSeq++; delete host.dataset.confirming; paint(); said(cur.p); if (!quiet) one(cur); return true;
    }
    function said(pid) {
      var last = host.querySelector('[data-sr-last]'), c = counts[pid], n = need[pid], over = c > n;
      if (blind && !revealed) { last.innerHTML = '<span style="color:#15803d">✓ ' + esc(names[pid]) + ' — ' + c + '</span>'; return; }
      last.innerHTML = '<span style="color:' + (over ? '#b45309">⚠️ ' : '#15803d">✓ ') + esc(names[pid]) + ' — ' + c + '/' + n + (over ? ' (زيادة ' + (c - n) + ')' : c === n ? ' (كامل)' : ' (باقي ' + (n - c) + ')') + '</span>';
    }
    function one(h) {
      cur = h; var el = host.querySelector('[data-sr-one]'); if (!h) { el.innerHTML = ''; return; }
      var it = itemOf(h.p), rest = need[h.p] - counts[h.p] + h.n, open = !(blind && !revealed);
      el.innerHTML = '<div style="border:2px solid #0f1219;border-radius:12px;padding:10px;margin-top:8px;background:#fff"><div data-one-card style="display:flex;gap:12px;align-items:center">' + thumb(prodOf(it)).replace('width:44px;height:44px', 'width:120px;height:120px;flex:none') + '<b style="font-size:17px;min-width:0;overflow-wrap:anywhere">' + esc(names[h.p]) + '</b></div>' +
        '<div style="display:flex;gap:6px;align-items:center;margin-top:8px;flex-wrap:wrap"><label for="sr-one-n" style="font-size:13.5px;font-weight:900">كم قطعة؟</label><button type="button" data-one-m style="' + BTN + ';min-width:44px" aria-label="نقّص">−</button><input id="sr-one-n" data-one-n inputmode="numeric" autocomplete="off" value="' + h.n + '" style="width:76px;text-align:center;border:1.5px solid #cbd5e1;border-radius:10px;padding:9px;font:inherit;font-size:16px;font-weight:900"><button type="button" data-one-p style="' + BTN + ';min-width:44px" aria-label="زيد">+</button>' +
        (open && rest > 1 ? '<button type="button" data-one-all="' + rest + '" style="' + BTN + '">كلّ الباقي ' + rest + '</button>' : '') + (o.check ? '' : '<button type="button" data-one-ph style="' + BTN + '">صوّر المنتج</button>') + '</div>' +
        '<div data-one-msg role="status" style="font-size:12.5px;color:#475569;margin-top:6px">' + (o.check ? 'اكتب العدد، أو امسح اللي بعدها.' : 'اكتب العدد، أو امسح اللي بعدها. الصورة بتدرّب العدسة وبتبيّن للموظّفين بس.') + '</div></div>';
      var x = el.querySelector('[data-one-n]'); x.onchange = function () { if (cur !== h) return; if (!setN(x.value, true)) x.value = h.n; };   /* بلا إعادة رسم: الكبسة عالزرّ اللي جنبه بتضلّ */
      x.onkeydown = function (e) { if (e.key === 'Enter' && !e.__gmtWedge && cur === h) { e.preventDefault(); if (setN(x.value)) host.querySelector('[data-sr-in]').focus(); } };
      el.querySelector('[data-one-m]').onclick = function () { setN(String(Math.max(1, h.n - 1))); }; el.querySelector('[data-one-p]').onclick = function () { setN(String(h.n + 1)); };
      var al = el.querySelector('[data-one-all]'); if (al) al.onclick = function () { setN(al.getAttribute('data-one-all')); };
      var ph = el.querySelector('[data-one-ph]'); if (ph) ph.onclick = async function () {
        var m = function (t) { var q = host.querySelector('[data-one-msg]'); if (q && cur === h) q.textContent = t; };
        ph.disabled = true; if (!g.GMTGuidePhoto) { m('لحظة…'); try { await new Promise(function (ok, bad) { var z = document.createElement('script'); z.src = 'gmt-guidephoto.js?v=20261215b2141'; z.onload = ok; z.onerror = bad; document.head.appendChild(z); }); } catch (_) { ph.disabled = false; m('ما انحمّلت الكاميرا. تأكّد من النت وجرّب من جديد.'); return; } }
        var res = await g.GMTGuidePhoto.take({ id: it.id, name: names[h.p] }, { by: by(), source: ('استلام ' + (o.label || '')).trim(), onBusy: m }); ph.disabled = false;
        m(res === 'ok' ? 'انحفظت الصورة، والعدسة تعلّمتها. فيك تصوّرها من جهة تانية كمان.' : res === 'net' ? 'ما انحفظت الصورة. تأكّد من النت وصوّر من جديد.' : 'اكتب العدد، أو امسح اللي بعدها.');
      };
    }
    function scan(code) {
      code = normCode(code); if (!code) return; commit();
      if (!on) { on = true; revealed = false; host.querySelector('[data-sr-box]').style.display = ''; }
      /* رقم قصير بعد المسحة = كم قطعة (مو باركود) */
      if (cur && /^\d{1,4}$/.test(code) && !match(code, idx)) { setN(code); return; }
      delete host.dataset.ack; confirmSeq++; delete host.dataset.confirming; /* (WAREH-F02) أي مسح جديد يلغي تأكيداً قيد الانتظار ويفرض تأكيداً جديداً */
      var pid = match(code, idx), last = host.querySelector('[data-sr-last]');
      if (!pid && g.GMTWedge && GMTWedge.alts) GMTWedge.alts(code).codes.some(function (c) { return (pid = match(c, idx)); });
      if (!pid) { one(null); unknown.push(code); hist.push({ u: code }); last.innerHTML = '<span style="color:#b91c1c">❓ ' + esc(code) + ' — مو بهالفاتورة</span>'; cue('error'); paint(); return; }
      if (need[pid] == null) { last.innerHTML = '<span style="color:#64748b">ℹ️ ' + esc(names[pid] || code) + ' — رُحّل كامل سابقاً</span>'; cue('error'); return; }
      var h = { p: pid, n: 1 }; counts[pid]++; hist.push(h); paint(); said(pid); one(h);
      cue(!(blind && !revealed) && counts[pid] > need[pid] ? 'error' : 'scan');
    }
    /* القارئ بيشتغل وين ما كان المؤشّر بهالنافذة، وأوّل مسحة بتبلّش العدّ لحالها */
    ov.addEventListener('gmt-scan', function (e) { e.preventDefault(); scan(e.detail.code); });
    host.addEventListener('click', function (e) {
      if (e.target.closest('[data-sr-start]')) {
        askReset(); return;
      }
      if (e.target.closest('[data-sr-zero]')) { askReset(); return; }
      if (e.target.closest('[data-sr-reveal]')) { reveal(); return; }
      if (e.target.closest('[data-sr-lens]')) {
        lens();
        return;
      }
      if (e.target.closest('[data-sr-undo]')) { one(null); var h = hist.pop(); if (h) { if (h.p) counts[h.p] = Math.max(0, counts[h.p] - (h.n || 1)); else unknown.pop(); paint(); } host.querySelector('[data-sr-in]').focus(); return; }
      if (e.target.closest('[data-sr-cam]')) { if (o.check && !(g.GMTScan && GMTScan.camera)) return; if (g.GMTScan && GMTScan.camera) GMTScan.camera(function (c) { scan(c); }, { title: 'امسح باركود القطعة', continuous: true }); else { var last = host.querySelector('[data-sr-last]'); last.textContent = 'الكاميرا غير متاحة بهالصفحة — استعمل السكانر أو اكتب الباركود وEnter.'; cue('error'); } }
    });
    host.querySelector('[data-sr-in]').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); scan(this.value); this.value = ''; }
    });
    /* «✅ نفّذ الترحيل» بالمسح وفيه نقص ⇒ تأكيد (الباقي بيضلّ مفتوح للترحيل لاحقاً — بلا تكرار) */
    var go = ov.querySelector('#arr-go');
    if (go) go.addEventListener('click', function (e) {
      if (!on) return; commit();
      if (blind && !revealed) { e.stopImmediatePropagation(); e.preventDefault(); reveal(); return; }   /* (WAREH-D01) لازم تشوف المقارنة قبل الترحيل */
      var s = summary(counts, need);
      if ((s.short.length || unknown.length) && !host.dataset.ack) {
        e.stopImmediatePropagation(); e.preventDefault();
        if (host.dataset.confirming) return;
        var msg = 'نتيجة المسح: ناقص ' + s.short.length + ' صنف' + (unknown.length ? ' · ' + unknown.length + ' قطعة مو بالفاتورة' : '') + (s.over.length ? ' · زيادة ' + s.over.length : '') + '\nبيترحّل يلي انمسح بس، والباقي بيضلّ بالفاتورة مفتوح. متابعة؟';
        var last = host.querySelector('[data-sr-last]');
        if (!g.GMTAsk || typeof GMTAsk.confirm !== 'function') {
          last.textContent = 'ما قدرنا نطلب تأكيد النقص — ما تمّ الترحيل. حدّث الصفحة أو راجع المدير.'; cue('error'); return;
        }
        var confirmId = ++confirmSeq; host.dataset.confirming = String(confirmId);
        Promise.resolve().then(function () { return GMTAsk.confirm(msg, { title: 'الاستلام بالمسح' }); }).then(function (yes) {
          if (host.dataset.confirming !== String(confirmId)) return; /* (WAREH-F02) تغيّرت المسحات: نتيجة التأكيد القديمة لم تعد صالحة */
          delete host.dataset.confirming;
          if (yes) { host.dataset.ack = '1'; go.click(); }
          else { last.textContent = 'تمّ إلغاء الترحيل — الفاتورة بقيت كما هي.'; }
        }).catch(function () {
          if (host.dataset.confirming !== String(confirmId)) return;
          delete host.dataset.confirming;
          last.textContent = 'تعذّر إكمال التأكيد — ما تمّ الترحيل. جرّب مرة تانية.'; cue('error');
        });
      }
    }, true);
    ov.addEventListener('change', function (e) { if (e.target.matches && e.target.matches('[data-dest]')) save(); });
    ov.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#arr-apply-all')) setTimeout(save, 0); });
    if (o.check) { host.querySelector('[data-sr-start]').parentNode.style.display = 'none'; host.querySelector('[data-sr-lens]').style.display = 'none'; }
    restore(); if (o.check && !on) resetCount();
    return { scan: scan, commit: commit, hist: hist, restart: askReset, countPid: countPid, reveal: reveal, counts: counts, need: need, unknown: unknown, summary: function () { return summary(counts, need); } };
  }
  /* نتيجة العدّ: كلّ سطر شو المكتوب وشو وصل، والمختلف فوق */
  function report(sc, items) {
    var nm = {}; items.forEach(function (it) { nm[String(it.id)] = it.name; });
    var L = Object.keys(sc.need).map(function (p) { return { id: p, name: nm[p] || p, need: sc.need[p], got: sc.counts[p], diff: sc.counts[p] - sc.need[p] }; }).sort(function (a, b) { return (b.diff ? 1 : 0) - (a.diff ? 1 : 0); }), bad = L.filter(function (x) { return x.diff; });
    var T = L.reduce(function (a, x) { a.need += x.need; a.got += x.got; return a; }, { need: 0, got: 0 });
    return { lines: L, bad: bad, unknown: sc.unknown.slice(), need: T.need, got: T.got, ok: !bad.length && !sc.unknown.length,
      text: (!bad.length && !sc.unknown.length) ? 'مطابق: ' + T.got + ' قطعة' : 'وصل ' + T.got + ' من ' + T.need + (bad.length ? ' · ' + bad.map(function (x) { return x.name + ' ' + (x.diff < 0 ? 'ناقص ' + -x.diff : 'زيادة ' + x.diff); }).join('، ') : '') + (sc.unknown.length ? ' · مو بالفاتورة: ' + sc.unknown.join('، ') : '') };
  }
  function check(p) {
    /* نفس الصنف بأكتر من سطر بيصير سطر واحد بمجموعهم */
    var by = {}, items = []; (p.items || []).forEach(function (it) { if (it.id == null || !(Number(it.qty) > 0)) return; var k = String(it.id); if (by[k]) by[k].qty += Number(it.qty); else items.push(by[k] = Object.assign({}, it, { id: k, qty: Number(it.qty) })); });
    var sc, saved = false, m = g.GMTModal.open({ title: p.title || 'تقفيل الاستلام', size: 'lg', id: 'gmt-recv-check', onClose: function () { if (!saved && p.back) p.back(); }, body: '<p style="margin:0 0 10px;font-size:13.5px">امسح القطعة واكتب كم قطعة، والمقارنة بتطلع فوراً. هالخطوة مو إجبارية، وما بتغيّر المخزون.</p><div class="overflow-auto" style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:13.5px"><thead><tr style="background:#f8fafc"><th style="text-align:right;padding:8px">المنتج</th><th style="padding:8px;width:70px">بالفاتورة</th></tr></thead><tbody id="arr-body">' +
      items.map(function (it) { return '<tr data-pid="' + esc(it.id) + '" style="border-top:1px solid #e2e8f0"><td style="padding:8px;font-weight:700;overflow-wrap:anywhere">' + esc(it.name) + '</td><td style="padding:8px;text-align:center;font-weight:900">' + it.qty + '</td></tr>'; }).join('') + '</tbody></table></div>',
      footer: [{ text: 'احفظ النتيجة', kind: 'primary', onClick: function () { sc.commit(); var R = report(sc, items); if (!R.got && !R.unknown.length) { g.GMTAsk.alert('لسّا ما مسحت شي.'); return false; } fin(R); return false; } }, { text: 'رجوع', kind: 'ghost' }] });
    async function fin(R) {
      var ok = await p.onSave(R); if (ok === false) { g.GMTAsk.alert('ما انحفظت النتيجة. عدّك محفوظ على هالجهاز، تأكّد من النت واكبس «احفظ النتيجة» من جديد.'); return; }
      try { localStorage.removeItem('gmt_recv_draft:' + (p.label || '')); } catch (_) {}
      saved = true; m.close(); if (p.after) p.after(R);
    }
    sc = attach(m.el, items, { label: p.label || '', blind: false, check: true, productOf: p.productOf });
    return { sc: sc, report: function () { return report(sc, items); }, close: function () { m.close(); } };
  }
  g.GMTScanRecv = { check: check, report: report, index: index, match: match, summary: summary, attach: attach, normCode: normCode };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.GMTScanRecv;
})(typeof window !== 'undefined' ? window : globalThis);
