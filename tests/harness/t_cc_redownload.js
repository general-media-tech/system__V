/* (seq B1689 «لما عم نزل الملف ما فيني ارجع انزله مره ثانيه … ممكن اضيع النسخه») — بمتصفّح حقيقي:
   نزّل خطّة ⇐ بيطلع «⬇️ نزّل نفس الملف مرّة تانية» ⇐ بينزل نفس الملف بالضبط (نفس الحجم والاسم) · وبعد مسح نسخة الجهاز ⇐ بينبني بنفس رقم الحزمة */
process.env.LC_ALL = 'C.UTF-8';   // بلا هيك كروميوم بيسمّي الملف العربي «download»
const H = require('./h.js'), fs = require('fs'), os = require('os'), path = require('path');
let pass = 0, fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
(async () => {
  const { browser, pg, errs } = await H.open('مركز_القيادة.html', { before: require('./cc_fixture.js').route, w: 1366, h: 900, mobile: false, wait: 3000 });
  await pg.evaluate(() => { try { localStorage.removeItem('cc_pkgs'); } catch (e) {} location.hash = '#ext'; }); await pg.waitForTimeout(1500);
  const row = await pg.evaluate(() => { const r = [...document.querySelectorAll('#ccs .ccs-row')].find(x => x.querySelector('[data-sdl]')); return r && r.dataset.code; });
  ok(!!row, 'في خطّة جاهزة للتنزيل: ' + row);
  const sel = `#ccs .ccs-row[data-code="${row}"]`, TD = fs.mkdtempSync(path.join(os.tmpdir(), 'ccr_'));
  const [d1] = await Promise.all([pg.waitForEvent('download', { timeout: 30000 }), pg.click(sel + ' [data-sdl]')]);
  const f1 = path.join(TD, '1.zip'); await d1.saveAs(f1); await pg.waitForTimeout(1500);
  ok(await pg.isVisible(sel + ' [data-sredl]') && /تنزيل مرّة أخرى/.test(await pg.textContent(sel + ' [data-sredl]')) && /نزّلتها قبل/.test(await pg.textContent(sel + ' [data-sredl-was]')), 'بعد التنزيل: «📥 نزّلتها قبل» + «⬇️ تنزيل مرّة أخرى» (B1690)');
  const [d2] = await Promise.all([pg.waitForEvent('download', { timeout: 30000 }), pg.click(sel + ' [data-sredl]')]);
  const f2 = path.join(TD, '2.zip'); await d2.saveAs(f2); await pg.waitForTimeout(2500);
  ok(d2.suggestedFilename() === d1.suggestedFilename() && fs.readFileSync(f1).equals(fs.readFileSync(f2)), 'نزل نفس الملف بالضبط (' + d1.suggestedFilename() + ')');
  ok(/^حزمة_[\u0621-\u064A].*_\d{4}_\d{4}-\d{2}-\d{2}\.zip$/.test(d1.suggestedFilename()), 'اسم الملف بالعربي مع اسم الخطّة (seq 2297): ' + d1.suggestedFilename());
  await pg.evaluate(() => new Promise(ok => { const r = indexedDB.deleteDatabase('gmt_cc_zips'); r.onsuccess = r.onerror = r.onblocked = () => ok(); }));
  await pg.waitForTimeout(300);
  const [d3] = await Promise.all([pg.waitForEvent('download', { timeout: 40000 }), pg.click(sel + ' [data-sredl]')]);
  const f3 = path.join(TD, '3.zip'); await d3.saveAs(f3);
  const id = s => (JSON.parse(require('child_process').execFileSync('python3', ['-I', '-c', 'import zipfile,sys;z=zipfile.ZipFile(sys.argv[1]);print([z.read(n).decode() for n in z.namelist() if n.endswith("manifest.json")][0])', s]).toString()).package);
  ok(id(f3) === id(f1), 'بلا نسخة بالجهاز ⇐ انبنى بنفس رقم الحزمة (' + id(f3) + ')'); await pg.waitForTimeout(2500);
  ok(/3 مرّات/.test(await pg.textContent(sel + ' [data-sredl-was]')), 'بيعدّ كم مرّة نزلت: ' + (await pg.textContent(sel + ' [data-sredl-was]')));
  ok(await pg.evaluate(() => Object.values(JSON.parse(localStorage.getItem('cc_pkgs') || '{}')).length === 1), 'ما انعملت حزمة جديدة — نفس الحزمة');
  /* (seq 2297) حزم 22/12 يلي ضاعت بترجع «جاهزة» مرّة وحدة — إلا حزمة الطباعة 0072، والأقدم ما بينلمس */
  const rel = await pg.evaluate(() => { const O = JSON.parse(localStorage.getItem('cc_pkgs')), k = Object.keys(O)[0], b = O[k], mk = (n, dl) => { const i = 'GMT-PKG-0' + n; O[i] = Object.assign({}, b, { id: i, created: dl, downloaded: dl, deliveries: [], state: 'external' }); return i; };
    const a = mk('973-P-CAT-x', '2026-12-22T09:10:00Z'), c = mk('072-P-PRT-x', '2026-12-22T08:55:00Z'), d = mk('974-P-LNS-x', '2026-12-18T08:55:00Z'); localStorage.setItem('cc_pkgs', JSON.stringify(O)); localStorage.removeItem('cc_lost_2297');
    CCX.simple(document.querySelector('#ccs')); let P = JSON.parse(localStorage.getItem('cc_pkgs')); const r = [a, c, d].map(i => P[i].state); P[a].state = 'external'; localStorage.setItem('cc_pkgs', JSON.stringify(P)); CCX.simple(document.querySelector('#ccs')); return r.concat(JSON.parse(localStorage.getItem('cc_pkgs'))[a].state).join(); });
  ok(rel === 'superseded,external,external,external', 'اللي ضاعت رجعت جاهزة · الطباعة 0072 والأقدم بقيوا · وما بتنعاد مرّة تانية (' + rel + ')');
  const je = errs.filter(e => !/Failed to load resource/.test(e)); ok(!je.length, 'بلا أخطاء JS: ' + JSON.stringify(je.slice(0, 3)));
  await browser.close();
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
