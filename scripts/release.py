#!/usr/bin/env python3
"""scripts/release.py — نشر مجمّع بأمر واحد (SH-D03 · المالك س1136 «النشر بياخذ توكينز ⇒ اجمع كلّ مجموعة تحديثات مرّة وحدة»).

الاستعمال (من جذر المستودع، بعد ما تخلّص تعديلاتك وتعمل commit/stage لها):
  python3 scripts/release.py --title "عنوان البطاقة" --body "• سطر\\n• سطر" --pages orders.html store.html [--tag جديد|تحسين|إصلاح] [--who "الجلسة A"] [--why "طلب المالك"]
  python3 scripts/release.py --dry-run ...     (يفحص ويطبع الخطّة بلا كتابة ولا commit ولا push)
  python3 scripts/release.py --self-test       (اختبار داخلي للدوالّ الصافية)

الخطوات: ١) دمج الفرع الحيّ (توقّف عند التعارض) ٢) رقم النسخة الجاية = أعلى رقم بـsw.js + بطاقات «شو الجديد» + ١
٣) رفع VERSION بـsw.js و?v= بكلّ html/js ٤) بطاقة «شو الجديد» ٥) حارس sw.js (لا يقلّ عن 20000 بايت · فيه VERSION — لأنّه انقصّ لصفر مرّتين)
٦) البوّابات: syntax · t_owner_patterns · t_assets_versions · t_tool_charter · t_wn_try · t_probe_marker ٧) commit + دمج أخير + push للفرعين.
فشل أيّ بوّابة ⇒ توقّف بلا commit/push (والتعديلات تبقى بالشجرة لتصلحها).

(seq 2379) رقم فريد لكلّ جلسة + نشر فوق بعض بلا تدخّل: آخر خانة بالرقم = الجلسة (tools/cc_claim.py LANES: A⇐1 · B⇐2 · C⇐3 …) ⇒ جلستين ما بياخدوا نفس الرقم.
ما في داعي تفحص آخر نشرة ولا تغيّر ?v= بإيدك: السكربت بيعدّل توكنات ملفّات gmt-*.js اللي غيّرتها، وإذا سبقتك جلسة بيدمجها وبياخد رقمك الجاي وبيعيد الرفع لحاله،
وبيستنّى الموقع يخلص بناء النشرة اللي قبلك (كلّ رفع بيلغي البناء الشغّال ⇒ المالك ما بيشوف ولا وحدة)."""
import argparse, os, re, subprocess, sys, datetime, time, urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
LIVE = 'claude/tender-tesla-1x135d'   # ⚠️ هذا الفرع هو اللي ينشره GitHub Pages (scripts/gov.conf)
PEER = 'claude/wonderful-noether-fxb1fi'
GATES = ['syntax', 't_owner_patterns', 't_assets_versions', 't_tool_charter', 't_wn_try', 't_probe_marker', 't_handlers_exist']
FAST = ['syntax', 't_handlers_exist']
SW_MIN = 20000
SITE = 'https://general-media-tech.github.io/system__V/'
# (C · 23 ك1) نسخة بفرع واحد ما بتحدّث origin/<الفرع> بـ«fetch origin X» ⇒ كان يدمج نسخة قديمة من الحيّ والدفع ينرفض ٨ مرّات «سبقتني»
def ref(b): return '+refs/heads/%s:refs/remotes/origin/%s' % (b, b)
BUILD_WAIT = 270   # بناء الموقع ~١٦٥ ثانية
PROTECTED = ('gmt-core.js', 'gmt-config.js')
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


def lane():
    try:
        sys.path.insert(0, os.path.join(ROOT, 'tools')); import cc_claim
        return cc_claim.lane()
    except Exception: return ('؟', 0)


def next_build(sw_text, wn_text, last=None):
    """أعلى رقم بين sw.js وتعليقات «دفعة gmt-v…bNNN» بشو الجديد + ١ · ومع last: أوّل رقم بعده آخر خانته last (رقم الجلسة الفريد)"""
    v = cur_version(sw_text)
    nums = [int(x) for x in re.findall(r'دفعة gmt-v\d{8}b(\d+)', wn_text)]
    n = max([v[1] if v else 0] + nums) + 1
    return n if last is None else n + (last - n) % 10


