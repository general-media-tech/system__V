#!/usr/bin/env python3
"""scripts/release.py — نشر مجمّع بأمر واحد (SH-D03 · المالك س1136 «النشر بياخذ توكينز ⇒ اجمع كلّ مجموعة تحديثات مرّة وحدة»).

الاستعمال (من جذر المستودع، بعد ما تخلّص تعديلاتك وتعمل commit/stage لها):
  python3 scripts/release.py --title "عنوان البطاقة" --body "• سطر\\n• سطر" --pages orders.html store.html [--tag جديد|تحسين|إصلاح] [--who "الجلسة A"] [--why "طلب المالك"]
  python3 scripts/release.py --dry-run ...     (يفحص ويطبع الخطّة بلا كتابة ولا commit ولا push)
  python3 scripts/release.py --self-test       (اختبار داخلي للدوالّ الصافية)

الخطوات: ١) دمج الفرع الحيّ (توقّف عند التعارض) ٢) رقم النسخة الجاية = أعلى رقم بـsw.js + بطاقات «شو الجديد» + ١
٣) رفع VERSION بـsw.js و?v= بكلّ html/js ٤) بطاقة «شو الجديد» ٥) حارس sw.js (لا يقلّ عن 20000 بايت · فيه VERSION — لأنّه انقصّ لصفر مرّتين)
٦) البوّابات: syntax · t_owner_patterns · t_assets_versions · t_tool_charter · t_wn_try · t_probe_marker ٧) commit + دمج أخير + push للفرعين.
فشل أيّ بوّابة ⇒ توقّف بلا commit/push (والتعديلات تبقى بالشجرة لتصلحها)."""
import argparse, os, re, subprocess, sys, datetime

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
LIVE = 'claude/tender-tesla-1x135d'   # ⚠️ هذا الفرع هو اللي ينشره GitHub Pages (scripts/gov.conf)
PEER = 'claude/wonderful-noether-fxb1fi'
GATES = ['syntax', 't_owner_patterns', 't_assets_versions', 't_tool_charter', 't_wn_try', 't_probe_marker']
SW_MIN = 20000
TRAILER = os.environ.get('GMT_TRAILER') or ('\n\nCo-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>\n'
           'Claude-Session: https://claude.ai/code/session_01XEjHNW9dqo1zWS8cEcUN7i')


def sh(*a, check=True, capture=True):
    r = subprocess.run(a, cwd=ROOT, text=True, capture_output=capture)
    if check and r.returncode != 0:
        raise SystemExit('✘ ' + ' '.join(a) + '\n' + (r.stdout or '')[-800:] + (r.stderr or '')[-800:])
    return r


def cur_version(sw_text):
    m = re.search(r"const VERSION = 'gmt-v(\d{8})b(\d+)'", sw_text)
    return (m.group(1), int(m.group(2))) if m else None


def next_build(sw_text, wn_text):
    """أعلى رقم بين sw.js وتعليقات «دفعة gmt-v…bNNN» بشو الجديد (حتى ما نتصادم مع جلسة تانية) + ١"""
    v = cur_version(sw_text)
    nums = [int(x) for x in re.findall(r'دفعة gmt-v\d{8}b(\d+)', wn_text)]
    return max([v[1] if v else 0] + nums) + 1


def bump(text, old, new):
    return text.replace(old, new)


