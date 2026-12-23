#!/usr/bin/env node
/* (CAT-F05a) تدقيق صحّة صور المنتجات — قراءة فقط، دون تنزيل ملفات أو تعديلها.
   التشغيل: node tools/catalog/image_health.js [--groups "مجموعة,أخرى"] [--from fixture.json] [--md report.md] [--csv report.csv]
   لا يتجاوز قراءة البايتات 64KB للصورة، وبحدّ أقصى 6 طلبات متزامنة ومهلة 10 ثوانٍ.
*/
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..', '..');
const MAX_BYTES = 65536;
const REQUEST_TIMEOUT_MS = 10000;
const SLOW_MS = 8000;
const CONCURRENCY = 6;
const BASE_URL = 'https://general-media-tech.github.io/system__V/';

function parseImageDimensions(input) {
  const b = Buffer.isBuffer(input) ? input : Buffer.from(input || []);
  if (b.length >= 24 && b.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) && b.toString('ascii', 12, 16) === 'IHDR') {
    const width = b.readUInt32BE(16), height = b.readUInt32BE(20);
    return width > 0 && height > 0 ? { width, height, format: 'png' } : null;
  }
  if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 4 <= b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      while (i < b.length && b[i] === 0xff) i++;
      if (i >= b.length) break;
      const marker = b[i++];
      if (marker === 0xd9 || marker === 0xda) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (i + 2 > b.length) break;
      const len = b.readUInt16BE(i);
      if (len < 2 || i + len > b.length) break;
      if (marker === 0xc0 || marker === 0xc2) {
        if (len < 7) return null;
        const height = b.readUInt16BE(i + 3), width = b.readUInt16BE(i + 5);
        return width > 0 && height > 0 ? { width, height, format: marker === 0xc0 ? 'jpeg' : 'jpeg-progressive' } : null;
      }
      i += len;
    }
  }
  if (b.length >= 25 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const kind = b.toString('ascii', 12, 16);
    if (kind === 'VP8X' && b.length >= 30) {
      const width = 1 + b.readUIntLE(24, 3), height = 1 + b.readUIntLE(27, 3);
      return width > 0 && height > 0 ? { width, height, format: 'webp-vp8x' } : null;
    }
    if (kind === 'VP8L' && b[20] === 0x2f && b.length >= 25) {
      // WebP lossless: 14 بت للعرض ثم 14 بت للارتفاع، packed little-endian.
      const bits = b.readUInt32LE(21);
      const width = 1 + (bits & 0x3fff);
      const height = 1 + ((bits >>> 14) & 0x3fff);
      return width > 0 && height > 0 ? { width, height, format: 'webp-vp8l' } : null;
    }
    if (kind === 'VP8 ' && b.length >= 30 && b[23] === 0x9d && b[24] === 0x01 && b[25] === 0x2a) {
      const width = b.readUInt16LE(26) & 0x3fff, height = b.readUInt16LE(28) & 0x3fff;
      return width > 0 && height > 0 ? { width, height, format: 'webp-vp8' } : null;
    }
  }
  return null;
}
function classifyRatio(dimensions) {
  if (!dimensions || !dimensions.width || !dimensions.height) return 'unreadable';
  const ratio = dimensions.width / dimensions.height;
  return ratio > 1.6 || ratio < 0.62 ? 'poster' : 'ok';
}
function normaliseImageUrl(value) {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!raw) return '';
  try { return new URL(raw, BASE_URL).href; } catch (_) { return raw; }
}
function imageUrls(product) {
  product = product || {};
  const values = [];
  if (product.image_url) values.push(product.image_url);
  (Array.isArray(product.images) ? product.images : []).forEach(x => {
    if (typeof x === 'string') values.push(x);
    else if (x && typeof x === 'object') values.push(x.url || x.src || x.image_url || '');
  });
  return values.map(normaliseImageUrl).filter(Boolean);
}
function readBoundedBody(response, limit) {
  if (response && response.body && typeof response.body.getReader === 'function') {
    return (async () => {
      const reader = response.body.getReader(), chunks = []; let size = 0;
      try {
        while (size < limit) {
          const part = await reader.read(); if (part.done) break;
          const buf = Buffer.from(part.value); const take = buf.subarray(0, Math.max(0, limit - size));
          if (take.length) { chunks.push(take); size += take.length; }
          if (take.length < buf.length || size >= limit) { try { await reader.cancel(); } catch (_) {} break; }
        }
      } finally { try { reader.releaseLock(); } catch (_) {} }
      return Buffer.concat(chunks, size);
    })();
  }
  // لا نستخدم arrayBuffer كبديل: قد يحمّل الجسم كاملاً إذا تجاهل الخادم Range، وهذا يخالف سقف الذاكرة.
  // إذا لم تتوفّر قراءة stream محدودة، نُصنّف الصورة غير مقروءة بدلاً من تنزيلها كاملة.
  return Promise.resolve(Buffer.alloc(0));
}
async function timedFetch(fetchImpl, url, options, consume) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetchImpl(url, Object.assign({}, options || {}, { signal: controller.signal }));
    // يبقى المؤقّت فعّالاً حتى تنتهي قراءة الجسم المحدود، لا حتى وصول الترويسات فقط.
    return typeof consume === 'function' ? await consume(response) : response;
  } finally { clearTimeout(timer); }
}
async function inspectRemote(url, fetchImpl, now) {
  const started = (now || Date.now)();
  try {
    const head = await timedFetch(fetchImpl, url, { method: 'HEAD' });
    const headMs = (now || Date.now)() - started;
    if (!head || head.status !== 200) return { state: 'broken', reason: 'HEAD HTTP ' + (head && head.status || 'غير معروف'), elapsed_ms: headMs };
    const headType = head.headers && head.headers.get ? String(head.headers.get('content-type') || '').toLowerCase() : '';
    if (!headType.startsWith('image/')) return { state: 'broken', reason: 'Content-Type ليس صورة', elapsed_ms: headMs };
    const headLength = head.headers && head.headers.get ? Number(head.headers.get('content-length')) : NaN;
    // نقرأ Range دائماً لأن فحص الأبعاد يحتاج ترويسة الملف؛ ولا نحتفظ بأكثر من 64KB.
    const fetched = await timedFetch(fetchImpl, url, { method: 'GET', headers: { Range: 'bytes=0-' + (MAX_BYTES - 1) } }, async response => ({ response, bytes: await readBoundedBody(response, MAX_BYTES) }));
    const get = fetched.response, bytes = fetched.bytes;
    const elapsed = (now || Date.now)() - started;
    if (!get || (get.status !== 200 && get.status !== 206)) return { state: 'broken', reason: 'GET HTTP ' + (get && get.status || 'غير معروف'), elapsed_ms: elapsed };
    const getType = get.headers && get.headers.get ? String(get.headers.get('content-type') || '').toLowerCase() : headType;
    if (!getType.startsWith('image/')) return { state: 'broken', reason: 'GET Content-Type ليس صورة', elapsed_ms: elapsed };
    const dimensions = parseImageDimensions(bytes);
    const ratioState = classifyRatio(dimensions);
    const slow = elapsed > SLOW_MS;
    const state = ratioState === 'poster' ? 'poster' : (ratioState === 'unreadable' ? 'unreadable' : (slow ? 'slow' : 'ok'));
    const reason = state === 'poster' ? 'نسبة ' + (dimensions.width / dimensions.height).toFixed(2) + ':1' :
      state === 'unreadable' ? 'تعذّر قراءة الأبعاد' : state === 'slow' ? 'استجابة بطيئة (' + elapsed + 'ms)' : 'سليمة';
    return { state, reason, dimensions, elapsed_ms: elapsed, size_known: Number.isFinite(headLength) && headLength > 0, slow };
  } catch (e) {
    return { state: 'broken', reason: 'تعذّر الوصول: ' + String(e && e.message || e).slice(0, 100), elapsed_ms: (now || Date.now)() - started };
  }
}
function inspectFixture(url, bytesMap) {
  const encoded = bytesMap && (bytesMap[url] || bytesMap[url.replace(/^https?:\/\//, '')]);
  if (!encoded) return { state: 'unreadable', reason: 'لا توجد بايتات في fixture', dimensions: null, elapsed_ms: 0 };
  let bytes;
  try { bytes = Buffer.from(encoded, 'base64').subarray(0, MAX_BYTES); } catch (_) { bytes = Buffer.alloc(0); }
  const dimensions = parseImageDimensions(bytes), state = classifyRatio(dimensions);
  return { state, reason: state === 'poster' ? 'نسبة ' + (dimensions.width / dimensions.height).toFixed(2) + ':1' : state === 'ok' ? 'سليمة' : 'تعذّر قراءة الأبعاد', dimensions, elapsed_ms: 0 };
}
async function mapLimit(values, limit, task) {
  const out = new Array(values.length); let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, values.length) }, async () => {
    while (true) { const i = next++; if (i >= values.length) return; out[i] = await task(values[i], i); }
  }));
  return out;
}
function selectProducts(rows, groups) {
  const selected = Array.isArray(groups) && groups.length ? new Set(groups.map(x => String(x).trim())) : null;
  return (Array.isArray(rows) ? rows : []).filter(p => !selected || selected.has(String((p || {}).group_name || '').trim()));
}
async function auditProducts(rows, options) {
  options = options || {}; const selected = selectProducts(rows, options.groups);
  const tasks = [];
  selected.forEach(p => imageUrls(p).forEach(url => tasks.push({ product: p, url })));
  const results = await mapLimit(tasks, CONCURRENCY, async item => {
    const report = options.bytesMap ? inspectFixture(item.url, options.bytesMap) : await inspectRemote(item.url, options.fetchImpl || fetch, options.now);
    return Object.assign({ product: item.product, url: item.url }, report);
  });
  const counts = { total: results.length, broken: 0, poster: 0, unreadable: 0, slow: 0, ok: 0 };
  results.forEach(r => { if (r.state in counts && r.state !== 'slow') counts[r.state]++; if (r.slow || r.state === 'slow') counts.slow++; });
  counts.healthy = counts.ok;
  counts.healthy_percent = counts.total ? Math.round(counts.healthy * 1000 / counts.total) / 10 : 0;
  return { results, counts, product_count: selected.length };
}
function csvCell(value) { const s = String(value == null ? '' : value); return '"' + s.replace(/"/g, '""') + '"'; }
function renderMarkdown(report) {
  const c = report.counts;
  const lines = ['# تدقيق صحّة صور المنتجات', '', '> قراءة فقط · لا تُنزّل الصور ولا تحفظها · حدّ القراءة 64KB للصورة.', '',
    '| المقياس | العدد |', '|---|---:|', '| الصور المفحوصة | ' + c.total + ' |', '| مكسورة | ' + c.broken + ' |', '| نسبة غير مربّعة/بوستر | ' + c.poster + ' |', '| أبعاد غير مقروءة | ' + c.unreadable + ' |', '| بطيئة (>8 ثوانٍ) | ' + c.slow + ' |', '',
    'من ' + c.total + ' صورة: ' + c.healthy + ' سليمة (' + c.healthy_percent.toFixed(1) + '%).', '',
    '| المنتج | المجموعة | الرابط | السبب |', '|---|---|---|---|'];
  report.results.filter(r => r.state !== 'ok').forEach(r => lines.push('| ' + String((r.product || {}).name || '—').replace(/\|/g, ' ') + ' | ' + String((r.product || {}).group_name || '—').replace(/\|/g, ' ') + ' | ' + r.url.slice(0, 60).replace(/\|/g, ' ') + ' | ' + (r.reason || r.state) + ' |'));
  if (!report.results.some(r => r.state !== 'ok')) lines.push('| — | — | — | لا توجد ملاحظات ✅ |');
  lines.push(''); return lines.join('\n');
}
function renderCsv(report) {
  const lines = [['المنتج','المجموعة','الرابط','الحالة','السبب','العرض','الارتفاع','زمن الاستجابة ms']];
  report.results.forEach(r => lines.push([(r.product || {}).name,(r.product || {}).group_name,r.url,r.state,r.reason,r.dimensions && r.dimensions.width,r.dimensions && r.dimensions.height,r.elapsed_ms]));
  return '\uFEFF' + lines.map(row => row.map(csvCell).join(',')).join('\r\n');
}
function parseArgs(argv) {
  const out = { groups: [], from: '', md: '', csv: '' };
  for (let i=0;i<argv.length;i++) { const k=argv[i]; if (['--groups','--from','--md','--csv'].includes(k)) { if (!argv[i+1]) throw new Error('القيمة مفقودة بعد ' + k); const v=argv[++i]; if(k==='--groups') out.groups=v.split(',').map(x=>x.trim()).filter(Boolean); else out[k.slice(2)]=v; } }
  return out;
}
async function fetchProductsFromMain() {
  global.window = globalThis; globalThis.location = { href: BASE_URL }; globalThis.document = globalThis.document || { readyState: 'complete', addEventListener() {} }; globalThis.localStorage = globalThis.localStorage || { getItem(){return null;}, setItem(){} };
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'gmt-config.js'), 'utf8'), { filename: 'gmt-config.js' });
  const M = globalThis.GMT_DB && GMT_DB.MAIN; if (!M || !M.url || !M.key) throw new Error('إعداد GMT_DB.MAIN غير متاح');
  const headers = { apikey: M.key, Authorization: 'Bearer ' + M.key }; let all=[];
  for (let offset=0;;offset+=1000) {
    const r=await fetch(M.url + '/rest/v1/products?select=id,name,group_name,image_url,images&order=name.asc&limit=1000&offset=' + offset,{headers});
    if(!r.ok) throw new Error('products HTTP ' + r.status); const batch=await r.json(); all=all.concat(batch); if(batch.length<1000) break;
  }
  return all;
}
async function main(argv, deps) {
  const args=parseArgs(argv); let rows, bytesMap=null;
  if(args.from) { const fixture=JSON.parse(fs.readFileSync(args.from,'utf8')); rows=Array.isArray(fixture)?fixture:(fixture.products||[]); bytesMap=fixture.image_bytes||{}; }
  else rows=deps && deps.rows ? deps.rows : await fetchProductsFromMain();
  const report=await auditProducts(rows,{groups:args.groups,bytesMap,fetchImpl:deps && deps.fetchImpl,now:deps && deps.now});
  const md=renderMarkdown(report), csv=renderCsv(report);
  if(args.md) fs.writeFileSync(args.md,md,'utf8'); if(args.csv) fs.writeFileSync(args.csv,csv,'utf8');
  if(!args.md && !args.csv) process.stdout.write(md); else process.stdout.write(JSON.stringify(report.counts)+'\n');
  return report;
}
if(require.main===module) main(process.argv.slice(2)).catch(e=>{console.error('ERR',e.message);process.exit(1);});
module.exports={MAX_BYTES,REQUEST_TIMEOUT_MS,SLOW_MS,CONCURRENCY,parseImageDimensions,classifyRatio,normaliseImageUrl,imageUrls,inspectRemote,inspectFixture,auditProducts,renderMarkdown,renderCsv,parseArgs,main};
