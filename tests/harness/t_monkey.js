// (CRIT-F60 · سجلّ 3291 «كسر كل البرمجيات لحتى تنكسر معك … احسن ما تنكسر اثناء العمل») القرد: كبس عشوائي + قيم غلط + قطع نت + كبستين ورا بعض
//   PAGE=pos.html ROLE=staff SEED=3 STEPS=160 node tests/harness/t_monkey.js   · بلا متغيّرات ⇒ نقطة البيع ببذرة ثابتة · نفس البذرة ⇒ نفس الخطوات
//   بيمسك: خطأ جافاسكربت · undefined/NaN/[object Object] ظاهرة للمستخدم · شاشة فاضية · عرض فايض · تجميد · فاتورتين بنفس الرقم · فاتورة بمجموع سالب أو مو رقم
const H = require('./h.js'), fs = require('fs');
const PAGE = process.env.PAGE || 'pos.html', ROLE = process.env.ROLE || 'staff', SEED = +(process.env.SEED || 7), STEPS = +(process.env.STEPS || 140), LIMIT = +(process.env.LIMIT || 42000), W = +(process.env.W || 390), BOOST = /pos\.html/.test(PAGE) && !/admin/.test(PAGE);
let s = SEED * 2654435761 >>> 0; const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }, pick = a => a[Math.floor(rnd() * a.length)];
const TXT = ['', ' ', '٥', '-5', '0', '999999999', '1.5.2', 'abc', '<b>x</b>', "o'b\"\\", '😀', 'كاميرا', '٠٩٣٣١٢٣٤٥٦', '12,5', '1e9', 'سامر الحموي', '100', 'BC0001', '%', '(', '[', '\\'];
/* كبسات بتطلّع من الصفحة أو بتفتح تطبيق برّا ⇒ مو شغل هالفحص */
const SKIP = /تسجيل الخروج|خروج|الرئيسي|واتساب|تيليغرام|انستغرام|اتصال|طباعة|تحديث الصفحة|تثبيت|الوضع التدريبي|إعادة تحميل|جوجل|google|فيسبوك|facebook/i;
(async () => {
  await H.seed(); const o = await H.open(PAGE, { init: ROLE === 'admin' ? H.ADMIN_INIT : H.STAFF_INIT, wait: 5000, w: W, h: W < 700 ? 800 : 900 }), pg = o.pg, bad = new Map(), trail = []; let cut = false;
  const hit = (k, m) => { const key = k + ': ' + String(m).replace(/\d{3,}/g, '#').slice(0, 220); if (!bad.has(key)) bad.set(key, trail.slice(-5).join(' ← ')); };
  pg.on('close', () => { if (!o.done) hit('الصفحة انسكّرت', ''); }); pg.on('crash', () => hit('المتصفّح وقع', ''));
  pg.on('pageerror', e => { const m = /(?:at )?(\w+) ?\(?[^ ]*\/([^\/?]+)[^:]*:(\d+):\d+/.exec(String(e.stack || '').split('\n').slice(1).join('\n')); if (m) hit('مكان الخطأ', String(e.message).slice(0, 70) + ' @ ' + m[1] + ' ' + m[2] + ' سطر ' + m[3].split('').join('·')); });
  pg.on('dialog', d => { hit('نافذة متصفّح', d.type() + ' ' + d.message().slice(0, 80)); d.accept('5').catch(() => {}); });
  await o.ctx.route('**/*.supabase.co/**', r => cut && rnd() < .7 ? r.abort() : r.fallback());
  const base = pg.url().split(/[?#]/)[0]; let seen = o.errs.length = 0; const T0 = Date.now(); let n = 0;
  /* القرد لحاله ما بيوصل للبيع ⇒ كلّ كم خطوة منحطّه بالسلّة أو بالدفع وبيكمّل من هناك */
  const boost = () => pg.evaluate(async r => {
    if (typeof allProducts === 'undefined' || typeof toggleProd !== 'function') return ''; const P = allProducts.filter(p => Number(p.price) > 0), w = ms => new Promise(z => setTimeout(z, ms)); if (!P.length) return '';
    if (r > .8) newInvoice(); goTo('v-products'); toggleProd(P[Math.floor(r * 97) % P.length].id); await w(60); goTo('v-cart'); renderCart(); if (r < .25) return 'السلّة'; await w(60); goTo('v-checkout'); renderCheckout(); if (r < .45) return 'الدفع';
    const T = [...document.querySelectorAll('#saleTypeBtns [data-type]')]; if (T.length) T[Math.floor(r * 53) % T.length].click(); document.getElementById('custName').value = 'زبون القرد'; document.getElementById('custPhone').value = '0933123456'; if (r < .55) return 'الدفع معبّى';
    if (validateCheckout()) { goTo('v-print'); renderPrint(); await w(80); const b = document.getElementById('btn-save-invoice'); if (b && r > .65) { b.click(); if (r > .9) b.click(); } return 'حفظ'; } return 'الدفع مرفوض'; }, rnd()).catch(e => { if (!/context was destroyed|closed/.test(e.message)) hit('خطأ كود', e.message); return ''; });
  const probe = () => pg.evaluate(() => {
    const out = [], vis = e => { const b = e.getBoundingClientRect(); if (b.width < 3 || b.height < 3 || b.bottom < 1 || b.right < 1 || b.top > innerHeight - 1 || b.left > innerWidth - 1) return null; const x = Math.min(innerWidth - 2, Math.max(1, b.left + b.width / 2)), y = Math.min(innerHeight - 2, Math.max(1, b.top + b.height / 2)), t = document.elementFromPoint(x, y); return t && (e === t || e.contains(t) || t.contains(e)) ? [x, y] : null; };
    document.querySelectorAll('button,[onclick],a[href^="#"],input,select,textarea,[role=button],[data-act]').forEach(e => { if (e.disabled) return; const p = vis(e); if (p) out.push({ x: p[0], y: p[1], k: /^(INPUT|TEXTAREA)$/.test(e.tagName) && !/checkbox|radio|button|file|submit/.test(e.type) ? 'in' : e.tagName === 'SELECT' ? 'sel' : e.type === 'file' ? 'no' : 'b', t: (e.getAttribute('aria-label') || e.innerText || e.placeholder || e.id || '').trim().replace(/\s+/g, ' ').slice(0, 40) }); });
    const tx = document.body.innerText, j = /(?:^|[\s:>($])(undefined|NaN|\[object Object\]|null)(?=$|[\s.,)<$])/.exec(tx);
    return { out, junk: j ? tx.slice(Math.max(0, j.index - 40), j.index + 40).replace(/\s+/g, ' ') : '', len: tx.trim().length, over: document.documentElement.scrollWidth - innerWidth, tick: 1 };
  });
  while (n < STEPS && !pg.isClosed() && Date.now() - T0 < LIMIT) {
    n++; if (BOOST && n % 18 === 6) { const b = await boost(); if (b) trail.push('🚀' + b); } let p; const t1 = Date.now();
    try { p = await Promise.race([probe(), new Promise((_, r) => setTimeout(() => r(new Error('freeze')), 6000))]); } catch (e) { if (/freeze/.test(e.message)) { hit('تجميد', 'الصفحة ما ردّت ٦ ثواني'); break; } await pg.waitForTimeout(700); if (pg.url().split(/[?#]/)[0] !== base) { await pg.goto(base); await pg.waitForTimeout(2500); } continue; }
    if (Date.now() - t1 > 2500) hit('بطء', 'الصفحة ردّت بعد أكتر من ٢٫٥ ثانية');
    if (p.junk && !/center\.html/.test(PAGE) /* دليل المبرمج: فيه كلمات كود مقصودة */) hit('نصّ خربان', p.junk); if (p.len < 15) { await pg.waitForTimeout(1500); if ((await pg.evaluate(() => document.body.innerText.trim().length).catch(() => 99)) < 15) hit('شاشة فاضية', p.len); } if (p.over > 3) hit('عرض فايض', p.over > 40 ? 'كبير' : 'صغير');
    while (seen < o.errs.length) { const e = o.errs[seen++]; if (!/Failed to load|ERR_FAILED|Failed to fetch|favicon|status of|net::|supabase/.test(e)) hit('خطأ كود', e); }
    const c = p.out.filter(x => x.k !== 'no' && !SKIP.test(x.t)); if (rnd() < .06) { cut = !cut; trail.push(cut ? '✂️نت' : '🔌نت'); }
    if (!c.length) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(250); continue; }
    const a = pick(c); trail.push((a.k === 'in' ? '⌨️' : '👆') + a.t);
    try {
      if (a.k === 'in') { const v = pick(TXT); trail[trail.length - 1] += '=' + v; await pg.mouse.click(a.x, a.y); await pg.keyboard.press('Control+A'); await pg.keyboard.insertText(v); if (rnd() < .3) await pg.keyboard.press('Enter'); }
      else if (a.k === 'sel') await pg.evaluate(([x, y, r]) => { const e = document.elementFromPoint(x, y); if (e && e.options && e.options.length) { e.selectedIndex = Math.floor(r * e.options.length); e.dispatchEvent(new Event('change', { bubbles: true })); } }, [a.x, a.y, rnd()]);
      else { await pg.mouse.click(a.x, a.y, { clickCount: 1 }); if (rnd() < .25) await pg.mouse.click(a.x, a.y); }
      if (rnd() < .05) await pg.keyboard.press('Escape'); if (rnd() < .08) await pg.mouse.wheel(0, rnd() < .5 ? 500 : -400);
    } catch (_) {}
    await pg.waitForTimeout(70);
    if (pg.url().split(/[?#]/)[0] !== base) { trail.push('⇢' + pg.url().split('/').pop().slice(0, 20)); await pg.goto(base).catch(() => {}); await pg.waitForTimeout(2500); }
  }
  cut = false; await pg.waitForTimeout(900).catch(() => {}); const inv = await H.call('/rest/v1/invoices?select=*', undefined, 'GET').catch(() => []), num = {};
  (inv || []).forEach(x => { if (x.inv_number) { if (num[x.inv_number]) hit('فاتورة مكرّرة', 'رقم'); num[x.inv_number] = 1; } const t = Number(x.total); if (!isFinite(t) || t < 0) hit('مجموع فاتورة غلط', x.total); });
  o.done = 1; await o.browser.close(); console.log((bad.size ? '  ✘ ' : '  ✔ ') + PAGE + ' ' + ROLE + ' ' + W + ' بذرة ' + SEED + ': ' + n + ' خطوة · ' + (inv || []).length + ' فاتورة'); bad.forEach((t, k) => console.log('  ✘ ' + k + '\n      خطوات: ' + t));
  console.log(bad.size ? 'FAIL' : 'ALL PASS'); process.exit(bad.size ? 1 : 0);
})().catch(e => { console.error('CRASH', String(e).slice(0, 200)); process.exit(2); });
