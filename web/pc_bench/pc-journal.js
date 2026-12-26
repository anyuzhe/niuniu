/* 电脑版研究日志：右侧目录、键盘翻页、从工作台带搜索词过来。正文与解密仍由 journal.js 负责。 */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var report = $('report'), toc = document.createElement('nav'), marks = [], picked = null;
  toc.id = 'pc-toc'; toc.setAttribute('aria-label', '本篇目录');
  $('journal').append(toc);
  function build() {
    var heads = Array.from(report.querySelectorAll('h3,h4,summary')).filter(function (h) { return !h.closest('.record') || h.localName === 'summary'; });
    toc.replaceChildren(); marks = []; picked = null;
    var title = document.createElement('b'); title.textContent = '本篇目录'; toc.append(title);
    heads.forEach(function (h) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = h.localName === 'summary' ? h.firstChild.textContent : h.textContent; b.className = h.localName === 'summary' && !h.closest('.record') ? 'h3' : h.localName;
      b.onclick = function () { picked = b; for (var d = h.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; scrollBy(0, h.getBoundingClientRect().top - document.querySelector('.tools').getBoundingClientRect().bottom - 16); spy(); };
      toc.append(b); marks.push([h, b]);
    });
    toc.hidden = heads.length < 2; spy();
  }
  function spy() {
    var now = null;
    marks.forEach(function (m) { var r = m[0].getBoundingClientRect(); if (r.height && r.top < 190) now = m[1]; });
    // 点了靠近末尾的一节，页面到底了标题也滚不到顶部，仍按点的那一节标
    if (picked && innerHeight + scrollY >= document.documentElement.scrollHeight - 2) now = picked; else if (now !== picked) picked = null;
    marks.forEach(function (m) { if (m[1] === now) m[1].setAttribute('aria-current', 'true'); else m[1].removeAttribute('aria-current'); });
  }
  var queued = 0;
  new MutationObserver(function () { cancelAnimationFrame(queued); queued = requestAnimationFrame(build); }).observe(report, { childList: true });
  addEventListener('scroll', spy, { passive: true });
  addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) { if (e.key === 'Escape') e.target.blur(); return; }
    if ($('journal').hidden) return;
    if (e.key === 'j' && !$('next').disabled) $('next').click();
    else if (e.key === 'k' && !$('prev').disabled) $('prev').click();
    else if (e.key === '/') { e.preventDefault(); $('query').focus(); $('query').select(); }
  });
  var bar = document.querySelector('.bar>div'), links = document.createElement('nav');
  links.id = 'pc-links'; links.setAttribute('aria-label', '工作台页面');
  [['总览', 'desk'], ['实盘', 'live'], ['策略', 'strategies'], ['对比', 'compare'], ['个股', 'stocks'], ['成交', 'trades'], ['市场', 'tab-market']].forEach(function (x) {
    var a = document.createElement('a'); a.href = './#' + x[1]; a.textContent = x[0]; links.append(a);
  });
  bar.querySelector('h1').after(links);
  var print = document.createElement('button'); print.type = 'button'; print.id = 'pc-print'; print.textContent = '打印本篇'; print.onclick = function () { window.print(); };
  $('lock').before(print);
  var word = null;
  try { word = sessionStorage.getItem('niuniu.pc.find'); sessionStorage.removeItem('niuniu.pc.find'); } catch (e) { /* 无痕模式 */ }
  if (word) new MutationObserver(function (_, watch) {
    if ($('journal').hidden) return;
    watch.disconnect(); $('query').value = word; $('query').dispatchEvent(new Event('input'));
  }).observe($('journal'), { attributes: true, attributeFilter: ['hidden'] });
})();
