#!/usr/bin/env python3
"""مركز قيادة المشروع — مولّد البيانات (seq B1587 · وثيقة «PROJECT JOURNEY & COMMAND CENTER»).

لا يُدخَل أيّ رقم باليد: كلّ ما يعرضه «مركز_القيادة.html» يُستخرج هنا من مصادر الحقيقة الموجودة في المستودع:
  • الخطط والبنود  ⇐ docs/الخطط/حسب_الأداة.md   (جدول كلّ أداة: المعرّف · البند · المصدر · الحجم · يعتمد · الحالة)
  • المهام          ⇐ TASK_REGISTRY.md            (### TASK-… + **الحالة:** `…` + **المالك:** `session…`)
  • رسائل المالك    ⇐ docs/أرشيف_المالك/*.md       (النصّ الحرفي — نعرض مقتطفاً ويُفتح الكامل من الملفّ نفسه)
  • الإصدارات       ⇐ gmt-whatsnew.js              (بطاقات «شو الجديد»)
  • نشاط الجلستين   ⇐ git log (مقطورة Claude-Session)
  • الدروس          ⇐ docs/أنماط_تصحيحات_المالك.md
  • قيد العمل الآن  ⇐ docs/التسليم_الشامل.md §١

التشغيل:  python3 tools/cc_build.py        ⇒ data/command_center.json
يُشغَّل قبل كلّ نشر (ومن gov.sh start) — والصفحة تعرض «آخر مزامنة» = وقت التوليد + الـcommit.
طريقة حساب النسب مكتوبة في meta.method وتُعرض في الصفحة كما هي.
"""
import glob, json, os, re, subprocess, sys, datetime, collections

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
P = lambda *a: os.path.join(ROOT, *a)
OUT = P('data', 'command_center.json')
OUT_MSG = P('data', 'command_center_messages.json')
OUT_BRAIN = P('data', 'brain_digest.json')

SESS = {'01MWfC': 'A', '01XEjH': 'B', '012mdF': 'C'}
SIZE_W = {'ص': 0.25, 'و': 0.5, 'ك': 1.0, 'م': 0.5}   # ص=¼ دفعة · و=½ · ك=١ (دفعة ≈ ٤ ساعات) — من «كيف تُقرأ» بحسب_الأداة
CREDIT = {'done': 1.0, 'partial': 0.5}


def read(p):
    with open(p, encoding='utf8', errors='replace') as f:
        return f.read()


def git(*a):
    try:
        return subprocess.run(['git', '-C', ROOT, '-c', 'core.quotepath=off'] + list(a), capture_output=True, text=True, timeout=60).stdout
    except Exception:
        return ''


def clean(s, n=None):
    s = re.sub(r'<[^>]+>', '', s)
    s = s.replace('**', '').replace('`', '').replace('~~', '')
    s = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', s)
    s = re.sub(r'\s+', ' ', s).strip()
    if n and len(s) > n:
        s = s[:n].rstrip() + '…'
    return s


def sess_of(txt):
    for k, v in SESS.items():
        if k in (txt or ''):
            return v
    return ''


# (16 ك1 · المالك: «مافي تقدم بلوحة القيادة») الأدوار انعاد توزيعها من 15 ك1: الجلسة اللي بترقيم 01XEjH صارت «A» والجلسة 012mdF صارت «B» —
# فبقيت اللوحة تنسب شغل A لـ«B» وتعرض A بـ٠ تعديلات. التعديلات بتاريخ ≥ ROLE_SWITCH بتاخد الأدوار الجديدة؛ القديمة بتضلّ كما كانت (تاريخ حقيقي).
ROLE_SWITCH = '2026-12-15'
SESS_NOW = {'01MWfC': 'A', '01XEjH': 'A', '012mdF': 'B'}


def sess_at(txt, at):
    if str(at or '')[:10] >= ROLE_SWITCH:
        for k, v in SESS_NOW.items():
            if k in (txt or ''):
                return v
    return sess_of(txt)


ARMS = {'F': 'إصلاحات', 'D': 'تطوير', 'B': 'دفعات', 'M': 'مراحل', 'S': 'دراسات'}
# (seq B1591 «الخطّة الواحدة فيها أكتر من ذراع … أذرع صغيرة بكلاود مجاني») — هل البند ممكن ينعطى لذراع خارجي (Claude عادي)؟
# (وثيقة B1578 §D: المال · القاعدة · الأمان · الصلاحيات ⇐ ممنوع على التنفيذ الخارجي المستقلّ)
# (seq A1734) «دين» كانت تطابق «الديناميكي» و«بعمودين» ⇒ بنود واضحة انحجزت «خطّ أحمر» — صارت كلمة كاملة
SENSITIVE = re.compile(r'سعر|أسعار|كلف|دفع|مدفوع|مال|محاسب|قيد|(?<!\w)(?:ال|بال|لل|و)?دين(?!\w)|ديون|رصيد|ضريب|جمرك|قاعدة|SQL|sql|جدول|هجرة|مشغّل|RLS|سرّ|كلمة سر|صلاحي|أمان|حذف|مخزون|كمّي|ختم|سيادي|توكن|مفتاح')


def arm_of(iid):
    m = re.match(r'[A-Z]+-([A-Z])', iid)
    return ARMS.get(m.group(1), 'أخرى') if m else 'أخرى'


_SPECS = None


FILE_EXT = r'(?:js|html|css|md|py|json|sql|txt|png|jpg|jpeg|svg|webmanifest|csv)'
SPEC_NEW = set()   # (A1824) ملفّات معلَنة «(جديد)» بمواصفة — مسموح العامل ينشئها (مو «ناقصة»)


def _resolve(x):
    """(A1824) اسم مجرّد بالمواصفة (t_custsync.js) ⇐ مساره الحقيقي (tests/harness/t_custsync.js)"""
    if os.path.exists(os.path.join(ROOT, x)):
        return x
    for d in ('tests/harness', 'docs', 'tools'):
        if os.path.exists(os.path.join(ROOT, d, x)):
            return d + '/' + x
    if re.match(r'^t_[\w-]+\.js$', x):
        return 'tests/harness/' + x
    return x


def spec_files(v):
    """(B1695) «الملفّات/للقراءة»: «a.js · b.html (`fn` ≈12)» ⇐ ['a.js', 'b.html'] — الملاحظات بين قوسين وبعد « — » بتنشال
    (A1824) «x.js (جديد)» ⇐ بينسجّل بـSPEC_NEW · رموز متل `GMTSerial.parse` مو ملفّات · الاسم المجرّد بينحلّ لمساره"""
    out = []
    # (A1846) «`pos.html` بس (`fn` :1 · `#id` :2)»: كانت الـ« · » جوّا القوسين تقسم قبل ما ينشالوا ⇐ pos.html كان يضيع
    # (هيك عامل GPT ما أخد pos.html لـPOS-S01g). هلّق: علّم «(جديد)» ثمّ شيل الأقواس كلّها أوّلاً ثمّ قسّم.
    v = re.sub(r'(`[^`]+`)\s*\(\s*جديد[^()]*\)', r'\1 ⟨جديد⟩', v)
    for _ in range(3):
        v = re.sub(r'\([^()]*\)', '', v)
    for raw in re.split(r'\s*·\s*', v):
        is_new = '⟨جديد⟩' in raw
        bt = re.findall(r'`([^`]+)`', raw)
        x = next((b for b in bt if re.match(r'^[\w\-./\u0600-\u06FF]+\.' + FILE_EXT + r'$', b)), None)
        if x is None:
            x = re.split(r'\s+[—–-]\s+|\s+\(', raw.replace('⟨جديد⟩', ''))[0].strip(' `')
        if re.match(r'^[\w\-./\u0600-\u06FF]+\.' + FILE_EXT + r'$', x):
            x = _resolve(x)
            if is_new:
                SPEC_NEW.add(x)
            out.append(x)
    return out


REVIEWED = set()   # (B1695) البنود اللي دراستها مراجَعة ✅ ⇐ مراحلها بنود بالخطّة


PKG_IDS = {}   # (A1846) تذاكر الحزم الكبيرة ⇐ ملفّها


def deleg_specs():
    """(B1657) القائمة المنظّمة docs/الخطط/حزم_Claude_العادي.md — المصدر الوحيد للتفويض: بند بلا مواصفة مكتوبة = للجلسة."""
    global _SPECS
    if _SPECS is not None:
        return _SPECS
    _SPECS = {}
    f = os.path.join(ROOT, 'docs/الخطط/حزم_Claude_العادي.md')
    texts = [open(f, encoding='utf-8').read()] if os.path.exists(f) else []
    # (A1846 «رفاع وحدث») الحزم الكبيرة المولّدة بملفّات منفصلة: docs/الخطط/حزم/*.md (ORD · INV_SH_ADMIN …)
    for pf in sorted(glob.glob(os.path.join(ROOT, 'docs/الخطط/حزم/*.md'))):
        tx = open(pf, encoding='utf-8').read(); texts.append(tx)
        for mm in re.finditer(r'^### ([A-Z]{2,6}-[A-Z]?\d+[a-z]{0,2}\d?)(?:\s|$)', tx, re.M):
            PKG_IDS[mm.group(1)] = 'docs/الخطط/حزم/' + os.path.basename(pf)
    # (B1694) دراسة الجلسة المراجَعة (`> الحالة: مراجَعة ✅`) ⇐ مواصفاتها بقسم ⑦ بتصير حزم تنفيذ للخارجي
    sd = os.path.join(ROOT, STUDY_DIR)
    if os.path.isdir(sd):
        for fn in sorted(os.listdir(sd)):
            if fn.endswith('.md') and fn != 'README.md':
                tx = open(os.path.join(sd, fn), encoding='utf-8').read()
                if re.search(r'^> الحالة: مراجَعة ✅', tx, re.M):
                    texts.append(tx); REVIEWED.add(fn[:-3])
    cur, key = None, None
    for ln in '\n## \n'.join(texts).split('\n'):
        m = re.match(r'^### ([A-Z]{2,6}-[A-Z]?\d+[a-z]{0,2}\d?)(?:\s+[—-]\s+(.*))?\s*$', ln)
        if m:
            cur = {'title': (m.group(2) or '').strip(), 'owner': '', 'now': '', 'files': [], 'read': [], 'steps': [], 'forbid': [], 'accept': [], 'traps': [], 'session': '', 'size': ''}
            _SPECS[m.group(1)] = cur; key = None; continue
        if ln.startswith('## '):
            cur = None; continue
        if cur is None:
            continue
        # (A1789) مرحلة خلصت لحالها (الأمّ لسّا مفتوحة): `- منجز: ✅ <نسخة>` ⇐ المرحلة done والمراحل اللي بعدها بتنفتح
        if re.match(r'^- منجز:\s*✅', ln):
            cur['done'] = ln.split(':', 1)[1].strip(); continue
        # (B1671 · معايير_Claude_العادي §١) + كلام المالك · الوضع الحالي · ممنوع
        # (A1846) صيغتين: «- المفتاح: …» و«**المفتاح (ملاحظة):** …» (حزم/INV_SH_ADMIN.md)
        m = re.match(r'^(?:- |\*\*)(العنوان|كلام المالك|الوضع الحالي|الملفّات|للقراءة|الخطوات|ممنوع|القبول|المزالق|مزالق|للجلسة|الحجم|حجم|القاعدة|قاعدة|المواصفة)(?:[^:*`]*(?:`[^`]*`[^:*]*)?)?:\s*(?:\*\*)?\s*(.*)$', ln)
        if m:
            k = {'العنوان': 'title', 'كلام المالك': 'owner', 'الوضع الحالي': 'now', 'الملفّات': 'files', 'للقراءة': 'read', 'الخطوات': 'steps',
                 'ممنوع': 'forbid', 'القبول': 'accept', 'المزالق': 'traps', 'مزالق': 'traps', 'للجلسة': 'session', 'الحجم': 'size', 'حجم': 'size', 'القاعدة': 'steps', 'قاعدة': 'steps', 'المواصفة': 'steps'}[m.group(1)]
            v = m.group(2).strip()
            if k == 'size': v = {'S': 'ص', 'M': 'و', 'L': 'ك'}.get(v[:1], v)
            if k == 'accept' and not v:
                fm = re.search(r'`(tests/harness/t_[\w-]+\.js)`', ln)
                if fm: v = fm.group(1)
            if k == 'session':   # (B1695) «- للجلسة: لا» ⇐ تنفيذ خارجي · أيّ سبب تاني (مال/مخزون/قاعدة/معمارية) ⇐ للجلسة
                cur[k] = '' if re.match(r'^(لا\b|—|-|$)', v) else v; key = None; continue
            if k == 'size':
                cur[k] = v[:1]; key = None; continue
            if k in ('title', 'owner', 'now'):
                cur[k] = v; key = None
            elif k in ('files', 'read'):
                # (seq 2941) «الملفّات: a · للقراءة: b» بسطر واحد ⇐ اللي بعد «للقراءة» ما بينسمح تعديله (كان يطلع كلّه بـallowed_files)
                w, _, rd = v.partition('للقراءة:') if k == 'files' else (v, '', '')
                cur[k] = spec_files(w); key = None
                if rd:
                    cur['read'] = cur['read'] + [x for x in spec_files(rd) if x not in cur['files'] and x not in cur['read']]
            else:
                key = k
                if v: cur[k].append(v)
            continue
        if key and ln.strip() and (ln.startswith('  ') or re.match(r'^(\d+\.|- )', ln)):
            cur[key].append(re.sub(r'^(\d+\.|-)\s*', '', ln.strip()))
    for iid, sp in _SPECS.items():
        if not sp['accept']:   # (A1846) تذكرة «اختبار بس»: القبول = ملفّ الاختبار نفسه
            sp['accept'] = [x for x in sp['files'] if re.match(r'^tests/harness/t_[\w-]+\.js$', x)]
        # (B1695) ملفّ اختبار جديد tests/harness/t_*.js مسموح ينخلق (بينحسب «جديد» مو «ناقص»)
        sp['new'] = [x for x in sp['files'] if not os.path.exists(os.path.join(ROOT, x)) and (re.match(r'^tests/harness/t_[\w-]+\.js$', x) or x in SPEC_NEW)]
        sp['missing'] = [x for x in sp['files'] + sp['read'] if not os.path.exists(os.path.join(ROOT, x)) and x not in sp['new'] and x not in SPEC_NEW]
    return _SPECS


_PKG = None


def pkg_items():
    """(B1660 · ق٢) آخر حالة لكلّ بند بسجلّ الحزم الدائم data/cc_packages.json."""
    global _PKG
    if _PKG is None:
        sys.path.insert(0, os.path.join(ROOT, 'tools'))
        import cc_packages
        _PKG = cc_packages.state_by_item()
    return _PKG


