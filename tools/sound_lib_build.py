#!/usr/bin/env python3
"""(A1859 · «مكتبة أصوات كاملة») يبني sounds/catalog.json من ملفّات sounds/<حزمة>/*.mp3 (المدّة بـffprobe).
الحزم كلّها CC0 (انظر sounds/LICENSES.md). الاستعمال: python3 tools/sound_lib_build.py"""
import json, os, re, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = os.path.join(ROOT, 'sounds')
PACKS = {'interface': 'Kenney · Interface Sounds', 'ui51': 'Kenney · UI (نقرات ومفاتيح)', 'casino': 'Kenney · Casino (ورق · رقائق · نرد)',
         'digital': 'Kenney · Digital', 'jingles': 'Kenney · نغمات قصيرة', 'coins': 'WobbleBoxx · عملات وترقية', 'uisounds': 'HaelDB · UI',
         'swishes': 'artisticdude · Swishes', 'extra': 'متفرّقات CC0 (بوق · جرس باب · شراء)'}
def dur(p):
    try: return int(float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], text=True).strip()) * 1000)
    except Exception: return 0
items = []
for pk in sorted(PACKS):
    d = os.path.join(S, pk)
    if not os.path.isdir(d): continue
    for f in sorted(os.listdir(d)):
        if not f.endswith('.mp3'): continue
        n = f[:-4]; g = re.sub(r'[-_\d]+$', '', n) or 'misc'
        if pk == 'jingles': g = re.sub(r'_hit\d+$', '', n)
        if pk == 'uisounds' and n.startswith('_'): n_disp = 'ui_' + n[1:]; g = 'ui'
        else: n_disp = n
        p = os.path.join(d, f)
        items.append({'id': pk + '/' + n, 'pack': pk, 'file': pk + '/' + f, 'name': n_disp, 'group': g, 'ms': dur(p), 'bytes': os.path.getsize(p)})
json.dump({'v': 1, 'license': 'CC0', 'packs': PACKS, 'count': len(items), 'items': items}, open(os.path.join(S, 'catalog.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(items), 'sounds', sum(i['bytes'] for i in items) // 1024, 'KB')
