/* يربط صفحة النظام ⇄ صفحة 4tracking داخل متصفّح المالك نفسه. لا اتّصال بأيّ خادم إضافي. */
const APP = 'https://general-media-tech.github.io/system__V/*';
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg && msg.gmt === 'ask') {                                     // من النظام: «حدّث هذه الأرقام»
    const nums = (msg.nums || []).map(String).filter(Boolean).slice(0, 10);
    if (!nums.length) return;
    chrome.tabs.create({ url: 'https://www.4tracking.net/ar?nums=' + encodeURIComponent(nums.join(',')) + '#gmt', active: false });
  } else if (msg && msg.gmt === 'result') {                           // من 4tracking: النتيجة ⇒ كلّ تبويبات النظام
    chrome.tabs.query({ url: APP }, tabs => tabs.forEach(t => chrome.tabs.sendMessage(t.id, msg)));
    if (sender.tab) setTimeout(() => chrome.tabs.remove(sender.tab.id), 800);
  }
});
