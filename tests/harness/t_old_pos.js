// (SH-F67 · seq 2677 · 2683) نقطة البيع لآيباد 2 · 3 · 4: نفس الكود محوّل (old/) — بمحاكاة سفاري 9 (بلا fetch/Intl/grid/gap/pointer/أحداث حديثة)
//   أيّ اختبار نقطة بيع تاني عليها:  node -r ./tests/harness/old_pre.js tests/harness/t_adv_pos_money.js
const H = require('./h.js'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'), N = require('./old_emu.js');
let bad = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? '  ✔ ' : '  ✘ ') + m); if (!c) bad++; };
const OLD = `(() => { const F = window.Function; window.Function = function () { const s = [].join.call(arguments); if (/\\?\\.|\\?\\?|async/.test(s)) throw new SyntaxError('old'); return F.apply(this, arguments); }; window.Function.prototype = F.prototype; })();`;
/* استبدال الستايل لازم يكون قبل أوّل طلب ⇒ منركّبه مع فتح المتصفّح */
const pw = require('playwright').chromium, L0 = pw.launch.bind(pw); let CSS = false;
pw.launch = async a => { const b = await L0(a), nc = b.newContext.bind(b); b.newContext = async z => { const c = await nc(z); if (CSS) await N.css(c); return c; }; return b; };
(async () => {
  /* ① الملفّات: لغة قديمة بس، وكلّ سكربت بالصفحة موجود */
  const h = fs.readFileSync(R + '/old/pos.html', 'utf8'), src = [...h.matchAll(/<script[^>]*src="([^"?]+)/g)].map(m => m[1]);
  ok(src[0] === 'old/base.js' && src.every(f => fs.existsSync(path.join(R, f))), 'كلّ السكربتات موجودة (' + src.length + ')');
  const mod = fs.readdirSync(R + '/old').filter(f => /\.js$/.test(f)).filter(f => /=>|\basync function|^(let|const) |\?\.[a-z(]/m.test(fs.readFileSync(R + '/old/' + f, 'utf8').replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/(?:[^/\\\n]|\\.)+\/[gim]*/g, '""')));
  ok(!mod.length, 'بلا كود حديث ' + mod.slice(0, 4));
  /* (seq 2752) رابط المنتج/الكفالة اللي بينبعت للزبون من الآيباد القديم لازم يكون من الأصل مو /old/store.html */
  const rel = fs.readdirSync(R + '/old').filter(f => /new URL\((?!location)[^;\n]{1,80},\s*(?:\w+\.)?location\.href\)/.test(fs.readFileSync(R + '/old/' + f, 'utf8'))); ok(!rel.length, 'روابط الزبون من الأصل ' + rel);
  /* (seq 3281) ولا ملفّ بينطلب وقت الكبسة بيضلّ بلا تحويل (كان سجلّ العمليات وفاتورة الطباعة والصيانة ينزلوا حديثين ⇒ خطأ بكلّ فتحة) */
  const SK = new Set(/const SKIP = \[(.*?)\]/.exec(fs.readFileSync(R + '/tools/old/build.js', 'utf8'))[1].match(/[\w\/.-]+\.js/g)), raw = new Set();
  const OLDF = fs.readdirSync(R + '/old').filter(f => /\.js$|^pos\.html$/.test(f) && f !== 'base.js');
  OLDF.forEach(f => { for (const m of fs.readFileSync(R + '/old/' + f, 'utf8').matchAll(/["']((?:gmt-|pos-|inv-)[a-z0-9-]+\.js)(?=["'?])/g)) if (!SK.has(m[1]) && fs.existsSync(R + '/' + m[1])) raw.add(f + '⇒' + m[1]); });
  ok(!raw.size, 'كلّ ملفّ بينطلب محوّل ' + [...raw].slice(0, 4));
  await H.seed();
  /* ② بالطول والعرض: بتفتح وبتعرض المنتجات أعمدة وبلا فيض ولا أخطاء */
  CSS = true; for (const [w, hh] of [[768, 1024], [1024, 768]]) {
    const o = await H.open('old/pos.html', { init: H.STAFF_INIT + N.INIT, w, h: hh, mobile: false, wait: 6000 }), pg = o.pg;
    const r = await pg.evaluate(() => { const K = [...document.querySelectorAll('#prodsGrid>*')].slice(0, 6).map(e => e.getBoundingClientRect()); return { n: K.length, cols: new Set(K.map(b => Math.round(b.left))).size, top: K.length && Math.abs(K[0].top - K[1].top) < 2, over: document.documentElement.scrollWidth - innerWidth, intl: 1234567.5.toLocaleString('en-US'), old: window.GMT_OLD, branch: branch && branch.key }; });
    ok(r.n > 3 && r.cols > 1 && r.top && r.over <= 1 && r.old === 1 && r.branch === 'daraa', w + ': المنتجات أعمدة وبلا فيض ' + JSON.stringify(r)); ok(r.intl === '1,234,567.5', w + ': الأرقام متل باقي النظام');
    /* قارئ الباركود (كيبورد بلوتوث) ⇐ القطعة بالسلّة */
    const c = await pg.evaluate(() => { const p = allProducts.find(x => Number(x.daraa) > 0 && x.barcode); return { id: p.id, code: String(p.barcode) }; });
    await pg.keyboard.type(c.code, { delay: 6 }); await pg.keyboard.press('Enter'); await pg.waitForTimeout(1200);
    ok(await pg.evaluate(id => JSON.stringify(cart).includes(String(id)), c.id), w + ': مسحة القارئ ⇐ بالسلّة');
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/old_' + w + '.png' });
    const e = o.errs.filter(x => !/Failed to load|favicon|status of/.test(x)); ok(!e.length, w + ': بلا أخطاء ' + e.slice(0, 2)); await o.browser.close();
  }
  /* (CRIT-F61 · seq 3292 · 3300 «ما عم تفتح نقاط بيع، عم تخفيهم») أوّل فتحة على جهاز جديد بلا دخول: الأزرار ظاهرة فعلاً (قياس) ⇐ كبسة ⇐ الدخول ⇐ المنتجات */
  for (const w of [768, 1024]) await H.call('/rest/v1/gmt_users', { username: 'ipadtest' + w, display_name: 'موظّف الآيباد ' + w, branch_key: 'daraa', role: 'cashier', status: 'active', active: true, is_active: true, approved: true, password_hash: Buffer.from('pw123456').toString('base64') });
  for (const [w, hh] of [[768, 1024], [1024, 768]]) {
    const o = await H.open('old/pos.html', { init: N.INIT, w, h: hh, mobile: false, wait: 4500 }), pg = o.pg;
    const q = () => pg.evaluate(() => [...document.querySelectorAll('.branch-btn')].map(x => { const b = x.getBoundingClientRect(), t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return { l: Math.round(b.left), t: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height), hit: !!t && x.contains(t) }; }));
    const B = await q(); ok(B.length > 1 && B.every(b => b.w > 100 && b.h > 60 && b.hit) && B[0].t === B[1].t, w + ': أوّل فتحة ⇐ أزرار الفروع ظاهرة وبتنكبس، عمودين ' + JSON.stringify(B));
    await pg.locator('.branch-btn', { hasText: 'درعا' }).click({ timeout: 5000 }); await pg.waitForTimeout(700);
    await pg.fill('#login-username', 'ipadtest' + w, { timeout: 4000 }); await pg.fill('#login-password', 'pw123456'); await pg.click('#login-btn'); await pg.waitForTimeout(6500);
    const r = await pg.evaluate(() => ({ err: document.getElementById('login-error').textContent, n: [...document.querySelectorAll('#prodsGrid>*')].filter(x => x.getBoundingClientRect().height > 20).length, login: getComputedStyle(document.getElementById('login-screen')).display }));
    ok(r.n > 3 && r.login === 'none', w + ': اختيار الفرع ⇐ الدخول ⇐ المنتجات ' + JSON.stringify(r));
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/old_first_' + w + '.png' });
    const e = o.errs.filter(x => !/Failed to load|favicon|status of/.test(x)); ok(!e.length, w + ': أوّل فتحة بلا أخطاء ' + e.slice(0, 2)); await o.browser.close();
  }
  /* البياض: أوّل ملفّ كبير لسّا عم ينزل ⇐ شاشة «جارٍ التجهيز» ظاهرة، وبتختفي لمّا تجهز */
  { const o = await H.open('old/pos.html', { init: N.INIT, w: 768, h: 1024, mobile: false, wait: 300 }); let free; const gate = new Promise(z => { free = z; });
    await o.ctx.route(/\/old\/base\.js/, async x => { await gate; await x.continue(); }); o.pg.reload().catch(() => {}); await new Promise(z => setTimeout(z, 1500));
    /* المحاكي شال Map/Proxy والبدائل لسّا ما نزلت ⇒ الجواب نصّ بعنوان الصفحة، مو كائن */
    await o.pg.evaluate("(function(){var s=document.getElementById('gmt-first-splash'),b=s&&s.getBoundingClientRect();document.title=JSON.stringify({h:b?Math.round(b.height):0,op:s?getComputedStyle(s).opacity:'',one:document.querySelectorAll('#gmt-first-splash').length,core:!!window.GMTCore});return 1})()").catch(() => {});
    const shot = JSON.parse((await o.pg.title()).replace(/^[^{]*/, '') || '{}'); if (process.env.SHOT) await o.pg.screenshot({ path: process.env.SHOT + '/old_splash.png' });
    ok(shot.h > 900 && shot.op === '1' && shot.one === 1 && !shot.core, 'قبل ما ينزل الكود: شاشة التجهيز ظاهرة مو بياض ' + JSON.stringify(shot)); free(); await o.pg.waitForTimeout(6000);
    const end = await o.pg.evaluate(() => [!!document.getElementById('gmt-first-splash'), document.querySelectorAll('.branch-btn').length]); ok(!end[0] && end[1] > 1, 'وبتختفي والفروع بتطلع ' + end); await o.browser.close(); }
  /* ملفّ واقع ما بيخفي الفروع */
  { const o = await H.open('old/pos.html', { init: N.INIT, w: 768, h: 1024, mobile: false, wait: 800 }); await o.ctx.route(/\/old\/gmt-(sound|oplog|icons|share|notify|center|brand|scan|voucher)\.js/, x => x.fulfill({ status: 200, contentType: 'text/javascript', body: 'throw new Error("t")' }));
    await o.pg.reload(); await o.pg.waitForTimeout(4500); const n = await o.pg.evaluate(() => [...document.querySelectorAll('.branch-btn')].filter(x => x.getBoundingClientRect().height > 60).length); ok(n > 1, '٩ ملفّات واقعة ⇐ الفروع بتضلّ تطلع: ' + n); await o.browser.close(); }
  CSS = false;
  { const o = await H.open('old/pos.html', { init: H.STAFF_INIT + N.INIT, w: 768, h: 1024, mobile: false, wait: 7000 });
    const r = await o.pg.evaluate(() => ({ log: !!window.GMTOpLog, src: [...document.querySelectorAll('script[src*="oplog"]')].map(x => x.getAttribute('src').split('?')[0]), snd: !!window.GMTSound }));
    ok(r.log && r.src.every(x => /^old\//.test(x)) && r.snd, 'سجلّ العمليات والأصوات شغّالين ' + JSON.stringify(r));
    /* كلّ ملفّات الكبسات بتنزل وبتشتغل بلا خطأ على الجهاز القديم */
    const n0 = o.errs.length, L = ['gmt-receipt-print.js', 'gmt-repairs.js', 'gmt-spare-boxes.js', 'gmt-relnet.js', 'gmt-invnote.js', 'gmt-prodcard.js', 'gmt-units.js', 'gmt-codeinfo.js', 'gmt-deposits.js', 'gmt-subs.js', 'gmt-serial-entry.js', 'gmt-serial-receive.js', 'gmt-device-label.js', 'gmt-stock-slip.js', 'gmt-voucher-card.js', 'gmt-center-plus.js', 'gmt-invnet.js', 'gmt-render.js', 'gmt-receipt.js', 'gmt-sticker.js', 'gmt-sound-lib.js', 'gmt-basketstore.js'];
    for (const f of L) await o.pg.evaluate(f => new Promise(z => { const s = document.createElement('script'); s.src = 'old/' + f; s.onload = s.onerror = z; document.head.appendChild(s); }), f);
    await o.pg.waitForTimeout(800); const e = o.errs.slice(n0).filter(x => !/Failed to load|favicon|status of/.test(x)); ok(!e.length, 'ملفّات الكبسات (' + L.length + ') بلا أخطاء ' + e.slice(0, 3)); await o.browser.close(); }
  /* ③ التحويل: الجهاز القديم بينتقل لحاله، والحديث لأ */
  const T = async (u, init) => { const o = await H.open(u, { init, w: 768, h: 1024, wait: 1500 }), x = decodeURIComponent(o.pg.url()); await o.browser.close(); return x; };
  const [a, b, c] = await Promise.all([T('pos.html?tab=1', H.STAFF_INIT + OLD), T('home.html', H.STAFF_INIT + OLD + "localStorage.setItem('gmt_old_pos','1');"), T('pos.html', H.STAFF_INIT)]);
  ok(/\/old\/pos\.html\?tab=1/.test(a), 'pos.html بجهاز قديم ⇐ النسخة المحوّلة'); ok(/\/old\/pos\.html/.test(b), 'الرئيسية بجهاز الفرع القديم ⇐ نقطة البيع'); ok(/\/pos\.html/.test(c) && !/old/.test(c), 'الجهاز الحديث ما بيتأثّر');
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
