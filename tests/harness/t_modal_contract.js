// (SH-D04a) عقد GMTModal: رأس/تذييل ثابتين · الجسم يتمرّر · الزرّ ظاهر على 360×640 · Esc/خلفية/رجوع · تكديس · منع تمرير الخلفية
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const load = async pg => { await pg.evaluate(() => new Promise((ok, bad) => { if (window.GMTModal) return ok(); const s = document.createElement('script'); s.src = 'gmt-modal.js'; s.onload = ok; s.onerror = bad; document.head.appendChild(s); })); };
(async () => {
  await H.seed();
  for (const [w, h] of [[360, 640], [390, 844], [1366, 820]]) {
    const o = await H.open('quote.html', { init: H.ADMIN_INIT, w, h, mobile: w < 600, wait: 2500 });
    const pg = o.pg; await load(pg);
    const r = await pg.evaluate(async () => {
      let closed = null, clicked = 0;
      const long = '<p>' + 'سطر طويل جداً '.repeat(4) + '</p>'; const body = Array.from({ length: 60 }, () => long).join('');
      const m = GMTModal.open({ title: 'اختبار', body, footer: [{ text: 'حفظ', kind: 'primary', onClick: () => { clicked++; }, keepOpen: true }, { text: 'إلغاء', kind: 'ghost' }], onClose: why => { closed = why; } });
      await new Promise(r => setTimeout(r, 80));
      const box = m.box.getBoundingClientRect(), foot = m.footer.getBoundingClientRect(), vh = window.innerHeight;
      const bodyScrolls = m.body.scrollHeight > m.body.clientHeight + 5;
      const saveBtn = m.footer.querySelector('.primary'); const sb = saveBtn.getBoundingClientRect();
      saveBtn.click();
      return { vh, boxBottom: Math.round(box.bottom), footBottom: Math.round(foot.bottom), btnInView: sb.bottom <= vh + 1 && sb.top >= 0, bodyScrolls, clicked, modal: m.el.getAttribute('data-gmt-modal'), noBgScroll: document.body.classList.contains('gmt-modal-open'), hasClose: typeof m.el._gmtClose === 'function', closedYet: closed };
    });
    ok(r.btnInView && r.footBottom <= r.vh + 1, w + '×' + h + ': تذييل/زرّ الحفظ ضمن الشاشة (' + r.footBottom + '/' + r.vh + ')');
    ok(r.bodyScrolls, w + '×' + h + ': الجسم بيتمرّر لحاله');
    ok(r.clicked === 1 && r.closedYet === null, 'keepOpen: النقر ما سكّر النافذة');
    ok(r.modal === 'static' && r.noBgScroll && r.hasClose, 'data-gmt-modal + منع تمرير الخلفية + _gmtClose');
    if (w === 390) {
      const r2 = await pg.evaluate(async () => {
        GMTModal.closeAll(); const log = [];
        const a = GMTModal.open({ title: 'أ', body: '<input id="ti">', onClose: w => log.push('a:' + w) });
        const b = GMTModal.open({ title: 'ب', body: 'x', onClose: w => log.push('b:' + w) });
        const stacked = GMTModal.count();
        b.el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));            /* Esc يغلق الأعلى بس */
        const afterEsc = GMTModal.count();
        a.el._gmtClose();                                                                            /* رجوع الهاتف */
        const afterBack = GMTModal.count();
        const st = GMTModal.open({ title: 'ج', body: 'x', dismissible: false });
        st.el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); st.el._gmtClose('back');
        const sticky = GMTModal.count(); st.el._gmtClose(); const prog = GMTModal.count();   /* (SH-F21) النداء من الكود بيسكّر */
        let steps = 0; const nb = GMTModal.open({ title: 'خطوات', body: 'x', onBack: () => { steps++; return steps < 2 ? undefined : false; } });
        nb.el._gmtClose(); const c1 = GMTModal.count(); nb.el._gmtClose(); const c2 = GMTModal.count();
        const x = GMTModal.open({ title: '<b>عنوان</b>', body: 'x' }); const esc = x.head.querySelector('.gmt-modal-title').innerHTML.indexOf('<b>') < 0; x.close();
        return { stacked, afterEsc, afterBack, log, sticky, prog, c1, c2, esc, bodyClassOff: !document.body.classList.contains('gmt-modal-open') };
      });
      ok(r2.stacked === 2 && r2.afterEsc === 1 && r2.afterBack === 0, 'تكديس + Esc يغلق الأعلى + رجوع الهاتف يغلق الباقي: ' + JSON.stringify(r2.log));
      ok(r2.sticky === 1 && r2.prog === 0, 'dismissible:false ⇒ Esc ما بيسكّرها، والإغلاق من الكود بيسكّرها');
      ok(r2.c1 === 1 && r2.c2 === 0, 'onBack: أوّل رجوع يبقى (خطوة) والتاني يغلق');
      ok(r2.esc && r2.bodyClassOff, 'العنوان نصّ مهرَّب + تمرير الخلفية رجع');
      const r3 = await pg.evaluate(async () => {
        const inner = document.createElement('div'); inner.id = 'my-own-box'; inner.style.cssText = 'background:#fff;padding:10px;height:2000px'; inner.textContent = 'محتوى بترويسته';
        const b = GMTModal.open({ bare: true, size: 'lg', body: inner, id: 'bare-t' }); await new Promise(r => setTimeout(r, 60));
        const res = { noHead: !b.el.querySelector('.gmt-modal-head'), noFoot: !b.el.querySelector('.gmt-modal-foot'), kept: !!document.getElementById('my-own-box'), scrolls: b.box.scrollHeight > b.box.clientHeight + 5, id: b.el.id };
        b.el._gmtClose(); res.closed = GMTModal.count() === 0; return res;
      });
      ok(r3.noHead && r3.noFoot && r3.kept && r3.scrolls && r3.id === 'bare-t' && r3.closed, 'bare: بلا رأس/تذييل · المحتوى القديم محفوظ ويتمرّر · الرجوع يغلق: ' + JSON.stringify(r3));
    }
    await o.browser.close();
  }
  console.log(fails ? 'FAIL ' + fails : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
})();
