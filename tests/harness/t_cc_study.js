/* (seq B1694 «كلاود العادي لمو كلاود كود ما شغلته يحط دراسه او يدرس / شغلته ينفذ فقط» · «نصف الشغل ممكن يكون لانماذج الخارجيه»
   · «والاشياء يلي بدها دراسه … راح نشتغل على دراستها كاولويه بحيث خلاص كل الجلسات … يشتغلوا من الخطط المدروسه مسبقا»)
   ١) بمتصفّح حقيقي: المركز بيبيّن «💻 جاهز للتنفيذ · 📝 ناطر دراسة بالجلسات» ⇐ الحزمة المنزّلة ما فيها ولا بند دراسة ولا ملفّ docs/studies
   ٢) دراسة الجلسة لمّا تصير «مراجَعة ✅» ⇐ مواصفات ⑦ (### <ID>a) بتنقرا كمواصفة تنفيذ (deleg_specs) — بنسخة مؤقّتة، بلا لمس المستودع */
const H = require('./h.js'), fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
let pass = 0, fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
(async () => {
  const D = require('./cc_fixture.js').data();
  let t = D.tools.find(x => x.items.some(i => i.delegable && i.spec && (i.spec.new || []).length) && x.items.some(i => i.study_queue)) || D.tools.find(x => x.items.some(i => i.delegable) && x.items.some(i => i.study_queue));
  /* ما في خطّة فيها الاتنين بالبيانات الحالية ⇒ منزرع نسخة بند دراسة بخطّة فيها جاهز (بيانات اختبار بس) */
  let planted = false; if (!t) { const q = D.tools.flatMap(x => x.items).find(i => i.study_queue) || { title: 'بند دراسة تجريبي', src: '', size: 'و', deps: '', status: 'pending', status_txt: '', refs: [], dependents: [], arm: 'باقي', y: 27, who: 'opus', study_queue: true, delegable: false }; t = D.tools.find(x => x.items.some(i => i.delegable && i.spec && (i.spec.new || []).length)) || D.tools.find(x => x.items.some(i => i.delegable));
    if (t && q) { t.items.push(Object.assign({}, q, { id: t.code + '-Z99', stage: false })); planted = true; } else t = undefined; }
  ok(!!t, 'في خطّة فيها بنود جاهزة وبنود ناطرة دراسة: ' + (t && t.code));
  const { browser, pg, errs } = await H.open('مركز_القيادة.html', { before: require('./cc_fixture.js').route, w: 390, h: 844, wait: 3000 });
  if (planted) { await pg.context().route('**/data/command_center.json*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(D) })); await pg.reload(); await pg.waitForTimeout(3000); }
  const r4 = []; pg.on('response', r => { if (r.status() >= 400 && !/supabase|rest\/v1/.test(r.url())) r4.push(r.status() + ' ' + decodeURIComponent(r.url()).slice(-70)); });   /* (B1702) ملفّ جديد ما بينطلب ⇐ بلا 404 */
  await pg.evaluate(() => { try { localStorage.removeItem('cc_pkgs'); } catch (e) {} location.hash = '#ext'; }); await pg.waitForTimeout(1500);
  const sel = `#ccs .ccs-row[data-code="${t.code}"]`;
  const kinds = await pg.textContent(sel + ' [data-ccs-kinds]').catch(() => '');
  const m = kinds.match(/(\d+) جاهز للتنفيذ ·\D*(\d+) ناطر دراسة بالجلسات/), nQ = t.items.filter(i => i.study_queue).length;
  ok(m && +m[2] === nQ, 'الشارة: ' + kinds.trim() + ' (طابور ' + nQ + ')');
  const TD = fs.mkdtempSync(path.join(os.tmpdir(), 'ccst_'));
  const [d] = await Promise.all([pg.waitForEvent('download', { timeout: 40000 }), pg.click(sel + ' [data-sdl]')]);
  const kz = path.join(TD, 'kit.zip'); await d.saveAs(kz);
  fs.writeFileSync(path.join(TD, 'rd.py'), `import zipfile,json,sys
k=zipfile.ZipFile(sys.argv[1]);N=k.namelist();man=json.loads(k.read([n for n in N if n.endswith('manifest.json')][0]))
start=k.read([n for n in N if n.endswith('00_ابدأ_هون.md')][0]).decode()
print(json.dumps({'items':man['items'],'st':[f for f in man['allowed_files'] if f.startswith('docs/studies/')],'only':'التنفيذ بس' in start}))`);
  const K = JSON.parse(cp.execFileSync('python3', ['-I', path.join(TD, 'rd.py'), kz]).toString());
  const Q = new Set(t.items.filter(i => i.study_queue).map(i => i.id));
  ok(m && K.items.length === +m[1] && !K.items.some(i => Q.has(i)) && !K.st.some(f => [...Q].some(i => f.endsWith('/' + i + '.md'))), 'الحزمة = ' + K.items.length + ' بند تنفيذ · ولا بند دراسة ولا ملفّ docs/studies');
  ok(K.only, '00_ابدأ_هون: «شغلتك التنفيذ بس» — اللي بدّه تصميم بيوقف ويكتب بـREPORT.md');
  ok(!r4.length, 'التنزيل بلا 404 (الملفّ الجديد ما بينطلب): ' + JSON.stringify(r4.slice(0, 3)));
  ok(/man\.fingerprints && !man\.fingerprints\[k\]/.test(fs.readFileSync(path.join(ROOT, 'gmt-cc-ext.js'), 'utf8')), 'مراجعة التسليم: ملفّ جديد بلا بصمة ما بينطلب من الموقع (404 · B1705)');
  const je = errs.filter(e => !/Failed to load resource/.test(e)); ok(!je.length, 'بلا أخطاء JS: ' + JSON.stringify(je.slice(0, 3)));
  await browser.close();
  /* ٢) دراسة مراجَعة ⇐ مواصفة تنفيذ */
  const id = [...Q][0], R2 = fs.mkdtempSync(path.join(os.tmpdir(), 'ccsr_'));
  fs.mkdirSync(path.join(R2, 'docs/studies'), { recursive: true });
  const spec = (st, x) => `# ${x}\n\n> الحالة: ${st}\n\n## ⑦ مواصفات المراحل\n\n### ${x}a\n- العنوان: مرحلة تجريبية\n- الملفّات: index.html\n- الخطوات: خطوة\n- القبول: قبول\n`;
  fs.writeFileSync(path.join(R2, 'docs/studies', id + '.md'), spec('⏳ ناطرة دراسة', id));
  fs.writeFileSync(path.join(R2, 'docs/studies', 'ZZZ-D99.md'), spec('مراجَعة ✅', 'ZZZ-D99'));
  fs.writeFileSync(path.join(TD, 'sp.py'), `import sys,json;sys.path.insert(0,sys.argv[1]);import cc_build as c
c.ROOT=sys.argv[2];c._SPECS=None;S=c.deleg_specs();print(json.dumps({'rev':'ZZZ-D99a' in S,'pend':sys.argv[3]+'a' in S,'f':(S.get('ZZZ-D99a') or {}).get('files')}))`);
  const S = JSON.parse(cp.execFileSync('python3', ['-I', path.join(TD, 'sp.py'), path.join(ROOT, 'tools'), R2, id]).toString());
  ok(S.rev && !S.pend && JSON.stringify(S.f) === '["index.html"]', 'دراسة «مراجَعة ✅» بتصير مواصفة تنفيذ · والناطرة لأ: ' + JSON.stringify(S));
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
