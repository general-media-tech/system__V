// (SH-D05a) GMTUndoCore: تسجيل · تراجع · إعادة · risky · فشل · حدّ ١٥ · اختصار خارج input · داخل input ما بيتدخّل
const H = require('./h.js'); const fs = require('fs'), path = require('path');
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fail++; };
(async () => {
  await H.seed();
  const { browser, pg, errs } = await H.open('orders.html', { init: H.ADMIN_INIT, w: 430, h: 900, wait: 3500 });
  await pg.addScriptTag({ content: fs.readFileSync(path.join(__dirname, '../../gmt-undo.js'), 'utf8') });
  const R = await pg.evaluate(async () => {
    const o = {}, U = GMTUndoCore, ops = []; let confirms = 0, conf = true; window.GMTAsk = { confirm: async () => { confirms++; return conf; }, alert: async () => {} };
    U.register('t', { label: 'تعديل ١', undo: async () => ops.push('u1'), redo: async () => ops.push('r1') });
    U.register('t', { label: 'مبلغ ٢', risky: true, summary: 'تغيير المبلغ', undo: async () => ops.push('u2'), redo: async () => ops.push('r2') });
    o.l0 = U.list('t').undo.length;
    conf = false; o.cancel = await U.undo('t'); o.afterCancel = U.list('t').undo.length; conf = true;
    o.u2 = await U.undo('t'); o.c1 = confirms; o.state1 = [U.list('t').undo.length, U.list('t').redo.length];
    o.r2 = await U.redo('t'); o.state2 = [U.list('t').undo.length, U.list('t').redo.length];
    o.u2b = await U.undo('t'); o.u1 = await U.undo('t'); o.empty = await U.undo('t');
    U.register('f', { label: 'فاشلة', undo: async () => { throw new Error('boom'); } }); o.fail = await U.undo('f'); o.failKeep = U.list('f').undo.length;
    for (let i = 0; i < 20; i++) U.register('m', { label: 'x' + i, undo: async () => {} }); o.max = U.list('m').undo.length;
    o.ops = ops.join(','); o.ls = JSON.parse(localStorage.getItem('gmt_undo_m_v1') || '[]').length;
    // اختصارات
    U.bindKeys(() => 'k'); const kops = []; U.register('k', { label: 'ك', undo: async () => kops.push('ku'), redo: async () => kops.push('kr') });
    const inp = document.createElement('input'); document.body.appendChild(inp); inp.focus();
    inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true })); await new Promise(r => setTimeout(r, 50)); o.inInput = kops.length;
    document.body.focus(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true })); await new Promise(r => setTimeout(r, 50)); o.outInput = kops.join(',');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'y', ctrlKey: true, bubbles: true })); await new Promise(r => setTimeout(r, 50)); o.redoKey = kops.join(',');
    const p = U.panel('t'); o.panelModal = p.hasAttribute('data-gmt-modal'); p.remove(); return o; });
  ok(R.l0 === 2 && R.cancel.reason === 'cancel' && R.afterCancel === 2, 'تسجيل ٢ · رفض تأكيد risky ⇒ ما بيتراجع');
  ok(R.u2.ok && R.c1 === 2 && R.state1.join() === '1,1', 'تراجع risky بتأكيد ⇒ undo=1 redo=1 (' + R.state1 + ')');
  ok(R.r2.ok && R.state2.join() === '2,0', 'إعادة ⇒ undo=2 redo=0');
  ok(R.u1.ok && R.empty.reason === 'empty', 'تراجع متتالي ثمّ «فاضي»');
  ok(R.fail.reason === 'fail' && R.failKeep === 1, 'فشل undo() ⇒ السطر يبقى بالكومة');
  ok(R.max === 15 && R.ls === 15, 'حدّ ١٥ بالكومة والتخزين');
  ok(R.inInput === 0, 'Ctrl+Z داخل input ما بيتدخّل');
  ok(R.outInput === 'ku' && R.redoKey === 'ku,kr', 'Ctrl+Z خارج input ⇒ تراجع · Ctrl+Y ⇒ إعادة');
  ok(R.panelModal, 'اللوحة بـdata-gmt-modal');
  ok(!errs.filter(e => !/favicon|404|Failed to load/.test(e)).length, 'بلا أخطاء جافاسكربت');
  await browser.close();
  console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
