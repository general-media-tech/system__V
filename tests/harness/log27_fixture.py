"""(seq 3068) سجلّ تقدّم 2027 من تاريخ git: مستودع مؤقّت بأربع نسخ من ملفّ الخطّة ⇒ أحداث بتواريخها ونسبها."""
import sys, os, json, subprocess, tempfile
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../tools'))
import cc_build as c
d = tempfile.mkdtemp(); c.ROOT = d; f = 'docs/الخطط/خطط_2027.md'; os.makedirs(d + '/docs/الخطط')
g = lambda *a, **k: subprocess.run(['git', '-C', d, '-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false'] + list(a), check=True, capture_output=True, **k)
g('init', '-q')
H = '| المعرّف | البند | المصدر | الحجم | يعتمد | كلاود العادي | مين بيشتغل | الحالة |\n|---|---|---|---|---|---|---|---|\n'
def ver(at, **st):
    s = H + ''.join('| %s | بند | س | و | — | لا | ⚡ Code · Sonnet | %s |\n' % (k.replace('_', '-'), v) for k, v in st.items())
    open(os.path.join(d, f), 'w', encoding='utf8').write(s)
    if at:
        g('add', '-A'); g('commit', '-qm', 'x', env=dict(os.environ, GIT_AUTHOR_DATE=at, GIT_COMMITTER_DATE=at))
    return s
ver('2026-12-26T10:00:00Z', INV_Y01='❓ ناطر', INV_Y02='🗓️ 2027', POS_Y01='🗓️ 2027')
ver('2026-12-27T01:00:00Z', INV_Y01='🗓️ 2027', INV_Y02='✅ b2200', POS_Y01='🗓️ 2027')
ver('2026-12-27T02:00:00Z', INV_Y01='🗓️ 2027', INV_Y02='✅ b2200', POS_Y01='✅ b2210', POS_Y02='🗓️ 2027')
s = ver(None, INV_Y01='◐ نصّه', INV_Y02='✅ b2200', POS_Y01='🗓️ رجع انفتح', POS_Y02='🗓️ 2027')
T = {}
for r in c.parse_2027(s, ''):
    T.setdefault(r['plan'], []).append(dict(r, y=27, status='done' if r['wait'] == 'done' else 'partial' if r['half'] else 'pending'))
L = c.log27([{'code': k, 'items': v} for k, v in T.items()])
print(json.dumps({'open': [L['opened'][:10], L['n0'], L['all0']], 'ev': ['%s %s %s>%s %s %g>%g' % (e['at'][5:10] if e['c'] else 'now', e['id'], e['from'], e['to'], e['ver'], e['a0'], e['a1']) for e in L['events']]}, ensure_ascii=False))
