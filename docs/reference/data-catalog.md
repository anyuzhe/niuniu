# DATA → CODE 数据清单

[文档导航](../README.md) · [数据与证据](../guide/data-and-evidence.md) · [当前状态](../project/status.md)

本文件是 **DATA → CODE 的唯一日常数据交接入口**。DATA 负责数据本身；CODE 只负责使用 DATA 已交付的数据。

最近一次 DATA 审查：2026-09-28（开放 ETF 分钟线/日线/净值、事件日历、盘中实时情绪与 ETF 实时报价，盘中接口实测；此前 2026-09-26：开放全市场 5 分钟情绪 `market_intraday_breadth_5m`（2020 年起，含退市股）、全市场 1 分钟情绪 `market_intraday_breadth` 与通达信个股、指数分钟线；此前 2026-09-25：开放 16 只股票日内回测数据库 `gst_intraday`；开放数据中心三个接口与封存；此前 2026-09-24：开放实时行情 `realtime_quote`、`market_snapshot` 与扶摇 `fuyao_context`；此前 2026-09-23 第 3 批新增公开来源文件数据 17 项、研究查询 API 7 项）。文件型数据的机器可读同源清单是数据根里的 `catalog/dataset_registry.json`（注册表，见[数据与证据 §16](../guide/data-and-evidence.md)）；本表与注册表由 DATA 同步维护，二者不一致时以 DATA 更正为准，CODE 不自行取舍。

## 1. 责任边界

**DATA 全责：** 数据采集、来源选择、版本/修订选择、公司行动裁决、去重/规范化、单位和精度、完整性、覆盖范围、Strict PIT 资格、factor/qfq 重建、影响审计、发布与回滚。DATA 只有在确认某项数据可以给产品使用后，才把状态改为 `READY`。

**CODE 不负责：** 判断哪家供应商正确、重新裁决公司行动、比较多个来源选赢家、重算 factor/qfq 验证 DATA、重新认证 PIT、替 DATA 判断数据是否完整。CODE 不遍历数据根寻找“最新”或备用数据。

**CODE 只负责：** 按本表给出的路径或接口读取 `READY` 数据并实现产品功能。如果路径不存在、权限不足、文件损坏到无法解析、接口调用失败或格式与 reader 不兼容，应明确报技术错误；不能自动换其它来源或自行修数据。

### 1.1 外部数据接口也归 DATA

判断标准只有一条：**一个外部接口的主要用途是给牛牛提供市场、证券、公司、宏观等数据，就归 DATA 维护。** 腾讯/新浪/东财行情、东财板块和龙虎榜、Baostock、TDX、巨潮、同花顺、扶摇都属于这一类。

```text
外部供应商 API → DATA Provider / Gateway → 统一内部数据接口 → CODE
```

DATA 负责接口地址与参数、字段映射、密钥或登录方式、限频/重试/超时、来源优先级与切换、是否允许 fallback、单位和精度、schema 变化、返回数据的正确性和实时性。CODE 只调用 DATA 在本表公布的接口，**不直接绑定任何第三方数据供应商 API**；背后用的是哪家，CODE 不关心。

不属于数据源的外部接口不归 DATA：大模型 API、邮件与通知、支付、券商账户与下单等产品功能接口，由 CODE 维护。

## 2. 状态与交付方式

状态：

- `READY`：DATA 已确认该数据可供 CODE 按本表说明使用；数据正确性和适用范围由 DATA 负责。
- `NOT_READY`：DATA 明确尚不可供 CODE 使用；对应产品能力应保持未就绪/blocked。
- `REVIEW_REQUIRED`：当前已发现数据、路径或接口，但 DATA 尚未完成审查；**等同于不可供 CODE 正式使用**。
- `DEPRECATED`：DATA 已停止该数据；CODE 应迁移到 DATA 指定的替代项，不自行选择替代路径。

交付方式：

- `FILE`：数据根里的文件或目录，按“地址”一列的绝对路径读取。
- `DATABASE`：数据库里的表或视图，“地址”写库文件和表/视图名。
- `API`：DATA 维护的 Python Provider 或服务接口，“地址”写入口（模块与类/函数），CODE 只通过它调用。
- `STREAM`：DATA 提供的实时推送流。目前没有。

`READY` 只表示“可按本表说明使用”，**不等于 Strict PIT**。每项的资格写在“覆盖 / 用途”一列；除非明确写出 Strict PIT，一律是 `research_only` 或回顾性参考。

## 3. 可供 CODE 使用的数据（READY）

| 数据 ID | 交付方式 | 数据内容 | 地址 / 路径 | 格式 / 粒度 | 覆盖 / 用途 | DATA 状态 | CODE 使用 |
|---|---|---|---|---|---|---|---|
| `bars_daily_baostock_raw` | FILE | Baostock 日K，不复权 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=baostock/stock_kline_daily` | 每只证券一个 `<sh_600000>.parquet`；列 `date, code, open, high, low, close, volume, amount, adjustflag(=3), fetch_ts`；主键 `(code, date)` | 5,224 只在市 A 股（2026-09-30 参考快照 `type=1, status=1`），1990-12-19 至 **2026-09-30**（其中 11 只 9-30 停牌或无K线，当天 5,213 行），约 1,716 万行，单一 schema、0 重复。research_only | `READY` | 直接读取。是否可交易必须连接 `security_status_baostock_v2`，不能把“有K线行”当作可交易。**来源变化**：2026-10-08 之后新增的日K行优先由通达信 1 分钟线合成（`scripts/collect/daily_from_min1.py`），合成不了的（新股、复牌首日、1 分钟线缺根）才取 Baostock；历史行不变。合成记录在 `lake/bronze/provider=tdx/bars_daily_from_min1/date=YYYY-MM-DD.parquet`。对账（2026-09-24/28/29/30，每天约 5,200 只）：开高低收与 Baostock 一致（个别开盘价差一个报价单位），成交量因通达信按 100 股取整最大误差 0.02%，成交额最大 0.3% |
| `bars_min5_baostock_raw` | FILE | Baostock 5分钟，不复权 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=baostock/stock_kline_min5` | 每只证券一个 parquet；列同日K另加 `time`（`YYYYMMDDHHMMSSmmm`）；主键 `(code, date, time)`；交易日每只 48 根 | 5,224 只，**2020-01-02**（供应商下限）至 **2026-09-30**，约 3.65 亿行。research_only | `READY` | 直接读取；2020 年前没有 5 分钟数据，不要从日K推算。**来源变化**：2026-10-08 之后新增的 5 分钟线同样优先由通达信 1 分钟线合成（`daily_from_min1.py apply --kind min5`；每 5 根并 1 根，标签取结束时刻，一天 48 根，零成交的桶也写，与 Baostock 一致），合成不了的才取 Baostock；历史行不变。合成记录在 `lake/bronze/provider=tdx/bars_min5_from_min1/date=YYYY-MM-DD.parquet`。**精度低于日K**（2026-09-08 至 09-30 对账）：沪市主板/科创板收盘价 99.8% 一致、成交量 90% 的误差在 0.3% 以内；深市主板/创业板收盘价仅 72–76% 完全一致（89–95% 在 1 个报价单位内），成交量只有 42–45% 在 0.2% 以内（p90 误差约 4%，p99 约 26%），开盘价各板块都有 17–33% 不同，最高/最低约 5% 不同——这是通达信与 Baostock 对 5 分钟内成交归属的差异，通达信自己的 5 分钟线与 Baostock 的差异相同。全天合计成交量不受影响。做 5 分钟级别的精细研究（尤其深市股票）请注意这一点；`market_intraday_breadth_5m` 的来源是这份 5 分钟线，2026-10-08 之后的值受此影响，影响大小未单独评估 |
| `security_status_baostock_v2` | FILE | 日状态：交易/停牌、ST | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=baostock/daily_status_v2` | 每只证券一个 parquet；列 `date, code, tradestatus, isST`；`tradestatus=0` 为停牌（保留，不删行）；主键 `(code, date)` | 5,224 只，1990-12-19 至 **2026-09-30**，约 1,716 万行。供应商回顾性状态，**不是 Strict PIT** | `READY` | 用于停牌/ST 判断与研究过滤；需要 Strict PIT 时用 `strict_pit_security_status_f26`（未就绪）。**2026-10-17 起每天最后一行由 `status_fast.py` 补**（原来逐只向 Baostock 查要 1.5–2 小时）：停牌由当天日K成交量推出（`tradestatus=1` 等价于 `volume>0`，最近 40 个交易日 208,409 条股票日 0 处不同），ST 沿用前一天，约 200 只（前一天是 ST、当天没有日K、名称含 ST 或“退”与标志不一致）2026-12-31 起先读当天参考快照，快照定不了的才向 Baostock 单独查；推出的行列在 `daily_status_v2/_receipts/status-fast-provenance-<日>.json`（`derived` / `asked` / `reconciled`），累计 5 个推出日后日常更新末尾逐只重取核对并修正，核对前这些日子的 ST 标志可能比供应商晚一两天翻转（回测 17 个交易日 0 处，名称与标志同日不一致的先例在 2026-09-28 有 4 只）；`fetch_ts` 是写入时刻 |
| `reference_snapshot_baostock_20260923` | FILE | 2026-09-23 参考快照：交易日历、证券基础信息、行业、全市场列表、上证50/沪深300/中证500成分 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=baostock/reference_snapshots/snapshot=2026-09-23` | 7 个 parquet（`trade_calendar, stock_basic, industry, all_stock, sz50, hs300, zz500`）+ `manifest.json`（逐文件 SHA256） | 首份观察日 2026-09-23，此后每个收盘日各一份，最新是 `snapshot=2026-09-30`（在市 A 股 5,224 只，交易日历至 2026-09-30）。行业与成分是**观察日当时的快照，不能回填历史**。retrospective_reference | `READY` | 按本表写明的这一个快照日期读取；DATA 发布新快照时会在这里改日期，CODE 不自行找“最新快照” |
| `qfq_published_f24` | FILE | 前复权日线与 5 分钟（正式发布） | 日线 `/Volumes/Lexar/niuniu-data/lake/silver/qfq_kline_daily_v2`；5 分钟 `/Volumes/Lexar/niuniu-data/lake/silver/qfq_kline_min5_v2` | 每只证券一个 parquet，列与旧 qfq 相同：`date(date32), code, open, high, low, close, volume, amount, factor`（5 分钟另有 `time`）；价格 = 原始价 × factor，最后一根 factor=1；volume/amount 为原始值 | 5,222 只至 **2026-09-23**；5 分钟 2020-01-02 起。除权事件须至少两个独立来源一致才采用（共 54,712 个），无法确认的事件不猜：452 只股票只从最后一个未确认事件日起提供。每只的起点与是否截断见日线目录下 `_meta/coverage.parquet`：列 `code, valid_from, history_truncated, rows_raw, rows_qfq, events_accepted, events_blocked`；`history_truncated=True` 的 452 只，`valid_from` 是截断起点；`False` 的 4,770 只，`valid_from` 就是该股第一根K线，历史完整。research_only | `READY` | 直接读取。按 `history_truncated` 区分：为 `True` 且请求早于 `valid_from` 时，报“DATA 未提供该段 qfq”；为 `False` 且请求早于 `valid_from` 时，是该股尚无交易历史（未上市），不是数据缺失。两种情况都不要改读旧 qfq，也不要自己用原始价补。**退市股不在本目录**：2026-10-17 起登记表增加 `bars.daily.qfq.delisted` / `bars.daily.raw.delisted`（指向 §3 `stock_delisted_daily_bs` 的两个目录），研究加载器 `MQCParquetProvider` 在本目录没有该证券文件时回退到退市孪生（单源 Baostock 复权，`factor` = 前复权收盘/不复权收盘，快照文件带 `source=delisted_single_source_baostock`），不受本目录 `_meta/coverage.parquet` 约束；登记表未登记该名称时不回退。**停牌日空值**：历史批量导入的停牌行里 volume/amount 有时为空（1,085 只、8,508 行；增量采集早已不写停牌行），加载器按"缺失不补"整只拒绝；**2026-10-17 22:30 已修复**：`scripts/collect/repair_suspended_nulls.py` 把"日状态表或文件自带 tradestatus=0、或开高低收全等于前收"的停牌行里为空的 volume/amount 记 0（在市不复权 1,090 只 8,745 行、qfq v2 1,085 只 8,508 行、退市两目录各 290 只 7,518 行；退市文件是 volume=0 而 amount 为空的变体），0 行无法判定；其它列与行数不变；原文件备份在 `catalog/repair-20261017/backup/`（2,755 个），回执 `catalog/repair-20261017/suspended-nulls-20261017T223030.json`。修后全量复扫 0 个空值。策略面板与引擎原本就把空成交额当 0（`_rollsum`、`nan_to_num`），A–D 结果不变 |
| `stock_delisted_daily_bs` | FILE | 已退市股票日线（不复权 + 前复权孪生），用来消除“只含现存股票”的幸存者偏差 | 不复权 `/Volumes/Lexar/niuniu-data/lake/bronze/provider=baostock/stock_kline_daily_delisted`；前复权 `/Volumes/Lexar/niuniu-data/lake/bronze/provider=baostock/stock_kline_daily_delisted_qfq_bs` | 每只一个 `<sh_600070>.parquet`，两个目录文件名一一对应、逐行日期相同；列 `date, code, open, high, low, close, preclose, volume, amount, adjustflag, tradestatus, isST, fetch_ts`（不复权 `adjustflag=3`，前复权孪生 `adjustflag=2`）；前复权因子 = 前复权收盘 / 不复权收盘；主键 `(code, date)` | 290 只已退市 A 股，2006-01-04 至 2026-07-16，约 91.5 万行；仅供应商（Baostock）数据，停牌日 `tradestatus=0` 保留；退市整理期的真实成交与退市日以供应商为准，退市后没有行。采集脚本 `scripts/collect/bars_delisted.py`（`--daily-floor`、`--datasets`）。research_only | `READY` | 策略工作台面板（`quantlab.dipbuy.panel`）读取并并入面板末尾的列（`Panel.isdel` 标记）；其它用途先看本行的覆盖说明，不要当成 Strict PIT。2026-10-07 由用户要求补齐并登记。2026-10-17 起在登记表登记为 `bars.daily.raw.delisted` / `bars.daily.qfq.delisted`，作为 `qfq_published_f24` 没有该证券时研究加载器的回退（见 §2 该行） |
| `capture_root` | FILE | 捕获包根目录：回溯日线、DailyMarket、公开证据（涨跌停池、龙虎榜、板块、人气）、前瞻参考、Baostock 导入 | `/Volumes/Lexar/niuniu-data/lake/_market_data` | 各子目录格式不变（`retro_daily/<capture_id>/`、`daily_market/<日期>/`、`public_evidence/<来源>/<日期>/` 等），根目录有 `CAPTURE_ROOT.json` | 2026-09-23 从 `artifacts/_market_data` 复制迁入（1,800 文件逐一核 SHA）；工作空间经 `artifacts/_market_data.redirect.json` 指向这里。research_only | `READY` | 继续通过产品已有的 `capture_root()`/各 Store 读取；不要直接读 `artifacts/_market_data`（已冻结，只为历史路径保留） |

