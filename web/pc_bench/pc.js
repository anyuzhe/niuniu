/* 牛牛工作台（电脑版外壳）。
   页面内容、解密、实盘判断全部用手机版的 app.js；这里只加导航、多栏布局和电脑上才好用的功能。
   app.js 启动时调用 niuniuShell.attach 把工具交过来，每次重画后调用 after()。只读，不下单。 */
(function () {
  'use strict';
  var c = null, side = document.getElementById('pc-side');
  var DAY = 242, KEY = 'niuniu.pc', MAX = 6;
  var PAGES = [
    ['desk', '总览', '<path d="M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z"/>'],
    ['live', '实盘'], ['today', '今天'], ['holdings', '持仓'], ['market', '市场'],
    ['strategies', '策略'],
    ['compare', '策略对比', '<path d="M4 20V4M4 20h16"/><path d="M7 15l4-5 3 3 5-7"/><path d="M7 9l4 6 4-1 4 2"/>'],
    ['stocks', '个股', '<path d="M7 4v3m0 8v5M5 7h4v8H5zM17 4v5m0 7v4M15 9h4v7h-4z"/>'],
    ['trades', '模拟成交', '<path d="M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4"/>'],
    ['journal', '研究日志', '<path d="M5 3h14v18H5zM9 3v18M12 8h4m-4 4h3"/>']
  ];
  var EXTRA = { desk: '总览', compare: '策略对比', stocks: '个股', trades: '模拟成交' };
  var pref = { picks: ['F5-4', 'F7-1', 'F8-1'], span: 'all', from: '', to: '', log: true, order: 'cagr', slim: false, alerts: false };
  try { Object.assign(pref, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* 用默认 */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(pref)); } catch (e) { /* 无痕模式 */ } }

  var stock = { code: '', word: '', key: 'd1', down: true }, deal = { word: '', id: '', side: '' };
  var log = [], assets = [], seen = null, failures = 0, paneTop = 0, paneWord = '';

  // ------------------------------------------------------------------ 小工具
  function el(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; }
  function all(sel, root) { return Array.from((root || c.app).querySelectorAll(sel)); }
  function one(sel, root) { return (root || c.app).querySelector(sel); }
  function up(x) { return c.isNum(x) ? (x > 0 ? 'up' : x < 0 ? 'down' : '') : 'muted'; }
  function lastNum(a) { for (var i = (a || []).length - 1; i >= 0; i--) if (c.isNum(a[i])) return i; return -1; }
  function wide() { return window.innerWidth >= 1100; }
  function csv(name, rows) {
    var text = rows.map(function (r) {
      return r.map(function (v) {
        v = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
        if (/^[=@]|^[+-](?![\d.])/.test(v)) v = "'" + v;            // 表格软件里不当成公式
        return /[",]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
      }).join(',');
    }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv' }));
    a.download = name + '.csv'; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
  }

  // ------------------------------------------------------------------ 侧栏
  function icon(p) { var own = c.tabs.find(function (t) { return t[0] === p[0]; }); return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (p[2] || own[2]) + '</svg>'; }
  function drawSide() {
    var ready = c.state.phase === 'ready';
    side.hidden = !ready; document.body.classList.toggle('pc-ready', ready); document.body.classList.toggle('pc-slim', !!pref.slim);
    if (!ready) return;
    var s = c.state.snap, focus = document.activeElement && side.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    function link(p, i) {
      return '<button type="button" data-key="' + p[0] + '" data-page="' + p[0] + '" title="' + p[1] + (i < 9 ? '（' + (i + 1) + '）' : '') + '"' +
        (c.state.tab === p[0] ? ' aria-current="page"' : '') + '>' + icon(p) + '<span>' + p[1] + '</span></button>';
    }
    var favorites = c.directory(s).filter(function (x) { return c.followed.has(x.id); });
    var mode = window.niuniuTheme.get();
    side.innerHTML = '<div class="pc-brand"><b>牛牛工作台</b><button type="button" data-key="slim" data-slim title="收起或展开侧栏（[）" aria-label="收起或展开侧栏"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zM9 5v14"/></svg></button></div>' +
      '<button type="button" class="pc-pill" data-key="pill" data-page="live"></button>' +
      '<nav aria-label="交易">' + PAGES.slice(0, 5).map(link).join('') + '</nav><nav aria-label="研究"><h2>研究</h2>' +
      PAGES.slice(5).map(function (p, i) { return link(p, i + 5); }).join('') + '</nav>' +
      (favorites.length ? '<nav aria-label="关注" class="pc-fav"><h2>关注</h2>' + favorites.map(function (x) {
        return '<button type="button" data-key="f:' + c.esc(x.id) + '" data-strategy="' + c.esc(x.page) + '"' + (c.state.tab === 'strategies' && c.state.detail === x.page ? ' aria-current="page"' : '') + '><span>' + c.esc(x.name) + '</span>' +
          (x.row && c.isNum(x.row.cagr) ? '<small>' + c.pct(x.row.cagr, 0) + '</small>' : '') + '</button>';
      }).join('') + '</nav>' : '') +
      '<div class="pc-foot"><label>外观<select data-key="theme" data-theme>' + [['auto', '跟随系统'], ['light', '浅色'], ['dark', '深色']].map(function (x) {
        return '<option value="' + x[0] + '"' + (x[0] === mode ? ' selected' : '') + '>' + x[1] + '</option>';
      }).join('') + '</select></label><label class="pc-check"><input type="checkbox" data-key="alerts" data-alerts' + (pref.alerts ? ' checked' : '') + '>实盘变动桌面提醒</label>' +
      '<p>快照 ' + c.esc(c.dt(s.generated_at)) + '<br>行情至 ' + c.esc(s.data_date) + '</p><button type="button" class="link" data-key="help" data-help>快捷键</button></div>';
    pill();
    if (focus) { var back = side.querySelector('[data-key="' + CSS.escape(focus) + '"]'); if (back) back.focus({ preventScroll: true }); }
  }
  function pill() {
    var box = side.querySelector('.pc-pill'); if (!box) return;
    var l = c.live(), t = l.data, k = 'wait', a = '实盘状态', b = '正在读取';
    if (l.error) { k = 'bad'; b = '读取失败'; }
    else if (t && c.hasBoard(t)) { var p = c.panel(t); k = p.ok ? 'ok' : 'warn'; a = c.name(t); b = p.text; }
    else if (t) { k = t.running ? 'ok' : 'warn'; b = t.running ? '运行中' : '未运行'; }
    box.className = 'pc-pill ' + k; box.title = a + ' ' + b;
    box.innerHTML = '<i></i><span><b>' + c.esc(a) + '</b>' + c.esc(b) + '</span>';
  }

  // ------------------------------------------------------------------ 实盘变动记录与提醒
  function digest(l) {
    var t = l.data; if (!t) return null;
    var out = { 程序: t.running ? '运行中' : '未运行', 步骤: t.step || '—', 主仓: c.main(t), G4: c.bond(t) };
    if (c.hasBoard(t)) { out.状态 = c.panel(t).text; out.D4 = c.dip(t); var g = c.breakout(t); if (g) out.G5 = g; }
    out.持仓 = t.position ? (t.position.name || t.position.code) + ' × ' + t.position.quantity : '空仓';
    out.委托 = t.pending ? (t.pending.code || '') + ' 待核对' : '无在途';
    return out;
  }
  function watch() {
    var l = c.live();
    if (!l.loaded || l.pcSeen === l.receivedAt + l.error) return;
    l.pcSeen = l.receivedAt + l.error;
    var at = c.dt(new Date().toISOString()).slice(6) + ':' + String(new Date().getSeconds()).padStart(2, '0'), changed = [];
    failures = l.error ? failures + 1 : 0;
    if (failures === 3) changed.push(['查询', '正常', '连续三次读取失败']);
    var now = digest(l), eq = l.data && (l.data.detail || {}).funds;
    if (eq && c.isNum(eq.total_assets)) { assets.push(eq.total_assets); if (assets.length > 2000) assets.shift(); }
    if (now) {
      if (seen) Object.keys(now).forEach(function (k) { if (seen[k] !== undefined && seen[k] !== now[k]) changed.push([k, seen[k], now[k]]); });
      seen = now;
    }
    changed.forEach(function (x) { log.unshift([at].concat(x)); });
    log.length = Math.min(log.length, 200);
    if (changed.length && pref.alerts && 'Notification' in window && Notification.permission === 'granted') {
      new Notification('牛牛实盘有变动', { body: changed.slice(0, 4).map(function (x) { return x[0] + '：' + x[2]; }).join('\n'), tag: 'niuniu-live', icon: 'icon-192.png' });
    }
  }
  function logCard() {
    return '<section class="card" data-pc-log><h2>打开后的变动 <small>只记在本页，刷新后清空</small></h2>' +
      (assets.length > 1 ? line(assets, '总资产') + '<p class="small muted">总资产 ' + c.money(assets[0]) + ' → ' + c.money(assets[assets.length - 1]) + '，' + assets.length + ' 次读数</p>' : '') +
      (log.length ? '<ol class="pc-log">' + log.slice(0, 30).map(function (x) {
        return '<li><time class="num">' + c.esc(x[0]) + '</time><b>' + c.esc(x[1]) + '</b><span>' + c.esc(x[2]) + ' → ' + c.esc(x[3]) + '</span></li>';
      }).join('') + '</ol>' : '<p class="empty">目前没有变动。程序状态、持仓、委托或各策略结论一变就会记在这里。</p>') + '</section>';
  }
  function line(vals, label) {
    var a = vals.filter(c.isNum); if (a.length < 2) return '';
    var lo = Math.min.apply(null, a), hi = Math.max.apply(null, a), span = hi - lo || 1;
    return '<svg class="pc-spark" viewBox="0 0 200 40" preserveAspectRatio="none" role="img" aria-label="' + c.esc(label) + '"><polyline points="' + a.map(function (v, i) {
      return (200 * i / (a.length - 1)).toFixed(1) + ',' + (37 - 34 * (v - lo) / span).toFixed(1);
    }).join(' ') + '"/></svg>';
  }

  // ------------------------------------------------------------------ 总览
  function liveView() {
    var l = c.live(), t = l.data;
    if (!l.loaded || l.error || !t) return c.liveStrip();
    return c.hasBoard(t) ? c.summary(t) + c.contracts(t, true) + c.schedule(t) : c.liveStrip() + c.contracts(t, true) + c.schedule(t);
  }
  function desk(s) {
    var o = s.overview || {}, lv = o.level || {}, m = o.market || {}, b = o.limit_board || {}, rows = c.rows(s), sc = s.site_comparison;
    var year = sc ? sc.last.slice(0, 4) : '';
    var best = Object.keys(rows).filter(function (k) { return rows[k].kind !== 'control' && c.isNum((rows[k].annual || {})[year]); })
      .sort(function (x, y) { return rows[y].annual[year] - rows[x].annual[year]; });
    var favorites = c.directory(s).filter(function (x) { return c.followed.has(x.id); });
    var books = ((o.signal || {}).books || []), open = books.filter(function (x) { return x.n_picks || x.gate_open; });
    function tile(k, v) { return '<div class="tile"><span>' + k + '</span><b>' + v + '</b></div>'; }
    function strat(id, name, row) {
      return '<tr><td><button class="link" data-strategy="' + c.esc(id === 'e6full' ? 'e6' : id) + '">' + c.esc(name) + '</button></td><td class="n">' + c.pctc((row.annual || {})[year], 1) + '</td><td class="n">' + c.pct(row.cagr, 1) + '</td><td class="n">' + c.pct(row.mdd, 1) + '</td></tr>';
    }
    var head = '<thead><tr><th>策略</th><th class="n">' + c.esc(year) + ' 年内</th><th class="n">年化</th><th class="n">最大回撤</th></tr></thead>';
    return '<div class="pc-desk"><div class="pc-col"><div data-live-region>' + liveView() + '</div></div><div class="pc-col">' +
      '<section class="card"><h2>市场 <small>截至 ' + c.esc(o.as_of || s.data_date) + '</small></h2><div class="tiles">' +
      tile('大盘位置', c.esc(lv.label || '—')) + tile('涨停温度', c.num(b.temperature, 0) + (b.phase_zh ? ' · ' + c.esc(b.phase_zh) : '')) + tile('近 5 日', c.pctc(m.last5, 1)) + tile('上涨占比', c.pct((m.breadth || {}).up_share, 0)) + '</div>' +
      (lv.text ? '<p class="small muted">' + c.esc(lv.text) + '</p>' : '') + '<button class="link" data-page="market">看市场详情</button></section>' +
      '<section class="card"><h2>' + c.esc(c.md(s.plan_day)) + ' ' + c.esc(c.wd(s.plan_day)) + '计划 <small>研究信号</small></h2>' +
      (open.length ? '<ul class="plain">' + open.map(function (x) { return '<li><button class="link" data-strategy="' + c.esc(x.kind) + '">' + c.esc(x.label) + '</button> ' + (x.n_picks ? '选出 ' + x.n_picks + ' 只' : '闸门已开') + '</li>'; }).join('') + '</ul>' : '<p>' + books.length + ' 套低吸策略都没有信号。</p>') +
      '<button class="link" data-page="today">看今天的完整计划</button></section>' +
      '<section class="card"><h2>' + (favorites.length ? '关注的策略' : year + ' 年内领先的策略') + ' <small>历史模拟</small></h2><table class="tbl" data-pc-plain>' + head + '<tbody>' +
      (favorites.length ? favorites.map(function (x) { return strat(x.id, x.name, x.row || {}); }) : best.slice(0, 6).map(function (id) { return strat(id, c.label(s, id, rows[id].label), rows[id]); })).join('') + '</tbody></table>' +
      '<p class="small muted">' + (sc ? '回测截至 ' + c.esc(sc.last) + '。' : '') + (favorites.length ? '' : '在策略详情里点“关注策略”，这里会换成你关注的。') + '</p><button class="link" data-page="compare">对比净值与回撤</button></section>' +
      logCard() + '</div></div>';
  }

  // ------------------------------------------------------------------ 策略对比
  function bounds(sc) {
    var d = sc.dates, n = d.length, a = 0, b = n - 1, p = sc.periods[pref.span];
    if (p) { a = d.findIndex(function (x) { return x >= p[0]; }); b = d.length - 1 - d.slice().reverse().findIndex(function (x) { return x <= p[1]; }); }
    else if (/^\d+d$/.test(pref.span)) a = Math.max(0, n - parseInt(pref.span, 10));
    else if (pref.span === 'own' && pref.from && pref.to) {
      a = d.findIndex(function (x) { return x >= pref.from; }); if (a < 0) a = n - 1;
      b = -1; for (var i = 0; i < n; i++) if (d[i] <= pref.to) b = i;
      if (b <= a) { b = Math.min(n - 1, a + 1); if (b === a) a = b - 1; }
    }
    return [a, b];
  }
  // 区间首日的收益要用前一日净值作底；从第一天起算时底就是初始 1
  function cut(eq, r) {
    var base = r[0] > 0 ? eq[r[0] - 1] : 1, nav = [1];
    for (var i = r[0]; i <= r[1]; i++) nav.push(c.isNum(eq[i]) && base ? eq[i] / base : null);
    return nav;
  }
  function stats(nav, days) {
    var ret = [], peak = 1, mdd = 0, under = 0, longest = 0, win = 0, last = nav[nav.length - 1];
    for (var i = 1; i < nav.length; i++) {
      if (!c.isNum(nav[i]) || !c.isNum(nav[i - 1])) return null;
      var x = nav[i] / nav[i - 1] - 1; ret.push(x); if (x > 0) win++;
      if (nav[i] >= peak) { peak = nav[i]; under = 0; } else { under++; longest = Math.max(longest, under); }
      mdd = Math.min(mdd, nav[i] / peak - 1);
    }
    var mean = ret.reduce(function (a, b) { return a + b; }, 0) / ret.length;
    var sd = Math.sqrt(ret.reduce(function (a, b) { return a + (b - mean) * (b - mean); }, 0) / Math.max(1, ret.length - 1));
    var cagr = days >= 180 ? Math.pow(last, 365.25 / days) - 1 : null;
    return { ret: ret, total: last - 1, cagr: cagr, mdd: mdd, vol: sd * Math.sqrt(DAY), ratio: sd ? mean / sd * Math.sqrt(DAY) : null, calmar: c.isNum(cagr) && mdd ? cagr / -mdd : null, longest: longest, win: win / ret.length };
  }
  function corr(a, b) {
    var n = a.length, ma = 0, mb = 0, i; for (i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n;
    var ab = 0, aa = 0, bb = 0; for (i = 0; i < n; i++) { ab += (a[i] - ma) * (b[i] - mb); aa += (a[i] - ma) * (a[i] - ma); bb += (b[i] - mb) * (b[i] - mb); }
    return aa && bb ? ab / Math.sqrt(aa * bb) : null;
  }
  function study(s) {
    var sc = s.site_comparison, r = bounds(sc), rows = c.rows(s), d = sc.dates;
    var start = r[0] > 0 ? d[r[0] - 1] : d[0], days = (Date.parse(d[r[1]]) - Date.parse(start)) / 86400000;
    var out = { dates: [r[0] > 0 ? start : '起始'].concat(d.slice(r[0], r[1] + 1)), first: d[r[0]], last: d[r[1]], rows: {} };
    Object.keys(rows).forEach(function (id) {
      if ((rows[id].equity || []).length !== d.length) return;
      var nav = cut(rows[id].equity, r), st = stats(nav, days);
      if (st) out.rows[id] = Object.assign(st, { nav: nav, name: c.label(s, id, rows[id].label), tag: rows[id].label || id, row: rows[id] });
    });
    return out;
  }
  function compare(s) {
    var sc = s.site_comparison;
    if (!sc) return '<section class="card"><p class="empty">这份快照没有同窗回测，请刷新。</p></section>';
    var data = study(s), ids = pref.picks.filter(function (id) { return data.rows[id]; });
    if (!ids.length) ids = Object.keys(data.rows).slice(0, 2);
    pref.picks = ids;
    var chosen = ids.map(function (id) { return data.rows[id]; });
    var spans = [['all', '全部']].concat(Object.keys(sc.periods).map(function (y) { return [y, y]; }), [['242d', '近一年'], ['60d', '近 60 日']]);
    var order = { total: '区间收益', cagr: '年化', mdd: '最大回撤', vol: '波动', ratio: '收益波动比', calmar: '年化回撤比' };
    var rank = Object.keys(data.rows).sort(function (x, y) {
      var a = data.rows[x][pref.order], b = data.rows[y][pref.order]; if (!c.isNum(a)) return 1; if (!c.isNum(b)) return -1;
      return pref.order === 'vol' ? a - b : b - a;
    });
    var tools = '<section class="card pc-tools"><div class="pc-row">' + ids.map(function (id, i) {
      return '<span class="pc-chip s' + i + '"><i></i>' + c.esc(data.rows[id].name) + '<button type="button" data-drop="' + c.esc(id) + '" aria-label="移除 ' + c.esc(data.rows[id].name) + '">×</button></span>';
    }).join('') + (ids.length < MAX ? '<select data-add aria-label="加入策略"><option value="">＋ 加入策略</option>' + Object.keys(data.rows).filter(function (id) { return !ids.includes(id); }).map(function (id) {
      return '<option value="' + c.esc(id) + '">' + c.esc(data.rows[id].name) + '</option>';
    }).join('') + '</select>' : '<span class="small muted">最多 ' + MAX + ' 条</span>') + '</div>' +
      '<div class="pc-row"><div class="seg" role="group" aria-label="区间">' + spans.map(function (x) { return '<button type="button" data-span="' + x[0] + '" aria-pressed="' + (pref.span === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<label>从 <input type="date" data-from min="' + sc.first + '" max="' + sc.last + '" value="' + data.first + '"></label><label>到 <input type="date" data-to min="' + sc.first + '" max="' + sc.last + '" value="' + data.last + '"></label>' +
      '<label class="pc-check"><input type="checkbox" data-log' + (pref.log ? ' checked' : '') + '>对数纵轴</label></div></section>';
    function row(name, f) { return '<tr><th>' + name + '</th>' + chosen.map(function (x) { return '<td class="n">' + f(x) + '</td>'; }).join('') + '</tr>'; }
    var heads = chosen.map(function (x, i) { return '<th class="n"><span class="pc-key s' + i + '"><i></i>' + c.esc(x.tag) + '</span></th>'; }).join('');
    var table = '<section class="card"><h2>区间指标 <small>' + data.first + ' 至 ' + data.last + '</small></h2><div class="scroll"><table class="tbl" data-pc-name="区间指标" data-pc-plain><thead><tr><th>指标</th>' + heads + '</tr></thead><tbody>' +
      row('区间收益', function (x) { return c.pctc(x.total, 1); }) + row('年化收益', function (x) { return c.isNum(x.cagr) ? c.pctc(x.cagr, 1) : '<span class="muted">不足半年</span>'; }) + row('最大回撤', function (x) { return c.pct(x.mdd, 1); }) +
      row('年化波动', function (x) { return c.pct(x.vol, 1); }) + row('收益波动比', function (x) { return c.num(x.ratio, 2); }) + row('年化回撤比', function (x) { return c.num(x.calmar, 2); }) + row('最长未创新高', function (x) { return x.longest + ' 日'; }) + row('日胜率', function (x) { return c.pct(x.win, 1); }) +
      '</tbody></table></div><p class="small muted">按每日净值计算，收益波动比未扣无风险利率。</p></section>';
    var years = '<section class="card"><h2>逐年收益</h2><div class="scroll"><table class="tbl" data-pc-name="逐年收益" data-pc-plain><thead><tr><th>年份</th>' + heads + '</tr></thead><tbody>' + Object.keys(sc.periods).reverse().map(function (y) {
      return '<tr><th>' + y + '</th>' + chosen.map(function (x) { return '<td class="n">' + c.pctc((x.row.annual || {})[y], 1) + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table></div></section>';
    var matrix = ids.length < 2 ? '' : '<section class="card"><h2>日收益相关性 <small>越接近 1 越同涨同跌</small></h2><div class="scroll"><table class="tbl" data-pc-name="相关性" data-pc-plain><thead><tr><th></th>' + heads + '</tr></thead><tbody>' + chosen.map(function (a, i) {
      return '<tr><th>' + c.esc(a.tag) + '</th>' + chosen.map(function (b, j) { var v = i === j ? 1 : corr(a.ret, b.ret); return '<td class="n pc-heat h' + Math.max(0, Math.min(5, Math.round((v || 0) * 5))) + '">' + c.num(v, 2) + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table></div></section>';
    var league = '<section class="card pc-wide"><h2>全部策略 <small>' + data.first + ' 至 ' + data.last + '，点表头排序，勾选加入对比</small></h2><div class="scroll"><table class="tbl" data-pc-name="策略排行" data-pc-plain><thead><tr><th></th><th>策略</th>' + Object.keys(order).map(function (k) {
      return '<th class="n" aria-sort="' + (pref.order === k ? 'descending' : 'none') + '"><button type="button" data-order="' + k + '">' + order[k] + '</button></th>';
    }).join('') + '<th>成交口径</th></tr></thead><tbody>' + rank.map(function (id) {
      var x = data.rows[id], on = ids.includes(id);
      return '<tr' + (on ? ' class="is-on"' : '') + '><td><input type="checkbox" data-pick-row="' + c.esc(id) + '" aria-label="对比 ' + c.esc(x.name) + '"' + (on ? ' checked' : ids.length >= MAX ? ' disabled' : '') + '></td><td>' + (x.row.kind === 'control' ? c.esc(x.name) : '<button class="link" data-strategy="' + c.esc(id === 'e6full' ? 'e6' : id) + '">' + c.esc(x.name) + '</button>') + '</td><td class="n">' + c.pctc(x.total, 1) + '</td><td class="n">' + c.pct(x.cagr, 1) +
        '</td><td class="n">' + c.pct(x.mdd, 1) + '</td><td class="n">' + c.pct(x.vol, 1) + '</td><td class="n">' + c.num(x.ratio, 2) + '</td><td class="n">' + c.num(x.calmar, 2) + '</td><td class="small muted">' + c.esc(c.basis(id)) + '</td></tr>';
    }).join('') + '</tbody></table></div><p class="small muted">' + c.period(sc) + '。历史模拟，各策略费用与成交假设不同，不代表实盘收益。</p></section>';
    current = { dates: data.dates, rows: chosen };
    return tools + '<section class="card"><h2>净值 <small>区间起点为 1</small></h2><div class="pc-plot" data-plot="nav"></div><p class="pc-read" data-read aria-live="off"></p></section>' +
      '<section class="card"><h2>回撤 <small>距区间内最高点</small></h2><div class="pc-plot" data-plot="dd"></div></section><div class="pc-grid">' + table + years + matrix + '</div>' + league;
  }
  var current = null;
  function plot(box) {
    var kind = box.dataset.plot, W = Math.max(320, box.clientWidth), H = kind === 'nav' ? 340 : 150, L = 8, R = 62, T = 10, B = 24, n = current.dates.length;
    var sets = current.rows.map(function (x) {
      if (kind === 'nav') return x.nav.map(function (v) { return pref.log ? Math.log(v) : v; });
      var peak = 1; return x.nav.map(function (v) { peak = Math.max(peak, v); return v / peak - 1; });
    });
    var flat = [].concat.apply([], sets), lo = Infinity, hi = -Infinity;
    flat.forEach(function (v) { if (v < lo) lo = v; if (v > hi) hi = v; });
    if (kind === 'dd') hi = 0; var span = hi - lo || 1; if (kind === 'nav') { lo -= span * .04; hi += span * .04; } else lo -= span * .04; span = hi - lo;
    var X = function (i) { return L + (W - L - R) * i / (n - 1); }, Y = function (v) { return T + (H - T - B) * (1 - (v - lo) / span); };
    var show = function (v) { return kind === 'dd' ? c.pct(v, 0) : c.xmult(pref.log ? Math.exp(v) : v); };
    var out = '';
    for (var g = 0; g <= 4; g++) { var gv = lo + span * g / 4, gy = Y(gv).toFixed(1); out += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + gy + '" y2="' + gy + '"/><text x="' + (W - R + 8) + '" y="' + (Number(gy) + 4) + '">' + c.esc(show(gv)) + '</text>'; }
    var ticks = Math.min(n - 1, Math.floor((W - R) / 130));
    for (g = 0; g <= ticks; g++) { var i = Math.round((n - 1) * g / ticks); out += '<text y="' + (H - 6) + '" x="' + X(i).toFixed(1) + '" text-anchor="' + (g === 0 ? 'start' : g === ticks ? 'end' : 'middle') + '">' + c.esc(i === 0 && current.dates[0] === '起始' ? current.dates[1] : current.dates[i]) + '</text>'; }
    sets.forEach(function (a, k) { var d = ''; for (var j = 0; j < n; j++) d += (j ? 'L' : 'M') + X(j).toFixed(1) + ' ' + Y(a[j]).toFixed(1); out += '<path class="pc-line s' + k + '" d="' + d + '"/>'; });
    box.innerHTML = '<svg class="chart" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + (kind === 'nav' ? '净值对比曲线' : '回撤对比曲线') + '">' + out + '<line class="pc-cross" y1="' + T + '" y2="' + (H - B) + '" x1="-9" x2="-9"/></svg>';
    box.onmousemove = function (e) { cross(Math.round((e.clientX - box.getBoundingClientRect().left - L) / (W - L - R) * (n - 1))); };
    box.onmouseleave = function () { cross(n - 1, true); };
    box.pcX = X;
  }
  function cross(i, away) {
    var n = current.dates.length; i = Math.max(0, Math.min(n - 1, i));
    all('[data-plot]').forEach(function (box) { var l = one('.pc-cross', box), x = away ? -9 : box.pcX(i); if (l) { l.setAttribute('x1', x); l.setAttribute('x2', x); } });
    var read = one('[data-read]'); if (!read) return;
    read.innerHTML = '<b class="num">' + c.esc(current.dates[i]) + '</b>' + current.rows.map(function (x, k) {
      var peak = 1; for (var j = 0; j <= i; j++) peak = Math.max(peak, x.nav[j]);
      return '<span class="pc-key s' + k + '"><i></i>' + c.esc(x.name) + ' <b class="num">' + c.esc(c.xmult(x.nav[i])) + '</b> <small>回撤 ' + c.pct(x.nav[i] / peak - 1, 1) + '</small></span>';
    }).join('');
  }
  function plots() {
    if (c.state.tab !== 'compare' || !current) return;
    var boxes = all('[data-plot]'); boxes.forEach(plot); if (boxes.length) cross(current.dates.length - 1, true);
  }

  // ------------------------------------------------------------------ 个股
  function deals(s) {
    var book = ((s.f_catalog || {}).recentStockTrades || {}).accounts || {}, map = new Map();
    Object.keys(book).forEach(function (id) {
      book[id].forEach(function (r) {
        var k = [r.date, r.time, r.code, r.side, r.leg].join('|');
        if (!map.has(k)) map.set(k, Object.assign({ ids: [], lo: r.price, hi: r.price }, r));
        var x = map.get(k); if (!x.ids.includes(id)) x.ids.push(id); x.lo = Math.min(x.lo, r.price); x.hi = Math.max(x.hi, r.price);
      });
    });
    return Array.from(map.values()).sort(function (a, b) { return (b.date + b.time).localeCompare(a.date + a.time) || a.code.localeCompare(b.code); });
  }
  var table = null;
  function quotes(s) {
    if (table && table.owner === s) return table.rows;
    var st = s.stocks || {}, rows = Object.keys(st.series || {}).map(function (code) {
      var x = st.series[code], i = lastNum(x.c), v = x.v || [];
      function back(k) { return i - k >= 0 && c.isNum(x.c[i - k]) ? x.c[i] / x.c[i - k] - 1 : null; }
      var five = v.slice(Math.max(0, i - 5), i).filter(c.isNum), hi = Math.max.apply(null, (x.h || x.c).filter(c.isNum));
      return { code: code, name: x.name || '', last: x.c[i], d1: back(1), d5: back(5), d20: back(20), all: back(Math.min(i, 59)), off: x.c[i] / hi - 1, vol: five.length && c.isNum(v[i]) ? v[i] / (five.reduce(function (a, b) { return a + b; }, 0) / five.length) : null };
    }).filter(function (x) { return c.isNum(x.last); });
    table = { owner: s, rows: rows }; return rows;
  }
  var COLS = [['last', '收盘'], ['d1', '当日'], ['d5', '5 日'], ['d20', '20 日'], ['all', '60 日'], ['off', '距高点'], ['vol', '量比']];
  function stockRows(s) {
    var w = stock.word.trim().toLowerCase();
    return quotes(s).filter(function (x) { return !w || x.code.includes(w) || x.name.toLowerCase().includes(w); }).sort(function (a, b) {
      var x = a[stock.key], y = b[stock.key]; if (!c.isNum(x)) return 1; if (!c.isNum(y)) return -1; return stock.down ? y - x : x - y;
    });
  }
  function stockBody(rows) {
    return rows.map(function (x) {
      return '<tr data-stock="' + c.esc(x.code) + '" tabindex="0"' + (x.code === stock.code ? ' aria-selected="true"' : '') + '><td>' + c.esc(x.name) + '<span class="nm num">' + c.esc(c.short(x.code)) + '</span></td><td class="n">' + c.num(x.last, 2) + '</td>' +
        ['d1', 'd5', 'd20', 'all'].map(function (k) { return '<td class="n">' + c.pctc(x[k], 1) + '</td>'; }).join('') + '<td class="n">' + c.pct(x.off, 1) + '</td><td class="n">' + c.num(x.vol, 2) + '</td></tr>';
    }).join('') || '<tr><td colspan="8" class="empty">没有匹配的股票</td></tr>';
  }
  function stocks(s) {
    var rows = stockRows(s); if (!rows.length && !stock.word) return '<section class="card"><p class="empty">这份快照没有个股走势。</p></section>';
    if (!stock.code && rows.length) stock.code = rows[0].code;
    return '<div class="pc-stocks"><section class="card pc-list-card"><div class="pc-row"><input type="search" data-stock-word placeholder="名称或代码" aria-label="查找股票" value="' + c.esc(stock.word) + '"><span class="small muted" data-stock-count>' + rows.length + ' 只</span></div>' +
      '<div class="pc-scroll"><table class="tbl" data-pc-name="个股" data-pc-plain><thead><tr><th>股票</th>' + COLS.map(function (x) { return '<th class="n" aria-sort="' + (stock.key === x[0] ? stock.down ? 'descending' : 'ascending' : 'none') + '"><button type="button" data-stock-sort="' + x[0] + '">' + x[1] + '</button></th>'; }).join('') + '</tr></thead><tbody>' + stockBody(rows) + '</tbody></table></div>' +
      '<p class="small muted">只含策略关注过、随快照附带走势的股票，不是全市场。截至 ' + c.esc(s.stocks.dates[s.stocks.dates.length - 1]) + '，' + (s.stocks.adjust === 'raw' ? '未复权' : '前复权') + '。</p></section><div data-stock-view>' + stockView(s) + '</div></div>';
  }
  function stockView(s) {
    var x = (s.stocks.series || {})[stock.code]; if (!x) return '<section class="card"><p class="empty">从左边选一只股票。</p></section>';
    var q = quotes(s).find(function (r) { return r.code === stock.code; }) || {}, own = deals(s).filter(function (r) { return r.code === stock.code; });
    return '<section class="card"><h2>' + c.esc(x.name) + ' <small class="num">' + c.esc(c.short(stock.code)) + '</small></h2><div class="tiles">' + COLS.map(function (k) {
      return '<div class="tile"><span>' + k[1] + '</span><b>' + (k[0] === 'last' ? c.num(q.last, 2) : k[0] === 'vol' ? c.num(q.vol, 2) : k[0] === 'off' ? c.pct(q.off, 1) : c.pctc(q[k[0]], 1)) + '</b></div>';
    }).join('') + '</div><div class="pc-plot" data-kline></div><p class="pc-read" data-kread></p></section>' +
      '<section class="card"><h2>各策略对它的模拟成交 <small>' + own.length + ' 笔</small></h2>' + (own.length ? dealTable(s, own) : '<p class="empty">近期没有策略买卖过它。</p>') + '</section>';
  }
  function kline() {
    var box = one('[data-kline]'); if (!box) return;
    var s = c.state.snap, x = s.stocks.series[stock.code], d = s.stocks.dates, n = d.length, W = Math.max(320, box.clientWidth), PH = 300, VH = 70, T = 8, R = 56, G = 14, H = T + PH + G + VH + 22, step = (W - R) / n;
    var o = x.o || x.c, h = x.h || x.c, l = x.l || x.c, v = x.v || [], lo = Math.min.apply(null, l.filter(c.isNum)), hi = Math.max.apply(null, h.filter(c.isNum)), pad = (hi - lo || hi * .02 || 1) * .04; lo -= pad; hi += pad;
    var top = Math.max.apply(null, v.filter(c.isNum).concat(1)), X = function (i) { return step * (i + .5); }, Y = function (p) { return T + PH * (1 - (p - lo) / (hi - lo)); }, out = '';
    for (var g = 0; g <= 4; g++) { var p = lo + (hi - lo) * g / 4, y = Y(p).toFixed(1); out += '<line class="grid" x1="0" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/><text x="' + (W - R + 8) + '" y="' + (Number(y) + 4) + '">' + p.toFixed(2) + '</text>'; }
    for (var i = 0; i < n; i++) {
      if (![o[i], h[i], l[i], x.c[i]].every(c.isNum)) continue;
      var k = x.c[i] >= o[i] ? 'ku' : 'kd', bw = Math.max(1, step * .64), a = Y(Math.max(o[i], x.c[i])), b = Y(Math.min(o[i], x.c[i])), vh = c.isNum(v[i]) ? VH * v[i] / top : 0;
      out += '<line class="' + k + '" x1="' + X(i).toFixed(1) + '" x2="' + X(i).toFixed(1) + '" y1="' + Y(h[i]).toFixed(1) + '" y2="' + Y(l[i]).toFixed(1) + '"/><rect class="' + k + '" x="' + (X(i) - bw / 2).toFixed(1) + '" y="' + a.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(1, b - a).toFixed(1) + '"/><rect class="' + k + ' vol" x="' + (X(i) - bw / 2).toFixed(1) + '" y="' + (T + PH + G + VH - vh).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + vh.toFixed(1) + '"/>';
    }
    [5, 10, 20].forEach(function (m, j) { var gap = true, path = ''; c.ma(x.c, m).forEach(function (q, i) { if (!c.isNum(q)) { gap = true; return; } path += (gap ? 'M' : 'L') + X(i).toFixed(1) + ' ' + Y(q).toFixed(1); gap = false; }); if (path) out += '<path class="pc-line s' + [0, 1, 2][j] + '" d="' + path + '"/>'; });
    for (g = 0; g <= 4; g++) { i = Math.round((n - 1) * g / 4); out += '<text y="' + (H - 4) + '" x="' + X(i).toFixed(1) + '" text-anchor="' + (g ? g === 4 ? 'end' : 'middle' : 'start') + '">' + c.esc(d[i]) + '</text>'; }
    box.innerHTML = '<svg class="chart kline" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + c.esc(x.name) + ' 日 K 线">' + out + '<line class="pc-cross" y1="' + T + '" y2="' + (T + PH + G + VH) + '" x1="-9" x2="-9"/></svg>';
    function read(i, away) {
      i = Math.max(0, Math.min(n - 1, i)); var line = one('.pc-cross', box), prev = i ? x.c[i - 1] : null, at = away ? -9 : X(i); line.setAttribute('x1', at); line.setAttribute('x2', at);
      var m = [5, 10, 20].map(function (k) { return c.ma(x.c, k)[i]; });
      one('[data-kread]').innerHTML = '<b class="num">' + c.esc(d[i]) + '</b><span>开 ' + c.num(o[i]) + '</span><span>高 ' + c.num(h[i]) + '</span><span>低 ' + c.num(l[i]) + '</span><span>收 ' + c.num(x.c[i]) + '</span><span>' + c.pctc(c.isNum(prev) ? x.c[i] / prev - 1 : null, 2) + '</span>' + m.map(function (q, j) { return '<span class="pc-key s' + j + '"><i></i>MA' + [5, 10, 20][j] + ' ' + c.num(q) + '</span>'; }).join('');
    }
    box.onmousemove = function (e) { read(Math.floor((e.clientX - box.getBoundingClientRect().left) / step)); };
    box.onmouseleave = function () { read(lastNum(x.c), true); };
    read(lastNum(x.c), true);
  }
  function choose(code) {
    stock.code = code; one('[data-stock-view]').innerHTML = stockView(c.state.snap); kline(); tidy();
    all('[data-stock]').forEach(function (r) { if (r.dataset.stock === code) r.setAttribute('aria-selected', 'true'); else r.removeAttribute('aria-selected'); });
  }

  // ------------------------------------------------------------------ 模拟成交汇总
  function dealTable(s, rows) {
    var names = c.rows(s);
    return '<div class="scroll"><table class="tbl" data-pc-name="模拟成交"><thead><tr><th>日期</th><th>时间</th><th>股票</th><th>方向</th><th class="n">成交价</th><th>来源</th><th>策略</th></tr></thead><tbody>' + rows.map(function (r) {
      return '<tr><td class="num">' + c.esc(r.date) + '</td><td class="num">' + c.esc(r.time || '—') + '</td><td><button class="link" data-see="' + c.esc(r.code) + '">' + c.esc(r.name || c.short(r.code)) + '</button><span class="nm num">' + c.esc(c.short(r.code)) + '</span></td><td class="' + (r.side === 'buy' ? 'up' : 'down') + '">' + (r.side === 'buy' ? '买入' : '卖出') + '</td><td class="n num">' + c.num(r.lo, 2) + (r.hi - r.lo > .005 ? ' ~ ' + c.num(r.hi, 2) : '') +
        '</td><td>' + c.esc(r.leg) + '</td><td class="pc-tags">' + r.ids.map(function (id) { return '<button class="link" data-strategy="' + c.esc(id === 'e6full' ? 'e6' : id) + '" title="' + c.esc(c.label(s, id, id)) + '">' + c.esc((names[id] || {}).label || id) + '</button>'; }).join(' ') + '</td></tr>';
    }).join('') + '</tbody></table></div>';
  }
  function dealRows(s) {
    var w = deal.word.trim().toLowerCase();
    return deals(s).filter(function (r) { return (!deal.id || r.ids.includes(deal.id)) && (!deal.side || r.side === deal.side) && (!w || (r.code + ' ' + r.name + ' ' + r.date).toLowerCase().includes(w)); });
  }
  function dealView(s) { var rows = dealRows(s); return rows.length ? '<p class="small muted">' + rows.length + ' 笔</p>' + dealTable(s, rows) : '<p class="empty">没有符合条件的成交。</p>'; }
  function trades(s) {
    var book = (s.f_catalog || {}).recentStockTrades;
    if (!book) return '<section class="card"><p class="empty">这份快照没有模拟成交。</p></section>';
    return '<section class="card pc-tools"><div class="pc-row"><input type="search" data-deal-word placeholder="股票名称、代码或日期" aria-label="查找成交" value="' + c.esc(deal.word) + '"><select data-deal-id aria-label="策略"><option value="">全部策略</option>' + Object.keys(book.accounts).map(function (id) {
      return '<option value="' + c.esc(id) + '"' + (id === deal.id ? ' selected' : '') + '>' + c.esc(c.label(s, id, id)) + '</option>';
    }).join('') + '</select><select data-deal-side aria-label="方向"><option value="">买入和卖出</option><option value="buy"' + (deal.side === 'buy' ? ' selected' : '') + '>只看买入</option><option value="sell"' + (deal.side === 'sell' ? ' selected' : '') + '>只看卖出</option></select></div>' +
      '<p class="small muted">每个账户每条腿保留最近 ' + c.esc(book.limit) + ' 笔，截至 ' + c.esc(book.last) + '。多个策略在同一时点买卖同一只股票时合成一行。历史模拟，不是实盘成交。</p></section><section class="card" data-deals>' + dealView(s) + '</section>';
  }

  // ------------------------------------------------------------------ 策略页左侧列表
  function pane() {
    var old = one('.pc-pane'); if (old) old.remove();
    var on = c.state.phase === 'ready' && c.state.tab === 'strategies' && !!c.state.detail && wide();
    c.app.classList.toggle('pc-split', on); if (!on) return;
    var s = c.state.snap, groups = new Map();
    c.directory(s).forEach(function (x) { if (!groups.has(x.family)) groups.set(x.family, []); groups.get(x.family).push(x); });
    var box = el('<aside class="pc-pane" aria-label="策略列表"><input type="search" placeholder="筛选策略" aria-label="筛选策略"><div></div></aside>');
    one('div', box).innerHTML = Array.from(groups).map(function (g) {
      return '<section><h2>' + c.esc(g[0]) + '</h2>' + g[1].map(function (x) {
        return '<button type="button" data-strategy="' + c.esc(x.page) + '" data-find="' + c.esc(c.findable(x, s)) + '"' + (c.state.detail === x.page ? ' aria-current="page"' : '') + '><span>' + c.esc(x.name) + '</span>' + (x.row ? '<small class="num">' + c.pct(x.row.cagr, 0) + '</small>' : '') + '</button>';
      }).join('') + '</section>';
    }).join('') + '<section><h2>参考</h2><button type="button" data-strategy="f-catalog"' + (c.state.detail === 'f-catalog' ? ' aria-current="page"' : '') + '><span>代号与条件</span></button><button type="button" data-strategy="guide"' + (c.state.detail === 'guide' ? ' aria-current="page"' : '') + '><span>说明</span></button></section>';
    var input = one('input', box); input.value = paneWord;
    function filter() {
      paneWord = input.value; var words = paneWord.trim().toLowerCase().split(/\s+/).filter(Boolean);
      all('section', box).forEach(function (g) { var any = false; all('button', g).forEach(function (b) { b.hidden = !words.every(function (w) { return (b.dataset.find || b.textContent.toLowerCase()).includes(w); }); any = any || !b.hidden; }); g.hidden = !any; });
    }
    input.oninput = filter; filter();
    one('main').before(box); box.scrollTop = paneTop;
    box.addEventListener('scroll', function () { paneTop = box.scrollTop; }, { passive: true });
  }

  // ------------------------------------------------------------------ 表格：点表头排序、导出
  function value(td) {
    var text = (td.childNodes.length > 1 && td.querySelector('.nm') ? Array.from(td.childNodes).filter(function (n) { return !(n.classList && n.classList.contains('nm')); }).map(function (n) { return n.textContent; }).join('') : td.textContent).trim();
    var m = /^[+\-−]?[\d,]*\.?\d+(?=\s*(?:%|万|亿|元|倍|x|×|日|天|只|股|笔|次|$))/.exec(text);
    if (!m) return text; var v = parseFloat(m[0].replace(/,/g, '').replace('−', '-')), unit = text.slice(m[0].length).trim();
    return v * (unit[0] === '万' ? 1e4 : unit[0] === '亿' ? 1e8 : 1);
  }
  function regular(t) {
    var head = t.tHead && t.tHead.rows[0], rows = t.tBodies[0] ? Array.from(t.tBodies[0].rows) : [];
    return head && rows.length > 2 && rows.every(function (r) { return r.cells.length === head.cells.length && !Array.from(r.cells).some(function (x) { return x.colSpan > 1 || x.rowSpan > 1; }); });
  }
  function tidy() {
    all('main table').forEach(function (t) {
      if (t.dataset.pcDone || t.closest('[data-live-region]') || !t.tHead) return; t.dataset.pcDone = '1';
      if (!('pcPlain' in t.dataset) && regular(t)) Array.from(t.tHead.rows[0].cells).forEach(function (th, i) {
        if (!th.textContent.trim() || th.querySelector('button')) return;
        var b = document.createElement('button'); b.type = 'button'; b.className = 'pc-sort'; while (th.firstChild) b.append(th.firstChild); th.append(b); th.setAttribute('aria-sort', 'none');
        b.addEventListener('click', function () {
          var down = th.getAttribute('aria-sort') !== 'descending', body = t.tBodies[0];
          var rows = Array.from(body.rows).map(function (r, k) { return [value(r.cells[i]), k, r]; }).sort(function (x, y) {
            var a = x[0], z = y[0], na = typeof a === 'number', nz = typeof z === 'number';
            if (na !== nz) return na ? -1 : 1; var d = na ? a - z : a.localeCompare(z, 'zh-CN', { numeric: true }); return (down ? -d : d) || x[1] - y[1];
          });
          rows.forEach(function (r) { body.append(r[2]); });
          Array.from(t.tHead.rows[0].cells).forEach(function (x) { if (x.hasAttribute('aria-sort')) x.setAttribute('aria-sort', x === th ? down ? 'descending' : 'ascending' : 'none'); });
        });
      });
      if (t.rows.length < 6 || t.closest('.sheet')) return;
      var bar = el('<p class="pc-export"><button type="button" class="link">导出表格</button></p>'), wrap = t.closest('.scroll,.pc-scroll') || t; wrap.after(bar);
      bar.firstChild.addEventListener('click', function () {
        var card = t.closest('section'), h = card && card.querySelector('h2');
        csv('牛牛-' + (t.dataset.pcName || (h && h.firstChild.textContent.trim()) || '表格') + '-' + c.state.snap.data_date, Array.from(t.rows).map(function (r) {
          return Array.from(r.cells).map(function (x) { return Array.from(x.childNodes).map(function (n) { return n.textContent; }).join(' '); });
        }));
      });
    });
  }

  // ------------------------------------------------------------------ 全局搜索
  var dialog = null, hits = [], at = 0;
  function palette() {
    if (c.state.phase !== 'ready' || (dialog && dialog.open)) return;
    if (!dialog) {
      dialog = el('<dialog id="pc-find" aria-label="搜索"><input type="search" placeholder="策略、条件、股票或页面" aria-label="搜索" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="pc-hits"><ul id="pc-hits" role="listbox"></ul><p>↑↓ 选择　Enter 打开　Esc 关闭</p></dialog>');
      document.body.append(dialog); var input = one('input', dialog);
      input.addEventListener('input', function () { seek(input.value); });
      input.addEventListener('keydown', function (e) {
        if (e.isComposing) return;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % (hits.length || 1); mark(); }
        else if (e.key === 'Enter' && hits[at]) { e.preventDefault(); run(hits[at]); }
      });
      dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); var li = e.target.closest('li'); if (li) run(hits[Number(li.dataset.i)]); });
    }
    if (c.state.snap.history_iv && !c.state.snap.stocks) c.loadHistory(c.state.snap);          // 个股在完整快照里
    dialog.showModal(); one('input', dialog).value = ''; seek('');
  }
  function run(h) { dialog.close(); h[2](); }
  function seek(text) {
    var s = c.state.snap, w = text.trim().toLowerCase(), words = w.split(/\s+/).filter(Boolean);
    function ok(t) { t = t.toLowerCase(); return words.every(function (x) { return t.includes(x); }); }
    hits = PAGES.filter(function (p) { return ok(p[1] + ' ' + p[0]); }).map(function (p) { return ['页面', p[1], function () { page(p[0]); }]; });
    if (w) {
      var found = c.directory(s).filter(function (x) { return ok(c.findable(x, s)); });
      found.sort(function (a, b) { function r(x) { var n = (x.id + ' ' + x.name).toLowerCase(); return x.id.toLowerCase() === w ? 0 : n.startsWith(w) ? 1 : n.includes(w) ? 2 : 3; } return r(a) - r(b); });
      hits = hits.concat(found.slice(0, 12).map(function (x) { return ['策略', x.name, function () { c.go('strategies', x.page); }, x.info]; }));
      var series = (s.stocks || {}).series || {};
      hits = hits.concat(Object.keys(series).filter(function (k) { return ok(k + ' ' + (series[k].name || '')); }).slice(0, 12).map(function (k) { return ['个股', series[k].name + ' ' + c.short(k), function () { stock.code = k; stock.word = ''; c.go('stocks'); }]; }));
      var entries = c.entries(s);
      hits = hits.concat(Object.keys(entries).filter(function (k) { return ok(k); }).slice(0, 6).map(function (k) { return ['代号', k, function () { c.go('strategies', 'f-catalog'); var q = one('#code-search'); if (q) { q.value = k; q.dispatchEvent(new Event('input')); } }, entries[k]]; }));
      hits.push(['日志', '在研究日志里搜索“' + text.trim() + '”', function () { try { sessionStorage.setItem('niuniu.pc.find', text.trim()); } catch (e) { /* 无痕模式 */ } location.href = 'journal.html'; }]);
    }
    at = 0;
    one('ul', dialog).innerHTML = hits.map(function (h, i) { return '<li role="option" id="pc-hit-' + i + '" data-i="' + i + '"><small>' + h[0] + '</small><b>' + c.esc(h[1]) + '</b>' + (h[3] ? '<span>' + c.esc(String(h[3]).slice(0, 60)) + '</span>' : '') + '</li>'; }).join('');
    mark();
  }
  function mark() {
    all('li', dialog).forEach(function (li, i) { li.setAttribute('aria-selected', String(i === at)); if (i === at) li.scrollIntoView({ block: 'nearest' }); });
    one('input', dialog).setAttribute('aria-activedescendant', hits.length ? 'pc-hit-' + at : '');
  }
  function help() {
    var box = document.getElementById('pc-help') || el('<dialog id="pc-help" aria-label="快捷键"><h2>快捷键</h2><dl>' + [['Ctrl / ⌘ + K，或 /', '搜索策略、条件、股票、页面'], ['1 到 9', '切换左侧页面'], ['R', '刷新数据'], ['[', '收起或展开侧栏'], ['Esc', '关闭弹层'], ['J / K', '研究日志里下一篇、上一篇']].map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('') + '</dl><button class="btn">关闭</button></dialog>');
    if (!box.isConnected) { document.body.append(box); box.querySelector('button').onclick = function () { box.close(); }; }
    box.showModal();
  }

  // ------------------------------------------------------------------ 事件
  function page(id) { if (id === 'journal') location.href = 'journal.html'; else c.go(id); }
  function again() { var y = window.scrollY; save(); c.render(); window.scrollTo(0, y); }
  function refocus(sel) { var x = one(sel); if (x) x.focus({ preventScroll: true }); }
  function toggle(id) { var i = pref.picks.indexOf(id); if (i >= 0) { if (pref.picks.length > 1) pref.picks.splice(i, 1); else c.toast('至少保留一条'); } else if (pref.picks.length < MAX) pref.picks.push(id); again(); }
  document.addEventListener('click', function (e) {
    if (!c || !e.target.closest) return;
    var b = e.target.closest('button,[data-stock]'); if (!b) return; var d = b.dataset;
    if (d.page) page(d.page);
    else if (d.strategy) c.go('strategies', d.strategy);
    else if ('slim' in d) { pref.slim = !pref.slim; save(); drawSide(); plots(); kline(); }
    else if ('help' in d) help();
    else if ('pcFind' in d) palette();
    else if (d.drop) toggle(d.drop);
    else if (d.span) { pref.span = d.span; again(); refocus('[data-span="' + d.span + '"]'); }
    else if (d.order) { pref.order = d.order; again(); refocus('[data-order="' + d.order + '"]'); }
    else if (d.stockSort) { if (stock.key === d.stockSort) stock.down = !stock.down; else { stock.key = d.stockSort; stock.down = true; } again(); refocus('[data-stock-sort="' + d.stockSort + '"]'); }
    else if (d.stock) choose(d.stock);
    else if (d.see) { stock.code = d.see; stock.word = ''; if (((c.state.snap.stocks || {}).series || {})[d.see] || c.state.snap.history_iv) c.go('stocks'); else c.toast('快照没有附带它的走势'); }
  });
  document.addEventListener('change', function (e) {
    if (!c) return; var x = e.target, d = x.dataset;
    if ('theme' in d) window.niuniuTheme.set(x.value);
    else if ('alerts' in d) alerts(x);
    else if ('add' in d && x.value) toggle(x.value);
    else if (d.pickRow) { toggle(d.pickRow); refocus('[data-pick-row="' + CSS.escape(d.pickRow) + '"]'); }
    else if ('log' in d) { pref.log = x.checked; again(); refocus('[data-log]'); }
    else if ('from' in d || 'to' in d) { var a = one('[data-from]').value, b = one('[data-to]').value; if (!a || !b) return; if (a >= b) { c.toast('开始日期要早于结束日期'); return; } pref.span = 'own'; pref.from = a; pref.to = b; again(); }
    else if ('dealId' in d || 'dealSide' in d) { deal.id = one('[data-deal-id]').value; deal.side = one('[data-deal-side]').value; one('[data-deals]').innerHTML = dealView(c.state.snap); tidy(); }
  });
  function typed(e) {
    if (!c || e.isComposing) return; var x = e.target, d = x.dataset || {};
    if ('stockWord' in d) { stock.word = x.value; var rows = stockRows(c.state.snap); one('.pc-list-card tbody').innerHTML = stockBody(rows); one('[data-stock-count]').textContent = rows.length + ' 只'; }
    else if ('dealWord' in d) { deal.word = x.value; one('[data-deals]').innerHTML = dealView(c.state.snap); tidy(); }
  }
  document.addEventListener('input', typed); document.addEventListener('compositionend', typed);
  document.addEventListener('keydown', function (e) {
    if (!c || e.isComposing) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); palette(); return; }
    var row = e.target.closest && e.target.closest('[data-stock]');
    if (row && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault(); var next = e.key === 'ArrowDown' ? row.nextElementSibling : e.key === 'ArrowUp' ? row.previousElementSibling : row;
      if (next && next.dataset.stock) { next.focus(); choose(next.dataset.stock); } return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || c.state.phase !== 'ready' || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || document.querySelector('dialog[open]')) return;
    if (e.key === 'Escape' && c.state.stock) { c.state.stock = null; c.render(); }
    else if (e.key === '/') { e.preventDefault(); palette(); }
    else if (e.key === '?') help();
    else if (e.key === '[') { pref.slim = !pref.slim; save(); drawSide(); plots(); kline(); }
    else if (e.key.toLowerCase() === 'r') c.refresh();
    else if (/^[1-9]$/.test(e.key)) page(PAGES[Number(e.key) - 1][0]);
  });
  function alerts(box) {
    if (!box.checked) { pref.alerts = false; save(); return; }
    if (!('Notification' in window)) { box.checked = false; c.toast('这个浏览器不支持桌面提醒'); return; }
    Notification.requestPermission().then(function (p) { pref.alerts = p === 'granted'; box.checked = pref.alerts; save(); if (!pref.alerts) c.toast('浏览器没有允许通知，可在地址栏的网站设置里打开', 4000); });
  }
  // 鼠标移到原有图表上直接显示数值，不用点
  var hover = null;
  document.addEventListener('mousemove', function (e) {
    if (!c || !e.target.closest) return;
    var k = e.target.closest('.kc'), h = k ? null : e.target.closest('rect[data-reader]');
    if (k) { hover = k; c.tipShow(e.clientX + 12, e.clientY - 6, k.getAttribute('data-t')); }
    else if (h) { var r = h.getBoundingClientRect(), f = c.readers[Number(h.dataset.reader)]; if (r.width && f) { hover = h; c.tipShow(e.clientX + 12, e.clientY - 6, f((e.clientX - r.left) / r.width)); } }
    else if (hover) { hover = null; c.tipHide(); }
  });
  var sizing = 0, was = wide();
  addEventListener('resize', function () { cancelAnimationFrame(sizing); sizing = requestAnimationFrame(function () { if (!c) return; plots(); kline(); if (wide() !== was) { was = wide(); pane(); } }); });

  // ------------------------------------------------------------------ 交给 app.js 的接口
  var working = false;
  window.niuniuShell = {
    home: 'desk',
    has: function (tab) { return Object.prototype.hasOwnProperty.call(EXTRA, tab); },
    title: function (tab) { return EXTRA[tab] || ''; },
    live: function (tab) { return tab === 'desk'; },
    needsHistory: function (tab) { return tab === 'compare' || tab === 'stocks'; },
    liveView: liveView,
    view: function (tab, s) { return tab === 'desk' ? desk(s) : tab === 'compare' ? compare(s) : tab === 'stocks' ? stocks(s) : trades(s); },
    attach: function (tools) {
      c = tools;
      var first = true; try { first = !localStorage.getItem('niuniu_mobile_pref'); } catch (e) { /* 无痕模式 */ }
      if (first && !location.hash) c.state.tab = 'desk';
      // 第一次打开时离线组件还没接管，首页数据没存下；接管后补存一次，断网也能打开
      var sw = navigator.serviceWorker;
      if (sw && !sw.controller) sw.addEventListener('controllerchange', function () { fetch('home.json', { cache: 'no-cache' }).catch(function () {}); }, { once: true });
      // 侧栏的实盘状态：不在实盘类页面时每 30 秒读一次；开了提醒时后台每 60 秒读一次
      var turn = 0;
      setInterval(function () {
        turn++; if (c.state.phase !== 'ready' || c.live().pending) return;
        var watching = ['desk', 'live', 'today'].includes(c.state.tab) && !document.hidden;
        if (watching || (document.hidden && (!pref.alerts || turn % 2))) return;
        c.fetchLive().then(function () { watch(); pill(); });
      }, 30000);
    },
    after: function () {
      if (working || !c) return; working = true;
      try {
        watch(); drawSide(); pane();
        document.title = c.state.phase !== 'ready' ? '牛牛工作台' : (EXTRA[c.state.tab] || (PAGES.find(function (p) { return p[0] === c.state.tab; }) || ['', ''])[1]) + ' · 牛牛工作台';
        if (c.state.phase !== 'ready') return;
        if (!c.live().loaded && !c.live().pending) c.fetchLive().then(function () { watch(); pill(); });
        var refresh = one('#refresh');
        if (refresh && !one('[data-pc-find]')) refresh.before(el('<button type="button" class="btn pc-find" data-pc-find>搜索 <kbd>' + (/Mac/.test(navigator.platform) ? '⌘' : 'Ctrl') + ' K</kbd></button>'));
        if (c.state.tab === 'live' && !one('[data-pc-log]')) one('main').append(el(logCard()));
        else if (one('[data-pc-log]')) one('[data-pc-log]').replaceWith(el(logCard()));
        tidy(); plots(); kline();
      } finally { working = false; }
    }
  };
})();
