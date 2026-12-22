/* (POS-D09q) نواة الماسح: مطابقة باركود/تحليل سيريال/قائمة ومسودّة وإجراءات؛ بلا DOM أو شبكة أو كتابة مخزون. */
(function (global) {
  'use strict';
  if (global.GMTAdminScan) return;

  function latinDigits(value) {
    return String(value == null ? '' : value)
      .replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 0x660))
      .replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 0x6F0));
  }
  function normBarcode(value) {
    let s = latinDigits(value).trim().toUpperCase().replace(/[\s\-_.:／/]/g, '');
    if (/^\d+$/.test(s)) s = s.replace(/^0+(?=\d)/, '');
    return s;
  }
  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function create(opts) {
    opts = opts || {};
    const products = Array.isArray(opts.products) ? opts.products.slice() : [];
    const resolveSerial = typeof opts.resolveSerial === 'function' ? opts.resolveSerial : function () { return null; };
    const branch = String(opts.branch || opts.branchKey || 'x');
    const storage = opts.storage || (function () { try { return global.localStorage; } catch (_) { return null; } })();
    const storageKey = 'gmt_ascan_' + branch;
    let items = [], undoStack = [], actions = [];

    function snapshot() { undoStack.push(clone(items)); if (undoStack.length > 30) undoStack.shift(); }
    function productMatches(raw) {
      const key = normBarcode(raw); if (!key) return [];
      return products.filter(p => {
        const b = normBarcode(p && p.barcode);
        const alt = Array.isArray(p && p.barcodes) ? p.barcodes.map(normBarcode) : [];
        const mk = normBarcode(p && p.maker_barcode);   /* (INV-F40a) باركود الشركة المصنِّعة (تطابق تامّ) */
        return (b && b === key) || alt.includes(key) || (mk && mk === key);
      });
    }
    function addLine(data) {
      const key = String(data.key);
      const old = items.find(x => x.key === key);
      snapshot();
      if (old) { old.qty = Number(old.qty || 0) + 1; old.at = Date.now(); items = [old].concat(items.filter(x => x !== old)); persist(); return { type: 'dup', item: clone(old), items: list() }; }
      const item = Object.assign({ key, qty: 1, at: Date.now() }, data);
      items.unshift(item);
      persist();
      return { type: data.serial ? 'serial-new' : (data.pid != null ? 'product' : 'serial-new'), item: clone(item), items: list() };
    }
    function classifySerial(candidate, resolved) {
      if (resolved && resolved.status && String(resolved.status) !== 'in_stock') {
        return { type: 'serial-sold', code: candidate.code, candidate: clone(candidate), serial: clone(resolved), items: list() };
      }
      const p = resolved && (resolved.product || resolved.item || resolved.product_id) ? (resolved.product || resolved.item || products.find(x => String(x.id) === String(resolved.product_id))) : null;
      const line = { key: 'serial:' + candidate.code, code: candidate.code, kind: candidate.kind, serial: true, serialStatus: resolved && resolved.status || 'new' };
      if (p) { line.pid = p.id; line.product = clone(p); line.name = p.name || p.product_name || candidate.code; }
      else line.name = candidate.code;
      return addLine(line);
    }
    function add(raw) {
      const value = latinDigits(raw).trim();
      if (!value) return { type: 'unknown', reason: 'empty', items: list() };
      const matches = productMatches(value);
      if (matches.length === 1) {
        const p = matches[0];
        return addLine({ key: 'product:' + String(p.id), pid: p.id, name: p.name || p.product_name || '', barcode: p.barcode || value, product: clone(p) });
      }
      if (matches.length > 1) return { type: 'pick', reason: 'ambiguous-product', candidates: matches.map(p => ({ id: p.id, name: p.name || p.product_name || '', barcode: p.barcode || '' })), items: list() };
      const serialApi = global.GMTSerial;
      if (!serialApi || typeof serialApi.parse !== 'function') return { type: 'unknown', raw: value, reason: 'serial-parser-unavailable', items: list() };
      const parsed = serialApi.parse(value);
      if (!parsed || !Array.isArray(parsed.candidates) || !parsed.candidates.length) return { type: 'unknown', raw: value, reason: 'no-match', items: list() };
      if (!parsed.clear || parsed.candidates.length !== 1 || !parsed.candidates[0].sure) return { type: 'pick', raw: value, candidates: clone(parsed.candidates), items: list() };
      const candidate = parsed.candidates[0];
      let resolved;
      try { resolved = resolveSerial(candidate.code, candidate); } catch (e) { return { type: 'unknown', code: candidate.code, reason: (e && e.message) || 'resolve-failed', items: list() }; }
      if (resolved && typeof resolved.then === 'function') {
        return resolved.then(result => classifySerial(candidate, result), e => ({ type: 'unknown', code: candidate.code, reason: (e && e.message) || 'resolve-failed', items: list() }));
      }
      return classifySerial(candidate, resolved);
    }
    function choose(candidate) {
      if (!candidate || !candidate.code) return { type: 'pick', candidates: [], items: list() };
      let resolved;
      try { resolved = resolveSerial(candidate.code, candidate); } catch (e) { return { type: 'unknown', code: candidate.code, reason: (e && e.message) || 'resolve-failed', items: list() }; }
      if (resolved && typeof resolved.then === 'function') return resolved.then(r => classifySerial(candidate, r));
      return classifySerial(candidate, resolved);
    }
    function list() { return clone(items); }
    function inc(key) { const x = items.find(x => x.key === String(key)); if (!x) return false; snapshot(); x.qty = Number(x.qty || 0) + 1; x.at = Date.now(); items = [x].concat(items.filter(y => y !== x)); persist(); return true; }
    function dec(key) { const x = items.find(x => x.key === String(key)); if (!x) return false; snapshot(); x.qty = Math.max(0, Number(x.qty || 0) - 1); if (!x.qty) items = items.filter(y => y !== x); persist(); return true; }
    function remove(key) { const x = items.find(x => x.key === String(key)); if (!x) return false; snapshot(); items = items.filter(y => y !== x); persist(); return true; }
    function clear() { if (!items.length) return false; snapshot(); items = []; persist(); return true; }
    function undo() { if (!undoStack.length) return false; items = undoStack.pop(); persist(); return true; }
    function persist() {
      try { if (storage && typeof storage.setItem === 'function') storage.setItem(storageKey, JSON.stringify({ version: 1, branch, items })); return true; }
      catch (_) { return false; }
    }
    function restore() {
      try {
        if (!storage || typeof storage.getItem !== 'function') return false;
        const raw = storage.getItem(storageKey); if (!raw) return false;
        const data = JSON.parse(raw);
        if (!data || data.version !== 1 || String(data.branch) !== branch || !Array.isArray(data.items)) return false;
        items = data.items.filter(x => x && typeof x.key === 'string' && Number(x.qty) > 0).map(x => Object.assign({}, x, { qty: Number(x.qty) }));
        undoStack = []; return true;
      } catch (_) { return false; }
    }
    function registerAction(action) {
      if (!action || !action.id || !action.label || typeof action.run !== 'function') return false;
      const id = String(action.id);
      actions = actions.filter(x => x.id !== id);
      actions.push({ id, label: String(action.label), icon: String(action.icon || ''), when: typeof action.when === 'function' ? action.when : () => true, run: action.run });
      return true;
    }
    function availableActions() { const current = list(); return actions.filter(a => { try { return !!a.when(current); } catch (_) { return false; } }).map(a => ({ id: a.id, label: a.label, icon: a.icon })); }
    async function runAction(id) {
      const a = actions.find(x => x.id === String(id));
      if (!a || typeof a.run !== 'function') return { ok: false, error: 'action-unavailable' };
      const current = list();
      try { if (!a.when(current)) return { ok: false, error: 'action-not-applicable' }; return { ok: true, result: await a.run(current) }; }
      catch (e) { return { ok: false, error: (e && e.message) || String(e) }; }
    }
    function exportDraft() { return { version: 1, branch, items: list() }; }
    restore();
    return { add, choose, list, inc, dec, remove, clear, undo, persist, restore, exportDraft, registerAction, availableActions, runAction, storageKey, normBarcode };
  }
  const api = { create, normBarcode, latinDigits };
  global.GMTAdminScan = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
