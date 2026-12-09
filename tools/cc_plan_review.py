#!/usr/bin/env python3
"""(seq B1684) مراجعة الخطّة لمّا تكمل — مهما مين اشتغلها (الجلسة · الجلسة التانية · Claude العادي · المالك رفعه):
   «بعد ما تكتمل عندك خطه بتراجع كل شيء فيها … قارنه بالطلبات» + «معاينه وفحص الكود وفحص للبنيه داخل متصفح حقيقي».

لكلّ بند: حالته · مين اشتغله (commits · حزم Claude العادي) · رسائل المالك اللي طلبته (seq + أوّلها + مكانها بالأرشيف)
· الاختبارات المتعلّقة · وخانة الحكم (مطابق ✅ / ناقص ⚠️ / مخالف ❌) بتعبّيها الجلسة بعد التجربة.
وبـ--browser: صفحات الأداة بمتصفّح حقيقي (390 · 1366) — أخطاء JS · تمرير أفقي · صور.
الاستعمال: python3 tools/cc_plan_review.py PUR [--browser]  ⇐ docs/مراجعات_الخطط/PUR.md
"""
import json, os, re, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
import cc_build, cc_packages

def git(*a):
    return subprocess.run(['git', '-C', ROOT] + list(a), capture_output=True, text=True).stdout.strip()

def main():
    code = (sys.argv[1] if len(sys.argv) > 1 else '').upper()
    tools = cc_build.parse_plans()[0]
    t = next((x for x in tools if x['code'] == code), None)
    if not t:
        sys.exit('ما في خطّة بالرمز ' + code + ' — المتاح: ' + ' · '.join(x['code'] for x in tools))
    msgs = {}
    try:
        for m in json.load(open(os.path.join(ROOT, 'data/command_center_messages.json'), encoding='utf-8'))['messages']:
            if m.get('seq'):
                msgs.setdefault(re.sub(r'\D', '', str(m['seq'])), m)
    except Exception:
        pass
    pk = cc_packages.state_by_item()
    files = cc_build.tool_files(t)
    L = ['# مراجعة خطّة ' + t['name'] + ' (`' + code + '`) — ' + git('log', '-1', '--format=%h %cs'), '',
         '> (seq B1684) كلّ بند قدّام طلب المالك الحرفي — مهما مين اشتغله. **الحكم** بيتعبّى بعد التجربة الفعلية (مو من التقرير).', '',
         '| البند | الحالة | مين اشتغله | طلب المالك (seq · أوّله) | الحكم |', '|---|---|---|---|---|']
    for it in t['items']:
        if it['status'] == 'cancelled':
            continue
        cm = git('log', '--format=%h', '--grep=' + it['id'], '-n', '30').split()
        who = ('%d commit (آخر %s)' % (len(cm), cm[0])) if cm else '—'
        p = pk.get(it['id'])
        if p:
            who += ' · Claude العادي ' + p['package'][:28] + ' (' + p['state'] + ')'
        seqs = re.findall(r'\b[AB]?(\d{3,4})\b', it.get('src') or '')
        req = []
        for q in seqs[:4]:
            m = msgs.get(q)
            req.append(q + (' «' + re.sub(r'\s+', ' ', m.get('preview') or '')[:70] + '…» ' + (m.get('id') or '') if m else ''))
        L.append('| %s | %s | %s | %s | ☐ |' % (it['id'], it['status_txt'][:30] or it['status'], who, ' · '.join(req) or '—'))
    tests = cc_build.related_tests(files)
    pages = [f for f in files if f.endswith('.html') and os.path.exists(os.path.join(ROOT, f))]
    L += ['', '## الفحص', '- الكود: `node tests/harness/syntax.js` · ' + ' · '.join('`node ' + x + '`' for x in tests) if tests else '- الكود: `node tests/harness/syntax.js`',
          '- البنية بمتصفّح حقيقي: `node tests/harness/plan_browser.js ' + ' '.join(pages) + '`' if pages else '- ما في صفحات HTML بملفّات الخطّة']
    if '--browser' in sys.argv and pages:
        r = subprocess.run(['node', os.path.join(ROOT, 'tests/harness/plan_browser.js')] + pages, capture_output=True, text=True, cwd=ROOT, timeout=900)
        try:
            res = json.loads(r.stdout.strip().split('\n')[-1])
            L += ['', '### نتيجة المتصفّح', '| الصفحة | العرض | أخطاء JS | تمرير أفقي | ✓ |', '|---|---|---|---|---|']
            L += ['| %s | %s | %s | %s | %s |' % (x['page'], x['w'], len(x.get('errors') or []) if not x.get('fail') else x['fail'][:60], x.get('overflow', '—'), '✅' if x['ok'] else '❌') for x in res]
        except Exception:
            L += ['', '⚠️ فحص المتصفّح ما رجّع نتيجة: ' + (r.stderr or r.stdout)[-300:]]
    out = os.path.join(ROOT, 'docs/مراجعات_الخطط', code + '.md')
    open(out, 'w', encoding='utf-8').write('\n'.join(L) + '\n')
    print('✔', os.path.relpath(out, ROOT), '·', sum(1 for x in t['items'] if x['status'] != 'cancelled'), 'بند')

if __name__ == '__main__':
    main()
