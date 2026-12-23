#!/usr/bin/env python3
# (CRIT-F04) دالّة السحب بعمليّة وحدة على Postgres محلّي: python3 tests/harness/t_box_commit_sql.py "<أمر psql>"
import subprocess, sys, json, shlex, concurrent.futures as cf
Q = shlex.split(sys.argv[1]); P = F = 0
def sql(s):
    r = subprocess.run(Q + ['-c', s], capture_output=True, text=True); return (r.stdout.strip().split('\n')[-1] if r.returncode == 0 else None), r.stderr
def ok(c, m):
    global P, F
    print(('  ✔ ' if c else '  ✘ ') + m); P += bool(c); F += (not c)
def call(p): o, e = sql("select gmt_box_commit($j$" + json.dumps(p, ensure_ascii=False) + "$j$::jsonb)"); return (json.loads(o) if o else None), e
C = ['00000000-0000-4000-8000-00000000000%d' % i for i in range(1, 5)]; INV = '11111111-0000-4000-8000-000000000001'; S = '22222222-0000-4000-8000-000000000001'
def reset(extra=''):
    sql("truncate gmt_settlements, branch_transfers, invoice_commissions restart identity;" + "".join(f"insert into invoice_commissions(id,invoice_id,branch_key,amount,approved) values('{c}','{INV}','b1',{a},{ap});" for c, a, ap in [(C[0], 10, 'true'), (C[1], 12, 'false'), (C[2], 30, 'true')]) + extra)
snap = lambda: sql("select (select count(*) from gmt_settlements)||'/'||(select count(*) from branch_transfers)||'/'||(select count(*) from invoice_commissions where paid)||'/'||(select count(*) from invoice_commissions where approved)||'/'||(select count(*) from invoice_commissions)")[0]
def base(**k):
    d = dict(op='op-12345678', branch_key='b1', seen=dict(n=0, sum=0), settlement=dict(kind='withdraw_bulk', withdraw_amount=250, cash_before=272, cash_after=0), approve=[C[1]], stamp=[dict(id=C[0], amount=10), dict(id=C[1], amount=12)], paid_from='branch_box', moves=[dict(type='comm_box', kind='commission', amount=22), dict(type='remit', amount=250, method='كاش', note='سحب')])
    d.update(k); return d
reset(); r, e = call(base()); ok(r and r['ok'] and not r['dup'] and snap() == '1/2/2/3/3', 'سحب كامل: تسوية + حركتين + ختم عمولتين ' + str(snap()) + ' ' + e[:160])
r2, _ = call(base()); ok(r2 and r2['dup'] and r2['settlement_no'] == r['settlement_no'] and len(r2['moves']) == 2 and snap() == '1/2/2/3/3', 'نفس العمليّة مرّتين ⇐ ما انكتب شي زيادة')
def refuse(name, word, extra='', **k):
    reset(extra); b = snap(); r, e = call(base(**k)); ok(r is None and word in e and snap() == b, name + (' ⇐ ' + (e.split('GMT:')[1].split('\n')[0] if 'GMT:' in e else e[:120])))
refuse('مبلغ سالب', 'أكبر من صفر', moves=[dict(type='remit', amount=-5)]); refuse('مبلغ صفر', 'أكبر من صفر', moves=[dict(type='remit', amount=0)])
refuse('مبلغ NaN', 'غير صحيح', moves=[dict(type='remit', amount='NaN')]); refuse('نوع غريب', 'نوع حركة', moves=[dict(type='collection', amount=5)])
refuse('أكتر من الرصيد بلا موافقة', 'أكبر من رصيد', settlement=dict(kind='withdraw_bulk', cash_after=-10))
refuse('الصندوق تغيّر', 'تغيّر الصندوق', extra="insert into branch_transfers(branch_key,amount,status) values('b1',40,'received');")
refuse('عمولة تغيّر مبلغها (بعد ما انكتبت التسوية) ⇐ رجع كلّ شي', 'تغيّرت العمولات', stamp=[dict(id=C[0], amount=9)])
refuse('عمولة ناطرة ما انطلب اعتمادها', 'تغيّرت العمولات', approve=[])
refuse('التحويل المبعوت انأكّد من قبل', 'انأكّد', sent_id=S, seen=dict(n=1, sum=250), extra=f"insert into branch_transfers(id,branch_key,amount,status) values('{S}','b1',250,'received');")
refuse('شهر مقفول', 'مقفول', extra="insert into gmt_settlements(branch_key,kind,period_from) values('b1','month_close',date_trunc('month',(now() at time zone 'Asia/Damascus'))::date);")
reset(); r, e = call(base(settlement=dict(kind='withdraw_bulk', cash_after=-10), allow_over=True)); ok(r and r['ok'], '«سحب لقدّام» بموافقة صريحة ماشي')
reset(f"insert into branch_transfers(id,branch_key,amount,status,kind,note) values('{S}','b1',250,'pending','pos_sent','بعتها');"); r, e = call(base(sent_id=S, seen=dict(n=1, sum=250)))
ok(r and sql(f"select status||'/'||settlement_id||'/'||(select count(*) from branch_transfers) from branch_transfers where id='{S}'")[0] == 'received/1/2', 'تأكيد «بعت للإدارة»: نفس الصفّ انستلم بلا حركة مكرّرة ' + e[:160])
reset(); r, e = call(base(approve=[], split=dict(id=C[2], pay=20, rest=10), stamp=[dict(id=C[2], amount=20)], paid_from='', moves=[]))
ok(r and sql("select string_agg(amount||':'||paid||':'||approved,',' order by amount) from invoice_commissions where amount in (20) or created_by='auto_split'")[0] == '10:false:true,20:true:true', 'تقسيم عمولة: ٢٠ مدفوعة و١٠ باقية ' + e[:160])
reset()
with cf.ThreadPoolExecutor(8) as x: R = list(x.map(lambda i: call(base(op='op-par-%05d' % i)), range(8)))
ok(sum(1 for r, _ in R if r) == 1 and snap() == '1/2/2/3/3', '٨ أدمنين بنفس اللحظة ⇐ واحد بس بينجح ' + snap())
reset()
with cf.ThreadPoolExecutor(8) as x: R = list(x.map(lambda i: call(base()), range(8)))
ok(all(r and r['ok'] for r, _ in R) and sum(1 for r, _ in R if not r['dup']) == 1 and snap() == '1/2/2/3/3', 'نفس الكبسة ٨ مرّات سوا ⇐ عمليّة وحدة ' + snap())
print(f'FAIL {F}' if F else f'ALL PASS ({P})'); sys.exit(1 if F else 0)