def bump(text, old, new):
    return text.replace(old, new)


def retoken(text, names, new):
    """?v= لكلّ ملفّ تغيّر ⇒ النسخة الجديدة (بدل ما كلّ جلسة تعدّلها بإيدها)"""
    for f in names: text = re.sub(r'(?<![\w-])' + re.escape(f) + r'\?v=[0-9a-z]+', f + '?v=' + new, text)
    return text


HUNK = re.compile(r'<<<<<<< [^\n]*\n(.*?)=======\r?\n(.*?)>>>>>>> [^\n]*\n', re.S)
# (CRIT-F06 · المالك seq 2495 «حل مشكلة البطء») كانت كلّ نشرة ترفع ?v= لكلّ ملفّ واقف على النسخة الحالية (٧٦ ملفّ · ~١٫٥ م.ب مضغوطة) ولو ما تغيّر
# ⇒ كلّ جهاز ينزّلهم من جديد بعد كلّ نشرة. هلّق: بس اللي تغيّر محتواه + هالاتنين (رقمهم = رقم النشرة: الانترو والتحديث بيقروه).
ALWAYS = ('gmt-pwa.js', 'gmt-whatsnew.js')


def retoken_all(texts, changed, old, new):
    """{ملفّ: نصّه الجديد} لكلّ ملفّ لازم ينكتب. ملفّ JS تغيّر رقم جوّاه ⇒ محتواه تغيّر ⇒ رقمه هو كمان بيرتفع (لحتى ما يضلّ شي جديد)."""
    cur = dict(texts); names = set(changed) | set(ALWAYS); todo = sorted(names)
    if 'sw.js' in cur: cur['sw.js'] = bump(cur['sw.js'], old, new)
    while todo:
        nxt = []
        for f, t in cur.items():
            if f in PROTECTED or f == 'sw.js': continue
            t2 = retoken(t, [x for x in todo if x + '?v=' in t], new)
            if t2 != t:
                cur[f] = t2
                if f.endswith('.js') and f not in names: names.add(f); nxt.append(f)
        todo = nxt
    return {f: t for f, t in cur.items() if t != texts[f]}


VTOK = re.compile(r'\?v=[0-9a-z]+')


def token_hunks(text):
    """تعارض الفرق فيه بس أرقام ?v= ⇒ الأعلى. بيرجّع (النصّ، كم تعارض حقيقي ضلّ)"""
    left = [0]
    def one(m):
        a, b = m.group(1), m.group(2)
        if VTOK.sub('', a) == VTOK.sub('', b): return ''.join(max(x, y) for x, y in zip(a.splitlines(True), b.splitlines(True)))
        left[0] += 1; return m.group(0)
    return HUNK.sub(one, text), left[0]


def parse_go(L):
    """(seq 2755 «ليش ما بتأشّر لي على الجديد») --go 'صفحة.html|العنصر|شو بيعمل الزرّ|زرّ القائمة اللي جوّاها (فاضي إذا ظاهر)|شرح بجملة' — لكلّ ميزة وحدة. صفحة إدارة: زيد |admin"""
    out = []
    for x in L or []:
        if x.strip() == 'none': continue
        c = [y.strip() for y in x.split('|')] + [''] * 6
        if not (c[0].split('?')[0].endswith('.html') and c[1] and c[2]): raise ValueError(x)
        out.append(dict(p=c[0], sel=c[1], l=c[2], o=c[3], h=c[4], a=c[5] == 'admin'))
    return out


