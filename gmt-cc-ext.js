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
  /* (المالك seq 2297 «خلي ملف الحزمة من هلا ورايح لمّا بنزّله ينكتب بالعربي معه اسمها») اسم الملف = اسم الخطّة بالعربي + رقم الحزمة + التاريخ */
  function arName(p) {
    var t = null; try { t = toolOf(p.tool); } catch (e) {}
    var nm = String((t && t.name) || p.toolName || p.tool || '').replace(/[\\\/:*?"<>|«»\u200e\u200f]/g, ' ').trim().replace(/\s+/g, '_'), n = pkgNo(p.id || p.package);
    return 'حزمة_' + (nm || 'عمل') + (n ? '_' + ('000' + n).slice(-4) : '') + '_' + String(p.created || new Date().toISOString()).slice(0, 10) + '.zip';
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
  function fetchText(u) { return fetch(u, { cache: 'no-store', gmtMaybeMissing: true }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }); }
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
  /* (المالك seq 3064 «حاول شغل كلاود العادي ياخذ طلبات كثيره بحزمه واحده») حزمة من كلّ الخطط سوا: أداة وهمية MIX — البنود بتضلّ لخططها */
  var MIX = 'MIX';
  function toolOf(code) {
    if (code !== MIX) return H().D.tools.find(function (x) { return x.code === code; });
    return { code: MIX, name: 'كلّ الخطط سوا', icon: '📦', files: '', files_ok: [], items: [], progress: 0, session: '' };
  }
  function wsMix() {
    var R = H().D.readiness || {}, L = Object.keys(R).filter(function (c) { return (R[c].deleg || []).length; });
    return Promise.all(L.map(function (c) { return wsData(c); })).then(function (A) {
      var o = {}; A.forEach(function (w) { Object.keys(w).forEach(function (k) { var v = w[k];
        if (Array.isArray(v)) o[k] = (o[k] || []).concat(v.filter(function (x) { return typeof x !== 'string' || (o[k] || []).indexOf(x) < 0; }));
        else if (v && typeof v === 'object') o[k] = Object.assign({}, o[k], v); else if (o[k] == null) o[k] = v; }); });
      o.code = MIX; o.name = toolOf(MIX).name; WS_CACHE[MIX] = o; return o;
    });
  }
  function wsData(code) {
    if (WS_CACHE[code]) return Promise.resolve(WS_CACHE[code]);
    if (code === MIX) return wsMix();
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
      if (S.t.files_ok && S.t.files_ok.indexOf(f) < 0) return;   /* (A1824 · «HTTP 404 gmt-shell.js?cc=» خطأ حرج متكرّر) اسم بعنوان الأداة مو ملفّ موجود ⇐ ما بينطلب */
      if (allowed.indexOf(f) < 0 && ref.indexOf(f) < 0 && !/^(sw|gmt-config)\.js$/.test(f)) ref.push(f);
    });
    /* B1651: «مع الملفّ اللي لازم يتعدّل ومع كلّ شي بيخصّه» ⇐ باقي ملفّات الأداة + المشترك + اختباراتها للقراءة */
    ref = ref.slice(0, 12);
    var specRead = []; items.forEach(function (x) { ((x.it.spec && x.it.spec.read) || []).forEach(function (f) { specRead.push(f); }); });
    /* (B1657) KNOWHOW (اللي الجلسة بتعرفه) + أنماط تصحيحات المالك كاملة + فهرس الأزرار (لا تعيد ميزة موجودة) */
    specRead.concat(['gmt-core.js', 'docs/دليل_المنفّذ_الخارجي.md', 'docs/معايير_Claude_العادي.md', 'docs/أنماط_تصحيحات_المالك.md', 'gmt-btnindex.js']).concat((WS_CACHE[S.t.code] && WS_CACHE[S.t.code].tests) || []).forEach(function (f) { if (allowed.indexOf(f) < 0 && ref.indexOf(f) < 0) ref.push(f); });
    /* (A1766 · تسليم GMT-DLV-0034: «tests/harness/h.js غير موجود … لا يمكن تشغيل harness») أيّ اختبار بالحزمة ⇐ محرّك الاختبارات معه للقراءة، وإلّا العامل ما بيقدر يشغّل ولا اختبار */
    if (allowed.concat(ref).some(function (f) { return /^tests\/harness\/t_/.test(f); })) ['tests/harness/h.js', 'tests/harness/mock.py', 'tests/harness/README.md', 'tests/harness/_net_guard.js', 'tests/harness/admin_fn.js', 'tests/harness/btn_snapshot.json', 'tests/harness/btn_removed.json'].forEach(function (f) { if (allowed.indexOf(f) < 0 && ref.indexOf(f) < 0) ref.push(f); });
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
  /* (seq 2337 · المالك حرفياً) «ممنوع التسليم الجزئي فكر بعمق حدد متطلبات تنفذهم كلهم واللي ما بتحسن تنفذه كليا اكتب تنفيذ جزئي واللي بتحسن تنفذه كليا نفذوه وعادي انك ما تفحص في متصفح حقيقي» */
  var FULL = '🚫 **ممنوع التسليم الجزئي.** فكّر بعمق وحدّد كلّ المتطلّبات أوّلاً، بعدها نفّذها كلّها. اللي بتقدر تنفّذه كامل ⇐ نفّذه كامل. اللي فعلاً ما بتقدر تكمّله ⇐ اعمل أقصى ما فيك واكتب جنبه «تنفيذ جزئي» + شو الناقص بالضبط. وعادي ما تفحص بمتصفّح حقيقي: هاد مو سبب توقف ولا تأجّل بند (الجلسة بتفحصه).';
  function texts(pk) {
    var multi = pk.items.length > 1;
    return {
      mode: multi ? 'Project' : 'Conversation',
      why: multi ? pk.items.length + ' مهامّ مترابطة وبتاخد أكتر من جلسة ⇐ Project «GMT — تنفيذ خارجي» بتعليمات ثابتة (أو محادثة جوّاه).' : 'مهمّة وحدة إلها بداية ونهاية ⇐ محادثة عادية (أو محادثة جوّا مشروع «GMT — تنفيذ خارجي»).',
      initial: ['مرحبا. رفعتلك ZIP فيه حزمة عمل كاملة لمشروع GMT (' + pk.id + ').', 'اقرا بهالترتيب قبل ما تكتب أيّ كود: START.md ⇐ CONSTITUTION.md ⇐ PLAN.md ⇐ REQUESTS.md (طلباتي الأصلية حرفياً) ⇐ CONTEXT.md ⇐ manifest.json ⇐ files/ (المسموح تعديله) ⇐ reference/ (للقراءة بس).',
        'بعدين لخّصلي بـ٥ أسطر شو فهمت وشو رح تعدّل، وبلّش التنفيذ فوراً بلا ما تستنّى موافقتي. التزم بـCONSTITUTION.md حرفياً، وحدّث PROGRESS.md وWORKLOG.md (شو عملت وكيف + هالبرومبت نفسه حرفياً) بعد كلّ خطوة. إذا شي ناقص: «ناقصني: …» وكمّل المستقلّ.', FULL].join('\n'),
      resume: 'أكمل. اقرا آخر PROGRESS.md وWORKLOG.md وكمّل الحزمة ' + pk.id + ' من آخر نقطة. لا تعيد اللي خلص ولا توسّع المهمّة. أوّل سطر: «وصلت لـ… · باقي …». حدّث PROGRESS.md وWORKLOG.md (مع هالبرومبت حرفياً) بعد كلّ خطوة.\n' + FULL,
      inspect: ['فحص نهائي إلزامي للحزمة ' + pk.id + ' من أوّلها لآخرها (مو بس آخر تعديل) — اكتب REPORT.md:', 'A) وظيفي: كلّ متطلّب بـPLAN.md وREQUESTS.md ⇐ منفّذ؟ وين؟ فرق بين المطلوب والمنفّذ؟',
        'B) رجوع للخلف: قارن كلّ ملفّ بنسخته الأصلية بـfiles/ — انحذف/تعطّل شي؟ تغيّرت أسماء دوال أو ids أو أحداث؟ تغيير برّا النطاق؟', 'C) بنيوي: المراجع والاستدعاءات والروابط · ملفّات جديدة/محذوفة',
        'D) بصري (إذا واجهة): موبايل 390px · لابتوب 1366px · الحالات (فاضي/تحميل/خطأ)', 'E) كود: أخطاء · تكرار · سلامة', 'F) دليل الاختبار: شو اختبرت فعلاً ونتيجته · شو ما اختبرت وليش · شو لازم ينفحص ببيئة GMT. ممنوع ادّعاء اختبار ما صار.',
        'G) اكتمال: عدّ بنود PLAN.md واحد واحد — كلّ بند «كامل» أو «تنفيذ جزئي: ناقص …». في بند فيك تكمّله ولسّا ما كمّلته؟ ارجع كمّله هلّق قبل التسليم.', 'صلّح المشاكل ضمن النطاق وأعد الفحص، وسجّل الباقي.'].join('\n'),
      deliver: [FULL, 'جهّز التسليم كـZIP واحد اسمه ' + dlvName(pk.id, 1) + ' (المحاولة التانية r2 · التالتة r3 … ولا مرّة نفس الاسم) فيه:', '- الملفّات المعدّلة **كاملة** بنفس أسمائها (بالجذر أو بمجلّد files/) — من allowed_files بس', '- **مختصر (B1686):** CHANGES.md سطر لكلّ تغيير · REPORT.md ≤ ٤٠ سطر (القبول ✅/❌ + الباقي) · ممنوع تنسخ كود جوّا الوثائق أو الرسالة — الدمج آلي', '- manifest.json نفسه مع "done": true/false و"changed_files" و"new_files" و"deleted_files"',
        '- CHANGES.md: لكلّ ملفّ شو تغيّر وليش ووين + الدوال والـids المتأثّرة', '- REPORT.md: الفحص A–F + المشاكل الباقية + القيود + اللي ما انعمل + شو بدّه مراجعة Claude Code + توصيتك (مو اعتماد)', '- PROGRESS.md آخر نسخة', '- **WORKLOG.md** (إلزامي): كلّ خطوة شو عملت وكيف + البرومبتات اللي انعطيتها حرفياً + شو اختبرت', '- sql/ (إذا المهمّة بدها تغيير بالقاعدة) — كلّ تغيير بملفّ لحاله `sql/NN_وصف.sql` وبأوّله تعليق: شو بيعمل · ليش · كيف نرجع عنه — اقتراح بس',
        'إذا ما بتقدر تعمل ZIP: أعطيني كلّ ملفّ ككتلة كود كاملة مع اسمه.'].join('\n')
    };
  }
  /* (B1652) المالك رفع الحزمة بلا كلمة ⇐ Claude سأل «بدّك ابدأ؟» ⇐ أمر دائم: الرفع نفسه = ابدأ */
  var AUTO_GO = '> ⚡ **أمر دائم من المالك:** رفع هالملفّ — حتى بلا ولا كلمة — معناه «ابدأ». **ابدأ التنفيذ فوراً وكمّل للآخر بلا ما تسأل «بدّك ابدأ؟»**. ما بتوقف إلّا عند نقطة توقّف مكتوبة بـPLAN.md (مال · قاعدة · تضارب) — وحتى هيك كمّل الباقي وحطّ السؤال بالتقرير بالآخر. **بند ناقصه مواصفة أو ملفّ أو صلاحية ⇐ لا تسأل ولا تخمّن: اعمل منه كلّ اللي ما بيعتمد على الناقص، واكتبه بـREPORT.md «تنفيذ جزئي: ناقص <شو بالضبط>» وكمّل الباقي** — الجلسة بتشوفه وقت المراجعة (A1764).';
  function startMd(pk, T) {
    return ['# START — ' + pk.id, '', AUTO_GO, '', '> ' + FULL, '', '- الحزمة: `' + pk.id + '` · نسخة الحقيبة ' + pk.kit, '- الخطّة: ' + pk.toolName + ' (`' + pk.tool + '`)' + (pk.arm ? ' · الذراع: ' + pk.arm : '') + ' · المهامّ: ' + pk.items.join(' · '),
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
        /* (seq 2337) GitHub Pages ما بيعرض ملفّ/مجلّد اسمه بيبدأ بـ«_» (404) ⇐ كانت الحزمة تطلع ناقصة (_net_guard.js · _live_snapshot/…) والمنفّذ يسلّم جزئي ⇐ منجيبه من نفس الـcommit */
        return fetchText(encodeURI(f) + '?cc=' + Date.now()).catch(function () { return fetchText(RAW + pk.baseline + '/' + encodeURI(f)); }).then(function (t) {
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
      if (hit && hit.blob) { download(hit.blob, arName(p)); upsert(p, {}, { ev: 'redownload', from: 'device', simple: 1 }); return 'same'; }
      var C = H(), t = toolOf(p.tool); if (!t) return Promise.reject(new Error('الخطّة ' + p.tool + ' مو موجودة'));
      var ids = (p.items || []).filter(function (i) { return C.IDX()[i]; }); if (!ids.length) return Promise.reject(new Error('بنود الحزمة مو موجودة بالخطّة هلّق'));
      var pk;
      return wsData(p.tool).catch(function () {}).then(function () {
        pk = buildPkg({ scope: p.scope || 'plan', key: p.key || ('P-' + p.tool), title: t.name, ids: ids, t: t, arm: p.arm || null });
        pk.id = p.id; pk.created = p.created || pk.created;   // نفس الرقم ⇐ التسليم بيرجع لنفس الحزمة
        return freshness(pk);
      }).then(function (F) { return zipPkg(pk, F); }).then(function (z) {
        var T = texts(pk);
        return loadZip().then(function (Z) { return Z.loadAsync(z.blob); }).then(function (zz) { zz.file('00_ابدأ_هون.md', startHere(pk, T)); return zz.generateAsync({ type: 'blob' }); }).then(function (blob) {
          var nm = arName(pk);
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
          download(z.blob, arName(pk2)); putZip(pk2.id, z.blob, arName(pk2));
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
            sha256: h ? Array.prototype.map.call(new Uint8Array(h), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('') : null, tool: (String(man.package).match(/-(?:P|D|I)-([A-Z]{2,6})-/) || [])[1] || (/^[A-Z]{2,6}$/.test(code || '') ? code : null), data_b64: btoa(bin) };
          if (!/\.zip$/i.test(body.file_name)) body.file_name += '.zip';
          return fetch(M.url + '/rest/v1/gmt_cc_deliveries', { method: 'POST', headers: { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(body) })
            .then(function (r) { return r.ok; }, function () { return false; });
        });
      });
    })).then(function (rs) {
      var ok = rs.every(Boolean);
      say(ok, ok ? '✅ انحفظت بالصندوق (' + zips.map(function (f) { return f.name + ' · ' + Math.round(f.size / 1024) + 'KB'; }).join(' · ') + ') — جلسة الأداة بتسحبها لحالها · بتشوفها بـ«📬 شو وصل للجلسات»' : '⚠️ صندوق التسليمات بالقاعدة مو جاهز لسّا — هالمرّة ارفع الملف بمحادثة Claude Code');
      return ok;
    }, function () { say(false, '⚠️ ما انبعت للجلسة — ارفعه بمحادثة Claude Code'); return false; });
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
  function startHere(pk, T) {
    return ['# 00 — ابدأ هون (' + pk.id + ')', '', (pk.account ? '**الحساب المسؤول عن هالحزمة:** ' + pk.account + ' — كلّ تسليم أو سؤال اذكر فيه هالاسم.\n' : ''), AUTO_GO, '**' + ACC_ASK + '**\n', '', '> المالك بيرفع هالـZIP (وأحياناً بيكتب «' + GO_WORD + '» وأحياناً ولا شي). **كلّ تعليماتك هون** — ما تستنّى منه شرح.', '',
      '## ابدأ هلّق — بهالترتيب (B1655: «مفصّل له كلّ شي وهو فوراً يشتغل»)',
      '1. بأوّل ردّ: ٥ أسطر شو فهمت وشو رح تعدّل ⇐ **وبنفس الردّ بلّش التنفيذ بـ' + pk.items[0] + '** — بلا ما تستنّى موافقة وبلا «بدّك ابدأ؟».',
      '2. اقرا **`reference/docs/دليل_المنفّذ_الخارجي.md`** (اللي الجلسة بتعرفه وإنت لأ — كلّ بند فيه انكسر قبل) و**`reference/docs/معايير_Claude_العادي.md`** (معيار التصليح/التعديل/البناء/الفحص/المواصفة + تعريف «خلص») ثمّ PLAN.md (الخطوات والقبول والمزالق لكلّ بند) ثمّ REQUESTS.md (كلام المالك حرفياً).',
      '3. نفّذ البنود وحدة وحدة — **شغلتك التنفيذ بس** (الدراسة والتخطيط عملتهن الجلسة · B1694). إذا لقيت البند بدّه تصميم أو قرار مو مكتوب ⇐ وقّف عنده واكتب بـREPORT.md:'].concat(pk.itemObjs.map(function (x, i) { var fs = (H().pkgFiles(x.it, x.t) || []).filter(function (f) { return pk.allowed.indexOf(f) >= 0; });
        return '   ' + (i + 1) + ') **' + x.it.id + '** — ' + String((x.it.spec && x.it.spec.title) || x.it.title || '').slice(0, 220) + (fs.length ? ' ⇐ عدّل: ' + fs.map(function (f) { return '`files/' + f + '`'; }).join(' · ') : ''); }),
      ['4. بعد كلّ بند: حدّث PROGRESS.md وWORKLOG.md (شو عدّلت · ليش · شو فحصت).', '5. لمّا تخلص كلّها: سلّم ZIP التسليم (الطريقة تحت) — المالك بيرفعه بمركز القيادة.', '',
      '## شو المطلوب منك', T.initial, '']).concat([ '## كلّ ما يقلّك «أكمل»', T.resume, '', '## لمّا تخلص كلّ البنود', T.inspect, '', T.deliver, '',
      '## 📂 المشروع كلّه مفتوح للقراءة (A1848)', '- المستودع عامّ: https://github.com/general-media-tech/system__V (الفرع `claude/tender-tesla-1x135d`). إذا لزمك ملفّ مو بالحزمة: **اقراه من هون مباشرة** (`raw.githubusercontent.com/general-media-tech/system__V/claude/tender-tesla-1x135d/<المسار>`) أو انسخ المستودع (`git clone`) وشغّل الاختبارات محلّياً — **لا تطلبه من المالك ولا توقّف**.', '- التعديل **محلّي بس**: ممنوع push أو PR أو أيّ تعديل على GitHub. سلّم ZIP التسليم متل العادة، والجلسة بتفحص وبتدمج وبتنشر.', '- إذا عدّلت ملفّ مو بقائمة الحزمة لأنّ البند احتاجه: مسموح — اذكره بالتقرير (أيّ ملف وليش).', '',
      '## قواعد ما بتنكسر', '- المال والقاعدة (SQL) والأسرار: ما بتلمسهن — أيّ SQL = اقتراح بملفّ بس.', '- بتعدّل بس الملفّات اللي بـ`files/` (المسموح بـmanifest.json).', '- `reference/` فيه كلّ شي بيخصّ الخطّة للقراءة: باقي ملفّات الأداة + `gmt-core.js` المشترك + اختباراتها (`tests/harness/…`) — اقراها قبل التعديل وحافظ على اللي بتفحصه.',
      '- بتحدّث PROGRESS.md وWORKLOG.md بعد كلّ خطوة — إذا انقطعت المحادثة، اللي بعدك بيكمّل منهن.', '- البنود بالترتيب: ' + pk.items.join(' ⇐ ')]).join('\n');
  }
  /* ═════ (seq A1740 حرفياً: «غير كلت الشكل وكل الترتيبه · طريقه التنزيل وطريقه الرفع وكل شيء · خلاص انسى القديم لا تعطيني بروستات فوق القديم
     وانما اعطيني خطا جديده مع ملفات جديده لانشاه محادثات جديده · والاهم الخطه اللي ما في الها شيء جديد خلص لا تعرض لي اياها»)
     ① كلّ ملف = محادثة جديدة (ما في «انسخ الإضافة/برومبت تحديث فوق القديم» بعد اليوم) ② الحزم اللي نزلت قبل ERA انتسيت (superseded) ⇐ بنودها اللي لسّا ما انعملت بترجع جديدة
     ③ الخطّة اللي ما فيها جديد ولا ناطرة نتيجة ⇐ ما بتنعرض ④ زرّ رفع واحد فوق — الصفحة بتعرف الحزمة من manifest.json ═════ */
  var ERA = '2026-12-12T11:50:00Z';
  function forgetOld() {
    var P = load(), n = 0;
    Object.keys(P).forEach(function (k) { var p = P[k];
      if ((p.created || '') < ERA && ['ready', 'superseded', 'rejected', 'accepted', 'verified'].indexOf(p.state) < 0) { upsert(p, { state: 'superseded', updated: new Date().toISOString(), superseded_by: 'A1740' }, { ev: 'era_reset', simple: 1 }); n++; } });
    return n;
  }
  /* (المالك seq 2297 «اللي ما رفعته ارجع خليها جاهزة للتنزيل لأنّه أنا ضيّعتها») مرّة وحدة على كلّ جهاز: الحزم يلي نزلت بـ22/12 وما رجعت نتيجتها ⇐ بنودها «جاهزة» من جديد.
     حزمة الطباعة 0072 مستثناة — هيّ يلي انرفعت بمحادثة كلاود. الملف القديم إذا انلقى ورجعت نتيجته بينقبل عادي. */
  var LOST = { flag: 'cc_lost_2297', from: '2026-12-22T00:00:00Z', to: '2026-12-22T14:25:00Z', keep: /^GMT-PKG-0072-P-PRT-/ };
  function releaseLost() {
    try { if (localStorage.getItem(LOST.flag)) return 0; } catch (e) { return 0; }
    var P = load(), n = 0;
    Object.keys(P).forEach(function (k) {
      var p = P[k], at = p.downloaded || p.created || '';
      if (at < LOST.from || at > LOST.to || (p.state !== 'external' && p.state !== 'stale') || LOST.keep.test(p.id) || (p.deliveries || []).length || regOf(p)) return;
      upsert(p, { state: 'superseded', updated: new Date().toISOString(), superseded_by: 'seq2297' }, { ev: 'lost_by_owner', simple: 1 }); n++;
    });
    try { localStorage.setItem(LOST.flag, String(n)); } catch (e) {}
    return n;
  }
  var RECV = {}, RECV_AT = 0, RECV_SIG = '', RECV_HTML = ''; // (seq A1753) رفعات الصندوق حسب الحزمة — مصدر الحقيقة مو ذاكرة الجهاز
  /* (seq A1769 «الخطط اللي انا سلمت نتيجتها هون عدلها انها هنيك») سجلّ الحزم بالمستودع (data/cc_packages.json ⇐ D.packages) مصدر حقيقة تاني:
     حزمة الجلسة راجعتها/دمجتها/لغتها ⇐ بتنعرض «وصلت» حتى لو انرفعت بالمحادثة مو بالصندوق — بالرقم (GMT-PKG-0036) لأنّ اللاحقة ممكن تختلف */
  var REG_ST = { verified: '✅ اندمجت', needs_fix: '🔁 وصلت — رجعت بتعليمات تصحيح', review: '🔎 وصلت — عم تتراجع', dropped: '⛔ وصلت — انلغت', rejected: '⛔ وصلت — انرفضت' };
  function regOf(p) {
    var D = H().D, n = pkgNo(p.id || p.package || ''); if (!n) return null;
    var hit = null; ((D && D.packages) || []).forEach(function (r) { if (pkgNo(r.package) === n && REG_ST[r.state]) hit = r; });
    return hit;
  }
  function itemsAllDone(p) {
    var X = H().IDX(), its = p.items || []; if (!its.length) return false;
    return its.every(function (i) { var o = X[i]; return o && o.it && o.it.status === 'done'; });
  }
  function planState(code) {
    var R = (H().D.readiness || {})[code] || { deleg: [] }, P = load(), sent = {}, open = [], back = [], up = [], done = [];
    Object.keys(P).forEach(function (k) {
      var p = P[k]; if ((p.tool !== code && p.tool !== MIX) || (p.created || '') < ERA || p.state === 'rejected' || p.state === 'superseded') return;
      if (p.state !== 'ready') (p.items || []).forEach(function (i) { sent[i] = 1; });
      if (p.tool !== code) return;   /* البند محجوز بالحزمة الكبيرة، والحزمة نفسها بتنعرض بسطرها */
      if (RECV[p.id] || regOf(p)) { up.push(p); return; }   /* (A1769) اللي رفعته بالمحادثة وسجّلته الجلسة بالسجلّ = وصل (مو «ناطر نتيجته») */
      /* (A1786 «هذول ليش ناطر انه ارفع له اياهم؟») حزمة نزلت عالجهاز وبنودها كلّها خلصت بطريق تاني ⇐ خلصت، مو «ناطر نتيجته» */
      if ((p.state === 'external' || p.state === 'stale') && itemsAllDone(p)) { done.push(p); return; }
      if (p.state === 'external' || p.state === 'stale') open.push(p); else if (p.state !== 'ready') back.push(p);
    });
    return { all: R.deleg, fresh: R.deleg.filter(function (i) { return !sent[i]; }), open: open, back: back, up: up, done: done };
  }
  function mixState() {
    var st = planState(MIX), n = 0; st.fresh = [];
    H().D.tools.forEach(function (t) { var f = planState(t.code).fresh; if (f.length) { n++; st.fresh = st.fresh.concat(f); } });
    if (n < 2) st.fresh = [];   /* خطّة وحدة ⇐ زرّها بيكفّي */
    st.plans = n; return st;
  }
  function simpleTools() { var D = H().D, mx = { t: toolOf(MIX), st: mixState() }; return (mx.st.fresh.length || mx.st.open.length || mx.st.up.length || mx.st.done.length ? [mx] : []).concat(planRows(D)); }
  function planRows(D) { return D.tools.map(function (t) { return { t: t, st: planState(t.code) }; }).filter(function (x) { return x.st.fresh.length || x.st.open.length || x.st.up.length || (x.st.done || []).length; })
    .sort(function (a, b) { return (b.st.fresh.length ? 1 : 0) - (a.st.fresh.length ? 1 : 0) || (b.t.progress || 0) - (a.t.progress || 0); }); }
  function simpleRow(x) {
    var C = H(), esc = C.esc, t = x.t, st = x.st, out = [], nQ = t.items.filter(function (it) { return it.study_queue; }).length;
    out.push('<div class="li ccs-row" data-code="' + esc(t.code) + '" style="border:2px solid ' + (st.fresh.length ? '#dc2626' : 'var(--line,#cbd5e1)') + ';border-radius:14px;padding:12px 14px;margin:12px 0">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><div style="font-size:20px;font-weight:800">' + esc(t.icon || '') + ' ' + esc(t.name) + '</div>' +
      '<span class="chip" data-ccs-kinds>💻 ' + st.fresh.length + ' جاهز للتنفيذ' + (st.plans > 1 ? ' من ' + st.plans + ' خطط' : '') + (nQ ? ' · 📝 ' + nQ + ' ناطر دراسة بالجلسات' : '') + '</span></div>');
    if (st.fresh.length) {
      out.push('<details style="margin-top:6px"><summary class="note">شو فيه (' + st.fresh.length + ' بند)</summary><ul style="margin:4px 0;padding-inline-start:18px">' +
        st.fresh.map(function (i) { var o = C.IDX()[i]; return '<li class="note">' + esc(i) + ' — ' + esc(String(o ? ((o.it.spec && o.it.spec.title) || o.it.title) : '').replace(/\*\*/g, '').slice(0, 140)) + '</li>'; }).join('') + '</ul></details>' +
        '<div class="row" style="margin-top:8px"><button class="btn red" type="button" data-sdl>📋 جهّز رسالة + رابط · ' + st.fresh.length + ' بند ⇐ محادثة جديدة</button></div>');
    }
    st.open.forEach(function (p) {
      var n = 1 + (p.history || []).filter(function (h) { return h.ev === 'redownload'; }).length;
      out.push('<div class="row" style="margin-top:8px;gap:6px;flex-wrap:wrap;align-items:center"><span class="chip s-studied" data-sredl-was>📥 نزّلتها قبل · ⏳ ناطر نتيجته · ' + (p.items || []).length + ' بند · نزّلتها ' + esc(C.ago(p.downloaded || p.created)) + (n > 1 ? ' · ' + n + ' مرّات' : '') + '</span>' +
        (p.account ? '<span class="chip" data-w7acc>👤 ' + esc(p.account) + '</span>' : '') +
        ((W7.links[p.id] || p.link) ? '<button class="btn" type="button" data-w7again="' + esc(p.id) + '">📋 الرسالة مرّة تانية</button><button class="btn" type="button" data-w7again="' + esc(p.id) + '" data-w7resume>↪️ وقف؟ كمّل بحساب تاني</button>' : '') +
        '<label class="btn red" style="cursor:pointer">⬆️ ارفع نتيجتها (ZIP)<input type="file" data-sup multiple accept=".zip,.html,.js,.json,.md,.css" hidden></label>' +
        '<button class="btn" type="button" data-sredl="' + esc(p.id) + '" title="' + esc(p.id) + '">⬇️ تنزيل مرّة أخرى (نفس الملف)</button>' +
        '<button class="btn" type="button" data-sdrop="' + esc(p.id) + '" title="البنود بترجع «جاهز للتنفيذ»">⛔ ما رح اشتغلها</button></div>');
    });
    (st.done || []).forEach(function (p) {
      out.push('<div class="row" data-sdone style="margin-top:8px;gap:6px;flex-wrap:wrap;align-items:center"><span class="chip" style="background:#dcfce7;color:#166534">✅ بنودها (' + (p.items || []).length + ') خلصت بطريق تاني — ما في شي ناطر منك</span></div>');
    });
    (st.up || []).forEach(function (p) {
      var rs = RECV[p.id] || [], last = rs[0] || {}, picked = rs.filter(function (r) { return r.picked_at; })[0];
      var rg = regOf(p);
      if (!rs.length && rg) { out.push('<div class="row" data-sup-done data-sup-reg style="margin-top:8px;gap:6px;flex-wrap:wrap;align-items:center"><span class="chip" style="background:#dcfce7;color:#166534">' + esc(REG_ST[rg.state]) + ' · استلمتها الجلسة ' + esc(rg.session || '') + ' (من المحادثة)' + ((rg.note || ((rg.history || []).slice(-1)[0] || {}).note) ? ' · ' + esc(String(rg.note || (rg.history || []).slice(-1)[0].note).slice(0, 90)) : '') + '</span></div>'); return; }
      out.push('<div class="row" data-sup-done style="margin-top:8px;gap:6px;flex-wrap:wrap;align-items:center"><span class="chip" style="background:#dcfce7;color:#166534">✅ رفعتها وانحفظت · ' + esc(last.file_name || '') + ' · ' + esc(C.ago(last.uploaded_at)) +
        (rs.length > 1 ? ' · ' + rs.length + ' نسخ' : '') + ' · ' + (picked ? 'استلمتها ' + esc(picked.picked_by || 'الجلسة') : '⏳ ناطرة جلستها تسحبها') + '</span>' +
        '<label class="btn" style="cursor:pointer">⬆️ رفع نسخة مصحّحة<input type="file" data-sup multiple accept=".zip,.html,.js,.json,.md,.css" hidden></label></div>');
    });
    st.open.forEach(function (p) { if (W7.show === p.id && (W7.links[p.id] || p.link)) { var l = W7.links[p.id] || { token: p.link, account_id: p.accountId }; out.push(msgBox(w7Msg(Object.assign({ toolName: t.name }, p), l.token, l.account_id), linkUrl(l.token) + '&zip=1', arName(p))); } });
    if (st.open.length || (st.up || []).length) out.push('<div class="ccs-box" data-ccs-upbox></div>');
    out.push('</div>');
    return out.join('');
  }
  /* (seq A1746) «ما بعرف إذا عم توصلك»: آخر الرفعات من الصندوق + مين استلمها — بلا محتوى الملفّات */
  function recvStatus(el) {
    var host = el.querySelector('[data-ccs-recv]'); if (!host) return;
    if (Date.now() - RECV_AT < 15000 && RECV_SIG) { host.innerHTML = RECV_HTML; return; }
    var M = global.GMT_DB && global.GMT_DB.MAIN; if (!M || !M.url) M = global.SB && global.KEY ? { url: global.SB, key: global.KEY } : null;
    if (!M || !global.fetch) { host.textContent = ''; return; }
    var esc = H().esc, ago = H().ago;
    fetch(M.url + '/rest/v1/rpc/gmt_cc_deliveries_status', { method: 'POST', headers: { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_limit: 80 }), gmtMaybeMissing: true })
      .then(function (r) { return r.ok ? r.json() : []; }, function () { return []; }).then(function (rows) {
        if (!Array.isArray(rows) || !rows.length) { host.innerHTML = '<div class="note">ما في رفعات بالصندوق لسّا.</div>'; return; }
        RECV_AT = Date.now(); var M2 = {}; rows.forEach(function (x) { (M2[x.package] = M2[x.package] || []).push(x); });
        var sig = rows.map(function (x) { return x.id + (x.picked_at ? 'p' : ''); }).join(','), changed = sig !== RECV_SIG; RECV = M2; RECV_SIG = sig;
        var wait = rows.filter(function (x) { return !x.picked_at; }).length;
        host.innerHTML = '<details' + (wait ? ' open' : '') + '><summary><b>📬 شو وصل للجلسات</b> · ' + (wait ? '⏳ ' + wait + ' ناطرة الجلسة تستلمها' : '✅ كلّها انستلمت') + '</summary>' +
          rows.slice(0, 12).map(function (x) {
            return '<div class="note" data-recv="' + (x.picked_at ? 'picked' : 'wait') + '" style="padding:4px 0;border-bottom:1px dashed var(--line,#e2e8f0)">' + (x.picked_at ? '✅ ' : '⏳ ') + esc(x.file_name || '') + ' · ' + esc(x.tool || '?') +
              ' · رفعتها ' + esc(ago(x.uploaded_at)) + ' · ' + (x.picked_at ? 'استلمتها ' + esc(x.picked_by || 'الجلسة') + ' ' + esc(ago(x.picked_at)) : 'وصلت الصندوق — ناطرة جلسة أداتها') + '</div>';
          }).join('') + '<div class="note">ارفع هون بس — كلّ جلسة بتسحب نتائج أدواتها لحالها، ما في داعي ترفعها بالمحادثة كمان.</div></details>';
        RECV_HTML = host.innerHTML;
        if (changed && !el.querySelector('[data-ship]')) simple(el);
      });
  }

  /* ───── (seq A1752/A1754 · CC-W7) رابط بدل ZIP + الحسابات + أسئلة العامل ⇐ جواب/رابط جديد ───── */
  var W7 = { accs: [], links: {}, qs: [], at: 0 }, FN = 'https://ysawzwtmodkqqbqoiojj.supabase.co/functions/v1/cc-pkg?t=';
  function w7M() { var M = global.GMT_DB && global.GMT_DB.MAIN; if (!M || !M.url) M = global.SB && global.KEY ? { url: global.SB, key: global.KEY } : null; return M; }
  /* ms = مهلة خاصّة: gmt-core بيقطع أيّ طلب بلا signal بعد ٢٠ث، ورفع حزمة ٤–٦MB من الموبايل بدّو أكتر (gmt_cc_link_put فشلت ٥ مرّات · seq 2365) */
  function rpc(fn, body, ms) {
    var M = w7M(); if (!M) return Promise.reject(new Error('إعدادات القاعدة مو محمّلة'));
    var ctl = ms && global.AbortController ? new AbortController() : null, tm = ctl && setTimeout(function () { ctl.abort(); }, ms);
    var p = rpcGo(M, fn, body, ctl && ctl.signal);
    return !ctl ? p : p.then(function (v) { clearTimeout(tm); return v; }, function (e) { clearTimeout(tm); throw ctl.signal.aborted ? new Error('الرفع أخد أكتر من ' + Math.round(ms / 60000) + ' دقايق وانقطع — النت بطيء، جرّب مرّة تانية') : e; });
  }
  function rpcGo(M, fn, body, sig) {
    return fetch(M.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: M.key, Authorization: 'Bearer ' + M.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}), gmtMaybeMissing: true, signal: sig || undefined })
      .then(function (r) { return r.ok ? r.text().then(function (t) { try { return t ? JSON.parse(t) : null; } catch (_) { return t; } }) : r.text().then(function (t) { throw new Error(t.slice(0, 160)); }); });
  }
  function linkUrl(tok) { var M = w7M(); return (M && M.url && /supabase\.co/.test(M.url) ? M.url + '/functions/v1/cc-pkg?t=' : FN) + tok; }
  function accName(id) { var a = W7.accs.filter(function (x) { return String(x.id) === String(id); })[0]; return a ? (a.kind === 'gpt' ? 'GPT' : a.kind === 'claude' ? 'Claude' : 'حساب') + ' · ' + a.label + (a.hint ? ' · ' + a.hint : '') : ''; }
  function accFree(a) { return !a.limited_until || new Date(a.limited_until) < new Date(); }
  function accPick() {
    var cur = null; try { cur = localStorage.getItem('cc_w7_acc'); } catch (_) {}
    var a = W7.accs.filter(function (x) { return String(x.id) === String(cur) && accFree(x); })[0];
    if (!a) a = W7.accs.filter(accFree).sort(function (x, y) { return (x.open_pkgs || 0) - (y.open_pkgs || 0); })[0];
    return a || null;
  }
  function maskMail(v) { v = String(v || '').trim(); var m = v.match(/^([^@]{1,6})[^@]*(@.+)$/); return m ? m[1] + '…' + m[2] : v.slice(0, 40); }
  var W7P = null;   /* طلب واحد بالطريق للكلّ: كانت الرسمات المتتالية تعيد نفس القوائم ٣ مرّات بثانيتين ⇒ «خطر ازدواج» كاذب بسجلّ الأخطاء */
  function w7Load(force) {
    if (!force && Date.now() - W7.at < 15000) return Promise.resolve(W7);
    if (!force && W7P) return W7P;
    var mine = W7P = w7Fetch(); var off = function () { if (W7P === mine) W7P = null; }; mine.then(off, off); return mine;
  }
  function w7Fetch() {
    return Promise.all([rpc('gmt_cc_accounts_list').catch(function () { return []; }), rpc('gmt_cc_links_status', { p_limit: 120 }).catch(function () { return []; }), rpc('gmt_cc_questions_status', { p_limit: 40 }).catch(function () { return []; })])
      .then(function (r) {
        W7.accs = Array.isArray(r[0]) ? r[0] : []; W7.qs = Array.isArray(r[2]) ? r[2] : []; W7.links = {};
        (Array.isArray(r[1]) ? r[1] : []).forEach(function (l) { if (l.kind === 'pkg' && !W7.links[l.package]) W7.links[l.package] = l; });
        W7.at = Date.now(); return W7;
      });
  }
  /* (seq A1761 «ما بدي انا اضيف اسم الحساب خليه بين الاسئله داخل الملف او داخل الرابط وينحط بين الاجوبه») العامل نفسه بيسأل وبيكتب حسابه:
     سطر GMT-ACCOUNT بأوّل كلّ GMT-QUESTIONS وبـREPORT.md ⇐ لمّا تلصق الأسئلة بالمركز الحساب بينسجّل لحاله (بلا ما تضيفه من لوحة الحسابات). */
  var ACC_ASK = 'الحساب: ابدأ الشغل فوراً، وبآخر أوّل جواب اسألني سطر واحد «على أيّ حساب شغّال هالمحادثة؟ (Claude ولّا ChatGPT · الإيميل)» بلا ما توقّف. بعد ما جاوبك اكتب بأوّل كلّ بلوك GMT-QUESTIONS وبأوّل REPORT.md سطر:  GMT-ACCOUNT: <Claude أو ChatGPT> · <الإيميل>';
  function parseAcc(body) {
    var m = String(body || '').match(/GMT-ACCOUNT\s*[:：]\s*([^\n]+)/i); if (!m) return null;
    var v = m[1].trim(), kind = /chat\s*gpt|gpt|openai/i.test(v) ? 'gpt' : (/claude|anthropic/i.test(v) ? 'claude' : 'other');
    var mail = (v.match(/[^\s·,|<>]+@[^\s·,|<>]+/) || [''])[0], hint = mail ? maskMail(mail) : '';
    var label = (kind === 'gpt' ? 'ChatGPT' : kind === 'claude' ? 'Claude' : 'حساب') + ' · ' + (hint || v.replace(/<|>/g, '').slice(0, 30));
    return { kind: kind, hint: hint, label: label };
  }
  /* بيلاقي الحساب المسجّل بنفس المنصّة والإيميل المقنّع، ولّا بيعمله ⇐ id */
  function ensureAcc(pa) {
    if (!pa) return Promise.resolve(null);
    var f = W7.accs.filter(function (a) { return a.kind === pa.kind && ((pa.hint && a.hint === pa.hint) || a.label === pa.label); })[0];
    if (f) return Promise.resolve(f.id);
    return rpc('gmt_cc_account_put', { p_id: null, p_kind: pa.kind, p_label: pa.label, p_hint: pa.hint || null, p_note: 'سجّله العامل نفسه (GMT-ACCOUNT)' }).then(function (id) { return id || null; }, function () { return null; });
  }
  function w7Msg(pk, tok, accId, resume) {
    var u = linkUrl(tok), acc = accName(accId);
    return (resume ? 'كمّل نفس الشغل من وين وقف الحساب التاني (اقرا PROGRESS.md و WORKLOG.md بالحزمة أوّلاً).\n' : '') +
      'أنا المالك — هالحزمة شغل لنظام GMT: خطّة ' + (pk.toolName || pk.tool || '') + ' · ' + (pk.items || []).length + ' بند · الحزمة ' + pk.id + '\n' +
      (acc ? 'الحساب المسؤول: ' + acc + '\n' : '') + ACC_ASK + '\n' +
      'افتح هالرابط، اقرا «00_ابدأ_هون.md» ونفّذ كلّ البنود بلا ما تسألني:\n' + u + '\n' +
      'إذا ما قدرت تفتح الرابط: الملف المباشر (ZIP) ' + u + '&zip=1\n' +
      'بند ناقصه ملفّ أو مواصفة أو صلاحية: لا تخمّن ولا توقّف — تخطّاه واكتبه بـREPORT.md «⛔ موقوف: ناقص …» وكمّل الباقي. بلوك GMT-QUESTIONS بس إذا ما ضلّ ولا بند بتقدر تكمّله.\n' +
      'لمّا تخلص: سلّمني ZIP النتيجة.';
  }
  function copyTxt(t, btn) {
    var done = function () { if (btn) { var o = btn.textContent; btn.textContent = '✅ انسخت'; setTimeout(function () { btn.textContent = o; }, 1800); } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { fallback(); }); else fallback();
    function fallback() { var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (_) {} ta.remove(); }
  }
  function msgBox(txt, zipUrl, name) {
    var esc = H().esc;
    return '<div class="li" data-w7box style="margin-top:8px;border:2px dashed #16a34a;border-radius:12px;padding:10px">' +
      '<div style="font-weight:800;margin-bottom:6px">📋 انسخ هالرسالة والصقها بمحادثة جديدة</div>' +
      '<textarea readonly data-w7msg style="width:100%;min-height:150px;font-size:13px;direction:rtl">' + esc(txt) + '</textarea>' +
      '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><button class="btn red" type="button" data-w7copy>📋 انسخ الرسالة</button>' +
      (zipUrl ? '<a class="btn" href="' + esc(zipUrl) + '" target="_blank" rel="noopener" data-w7zip="' + esc(name || '') + '">⬇️ الملف المباشر (ZIP)</a>' : '') + '</div></div>';
  }
  /* تحويل الحزمة لرابط: ملفّات النصّ + الـZIP ⇐ gmt_cc_link_put */
  function w7Publish(pk, zz, blob, nm, accId) {
    var files = {}, jobs = [];
    zz.forEach(function (path, f) { if (!f.dir && !/\.(png|jpe?g|gif|webp|ico|woff2?|ttf|zip|pdf)$/i.test(path)) jobs.push(f.async('string').then(function (t) { files[path] = t; })); });
    return Promise.all(jobs).then(function () { return blob.arrayBuffer(); }).then(function (buf) {
      var u8 = new Uint8Array(buf), bin = '', CH = 0x8000; for (var i = 0; i < u8.length; i += CH) bin += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
      return rpc('gmt_cc_link_put', { p_package: pk.id, p_tool: pk.tool, p_account: accId || null, p_files: files, p_zip_b64: btoa(bin), p_zip_name: nm.replace(/[^A-Za-z0-9._-]/g, '_'), p_kind: 'pkg', p_note: null, p_question: null }, 180000);
    }).then(function (tok) { tok = String(tok || '').replace(/[^a-f0-9]/g, ''); if (tok.length < 16) throw new Error('ما رجع رمز الرابط'); W7.links[pk.id] = { token: tok, package: pk.id, account_id: accId }; return tok; });
  }
  function w7Panel(el) {
    var host = el.querySelector('[data-ccs-w7]'); if (!host) return;
    var esc = H().esc, ago = H().ago, cur = accPick(), P = load();
    var openPk = Object.keys(P).map(function (k) { return P[k]; }).filter(function (p) { return (p.created || '') >= ERA && (p.state === 'external' || p.state === 'stale') && !RECV[p.id]; });
    var pend = W7.qs.filter(function (q) { return !q.answered_at; }), ans = W7.qs.filter(function (q) { return q.answered_at; });
    host.innerHTML =
      '<details class="li" data-w7accs><summary><b>👤 الحسابات</b> · ' + (cur ? 'هلّق: ' + esc(accName(cur.id)) : (W7.accs.length ? W7.accs.length + ' حساب' : 'العامل بيكتب حسابه لحاله')) + '</summary>' +
        '<div class="note">ما في داعي تضيف شي: العامل بيسألك بأوّل جواب «على أيّ حساب؟» وبيكتب سطر GMT-ACCOUNT بأسئلته وتقريره ⇐ لمّا تلصق أسئلته هون الحساب بينسجّل لحاله. (الإضافة اليدوية تحت اختيارية.)</div>' +
        W7.accs.map(function (a) {
          return '<div class="row" data-acc="' + a.id + '" style="gap:6px;flex-wrap:wrap;align-items:center;padding:4px 0;border-bottom:1px dashed var(--line,#e2e8f0)"><span>' + (accFree(a) ? '🟢' : '⛔') + ' ' + esc(accName(a.id)) + ' · ' + (a.open_pkgs || 0) + ' حزمة شغّالة' + (accFree(a) ? '' : ' · واقف لحدّ ' + esc(new Date(a.limited_until).toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' }))) + '</span>' +
            '<button class="btn" type="button" data-w7use="' + a.id + '">اشتغل عليه</button>' + (accFree(a) ? '<button class="btn" type="button" data-w7limit="' + a.id + '">⛔ وقف بالحدّ</button>' : '<button class="btn" type="button" data-w7unlimit="' + a.id + '">🟢 رجع شغّال</button>') + '</div>';
        }).join('') +
        '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><select data-w7kind><option value="claude">Claude</option><option value="gpt">ChatGPT</option><option value="other">غيره</option></select>' +
        '<input data-w7label placeholder="اسم قصير (مثلاً: حساب الشركة ١)" style="min-width:160px"><input data-w7mail placeholder="الإيميل (بيبيّن أوّله بس)" style="min-width:160px"><button class="btn red" type="button" data-w7add>➕ ضيف حساب</button></div>' +
        '<div class="note">الإيميل ما بينحفظ كامل — بس أوّل ٦ حروف والدومين (المستودع والقاعدة عامّين للقراءة بالمفتاح العامّ).</div></details>' +
      '<details class="li" ' + (pend.length || ans.some(function (q) { return Date.now() - new Date(q.answered_at) < 864e5; }) ? 'open' : '') + ' data-w7qs style="margin-top:8px"><summary><b>❓ أسئلة العامل</b> · ' + (pend.length ? '⏳ ' + pend.length + ' ناطرة جواب الجلسة' : 'ما في ناطر') + (ans.length ? ' · ✅ ' + ans.length + ' انجاوبت' : '') + '</summary>' +
        '<div class="note">العامل كتبلك GMT-QUESTIONS؟ الصقه هون ⇐ بيوصل للجلسة ⇐ الجواب (أو رابط جديد فيه الملفّات الناقصة) بيطلع هون للنسخ.</div>' +
        '<div class="row" style="gap:6px;flex-wrap:wrap"><select data-w7qpkg>' + openPk.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc((p.tool || '') + ' · ' + p.id) + '</option>'; }).join('') + '<option value="">حزمة تانية / ما بعرف</option></select></div>' +
        '<textarea data-w7qbody placeholder="الصق أسئلة/طلبات العامل هون" style="width:100%;min-height:90px;margin-top:6px"></textarea><button class="btn red" type="button" data-w7qsend>📨 ابعت للجلسة</button>' +
        W7.qs.map(function (q) {
          var link = q.answer_token ? linkUrl(q.answer_token) : '', txt = q.answered_at ? (q.answer || '') + (link ? '\n\nالملفّات/الصلاحيات الجديدة بهالرابط: ' + link + '\n(ZIP: ' + link + '&zip=1)' : '') : '';
          return '<div class="li" data-q="' + q.id + '" style="margin-top:8px"><div class="note">' + (q.answered_at ? '✅ انجاوب ' + esc(ago(q.answered_at)) + ' · ' + esc(q.answered_by || '') : '⏳ ناطر الجلسة · ' + esc(ago(q.created_at))) + ' · ' + esc(q.package || '') + (q.account_id ? ' · ' + esc(accName(q.account_id)) : '') + '</div>' +
            '<div class="note" style="white-space:pre-wrap;max-height:90px;overflow:auto">' + esc(String(q.body || '').slice(0, 600)) + '</div>' +
            (q.answered_at ? msgBox('جواب Claude Code على أسئلتك' + (q.account_id ? ' (للحساب: ' + accName(q.account_id) + ')' : '') + ':\n' + txt, link ? link + '&zip=1' : '') : '') + '</div>';
        }).join('') + '</details>';
  }
  function w7Bind(el, rerender) {
    el.addEventListener('click', function (e) {
      var t = e.target;
      /* (seq 2297) «الملف المباشر» بينزل باسمه العربي: منجيبه ومنسمّيه هون · إذا ما زبط ⇐ الرابط العادي */
      var wz = t.closest('[data-w7zip]'); if (wz && wz.getAttribute('data-w7zip')) {
        e.preventDefault(); if (wz._busy) return; wz._busy = true; var was = wz.textContent; wz.textContent = '⏳ عم ينزل…';
        fetch(wz.href).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); }).then(function (b) { download(b, wz.getAttribute('data-w7zip')); }, function () { location.href = wz.href; }).then(function () { wz._busy = false; wz.textContent = was; });
        return; }
      var cp = t.closest('[data-w7copy]'); if (cp) { var bx = cp.closest('[data-w7box]'); copyTxt(bx.querySelector('[data-w7msg]').value, cp); return; }
      var use = t.closest('[data-w7use]'); if (use) { try { localStorage.setItem('cc_w7_acc', use.getAttribute('data-w7use')); } catch (_) {} rerender(); return; }
      var lim = t.closest('[data-w7limit]'); if (lim) { var id = lim.getAttribute('data-w7limit'); rpc('gmt_cc_account_limit', { p_id: +id, p_until: new Date(Date.now() + 5 * 36e5).toISOString() }).then(function () { try { localStorage.removeItem('cc_w7_acc'); } catch (_) {} return w7Load(true); }).then(rerender); return; }
      var ul = t.closest('[data-w7unlimit]'); if (ul) { rpc('gmt_cc_account_limit', { p_id: +ul.getAttribute('data-w7unlimit'), p_until: null }).then(function () { return w7Load(true); }).then(rerender); return; }
      var add = t.closest('[data-w7add]'); if (add) {
        var lab = el.querySelector('[data-w7label]').value.trim(); if (!lab) { el.querySelector('[data-w7label]').focus(); return; }
        add.disabled = true; rpc('gmt_cc_account_put', { p_id: null, p_kind: el.querySelector('[data-w7kind]').value, p_label: lab, p_hint: maskMail(el.querySelector('[data-w7mail]').value), p_note: null })
          .then(function (id) { try { localStorage.setItem('cc_w7_acc', String(id)); } catch (_) {} return w7Load(true); }).then(rerender, function (er) { add.disabled = false; if (global.GMTAsk) GMTAsk.alert('ما انحفظ: ' + er.message); }); return; }
      var qs = t.closest('[data-w7qsend]'); if (qs) {
        var body = el.querySelector('[data-w7qbody]').value.trim(); if (!body) return;
        var pkg = el.querySelector('[data-w7qpkg]').value, l = W7.links[pkg]; qs.disabled = true; qs.textContent = '⏳ عم ابعت…';
        ensureAcc(parseAcc(body)).then(function (aid) { return rpc('gmt_cc_question_put', { p_package: pkg || null, p_body: body, p_account: aid || l && l.account_id || (accPick() || {}).id || null }); })
          .then(function (id) { qs.textContent = '✅ وصل للجلسة (سؤال #' + id + ') — الجواب بيطلع هون'; return w7Load(true); }).then(function () { setTimeout(rerender, 1500); }, function (er) { qs.disabled = false; qs.textContent = '📨 ابعت للجلسة'; if (global.GMTAsk) GMTAsk.alert('ما وصل: ' + er.message); }); return; }
      var again = t.closest('[data-w7again]'); if (again) {
        var pid = again.getAttribute('data-w7again'), P = load(), pk = P[pid] || { id: pid }, l2 = W7.links[pid] || (pk.link ? { token: pk.link, account_id: pk.accountId } : null);
        var resume = again.hasAttribute('data-w7resume'), a2 = resume ? accPick() : null;
        var row = again.closest('.ccs-row'), old = row.querySelector('[data-w7box]'); if (old) old.remove();
        if (l2) again.parentNode.insertAdjacentHTML('afterend', msgBox(w7Msg(Object.assign({ toolName: pk.tool }, pk), l2.token, resume && a2 ? a2.id : l2.account_id, resume), linkUrl(l2.token) + '&zip=1', arName(pk)));
        return; }
    });
  }
  function simple(el) {
    forgetOld(); releaseLost();
    var C = H(), esc = C.esc, rows = simpleTools(), D = C.D;
    var nNew = rows.filter(function (x) { return x.st.fresh.length && x.t.code !== MIX; }).length, nWait = rows.reduce(function (a, x) { return a + x.st.open.length; }, 0);
    var ver = (D.packages || []).filter(function (p) { return p.state === 'verified'; }), verItems = ver.reduce(function (a, p) { return a + (p.items || []).length; }, 0);
    el.innerHTML = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px">' + C.kpi(nNew, '🆕 خطط فيها شغل جديد', 'كلّ وحدة ملف ⇐ محادثة جديدة') + C.kpi(nWait, '⏳ ناطرة نتيجتها', 'نزّلتها وما رجّعت ZIP') + C.kpi(verItems, '✅ انعمل وانتحقّق', ver.length + ' حزمة') + '</div>' +
      '<ol class="note" style="margin:10px 0;padding-inline-start:20px;line-height:1.9"><li>اختار الحساب من <b>👤 الحسابات</b> ⇐ <b>📋 جهّز رسالة + رابط</b> من خطّة تحت ⇐ <b>📋 انسخ الرسالة</b>.</li><li>claude.ai أو ChatGPT ⇐ <b>محادثة جديدة</b> ⇐ الصق الرسالة (فيها الرابط والملف المباشر واسم الحساب).</li><li>إذا كتبلك <b>GMT-QUESTIONS</b> ⇐ الصقها بـ<b>❓ أسئلة العامل</b> ⇐ الجواب بيطلع للنسخ.</li><li>وقف بالحدّ؟ <b>⛔ وقف بالحدّ</b> ⇐ <b>↪️ كمّل بحساب تاني</b> بيعطيك رسالة لحساب فاضي.</li><li>لمّا يعطيك ZIP النتيجة ⇐ <b>⬆️ ارفع نتيجتها</b> على بطاقتها.</li></ol>' +
      '<div class="row" style="margin:6px 0 4px"><label class="btn red" style="cursor:pointer;font-size:16px">⬆️ ارفع النتيجة (ZIP)<input type="file" data-sup multiple accept=".zip,.html,.js,.json,.md,.css" hidden></label></div><div class="note" style="margin:0 0 6px">📌 ارفع هون بس — ما في داعي تبعته بالمحادثة كمان: الجلسة بتسحبه أوّل كلّ دور، والاختبار بينشغّل بمتصفّح حقيقي قبل الدمج.</div><div class="ccs-box" data-ccs-upbox></div>' +
      '<div data-ccs-w7 style="margin:8px 0"></div><div class="li" data-ccs-recv style="margin:8px 0"></div>' + (rows.length ? rows.map(simpleRow).join('') : '<div class="note" style="margin-top:10px">✔ ما في شغل جديد لكلاود العادي هلّق.</div>') +
      (ver.length ? '<details class="li" style="margin-top:10px"><summary><b>✅ إنجازات كلاود العادي</b> · ' + ver.length + ' حزمة · ' + verItems + ' بند</summary>' + ver.slice().sort(function (a, b) { return (b.at || '').localeCompare(a.at || ''); }).map(function (p) { return '<div class="note">' + esc(C.ago(p.at)) + ' · ' + esc((p.plan && p.plan.name) || p.plan || '') + ' · ' + (p.items || []).map(C.idLink).join(' ') + '</div>'; }).join('') + '</details>' : '');
    recvStatus(el);
    w7Panel(el);
    if (!el._w7) { el._w7 = 1; w7Bind(el, function () { simple(el); }); }
    if (Date.now() - W7.at > 15000) w7Load().then(function () { simple(el); });
    function dl(code, btn) {
      var t = toolOf(code), st = code === MIX ? mixState() : planState(code), ids = st.fresh;
      if (!ids.length) return Promise.reject(new Error('ما في بنود جديدة بهالخطّة'));
      var S = { scope: 'plan', key: 'P-' + code, title: t.name, ids: ids, t: t };
      if (btn) { btn.disabled = true; btn.textContent = '⏳ عم جهّز…'; }
      var pk;
      return wsData(code).catch(function () {}).then(function () { pk = buildPkg(S); return freshness(pk); }).then(function (F) {
        return zipPkg(pk, F).then(function (z) {
          var T = texts(pk);
          var acc = accPick(); if (acc) pk.account = accName(acc.id);
          var zz0;
          return loadZip().then(function (Z) { return Z.loadAsync(z.blob); }).then(function (zz) { zz0 = zz; zz.file('00_ابدأ_هون.md', startHere(pk, T)); return zz.generateAsync({ type: 'blob' }); }).then(function (blob) {
            var nm = arName(pk), srvNm = 'GMT_' + code + '_' + pk.created.slice(0, 16).replace(/[:T]/g, '-') + '.zip';   // اسم السيرفر لاتيني (ترويسة التنزيل ما بتقبل عربي)
            putZip(pk.id, blob, nm);
            /* (seq A1754) رابط + رسالة للنسخ بدل التنزيل؛ إذا فشل الرابط ⇐ تنزيل عادي متل قبل */
            return w7Publish(pk, zz0, blob, srvNm, acc && acc.id).then(function (tok) { W7.show = pk.id; return { link: tok }; }, function () { download(blob, nm); return {}; }).then(function (lk) {
              upsert(pk, { state: 'external', updated: new Date().toISOString(), downloaded: new Date().toISOString(), size: blob.size, files: pk.allowed, fresh: F.ok, manifest: z.man, link: lk.link || null, accountId: acc ? acc.id : null, account: pk.account || null }, { ev: lk.link ? 'link' : 'download', fresh: F.ok, simple: 1, account: acc ? acc.id : null });
            });
          });
        });
      });
    }
    el.onclick = function (e) {
      var dp = e.target.closest('[data-sdrop]');
      if (dp) { var did = dp.getAttribute('data-sdrop'), all = load(); if (!all[did]) return;
        var go = function () { all = load(); if (!all[did]) return; all[did].state = 'superseded'; all[did].updated = new Date().toISOString();
          (all[did].history = all[did].history || []).push({ ev: 'dropped_by_owner', at: all[did].updated }); save(all); simple(el); };
        var U = global.GMTUndoCore && GMTUndoCore.offer ? GMTUndoCore : null, was = all[did].state, its = all[did].items || [];
        if (U) { go(); U.offer('cc-ext', { label: 'بنودها (' + its.length + ') رجعت «جاهز للتنفيذ»', undo: function () {   /* (SH-F08) */
          var o = load(), p = o[did]; if (!p || p.state !== 'superseded') throw new Error('الحزمة تغيّرت بالأثناء');
          if (Object.keys(o).some(function (k) { return k !== did && ['ready', 'rejected', 'superseded'].indexOf(o[k].state) < 0 && (o[k].created || '') > (p.updated || '') && (o[k].items || []).some(function (i) { return its.indexOf(i) >= 0; }); })) throw new Error('بند منها نزل بحزمة جديدة');
          p.state = was; p.updated = new Date().toISOString(); (p.history = p.history || []).push({ ev: 'drop_undone', at: p.updated }); save(o); simple(el);
        } }); }
        else if (global.GMTAsk && GMTAsk.confirm) GMTAsk.confirm('بنودها (' + (all[did].items || []).length + ') بترجع «جاهز للتنفيذ» وبتقدر تنزّلها بمحادثة جديدة.', { title: '⛔ ما رح اشتغلها', okText: 'إيه، رجّعها' }).then(function (ok) { if (ok) go(); });
        else go();
        return; }
      var rd = e.target.closest('[data-sredl]');
      if (rd) { var pid = rd.getAttribute('data-sredl'), po = load()[pid]; if (!po) return; rd.disabled = true; rd.textContent = '⏳ عم جهّز…';
        redownload(po).then(function (how) { rd.disabled = false; rd.textContent = how === 'same' ? '✅ نزل نفس الملف مرّة أخرى' : '✅ نزل مرّة أخرى بنفس الرقم والبنود'; setTimeout(function () { simple(el); }, 2000); },
          function (er) { rd.disabled = false; rd.textContent = '⬇️ تنزيل مرّة أخرى (نفس الملف)'; if (global.GMTAsk) GMTAsk.alert('ما قدرت نزّله: ' + (er && er.message || er)); }); return; }
      var b = e.target.closest('[data-sdl]');
      if (b) { var row = b.closest('.ccs-row'); dl(row.dataset.code, b).then(function () { simple(el); }, function (er) { b.disabled = false; b.textContent = '⬇️ نزّل ملف جديد'; if (global.GMTAsk) GMTAsk.alert('ما قدرت جهّز الملف: ' + (er && er.message || er)); }); }
    };
    el.onchange = function (e) {
      var inp = e.target.closest('[data-sup]'); if (!inp) return;
      var rowEl = inp.closest('.ccs-row'), box = (rowEl && rowEl.querySelector('[data-ccs-upbox]')) || el.querySelector('[data-ccs-upbox]'), P = load(), fl2 = Array.prototype.slice.call(inp.files);
      intake(fl2, null, box).then(function (r) {
        if (!r) return;
        var id = r.man.package, prev = P[id] || { id: id, scope: r.man.scope, key: r.man.scope, tool: r.man.tool || (String(id).match(/-(?:P|D|I)-([A-Z]{2,6})-/) || [])[1] || '', items: r.man.items || [], created: r.man.created };
        shipDelivery(fl2, r.man, prev.tool, box).then(function () { RECV_AT = 0; setTimeout(function () { recvStatus(el); }, 600); });
        drawIntake(box, r, function (d, txt) {
          upsert(prev, { state: d[0], updated: new Date().toISOString(), deliveries: (prev.deliveries || []).concat([{ at: new Date().toISOString(), decision: d[1], files: r.rep.ok, report: txt }]) }, { ev: 'upload', decision: d[1], simple: 1 });
        });
        inp.value = '';
      });
    };
  }

  global.CCX = { panel: panel, bind: bind, board: board, simple: simple, planState: planState, scopes: scopes, buildPkg: buildPkg, freshness: freshness, zipPkg: zipPkg, intake: intake, decide: decide, drawIntake: drawIntake,
    load: load, shipDelivery: shipDelivery, redownload: redownload, getZip: getZip, STATES: STATES, texts: texts, readFiles: readFiles, loadZip: loadZip, gitBlob: gitBlob, wsData: wsData };
})(window);