### 3.1 公开来源数据（按日分区，2026-09-23 首采）

下面 18 项来自东财、同花顺、巨潮、交易所、中证指数、申万的公开网页接口，都是 **research_only**，不是 Strict PIT。统一约定：

- 每项是一个目录，目录下每个分区一个 `YYYY-MM-DD.parquet`。“按交易日”“按公告日”分区的文件名是业务日期；“当天观察”的文件名是观察日，内容是那一天供应商给出的当前状态。
- `_empty/YYYY-MM-DD.json` 表示 DATA 已确认该分区供应商没有数据；分区既没有 parquet 也没有 `_empty` 标记，表示 DATA 还没采，不能当作“没有数据”。
- 每个文件都有 `_observed_at`（UTC 采集时间）。有几项保留了供应商原样的列名（东财大写列名），表里已注明；CODE 在产品层自行重命名即可，不要改文件。
- “当天观察”的数据**不能回补**：错过的日子就是没有，CODE 不要用相邻日期冒充。
- 截止日期随每日采集推进，DATA 在这里更新。

| 数据 ID | 交付方式 | 数据内容 | 地址 / 路径 | 格式 / 粒度 | 覆盖 / 用途 | DATA 状态 | CODE 使用 |
|---|---|---|---|---|---|---|---|
| `limit_up_pool_ths` | FILE | 同花顺涨停池 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=ths/limit_up_pool` | 按交易日；列 `date, code, name, price, pct, reason, board_type, seal_rate, break_times, seal_amount, high_days, first_limit_up_ts, last_limit_up_ts, is_again`，另有 `raw_json` | **2025-10-09 至 2026-10-15，247 个交易日，16,813 行，与交易日历逐日对得上**（2025-10-09 至 2026-08-31 于 2026-10-16 回补，此前 2026-09-01 起每天采集，之后每次收盘日常更新照常带这一项）。**同花顺只提供 2025-10-01 以后**：更早的日期接口返回“date参数不合法”（2026-10-16 逐日期二分验证，2025-09-30 被拒、2025-10-01 起接受），所以 2024 年及更早无法从这个来源回补；边界是固定日期还是随时间滚动，下周再探一次。历史日与当天的列名、类型完全一致；`reason`、`seal_amount`、`first_limit_up_ts`、`last_limit_up_ts` 全部有值，`seal_rate` 87–98% 有值，`break_times` 约一半为空（应是没炸过板的，未逐只核实）。对账：与日K当日涨跌幅相差 0.15 个百分点以内的占 99.7%，其余是除权日（日K是未复权价）；每天 27–178 行，无重复 `(date, code)`。接口只含沪深主板和创业板、科创板，**不含北交所**。历史日 `seal_amount` 的口径（收盘值还是回补时的值）未核实；当天的 `seal_amount` 等于收盘时 买一价 × 买一量（2026-10-16 抽 14 只封板股，比值都是 1.00） | `READY` | 涨停原因、连板天数、封板时间研究；题材历史最早到 2025-10-09。炸板池、跌停池没有测试过，需要时另行提出 |
| `harden_reason_ths` | FILE | 同花顺强势股归因（涨停原因的历史） | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=ths/harden_reason` | 按交易日；列 `date, code, name, reason, close, pct, change, turnover, amount, volume, dde_net, market, source_id, source_date`，另有 `raw_json`；**没有封板时间、封单额、连板数**（要这些看 `limit_up_pool_ths`） | **2023-10-19 至 2026-10-19，726 个交易日，56,189 行**（2026-10-20 一次回补，接口 `zx.10jqka.com.cn/event/api/getharden`）。2023-10-18 及以前接口返回空（2023-08-01～10-18 共 51 个交易日已写 `_empty` 标记），之后逐日没有缺口。与 `limit_up_pool_ths` 重叠的 249 天：非 ST 名单 235 天完全一致，共有的 16,825 行里 `reason` 逐字相同 16,774 行（99.7%）；本表另含 ST 股（5% 涨停）。与日K推出的主板非 ST 涨停收盘对账（2023-10-19～2025-10-08，26,829 行）：98.3% 在本表；缺的集中在极端普涨日，名单像是有上限——2024-09-30 少 146 只、2024-10-08 少 35 只、2024-02-06～08 少 55 只；分月覆盖除 2024-02（96%）、2024-09（90%）、2024-10（97%）外都 ≥99%。本表主板非 ST 行有 98.2% 是日K涨停收盘，其余多是涨幅约 10% 但按日K前收算的涨停价没到（除权或 ST 状态口径差）。每天 17–731 行 | `READY` | 只做历史：补 `limit_up_pool_ths` 够不到的 2025-10-09 以前的涨停原因（题材研究）。2025-10-09 以后用 `limit_up_pool_ths`。没有接入每日采集 |
| `margin_detail_exchange` | FILE | 沪深交易所官方融资融券明细 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=exchange/margin_trading` | 按交易日；列 `date, code, name, exchange, margin_balance, margin_buy, short_balance, short_volume, short_sell_volume, source, source_url`；金额单位元、数量单位股 | 2026-09-01 至 09-22，16 个交易日，65,676 行。**T+1 发布**：某交易日的数据次日才有 | `READY` | 按 `date` 读；当天没有文件是正常的 |
| `block_trades_em` | FILE | 大宗交易明细 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=eastmoney/block_trades` | 按交易日；东财原列名，主要列 `SECURITY_CODE, TRADE_DATE, DEAL_PRICE, DEAL_VOLUME, DEAL_AMT, PREMIUM_RATIO, BUYER_NAME, SELLER_NAME, CLOSE_PRICE` | 2026-09-01 至 09-23，2,158 行 | `READY` | 直接读取 |
| `announcements_cninfo` | FILE | 巨潮全市场公告目录（标题、类型、PDF 地址） | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=cninfo/announcements` | 按公告日（自然日）；列 `date, code, name, org_id, announcement_id, title, type, announcement_time_ms, adjunct_url, adjunct_type`，另有 `raw_json`；PDF 地址 = `https://static.cninfo.com.cn/` + `adjunct_url` | 2026-09-17 至 09-22，5,512 行；09-20 为确认空日。**当天分区当天不采**（晚间还会新增），次日补采 | `READY` | 只有目录，不含正文；单只股票的最新公告用 API `stock_announcements` |
| `institution_survey_em` | FILE | 机构调研明细 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=eastmoney/institution_survey` | 按公告日；每行一家机构：`code, name, notice_date, survey_date, org_count, survey_way, place, receptionist, org_name, org_type, investigators` | 2026-09-01 至 09-23，22,394 行 | `READY` | 直接读取 |
| `holder_trades_em` | FILE | 股东增减持 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=eastmoney/holder_trades` | 按公告日；`code, name, holder, direction, change_shares_10k, change_pct_total, change_pct_float, after_*, avg_price, channel, start_date, end_date, notice_date`；股数单位万股 | 2026-09-01 至 09-23，408 行，另有 3 个确认空日 | `READY` | 直接读取 |
| `lockup_expiry_em` | FILE | 限售解禁 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=eastmoney/lockup_expiry` | 按解禁日；东财原列名，主要列 `SECURITY_CODE, FREE_DATE, FREE_SHARES_TYPE, CURRENT_FREE_SHARES, LIFT_MARKET_CAP, FREE_RATIO, TOTAL_RATIO` | 2026-09-02 至 12-22，559 行，另有 39 个确认空日。**观察日以后的分区是预告**，会随公告变化；DATA 的重采模式尚未做好，目前未来分区保持 2026-09-23 的观察，用 `_observed_at` 判断新旧 | `READY` | 未来日期只能当“计划解禁”，不能当已发生的事实 |
| `earnings_forecast_em` | FILE | 业绩预告 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=eastmoney/earnings_forecast` | 当天观察；`code, name, notice_date, report_date, indicator, forecast_type, amount_lower, amount_upper, change_pct_lower, change_pct_upper, prior_year_amount, content, reason` | 2026-09-23 观察，报告期 2026-06-30 与 2026-09-30，5,030 行 | `READY` | 按 `notice_date` 判断披露时间 |
| `holder_count_em` | FILE | 股东户数（每股最新一期） | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=eastmoney/holder_count_latest` | 当天观察；东财原列名，主要列 `SECURITY_CODE, HOLDER_NUM, PRE_HOLDER_NUM, HOLDER_NUM_RATIO, END_DATE, HOLD_NOTICE_DATE, AVG_HOLD_NUM` | 2026-09-23 观察，5,564 只 | `READY` | 只有每只股票最近一期；历史各期不在这里 |
| `share_buyback_em` | FILE | 股份回购 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=eastmoney/share_buyback` | 当天观察；`code, name, progress, plan_start, plan_end, price_cap, amount_lower, amount_upper, done_shares, done_amount, latest_notice, objective` | 2026-09-23 观察。**只有按最新公告排序的前 5,000 条**（供应商分页上限），更早的回购不在里面 | `READY` | 用于近期回购；不能据此断言“某股从未回购” |
| `equity_pledge_em` | FILE | 股权质押比例 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=eastmoney/equity_pledge` | 当天观察；`date, code, name, industry, pledge_ratio_pct, pledged_shares_10k, pledged_mktcap_10k, pledge_count` | 2026-09-23 观察，2,212 只（只含有质押的股票） | `READY` | 不在表里 = 当日无质押记录 |
| `ipo_calendar_em` | FILE | 新股申购与上市 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=eastmoney/ipo_calendar` | 当天观察；`code, name, apply_code, exchange, board, apply_date, ballot_date, listing_date, issue_price, issue_pe, win_rate_pct, first_close` | 2026-09-23 观察，最新 5,000 条 | `READY` | 直接读取 |
| `index_weights_csindex` | FILE | 指数成分权重（沪深300、中证500、中证1000、上证50、科创50、中证A500、中证2000、创业板指） | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=csindex/index_weights` | 当天观察；`date, index_code, code, name, exchange, weight_percent, source_url`；`date` 是指数公司权重文件的日期 | 2026-09-23 观察，4,500 行 | `READY` | 成分与权重以 `date` 为准；历史成分变更不在这里 |
| `sw_industry_history` | FILE | 申万行业分类变更历史 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=swsresearch/industry_classification_history` | 当天观察的全量表；`code, start_date, industry_code, update_date, l1_code, l2_code` | 12,920 行，每行是一次行业归属的起点 | `READY` | 取某日行业：该股 `start_date <= 该日` 的最后一行 |
| `monitor_pool_em` | FILE | 东财异动监控名单 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=eastmoney/monitor_pool` | 当天观察；`code, name, market, start, end, link, observed_date` | 2026-09-23 观察，16 只 | `READY` | 只能当天观察，不能回补 |
| `price_anomaly_em` | FILE | 股价异常波动（交易所规则触发） | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=eastmoney/price_anomaly_pool` | 当天观察；`code, name, change_pct, deviation, days, board, rule_code, rule, is_today, observed_date` | 2026-09-23 观察，11 只 | `READY` | 同上 |
| `northbound_minute_ths` | FILE | 北向资金分钟净流入 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=ths/northbound_minute` | 当天观察；`date, time, hgt_yi, sgt_yi`（沪股通/深股通，亿元） | 2026-09-23，262 个分钟点 | `READY` | 只能当天收盘后采，不能回补 |

### 3.2 研究查询接口（API）

入口统一是 `quantlab.data.research_provider.ResearchDataProvider`。这些是**按需实时查询**：每次调用直接问供应商，结果不落盘、不缓存，适合问答和研究上下文；不是正式 MarketSnapshot，不是 Strict PIT，也不授权交易。

调用方式：

```python
from quantlab.data.research_provider import (
    ResearchDataProvider, DataProviderError, InvalidRequest, ProviderNotConfigured)

