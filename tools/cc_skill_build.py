#!/usr/bin/env python3
"""يبني سكيل الإيجنت الصغير للرفع على claude.ai (seq B1666–B1668).

  python3 tools/cc_skill_build.py [--out DIR]   ⇐ gmt-small-agent-<نسخة>.zip

جوّا الـZIP مجلّد gmt-small-agent/ فيه SKILL.md + KNOWHOW.md (أحدث نسخة من docs/دليل_المنفّذ_الخارجي.md) + STANDARDS.md (docs/معايير_Claude_العادي.md · B1671).
المالك بيرفعه بالحساب التاني: Customize ⇐ Skills ⇐ رفع (أو صفحة Plugins) — وبيعيد الرفع كلّ ما تغيّر رقم النسخة.
"""
import argparse, os, subprocess, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=ROOT)
    a = ap.parse_args()
    src = os.path.join(ROOT, 'skills', 'gmt-small-agent')
    head = subprocess.run(['git', '-C', ROOT, 'log', '-1', '--format=%cs-%h', '--', 'skills/gmt-small-agent', 'docs/دليل_المنفّذ_الخارجي.md', 'docs/معايير_Claude_العادي.md'],
                          capture_output=True, text=True).stdout.strip() or 'dev'
    out = os.path.join(a.out, 'gmt-small-agent-%s.zip' % head)
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        z.write(os.path.join(src, 'SKILL.md'), 'gmt-small-agent/SKILL.md')
        z.write(os.path.join(ROOT, 'docs', 'دليل_المنفّذ_الخارجي.md'), 'gmt-small-agent/KNOWHOW.md')
        z.write(os.path.join(ROOT, 'docs', 'معايير_Claude_العادي.md'), 'gmt-small-agent/STANDARDS.md')  # (B1671)
    print(out)


if __name__ == '__main__':
    main()
