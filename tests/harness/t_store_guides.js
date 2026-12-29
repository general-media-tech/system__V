// (STO-F78) أدلّة الشراء guide/*.html: HTML جاهز لجوجل · روابط داخلية موجودة · بلا سعر ولا «وكيل» · JSON-LD صحيح · بلا تمرير جانبي
const fs = require('fs'), path = require('path'), H = require('./h.js'), ROOT = path.join(__dirname, '../..'), G = path.join(ROOT, 'guide');
const SITE = 'https://general-media-tech.github.io/system__V/', rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fail++; };
(async () => {
  const files = fs.readdirSync(G).filter(f => /\.html$/.test(f)), sm = rd('sitemap.xml'), idx = rd('guide/index.html');
  ok(["index.html", "first-canon-camera.html", "used-camera-check.html", "camera-accessories.html", "first-drone.html", "drone-accessories.html"].every(f => files.includes(f)), 'الفهرس والأدلّة الخمسة موجودة (' + files.length + ')');
  for (const f of files) {
    const h = rd('guide/' + f), url = SITE + 'guide/' + f, isIdx = f === 'index.html', text = h.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ');
    const one = re => (h.match(re) || []).length === 1, meta = p => (h.match(new RegExp('<meta (?:name|property)="' + p + '" content="([^"]+)"')) || [])[1] || '';
    ok(one(/<title>[^<]+<\/title>/g) && one(/<h1>/g) && one(/rel="canonical"/g) && h.includes('rel="canonical" href="' + url + '"') && !/noindex/.test(h), f + ': عنوان وh1 وcanonical');
    ok(meta('description').length >= 60 && meta('description').length <= 170 && meta('og:title') && meta('og:description') && meta('og:url') === url && fs.existsSync(path.join(ROOT, meta('og:image').replace(SITE, ''))), f + ': description وog والصورة موجودة');
    ok(text.replace(/\s+/g, ' ').length > (isIdx ? 200 : 3000) && !/<script(?! type="application\/ld\+json")/.test(h), f + ': النصّ مكتوب بالصفحة وبلا سكربت');
    let ld = []; try { ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1])); } catch (e) { ld = []; }
    const a = ld.find(x => x['@type'] === (isIdx ? 'CollectionPage' : 'Article'));
    ok(a && a['@context'] === 'https://schema.org' && ld.some(x => x['@type'] === 'BreadcrumbList') && (isIdx || (a.headline && a.headline.length <= 110 && h.includes('<h1>' + a.headline + '</h1>') && a.author.name && a.publisher.name && a.mainEntityOfPage === url && /^\d{4}-\d\d-\d\d$/.test(a.datePublished) && a.image.every(u => fs.existsSync(path.join(ROOT, u.replace(SITE, '')))))), f + ': JSON-LD صحيح');
    ok(!/[$€]|USD|دولار|ل\.\s?س|ليرة|"price"|"offers"/i.test(h), f + ': بلا سعر');
    ok(!/وكيل|وكلاء|وكالة/.test(h), f + ': بلا «وكيل»'); ok(!/متوف[ّ]?ر|متاح حالي|الكم[يّ]+ة|بالمخزون/.test(text), f + ': بلا وعد توفّر');
    const bad = [];
    for (const [, u] of h.matchAll(/(?:href|src)="([^"]+)"/g)) { if (u.startsWith(SITE) || /^https?:/.test(u)) { if (!u.startsWith(SITE)) bad.push(u); continue; }
      const [p, frag] = u.split('#'), t = path.join(G, decodeURIComponent(p.split('?')[0])); if (!fs.existsSync(t)) bad.push(u); else if (frag && !/store\.html/.test(p) && !fs.readFileSync(t, 'utf8').includes('id="' + frag + '"')) bad.push(u); }
    ok(!bad.length, f + ': كلّ الروابط الداخلية موجودة ' + bad.join(' · '));
    ok(sm.includes('<loc>' + url + '</loc>') && (isIdx || idx.includes('href="' + f + '"')), f + ': بخريطة الموقع وبالفهرس');
  }
  for (const f of files) for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1366, 768]]) {
    const o = await H.open('guide/' + f, { init: '', w, h, wait: 500 });
    const r = await o.pg.evaluate(async () => { await document.fonts.load('700 16px Cairo', 'أ'); return { s: document.documentElement.scrollWidth - innerWidth, out: [...document.querySelectorAll('main *')].filter(e => { const b = e.getBoundingClientRect(); return b.width && (b.left < -1 || b.right > innerWidth + 1); }).length, img: [...document.images].every(i => i.complete && i.naturalWidth > 0), font: document.fonts.check('700 16px Cairo', 'أ') }; });
    ok(r.s <= 0 && !r.out && r.img && r.font && !o.errs.length && !o.r404.length, f + ' @' + w + ' بلا تمرير جانبي ولا أخطاء ' + (r.s > 0 || r.out || o.errs.length || o.r404.length ? JSON.stringify([r, o.errs, o.r404]).slice(0, 200) : ''));
    if (process.env.SHOT) await o.pg.screenshot({ path: path.join(process.env.SHOT, 'guide_' + f.replace('.html', '') + '_' + w + '.png'), fullPage: true });
    await o.browser.close();
  }
  await H.seed(); const o = await H.open('store.html', { init: '', w: 390, h: 844, wait: 9000 });
  await o.pg.evaluate(() => openSidebar()); await o.pg.waitForTimeout(600);
  const near = await o.pg.evaluate(() => { const a = document.querySelector('#app-sidebar a[href="guide/index.html"]'); return !!a && /التوصيل والكفالة/.test(a.previousElementSibling.textContent); }); ok(near, 'الرابط جنب «التوصيل والكفالة»'); if (process.env.SHOT) await o.pg.screenshot({ path: path.join(process.env.SHOT, 'guide_store_menu.png') });
  await Promise.all([o.pg.waitForURL(/guide\/index\.html$/, { timeout: 9000 }), o.pg.click('#app-sidebar a[href="guide/index.html"]')]); ok(true, 'رابط «نصائح الشراء» بقائمة المتجر بيفتح الفهرس'); await o.browser.close();
  console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('✘ ' + e.stack.slice(0, 400)); process.exit(1); });
