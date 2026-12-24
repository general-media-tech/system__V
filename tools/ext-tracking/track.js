/* منطق نقي قابل للاختبار: عناصر السلسلة مرتّبة من الأصغر إلى الآباء. */
function pickCardText(elementsTextChain, number) {
  var best = '';
  for (var i = 0; i < Math.min(elementsTextChain.length, 8); i++) {
    var t = String(elementsTextChain[i] == null ? '' : elementsTextChain[i]).trim();
    if (t.length > best.length && t.length < 2500) best = t;
    if (t.length >= 2500) break;
  }
  return best.slice(0, 2000);
}
if (typeof module !== 'undefined' && module.exports) module.exports = { pickCardText: pickCardText };

/* صفحة 4tracking (بمتصفّح المالك): يقرأ النصّ الظاهر لكلّ رقم ويرسله للنظام. لا يتجاوز أيّ حماية: الصفحة تعمل كالمعتاد بنفس المتصفّح. */
(function () {
  if (typeof location === 'undefined' || typeof document === 'undefined' || typeof chrome === 'undefined') return;
  if (location.hash !== '#gmt') return;
  const nums = (new URLSearchParams(location.search).get('nums') || '').split(/[\s,]+/).filter(Boolean);
  if (!nums.length) return;
  const grab = () => nums.map(n => {
    const el = [...document.querySelectorAll('body *')].filter(x => x.children.length < 40 && (x.textContent || '').includes(n)).pop();
    const chain = []; let box = el;
    for (let i = 0; box && i < 8; i++, box = box.parentElement) chain.push(box.innerText || '');
    const best = pickCardText(chain, n);
    return { number: n, text: best };
  });
  let tries = 0;
  const iv = setInterval(() => {
    tries++; const items = grab(), ready = items.every(i => i.text.length > i.number.length + 40);
    if (ready || tries > 30) { clearInterval(iv); chrome.runtime.sendMessage({ gmt: 'result', items }); }
  }, 1000);
})();
