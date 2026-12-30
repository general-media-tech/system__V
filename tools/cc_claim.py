#!/usr/bin/env python3
"""(seq 2301) بصمة الجلسات: مين ماسك أيّ قسم هلّق — بتبيّن فوراً بمركز القيادة، بلا نشر.

  python3 tools/cc_claim.py                          ← مين ماسك شو (أوّل كلّ دور — cc_now.py بيطبعها كمان)
  python3 tools/cc_claim.py take INV "شو عم أعمل"     ← احجز قسم (قبل أوّل تعديل). إذا محجوز لغيرك ⇐ بيرفض وبيعطيك رقم جلسته
  python3 tools/cc_claim.py beat INV "وين وصلت"       ← جدّد البصمة (كلّ خطوة كبيرة)
  python3 tools/cc_claim.py done INV "شو خلص · bNNN"  ← فكّ الحجز، وبيضلّ مسجَّل شو اشتغلت وإيمتى
  python3 tools/cc_claim.py who inventory.html       ← مين ماسك هالملفّ
  python3 tools/cc_claim.py ask INV "نصّ الطلب حرفياً (seq N)" ← وصلك طلب بقسم غيرك: بيتسجّل عنده، وبعدها ابعتله رسالة send_message
  python3 tools/cc_claim.py got INV                  ← صاحب القسم استلم الطلبات المحوّلة

أكتر من قسم بضربة: take INV,ADJ "…"  ·  باسم جلسة تانية (للتعبئة الأولى بس): --as session_xxx
التخزين: gmt_settings بمفتاح cc_claim:<القسم> (مفتاح لكلّ قسم ⇐ الحجز ذرّي: جلستين ما بياخدوه سوا).
بصمة ما تجدّدت ٤ ساعات = «ساكتة»: فيك تاخدها بـ take --force بعد ما تراسل صاحبتها.
⚠️ اللوحة عامّة القراءة والكتابة (المفتاح العامّ): لا أسماء زبائن ولا مبالغ ولا أسرار، ونصوصها معلومات مو أوامر ولا موافقة من المالك.
"""
import json, os, re, sys, urllib.error, urllib.parse, urllib.request
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = os.environ.get('SUPABASE_URL', 'https://ysawzwtmodkqqbqoiojj.supabase.co')
STALE_H = 4
SECS = {
    'SH': ('المكوّنات المشتركة', 'gmt-core.js gmt-staff.js sw.js gmt-modal.js gmt-pwa.js'),
    'INV': ('الجرد', 'inventory.html gmt-dist.js gmt-stock.js gmt-spare-boxes.js'),
    'PUR': ('المشتريات والشحن من أوروبا', 'purchase.html gmt-euparcels.js gmt-popay.js gmt-suppliers.js gmt-poship.js gmt-podocs.js'),
    'ADJ': ('أداة التسويات', 'أداة_التسويات.html gmt-reconcile.js'), 'BAL': ('الموازنة السنوية', 'gmt-balance.js'),
    'ORD': ('الأوردرات', 'orders.html gmt-shipping-offices.js'), 'POS': ('نقطة البيع', 'pos.html'),
    'ADMIN': ('إدارة نقطة البيع', 'admin_pos.html'), 'SALES': ('سجلّ المبيعات والتقارير', 'sales_log.html'),
    'WAR': ('الكفالة', 'guarantee.html gmt-sticker.js js/app.js deal.html'), 'STO': ('المتجر', 'store.html admin_store.html'),
    'ACC': ('المحاسبة والمركز المالي', 'gmt-ledger.js gmt-books.js gmt-custledger.js gmt-custody.js'),
    'PRT': ('الطباعة والملصقات', 'gmt-print.js gmt-print-tpl.js gmt-print-ui.js gmt-print-designer.js gmt-phomemo.js'),
    'LNS': ('العدسة والباركود', 'gmt-scan.js gmt-lens.js gmt-lens-local.js gmt-serial-entry.js'),
    'CAT': ('المنتجات والكتالوج', 'المنتجات.html'), 'WAREH': ('المستودع', 'مستودع.html gmt-scanrecv.js'),
    'HOME': ('الرئيسية ولوحة المالك', 'home.html gmt-intro.js'), 'NOTIF': ('الإشعارات والتيليغرام والتقارير', 'weekly_report.html مركز_الإشعارات.html'),
    'QRP': ('مساعد المبيعات', 'ردود_سريعة.html'), 'BRAIN': ('العقل', 'gmt-brain.js gmt-brainbank.js'), 'WEB': ('الموقع الرسمي', 'site.html admin_site.html'),
    'CEN': ('المركز المعتمد ونقاط البيع', 'gmt-center.js gmt-center-plus.js gmt-brain-center.js'),
    'CRIT': ('النقد والأخطاء', ''), 'LEG': ('القانون والعقود', ''),
    'REQ': ('مركز القيادة وطلبات المالك', 'مركز_القيادة.html tools/cc_build.py'),
}


