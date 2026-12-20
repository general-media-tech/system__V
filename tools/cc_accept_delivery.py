#!/usr/bin/env python3
"""استلام + فحص تسليم الذراع الخارجي بأمر واحد (٢٠ ك١ — طلب المالك: «وفّر التوكنز: لا ترسم وتفحص وترجع تصلّح»).

  python3 tools/cc_accept_delivery.py <ZIP أو مجلّد> [--no-apply] [--skip-slow]

بيعمل بدل ما تعمله الجلسة يدوياً (وبيطبع ملخّصاً قصيراً بس — القراءة ~١٥ سطر):
  ١) فكّ الـZIP + إيجاد manifest.json  ٢) cc_review_delivery --apply (دمج ثلاثي · رفض الممنوع · تجاهل النفايات)
  ٣) نقل ملفّات الأدوات اللي حطّها المنفّذ بـsupport/ إلى مكانها الصحيح  ٤) تشغيل خوادم الاختبار إن ما كانت شغّالة
  ٥) تشغيل اختبارات التسليم (كلّ t_*.js مدموج) + البوّابات (syntax · t_owner_patterns · t_tool_charter · t_wn_try) + unittest لـpy
  ٦) سطر قرار: «جاهز للنشر» أو قائمة الفاشل بسطر لكلّ واحد (أوّل سطر فشل).
ما بيعمل commit ولا push — القرار والنشر للجلسة بعد القراءة.
"""
import glob, json, os, re, shutil, subprocess, sys, tempfile, time, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def sh(cmd, timeout=240):
    try:
        r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, timeout=timeout)
        return r.returncode, (r.stdout + r.stderr)
    except subprocess.TimeoutExpired:
        return 124, 'TIMEOUT'