# (seq B1674 + B1677 «مو فقط فقرات بايخه … نشكل 10% … 40% من الشغل» · موافقة B1679) — بند الخطّة الواضح بينعطى كلّه لـClaude العادي
#   بمواصفة مولَّدة من الخطّة نفسها (بلا تذكرة يدوية): صغير/متوسّط · مو دراسة ولا مرحلة · بلا مال/قاعدة/مخزون/أسرار (SENSITIVE)
#   · بلا قرار ناطر (❓) · ملفّاته موجودة. التذكرة اليدوية بـحزم_Claude_العادي.md (إذا موجودة) بتغلب.
AUTO_STEPS = {
    'إصلاحات': ['اقرا البند بـPLAN.md (والخلفية تحته) وكلام المالك الحرفي بـREQUESTS.md',
                'لاقي **السبب الجذري** بالكود (مو العَرَض) واكتبه بسطرين بـREPORT.md',
                'دوّر على **نفس النمط** بباقي الملفّات المسموحة (`files/`) وصلّحه كلّه — مو بس المكان اللي انذكر',
                'صلّح بأصغر تعديل ممكن · لا تغيّر سلوك ما إله علاقة',
                'افحص: الحالة الطبيعية + الفاضي + الخطأ · واقرا اختبارات `reference/tests/` المتعلّقة وحافظ عليها'],
    '_': ['اقرا البند بـPLAN.md (والخلفية تحته) وكلام المالك الحرفي بـREQUESTS.md',
          'قبل ما تبني: دوّر بالملفّات وبـ`reference/gmt-btnindex.js` إذا الميزة موجودة بشكل تاني — إذا موجودة **عدّلها/وسّعها** لا تكرّرها',
          'ابني بأصغر شكل بيحقّق كلام المالك حرفياً — بلا أزرار زيادة ولا إعادة هندسة',
          'الواجهة: عربي RTL · موبايل 390 ولابتوب 1366 بلا تمرير أفقي · أيّ نافذة جديدة فيها `data-gmt-modal` (زرّ الرجوع بيسكّرها)',
          'افحص: الحالة الطبيعية + الفاضي + الخطأ · واقرا اختبارات `reference/tests/` المتعلّقة وحافظ عليها'],
}
AUTO_ACCEPT = ['كلام المالك بـREQUESTS.md متحقّق حرفياً — اكتب بـREPORT.md وين بالكود (ملفّ:سطر)',
               'ولا وظيفة قديمة انكسرت (اللي بـCONSTITUTION.md «منفّذ قبل» لسّا شغّال)',
               'بلا أخطاء console · بلا تمرير أفقي 390/1366',
               'PROGRESS.md وWORKLOG.md محدّثين']
AUTO_FORBID = ['المال (أسعار · كلف · دفعات · أرصدة) والمخزون والقاعدة (SQL) والأسرار — إذا البند طلع بيحتاجهن: اكتب ⛔ بـREPORT.md ووقّف هالبند وكمّل الباقي',
               'ملفّات خارج `files/` · مكتبات جديدة · تغيير sw.js/gmt-core.js/gmt-config.js']


def auto_spec(it, t):
    ok = lambda f: os.path.exists(os.path.join(ROOT, f)) and not re.match(r'^(sw|gmt-core|gmt-config)\.js$', os.path.basename(f))
    named = [f for f in tool_files({'files': it['title']}) if ok(f)]
    allf = [f for f in tool_files(t) if ok(f)]
    files = (named or allf)[:3]
    if not files:
        return None
    return {'title': it['title'], 'owner': '', 'now': (it.get('status_txt') or '')[:200], 'files': files, 'read': [],
            'steps': AUTO_STEPS.get(it.get('arm'), AUTO_STEPS['_']), 'forbid': AUTO_FORBID, 'accept': AUTO_ACCEPT,
            'traps': ['البند مأخود من الخطّة آلياً — إذا وصفه ناقص أو بيتعارض مع الكود: اكتب السؤال بـREPORT.md وكمّل الباقي'], 'auto': True, 'missing': []}


# (seq B1693 «اهم شيء هلا خلص لي من موضوع الانظمه الاخرى والموديلات الاخرى … قد ما بتحسن اعطيها شغل»)
#   البند اللي ما بينعطى كود (كبير بلا دراسة · نصّه منجز · خطّ أحمر · ناطر دراسة · مرحلة) ⇐ بينعطى **📝 دراسة**: النموذج الخارجي
#   بيكتب الدراسة والخطّة ومواصفات المراحل بملفّ docs/studies/<ID>.md (ملفّ موجود بالمستودع كهيكل ⇐ نفس مسار الحزمة والاستلام)
#   بلا ما يلمس كود. الجلسة بتراجع ⇐ «> الحالة: مراجَعة ✅» ⇐ مواصفات المراحل بتصير حزم كود (deleg_specs بيقراها).
STUDY_DIR = 'docs/studies'
STUDY_REASONS = ('للجلسة', 'كبير بلا دراسة', 'ناطر دراسة', 'دراسة/مرحلة', 'خطّ أحمر', 'ملفّاته مو موجودة')
def study_skeleton(it, t):
    return '\n'.join(['# 📝 دراسة ' + it['id'] + ' — ' + t['name'], '', '> الحالة: ⏳ ناطرة دراسة — **للجلسات A/B/C بـClaude Code بس** (B1694: الخارجي بينفّذ بس) ⇐ بعد المراجعة: «> الحالة: مراجَعة ✅» ⇐ مواصفات ⑦ بتصير حزم تنفيذ',
                      '> البند: ' + it['title'], '> المصدر: ' + (it.get('src') or '—') + ' · الحجم: ' + (it.get('size') or '—') + ' · الحالة بالخطّة: ' + (it.get('status_txt') or it.get('status') or '—'), '',
                      '## ① الطلب حرفياً', '', '## ② الموجود اليوم (ملفّ:سطر)', '', '## ③ الفجوة', '', '## ④ حالات المستعمل والحالات الطرفية', '',
                      '## ⑤ خريطة الأثر', '', '## ⑥ الخطّة بمراحل', '', '## ⑦ مواصفات المراحل (صيغة الحزمة)', '', '## ⑧ أسئلة للمالك', '', '## ⑨ المخاطر', ''])


def write_study_skeletons(tools):
    d = os.path.join(ROOT, STUDY_DIR); os.makedirs(d, exist_ok=True); n = 0
    for t in tools:
        for it in t['items']:
            if it.get('study_queue'):
                f = os.path.join(d, it['id'] + '.md')
                if not os.path.exists(f):
                    open(f, 'w', encoding='utf-8').write(study_skeleton(it, t)); n += 1
                else:
                    tx = open(f, encoding='utf-8').read()
                    if 'بتنعبّى من نموذج خارجي' in tx:   # (B1694) الهياكل القديمة كانت للخارجي
                        open(f, 'w', encoding='utf-8').write(re.sub(r'^> الحالة: .*$', study_skeleton(it, t).split('\n')[2], tx, count=1, flags=re.M))
    # (B1694 «الاشياء يلي بدها دراسه … راح نشتغل على دراستها كاولويه بحيث خلاص كل الجلسات … يشتغلوا من الخطط المدروسه مسبقا») طابور الدراسة
    rows = {'A': [], 'B': []}
    for t in tools:
        for it in t['items']:
            if not it.get('study_queue'):
                continue
            tx = open(os.path.join(d, it['id'] + '.md'), encoding='utf-8').read()
            stt = '✅ مراجَعة' if re.search(r'^> الحالة: مراجَعة ✅', tx, re.M) else ('✍️ جارية' if re.search(r'^## ① الطلب حرفياً\n+(?!## )\S', tx, re.M) else '⏳')
            pri = 0 if '🔝' in it['title'] else 1
            rows.setdefault(t.get('session') or 'A', []).append((pri, t['code'], it['id'], it.get('size') or '—', stt, clean(it['title'], 110)))
    out = ['# 📝 طابور الدراسة — للجلسات A/B/C بـClaude Code بس', '',
           '> المالك B1694 حرفياً: «كلاود العادي لمو كلاود كود ما شغلته يحط دراسه او يدرس شغلته ينفذ فقط» · «الاشياء يلي بدها دراسه … راح نشتغل على دراستها كاولويه بحيث خلاص كل الجلسات … يشتغلوا من الخطط المدروسه مسبقا»',
           '> كيف: افتح `<ID>.md` ⇐ عبّي ①–⑨ (معيار §ه بـ`docs/معايير_Claude_العادي.md`) ⇐ راجع ⇐ `> الحالة: مراجَعة ✅` ⇐ ضيف المراحل كبنود بخطّة الأداة (`<ID>a` · `<ID>b` …) ⇐ مواصفاتها بقسم ⑦ (`### <ID>a`) بتنقرا لحالها وبتصير حزمة تنفيذ للخارجي (سقف النصّ) · المراحل اللي بدها معمارية/مال ⇐ للجلسة. (ملفّ مولَّد — `tools/cc_build.py`)', '']
    for ss in sorted(set(rows) | {'A', 'B'}):   # العنوان بيضلّ ولو الطابور فاضي (P50ب)
        L = sorted(rows.get(ss, []))
        out += ['## الجلسة ' + ss + ' (' + str(len(L)) + ')', '', '| # | البند | الحجم | الحالة | الوصف |', '|---|---|---|---|---|']
        out += ['| ' + str(k + 1) + ' | [' + r[2] + '](' + r[2] + '.md) | ' + r[3] + ' | ' + r[4] + ' | ' + ('🔝 ' if r[0] == 0 else '') + r[5].replace('|', '¦') + ' |' for k, r in enumerate(L)]
        out.append('')
    open(os.path.join(d, 'README.md'), 'w', encoding='utf-8').write('\n'.join(out))
    return n


def delegable(it, t=None):
    """(seq B1694 حرفياً: «ما بدي تعطي اشياء بدها معماريه او شغل قوي او ذكاء الخارجيه … نصف الشغل ممكن يكون لانماذج الخارجيه … اشياء مي مخططه
    ومي موجهه بشكل دقيق … كلاود العادي … ما شغلته يحط دراسه او يدرس شغلته ينفذ فقط») — الخارجي بينفّذ بس: مواصفة **مكتوبة بإيد الجلسة**
    (حزم_Claude_العادي.md أو دراسة مراجَعة ✅). المواصفة المولَّدة من سطر الخطّة مو «موجّهة بدقّة» ⇐ البند بيروح لطابور الدراسة بالجلسات."""
    if it['id'] in REVIEWED and not it.get('stage') and it['status'] in ('pending', 'studied', 'partial'):
        return False, '✅ مدروس (docs/studies/' + it['id'] + '.md) ⇐ الشغل بمراحله ' + it['id'] + 'a…'
    ok, why = _code_delegable(it, t)
    # (B1704 «مو قصدي نص الخطط … قصدي نصف العمل من الباقي … استرجع شو كنت مصنف للشغل وهاتن عالمركز») البند الواضح (ص/و · بلا خطّ أحمر) بيرجع للخارجي بمواصفة مولَّدة — الدراسة/الكبير/الحسّاس لسّا للجلسات
    if not ok and t is not None and not it.get('stage') and it['status'] in ('pending', 'studied', 'partial') and '❓' not in (it.get('deps') or '') \
            and (any(r in why for r in STUDY_REASONS) or 'بدّه دراسة' in why):
        it['study_queue'] = True
        why = '📝 طابور الدراسة بالجلسات A/B/C — ' + why.split(' — ')[0]
    return ok, why


CLEAR_OWNER = {'ORD-F45', 'PUR-F23'}   # (B1708) طلبات حرفية واضحة بلا مال/مخزون/ابتكار
DELEG_CAP = 0.6   # (B1704) «نصف العمل ممكن يكون أكتر» — مقاس بالوزن مو بعدد البنود   # (B1694 «نصف الشغل ممكن يكون لانماذج الخارجيه») — سقف


ID_RE = re.compile(r'(?<![A-Za-z])([A-Z]{2,6}-[A-Z]{1,2}\d{2}[a-z]?)(?![0-9])')


def block_unready_deps(tools):
    """(seq A1764 «في الملفات اللي بنزلها … حاول تتخطى هيك مشاكل … نقلل قدر الامكان الاعتماد عليك … صيد هذا النمط»)
    العامل وقف بسؤال: «مواصفات … من المهمة D14 غير مرفقة» — البند كان معتمد على PUR-D14 (لسّا بدّه دراسة) وانبعت للخارجي.
    القاعدة: بند بيعتمد (عمود الاعتماد · مو «يخدم») على بند مو خالص ⇐ ما بيروح للخارجي، إلّا إذا البند التاني رايح بنفس حزمة الأداة
    (نفس الأداة ومفوَّض) أو هو الدراسة الأمّ لمرحلته. بيتكرّر لحتى يثبت (سلسلة اعتمادات)."""
    idx = {it['id']: (t['code'], it) for t in tools for it in t['items']}
    changed = True
    while changed:
        changed = False
        for t in tools:
            for it in t['items']:
                if not it.get('delegable'):
                    continue
                dep_txt = re.sub(r'يخدم[^·|]*', ' ', it.get('deps') or '')
                for d in ID_RE.findall(dep_txt):
                    if d == it['id'] or d == it.get('parent') or d not in idx or re.fullmatch(re.escape(d) + r'[a-z]', it['id']):
                        continue   # الدراسة الأمّ لمرحلتها (WAR-D01 ⇐ WAR-D01a) مو «ناطر»
                    tc, di = idx[d]
                    if di['status'] in ('done', 'cancelled'):
                        continue
                    if tc == t['code'] and di.get('delegable'):
                        continue
                    it['delegable'] = False; it.pop('spec', None)
                    it['why'] = '⛓️ ناطر ' + d + ' (مو خالص) — مخرجاته مو موجودة للعامل ⇐ ما بينبعت قبله (A1764)'
                    changed = True
                    break
                if not it.get('delegable'):
                    continue
                # مراحل نفس الدراسة (PUR-D14a ⇐ b ⇐ c): مرحلة قبلها مو خالصة ومو رايحة معها بنفس الحزمة ⇐ مخرجاتها ناقصة عند العامل
                m = re.fullmatch(r'(.+\d)([a-z])', it['id'])
                if m:
                    for sib in sorted(k for k in idx if re.fullmatch(re.escape(m.group(1)) + r'[a-z]', k) and k < it['id']):
                        tc, si = idx[sib]
                        if si['status'] in ('done', 'cancelled') or (tc == t['code'] and si.get('delegable')):
                            continue
                        # (A1824) مرحلة جانبيّة معلَنة «مو شرط» (مثلاً سطر بأداة جلسة تانية) ما بتوقّف المراحل اللي بعدها
                        if 'مو شرط' in ((deleg_specs().get(sib) or {}).get('session') or ''):
                            continue
                        it['delegable'] = False; it.pop('spec', None)
                        it['why'] = '⛓️ مرحلة ' + sib + ' قبلها مو خالصة ومو بنفس الحزمة — ما بينبعت قبلها (A1764)'
                        changed = True
                        break


def tiny_alone(tools):
    """(seq A1791/A1793 «عملهن كلهن») البند الصغير جداً لحاله ما بيوفّر: تكلفة المراجعة والدمج ثابتة ⇐ ملفّ واحد + خطوتين أو أقلّ + بلا اختبار جديد
    بيروح للخارجي بس إذا معه بنود تانية مفوَّضة بنفس الأداة (بينزلوا بنفس الحزمة)، وإلّا للجلسة («⚡ أسرع أعمله من أراجعه»)."""
    for t in tools:
        dl = [it for it in t['items'] if it.get('delegable')]
        for it in dl:
            sp = it.get('spec') or {}
            tiny = len(sp.get('files') or []) <= 1 and len(sp.get('steps') or []) <= 2 and not (sp.get('new') or [])
            if tiny and len(dl) < 3:
                it['delegable'] = False; it.pop('spec', None)
                it['why'] = '⚡ صغير ولحاله بخطّته — الجلسة بتعمله أسرع من مراجعة تسليمه (A1791)'


