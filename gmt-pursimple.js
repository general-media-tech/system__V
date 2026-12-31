/* ═════════════════════════════════════════════════════════════════════
   gmt-pursimple.js — المشتريات ببساطة: ملخّص · موردون · منتجات (PUR-Y01 · seq 2998 · 3001 · 3091)
   عرض بس: ولا حساب جديد ولا كتابة. كلّ رقم من نفس الدالّة اللي بتطلّعه بباقي الصفحة:
     علينا للموردين ⇐ GMTSuppliers.groups (نفس نافذة «الموردون») · اشترينا هالشهر والأسعار ⇐ GMTPoReports.build (نفس «التقارير») · المستحقّ ⇐ GMTPoPay.aging
   اللون إله معنى واحد: أزرق = بالطريق · برتقالي = باقي علينا · أحمر = مستحقّ أو طلع سعره · أخضر = مدفوع أو نزل سعره. ودايماً معه كلمة أو سهم.

   GMTPurSimple.mount({ ships, prods, openInv(id,type), openSupplier(key), go(tab) }) · paint() · open('inv'|'sup'|'prod')
   GMTPurSimple.summary(ships, now) · hist(product) ⇒ صافيين (بيتفحصوا بلا متصفّح)
   ═════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTPurSimple) return;
  var H = null, sec = 'inv', openP = '', lim = { sup: 40, prod: 40 }, memo = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function r2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function usd(n) { return '$' + (Number(n) || 0).toLocaleString('en-US', { maximumFractionDigits: 0 }); }
  function usd2(n) { return '$' + (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function norm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ً-ْـ]/g, '').replace(/\s+/g, ' ').trim(); }
  function hit(text, q) { var t = norm(text); return norm(q).split(' ').every(function (w) { return !w || t.indexOf(w) >= 0; }); }
  function invN(n) { return n === 1 ? 'فاتورة وحدة' : n === 2 ? 'فاتورتين' : n + (n >= 3 && n <= 10 ? ' فواتير' : ' فاتورة'); }

  function groupsOf(ships) { var S = g.GMTSuppliers; return S.current ? S.current(ships) : S.groups(ships, null, g.GMTPoPay ? GMTPoPay.of : null); }
  function summary(ships, now) {
    var live = (ships || []).filter(function (p) { return p && !/cancel|void|ملغ/i.test(String(p.status || '')); });
    var tr = live.filter(function (p) { return p.status === 'transit'; }), way = tr.filter(function (p) { return p.inv_type !== 'instant'; }), t = String(now || new Date().toISOString()).slice(0, 7);
    var G = groupsOf(ships), M = GMTPoReports.build(ships, {}).months, cur = M.find(function (x) { return x.m === t; }) || { value: 0, n: 0 };
    var A = g.GMTPoPay && GMTPoPay.aging ? GMTPoPay.aging(ships).rows.filter(function (x) { return x.s.overdue && String(x.p.status || '') !== 'transit'; }) : [];
    /* تكاليف الشحن والجمارك مو للمورّد ⇐ سطر لحالها (نفس شرط «جهات التكاليف» بنافذة الموردين) */
    var cost = g.GMTPoPay && GMTPoPay.summary ? live.reduce(function (s, p) { var c = GMTPoPay.summary(p, GMTPoPay.of(p.id)); return s + (c.costStates || []).reduce(function (a, x) { return a + (x.state === 'paid' || (c.costsPaid && !x.info) ? 0 : x.amount); }, 0); }, 0) : 0;
    return { china: way.filter(function (p) { return p.inv_type === 'china'; }).length, europe: way.filter(function (p) { return p.inv_type !== 'china'; }).length, instant: live.filter(function (p) { return p.inv_type === 'instant'; }).length, costs: r2(cost), way: way.length, wayNow: tr.length - way.length,   /* الفورية الناطرة لحالها ⇐ العدد نفسه اللي بتبويب «في الطريق» */
      wayUsd: r2(way.reduce(function (s, p) { return s + (Number(p.total_amount) || 0); }, 0)),
      debt: r2(G.reduce(function (s, x) { return s + x.remaining; }, 0)), debtSup: G.filter(function (x) { return x.remaining > 0.005; }).length,
      coming: r2(G.reduce(function (s, x) { return s + (x.coming || 0); }, 0)), overdue: A.length,
      month: r2(cur.value), monthN: cur.n };
  }
  /* الأسعار جنب بعضها: الأحدث أوّلاً، والسهم مقارنةً بالشراء اللي قبله */
  function hist(p) {
    return (p.buys || []).map(function (b, i, L) { var v = i ? L[i - 1].u : 0, d = v > 0 ? (b.u - v) / v * 100 : 0; return Object.assign({ pct: Math.round(d * 10) / 10, dir: !i || Math.abs(d) < 0.05 ? 0 : d > 0 ? 1 : -1 }, b); }).reverse();
  }
  function arrow(d, pct) { return d > 0 ? '<span class="ps-up">▲ طلع <bdi>' + Math.abs(pct) + '%</bdi></span>' : d < 0 ? '<span class="ps-dn">▼ نزل <bdi>' + Math.abs(pct) + '%</bdi></span>' : ''; }

  function css() {
    if (document.getElementById('ps-css')) return; var s = document.createElement('style'); s.id = 'ps-css';
    s.textContent = '#pur-secs{display:flex;gap:6px;margin-bottom:12px}#pur-secs button{flex:1 1 0;min-width:0;min-height:46px;border:1px solid #e2e8f0;border-radius:14px;background:#fff;color:#334155;font:inherit;font-size:14px;font-weight:900;cursor:pointer;padding:0 4px}' +
      '#pur-tools,#pur-sum{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;scroll-snap-type:x proximity}#pur-tools::-webkit-scrollbar,#pur-sum::-webkit-scrollbar{display:none}#pur-tools{margin-bottom:12px;padding:2px}' +
      '#pur-tools>*{flex:0 0 auto;scroll-snap-align:start;min-height:46px;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;background:#fff;border:1px solid #cbd5e1;border-radius:14px;padding:0 14px;color:#0f172a;font:inherit;font-size:14px;font-weight:800;cursor:pointer}#pur-tools>.pt-q{color:#475569;border-color:#e2e8f0}#pur-tools>:focus-visible{outline:2px solid #D5001C;outline-offset:-2px}' +
      '#pur-secs button[aria-selected=true]{background:#D5001C;border-color:#D5001C;color:#fff}#pur-secs button:focus-visible,.ps button:focus-visible,.ps-k:focus-visible{outline:2px solid #D5001C;outline-offset:2px}' +
      '#pur-sum:empty{display:none}.ps-k{flex:1 0 190px;scroll-snap-align:start;text-align:right;background:var(--c,#334155);border:0;border-radius:16px;padding:14px;color:#fff;display:flex;flex-direction:column;justify-content:flex-start;font:inherit;cursor:pointer}.ps-k b{display:block;font-size:22px;font-weight:900;line-height:1.35;overflow-wrap:anywhere}.ps-k i{display:block;font-style:normal;font-size:13.5px;font-weight:800}.ps-k small{display:block;font-size:12px;font-weight:700;line-height:1.6}' +
      '.ps-tl{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}.ps-tl button{min-height:44px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;border-radius:12px;padding:0 14px;font:inherit;font-size:13.5px;font-weight:800;cursor:pointer}' +
      '.ps-r{display:flex;align-items:center;gap:12px;width:100%;text-align:right;background:#fff;border:1px solid #eef0f3;border-radius:14px;padding:10px 14px;margin-bottom:8px;font:inherit;cursor:pointer;min-height:60px}.ps-r:hover{border-color:#cbd5e1}.ps-n{flex:1 1 auto;min-width:0}.ps-n b{display:block;font-size:14.5px;font-weight:900;color:#0f172a;overflow-wrap:anywhere;line-height:1.5}.ps-n small,.ps-e small{display:block;font-size:12px;font-weight:700;color:#5b6472}.ps-e{flex:0 0 auto;text-align:left;font-weight:900;font-size:15px;color:#0f172a}' +
      '.ps-e span{display:block;font-size:12.5px}.ps-ow{color:#b45309}.ps-bl{color:#1f348f}.ps-ok,.ps-dn{color:#15803d}.ps-up{color:#b91c1c}.ps-im{width:44px;height:44px;border-radius:10px;object-fit:contain;background:#f8fafc;flex:0 0 44px}' +
      '.ps-h{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 10px;margin:-2px 0 8px}.ps-h button{flex:0 0 158px;text-align:right;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:10px;font:inherit;font-size:12px;font-weight:700;color:#475569;cursor:pointer;line-height:1.7}.ps-h b{display:block;font-size:17px;font-weight:900;color:#0f172a}.ps-h button:first-child{border-color:#1f348f;background:#fff}' +
      '.ps-0{text-align:center;color:#5b6472;font-size:13px;font-weight:700;padding:26px 10px}.ps-nt{font-size:12px;font-weight:700;color:#5b6472;margin:0 2px 10px}' +
      '@media(min-width:641px){#pur-tools{flex-wrap:wrap}.ps-k{flex:1 0 150px;padding:14px 12px}.ps-k b{font-size:20px}}@media(max-width:640px){.ps-k{flex:0 0 58%}.ps-k b{font-size:20px}.ps-e{max-width:46%}#pur-tools,#pur-sum{margin-inline:-12px;padding-inline:12px;scroll-padding-inline:12px}}';
    document.head.appendChild(s);
  }
  function card(k, c, title, big, small) { return '<button type="button" class="ps-k" data-ps-go="' + k + '" style="--c:' + c + '"><i>' + title + '</i><b dir="auto">' + big + '</b><small>' + small + '</small></button>'; }
  function paintSum() {
    var el = document.getElementById('pur-sum'); if (!el) return; var ships = H.ships(), s;
    if (!g._shipsLoaded || !g.GMTSuppliers || !g.GMTPoReports || (g._shipsFail && !(ships && ships.length))) { el.innerHTML = ''; return; }   /* الفواتير ما انقرت ⇐ بلا «ولا فاتورة» و«$0» كاذبين */
    s = summary(ships);
    var py = !g.GMTPoPay || (GMTPoPay.ready && !GMTPoPay.ready()) ? null : s;   /* الدفعات لسّا ما انقرت ⇐ بلا رقم، أحسن من رقم غلط */
    el.innerHTML = card('way', '#1f348f', 'بالطريق لعنا', s.way ? invN(s.way) : 'ولا فاتورة', (s.way ? 'بضاعة بـ<bdi>' + usd(s.wayUsd) + '</bdi>' : 'ما في شي جاي هلّق') + (s.wayNow ? '<br>و' + invN(s.wayNow) + ' فورية ناطرة الاستلام' : '')) +
      card('debt', !py ? '#475569' : py.overdue ? '#b91c1c' : py.debt > 0.005 ? '#b45309' : '#15803d', 'علينا للموردين', !py ? '…' : py.debt > 0.005 ? usd(py.debt) : 'ولا شي',
        !py ? 'عم نقرا الدفعات' : (py.overdue ? 'منهم ' + invN(py.overdue) + ' مستحقّة · ' : '') + (py.debt > 0.005 ? 'لـ' + (py.debtSup === 1 ? 'مورّد واحد' : py.debtSup + ' موردين') : 'البضاعة اللي استلمناها مدفوعة') + (py.coming > 0.005 ? '<br>وباقي <bdi>' + usd(py.coming) + '</bdi> على اللي ما وصل' : '') + (py.costs > 0.005 ? '<br>وشحن وجمارك ما اندفعوا <bdi>' + usd(py.costs) + '</bdi>' : '')) +
      card('month', '#334155', 'اشترينا هالشهر', usd(s.month), s.monthN ? invN(s.monthN) + ' · سعر البضاعة' : 'ولا فاتورة لسّا') +
      card('way', '#334155', '🇨🇳 واردات الصين', s.china ? invN(s.china) : 'ولا فاتورة', 'بالطريق') + card('way', '#334155', '🇪🇺 واردات أوروبا', s.europe ? invN(s.europe) : 'ولا فاتورة', 'بالطريق') + card('instant', '#334155', '⚡ مشتريات فورية', invN(s.instant), 'اكبس لتشوفهم');
  }
  function q() { var i = document.getElementById('searchInput'); return i ? i.value : ''; }
  function more(k, n) { return n > lim[k] ? '<div class="ps-tl" style="justify-content:center"><button type="button" data-ps-more="' + k + '">كمان ' + Math.min(40, n - lim[k]) + ' من ' + (n - lim[k]) + '</button></div>' : ''; }
  function paintSup() {
    var el = document.getElementById('ps-sup'); if (!el) return; var pay = !g.GMTPoPay || !GMTPoPay.ready || GMTPoPay.ready();
    var G = groupsOf(H.ships()).filter(function (x) { return x.invs.length && hit([x.name].concat(x.names, x.sup && x.sup.aliases || []).join(' '), q()); })
      .sort(function (a, b) { return b.remaining - a.remaining || (b.last > a.last ? 1 : b.last < a.last ? -1 : 0); });
    el.innerHTML = G.slice(0, lim.sup).map(function (x) {
      return '<button type="button" class="ps-r" data-ps-sup="' + esc(x.key) + '"><span class="ps-n"><b>' + esc(x.name) + '</b><small>' + invN(x.invs.length) + (x.last ? ' · آخر شراء ' + esc(x.last) : '') + '</small></span><span class="ps-e" dir="auto">' + usd(x.value) +
        (!pay ? '<small>عم نقرا الدفعات</small>' : (x.remaining > 0.005 ? '<span class="ps-ow">باقي ' + usd2(x.remaining) + '</span>' : (x.coming || 0) > 0.005 ? '' : '<span class="ps-ok">مدفوع</span>') + ((x.coming || 0) > 0.005 ? '<span class="ps-bl">ما وصل: باقي ' + usd2(x.coming) + '</span>' : '')) + '</span></button>';
    }).join('') + more('sup', G.length) || '<div class="ps-0">ما في مورّد بهالاسم.</div>';
  }
  function products() { var S = H.ships(); if (!memo || memo.s !== S || memo.n !== S.length) memo = { s: S, n: S.length, L: GMTPoReports.build(S, {}).products }; return memo.L; }
  function paintProd() {
    var el = document.getElementById('ps-prod'); if (!el) return; var I = {}, by = products();
    (H.prods() || []).forEach(function (p) { I[String(p.id)] = p; });
    var L = by.map(function (p, i) { return { p: p, i: i, h: hist(p), r: I[String(p.id)] || {} }; }).filter(function (x) { return hit([x.p.name, x.r.name, x.r.barcode].join(' '), q()); })
      .sort(function (a, b) { var x = a.h[0] ? a.h[0].at : '', y = b.h[0] ? b.h[0].at : ''; return x < y ? 1 : x > y ? -1 : 0; });
    el.innerHTML = L.slice(0, lim.prod).map(function (x) {
      var p = x.p, h = x.h, k = String(p.id != null ? p.id : 'n' + x.i), on = openP === k, im = x.r.image_url;
      return '<button type="button" class="ps-r" data-ps-prod="' + esc(k) + '" aria-expanded="' + on + '">' + (im ? '<img class="ps-im" loading="lazy" alt="" src="' + esc(im) + '">' : '') + '<span class="ps-n"><b>' + esc(x.r.name || p.name) + '</b><small>' + (h[0] ? 'آخر شراء ' + esc(h[0].at) + ' · ' : '') + 'اشترينا ' + p.qty + '</small></span><span class="ps-e" dir="auto">' + (h[0] ? usd2(h[0].u) + arrow(h[0].dir, h[0].pct) : '<small>بلا سعر</small>') + '</span></button>' +
        (on ? (h.length ? '<div class="ps-h" data-ps-hist>' + h.map(function (b) { return '<button type="button" data-ps-inv="' + esc(b.id) + '" data-ps-type="' + esc(b.type) + '"><b dir="ltr" style="text-align:right">' + usd2(b.u) + '</b>' + (arrow(b.dir, b.pct) || '<span>' + (b.dir === 0 && h.length > 1 && b !== h[h.length - 1] ? 'نفس السعر' : 'أوّل سعر') + '</span>') + '<br>' + esc(b.at) + ' · ' + b.q + ' قطعة<br>' + esc(b.sup || 'بلا مورّد') + '</button>'; }).join('') + '</div>' : '') +
          (h.length < p.n ? '<p class="ps-nt">في شراء ما انحسب هون: فاتورة تسوية، أو سعره مؤقّت أو مو معروف.</p>' : '') : '');
    }).join('') + more('prod', L.length) || '<div class="ps-0">ما في منتج بهالاسم بفواتير الشراء.</div>';
  }
  function paint(fresh) {
    if (!H) return; if (fresh === true) memo = null; try { paintSum(); if (sec === 'sup') paintSup(); if (sec === 'prod') paintProd(); } catch (e) { console.warn('[المشتريات ببساطة]', e); }
  }
  function open(k) {
    if (!document.getElementById('sec-' + k)) return; sec = k; lim[k] = 40;
    document.querySelectorAll('#pur-secs [data-ps-sec]').forEach(function (b) { b.setAttribute('aria-selected', String(b.getAttribute('data-ps-sec') === k)); });
    ['inv', 'sup', 'prod'].forEach(function (x) { var e = document.getElementById('sec-' + x); if (e) e.hidden = x !== k; });
    paint();
  }
  function mount(o) {
    H = o; css();
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-ps-sec],[data-ps-go],[data-ps-more],[data-ps-sup],[data-ps-prod],[data-ps-inv]'); if (!t) return; var a = function (n) { return t.getAttribute('data-ps-' + n); };
      if (a('sec')) { lim = { sup: 40, prod: 40 }; return open(a('sec')); }
      if (a('go') === 'way') { open('inv'); H.go('transit'); } else if (a('go') === 'instant') { open('inv'); H.go('instant'); } else if (a('go') === 'debt') open('sup'); else if (a('go') === 'month') H.reports();
      if (a('go') && a('go') !== 'month') { var s = document.getElementById('pur-secs'); if (s && s.getBoundingClientRect().top > g.innerHeight * 0.6) s.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
      if (a('more')) { lim[a('more')] += 40; paint(); }
      if (a('sup')) H.openSupplier(a('sup'));
      if (a('prod')) { openP = openP === a('prod') ? '' : a('prod'); paint(); var b = Array.prototype.find.call(document.querySelectorAll('[data-ps-prod]'), function (x) { return x.getAttribute('data-ps-prod') === a('prod'); }); if (b) b.focus({ preventScroll: true }); }
      if (a('inv')) H.openInv(a('inv'), a('type'));
    });
    /* البحث و«شو الجديد» بدّهم يأشّروا على زرّ جوّا قسم مسكّر ⇐ منفتح قسمه */
    document.addEventListener('gmt:reveal', function (e) { var x = e.target.closest && e.target.closest('#sec-inv,#sec-sup,#sec-prod'); if (x && x.hidden) open(x.id.slice(4)); });
    var i = document.getElementById('searchInput'); if (i) i.addEventListener('input', function () { lim = { sup: 40, prod: 40 }; if (sec !== 'inv') paint(); });
    try { var w = new URLSearchParams(location.search).get('sec'); if (w === 'sup' || w === 'prod') open(w); } catch (_) {}
  }
  g.GMTPurSimple = { summary: summary, hist: hist, mount: mount, paint: paint, open: open };
  if (typeof module !== 'undefined' && module.exports) module.exports = g.GMTPurSimple;
})(typeof window !== 'undefined' ? window : globalThis);
