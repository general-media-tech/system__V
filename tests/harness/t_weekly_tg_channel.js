// (NOTIF-D01a) اختبار دالّة اختيار قناة التقرير الأسبوعي من مصدرها الفعلي.
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..', '..');
const EDGE_FILE = path.join(ROOT, 'tools', 'edge', 'gmt-weekly-tg', 'index.ts');
const FALLBACK = '-1003870992994';

if (!fs.existsSync(EDGE_FILE)) {
  console.error('BLOCKED: tools/edge/gmt-weekly-tg/index.ts غير موجود ضمن الملفات المسموح تعديلها/التسليم الحالي؛ أضِفه إلى allowlist ثم أعد تشغيل الاختبار.');
  process.exit(2);
}

const source = fs.readFileSync(EDGE_FILE, 'utf8');
function extractPickChat(text) {
  const marker = /function\s+pickChat\s*\(/g;
  const hit = marker.exec(text);
  if (!hit) throw new Error('pickChat(val, fallback) غير موجودة في دالة التقرير الأسبوعي');
  const start = hit.index;
  const openParen = text.indexOf('(', hit.index);
  const closeParen = text.indexOf(')', openParen);
  if (closeParen < 0) throw new Error('تعريف pickChat غير مكتمل');
  const openBrace = text.indexOf('{', closeParen);
  if (openBrace < 0) throw new Error('جسم pickChat غير موجود');
  let depth = 0, quote = '', line = false, block = false, escape = false;
  for (let i = openBrace; i < text.length; i++) {
    const c = text[i], next = text[i + 1];
    if (line) { if (c === '\n') line = false; continue; }
    if (block) { if (c === '*' && next === '/') { block = false; i++; } continue; }
    if (quote) { if (escape) { escape = false; continue; } if (c === '\\') { escape = true; continue; } if (c === quote) quote = ''; continue; }
    if (c === '/' && next === '/') { line = true; i++; continue; }
    if (c === '/' && next === '*') { block = true; i++; continue; }
    if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
    if (c === '{') depth++;
    if (c === '}' && --depth === 0) {
      let fn = text.slice(start, i + 1);
      // إزالة أنواع TypeScript البسيطة كي تُقيَّم الدالة النقية نفسها بـNode.
      fn = fn.replace(/\b(val|fallback)\s*:\s*(?:unknown|string|number|boolean)(?:\s*\|\s*(?:null|undefined|string|number|boolean))*/g, '$1');
      fn = fn.replace(/\)\s*:\s*(?:string|number|boolean)\s*\{/, ') {');
      return fn;
    }
  }
  throw new Error('جسم pickChat غير مغلق');
}

let pickChat;
try {
  const extracted = extractPickChat(source);
  pickChat = vm.runInNewContext('(' + extracted + ')', {});
} catch (error) {
  console.error('FAIL: تعذّر اقتطاع pickChat من index.ts:', error.message);
  process.exit(1);
}

let pass = 0, fail = 0;
function ok(value, label) {
  try { assert.ok(value, label); console.log('  ✔ ' + label); pass++; }
  catch (error) { console.error('  ✘ ' + label + ' — ' + error.message); fail++; }
}
ok(pickChat('-1001234567890', FALLBACK) === '-1001234567890', 'المعرّف السالب الصحيح يُختار');
ok(pickChat('1234567890123', FALLBACK) === '1234567890123', 'المعرّف الرقمي الموجب الصحيح يُختار');
ok(pickChat('-12345', FALLBACK) === '-12345', 'الحد الأدنى لطول المعرّف يُقبل');
ok(pickChat('-12345678901234567890', FALLBACK) === '-12345678901234567890', 'الحد الأعلى لطول المعرّف يُقبل');
ok(pickChat('', FALLBACK) === FALLBACK, 'النص الفارغ يرجع لقناة الأدمن');
ok(pickChat(null, FALLBACK) === FALLBACK, 'القيمة null ترجع لقناة الأدمن');
ok(pickChat(undefined, FALLBACK) === FALLBACK, 'القيمة undefined ترجع لقناة الأدمن');
ok(pickChat('@reports_channel', FALLBACK) === FALLBACK, 'اسم @ لا يُقبل في التقرير الأسبوعي');
ok(pickChat('1234', FALLBACK) === FALLBACK, 'المعرّف القصير يُرفض');
ok(pickChat('not-a-chat', FALLBACK) === FALLBACK, 'النص غير الرقمي يرجع لقناة الأدمن');
ok(pickChat('-1001234567890\n', FALLBACK) === FALLBACK, 'المعرّف المحقون بسطر جديد يُرفض');
console.log(fail ? `FAIL ${fail} / ${pass + fail}` : `ALL PASS (${pass})`);
process.exitCode = fail ? 1 : 0;