provider = ResearchDataProvider.from_env()   # 进程内建一个，复用
result = provider.financial_statements("300750", statement="income", periods=4)
result.status      # "ok" 或 "empty"（供应商正常回答、确实没有数据）
result.rows        # tuple[dict]，各项字段见下表
result.total       # 供应商报告的总条数（没有则为 None）
result.truncated   # True 表示只返回了一部分
result.fetched_at  # UTC 时间
result.to_dict()   # 可直接 JSON 序列化
```

- 证券代码接受 `300750`、`SZ300750`、`300750.SZ`，只支持 A 股。
- 出错一律抛异常，**不会用空结果冒充“没有数据”**：`InvalidRequest`（参数不对、代码不存在、交易所不支持）、`ProviderNotConfigured`（缺密钥）、`DataProviderError`（网络、HTTP、返回格式不对）。CODE 捕获后告诉用户“数据暂不可用”即可，**不要换别的来源重试**。
- 接口内已做限频（东财每次至少间隔 1.5 秒，其他 1 秒，同一实例串行）。CODE 不要并发调用、不要循环扫全市场；批量需求请 DATA 做成文件数据。
- 问财密钥由 DATA 配置在项目根目录 `.env`（`IWENCAI_API_KEY`、`IWENCAI_BASE_URL`，已被 git 忽略），启动脚本会自动载入。CODE 不读、不打印、不记录密钥。
- 背后用哪家供应商由 DATA 决定，可能调整；CODE 只依赖方法名、参数和下表字段。

| 数据 ID | 交付方式 | 数据内容 | 地址 / 路径 | 格式 / 粒度 | 覆盖 / 用途 | DATA 状态 | CODE 使用 |
|---|---|---|---|---|---|---|---|
| `research_search` | API | 研报 / 新闻 / 公告语义搜索 | `ResearchDataProvider.research_search(query, channel="report"\|"news"\|"announcement", size=1..50)` | 每行 `channel, title, summary, url, publish_time, source, author, rating, score, doc_id`；`summary` 是正文节选 | 问财语义搜索（需密钥），按相关度排序，单次最多 50 条；研报行常没有 `publish_time` | `READY` | 用自然语言找资料；按 `score`、`publish_time` 决定展示 |
| `stock_research_reports` | API | 单只股票的券商研报列表 | `ResearchDataProvider.stock_research_reports(code, limit=1..500)` | 每行 `publish_date, title, org, authors, rating, last_rating, eps_this_year, eps_next_year, eps_next_two_year, pe_this_year, industry, info_code, pdf_url` | 东财研报库，最新在前；`total` 为该股研报总数 | `READY` | 评级、盈利预测、研报 PDF 链接 |
| `stock_news` | API | 单只股票相关新闻 | `ResearchDataProvider.stock_news(code, limit=1..100)` | 每行 `publish_time, title, snippet, media, url` | 东财资讯，**按代码关键词检索**，偶尔混入只是提到该代码的综合新闻 | `READY` | 展示前可按标题含股票名再过滤 |
| `stock_announcements` | API | 单只股票公告 | `ResearchDataProvider.stock_announcements(code, start=None, end=None, limit=1..300)`，日期 `YYYY-MM-DD` | 每行 `publish_date, publish_time, title, announcement_id, pdf_url, detail_url`（北京时间） | 巨潮，最新在前，含当天刚发布的公告 | `READY` | 单股最新公告；全市场按日目录用文件 `announcements_cninfo` |
| `financial_statements` | API | 三大报表 | `ResearchDataProvider.financial_statements(code, statement="income"\|"balance"\|"cashflow", periods=1..40)` | 长表，每行一个科目：`report_date, publish_date, statement, report_type, audited, currency, item_field, item_title, value, yoy`；金额单位元，`yoy` 为小数（0.05 = 5%） | 新浪财报，合并报表；`publish_date` 是披露日，研究时按它判断“当时能否知道” | `READY` | 按 `item_field`（稳定英文键）取科目，`item_title` 只用于展示 |
| `investor_qa` | API | 投资者互动问答 | `ResearchDataProvider.investor_qa(code, limit=1..100)` | 每行 `ask_time, question, answer, answer_time, answerer, answered` | 巨潮互动易，**只支持深市公司**；沪市、北交所代码会抛 `InvalidRequest` | `READY` | 沪市公司提示“暂不支持” |
| `stock_fund_flow_daily` | API | 个股日级资金流（按单笔大小） | `ResearchDataProvider.stock_fund_flow_daily(code, days=1..120)` | 每行 `date, main_net, small_net, mid_net, large_net, super_net`（元）、`*_pct`（%）、`close, pct_change`；当天一行在收盘前是盘中值 | 东财，最近 120 个交易日 | `REVIEW_REQUIRED` | 暂不使用：接口已写好，但 2026-09-23 晚间复测时东财该服务拒绝了测试出口的连接；DATA 复测通过后改为 `READY` |

### 3.3 实时行情与扶摇接口（API）

2026-09-24 DATA 审查后开放。

**实时报价的来源和一致规则：**

- 扶摇（需凭证）为主源，腾讯、东方财富、新浪三家公开网页行情做交叉校验。
- 扶摇的现价和昨收必须与公开行情一致才输出，对不上的不输出，问题列表里标 `fuyao_public_price_mismatch`。
- 公开行情内部要**至少两家在昨收、开高低收上一致**，容差 max(0.011 元, min(0.03 元, 价格×2bp))。
- 扶摇不可用时，只用公开行情的两源一致结果；公开行情全部不可用时，只用扶摇并在 `market_metrics` 里注明。
- 这些都是研究和自用行情，没有交易所级 SLA，不是 Strict PIT，也不授权交易。

**字段和语义：**

- 单位：价格为元；`volume` 为**股**（扶摇、新浪原始就是股，腾讯、东财原始是手，已×100）；`amount` 为元。扶摇的成交额只精确到约 8 位有效数字，通过校验时改用公开行情的成交额。
- `as_of`：扶摇是响应就绪时间；公开行情取参与一致的各源里最早的时间（北京时间）。
- 停牌或当日零成交的股票不输出价格，问题列表里标 `no_trade_today`、`tradable=false`；有这类股票时 `completeness` 为 `PARTIAL`。
- 除权除息日的 `previous_close` 是交易所的除权参考价，不等于前一日K线收盘价（例：600160 在 2026-09-24 除息，昨收 34.83，不是 35.05）。
- 东方财富对同一出口 IP 请求过密会断开连接，此时靠腾讯、新浪两家仍能形成一致结果。接口内东财按每批 100 只、间隔 1.5 秒串行请求。

**已实测：**收盘后的收盘价，覆盖普通股、科创板、北交所、停牌股、当日除息股，一次最多 200 只。扶摇与三家公开行情的现价、昨收、成交量一致。**盘中实测（2026-09-28 连续竞价 09:36–09:37）**：普通股、科创板、北交所、封死涨停 3 只、封死跌停 2 只，共 9 只，扶摇与腾讯、东财、新浪四源现价全部一致；封板股 `execution_profile=QUEUE_DEPENDENT`（涨停封单时卖一为空、跌停时买一为空），其余 `STANDARD_ACCESS`；各源报价时刻与抓取时刻相差 0–3 秒，一次 9 只约 1.5 秒（纯公开三源约 0.8 秒）。集合竞价时段（`AUCTION`，09:15–09:25）当天未赶上测试，留待下一交易日补测。

| 数据 ID | 交付方式 | 数据内容 | 地址 / 路径 | 格式 / 粒度 | 覆盖 / 用途 | DATA 状态 | CODE 使用 |
|---|---|---|---|---|---|---|---|
| `realtime_quote` | API | 个股实时报价（问答用） | `quantlab.agent.live_stock_quote.LiveStockQuoteService.query(text)`；行情来自 `quantlab.trading.public_web_market_snapshot.PublicWebConsensusProvider` | 单次有界查询，最多 10 只，不持久化；每只返回 `last, change, change_pct, previous_close, open, high, low, volume, amount, bid1, ask1, agreement_sources, source_times`，外加 `market_status`、`age_seconds`、`completeness`、`consensus_issues` | 问答临时报价；扶摇为主、公开行情校验，扶摇无凭证时只用公开行情 | `READY` | 通过这个服务调用；不要在别处直接请求腾讯/东财/新浪/扶摇；`status` 不是 `OK` 时告诉用户暂时拿不到报价 |
| `market_snapshot` | API | 正式盘中 MarketSnapshot（Daily Orchestrator 各时段） | `quantlab.trading.market_snapshot_provider.MarketSnapshotProviderRegistry`，实时通道 `public-web-consensus-v1`；另有手工导入 `manual-import-v1` | 按交易日 × 时段（AUCTION/R1/R2/R3）× 证券（每次最多 200 只）抓取，保留各源响应哈希 | 盘中研究与复盘输入；非 Strict PIT。`PARTIAL` 快照里缺的证券不要自己补 | `READY` | 通过 Registry 调用；不直接调用底层网页接口 |
| `fuyao_context` | API | 扶摇个股/板块/短线/基本面聚合查询 | `quantlab.agent.fuyao_tools.FuyaoContextService`（`resolve / stock / sector / short_term / fundamental`；聊天里由 `FuyaoResearchAPI` 暴露为 5 个工具） | 按调用返回，不持久化；每次返回结果和扶摇请求凭据（request_id、source_hash）。字段：`volume` 为股、`turnover` 为元（约 8 位有效数字）、日期为 `date_ms`（北京时间 0 点的毫秒时间戳）；财务指标 `value` 为字符串，比率类单位为 % | 研究问答上下文。**板块成分是当前成分，不是历史成分**；个股 K 线是扶摇自己的复权，**回测和统计用 `qfq_published_f24`，不要用这里的 K 线**；龙虎榜、热度、涨跌停池为扶摇口径，与 DATA 文件数据可能有出入。凭证在项目 `.env` 的 `HITHINK_FINANCE_API_KEY`（或 macOS 钥匙串），缺凭证时不可用 | `READY` | 通过该服务调用；CODE 不读取、不打印密钥 |

### 3.4 盘中板块接口（API，2026-09-24 开放）

对应 CODE 需求《盘中板块榜与板块成分行情》。入口：`quantlab.data.sector_intraday.SectorIntradayProvider`，进程内建一个实例，页面复用它。

**刷新规则：**
- 板块榜最小间隔 10 秒，成分股最小间隔 5 秒。CODE 可以随时调用：间隔内调用直接返回上一次的结果（`cache.hit=true`，`cache.age_seconds` 为缓存年龄），不会再去问扶摇。
- 扶摇请求失败会重试一次。仍失败时返回上一次成功的结果并标 `stale=true` 和 `stale_reason`；从来没成功过时抛 `DataProviderError`。
- 页面 10 秒刷板块榜、5 秒刷已打开的板块即可。不要同时刷多个板块的成分股。

**来源和校验：**
- 同花顺板块指数只有扶摇一个来源，无法交叉校验，返回里 `cross_check` 写明单一来源。
- 成分股行情来自扶摇，并用腾讯、新浪核对：每只股票最多 30 秒核一次，每次调用最多核 300 只，大板块在几次刷新内轮流核完。核对当时价格对不上的，本次不输出价格，`status=withheld_source_mismatch`，同时附上公开行情的价格。
- 停牌或当日零成交的股票标 `no_trade_today`。

**涨跌停：**
- 由 DATA 自己推算：涨跌停价 = 昨收 ×（1 ± 比例），四舍五入到分。比例按当天取自规则表 `quantlab.trading.price_limit_regime`：主板 10%（主板 ST 2026-07-06 前 5%、之后 10%）、创业板（300/301/302）和科创板 20%、北交所 30%；上市前 5 个交易日不设涨跌停，标 `no_limit_new_listing`；规则表没有覆盖的板块不推算，`limit_check=rule_not_modelled`。2026-09-25 修正：此前主板 ST 一律按 5%、302 开头按 10%，涨跌 5%–10% 的 ST 股和涨跌 10%–20% 的 302 股会被误标涨停/跌停（[缺陷修复记录](../archive/testing/20260925-代码检查缺陷修复记录.md)）。
- `limit_status` 取值：`limit_up`（封涨停）、`limit_down`（封跌停）、`limit_break`（盘中碰过涨停价但现价低于涨停价，即炸板）。
- 推算结果与扶摇的涨停池、跌停池、炸板池对照，结果写在 `limit_check`：`agree`（一致）、`computed_only`（只有推算认定，例如扶摇池不含的 ST 股）、`vendor_only`（只有扶摇池里有）、`differs`（两边不同）。

**成分股只数与板块分类（2026-09-24 追加，响应 CODE 追加需求）：**
- `constituent_count`：该板块当前成分股只数，来自 DATA 每天一次的成分快照 `sector_board_constituents`（取最新一天的完整快照，日期见 `constituent_counts_date`）。当天快照还没做时沿用上一天；某板块不在快照里时为 `null`，页面不要当成 0。
- `board_class`：DATA 给出的板块分类，取值 `industry`（行业）、`theme`（题材概念）、`market_label`（不代表题材的全市场标签）。页面隐藏 `market_label` 即可，不必再按名称过滤。
- `label_reason`：仅 `market_label` 有值，说明为什么不算题材：`trading_access`（融资融券、沪股通、深股通）、`holder_label`（证金持股、国家大基金持股）、`index_selection`（“同花顺”开头的精选指数、高股息精选、中国AI50）、`status_label`（ST板块、摘帽）、`listing_age`（新股与次新股、注册制次新股、科创次新股）、`earnings_label`（“2026中报预增”这类业绩标签，按“年份+报告期+预增/预减/扭亏/预盈/预亏”匹配）。2026-09-24 的 390 个概念里有 19 个是 `market_label`，与 CODE 原先按名称隐藏的 19 个一致。规则由 DATA 维护，改动时 `board_class_version` 会变。

**单位与代码：**成交额为元，成交量为股，涨跌幅为 %。个股代码用牛牛格式 `sh.600000`，板块代码用扶摇格式 `885431.TI`。时间为北京时间；`as_of` 是扶摇响应时间，`age_seconds` 是离现在多少秒。

**分时：**扶摇没有分钟线，DATA 不提供供应商分时。有两种替代：
- `board_series(code)`：返回本进程今天的采样点。每次非缓存的 `board_snapshot` 采一个点，即至少间隔 10 秒，页面开着时才有。
- 盘中记录器：每分钟把全部板块存进数据湖，见表中 `sector_board_intraday`。

**已实测（2026-09-24 收盘后）：**
- 板块榜：概念 390 个加行业 320 个共 710 个，全部返回，约 4 秒。
- 新能源汽车板块 1,065 只成分股：第一次约 7 秒，之后每次 2–5 秒，1,061 只与公开行情一致，4 只当日零成交。
- 涨停、炸板与扶摇池对照一致。
- **盘中实测（2026-09-28）**：09:37–09:38 按 10 秒刷新板块榜 5 次、按 5 秒刷新成分股 4 次，没有限流或报错；板块榜每次约 1 秒（首次 3.4 秒），710 个板块完整，`as_of` 与抓取时刻相差不到 1 秒（`age_seconds` 0–0.01）；成分股每次 0.2–2 秒，`age_seconds` 0–2 秒。成分股里的涨停、炸板判断与扶摇涨停池一致（`limit_check=agree`）。盘中记录器 09:17 起每分钟一条，集合竞价阶段 `market_status=OPENING_AUCTION`，之后为 `TRADING`，没有失败或断档。

| 数据 ID | 交付方式 | 数据内容 | 地址 / 路径 | 格式 / 粒度 | 覆盖 / 用途 | DATA 状态 | CODE 使用 |
|---|---|---|---|---|---|---|---|
| `sector_board_snapshot` | API | 同花顺概念、行业板块行情榜 | `SectorIntradayProvider.board_snapshot(types=["concept","industry"])`；采样走势用 `board_series(code)` | 每个板块：`code, name, type(concept/industry), last, change, change_pct, amount, volume, previous_close, open, high, low, as_of, constituent_count, board_class, label_reason`，按涨跌幅从高到低；整体：`as_of, age_seconds, market_status, completeness, missing, counts, cache, stale, constituent_counts_date, board_class_version` | 盘中看盘与 AI 解读。`market_status` 取值：`PREOPEN / OPENING_AUCTION / TRADING / MIDDAY_BREAK / CLOSING_AUCTION / CLOSED / NON_TRADING_DAY`。2026-09-28 盘中实测延迟 0–2 秒、10 秒/5 秒刷新不限流，见上 | `READY` | 10 秒刷新；显示 `as_of`、`age_seconds`，`stale=true` 时标明是旧数据 |
| `sector_board_members` | API | 单个板块的当前成分股行情 | `SectorIntradayProvider.board_members(code)`，`code` 取自板块榜 | 每只：`symbol, name, last, change_pct, amount, volume, previous_close, open, high, low, as_of, status(trading/no_trade_today/withheld_source_mismatch), limit_status, limit_up_price, limit_down_price, limit_check, cross_check`；整体同上，另有 `counts`（涨停/跌停/炸板/暂不输出只数） | 当前成分，不代表历史成分。2026-09-28 盘中实测延迟 0–2 秒、10 秒/5 秒刷新不限流，见上 | `READY` | 只刷新用户打开的那个板块，5 秒刷新；`withheld_source_mismatch` 的股票不显示价格 |
| `sector_board_constituents` | FILE | 同花顺概念、行业板块的每日成分快照 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=fuyao/sector_board_constituents/date=YYYY-MM-DD.parquet`，回执在 `_receipts/YYYY-MM-DD.json` | 每行一个（板块, 股票）：`board_code, board_name, board_type, symbol, name, observed_at` | 当天的当前成分，不代表历史成分。2026-09-24 起，710 个板块、80,701 行。由盘中记录器在开盘前、午休和每分钟的空闲时间分段刷新（不耽误板块记录），收盘后日常更新也会补做当天的；两者都没运行的日子沿用上一天 | `READY` | 要查“某只股票属于哪些板块”时读这里；板块成分行情仍用 `sector_board_members` |
| `sector_board_intraday` | FILE | 盘中每分钟的全部板块行情记录 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=fuyao/sector_board_intraday/date=YYYY-MM-DD/HHMMSS.parquet`，回执在 `_receipts/YYYY-MM-DD.json` | 每个文件是一分钟的全部板块，列同 `sector_board_snapshot` 的板块行，另有 `market_status, snapshot_as_of, stale` | 需要 Mac 在交易时间运行记录器（`artifacts/run-sector-recorder.command`），没运行的时段没有数据，也不能补；同一时间只允许一个记录器（`catalog/jobs/sector_recorder.lock`），第二个会直接退出。2026-09-28 首日：09:18–15:01 共 251 个文件，全部成功、无过期；有 3 处两次采样间隔约 1.5 分钟（10:55、11:04、11:06，当时同一循环里的全市场采集较慢），没有整分钟以上的断档 | `READY` | 按文件名时间读取；没开记录器的日子没有文件，照实显示 |

### 3.5 数据中心接口（API，2026-09-25 开放）

对应 CODE 需求《数据中心的状态、预览、更新与封存接口》第 2 版。模块 `quantlab.data.data_services`，三个类都用 `data_root` 构造（默认 `NIUNIU_DATA_ROOT`，否则 `/Volumes/Lexar/niuniu-data`）。字段名、返回结构和取值都按需求文档第 3 节，下面只写 DATA 的补充和差异。出错一律抛 `InvalidRequest`（参数错）或 `DataProviderError`（其他），消息是中文。

**接口 A `DataStatusService.list_status()`：**
- 只读状态索引 `catalog/dataset_status.json`、封存清单和当天记录器回执，实测 0.4 秒返回。状态索引由每次更新任务最后一步刷新，所以 `rows`、`files` 是上一次任务结束时的数；还没刷新过的数据集 `health=unknown`。
- 按需求多返回几项：`catalog_status`（清单里的状态）、`status_index_built_at`、`calendar_through`（交易日历覆盖到哪天）；盘中记录器那两行另有 `last_record_at`、`records_today`、`failures_today`。
- `expected_today` 表示今天是不是该更新的日子（交易日为 true）；`health=lagging` 按每类数据的节奏判断：日K等收盘数据 18:00 后应到当天，融资融券应到前一交易日，公告目录应到前一自然日，盘中记录 09:30 后应到当天。
- 交易日历来自最新参考快照，只到快照当天；之后的日子按工作日推断（节假日可能误判），`health_reason` 会注明。
- `seals` 为最近 30 天的封存记录，另有 `revision`（第几版）和 `pending`（待封存的数据集）。

**接口 B `DataPreviewService`：**
- `preview` 只对清单里 `READY` 的 FILE 数据集开放，`filters` 只支持 `code` 和 `date`：按证券存放的数据（日K、5分钟、日状态、前复权）默认取 `sh.600000` 最近几行；按日期分区的默认取最新一天。`capture_root` 由产品已有的 Store 读取，不提供预览。多返回 `source_files`。
- `query_schema` / `query` 开放这些查询接口：`research_search, stock_research_reports, stock_news, stock_announcements, financial_statements, investor_qa, realtime_quote, sector_board_snapshot, sector_board_members`。`market_snapshot`、`fuyao_context`、`stock_fund_flow_daily` 不提供页面试查。同一实例串行，至少间隔 1 秒。

**接口 C `DataUpdateJobs`：**
- 任务：`daily_close_update`、`daily_close_early`（只用于当天，15:45 后）、`same_day_public`（只用于当天，16:00 后）、`sector_recorder_start`、`sector_recorder_stop`、`backfill_day`、`seal_day`、`verify_seal`、`revoke_seal`（撤销封存，必须填 `reason`）。
- `plan` 只读、秒级返回；计划 30 分钟后过期。`steps[]` 按需求字段，另有 `kind`、`weight`（进度权重）。已封存、数据盘未连接、同一任务在跑、非交易日、未收盘等情况给 `blocked_reason`。
- `run` 用牛牛当前的 Python 在后台起独立进程（`scripts/collect/job_runner.py`），关掉牛牛不中断；运行记录在数据根 `catalog/jobs/runs/<run_id>/`（`plan.json`、`state.json`、`log.txt`）。后台进程不在了而状态还是运行中时，`status` 返回 `interrupted`。`cancel` 会停止当前子任务，已写完的分区保留、有回执，下次计划会跳过它们。
- 同一任务“是否在运行”的判断和启动在 `catalog/jobs/.lock` 下串行，两个启动脚本同时打开也只起一个记录器。运行中的后台进程一直持有运行目录里的 `runner.lock`，判断进程还在不再只看 pid（重启后 pid 被别的进程占用时不会误判、也不会误发停止信号）；进程没能启动时运行直接记 `failed`。`cancel` 返回这次运行实际的结束状态。
- `backfill_day` 使用覆盖该日的最新参考快照日历；没有覆盖该日的快照时，计划直接给出 `blocked_reason`（此前计划显示可执行、执行时找不到当日快照而失败）。`daily_close_update` 和 `backfill_day` 在交易日补采上一交易日到前一天的每个自然日的公告目录，以及其中周末、节假日的机构调研和股东增减持（此前只补前一个自然日，每周五、周六的公告目录会漏采）；周末、节假日补到的分区不自动封存，可用 `seal_day` 手动封存。
- 前复权重建在 200 轮内没有完成时，封存和状态刷新照常执行，运行最后记 `failed` 并写明进度；板块成分快照失败只记失败项，不中断收盘后日常更新。
- **待实施的分红方案刷新（用户 2026-10-17 要求）**：`daily_close_update` 在当天执行时，于前复权重建之前多一步 `corp_actions`，对同花顺分红（`corporate_actions_dividend_ths_v2`）和 Baostock 分红（`corporate_actions_dividend_baostock_v2`）只重新观察“还会变”的约 400 只（`scripts/collect/corporate_actions_daily.py --subset pending`：2025 年报起有未实施、未取消的送转/分红预案，或除权日在近 3 天内及之后，或还没有数据的证券）；其余 4,800 多只的方案都已实施，事件不会再变。同花顺约 25 分钟、Baostock 约 10 分钟（Baostock 单次登录、间隔不低于 1 秒；2026-09-23 曾因 0.3 秒间隔被封 IP）。原因：这两个源 2026-09-22/09-24 之后没有任何任务刷新（只有手工命令，调度器没有这一步），之后才公告的除权没有进前复权——002803、600667 的 2026-10-19 除权和 601375 的 2026-10-23 除权都是这样漏的；该步让新公布的除权日当天就进入前复权。同花顺经 akshare 采集，主环境没装，装在独立目录 `~/.cache/niuniu-pydeps`（环境变量 `NIUNIU_PYDEPS` 可改，存在才加进 `PYTHONPATH`，只对这一步生效）。单个源失败只记失败项、不中断后面的步骤，下次执行重新观察；同一份计划已经做完时 `--resume-run` 直接返回，不报错。快速更新 `daily_close_early` 不含这一步，用前一晚的结果（实施公告到除权日至少隔 2–3 个交易日，前一晚刷新足够）；补以前日子的更新也不含。**没覆盖**：巨潮配股（没有“待实施”标记）和通达信 `capital_changes`（2026-09-24 后没更新，走另一套采集）仍要手工，配股的除权日可能漏。**首次刷新（2026-10-17）**：同花顺 393 只（更新 265、新增 2、无数据 6），Baostock 393 只（更新 132、新增 1、无数据 9，多为新上市），0 失败。按刷新后的文件试算，132 只股票（除权日 2026-09-30～10-16）的现有前复权缺这些除权：129 只两源一致可直接入表，3 只（600895、603605、688353 的 10-16 除权）只有同花顺一源，按两源规则会被拒绝并把历史截到该除权日。Baostock 比同花顺晚一两天才列出除权，所以任何一天的新除权日都会有几只暂时只有一源——这是现行两源规则的代价；**用户 2026-10-17 决定放宽（规则 v2，`PROVISIONAL_DAYS = 7`）**：除权日距最新一根 K 线不超过 7 天、只有同花顺看到这一天（同花顺只收“实施方案”）时，同花顺单源暂记生效，`dividend_pair` 写 `ths (provisional_single_source)`；别的源看到这一天但对不上或不可用仍然拒绝；更早的单源事件仍然拒绝（453 只老股票的历史截断不变）；第二个源列出这一天后走正常两源规则，暂记事件随下一次重建被两源结果取代（数值不一致则拒绝）。放宽后 600895、603605、688353 的历史保留。风险：同花顺单源数值若有误，会在 Baostock 补上前的几天里用错因子，可用 `dividend_pair` 含 provisional 的行审计。
- 用户确认的任务计划就是批准：任务内部各采集脚本的计划 SHA 由任务自己生成并写进日志。
- **自动启动（用户 2026-09-25 授权，仅限盘中记录器）**：两个启动脚本在打开牛牛时调用 `scripts/collect/autostart.py` → `DataUpdateJobs.autostart()`。今天是交易日、还没到 15:25、记录器没在跑、今天也没被手动停止过或已正常结束时，才在后台启动 `sector_recorder_start`，运行记录的 `trigger` 为 `autostart`；否则什么都不做，结果写到 `artifacts/autostart.log`。开盘前打开也可以，记录器会等到 09:15 才开始。记录器和 5 分钟更新运行时会阻止 Mac 睡眠。其他任务仍然必须先显示计划、由用户确认。
- **值班程序（用户 2026-09-29 授权）**：**不依赖牛牛客户端**：后台常驻的 LaunchAgent `com.niuniu.duty-scheduler`（用户 2026-10-11 要求，由 `quantlab.agent.dip_daily_cli --run-duty` 运行 `scripts/collect/scheduler.py`，每 5 分钟检查一次，没在跑就拉起）一直在跑。两个启动脚本也会拉起一份带 `--parent-pid` 的值班程序（牛牛关闭即退出），但 `catalog/jobs/scheduler.lock` 保证只有一个：后台那份在跑时它立刻退出。每个交易日 09:10–15:25 调用 `autostart()` 启动盘中记录器（每天最多一次，手动停止后不再启动）；**当天观察的公开数据单独跑（用户 2026-10-17 要求）**：每个交易日 18:30 起运行一次 `same_day_public`（几分钟），采只能当天看到的 11 项公开数据（`monitor_pool_em`、`price_anomaly_em`、`index_weights_csindex`、`holder_count_em`、`northbound_minute_ths`、`earnings_forecast_em`、`share_buyback_em`、`equity_pledge_em`、`ipo_calendar_em`、`hot_rank_ths`、`hot_rank_em`）；与快速更新同时进行，日常更新等它跑完，已有的分区一律跳过，当天先跑到日常更新时它也会补采缺的。原因：2026-10-15、10-16 两天快速更新（前复权一步）拖了 9 小时以上——主因是值班程序的 LaunchAgent 以 `ProcessType=Background` 启动，它拉起的所有任务都继承了后台优先级（CPU 调度和磁盘读写都被压低），同样 25 只股票的前复权计算，后台优先级下每只 1.4–3.7 秒，正常优先级下每只 0.057 秒（慢 25–65 倍）；内存吃紧只是次要因素；2026-10-17 已把值班程序的 `ProcessType` 改为 `Standard`（`dip_daily_cli.agent_configs` 同步，原 plist 备份在 `artifacts/launchagent-backup-20261017/`；另一个每日任务的 LaunchAgent 仍是 `Background`），之后拉起的任务按正常优先级运行，当天取消了仍在后台优先级下运行的 10-16 快速更新，待公司行动刷新后改由日常更新补 10-16；日常更新被推过午夜，这 11 项当天没采到、无法补回（10-15 的封存清单已标“无法补回”，10-16 同样缺）。采集时刻因此从原来的约 19:30–21:30 提前到约 18:30：热度榜、异动名单是采集那一刻的快照，口径随之提前约一小时；业绩预告、回购、质押等是采集时刻的全量表，18:30 之后晚间披露的公告要到下一个交易日的快照才看得到。**两段式收盘更新（用户 2026-10-09 要求提前）**：①每个交易日 15:45–16:30 之间运行一次 `daily_close_early`（快速更新，不封存；后台优先级下 3–4 小时，其中通达信 1 分钟线约 1 小时、前复权 1.5–2 小时；2026-10-15、10-16 内存吃紧时 9 小时以上。前复权在正常优先级下实测日线约 0.06 秒/只、5 分钟线约 0.14 秒/只，全市场合计约 20 分钟，所以不值得为它做“只算有变化的股票”的增量：5,226 只里事件输入（同花顺、Baostock、东财、巨潮）逐日不变，每天变的只有日K多一行）：通达信 1 分钟线→由它合成当天日K和 5 分钟线→前复权→全市场情绪序列→刷新状态；起点是 15:45：通达信 1 分钟线 15:10 前不允许采集，而且收盘后约 15:40 才整理好——2026-10-09 在 15:40 前取到的 1 分钟线约一半的股票缺 11:30 那一根，同样的股票 15:40 之后取是完整的；缺根的股票合成时会被跳过，合成不足 98% 时快速更新记为失败。②16:30 起，对最新封存日之后、最近 7 天内还没封存的交易日，按日期从早到晚逐个运行 `daily_close_update`（`trigger=scheduler`），一次只跑一个；当天快速更新已成功时，这一次不再重复采集 1 分钟线，前复权也只重算输入有变化的股票（`scripts/derive/qfq_carry.py`）；当天这一次还要等 Baostock 发布当天数据（每 10 分钟探测一次）才开始，因为日状态、估值、基本面来自 Baostock，而这一步会封存；快速更新没跑完时也会等。所以**当天的日K、5 分钟线、前复权、情绪序列在快速更新跑完后可用（机器空闲时约 19:00–20:00，拖慢时更晚），日状态、估值、基本面、封存要等 Baostock 出数、日常更新跑完之后**；两者之间当天日K已有而日状态还没有，使用时仍需连接 `security_status_baostock_v2`。是否为交易日以通达信有没有上证指数当天的日线为准，不依赖本地日历，节假日不会误跑。同一天失败、中断或取消过的日期不再自动重试，留给用户在数据中心处理。每个动作一行 JSON，写在 `artifacts/scheduler.log`。前提：Mac 醒着并已登录、数据盘已连接。值班程序是常驻进程，改了 `scripts/collect/scheduler.py` 或 `data_services.py` 里的计划逻辑后要让后台任务重启才生效（避开收盘更新运行期间）；记录器和各任务的执行进程每次都是新进程，读到的是最新代码
- 已实测：`seal_day`（2026-09-24，24 个文件，核对无误）、`verify_seal`、各任务的 `plan`。`daily_close_update` 和盘中记录器还没有完整跑过一次（前者约 6 小时，后者要等交易日），第一次运行时 DATA 会跟进。
- `daily_close_update` 里的“指数权重”需要 Python 包 `openpyxl` 和 `xlrd`，牛牛当前环境没装时计划里会提示，装法：`/Volumes/Lexar/niuniu/.venv/bin/pip install openpyxl xlrd`。

**封存规则（DATA 定）：**
- 封存范围：按日期分区的数据——§3.1 的公开数据、热度榜、盘中板块记录、全市场个股盘中快照、板块成分快照、参考快照。日K、5 分钟、日状态、前复权按证券存放、逐日追加，不在封存范围，它们可以由供应商重取、由 DATA 重建。
- 封存后采集脚本对这一天的这些数据只读不写。数据盘是 exFAT，不能设只读权限，靠核对发现改动。
- 次日才发布的数据（公告目录、融资融券）和还能补采的按日期数据，在封存清单里标“待封存”；补采后再对同一天执行一次 `seal_day`，就会以新版本加进去，已封存的条目不改。只能当天观察的数据当天没采到，标“无法补回”。
- 撤销：`revoke_seal` 把这一天的封存清单和已封存的文件整份移到 `catalog/seals/_revoked/<日期>-<时间>/`，不删除；之后可以重采、再封存成新的一版，版本号接着撤销前的最大版本往下编，每一版都留在 `catalog/seals/_history/`；撤销时这一天的核对结果一并移到撤销目录（此前重封会从第 1 版重新编号并覆盖历史版本）。
- `daily_close_update` 最后一步自动封存当天，并补封前一交易日待封存的数据。

| 数据 ID | 交付方式 | 数据内容 | 地址 / 路径 | 格式 / 粒度 | 覆盖 / 用途 | DATA 状态 | CODE 使用 |
|---|---|---|---|---|---|---|---|
| `data_status_service` | API | 各数据集更新状态与封存记录 | `quantlab.data.data_services.DataStatusService(data_root).list_status()` | 见需求文档接口 A 及上方补充 | 数据中心“更新状态” | `READY` | 直接调用；秒级返回，可随页面刷新 |
| `data_preview_service` | API | 文件数据预览与查询接口试查 | `quantlab.data.data_services.DataPreviewService(data_root)`：`preview / query_schema / query` | 见需求文档接口 B 及上方补充 | 数据中心“预览与试查询” | `READY` | 试查会真实联网，按一次一查使用 |
| `data_update_jobs` | API | 更新与封存任务 | `quantlab.data.data_services.DataUpdateJobs(data_root)`：`list_jobs / plan / run / status / log / cancel / list_runs` | 见需求文档接口 C 及上方补充 | 数据中心“更新与封存” | `READY` | 一律先显示 `plan()`、用户确认后 `run()`；不自动触发 |
| `day_seals` | FILE | 每天的封存清单 | `/Volumes/Lexar/niuniu-data/catalog/seals/YYYY-MM-DD.json`，核对结果在 `_verify/`，历次版本在 `_history/`，撤销的在 `_revoked/` | 每个条目：`dataset_id, dir, source, observed_at, receipt, sealed_at, files[path, bytes, sha256, rows]`；另有 `pending, missing, not_in_scope, totals, revision` | 2026-09-24 起 | `READY` | 复现某一天时按清单取文件并核对校验码 |
| `hot_rank_ths` | FILE | 同花顺个股人气榜（日榜前 100） | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=ths/hot_rank_day` | 当天观察；`rank, code, name, heat, change_pct, rank_change, concept_tags(JSON), popularity_tag, analyse_title, analyse` | 2026-09-25 起当天采集，不能回补（2026-10-17 起由 `same_day_public` 在 18:30 起采，此前由 `daily_close_update`；2026-10-15、10-16 缺） | `READY` | 上榜原因是供应商 AI 摘要原文 |
| `hot_rank_em` | FILE | 东财人气榜前 100 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=eastmoney/hot_rank` | 当天观察；`rank, code, market, rank_change, rank_change_history` | 同上 | `READY` | 只有排名，名称和价格请连日K或实时报价 |
| `stock_intraday_snapshot` | FILE | 全市场个股盘中快照 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=fuyao/stock_intraday_snapshot/date=YYYY-MM-DD/HHMM.parquet`，回执 `_receipts/YYYY-MM-DD.json` | 每个时点一个文件（09:25、10:00、11:30、14:00、14:57、15:00，各在时点后约 30 秒取，最晚到仍能代表该时点的截止：09:25→09:30、10:00→10:05、11:30→13:00、14:00→14:05、14:57→15:00、15:00→15:20；过了截止没取到的在回执记 `missed`，不再以该时点补取；回执另有 `due_at`、`delay_seconds`）；每只：`symbol, last, change, change_pct, previous_close, open, high, low, volume(股), amount(元), as_of, status, slot` | 在市 A 股加北交所约 5,570 只，一次约 10 秒；每次抽 200 只用腾讯核对，结果写在回执。由盘中记录器采集，记录器没开的时点没有数据。2026-09-28 首日六个时点全部取到（各在时点后 1–16 秒完成，5,573 只）；腾讯抽样一致率：09:25、11:30、14:57、15:00 均为 200/200，10:00 为 152/200、14:00 为 174/200——连续交易时段两边取价相隔几秒，价格已经变动，不是数据错误 | `READY` | 按时点读取；某时点在回执里是 `missed` 时就是没有这个时点，不要用别的时点代替 |

