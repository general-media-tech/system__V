/* (ORD-F07a) مصدر موحّد لخصائص شركات الشحن — وحدة نقية بلا DOM أو شبكة أو تخزين. */
(function (global) {
  'use strict';
  if (global.GMTCarrierProfile) return;
  const ROWS = [
    { name: 'المفتي', live: 'mufti', reader: 'mufti', transfer: true, defaultFromKey: 'orders_default_ship_from' },
    { name: 'سات', live: 'sat', reader: null, transfer: false, defaultFromKey: null },
    { name: 'بابل', live: 'babel', reader: null, transfer: false, defaultFromKey: null },
    { name: 'القدموس', live: null, reader: 'qadmous', transfer: true, defaultFromKey: 'orders_default_ship_from_qadmous' },
    { name: 'مسارات', live: null, reader: 'masarat', transfer: true, defaultFromKey: 'orders_default_ship_from_masarat' },
    { name: 'هافال', live: null, reader: null, transfer: false, defaultFromKey: null },
    { name: 'الرافدين', live: null, reader: null, transfer: false, defaultFromKey: null },
    { name: 'شوفير', live: null, reader: null, transfer: false, defaultFromKey: null, driver: true }
  ];
  const copy = row => Object.assign({}, row);
  function canon(value) {
    const raw = String(value || '').trim();
    if (/مفت/.test(raw)) return 'المفتي';
    if (/(^|\s)(سات|sat)(\s|$)|sat[ -]?cargo|سات كارغو/i.test(raw)) return 'سات';
    if (/بابل|babel/i.test(raw)) return 'بابل';
    try { if (global.GMTOffices && typeof global.GMTOffices.canonCompany === 'function') return global.GMTOffices.canonCompany(raw) || raw; } catch (_) {}
    return raw;
  }
  function get(value) {
    const name = canon(value);
    const row = ROWS.find(x => x.name === name);
    return row ? copy(row) : { name, live: null, reader: null, transfer: false, defaultFromKey: null };
  }
  function list() { return ROWS.map(copy); }
  function readers() { return ROWS.filter(x => x.reader && x.reader !== 'mufti').map(x => x.name); }
  function readerKinds() { const out = {}; ROWS.forEach(x => { if (x.reader) out[x.reader] = x.name; }); return out; }
  function transferBase() { return ROWS.filter(x => x.transfer).map(x => x.name); }
  function defaultFromKeys() { const out = {}; ROWS.forEach(x => { if (x.defaultFromKey && x.name !== 'المفتي') out[x.name] = x.defaultFromKey; }); return out; }
  function names() { return ROWS.map(x => x.name); }
  function isDriver(value) { return !!get(value).driver; }
  const API = { get, list, liveOf: value => get(value).live, readers, readerKinds, transferBase, defaultFromKeys, names, isDriver, canon };
  global.GMTCarrierProfile = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
