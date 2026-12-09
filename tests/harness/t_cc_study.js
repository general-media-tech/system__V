/* (seq B1693 «اهم شيء هلا خلص لي من موضوع الانظمه الاخرى والموديلات الاخرى … قد ما بتحسن اعطيها شغل») — بمتصفّح حقيقي:
   خطّة فيها 💻 كود + 📝 دراسة ⇐ التنزيل ⇐ الحزمة فيها هيكل الدراسة بـfiles/docs/studies/ (بعد بنود الكود) + START بيشرح النوعين
   ⇐ تسليم بيعبّي الدراسة ⇐ cc_review_delivery بيقبل ويدمج ملفّ الدراسة بس */
const H = require('./h.js'), fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
let pass = 0, fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
(async () => {
  const { browser, pg, errs } = await H.open('مركز_القيادة.html', { w: 390, h: 844, wait: 3000 });
  await pg.evaluate(() => { try { localStorage.removeItem('cc_pkgs'); } catch (e) {} location.hash = '#ext'; }); await pg.waitForTimeout(1500);
  const code = 'PUR', sel = `#ccs .ccs-row[data-code="${code}"]`;
  const kinds = await pg.textContent(sel + ' [data-ccs-kinds]').catch(() => '');
  const m = kinds.match(/(\d+) كود ·\s*\S*\s*(\d+) دراسة/);
  ok(m && +m[2] > 0, 'خطّة المشتريات بتبيّن النوعين: ' + kinds.trim());
  const TD = fs.mkdtempSync(path.join(os.tmpdir(), 'ccst_'));
  const [d] = await Promise.all([pg.waitForEvent('download', { timeout: 40000 }), pg.click(sel + ' [data-sdl]')]);
  const kz = path.join(TD, 'kit.zip'); await d.saveAs(kz);
  const py = `import zipfile,json,sys
k=zipfile.ZipFile(sys.argv[1]);N=k.namelist();man=json.loads(k.read([n for n in N if n.endswith('manifest.json')][0]))
st=[f for f in man['allowed_files'] if f.startswith('docs/studies/')]
plan=k.read([n for n in N if n.endswith('PLAN.md')][0]).decode();start=k.read([n for n in N if n.endswith('00_ابدأ_هون.md')][0]).decode()
f=st[0];src=[n for n in N if n.endswith('files/'+f)][0];t=k.read(src).decode()
first_study=plan.find('📝 دراسة:');last_code=max([plan.find('### '+str(i+1)+') '+x+' ') for i,x in enumerate(man['items']) if 'docs/studies/'+x+'.md' not in st]+[-1])
t=t.replace('## ① الطلب حرفياً','## ① الطلب حرفياً\\n\\n«نصّ تجريبي»').replace('## ② الموجود اليوم (ملفّ:سطر)','## ② الموجود اليوم (ملفّ:سطر)\\n\\n- purchase.html: openEdit')
man['done']=True;man['changed_files']=[f]
o=zipfile.ZipFile(sys.argv[2],'w');o.writestr('DELIVERY/files/'+f,t);o.writestr('DELIVERY/manifest.json',json.dumps(man,ensure_ascii=False))
W='خطوة ١: عبّيت ملفّ الدراسة بس بلا ما ألمس كود · قريت reference/ · البرومبت: رسالة البداية حرفياً من START.md'
[o.writestr('DELIVERY/'+x,W) for x in ('CHANGES.md','REPORT.md','WORKLOG.md')];o.close()
print(json.dumps({'n':len(st),'file':f,'skel':'## ⑦ مواصفات المراحل' in t,'in_zip':True,'order':first_study>last_code,'start':'📝 بند دراسة' in start,'code_files':[x for x in man['allowed_files'] if not x.startswith('docs/studies/')][:3]}))`;
  fs.writeFileSync(path.join(TD, 'mk.py'), py);
  const dz = path.join(TD, 'DELIVERY.zip'), I = JSON.parse(cp.execFileSync('python3', ['-I', path.join(TD, 'mk.py'), kz, dz]).toString());
  ok(I.n === +m[2] && I.skel, 'الحزمة فيها هيكل كلّ دراسة (' + I.n + ') بأقسامه ①–⑨ بـfiles/docs/studies/');
  ok(I.order && I.start, 'بنود الكود أوّل والدراسات بعدها · و00_ابدأ_هون بيشرح «📝 بند دراسة … بلا ما تلمس كود»');
  let rv; try { rv = cp.execFileSync('python3', [path.join(ROOT, 'tools', 'cc_review_delivery.py'), '--no-record', '--zip', dz]).toString(); } catch (e) { rv = e.stdout.toString(); }
  const R = JSON.parse(rv);
  ok(/^Accepted/.test(R.decision) && R.merged.includes(I.file) && !R.rejected.length, 'تسليم الدراسة بينقبل وبيندمج: ' + R.decision + ' (' + I.file + ')');
  const merged = fs.readFileSync(path.join(R.out_dir, I.file), 'utf8');
  ok(/«نصّ تجريبي»/.test(merged) && /## ⑨ المخاطر/.test(merged), 'الملفّ المدموج فيه شغل النموذج + الهيكل كامل');
  const je = errs.filter(e => !/Failed to load resource/.test(e)); ok(!je.length, 'بلا أخطاء JS: ' + JSON.stringify(je.slice(0, 3)));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
