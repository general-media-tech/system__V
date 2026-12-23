#!/usr/bin/env python3
"""(SH-D18 · C2399) تقييم كلّ الأدوات بدستور الأداة «ح» — الجولة ③ «شو ناقص» آلياً (فحص ساكن للكود).

  python3 tools/tool_audit.py                 ⇒ docs/تقييم_الأدوات_بالدستور.md
  python3 tools/tool_audit.py --json          ⇒ نفس الشي JSON على الشاشة
  python3 tools/tool_audit.py --page purchase.html   ⇒ صفحة وحدة بالتفصيل (أسطر الإشارات)

هي «إشارات» مو أحكام: بتقول وين لازم تتطلّع عين (جلسة) قبل ما تقول البند ناقص.
البنود اللي بتنفحص آلياً من الـ١٥ (docs/دستور_الأداة_الجديدة.md):
  ١ رجوع آمن      — نافذة كاملة الشاشة (position:fixed + inset:0) بلا data-gmt-modal
  ٣ الأحدث فوق    — استعلامات مرتّبة تصاعدياً بالتاريخ (order=…at.asc / ascending:true)
  ٤ بحث واحد      — أكتر من خانة بحث بنفس الصفحة
  ٦ سجلّ كامل      — صفحة بتكتب للقاعدة (POST/PATCH/upsert) وما فيها أيّ كتابة سجلّ (gmt_audit/GMTAudit)
  ١١ طباعة وتصدير — صفحة فيها جداول وما فيها لا طباعة ولا تصدير
  ١٤ رسالة واضحة  — catch فاضي (فشل صامت) خلال ٦ أسطر بعد كتابة للقاعدة
الجولات ① (منطق وأزرار) و② (كسر) و④ (إعادة هجوم) بتنعمل بالاختبارات الحيّة (t_noeffect · t_dead_* · btn_coverage) وبعين الجلسة.
"""
import glob, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'docs', 'تقييم_الأدوات_بالدستور.md')
SKIP = re.compile(r'^(test_|guard_bots|wnt_|full_docs|deploy_plan|user_guide|plan\.html)')

R_MODAL = re.compile(r'position\s*:\s*fixed[^"\'`]{0,120}?inset\s*:\s*0')
R_SEARCH = re.compile(r'<input[^>]*(type=["\']search["\']|placeholder=["\'][^"\']*(?:🔎|بحث|ابحث)[^"\']*["\'])', re.I)
R_ASC = re.compile(r'order=[a-z_]*(?:_at|date|at)\.asc|ascending\s*:\s*true')
R_WRITE = re.compile(r"method\s*:\s*['\"](?:POST|PATCH|PUT)['\"]|\.upsert\(|\.insert\(|\.update\(|sbWrite|storeWrite|GMTDB\.(?:post|patch|upsert)")
R_AUDIT = re.compile(r'gmt_audit|GMTAudit|auditLog|logAudit|gmt_product_log|_audit\(')
R_TABLE = re.compile(r'<table\b')
R_PRINT = re.compile(r'gmt-listtools|GMTListTools|window\.print|GMTPrint|print\(\)|\.csv|xlsx|SheetJS|exportCsv|toCSV', re.I)
R_SILENT = re.compile(r'catch\s*\(\s*\w*\s*\)\s*\{\s*\}|\.catch\(\s*function\s*\(\s*\w*\s*\)\s*\{\s*\}\s*\)|\.catch\(\s*\(\)\s*=>\s*\{\s*\}\s*\)')


def scan(path):
    s = open(path, encoding='utf-8', errors='replace').read()
    lines = s.split('\n')
    def hits(rx):
        return [i + 1 for i, l in enumerate(lines) if rx.search(l)]
    # نافذة فعليّة بتنبني بالكود (وسم/‏cssText) — مو قاعدة CSS ولا شاشة بداية/قفل (معفاة بالدستور)
    modal_lines = [n for n in hits(R_MODAL) if not any('data-gmt-modal' in lines[k] for k in range(max(0, n - 4), min(len(lines), n + 2))) and re.search(r'<\w|cssText|style\s*=|\.style\b', lines[n - 1])
                   and not re.search(r'splash|lock|toast|confetti|intro|road', lines[n - 1], re.I)]
    srch = hits(R_SEARCH)
    writes = hits(R_WRITE)
    f = {
        '١': modal_lines,
        '٣': hits(R_ASC),
        '٤': srch if len(srch) > 1 else [],
        '٦': (writes[:3] if writes and not R_AUDIT.search(s) else []),
        '١١': ([hits(R_TABLE)[0]] if R_TABLE.search(s) and not R_PRINT.search(s) else []),
        '١٤': sorted({n for n in hits(R_SILENT) if any(0 <= n - w <= 6 for w in writes)}),   # catch فاضي خلال ٦ أسطر بعد كتابة للقاعدة
    }
    return {k: v for k, v in f.items() if v}


def main():
    a = sys.argv[1:]
    pages = sorted(p for p in glob.glob(os.path.join(ROOT, '*.html')) if not SKIP.match(os.path.basename(p)))
    if '--page' in a:
        p = os.path.join(ROOT, a[a.index('--page') + 1]); r = scan(p)
        for k, v in r.items(): print(k, 'أسطر:', v[:20])
        return
    res = {os.path.basename(p): scan(p) for p in pages}
    if '--json' in a:
        print(json.dumps(res, ensure_ascii=False, indent=1)); return
    keys = ['١', '٣', '٤', '٦', '١١', '١٤']
    tot = {k: sum(1 for r in res.values() if k in r) for k in keys}
    md = ['# 🧭 تقييم الأدوات بدستور «ح» — إشارات آليّة (SH-D18)', '',
          '> مولَّد بـ`python3 tools/tool_audit.py` — **إشارات مو أحكام**: كلّ ⚠️ = «اتطلّع هون». التفصيل بالأسطر: `--page <الصفحة>`.',
          '> البنود: ١ رجوع آمن (نافذة بلا data-gmt-modal) · ٣ الأحدث فوق (ترتيب تصاعدي بالتاريخ) · ٤ بحث واحد (أكتر من خانة) · ٦ سجلّ (بتكتب بلا سجلّ) · ١١ طباعة/تصدير (جدول بلاهن) · ١٤ رسالة واضحة (catch فاضي جنب كتابة للقاعدة).',
          '', '**المجموع:** ' + ' · '.join('بند %s: %d صفحة' % (k, tot[k]) for k in keys) + ' — من أصل %d صفحة.' % len(res), '',
          '| الصفحة | ' + ' | '.join(keys) + ' |', '|---|' + '---|' * len(keys)]
    for name, r in sorted(res.items(), key=lambda x: -len(x[1])):
        if not r: continue
        md.append('| `%s` | ' % name + ' | '.join(('⚠️ %d' % len(r[k])) if k in r else '' for k in keys) + ' |')
    clean = [n for n, r in res.items() if not r]
    md += ['', '**بلا ولا إشارة (%d):** ' % len(clean) + ' · '.join('`%s`' % n for n in sorted(clean))]
    open(OUT, 'w', encoding='utf-8').write('\n'.join(md) + '\n')
    print('✔', os.path.relpath(OUT, ROOT), '·', ' · '.join('%s:%d' % (k, tot[k]) for k in keys), '· صفحات', len(res))


if __name__ == '__main__':
    main()
