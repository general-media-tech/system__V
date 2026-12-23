'use strict';
/*
 * PUR-F32a: dependency-free static contract checks for B1874 ⑧–⑭.
 * These checks inspect the implementation source; they do NOT claim to run
 * SheetJS, BIFF .xls parsing, browser UI, Supabase writes, or the real supplier file.
 * Run: node files/tests/harness/t_po_proforma_b1874.js
 */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const sourcePath = path.resolve(__dirname, '../../purchase.html');
const source = fs.readFileSync(sourcePath, 'utf8');
const tests = [];
function check(name, fn) { tests.push({ name, fn }); }
function section(start, end) {
  const a = source.indexOf(start);
  assert.notEqual(a, -1, `missing start anchor: ${start}`);
  const b = end ? source.indexOf(end, a + start.length) : source.length;
  assert.notEqual(b, -1, `missing end anchor: ${end}`);
  return source.slice(a, b);
}

// ⑧ ItemNo: only code-like alphanumeric values are retained, and are attached as itemNo.
check('⑧ itemNo property is derived from model column', () => {
  assert.match(source, /itemNo:\(col\.model>=0[\s\S]{0,300}\?String\(gv\(r,col\.model\)\)/);
});
check('⑧ numeric row numbers are excluded from product ItemNo', () => {
  assert.match(source, /\[A-Za-z\\u0600-\\u06FF\][\s\S]{0,100}&&\/\\d\/\.test/);
});
check('⑧ item code remains available to matching path', () => {
  assert.match(source, /if\(row\.itemNo\)[\s\S]{0,220}how:'itemno'/);
});

// ⑨ Merge key includes ItemNo (when present) and net cost; different prices stay separate.
check('⑨ duplicate merge key includes normalized ItemNo or normalized name', () => {
  assert.match(source, /const _mk=x=>\(x\.itemNo\?'#'\+x\.itemNo\.toLowerCase\(\):x\.name\.toLowerCase\(\)\.replace\(\/\\s\+\/g,' '\)\)/);
});
check('⑨ duplicate merge key includes netCost', () => {
  assert.match(source, /_mk=x=>[\s\S]{0,240}\+'@'\+\(Number\(x\.netCost\)\|\|0\)/);
});
check('⑨ only identical merge keys have quantities summed', () => {
  assert.match(source, /if\(f\)\{ f\.qty\+=x\.qty/);
});
check('⑨ remaining duplicate-name warning is not the merge key', () => {
  assert.match(source, /أسطر مكرّرة بالفاتورة[\s\S]{0,220}راجعها/);
});

// ⑩ wholePrice flows from Excel row to saved invoice snapshot.
check('⑩ parser reads wholePrice from mapped whole column', () => {
  assert.match(source, /wholePrice:num\(col\.whole\)/);
});
check('⑩ cart import preserves the row wholePrice', () => {
  assert.match(source, /wholePrice:Number\(row\.wholePrice\)\|\|_priceSeed\(prod\)\.wholePrice/);
});
check('⑩ saved snapshot writes whole_price from wholePrice', () => {
  assert.match(source, /whole_price:i\.wholePrice/);
});

// ⑬ second-sheet selection is explicit and bounded to existing sheet list.
check('⑬ processExcel accepts sheetIdx', () => {
  assert.match(source, /async function processExcel\(file,sheetIdx\)/);
});
check('⑬ selected sheet index is clamped and read by SheetNames', () => {
  assert.match(source, /const _si=Math\.max\(0,Math\.min\(sheetIdx\|0,wb\.SheetNames\.length-1\)\)/);
  assert.match(source, /wb\.Sheets\[wb\.SheetNames\[_si\]\]/);
});
check('⑬ sheet selector reprocesses selected sheet', () => {
  assert.match(source, /processExcel\(window\._exFile,parseInt\(sh\.value,10\)\)/);
});

// ⑫ no-header mapping bar and learning hook.
check('⑫ missing-header path synthesizes column labels', () => {
  assert.match(source, /if\(L&&window\.GMTXlMap&&!\(L\.headerIdx>=0&&\(L\.hdr\|\|\[\]\)\.length\)/);
});
check('⑫ mapping bar exists for header or synthetic no-header sample', () => {
  assert.match(source, /if\(L&&window\.GMTXlMap&&\(L\.headerIdx>=0\|\|_noHdr\)/);
  assert.match(source, /mb\.id='excel-map-bar'/);
});
check('⑫ user correction rebuilds preview with override', () => {
  assert.match(source, /L\.changed=true;_exBuild\(c\)/);
});
check('⑫ corrected map is sent to learning store on import', () => {
  assert.match(source, /GMTXlMap\.save\(L\.sig,L\.used\|\|L\.col/);
});

// ⑭ BIFF DrawingGroup: record 0xEB is concatenated with following CONTINUE 0x3C.
check('⑭ BIFF parser declares MSODRAWINGGROUP/CONTINUE contract', () => {
  assert.match(source, /MSODRAWINGGROUP \(0xEB\)[\s\S]{0,130}CONTINUE \(0x3C\)/);
});
check('⑭ DrawingGroup record 0x00EB is extracted', () => {
  assert.match(source, /if\(rec===0x00EB\)[\s\S]{0,140}inm=true/);
});
check('⑭ CONTINUE records are appended while drawing group is active', () => {
  assert.match(source, /else if\(rec===0x003C && inm\)/);
});

// ⑪ owner decision: net_cost is minimum sale price; cost_price is actual purchase cost.
check('⑪ _priceSeed reads the minimum sale price from products.net_cost', () => {
  const priceSeed = section('function _priceSeed(p)', 'function _tokKey');
  assert.match(priceSeed, /minPrice:Number\(p&&p\.net_cost\)\|\|l\.min\|\|0/);
});
check('⑪ saving the invoice writes minPrice to net_cost, not cost_price', () => {
  const save = section('if(item.minPrice>0)payload.net_cost=item.minPrice;', 'instPayloads.push');
  assert.match(save, /payload\.net_cost=item\.minPrice/);
  assert.match(save, /payload\.cost_price=(?:_avgIns\([^)]*\)\|\|)?item\.unitPrice/);   /* (PUR-F52b) أكتر من سطر لنفس المنتج ⇐ الوسطي، وإلّا سعر السطر */
});
check('⑪ persisted invoice line keeps the minimum sale price in min_price', () => {
  assert.match(source, /min_price:c\.minPrice/);
});

// Historical invoice snapshot contract: assert the existing path still contains all relevant fields.
check('historical snapshot retains qty and unit price', () => {
  const snap = section('items_snapshot:d_items_ref.map', 'const invDataForBuild');
  assert.match(snap, /qty:i\.qty/);
  assert.match(snap, /unit_price:i\.unitPrice/);
});
check('historical snapshot retains origin/min/whole/sale price fields', () => {
  const snap = section('items_snapshot:d_items_ref.map', 'const invDataForBuild');
  for (const field of ['orig_unit_price', 'min_price', 'whole_price', 'sale_price']) assert.ok(snap.includes(field), `snapshot misses ${field}`);
});
check('historical snapshot retains notes and is_new marker', () => {
  const snap = section('items_snapshot:d_items_ref.map', 'const invDataForBuild');
  assert.match(snap, /notes:i\.notes/);
  assert.match(snap, /is_new:i\.isNew\|\|false/);
});

let failed = 0;
for (const t of tests) {
  try { t.fn(); process.stdout.write(`PASS ${t.name}\n`); }
  catch (e) { failed++; process.stdout.write(`FAIL ${t.name}\n  ${e.message}\n`); }
}
process.stdout.write(`\n${tests.length - failed}/${tests.length} static checks passed.\n`);
process.stdout.write('NOT RUN: synthetic XLS/XLSX fixture execution, browser/Playwright acceptance, t_po_* suite, t_owner_patterns, syntax.js, real SHIXIN .xls and BIFF image decoding.\n');
process.exitCode = failed ? 1 : 0;
