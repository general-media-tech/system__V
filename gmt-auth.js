/* ═══════════════════════════════════════════════════════════════════════════
   gmt-auth.js — مصدرٌ واحد لكل كلمات سرّ النظام
   ───────────────────────────────────────────────────────────────────────────
   طلب المالك (2026-09-27):
     «في الواجهة الرئيسية اعمل لي شيء… فيه كل كلمات السرّ بحسن بغيّرها **كلّها
      بدون استثناء**… مبدئياً كلمات السرّ السيادية وكلمة سرّ كل شيء خطّها 0000،
      بعدين أنا من هي الأداة بحسن بغيّرها».

   🔴 العطل الذي كشفه بناء هذه الوحدة — وهو أخطر ممّا طُلب إصلاحه:
      كان في النظام **مساران منفصلان** لكلمة السرّ السيادية:
        · `admin_sovereign.html` يحفظ `localStorage['gmt_pw_sovereign']`
        · و`inventory.html` و`purchase.html` و`gmt-staff.js` تقارن بـ
          `window.GMT_SOVEREIGN_PW || 'gmt-sovereign'`
      و`GMT_SOVEREIGN_PW` **لا يضبطها أي سطر في المشروع كلّه**.
      ⇒ فمن يغيّر كلمة السرّ من أداة السيادة يظنّ أنّه غيّرها، بينما فكّ ختم
        الجرد وفكّ ختم المشتريات يقبلان `gmt-sovereign` كما هي — وهي مكتوبة
        نصّاً في ملفّات منشورة على الإنترنت. أي أنّ أخطر الأزرار كان محروساً
        بكلمة يعرفها كل من فتح الشيفرة، **وتغييرها لا يفعل شيئاً**.
      هذه الوحدة تُلغي المسار الثاني: كل فحص يمرّ من هنا.

   أين تُحفَظ؟
     · **القاعدة** (`gmt_settings`) ⇒ تسري على كل الأجهزة. هي الافتراضي.
     · **الجهاز** (`localStorage`) ⇒ تسري على هذا الجهاز وحده، وتتقدّم على
       القاعدة. تبقى للتوافق مع ما هو محفوظ عندك الآن فلا ينكسر شيء اليوم.

   ⚠️ صراحةً في حدود الحماية — لأنّ الوهم أخطر من الضعف المعروف:
     هذه كلمات **واجهة** لا حراسة قاعدة. الصفحات تتّصل بمفتاح `anon` العام،
     ومن يفتح أدوات المطوّر يستطيع تجاوز أي فحص في المتصفّح. الحماية الحقيقية
     الوحيدة هي سياسات RLS في Supabase. فهذه تمنع الخطأ العابر وسوء الاستعمال
     اليومي — لا مهاجماً يعرف ما يفعل.
     ولذلك نحفظ **بصمة** (SHA-256 مع مِلح ثابت) لا النصّ الصريح حيثما أمكن:
     فمن يقرأ الجدول لا يقرأ كلمة السرّ جاهزة.
   ═══════════════════════════════════════════════════════════════════════════ */