### 3.6 16 只股票的日内成交与盘口（DATABASE，2026-09-25 开放）

来源：用户提供的 gst MySQL 导出 `/Volumes/Lexar/niuniu-data/staging/gst_export_20260925/`（`stock_contracts.csv` 成交、`stock_pans.csv` 五档盘口），由 `scripts/derive/gst_intraday.py` 转换（`convert --table ticks|quotes` 断点续跑，`build` 重建数据库，约 30 秒）。原始 parquet 在 `lake/silver/gst_intraday/ticks|quotes/part-*.parquet`，每行带 `flag`（为空表示干净）；质量汇总在同目录 `build_summary.json` 和库内 `build_info`。

股票（16 只）：`sh.600352 浙江龙盛, sh.600410 华胜天成, sh.600516 方大炭素, sh.600639 浦东金桥, sh.600756 浪潮软件, sh.600775 南京熊猫, sh.600895 张江高科, sh.601777 力帆股份, sh.603000 人民网, sz.000563 陕国投Ａ, sz.000592 平潭发展, sz.002191 劲嘉股份, sz.002460 赣锋锂业, sz.002466 天齐锂业, sz.300033 同花顺, sz.300040 九洲电气`。

**打开方式**：`duckdb.connect("/Volumes/Lexar/niuniu-data/lake/silver/gst_intraday/gst_intraday.duckdb", read_only=True)`，必须只读打开（多个回测进程可同时读）。库约 2 GB，直接在库里用 SQL 按 `symbol, date` 过滤取数，不要整表读进内存。

