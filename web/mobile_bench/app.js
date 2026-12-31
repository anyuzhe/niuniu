(function () {
  'use strict';

  var ENVELOPE_FORMAT = 'niuniu-mobile-envelope-v1';
  var SNAPSHOT_FORMAT = 'niuniu-mobile-snapshot-v1';
  var LS_PASS = 'niuniu_mobile_pass';
  var LS_PREF = 'niuniu_mobile_pref';
  var app = document.getElementById('app');
  var shell = window.niuniuShell || null;     // 电脑版外壳（web/pc_bench/pc.js）；手机版没有

  var state = {
    phase: 'loading', snap: null, env: null, error: '', tab: 'today', loadedAt: 0,
    f: 'F1',                           // 「今天」按哪个组合排（F1 / F2）
    detail: null,                      // 「策略」页正在看哪一个（null = 列表）
    loading: false,                    // 下载/解密进行中
    offline: false,                    // 是否来自 Service Worker 离线缓存
    passVisible: false,                // 口令明文显示开关
    search: { signal: '', forward: '', holdings: '' }, // 各页搜索关键词
    forwardFilter: 'all',              // 前向记录状态筛选：all/waiting/open/closed
    chartTip: null,                    // 图表提示 {x, y, text}
    stock: null,                       // 正在看走势的股票代码
    zoomYear: {}                       // 回测曲线按年放大：{策略id: 年份}
  };

  var pick = { signal: 'fusion', forward: 'fusion', holdings: 'F1' };

  // ------------------------------------------------------------------ 小工具
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function ls(get, key, val) {
    try { if (get) return window.localStorage.getItem(key); if (val === null) window.localStorage.removeItem(key); else window.localStorage.setItem(key, val); } catch (e) { /* 无痕模式等 */ }
    return null;
  }
  function isNum(x) { return typeof x === 'number' && isFinite(x); }
  function num(x, d) { return isNum(x) ? x.toFixed(d == null ? 2 : d) : '—'; }
  function pct(x, d, sign) {
    if (!isNum(x)) return '—';
    var s = (x * 100).toFixed(d == null ? 1 : d) + '%';
    return sign && x > 0 ? '+' + s : s;
  }
  function pctc(x, d) { return '<span class="num ' + (isNum(x) ? (x > 0 ? 'up' : x < 0 ? 'down' : '') : 'muted') + '">' + pct(x, d, true) + '</span>'; }
  function money(x) { return isNum(x) ? Math.round(x).toLocaleString('zh-CN') : '—'; }
  function short(code) { return String(code || '').replace(/^[a-z]+\./i, ''); }
  function md(d) { return d ? String(d).slice(5) : '—'; }
  var WEEK = ['日', '一', '二', '三', '四', '五', '六'];
  function wd(d) { var t = new Date(String(d) + 'T00:00:00+08:00'); return isNaN(t) ? '' : '周' + WEEK[new Date(t.getTime() + 8 * 3600000).getUTCDay()]; }
  function dt(iso) {
    if (!iso) return '—';
    var text = String(iso);
    if (!/(?:Z|[+-]\d{2}:?\d{2})$/i.test(text)) return text.slice(5,16).replace('T',' ');
    var time = Date.parse(text);
    return Number.isFinite(time) ? new Date(time + 8*3600000).toISOString().slice(5,16).replace('T',' ') : '—';
  }

  // base64 解码：比 atob 更健壮，兼容非 ASCII 字节
  function b64(s) {
    var bin = atob(s.replace(/-/g, '+').replace(/_/g, '/').replace(/,/g, ''));
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  // 简单 toast 提示
  var toastTimer;
  function toast(msg, ms) {
    clearTimeout(toastTimer);
    var el = document.getElementById('nn-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'nn-toast';
      el.style.cssText = 'position:fixed;left:50%;bottom:100px;transform:translateX(-50%);background:rgba(0,0,0,.75);color:#fff;padding:8px 14px;border-radius:8px;font-size:13px;z-index:50;pointer-events:none;white-space:nowrap;';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = 1;
    toastTimer = setTimeout(function () { el.style.opacity = 0; }, ms == null ? 2000 : ms);
  }

  // ------------------------------------------------------------------ 加载中遮罩
  function setLoading(on) {
    state.loading = !!on;
    var el = document.getElementById('nn-loading');
    if (on) {
      if (!el) {
        el = document.createElement('div');
        el.id = 'nn-loading';
        el.innerHTML = '<div class="spin"></div><div>正在下载并解密…</div>';      // 样式在 style.css（CSP 不放行行内样式）
      }
      document.body.appendChild(el);
    } else if (el) {
      el.remove();
    }
  }

  // ------------------------------------------------------------------ 可取消的 fetch
  // 限时按“多久没有收到新数据”算：慢网能下完，中途断流也不会一直转圈。
  // 默认 no-cache：每次都向服务器核对，内容没变就用本机那份（304），不重复下载。
  async function abortableFetch(url, timeoutMs, options, onBytes) {
    var ctrl = new AbortController(), timer, stalled = false;
    function arm() {
      clearTimeout(timer);
      timer = setTimeout(function () { stalled = true; ctrl.abort(); }, timeoutMs == null ? 15000 : timeoutMs);
    }
    arm();
    try {
      var r = await fetch(url, Object.assign({ signal: ctrl.signal, cache: 'no-cache' }, options || {}));
      if (!r.body || !r.body.getReader) return r;
      var reader = r.body.getReader(), parts = [], got = 0;
      for (;;) {
        arm();
        var step = await reader.read();
        if (step.done) break;
        parts.push(step.value); got += step.value.length;
        if (onBytes) onBytes(got);
      }
      return new Response(new Blob(parts), { status: r.status, statusText: r.statusText, headers: r.headers });
    } catch (e) {
      throw stalled || e.name === 'AbortError' ? new Error('timeout') : e;
    } finally {
      clearTimeout(timer);
    }
  }
  function loadingText(text) {
    var line = document.querySelector('#nn-loading div:last-child');
    if (line) line.textContent = text;
  }
  function showBytes(n) { loadingText('正在下载 ' + (n / 1048576).toFixed(1) + ' MB…'); }

  // ------------------------------------------------------------------ 解密
  // 信封带 zip 字段时，明文是先压缩再加密的
  var CAN_UNZIP = typeof DecompressionStream === 'function';
  function decrypt(env, pass) {
    if (!env || env.format !== ENVELOPE_FORMAT || (env.zip != null && env.zip !== 'gzip')) return Promise.reject(new Error('数据格式不认识'));
    if (!window.crypto || !crypto.subtle) return Promise.reject(new Error('浏览器不支持加密接口（需要 https 打开）'));
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey'])
      .then(function (km) {
        return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(env.salt), iterations: env.iterations, hash: 'SHA-256' },
          km, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      })
      .then(function (key) {
        return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(env.iv), additionalData: enc.encode(ENVELOPE_FORMAT) }, key, b64(env.ct));
      })
      .then(function (plain) {
        if (!env.zip) return JSON.parse(new TextDecoder().decode(plain));
        if (!CAN_UNZIP) throw new Error('浏览器版本太旧，请更新系统后再打开');
        return new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
      })
      .then(function (snap) {
        if (snap.format !== SNAPSHOT_FORMAT) throw new Error('快照版本不认识，请刷新页面');
        return snap;
      });
  }

  function classifyError(e) {
    var msg = String(e && e.message || e || '');
    if (msg === 'timeout') return { kind: 'timeout', text: '下载超时，请检查网络后重试' };
    if (/failed to fetch|load failed|connection was lost|appears to be offline|net::|NetworkError|Failed to execute 'fetch'/i.test(msg)) return { kind: 'network', text: '网络不可用，请检查网络后重试' };
    if (/OperationError|口令不对/.test(msg)) return { kind: 'pass', text: '口令不对' };
    if (/数据格式不认识|快照版本不认识/.test(msg)) return { kind: 'format', text: msg };
    return { kind: 'other', text: msg || String(e) };
  }


  function renderAfterUpdate(update) {
    var y = window.scrollY;
    var open = new Set(Array.from(app.querySelectorAll('details[open] > summary'), function (s) { return s.parentNode.dataset.keep || s.textContent; }));
    var scrolls = Array.from(app.querySelectorAll('.scroll'), function (el) { return el.scrollLeft; });
    var focus = document.activeElement;
    var focusId = focus && focus.id, comparison = focus && focus.hasAttribute('data-annual-peer');
    var range = focus && focus.tagName === 'INPUT' ? [focus.selectionStart, focus.selectionEnd] : null;
    if (update) update(); else render();
    app.querySelectorAll('details > summary').forEach(function (s) { if (open.has(s.parentNode.dataset.keep || s.textContent)) s.parentNode.open = true; });
    app.querySelectorAll('.scroll').forEach(function (el, i) { if (scrolls[i]) el.scrollLeft = scrolls[i]; });
    var next = focusId ? document.getElementById(focusId) : comparison ? app.querySelector('[data-annual-peer]') : null;
    if (next) {
      next.focus({preventScroll:true});
      if (range && range[0] != null) next.setSelectionRange(range[0], range[1]);
    }
    window.scrollTo(0, y);
  }

  async function firstSnapshot(){
    if(CAN_UNZIP) try {
      var response=await abortableFetch('home.json',15000,null,showBytes);
      if(response.status!==404) return response;
    } catch (error) {
      // An older offline installation may only have cached the full snapshot.
    }
    return abortableFetch('data.json',15000,null,showBytes);
  }
  var historyLoad=null, historyFailure=null;
  function loadHistory(s){
    if(historyLoad===s || historyFailure===s) return;
    historyLoad=s;
    abortableFetch('research.json',15000).then(async function(r){
      if(!r.ok) throw new Error('HTTP '+r.status);
      var env=await r.json();
      if(env.iv!==s.history_iv && r.headers.get('x-sw-cache')==='true') throw new Error('离线版本不匹配');
      var full=await decrypt(env,ls(true,LS_PASS));
      var defs=(full.f_catalog || {}).strategies || {};
      if(!defs.P1 || !defs.G1 || !full.live_status_access) throw new Error('完整发布缺少必需栏目');
      if(state.snap===s){
        if(env.iv!==s.history_iv && String(full.generated_at)<String(s.generated_at)) throw new Error('历史快照较旧');
        state.snap=full; state.offline=r.headers.get('x-sw-cache')==='true';
        if(env.iv!==s.history_iv) state.env=env;
      }
    }).catch(function(){if(state.snap===s)historyFailure=s;}).finally(function(){
      if(historyLoad===s)historyLoad=null;
      if(state.phase==='ready')renderAfterUpdate();
    });
  }
  var refreshing = false;
  async function refreshPage() {
    if (refreshing || state.loading || state.phase !== 'ready') return;
    refreshing = true;
    var original = state.snap;
    var button = document.getElementById('refresh');
    if (button) { button.disabled = true; button.textContent = '更新中…'; }
    var onLive = watchingLive;
    var live = onLive() ? fetchLiveTrade() : null;
    var changed = false;
    try {
      var response = await firstSnapshot();
      if (!response.ok) throw new Error('下载失败（' + response.status + '）');
      var env = await response.json();
      if (state.snap !== original) return;
      var offline = response.headers.get('x-sw-cache') === 'true';
      if (!state.env || env.ct !== state.env.ct || env.iv !== state.env.iv || env.salt !== state.env.salt ||
          env.iterations !== state.env.iterations || env.format !== state.env.format) {
        var snap = await decrypt(env, ls(true, LS_PASS));
        if (state.snap !== original) return;
        state.snap = snap;
        state.env = env;
        changed = true;
      }
      changed = changed || state.offline !== offline;
      state.offline = offline;
      state.loadedAt = Date.now();
    } catch (error) {
      if (state.snap !== original) return;
      var reason = classifyError(error);
      if (reason.kind === 'pass') {
        clearStatus();
        ls(false, LS_PASS, null);
        state.snap = null;
        state.phase = 'locked';
        state.error = reason.text;
        render();
      } else {
        toast('快照更新失败，保留上次数据。' + reason.text, 4000);
      }
    } finally {
      if (live) await live;
      refreshing = false;
      if (state.phase === 'ready' && changed) renderAfterUpdate();
      else if (live && onLive() && state.phase === 'ready') updateLiveRegion();
      button = document.getElementById('refresh');
      if (button) { button.disabled = false; button.textContent = '刷新'; }
    }
  }
  function load(passFromUser) {
    if (state.loading) return Promise.resolve();
    clearStatus();
    setLoading(true);
    state.phase = 'loading';
    render();
    var read = passFromUser && state.env ? Promise.resolve(state.env) : firstSnapshot().then(function (r) {
        if (!r.ok) throw new Error('下载失败（' + r.status + '）');
        state.offline = r.headers.get('x-sw-cache') === 'true';
        return r.json();
      });
    return read.then(function (env) {
        state.env = env;
        loadingText('正在解密…');
        var pass = passFromUser || ls(true, LS_PASS);
        if (!pass) { state.phase = 'locked'; state.error = ''; setLoading(false); render(); return null; }
        return decrypt(env, pass).then(function (snap) {
          if (passFromUser) ls(false, LS_PASS, passFromUser);
          state.snap = snap; state.phase = 'ready'; state.loadedAt = Date.now(); setLoading(false); render();
        }, function (e) {
          var c = classifyError(e);
          if (c.kind === 'pass') { ls(false, LS_PASS, null); state.error = c.text; } else { state.error = c.text; }
          state.phase = 'locked'; setLoading(false); render();
        });
      })
      .catch(function (e) {
        var c = classifyError(e);
        state.phase = 'error'; state.error = c.text; setLoading(false); render();
      });
  }

  // ------------------------------------------------------------------ 状态提示
  function freshness(s) {
    var now = Date.now();
    var open = Date.parse(s.plan_day + 'T09:30:00+08:00');
    var gen = Date.parse(s.generated_at);
    var ageDays = isNaN(gen) ? 0 : (now - gen) / 86400000;
    var out = [];
    if (state.offline) out.push({ k:'warn', t:'当前快照来自离线缓存，数据截至 ' + esc(s.data_date) + '。' });
    if (!isNaN(open) && now >= open) {
      out.push({ k: 'warn', t: '数据只到 <b>' + md(s.data_date) + '（' + wd(s.data_date) + '）</b>，已经过了 ' + md(s.plan_day) + ' 开盘。下面的信号和买入清单已是旧的，不要照着下单；等今晚收盘后数据更新。' });
    } else {
      out.push({ k: 'ok', t: '数据截至 <b>' + md(s.data_date) + '（' + wd(s.data_date) + '）</b>收盘，下面是 <b>' + md(s.plan_day) + '（' + wd(s.plan_day) + '）</b>的计划。' });
    }
    if (ageDays > 3) out.push({ k: 'bad', t: '快照已经 ' + Math.floor(ageDays) + ' 天没更新了，电脑上的牛牛可能没开。' });
    return out;
  }

  // ------------------------------------------------------------------ 点一只股票看最近走势
  function rowCode(code) { return code ? ' class="tap" tabindex="0" aria-haspopup="dialog" data-code="' + esc(code) + '"' : ''; }
  function stockSheet(s) {
    var code = state.stock; if (!code) return '';
    var st = s.stocks || {}, ser = (st.series || {})[code], dates = st.dates || [];
    var book=(s.f_catalog || {}).recentStockTrades, detail=state.detail==='e6'?'e6full':state.detail;
    var trades=(state.tab==='strategies' && book && book.accounts[detail] || []).filter(function(r){return r.code===code;});
    var name = (ser && ser.name) || (trades[0] && trades[0].name) || findName(s, code) || '';
    var body;
    if (!ser || !(ser.c || []).some(isNum)) {
      body = '<p class="empty">这只股票没有附带走势数据' + (st.error ? '（' + esc(st.error) + '）' : '') + '。电脑上的牛牛更新后再推送一次就有了。</p>';
    } else {
      var c = ser.c || [], last = null, li = -1;
      for (var i = c.length - 1; i >= 0; i--) if (isNum(c[i])) { last = c[i]; li = i; break; }
      function back(k) { var j = li - k; return j >= 0 && isNum(c[j]) && isNum(last) ? last / c[j] - 1 : null; }
      body = (ser.o ? kchart(ser, dates, name) : chart(c, dates.map(md), { label: name + ' 近 ' + dates.length + ' 个交易日收盘', h: 170 })) +
        '<div class="tiles">' +
        '<div class="tile"><span>最新收盘</span><b class="num">' + num(last, 2) + '</b><span>' + esc(md(dates[li])) + '</span></div>' +
        '<div class="tile"><span>近 5 日</span><b>' + pctc(back(5), 1) + '</b></div>' +
        '<div class="tile"><span>近 20 日</span><b>' + pctc(back(20), 1) + '</b></div>' +
        '<div class="tile"><span>近 ' + (c.length - 1) + ' 日</span><b>' + pctc(back(c.length - 1), 1) + '</b></div></div>' +
        '<div class="scroll"><table class="tbl"><thead><tr><th>日期</th><th class="n">收盘</th><th class="n">当日</th></tr></thead><tbody>' +
        c.map(function (v, i) { return [i, v]; }).slice(-10).reverse().map(function (x) {
          var i = x[0], v = x[1], prev = i > 0 ? c[i - 1] : null;
          return '<tr><td class="num">' + esc(md(dates[i])) + '</td><td class="n num">' + num(v, 2) + '</td><td class="n">' + pctc(isNum(v) && isNum(prev) ? v / prev - 1 : null, 1) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="small muted">'+(ser.adjust==='raw'?'ETF 场内收盘价 · 未复权。':ser.o?'日 K（前复权），点 K 线可看开高低收。':'前复权收盘价。')+'数据截至 ' + esc(dates[li]||'—') + '。</p>';
    }
    if(trades.length) {
      body='<h3>该账户最近模拟成交</h3><ul class="plain">'+trades.map(function(r){
        return '<li>'+esc(r.date)+' '+esc(r.time)+' · '+esc(r.leg)+' '+(r.side==='buy'?'买入':'卖出')+' · '+esc(r.price.toLocaleString('zh-CN',{maximumFractionDigits:6}))+' 元 × '+esc(r.qty.toLocaleString('zh-CN',{maximumFractionDigits:6}))+'</li>';
      }).join('')+'</ul>'+body;
    }
    return '<div class="sheet-back" id="sheet-back"></div><section class="sheet" role="dialog" aria-modal="true" aria-label="个股走势">' +
      '<header><div><b>' + esc(name) + '</b> <span class="muted num">' + esc(short(code)) + '</span></div><button class="btn" id="sheet-close">关闭</button></header>' + body + '</section>';
  }
  function ma(c, k) {
    return c.map(function (_, i) {
      if (i < k - 1) return null; var sum = 0;
      for (var j = i - k + 1; j <= i; j++) { if (!isNum(c[j])) return null; sum += c[j]; }
      return sum / k;
    });
  }
  function kchart(ser, dates, name) {
    var o = ser.o, h = ser.h, l = ser.l, c = ser.c, v = ser.v || [], n = c.length;
    var lo = Infinity, hi = -Infinity, vmax = 0;
    for (var i = 0; i < n; i++) {
      if (isNum(l[i]) && l[i] < lo) lo = l[i]; if (isNum(h[i]) && h[i] > hi) hi = h[i];
      if (isNum(v[i]) && v[i] > vmax) vmax = v[i];
    }
    if (!isFinite(lo) || !isFinite(hi)) return '<p class="empty">没有 K 线数据。</p>';
    var span = (hi - lo) || hi * 0.02 || 1; lo -= span * 0.04; hi += span * 0.04; span = hi - lo;
    var W = 320, L = 2, R = 40, T = 6, PH = 150, GAP = 8, VH = 38, B = 14, H = T + PH + GAP + VH + B;
    var step = (W - L - R) / n, bw = Math.max(1, step * 0.62);
    function X(i) { return L + step * (i + 0.5); }
    function Y(p) { return T + PH * (1 - (p - lo) / span); }
    var vy0 = T + PH + GAP + VH;
    var svg = '<svg class="chart kline" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(name) + ' 日K">';
    [0, 0.5, 1].forEach(function (f) { var y = T + PH * f; svg += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '"/>'; });
    for (i = 0; i < n; i++) {
      if (!isNum(o[i]) || !isNum(c[i]) || !isNum(h[i]) || !isNum(l[i])) continue;
      var up = c[i] >= o[i], cls = up ? 'ku' : 'kd', x = X(i);
      var top = Y(Math.max(o[i], c[i])), bot = Y(Math.min(o[i], c[i]));
      svg += '<line class="' + cls + '" x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="' + Y(h[i]).toFixed(1) + '" y2="' + Y(l[i]).toFixed(1) + '"/>';
      svg += '<rect class="' + cls + '" x="' + (x - bw / 2).toFixed(1) + '" y="' + top.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(0.8, bot - top).toFixed(1) + '"/>';
      if (vmax > 0 && isNum(v[i])) {
        var vh = VH * v[i] / vmax;
        svg += '<rect class="' + cls + ' vol" x="' + (x - bw / 2).toFixed(1) + '" y="' + (vy0 - vh).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(0.5, vh).toFixed(1) + '"/>';
      }
    }
    [[ma(c, 5), 'ma5'], [ma(c, 20), 'ma20']].forEach(function (m) {
      var d = '', gap = true;
      m[0].forEach(function (y, i) { if (!isNum(y)) { gap = true; return; } d += (gap ? 'M' : 'L') + X(i).toFixed(1) + ' ' + Y(y).toFixed(1); gap = false; });
      if (d) svg += '<path class="' + m[1] + '" d="' + d + '"/>';
    });
    // 点击区：每根 K 线一条竖条，点了显示当天数值
    for (i = 0; i < n; i++) {
      if (!isNum(c[i])) continue;
      var prev = i > 0 && isNum(c[i - 1]) ? c[i - 1] : null;
      var t = md(dates[i]) + ' 开' + num(o[i], 2) + ' 高' + num(h[i], 2) + ' 低' + num(l[i], 2) + ' 收' + num(c[i], 2) + (prev ? ' ' + pct(c[i] / prev - 1, 1, true) : '');
      svg += '<rect class="kc" data-t="' + esc(t) + '" x="' + (L + step * i).toFixed(1) + '" y="' + T + '" width="' + step.toFixed(1) + '" height="' + (PH + GAP + VH) + '"/>';
    }
    svg += '<text x="' + (W - R + 4) + '" y="' + (T + 8) + '">' + num(hi - span * 0.04 / 1.08, 2) + '</text>';
    svg += '<text x="' + (W - R + 4) + '" y="' + (T + PH) + '">' + num(lo + span * 0.04 / 1.08, 2) + '</text>';
    svg += '<text x="' + L + '" y="' + (H - 2) + '">' + esc(md(dates[0])) + '</text>';
    svg += '<text x="' + (W - R) + '" y="' + (H - 2) + '" text-anchor="end">' + esc(md(dates[n - 1])) + '</text>';
    return svg + '</svg>';
  }
  function findName(s, code) {
    var hit = null;
    (function walk(x) {
      if (hit || !x || typeof x !== 'object') return;
      if (Array.isArray(x)) { x.forEach(walk); return; }
      if (x.code === code && x.name) { hit = x.name; return; }
      Object.keys(x).forEach(function (k) { walk(x[k]); });
    })(s.signals); return hit;
  }

  // ------------------------------------------------------------------ 图（支持点击查看数值）
  var chartReaders = [];
  function chart(vals, labels, opt) {
    opt = opt || {};
    if (opt.log) {          // 对数纵轴：倍数跨好几个数量级时用；提示文字仍用原值（opt.tips）
      var f0 = opt.fmt || function (v) { return v.toFixed(2); };
      vals = vals.map(function (v) { return isNum(v) && v > 0 ? Math.log(v) / Math.LN10 : null; });
      opt = Object.assign({}, opt, { log: false, base: opt.base != null ? Math.log(opt.base) / Math.LN10 : null, fmt: function (x) { return f0(Math.pow(10, x)); } });
    }
    var pts = [];
    for (var i = 0; i < vals.length; i++) if (isNum(vals[i])) pts.push([i, vals[i]]);
    if (pts.length < 2) return '<p class="empty">曲线要至少两个点。</p>';
    var W = 320, H = opt.h || 120, L = 4, R = 38, T = 8, B = 16;
    var min = pts[0][1], max = pts[0][1];
    for (var k = 1; k < pts.length; k++) { var v = pts[k][1]; if (v < min) min = v; if (v > max) max = v; }
    if (opt.base != null) { min = Math.min(min, opt.base); max = Math.max(max, opt.base); }
    var span = max - min || 1; min -= span * 0.06; max += span * 0.06; span = max - min;
    var n = vals.length - 1 || 1;
    function X(i) { return L + (W - L - R) * i / n; }
    function Y(v) { return T + (H - T - B) * (1 - (v - min) / span); }
    var d = '', gap = true;
    for (var j = 0; j < vals.length; j++) {
      if (!isNum(vals[j])) { gap = true; continue; }
      d += (gap ? 'M' : 'L') + X(j).toFixed(1) + ' ' + Y(vals[j]).toFixed(1); gap = false;
    }
    var fmt = opt.fmt || function (v) { return v.toFixed(2); };
    var svg = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opt.label || '曲线') + '">';
    if (opt.base != null) svg += '<line class="base" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(opt.base).toFixed(1) + '" y2="' + Y(opt.base).toFixed(1) + '"/>';
    svg += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + (H - B) + '" y2="' + (H - B) + '"/>';
    svg += '<path class="ln" d="' + d + '"/>';
    // One hit surface per curve. The line and lookup both retain every original observation.
    var reader = chartReaders.length;
    chartReaders.push(function (fraction) {
      var target = Math.max(0, Math.min(1, fraction)) * n;
      var lo = 0, hi = pts.length - 1;
      while (lo < hi) {
        var mid = (lo + hi) >>> 1;
        if (pts[mid][0] < target) lo = mid + 1; else hi = mid;
      }
      var point = lo && target - pts[lo - 1][0] <= pts[lo][0] - target ? pts[lo - 1] : pts[lo];
      var i = point[0];
      var label = labels && labels.length === vals.length ? labels[i] : '第 ' + (i + 1) + ' 点';
      return opt.tips && opt.tips[i] != null ? opt.tips[i] : label + ' · ' + fmt(point[1]);
    });
    svg += '<rect class="chart-hit" data-reader="' + reader + '" x="' + L + '" y="' + T +
      '" width="' + (W-L-R) + '" height="' + (H-T-B) + '" fill="transparent"/>';
    svg += '<text x="' + (W - R + 4) + '" y="' + (T + 8) + '">' + esc(fmt(max - span * 0.06 / 1.12)) + '</text>';
    svg += '<text x="' + (W - R + 4) + '" y="' + (H - B) + '">' + esc(fmt(min + span * 0.06 / 1.12)) + '</text>';
    if (labels && labels.length) {
      svg += '<text x="' + L + '" y="' + (H - 3) + '">' + esc(labels[0]) + '</text>';
      svg += '<text x="' + (W - R) + '" y="' + (H - 3) + '" text-anchor="end">' + esc(labels[labels.length - 1]) + '</text>';
    }
    return svg + '</svg>';
  }

  function chartTipShow(x, y, text) {
    chartTipHide();
    var tip = document.createElement('div');
    tip.id = 'nn-tip';
    tip.textContent = text;
    document.body.appendChild(tip);
    tip.style.left = Math.max(6, Math.min(x, innerWidth - tip.offsetWidth - 6)) + 'px';
    tip.style.top = Math.max(6, Math.min(y - tip.offsetHeight - 8, innerHeight - tip.offsetHeight - 6)) + 'px';
    state.chartTip = true;
  }
  function chartTipHide() {
    if (!state.chartTip) return;
    var tip = document.getElementById('nn-tip');
    if (tip) tip.remove();
    state.chartTip = null;
  }

  function maxDrawdown(eq) {
    var peak = -Infinity, dd = 0;
    eq.forEach(function (v) { if (!isNum(v)) return; if (v > peak) peak = v; if (peak > 0) dd = Math.min(dd, v / peak - 1); });
    return dd;
  }

  // ------------------------------------------------------------------ 选择条
  function chips(group, kinds, labelOf, current, flagOf) {
    return '<div class="chips" role="group" aria-label="选择策略">' + kinds.map(function (k) {
      return '<button class="chip" data-group="' + group + '" data-pick="' + esc(k) + '" aria-pressed="' + (k === current) + '">' +
        esc(labelOf(k)) + (flagOf && flagOf(k) ? '<i class="dot" title="今天有信号"></i>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function shortLabel(snap, kind) {
    var l = (snap.labels && snap.labels[kind]) || kind;
    return l.replace('策略 ', '').replace('（大盘恐慌）', ' 大盘').replace('（行业恐慌）', ' 行业');
  }

  // 搜索过滤数组
  function filterRows(rows, keyword, keys) {
    if (!keyword) return rows;
    var kw = String(keyword).toLowerCase();
    return rows.filter(function (r) {
      return keys.some(function (k) { return String(r[k] || '').toLowerCase().indexOf(kw) >= 0; });
    });
  }

  // ------------------------------------------------------------------ 市场概览（首页）
  var BANDS = [['panic', '恐慌'], ['tense', '紧张'], ['weak', '偏弱'], ['calm', '平稳'], ['strong', '偏强'], ['hot', '过热']];

  function gauge(level) {
    var W = 320, L = 6, R = 6, Y = 14, H = 14, lo = -3, hi = 3;
    var edges = [lo].concat(level.edges || [-1.5, -1, -0.4, 0.6, 1.5], [hi]);
    function X(z) { z = Math.max(lo, Math.min(hi, z)); return L + (W - L - R) * (z - lo) / (hi - lo); }
    var svg = '<svg class="gauge" viewBox="0 0 ' + W + ' 56" role="img" aria-label="情绪档位：' + esc(level.label) + '">';
    for (var i = 0; i < BANDS.length; i++) {
      svg += '<rect class="band b-' + BANDS[i][0] + (BANDS[i][0] === level.key ? ' on' : '') + '" x="' + X(edges[i]).toFixed(1) + '" y="' + Y + '" width="' +
        (X(edges[i + 1]) - X(edges[i])).toFixed(1) + '" height="' + H + '"/>';
      svg += '<text x="' + ((X(edges[i]) + X(edges[i + 1])) / 2).toFixed(1) + '" y="' + (Y + H + 13) + '" text-anchor="middle">' + BANDS[i][1] + '</text>';
    }
    if (isNum(level.z)) {
      var x = X(level.z).toFixed(1);
      svg += '<path class="mark" d="M' + x + ' ' + (Y - 2) + 'l-5 -9h10z"/><line class="mark" x1="' + x + '" x2="' + x + '" y1="' + (Y - 2) + '" y2="' + (Y + H) + '"/>';
    }
    return svg + '</svg>';
  }

  function proxBar(z, thr) {
    var W = 300, prox = isNum(z) && isNum(thr) && thr < 0 ? Math.max(0, Math.min(1, z / thr)) : 0;
    var gap = isNum(z) && isNum(thr) ? (z - thr).toFixed(2) : '—';
    return '<svg class="prox" viewBox="0 0 ' + W + ' 12" role="img" aria-label="离触发线 ' + Math.round(prox * 100) + '%">' +
      '<rect class="track" x="0" y="3" width="' + W + '" height="6" rx="3"/><rect class="fill' + (prox >= 1 ? ' full' : '') + '" x="0" y="3" width="' + (W * prox).toFixed(1) + '" height="6" rx="3"/>' +
      '<line class="tick" x1="' + (W - 1) + '" x2="' + (W - 1) + '" y1="0" y2="12"/></svg>' +
      '<div class="prox-tip">离触发线还差 <span class="num">' + esc(gap) + '</span></div>';
  }

  function trendWord(ch) {
    if (!isNum(ch)) return '';
    if (ch <= -0.3) return '<span class="tag sell">走近</span>';
    if (ch >= 0.3) return '<span class="tag">走远</span>';
    return '<span class="tag off">持平</span>';
  }

  function viewOverview(s) {
    var o = s.overview;
    if (!o || o.error) {
      return '<section class="card"><h2>市场概览</h2><p class="empty">概览还没有数据' + (o && o.error ? '：' + esc(o.error) : '') +
        '。电脑上的牛牛更新到最新版并推送一次后，这里就有了；其他页面不受影响。</p></section>';
    }
    var lv = o.level || {}, mk = o.market || {}, br = mk.breadth || {}, hist = o.history || {}, sg = o.signal || {};
    var html = '';


    html+='<section class="card tight"><h2>两种市场情绪</h2><div class="kv"><span>大盘恐慌 · '+esc(md(o.as_of))+'</span><b>'+esc(lv.label||'资料不足')+'</b><span>连板情绪 · '+esc(o.limit_board&&o.limit_board.date?md(o.limit_board.date):'—')+'</span><b>'+esc(o.limit_board && !o.limit_board.stale ? o.limit_board.phase_zh||'资料不足' : '待更新')+'</b></div></section>';
    // 1. 现在情绪
    html += '<section class="card"><h2>大盘恐慌程度<small>' + md(o.as_of) + ' 收盘</small></h2>' +
      '<div class="mood"><b class="mood-' + esc(lv.tone) + '">' + esc(lv.label || '—') + '</b><span class="muted small">大盘恐慌 z = ' + num(lv.z, 2) +
      (isNum(lv.pct) ? ' · 历史上 ' + pct(lv.pct, 0) + ' 的交易日比现在更悲观' : '') + '</span></div>' +
      gauge(lv) + '<p>' + esc(lv.text || '') + '</p>' +
      '<div class="tiles">' +
      '<div class="tile"><span>最近收盘（等权）</span><b>' + pctc(mk.today, 2) + '</b></div>' +
      '<div class="tile"><span>近 20 日</span><b>' + pctc(mk.mk20, 1) + '</b></div>' +
      '<div class="tile"><span>上涨家数占比</span><b>' + pct(br.up_share, 0) + '</b></div>' +
      '<div class="tile"><span>20 日跌超 10% 的占比</span><b>' + pct(br.r20_below_10_share, 0) + '</b></div></div>' +
      '<p class="small muted">“情绪”指策略看的下跌恐慌程度：全市场等权指数近 20 日涨跌 ÷ 它自己的波动。绿 = 恐慌那一头，红 = 过热那一头。不是涨停板情绪。</p></section>';

    // 1b. 涨停板情绪（另一把尺子：打板资金的冷热；库没更新到今天就只提示，不当现在）
    var lb = o.limit_board;
    if (lb && !lb.stale) {
      var m = lb.metrics || {};
      html += '<section class="card"><h2>涨停板情绪<small>' + md(lb.date) + ' 收盘</small></h2>' +
        '<div class="mood"><b class="mood-calm">' + esc(lb.phase_zh || '—') + '</b><span class="muted small">温度 ' + num(lb.temperature, 0) + ' / 100 · 近 3 日 ' +
        (isNum(lb.change3) ? (lb.change3 > 0 ? '+' : '') + num(lb.change3, 0) : '—') + '</span></div>' +
        '<div class="tiles">' +
        '<div class="tile"><span>涨停 / 跌停（非 ST）</span><b><em class="up">' + num(m.limit_up_count_non_st, 0) + '</em> / <em class="down">' + num(m.limit_down_count_non_st, 0) + '</em></b></div>' +
        '<div class="tile"><span>最高连板</span><b>' + num(m.max_streak, 0) + ' 板</b></div>' +
        '<div class="tile"><span>炸板率</span><b>' + pct(m.broken_rate, 0) + '</b></div>' +
        '<div class="tile"><span>昨日涨停今天均涨</span><b>' + pctc(m.prev_limit_up_avg_return, 1) + '</b></div></div>';
      var lt = (lb.trend || []).filter(function (r) { return isNum(r.temperature); });
      if (lt.length > 1) html += '<h3 class="sub">最近 ' + lt.length + ' 个交易日的温度</h3>' + chart(lt.map(function (r) { return r.temperature; }), lt.map(function (r) { return md(r.date); }), { base: 50, label: '涨停板情绪温度', h: 100, fmt: function (v) { return v.toFixed(0); } });
      html += '<p class="small muted">' + esc(lb.note || '') + ' 它和上面的下跌恐慌是两回事：这里看的是打板资金的冷热，抄底策略不用它做买卖决定。</p></section>';
    } else if (lb && lb.stale) {
      html += '<div class="banner warn">涨停板情绪库只更新到 <b>' + md(lb.date) + '</b>，不是最新，这里先不显示。电脑上的每日自动更新恢复后会自动出现。</div>';
    }

    // 2. 有没有信号
    var open = (sg.books || []).filter(function (b) { return b.gate_open; });
    html += '<section class="card"><h2>有没有信号</h2>';
    if (open.length) {
      html += '<p><span class="tag open">有信号</span> ' + open.map(function (b) { return esc(b.label); }).join('、') + '</p>' +
        '<p class="small">按规则：下一个开盘日（' + md(o.plan_day) + '）开盘买、持有 20 个交易日。候选在「策略」里各本的详情，按你的资金算的买卖清单在「持仓」页。</p>';
    } else {
      html += '<p><span class="tag off">没有</span> ' + sg.n_books + ' 本账都没触发开仓。空仓等待是正常状态，不用做任何事。</p>';
    }
    if (sg.n_hold) html += '<p class="small">你录入的持仓 ' + sg.n_hold + ' 只' + (sg.sells_due ? '，其中 <b>' + sg.sells_due + ' 只</b>按规则到了卖出的日子（「持仓」页）' : '，暂时没有到期要卖的') + '。</p>';
    html += '<details><summary>' + sg.n_books + ' 本账逐个看</summary><div class="scroll"><table class="tbl"><thead><tr><th>账</th><th>状态</th><th class="n">候选</th></tr></thead><tbody>' +
      (sg.books || []).map(function (b) {
        return '<tr><td>' + esc(b.label) + '</td><td>' + (b.gate_open ? '<span class="tag open">触发</span>' : '<span class="tag off">未触发</span>') + '</td><td class="n num">' + (b.gate_open ? b.n_picks : '—') + '</td></tr>';
      }).join('') + '</tbody></table></div></details></section>';

    // 3. 离触发还差多少
    html += '<section class="card"><h2>离触发还差多少<small>z ≤ ' + num(o.threshold, 1) + ' 才触发</small></h2>';
    (o.layers || []).forEach(function (l) {
      html += '<div class="layer"><div class="lh"><b>' + esc(l.key) + ' ' + esc(l.name) + '</b><span class="muted small">' + esc(l.detail || '') + '</span>' +
        (l.state === 'open' ? '<span class="tag open">已触发</span>' : trendWord(l.change3)) + '</div>' + proxBar(l.z, l.threshold) +
        '<div class="small muted">z = <span class="num">' + num(l.z, 2) + '</span> · 还差 <span class="num">' + num(l.gap, 2) + '</span>（近 3 个交易日 ' +
        (isNum(l.change3) ? (l.change3 > 0 ? '+' : '') + num(l.change3, 2) : '—') + '）</div></div>';
    });
    var tr = (o.trend || []).filter(function (r) { return isNum(r.a); });
    if (tr.length > 1) {
      html += '<h3 class="sub">最近 ' + tr.length + ' 个交易日的大盘 z</h3>' + chart(tr.map(function (r) { return r.a; }), tr.map(function (r) { return md(r.date); }), { base: o.threshold, label: '大盘 z', h: 100 });
    }
    html += '</section>';

    // 4. 后面会怎样
    var scn = o.scenarios || [];
    html += '<section class="card"><h2>后面可能怎样<small>规则推演，不是预测</small></h2>' +
      '<p class="small">要让「大盘恐慌」层触发，大盘（全市场等权）接下来得<b>连续每天这样跌</b>：</p>' +
      '<div class="scroll"><table class="tbl"><thead><tr><th>连跌</th><th class="n">每天约</th><th class="n">累计约</th></tr></thead><tbody>' +
      scn.map(function (c) {
        return '<tr><td>' + c.days + ' 天</td><td class="n">' + (c.daily == null ? '<span class="muted">一天跌不到</span>' : '<span class="num down">' + pct(c.daily, 2) + '</span>') + '</td><td class="n">' + (c.cum == null ? '—' : '<span class="num down">' + pct(c.cum, 1) + '</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<p class="small muted">用的是和策略同一套公式（滚动 20 日涨跌 ÷ 波动），已把老的一天滚出窗口、波动变大算进去。</p>';
    if (hist.days != null) {
      html += '<h3 class="sub">这一层过去的表现（历史类比）</h3><ul class="plain small">' +
        '<li>2007 年以来，大盘恐慌层触发过 <b>' + hist.days + '</b> 天（占 ' + pct(hist.share, 1) + '），连成 <b>' + hist.episodes + '</b> 段，平均每年约 ' + num(hist.per_year, 1) + ' 段。</li>' +
        (hist.last_date ? '<li>最近一次在 ' + esc(hist.last_date) + '，到现在 ' + hist.since_last + ' 个交易日。</li>' : '') +
        (hist.fwd_median != null ? '<li>每一段触发的第一天之后 ' + hist.horizon + ' 个交易日，大盘（等权）涨跌：中位数 ' + pctc(hist.fwd_median, 1) + '，上涨的占 ' + pct(hist.fwd_win, 0) + '，最差 ' + pctc(hist.fwd_worst, 0) +
          '；任选一天同样往后看：中位数 ' + pctc(hist.base_median, 1) + '，上涨占 ' + pct(hist.base_win, 0) + '。</li>' : '') + '</ul>' +
        '<p class="small muted">历史上触发后大盘平均更容易反弹一些，但也有接着大跌的（最差那一段）。样本是 ' + hist.fwd_n + ' 段，且互相重叠，只当参考。</p>';
    }
    html += '</section>';

    // 5. 需要关注
    html += '<section class="card"><h2>需要关注什么</h2>';
    (o.watch || []).forEach(function (w) {
      html += '<div class="watch w-' + esc(w.tone) + '"><b>' + esc(w.title) + '</b><p>' + esc(w.text) + '</p></div>';
    });
    html += '<p class="small muted">' + esc(o.caveat || '') + '</p></section>';
    return html;
  }

  // ------------------------------------------------------------------ 今日信号
  function viewSignal(s, only) {          // only：「策略」详情页只看这一本，不显示切换条
    var kind = only || state.pick.signal;
    if (s.kinds.indexOf(kind) < 0) kind = state.pick.signal = s.kinds[0];
    var sig = s.signals[kind] || {};
    var html = '';
    if (!only) {
      var open = s.kinds.filter(function (k) { return s.signals[k] && s.signals[k].gate_open; });
      var when = '<b>' + md(s.data_date) + ' 收盘时</b>';
      html += '<div class="banner ' + (open.length ? 'warn' : 'ok') + '">' +
        (open.length ? when + '有开仓信号：' + open.map(function (k) { return esc(s.labels[k]); }).join('、') : when + '没有任何一本触发开仓信号。空仓等待是正常状态。') + '</div>';
      html += chips('signal', s.kinds, function (k) { return shortLabel(s, k); }, kind, function (k) { return s.signals[k] && s.signals[k].gate_open; });
    }
    if (sig.error) return html + '<section class="card"><h2>' + esc(s.labels[kind]) + '</h2><p class="empty">这一本没算出来：' + esc(sig.error) + '</p></section>';

    var isFusion = !!sig.sleeves;
    html += '<section class="card"><h2>' + esc(only ? '最新的信号' : s.labels[kind]) + '<small>' + md(sig.date) + ' 收盘后</small></h2>';
    html += '<p>' + (sig.gate_open ? '<span class="tag open">闸门已开</span> 触发的层：' + esc((sig.fired || []).join(' / ') || '—') : '<span class="tag off">闸门未开</span> 今天不开新仓') + '</p>';
    html += '<div class="tiles">' +
      '<div class="tile"><span>大盘恐慌 z（≤ ' + num(sig.z_threshold, 1) + ' 触发）</span><b class="' + (isNum(sig.z) && sig.z <= (sig.z_threshold || -1.5) ? 'up' : '') + '">' + num(sig.z, 2) + '</b></div>' +
      '<div class="tile"><span>大盘近 20 日涨跌</span><b>' + pctc(sig.mk20, 1) + '</b></div></div>';
    if (isFusion) {
      html += '<div class="scroll"><table class="tbl"><thead><tr><th>层</th><th>最弱的一组</th><th class="n">z</th><th class="n">候选</th><th>状态</th></tr></thead><tbody>';
      ['A', 'C', 'B'].forEach(function (k) {
        var sl = sig.sleeves[k]; if (!sl) return;
        html += '<tr><td>' + k + ' ' + esc(sl.name) + '</td><td>' + esc(sl.detail || '—') + (sl.blacklisted ? ' <span class="tag blacklist" title="该行业在 D4 黑名单里，不进入买入池">黑名单</span>' : '') + '</td><td class="n num">' + num(sl.z, 2) +
          '</td><td class="n num">' + (sl.n_pool || 0) + '</td><td>' + (sl.gate ? '<span class="tag open">触发</span>' : '<span class="tag off">未触发</span>') + '</td></tr>';
      });
      html += '</tbody></table></div>';
      var mp = sig.market_position;
      if (mp && mp.on) {
        html += '<p class="small ' + (mp.blocked ? '' : 'muted') + '">近高点过滤：大盘离近 ' + mp.window + ' 日高点 ' + (isNum(mp.gap) ? pct(Math.abs(mp.gap), 1) : '—') +
          (mp.blocked ? '，<b>今天的信号被它挡掉了</b>（不足 ' + pct(mp.pct, 0) + '）。' : '（低于 ' + pct(mp.pct, 0) + ' 才会挡）。') + '</p>';
      }
      if (sig.blacklist && sig.blacklist.length) html += '<p class="small muted">B 层黑名单行业：' + esc(sig.blacklist.join('、')) + '</p>';
    } else if (sig.market_z != null) {
      html += '<p class="small muted">行业最弱 z：' + num(sig.z, 2) + '（大盘 ' + num(sig.market_z, 2) + '）</p>';
    }
    html += '</section>';

    // 候选股：带搜索框
    var picks = sig.picks || [];
    var allPicks = picks;
    var kw = state.search.signal || '';
    var disp = kw ? filterRows(allPicks, kw, ['code', 'name', 'group', 'sleeve']) : allPicks;
    var plan = allPicks.filter(function (p) { return p.in_plan !== false; });

    var searchBar = '';
    if (allPicks.length) {
      searchBar = '<div class="search-bar"><input type="search" id="sig-search" placeholder="搜索代码/名称/行业/层…" value="' + esc(kw) + '"></div>';
    }

    html += '<section class="card"><h2>候选股<small>' + (picks.length ? '计划买 ' + plan.length + ' 只，其余备选' : '') + '</small></h2>' + searchBar;
    if (!disp.length) {
      html += '<p class="empty">' + (kw ? '没有匹配的候选股。' : (sig.gate_open ? '闸门开了，但今天没有可买的股票。' : '闸门没开，没有候选。')) + '</p>';
    } else {
      html += '<div class="scroll"><table class="tbl"><thead><tr><th>#</th><th>股票</th>' + (isFusion ? '<th>层</th>' : '') + '<th class="n">收盘</th><th class="n">20 日</th>' +
        (isFusion && picks.some(function (p) { return p.plan_shares != null; }) ? '<th class="n">股数</th>' : '') + '</tr></thead><tbody>';
      disp.forEach(function (p) {
        html += '<tr' + rowCode(p.code) + (p.in_plan === false ? ' class="muted"' : '') + '><td class="num">' + esc(p.rank) + '</td><td>' + esc(short(p.code)) + '<span class="nm">' + esc(p.name || '') + (p.group ? ' · ' + esc(p.group) : '') + '</span></td>' +
          (isFusion ? '<td>' + esc(p.sleeve) + '</td>' : '') + '<td class="n num">' + num(p.close, 2) + '</td><td class="n">' + pctc(p.ret20, 1) + '</td>' +
          (isFusion && picks.some(function (q) { return q.plan_shares != null; }) ? '<td class="n num">' + (p.plan_shares != null ? money(p.plan_shares) : '—') + '</td>' : '') + '</tr>';
      });
      html += '</tbody></table></div>';
      if (sig.picks_total && sig.picks_total > picks.length) html += '<p class="small muted">只显示前 ' + picks.length + ' 只，共 ' + sig.picks_total + ' 只。</p>';
    }
    html += '</section>';

    var rec = (sig.recent || []).filter(function (r) { return isNum(r.a != null ? r.a : r.z); });
    if (rec.length > 1) {
      var key = rec[0].a != null ? 'a' : 'z';
      html += '<section class="card"><h2>最近 ' + rec.length + ' 个交易日的大盘 z<small>低于 ' + num(sig.z_threshold, 1) + ' 才触发</small></h2>' +
        chart(rec.map(function (r) { return r[key]; }), rec.map(function (r) { return md(r.date); }), { base: sig.z_threshold, label: '大盘 z', h: 100, color: '#f6b72f' }) + '</section>';
    }
    var inds = (sig.industries || []).filter(function (r) { return isNum(r.z); }).slice(0, 5);
    if (inds.length) {
      html += '<section class="card"><h2>最接近触发的行业<small>z 越低越恐慌</small></h2><div class="scroll"><table class="tbl"><thead><tr><th>行业</th><th class="n">z</th><th class="n">20 日</th><th></th></tr></thead><tbody>' +
        inds.map(function (r) { return '<tr><td>' + esc(r.name) + '</td><td class="n num">' + num(r.z, 2) + '</td><td class="n">' + pctc(r.ret20, 1) + '</td><td>' + (r.triggered ? '<span class="tag open">触发</span>' : '') + '</td></tr>'; }).join('') +
        '</tbody></table></div></section>';
    }
    return html;
  }

  // ------------------------------------------------------------------ 前向跟踪
  var STATUS = { waiting: '等待买入', open: '持有中', closed: '已结算', not_filled: '没买进' };

  function viewForward(s, only) {
    var kind = only || state.pick.forward;
    if (s.kinds.indexOf(kind) < 0) kind = state.pick.forward = s.kinds[0];
    var f = s.forward[kind] || {};
    var html = '';
    if (!only) {
      html += '<div class="banner ok">前向跟踪 = 参数冻结后，每天把当天的信号记下来，之后用真实后续行情结算。只有这个数字才能说明策略在样本外是否有效；样本内回测不算。</div>';
      html += chips('forward', s.kinds, function (k) { return shortLabel(s, k); }, kind);
    }
    if (f.error) return html + '<section class="card"><h2>' + esc(s.labels[kind]) + '</h2><p class="empty">这一本没算出来：' + esc(f.error) + '</p></section>';
    var sm = f.summary || {};
    html += '<section class="card"><h2>' + esc(only ? '前向记录' : s.labels[kind]) + '<small>' + (f.start_date ? '从 ' + f.start_date + ' 开始记录' : '') + '</small></h2>';
    if (!sm.n_records) {
      html += '<p class="empty">还没有记录。这一本只在“闸门打开、有候选、数据还新鲜”的交易日记录，没触发就没有记录。</p></section>';
      return html;
    }
    html += '<div class="tiles">' +
      '<div class="tile"><span>信号条数</span><b>' + sm.n_records + '<small class="muted"> · 已结算 ' + sm.n_closed + '</small></b></div>' +
      '<div class="tile"><span>每条信号平均收益</span><b>' + pctc(sm.mean_signal_ret, 2) + '</b></div>' +
      '<div class="tile"><span>信号胜率</span><b>' + pct(sm.signal_win_rate, 0) + '</b></div>' +
      '<div class="tile"><span>单只胜率（' + (sm.n_picks || 0) + ' 只）</span><b>' + pct(sm.pick_win_rate, 0) + '</b></div></div>';
    if (sm.note) html += '<p class="small muted">' + esc(sm.note) + '</p>';
    html += '</section>';

    // 状态筛选
    var filterHtml = '<div class="filter-row">' +
      ['all', 'waiting', 'open', 'closed'].map(function (k) {
        var labelMap = { all: '全部', waiting: '等待买入', open: '持有中', closed: '已结算' };
        return '<button class="chip" data-ff="' + k + '" aria-pressed="' + (state.forwardFilter === k) + '">' + labelMap[k] + '</button>';
      }).join('') + '</div>';

    if (f.portfolio && f.portfolio.curve) {
      var c = f.portfolio.curve, eq = c.equity, last = eq.filter(isNum).slice(-1)[0];
      html += '<section class="card"><h2>前向净值<small>本金 = 1，含成本</small></h2><div class="tiles">' +
        '<div class="tile"><span>累计</span><b>' + pctc(isNum(last) ? last - 1 : null, 1) + '</b></div>' +
        '<div class="tile"><span>最大回撤</span><b>' + pctc(maxDrawdown(eq), 1) + '</b></div></div>' +
        chart(eq, c.dates.map(md), { base: 1, label: '前向净值', color: '#f6b72f' }) +
        ((f.portfolio.mismatched || []).length ? '<p class="small muted">有 ' + f.portfolio.mismatched.length + ' 天的记录和现在重算的候选不完全一致（数据修订等），以记录为准。</p>' : '') + '</section>';
      var op = f.portfolio.open_positions || [];
      if (op.length) {
        html += '<section class="card"><h2>模拟持仓<small>' + op.length + ' 只</small></h2><div class="scroll"><table class="tbl"><thead><tr><th>股票</th><th>信号日</th><th class="n">浮盈</th></tr></thead><tbody>' +
          op.map(function (p) { return '<tr' + rowCode(p.code) + '><td>' + esc(short(p.code)) + '<span class="nm">' + esc(p.name || p.sleeve || '') + '</span></td><td class="num">' + md(p.signal) + '</td><td class="n">' + pctc(p.ret != null ? p.ret : p.mtm, 1) + '</td></tr>'; }).join('') +
          '</tbody></table></div></section>';
      }
    }
    var recs = (f.records || []).filter(function (r) {
      if (state.forwardFilter === 'all') return true;
      return r.status === state.forwardFilter;
    });
    html += '<section class="card"><h2>信号记录<small>最近 ' + recs.length + ' 条（筛选：' + { all: '全部', waiting: '等待买入', open: '持有中', closed: '已结算' }[state.forwardFilter] + '）</small></h2>' + filterHtml;
    recs.forEach(function (r) {
      var ret = r.status === 'closed' ? r.mean_ret : r.mean_mtm;
      html += '<details><summary><b class="num">' + md(r.signal_date) + '</b> <span class="tag">' + esc(STATUS[r.status] || r.status) + '</span> ' +
        (r.fired && r.fired.length ? '<span class="muted small">' + esc(r.fired.join('/')) + '</span> ' : '') + pctc(ret, 2) + '</summary>' +
        '<div class="scroll"><table class="tbl"><thead><tr><th>股票</th><th>层</th><th class="n">收益</th></tr></thead><tbody>' +
        (r.rows || []).map(function (p) { return '<tr' + rowCode(p.code) + '><td>' + esc(short(p.code)) + '<span class="nm">' + esc(p.name || '') + '</span></td><td>' + esc(p.sleeve || '') + '</td><td class="n">' + (p.status === 'not_filled' ? '<span class="muted">没买进</span>' : pctc(p.ret != null ? p.ret : p.mtm, 1)) + '</td></tr>'; }).join('') +
        '</tbody></table></div></details>';
    });
    return html + '</section>';
  }

  // ------------------------------------------------------------------ 我的持仓
  var HSTAT = { overdue: ['已到期', 'sell'], due: ['明天卖', 'sell'], hold: ['持有', ''], pending: ['未到买入日', ''], unknown: ['不在面板', ''] };

  function viewHoldings(s) {
    if(!s.holdings)return '<section class="card"><h2>我的持仓</h2><p class="empty">快照缺少持仓记录。</p></section>';
    var h = s.holdings;
    if (h.error) return '<section class="card"><h2>我的持仓</h2><p class="empty">没算出来：' + esc(h.error) + '</p></section>';
    var variants = Object.keys(h.plans || {});
    variants = variants.filter(function (k) { return k.charAt(0) === 'F'; }).concat(variants.filter(function (k) { return k.charAt(0) !== 'F'; }));   // F 放前面
    var v = state.pick.holdings; if (variants.indexOf(v) < 0) v = state.pick.holdings = variants[0];
    var p = (h.plans || {})[v] || {};
    var html = '<div class="banner ok">持仓只在电脑上录入和修改，手机只看。清单按所选策略的规则算；这里不下单、不连券商。</div>';
    html += chips('holdings', variants, function (k) { return k; }, v);
    if (p.error) return html + '<section class="card"><p class="empty">' + esc(p.error) + '</p></section>';

    html+='<section class="card tight"><b>当前计划 · '+esc(v||'—')+'</b><p>卖出 '+(p.sells||[]).length+' 只 · '+(p.stale?'买入计划已过期':'买入 '+(p.buys||[]).length+' 只')+'</p><span class="small muted">计划日 '+esc(p.plan_day||'—')+' · 快照行情 '+esc(s.data_date)+'</span></section>';
    // 持仓总汇总
    var rows = h.holdings || [];
    var totalValue = 0, totalPnlAmt = 0, priced=0;
    rows.forEach(function (r) { totalValue += isNum(r.value) ? r.value : 0; if(isNum(r.close) && isNum(r.shares) && isNum(r.cost) && r.cost>0){totalPnlAmt+=(r.close-r.cost)*r.shares;priced++;} });

    html += '<section class="card"><h2>' + esc(p.plan_day ? md(p.plan_day) + '（' + wd(p.plan_day) + '）' : '明天') + '要做什么<small>策略 ' + esc(v) + '</small></h2>' +
      '<div class="kv"><span>账户总资产</span><span class="num">' + num(h.equity_wan, 1) + ' 万</span><span>持仓</span><span class="num">' + (h.n_holdings || 0) + ' 只</span>' +
      (p.f ? '<span>E6 那份（' + pct(p.f.w_e6, 0) + '）</span><span class="num">' + wan(p.f.e6_amount) + '</span><span>D4 那份（' + pct(p.f.w_d4, 0) + '），下面的清单按它算</span><span class="num">' + wan(p.f.d4_amount) + '</span>' : '') +
      '<span>持仓市值</span><span class="num">' + money(totalValue) + ' 元</span><span>'+ (priced===rows.length?'总浮盈':'已知成本浮盈（'+priced+'/'+rows.length+'）') +'</span><span class="num ' + (totalPnlAmt >= 0 ? 'up' : 'down') + '">' + (priced||!rows.length?(totalPnlAmt >= 0 ? '+' : '') + money(totalPnlAmt)+' 元':'资料不足') + '</span></div>';
    (p.notes || []).forEach(function (t) { html += '<p class="small muted">· ' + esc(t) + '</p>'; });
    html += '</section>';

    // 搜索框
    var hk = state.search.holdings || '';
    var dispHoldings = hk ? filterRows(rows, hk, ['code', 'name', 'sleeve']) : rows;

    html += '<section class="card"><h2>卖出<small>' + (p.sells || []).length + ' 只</small></h2>';
    if (!(p.sells || []).length) html += '<p class="empty">没有要卖的。</p>';
    else html += '<div class="scroll"><table class="tbl"><thead><tr><th>股票</th><th class="n">股数</th><th class="n">盈亏</th><th>说明</th></tr></thead><tbody>' + p.sells.map(function (r) {
      return '<tr' + rowCode(r.code) + '><td>' + esc(short(r.code)) + '<span class="nm">' + esc(r.name || '') + '</span></td><td class="n num">' + money(r.shares) + '</td><td class="n">' + pctc(r.pnl, 1) + '</td><td class="wrap">' + esc(r.advice) + '</td></tr>';
    }).join('') + '</tbody></table></div>';
    html += '</section>';

    html += '<section class="card"><h2>买入<small>' + (p.buys || []).length + ' 只' + (p.new_money ? ' · 约 ' + money(p.new_money) + ' 元' : '') + '</small></h2>';
    if (p.stale) html += '<p class="empty">数据已过期，不出买入计划。</p>';
    else if (!(p.buys || []).length) html += '<p class="empty">' + (p.gate_open ? '闸门开了，但没有可买的（名额满、仓位上限或买不起一手）。' : '闸门没开，不买。') + '</p>';
    else html += '<div class="scroll"><table class="tbl"><thead><tr><th>层</th><th>股票</th><th class="n">股数</th><th class="n">金额</th><th class="n">收盘</th></tr></thead><tbody>' + p.buys.map(function (r) {
      return '<tr' + rowCode(r.code) + '><td>' + esc(r.sleeve) + '</td><td>' + esc(short(r.code)) + '<span class="nm">' + esc(r.name || '') + '</span></td><td class="n num">' + money(r.shares) + '</td><td class="n num">' + money(r.amount) + '</td><td class="n num">' + num(r.close, 2) + '</td></tr>';
    }).join('') + '</tbody></table></div>';
    if ((p.spares || []).length) html += '<details><summary>备选 ' + p.spares.length + ' 只（买不进时顺延）</summary><p class="small">' + p.spares.map(function (r) { return esc(r.sleeve + short(r.code) + ' ' + (r.name || '')); }).join('、') + '</p></details>';
    html += '</section>';

    html += '<section class="card"><h2>全部持仓<small>' + dispHoldings.length + ' 只（共 ' + rows.length + ' 只）</small></h2>';
    var searchBar = '';
    if (rows.length) {
      searchBar = '<div class="search-bar"><input type="search" id="hold-search" placeholder="搜索代码/名称/层…" value="' + esc(hk) + '"></div>';
    }
    html += searchBar;
    if (!dispHoldings.length) {
      html += '<p class="empty">' + (hk ? '没有匹配的持仓。' : '还没有录入持仓。在电脑的“我的持仓”里录入，推送后这里会显示。') + '</p>';
    } else {
      html += '<div class="scroll"><table class="tbl"><thead><tr><th>股票</th><th class="n">股数</th><th class="n">市值</th><th class="n">盈亏</th><th>状态</th></tr></thead><tbody>' + dispHoldings.map(function (r) {
        var st = HSTAT[r.status] || [r.status, ''];
        return '<tr' + rowCode(r.code) + '><td>' + esc(short(r.code)) + '<span class="nm">' + esc(r.name || '') + (r.sleeve ? ' · ' + esc(r.sleeve) + '层' : '') + '</span></td><td class="n num">' + money(r.shares) + '</td><td class="n num">' + money(r.value) + '</td><td class="n">' + pctc(r.pnl, 1) + '</td><td><span class="tag ' + st[1] + '">' + st[0] + '</span>' +
          (r.days_held != null ? '<span class="nm">第 ' + r.days_held + ' 天</span>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    }
    return html + '</section>';
  }

  // ------------------------------------------------------------------ 说明
  function viewGuide(s) {
    var html = '<section class="card"><h2>怎么看这个页面</h2><ul class="plain">' +
      '<li><b>今天</b>是首页：按交易日的时间顺序排好今天（收盘后就是下一个交易日）要做的事，金额按你选的 F1～F4 和电脑上填的账户总资产算。</li>' +
      '<li><b>策略</b>：每个策略一行，点进去看规则、最新信号、回测曲线和前向记录。</li>' +
      '<li><b>持仓</b>：电脑上录入的持仓，和按所选策略算出的明天买卖清单。</li>' +
      '<li><b>市场</b>：现在的下跌恐慌程度、有没有信号、离触发还差多少、规则推演和历史类比、该盯什么，另有涨停板情绪。它只用策略自己的数据，不是预测。</li>' +
      '<li><b>只读、纸面</b>：不下单、不连券商；信号只是按规则算出来的“明天可以考虑什么”。</li>' +
      '<li><b>数据每天收盘后更新一次</b>：电脑上的牛牛算完推上来，数据日期在顶部。过了下一个开盘就是旧数据。</li>' +
      '<li><b>红涨绿跌</b>：红色是上涨 / 盈利，绿色是下跌 / 亏损。</li>' +
      '<li><b>数据是加密的</b>：服务器上只有密文，口令只在这台手机和电脑上。</li></ul></section>';
    html += '<section class="card"><h2>F 系列原登记回测</h2><div class="scroll"><table class="tbl"><thead><tr><th>策略</th><th>区间</th><th class="n">年化</th><th class="n">最大回撤</th></tr></thead><tbody>' +
      fDefs(s).map(function (d) {
        var b = d.backtest || {}, t = b.total || {};
        return '<tr><td><button class="link" data-open="' + esc(d.id) + '">' + esc(accountLabel(s,d.id)) + '</button></td><td>' +
          esc(b.first) + ' 至 ' + esc(b.last) + '</td><td class="n">' + pct(t.cagr,2) + '</td><td class="n">' + pct(isNum(t.mdd) ? Math.abs(t.mdd) : null,2) + '</td></tr>';
      }).join('') + '</tbody></table></div></section>';
    html += '<section class="card"><h2>抄底策略</h2><ul class="plain">' +
      '<li><b>A</b> 大盘恐慌：全市场平均 z ≤ −1.5 时买“跌破布林下轨后收复”的股票。</li>' +
      '<li><b>B</b> 行业恐慌：某个申万一级行业 z ≤ −1.5 时，买该行业中按 20 日跌幅筛选的股票。</li>' +
      '<li><b>D</b> 三层合一：大盘（A）、成交额分档（C）、行业（B）三种恐慌各管一层，共用一笔钱。</li>' +
      '<li><b>D1</b> D 换成“离 60 日高点回撤最深优先”的候选排序。</li>' +
      '<li><b>D2</b> D1 加近高点过滤：大盘离近高点太近时不开新仓。</li>' +
      '<li><b>D3</b> D2 再把层优先级改成 C 先 A 后。</li>' +
      '<li><b>D4</b> D3 的 B 层排除房地产、国防军工，自 2026-11-13 起也排除环保。</li></ul>' +
      '<p class="small muted">D2～D4 的回测数字都是样本内，真实表现要看“前向跟踪”。</p></section>';
    html += '<section class="card"><h2>E6 龙头扫板</h2><p>和上面的抄底策略无关，来自独立打板研究：每天只看昨天涨停股里开盘最强、身位最高的那一只，' +
      '盘中摸到涨停价就挂涨停价买，收盘封住就拿、没封住就卖。它在「策略」里，有前向记录、9:25 的提醒和下一个交易日的名单。</p></section>';
    if (s.results && s.results.rows) {
      html += '<section class="card"><h2>原登记回测<small>2008-01-02 至 2026-11-06 · 扣费 · 245 交易日年化</small></h2><div class="scroll"><table class="tbl"><thead><tr>' + s.results.head.map(function (h, i) { return '<th class="' + (i ? 'n' : '') + '">' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        s.results.rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td class="' + (i ? 'n num' : 'wrap') + '">' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' +
        '<p class="small muted">冻结面板含 290 只退市股。各策略杠杆按审计账户配置列示。</p></section>';
    }
    html += '<section class="card"><h2>这台手机</h2><p class="small muted">快照生成于 ' + esc(dt(s.generated_at)) + '。</p>' +
      '<button class="btn" id="forget">忘记口令并锁定</button></section>';
    return html;
  }

  // ------------------------------------------------------------------ 策略 E6（龙头扫板）前向记录（研究中，只记录不交易）
  var E6_NAME = { 'E6': 'E6 龙头扫板', 'E6-U': 'E6-U 行业唯一最高板', 'E6b': 'E6b 龙头开盘买' };
  function e6Tag(r) {
    var st = String(r.status || '');
    if (st.indexOf('持有中') === 0) return '<span class="tag open">持有中</span>';
    if (st === '已卖出') return '<span class="tag">已卖出</span>';
    return '<span class="tag off">' + esc(st.replace('，不做', '·不做')) + '</span>';
  }
  function e6Ret(r) { return isNum(r.ret) ? pctc(r.ret / 100, 1) : '<span class="muted">—</span>'; }
  function xmult(v) {      // 倍数：太大时用万 / 亿
    if (!isNum(v)) return '—';
    if (v >= 1e8) return (v / 1e8).toFixed(1) + ' 亿倍';
    if (v >= 1e4) return (v / 1e4).toFixed(1) + ' 万倍';
    return '×' + (v >= 100 ? v.toFixed(0) : v.toFixed(v >= 10 ? 1 : 2));
  }
  // 回测曲线按年放大（11-02）：点「每年」表里的年份，曲线切到那一年（以上一年最后一个点=1 重算）
  function eqZoom(bt, id) {
    var eq = bt.equity || [], ds = bt.dates || [], zy = (state.zoomYear || {})[id];
    if (!zy || eq.length < 2) return { eq: eq, ds: ds, zoom: null };
    var idx = [];
    for (var i = 0; i < ds.length; i++) if (String(ds[i]).slice(0, 4) === String(zy)) idx.push(i);
    if (!idx.length) return { eq: eq, ds: ds, zoom: null };
    var b = idx[0] > 0 ? idx[0] - 1 : idx[0];
    var keep = [b].concat(idx.filter(function (i) { return i !== b; }));
    var base = idx[0] > 0 ? eq[b] : 1;
    return { eq: keep.map(function (i) { return eq[i] / base; }), ds: keep.map(function (i) { return ds[i]; }), zoom: zy };
  }
  function eqZoomNote(id, ev) {
    return ev.zoom ? '<p class="small"><button class="link" data-fzoom="all" data-fid="' + esc(id) + '">看全部年份</button>　当前：' + esc(ev.zoom) + ' 年（按上年末或初始本金归一）</p>' : '';
  }
  function yRow(id, y, cells) {
    var on = (state.zoomYear || {})[id] === y;
    return '<tr class="yrow' + (on ? ' on' : '') + '" data-fy="' + esc(y) + '" data-fid="' + esc(id) + '">' + cells + '</tr>';
  }
  function e6Curve(c, title, log, id) {
    if (!c || !c.equity || c.equity.length < 2) return '';
    var t = c.total || {}, ym = function (d) { return String(d || '').slice(0, 7); };
    var p100 = function (v, d) { return isNum(v) ? pctc(v / 100, d == null ? 1 : d) : '—'; };
    var html = '<section class="card"><h2>' + esc(title || '历史账户曲线') + '<small>' + esc(ym(c.first)) + ' 至 ' + esc(ym(c.last)) + ' · 原登记回测' + (log ? ' · 对数刻度' : '') + '</small></h2><div class="tiles">' +
      '<div class="tile"><span>累计</span><b>' + xmult(t.mult) + '</b></div>' +
      '<div class="tile"><span>年化</span><b>' + p100(t.cagr,2) + '</b></div>' +
      '<div class="tile"><span>最大回撤</span><b>' + p100(t.mdd,2) + '</b></div>' +
      '<div class="tile"><span>交易 / 每笔</span><b>' + esc(t.n) + ' / ' + p100(t.mean, 2) + '</b></div></div>' +
      (function () {
        var ev = eqZoom(c, id || 'e6');
        return chart(ev.eq, ev.ds.map(ym), { base: 1, log: !!log, label: title || 'E6 历史账户曲线', color: '#f6b72f', h: 150,
          fmt: function (v) { return v >= 1e8 ? (v / 1e8).toFixed(1) + '亿' : v >= 1e4 ? (v / 1e4).toFixed(1) + '万' : xmult(v); },
          tips: ev.ds.map(function (d, i) { return ym(d) + '：' + xmult(ev.eq[i]); }) }) + eqZoomNote(id || 'e6', ev);
      })();
    var sg = c.segs || [];
    if (sg.length) {
      html += '<div class="scroll"><table class="tbl"><thead><tr><th>阶段</th><th class="n">交易</th><th class="n">每笔</th><th class="n">账户</th></tr></thead><tbody>' +
        sg.map(function (s) {
          var lb = String(s.label || ''), sp = lb.indexOf(' ');
          return '<tr><td>' + esc(sp > 0 ? lb.slice(0, sp) : lb) + (sp > 0 ? '<span class="nm">' + esc(lb.slice(sp + 1)) + '</span>' : '') + '</td><td class="n num">' + esc(s.n) +
            '</td><td class="n">' + p100(s.mean, 2) + '</td><td class="n num">' + xmult(s.mult) +
            (isNum(s.cagr) ? '<span class="nm">年化 ' + s.cagr.toFixed(1) + '%</span>' : '') + '<span class="nm">回撤 ' + (isNum(s.mdd) ? s.mdd.toFixed(1) + '%' : '—') + '</span></td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    var ys = c.years || [];
    if (ys.length) {
      html += '<h3 class="sub">每年</h3><div class="scroll"><table class="tbl"><thead><tr><th class="num">年</th><th class="n">交易</th><th class="n">每笔</th><th class="n">账户</th><th class="n">回撤</th></tr></thead><tbody>' +
        ys.slice().reverse().map(function (y) {
          return yRow(id || 'e6', y.year, '<td class="num">' + esc(y.year) + '</td><td class="n num">' + esc(y.n) + '</td><td class="n">' + p100(y.mean, 2) + '</td><td class="n">' + p100(y.acct) + '</td><td class="n">' + p100(y.mdd) + '</td>');
        }).join('') + '</tbody></table></div><p class="small muted">点年份看那一年的曲线</p>';
    }
    return html + '<p class="small muted">' + esc(c.note || '') + ' 点曲线上的点看当月数值。10-20 起是前向记录，看下面几张表。</p></section>';
  }
  function e6Live(lv) {
    if (!lv || !lv.day) return '';
    var now = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);     // 北京时间的今天
    var old = lv.day !== now;
    var html = '<section class="card"><h2>今天的提醒<small>' + md(lv.day) + (old ? ' · 不是今天的，交易日 9:25 后更新' : '') + ' · 只提醒，不下单</small></h2>';
    if (lv.error) html += '<div class="banner warn">' + esc(lv.error) + '</div>';
    var o = lv.open;
    if (o && o.pick) {
      var p = o.pick;
      html += '<p class="small muted">' + esc(String(o.at || '').slice(11, 19)) + ' 按 9:25 开盘价排名（候选 ' + esc(o.n_cands) + ' 只，取到开盘价 ' + esc(o.n_quoted) + ' 只）' + (o.replay ? ' · 回放' : '') + '</p>' +
        '<div class="tiles"><div class="tile"><span>E6 第 1 只</span><b>' + esc(p.name || short(p.code)) + '</b></div>' +
        '<div class="tile"><span>涨停价</span><b class="num">' + (isNum(p.lim) ? p.lim.toFixed(2) : '—') + '</b></div>' +
        '<div class="tile"><span>开盘</span><b>' + (isNum(p.gap) ? pctc(p.gap / 100, 2) : '—') + '</b></div>' +
        '<div class="tile"><span>昨日连板</span><b>' + esc(p.streak_y) + ' 板</b></div></div>' +
        '<div class="banner ' + (o.skip ? 'warn' : 'ok') + '"><b>' + esc(o.action || '') + '</b></div>' +
        F_FILT.map(function (fid) {
          var g = o[fid.toLowerCase()];
          return g ? '<p class="small"><b>' + fid + '：</b>' + esc(g.action || g.error || '') + (g.error ? '' : '　' + f3Facts(g)) + '</p>' : '';
        }).join('') +
        (o['f5-4'] && o['f5-4'].phase ? '<div class="tiles"><div class="tile"><span>今日 M1.4</span><b>' + esc(o['f5-4'].phase) + '</b></div></div>' : '');
      if (!o.skip) {
        html += '<p class="small">同花顺云条件单：选按股价触发的条件单，股票 ' + esc(short(p.code)) + '，条件"最新价 ≥ ' + (isNum(p.lim) ? p.lim.toFixed(2) : '涨停价') +
          '"，委托价 ' + (isNum(p.lim) ? p.lim.toFixed(2) : '涨停价') + '（涨停价），数量用全部可用资金（全仓一只），有效期当天。具体菜单名以 App 为准。没碰到涨停价就不会买，今天就没交易。</p>';
      }
      var top = o.top || [];
      if (top.length > 1) {
        html += '<div class="scroll"><table class="tbl"><thead><tr><th class="n">名次</th><th>股票</th><th class="n">开盘</th><th class="n">昨日</th></tr></thead><tbody>' +
          top.map(function (r) {
            return '<tr' + rowCode(r.code) + '><td class="n num">' + esc(r.rk) + '</td><td>' + esc(r.name || short(r.code)) + (r.open_lim ? ' <span class="tag off">开盘涨停</span>' : '') +
              '</td><td class="n">' + (isNum(r.gap) ? pctc(r.gap / 100, 1) : '—') + '</td><td class="n num">' + esc(r.streak_y) + ' 板</td></tr>';
          }).join('') + '</tbody></table></div>';
      }
    } else if (!lv.error) {
      html += '<p class="empty">9:25 的名单还没出来（交易日 9:25:30 左右更新）。</p>';
    }
    var c = lv.close;
    if (c) {
      var hs = c.holdings || [];
      html += '<h3 class="sub">14:50 持仓<small class="muted"> ' + esc(String(c.at || '').slice(11, 16)) + '，按前向记录、全仓一只票的口径</small></h3>';
      html += hs.length ? '<div class="scroll"><table class="tbl"><thead><tr><th>股票</th><th class="n">现在</th><th>怎么办</th></tr></thead><tbody>' +
        hs.map(function (h) {
          return '<tr' + rowCode(h.code) + '><td>' + esc(h.name || short(h.code)) + '<span class="nm">' + md(h.buy) + ' 买 · 第 ' + esc(h.n) + ' 天</span></td><td class="n">' +
            (isNum(h.chg) ? pctc(h.chg / 100, 1) : '—') + '</td><td class="wrap small">' + (h.sealed ? '<span class="tag open">封住</span> ' : '') + esc(h.action) + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<p class="empty">E6 现在没有持仓，不用卖。</p>';
      F_FILT.forEach(function (fid) {      // F3 / F4 自己的全仓账户拿着、E6 没拿的那只
        var h3 = (c[fid.toLowerCase() + '_holdings'] || [])[0];
        if (h3 && !hs.some(function (h) { return h.code === h3.code; })) {
          html += '<p class="small"><b>' + fid + ' 持仓 ' + esc(h3.name || short(h3.code)) + '</b>（' + md(h3.buy) + ' 买 · 第 ' + esc(h3.n) + ' 天）：' + (h3.sealed ? '<span class="tag open">封住</span> ' : '') + esc(h3.action) + '</p>';
        }
      });
    }
    var w = lv.watch;
    if (w) {
      var we = w.events || [];
      html += '<h3 class="sub">盘中监控<small class="muted"> ' + esc(String(w.at || '').slice(11, 16)) +
        '，9:30–15:00 每 4 秒看一次：加速下跌就卖、跌停挂跌停排队</small></h3>';
      html += we.length ? we.slice().reverse().map(function (e2) {
        return '<p class="small"><b>' + esc(String(e2.at || '').slice(11, 19)) + '</b> ' +
          esc(e2.name || short(e2.code)) + '：' + esc(e2.msg) + '</p>';
      }).join('') : '<p class="small muted">今天还没有触发。</p>';
    }
    return html + '</section>';
  }
  function e6Curves(c) {
    if (!c) return '';
    // 默认全仓一只票（用户 10-20 定），放前面；1/6 资金那条作对照
    return (c.full ? e6Curve(Object.assign({}, c.full, { first: c.first, last: c.last }), '账户曲线 · 全仓一只票（默认）', true, 'e6full') : '') +
      e6Curve(c, '账户曲线 · 每个信号 1/6 资金（对照）', false, 'e6six');
  }
  function viewE6(s) {
    var e = s.e6;
    if (!e || e.error) {
      return '<section class="card"><h2>E6 龙头扫板</h2><p class="empty">' + (e && e.error ? '读不出来：' + esc(e.error) :
        '还没有 E6 的数据。台式机每个交易日 19:00 记录完会推上来。') + '</p></section>';
    }
    var html = '';
    if (e.data_date && s.data_date && e.data_date < s.data_date) {
      html += '<div class="banner warn">E6 记录只到 <b>' + md(e.data_date) + '</b>；台式机每个交易日 19:00 记一次，记完会再推上来。</div>';
    }
    // 0. 今天 9:25 / 14:50 的提醒
    html += e6Live(e.live);
    // 1. 明天怎么做
    var nx = e.next || {};
    html += '<section class="card"><h2>下一个交易日怎么做<small>按 ' + md(nx.day) + ' 收盘</small></h2>' +
      '<p><b>E6 龙头扫板</b>：开盘后，把昨天涨停的主板非 ST 股按“开盘涨幅名次 + 昨日连板名次”打分，取第 1。开盘就涨停的不做；' +
      '盘中第一次摸到涨停价，<b>3 秒内</b>挂涨停价买。收盘还封住就拿，第一次没封住那天收盘卖，最多拿 5 天。' +
      '交易日 9:25:30 左右，最上面的“今天的提醒”会给出第 1 只和云条件单怎么设，14:50 再看持仓。</p>';
    if (nx.error) {
      html += '<p class="empty">名单还没算出来：' + esc(nx.error) + '</p>';
    } else {
      var top = nx.top || [];
      if (top.length) {
        html += '<h3 class="sub">昨日连板最高的几只（打分第 1 要开盘后才知道）</h3><div class="scroll"><table class="tbl"><thead><tr><th>股票</th><th class="n">板</th><th>行业地位</th></tr></thead><tbody>' +
          top.map(function (r) {
            return '<tr' + rowCode(r.code) + '><td>' + esc(short(r.code)) + '<span class="nm">' + esc(r.name || '') + '</span></td><td class="n num">' + esc(r.board) + '</td><td class="wrap small">' +
              (r.tag === '行业唯一最高板' ? '<span class="tag open">行业唯一</span>' : esc(r.tag || '')) + '</td></tr>';
          }).join('') + '</tbody></table></div>';
      }
      var hi = nx.e6b || [];
      if (hi.length) {
        html += '<p><b>E6b 龙头开盘买</b>（最高板 ' + esc(nx.max_board) + ' 板，开盘没涨停就按开盘价买）：' +
          hi.map(function (r) { return esc(r.name || short(r.code)); }).join('、') + '</p>' +
          '<p class="small muted">' + hi.map(function (r) { return esc((r.name || '') + '：' + (r.reason || '')); }).join('；') + '</p>';
      }
      html += '<p class="small muted">名单来自同花顺涨停池，连板数按日线重算。“行业唯一”指它是申万二级行业里唯一的最高板（E6-U），只作并行记录，2010–2018 检验它没有额外价值。</p>';
    }
    html += '</section>';
    // 1b. 历史账户曲线（回测，描述性）
    html += e6Curves(e.curve);
    // 2. 持有中
    var hold = e.holding || [];
    html += '<section class="card"><h2>持有中<small>纸面记录，按收盘盯市</small></h2>';
    if (!hold.length) html += '<p class="empty">现在没有持有中的记录。</p>';
    else html += '<div class="scroll"><table class="tbl"><thead><tr><th>股票</th><th>规则</th><th class="num">买入日</th><th class="n">浮盈</th></tr></thead><tbody>' +
      hold.map(function (r) {
        return '<tr' + rowCode(r.code) + '><td>' + esc(short(r.code)) + '<span class="nm">' + esc(r.name || '') + '</span></td><td>' + esc(r.rule) + '</td><td class="num">' + md(r.date) + '</td><td class="n">' + e6Ret(r) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    html += '</section>';
    // 3. 前向记录汇总
    var sm = e.summary || [];
    html += '<section class="card"><h2>前向记录<small>' + md(e.fwd_start) + ' 起 · 只记录不交易</small></h2>' +
      '<div class="scroll"><table class="tbl"><thead><tr><th>规则</th><th class="n">信号日</th><th class="n">做了</th><th class="n">已卖</th><th class="n">每笔</th><th class="n">买到</th></tr></thead><tbody>' +
      sm.map(function (r) {
        return '<tr><td>' + esc(r.rule) + '</td><td class="n num">' + esc(r.n_days) + '</td><td class="n num">' + esc(r.n_done) + '</td><td class="n num">' + esc(r.n_closed) +
          '</td><td class="n">' + (isNum(r.closed_mean) ? pctc(r.closed_mean / 100, 2) : '—') + '</td><td class="n num">' + (r.l1_judged ? esc(r.l1_filled) + '/' + esc(r.l1_judged) : '—') + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<p class="small muted">' + sm.map(function (r) { return esc(r.rule) + ' = ' + esc((E6_NAME[r.rule] || r.rule).replace(r.rule + ' ', '')); }).join('；') + '。' +
      '“做了”= 开盘没涨停、盘中摸到涨停价（E6）或开盘价买入（E6b）；“每笔”只算已卖出的，按涨停价 / 开盘价理想成交、扣 0.25%；“买到”是 E6 用触板股盘口录制近似判断的成交数 / 判断数，L2 日包到了再精确补算。正式评估在 E6 做满 30 次或 2027-04-30。</p></section>';
    // 4. 最近信号
    var sg = e.signals || [];
    html += '<section class="card"><h2>最近的信号<small>共 ' + esc(e.n_signals) + ' 条</small></h2>';
    if (!sg.length) html += '<p class="empty">还没有信号。</p>';
    else html += '<div class="scroll"><table class="tbl"><thead><tr><th class="num">日期</th><th>股票</th><th>状态</th><th class="n">收益</th></tr></thead><tbody>' +
      sg.map(function (r) {
        return '<tr' + rowCode(r.code) + '><td class="num">' + md(r.date) + '<span class="nm">' + esc(r.rule) + '</span></td><td>' + esc(r.name || short(r.code)) +
          '<span class="nm">' + esc(r.streak_y) + ' 板' + (isNum(r.gap) ? ' · 开 ' + pct(r.gap / 100, 1, true) : '') + '</span></td><td>' + e6Tag(r) + '</td><td class="n">' + e6Ret(r) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    html += '</section>';
    return html;
  }

  // ------------------------------------------------------------------ 「今天」：交易日时间轴（2026-10-21 重新设计的首页）
  var F_IDS = ['F1', 'F2', 'F3', 'F4', 'F5', 'F5-1', 'F5-2', 'F5-4', 'F6', 'F7', 'F7-1', 'F8', 'F8-1'], F_FILT = ['F3', 'F4', 'F5', 'F5-1', 'F5-2', 'F5-4', 'F6'];
  function isFilt(d) { return !!d && d.kind === 'e6_filter'; }   // F3 / F4 / F5：E6 全仓一只票再加条件（候选），没有 D4 那份、不调仓
  function isSpeed(d) { return !!(d && d.buy && d.buy.kind === 'speed'); }   // F5（10-23）：日子同 F4，买法换成 30 秒涨速提前挂涨停价
  function speedTxt(d) {
    var b = (d && d.buy) || {};
    return '涨幅 ≥ ' + Math.round((b.lv || 0.07) * 100) + '% 且最近 ' + (b.w || 30) + ' 秒涨了 ≥ ' + Math.round((b.sp || 0.03) * 100) + ' 个点';
  }
  function isPeer(d) { return !!(d && d.peer); }   // F6（10-27）：F5 + 下单那一刻别的昨日涨停一只都没封就不买
  var PEER_TXT = '下单前看一眼涨停池：昨天涨停的那些票（不算它自己）此刻至少还有 1 只封在涨停价才买，一只都没有就不买';
  function fKey(d) { return String(d.id || '').toLowerCase(); }   // 快照里各自的字段：open.f3、close.f3_holdings、forward.f3_holding…
  function isF52(d) { return !!(d && d.id === 'F5-2'); }   // F5-2（11-01）：F5-1 + 并列第一改买第 2 只
  function isF54(d) { return !!(d && d.id === 'F5-4'); }   // F5-4（11-04 定名；11-05 改 M1.4）：F5-2 + 昨日 M1.4 修复/平稳/升温/退潮门控
  function isVol(d) { return !!(d && d.exit && d.exit.kind === 'vol_ratio'); }   // F5-1（10-29）：F5 + 持仓日开板放巨量就卖
  function liveKey(d) { if (d && d.id === 'F5-2') return 'f5-2'; if (d && d.id === 'F5-4') return 'f5-4'; return d && d.base ? String(d.base).toLowerCase() : fKey(d); }   // 9:25 的买入提醒：F5-1/F5-4 买法同 F5，用 open.f5
  function volTxt(d) {
    var x = (d && d.exit && d.exit.x) || 5;
    return '此刻价格不在涨停价，并且从 9:25 竞价起到这一分钟的累计成交量超过前 5 个交易日（去掉一字板和缩量日）到同一分钟累计量平均的 ' + x + ' 倍';
  }
  function useInd(d) { return !!(d && d.cond && d.cond.max_other != null); }   // F3 看行业（条件①），F4 不看
  function condTxt(d) { return (useInd(d) ? '它所在行业昨天没有别的涨停、' : '') + '昨收大盘 z 不在平稳段'; }
  // 预览用：网址带 ?now=2026-10-22T10:05 就当成北京时间那一刻（只影响「今天」的时间轴，方便在电脑上核对各个时段的样子）
  var NOW_FAKE = (function () { var m = /[?&]now=(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/.exec(location.search || ''); return m ? Date.parse(m[1] + ':00Z') : null; })();
  function bjNow() { return new Date(NOW_FAKE != null && isFinite(NOW_FAKE) ? NOW_FAKE : Date.now() + 8 * 3600000); }   // 取 getUTC* 就是北京时间
  function bjToday() { return bjNow().toISOString().slice(0, 10); }
  function bjMin() { var t = bjNow(); return t.getUTCHours() * 60 + t.getUTCMinutes(); }
  function hm(m) { return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2); }
  function wan(x) { return isNum(x) ? (x / 1e4).toFixed(1) + ' 万' : '—'; }
  function ym(d) { return String(d || '').slice(0, 7); }
  function fDefs(s) {
    var defs = s.f && !s.f.error && s.f.defs || [];
    return defs.map(function (d) { return Object.assign({}, d, {name: accountLabel(s,d.id,d.name)}); });
  }
  function fDef(s, id) {
    var ds = fDefs(s), want = id || state.f;
    for (var i = 0; i < ds.length; i++) if (ds[i].id === want) return ds[i];
    return id ? null : (ds[0] || null);
  }
  function fSwitch(s) {
    var ds = fDefs(s), cur = fDef(s);
    if (ds.length < 2 || !cur) return '';
    return '<div class="seg' + (ds.length > 2 ? ' n' + Math.min(ds.length, 7) : '') + '" role="group" aria-label="按哪个策略排">' + ds.map(function (d) {
      return '<button data-f="' + esc(d.id) + '" aria-pressed="' + (d.id === cur.id) + '">' + esc(d.id) + '</button>';
    }).join('') + '</div>';
  }
  function allocBar(s, d, noName) {
    var f = s.f;
    if (!f) return '<p class="empty">还没有策略 F 的数据：台式机每个交易日 19:30 算一次，算完会推上来。</p>';
    if (f.error) return '<div class="banner warn">策略 F 读不出来：' + esc(f.error) + '</div>';
    if (!d) return '';
    if (isFilt(d)) {
      return '<div class="alloc">' +
        '<div class="alloc-row"><span>总资产 <b class="num">' + wan(f.equity) + '</b></span>' + (noName ? '' : '<span class="muted small">' + esc(d.name || d.id) + '</span>') + '</div>' +
        '<svg class="alloc-bar" viewBox="0 0 300 8" preserveAspectRatio="none" aria-hidden="true"><rect class="a-e6" x="0" y="0" width="300" height="8"/></svg>' +
        '<div class="alloc-row small"><span><i class="sw sw-e6"></i>全部钱按 ' + esc(d.id) + ' 做（全仓一只） <b class="num">' + wan(d.e6_amount) + '</b></span><span class="tag off">候选</span></div></div>';
    }
    var W = 300, x = Math.round(W * d.w_e6);
    return '<div class="alloc">' +
      '<div class="alloc-row"><span>总资产 <b class="num">' + wan(f.equity) + '</b></span>' + (noName ? '' : '<span class="muted small">' + esc(d.name || d.id) + '</span>') + '</div>' +
      '<svg class="alloc-bar" viewBox="0 0 ' + W + ' 8" preserveAspectRatio="none" aria-hidden="true"><rect class="a-e6" x="0" y="0" width="' + x + '" height="8"/>' +
      '<rect class="a-d4" x="' + (x + 2) + '" y="0" width="' + Math.max(0, W - x - 2) + '" height="8"/></svg>' +
      '<div class="alloc-row small"><span><i class="sw sw-e6"></i>E6 那份 ' + pct(d.w_e6, 0) + ' <b class="num">' + wan(d.e6_amount) + '</b></span>' +
      '<span><i class="sw sw-d4"></i>D4 那份 ' + pct(d.w_d4, 0) + ' <b class="num">' + wan(d.d4_amount) + '</b></span></div></div>';
  }
  function e6HoldNow(s) {
    // E6 那份现在拿着的票：今天 14:50 查过就用那次的；否则 9:25 记下的；否则 F 的前向记录（截至最近收盘）
    var lv = (s.e6 || {}).live || {}, day = s.plan_day;
    if (lv.day === day && lv.close) return (lv.close.holdings || [])[0] || null;
    if (lv.day === day && lv.open && lv.open.pick) return lv.open.holding || null;
    return (s.f && s.f.forward && s.f.forward.e6_holding) || null;
  }
  function names4(rows) {
    return rows.slice(0, 4).map(function (r) { return esc(r.name || short(r.code)); }).join('、') + (rows.length > 4 ? ' 等 ' + rows.length + ' 只' : '');
  }
  // ---- F3 / F4 的「今天」：只有 E6 那一条线，再加条件
  function filtHold(s, d) {
    // F3 / F4 自己的全仓账户拿着的票：今天 14:50 查过就用那次的；否则 9:25 记下的；否则 F 的前向记录（截至最近收盘）
    var lv = (s.e6 || {}).live || {}, day = s.plan_day, k = fKey(d);
    if (lv.day === day && lv.close && lv.close[k + '_holdings']) return lv.close[k + '_holdings'][0] || null;
    if (lv.day === day && lv.open && lv.open[k] && !lv.open[k].error) return lv.open[k].holding || null;
    return (s.f && s.f.forward && s.f.forward[k + '_holding']) || null;
  }
  function f3Facts(g) {
    if (!g) return '';
    var a = [];
    if (g.ind) a.push(esc(g.ind) + '：同行业昨天别的涨停 ' + esc(g.n_other == null ? '—' : g.n_other) + ' 只');
    if (isNum(g.z)) a.push('昨收大盘 z ' + num(g.z, 2) + (g.calm ? '（平稳段）' : ''));
    return a.length ? '<span class="small muted">' + a.join('；') + '</span>' : '';
  }
  function todayItemsFilt(s, d) {
    var day = s.plan_day, lv = (s.e6 || {}).live || {}, live = lv.day === day, items = [], c3 = d.cond || {}, id = esc(d.id), k = fKey(d), lk = liveKey(d);
    var pr = lv.prep && lv.prep.day === day ? lv.prep : null, g0 = pr && pr.f3 ? pr.f3 : null;      // 08:40 按天的那部分（z），F3 / F4 共用
    var zline = g0 && !g0.error && isNum(g0.z) ? '昨收大盘 z ' + num(g0.z, 2) + '：' + (g0.calm ? '在平稳段（' + num(c3.z_lo, 1) + '～+' + num(c3.z_hi, 1) + '），' + id + ' 今天不做。' : '不在平稳段，今天可以做。') :
      (g0 && g0.error ? id + ' 的条件没算出来：' + esc(g0.error) : '');
    items.push({ m: 520, t: '08:40', tone: 'e6', title: pr ? (pr.error ? 'E6 候选没准备好' : 'E6 候选 ' + esc(pr.n) + ' 只，' + id + ' 条件已算') : 'E6 准备候选、算 ' + id + ' 条件',
      body: pr && pr.error ? esc(pr.error) : (zline || (useInd(d) ? '台式机列出昨天涨停的主板非 ST 股，并算好每只所在行业昨天还有几只别的涨停、昨收大盘 z。' : '台式机列出昨天涨停的主板非 ST 股，并算好昨收大盘 z。')) });
    var o = live ? lv.open : null, hold = filtHold(s, d), it = { m: 565, t: '09:25', tone: 'e6' };
    if (live && lv.error && !(o && o.pick)) { it.title = 'E6 名单没算出来'; it.body = esc(lv.error); }
    else if (o && o.pick) {
      var p = o.pick, g = o[lk] || {}, lim = isNum(p.lim) ? p.lim.toFixed(2) : '涨停价';
      it.title = id + '：' + esc(p.name || short(p.code));
      if (!o[lk]) it.body = '这次 9:25 的提醒还没算 ' + id + '（台式机程序是旧的），按条件自己判断：' + condTxt(d) + '。';
      else if (g.error || g.skip) it.body = esc(g.action || g.error || '今天不做') + '<br>' + f3Facts(g);
      else if (isSpeed(d)) {
        var sp = g.speed || {};
        it.act = true;
        it.body = '开盘 ' + (isNum(p.gap) ? pctc(p.gap / 100, 2) : '—') + '，昨天 ' + esc(p.streak_y) + ' 板；昨收大盘 z 不在平稳段。<b>盯盘</b>：摸到涨停之前，' +
          '价格 ≥ <b class="num">' + (isNum(sp.px7) ? sp.px7.toFixed(2) : '涨 7%') + '</b> 并且最近 30 秒涨了 ≥ <b class="num">' + (isNum(sp.d30) ? sp.d30.toFixed(2) + ' 元' : '3 个点') + '</b>（3 个点）' +
          '→ 马上以 <b class="num">' + lim + '</b> 挂买单，全部可用资金。一直没出现，就照 F4 等摸到涨停价再挂——可以先设好这张云条件单兜底：' +
          '<div class="order kv"><span>股票</span><span>' + esc(p.name || '') + ' <span class="num">' + esc(short(p.code)) + '</span></span>' +
          '<span>触发</span><span class="num">最新价 ≥ ' + lim + '</span><span>委托价</span><span class="num">' + lim + '（涨停价）</span>' +
          '<span>金额</span><span class="num">全部可用资金（' + id + ' 全仓一只）</span><span>有效期</span><span>当天</span></div>' +
          '<span class="small muted">同花顺云条件单设不了"30 秒涨 3 个点"，提前那一下要自己看盘或用程序。</span>' +
          (isPeer(d) ? '<div class="banner warn small">' + id + ' 多一条：' + PEER_TXT + '（兜底的云条件单也一样，触发前先看）。</div>' : '') + f3Facts(g);
      }
      else {
        it.act = true;
        it.body = '开盘 ' + (isNum(p.gap) ? pctc(p.gap / 100, 2) : '—') + '，昨天 ' + esc(p.streak_y) + ' 板；' + (useInd(d) ? '两个条件都满足' : '昨收大盘 z 不在平稳段') + '。设一张云条件单：' +
          '<div class="order kv"><span>股票</span><span>' + esc(p.name || '') + ' <span class="num">' + esc(short(p.code)) + '</span></span>' +
          '<span>触发</span><span class="num">最新价 ≥ ' + lim + '</span><span>委托价</span><span class="num">' + lim + '（涨停价）</span>' +
          '<span>金额</span><span class="num">全部可用资金（' + id + ' 全仓一只）</span><span>有效期</span><span>当天</span></div>' + f3Facts(g);
      }
    } else {
      it.title = id + '：看 E6 第 1 只';
      it.body = hold ? id + ' 还拿着 ' + esc(hold.name || short(hold.code)) + '，今天的信号跳过。' :
        '9:25:30 左右出来。E6 第 1 只开盘没涨停、' + condTxt(d) + '，' + (useInd(d) ? '三条' : '两条') + '都满足才' +
        (isSpeed(d) ? '买：盘中一旦' + speedTxt(d) + '就挂涨停价，没出现就摸板再挂' : '设云条件单') + '，金额用全部可用资金。' +
        (isPeer(d) ? '另外，' + PEER_TXT + '。' : '');
    }
    items.push(it);
    var c = live ? lv.close : null, e = { m: 890, t: '14:50', tone: 'e6' };
    if (c && c[k + '_holdings']) {
      var hs = c[k + '_holdings'];
      e.title = hs.length ? id + ' 持仓：' + esc(hs[0].name || short(hs[0].code)) : id + ' 没有持仓';
      e.body = hs.length ? (hs[0].sealed ? '<span class="tag open">封住</span> ' : '<span class="tag sell">没封住</span> ') + esc(hs[0].action) : '不用卖。';
      e.act = !!(hs.length && !hs[0].sealed);
    } else if (hold) {
      e.title = '看 ' + id + ' 持仓封没封住';
      e.body = esc(hold.name || short(hold.code)) + '：14:50 还封在涨停就接着拿（最多 5 天），没封住就收盘前卖。' +
        (isVol(d) ? '另外盘中一旦' + volTxt(d) + '，就马上卖（现在没有这条的提醒，要自己看量）。' : '');
    } else {
      e.title = id + ' 持仓';
      e.body = '现在没有持仓。早上买到的当天不卖，下一个交易日 14:50 再看。';
    }
    items.push(e);
    items.push({ m: 1140, t: '19:00', tone: 'sys', title: '收盘后更新', body: isSpeed(d) ?
      '记 E6 前向记录，推上下一个交易日的计划。' + id + ' 有没有提前买到、价钱多少，要等当天的逐笔数据下下来才补算。' :
      '记 E6 前向记录；19:30 按其中符合 ' + id + ' 条件的信号记 ' + id + ' 的全仓账户，推上下一个交易日的计划。' });
    return items.sort(function (x, y) { return x.m - y.m; });
  }
  function todayItems(s, d) {
    if (isFilt(d)) return todayItemsFilt(s, d);
    var day = s.plan_day, lv = (s.e6 || {}).live || {}, live = lv.day === day;
    var plan = ((s.holdings || {}).plans || {})[d ? d.id : 'D4'] || {};
    var amt = d ? '约 ' + wan(d.e6_amount) + '（E6 那份）' : '全部可用资金';
    var rb = s.f && !s.f.error ? s.f.rebalance : null, items = [];
    if (d && rb && rb.on_plan_day) {
      items.push({ m: 540, t: '开盘前', tone: 'f', act: true, title: '月初调仓：两份调回 ' + pct(d.w_e6, 0) + ' : ' + pct(d.w_d4, 0),
        body: 'E6 那份定为 <b class="num">' + wan(d.e6_amount) + '</b>，D4 那份 <b class="num">' + wan(d.d4_amount) + '</b>。已有的持仓不用卖，从今天起两边的新仓按新金额算。' });
    }
    var pr = lv.prep && lv.prep.day === day ? lv.prep : null;
    items.push({ m: 520, t: '08:40', tone: 'e6', title: pr ? (pr.error ? 'E6 候选没准备好' : 'E6 候选 ' + esc(pr.n) + ' 只') : 'E6 准备候选',
      body: pr ? (pr.error ? esc(pr.error) : md(pr.prev) + ' 收盘涨停的主板非 ST 股，9:25 按开盘价排名。') : '台式机自动列出昨天涨停的主板非 ST 股。' });
    var o = live ? lv.open : null, hold = e6HoldNow(s), it = { m: 565, t: '09:25', tone: 'e6' };
    if (live && lv.error && !(o && o.pick)) { it.title = 'E6 名单没算出来'; it.body = esc(lv.error); }
    else if (o && o.pick) {
      var p = o.pick, lim = isNum(p.lim) ? p.lim.toFixed(2) : '涨停价';
      it.title = 'E6 第 1 只：' + esc(p.name || short(p.code));
      if (o.skip) it.body = esc(o.action || '今天不做');
      else {
        it.act = true;
        it.body = '开盘 ' + (isNum(p.gap) ? pctc(p.gap / 100, 2) : '—') + '，昨天 ' + esc(p.streak_y) + ' 板。设一张云条件单：' +
          '<div class="order kv"><span>股票</span><span>' + esc(p.name || '') + ' <span class="num">' + esc(short(p.code)) + '</span></span>' +
          '<span>触发</span><span class="num">最新价 ≥ ' + lim + '</span><span>委托价</span><span class="num">' + lim + '（涨停价）</span>' +
          '<span>金额</span><span class="num">' + amt + '</span><span>有效期</span><span>当天</span></div>' +
          '<span class="small">没摸到涨停价就不会买，今天 E6 就没有交易。</span>';
      }
    } else {
      it.title = 'E6 第 1 只';
      it.body = hold ? 'E6 那份还拿着 ' + esc(hold.name || short(hold.code)) + '，今天的信号跳过。' :
        '9:25:30 左右出来。第 1 只开盘就涨停的当天不做；没涨停就设云条件单，金额' + amt + '。';
    }
    items.push(it);
    var sells = plan.sells || [], buys = plan.buys || [];
    var openSells = sells.filter(function (r) { return r.status === 'overdue'; }), closeSells = sells.filter(function (r) { return r.status !== 'overdue'; });
    var b = { m: 570, t: '09:30', tone: 'd4' };
    if (plan.error) { b.title = 'D4 清单没算出来'; b.body = esc(plan.error); }
    else if (plan.stale) { b.title = 'D4 清单过期了'; b.body = '数据还没更新到最新，先不要照着买。'; }
    else if (buys.length || openSells.length) {
      b.act = true;
      b.title = 'D4 开盘' + (buys.length ? '买 ' + buys.length + ' 只' : '') + (buys.length && openSells.length ? '、' : '') + (openSells.length ? '卖 ' + openSells.length + ' 只' : '');
      b.body = (buys.length ? '买 ' + names4(buys) + '，合计约 <b class="num">' + money(plan.new_money) + '</b> 元。' : '') +
        (openSells.length ? '卖（已到期）' + names4(openSells) + '。' : '') + ' <button class="link" data-go="holdings">看清单</button>';
    } else {
      b.title = 'D4 开盘不用动';
      b.body = plan.gate_open ? '闸门开着，但没有要买的（名额满或买不起一手）。' : '闸门没开，不开新仓。';
    }
    items.push(b);
    var c = live ? lv.close : null, e = { m: 890, t: '14:50', tone: 'e6' };
    if (c) {
      var hs = c.holdings || [];
      e.title = hs.length ? 'E6 持仓：' + esc(hs[0].name || short(hs[0].code)) : 'E6 没有持仓';
      e.body = hs.length ? (hs[0].sealed ? '<span class="tag open">封住</span> ' : '<span class="tag sell">没封住</span> ') + esc(hs[0].action) : '不用卖。';
      e.act = !!(hs.length && !hs[0].sealed);
    } else if (hold) {
      e.title = '看 E6 持仓封没封住';
      e.body = esc(hold.name || short(hold.code)) + '：14:50 还封在涨停就接着拿（最多 5 天），没封住就收盘前卖。';
    } else {
      e.title = 'E6 持仓';
      e.body = '现在没有持仓。早上买到的当天不卖，下一个交易日 14:50 再看。';
    }
    items.push(e);
    if (closeSells.length) items.push({ m: 895, t: '14:55', tone: 'd4', act: true, title: 'D4 收盘前卖 ' + closeSells.length + ' 只', body: names4(closeSells) + '：拿满 20 个交易日，收盘前卖出。' });
    items.push({ m: 1140, t: '19:00', tone: 'sys', title: '收盘后更新', body: '记 E6 和 F 的前向记录，推上下一个交易日的计划。' });
    return items.sort(function (x, y) { return x.m - y.m; });
  }
  function nowLine(mode, now) {
    var label = mode === 'stale' ? '这份计划已经过期' : mode === 'ahead' ? '现在，下面是下一个交易日的安排' : now >= 900 ? '现在，已收盘' : now < 555 ? '现在，还没开盘' : '现在';
    return '<li class="tl-now"><time class="num">' + (mode === 'stale' ? '' : hm(now)) + '</time><span>' + label + '</span></li>';
  }
  // 首页顶部一条实盘状态（数据来自本机 auto_trade.py，经服务器隧道取）
  // The account and the bond strategy are independent fields. The legacy g1 alias
  // shares a ledger with G4 and must never appear as a second position.
  function isP2(d) { return String((d || {}).portfolio || '').toLowerCase()==='p2'; }
  function p6Active(d) {
    var p=d.p6||{}, base=d.p4||{};
    return String(d.portfolio||'').toLowerCase()==='p4' && p.profile==='p6-b-r17-d4r4-g5bdf-v1' &&
      p.main_exit==='R17' && p.d4_exit==='D4-R4' && Array.isArray(base.active) && base.active.includes('R17');
  }
  // Do not infer a G5 position from a signal, an order or unassigned broker stock.
  function breakout(t) {
    var d=t.detail||{}, p=d.p6||{}, b=d.g5||{}, x=(t.web_p2||{}).g5_ledger||{};
    var day=panelDay(t), current=sameReceipt(t,p), age=ageNow(t);
    var fresh=current && t.running && t.mode==='live' && isNum(age) && age<=300 && !!t.last_run;
    var matched=current && x.day===day && x.state==='matched' && p.account_verified===true &&
      ['profile','day','account_verified','held','quantity','pending','status','debit','rank','feed','history'].every(function(k){return p[k]===b[k];}) &&
      Number.isInteger(p.quantity) && p.quantity>=0 && p.held===(p.quantity>0) && p.quantity===x.quantity &&
      typeof p.pending==='boolean' && p.pending===x.pending && (!(p.held||p.pending) || /^\d{6}$/.test(x.code));
    var pending=p.pending===true || b.pending===true || x.pending===true;
    var status={waiting:'等待信号',main_or_capital_blocked:'主仓或资金未放行',no_rank:'没有合格标的',
      no_signal_or_budget:'信号或预算未达标',missed_or_incomplete:'已跳过 · 窗口已过或资料不全',
      d4_capital_blocked:'D4 资金优先',reserved:'已核定预算',submitted:'已报单，待确认',working:'委托在途',
      cancel_wait:'撤单待确认',holding:'持仓中',settled:'本次委托已结清',rejected_review:'拒单待核对',
      overnight_review:'跨日委托待核对',ledger_error:'账本异常',review:'需核对回执',incomplete:'核验未完成'}[p.status];
    var review=!matched || !status || p.volume_bad || ['review','ledger_error','rejected_review','overnight_review'].includes(p.status);
    var verdict=!fresh?'上次回报 · 待更新':!matched?'账本待核对':p.volume_bad?'成交量异常':status||'状态待核对';
    var order=matched?'无在途委托':'委托待核对';
    if (pending) {
      order='在途委托待核对';
      if (matched && ['buy','sell'].includes(x.side) && Number.isInteger(x.requested) && x.requested>0) {
        order=(x.side==='buy'?'买入':'卖出')+' '+money(x.requested)+' 股 · '+
          (x.cancel?'撤单待确认':x.acknowledged?'在途，待终态':'回执待确认');
      }
      if (fresh && matched && !review)verdict=x.cancel?'撤单待确认':'委托在途';
    } else if (matched && x.terminal) {
      var terminal={filled:'已成交',cancelled:'已撤单',rejected:'已拒单',expired:'已过期',
        not_sent:'未发出',expired_before_send:'发送前失效',verification_failed_before_send:'复核未通过'}[x.terminal];
      order='上笔'+(terminal||'待核对')+(Number.isInteger(x.last_fill)?' · 成交 '+money(x.last_fill)+' 股':'');
    }
    if (fresh && matched && !pending && p.held && p.status==='waiting')verdict=x.bought<day?'隔夜持仓':'持仓中';
    var lot=matched?(p.held?[{code:x.code,quantity:p.quantity}]:[]):null;
    var position=matched && p.held?x.code+' · '+money(p.quantity)+' 股':matched?'空仓':'待核对';
    return {p:p,ledger:matched?x:{},matched:matched,lot:lot,position:position,order:order,verdict:verdict,
      review:review,pending:pending,fresh:fresh,current:current};
  }
  function g5Coverage(t) {
    var m=(t.web_p2||{}).g5_market, day=panelDay(t);
    var labels={diagnostic:'事后回放',precheck:'盘前预检',refs:'竞价复核',review:'开盘复核',bars:'首根五分钟线'};
    var reasons={halt:'交易所确认全天停牌',st:'ST 排除',quote:'行情缺失或过期',calendar:'停复牌记录未核实',
      conflict:'多源数据冲突',bar:'首根五分钟线缺失',status:'交易状态待核实'};
    var empty='<div class="g5-coverage" data-g5-coverage><strong>候选池核验</strong>';
    if(!m || m.day!==day || day!==bjToday())return empty+plainHint('暂无当日核验记录，不据此判断行情完整。')+'</div>';
    function valid(code){return typeof code==='string' && /^[036]\d{5}$/.test(code);}
    function group(rows,skip){
      return Array.isArray(rows) && rows.length<=m.expected && rows.every(function(r){
        return Array.isArray(r) && r.length===2 && valid(r[0]) && Object.hasOwnProperty.call(reasons,r[1]) &&
          (r[1]==='halt'||r[1]==='st')===skip;});
    }
    var n=m.expected, at=m.observed_ms;
    if(!Object.hasOwnProperty.call(labels,m.stage) || !Number.isInteger(n) || n<1 || n>10000 ||
       !Number.isInteger(at) || at<32400000 || at>=34800000 || !group(m.excluded,true) || !group(m.errors,false) ||
       m.errors.length+m.excluded.length>n ||
       new Set(m.errors.concat(m.excluded).map(function(x){return x[0];})).size!==m.errors.length+m.excluded.length ||
       ![m.retry,m.backup].every(function(a){return Array.isArray(a)&&a.length<=n&&a.every(valid)&&new Set(a).size===a.length;}))
      return empty+plainHint('核验记录异常，完整性待确认。')+'</div>';
    var err=m.errors.length, skip=m.excluded.length;
    var stamp=new Date(at).toISOString().slice(11,19);
    function symbol(code){return (code[0]==='6'?'沪 ':'深 ')+esc(code);}
    var items=m.errors.concat(m.excluded).map(function(x){return '<li><b>'+symbol(x[0])+'</b>'+esc(reasons[x[1]])+'</li>';});
    [m.retry,m.backup].forEach(function(a,i){a.forEach(function(k){
      items.push('<li><b>'+symbol(k)+'</b>'+(i?'备用源核对':'主源重试恢复')+'</li>');
    });});
    var title=m.stage==='diagnostic'?'仅供复盘':m.stage==='precheck'?(err?'预检有缺口':'预检完成'):(err?(m.stage==='bars'?'有缺失记录':'核验未通过'):'本阶段已核验');
    return '<div class="g5-coverage" data-g5-coverage><strong>'+esc(labels[m.stage])+' · '+stamp+'</strong>'+
      '<span class="'+(err?'g5-gap':'')+'">'+title+'</span>'+
      sectionValues([['核验覆盖',(n-err)+' / '+n+' 只'],['已排除',skip+' 只'],['待核实',err+' 只'],
        ['重试恢复 / 备用源',m.stage==='diagnostic'?'未记录':m.retry.length+' / '+m.backup.length+' 只']])+
      (items.length?'<details data-keep="g5-market-'+esc(day)+'"><summary>查看代码与处理原因</summary><ul>'+items.join('')+'</ul></details>':'')+
      (m.stage==='diagnostic'?plainHint('事后重建的候选池，未用于当时交易。正式核验以程序回报为准。'):
       m.stage==='precheck'?plainHint('预检只作预警，开盘后重新核验。'):
       err && m.stage==='bars'?plainHint('可能影响首名的缺失会阻止买入，排名结果以程序回报为准。'):
       err?plainHint('仍有缺口，G5 不按残缺候选池买入。'):plainHint('覆盖含已核实的排除项。六股行情和下单条件另行核验。'))+'</div>';
  }
  function breakoutPanel(t) {
    if(!p6Active(t.detail||{}))return '';
    var v=breakout(t), p=v.p, x=v.ledger, book=portfolioBooks(t).pieces[3];
    function confirmed(field,expected){return v.fresh && field===expected?'已核验':'未核验';}
    function yuan(val){return typeof val==='string' && /^\d+(?:\.\d+)?$/.test(val) && isNum(Number(val))?amount(Number(val))+' 元':'—';}
    var pairs=[['账户身份',confirmed(p.account_verified,true)],['G5 账本',v.matched?'与程序回报一致':'待核对'],
      ['开盘排名',v.fresh && p.rank==='empty'?'无合格标的':confirmed(p.rank,'confirmed')],
      ['六股行情',confirmed(p.feed,'verified')],['历史资金',confirmed(p.history,'verified')],
      ['买单提交前复核',v.fresh && v.matched && p.preorder==='verified'?'已通过上次复核':'未确认'],
      ['账本持仓',v.position],['券商持仓核对',book?'数量一致':'待核对'],['委托状态',v.order]];
    if (x.bought===panelDay(t))pairs.push(['核定预算上限',yuan(x.ceiling)],['今日买入支出',yuan(x.debit)]);
    if (x.bought && (x.quantity || v.pending))pairs.push(['买入日',x.bought]);
    if (v.fresh && p.rank==='confirmed' && /^\d{6}$/.test(p.first))pairs.push(['第一名',p.first]);
    var note=!v.fresh?'程序回报待更新，持仓和委托仅供核对。':!v.matched?'等待同一交易日的账户与账本回报。':
      v.pending?'在途期间保留资金，成交与回款分别核对。':
      p.status==='missed_or_incomplete'?'已过 09:40 核验窗口，今天不补买。':
      p.status==='no_signal_or_budget'?'信号或可用预算未满足条件，今天不买入。':
      p.status==='incomplete'?'本次核验不完整，暂停发单。':'09:40 核定预算，09:45 前逐笔复核。未成交的卖单不计回款。';
    return '<section class="card p2-focus" data-g5-checks><h2>G5 隔夜突破<small>'+esc(v.verdict)+'</small></h2>'+
      plainHint(note)+g5Coverage(t)+sectionValues(pairs)+plainHint(p.feed_clock==='exchange-s'?'按整秒逐笔成交核验。时间差可能改变信号时跳过买入。':'行情时钟以当日核验为准。')+'</section>';
  }
  function addG5Schedule(rows,t) {
    if(!p6Active(t.detail||{}) || datedPanel(t).trading===false)return;
    var v=breakout(t),p=v.p;
    var skip=['missed_or_incomplete','no_signal_or_budget','no_rank','d4_capital_blocked'].includes(p.status);
    var buy=v.ledger.bought===p.day, overnight=v.ledger.bought && v.ledger.bought<p.day;
    var state=!v.fresh || v.review?'review':overnight?'skipped':v.pending?'pending':buy?'done':skip?'skipped':
      p.status==='main_or_capital_blocked' && bjMin()>=581?'skipped':'todo';
    rows.push({at:'09:40',label:'G5 预算与分批买入',state:state,note:overnight?'已有隔夜记录，主仓优先':v.verdict});
    if(overnight && (v.pending || p.held))rows.push({at:'09:30:03',label:'G5 隔夜退出判断',
      state:v.pending?'pending':'info',note:'有主仓候选或名单未确认时先卖，确认无候选时等到 14:50:03'});
  }

  // Use the actual execution profile, never infer P6 from the calendar or the catalogue.
  // Only the daemon can attest to the execution profile. The study is never a live receipt.
  var p7FiveHash='00a9f7cda4b62be896bb974e1d15070ab481e18ae9411bf155574e9cbd662b7c';
  function p7Configured(d) {
    var p=d.p7||{}, base=d.p6||{};
    function same(a,b){return Array.isArray(a) && a.length===b.length && b.every(function(k){return a.includes(k);});}
    if(p.name==='P7'){
      return p.profile==='p7-five-full-v1' && p.execution==='full' && p.research_sha256===p7FiveHash &&
        p6Active(d) && base.validation==='preorder-v1' && base.feed_clock==='exchange-s' &&
        !!p.day && p.day===base.day &&
        p.bond_data==='five-level-v1' && same(p.excluded,['G4-R3-flow','G4-R6-flow']) &&
        same(p.fallback,[]) &&
        same(p.active,['F5-4-R29','wide75','F5-4-R27','F5-4-R37','D4-R41','D4-R42',
          'G4-R1','G4-R2','G4-R3-price','G4-R4','G4-R5','G4-R6-late','F5-4-R25','F5-4-R33','D4-R54/R55','G5-R1']);
    }
    if(!(p6Active(d) && base.validation==='preorder-v1' && base.feed_clock==='exchange-s' &&
      p.execution==='guarded' &&
      !!p.day && p.day===base.day && same(p.active,['F5-4-R29','wide75','F5-4-R27','F5-4-R37','D4-R41','D4-R42',
        'G4-R1','G4-R2','G4-R3-price','G4-R4','G4-R5','G4-R6-late'])))return false;
    if(p.name==='P7-RC2')return p.profile==='p7-rc2-five-guarded-v1' && p.research_sha256===p7FiveHash &&
      p.bond_data==='five-level-v1' && same(p.excluded,['G4-R3-flow','G4-R6-flow']) &&
      same(p.fallback,['F5-4-R25','F5-4-R33','D4-R54/R55','G5-R1']);
    return p.name==='P7-RC1' && p.profile==='p7-rc1-guarded-v1' &&
      p.research_sha256==='ce7b6f27d5f95345208911e7b955ad78e547de129369410985f5b4efc82234e9' &&
      p.excluded===undefined && p.bond_data===undefined &&
      same(p.fallback,['F5-4-R25','F5-4-R33','D4-R54/R55','G4-R3-flow','G4-R6-flow','G5-R1']);
  }
  function p7Active(d){
    if(!p7Configured(d) || d.p7.account_verified!==true || d.p6.account_verified!==true)return false;
    var p=d.p7, h=d.p6.p7_history||{};
    return p.name!=='P7' || (h.status==='verified' && /^\d{4}-\d{2}-\d{2}$/.test(h.asof) && h.asof<p.day &&
        Number.isSafeInteger(h.forecasts) && h.forecasts>=120);
  }
  function p7Notice(t){
    var d=t.detail||{}, p=d.p7||{}, base=d.p6||{}, age=ageNow(t);
    if(!p7Configured(d) || !sameReceipt(t,p) || !t.running || t.mode!=='live' || !t.last_run ||
       !isNum(age) || age>300 || age<0)return '';
    var reason='', proof=base.p7_switch||{};
    if(p.account_verified===false && base.account_verified===false){
      reason='进程已加载 '+p.name+'，等待当日账户核验。';
    }else if(p.name==='P7' && p.account_verified===true && base.account_verified===true){
      if(!p7Active(d))reason='P7 历史记录待补齐，暂停依赖该记录的主仓买入和 D4 新增。已有持仓仍按实际可卖数量核对退出。';
      if(proof.day===p.day && proof.status==='settled_missing_basis')reason+=' D4 卖出回款已核清，缺少历史市值，暂不计算回款率。';
    }
    return reason?'<div data-p7-notice class="banner warn">'+esc(reason)+'</div>':'';
  }
  function p7Current(t){
    var d=t.detail||{}, age=ageNow(t);
    return p7Active(d) && sameReceipt(t,d.p7) && t.running && t.mode==='live' && !!t.last_run && age!==null && age<=300;
  }
  var p7Rules=[
    ['F5-4','股票主仓','R29 检查弱势买点，wide75 在买盘缩量且价差扩大时把仓位上限降至 75%。R27 保护浮盈，R37 处理隔夜清仓余量。',
      'R25、R33 缺少同批回撤与连续封板记录，仓位和尾盘沿用原保护。'],
    ['D4','低吸篮子','R42 在市场分歧时提前兑现部分盈利持仓。R41 从第 20 个交易日起逐日复核，最迟第 22 个交易日到期。',
      'R54、R55 缺少主仓买点时间与回款样本，新增额度沿用原规则。'],
    ['G4','日内转债','R1 检查涨幅空间，R2 检查股债背离。R3 只看价格，R4 分批减仓，R5 核清终态后可补卖一次，R6 保留 13:30 起的低位下滑判断。',
      'R3 主动卖压和 R6 早段卖压均需要逐笔成交方向，不能从五档挂量推断。'],
    ['G5','隔夜突破','沿用 BDF 第一名，主仓优先。回款确认到账、首笔委托已结束且买点仍有效，主仓才可补买一次。',
      'G5-R1 未启用。历史同行已补查，盘中只核验第一名和它的五只同行。']
  ];
  function p7Scope(five,expanded,full){
    var additions={
      'F5-4':'R25 按近五日低吸损益限制主仓总预算。R33 在 14:50 和 14:55 分段核对减仓。缺同批对照、连续盘口或成交容量时跳过相应操作，已卖数量不再重复计算。',
      D4:'R54 按主仓近期买点和回款速度调整低吸数量。R55 保护预留资金，追买也受限。历史缺失不阻断已核实持仓的正常退出，回款只认实际到账。',
      G5:'G5-R1 只在第一名明确不合格，且第二、第三名分别通过时选择第二名。资金不足、行情不全或委托失败均不换股。'
    };
    var list=p7Rules.map(function(r){
      if(full && additions[r[0]])return '<li><strong>'+r[0]+' · '+r[1]+'</strong><p><b>已启用</b>'+
        (r[0]==='G5'?'主仓优先。':r[2])+additions[r[0]]+'</p></li>';
      return '<li><strong>'+r[0]+' · '+r[1]+'</strong><p><b>已启用</b>'+r[2]+'</p>'+
        '<p><b class="p7-off">'+(five && r[0]==='G4'?'已排除':'未启用')+'</b>'+r[3]+'</p></li>';
    }).join('');
    return '<details class="pv-rules p7-scope" data-keep="p7-scope"'+(expanded?' open':'')+'>'+
      '<summary>四项策略的启用范围与限制</summary><ul>'+list+'</ul></details>';
  }
  function p7Depth(t,g){
    var d=t.detail||{};
    if(!p7Current(t) || !['P7-RC2','P7'].includes(d.p7.name))return '';
    var x=d.p6.p7_depth||{}, active=g.status==='open'||g.status==='pending';
    var status='采集待核对', note='', pairs=[];
    function count(v){return Number.isSafeInteger(v) && v>=0;}
    var match=x.day===d.p7.day && typeof x.code==='string' && /^\d{6}$/.test(x.code) &&
      x.code===g.code && sameReceipt(t,g) && count(x.count) && count(x.sina) && count(x.qq) &&
      x.count===x.sina+x.qq && count(x.missing) && count(x.duplicates) && count(x.io_errors);
    if(x.status==='idle' && x.running===false && x.count===0 && !active){
      status='待采集';
      note='当前无持仓或在途单。G4 买单在途或持仓时按交易窗口采集。';
    }else if(match){
      if(x.running===true && active){
        var states={collecting:'采集中',break:'午休暂停',starting:'正在启动',missing:'行情缺失',io_errors:'记录异常'};
        if(Object.prototype.hasOwnProperty.call(states,x.status))status=states[x.status];
      }else if(x.running===false && (!active || x.status==='stopped'))status='已停止';
      pairs=[['有效快照',x.count+' 帧'],['新浪 / 腾讯',x.sina+' / '+x.qq+' 帧'],
        ['缺失 / 重复',x.missing+' / '+x.duplicates+' 次'],['读写异常',x.io_errors+' 次']];
      if(count(x.morning))pairs.push(['午前基准',x.morning+' 帧']);
      if(count(x.window_count))pairs.push(['近 5 分钟',x.window_count+' 帧']);
      if(count(x.max_gap))pairs.push(['窗口最大间隔',x.max_gap+' 秒']);
      if(count(x.last_gap))pairs.push(['窗口末端缺口',x.last_gap+' 秒']);
      if(x.io_errors>0)note='有读写异常，重启后可恢复的快照可能不完整。';
    }
    if(status==='采集待核对')note='未收到匹配的当日采集回报，不能确认五档是否连续。';
    return '<div class="p7-depth" data-p7-depth><h3>五档快照 <span>'+esc(status)+'</span></h3>'+
      (pairs.length?sectionValues(pairs):'')+(note?plainHint(note):'')+
      plainHint('按程序最近一次回报显示，目标间隔约 1.5 秒。样本不足时跳过相关判断，保留原止损、止盈和 14:45 平仓。')+'</div>';
  }

  function portfolioName(d) {
    d=d||{};
    if(d.p7!==undefined)return p7Active(d)?d.p7.name:'版本待核对';
    if(p6Active(d))return 'P6 B';
    var host=String(d.portfolio||'').toUpperCase();
    return host==='P4' && /^P5(?:\s|$)/.test((d.d4||{}).note||'') ? 'P5' : host;
  }
  function hasCards(d) { return ['P4','P5','P6 B','P7-RC1','P7-RC2','P7','版本待核对'].includes(portfolioName(d)); }
  function hasBondPanel(d) { return isP2(d) || hasCards(d); }
  function dipDecision(d) {
    var dd=d.d4||{}, note=String(dd.note||''), cap=note.match(/新增上限(\d+(?:\.\d+)?)%/);
    if (['P5','P6 B','P7-RC1','P7-RC2','P7'].includes(portfolioName(d))) {
      if (/^P5 原 D4 闸门关闭/.test(note) && dd.gate_open!==true)
        return {label:'不新增',why:'原闸门关闭，旧仓照常管理',skip:true};
      if (cap && Number(cap[1])===0)
        return {label:'暂停新增',why:'市场分歧较大，今日新增上限为零',skip:true};
      if (/^P5 暂停新增/.test(note))
        return {label:'暂停 · 待核对',why:note,review:true};
      if (cap && Number(cap[1])>0 && dd.gate_open!==false)
        return {label:Number(cap[1])===100?'沿用原计划':'分批建仓',why:'新增上限为净值的 '+cap[1]+'%'+(isNum(dd.plan_size)?' · 计划 '+dd.plan_size+' 只':'')};
    }
    if (dd.gate_open===false) return {label:'不新增',why:'闸门关闭，已有持仓照常管理'};
    if (dd.gate_open===true) return {label:'闸门已开',why:note || '等待买入计划'};
    return {label:'等待回报',why:note || '尚未收到 D4 计划'};
  }
  function correctDipSchedule(rows,d) {
    var decision=dipDecision(d);
    rows.forEach(function(r){
      if (!r || r.at!=='09:30' || !/D4.*买入/.test(r.label) || r.note!=='篮子缺失') return;
      if (decision.skip || decision.review) {
        r.state=decision.skip?'skipped':'review';
        r.note=decision.why;
      }
    });
  }
  function amount(x) {
    return isNum(x)?x.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2}):'—';
  }
  function signed(x,unit) { return isNum(x)?(x>0?'+':'')+num(x,2)+unit:'—'; }
  // Match each security exactly once. Never split broker value between ambiguous books.
  function portfolioBooks(t) {
    var d=t.detail||{}, g=currentBond(t), fd=d.funds||{}, dd=d.d4||{};
    var main=t.position===null?[]:t.position?[t.position]:null;
    var bonds=g.qty===0 && g.status!=='open'?[]:g.qty>0?[{code:g.code,quantity:g.qty}]:null;
    var books=[main,dd.positions,bonds], claims=new Map(), positions=new Map(), valid=Array.isArray(d.positions);
    if(p6Active(d))books.push(breakout(t).lot);
    function code(x) {return short(x && x.code);}
    function numeric(v) { return isNum(v) || (typeof v==='string' && /^\d+(\.\d+)?$/.test(v)) ? Number(v):null; }
    books.forEach(function(list){
      if(Array.isArray(list))list.forEach(function(x){claims.set(code(x),(claims.get(code(x))||0)+1);});
    });
    var observed=0, attributed=0;
    if(valid)d.positions.forEach(function(x){
      var k=code(x), qty=numeric(x && x.quantity), value=numeric(x && x.market_value);
      if(qty===0 && value===0)return;
      if(!/^\d{6}$/.test(k) || positions.has(k) || !Number.isInteger(qty) || qty<=0 || value===null || value<0) {
        valid=false;positions.set(k,null);return;
      }
      positions.set(k,{qty:qty,value:value});
      observed+=value;
    });
    var pieces=books.map(function(list){
      var value=0, qty=0;
      if (!Array.isArray(list) || !Array.isArray(d.positions))return null;
      for(var i=0;i<list.length;i++){
        var k=code(list[i]), x=positions.get(k);
        if (!x || claims.get(k)!==1 || x.qty!==numeric(list[i].quantity))return null;
        value+=x.value;qty+=x.qty;
      }
      attributed+=value;
      return {value:value,qty:qty,count:list.length};
    });
    var balanced=valid && isNum(fd.market_value) && Math.abs(fd.market_value-observed)<0.011;
    return {pieces:pieces,rest:balanced?Math.max(0,observed-attributed):null,
      review:!balanced || pieces.includes(null) || Math.abs(observed-attributed)>0.01};
  }
  function p7Processes(t) {
    var d=t.detail||{}, receipt=d.p7_workers, age=ageNow(t), ids=['F5-4','D4','G4','G5'];
    if(!p7Current(t) || d.p7.name!=='P7')return null;
    if(!receipt || receipt.model!=='p7-workers-v1' || receipt.day!==panelDay(t) ||
       receipt.priority!=='F5-4' || receipt.execution!=='single' || !receipt.legs ||
       !isNum(age) || age<0 || age>45)return {pending:true};
    var legs=receipt.legs;
    function count(v){return Number.isSafeInteger(v)&&v>=0;}
    if(!ids.every(function(id){
      var x=legs[id];
      return x && ['ready','recovering','busy'].includes(x.state) &&
        count(x.tasks) && count(x.restarts) && count(x.fallbacks) && count(x.faults) &&
        (count(x.age) || (x.state==='recovering' && x.age===null)) &&
        isNum(x.last_ms) && x.last_ms>=0 && typeof x.error==='string';
    }))return {pending:true};
    return {legs:legs};
  }
  function p7WorkerLine(pool,id) {
    if(!pool || pool.pending)return '';
    var x=pool.legs[id], wait=x.state==='recovering'||(x.state==='ready' && x.age>6);
    var label=wait?'进程恢复中':x.state==='busy'?'正在计算':'进程就绪';
    if(!wait && x.error && x.state!=='busy')label='上次计算待核对';
    var info=[];
    if(x.tasks)info.push('已处理 '+x.tasks+' 次','上次 '+x.last_ms+' ms');
    if(x.restarts)info.push('已重启 '+x.restarts+' 次');
    if(x.fallbacks)info.push('本地复算 '+x.fallbacks+' 次');
    return '<p data-worker="'+id+'"><b class="'+(wait || x.error?'pv-warn':'')+'">'+label+'</b>'+
      (info.length?' · '+info.join(' · '):'')+'</p>';
  }
  function portfolioCards(t,total,age) {
    var processes=p7Processes(t);
    var d=t.detail||{}, fd=d.funds||{}, eq=d.equity||{}, g=currentBond(t), f=t.f5||{};
    var books=portfolioBooks(t), day=panelDay(t), current=day===bjToday(), dip=dipDecision(d);
    var dated=current && eq.day===day, pnl=dated?eq.pnl:null, stale=age===null || age>45 || !current;
    var assets=isNum(fd.total_assets)?fd.total_assets:dated?eq.last:null;
    var html='<div class="pv-cash" role="group" aria-label="共享账户资金"><div class="pv-head"><div><span>账户总资产（元）</span><strong>'+amount(assets)+'</strong></div>'+
      '<div class="pv-pnl"><span>今日盈亏</span><b class="'+(pnl>0?'pv-up':pnl<0?'pv-down':'')+'">'+(isNum(pnl)?(pnl>0?'+':'')+amount(pnl):'—')+
      (dated && isNum(eq.pct)?' <small>'+signed(eq.pct,'%')+'</small>':'')+'</b></div></div>'+
      '<dl>'+[['可用资金',fd.available_cash],['持仓市值',fd.market_value],['逆回购锁定',fd.repo_locked]].map(function(x){
        return '<div><dt>'+x[0]+'</dt><dd>'+amount(x[1])+'</dd></div>';
      }).join('')+'</dl></div>';
    if(stale)html+='<div class="banner warn">账户快照'+(age===null?'时间未知':'待更新')+'，资金与市值仅供核对上次回报。</div>';
    if(books.review)html+='<div class="banner warn" data-unassigned>持仓归属待核对。'+
      (books.rest>0.01?'未归属市值 '+amount(books.rest)+' 元。':'')+'数量不符、重复或缺失的持仓不计入策略市值。</div>';
    function leg(i,id,label,icon,verdict,text,sub){
      var b=books.pieces[i], warn=!b || /核对|异常|待补|未收到|失败|待确认|在途|窗口已过/.test(verdict);
      var count=b?(b.count?(i===1?b.count+' 只 · ':'')+money(b.qty)+(i===2?' 张':' 股'):'空仓'):'待核对';
      return '<article class="pv-leg" data-leg="'+id+'"><h3><svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icon+'"></path></svg>'+
        id+' <small>'+label+'</small></h3><div class="pv-status'+(warn?' pv-warn':'')+'">'+esc(verdict)+'</div>'+
        p7WorkerLine(processes,id)+'<p>'+esc(text)+'</p>'+(sub?'<p>'+esc(sub)+'</p>':'')+
        '<div class="pv-value"><span>持仓市值（元）</span><b>'+amount(b && b.value)+'</b><span>'+esc(count)+'</span></div></article>';
    }
    var guarded=p7Current(t), full=guarded && d.p7.name==='P7', mismatch=d.p7!==undefined && !guarded;
    var v=p6Active(d)?breakout(t):null;
    var g5Caption=v && v.matched && v.ledger.code ?
      (v.ledger.quantity?v.position:v.ledger.code+' · 空仓'):v?'排名 '+(v.fresh && v.p.rank==='confirmed'?'已确认':'未确认')+
      ' · 行情 '+(v.fresh && v.p.feed==='verified'?'已核验':'未核验'):'';
    if(full && v && v.fresh && v.p.rank==='confirmed' && v.p.selection_rank===2 &&
       /^\d{6}$/.test(v.p.selection) && /^\d{6}$/.test(v.p.first) && v.p.first!==v.p.selection)
      g5Caption='第二名 '+esc(v.p.selection)+' 通过核验 · '+g5Caption;
    var extra=v?leg(3,'G5',full?'BDF · R1 核验递补':guarded?'BDF · 仅第一名':'隔夜突破','M4 17l6-6 4 3 6-8M14 6h6v6M4 21h16',v.verdict,
      v.order,g5Caption):'';
    var pick=f.pick||{}, waiting=!sameReceipt(t,g);
    var mainInfo=current && f.no_trade_reason || (t.position && (t.position.name||t.position.code)) ||
      (current && pick.trading && pick.code) || '';
    var bondInfo=waiting?'尚无当日执行记录':g.note || (g.code?g.code+' · ':'')+
      (g.status==='waiting'?'11:29 看信号 · ':'')+(['done','skipped'].includes(g.status)?'当日流程结束':(d.bond_flatten||'14:45')+' 平仓');
    if(processes)html+='<p class="pv-caption" data-p7-workers>'+(processes.pending?'策略进程回报待核对':
      '四个独立信号进程 · F5-4 优先 · 统一核资与下单')+'</p>';
    return html+'<div class="pv-label"><b>策略运行</b><span>共用可用资金 · 市值按持仓核对</span></div><div class="pv-legs">'+
      leg(0,'F5-4',full?'主仓 · R25 / R33':guarded?'主仓 · R29 / R27 / R37':v&&!mismatch?'主仓 · R17':'股票主仓','M3 18l7-8 4 4 7-9m-7 0h7v7',t.pending?'委托待核对':mainVerdict(t),mainInfo,total)+
      leg(1,'D4',full?'低吸 · R54 / R55':guarded?'低吸 · R42 / R41':v&&!mismatch?'低吸 · R4':'低吸篮子','M2 7l10-4 10 4-10 4zM2 12l10 4 10-4M2 17l10 4 10-4',current?dip.label:'上次回报',dip.why,
        guarded?'到期 20 日 · 逐日复核至 22 日 · 主仓优先':'持有 '+((d.d4||{}).hold_days||20)+' 个交易日 · 主仓优先')+
      leg(2,'G4',guarded?(d.p7.name!=='P7-RC1'?'五档 · 价格条件':'转债日内 · 价格条件'):'转债日内','M4 8a9 9 0 0 1 16-1l1 2m0-5v5h-5M20 16a9 9 0 0 1-16 1l-1-2m0 5v-5h5',
        bondState(t),bondInfo,prepText(t))+extra+'</div>';
  }


  function panelDay(t) { return (t.f5 || {}).day || String(t.last_run || '').slice(0,10); }
  function datedPanel(t) {
    var w=t.web_p2 || {};
    return w.day===panelDay(t) && w.day===bjToday() ? w : {};
  }
  function currentBond(t) {
    var d=t.detail || {}, g=d.g4 || d.g1 || {};
    if (d.bond_strategy && String(d.bond_strategy).toLowerCase()!=='g4') return {};
    if (g.strategy && String(g.strategy).toLowerCase()!=='g4') return {};
    if (!d.g4 && !g.strategy) return {};
    return g;
  }
  function sameReceipt(t,g) { return g.day===panelDay(t) && g.day===bjToday(); }
  function timeText(iso) {
    var stamp=String(iso||'');
    if (/^\d{4}-\d\d-\d\d[T ]\d\d:\d\d(:\d\d(\.\d+)?)?$/.test(stamp))stamp+='+08:00';
    var ms=Date.parse(stamp);
    return Number.isFinite(ms) ? new Date(ms+28800000).toISOString().slice(11,19) : '未回报';
  }
  function ageNow(t) {
    var age=t.heartbeat_age_seconds;
    var elapsed=Date.now()-Date.parse(liveTrade.receivedAt || '');
    return isNum(age) && age>=0 ? age+(isNum(elapsed)?Math.max(0,Math.floor(elapsed/1000)):0) : null;
  }
  function sectionValues(pairs) {
    return '<dl class="p2-values">'+pairs.map(function(p){
      return '<div><dt>'+esc(p[0])+'</dt><dd>'+esc(p[1])+'</dd></div>';
    }).join('')+'</dl>';
  }
  function plainHint(msg) {return '<p class="p2-hint">'+esc(msg)+'</p>';}
  function panelState(t) {
    var age=ageNow(t), d=t.detail||{}, g=currentBond(t), w=datedPanel(t);
    var reason=t.step || '步骤待回报', ok=false;
    if (!t.running || t.mode==='stopped') reason='程序未运行';
    else if (age===null || age>300 || !t.last_run) reason='心跳待确认';
    else if (panelDay(t)!==bjToday()) reason='跨日状态待更新';
    else if (t.mode!=='live') reason=({observe:'观察模式',handoff:'等待人工确认'})[t.mode] || '模式待核对';
    else if (String(d.bond_strategy||'').toLowerCase()!=='g4') reason='转债策略待核对';
    else if ((d.p7!==undefined && !p7Current(t)) || (d.p6 && !p6Active(d))) reason='组合版本待核对';
    else if (p6Active(d) && (breakout(t).review || !portfolioBooks(t).pieces[3])) reason='G5 待核对';
    else if (p6Active(d) && breakout(t).pending) reason='运行中 · 委托待核对';
    else if (g.status==='review' || (!sameReceipt(t,g) && (g.qty>0 || g.status==='pending'))) reason='转债需人工核对';
    else if (t.pending || g.status==='pending') reason='运行中 · 委托待核对';
    else if (/暂停|异常|停机|待核对|失败/.test(reason)) reason=t.step;
    else if (w.trading===false || reason==='非交易日') reason='非交易日';
    else {ok=true;reason='实盘运行中';}
    return {ok:ok,text:reason,age:age};
  }
  function bondState(t) {
    var g=currentBond(t), w=datedPanel(t);
    if (g.status==='review' || (!sameReceipt(t,g) && (g.status==='pending' || g.qty>0))) return '需人工核对';
    if (!sameReceipt(t,g)) {
      if(w.trading===false)return '休市';
      if (panelDay(t)!==bjToday()) return '等待当日状态';
      return bjMin()<630?'10:30 准备日线':'等待当日回执';
    }
    if (!t.running || ageNow(t)===null || ageNow(t)>300) return '上次回报 · '+(({waiting:'等待入场',pending:'委托待核对',open:'持仓中',done:'已结束',skipped:'已跳过'})[g.status] || '待核对');
    if (g.status==='pending') return g.cancel_requested?'撤单待确认':(g.side==='sell'?'卖出':g.side==='buy'?'买入':'委托')+'待核对';
    if (g.status==='waiting' && bjMin()>=690) return '窗口已过，待回执';
    return ({waiting:'等待入场',open:'持仓中',done:'已结束',skipped:'已跳过'})[g.status] || '状态待回报';
  }
  function prepText(t) {
    var w=datedPanel(t), p=w.preparation || {};
    if (w.trading===false) return '非交易日';
    if (!w.day) return '当日数据待核对';
    if (p.state==='published' && isNum(p.paired) && p.total>0) return '日线配对 '+p.paired+'/'+p.total+' · '+pct(p.paired/p.total,1);
    if (p.state==='incomplete') return '本批日线待核对';
    if (!p.state) return '准备状态待回报';
    return (bjMin()<630?'等待 10:30 更新':'尚无当日批次')+(p.day?' · 上批 '+md(p.day):'');
  }
  // 减半规则要看异动公告和是否亏损，缺数据时不会触发，买到就是原仓位。
  function halvingGap(t) {
    var a=((t.detail||{}).data_node||{}).gate_alert||{};
    var codes=Array.isArray(a.codes)?a.codes.filter(Boolean):[];
    if(!a.day || a.day<bjToday() || !(a.notice===true || codes.length)) return '';
    return '<div class="banner warn" data-halving-gap><b>减半规则缺数据 · '+esc(a.day)+'</b> '+
      (a.notice===true?'异动公告没有取到，当天高位亏损股不会自动减半。':'')+
      (codes.length?esc(codes.join('、'))+' 有异动公告，但不知是否亏损，买到不会自动减半。':'')+'</div>';
  }
  function mainVerdict(t) {
    var f=t.f5||{}, r=((t.detail||{}).f5_4||{}).repeat_top;
    if (f.day!==bjToday()) return '当日决策待回报';
    if (r && r.day===f.day && r.blocked===true) return r.rule_version==='nonlimit-repeat-v2'?'非一字重复居首，跳过':'旧版重复过滤，跳过';
    if (/盘前数据待补/.test(t.step||'') || (bjMin()<565 && /准备阶段异常|日线缺失|补拉失败/.test(f.no_trade_reason||''))) return '盘前数据待补';
    if (f.no_trade_reason) return f.prep && f.prep.calm?'平稳段，跳过':'主仓跳过';
    if(t.pending) return '委托待核对';
    if(t.position) return '已有持仓';
    if(f.pick && f.pick.trading===true) return '已选 '+(f.pick.code || '候选');
    return f.prep?'等待竞价结果':'等待盘前准备';
  }
  function p2Summary(t) {
    var p=panelState(t), d=t.detail||{}, w=datedPanel(t), g=currentBond(t);
    var fd=d.funds||{}, age=isNum(fd.snapshot_age)&&fd.snapshot_age>=0 && p.age!==null ? Math.ceil(fd.snapshot_age+p.age):null;
    var day=panelDay(t);
    var rows=Array.isArray(t.denominator_receipts)?t.denominator_receipts.filter(Boolean):[];
    var receipt=rows.find(function(r){return r.day===day && day===bjToday();});
    var total=receipt && isNum(receipt.expected) && isNum(receipt.verified) ?
      '分母验收 '+receipt.verified+'/'+receipt.expected:'分母回执待更新';
    var prep=(t.f5||{}).prep || {};
    if(prep.day===day && day===bjToday() && isNum(prep.n_cands))total='候选 '+prep.n_cands+' 只 · '+total;
    var modern=hasCards(d), name=portfolioName(d);
    var html='<section class="card p2-board'+(modern?' pv-board':'')+'" '+(modern?'data-portfolio="'+name+'"':'data-p2-board')+'><div class="p2-title"><h2>'+esc(name)+' <small>实盘组合</small></h2><strong class="p2-badge '+(p.ok?'ok':'warn')+'">'+esc(p.text)+'</strong></div>'+
      '<p class="p2-stage">'+esc(day || '日期待回报')+' · '+esc(t.step || '步骤待回报')+'</p>';
    if(!p.ok && !['非交易日','运行中 · 委托待核对'].includes(p.text))html+='<div class="banner warn">以下为最近一次回报，不能据此确认当前交易状态。</div>';
    if (t.message) html+=plainHint(t.message);
    if (t.web_p2 && t.web_p2.unavailable) html+=plainHint('附加核验暂不可用，以下仅展示交易程序回报。');
    html+=p7Notice(t);
    if(p7Current(t)){
      var full=name==='P7', five=full || name==='P7-RC2';
      html+='<p class="pv-caption" data-p7-scope>'+(full?'完整 P7 · 五档版已启用 16 项。排除两项转债逐笔卖压条件。':five?'五档受限版 · 已启用 12 项，4 组未启用，2 个卖压条件已排除。':'RC1 受限版 · 已启用 12 项，6 组未启用。')+
        '启用不代表今天已触发。</p>'+p7Scope(five,false,full);
      if(full){
        var bounded=d.p6.p7_history.bounded_days, batch=d.p6.p7_batch||{};
        if(Array.isArray(bounded) && bounded.length>0){
          html+='<p class="pv-caption" data-p7-range>历史回款有 '+bounded.length+' 个交易日按区间核验。资金可用额以券商当前回报为准。</p>';
        }
        if(batch.day===day && day===bjToday() && batch.status==='credit_ambiguous'){
          html+='<div class="banner warn" data-p7-ambiguous>历史回款差异可能改变仓位或留资，本批 D4 未开新仓。</div>';
        }
      }
    }
    if(modern)html+=portfolioCards(t,total,age);
    else html+='<div class="p2-legs"><div><span>F7-7 · F5-4 与 D4</span><b>'+esc(mainVerdict(t))+'</b><small>'+esc(total)+'</small></div>'+
      '<div><span>G4 · 转债日内</span><b>'+esc(bondState(t))+'</b><small>'+esc(prepText(t))+'</small></div></div>';
    if(t.pending || g.status==='pending' || g.status==='review' || (!sameReceipt(t,g) && g.qty>0)){
      var items=[];
      if(t.pending)items.push('股票 '+(t.pending.code||'')+' 委托待核对');
      if(g.status==='pending'||g.status==='review'||(!sameReceipt(t,g)&&g.qty>0))items.push('G4 '+(g.code||'')+' '+bondState(t));
      html+='<div class="banner warn">'+esc(items.join(' · '))+'。未收到终态前保留在途记录。</div>';
    }
    if(p6Active(d)){
      var b5=breakout(t);
      if(b5.pending)html+='<div class="banner warn" data-g5-pending>G5 '+esc(b5.order)+'。未核清终态，资金继续保留。</div>';
      else if(b5.review)html+='<div class="banner warn">G5 状态待核对，请查看下方核验明细。</div>';
    }
    if (receipt && (receipt.expected!==receipt.verified || (receipt.missing||[]).length))html+='<div class="banner warn">量比分母仍有缺项，请查看验收明细。</div>';
    html+=halvingGap(t);
    if (w.trading!==false && day===bjToday() && bjMin()>=630 && bjMin()<690 && (!sameReceipt(t,g) || g.status==='waiting') && (w.preparation||{}).state!=='published')
      html+='<div class="banner warn">尚未核实今天的转债日线。11:30 入场窗口关闭。</div>';
    html+='<div class="p2-clock">'+[['页面读取',timeText(liveTrade.receivedAt)],['程序心跳',timeText(t.last_run)],['券商快照',age===null?'未回报':age<60?age+' 秒前':Math.floor(age/60)+' 分钟前']].map(function(x){
      return '<span>'+esc(x[0])+'<b>'+esc(x[1])+'</b></span>';
    }).join('')+'</div>';
    if (!modern && age!==null && age>45)html+=plainHint('券商快照距今超过 45 秒，持仓和委托以新回报为准。');
    if(name==='P5' && !d.p6)html+='<p class="pv-caption" data-p6-standby>本次回报为 P5。P6 B 的 G5 隔夜策略未接管账户。<a href="journal.html#p6_check_1218">查看验收记录</a></p>';
    var studyLink=p7Active(d)?'<a href="#P7">P7 规则与回测</a>':name==='版本待核对' || name==='P4' || name==='P6 B'?'':'<a href="#'+name+'">'+name+' 规则与回测</a>';
    return html+'<div class="p2-links">'+studyLink+'<a href="#P6">P6 B 回测</a><a href="#G4">G4 基础规则与回测</a>'+
      (state.tab==='today'?'<a href="#live">实盘详情</a>':'')+'</div></section>';
  }
  function p2Bond(t) {
    var w=datedPanel(t), p=w.preparation||{}, g=currentBond(t), same=sameReceipt(t,g), fields=[];
    var html='<section class="card p2-focus" data-g4><h2>G4 转债日内<small>'+esc(bondState(t))+'</small></h2>';
    html+=plainHint(prepText(t))+p7Depth(t,g);
    if(p.state==='published') {
      html+=plainHint(({'MK0354':'东财行情名单','RPT_BOND_CB_LIST':'东财发行表补位','same_day':'当日缓存'}[p.source] || '来源待回报')+
        ' · 收盘日 '+p.previous+' · 批次一致。日线配对与 11:29 行情覆盖分别核验。');
    }
    if (!same) {
      if(g.day)html+=plainHint('上次账本 '+g.day+'，不计入今天的执行结果。');
      if(!g.qty && !['review','pending'].includes(g.status))return html+'</section>';
    }
    if(g.code || g.filter_code)fields.push(['标的',g.code || g.filter_code]);
    var m=g.market||{};
    if(m.day===g.day && isNum(m.valid) && m.total>0){
      fields.push(['排名有效行情',m.valid+'/'+m.total+' · '+pct(m.valid/m.total,1)]);
      fields.push(['核验时点',timeText(m.as_of)]);
      if(isNum(m.fallback))fields.push(['需备用报价',m.fallback+' 只']);
    }
    if(g.entry_filter) fields.push(['两分钟过滤',({skip:'达到阈值，跳过',pass:'通过',unavailable:'采样不足，沿用原入场'})[g.entry_filter]||'待核对']);
    if(isNum(g.ret2))fields.push(['中间价涨幅',pct(g.ret2,3,true)]);
    if(Array.isArray(g.sample_mids)&&g.sample_mids.length===2)fields.push(['两次中间价',g.sample_mids.join(' → ')]);
    if(g.status==='pending'){
      fields.push(['合同号',g.order_id||'回执待确认'],['委托量 / 限价',(g.order_qty || '—')+' 张 · '+num(g.price,3)+' 元']);
      if(g.cancel_requested)fields.push(['撤单','已申请，等待终态']);
    }
    if(isNum(g.qty))fields.push(['已确认持仓',g.qty+' 张']);
    if(g.qty>0){
      if(g.missing_avg_order || g.basis_waiting || !(Number(g.entry)>0))fields.push(['买入均价','待核实，保留定时平仓']);
      else {
        fields.push(['买入均价',num(g.entry,4)],['当前止损',num(g.stop,3)]);
        var target=Number(g.tp_exact || g.tp);
        if(isNum(target) && target>0)fields.push(['止盈触发线','卖一严格超过 '+num(target,5)],['止盈挂价',(Math.ceil(target*1000-1e-8)/1000).toFixed(3)]);
      }
      if(g.risk_exit)fields.push(['退出状态','已触发风险退出']);
    }
    var reserve=g.main_reserve||{};
    if(same && (g.status==='open'||g.status==='pending') && reserve.day===g.day && isNum(reserve.amount))
      fields.push(['主仓预留记录',money(reserve.amount)+' 元 · '+(reserve.code||'')]);
    if(fields.length)html+=sectionValues(fields);
    if(g.note)html+=plainHint(g.note);
    return html+'</section>';
  }
  function repeatPanel(t) {
    var f=t.f5 || {}, day=f.day, w=datedPanel(t), r=((t.detail || {}).f5_4 || {}).repeat_top;
    if (w.trading===false) return '';
    if (!r || r.day!==day || day!==bjToday()) r=null;
    var current=r && r.rule_version==='nonlimit-repeat-v2';
    function atOpen(v) { return v===true?'开盘涨停':v===false?'开盘未涨停':'开盘待核'; }
    var recent=(r && r.history) || w.top5 || [];
    var rows=Array.isArray(recent)?recent.filter(function(x){return x && x.day<day;}).slice(-5):[];
    var heading=r ? (r.blocked===true?'命中，跳过且不递补':r.blocked===false?'未命中本项过滤':'结论待回报') :
      f.day!==bjToday()?'等待当日回报':f.no_trade_reason?'本次未收到排名回执':'等待竞价排名';
    var html='<section class="card p2-focus" data-repeat-top><h2>F5-4 近五日第一名</h2>'+
      '<p class="p2-result'+(r && r.blocked?' caution':'')+'">'+esc(heading)+'</p>';
    if(r){
      var dates=Array.isArray(r.matches)?r.matches.map(md).join('、')||'无':'未回报';
      html+=sectionValues([['本次第一名',r.code||'—'],['开盘状态',atOpen(r.open_lim)],
        [current?'曾非一字居首':'旧版重复日期',dates]]);
      if(current && r.open_lim===true)html+=plainHint('第一名开盘涨停，本项放行。是否改选同分第二名由 F5-2 判断。');
    }else if(w.gate)html+=plainHint('盘前门控资料覆盖 '+w.gate.count+' 只 · '+(w.gate.phase||'阶段待核对')+'。实际候选数量以主仓准备结果为准。');
    if(rows.length)html+='<ol class="p2-history">'+rows.map(function(x){
      var matched=current && x.open_lim===false && Array.isArray(r.matches) && r.matches.includes(x.day);
      var status=!x.code?'':x.open_lim===true?'涨停开':x.open_lim===false?'非一字':'未知';
      return '<li'+(matched?' class="match"':'')+'><span>'+esc(md(x.day))+'</span><b>'+esc(x.code||'缺记录')+'</b><small>'+status+'</small></li>';
    }).join('')+'</ol>';
    if(rows.length!==5 || rows.some(function(x){return !x.code;}))html+=plainHint('五日记录有空缺，不使用更早的排名填补。');
    var rule=r && !current?'这条回执沿用旧版规则，按当日已保存的结果展示。':
      '近五个交易日内，同一只股票曾排第一且开盘未涨停，今天再次满足这两个条件，主仓跳过且不递补。开盘状态未知不计入。排名不代表成交。';
    return html+plainHint(rule)+'</section>';
  }
  function addBondSchedule(rows,t) {
    var w=datedPanel(t), g=currentBond(t), same=sameReceipt(t,g), d=t.detail||{};
    if(w.trading===false || (d.bond_strategy && String(d.bond_strategy).toLowerCase()!=='g4'))return;
    var posted=(w.preparation||{}).state==='published', status=same?g.status:'';
    var skipped=status==='skipped', finished=status==='done', review=status==='review';
    var selling=status==='pending' && g.side==='sell';
    function add(at,label,stage,note){
      if(!rows.some(function(x){return x && x.at===at && /G4/i.test(x.label);}))
        rows.push({at:at,label:'G4 '+label,state:stage,note:note||''});
    }
    var known=['open','pending','review','done','skipped'].includes(status);
    add('10:30','准备日线',posted?'done':known?'unknown':'todo',prepText(t));
    add('11:25','核对闲置资金','info','主仓预留和冻结资金优先');
    var sample=g.entry_filter;
    add('11:26:57','第一次盘口采样',same && sample?(sample==='unavailable'?'unknown':'done'):'info','与第二次采样统一核验');
    add('11:28:57','第二次盘口采样',same && sample?(sample==='unavailable'?'unknown':'done'):'info',
      same && sample==='unavailable'?'样本不足，沿用原入场':'两次中间价计算涨幅');
    add('11:29','选券与入场',skipped?'skipped':review?'review':status==='pending'&&!selling?'pending':
      status==='open'||selling||finished?'done':'todo',same && g.note?g.note:'11:30 关闭，不补单');
    add(d.bond_flatten || '14:45','到时平仓',skipped?'skipped':finished?'done':review?'review':selling?'pending':'todo','按实际余量处理');
    add('14:55','余仓核对',skipped?'skipped':finished?'done':review?'review':'todo','余仓需人工核对');
  }

  function p2Schedule(t,rows,day) {
    var now=bjNow().toISOString().slice(11,19), today=bjToday(), next='', w=datedPanel(t);
    if(w.trading===false)return '<section class="card"><h2>交易日程</h2>'+plainHint('今天休市，没有当日执行计划。')+'</section>';
    var order=function(x){return x.at.length===5?x.at+':00':x.at;};
    var stages={done:'已处理',review:'待核对',pending:'在途',skipped:'已跳过',unknown:'无回执',info:'计划时点',infoOnly:'计划时点',todo:'待执行',next:'下一项',active:'窗口内',past:'时点已过'};
    var list=rows.filter(function(x){return x && typeof x.at==='string';}).sort(function(a,b){return order(a).localeCompare(order(b));});
    var isToday=day===today, over=day<today;
    var stale=!t.running || ageNow(t)===null || ageNow(t)>300;
    var html=list.map(function(r){
      var status=r.state, at=order(r), passed=over || (isToday && at<now);
      if(status==='next')status='todo';
      if (stale && (status==='todo'||status==='info'))status=passed?'unknown':'infoOnly';
      if(status==='todo' || status==='info'){
        if(passed){
          if(status==='info')status='past';
          else if(isToday && ((at==='11:29:00' && now<'11:30:00')||(at==='10:30:00' && now<'11:29:00')))status='active';
          else status='unknown';
        }else if(!next){status='next';next=r.at+' '+r.label;}
      }
      return '<li class="p2-event '+(status==='next'||status==='active'?'upcoming':'')+'"><time>'+esc(r.at)+'</time><div><b>'+esc(r.label)+'</b>'+
        (r.note?'<small>'+esc(r.note)+'</small>':'')+'</div><span>'+esc(stages[status]||'待核对')+'</span></li>';
    }).join('');
    return '<section class="card p2-focus"><h2>交易日程<small>'+esc(day)+'</small></h2>'+
      plainHint(stale?'当前心跳未核实，下方为计划和上次回报。':next?'下一项 '+next:over?'历史计划':'没有后续计划时点')+'<ol class="p2-agenda">'+html+'</ol></section>';
  }

  var p5Study={}, p5Choice={money:'30',span:'since24',fee:'0'};
  var p5Options={
    money:['起始本金',[20,25,30,35,40,45,50].map(function(n){return [String(n),n+' 万元'];})],
    span:['连续区间',[['since24','2024 年起'],['continuous','2020 年起']]],
    fee:['D4 买入额外成本',[['0','无加收'],['30','加收 0.30%']]]
  };
  var p5Years=['2020','2021','2022','2023','2024','2025','2026'];
  function loadP5Study(){
    var owner=p5Study;
    if(owner.loading || owner.data || owner.failed)return;
    owner.loading=true;
    abortableFetch('p5-study.json',15000,{credentials:'omit',redirect:'error'})
      .then(async function(r){
        if(!r.ok)throw new Error('status');
        owner.offline=r.headers.get('x-sw-cache')==='true';
        var x=await decrypt(await r.json(),ls(true,LS_PASS));
        if(x.kind!=='p5-study-v1' || !Array.isArray(x.rules) || !x.rules.length ||
          !x.series || Object.keys(x.series).length!==126)throw new Error('study');
        p5Options.money[1].forEach(function(m){
          p5Options.fee[1].forEach(function(f){
            p5Years.concat(['since24','continuous']).forEach(function(k){
              var row=x.series[m[0]+'/'+f[0]+'/'+k];
              if(!row || !'p4_ret p5_ret p4_dd p5_dd p4_end p5_end relative dd_improvement without_top2 main missed smaller'
                .split(' ').every(function(key){return isNum(row[key]);}))throw new Error('series');
            });
          });
        });
        owner.data=x;
      }).catch(function(){owner.failed=true;})
      .finally(function(){
        owner.loading=false;
        if(owner===p5Study && state.phase==='ready' && state.tab==='strategies' && state.detail==='P5')renderAfterUpdate();
      });
  }
  function p5Controls(){
    return '<div class="pv-options">'+Object.keys(p5Options).map(function(key){
      var options=p5Options[key];
      return '<label>'+options[0]+'<select id="p5-'+key+'" data-p5-select="'+key+'">'+options[1].map(function(v){
        return '<option value="'+v[0]+'"'+(v[0]===p5Choice[key]?' selected':'')+'>'+v[1]+'</option>';
      }).join('')+'</select></label>';
    }).join('')+'</div>';
  }
  function p5Detail(){
    loadP5Study();
    var x=p5Study.data, opt=p5Choice;
    var html='<section class="card pv-study"><div class="pv-row"><h2>P5 分批建仓</h2><a href="#live">查看实盘 ›</a></div>'+
      '<p>F5-4 主仓、D4 低吸和 G4 转债共用资金。相对 P4，P5 只调整 D4 当天新增的买入预算。</p>';
    if(!x)return html+(p5Study.failed?'<p role="alert">规则和回测暂时无法读取。实盘状态独立更新。</p><button class="btn" data-retry-p5>重试读取</button>':
      '<p role="status">正在解密规则与回测…</p>')+'</section>';
    function series(k){return x.series[opt.money+'/'+opt.fee+'/'+k];}
    function percent(v){return num(v,2)+'%';}
    var r=series(opt.span), start=opt.span==='since24'?'2024-01-02':'2020-01-02';
    var diff=-r.dd_improvement;
    if(p5Study.offline)html+=plainHint('当前查看的是缓存的历史研究。');
    html+='<details data-keep="p5-rules" class="pv-rules"><summary>查看 P5 组合规则和仓位上限</summary><ol>'+
      x.rules.map(function(rule){return '<li><b>'+esc(rule[0])+'</b><p>'+esc(rule[1])+'</p></li>';}).join('')+
      '</ol><div class="p2-links"><a href="#G4">G4 转债详情</a><a href="journal.html#d4_logic_1217">P5 研究原文</a></div>'+
      plainHint('研究日志保留试验时的部署记录。当前运行版本请看实盘回报。')+'</details></section>';
    function pair(title,a,b){return '<tr><th scope="row">'+title+'</th><td>'+a+'</td><td>'+b+'</td></tr>';}
    html+='<section class="card pv-study"><h2>连续回测 · P5 对 P4</h2>'+p5Controls()+
      '<p class="pv-caption">'+start+' 至 '+esc(x.end)+' · 收盘权益 · 历史复利模拟</p>'+
      '<div class="pv-change" aria-live="polite"><div>期末资产相对 P4<b>'+signed(r.relative,'%')+'</b></div>'+
      '<div>最大回撤变化<b>'+signed(diff,'')+' <small>个百分点</small></b></div></div>'+
      '<table class="pv-table" data-p5-result aria-label="连续回测"><thead><tr><th>比较项</th><th>P4</th><th>P5</th></tr></thead><tbody>'+
      pair('累计收益',percent(r.p4_ret),percent(r.p5_ret))+pair('最大回撤',percent(r.p4_dd),percent(r.p5_dd))+
      pair('期末资产（万）',amount(r.p4_end/10000),amount(r.p5_end/10000))+'</tbody></table>'+
      '<p class="pv-caption">期末资产相对变化按两者期末余额之比计算。回撤变化为 P5 减 P4，负值代表回撤缩小。</p>'+
      '<p>主仓共 '+r.main+' 次订单事件。对照 P4，新增漏买 '+r.missed+' 次，股数减少 '+r.smaller+' 次。</p>'+
      '<p>剔除相对贡献最大的两个月后，期末相对变化为 <b>'+signed(r.without_top2,'%')+'</b>。此处只重算相对收益，沿用原持仓路径。</p></section>';
    html+='<section class="card pv-study"><h2>逐年回测</h2><p class="pv-caption">每年重新投入 '+opt.money+' 万元，沿用所选成本。2026 年截至 11 月 6 日。</p>'+
      '<table class="pv-table pv-years" aria-label="逐年独立回测"><thead><tr><th>年份</th><th>P4 收益<br>最大回撤</th><th>P5 收益<br>最大回撤</th></tr></thead><tbody>'+
      p5Years.map(function(year){
        var y=series(year);
        function cell(prefix){return '<b>'+percent(y[prefix+'_ret'])+'</b><small>'+percent(y[prefix+'_dd'])+'</small>';}
        return pair(year,cell('p4'),cell('p5'));
      }).join('')+'</tbody></table>'+
      '<p class="pv-caption">每列上行为收益，下行为最大回撤。逐年重开与连续复利的资金路径不同。</p>'+
      '<p>研究使用相同历史多次筛选，部分成交采用历史代理价格，未完整模拟排队、扩容冲击和实盘延迟。默认账户近期回撤改善主要集中在 2026 年六、七月。</p>'+
      '<div class="p2-links"><a href="journal.html#d4_logic_1217">查看研究方法与限制</a><a href="#live">返回实盘</a></div>'+
      plainHint('历史模拟 · 研究版本 '+x.revision+' · 不代表实盘收益')+'</section>';
    return html;
  }
  function bindP5(){
    app.querySelectorAll('[data-p5-select]').forEach(function(el){
      el.onchange=function(){p5Choice[el.dataset.p5Select]=el.value;renderAfterUpdate();};
    });
    var retry=app.querySelector('[data-retry-p5]');
    if(retry)retry.addEventListener('click',function(){p5Study={};renderAfterUpdate();});
  }


  var p6Study={}, p6Choice={money:'30',span:'since24',mode:'normal',variant:'RDG'};
  var p6Names={RDG:'P6 B · R＋D＋G',RD:'A · R＋D',R:'R · 主仓补卖',D:'D · 低吸兑现',G:'G · 隔夜突破',RG:'R＋G',DG:'D＋G'};
  function loadP6(){
    var owner=p6Study;
    if(owner.loading||owner.failed||owner.data)return;
    owner.loading=true;
    abortableFetch('p6-study.json',15000,{credentials:'omit',redirect:'error'})
      .then(async function(r){
        if(!r.ok)throw new Error('missing');
        owner.offline=r.headers.get('x-sw-cache')==='true';
        var x=await decrypt(await r.json(),ls(true,LS_PASS));
        if(x.kind!=='p6-b-v1'||x.revision!=='07bd3c6df'||!Array.isArray(x.rules)||x.rules.length!==6||
           !x.series||Object.keys(x.series).length!==576)throw new Error('wrong series');
        p5Options.money[1].forEach(function(m){
          (m[0]==='30'?['normal','tight']:['normal']).forEach(function(mode){
            p5Years.concat(['since24','continuous']).forEach(function(k){
              ['P5'].concat(Object.keys(p6Names)).forEach(function(c){
                var v=x.series[[m[0],mode,k,c].join('/')];
                if(!v||!['value','mdd','ret','relative','delta_dd','delta_cny','early','trades'].every(function(f){return isNum(v[f]);})||
                  (c!=='P5'&&(!v.timing||v.timing.length!==4||!v.timing.every(isNum)||!v.impact||
                   !['F54','G4','D4'].every(function(l){var a=v.impact[l];return a&&[a.n0,a.n1,a.loss,a.add,a.less].every(isNum);}))))
                  throw new Error('incomplete');
              });
            });
          });
        });
        owner.data=x;
      }).catch(function(){owner.failed=true;}).finally(function(){
        owner.loading=false;
        if(owner===p6Study && state.phase==='ready' && state.tab==='strategies' && state.detail==='P6')renderAfterUpdate();
      });
  }
  function p6Detail(){
    loadP6();
    var x=p6Study.data,o=p6Choice;
    var html='<section class="card pv-study"><div class="pv-row"><h2>P6 B · 共用资金</h2><a href="#live">查实盘版本 ›</a></div>'+
      '<p>在 P5 上加入主仓分档补卖、低吸提前兑现和 G5 隔夜突破。以下为历史模拟。运行状态以实盘页的进程回报为准。</p>';
    if(!x)return html+(p6Study.failed?'<p role="alert">回测校验未通过或暂时无法读取。</p><button class="btn" data-retry-p6>重试读取</button>':'<p role="status">正在解密组合回测…</p>')+'</section>';
    if(p6Study.offline)html+=plainHint('当前查看的是缓存的历史研究。');
    function control(key,label,opts){
      return '<label>'+label+'<select id="p6-'+key+'" data-p6-select="'+key+'">'+opts.map(function(v){
        return '<option value="'+v[0]+'"'+(o[key]===v[0]?' selected':'')+'>'+v[1]+'</option>';
      }).join('')+'</select></label>';
    }
    function row(title,a,b){return '<tr><th scope="row">'+title+'</th><td>'+a+'</td><td>'+b+'</td></tr>';}
    function get(period,c){return x.series[[o.money,o.mode,period,c].join('/')];}
    function pct6(v){return num(v,2)+'%';}
    function cell(v){return pct6(v.ret)+'<br><small>'+pct6(v.mdd)+'</small>';}
    var v=get(o.span,o.variant),b=get(o.span,'P5'),title=p6Names[o.variant].split(' · ')[0];
    html+='<details class="pv-rules" data-keep="p6-rules"><summary>查看 P6 B 和 G5 的规则</summary><ol>'+
      x.rules.map(function(r){return '<li><b>'+esc(r[0])+'</b><p>'+esc(r[1])+'</p></li>';}).join('')+
      '</ol></details><div class="p2-links"><a href="#P5">原 P5</a><a href="journal.html#p5_eight_1218">八组研究原文</a><a href="journal.html#definition_p6_v1">P6 定义</a></div></section>'+
      '<section class="card pv-study"><h2>同一账户对照 · '+title+' 对 P5</h2><div class="pv-options">'+
      control('variant','叠加方案',Object.entries(p6Names))+control('money','起始本金',p5Options.money[1])+
      control('span','连续区间',p5Options.span[1])+control('mode','成交假设',o.money==='30'?[['normal','常规'],['tight','压力']]:[['normal','常规']])+'</div>'+
      '<p class="pv-caption">截至 '+esc(x.end)+' · 按收盘权益计算回撤。此处 P5 已校正分段买入成本，与旧版 P5 专页口径有别。压力组仅有 30 万本金。</p>'+
      (o.mode==='tight'?plainHint('主仓成交条件收紧，G5 按买一量一成模拟，回款延至 12 秒，成本加倍。'):'')+
      '<div class="pv-change" aria-live="polite"><div>期末资产相对 P5<b>'+signed(v.relative,'%')+'</b></div><div>最大回撤变化<b>'+signed(v.delta_dd,'')+' <small>个百分点</small></b></div></div>'+
      '<table class="pv-table" data-p6-result><thead><tr><th>比较项</th><th>P5</th><th>'+title+'</th></tr></thead><tbody>'+
      row('累计收益',pct6(b.ret),pct6(v.ret))+row('最大回撤',pct6(b.mdd),pct6(v.mdd))+row('期末（万元）',amount(b.value/10000),amount(v.value/10000))+
      '</tbody></table><p>期末相差 '+signed(v.delta_cny/10000,' 万元')+'。G5 买入 '+v.trades+' 笔，D4 提前退出判断 '+v.early+' 次。</p></section>'+
      '<section class="card pv-study"><h2>资金使用变化</h2><p>主仓减少申报 '+v.timing[0]+' 笔，申报较晚 '+v.timing[1]+' 笔，首笔成交较晚 '+v.timing[2]+' 笔，末笔成交较晚 '+v.timing[3]+' 笔。</p>'+
      '<table class="pv-table" data-p6-impact><thead><tr><th>买入</th><th>减少 / 新增</th><th>数量下降</th></tr></thead><tbody>'+
      ['F54','G4','D4'].map(function(l){var a=v.impact[l];return row(l==='F54'?'F5-4':l,a.loss+' / '+a.add,a.less);}).join('')+
      '</tbody></table><p class="pv-caption">按同日同证券匹配。数量下降只统计两边都买入的记录，差异包含此前持仓和复投的影响。</p></section>'+
      '<section class="card pv-study"><h2>逐年收益与最大回撤</h2><p>每年重新投入 '+o.money+' 万元。上行为收益，下行为最大回撤，2026 年截至 11 月 6 日。</p>'+
      '<table class="pv-table pv-years"><thead><tr><th>年份</th><th>P5</th><th>'+title+'</th></tr></thead><tbody>'+
      p5Years.map(function(y){return row(y,cell(get(y,'P5')),cell(get(y,o.variant)));}).join('')+'</tbody></table></section>'+
      '<section class="card pv-study"><h2>怎么看这组结果</h2><p>以 30 万元、2024 年起常规 B 为例，去掉主仓一例补卖优势和 G5 最大三笔盈利后，期末增量由 96.29 万元降到 10.11 万元。2024 年单年跑输 P5。</p>'+
      '<p>假设次日开盘必须卖出，11 笔隔夜仓中有 7 笔在 15 秒后仍未全部回款。盘中所需逐笔和回款仍需实测，历史收益不代表未来表现。</p></section>';
    return html;
  }
  function bindP6(){
    app.querySelectorAll('[data-p6-select]').forEach(function(el){
      el.onchange=function(){p6Choice[el.dataset.p6Select]=el.value;if(p6Choice.money!=='30')p6Choice.mode='normal';renderAfterUpdate();};
    });
    var retry=app.querySelector('[data-retry-p6]');
    if(retry)retry.addEventListener('click',function(){p6Study={};renderAfterUpdate();});
  }

  var p7Study={};
  function loadP7(){
    var owner=p7Study;
    if(owner.loading||owner.failed||owner.data)return;
    owner.loading=true;
    abortableFetch('p7-study.json',15000,{credentials:'omit',redirect:'error'})
      .then(async function(r){
        if(!r.ok)throw new Error('missing');
        owner.offline=r.headers.get('x-sw-cache')==='true';
        var archive=await decrypt(await r.json(),ls(true,LS_PASS)), x=archive.rc2;
        if(!x || x.kind!=='p7-rc2-five-research-v1' || x.revision!=='900de0a62' || x.config!==p7FiveHash ||
           x.production!==false || archive.kind!=='p7-rc1-research-v1' || archive.revision!=='7898374fb')throw new Error('wrong research');
        [x,archive].forEach(function(study){
          if(study.principal!==500000||study.end!=='2026-11-06'||!study.annual)throw new Error('wrong period');
          ['normal','tight'].forEach(function(mode){
            var a=study.annual[mode];
            if(!Array.isArray(a)||a.length!==7||!a.every(function(v,i){
              return Array.isArray(v)&&v.length===4&&v.every(isNum)&&v[0]===2020+i&&v[3]>=0&&v[3]<=100&&
                Math.abs(v[1]/5000-v[2])<.0051;
            }))throw new Error('incomplete annual data');
          });
        });
        owner.data=x;
        owner.previous=archive.annual;
      }).catch(function(){owner.failed=true;}).finally(function(){
        owner.loading=false;
        if(owner===p7Study && state.phase==='ready' && state.tab==='strategies' && state.detail==='P7')renderAfterUpdate();
      });
  }
  function p7Table(rows,archived){
    function cell(v){
      return '<td><b>'+money(v[1])+' 元</b><small>收益 '+signed(v[2],'%')+'</small><small>回撤 '+num(v[3],2)+'%</small></td>';
    }
    return '<table class="pv-table p7-years" '+(archived?'data-p7-history':'data-p7-years')+
      ' aria-label="'+(archived?'RC1 逐笔研究版':'RC2 五档研究版')+'逐年净盈利、收益率和最大回撤">'+
      '<thead><tr><th scope="col">年份</th><th scope="col">普通成交</th><th scope="col">压力成交</th></tr></thead><tbody>'+
      rows.normal.map(function(v,i){return '<tr><th scope="row">'+v[0]+(v[0]===2026?'<small>至 11/06</small>':'')+
        '</th>'+cell(v)+cell(rows.tight[i])+'</tr>';}).join('')+'</tbody></table>';
  }
  function p7Totals(rows,first,tag){
    function cell(series){
      var part=series.filter(function(v){return v[0]>=first;});
      var sum=part.reduce(function(n,v){return n+v[1];},0);
      return '<td><b>'+money(sum)+' 元</b><small>回撤 '+num(Math.max.apply(null,part.map(function(v){return v[3];})),2)+'%</small></td>';
    }
    return '<tr '+tag+'><th scope="row">'+first+' 年起</th>'+cell(rows.normal)+cell(rows.tight)+'</tr>';
  }
  function p7Detail(){
    loadP7();
    var x=p7Study.data;
    var html='<section class="card pv-study"><div class="pv-row"><h2>P7 · 五档组合</h2><a href="#live">核对实盘状态 ›</a></div>'+
      '<p>F5-4 主仓优先。D4 低吸、G4 转债和 G5 隔夜突破共用账户余额，已成交且到账的资金才能再次使用。</p>'+
      '<p class="pv-caption">以下为完整 P7 的 16 项规则。实盘页按当日运行回执区分完整 P7 和受限版。每次操作单独核验，缺少必要数据时跳过该操作。</p>'+
      p7Scope(true,true,true)+
      '<p class="pv-caption">运行架构将四个策略的信号计算分开。F5-4 优先检查买点，执行程序统一核对可用资金、在途委托和回款。各进程状态以实盘卡片为准，计算耗时不含券商成交时间。</p>'+
      '<details class="pv-rules" data-keep="p7-release" data-p7-release open><summary>D4 清仓 · 到账满九成先放行主仓</summary>'+
      '<p>12 月 22 日 23:23 起，D4 卖出到账满九成，主仓即可用已到账的资金买入，不再等最后一笔尾单。余下卖单继续核对。</p>'+
      '<ul><li><strong>不放行</strong><p>任何一笔卖单状态不明、持仓对不上，或钱没有进入可用资金，仍等整批结清。G4、G5 有未决事项时也不放行。</p></li>'+
      '<li><strong>半仓日</strong><p>沿用原规则，等整批结清。</p></li>'+
      '<li><strong>待验证</strong><p>上线时 D4 空仓，尚未经过真实换仓。历史测算的好处集中在 D4 卖不动的日子，正常成交时几乎没有差别，未通过登记标准。</p></li></ul>'+
      '<div class="p2-links"><a href="journal.html#p7_d4fast_1222">查看测算与局限</a></div></details>'+
      '<details class="pv-rules" data-keep="p7-verification" data-p7-verification><summary>完整 P7 · 执行测试与盘中验证</summary>'+
      '<p>12 月 22 日离线回放已复核。尚无持仓或未触发信号时，相关实盘路径仍待验证。当前版本请看实盘页。</p>'+
      '<ul><li><strong>F5-4 · R25</strong><p>已核对 147 次主仓决策和最近 6 个收盘点。D4 同期空仓，首买和补买共用限额。</p></li>'+
      '<li><strong>F5-4 · R33</strong><p>22 组判断与历史记录一致。两组触发后，按成交容量模拟最多可卖 100 股和 18,200 股。仍需核对真实持仓的双日盘口和到达时间。</p></li>'+
      '<li><strong>D4 · R54 / R55</strong><p>两次历史净回款时间未知。按整个区间核验，结果可能影响仓位或留资就跳过该批新增。12 月 22 日的仓位分支不受影响。</p></li>'+
      '<li><strong>G5 · R1</strong><p>11 个候选日新增否决 1 日。采集节点读取主库，盘前筛出 2,271 只。真实前三名和同行能否按时到齐，仍需开盘验证。</p></li></ul>'+
      '<div class="p2-links"><a href="journal.html#p6_p7_full_1221">查看历史复核</a><a href="journal.html#p6_p7_exec_1221">查看执行测试</a><a href="journal.html#p6_p7_ready_1222">查看盘前核查与下一步</a></div></details>'+
      '<details class="pv-rules" data-keep="p7-data"><summary>G4 如何采集五档和处理缺档</summary>'+
      '<p>新浪为主，腾讯备用，只用同一来源的完整双边五档。新买要求报价未满 4 秒，缺档只在原窗口重查。深市备用量按手换算后，每档保守扣 5 张估算容量。取整误差影响结论时跳过缩量判断。</p>'+
      '<p>11:24、11:28 和 11:29 核对股债报价。买单在途或持仓时，11:29 至午休前、13:00 至 14:30:20 独立采集，目标间隔约 1.5 秒。重复时刻只算一帧。</p>'+
      '<p>缩量判断需要午前至少 10 帧、最近 15 秒至少 3 帧。13:30 起的 R6 需要最近五分钟至少 50 帧，首尾缺口各不超过 12 秒，相邻间隔不超过 15 秒。原止损、止盈和 14:45 平仓独立保留。</p></details>'+
      '<div class="p2-links"><a href="journal.html#definition_p7_v1">完整策略说明</a><a href="journal.html#p6_p7_five_1221">五档研究日志</a><a href="#P6">P6 B 回测</a></div></section>'+
      '<section class="card pv-study p7-results"><h2>RC2 五档研究版 · 历史回测</h2>'+
      '<p class="banner warn">下表是五档研究版历史模拟。实盘缺数据时会跳过相应操作，以下数字不能代表受限版收益或实际成交。受限版尚无独立回测。</p>';
    if(!x)return html+(p7Study.failed?'<p role="alert">回测数据暂不可用或校验未通过。</p><button class="btn" data-retry-p7>重新读取</button>':'<p role="status">正在解密年度回测…</p>')+'</section>';
    if(p7Study.offline)html+=plainHint('当前查看的是缓存的历史研究。');
    html+='<p>每年以 50 万元空仓起步，跨年不复投。2026 年截至 11 月 6 日，未年化。压力成交采用更严格的成交等待和容量限制。</p>'+
      '<h3>净盈利合计与最深年度回撤</h3><table class="pv-table p7-years"><thead><tr><th scope="col">区间</th><th scope="col">普通成交</th><th scope="col">压力成交</th></tr></thead><tbody>'+
      p7Totals(x.annual,2024,'data-p7-recent')+p7Totals(x.annual,2020,'data-p7-all')+'</tbody></table>'+
      '<p class="pv-caption">净盈利逐年相加，回撤取区间内最大的单年日末回撤。</p>'+
      '<p class="banner warn" data-p7-drawdown>表中假设 D4 清仓分片慢慢卖。改按实盘一次报完的方式回放，2020 年起普通成交最大回撤为 45.64%，压力成交为 50.28%，表中数字偏低。</p>'+
      '<h3>逐年净盈利、收益率和最大回撤</h3>'+p7Table(x.annual,false)+
      '<p class="pv-caption">转债买卖判断只用五档，成交模拟仍参考历史逐笔。部分早期报价使用代理。原回测缺失的 G5 同行记录已另行补查。研究版本 '+esc(x.revision)+'。</p>';
    return html+'<details class="pv-rules" data-keep="p7-archive"><summary>历史对照 · RC1 逐笔研究版</summary>'+
      '<p>原 P7-X5 的 R3、R6 需要转债主动成交方向。两版采用相同年度本金和统计区间。</p>'+
      p7Table(p7Study.previous,true)+'<div class="p2-links"><a href="journal.html#p6_p7_x5_1221">原 X5 研究报告</a></div></details></section>';
  }

  function bindP7(){
    var retry=app.querySelector('[data-retry-p7]');
    if(retry)retry.addEventListener('click',function(){p7Study={};renderAfterUpdate();});
  }

  var p2Catalog={
    P7:{shortName:'五档组合',family:'实盘组合',formula:'P7 · F5-4 ＋ D4 ＋ G4 ＋ G5',rule:'四策略共享资金。查看实盘启用范围和五档研究版逐年回测。',rulesTitle:'P7 组合规则'},
    P6:{shortName:'B · 主仓保护与隔夜突破',family:'实盘组合',formula:'P5 ＋ F5-4-R17 ＋ D4-R4 ＋ G5-BDF',rule:'主仓分档补卖，低吸提前兑现，隔夜突破按闲钱分配。',rulesTitle:'P6 B 组合规则'},
    P5:{shortName:'分批建仓',family:'实盘组合',formula:'F5-4 ＋ D4 ＋ G4',rule:'主仓优先，D4 分批建仓，G4 使用已核实的闲置资金。',rulesTitle:'P5 组合规则'},
    P2:{shortName:'股票与转债共用账户',family:'实盘组合',formula:'F7-7 ＋ G4',rule:'F5-4 与 D4 优先，G4 使用已核实的闲置资金。',rulesTitle:'P2 组合规则'},
    G4:{shortName:'午前转债日内',family:'可转债日内',formula:'G1 选券 ＋ 两分钟过滤 ＋ 移动止损',rule:'随 P2、P4、P5、P6 B 或 P7 五档组合运行，共用账户闲置资金。',rulesTitle:'G4 交易规则'}
  };
  var webStudy={};
  function loadStudy(){
    var owner=webStudy, access=(state.snap||{}).live_status_access;
    if(owner.loading || owner.data || owner.failed || !access)return;
    owner.loading=true;
    abortableFetch('/api/trade/status?view=p2_study',12000,{credentials:'omit',redirect:'error',headers:{Authorization:'Basic '+btoa('site-reader:'+access)}})
      .then(function(res){if(!res.ok) throw new Error('status');return res.json();})
      .then(function(data){
        if(data.version!==1 || !Array.isArray(data.P2) || !Array.isArray(data.G4))throw new Error('study');
        owner.data=data;
      }).catch(function(){owner.failed=true;})
      .finally(function(){
        owner.loading=false;
        if(owner!==webStudy || state.phase!=='ready' || state.tab!=='strategies')return;
        if(state.detail==='P2' || state.detail==='G4')renderAfterUpdate();
      });
  }
  function comparisonPanel(id) {
    loadStudy();
    var rows=webStudy.data && webStudy.data[id], bond=id==='G4';
    var title='<section class="card p2-focus" data-p2-study><h2>历史回放 · '+(bond?'G4 对 G1':'P2 对 P1')+'</h2>';
    if(!rows)return title+(webStudy.failed?'<p>回放暂时不可用，实盘状态独立更新。</p><button class="btn" data-retry-study>重试回放</button>':
      plainHint(webStudy.loading?'正在读取已核对的回测汇总…':'此快照缺少只读权限。'))+'</section>';
    var last=bond?'2026-12-08':'2026-11-06', compare=bond?'G1':'P1';
    var metric=function(v){return bond?money(v):num(v,2)+'%';};
    function change(v){return (v>0?'+':'')+money(v)+' 元';}
    function group(arr){
      if(!arr.length)return '';
      return '<div class="scroll" role="region" aria-label="回测对照表" tabindex="0"><table class="tbl p2-study"><thead><tr><th>期间</th><th>'+compare+'</th><th>'+id+'</th><th>增量（元）</th></tr></thead><tbody>'+
        arr.map(function(r){
          var period=({'all':'全期','2024+':'2024 起','2025+':'2025 起'})[r.period]||r.period;
          return '<tr><th scope="row">'+esc(period)+'</th><td>'+esc(metric(r.base))+'<small>'+esc(metric(r.base_dd))+'</small></td>'+
            '<td>'+esc(metric(r.current))+'<small>'+esc(metric(r.current_dd))+'</small></td><td>'+esc(change(r.gain).replace(' 元',''))+'<small>'+esc(r.wins)+'/5 档改善</small></td></tr>';
        }).join('')+'</tbody></table></div>';
    }
    var newer=rows.find(function(r){return r.period==='2024+';});
    var html=title+plainHint('截至 '+last+' · 每组 30 万元 · 额外入场延迟 0、3、6、9、12 秒，五档等权。');
    if(newer)html+='<div class="p2-highlight"><span>2024 年起累计增量</span><strong>'+esc(change(newer.gain))+'</strong></div>';
    html+=plainHint(bond?'每日独立预算，不复投。上行为净收益，下行为按平仓损益统计的最大回撤，单位均为元。':'股票和转债共用资金。上行为区间收益，下行为按每日收盘权益计算的最大回撤。');
    html+=group(rows.filter(function(r){return !/^\d{4}$/.test(r.period);}).reverse());
    html+='<details data-keep="annual-'+id+'"><summary>2020 年以来逐年对照</summary>'+
      group(rows.filter(function(r){return /^\d{4}$/.test(r.period);}).reverse())+plainHint('逐年分别计算，2026 年为不完整年度。')+'</details>';
    return html+plainHint(bond?'2023 年净收益低于 G1。历史 L2 和实盘公开盘口存在差异，回撤未反映盘中全部浮亏。':'2023、2025 单年结果低于 P1。组合增量含股票仓位和复利差异，未纳入后加的五日最高板过滤。')+
      plainHint('来源为 12 月 13 日配对回放。选参使用过样本，结果不代表实际账户收益。')+'</section>';
  }
  function p2Detail(s,id) {
    var bond=id==='G4', def=p2Catalog[id];
    var lines=(((webStudy.data||{}).rules||{})[id] || []);
    if(!Array.isArray(lines) || !lines.length)lines=[def.rule];
    var rc2=bond?'<p class="p2-hint">本页展示 G4 基础规则和原专项回测。P7 五档版另加五档入场检查与分批退出，排除主动卖压条件。</p><div class="p2-links"><a href="#P7">P7 五档执行范围与回测</a></div>':'';
    return '<section class="card p2-focus"><h2>'+esc(def.rulesTitle)+'</h2><b>'+esc(def.formula)+'</b>'+rc2+'<ol class="p2-rules">'+lines.map(function(v){return '<li>'+esc(v)+'</li>';}).join('')+
      '</ol><div class="p2-links"><a href="#live">查看实盘</a><a href="#'+(bond?'P2':'G4')+'">'+(bond?'P2 组合':'G4 转债')+'</a><a href="#'+(bond?'G1':'P1')+'">原版 '+(bond?'G1':'P1')+'</a></div></section>'+comparisonPanel(id);
  }

  function isP1(detail) {
    return String((detail || {}).portfolio || '').toLowerCase() === 'p1';
  }
  function g1Receipt(t) {
    var g = (t.detail || {}).g1 || {};
    var states = {waiting:'等待入场', pending:'委托待核对', open:'持仓中', review:'需人工核对', done:'已结束', skipped:'已跳过'};
    var day = /^\d{4}-\d{2}-\d{2}$/.test(g.day || '') ? g.day : '';
    if (!day) return {text:'暂无当日回执', record:null};
    var prior = day !== bjToday();
    var label = Object.prototype.hasOwnProperty.call(states, g.status) ? states[g.status] : '状态待核对';
    return {text:(prior ? '历史回执 · ' : '') + day + ' · ' + label, record:g};
  }
  function g1Live(t) {
    var receipt = g1Receipt(t), g = receipt.record;
    var html = '<h3 class="sub">G1 转债腿<small>闲置资金自动运行</small></h3><p><b>' + esc(receipt.text) + '</b></p>';
    if (g) {
      var fields = [];
      if (g.code) fields.push(['转债代码', g.code]);
      if (g.status === 'pending') {
        fields.push(['委托方向', {buy:'买入', sell:'卖出'}[g.side] || '待核对']);
        if (isNum(g.order_qty)) fields.push(['委托数量', g.order_qty + ' 张']);
        if (isNum(g.price)) fields.push(['委托限价', g.price.toFixed(3) + ' 元']);
        if (g.cancel_requested) fields.push(['撤单回执', '已申请，待确认']);
      }
      if (isNum(g.qty)) fields.push(['上次确认持仓', g.qty + ' 张']);
      if (g.qty > 0) {
        [['entry','持仓成本'],['stop','止损价'],['tp','止盈价']].forEach(function(pair){
          if (isNum(g[pair[0]])) fields.push([pair[1], g[pair[0]].toFixed(3) + ' 元']);
        });
      }
      if (fields.length) html += '<div class="kv">' + fields.map(function(pair){
        return '<span>' + esc(pair[0]) + '</span><b>' + esc(String(pair[1])) + '</b>';
      }).join('') + '</div>';
      if (g.note) html += '<p class="small">' + esc(g.note) + '</p>';
    }
    var funding = formulaEntries(state.snap)['闲置资金'];
    if (funding) html += '<p class="small muted">' + esc(funding) + '</p>';
    html += '<p class="small muted">账户可用现金见下方资金栏，G1 单独可用额度暂无回传。</p>';
    return html + portfolioLinks(state.snap, ['P1','G1']);
  }
  function portfolioLinks(s, ids) {
    var defs = catalogRecords(s);
    return ids.filter(function(id){return defs[id];}).map(function(id){
      return '<a class="btn" href="#' + encodeURIComponent(id) + '">' + esc(id) + ' 规则与回测</a>';
    }).join(' ');
  }
  function brokerTime(t) {
    var age = ((t.detail || {}).funds || {}).snapshot_age, base = Date.parse(t.last_run);
    return isNum(age) && age >= 0 && Number.isFinite(base) ? dt(new Date(base - age * 1000).toISOString()) : '未回报';
  }
  function clockLine(t) {
    return '<p class="small muted">北京时间 · 页面读取 ' + esc(dt(liveTrade.receivedAt)) +
      ' · 程序心跳 ' + esc(dt(t.last_run)) + ' · 券商快照约 ' + esc(brokerTime(t)) + '</p>';
  }
  function scheduleCard(t) {
    var d = t.detail || {}, plan = d.plan || {}, day = (t.f5 || {}).day || String(t.last_run || '').slice(0,10);
    if (!day || !Array.isArray(plan.rows)) return '<p class="empty">交易日计划待回报。</p>';
    var g = d.g1 || {}, same = g.day === day, rows = plan.rows.map(function(r){return Object.assign({},r);});
    if (hasBondPanel(d)) {
      if (['P5','P6 B','P7-RC1','P7-RC2','P7'].includes(portfolioName(d)))correctDipSchedule(rows,d);
      addG5Schedule(rows,t);
      addBondSchedule(rows,t);
      return p2Schedule(t,rows,day);
    }
    if (isP1(d)) {
      var entry = same && (g.status === 'skipped' ? 'skipped' : ['open','done'].includes(g.status) ? 'done' :
        ['pending','review'].includes(g.status) ? 'review' : 'todo');
      var exit = same && (g.status === 'done' ? 'done' : g.status === 'skipped' ? 'skipped' : g.status === 'review' ? 'review' : 'todo');
      rows.push({at:'11:29',label:'G1 闲置资金选券',state:entry || 'todo',note:same ? g.note : ''},
                {at:'14:30',label:'G1 日内退出检查',state:exit || 'todo',note:''});
    }
    rows.sort(function(a,b){return a.at.localeCompare(b.at);});
    var today = bjToday(), now = hm(bjMin()), next = '';
    var labels = {done:'已处理', skipped:'已跳过', review:'待核对', todo:'待执行', next:'下一项'};
    var table = rows.map(function(r){
      var status = r.state;
      if (status === 'todo' || status === 'next') {
        if (day < today || (day === today && r.at < now)) status = 'review';
        else if (!next) {status = 'next'; next = r.at + ' ' + r.label;}
      }
      return '<tr><td>'+esc(r.at)+'</td><td>'+esc(r.label)+'</td><td>'+esc(labels[status] || '未知')+'</td><td>'+esc(r.note || '')+'</td></tr>';
    }).join('');
    return '<section class="card"><h2>交易日程<small>'+esc(day)+'</small></h2><p>'+
      esc(next ? '下一项 '+next : '当日计划时点已过')+'</p><div class="scroll"><table class="tbl"><thead><tr><th>时间</th><th>任务</th><th>回执</th><th>说明</th></tr></thead><tbody>'+
      table+'</tbody></table></div></section>';
  }
  function coverageCard(t) {
    var rows = Array.isArray(t.denominator_receipts)?t.denominator_receipts.filter(Boolean):[];
    var detail = t.detail || {}, inventory = detail.f5_1_denom;
    var html = rows.slice(-2).map(function(r){
      var missing = Array.isArray(r.missing) ? r.missing : [];
      var sources = Object.entries(r.sources || {}).map(function(pair){return pair[0]+' '+pair[1];}).join('，');
      return '<details data-keep="coverage-'+esc(r.day)+'"><summary id="receipt-'+esc(r.day)+'">'+esc(r.day)+' 候选及持仓 <b>'+esc(r.verified)+'/'+esc(r.expected)+'</b></summary><p>验收 '+esc(dt(r.checked_at))+
        ' · 缺件 '+esc(missing.length ? missing.join('、') : '0 只')+'</p><p>样本日来源 · '+esc(sources || '未记录')+'</p></details>';
    }).join('');
    if (inventory) html += '<details><summary>当前目录库存</summary><p>共 '+esc(inventory.files)+' 份，当日 '+esc(inventory.ok_today)+' 份，后续交易日 '+esc(inventory.future)+' 份，历史 '+esc(inventory.stale)+' 份。</p></details>';
    return '<section class="card"><h2>量比分母验收</h2>'+(rows.length ? '' : '<p>暂无按日验收回执。</p>')+html+'</section>';
  }
  function contractCard(t, onlyOpen) {
    var d=t.detail || {}, all=d.orders, fills=Array.isArray(d.fills)?d.fills.filter(Boolean):[];
    var awaiting=t.pending || (hasBondPanel(d) && ['pending','review'].includes(currentBond(t).status));
    var terminal=['filled','cancelled','canceled','rejected','expired'];
    function incomplete(o){return !terminal.includes(o.status);}
    var states={working:'已报',submitted:'已报',partial:'部分成交',filled:'全部成交',cancelled:'已撤',canceled:'已撤',rejected:'废单',expired:'已过期'};
    var rows = (Array.isArray(all)?all:[]).filter(Boolean).sort(function(a,b){return Number(incomplete(b))-Number(incomplete(a));});
    var count=rows.filter(incomplete).length;
    if(onlyOpen) rows=rows.filter(incomplete);
    var html=rows.map(function(o){
      var id=String(o.htbh || o.id || ''), day=o.date, q=o.quantity, f=o.filled;
      var left=isNum(q) && isNum(f) && q>=f && f>=0 ? q-f : null;
      var conflict=o.htbh && o.id && String(o.htbh)!==String(o.id);
      var stable=encodeURIComponent([day,id,o.code,o.side].join('-'));
      var matches=fills.filter(function(x){
        return !conflict && id && day && x.date===day && String(x.htbh || '')===id &&
          o.code && x.code===o.code && (!x.side || !o.side || x.side===o.side);
      });
      var late=incomplete(o) && day && (day<bjToday() || (day===bjToday() && bjMin()>=900));
      var body='<p>合同 '+esc(id || '待回报')+' · '+esc(day || '日期待回报')+
        ' · 委托价 '+esc(o.price == null ? '—' : o.price)+' · 券商快照约 '+esc(brokerTime(t))+'</p>';
      body+=matches.length ? '<ul>'+matches.map(function(x){return '<li>'+esc(x.time || '时间待回报')+' · '+esc(x.quantity)+' × '+esc(x.price)+'</li>';}).join('')+'</ul>' : '<p>本次快照没有匹配到该合同的分笔成交。</p>';
      return '<details data-keep="contract-'+stable+'"><summary id="contract-'+stable+'"><b>'+esc(o.name || o.code)+' '+esc(({buy:'买',sell:'卖',repo:'逆回购'})[o.side] || o.side || '')+'</b> · '+
        esc(states[o.status] || o.status_text || '未知')+(late?' · 终态待核对':'')+'<br>委托 '+esc(q == null ? '—' : q)+' · 已成 '+esc(f == null ? '—' : f)+(incomplete(o)?' · 剩余 ':' · 未成 ')+esc(left == null ? '—' : left)+'</summary>'+body+'</details>';
    }).join('');
    return '<section class="card"><h2>'+(onlyOpen?'未完成合同':'按合同核对委托')+'<small>'+(!Array.isArray(all)?'未回报':!count && awaiting?'待核对':count+' 笔待终态')+'</small></h2>'+
      (html || '<p>'+(!Array.isArray(all)?'券商委托明细待回报。':awaiting?'程序仍有待核对记录，等待券商快照。':onlyOpen?'本次快照没有未完成合同。':'本次快照无委托记录。')+'</p>')+'</section>';
  }
  var todayMode='live';
  function homeStatus(){
    var strip=liveStrip(), t=liveTrade.data;
    if (!t || liveTrade.error || todayMode!=='live') return strip;
    if(hasBondPanel(t.detail))return p2Summary(t)+contractCard(t,true)+breakoutPanel(t)+p2Bond(t)+repeatPanel(t)+scheduleCard(t)+coverageCard(t);
    return strip+clockLine(t)+contractCard(t,true)+scheduleCard(t)+coverageCard(t);
  }

  function liveStrip() {
    if (!liveTrade.loaded) { fetchLiveTrade().then(updateLiveRegion); return '<p class="small muted">正在读取实盘状态…</p>'; }
    var t = liveTrade.data || {};
    if (liveTrade.error) return '<section class="card tight"><div class="banner warn small">实盘状态取不到：' + esc(liveTrade.error) + '</div><button class="btn" id="live-refresh">重试状态查询</button></section>';
    var modeTxt = { stopped: '已停止', observe: '观察模式', live: '实盘模式', handoff: '等待人工确认' };
    var chip = t.running ? '● 实盘运行中' : '○ 实盘未运行';
    var txt = (t.step || '') + (t.position ? '｜持仓 ' + (t.position.name || t.position.code) + '×' + t.position.quantity : '');
    if (isP1(t.detail)) {
      chip = 'P1 · ' + chip;
      txt += (txt ? '｜' : '') + 'G1 ' + g1Receipt(t).text;
    }
    if (t.running && isNum(t.heartbeat_age_seconds) && t.heartbeat_age_seconds > 300) chip = (isP1(t.detail) ? 'P1 · ' : '') + '心跳待确认';
    return '<section class="card tight"><div class="banner ' + (t.running && !(t.heartbeat_age_seconds > 300) ? 'ok' : 'warn') + ' small"><b>' + chip + '</b> — ' +
      esc(modeTxt[t.mode] || t.mode || '') + (txt ? '｜' + esc(txt) : '') + '</div></section>';
  }

  var strategyView=ls(true,'niuniu.strategyView')==='returns'?'returns':'family';
  function nextSummary(s,mode,items,now) {
    var next=mode==='stale'?null:items.find(function(x){return mode==='ahead' || x.m>now;});
    var label=mode==='stale'?'计划已过期':mode==='ahead'?'下个交易日':now<570?'开盘前':now<690?'上午交易时段':now<780?'午间休市':now<900?'下午交易时段':'收盘后';
    return '<section class="card tight next-step"><b>'+esc(label)+'</b> · '+(next?'下一项 '+esc(next.t)+' '+next.title:(mode==='stale'?'等待新计划':'当日计划已列完'))+
      '<div class="small muted">计划 '+esc(s.plan_day)+' · 行情截至 '+esc(s.data_date)+'</div></section>';
  }
  function lossPeriod(series,dates) {
    if(!Array.isArray(series)||!series.length||series.length!==dates.length)return null;
    var high=1,peak=-1,worst=0,start=-1,low=-1,level=1;
    for(var i=0;i<series.length;i++){
      var x=series[i];if(!isNum(x)||x<=0)return null;
      if(x>=high){high=x;peak=i;}
      var depth=1-x/high;if(depth>worst){worst=depth;start=peak;low=i;level=high;}
    }
    if(low<0)return '期间未出现回撤';
    var end=low+1;while(end<series.length && series[end]<level)end++;
    return '回撤 '+pct(worst,2)+' · 高点 '+(start<0?'期初':dates[start])+' → 谷底 '+dates[low]+' → '+(end===series.length?'截至期末未恢复':'恢复 '+dates[end]);
  }
  function losses(own,peer,dates){
    var a=lossPeriod(own.equity,dates),b=lossPeriod(peer.equity,dates);
    if(!a||!b)return '';
    return '<details class="loss-period"><summary>比较最大回撤发生时间</summary><p><b>'+esc(own.label)+'</b><br>'+esc(a)+'</p><p><b>'+esc(peer.label)+'</b><br>'+esc(b)+'</p></details>';
  }
  function sectionPicker() {
    var main=app.querySelector('main');if(!main || main.querySelector('.section-picker'))return;
    if(state.tab==='strategies' && (!state.detail || state.detail==='f-catalog'))return;
    var heads=Array.from(main.querySelectorAll('h2')).filter(function(h){return !h.closest('details');});
    if(heads.length<4)return;
    var label=document.createElement('label'),sel=document.createElement('select');
    sel.id='panel-jump';label.className='section-picker small';label.appendChild(document.createTextNode('跳到本页 '));label.appendChild(sel);
    sel.add(new Option('选择内容',''));
    heads.forEach(function(h,i){var title=h.firstChild && h.firstChild.textContent.trim();if(title)sel.add(new Option(title,String(i)));});
    sel.onchange=function(){if(sel.value==='')return;var h=heads[Number(sel.value)];sel.value='';h.setAttribute('tabindex','-1');h.focus({preventScroll:true});h.scrollIntoView({block:'start'});};
    if(state.tab==='strategies' && main.querySelector('[data-detail-overview]')){
      var links=document.createElement('div');links.className='section-shortcuts';
      [['成交','[data-recent-trades], [data-trades-pending]'],['收益来源','[data-return-sources]'],['收益对比','[data-annual-card]'],['规则','.formula-card']].forEach(function(pair){
        var target=main.querySelector(pair[1]);if(!target)return;
        var button=document.createElement('button');button.className='btn';button.type='button';button.textContent=pair[0];
        button.addEventListener('click',function(){var section=main.querySelector(pair[1]);if(section){var heading=section.querySelector('h2')||section;heading.tabIndex=-1;heading.focus({preventScroll:true});heading.scrollIntoView({block:'start'});}});
        links.appendChild(button);
      });
      var summary=main.querySelector('[data-detail-overview]');summary.insertAdjacentElement('afterend',links);
      links.appendChild(label);return;
    }
    var board=main.querySelector('.pv-board');
    if(board)board.insertAdjacentElement('afterend',label);
    else main.insertBefore(label,main.firstChild);
  }

  function viewToday(s) {
    var switcher='<section class="card tight"><div class="btn-row" aria-label="计划类型">'+
      [['live','实盘计划'],['research','研究计划']].map(function(x){return '<button class="btn" data-home-mode="'+x[0]+'" aria-pressed="'+(todayMode===x[0])+'">'+x[1]+'</button>';}).join('')+'</div></section>';
    if(todayMode==='live') return switcher+'<div data-live-region>'+homeStatus()+'</div>';
    var d = fDef(s), day = s.plan_day, today = bjToday(), now = bjMin();
    var mode = day === today ? 'today' : day > today ? 'ahead' : 'stale';
    var html = switcher + '<section class="hero"><div class="hero-day"><span class="hero-k">' + (mode === 'today' ? '今天' : mode === 'ahead' ? '下一个交易日' : '计划日') + '</span>' +
      '<b class="num">' + esc(md(day)) + '</b><span>' + esc(wd(day)) + '</span></div>' + fSwitch(s) + '</section>';
    if(followed.size){
      var favorites=strategyDirectory(s).filter(function(x){return followed.has(x.id);});
      if(favorites.length)html+='<details class="card"><summary>关注的策略 · '+favorites.length+'</summary><div class="btn-row">'+favorites.map(function(x){return '<button class="btn" data-open="'+esc(x.page)+'">'+esc(x.name)+'</button>';}).join('')+'</div></details>';
    }
    if (d && d.kind === 'combined') {
      return html + '<p class="small muted">计划 '+esc(s.plan_day)+' · 行情截至 '+esc(s.data_date)+'</p>' + (d.research_account && d.id !== 'F8' ? comboGate(s) : '') + '<section class="card"><h2>' + esc(d.name) + '</h2><p>' + esc(d.rule) +
        '</p><button class="link" data-open="' + esc(d.id) + '">查看规则和回测</button></section>';
    }

    var items = todayItems(s, d), k = -1;
    if (mode === 'today') items.forEach(function (x, i) { if (now >= x.m) k = i; });
    html += nextSummary(s,mode,items,now)+allocBar(s,d);
    html += '<ol class="tl">';
    if (k < 0) html += nowLine(mode, now);
    items.forEach(function (x, i) {
      var cls = mode !== 'today' ? 'is-next' : i < k ? 'is-past' : i === k ? 'is-now' : 'is-next';
      html += '<li class="tl-i ' + cls + (x.act ? ' is-act' : '') + ' t-' + x.tone + '"><time class="num">' + esc(x.t) + '</time><div class="tl-b"><b>' + x.title + '</b>' +
        (x.body ? '<div class="tl-d">' + x.body + '</div>' : '') + '</div></li>';
      if (i === k) html += nowLine(mode, now);
    });
    html += '</ol>';
    var rb = s.f && !s.f.error ? s.f.rebalance : null;
    html += '<p class="small muted foot">' + (rb && !rb.on_plan_day && d && !isFilt(d) ? '下次调仓 ' + esc(md(rb.next)) + '（' + esc(wd(rb.next)) + '），两份调回 ' + pct(d.w_e6, 0) + ' : ' + pct(d.w_d4, 0) + '。' : '') +
      '只提醒，不下单；金额按电脑上填的账户总资产算。' + (d ? ' <button class="link" data-open="' + esc(d.id) + '">' + esc(d.id) + ' 的规则和回测</button>' : '') + '</p>';
    return html;
  }

  // ------------------------------------------------------------------ 「策略」：列表 + 详情
  var KIND_DESC = { fusion: 'A、C、B 三层恐慌合一，共用一笔钱', fusion1: 'D 换成离 60 日高点回撤最深的优先', fusion2: 'D1 加近高点过滤', fusion3: 'D2 改成 C 层优先',
                    fusion4: 'D3 加 B 层行业黑名单', market: '全市场恐慌时买跌破布林下轨后收复的', industry: '某个行业恐慌时买这个行业里的' };
  function sRow(id, title, sub, right, right2) {
    return '<button class="row" data-open="' + esc(id) + '"><span class="r-t"><b>' + title + '</b>' + (sub ? '<span>' + sub + '</span>' : '') + '</span>' +
      '<span class="r-v">' + (right || '') + (right2 ? '<span>' + right2 + '</span>' : '') + '</span><span class="chev" aria-hidden="true">›</span></button>';
  }
  function sGroup(title, rows, empty) {
    return '<section class="group">' + (title ? '<h2>' + esc(title) + '</h2>' : '') + '<div class="list">' + (rows.length ? rows.join('') : '<p class="empty pad">' + esc(empty || '') + '</p>') + '</div></section>';
  }
  function historyRows(rows) {
    return '<div class="scroll"><table class="tbl"><thead><tr><th>账户</th><th class="n">年化</th><th class="n">最大回撤</th><th class="n">F5-4 成交信号</th></tr></thead><tbody>' +
      rows.map(function (r) {return '<tr><td>' + esc(r.label) + '</td><td class="n">' + pct(r.cagr, 2) + '</td><td class="n">' +
        pct(Math.abs(r.mdd), 2) + '</td><td class="n">' + esc(r.f54_filled) + '</td></tr>';}).join('') + '</tbody></table></div>';
  }
  function comboGate(s) {
    var g = (s.climax_combinations || {}).gate;
    if (!g) return '';
    var text = !g.phase ? '阶段未知，缺少有效门控记录。' : g.blocked ? '跳过当日 F5-4 新买点。' : '当日仍按原条件检查 F5-4 买点。';
    return '<section class="card"><h2>计划日门控<small>' + esc(g.plan) + '</small></h2><p>' +
      esc(g.asof) + ' 收盘阶段为' + esc(g.phase || '未知') + '。' + text + '</p></section>';
  }

  function comboComparisons(s, id) {
    var d = s.climax_combinations.strategies[id], model = d.opening_model;
    if (id === 'F7' || id === 'F8') {
      if (!d.v17_account) return '';
      return '<section class="card"><details><summary>查看回测对照</summary>' + historyRows(d.v17_account.rows) + '</details></section>';
    }
    var displayRows = model ? model.rows : d.rows;
    if (id === 'F7-1') displayRows = displayRows.map(function (r) {
      var label = r.label === '高潮过滤' ? (d.v17_account ? '原盘口账户 · 启用高潮过滤' : 'F7-1 正式账户 · 启用高潮过滤') :
        r.label === '原版' ? '同引擎对照 · 关闭高潮过滤' : r.label;
      return Object.assign({}, r, {label:label});
    });
    var body = historyRows(displayRows);
    if (model) {
      var bounds = model.primary.ci95_cagr_difference;
      body += '<p>全期年化差的 95% 区间为 ' + num(100*bounds[0],2) + ' 至 ' + num(100*bounds[1],2) +
        ' 个百分点，单侧检验 p = ' + num(model.primary.p,4) + '。</p>' +
        '<h3 class="sub">同窗成交假设对照</h3><p>' + esc(d.first) + ' 至 ' + esc(d.last) + ' · ' + esc(d.days) + ' 个交易日</p>' +
        historyRows(model.overlap) +
        '<p>盘口回放账户有 ' + esc(d.execution_counts.opening_requests) + ' 次开盘卖单，其中 ' + esc(d.execution_counts.opening_fills) +
        ' 次按盘口取得回款。与同期留现金相比，单侧检验 p = ' + num(d.primary_test.p,4) + '。</p><h3 class="sub">盘口回放账户</h3>' + historyRows(d.rows) +
        chart(d.curve.nav, d.curve.dates, {base:1, log:true, label:'盘口回放净值', fmt:xmult}) +
        '<p>' + esc(d.signal_timing_note) + '</p><p>' + esc(d.order_difference_note) + '</p>';
      if (d.annual) body += '<h3 class="sub">盘口回放分年收益</h3><div class="scroll"><table class="tbl"><thead><tr><th>期间</th><th>全额</th><th>25%</th><th>留现金</th></tr></thead><tbody>' +
        d.annual.map(function (r) { return '<tr><td>' + esc(r.period) + '</td><td>' + pct(r.full,2) + '</td><td>' + pct(r.quarter,2) + '</td><td>' + pct(r.cash,2) + '</td></tr>'; }).join('') + '</tbody></table></div>';
      if (d.short_history) {
        var old = d.short_history;
        body += '<details><summary>原 ' + esc(old.days) + ' 日独立回测</summary><p>' + esc(old.first) + ' 至 ' + esc(old.last) + '</p>' +
          historyRows(old.rows) + chart(old.curve.nav, old.curve.dates, {base:1, log:true, label:'原短窗净值', fmt:xmult}) + '</details>';
      }
    }
    if (d.v17_account) {
      var current = d.v17_account;
      body = historyRows(current.rows) + '<details><summary>历史盘口容量回测</summary>' + body + '</details>';
    }
    return '<section class="card"><details><summary>查看回测对照</summary>' + body + '</details></section>';
  }

  function officialBasis(id, s) {
    if (id === 'F5-4') return 'v17 全区间';
    if (id === 'F7' || id === 'F8') {
      var legacy = s && fDef(s, id);
      return (legacy && legacy.backtest && legacy.backtest.model) || '盘口容量限制 · D4 按规则买回';
    }
    if (id === 'F7-1' || id === 'F8-1') {
      var own = s && fDef(s, id);
      return (own && own.backtest && own.backtest.model) || '盘口容量限制 · 主买点过滤高潮';
    }
    return '';
  }

  function cashComparison(s, id) {
    var c = s.v17_shared_cash;
    var own = id && fDef(s, id), b = own && own.backtest, t = b && b.total;
    var note = t ? '<p class="small"><b>' + esc(id) + ' 正式回测 · 扣费年化 ' + pct(t.cagr,2) + '</b><br>' + esc(officialBasis(id, s)) + ' · ' +
      esc(b.first) + ' 至 ' + esc(b.last) +
      (isNum(t.f54_filled) ? ' · 主买点成交 ' + esc(t.f54_filled) + ' 次' : '') + '</p>' : '';
    if (!c || c.format !== 'v17-shared-cash-v1') return note ? '<section class="card">' + note + '</section>' : '';
    var accounts = c.rows, last = c.last, lastYear = Number(last.slice(0, 4));
    var researchTitle = '独立研究 · F5-4 v17 闲钱对照';
    var heading = id ? note + '<details><summary>' + researchTitle + '（未加高潮过滤）</summary>' :
      '<h2>' + researchTitle + '</h2>';
    var summary = accounts.map(function (r) {
      return '<tr><td>' + esc(r.label) + '</td><td class="n"><b>' + pct(r.cagr,2) + '</b></td><td class="n">' +
        pct(Math.abs(r.mdd),2) + '</td><td class="n">' + pct(r.invested,2) + '</td></tr>';
    }).join('');
    var years = accounts[0].years.map(function (r,i) {
      var values = accounts.map(function (a) { return a.years[i].f; });
      var partial = r.year === lastYear && last.slice(5,7) !== '12';
      return '<tr><td>' + esc(r.year) + (partial ? '<span class="nm">至 ' + esc(last.slice(5)) + '</span>' : '') + '</td>' +
        values.map(function (v) { return '<td class="n">' + pct(v,2) + '</td>'; }).join('') +
        '<td class="n">' + pct(values[1]-values[0],2,true).replace('%','') + '</td><td class="n">' +
        pct(values[2]-values[1],2,true).replace('%','') + '</td></tr>';
    }).reverse().join('');
    return '<section class="card" data-cash-comparison>' + heading +
      '<p class="small">' + esc(c.first) + ' 至 ' + esc(last) + ' · 各以 ' + esc(c.capital / 10000) +
      ' 万元空仓起跑 · 三组均未加高潮过滤，主买点各成交 ' + esc(accounts[0].main_buys) + ' 次。</p>' +
      '<div class="scroll"><table class="tbl"><thead><tr><th>研究账户</th><th class="n">扣费年化</th><th class="n">最大回撤</th><th class="n">日均仓位</th></tr></thead><tbody>' +
      summary + '</tbody></table></div><details><summary>逐年收益与增量</summary><div class="scroll"><table class="tbl"><thead><tr><th>年份</th><th>纯 F5-4</th><th>加 D4</th><th>再加 ETF</th><th>D4 增量¹</th><th>ETF 增量¹</th></tr></thead><tbody>' +
      years + '</tbody></table></div><p class="small muted">¹ 增量按相邻两组年度收益相减，单位为百分点。末年列截至回测日的区间收益。</p></details>' +
      '<p class="small muted">D4 只接新信号，ETF 按需在 09:30 全额卖出。主腿沿用 v17 小单成交假设，三组各有 ' +
      esc(accounts.map(function (r) { return r.oversized; }).join('、')) + ' 笔买单超过当时的单笔数量上限。</p>' + (id ? '</details>' : '') + '</section>';
  }

  function catalogRecords(s) {
    return Object.assign({},p2Catalog,(s.f_catalog || {}).strategies || {});
  }
  function accountLabel(s, id, fallback) {
    var catalog = s.f_catalog || {}, strategy = catalogRecords(s)[id];
    if (strategy && strategy.shortName) return id + ' · ' + strategy.shortName;
    return (catalog.accountLabels || {})[id] || fallback || id;
  }
  function researchRows(s) {
    return Object.assign({}, (s.site_comparison || {}).rows || {}, (s.f_catalog || {}).accounts || {});
  }
  // Definitions in the encrypted catalog are shared by the dictionary and inline explanations.
  function formulaEntries(s) {
    var entries=Object.create(null), defs=catalogRecords(s);
    Object.keys(defs).forEach(function(k){entries[k]=defs[k].rule;});
    ((s.f_catalog||{}).conditions||[]).forEach(function(item){entries[item.name]=item.definition;});
    entries.E6='连板接力策略。';entries.D4='抄底策略，组合按规则分配可用资金。';
    return entries;
  }
  function formulaTokens(formula, entries) {
    var labels=Object.keys(entries).sort(function(a,b){return b.length-a.length;}), html='', i=0;
    while(i<formula.length){
      var label=labels.find(function(k){return formula.startsWith(k,i);});
      if(label){
        html+='<button type="button" class="formula-token" data-condition="'+esc(label)+'" aria-controls="inline-condition" aria-expanded="false">'+esc(label)+'</button>';
        i+=label.length;
      }else{html+=esc(formula[i++]);}
    }
    return html;
  }
  function formulaCard(s,id) {
    var def=catalogRecords(s)[id];
    if(!def)return '';
    return '<section class="card formula-card"><h2>'+esc(accountLabel(s,id))+'</h2><p class="formula">'+formulaTokens(def.formula||'',formulaEntries(s))+'</p>'+
      '<div id="inline-condition" class="inline-condition" hidden><strong></strong><p></p><div data-inline-source></div><button type="button" class="link" data-close-condition>收起解释</button></div>'+
      '<p>'+esc(def.rule)+'</p><button class="btn" data-open="f-catalog">全部条件代号</button></section>';
  }
  function skippedTrades(s) {
    var audit=(s.f_catalog||{}).skippedF73;
    if(!audit || !audit.trades || !audit.trades.length)return '';
    var ordered=audit.trades.slice().sort(function(a,b){return a.net-b.net;});
    var worst=ordered[0], best=ordered[ordered.length-1];
    function field(title,value){
      return '<div><dt>'+esc(title)+'</dt><dd>'+esc(value)+'</dd></div>';
    }
    function evidence(r){
      return '<dl class="skip-evidence">'+field('昨日板高',r.streak+' 板')+
        field('竞价开幅',pct(r.gap,2))+field('开盘 / 涨停价',r.open.toFixed(2)+' / '+r.limit.toFixed(2)+' 元')+
        field('滚动市盈率',r.pe.toFixed(2)+'（'+r.peDay+'）')+
        field('异动公告日期',r.announcements.join('、'))+'</dl>';
    }
    function trade(r,label){
      return '<details class="skip-trade"><summary><span><small>'+esc(label||r.day)+'</small><strong>'+esc(r.name?r.name+' · '+r.code:r.code)+'</strong></span><b>'+pctc(r.net,2)+'</b></summary>'+
        evidence(r)+'<p class="small">原主仓模拟买入 '+esc(r.day)+' '+esc(r.buyTime)+'，'+esc(r.buy.toFixed(2))+' 元；卖出 '+esc(r.exit)+' '+esc(r.sellTime)+'，'+esc(r.sell.toFixed(2))+' 元。</p>'+
        '<p class="small">模拟占款 '+esc(r.heldSessions)+' 个交易日（含买卖日）。</p></details>';
    }
    var rest=ordered.filter(function(r){return r!==best && r!==worst;}).sort(function(a,b){return a.day.localeCompare(b.day);});
    var winners=ordered.filter(function(r){return r.net>0;}).length,losers=ordered.filter(function(r){return r.net<0;}).length;
    return '<section class="card" id="f73-skips"><h2>跳过交易明细<small>'+ordered.length+' 笔</small></h2>'+
      '<p class="small muted">按原主仓单笔扣费收益计算，跳过 '+losers+' 笔亏损，也错过 '+winners+' 笔盈利。</p>'+
      trade(worst,'避开的最大亏损')+trade(best,'错过的最大盈利')+
      '<details class="skip-rest"><summary>其余 '+rest.length+' 笔 · 按买入日期查看</summary>'+rest.map(function(r){return trade(r,'');}).join('')+'</details>'+
      (audit.case && audit.case.day>s.site_comparison.last ? '<details><summary>窗后案例 · 广百股份</summary>'+evidence(audit.case)+'</details>' : '')+'</section>';
  }

  var impactMode='filter';
  function impactCard(s) {
    var rows=researchRows(s), own=rows['F7-3'], peers={filter:rows.f73_base,d4:rows.f73_pure};
    if(!own || !peers.filter) return '';
    var mode=peers[impactMode]?impactMode:'filter',peer=peers[mode];
    function line(label,from,to,isDrawdown) {
      var diff=to-from;
      var word=isDrawdown?(diff<0?'收窄':'扩大'):(diff<0?'减少':'增加');
      return '<tr><th scope="row">'+label+'</th><td>'+pct(Math.abs(from),2)+'</td><td><b>'+pct(Math.abs(to),2)+'</b></td><td>'+word+' '+(100*Math.abs(diff)).toFixed(2)+'</td></tr>';
    }
    return '<section class="card impact-card"><h2>F7-3 · 改动的影响<small>历史回测</small></h2>'+
      '<div class="impact-switch" role="group" aria-label="选择单项改动">'+Object.keys(peers).filter(function(k){return peers[k];}).map(function(k){
        return '<button type="button" data-impact="'+k+'" aria-pressed="'+(mode===k)+'">'+(k==='filter'?'看过滤的影响':'看 D4 的贡献')+'</button>';}).join('')+'</div>'+
      '<p class="small">'+(mode==='filter'?'从 F5-4＋D4只接新出发，加亏损异动过滤与模拟占款。':'从 F5-4＋亏损异动跳过占款出发，加入只接新信号的闲钱 D4。')+'</p>'+
      '<table class="impact-table"><thead><tr><th>指标</th><th>对照</th><th>F7-3</th><th>差值（百分点）</th></tr></thead><tbody>'+
      line('扣费年化',peer.cagr,own.cagr,false)+line('最大回撤',Math.abs(peer.mdd),Math.abs(own.mdd),true)+'</tbody></table>'+
      '<p class="small muted">'+esc(s.site_comparison.first)+' 至 '+esc(s.site_comparison.last)+'</p></section>';
  }

  function returnSourceData(s) {
    var data=(s.f_catalog||{}).returnSources, window=s.site_comparison;
    return data && window && data.first===window.first && data.last===window.last ? data : null;
  }
  function conditionSource(s,name) {
    var data=returnSourceData(s), item=data && data.conditions[name];
    if (!item) {
      var definition=((s.f_catalog||{}).conditions||[]).find(function(c){return c.name===name;});
      if(definition && definition.evidence)return '<p class="small"><b>历史检验</b> '+esc(definition.evidence)+'</p>';
    }
    if (!item) return '<p class="small muted">此条件的收益来源对照待发布。</p>';
    var nested=name==='亏损异动'?['昨连板≥3','开≥7%','开低于涨停','滚动PE负','近3交易日异动公告'].map(function(k){
      return '<details><summary>'+esc(k)+' 的单项对照</summary>'+conditionSource(s,k)+'</details>';
    }).join(''):'';
    return '<div class="condition-source" data-condition-source><b>收益来源</b><p>'+esc(item.note)+'</p>'+
      item.evidence.map(function(line){return '<p>'+esc(line)+'</p>';}).join('')+'<p class="small muted">同窗对照 '+esc(data.first)+' 至 '+esc(data.last)+'。另列区间的试验见其日期。各项年化差无法相加。</p>'+nested+'</div>';
  }
  function returnSourceCard(s,id) {
    if(id==='guide'||id==='f-catalog')return '';
    var data=returnSourceData(s), key=id==='e6'?'e6full':id, a=data && data.accounts[key];
    var definition=catalogRecords(s)[key];
    if(!a && definition && definition.sourceNote)return '<section class="card" data-return-sources><h2>收益来源</h2><p>'+esc(definition.sourceNote)+'</p></section>';
    if(!a)return '<section class="card" data-return-sources><h2>收益来源</h2><p>此策略的收益拆分账本待发布。</p></section>';
    function signedMoney(value){
      return (value>0?'+':value<0?'−':'')+Math.abs(value).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});
    }
    var body='<section class="card" data-return-sources><h2>收益来源</h2><p>'+esc(a.note)+'</p>'+
      '<p class="small muted">'+esc(data.first)+' 至 '+esc(data.last)+' · 模拟初始资金 '+money(data.capital)+' 元 · 按账户实际仓位累计，金额单位为元。</p>'+
      '<div class="scroll"><table class="tbl"><thead><tr><th>收益项目</th><th class="n">净值变动金额</th></tr></thead><tbody>'+
      a.parts.map(function(row){return '<tr><td>'+esc(row[0])+'</td><td class="n num">'+signedMoney(row[1])+'</td></tr>';}).join('')+
      '</tbody><tfoot><tr><th>全期净盈亏</th><th class="n num">'+signedMoney(a.net)+'</th></tr></tfoot></table></div>';
    if(a.examples){
      body+='<details><summary>主仓已平仓 '+a.closed+' 笔，其中盈利 '+a.wins+' 笔 · 查看盈亏最大的交易</summary>'+
        a.examples.map(function(x,i){return '<p><b>'+(i?'最低':'最高')+'单笔净盈亏</b>　'+esc(findName(s,x[0])||'')+' '+esc(short(x[0]))+' · '+esc(x[1])+' 至 '+esc(x[2])+'<br>'+signedMoney(x[3])+' 元，单笔净收益率 '+pct(x[4],2,true)+'</p>';}).join('')+'</details>';
    }
    return body+'</section>';
  }

  function conditionGuide(s) {
    var defs=catalogRecords(s), codes=(s.f_catalog || {}).conditions || [];
    var groups=[];
    codes.forEach(function (r) { if(groups.indexOf(r.kind)<0) groups.push(r.kind); });
    return '<section class="card"><h2>条件代号</h2><p class="small muted">“＋”表示同时启用，“→”表示命中条件后的动作。点开短名查看适用时点和执行动作。</p>'+
      '<label class="code-search">查找条件 <input type="search" id="code-search" placeholder="名称或关键词"></label><span class="small muted" id="code-count" role="status"></span>'+
      groups.map(function (g) {return '<div class="dictionary-group"><h3>'+esc(g)+'</h3>'+codes.filter(function (r){return r.kind===g;}).map(function(r){
        return '<details class="code-entry"><summary>'+esc(r.name)+'</summary><p>'+esc(r.definition)+(r.aliases ? ' 旧称：'+esc(r.aliases.join('、'))+'。' : '')+'</p>'+conditionSource(s,r.name)+'</details>';}).join('')+'</div>';}).join('')+
      '</section><section class="card"><h2>策略与组合简式</h2><div class="list formula-list">'+Object.keys(defs).map(function(id){
        return sRow(id,esc(accountLabel(s,id)),esc(defs[id].formula),'','');}).join('')+'</div></section>';
  }
  function researchDetail(s,id) {
    if(id==='F5-3') return annualComparison(s,id,true)+'<section class="card"><h2>原登记回测</h2><p>'+esc((catalogRecords(s)[id]||{}).history_note || '')+'</p></section>';
    var row=researchRows(s)[id];
    if(!row)return '<section class="card">刷新快照以查看研究数据。</section>';
    return '<section class="card"><h2>'+esc(id)+' 历史回测<small>研究账户</small></h2><div class="tiles"><div class="tile"><span>扣费年化</span><b>'+pctc(row.cagr,2)+'</b></div><div class="tile"><span>最大回撤</span><b>'+pct(row.mdd,2)+'</b></div></div>'+
      (id==='F7-3'?'<p>'+esc((catalogRecords(s)[id]||{}).history_note || '')+'</p><p class="small muted">独立前向记录待积累。11 月 17 日广百已计入历史回放。</p>':'')+'</section>'+annualComparison(s,id,true);
  }

  var directoryQuery='', directoryFamily='';
  var followOnly=false, followed=new Set();
  try {var savedFollows=JSON.parse(ls(true,'niuniu.followed')||'[]'); if(Array.isArray(savedFollows))followed=new Set(savedFollows.filter(function(x){return typeof x==='string';}));}catch(e){}
  function detailOverview(s, detail){
    var id=detail==='e6'?'e6full':detail, r=researchRows(s)[id], w=s.site_comparison;
    if(!r || !w)return followButton(s,detail);
    var year=w.last.slice(0,4);
    function metric(text,value){
      return '<div><span>'+esc(text)+'</span><strong>'+pctc(value,2)+'</strong></div>';
    }
    return '<section class="card detail-overview" data-detail-overview><div class="overview-line"><b>同窗回测</b><small>截至 '+esc(w.last)+'</small>'+followButton(s,detail)+'</div><div class="overview-metrics">'+
      metric('扣费年化',r.cagr)+metric('最大回撤',r.mdd)+metric(year+'年内收益',(r.annual||{})[year])+'</div></section>';
  }
  function followButton(s,id){
    var key=id==='e6'?'e6full':id;
    if(id==='guide'||id==='f-catalog'||!strategyDirectory(s).some(function(x){return x.id===key;}))return '';
    return '<button type="button" class="btn" data-follow="'+esc(key)+'" aria-pressed="'+followed.has(key)+'">'+(followed.has(key)?'已关注':'关注策略')+'</button>';
  }
  function searchable(x,s){
    var words=[x.id,x.name,x.info,x.family,x.definition.base];
    var seen=new Set(),d=x.definition;
    while(d && !seen.has(d)){
      seen.add(d);words.push(d.formula,d.rule);
      ((s.f_catalog||{}).conditions||[]).forEach(function(c){
        if(d.formula && d.formula.includes(c.name))words.push((c.aliases||[]).join(' '));
      });
      d=catalogRecords(s)[d.base];
    }
    (x.trades||[]).forEach(function(t){words.push(t.code,t.name);});
    return words.join(' ').toLowerCase();
  }
  function filterDirectory(){
    var root=app.querySelector('[data-directory]');if(!root)return;
    var s=state.snap, data=strategyDirectory(s), words=directoryQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
    var matches=data.filter(function(x){var text=searchable(x,s);return (!followOnly || followed.has(x.id)) && (!directoryFamily || x.family===directoryFamily) && words.every(function(word){return text.includes(word);});});
    var pages=new Set(matches.map(function(x){return x.page;}));
    root.querySelectorAll('#f-series-list .row,#f-results tbody tr').forEach(function(el){
      var link=el.matches('[data-open]')?el:el.querySelector('[data-open]');
      if(link)el.hidden=!pages.has(link.dataset.open);
    });
    root.querySelectorAll('#f-series-list .group').forEach(function(el){el.hidden=!el.querySelector('.row:not([hidden])');});
    root.querySelectorAll('#f-results tbody tr:has(th)').forEach(function(el){
      var p=el.nextElementSibling;while(p && !p.querySelector('th') && p.hidden)p=p.nextElementSibling;
      el.hidden=!p || !!p.querySelector('th');
    });
    var count=matches.filter(function(x){return strategyView!=='returns'||x.row||x.definition.study;}).length;
    var cap=root.querySelector('[data-capacity-summary]');
    if(cap)cap.hidden=!pages.has('F5-4');
    var reset=root.querySelector('[data-filter-reset]');
    if(reset)reset.hidden=!directoryQuery && !directoryFamily && !followOnly;
    root.querySelector('[data-count]').textContent=count?'显示 '+count+' 个策略或指数':'没有符合条件的策略';
    if(followOnly && !followed.size)root.querySelector('[data-count]').textContent='还没有关注策略，打开策略详情即可关注。';
  }
  function strategyDirectory(s) {
    var defs=catalogRecords(s), rows=researchRows(s), native=new Map(fDefs(s).map(function(d){ return [d.id,d]; }));
    var trades=((s.f_catalog||{}).recentStockTrades||{}).accounts||{};
    var kinds=s.kinds||[];
    var ids=new Set([].concat(Object.keys(defs),Object.keys(rows),Array.from(native.keys()),kinds,Object.keys(trades)));
    var entries=[];
    ids.forEach(function(id){
      var d=defs[id]||{}, r=rows[id], raw=native.get(id)||{};
      if ((r && r.kind==='control') || d.kind==='control') return;
      var family=d.family || (kinds.includes(id)?'低吸策略':/^e6/i.test(id)?'龙头打板':
        r && r.kind==='index'?'配置指数':d.etf && d.etf!=='无'?'股票＋ETF':
        d.d4 && d.d4!=='无'?'主仓＋D4':d.d4==='无'?'主仓选股':'其他策略');
      var signal=(s.signals||{})[id];
      var info=d.formula || d.rule || raw.rule || KIND_DESC[id] || '';
      var forward=(s.forward||{})[id], curve=forward && forward.portfolio && forward.portfolio.curve;
      var last=curve && (curve.equity||[]).filter(isNum).slice(-1)[0];
      if(signal) info+=[info?' · ':'',signal.error?'信号待更新':signal.gate_open?'有信号':'没信号',isNum(last)?' · 前向 '+pct(last-1,1,true):''].join('');
      entries.push({id:id,page:id==='e6full'?'e6':id,name:accountLabel(s,id,raw.name||(r && r.label)||(s.labels||{})[id]||id),
        family:family,info:info,row:r,definition:d,trades:trades[id]});
    });
    return entries.sort(function(a,b){return a.id.localeCompare(b.id,'en',{numeric:true});});
  }
  
  function directoryGroups(entries) {
    var groups=new Map();
    entries.forEach(function(x){
      if(!groups.has(x.family))groups.set(x.family,[]);
      groups.get(x.family).push(sRow(x.page,esc(x.name),esc(x.info),
        x.row?'同窗年化 '+pct(x.row.cagr,2):x.definition.study?(x.id==='P1'?'全闲钱模拟年化 ':'专项年化 ')+pct(x.definition.study.rows[1].cagr,2):p2Catalog[x.id]?'查看专项对照':'同窗收益待发布',x.row?'最大回撤 '+pct(x.row.mdd,2):x.definition.study?x.definition.study.model:''));
    });
    var order=['实盘组合','可转债日内','主仓＋D4','主仓选股','股票＋ETF','配置指数','低吸策略','龙头打板'];
    var families=order.filter(function(f){return groups.has(f);}).concat(Array.from(groups.keys()).filter(function(f){return !order.includes(f);}));
    return families.map(function(f){return sGroup(f+' · '+groups.get(f).length,groups.get(f));}).join('');
  }

  function viewStrategies(s) {
    var entries=strategyDirectory(s);
    var html='<div data-directory><section class="card series-nav"><div class="impact-switch" role="group" aria-label="策略浏览方式">'+
      [['family','按家族找'],['returns','按收益比']].map(function(x){return '<button data-view="'+x[0]+'" aria-pressed="'+(strategyView===x[0])+'">'+x[1]+'</button>';}).join('')+'</div>'+
      '</section>';
    html+='<section class="card directory-tools"><label>查找策略<input type="search" id="strategy-query" placeholder="代号、条件、股票名称或代码" value="'+esc(directoryQuery)+'"></label><label>策略家族<select id="directory-family"><option value="">全部家族</option>'+Array.from(new Set(entries.map(function(e){return e.family;}))).map(function(f){return '<option'+(directoryFamily===f?' selected':'')+'>'+esc(f)+'</option>';}).join('')+'</select></label><button class="btn" data-follow-only aria-pressed="'+followOnly+'">只看关注</button><button class="btn" data-filter-reset>清除筛选</button><span class="small muted" data-count role="status"></span></section>';
    if(strategyView==='returns') return html+'<div id="f-results">'+commonOverview(s)+'</div></div>';
    if(s.f && s.f.error)html+='<p class="banner warn">'+esc(s.f.error)+'</p>';
    html+='<div id="f-series-list">'+directoryGroups(entries)+'</div>';
    if (s.climax_combinations && s.climax_combinations.error) html += '<p class="banner warn">'+esc(s.climax_combinations.error)+'</p>';
    html += sGroup('', [sRow('guide', '说明', '怎么看这个页面、每个策略是什么', '', '')]);
    return html+'</div>';
  }
  function viewCombined(s, d) {
    var f = s.f || {}, bt = d.backtest || {}, t = bt.total || {}, fw = f.forward || {}, f7 = fw.f7 || {};
    var html = '<section class="card"><h2>' + esc(d.name) + '</h2>' +
      (d.note ? '<div class="banner warn">' + esc(d.note) + '</div>' : '') +
      '<p class="small">' + esc(d.rule || '') + '</p></section>';
    html += '<section class="card"><h2>原登记回测<small>' + esc(bt.first) + ' 至 ' + esc(bt.last) + '</small></h2>' +
      (bt.days ? '<p class="small">' + esc(bt.days) + ' 个交易日 · 初始资金 ' + money(bt.capital / 10000) + ' 万元</p>' : '') +
      '<div class="tiles"><div class="tile"><span>扣费年化</span><b>' + pctc(t.cagr, 2) + '</b></div>' +
      '<div class="tile"><span>最大回撤</span><b>' + pctc(t.mdd, 2) + '</b></div>' +
      '<div class="tile"><span>年化 ÷ 回撤</span><b>' + num(t.calmar, 2) + '</b></div>' +
      (d.research_account ? '<div class="tile"><span>F5-4 成交信号</span><b>' + esc(t.f54_filled) :
       '<div class="tile"><span>复利</span><b>' + num(t.mult, 0) + 'x') + '</b></div></div>';
    var hasCurve = (bt.equity || []).length > 1;
    if (hasCurve) {
      var ev = eqZoom(bt, d.id);
      html += chart(ev.eq, ev.ds, {base:1, log:true, label:d.id + ' 回测净值', fmt:xmult,
        tips:ev.ds.map(function (day,i) { return day + ' · ' + xmult(ev.eq[i]); })}) + eqZoomNote(d.id, ev);
    }
    if (d.research_account) {
      return html + '</section><section class="card"><h2>前向记录</h2><p class="empty">本策略的独立前向账户待积累。</p></section>' +
        (d.id === 'F8' ? '' : comboGate(s)) + comboComparisons(s,d.id);
    }
    html += '<p class="small muted">两条腿共享一份钱：F5-4 持仓日资金归 F5-4（全仓一只）；空仓日做 D4（低吸）；F5-4 的 9:25 信号日 D4 让路。资金占用取决于当时的实际持仓。</p></section>';
    html += '<section class="card"><h2>前向组合估算<small>' + esc(md(f7.start)) + ' 收盘为起点</small></h2>';
    var ser = f7.series || [], f54 = f7.f54 || [], d4 = f7.d4 || [];
    if ((f7.dates || []).length >= 2 && ser.length >= 2) {
      html += '<div class="tiles"><div class="tile"><span>F7</span><b>' + pctc(ser[ser.length - 1] - 1, 1) + '</b></div>' +
        '<div class="tile"><span>F5-4 腿</span><b>' + pctc(f54.length ? f54[f54.length - 1] - 1 : null, 1) + '</b></div>' +
        '<div class="tile"><span>D4 腿</span><b>' + pctc(d4.length ? d4[d4.length - 1] - 1 : null, 1) + '</b></div></div>' +
        chart(ser, (f7.dates || []).map(md), { base: 1, label: 'F7 前向记录', h: 120 });
    } else {
      html += '<p class="empty">从下一个交易日起记录。</p>';
    }
    html += '<p class="small muted">此处以两腿日收益组合估算，不能验证逐笔让位或买回成交。D4 腿 2026-11-13 起 B 层黑名单加入环保；前向验证见 preregistration_F7_v1.md。</p></section>';
    if (d.id === 'F7' && s.climax_combinations && s.climax_combinations.strategies && s.climax_combinations.strategies.F7) html += comboComparisons(s,d.id);
    return html;
  }

  function viewF(s, id) {
    var f = s.f;
    if (!f || f.error) return '<section class="card"><h2>' + esc(id) + '</h2><p class="empty">' + (f && f.error ? '读不出来：' + esc(f.error) : '还没有策略 F 的数据：台式机每个交易日 19:30 算一次。') + '</p></section>';
    var d = fDef(s, id);
    if (!d) return '<p class="empty">没有 ' + esc(id) + '。</p>';
    if (isFilt(d)) return viewFilt(s, d);
    if (d.kind === 'combined') return viewCombined(s, d);
    var bt = d.backtest || {}, t = bt.total || {}, rb = f.rebalance || {}, fb = f.backtest || {};
    var html = '<section class="card"><h2>' + esc(d.name) + '</h2>' + allocBar(s, d, true) +
      '<ul class="plain small"><li><b>E6 那份</b>：照 E6 全仓一只票。9:25 打分第 1 开盘没涨停就设云条件单，摸到涨停价按涨停价买，金额用这一份；收盘封住就拿，没封住当天卖，最多 5 天。</li>' +
      '<li><b>D4 那份</b>：照 D4 的规则，只是每只的权重按这一份的钱算；买卖清单在「持仓」页选 ' + esc(d.id) + '。</li>' +
      '<li><b>调仓</b>：' + esc(rb.rule || '每月第一个开市日') + '把两份调回 ' + pct(d.w_e6, 0) + ' : ' + pct(d.w_d4, 0) + '，下次 ' + esc(md(rb.next)) + '（' + esc(wd(rb.next)) + '）。已有持仓不用卖，新开仓按新的金额。</li></ul></section>';
    var fw = f.forward || {}, ser = (fw.series || {})[id] || [];
    html += '<section class="card"><h2>前向记录<small>' + esc(md(fw.start)) + ' 收盘为起点</small></h2>';
    if ((fw.dates || []).length >= 2 && ser.length >= 2) {
      html += '<div class="tiles"><div class="tile"><span>累计</span><b>' + pctc(ser[ser.length - 1] - 1, 1) + '</b></div><div class="tile"><span>最大回撤</span><b>' + pctc(maxDrawdown(ser), 1) + '</b></div></div>' +
        chart(ser, fw.dates.map(md), { base: 1, label: id + ' 前向记录', h: 120 });
    } else {
      html += '<p class="empty">' + esc(fw.note || '从下一个交易日起记录。') + '</p>';
    }
    html += '<p class="small muted">E6 那份用 E6 的前向记录（全仓一只票，数据到 ' + esc(md(fw.e6_data_date)) + '），D4 那份用 D4 的前向组合（' + esc(md(fw.d4_start)) + ' 起）。每个交易日 19:30 记一次。</p></section>';
    html += '<section class="card"><h2>原登记回测<small>' + esc(ym(fb.first)) + ' 至 ' + esc(ym(fb.last)) + '，对数刻度</small></h2><div class="tiles">' +
      '<div class="tile"><span>年化</span><b>' + pctc(t.cagr, 2) + '</b></div><div class="tile"><span>最大回撤</span><b>' + pctc(t.mdd, 2) + '</b></div>' +
      '<div class="tile"><span>年化 ÷ 回撤</span><b class="num">' + num(t.calmar, 2) + '</b></div><div class="tile"><span>最长没创新高</span><b class="num">' + esc(t.uw_days == null ? '—' : t.uw_days) + ' 天</b></div></div>' +
      (function () {
        var ev = eqZoom(bt, id);
        return chart(ev.eq, ev.ds.map(ym), { base: 1, log: true, label: id + ' 回测', h: 150, fmt: function (v) { return v >= 1e4 ? (v / 1e4).toFixed(1) + '万' : xmult(v); },
          tips: ev.ds.map(function (x, i) { return ym(x) + '：' + xmult(ev.eq[i]); }) }) + eqZoomNote(id, ev);
      })();
    var c3 = function (x) { x = x || {}; return pctc(x.cagr, 0) + '<span class="nm">回撤 ' + pct(x.mdd, 0) + '</span>'; };
    html += '<div class="scroll"><table class="tbl"><thead><tr><th>阶段</th><th class="n">' + esc(id) + '</th><th class="n">E6 单独</th><th class="n">D4 单独</th></tr></thead><tbody>' +
      (bt.segs || []).map(function (g) { return '<tr><td class="num">' + esc(g.label) + '</td><td class="n">' + c3(g.f) + '</td><td class="n">' + c3(g.e6) + '</td><td class="n">' + c3(g.d4) + '</td></tr>'; }).join('') +
      '<tr><td>全程</td><td class="n">' + c3(t) + '</td><td class="n">' + c3((fb.E6 || {}).total) + '</td><td class="n">' + c3((fb.D4 || {}).total) + '</td></tr></tbody></table></div>';
    var ys = bt.years || [];
    if (ys.length) {
      html += '<h3 class="sub">每年</h3><div class="scroll"><table class="tbl"><thead><tr><th>年</th><th class="n">' + esc(id) + '</th><th class="n">E6</th><th class="n">D4</th></tr></thead><tbody>' +
        ys.slice().reverse().map(function (y) { return yRow(id, y.year, '<td class="num">' + esc(y.year) + '</td><td class="n">' + pctc(y.f, 1) + '</td><td class="n">' + pctc(y.e6, 1) + '</td><td class="n">' + pctc(y.d4, 1) + '</td>'); }).join('') +
        '</tbody></table></div>';
    }
    html += '<p class="small muted">' + esc(f.note || '') + ' 两边每天涨跌的相关系数 ' + num(fb.corr_daily, 2) + '。最长没创新高按交易日数。</p></section>';
    html += '<section class="card"><h2>组成</h2><p class="small">两份各自的信号、持仓和前向记录：</p><div class="btn-row"><button class="btn" data-open="e6">E6 龙头扫板</button><button class="btn" data-open="fusion4">策略 D4</button></div></section>';
    return html;
  }
  // ------------------------------------------------------------------ 实盘状态（F5 详情页）
  var liveTrade = { loaded: false, data: null, error: '', pending: null };
  function clearStatus() {
    webStudy={};p5Study={};p6Study={};p7Study={};
    liveTrade = { loaded: false, data: null, error: '', pending: null };
  }
  function fetchLiveTrade() {
    if (state.phase !== 'ready' || !state.snap) return Promise.resolve();
    var access = state.snap.live_status_access;
    if (!access) {
      liveTrade.loaded = true;
      liveTrade.data = null;
      liveTrade.error = '当前快照尚未同步实盘权限，请联网刷新。';
      return Promise.resolve();
    }
    var owner = liveTrade;
    if (liveTrade.pending) return liveTrade.pending;
    liveTrade.pending = abortableFetch('/api/trade/status', 15000, {cache:'no-store', credentials:'omit', redirect:'error', headers:{Authorization:'Basic ' + btoa('site-reader:' + access)}})
      .then(function (r) { if (r.status===401 || r.status===403) { throw new Error('站点只读权限已更新，请刷新网页'); } if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) { if(owner!==liveTrade)return; if (!d || Array.isArray(d) || typeof d!=='object' || typeof d.running!=='boolean') throw new Error('实盘回报格式异常'); liveTrade.loaded = true; liveTrade.data = d; liveTrade.receivedAt = new Date().toISOString(); liveTrade.error = ''; })
      .catch(function (e) { if(owner!==liveTrade)return; liveTrade.loaded = true; liveTrade.data = null; liveTrade.error = String(e.message || e); })
      .finally(function () { owner.pending = null; });
    return liveTrade.pending;
  }
  function watchingLive(){
    return state.phase==='ready' && (state.tab==='live' || !!(shell && shell.live(state.tab)) || (state.tab==='today' && todayMode==='live'));
  }
  function updateLiveRegion() {
    var region = app.querySelector('[data-live-region]');
    if (!region || !liveTrade.loaded) return;
    renderAfterUpdate(function () { region.innerHTML = state.tab === 'today' ? homeStatus() : shell && shell.live(state.tab) ? shell.liveView(state.snap) : viewLivePage(state.snap);var chooser=app.querySelector('.section-picker');if(chooser)chooser.remove();sectionPicker(); });
    var note=document.getElementById('live-announcement'), t=liveTrade.data;
    var msg=liveTrade.error?'实盘查询失败':(t && hasBondPanel(t.detail)?portfolioName(t.detail)+' '+panelState(t).text+'，主仓 '+mainVerdict(t)+'，G4 '+bondState(t)+(p6Active(t.detail)?'，G5 '+breakout(t).verdict:''):'');
    if(note && msg!==note.textContent) note.textContent=msg;
    if(shell) shell.after();
  }

  function viewLivePage(s) {
    // 实盘独立页：跟守护进程实际跑的策略走（config.strategy），不挂在任何策略详情下
    if (!liveTrade.loaded) { fetchLiveTrade().then(updateLiveRegion); return '<section class="card"><p class="muted small">实盘状态加载中…</p></section>'; }
    return viewLiveTrade({ id: 'live', name: '实盘' });
  }

  // 净值曲线（用 SVG，不引第三方库）：up 决定颜色，点太少给提示
  function sparkline(vals, opt) {
    var a = (vals || []).map(Number).filter(function (v) { return isFinite(v) && v > 0; });
    opt = opt || {};
    if (a.length < 2) return '<p class="small muted">' + (opt.empty || '数据从今天开始积累，明天就能看到曲线。') + '</p>';
    var w = 320, h = opt.h || 64, pad = 4;
    var mn = Math.min.apply(null, a), mx = Math.max.apply(null, a);
    var span = (mx - mn) || 1;
    var pts = a.map(function (v, i) {
      var x = pad + (w - 2 * pad) * (i / (a.length - 1));
      var y = pad + (h - 2 * pad) * (1 - (v - mn) / span);
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    var up = a[a.length - 1] >= a[0];
    var color = opt.color || (up ? '#3fb950' : '#f85149');
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="' + h + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<polyline fill="none" stroke="' + color + '" stroke-width="1.6" stroke-linejoin="round" points="' + pts + '"/></svg>' +
      '<div class="small muted spark-range"><span>' + mn.toFixed(2) + '</span><span>' + mx.toFixed(2) + '</span></div>';
  }

  var STRAT_LABEL = {'f5': 'F5', 'f5-1': 'F5-1', 'f5-2': 'F5-2', 'f5-4': 'F5-4', 'f7': 'F7', 'f7-1': 'F7-1', 'f7-2': 'F7-2', 'f7-4': 'F7-4', 'f7-5': 'F7-5', 'f7-6': 'F7-6', 'f7-7': 'F7-7'};
  var STRAT_RULES = {
    'f7-2': [
      '主腿 F5-4：9:25 按 (开盘涨幅名次 + 昨日连板名次) 取第 1 只；第 1 只开盘涨停买不到时，第 2 只 S2 并列且未涨停则改买第 2 只。',
      '高潮不买（F7-1）：昨日 M1.4 有效且为「高潮」→ 当天不买新仓，已有持仓照常卖。',
      '成交额过滤：候选昨日成交额 > 20 亿 → 跳过，顺位看下一只。',
      '封板强度：昨日首次封板 ≤10:00 记 1，否则 0.5，乘进连板名次后再排名（弱板降权）。',
      'D4 腿：只接每天新算的信号，不自动买回让位卖出的旧仓；主候选名单无法确认时保留现金。',
      '卖出：F5-1（持仓日开板放巨量按现价卖 + 14:50 封板判定）。'
    ],
    'f7-4': [
      '主腿选股同 F7-2（高潮不买 + 封板强度 + 20 亿过滤）。',
      '亏损异动五项全中：昨日≥3连板、今日高开≥7%、开盘低于涨停、滚动PE<0、近3交易日异动公告。',
      '命中后本次主仓预算取入场信号时可用现金的一半；09:35 及以前触发的闲钱参加当天 09:40 的 D4 新篮子，之后留现金。',
      '卖出：F5-1（开板放巨量 + 14:50 封板判定）；D4 持有 20 个交易日收盘卖。'
    ],
    'f7-5': [
      '主腿选股同 F5-4：9:25 按 (开盘涨幅名次 + 昨日连板名次) 取第 1 只；第 1 只开盘涨停买不到时，第 2 只 S2 并列且未涨停则改买第 2 只；无高潮过滤、无封板强度、无 20 亿过滤。',
      '亏损异动五项全中：昨日≥3连板、今日高开≥7%、开盘低于涨停、滚动PE<0、近3交易日异动公告。',
      '命中后本次主仓预算取入场信号时可用现金的一半；09:35 及以前触发的闲钱参加当天 09:40 的 D4 新篮子，之后留现金。',
      'D4 腿只接每天新算的信号，不买回让位卖出的旧仓；持有 20 个交易日收盘卖。',
      '卖出：F5-1（开板放巨量 + 14:50 封板判定）。'
    ],
    'f7-6': [
      '主腿选股同 F7-1：F5-4 + 高潮不买；无封板强度、无 20 亿过滤。',
      '亏损异动五项全中：昨日≥3连板、今日高开≥7%、开盘低于涨停、滚动PE<0、近3交易日异动公告。',
      '命中后本次主仓预算减半；09:35 及以前触发的闲钱参加当天 09:40 的 D4 新篮子，之后留现金。',
      '卖出：F5-1（开板放巨量 + 14:50 封板判定）；D4 持有 20 个交易日收盘卖。'
    ],
    'f7-7': [
      '主腿选股同 F7-5：F5-4（第 1 只/并列第 2 只 + M1.4 门控；无高潮过滤、无封板强度、无 20 亿过滤）。',
      '延续质量半仓（取或）：①选股日个股成交额 / 前 5 个交易日均额 ∈ 1.5–2x；②选股日收盘高于 VWAP 3% 以上，且全市场跌停占比处于滚动 250 日的 0.6–0.8 分位。',
      '命中后主仓只买半仓；当天按半仓日处理：D4 部分清仓（卖最强、留最弱），不买新 D4 篮子；与「亏损异动」半仓重叠取最小。',
      '卖出：F5-1（开板放巨量 + 14:50 封板判定）；D4 持有 20 个交易日收盘卖。'
    ],
  };

  function liveMainGate(t, snap) {
    var det = t.detail || {}, f5 = t.f5 || {}, gate = det.f5_4;
    if (!gate && ['f5-4','f5-4s','f5-5','f5-5s'].indexOf(det.pick_rule) === -1) return '';
    gate = gate || {};
    var day = f5.day, plan = ((snap || {}).climax_combinations || {}).gate;
    var preview = day && plan && plan.plan === day && plan.asof && plan.asof < day && plan.phase;
    var phase = gate.phase || preview, pick = gate.pick, prep = f5.prep || {};
    var html = '<div data-live-main-gate><h3 class="sub">主仓门控<small>' + esc(day || '交易日待回报') + '</small></h3>';
    if (phase) {
      html += '<p><b>' + esc(phase) + '</b> · ' + (gate.phase ? '实盘程序已读取阶段' : esc(plan.asof) + ' 收盘的盘前计划，实盘尚未回报阶段') + '</p>';
      html += '<p class="small">拥挤分歧过滤' + (['修复','平稳','升温','退潮'].indexOf(phase) >= 0 ?
        '适用。同业昨日另有涨停，且所选股今日开幅较昨日低至少 2 个百分点时，跳过该买点。' : '在此阶段不启用。') + '</p>';
    } else {
      html += '<p class="small">昨日情绪阶段待回报。</p>';
    }
    if (gate.note) html += '<p class="small">' + esc(gate.note) + '</p>';
    if (prep.day === day && isNum(prep.z)) html += '<p class="small">大盘 z · ' + esc(num(prep.z,2)) + '</p>';
    if (pick) {
      html += '<p class="small">所选股 · 同行业昨日另有 ' + (isNum(pick.n_other) ? esc(pick.n_other) + ' 只涨停' : '待回报') +
        ' · 昨日开幅 ' + (isNum(pick.gap_D) ? esc((pick.gap_D * 100).toFixed(2)) + '%' : '待回报') +
        (isNum(pick.seal_min) ? ' · 昨日首封 ' + (pick.seal_min === 0 ? '竞价' : esc(pick.seal_min) + ' 分') : '') + '</p>';
    }
    if (hasBondPanel(det) && mainVerdict(t)==='盘前数据待补') html+=plainHint('盘前资料尚在补拉，等待最终决策。');
    else if (f5.no_trade_reason) html += '<p class="small"><b>主仓跳过</b> · ' + esc(f5.no_trade_reason) + '</p>';
    else if (f5.pick && f5.pick.trading === true) html += '<p class="small">实盘已选股，等待入场信号或查看下方成交记录。</p>';
    else html += '<p class="small">选股结果待实盘回报。</p>';
    return html + '</div>';
  }


  function viewLiveTrade(d) {
    if (!liveTrade.loaded) { fetchLiveTrade().then(function () { if (state.detail === d.id || state.tab === 'live') render(); }); return '<section class="card"><p class="muted small">实盘状态加载中…</p></section>'; }
    if (liveTrade.error) return '<section class="card"><h2>实盘状态暂不可用</h2><button class="btn" id="live-refresh">重试状态查询</button><div class="banner warn">查询失败：' + esc(liveTrade.error) + '</div>' +
      '<p class="small muted">自动交易程序跑在阿里云服务器上，服务器本机状态服务提供 /api/trade/status。服务停止时这里看不到。</p></section>';
    var t = liveTrade.data || {};
    var det = t.detail || {};
    var dpos = ((det.d4 || {}).positions || []);
    var run = t.running, mode = t.mode || 'stopped';
    var modeTxt = { stopped: '已停止', observe: '观察模式（不下单）', live: '实盘模式', handoff: '等待人工确认' };
    var stale = isNum(t.heartbeat_age_seconds) && t.heartbeat_age_seconds > 300;
    var st = run && !stale ? 'ok' : 'warn';
    var html = '<section class="card"><h2>实盘运行' + (isP1(det) ? ' · P1' : '') + (t.account ? '<small>' + esc(t.account) + '</small>' : '') + '</h2>' +
      '<div class="banner ' + st + '"><b>' + (run ? (stale ? '心跳待确认' : '● 运行中') : '○ 未运行') + '</b> — ' + esc(modeTxt[mode] || mode) + '</div>';
    if(hasBondPanel(det)) html=p2Summary(t)+contractCard(t,false)+breakoutPanel(t)+p2Bond(t)+repeatPanel(t)+'<section class="card"><h2>股票与账户</h2>';
    else html += clockLine(t) + contractCard(t,false);
    if (!hasBondPanel(det) && t.step) html += '<p class="small">当前步骤：' + esc(t.step) + '</p>';

    var stratKey = String(det.strategy || '').toLowerCase().replace(/_/g,'-');
    if (hasCards(det))html+=plainHint(portfolioName(det)+' · 主仓采用 '+String(det.pick_rule||'待核对').toUpperCase()+
      (p7Active(det)?(det.p7.name==='P7'?' · 完整五档版':' · 受限版')+' · 以策略卡列出的执行范围为准':det.p7!==undefined?' · 版本待核对':p6Active(det)?' · R17 分档补卖 · D4-R4 低吸退出':(det.p4||{}).profile==='r15-book-v1'?' · R15 盘口执行':'')+'，下方列出股票模块的基础规则。');
    else if (STRAT_LABEL[stratKey]) html += '<p class="small">' + (isP1(det) || hasBondPanel(det) ? '股票策略（含 D4）' : '当前策略') + '：<b>' + esc(accountLabel(state.snap,STRAT_LABEL[stratKey])) + '</b>' +
      (det.pick_rule ? '（买入 ' + esc(String(det.pick_rule).toUpperCase()) + '）' : '') + '</p>';
    if (stratKey === 'f7-5' || stratKey === 'f7-7') html += '<p class="small" data-live-open-gap><b>亏损异动条件 · 高开至少 7%</b></p>';
    var liveDef=stratKey==='f7-7' && catalogRecords(state.snap)['F7-7'];
    if (STRAT_RULES[stratKey]) {
      html += '<details><summary class="small">' + esc(accountLabel(state.snap,STRAT_LABEL[stratKey])) + ' 规则说明</summary><ul class="plain small">' +
        (liveDef ? [liveDef.rule].concat(liveDef.conditionNames.map(function(k){return formulaEntries(state.snap)[k];}),liveDef.execution) : STRAT_RULES[stratKey]).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></details>';
    }
    if(stratKey==='f7-7' && catalogRecords(state.snap)['F7-7']){
      html+='<p><a href="#F7-7">查看 F7-7 半仓条件与专项回测</a></p>';
      var cut=det.f7_7;
      if(cut && cut.code && cut.branch)html+='<p class="small"><b>本次延续质量半仓</b> '+esc(cut.code)+' · '+esc(String(cut.branch).split('+').join('＋').replace('amt1.5-2x','成交额比').replace('ext3＋ld','收盘与市场分位'))+'</p>';
    }
    if (isP1(det)) html += g1Live(t);
    html += liveMainGate(t, state.snap);
    var reen = det.reentry;
    if (reen && (reen.active || reen.done)) {
      var rc = reen.last_check || {};
      var rNum = isNum(rc.ratio) ? rc.ratio : null;
      var rTrig = isNum(reen.trigger_ratio) ? reen.trigger_ratio : 0.95;
      var rTxt = rNum == null ? '待报价' : (rNum * 100).toFixed(2) + '%';
      var needTxt = (rNum != null && rNum > rTrig) ? '，还需再跌 ' + ((1 - rTrig / rNum) * 100).toFixed(2) + '%' : '';
      html += '<h3 class="sub">回补观察<small>11-27 清仓的 ' + esc(reen.n || 17) + ' 只 · 每 15 秒更新</small></h3>' +
        '<p>' + (reen.done ? '<b>已完成</b>' : '<b>观察中</b>') + ' · 篮子/卖出额 <b>' + rTxt + '</b>' + needTxt +
        '，跌到 ' + (rTrig * 100).toFixed(0) + '% 即按原数量买回' +
        (reen.expiry ? ' · 观察至 ' + esc(reen.expiry) : '') + '</p>' +
        ((rNum != null && isNum(rc.value)) ? '<p class="small muted">篮子市值 ' + num(rc.value, 0) + ' / 卖出回款 ' + num(reen.sell_value, 0) +
          (rc.at ? ' · 更新 ' + esc(String(rc.at).slice(11, 19)) : '') + '</p>' : '') +
        ((reen.filled_codes || []).length ? '<p class="small muted">已买回 ' + reen.filled_codes.length + ' 只（原 20 日周期继续）</p>' : '') +
        (rc.note ? '<p class="small muted">' + esc(rc.note) + '</p>' : '');
    }
    // ---- 实盘盈亏（账户总资产口径，含逆回购本金）----
    var eq = det.equity, fd = det.funds || {};
    if (eq && eq.last != null) {
      var pnl = eq.pnl, pnlClass = pnl == null ? '' : (pnl >= 0 ? ' gain' : ' loss');
      var pnlTxt = pnl == null ? '—'
        : (pnl >= 0 ? '+' : '') + num(pnl, 2) + '（' + (eq.pct >= 0 ? '+' : '') + num(eq.pct, 2) + '%）';
      if(!hasCards(det))html += '<h3 class="sub">实盘盈亏<small>总资产口径，含逆回购</small></h3>' +
        '<div class="tiles">' +
        '<div class="tile"><span>总资产</span><b class="num">' + num(eq.last, 2) + '</b></div>' +
        '<div class="tile"><span>今日盈亏</span><b class="num' + pnlClass + '">' + pnlTxt + '</b></div>' +
        '</div>' +
        '<p class="small muted">持仓市值 ' + num(fd.market_value, 2) +
        ' · 可用 ' + num(fd.available_cash, 2) +
        (fd.repo_locked ? ' · 逆回购锁定 ' + num(fd.repo_locked, 0) : '') +
        (eq.base_from === 'prev_close' ? '（今日盈亏以昨收 ' + num(eq.base, 2) + ' 为基准）' : '') + '</p>';
      html += '<h4 class="sub live-intraday">今日分时</h4>' +
        sparkline((eq.intraday || []).map(function (p) { return p[1]; }), { h: 56, empty: '盘中每 30 秒记一点，开盘后这里会出现曲线。' }) +
        '<h4 class="sub live-history">历史盈亏<small>' + ((eq.history || []).length) + ' 个交易日</small></h4>' +
        sparkline((eq.history || []).map(function (p) { return p.close; }), { empty: '净值从今天开始记录，之后每天收盘落一个点。' });
      var hs = eq.history || [];
      if (hs.length >= 2) {
        var d0 = hs[0].close, d1 = hs[hs.length - 1].close;
        html += '<p class="small muted">' + esc(hs[0].day) + ' → ' + esc(hs[hs.length - 1].day) + '：累计 ' +
          (d1 >= d0 ? '+' : '') + num((d1 / d0 - 1) * 100, 2) + '%</p>';
      }
    }
    // ---- 接下来的动作 ----
    html += '</section>'+scheduleCard(t) + coverageCard(t)+'<section class="card"><h2>持仓与今天的决策</h2>';
    if (t.position) {
      html += '<h3 class="sub">当前持仓</h3><div class="tiles">' +
        '<div class="tile"><span>股票</span><b>' + esc(t.position.name || t.position.code) + '</b></div>' +
        '<div class="tile"><span>数量</span><b class="num">' + esc(t.position.quantity || '—') + '</b></div>' +
        '<div class="tile"><span>买入日</span><b>' + esc(String(t.position.bought || '').slice(5)) + '</b></div>' +
        (t.position.holding_day != null ? '<div class="tile"><span>第几天</span><b class="num">' + esc(t.position.holding_day) + '</b></div>' : '') +
        '</div>';
    } else if (run) {
      // F5 腿空仓不等于账户空仓：F7 的 D4 腿可能正持有一篮子低吸票
      html += dpos.length
        ? '<p class="small muted">F5 腿当前空仓；D4 腿持有 <b>' + dpos.length + '</b> 只（见下方 D4 持仓）。</p>'
        : '<p class="small muted">股票主仓无持仓记录。</p>';
    }
    var f5 = t.f5 || {}, pp = f5.prep || {}, pk = f5.pick;
    if (pp.day) {
      html += '<h3 class="sub">'+(pp.day===bjToday()?'今天怎么判的':'历史决策')+'<small>' + esc(md(pp.day)) + '，D = ' + esc(md(pp.prev)) + '</small></h3>' +
        '<div class="tiles">' +
        '<div class="tile"><span>候选</span><b class="num">' + esc(pp.n_cands == null ? '—' : pp.n_cands) + ' 只</b></div>' +
        '<div class="tile"><span>大盘 z</span><b class="num">' + num(pp.z, 2) + '</b></div>' +
        '<div class="tile"><span>平稳段</span><b>' + (pp.calm === true ? '是（不做）' : pp.calm === false ? '否（可以做）' : '—') + '</b></div>' +
        '</div>';
      if (pk) {
        html += '<p class="small">第 1 只：<b>' + esc(pk.name) + '</b>（' + esc(short(pk.code)) + '）开盘 ' + num(pk.open, 2) +
          (isNum(pk.gap) ? '（' + pctc(pk.gap, 2) + '）' : '') + '，昨 ' + esc(pk.streak_y) + ' 连板，昨收 ' + num(pk.pre, 2) +
          '，涨停 ' + num(pk.lim, 2) + '</p>';
      }
      if (f5.no_trade_reason) html += '<div class="banner warn"><b>今天不做</b> — ' + esc(f5.no_trade_reason) + '</div>';
      else if (pk && pk.trading) html += '<div class="banner ok"><b>今天做 ' + esc(pk.name) + '</b> — 盯盘等 30 秒涨速或摸板，以 ' + num(pk.lim, 2) + ' 买入</div>';
      var tp = f5.top || [];
      if (tp.length) {
        var hasSeal = tp.some(function (r) { return r.seal_min != null; });
        html += '<div class="scroll"><table class="tbl"><thead><tr><th>#</th><th>股票</th><th class="n">开盘涨幅</th><th class="n">连板</th>' + (hasSeal ? '<th class="n">首封</th>' : '') + '</tr></thead><tbody>' +
          tp.map(function (r) { return '<tr' + rowCode(r.code) + '><td class="num">' + esc(r.rk) + '</td><td>' + esc(r.name || short(r.code)) +
            (r.open_lim ? ' <span class="tag off">开板涨停</span>' : '') + '</td><td class="num">' + pctc(r.gap, 2) +
            '</td><td class="num">' + esc(r.streak_y) + (r.streak_eff != null && Math.abs(Number(r.streak_eff) - Number(r.streak_y)) > 1e-9 ? '<span class="nm">→ ' + num(r.streak_eff, 1) + '</span>' : '') +
            '</td>' + (hasSeal ? '<td class="num">' + (r.seal_min == null ? '—' : (r.seal_min === 0 ? '竞价' : esc(r.seal_min) + '分')) + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table></div>';
      }
    }
    if (t.pending) html += '<h3 class="sub">待核对委托</h3><p class="small">' + esc(t.pending.code) + ' ' + esc(t.pending.side) + ' ' + esc(t.pending.quantity) + ' @ ' + esc(t.pending.price) +
      (t.pending.order_id ? '（编号 ' + esc(t.pending.order_id) + '）' : '（无编号）') + '</p>';
    // ---- 实盘详情（资金 / 当日委托 / 成交 / F5-1 量比 / 诊断）----
    if (!hasCards(det) && det.funds && det.funds.available_cash != null) {
      html += '<h3 class="sub">资金</h3><div class="tiles">' +
        '<div class="tile"><span>可用资金</span><b class="num">' + num(det.funds.available_cash, 2) + '</b></div>' +
        (det.funds.account_id ? '<div class="tile"><span>账户</span><b>' + esc(det.funds.account_id) + '</b></div>' : '') +
        (det.funds.snapshot_age != null ? '<div class="tile"><span>快照</span><b class="num">' + esc(Math.round(det.funds.snapshot_age)) + ' 秒前</b></div>' : '') +
        '</div>';
    }
    if (det.positions) {
      html += '<h3 class="sub">当前持仓<small>' + det.positions.length + ' 只</small></h3>';
      if (det.positions.length) {
        html += '<div class="scroll"><table class="tbl"><thead><tr><th>证券</th><th class="n">数量</th><th class="n">可用</th><th class="n">现价</th><th class="n">市值</th><th class="n">浮盈</th></tr></thead><tbody>' +
          det.positions.map(function (p) {
            // 券商成本是摊薄成本（含费用），浮盈按 现价/成本−1 估
            var pct2 = (Number(p.cost) > 0 && p.price != null && p.price !== '') ? (Number(p.price) / Number(p.cost) - 1) : null;
            return '<tr' + rowCode(p.code) + '><td>' + esc(p.name || short(p.code || '')) + '</td><td class="num">' + esc(p.quantity == null ? '—' : p.quantity) + '</td><td class="num">' +
              esc(p.available == null ? '—' : p.available) + '</td><td class="num">' +
              esc(p.price == null ? '—' : p.price) + '</td><td class="num">' + esc(p.market_value == null ? '—' : p.market_value) +
              '</td><td class="num">' + (pct2 == null ? '—' : pctc(pct2, 2)) + '</td></tr>';
          }).join('') + '</tbody></table></div>';
      } else {
        html += '<p class="small muted">券商返回空持仓（账户里没有证券）。</p>';
      }
    }
    var SIDE_TXT = { buy: '买入', sell: '卖出', repo: '逆回购' };
    function sideTxt(x) { return SIDE_TXT[x] || x || ''; }
    if ((det.fills || []).length) {
      // 一篮子买入会产生几十条分笔成交，逐条列出来看不到全貌 → 按股票+方向合并
      var agg = {}, order = [];
      det.fills.forEach(function (f) {
        var key = String(f.code || '') + '|' + String(f.side || '');
        if (!agg[key]) { agg[key] = { code: f.code, name: f.name, side: f.side, qty: 0, amt: 0, rate: f.price }; order.push(key); }
        agg[key].qty += Number(f.quantity || 0);
        agg[key].amt += Number(f.amount || 0);
      });
      order.sort(function (a, b) { return agg[b].amt - agg[a].amt; });
      html += '<h3 class="sub">今日成交<small>按股票合并</small></h3><div class="scroll"><table class="tbl"><thead><tr><th>股票</th><th>方向</th><th class="n">数量</th><th class="n">均价</th><th class="n">金额</th></tr></thead><tbody>' +
        order.map(function (k) {
          var g = agg[k];
          // 回购到期/成交记录偶尔不带 side，但金额=qty×100 能认出来
          var isRepo = g.side === 'repo' || (!g.side && g.qty && Math.abs(g.amt - g.qty * 100) < 1);
          var avg = isRepo ? (g.rate == null || g.rate === '' || Number(g.rate) >= 100 ? '—' : g.rate + '%')
                           : (g.qty ? (g.amt / g.qty).toFixed(3) : '—');
          return '<tr' + rowCode(g.code) + '><td>' + esc(g.name || short(g.code || '')) + '</td><td>' + esc(isRepo ? '逆回购' : sideTxt(g.side)) + '</td><td class="num">' +
            esc(g.qty) + '</td><td class="num">' + esc(avg) + '</td><td class="num">' + esc(Math.round(g.amt)) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    } else if ((det.orders || []).length) {
      html += '<h3 class="sub">今日成交</h3><p class="small muted">券商这次没返回成交明细（成交查询是增量口径，进程在盘后重启会丢当天早先的成交）。以“当日委托”的成交状态和持仓数量为准。</p>';
    }
    if (det.ipo_repo) {
      var ir = det.ipo_repo, ibits = [];
      (ir.bonds || []).forEach(function (b) {
        ibits.push((b.ok ? '✅ ' : '⚠️ ') + esc(b.name || b.code) + ' ' + esc(b.code) +
          (b.qty ? ' ' + b.qty + ' 张' : '') + (b.error ? '：' + esc(b.error) : ''));
      });
      if (!ibits.length) ibits.push('今天没有可申购转债');
      html += '<h3 class="sub">13:30 申购 / 逆回购</h3><p class="small">' + ibits.join('<br>') + '</p>';
      if (ir.repo) {
        html += '<p class="small">' + (ir.repo.ok ? '✅ ' : '⚠️ ') + '逆回购 ' +
          (ir.repo.amount ? '<b class="num">' + num(ir.repo.amount, 0) + '</b> 元 @ ' + esc(ir.repo.rate) +
            '%（合同 ' + esc(ir.repo.htbh || '—') + '）' : '未做：' + esc(ir.repo.error || '—')) + '</p>';
      }
      (ir.errors || []).forEach(function (e) { html += '<p class="small muted">' + esc(e) + '</p>'; });
    }
    if (det.d4) {
      var dd = det.d4, dpos = dd.positions || [];
      html += '<h3 class="sub">D4 持仓<small>低吸篮子，主仓优先</small></h3>';
      html += '<p class="small">' + (dd.gate_open === true ? '今日闸门开' + (dd.fired && dd.fired.length ? '（' + dd.fired.join('、') + ' 层触发）' : '') + '，计划 ' + (dd.plan_size == null ? '—' : dd.plan_size) + ' 只' : dd.gate_open === false ? '今日闸门关，不开新仓' : (portfolioName(det)==='P5'?dipDecision(det).label:'D4 闸门状态待回报')) + (dd.note ? '。' + esc(dd.note) : '') +
        ((dd.blacklist || []).length ? ' B 层不买：' + esc(dd.blacklist.join('、')) + '。' : '') + '</p>';
      if (dpos.length) {
        // 用券商实时持仓补现价/市值，算这一篮子的浮动盈亏（成本用 D4 簿的入场成本）
        var posByCode = {};
        (det.positions || []).forEach(function (p) { posByCode[short(p.code)] = p; });
        var mvSum = 0, costSum = 0;
        var dRows = dpos.map(function (p) {
          var b = posByCode[short(p.code)] || {}, px = b.price, mv = Number(b.market_value || 0);
          var cost = Number(p.cost || 0) * Number(p.quantity || 0);
          mvSum += mv; costSum += cost;
          var pnlPct = (cost > 0 && px != null && px !== '') ? (Number(px) / Number(p.cost) - 1) : null;
          var hold = p.holding_day == null ? '—' : (p.holding_day + '/' + (dd.hold_days || 20));
          var exitTxt = String(p.exit_day || '').slice(5) || '—';
          return '<tr' + rowCode(p.code) + '><td>' + esc(p.name || short(p.code || '')) + '</td><td class="num">' + esc(p.quantity) + '</td><td class="num">' +
            esc(px == null ? '—' : px) + '</td><td class="num">' + (pnlPct == null ? '—' : pctc(pnlPct, 2)) + '</td><td class="num">' + esc(hold) +
            '</td><td>' + esc(exitTxt) + '</td></tr>';
        });
        var verified=hasCards(det)?portfolioBooks(t).pieces[1]:{value:mvSum};
        mvSum=verified?verified.value:null;
        var pnlAll = verified && costSum > 0 && dpos.every(function(p){return Number(p.cost)>0;}) ? (mvSum / costSum - 1) : null;
        html += '<p class="small">持有 <b>' + dpos.length + '</b> 只，市值 <b class="num">' + (verified?money(mvSum):'待核对') + '</b>，浮动 <b class="num">' +
          (pnlAll == null ? '—' : pctc(pnlAll, 2)) + '</b>；持有 ' + esc(dd.hold_days || 20) + ' 个交易日后收盘卖。</p>';
        html += '<div class="scroll"><table class="tbl"><thead><tr><th>股票</th><th class="n">数量</th><th class="n">现价</th><th class="n">浮盈</th><th class="n">持有</th><th>到期</th></tr></thead><tbody>' +
          dRows.join('') + '</tbody></table></div>';
      } else {
        html += '<p class="small muted">'+(Array.isArray(dd.positions)?'D4 账本当前空仓。':'D4 持仓待回报。')+'</p>';
      }
    }
    if (det.strategy === 'f5-1' || det.strategy === 'f5_1' || det.strategy === 'f5-4' || det.strategy === 'f5_4' || det.strategy === 'f7' || det.strategy === 'f7-2' || det.strategy === 'f7_2' || det.strategy === 'f7-4' || det.strategy === 'f7-5' || det.strategy === 'f7-6' || det.strategy === 'f7-7' || det.strategy === 'f7_7') {
      var ev = det.f5_1_eval, dn = det.f5_1_denom;
      if (ev && ev.available) {
        html += '<h3 class="sub">F5-1 量比监控<small>持仓日 9:30–14:49 每分钟评估一次</small></h3><div class="tiles">' +
          '<div class="tile"><span>分钟槽</span><b class="num">' + esc(ev.slot == null ? '—' : ev.slot) + '</b></div>' +
          '<div class="tile"><span>累计量</span><b class="num">' + esc(ev.cum == null ? '—' : (ev.cum / 1e4).toFixed(0) + ' 万股') + '</b></div>' +
          '<div class="tile"><span>分母均值</span><b class="num">' + esc(ev.avg == null ? '—' : (ev.avg / 1e4).toFixed(0) + ' 万股') + '</b></div>' +
          '<div class="tile"><span>量比</span><b class="num">' + num(ev.ratio, 2) + '</b></div></div>' +
          '<p class="small muted">现价 ' + esc(ev.last) + '，涨停 ' + esc(ev.limit_up) + '；触发条件 = 开板且量比 &gt; ' + esc(ev.threshold) +
          '。' + (ev.hit ? '本分钟已触发卖出。' : '未触发。') + '</p>';
      } else if (ev) {
        html += '<h3 class="sub">F5-1 量比监控</h3><p class="small muted">本分钟规则未参与' +
          (ev.note === 'no_slot' ? '（还没到可评估的分钟）' : ev.note === 'zero_volume' ? '（成交量还是 0）' : '（今日曲线或分母缺失，落回 14:50 规则）') + '。</p>';
      }
    }
    if (t.today_pnl != null) html += '<h3 class="sub">今日盈亏</h3><p>' + pctc(t.today_pnl, 2) + '</p>';
    if (t.today_signals && t.today_signals.length) {
      html += '<h3 class="sub">今日信号</h3><div class="scroll"><table class="tbl"><thead><tr><th>时间</th><th>事件</th></tr></thead><tbody>' +
        t.today_signals.map(function (ev) { return '<tr><td class="num">' + esc(String(ev.at || '').slice(11, 19)) + '</td><td class="small">' + esc(ev.text) + '</td></tr>'; }).join('') +
        '</tbody></table></div>';
    }
    if (t.message) html += '<p class="small muted">' + esc(t.message) + '</p>';
    var hb = t.heartbeat_age_seconds;
    if (isNum(hb) && hb > 300 && run) html += '<div class="banner warn">程序已经 ' + Math.round(hb / 60) + ' 分钟没有更新心跳，可能已停止。服务器上可用 systemctl status f5-daemon 查看。</div>';
    if ((det.log_tail || []).length) {
      html += '<h3 class="sub">诊断</h3><details><summary class="small muted">日志尾部（最近 ' + det.log_tail.length + ' 行）</summary>' +
        '<pre class="small muted log-tail">' + esc(det.log_tail.join('\n')) + '</pre></details>';
      if (det.data_node && det.data_node.at) html += '<p class="small muted">数据节点（家里）最后推送：' + esc(det.data_node.at) + '。</p>';
    }
    html += '<p class="small muted">交易程序跑在阿里云服务器上（systemd 常驻，崩了自动重启），状态接口由服务器本机服务提供（心跳 ' +
      (isNum(hb) ? (hb < 120 ? hb + ' 秒前' : Math.round(hb / 60) + ' 分钟前') : '未知') + '）' +
      '。程序停止时这里显示最后一次状态。' +
      '<button class="btn" id="live-refresh">刷新实盘状态</button></p></section>';
    return html;
  }

  // 9:25 排名卡片（11-02 用户要求）：任何策略详情页都显示最近一次开盘的排名
  function rankCard(d, lv) {
    var o = (lv && lv.open) || {}, tp = o.top || [];
    if (!tp.length) return '';
    var hasS2 = tp.some(function (r) { return isNum(r.s2); });
    var tie2 = (isF52(d) || isF54(d)) && o['f5-2'] && o['f5-2'].tie;
    var html = '<section class="card"><h2>9:25 排名<small>' + esc(md(lv.day)) + ' 开盘 · 开幅名次 + 昨日连板名次（等权）</small></h2>' +
      '<div class="scroll"><table class="tbl"><thead><tr><th class="n">名次</th><th>股票</th><th class="n">开盘</th><th class="n">昨日</th>' + (hasS2 ? '<th class="n">分数</th>' : '') + '</tr></thead><tbody>' +
      tp.map(function (r) {
        var hl = tie2 && r.rk === 2;
        return '<tr class="tap yrow' + (hl ? ' on' : '') + '" data-code="' + esc(r.code) + '"><td class="n num">' + esc(r.rk) + '</td><td>' + esc(r.name || short(r.code)) +
          (r.open_lim ? ' <span class="tag off">开盘涨停</span>' : '') + (hl ? ' <span class="tag open">并列第2</span>' : '') +
          '</td><td class="n">' + (isNum(r.gap) ? pctc(r.gap / 100, 1) : '—') + '</td><td class="n num">' + esc(r.streak_y) + ' 板</td>' +
          (hasS2 ? '<td class="n num">' + (isNum(r.s2) ? r.s2.toFixed(1) : '—') + '</td>' : '') + '</tr>';
      }).join('') + '</tbody></table></div>';
    if (isF52(d) && o['f5-2']) html += '<p class="small"><b>F5-2：</b>' + esc(o['f5-2'].action) + '</p>';
    if (isF54(d) && o['f5-4']) html += '<p class="small"><b>F5-4：</b>' + esc(o['f5-4'].action) + '</p>';
    return html + '<p class="small muted">点一行看这只票最近走势；开盘涨停 = 一字/开盘即板，买不到。</p></section>';
  }

  function viewAuditedHistory(d) {
    var b = d.backtest, t = b.total, ev = eqZoom(b,d.id);
    var all = !!(state.btAll && state.btAll[d.id]), records = all ? b.recent : b.recent.slice(0,15);
    return '<section class="card"><h2>' + esc(d.name) + '</h2><p>' + esc(b.first) + ' 至 ' + esc(b.last) + ' · ' + esc(b.n_trades) +
      ' 笔 · ' + esc(b.audit ? b.audit.version : '完整冻结账本') + '</p><div class="tiles">' +
      '<div class="tile"><span>回测年化</span><b>' + pctc(t.cagr,2) + '</b></div><div class="tile"><span>最大回撤</span><b>' + pctc(t.mdd,2) +
      '</b></div><div class="tile"><span>胜率</span><b>' + pct(b.win,2) + '</b></div><div class="tile"><span>年化 ÷ 回撤</span><b>' + num(t.calmar,2) +
      '</b></div></div><p class="small">每笔平均 ' + pct(b.per_trade,2) + '</p><p class="small muted">' + esc(b.audit ? b.audit.note : b.model) + '</p>' +
      chart(ev.eq,ev.ds,{base:1,log:true,label:d.id+' 复核净值',h:170,fmt:xmult}) + eqZoomNote(d.id,ev) +
      '<h3 class="sub">分年收益</h3><div class="scroll"><table class="tbl"><thead><tr><th>年度</th><th class="n">收益</th><th class="n">最大回撤</th></tr></thead><tbody>' +
      b.years.slice().reverse().map(function(y){return yRow(d.id,y.year,'<td>'+esc(y.year)+'</td><td class="n">'+pctc(y.f,2)+'</td><td class="n">'+pct(y.f_mdd,2)+'</td>');}).join('') +
      '</tbody></table></div></section><section class="card"><h2>原登记回测交易<small>' + records.length + ' / ' + b.recent.length +
      ' 笔</small></h2><div class="scroll"><table class="tbl"><thead><tr><th>股票</th><th>买入</th><th>卖出</th><th class="n">收益</th></tr></thead><tbody>' +
      records.map(function(r){return '<tr'+rowCode(r.code)+'><td>'+esc(r.name || short(r.code))+'<span class="nm">'+esc(short(r.code))+'</span></td><td>'+esc(r.date)+'</td><td>'+esc(r.exit_date)+'</td><td class="n">'+pctc(r.ret,2)+'</td></tr>';}).join('') +
      '</tbody></table></div>' + (b.recent.length>15 ? '<p><button class="btn" data-btall="'+esc(d.id)+'">'+(all?'收起，只看最近 15 笔':'展开全部 '+b.recent.length+' 笔')+'</button></p>' : '') + '</section>';
  }

function viewAuditedStrategy(s,d) {
 var f=s.f,bt=d.backtest||{},fw=f.forward||{},id=esc(d.id),k=fKey(d),ind=useInd(d);
 var html=viewAuditedHistory(d)+'<section class="card"><h2>现有前向系统</h2><p>下方来自原前向记录与当日信号，未被本次历史复核修改；不可误认为已使用本次历史引擎运行。</p></section>';
    // 2. 今天 / 下一个交易日：现在能不能做
    var lk = liveKey(d), lv = (s.e6 || {}).live || {}, pd = s.plan_day, zn = fw.z_now, hold = filtHold(s, d), lob = lv.open && (lv.open[lk] || lv.open.f5), live = lv.day === pd && lob;
    html += '<section class="card"><h2>' + (live ? '今天' : '下一个交易日') + '<small>' + esc(md(pd)) + '（' + esc(wd(pd)) + '）</small></h2>';
    if (live) {
      var g = lob, p = lv.open.pick || {};
      html += '<p class="small muted">9:25 第 1 只：' + esc(p.name || short(p.code)) + (isNum(p.gap) ? '，开盘 ' + pctc(p.gap / 100, 2) : '') + '</p>' +
        '<div class="banner ' + (g.skip || g.error ? 'warn' : 'ok') + '"><b>' + esc(g.action || g.error || '') + '</b></div>' + f3Facts(g);
    } else {
      var zl;
      if (zn && isNum(zn.z)) {
        zl = esc(md(zn.date)) + ' 收盘大盘 z <b class="num">' + num(zn.z, 2) + '</b>：' + (zn.calm ?
          '在平稳段，<b>' + esc(md(pd)) + ' ' + id + ' 不做</b>，9:25 不用看。' :
          '不在平稳段，大盘这一条满足。9:25 看 E6 第 1 只：开盘没涨停' + (ind ? '、它所在行业昨天没有别的涨停' : '') +
          (isSpeed(d) ? '，就盯盘：' + speedTxt(d) + '就提前挂涨停价，没出现就摸板再挂。' : '，就设条件单。') +
          (isPeer(d) ? PEER_TXT + '。' : ''));
      } else {
        zl = '昨收大盘 z 还没算出来（台式机每个交易日 19:30 算完推上来）。';
      }
      html += '<p>' + zl + '</p>';
      if (hold) html += '<p>' + id + ' 现在拿着 <b>' + esc(hold.name || short(hold.code)) + '</b>（' + esc(md(hold.buy)) + ' 买），新信号跳过；14:50 看它封没封住。</p>';
      var top = ((s.e6 || {}).next || {}).top || [];
      if (top.length && !hold && !(zn && zn.calm)) {
        html += '<p class="small muted">昨天连板最高：' + top.slice(0, 5).map(function (r) { return esc(r.name || short(r.code)) + ' ' + esc(r.board) + ' 板'; }).join('、') +
          '。打分第 1 要 9:25 开盘后才知道。</p>';
      }
      html += '<p class="small muted">9:25:30 左右出结果，「今天」页选 ' + id + ' 和 E6 页都会显示。</p>';
    }
    html += '</section>';
    html += rankCard(d, lv);
    var ser = (fw.series || {})[d.id] || [], ok = ser.filter(isNum);
    html += '<section class="card"><h2>前向记录<small>' + esc(md(fw.start)) + ' 收盘为起点</small></h2>';
    if ((fw.dates || []).length >= 2 && ok.length >= 2) {
      html += '<div class="tiles"><div class="tile"><span>累计</span><b>' + pctc(ok[ok.length - 1] - 1, 1) + '</b></div><div class="tile"><span>最大回撤</span><b>' + pctc(maxDrawdown(ok), 1) + '</b></div></div>' +
        chart(ser, fw.dates.map(md), { base: 1, label: d.id + ' 前向记录', h: 120 });
    } else {
      html += '<p class="empty">' + esc((isSpeed(d) && fw[k + '_note']) || fw.note || '从下一个交易日起记录，每个交易日 19:30 记一次。') + '</p>';
    }
    var sg = fw[k + '_signals'] || [];
    if (sg.length && isSpeed(d)) {     // F5：按逐笔推断的买法结果
      html += '<h3 class="sub">每天的第 1 只，' + id + ' 怎么做的</h3><div class="scroll"><table class="tbl"><thead><tr><th>日期</th><th>第 1 只</th><th>' + id + '</th></tr></thead><tbody>' +
        sg.map(function (r) {
          var tag, why = '';
          if (!r.ok) { tag = '<span class="tag off">不做</span>'; why = (r.reasons || []).join('；'); }
          else if (r.l2 === '提前买') { tag = '<span class="tag open">提前买</span>'; why = isNum(r.disc) ? '比涨停价便宜 ' + pct(r.disc, 1) : ''; }
          else if (r.l2 === '摸板后买到') { tag = '<span class="tag open">摸板后买到</span>'; }
          else if (r.l2 === '待逐笔') { tag = '<span class="tag off">待逐笔</span>'; why = '条件满足，等这天的逐笔数据补算'; }
          else { tag = '<span class="tag off">' + esc(r.l2 || '没交易') + '</span>'; why = String(r.status || ''); }
          return '<tr' + rowCode(r.code) + '><td class="num">' + esc(md(r.date)) + '</td><td>' + esc(r.name || short(r.code)) +
            '<span class="nm">' + (isNum(r.z) ? 'z ' + num(r.z, 2) : '') + '</span></td><td class="wrap small">' + tag + ' ' + esc(why) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="small muted">买到没有、价钱多少按逐笔数据推断（挂单 3 秒后到，排不到就算没买到）' +
        (isPeer(d) ? '；"别的昨日涨停一只都没封"也按下单那一刻的逐笔数' : '') + '；逐笔数据现在到 ' + esc(md(fw[k + '_l2_last'])) + '。</p>';
    }
    if (sg.length && !isSpeed(d)) {
      html += '<h3 class="sub">每天的第 1 只，' + id + ' 怎么做的</h3><div class="scroll"><table class="tbl"><thead><tr><th>日期</th><th>第 1 只</th><th>' + id + '</th><th class="n">收益</th></tr></thead><tbody>' +
        sg.map(function (r) {
          var st = String(r.status || ''), tag, why;
          if (!r.ok) { tag = '<span class="tag off">不做</span>'; why = (r.reasons || []).join('；'); }
          else if (r.taken) { tag = '<span class="tag open">做了</span>'; why = st; }
          else if (/^(持有中|已卖出)/.test(st)) { tag = '<span class="tag off">跳过</span>'; why = '条件满足，但 ' + d.id + ' 当时拿着别的票'; }
          else { tag = '<span class="tag off">没交易</span>'; why = '条件满足，但' + st; }
          return '<tr' + rowCode(r.code) + '><td class="num">' + esc(md(r.date)) + '</td><td>' + esc(r.name || short(r.code)) +
            '<span class="nm">' + (ind && r.ind ? esc(r.ind) + ' · ' : '') + (isNum(r.z) ? 'z ' + num(r.z, 2) : '') + '</span></td>' +
            '<td class="wrap small">' + tag + ' ' + esc(why) + '</td>' +
            '<td class="n">' + (r.taken && isNum(r.ret) ? pctc(r.ret / 100, 1) : '—') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    html += isSpeed(d) ? '<p class="small muted">日子同 F4，从 E6 的前向记录里挑出符合条件的信号，按逐笔推断的买法' + (isPeer(d) ? '（再去掉下单时别的昨日涨停一只都没封的）' : '') +
      '另记一个全仓一只票的账户；逐笔数据下到哪天，就补算到哪天。</p></section>' :
      '<p class="small muted">从 E6 的前向记录里挑出符合' + (ind ? '两个条件' : '条件') + '的信号，另记一个全仓一只票的账户（数据到 ' + esc(md(fw.e6_data_date)) + '）。' +
      '“没交易”= 条件满足，但第 1 只开盘就涨停或盘中没摸到涨停价。</p></section>';

return html;
}
  function viewFilt(s, d) {
    if(d.backtest && d.backtest.audit) return viewAuditedStrategy(s,d);
    var f = s.f, bt = d.backtest || {}, t = bt.total || {}, e = bt.e6_total || {}, fw = f.forward || {}, c3 = d.cond || {}, id = esc(d.id), k = fKey(d), ind = useInd(d);
    var lo = num(c3.z_lo, 1), hi = '+' + num(c3.z_hi, 1);
    var html = '<section class="card"><h2>' + esc(d.name) + '</h2>' + allocBar(s, d, true) +
      '<div class="banner warn">' + esc(d.note || '候选，还没检验。') + '</div></section>';
    // 1. 信号怎么来：一步一步写全，不用再去翻 E6 页
    var steps = [
      '<b>候选</b>：昨天收盘涨停的主板非 ST 股（上市满 60 个交易日）。',
      '<b>选第 1 只</b>：9:25 开盘后，按“开盘涨幅名次 + 昨日连板名次”打分，只看第 1 只（就是 E6 的第 1 只），其余都不看。',
      (isF52(d) || isF54(d)) ? '<b>第 1 只开盘就涨停</b> → 看第 2 只：与它打分相同（并列第一）且开盘不是一字，就改买第 2 只（买法、卖法、仓位都不变，且这条不看大盘 z——平稳段也买）；替补还拿着的时候出现新的可买信号（只换正常的第 1 只，替补之间不互换），等新票真正成交那一刻再卖替补（用替补当时的价），卖完立刻买新票；否则今天不做。'
        : '<b>第 1 只开盘就涨停</b> → 今天不做（不排队、不追回封）。'];
    if (ind) steps.push('<b>看行业</b>：第 1 只所在的申万一级行业，昨天还有别的票收盘涨停 → 今天不做。');
    steps.push('<b>看大盘</b>：昨天收盘的大盘 z 在 ' + lo + ' ～ ' + hi + ' 之间（平稳段）→ 今天不做；低于 ' + lo + '（偏弱）或不低于 ' + hi + '（偏强、过热）才做。' +
      (ind ? '' : '不看行业。') + 'z 就是「市场」页的大盘恐慌程度。');
    if (isF54(d)) steps.push('<b>看昨日 M1.4</b>：信号日前一交易日收盘算出的 M1.4 阶段（0–100 分 × 日变化的六个互斥阶段：冰点/修复/平稳/升温/高潮/退潮；无确认、当天直接出）。如果第 1 只（或并列替补）同时满足“行业昨天还有涨停 + 今日开幅比昨日低≥2点”，且昨日 M1.4 是 修复/平稳/升温/退潮 → 今天不做；冰点/高潮不过滤，阶段为空也不过滤。逐阶段看拥挤+分歧：修复 −6.8%、平稳 −5.7%、升温 −1.1% 最差（滤），冰点 +10.3% 反而最好（不滤）。M1.4 从 2019 起，2017–18 无阶段。');
    if (isSpeed(d)) {
      steps.push('<b>买（和 F4 不一样的地方）</b>：上面都过了，就盯盘——摸到涨停之前，一旦' + speedTxt(d) + '（都按昨收算，比如昨收 10 元：价格 ≥ 10.70，且 30 秒内涨了 ≥ 0.30 元），' +
        '马上以涨停价挂买单，金额 = 全部可用资金。一直没出现，就照 F4 等最新价 ≥ 涨停价再以涨停价买（可以先设好这张云条件单兜底）。盘中没摸到涨停价也没提前触发，这天没交易。');
      steps.push('<b>为什么提前</b>：封得快的票，摸板后 3 秒再挂单常常已经排不上；涨得急的时候提前几秒挂，能多买到这种票，买价也平均低 1% 左右。' +
        '代价是偶尔提前买进了、当天却没涨停。同花顺云条件单设不了"30 秒涨 3 个点"，要自己看盘或用程序。');
      if (isPeer(d)) {
        steps.push('<b>下单前再看一眼（和 F5 不一样的地方）</b>：' + PEER_TXT + '。只看"此刻封在涨停价上"的：最新价等于它自己的涨停价、买一挂着涨停价。' +
          '道理：要买的这只在冲板，别的昨日涨停股一只都没封住，说明当天接力的钱很弱，冲上去也容易被砸开。' +
          '2023–2026 年的逐笔里这种情况 17 笔，每笔 −1.5%（当天封住只有 47%），其余 78 笔每笔 +6.3%。' +
          '<b>但在没用过的 2017–2022 年上检验，结果反过来</b>：一只都没封的 70 笔每笔 +4.5%，照买的 138 笔 +2.3%（p 0.82），这条不成立，只作对照。');
      }
    } else {
      steps.push('<b>买</b>：上面都过了，就设一张云条件单：最新价 ≥ 涨停价时以涨停价买入，金额 = 全部可用资金，当天有效。盘中没摸到涨停价就不会买，这天没交易。');
    }
    if (isSpeed(d)) {
      steps.push('<b>卖（10-28 起）</b>：买入后从下一个交易日起，每天 14:50 看一眼：还封在涨停（买一在涨停价、卖一没挂单）就接着拿，没封住就马上卖，不等收盘；' +
        '最多拿 5 天，第 5 天 14:50 直接卖。回测 2020 年起按 14:50 那一刻的价格算（2017–2019 年没有分钟线，照收盘算）。' +
        '这一改是在用过的 2020–2026 年数据上看的（14:50 卖和收盘卖每笔差不到 0.3 个点、回撤略小），不是正式检验。');
    } else {
      steps.push('<b>卖</b>：买入后每个交易日 14:50 看一眼：还封在涨停（买一在涨停价、卖一没挂单）就接着拿，没封住就收盘前卖；最多拿 5 天。');
    }
    if (isVol(d)) {
      steps.push('<b>多一条卖法（和 F5 不一样的地方）</b>：持仓日 9:30 起每分钟看，一旦' + volTxt(d) + '，就马上卖（不等 14:50）。' +
        '"前 5 个交易日"往前最多找 20 天，去掉一字板（全天最高 = 最低）和量很少的日子（不到这 20 天日量中位的 0.3 倍），少于 3 天就这天不用这一条。' +
        '道理：开板了、量又是平时同一时间的好几倍，多半是在出货。2020–2026 年的逐笔里，累计量比 > 5 的 7 笔全部卖对、平均少亏 8.6 个点；' +
        '<b>只到 4～5 倍的 7 笔不行</b>（两笔卖掉后又涨了 18% 和 36%）。门槛是看着这几笔定的，次数太少，没检验过。现在没有盘中提醒，要自己看量。');
    }
    steps.push('<b>仓位</b>：全部钱只拿一只票；拿着的时候来的信号跳过，卖出当天来的也跳过（钱收盘才回来）。没有 D4 那份，不调仓。');
    html += '<section class="card"><h2>信号怎么来<small>每个交易日最多 1 个</small></h2><ol class="steps small">' +
      steps.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol></section>';
    // 2. 今天 / 下一个交易日：现在能不能做
    var lk = liveKey(d), lv = (s.e6 || {}).live || {}, pd = s.plan_day, zn = fw.z_now, hold = filtHold(s, d), lob = lv.open && (lv.open[lk] || lv.open.f5), live = lv.day === pd && lob;
    html += '<section class="card"><h2>' + (live ? '今天' : '下一个交易日') + '<small>' + esc(md(pd)) + '（' + esc(wd(pd)) + '）</small></h2>';
    if (live) {
      var g = lob, p = lv.open.pick || {};
      html += '<p class="small muted">9:25 第 1 只：' + esc(p.name || short(p.code)) + (isNum(p.gap) ? '，开盘 ' + pctc(p.gap / 100, 2) : '') + '</p>' +
        '<div class="banner ' + (g.skip || g.error ? 'warn' : 'ok') + '"><b>' + esc(g.action || g.error || '') + '</b></div>' + f3Facts(g);
    } else {
      var zl;
      if (zn && isNum(zn.z)) {
        zl = esc(md(zn.date)) + ' 收盘大盘 z <b class="num">' + num(zn.z, 2) + '</b>：' + (zn.calm ?
          '在平稳段，<b>' + esc(md(pd)) + ' ' + id + ' 不做</b>，9:25 不用看。' :
          '不在平稳段，大盘这一条满足。9:25 看 E6 第 1 只：开盘没涨停' + (ind ? '、它所在行业昨天没有别的涨停' : '') +
          (isSpeed(d) ? '，就盯盘：' + speedTxt(d) + '就提前挂涨停价，没出现就摸板再挂。' : '，就设条件单。') +
          (isPeer(d) ? PEER_TXT + '。' : ''));
      } else {
        zl = '昨收大盘 z 还没算出来（台式机每个交易日 19:30 算完推上来）。';
      }
      html += '<p>' + zl + '</p>';
      if (hold) html += '<p>' + id + ' 现在拿着 <b>' + esc(hold.name || short(hold.code)) + '</b>（' + esc(md(hold.buy)) + ' 买），新信号跳过；14:50 看它封没封住。</p>';
      var top = ((s.e6 || {}).next || {}).top || [];
      if (top.length && !hold && !(zn && zn.calm)) {
        html += '<p class="small muted">昨天连板最高：' + top.slice(0, 5).map(function (r) { return esc(r.name || short(r.code)) + ' ' + esc(r.board) + ' 板'; }).join('、') +
          '。打分第 1 要 9:25 开盘后才知道。</p>';
      }
      html += '<p class="small muted">9:25:30 左右出结果，「今天」页选 ' + id + ' 和 E6 页都会显示。</p>';
    }
    html += '</section>';
    html += rankCard(d, lv);
    var ser = (fw.series || {})[d.id] || [], ok = ser.filter(isNum);
    html += '<section class="card"><h2>前向记录<small>' + esc(md(fw.start)) + ' 收盘为起点</small></h2>';
    if ((fw.dates || []).length >= 2 && ok.length >= 2) {
      html += '<div class="tiles"><div class="tile"><span>累计</span><b>' + pctc(ok[ok.length - 1] - 1, 1) + '</b></div><div class="tile"><span>最大回撤</span><b>' + pctc(maxDrawdown(ok), 1) + '</b></div></div>' +
        chart(ser, fw.dates.map(md), { base: 1, label: d.id + ' 前向记录', h: 120 });
    } else {
      html += '<p class="empty">' + esc((isSpeed(d) && fw[k + '_note']) || fw.note || '从下一个交易日起记录，每个交易日 19:30 记一次。') + '</p>';
    }
    var sg = fw[k + '_signals'] || [];
    if (sg.length && isSpeed(d)) {     // F5：按逐笔推断的买法结果
      html += '<h3 class="sub">每天的第 1 只，' + id + ' 怎么做的</h3><div class="scroll"><table class="tbl"><thead><tr><th>日期</th><th>第 1 只</th><th>' + id + '</th></tr></thead><tbody>' +
        sg.map(function (r) {
          var tag, why = '';
          if (!r.ok) { tag = '<span class="tag off">不做</span>'; why = (r.reasons || []).join('；'); }
          else if (r.l2 === '提前买') { tag = '<span class="tag open">提前买</span>'; why = isNum(r.disc) ? '比涨停价便宜 ' + pct(r.disc, 1) : ''; }
          else if (r.l2 === '摸板后买到') { tag = '<span class="tag open">摸板后买到</span>'; }
          else if (r.l2 === '待逐笔') { tag = '<span class="tag off">待逐笔</span>'; why = '条件满足，等这天的逐笔数据补算'; }
          else { tag = '<span class="tag off">' + esc(r.l2 || '没交易') + '</span>'; why = String(r.status || ''); }
          return '<tr' + rowCode(r.code) + '><td class="num">' + esc(md(r.date)) + '</td><td>' + esc(r.name || short(r.code)) +
            '<span class="nm">' + (isNum(r.z) ? 'z ' + num(r.z, 2) : '') + '</span></td><td class="wrap small">' + tag + ' ' + esc(why) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="small muted">买到没有、价钱多少按逐笔数据推断（挂单 3 秒后到，排不到就算没买到）' +
        (isPeer(d) ? '；"别的昨日涨停一只都没封"也按下单那一刻的逐笔数' : '') + '；逐笔数据现在到 ' + esc(md(fw[k + '_l2_last'])) + '。</p>';
    }
    if (sg.length && !isSpeed(d)) {
      html += '<h3 class="sub">每天的第 1 只，' + id + ' 怎么做的</h3><div class="scroll"><table class="tbl"><thead><tr><th>日期</th><th>第 1 只</th><th>' + id + '</th><th class="n">收益</th></tr></thead><tbody>' +
        sg.map(function (r) {
          var st = String(r.status || ''), tag, why;
          if (!r.ok) { tag = '<span class="tag off">不做</span>'; why = (r.reasons || []).join('；'); }
          else if (r.taken) { tag = '<span class="tag open">做了</span>'; why = st; }
          else if (/^(持有中|已卖出)/.test(st)) { tag = '<span class="tag off">跳过</span>'; why = '条件满足，但 ' + d.id + ' 当时拿着别的票'; }
          else { tag = '<span class="tag off">没交易</span>'; why = '条件满足，但' + st; }
          return '<tr' + rowCode(r.code) + '><td class="num">' + esc(md(r.date)) + '</td><td>' + esc(r.name || short(r.code)) +
            '<span class="nm">' + (ind && r.ind ? esc(r.ind) + ' · ' : '') + (isNum(r.z) ? 'z ' + num(r.z, 2) : '') + '</span></td>' +
            '<td class="wrap small">' + tag + ' ' + esc(why) + '</td>' +
            '<td class="n">' + (r.taken && isNum(r.ret) ? pctc(r.ret / 100, 1) : '—') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    html += isSpeed(d) ? '<p class="small muted">日子同 F4，从 E6 的前向记录里挑出符合条件的信号，按逐笔推断的买法' + (isPeer(d) ? '（再去掉下单时别的昨日涨停一只都没封的）' : '') +
      '另记一个全仓一只票的账户；逐笔数据下到哪天，就补算到哪天。</p></section>' :
      '<p class="small muted">从 E6 的前向记录里挑出符合' + (ind ? '两个条件' : '条件') + '的信号，另记一个全仓一只票的账户（数据到 ' + esc(md(fw.e6_data_date)) + '）。' +
      '“没交易”= 条件满足，但第 1 只开盘就涨停或盘中没摸到涨停价。</p></section>';
    if (bt.model) return html + viewAuditedHistory(d);
    // 回测里做过的笔：默认最近 15 笔，可展开全部（快照 10-27 起带全部笔）
    var rcAll = bt.recent || [], showAll = !!(state.btAll && state.btAll[d.id]), N_RC = 15;
    var rc = showAll ? rcAll : rcAll.slice(0, N_RC);
    if (rc.length) {
      html += '<section class="card"><h2>' + (showAll ? '回测里做过的全部 ' : '回测里最近做过的 ') + rc.length + ' 笔<small>全仓一只票，到 ' + esc(md(bt.last)) + '</small></h2><div class="scroll"><table class="tbl"><thead><tr>' +
        '<th>买入日</th><th>股票</th>' + (isSpeed(d) ? '<th>买法</th>' : '') + '<th class="n">昨收 z</th><th class="n">收益</th></tr></thead><tbody>' +
        rc.map(function (r) {
          return '<tr' + rowCode(r.code) + '><td class="num">' + esc(String(r.date || '').slice(2)) + '</td><td>' + esc(r.name || short(r.code)) +
            (ind && r.ind ? '<span class="nm">' + esc(r.ind) + '</span>' : '') + '</td>' +
            (isSpeed(d) ? '<td class="small">' + esc(r.how || '—') + (r.how === '提前' && isNum(r.disc) ? '<span class="nm">便宜 ' + pct(r.disc, 1) + '</span>' : '') +
              (r.vol ? ' <span class="tag sell">放量卖</span>' : '') + '</td>' : '') +
            '<td class="n num">' + (isNum(r.z) ? num(r.z, 2) : '—') + '</td><td class="n">' + pctc(r.ret, 1) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="small muted">' + (isSpeed(d) ? '买法和价钱按逐笔推断：“提前”= ' + speedTxt(d) + '后 3 秒挂涨停价买到，“便宜”是买价比涨停价低多少；“摸板后”= 没提前触发，摸板后 3 秒挂单买到。' +
          '连板就拿最多 5 天、扣 0.25%。' : '收益按摸板涨停价买到、连板就拿最多 5 天、扣 0.25% 算。') + '日期是 年-月-日。</p>' +
        (rcAll.length > N_RC ? '<p><button class="btn" data-btall="' + id + '">' + (showAll ? '收起，只看最近 ' + N_RC + ' 笔' : '展开全部 ' + rcAll.length + ' 笔') + '</button></p>' : '') +
        '</section>';
    }
    var p100 = function (v, dgt) { return isNum(v) ? pctc(v, dgt == null ? 1 : dgt) : '—'; };
    html += '<section class="card"><h2>原登记回测<small>' + esc(ym(bt.first)) + ' 至 ' + esc(ym(bt.last)) + '，对数刻度</small></h2><div class="tiles">' +
      '<div class="tile"><span>年化</span><b>' + p100(t.cagr,2) + '</b></div><div class="tile"><span>最大回撤</span><b>' + p100(t.mdd,2) + '</b></div>' +
      '<div class="tile"><span>年化 ÷ 回撤</span><b class="num">' + num(t.calmar, 2) + '</b></div><div class="tile"><span>最长没创新高</span><b class="num">' + esc(t.uw_days == null ? '—' : t.uw_days) + ' 天</b></div>' +
      '<div class="tile"><span>信号</span><b class="num">' + esc(bt.n_signals == null ? '—' : bt.n_signals) + '<span class="nm"> / E6 ' + esc(bt.n_e6_signals == null ? '—' : bt.n_e6_signals) + '</span></b></div>' +
      '<div class="tile"><span>每笔 / 胜率</span><b>' + p100(bt.per_trade) + '<span class="nm"> / ' + (isNum(bt.win) ? (bt.win * 100).toFixed(0) + '%' : '—') + '</span></b></div></div>' +
      (function () {
        var ev = eqZoom(bt, d.id);
        return chart(ev.eq, ev.ds.map(ym), { base: 1, log: true, label: d.id + ' 回测', h: 150, fmt: function (v) { return v >= 1e4 ? (v / 1e4).toFixed(1) + '万' : xmult(v); },
          tips: ev.ds.map(function (x, i) { return ym(x) + '：' + xmult(ev.eq[i]); }) }) + eqZoomNote(d.id, ev);
      })();
    var c2 = function (x) { x = x || {}; return pctc(x.cagr, 0) + '<span class="nm">回撤 ' + pct(x.mdd, 0) + '</span>'; };
    var cmp = (isPeer(d) || isVol(d)) ? 'F5 同口径' : isSpeed(d) ? 'F4 同口径' : 'E6 全仓';
    if (isSpeed(d)) {
      var it2 = bt.ideal_total || {};
      html += '<p class="small">' + (isVol(d) ? '持仓日开板放巨量、提前卖掉的 <b class="num">' + esc(bt.n_volsell == null ? '—' : bt.n_volsell) + '</b> 笔（F5 会照 14:50 规则拿）。' : '') + (isPeer(d) ? '下单时别的昨日涨停一只都没封、没买的 <b class="num">' + esc(bt.n_skip == null ? '—' : bt.n_skip) + '</b> 次（F5 会买）。' : '') + '提前买 <b class="num">' + esc(bt.n_early == null ? '—' : bt.n_early) + '</b> 次（其中当天没摸到涨停 ' + esc(bt.n_early_notouch == null ? '—' : bt.n_early_notouch) +
        ' 次；摸板后 3 秒本来排不上、提前才买到的 ' + esc(bt.n_grab == null ? '—' : bt.n_grab) + ' 次）。对照：' + esc(bt.cmp_label || 'F4') + ' 年化 ' + p100(e.cagr) + '、回撤 ' + p100(e.mdd) +
        '；F4 理想成交（摸板就按涨停价买到）年化 ' + p100(it2.cagr) + '、回撤 ' + p100(it2.mdd) + '。</p>';
    }
    html += '<div class="scroll"><table class="tbl"><thead><tr><th>阶段</th><th class="n">' + id + '</th><th class="n">' + cmp + '</th></tr></thead><tbody>' +
      (bt.segs || []).map(function (g) { return '<tr><td class="num">' + esc(g.label) + '</td><td class="n">' + c2(g.f) + '</td><td class="n">' + c2(g.e6) + '</td></tr>'; }).join('') +
      '<tr><td>全程</td><td class="n">' + c2(t) + '</td><td class="n">' + c2(e) + '</td></tr></tbody></table></div>';
    var ys = bt.years || [];
    if (ys.length) {
      html += '<h3 class="sub">每年</h3><div class="scroll"><table class="tbl"><thead><tr><th>年</th><th class="n">' + id + '</th><th class="n">' + cmp + '</th></tr></thead><tbody>' +
        ys.slice().reverse().map(function (y) { return yRow(d.id, y.year, '<td class="num">' + esc(y.year) + '</td><td class="n">' + pctc(y.f, 1) + '<span class="nm">回撤 ' + pct(y.f_mdd, 0) + '</span></td><td class="n">' + pctc(y.e6, 1) + '</td>'); }).join('') +
        '</tbody></table></div>';
    }
    html += isSpeed(d) ?
      '<p class="small muted">只算有逐笔数据的日子（' + esc(ym(bt.first)) + ' 到 ' + esc(md(bt.l2_last)) + '；2017–2022 年是 10-27 补上的，那几年也是做检验用的数据）。' +
      '成交按逐笔推断：挂单 3 秒后到，排不到就算没买到（记 0），不是理想成交；' +
      (isPeer(d) ? '“F5 同口径”是 F5 同样按逐笔推断、不看别的涨停封没封。"封着"按下单那一刻之前的最后一笔成交 ≥ 它自己的涨停价算。' +
        '这条规则是在 2023–2026 年上找出来的，预先登记后在 2017–2022 年的逐笔上检验了一次：没通过。' :
        isVol(d) ? '“F5 同口径”是 F5 同样按逐笔推断、只用 14:50 规则卖。量比按今天和前几天的逐笔算，只用在逐笔里都有这只票的持仓日（其余照 F5）；' +
          '卖价按触发那一分钟末的最新成交价，没算滑点。' :
        '“F4 同口径”是 F4 摸板后 3 秒挂单、同样按逐笔推断。') + '买卖合计扣 0.25%、空仓不计息，没算容量。最长没创新高按交易日数。</p></section>' :
      '<p class="small muted">理想成交（摸板按涨停价买到）、买卖合计扣 0.25%、空仓不计息，没算容量。' + (useInd(d) ? '行业是现在的申万一级分类，涨停按收盘算。' : '') + '最长没创新高按交易日数。</p></section>';
    html += '<section class="card"><h2>组成</h2><p class="small">' + id + ' 的买卖都来自 E6，' +
      (isVol(d) ? '日子、买法和 14:50 卖法同 F5，再多一条：持仓日开板放巨量就提前卖' :
        isPeer(d) ? '日子和买法同 F5（大盘平稳段不做、30 秒涨速提前挂涨停价），再多一条：下单时别的昨日涨停一只都没封就不买' :
        isSpeed(d) ? '日子同 F4（大盘平稳段不做），买法换成 30 秒涨速提前挂涨停价' : useInd(d) ? '只是多了两个条件' : '只是大盘平稳段不做') +
      '：</p><div class="btn-row"><button class="btn" data-open="e6">E6 龙头扫板</button>' + (isSpeed(d) ? '<button class="btn" data-open="F4">F4</button>' : '') +
      ((isPeer(d) || isVol(d)) ? '<button class="btn" data-open="F5">F5</button>' : '') + '</div></section>';
    return html;
  }
  function detailTitle(s, id) {
    if(id==='f-catalog')return '条件代号';
    if(catalogRecords(s)[id])return accountLabel(s,id);
    if (id === 'F7-2') return 'F7-2';
    if (id === 'F7-6') return 'F7-6';
    if (id === 'F7-4' || id === 'F7-5') return id;
    if (F_IDS.indexOf(id) >= 0) return id;
    if (id === 'e6') return accountLabel(s,'e6full','E6 龙头扫板 · 全仓');
    if (s.site_comparison && s.site_comparison.rows[id]) return accountLabel(s,id,s.site_comparison.rows[id].label);
    if (id === 'guide') return '说明';
    var row=researchRows(s)[id];
    return accountLabel(s,id,(row && row.label)||(s.labels||{})[id]||id);
  }

  var annualPeer = {};
  var defaultPeers = {
    'F7-3':'f73_base','F5-5':'F5-4','F7-2':'F7-1',
    F1:'F2', F2:'F1', F3:'F4', F4:'F3', F5:'F4', 'F5-1':'F5', 'F5-2':'F5-1',
    'F5-3':'F5-2', 'F5-4':'F5-2', F6:'F5', F7:'F7-1', 'F7-1':'v17d4', F8:'F7', 'F8-1':'F7-1',
    e6full:'e6six', e6six:'e6full', E6Ufull:'e6full', E6Usix:'e6six', E6bfull:'e6full', E6bsix:'e6six', market:'industry', industry:'market', fusion:'fusion1',
    fusion1:'fusion', fusion2:'fusion1', fusion3:'fusion2', fusion4:'fusion3'
  };

  function commonBasis(id) {
    if (id.indexOf('E6b') === 0) return '前向品种研究 · 同批等权，日线开盘价';
    if (id.indexOf('E6U') === 0) return '前向品种研究 · 行业唯一最高板，日线触板价';
    if (id === 'F1' || id === 'F2') return '月度权重指数 · 腿内扣费，调权无搬仓费';
    if (id === 'market') return '日线开收盘 · 登记上限 2 倍融资';
    if (id === 'industry' || id.indexOf('fusion') === 0) return '日线开收盘 · 单倍账户';
    if (id==='F5-4') return '逐笔小单 · 初始20万元';
    if (id==='F5-5') return 'v17 主仓 · 前收高潮过滤';
    if (['F3','F4','e6full','e6six'].indexOf(id) >= 0) return '日线触板价买入 · 条件退出价';
    if (['F5','F5-1','F5-2','F5-3','F5-4','F5-5','f73_pure','F6'].indexOf(id) >= 0) return 'v17 逐笔小单回放';
    var def=catalogRecords(state.snap||{})[id]||{};
    if(def.basis)return String(def.basis);
    if(!['F7','F7-1','F7-2','F7-3','F7-4','F7-5','F7-6','F8','F8-1','v17d4','v17etf','f73_base'].includes(id))
      return '成交口径待登记';
    return 'v17 主腿 · D4 按可用行情成交' +
      (['F8','F8-1','v17etf'].indexOf(id) >= 0 ? ' · ETF 09:30 开盘变现' : '');
  }

  function commonPeriod(c) {
    return esc(c.first) + ' 至 ' + esc(c.last) + ' · ' + esc(c.days) + ' 个交易日 · 初始 20 万元';
  }

  // 快照之外本地补算的策略（v17 盘口，同窗同口径）：F7-2
  var returnsSort='cagr';
  function rankValue(row,year){
    return returnsSort==='year'?(row.annual||{})[year]:row[returnsSort];
  }
  function commonOverview(s) {
    return '<section class="card p2-focus"><h2>组合与转债专项回放</h2><p>各组与上一版对比，区间和资金口径不同。</p><div class="p2-links"><a href="#P7">P7 规则与回测</a><a href="#P6">P6 B 对 P5</a><a href="#P5">P5 对 P4</a><a href="#P2">P2 对 P1</a><a href="#G4">G4 对 G1</a></div></section>'+sameWindow(s);
  }
  function sameWindow(s) {
    var c = s.site_comparison;
    if (!c) return '<section class="card"><p>联网刷新后可查看全站同窗回测。</p></section>';
    var rows = researchRows(s);
    var year=c.last.slice(0,4);
    function group(ids) { return ids
      .sort(function (a,b) {
        var av=rankValue(rows[a],year),bv=rankValue(rows[b],year);
        if(isNum(av) && isNum(bv) && av!==bv)return bv-av;
        if(isNum(av)!==isNum(bv))return isNum(av)?-1:1;
        return a.localeCompare(b,'en',{numeric:true});
      })
      .map(function (id) {
        var a = rows[id], page = id === 'e6full' ? 'e6' : id;
        var basis = ((s.f_catalog||{}).accounts||{})[id] ? commonBasis(id)+' · 专项费用' : commonBasis(id);
        return '<tr><td><button class="link" data-open="' + esc(page) + '">' + esc(accountLabel(s,id,a.label)) +
          '</button><span class="nm">' + esc(basis) + '</span></td><td class="n">' +
          pctc(a.cagr,2) + '</td><td class="n">' + pct(a.mdd,2) + '</td><td class="n">'+pctc((a.annual||{})[year],2)+'</td></tr>';
      }).join(''); }
    var research=(s.f_catalog||{}).accounts||{};
    var ids=Object.keys(rows).filter(function(id){return rows[id].kind!=='control';});
    var body='<tr><th colspan="4">统一费用账本 · 历史模拟</th></tr>'+group(ids.filter(function(id){return !research[id];}))+
      '<tr><th colspan="4">专项账户 · 各自费用与成交假设</th></tr>'+group(ids.filter(function(id){return !!research[id];}));
    var studies=Object.entries(catalogRecords(s)).filter(function(pair){return pair[1].study;});
    var separate=studies.length?'<section class="card"><h2>其他区间的专项回测</h2><div class="scroll"><table class="tbl"><thead><tr><th>策略与区间</th><th>扣费年化</th><th>最大回撤</th></tr></thead><tbody>'+studies.map(function(pair){
      var id=pair[0],test=pair[1].study,row=test.rows[1];
      return '<tr><td><button class="link" data-open="'+esc(id)+'">'+esc(accountLabel(s,id))+'</button><span class="nm">'+esc(id==='P1'?'全闲钱模拟年化 · '+test.model:test.model)+' · '+esc(test.first)+' 至 '+esc(test.last)+'</span></td><td>'+pct(row.cagr,2)+'</td><td>'+pct(row.mdd,2)+'</td></tr>';
    }).join('')+'</tbody></table></div></section>':'';
    return '<section class="card"><h2>全站同窗回测</h2><p class="small">' + commonPeriod(c) + (s.data_date && c.last<s.data_date ? ' · 行情已至 '+esc(s.data_date)+'，回测等待更新' : '') +
      '</p><p class="small muted">新增期间逐日接续现金和持仓。D4 按收盘数据重建，7 个可比日中有 5 日的计划名单与当时留档不同。F 系列主腿按小单模型估算成交，有限盘口结果见 F5-4。</p><label class="annual-pick">组内排序 <select data-return-sort>'+[['cagr','扣费年化：高到低'],['mdd','最大回撤：浅到深'],['year',year+'年内收益：高到低']].map(function(o){return '<option value="'+o[0]+'"'+(o[0]===returnsSort?' selected':'')+'>'+esc(o[1])+'</option>';}).join('')+'</select></label><div class="scroll"><table class="tbl"><thead><tr><th>策略</th><th class="n">扣费年化</th>' +
      '<th class="n">最大回撤</th><th class="n">'+esc(year)+'年内收益</th></tr></thead><tbody>' + body + '</tbody></table></div>'+capacitySummary(s)+'</section>'+separate;
  }

  function annualComparison(s, detail, includeChart) {
    var c = s.site_comparison;
    if (!c || c.schema !== 'niuniu-site-common-1') return '<section class="card"><h2>同窗收益对比</h2><p>请联网刷新，获取完整同窗回测。</p></section>';
    var id = detail === 'e6' ? 'e6full' : detail, rows = researchRows(s), own = rows[id];
    if (!own) return '';
    var peers = Object.keys(rows).filter(function (key) {return key !== id;});
    var definition=catalogRecords(s)[id]||{};
    var selected=[annualPeer[id],definition.defaultPeer,defaultPeers[id],definition.base].find(function(k){return peers.includes(k);});
    if(annualPeer[id]==='')selected=null;
    var peer = selected?rows[selected]:null, key = 'common-'+id;
    var options = '<option value=""'+(!selected?' selected':'')+'>选择对照账户</option>'+peers.map(function (k) {
      return '<option value="' + esc(k) + '"' + (k===selected?' selected':'') + '>' + esc(accountLabel(s,k,rows[k].label)) + '</option>';
    }).join('');
    function delta(a,b) {
      if(!isNum(a)||!isNum(b))return '—';
      var diff = Math.round((a-b)*10000)/100;
      return (diff>0?'+':'') + diff.toFixed(2);
    }
    var ahead=0,behind=0,tied=0;
    var annual = Object.keys(c.periods).sort().reverse().map(function (year) {
      var span = c.periods[year];
      if (peer && span[0].slice(5,7)==='01' && span[1].slice(5,7)==='12') {
        var difference=Number(delta(own.annual[year],peer.annual[year]));
        if (difference>0) ahead++; else if (difference<0) behind++; else tied++;
      }
      var label = year + (year === c.last.slice(0,4) ? '<span class="nm">' + esc(span[0].slice(5)) + ' 至 ' + esc(span[1].slice(5)) + '</span>' : '');
      return yRow(key,Number(year),'<td>'+label+'</td><td class="n">'+pctc(own.annual[year],2)+
        '</td><td class="n">'+pctc(peer && peer.annual[year],2)+'</td><td class="n">'+delta(own.annual[year],peer && peer.annual[year])+'</td>');
    }).join('');
    var zoom=eqZoom({dates:c.dates,equity:own.equity},key);
    return '<section class="card" data-annual-card><h2>同窗收益对比</h2><p class="small">'+commonPeriod(c)+'</p>'+
      ((catalogRecords(s)[id] || {}).defaultPeer ? '<p class="small">默认对照由策略登记指定。差值为两账户收益差，费用及 D4 资金到账、撮合时点也可能影响结果。</p>' : '')+'<label class="annual-pick">'+esc(own.label)+' 对比 <select data-annual-peer="'+esc(id)+'">'+options+'</select></label>'+
      '<div class="scroll"><table class="tbl"><thead><tr><th>区间</th><th class="n">'+esc(own.label)+'</th><th class="n">'+
      (peer?esc(accountLabel(s,selected,peer.label)):'对照')+'</th><th class="n">差值<span class="nm">百分点</span></th></tr></thead><tbody>'+
      '<tr><th>全期年化</th><td class="n">'+pctc(own.cagr,2)+'</td><td class="n">'+pctc(peer && peer.cagr,2)+'</td><td class="n">'+
      delta(own.cagr,peer && peer.cagr)+'</td></tr>'+annual+'</tbody></table></div>'+
      '<p class="small">'+(peer?'完整年度领先 '+ahead+' 年、落后 '+behind+' 年'+(tied?'、持平 '+tied+' 年':'')+'。':'')+'全期按实际日历跨度计算复合年化。每年按上年末权益计算，末年显示截至 '+esc(c.last)+' 的区间收益。</p>'+
      '<p class="small muted">'+esc(accountLabel(s,id,own.label))+' · '+esc(commonBasis(id))+(peer?'<br>'+esc(accountLabel(s,selected,peer.label))+' · '+esc(commonBasis(selected)):'')+'</p>'+(peer?losses(own,peer,c.dates):'')+'</section>'+
      (includeChart === false ? '' : '<section class="card"><h3>'+esc(own.label)+' 同窗净值</h3>'+
      chart(zoom.eq,zoom.ds,{base:1,log:true,label:own.label+' 同窗净值',fmt:xmult})+eqZoomNote(key,zoom)+'</section>');
  }

  function capacitySummary(s) {
    var x=((s.f_catalog||{}).capacityChecks||{})['F5-4'];
    if (!x || !isNum(x.cagr)) return '';
    return '<div data-capacity-summary><h3>同一策略的盘口回放</h3><p><button class="link" data-open="F5-4">F5-4 · 可见盘口</button> · 初始 '+esc(x.capital/10000)+' 万元 · 截至 '+esc(x.last)+'</p><p>扣费年化 '+pctc(x.cagr,2)+' · 最大回撤 '+pct(x.mdd,2)+'</p></div>';
  }
  function capacityCheck(s) {
    var x=((s.f_catalog||{}).capacityChecks||{})['F5-4'];
    if (!x) return '';
    var result=isNum(x.cagr) ? '扣费年化 '+pct(x.cagr,2)+'，最大回撤 '+pct(Math.abs(x.mdd),2)+'。' : '该情景尚无完整区间年化。';
    return '<section class="card"><h2>F5-4 · 成交数量核验</h2>'+((s.site_comparison||{}).rows && s.site_comparison.rows['F5-4'] ? '<p><b>F5-4 · 逐笔小单</b> · 初始20万元 · 截至 '+esc(s.site_comparison.last)+' · 扣费年化 '+pctc(s.site_comparison.rows['F5-4'].cagr,2)+'</p>' : '')+'<p><b>F5-4 · 日更原账</b>以 '+esc(x.dailyCapital/10000)+' 万元起步，截至 '+esc(x.dailyLast)+' 年化 '+pct(x.dailyCagr,2)+'。142 笔闭仓中有 60 笔至少一侧超过全天成交量。广百 11 月 18、19 日继续持有，20 日的 5.90 元退出价经逐笔核对。</p>'+
      '<p><b>F5-4 · 可见盘口</b>以 '+esc(x.capital/10000)+' 万元起步，普通单与换股单每档最多按显示量的一半成交，余单不计排队成交。'+esc(x.first)+' 至 '+esc(x.last)+' 共 '+esc(x.days)+' 个交易日。'+esc(result)+(isNum(x.newOrderQuantity)?' 广百委托 '+esc(x.newOrderQuantity.toLocaleString())+' 股，当日成交 0 股。':'')+'</p>'+
      '<p class="small muted">另一路按盘口和队列撮合，最后完整日期为 '+esc(x.strictLast)+'，下一笔卖单无法确认前方排队量。两项研究使用各自的资金与撮合假设。</p></section>';
  }
  function halfHistory(s,id) {
    var row=((s.f_catalog||{}).accounts||{})[id];
    var history=row ? '<p>年化 '+pct(row.cagr,2)+' · 最大回撤 '+pct(Math.abs(row.mdd),2)+'</p>' : '';
    return formulaCard(s,id)+'<section class="card"><h2>历史研究账户</h2>'+history+
      '<p>20 万元起步，回放至 '+esc((row && row.last)||s.site_comparison.last)+'。D4 按此前收盘信号重建候选，按 09:35 前可用资金参与 09:40 撮合，跨期持仓按原定到期日处理。</p></section>';
  }
  var tradeLegs = Object.create(null), tradeQueries=Object.create(null);
  function updateTradeResults(section){
    var next=document.createElement('template');
    next.innerHTML=recentTrades(state.snap,state.detail);
    section.querySelector('[data-trade-results]').replaceWith(next.content.querySelector('[data-trade-results]'));
  }
  function recentTrades(s, detail) {
    var book = (s.f_catalog || {}).recentStockTrades;
    var id = detail === 'e6' ? 'e6full' : detail;
    if ((catalogRecords(s)[id] || {}).rulesTitle) return '';
    if (!book || !Object.prototype.hasOwnProperty.call(book.accounts,id)) {
      if(id==='guide'||id==='f-catalog'||!strategyDirectory(s).some(function(x){return x.id===id;}))return '';
      return '<section class="card" data-trades-pending><h2>最近操作的股票</h2><p>这个账户的逐笔成交明细待发布。</p></section>';
    }
    var records = book.accounts[id];
    var legs = Array.from(new Set(records.map(function(r){return r.leg;})));
    var selected = tradeLegs[id] || '';
    var term=(tradeQueries[id]||'').trim().toLowerCase();
    var shown = records.filter(function(r){
      return (!selected || r.leg === selected) && (!term || (r.name+' '+r.code).toLowerCase().includes(term));
    }).slice(0,book.limit);
    var index = id==='F1' || id==='F2';
    var picker = legs.length>1 ? '<label class="annual-pick">查看账户 <select data-trade-leg="'+esc(id)+'"><option value="">全部</option>'+
      legs.map(function(leg){return '<option'+(selected===leg?' selected':'')+'>'+esc(leg)+'</option>';}).join('')+'</select></label>' : '';
    var table = shown.length ? '<div class="scroll"><table class="tbl"><thead><tr><th>股票 / 代码</th><th>操作</th><th>成交日</th><th class="n">成交价</th><th class="n">成交数量</th></tr></thead><tbody>'+
      shown.map(function(r){return '<tr'+rowCode(r.code)+'><td>'+esc(r.name || short(r.code))+'<span class="nm">'+esc(short(r.code))+'</span></td><td>'+
        (r.side==='buy'?'买入':'卖出')+'<span class="nm">'+esc(r.leg)+'</span></td><td>'+esc(r.date)+(r.time?'<span class="nm">'+esc(r.time)+'</span>':'')+
        '</td><td class="n">'+esc(r.price.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:6}))+'</td><td class="n">'+esc(r.qty.toLocaleString('zh-CN',{maximumFractionDigits:6}))+'</td></tr>';}).join('')+'</tbody></table></div>' :
      (term?'<p>最近发布的明细中没有匹配的股票。</p>':'<p>本期已发布明细中没有成交。</p>');
    return '<section class="card" data-recent-trades><h2>最近操作的股票<small>同窗回测 · 模拟成交</small></h2><p class="small">'+esc(book.last)+' 收盘 · '+
      (index?'月调指数按成分账户列示，成交数量取自各成分账户。':esc(commonBasis(id))+'。')+' 每项最多显示最近 '+esc(book.limit)+' 笔，点股票可看详情。</p>'+picker+(records.length?'<label class="trade-search">查这份明细 <input type="search" data-trade-query="'+esc(id)+'" placeholder="股票名称或代码" value="'+esc(tradeQueries[id]||'')+'"></label>':'')+'<div data-trade-results>'+table+'</div></section>';
  }

  function registeredStudy(s,id,def) {
    var test=def.study, conditions=formulaEntries(s);
    var rules='<section class="card"><h2>什么时候半仓</h2><ol>'+def.conditionNames.map(function(key){return '<li><b>'+esc(key)+'</b><p>'+esc(conditions[key])+'</p></li>';}).join('')+'</ol><p>'+esc(conditions['延续质量半仓'])+'</p><h3>主仓与 D4 怎么执行</h3><ul>'+def.execution.map(function(line){return '<li>'+esc(line)+'</li>';}).join('')+'</ul><a href="#live">查看实盘状态与委托</a></section>';
    if (def.rulesTitle) {
      rules = '<section class="card"><h2>' + esc(def.rulesTitle) + '</h2><ul>' +
        def.execution.map(function(line){return '<li>' + esc(line) + '</li>';}).join('') +
        def.conditionNames.map(function(key){return '<li><b>' + esc(key) + '</b>　' + esc(conditions[key]) + '</li>';}).join('') +
        '</ul><div class="btn-row">' + portfolioLinks(s,def.related || []) + ' <a class="btn" href="#live">查看实盘回执</a></div></section>';
    }
    var years=Object.keys(test.rows[0].yearly).sort();
    if (id==='P1' || id==='G1') rules+='<p class="p2-links"><a href="#'+(id==='P1'?'P2':'G4')+'">查看新版 '+(id==='P1'?'P2':'G4')+' 的配对回放</a></p>';
    if (id==='P1') rules+='<section class="card"><h2>P1 历史模拟与账户表现</h2><p>包含 2% 资金余量、委托冻结及真实成交滑点的回放尚未发布。上线后的组合独立收益序列待积累。</p><a href="#live">查看账户实际净值</a></section>';
    return formulaCard(s,id)+rules+'<section class="card" data-registered-study><h2>专项回测 · '+esc(test.model)+'</h2><p>'+esc(test.first)+' 至 '+esc(test.last)+' · 本金 '+money(test.capital)+' 元 · '+esc(test.fee)+'</p><div class="scroll"><table class="tbl"><thead><tr><th>方案</th><th>扣费年化</th><th>最大回撤</th><th>Calmar</th></tr></thead><tbody>'+test.rows.map(function(r){
      return '<tr><td>'+esc(r.label)+'</td><td>'+pct(r.cagr,2)+'</td><td>'+pct(r.mdd,2)+'</td><td>'+esc(r.calmar.toFixed(2))+'</td></tr>';
    }).join('')+'</tbody></table></div><p>'+esc(test.note)+'</p><details><summary>逐年收益</summary><div class="scroll"><table class="tbl"><thead><tr><th>期间</th>'+test.rows.map(function(r){return '<th>'+esc(r.label)+'</th>';}).join('')+'</tr></thead><tbody>'+years.map(function(y){return '<tr><td>'+esc(y)+(y===test.last.slice(0,4)?' 至 '+esc(test.last.slice(5)):'')+'</td>'+test.rows.map(function(r){return '<td>'+pct(r.yearly[y],2)+'</td>';}).join('')+'</tr>';}).join('')+'</tbody></table></div></details><p class="small muted">来源：'+esc(test.source)+'</p></section>'+annualComparison(s,id,true);
  }
  function viewDetail(s, id) {
    if(id==='P7')return p7Detail();
    if(id==='P6')return p6Detail();
    if(id==='P5')return p5Detail();
    if (id==='P2' || id==='G4') return p2Detail(s,id);
    var def=catalogRecords(s)[id];
    if(def && def.study)return registeredStudy(s,id,def);
    if (id==='f-catalog') return conditionGuide(s);
    if (id==='F7-3') return '<section class="card"><h2>成交容量</h2><p>原账户 2026-05-22 模拟卖出 263.58 万股，当天全市场成交 240.84 万股。以下收益按原模型计算。</p></section>'+impactCard(s)+skippedTrades(s)+formulaCard(s,id)+annualComparison(s,id,true)+
      '<section class="card"><h2>前向记录</h2><p class="small muted">研究账户，独立前向记录待积累。11 月 17 日广百的模拟跳过已计入上述历史。</p></section>';
    if (id==='F5-3' || id==='F5-5') return formulaCard(s,id)+researchDetail(s,id);
    if (id === 'F7-2') return formulaCard(s,id)+annualComparison(s,id,true)+'<section class="card"><h2>成交容量</h2><p>2026 年 5 月 13 日、19 日的模拟买量和 22 日的模拟卖量均超过标的当天全市场成交量。</p></section>';
    if (['F7-4','F7-5','F7-6'].includes(id)) return halfHistory(s,id)+annualComparison(s,id,true);
    if (F_IDS.indexOf(id) >= 0) return (id==='F5-4'?capacityCheck(s):'')+formulaCard(s,id)+annualComparison(s, id) + viewF(s, id) + (officialBasis(id, s) ? '<details><summary>原登记口径与闲钱研究</summary>' + cashComparison(s, id) + '</details>' : '');
    if(id==='e6')return annualComparison(s,id)+viewE6(s);
    if(['e6six','E6Ufull','E6Usix','E6bfull','E6bsix'].indexOf(id)>=0)return annualComparison(s,id)+
      '<details class="card"><summary>E6 主策略参考资料</summary>'+viewE6(s)+'</details>';
    if (id === 'guide') return (s.f_catalog?sGroup('规则手册',[sRow('f-catalog','条件代号与组合简式','查看全部规则定义','','')]):'')+viewGuide(s);
    if ((s.kinds||[]).indexOf(id) >= 0) {
      var account = ((s.registered_annual || {}).accounts || {})[id];
      var metrics = account && account.total;
      var headline = metrics ? '<section class="card"><h2>原登记回测<small>245 个交易日年化</small></h2><p>年化 ' +
        pct(metrics.cagr,2) + ' · 最大回撤 ' + pct(Math.abs(metrics.mdd),2) + ' · ' + esc(metrics.trades) + ' 笔闭仓</p></section>' : '';
      return annualComparison(s, id) + headline + '<p class="lead">' + esc(KIND_DESC[id] || '') + '</p>' + viewSignal(s, id) + viewForward(s, id);
    }
    var entry=strategyDirectory(s).find(function(x){return x.page===id;});
    if(entry) {
      var rule=entry.definition.rule || entry.definition.formula ? formulaCard(s,id) :
        '<section class="card"><h2>策略规则</h2><p>'+esc(entry.info||'规则说明待发布。')+'</p></section>';
      return rule+(entry.row ? annualComparison(s,id,true) : '<section class="card"><h2>同窗收益</h2><p>此策略尚未发布同窗回测。</p></section>');
    }
    state.detail = null;
    return viewStrategies(s);
  }

  // ------------------------------------------------------------------ 外壳
  var TABS = [
    ['today', '今天', '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'],
    ['live', '实盘', '<path d="M3 12h4l3-8 4 16 3-8h4"/>'],
    ['strategies', '策略', '<path d="M12 3 3 8l9 5 9-5z"/><path d="M3 13l9 5 9-5"/>'],
    ['holdings', '持仓', '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/>'],
    ['market', '市场', '<path d="M3 12a9 9 0 0 1 18 0"/><path d="M12 12l4-4"/><circle cx="12" cy="12" r="1.2"/><path d="M5 19h14"/>']
  ];
  var OLD_TAB = { overview: 'market', signal: 'strategies', forward: 'strategies', e6: 'strategies', guide: 'strategies' };

  var pendingResearchLink=location.hash, listPosition=null;
  function rememberRoute(){
    var destination=state.tab==='strategies' ? (state.detail || (strategyView==='returns'?'returns':'strategies')) :
      (state.tab==='live'?'live':shell && shell.has(state.tab)?state.tab:'tab-'+state.tab);
    var hash='#'+encodeURIComponent(destination);
    if(location.hash!==hash)history.pushState(null,'',hash);
  }
  function restoreList(){
    if(!listPosition || state.tab!=='strategies' || state.detail)return;
    var item=Array.from(app.querySelectorAll('main [data-open]')).find(function(el){return el.dataset.open===listPosition.id && !el.closest('[hidden]');});
    if(item)item.focus({preventScroll:true});
    window.scrollTo(0,listPosition.y);
  }
  function handleResearchLink(s) {
    if(!pendingResearchLink)return;
    var id;try{id=decodeURIComponent(pendingResearchLink.slice(1));}catch(e){id='';}
    pendingResearchLink='';
    if(shell && shell.has(id)){state.tab=id;state.detail=null;return;}
    if(id==='live'||['tab-today','tab-holdings','tab-market'].includes(id)){
      state.tab=id==='live'?'live':id.slice(4);state.detail=null;if(watchingLive())liveTrade.loaded=false;return;
    }
    if(id==='returns'||id==='strategies'){
      state.tab='strategies';state.detail=null;strategyView=id==='returns'?'returns':'family';return;
    }
    var entry=strategyDirectory(s).find(function(x){return x.page===id || x.id===id;});
    if (entry || id==='f-catalog'||id==='guide'){
      state.tab='strategies';state.detail=entry?entry.page:id;
    }
  }
  window.addEventListener('hashchange',function(){
    pendingResearchLink=location.hash||'#tab-today';
    if(state.snap){state.stock=null;render();savePref();restoreList();}
  });
  function render() {
    draw();
    if (shell) shell.after();
  }
  function draw() {
    chartTipHide();
    chartReaders.length = 0;
    if (state.phase === 'loading') { app.innerHTML = '<div class="center">正在下载并解密…</div>'; return; }
    if (state.phase === 'error') {
      app.innerHTML = '<div class="gate"><h1>打不开</h1><p class="muted">' + esc(state.error) + '</p><p><button class="btn primary" id="retry">重试</button></p></div>';
      return bind();
    }
    if (state.phase === 'locked') {
      var d = state.env && state.env.data_date ? '<p class="small muted">数据截至 ' + esc(state.env.data_date) + '（密文）</p>' : '';
      var passInput = '<input id="pass" type="' + (state.passVisible ? 'text' : 'password') + '" placeholder="口令" autocapitalize="off" autocomplete="current-password" spellcheck="false" aria-label="口令">';
      var toggle = '<button type="button" id="pass-toggle">' + (state.passVisible ? '隐藏' : '显示') + '口令</button>';
      app.innerHTML = '<div class="gate"><h1>牛牛策略</h1><p class="muted">输入口令查看。口令在电脑上：<code>artifacts/_home/mobile_passphrase</code></p>' + d +
        '<form id="unlock" autocomplete="off">' + passInput +
        '<div class="err" id="err" role="alert">' + esc(state.error) + '</div>' +
        toggle +
        '<button class="btn primary" type="submit">解锁</button></form></div>';
      return bind();
    }
    var s = state.snap;
    handleResearchLink(s);
    if (OLD_TAB[state.tab]) state.tab = OLD_TAB[state.tab];
    var extra = !!shell && shell.has(state.tab);
    if (!extra && !TABS.some(function (t) { return t[0] === state.tab; })) state.tab = shell ? shell.home : 'today';
    extra = !!shell && shell.has(state.tab);
    var inDetail = state.tab === 'strategies' && !!state.detail;
    var needsHistory=s.history_iv && (state.stock || (extra && shell.needsHistory(state.tab)) || (inDetail && !['P1','G1','P2','P5','P6','P7','G4','f-catalog'].includes(state.detail)));
    if(needsHistory) loadHistory(s);
    var historyMessage=historyFailure===s ? '<p>历史数据暂时无法读取。</p><button class="btn" data-retry-history>重试历史数据</button>' : '<p>正在读取历史数据…</p>';
    if(needsHistory && state.stock) historyMessage+='<button class="btn" data-close-history>返回</button>';
    var body = needsHistory ? '<section class="card" role="status">'+historyMessage+'</section>' : extra ? shell.view(state.tab, s) : state.tab === 'today' ? viewToday(s) : state.tab === 'live' ? '<div data-live-region>' + viewLivePage(s) + '</div>' : state.tab === 'strategies' ? (inDetail ? (['P5','P6','P7'].includes(state.detail)?'':detailOverview(s,state.detail)+recentTrades(s,state.detail)+returnSourceCard(s,state.detail))+viewDetail(s, state.detail) : viewStrategies(s)) :
      state.tab === 'holdings' ? viewHoldings(s) : viewOverview(s);
    inDetail = state.tab === 'strategies' && !!state.detail;          // viewDetail 遇到不认识的会退回列表
    var fr = freshness(s).filter(function (b) { return b.k !== 'ok' || state.tab === 'holdings'; })     // 「今天」的抬头已经写了日期，绿色那条不重复
      .map(function (b) { return '<div class="banner ' + b.k + '">' + b.t + '</div>'; }).join('');
    if(inDetail && ['P5','P6','P7'].includes(state.detail))fr='';
    if(watchingLive())fr=state.offline?'<div class="banner warn">研究快照来自离线缓存。实盘状态单独联网核实。</div>':'';
    var head = inDetail ?
      '<header class="top detail"><button class="btn back" data-back="1" aria-label="回到策略列表">‹ 策略</button><h1>' + esc(detailTitle(s, state.detail)) + '</h1><button class="btn" id="refresh">刷新</button></header>' :
      '<header class="top"><div><h1>' + esc(({ today: '牛牛策略', live: '实盘', strategies: '策略', holdings: '持仓', market: '市场' })[state.tab] || shell.title(state.tab)) + '</h1><div class="sub">' + (state.tab==='live'?'北京时间':'研究快照 '+esc(dt(s.generated_at))) + ' · 只读</div></div><button class="btn" id="refresh">刷新</button></header>';
    if(s.f_catalog && (!inDetail || state.detail!=='f-catalog')) head=head.replace('<button class="btn" id="refresh">','<button class="btn" data-open="f-catalog">查代号</button><button class="btn" id="refresh">');
    if (!inDetail && (state.tab === 'today' || state.tab === 'strategies')) {
      body = '<a class="journal-link" href="journal.html"><b>研究日志</b><span>查策略、试验与回测详情　›</span></a>' + body;
    }
    app.innerHTML = head +
      '<main class="tab-' + esc(state.tab) + '">' + (inDetail && state.detail === 'guide' ? '' : fr) + body + '</main>' + (needsHistory?'':stockSheet(s)) +
      '<nav class="tabs" aria-label="页面">' + TABS.map(function (t) {
        return '<button data-tab="' + t[0] + '"' + (t[0] === state.tab ? ' aria-current="page"' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true">' + t[2] + '</svg>' + t[1] + '</button>';
      }).join('') + '</nav>';
    bind();
  }

  function savePref() { ls(false, LS_PREF, JSON.stringify({ tab: state.tab, pick: state.pick, search: state.search, forwardFilter: state.forwardFilter, f: state.f, detail: state.detail, zoomYear: state.zoomYear })); }
  function keepScroll(fn) { var y = window.scrollY; fn(); render(); window.scrollTo(0, y); }

  function bind() {
    bindP5();
    bindP6();
    bindP7();
    var q = function (sel) { return app.querySelector(sel); };
    app.querySelectorAll('[data-scroll-section]').forEach(function(el){el.addEventListener('click',function(ev){
      ev.preventDefault();var target=document.getElementById(el.dataset.scrollSection);if(target)target.scrollIntoView();
    });});
    app.querySelectorAll('[data-impact]').forEach(function(btn){btn.addEventListener('click',function(){
      impactMode=btn.dataset.impact;
      annualPeer['F7-3']=impactMode==='d4'?'f73_pure':'f73_base';
      keepScroll(function(){});
      var current=app.querySelector('[data-impact="'+impactMode+'"]');
      if(current)current.focus({preventScroll:true});
    });});
    var query=q('#strategy-query');
    if(query){filterDirectory();query.oninput=function(){directoryQuery=query.value;filterDirectory();};}
    var family=q('#directory-family');
    if(family)family.onchange=function(){directoryFamily=this.value;filterDirectory();};
    var reset=q('[data-filter-reset]');
    if(reset)reset.addEventListener('click',function(){directoryQuery='';directoryFamily='';query.value='';family.value='';followOnly=false;q('[data-follow-only]').setAttribute('aria-pressed','false');filterDirectory();query.focus();});
    var follow=q('[data-follow]');if(follow)follow.addEventListener('click',function(){
      var key=this.dataset.follow;
      if(followed.has(key))followed.delete(key);else followed.add(key);
      ls(false,'niuniu.followed',JSON.stringify(Array.from(followed)));
      this.setAttribute('aria-pressed',String(followed.has(key)));this.textContent=followed.has(key)?'已关注':'关注策略';
    });
    var only=q('[data-follow-only]');if(only)only.addEventListener('click',function(){followOnly=!followOnly;this.setAttribute('aria-pressed',String(followOnly));filterDirectory();});
    var sort=q('[data-return-sort]');if(sort)sort.onchange=function(){
      returnsSort=this.value;keepScroll(function(){});q('[data-return-sort]').focus({preventScroll:true});
    };
    var tradeSearch=q('[data-trade-query]');if(tradeSearch)tradeSearch.oninput=function(){
      tradeQueries[this.dataset.tradeQuery]=this.value;updateTradeResults(this.closest('[data-recent-trades]'));
    };
    var explanation=q('#inline-condition');
    if(explanation){
      var tokens=app.querySelectorAll('[data-condition]');
      function dismiss(returnFocus){
        var current=app.querySelector('[data-condition][aria-expanded="true"]');
        tokens.forEach(function(b){b.setAttribute('aria-expanded','false');});
        explanation.hidden=true;
        if(returnFocus && current)current.focus({preventScroll:true});
      }
      tokens.forEach(function(btn){btn.addEventListener('click',function(){
        var open=btn.getAttribute('aria-expanded')==='true';dismiss(false);if(open)return;
        explanation.querySelector('strong').textContent=btn.dataset.condition;
        explanation.querySelector('p').textContent=formulaEntries(state.snap)[btn.dataset.condition];
        var label=btn.dataset.condition;
        var container=explanation.querySelector('[data-inline-source]');
        var data=returnSourceData(state.snap), sourceId=label==='E6'?'e6full':label==='D4'?'fusion4':label;
        if(data && data.accounts[sourceId]){
          container.innerHTML=returnSourceCard(state.snap,sourceId);
        }else{container.innerHTML=conditionSource(state.snap,label);}
        btn.setAttribute('aria-expanded','true');explanation.hidden=false;
      });});
      explanation.querySelector('[data-close-condition]').addEventListener('click',function(){dismiss(true);});
      explanation.parentNode.onkeydown=function(ev){if(ev.key==='Escape' && !explanation.hidden)dismiss(true);};
    }
    sectionPicker();
    app.querySelectorAll('[data-view]').forEach(function(btn){btn.addEventListener('click',function(){strategyView=btn.dataset.view;rememberRoute();ls(false,'niuniu.strategyView',strategyView);render();var next=app.querySelector('[data-view="'+strategyView+'"]');if(next)next.focus({preventScroll:true});});});
    var search=q('#code-search');
    if(search)search.oninput=function(){
      var term=search.value.trim().toLowerCase(), matched=0;
      app.querySelectorAll('.dictionary-group').forEach(function(group){
        var any=false;group.querySelectorAll('.code-entry').forEach(function(row){row.hidden=!row.textContent.toLowerCase().includes(term);if(!row.hidden){any=true;matched++;}});group.hidden=!any;
      });q('#code-count').textContent=matched?'匹配 '+matched+' 项':'没有匹配的条件';
    };
    app.querySelectorAll('tr[data-code]').forEach(function(row){row.onkeydown=function(ev){if((ev.key==='Enter'||ev.key===' ') && ev.target===row){ev.preventDefault();row.click();}};});
    var closeSheet=q('#sheet-close');
    if(closeSheet){closeSheet.focus({preventScroll:true});closeSheet.onkeydown=function(ev){
      if(ev.key==='Escape'){ev.preventDefault();closeSheet.click();}
      else if(ev.key==='Tab'){ev.preventDefault();closeSheet.focus();}
    };}
    var form = q('#unlock');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var pass = q('#pass').value.trim(); if (!pass) return;
        q('#err').textContent = '解密中…';
        load(pass);
      });
      var tp = q('#pass-toggle'); if (tp) tp.addEventListener('click', function () { var input = q('#pass'); state.passVisible = !state.passVisible; input.type = state.passVisible ? 'text' : 'password'; tp.textContent = state.passVisible ? '隐藏口令' : '显示口令'; input.focus(); });
      var inp = q('#pass'); if (inp) inp.focus();
    }
    var retry = q('#retry'); if (retry) retry.addEventListener('click', function () { load(); });
    var rf = q('#refresh'); if (rf) {
      rf.addEventListener('click', refreshPage);
    }
    // F 系列详情：回测笔数展开 / 收起（收起时回到这张卡片，不留在长表格下面）
    Array.prototype.forEach.call(app.querySelectorAll('[data-btall]'), function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-btall'), was;
        state.btAll = state.btAll || {}; was = !!state.btAll[k]; state.btAll[k] = !was;
        var card = b.closest('section'), top = card ? card.getBoundingClientRect().top + window.scrollY : window.scrollY, y = window.scrollY;
        render();
        window.scrollTo(0, was ? Math.min(y, top - 12) : y);
      });
    });
    var fg = q('#forget'); if (fg) fg.addEventListener('click', function () { clearStatus(); ls(false, LS_PASS, null); state.snap = null; state.phase = 'locked'; state.error = ''; render(); });

    // 各页策略切换
    Array.prototype.forEach.call(app.querySelectorAll('[data-pick]'), function (b) {
      b.addEventListener('click', function () { state.pick[b.getAttribute('data-group')] = b.getAttribute('data-pick'); savePref(); var y = window.scrollY; render(); window.scrollTo(0, y); });
    });

    // 前向状态筛选
    Array.prototype.forEach.call(app.querySelectorAll('[data-ff]'), function (b) {
      b.addEventListener('click', function () { state.forwardFilter = b.getAttribute('data-ff'); savePref(); render(); });
    });

    // 页签切换（在策略详情里再点「策略」= 回到列表）
    Array.prototype.forEach.call(app.querySelectorAll('[data-tab]'), function (b) {
      b.addEventListener('click', function () {
        var t = b.getAttribute('data-tab');
        if (t === 'strategies' && state.tab === 'strategies') state.detail = null;
        if (t === 'live' || t === 'today') liveTrade.loaded = false;
        state.tab = t; rememberRoute();savePref(); render(); window.scrollTo(0, 0);
      });
    });
    // F1 / F2 切换：「今天」和「持仓」跟着一起换
    Array.prototype.forEach.call(app.querySelectorAll('[data-f]'), function (b) {
      b.addEventListener('click', function () {
        keepScroll(function () {
          state.f = b.getAttribute('data-f');
          if (Object.prototype.hasOwnProperty.call(((state.snap.holdings || {}).plans || {}), state.f)) state.pick.holdings = state.f;          // F3 / F4 没有 D4 那份，持仓页的清单不跟着换
          savePref();
        });
      });
    });
    // 打开某个策略的详情 / 回到列表 / 跳到别的页
    Array.prototype.forEach.call(app.querySelectorAll('[data-open]'), function (b) {
      b.addEventListener('click', function () { if(state.tab==='strategies' && !state.detail)listPosition={id:b.dataset.open,y:window.scrollY};
        state.tab='strategies';state.detail=b.dataset.open;rememberRoute();savePref();render();window.scrollTo(0,0); });
    });
    Array.prototype.forEach.call(app.querySelectorAll('[data-back]'), function (b) {
      b.addEventListener('click', function () {state.detail=null;rememberRoute();savePref();render();window.scrollTo(0,0);restoreList();});
    });
    Array.prototype.forEach.call(app.querySelectorAll('[data-go]'), function (b) {
      b.addEventListener('click', function () { state.tab = b.getAttribute('data-go'); state.detail = null; rememberRoute();savePref(); render(); window.scrollTo(0, 0); });
    });

    // 搜索输入
    function bindSearch(id, key) {
      var input = q('#' + id);
      if (!input) return;
      function update() {
        if (state.search[key] === input.value) return;
        var start = input.selectionStart, end = input.selectionEnd, y = window.scrollY;
        state.search[key] = input.value;
        savePref();
        render();
        var replacement = q('#' + id);
        if (replacement) {
          replacement.focus({preventScroll:true});
          replacement.setSelectionRange(start, end);
          window.scrollTo(0, y);
        }
      }
      input.addEventListener('input', function (e) { if (!e.isComposing) update(); });
      input.addEventListener('compositionend', update);
    }
    bindSearch('sig-search','signal');
    bindSearch('hold-search','holdings');

    // 以下监听挂在 app / document / window 这些不会被重画的元素上，只能挂一次。
    // 以前每次 render() 都会再挂一遍：点一下、滚一下就触发越来越多次重画，用久了页面会卡死。
    if (bind.once) return;
    bind.once = true;
    app.addEventListener('click', function (event) {
      if(event.target.closest('[data-close-history]')){state.stock=null;render();return;}
      if(event.target.closest('[data-retry-history]')){historyFailure=null;render();return;}
      var mode=event.target.closest('[data-home-mode]');
      if(mode){todayMode=mode.dataset.homeMode;if(watchingLive())liveTrade.loaded=false;render();return;}
      if(event.target.closest('[data-retry-study]')){webStudy={};render();return;}
      if (event.target.closest('#live-refresh')) fetchLiveTrade().then(updateLiveRegion);
    });
    app.addEventListener('keydown',function(event){
      var row=event.target.closest('[data-recent-trades] tr[data-code]');
      if(!event.defaultPrevented && row && (event.key==='Enter'||event.key===' ')){
        event.preventDefault();row.click();
      }
    });
    app.addEventListener('change', function (event) {
      var select = event.target;
      if (select.matches('[data-trade-leg]')) {
        tradeLegs[select.dataset.tradeLeg] = select.value;
        updateTradeResults(select.closest('[data-recent-trades]'));
        return;
      }
      if (!select.matches('[data-annual-peer]')) return;
      annualPeer[select.dataset.annualPeer] = select.value;
      select.closest('[data-annual-card]').outerHTML = annualComparison(state.snap, state.detail, false);
      app.querySelector('[data-annual-peer]').focus({preventScroll:true});
    });

    // 点一行股票 → 弹出最近走势；点“关闭”或灰色背景收起
    app.addEventListener('click', function (e) {
      if (!e.target.closest) return;
      if (e.target.closest('#sheet-close') || e.target.id === 'sheet-back') { var was=state.stock; state.stock = null; render(); var prev=Array.from(app.querySelectorAll('tr[data-code]')).find(function(r){return r.dataset.code===was;});if(prev){prev.tabIndex=0;prev.focus({preventScroll:true});}return; }
      var tr = e.target.closest('tr[data-code]');
      if (tr && !e.target.closest('.sheet')) { state.stock = tr.getAttribute('data-code'); render(); }
    });

    // 图表点击提示
    app.addEventListener('click', function (e) {
      var kc = e.target.closest ? e.target.closest('.kc') : null;
      if (kc) {
        var kr = kc.getBoundingClientRect();
        chartTipShow(Math.max(8, kr.left - 40), Math.max(8, kr.top - 4), kc.getAttribute('data-t'));
        return;
      }
      var hit = e.target.closest ? e.target.closest('rect[data-reader]') : null;
      if (!hit) { chartTipHide(); return; }
      var bounds = hit.getBoundingClientRect(), read = chartReaders[Number(hit.dataset.reader)];
      if (bounds.width && read) chartTipShow(e.clientX, e.clientY, read((e.clientX - bounds.left) / bounds.width));
    });
    // 点「每年」表里的年份 → 回测曲线切到那一年；再点一次或点「看全部年份」恢复
    app.addEventListener('click', function (e) {
      if (!e.target.closest) return;
      var rt = e.target.closest('tr[data-fy]');
      if (rt) {
        var kid = rt.getAttribute('data-fid'), yy = parseInt(rt.getAttribute('data-fy'), 10);
        state.zoomYear = state.zoomYear || {};
        state.zoomYear[kid] = (state.zoomYear[kid] === yy) ? null : yy;
        savePref(); var sy = window.scrollY; render(); window.scrollTo(0, sy);
        return;
      }
      var zb = e.target.closest('[data-fzoom]');
      if (zb) {
        var k2 = zb.getAttribute('data-fid');
        state.zoomYear = state.zoomYear || {};
        state.zoomYear[k2] = null;
        savePref(); var sy2 = window.scrollY; render(); window.scrollTo(0, sy2);
      }
    });
    app.addEventListener('scroll', chartTipHide);
    window.addEventListener('scroll', chartTipHide, true);

  }

  // ------------------------------------------------------------------ 启动
  try {
    var pref = JSON.parse(ls(true, LS_PREF) || 'null');
    if (pref && typeof pref === 'object') {
      if (pref.pick && typeof pref.pick === 'object') ['signal', 'forward', 'holdings'].forEach(function (k) { if (typeof pref.pick[k] === 'string') pick[k] = pref.pick[k]; });
      if (pref.tab) state.tab = OLD_TAB[pref.tab] || pref.tab;       // 老版本的页签（概览/信号/前向/E6/说明）换成新的
      if (pref.search && typeof pref.search === 'object') state.search = pref.search;
      if (pref.forwardFilter) state.forwardFilter = pref.forwardFilter;
      if (typeof pref.f==='string') state.f=pref.f;
      if (typeof pref.detail === 'string') state.detail = pref.detail;
      if (pref.zoomYear && typeof pref.zoomYear === 'object') state.zoomYear = pref.zoomYear;
      if (pref.tab === 'e6') state.detail = 'e6';
    }
  } catch (e) { /* 偏好坏了就用默认 */ }
  state.pick = pick;

  // 「今天」的“现在”那条线每分钟挪一次（只在看「今天」、页面在前台、没打开个股时重画）
  setInterval(function () {
    if (state.phase === 'ready' && state.tab === 'today' && todayMode==='research' && !state.stock && !state.chartTip && !document.hidden) keepScroll(function () {});
  }, 60000);

  // 实盘页轮询：回补篮子比值需要近实时（15 秒；页面不可见时不请求）
  setInterval(function () {
    if (document.hidden) return;
    if (!watchingLive()) return;
    if (!liveTrade.loaded || liveTrade.pending) return;
    fetchLiveTrade().then(updateLiveRegion);
  }, 15000);

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && state.phase === 'ready' && Date.now() - state.loadedAt > 10 * 60 * 1000) refreshPage();
    else if (!document.hidden && watchingLive() && !liveTrade.pending) fetchLiveTrade().then(updateLiveRegion);
  });
  // 断网时显示的是旧快照，网络恢复后自动补一次
  window.addEventListener('online', function () {
    if (state.phase === 'error') load();
    else if (state.phase === 'ready' && state.offline) refreshPage();
  });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(function () { /* 没有也能用，只是没有离线外壳 */ });
  if (shell) shell.attach({
    app: app, state: state, render: render, load: load, refresh: refreshPage, loadHistory: loadHistory, toast: toast,
    esc: esc, num: num, pct: pct, pctc: pctc, money: money, short: short, md: md, wd: wd, dt: dt, isNum: isNum, xmult: xmult, ma: ma,
    freshness: freshness, tabs: TABS, followed: followed, readers: chartReaders, tipShow: chartTipShow, tipHide: chartTipHide,
    directory: strategyDirectory, rows: researchRows, label: accountLabel, basis: commonBasis, period: commonPeriod, findable: searchable,
    entries: formulaEntries, fetchLive: fetchLiveTrade, updateLive: updateLiveRegion, live: function () { return liveTrade; },
    liveStrip: liveStrip, summary: p2Summary, contracts: contractCard, schedule: scheduleCard, hasBoard: function (t) { return hasBondPanel(t.detail); },
    panel: panelState, name: function (t) { return portfolioName(t.detail); }, main: mainVerdict, bond: bondState,
    breakout: function (t) { return p6Active(t.detail) ? breakout(t).verdict : ''; }, dip: function (t) { return dipDecision(t.detail || {}).label; },
    go: function (tab, detail) { state.stock = null; state.tab = tab; state.detail = detail || null; if (watchingLive()) liveTrade.loaded = false; rememberRoute(); savePref(); render(); window.scrollTo(0, 0); }
  });
  load();
})();
