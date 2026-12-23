#!/usr/bin/env python3
"""استلام تسليم ذراع خارجي (م٥ · seq B1578–B1585) — بيقرا القرار للجلسة، ما بيكتب شي على المستودع لحاله.

الاستعمال:
  python3 tools/cc_review_delivery.py --zip GMT-DLV-0007-r1.zip [--apply]   (القديم: DELIVERY-GMT-PKG-….zip)     ← أيّ جلسة A/B/C (seq B1602)
  python3 tools/cc_review_delivery.py --manifest <manifest.json> <مجلّد_التسليم> [--apply]

شو بيعمل:
  ١) بيقرا الـmanifest (baseline_commit · allowed_files).
  ٢) أيّ ملفّ بالتسليم برّا المسموح ⇐ مرفوض (بيتبلّغ، ما بيندمج).
  ٣) لكلّ ملفّ مسموح: دمج ثلاثي `git merge-file` بين (الحالي ⇐ الأساس ⇐ نسخة الذراع)
     ⇐ إذا تغيّر الملفّ بالمستودع بعد الأساس، تعديلات الجلستين ما بتضيع؛ التعارض بيتعلّم.
  ٤) فحص صياغة JS (`node --check`) للـ.js وللسكربتات المضمّنة بالـHTML.
  ٥) بلا --apply: النتيجة بمجلّد مؤقّت + تقرير. مع --apply: بيكتب الملفّات المدموجة بلا تعارض بس
     (الـcommit والنشر قرار الجلسة بعد الاختبارات).
"""
import argparse, json, os, re, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FORBIDDEN = re.compile(r'(^|/)(sw\.js|gmt-core\.js|gmt-config\.js)$')
SQL = re.compile(r'\.sql$', re.I)   # SQL = اقتراح بس (B1603) — بيتنسخ لـout_dir/sql/ للمراجعة، ما بيتنفّذ


def git_show(commit, path):
    try:
        return subprocess.run(['git', '-C', ROOT, 'show', f'{commit}:{path}'], capture_output=True, check=True).stdout
    except subprocess.CalledProcessError:
        return None


def js_check(path, text):
    """فحص صياغة: الملفّ نفسه إن كان .js، أو كلّ <script> مضمّن بالـHTML."""
    chunks = [text] if path.endswith('.js') else re.findall(r'<script>([\s\S]*?)</script>', text)
    errs = []
    for i, c in enumerate(chunks):
        with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf8') as f:
            f.write(c)
        r = subprocess.run(['node', '--check', f.name], capture_output=True, text=True)
        os.unlink(f.name)
        if r.returncode:
            errs.append(f'سكربت {i + 1}: ' + (r.stderr.strip().splitlines() or ['?'])[-1])
    return errs


def names(text):
    """الدوال والـid بالملفّ — لكشف شي انحذف (B1583 §١٢: فحص المعرّفات والدوال والأحداث)."""
    return set(re.findall(r'function\s+([A-Za-z_$][\w$]*)', text)) | {'#' + x for x in re.findall(r'\bid="([^"]+)"', text)}


