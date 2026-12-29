/* (seq A1752/A1754 · CC-W7) «بنسخ رساله معها ملف تنزيل مباشر … بيعطيني اسئله بنسخها … بيذكر لي اسم الحساب … ما اضيع بين الحسابات» — بمتصفّح حقيقي (موبايل):
   ① ضيف حساب ⇐ بيصير «هلّق» ② «📋 جهّز رسالة + رابط» ⇐ ما في تنزيل · صندوق رسالة فيه الرابط + الملف المباشر + اسم الحساب ③ الحزمة نفسها فيها اسم الحساب
   ④ البطاقة بتبيّن الحساب + «الرسالة مرّة تانية» + «كمّل بحساب تاني» ⑤ «⛔ وقف بالحدّ» ⇐ رسالة الاستئناف لحساب تاني ⑥ لصق أسئلة ⇐ «وصل للجلسة» ⑦ سؤال مجاوب ⇐ صندوق جواب للنسخ فيه الرابط الجديد */
const H = require('./h.js');
let pass = 0, fails = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fails++; };
(async () => {
  const { browser, pg, errs } = await H.open('مركز_القيادة.html', { before: require('./cc_fixture.js').route, w: 390, h: 900, mobile: true, wait: 3000 });
  /* قاعدة وهمية للـRPC الجديدة جوّا الصفحة (حالة حيّة بين النداءات) */
  await pg.evaluate(() => {
    window.GMTSandbox = Object.assign(window.GMTSandbox || {}, { active: true });
    try { localStorage.removeItem('cc_pkgs'); localStorage.removeItem('cc_w7_acc'); } catch (e) {}
    const DB = window.__w7 = { accs: [], links: [], qs: [], files: null };
    const J = (x) => Promise.resolve(new Response(JSON.stringify(x), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    const of = window.fetch;
    window.fetch = function (u, o) {
      const m = String(u).match(/\/rpc\/(gmt_cc_\w+)/); if (!m) return of.apply(this, arguments);
      const b = JSON.parse((o && o.body) || '{}');
      switch (m[1]) {
        case 'gmt_cc_accounts_list': return J(DB.accs.map(a => Object.assign({ open_pkgs: DB.links.filter(l => l.account_id === a.id).length }, a)));
        case 'gmt_cc_account_put': { const id = DB.accs.length + 1; DB.accs.push({ id, kind: b.p_kind, label: b.p_label, hint: b.p_hint, limited_until: null }); return J(id); }
        case 'gmt_cc_account_limit': { const a = DB.accs.find(x => x.id === b.p_id); if (a) a.limited_until = b.p_until; return J(null); }
        case 'gmt_cc_link_put': { const token = ('abcdef0123456789').repeat(2).slice(0, 22) + String(DB.links.length).padStart(2, '0'); DB.files = b.p_files; DB.sig = !!(o && o.signal); DB.links.unshift({ token, package: b.p_package, tool: b.p_tool, account_id: b.p_account, kind: b.p_kind }); return J(token); }
        case 'gmt_cc_links_status': return J(DB.links);
        case 'gmt_cc_question_put': { const id = DB.qs.length + 1; DB.qs.unshift({ id, package: b.p_package, account_id: b.p_account, body: b.p_body, created_at: new Date().toISOString() }); return J(id); }
        case 'gmt_cc_questions_status': return J(DB.qs);
        default: return of.apply(this, arguments);
      }
    };
    location.hash = '#ext';
  });
  await pg.waitForTimeout(2000);
  const sim = () => pg.evaluate(() => { CCX.simple(document.querySelector('#ccs')); });
  await sim(); await pg.waitForTimeout(800);
  ok(await pg.evaluate(() => !!document.querySelector('#ccs [data-ccs-w7] [data-w7accs]')), 'لوحة «👤 الحسابات» موجودة');
  await pg.evaluate(() => { const r = document.querySelector('#ccs'); r.querySelector('[data-w7accs]').open = true; r.querySelector('[data-w7kind]').value = 'claude'; r.querySelector('[data-w7label]').value = 'حساب الشركة ١'; r.querySelector('[data-w7mail]').value = 'generalmedia.test@gmail.com'; });
  await pg.click('#ccs [data-w7add]'); await pg.waitForTimeout(1500);
  const acc = await pg.evaluate(() => window.__w7.accs[0]);
  ok(acc && acc.hint === 'genera…@gmail.com', 'الإيميل انحفظ مقنّع (أوّل ٦ حروف + الدومين): ' + (acc && acc.hint));
  ok(await pg.evaluate(() => /هلّق: Claude · حساب الشركة ١/.test(document.querySelector('#ccs [data-w7accs] summary').textContent)), 'الحساب صار «هلّق»');
  /* ② رسالة + رابط بدل التنزيل */
  const row = await pg.evaluate(() => { const r = [...document.querySelectorAll('#ccs .ccs-row')].find(x => x.querySelector('[data-sdl]')); return r && r.dataset.code; });
  ok(!!row, 'في خطّة فيها شغل جديد: ' + row);
  let downloaded = false; pg.on('download', () => { downloaded = true; });
  await pg.click('#ccs .ccs-row[data-code="' + row + '"] [data-sdl]');
  await pg.waitForTimeout(6000);
  const box = await pg.evaluate(c => { const b = document.querySelector('#ccs .ccs-row[data-code="' + c + '"] [data-w7box]'); return b ? { msg: b.querySelector('[data-w7msg]').value, zip: (b.querySelector('[data-w7zip]') || {}).href || '' } : null; }, row);
  ok(!!box, 'طلع صندوق «📋 انسخ هالرسالة»');
  ok(box && /cc-pkg\?t=[a-f0-9]{16,}/.test(box.msg) && /&zip=1/.test(box.msg), 'الرسالة فيها الرابط + الملف المباشر');
  ok(box && /الحساب المسؤول: Claude · حساب الشركة ١ · genera…@gmail\.com/.test(box.msg), 'الرسالة فيها اسم الحساب');
  ok(box && /GMT-QUESTIONS/.test(box.msg), 'الرسالة بتقلّه كيف يسأل إذا ناقصه شي');
  ok(box && /GMT-ACCOUNT/.test(box.msg) && /على أيّ حساب/.test(box.msg), '(A1761) الرسالة بتقلّه يسأل عن الحساب ويكتب GMT-ACCOUNT');
  ok(!downloaded, 'ما نزل ZIP عالجهاز (الرابط بداله)');
  const start = await pg.evaluate(() => (window.__w7.files || {})['00_ابدأ_هون.md'] || '');
  ok(/الحساب المسؤول عن هالحزمة:\*\* Claude · حساب الشركة ١/.test(start), 'الخطّة المخرجة (00_ابدأ_هون) فيها اسم الحساب');
  ok(await pg.evaluate(() => Object.keys(window.__w7.files || {}).some(k => /manifest\.json$/.test(k))), 'ملفّات الحزمة انرفعت للرابط (فيها manifest)');
  ok(await pg.evaluate(() => window.__w7.sig === true), '(seq 2365) رفع الحزمة بمهلته الخاصّة (signal) ⇐ gmt-core ما بيقطعه بعد ٢٠ث');
  /* ④ البطاقة */
  await sim(); await pg.waitForTimeout(800);
  const card = await pg.evaluate(c => { const r = document.querySelector('#ccs .ccs-row[data-code="' + c + '"]'); return { acc: ((r.querySelector('[data-w7acc]') || {}).textContent || ''), again: !!r.querySelector('[data-w7again]:not([data-w7resume])'), resume: !!r.querySelector('[data-w7resume]') }; }, row);
  ok(/حساب الشركة ١/.test(card.acc) && card.again && card.resume, 'البطاقة: اسم الحساب + «الرسالة مرّة تانية» + «كمّل بحساب تاني»: ' + JSON.stringify(card));
  /* ⑤ وقف بالحدّ ⇐ حساب تاني ⇐ رسالة استئناف */
  await pg.evaluate(() => { const r = document.querySelector('#ccs'); r.querySelector('[data-w7accs]').open = true; r.querySelector('[data-w7kind]').value = 'gpt'; r.querySelector('[data-w7label]').value = 'GPT الشخصي'; r.querySelector('[data-w7mail]').value = 'owner2@gmail.com'; });
  await pg.click('#ccs [data-w7add]'); await pg.waitForTimeout(1200);
  await pg.evaluate(() => { document.querySelector('#ccs [data-w7accs]').open = true; });
  await pg.click('#ccs [data-w7limit="1"]'); await pg.waitForTimeout(1500);
  await pg.click('#ccs .ccs-row[data-code="' + row + '"] [data-w7resume]'); await pg.waitForTimeout(500);
  const res = await pg.evaluate(c => { const b = document.querySelector('#ccs .ccs-row[data-code="' + c + '"] [data-w7box] [data-w7msg]'); return b ? b.value : ''; }, row);
  ok(/كمّل نفس الشغل/.test(res) && /الحساب المسؤول: GPT · GPT الشخصي · owner2…@gmail\.com/.test(res), 'بعد «وقف بالحدّ»: رسالة استئناف لحساب GPT الفاضي');
  /* ⑥ أسئلة */
  await pg.evaluate(() => { document.querySelector('#ccs [data-w7qs]').open = true; document.querySelector('#ccs [data-w7qbody]').value = 'GMT-ACCOUNT: ChatGPT · worker.three@gmail.com\nGMT-QUESTIONS\n- ناقصني gmt-scan.js'; });
  await pg.click('#ccs [data-w7qsend]'); await pg.waitForTimeout(800);
  ok(await pg.evaluate(() => window.__w7.qs.length === 1 && /وصل للجلسة/.test(document.querySelector('#ccs [data-w7qsend]').textContent)), 'لصق الأسئلة ⇐ «✅ وصل للجلسة»');
  ok(await pg.evaluate(() => { const a = window.__w7.accs.find(x => x.kind === 'gpt' && x.hint === 'worker…@gmail.com'); return !!a && window.__w7.qs[0].account_id === a.id; }), '(A1761) سطر GMT-ACCOUNT بالأسئلة ⇐ الحساب انسجّل لحاله وانربط بالسؤال');
  /* ⑦ الجواب */
  await pg.evaluate(() => { Object.assign(window.__w7.qs[0], { answered_at: new Date().toISOString(), answered_by: 'session A', answer: 'هاد الملف — كمّل', answer_token: 'feedfacefeedfacefeedface' }); });
  await pg.waitForTimeout(2500);
  await pg.evaluate(() => { CCX.simple(document.querySelector('#ccs')); });
  await pg.waitForTimeout(16500); await sim(); await pg.waitForTimeout(1500);
  const qa = await pg.evaluate(() => { const b = document.querySelector('#ccs [data-q] [data-w7msg]'); return b ? b.value : ''; });
  ok(/هاد الملف — كمّل/.test(qa) && /cc-pkg\?t=feedface/.test(qa), 'الجواب طلع للنسخ مع الرابط الجديد');
  const crit = errs.filter(e => /TypeError|ReferenceError|SyntaxError/.test(e));
  ok(!crit.length, 'بلا أخطاء جافاسكربت: ' + crit.slice(0, 2).join(' | '));
  console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')');
  await browser.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
