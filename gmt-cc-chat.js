/* gmt-cc-chat.js — «💬 محادثة» بمركز القيادة (seq B1604)
   «حط لي فيها محادثه انا احط مثلا فيها صور او برونتات او شغلات بدي اياها او طلبات او اخطاء والاهم انه العقل يشرف على كل شيء
    والعقل ايضا والتقارير والاخطاء تنعرض فيها ايضا»
   ─ كلّ رسالة بتنحفظ حرفياً بهالجهاز (IndexedDB · الصور مصغّرة) ⇐ العقل بيشرف عليها فوراً (نوعها · خطّتها/بندها · بتشبه طلب قديم منفّذ/مفتوح؟ · لأيّ جلسة)
   ─ السؤال بيروح للعقل (GMTBrain.ask) إذا محمّل.
   ─ «📦 ابعت للجلسات»: ZIP واحد (نصّ حرفي + صور) ⇐ أيّ جلسة A/B/C: python3 tools/cc_inbox_ingest.py --zip <الملفّ> ⇐ بتسجّلها بالسجلّ الرسمي قبل أيّ شغل.
   ─ ما في كتابة على القاعدة من هون (جدول الاستلام المشترك بدّه موافقة المالك) — العقل والأخطاء قراءة بس. */
(function (global) {
  'use strict';
  var DB = 'gmt_cc_chat', ST = 'msgs', LSK = 'cc_chat_fallback', TRASH = 'cc_chat_trash';
  var DRK = 'cc_drafts';   /* مسوّدات تبويب «+ طلب/ملاحظة» بمركز القيادة */
  function drafts() { try { return JSON.parse(localStorage.getItem(DRK) || '[]') || []; } catch (e) { return []; } }
  function draftsUnsent() {
    return drafts().map(function (d, j) { return d && !d.sent && d.text ? { id: 'D' + String(d.at || '').replace(/\D/g, '').slice(0, 14), at: d.at || new Date().toISOString(), kind: /برومبت/.test(d.kind || '') ? 'prompt' : /خطأ|إصلاح/.test(d.kind || '') ? 'bug' : 'request', text: '[' + (d.kind || 'مسوّدة') + (d.tool ? ' · ' + d.tool : '') + ' · من «+ طلب/ملاحظة»]\n' + d.text, imgs: [], draft: j } : null; }).filter(Boolean);
  }
  var KINDS = [['auto', '🧠 خلّي العقل يحدّد'], ['request', '📝 طلب'], ['bug', '🐞 خطأ'], ['prompt', '📜 برومبت/وثيقة'], ['question', '❓ سؤال'], ['idea', '💡 فكرة/بدّي'], ['image', '🖼️ صورة'], ['note', '🗒️ ملاحظة']];
  var KL = {}; KINDS.forEach(function (k) { KL[k[0]] = k[1]; });
  function H() { return global.CCH; }
  function esc(s) { return H().esc(s); }

  /* ── التخزين: IndexedDB (الصور كبيرة) وإذا ما في ⇐ localStorage بلا صور */
  var dbP = null;
  function db() {
    if (dbP) return dbP;
    dbP = new Promise(function (ok) {
      try {
        var r = indexedDB.open(DB, 1);
        r.onupgradeneeded = function () { r.result.createObjectStore(ST, { keyPath: 'id' }); };
        r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ok(null); };
      } catch (e) { ok(null); }
    });
    return dbP;
  }
  function all() {
    return db().then(function (d) {
      if (!d) { try { return JSON.parse(localStorage.getItem(LSK) || '[]'); } catch (e) { return []; } }
      return new Promise(function (ok) { var q = d.transaction(ST).objectStore(ST).getAll(); q.onsuccess = function () { ok(q.result || []); }; q.onerror = function () { ok([]); }; });
    }).then(function (L) { return L.sort(function (a, b) { return b.at < a.at ? -1 : 1; }); });
  }
  function put(m) {
    return db().then(function (d) {
      if (!d) { return all().then(function (L) { L = L.filter(function (x) { return x.id !== m.id; }); var c = Object.assign({}, m, { imgs: [] }); L.unshift(c); try { localStorage.setItem(LSK, JSON.stringify(L)); } catch (e) {} }); }
      return new Promise(function (ok) { var t = d.transaction(ST, 'readwrite'); t.objectStore(ST).put(m); t.oncomplete = ok; t.onerror = ok; });
    });
  }
  function remove(m) {   // الحذف ⇐ سلّة المحادثة (بترجع بزرّ)
    try { var T = JSON.parse(localStorage.getItem(TRASH) || '[]'); T.unshift(Object.assign({}, m, { imgs: (m.imgs || []).length ? ['(' + m.imgs.length + ' صورة — محفوظة بالسلّة على هالجهاز)'] : [], deleted_at: new Date().toISOString() })); localStorage.setItem(TRASH, JSON.stringify(T.slice(0, 200))); } catch (e) {}
    try { var B = JSON.parse(localStorage.getItem(TRASH + '_full') || '[]'); B.unshift(m); localStorage.setItem(TRASH + '_full', JSON.stringify(B.slice(0, 20))); } catch (e) {}
    return db().then(function (d) {
      if (!d) return all().then(function (L) { try { localStorage.setItem(LSK, JSON.stringify(L.filter(function (x) { return x.id !== m.id; }))); } catch (e) {} });
      return new Promise(function (ok) { var t = d.transaction(ST, 'readwrite'); t.objectStore(ST).delete(m.id); t.oncomplete = ok; t.onerror = ok; });
    });
  }
  function shrink(file) {
    return new Promise(function (ok) {
      var fr = new FileReader();
      fr.onload = function () {
        var im = new Image();
        im.onload = function () {
          var s = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement('canvas');
          c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          ok(c.toDataURL('image/jpeg', 0.82));
        };
        im.onerror = function () { ok(null); }; im.src = fr.result;
      };
      fr.onerror = function () { ok(null); }; fr.readAsDataURL(file);
    });
  }

  /* ── إشراف العقل: نفس منطق الفرز الفوري بالمولّد (quick_triage) + مقارنة بكلّ الطلبات القديمة */
  var BUG = /(خطأ|خطا|غلط|ما عم|مو عم|ما بيشتغل|مابيشتغل|علّق|علق|error|Uncaught|undefined|is not|فشل|خربان|خرب|ما بيفتح|ما بيظهر|ما عم يظهر|مشكلة|مشكله)/i;
  var QST = /(\?|؟|شو |ليش|كيف|وين|هل |قديش|ايمت|إيمت|مين )/;
  var STOP = { 'في': 1, 'من': 1, 'على': 1, 'عل': 1, 'او': 1, 'أو': 1, 'و': 1, 'يا': 1, 'هاد': 1, 'هذا': 1, 'هي': 1, 'هو': 1, 'انا': 1, 'انت': 1, 'بدي': 1, 'لازم': 1, 'كمان': 1, 'شي': 1, 'شيء': 1, 'مع': 1, 'عن': 1, 'لا': 1, 'ما': 1, 'مو': 1, 'كل': 1, 'يعني': 1, 'بس': 1, 'اللي': 1, 'الى': 1, 'إلى': 1, 'ان': 1, 'أن': 1, 'اذا': 1, 'إذا': 1 };
  function norm(s) { return String(s || '').replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase(); }
  function toks(s) { var o = {}; norm(s).split(/[^؀-ۿa-z0-9]+/).forEach(function (w) { if (w.length > 2 && !STOP[w]) o[w.replace(/^ال/, '')] = 1; }); return o; }
  function sim(a, b) { var n = 0, m = 0; for (var k in a) { m++; if (b[k]) n++; } var mb = Object.keys(b).length; return m && mb ? n / Math.sqrt(m * mb) : 0; }
  var ITOK = null;
  function supervise(m) {
    var C = H(), D = C.D, t = m.text || '';
    var kind = m.kind !== 'auto' ? m.kind : (!t.trim() && (m.imgs || []).length) ? 'image' : t.length > 2500 ? 'prompt' : BUG.test(t.slice(0, 600)) ? 'bug' : (t.length < 300 && QST.test(t)) ? 'question' : 'request';
    var mt = toks(t.slice(0, 2000));
    if (!ITOK) { ITOK = []; D.tools.forEach(function (tl) { tl.items.forEach(function (it) { ITOK.push({ t: tl, it: it, k: toks(it.title + ' ' + tl.name) }); }); }); }
    var items = ITOK.map(function (x) { return { x: x, s: sim(mt, x.k) }; }).filter(function (r) { return r.s >= 0.18; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 3);
    var tool = m.tool || (items[0] ? items[0].x.t.code : '');
    var T = D.tools.filter(function (x) { return x.code === tool; })[0];
    return C.msgs().then(function (M) {
      var sims = M.filter(function (o) { return o.tri && o.preview; }).map(function (o) { return { o: o, s: sim(mt, toks((o.tri.summary || '') + ' ' + o.preview)) }; })
        .filter(function (r) { return r.s >= 0.3; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 3);
      var warn = [];
      sims.forEach(function (r) {
        var d = r.o.tri.done;
        if (d === 'yes') warn.push('بيشبه طلب قديم <b>منفّذ</b> ' + C.msgLink(r.o.id) + ' (seq ' + esc(r.o.seq || '—') + ') — تأكّد إنّه مو تكرار أو إنّه رجع خرب');
        else if (d === 'partial' || d === 'no') warn.push('بيشبه طلب <b>مفتوح</b> ' + C.msgLink(r.o.id) + ' (seq ' + esc(r.o.seq || '—') + ') — رح ينضمّ إله بدل طلب جديد');
      });
      return {
        kind: kind, tool: tool, toolName: T ? T.name : '', session: T ? T.session : '',
        items: items.map(function (r) { return { id: r.x.it.id, title: r.x.it.title.slice(0, 120), status: r.x.it.status, conf: Math.round(r.s * 100) / 100 }; }),
        similar: sims.map(function (r) { return { id: r.o.id, seq: r.o.seq, done: r.o.tri.done, sum: (r.o.tri.summary || r.o.preview).slice(0, 120), conf: Math.round(r.s * 100) / 100 }; }),
        warn: warn,
        route: kind === 'bug' ? 'خطأ ⇐ إصلاح فوري بجلسة ' + (T ? T.session : '؟') + ' (مو ناطر الخطّة)' : kind === 'question' ? 'سؤال ⇐ العقل بيجاوب هون' : kind === 'prompt' ? 'برومبت/وثيقة ⇐ بيندرس ويتوزّع على خطط أدواته' : 'بينضاف لخطّة ' + (T ? T.name + ' (' + T.code + ')' : 'أقرب أداة') + ' ⇐ بيندرس مع الموجود ⇐ بينفّذ بدفعة الأداة',
        at: new Date().toISOString(), by: 'العقل (فرز محلّي فوري — اقتراح مو قرار)'
      };
    });
  }

  /* ── ملخّص العقل: أخطاء · طلبات · جلسات · تقارير — كلّه قراءة */
  function brainBrief(box) {
    var C = H(), D = C.D, hy = D.hygiene || { counts: {} }, now = (D.now || {}).sessions || {}, tr = D.triage || {};
    var lines = [];
    Object.keys(now).forEach(function (k) { var v = now[k]; lines.push('🧭 الجلسة <b>' + esc(k) + '</b>: ' + esc(v.plan.slice(0, 110)) + ' · ' + (v.ahead_of_live ? '<b>' + v.ahead_of_live + ' تعديل ما انشر</b>' : 'منشور') + (v.next[0] ? ' · الجاي: ' + esc(v.next[0].slice(0, 90)) : '')); });
    lines.push('📬 طلباتك: <b>' + C.n((tr.by_done || {}).no + (tr.by_done || {}).partial + (tr.by_done || {}).unknown) + '</b> مفتوحة/مو واضحة من ' + C.n(tr.total) + ' · <a href="#clean">🧹 ' + C.n(hy.counts.stale_open) + ' منفّذة وبندها مفتوح · ' + C.n(hy.counts.forgotten) + ' منسية · ' + C.n(hy.counts.conflicts) + ' متضاربة</a>');
    lines.push('<span id="cb-err">🐞 جارٍ قراءة الأخطاء…</span>');
    lines.push('📊 التقارير: <a href="weekly_report.html">التقرير الأسبوعي</a> · <a href="#week">أسبوع الخطط</a> · <a href="center.html">مركز المعرفة (رحلة المشروع)</a>');
    box.innerHTML = '<div class="li"><div class="h">🧠 <b>العقل بيشرف</b> <span class="note">(قراءة بس — آخر مزامنة ' + esc(C.ago(D.meta.generated_at)) + ')</span></div><div class="t">' + lines.join('<br>') + '</div></div>';
    if (global.GMTSysErr) GMTSysErr.load(7).then(function (G) {
      var b = box.querySelector('#cb-err'); if (!b) return;
      if (!G) { b.innerHTML = '🐞 ما قدرت اقرا الأخطاء هلّق — <a href="#errors">جرّب من «الأخطاء»</a>'; return; }
      var live = G.filter(function (g) { return g.state !== 'fixed'; }), crit = live.filter(function (g) { return g.sev === 'crit'; }).length, back = G.filter(function (g) { return g.state === 'back'; }).length;
      b.innerHTML = (crit ? '🚨 <b>' + crit + ' حرج</b> · ' : '🐞 ') + 'أخطاء آخر ٧ أيّام: <b>' + live.length + '</b> مفتوح' + (back ? ' · ' + back + ' رجع بعد الإصلاح' : '') + ' <a href="#errors">التفاصيل</a>';
    });
  }

  function pack(m) {
    var s = m.sup || {};
    return '[محادثة المركز · ' + (KL[s.kind || m.kind] || m.kind) + (s.tool ? ' · ' + s.tool : '') + ' · ' + m.at.slice(0, 16).replace('T', ' ') + ' · ' + m.id + ((m.imgs || []).length ? ' · ' + m.imgs.length + ' صورة (بالـZIP)' : '') + ']\n' + (m.text || '(صورة بلا نصّ)');
  }
  function bundle(L) {
    return global.CCX.loadZip().then(function (JSZip) {
      var z = new JSZip(), md = ['# رسائل المالك من «💬 محادثة» مركز القيادة', '', '> لأيّ جلسة A/B/C: `python3 tools/cc_inbox_ingest.py --zip <هالملفّ>` ⇐ سجّل كلّ رسالة **حرفياً** بـgmt_owner_log + الأرشيف قبل أيّ شغل (CLAUDE.md 6ح).', ''];
      var J = L.map(function (m) {
        var imgs = (m.imgs || []).map(function (d, i) { var p = 'img/' + m.id + '_' + (i + 1) + '.jpg'; z.file(p, d.split(',')[1], { base64: true }); return p; });
        md.push('## ' + m.id + ' · ' + m.at.replace('T', ' ').slice(0, 16) + ' · ' + (KL[(m.sup || {}).kind || m.kind] || ''), '', '~~~~text', m.text || '', '~~~~', imgs.map(function (p) { return '![](' + p + ')'; }).join(' '), '', '> العقل (اقتراح): ' + ((m.sup || {}).route || '') + ((m.sup || {}).items || []).map(function (x) { return ' · ' + x.id; }).join(''), '');
        return { id: m.id, at: m.at, kind: m.kind, text: m.text, imgs: imgs, sup: m.sup };
      });
      z.file('inbox.json', JSON.stringify({ kind: 'gmt-cc-inbox', v: 1, made: new Date().toISOString(), messages: J }, null, 1));
      z.file('INBOX.md', md.join('\n'));
      return z.generateAsync({ type: 'blob' });
    });
  }

  function view(el) {
    var inner = document.createElement('div'); el.innerHTML = ''; el.appendChild(inner);
    inner.innerHTML = '<div class="card" id="cb-brief"></div>' +
      '<div class="card"><h2>💬 محادثة — احكي، الصق صورة، برومبت، طلب، خطأ</h2>' +
      '<div class="note" style="margin-bottom:6px">كلّ رسالة بتنحفظ <b>حرفياً</b> على هالجهاز، والعقل بيشرف عليها فوراً (نوعها · خطّتها · بتشبه شي قديم؟). لتوصل للجلسات: «📦 ابعت للجلسات» ⇐ ZIP بتعطيه لأيّ جلسة. <b>ما بيتنفّذ شي تلقائياً.</b></div>' +
      '<textarea id="cb-t" placeholder="اكتب هون… (فيك تلصق صورة بـCtrl+V)" style="min-height:90px"></textarea>' +
      '<div class="flt" style="margin-top:6px"><select id="cb-k">' + KINDS.map(function (k) { return '<option value="' + k[0] + '">' + esc(k[1]) + '</option>'; }).join('') + '</select>' +
      '<select id="cb-tool"><option value="">الأداة: العقل يحدّد</option>' + H().D.tools.map(function (t) { return '<option value="' + esc(t.code) + '">' + esc(t.name) + ' (' + esc(t.session) + ')</option>'; }).join('') + '</select>' +
      '<label class="btn" style="cursor:pointer">📷 صور<input id="cb-img" type="file" accept="image/*" multiple hidden></label></div>' +
      '<div id="cb-prev" class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px"></div>' +
      '<div class="row" style="margin-top:8px"><button class="btn red" type="button" id="cb-send">إرسال</button><span class="note" id="cb-n"></span></div></div>' +
      '<div class="card"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:6px"><h2 style="margin:0">رسائلك <span class="note">(الأحدث فوق)</span></h2>' +
      '<div class="row" style="gap:6px;flex-wrap:wrap"><input id="cb-q" type="search" placeholder="ابحث…" style="max-width:180px"><select id="cb-f"><option value="">الكلّ</option><option value="unsent">لسّا ما انبعت</option><option value="sent">انبعت</option></select>' +
      '<button class="btn" type="button" id="cb-zip">📦 ابعت للجلسات</button><button class="btn" type="button" id="cb-cp">📋 انسخ نصّ اللي ما انبعت</button></div></div><div class="list" id="cb-l" style="margin-top:8px"></div>' +
      '<details class="li" style="margin-top:8px"><summary>🗑️ سلّة المحادثة (المحذوف بيرجع)</summary><div id="cb-tr"></div></details></div>';
    var $ = function (s) { return inner.querySelector(s); }, pend = [];
    brainBrief($('#cb-brief'));
    function prev() { $('#cb-prev').innerHTML = pend.map(function (d, i) { return '<span style="position:relative"><img src="' + d + '" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:8px"><button class="btn" type="button" data-rm="' + i + '" style="position:absolute;top:-6px;left:-6px;padding:0 6px">×</button></span>'; }).join(''); }
    function addFiles(fl) { Array.prototype.slice.call(fl || []).filter(function (f) { return /^image\//.test(f.type); }).slice(0, 8).forEach(function (f) { shrink(f).then(function (d) { if (d) { pend.push(d); prev(); } }); }); }
    $('#cb-img').onchange = function () { addFiles(this.files); this.value = ''; };
    $('#cb-t').addEventListener('paste', function (e) { var it = (e.clipboardData || {}).files; if (it && it.length) addFiles(it); });
    $('#cb-prev').onclick = function (e) { var b = e.target.closest('[data-rm]'); if (b) { pend.splice(+b.dataset.rm, 1); prev(); } };
    function draw() {
      return all().then(function (L) {
        var q = norm($('#cb-q').value.trim()), f = $('#cb-f').value;
        var R = L.filter(function (m) { return (!f || (f === 'sent') === !!m.sent) && (!q || norm(m.text + ' ' + ((m.sup || {}).tool || '')).indexOf(q) >= 0); });
        $('#cb-l').innerHTML = R.map(function (m) {
          var s = m.sup || {};
          return '<div class="li cb-m" data-id="' + esc(m.id) + '"><div class="h"><span class="chip">' + esc(KL[s.kind || m.kind] || m.kind) + '</span> ' + (s.tool ? '<code>' + esc(s.tool) + '</code> ' + (s.session ? H().sc(s.session) : '') : '') + ' · ' + esc(H().ago(m.at)) + ' · ' +
            (m.sent ? '<span class="chip s-done">انبعت ' + esc(H().ago(m.sent)) + '</span>' : '<span class="chip s-partial">على هالجهاز بس</span>') + '</div>' +
            (m.text ? '<div class="t" style="white-space:pre-wrap;overflow-wrap:anywhere">' + (m.text.length > 1500 ? esc(m.text.slice(0, 1500)) + '<details class="more"><summary>… اعرض الكلّ (' + m.text.length + ' حرف — محفوظ كامل)</summary>' + esc(m.text.slice(1500)) + '</details>' : esc(m.text)) + '</div>' : '') +
            ((m.imgs || []).length ? '<div class="row" style="flex-wrap:wrap;gap:6px">' + m.imgs.map(function (d) { return '<img src="' + d + '" alt="" style="max-width:120px;max-height:120px;border-radius:8px">'; }).join('') + '</div>' : '') +
            '<div class="note cb-sup">🧠 ' + esc(s.route || '…') + (s.items && s.items.length ? '<br>بنود قريبة: ' + s.items.map(function (x) { return H().idLink(x.id) + ' <span class="chip">' + esc(x.status) + '</span>'; }).join(' · ') : '') +
            (s.warn && s.warn.length ? '<br>⚠️ ' + s.warn.join('<br>⚠️ ') : '') + (m.answer ? '<div class="li" style="margin-top:6px"><b>جواب العقل:</b> ' + m.answer + '</div>' : '') + '</div>' +
            '<div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap"><button class="btn" type="button" data-a="cp">انسخ للجلسة</button><button class="btn" type="button" data-a="sent">' + (m.sent ? 'رجّعها «ما انبعت»' : 'علّمها انبعت') + '</button>' +
            (s.items && s.items[0] ? '<a class="btn" href="#plans" data-q="' + esc(s.items[0].id) + '">افتح البند</a>' : '') + '<button class="btn" type="button" data-a="del">🗑️</button></div></div>';
        }).join('') || '<div class="note">ما في رسائل لسّا — اكتب أوّل رسالة فوق.</div>';
        var T = []; try { T = JSON.parse(localStorage.getItem(TRASH + '_full') || '[]'); } catch (e) {}
        $('#cb-tr').innerHTML = T.map(function (m, i) { return '<div class="li"><div class="t">' + esc((m.text || '(صورة)').slice(0, 200)) + '</div><button class="btn" type="button" data-undo="' + i + '">رجّعها</button></div>'; }).join('') || '<div class="note">فاضية.</div>';
        return L;
      });
    }
    $('#cb-q').oninput = draw; $('#cb-f').onchange = draw;
    $('#cb-send').onclick = function () {
      var t = $('#cb-t').value, btn = this;
      if (!t.trim() && !pend.length) { $('#cb-n').textContent = 'اكتب شي أو حطّ صورة.'; return; }
      btn.disabled = true;
      var m = { id: 'CH-' + Date.now().toString(36).toUpperCase(), at: new Date().toISOString(), text: t, kind: $('#cb-k').value, tool: $('#cb-tool').value, imgs: pend.slice(), sent: null };
      supervise(m).then(function (s) {
        m.sup = s;
        if (s.kind === 'question' && global.GMTBrain && GMTBrain.ask) {
          return Promise.race([GMTBrain.ask(t), new Promise(function (ok) { setTimeout(function () { ok(null); }, 20000); })]).then(function (a) {
            if (a) m.answer = a.__html ? String(a) : esc(String(a)).replace(/\n/g, '<br>');
          }).catch(function () {});
        }
      }).then(function () { return put(m); }).then(function () {
        $('#cb-t').value = ''; pend = []; prev(); btn.disabled = false;
        $('#cb-n').textContent = 'انحفظت وانفرزت — ابعتها للجلسات لمّا تخلّص.';
        try { var J = JSON.parse(localStorage.getItem('cc_ops_journal') || '[]'); J.unshift({ at: m.at, ev: 'chat', id: m.id, kind: m.sup.kind, tool: m.sup.tool }); localStorage.setItem('cc_ops_journal', JSON.stringify(J.slice(0, 500))); } catch (e) {}
        draw();
      }).catch(function (e) { btn.disabled = false; $('#cb-n').textContent = 'ما انحفظت: ' + (e && e.message || e); });
    };
    $('#cb-l').onclick = function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      var id = b.closest('.cb-m').dataset.id;
      all().then(function (L) {
        var m = L.filter(function (x) { return x.id === id; })[0]; if (!m) return;
        if (b.dataset.a === 'cp') H().copy(pack(m), b);
        if (b.dataset.a === 'sent') { m.sent = m.sent ? null : new Date().toISOString(); put(m).then(draw); }
        if (b.dataset.a === 'del') remove(m).then(draw);
      });
    };
    $('#cb-tr').onclick = function (e) {
      var b = e.target.closest('[data-undo]'); if (!b) return;
      var T = []; try { T = JSON.parse(localStorage.getItem(TRASH + '_full') || '[]'); } catch (er) {}
      var m = T.splice(+b.dataset.undo, 1)[0]; try { localStorage.setItem(TRASH + '_full', JSON.stringify(T)); } catch (er) {}
      if (m) put(m).then(draw);
    };
    /* (seq B1623 «خود البرومبتات من المكان الي حطيته انا فيه») مسوّدات «+ طلب/ملاحظة» (cc_drafts) بتنضمّ لنفس الحزمة — ما في شي بيضلّ عالق بالجهاز */
    function unsent() { return all().then(function (L) { return L.filter(function (m) { return !m.sent; }).reverse().concat(draftsUnsent()); }); }
    function markSent(L) {
      var t = new Date().toISOString(), D = drafts(), dirty = false;
      L.forEach(function (m) { if (m.draft != null && D[m.draft]) { D[m.draft].sent = t; dirty = true; } });
      if (dirty) try { localStorage.setItem(DRK, JSON.stringify(D)); } catch (e) {}
      return Promise.all(L.filter(function (m) { return m.draft == null; }).map(function (m) { m.sent = t; return put(m); })).then(draw);
    }
    $('#cb-cp').onclick = function () { var b = this; unsent().then(function (L) { if (!L.length) { $('#cb-n').textContent = 'كلّ شي انبعت.'; return; } H().copy(L.map(pack).join('\n\n———\n\n'), b); }); };
    $('#cb-zip').onclick = function () {
      var b = this; unsent().then(function (L) {
        if (!L.length) { $('#cb-n').textContent = 'كلّ شي انبعت — ما في جديد.'; return; }
        b.disabled = true;
        bundle(L).then(function (blob) {
          var a = document.createElement('a'), name = 'GMT-INBOX-' + new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '') + '.zip';
          a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
          window.__ccLastInbox = { name: name, size: blob.size, n: L.length };
          b.disabled = false; $('#cb-n').textContent = 'نزل ' + name + ' (' + L.length + ' رسالة) — ارفعه لأيّ جلسة وقلّها «سجّل هدول».';
          return markSent(L);
        }).catch(function (er) { b.disabled = false; $('#cb-n').textContent = 'ما قدرت جهّز الـZIP: ' + (er && er.message || er); });
      });
    };
    { var nd = draftsUnsent().length; if (nd) $('#cb-n').textContent = '+ ' + nd + ' مسوّدة من «+ طلب/ملاحظة» لسّا ما انبعتت — بتنضاف تلقائياً لـ«📦 ابعت للجلسات».'; }
    draw();
  }
  global.CCChat = { view: view, supervise: supervise, all: all, put: put, bundle: bundle, brainBrief: brainBrief };
})(window);
