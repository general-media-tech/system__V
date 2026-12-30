#!/usr/bin/env python3
"""نسخة تجربة قبل النشر (CRIT-Y03 · المالك سجلّ 3167): بيشوفها على try/ وما بينحفظ منها شي.
   set --title "…" --note "…" --page "store.html#fit|افتح المتجر" [--page …] [--from <فرع>] [--by "الجلسة X"]
        الملفّات = الفرق بين الفرع (افتراضياً الشجرة الحالية) والحيّ: html/js/css/json تبع الموقع بس
   clear    بيسكّر التجربة (بعد «انشر» أو الإلغاء)
 بعدها: commit لمجلّد try/ وارفعه مع أوّل نشرة أو لحاله (pages_wait ⇐ push). ما بيرفع نسخة الموظّفين.
 • ما بيشيل try/ من ملفّات الموظّفين شي، وما بيتحمّل بالتطبيق · SQL جديد: التجربة على القاعدة الحالية ⇒ اللي بدّه جدول جديد بيبيّن شكله بس"""
import argparse, datetime, json, os, re, shutil, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); T = os.path.join(ROOT, 'try')
SKIP = re.compile(r'^(try|tests|tools|docs|handoffs|old|scripts|p|dbmove|android)/|^(sw|store-sw|gmt-whatsnew)\.js$|\.(md|sql|py|sh)$')
def git(*a): return subprocess.run(['git', '-c', 'core.quotepath=off', *a], cwd=ROOT, capture_output=True, check=True).stdout
def live(): return 'origin/' + re.search(r'^COORD_BRANCH=(\S+)', open(ROOT + '/scripts/gov.conf').read(), re.M).group(1)
def clear():
    shutil.rmtree(T + '/files', ignore_errors=True); os.makedirs(T + '/files'); open(T + '/files/README.txt', 'w', encoding='utf8').write('ملفّات نسخة التجربة (tools/try_publish.py)\n')
    json.dump({'files': []}, open(T + '/manifest.json', 'w'))
def put(a):
    base = git('merge-base', live(), a.frm or 'HEAD').decode().strip(); L = git('diff', '--name-only', '--diff-filter=AMR', base, *([a.frm] if a.frm else [])).decode().split('\n')
    if not a.frm: L += git('ls-files', '--others', '--exclude-standard').decode().split('\n')
    F = sorted({f for f in L if f and not SKIP.search(f) and re.search(r'\.(html|js|css|json)$', f)})
    if not F: sys.exit('⛔ ما في ملفّات متغيّرة عن الحيّ')
    pages = [dict(zip('ut', p.split('|', 1))) for p in a.page]
    if any(len(p) != 2 or not os.path.exists(os.path.join(ROOT, re.split('[?#]', p['u'])[0])) for p in pages): sys.exit('⛔ --page لازم «ملفّ موجود|نصّ الزرّ»')
    clear()
    for f in F:
        b = git('show', f'{a.frm}:{f}') if a.frm else open(os.path.join(ROOT, f), 'rb').read(); d = os.path.join(T, 'files', f + '.txt'); os.makedirs(os.path.dirname(d), exist_ok=True); open(d, 'wb').write(b)
    json.dump({'title': a.title, 'note': a.note, 'by': a.by, 'at': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'base': base[:9], 'files': F, 'pages': pages}, open(T + '/manifest.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print('🧪 جهزت:', len(F), 'ملفّ —', ' · '.join(F)); print('   الرابط: https://general-media-tech.github.io/system__V/try/')
if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); p.add_argument('cmd', choices=['set', 'clear']); p.add_argument('--title', default=''); p.add_argument('--note', default=''); p.add_argument('--by', default=''); p.add_argument('--from', dest='frm'); p.add_argument('--page', action='append', default=[])
    a = p.parse_args()
    if a.cmd == 'clear': clear(); print('🧹 التجربة تسكّرت')
    elif not (a.title and a.page): sys.exit('⛔ لازم --title و--page')
    else: put(a)
