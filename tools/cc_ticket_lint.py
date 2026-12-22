#!/usr/bin/env python3
"""فحص تذاكر الحزم قبل ما تتبعت للمنفّذ الخارجي (٢٠ ك١ — طلب المالك: «وفّر التوكنز، لا ترسم وتفحص وترجع تصلّح»).

يكشف آلياً (صفر توكنز) أسباب رفض/خروج المنفّذ عن النطاق، اللي تكرّرت بالتسليمات:
  ١) ملفّ ناتج مذكور بالخطوات/القبول («تكتبه»، «ملفّ جديد») وما هو بسطر «الملفّات» ⇒ المنفّذ بيحطّه برّا النطاق أو بيرفض (حالة tools/sanitize_carrier_sample.py).
  ٢) مسار موجود بالمستودع ومذكور بالخطوات وما هو بـ«الملفّات» ولا «للقراءة» ⇒ ما بيكون عنده بالحزمة.
  ٣) ملفّ بـ«الملفّات» غير موجود وما معلَّم «(جديد)».
  ٤) ملفّ محميّ (sw.js · gmt-core.js · gmt-config.js) بـ«الملفّات».
الاستعمال:  python3 tools/cc_ticket_lint.py [--fix] [ملفّ.md …]   (بلا ملفّات = كلّ docs/الخطط/حزم/*.md)
--ci: يستثني الحزم القديمة (LEGACY) — يُستعمل ببوّابة t_owner_patterns.
--fix: يضيف (١) لـ«الملفّات» كـ(جديد)، و(٢) لـ«للقراءة». ما بيلمس (٣)/(٤) — بتتصلّح يدوياً.
خروج 1 إن وُجدت مشاكل بعد الإصلاح.
"""
import glob, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PACKS = os.path.join(ROOT, 'docs', 'الخطط', 'حزم')
PROTECTED = {'sw.js', 'gmt-core.js', 'gmt-config.js'}
EXT = r'(?:js|html|py|md|json|css|sql|ts|txt)'
TOK = re.compile(r'(?<![\w/.\-])((?:[\w\-]+/)*[\w\-]+\.' + EXT + r')(?![\w])')
# ملفّات بتجي بكلّ حزمة تلقائياً (مو لازم تنذكر)
# حزم قديمة (قبل ٢٠ ك١) فيها مشاكل معروفة — مستثناة من وضع --ci (البوّابة) ولا تُعدَّل بلا إذن كاتبها؛ أيّ حزمة جديدة لازم تنظف
LEGACY = set()   # (٢١ ك١ — «راجع رجعياً») الحزم القديمة اتصلّحت كلها — ما بقى استثناء
DEFAULTS = {'gmt-core.js', 'gmt-btnindex.js', 'h.js', 'mock.py', 'README.md', 'REPORT.md', 'manifest.json',
            'CHANGES.md', 'WORKLOG.md', 't_owner_patterns.js', 'syntax.js', 't_tool_charter.js', 't_wn_try.js',
            'admin_fn.js', 'btn_snapshot.json', 'btn_removed.json', '_net_guard.js'}
# سياقات بتدلّ إنو الملفّ ناتج المنفّذ بيكتبه
WRITE_CTX = re.compile(r'(تكتبه|تكتبها|وتسلّمه|وتسلّمها|ملفّ جديد|ملفّاً جديداً|ينتج|أنشئ|ابنِ|اكتب)')


_NEW = None


def new_elsewhere():
    """مسارات معلَّمة «(جديد)» بأيّ تذكرة بأيّ حزمة = ناتج تذكرة ثانية (تبعيّة) — مو خطأ."""
    global _NEW
    if _NEW is None:
        _NEW = set()
        for f in glob.glob(os.path.join(PACKS, '*.md')):
            for m in re.finditer(r'`?((?:[\w\-]+/)*[\w\-]+\.' + EXT + r')`?\s*\(جديد\)', open(f, encoding='utf8').read()):
                _NEW.add(m.group(1)); _NEW.add(os.path.basename(m.group(1)))
    return _NEW


