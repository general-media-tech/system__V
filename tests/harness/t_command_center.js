// seq B1587 — «مركز قيادة المشروع»: (١) المولّد بيقرا مصادر الحقيقة (لا أرقام باليد) · (٢) الصفحة بتفتح بكلّ تبويب بلا أخطاء
// ولا تمرير أفقي (هاتف + لابتوب) · (٣) الرسائل بنصّها الحرفي بتنفتح من الأرشيف · (٤) فشل التحميل ≠ فاضي (رسالة + إعادة محاولة)
// · (٥) التبويب بالرابط (#) ⇒ زرّ الرجوع بيرجع للتبويب السابق.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const H = require('./h.js');
const ROOT = path.join(__dirname, '..', '..');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };

cp.execFileSync('python3', [path.join(ROOT, 'tools', 'cc_build.py')], { stdio: 'inherit' });
const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'command_center.json'), 'utf8'));
const M = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'command_center_messages.json'), 'utf8')).messages;
ok(D.tools.length >= 20 && D.tools.every(t => t.code && t.items.length), '(١) كلّ أداة من «حسب الأداة» إلها بنود: ' + D.tools.length);
ok(D.tools.every(t => t.session === 'A' || t.session === 'B'), '(١ب) كلّ أداة إلها جلسة من جدول التقسيم');
const W = D.tools.reduce((a, t) => a + t.weight, 0), Dn = D.tools.reduce((a, t) => a + t.done_weight, 0);
ok(Math.abs(D.kpi.overall_progress - Math.round(1000 * Dn / W) / 10) < 0.11, '(١ج) النسبة العامة موزونة = ' + D.kpi.overall_progress + '%');
ok(D.tools.every(t => t.items.every(i => i.status !== 'cancelled' || true)) && D.kpi.items === D.tools.reduce((a, t) => a + t.items.length, 0), '(١د) عدد البنود = مجموع بنود الأدوات');
ok(M.length > 1000 && M.some(m => m.seq === '1588'), '(١هـ) الأرشيف الحرفي محمّل لحدّ آخر رسالة (seq 1588): ' + M.length);
ok(D.releases.length > 100 && D.releases[0].v >= D.releases[1].v, '(١و) الإصدارات من «شو الجديد» الأحدث فوق');
ok(D.sessions.A && D.sessions.B, '(١ز) نشاط الجلستين من git');
ok(Object.keys(D.meta.method).length >= 5, '(١ح) طريقة الحساب مكتوبة');
const src = fs.readFileSync(path.join(ROOT, 'مركز_القيادة.html'), 'utf8');
// م٢–م٥ (seq B1594)
ok(D.relations && D.relations.edges > 50 && D.relations.blockers.length && D.relations.blockers.every(b => b.total >= b.direct && b.waiting.length), '(م٢) خريطة العلاقات: ' + (D.relations || {}).edges + ' علاقة · مين ناطر مين');
const allIds = new Set(D.tools.flatMap(t => t.items.map(i => i.id)));
ok(D.tools.every(t => t.items.every(i => (i.refs || []).every(r => allIds.has(r)) && (i.dependents || []).every(r => allIds.has(r)))), '(م٢ب) كلّ علاقة بتشير لبند موجود');
ok(D.msg_links && D.msg_links.requests_linked > 50 && M.some(m => (m.items || []).length), '(م٣) ربط الرسالة بالبند: ' + (D.msg_links || {}).requests_linked);
ok(Array.isArray(D.repeats) && D.repeats.every(c => c.n >= 2 && c.msgs.length === Math.min(c.n, 8)), '(م٣ب) الطلبات المتكرّرة مجمّعة: ' + (D.repeats || []).length);
ok(D.weekly && D.weekly.baseline && typeof D.weekly.overall_before === 'number' && Array.isArray(D.weekly.done), '(م٤) الأسبوع من السجلّ (الخطّة قبل ٧ أيّام بـgit)');
{ // م٥: الاستلام بيرفض الملفّ الممنوع وبيدمج المسموح ثلاثياً
  const os = require('os'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'ccd_')), Hd = cp.execFileSync('git', ['-C', ROOT, 'rev-parse', '--short', 'HEAD']).toString().trim();
  fs.mkdirSync(path.join(T, 'd'));
  fs.writeFileSync(path.join(T, 'm.json'), JSON.stringify({ baseline_commit: Hd, allowed_files: ['gmt-syserr.js'] }));
  fs.writeFileSync(path.join(T, 'd', 'gmt-syserr.js'), '// arm\n' + cp.execFileSync('git', ['-C', ROOT, 'show', Hd + ':gmt-syserr.js']).toString());
  fs.writeFileSync(path.join(T, 'd', 'sw.js'), 'x');
  let out; try { out = cp.execFileSync('python3', [path.join(ROOT, 'tools', 'cc_review_delivery.py'), '--manifest', path.join(T, 'm.json'), path.join(T, 'd')]).toString(); } catch (e) { out = e.stdout.toString(); }
  const r = JSON.parse(out);
  ok(r.merged.includes('gmt-syserr.js') && r.rejected.includes('sw.js') && !/^قبول/.test(r.verdict), '(م٥) الاستلام: دمج ثلاثي للمسموح · رفض الممنوع · ما في قبول مع ملفّ مرفوض');
}
// م٦ (seq B1595)
ok(D.msg_links.requests_linked_any > 1000, '(م٦) ربط الرسالة بالتنفيذ (بند أو مهمّة): ' + D.msg_links.requests_linked_any + ' من ' + D.msg_links.requests);
{ const L = D.workstreams.lanes, fs2 = L.map(l => new Set(l.files));
  ok(L.length >= 2 && L.length <= 4 && L.every((l, i) => L.every((m, j) => i === j || !l.files.some(f => fs2[j].has(f)))), '(م٦ب) ' + L.length + ' مسارات بالتوازي بلا ملفّ مشترك');
  ok(L.every(l => l.packages.length && l.packages.every(p => allIds.has(p.id))), '(م٦ج) كلّ مسار إله تسلسل حزم من بنود موجودة');
  const R = D.readiness; ok(D.tools.every(t => R[t.code] && Array.isArray(R[t.code].why)) && Object.values(R).every(r => r.ready.every(i => r.deleg.includes(i) || r.session.includes(i))), '(م٦د) جاهزية كلّ خطّة: جاهز = لذراع + للجلسة');
  ok(D.session_state.A && D.session_state.B && D.session_state.B.last_commit && /b\d+/.test((D.session_state.B.last_release || {}).batch || ''), '(م٦هـ) حالة الاستئناف لكلّ جلسة (آخر commit · آخر نشر)');
  ok(Object.keys(D.fingerprints).length > 20 && Object.values(D.fingerprints).every(h => /^[0-9a-f]{12}$/.test(h)), '(م٦و) بصمات ملفّات الأساس'); }
