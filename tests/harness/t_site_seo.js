// (WEB-D02 · SEO أساسيّات) الموقع الرسمي: canonical + robots + JSON-LD صالح + og/twitter + sitemap.xml يشير لصفحات موجودة — Node ثابت
const fs = require('fs'), path = require('path'); const R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
let pass = 0, fail = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); c ? pass++ : fail++; };
const s = R('site.html'), head = s.slice(0, s.indexOf('</head>'));
ok(/<link rel="canonical" href="https:\/\/general-media-tech\.github\.io\/system__V\/site\.html">/.test(head), 'canonical');
ok(/<meta name="robots" content="index,follow/.test(head), 'robots meta');
const m = head.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
let j = null; try { j = JSON.parse(m && m[1]); } catch (_) {}
ok(j && Array.isArray(j['@graph']) && j['@graph'].some(x => x['@type'] === 'Organization' && x.name) && j['@graph'].some(x => x['@type'] === 'WebSite'), 'JSON-LD صالح: Organization + WebSite');
ok(!/telephone|phone|contactPoint/i.test(m ? m[1] : ''), 'JSON-LD بلا أرقام هواتف (الرقم من إعدادات الموقع الديناميكية)');
ok(/property="og:title"/.test(head) && /property="og:image"/.test(head) && /name="description"/.test(head), 'og + description');
const sm = R('sitemap.xml'), locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x => decodeURIComponent(x[1].replace('https://general-media-tech.github.io/system__V/', '')));
ok(locs.length >= 5, 'sitemap فيه ' + locs.length + ' صفحة');
const miss = locs.filter(f => !fs.existsSync(path.join(__dirname, '..', '..', f)));
ok(!miss.length, 'كلّ صفحة بالـsitemap موجودة: ' + miss.join(','));
console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`); process.exit(fail ? 1 : 0);