def cap_delegation(tools):
    """سقف بالوزن (مو بعدد البنود): الشغل المفوَّض ≤ DELEG_CAP من وزن الباقي المفتوح — الأصغر أوّلاً"""
    opn = [it for t in tools for it in t['items'] if it['status'] in ('pending', 'studied', 'partial') and not it.get('stage')]
    w = lambda it: SIZE_W.get(it.get('size'), 0.5)
    lim = sum(w(it) for it in opn) * DELEG_CAP
    used = 0.0
    for it in sorted((i for i in opn if i.get('delegable')), key=w):
        if used + w(it) > lim:
            it['delegable'] = False; it['why'] = 'فوق سقف الخارجي (B1704) — للجلسة'; it.pop('spec', None)
        else:
            used += w(it)
    return round(used, 2), round(lim, 2)


def _code_delegable(it, t=None):
    if it['status'] not in ('pending', 'studied', 'partial'):
        return False, ''
    if it.get('y') == 27:   # (seq 3063) الفرز مكتوب بالجدول: العادي بس لبنوده، وبتذكرة مكتوبة (ما في مواصفة مولَّدة)
        if it['who'] != 'ext':
            return False, WHO27[it['who']]
        if it['id'] not in deleg_specs():
            return False, '🤖 لكلاود العادي — تذكرته بتنكتب لمّا يجي دوره'
    pk = pkg_items().get(it['id'])
    if pk and pk['state'] == 'verified':
        return False, 'انعمل بحزمة ' + pk['package'] + ' (متحقّق) — ممنوع يتكلّف من جديد'
    if pk and pk['state'] in ('issued', 'waiting', 'needs_fix', 'review'):
        return False, 'عنده حزمة ' + pk['package'] + ' (' + pk['state'] + ') — ما بتنبعت حزمة تانية'
    sp = deleg_specs().get(it['id'])
    if sp and sp.get('session'):
        if 'مو شرط' in sp['session']:
            it['side_stage'] = True   # (A1824) مرحلة جانبيّة ما بتوقّف اللي بعدها (فحص P55 بيقراها)
        return False, '🧠 للجلسة (من الدراسة): ' + sp['session'][:80]
    if sp:
        if sp.get('missing'):
            return False, 'مواصفته فيها ملفّ مو موجود: ' + ' · '.join(sp['missing'])
        it['spec'] = sp
        return True, 'مواصفة مكتوبة (ملفّات · خطوات · قبول · مزالق) — ' + ('دراسة docs/studies/' + it['parent'] + '.md' if it.get('parent') else 'حزم_Claude_العادي.md')
    # (B1708 «عطيه كمان شغل واضح … طلبات واضحة وحرفية» · «مابدها ابداع») طلبات المالك الحرفية الواضحة بلا ابتكار ولا مال/مخزون ⇐ للخارجي بمواصفة مولَّدة
    if t is not None and it['id'] in CLEAR_OWNER and not it.get('loose'):
        sp = auto_spec(it, t)
        if sp:
            it['spec'] = sp
            return True, 'طلب المالك حرفي وواضح (بلا ابتكار) — مواصفة مولَّدة (B1708)'
    # (A1768 · حزمة GMT-PKG-0039: العامل رجّع «الهدف gmt-shell.js … sw.js محظور … gmt-core.js … ١٧ ألف سطر … الصفحات غير مرفقة» لـ٧ بنود من ٧)
    # المواصفة المولَّدة ما بتنفع لبند بيلمس ملفّ محمي أو بيدمج/بيقسّم/بيوحّد شي (قرار معماري) أو بيسمّي ملفّ مو موجود ⇐ طابور الدراسة بالجلسات
    _ttl = it.get('title') or ''
    if re.search(r'\b(sw|gmt-core|gmt-config|gmt-shell)\.js\b|gmt-shell', _ttl):
        return False, 'بيلمس ملفّ محمي (sw/gmt-core/gmt-config/gmt-shell) — بدّه دراسة بالجلسة'
    if re.search(r'تقسيم|lazy|بدل \S*\d|بدل `|موحّد|توحيد|واحد بدل|مصفوفة|كلّ صفحات|بكلّ صفحة|كلّ زرّ|إيموجي|أيقونات النظام|بكلّ النظام|مكوّن .* مشترك', _ttl):
        return False, 'قرار معماري (دمج/تقسيم/توحيد عبر ملفّات كتير) — بدّه دراسة بالجلسة'
    if re.search(r'تيليغرام|تلغرام|Push خارجي|Edge Function|من البوت', _ttl):
        return False, 'بيحتاج Edge Function/بوت وأسرار مو بالحزمة (P57 · NOTIF-F01) — بدّه دراسة بالجلسة'
    _miss = [f for f in re.findall(r'[\w\u0600-\u06FF-]+\.(?:html|js|py)', _ttl) if not os.path.exists(os.path.join(ROOT, f))]
    if _miss:
        return False, 'بيسمّي ملفّ مو موجود: ' + ' · '.join(_miss) + ' — بدّه دراسة بالجلسة'
    # (B1677) مواصفة مولَّدة من الخطّة
    # (B1707 «الاشياء عندك طلبات واضحة اشلفا للشغل على كلاود العادي لو بلا دراسة بس تكون واضحة وما بدها تخطيط») البند ص/و الجزئي ⇐ بينعطى بمواصفة مولَّدة (الأحمر والمعلّق بيضلّوا للجلسة)
    if t is None or it.get('loose') or (it['status'] == 'partial' and (it.get('size') not in ('ص', 'و') or t.get('code') == 'BRAIN' or it['id'] == 'CAT-F01')):
        return False, 'للجلسة'
    # (B1683 «تكون موسعه مو طلب خفيف») البند المدروس (🔬) بينعطى مهما كان حجمه — دراسته مكتوبة بخلفيّته
    if it['size'] not in ('ص', 'و') and it['status'] != 'studied':
        return False, 'كبير بلا دراسة مكتوبة — للجلسة (Sonnet إذا مدروس · Opus إذا بدّه دراسة)'
    if re.search(r'دراس|ناطر|بانتظار|بعد [A-Z]{2,6}-', it.get('status_txt') or '') and it['status'] != 'studied':
        return False, 'ناطر دراسة أو بند تاني — للجلسة'
    if it['arm'] in ('دراسات', 'مراحل'):
        return False, 'دراسة/مرحلة — للجلسة'
    if '❓' in (it.get('deps') or ''):
        return False, 'ناطر قرارك'
    if SENSITIVE.search(it['title']):
        return False, 'خطّ أحمر (مال/قاعدة/مخزون/أسرار) — للجلسة'
    sp = auto_spec(it, t)
    if not sp:
        return False, 'ملفّاته مو موجودة — للجلسة'
    it['spec'] = sp
    return True, 'بند خطّة واضح — مواصفة مولَّدة من الخطّة (B1677)'


def delegable_old(it):
    if it['status'] not in ('pending', 'studied'):
        return False, ''
    if it['size'] not in ('ص', 'و'):
        return False, 'كبير — بدّه دراسة بالجلسة'
    if '❓' in it['deps'] or it['status'] == 'owner':
        return False, 'ناطر قرارك'
    if SENSITIVE.search(it['title']):
        return False, 'يمسّ المال/القاعدة/الأمان — بالجلسة الأساسية'
    return True, 'صغير ومحصور — ممكن ذراع خارجي بحزمة + مراجعة الجلسة'


def status_of(cell):
    c = cell.strip()
    # (seq 2555) «ختم»: الجلسة تحقّقت وختمت البند بآخر الخانة — الختم هو الحكم الأخير، مو أوّل رمز انكتب قبل شهر
    m = re.search(r'\*\*ختم [A-Z]\w*(?: \(seq \d+\))?:\*\*\s*(✅|🔒) مختوم(?![^|]*\*\*ختم )', c)
    if m:
        return 'done' if m.group(1) == '✅' else 'cancelled'   # 🔒 = مسكّر بقرار المالك ⇒ ما بينعدّ لا إلنا ولا علينا
    head = c[:3]
    if '✅' in head:
        return 'done'
    if '🟡' in head or '◐' in head:
        return 'partial'
    if '❓' in head:
        return 'owner'
    if c.startswith('🗓️ انتقل لخطط 2027'):   # (seq 3046) ناطر المالك ⇒ خطّة السنة الجاية، ما بينعدّ بنسبة 2026
        return 'cancelled'
    if '♾' in head:   # (seq 3024) بند دايم (صندوق أخطاء يومي) — ما بيخلص ⇒ ما بينعدّ بالنسبة
        return 'cancelled'
    if '⛔' in head or '🚫' in head or 'ملغ' in c[:12]:
        return 'cancelled'
    if '🔬' in head:
        return 'studied'
    if '⏸' in head:
        return 'deferred'
    return 'pending'


# ─────────────────────────── ١) الخطط (حسب الأداة)
def parse_plans(text=None):
    src = 'docs/الخطط/حسب_الأداة.md'
    s = text if text is not None else read(P(src))
    # تقسيم الجلستين
    split = {}
    for line in s.split('\n'):
        m = re.match(r'^> \| \*\*([AB])\*\*', line)
        if m:
            for code in re.findall(r'`([A-Z]{2,6})(?:[/`])', line):
                split.setdefault(code, m.group(1))
    tools, cur, seen = [], None, set()
    lines = s.split('\n')
    for i, line in enumerate(lines):
        m = re.match(r'^## (\S+)\s+الأداة\s+([^\s—]+)[^—]*—\s*(.+?)\s+`([A-Z]{2,6})`', line)
        if m:
            cur = {'code': m.group(4), 'num': m.group(2), 'icon': m.group(1), 'name': clean(m.group(3), 60),
                   'files': clean(line[m.end():], 200).strip('() '), 'line': i + 1, 'items': []}
            cur['session'] = split.get(cur['code'], '')
            tools.append(cur)
            continue
        if line.startswith('## ') and cur and not m:
            if re.match(r'^## (👻|📎|🔚)', line):
                cur = None
            continue
        if not cur:
            continue
        rm = re.match(r'^\| *(?:`|\*\*)?([A-Z]{2,6}-[A-Z]?\d+[a-z]?)(?:`|\*\*)? *\|', line)
        if rm:
            cells = [c.strip() for c in line.strip().strip('|').split('|')]
            iid = rm.group(1)
            if len(cells) < 4:   # (س2579) كان البند يضيع بصمت من المركز والمراجعات
                print('⚠️ بند ناقص خانات (بدّه ٤ على الأقلّ) سطر %d: %s' % (i + 1, iid), file=sys.stderr)
                continue
            key = iid
            if key in seen:
                key = iid + '·' + str(i + 1)
            seen.add(key)
            st_cell = cells[-1]
            size = clean(cells[3])[:1] if len(cells) >= 6 else ''
            it = {'id': iid, 'title': clean(cells[1], 260), 'src': clean(cells[2], 80) if len(cells) >= 5 else '',
                  'size': size if size in SIZE_W else '', 'deps': clean(cells[4], 80) if len(cells) >= 6 else '',
                  'status': status_of(st_cell), 'status_txt': clean(st_cell, 90), 'line': i + 1}
            # البند المكتوب «✅» داخل نصّه (مثل PUR-F02 «✅ `29a3`») = منجز حتى لو الخانة الأخيرة غير ذلك
            if it['status'] == 'pending' and cells[1].lstrip().startswith('✅'):
                it['status'] = 'done'
            cur['items'].append(it)
            continue
        # بنود خارج الجداول: «> 🆕 **PUR-D11 …» · «- ✅ **PUR-B1 …»
        om = re.match(r'^(?:>\s*)?(?:-\s*)?(✅|🆕|⏳|🟡|❓)?\s*\*\*([A-Z]{2,6}-[A-Z]?\d+)\b', line)
        if om and om.group(2) not in seen:
            iid = om.group(2)
            seen.add(iid)
            mark = om.group(1) or ''
            st = {'✅': 'done', '🟡': 'partial', '❓': 'owner'}.get(mark, 'pending')
            cur['items'].append({'id': iid, 'title': clean(line.lstrip('>- '), 260), 'src': '', 'size': '', 'deps': '',
                                 'status': st, 'status_txt': mark, 'line': i + 1, 'loose': True})
    # (B1695 «انهي كل الدراسه … لحتى تصير العمليه وابلش انا تنزيلهم») مراحل الدراسة المراجَعة ⇐ بنود بالخطّة تحت البند الأمّ
    specs = deleg_specs()
    for t in tools:
        t['files_ok'] = tool_files(t)   # (A1715/A1725/A1824 · 404 gmt-shell.js/gmt-carrier.js) ملفّات الأداة الموجودة فعلاً — المركز ما بيطلب غيرها
        have = {it['id'] for it in t['items']}
        out = []
        for it in t['items']:
            out.append(it)
            if it['id'] not in REVIEWED:
                continue
            if it['status'] == 'pending':
                it['status'] = 'studied'
            for sid in sorted(k for k in specs if re.match(re.escape(it['id']) + r'[a-z]$', k) and k not in have):
                sp = specs[sid]
                out.append({'id': sid, 'title': clean(sp['title'] or sid, 260), 'src': 'docs/studies/' + it['id'] + '.md', 'size': sp.get('size') if sp.get('size') in SIZE_W else 'ص',
                            'deps': it['id'], 'status': 'done' if (it['status'] == 'done' or sp.get('done')) else 'cancelled' if it['status'] == 'cancelled' else 'pending', 'status_txt': ('✅ ' + sp['done']) if sp.get('done') else ('📝 مرحلة من دراسة ' + it['id']),
                            'line': it['line'], 'stage': True, 'parent': it['id']})
        t['items'] = out
    if text is None:
        open_2027(tools)
    # (A1846 «رفاع وحدث») تذاكر docs/الخطط/حزم/*.md اللي مو بجداول الخطّة ⇐ بنود جاهزة للتنفيذ الخارجي تحت أداتها
    allids = {it['id'] for t in tools for it in t['items']}
    bycode = {t['code']: t for t in tools}
    for sid, src in sorted(PKG_IDS.items()):
        if sid in allids or sid not in specs:
            continue
        pre = sid.split('-')[0]; t = bycode.get({'ADM': 'ADMIN'}.get(pre, pre))
        if not t:
            continue
        sp = specs[sid]
        t['items'].append({'id': sid, 'title': clean(sp['title'] or sid, 260), 'src': src, 'size': sp.get('size') if sp.get('size') in SIZE_W else 'و',
                           'deps': '', 'status': 'done' if sp.get('done') else 'pending', 'status_txt': ('✅ ' + sp['done']) if sp.get('done') else '📦 حزمة جاهزة',
                           'line': 0, 'pkg': True})
    for t in tools:
        for it in t['items']:
            it['arm'] = arm_of(it['id'])
            it['delegable'], it['why'] = delegable(it, t)
        # (٢٠ ك١ — طلب المالك «منجز X · باقي Y · منها لكلاود العادي Z») تذكرة حزمة بمعرّف «<بند><حرف>» وأبوها موجود بنفس الأداة = **مرحلة** من أبيها
        # (مو بند وزنه مستقلّ) ⇐ ما بتنفخ المقام ولا بتكرّر عدّ نفس الشغل، وبيتقدّم أبوها بنسبة مراحله الخالصة.
        _ids = {x['id'] for x in t['items']}
        for it in t['items']:
            if it.get('pkg') and not it.get('stage'):
                m = re.match(r'^(.*\d)([a-z])$', it['id'])
                if m and m.group(1) in _ids and m.group(1) != it['id']:
                    it['stage'] = True; it['parent'] = m.group(1)
        t['arms'] = dict(collections.Counter(it['arm'] for it in t['items']))
        w_all = w_done = 0.0
        cnt = collections.Counter()
        y27 = any(it.get('y') == 27 for tt in tools for it in tt['items'])
        if y27:   # (seq 3063) النسبة للسنة الشغّالة · 2026 أرشيف
            old = [it for it in t['items'] if it.get('y') != 27 and not it.get('stage')]
            t['y26'] = {'done': sum(1 for i in old if i['status'] == 'done'), 'all': sum(1 for i in old if i['status'] != 'cancelled')}
            t['n27'] = sum(1 for i in t['items'] if i.get('y') == 27)
        for it in t['items']:
            if y27 and it.get('y') != 27:
                continue
            cnt[it['status']] += 1
            if it['status'] == 'cancelled' or it.get('stage'):
                continue
            w = SIZE_W.get(it['size'], 0.5)
            w_all += w
            stg = [x for x in t['items'] if x.get('parent') == it['id']]
            if stg and it['status'] != 'done':   # (B1695) البند المدروس بيتقدّم بنسبة مراحله الخالصة
                w_done += w * sum(CREDIT.get(x['status'], 0.0) for x in stg) / len(stg)
            else:
                w_done += w * CREDIT.get(it['status'], 0.0)
        t['counts'] = dict(cnt)
        t['weight'] = round(w_all, 2)
        t['done_weight'] = round(w_done, 2)
        t['progress'] = round(100 * w_done / w_all, 1) if w_all else (100.0 if y27 else 0.0)
        t['remaining_batches'] = round(w_all - w_done, 2)
    return tools, src


