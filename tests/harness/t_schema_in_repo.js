// (INV-F07 · K-02) سكيمة المخزون بالمستودع: كلّ RPC/مشغّل مخزون بيستعمله النظام إله تعريف بملفّات tools/، والنسخة الحيّة ما اتعدّلت بإيد (بصمة الجسم)
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const R = path.join(__dirname, '../..'); let fails = 0, pass = 0; const ok = (c, m) => { console.log((c ? '  ✔ ' : '  ✘ ') + m); if (c) pass++; else fails++; };
const ls = (...g) => cp.execFileSync('git', ['-c', 'core.quotePath=false', 'ls-files', '-co', '--exclude-standard', ...g], { cwd: R, maxBuffer: 1e8 }).toString().split('\n').filter(Boolean);
const sql = ls('tools/*.sql', 'tools/**/*.sql').map(f => fs.readFileSync(path.join(R, f), 'utf8')).join('\n');
const has = f => new RegExp('function\\s+(public\\.)?' + f + '\\s*\\(', 'i').test(sql);
const snap = fs.readFileSync(path.join(R, 'tools/sql/_live_snapshot/stock_core_20261222.sql'), 'utf8');
const re = /-- md5: (\w+) ([0-9a-f]{32})[\s\S]*?AS \$function\$([\s\S]*?)\$function\$/g; let m, k = 0, bad = [];
while ((m = re.exec(snap))) { k++; if (crypto.createHash('md5').update(m[3].replace(/\s+/g, '')).digest('hex') !== m[2]) bad.push(m[1]); }
ok(k === 9 && !bad.length, 'النسخة الحيّة: ' + k + ' دوالّ ببصمة مطابقة للقاعدة ' + bad.join(' '));
const used = new Set(); ls('*.html', '*.js').filter(f => !/^(tests|tools|docs)\/|whatsnew|btnindex/.test(f)).forEach(f => { const s = fs.readFileSync(path.join(R, f), 'utf8'); for (const x of s.matchAll(/rpc[\/(]\s*['"`]?((?:add|deduct)_branch_stock|next_stock_transfer_number|gmt_stock_\w+|gmt_stocktake_\w+|gmt_product_relink)/g)) used.add(x[1]); });
const miss = [...used].filter(f => !has(f)); ok(used.size >= 8 && !miss.length, used.size + ' دالّة مخزون بتناديها الصفحات — كلّها إلها تعريف بالمستودع ' + miss.join(' '));
const trg = ['trg_products_stock_log', 'trg_products_stock_log_ins', 'trg_sm_no_delete', 'trg_sm_no_update', 'trg_sti_fill_price', 'trg_products_transit_guard', 'trg_import_log_transit_sync', 'trg_import_log_guard'].filter(t => !new RegExp('create[^;]*trigger\\s+' + t + '\\b', 'i').test(sql)); ok(!trg.length, 'مشغّلات المخزون الـ8 مكتوبة ' + trg.join(' '));
ok(/table if not exists public\.period_locks/.test(snap) && has('gmt_is_locked'), 'قفل الفترات (period_locks + gmt_is_locked)');
for (const f of ['inv_f02_receive_atomic.sql', 'inv_d06f_deficit_push.sql']) { const s = fs.readFileSync(path.join(R, 'tools/sql', f), 'utf8'); ok(/بانتظار موافقة المالك|انطبّق ٢٣ ك١/.test(s) && /التراجع/.test(s) && /^select /m.test(s) && !/^\s*drop /mi.test(s), f + ': حالته مكتوبة (انطبّق/بانتظار الموافقة) + فحص قبل + تراجع مكتوب'); }
console.log(fails ? `FAIL ${fails} / ${pass + fails}` : `ALL PASS (${pass})`); process.exit(fails ? 1 : 0);
