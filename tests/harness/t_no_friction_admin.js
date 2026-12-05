// (INV-F11/F12 · seq A1160 «أشياء سخيفة … الأدمن ما في داعي يعمل شي») الأدمن بحسابه ما بيكتب كلمة سرّ ولا اسمه ولا «حذف»
// + أسباب جاهزة (نقرة) بنوافذ «اكتب السبب» بالجرد + زرّ «تراجع» بعد الحذف الجماعي
const fs = require('fs'), path = require('path');
let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const R = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const inv = R('inventory.html'), auth = R('gmt-auth.js'), ask = R('gmt-ask.js');

// ١) كلمة السرّ السياديّة: حساب الأدمن بيمرّ (مسجَّل) بـask وgate
const askFn = auth.slice(auth.indexOf('async function ask(kind, title)'), auth.indexOf('var k = KINDS[kind]', auth.indexOf('async function ask(kind, title)')));
ok(/if \(accountAdmin\(\)\) \{ logAccountPass/.test(askFn), 'GMTAuth.ask: أدمن بحسابه ⇐ بلا نافذة كلمة سرّ (مرور مسجَّل)');
ok(/async function gate[\s\S]{0,80}accountAdmin\(\)/.test(auth), 'GMTAuth.gate: نفس الشي');

// ٢) التأكيد الإداري بلا صورة: اسم الأدمن من الحساب، مو «اكتب اسمك»
const ac = inv.slice(inv.indexOf('async function stAdminConfirm'), inv.indexOf('window.stAdminConfirm'));
ok(/GMTAuth\.accountAdmin\(\)/.test(ac) && /_acc \|\|/.test(ac), 'التأكيد الإداري: الاسم من حساب الأدمن (ما بينسأل)');
ok(/suggest: INV_REASONS\.confirm/.test(ac), 'التأكيد الإداري: أسباب جاهزة');

// ٣) الحذف الجماعي: بلا «اكتب حذف» + معاينة + تراجع
const dm = inv.slice(inv.indexOf('function bulkBuildDeleteModal'), inv.indexOf('function bulkShowUndo'));
ok(!/اكتب "حذف"|bulk-del-confirm/.test(dm), 'الحذف الجماعي: ما في «اكتب حذف»');
ok(/bulkTargetsPreview\(t\)/.test(dm), 'الحذف الجماعي: معاينة العدد والأسماء');
ok(!/id="bulk-del-btn"[^>]*disabled/.test(dm), 'زرّ الحذف شغّال مباشرة');
const dd = inv.slice(inv.indexOf('async function bulkDoDelete'), inv.indexOf('window.bulkDoDelete'));
ok(/select=\*&id=in\./.test(dd) && /_bulkUndoRows=/.test(dd) && /bulkShowUndo\(ok\)/.test(dd), 'نسخة كاملة قبل الحذف ⇐ زرّ «تراجع»');
const ud = inv.slice(inv.indexOf('async function bulkUndoDelete'), inv.indexOf('window.bulkUndoDelete'));
ok(/method:'POST'/.test(ud) && /gmt_trash\?tbl=eq\.products&restored_at=is\.null/.test(ud), 'التراجع بيرجّع الصفوف وبيعلّمها «مسترجَعة» بالسلّة');

// ٤) كلّ «اكتب السبب» بالجرد إلها أسباب جاهزة
const reasonPrompts = inv.match(/GMTAsk\.prompt\([^;]*?(السبب|سبب)[^;]*?\);/g) || [];
const bare = reasonPrompts.filter(p => !/suggest/.test(p));
ok(reasonPrompts.length >= 6 && !bare.length, 'نوافذ السبب (' + reasonPrompts.length + ') كلّها بأسباب جاهزة' + (bare.length ? ' — ناقص: ' + bare.map(x => x.slice(15, 60)).join(' | ') : ''));
const lists = (inv.match(/const INV_REASONS = \{([\s\S]*?)\};/) || [])[1] || '';
['count', 'transfer', 'unstick', 'writeoff', 'confirm', 'manual'].forEach(k => ok(new RegExp('\\b' + k + ':\\s*\\[').test(lists), 'INV_REASONS.' + k));

// ٥) GMTAsk.prompt بيدعم suggest (سلوك فعلي على DOM وهمي)
ok(/suggest: opts\.suggest/.test(ask) && /data-gmtask-suggest/.test(ask), 'GMTAsk.prompt({suggest}) ⇐ أزرار تحت الخانة');
const chipFn = ask.slice(ask.indexOf('if (input && Array.isArray(opts.suggest)'), ask.indexOf('bx.appendChild(sg);') + 20);
ok(/input\.value = t/.test(chipFn), 'نقرة على السبب بتعبّي الخانة (وبتنعدّل)');

console.log(fails ? 'FAIL ' + fails + ' / ' + (pass + fails) : 'ALL PASS (' + pass + ')'); process.exit(fails ? 1 : 0);
