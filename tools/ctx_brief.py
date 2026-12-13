#!/usr/bin/env python3
"""ctx_brief.py — قراءة موجزة للمشروع بدل تحميل الملفات الضخمة إلى السياق.

الاستخدام:
  python3 tools/ctx_brief.py                 موجز بدء الجلسة (~40 سطراً)
  python3 tools/ctx_brief.py --tasks         المهام غير المنتهية فقط (سطر لكلّ مهمة)
  python3 tools/ctx_brief.py --done 15       آخر N مهمة مكتملة (سطر لكلّ مهمة)
  python3 tools/ctx_brief.py --task TASK-A0595   مهمة واحدة بتفاصيلها
  python3 tools/ctx_brief.py --section FILE "نصّ من العنوان"   قسم واحد من ملفّ markdown
  python3 tools/ctx_brief.py --toc FILE      فهرس عناوين الملفّ برقم السطر والحجم
  python3 tools/ctx_brief.py --fn FILE NAME  جسم دالّة واحدة بالاسم (حتى 120 سطراً) بدل sed على نطاق تخمينيّ
  python3 tools/ctx_brief.py --grep FILE REGEX [N]   أوّل N (=30) سطراً مطابقاً، مقصوصة 170 حرفاً

للقراءة فقط: لا يكتب شيئاً ولا يلمس الشبكة ولا قاعدة البيانات.
"""
import os, re, signal, subprocess, sys

signal.signal(signal.SIGPIPE, signal.SIG_DFL)  # | head لا يطلّع BrokenPipe

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REG = os.path.join(ROOT, 'TASK_REGISTRY.md')
OPEN = {'PENDING', 'CLAIMED', 'IN_PROGRESS', 'BLOCKED', 'HANDOFF_READY', 'VERIFYING'}


def sh(*a):
    try:
        return subprocess.run(a, cwd=ROOT, capture_output=True, text=True, timeout=20).stdout.strip()
    except Exception:
        return ''


def read(p):
    try:
        with open(os.path.join(ROOT, p), encoding='utf-8') as f:
            return f.read()
    except OSError:
        return ''


def tasks():
    """يرجع [(id, title, status, lineno)] من سجلّ المهامّ دون تحميله للسياق."""
    out, lines = [], read('TASK_REGISTRY.md').split('\n')
    for i, ln in enumerate(lines):
        m = re.match(r'^### (TASK-[A-Z]?\d+)\s+—\s+(.*)$', ln)
        if not m:
            continue
        st = ''
        for j in range(i + 1, min(i + 8, len(lines))):
            s = re.search(r'\*\*الحالة:\*\*\s*`([A-Z_]+)`', lines[j])
            if s:
                st = s.group(1)
                break
        out.append((m.group(1), m.group(2).strip(), st, i + 1))
    return out


def clip(s, n=110):
    s = re.sub(r'[`*]', '', s)
    return s if len(s) <= n else s[:n - 1] + '…'


def section(path, needle):
    lines = read(path).split('\n')
    start = lvl = None
    for i, ln in enumerate(lines):
        m = re.match(r'^(#+)\s', ln)
        if m and needle in ln:
            start, lvl = i, len(m.group(1))
            break
    if start is None:
        print('ما لقيت عنواناً فيه: ' + needle)
        return
    end = len(lines)
    for i in range(start + 1, len(lines)):
        m = re.match(r'^(#+)\s', lines[i])
        if m and len(m.group(1)) <= lvl:
            end = i
            break
    print('\n'.join(lines[start:end]))


def toc(path):
    lines = read(path).split('\n')
    hs = [(i, ln) for i, ln in enumerate(lines) if re.match(r'^#{1,3}\s', ln)]
    for k, (i, ln) in enumerate(hs):
        nxt = hs[k + 1][0] if k + 1 < len(hs) else len(lines)
        size = sum(len(x.encode('utf-8')) + 1 for x in lines[i:nxt])
        print('%5d  %6dB  %s' % (i + 1, size, clip(ln, 90)))


