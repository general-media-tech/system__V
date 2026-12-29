/* gmt-brain-prep.js — «جهّز» (BRAIN-Y03 · BRAIN-EXEC ٤): العقل بيجهّز معاينة وبيفتح الصفحة معبّاية، والكبسة الأخيرة عليك.
   ⛔ ما بيكتب ولا بيحفظ شي: بس قراءة المنتجات ورابط للصفحة.
   «جهّز عرض سعر لأحمد: R50 و2 بطارية LP-E17» ⇒ quote.html?add=id,id*2&name=أحمد
   «جهّز مصروف» · «جهّز سحب من فرع درعا» ⇒ خانة الإدخال بصفحة الإدارة (للإدارة بس).
   (BRAIN-Y04) «انقل 2 بطارية من المستودع لدرعا» ⇒ inventory.html?trf=من:إلى:id*عدد#transfer · .fill() بتعبّي فاتورة النقل
   بأزرار صفحة الجرد نفسها، ولا شي بيتحفظ ولا بيتحرّك مخزون إلّا بكبسة «حفظ الفاتورة» (للإدارة بس).
   GMTBrainPrep.intent(نصّ) · .items(نصّ) · .answer(want, io, h) · .fill() */
(function (g) {
  'use strict';
  if (g.GMTBrainPrep) return;
  var START = /^\s*(?:(?:رجاء|لو سمحت|ممكن|بدي|بدنا)\s+)*(?:جهّز|جهز|جهزلي|جهّزلي|حضّر|حضر|حضرلي|اعمل|اعملي|اعمللي|سوّي|سوي|افتح)(?:\s*لي)?\s+/;
  var NUM = { 'واحد': 1, 'وحده': 1, 'وحدة': 1, 'تنين': 2, 'اتنين': 2, 'تلاته': 3, 'ثلاثه': 3, 'تلاتة': 3, 'ثلاثة': 3, 'اربعه': 4, 'أربعة': 4, 'خمسه': 5, 'خمسة': 5 };
  var DUAL = { 'بطاريتين': 'بطارية', 'عدستين': 'عدسة', 'كاميرتين': 'كاميرا', 'فلاشين': 'فلاش', 'ستاندين': 'ستاند', 'مايكين': 'مايك', 'كرتين': 'كرت', 'شنطتين': 'شنطة', 'حقيبتين': 'حقيبة', 'شاحنين': 'شاحن' };
  function digits(s) { return String(s).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }); }

  /* «2 بطارية» · «بطاريتين» · «بطارية ×2» · «عدد 3 ستاند» ⇒ { q, term } — رقم الموديل («50 مم» · «600D») مو عدد */
  function one(part) {
    var t = digits(part).trim().replace(/^و(?=\s)/, '').trim(), q = 1, m;
    if ((m = /^(?:عدد\s+)?(\d{1,2})\s*[×x*]?\s+(?!مم|mm|ملم|واط|w\b)(.+)$/i.exec(t))) { q = +m[1]; t = m[2]; }
    else if ((m = /^(.+?)\s*(?:[×x*]\s*(\d{1,2})|عدد\s+(\d{1,2}))$/i.exec(t))) { t = m[1]; q = +(m[2] || m[3]); }
    else { var w = t.split(/\s+/); if (NUM[w[0]] && w.length > 1) { q = NUM[w[0]]; t = w.slice(1).join(' '); } else if (DUAL[w[0]]) { q = 2; w[0] = DUAL[w[0]]; t = w.join(' '); } }
    return { q: Math.max(1, Math.min(q, 99)), term: t.trim() };
  }
  function items(text) {
    return digits(text).split(/\s*(?:\+|،|,|؛|\n)\s*|\s+(?:و|مع|كمان)\s+|\s+و(?=\d|عدس|بطار|كاميرا|فلاش|ترايبود|ستاند|مايك|شنط|حقيب|كرت|شاحن|اضا|إضا|ضو|سوفت|درون)/)
      .map(one).filter(function (x) { return x.term.length >= 2; }).slice(0, 15);
  }
  /* «انقل …» · «حوّل …» · «جهّز نقل …» — الفعل لحاله ما بيكفي (لازم اسم فرع)؛ وتحويل المصاري مو نقل بضاعة */
  var MOVE = /^\s*(?:(?:رجاء|لو سمحت|ممكن|بدي|بدنا)\s+)*(?:((?:انقل|إنقل|حوّل|حول|ودّي|ودي)(?:\s*لي)?)\s+|(?:جهّز|جهز|جهزلي|جهّزلي|حضّر|حضر|حضرلي|اعمل|اعملي|اعمللي|سوّي|سوي|افتح)(?:\s*لي)?\s+(?:فاتورة\s+)?نقل(?=\s|$|:))\s*(?:(?:ال)?بضاع[ةه](?=\s|$|:)\s*)?/;
  var CASH = /دولار|\$|ليرة|ليره|مصاري|دينار|يورو|درهم|كاش/;
  function intent(text) {
    var raw = String(text || '').trim(), mv = MOVE.exec(raw);
    if (mv) return CASH.test(raw) ? null : { kind: 'move', verb: !!mv[1], text: raw.slice(mv[0].length).trim() };
    var head = START.exec(raw); if (!head) return null;
    var t = raw.slice(head[0].length).trim(), m;
    if ((m = /^(?:عرض\s*(?:ال)?(?:سعر|أسعار|اسعار))(?:\s+|$|:)/.exec(t + ' '))) {
      var rest = t.slice(m[0].length).trim().replace(/^[:：\-]\s*/, ''), name = '', nm;
      /* الاسم: «لأحمد: …» · «للزبون أبو علي: …» · «لمحل النور فيه …» — لازم فاصل بعده حتى ما ينبلع أوّل منتج */
      if ((nm = /^(?:ل(?:لزبون|لسيد|لأخ)?\s*ـ?\s*)([^:：]{2,40}?)\s*(?::|：|\sفيه\s|\sفيها\s|\sبـ?\s|\n)\s*([\s\S]*)$/.exec(rest))) { name = nm[1].trim(); rest = nm[2]; }
      else if ((nm = /^ل(?:لزبون\s+)?([^\s:]{2,20}(?:\s+[^\s:\d]{2,20})?)\s*$/.exec(rest))) { name = nm[1].trim(); rest = ''; }
      return { kind: 'quote', name: name, items: items(rest) };
    }
    if (/^(?:مصروف|مصاريف)(?:\s|$)/.test(t)) return { kind: 'expense' };
    if ((m = /^سحب(?:\s+(?:مصاري|كاش))?(?:\s+من)?(?:\s+(?:ال)?فرع)?\s*(.*)$/.exec(t))) return { kind: 'withdraw', branch: m[1].trim() };
    return null;
  }

  /* ترتيب عرض السعر: الجهاز نفسه قبل ملحقاته («250D» = الكاميرا مو كفرها) · النوع المطلوب أوّل · «50 مم» قبل «17-50» · المسعّر قبل بلا سعر */
  var TYPE = [[/عدس|lens/i, /عدس|lens/i], [/بطاري|battery/i, /بطاري|battery|lp-?e/i], [/فلاش|flash/i, /فلاش|flash|speedlite/i], [/شاحن|charger/i, /شاحن|charger/i], [/ترايبود|ستاند/, /ترايبود|ستاند|tripod|stand/i], [/مايك|mic/i, /مايك|mic/i], [/كاميرا|camera/i, /كاميرا|camera|body|كومبو|combo/i]];
  var ACC = /كفر|لزق|شاش[ةه]|حزام|غطا|غطاء|حامي|واقي|هود|hood|فلتر|filter|ريموت|شنط|حقيب|skin|case|strap|وهمي|شاحن|charger|بطاري|battery/i;
  function rank(term, list, extra) {
    var mm = /(\d{2,3})\s*(?:مم|mm|ملم)/i.exec(term);
    return list.map(function (p, i) {
      var name = String(p.name || ''), all = name + ' ' + (p.group_name || '') + ' ' + (p.category || ''), s = 0, a = ACC.exec(name);
      TYPE.forEach(function (t) { if (t[0].test(term) && t[1].test(all)) s += 2; });
      if (a && !ACC.test(term)) s -= 3;
      if (mm && new RegExp('(^|[^\\d\\-–.])' + mm[1] + '(?![\\d\\-–])').test(name)) s += 1;
      if (Number(p.price) > 0) s += 0.5;
      if (extra) s += extra(p);   /* النقل: الموجود بالمصدر أولى — أقلّ من فرق النوع والملحق */
      return { p: p, s: s, i: i };
    }).sort(function (x, y) { return y.s - x.s || x.i - y.i; }).filter(function (x, i, all) { return x.s > all[0].s - 2.5; }).map(function (x) { return x.p; });   /* الملحق الدخيل ما بينعرض كبديل */
  }
  function money(v) { return Number(v) > 0 ? '$' + Number(v) : 'بلا سعر'; }
  function qurl(list, name) {
    return 'quote.html?add=' + encodeURIComponent(list.map(function (x) { return x.id + (x.q > 1 ? '*' + x.q : ''); }).join(',')) + (name ? '&name=' + encodeURIComponent(name) : '');
  }
  var BTN = 'display:inline-block;background:#D5001C;color:#fff;border-radius:10px;padding:9px 16px;font-weight:800;font-size:13px;text-decoration:none;margin-top:8px';
  function link(href, t) { return '<a href="' + href + '" style="' + BTN + '">' + t + '</a>'; }

  /* «من حلب لدرعا» · «من المستودع على الفاخوري» ⇒ { from, to, rest }. الصين وألمانيا «بالطريق» ما بينقل منها ولا إليها من هون */
  var TRANSIT = /^(china|germany)$/;
  function route(text, brs) {
    var t = ' ' + String(text).replace(/[أإآ]/g, 'ا') + ' ', out = { from: '', to: '' };
    brs.forEach(function (b) {
      var names = [String(b.display_name || '').replace(/[أإآ]/g, 'ا').replace(/^ال/, ''), b.key_name];
      if (b.key_name === 'haleb') names.push('مستودع', 'مخزن');
      names.filter(Boolean).forEach(function (n) {
        var re = new RegExp('\\s(من|الى|الي|على|علي|عال|عا|ع|لل|لـ|ل)\\s*(?:(?:ال)?فرع\\s+)?(?:ال)?' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[ةه]$/, '[ةه]') + '(?=[\\s:：،,؛.]|$)');
        var m = re.exec(t); if (!m) return;
        var side = m[1] === 'من' ? 'from' : 'to'; if (!out[side]) out[side] = b.key_name;
        t = t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length);
      });
    });
    out.rest = t.replace(/\s+/g, ' ').replace(/^\s*[:：،,\-]+|[:：،,\-.؟?]+\s*$/g, '').trim().replace(/^(?:(?:ال)?بضاع[ةه]|فيها|فيه)(?=\s|$|:)\s*:?\s*/, '');
    return out;
  }
  function turl(from, to, list) {
    return 'inventory.html?trf=' + encodeURIComponent(from + ':' + to + ':' + list.map(function (x) { return x.id + (x.q > 1 ? '*' + x.q : ''); }).join(',')) + '#transfer';
  }
  async function move(want, io, h) {
    var all = (await io.branches() || []).filter(function (b) { return !TRANSIT.test(b.key_name); });
    var r = route(want.text, all);
    if (want.verb && !r.from && !r.to) return null;   /* «حوّل/انقل» بلا فرع ⇒ مو نقل بضاعة */
    if (!io.admin) return '🔒 فاتورة النقل للإدارة.';
    if (!all.length) return '⚠️ ما قدرت أقرا الفروع هلّق — جرّب بعد شوي.';
    var list = items(r.rest), found = [], missing = [];
    if (list.length) {
      var prods = await io.products(all.map(function (b) { return b.key_name; }).join(','));
      if (!prods || !prods.length) return '⚠️ ما قدرت أقرا المنتجات هلّق — جرّب بعد شوي.';
      list.forEach(function (it) {
        var c = rank(it.term, io.search(it.term, prods, 0) || [], r.from ? function (p) { var n = Number(p[r.from]) || 0; return n >= it.q ? 0.75 : n > 0 ? 0.6 : 0; } : null).slice(0, 5);
        if (c.length) found.push({ q: it.q, c: c }); else missing.push(it.term);
      });
    }
    var sel = function (k, v) { return '<select data-gbm="' + k + '" style="border:1px solid #e2e8f0;border-radius:8px;padding:5px;font:700 12.5px Cairo,sans-serif"><option value="">— اختر —</option>' + all.map(function (b) { return '<option value="' + h(b.key_name) + '"' + (b.key_name === v ? ' selected' : '') + '>' + h(b.display_name) + '</option>'; }).join('') + '</select>'; };
    var stock = function (p) { var o = {}; all.forEach(function (b) { o[b.key_name] = Number(p[b.key_name]) || 0; }); return h(JSON.stringify(o)); };
    var note = function (p, q) { if (!r.from) return ''; var n = Number(p[r.from]) || 0; return n < q ? '⚠️ المتاح بالمصدر ' + n : 'المتاح ' + n; };
    var rows = found.map(function (f) {
      var p = f.c[0];
      var opt = f.c.length > 1
        ? '<select data-gbm-pick style="max-width:100%;border:1px solid #e2e8f0;border-radius:8px;padding:5px;font:700 12.5px Cairo,sans-serif">' + f.c.map(function (x) { return '<option value="' + h(x.id) + '" data-s="' + stock(x) + '">' + h(x.name) + '</option>'; }).join('') + '</select>'
        : '<b>' + h(p.name) + '</b><input type="hidden" data-gbm-pick value="' + h(p.id) + '" data-s="' + stock(p) + '">';
      return '<div data-gbm-row data-q="' + f.q + '" style="margin:5px 0">' + (f.q > 1 ? f.q + ' × ' : '') + opt + ' <small data-gbm-note style="color:#64748b">' + note(p, f.q) + '</small></div>';
    }).join('');
    wire();
    return '<div data-gbm-box>🚚 <b>نقل بضاعة</b><div style="margin:5px 0">من ' + sel('from', r.from) + ' إلى ' + sel('to', r.to) + '</div>' + rows +
      (missing.length ? '<div style="color:#b91c1c;font-size:12.5px">ما لقيت: ' + missing.map(h).join(' · ') + ' (ضيفها بإيدك بالصفحة)</div>' : '') +
      (list.length ? '' : '<div style="font-size:12.5px">ضيف القطع بالصفحة، أو اكتب: <i>انقل 2 بطارية LP-E17 من حلب لدرعا</i></div>') +
      link(h(turl(r.from, r.to, found.map(function (f) { return { id: f.c[0].id, q: f.q }; }))), 'افتح فاتورة النقل معبّاية') + '<br><span style="font-size:11px;color:#64748b">ما بيتحرّك مخزون لحدّ ما تحفظ الفاتورة بإيدك.</span></div>';
  }
  function moveSync(box) {
    var from = box.querySelector('[data-gbm="from"]').value, to = box.querySelector('[data-gbm="to"]').value, list = [];
    box.querySelectorAll('[data-gbm-row]').forEach(function (r) {
      var s = r.querySelector('[data-gbm-pick]'), o = s.tagName === 'SELECT' ? s.options[s.selectedIndex] : s, q = +r.getAttribute('data-q') || 1, st = {};
      try { st = JSON.parse(o.getAttribute('data-s')); } catch (_) {}
      r.querySelector('[data-gbm-note]').textContent = !from ? '' : (st[from] || 0) < q ? '⚠️ المتاح بالمصدر ' + (st[from] || 0) : 'المتاح ' + st[from];
      list.push({ id: s.value, q: q });
    });
    box.querySelector('a').setAttribute('href', turl(from, to, list));
  }

  /* صفحة الجرد: ?trf=من:إلى:id*عدد ⇒ فاتورة النقل معبّاية. ما منلمس inventory.html: منستعمل دوالّ فاتورة النقل نفسها.
     الرابط بينستهلك مرّة (إعادة التحميل ما بتعبّي مرّتين) · مسوّدة محفوظة ⇒ سؤال قبل الاستبدال · الإرسال بكبسة الصفحة بس. */
  async function fill(wait) {
    var q = new URLSearchParams(g.location.search), m = /^([\w-]*):([\w-]*):([\w*,-]*)$/.exec(q.get('trf') || '');
    if (!q.has('trf')) return false;
    q.delete('trf'); g.history.replaceState(g.history.state, '', g.location.pathname + (String(q) ? '?' + q : '') + g.location.hash);
    if (!m) return false;
    var ready = function () { return typeof openNewStockTransferModal === 'function' && typeof allProducts !== 'undefined' && allProducts.length && g.GMTRole && g.GMTAsk; };
    for (var i = 0; !ready() && i < (wait || 1200); i++) await new Promise(function (ok) { setTimeout(ok, 250); });   /* بيستنّى الدخول وتحميل المنتجات */
    if (!ready() || !(await g.GMTRole.requireAdmin('فاتورة نقل'))) return false;
    var n = 0; try { n = Object.keys(JSON.parse(g.localStorage.getItem('gmt_st_draft_v1')).state.items || {}).length; } catch (_) {}
    if (n && !(await g.GMTAsk.confirm('📝 في مسوّدة فاتورة نقل محفوظة (' + n + ' منتج). تعبئة العقل بتستبدلها.\n\nأستبدلها؟'))) return false;
    openNewStockTransferModal({ skipDraft: true });
    stFillBranchSelects(m[1], m[2]); onStBranchChange();
    if (!m[1] || !m[2] || m[1] === m[2]) return true;
    var added = 0, short = 0;
    m[3].split(',').filter(Boolean).forEach(function (x) {
      var a = x.split('*'), want = Math.max(1, Math.min(+a[1] || 1, 99)), p = allProducts.filter(function (z) { return String(z.id) === a[0]; })[0];
      if (!p) return;
      var avail = Number(p[m[1]]) || 0; if (avail < want) short++;
      stState.items[p.id] = { id: p.id, name: p.name, barcode: p.barcode || '', image_url: p.image_url || '', qty: want,
        unit_cost: Number(p.cost_price) || 0, sale_price: Number(p.price) || 0, maxAvail: Math.max(avail, 1), _seq: stNextSeq() };
      added++;
    });
    if (added) { renderStSelectedList(); recalcStSummary(); try { stSaveDraft(); } catch (_) {} }
    showToast(added ? '🧠 انضاف ' + added + ' — راجعها ثمّ احفظ' + (short ? ' · ' + short + ' رصيدها بالمصدر أقلّ من المطلوب' : '') : '🧠 الفرعين محدّدين — ضيف القطع', short ? 'warning' : 'success');
    return true;
  }

  /* io = { products(أعمدة إضافية): Promise<[]>, search(q, list, n), branches(): Promise<[{key_name,display_name}]>, admin: bool } */
  async function answer(want, io, h) {
    if (want.kind === 'move') return move(want, io, h);
    if (want.kind !== 'quote') {
      if (!io.admin) return '🔒 هاي للإدارة.';
      if (want.kind === 'expense') return '🧾 <b>مصروف</b> — اختار نوعه وبتنفتح خانته:<br>' + [['general', 'مصروف عام'], ['branch', 'مصروف فرع'], ['drawing', 'مسحوبات']].map(function (x) { return link('admin_pos.html?tab=expenses&add=' + x[0], x[1]); }).join(' ') + '<br><span style="font-size:11px;color:#64748b">المبلغ والحفظ بإيدك.</span>';
      var brs = await io.branches() || [], k = String(want.branch || '').replace(/^ال/, '');
      var hit = k ? brs.filter(function (b) { return String(b.display_name || '').indexOf(k) >= 0 || b.key_name === k; }) : [];
      var list = hit.length ? hit : brs;
      return '💵 <b>سحب من صندوق فرع</b> — ' + (hit.length === 1 ? 'بيفتح الخانة:' : 'أيّ فرع؟') + '<br>' + list.map(function (b) { return link('admin_pos.html?tab=transfers&withdraw=' + encodeURIComponent(b.key_name), h(b.display_name || b.key_name)); }).join(' ') + '<br><span style="font-size:11px;color:#64748b">المبلغ والتأكيد بإيدك.</span>';
    }
    if (!want.items.length) return '🧾 <b>عرض سعر</b>' + (want.name ? ' لـ<b>' + h(want.name) + '</b>' : '') + ' — اكتبلي القطع، مثلاً:<br><i>جهّز عرض سعر لأحمد: R50 و2 بطارية LP-E17</i><br>' + link('quote.html', 'أو افتح عرض فاضي');
    var prods = await io.products();
    if (!prods || !prods.length) return '⚠️ ما قدرت أقرا المنتجات هلّق — جرّب بعد شوي.';
    var found = [], missing = [];
    want.items.forEach(function (it) {
      var r = rank(it.term, io.search(it.term, prods, 0) || []).slice(0, 5);
      if (r.length) found.push({ q: it.q, term: it.term, c: r }); else missing.push(it.term);
    });
    if (!found.length) return '🤷 ما لقيت ولا قطعة من: ' + missing.map(h).join(' · ') + '. جرّب اسم الموديل.';
    var total = 0;
    var rows = found.map(function (f) {
      var p = f.c[0]; total += (Number(p.price) || 0) * f.q;
      var opt = f.c.length > 1
        ? '<select data-gbp-pick style="max-width:100%;border:1px solid #e2e8f0;border-radius:8px;padding:5px;font:700 12.5px Cairo,sans-serif">' + f.c.map(function (x) { return '<option value="' + h(x.id) + '" data-price="' + (Number(x.price) || 0) + '">' + h(x.name) + ' — ' + money(x.price) + '</option>'; }).join('') + '</select>'
        : '<b>' + h(p.name) + '</b> — <span>' + money(p.price) + '</span><input type="hidden" data-gbp-pick value="' + h(p.id) + '" data-price="' + (Number(p.price) || 0) + '">';
      return '<div data-gbp-row data-q="' + f.q + '" style="margin:5px 0">' + (f.q > 1 ? f.q + ' × ' : '') + opt + '</div>';
    }).join('');
    wire();
    return '<div data-gbp data-name="' + h(want.name) + '">🧾 <b>عرض سعر' + (want.name ? ' لـ' + h(want.name) : '') + '</b> — راجع القطع:' + rows +
      (missing.length ? '<div style="color:#b91c1c;font-size:12.5px">ما لقيت: ' + missing.map(h).join(' · ') + ' (ضيفها بإيدك بالصفحة)</div>' : '') +
      '<div style="margin-top:4px">المجموع: <b dir="ltr" data-gbp-total>$' + Math.round(total * 100) / 100 + '</b></div>' +
      link(h(qurl(found.map(function (f) { return { id: f.c[0].id, q: f.q }; }), want.name)), 'افتح العرض معبّى') + '<br><span style="font-size:11px;color:#64748b">ما بينحفظ شي لحدّ ما تطبعه أو تبعته.</span></div>';
  }
  /* تغيير الاختيار ⇒ الرابط والمجموع بيتحدّثوا */
  var wired = false;
  function wire() {
    if (wired) return; wired = true;
    g.document.addEventListener('change', function (e) {
      var mb = e.target.closest && e.target.closest('[data-gbm-box]'); if (mb) return moveSync(mb);
      var box = e.target.closest && e.target.closest('[data-gbp]'); if (!box) return;
      var list = [], total = 0;
      box.querySelectorAll('[data-gbp-row]').forEach(function (r) {
        var s = r.querySelector('[data-gbp-pick]'), o = s.tagName === 'SELECT' ? s.options[s.selectedIndex] : s, q = +r.getAttribute('data-q') || 1;
        list.push({ id: s.value, q: q }); total += (+o.getAttribute('data-price') || 0) * q;
      });
      box.querySelector('[data-gbp-total]').textContent = '$' + Math.round(total * 100) / 100;
      box.querySelector('a').setAttribute('href', qurl(list, box.getAttribute('data-name')));
    });
  }
  g.GMTBrainPrep = { intent: intent, items: items, rank: rank, route: route, answer: answer, url: qurl, turl: turl, fill: fill };
})(window);