ok(!/gmt_owner_log/.test(src.replace(/<!--[\s\S]*?-->/g, '')), '(١ط) الصفحة ما بتقرا القاعدة مباشرة — من الأرشيف المنشور بس');

(async () => {
  for (const w of [390, 1366]) {
    console.log('— ' + w);
    await H.seed();
    const { browser, pg, errs } = await H.open('مركز_القيادة.html', { w, h: 860, mobile: w < 800, wait: 3000 });
    for (const tab of ['home', 'ready', 'intake', 'errors', 'rel', 'week', 'plans', 'msgs', 'sessions', 'journey', 'tasks', 'lessons', 'add', 'export']) {
      await pg.evaluate(t => { location.hash = '#' + t; }, tab); await pg.waitForTimeout(tab === 'msgs' || tab === 'errors' ? 2500 : 500);
      const r = await pg.evaluate(() => ({ len: document.querySelector('#cc-main').innerText.length, hs: document.documentElement.scrollWidth > innerWidth + 2,
        sel: (document.querySelector('.tab[aria-selected=true]') || {}).dataset }));
      ok(r.len > 80 && !r.hs && r.sel && r.sel.tab === tab, '(٢) تبويب ' + tab + ' مرسوم بلا تمرير أفقي (' + r.len + ')');
    }
    await pg.evaluate(() => { location.hash = '#msgs'; }); await pg.waitForTimeout(2000);
    await pg.fill('#mq', 'ادرجهم'); await pg.waitForTimeout(300);
    await pg.click('#ml .li.click'); await pg.waitForTimeout(1500);
    ok((await pg.evaluate(() => (document.querySelector('#ml .full') || {}).textContent || '')) === 'ادرجهم لو مو امنة عادي احسن ما تستهاك توكينز', '(٣) الرسالة بنصّها الحرفي الكامل');
    await pg.evaluate(() => { location.hash = '#plans'; }); await pg.waitForTimeout(400);
    await pg.fill('#pq', 'PUR-F12'); await pg.waitForTimeout(300);
    ok(await pg.evaluate(() => /PUR-F12/.test(document.querySelector('#pl').innerText) && document.querySelectorAll('#pl details[open]').length >= 1), '(٢ب) بحث البنود بالمعرّف');
    await pg.fill('#pq', ''); await pg.selectOption('#pst', 'deleg'); await pg.waitForTimeout(300);
    await pg.evaluate(() => { document.querySelectorAll('#pl details').forEach(d => { d.open = true; }); });
    await pg.click('#pl [data-pkg]'); await pg.waitForTimeout(300);
    const pk = await pg.evaluate(() => (document.querySelector('#pl .pkg .full') || {}).textContent || '');
    ok(/Golden Baseline/.test(pk) && /raw\.githubusercontent\.com\/general-media-tech\/system__V\/[0-9a-f]{7,}\//.test(pk) && /"baseline_commit"/.test(pk) && /ممنوع/.test(pk) && !/\+9[0-9]{8,}/.test(pk), '(م٥ب) حزمة الذراع: أساس commit + روابط + manifest + المسموح/الممنوع · بلا أرقام زبائن');
    await pg.selectOption('#pst', ''); await pg.fill('#pq', '');
    await pg.evaluate(() => { location.hash = '#rel'; }); await pg.waitForTimeout(400);
    const b0 = await pg.evaluate(() => document.querySelector('#cc-main [data-q]').dataset.q);
    await pg.fill('#rq', b0); await pg.waitForTimeout(300);
    ok(await pg.evaluate(() => /إذا تغيّر، بيتأثّر/.test(document.querySelector('#rr').innerText) && document.querySelectorAll('#rr li').length >= 1), '(م٢ج) أثر التغيير لبند ' + b0);
    // م٦: المسار ⇐ «سلّمت» بيطلّع الحزمة الجاية
    await pg.evaluate(() => { try { localStorage.removeItem('cc_ws_done'); } catch (e) {} location.hash = '#ready'; }); await pg.waitForTimeout(500);
    const c1 = await pg.evaluate(() => (document.querySelector('.lane .pk li.cur [data-q]') || {}).textContent);
    await pg.click('.lane .pk li.cur [data-wdone]'); await pg.waitForTimeout(300);
    const c2 = await pg.evaluate(() => (document.querySelector('.lane .pk li.cur [data-q]') || {}).textContent);
    ok(c1 && c2 && c1 !== c2, '(م٦ز) «سلّمت» ⇐ الحزمة الجاية بالمسار: ' + c1 + ' ⇐ ' + c2);
    ok(await pg.evaluate(() => /ليش ما خلصت/.test(document.querySelector('#rdbox').innerText)), '(م٦ح) جاهزية خطّة + «ليش ما خلصت»');
    // م٦: الاستلام — ممنوع ⇐ مرفوض · نظيف ⇐ قبول مبدئي
    const man = { package: 'T', item: D.workstreams.lanes[0].packages[0].id, workstream: 'WS-A', baseline_commit: D.meta.head, allowed_files: ['gmt-syserr.js'], fingerprints: { 'gmt-syserr.js': D.fingerprints['gmt-syserr.js'] || '' } };
    const cur = fs.readFileSync(path.join(ROOT, 'gmt-syserr.js'), 'utf8');
    const up = async files => { await pg.evaluate(() => { location.hash = '#intake'; }); await pg.waitForTimeout(400);
      await pg.setInputFiles('#infile', files.map(([name, t]) => ({ name, mimeType: 'text/plain', buffer: Buffer.from(t) }))); await pg.waitForTimeout(1500);
      return pg.evaluate(() => (document.querySelector('#inrep') || {}).innerText || ''); };
    let r1 = await up([['manifest.json', JSON.stringify(man)], ['gmt-syserr.js', '// arm\n' + cur], ['sw.js', 'x']]);
    ok(/Rejected/.test(r1) && /ممنوع/.test(r1), '(م٦ط) الاستلام: ملفّ ممنوع ⇐ مرفوض');
    let r2 = await up([['manifest.json', JSON.stringify(man)], ['gmt-syserr.js', '// arm\n' + cur], ['CHANGES.md', 'x']]);
    ok(/Accepted/.test(r2) && !/Rejected/.test(r2), '(م٦ي) الاستلام: تعديل نظيف بالمسموح ⇐ قبول مبدئي');
    let r3 = await up([['manifest.json', JSON.stringify(man)], ['gmt-syserr.js', cur.replace(/function group\(/, 'function grp(')]]);
    ok(/architecture/.test(r3) && /group\(\)/.test(r3), '(م٦ك) الاستلام: دالّة انحذفت ⇐ مراجعة الجلسة');
    await pg.evaluate(() => { location.hash = '#sessions'; }); await pg.waitForTimeout(400);
    ok(await pg.evaluate(() => document.querySelectorAll('[data-resume]').length === 2 && /وين وقفت/.test(document.querySelector('#cc-main').innerText)), '(م٦ل) بطاقة الاستئناف للجلستين');
    await pg.evaluate(() => { location.hash = '#msgs'; }); await pg.waitForTimeout(1500);
    await pg.evaluate(() => { location.hash = '#plans'; }); await pg.waitForTimeout(400);
    await pg.goBack(); await pg.waitForTimeout(600);
    ok(await pg.evaluate(() => location.hash === '#msgs' && /طلباتي/.test(document.querySelector('#cc-main').innerText)), '(٥) الرجوع بيرجّع للتبويب السابق مو برّا الصفحة');
    ok(!errs.filter(e => !/favicon|manifest|Failed to load resource/i.test(e)).length, '(٢ج) بلا أخطاء جافاسكربت' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
    if (w === 1366) await pg.screenshot({ path: path.join(__dirname, 'cc_page.png') });
    await browser.close();
  }
  // (٤) فشل التحميل
  const { browser, pg } = await H.open('مركز_القيادة.html', { w: 390, h: 800, wait: 200 });
  await pg.route('**/data/command_center.json*', r => r.fulfill({ status: 500, body: 'x' }));
  await pg.reload(); await pg.waitForTimeout(2500);
  ok(await pg.evaluate(() => !document.querySelector('#cc-err').classList.contains('hide') && !!document.querySelector('#cc-retry')), '(٤) فشل التحميل ⇒ رسالة واضحة + إعادة المحاولة');
  await browser.close();
  console.log(`\n${pass} ✔ · ${fails} ✘`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