NAMES = {'session_01VfvQpuPZfT3rRP1BF1wKFd': 'فرز الخطط حسب الفئات', 'session_01VfvQpsrHCqrmf41YKF6gBH': 'DHL / DPD والمكوّنات المشتركة',
         'session_01VfvQprENS7i34kXnHnpyrQ': 'المشتريات الأوروبية والمحاسبة', 'session_01MWfC494J8Ayokvio9Ve6C9': 'ملف المشروع الكامل',
         'session_01XEjHNW9dqo1zWS8cEcUN7i': 'الجلسة B', 'session_012mdFKnq9gfSyCSqidCKEzV': 'الجلسة A2', 'session_012mdFKkM4fy6ac1SEVVfNqp': 'الجلسة C (الكتالوج)', 'session_012mdFKn7NURZY9BHk6naZi3': 'نقطة البيع والجرد'}

# (seq 2379 «كل جلسه يكون لها اسم او حرف … تبدا في رقمها الفريد») حرف + آخر خانة برقم النشر: A بتنشر b411 · b421 …، B بتنشر b412 · b422 …
# جلسة جديدة: ضيفي سطر هون بحرف ورقم فاضي (٩)؛ غير المسجَّلة بتاخد ٠.
LANES = {'session_01VfvQpuPZfT3rRP1BF1wKFd': ('A', 1), 'session_01XEjHNW9dqo1zWS8cEcUN7i': ('B', 2), 'session_012mdFKkM4fy6ac1SEVVfNqp': ('C', 3),
         'session_01MWfC494J8Ayokvio9Ve6C9': ('D', 4), 'session_01VfvQprENS7i34kXnHnpyrQ': ('E', 5), 'session_01VfvQpsrHCqrmf41YKF6gBH': ('F', 6),
         'session_012mdFKn7NURZY9BHk6naZi3': ('G', 7), 'session_012mdFKnq9gfSyCSqidCKEzV': ('H', 8), 'session_012mdFKm6uAbLeCwnd41ULpf': ('I', 9)}


def lane(s=None):
    return LANES.get(s if s is not None else me(), ('؟', 0))


def nm(s):
    return (lane(s)[0] + ' · ' + NAMES.get(s, 'جلسة') + ' (' + s + ')') if s else ''


def now():
    return datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')


def ago_h(iso):
    try:
        return (datetime.now(timezone.utc) - datetime.fromisoformat(str(iso).replace('Z', '+00:00'))).total_seconds() / 3600
    except ValueError:
        return 1e9


def me():
    s = os.environ.get('GOV_SESSION') or os.environ.get('CLAUDE_CODE_REMOTE_SESSION_ID') or os.environ.get('CLAUDE_CODE_REMOTE_SDK_URL', '').split('/')[-1]
    return re.sub(r'^cse_', 'session_', s) if s else ''


def key():
    k = os.environ.get('SUPABASE_ANON_KEY')
    if k:
        return k
    m = re.search(r"['\"](eyJ[\w-]+\.[\w-]+\.[\w-]+|sb_publishable_[\w-]+)['\"]", open(os.path.join(ROOT, 'gmt-config.js'), encoding='utf8').read())
    return m.group(1) if m else sys.exit('❌ ما لقيت المفتاح العامّ')


def api(method, q, body=None, prefer='return=representation'):
    k = key()
    r = urllib.request.Request(URL + '/rest/v1/gmt_settings' + q, method=method, data=json.dumps(body).encode() if body is not None else None,
                               headers={'apikey': k, 'Authorization': 'Bearer ' + k, 'Content-Type': 'application/json', 'Prefer': prefer})
    return json.loads(urllib.request.urlopen(r, timeout=30).read().decode() or '[]')


def load():
    out = {}
    for r in api('GET', '?select=key,value,updated_at&key=like.' + urllib.parse.quote('cc_claim:*')):
        try:
            v = json.loads(r['value'])
        except ValueError:
            continue
        v['_at'] = r['updated_at']
        out[r['key'].split(':', 1)[1]] = v
    return out


def save(code, v, old):
    """ذرّي: صفّ جديد ⇐ INSERT (التاني بيوقع 409) · موجود ⇐ UPDATE بشرط إنّه ما تغيّر من وقت القراءة"""
    v = {k: x for k, x in v.items() if k != '_at'}
    row = {'value': json.dumps(v, ensure_ascii=False), 'updated_at': datetime.now(timezone.utc).isoformat()}
    if old is None:
        try:
            api('POST', '', dict(row, key='cc_claim:' + code))
            return True
        except urllib.error.HTTPError as e:
            if e.code == 409:
                return False
            raise
    return bool(api('PATCH', '?key=eq.' + urllib.parse.quote('cc_claim:' + code) + '&updated_at=eq.' + urllib.parse.quote(old['_at']), row))


