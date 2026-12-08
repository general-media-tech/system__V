#!/usr/bin/env python3
"""استلام تسليم ذراع خارجي (م٥ · seq B1578–B1585) — بيقرا القرار للجلسة، ما بيكتب شي على المستودع لحاله.

الاستعمال:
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
FORBIDDEN = re.compile(r'(^|/)(sw\.js|gmt-core\.js|gmt-config\.js)$|\.sql$')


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


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--manifest', required=True)
    ap.add_argument('delivery')
    ap.add_argument('--apply', action='store_true')
    a = ap.parse_args()
    man = json.load(open(a.manifest, encoding='utf8'))
    base, allowed = man['baseline_commit'], set(man.get('allowed_files') or [])
    out_dir = tempfile.mkdtemp(prefix='cc_delivery_')
    rep = {'package': man.get('package'), 'baseline': base, 'merged': [], 'conflicts': [], 'rejected': [], 'syntax': [], 'unchanged': [], 'out_dir': out_dir}

    files = []
    for dp, _, fs in os.walk(a.delivery):
        for f in fs:
            rel = os.path.relpath(os.path.join(dp, f), a.delivery).replace(os.sep, '/')
            if rel in ('manifest.json', 'CHANGES.md') or rel.startswith('.'):
                continue
            files.append(rel)

    for rel in sorted(files):
        if rel not in allowed or FORBIDDEN.search(rel):
            rep['rejected'].append(rel)
            continue
        theirs = open(os.path.join(a.delivery, rel), 'rb').read()
        b = git_show(base, rel)
        cur_p = os.path.join(ROOT, rel)
        cur = open(cur_p, 'rb').read() if os.path.exists(cur_p) else None
        if b is None or cur is None:
            rep['rejected'].append(rel + ' (مو موجود بالأساس/المستودع — ملفّ جديد بدّه قرار الجلسة)')
            continue
        if theirs == b:
            rep['unchanged'].append(rel)
            continue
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
            rep['conflicts'].append({'file': rel, 'hunks': r.returncode})
            continue
        se = js_check(rel, merged.decode('utf8', 'replace'))
        if se:
            rep['syntax'].append({'file': rel, 'errors': se})
            continue
        rep['merged'].append(rel)
        if a.apply:
            open(cur_p, 'wb').write(merged)

    if not man.get('done', True):
        rep['note'] = 'الذراع قال إنه ما خلّص (done=false) — اقرا CHANGES.md'
    rep['verdict'] = 'قبول مبدئي ⇐ شغّل الاختبارات' if rep['merged'] and not (rep['conflicts'] or rep['rejected'] or rep['syntax']) else 'رجوع للذراع بتعليمات تصحيح' if (rep['rejected'] or rep['syntax']) else 'بدّه مراجعة الجلسة'
    print(json.dumps(rep, ensure_ascii=False, indent=2))
    return 0 if rep['verdict'].startswith('قبول') else 1


if __name__ == '__main__':
    sys.exit(main())