# (seq 2719) خطط 2027: قائمة لحالها — بتنعرض وما بتدخل بأيّ نسبة ولا بأيّ طابور تنفيذ
def parse_2027(text=None, qtext=None):
    """(seq 2719 · 3052) خطط 2027: كلّ بند بخطّته، وشو ناطر (جواب · إيد المالك · جاهز)، وبيحتمل كلاود العادي ولا لأ (عمود «كلاود العادي» بالجدول)."""
    f, qf = P('docs/الخطط/خطط_2027.md'), P('docs/الخطط/2027/خطة_قرارات_المالك_2027.md')
    s = text if text is not None else (read(f) if os.path.exists(f) else '')
    q = qtext if qtext is not None else (read(qf) if text is None and os.path.exists(qf) else '')
    out, cc, wc = [], None, None
    for ln, line in enumerate(s.split('\n'), 1):
        c = [x.strip() for x in line.strip().strip('|').split('|')] if line.startswith('|') else []
        if len(c) >= 6 and c[0] == 'المعرّف':
            cc = c.index('كلاود العادي') if 'كلاود العادي' in c else None
            wc = c.index('مين بيشتغل') if 'مين بيشتغل' in c else None
        if len(c) >= 6 and re.match(r'^[A-Z]{2,6}-[A-Z]?\d+[a-z]?$', c[0]):
            st = c[-1]
            v = c[cc] if cc is not None and len(c) > cc else ''
            w = c[wc] if wc is not None and len(c) > wc else ''
            out.append({'id': c[0], 'plan': c[0].split('-')[0], 'title': clean(c[1], 260), 'full': clean(c[1]), 'line': ln, 'src': clean(c[2], 80), 'size': c[3], 'dep': clean(c[4], 60), 'status_txt': clean(st, 60),
                        'who': 'ext' if 'العادي' in w else 'sonnet' if 'Sonnet' in w else 'owner' if 'إنت' in w else 'opus' if 'Opus' in w else '', 'half': '◐' in st[:3],
                        'wait': 'done' if '✅' in st[:3] else 'ask' if '❓' in st else 'hand' if '🖐' in st else 'ready', 'cc': 'yes' if v.startswith('نعم') else 'after' if v.startswith('بعد') else 'no', 'cc_txt': clean(v, 90)})
    part = ''
    for line in q.split('\n'):
        if line.startswith('## '):
            part = line
        m = re.match(r'^- \[([ xX])\] \*\*(Q-\d+) — (.+?)\*\*', line)
        if m:
            out.append({'id': m.group(2), 'plan': 'Q', 'title': clean(m.group(3), 200), 'src': 'خطّة قرارات المالك', 'size': '', 'dep': '', 'status_txt': '', 'wait': 'done' if m.group(1) != ' ' else 'hand' if 'يدويّة' in part else 'ask', 'cc': 'no', 'cc_txt': ''})
    return out


WHO27 = {'ext': '🤖 كلاود العادي', 'sonnet': '⚡ كلاود كود · Sonnet', 'opus': '🧠 كلاود كود · Opus', 'owner': '👤 إنت'}
NEW27 = {'CEN': ('🏬', 'المراكز المعتمدة والمسوّقين')}


def open_2027(tools):
    """(seq 3063 · 3064) خطط 2027 صارت هي الشغّالة: بنودها بتدخل بأدواتها (y=27) بنفس قواعد 2026 — النسبة والتفويض والحزم.
    بنود 2026 بتضلّ جنبها أرشيف وما بتنعدّ بالنسبة. بند انتقل من 2026 (ملغى هناك) ⇐ بيضلّ سطر 2027 بس."""
    rows = [r for r in parse_2027() if r.get('who')]
    if not rows:
        return tools
    ids, by = {r['id'] for r in rows}, {t['code']: t for t in tools}
    for t in tools:
        for it in [i for i in t['items'] if i['id'] in ids and i['status'] != 'cancelled']:   # نفس الرقم خلص بـ2026 (CAT-F30) ⇐ الجاي منه جزء جديد
            print('ℹ️ %s خالص بـ2026 وإله تكملة بـ2027' % it['id'], file=sys.stderr)
        t['items'] = [i for i in t['items'] if i['id'] not in ids]
    for r in rows:
        t = by.get(r['plan'])
        if not t:
            ic, nm = NEW27.get(r['plan'], ('🗓️', r['plan']))
            t = by[r['plan']] = {'code': r['plan'], 'num': str(len(tools) + 1), 'icon': ic, 'name': nm, 'files': '', 'files_ok': [], 'line': 0, 'session': 'A', 'items': []}
            tools.append(t)
        t['items'].append({'id': r['id'], 'title': r['title'], 'src': r['src'], 'size': r['size'] if r['size'] in SIZE_W else '', 'deps': '' if r['dep'] == '—' else r['dep'],
                           'status': 'done' if r['wait'] == 'done' else 'partial' if r['half'] else 'pending' if r['wait'] == 'ready' else 'owner',
                           'status_txt': '' if r['wait'] == 'ready' else r['status_txt'], 'line': r['line'], 'y': 27, 'who': r['who'], 'wait': r['wait'], **({'full': r['full']} if len(r['full']) > len(r['title']) else {})})
        t['line27'] = min(t.get('line27') or r['line'], r['line'])
    return tools


