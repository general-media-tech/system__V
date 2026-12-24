/* (STO-F70 · seq 1730 بند ٥ · seq 2432) «المفضّلة» و«شوهد مؤخّراً» — محفوظة على جهاز الزبون بس (بلا جدول ولا حساب)
   GMTFav: has(id) · toggle(id) · seen(id) · open() · heart(id) — قلب جاهز للبطاقة · paint() بيحدّث كلّ القلوب
   منتج انحذف أو اختفى من المتجر ⇒ بيختفي من القائمتين بهدوء (بيضلّ محفوظ، وإذا رجع بيرجع معه) */
(function (g) {
  'use strict';
  if (g.GMTFav) return;
  var d = g.document, KF = 'gmt_fav', KR = 'gmt_seen', MAXR = 20, MAXF = 200;
  function read(k) { try { var a = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(a) ? a.map(String) : []; } catch (_) { return []; } }
  function write(k, a) { try { localStorage.setItem(k, JSON.stringify(a)); return true; } catch (_) { return false; } }
  function toast(t, k) { if (g.showToast) g.showToast(t, k); }
  function all() { try { return ((g.__gmtStore && g.__gmtStore()) || {}).products || []; } catch (_) { return []; } }
  function pick(ids) { var by = {}; all().forEach(function (p) { by[String(p.id)] = p; }); return ids.map(function (i) { return by[i]; }).filter(Boolean); }
  function has(id) { return read(KF).indexOf(String(id)) !== -1; }
  function look(b) { var on = has(b.getAttribute('data-fav')); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.setAttribute('aria-label', on ? 'إزالة من المفضّلة' : 'إضافة إلى المفضّلة'); b.title = b.getAttribute('aria-label'); b.innerHTML = '<i class="' + (on ? 'ph-fill' : 'ph') + ' ph-heart"></i>'; b.classList.toggle('on', on); }
  function paint() { d.querySelectorAll('[data-fav]').forEach(look); }
  function toggle(id) {
    id = String(id); var a = read(KF), i = a.indexOf(id), on = i === -1;
    if (on) a.unshift(id); else a.splice(i, 1);
    if (!write(KF, a.slice(0, MAXF))) { toast('تعذّر الحفظ على هذا الجهاز', 'error'); return !on; }
    paint(); toast(on ? 'أُضيف إلى المفضّلة ✓' : 'أُزيل من المفضّلة', 'success'); return on;
  }
  function seen(id) { id = String(id); write(KR, [id].concat(read(KR).filter(function (x) { return x !== id; })).slice(0, MAXR)); }
  function heart(id, cls) {
    var b = d.createElement('button'); b.type = 'button'; b.className = 'gmt-heart' + (cls ? ' ' + cls : ''); b.setAttribute('data-fav', String(id)); look(b); return b;
  }
  /* مستمع واحد لكلّ القلوب (البطاقات بتنرسم وبتنعاد) */
  d.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-fav]'); if (!b) return; e.preventDefault(); e.stopPropagation(); toggle(b.getAttribute('data-fav')); }, true);
  function need() {
    if (g.GMTModal) return Promise.resolve();
    return new Promise(function (res, rej) { var s = d.createElement('script'); s.src = 'gmt-modal.js?v=20261215b1078'; s.onload = res; s.onerror = function () { rej(new Error('modal')); }; d.head.appendChild(s); });
  }
  function el(t, css, txt) { var e = d.createElement(t); if (css) e.style.cssText = css; if (txt != null) e.textContent = txt; return e; }
  function open() {
    if (d.getElementById('gmt-fav-modal')) return Promise.resolve();
    return need().then(function () {
      var body = el('div'), m = g.GMTModal.open({ title: 'المفضّلة وما شاهدته', body: body, size: 'md', id: 'gmt-fav-modal' });
      function row(p) {
        var r = el('div', 'display:flex;align-items:center;gap:12px;padding:9px 0;border-bottom:1px solid #f0f0f0;cursor:pointer'); r.setAttribute('data-fav-row', p.id);
        var im = el('img', 'width:56px;height:56px;object-fit:contain;border-radius:10px;background:#f5f5f5;flex-shrink:0'), src = (p.images || [])[0]; im.alt = ''; im.loading = 'lazy';
        im.src = g.safeImg ? g.safeImg(src) : (src || 'logo.jpg'); im.onerror = function () { this.onerror = null; this.src = 'logo.jpg'; };
        var t = el('div', 'flex:1;min-width:0'); t.appendChild(el('div', 'font-size:14px;font-weight:700;line-height:1.5;overflow-wrap:anywhere', p.short_name || p.name));
        var pr = parseFloat(p.price || 0); t.appendChild(el('div', 'font-size:13.5px;font-weight:800;color:#D5001C', pr > 0 ? (g.smU ? g.smU(pr) : pr + '$') : 'السعر عند الطلب'));
        r.appendChild(im); r.appendChild(t); r.appendChild(heart(p.id, 'inline'));
        r.onclick = function () { m.close(); setTimeout(function () { if (g.openProductModal) g.openProductModal(p.id); }, 250); };
        return r;
      }
      function sec(title, list, empty, k) {
        var s = el('section', 'margin-bottom:18px'); s.setAttribute('data-fav-sec', k); s.appendChild(el('h4', 'margin:0 0 4px;font-size:15px;font-weight:900', title));
        if (!list.length) s.appendChild(el('p', 'margin:6px 0;font-size:13.5px;color:#5b6472', empty)); else list.forEach(function (p) { s.appendChild(row(p)); });
        body.appendChild(s);
      }
      sec('المفضّلة', pick(read(KF)), 'لا توجد منتجات بعد. اضغط على القلب في أيّ منتج لحفظه هنا.', 'fav');
      sec('شوهد مؤخّراً', pick(read(KR)), 'ستظهر هنا المنتجات التي تفتحها.', 'seen');
    }).catch(function () { toast('تعذّر فتح الصفحة — يُرجى المحاولة مرّة أخرى', 'error'); });
  }
  g.GMTFav = { has: has, toggle: toggle, seen: seen, open: open, heart: heart, paint: paint };
})(window);
