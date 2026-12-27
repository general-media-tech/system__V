/* ═════════════════════════════════════════════════════════════════
   gmt-pricewalk.js — «الأسعار تصنيف تصنيف» (INV-F81 · المالك seq 2910: «أبدا فيهم تصنيف تصنيف ثم مجموعه مجموعه وبكل منتج عارض لي اسعاره كلها
   اللي انا بغيرها ما عدا سعر الشراء … جدول الأسعار كله مثل الفاتوره»)
   للأدمن فقط · بالجرد. الكلفة للعرض بس. الكتابة على products: price · wholesale_price · net_cost (أدنى سعر بيع)، بشرط إنّ الرقم القديم ما تغيّر من جهاز تاني.
   تغيّر المبيع ⇐ gmt-store-sync بيلتقط الكتابة لحاله وبيبعتها للمتجر دفعة وحدة (INV-F82: كان كلّ منتج ينزّل المتجر كلّه ويرفعه مرّتين). ما بيلمس كمّيات ولا كلفة.
   ═════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  var doc = g.document, F = [['price', 'مبيع'], ['wholesale_price', 'جملة'], ['net_cost', 'أدنى']], NONE = 'بلا تصنيف';
  function num(v) { v = Number(v); return isFinite(v) ? v : 0; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function adm() { try { return !!(g.GMTRole && GMTRole.isAdmin && GMTRole.isAdmin()); } catch (_) { return false; } }
  function catOf(p) { return String((p && p.category) || '').trim() || NONE; }
  function missing(p) { return F.some(function (f) { return !(num(p[f[0]]) > 0); }); }
  /* أرقام غلط ببعضها (v: القيم بعد التعديل) */
  function odd(v, cost) {
    if (v.price && cost && v.price < cost) return 'المبيع (' + v.price + '$) أقلّ من الكلفة (' + cost + '$)';
    if (v.price && v.wholesale_price > v.price) return 'الجملة (' + v.wholesale_price + '$) أعلى من المبيع (' + v.price + '$)';
    if (v.price && v.net_cost > v.price) return 'الأدنى (' + v.net_cost + '$) أعلى من المبيع (' + v.price + '$)';
    if (v.net_cost && cost && v.net_cost < cost) return 'الأدنى (' + v.net_cost + '$) أقلّ من الكلفة (' + cost + '$)';
    return '';
  }
  /* [{cat, n, miss, groups:[{name, items}]}] — التصنيف اللي فيه نواقص أكتر أوّلاً */
  function tree(list) {
    var o = {}; list.forEach(function (p) { var c = catOf(p); (o[c] = o[c] || []).push(p); });
    return Object.keys(o).map(function (c) {
      var gr = {}; o[c].forEach(function (p) { var k = String(p.group_name || '').trim() || 'بلا مجموعة'; (gr[k] = gr[k] || []).push(p); });
      return { cat: c, n: o[c].length, miss: o[c].filter(missing).length, groups: Object.keys(gr).sort(function (a, b) { return a.localeCompare(b, 'ar'); }).map(function (k) { return { name: k, items: gr[k].sort(function (a, b) { return String(a.name || '').localeCompare(String(b.name || ''), 'ar'); }) }; }) };
    }).sort(function (a, b) { return b.miss - a.miss || b.n - a.n; });
  }
  function css() {
    if (doc.getElementById('gpw-css')) return; var s = doc.createElement('style'); s.id = 'gpw-css';
    s.textContent = '#gmt-pricewalk-ov{z-index:9500}#gmt-pricewalk-ov .gmt-modal-box{width:100%;overflow:hidden}#gmt-pricewalk{height:100dvh;width:100%;background:#f7f8fa;display:flex;flex-direction:column;direction:rtl;font-family:inherit;color:#0f1219}#gmt-pricewalk .h{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 14px;background:#fff;border-bottom:1px solid #e2e8f0}#gmt-pricewalk .h b{flex:1;min-width:140px;font-size:16px}' +
      '#gmt-pricewalk button{font:inherit;font-weight:800;cursor:pointer;border-radius:11px;min-height:40px;padding:0 14px;border:1.5px solid #cbd5e1;background:#fff;color:#0f1219}#gmt-pricewalk button.p{background:#D5001C;border-color:#D5001C;color:#fff}#gmt-pricewalk button:disabled{opacity:.45;cursor:default}#gmt-pricewalk .m{flex:1;overflow:auto;padding:12px 14px}#gmt-pricewalk .w{max-width:1100px;margin:0 auto}' +
      '#gmt-pricewalk .cs{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}#gmt-pricewalk .cs button{display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:54px;text-align:start;font-size:13px}#gmt-pricewalk .cs small{color:#b91c1c;white-space:nowrap}#gmt-pricewalk .cs small.k{color:#166534}' +
      '#gmt-pricewalk table{width:100%;border-collapse:collapse;background:#fff;font-size:13px}#gmt-pricewalk th{position:sticky;top:-12px;background:#e2e8f0;padding:8px 5px;z-index:1}#gmt-pricewalk th:first-child{text-align:start}#gmt-pricewalk td{padding:6px 4px;border-top:1px solid #e2e8f0;text-align:center;font-weight:800}#gmt-pricewalk td.n{text-align:start;overflow-wrap:anywhere}#gmt-pricewalk td.n img{width:44px;height:44px;object-fit:contain;border-radius:8px;border:1px solid #e2e8f0;vertical-align:middle;margin-inline-end:8px}' +
      '#gmt-pricewalk tr.g td{background:#f1f5f9;text-align:start;font-weight:900}#gmt-pricewalk input{width:84px;height:40px;border:1.5px solid #cbd5e1;border-radius:9px;text-align:center;font:inherit;font-weight:800;font-size:16px;background:#fff;color:#0f1219}#gmt-pricewalk input.z{border-color:#f59e0b;background:#fffbeb}#gmt-pricewalk input.d{border-color:#2563eb;background:#eff6ff}#gmt-pricewalk .f{display:flex;gap:8px;padding:10px 14px;background:#fff;border-top:1px solid #e2e8f0}#gmt-pricewalk .f .p{flex:1}' +
      '@media(max-width:640px){#gmt-pricewalk .m{padding:10px 6px}#gmt-pricewalk td.n img{display:block;margin:0 0 4px}#gmt-pricewalk td.n{font-size:12px;min-width:84px}#gmt-pricewalk input{width:58px;font-size:14px;padding:0 2px}#gmt-pricewalk td{padding:6px 2px}#gmt-pricewalk table{font-size:12px}}';
    doc.head.appendChild(s);
  }
  function say(m, k) { try { if (typeof showToast === 'function') return showToast(m, k); } catch (_) {} if (g.GMTAsk) GMTAsk.alert(m); }
  var seqN = 0;
  /* يحفظ منتج واحد: بيرجّع '' أو سبب الفشل. مبعوت بشرط القيم القديمة ⇐ ما بيكتب فوق جهاز تاني */
  async function saveOne(p, ch, log) {
    var cond = Object.keys(ch).map(function (k) { return num(p[k]) > 0 ? k + '=eq.' + encodeURIComponent(p[k]) : 'or=(' + k + '.is.null,' + k + '.eq.0)'; });
    /* or= ما بينعاد مرّتين بنفس الرابط ⇐ الفاضيين بينجمعوا بـand */
    var ors = cond.filter(function (c) { return c.indexOf('or=') === 0; }), rest = cond.filter(function (c) { return c.indexOf('or=') !== 0; });
    if (ors.length > 1) rest.push('and=(' + ors.map(function (c) { return 'or' + c.slice(3); }).join(',') + ')'); else rest = rest.concat(ors);
    /* updated_at أوّل الجسم: القاعدة بتكتبه من عندها، وهون بس حتى ما ينحسب منتجين إلهن نفس السعر «كتابة مكرّرة» */
    var body = Object.assign({ updated_at: new Date(Date.now() + (seqN = (seqN + 1) % 900)).toISOString() }, ch);
    var r = await sbFetch('PATCH', '/rest/v1/products?id=eq.' + encodeURIComponent(p.id) + '&' + rest.join('&'), body, { Prefer: 'return=representation' });
    if (!r || r.error) return (r && r.error && (r.error.message || r.error)) || 'ما وصل ردّ';
    if (!Array.isArray(r.data) || !r.data.length) return 'السعر تغيّر من جهاز تاني — حدّث الصفحة';
    var old = {}; Object.keys(ch).forEach(function (k) { old[k] = p[k]; p[k] = ch[k]; });
    Object.keys(ch).forEach(function (k) { log.push({ action: 'price_set', entity: 'products', entityId: p.id, entityName: p.name, field: k, oldValue: old[k], newValue: ch[k], reason: 'الأسعار تصنيف تصنيف', sovereign: false }); });
    return '';
  }
  function open() {
    if (!adm()) { say('للأدمن بس', 'warning'); return; }
    var P; try { P = allProducts; } catch (_) { P = null; } if (!P || !P.length) { say('المنتجات لسّا عم تتحمّل — جرّب بعد لحظة', 'warning'); return; }
    css();
    var m = g.GMTModal.open({ bare: true, size: 'full', id: 'gmt-pricewalk-ov', onBack: function () { leave(cur == null ? close : function () { cur = null; paint(); }); } });
    m.el.setAttribute('data-gmt-modal', '');
    var w = doc.createElement('div'); w.id = 'gmt-pricewalk'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', 'الأسعار تصنيف تصنيف');
    var cur = null, all = false, onlyMiss = false, busy = false, prog = '', T = [], ch = {}, fly = {}, closing = false;   /* fly: شو عم ينحفظ هلّق {id:{خانة: المكتوب}} */
    function inStock(p) { return getTotal(p) > 0 || num(p.china) > 0 || num(p.germany) > 0; }
    function build() { T = tree(P.filter(function (p) { return p && p.id && (all || inStock(p)); })); }
    function dirtyN() { return Object.keys(ch).length; }
    /* (INV-F83) وقت الحفظ كانت كلّ الأزرار ميتة بصمت («التصنيفات» ×١٠). هلّق التنقّل شغّال والحفظ بيكمّل وراه: ch ما بينمسح، فاللي بيفشل بيضلّ مكتوب */
    async function leave(fn) { if (busy) { fn(); return; } if (dirtyN() && !(await GMTAsk.confirm('في ' + dirtyN() + ' منتج غيّرت أسعاره وما انحفظوا. تطلع بلا حفظ؟', { title: 'ما انحفظ', okText: 'اطلع بلا حفظ' }))) return; ch = {}; fn(); }
    function close() {
      if (busy) { closing = true; foot(); say('عم يحفظ ' + prog + ' — بتسكّر لحالها بس يخلص', 'info'); return; }
      m.close(); try { applyFilters(); } catch (_) {}
    }
    function rowH(p) {
      return '<tr data-pw="' + esc(p.id) + '"><td class="n">' + (p.image_url ? '<img src="' + esc(p.image_url) + '" alt="" loading="lazy">' : '') + esc(p.name) + '</td><td>' + getTotal(p) + '</td>' + F.map(function (f) {
        var c = ch[p.id] && ch[p.id][f[0]], v = c != null ? c : (num(p[f[0]]) || ''); return '<td><input data-f="' + f[0] + '" inputmode="decimal" autocomplete="off" aria-label="' + f[1] + ' ' + esc(p.name) + '" value="' + esc(v) + '" class="' + (c != null ? 'd' : v === '' ? 'z' : '') + '"></td>'; }).join('') + '<td>' + (num(p.cost_price) > 0 ? num(p.cost_price).toFixed(2) + '$' : '—') + '</td></tr>';
    }
    function paint() {
      build(); var i = cur == null ? -1 : T.findIndex(function (t) { return t.cat === cur; }); if (i < 0) cur = null; var t = T[i];
      var left = T.reduce(function (s, x) { return s + x.miss; }, 0);
      w.innerHTML = '<div class="h"><b>' + (t ? esc(t.cat) : 'الأسعار تصنيف تصنيف') + '</b>' + (t ? '<button type="button" data-miss aria-pressed="' + onlyMiss + '">' + (onlyMiss ? 'اعرض الكلّ' : 'الناقص بس (' + t.miss + ')') + '</button>' : '<button type="button" data-all aria-pressed="' + all + '">' + (all ? 'اللي إله عدد بس' : 'اعرض الخلصان كمان') + '</button>') + '<button type="button" data-back>' + (t ? 'التصنيفات' : 'إغلاق') + '</button></div><div class="m"><div class="w">' +
        (!t ? '<p style="margin:0 0 10px;font-weight:700;color:#475569">اختار تصنيف. ' + (left ? left + ' منتج ناقصه سعر.' : 'كلّ الأسعار مكتملة.') + ' <span data-prog role="status" style="color:#1d4ed8"></span></p><div class="cs">' + T.map(function (x) { return '<button type="button" data-cat="' + esc(x.cat) + '"><span>' + esc(x.cat) + ' <span style="color:#64748b">(' + x.n + ')</span></span>' + (x.miss ? '<small>ناقص ' + x.miss + '</small>' : '<small class="k">مكتمل</small>') + '</button>'; }).join('') + '</div>'
          : '<table><thead><tr><th>المنتج</th><th>عدد</th>' + F.map(function (f) { return '<th>' + f[1] + ' $</th>'; }).join('') + '<th>كلفة</th></tr></thead><tbody>' + t.groups.map(function (gr) { var it = onlyMiss ? gr.items.filter(function (p) { return missing(p) || ch[p.id]; }) : gr.items; return it.length ? '<tr class="g"><td colspan="6">' + esc(gr.name) + ' (' + it.length + ')</td></tr>' + it.map(rowH).join('') : ''; }).join('') + '</tbody></table>') + '</div></div>' +
        (t ? '<div class="f"><button type="button" class="p" data-save>احفظ</button><button type="button" data-next' + (T.length < 2 ? ' disabled' : '') + '>التصنيف الجاي</button></div>' : '');
      foot();
    }
    function foot() { var s = w.querySelector('[data-prog]'); if (s) s.textContent = busy ? 'عم يحفظ ' + prog + (closing ? ' — بتسكّر لحالها بس يخلص' : '') : dirtyN() ? 'في ' + dirtyN() + ' منتج ما انحفظ.' : ''; var b = w.querySelector('[data-save]'); if (b) { b.disabled = busy || !dirtyN(); b.textContent = busy ? 'عم يحفظ ' + prog + '…' : dirtyN() ? 'احفظ (' + dirtyN() + ' منتج)' : 'ما غيّرت شي'; } }
    function norm(s) { return String(s).trim().replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).replace(/[,٫]/g, '.'); }
    w.addEventListener('input', function (e) {
      var inp = e.target, tr = inp.closest && inp.closest('[data-pw]'); if (!tr) return; var id = tr.dataset.pw, p = P.find(function (x) { return String(x.id) === id; }), k = inp.dataset.f, s = norm(inp.value), c = ch[id] || {};
      if (!(fly[id] && fly[id][k] != null) && (s === '' ? !(num(p[k]) > 0) : Number(s) === num(p[k]))) delete c[k]; else c[k] = s; if (Object.keys(c).length) ch[id] = c; else delete ch[id];
      inp.className = c[k] != null ? 'd' : s === '' ? 'z' : ''; foot();
    });
    /* أسهم وEnter متل إكسل: بينزل لنفس العمود */
    w.addEventListener('keydown', function (e) { var inp = e.target; if (!inp.dataset || !inp.dataset.f || ['Enter', 'ArrowDown', 'ArrowUp'].indexOf(e.key) < 0) return; e.preventDefault(); var L = [].slice.call(w.querySelectorAll('input[data-f="' + inp.dataset.f + '"]')), n = L[L.indexOf(inp) + (e.key === 'ArrowUp' ? -1 : 1)]; if (n) { n.focus(); n.select(); } });
    /* انحفظ ⇐ منشيل بس اللي انبعت: رقم انكتب فوقه وقت الحفظ بيضلّ ناطر حفظ */
    function saved(id, b) { var c = ch[id] || {}; Object.keys(b).forEach(function (k) { if (c[k] === (fly[id] || {})[k] || Number(c[k]) === b[k]) delete c[k]; }); if (Object.keys(c).length) ch[id] = c; else delete ch[id]; }
    async function save() {
      if (busy || !dirtyN()) return; var jobs = [], warn = [], bad = '';
      Object.keys(ch).forEach(function (id) { var p = P.find(function (x) { return String(x.id) === id; }), b = {}, v = {}; F.forEach(function (f) { v[f[0]] = num(p[f[0]]); }); Object.keys(ch[id]).forEach(function (k) { var s = ch[id][k], n = Number(s); if (!/^\d+(\.\d+)?$/.test(s) || !(n > 0) || n > 1e6) bad = bad || p.name; b[k] = Math.round(n * 100) / 100; v[k] = b[k]; }); var od = odd(v, num(p.cost_price)); if (od) warn.push(p.name + ': ' + od); jobs.push([p, b]); });
      if (bad) { say('راجع «' + bad + '»: لازم رقم أكبر من صفر', 'warning'); return; }
      if (warn.length && !(await GMTAsk.confirm(warn.slice(0, 8).join('\n') + (warn.length > 8 ? '\nو' + (warn.length - 8) + ' غيرهم' : '') + '\n\nأحفظهم هيك؟', { title: 'تأكّد من الأرقام', okText: 'احفظ' }))) return;
      if (busy) return; busy = true; fly = {}; jobs.forEach(function (j) { fly[j[0].id] = Object.assign({}, ch[j[0].id]); }); foot(); var ok = 0, err = [];
      var log = [], q = jobs.slice(), done = 0, all_ = jobs.length;   /* ٤ سوا بدل واحد ورا واحد */
      var run = async function () { var j; while ((j = q.shift())) { var m; try { m = await saveOne(j[0], j[1], log); } catch (e) { m = (e && e.message) || 'خطأ'; } if (m) err.push(j[0].name + ': ' + m); else { ok++; saved(j[0].id, j[1]); } delete fly[j[0].id]; done++; prog = done + ' من ' + all_; foot(); } };
      prog = '0 من ' + all_; foot(); await Promise.all([run(), run(), run(), run()]); prog = '';
      try { if (log.length && g.GMTAudit) { if (GMTAudit.logMany) GMTAudit.logMany(log); else log.forEach(function (x) { GMTAudit.log(x); }); } } catch (_) {}
      if (ok && g.GMTStoreSync && GMTStoreSync.flushPrices) GMTStoreSync.flushPrices().then(function (r) { if (r && r.error) say('الأسعار انحفظت بالجرد، والمتجر بيتحدّث لحاله بعد شوي', 'warning'); }, function () {});
      busy = false; fly = {}; var shut = closing; closing = false;
      if (shut && !err.length && !dirtyN()) close();
      else {
        var sc = w.querySelector('.m'), y = sc ? sc.scrollTop : 0, a = doc.activeElement, at = a && w.contains(a) && a.dataset.f ? [a.closest('[data-pw]').dataset.pw, a.dataset.f] : null;
        paint(); sc = w.querySelector('.m'); if (sc) sc.scrollTop = y;
        if (at) [].forEach.call(w.querySelectorAll('[data-pw]'), function (r) { if (r.dataset.pw !== at[0]) return; var n = r.querySelector('[data-f="' + at[1] + '"]'); n.focus({ preventScroll: true }); try { n.setSelectionRange(n.value.length, n.value.length); } catch (_) {} });   /* عم يكتب ⇐ المؤشّر بيضلّ مكانه */
      }
      if (err.length) GMTAsk.alert((ok ? 'انحفظ ' + ok + ' منتج. ' : '') + 'وما انحفظ:\n' + err.join('\n'), { title: 'في شي ما انحفظ' }); else say('انحفظت أسعار ' + ok + ' منتج', 'success');
    }
    w.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.cat != null) { closing = false; cur = b.dataset.cat; onlyMiss = false; paint(); return; }
      if (b.hasAttribute('data-back')) { m.el._gmtClose(); return; }
      if (b.hasAttribute('data-all')) { all = !all; paint(); return; }
      if (b.hasAttribute('data-miss')) { onlyMiss = !onlyMiss; paint(); return; }
      if (b.hasAttribute('data-save')) { save(); return; }
      if (b.hasAttribute('data-next')) leave(function () { var i = T.findIndex(function (t) { return t.cat === cur; }); cur = T[(i + 1) % T.length].cat; paint(); });
    });
    m.body.appendChild(w); paint();
  }
  g.GMTPriceWalk = { open: open, _tree: tree, _odd: odd, _missing: missing };
})(window);