(function (global) {
    'use strict';

    var SALT = 'gmt::2026::auth';
    var CACHE_KEY = 'gmt_auth_cache_v1';
    var TTL = 5 * 60 * 1000;

    /* الأنواع المعروفة. `local` = مفتاح localStorage القديم (توافق)،
       `db` = مفتاح gmt_settings، `legacy` = ما كان مكتوباً في الشيفرة. */
    /* ═══════════════════════════════════════════════════════════════════════
       🔑 الكلمة الافتراضية — مصدرُ حقيقةٍ واحد (قرار المالك ت٤ · 2026-10-03)

       نصُّه: «أداة واحدة تحكم الكل — والقيمة قرارك» ثمّ «وخلّيها الكلمة **2003**».
       وقبله كان قد قال «مبدئياً كلمات السر… خطّها 0000»، وقال أيضاً «أدمن واحد
       … وكلمة المرور هي 2003». فحَسَم التضارب بنفسه: **2003**.

       ولماذا ثابتٌ واحد لا رقمٌ مكتوبٌ في كل موضع؟ لأنّ `0000` كانت مكتوبةً
       نصّاً في **ستّة** مواضع على الأقلّ (هذا الملفّ · أدمن الكفالات · الأدمن
       السيادي · gmt-staff · صفحة الأمان …)، فتغييرُها كان يعني تتبّعَ ستّة
       ملفّات ونسيانَ أحدها — ونسيانُ موضعٍ واحد في كلمة سرٍّ يعني بقاءَ بابٍ
       مفتوح. الآن الرقم في مكانٍ واحد، وكلُّ موضعٍ يقرؤه من `GMTAuth.DEFAULT`.

       ⚠️ و`0000` **لم تبقَ مقبولة**: لو أبقيتُها «للتوافق» لكان القرار بلا معنى —
       من يعرف 0000 يدخل كما كان. ومن ضبط كلمةً خاصّةً له (محلّياً أو في
       `gmt_settings`) فكلمتُه تعمل كما هي؛ المتغيّر هو **الافتراضيّ** وحده.
       ═══════════════════════════════════════════════════════════════════════ */
    var DEFAULT_PW = '2003';

    /* الأنواع المعروفة. `local` = مفتاح localStorage القديم (توافق)،
       `db` = مفتاح gmt_settings، `legacy` = الافتراضيّ حتى يضبطه المالك. */
    var KINDS = {
        /* ⚠️ `gmt-sovereign` أُزيلت من المقبول (2026-09-27): كانت مكتوبة نصّاً في
           ملفّات منشورة على الإنترنت ⇒ فكُّ الأختام مفتوحٌ لمن قرأ الشيفرة.
           و`0000` أُزيلت بدورها (2026-10-03 · ت٤) للسبب نفسه: صارت معروفة. */
        sovereign: { label: 'السيادية (فكّ الأختام · العمليات الخطرة)', local: 'gmt_pw_sovereign', db: 'pw_sovereign', legacy: [DEFAULT_PW] },
        store:     { label: 'إدارة المتجر الإلكتروني',                  local: 'gmt_pw_store',     db: 'pw_store',     legacy: [DEFAULT_PW] },
        warranty:  { label: 'إدارة الكفالات',                           local: 'gmt_pw_warranty',  db: 'pw_warranty',  legacy: [DEFAULT_PW] },
        pos:       { label: 'أدمن نقاط البيع',                          local: 'gmt_pw_pos',       db: 'admin_password', legacy: [DEFAULT_PW] },
        purchase:  { label: 'المشتريات — فكّ ختم فاتورة',               local: 'gmt_pw_purchase',  db: 'pw_purchase',  legacy: [DEFAULT_PW] },
        backup:    { label: 'النسخ الاحتياطي والاستعادة',               local: 'gmt_pw_backup',    db: 'pw_backup',    legacy: [DEFAULT_PW] }
    };

    var _mem = null;         // { key: value } من القاعدة
    var _loadedAt = 0;

    function db() {
        try {
            if (global.GMT_DB && global.GMT_DB.MAIN) return global.GMT_DB.MAIN;
        } catch (e) {}
        return null;
    }

    async function sha(text) {
        try {
            if (!global.crypto || !global.crypto.subtle) return null;
            var buf = new TextEncoder().encode(SALT + '|' + text);
            var h = await global.crypto.subtle.digest('SHA-256', buf);
            return Array.prototype.map.call(new Uint8Array(h), function (b) {
                return ('0' + b.toString(16)).slice(-2);
            }).join('');
        } catch (e) { return null; }
    }

    /* قراءة جدول الإعدادات — بصمت عند الفشل: صفحةٌ بلا شبكة يجب أن تبقى
       قابلة للاستعمال بكلمة الجهاز، لا أن تتعطّل. */
    async function load(force) {
        if (!force && _mem && (Date.now() - _loadedAt) < TTL) return _mem;
        try {
            var raw = localStorage.getItem(CACHE_KEY);
            if (!force && raw) {
                var c = JSON.parse(raw);
                if (c && (Date.now() - c.at) < TTL) { _mem = c.v; _loadedAt = c.at; return _mem; }
            }
        } catch (e) {}
        var d = db();
        if (!d) { _mem = _mem || {}; return _mem; }
        try {
            var r = await fetch(d.url + '/rest/v1/gmt_settings?select=key,value&key=not.like.cc_claim*', {
                headers: { apikey: d.key, Authorization: 'Bearer ' + d.key }
            });
            if (!r.ok) throw new Error('HTTP ' + r.status);
            var rows = await r.json();
            var map = {};
            (rows || []).forEach(function (x) { map[x.key] = x.value; });
            _mem = map; _loadedAt = Date.now();
            try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: _loadedAt, v: map })); } catch (e) {}
        } catch (e) {
            /* ⚠️ نُسجّل وقت المحاولة **حتى عند الفشل**. بلا ذلك يبقى _loadedAt
               صفراً فيُعاد النداء على الشبكة في كل فحص — ومع ستّ كلمات سرّ صار
               عرض الأداة يأخذ ثوانيَ بلا إنترنت، ويُغرق الصفحة بطلبات فاشلة.
               نُقصّر مهلة إعادة المحاولة إلى 20 ثانية بدل التعطيل الكامل. */
            _mem = _mem || {};
            _loadedAt = Date.now() - TTL + 20000;
        }
        return _mem;
    }

    /* هل يطابق ما كتبه المستخدم؟ نقبل ثلاث صيغ للتخزين:
         ① بصمة  sha256:<hex>      ② نصّ صريح (قديم)     ③ مفتاح الجهاز
       والقديمة (legacy) تبقى مقبولة **حتى تُضبط كلمة فعلية**، وإلّا انقلب
       النظام كلّه مقفولاً في وجه صاحبه لحظة نشر هذا الملفّ. */
    /* ══ (TASK-B0522 · المالك seq 857 «شغّل الأمان») التحقّق على الخادم ══
       بصمات كلمات السرّ (الأنواع · حسابات الأدمن · تذكّر الأجهزة) لم تعد تُقرأ في المتصفّح: الدالّة `gmt-admin` تقرؤها بمفتاح الخادم وتردّ
       «صحيح/خطأ» ورمز جلسةٍ موقَّعاً (١٢ ساعة) للأدمن الداخل — والجدول يمنع قراءتها وكتابتها بالمفتاح العامّ. الصيغ كما كانت ⇒ لا كلمة ولا جهاز تغيّر. */
    var TOK = 'gmt_adm_tok';
    function token() { try { return sessionStorage.getItem(TOK) || ''; } catch (e) { return ''; } }
    function setSess(t) { try { if (t) { sessionStorage.setItem('gmt_adm_sess', t); sessionStorage.setItem('gmt_adm_at', String(Date.now())); } else { sessionStorage.removeItem('gmt_adm_sess'); sessionStorage.removeItem('gmt_adm_at'); } } catch (e) {} }   /* (TASK-B0523) جلسة الخادم للأدمن */
    function setToken(t) { try { if (t) sessionStorage.setItem(TOK, t); else sessionStorage.removeItem(TOK); } catch (e) {} }
    /* (سجلّ الأخطاء: gmt-admin ×١٠) هالطلبات فحص/دخول: ما بيضيع فيها شي، والمستخدم بيشوف «الإنترنت ضعيف» أو بتنعاد لحالها ⇒ انقطاع النت
       فيها تحذير مو «خطأ حرج». أيّ ردّ خطأ من الخادم بيضلّ حرج، وإذا الموقع بيردّ والخادم لأ ⇒ حرج. باقي الطلبات (حفظ/حذف) متل ما كانت. */
    var NOLOSS = { check: 1, isdefault: 1, login: 1, dev_restore: 1, list: 1 }, _vAt = 0;
    function timed(f, url, init, ms) {
        var c = new AbortController(), t = setTimeout(function () { c.abort(); }, ms);
        return f(url, Object.assign({}, init, { signal: c.signal })).finally(function () { clearTimeout(t); });
    }
    /* الموقع بيردّ قبل وبعد، والخادم ساكت مرّتين ⇒ العطل عند الخادم */
    async function serverDown(f, url, init) {
        var site = function (n) { return timed(f, 'favicon.ico?net=' + Date.now() + n, { method: 'HEAD', cache: 'no-store' }, 4000); };
        await new Promise(function (z) { setTimeout(z, 5000); });   /* تعثّر لحظي بيمرق، وما منزاحم إعادة المستخدم */
        try { await site(1); } catch (e) { return false; }
        for (var i = 0; i < 2; i++) { try { await timed(f, url, Object.assign({}, init, { body: JSON.stringify({ a: 'isdefault', kind: 'sovereign' }) }), 10000); return false; } catch (e) {} }
        try { await site(2); return true; } catch (e) { return false; }
    }
    async function post(url, init, a) {
        var f = global.__gmtRealFetch, B = global.GMTBug;
        if (!NOLOSS[a] || !f || !B || !B.add) return fetch(url, init);
        var t0 = Date.now(), r, line = 'POST ' + url;
        try { r = await timed(f, url, init, 20000); }
        catch (e) {
            if (global.navigator && navigator.onLine === false) throw e;
            /* النصّ غير نصّ «POST …» العام: وإلّا حفظ ضايع بنفس الدقيقة بينعدّ تكرار لهالتحذير وبيختفي */
            B.add('warn', 'شبكة', 'دخول/تحقّق ما وصل (' + a + ')', line + ' · ' + (e && e.name === 'AbortError' ? 'مهلة ٢٠ ثانية' : (e && e.message) || ''));
            if (Date.now() - _vAt > 600e3) { _vAt = Date.now(); serverDown(f, url, init).then(function (d) { if (d) B.add('crit', 'خادم الإدارة لا يردّ', 'الموقع بيردّ من هالجهاز وخادم الدخول لأ', line); else _vAt = 0; }); }
            throw e;
        }
        if (Date.now() - t0 > 8000) B.add('warn', 'بطء', 'الطلب استغرق ' + ((Date.now() - t0) / 1000).toFixed(1) + ' ثانية', line);
        if (!r.ok) {
            var b = ''; try { b = (await r.clone().text()).slice(0, 300); } catch (e) {}
            if (r.status === 401 && /"error"\s*:\s*"auth"/.test(b)) B.add('warn', 'جلسة الإدارة انتهت', 'ادخل الإدارة من جديد (الجلسة ١٢ ساعة)', line);
            else B.add('crit', 'HTTP ' + r.status, b || line, line + '\n' + b);
        }
        return r;
    }
    /* (CRIT-F60 · «نفس عملية الكتابة تكرّرت خلال ثانيتين» بالرئيسية ×٣١) فحص الكلمة الافتراضيّة وتذكّر الجهاز كانوا ينطلبوا من مكانين
       بنفس اللحظة (فتح الصفحة + تجديد الجلسة) ⇒ طلب واحد بيتشاركوه، وجوابه بيضلّ ٣ ثواني. الفاشل ما بينحفظ. الحفظ والدخول ما تغيّروا. */
    var SHARE = { isdefault: 1, dev_restore: 1 }, _shared = {};
    function srv(body) {
        if (!body || !SHARE[body.a]) return srv0(body);
        var k = JSON.stringify(body); if (_shared[k]) return _shared[k];
        var p = _shared[k] = srv0(body), drop = function () { if (_shared[k] === p) delete _shared[k]; };
        p.then(function () { setTimeout(drop, 3000); }, drop);
        return p;
    }
    async function srv0(body) {
        var d = db(); if (!d) throw new Error('إعدادات القاعدة غير متاحة');
        var r;
        try { r = await post(d.url + '/functions/v1/gmt-admin', { method: 'POST', cache: 'no-store',
            headers: { apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, body.a); }
        catch (e) { throw new Error('الإنترنت ضعيف أو مقطوع — جرّب مرّة تانية'); }   /* (HOME-F22) كانت «Failed to fetch» بالإنكليزي */
        var j = null; try { j = await r.json(); } catch (e) {}
        if (r.status === 401 || (j && j.error === 'auth')) { setToken(''); setSess(''); throw new Error('انتهت جلسة الإدارة — ادخل الإدارة من جديد'); }   /* (B1245) الرمز المنتهي بينمسح ⇐ الطلب الجاي بيطلب الدخول بدل ما يرجع يفشل */
        if (r.status === 402) throw new Error('القاعدة متوقّفة مؤقّتاً من مزوّد الخدمة (تجاوز حدّ الاستخدام) — الإدارة عم تحلّها');   /* (seq B1634) */
        if (!r.ok || !j) throw new Error('تعذّر الاتصال بالخادم (HTTP ' + r.status + ')');
        return j;
    }
    async function needToken() { var t = token(); if (!t) throw new Error('ادخل الإدارة باسمك وكلمة سرّك أوّلاً (جلسةٌ جديدة)'); return t; }

    /* هل يطابق ما كتبه المستخدم؟ كلمةٌ محلّيّة على الجهاز تتقدّم (كما كانت) · وإلّا الخادم يقارن بالبصمة المحفوظة أو الافتراضيّة.
       بلا شبكة ⇒ لا قبول (الفشل مغلق — كان يقبل الافتراضيّة بلا شبكة) */
    async function check(kind, input) {
        var k = KINDS[kind];
        if (!k) return false;
        var pw = String(input === null || input === undefined ? '' : input);
        var loc = null;
        try { loc = localStorage.getItem(k.local); } catch (e) {}
        if (loc) return pw === loc;
        try { var r = await srv({ a: 'check', kind: kind, pw: pw }); return !!(r && r.valid); } catch (e) { return false; }
    }

    /* هل ما زالت الكلمة هي الافتراضية؟ — لتنبيهه في الأداة */
    async function isDefault(kind) {
        var k = KINDS[kind];
        if (!k) return false;
        try { if (localStorage.getItem(k.local)) return false; } catch (e) {}
        try { var r = await srv({ a: 'isdefault', kind: kind }); return !!(r && r.isDefault); } catch (e) { return false; }
    }

    async function setDb(kind, value) {
        var k = KINDS[kind];
        if (!k) throw new Error('نوع غير معروف: ' + kind);
        var r = await srv({ a: 'setkind', kind: kind, pw: String(value || ''), token: await needToken() });
        if (!r.ok) throw new Error(r.error === 'bad' ? 'كلمة السرّ قصيرة (٤ أحرف على الأقلّ)' : 'تعذّر الحفظ');
        /* كلمةٌ على الجهاز تتقدّم على القاعدة، فلو بقيت قديمةً لظنّ أنّ الحفظ لم يُجدِ — نُزيلها كي تسري الجديدة فعلاً */
        try { localStorage.removeItem(k.local); } catch (e) {}
        return true;
    }

    function setLocal(kind, value) {
        var k = KINDS[kind];
        if (!k) return false;
        try {
            if (value) localStorage.setItem(k.local, value);
            else localStorage.removeItem(k.local);
            return true;
        } catch (e) { return false; }
    }

    /* (المالك seq B1048 «ما في كلّ شوي يطلب كلمة سرّ سيادية … نلغي هذول الصلاحيات ويصير صلاحيات المستخدم للحساب»)
       أدمنٌ دخل بحسابه هذه الجلسة (كلمة سرّه هو ⇒ رمزٌ موقَّع من الخادم باسمه وصلاحيته) لا يُسأل كلمةً سيادية لكلّ عملية:
       صلاحيته من حسابه، والعملية تُسجَّل باسمه في سجلّ العمليات. غير الأدمن يُسأل كما كان. */
    function accountAdmin() {
        try {
            if (sessionStorage.getItem('gmt_admin_mode') !== '1') return '';
            var t = token(); if (!t) return '';
            var parts = t.split('.'); if (parts.length !== 3) return '';
            if (!(Number(parts[1]) > Date.now())) return '';
            return decodeURIComponent(escape(atob(parts[0]))) || '';
        } catch (e) { return ''; }
    }
    function logAccountPass(kind, title) {
        try { var who = accountAdmin(); var e = { action: 'account_pass', entity: kind, entityName: String(title || kind).replace(/\s+/g, ' ').slice(0, 140), actor: 'الأدمن ' + who };
            if (global.GMTOpLog) global.GMTOpLog.log(e); else global.addEventListener('gmt:oplog-ready', function () { try { global.GMTOpLog.log(e); } catch (x) {} }, { once: true }); } catch (e2) {}
    }
    /* للمواضع التي تكتب نافذتها بنفسها: أدمن الحساب ⇒ مرور مسجَّل · غيره ⇒ النافذة كما هي */
    async function gate(kind, title) {
        if (accountAdmin()) { logAccountPass(kind, title); return true; }
        return ask(kind, title);
    }
    /* نافذة سؤال موحّدة — كي لا تبقى كل صفحة تكتب prompt برسالتها الخاصّة */
    async function ask(kind, title) {
        if (accountAdmin()) { logAccountPass(kind, title); return true; }   /* (seq B1048) */
        var k = KINDS[kind] || { label: kind };
        /* 🎨 (2026-10-03 · طلبك ١٦١) كانت `prompt()` و`alert()` من المتصفّح —
           وهي **أكثرُ نافذةٍ يراها الموظّف يومياً** لأنّ كل عمليةٍ محميّة تمرّ
           بها. صارت نافذةَ النظام بحقل كلمة سرّ مُقنَّع (`type=password`)
           بدل نصٍّ مكشوفٍ أمام من يقف بجانب الكاشير. */
        var pw;
        if (global.GMTAsk) {
            pw = await global.GMTAsk.prompt(k.label, {
                title: title || '🔒 مطلوب كلمة السرّ',
                inputType: 'password', placeholder: '••••',
                icon: 'danger', okText: 'دخول'
            });
        } else {
            pw = global.prompt((title || '🔒 مطلوب كلمة السرّ') + '\n(' + k.label + ')');
        }
        if (pw === null) return false;
        var ok = await check(kind, pw);
        if (!ok) {
            if (global.GMTAsk) await global.GMTAsk.alert('كلمة السرّ غير صحيحة.', { title: '⛔ رُفض', icon: 'danger' });
            else { try { global.alert('⛔ كلمة سر غير صحيحة.'); } catch (e) {} }
        }
        return ok;
    }


    /* ═══════════════════════════════════════════════════════════════════════
       👤 حسابات الأدمن بأسماء (قرار المالك ١٠ ت١: «حسابات» — الحساب الحالي «محمد خير»)

       الجذر: «دخول الإدارة» كان كلمةً سرّيةً مشتركة (السيادية) ⇒ لا يُعرف من دخل، ولا يمكن أكثر من أدمن،
       ولا «تمّ بواسطة الأدمن الفلاني». ملاحظاتك (٨ ت١): «اسم المستخدم محمد خير وكلمة السر … فيدخل لصلاحيات
       إدارية، والباقي ينشئ حساباً ويخضع للمراجعة».

       التصميم (بلا SQL جديد):
         · الحسابات في `gmt_settings` بالمفتاح `admin_accounts` — مصفوفة JSON: {n الاسم · k اسمٌ مطبَّع ·
           s مِلح عشوائي لكل حساب · i عدد الدورات · h بصمة PBKDF2-SHA256}. لا نصَّ صريحاً ولا كلمة في الكود.
         · أوّل مرّة (لا حسابات): الكلمة **السيادية الحالية** تُنشئ أوّل حساب بالاسم الذي يكتبه صاحبها —
           لا نبذر كلمةً في الشيفرة المنشورة. وبعدها لا تفتح السيادية وضع الإدارة (تبقى لعمليات الأختام فقط).
         · الشبكة: إن تعذّرت قراءة الحسابات **لا** نُنشئ ولا نُدخل (الفشل مغلق) — خلاف «لا حسابات» الحقيقي.
         · الجلسة: `GMTRole.grant(name)` ⇒ sessionStorage؛ والاسم يُكتب على الفواتير/الإجراءات.

       ⚠️ صراحةً: هذه حمايةُ واجهة. الجدول مقروءٌ بالمفتاح العام، وكلمةٌ من ٤ أرقام تُكسَر بالتخمين في ثوانٍ
          مهما كانت الخوارزمية (١٠٠٠٠ احتمال فقط). كلمةٌ من ٨ أحرف+ تغيّر الحساب كلّياً. الحماية الحقيقية RLS.
       ═══════════════════════════════════════════════════════════════════════ */
    var ADMIN_KEY = 'admin_accounts';
    var ADMIN_ITERS = 120000;
    var FAIL_KEY = 'gmt_admin_fails';

    function normName(x) {
        return String(x == null ? '' : x).normalize('NFKC').replace(/[ً-ٟـ]/g, '')
            .replace(/\s+/g, '').toLowerCase();       /* بلا مسافات كلّها: نموذج الدخول العادي يحذفها من اسم المستخدم (cleanUser) فيجب أن يتطابقا */
    }
    function toHex(u8) { return Array.prototype.map.call(u8, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
    function fromHex(h) { var a = new Uint8Array(h.length / 2); for (var i = 0; i < a.length; i++) a[i] = parseInt(h.substr(i * 2, 2), 16); return a; }
    async function pbkdf2(pw, saltHex, iters) {
        if (!global.crypto || !global.crypto.subtle) throw new Error('المتصفّح لا يدعم التشفير — افتح النظام عبر https');
        var key = await global.crypto.subtle.importKey('raw', new TextEncoder().encode(String(pw)), 'PBKDF2', false, ['deriveBits']);
        var bits = await global.crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations: iters }, key, 256);
        return toHex(new Uint8Array(bits));
    }
    async function makeAccount(name, pw, by) {
        var salt = toHex(global.crypto.getRandomValues(new Uint8Array(16)));
        return { n: String(name).trim(), k: normName(name), s: salt, i: ADMIN_ITERS, h: await pbkdf2(pw, salt, ADMIN_ITERS), at: new Date().toISOString(), by: by || '' };
    }
    /* ثابتُ الزمن قدر الإمكان */
    function same(a, b) { if (a.length !== b.length) return false; var d = 0; for (var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

    function restHeaders(d, extra) {
        return Object.assign({ apikey: d.key, Authorization: 'Bearer ' + d.key, 'Content-Type': 'application/json' }, extra || {});
    }
    async function verify(acc, pw) {
        try { return same(await pbkdf2(pw, acc.s, acc.i || ADMIN_ITERS), String(acc.h)); } catch (e) { return false; }
    }

    /* تأخيرٌ تصاعديّ على التخمين — على الواجهة فقط (سقفٌ للاستعمال العاديّ لا للمهاجم) */
    function lockLeft() {
        try { var o = JSON.parse(sessionStorage.getItem(FAIL_KEY) || 'null'); if (o && o.until > Date.now()) return Math.ceil((o.until - Date.now()) / 1000); } catch (e) {}
        return 0;
    }
    function failed() {
        try {
            var o = JSON.parse(sessionStorage.getItem(FAIL_KEY) || 'null') || { n: 0, until: 0 };
            o.n++; if (o.n >= 4) o.until = Date.now() + Math.min(60000, 2000 * Math.pow(2, o.n - 4));
            sessionStorage.setItem(FAIL_KEY, JSON.stringify(o));
        } catch (e) {}
    }
    function okReset() { try { sessionStorage.removeItem(FAIL_KEY); } catch (e) {} }

    function badName(n) {
        n = String(n || '').trim();
        if (n.length < 2) return 'اكتب اسم المستخدم (حرفان على الأقل)';
        if (n.length > 40) return 'اسم المستخدم طويل (٤٠ حرفاً كحدّ أقصى)';
        return '';
    }

    /* حدثٌ في سجلّ العمليات (إن كانت الوحدة محمَّلة، وإلّا ننتظر جاهزيّتها) — لا يعطّل الدخول أبداً */
    function auditEvent(action, name, throttled) {
        var e = { action: action, entity: 'admin_accounts', entityName: name };
        if (action === 'admin_login' || (action === 'admin_add' && /أوّل حساب/.test(name))) e.actor = 'الأدمن ' + String(name).replace(/ \(أوّل حساب\)$/, '');
        function go() { try { if (throttled) global.GMTOpLog.logThrottled('adminfail', e, 30000); else global.GMTOpLog.log(e); } catch (x) {} }
        try {
            if (global.GMTOpLog) go();
            else global.addEventListener('gmt:oplog-ready', go, { once: true });
        } catch (x) {}
    }

    /* الدخول: bootstrap=true فقط من نافذة «دخول الإدارة» (لا من نموذج الدخول العادي) — التحقّق على الخادم (TASK-B0522) */
    async function adminCheck(name, pw, bootstrap) {
        var e0 = badName(name); if (e0) return { error: e0 };
        pw = String(pw == null ? '' : pw); if (!pw) return { error: 'اكتب كلمة السرّ' };
        var wait = lockLeft(); if (wait) return { error: 'محاولات كثيرة — انتظر ' + wait + ' ثانية ثمّ أعد المحاولة', field: 'pw' };
        var r;
        try { r = await srv({ a: 'login', name: String(name).trim(), pw: pw, bootstrap: !!bootstrap }); } catch (e) { return { net: true, error: (e && e.message) || 'تعذّر الاتصال بالقاعدة' }; }
        if (r.none && !bootstrap) return { ok: false, none: true };
        if (!r.valid) {
            failed();
            if (r.none) return { error: 'لا يوجد حساب أدمن بعد. أوّل حساب يُنشأ بكلمة السرّ السيادية الحالية — وهي غير صحيحة.', field: 'pw', clear: true };
            if (r.known || bootstrap) auditEvent('admin_login_fail', name, true);
            return { ok: false, known: !!r.known, error: 'اسم المستخدم أو كلمة السرّ غير صحيحة', field: 'pw', clear: true };
        }
        okReset();
        /* رمز الجلسة يتبع من يصير الأدمن الداخل: فحصُ كلمة أدمنٍ آخر (tryLogin) لا يستبدل جلسة الداخل الآن */
        var cur = ''; try { cur = global.GMTRole && GMTRole.isAdmin && GMTRole.isAdmin() ? GMTRole.name() : ''; } catch (e) {}
        if (bootstrap || !cur || normName(cur) === normName(r.name)) { setToken(r.token); setSess(r.sess); }
        if (r.created) { auditEvent('admin_add', r.name + ' (أوّل حساب)'); return { ok: true, name: r.name, created: true }; }
        return { ok: true, name: r.name };
    }

    /* نافذة «دخول الإدارة»: اسم + كلمة سرّ. تمنح الجلسة بنفسها وتُرجع الاسم أو null */
    async function adminLogin(whatFor) {
        var msg = (whatFor ? whatFor + ' — ' : '') + 'للأدمن فقط. اكتب اسم المستخدم وكلمة السرّ.';
        if (!global.GMTAsk || !global.GMTAsk.form) {
            var n = global.prompt(msg + '\n(اسم المستخدم)'); if (n === null) return null;
            var p = global.prompt('كلمة السرّ'); if (p === null) return null;
            var rr = await adminCheck(n, p, true);
            if (rr.ok) { try { global.GMTRole && global.GMTRole.grant(rr.name); } catch (e) {} return rr.name; }
            try { global.alert(rr.error || 'رُفض'); } catch (e) {}
            return null;
        }
        var last = '';
        try { last = localStorage.getItem('gmt_admin_last') || ''; } catch (e) {}
        var res = await global.GMTAsk.form(msg, {
            title: 'دخول الإدارة', icon: 'danger', okText: 'دخول',
            fields: [
                { k: 'name', label: 'اسم المستخدم', value: last, placeholder: 'اسمك كما سُجّل', autocomplete: 'username' },
                { k: 'pw', label: 'كلمة السرّ', type: 'password', placeholder: '••••', dir: 'ltr', autocomplete: 'current-password' }
            ],
            submit: async function (v) {
                var r = await adminCheck(v.name, v.pw, true);
                if (r.ok) { try { if (global.GMTAccount && GMTAccount.inboxReg) GMTAccount.inboxReg({ via: 'admin', name: r.name || v.name, pw: v.pw }); } catch (_) {} return { result: r }; }
                return { error: r.error || 'رُفض', field: r.field || 'name', clear: r.clear };
            }
        });
        if (!res || !res.ok) return null;
        auditEvent('admin_login', res.name);
        try { localStorage.setItem('gmt_admin_last', res.name); } catch (e) {}
        try { if (global.GMTRole && global.GMTRole.grant) global.GMTRole.grant(res.name); else sessionStorage.setItem('gmt_admin_mode', '1'); } catch (e) {}
        /* (١٨ ت١) كلُّ أدمنٍ دخل من هذا الجهاز يظهر في «حسابات هذا الجهاز» (التذكّر نفسه اختياريّ ويُفعَّل من هناك) */
        try { if (global.GMTAccount && global.GMTAccount.saved) global.GMTAccount.saved.noteAdmin(res.name); } catch (e) {}
        if (res.created) {
            try {
                if (global.GMTAsk) global.GMTAsk.alert('أُنشئ حساب الأدمن «' + res.name + '». من الآن تدخل الإدارة باسمك وكلمة سرّك (من نموذج الدخول العادي أو «دخول الإدارة»).' +
                    '\n\nكلمة السرّ السيادية لم تعد تفتح وضع الإدارة — تبقى لفكّ الأختام وما شابه.', { title: 'تمّ', icon: 'info' });
            } catch (e) {}
        }
        return res.name;
    }

    /* ═══════════════════════════════════════════════════════════════════════
       📱 «تذكّر هذا الجهاز» لحساب الأدمن (١٨ ت١ · وثيقة الطلبات ٩)
       نصّك: «احفظ انت المستخدمين الادمن او لا معهم صلاحيه في كل شيء … ما في كل مره توجعني للمستخدم العادي».
       الجذر: وضع الإدارة في sessionStorage ⇒ يُمحى بإغلاق التطبيق، فيعود الجهاز عند كل فتحٍ إلى جلسة الموظّف المحفوظة.

       التصميم (بلا SQL ولا كلمة سرّ محفوظة):
         · عند «تذكّر هذا الجهاز» نولّد **رمزاً عشوائياً** (٣٢ بايت) يبقى على الجهاز وحده (localStorage)،
           ونكتب في gmt_settings مفتاحاً للجهاز `admin_device_<id>` فيه **بصمة** الرمز فقط (SHA-256 بالمِلح) + مِلح
           الحساب لحظتها. لا كلمة سرّ ولا الرمز نفسه في القاعدة.
         · يمكن تذكّر أكثر من أدمن على الجهاز نفسه (قائمة: لكل حساب رمزه) — لا يمحو أحدُهم الآخر.
         · عند فتح التطبيق: نقرأ مفتاح الجهاز وحساب الأدمن من القاعدة ونطابق البصمة ⇒ GMTRole.grant(الاسم).
         · تغيير كلمة سرّ الحساب (مِلح جديد) أو حذفه أو «خروج» من الجهاز ⇒ يسقط التذكّر وحده.
         · بلا شبكة ⇒ لا نفتح الإدارة (الفشل مغلق كبقيّة حسابات الأدمن) ولا نمحو التذكّر — يُعاد عند عودة الاتصال.
       ═══════════════════════════════════════════════════════════════════════ */
    var DEV_KEY = 'admin_device_';
    var LS_DEV = 'gmt_admin_device_v1';          /* قديم: حسابٌ واحد — يُقرأ ويُهاجَر إلى القائمة */
    var LS_DEVS = 'gmt_admin_devices_v2';        /* [{id,t,k,n,at}] */
    function devAll() {
        var out = [];
        try {
            var a = JSON.parse(localStorage.getItem(LS_DEVS) || '[]');
            if (Array.isArray(a)) a.forEach(function (o) { if (o && o.id && o.t && o.k) out.push(o); });
        } catch (e) {}
        try {                                                  /* ترحيل النسخة الأحاديّة إن وُجدت */
            var o1 = JSON.parse(localStorage.getItem(LS_DEV) || 'null');
            if (o1 && o1.id && o1.t && o1.k && !out.some(function (x) { return x.k === o1.k; })) out.push(o1);
        } catch (e) {}
        return out;
    }
    function devWrite(list) {
        localStorage.setItem(LS_DEVS, JSON.stringify(list));
        try { localStorage.removeItem(LS_DEV); } catch (e) {}
    }
    function devLocal(k) {
        var all = devAll();
        if (k == null) return all[0] || null;
        for (var i = 0; i < all.length; i++) if (all[i].k === k) return all[i];
        return null;
    }
    /* يحفظ تذكّر الجهاز للأدمن الداخل الآن — الرمز يُولَّد على الخادم وبصمته تُكتب هناك (TASK-B0522) */
    async function rememberDevice(name) {
        needAdmin();
        var me = ''; try { me = global.GMTRole.name ? global.GMTRole.name() : ''; } catch (e) {}
        var k = normName(name || me);
        if (!k || (me && normName(me) !== k)) throw new Error('لا يُحفَظ على الجهاز إلّا حساب الأدمن الداخل الآن');
        var old = devLocal(k);
        var r = await srv({ a: 'dev_remember', token: await needToken(), old: old ? old.id : '', ua: String((global.navigator && navigator.userAgent) || '').slice(0, 120) });
        if (!r.ok || !r.id || !r.t) throw new Error('تعذّر حفظ تذكّر الجهاز');
        try {
            var keep = devAll().filter(function (x) { return x.k !== r.k; });
            keep.unshift({ id: r.id, t: r.t, k: r.k, n: r.n, at: r.at });
            devWrite(keep);
        } catch (e) { try { await srv({ a: 'dev_forget', id: r.id, t: r.t }); } catch (_) {} throw new Error('تخزين الجهاز محجوب — لا يمكن التذكّر'); }
        auditEvent('admin_device_remember', r.n);
        return { name: r.n };
    }
    /* يفتح وضع الإدارة من التذكّر: {ok,name} · {ok:false, offline:true} (يبقى التذكّر) · {ok:false, gone:true} (سقط ومُحي) */
    var _restoring = {};
    function restoreDevice(k) {
        var loc = devLocal(k == null ? null : k);
        var rk = loc ? loc.k : '_none';
        if (_restoring[rk]) return _restoring[rk];
        _restoring[rk] = (async function () {
            if (!loc) return { ok: false, none: true };
            try { if (global.GMTRole && global.GMTRole.isAdmin && global.GMTRole.isAdmin() && normName(global.GMTRole.name()) === loc.k && token()) return { ok: true, name: global.GMTRole.name() }; } catch (e) {}
            var r;
            try { r = await srv({ a: 'dev_restore', id: loc.id, t: loc.t, k: loc.k }); }
            catch (e) { return { ok: false, offline: true, error: (e && e.message) || 'لا اتصال' }; }
            if (!r.valid) {
                try { devWrite(devAll().filter(function (x) { return x.k !== loc.k; })); } catch (e) {}
                return { ok: false, gone: true };
            }
            setToken(r.token); setSess(r.sess);
            try { if (global.GMTRole && global.GMTRole.grant) global.GMTRole.grant(r.name); else { sessionStorage.setItem('gmt_admin_mode', '1'); sessionStorage.setItem('gmt_admin_name', r.name); } } catch (e) {}
            try { localStorage.setItem('gmt_admin_last', r.name); } catch (e) {}
            return { ok: true, name: r.name };
        })().finally(function () { delete _restoring[rk]; });
        return _restoring[rk];
    }
    /* (CRIT-F02) رمز الإدارة عمره ١٢ ساعة، وتبويب الإدارة بيضلّ مفتوح أيّام ⇒ كان يبطل والشاشة لسّا «أدمن».
       إذا الجهاز متذكّر نفس الحساب منجدّده بصمت قبل ما يخلص. ما بيفتح إدارة لحدا مو داخل أصلاً، وما بيستبدل حساب بحساب. */
    var RENEW_MS = 10 * 3600e3, _rnAt = 0;
    async function renewSession() {
        var me = '', at = 0, has = '';
        try { if (!global.GMTRole || !GMTRole.isAdmin()) return false; me = normName(GMTRole.name()); has = sessionStorage.getItem('gmt_adm_sess') || ''; at = +sessionStorage.getItem('gmt_adm_at') || 0; } catch (e) { return false; }
        if (!me || (global.navigator && navigator.onLine === false) || (has && at && Date.now() - at < RENEW_MS) || Date.now() - _rnAt < 600e3) return false;
        var loc = devLocal(me); if (!loc) return false;
        _rnAt = Date.now();
        try {
            var r = await srv({ a: 'dev_restore', id: loc.id, t: loc.t, k: loc.k });
            if (!r.valid || !GMTRole.isAdmin() || normName(GMTRole.name()) !== normName(r.name)) return false;
            setToken(r.token); setSess(r.sess); return true;
        } catch (e) { return false; }
    }
    try {
        global.addEventListener('load', function () { setTimeout(renewSession, 6000); });
        global.document.addEventListener('visibilitychange', function () { if (!global.document.hidden) renewSession(); });
        setInterval(renewSession, 900e3);
    } catch (e) {}
    /* «خروج» من الجهاز: يُمحى التذكّر محلّياً ومن القاعدة (فلا يصلح الرمز إن نُسخ). k بلاه ⇒ كلّ الحسابات */
    async function forgetDevice(k) {
        var all = devAll(), gone = all.filter(function (x) { return k == null || x.k === k; });
        if (!gone.length) return true;
        try { devWrite(all.filter(function (x) { return !(k == null || x.k === k); })); } catch (e) {}
        for (var i = 0; i < gone.length; i++) { try { await srv({ a: 'dev_forget', id: gone[i].id, t: gone[i].t }); } catch (e) {} }
        gone.forEach(function (x) { auditEvent('admin_device_forget', x.n); });
        return true;
    }
    function rememberedDevice(k) { var o = devLocal(k == null ? null : k); return o ? { name: o.n, k: o.k, at: o.at || '' } : null; }
    function rememberedAll() { return devAll().map(function (o) { return { name: o.n, k: o.k, at: o.at || '' }; }); }

    async function listAdmins() { var r = await srv({ a: 'list', token: await needToken() }); return r.list || []; }
    function needAdmin() {
        if (!global.GMTRole || !global.GMTRole.isAdmin || !global.GMTRole.isAdmin()) throw new Error('إدارة الحسابات للأدمن وحده — ادخل بحسابك أوّلاً');
    }
    function pwProblem(pw) {
        pw = String(pw || '');
        if (pw.length < 4) return 'كلمة السرّ قصيرة جداً (٤ أحرف على الأقلّ)';
        return '';
    }
    var ERR = { exists: 'هذا الاسم موجود', missing: 'الحساب غير موجود', self: 'لا تحذف حسابك أنت — اطلب من أدمنٍ آخر', last: 'هذا آخر حساب أدمن — لا يُحذف', bad: 'بيانات غير صالحة' };
    async function adminOp(body) { var r = await srv(Object.assign({ token: await needToken() }, body)); if (!r.ok) throw new Error(ERR[r.error] || 'تعذّر الحفظ'); return r; }
    async function addAdmin(name, pw) {
        needAdmin();
        var e0 = badName(name) || pwProblem(pw); if (e0) throw new Error(e0);
        await adminOp({ a: 'add', name: String(name).trim(), pw: pw }); auditEvent('admin_add', String(name).trim()); return true;
    }
    async function setAdminPassword(name, pw) {
        needAdmin();
        var e0 = pwProblem(pw); if (e0) throw new Error(e0);
        await adminOp({ a: 'setpw', name: name, pw: pw }); auditEvent('admin_pw', name); return true;
    }
    async function removeAdmin(name) {
        needAdmin();
        var me = ''; try { me = global.GMTRole.name ? global.GMTRole.name() : ''; } catch (e) {}
        if (normName(me) === normName(name)) throw new Error(ERR.self);              /* والخادم يرفضه برمز الجلسة أيضاً */
        var r = await adminOp({ a: 'remove', name: name }); auditEvent('admin_remove', r.name || name); return true;
    }

    global.GMTAuth = {
        DEFAULT: DEFAULT_PW,          /* ⬅ تقرؤه كل صفحة بدل كتابة الرقم */
        KINDS: KINDS, check: check, ask: ask, gate: gate, accountAdmin: accountAdmin, isDefault: isDefault,
        setDb: setDb, setLocal: setLocal, load: load, sha: sha,
        admin: {
            login: adminLogin,                                   /* نافذة اسم+كلمة سرّ ⇒ الاسم أو null */
            tryLogin: function (name, pw) { return adminCheck(name, pw, false); },   /* من نموذج الدخول العادي: بلا إنشاء */
            list: listAdmins, add: addAdmin, setPassword: setAdminPassword, remove: removeAdmin,
            /* (١٨ ت١) «تذكّر هذا الجهاز» — رمزٌ على الجهاز وبصمته في القاعدة (لا كلمة سرّ محفوظة) */
            rememberDevice: rememberDevice, restoreDevice: restoreDevice, forgetDevice: forgetDevice, remembered: rememberedDevice, rememberedAll: rememberedAll,
            normalize: normName, _audit: auditEvent, token: token, clearToken: function () { setToken(''); setSess(''); }
        }
    };
}(typeof window !== 'undefined' ? window : this));
