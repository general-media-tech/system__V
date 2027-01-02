/* gmt-prodcard.js — تفاصيل المنتج متل الجرد، بنافذة فوق أيّ صفحة (PUR-F87 · المالك seq 2675 «شوف تفاصيل متل الجرد وصور اخرى وكلشي»)
   GMTProdCard.open(pid) ⇒ كلّ الصور (كبسة = عارض) · الأسعار · الكمّية بكلّ فرع وبالطريق · الوصف والمواصفات والتوافق · الصور الإرشادية · مع مين من المنتج · الحركة · فتح/تعديل بالجرد
   قراءة بس: ولا سطر بينكتب من هون. الجملة والكلفة والحدّ الأدنى للأدمن، ومخبّايين لحدّ ما يكبس «أظهر» (seq A1204). */
(function (g) {
  'use strict';
  if (g.GMTProdCard) return;
  var doc = g.document, seq = 0;
  var LIBS = { GMTRelNet: 'gmt-relnet.js?v=20261215b3034', GMTGallery: 'gmt-gallery.js?v=20261215b2882', GMTGuidePhoto: 'gmt-guidephoto.js?v=20261215b2141', GMTProdMoves: 'gmt-prodmoves.js?v=20261215b1874', GMTSpecs: 'gmt-specs.js?v=20261215b2081', GMTCustody: 'gmt-custody.js?v=20261215b3051', GMTChain: 'gmt-chain.js?v=20261215b1874' };
  function need(n) { return g[n] ? Promise.resolve(g[n]) : new Promise(function (ok, bad) { var s = doc.createElement('script'); s.src = LIBS[n]; s.onload = function () { g[n] ? ok(g[n]) : bad(new Error(n)); }; s.onerror = function () { bad(new Error('ما انحمّل الملفّ. تأكّد من النت')); }; doc.head.appendChild(s); }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function adm() { try { return !!(g.GMTRole && g.GMTRole.isAdmin()); } catch (_) { return false; } }
  async function get(p) { var D = g.GMT_DB.MAIN, r = await fetch(D.url + '/rest/v1/' + p, { headers: { apikey: D.key, Authorization: 'Bearer ' + D.key } }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }
  function usd(v) { v = Number(v) || 0; return v > 0 ? '<span dir="ltr">$' + v.toLocaleString('en-US', { maximumFractionDigits: 2 }) + '</span>' : '—'; }
  function obj(v) { if (typeof v === 'string') try { v = JSON.parse(v); } catch (_) { v = null; } return v && typeof v === 'object' ? v : {}; }
  function css() {
    if (doc.getElementById('gmt-pcd-css')) return; var s = doc.createElement('style'); s.id = 'gmt-pcd-css';
    s.textContent = '.pcd{font:14px/1.7 Cairo,system-ui,sans-serif;color:#0f1219}.pcd h3{font-size:14px;margin:16px 0 8px;font-weight:900}.pcd-im{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px}' +
      '.pcd-im button{border:1px solid #e5e7eb;background:#fff;border-radius:14px;padding:4px;cursor:pointer;flex:none}.pcd-im img{width:104px;height:104px;object-fit:contain;display:block}.pcd-im button:first-child img{width:150px;height:150px}' +
      '.pcd-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:8px}.pcd-c{border:1px solid #e5e7eb;border-radius:12px;padding:8px 10px;min-width:0}.pcd-c small{display:block;color:#5b6472;font-weight:800;font-size:12px}.pcd-c b{font-size:17px}.pcd-c.z{color:#64748b}.pcd-c i{font-style:normal;font-size:12px;color:#92400e;font-weight:800;display:block}' +
      '.pcd-b{border:1.5px solid #e5e7eb;background:#fff;color:#0f1219;border-radius:12px;min-height:44px;padding:0 14px;font:800 13.5px Cairo,sans-serif;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}.pcd-b.k{background:#0f1219;color:#fff;border-color:#0f1219}.pcd .sub{color:#5b6472;font-size:12.5px;overflow-wrap:anywhere}.pcd p{overflow-wrap:anywhere;white-space:pre-line;margin:0 0 8px}';
    doc.head.appendChild(s);
  }
  function price(p) {
    var v = Number(p.price) || 0, sy = 0; try { sy = v > 0 && g.GMTFx && g.GMTFx.sypOf ? g.GMTFx.sypOf(v, p.id) : 0; } catch (_) {}
    var h = '<div class="pcd-g"><div class="pcd-c"><small>سعر المبيع</small><b>' + usd(v) + '</b>' + (sy ? '<small dir="ltr" style="text-align:right">' + Number(sy).toLocaleString('en-US') + ' S.P</small>' : '') + '</div>';
    if (adm()) h += [['الجملة', p.wholesale_price], ['الحدّ الأدنى', p.net_cost], ['الكلفة الواصلة', p.cost_price]].map(function (x) { return '<div class="pcd-c"><small>' + x[0] + '</small><b data-pcd-priv data-v="' + (Number(x[1]) || 0) + '">•••</b></div>'; }).join('');
    return h + '</div>' + (adm() ? '<button type="button" class="pcd-b" data-pcd-show style="margin-top:8px">أظهر الجملة والكلفة</button>' : '');
  }
  function stock(p, C) {
    var tr = obj(p.in_transit), tot = 0, road = 0, h = C.map(function (c) { var n = Number(p[c.key_name]) || 0, t = Number(tr[c.key_name]) || 0; tot += n; road += t; return '<div class="pcd-c' + (n || t ? '' : ' z') + '"><small>' + esc(c.display_name || c.key_name) + '</small><b>' + n + '</b>' + (t ? '<i>جاي ' + t + '</i>' : '') + '</div>'; }).join('');
    return '<h3>المخزون: ' + tot + (road ? ' · جاي ' + road : '') + '</h3><div class="pcd-g" data-pcd-stock>' + h + '</div>';
  }
  async function open(pid) {
    css(); var my = ++seq, m = g.GMTModal.open({ title: 'تفاصيل المنتج', size: 'lg', id: 'gmt-prodcard', body: '<div class="pcd" data-pcd>جارٍ التحميل…</div>' }), box = m.body.querySelector('[data-pcd]'), live = function () { return my === seq && box.isConnected; };
    try {
      var R = await Promise.all([get('products?id=eq.' + encodeURIComponent(pid) + '&select=' + (adm() ? '*' : 'id,name,short,barcode,maker_barcode,price,image_url,images,images_hidden,specs,compat,alt_names,store_url,brand,category,in_transit,homs,daraa,haleb') + '&limit=1'), get('inv_columns?select=key_name,display_name&is_branch=eq.true&order=sort_order.asc'), need('GMTSpecs').catch(function () { return null; })]), p = R[0][0], C = R[1].filter(function (c) { return p && c.key_name in p; });
      if (!live()) return; if (!p) { box.textContent = 'هالمنتج ما عاد موجود بالجرد. ممكن يكون اندمج بمنتج تاني.'; return; }
      m.setTitle(p.name || 'تفاصيل المنتج');
      var S = g.GMTSpecs, meta = S ? S.meta(p.specs) : {}, tbl = S ? S.tableHTML(p.specs, { compat: p.compat }) : '', pidE = encodeURIComponent(p.id);
      box.innerHTML = '<div class="pcd-im" data-pcd-im><span class="sub">جارٍ تحميل الصور…</span></div>' +
        '<div class="sub" style="margin-top:8px">باركود <span dir="ltr">' + esc(p.barcode || '—') + '</span>' + (p.maker_barcode ? ' · باركود الشركة <span dir="ltr">' + esc(p.maker_barcode) + '</span>' : '') + (p.brand ? ' · ' + esc(p.brand) : '') + (p.category ? ' · ' + esc(p.category) : '') + '</div>' + (p.alt_names ? '<div class="sub">أسماء تانية: ' + esc(p.alt_names) + '</div>' : '') +
        '<h3>الأسعار</h3>' + price(p) + stock(p, C) + '<div data-pcd-cust></div>' +
        '<h3>الوصف والمواصفات</h3>' + (meta.desc ? '<p>' + esc(meta.desc) + '</p>' : '') + (tbl || '<div class="sub">ما في مواصفات محفوظة لهالمنتج.</div>') + '<div data-pcd-guide></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px"><button type="button" class="pcd-b k" data-pcd-mov>الحركة والفواتير</button><button type="button" class="pcd-b" data-relnet-open>شبكة العلاقات</button>' + (adm() ? '<button type="button" class="pcd-b" data-pcd-chain>من وين إجا ولوين راح</button>' : '') + '<a class="pcd-b" data-gwn-off target="_blank" rel="noopener" href="inventory.html?pid=' + pidE + '&view=det">افتحه بالجرد</a><a class="pcd-b" data-gwn-off target="_blank" rel="noopener" href="inventory.html?pid=' + pidE + '&view=edit">عدّل المنتج</a>' + (/^https:/.test(p.store_url || '') ? '<a class="pcd-b" data-gwn-off target="_blank" rel="noopener" href="' + esc(p.store_url) + '">شوفه بالمتجر</a>' : '') + '</div><div data-pcd-chainbox></div>';
      var U = [];
      box.onclick = function (e) {
        var b = e.target.closest('[data-pcd-i],[data-pcd-show],[data-pcd-mov],[data-pcd-chain],[data-relnet-open]'); if (!b) return;
        if (!b.hasAttribute('data-pcd-show')) b.blur();   /* Esc بيسكّر اللي انفتح فوقنا مو النافذة هي */
        if (b.hasAttribute('data-pcd-i')) g.GMTGallery.open(U, +b.getAttribute('data-pcd-i'), p.name);
        else if (b.hasAttribute('data-pcd-show')) { var on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.textContent = on ? 'خبّي الجملة والكلفة' : 'أظهر الجملة والكلفة'; box.querySelectorAll('[data-pcd-priv]').forEach(function (x) { x.innerHTML = on ? usd(x.getAttribute('data-v')) : '•••'; }); }
        else if (b.hasAttribute('data-relnet-open')) need('GMTRelNet').then(function (R2) { return R2.openById(p.id); }).catch(function (er) { console.warn('[prodcard]', er && er.message); if (g.GMTAsk) g.GMTAsk.alert('ما فتحت شبكة العلاقات. تأكّد من النت وجرّب من جديد.'); });
        else if (b.hasAttribute('data-pcd-chain')) need('GMTChain').then(function (C2) { if (live()) return C2.render(box.querySelector('[data-pcd-chainbox]'), String(p.id), p); }).catch(function (er) { box.querySelector('[data-pcd-chainbox]').textContent = 'ما انحمّل هالقسم. تأكّد من النت وجرّب من جديد.'; console.warn('[prodcard]', er && er.message); });
        else need('GMTProdMoves').then(function (M) { if (!doc.getElementById('gmt-mm-z')) { var st = doc.createElement('style'); st.id = 'gmt-mm-z'; st.textContent = '#movement-modal{z-index:100000 !important}'; doc.head.appendChild(st); } M.open(String(p.id), { barcode: p.barcode || '', name: p.name || '' }); }).catch(function (x) { if (g.GMTAsk) g.GMTAsk.alert('ما فتحت الحركة: ' + x.message); });
      };
      need('GMTGallery').then(function (G) { return G.imagesFor(p); }).catch(function () { return [].concat(p.images || [], p.image_url || []).filter(Boolean); }).then(function (L) {
        if (!live()) return; U = L; var h = box.querySelector('[data-pcd-im]'); h.innerHTML = L.length ? L.map(function (u, i) { return '<button type="button" data-pcd-i="' + i + '" aria-label="كبّر الصورة ' + (i + 1) + '"><img loading="lazy" alt="" src="' + esc(u) + '"></button>'; }).join('') : '<span class="sub">ما في صور لهالمنتج.</span>';
        h.querySelectorAll('img').forEach(function (i) { i.onerror = function () { i.closest('button').style.display = 'none'; }; });
      });
      need('GMTGuidePhoto').then(function (G) { var h = live() && box.querySelector('[data-pcd-guide]'); if (h) return G.strip(h, p.id, p.name); }).catch(function () { /* زيادة */ });
      if (adm()) need('GMTCustody').then(function (G) { return G.summary(p.id).then(function (s) { var h = live() && box.querySelector('[data-pcd-cust]'); if (h) h.innerHTML = G.summaryHTML(s) || ''; }); }).catch(function () { /* زيادة */ });
    } catch (e) { if (live()) box.innerHTML = '<b>ما قدرنا نجيب التفاصيل.</b><div class="sub">تأكّد من النت وسكّر النافذة وافتحها من جديد.</div>'; console.warn('[prodcard]', e && e.message); }
  }
  g.GMTProdCard = { open: open };
})(typeof window !== 'undefined' ? window : globalThis);
