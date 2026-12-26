# 牛牛策略（手机版）

手机网页默认打开 P1 实盘计划，使用原有口令在本机解密快照。研究计划可在首页单独切换。

| 数据 | 使用位置 |
|---|---|
| `home.json` | 首次解锁、当日计划、策略目录和摘要 |
| `research.json` | 与轻量快照配对的完整研究数据，进入历史详情或个股走势时读取 |
| `data.json` | 旧客户端使用的完整快照 |
| `GET /api/trade/status` | 登录后的首页和实盘页在前台每 15 秒读取。字段包括实盘心跳、券商账户快照、委托与成交、按交易日留存的分母验收回执 |

新版发布先校验 P1、G1 和只读接口，再写入完整研究数据，最后切换轻量快照。旧客户端独立更新 `data.json` 时，新版继续读取已验收的数据对。发布回执保存在本机 `artifacts/_home/mobile_content_receipt.json`。

## 第一次设置（电脑上做一次）

```bash
# 1) 部署页面：传文件、建 nginx 站点、申请 HTTPS 证书（要求 ssh 能免密登录，二级域名已解析到服务器）
python scripts/mobile/deploy_mobile.py --host root@服务器IP --domain 二级域名

# 2) 告诉牛牛往哪推，并生成口令（口令存在 artifacts/_home/mobile_passphrase，权限 600）
python -m quantlab.dipbuy.mobile_export setup --output artifacts \
    --host root@服务器IP --remote-dir /www/wwwroot/二级域名 --url https://二级域名

# 3) 先推一次
python -m quantlab.dipbuy.mobile_export push --output artifacts

# 4) 手机 Safari 打开网址 → 输入口令 → 分享 → 添加到主屏幕
cat artifacts/_home/mobile_passphrase
```

之后不用管：牛牛开着时，每次数据变新、台账记完会自动推；电脑上改了持仓也会立刻重推。
想手动更新：重复第 3 步。换口令：`setup ... --new-passphrase`，再 `push`，手机要重新输入。

## 安全

- 静态研究快照在服务器和传输时均为密文（AES-256-GCM，口令经 PBKDF2-SHA256 30 万次迭代派生密钥）；口令只在电脑和手机上。
- 手机页只读，没有任何写入接口；页面不向任何地址发送数据（CSP `connect-src 'self'`）。
- 口令保存在手机浏览器的本地存储里，“说明”页底部可以忘记口令并锁定。

## 文件

| 文件 | 作用 |
|---|---|
| `index.html` `style.css` `app.js` | 页面（无框架、无外部依赖） |
| `sw.js` | 离线外壳：断网时显示上次的快照 |
| `manifest.webmanifest` `icon-*.png` | 添加到主屏幕用 |
| `../../src/quantlab/dipbuy/mobile_export.py` | 快照 / 加密 / 推送（电脑端） |
| `../../scripts/mobile/deploy_mobile.py` | 部署脚本 |

已解锁站点的读者可直接查看实盘。启用 share_live_status 的发布目标会随加密快照同步状态读取权限。状态接口仅接受只读请求，浏览器禁止缓存实盘响应。

## v101 的 P2 状态与回放

手机页按实盘回报识别 P2。首页分开显示 F7-7、G4、三种时间和量比分母，保留 P1 回报的兼容视图。G4 的旧 g1 字段只是同一份账本，不计为第二个仓位。上一个交易日已跳过不代表今天已跳过。日线配对与入场时有效行情分别验收。

策略目录支持 #P2 与 #G4。专项汇总只从已授权的 GET /api/trade/status?view=p2_study 读取。汇总文件位于服务端交易目录，禁止放入站点静态目录、快照或离线缓存。实盘状态与历史回放分别处理故障。P2 截至 2026-11-06 的回放不含后来加入的五日过滤，G4 独立回放截至 2026-12-08。

在装有 Playwright 和 Chromium 的隔离环境运行 python scripts/mobile/check_p2_web.py。此脚本只使用模拟账户，拦截所有网络请求，不连接站点或券商。

## v102 研究日志

「今天」和「策略」目录可打开 journal.html，链接可用 #d4_signal_1217 直接定位。日志按研究归档组织，正文后附方法、子试验、补核和来源版本。归档日期为报告最近一次提交的北京时间，历史补录可按原研究日期标记。按正文搜索也能查到同一批次中的其他编号。没有归档的聊天记录不会自动变成报告。

后续每轮把问题、基准及样本、可执行规则、数据时点、手续费与容量、比较表、失败方案、局限和编号决定写进研究仓 research/方向_日期/report.md。方法用 method.md，复核附在同一目录中。提交后在项目根运行下列命令，加载研究仓 HEAD，拒绝未知目录、明文密钥和测试文件发布。仅构建时去掉 --publish。发布只调用现有加密工具和单文件校验上传，不发布首页、行情或交易数据。

```sh
.venv/bin/python scripts/mobile/build_journal.py /opt/automation 私有输出目录 --publish 线上journal.json副本 --also /www/wwwroot/pc-q7m3.aiiiiai.com
```

前端静态发布清单另含 journal.html、journal.css、journal.js。正式 journal.json 必须由本机的站点口令生成。服务端只存密文，页面禁止执行报告中的 HTML 和外链，不发起交易请求。此日志需要联网，故障时不会用模拟数据或过期内容填充。没有增加开机任务、交易服务依赖或自动推送任务。

v118 起目录最前面单列“接下来和正在做”，搜索结果直接显示命中的原文，正文右下角可逐处跳转。记录卡里的表格和列表按原样排版，上方有方向、方法、过程、结果、结论、下一步、文件、原文的快捷跳转。每份原文可收起，log.md 与记录卡内容相同，默认收起。

v117 起输出三个加密文件：journal.json 是交易仓研究，journal-early.json 是早期研究，页面打开后在后台加载，journal-book.json 是可下载的总 Excel。每项研究顶部有记录卡，列出方向、方法、过程、结果、结论、下一步和全部文件。整理规则在研究仓 tools/research_log.py。发布前程序会核对线上已有的研究和文档一篇不少，少了就停。

测试用 --test 只在私有临时目录生成三个 .test.json，口令公开，仅用于隔离验证。将页面文件和测试密文复制至测试目录，测试密文去掉文件名中的 .test。设置 CHROME 为 headless Chromium 路径后运行 node scripts/mobile/check_journal.cjs 测试目录。脚本仅在本机回环临时端口提供测试页面，检查响应式布局、全目录阅读、解锁和筛选。测试密文不得发布或提交。
