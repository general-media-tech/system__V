'use strict';

// تقرير قراءة فقط. لا تُضمَّن عناوين قاعدة أو مفاتيح داخل المستودع.
const SAFE_KEY = /^[a-z][a-z0-9_]*$/;
const INV_COLUMNS_SELECT = 'key_name,display_name,is_branch,show_table,include_in_total,sort_order';

function asArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try { const parsed = JSON.parse(value); return Array.isArray(parsed) ? parsed : []; } catch (_) { return []; }
  }
  return [];
}

function itemList(record) {
  if (!record || typeof record !== 'object') return { items: [], found: false, field: '' };
  for (const field of ['items_snapshot', 'items', 'lines', 'rows']) {
    const rows = asArray(record[field]);
    if (rows.length) return { items: rows, found: true, field };
  }
  return { items: [], found: false, field: '' };
}

function itemId(item) {
  if (!item || typeof item !== 'object') return '';
  const productId = item.product_id;
  const value = productId !== undefined && productId !== null && productId !== '' ? productId : item.id;
  return value === undefined || value === null || value === '' ? '' : String(value);
}
function itemBarcode(item) { return String((item && item.barcode) || '').trim(); }
function itemQty(item) {
  const value = Number(item && item.qty);
  return Number.isFinite(value) ? value : 0;
}
function stableKey(item, index) {
  const id = itemId(item);
  if (id) return 'id:' + id;
  const barcode = itemBarcode(item);
  if (barcode) return 'bc:' + barcode;
  return 'row:' + index;
}
function indexProducts(prodById) {
  const rows = prodById instanceof Map ? Array.from(prodById.values()) :
    Array.isArray(prodById) ? prodById : Object.values(prodById || {});
  const byId = Object.create(null), byBarcode = Object.create(null);
  rows.forEach(product => {
    if (!product || typeof product !== 'object') return;
    if (product.id !== undefined && product.id !== null && product.id !== '') byId[String(product.id)] = product;
    const barcode = String(product.barcode || '').trim();
    if (barcode) byBarcode[barcode] = product;
  });
  return { byId, byBarcode };
}