def log27(tools):
    """(seq 3068 «متل الخطط القديمة الها سجل تقدم») سجلّ التقدّم من تاريخ ملفّ الخطّة نفسه (git) — ما في ملفّ سجلّ ينكتب بالإيد ولا يضيع بالدمج.
    لكلّ بند: أوّل مرّة ظهر وأوّل مرّة وصل لكلّ حالة ⇒ حدث بتاريخه، ومعه نسبة الخطّة والنسبة العامّة قبله وبعده."""
    f = 'docs/الخطط/خطط_2027.md'
    items = {i['id']: (t['code'], i) for t in tools for i in t['items'] if i.get('y') == 27 and i['status'] != 'cancelled'}
    st = lambda r: 'done' if r['wait'] == 'done' else 'partial' if r.get('half') else r['wait']
    vers = []
    for line in git('log', '--format=%h|%aI', '--since=2026-12-26T00:00:00Z', '--', f).split('\n'):
        if '|' in line:
            h, at = line.split('|')
            txt = git('show', h + ':' + f)
            if 'مين بيشتغل' in txt:
                vers.append((datetime.datetime.fromisoformat(at).astimezone(datetime.timezone.utc).isoformat(timespec='seconds'), h, {r['id']: st(r) for r in parse_2027(txt, '')}))
    vers.sort(key=lambda v: v[0])
    now = {k: st(dict(i, half=i['status'] == 'partial')) for k, (_, i) in items.items()}
    vers.append((datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'), '', now))
    opened, base = vers[0][0], vers[0][2]
    first, ev = {}, []
    def add(k, prev, v, at, h):
        ev.append({'at': at, 'c': h, 'tool': items[k][0], 'id': k, 'from': prev or '', 'to': v, 'ver': (re.search(r'\bb\d{3,5}\b', items[k][1].get('status_txt') or '') or [''])[0] if v == 'done' else ''})
    for at, h, m in vers:
        for k, v in m.items():
            if k in items and v not in first.setdefault(k, collections.OrderedDict()):
                first[k][v] = (at, h)
    for k, seen in first.items():
        prev = None
        for v, (at, h) in seen.items():
            if prev is None and k in base:
                prev = v; continue          # حالته يوم الفتح
            if v in ('done', 'partial') and now[k] not in (('done',) if v == 'done' else ('done', 'partial')):
                continue                    # رجع انفتح ⇐ ما بينحسب إنجاز
            if v == 'partial' and prev == 'done':
                continue                    # خلص ⇐ صار جزئي ⇐ خلص: بيضلّ خالص من أوّل مرّة
            add(k, prev, v, at, h)
            prev = v
        if prev != now[k]:                  # رجع لحالة كان فيها قبل ⇐ من أوّل نسخة بآخر مرّة رجع فيها
            z = vers[-1]
            for x in reversed(vers):
                if x[2].get(k) != now[k]: break
                z = x
            add(k, prev, now[k], z[0], z[1])
    ev.sort(key=lambda e: (e['at'], e['tool'], e['id']))
    cur = {k: base[k] for k in items if k in base}
    # بند عنده مراحل من 2026: نسبة مراحله الخالصة محسوبة من يوم الفتح، متل حساب الخطّة نفسها
    sub = {}
    for t in tools:
        for k in [i['id'] for i in t['items'] if i['id'] in items]:
            g = [x for x in t['items'] if x.get('parent') == k]
            if g:
                sub[k] = sum(CREDIT.get(x['status'], 0.0) for x in g) / len(g)
    def pct(code=None):
        L = [(SIZE_W.get(items[k][1]['size'], 0.5), 1.0 if v == 'done' else sub.get(k, CREDIT.get(v, 0.0))) for k, v in cur.items() if code in (None, items[k][0])]
        w = sum(a for a, _ in L)
        return round(100 * sum(a * b for a, b in L) / w, 1) if w else 0.0
    out = {'opened': opened, 'all0': pct(), 'n0': len(cur), 'tools0': {c: pct(c) for c in {v[0] for v in items.values()}}, 'done0': sorted(k for k, v in cur.items() if v == 'done')}
    for e in ev:
        a, b = pct(e['tool']), pct()
        cur[e['id']] = e['to']
        e.update({'p0': a, 'p1': pct(e['tool']), 'a0': b, 'a1': pct()})
    out['events'] = ev
    return out


# ─────────────────────────── ٢) المهام (TASK_REGISTRY)
def parse_tasks():
    src = 'TASK_REGISTRY.md'
    s = read(P(src))
    out = []
    blocks = re.split(r'\n(?=### TASK-)', s)
    for b in blocks:
        m = re.match(r'### (TASK-[A-Z]?\d+[a-z]?)\s*—\s*(.+)', b)
        if not m:
            continue
        st = re.search(r'\*\*الحالة:\*\*\s*`([A-Z_]+)`', b)
        ow = re.search(r'\*\*المالك:\*\*\s*`?([^`·\n]+)', b)
        ver = re.search(r'gmt-v(\d{8}[a-z]\d+)', b)
        stv = st.group(1) if st else ''
        if not stv:   # الحالة مكتوبة بالعنوان: «— ✅ gmt-v…» / «⏳»
            t0 = m.group(2)
            tm = re.search(r'⇐\s*`([A-Z_]+)`', b.split('\n')[0])   # (seq 3024) «⇐ `COMPLETED`» بالعنوان
            if tm:
                t0 = ''
            stv = tm.group(1) if tm else 'COMPLETED' if '✅' in t0 else 'IN_PROGRESS' if ('⏳' in t0 or '🟡' in t0) else 'UNMARKED'
        out.append({'id': m.group(1), 'title': clean(m.group(2), 200), 'status': stv,
                     'session': sess_of(ow.group(1) if ow else '') or (m.group(1)[5] if re.match(r'TASK-[ABC]', m.group(1)) else ''),
                     'version': ver.group(1) if ver else ''})
    return out, src


# ─────────────────────────── ٣) رسائل المالك (الأرشيف الحرفي)
CAT = {'١': 'برومبتات وطريقة العمل والدستور', '٢': 'طلبات تحديث وميزات', '٣': 'أخطاء وتصليحات'}


def parse_archive():
    d = P('docs', 'أرشيف_المالك')
    msgs = []
    for fn in sorted(os.listdir(d)):
        if not fn.endswith('.md') or fn == 'README.md':
            continue
        s = read(os.path.join(d, fn))
        cat = CAT.get(fn[:1], clean(fn[2:-3].replace('_', ' '), 40))
        for b in re.split(r'\n(?=### م-)', s):
            m = re.match(r'### (م-[A-Z]?\d+)\s*·\s*([0-9-]+)(?:\s+([0-9:]+))?[^·]*·\s*الجلسة\s+(\S+)', b)
            if not m:
                continue
            meta = b.split('\n', 3)[2] if b.count('\n') >= 2 else ''
            seq = re.search(r'seq\s+([A-Z]?\d+)', meta)
            kind = re.search(r'النوع:\s*(\S+)', meta)
            tasks = re.search(r'المهام:\s*([^·*]+)', meta)
            st = re.search(r'الحالة:\s*([^*]+)\*\*', meta)
            body = re.search(r'~~~~text\n(.*?)\n~~~~', b, re.S)
            txt = body.group(1) if body else ''
            priv = 'التخزين الخاصّ' in b[:600] or 'خاصّ' in meta
            msgs.append({'id': m.group(1), 'date': m.group(2), 'time': m.group(3) or '', 'session': sess_of(m.group(4)),
                         'seq': seq.group(1) if seq else '', 'kind': kind.group(1) if kind else '',
                         'tasks': clean(tasks.group(1), 80) if tasks else '', 'status': clean(st.group(1), 40) if st else '',
                         'cat': cat, 'file': 'docs/أرشيف_المالك/' + fn, 'len': len(txt),
                         'preview': clean(txt, 240), 'private_part': priv, '_txt': txt})
    return msgs


# ─────────────────────────── ٤) الإصدارات (شو الجديد)
def parse_releases():
    s = read(P('gmt-whatsnew.js')) + '\n' + (read(P('gmt-whatsnew-old.js')) if os.path.exists(P('gmt-whatsnew-old.js')) else '')   # (CRIT-F06) القديم بملفّ لحاله
    out = []
    batches = [(m.start(), m.group(1)) for m in re.finditer(r'دفعة\s+(gmt-v\w+)', s)]
    for m in re.finditer(r"\{\s*v:\s*(\d+),\s*tag:\s*'([^']*)',\s*at:\s*'([^']+)',\s*t:\s*'((?:[^'\\]|\\.)*)'", s):
        b = next((v for pos, v in reversed(batches) if pos < m.start()), '')
        out.append({'v': int(m.group(1)), 'tag': m.group(2), 'at': m.group(3), 'title': clean(m.group(4).replace("\\'", "'"), 200), 'batch': b})
    out.sort(key=lambda r: r['v'], reverse=True)
    return out


# ─────────────────────────── ٥) نشاط الجلستين (git)
def parse_git(limit=600):
    raw = git('log', '-n', str(limit), '--date=iso-strict', '--name-only',
              '--format=@@%h|%ad|%s|%(trailers:key=Claude-Session,valueonly,separator=)')
    commits = []
    for chunk in raw.split('@@')[1:]:
        lines = chunk.strip('\n').split('\n')
        head = lines[0].split('|', 3)
        if len(head) < 4:
            continue
        files = [l for l in lines[1:] if l.strip()]
        commits.append({'h': head[0], 'at': head[1], 'subject': clean(head[2], 160), 'session': sess_at(head[3], head[1]) or '—',
                        'files': files[:60], 'nfiles': len(files)})
    sessions = {}
    for c in commits:
        s = sessions.setdefault(c['session'], {'commits': 0, 'last_at': '', 'last_subject': '', 'recent': []})
        s['commits'] += 1
        if not s['last_at']:
            s['last_at'], s['last_subject'] = c['at'], c['subject']
        if len(s['recent']) < 12:
            s['recent'].append({k: c[k] for k in ('h', 'at', 'subject', 'nfiles')})
    # تعارض محتمل: نفس الملفّ عدّلته جلستان خلال آخر ٧ أيّام (القسم الخامس-٣)
    now = datetime.datetime.now(datetime.timezone.utc)
    touch = collections.defaultdict(lambda: collections.defaultdict(str))
    for c in commits:
        try:
            at = datetime.datetime.fromisoformat(c['at'])
        except Exception:
            continue
        if (now - at).days > 7 or c['session'] not in ('A', 'B', 'C') or c['nfiles'] > 25:   # >٢٥ ملفّ = رفع ?v= جماعي (ضجيج)
            continue
        for f in c['files']:
            if not touch[f][c['session']]:
                touch[f][c['session']] = c['at']
    COORD = re.compile(r'^(docs/|handoffs/|TASK_REGISTRY|tests/harness/_rb/|data/|img/)|\.(png|jpe?g|webp|mp4)$')   # ملفّات تنسيق مشتركة بطبيعتها
    shared = [{'file': f, 'by': dict(v), 'code': not COORD.match(f)} for f, v in touch.items() if len(v) > 1]
    shared.sort(key=lambda x: (x['code'], max(x['by'].values())), reverse=True)
    for c in commits:
        c['files'] = c['files'][:12]
    totals = collections.Counter(l.strip().split()[-1] if l.strip() else '' for l in
                                 git('log', '--format=%(trailers:key=Claude-Session,valueonly)').split('\n'))
    tot = {sess_of(k) or '—': v for k, v in totals.items() if k}
    return commits[:200], sessions, shared[:60], tot


# ─────────────────────────── ٦) الدروس (أنماط التصحيحات)
def parse_lessons():
    s = read(P('docs', 'أنماط_تصحيحات_المالك.md'))
    out = []
    for line in s.split('\n'):
        m = re.match(r'^\| *(P\d+) *\|', line)
        if m:
            c = [x.strip() for x in line.strip().strip('|').split('|')]
            out.append({'id': c[0], 'pattern': clean(c[1], 200), 'examples': clean(c[2], 120) if len(c) > 2 else '',
                        'rule': clean(c[3], 260) if len(c) > 3 else '', 'check': clean(c[4], 120) if len(c) > 4 else ''})
    return out


# ─────────────────────────── ٧) قيد العمل الآن
def parse_inprogress():
    s = read(P('docs', 'التسليم_الشامل.md'))
    m = re.search(r'## ١\) قيد العمل الآن(.*?)\n## ', s, re.S)
    out = []
    if m:
        for line in m.group(1).split('\n'):
            if line.startswith('|') and not line.startswith('|---') and 'الجلسة / النموذج' not in line:
                c = [x.strip() for x in line.strip().strip('|').split('|')]
                if len(c) >= 3:
                    out.append({'who': clean(c[0], 80), 'session': sess_of(c[0]) or ('B' if '**B**' in c[0] else ''),
                                'what': clean(c[1], 600), 'status': clean(c[2], 60), 'at': clean(c[3], 40) if len(c) > 3 else ''})
    return out


# ─────────────────────────── م٢) خريطة العلاقات (B1577 · seq B1594 «كمّل وتوسّع»)
IDRX = re.compile(r'\b([A-Z]{2,6}-[A-Z]?\d+[a-z]?)\b')


def relations(tools):
    codes = {t['code'] for t in tools}
    owner = {}
    for t in tools:
        for it in t['items']:
            owner.setdefault(it['id'], t['code'])
    dependents = collections.defaultdict(set)
    matrix = collections.Counter()
    for t in tools:
        for it in t['items']:
            txt = it['deps'] + ' ' + it['title']
            refs = {r for r in IDRX.findall(txt) if r != it['id'] and r in owner}
            tcodes = {c for c in re.findall(r'\b([A-Z]{2,6})\b', it['deps']) if c in codes and c != t['code']}
            it['refs'] = sorted(refs)
            it['tool_refs'] = sorted(tcodes)
            for r in refs:
                dependents[r].add(it['id'])
                if owner[r] != t['code']:
                    matrix[(t['code'], owner[r])] += 1
            for c in tcodes:
                matrix[(t['code'], c)] += 1
    status = {it['id']: it['status'] for t in tools for it in t['items']}
    for t in tools:
        for it in t['items']:
            it['dependents'] = sorted(dependents.get(it['id'], ()))

    def reach(i, seen):
        for d in dependents.get(i, ()):
            if d not in seen:
                seen.add(d); reach(d, seen)
        return seen
    blockers = []
    for i, ds in dependents.items():
        if status.get(i) in ('done', 'cancelled'):
            continue
        # «ناطره» = بند لسّا مو منجز بس (المنجز ما عاد ناطر حدا)
        wait = sorted(x for x in reach(i, set()) if status.get(x) not in ('done', 'cancelled'))
        if not wait:
            continue
        blockers.append({'id': i, 'tool': owner.get(i, ''), 'status': status.get(i, ''), 'direct': sum(1 for x in ds if status.get(x) not in ('done', 'cancelled')),
                         'total': len(wait), 'waiting': wait[:30]})
    blockers.sort(key=lambda b: (-b['total'], -b['direct']))
    # الملفّات: ملفّ مذكور بعنوان أكتر من أداة ⇐ تغييره بيأثّر عليهم كلّهم
    fmap = collections.defaultdict(set)
    for t in tools:
        for f in re.findall(r'([\w؀-ۿ-]+\.(?:html|js)|gmt-[a-z0-9-]+)', t['files']):
            f = re.sub(r'^[\u0600-\u06FF]+\u0640(?=[A-Za-z])', '', f)
            f = f if '.' in f else f + '.js'
            fmap[f].add(t['code'])
    shared_files = sorted(({'file': f, 'tools': sorted(v)} for f, v in fmap.items() if len(v) > 1), key=lambda x: -len(x['tools']))
    return {'matrix': [{'from': a, 'to': b, 'n': n} for (a, b), n in matrix.most_common()],
            'blockers': blockers[:40], 'shared_files': shared_files,
            'edges': sum(len(v) for v in dependents.values())}


# ─────────────────────────── م٣) ربط الرسالة بالتنفيذ + الطلبات المتكرّرة (B1575 §٦ و§٩)
SEQRX = re.compile(r'(?<![\d.\w])[AB]?(\d{3,4})(?!\d)')


def link_messages(tools, msgs, tasks=()):
    """رسالة ⇐ تنفيذ: (١) بند بالخطط بيذكر seq بخانة «المصدر» · (٢) خانة «المهام» بالأرشيف (TASK-… أو معرّف بند) — seq B1595."""
    tstat = {t['id']: t['status'] for t in tasks}
    istat = {it['id']: it['status'] for t in tools for it in t['items']}
    by_seq = collections.defaultdict(list)
    for t in tools:
        for it in t['items']:
            for n in set(SEQRX.findall(it['src'] + ' ' + it['title'][:0])):
                by_seq[int(n)].append([it['id'], it['status']])
    linked = 0
    for m in msgs:
        n = re.sub(r'\D', '', m['seq'])
        its = list(by_seq.get(int(n), [])) if n else []
        have = {x[0] for x in its}
        for i in IDRX.findall(m.get('tasks', '')):
            if i in istat and i not in have:
                its.append([i, istat[i]]); have.add(i)
        m['items'] = its
        m['tlinks'] = [[t, tstat[t]] for t in dict.fromkeys(re.findall(r'TASK-[A-C]?\d+', m.get('tasks', ''))) if t in tstat]
        if m['items'] or m['tlinks']:
            linked += 1
    req = [m for m in msgs if m['kind'] in ('request', 'note', '')]
    unlinked = sorted((m for m in req if not m['items'] and not m['tlinks'] and m['len'] > 25 and 'منفّذ' not in m['status']),
                      key=lambda m: m['date'] + m['time'], reverse=True)
    return {'linked': linked, 'requests': len(req), 'requests_linked': sum(1 for m in req if m['items']),
            'requests_linked_task': sum(1 for m in req if m['tlinks'] and not m['items']),
            'requests_linked_any': sum(1 for m in req if m['items'] or m['tlinks']),
            'unlinked_recent': [{'id': m['id'], 'seq': m['seq'], 'date': m['date'], 'session': m['session'], 'status': m['status'], 'preview': m['preview'][:160]}
                                for m in unlinked[:80]]}


STOP = set('في من على عن هل لما اذا إذا هاد هذا هذه هي هو انا أنا بدي اعمل يعني كمان كل كلشي شي شو وين كيف ليش لازم بس مع حتى او أو ثم الى إلى ما مو لا يا ان أن كان صار عم رح راح فيه فيها اللي يلي ياه هيك'.split())


def toks(t):
    t = re.sub(r'[إأآا]', 'ا', t.lower()).replace('ة', 'ه').replace('ى', 'ي')
    t = re.sub(r'https?://\S+|@"[^"]*"|\[[^\]]{0,30}\]', ' ', t)   # روابط · مسارات مرفقات · طوابع واتساب
    return {w for w in re.findall(r'[\u0621-\u064A]{3,}', t) if w not in STOP}


def repeats(msgs):
    """طلبات كرّرتها أكتر من مرّة (بالكلمات المشتركة — تقريب للمعنى) · لا ندمج رسالتين متتاليتين (تتمّة لنفس الطلب)."""
    R = [m for m in msgs if m['kind'] in ('request', 'note', '') and 40 <= m['len'] <= 1500]
    T = [toks(m['_txt']) for m in R]
    inv = collections.defaultdict(list)
    df = collections.Counter()
    for i, ts in enumerate(T):
        for w in ts:
            df[w] += 1
    common = {w for w, c in df.items() if c > len(R) * 0.04}   # كلمات شائعة جداً ما بتميّز
    T = [ts - common for ts in T]
    for i, ts in enumerate(T):
        for w in ts:
            inv[w].append(i)
    parent = list(range(len(R)))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]; x = parent[x]
        return x
    pair_score = {}
    for i, ts in enumerate(T):
        if len(ts) < 5:
            continue
        cand = collections.Counter()
        for w in ts:
            for j in inv[w]:
                if j > i:
                    cand[j] += 1
        for j, inter in cand.items():
            if inter < 4 or len(T[j]) < 5:
                continue
            si, sj = re.sub(r'\D', '', R[i]['seq']), re.sub(r'\D', '', R[j]['seq'])
            if si and sj and abs(int(si) - int(sj)) <= 3:
                continue
            jac = inter / len(ts | T[j])
            if jac >= 0.3:
                parent[find(i)] = find(j)
                pair_score[(i, j)] = jac
    groups = collections.defaultdict(list)
    for i in range(len(R)):
        groups[find(i)].append(i)
    out = []
    for g in groups.values():
        if len(g) < 2:
            continue
        g.sort(key=lambda i: R[i]['date'] + R[i]['time'])
        common_w = set.intersection(*[T[i] for i in g]) if len(g) <= 6 else collections.Counter(w for i in g for w in T[i]).most_common(6)
        kw = sorted(common_w)[:8] if isinstance(common_w, set) else [w for w, _ in common_w]
        errs = sum(1 for i in g if re.search(r'خطأ حرج|🚨|Uncaught|HTTP \d{3}', R[i]['_txt']))
        out.append({'type': 'error' if errs * 2 >= len(g) else 'request', 'n': len(g), 'span': [R[g[0]]['date'], R[g[-1]]['date']], 'keywords': kw,
                    'msgs': [{'id': R[i]['id'], 'seq': R[i]['seq'], 'date': R[i]['date'], 'session': R[i]['session'], 'status': R[i]['status'],
                              'items': R[i].get('items', []), 'preview': R[i]['preview'][:160]} for i in g[:8]]})
    out.sort(key=lambda c: (-c['n'], c['span'][1]), reverse=False)
    return out[:80]


# ─────────────────────────── م٤) التقرير الأسبوعي (من السجلّ — مو من الذاكرة · B1575 §١٠)
def weekly(tools, rels, msgs, commits, L27=None):
    now = datetime.datetime.now(datetime.timezone.utc)
    since = now - datetime.timedelta(days=7)
    base_commit = git('log', '-1', '--format=%h|%ad', '--date=iso-strict', '--before=' + since.isoformat(), '--', 'docs/الخطط/حسب_الأداة.md').strip()
    if not base_commit and git('rev-parse', '--is-shallow-repository').strip() == 'true':
        # (B1976 «ليس هي اللوحة مو شغالة» — تقرير الأسبوع كلّه «جديدة» ⇐ المستودع بالحاوية مقصوص (shallow) فما بيوصل لملفّ الخطّة قبل أسبوع)
        # ⇐ نعمّق التاريخ مرّة وحدة ثمّ نعيد المحاولة، بدل ما نكتب «جديدة» لكلّ الأدوات بصمت.
        subprocess.run(['git', 'fetch', '-q', '--deepen=3000', 'origin'], cwd=ROOT, capture_output=True, timeout=170)
        base_commit = git('log', '-1', '--format=%h|%ad', '--date=iso-strict', '--before=' + since.isoformat(), '--', 'docs/الخطط/حسب_الأداة.md').strip()
    prev_tools = []
    if base_commit:
        txt = git('show', base_commit.split('|')[0] + ':docs/الخطط/حسب_الأداة.md')
        if txt:
            try:
                prev_tools, _ = parse_plans(txt)
            except Exception:
                prev_tools = []
    pmap = {t['code']: t for t in prev_tools}
    prev_status = {it['id']: it['status'] for t in prev_tools for it in t['items']}
    W = sum(t['weight'] for t in prev_tools) or 1
    prev_overall = round(100 * sum(t['done_weight'] for t in prev_tools) / W, 1) if prev_tools else None
    per_tool, done_now, new_items = [], [], []
    for t in tools:
        p = pmap.get(t['code'])
        per_tool.append({'code': t['code'], 'name': t['name'], 'session': t['session'], 'now': t['progress'], 'before': p['progress'] if p else None})
        for it in t['items']:
            ps = prev_status.get(it['id'])
            if it['status'] == 'done' and ps is not None and ps != 'done':
                done_now.append({'id': it['id'], 'tool': t['code'], 'title': it['title'][:140]})
            if ps is None and prev_tools:
                new_items.append({'id': it['id'], 'tool': t['code'], 'status': it['status'], 'title': it['title'][:140]})
    iso = since.isoformat()
    if L27:   # (seq 3068) السنة الشغّالة: المقارنة من سجلّ التقدّم (قبل أسبوع، أو يوم الفتح إذا أقرب)
        E, name = L27['events'], {i['id']: (t['code'], i) for t in tools for i in t['items']}
        old, new = [e for e in E if e['at'] < iso], [e for e in E if e['at'] >= iso]
        prev_overall = old[-1]['a1'] if old else L27['all0']
        bt = dict(L27['tools0']); bt.update({e['tool']: e['p1'] for e in old})
        per_tool = [{'code': t['code'], 'name': t['name'], 'session': t['session'], 'now': t['progress'], 'before': bt.get(t['code'], 0.0)} for t in tools if t.get('n27')]
        row = lambda e: {'id': e['id'], 'tool': e['tool'], 'status': name[e['id']][1]['status'], 'title': name[e['id']][1]['title'][:140]}
        done_now, new_items = [row(e) for e in new if e['to'] == 'done'], [row(e) for e in new if not e['from']]
        base_commit = '|' + L27['opened']
    week_rels = [r for r in rels if r['at'] >= iso]
    week_msgs = [m for m in msgs if m['date'] >= since.date().isoformat()]
    week_commits = collections.Counter(c['session'] for c in commits if c['at'] >= iso)
    return {'from': since.date().isoformat(), 'to': now.date().isoformat(), 'baseline': base_commit,
            'overall_before': prev_overall, 'per_tool': per_tool, 'done': done_now[:120], 'new_items': new_items[:120],
            'releases': [[r['v'], r['at'][:10], r['tag'], r['title']] for r in week_rels],
            'messages': {'total': len(week_msgs), 'by_session': dict(collections.Counter(m['session'] for m in week_msgs)),
                         'by_cat': dict(collections.Counter(m['cat'] for m in week_msgs))},
            'commits': dict(week_commits)}


# ─────────────────────────── م٦) جاهزية الخطط · المسارات المتوازية · الحزمة الجاية · حالة الجلسات (B1582–B1583 · seq B1595)
OPEN = ('pending', 'studied', 'partial', 'owner', 'deferred')
SIZE_ORD = {'ص': 0, 'و': 1, 'ك': 2}
ARM_ORD = ['إصلاحات', 'دفعات', 'تطوير', 'مراحل', 'دراسات', 'أخرى']


def tool_files(t):
    out = []
    for f in re.findall(r'([\w\u0600-\u06FF-]+\.(?:html|js|py|sql)|gmt-[a-z0-9-]+)', t['files']):
        f = re.sub(r'^[\u0600-\u06FF]+\u0640(?=[A-Za-z])', '', f)   # «لـinventory.html» ⇐ inventory.html
        f = f if '.' in f else f + '.js'
        # (seq A1715/A1725 · 404 «gmt-carrier.js?cc=» و«gmt-shell.js?cc=» بمركز القيادة) ملفّ مذكور بالخطّة وما إله وجود (مخطَّط أو اسم مختصر)
        #   ⇐ ما بيدخل قائمة ملفّات الحزمة — المركز كان يطلبه من الموقع للفحص ⇒ 404 ⇒ «خطأ حرج»
        if f not in out and os.path.exists(os.path.join(ROOT, f)):
            out.append(f)
    return out


_TESTS = None


def related_tests(files, cap=8):
    """الاختبارات اللي بتذكر ملفّات الأداة — بتنزل مع حزمة الخطّة للقراءة (B1651: «مع كلّ شي بيخصّه»)."""
    global _TESTS
    if _TESTS is None:
        _TESTS = {}
        d = os.path.join(ROOT, 'tests', 'harness')
        for n in sorted(os.listdir(d)):
            if n.startswith('t_') and n.endswith('.js'):
                try:
                    _TESTS[n] = open(os.path.join(d, n), encoding='utf-8').read()
                except Exception:
                    pass
    keys = [f for f in files if f.endswith(('.html', '.js')) and f not in ('gmt-core.js', 'gmt-config.js', 'sw.js')]
    hits = []
    for n, txt in _TESTS.items():
        sc = sum(txt.count(k) for k in keys)
        if sc:
            hits.append((-sc, n))
    return ['tests/harness/' + n for _, n in sorted(hits)[:cap]]


_PLAN_LINES = None


def item_details(t, tools):
    """(B1657 «اللي إنت بتعرفه وهو ما بيعرفه») ⇐ لكلّ بند: سطره الكامل بالجدول + كلّ فقرة بقسم الأداة بتذكره (الدراسة · خريطة الأثر · المزالق)."""
    global _PLAN_LINES
    if _PLAN_LINES is None:
        _PLAN_LINES = open(os.path.join(ROOT, 'docs/الخطط/حسب_الأداة.md'), encoding='utf-8').read().split('\n')
    L = _PLAN_LINES
    starts = sorted(x['line'] for x in tools)
    a = t['line']
    b = next((x for x in starts if x > a), len(L) + 1)
    sec = L[a:b - 1]
    out = {}
    for it in t['items']:
        if it['status'] in ('done', 'cancelled'):
            continue
        iid = it['id']
        rx = re.compile(r'(?<![A-Z0-9-])' + re.escape(iid) + r'(?![0-9])')
        chunks, used = [], 0
        k = 0
        while k < len(sec) and used < 6000:
            ln = sec[k]
            if rx.search(ln):
                block = [ln]
                j = k + 1
                # كمّل الفقرة: أسطر الاقتباس/النقاط اللي بعدها لحدّ سطر فاضي أو جدول جديد
                while j < len(sec) and sec[j].strip() and not sec[j].startswith('| ') and not sec[j].startswith('#') and len(block) < 25:
                    block.append(sec[j]); j += 1
                txt = '\n'.join(block)[:2500]
                chunks.append(txt); used += len(txt)
                k = j
                continue
            k += 1
        if it.get('y') == 27:   # بند السنة الشغّالة: وصفه الكامل من جدوله، وتحته أيّ دراسة قديمة
            chunks.insert(0, '%s · المصدر: %s · الحجم: %s%s' % (it.get('full') or it['title'], it['src'] or '—', it['size'] or '—', ' · بعد: ' + it['deps'] if it['deps'] else ''))
        if chunks:
            out[iid] = '\n\n'.join(chunks)
    return out


def item_anchors(t):
    """أماكن بالكود: كلمات لاتينية مميّزة من عنوان البند (أسماء دوال/ملفّات/ids) ⇐ ملفّ:سطر — نقطة بداية للمنفّذ."""
    files = [f for f in tool_files(t) if os.path.exists(os.path.join(ROOT, f))]
    texts = {}
    for f in files:
        try:
            texts[f] = open(os.path.join(ROOT, f), encoding='utf-8').read().split('\n')
        except Exception:
            pass
    stop = {'html', 'gmt', 'true', 'false', 'null', 'json', 'from', 'with', 'this', 'that', 'item', 'items', 'data'}
    out = {}
    for it in t['items']:
        if it['status'] in ('done', 'cancelled'):
            continue
        toks = [w for w in re.findall(r'[A-Za-z_][A-Za-z0-9_.]{3,}', it['title']) if w.lower() not in stop and not w.endswith(('.html', '.js'))
                and (re.search(r'[A-Z_.]', w[1:]) or len(w) >= 8)][:6]
        # (B1683 «ادرس كل شيء فصل كل شيء») + العبارات العربية بين «» من العنوان (نصوص الواجهة) ⇐ وين بالكود
        toks += [q.strip() for q in re.findall(r'«([^»]{3,30})»', it['title']) if not re.search(r'[.…]', q)][:4]
        hits = []
        for w in toks:
            for f, ls in texts.items():
                for n, ln in enumerate(ls, 1):
                    if w in ln:
                        hits.append('%s:%d (%s)' % (f, n, w)); break
                if len(hits) >= 8:
                    break
        if hits:
            out[it['id']] = hits[:8]
    return out


def readiness(tools):
    """لكلّ خطّة: شو جاهز هلّق · شو ناطر غيره · شو لذراع خارجي · شو بدّه الجلسة · شو ناطر قرارك · وليش ما خلصت — كلّه من الجداول، بلا تقدير."""
    st = {it['id']: it['status'] for t in tools for it in t['items']}
    out = {}
    for t in tools:
        R = {'ready': [], 'waiting': [], 'deleg': [], 'session': [], 'owner': [], 'deferred': [], 'partial': [], 'no_evidence': [], 'unlocks': {}}
        for it in t['items']:
            s = it['status']
            if s == 'done':
                if not re.search(r'[ab]\d{2,3}\b|gmt-v|\d{2}a\d', (it.get('status_txt') or '') + ' ' + it['title']):
                    R['no_evidence'].append(it['id'])
                continue
            if s == 'cancelled':
                continue
            if s == 'owner' or '❓' in (it.get('deps') or ''):
                R['owner'].append(it['id']); continue
            if s == 'deferred':
                R['deferred'].append(it['id']); continue
            if s == 'partial':
                R['partial'].append(it['id'])
            openrefs = [r for r in it.get('refs', []) if st.get(r) in OPEN and not it['id'].startswith(r)]   # (B1698) المرحلة WAR-D01a ما بتستنّى بندها الأمّ WAR-D01
            if openrefs and not it.get('delegable'):   # مفوَّض = اللي قبله رايح معه بنفس الحزمة (block_unready_deps)
                R['waiting'].append([it['id'], openrefs]); continue
            R['ready'].append(it['id'])
            (R['deleg'] if it.get('delegable') else R['session']).append(it['id'])
            # شو بينفتح إذا خلص: بند ناطر هاد البند بس
            un = [d for d in it.get('dependents', []) if st.get(d) in OPEN and
                  [r for r in next((x for x in t['items'] if x['id'] == d), {}).get('refs', []) or
                   next((x.get('refs', []) for tt in tools for x in tt['items'] if x['id'] == d), []) if st.get(r) in OPEN] == [it['id']]]
            if un:
                R['unlocks'][it['id']] = un
        why = []
        if R['partial']:
            why.append(['partial', len(R['partial']), 'بنود بلّشت وما خلصت'])
        if R['waiting']:
            why.append(['waiting', len(R['waiting']), 'بنود ناطرة بنود تانية ما خلصت (غالباً مكوّن مشترك)'])
        if R['owner']:
            why.append(['owner', len(R['owner']), 'بنود ناطرة قرارك'])
        if R['deferred']:
            why.append(['deferred', len(R['deferred']), 'بنود مؤجّلة'])
        if R['ready']:
            why.append(['ready', len(R['ready']), 'بنود جاهزة بس لسّا ما انشغلت'])
        if R['no_evidence']:
            why.append(['no_evidence', len(R['no_evidence']), 'منجزة بالخطّة بلا رقم إصدار/اختبار — بدها تأكيد'])
        R['why'] = why
        out[t['code']] = R
    return out


def plan_sequence(t, R):
    """تسلسل الحزم لخطّة: الجاهز أوّلاً (إصلاحات ⇐ دفعات ⇐ تطوير…، الصغير قبل الكبير) ثمّ اللي بينفتح وراه."""
    by = {it['id']: it for it in t['items']}
    ready = sorted(R['ready'], key=lambda i: (ARM_ORD.index(by[i]['arm']) if by[i]['arm'] in ARM_ORD else 9, SIZE_ORD.get(by[i]['size'], 1), by[i]['line']))
    seq = []
    for i in ready:
        seq.append(i)
        for u in R['unlocks'].get(i, []):
            if u in by and u not in seq:
                seq.append(u)
    return seq


def workstreams(tools, R):
    """٣–٤ مسارات بالتوازي بلا تعارض بالملفّات: كلّ مسار خطّة إلها بنود جاهزة · ملفّاتها ما بتتقاطع مع المسارات التانية."""
    files = {t['code']: set(tool_files(t)) for t in tools}
    conflicts = []
    codes = [t['code'] for t in tools]
    for i, a in enumerate(codes):
        for b in codes[i + 1:]:
            x = files[a] & files[b]
            if x:
                conflicts.append({'a': a, 'b': b, 'files': sorted(x)[:8]})
    cand = sorted((t for t in tools if R[t['code']]['ready']), key=lambda t: (-len(R[t['code']]['deleg']), -len(R[t['code']]['ready'])))
    lanes, used = [], set()
    for t in cand:
        if len(lanes) >= 4:
            break
        if files[t['code']] & used:
            continue
        seq = plan_sequence(t, R[t['code']])
        by = {it['id']: it for it in t['items']}
        lanes.append({'id': 'WS-' + 'ABCD'[len(lanes)], 'tool': t['code'], 'name': t['name'], 'session': t['session'],
                      'files': sorted(files[t['code']]), 'progress': t['progress'],
                      'packages': [{'n': '%s%d' % ('ABCD'[len(lanes)], k + 1), 'id': i, 'title': by[i]['title'][:180], 'size': by[i]['size'],
                                    'agent': 'ذراع خارجي (Sonnet/Claude العادي)' if by[i].get('delegable') else 'الجلسة ' + t['session'] + ' (Claude Code)',
                                    'delegable': bool(by[i].get('delegable')), 'refs': by[i].get('refs', [])} for k, i in enumerate(seq[:6])]})
        used |= files[t['code']]
    return {'lanes': lanes, 'conflicts': conflicts}


def session_state(commits, sessions, msgs, inprog, rels, tools):
    """حالة كلّ جلسة للاستئناف بلا إعادة اكتشاف (B1582 §٤): آخر commit · آخر نشر · قيد العمل · رسائل المالك غير المنفّذة · الحمل اليومي."""
    now = datetime.datetime.now(datetime.timezone.utc)
    out = {}
    for s in ('A', 'B'):
        cs = [c for c in commits if c['session'] == s]
        day = collections.Counter()
        for c in cs:
            try:
                d = (now - datetime.datetime.fromisoformat(c['at'])).days
            except Exception:
                continue
            if d < 14:
                day[c['at'][:10]] += 1
        rel = next((r for r in rels if re.search(r'gmt-v\d{8}' + s.lower() + r'\d+', r.get('batch', '') or '')), None)
        pend = [m for m in msgs if m['session'] == s and m['kind'] in ('request', 'note', '') and not m.get('items') and not m.get('tlinks')
                and not re.search(r'منفّذ|منجز|✅|مسجّل', m.get('status', '')) and m['date'] >= (now - datetime.timedelta(days=14)).date().isoformat()]
        out[s] = {'last_commit': cs[0] if cs else None, 'last_release': rel and {'v': rel['v'], 'at': rel['at'], 'title': rel['title'], 'batch': rel.get('batch', '')},
                  'in_progress': [x for x in inprog if x['session'] == s],
                  'commits_14d': [[d, day.get(d, 0)] for d in ((now - datetime.timedelta(days=13 - i)).date().isoformat() for i in range(14))],
                  'pending_count': len(pend), 'pending_msgs': [{'seq': m['seq'], 'date': m['date'], 'status': m['status'], 'preview': m['preview'][:140]} for m in pend[-15:]],
                  'open_items': sum(1 for t in tools if t['session'] == s for it in t['items'] if it['status'] in OPEN),
                  'tools': [t['code'] for t in tools if t['session'] == s]}
    return out


def now_state():
    """وين وقفت كلّ جلسة — من handoffs/NOW-*.md بكلّ فروع claude/* (نشرت أو ما نشرت · seq B1605)."""
    try:
        r = subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'cc_now.py'), '--json', '--no-fetch'], capture_output=True, text=True, timeout=60)
        rows = json.loads(r.stdout or '[]')
    except Exception:
        rows = []
    rows = [e for e in rows if e['now'] or e['ahead_of_live'] or e['is_live']][:12]
    best = {}
    for e in rows:   # لكلّ جلسة: أحدث ملفّ NOW (الفروع مرتّبة الأحدث أوّلاً)
        for k, v in e['now'].items():
            best.setdefault(k, dict(v, branch=e['branch'], date=e['date'], sha=e['sha'], ahead_of_live=e['ahead_of_live']))
    return {'branches': rows, 'sessions': best}


