/* صفحة 4tracking (بمتصفّح المالك): يقرأ النصّ الظاهر لكلّ رقم ويرسله للنظام. لا يتجاوز أيّ حماية: الصفحة تعمل كالمعتاد بنفس المتصفّح. */
(function () {
  if (location.hash !== '#gmt') return;
  const nums = (new URLSearchParams(location.search).get('nums') || '').split(/[\s,]+/).filter(Boolean);
  if (!nums.length) return;
  const grab = () => nums.map(n => {
    const el = [...document.querySelectorAll('body *')].filter(x => x.children.length < 40 && (x.textContent || '').includes(n)).pop();
    let box = el, best = '';
    for (let i = 0; box && i < 8; i++, box = box.parentElement) { const t = (box.innerText || '').trim(); if (t.length > best.length && t.length < 2500) best = t; if (t.length >= 2500) break; }
    return { number: n, text: best.slice(0, 2000) };
  });
  let tries = 0;
  const iv = setInterval(() => {
    tries++; const items = grab(), ready = items.every(i => i.text.length > i.number.length + 40);
    if (ready || tries > 30) { clearInterval(iv); chrome.runtime.sendMessage({ gmt: 'result', items }); }
  }, 1000);
})();