def retag(texts, changed, new):
    """(٢٢ ك١) كلّ ملفّ js تغيّر محتواه ⇒ رقم ?v= تبعه بيترفع وين ما انذكر — بلاه المتصفّح بيضلّ لحدّ ١٠ دقايق على النسخة القديمة مع صفحة جديدة.
    texts: {مسار: نصّ} بتتعدّل بمكانها · ملفّ js انرفع فيه رقم = تغيّر هو كمان (سلسلة التحميل الكسول). بترجع الملفّات اللي انكتب فيها."""
    todo, done, wrote = list(changed), set(), set()
    while todo:
        j = todo.pop()
        if j in done or not j.endswith('.js'): continue
        done.add(j)
        rx = re.compile(r'(?<![\w./-])((?:\./)?' + re.escape(j) + r'\?v=)[\w.]+')
        for f, t in texts.items():
            t2 = rx.sub(lambda m: m.group(1) + new, t)
            if t2 != t:
                texts[f] = t2; wrote.add(f)
                if f.endswith('.js') and f not in done: todo.append(f)
        lz = texts.get('gmt-lazylib.js')
        if lz and ("src: '" + j + "'") in lz:      # رقم موحَّد لملفّات التحميل عند الحاجة
            t2 = re.sub(r"var V = '\?v=[\w.]+'", "var V = '?v=" + new + "'", lz)
            if t2 != lz: texts['gmt-lazylib.js'] = t2; wrote.add('gmt-lazylib.js'); todo.append('gmt-lazylib.js')
    return wrote


def make_card(build, ver, vnum, title, body, pages, tag, who, why, at):
    esc = lambda x: str(x).replace('\\', '\\\\').replace("'", "\\'")
    pages = [x.strip() for p in pages for x in str(p).replace(',', ' ').split() if x.strip()]   # (t_all_buttons) --pages a.html,b.html كانت تنكتب عنصراً واحداً ⇒ رابط مكسور بـ«شو الجديد»
    pg = ', '.join("'" + esc(p) + "'" for p in pages)
    b = '\\n'.join(esc(line) for line in str(body).replace('\\n', '\n').split('\n'))
    return ("    /* دفعة gmt-v%sb%d (%s) */\n" % (ver, build, esc(who)) +
            "    { v: %d, tag: '%s', at: '%s', t: '%s', pages: [%s],\n      d: '%s',\n      w: '%s' },\n" % (vnum, esc(tag), at, esc(title), pg, b, esc(why)))


def self_test():
    ok = True
    sw = "const VERSION = 'gmt-v20261215b162';"
    wn = "/* دفعة gmt-v20261215b165 (x) */ { v: 860, tag:'x' }"
    ok &= cur_version(sw) == ('20261215', 162)
    ok &= next_build(sw, wn) == 166            # أعلى بطاقة (165) أعلى من sw.js ⇒ 166
    ok &= next_build(sw, '') == 163
    c = make_card(163, '20261215', 861, "عنوان 'اختبار'", 'سطر ١\nسطر ٢', ['orders.html'], 'جديد', 'الجلسة A', 'طلب', '2026-12-16T00:00:00Z')
    ok &= "\\'اختبار\\'" in c and 'سطر ١\\nسطر ٢' in c and 'gmt-v20261215b163' in c
    ok &= bump('a?v=20261215b162 b', '20261215b162', '20261215b163') == 'a?v=20261215b163 b'
    T = {'a.html': '<script src="gmt-x.js?v=1"></script><script src="gmt-xy.js?v=1"></script><script src="gmt-lazylib.js?v=1">', 'gmt-y.js': "s.src='gmt-x.js?v=1'", 'b.html': 'gmt-y.js?v=1', 'gmt-lazylib.js': "var V = '?v=1'; z: { src: 'lz.js' }"}
    w = retag(T, ['gmt-x.js', 'lz.js', 'old.html'], 'N')
    ok &= 'gmt-x.js?v=N' in T['a.html'] and 'gmt-xy.js?v=1' in T['a.html'] and T['b.html'] == 'gmt-y.js?v=N'
    ok &= "'?v=N'" in T['gmt-lazylib.js'] and 'gmt-lazylib.js?v=N' in T['a.html'] and w == {'a.html', 'b.html', 'gmt-y.js', 'gmt-lazylib.js'}
    print('SELF-TEST', 'PASS' if ok else 'FAIL'); return 0 if ok else 1


# (seq 2361 «كلشي بينشر يزانن مع مركز القيادة تقدمه») ثلاث خطوات — ولا وحدة بتوقف النشر إذا فشلت
CC_GEN = ('data/cc_ws/', 'data/command_center', 'data/brain_digest.json', 'docs/studies/README.md')