def make_card(build, ver, vnum, title, body, pages, tag, who, why, at, go=()):
    esc = lambda x: str(x).replace('\\', '\\\\').replace("'", "\\'")
    pages = [x.strip() for p in pages for x in str(p).replace(',', ' ').split() if x.strip()]   # (t_all_buttons) --pages a.html,b.html كانت تنكتب عنصراً واحداً ⇒ رابط مكسور بـ«شو الجديد»
    pg = ', '.join("'" + esc(p) + "'" for p in pages)
    b = '\\n'.join(esc(line) for line in str(body).replace('\\n', '\n').split('\n'))
    return ("    /* دفعة gmt-v%sb%d (%s) */\n" % (ver, build, esc(who)) +
            "    { v: %d, tag: '%s', at: '%s', t: '%s', pages: [%s],\n      d: '%s',\n      w: '%s'%s },\n" % (vnum, esc(tag), at, esc(title), pg, b, esc(why), (",\n      go: [" + ', '.join("{ p: '%s', sel: '%s', l: '%s', o: '%s'%s%s }" % (esc(g['p']), esc(g['sel']), esc(g['l']), esc(g['o']), (", h: '%s'" % esc(g['h'])) if g['h'] else '', ', a: 1' if g['a'] else '') for g in go) + ']') if go else ''))


def self_test():
    ok = True
    sw = "const VERSION = 'gmt-v20261215b162';"
    wn = "/* دفعة gmt-v20261215b165 (x) */ { v: 860, tag:'x' }"
    ok &= cur_version(sw) == ('20261215', 162)
    ok &= next_build(sw, wn) == 166            # أعلى بطاقة (165) أعلى من sw.js ⇒ 166
    ok &= next_build(sw, '') == 163
    c = make_card(163, '20261215', 861, "عنوان 'اختبار'", 'سطر ١\nسطر ٢', ['orders.html'], 'جديد', 'الجلسة A', 'طلب', '2026-12-16T00:00:00Z')
    ok &= "\\'اختبار\\'" in c and 'سطر ١\\nسطر ٢' in c and 'gmt-v20261215b163' in c
    c = make_card(163, '20261215', 861, 'ع', 'س', ['pos.html'], 'جديد', 'A', 'ط', '', parse_go(["pos.html|#x[a='b']|افتح|#m|شرح|admin", 'none']))
    ok &= "go: [{ p: 'pos.html', sel: '#x[a=\\'b\\']', l: 'افتح', o: '#m', h: 'شرح', a: 1 }] }," in c
    ok &= next_build(sw, wn, 1) == 171 and next_build(sw, wn, 6) == 166 and next_build(sw, wn, 0) == 170
    ok &= retoken('gmt-a.js?v=1b2 x-gmt-a.js?v=1 gmt-ab.js?v=1', ['gmt-a.js'], '9b9') == 'gmt-a.js?v=9b9 x-gmt-a.js?v=1 gmt-ab.js?v=1'
    hk = '<<<<<<< H\n%s\n=======\n%s\n>>>>>>> x\n'
    ok &= token_hunks(hk % ('a.js?v=1b10', 'a.js?v=1b12')) == ('a.js?v=1b12\n', 0) and token_hunks(hk % ('let a=1', 'let a=2'))[1] == 1
    _rt = retoken_all({'sw.js': "V='9b1'", 'p.html': 'gmt-a.js?v=9b1 gmt-b.js?v=9b1 gmt-c.js?v=9b1 gmt-pwa.js?v=9b1', 'gmt-b.js': 'x gmt-a.js?v=9b1', 'gmt-c.js': 'y', 'gmt-core.js': 'gmt-a.js?v=1'}, ['gmt-a.js'], '9b1', '9b2')
    ok &= _rt == {'sw.js': "V='9b2'", 'p.html': 'gmt-a.js?v=9b2 gmt-b.js?v=9b2 gmt-c.js?v=9b1 gmt-pwa.js?v=9b2', 'gmt-b.js': 'x gmt-a.js?v=9b2'}
    ok &= bump('a?v=20261215b162 b', '20261215b162', '20261215b163') == 'a?v=20261215b163 b'
    print('SELF-TEST', 'PASS' if ok else 'FAIL'); return 0 if ok else 1


# (seq 2361 «كلشي بينشر يزانن مع مركز القيادة تقدمه») ثلاث خطوات — ولا وحدة بتوقف النشر إذا فشلت
CC_GEN = ('data/cc_ws/', 'data/command_center', 'data/brain_digest.json', 'docs/studies/README.md', 'data/btn_coverage.json')   # (seq 2610) قياس الأزرار مولّد كمان ⇐ نشرتين سوا كانوا يوقّفوا عليه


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


BTN_IDX = 'gmt-btnindex.js'