def port_up(port):
    import socket
    s = socket.socket(); s.settimeout(0.4)
    try:
        s.connect(('127.0.0.1', port)); return True
    except Exception:
        return False
    finally:
        s.close()


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if not args:
        print(__doc__); sys.exit(2)
    apply_ = '--no-apply' not in sys.argv
    src = args[0]
    tmp = tempfile.mkdtemp(prefix='gmt_acc_')
    if src.lower().endswith('.zip'):
        zipfile.ZipFile(src).extractall(tmp); root = tmp
    else:
        root = src
    man = glob.glob(os.path.join(root, '**', 'manifest.json'), recursive=True)
    if not man:
        print('✖ ما لقيت manifest.json بالتسليم'); sys.exit(1)
    man = min(man, key=len); ddir = os.path.dirname(man)
    cmd = [sys.executable, 'tools/cc_review_delivery.py', '--manifest', man, ddir] + (['--apply'] if apply_ else [])
    rc, out = sh(cmd, 300)
    try:
        rep = json.loads(out[out.index('{'):out.rindex('}') + 1])
    except Exception:
        print('✖ تقرير الاستلام ما انقرأ:\n' + out[-800:]); sys.exit(1)
    print('تسليم %s · القرار: %s — %s' % (os.path.basename(src), rep.get('decision'), rep.get('verdict')))
    print('مدموج %d · جديد %d · تعارض %d · مرفوض %d · نفايات مُتجاهَلة %d' % (
        len(rep.get('merged', [])), len(rep.get('new', [])), len(rep.get('conflicts', [])),
        len(rep.get('rejected', [])), len(rep.get('junk_ignored', []))))
    if rep.get('utf8_repaired'): print('  🔧 UTF-8 انصلّح آلياً (إيموجي surrogate): ' + ' · '.join(rep['utf8_repaired']))
    if rep.get('rejected') or rep.get('conflicts') or rep.get('syntax'):
        for k in ('rejected', 'conflicts', 'syntax'):
            for x in rep.get(k, [])[:6]: print('  ✖ %s: %s' % (k, str(x)[:160]))
        sys.exit(1)
    # نقل support/<x> ⇐ <x> (المنفّذ بيحطّ أدواته برّا الشجرة لما ما تكون بالقائمة)
    moved = []
    for rel in list(rep.get('extra', [])):
        if rel.startswith('support/') and apply_:
            dst = rel[len('support/'):]
            if os.path.exists(os.path.join(ROOT, rel)):
                os.makedirs(os.path.dirname(os.path.join(ROOT, dst)) or ROOT, exist_ok=True)
                shutil.move(os.path.join(ROOT, rel), os.path.join(ROOT, dst)); moved.append(dst)
    for dp, dn, fn in os.walk(os.path.join(ROOT, 'support'), topdown=False):
        try: os.rmdir(dp)
        except OSError: pass
    if moved: print('نُقلت من support/: ' + ' · '.join(moved))
    merged = [m for m in rep.get('merged', [])] + moved
    try: allowed = json.load(open(man, encoding='utf8')).get('allowed_files') or []
    except Exception: allowed = []
    # اختبارات التسليم = كلّ t_*.js مدموج أو مسموح بالـmanifest وموجود (حتى لو ما تغيّر — بيتحقّق إنو لسّا بينجح مع الدمج الثلاثي)
    tests = sorted({os.path.basename(m)[:-3] for m in merged + allowed if re.match(r'(support/)?tests/harness/t_.*\.js$', m) and os.path.exists(os.path.join(ROOT, m))})
    pys = [m for m in merged if re.search(r'test_[^/]*\.py$', m)]
    # خوادم الاختبار
    started = []
    if not port_up(8765):
        started.append(subprocess.Popen([sys.executable, '-m', 'http.server', '8765', '--bind', '127.0.0.1'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL))
    if not port_up(8197):
        started.append(subprocess.Popen([sys.executable, 'tests/harness/mock.py', '8197'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL))
    time.sleep(2)
    gates = ['syntax', 't_owner_patterns', 't_tool_charter'] + ([] if '--skip-slow' in sys.argv else ['t_wn_try'])
    fails, ok = [], 0
    try:
        for t in tests + [g for g in gates if g not in tests]:
            c, o = sh(['node', 'tests/harness/%s.js' % t], 480 if t == 't_wn_try' else 200)
            last = [l for l in o.strip().splitlines() if l.strip()][-1:] or ['']
            good = c == 0 and ('FAIL' not in o.upper().replace('FAILED TO LOAD RESOURCE', '')[-400:]) and 'AssertionError' not in o
            if t == 'syntax': good = c == 0 and 'syntax errors: 0' in o
            if good: ok += 1
            else:
                first = next((l for l in o.splitlines() if re.search(r'AssertionError|✖|FAIL|Error', l)), last[0])
                fails.append('%s — %s' % (t, first.strip()[:170]))
        for py in pys:
            c, o = sh([sys.executable, '-I', '-m', 'unittest', 'discover', '-s', os.path.dirname(py) or '.', '-p', os.path.basename(py)], 120)
            if c == 0: ok += 1
            else: fails.append('%s — %s' % (py, (o.strip().splitlines() or ['?'])[-1][:170]))
    finally:
        for p in started: p.terminate()
        sh(['git', 'checkout', '--', 'wnt_orders_arrive.png'])
    print('اختبارات: %d نجح · %d فشل' % (ok, len(fails)))
    for f in fails: print('  ✖ ' + f)
    miss = [m for m in rep.get('missing', []) if not os.path.exists(os.path.join(ROOT, m))]
    if miss: print('ملفّات متوقّعة ناقصة فعلاً: ' + ' · '.join(miss[:6]))
    for q in rep.get('sql', []): print('  ⚠ SQL مقترح (للقراءة + موافقة المالك قبل التنفيذ): ' + q['file'] + '  ⇐ ' + q['copy'])
    for r in rep.get('removed', [])[:4]: print('  ⚠ انحذف من %s: %s' % (r['file'], ' '.join(r['names'][:6])))
    review = bool(rep.get('sql') or rep.get('removed'))
    print('⇐ ' + ('فيه فشل — صلّحه أنت (الأسرع) أو رجّعه للمنفّذ بسطر الفشل فوق' if fails else ('الكود مدموج ومفحوص — بقي مراجعة السطور ⚠ فوق' if review else 'جاهز للنشر (commit + release حسب الحالة)')))
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