def cc_build():
    """نسب الخطط والبنود والإصدارات بمركز القيادة بتتولّد من جديد وبتطلع مع نفس النشرة."""
    try:
        r = subprocess.run(['python3', 'tools/cc_build.py'], cwd=ROOT, capture_output=True, text=True, timeout=90)
        print('   ✔ مركز القيادة تحدّث' if r.returncode == 0 else '   ⚠ مركز القيادة ما تولّد: ' + (r.stderr or r.stdout)[-160:])
    except Exception as e: print('   ⚠ مركز القيادة ما تولّد:', e)


def one_at_a_time():
    """(b404 · ٢٣ ك١) نشرتين سوا بنفس المجلّد ⇒ وحدة عملت commit لتعارض التانية ونزل عالحيّ بعلامات «<<<<<<<»."""
    import fcntl
    f = open(os.path.join(sh('git', 'rev-parse', '--absolute-git-dir').stdout.strip(), 'gmt-release.lock'), 'w')
    try: fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError: sys.exit('✘ في نشرة تانية شغّالة بنفس المجلّد — استنّاها تخلص')
    return f


def markers():
    r = sh('git', '-c', 'core.quotepath=off', 'grep', '-lE', '^(<<<<<<<|>>>>>>>) ', '--', '*.js', '*.html', '*.json', '*.py', '*.css', '*.md', check=False)
    return [x for x in r.stdout.split('\n') if x]


def cc_conflicts():
    """جلستين نشروا سوا ⇒ التعارض بملفّات مولّدة بس: ناخد الحيّ ومنولّدها من جديد. أيّ ملفّ تاني ⇒ منوقف متل قبل."""
    fs = [x for x in sh('git', '-c', 'core.quotepath=off', 'diff', '--name-only', '--diff-filter=U', check=False).stdout.split('\n') if x]
    if not fs or not all(f.startswith(CC_GEN) for f in fs): return False
    for f in fs: sh('git', 'checkout', '--theirs', '--', f)
    cc_build(); sh('git', 'add', '-A'); return True