def fn_body(path, name, cap=120):
    lines = read(path).split('\n')
    pat = re.compile(r'(function\s+' + re.escape(name) + r'\b|\b' + re.escape(name) + r'\s*[:=]\s*(async\s*)?(function|\()|^\s*def\s+' + re.escape(name) + r'\b)')
    for i, ln in enumerate(lines):
        if pat.search(ln):
            depth, seen, end = 0, False, min(i + cap, len(lines))
            for j in range(i, min(i + cap, len(lines))):
                depth += lines[j].count('{') - lines[j].count('}')
                seen = seen or '{' in lines[j]
                if seen and depth <= 0:
                    end = j + 1
                    break
            print('# %s:%d-%d' % (path, i + 1, end))
            print('\n'.join(x[:200] for x in lines[i:end]))
            return
    print('ما لقيت دالّة: ' + name)


def grep(path, rx, n=30):
    c = re.compile(rx)
    shown = 0
    for i, ln in enumerate(read(path).split('\n')):
        if c.search(ln):
            print('%d: %s' % (i + 1, clip(ln.strip(), 170)))
            shown += 1
            if shown >= n:
                print('… (وقفت عند %d — ضيّق النمط)' % n)
                return
    if not shown:
        print('لا تطابق')


def brief():
    ver = re.search(r"VERSION\s*=\s*'([^']+)'", read('sw.js'))
    print('الفرع: ' + sh('git', 'rev-parse', '--abbrev-ref', 'HEAD') + ' · النسخة الحيّة: ' + (ver.group(1) if ver else '?'))
    print('الشجرة: ' + ('نظيفة' if not sh('git', 'status', '--short') else 'فيها تعديلات غير مُكومَتة'))
    print('آخر 5 commits:')
    for ln in sh('git', 'log', '--oneline', '-5').split('\n'):
        print('  ' + clip(ln, 120))
    for who in ('A', 'B'):
        t = read('handoffs/NOW-%s.md' % who)
        if t:
            print('\n── NOW-%s (أوّل 10 أسطر · الباقي بـ --section) ──' % who)
            print('\n'.join(clip(x, 150) for x in t.split('\n')[:10]))
    ts = tasks()
    cnt = {}
    for _, _, st, _ in ts:
        cnt[st or '?'] = cnt.get(st or '?', 0) + 1
    print('\n── سجلّ المهامّ (مفحوص بلا تحميله) ──')
    print(' · '.join('%s=%d' % (k, v) for k, v in sorted(cnt.items())))
    blk = [t for t in ts if t[2] in ('BLOCKED', 'IN_PROGRESS', 'CLAIMED')]
    print('معلّقة/جارية: %d — اعرضها كلّها بـ --tasks' % len(blk))
    for tid, title, st, ln in blk[:8]:
        print('  %-12s %-12s %s' % (tid, st, clip(title, 70)))


def main(a):
    if not a:
        return brief()
    if a[0] == '--tasks':
        for tid, title, st, ln in tasks():
            if st in OPEN:
                print('%-12s %-13s L%-5d %s' % (tid, st, ln, clip(title)))
    elif a[0] == '--done':
        n = int(a[1]) if len(a) > 1 else 15
        done = [t for t in tasks() if t[2] == 'COMPLETED'][:n]
        for tid, title, st, ln in done:
            print('%-12s L%-5d %s' % (tid, ln, clip(title)))
    elif a[0] == '--task' and len(a) > 1:
        lines = read('TASK_REGISTRY.md').split('\n')
        for tid, title, st, ln in tasks():
            if tid == a[1]:
                end = ln
                while end < len(lines) and not lines[end].startswith('### '):
                    end += 1
                print('\n'.join(lines[ln - 1:end]))
                return
        print('ما لقيت ' + a[1])
    elif a[0] == '--section' and len(a) > 2:
        section(a[1], a[2])
    elif a[0] == '--toc' and len(a) > 1:
        toc(a[1])
    elif a[0] == '--fn' and len(a) > 2:
        fn_body(a[1], a[2])
    elif a[0] == '--grep' and len(a) > 2:
        grep(a[1], a[2], int(a[3]) if len(a) > 3 else 30)
    else:
        print(__doc__)


if __name__ == '__main__':
    main(sys.argv[1:])
