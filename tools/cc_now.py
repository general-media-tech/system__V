#!/usr/bin/env python3
"""وين وقفت كلّ جلسة — نشرت أو ما نشرت (seq B1605).

  python3 tools/cc_now.py            ← بيجيب كلّ فروع claude/* وبيطبع لكلّ فرع: آخر commit · كم commit متقدّم على الحيّ (ما انشر) · ملفّ NOW-*.md فيه
  python3 tools/cc_now.py --json     ← نفس الشي JSON (المولّد بيستعمله)
  python3 tools/cc_now.py --no-fetch ← بلا شبكة (من الموجود محلّياً)

القاعدة: كلّ جلسة بتعمل push لفرع شغلها (مو الحيّ) + handoffs/NOW-<حرفها>.md كلّ ما خلّصت خطوة.
إذا جلسة وقفت بنصّ خطّة ⇐ أيّ جلسة تانية بتشوفها هون، بتدمج فرعها، بتكمّل أو بتنشر.
"""
import json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def git(*a):
    r = subprocess.run(['git', '-C', ROOT] + list(a), capture_output=True, text=True)
    return r.stdout.strip() if r.returncode == 0 else ''


def live_branch():
    s = open(os.path.join(ROOT, 'scripts', 'gov.conf'), encoding='utf8').read() if os.path.exists(os.path.join(ROOT, 'scripts', 'gov.conf')) else ''
    m = re.search(r'COORD_BRANCH\s*=\s*"?([\w./-]+)', s)
    return m.group(1) if m else 'claude/tender-tesla-1x135d'


def main():
    as_json = '--json' in sys.argv
    if '--no-fetch' not in sys.argv:
        subprocess.run(['git', '-C', ROOT, 'fetch', '-q', 'origin', '+refs/heads/claude/*:refs/remotes/origin/claude/*'], capture_output=True)
    live = 'origin/' + live_branch()
    out = []
    for ref in git('for-each-ref', '--format=%(refname:short)|%(committerdate:iso-strict)|%(objectname:short)|%(subject)', 'refs/remotes/origin/claude/').split('\n'):
        if not ref:
            continue
        name, date, sha, subj = (ref.split('|', 3) + ['', '', ''])[:4]
        ahead = git('rev-list', '--count', live + '..' + name) if name != live else '0'
        nows = [p for p in git('ls-tree', '--name-only', name, 'handoffs/').split('\n') if re.match(r'handoffs/NOW-[A-Z]\.md$', p)]
        entry = {'branch': name.replace('origin/', ''), 'date': date, 'sha': sha, 'subject': subj[:160], 'ahead_of_live': int(ahead or 0),
                 'is_live': name == live, 'now': {}}
        for p in nows:
            txt = git('show', name + ':' + p)
            nxt = re.search(r'## الخطوة الجاية[^\n]*\n(.*?)(\n## |\Z)', txt, re.S)
            entry['now'][p.split('/')[-1][4:5]] = {
                'plan': (re.search(r'\*\*الخطّة:\*\*\s*(.+)', txt) or [None, ''])[1][:300],
                'published': (re.search(r'\*\*منشور؟\*\*\s*(.+)', txt) or [None, ''])[1][:300],
                'next': [re.sub(r'^\d+\.\s*', '', l).strip()[:240] for l in (nxt.group(1) if nxt else '').split('\n') if re.match(r'\d+\.', l.strip())][:8],
            }
        out.append(entry)
    out.sort(key=lambda e: e['date'], reverse=True)
    if as_json:
        print(json.dumps(out, ensure_ascii=False, indent=1))
        return
    for e in out:
        if not e['now'] and not e['ahead_of_live'] and not e['is_live']:
            continue
        flag = '🟢 الحيّ' if e['is_live'] else ('🟠 ' + str(e['ahead_of_live']) + ' commit ما انشروا' if e['ahead_of_live'] else '⚪ منشور كلّه')
        print(f"{e['branch']}  {flag}  · آخر شغل {e['date'][:16]} {e['sha']} — {e['subject'][:90]}")
        for k, v in e['now'].items():
            print(f"   NOW-{k}: {v['plan'][:120]}\n          منشور؟ {v['published'][:120]}")
            for i, s in enumerate(v['next'][:4], 1):
                print(f"          {i}. {s[:140]}")

    # (seq 2301) بصمة الجلسات: مين ماسك أيّ قسم + الطلبات المحوّلة — قبل ما تلمس أيّ ملفّ
    try:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import cc_claim
        print()
        cc_claim.show(cc_claim.load(), cc_claim.me())
    except Exception as e:
        print('(ما قدرت اقرا بصمة الجلسات: %s)' % str(e)[:80])

    # (seq A1754 · CC-W7) أوّل كلّ دور: أسئلة عمّال Claude العادي الناطرة + رفعات ما انسحبت
    try:
        import urllib.request
        key = os.environ.get('SUPABASE_ANON_KEY')
        if key:
            def rpc(fn, body):
                r = urllib.request.Request('https://ysawzwtmodkqqbqoiojj.supabase.co/rest/v1/rpc/' + fn, method='POST', data=json.dumps(body).encode(),
                                           headers={'apikey': key, 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json'})
                return json.loads(urllib.request.urlopen(r, timeout=30).read().decode() or '[]')
            q = [x for x in rpc('gmt_cc_questions_status', {'p_limit': 40}) if not x.get('answered_at')]
            d = [x for x in rpc('gmt_cc_deliveries_status', {'p_limit': 60}) if not x.get('picked_at')]
            print(f"\n❓ أسئلة عمّال ناطرة: {len(q)} ⇐ python3 tools/cc_answer.py --list" + (f"\n📬 رفعات ما انسحبت: {len(d)} ⇐ " + ', '.join(f"#{x['id']} {x.get('tool')}" for x in d[:8]) + " ⇐ cc_pull_delivery.py --id" if d else ''))
    except Exception as e:  # ما منوقّف الدور عشانها
        print('(ما قدرت اقرا أسئلة/رفعات الصندوق: %s)' % str(e)[:80])


if __name__ == '__main__':
    main()