**给回测用的表和视图**（只含“可用日”的干净行；原始全量表 `ticks_all`、`quotes_all` 只供 DATA 审计）：

- `ticks`（视图）：约 3 秒一条的成交汇总，62,477,441 行，2019-05-29 至 2024-10-24。列：`symbol, name, date, seq(当日顺序), time('HH:MM:SS'), ts(北京时间, 无时区), price(元), change_price, change_pct(%), volume(股), amount(元), side(B 主动买 / S 主动卖 / N 中性，供应商口径)`
- `quotes`（视图）：约 3 秒一张的五档盘口快照，12,983,502 行，**只有 2019-05-29 至 2020-06-22**。列：`symbol, name, date, seq, time, ts, last, open, high, low(元), cum_volume(当日累计, 股), cum_amount(元), bid1_px…bid5_px, bid1_vol…bid5_vol, ask1_px…ask5_px, ask1_vol…ask5_vol(量为股)`
- `bars_1m`（表）：由 `ticks` 汇总的 1 分钟K，4,770,155 行。列：`symbol, date, minute, open, high, low, close, volume(股), amount(元), vwap, ticks(笔数), buy_volume, sell_volume`
- `stock_days`（表）：每只股票每天一行的质量记录。列：成交：`rows_all, rows_clean, first_time, last_time, close, volume, amount`；盘口：`quote_rows_all, quote_rows_clean, quote_first_time, quote_last_time, quote_cum_volume, quote_last`；日线参考（Baostock 不复权日K）：`ref_close, ref_volume, ref_amount, close_diff, volume_ratio, quote_volume_ratio`；结论：`is_trading_day, usable_ticks, usable_quotes, tick_reject_reason, quote_reject_reason`（中文原因）
- `stocks`（表）：每只一行。列：`symbol, name, tick_days, tick_from, tick_to, quote_days, quote_from, quote_to, rejected_tick_days, rejected_quote_days`
- `trading_days`（表）：交易日历。列：`date`

**1 分钟K的时间标签**（按分钟结束时刻标，与常见行情软件一致）：
- `09:25` 是集合竞价单独一根（09:30 前的成交）。
- `09:31` 含 09:30:00–09:31:00；之后每根 `HH:MM` 含上一分钟整点之后到 `HH:MM:00` 的成交。
- `11:30` 含 11:29 之后到午休前的成交；`13:01` 含 13:00:00–13:01:00；`15:00` 含 14:59 之后以及收盘集合竞价的成交。
- 某分钟没有成交就没有这一行，不补空K。平均每天 238 根，中位数 239 根。
- 14:57–15:00 是收盘集合竞价，所以 `14:58`、`14:59` 大多没有数据，收盘价的成交落在 `15:00`。

**可用日规则**（DATA 已核对，CODE 直接用 `ticks` / `quotes` / `bars_1m` 就只会拿到可用日）：
- 成交可用：当天是交易日，有 Baostock 日线，收盘价与日线相差不超过 0.011 元，成交量合计是日线的 97%–103%，首条不晚于 09:31、末条不早于 14:56，干净行不少于 50。每只可用 1,245–1,261 天。
- 盘口可用：累计成交量是日线的 98%–102%，首张不晚于 09:31、末张不早于 14:56。每只可用 164–201 天。
- 不可用原因：成交量与日线相差超过 3%（215 天）、成交记录没覆盖全天（116 天）、停牌（10 天）、收盘价与日线不符（2 天）；盘口没覆盖全天（316 天）、累计量不符（89 天）。另有 1,748 条盘口记录日期是周末或节假日（导出时错标了日期），整条剔除。
- 行级剔除：无价格、方向标记异常、非交易时段、与上一条时间和数值完全相同（1,449,178 条，是抓取重复；剔除后成交量与日线吻合）。
- 源数据本身缺的交易日（16 只都缺）：2019-08-21 至 2019-09-25 的 25 天、2019-10-11 至 10-17 的 5 天、2021-11-02、2023-03-16、2023-03-17、2023-03-20。另外 601777 再多缺 1 天。

**回测注意**：
- 价格是**不复权**的当日实际价，日内开平仓可以直接用。跨日持仓或跨日比较价格时，要乘 `qfq_published_f24` 同一天的 `factor`（按 `symbol=code, date` 关联）。其中 `sh.601777` 在 2020-12-23 前、`sz.002466` 在 2019-12-26 前、`sh.600516` 与 `sz.000563` 在各自的 `valid_from` 前，前复权不可用，跨日回测请避开这些区间。
- `ticks` 是约 3 秒一次的成交汇总，不是逐笔成交；`side` 是供应商对主动买卖的划分。用它模拟成交时，只能假设在那 3 秒的价位成交，不能假设排在队首。
- 五档盘口只覆盖 2019-05 至 2020-06。之后的日子只能用成交价加滑点估算，不能用真实买一卖一。
- 涨跌停价没有入库：按前收（`stock_days.prev_close`，没有时用上一交易日 `ref_close`）计算，主板 ±10%，创业板 `sz.300xxx` 2020-08-24 起 ±20%、之前 ±10%，ST 股 ±5%（是否 ST 查 `security_status_baostock_v2` 的 `isST`；这 16 只里只有 `sh.601777` 在 2020-08-25 至 2021-04-23 是 ST）。回测撮合要自己判断涨停买不进、跌停卖不出。
- 数据是一次性导入的历史，不会每天更新。

| 数据 ID | 交付方式 | 数据内容 | 地址 / 路径 | 格式 / 粒度 | 覆盖 / 用途 | DATA 状态 | CODE 使用 |
|---|---|---|---|---|---|---|---|
| `gst_intraday` | DATABASE | 16 只股票的 3 秒成交、五档盘口、1 分钟K与每日质量记录 | `/Volumes/Lexar/niuniu-data/lake/silver/gst_intraday/gst_intraday.duckdb`（DuckDB 1.5，只读打开） | 见上表；时间为北京时间，价格为元，量为股，额为元 | 成交与 1 分钟K：2019-05-29 至 2024-10-24；盘口：2019-05-29 至 2020-06-22。用于这 16 只股票的日内交易回测，research_only | `READY` | 只读 `ticks`、`quotes`、`bars_1m`、`stock_days`、`stocks`、`trading_days`；不读 `*_all` 表，不改库、不在库里建表（要中间结果请写到自己的目录） |

### 3.7 全市场日内情绪与通达信分钟线（2026-09-26 开放）

对应 CODE 需求 [20260925-日内大盘与更多股票数据需求](data-requests/20260925-日内大盘与更多股票数据需求.md)。本节数据全部 `research_only`：通达信行情服务器没有公开授权条款，只供个人研究，不得用于商业服务或行情转发。

**分钟线来源与保留期**：通达信服务器每只证券只保留最近约 21,840 根：1 分钟约 91 个交易日，5 分钟约 455 个交易日。每过一个交易日，最早的一天就被挤掉。DATA 已在 2026-09-25 夜里做过一次全量回补（`scripts/collect/tdx_minute.py`，计划 SHA `0d3b69c9…`，5,585 个标的无失败），之后按日追加，历史从此只增不减。每日追加任务还没接入 `daily_close_update`，接入前 DATA 手动补。

**已知问题**：2026-09-28 有 4,154 只、09-30 有 11 只股票多出一根 13:00 标签的 1 分钟线（09-28 的是 11:30 那根的复制品，会让当天成交量合计偏大），这些行还留在文件里，**读 1 分钟线时请丢弃时间标签为 09:30、13:00 的行**；采集脚本已改为不再写入这类行。

**核对**：沪深 481,141 个“股票×交易日”的 1 分钟成交量合计、收盘价与 Baostock 日线逐一比对，全部一致；有交易的日子每天正好 240 根，停牌日没有行。北交所 Baostock 没有数据，只有通达信一个来源。2026-05-20 是窗口第一天，有 370 只缺数据，不要使用。

**时间标签**：`time` 为分钟结束时刻 `YYYYMMDDHHMMSSsss`，与 `bars_min5_baostock_raw` 同格式。每天第一根 `09:31` 含开盘集合竞价，最后一根 `15:00` 含收盘集合竞价；午休没有行；1 分钟每天 240 根（09:31–11:30、13:01–15:00）。

**`market_intraday_breadth` 的口径**：
- 当前价 = 该分钟 K 线收盘价；`ew_ret_open` 的开盘价 = 当天第一根 K 线的开盘价（即集合竞价价）。
- 昨收 = 上一交易日收盘价，用 `qfq_published_f24` 的复权因子换算到当天价格口径：`昨收原始价 × factor(昨日) / factor(今日)`，所以除权日不会被算成下跌。取不到因子时用原始昨收，每行的 `n_prev_close_raw` 记录有多少只是这样算的：北交所约 345 只一直是原始昨收；复权因子更新之后的日子全部是原始昨收（目前是 2026-09-24）。
- 停牌（当天没有 K 线）的股票不计入；没有昨收的新股不计入；上市前 5 个交易日的新股没有涨跌停限制，计入涨跌和家数，但不计入涨跌停家数（`n_no_limit`）。
- 涨跌停价 = 按四舍五入取到分的 `复权昨收 × (1 ± 幅度)`。幅度：北交所 30%；创业板、科创板 20%；沪深主板 10%；主板 ST 在 2026-07-06 以前是 5%，之后是 10%（交易所当天起施行新规，已用数据核对）。ST 标记取 Baostock `isST`。
- `limit_up_count` / `limit_down_count` 是这一分钟价格在涨停 / 跌停价上的只数；`touched_*` 是开盘到这一分钟为止最高 / 最低价触及过涨停 / 跌停价的只数。
- 某只股票在某根 K 线里没有成交（封死涨跌停、盘中临停）时，沿用它当天上一笔成交价，仍然计入；当天还没成交过的不计入。
- `amt_w_ret_prev_close` 用上一交易日的成交额作权重，不会用到未来信息。
- 核对结果：收盘涨停家数和同花顺涨停池相比，2026-09-21 至 09-24 分别是 104/101、64/62、51/51、51/51，差异来自北交所等不在同花顺池里的股票。沪市上涨、下跌家数和上证指数自带的家数相比差 1–2%，差异来自指数里的 B 股。

