// (SH-B1) إصلاحات المكوّنات المشتركة الصغيرة — فحص ثابت بلا متصفّح:
//  F01 تعقيم HTML تيليغرام مركزياً بالوسيط · F02 ما في صفحة بتنادي lucide بلا ما تحمّله · F03 الفحص الذاتي بيصرّح بشرط https لعامل الخدمة
//  F05 كلّ صفحة داخليّة (فيها gmt-core) إلها manifest التطبيق · F14 «جرّبها» بيفتح المخبّى (data-wn-reveal) وما بيتصادم مع data-wn-open
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..', '..'), read = f => fs.readFileSync(path.join(R, f), 'utf8');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const html = fs.readdirSync(R).filter(f => f.endsWith('.html'));
/* F01 */
const core = read('gmt-core.js');
const m = core.match(/function tgClean\(t\) \{[\s\S]*?\n  \}/), ok1 = m && /tgCleanBody\(opts\)/.test(core);
let cleaned = '';
if (m) { const TG = core.match(/var TG_OK = [^;]+;/); const ctx = {}; vm.createContext(ctx); vm.runInContext((TG ? TG[0] : 'var TG_OK=/^(b|i|u|s|a|code|pre)$/i;') + m[0] + ';this.out = tgClean("سطر<br>تاني<p>فقرة</p><b>عريض</b><div>x</div>");', ctx); cleaned = ctx.out; }
ok(ok1 && /سطر\nتاني/.test(cleaned) && /<b>عريض<\/b>/.test(cleaned) && !/<div>|<br>|<p>/.test(cleaned), 'F01: الوسيط بينضّف HTML تيليغرام (<br>⇐سطر · بيخلّي <b> · بيشيل الباقي): ' + JSON.stringify(cleaned));
/* F02 */
const noLucide = html.filter(f => { const s = read(f); return /\blucide\.(createIcons|icons)/.test(s) && !/lucide[^"']*\.js|lucide@/i.test(s); });
const modsBad = fs.readdirSync(R).filter(f => /^gmt-.*\.js$/.test(f)).filter(f => { const s = read(f); return /(^|[^.\w])lucide\.createIcons\(/m.test(s) && !/(g|window|global)\.lucide\s*&&/.test(s) && !/typeof lucide/.test(s); });
ok(!noLucide.length && !modsBad.length, 'F02: ما في صفحة/وحدة بتنادي lucide بلا ما تحمّله أو تتأكّد منه: ' + noLucide.concat(modsBad).join(' · '));
/* F03 */
const sc = read('gmt-selfcheck.js');
ok(/isSecureContext/.test(sc) && /file:/.test(sc) && /info\('عامل الخدمة: ما بينفحص هون/.test(sc), 'F03: عامل الخدمة needs:https — على file:// «ما بينفحص هون» مو «غير مسجَّل»');
/* F05 */
const PUBLIC = ['track_order.html', 'site.html', 'search.html', 'خدمة_ذاتية.html'];   // صفحات الزبون (GMT_PUBLIC) ما بتنزّل تطبيق الموظّفين
const noMan = html.filter(f => !PUBLIC.includes(f)).filter(f => { const s = read(f); return /gmt-core\.js/.test(s) && !/rel="manifest"/.test(s); });
ok(!noMan.length, 'F05: كلّ صفحة داخليّة إلها manifest التطبيق: ' + noMan.join(' · '));
/* F14 */
const wn = read('gmt-whatsnew.js');
ok(/data-wn-reveal/.test(wn) && /data-wn-reveal="ord-open"/.test(read('orders.html')) && !html.some(f => /<(div|section|nav|ul)[^>]*data-wn-open=/.test(read(f))), 'F14: «جرّبها» بيفتح المخبّى بـdata-wn-reveal (data-wn-open محجوز لزرّ «شو الجديد»)');
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