def fingerprints(tools):
    """بصمة كلّ ملفّ بالأساس (git blob) — الحزمة بتحملها والاستلام بيتأكّد إنّ الذراع اشتغل على نفس النسخة (B1583 §٧-١٦)."""
    want = {f for t in tools for f in tool_files(t)}
    out = {}
    for line in git('ls-tree', '-r', 'HEAD').split('\n'):
        m = re.match(r'\d+ blob ([0-9a-f]+)\t(.+)$', line)
        if m:
            p = m.group(2)
            if p.startswith('"'):
                continue
            if p in want or re.match(r'(guide/)?[^/]+\.(js|html|css)$', p) or p.startswith(STUDY_DIR + '/'):   # كلّ ملفّات الواجهة — أيّ حزمة بتقدر تسمح بأيّ ملفّ
                out[p] = m.group(1)[:12]
    return out


# ─────────────────────────── م٨) الفرز بمسارين (B1596–B1600): القديم بالخلفية بوكلاء Sonnet · الجديد فوراً تلقائياً
TRI_DIR = P('data', 'cc_triage')
BUGRX = re.compile(r'خطأ|غلط|ما بيشتغل|مابيشتغل|ما عم|مشكل|error|Error|خربان|علّق|علق|ما بيفتح|ما ظهر|ما طلع|ما بيطلع|انكسر|ضاع|اختفى|ما اشتغل|HTTP 4|HTTP 5|🚨')
QRX = re.compile(r'^(هل|شو|ليش|كيف|وين|قديش|ايمتى|إيمتى|مين)\b|؟\s*$')