| 数据 ID | 交付方式 | 数据内容 | 地址 / 路径 | 格式 / 粒度 | 覆盖 / 用途 | DATA 状态 | CODE 使用 |
|---|---|---|---|---|---|---|---|
| `market_intraday_breadth` | FILE | 全市场日内情绪，1 分钟一行 | `/Volumes/Lexar/niuniu-data/lake/silver/market_intraday_breadth/freq=1m/year=YYYY/month=MM.parquet`，构建回执在 `freq=1m/_receipts/` | 每行 `date, time('HH:MM' 结束时刻), n_stocks, ew_ret_prev_close, ew_ret_open, amt_w_ret_prev_close, median_ret_prev_close, up_count, down_count, flat_count, limit_up_count, limit_down_count, touched_limit_up_count, touched_limit_down_count, n_no_limit, n_prev_close_raw, source, version`；收益为小数，例如 0.01 表示 1% | **2026-05-21 至 2026-09-24**，共 90 个交易日、21,600 行，每个时点约 5,480–5,556 只（含北交所）。由 `scripts/derive/market_breadth.py build` 生成，约 1.5 分钟 | `READY` | 按 `date, time` 读取。只有这一段时间有 1 分钟数据；2020 年起的 5 分钟版和盘中实时版见 §4 |
| `market_intraday_breadth_5m` | FILE | 全市场日内情绪，5 分钟一行，2020 年起 | `/Volumes/Lexar/niuniu-data/lake/silver/market_intraday_breadth/freq=5m/year=YYYY/month=MM.parquet` | 字段同 `market_intraday_breadth`；`time` 为 5 分钟结束时刻，每天 48 行（`09:35` 含开盘集合竞价，`15:00` 含收盘集合竞价） | **2020-01-02 至 2026-09-24**，1,633 个交易日。来源 Baostock 5 分钟线，**含 2020 年以来退市的 225 只**（`stock_kline_*_delisted`，昨收用交易所 `preclose`），**不含北交所**。每个时点约 3,700 只（2020 年初）到 5,210 只（2026）。和 1 分钟版重叠的日子对照，涨停家数相差 0–2 只，上涨、下跌家数少约 5%（北交所约 345 只不在内）。早年每天约 90 只取不到复权因子，用原始昨收（`n_prev_close_raw`）；复权因子更新之后的日子（目前 2026-09-24）全部是原始昨收 | `READY` | 按 `date, time` 读取；与 1 分钟版口径相同，但股票范围不同，不要把两者拼成一条序列 |
| `market_intraday_breadth_live` | FILE | 盘中实时的全市场情绪 | `/Volumes/Lexar/niuniu-data/lake/silver/market_intraday_breadth/freq=live/date=YYYY-MM-DD.parquet`，回执 `freq=live/_receipts/YYYY-MM-DD.json`（`ok, failed, last_error, last, restarts`） | 每分钟一行，字段同 `market_intraday_breadth`，另有 `as_of`（本次报价里最新的服务器时间）、`captured_at`（采集开始时刻）、`latency_s`（采集开始减 `as_of`）、`capture_s`（一次采集用时）、`n_requested`、`n_quoted`；`time` 为采集开始的分钟；昨收取交易所给的已除权昨收；来源通达信报价，每次约 5,570 只 | 盘中记录器 09:25–11:30、13:00–15:00 每分钟一次。**2026-09-28 实测**：243 行、0 失败；`capture_s` 9–15 秒（中位数约 12 秒）；`latency_s` 中位数约 14 秒，个别到 70 秒；循环偶尔超过一分钟会跳过一个分钟标签（当天 4 次）；15:00 的一行常在 15:01 才写。当天 14:43 前的 `latency_s` 因报价时间解析问题不可信（已修正），其他字段不受影响。**与收盘后历史版对照**（同日 `market_intraday_breadth` 同一分钟）：10:00–14:50 各时点上涨、下跌家数相差 0–35 只，涨停家数相差 0，跌停家数相差 1–3 只，等权收益相差不超过 0.04 个百分点；差异来自两者取价时刻相差十几秒以及实时版多出约 12 只无成交的股票。开盘第一分钟（09:31）差异较大（上涨 2,356 对 2,091），因为实时版在 09:31 采集时很多股票还停在集合竞价价上 | `READY` | 在 10:00、10:30 读当天文件里 `time` 不晚于该时刻的最后一行，并显示 `captured_at` 与 `latency_s`；某分钟缺行或 `latency_s` 超过 60 秒时照实显示，不要用历史版补 |
| `tdx_live_quotes` | FILE | 盘中每分钟的 ETF 与主要指数报价（含五档） | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=tdx/live_quotes/date=YYYY-MM-DD.parquet` | 每行一只一分钟：`time, symbol, kind(etf/index), price, last_close, open, high, low, volume, amount, bid1…bid5, bid_vol1…bid_vol5, ask1…ask5, ask_vol1…ask_vol5, servertime, captured_at`；ETF 价格为元（已纠正 pytdx 对 3 位小数品种放大 10 倍的问题），量为份；指数只有价格有意义，指数的买卖档是供应商占位值 | 与 `market_intraday_breadth_live` 同一轮采集，2026-09-28 14:43 起；每分钟 92 条（`etf_universe` 选中的 86 只 ETF + 6 个指数）。`servertime` 对 ETF 和指数不可靠（会出现 `144:33:39` 这样的值），**时间以 `captured_at` 为准** | `READY` | 用来积累真实买卖价差；按 `time, symbol` 读取 |
| `tdx_kline_min1` | FILE | 个股 1 分钟 K 线（含北交所） | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=tdx/kline_min1/<sh_600000>.parquet` | 每只证券一个 parquet：`date, time, code, open, high, low, close, volume(股), amount(元), fetch_ts, provider`；不复权 | 5,569 只，沪深从 2026-05-21 起完整（停牌较多的股票更早），北交所从 2026-04 起 | `READY` | 直接读取；跨日比较价格时乘 `qfq_published_f24` 的 factor |
| `tdx_index_kline_min1` | FILE | 主要指数 1 分钟 K 线 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=tdx/index_kline_min1/<sh_000001>.parquet` | 列同上，另有 `up_count, down_count`（交易所给出的该指数成分股的上涨、下跌家数）；`volume`、`amount` 为供应商原值 | `sh.000001` 上证指数、`sh.000300` 沪深 300、`sh.000905` 中证 500、`sh.000852` 中证 1000、`sz.399001` 深证成指、`sz.399006` 创业板指；2026-05-20 起（中证 1000 从 05-08 起） | `READY` | 直接读取 |
| `tdx_index_kline_min5` | FILE | 主要指数 5 分钟 K 线 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=tdx/index_kline_min5/<sh_000001>.parquet` | 同上 | 同上 6 个指数，2024-09 起 | `READY` | 直接读取；2024-09 以前没有来源 |

### 3.8 ETF 日内数据、净值与事件日历（2026-09-28 开放）

对应 CODE 需求 [20260928-ETF日内与盘中实时数据需求](data-requests/20260928-ETF日内与盘中实时数据需求.md)。ETF 行情来自通达信，只供个人研究（`research_only`）。

**ETF 范围（`etf_universe`）**：
- 通达信上沪市 51/56/58 开头、深市 159 开头的基金共 1,801 只，按近 250 个交易日成交额排序。
- 选入 86 只，每只的入选原因写在 `reason` 列：
  - 成交额前 50；
  - CODE 点名的宽基；
  - 按成交额分类别补足：行业/主题 30 只、跨境 10 只、债券 10 只、黄金 4 只。
- 类别（`category`）是按基金简称判断的，只作筛选用：money / bond / gold / cross_border / broad / sector。
- 可当天买卖（T+0）的是债券、黄金、跨境和货币类，股票类是 T+1。以基金合同为准。
- 清单由 `scripts/collect/tdx_etf.py universe` 生成，可重跑；每日追加只处理 `latest.parquet` 里选中的 ETF。

**时间标签与价格**：
- 与个股分钟线相同：`time` 为 K 线结束时刻；1 分钟第一根 `09:31`、5 分钟第一根 `09:35`，都含开盘集合竞价；午休没有行；`15:00` 含收盘集合竞价。
- 沪市 ETF 在 14:57–15:00 收盘集合竞价期间没有成交，那几根 K 线成交量为 0。
- 价格是**不复权**的实际成交价，单位元，保留 3 位小数；成交量单位为份，成交额单位为元。
- 分红、拆分会让价格跳变。跨日计算收益时，用 `etf_nav_daily` 的 `distribution` 列找到除息、拆分日，自己处理。

**费用口径**：ETF 买卖不收印花税；过户费按交易所规定（目前沪深 ETF 均免收）；佣金按券商。这些尚未写入 `fee_schedule_history`，CODE 暂按本说明处理。

**涨跌幅**：股票类 ETF 为 ±10%；跨境、债券、货币类按基金合同和交易所规定。未入库，需要时按前收自己算。

| 数据 ID | 交付方式 | 数据内容 | 地址 / 路径 | 格式 / 粒度 | 覆盖 / 用途 | DATA 状态 | CODE 使用 |
|---|---|---|---|---|---|---|---|
| `etf_universe` | FILE | ETF 清单与入选原因 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=tdx/etf_universe/latest.parquet`（历次在 `date=YYYY-MM-DD.parquet`） | `symbol, name, market, decimal_point, first_bar, amount_1y, days_1y, rank, category, selected, reason, observed_at` | 2026-09-28 首版，1,801 只，选中 86 只 | `READY` | 用 `selected=True` 取研究范围 |
| `etf_kline_min1` | FILE | ETF 1 分钟 K 线 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=tdx/etf_kline_min1/<sh_510300>.parquet` | 列同 `tdx_kline_min1` | 86 只，2026-05-15 前后起（通达信只保留最近约 91 个交易日），每天收盘任务追加 | `READY` | 直接读取 |
| `etf_kline_min5` | FILE | ETF 5 分钟 K 线 | `.../provider=tdx/etf_kline_min5/<code>.parquet` | 同上 | 86 只，多数从 2024-09 起（约 455 个交易日），每天追加 | `READY` | 直接读取；更早的 ETF 分钟线没有来源 |
| `etf_kline_daily` | FILE | ETF 日线 | `.../provider=tdx/etf_kline_daily/<code>.parquet` | 同上，`time` 为当天 15:00 | 86 只，从上市起（最早 2005 年），每天追加 | `READY` | 直接读取 |
| `etf_nav_daily` | FILE | ETF 每日单位净值、累计净值、分红与拆分 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=eastmoney/etf_nav/<sh_510300>.parquet` | `date, symbol, nav, acc_nav, daily_return_pct, distribution, fetch_ts`；`distribution` 为原文，例如"分红：每份派现金0.069元""拆分：每份基金份额折算…" | 85 只（`sh.511990` 华宝添益页面格式不同，未取到），从基金成立起，共约 12 万行；净值在当天晚上公布，收盘任务取到的是前一交易日及以前的净值 | `READY` | 折溢价 = 收盘价 / 当天 `nav` − 1；**没有盘中 IOPV**：交易所 IOPV 没有找到免费来源，新浪"估值"是它自己估算的，不采 |
| `etf_info` | FILE | ETF 基本信息 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=eastmoney/etf_info/latest.parquet` | `symbol, name, fund_type, tracking_index, benchmark, inception_date, management_fee, custody_fee, fetch_ts` | 85 只 | `READY` | 上市日期用 `etf_kline_daily` 第一根，成立日期看 `inception_date` |
| `event_calendar` | FILE | 事件日历 | `/Volumes/Lexar/niuniu-data/lake/silver/event_calendar/event_calendar.parquet` | 每行 `date, event, detail, rule, source`；`event` 有 `index_futures_expiry`（每月第三个周五，遇休市顺延；IM 从 2022-07-22 起）、`etf_options_expiry`（每月第四个周三，遇休市顺延；300ETF 期权从 2019-12-23 起，500ETF、创业板 ETF 期权从 2022-09-19 起）、`index_rebalance_effective`（6 月、12 月第二个周五的下一交易日）、`pre_holiday` / `post_holiday`（休市少了至少一个工作日的前后一天）、`month_end`、`quarter_end` | 2019-01-02 起，到交易日历的最后一天（参考快照当天）；全部按规则推算（`source=rule`），没有逐条核对交易所公告，调样公告日没有收录 | `READY` | 按日期关联；规则外的临时调整（例如交割日遇临时休市）以交易所公告为准 |

**公告的发布时间**：`announcements_cninfo`（§3.1）里本来就有 `announcement_time_ms`（巨潮发布时间，毫秒时间戳，精确到秒），但目前只有 2026-09-17 以后的数据；更早的历史待回补。**全市场 09:25 集合竞价**：`stock_intraday_snapshot` 的 `slot=09:25` 从 2026-09-28 起有；更早的历史需要逐只逐日回补通达信成交明细，尚未做。

### 3.9 基本面与估值历史（FILE，2026-10-02 开放）

回答"回测时只能用当时已公布的数据"：财报、业绩预告、股本都带披露日期，质押带统计日。以下数据都是 **research_only**，数值为供应商**最新修订值**，不是首次披露的原值。目录下的 `_empty/` 子目录存放"该分区确认没有数据"的标记（parquet），**不要把 `_empty` 当数据读**；通配读取用 `<目录>/*.parquet` 不会读到它们。

**可见日规则（防未来函数，CODE 必须遵守）**

- 财报三张表：以 `financial_cpd` 的 `NOTICE_DATE`（原始披露日）作为可见日，按（`SECURITY_CODE`, 报告期）去关联资产负债表和现金流表。**不要用** `financial_balance` 和 `financial_cashflow` 自己的 `NOTICE_DATE`：资产负债表有 7 行披露日被写成 1900-01-01、338 行缺失，现金流表有很多行是后来重述的更新日。资产负债表的 28.4 万行里 99.6%（28.26 万行）能在 `financial_cpd` 找到披露日，其余没有可见日，回测里应当丢弃。
- 业绩预告：`notice_date` 当天可见。
- 质押：统计日是每周最后一个交易日（多数是周五，节假日周会提前到周四或更早，例如 2026-09-24、2026-09-30），数据通常过几天才公开，回测建议以"统计日 + 5 天"作为可见日。
- 股本：`NOTICE_DATE` 当天可见，生效日是 `END_DATE`；只取 `END_DATE <= 当日` 且 `NOTICE_DATE <= 当日` 的最近一行（文件里有未来日期的行，最晚到 2026-10-14）。
- PE/PB：由供应商按当日收盘价和**最近已披露的财报**计算，当日收盘后可见；字段本身是字符串，使用时自行转数值。

