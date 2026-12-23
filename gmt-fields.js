/* ═══════════════════════════════════════════════════════════════════════════
   gmt-fields.js — GMTFields: مصدر واحد للكلفة والمخزون والفروع (SH-D01a · الدراسة docs/studies/SH-D01.md)
   «كلّ صفحة بتحسب الكلفة بطريقتها» ⇐ مكوّن واحد. هالمرحلة: المكوّن فقط — بلا ترحيل أيّ صفحة (المرحلتان b/c).
     GMTFields.cost(p)        كلفة المنتج: cost_price>0 وإلّا 0 — غير الأدمن ⇒ null (لا ربح خاطئ)
                              ⚠️ (CAT-D02 · TASK-A0594) net_cost = «الحدّ الأدنى للبيع» مو كلفة ⇐ ما عاد بديل عنها
     GMTFields.raw(p)         نفس الكلفة بلا بوّابة ولا تقريب (للحسابات الداخلية اللي صفحتها أصلاً للأدمن)
     GMTFields.costAt(it, p)  كلفة يوم البيع: invoice_items.cost_price>0 أوّلاً ثمّ cost(p)
     GMTFields.stock(p, key)  كمّية فرع (Number||0)
     GMTFields.total(p)       مجموع الفروع غير المحذوفة (GMTBranch.keys('stock'))
     GMTFields.branches()     [{key,name,…}] من inv_columns عبر GMTBranch.list()
   لا يلمس gmt-core.js. بلا GMTRole ⇒ يُعامَل «غير أدمن».
   ═══════════════════════════════════════════════════════════════════════════ */
(function (g) {
  'use strict';
  if (g.GMTFields) return;
  function num(x) { var n = Number(x); return isFinite(n) ? n : 0; }
  function r2(n) { return Math.round(n * 100) / 100; }
  function isAdmin() { try { return !!(g.GMTRole && typeof g.GMTRole.isAdmin === 'function' && g.GMTRole.isAdmin()); } catch (_) { return false; } }
  function rawCost(p) {
    if (!p) return 0;
    return r2(raw(p));
  }
  function raw(p) { var c = p ? num(p.cost_price) : 0; return c > 0 ? c : 0; }
  function cost(p) { return isAdmin() ? rawCost(p) : null; }
  function costAt(item, p) {
    if (!isAdmin()) return null;
    var at = item && num(item.cost_price);
    return at > 0 ? r2(at) : rawCost(p);
  }
  function stock(p, key) { return p ? num(p[key]) : 0; }
  function branchKeys() { try { return g.GMTBranch && g.GMTBranch.keys ? g.GMTBranch.keys('stock') : []; } catch (_) { return []; } }
  function total(p) {
    if (!p) return 0; var t = 0, ks = branchKeys();
    for (var i = 0; i < ks.length; i++) { var k = ks[i]; if (g.GMTBranch && g.GMTBranch.isGone && g.GMTBranch.isGone(k)) continue; t += num(p[k]); }
    return t;
  }
  function branches() { try { return g.GMTBranch && g.GMTBranch.list ? g.GMTBranch.list('stock') : []; } catch (_) { return []; } }
  g.GMTFields = { cost: cost, costAt: costAt, stock: stock, total: total, branches: branches, raw: raw, _rawCost: rawCost };
})(window);
