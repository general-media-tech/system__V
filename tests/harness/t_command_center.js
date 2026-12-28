// seq B1587 — «مركز قيادة المشروع»: (١) المولّد بيقرا مصادر الحقيقة (لا أرقام باليد) · (٢) الصفحة بتفتح بكلّ تبويب بلا أخطاء
// ولا تمرير أفقي (هاتف + لابتوب) · (٣) الرسائل بنصّها الحرفي بتنفتح من الأرشيف · (٤) فشل التحميل ≠ فاضي (رسالة + إعادة محاولة)
// · (٥) التبويب بالرابط (#) ⇒ زرّ الرجوع بيرجع للتبويب السابق.
const fs = require('fs'), path = require('path'), cp = require('child_process');
const H = require('./h.js');
const ROOT = path.join(__dirname, '..', '..');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };

cp.execFileSync('python3', [path.join(ROOT, 'tools', 'cc_build.py')], { stdio: 'inherit' });
const D = require('./cc_fixture.js').data();
const M = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'command_center_messages.json'), 'utf8')).messages;
ok(D.tools.length >= 20 && D.tools.every(t => t.code && t.items.length), '(١) كلّ أداة من «حسب الأداة» إلها بنود: ' + D.tools.length);
ok(D.tools.every(t => t.session === 'A' || t.session === 'B'), '(١ب) كلّ أداة إلها جلسة من جدول التقسيم');
const W = D.tools.reduce((a, t) => a + t.weight, 0), Dn = D.tools.reduce((a, t) => a + t.done_weight, 0);
ok(Math.abs(D.kpi.overall_progress - Math.round(1000 * Dn / W) / 10) < 0.11, '(١ج) النسبة العامة موزونة = ' + D.kpi.overall_progress + '%');
ok(D.tools.every(t => t.items.every(i => i.status !== 'cancelled' || true)) && D.kpi.items === D.tools.reduce((a, t) => a + t.items.filter(i => i.y === 27).length, 0) && D.kpi.y2026.items > 800 && D.kpi.y2026.done === D.kpi.y2026.items, '(١د) عدد البنود = بنود 2027، و2026 أرشيف لحاله');
ok(M.length > 1000 && M.some(m => m.seq === '1588'), '(١هـ) الأرشيف الحرفي محمّل لحدّ آخر رسالة (seq 1588): ' + M.length);
ok(D.releases.length > 100 && D.releases[0].v >= D.releases[1].v, '(١و) الإصدارات من «شو الجديد» الأحدث فوق');
ok(Object.keys(D.sessions).length > 0 && Object.values(D.sessions).every(v => Object.keys(v).length), '(١ز) نشاط الجلسات من git (B القديمة وقفت)');
ok(Object.keys(D.meta.method).length >= 5, '(١ح) طريقة الحساب مكتوبة');
const src = fs.readFileSync(path.join(ROOT, 'مركز_القيادة.html'), 'utf8');
// (seq 3052) خريطة 2027: كلّ بند إله خطّة وحالة وخانة كلاود العادي
ok((D.plans_2027 || []).length && D.plans_2027.every(x => x.plan && x.id.indexOf(x.plan + '-') === 0 && ['ask', 'hand', 'ready', 'done'].includes(x.wait) && ['yes', 'after', 'no'].includes(x.cc)), '(2027) كلّ بند إله خطّة وحالة: ' + (D.plans_2027 || []).length);
// م٢–م٥ (seq B1594)
/* (seq 3052) الخطّة لمّا تنسكّر ما بيضلّ «مين ناطر مين» ولا مسارات بالتوازي ⇒ منطلبهم بس إذا في شغل مفتوح يكفي */
const OPEN = D.tools.reduce((n, t) => n + t.items.filter(i => i.status !== 'done' && i.status !== 'cancelled').length, 0);
ok(D.relations && D.relations.edges > 50 && (D.relations.blockers.length || OPEN < 10) && D.relations.blockers.every(b => b.total >= b.direct && b.waiting.length), '(م٢) خريطة العلاقات: ' + (D.relations || {}).edges + ' علاقة · مين ناطر مين');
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
  let out; try { out = cp.execFileSync('python3', [path.join(ROOT, 'tools', 'cc_review_delivery.py'), '--no-record', '--manifest', path.join(T, 'm.json'), path.join(T, 'd')]).toString(); } catch (e) { out = e.stdout.toString(); }
  const r = JSON.parse(out);
  ok(r.merged.includes('gmt-syserr.js') && r.rejected.includes('sw.js') && !/^قبول/.test(r.verdict), '(م٥) الاستلام: دمج ثلاثي للمسموح · رفض الممنوع · ما في قبول مع ملفّ مرفوض');
}
// م٦ (seq B1595)
ok(D.msg_links.requests_linked_any > 1000, '(م٦) ربط الرسالة بالتنفيذ (بند أو مهمّة): ' + D.msg_links.requests_linked_any + ' من ' + D.msg_links.requests);
{ const L = D.workstreams.lanes, fs2 = L.map(l => new Set(l.files));
  ok((L.length >= 2 || OPEN < 10) && L.length <= 4 && L.every((l, i) => L.every((m, j) => i === j || !l.files.some(f => fs2[j].has(f)))), '(م٦ب) ' + L.length + ' مسارات بالتوازي بلا ملفّ مشترك');
  ok(L.every(l => l.packages.length && l.packages.every(p => allIds.has(p.id))), '(م٦ج) كلّ مسار إله تسلسل حزم من بنود موجودة');
  const R = D.readiness; ok(D.tools.every(t => R[t.code] && Array.isArray(R[t.code].why)) && Object.values(R).every(r => r.ready.every(i => r.deleg.includes(i) || r.session.includes(i))), '(م٦د) جاهزية كلّ خطّة: جاهز = لذراع + للجلسة');
  ok(D.session_state.A && D.session_state.B && (D.session_state.A.last_commit || D.session_state.B.last_commit) && /b\d+/.test((D.session_state.B.last_release || {}).batch || ''), '(م٦هـ) حالة الاستئناف لكلّ جلسة (آخر commit · آخر نشر)');
  ok(Object.keys(D.fingerprints).length > 20 && Object.values(D.fingerprints).every(h => /^[0-9a-f]{12}$/.test(h)), '(م٦و) بصمات ملفّات الأساس'); }