**口径提醒**

- 财报的净利润、ROE 是**累计口径**（中报是上半年），不是单季；同比 `SJLTZ` 单位是百分数。
- 总市值没有现成字段：用 `share_capital` 里生效的 `TOTAL_SHARES` × `valuation_daily_v1` 的不复权收盘价 `close`。茅台 2026-09-30：1,250,081,601 股 × 1,258.62 元 ≈ 1.573 万亿元。
- 财报里有 1.1 万多个代码（含其他板块和已退市），使用时用股票池过滤。
- 业绩预告类型直接用 `forecast_type`，已含 `扭亏`、`预减`、`首亏`、`减亏`、`增亏`、`预增`、`略增`、`略减`、`续盈`、`续亏`、`不确定`；一次预告拆成多行（`indicator`：归母净利润、扣非净利润、营业收入等），取 `归属于上市公司股东的净利润` 一行即可。

| 数据 ID | 交付方式 | 数据内容 | 地址 / 路径 | 格式 / 粒度 | 覆盖 / 用途 | DATA 状态 | CODE 使用 |
|---|---|---|---|---|---|---|---|
| `financial_cpd` | FILE | 季度业绩报表：归母净利润、净利润同比、ROE、EPS、营收、**原始披露日** | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=eastmoney/financial_cpd/report_date=YYYY-MM-DD.parquet` | 东财原列名，主要列 `SECURITY_CODE, REPORTDATE, NOTICE_DATE, PARENT_NETPROFIT, SJLTZ, WEIGHTAVG_ROE, BASIC_EPS, TOTAL_OPERATE_INCOME, YSTZ`；每个报告期一个文件 | 2007Q1–2026Q2，约 44.9 万行；披露日 2007-04-12 起，6 行披露日缺失 | `READY` | 作为财报可见日的主表 |
| `financial_balance` | FILE | 资产负债表摘要，含资产负债率 | `.../provider=eastmoney/financial_balance/report_date=YYYY-MM-DD.parquet` | 东财原列名，主要列 `SECURITY_CODE, REPORT_DATE, TOTAL_ASSETS, TOTAL_LIABILITIES, TOTAL_EQUITY, DEBT_ASSET_RATIO`（百分数） | 同上，约 28.4 万行；214 行资产负债率缺失 | `READY` | 披露日不要用本表的 `NOTICE_DATE` |
| `financial_cashflow` | FILE | 现金流量表摘要，含经营现金流净额 | `.../provider=eastmoney/financial_cashflow/report_date=YYYY-MM-DD.parquet` | 东财原列名，主要列 `SECURITY_CODE, REPORT_DATE, NETCASH_OPERATE, NETCASH_INVEST, NETCASH_FINANCE` | 同上，约 29.3 万行 | `READY` | 披露日不要用本表的 `NOTICE_DATE` |
| `valuation_daily_v1` | FILE | 每日 PE(TTM)、PB(MRQ)、PS(TTM)、PCF，不复权收盘价 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=baostock/valuation_daily_v1/<sh_600519>.parquet` | `date, code, close, peTTM, pbMRQ, psTTM, pcfNcfTTM, fetch_ts`，字符串类型；每只股票一个文件 | 5,560 只，从上市日起；每周补一次（最近一次补到 2026-10-16，下一次约 2026-10-23），中间几天不更新；约 1,854 万行（截至 2026-09-30）；`pbMRQ` 约 4,483 行为空 | `READY` | 自行转数值；亏损股 PE 的含义以供应商为准 |
| `share_capital` | FILE | 股本变动历史（总股本、流通股、变动原因） | `.../provider=eastmoney/share_capital/<600519>.parquet` | 东财原列名，主要列 `SECURITY_CODE, END_DATE, NOTICE_DATE, TOTAL_SHARES, LISTED_A_SHARES, FREE_SHARES, CHANGE_REASON` | 5,560 只，约 16.7 万行 | `READY` | 总市值 = 生效股本 × 不复权收盘价 |
| `earnings_forecast_history` | FILE | 业绩预告历史（预增、预减、首亏、扭亏、减亏…） | `.../provider=eastmoney/earnings_forecast_history/month=YYYY-MM.parquet` | 列同 `earnings_forecast_em`（§3.1）；按公告月一个文件 | 2007-01-05 起至 2026-09-30，约 18.5 万行，5,643 只；按（代码、公告日、报告期、指标）无重复 | `READY` | 取 `indicator` 为归母净利润的行；`notice_date` 当天可见 |
| `equity_pledge_history` | FILE | 股权质押比例历史（中国结算每周统计） | `.../provider=eastmoney/equity_pledge_history/date=YYYY-MM-DD.parquet` | 列同 `equity_pledge_em`（§3.1）；每个统计日一个文件，含统计日当天有质押的股票 | 2014-03-07 至 2026-09-30，643 个统计日，约 164 万行 | `READY` | 不在表里 = 该统计日无质押记录；沪深，无北交所 |

**更新**：脚本 `scripts/collect/fundamentals_history.py`。历史回补用 `plan` 后 `apply --plan --approve`；每日增量用 `update --dataset <名> [--through 日期] [--shard K/N]`，已经接入 `daily_close_update` 的"基本面与估值历史"步骤，收盘后自动按下面的规则追加：质押按每周最后一个交易日补缺（上线时已把早先漏掉的节假日周补齐）；业绩预告和三张财报表只刷新最近两期并补缺；股本按披露日增量（保留 7 天重叠）；PE/PB 每只股票一次请求（约 75 分钟），所以只在最新日期距当天满 7 天时才补一次（`update --dataset valuation --min-age-days 7`，日常更新里带这个参数；补的时候一并取回缺的所有交易日），其余日子跳过，最新几个交易日可能还没有估值，也没有程序在信号路径上读它。七项里任何一项失败，会记录在当天任务里并让当天收盘任务显示为失败，其余几项照常更新，下次收盘任务会自动补上。财报季（4、7、8、10 月）新披露的一期，在披露当晚的收盘任务里入库。

### 3.10 ETF 份额、利率与宏观（FILE，2026-10-07 开放）

回答"回测里要用资金面、利率和宏观背景"。都是 **research_only**，来源为交易所、中国债券信息网、外汇交易中心、中国人民银行和东财公开页面。目录下的 `_empty/` 存放"该分区确认没有数据"的标记，**不要当数据读**。路径前缀都是 `/Volumes/Lexar/niuniu-data/lake/bronze/`。

**可见日规则（防未来函数，CODE 必须遵守）**

- 宏观月度表（`cn_macro_monthly`、`cn_social_financing`）：东财只给统计月，**没有发布日**。DATA 加了 `period`（统计月）和保守的 `visible_from`（月末 + 滞后天数）：PMI 1 天；CPI/PPI 15 天；货币供应（M2）、人民币贷款、工业增加值、社零、固定资产投资、海关进出口、社融 20 天；外汇储备 12 天；GDP 25 天。回测只能用 `visible_from <= 当日` 的行；数值为最新修订值。
- ETF 份额：上交所 D 日数据，保守地 D+1 才可见。深交所只提供"当前快照"，**D 日晚上的值是预估，D+1 早上才是确认值**；深交所份额只从快照日 2026-09-30 起有，往前没有历史。
- LPR：`date` 是名义上的每月 20 日；遇周末顺延到下一个工作日公布，回测按顺延后的日期算可见。
- 国债/政策性金融债等收益率曲线、FR/FDR 回购定盘利率：当日收盘后可见。
- 中证指数估值：当日收盘后可见；供应商只给约一个月的历史，所以从 2026-09-03 起每天累积，更早的没有。

| 数据 ID | 交付方式 | 数据内容 | 地址 / 路径 | 格式 / 粒度 | 覆盖 / 用途 | DATA 状态 | CODE 使用 |
|---|---|---|---|---|---|---|---|
| `etf_shares_sse` | FILE | 上交所 ETF 每日份额（万份） | `provider=sse/etf_shares/date=YYYY-MM-DD.parquet` | `date, exchange, code, name, etf_type, shares_10k, fetched_at`；每个交易日一个文件 | 2012-01-04 至 2026-09-30，3,581 个交易日，约 93.5 万行，累计 1,001 只（单日约 920 只）；更早没有数据；78 行份额为空或 ≤0，使用时过滤 | `READY` | 份额日变化 × 净值 ≈ 资金申赎；D+1 可见 |
| `etf_shares_szse` | FILE | 深交所 ETF 份额快照（万份） | `provider=szse/etf_shares/date=<快照日>.parquet` | `date, exchange, code, name, fund_category, shares_10k, manager, listing_date, fetched_at`；每个快照日一个文件，重复抓取会覆盖 | 2026-09-30 起，约 749 只；从此每天累积 | `READY` | 只有前向数据，不能回测更早；预估值次日确认 |
| `cn_yield_curve` | FILE | 中债收益率曲线：国债、银行间 AAA、中短期票据 AAA | `provider=chinabond/yield_curve/year=YYYY.parquet` | `date, curve, 3m … 30y, fetched_at`；主键（date, curve） | 国债 2006-03-01 起 5,150 行；银行间 AAA 2009-12-24 起 4,192 行；中票 AAA 2006-12-25 起 4,943 行；共 14,285 行 | `READY` | 期限利差、信用利差；每次更新重取最近 10 天 |
| `cn_repo_fixing` | FILE | 回购定盘利率 FR001/FR007/FR014、存款类机构 FDR | `provider=chinamoney/repo_fixing/FR.parquet`、`.../FDR.parquet` | 每个文件一张表，主键 `date` | FR：2023-10-07 至 2026-09-30，747 行；FDR：2025-09-30 至 2026-09-30，248 行 | `READY` | 资金面松紧 |
| `cn_lpr_history` | FILE | 贷款市场报价利率 LPR（1 年、5 年） | `provider=eastmoney/lpr_history/lpr.parquet` | `date, lpr_1y, lpr_5y, fetched_at`；每次整表覆盖 | 2013-10-25 至 2026-09-20，1,538 行；`lpr_5y` 在早期 1,452 行为空（5 年期从 2019-08-20 起才有） | `READY` | 见上面的 LPR 可见日规则 |
| `cn_macro_monthly` | FILE | PMI、CPI、PPI、货币供应、人民币贷款、工业增加值、社零、固定资产投资、海关进出口、外汇储备、GDP | `provider=eastmoney/macro_monthly/<pmi,cpi,ppi,currency_supply,rmb_loan,industry_growth,retail_sales,asset_investment,customs,reserves,gdp>.parquet` | 东财原列名 + `period, visible_from, fetched_at`；每张表一个文件，整表覆盖 | 11 张表共 2,251 行；各表起始月不同 | `READY` | 只用 `visible_from <= 当日` 的行 |
| `cn_social_financing` | FILE | 社会融资规模增量（人民银行） | `provider=pbc/social_financing/social_financing.parquet` | `month, visible_from, afre_total, rmb_loans, fx_loans, entrusted_loans, trust_loans, undiscounted_bankers_acceptance, corporate_bonds, government_bonds, equity_financing, abs_by_depository, loans_written_off, fetched_at` | 2021-01 至 2026-08，68 个月 | `READY` | 供应商只提供 2021 年起的月度明细 |
| `index_valuation_csindex` | FILE | 中证指数估值（滚动市盈率、股息率） | `provider=csindex/index_valuation/<指数代码>.parquet` | `date, index_code, pe_total, pe_calculation, dividend_yield_total_percent, dividend_yield_calculation_percent, fetched_at`；按日期合并 | 000016、000300、000905、000852、000510、932000、000688、000906、000985，各 20 个交易日（2026-09-03 起，每天累积） | `READY` | 只能前向使用；`pe_total` 与 `pe_calculation` 是供应商两种口径，使用前对照供应商说明 |

**更新**：脚本 `scripts/collect/macro_rates.py`，`update [--dataset <名> ...] [--through 日期] [--max-seconds N]`，已经接入 `daily_close_update` 的"ETF 份额、利率与宏观"步骤，收盘后自动追加：上交所 ETF 份额按交易日补缺（最近 7 天内没有数据的日子暂不标记为确认空）；深交所份额每次覆盖快照；收益率曲线重取最近 10 天；LPR、宏观月表整表覆盖；社融首次回补 2021 年起，之后只刷新当年（1–3 月加上一年）；中证估值按日期合并。八项里任何一项失败，会记录在当天任务里并让当天收盘任务显示为失败，其余照常更新，下次收盘任务会补上。每次运行在 `lake/bronze/_macro_receipts/` 留一份回执。

### 3.11 历史公告目录（FILE，2026-10-08 开放，回应 CODE 的"历史公告目录回补"需求）

只有标题、时间和类别，**没有正文和 PDF**。数据来自巨潮资讯，**research_only**。以下两份已完成，**不是全量公告目录**：

- 退市股：290 只退市股 2010 年起的**全部**公告。
- 风险类关键词：全市场（含退市股）标题命中 16 个关键词的公告，2010 年起。

**全市场逐日目录（2026-10-19 回补完成）**：`date=YYYY-MM-DD.parquet` 是全市场当天的全部公告（含退市股、北交所），每个自然日一个文件。2019-01-01～2026-09-16 共 2,816 个自然日**全部落盘**，约 472 万行；09-17 起由 `announcements_cninfo` 每日采集接上。10-19 早按日历核对发现的 30 天缺口（2020-04-30、2024-04-30，2026-04-21～05-05 的十个工作日和 2026-04～08 月的 18 个周末——原以为 10 月前已采齐）已在当天收盘后补上。**有差额的 47 天**：条数比巨潮报的总数少，合计约 3,770 条（全部的 0.08%），逐日见回执 `warnings`。最多的是 2020-04-30 年报截止日（少约 2,300 条、14%：深沪主板制造业"日常经营"类翻页一直重复，只取到一部分），其次 2021-01-09（少 150 条、10%）、2024-04-30（少约 300 条、2%）。用到这些日子时要知道公告可能不全。回补顺序是"2025-01-01～2026-04-19 → 2026-08-17～09-16 → 2019～2024"，每段内新的先补，已有分区跳过，中断后重跑即续补；进度看 `_receipts/backfill_20261018.log`，每段结束写 `_receipts/days_<起>_<止>_<时间>.json`（请求天数、完成、行数、失败、warnings）。高峰日（年报、半年报截止前后）单个板块单日超 3000 条时，先按证监会行业门类拆（19 个门类互不重叠，合计等于总数）；某门类仍超限（通常是制造业）再按巨潮公告分类拆、按 (`announcement_id`, `code`) 去重合并。分类之间有重叠，也有不属于任何分类的公告，所以这类日子与巨潮总数可能有少量差额，差额逐日写在回执 `warnings` 里，不算失败。2019 年以前暂不回补。

**时间标签与可见日规则（CODE 必须遵守）**

