#!/usr/bin/env python3
# (STO-Y16) أيقونات Phosphor: خطّ صغير بالأيقونات المستعملة، والخطّ الكامل احتياط بينزل لحاله بس إذا طلعت أيقونة برّا القائمة (unicode-range).
#   python3 tools/build_phosphor_core.py [--data ملفّ.json …]   (بدّه: pip install fonttools brotli)
#   أيقونة جديدة بالكود ⇐ بتشتغل بلا هالأداة (من الكامل)؛ شغّلها لترجع خفيفة. الفحص: tests/harness/t_phosphor_core.js
import glob, io, re, sys
from fontTools import subset
from fontTools.ttLib import TTFont
W = {'regular': 'Phosphor', 'fill': 'Phosphor-Fill', 'bold': 'Phosphor-Bold'}
def names(files):
    out = set()
    for f in files:
        out |= set(re.findall(r'(?<![\w-])(?:ph-)?([a-z][a-z0-9]*(?:-[a-z0-9]+)*)(?![\w-])', open(f, encoding='utf8', errors='ignore').read())) if f.endswith('store.html') else set(re.findall(r'\bph-([a-z0-9]+(?:-[a-z0-9]+)*)', open(f, encoding='utf8', errors='ignore').read()))
    return out
def ranges(cps):
    r, cps = [], sorted(cps)
    for c in cps:
        if r and r[-1][1] == c - 1: r[-1][1] = c
        else: r.append([c, c])
    return ','.join('U+%X' % a if a == b else 'U+%X-%X' % (a, b) for a, b in r)
data = sys.argv[sys.argv.index('--data') + 1:] if '--data' in sys.argv else []
keep = '/* أيقونات بيانات المتجر: '
for w, fam in W.items():
    p = f'lib/phosphor/{w}/style.css'; css = open(p, encoding='utf8').read()
    icons = {n: int(h, 16) for n, h in re.findall(r'\.ph-([a-z0-9-]+):before\s*\{\s*content:\s*"\\([0-9a-f]+)"', css)}
    old = re.search(re.escape(keep) + r'([^*]*)\*/', css); saved = set(old.group(1).split()) if old else set()
    fromdata = (names(data) | saved) & set(icons)
    # store.html بيركّب الاسم بالكود (ph-${…}) ⇐ كلّ كلمة فيه إلها أيقونة بتنحسب
    used = (names(glob.glob('*.html') + glob.glob('*.js')) & set(icons)) | fromdata
    core = {icons[n] for n in used}; rest = set(range(0xE000, 0xF900)) - core   # المتمّم: قائمة أقصر بكتير من ١٣٠٠ أيقونة
    f = TTFont(f'lib/phosphor/{w}/{fam}.woff2'); o = subset.Options(); o.flavor = 'woff2'; o.layout_features = []; o.hinting = False; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(unicodes=core); s.subset(f); f.flavor = 'woff2'; f.save(f'lib/phosphor/{w}/{fam}.core.woff2')
    face = lambda src, rg: '@font-face {\n  font-family: "%s";\n  src: url("./%s") format("woff2");\n  font-weight: normal;\n  font-style: normal;\n  font-display: block;\n  unicode-range: %s;\n}\n' % (fam, src, rg)
    body = re.sub(r'^(?:\s*/\*.*?\*/\s*|\s*@font-face\s*\{.*?\}\s*)+', '', css, flags=re.S)
    open(p, 'w', encoding='utf8').write('/* مولّد: tools/build_phosphor_core.py — الخفيف أوّلاً والكامل احتياط */\n' + keep + ' '.join(sorted(fromdata)) + ' */\n' + face(fam + '.core.woff2', ranges(core | {0x20}))   # U+20: المتصفّح بيقيس ارتفاع السطر على الخطّ اللي فيه الفراغ ⇐ بدونه الأيقونات بتنزاح بكسل
                                       + face(fam + '.woff2', ranges(rest)) + '\n' + body.lstrip())
    import os; print(w, len(used), 'أيقونة ·', os.path.getsize(f'lib/phosphor/{w}/{fam}.woff2') // 1024, '⇐', os.path.getsize(f'lib/phosphor/{w}/{fam}.core.woff2') // 1024, 'KB')
