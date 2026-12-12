/* gmt-cc-ext.js — نظام التفويض الخارجي لمركز القيادة (seq B1599–B1602 · وثائق B1578–B1585)
 * لكلّ خطّة/ذراع/بند قابل للتفويض: مساحة مستقلّة ⇐ حزمة ZIP كاملة (الدستور · طلبات المالك حرفياً · السياق · الملفّات · خطّة التنفيذ · النصوص)
 * ⇐ Claude العادي ⇐ رفع النتيجة بنفس المكان ⇐ فحص ومقارنة ثلاثية (الأساس · المُرجَع · الحالي) ⇐ قرار مبدئي — الاعتماد والدمج والنشر عند Claude Code فقط.
 * السجلّ محلّي بالجهاز (cc_pkgs) — ما في كتابة على القاعدة من هون.
 * يعتمد على window.CCH (مساعدات الصفحة: D · IDX · esc · idLink · sc · chip · copy · ago · n · pkgFiles · pkgText · wsDone).
 */
(function (global) {
  'use strict';
  var H = function () { return global.CCH; };
  var RAW = 'https://raw.githubusercontent.com/general-media-tech/system__V/';
  var KIT_VER = 'kit-2';
  var FORBID = /(^|\/)(sw\.js|gmt-core\.js|gmt-config\.js)$/, SQLF = /\.sql$/i;   // SQL = اقتراح بس (B1603: «بيعطيني مخرجات ومع اس كيو ال») — ما بيندمج ولا بيتنفّذ
  var SKIP = /^(manifest\.json|CHANGES\.md|REPORT\.md|PROGRESS\.md|WORKLOG\.md|START\.md|PACKAGE.*\.md|README\.md|CONSTITUTION\.md|REQUESTS\.md|CONTEXT\.md|PLAN\.md|MISSING_FILES\.md)$/i;
  var STATES = { ready: 'جاهزة للتنزيل', downloaded: 'نزلت', external: 'قيد التنفيذ خارجياً', waiting: 'بانتظار استكمال', delivered: 'رجعت النتيجة', review: 'قيد مراجعة Claude Code',
    conflict: 'في تعارض', accepted: 'مقبولة', rejected: 'مرفوضة', correction: 'بدها تصحيح', stale: 'بدها تحديث الحزمة', superseded: 'استُبدلت بنسخة أحدث' };
  var ST_CLS = { accepted: 's-done', rejected: 'sA', conflict: 'sA', correction: 's-partial', stale: 's-partial', review: 's-studied', delivered: 's-studied' };

  /* ───── تخزين محلّي (لا كتابة فوق: كلّ تسليم بينضاف) */
  function pkgNo(id) { var m = /^GMT-PKG-(\d{4})-/.exec(id || ''); return m ? +m[1] : 0; }
  function nextNo(D) {
    var n = 0;
    ((D && D.packages) || []).forEach(function (p) { n = Math.max(n, pkgNo(p.package)); });
    Object.keys(load()).forEach(function (k) { n = Math.max(n, pkgNo(k)); });
    return ('000' + (n + 1)).slice(-4);
  }
  function dlvName(id, r) { var n = pkgNo(id); return (n ? 'GMT-DLV-' + ('000' + n).slice(-4) : 'DELIVERY-' + id) + '-r' + (r || 1) + '.zip'; }
  function load() { try { return JSON.parse(localStorage.getItem('cc_pkgs') || '{}'); } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem('cc_pkgs', JSON.stringify(o)); } catch (e) {} }
  function journal(ev) {   // سجلّ أحداث بيقراه العقل (B1597 §٢ · B1600)
    try { var j = JSON.parse(localStorage.getItem('cc_ops_journal') || '[]'); j.push(Object.assign({ at: new Date().toISOString() }, ev)); localStorage.setItem('cc_ops_journal', JSON.stringify(j.slice(-500))); } catch (e) {}
  }
  function upsert(pk, patch, ev) {
    var o = load(); o[pk.id] = Object.assign({ id: pk.id, scope: pk.scope, key: pk.key, tool: pk.tool, arm: pk.arm, items: pk.items, created: pk.created, history: [], deliveries: [] }, o[pk.id] || {}, patch || {});
    if (ev) { o[pk.id].history.push(Object.assign({ at: new Date().toISOString() }, ev)); journal(Object.assign({ pkg: pk.id, tool: pk.tool, items: pk.items }, ev)); }
    save(o); return o[pk.id];
  }
  function stateOf(id) { var p = load()[id]; return p ? p.state : 'ready'; }

  /* ───── أدوات ملفّات */
  function loadZip() {
    if (global.JSZip) return Promise.resolve(global.JSZip);
    return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'lib/jszip.min.js'; s.onload = function () { ok(global.JSZip); }; s.onerror = no; document.head.appendChild(s); });
  }
  function readFiles(list) {
    var out = {};
    return Promise.all(list.map(function (f) {
      if (/\.zip$/i.test(f.name)) return loadZip().then(function (Z) { return Z.loadAsync(f); }).then(function (z) {
        return Promise.all(Object.keys(z.files).filter(function (k) { return !z.files[k].dir && !/(^|\/)(__MACOSX|\.)/.test(k); }).map(function (k) { return z.files[k].async('string').then(function (t) { out[k] = t; }); }));
      });
      return f.text().then(function (t) { out[f.name] = t; });
    })).then(function () {
      var ks = Object.keys(out), pre = ks.length && ks.every(function (k) { return k.indexOf('/') > 0 && k.split('/')[0] === ks[0].split('/')[0]; }) ? ks[0].split('/')[0] + '/' : '';
      var o2 = {}; ks.forEach(function (k) { var n = k.slice(pre.length).replace(/^files\//, ''); if (!/^reference\//.test(n)) o2[n] = out[k]; });
      return o2;
    });
  }
  function gitBlob(text) {
    var b = new TextEncoder().encode(text), h = new TextEncoder().encode('blob ' + b.length + '\0'), all = new Uint8Array(h.length + b.length);
    all.set(h); all.set(b, h.length);
    return crypto.subtle.digest('SHA-1', all).then(function (d) { return Array.prototype.map.call(new Uint8Array(d), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); });
  }
  function syntaxErr(name, text) {
    var chunks = /\.js$/.test(name) ? [text] : (text.match(/<script>([\s\S]*?)<\/script>/g) || []).map(function (c) { return c.replace(/^<script>|<\/script>$/g, ''); });
    var errs = [];
    chunks.forEach(function (c, i) { try { new Function(c); } catch (e) { errs.push('سكربت ' + (i + 1) + ': ' + e.message); } });
    return errs;
  }
  function names(text) {
    var f = {}, ids = {};
    (text.match(/function\s+([A-Za-z_$][\w$]*)/g) || []).forEach(function (x) { f[x.replace(/function\s+/, '')] = 1; });
    (text.match(/\bid="([^"]+)"/g) || []).forEach(function (x) { ids[x.slice(4, -1)] = 1; });
    return { f: f, ids: ids };
  }
  function lineDiff(a, b) {   // عدد الأسطر المضافة/المحذوفة (تقريب بمجموعات الأسطر)
    var A = {}, B = {}, add = 0, del = 0;
    a.split('\n').forEach(function (l) { A[l] = (A[l] || 0) + 1; }); b.split('\n').forEach(function (l) { B[l] = (B[l] || 0) + 1; });
    Object.keys(B).forEach(function (l) { add += Math.max(0, B[l] - (A[l] || 0)); }); Object.keys(A).forEach(function (l) { del += Math.max(0, A[l] - (B[l] || 0)); });
    return { add: add, del: del };
  }
  function fetchText(u) { return fetch(u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }); }
  function kb(n) { return n < 1024 ? n + ' B' : (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB'; }

  /* ───── مساحات التفويض: خطّة · ذراع · بند (من الخطط الفعلية — مو أقسام ثابتة) */
  function scopes(code) {
    var C = H(), D = C.D, R = (D.readiness || {})[code] || {}, t = D.tools.find(function (x) { return x.code === code; });
    if (!t) return [];
    var ids = (R.deleg || []).slice(), out = [];
    if (!ids.length) return out;
    if (ids.length > 1) out.push({ scope: 'plan', key: 'P-' + code, title: 'كلّ الجاهز بخطّة «' + t.name + '» (' + ids.length + ' بند) — نزّلها كلّها بحزمة وحدة', ids: ids, t: t });
    var byArm = {};
    ids.forEach(function (i) { var a = C.IDX()[i].it.arm; (byArm[a] = byArm[a] || []).push(i); });
    Object.keys(byArm).forEach(function (a) { if (byArm[a].length > 1 && byArm[a].length < ids.length) out.push({ scope: 'arm', key: 'A-' + code + '-' + a, title: 'كلّ بنود ذراع «' + a + '» (' + byArm[a].length + ')', arm: a, ids: byArm[a], t: t }); });
    ids.forEach(function (i) { out.push({ scope: 'item', key: 'I-' + i, title: i, ids: [i], t: t, arm: C.IDX()[i].it.arm }); });
    return out;
  }
  var WS_CACHE = {};
  function wsData(code) {
    if (WS_CACHE[code]) return Promise.resolve(WS_CACHE[code]);
    return fetch('data/cc_ws/' + encodeURIComponent(code) + '.json?v=' + H().D.meta.head).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (j) { WS_CACHE[code] = j; return j; });
  }

  /* ───── تجميع الحزمة */
  function buildPkg(S) {
    var C = H(), D = C.D, IDX = C.IDX(), items = S.ids.map(function (i) { return IDX[i]; }).filter(Boolean);
    /* (B1693) بنود الكود أوّلاً ثمّ 📝 الدراسات (بلا كود) */
    S.ids = items.map(function (x) { return x.it.id; });   /* (B1694) الخارجي بينفّذ بس — ولا بند دراسة بالحزمة */
    var allowed = [], ref = [];
    items.forEach(function (x) { C.pkgFiles(x.it, x.t).forEach(function (f) { if (allowed.indexOf(f) < 0) allowed.push(f); }); });
    (S.t.files.match(/[\w؀-ۿ-]+\.(?:html|js)|gmt-[a-z0-9-]+/g) || []).map(function (f) { f = f.replace(/^[\u0600-\u06FF]+\u0640(?=[A-Za-z])/, ''); return /\.(html|js)$/.test(f) ? f : f + '.js'; }).forEach(function (f) {
      if (allowed.indexOf(f) < 0 && ref.indexOf(f) < 0 && !/^(sw|gmt-config)\.js$/.test(f)) ref.push(f);
    });
    /* B1651: «مع الملفّ اللي لازم يتعدّل ومع كلّ شي بيخصّه» ⇐ باقي ملفّات الأداة + المشترك + اختباراتها للقراءة */
    ref = ref.slice(0, 12);
    var specRead = []; items.forEach(function (x) { ((x.it.spec && x.it.spec.read) || []).forEach(function (f) { specRead.push(f); }); });
    /* (B1657) KNOWHOW (اللي الجلسة بتعرفه) + أنماط تصحيحات المالك كاملة + فهرس الأزرار (لا تعيد ميزة موجودة) */
    specRead.concat(['gmt-core.js', 'docs/دليل_المنفّذ_الخارجي.md', 'docs/معايير_Claude_العادي.md', 'docs/أنماط_تصحيحات_المالك.md', 'gmt-btnindex.js']).concat((WS_CACHE[S.t.code] && WS_CACHE[S.t.code].tests) || []).forEach(function (f) { if (allowed.indexOf(f) < 0 && ref.indexOf(f) < 0) ref.push(f); });
    var created = new Date().toISOString();
    /* (B1668 «كل واحد باسم مختلف او رقم في الاسم متسلسل يدل على النسخة … يضل عنا ارشيف») رقم متسلسل: أعلى رقم بسجلّ المستودع وبهالجهاز + ١ */
    var id = 'GMT-PKG-' + nextNo(D) + '-' + S.key.replace(/^I-/, '').replace(/[^\w-]/g, '') + '-' + D.meta.head;
    var seqs = [];
    items.forEach(function (x) { (String(x.it.src || '').match(/[AB]?\d{3,4}/g) || []).forEach(function (q) { if (seqs.indexOf(q) < 0) seqs.push(q); }); });
    return { id: id, scope: S.scope, key: S.key, tool: S.t.code, toolName: S.t.name, arm: S.arm || null, items: S.ids, itemObjs: items, t: S.t, created: created,
      allowed: allowed, reference: ref, seqs: seqs, kit: KIT_VER, baseline: D.meta.head, version: D.meta.version, built: D.meta.generated_at };
  }
  /* (seq B1673 «نزلتها الصبح … وقبل هاي التحديث فلسه فيها شغل … اذا انضاف شيء لازم يعطيني ارجع انزلها … اما برونت فوق الملف القديم او … ملف جديد»)
     بصمة لكلّ بند (وصفه + مواصفته) بتنحفظ بالـmanifest وقت التنزيل ⇐ إذا تغيّرت بالخطّة بعدين ⇐ «🔄 الخطّة اتغيّرت بعد ما نزّلتها» */
  function itemFp(it) {
    var sp = it.spec || null, s = JSON.stringify([it.title, sp ? [sp.title, sp.files, sp.owner, sp.auto ? 0 : [sp.steps, sp.accept, sp.forbid, sp.traps]] : 0]), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36);
  }
  function manifestOf(pk, fps) {
    return { package: pk.id, kit: pk.kit, scope: pk.scope, plan: { code: pk.tool, name: pk.toolName }, arm: pk.arm, items: pk.items, item: pk.items[0], tool: pk.tool,
      workstream: null, based_on: pk.id + '.zip', deliver_as: dlvName(pk.id, 1), baseline_commit: pk.baseline, version: pk.version, center_built_at: pk.built, created: pk.created,
      owner_messages: pk.seqs, depends_on: [].concat.apply([], pk.itemObjs.map(function (x) { return x.it.refs || []; })),
      allowed_files: pk.allowed, expected_files: pk.allowed, read_only_files: pk.reference, forbidden: ['sw.js', 'gmt-core.js', 'gmt-config.js', 'أيّ ملفّ غير allowed_files'], sql_policy: 'اقتراح بـsql/*.sql بس — بيراجعه Claude Code وبيوافق المالك قبل أيّ تنفيذ',
      fingerprints: fps, item_fp: pk.itemObjs.reduce(function (o, x) { o[x.it.id] = itemFp(x.it); return o; }, {}), done: false };
  }
  function constitution(pk, ws) {
    var rules = (ws.rules || []).map(function (r) { return '- **' + r[0] + '** ' + r[1] + ' ⇐ ' + r[2]; }).join('\n');
    return ['# دستور العمل — ' + pk.id, '', '## ١) قواعد GMT العامّة (إلزامية)',
      '- النظام HTML/JS ثابت بلا بناء على GitHub Pages + قاعدة Supabase. الواجهة عربي RTL. المستودع عامّ ⇐ لا أسرار ولا أرقام زبائن ولا تفاصيل ثغرات بأيّ ملفّ.',
      '- **صلاحياتك:** تعديل `allowed_files` بس. `read_only_files` للقراءة والفهم. ممنوع: sw.js · gmt-core.js · gmt-config.js · مكتبات جديدة · ملفّات جديدة بلا سبب مكتوب.',
      '- **قاعدة البيانات:** إذا المهمّة بدها تغيير بالقاعدة ⇐ اكتبه **اقتراح** بملفّ `sql/001_وصف.sql`: آمن للتكرار (IF NOT EXISTS) · بلا حذف بيانات · بلا أسرار · بلا صلاحية كتابة للزوّار (anon) · بلا بيانات تجريبية — واشرحه بـREPORT.md. **ما بيتنفّذ** إلّا بعد مراجعة Claude Code وموافقة المالك.',
      '- **لا توسيع للنطاق:** نفّذ المطلوب بـPLAN.md بس. اقتراحات التحسين ⇐ اكتبها بـREPORT.md، لا تنفّذها.',
      '- **لا إعادة هندسة:** ما تغيّر بنية الملفّات ولا أسماء الدوال/المتغيّرات/الـids ولا أحداث الأزرار الموجودة، وما تحذف وظيفة.',
      '- **المال والتشغيل الحسّاس:** ما تعتمد ولا تغيّر أيّ حساب مالي أو سعر أو كمّية مخزون أو ختم أو صلاحية تلقائياً. إذا المهمّة بتمسّها ⇐ وقّف: «بدّه Claude Code».',
      '- **البيانات والتكاملات:** ما تغيّر أسماء أعمدة أو جداول أو استدعاءات Supabase أو مفاتيح localStorage الموجودة.',
      '- **الغموض والتعارض:** لا تخمّن. «ناقصني: …» بـPROGRESS.md وكمّل المستقلّ. تعارض بين الطلب والكود ⇐ سجّله مع حلّين بلا تنفيذ.',
      '- **الواجهة:** موبايل 390px ولابتوب 1366px بلا تمرير أفقي · نصوص الموظفين لهجة سورية بسيطة · صفحات الزبائن فصحى بلا إيموجي · الأحدث فوق · زرّ رجوع آمن.',
      '- **الاختبار والتسليم:** ما تدّعي اختبار ما صار · التسليم ZIP بالملفّات الكاملة + manifest.json + **WORKLOG.md** + CHANGES.md + REPORT.md + PROGRESS.md.',
      '- **WORKLOG.md إلزامي (طلب المالك B1608):** بعد كلّ خطوة اكتب فيه: شو عملت · كيف · البرومبت اللي انعطاك حرفياً · الملفّات · شو اختبرت · القرارات وسببها. تسليم بلا WORKLOG بيرجع «بدّه تصحيح».',
      '', '## ٢) قواعد خاصّة بهالخطّة (دروس من تصحيحات المالك السابقة)', rules || '- —', '',
      '## ٣) التمييز بين أنواع النصوص (بـREQUESTS.md)', '1. **طلب أصلي من المالك** — نصّه الحرفي. هو المرجع.', '2. **قرار/جواب المالك** — معتمد.', '3. **تفسير (Sonnet/الذكاء الاصطناعي)** — مساعدة للفهم، **مو قرار**.', '4. **بند بالخطّة** — صياغة Claude Code للطلب؛ إذا تعارض مع الطلب الأصلي، الطلب الأصلي أقوى وسجّل التعارض.', '5. **غير محسوم** — لا تنفّذه؛ اذكره بـREPORT.md.'].join('\n');
  }
  function requestsMd(pk, ws) {
    var ids = pk.items, direct = [], ctx = [];
    (ws.requests || []).forEach(function (r) {
      var d = r.items.some(function (i) { return ids.indexOf(i) >= 0; }) || pk.seqs.some(function (q) { return String(r.seq).replace(/\D/g, '') === q.replace(/\D/g, ''); });
      (d ? direct : ctx).push(r);
    });
    var fmt = function (r) {
      return '### ' + r.id + ' · seq ' + (r.seq || '—') + ' · ' + r.date + ' ' + r.time + ' · الجلسة ' + r.session + ' — **' + r.label + '**' + (r.archive_status ? ' · حالة الأرشيف: ' + r.archive_status : '') + (r.link_conf < 0.9 ? ' · (ربط بثقة ' + r.link_conf + ')' : '') +
        '\n\n~~~~text\n' + r.text + '\n~~~~' + (r.interp ? '\n\n> تفسير (Sonnet — مو قرار): ' + r.interp : '');
    };
    return ['# طلبات المالك الأصلية — حرفياً', '', '> المصدر: الأرشيف المستقلّ لرسائل المالك (`docs/أرشيف_المالك/`) — نفس النصّ كما كتبه (الأرقام الطويلة مخفيّة للخصوصية). مرتّبة من الأقدم للأحدث: الأحدث بيصحّح الأقدم.', '',
      '## ١) مرتبطة مباشرة بمهامّ الحزمة (' + direct.length + ')', direct.map(fmt).join('\n\n') || '— (ما في رسالة مربوطة مباشرة؛ اعتمد على البند بـPLAN.md + السياق تحت)', '',
      '## ٢) سياق الخطّة «' + pk.toolName + '» — طلبات تانية بنفس الأداة (آخر ' + Math.min(ctx.length, 40) + ')', ctx.slice(-40).map(fmt).join('\n\n') || '—', '',
      '## ٣) غير محسوم (لا تنفّذه)', (ws.undecided || []).map(function (q) { return '- ' + q; }).join('\n') || '—'].join('\n');
  }
  function contextMd(pk, ws) {
    var R = ws.relations || {};
    return ['# سياق المشروع — ' + pk.toolName + ' (`' + pk.tool + '`)', '',
      '- **الأساس:** commit `' + pk.baseline + '` · الإصدار `' + pk.version + '` · بيانات المركز مبنية ' + pk.built + ' · الحزمة انعملت ' + pk.created,
      '- **آخر تحديث منشور يخصّ الأداة:** ' + (ws.last_release ? 'v' + ws.last_release.v + ' (' + ws.last_release.at.slice(0, 10) + ' · ' + ws.last_release.batch + ') — ' + ws.last_release.title : '—'),
      '- **نسبة إنجاز الخطّة (من الجدول):** ' + ws.progress + '% · الجلسة المسؤولة: ' + ws.session,
      '- **ملفّات الأداة:** ' + ws.files.join(' · '), '',
      '## العلاقات', '- بتعتمد على أدوات: ' + ((R.depends_on || []).map(function (m) { return m.to + ' (' + m.n + ')'; }).join(' · ') || '—'),
      '- أدوات بتعتمد عليها: ' + ((R.needed_by || []).map(function (m) { return m.from + ' (' + m.n + ')'; }).join(' · ') || '—'),
      '- **ملفّات مشتركة لا تكسرها** (أيّ تغيير فيها بيمسّ أدوات تانية): ' + ((R.shared_files || []).map(function (f) { return f.file + ' ⇐ ' + f.tools.join('/'); }).join(' · ') || '—'), '',
      '## منفّذ قبل (لا تعيده ولا تكسره)', (ws.done || []).slice(-40).map(function (d) { return '- ' + d[0] + ' — ' + d[1] + (d[2] ? ' [' + d[2] + ']' : ''); }).join('\n') || '—', '',
      '## لسّا مفتوح بالخطّة (مو كلّه إلك — إلك بس اللي بـPLAN.md)', (ws.open || []).map(function (d) { return '- ' + d[0] + ' (' + d[2] + ') — ' + d[1]; }).join('\n') || '—', '',
      '## مشاكل معروفة (بلاغات المالك لسّا مو مأكّد حلّها)', (ws.known_problems || []).map(function (d) { return '- ' + d[0] + ' seq ' + d[1] + ': ' + d[2]; }).join('\n') || '—'].join('\n');
  }
  function planMd(pk) {
    return ['# خطّة التنفيذ — ' + pk.id, '', '## الهدف النهائي', pk.itemObjs.map(function (x) { return '- ' + x.it.id + ': ' + x.it.title; }).join('\n'), '',
      '## الخطوات (بالأولوية — وحدة ورا التانية)', pk.itemObjs.map(function (x, i) {
        var sp = x.it.spec, ws = WS_CACHE[pk.tool] || {}, det = (ws.details || {})[x.it.id], anc = (ws.anchors || {})[x.it.id];
        if (sp) return '### ' + (i + 1) + ') ' + x.it.id + ' — ' + (sp.title || x.it.title) +
          (sp.owner ? '\n- **كلام المالك الحرفي:** ' + sp.owner : '') + (sp.now ? '\n- **الوضع الحالي:** ' + sp.now : '') +
          '\n- **الملفّات اللي بتعدّلها:** ' + sp.files.map(function (f) { return '`files/' + f + '`' + ((sp.new || []).indexOf(f) >= 0 ? ' (🆕 ملفّ جديد — أنشئه)' : ''); }).join(' · ') + (sp.read.length ? '\n- **اقراها قبل (reference/):** ' + sp.read.map(function (f) { return '`' + f + '`'; }).join(' · ') : '') +
          '\n\n**الخطوات بالترتيب:**\n' + sp.steps.map(function (st, k) { return (k + 1) + '. ' + st; }).join('\n') +
          ((sp.forbid || []).length ? '\n\n**⛔ ممنوع:**\n' + sp.forbid.map(function (a) { return '- ' + a; }).join('\n') : '') +
          '\n\n**القبول (لازم كلّه يتحقّق — اكتب بـREPORT.md كيف فحصت كلّ واحد):**\n' + sp.accept.map(function (a) { return '- [ ] ' + a; }).join('\n') +
          (sp.traps.length ? '\n\n**⚠️ مزالق بتعرفها الجلسة (وقعوا فيها قبلك):**\n' + sp.traps.map(function (a) { return '- ' + a; }).join('\n') : '') +
          (det ? '\n\n<details><summary>الخلفية من خطّة الأداة (للفهم — مو مهامّ إضافية)</summary>\n\n' + det + '\n\n</details>' : '') +
          (anc && anc.length ? '\n- أماكن بالكود: ' + anc.join(' · ') : '');
        return '### ' + (i + 1) + ') ' + x.it.id + ' (' + (x.it.size || '—') + ' · ذراع ' + x.it.arm + ')\n- المطلوب: ' + x.it.title + '\n- المصدر: ' + (x.it.src || '—') + ((x.it.refs || []).length ? '\n- بيعتمد على (خلصت): ' + x.it.refs.join(' · ') : '') +
          '\n- معايير القبول: المطلوب متحقّق حرفياً كما بالطلب الأصلي (REQUESTS.md) · ولا وظيفة قديمة انكسرت · بلا أخطاء console · بلا تمرير أفقي 390/1366' +
          '\n- اختبار مطلوب: افتح الصفحة المعنية (أو اقرا الكود بعناية إذا ما فيك تشغّلها) ⇐ جرّب الحالة الطبيعية + فاضي + خطأ ⇐ سجّل شو اختبرت فعلاً';
      }).join('\n\n'), '',
      '## نقاط التوقّف (ارجع لـClaude Code)', '- المهمّة بدها ملفّ مو بـallowed_files أو قاعدة بيانات أو مال/صلاحيات', '- تعارض بين الطلب الأصلي والكود الحالي أو بند بالخطّة', '- شي «غير محسوم» بـREQUESTS.md',
      '', '## حفظ التقدّم والاستكمال', '- بعد كلّ خطوة: حدّث PROGRESS.md (خلص · ملفّات تغيّرت · باقي · الخطوة الجاية) وكمّل بلا ما تستنّى.', '- عند «أكمل»: اقرا PROGRESS.md وكمّل من آخر نقطة.',
      '', '## مسموح إلك', '- تدرس المهمّة وتحطّ خطّة تنفيذ محدودة ضمن النطاق، وتقترح تحسينات (بـREPORT.md) — بلا إعادة هندسة ولا تغيير قرارات معمارية.'].join('\n');
  }
  function texts(pk) {
    var multi = pk.items.length > 1;
    return {
      mode: multi ? 'Project' : 'Conversation',
      why: multi ? pk.items.length + ' مهامّ مترابطة وبتاخد أكتر من جلسة ⇐ Project «GMT — تنفيذ خارجي» بتعليمات ثابتة (أو محادثة جوّاه).' : 'مهمّة وحدة إلها بداية ونهاية ⇐ محادثة عادية (أو محادثة جوّا مشروع «GMT — تنفيذ خارجي»).',
      initial: ['مرحبا. رفعتلك ZIP فيه حزمة عمل كاملة لمشروع GMT (' + pk.id + ').', 'اقرا بهالترتيب قبل ما تكتب أيّ كود: START.md ⇐ CONSTITUTION.md ⇐ PLAN.md ⇐ REQUESTS.md (طلباتي الأصلية حرفياً) ⇐ CONTEXT.md ⇐ manifest.json ⇐ files/ (المسموح تعديله) ⇐ reference/ (للقراءة بس).',
        'بعدين لخّصلي بـ٥ أسطر شو فهمت وشو رح تعدّل، وبلّش التنفيذ فوراً بلا ما تستنّى موافقتي. التزم بـCONSTITUTION.md حرفياً، وحدّث PROGRESS.md وWORKLOG.md (شو عملت وكيف + هالبرومبت نفسه حرفياً) بعد كلّ خطوة. إذا شي ناقص: «ناقصني: …» وكمّل المستقلّ.'].join('\n'),
      resume: 'أكمل. اقرا آخر PROGRESS.md وWORKLOG.md وكمّل الحزمة ' + pk.id + ' من آخر نقطة. لا تعيد اللي خلص ولا توسّع المهمّة. أوّل سطر: «وصلت لـ… · باقي …». حدّث PROGRESS.md وWORKLOG.md (مع هالبرومبت حرفياً) بعد كلّ خطوة.',
      inspect: ['فحص نهائي إلزامي للحزمة ' + pk.id + ' من أوّلها لآخرها (مو بس آخر تعديل) — اكتب REPORT.md:', 'A) وظيفي: كلّ متطلّب بـPLAN.md وREQUESTS.md ⇐ منفّذ؟ وين؟ فرق بين المطلوب والمنفّذ؟',
        'B) رجوع للخلف: قارن كلّ ملفّ بنسخته الأصلية بـfiles/ — انحذف/تعطّل شي؟ تغيّرت أسماء دوال أو ids أو أحداث؟ تغيير برّا النطاق؟', 'C) بنيوي: المراجع والاستدعاءات والروابط · ملفّات جديدة/محذوفة',
        'D) بصري (إذا واجهة): موبايل 390px · لابتوب 1366px · الحالات (فاضي/تحميل/خطأ)', 'E) كود: أخطاء · تكرار · سلامة', 'F) دليل الاختبار: شو اختبرت فعلاً ونتيجته · شو ما اختبرت وليش · شو لازم ينفحص ببيئة GMT. ممنوع ادّعاء اختبار ما صار.',
        'صلّح المشاكل ضمن النطاق وأعد الفحص، وسجّل الباقي.'].join('\n'),
      deliver: ['جهّز التسليم كـZIP واحد اسمه ' + dlvName(pk.id, 1) + ' (المحاولة التانية r2 · التالتة r3 … ولا مرّة نفس الاسم) فيه:', '- الملفّات المعدّلة **كاملة** بنفس أسمائها (بالجذر أو بمجلّد files/) — من allowed_files بس', '- **مختصر (B1686):** CHANGES.md سطر لكلّ تغيير · REPORT.md ≤ ٤٠ سطر (القبول ✅/❌ + الباقي) · ممنوع تنسخ كود جوّا الوثائق أو الرسالة — الدمج آلي', '- manifest.json نفسه مع "done": true/false و"changed_files" و"new_files" و"deleted_files"',
        '- CHANGES.md: لكلّ ملفّ شو تغيّر وليش ووين + الدوال والـids المتأثّرة', '- REPORT.md: الفحص A–F + المشاكل الباقية + القيود + اللي ما انعمل + شو بدّه مراجعة Claude Code + توصيتك (مو اعتماد)', '- PROGRESS.md آخر نسخة', '- **WORKLOG.md** (إلزامي): كلّ خطوة شو عملت وكيف + البرومبتات اللي انعطيتها حرفياً + شو اختبرت', '- sql/ (إذا المهمّة بدها تغيير بالقاعدة) — كلّ تغيير بملفّ لحاله `sql/NN_وصف.sql` وبأوّله تعليق: شو بيعمل · ليش · كيف نرجع عنه — اقتراح بس',
        'إذا ما بتقدر تعمل ZIP: أعطيني كلّ ملفّ ككتلة كود كاملة مع اسمه.'].join('\n')
    };
  }
  /* (B1652) المالك رفع الحزمة بلا كلمة ⇐ Claude سأل «بدّك ابدأ؟» ⇐ أمر دائم: الرفع نفسه = ابدأ */
  var AUTO_GO = '> ⚡ **أمر دائم من المالك:** رفع هالملفّ — حتى بلا ولا كلمة — معناه «ابدأ». **ابدأ التنفيذ فوراً وكمّل للآخر بلا ما تسأل «بدّك ابدأ؟»**. ما بتوقف إلّا عند نقطة توقّف مكتوبة بـPLAN.md (مال · قاعدة · تضارب) — وحتى هيك كمّل الباقي وحطّ السؤال بالتقرير بالآخر.';
  function startMd(pk, T) {
    return ['# START — ' + pk.id, '', AUTO_GO, '', '- الحزمة: `' + pk.id + '` · نسخة الحقيبة ' + pk.kit, '- الخطّة: ' + pk.toolName + ' (`' + pk.tool + '`)' + (pk.arm ? ' · الذراع: ' + pk.arm : '') + ' · المهامّ: ' + pk.items.join(' · '),
      '- الأساس: commit `' + pk.baseline + '` · `' + pk.version + '` · انعملت ' + pk.created, '- طريقة التشغيل المقترحة: **' + T.mode + '** — ' + T.why, '',
      '## محتويات الحقيبة', '- CONSTITUTION.md — الدستور والقواعد (العامّة + الخاصّة بالخطّة)', '- PLAN.md — الهدف والخطوات ومعايير القبول ونقاط التوقّف', '- REQUESTS.md — طلبات المالك الأصلية حرفياً (مرتبطة مباشرة + سياق) + غير المحسوم',
      '- CONTEXT.md — وصف الأداة · العلاقات · الملفّات المشتركة · المنفّذ والمفتوح · المشاكل المعروفة', '- PACKAGE.md — بطاقة كلّ مهمّة', '- manifest.json — الهويّة والبصمات والمسموح/الممنوع', '- PROGRESS.md — دفتر التقدّم (حدّثه بعد كلّ خطوة)', '- **WORKLOG.md — إلزامي: شو اشتغلت وكيف + البرومبتات حرفياً** (Claude Code بيقراه أوّل شي)',
      '- files/ — المسموح تعديله: ' + pk.allowed.join(' · '), '- reference/ — للقراءة بس: ' + (pk.reference.join(' · ') || '—'), '',
      '## ١) رسالة البداية', '```', T.initial, '```', '## ٢) الاستكمال', '```', T.resume, '```', '## ٣) الفحص النهائي', '```', T.inspect, '```', '## ٤) التسليم', '```', T.deliver, '```'].join('\n');
  }
  function progressMd(pk) {
    return ['# PROGRESS — ' + pk.id, '', 'نسبة تقديرية: 0% (مو دليل — الدليل الملفّات والاختبارات)', '', '## المهامّ', pk.itemObjs.map(function (x) { return '- [ ] ' + x.it.id + ' — ' + x.it.title.slice(0, 120); }).join('\n'),
      '', '## خلص', '-', '', '## ملفّات تغيّرت', '-', '', '## اختبارات نُفّذت / ما نُفّذت', '-', '', '## ناقصني', '-', '', '## الخطوة الجاية', '- ابدأ بـ' + pk.items[0]].join('\n');
  }

  /* (B1608 «يلزم اللي اشتغل يكتب شو اشتغل كيف اشتغل … يكتب فيه برونتات بحيث انت تقرا شو انجز وتفحص وتزامن») */
  var NEED_DOCS = ['WORKLOG.md', 'CHANGES.md', 'REPORT.md'];
  function worklogMd(pk) {
    return ['# WORKLOG — ' + pk.id + ' (إلزامي — بدونه التسليم بيرجع)', '', '> اكتب هون **كلّ** شي عملته، خطوة بخطوة، بنفس اللحظة — Claude Code بيقرا هالملفّ أوّل شي ليفحص ويزامن.', '',
      '## مين اشتغل', '- الأداة/النموذج: (Claude العادي · Project · نموذج تاني…)', '- بلّشت: · خلصت:', '',
      '## البرومبتات اللي انعطت (حرفياً — من المالك أو منك لنفسك)', '~~~~text', '(الصق كلّ برومبت بالترتيب)', '~~~~', '',
      '## الخطوات', '### خطوة ١ — ' + (pk.items[0] || ''), '- شو عملت:', '- كيف (الطريقة والسبب):', '- الملفّات اللي تغيّرت (الدالّة/السطر):', '- اختبرت شو ونتيجته (أو «ما اختبرت لأنّ…»):', '- قرار أخدته ولِيش:', '- مشكلة/شي ناقص:', '',
      '## اللي ما انعمل ولِيش', '-', '', '## شو لازم Claude Code يفحص بالتحديد', '-'].join('\n');
  }

  /* ───── فحص الحداثة قبل التنزيل (B1600) */
  function freshness(pk) {
    /* (B1702) ملفّ اختبار جديد (spec.new) لسّا مو موجود — المنفّذ بينشئه ⇐ ما منطلبه من الموقع (كان بيعطي 404 خطأ حرج) */
    var C = H(), D = C.D, nf = newFiles(pk), files = pk.allowed.concat(pk.reference).filter(function (f) { return nf.indexOf(f) < 0; }), out = { files: {}, ok: true, stale: [], missing: [], total: 0, swOk: true };
    return fetchText('sw.js?cc=' + Date.now()).then(function (sw) { var v = (sw.match(/VERSION\s*=\s*'([^']+)'/) || [])[1]; out.liveVersion = v; out.swOk = !v || v === D.meta.version; }).catch(function () {}).then(function () {
      return Promise.all(files.map(function (f) {
        return fetchText(encodeURI(f) + '?cc=' + Date.now()).then(function (t) {
          out.total += t.length; out.files[f] = { text: t, size: t.length };
          return gitBlob(t).then(function (h) { var fp = (D.fingerprints || {})[f]; out.files[f].blob = h.slice(0, 12); if (fp && h.slice(0, fp.length) !== fp) { out.stale.push(f); out.ok = false; } });
        }).catch(function () { out.missing.push(f); if (pk.allowed.indexOf(f) >= 0) out.ok = false; });
      }));
    }).then(function () { if (!out.swOk) out.ok = false; return out; });
  }
  function newFiles(pk) { var o = []; (pk.itemObjs || []).forEach(function (x) { ((x.it.spec && x.it.spec.new) || []).forEach(function (f) { if (o.indexOf(f) < 0) o.push(f); }); }); return o; }
  function zipPkg(pk, F) {
    return Promise.all([loadZip(), wsData(pk.tool)]).then(function (r) {
      var Z = r[0], ws = r[1], z = new Z(), T = texts(pk), fps = {};
      pk.allowed.concat(pk.reference).forEach(function (f) { if (F.files[f]) fps[f] = F.files[f].blob; });
      var man = manifestOf(pk, fps);
      z.file('START.md', startMd(pk, T)); z.file('CONSTITUTION.md', constitution(pk, ws)); z.file('PLAN.md', planMd(pk)); z.file('REQUESTS.md', requestsMd(pk, ws)); z.file('CONTEXT.md', contextMd(pk, ws));
      z.file('PACKAGE.md', pk.itemObjs.map(function (x) { return H().pkgText(x.it, x.t); }).join('\n\n---\n\n')); z.file('PROGRESS.md', progressMd(pk)); z.file('WORKLOG.md', worklogMd(pk)); z.file('manifest.json', JSON.stringify(man, null, 2));
      pk.allowed.forEach(function (f) { if (F.files[f]) z.file('files/' + f, F.files[f].text); });
      pk.reference.forEach(function (f) { if (F.files[f]) z.file('reference/' + f, F.files[f].text); });
      if (F.missing.length) z.file('MISSING_FILES.md', 'ما قدرت نزّل: ' + F.missing.join(' · ') + '\nبالرابط: ' + RAW + pk.baseline + '/<اسم الملفّ>');
      return z.generateAsync({ type: 'blob' }).then(function (b) { return { blob: b, man: man }; });
    });
  }
  /* (seq B1689 «لما عم نزل الملف ما فيني ارجع انزله مره ثانيه … ممكن اضيع النسخه») نسخة من كلّ ZIP نزل بتنحفظ بالجهاز (IndexedDB)
     ⇐ «⬇️ نزّل نفس الملف مرّة تانية» بيرجّع نفس الملف بالضبط · وإذا ما في نسخة (نزل قبل هالتحديث) ⇐ بنفس الرقم والبنود */
  function zdb() {
    return new Promise(function (ok, no) {
      try { var r = indexedDB.open('gmt_cc_zips', 1); r.onupgradeneeded = function () { r.result.createObjectStore('z'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; } catch (e) { no(e); }
    });
  }
  function putZip(id, blob, name) {
    return zdb().then(function (db) { return new Promise(function (ok) { var t = db.transaction('z', 'readwrite'); t.objectStore('z').put({ blob: blob, name: name, at: new Date().toISOString() }, id); t.oncomplete = function () { ok(true); }; t.onerror = function () { ok(false); }; }); }).catch(function () { return false; });
  }
  function getZip(id) {
    return zdb().then(function (db) { return new Promise(function (ok) { var q = db.transaction('z').objectStore('z').get(id); q.onsuccess = function () { ok(q.result || null); }; q.onerror = function () { ok(null); }; }); }).catch(function () { return null; });
  }
  function redownload(p) {
    return getZip(p.id).then(function (hit) {
      if (hit && hit.blob) { download(hit.blob, hit.name || (p.id + '.zip')); upsert(p, {}, { ev: 'redownload', from: 'device', simple: 1 }); return 'same'; }
      var C = H(), t = C.D.tools.find(function (x) { return x.code === p.tool; }); if (!t) return Promise.reject(new Error('الخطّة ' + p.tool + ' مو موجودة'));
      var ids = (p.items || []).filter(function (i) { return C.IDX()[i]; }); if (!ids.length) return Promise.reject(new Error('بنود الحزمة مو موجودة بالخطّة هلّق'));
      var pk;
      return wsData(p.tool).catch(function () {}).then(function () {
        pk = buildPkg({ scope: p.scope || 'plan', key: p.key || ('P-' + p.tool), title: t.name, ids: ids, t: t, arm: p.arm || null });
        pk.id = p.id; pk.created = p.created || pk.created;   // نفس الرقم ⇐ التسليم بيرجع لنفس الحزمة
        return freshness(pk);
      }).then(function (F) { return zipPkg(pk, F); }).then(function (z) {
        var T = texts(pk);
        return loadZip().then(function (Z) { return Z.loadAsync(z.blob); }).then(function (zz) { zz.file('00_ابدأ_هون.md', startHere(pk, T)); return zz.generateAsync({ type: 'blob' }); }).then(function (blob) {
          var nm = 'GMT_' + p.tool + '_' + String(pk.created).slice(0, 10) + '_نسخة.zip';
          download(blob, nm); putZip(p.id, blob, nm); upsert(p, {}, { ev: 'redownload', from: 'rebuild', simple: 1 }); return 'rebuilt';
        });
      });
    });
  }
  function download(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 3000);
  }

  /* ───── الاستلام: مقارنة ثلاثية (الأساس · المُرجَع · الحالي) — لا استبدال ولا اعتماد تلقائي */
  function intake(list, expect, box) {
    box.innerHTML = '<div class="note">جارٍ الفحص…</div>';
    return readFiles(list).then(function (F) {
      var man; try { man = JSON.parse(F['manifest.json'] || 'null'); } catch (e) { man = null; }
      if (!man) { box.innerHTML = '<div class="card note">⚠️ ما في <code>manifest.json</code> صالح — بدونه ما منعرف الحزمة ولا الأساس. اطلب من Claude العادي يرجّع الـmanifest كما هو (رسالة التسليم).</div>'; return null; }
      if (!man.item && (man.items || []).length) man.item = man.items[0];
      var C = H(), D = C.D, idOk = !expect || (man.items || [man.item]).some(function (i) { return expect.items.indexOf(i) >= 0; });
      var allowed = man.allowed_files || [], rep = { docMiss: NEED_DOCS.filter(function (d) { return !F[d] || F[d].replace(/\s/g, '').length < 40; }), ok: [], out: [], forb: [], sql: [], missing: [], syntax: [], removed: [], moved: [], same: [], conflict: [], diffs: {}, baseSrc: {} };
      var files = Object.keys(F).filter(function (k) { return !SKIP.test(k); });
      allowed.forEach(function (a) { if (files.indexOf(a) < 0) rep.missing.push(a); });
      return Promise.all(files.map(function (k) {
        if (FORBID.test(k)) { rep.forb.push(k); return; }
        if (SQLF.test(k)) { rep.sql.push(k); return; }
        if (allowed.indexOf(k) < 0) { rep.out.push(k); return; }
        var se = syntaxErr(k, F[k]); if (se.length) rep.syntax.push([k, se]);
        /* (B1705) ملفّ جديد بالحزمة (بلا بصمة بالـmanifest) ⇐ ما منطلبه من الموقع — كان بيعطي 404 وبيطلع «خطأ حرج» */
        if (man.fingerprints && !man.fingerprints[k] && Object.keys(man.fingerprints).length) { rep.ok.push(k); rep.baseSrc[k] = '🆕 ملفّ جديد'; rep.added = (rep.added || []).concat(k); return; }
        return fetchText(encodeURI(k) + '?cc=' + Date.now()).then(function (cur) {
          var fp = (man.fingerprints || {})[k];
          return gitBlob(cur).then(function (h) {
            var curIsBase = fp && h.slice(0, fp.length) === fp;
            var baseP = curIsBase ? Promise.resolve(cur) : fetchText(RAW + man.baseline_commit + '/' + encodeURI(k)).catch(function () { return null; });
            return baseP.then(function (base) {
              rep.baseSrc[k] = curIsBase ? 'الحالي = الأساس (بصمة مطابقة)' : base != null ? 'من GitHub على ' + man.baseline_commit : 'ما قدرت اجيب الأساس';
              if (!curIsBase) rep.moved.push(k);
              var ref = base != null ? base : cur;
              if (F[k] === ref) { rep.same.push(k); return; }
              rep.diffs[k] = { agent: lineDiff(ref, F[k]), repo: base != null && !curIsBase ? lineDiff(base, cur) : null };
              var a = names(ref), b = names(F[k]);
              var gone = Object.keys(a.f).filter(function (z) { return !b.f[z]; }).map(function (z) { return z + '()'; }).concat(Object.keys(a.ids).filter(function (z) { return !b.ids[z]; }).map(function (z) { return '#' + z; }));
              if (gone.length) rep.removed.push([k, gone]);
              if (!curIsBase) rep.conflict.push(k);   // الملفّ تغيّر بالمشروع بعد الأساس + الذراع عدّله ⇐ دمج ثلاثي عند Claude Code (الأحدث محفوظ)
              rep.ok.push(k);
            });
          });
        }).catch(function () { rep.ok.push(k); rep.baseSrc[k] = 'ملفّ مو موجود حالياً'; });
      })).then(function () { return { man: man, rep: rep, F: F, idOk: idOk }; });
    });
  }
  function decide(r) {
    var rep = r.rep, man = r.man;
    if (!r.idOk) return ['rejected', 'Rejected', 'الحزمة مو لهالمكان — رفعتها بمساحة خطّة/بند تاني'];
    if (rep.forb.length) return ['rejected', 'Rejected', 'مرفوض — لمس ملفّات ممنوعة'];
    if (rep.syntax.length || rep.out.length) return ['correction', 'Needs correction', 'رجوع لـClaude العادي بتعليمات تصحيح'];
    if (rep.sql.length) return ['review', 'Requires architecture review', 'فيه SQL مقترح (' + rep.sql.length + ') — Claude Code بيقراه وبيطابقه مع القاعدة وبياخد موافقتك قبل أيّ تنفيذ'];
    if (rep.removed.length) return ['review', 'Requires architecture review', 'بدّه مراجعة Claude Code — انحذفت دوال/عناصر'];
    if (!rep.ok.length) return ['correction', 'Needs correction', 'ما في تعديل فعلي على الملفّات المسموحة'];
    if (rep.docMiss.length) return ['correction', 'Needs correction', 'ناقص ' + rep.docMiss.join(' · ') + ' — ابعتله «التسليم» ليكتب شو اشتغل وكيف والبرومبتات (B1608)'];
    if (rep.conflict.length) return ['conflict', 'Conflict — 3-way merge', 'في تعارض محتمل: الملفّ تغيّر بالمشروع بعد الأساس ⇐ دمج ثلاثي عند Claude Code (التحديثات الأحدث محفوظة، ما في استبدال)'];
    if (man.done === false) return ['waiting', 'Waiting for integration', 'Claude العادي قال ما خلّص — ابعتله «أكمل»'];
    return ['review', 'Accepted (initial)', 'قبول مبدئي ⇐ بانتظار مراجعة Claude Code والاختبارات (مو منجز لسّا)'];
  }
  function reportText(r, d) {
    var rep = r.rep, man = r.man;
    return ['# تقرير استلام أوّلي — ' + (man.package || '?'), '- الخطّة/البند: ' + (man.tool || '') + ' · ' + (man.items || [man.item]).join(' · ') + ' · رسائل المالك: ' + ((man.owner_messages || []).join(' · ') || '—'),
      '- الأساس: ' + man.baseline_commit + ' (' + (man.version || '?') + ') · الحالي: ' + H().D.meta.head + ' (' + H().D.meta.version + ')',
      '- القرار المبدئي: **' + d[1] + '** — ' + d[2], '- انعدّل: ' + (rep.ok.map(function (k) { var x = rep.diffs[k]; return k + (x ? ' (+' + x.agent.add + '/−' + x.agent.del + ')' : ''); }).join(' · ') || '—'),
      '- تعارض محتمل (تغيّر بالمشروع بعد الأساس): ' + (rep.conflict.join(' · ') || '—'), '- برّا المسموح: ' + (rep.out.join(' · ') || '—'), '- ممنوع: ' + (rep.forb.join(' · ') || '—'),
      '- أخطاء صياغة: ' + (rep.syntax.map(function (s) { return s[0] + ': ' + s[1].join('؛ '); }).join(' | ') || '—'), '- انحذف: ' + (rep.removed.map(function (s) { return s[0] + ': ' + s[1].join(' '); }).join(' | ') || '—'),
      '- ما انعدّل من المسموح: ' + (rep.missing.join(' · ') || '—'), '- ناقص من «شو اشتغل وكيف»: ' + (rep.docMiss.join(' · ') || '—'), '', '## WORKLOG (شو اشتغل وكيف — من الذراع)', (r.F['WORKLOG.md'] || '— ما في').slice(0, 6000), '',
      'لـClaude Code: `python3 tools/cc_review_delivery.py --zip ' + dlvName(man.package || '', 1) + '` ⇐ دمج ثلاثي + اختبارات ⇐ القرار النهائي ⇐ تعليم البند بالخطّة وسجلّ العمل.'].join('\n');
  }
  function drawIntake(box, r, onDone) {
    var d = decide(r), rep = r.rep, C = H(), esc = C.esc;
    var row = function (a, t, cls) { return a.length ? '<div class="li"><span class="chip ' + (cls || '') + '">' + t + ' (' + a.length + ')</span> ' + a.map(function (v) { return Array.isArray(v) ? '<code>' + esc(v[0]) + '</code>: ' + esc(v[1].slice(0, 12).join(' · ')) : '<code>' + esc(v) + '</code>' + (rep.diffs[v] ? ' <span class="note" dir="ltr">+' + rep.diffs[v].agent.add + '/−' + rep.diffs[v].agent.del + '</span>' : ''); }).join(' ') + '</div>' : ''; };
    var txt = reportText(r, d);
    box.innerHTML = '<div class="card"><h2>' + (d[0] === 'review' && /Accepted/.test(d[1]) ? '✅' : d[0] === 'rejected' ? '⛔' : '⚠️') + ' ' + esc(d[2]) + ' <span class="chip">' + esc(d[1]) + '</span></h2>' +
      '<div class="note">الحزمة <code>' + esc(r.man.package || '') + '</code> · ' + (r.man.items || [r.man.item]).map(C.idLink).join(' ') + ' · الأساس <code>' + esc(r.man.baseline_commit) + '</code> · المقارنة: ' + Object.keys(rep.baseSrc).map(function (k) { return esc(k) + ' ⇐ ' + esc(rep.baseSrc[k]); }).join(' · ') + '</div>' +
      row(rep.ok, 'انعدّل', 's-done') + row(rep.conflict, 'تعارض محتمل', 'sA') + row(rep.forb, 'ممنوع', 'sA') + row(rep.sql, 'SQL مقترح — ما بيتنفّذ بلا موافقتك', 's-partial') + row(rep.out, 'برّا المسموح', 'sA') + row(rep.syntax, 'خطأ صياغة', 'sA') + row(rep.removed, 'انحذف', 's-partial') + row(rep.missing, 'ما انعدّل', '') + row(rep.same, 'نفس الأصل', '') + row(rep.docMiss, 'ناقص (شو اشتغل وكيف)', 'sA') +
      ['WORKLOG.md', 'CHANGES.md', 'REPORT.md', 'PROGRESS.md'].map(function (f) { return r.F[f] ? '<details' + (f === 'WORKLOG.md' ? ' open' : '') + '><summary class="note">' + (f === 'WORKLOG.md' ? '📒 شو اشتغل وكيف (WORKLOG)' : f + ' من Claude العادي') + '</summary><div class="full">' + esc(r.F[f]) + '</div></details>' : ''; }).join('') +
      '<div class="note" style="margin-top:6px">⚠️ هاد فحص أوّلي بالمتصفّح. <b>ما في اعتماد ولا دمج ولا نشر تلقائي</b> — ابعت الـZIP نفسه لأيّ جلسة Claude Code (A/B/C) وهي بتعمل الدمج الثلاثي والاختبارات وبتعلّم البند.</div>' +
      '<div class="row" style="margin-top:8px"><button class="btn red" type="button" data-cprep>📋 انسخ التقرير للجلسة</button></div></div>';
    box.querySelector('[data-cprep]').onclick = function () { C.copy(txt, this); };
    if (onDone) onDone(d, txt);
    return d;
  }

  /* ───── واجهة: لوحة مساحة التفويض (بتنحطّ جوّا كلّ خطّة) */
  /* (B1607 «اجمع اكثر من مهمّة بنفس الخطه … انزلها كلها واشتغلها بره») — حزمة مختارة: أيّ بنود جاهزة من نفس الخطّة بحزمة وحدة */
  function customs() { try { return JSON.parse(localStorage.getItem('cc_custom_scopes') || '{}'); } catch (e) { return {}; } }
  function customScope(code, ids) {
    var t = H().D.tools.find(function (x) { return x.code === code; }), key = 'S-' + code + '-' + ids.slice().sort().join('_').replace(/[^\w-]/g, '').slice(0, 80);
    var c = customs(); c[key] = { code: code, ids: ids, at: new Date().toISOString() }; try { localStorage.setItem('cc_custom_scopes', JSON.stringify(c)); } catch (e) {}
    return { scope: 'bundle', key: key, title: 'حزمة مختارة: ' + ids.length + ' بنود من ' + t.name, ids: ids, t: t };
  }
  function rowHTML(s, mine) {
    var C = H(), esc = C.esc, last = mine.filter(function (p) { return p.key === s.key; })[0];
    var ic = { plan: '📦', arm: '🦾', bundle: '🧺', item: '🧩' }[s.scope];
    return '<div class="li ccx-row" data-key="' + esc(s.key) + '"><div class="h">' + ic + ' <b>' + esc(s.title) + '</b> ' +
      (s.scope !== 'item' ? s.ids.map(C.idLink).join(' ') : C.chip(C.IDX()[s.ids[0]].it.status)) + (last ? ' <span class="chip ' + (ST_CLS[last.state] || '') + '">' + esc(STATES[last.state] || last.state) + ' · ' + esc(C.ago(last.updated || last.created)) + '</span>' : '') + '</div>' +
      (s.scope === 'item' ? '<div class="t">' + esc(C.IDX()[s.ids[0]].it.title) + '</div><label class="note" style="cursor:pointer"><input type="checkbox" data-pick value="' + esc(s.ids[0]) + '"> ضمّه لحزمة مجمّعة</label>' : '') +
      '<div class="row" style="margin-top:6px;flex-wrap:wrap;gap:6px"><button class="btn red" type="button" data-prep>⬇️ جهّز الحزمة</button>' +
      '<label class="btn" style="cursor:pointer">📥 رجّع النتيجة<input type="file" data-up multiple accept=".zip,.html,.js,.json,.md,.sql" style="display:none"></label>' +
      (last ? '<button class="btn" type="button" data-hist>🗂️ السجلّ (' + (last.deliveries || []).length + ' تسليم)</button>' : '') + '</div><div class="ccx-box"></div></div>';
  }
  function panel(code) {
    var C = H(), S = scopes(code), P = load();
    if (!S.length) return '<div class="note">ما في بنود جاهزة لذراع خارجي بهالخطّة هلّق (يا خلصت، يا ناطرة بنود تانية، يا بتمسّ المال/القاعدة — هيك بتضلّ عند Claude Code).</div>';
    var mine = Object.keys(P).map(function (k) { return P[k]; }).filter(function (p) { return p.tool === code; }).sort(function (a, b) { return (b.created || '').localeCompare(a.created || ''); });
    var cs = customs(), saved = Object.keys(cs).filter(function (k) { return cs[k].code === code && mine.some(function (p) { return p.key === k; }); }).map(function (k) { return scopeByKey(k); }).filter(Boolean);
    var items = S.filter(function (s) { return s.scope === 'item'; }).length;
    return '<div class="ccx" data-ccx="' + C.esc(code) + '">' +
      '<div class="note">كلّ صفّ = مساحة مستقلّة: نزّل حزمتها ⇐ Claude العادي ⇐ رجّع النتيجة <b>بنفس الصفّ</b>. بدّك كذا شغلة سوا؟ «📦 كلّ الجاهز» فوق، أو علّم «ضمّه» على البنود اللي بدّك ياها و«🧺 اجمع المختار».</div>' +
      (items > 1 ? '<div class="row" style="margin:6px 0;gap:6px;flex-wrap:wrap"><button class="btn" type="button" data-bundle disabled>🧺 اجمع المختار (0) بحزمة وحدة</button><button class="btn" type="button" data-pickall>☑️ علّم الكلّ</button></div>' : '') +
      '<div class="ccx-custom">' + saved.map(function (s) { return rowHTML(s, mine); }).join('') + '</div>' +
      S.map(function (s) { return rowHTML(s, mine); }).join('') + '</div>';
  }
  function scopeByKey(key) {
    if (/^S-/.test(key)) { var c = customs()[key]; if (!c) return null; var t = H().D.tools.find(function (x) { return x.code === c.code; }), R = (H().D.readiness || {})[c.code] || { deleg: [] };
      var ids = c.ids.filter(function (i) { return R.deleg.indexOf(i) >= 0 || H().IDX()[i]; }); return { scope: 'bundle', key: key, title: 'حزمة مختارة: ' + ids.length + ' بنود من ' + t.name, ids: ids, t: t }; }
    var code = key.replace(/^[PA]-/, '').split('-')[0]; if (/^I-/.test(key)) code = H().IDX()[key.slice(2)].t.code; return scopes(code).find(function (s) { return s.key === key; });
  }
  function bind(root) {
    root.addEventListener('change', function (e) {
      var pk = e.target.closest('[data-pick]'); if (!pk) return;
      var cx = pk.closest('.ccx'), n = cx.querySelectorAll('[data-pick]:checked').length, b = cx.querySelector('[data-bundle]');
      if (b) { b.disabled = n < 2; b.textContent = '🧺 اجمع المختار (' + n + ') بحزمة وحدة'; }
    });
    root.addEventListener('click', function (e) {
      var pa = e.target.closest('[data-pickall]');
      if (pa) { var cx0 = pa.closest('.ccx'); cx0.querySelectorAll('[data-pick]').forEach(function (c) { c.checked = true; }); cx0.querySelector('[data-pick]').dispatchEvent(new Event('change', { bubbles: true })); return; }
      var bu = e.target.closest('[data-bundle]');
      if (bu) {
        var cx = bu.closest('.ccx'), ids = Array.prototype.map.call(cx.querySelectorAll('[data-pick]:checked'), function (c) { return c.value; });
        if (ids.length < 2) return;
        var sc = customScope(cx.dataset.ccx, ids), wrap = cx.querySelector('.ccx-custom'), ex = wrap.querySelector('[data-key="' + sc.key + '"]');
        if (!ex) { wrap.insertAdjacentHTML('afterbegin', rowHTML(sc, [])); ex = wrap.firstElementChild; }
        ex.scrollIntoView({ block: 'center' }); ex.querySelector('[data-prep]').click();
        return;
      }
      var row = e.target.closest('.ccx-row'); if (!row) return;
      var S = scopeByKey(row.dataset.key), box = row.querySelector('.ccx-box'), C = H(), esc = C.esc;
      if (e.target.closest('[data-prep]')) {
        var pk = buildPkg(S); box.innerHTML = '<div class="note">⏳ عم اتأكّد من حداثة الملفّات…</div>';
        freshness(pk).then(function (F) {
          var T = texts(pk);
          box.innerHTML = '<div class="card" style="margin-top:6px"><div class="h"><b>' + esc(pk.id) + '</b></div><div class="note">نسخة الحقيبة <b>' + pk.kit + '</b> · الأساس <code>' + esc(pk.baseline) + '</code> · <code>' + esc(pk.version) + '</code> · انعملت ' + esc(pk.created.replace('T', ' ').slice(0, 16)) + ' · الحجم ≈ ' + kb(F.total) +
            ' · الطريقة: <b>' + T.mode + '</b></div>' +
            '<div class="li">' + (F.ok ? '<span class="chip s-done">✔ صالحة: الملفّات المنشورة = نسخة الأساس</span>' : '<span class="chip sA">⚠️ ' + (F.swOk ? '' : 'المركز مبني على ' + esc(C.D.meta.version) + ' والمنشور ' + esc(F.liveVersion || '?') + ' · ') + (F.stale.length ? 'تغيّر بعد بناء المركز: ' + esc(F.stale.join(' · ')) + ' · ' : '') + (F.missing.length ? 'ما انقرا: ' + esc(F.missing.join(' · ')) : '') + ' ⇐ حدّث الصفحة أو استنّى النشر الجاي</span>') + '</div>' +
            '<div class="note">📦 المحتوى: START · CONSTITUTION · PLAN · REQUESTS (طلباتك حرفياً) · CONTEXT · PACKAGE · PROGRESS · manifest<br>✏️ مسموح تعديله: ' + pk.allowed.map(function (f) { return '<code>' + esc(f) + '</code> ' + (F.files[f] ? kb(F.files[f].size) : newFiles(pk).indexOf(f) >= 0 ? '🆕' : '❌'); }).join(' · ') +
            '<br>👁️ للقراءة: ' + (pk.reference.map(function (f) { return '<code>' + esc(f) + '</code> ' + (F.files[f] ? kb(F.files[f].size) : '❌'); }).join(' · ') || '—') + '</div>' +
            '<div class="row" style="margin-top:6px;flex-wrap:wrap;gap:6px"><button class="btn red" type="button" data-dl' + (F.ok ? '' : ' data-force') + '>' + (F.ok ? '⬇️ نزّل ZIP' : '⬇️ نزّل على كلّ حال (مو مستحسن)') + '</button>' +
            ['initial|رسالة البداية', 'resume|أكمل', 'inspect|الفحص النهائي', 'deliver|التسليم'].map(function (x) { x = x.split('|'); return '<button class="btn" type="button" data-tx="' + x[0] + '">📋 ' + x[1] + '</button>'; }).join('') + '</div></div>';
          box._pk = pk; box._F = F; box._T = T;
        });
        return;
      }
      var b = e.target.closest('[data-dl]');
      if (b) {
        var pk2 = box._pk, F2 = box._F; b.disabled = true; b.textContent = '⏳ عم جهّز…';
        zipPkg(pk2, F2).then(function (z) {
          download(z.blob, pk2.id + '.zip'); putZip(pk2.id, z.blob, pk2.id + '.zip');
          upsert(pk2, { state: 'external', updated: new Date().toISOString(), downloaded: new Date().toISOString(), size: z.blob.size, files: pk2.allowed, fresh: F2.ok, manifest: z.man }, { ev: 'download', fresh: F2.ok });
          global.__ccLastKit = { id: pk2.id, size: z.blob.size, man: z.man };
          b.textContent = '✔ نزلت — ارفعها بمحادثة جديدة'; b.disabled = false;
        }).catch(function (er) { b.disabled = false; b.textContent = '⬇️ نزّل ZIP'; alert('ما قدرت جهّز الـZIP: ' + (er && er.message || er)); });
        return;
      }
      var tx = e.target.closest('[data-tx]'); if (tx && box._T) { C.copy(box._T[tx.dataset.tx], tx); return; }
      if (e.target.closest('[data-hist]')) {
        var P = load(), mine = Object.keys(P).map(function (k) { return P[k]; }).filter(function (p) { return p.key === S.key; });
        box.innerHTML = box.innerHTML && box._hist ? '' : mine.map(function (p) {
          return '<div class="li"><div class="h"><code>' + esc(p.id) + '</code> <span class="chip ' + (ST_CLS[p.state] || '') + '">' + esc(STATES[p.state] || p.state) + '</span></div><div class="note">' +
            (p.history || []).map(function (h) { return esc(h.at.replace('T', ' ').slice(0, 16)) + ' ' + esc(h.ev) + (h.decision ? ' ⇐ ' + esc(h.decision) : ''); }).join('<br>') + '</div>' +
            (p.deliveries || []).map(function (d, i) { return '<details><summary class="note">تسليم ' + (i + 1) + ' · ' + esc(d.at.slice(0, 16).replace('T', ' ')) + ' · ' + esc(d.decision) + '</summary><div class="full">' + esc(d.report) + '</div></details>'; }).join('') + '</div>';
        }).join('');
        box._hist = !box._hist;
      }
    });
    root.addEventListener('change', function (e) {
      var inp = e.target.closest('[data-up]'); if (!inp) return;
      var row = inp.closest('.ccx-row'), S = scopeByKey(row.dataset.key), box = row.querySelector('.ccx-box');
      var fl1 = Array.prototype.slice.call(inp.files);
      intake(fl1, { items: S.ids }, box).then(function (r) {
        if (!r) return;
        shipDelivery(fl1, r.man, S.t.code, box);
        drawIntake(box, r, function (d, txt) {
          var P = load(), id = r.man.package, prev = P[id] || { id: id, scope: S.scope, key: S.key, tool: S.t.code, arm: S.arm, items: r.man.items || S.ids, created: r.man.created };
          upsert(prev, { state: d[0], updated: new Date().toISOString(), deliveries: (prev.deliveries || []).concat([{ at: new Date().toISOString(), decision: d[1], files: r.rep.ok, report: txt }]) }, { ev: 'upload', decision: d[1] });
        });
        inp.value = '';
      });
    });
  }

  /* ───── اللوحة المركزية: كلّ الحزم بحالاتها + فلترة (خطّة · ذراع · حالة · تاريخ) */
  function board(el) {
    var C = H(), esc = C.esc, D = C.D, P = load(), L = Object.keys(P).map(function (k) { return P[k]; });
    // حزمة نزلت وبصمة ملفّاتها تغيّرت بالمشروع ⇐ «بدها تحديث»
    L.forEach(function (p) { if (p.manifest && p.state === 'external') Object.keys(p.manifest.fingerprints || {}).forEach(function (f) { var fp = (D.fingerprints || {})[f]; if (fp && fp !== p.manifest.fingerprints[f]) p.state = 'stale'; }); });
    var cnt = {}; L.forEach(function (p) { cnt[p.state] = (cnt[p.state] || 0) + 1; });
    var readyN = D.kpi.delegable;
    var tools = D.tools.filter(function (t) { return ((D.readiness || {})[t.code] || { deleg: [] }).deleg.length; });
    el.innerHTML = '<div class="grid">' + C.kpi(readyN, 'بند جاهز لذراع خارجي', 'بكلّ الخطط') + Object.keys(STATES).filter(function (k) { return k !== 'ready'; }).map(function (k) { return C.kpi(cnt[k] || 0, STATES[k], ''); }).join('') + '</div>' +
      '<div class="flt" style="margin-top:8px"><select id="bf-t"><option value="">كلّ الخطط</option>' + tools.map(function (t) { return '<option value="' + esc(t.code) + '">' + esc(t.name) + '</option>'; }).join('') + '</select>' +
      '<select id="bf-s"><option value="">كلّ الحالات</option>' + Object.keys(STATES).map(function (k) { return '<option value="' + k + '">' + STATES[k] + '</option>'; }).join('') + '</select><input id="bf-d" type="date" title="من تاريخ"></div><div id="bf-l"></div>';
    function draw() {
      var ft = el.querySelector('#bf-t').value, fs = el.querySelector('#bf-s').value, fd = el.querySelector('#bf-d').value;
      var rows = L.filter(function (p) { return (!ft || p.tool === ft) && (!fs || p.state === fs) && (!fd || (p.updated || p.created || '') >= fd); }).sort(function (a, b) { return (b.updated || b.created || '').localeCompare(a.updated || a.created || ''); });
      var readyRows = fs === 'ready' || !fs ? tools.filter(function (t) { return !ft || t.code === ft; }).map(function (t) { return '<div class="li"><div class="h"><b>' + esc(t.name) + '</b> ' + C.sc(t.session) + ' · ' + D.readiness[t.code].deleg.length + ' جاهزة <a href="#plans/' + esc(t.code) + '" data-ccws="' + esc(t.code) + '">⬅️ افتح مساحتها</a></div></div>'; }).join('') : '';
      el.querySelector('#bf-l').innerHTML = (rows.length ? '<h3>الحزم (' + rows.length + ')</h3>' + rows.map(function (p) {
        return '<div class="li"><div class="h"><code>' + esc(p.id) + '</code> <span class="chip ' + (ST_CLS[p.state] || '') + '">' + esc(STATES[p.state] || p.state) + '</span> · ' + esc(C.ago(p.updated || p.created)) + '</div><div class="note">' + esc(p.tool) + (p.arm ? ' · ذراع ' + esc(p.arm) : '') + ' · ' + (p.items || []).map(C.idLink).join(' ') + ' · ' + (p.deliveries || []).length + ' تسليم <a href="#plans/' + esc(p.tool) + '" data-ccws="' + esc(p.tool) + '">⬅️ مساحتها</a></div></div>';
      }).join('') : '') + (readyRows ? '<h3>جاهزة للتنزيل حسب الخطّة</h3>' + readyRows : '') || '<div class="note">ما في شي بهالفلتر.</div>';
    }
    ['#bf-t', '#bf-s', '#bf-d'].forEach(function (s) { el.querySelector(s).onchange = draw; });
    draw();
  }


  /* ───── (seq B1647) «لكلّ خطّة ملف واحد … أنا فقط بنزلها … وإذا انضاف طلبات جديدة بتحطها بانتظار التنزيل»
     صفّ واحد لكلّ خطّة: ⬇️ نزّل (كلّ الجاهز بالخطّة بـZIP وحدة) ⇐ «⬆️ بانتظار رفع النتيجة» ⇐ بنود انضافت بعد التنزيل ⇐ «🆕 بانتظار التنزيل» (حزمة تكميليّة بالجديد بس).
     جوّا الـZIP: 00_ابدأ_هون.md فيه كلّ التعليمات ⇐ المالك بيرفع وبيكتب «ابدأ» وبس. */
  var GO_WORD = 'ابدأ';
  /* (seq B1674 «انت لحالك بتقرا من هنيك وبتاخذ وبتدمج» · REQ-D05) ملف التسليم بينبعت كمان لصندوق التسليمات بالقاعدة (إدخال فقط)
     ⇐ الجلسة بتسحبه لحالها أوّل كلّ دور. إذا الصندوق مو جاهز ⇐ بيقلّك ترفعه بمحادثة Claude Code. */
  function shipDelivery(files, man, code, box) {
    var zips = (files || []).filter(function (f) { return /\.zip$/i.test(f.name); });
    if (!zips.length || !man || !/^GMT-PKG-/.test(man.package || '')) return Promise.resolve(null);
    var M = global.GMT_DB && global.GMT_DB.MAIN; if (!M || !M.url) M = global.SB && global.KEY ? { url: global.SB, key: global.KEY } : null;
    var say = function (ok, txt) { if (!box) return; var d = document.createElement('div'); d.className = 'note'; d.setAttribute('data-ship', ok ? 'ok' : 'no'); d.textContent = txt; box.appendChild(d); };
    if (!M) { say(false, '⚠️ ما قدرت ابعت التسليم للجلسة (إعدادات القاعدة مو محمّلة) — ارفعه بمحادثة Claude Code'); return Promise.resolve(false); }
    return Promise.all(zips.map(function (f) {
      return f.arrayBuffer().then(function (buf) {
        return (global.crypto && crypto.subtle ? crypto.subtle.digest('SHA-256', buf) : Promise.resolve(null)).then(function (h) {
          var u8 = new Uint8Array(buf), bin = '', CH = 0x8000;
          for (var i = 0; i < u8.length; i += CH) bin += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
          var body = { package: String(man.package).replace(/[^A-Za-z0-9._-]/g, '').slice(0, 128), file_name: f.name.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 160), size: f.size,
            sha256: h ? Array.prototype.map.call(new Uint8Array(h), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('') : null, tool: /^[A-Z]{2,6}$/.test(code || '') ? code : null, data_b64: btoa(bin) };
          if (!/\.zip$/i.test(body.file_name)) body.file_name += '.zip';
          return fetch(M.url + '/rest/v1/gmt_cc_deliveries', { method: 'POST', headers: { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(body) })
            .then(function (r) { return r.ok; }, function () { return false; });
        });
      });
    })).then(function (rs) {
      var ok = rs.every(Boolean);
      say(ok, ok ? '📨 انبعت للجلسة — Claude Code بيسحبه لحاله وبيدمجه (ما في داعي تعطيه شي)' : '⚠️ صندوق التسليمات بالقاعدة مو جاهز لسّا — هالمرّة ارفع الملف بمحادثة Claude Code');
      return ok;
    }, function () { say(false, '⚠️ ما انبعت للجلسة — ارفعه بمحادثة Claude Code'); return false; });
  }
  function planState(code) {
    var R = (H().D.readiness || {})[code] || { deleg: [] }, P = load(), sent = {}, open = [], last = null;
    Object.keys(P).forEach(function (k) {
      var p = P[k]; if (p.tool !== code || p.state === 'rejected' || p.state === 'superseded') return;
      if (p.state !== 'ready') (p.items || []).forEach(function (i) { sent[i] = 1; });
      if (p.state === 'external' || p.state === 'stale' || p.state === 'delivered' || p.state === 'review' || p.state === 'correction' || p.state === 'conflict') open.push(p);
      if (!last || (p.updated || p.created || '') > (last.updated || last.created || '')) last = p;
    });
    var fresh = R.deleg.filter(function (i) { return !sent[i]; }), IDX = H().IDX(), changed = [], legacy = [];
    /* (B1673) بند تغيّر وصفه بالخطّة بعد التنزيل · أو حزمة قديمة بلا بصمات بنود ونسختها أقدم من المركز */
    open.forEach(function (p) {
      var m = p.manifest || {};
      if (m.item_fp) (p.items || []).forEach(function (i) { var x = IDX[i]; if (x && m.item_fp[i] && m.item_fp[i] !== itemFp(x.it) && changed.indexOf(i) < 0) changed.push(i); });
      else if (m.baseline_commit && m.baseline_commit !== H().D.meta.head) legacy.push(p);
    });
    return { all: R.deleg, fresh: fresh, open: open, last: last, changed: changed, legacy: legacy };
  }
  /* (seq B1659 «إذا في إضافات على خطّة عم اشتغلها برّا … انسخ هالتعليمات وارجع حطّها هناك … أبداً انزل حزمة جديدة إلّا إذا اضطرّ الأمر»)
     البنود الجديدة لخطّة عندها حزمة مفتوحة: إذا ملفّاتها جوّا ملفّات الحزمة ⇐ نصّ للنسخ بنفس المحادثة · وإلّا (ملفّ جديد) ⇐ حزمة */
  function deltaFit(code) {
    var st = planState(code), C = H(); if (!st.open.length || !st.fresh.length) return null;
    var p = st.open[st.open.length - 1], have = p.files || p.allowed || [], need = [];
    st.fresh.forEach(function (i) { var x = C.IDX()[i]; if (!x) return; C.pkgFiles(x.it, x.t).forEach(function (f) { if (have.indexOf(f) < 0 && need.indexOf(f) < 0) need.push(f); }); });
    return { pkg: p, ids: st.fresh, extraFiles: need };
  }
  function deltaPrompt(df, upd) {
    var C = H(), ws = WS_CACHE[(C.IDX()[df.ids[0]] || {}).t ? C.IDX()[df.ids[0]].t.code : ''] || {};
    return (upd ? ['🔄 تحديث على نفس الحزمة ' + df.pkg.id + ' (من Claude Code — المالك لصقه هون): **الخطّة اتغيّرت بعد ما نزّلتها.**', 'الوصف تحت هو **الأحدث** لهالبنود وبيلغي وصفها القديم بـPLAN.md. إذا كنت خلّصت بند منهن ⇐ راجعه على الوصف الجديد وعدّل اللي لازم. **كمّل فوراً بلا ما تسأل**، بنفس القواعد والملفّات اللي معك.', 'سجّل بـPROGRESS.md وWORKLOG.md: «تحديث الخطّة — شو تغيّر وشو عدّلت».', '']
      : ['➕ إضافة على نفس الحزمة ' + df.pkg.id + ' (من Claude Code — المالك لصقها هون).', 'كمّل بنفس المحادثة وبنفس القواعد (CONSTITUTION.md · reference/docs/دليل_المنفّذ_الخارجي.md) وبنفس الملفّات اللي معك. **ابدأ فوراً بلا ما تسأل.**', 'نفّذ بعد ما تخلص اللي بإيدك هلّق (أو فوراً إذا خلصت)، وضمّها لنفس ZIP التسليم: زيدها بـmanifest.json (items) وبـPROGRESS.md وWORKLOG.md وREPORT.md.', ''])
      .concat(df.ids.map(function (i, k) { var x = C.IDX()[i], sp = x && x.it.spec;
        if (!x) return '';
        return '## ' + (k + 1) + ') ' + i + ' — ' + ((sp && sp.title) || x.it.title) + '\n' +
          (sp ? '- الملفّات: ' + sp.files.join(' · ') + '\n- الخطوات:\n' + sp.steps.map(function (a, j) { return '  ' + (j + 1) + '. ' + a; }).join('\n') + '\n- القبول:\n' + sp.accept.map(function (a) { return '  - [ ] ' + a; }).join('\n') + (sp.traps.length ? '\n- ⚠️ مزالق:\n' + sp.traps.map(function (a) { return '  - ' + a; }).join('\n') : '')
              : '- المطلوب: ' + x.it.title + ((ws.details || {})[i] ? '\n- الخلفية:\n' + ws.details[i] : ''));
      })).join('\n\n');
  }
  function simpleRow(t) {
    var C = H(), esc = C.esc, st = planState(t.code), out = [];
    var badge = st.fresh.length ? (st.open.length ? '<span class="chip s-partial">🆕 ' + st.fresh.length + ' بند جديد ⇐ بانتظار التنزيل</span>' : '<span class="chip s-done">🟢 جاهزة للتنزيل · ' + st.fresh.length + ' بند</span>') : '';
    /* (B1694 «كلاود العادي … شغلته ينفذ فقط» · «الاشياء يلي بدها دراسه … راح نشتغل على دراستها كاولويه») الخارجي بينفّذ المدروس بس */
    var nQ = t.items.filter(function (it) { return it.study_queue; }).length;
    badge += ' <span class="chip" data-ccs-kinds>💻 ' + st.all.length + ' جاهز للتنفيذ' + (nQ ? ' · 📝 ' + nQ + ' ناطر دراسة بالجلسات' : '') + '</span>';
    var wait = st.open.map(function (p) { return '<span class="chip ' + (p.state === 'external' ? 's-studied' : (ST_CLS[p.state] || '')) + '">' + (p.state === 'external' ? '⬆️ بانتظار رفع النتيجة' : esc(STATES[p.state] || p.state)) + ' · ' + (p.items || []).length + ' بند · ' + esc(C.ago(p.downloaded || p.updated || p.created)) + '</span>'; }).join(' ');
    if (st.changed.length) wait += ' <span class="chip sA" data-ccs-changed>🔄 الخطّة اتغيّرت بعد ما نزّلتها · ' + st.changed.length + ' بند</span>';
    else if (st.legacy.length) wait += ' <span class="chip s-partial" data-ccs-legacy>🔄 نزلت على نسخة أقدم من المركز — إذا بدّك الأحدث نزّل نسخة جديدة</span>';
    if (!badge && !wait) badge = '<span class="chip">✔ ما في شي ناطر</span>';
    /* (B1706 «افصل التنزيل عن بطاقات الخطط · اسم الخطة صغير · كومة كلام») بطاقة = رأس كبير + شريط تنزيل منفصل */
    out.push('<div class="li ccs-row" data-code="' + esc(t.code) + '" style="border:2px solid var(--line,#cbd5e1);border-radius:14px;padding:0;margin:16px 0;overflow:hidden">' +
      '<div class="ccs-head" style="padding:12px 14px"><div style="font-size:22px;font-weight:800;line-height:1.3">' + esc(t.icon || '') + ' ' + esc(t.name) + '</div>' +
      '<div class="note" style="margin-top:4px">' + C.sc(t.session) + ' · إنجاز ' + t.progress + '%</div>' +
      '<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">' + badge + ' ' + wait + '</div></div>');
    out.push('<div class="ccs-dl" style="background:rgba(220,38,38,.07);border-top:2px dashed #dc2626;padding:12px 14px"><div style="font-weight:700;margin-bottom:6px">⬇️ التنزيل والرفع</div><div class="row" style="gap:8px;flex-wrap:wrap">');
    var df = deltaFit(t.code);
    if (df && !df.extraFiles.length) out.push('<button class="btn red" type="button" data-sdp>📋 انسخ الإضافة (' + st.fresh.length + ') والصقها بنفس المحادثة</button><span class="note">ما في داعي لملف جديد — نفس الملفّات اللي معه</span>');
    else if (st.fresh.length) out.push('<button class="btn red" type="button" data-sdl>' + (st.open.length ? '⬇️ نزّل الجديد (' + st.fresh.length + ')' : '⬇️ نزّل الخطّة (' + st.fresh.length + ')') + '</button>' + (df && df.extraFiles.length ? '<span class="note">لازم ملف لأنّ فيه ملفّات مو معه: ' + df.extraFiles.map(esc).join(' · ') + '</span>' : ''));
    if (st.changed.length) out.push('<button class="btn red" type="button" data-supd>📋 برومبت التحديث فوق الملف القديم (' + st.changed.length + ')</button>');
    /* (B1682 «كمل خطه جديده وبنزلها وبرجع ببدا من البدايه») — أيّ خطّة عندها حزمة مفتوحة ⇐ فيك تبلّش من جديد بنسخة كاملة */
    if (st.open.length && st.all.length) out.push('<button class="btn" type="button" data-snew>⬇️ نزّل نسخة جديدة كاملة (ابدأ من الأوّل)</button>');
    /* (B1690 «يكتب لي تنزيل مره اخرى لحتى اعرف انه انا هذا منزله من قبل») */
    st.open.forEach(function (p) {
      var n = 1 + (p.history || []).filter(function (h) { return h.ev === 'redownload'; }).length;
      out.push('<span class="chip s-studied" data-sredl-was>📥 نزّلتها قبل · ' + esc(C.ago(p.downloaded || p.created)) + (n > 1 ? ' · ' + n + ' مرّات' : '') + '</span>' +
        '<button class="btn" type="button" data-sredl="' + esc(p.id) + '" title="' + esc(p.id) + '">⬇️ تنزيل مرّة أخرى' + (st.open.length > 1 ? ' (' + (p.items || []).length + ' بند)' : '') + '</button>');
    });
    if (st.open.length) out.push('<label class="btn" style="cursor:pointer">⬆️ ارفع النتيجة<input type="file" data-sup multiple accept=".zip,.html,.js,.json,.md,.css" hidden></label>');
    out.push('</div></div><div class="ccs-box" style="padding:0 14px 10px"></div></div>');
    return out.join('');
  }
  /* (seq B1641 «إعادة ترتيب الخطط حسب نسبة الإنجاز الفعلية … الأقرب للإغلاق أوّلاً») */
  function simpleTools() { var D = H().D; return D.tools.filter(function (t) { var st = planState(t.code); return st.all.length || st.open.length; }).sort(function (a, b) { return (b.progress || 0) - (a.progress || 0); }); }
  function startHere(pk, T) {
    return ['# 00 — ابدأ هون (' + pk.id + ')', '', AUTO_GO, '', '> المالك بيرفع هالـZIP (وأحياناً بيكتب «' + GO_WORD + '» وأحياناً ولا شي). **كلّ تعليماتك هون** — ما تستنّى منه شرح.', '',
      '## ابدأ هلّق — بهالترتيب (B1655: «مفصّل له كلّ شي وهو فوراً يشتغل»)',
      '1. بأوّل ردّ: ٥ أسطر شو فهمت وشو رح تعدّل ⇐ **وبنفس الردّ بلّش التنفيذ بـ' + pk.items[0] + '** — بلا ما تستنّى موافقة وبلا «بدّك ابدأ؟».',
      '2. اقرا **`reference/docs/دليل_المنفّذ_الخارجي.md`** (اللي الجلسة بتعرفه وإنت لأ — كلّ بند فيه انكسر قبل) و**`reference/docs/معايير_Claude_العادي.md`** (معيار التصليح/التعديل/البناء/الفحص/المواصفة + تعريف «خلص») ثمّ PLAN.md (الخطوات والقبول والمزالق لكلّ بند) ثمّ REQUESTS.md (كلام المالك حرفياً).',
      '3. نفّذ البنود وحدة وحدة — **شغلتك التنفيذ بس** (الدراسة والتخطيط عملتهن الجلسة · B1694). إذا لقيت البند بدّه تصميم أو قرار مو مكتوب ⇐ وقّف عنده واكتب بـREPORT.md:'].concat(pk.itemObjs.map(function (x, i) { var fs = (H().pkgFiles(x.it, x.t) || []).filter(function (f) { return pk.allowed.indexOf(f) >= 0; });
        return '   ' + (i + 1) + ') **' + x.it.id + '** — ' + String((x.it.spec && x.it.spec.title) || x.it.title || '').slice(0, 220) + (fs.length ? ' ⇐ عدّل: ' + fs.map(function (f) { return '`files/' + f + '`'; }).join(' · ') : ''); }),
      ['4. بعد كلّ بند: حدّث PROGRESS.md وWORKLOG.md (شو عدّلت · ليش · شو فحصت).', '5. لمّا تخلص كلّها: سلّم ZIP التسليم (الطريقة تحت) — المالك بيرفعه بمركز القيادة.', '',
      '## شو المطلوب منك', T.initial, '']).concat([ '## كلّ ما يقلّك «أكمل»', T.resume, '', '## لمّا تخلص كلّ البنود', T.inspect, '', T.deliver, '',
      '## قواعد ما بتنكسر', '- المال والقاعدة (SQL) والأسرار: ما بتلمسهن — أيّ SQL = اقتراح بملفّ بس.', '- بتعدّل بس الملفّات اللي بـ`files/` (المسموح بـmanifest.json).', '- `reference/` فيه كلّ شي بيخصّ الخطّة للقراءة: باقي ملفّات الأداة + `gmt-core.js` المشترك + اختباراتها (`tests/harness/…`) — اقراها قبل التعديل وحافظ على اللي بتفحصه.',
      '- بتحدّث PROGRESS.md وWORKLOG.md بعد كلّ خطوة — إذا انقطعت المحادثة، اللي بعدك بيكمّل منهن.', '- البنود بالترتيب: ' + pk.items.join(' ⇐ ')]).join('\n');
  }
  function simple(el) {
    var tools = simpleTools(), C = H();
    var fresh = tools.filter(function (t) { return planState(t.code).fresh.length; }), opened = tools.reduce(function (a, t) { return a + planState(t.code).open.length; }, 0);
    el.innerHTML = '<div class="note">كلّ خطّة = <b>ملف واحد</b> فيه كلّ بنودها وأذرعها وتعليماتها. <b>نزّل ⇐ claude.ai محادثة جديدة ⇐ ارفع الملف واكتب «' + GO_WORD + '» بس</b>. لمّا يعطيك النتيجة ⇐ «⬆️ ارفع النتيجة» بنفس الصفّ. وإذا انضافت بنود جديدة بعد ما نزّلت ⇐ بتطلع «🆕 بانتظار التنزيل» بحزمة تكميليّة بالجديد بس.</div>' +
      '<div class="row" style="gap:6px;margin:6px 0;flex-wrap:wrap">' + (fresh.length > 1 ? '<button class="btn red" type="button" data-sall>⬇️ نزّل كلّ الجاهز (' + fresh.length + ' ملف)</button>' : '') + '<span class="note">جاهز للتنزيل: <b>' + fresh.length + '</b> خطّة · بانتظار الرفع: <b>' + opened + '</b></span></div>' +
      (tools.length ? tools.map(simpleRow).join('') : '<div class="note">ما في خطّة فيها بنود لـClaude العادي هلّق.</div>');
    function dl(code, btn, full) {
      var t = C.D.tools.find(function (x) { return x.code === code; }), st = planState(code);
      /* (B1673) «نزّل نسخة جديدة» ⇐ كلّ بنود الخطّة الجاهزة (القديم + الجديد) بملف واحد، والحزم المفتوحة القديمة بتصير «استُبدلت» */
      var ids = full ? st.all.filter(function (i, k, a) { return a.indexOf(i) === k; }) : st.fresh;
      if (!ids.length) return Promise.reject(new Error('ما في بنود جاهزة بهالخطّة هلّق'));
      var S = { scope: full || !st.open.length ? 'plan' : 'delta', key: (full || !st.open.length ? 'P-' : 'D-') + code, title: t.name, ids: ids, t: t };
      if (btn) { btn.disabled = true; btn.textContent = '⏳ عم جهّز…'; }
      var pk;
      return wsData(code).catch(function () {}).then(function () { pk = buildPkg(S); return freshness(pk); }).then(function (F) {
        return zipPkg(pk, F).then(function (z) {
          var T = texts(pk);
          return loadZip().then(function (Z) { return Z.loadAsync(z.blob); }).then(function (zz) { zz.file('00_ابدأ_هون.md', startHere(pk, T)); return zz.generateAsync({ type: 'blob' }); }).then(function (blob) {
            var nm = 'GMT_' + code + '_' + pk.created.slice(0, 10) + (S.scope === 'delta' ? '_جديد' : '') + '.zip';
            download(blob, nm); putZip(pk.id, blob, nm);
            if (full) st.open.forEach(function (o) { upsert(o, { state: 'superseded', updated: new Date().toISOString(), superseded_by: pk.id }, { ev: 'superseded', by: pk.id, simple: 1 }); });
            upsert(pk, { state: 'external', updated: new Date().toISOString(), downloaded: new Date().toISOString(), size: blob.size, files: pk.allowed, fresh: F.ok, manifest: z.man }, { ev: 'download', fresh: F.ok, simple: 1 });
          });
        });
      });
    }
    el.onclick = function (e) {
      var a = e.target.closest('[data-sall]');
      if (a) { a.disabled = true; var codes = fresh.map(function (t) { return t.code; }), i = 0;
        (function next() { if (i >= codes.length) { simple(el); return; } a.textContent = '⏳ ' + (i + 1) + ' من ' + codes.length; dl(codes[i++]).then(function () { setTimeout(next, 700); }, function () { setTimeout(next, 700); }); })(); return; }
      var cp = e.target.closest('[data-sdp]');
      if (cp) { var code = cp.closest('.ccs-row').dataset.code; wsData(code).catch(function () {}).then(function () {
          var df = deltaFit(code); if (!df) return; var txt = deltaPrompt(df);
          var done = function () { upsert(df.pkg, { items: (df.pkg.items || []).concat(df.ids), updated: new Date().toISOString() }, { ev: 'delta_prompt', ids: df.ids, simple: 1 }); cp.textContent = '✅ انتسخت — الصقها بمحادثة ' + df.pkg.id.slice(0, 24) + '…'; setTimeout(function () { simple(el); }, 2500); };
          try { (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(txt) : Promise.reject()).then(done, function () { if (global.GMTAsk) GMTAsk.prompt('انسخ هالنصّ والصقه بنفس المحادثة:', { value: txt }).then(done); }); } catch (_) {}
        }); return; }
      var up = e.target.closest('[data-supd]');
      if (up) { var code2 = up.closest('.ccs-row').dataset.code; wsData(code2).catch(function () {}).then(function () {
          var st2 = planState(code2), p2 = st2.open.filter(function (o) { return (o.items || []).some(function (i) { return st2.changed.indexOf(i) >= 0; }); }).pop(); if (!p2) return;
          var txt2 = deltaPrompt({ pkg: p2, ids: st2.changed }, true);
          var done2 = function () { var fp = Object.assign({}, (p2.manifest || {}).item_fp); st2.changed.forEach(function (i) { var x = C.IDX()[i]; if (x) fp[i] = itemFp(x.it); });
            upsert(p2, { manifest: Object.assign({}, p2.manifest, { item_fp: fp }), updated: new Date().toISOString() }, { ev: 'update_prompt', ids: st2.changed, simple: 1 }); up.textContent = '✅ انتسخ — الصقه بنفس المحادثة القديمة'; setTimeout(function () { simple(el); }, 2500); };
          try { (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(txt2) : Promise.reject()).then(done2, function () { if (global.GMTAsk) GMTAsk.prompt('انسخ هالنصّ والصقه بنفس المحادثة:', { value: txt2 }).then(done2); }); } catch (_) {}
        }); return; }
      var rd = e.target.closest('[data-sredl]');
      if (rd) { var pid = rd.getAttribute('data-sredl'), po = load()[pid]; if (!po) return; rd.disabled = true; rd.textContent = '⏳ عم جهّز…';
        redownload(po).then(function (how) { rd.disabled = false; rd.textContent = how === 'same' ? '✅ نزل نفس الملف مرّة أخرى' : '✅ نزل مرّة أخرى بنفس الرقم والبنود'; setTimeout(function () { simple(el); }, 2000); },
          function (er) { rd.disabled = false; rd.textContent = '⬇️ تنزيل مرّة أخرى'; if (global.GMTAsk) GMTAsk.alert('ما قدرت نزّله: ' + (er && er.message || er)); }); return; }
      var nw = e.target.closest('[data-snew]');
      if (nw) { dl(nw.closest('.ccs-row').dataset.code, nw, true).then(function () { simple(el); }, function (er) { nw.disabled = false; nw.textContent = '⬇️ نزّل نسخة جديدة كاملة (ابدأ من الأوّل)'; if (global.GMTAsk) GMTAsk.alert('ما قدرت جهّز الملف: ' + (er && er.message || er)); }); return; }
      var b = e.target.closest('[data-sdl]');
      if (b) { var row = b.closest('.ccs-row'); dl(row.dataset.code, b).then(function () { simple(el); }, function (er) { b.disabled = false; b.textContent = '⬇️ نزّل'; var m = 'ما قدرت جهّز الملف: ' + (er && er.message || er); if (global.GMTAsk) GMTAsk.alert(m); }); }
    };
    el.onchange = function (e) {
      var inp = e.target.closest('[data-sup]'); if (!inp) return;
      var row = inp.closest('.ccs-row'), code = row.dataset.code, box = row.querySelector('.ccs-box'), st = planState(code);
      var fl2 = Array.prototype.slice.call(inp.files);
      intake(fl2, { items: [].concat.apply([], st.open.map(function (p) { return p.items || []; })) }, box).then(function (r) {
        if (!r) return;
        shipDelivery(fl2, r.man, code, box);
        drawIntake(box, r, function (d, txt) {
          var P = load(), id = r.man.package, prev = P[id] || { id: id, scope: r.man.scope, key: r.man.scope, tool: code, items: r.man.items || [], created: r.man.created };
          upsert(prev, { state: d[0], updated: new Date().toISOString(), deliveries: (prev.deliveries || []).concat([{ at: new Date().toISOString(), decision: d[1], files: r.rep.ok, report: txt }]) }, { ev: 'upload', decision: d[1], simple: 1 });
        });
        inp.value = '';
      });
    };
  }

  global.CCX = { panel: panel, bind: bind, board: board, simple: simple, planState: planState, scopes: scopes, buildPkg: buildPkg, freshness: freshness, zipPkg: zipPkg, intake: intake, decide: decide, drawIntake: drawIntake,
    load: load, shipDelivery: shipDelivery, redownload: redownload, getZip: getZip, STATES: STATES, texts: texts, readFiles: readFiles, loadZip: loadZip, gitBlob: gitBlob, wsData: wsData };
})(window);