// م١١ (seq B1603–B1605)
ok(D.now && D.now.sessions && D.now.sessions.B && D.now.sessions.B.next.length, '(م١١) «وين وقفت» الجلسة B من handoffs/NOW-B.md (نشرت أو ما نشرت)');
ok(D.hygiene && ['stale_open', 'forgotten', 'conflicts', 'unwanted'].every(k => Array.isArray(D.hygiene[k])) && D.hygiene.stale_open.every(r => allIds.has(r.item)), '(م١١ب) تنظيف الطلبات: منفّذ وبنده مفتوح ' + D.hygiene.counts.stale_open + ' · منسي ' + D.hygiene.counts.forgotten + ' · متضارب ' + D.hygiene.counts.conflicts);
ok(/6ف\./.test(fs.readFileSync(path.join(ROOT, 'CLAUDE.md'), 'utf8')) && /cc_now\.py/.test(fs.readFileSync(path.join(ROOT, 'CLAUDE.md'), 'utf8')), '(م١١ج) قاعدة المزامنة الفورية بـCLAUDE.md');
{ // SQL من Claude العادي = اقتراح ⇐ مراجعة (مو رفض ولا تنفيذ)
  const os = require('os'), T = fs.mkdtempSync(path.join(os.tmpdir(), 'ccs_')), Hd = D.meta.head;
  fs.mkdirSync(path.join(T, 'd', 'sql'), { recursive: true });
  fs.writeFileSync(path.join(T, 'm.json'), JSON.stringify({ baseline_commit: Hd, allowed_files: ['gmt-syserr.js'], done: true }));
  fs.writeFileSync(path.join(T, 'd', 'gmt-syserr.js'), '// arm\n' + cp.execFileSync('git', ['-C', ROOT, 'show', Hd + ':gmt-syserr.js']).toString());
  fs.writeFileSync(path.join(T, 'd', 'sql', '001_x.sql'), 'select 1;');
  let out; try { out = cp.execFileSync('python3', [path.join(ROOT, 'tools', 'cc_review_delivery.py'), '--no-record', '--manifest', path.join(T, 'm.json'), path.join(T, 'd')]).toString(); } catch (e) { out = e.stdout.toString(); }
  const r = JSON.parse(out);
  ok(r.sql.length === 1 && r.merged.includes('gmt-syserr.js') && /architecture/.test(r.decision), '(م١١د) SQL مقترح ⇐ بيتنسخ للمراجعة · ما بيتنفّذ · القرار مراجعة الجلسة');
}
ok(!/gmt_owner_log/.test(src.replace(/<!--[\s\S]*?-->/g, '')), '(١ط) الصفحة ما بتقرا القاعدة مباشرة — من الأرشيف المنشور بس');

