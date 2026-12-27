/* (seq A1744 «الخطه … فيها اكثر من بند … انزلها مره واحده … ما في مكان للرفع … راجعها بقوه») — بمتصفّح حقيقي:
   ① خطّة فيها أكتر من بند ⇐ ملفّ واحد فيه كلّ بنودها ② زرّ «⬆️ ارفع النتيجة» ظاهر ③ رفع ZIP نتيجة ⇐ بيطلع تقرير الفحص وبتصير الحزمة «انرفعت» */
const H = require('./h.js'), fs = require('fs'), os = require('os'), path = require('path');
let pass = 0, fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
(async () => {
  const { browser, pg, errs, r404 } = await H.open('مركز_القيادة.html', { before: require('./cc_fixture.js').route, w: 390, h: 900, mobile: true, wait: 3000 });
  const bad = []; pg.on('response', r => { if (r.status() === 404) bad.push(r.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 90)); });
  await pg.evaluate(() => { window.GMTSandbox = Object.assign(window.GMTSandbox || {}, { active: true }); try { localStorage.removeItem('cc_pkgs'); } catch (e) {} location.hash = '#ext'; });
  await pg.waitForTimeout(2000);
  const up = await pg.$('#ccs [data-sup]');
  ok(!!up && await pg.evaluate(() => { const l = document.querySelector('#ccs [data-sup]').closest('label'); const r = l.getBoundingClientRect(); return r.width > 40 && r.height > 20; }), 'زرّ «⬆️ ارفع النتيجة» ظاهر بالموبايل');
  const row = await pg.evaluate(() => { const r = [...document.querySelectorAll('#ccs .ccs-row')].map(x => ({ c: x.dataset.code, n: +((x.querySelector('[data-sdl]') || {}).textContent || '').replace(/\D+/g, ' ').trim().split(' ')[0] || 0 })).filter(x => x.n > 1)[0]; return r; });
  ok(!!row, 'في خطّة فيها أكتر من بند: ' + JSON.stringify(row));
  /* مسار التنزيل الاحتياطي: الرابط فشل ⇐ ZIP بينزل متل قبل (مسار الرابط بـt_cc_link) */
  await pg.evaluate(() => { const of = window.fetch; window.fetch = function (u) { if (/gmt_cc_link_put/.test(String(u))) return Promise.reject(new Error('offline')); return of.apply(this, arguments); }; });
  const TD = fs.mkdtempSync(path.join(os.tmpdir(), 'ccu_'));
  const [d1] = await Promise.all([pg.waitForEvent('download', { timeout: 60000 }), pg.click('#ccs .ccs-row[data-code="' + row.c + '"] [data-sdl]')]);
  const f1 = path.join(TD, 'pkg.zip'); await d1.saveAs(f1);
  /* (seq A1746) بعد التنزيل: البطاقة الناطرة إلها زرّ رفع خاصّ + لوحة «📬 شو وصل للجلسات» موجودة */
  await pg.evaluate(() => CCX.simple(document.querySelector('#ccs'))); await pg.waitForTimeout(1500);
  ok(await pg.evaluate(c => !!document.querySelector('#ccs .ccs-row[data-code="' + c + '"] [data-sredl] ~ x, .ccs-row[data-code="' + c + '"] label [data-sup]'), row.c), 'البطاقة الناطرة فيها «⬆️ ارفع نتيجتها»');
  ok(await pg.evaluate(() => !!document.querySelector('#ccs [data-ccs-recv]')), 'لوحة «شو وصل للجلسات» موجودة');
  const py = (code, ...a) => require('child_process').execFileSync('python3', ['-I', '-c', code, ...a]).toString();
  const man = JSON.parse(py('import zipfile,sys;z=zipfile.ZipFile(sys.argv[1]);print([z.read(n).decode() for n in z.namelist() if n.endswith("manifest.json")][0])', f1));
  ok((man.items || []).length === row.n, 'الملفّ الواحد فيه كلّ بنود الخطّة (' + (man.items || []).length + ' من ' + row.n + ')');
  /* (seq A1753) رفعة موجودة بالصندوق لهالحزمة ⇐ البطاقة بتقول «✅ رفعتها وانحفظت» حتى لو الجهاز ما بيعرف (رفعها من جهاز تاني) */
  const pid = man.package;
  await pg.evaluate(id => { const of = window.fetch; window.fetch = function (u, o) { if (/gmt_cc_deliveries_status/.test(String(u))) return Promise.resolve(new Response(JSON.stringify([{ id: 99, package: id, file_name: 'GMT-DLV-X.zip', tool: 'X', uploaded_at: new Date().toISOString(), picked_at: null }]), { status: 200, headers: { 'Content-Type': 'application/json' } })); return of.apply(this, arguments); }; CCX.simple(document.querySelector('#ccs')); }, pid);
  await pg.waitForTimeout(2500);
  const done = await pg.evaluate(c => { const r = document.querySelector('#ccs .ccs-row[data-code="' + c + '"]'); return r ? { ok: !!r.querySelector('[data-sup-done]'), wait: !!r.querySelector('[data-sredl-was]') } : null; }, row.c);
  ok(done && done.ok && !done.wait, 'مرفوعة بالصندوق ⇐ «✅ رفعتها وانحفظت» بدل «ناطر نتيجته»: ' + JSON.stringify(done));
  await pg.evaluate(() => location.reload()); await pg.waitForTimeout(3500); await pg.evaluate(() => { window.GMTSandbox = Object.assign(window.GMTSandbox || {}, { active: true }); location.hash = '#ext'; }); await pg.waitForTimeout(2000);
  /* نتيجة: نفس manifest + ملفّ مسموح منسوخ من الحزمة مع سطر تعليق + الوثائق المطلوبة */
  const out = path.join(TD, 'result.zip');
  py(`import zipfile,sys,json
src=zipfile.ZipFile(sys.argv[1]); out=zipfile.ZipFile(sys.argv[2],'w')
names=src.namelist(); man=json.loads([src.read(n).decode() for n in names if n.endswith('manifest.json')][0])
f=(man.get('allowed_files') or [None])[0]
cand=[n for n in names if f and n.endswith('/'+f) or n==f]
body=src.read(cand[0]).decode() if cand else ''
out.writestr(f, body+'\\n/* t_cc_upload */\\n')
out.writestr('manifest.json', json.dumps(man,ensure_ascii=False))
for d in ['REPORT.md','CHANGES.md','PROGRESS.md','WORKLOG.md','PLAN.md']: out.writestr(d, '# '+d+'\\n'+('سطر تجريبي للاختبار. '*6))
out.close()`, f1, out);
  await pg.setInputFiles('#ccs [data-sup]', out);
  await pg.waitForTimeout(6000);
  const box = await pg.evaluate(() => (document.querySelector('#ccs [data-ccs-upbox]') || {}).innerText || '');
  ok(/الحزمة|manifest|قبول|مقبول|رفض|ملفّ/.test(box) && box.length > 40, 'الرفع بيطلع تقرير الفحص: ' + box.slice(0, 160).replace(/\n/g, ' · '));
  ok(!/ما في <code>manifest|ما في manifest/.test(box), 'الـmanifest انقرأ');
  const probeOnly = r404.every(u => /\?cc=\d+/.test(u));   /* (A1760) فحص وجود ملفّ مخطَّط (gmtMaybeMissing · ?cc=) — 404 متوقَّع مو عطل */
  const crit = errs.filter(e => /404|HTTP/.test(e) && !(probeOnly && /Failed to load resource/.test(e)));
  ok(!crit.length, 'بلا أخطاء 404 بالكونسول: ' + crit.slice(0, 2).join(' | ') + ' ' + r404.join(' , '));
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')');
  await browser.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
