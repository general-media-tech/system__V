/* صفحة النظام: يعلن عن وجود الإضافة ويمرّر الطلبات والنتائج (postMessage بنفس الأصل فقط). */
window.addEventListener('message', e => {
  if (e.source !== window || e.origin !== location.origin || !e.data) return;
  if (e.data.gmtTrackPing) window.postMessage({ gmtTrackReady: chrome.runtime.getManifest().version }, location.origin);
  if (e.data.gmtTrackAsk && Array.isArray(e.data.gmtTrackAsk.nums)) chrome.runtime.sendMessage({ gmt: 'ask', nums: e.data.gmtTrackAsk.nums });
});
chrome.runtime.onMessage.addListener(m => { if (m && m.gmt === 'result') window.postMessage({ gmtTrackResult: m.items }, location.origin); });
window.postMessage({ gmtTrackReady: chrome.runtime.getManifest().version }, location.origin);