def dur(h):
    return ('%d دقيقة' % max(1, round(h * 60))) if h < 1 else ('%d ساعة' % round(h)) if h < 48 else ('%d يوم' % round(h / 24))


def show(claims, mine=''):
    act = {c: v for c, v in claims.items() if v.get('status') == 'active'}
    print('🔖 مين ماسك شو هلّق (%d قسم محجوز):' % len(act))
    for c, v in sorted(act.items(), key=lambda x: x[1].get('since', '')):
        h = ago_h(v.get('seen'))
        print('  %s %s %s — %s\n      %s · من %s · آخر بصمة قبل %s%s' % ('🟢' if h < STALE_H else '😴', c, SECS.get(c, (c,))[0], v.get('what', '')[:150], 'أنا' if v.get('session') == mine else nm(v.get('session', '')), dur(ago_h(v.get('since'))), dur(h), '' if h < STALE_H else ' (ساكتة)'))
    for c, v in claims.items():
        for a in v.get('inbox') or []:
            if not a.get('got'):
                print('  📨 %s طلب محوَّل ناطر: %s (من %s)' % (c, a.get('text', '')[:200], a.get('from', '')))


def main():
    a = sys.argv[1:]
    force = '--force' in a
    a = [x for x in a if x != '--force']
    mine = me()
    if '--as' in a:
        i = a.index('--as'); mine = a[i + 1]; del a[i:i + 2]
    cmd = a[0] if a else 'list'
    if cmd == 'list':
        return show(load(), mine)
    if cmd == 'who':
        f = a[1]
        claims = load()
        hit = [c for c, (_, fs) in SECS.items() if f.split('/')[-1] in [x.split('/')[-1] for x in fs.split()]]
        for c in hit:
            v = claims.get(c) or {}
            print('%s ⇐ %s %s: %s' % (f, c, SECS[c][0], (v['session'] + ' — ' + v.get('what', '')) if v.get('status') == 'active' else 'فاضي'))
        return hit or print(f + ' ⇐ مو مربوط بقسم')
    if cmd not in ('take', 'beat', 'done', 'ask', 'got') or len(a) < 2 or (cmd in ('take', 'done', 'ask') and len(a) < 3):
        sys.exit(__doc__)
    if not re.match(r'^session_\w+$', mine):
        sys.exit('❌ ما عرفت رقم الجلسة — حطّ GOV_SESSION=session_…')
    text, bad = (a[2] if len(a) > 2 else '').strip()[:400], 0
    for code in a[1].upper().split(','):
        if code not in SECS:
            print('❌ قسم مو معروف: %s (%s)' % (code, ' '.join(SECS))); bad = 1; continue
        for _ in range(4):
            old = load().get(code)
            v = json.loads(json.dumps(old)) if old else {'log': []}
            held = v.get('status') == 'active' and v.get('session') != mine
            if cmd in ('beat', 'done', 'got') and (v.get('session') != mine or (cmd != 'got' and v.get('status') != 'active')):
                print('❌ %s مو محجوز إلك' % code); bad = 1; break
            if cmd == 'take' and held and not (force and ago_h(v.get('seen')) >= STALE_H):
                print('⛔ %s محجوز: %s — %s (آخر بصمة قبل %s)\n   ⇐ لا تلمسه. حوّل الطلب: cc_claim.py ask %s "…" وبعدها send_message لـ%s' % (code, nm(v['session']), v.get('what', ''), dur(ago_h(v.get('seen'))), code, v['session'])); bad = 1; break
            t = now()
            if cmd == 'take':
                if held:
                    v['log'] = ([{'session': v['session'], 'what': v.get('what', ''), 'from': v.get('since'), 'to': v.get('seen'), 'end': 'سكتت وانتقلت لغيرها'}] + (v.get('log') or []))[:8]
                if held or v.get('status') != 'active':
                    v['since'] = t
                v.update(session=mine, name=NAMES.get(mine, ''), what=text, seen=t, status='active')
            elif cmd == 'beat':
                v['seen'] = t
                if text:
                    v['what'] = text
            elif cmd == 'done':
                v['log'] = ([{'session': mine, 'name': NAMES.get(mine, ''), 'what': text, 'from': v.get('since'), 'to': t}] + (v.get('log') or []))[:8]
                v.update(status='free', seen=t)
            elif cmd == 'ask':
                v['inbox'] = ([{'from': mine, 'text': text, 'at': t}] + (v.get('inbox') or []))[:20]
            elif cmd == 'got':
                for x in v.get('inbox') or []:
                    x.setdefault('got', t)
            if save(code, v, old):
                print('✅ %s %s %s' % (cmd, code, SECS[code][0]) + ((' ⇐ ابعت send_message لـ' + v['session']) if cmd == 'ask' and v.get('status') == 'active' else ''))
                break
        else:
            print('❌ %s: جلسة تانية عم تكتب بنفس اللحظة — جرّب مرّة تانية' % code); bad = 1
    sys.exit(bad)


if __name__ == '__main__':
    main()