def blob(commit, path):
    r = subprocess.run(['git', '-C', ROOT, 'rev-parse', f'{commit}:{path}'], capture_output=True, text=True)
    return r.stdout.strip() if r.returncode == 0 else ''


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--manifest')
    ap.add_argument('--zip', help='ZIP التسليم كما رجّعه Claude العادي (فيه manifest.json) — أيّ جلسة A/B/C بتستلمه مباشرة (seq B1602)')
    ap.add_argument('delivery', nargs='?')
    ap.add_argument('--apply', action='store_true')
    ap.add_argument('--no-record', action='store_true', help='بلا تسجيل بسجلّ الحزم (للتجربة بس)')
    ap.add_argument('--brief', action='store_true', help='(B1686) ملخّص قصير بأقلّ توكنز: القرار + الملفّات + diff --stat + أوّل REPORT')
    a = ap.parse_args()
    if a.zip:
        import zipfile
        tmpd = tempfile.mkdtemp(prefix='cc_zip_')
        with zipfile.ZipFile(a.zip) as z:
            for i in z.infolist():   # (SH-F26) ZIP بلا علامة UTF-8 ⇒ الأسماء العربية بتنقرا cp437 مشوّهة وبتطلع «ملفّ جديد»/«ناقص»
                if not i.flag_bits & 0x800:
                    try: i.filename = i.filename.encode('cp437').decode('utf-8')
                    except (UnicodeEncodeError, UnicodeDecodeError): pass
            z.NameToInfo = {i.filename: i for i in z.filelist}
            nl = [x for x in z.namelist() if not x.endswith('/')]
            roots = {x.split('/')[0] for x in nl}
            strip = len(roots) == 1 and all('/' in x for x in nl)
            for n in z.namelist():
                if n.endswith('/') or '..' in n or n.startswith('/') or '__MACOSX' in n:
                    continue
                parts = n.split('/')
                if strip:
                    parts = parts[1:]
                if parts and parts[0] == 'files':
                    parts = parts[1:]
                if not parts or parts[0] == 'reference':
                    continue
                dst = os.path.join(tmpd, *parts)
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                open(dst, 'wb').write(z.read(n))
        a.delivery = tmpd
        a.manifest = a.manifest or os.path.join(tmpd, 'manifest.json')
    if not (a.manifest and a.delivery):
        ap.error('بدّه --zip أو --manifest + مجلّد التسليم')
    man = json.load(open(a.manifest, encoding='utf8'))
    base, allowed = man['baseline_commit'], set(man.get('allowed_files') or [])
    out_dir = tempfile.mkdtemp(prefix='cc_delivery_')
    rep = {'package': man.get('package'), 'item': man.get('item'), 'items': man.get('items') or [man.get('item')], 'plan': man.get('plan'), 'owner_messages': man.get('owner_messages'), 'workstream': man.get('workstream'), 'baseline': base, 'merged': [], 'conflicts': [], 'rejected': [],
           'sql': [], 'syntax': [], 'unchanged': [], 'removed': [], 'fingerprint_mismatch': [], 'missing': [], 'repo_moved': [], 'out_dir': out_dir}
    fps = man.get('fingerprints') or {}
    file_base = {}   # (A1791) بصمة الملفّ من commit غير baseline_commit المكتوب ⇐ منلاقي الـcommit الصحّ بالبصمة ومنعتمده أساس لهالملفّ
    rep['base_fixed'] = []
    for f, h in fps.items():   # الحزمة انبنت على نفس النسخة؟
        b = blob(base, f)
        if b and not b.startswith(h):
            hit = None
            try:
                revs = subprocess.run(['git', 'rev-list', '--all', '-n', '400', '--', f], capture_output=True, text=True, cwd=ROOT).stdout.split()
                for c in revs:
                    bb = blob(c, f)
                    if bb and bb.startswith(h):
                        hit = c; break
            except Exception:
                hit = None
            if hit:
                file_base[f] = hit; rep['base_fixed'].append({'file': f, 'base': hit[:10]})
            else:
                rep['fingerprint_mismatch'].append(f)

    files = []
    for dp, _, fs in os.walk(a.delivery):
        for f in fs:
            rel = os.path.relpath(os.path.join(dp, f), a.delivery).replace(os.sep, '/')
            if re.match(r'(manifest\.json|CHANGES\.md|REPORT\.md|PROGRESS\.md|WORKLOG\.md|START\.md|PACKAGE.*\.md|README\.md|CONSTITUTION\.md|REQUESTS\.md|CONTEXT\.md|PLAN\.md|MISSING_FILES\.md)$', rel) or rel.startswith('.') or rel.startswith('reference/'):
                continue
            files.append((re.sub(r'^files/', '', rel), rel))

    # (٢٠ ك١ · طلب المالك: وفّر التوكنز) نفايات بيئة المنفّذ بتنتجاهل صامتة: __pycache__/.pyc · سجلّ اختباراته · ملفّات تسليمه الإضافية — ما بتندمج ولا بتخلّي القرار «بدّه مراجعة»
    JUNK = re.compile(r'(^|/)(__pycache__/|evidence/|node-test-results[^/]*\.json$|CLAUDE_CODE_HANDOFF\.md$)|\.pyc$|\.log$')
    rep['junk_ignored'] = sorted(r for r, _ in files if JUNK.search(r))
    files = [(r, o) for r, o in files if not JUNK.search(r)]
    for rel, rel_open in sorted(files):
        if SQL.search(rel):
            dst = os.path.join(out_dir, 'sql', os.path.basename(rel))
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            open(dst, 'wb').write(open(os.path.join(a.delivery, rel_open), 'rb').read())
            rep['sql'].append({'file': rel, 'copy': dst})
            continue
        # (A1848 «اعطيه صلاحيات وصول للمشروع كاملا … ينزل ويعدل محليا … وانت بترجع بتدمج وبتنشر بعد الفحص»)
        # ملفّ برّا القائمة ⇐ بيندمج متل غيره بس بينعلّم «extra» للمراجعة · المحميّ (sw.js/gmt-config/gmt-core) بينرفض إلّا إذا البند سمح فيه صراحةً
        if FORBIDDEN.search(rel) and rel not in allowed:
            rep['rejected'].append(rel)
            continue
        if rel not in allowed:
            rep.setdefault('extra', []).append(rel)
        theirs = open(os.path.join(a.delivery, rel_open), 'rb').read()
        # (٢٠ ك١) سبب رفض/كسر حقيقي: المنفّذ أحياناً بيكتب إيموجي كـ«surrogate pairs» (UTF-8 غير صالح: \xed\xa0…) ⇒ بيكسر release.py وبيطلع � بالمتصفّح ⇒ إصلاح آلي قبل الدمج
        if re.search(rb'\xed[\xa0-\xbf][\x80-\xbf]', theirs):
            try:
                theirs = theirs.decode('utf-8', errors='surrogatepass').encode('utf-16', 'surrogatepass').decode('utf-16').encode('utf-8')
                rep.setdefault('utf8_repaired', []).append(rel)
            except Exception:
                rep['rejected'].append(rel + ' (UTF-8 غير صالح وما انصلّح)'); continue
        # (٢٠ ك١) المنفّذ بيستبدل ملفّ دراسة كامل بنسخة مختصرة ⇒ الدمج الآلي بيمسح هيكل ①–⑨ وسطر «مراجَعة ✅» (البند بيرجع لطابور الدراسة) ⇒ ما بنستبدل: بنلحق نسخته كقسم «تحديث تسليم المنفّذ»
        if rel.startswith('docs/studies/') and rel.endswith('.md') and os.path.exists(cur_p_early := os.path.join(ROOT, rel)):
            try:
                cur_t = open(cur_p_early, encoding='utf8').read(); th_t = theirs.decode('utf8', 'replace')
                if (len(re.findall(r'(?m)^## ', th_t)) < 0.7 * len(re.findall(r'(?m)^## ', cur_t))) or ('مراجَعة ✅' in cur_t[:600] and 'مراجَعة ✅' not in th_t[:600]):
                    if th_t.strip() != cur_t.strip() and 'تحديث تسليم المنفّذ الخارجي' not in cur_t:
                        rep.setdefault('study_appended', []).append(rel)
                        if a.apply:
                            body = '\n'.join(l for i, l in enumerate(th_t.split('\n')) if not (i == 0 and l.startswith('# '))).strip('\n')
                            open(cur_p_early, 'w', encoding='utf8').write(cur_t.rstrip('\n') + '\n\n## تحديث تسليم المنفّذ الخارجي (' + (man.get('package') or 'تسليم') + ')\n> (أُلحق كما سلّمه — هيكل الدراسة ①–⑨ وحالتها فوق بقيت؛ الدمج الآلي كان رح يستبدلها)\n' + body + '\n')
                    continue
            except Exception:
                pass
        b = git_show(file_base.get(rel, base), rel)
        cur_p = os.path.join(ROOT, rel)
        cur = open(cur_p, 'rb').read() if os.path.exists(cur_p) else None
        if b is None and cur is not None and rel.startswith('docs/studies/'):
            b = cur   # (B1693) هيكل الدراسة انخلق بعد commit الأساس ⇐ الهيكل الحالي هو الأساس
        if b is None and cur is None:
            # (A1832) ملفّ جديد مسموح بالـmanifest (المواصفة كتبته «(جديد)») ⇐ بينقبل كما هو بعد فحص الصياغة
            se = js_check(rel, theirs.decode('utf8', 'replace'))
            if se:
                rep['syntax'].append({'file': rel, 'error': se}); continue
            dst = os.path.join(out_dir, rel)
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            open(dst, 'wb').write(theirs)
            rep.setdefault('new', []).append(rel)
            rep['merged'].append(rel)
            if a.apply:
                os.makedirs(os.path.dirname(cur_p) or '.', exist_ok=True)
                open(cur_p, 'wb').write(theirs)
            continue
        if b is None and cur is not None and theirs == cur:
            rep['unchanged'].append(rel)   # (٢٠ ك١) انطبق قبل (إعادة تشغيل) ⇐ مو رفض
            continue
        if b is None or cur is None:
            rep['rejected'].append(rel + ' (مو موجود بالأساس/المستودع — ملفّ جديد بدّه قرار الجلسة)')
            continue
        if theirs == b:
            rep['unchanged'].append(rel)
            continue
        if cur != b:
            rep['repo_moved'].append(rel)   # الملفّ تغيّر بالمستودع بعد الأساس ⇐ الدمج الثلاثي بيحفظ الشغلين
        gone = sorted(names(b.decode('utf8', 'replace')) - names(theirs.decode('utf8', 'replace')))
        if gone:
            rep['removed'].append({'file': rel, 'names': gone[:20]})
        tmp = {}
        for k, v in (('cur', cur), ('base', b), ('theirs', theirs)):
            p = os.path.join(out_dir, k + '_' + rel.replace('/', '__'))
            open(p, 'wb').write(v)
            tmp[k] = p
        r = subprocess.run(['git', 'merge-file', '-p', '-L', 'المستودع الحالي', '-L', 'الأساس ' + base, '-L', 'الذراع', tmp['cur'], tmp['base'], tmp['theirs']], capture_output=True)
        merged = r.stdout
        dst = os.path.join(out_dir, rel)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        open(dst, 'wb').write(merged)
        if r.returncode:
            # (A1791) تعارض بسطور النسخ بس (`?v=` · VERSION) ⇐ دايماً من الجلسة ⇐ منآخد نسخة المستودع الحالي لحاله
            txt = merged.decode('utf8', 'replace')
            HK = re.compile(r'<<<<<<< المستودع الحالي\n([\s\S]*?)=======\n([\s\S]*?)>>>>>>> الذراع\n')
            norm = lambda x: re.sub(r'\?v=[0-9A-Za-z._-]+|gmt-v\d+[a-z]\d*', '?v=X', x)
            hunks = HK.findall(txt)
            if hunks and all(norm(o) == norm(t) for o, t in hunks):
                merged = HK.sub(lambda m: m.group(1), txt).encode('utf8')
                open(dst, 'wb').write(merged)
                rep.setdefault('auto_resolved', []).append({'file': rel, 'hunks': len(hunks), 'why': 'سطور نسخ ?v= بس ⇐ نسخة المستودع'})
            else:
                rep['conflicts'].append({'file': rel, 'hunks': r.returncode})
                continue
        se = js_check(rel, merged.decode('utf8', 'replace'))
        if se:
            rep['syntax'].append({'file': rel, 'errors': se})
            continue
        rep['merged'].append(rel)
        if a.apply:
            open(cur_p, 'wb').write(merged)

    delivered = {f for f, _ in files}
    # (B1608) «اللي اشتغل يكتب شو اشتغل كيف اشتغل … برونتات» ⇐ WORKLOG/CHANGES/REPORT إلزامية والجلسة بتقراهم أوّل شي
    rep['docs'] = {}
    for d in ('WORKLOG.md', 'CHANGES.md', 'REPORT.md', 'PROGRESS.md'):
        for cand in (os.path.join(a.delivery, d), os.path.join(a.delivery, 'files', d)):
            if os.path.exists(cand):
                rep['docs'][d] = open(cand, encoding='utf8', errors='replace').read()[:8000]
                break
    rep['docs_missing'] = [d for d in ('WORKLOG.md', 'CHANGES.md', 'REPORT.md') if len(re.sub(r'\s', '', rep['docs'].get(d, ''))) < 40]
    rep['missing'] = sorted(f for f in (man.get('expected_files') or []) if f not in delivered)
    # القرار (B1583 §١٢ المرحلة الثالثة)
    if any(FORBIDDEN.search(f) for f in rep['rejected']):
        d = ('Rejected', 'مرفوض — لمس ملفّات ممنوعة')
    elif rep['rejected'] or rep['syntax']:
        d = ('Needs correction', 'رجوع للذراع بتعليمات تصحيح')
    elif rep['fingerprint_mismatch']:
        d = ('Needs correction', 'الحزمة مبنية على نسخة غير الأساس المكتوب')
    elif rep['removed'] or rep['conflicts'] or rep['sql']:
        d = ('Requires architecture review', 'بدّه مراجعة الجلسة — حذف دوال/عناصر أو تعارض دمج' + (' · SQL مقترح: اقراه وطابقه مع القاعدة وخود موافقة المالك قبل التنفيذ' if rep['sql'] else ''))
    elif rep.get('extra'):
        d = ('Requires architecture review', 'عدّل ملفّات برّا الحزمة (مسموح · A1848): ' + ' · '.join(rep['extra'][:6]) + ' — راجع الفرق فيهن قبل الدمج')
    elif not rep['merged'] and not rep['sql']:
        d = ('Needs correction', 'ما في تعديل فعلي')
    elif man.get('done') is False and not re.search(r'pending', str(man.get('delivery_status', '')), re.I):
        d = ('Waiting for integration', 'الذراع قال ما خلّص — كمّل بنصّ الاستكمال')
    elif rep['docs_missing']:
        d = ('Needs correction', 'ناقص ' + ' · '.join(rep['docs_missing']) + ' — اطلب منه يكتب شو اشتغل وكيف والبرومبتات (B1608)')
    elif rep['repo_moved'] or rep['missing']:
        d = ('Accepted with minor issues', 'قبول مبدئي — راجع الدمج الثلاثي/الملفّات الناقصة ثمّ الاختبارات')
    else:
        d = ('Accepted', 'قبول مبدئي ⇐ شغّل الاختبارات')
    rep['decision'], rep['verdict'] = d
    # (B1660 · ق٢) سجلّ الحزم الدائم — نتيجة كلّ استلام بتنكتب بالمستودع (مو بجهاز المالك)
    # (B1668 «يضل عنا ارشيف واعرف اي zip») نسخة من التسليم بالأرشيف الخاصّ — بالاسم نفسه، ولا شي بينكتب فوق شي
    if a.zip and not a.no_record:
        arch = os.environ.get('GMT_ARCHIVE_REPO') or os.path.join(os.path.dirname(ROOT), 'gmt-archive')
        if os.path.isdir(os.path.join(arch, '.git')):
            import shutil
            dst_dir = os.path.join(arch, 'packages', re.sub(r'[^\w.-]', '', str(rep.get('package') or 'unknown'))[:80])
            os.makedirs(dst_dir, exist_ok=True)
            dst = os.path.join(dst_dir, os.path.basename(a.zip))
            if not os.path.exists(dst):
                shutil.copy2(a.zip, dst)
            rep['archived'] = os.path.relpath(dst, arch)
    if not a.no_record and rep.get('package'):
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import cc_packages
        st = {'Rejected': 'rejected', 'Needs correction': 'needs_fix', 'Waiting for integration': 'waiting'}.get(d[0], 'review')
        cc_packages.record({'package': rep['package'], 'plan': rep.get('plan'), 'items': [i for i in rep['items'] if i], 'baseline': base,
                            'state': st, 'note': d[0] + ' — ' + d[1], 'merged': rep['merged'][:30]})
        rep['registry'] = st
    if a.brief:
        # (B1686 «تختصر توكينز قدر الامكان») — الوثائق الطويلة ⇐ أوّلها بس · والفرق ⇐ إحصاء لكلّ ملفّ
        rep['docs'] = {k: (v[:1500] + ('…' if len(v) > 1500 else '')) for k, v in rep['docs'].items() if k in ('REPORT.md', 'CHANGES.md')}
        try:
            rep['diffstat'] = subprocess.run(['git', '-C', ROOT, 'diff', '--stat', '--'] + list(rep.get('merged') or []), capture_output=True, text=True).stdout.strip()[-2000:] if a.apply else None
        except Exception:
            pass
    print(json.dumps(rep, ensure_ascii=False, indent=None if a.brief else 2))
    return 0 if d[0].startswith('Accepted') else 1


if __name__ == '__main__':
    sys.exit(main())