(async () => {
  for (const w of [390, 1366]) {
    console.log('— ' + w);
    await H.seed();
    const { browser, pg, errs } = await H.open('مركز_القيادة.html', { before: require('./cc_fixture.js').route, w, h: 860, mobile: w < 800, wait: 3000 });
    for (const tab of ['home', 'chat', 'ext', 'clean', 'ready', 'intake', 'errors', 'rel', 'week', 'plans', 'msgs', 'sessions', 'journey', 'tasks', 'lessons', 'add', 'export']) {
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
    let r2n = await up([['manifest.json', JSON.stringify(man)], ['gmt-syserr.js', '// arm\n' + cur], ['CHANGES.md', 'x']]);
    ok(/Needs correction/.test(r2n) && /WORKLOG/.test(r2n), '(م١٢أ) تسليم بلا «شو اشتغل وكيف» (WORKLOG) ⇐ بدّه تصحيح (B1608)');
    const W = 'خطوة ١: عدّلت الملفّ المسموح بس، اختبرت الصفحة على ٣٩٠ و١٣٦٦ بلا أخطاء. البرومبت: رسالة البداية من START.md حرفياً.';
    let r2 = await up([['manifest.json', JSON.stringify(man)], ['gmt-syserr.js', '// arm\n' + cur], ['CHANGES.md', W], ['REPORT.md', W], ['WORKLOG.md', W]]);
    ok(/Accepted/.test(r2) && !/Rejected/.test(r2), '(م٦ي) الاستلام: تعديل نظيف بالمسموح ⇐ قبول مبدئي');
    let r3 = await up([['manifest.json', JSON.stringify(man)], ['gmt-syserr.js', cur.replace(/function group\(/, 'function grp(')]]);
    ok(/architecture/.test(r3) && /group\(\)/.test(r3), '(م٦ك) الاستلام: دالّة انحذفت ⇐ مراجعة الجلسة');
    // م١١: الرئيسية مفهومة (B1604)
    await pg.evaluate(() => { location.hash = '#home'; }); await pg.waitForTimeout(500);
    const hm = await pg.evaluate(() => document.querySelector('#cc-main').innerText);
    ok(['هلّق عم يصير', 'انجز هالأسبوع', 'لسّا ما انجز', 'شو بدّك', 'شو ما بدّك', 'شو الجاي', 'الأخطاء والتقارير'].every(x => hm.includes(x)) && (await pg.evaluate(() => document.querySelector('#cc-help').textContent)).length > 20, '(م١١هـ) الرئيسية: هلّق · انجز · ما انجز · بدّك · ما بدّك · الجاي · الأخطاء + شرح التبويب');
    await pg.evaluate(() => { location.hash = '#clean'; }); await pg.waitForTimeout(400);
    ok(await pg.evaluate(() => ['#cl-stale', '#cl-conf', '#cl-forgot', '#cl-rep', '#cl-unw'].every(s => document.querySelector(s))), '(م١١و) تبويب تنظيف الطلبات بأقسامه الخمسة');
    if (w === 390) { // م١١: المحادثة — نصّ + صورة ⇐ إشراف العقل ⇐ ZIP للجلسات ⇐ استلام بأيّ جلسة
      await pg.evaluate(() => { localStorage.setItem('cc_drafts', JSON.stringify([{ kind: 'برومبت جديد', tool: 'PUR', text: 'المرحلة الثانية: تنفيذ نظام إدارة الاستلام (اختبار)', at: '2026-12-08T10:00:00.000Z', sent: false }])); location.hash = '#chat'; }); await pg.waitForTimeout(800);
      ok(await pg.evaluate(() => /1 مسوّدة/.test(document.querySelector('#cb-n').textContent)), '(B1623) المحادثة بتنبّه لمسوّدات «+ طلب/ملاحظة» اللي ما انبعتت');
      await pg.fill('#cb-t', 'زر الطباعة ما عم يشتغل بصفحة الكفالة لما اطبع الفاتورة');
      const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
      await pg.setInputFiles('#cb-img', [{ name: 'a.png', mimeType: 'image/png', buffer: png }]); await pg.waitForTimeout(500);
      await pg.click('#cb-send'); await pg.waitForTimeout(2500);
      const cm = await pg.evaluate(() => { const m = document.querySelector('.cb-m'); return m ? { t: m.innerText, img: m.querySelectorAll('img').length } : null; });
      ok(cm && /خطأ/.test(cm.t) && /إصلاح فوري/.test(cm.t) && cm.img === 1 && /على هالجهاز/.test(cm.t), '(م١١ز) المحادثة: الرسالة انحفظت حرفياً مع صورتها والعقل فرزها (خطأ ⇐ إصلاح فوري)');
      ok(await pg.evaluate(() => /العقل بيشرف/.test(document.querySelector('#cb-brief').innerText)), '(م١١ح) ملخّص العقل (الجلسات · الطلبات · الأخطاء · التقارير) فوق المحادثة');
      const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 15000 }), pg.click('#cb-zip')]);
      const os = require('os'), zp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cci_')), 'inbox.zip'); await dl.saveAs(zp);
      const ing = cp.execFileSync('python3', [path.join(ROOT, 'tools', 'cc_inbox_ingest.py'), '--zip', zp]).toString();
      ok(/زر الطباعة ما عم يشتغل/.test(ing) && /🖼️/.test(ing) && /2 رسالة/.test(ing), '(م١١ط) «ابعت للجلسات» ⇐ ZIP ⇐ أيّ جلسة بتستلمه حرفياً مع الصورة');
      ok(/المرحلة الثانية: تنفيذ نظام إدارة الاستلام/.test(ing) && await pg.evaluate(() => !!JSON.parse(localStorage.getItem('cc_drafts'))[0].sent), '(B1623) مسوّدة «+ طلب/ملاحظة» انضمّت للحزمة نفسها وانعلّمت «انبعت»');
      await pg.waitForTimeout(400);
      ok(await pg.evaluate(() => /انبعت/.test(document.querySelector('.cb-m').innerText)), '(م١١ي) الرسالة صارت «انبعت»');
    }
    if (w === 1366) { // B1600: الدورة الكاملة — تنزيل حزمة ⇐ تنفيذ ⇐ رفع ⇐ فحص بالمتصفّح ⇐ فحص Claude Code (cc_review_delivery --zip)
      await pg.evaluate(() => { location.hash = '#ext'; }); await pg.waitForTimeout(800);
      const key = await pg.evaluate(() => { const D = CCH.D, r = [...document.querySelectorAll('.ccx-row[data-key^="I-"]')].find(x => { const S = CCX.scopes(CCH.IDX()[x.dataset.key.slice(2)].t.code).find(s => s.key === x.dataset.key); return S && (function (p) { const nw = p.itemObjs.flatMap(o => (o.it.spec || {}).new || []); return D.fingerprints[p.allowed[0]] && p.allowed.every(f => D.fingerprints[f] || nw.includes(f)); })(CCX.buildPkg(S)); }); if (!r) return null; let d = r.closest('details'); while (d) { d.open = true; d = d.parentElement.closest('details'); } r.scrollIntoView(); return r.dataset.key; });
      ok(!!key, '(د١) في حزمة بند جاهزة: ' + key);
      const bund = await pg.evaluate(() => { const cx = [...document.querySelectorAll('.ccx')].find(c => c.querySelectorAll('[data-pick]').length >= 2); if (!cx) return null; let d = cx.closest('details'); while (d) { d.open = true; d = d.parentElement.closest('details'); }
        const p = cx.querySelectorAll('[data-pick]'); p[0].click(); p[1].click(); cx.querySelector('[data-bundle]').click(); return cx.dataset.ccx; });
      if (bund) { await pg.waitForTimeout(1500); ok(await pg.evaluate(c => { const r = document.querySelector('.ccx[data-ccx="' + c + '"] .ccx-custom .ccx-row[data-key^="S-"]'); return !!r && /حزمة مختارة: 2/.test(r.innerText) && !!r.querySelector('.ccx-box'); }, bund), '(م١٢ب) علّمت بندين ⇐ «🧺 اجمع المختار» ⇐ حزمة وحدة إلهم (B1607)');
        ok(await pg.evaluate(c => [...document.querySelectorAll('.ccx[data-ccx="' + c + '"] .ccx-row[data-key^="P-"]')].some(r => /كلّ الجاهز بخطّة/.test(r.innerText)), bund), '(م١٢ج) «📦 كلّ الجاهز بالخطّة» حزمة وحدة'); }
      const row = `.ccx-row[data-key="${key}"]`;
      await pg.click(row + ' [data-prep]'); await pg.waitForSelector(row + ' [data-dl]', { timeout: 20000 });
      ok(await pg.evaluate(r => /GMT-PKG-/.test(document.querySelector(r + ' .ccx-box').innerText) && /الأساس/.test(document.querySelector(r + ' .ccx-box').innerText), row), '(د٢) قبل التنزيل: الهويّة والإصدار والتاريخ والملفّات وحالة الحداثة');
      const [kd] = await Promise.all([pg.waitForEvent('download', { timeout: 20000 }), pg.click(row + ' [data-dl]')]);
      const os = require('os'), TD = fs.mkdtempSync(path.join(os.tmpdir(), 'ccc_')), kz = path.join(TD, 'kit.zip'); await kd.saveAs(kz);
      const py = `import zipfile,json,sys,os
k=zipfile.ZipFile(sys.argv[1]);N=k.namelist();man=json.loads(k.read([n for n in N if n.endswith('manifest.json')][0]))
need=['START.md','CONSTITUTION.md','PLAN.md','REQUESTS.md','CONTEXT.md','PROGRESS.md','WORKLOG.md','manifest.json']
wl='البرومبتات' in k.read([n for n in N if n.endswith('WORKLOG.md')][0]).decode('utf8') if any(n.endswith('WORKLOG.md') for n in N) else False
miss=[x for x in need if not any(n.endswith(x) for n in N)]
f=man['allowed_files'][0];src=[n for n in N if n.endswith('files/'+f)][0];t=k.read(src).decode('utf8')
t+=('\\n<!-- cc full-cycle test -->\\n' if f.endswith('.html') else '\\n// cc full-cycle test\\n')
man['done']=True;man['changed_files']=[f]
o=zipfile.ZipFile(sys.argv[2],'w');o.writestr('DELIVERY/files/'+f,t);o.writestr('DELIVERY/manifest.json',json.dumps(man,ensure_ascii=False));W='خطوة ١: عدّلت الملفّ المسموح بس واختبرت على ٣٩٠ و١٣٦٦ بلا أخطاء · البرومبت: رسالة البداية حرفياً من START.md'
[o.writestr('DELIVERY/'+d,W) for d in ('CHANGES.md','REPORT.md','WORKLOG.md')];o.close()
print(json.dumps({'miss':miss,'file':f,'pkg':man['package'],'n':len(N),'wl':wl}))`;
      fs.writeFileSync(path.join(TD, 'mk.py'), py);
      const dz = path.join(TD, 'DELIVERY.zip'), info = JSON.parse(cp.execFileSync('python3', ['-I', path.join(TD, 'mk.py'), kz, dz]).toString());
      ok(!info.miss.length && /^GMT-PKG-/.test(info.pkg) && info.wl, '(د٣) الحزمة كاملة (START · CONSTITUTION · PLAN · REQUESTS · CONTEXT · PROGRESS · manifest) — ' + info.n + ' ملفّ' + (info.miss.length ? ' ناقص: ' + info.miss : ''));
      await pg.setInputFiles(row + ' [data-up]', dz); await pg.waitForTimeout(2500);
      const ir = await pg.evaluate(r => document.querySelector(r + ' .ccx-box').innerText, row);
      ok(/Accepted/.test(ir) && !/Rejected/.test(ir) && /مو منجز لسّا|Claude Code/.test(ir), '(د٤) الرفع بنفس الصفّ ⇐ قبول مبدئي بس (مو منجز قبل Claude Code)');
      ok(await pg.evaluate(k => { const P = JSON.parse(localStorage.getItem('cc_pkgs') || '{}'); return Object.values(P).some(p => p.key === k && (p.deliveries || []).length && p.history.length >= 2); }, key), '(د٥) دورة الحياة انسجّلت (تنزيل ⇐ رفع ⇐ قرار)');
      let rv; try { rv = cp.execFileSync('python3', [path.join(ROOT, 'tools', 'cc_review_delivery.py'), '--no-record', '--zip', dz]).toString(); } catch (e) { rv = e.stdout.toString(); }
      const R = JSON.parse(rv);
      ok(/^Accepted/.test(R.decision) && R.merged.includes(info.file) && !R.rejected.length, '(د٦) فحص Claude Code: دمج ثلاثي نظيف ⇐ ' + R.decision + ' (' + info.file + ')');
    }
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
  const { browser, pg } = await H.open('مركز_القيادة.html', { before: require('./cc_fixture.js').route, w: 390, h: 800, wait: 200 });
  await pg.route('**/data/command_center.json*', r => r.fulfill({ status: 500, body: 'x' }));
  await pg.reload(); await pg.waitForTimeout(2500);
  ok(await pg.evaluate(() => !document.querySelector('#cc-err').classList.contains('hide') && !!document.querySelector('#cc-retry')), '(٤) فشل التحميل ⇒ رسالة واضحة + إعادة المحاولة');
  await browser.close();
  console.log(`\n${pass} ✔ · ${fails} ✘`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