def status_done(st, tl):
    if re.search(r'منفّذ|منفَّذ|منجز|✅|أُجيب|منشور', st or ''):
        return 'yes', 'archive:' + (st or '')[:40]
    if any(re.search(r'COMPLETED|DONE|CLOSED', x[1]) for x in tl):
        return 'yes', ' · '.join(x[0] + ':' + x[1] for x in tl)[:60]
    if re.search(r'🔧|جزئي|قيد|ناقص', st or '') or any('PROGRESS' in x[1] for x in tl):
        return 'partial', 'archive:' + (st or '')[:40]
    if re.search(r'⏳|طابور|لم يُنفَّذ|ما انعمل', st or ''):
        return 'no', 'archive:' + (st or '')[:40]
    return 'unknown', ''


def quick_triage(m, tools, item_toks):
    """المسار الفوري: تصنيف محلّي لحظي لكلّ رسالة لسّا ما فرزها Sonnet — ثقة منخفضة ومعلَّم «تلقائي»."""
    txt = m['_txt']
    typ = 'doc' if m['len'] > 3000 else 'bug' if BUGRX.search(txt[:600]) else 'question' if (m['len'] < 300 and QRX.search(txt.strip())) else 'request'
    mt = toks(txt[:1500])
    cands = []
    if len(mt) >= 3:
        for iid, (tc, it_t) in item_toks.items():
            inter = len(mt & it_t)
            if inter >= 3:
                cands.append((inter / (len(it_t) ** 0.5 + 1), iid, tc))
    cands.sort(reverse=True)
    items = [[i, round(min(0.6, 0.25 + sc / 4), 2)] for sc, i, tc in cands[:3]]
    have = {x[0] for x in m.get('items', [])}
    items = [[x[0], 0.9] for x in m.get('items', [])] + [x for x in items if x[0] not in have]
    tool = (items[0][0].split('-')[0] if items else '')
    done, ev = status_done(m.get('status', ''), m.get('tlinks', []))
    return {'type': typ, 'tool': tool, 'items': items[:4], 'done': done, 'evidence': ev, 'new_item': '', 'summary': m['preview'][:90], 'src': 'auto'}


def triage(msgs, tools):
    son = {}
    for f in sorted(glob.glob(os.path.join(TRI_DIR, 'batch_*.jsonl'))):
        for line in open(f, encoding='utf8'):
            try:
                r = json.loads(line)
            except Exception:
                continue
            r['src'] = 'sonnet'
            r['batch'] = os.path.basename(f)
            son[r['id']] = r
    st_of = {it['id']: it['status'] for t in tools for it in t['items']}
    ids = {it['id'] for t in tools for it in t['items']}
    item_toks = {it['id']: (t['code'], toks(it['title'])) for t in tools for it in t['items'] if it['status'] != 'cancelled'}
    req = [m for m in msgs if m['kind'] in ('request', 'note', '') and m['len'] >= 25]
    for m in req:
        r = son.get(m['id'])
        if r:
            r = dict(r)
            r['items'] = [x for x in r.get('items', []) if x and x[0] in ids]
            have = {x[0] for x in r['items']}
            r['items'] = [[x[0], 0.9] for x in m.get('items', []) if x[0] not in have] + r['items']   # الربط الموثّق من «المصدر» أوثق
        else:
            r = quick_triage(m, tools, item_toks)
        # (seq 3024) الرسالة مربوطة ببنود خطّة وكلّها خلصت ⇒ الرسالة منفَّذة (كانت تضلّ «مفتوحة» لحدّ ما حدا يكتبها بالإيد)
        lk = [x[0] for x in (r.get('items') or []) if x[1] >= 0.85]
        doc = [x[0] for x in (m.get('items') or [])]   # ربط موثّق من عمود «المصدر» بالخطّة
        if r.get('done') in ('partial', 'no'):
            lk = lk if doc and all(st_of.get(i) in ('done', 'cancelled') for i in doc) and len(doc) == len(lk) else []
        if r.get('done') in ('unknown', 'partial', 'no') and lk and all(st_of.get(i) in ('done', 'cancelled') for i in lk):
            r['done'], r['evidence'] = 'yes', 'البند خلص: ' + ' · '.join(lk[:3])
        m['tri'] = {k: r.get(k) for k in ('type', 'tool', 'items', 'done', 'evidence', 'new_item', 'summary', 'src')}
    T = [m for m in req if m.get('tri')]
    open_ = sorted((m for m in T if m['tri']['type'] in ('request', 'bug') and m['tri']['done'] in ('no', 'partial', 'unknown')),
                   key=lambda m: m['date'] + m['time'], reverse=True)
    meta = {}
    try:
        meta = json.load(open(os.path.join(TRI_DIR, 'meta.json'), encoding='utf8'))
    except Exception:
        pass
    return {'total': len(T), 'sonnet': sum(1 for m in T if m['tri']['src'] == 'sonnet'), 'auto': sum(1 for m in T if m['tri']['src'] == 'auto'),
            'queue': [m['id'] for m in T if m['tri']['src'] == 'auto' and not m.get('items')][:2000],
            'by_type': dict(collections.Counter(m['tri']['type'] for m in T)), 'by_done': dict(collections.Counter(m['tri']['done'] for m in T)),
            'by_tool': dict(collections.Counter(m['tri']['tool'] or '—' for m in T).most_common()),
            'open': [{'id': m['id'], 'seq': m['seq'], 'date': m['date'], 'session': m['session'], 'tri': m['tri']} for m in open_[:400]],
            'new_items': [{'id': m['id'], 'seq': m['seq'], 'tool': m['tri']['tool'], 'title': m['tri']['new_item']} for m in T if m['tri'].get('new_item')],
            'runs': meta.get('runs', [])}


# ─────────────────────────── م١٠) مساحة تفويض لكلّ خطّة (B1601 §٢–٣): الطلبات الأصلية حرفياً + السياق ⇐ data/cc_ws/<TOOL>.json
WS_DIR = P('data', 'cc_ws')
GENERAL_RULES = ['P2', 'P5', 'P9', 'P10', 'P15', 'P17', 'P20', 'P33']


# ─────────────────────────── (B1660 · ق١) «ولا رسالة بلا حالة» — الطلبات اللي ضاعت مبارح (B1544 · B1553) بلا ولا سطر
FINAL_ST = re.compile(r'^\s*(✅|منفّذ|منفَّذ|منجز|أُجيب|انجاوب|❌|🚫)')


def plan_coverage():
    """كلّ seq مذكور بالخطط أو بصندوق الوارد (سطر لحاله · مجال B1494–B1517 · أوّل خانة بجدول الرسائل)."""
    cov = {'A': set(), 'B': set(), 'C': set(), '': set()}
    files = [P('handoffs', 'PLAN-B.md'), P('handoffs', 'TASK-A0580.md')] + sorted(glob.glob(P('docs', 'الخطط', '*.md')))
    src = '\n'.join(read(f) for f in files if os.path.exists(f))
    for s, a, b in re.findall(r'(?<![\w-])([ABC])(\d{3,4})\s*[–-]\s*[ABC]?(\d{3,4})(?!\d)', src):
        if 0 <= int(b) - int(a) < 80:
            cov[s].update(range(int(a), int(b) + 1))
    for s, k in re.findall(r'(?<![\w-])([ABC])(\d{3,4})(?!\d)', src):
        cov[s].add(int(k))
    for line in src.split('\n'):
        if line.startswith('|'):
            first = line.split('|')[1]
            for a, b in re.findall(r'(?<![\w-])(\d{3,4})\s*[–-]\s*(\d{3,4})(?!\d)', first):
                if 0 <= int(b) - int(a) < 80:
                    cov[''].update(range(int(a), int(b) + 1))
            for k in re.findall(r'(?<![\w-])(\d{3,4})(?!\d)', first):
                cov[''].add(int(k))
    return cov


def unstatused(msgs, since=1051):
    """رسالة (من seq B1051 «ولا رسالة تضيع») حالتها بالأرشيف مو نهائية **و** ما إلها ولا ذكر بالخطط/الوارد ⇐ ضايعة."""
    cov = plan_coverage()
    out = []
    for m in msgs:
        k = re.sub(r'\D', '', m.get('seq') or '')
        if not k or int(k) < since or FINAL_ST.search(m.get('status') or ''):
            continue
        if int(k) in cov.get(m['session'], set()) or int(k) in cov['']:
            continue
        out.append({'id': m['id'], 'seq': k, 'date': m['date'], 'session': m['session'], 'status': (m.get('status') or '')[:60],
                    'summary': clean(m.get('_txt') or m.get('preview') or '', 140)})
    return sorted(out, key=lambda r: int(r['seq']))


def tool_kws(t):
    return {w for w in toks(t['name'] + ' ' + t['files']) if len(w) >= 4}


# ─────────────────────────── م١١) تنظيف الطلبات (seq B1605: «طلبات قديمه متضاربه او متكرره او منفذه ولسعتها موجوده … طلب نسيانين»)
CANCELRX = re.compile(r'(الغي|ألغ|إلغ|ما بدي|مابدي|بلاش|لا تعمل|لا تحط|شيل|شيلو|مو هيك|غلط|رجّع|رجع متل|بدل ما|بدال|مش هيك|ما بدنا)')


def hygiene(msgs, tools):
    """أربع قوائم «مرشّحة» — كلّها اقتراح للجلسة/المالك، ولا وحدة بتسكّر شي لحالها."""
    st = {i['id']: (t['code'], i['status'], i['title']) for t in tools for i in t['items']}
    T = [m for m in msgs if m.get('tri')]
    today = datetime.date.today()
    def age(m):
        try:
            return (today - datetime.date.fromisoformat(m['date'])).days
        except Exception:
            return 0
    def row(m, why, extra=None):
        r = {'id': m['id'], 'seq': m['seq'], 'date': m['date'], 'session': m['session'], 'summary': (m['tri'].get('summary') or m['_txt'][:90])[:140],
             'items': [x[0] for x in (m['tri'].get('items') or [])][:4], 'done': m['tri'].get('done'), 'src': m['tri'].get('src'), 'why': why}
        if extra:
            r.update(extra)
        return r
    # ١) منفّذ بس البند بعده مفتوح ⇐ يا البند لازم يتسكّر يا الحكم غلط
    stale = []
    for m in T:
        if m['tri']['done'] != 'yes':
            continue
        for x in m['tri'].get('items') or []:
            s = st.get(x[0])
            if s and s[1] in ('pending', 'partial') and x[1] >= 0.8:
                stale.append(row(m, 'الطلب منفّذ (' + (m['tri'].get('evidence') or '')[:60] + ') بس البند ' + x[0] + ' لسّا «' + s[1] + '»', {'item': x[0], 'item_title': s[2][:120]}))
                break
    # ٢) منسي: طلب/خطأ ما انعمل، أقدم من ١٤ يوم، بلا بند ولا مهمّة
    forgot = [row(m, 'ما انعمل وما إله بند ولا مهمّة — عمره ' + str(age(m)) + ' يوم')
              for m in T if m['tri']['type'] in ('request', 'bug') and m['tri']['done'] in ('no', 'unknown') and age(m) > 14
              and not (m['tri'].get('items') or m.get('items') or m.get('tlinks'))]
    # ٣) متضارب/متعدّل لاحقاً: رسالة أحدث بكلمات إلغاء/تبديل على نفس البند ⇐ المعتمد هو الأحدث
    by_item = collections.defaultdict(list)
    for m in T:
        for x in (m['tri'].get('items') or [])[:2]:
            if x[1] >= 0.6:
                by_item[x[0]].append(m)
    conflict = []
    for iid, L in by_item.items():
        L = sorted(L, key=lambda m: m['date'] + m['time'])
        for j, m in enumerate(L):
            if j and CANCELRX.search(m['_txt'][:800]):
                conflict.append({'item': iid, 'item_status': (st.get(iid) or ('', '', ''))[1], 'item_title': (st.get(iid) or ('', '', ''))[2][:120],
                                 'later': row(m, 'رسالة أحدث فيها إلغاء/تبديل'), 'earlier': [row(e, '') for e in L[:j]][-3:]})
                break
    # ٤) ما بدنا: بنود ملغاة + رسائل إلغاء صريحة
    unwanted = [{'id': i['id'], 'tool': t['code'], 'title': i['title'][:140]} for t in tools for i in t['items'] if i['status'] in ('cancelled', 'rejected', 'superseded') and '2027' not in (i.get('status_txt') or '')[:40]]
    return {'stale_open': stale[:200], 'forgotten': sorted(forgot, key=lambda r: r['date'])[:300], 'conflicts': conflict[:150], 'unwanted': unwanted,
            'counts': {'stale_open': len(stale), 'forgotten': len(forgot), 'conflicts': len(conflict), 'unwanted': len(unwanted)},
            'method': 'مرشّحات آلية من فرز Sonnet + الخطط — كلّ سطر بدّه تأكيد جلسة (ما في إغلاق تلقائي)'}


