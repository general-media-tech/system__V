// (SH-D04 · تدقيق 22 ك1) النوافذ انتقلت لـGMTModal (z 99000) ⇒ الرسالة (toast) وشاشة «جارٍ…» والتأكيد لازم يضلّوا **فوقها** مو وراها
const H = require('./h.js');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const PAGES = (process.argv[2] ? [process.argv[2]] : ['purchase.html', 'inventory.html', 'orders.html', 'pos.html', 'admin_pos.html', 'admin_store.html', 'guarantee.html', 'home.html']);
(async () => {
  await H.seed();
  for (const p of PAGES) {
    const o = await H.open(p, { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 4500 }), pg = o.pg;
    const r = await pg.evaluate(async () => {
      if (!window.GMTModal) await new Promise(z => { const s = document.createElement('script'); s.src = 'gmt-modal.js'; s.onload = z; s.onerror = z; document.head.appendChild(s); });
      const m = GMTModal.open({ title: 'اختبار الطبقات', body: '<div style="height:70vh">جسم</div>', size: 'full' });
      const out = {}, sleep = ms => new Promise(z => setTimeout(z, ms));
      const probe = async (name, fn, mark) => { try { fn(); } catch (e) { out[name] = 'ERR ' + e.message; return; } await sleep(450);
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n, el = null; while ((n = w.nextNode())) if (n.data.includes(mark) && n.parentElement.getBoundingClientRect().width) el = n.parentElement;
        if (!el) { out[name] = 'غير موجود'; return; } const b = el.getBoundingClientRect(); const pe = el.style.pointerEvents; let a = el; const ch = []; while (a && a !== document.body) { if (getComputedStyle(a).pointerEvents === 'none') { ch.push([a, a.style.pointerEvents]); a.style.setProperty('pointer-events', 'auto', 'important'); } a = a.parentElement; }
        const t = document.elementFromPoint(Math.min(innerWidth - 2, Math.max(1, b.left + b.width / 2)), Math.min(innerHeight - 2, Math.max(1, b.top + b.height / 2))); ch.forEach(([x, v]) => x.style.pointerEvents = v);
        out[name] = t && (el.contains(t) || t.contains(el)) && !m.box.contains(t) && t !== m.el ? 'فوق' : 'وراء'; };
      const T = [window.showToast, window.toast].find(f => typeof f === 'function' && f.length);   /* guarantee.html: showToast() بلا نصّ (رسالة ثابتة) */ if (T) await probe('toast', () => T('رسالة_طبقات_٩٩', 'error'), 'رسالة_طبقات_٩٩');
      if (window.showLoading) { await probe('loading', () => showLoading('تحميل_طبقات_٩٩'), 'تحميل_طبقات_٩٩'); try { hideLoading(); } catch (_) {} }
      if (window.GMTAsk) await probe('confirm', () => { GMTAsk.confirm('سؤال_طبقات_٩٩'); }, 'سؤال_طبقات_٩٩');
      return out;
    }).catch(e => ({ ERR: String(e).slice(0, 120) }));
    ok(Object.keys(r).length && Object.values(r).every(v => v === 'فوق' || (p === 'guarantee.html' && v === 'غير موجود' /* رسالتها نصّها ثابت */)), p + ': ' + JSON.stringify(r)); await o.browser.close();
  }
  if (!process.argv[2]) {   /* «📜 السجلّ الكامل» من لوحة التسويات ⇒ بيغطّيها t_audit_details · هون: شاشة «جارٍ…» بلوحة نقطة البيع بلا أيّ نافذة */
    const o = await H.open('admin_pos.html', { init: H.ADMIN_INIT, w: 390, h: 844, mobile: true, wait: 4000 });
    const v = await o.pg.evaluate(() => { showLoading('تحميل'); const e = document.querySelector('.gmt-modal-bg'), b = e.getBoundingClientRect(); return getComputedStyle(e).position + ' ' + (b.top === 0 && b.height >= innerHeight - 1); });
    ok(v === 'fixed true', 'admin_pos: شاشة «جارٍ…» بتغطّي الشاشة (كانت أسفل الصفحة بلا تنسيق): ' + v); await o.browser.close();
  }
  console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
