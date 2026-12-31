// (STO-F118 · سجلّ 3264) تبويب «التقييمات» بأدمن المتجر: نصّ التقييم بيبيّن (العمود comment) · والحذف اللي ما صار ما منقول عنه «انحذف»
const H = require('./h.js'), SHOT = process.env.SHOT; let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '✔ ' : '✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed(); const o = await H.open('admin_store.html', { init: H.ADMIN_INIT, w: 390, h: 844, wait: 4000 }), pg = o.pg;
  const r = await pg.evaluate(async () => {
    let rows = [{ id: 1, name: 'سارة', comment: 'خدمة ممتازة <b>جدّاً</b>', rating: 5, created_at: '2026-12-30T10:00:00Z' }, { id: 2, name: 'قديم', text: 'نصّ قديم', created_at: '2026-01-01T10:00:00Z' }], block = true; const says = []; window.alert = m => says.push(m); const real = _sb.from.bind(_sb);
    _sb.from = t => t !== CONFIG.TABLE_COMMENTS ? real(t) : { select: () => ({ order: async () => ({ data: rows.slice(), error: null }), eq: async (k, v) => ({ data: rows.filter(x => String(x[k]) === String(v)), error: null }) }),
      delete: () => ({ eq: (k, v) => ({ select: async () => { if (block) return { data: [], error: null }; const g = rows.filter(x => String(x[k]) === String(v)); rows = rows.filter(x => !g.includes(x)); return { data: g, error: null }; } }) }) };
    if (window.GMTAsk) GMTAsk.confirm = async () => true; switchTab('reviews'); await renderReviewsAdmin(); const box = document.getElementById('reviews-list'), a = box.innerText, tag = box.querySelectorAll('p b').length;
    await deleteReview('1'); await new Promise(k => setTimeout(k, 300)); const kept = box.innerText, m1 = says.slice(); block = false; await deleteReview('1'); await new Promise(k => setTimeout(k, 400)); return { a, tag, kept, m1, after: box.innerText, says };
  });
  ok(/خدمة ممتازة/.test(r.a) && /نصّ قديم/.test(r.a) && r.tag === 0, 'نصّ كلّ تقييم بيبيّن: ' + r.a.replace(/\s+/g, ' ').slice(0, 120)); ok(/سارة/.test(r.kept) && /ما انحذف شي/.test(r.m1.join()), 'القاعدة ما حذفت ⇐ بيقولها والتقييم بيضلّ'); ok(!/سارة/.test(r.after) && /قديم/.test(r.after) && r.says.length === 1, 'الحذف الصحيح بيشيل واحد بس');
  if (SHOT) await pg.screenshot({ path: SHOT + '/rev.png' }); const E = o.errs.filter(x => !/Failed to load|status of|ERR_|40\d/.test(x)); ok(!E.length, 'بلا أخطاء ' + E.slice(0, 2)); await o.browser.close(); console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✘', e); process.exit(1); });