def cc_conflicts():
    """جلستين نشروا سوا ⇒ التعارض بملفّات مولّدة (ناخد الحيّ ومنولّدها من جديد) أو بأرقام ?v= بس (ناخد الأعلى). أيّ تعارض حقيقي ⇒ منوقف."""
    fs = [x for x in sh('git', '-c', 'core.quotepath=off', 'diff', '--name-only', '--diff-filter=U', check=False).stdout.split('\n') if x]
    if not fs: return False
    done = {}
    for f in fs:
        if f.startswith(CC_GEN) or f.startswith('old/') or f == BTN_IDX: continue
        try: t, left = token_hunks(open(os.path.join(ROOT, f), encoding='utf-8', newline='').read())
        except Exception: return False
        if left or '<<<<<<< ' in t: print('   ✘ تعارض حقيقي: ' + f); return False
        done[f] = t
    for f in fs:
        if f in done: open(os.path.join(ROOT, f), 'w', encoding='utf-8', newline='').write(done[f])
        else: sh('git', 'checkout', '--theirs', '--', f)
    if BTN_IDX in fs: sh('python3', 'tools/gen_btn_index.py')   # فهرس الأزرار مولّد ⇒ بينولد من الصفحات المدموجة
    cc_build(); sh('git', 'add', '-A'); return True


def merge_live(live):
    """دمج الحيّ وفرع B — بيرجّع نصّ الخطأ أو '' """
    sh('git', 'fetch', '-q', 'origin', ref(live)); sh('git', 'fetch', '-q', 'origin', ref(PEER), check=False)
    for b in (live, PEER):
        r = sh('git', 'merge', '-q', '--no-edit', 'origin/' + b, check=False)
        if r.returncode != 0:
            if not cc_conflicts(): return (r.stdout or '') + (r.stderr or '') or 'تعارض'
            sh('git', 'commit', '-q', '--no-edit')
    return ''


def no_lost(live):
    """(SH-F28 · seq 2402 «ما نضيع مميزات») دوالّ/عناصر/أزرار/ملفّات منشورة ورح تختفي ⇒ ما بندفع إلا إذا مكتوبة «يشيل: …» برسالة الـcommit."""
    r = subprocess.run(['python3', 'tools/lost_features.py', 'origin/' + live, 'HEAD'], cwd=ROOT, text=True, capture_output=True)
    print('   ' + ('✔ ما ضاع شي من المنشور' if r.returncode == 0 else '✘ في شي منشور رح يضيع'), flush=True)
    if r.returncode: sys.exit('✘ ما دفعت — النشرة بتشيل شي منشور:\n' + ((r.stdout or '') + (r.stderr or ''))[-1800:])


def site_build():
    try:
        q = urllib.request.Request(SITE + 'sw.js?z=%d' % time.time(), headers={'Cache-Control': 'no-cache'})
        v = cur_version(urllib.request.urlopen(q, timeout=10).read().decode('utf-8')); return v[1] if v else None
    except Exception: return None


def wait_site(live, cap=BUILD_WAIT):
    """في نشرة لسّا عم تنبني؟ استنّاها (cap ثانية من وقتها) — رفع جديد بيلغيها."""
    said = False
    while True:
        sh('git', 'fetch', '-q', 'origin', ref(live))
        n = cur_version(sh('git', 'show', 'origin/%s:sw.js' % live).stdout); s0 = site_build()
        age = time.time() - int(sh('git', 'log', '-1', '--format=%ct', 'origin/' + live).stdout.strip() or 0)
        if not n or s0 is None or s0 == n[1] or age > cap: return
        if not said: print('   ⏳ الموقع لسّا على b%d وعم يبني b%d — بستنّى' % (s0, n[1]), flush=True); said = True
        time.sleep(8)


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


