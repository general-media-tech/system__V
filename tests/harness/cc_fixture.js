/* بيانات ثابتة لفحوص مركز القيادة: لمّا تخلص كلّ البنود الجاهزة للتنفيذ الخارجي، منزرع بنود POS و PRT من fixtures/cc_ready.json
   فوق البيانات الحالية (بالمتصفّح وبالفحص نفسه). إذا في بنود جاهزة حقيقية ⇒ ولا شي بيتغيّر. */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const F = require('./fixtures/cc_ready.json');
function data() {
  const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/command_center.json'), 'utf8'));
  D.__planted = !D.tools.some(t => t.items.some(i => i.delegable));
  if (D.__planted) for (const t of D.tools) if (F.tools[t.code]) {
    const ids = new Set(F.tools[t.code].map(i => i.id));
    t.items = t.items.filter(i => !ids.has(i.id)).concat(F.tools[t.code]);
    D.readiness[t.code] = F.readiness[t.code];
  }
  return D;
}
async function route(ctx) {
  const D = data(); if (!D.__planted) return D;
  await ctx.route('**/data/command_center.json*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(D) }));
  for (const c of Object.keys(F.ws)) await ctx.route('**/data/cc_ws/' + c + '.json*', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(F.ws[c]) }));
  return D;
}
module.exports = { data, route };
