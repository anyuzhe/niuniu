/* 深浅色：跟随系统 / 浅色 / 深色。直接改写样式表里的 prefers-color-scheme 条件，不用另写一套颜色。 */
(function () {
  'use strict';
  var KEY = 'niuniu.pc.theme', rules = [];
  function collect(list) {
    Array.prototype.forEach.call(list, function (r) {
      if (!r.media) return;
      if (/prefers-color-scheme/.test(r.media.mediaText)) rules.push([r, r.media.mediaText, /dark/.test(r.media.mediaText)]);
      else if (r.cssRules) collect(r.cssRules);
    });
  }
  Array.prototype.forEach.call(document.styleSheets, function (sheet) { collect(sheet.cssRules); });
  function read() { try { return localStorage.getItem(KEY) || 'auto'; } catch (e) { return 'auto'; } }
  function apply(mode) {
    rules.forEach(function (x) { x[0].media.mediaText = mode === 'auto' ? x[1] : (mode === 'dark') === x[2] ? 'all' : 'not all'; });
    document.documentElement.style.colorScheme = mode === 'auto' ? '' : mode;
  }
  window.niuniuTheme = {
    get: read,
    set: function (mode) { try { localStorage.setItem(KEY, mode); } catch (e) { /* 无痕模式 */ } apply(mode); }
  };
  apply(read());
  window.addEventListener('storage', function (e) { if (e.key === KEY) apply(read()); });
})();