def workspaces(tools, msgs, lessons, rel, sstate, rels):
    os.makedirs(WS_DIR, exist_ok=True)
    pend_q = read(P('docs', 'أسئلة_مؤجلة_للمالك.md'))
    by_tool = collections.defaultdict(list)
    owner_of = {it['id']: t['code'] for t in tools for it in t['items']}
    for m in msgs:
        codes = {}
        for x in m.get('items', []):
            if x[0] in owner_of:
                codes[owner_of[x[0]]] = max(codes.get(owner_of[x[0]], 0), 0.95)
        tri = m.get('tri') or {}
        for x in tri.get('items') or []:
            if x and x[0] in owner_of and x[1] >= 0.5:
                codes[owner_of[x[0]]] = max(codes.get(owner_of[x[0]], 0), float(x[1]))
        if tri.get('tool') and tri.get('src') == 'sonnet':
            codes[tri['tool']] = max(codes.get(tri['tool'], 0), 0.6)
        for c, conf in codes.items():
            by_tool[c].append((conf, m))
    out = {}
    for t in tools:
        code = t['code']
        L = sorted(by_tool.get(code, []), key=lambda x: (x[1]['date'] + x[1]['time']))
        lab = lambda m: 'قرار/جواب المالك' if m['kind'] in ('answer',) else 'صورة/ملفّ من المالك' if m['kind'] in ('image', 'file') else 'طلب أصلي من المالك'
        reqs = [{'id': m['id'], 'seq': m['seq'], 'date': m['date'], 'time': m['time'], 'session': m['session'], 'label': lab(m), 'link_conf': round(conf, 2),
                 'archive_status': m['status'], 'items': [x[0] for x in m.get('items', [])],
                 'text': m['_txt'][:6000] + ('\n[… مقطوع — النصّ الكامل بـ' + m['file'] + ' ' + m['id'] + ']' if len(m['_txt']) > 6000 else ''),
                 'interp': ((m.get('tri') or {}).get('summary') or '') if (m.get('tri') or {}).get('src') == 'sonnet' else ''} for conf, m in L][-260:]
        qs = [clean(l, 400) for l in pend_q.split('\n') if code in l or t['name'] in l][:20]
        kw = tool_kws(t)
        rules = [l for l in lessons if l['id'] in GENERAL_RULES] + [l for l in lessons if l['id'] not in GENERAL_RULES and (code in (l['pattern'] + l['rule'] + l['examples']) or len(kw & toks(l['pattern'] + ' ' + l['rule'])) >= 2)][:12]
        deps_out = [m for m in rel['matrix'] if m['from'] == code][:10]
        deps_in = [m for m in rel['matrix'] if m['to'] == code][:10]
        shared = [f for f in rel['shared_files'] if code in f['tools']]
        lastrel = next((r for r in rels if any(f.split('.')[0] in r['title'] for f in tool_files(t)[:3]) or t['name'] in r['title']), None)
        ws = {'code': code, 'name': t['name'], 'session': t['session'], 'files': tool_files(t), 'tests': related_tests(tool_files(t)),
              'details': item_details(t, tools), 'anchors': item_anchors(t), 'progress': t['progress'],
              'section_line': t['line'], 'requests': reqs,
              'undecided': qs + ['%s: %s' % (it['id'], it['title'][:200]) for it in t['items'] if it['status'] == 'owner'],
              'rules': [[l['id'], l['pattern'], l['rule']] for l in rules],
              'relations': {'depends_on': deps_out, 'needed_by': deps_in, 'shared_files': shared},
              'done': [[it['id'], it['title'][:160], it.get('status_txt', '')[:80]] for it in t['items'] if it['status'] == 'done'],
              'open': [[it['id'], it['title'][:200], it['status']] for it in t['items'] if it['status'] in OPEN],
              'known_problems': [[m['id'], m['seq'], (m.get('tri') or {}).get('summary') or m['preview'][:120]] for conf, m in L
                                 if (m.get('tri') or {}).get('type') == 'bug' and (m.get('tri') or {}).get('done') in ('no', 'partial', 'unknown')][-25:],
              'last_release': lastrel and {'v': lastrel['v'], 'at': lastrel['at'], 'batch': lastrel['batch'], 'title': lastrel['title']}}
        with open(os.path.join(WS_DIR, code + '.json'), 'w', encoding='utf8') as f:
            json.dump(ws, f, ensure_ascii=False, separators=(',', ':'))
        out[code] = {'requests': len(reqs), 'bytes': os.path.getsize(os.path.join(WS_DIR, code + '.json'))}
    return out


def last_change(path):
    return git('log', '-1', '--format=%ad|%h', '--date=iso-strict', '--', path).strip()


def main():
    global PKGS
    sys.path.insert(0, os.path.join(ROOT, 'tools'))
    import cc_packages
    PKGS = sorted(cc_packages.state_by_package().values(), key=lambda p: p['at'], reverse=True)
    tools, plan_src = parse_plans()
    block_unready_deps(tools)
    tiny_alone(tools)
    cap_delegation(tools)
    STUDY_NEW = write_study_skeletons(tools)   # (B1693) هيكل ملفّ لكلّ بند دراسة — موجود بالمستودع ⇐ نفس مسار الحزمة والاستلام
    tasks, task_src = parse_tasks()
    msgs = parse_archive()
    rel = relations(tools)
    mlink = link_messages(tools, msgs, tasks)
    rels = parse_releases()
    commits, sessions, shared, tot = parse_git()
    lessons = parse_lessons()
    reps = repeats(msgs)
    L27 = log27(tools) if any(i.get('y') == 27 for t in tools for i in t['items']) else None
    wk = weekly(tools, rels, msgs, commits, L27)
    inprog = parse_inprogress()
    ready = readiness(tools)
    ws = workstreams(tools, ready)
    sstate = session_state(commits, sessions, msgs, inprog, rels, tools)
    now = now_state()
    fps = fingerprints(tools)
    tri = triage(msgs, tools)
    hyg = hygiene(msgs, tools)
    hyg['nostatus'] = unstatused(msgs)
    hyg['counts']['nostatus'] = len(hyg['nostatus'])
    wsp = workspaces(tools, msgs, lessons, rel, sstate, rels)

    # النسبة العامة = مجموع الأوزان المنجزة ÷ مجموع الأوزان (الأداة الأكبر تزن أكثر — لا متوسّط بسيط)
    W = sum(t['weight'] for t in tools)
    D = sum(t['done_weight'] for t in tools)
    everything = [it for t in tools for it in t['items']]
    allitems = [it for it in everything if it.get('y') == 27] or everything
    old26 = [it for it in everything if it.get('y') != 27 and not it.get('stage') and it['status'] != 'cancelled'] if len(allitems) != len(everything) else []
    who = {k: {'n': 0, 'w': 0.0, 'ready': 0, 'wait': 0} for k in WHO27}
    for it in allitems:
        if it.get('y') == 27 and it['status'] not in ('done', 'cancelled'):
            x = who[it['who']]; x['n'] += 1; x['w'] += SIZE_W.get(it['size'], 0.5); x['ready' if it['status'] != 'owner' else 'wait'] += 1
    _ws = sum(x['w'] for x in who.values()) or 1
    for x in who.values(): x['pc'] = round(100 * x['w'] / _ws); x['w'] = round(x['w'], 2)
    ic = collections.Counter(it['status'] for it in allitems)
    tc = collections.Counter(t['status'] for t in tasks)
    rem = W - D
    # (٢٠ ك١) تقسيم الباقي: كلاود العادي (مراحل/بنود مفوَّضة) · كلاود كود (الجلسات) · عليك (قرار/بيانات) — موزون بنفس أوزان النسبة العامّة
    ext_w = ses_w = own_w = 0.0
    for _t in tools:
        _stg = collections.defaultdict(list)
        for _x in _t['items']:
            if _x.get('parent'): _stg[_x['parent']].append(_x)
        for _it in _t['items']:
            if _it['status'] == 'cancelled' or _it.get('stage'): continue
            _w = SIZE_W.get(_it['size'], 0.5); _ss = _stg.get(_it['id'])
            if _ss and _it['status'] != 'done':
                for _x in _ss:
                    _r = _w / len(_ss) * (1 - CREDIT.get(_x['status'], 0.0))
                    if _r <= 0: continue
                    if _x['status'] in ('owner', 'deferred'): own_w += _r
                    elif _x.get('delegable') or str(_x.get('why') or '').startswith('عنده حزمة'): ext_w += _r   # حزمة عند Claude العادي = شغله هو
                    else: ses_w += _r
            else:
                _r = _w * (1 - CREDIT.get(_it['status'], 0.0))
                if _r <= 0: continue
                if _it['status'] in ('owner', 'deferred'): own_w += _r
                elif _it.get('delegable') or str(_it.get('why') or '').startswith('عنده حزمة'): ext_w += _r
                else: ses_w += _r
    _pc = lambda v: round(100 * v / W, 1) if W else 0.0
    split = {'done': _pc(D), 'remaining': _pc(rem), 'external': _pc(ext_w), 'owner': _pc(own_w)}
    split['session'] = round(split['remaining'] - split['external'] - split['owner'], 1)
    split['external_of_remaining'] = round(100 * ext_w / rem, 1) if rem else 0.0
    seqs = sorted({int(re.sub(r'\D', '', m['seq'])) for m in msgs if re.sub(r'\D', '', m['seq'])})
    gaps = []
    if seqs:
        have = set(seqs)
        run = None
        for n in range(1, seqs[-1] + 1):
            if n not in have:
                run = [n, n] if not run else [run[0], n]
            elif run:
                gaps.append(run); run = None
        if run:
            gaps.append(run)
    head = git('log', '-1', '--format=%h|%ad|%s', '--date=iso-strict').strip().split('|', 2)
    branch = git('rev-parse', '--abbrev-ref', 'HEAD').strip()
    sw = read(P('sw.js'))
    ver = (re.search(r"VERSION\s*=\s*'([^']+)'", sw) or [None, ''])[1]

    data = {
        'meta': {
            'generated_at': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'),
            'head': head[0] if head else '', 'head_at': head[1] if len(head) > 1 else '', 'head_subject': clean(head[2], 140) if len(head) > 2 else '',
            'branch': branch, 'version': ver,
            'sources': [{'name': n, 'path': p, 'last': last_change(p)} for n, p in [
                ('الخطط حسب الأداة', plan_src), ('سجلّ المهام', task_src), ('أرشيف المالك', 'docs/أرشيف_المالك'),
                ('شو الجديد', 'gmt-whatsnew.js'), ('الدروس', 'docs/أنماط_تصحيحات_المالك.md'),
                ('التسليم الشامل', 'docs/التسليم_الشامل.md'), ('خطّة الجلسة B', 'handoffs/PLAN-B.md'),
                ('أسئلة مؤجّلة', 'docs/أسئلة_مؤجلة_للمالك.md')]],
            'method': {
                'item_weight': 'وزن البند من خانة «الحجم»: ص=0.25 · و=0.5 · ك=1 دفعة (≈٤ ساعات) · بلا حجم = 0.5',
                'item_credit': 'منجز ✅ = 1 · جزئي 🟡 = 0.5 · غير ذلك = 0 · الملغى لا يُحسب بالمتبقّي',
                'tool_progress': 'نسبة الأداة = مجموع (الوزن × الرصيد) ÷ مجموع الأوزان',
                'overall': 'النسبة العامة = مجموع الأوزان المنجزة لكلّ الأدوات ÷ مجموع أوزانها (الأداة الأكبر تزن أكثر — مو متوسّط بسيط)',
                'sessions_estimate': 'الدفعات المتبقّية = مجموع أوزان البنود غير المنجزة · النطاق ×0.8–×1.5 · الثقة منخفضة: الأحجام تقديرية من الخطّة نفسها',
                'evidence': 'الحالة كما هي مكتوبة بالخطّة — «منجز» بلا رقم إصدار أو اختبار يُعلَّم «بلا دليل» بالصفحة',
            },
        },
        'kpi': {
            'overall_progress': round(100 * D / W, 1) if W else 0,
            'split': split, 'who': who,
            'y2026': {'items': len(old26), 'done': sum(1 for i in old26 if i['status'] == 'done')} if old26 else None,
            'tools': sum(1 for t in tools if t.get('n27') or not old26), 'tools_done': sum(1 for t in tools if t['progress'] >= 99.9),
            'tools_active': sum(1 for t in tools if 0 < t['progress'] < 99.9), 'tools_not_started': sum(1 for t in tools if t['progress'] == 0),
            'items': len(allitems), 'items_by_status': dict(ic),
            'remaining_batches': round(rem, 1), 'remaining_range': [round(rem * 0.8), round(rem * 1.5)],
            'tasks': len(tasks), 'tasks_by_status': dict(tc),
            'messages_archived': len(msgs), 'messages_max_seq': seqs[-1] if seqs else 0,
            'messages_seq_gaps': gaps[:200], 'messages_seq_missing': sum(b - a + 1 for a, b in gaps),
            'delegable': sum(1 for it in allitems if it.get('delegable')),
            'study_queue': sum(1 for it in allitems if it.get('study_queue')),
            # (B1660 · ق٢/ق٦) من سجلّ الحزم الدائم: «بانتظار التحقّق» · «عند الوكلاء»
            'pkgs_review': sum(1 for p in PKGS if p['state'] == 'review'),
            'pkgs_out': sum(1 for p in PKGS if p['state'] in ('issued', 'waiting', 'needs_fix')),
            'pkgs_verified': sum(1 for p in PKGS if p['state'] == 'verified'),
            'lessons': len(lessons), 'releases': len(rels), 'commits_total': tot,
        },
        'tools': tools, 'plans_2027': parse_2027(), 'log27': L27, 'tasks': tasks, 'releases': rels[:400],
        'commits': commits, 'sessions': sessions, 'shared_files_7d': shared,
        'lessons': lessons, 'in_progress': inprog,
        'relations': rel, 'msg_links': mlink, 'repeats': reps, 'weekly': wk,
        'readiness': ready, 'workstreams': ws, 'session_state': sstate, 'now': now, 'fingerprints': fps, 'triage': tri, 'hygiene': hyg, 'packages': PKGS[:200], 'workspaces': wsp,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    for m in msgs:
        m.pop('_txt', None)
    with open(OUT_MSG, 'w', encoding='utf8') as f:   # الرسائل بملفّ لحالها — تنحمّل بس لمّا ينفتح تبويبها
        json.dump({'generated_at': data['meta']['generated_at'], 'messages': msgs}, f, ensure_ascii=False, separators=(',', ':'))
    # (seq B1589–B1590) «العقل دوماً يطّلع على اللي عم يصير … ويعرف يفرز» ⇐ ملخّص صغير بيقراه gmt-brain.js كلّ ١٠ دقايق
    digest = {'generated_at': data['meta']['generated_at'], 'version': ver,
              'releases': [[r['v'], r['at'][:10], r['tag'], r['title']] for r in rels[:300]],
              'lessons': [[l['id'], l['pattern'], l['rule']] for l in lessons],
              'items': [[t['code'], t['name'], it['id'], it['status'], it['title'][:200]] for t in tools for it in t['items']],
              # (B1597 §٢ · B1600) العقل بيتابع العمليات: الفرز · المسارات · الجاهزية · وين وقفت كلّ جلسة
              'ops': {'head': data['meta']['head'], 'triage': {k: tri[k] for k in ('total', 'sonnet', 'auto', 'by_type', 'by_done', 'runs')}, 'triage_open': len(tri['open']),
                      'lanes': [[l['id'], l['tool'], l['name'], l['session'], [p['id'] for p in l['packages']]] for l in ws['lanes']],
                      'ready': {c: [len(r['ready']), len(r['deleg']), len(r['waiting']), len(r['owner'])] for c, r in ready.items()},
                      'sessions': {k: {'last': (v['last_commit'] or {}).get('subject', ''), 'at': (v['last_commit'] or {}).get('at', ''), 'release': (v['last_release'] or {}).get('batch', ''),
                                       'in_progress': [x['what'][:160] for x in v['in_progress']]} for k, v in sstate.items()}}}
    with open(OUT_BRAIN, 'w', encoding='utf8') as f:
        json.dump(digest, f, ensure_ascii=False, separators=(',', ':'))
    k = data['kpi']
    print('✔ %s — %d أداة · %d بند · %.1f%% · %d مهمّة · %d رسالة (أعلى seq %s · ناقص %d) · %d إصدار · %d درس · %d KB'
          % (os.path.relpath(OUT, ROOT), k['tools'], k['items'], k['overall_progress'], k['tasks'], k['messages_archived'],
             k['messages_max_seq'], k['messages_seq_missing'], k['releases'], k['lessons'], os.path.getsize(OUT) // 1024) + ' + رسائل %d KB' % (os.path.getsize(OUT_MSG) // 1024))


if __name__ == '__main__':
    main()
