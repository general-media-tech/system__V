#!/usr/bin/env python3
"""(A1858 · «أي شيء بحطه بالمحادثة يرتفع فوراً») يرفع كلّ صور المالك المرفقة بالجلسة إلى التخزين الخاصّ owner-archive/media/uploads.
الاستعمال: python3 tools/owner_media_sync.py [index.md]   — آمن لإعادة التشغيل (ما بيكرّر)، بيضغط فوق 2.5MB، المفتاح العامّ من gmt-config.js.
أوّل خطوة بكلّ دور فيه صورة. الأرشفة بلا نشر.
(seq 2777) الأساس صار المستودع الخاصّ gmt-archive (نسخته جنب هالمستودع أو GMT_ARCHIVE_REPO): الأصل بلا ضغط + commit + push. التخزين بس إذا المستودع مو موجود.
"""
import json,re,os,io,sys,glob,datetime,subprocess,urllib.request,urllib.error
from PIL import Image
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UP=sorted(glob.glob('/root/.claude/uploads/*/'),key=os.path.getmtime)
U=UP[-1] if UP else ''
SID=os.path.basename(U.rstrip('/'))
J=glob.glob('/root/.claude/projects/*/%s.jsonl'%SID)[0] if UP else ''
cfg=open(os.path.join(ROOT,'gmt-config.js'),encoding='utf-8').read()
m=re.search(r"(eyJ[\w-]+\.[\w-]+\.[\w-]+)",cfg); K=m.group(1)
BASE='https://ysawzwtmodkqqbqoiojj.supabase.co/storage/v1/object/owner-archive/'
REPO=os.environ.get('GMT_ARCHIVE_REPO') or os.path.join(os.path.dirname(ROOT),'gmt-archive')
REPO=REPO if os.path.isdir(os.path.join(REPO,'.git')) else ''
if not REPO: print('⚠️ المستودع الخاصّ gmt-archive مو منسوخ جنب المشروع ⇐ عم ارفع للتخزين (انسخه: add_repo amre-dev/gmt-archive)')
msgs=[]
for line in open(J,encoding='utf-8'):
    if '"type":"image"' not in line: continue
    d=json.loads(line)
    if d.get('type')!='user' or not isinstance(d['message']['content'],list): continue
    c=d['message']['content']
    if not any(x.get('type')=='image' for x in c): continue
    t=' '.join(x.get('text','') for x in c if x.get('type')=='text')
    msgs.append((datetime.datetime.fromisoformat(d['timestamp'].replace('Z','+00:00')).timestamp(),re.sub(r'\s+',' ',t)[:100]))
files=sorted([f for f in os.listdir(U) if re.search(r'\.(png|jpe?g|webp|gif)$',f)],key=lambda f:os.path.getmtime(U+f))
idx=[];ok=0;skip=0
for f in files:
    mt=os.path.getmtime(U+f); near=min(msgs,key=lambda x:abs(x[0]-mt)) if msgs else (0,'')
    ds=datetime.datetime.fromtimestamp(mt,datetime.timezone.utc).strftime('%Y-%m-%d_%H%M')
    ext=os.path.splitext(f)[1].lower(); im=Image.open(U+f); raw=open(U+f,'rb').read()
    if not REPO and (len(raw)>2.5*1024*1024 or ext=='.gif'):
        im=im.convert('RGB'); q=85
        while True:
            b=io.BytesIO(); im.save(b,'JPEG',quality=q); raw=b.getvalue()
            if len(raw)<2.5*1024*1024 or q<40: break
            q-=10
            if q<60: im=im.resize((int(im.width*.75),int(im.height*.75)))
        ext='.jpg'
    key='media/uploads/%s_%s%s'%(ds,f.split('-')[0],ext)
    if REPO:
        dst=os.path.join(REPO,'storage','owner-archive',key)
        if os.path.exists(dst): skip+=1; st='موجود'
        else: os.makedirs(os.path.dirname(dst),exist_ok=True); open(dst,'wb').write(raw); ok+=1; st='OK'
        idx.append('- `%s` · %d KB · %s · قرب رسالة: «%s»'%(key,len(raw)//1024,st,near[1])); continue
    ct={'.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp'}[ext]
    req=urllib.request.Request(BASE+key,data=raw,method='POST',headers={'apikey':K,'Authorization':'Bearer '+K,'Content-Type':ct})
    try:
        urllib.request.urlopen(req,timeout=120); ok+=1; st='OK'
    except urllib.error.HTTPError as e:
        b=e.read().decode('utf-8','replace')
        if 'Duplicate' in b or 'already exists' in b: skip+=1; st='موجود'
        else: st='ERR %s %s'%(e.code,b[:100]); print(f,st)
    idx.append('- `%s` · %d KB · %s · قرب رسالة: «%s»'%(key,len(raw)//1024,st,near[1]))
idxp=sys.argv[1] if len(sys.argv)>1 else None
if idxp: open(idxp,'w',encoding='utf-8').write('\n'.join(idx))
if REPO and ok:
    g=lambda *a: subprocess.run(['git','-C',REPO]+list(a),capture_output=True,text=True)
    g('add','storage/owner-archive/media/uploads'); g('commit','-qm','وسائط المالك: %d ملفّ'%ok,'--','storage/owner-archive/media/uploads')
    for _ in range(4):
        g('pull','-q','--rebase','--autostash'); r=g('push','-q','origin','HEAD:main')
        if r.returncode==0: break
    print('🔒 بالمستودع الخاصّ' if r.returncode==0 else '⚠️ انحفظت هون بس push ما زبط: '+r.stderr[-150:])
print('uploaded',ok,'dup',skip,'of',len(files))
if ok: print('⚠️ (C2615 · P74) الأرشيف للكتابة بس — إذا بالصورة أرقام (سيريال · IMEI · تتبّع · فاتورة) اكتبها هلّق بجدولها الخاصّ (gmt_serials …)، بعدين ما حدا بيقدر يقراها')