def live_smoke(build, limit=600):
    """(seq 2520) المتجر ضلّ ساعات بلا منتجات والفحوص المحلّية ناجحة ⇒ لمّا تبيّن النسخة بالموقع منفتحه كزبون. ما بيرجّع النشر — بيصرّخ بس."""
    t0 = time.time(); print('٥) بستنّى b%d تبيّن بالموقع لافتحه كزبون…' % build, flush=True)
    while time.time() - t0 < limit:
        if (site_build() or 0) >= build: break
        time.sleep(15)
    else: print('   ⚠ النسخة ما بيّنت بالموقع خلال %d دقايق — شوف بناء Pages' % (limit // 60)); return
    try: r = subprocess.run(['node', 'tools/live_smoke.js'], cwd=ROOT, text=True, capture_output=True, timeout=240)
    except Exception as e: print('   ⚠ فحص الموقع الحيّ ما كمّل:', e); return
    print('\n'.join('   ' + l for l in (r.stdout or r.stderr or '').strip().split('\n')[-10:]))
    if r.returncode != 0: print('🛑🛑 الموقع الحيّ فيه صفحة فاضية بعد b%d — افحص فوراً' % build)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--title'); ap.add_argument('--body', default=''); ap.add_argument('--pages', nargs='*', default=[])
    ap.add_argument('--tag', default='تحسين'); ap.add_argument('--who', default='الجلسة A'); ap.add_argument('--why', default='طلب المالك')
    ap.add_argument('--live', default=LIVE); ap.add_argument('--dry-run', action='store_true'); ap.add_argument('--self-test', action='store_true')
    ap.add_argument('--no-push', action='store_true')
    ap.add_argument('--go', action='append', default=[], help=parse_go.__doc__)
    ap.add_argument('--no-smoke', action='store_true', help='بلا فتح الموقع الحيّ كزبون بعد النشر')
    a = ap.parse_args()
    if a.self_test: sys.exit(self_test())
    if not a.title: sys.exit('✘ --title مطلوب (بطاقة «شو الجديد»)')
    try: a.go_list = parse_go(a.go)
    except ValueError as e: sys.exit("✘ --go مو مكتوبة صحّ: %s\n   الشكل: 'pos.html|#id|شو بيعمل الزرّ|#القائمة|شرح بجملة'" % e)
    if 'جديد' in a.tag and not a.go: sys.exit("✘ (seq 2755) بطاقة «جديد» لازم تاخد الموظّف للميزة وتأشّر عليها:\n   --go 'pos.html|#id|شو بيعمل الزرّ|#القائمة اللي جوّاها|شرح بجملة'  (كرّرها لكلّ ميزة) · أو --go none إذا ما في شي ينفتح")

    lock = one_at_a_time()   # بيضلّ ممسوك لآخر التشغيل
    st = sh('git', 'status', '--porcelain').stdout
    if re.search(r'^(UU|AA|DU|UD)', st, re.M): sys.exit('✘ في تعارض دمج غير محلول')
    if a.dry_run: prepare(a, True); gates(GATES); print('✅ dry-run نظيف — جاهز للنشر الفعلي'); return
    L = lane(); print('🔤 جلسة %s — أرقامها بتخلص بـ%d' % L)
    if st.strip(): sh('git', 'add', '-A'); sh('git', 'commit', '-q', '-m', 'تجهيز: %s%s' % (a.title, TRAILER))
    for turn in range(1, 9):
        print('١) دمج الفرع الحيّ… (محاولة %d)' % turn, flush=True)
        e = merge_live(a.live)
        if e: sys.exit('✘ تعارض بالدمج — حلّه ثمّ أعد التشغيل\n' + e[-400:])
        base = sh('git', 'rev-parse', 'HEAD').stdout.strip(); tip = sh('git', 'rev-parse', 'origin/' + a.live).stdout.strip()
        build = prepare(a, False)
        # (٢٤ ك١) منتج جديد بالمتجر بلا صفحة مشاركة كان يوقف نشر أيّ جلسة (P32) ⇒ بتتولّد لحالها (فشلها ما بيوقف — البوّابة بتحكم)
        try: subprocess.run(['node', 'tools/make_share_pages.js'], cwd=ROOT, capture_output=True, timeout=90)
        except Exception as x: print('   ⚠ صفحات المشاركة ما تولّدت:', x)
        # (seq 2777) «ما بدي صور على القاعدة أبداً»: صورة منتج انرفعت من آخر نشرة ⇒ نسختها بالموقع (والرابط بيتحوّل بعد ما تبيّن بالموقع)
        try:
            o = subprocess.run(['python3', 'tools/img_to_site.py', 'fetch'], cwd=ROOT, capture_output=True, text=True, timeout=150)
            print('   ' + (o.stdout.strip().split('\n')[-1] if o.returncode == 0 else '⚠ الصور ما انسحبت: ' + (o.stderr or '')[-120:]))
            for l in o.stdout.split('\n'):
                if l.startswith('🎬'): print('   ' + l)   # (seq 3087) فيديو لسّا من إنستغرام
            subprocess.run(['python3', 'tools/make_thumbs.py'], cwd=ROOT, capture_output=True, timeout=120)
        except Exception as x: print('   ⚠ الصور ما انسحبت:', x)
        # (SH-F67) نقطة البيع لآيباد 2 · 3 · 4 بتتولّد من نفس الكود مع كلّ نشر (فشلها ما بيوقف: بتضلّ النسخة اللي قبلها شغّالة)
        try:
            o = subprocess.run(['node', 'tools/old/build.js'], cwd=ROOT, capture_output=True, text=True, timeout=180)
            print('   ' + ('📱 الأجهزة القديمة: ' + o.stdout.strip().split('\n')[-1] if o.returncode == 0 else '⚠ نسخة الأجهزة القديمة ما تجدّدت: ' + (o.stderr or '').strip()[-300:]), flush=True)
        except Exception as x: print('   ⚠ نسخة الأجهزة القديمة ما تجدّدت:', x)
        # (STO-Y21) النسخ الخفيفة (بلا شروحات) اللي بيحمّلها المتجر بتتولّد من الأصل مع كلّ نشر. فشلها **بيوقف**: وإلا المتجر بيضلّ على كود قديم
        o = subprocess.run(['node', 'tools/make_lite.js'], cwd=ROOT, capture_output=True, text=True, timeout=60)
        if o.returncode: sys.exit('✘ النسخ الخفيفة ما تولّدت (node tools/make_lite.js)\n' + (o.stdout + o.stderr)[-400:])
        print('   🪶 النسخ الخفيفة: ' + o.stdout.strip().split('\n')[-1], flush=True)
        gates(GATES if turn == 1 else FAST)   # الشجرتين انفحصوا كلّ وحدة لحالها ⇒ بعد السبق بيكفّي السريع
        for f in [x for x in sh('git', '-c', 'core.quotepath=off', 'ls-files', '-m').stdout.split('\n') if 'wnt_' in x]: sh('git', 'checkout', '--', f, check=False)
        # (SH-D03) قياس تغطية الأزرار بيتجدّد مع كلّ نشر — بطاقة «صحّة النظام» بالتقرير الأسبوعي بتقراه (فشله ما بيوقف النشر)
        try: subprocess.run(['python3', 'tools/btn_coverage.py', '--json', 'data/btn_coverage.json'], cwd=ROOT, capture_output=True, timeout=60)
        except Exception as x: print('   ⚠ قياس الأزرار ما انعمل:', x)
        cc_build()
        sh('git', 'add', '-A'); sh('git', 'commit', '-q', '-m', 'b%d: %s%s' % (build, a.title, TRAILER))
        bad = markers()
        if bad: sys.exit('✘ علامات تعارض بـ' + ' · '.join(bad[:5]) + ' — ما دفعت')
        if len(open(os.path.join(ROOT, 'sw.js'), encoding='utf-8').read().encode('utf-8')) < SW_MIN: sys.exit('✘ sw.js صار صغير بعد الدمج الأخير — ما دفعت')
        no_lost(a.live)
        # (٢٣ ك١) عمود مو موجود بالقاعدة = خطأ مبلوع وحماية ما بتشتغل ⇒ تنبيه (ما بيوقف النشر — القاعدة ممكن تكون مضغوطة)
        try:
            cc = subprocess.run(['node', 'tools/check_columns.js'], cwd=ROOT, capture_output=True, text=True, timeout=60)
            if cc.returncode: print('   ⚠️ ' + '\n   ⚠️ '.join([l for l in cc.stdout.strip().split('\n') if '✘' in l][:6]), flush=True)
        except Exception as x: print('   ⚠ فحص الأعمدة ما كمّل:', x)
        if a.no_push: print('✅ تمّ commit محلياً (بلا push)'); return
        if a.live == LIVE and turn < 6: wait_site(a.live)
        sh('git', 'fetch', '-q', 'origin', ref(a.live))
        moved = sh('git', 'rev-parse', 'origin/' + a.live).stdout.strip() != tip
        if not moved:
            p = sh('git', 'push', '-q', 'origin', 'HEAD:' + a.live, check=False)
            if p.returncode == 0: break
            if not re.search(r'reject|lock ref|non-fast|fetch first', p.stderr or ''): sys.exit('✘ الرفع فشل\n' + (p.stderr or '')[-600:])
        print('   ↻ سبقتني جلسة تانية ⇒ بدمجها وباخد رقمي الجاي', flush=True)
        # (G · 23 ك1) تعديل انكتب بالشجرة والنشر شغّال كان ينمسح هون بصمت (ضاعت شاشة الدفع من b677) ⇒ منحفظه ومنرجّعه
        dirty = bool(sh('git', 'status', '--porcelain', '--untracked-files=no').stdout.strip())
        if dirty: sh('git', 'stash', 'push', '-q', '-m', 'release-guard')
        sh('git', 'reset', '-q', '--hard', base)   # base = كلّ شغلك مدموج مع الحيّ، بلا نسخة النشر المؤقّتة
        if dirty and sh('git', 'stash', 'pop', '-q', check=False).returncode != 0: print('   ⚠️ تعديلاتك غير المحفوظة صارت بـ«git stash» (release-guard) — رجّعها بإيدك')
    else: sys.exit('✘ ٨ محاولات والفرع عم يتحرّك — أعد التشغيل بعد شوي')
    sh('git', 'push', '-q', 'origin', 'HEAD:' + PEER, check=False)   # فرع الجلسة B الموازي (مو منشور — Pages من LIVE بس)
    br = sh('git', 'rev-parse', '--abbrev-ref', 'HEAD').stdout.strip()
    if br and br != 'HEAD': sh('git', 'push', '-q', 'origin', br, check=False)
    print('✅ نُشرت b%d' % build)
    if a.live == LIVE:
        cc_progress(build, a.title)
        lock.close()   # النشر خلص ⇒ النشرة الجاية بتقدر تبلّش والفحص شغّال
        if not a.no_smoke: live_smoke(build)
        try:
            o = subprocess.run(['python3', 'tools/img_to_site.py', 'relink'], cwd=ROOT, capture_output=True, text=True, timeout=300)
            print('   ' + ((o.stdout or o.stderr or '').strip().split('\n') or [''])[-1])
        except Exception as x: print('   ⚠ روابط الصور ما تحوّلت (بتتحوّل بالنشرة الجاية):', x)


def gates(names):
    print('٤) البوّابات…')
    # (C2375) b404 اندفع وفيه علامات تعارض دمج بـ89 ملف ⇒ الموقع كلّه وقع — ممنوع ننشر وفي علامة وحدة
    mk = subprocess.run(['git', '-c', 'core.quotepath=off', 'grep', '-l', '-E', '^(<<<<<<< |>>>>>>> )', '--', '.'], cwd=ROOT, text=True, capture_output=True).stdout.split()
    if mk: sys.exit('✘ علامات تعارض دمج بـ%d ملف (أوّلها %s) — حلّها قبل النشر' % (len(mk), mk[0]))
    print('   ✔ بلا علامات تعارض')
    for g in names:
        r = subprocess.run(['node', 'tests/harness/%s.js' % g], cwd=ROOT, text=True, capture_output=True, timeout=600)
        out = (r.stdout or '') + (r.stderr or '')
        good = r.returncode == 0 and not re.search(r'✘|^FAIL|errors: [1-9]', out, re.M)
        print('   %s %s' % ('✔' if good else '✘', g), flush=True)
        if not good: sys.exit('✘ بوّابة فاشلة: %s\n%s' % (g, out[-600:]))


def prepare(a, dry):
    """رقم الجلسة الجاي + VERSION + التوكنات + بطاقة «شو الجديد» — بيرجّع الرقم"""
    sw_p, wn_p = os.path.join(ROOT, 'sw.js'), os.path.join(ROOT, 'gmt-whatsnew.js')
    sw, wn = open(sw_p, encoding='utf-8').read(), open(wn_p, encoding='utf-8').read()
    if len(sw.encode('utf-8')) < SW_MIN or not cur_version(sw): sys.exit('✘ sw.js غير سليم (%d بايت) — استرجعه من الفرع الحيّ قبل النشر' % len(sw.encode('utf-8')))
    L = lane(); ver, n0 = cur_version(sw); build = next_build(sw, wn, L[1]); old, new = '%sb%d' % (ver, n0), '%sb%d' % (ver, build)
    # (CRIT-F06 ⇐ SH-Y11) «شو الجديد» بينزل مع كلّ نشرة ⇒ لمّا تعدّي البطاقات الكاملة ٩٠ بيضلّ آخر ٤٠، والشرح القديم بينتقل لـgmt-whatsnew-old.js لحاله
    if not dry and len(re.findall(r'^    \{ v: \d+,', wn, re.M)) > 90:
        subprocess.run(['python3', 'tools/wn_split.py'], cwd=ROOT, check=True); wn = open(wn_p, encoding='utf-8').read()
    vnum = max([int(x) for x in re.findall(r'\{ v: (\d+),', wn)] or [0]) + 1
    print('٢) النسخة: %s ⇐ %s · بطاقة v=%d' % (old, new, vnum))
    # (SH-Y11) كلّ نشرة ⇒ كلّ جهاز بينزّل الصفحات اللي بيستعملها من جديد بالخلفية (~١٫٥ م.ب) والنت عند الفروع ضعيف
    at = re.search(r"\bat: '(\d{4}-\d\d-\d\dT\d\d:\d\d)", wn)
    if at:
        gap = (datetime.datetime.utcnow() - datetime.datetime.strptime(at.group(1), '%Y-%m-%dT%H:%M')).total_seconds() / 60
        if gap < 45 and a.tag != 'إصلاح': print('   💡 آخر نشرة قبل %d دقيقة. كلّ نشرة ~١٫٥ ميغا على كلّ جهاز: إذا مو مستعجلة اجمعها مع اللي بعدها (6ل)' % gap)
    if dry: print('٣) [dry-run] ما بيكتب. البوّابات بتتشغّل على الشجرة الحالية:'); return build
    ch = [f for f in sh('git', '-c', 'core.quotepath=off', 'diff', '--name-only', 'origin/%s...HEAD' % a.live, '--', '*.js', '*.css').stdout.split('\n') if f and not f.startswith(('tests/', 'lite/'))]
    files = [f for f in sh('git', '-c', 'core.quotepath=off', 'ls-files', '*.html', '*.js').stdout.split('\n') if f and f not in ('gmt-whatsnew.js',) and not f.startswith(('tests/', 'node_modules/', 'old/', 'lite/'))]
    texts = {}
    for f in files:
        try: texts[f] = open(os.path.join(ROOT, f), encoding='utf-8', newline='').read()
        except Exception: pass
    new_t = retoken_all(texts, ch, old, new)
    for f, t in new_t.items(): open(os.path.join(ROOT, f), 'w', encoding='utf-8', newline='').write(t)
    n = len(new_t)
    print('٣) رفع الإصدار بـ%d ملفّ' % n)
    card = make_card(build, ver, vnum, a.title, a.body, a.pages, a.tag, a.who, a.why, datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ'), a.go_list)
    m = re.search(r'    /\* دفعة gmt-v\d{8}b\d+', wn)
    if not m: sys.exit('✘ ما لقيت موقع إدراج البطاقة بـgmt-whatsnew.js')
    open(wn_p, 'w', encoding='utf-8').write(wn[:m.start()] + card + wn[m.start():])
    sw2 = open(sw_p, encoding='utf-8').read()
    if len(sw2.encode('utf-8')) < SW_MIN or new not in sw2: sys.exit('✘ sw.js بعد الرفع غير سليم — أوقفت')
    subprocess.run(['node', '--check', 'gmt-whatsnew.js'], cwd=ROOT, check=True)
    return build


if __name__ == '__main__':
    main()
