#!/usr/bin/env python3
"""(SH-F28 · المالك seq 2402 «ما نضيع مميزات») شو كان موجود بالنسخة المنشورة وما عاد موجود بالنسخة اللي رح تنزل.
بيقارن أسماء الدوال · عناصر الشاشة (id) · خطّافات الأزرار (data-…) · الملفّات — على مستوى المستودع كلّه (النقل من ملفّ لملفّ مو ضياع).
  python3 tools/lost_features.py [قديم] [جديد]          الافتراضي: origin/<الحيّ> ⇒ HEAD
  python3 tools/lost_features.py --history 60           آخر ٦٠ نشرة: شو ضاع بكلّ وحدة ولسّا ضايع
الحذف المقصود بينكتب برسالة الـcommit سطر لحاله:   يشيل: الاسم1, الاسم2 — السبب"""
import re, subprocess, sys
LIVE = 'origin/claude/tender-tesla-1x135d'
SKIP = re.compile(r'^(tests/|old/|docs/|data/|out/|node_modules/|tools/|scripts/|p/|lib/|vendor/|img/)|^gmt-(btnindex|whatsnew)\.js$|\.min\.js$')
PAT = [('دالّة', re.compile(rb'\bfunction\s+([A-Za-z_$][\w$]{3,})\s*\(')),
       ('دالّة', re.compile(rb'(?:window|global|g|root)\.([A-Za-z_$][\w$]{3,})\s*=\s*(?:async\s*)?(?:function\b|\([^()\n]*\)\s*=>|\w+\s*=>)')),
       ('عنصر', re.compile(rb'\bid=\\?["\']([A-Za-z][\w-]{2,})\\?["\']')),
       ('زرّ', re.compile(rb'\b(data-[a-z][a-z0-9-]{2,})\b'))]


def git(*a, **k): return subprocess.run(['git', '-c', 'core.quotepath=off', *a], capture_output=True, **k).stdout


_blob = {}
def feats(ref):
    rows = [l.split('\t') for l in git('ls-tree', '-r', ref).decode('utf8', 'replace').split('\n') if l]
    fs = {n: m.split()[2] for m, n in rows if re.search(r'\.(html|js)$', n) and not SKIP.search(n)}
    need = [h for h in set(fs.values()) if h not in _blob]
    if need:
        p = subprocess.run(['git', 'cat-file', '--batch'], input='\n'.join(need).encode() + b'\n', capture_output=True).stdout; i = 0
        for h in need:
            e = p.index(b'\n', i); n = int(p[i:e].split()[2]); d = p[e + 1:e + 1 + n]; i = e + 2 + n
            _blob[h] = {(k, x.decode('utf8', 'replace')) for k, r in PAT for x in r.findall(d)}
    out = {('ملفّ', n): n for n in fs}
    for n, h in fs.items():
        for f in _blob[h]: out.setdefault(f, n)
    return out


def declared(a, b):
    t = git('log', '--format=%B', '%s..%s' % (a, b)).decode('utf8', 'replace')
    return {x.strip(' `«»') for l in re.findall(r'^\s*يشيل:\s*(.+)$', t, re.M) for x in re.split(r'[,،]| — ', l)}


def lost(a, b):
    A, B, ok = feats(a), feats(b), declared(a, b)
    return sorted((k, n, A[(k, n)]) for (k, n) in A if (k, n) not in B and n not in ok)


def main():
    a = sys.argv[1:]
    if a and a[0] == '--history':
        n = int(a[1]) if len(a) > 1 else 60; now = feats(LIVE); tot = 0
        cs = git('log', '--first-parent', '--format=%h', '-%d' % n, LIVE).decode().split()
        for new, old in zip(cs, cs[1:]):
            L = [x for x in lost(old, new) if (x[0], x[1]) not in now]
            if L: tot += len(L); print('■', git('log', '-1', '--format=%h %cd %s', '--date=format:%m-%d %H:%M', new).decode().strip()[:100]); [print('    %s %s  (%s)' % x) for x in L[:14]]; len(L) > 14 and print('    … و%d غيرهم' % (len(L) - 14))
        print('ضايع لهلّق: %d' % tot); return 0
    L = lost(a[0] if a else LIVE, a[1] if len(a) > 1 else 'HEAD')
    for x in L[:60]: print('  %s %s  (%s)' % x)
    print('✔ ما ضاع شي' if not L else '✘ %d شي كان منشور ورح ينحذف — إذا مقصود اكتب بالـcommit: «يشيل: الاسم, … — السبب»' % len(L)); return 1 if L else 0


if __name__ == '__main__': sys.exit(main())