def exists(p):
    if os.path.exists(os.path.join(ROOT, p)): return True
    if '/' not in p:   # اسم بلا مسار: نبحث بالجذر وtests/harness وtools
        return any(os.path.exists(os.path.join(ROOT, d, p)) for d in ('', 'tests/harness', 'tools'))
    return False


def field_paths(line):
    return {m.group(1) for m in TOK.finditer(line)}


def parse(text):
    """يرجّع [(id, start, end, {field: (lineIdx, text)})] لكلّ تذكرة."""
    lines = text.split('\n')
    heads = [i for i, l in enumerate(lines) if re.match(r'^### [A-Z]{2,6}-[A-Z]{1,2}\d{2}[a-z]?\d*\s*$', l)]
    out = []
    for k, i in enumerate(heads):
        j = heads[k + 1] if k + 1 < len(heads) else len(lines)
        for e in range(i + 1, j):           # أوّل عنوان/فاصل أكبر ينهي التذكرة
            if re.match(r'^(## |---)', lines[e]): j = e; break
        out.append((lines[i][4:].strip(), i, j))
    return lines, out


_IDX = None


def ident_index():
    """GMTxxx → ملفّات الكود اللي بتذكره (للتحقّق إنو الكائن/العضو المذكور بالتذكرة موجود فعلاً — سبب «المنفّذ بيسأل/بيكرّر»: GMTPrintTpl (غلط) بدل GMTTpl · GMTPrint.setActive (ما بيوجد))."""
    global _IDX
    if _IDX is None:
        _IDX = ({}, {})
        files = os.popen('cd "%s" && git -c core.quotepath=off ls-files "*.js" "*.html"' % ROOT).read().split('\n')
        for f in files:
            if not f or f.startswith(('tests/', 'node_modules/', 'lib/')): continue
            try: t = open(os.path.join(ROOT, f), encoding='utf8').read()
            except Exception: continue
            for m in set(re.findall(r'\bGMT[A-Za-z]+\b', t)): _IDX[0].setdefault(m, set()).add(f)
            _IDX[1][f] = t
    return _IDX


def bad_idents(block):
    """مراجع `GMTObj.member` بالتذكرة غير الموجودة بالكود وبلا علامة «(جديد)» بعدها."""
    objs, texts = ident_index(); out = []
    # كائنات جديدة = ملفّ gmt-xxx-yyy.js معلَّم (جديد) بنفس التذكرة ⇒ GMTXxxYyy
    new_objs = {'GMT' + ''.join(w.capitalize() for w in m.group(1).split('-')) for m in re.finditer(r'`gmt-([\w-]+)\.js`\s*\(\s*جديد', block)}
    for m in re.finditer(r'\b(GMT[A-Za-z]+)\.([A-Za-z_]\w*)', block):
        obj, mem = m.group(1), m.group(2)
        tail = block[m.end():m.end() + 40]
        if re.match(r'[`\s\(\)\{\}A-Za-z,:\u0600-\u06FF]{0,34}\(\s*جديد', tail): continue   # معلَّم جديد
        if obj in new_objs: continue
        if re.search(r'function\s+' + re.escape(mem) + r'\b|\b' + re.escape(mem) + r'\s*:\s*' + re.escape(mem) + r'\b', block): continue   # عضو معرَّف بنفس التذكرة
        if obj in objs and any(re.search(r'\b' + re.escape(mem) + r'\b', texts[f]) for f in objs[obj]): continue
        out.append(obj + '.' + mem)
    return sorted(set(out))


