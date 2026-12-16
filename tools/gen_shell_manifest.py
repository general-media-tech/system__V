#!/usr/bin/env python3
"""tools/gen_shell_manifest.py — يستخرج ترتيب `<script src>` لكلّ صفحة إلى data/shell_manifest.json (SH-D02a · قراءة فقط).
  python3 tools/gen_shell_manifest.py [--out data/shell_manifest.json] [--root dir]"""
import os, re, sys, json, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def arg(k, d):
    return sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
SC = re.compile(r'<script\b([^>]*)>', re.I)
def pages(root):
    if os.path.abspath(root) == ROOT:
        out = subprocess.run(['git', '-c', 'core.quotepath=off', 'ls-files', '*.html'], cwd=ROOT, capture_output=True, text=True).stdout.split('\n')
        return [f for f in out if f and '/' not in f]
    return sorted(f for f in os.listdir(root) if f.endswith('.html'))
def main():
    root = os.path.abspath(arg('--root', ROOT)); res = {}
    for f in pages(root):
        s = open(os.path.join(root, f), encoding='utf-8', errors='ignore').read()
        s = re.sub(r'<!--.*?-->', '', s, flags=re.S)   # تعليقات HTML
        lst = []
        for m in SC.finditer(s):
            a = m.group(1); sm = re.search(r'\bsrc\s*=\s*["\']([^"\']+)["\']', a)
            if not sm: continue
            src, _, q = sm.group(1).partition('?')
            vm = re.search(r'v=([^&]+)', q)
            lst.append({'src': src, 'v': vm.group(1) if vm else '', 'defer': bool(re.search(r'\bdefer\b', a)), 'async': bool(re.search(r'\basync\b', a))})
        res[f] = lst
    n = len(res)
    cnt = {}
    for lst in res.values():
        for e in {x['src'] for x in lst}: cnt[e] = cnt.get(e, 0) + 1
    shared = sorted(k for k, c in cnt.items() if c >= 0.8 * n)
    out = {'pages': res, 'shared': shared, 'total_tags': sum(len(v) for v in res.values())}
    p = os.path.join(ROOT, arg('--out', 'data/shell_manifest.json'))
    open(p, 'w', encoding='utf-8').write(json.dumps(out, ensure_ascii=False, indent=0))
    print(json.dumps({'pages': n, 'tags': out['total_tags'], 'shared': len(shared)}, ensure_ascii=False))
if __name__ == '__main__':
    main()