// مطابقة صارمة: ID أولاً؛ الباركود فقط إذا كان ID غير موجود.
function classify(po, children, prodById, srcCol) {
  const parentItems = itemList(po).items;
  const childRows = Array.isArray(children) ? children : [];
  const { byId, byBarcode } = indexProducts(prodById);
  const rows = [];
  const parentById = Object.create(null), parentByBarcode = Object.create(null);
  const parentMeta = [];
  const childTotals = Object.create(null), childOnly = Object.create(null);

  if (!parentItems.length) {
    Object.defineProperty(rows, 'warn', { value: 'بنية غير متوقّعة: لم تُوجد بنود في بنية الأوردر المعروفة', enumerable: false });
    return rows;
  }

  parentItems.forEach((item, index) => {
    const id = itemId(item), barcode = itemBarcode(item);
    const meta = { item, key: stableKey(item, index), id, barcode, index };
    parentMeta.push(meta);
    if (id) parentById[id] = meta;
    else if (barcode) parentByBarcode[barcode] = meta;
  });

  function parentFor(item) {
    const id = itemId(item), barcode = itemBarcode(item);
    if (id) return parentById[id] || null;
    return barcode ? (parentByBarcode[barcode] || null) : null;
  }
  function isArrived(child) {
    return String(child && child.status || '').toLowerCase() === 'arrived' || !!(child && child.transferred === true);
  }

  childRows.filter(isArrived).forEach((child, childIndex) => {
    itemList(child).items.forEach((item, index) => {
      const parent = parentFor(item), qty = itemQty(item);
      if (parent) childTotals[parent.key] = (childTotals[parent.key] || 0) + qty;
      else {
        const key = stableKey(item, childIndex * 100000 + index);
        if (!childOnly[key]) childOnly[key] = { item, qty: 0, id: itemId(item), barcode: itemBarcode(item) };
        childOnly[key].qty += qty;
      }
    });
  });

  parentMeta.forEach(meta => {
    const item = meta.item;
    const product = (meta.id && byId[meta.id]) || (!meta.id && meta.barcode && byBarcode[meta.barcode]) || null;
    const childQty = childTotals[meta.key] || 0;
    const expected = Math.max(0, itemQty(item) - childQty);
    const columnValue = product && Object.prototype.hasOwnProperty.call(product, srcCol) ? Number(product[srcCol]) : NaN;
    const columnQty = Number.isFinite(columnValue) ? columnValue : null;
    let judgment;
    if (!product) judgment = '❓ غير مربوط';
    else if (columnQty === null) judgment = '⚠️ العمود غير متاح';
    else if (columnQty > expected) judgment = '➕ زيادة من فواتير تانية';
    else if (columnQty < expected) judgment = '⚠️ ناقص بالعمود';
    else judgment = '✅ بالعمود كامل';
    rows.push({
      section: 'parent', productId: product ? String(product.id || '') : meta.id,
      barcode: meta.barcode, name: String((item && item.name) || (product && product.name) || '—'),
      parentQty: itemQty(item), childQty, columnQty, expectedQty: expected, judgment
    });
  });

  Object.keys(childOnly).forEach(key => {
    const part = childOnly[key];
    const product = (part.id && byId[part.id]) || (!part.id && part.barcode && byBarcode[part.barcode]) || null;
    const value = product && Object.prototype.hasOwnProperty.call(product, srcCol) ? Number(product[srcCol]) : NaN;
    rows.push({
      section: 'childOnly', productId: product ? String(product.id || '') : part.id,
      barcode: part.barcode, name: String((part.item && part.item.name) || (product && product.name) || '—'),
      parentQty: 0, childQty: part.qty, columnQty: Number.isFinite(value) ? value : null,
      expectedQty: 0, judgment: 'بالجزئية ومش بالأمّ'
    });
  });
  return rows;
}

function parseArgs(argv) {
  const out = { po: '', src: '', json: false };
  for (const arg of argv || []) {
    if (arg === '--json') out.json = true;
    else if (arg.startsWith('--po=')) out.po = arg.slice(5).trim();
    else if (arg.startsWith('--src=')) out.src = arg.slice(6).trim();
    else if (!arg.startsWith('--') && !out.po) out.po = arg.trim();
  }
  return out;
}
function safeText(value) { return String(value == null ? '' : value).replace(/[\r\n\t]/g, ' ').trim(); }
function inFilter(values) { return 'in.(' + values.map(value => encodeURIComponent(String(value))).join(',') + ')'; }
function eqPath(table, field, value, select, limit) {
  return table + '?' + field + '=eq.' + encodeURIComponent(String(value)) + '&select=' + select + '&limit=' + (limit || 2);
}