def lint_file(path, fix=False):
    text = open(path, encoding='utf8').read()
    lines, tickets = parse(text)
    problems, edits = [], []
    for tid, a, b in tickets:
        files_i = read_i = None
        for i in range(a, b):
            if lines[i].startswith('- الملفّات:'): files_i = i
            elif lines[i].startswith('- للقراءة:'): read_i = i
        if files_i is None: continue
        allowed = field_paths(lines[files_i])
        readp = field_paths(lines[read_i]) if read_i is not None else set()
        for p in allowed:
            if os.path.basename(p) in PROTECTED:
                problems.append((tid, 'محميّ بـ«الملفّات»: ' + p))
        # (٣) غير موجود وبلا (جديد)
        for m in TOK.finditer(lines[files_i]):
            p = m.group(1)
            tail = lines[files_i][m.end():m.end() + 12]
            if not exists(p) and not re.match(r'[`\s]*\(\s*جديد', tail) and os.path.basename(p) not in DEFAULTS and p not in new_elsewhere():
                problems.append((tid, 'بـ«الملفّات» غير موجود وبلا «(جديد)»: ' + p))
        # بقية التذكرة (خطوات/قبول/مزالق) — باستثناء أسطر الملفّات/للقراءة/ممنوع/العنوان
        new_out, new_read = [], []
        for i in range(a + 1, b):
            l = lines[i]
            if re.match(r'^- (الملفّات|للقراءة|ممنوع|العنوان|كلام المالك):', l): continue
            for m in TOK.finditer(l):
                p = m.group(1)
                if p in allowed or p in readp or os.path.basename(p) in DEFAULTS or os.path.basename(p) in PROTECTED: continue
                if os.path.basename(p) in {os.path.basename(x) for x in allowed | readp}: continue
                if re.match(r'^https?:', l[max(0, m.start() - 8):m.start()]): continue
                if '/' not in p and not exists(p): continue          # كلمة عامّة (index.js …) بلا مسار
                ctx = l[max(0, m.start() - 60):m.end() + 60]
                if not exists(p):
                    if WRITE_CTX.search(ctx) or 'جديد' in ctx: new_out.append(p)
                else:
                    new_read.append(p)
        for ident in bad_idents('\n'.join(lines[a:b])):
            problems.append((tid, 'مرجع كود غير موجود (غلط اسم؟ أو لازم «(جديد)» بعده): ' + ident))
        for p in dict.fromkeys(new_out):
            problems.append((tid, 'ملفّ ناتج مذكور بالخطوات وما هو بـ«الملفّات»: ' + p))
        for p in dict.fromkeys(new_read):
            problems.append((tid, 'ملفّ موجود مذكور بالخطوات وما هو بـ«الملفّات» ولا «للقراءة»: ' + p))
        if fix and (new_out or new_read):
            edits.append((tid, files_i, read_i, a, list(dict.fromkeys(new_out)), list(dict.fromkeys(new_read))))
    if fix and edits:
        # نطبّق من الأسفل للأعلى حتى ما تتحرّك الفهارس
        for tid, fi, ri, a, no, nr in sorted(edits, key=lambda e: -e[1]):
            if nr:
                add = ' · '.join('`%s`' % p for p in nr)
                if ri is not None: lines[ri] = lines[ri].rstrip() + ' · ' + add
                else: lines.insert(fi + 1, '- للقراءة: ' + add)
            if no:
                lines[fi] = lines[fi].rstrip() + ''.join(' · `%s` (جديد)' % p for p in no)
        open(path, 'w', encoding='utf8').write('\n'.join(lines))
    return problems, len(tickets)


def main():
    fix = '--fix' in sys.argv
    files = [a for a in sys.argv[1:] if not a.startswith('--')] or sorted(glob.glob(os.path.join(PACKS, '*.md')))
    if '--ci' in sys.argv: files = [f for f in files if os.path.basename(f) not in LEGACY]
    tot = bad = 0
    for f in files:
        probs, n = lint_file(f, fix)
        tot += n
        if probs:
            # بعد --fix بنعيد الفحص ونعرض الباقي بس
            if fix: probs, _ = lint_file(f, False)
        for tid, msg in probs:
            bad += 1
            print('%s · %s · %s' % (os.path.basename(f), tid, msg))
    print('— %d تذكرة · %d مشكلة%s' % (tot, bad, ' (بعد --fix)' if fix else ''))
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
