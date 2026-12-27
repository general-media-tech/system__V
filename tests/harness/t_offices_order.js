// (المالك seq 3000) أماكن الوصول: ترتيب الشركات وسرعتها من مصدر واحد (gmt-shipping-offices.js) + مشاركة الكلّ/الشركة/المكتب
const H = require('./h.js'), SHOT = process.env.SHOT; let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const WANT = ['المفتي', 'بابل', 'مسارات', 'سات', 'القدموس', 'الرافدين', 'هافال'], same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const Z = ms => new Promise(r => setTimeout(r, ms)), SLANG = /(?<![\u0600-\u06FF])(شو|هلق|ما في|مو|بدنا|بدك|حابّين|إلك|عنا|كتير)(?![\u0600-\u06FF])/;
const VIS = `try{localStorage.clear();localStorage.setItem('gmt_intro_seen_build','x');localStorage.setItem('gmt_intro_vid_ts',String(Date.now()))}catch(e){}`;
(async () => {
  await H.seed();
  for (const [w, h, mobile] of [[390, 844, true], [1366, 850, false]]) {
    const W = w + '', o = await H.open('أماكن_الوصول.html', { init: H.STAFF_INIT, w, h, mobile, wait: 3000 }), pg = o.pg;
    const A = await pg.evaluate(() => {
      const G = GMTOffices, R = e => e.getBoundingClientRect(), first = {};
      document.querySelectorAll('.cityhead').forEach(c => { first[c.querySelector('b').textContent] = [...c.nextElementSibling.querySelectorAll('.co')].map(x => x.textContent).filter((x, i, a) => a.indexOf(x) === i); });
      return { cos: G.companies(), chips: [...document.querySelectorAll('#chips .chip')].map(b => b.dataset.co).slice(1), dam: first['دمشق'], hasaka: first['الحسكة'],
        sp: Object.fromEntries(G.companies().map(c => [c, G.speedOf(c)])), mu: [G.speedOf('المفتي', 'دمشق').time, G.speedOf('المفتي', 'طرطوس').time], eta: [GMTEta.text({ shipping_company: 'المفتي', address: 'دمشق' }), GMTEta.text({ shipping_company: 'المفتي', address: 'طرطوس' })],
        badges: [...document.querySelectorAll('#chips .cocard')].slice(1).map(c => c.querySelector('.spd').textContent), odd: G.sortCompanies(['شوفير', 'هافال', 'الأهلية', 'الرافدين', 'المفتي']),
        small: [...document.querySelectorAll('.wrap button,.wrap .row a')].filter(b => R(b).height < 40 || R(b).width < 40).map(b => b.textContent.trim()).slice(0, 4), over: document.documentElement.scrollWidth - innerWidth,
        cols: getComputedStyle(document.querySelector('.grid')).gridTemplateColumns.split(' ').length, wide: R(document.querySelector('.wrap')).width, top: R(document.getElementById('share-all')).bottom,
        offs: document.querySelectorAll('.off').length, offShare: document.querySelectorAll('.off [data-share-of]').length, acts: ['tel:', 'intent|wa.me'].map(k => [...document.querySelectorAll('.off a')].some(a => new RegExp(k).test(a.href))), copy: document.querySelectorAll('[data-copy]').length };
    });
    ok(same(A.cos, WANT) && same(A.chips, WANT), W + ': ترتيب الشركات: ' + A.chips.join(' · '));
    ok(same(A.dam, WANT.filter(c => A.dam.includes(c))) && A.dam[0] === 'المفتي' && A.dam[1] === 'بابل', W + ': جوّا دمشق نفس الترتيب: ' + A.dam.join(' · '));
    ok(A.hasaka.length === 3 && same(A.hasaka, ['سات', 'الرافدين', 'هافال']), W + ': الحسكة: سات ثمّ الرافدين ثمّ هافال: ' + A.hasaka.join(' · '));
    ok(same(A.odd, ['المفتي', 'الأهلية', 'الرافدين', 'هافال', 'شوفير']), W + ': شركة غير مذكورة قبل الرافدين وهافال');
    ok(same(['سات', 'القدموس'].map(c => A.sp[c].time), ['٣–٥ أيام', '٣–٥ أيام']) && same(['الرافدين', 'هافال'].map(c => A.sp[c].time), ['٤–٧ أيام', '٤–٧ أيام']), W + ': المدد متل ما عطاها المالك');
    ok(A.sp['المفتي'].text === 'الأسرع' && A.sp['بابل'].text === 'الأسرع' && A.sp['مسارات'].text === 'سريع', W + ': المفتي وبابل الأسرع · مسارات سريع، بلا أيام مخترعة');
    const lat = t => t.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)); ok(same(A.mu.map(lat), A.eta) && A.mu[0] !== A.mu[1], W + ': مدّة مكتب المفتي = GMTEta: ' + A.mu.join(' / '));
    ok(A.badges.every(Boolean) && A.badges.length === 7, W + ': شارة بنصّ لكلّ شركة: ' + A.badges.join(' | '));
    ok(!A.small.length && A.over <= 1, W + ': كلّ زرّ ≥40px وبلا زحلقة: ' + A.small.join('|')); ok(A.top < h / 2, W + ': زرّ المشاركة أعلى الصفحة');
    ok(mobile ? A.cols === 1 : A.cols >= 4 && A.wide > 1200, W + ': أعمدة المكاتب ' + A.cols + ' · عرض ' + Math.round(A.wide));
    ok(A.offs > 100 && A.offShare === A.offs && A.copy === A.offs && A.acts.every(Boolean), W + ': كلّ مكتب (' + A.offs + ') إله مشاركة، والاتصال والواتساب ونسخ العنوان باقيين');
    if (SHOT) await pg.screenshot({ path: SHOT + '/offices_' + w + '.png' });
    // المشاركة بقائمة الجهاز
    await pg.evaluate(() => { window.__s = []; Object.defineProperty(navigator, 'share', { configurable: true, value: d => { __s.push(d); return Promise.resolve(); } }); });
    await pg.click('#share-all'); await Z(80); await pg.click('[data-share-co="القدموس"]'); await Z(80); await pg.click('[data-share-co="بابل"]'); await Z(80);
    ok(await pg.evaluate(() => document.querySelector('.chip.on').dataset.co === ''), W + ': مشاركة شركة ما بتغيّر الفلتر');
    await pg.fill('#q', 'فكتوريا'); await Z(200); const card = await pg.evaluate(() => { const c = [...document.querySelectorAll('.off')].find(x => x.querySelector('.co').textContent === 'المفتي'); c.querySelector('[data-share-of]').click(); return c.innerText; }); await Z(80);
    await pg.click('#share-all'); await Z(80);
    const S = await pg.evaluate(() => __s); ok(S.length === 5, W + ': خمس مشاركات وصلت لقائمة الجهاز');
    ok(WANT.every((c, i) => S[0].text.includes('شركة ' + c) && (!i || S[0].text.indexOf('شركة ' + c) > S[0].text.indexOf('شركة ' + WANT[i - 1]))) && /\?public=1$/.test(S[0].url), W + ': مشاركة الكلّ: الشركات بالترتيب ورابط نسخة الزبون');
    ok(/شركة القدموس/.test(S[1].text) && /من ٣ إلى ٥ أيام/.test(S[1].text) && /المدن: /.test(S[1].text) && decodeURIComponent(S[1].url).endsWith('&co=القدموس'), W + ': مشاركة شركة: الاسم والمدّة والمدن ورابطها');
    ok(/العنوان: /.test(S[2].text) && /الهاتف: /.test(S[2].text) && /الأسرع/.test(S[2].text), W + ': شركة قليلة المكاتب ⇒ كلّ عناوينها وهواتفها');
    ok(/شركة المفتي/.test(S[3].text) && /فكتوريا/.test(S[3].text) && /العنوان: .*البريد/.test(S[3].text) && /الهاتف: 0965112161/.test(S[3].text) && /من ٢٤ إلى ٣٢ ساعة/.test(S[3].text) && /0965112161/.test(card), W + ': مشاركة مكتب: الشركة والعنوان والهاتف والمدّة');
    ok(/فكتوريا/.test(S[4].text) && decodeURIComponent(S[4].url).endsWith('&q=فكتوريا'), W + ': مع بحث ⇒ الزرّ فوق بيشارك النتائج');
    ok(S.every(d => !SLANG.test(d.text) && !/شامل التوصيل|undefined|null/.test(d.text)), W + ': نصوص المشاركة فصحى وبلا «شامل التوصيل»');
    // بلا قائمة مشاركة ⇒ نسخ + واتساب · والإلغاء ما بيعمل شي
    await pg.evaluate(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: () => Promise.reject(new DOMException('x', 'AbortError')) }); }); await pg.click('#share-all'); await Z(150);
    ok(!(await pg.$('.shbar')), W + ': إلغاء المشاركة ما بيفتح شي');
    await pg.evaluate(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: undefined }); window.__c = ''; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: t => { __c = t; return Promise.resolve(); } } }); });
    await pg.click('.off [data-share-of]'); await Z(200);
    const F = await pg.evaluate(() => { const b = document.querySelector('.off .shbar'), a = b && b.querySelector('a'); return b && { c: __c, wa: decodeURIComponent(a.href), small: [...b.querySelectorAll('a,button')].some(x => x.getBoundingClientRect().height < 40) }; });
    ok(F && /الهاتف: /.test(F.c) && /public=1/.test(F.c) && F.wa.startsWith('https://wa.me/?text=') && F.wa.includes('العنوان') && !F.small, W + ': بلا قائمة مشاركة ⇒ انتسخ النصّ وزرّ واتساب');
    await pg.click('.shbar [data-shclose]'); ok(!(await pg.$('.shbar')), W + ': الشريط بيسكّر');
    const js = o.errs.filter(e => !/40\d|50\d|favicon|Failed to|ERR_/.test(e)); ok(!js.length, W + ': بلا أخطاء ' + js.slice(0, 1)); await o.browser.close();
    // الزبون بيفتح الرابط المشارَك
    const v = await H.open(S[3].url.split('/').pop(), { init: VIS, w, h, mobile, wait: 3000 });
    const V = await v.pg.evaluate(() => ({ co: document.querySelector('.chip.on').dataset.co, q: document.getElementById('q').value, n: document.querySelectorAll('.off').length, back: !!document.querySelector('.back').offsetParent, sub: document.getElementById('count').textContent, wa: [...document.querySelectorAll('.off a')].some(a => /wa\.me|intent/.test(a.href)) }));
    ok(V.co === 'المفتي' && V.q === 'فكتوريا' && V.n === 1 && !V.back && !V.wa && !/اسأل الزبون/.test(V.sub), W + ': رابط الزبون مفتوح على نفس المكتب وبلا أدوات الموظّف'); await v.browser.close();
  }
  // نفس الترتيب بقوائم الشركة
  const o = await H.open('orders.html', { init: H.STAFF_INIT, w: 1366, h: 850, mobile: false, wait: 5000 });
  const L = await o.pg.evaluate(() => ['filter-company', 'in-company', 'edit-company', 'ship-company'].map(id => [...document.getElementById(id).options].map(x => x.value).filter(Boolean)));
  const sorted = await o.pg.evaluate(l => l.map(x => GMTOffices.sortCompanies(x)), L);
  L.forEach((l, i) => { if (l.length) ok(same(l, sorted[i]) && WANT.every(c => l.includes(c)), 'الأوردرات · قائمة ' + (i + 1) + ': ' + l.join(' · ')); });
  ok(await o.pg.evaluate(() => { const r = GMTOffices.resolve('البحصة'); return r.company === 'القدموس' && GMTOffices.resolve('دمشق').company === 'المفتي'; }), 'الاختيار التلقائي من العنوان ما تغيّر'); await o.browser.close();
  const fs = require('fs'), path = require('path'), opt = (f, a) => { const s = fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8'), i = s.indexOf(a); return [...s.slice(i, s.indexOf('</select>', i)).matchAll(/<option[^>]*>([^<]*)/g)].map(m => m[1]).filter(x => WANT.includes(x)); };
  ok(same(opt('pos.html', 'id="order-new-company"'), WANT), 'نقطة البيع: نفس الترتيب'); ok(same(opt('purchase.html', 'شركة الشحن (إذا مبعوثة)'), WANT), 'المشتريات: نفس الترتيب');
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 600)); process.exit(2); });
