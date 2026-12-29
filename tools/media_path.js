/* (سجلّ 3134 · CRIT-Y07) رابط صورة من موقعنا ⇒ ملفّها على القرص، وين ما كانت: هون أو بنسخة مستودع الصور/الفيديو جنب المشروع */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), HOST = 'https://general-media-tech.github.io/';
const REPOS = { system__V: ROOT, 'gmt-images': process.env.GMT_IMAGES_DIR || path.join(ROOT, '..', 'gmt-images'), 'gmt-videos': process.env.GMT_VIDEOS_DIR || path.join(ROOT, '..', 'gmt-videos') };
const ours = u => { u = String(u || ''); return u.indexOf(HOST) === 0 && Object.prototype.hasOwnProperty.call(REPOS, u.slice(HOST.length).split('/')[0]); };
/* المسار الكامل إذا الملفّ موجود، وإلا '' */
function local(u) {
  if (!ours(u)) return '';
  const parts = String(u).slice(HOST.length).split(/[?#]/)[0].split('/'), repo = parts.shift(); let rel;
  try { rel = decodeURIComponent(parts.join('/')); } catch (_) { return ''; }
  if (!rel || rel.split('/').includes('..')) return '';
  for (const d of [REPOS[repo], ROOT, REPOS['gmt-images'], REPOS['gmt-videos']]) { const f = path.join(d, rel); if (fs.existsSync(f)) return f; }
  return '';
}
module.exports = { local, ours };