- `date` 是巨潮公告日（北京时间的自然日，由 `announcement_time_ms` 换算），不是交易日。
- `announcement_time_ms` 是毫秒时间戳。**较老的公告只有日期（北京时间 00:00:00），没有盘中时点**，所以对这类公告无法判断是否盘后，保守地统一按"公告日的下一个交易日"可见。新公告有真实时点，15:00 之后发布的同样按下一个交易日算。
- 关键词是巨潮在服务端按标题匹配的，`searchkey` 列记录命中的关键词。命中的内容比字面宽：例如"问询函"会带出"关于股票交易异常波动的问询回函""控股股东的问询复函"，"仲裁""诉讼"会带出各种小额诉讼，"退市"会带出退市整理期事项。**CODE 要再按 `title` 自己分类**，不要把命中当作风险事件本身。
- 同一条公告会被多个关键词命中：按 (`announcement_id`, `code`) 去重（联合公告同一个 `announcement_id` 会挂在多只股票下）。
- `category_codes` 是巨潮的分类码，形如 `01010503||010112||010114||012109`，`||` 分隔；`type` 巨潮基本不给，是空的。
- 已知限制：巨潮按时间排序翻页时，同一时刻的条目偶尔重复或漏掉。DATA 的做法是条数对不上时拆成更小的日期区间重取，关键词回补的所有查询最终都对上了巨潮报的总数，没有警告。

| 数据 ID | 交付方式 | 数据内容 | 地址 / 路径 | 格式 / 粒度 | 覆盖 / 用途 | DATA 状态 | CODE 使用 |
|---|---|---|---|---|---|---|---|
| `announcements_history_delisted` | FILE | 退市股全部公告的标题、时间与类别 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=cninfo/announcements_history/scope=delisted/<代码>.parquet` | `date, code, name, org_id, announcement_id, title, type, category_codes, announcement_time_ms, column_id, adjunct_url, fetched_at`；每只退市股一个文件，代码不带前缀（如 `000046`） | 290 个文件，397,915 行，273 只有公告；2010-01-01 至 2026-07-17；17 只是零行文件（2010 年前已退市：000515、000549、000569、000583、000699、600001、600065、600181、600205、600286、600296、600357、600472、600627、600762、600786、600840）；(`announcement_id`, `code`) 无重复 | `READY` | 退市股清单与 `stock_delisted_daily_bs`（§3）同一批 290 只；零行文件是确认没有，不是漏采 |
| `announcements_history_keyword` | FILE | 全市场标题命中风险关键词的公告 | `.../provider=cninfo/announcements_history/scope=keyword/<关键词>/year=YYYY.parquet` | 列同上，另加 `searchkey`；关键词 × 年份一个文件 | 16 个关键词 × 2010–2026 共 272 个文件，16.6 万行，去重后 15.1 万条、5,081 只股票；关键词：立案、调查通知、风险警示、退市、终止上市、暂停上市、保留意见、否定意见、无法表示意见、问询函、关注函、监管函、警示函、诉讼、仲裁、处罚决定；2026 年截至 2026-09-16，之后用 §3.1 的 `announcements_cninfo` 接 | `READY` | 按 `title` 自行再分类；个别关键词早年没有数据是正常的（如否定意见 2013 年起、调查通知 2025-02-08 止） |
| `announcements_history_days` | FILE | 全市场逐日公告目录（标题、时间、类别） | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=cninfo/announcements_history/date=YYYY-MM-DD.parquet` | 列同上（无 `searchkey`）；每个公告日一个文件，`date` 是查询的公告日 | 2019-01-01～2026-09-16 全部 2,816 个自然日，约 472 万行；47 天有少量差额（合计约 3,770 条，见上段与回执） | `READY` | 按 `announcement_time_ms` 定可见时点（15:00 后或只有日期的按下一交易日可见）；与 `announcements_cninfo`（09-17 起）按 (`announcement_id`, `code`) 合并去重 |

**更新**：脚本 `scripts/collect/cninfo_history.py`，子命令 `delisted`、`keywords`、`days`、`status`。这两份是一次性历史回补，没有接入每日任务；2026-09-17 起的新公告继续由 `announcements_cninfo` 每日采集。`days`（全市场逐日回补）2026-10-18 起支持高峰日按行业门类、公告分类拆，可用于全量：`NIUNIU_DATA_ROOT=/Volumes/Lexar/niuniu-data .venv/bin/python scripts/collect/cninfo_history.py days --start <起> --end <止> --workers 2 --max-seconds <秒>`（被限流时加 `--pace 0.8` 并用 `--workers 1`；遇到整页重复先退避重取同一页两次，仍重复就把这个查询拆小再取——板块按行业门类、门类按公告分类，拆到分类还重复就接受已取到的部分并记差额）。逐日目录同样是一次性历史回补，不接入每日任务（2026-09-17 起的新公告仍由 `announcements_cninfo` 每日采集）。

## 4. 尚不可用、待审查或只供 DATA 内部使用

| 数据 ID | 交付方式 | 数据内容 | 地址 / 路径 | 格式 / 粒度 | 覆盖 / 用途 | DATA 状态 | CODE 使用 |
|---|---|---|---|---|---|---|---|
| `qfq_daily_existing` | FILE | 旧前复权日线（旧 MQC 构建） | `/Volumes/Lexar/niuniu-data/lake/silver/qfq_kline_daily` | 每只证券一个 parquet；`date, code, open, high, low, close, volume, amount, factor` | 截止 **2026-09-04**（比原始日K落后 12 个交易日）；来源为东财旧分红，构建脚本不在仓库、不可复现；漏掉早年配股和部分特别分红 | `DEPRECATED` | 替代项为 `qfq_published_f24`（已 READY）。CODE 应把 qfq 读取路径改到替代项；旧目录保留只为历史复算 |
| `qfq_min5_existing` | FILE | 旧前复权 5 分钟 | `/Volumes/Lexar/niuniu-data/lake/silver/qfq_kline_min5` | 同上加 `time` | 截止 2026-09-04；问题同上 | `DEPRECATED` | 同上 |
| `adjustment_factors_v2` | FILE | 逐事件复权因子与来源裁决记录 | `/Volumes/Lexar/niuniu-data/lake/silver/adjustment_factors_v2` | 每只证券一个 parquet；每行一个除权日：现金/送股/转增/配股、来源组合、`factor`、`status`（accepted/blocked/ignored）、`blockers` | `qfq_published_f24` 的审计记录 | `NOT_READY` | 不读取；它是 DATA 的审计记录，不是产品接口 |
| `corporate_actions_allotment_cninfo_v2` | FILE | 巨潮配股（原始） | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=cninfo/corporate_actions_allotment_v2` | 供应商全列，文件间列签名不统一 | 644 只（TDX 历史配股 ∩ 在市） | `NOT_READY` | DATA 内部治理输入，不对 CODE 发布；CODE 需要公司行动时使用 `company_action_decisions_f22` |
| `corporate_actions_dividend_ths_v2` | FILE | 同花顺分红（原始） | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=ths/corporate_actions_dividend_v2` | 供应商全列，含方案原文 | 5,222 只 | `NOT_READY` | 同上 |
| `corporate_actions_dividend_baostock_v2` | FILE | Baostock 分红（原始） | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=baostock/corporate_actions_dividend_v2` | 供应商全列，保留 83 条供应商重复 | 5,222 只，2004 年起 | `NOT_READY` | 同上 |
| `tdx_capital_changes` | DATABASE | TDX 股本变动/除权除息（原始） | `/Volumes/Lexar/niuniu-data/catalog/mqc.duckdb` 视图 `tdx_capital_changes` | 每行一条供应商记录，字段在 `record_json` | 个人研究采集，`vendor_observation_personal_research_not_pit` | `NOT_READY` | 同上 |
| `tdx_archive` | DATABASE | TDX 其余 12 类原始数据（K线、逐笔、竞价、五档、财务、题材、涨停梯队等） | `/Volumes/Lexar/niuniu-data/catalog/mqc.duckdb` 视图 `tdx_*` | 每行一条供应商记录；不同观察版本未合并 | 个人研究采集；全市场全历史未完成 | `NOT_READY` | DATA 内部输入 |
| `auction_tdx_raw` | DATABASE | TDX 集合竞价（原始） | `/Volumes/Lexar/niuniu-data/catalog/mqc.duckdb` 视图 `tdx_auction` | 同一事件多个观察版本，单位未统一 | 沪深采集调度下界 2025-07-22；未治理 | `NOT_READY` | F25 之前不作为 Auction 输入 |
| `company_action_decisions_f22` | FILE | 最终公司行动决策数据 | **由 DATA 填写** | 由 DATA 定义 | F23 输入 | `NOT_READY` | 仅变为 `READY` 后读取 |
| `auction_governed_f25` | FILE | 统一版本/单位后的 Auction | **由 DATA 填写** | 由 DATA 定义 | Auction 产品/研究输入 | `NOT_READY` | 仅变为 `READY` 后读取 |
| `strict_pit_universe_f26` | FILE | Strict PIT Universe | **由 DATA 填写** | 由 DATA 定义 | 严格历史资格 | `NOT_READY` | 仅变为 `READY` 后读取 |
| `strict_pit_security_status_f26` | FILE | Strict PIT Security Status | **由 DATA 填写** | 由 DATA 定义 | ST/停牌/上市状态 | `NOT_READY` | 仅变为 `READY` 后读取 |
| `strict_pit_market_rules_f26` | FILE | Strict PIT Market Rules | **由 DATA 填写** | 由 DATA 定义 | 涨跌停/特殊制度等 | `NOT_READY` | 仅变为 `READY` 后读取 |
| `limit_board_tape` | FILE | 触板股的五档盘口，每 3 秒一行一只 | `/Volumes/Lexar/niuniu-data/lake/bronze/provider=tdx/limit_board_tape/date=YYYY-MM-DD/HHMM.parquet`，回执在 `limit_board_tape/_receipts/YYYY-MM-DD.json` | 每个文件是一分钟，每行一只股票的一次采样：`captured_at`（本轮开始时刻，北京时区，毫秒）、`servertime`（通达信给这只股票的时间戳，文本）、`symbol`（`sh.600000` 形式，同 `tdx_live_quotes`）、`side`（`up` 涨停一侧 / `down` 跌停一侧）、`phase`（`auction` 09:15–09:30 / `continuous`）、`price, last_close, open, high, low`（元）、`volume`（股，当日累计）、`amount`（元）、`cur_volume`（最近一笔，股）、`outer_volume`（外盘，主动买入累计，股）、`inner_volume`（内盘，主动卖出累计，股）、`bid1…bid5, bid_vol1…bid_vol5, ask1…ask5, ask_vol1…ask_vol5`（量的单位是**股**；通达信原始是手，已乘 100）、`limit_up_price, limit_down_price`（按昨收和涨跌幅规则算）、`enter_reason`（`涨幅` / `触板` / `昨日涨停` / `昨日涨幅`）、`entered_at`（进入名单的时刻）、`capture_s`（本轮请求用时，秒）、`raw_extra`（仅竞价阶段：通达信未命名字段原样 JSON）、`provider`（`tdx`）；没有 `match_price / match_volume / unmatched_volume` 列 | **试录中，2026-10-19 起**（响应 CODE 2026-10-16 的需求 B1）。由盘中记录器在交易时间录制，记录器由后台值班程序在交易日 09:10 启动（不依赖牛牛客户端）；记录器没运行的日子没有文件，**不能补**，封存时标为缺失（做法同 `sector_board_intraday`）。名单规则：开盘前放入昨日涨停股和昨日涨幅达到涨跌幅限制 70% 的股票（10cm 7%、20cm 14%、30cm 21%）；盘中每分钟的全市场报价那一轮，把涨（跌）幅达到限制 70% 或当天最高（最低）价碰过涨（跌）停价的股票加进来；**只进不出**，到收盘。所以新进名单的股票最多晚约 1 分钟才开始被记录（全市场一轮要 8–12 秒），`entered_at` 是那一轮的开始时刻。名单上限 1,200 只，超出的不记，回执 `dropped` 记数。采样：09:15–09:30 每 5 秒，09:30–11:30 与 13:00–15:00 每 3 秒，各自对名单一轮请求（80 只一批）；`captured_at` 是本轮开始时刻，`servertime` 是否可信要看盘中数据（收盘后全部显示 15:29:5x，不能作判断）。竞价阶段（09:15–09:30）只存原始报价字段，其含义（匹配价、匹配量、未匹配量）待 2026-10-19 实测后写明。封单额 = 买一价 × 买一量（股）；2026-10-16 收盘后对 14 只封板股，与同花顺 `seal_amount` 的比值都是 1.00。收盘后演练（2026-10-16，真实通达信报价）：名单 181 只，一轮请求 0.08–0.20 秒，全市场一轮 8.3 秒；盘中表现尚未实测。每分钟写一次文件，记录器被强行终止最多丢最近一分钟；当天重启后名单从已写文件恢复，回执计数累加。回执：`ok, failed, rows, list_max, list_now, dropped, overruns, max_pass_s, entered, seed, restarts, last_error, first_captured_at, last_captured_at`。估计每天 50–70 万行，首日实测后更正 | `NOT_READY` | 首个交易日（2026-10-19）录完并核对三件事后改 `READY`：`servertime` 是否可信、竞价阶段字段含义、名单漏入情况。在此之前只可按路径试读做研究，不接入产品 |
| `live_ticks` | STREAM | 实时逐笔/行情推送 | 无 | — | 未规划 | `NOT_READY` | 无 |

旧的零散数据（东财 1 分钟 5 只、新浪/腾讯日K各 14 只、同花顺/巨潮/Baostock 分红的 v1 与试采目录、东财旧分红）已在注册表中标为 superseded 或 legacy，不对 CODE 发布，这里不再列出。

采集侧的外部接口（Baostock、巨潮、同花顺、TDX、东财公开证据、`scripts/collect/public_sources.py` 用到的各公开网页接口，以及其中引用的 a-stock-data 代码）是 DATA 的内部实现，产出落到上面的文件或数据库，不作为 API 对 CODE 发布。对 CODE 发布的 API 只有第 3.2 节和本节列出的入口。

## 5. DATA 更新规则

DATA 新增或修改可供 CODE 使用的数据时，只需要更新对应表项：数据 ID、交付方式、内容、地址、格式/粒度、覆盖范围、状态和必要使用说明。路径或接口变更、版本替换、停用旧数据也在这里改；不要求 CODE 了解 DATA 内部采集脚本、bronze/silver 分层、证据目录或治理过程。

如果同一种业务数据存在多个内部来源或多个历史版本，DATA 应在完成治理后只向 CODE 指定**当前应该使用的那一项**；CODE 不自行在多个目录或接口中选择。需要保留历史版本时可以在 DATA 内部保留，但只有本表明确标为 `READY` 的项属于 CODE 的正式数据接口。

每日增量采集会让 `READY` 数据的“覆盖”末端向后推进；DATA 在每次获批采集完成后更新本表的截止日期。

## 6. CODE 使用规则

CODE 开发或运行前先查本表。需要的数据为 `READY` 时按指定路径或接口读取；为 `NOT_READY` / `REVIEW_REQUIRED` / 未登记时，直接报告“数据侧尚未交付该数据”，不要扫描数据湖补找来源，也不要自己接一个供应商 API 顶上。

CODE 可以为稳定读取实现 reader、缓存和产品层格式转换，但这些只属于消费逻辑；不能因此修改 DATA 状态，也不能把 reader 测试通过写成“数据已验证正确”。如果 CODE 发现实际文件或接口与本表描述不符，应把问题反馈给 DATA，由 DATA 决定修数据、改路径还是更新本表。