async function run() {
  const MU = String(process.env.MU || '').trim();
  const K = String(process.env.K || '').trim();
  if (!MU || !K) {
    process.stderr.write('حدّد MU و K (رابط Supabase ومفتاح القراءة)\n');
    process.exitCode = 2;
    return;
  }
  let base;
  try {
    const parsed = new URL(MU);
    if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('protocol');
    base = MU.replace(/\/+$/, '');
  } catch (_) {
    process.stderr.write('قيمة MU غير صالحة؛ أدخل رابط Supabase الأساسي.\n');
    process.exitCode = 2;
    return;
  }

  const args = parseArgs(process.argv.slice(2));
  if (!args.po) {
    process.stderr.write('حدّد الأوردر: node tools/audit/po_transit_report.js --po=<رقم> [--src=<عمود>] [--json]\n');
    process.exitCode = 2;
    return;
  }
  if (args.src && !SAFE_KEY.test(args.src)) {
    process.stderr.write('قيمة --src غير صالحة؛ اسم العمود يجب أن يكون مفتاحاً بسيطاً.\n');
    process.exitCode = 2;
    return;
  }

  const headers = { apikey: K, Authorization: 'Bearer ' + K };
  const warnings = [];
  async function get(path) {
    const response = await fetch(base + '/rest/v1/' + path, { headers });
    const body = await response.text();
    let data = null;
    try { data = body ? JSON.parse(body) : null; } catch (_) { data = null; }
    if (!response.ok) return { ok: false, data: null, error: (data && (data.message || data.details || data.hint)) || ('HTTP ' + response.status) };
    return { ok: true, data };
  }

  const parentSelect = 'id,inv_number,status,source_branch,dest_branch,parent_po,transferred,items_snapshot'; // حقول F15b المؤكدة فقط؛ لا نقرأ بيانات الأسعار.
  let parentResult = await get(eqPath('import_log', 'inv_number', args.po, parentSelect, 2));
  if (parentResult.ok && (!Array.isArray(parentResult.data) || !parentResult.data.length)) {
    parentResult = await get(eqPath('import_log', 'id', args.po, parentSelect, 2));
  }
  if (!parentResult.ok) {
    process.stderr.write('تعذّرت قراءة الأوردر: ' + parentResult.error + '\n');
    process.exitCode = 1;
    return;
  }
  if (!Array.isArray(parentResult.data) || parentResult.data.length !== 1) {
    const message = 'الأوردر غير موجود أو رقمُه غير فريد: ' + safeText(args.po);
    if (args.json) process.stdout.write(JSON.stringify({ found: false, po: safeText(args.po), warnings: [message] }, null, 2) + '\n');
    else process.stdout.write(message + '\n');
    process.exitCode = 1;
    return;
  }
  const parent = parentResult.data[0];
  const poNumber = String(parent.inv_number || args.po);

  // العمود المصرّح به صراحةً له الأولوية؛ وإلا نستخدم المصدر المسجّل بالأوردر.
  // «europe» هو الاحتياطي المعلن في الحزمة عندما لا يحتوي الأوردر مصدرًا.
  const columnsResult = await get('inv_columns?select=' + INV_COLUMNS_SELECT + '&order=sort_order.asc&limit=200');
  const availableColumns = columnsResult.ok && Array.isArray(columnsResult.data) ? columnsResult.data : [];
  if (!columnsResult.ok) warnings.push('تعذّر قراءة inv_columns للتحقّق من اسم العمود: ' + columnsResult.error);
  const sourceBranch = String(parent.source_branch || '').trim().toLowerCase();
  let sourceColumn = args.src || sourceBranch || 'europe';
  const sourceSelection = args.src ? 'argument' : sourceBranch ? 'import_log.source_branch' : 'default:europe';
  if (!SAFE_KEY.test(sourceColumn)) {
    process.stderr.write('اسم عمود المصدر مفقود أو غير صالح.\n');
    process.exitCode = 1;
    return;
  }
  const columnKeys = availableColumns.map(row => String(row && row.key_name || '').trim()).filter(key => SAFE_KEY.test(key));
  if (columnKeys.length && !columnKeys.includes(sourceColumn)) {
    warnings.push('العمود ' + sourceColumn + ' غير ظاهر في inv_columns؛ سيُختبر مباشرةً بقراءة products دون تبديله تخمينًا.');
  }

  const childPath = 'import_log?parent_po=eq.' + encodeURIComponent(poNumber) + '&select=inv_number,status,transferred,items_snapshot&limit=2000';
  const childResult = await get(childPath);
  const children = childResult.ok && Array.isArray(childResult.data) ? childResult.data : [];
  if (!childResult.ok) warnings.push('تعذّرت قراءة الفواتير الجزئية: ' + childResult.error);

  const parentItems = itemList(parent).items;
  const ids = [...new Set(parentItems.map(itemId).filter(Boolean))];
  const barcodes = [...new Set(parentItems.filter(item => !itemId(item)).map(itemBarcode).filter(Boolean))];
  children.filter(child => String(child.status || '').toLowerCase() === 'arrived' || child.transferred === true).forEach(child => {
    itemList(child).items.forEach(item => {
      const id = itemId(item), barcode = itemBarcode(item);
      if (id && !ids.includes(id)) ids.push(id);
      else if (!id && barcode && !barcodes.includes(barcode)) barcodes.push(barcode);
    });
  });

  const products = [];
  async function loadProducts(field, values) {
    for (let i = 0; i < values.length; i += 100) {
      const batch = values.slice(i, i + 100);
      const query = 'products?' + field + '=' + inFilter(batch) + '&select=id,name,barcode,' + sourceColumn + '&limit=100';
      const result = await get(query);
      if (result.ok && Array.isArray(result.data)) products.push(...result.data);
      else if (!result.ok) warnings.push('تعذّرت قراءة المنتجات بواسطة ' + field + ': ' + result.error);
    }
  }
  await loadProducts('id', ids);
  await loadProducts('barcode', barcodes);
  const unique = new Map();
  products.forEach(product => {
    const key = product && product.id != null ? String(product.id) : String(product && product.barcode || '');
    if (key) unique.set(key, product);
  });
  const rows = classify(parent, children, unique, sourceColumn);
  if (rows.warn) warnings.push(rows.warn);
  const parentRows = rows.filter(row => row.section === 'parent');
  const childOnlyRows = rows.filter(row => row.section === 'childOnly');
  const totals = parentRows.reduce((acc, row) => {
    acc.parent += row.parentQty;
    acc.children += row.childQty;
    if (row.columnQty !== null) acc.column += row.columnQty;
    acc.rows += 1;
    return acc;
  }, { parent: 0, children: 0, column: 0, rows: 0 });
  const report = {
    found: true,
    po: { number: poNumber, status: safeText(parent.status), sourceBranch: safeText(sourceBranch), destinationBranch: safeText(parent.dest_branch) },
    sourceColumn, sourceSelection, defaultSourceColumn: 'europe', rows: parentRows, childOnly: childOnlyRows, totals, warnings
  };

  if (args.json) {
    process.stdout.write(JSON.stringify(report, null, 2) + '\n');
    return;
  }
  process.stdout.write('تقرير مطابقة أوردر: ' + safeText(poNumber) + '\n');
  process.stdout.write('الحالة: ' + (report.po.status || '—') + ' | المصدر: ' + (sourceBranch || 'غير محدد') + ' | العمود: ' + sourceColumn + ' (' + sourceSelection + ') | الوجهة: ' + (report.po.destinationBranch || '—') + '\n\n');
  process.stdout.write('بنود الأوردر الأب\nالمنتج | الأمّ | الجزئيات الواصلة | العمود | الحكم\n');
  parentRows.forEach(row => process.stdout.write([safeText(row.name), row.parentQty, row.childQty, row.columnQty === null ? '—' : row.columnQty, row.judgment].join(' | ') + '\n'));
  process.stdout.write('\nبالجزئية ومش بالأمّ\n');
  if (!childOnlyRows.length) process.stdout.write('لا توجد بنود إضافية في الفواتير الجزئية.\n');
  else childOnlyRows.forEach(row => process.stdout.write([safeText(row.name), row.childQty, row.columnQty === null ? '—' : row.columnQty, row.judgment].join(' | ') + '\n'));
  process.stdout.write('\nالمجاميع: بنود ' + totals.rows + ' | كمية الأمّ ' + totals.parent + ' | كمية الجزئيات الواصلة ' + totals.children + ' | العمود ' + totals.column + '\n');
  if (warnings.length) process.stdout.write('\nملاحظات: ' + warnings.join('؛ ') + '\n');
}

module.exports = { classify, itemList, parseArgs };
if (require.main === module) run().catch(error => {
  process.stderr.write('تعذّر إنشاء التقرير: ' + (error && error.message ? error.message : String(error)) + '\n');
  process.exitCode = 1;
});