def cc_progress(build, title):
    """سطر «مين ماسك شو» لكلّ قسم حاجزته هالجلسة ⇒ بيصير «انتشرت bNNN» فوراً."""
    try:
        sys.path.insert(0, os.path.join(ROOT, 'tools')); import cc_claim
        mine = cc_claim.me()
        for code, v in cc_claim.load().items():
            if v.get('status') == 'active' and v.get('session') == mine:
                r = subprocess.run(['python3', 'tools/cc_claim.py', 'beat', code, '✅ انتشرت b%d: %s' % (build, title)], cwd=ROOT, capture_output=True, text=True, timeout=30)
                print('   ' + (r.stdout.strip().split('\n') or [''])[-1])
    except Exception as e: print('   ⚠ لوحة «مين ماسك شو» ما تحدّثت:', e)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--title'); ap.add_argument('--body', default=''); ap.add_argument('--pages', nargs='*', default=[])
    ap.add_argument('--tag', default='تحسين'); ap.add_argument('--who', default='الجلسة A'); ap.add_argument('--why', default='طلب المالك')
    ap.add_argument('--live', default=LIVE); ap.add_argument('--dry-run', action='store_true'); ap.add_argument('--self-test', action='store_true')
    ap.add_argument('--no-push', action='store_true')
    a = ap.parse_args()
    if a.self_test: sys.exit(self_test())
    if not a.title: sys.exit('✘ --title مطلوب (بطاقة «شو الجديد»)')

    lock = one_at_a_time()   # بيضلّ ممسوك لآخر التشغيل
    st = sh('git', 'status', '--porcelain').stdout
    if re.search(r'^(UU|AA|DU|UD)', st, re.M): sys.exit('✘ في تعارض دمج غير محلول')
    print('١) دمج الفرع الحيّ…')
    sh('git', 'fetch', '-q', 'origin', a.live); sh('git', 'fetch', '-q', 'origin', PEER, check=False)
    if not a.dry_run:
        r = sh('git', 'merge', '-q', '--no-edit', 'origin/' + a.live, check=False)
        if r.returncode == 0: r = sh('git', 'merge', '-q', '--no-edit', 'origin/' + PEER, check=False)
        if r.returncode != 0: sys.exit('✘ تعارض بالدمج — حلّه ثمّ أعد التشغيل\n' + (r.stdout or '')[-400:])
    sw_p, wn_p = os.path.join(ROOT, 'sw.js'), os.path.join(ROOT, 'gmt-whatsnew.js')
    sw, wn = open(sw_p, encoding='utf-8').read(), open(wn_p, encoding='utf-8').read()
    if len(sw.encode('utf-8')) < SW_MIN or not cur_version(sw): sys.exit('✘ sw.js غير سليم (%d بايت) — استرجعه من الفرع الحيّ قبل النشر' % len(sw.encode('utf-8')))
    if not a.dry_run: subprocess.run(['python3', 'tools/gen_btn_index.py'], cwd=ROOT, capture_output=True, timeout=60)   # فهرس البحث 🔎 يعرف الأزرار الجديدة
    ver, n0 = cur_version(sw); build = next_build(sw, wn); old, new = '%sb%d' % (ver, n0), '%sb%d' % (ver, build)
    vnum = max([int(x) for x in re.findall(r'\{ v: (\d+),', wn)] or [0]) + 1
    print('٢) النسخة: %s ⇐ %s · بطاقة v=%d' % (old, new, vnum))
    if a.dry_run:
        print('٣) [dry-run] ما بيكتب. البوّابات بتتشغّل على الشجرة الحالية:');
    else:
        files = [f for f in sh('git', '-c', 'core.quotepath=off', 'ls-files', '*.html', '*.js').stdout.split('\n') if f and f not in ('gmt-whatsnew.js',) and not f.startswith(('tests/', 'node_modules/'))]
        n = 0
        for f in files:
            p = os.path.join(ROOT, f)
            try: t = open(p, encoding='utf-8').read()
            except Exception: continue
            if old in t: open(p, 'w', encoding='utf-8').write(bump(t, old, new)); n += 1
        print('٣) رفع الإصدار بـ%d ملفّ' % n)
        base = sh('git', 'log', '-1', '--format=%H', 'origin/' + a.live, '--', 'sw.js').stdout.strip()
        ch = [f for f in sh('git', '-c', 'core.quotepath=off', 'diff', '--name-only', base, '--', '*.js').stdout.split('\n') if f in set(files) and f != 'sw.js'] if base else []
        # الملفّات اللي تغيّر فيها رقم النسخة بس (خطوة ٣ فوق) مو «متغيّرة»
        ch = [f for f in ch if re.sub(r'\?v=[\w.]+', '', sh('git', 'show', base + ':' + f, check=False).stdout or '') != re.sub(r'\?v=[\w.]+', '', open(os.path.join(ROOT, f), encoding='utf-8').read())]
        tx = {}
        for f in files:
            if f == 'sw.js': continue
            try: tx[f] = open(os.path.join(ROOT, f), encoding='utf-8').read()
            except Exception: pass
        for f in retag(tx, ch, new): open(os.path.join(ROOT, f), 'w', encoding='utf-8').write(tx[f])
        print('   ↑ رقم جديد لـ%d ملفّ js تغيّر: %s' % (len(ch), ' '.join(ch)[:300]))
        card = make_card(build, ver, vnum, a.title, a.body, a.pages, a.tag, a.who, a.why, datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ'))
        m = re.search(r'    /\* دفعة gmt-v\d{8}b\d+', wn)
        if not m: sys.exit('✘ ما لقيت موقع إدراج البطاقة بـgmt-whatsnew.js')
        open(wn_p, 'w', encoding='utf-8').write(wn[:m.start()] + card + wn[m.start():])
        sw2 = open(sw_p, encoding='utf-8').read()
        if len(sw2.encode('utf-8')) < SW_MIN or new not in sw2: sys.exit('✘ sw.js بعد الرفع غير سليم — أوقفت')
        subprocess.run(['node', '--check', 'gmt-whatsnew.js'], cwd=ROOT, check=True)
    print('٤) البوّابات…')
    for g in GATES:
        r = subprocess.run(['node', 'tests/harness/%s.js' % g], cwd=ROOT, text=True, capture_output=True, timeout=600)
        out = (r.stdout or '') + (r.stderr or '')
        good = r.returncode == 0 and not re.search(r'✘|^FAIL|errors: [1-9]', out, re.M)
        print('   %s %s' % ('✔' if good else '✘', g))
        if not good: sys.exit('✘ بوّابة فاشلة: %s\n%s' % (g, out[-600:]))
    if a.dry_run: print('✅ dry-run نظيف — جاهز للنشر الفعلي'); return
    sh('git', 'ls-files', '-m', 'tests/harness/wnt_*', check=False)
    for f in [x for x in sh('git', '-c', 'core.quotepath=off', 'ls-files', '-m').stdout.split('\n') if 'wnt_' in x]: sh('git', 'checkout', '--', f, check=False)
    # (SH-D03) قياس تغطية الأزرار بيتجدّد مع كلّ نشر — بطاقة «صحّة النظام» بالتقرير الأسبوعي بتقراه (فشله ما بيوقف النشر)
    try: subprocess.run(['python3', 'tools/btn_coverage.py', '--json', 'data/btn_coverage.json'], cwd=ROOT, capture_output=True, timeout=60)
    except Exception as e: print('   ⚠ قياس الأزرار ما انعمل:', e)
    cc_build()
    if markers(): sys.exit('✘ علامات تعارض بالملفّات: ' + ' · '.join(markers()[:8]))
    sh('git', 'add', '-A'); sh('git', 'commit', '-q', '-m', 'b%d: %s%s' % (build, a.title, TRAILER))
    sh('git', 'fetch', '-q', 'origin', a.live); sh('git', 'fetch', '-q', 'origin', PEER, check=False)
    r = sh('git', 'merge', '-q', '--no-edit', 'origin/' + a.live, check=False)
    if r.returncode == 0: r = sh('git', 'merge', '-q', '--no-edit', 'origin/' + PEER, check=False)
    if r.returncode != 0 and cc_conflicts(): r = sh('git', 'commit', '-q', '--no-edit', check=False)
    if r.returncode != 0: sys.exit('✘ تعارض بالدمج الأخير (غالباً بطاقة/نسخة جلسة تانية) — حلّه وأعد التشغيل بنسخة أعلى')
    sw3 = open(sw_p, encoding='utf-8').read()
    if len(sw3.encode('utf-8')) < SW_MIN: sys.exit('✘ sw.js صار صغير بعد الدمج الأخير — ما دفعت')
    # البوّابات اشتغلت قبل الدمج الأخير ⇒ الشجرة اللي رح تنزل فعلاً لازم تنفحص كمان
    if markers(): sys.exit('✘ علامات تعارض بعد الدمج الأخير — ما دفعت: ' + ' · '.join(markers()[:8]))
    r = subprocess.run(['node', 'tests/harness/syntax.js'], cwd=ROOT, capture_output=True, text=True)
    if r.returncode != 0: sys.exit('✘ خطأ كود بعد الدمج الأخير — ما دفعت\n' + r.stdout[-400:])
    if a.no_push: print('✅ تمّ commit محلياً (بلا push)'); return
    sh('git', 'push', '-q', 'origin', 'HEAD:' + a.live)
    sh('git', 'push', '-q', 'origin', 'HEAD:' + PEER, check=False)   # فرع الجلسة B الموازي (مو منشور — Pages من LIVE بس)
    br = sh('git', 'rev-parse', '--abbrev-ref', 'HEAD').stdout.strip()
    if br and br != 'HEAD': sh('git', 'push', '-q', 'origin', br, check=False)
    print('✅ نُشرت b%d' % build)
    if a.live == LIVE: cc_progress(build, a.title)


if __name__ == '__main__':
    main()
