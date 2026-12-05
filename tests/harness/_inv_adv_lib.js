// أدوات مشتركة لاختبارات «INV-F13» العدائية (t_inv_adv_*.js) — لا اختبار هنا.
const H = require('./h.js');
function mkRunner(title) {
  const st = { pass: 0, fails: 0, failed: [] };
  const ok = (c, m, extra) => { const good = !!c; console.log((good ? 'PASS ' : 'FAIL ') + m + (good || extra === undefined ? '' : '  ⟶ ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)))); if (good) st.pass++; else { st.fails++; st.failed.push(m); } return good; };
  const done = () => { console.log('\n' + title + ': ' + (st.fails ? `FAIL ${st.fails} / ${st.pass + st.fails}` : `ALL PASS (${st.pass})`)); process.exit(st.fails ? 1 : 0); };
  return { ok, done, st };
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dump = () => H.call('/__dump', undefined, 'GET');
const prodRow = async id => (await dump()).products.find(p => String(p.id) === String(id));
const transfers = async () => (await dump()).branch_stock_transfers || [];
const items = async () => (await dump()).stock_transfer_items || [];
async function resetBase(opts) {
  opts = opts || {};
  await H.call('/__reset', {});
  await H.call('/__opts', { unique_invoices: true, drop_reply: [], fail_post: [], block_delete: [], reject_cols: [], unique_order_invoice: true, old_rpc_false: false, rls_block: [], no_pos_fn: false, sov: '2003', pos_protected: true, pos_locked: false });
  const cols = (opts.cols || [['haleb', 'حلب'], ['daraa', 'درعا']]);
  await H.call('/rest/v1/inv_columns', cols.map(([k, n], i) => ({ key_name: k, display_name: n, col_type: 'number', include_in_total: true, is_branch: true, show_form: true, show_table: true, sort_order: i })));
  await H.call('/rest/v1/gmt_users', [{ username: 'samer', display_name: 'سامر', branch_key: 'daraa', is_active: true, password_hash: 'MTIzNA==' }]);
}
async function mkProducts(n, over) {
  return await H.call('/rest/v1/products', Array.from({ length: n }, (_, i) => Object.assign({ name: `منتج عدائي ${i}`, barcode: `ADV${String(i).padStart(3, '0')}`, price: 100 + i, wholesale_price: 80, cost_price: 60, haleb: 10, daraa: 2, in_transit: {} }, typeof over === 'function' ? over(i) : (over || {}))));
}
module.exports = { H, mkRunner, sleep, dump, prodRow, transfers, items, resetBase, mkProducts };
