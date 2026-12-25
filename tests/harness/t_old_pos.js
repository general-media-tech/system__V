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
  CSS = false;
  /* ③ التحويل: الجهاز القديم بينتقل لحاله، والحديث لأ */
  const T = async (u, init) => { const o = await H.open(u, { init, w: 768, h: 1024, wait: 1500 }), x = decodeURIComponent(o.pg.url()); await o.browser.close(); return x; };
  const [a, b, c] = await Promise.all([T('pos.html?tab=1', H.STAFF_INIT + OLD), T('home.html', H.STAFF_INIT + OLD + "localStorage.setItem('gmt_old_pos','1');"), T('pos.html', H.STAFF_INIT)]);
  ok(/\/old\/pos\.html\?tab=1/.test(a), 'pos.html بجهاز قديم ⇐ النسخة المحوّلة'); ok(/\/old\/pos\.html/.test(b), 'الرئيسية بجهاز الفرع القديم ⇐ نقطة البيع'); ok(/\/pos\.html/.test(c) && !/old/.test(c), 'الجهاز الحديث ما بيتأثّر');
  console.log(bad ? `FAIL ${bad} / ${n}` : `ALL PASS (${n})`); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
