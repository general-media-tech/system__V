// (STO-F117) تقييم الزبون بينحفظ بجدول حقيقي الشكل (بلا هاتف · النجوم إلزاميّة) · الرقم ما بينكتب بالجدول · الكلام ما بينمسح إذا فشل · كبستين = تقييم واحد
const H = require('./h.js'); let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '✔ ' : '✘ ') + m); if (!c) bad++; };
(async () => {
  await H.seed(); const o = await H.open('store.html', { w: 390, h: 844, wait: 4500, init: '' }), pg = o.pg;
  const run = (cols, need, down) => pg.evaluate(async ([cols, need, down]) => {
    const rows = [], calls = [], toasts = []; const T = window.showToast;
    const real = _sb.from; _sb.from = t => t !== 'gmt_comments' ? real.call(_sb, t) : { select: () => ({ order: async () => ({ data: rows, error: null }) }), insert: async a => { calls.push(Object.keys(a[0])); await new Promise(r => setTimeout(r, 150)); if (down) return { error: { code: '', message: 'Failed to fetch' } };
      const b = Object.keys(a[0]).find(c => !cols.includes(c)); if (b) return { error: { code: 'PGRST204', message: "Could not find the '" + b + "' column of 'gmt_comments' in the schema cache" } };
      const m = need.find(c => a[0][c] == null); if (m) return { error: { code: '23502', message: 'null value in column "' + m + '" of relation "gmt_comments" violates not-null constraint' } }; rows.push(Object.assign({ id: rows.length + 1, created_at: new Date().toISOString() }, a[0])); return { error: null }; } };
    try { localStorage.removeItem('gmt_cmt_txtcol'); } catch (_) {} document.querySelectorAll('#comments-modal,#dynamic-modals-container').forEach(() => {}); if (!document.getElementById('comm-name')) createModals();
    const set = (i, v) => { document.getElementById(i).value = v; }; set('comm-name', 'زبون'); set('comm-phone', '0933 000 111'); set('comm-text', 'خدمة ممتازة'); setCommRating(4);
    await Promise.all([submitNewComment(), submitNewComment()]); await new Promise(r => setTimeout(r, 300)); _sb.from = real; return { rows, calls, left: document.getElementById('comm-text').value, body: document.body.textContent };
  }, [cols, need, down]);
  const R = ['id', 'name', 'comment', 'rating', 'approved', 'product_id', 'created_at'];
  let r = await run(R, ['name', 'comment', 'rating']); ok(r.rows.length === 1 && r.rows[0].comment === 'خدمة ممتازة' && r.rows[0].rating === 4, 'انحفظ مرّة وحدة مع نجومه: ' + JSON.stringify(r.rows)); ok(r.calls.length === 1, 'من أوّل محاولة: ' + r.calls.length); ok(!/0933|933000111/.test(JSON.stringify(r.rows)), 'رقم الزبون ما انكتب بالتقييم العلني'); ok(r.left === '', 'الفورم فضي بعد الحفظ');
  r = await run(R.filter(c => c !== 'rating'), ['name', 'comment']); ok(r.rows.length === 1 && /★★★★☆ 4\/5/.test(r.rows[0].comment) && !/933/.test(r.rows[0].comment), 'جدول بلا نجوم ⇐ النجوم بالنصّ وبلا رقم');
  r = await run(R, [], true); ok(!r.rows.length && r.left === 'خدمة ممتازة' && /تعذّر حفظ التقييم/.test(r.body), 'النت مقطوع ⇐ الكلام بيضلّ مكتوب، وبينقال للزبون');
  const E = o.errs.filter(x => !/Failed to load|status of|ERR_|vibrate|40\d/.test(x)); ok(!E.length, 'بلا أخطاء ' + E.slice(0, 2)); await o.browser.close(); console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✘', e); process.exit(1); });
