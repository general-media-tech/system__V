// (ACC-F24 · بلاغ G من بروفة ١/١) نفس البيانات ⇒ نفس سنة الحساب على جهاز بألمانيا وأميركا ودمشق: بيعة ٠٠:٣٠ بدمشق يوم ١/١ = سنة ٢٠٢٧ بكلّ مكان.
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const code = `global.window=global;require(${JSON.stringify(R + '/gmt-ledger.js')});const L=global.GMTLedger||require(${JSON.stringify(R + '/gmt-ledger.js')});
const fs=require('fs'),A=fs.readFileSync(${JSON.stringify(R + '/admin_pos.html')},'utf8'),O=fs.readFileSync(${JSON.stringify(R + '/orders.html')},'utf8');
const ym=eval((/const __ymLocal = (.*?;\\s*\\});?/.exec(A)||[])[1].replace(/;$/,'')),mo=eval('('+/function monthOf\\(v\\) \\{.*\\}/.exec(O)[0]+')'),cl=eval('('+/function _inClosedYear\\(inv\\) \\{.*\\}/.exec(A)[0]+')');
const s='2026-12-31T21:30:00+00:00',e='2026-12-31T20:30:00+00:00';window.GMT_CLOSED_THROUGH=2026;
console.log(JSON.stringify([L.localYMD(s),L.localYMD(new Date(s)),L.localYMD(e),L.localYMD('2026-12-31'),L.inRange(s,{from:'2027-01-01',to:'2027-12-31'}),L.inRange(s,{from:'2026-01-01',to:'2026-12-31'}),ym(s),mo(s),cl({created_at:s}),cl({created_at:e})]))`;
const want = JSON.stringify(['2027-01-01', '2027-01-01', '2026-12-31', '2026-12-31', true, false, '2027-01', '2027-01', false, true]);
for (const tz of ['Asia/Damascus', 'Europe/Berlin', 'America/New_York', 'UTC']) { let o = ''; try { o = execFileSync('node', ['-e', code], { env: Object.assign({}, process.env, { TZ: tz }) }).toString().trim(); } catch (e) { o = String(e.stderr || e).slice(0, 300); } ok(o === want, tz + ': ' + (o === want ? 'بيعة ٠٠:٣٠ يوم ١/١ بسنة ٢٠٢٧، و٢٣:٣٠ يوم ٣١/١٢ بسنة ٢٠٢٦' : o)); }
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
