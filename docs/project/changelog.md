# 牛牛 AI 交易助手：开发历程与功能变更总档案

> 追加式开发史：历史快照不代表今日状态；当前完成度请看 [当前状态](status.md)。开发完成后继续在本文追加，原历史记录不删除。[文档导航](../README.md)

- 文档性质：长期维护的产品开发史 / 功能变更日志 / 发布索引
- 首次建立：2026-09-14
- 仓库：`github.com:anyuzhe/niuniu`
- 当前主线：牛牛从统一技术交易因子实验平台升级为“牛牛 AI · 个人 A 股交易研究助手”
- 维护要求：本文件不是一次性总结。今后任何有意义的功能、架构、数据、权限、研究语义、AI Agent、部署、测试基线或发布变化，都必须同步追加记录。

## 1. 文档目标

本档案用于回答四个长期问题：

1. 牛牛从哪里开始，为什么一步步演进成现在的形态。
2. 每个阶段具体开发了什么、解决了什么问题。
3. 每次关键改动发生在什么时间、对应什么提交、测试状态如何。
4. 当前还缺什么，以及后续新功能是在什么历史背景下加入的。

本档案与代码、结构化 Research Evidence 的关系：

- Git 代码和提交历史是工程事实的权威来源。
- 结构化实验、PIT、Decision、Playbook、Watch、交易证据是数值/研究事实的权威来源。
- 本文件负责“人类可读的开发史和变更说明”，不得用文字覆盖原始结构化证据。
## 2. 后续维护规则

从本文件建立之日起，每次开发完成后必须检查是否需要追加记录。以下变化必须记录：

- 新功能、新页面、新 CLI、新 MCP 工具、新后台服务。
- 已有功能的重要行为变化、权限变化、数据合同变化。
- AI Agent 角色、模型路由、Peer Review、记忆规则、工具权限变化。
- 研究语义变化，例如 PIT、候选全集、回测口径、Alpha 结论边界。
- 重要 Bug 修复，尤其是可能导致未来函数、数据污染、重复执行、错误成交或权限越界的问题。
- 数据源、数据更新链、部署方式、实时行情、跟踪 daemon、券商/Paper 接口变化。
- 全仓测试基线、关键验收结果、重要性能或兼容性变化。
- 阶段性计划调整、功能延期、删除、降级或替换。

每条记录至少应包含：

`日期时间 / 类型 / 模块 / 改动内容 / 改动原因 / 关键约束 / 测试证据 / Git提交 / 后续事项`

不要求记录临时 scratch、被 Git 忽略的原始网页/行情快照、一次性调试输出；但如果这些材料导致正式功能或研究结论变化，必须记录其产生的正式变化。

未来规则：**代码提交完成但本档案未同步更新时，该阶段不视为完整收尾。**

## 3. 历史产品快照（2026-09-15）

当前牛牛已经从“因子实验平台”演进为一个以**多来源交易知识 → Playbook → 验证 → Daily Decision → Review**为研究主循环的个人 A 股交易研究系统。

产品模块仍分层组织：

- **Trading Desk**：今日交易、主线市场、股票中心、Decision Frame、Strategy Intent、复盘。
- **AI Team**：Chief、Market Scanner、Skeptic、Quant Researcher 与按需 Peer Review；不采用多数票替代证据。
- **Trading Knowledge / Playbook Lab**：当前已有 ExpertSource、候选全集、Selection、Validation、前瞻冻结及 StrategySource 多来源模型；External Research Skill v3 在其上游固定外部Git字节、选择性策展原文/方法/言行结果，并通过Git授权只读Library供界面/Agent检索，不把第三方脚本接入交易核心。
- **Research Lab**：因子、理论、PIT、Campaign、Alpha Factory、Watch、统计验证、执行回测、数据归档。
- **Dev Studio / System**：P10 Dev Studio / Dynamic Agent Orchestrator 与 P11 System Health v1 均已完成；System Center 已统一服务/任务/数据/PIT/通知/Dev/日志的只读可观察性。
- **Mobile / Broker / Readiness**：P12 同源移动端、P13-A 只读 Broker/Shadow 与 P13-B0 RealTrade Readiness 均已完成；当前无具体券商实时通道，真实券商连接、认证与订单能力仍未启用。

知识存储采用双轨：Git/Markdown 保存人类可读规则、经验、架构和 Agent Operating Memory；结构化存储保存来源哈希、CandidateSet、MarketSnapshot、Decision、PIT、实验、成交和收益。

当前正式代码全仓基线：**1006 passed / 0 failed / 0 skipped**。
当前已完成：P1～P8、P8.5-A～E1、P8.6 StrategySource、P8.6-A/B/C External Research Skill Adapter + Git Archive/Curation + Read-only Library、P8.7 Daily Orchestrator（含 R2/R3、三源实时 MarketSnapshot Provider、个股问答ad-hoc只读报价与空候选 `COMPLETE_NO_TRADE`）、P8.8 长期 Paper 核心闭环、P9 Agent Scorecard v1、P10 Dev Studio / P11 System Health v1、P12 Mobile / Bot v1、P13-A Broker Read-only / Shadow v1、P13-B0 RealTrade Readiness v1，以及 Research Lab Approval-time Actual-byte Freeze、Research Session Grant、Watch Sequential Monitor、Strict PIT Evidence Archive/Coverage、PIT Universe Receipt v1、连续SecurityStatus v2工程合同和 Official MarketRules publication receipt v2 + 全局深度审计。2026-09-16 首轮当前工作空间前瞻 PREP 已以 `EXTREME_RISK / NO_TRADE` 正常留证；MarketRules 真实证据现有7个停牌 session，另有7个复牌日 exact 算术回顾性参考但未获得 Strict PIT 资格。郑希上游Git字节已归档、生成首个回顾性DRAFT策展包并接入精确snapshot只读检索，但未写StrategySource/Playbook且未完成Quant Validation。
外部下一阶段：P13-B1 Live Read-only Broker Adapter，等待明确券商通道；内部并行主线：持续真实前瞻每日运行，经宿主授权在未来09:15前同步取得首个真实PIT Universe与完整SecurityStatus snapshot，并继续寻找复牌日开盘前静态参数publication receipt，再推进历史行业与每日真实市值。

## 4. 第一阶段：统一量化研究平台形成（2026-09-10 ～ 2026-09-12）

### 2026-09-10 18:53｜初始研究平台导入

- 类型：平台基线
- Git：`56dfa48` `Initial import of Niuniu research platform with bilingual documentation`
- 形成 PyQt6 桌面、CLI、本地 Web、数据读取、因子、结构/事件、理论实验、统计研究、策略回测、归档复算等统一研究骨架。
- 已覆盖经典缠论、威克夫、Brooks、ICT/SMC、Alpha101/158 等明确规则化研究路径。
- 产品定位当时仍是“统一技术交易因子实验平台”，AI 和每日 Trading Desk 尚未成为主线。

### 2026-09-10 23:36｜客户端、科研验证、断点恢复增强

- Git：`c6cb2fd`
- 完善客户端交互、科研验证、任务恢复和中断续算。
- 强化“研究结果必须可复现、失败不能静默消失”的工程基础。

### 2026-09-11 08:55｜AI 研究助手正式接入

- Git：`ac12962`
- 新增可配置研究助手、提案审批与 Codex 对话。
- AI 可以理解研究需求、查询证据、提出研究计划，但不能自行越过宿主审批执行高风险研究。
- 这是牛牛从“纯量化工具”向“AI研究助手”转型的第一个关键节点。

### 2026-09-11 09:30｜证据化研究记忆

- Git：`49fa6de`
- 新增研究记忆与跨会话检索，强调记忆必须能回指真实实验/证据。
- 为后续 AI Team、Stock Dossier、长期 Watch 奠定跨会话上下文基础。
### 2026-09-11 10:34 ～ 18:45｜研究包、Baostock、长期跟踪体系

- `756847f`：固定研究包、复算与持久手动因子跟踪。
- `7c136b3`：接入 Baostock 数据、滞后估值因子和交易日历检查。
- `9814ac9`：增加有限预授权自动跟踪、同步与应用内提醒。
- `358dc76`：增加候选因子共同样本对照，完善跟踪恢复和通知。
- 这一阶段将“单次实验”推进为“可长期观察、可更新、可恢复”的研究工作流。

### 2026-09-11 20:31 ～ 23:55｜数据通道与持续更新闭环

- `c8e1dbb`：跟踪基准换版与进度索引。
- `1dd3923`：修复逐交易日覆盖检查和休市截止逻辑。
- `a84f8c8`：Baostock 跨批次固定更新通道与发布审计。
- `685751a`：有限自动下载与持续跟踪闭环。
- 数据更新开始具备“固定通道、版本、发布链、恢复和审计”语义，而不是简单覆盖文件。

### 2026-09-12 10:40 ～ 17:28｜受限 DSL、MCP、Alpha Factory

- `b01c312`：受限 DSL 候选与固定增量证据闭环；禁止任意 eval 和未来位移。
- `3301baa`：标准 MCP 与常驻跟踪部署；MCP 保持受控只读/提案边界，后台 daemon 复用正式任务队列。
- `6687c43`：主动 Research Agenda 与 Safe Alpha Factory；研究候选、固定测试族和观察池晋级均受宿主权限约束。
- 这一阶段使 AI 能“持续研究”，但仍不能自己把结果晋级为生产真理。

### 2026-09-12 19:21｜A股数据资格与 Strict PIT 阻断层

- Git：`e6502aa`
- 建立 `research_only / retrospective_reference / strict_pit / official_rule_covered` 等数据资格语义。
- bar vintage、复权信息、股票池、外部字段、中性化控制、逐日交易制度不足时严格 fail-closed。
- 该提交成为之后 Trading Desk 改造的技术基线；当时全仓基线记录为 **681 passed / 0 failed / 0 skipped**。
## 5. 第二阶段：从量化平台正式改造为 AI 交易助手（2026-09-12 ～ 2026-09-13）

### 2026-09-12 19:46｜AI Trading Desk 总计划冻结

- Git：`aff4949` `docs: 固定牛牛AI交易工作台改造总计划`
- 明确最终产品三层：Trading Desk / Research Lab / Dev Studio。
- 冻结 P1～P13 路线，不推倒原研究内核，而是在严谨研究证据之上增加每日交易产品层。
- 关键原则：策略意图、Paper Position、真实账户永不混写；AI 不得绕过批准、PIT 或执行权限。

### 2026-09-12 21:01｜P1 + P2：新导航与 Decision Ledger

- Git：`5a8159f`
- 新增八个一级业务入口：今日交易、主线市场、股票中心、持仓计划、复盘中心、AI团队、研究实验室、系统中心。
- 原 12 个研究页面保留并收纳到 Research Lab。
- Decision Ledger 成为一等对象：append-only、revision、幂等、checksum、证据引用、提交时间。
- 阶段全仓：**688 passed**。

### 2026-09-12 21:31｜P3：Stock Dossier 股票研究档案

- Git：`ac7baa6`
- 从“以实验为中心”改为支持“以股票为中心”的跨日聚合。
- 聚合 Decision、实验、Factor Watch、计划与后续 Outcome；可以从股票反向打开原始研究证据。
- 阶段全仓：**692 passed**。

### 2026-09-12 23:40｜P4：Theme Matrix 主线市场

- Git：`94d315f`
- 新增主题 × 交易日 × Decision Frame 的主线市场矩阵。
- 市场事实、Machine Rule、Quant Evidence、AI Thesis、Risk Review 分层保存。
- 缺失状态保持 `UNKNOWN`，禁止从 AI 文本或股票标签反推市场事实。
- 阶段全仓：**700 passed**。
### 2026-09-13 00:50｜P5：Decision Frame 时间合同

- Git：`a45ec8c`
- 正式引入 `PREP / AUCTION / R1 / R2 / R3 / D1 / D2 / D3_PLUS`。
- 保存真实 submitted_at、Frame Policy 版本和 `EARLY / ON_TIME / LATE / BACKFILL`。
- 历史补交不能伪装成原时点判断；跨轮 missing 和变化可比较。
- 阶段全仓：**710 passed**。

### 2026-09-13 01:27｜P6：Strategy Intent 状态机

- Git：`1c3b81f`
- 建立 `DISCOVERED → WATCH → READY → PLAN_OPEN → OPEN → ADD → HOLD → REDUCE → EXIT`。
- 增加 `INVALIDATED / REJECTED / EXPIRED` 旁路终态。
- 阻止非法跳级、历史插入、后续状态下回写旧动作。
- Strategy Intent 只表达策略意图，不冒充 Paper/真实成交。
- 阶段全仓：**720 passed**。

### 2026-09-13 01:58｜P7：今日交易驾驶舱

- Git：`c04d434`
- 默认首页开始面向“今天要处理什么”，而不是实验列表。
- 聚合 Strategy Intent、Theme Snapshot、AI Thesis、Risk Review、Agenda、Watch 与数据状态。
- 首页默认只读，不因打开页面自动调用模型、刷新 Watch 或创建研究任务。
- 阶段全仓：**724 passed**。

### 2026-09-13 02:57 ～ 04:01｜Git-first Agent Memory 与 P8 AI Team

- `5706f2a`：初始化 `agent_memory/`，确立 Git Markdown 为 Agent Operating Memory 权威源。
- `7a8ebd1`：完成 AI Team / Peer Review。
- 固定 Role 与模型解耦；Reviewer 第一轮互盲，第二轮仅 Chief 综合，最多两轮。
- Reviewer 只拥有只读证据工具；模型只能创建 pending 复核请求，真正发送/执行仍需宿主许可。
- 正式 Agent 启动时要求 Agent Memory 对应 Git 状态可审计。
- 阶段全仓：**736 passed**。
## 6. 第三阶段：Expert Playbook Lab 与高手玩法研究（2026-09-13 ～ 2026-09-14）

### 2026-09-13 04:06 ～ 08:46｜P8.5 规划与基础框架

- `6a0e971`：增加 Playbook Lab 与动态 Agent 编排计划，后续优先级调整为 P8.5 → P9 → P10。
- `d90649c`：建立 Expert Playbook Lab 与“10选2”验证框架。
- 正式对象：`ExpertSource / PlaybookDefinition / PlaybookCase / CandidateSet / SelectionDecision / PlaybookValidation`。
- 核心变化：不再只研究“高手买了谁”，必须保存当时全部候选、没买的股票、失败样本和选择差异。
- 正式 HOLDOUT/WALK_FORWARD 要求 FROZEN、VERIFIED、FULL、STRICT_PIT、实时 SYSTEM_PREDICTION 和执行审计。
- P8.5-A 完成时全仓：**750 passed**。

### 2026-09-13 08:52 ～ 12:02｜期末50分真实来源与候选全集

- `83d3b5e`：核验期末50分本人主帖、公开交割讨论和来源完整性限制。
- 用户随后提供公开 KDocs 交割表成交副本；原始材料只保存在 Git 忽略的 `source_raw/`，Git 保存哈希和审计摘要。
- `d1ea2e6`：重建首批完整候选池。
- 7/1 重建 18 只 `FULL + RETROSPECTIVE_REFERENCE` 二板候选，真实选择浙江东日。
- 7/3 重建 16 只候选，真实选择宜宾纸业。
- 加入精确涨停价、真实交易日、停牌跳过、S股/ST特殊价格限制，禁止用“涨幅≥9.7%”近似涨停。
- 本阶段收尾全仓：**756 passed**。

### 2026-09-13 14:16｜Selection 外推与防历史回填

- Git：`8e06f90`
- 7/2 康欣新材建立 19选1失败样本；7/13立方制药作为首个未参与发现的回放样本。
- selection-hypothesis-v1 在 7/13 回放错误选择贵绳股份，真实选择立方；0命中被永久保存，不允许事后抹掉。
- 建立 v2 DRAFT：市场节点/题材生命周期 → 可成交性 → 主动拉升确认 → 相对强度。
- SYSTEM_PREDICTION 增加 wall-clock 近实时约束；历史回放只能用 HUMAN_RECONSTRUCTION。
- 全仓：**758 passed / 0 failed / 0 skipped**。
### 2026-09-13 14:42 ～ 15:04｜高位子玩法、未见样本与执行访问边

- `5274628`：固化空间龙首次可交易分歧、同日重入、高低切、旧龙二波修复等高位研究分支。
- 7/1～7/24 的“唯一最高板”机会同时保存正负样本，证明“见最高板就买”不是充分条件。
- `f8c7036`：扩展 8 月/9 月未见样本，并正式拆分 `Selection Alpha` 与 `Execution Access`。
- 万向德农、竞业达暴露隔夜排板/通道依赖；普通账户回测不能默认一字板可成交。
- 8/7 百花医药暴露原 Meta-Playbook 覆盖缺口，增加“中位题材核心加速”研究方向。
- 比赛页面 8/20～8/27 报单展示缺口被记录为 source integrity caveat，不能把可见收益曲线当完整账户收益。

### 2026-09-13 23:27｜华西成功 / 正裕失败正反例与 v3

- Git：`e9a8b51`
- 华西股份：8/13买入、8/14卖出+9.94%，华安武汉百步亭席位金额与整股数量交叉验证；候选全集因制度差异保持 PARTIAL。
- 正裕工业：8/17完整二板10只，8/18一字3板买入，8/19次日-10%割肉；成为 `QUEUE_DEPENDENT` 的明确失败样本。
- 结论：高速通道只改变“能不能成交”，不保证正期望收益。
- 新建 `meta-playbook-hypothesis-v3`：**市场节点 → 目标身位 → 身位内相对选择 → 执行访问**。
- 将 **2026-09-13** 固定为 v3 research cutoff；之后的新结果只能评估 v3，不能反过来改 v3 再宣称样本外成功。

### 2026-09-13 23:53｜桂林强样本与龙版证据边界

- Git：`e822e60`
- 桂林旅游：9/9四只3板全集，9/10竞价唯一涨停；账户截图、龙虎榜买卖和候选竞价形成强交叉 `OBSERVED_EXPERT`。
- 龙版传媒：9/4 两只4板候选中历史回放选择龙版，但三日龙虎榜无法确认精确买入日，因此只写 `HUMAN_RECONSTRUCTION`。
- 继续强化“证据够多少就说多少”，不因为结果漂亮而升级证据等级。
### 2026-09-14 00:01｜真正前瞻验证 PREP 启动

- Git：`16303a0`
- 9/14 尚未开盘时，首次真实冻结 PREP 快照。
- 市场节点：退潮 / HIGH_RISK；目标观察身位：2→3。
- 候选全集提前冻结为：超声电子、九鼎新材、中新赛克、凯盛新能。
- PREP 阶段不提前选具体股票，避免在竞价数据不存在时“预测”答案。
- 该提交标志 P8.5 从历史研究正式进入“先预测、后揭晓”的前瞻阶段。

### 2026-09-14 09:39｜Playbook 前瞻冻结执行器

- Git：`2b313ea` `feat: 增加Playbook前瞻冻结执行器`
- 新增命令：`niuniu-playbook-forward`。
- PREP / AUCTION / R1 各自有数据就绪时间闸门；09:25 前不能写 AUCTION，09:35 前不能写 R1。
- 快照超过10分钟不能冒充实时预测；同一 Frame 一旦冻结，不能用不同答案覆盖。
- 相同 payload 可幂等重试，不重复制造 Case/CandidateSet/Prediction。
- 新增5个前瞻闸门测试，全仓最终：**763 passed / 0 failed / 0 skipped**。

### 2026-09-14 09:44｜首条 PREP → AUCTION → R1 完整前瞻链

- Git：`55062c8` `research: 冻结9月14日AUCTION与R1前瞻`
- 09:25竞价快照：超声电子 +1.12%、九鼎新材 -5.23%、中新赛克 +10%、凯盛新能 +6.21%。
- AUCTION 冻结结论：`NO_AUCTION_ENTRY`，不把“竞价涨停”直接等同于买入。
- 09:31～09:35：超声电子从竞价+1.12%主动拉至约+6.13%；中新赛克持续一字涨停但为 `QUEUE_DEPENDENT`；凯盛新能高开回落；九鼎新材仍弱。
- R1 在真实时间冻结 `SYSTEM_PREDICTION`：**选择超声电子**。
- 当前尚未取得同日专家真实 `OBSERVED_EXPERT` 标签，因此该预测不能提前宣称命中或 Alpha。
## 7. 当前功能地图

### 7.1 Trading Desk

已完成：八大业务导航、今日交易驾驶舱、Decision Ledger、Stock Dossier、Theme Matrix、Decision Frame、Strategy Intent、跨轮复盘与证据跳转。

仍需加强：三源公开网页实时行情已可支撑当前研发/自用，但后续仍可用 QMT/XtQuant/券商级 feed 升级主源；长期 Paper 继续积累真实前瞻样本。

### 7.2 AI 与 Agent

已完成：AI Research Chat、提案审批、AI Team、Peer Review、Git-first Agent Memory、标准 MCP、长期跟踪与受限自动化。

已完成：P9 Agent Scorecard v1、P10 Dev Studio + Dynamic Agent Orchestrator v1、P11 System Health v1、P12 Mobile / Bot v1、P13-A Broker Read-only / Shadow v1 与 P13-B0 RealTrade Readiness v1。下一正式阶段为 P13-B1 Live Read-only Broker Adapter；等待具体券商通道。

### 7.3 Research Lab

已完成：数据/PIT、Factor、理论、结构事件、组合评分、Holdout、Walk-forward、Bootstrap、多重检验、独立成交回测、Campaign、Alpha Factory、Watch、复算归档、Approval-time Actual-byte Freeze 与 Research Session Grant。

仍需加强：真实官方 Strict PIT 历史资料 coverage；Evidence Archive v1 与 Watch 序贯/在线衰减统计 v1 已完成。

### 7.4 Trading Knowledge / Playbook Lab

已完成：ExpertSource 试点、来源归档、候选全集、selected/unselected、规则版本、历史回放、前瞻冻结、防回填、Selection/Execution Access 分离、PREP/AUCTION/R1 Scanner 与 DailyMarket 增量接力。

当前架构已推进到 P13-B0：StrategySource、Daily Orchestrator、Prediction→Decision→动态 Paper→跨日复盘、Agent Scorecard、Dev Studio、System Health、同源 Mobile/Bot、只读 Broker Shadow 与 RealTrade fail-closed Readiness 均已落地；当前没有可用的具体券商实时通道。

## 8. 尚未完成的正式阶段

- **P8.8 运行验证（并行）**：核心长期 Paper 闭环已实现，但仍需积累足够真实前瞻运行天数来评价稳定性和绩效。
- **P13-B1 Live Read-only Broker Adapter**：等待明确可用的具体券商实时只读通道；不默认包含订单权限。
- **P13-B2/B3**：认证/密钥、实时 Shadow、kill switch、风险限额、逐单确认、订单 Gateway 和最终真实订单继续分别评审。

## 9. 当前推荐的后续主线

1. 出现具体券商通道后推进 P13-B1，只做实时只读 Adapter；不把 Paper/Mobile/Broker Snapshot/Shadow MATCH/完整 policy 自动外推为订单权限。
2. 无 B1 通道期间，R2/R3 Orchestrator、三源实时 MarketSnapshot、approval-time actual-byte freeze、Research Session Grant、Watch Sequential Monitor 与 Strict PIT Evidence Archive 已补齐；下一内部优先级是实际归档官方历史资料、量化 receipt coverage，同时继续积累真实前瞻 Paper 样本。

## 10. 关键测试基线演进

| 日期 | 阶段 | 全仓结果 |
|---|---|---:|
| 2026-09-12 | Trading Desk 改造基线 / Strict PIT | 681 passed |
| 2026-09-12 | P1+P2 导航 + Decision Ledger | 688 passed |
| 2026-09-12 | P3 Stock Dossier | 692 passed |
| 2026-09-12 | P4 Theme Matrix | 700 passed |
| 2026-09-13 | P5 Decision Frame | 710 passed |
| 2026-09-13 | P6 Strategy Intent | 720 passed |
| 2026-09-13 | P7 Trading Cockpit | 724 passed |
| 2026-09-13 | P8 AI Team / Peer Review | 736 passed |
| 2026-09-13 | P8.5-A Playbook Lab 基础框架 | 750 passed |
| 2026-09-13 | P8.5-B 首批完整候选池 | 756 passed |
| 2026-09-13 | Selection 外推 / 防回填 | 758 passed |
| 2026-09-14 | 前瞻冻结执行器 | **763 passed / 0 failed / 0 skipped** |
| 2026-09-14 | P8.5-D1 MarketSnapshot / Daily Scanner | **769 passed / 0 failed / 0 skipped** |
| 2026-09-14 | P8.5-D2 PREP 全市场扫描 | **777 passed / 0 failed / 0 skipped** |
| 2026-09-14 | P8.5-E1 DailyMarket 增量 / PREP Overlay | **784 passed / 0 failed / 0 skipped** |
| 2026-09-14 | P8.6 StrategySource 通用来源层 | **793 passed / 0 failed / 0 skipped** |
| 2026-09-14 | P8.7 Daily Orchestrator v1 | **805 passed / 0 failed / 0 skipped** |
| 2026-09-14 | P8.8-A/B Decision Bridge + PaperPlan | **821 passed / 0 failed / 0 skipped** |
| 2026-09-14 | P8.8-C Dynamic Paper / Fill Intent / Review / Rebalance | **842 passed / 0 failed / 0 skipped** |
| 2026-09-14 | P9 Agent Scorecard v1 | **848 passed / 0 failed / 0 skipped** |
| 2026-09-15 | P10 Dev Studio / Dynamic Agent Orchestrator v1 | **862 passed / 0 failed / 0 skipped** |
| 2026-09-15 | P11 System Health v1 | **876 passed / 0 failed / 0 skipped** |
| 2026-09-15 | P12 Mobile / Bot v1 | **882 passed / 0 failed / 0 skipped** |
| 2026-09-15 | P13-A Broker Read-only / Shadow v1 | **889 passed / 0 failed / 0 skipped** |
| 2026-09-15 | P13-B0 RealTrade Readiness v1 | **897 passed / 0 failed / 0 skipped** |
| 2026-09-15 | P8.7 v2 R2/R3 + MarketSnapshot Provider | **905 passed / 0 failed / 0 skipped** |
| 2026-09-15 | Approval-time Actual-byte Freeze v1 | **912 passed / 0 failed / 0 skipped** |
| 2026-09-15 | Research Session Grant v1 | **925 passed / 0 failed / 0 skipped** |
| 2026-09-15 | 三源实时 MarketSnapshot Provider v1 | **935 passed / 0 failed / 0 skipped** |
| 2026-09-15 | Watch Sequential Monitor v1 | **945 passed / 0 failed / 0 skipped** |
| 2026-09-15 | Strict PIT Evidence Archive v1 | **950 passed / 0 failed / 0 skipped** |
| 2026-09-15 | Strict PIT Coverage v1 | **956 passed / 0 failed / 0 skipped** |
| 2026-09-15 | Strict PIT SecurityStatus v1 | **961 passed / 0 failed / 0 skipped** |
| 2026-09-15 | 首轮 Daily Orchestrator 前瞻 NO_TRADE / 空候选终态 | **962 passed / 0 failed / 0 skipped** |
| 2026-09-15 | Official MarketRules Publication Receipt v2 / 首批7个停牌 session | **964 passed / 0 failed / 0 skipped** |
| 2026-09-15 | Official MarketRules v2 全局审计 / System Health 接线 | **965 passed / 0 failed / 0 skipped** |
| 2026-09-16 | 复牌日 Exact 价格边界回顾性参考归档 / 审计 | **967 passed / 0 failed / 0 skipped** |
| 2026-09-16 | External Research Skill Adapter / 郑希 SOURCE_REQUIRED 脚手架 | **971 passed / 0 failed / 0 skipped** |
| 2026-09-16 | External Research Skill Git Archive / 郑希回顾性策展包 | **976 passed / 0 failed / 0 skipped** |
| 2026-09-16 | Research Skill Library / Agent只读检索 | **982 passed / 0 failed / 0 skipped** |
| 2026-09-16 | PIT Universe Receipt v1 / Qualification-PREP-Orchestrator接线 | **990 passed / 0 failed / 0 skipped** |
| 2026-09-16 | 连续 SecurityStatus Coverage v2 / silver-PREP-Coverage-Health接线 | **1000 passed / 0 failed / 0 skipped** |
| 2026-09-16 | 个股问答自动实时行情 v1 / 宿主临时报价注入 | **1006 passed / 0 failed / 0 skipped** |

说明：本表只记录仓库文档中已有明确证据的基线，不补猜未记录阶段的测试数量。

## 11. 持续变更日志

从 2026-09-14 起，本节按实际发生顺序持续追加。历史大阶段见前述章节；这里用于未来日常变更。

### 记录模板

```markdown
### YYYY-MM-DD HH:MM｜[类型] 简短标题
- 模块：
- Git：`<commit>` `<subject>`
- 改动内容：
- 改动原因：
- 关键约束/兼容性：
- 测试/验收：
- 后续事项：
```

### 2026-09-14｜建立本开发历程与功能变更总档案

- 模块：工程治理 / Agent Memory
- 改动内容：首次把 2026-09-10 起的研究平台、AI研究助手、Trading Desk、AI Team、Playbook Lab 与前瞻验证过程统一整理为长期总档案。
- 改动原因：避免功能越来越多后只能依赖聊天记录或零散验收文档恢复历史。
- 新规则：以后每次有意义的新改动必须同步追加本文件；未更新开发史的功能改动不视为完整收尾。
- 后续事项：由 `agent_memory/rules/development_history.md` 对后续 Agent 强制提示该维护要求。
- 测试/验收：本次仅新增文档与 Agent 维护规则，不修改生产代码；`git diff --check` 通过。
- Git：本条记录随本总档案首次提交一并发布，具体 SHA 以该提交的 Git 历史为准。

### 2026-09-14 12:15｜[功能] P8.5-D1 MarketSnapshot 与 Daily Playbook Scanner

- 模块：实时市场证据 / Expert Playbook / Trading Cockpit / AI只读工具
- Git：本条与功能代码同一提交发布，提交标题 `feat: 增加MarketSnapshot与Daily Playbook Scanner`；SHA 以该提交 Git 历史为准。
- 改动内容：新增 append-only `MarketSnapshotStore`，把竞价/R1 等当时行情正式冻结为可哈希、可审计对象；新增 `DailyPlaybookScanner`，在已冻结 CandidateSet 内做 AUCTION/R1 确定性排序与选择。
- 改动原因：9/14 第一条真实前瞻实验已经证明手工脚本可跑，但事实层仍是临时文件；需要把“抓到什么行情、何时抓到、是否完整、能否称实时”升级为产品合同。
- 关键约束：未来时间拒绝；超过近实时窗口只能 BACKFILL；候选缺失 fail-closed；QUEUE_DEPENDENT 不冒充普通账户可成交；Scanner 默认只读，显式 `--freeze` 才能写 SYSTEM_PREDICTION。
- 产品接入：新增 `niuniu-market-snapshot`、`niuniu-daily-playbook-scan`；Trading Cockpit、AI Research、Reviewer、标准 MCP 均可只读查看正式快照。
- 测试/验收：9/14真实数据 BACKFILL 重放仍选择超声电子；新增6项核心测试；最终全仓 **769 tests / 0 failed / 0 skipped**；editable install 后两个新 CLI 已实际可运行。
- 后续事项：P8.5-D2 自动化 PREP 全市场扫描、市场节点→目标身位路由和完整 CandidateSet 生成；official-rule 不足时保持 PARTIAL/UNKNOWN。

### 2026-09-14 15:20｜[功能] P8.5-D2 PREP全市场扫描与市场节点路由

- 模块：PREP全市场扫描 / Market Node Router / 数据资格 / Playbook前瞻链。
- Git：本条与功能代码同一提交发布，提交标题 `feat: 增加PREP全市场扫描与节点路由`；SHA 以该提交 Git 历史为准。
- 改动内容：新增 `prep_scanner.py` 与 `niuniu-prep-playbook-scan`，从全市场日线读取、涨跌停/连板高度、市场宽度与最高板事实，生成版本化市场节点路由和目标身位 CandidateSet；可进一步保存 PREP MarketSnapshot 并接入既有 forward freeze。
- 改动原因：D1 已能对冻结候选做 AUCTION/R1 扫描，但 PREP 候选仍依赖人工；D2 将“全市场 → 市场节点 → 目标身位 → 候选集”产品化。
- 关键约束：Router v1 明确标记 `host_engineering_policy_not_expert_rule`，不是期末50分已验证规则；其余节点证据不足时返回 UNKNOWN，不强行每日推荐。
- 数据资格：逐日 MarketRules 只有同时满足无缺口、官方交易所来源、本地哈希 receipt 以及 PIT Universe 资格时才能升级严格口径；旧 MQC 自动降级为 `PARTIAL + RETROSPECTIVE_REFERENCE`。
- 数据新鲜度：新增 Parquet 元数据 fail-fast；若请求交易日晚于本地最新日线，返回 `DATA_NOT_UPDATED` 与实际最新日期。
- 真实验收：2026-09-04 全市场 5215 只完整扫描约17.7秒；本地数据请求 2026-09-11 时约6.3秒确认最新仅到2026-09-04并阻断。
- 测试/验收：D2 新增8项测试；D1+D2+Playbook 联合回归 32/32；完整仓库 **777 tests / 0 failed / 0 skipped**。
- 后续事项：建设每日全市场数据自动更新链，并把数据更新成功事件接到 PREP 自动运行，再衔接 AUCTION/R1 定时扫描。

### 2026-09-14 16:45｜[功能] P8.5-E1 每日全市场增量归档与 PREP Overlay

- 模块：市场数据更新 / PREP Scanner / Expert Playbook 前瞻基础设施。
- Git：本条与功能代码同一提交发布，提交标题 `feat: 增加每日全市场增量归档与PREP接力`；SHA 以该提交 Git 历史为准。
- 改动内容：新增 append-only `DailyMarketArchive`，按交易日保存 Baostock 全A股日快照的原始响应、规范化 Parquet、manifest 与 SHA256；PREP Scanner 支持“旧 MQC 历史湖 + accepted DailyMarket 日增量”叠加，不再要求每天重写 5215 个单股历史文件。
- 改动原因：D2 已发现当前 MQC 全市场湖会出现数据截止日落后；每日自动 PREP 需要轻量、可审计、可修订的最近交易日数据层。
- 关键约束：同内容幂等；历史修订进入 revision review，宿主显式确认才切换；重叠数据冲突 fail-closed；`preclose/tradestatus/isST` 可补市场事实，但 PIT Universe 与官方逐日 MarketRules 仍独立审核，不能因此升级 Strict PIT。
- 产品接入：新增 `niuniu-daily-market`；`capture` 是唯一联网动作，查询默认只读；`niuniu-prep-playbook-scan` 自动消费 accepted 日增量。
- 测试/验收：DailyMarket + PREP 联合专项 **15/15 passed**；完整仓库 **784 tests / 0 failed / 0 skipped**；editable install 与 CLI smoke 通过。
- 已知限制：本次会话真实 Baostock provider 请求未成功返回，网络可用性仍为运行期依赖；SDK 函数/字段合同来自本机安装包源码及 demo，联网路径由 fixture 测试覆盖。
- 后续事项：另起阶段实现受控每日编排（收盘 capture → 数据就绪 → PREP → 09:25 AUCTION → 09:35 R1）。
### 2026-09-14 17:35｜[架构] Trading Knowledge / StrategySource 架构 v2

- 模块：项目定位 / Trading Knowledge / Playbook / 开发路线。
- Git：本条与 README、项目总体架构和总开发计划同一文档提交发布；SHA 以 Git 历史为准。
- 改动内容：将“高手玩法/期末50分试点”上收为通用 `StrategySource → Playbook → Validation → Daily Decision → Review` 架构；期末50分明确降为首个 `TRADER` 类型来源样本。
- 新来源模型：目标支持 TRADER / USER_EXPERIENCE / PUBLIC_METHOD / HISTORICAL_CASE / STATISTICAL_DISCOVERY / SYSTEM_REVIEW；来源与 Playbook 为多对多。
- 兼容边界：当前 `ExpertSource` 不破坏性重命名，先兼容映射为 TRADER；结构化历史 ID、Case、Validation 和来源哈希必须保持可追溯。
- 知识边界：Git Markdown 与 Structured Evidence 双轨继续保持；多 Agent 一致不等于市场证据。
- 路线调整：P8.6 StrategySource → P8.7 Daily Orchestrator → P8.8 Playbook-to-Paper → P9 Scorecard → P10 Dynamic Agent。
- 测试/验收：本次仅改架构/计划/说明文档，不修改生产代码；沿用最近完整生产回归 **784/0/0**，发布前执行文档 diff/sensitive 检查。


### 2026-09-14 18:30｜[功能] P8.6 StrategySource 通用来源层

- 模块：Trading Knowledge / Playbook Lab / AI只读工具 / PyQt Research Lab。
- Git：本条与功能代码同一提交发布，提交标题 `feat: 增加StrategySource通用交易知识来源`；SHA 以该提交 Git 历史为准。
- 改动内容：新增六类 `StrategySource` 与 `PlaybookSourceLink` 多对多关系；旧 `ExpertSource` 无损投影为 `TRADER`，统一查询可同时看到旧高手来源与 USER_EXPERIENCE / PUBLIC_METHOD / HISTORICAL_CASE / STATISTICAL_DISCOVERY / SYSTEM_REVIEW。
- 兼容策略：PlaybookStore schema v2 增量增加新表；旧 v1 库只读无需迁移，首次写新对象时创建新表。真实旧库副本迁移后，42 Source / 17 Definition / 36 Case / 26 CandidateSet / 37 Selection / 2 Validation 的 payload+checksum 指纹全部不变。
- 关键约束：P8.6 的新来源关系只是知识证据层；正式 FROZEN / HOLDOUT / WALK_FORWARD 仍使用旧 `definition.source_ids` + VERIFIED ExpertSource 合同，不能通过新增 StrategySource 绕过正式验证。
- 产品接入：Playbook Lab 改为“交易知识 / Playbook Lab”，桌面宿主可导入 StrategySource/关系；AI Research、MCP、Peer Reviewer 只能只读查询统一来源与关系，无创建/链接工具。
- 测试/验收：StrategySource 核心 7/7、产品专项 13/13、相关联合 41/41；完整仓库 **793 tests / 0 failed / 0 skipped**。
- 后续事项：P8.7 Daily Orchestrator，将 DailyMarket → PREP → AUCTION → R1/R2/R3 串成受控、幂等、可恢复的每日运行链。


### 2026-09-14 18:55｜[功能] P8.7 Daily Orchestrator v1

- 模块：DailyMarket / PREP / MarketSnapshot / Daily Scanner / Forward Freeze / 宿主调度。
- Git：本条与功能代码同一提交发布，提交标题 `feat: 增加Daily Playbook受控编排器`；SHA 以该提交 Git 历史为准。
- 改动内容：新增持久 `DailyPlaybookOrchestrator` 与 `niuniu-daily-orchestrator`。宿主按交易日初始化计划后，可 `--tick` 单步或 `--run` 轮询；状态使用 checksum + 文件锁保存，重启可继续。
- 数据阶段：默认绝不联网；显式 `allow_daily_market_capture` 后才允许在上一交易日18:30后抓 DailyMarket。失败15分钟冷却、最多8次；未确认 revision_review 阻断，人工接受后可恢复。
- PREP：复用全市场 PrepScanner，预留 as_of/scan/snapshot request 后再写副作用；中断后重试复用同一 MarketSnapshot 与 Forward payload，不重复 Case/Selection。
- AUCTION/R1：只消费正式 `LIVE_NEAR_REALTIME` MarketSnapshot。AUCTION只接受09:25–09:30快照；R1第一窗口只接受09:35–09:40。错过窗口写 MISSED，不历史补 SYSTEM_PREDICTION；AUCTION预测错过但当时实时竞价事实存在时，R1仍可继续。
- Fail-closed：当前自动 PREP 在缺 PIT Universe/官方逐日规则时保持 PARTIAL，因此后续 R1 可以正常冻结但必须 NO_TRADE；编排器不会为了“自动选股”突破数据资格。
- 权限：AI Research/MCP 没有 init/tick/run 工具；这是宿主编排器。真实工作区验收前后没有创建 `_daily_orchestrator` 状态，PlaybookStore 原计数保持 42/17/36/26/37/2。
- 测试/验收：P8.7 自身12/12；DailyMarket+Orchestrator 16/16；Forward/Scanner联合36/36；editable install 与 CLI help 通过；完整仓库 **805 tests / 0 failed / 0 skipped**。
- 已知边界：v1 仅 PREP/AUCTION/R1；R2/R3 仍 unsupported。AUCTION/R1 的正式实时 MarketSnapshot provider 尚未产品化，Orchestrator 不使用临时网页抓取替代。
- 后续事项：P8.8 将已有前瞻预测接入 Decision Ledger → Strategy Intent → Paper/Execution → D1/D2/D3+ 复盘。


### 2026-09-14 20:30｜[功能] P8.8-A/B Playbook → Trading Desk → PaperPlan

- 模块：SYSTEM_PREDICTION / Decision Ledger / Strategy Intent / PaperPlan / Trading Cockpit。
- Git：本条与功能代码同一提交发布，提交标题以最终 Git 历史为准。
- P8.8-A：新增 `PlaybookDecisionBridge` 与 `niuniu-playbook-decision-bridge`；只接受真实 SYSTEM_PREDICTION，首次选择最多 WATCH，已有 DISCOVERED→WATCH，READY 保持，NO_TRADE 只留 receipt；人工同 Frame Decision 和 PLAN_OPEN/OPEN/HOLD 等状态不自动覆盖。
- P8.8-A 与 Orchestrator：新增显式 `bridge_to_trading_desk` 计划开关，默认 false，旧 P8.7 行为不变。
- P8.8-B：新增 `PlaybookPaperPlanService` 与 `niuniu-playbook-paper-plan`。只有当前 PLAN_OPEN + 宿主显式确认才能创建/执行；target_weights 必须精确覆盖 Selection selected_symbols；完成 bars + dated MarketRules 后才调用现有 PaperAccount。
- 执行边界：模拟成交 receipt 保存 account revision / order IDs / fills / summary，但**不会自动把 Strategy Intent 从 PLAN_OPEN 改成 OPEN**。
- 恢复：执行 reservation 冻结成交前 order/fill 基线；即使 PaperAccount 已提交成交、PaperPlan receipt 写盘前崩溃，重启仍能恢复原 fills/orders。
- 固定 universe：现有 PaperAccount 不允许历史 universe 被改写；复用账户 universe 不一致时 fail-closed。动态跨日 universe 留给 P8.8-C。
- 产品接入：Trading Cockpit 只读显示 PaperPlan 状态、账户、Universe、Selection Frame、revision 和本次成交数；打开首页无执行副作用。
- 测试/验收：P8.8 联合 Decision/Intent/Paper/Orchestrator/Cockpit **40/40 passed**；完整仓库 **821 tests / 0 failed / 0 skipped**；两个新 CLI editable install / help 烟测通过。
- 后续事项：P8.8-C 动态 universe 长期 Paper、fill→Intent 严格状态合同、D1/D2/D3+ 自动复盘；随后再进入 P9 Agent Scorecard。
### 2026-09-14 22:05｜[功能] P8.8-C 长期动态 Paper 与跨日复盘闭环

- 模块：Dynamic Paper / PaperPlan / Strategy Intent / Rebalance / D1-D3+ Review / 生命周期统计。
- Git：本条与功能代码同一提交发布，提交标题 `feat: 完成长周期Paper与复盘闭环`；SHA 以该提交 Git 历史为准。
- 改动内容：新增独立 `DynamicPaperAccount`，允许跨交易日动态增加证券，同时将新证券在旧 target 中确定性补0，并要求历史 NAV/fill/order 前缀完全不变；旧固定-universe `PaperAccount` 原合同不修改。
- 成交状态：真实 Paper buy fill 经宿主显式确认后才允许 PLAN_OPEN→OPEN；无成交保持 PLAN_OPEN；人工已推进/修订状态时人工状态优先；Decision 已写但 receipt 丢失的崩溃场景可恢复。
- 持仓调整：新增 `PaperRebalancePlan`，ADD/REDUCE/EXIT/INVALIDATED 只能作用于已有动态账户证券，不能借再平衡新增股票；ADD/REDUCE 实际成交后回 HOLD，EXIT 清仓后保留 EXIT 并记录完成回执。
- 跨日复盘：新增 D1/D2/D3+ `PaperOutcomeReview` 与 `auto_all`，只读取复盘日及以前的 bars/fills/nav；未来 D2/D3 数据到达后不能改变已冻结 D1 review_hash；复盘不自动做新的 HOLD/REDUCE/EXIT 判断。
- 长期统计：新增只读生命周期汇总，分开统计 Prediction、NO_TRADE、PaperPlan、成交/未成交、rejection reason、费用、滑点、review 和动态账户收益；打开 Cockpit/统计不会产生交易副作用。
- 权限：新增宿主 CLI，AI/MCP 不获得 Paper 创建、执行、再平衡或 Intent 写权限；真实券商仍属于 P13。
- 测试/验收：P8.8-C 联合链路 52/52 通过；动态账户/再平衡/复盘/权限专项继续全绿；最终完整仓库 **842 tests / 0 failed / 0 skipped**，耗时 292.278 秒。
- 后续事项：进入 P9 Agent Scorecard；并行积累真实前瞻 Paper 样本，补 P8.7 R2/R3 与正式实时 MarketSnapshot provider。

### 2026-09-14 23:20｜[功能] P9 Agent Scorecard v1

- 模块：AI Team / Decision Ledger / Peer Review / Playbook / Paper Lifecycle / Scorecard。
- Git：本条与功能代码同一提交发布，提交标题 `feat: 增加按任务类型Agent Scorecard`；SHA 以该提交 Git 历史为准。
- 改动内容：新增只读 `AgentScorecardService`、`niuniu-agent-scorecard` 和 AI Team Scorecard 页面；按 Decision、独立 Peer Review、Chief Synthesis 三类任务分别展示指标，不生成跨任务模型总分。
- Decision 指标：ON_TIME/off-window、证据链接、model/prompt identity、风险记录、计划完整性、跨日 follow-up 与 revision；字段齐全不等同于判断正确。
- Peer Review 指标：completion/failure、tool use、显式 evidence、model identity；Chief 单独记录 reviewer input completion 与 synthesis completion，不以多数票作为正确性。
- System baseline：Playbook Prediction 单独展示 FULL/STRICT_PIT/NO_TRADE；只有同一 CandidateSet 恰有唯一 OBSERVED_EXPERT 标签时才计算 Exact/Precision/Recall，并显式记录 false positive / false negative；Paper Lifecycle 仅为系统运行基线，不归因给某个 Agent。
- 样本纪律：少于3个样本标记 INSUFFICIENT_SAMPLES；真实工作区当前 Agent Decision/Peer Review 为0样本，因此保持 NO_SAMPLES。Playbook 有3条 SYSTEM_PREDICTION 但0条 observed label，匹配率保持 None。
- 约束边界：宿主拦截但未持久化的违规尝试不可观察，Scorecard 不臆造 violation 次数；证据正确性、Alpha、盈利不自动评分。
- 防迎合：AI Research 可只读查询 Scorecard，但第一轮 Reviewer 的 SAFE_TOOLS 明确排除 Scorecard。
- 真实烟测：Scorecard 运行前后 artifacts 文件数 77006→77006，无写入副作用；AI 工具响应约7.7KB，未触发结果截断。
- 测试/验收：P9/AI Team/Playbook 专项 **21/21 passed**；editable install + CLI 真实运行通过；最终全仓 **848 tests / 0 failed / 0 skipped**，耗时 291.473 秒。
- 后续事项：进入 P10 Dev Studio + Dynamic Agent Orchestrator；并行继续真实前瞻 Paper 样本、R2/R3 Orchestrator、正式实时 MarketSnapshot provider 与 Strict PIT 数据补齐。


### 2026-09-15 01:10｜[功能] P10 Dev Studio + Dynamic Agent Orchestrator v1

- 模块：DevTask / isolated worktree / Main Developer / Dynamic Subagents / Tester / Reviewer / Human Merge。
- 改动内容：新增 P10 Dev Studio 核心、role-scoped tools、Codex runtime、宿主 CLI 和桌面“开发工作台”。
- 权限模型：Main Agent 无 shell/直接写/commit/push/merge；EXPLORER/TESTER/REVIEWER 只读；IMPLEMENTER 只能在不可变 path-scoped lease 内写。动态深度固定1，并行上限3。
- 工作区：每个 DevTask 使用仓库外 detached worktree，冻结 base SHA/branch；symlink、path escape、`.git`、越出 allowed_paths/lease 均 fail-closed。
- 验收：frozen test argv + host实际输出 + Reviewer PASS 均绑定 final worktree fingerprint；diff变化后旧测试/Review 自动失效。Main Acceptance 重新核实际 diff，不相信模型自报 changed_files。
- 发布边界：Human Merge 必须显式确认，main branch/base SHA 变化会阻断；merge 只创建本地 commit，不自动 push。Research Agent 无 Dev Studio 写/merge 工具。
- 产品接入：新增 `niuniu-dev-studio` 和顶级“开发工作台”。
- 测试/验收：P10专项14/14、Trading Desk导航2/2、CLI install/help通过；完整仓库 **862 tests / 0 failed / 0 skipped**，298.180秒。
- 后续事项：进入 P11 System Health；并行继续真实前瞻 Paper 样本、正式实时 MarketSnapshot provider、R2/R3 Orchestrator 与 Strict PIT 数据补齐。

### 2026-09-15 07:35｜[功能] P11 System Health v1

- 模块：System Center / JobQueue / Tracking / MCP / Market Data / PIT / Paper / Dev Studio / Notifications。
- 改动内容：新增只读 `SystemHealthService`、`niuniu-system-health`、桌面 `SystemHealthWidget` 与 AI/MCP `get_system_health`。统一聚合 Workspace、Artifact Growth、JobQueue、Tracking daemon、MCP adapter、Notifications、Market Data/Series、DailyMarket、MarketSnapshot、Daily Orchestrator、PIT/Playbook、Paper Lifecycle、Dev Studio 与日志元数据。
- 状态语义：顶层分离 Runtime 与 Research Readiness，组件只用 OK/WARN/BLOCKED/UNKNOWN/NOT_CONFIGURED；`health_score=None`。进程/adapter 在线从不替代数据资格、PIT、策略正确性或盈利证据。
- 关键修正：历史 Orchestrator BLOCKED/MISSED 降为 WARN，不永久阻断今天；当天 blocker 才进入当前 readiness。MCP 无持久 heartbeat 时明确 `server_liveness=None`。通知 Qt hand-off 不冒充用户已看见。
- 性能：最初递归扫描约77006个 artifacts 文件使健康刷新约14秒，改成顶层 run/system 目录增长代理后真实 CLI 约0.82秒；磁盘剩余容量仍独立检查。
- 权限：System Health 没有 restart/retry/download/接受修订/修改 PIT/merge/push/trade 动作；AI/MCP 仅可只读查询。
- 真实烟测：真实 artifacts 文件数 77006→77006，无写入副作用；当前 Runtime=OK、Research Readiness=WARN、0 blocker，warning 为 no_frozen_playbook_definition；MCP adapter 工具数47。
- 测试/验收：P11 专项+offscreen UI **14/14 passed**；最终完整仓库 **876 tests / 0 failed / 0 skipped**，299.890秒。
- 后续事项：下一正式阶段 P12 移动端 / 机器人；必须复用同一 MCP/API、Decision Ledger、Stock Dossier、System Health、记忆与持仓状态源。

### 2026-09-15 08:10｜[功能] P12 Mobile / Bot v1

- 模块：Mobile Brief / Workbench Mobile / Stock Dossier / Decision Ledger / System Health / MCP。
- 改动内容：新增 `MobileBriefService`、`niuniu-mobile-brief`、MCP `get_mobile_brief` 与同一 Workbench `/mobile`；移动 JSON API 覆盖 brief、stock、decisions、system-health。
- 单一状态源：手机/机器人不创建 `_mobile`、mobile SQLite、第二份 Decision、第二份持仓、第二套 Strategy Intent 或第二套 Agent Memory；所有内容直接读取原有权威存储。
- 安全边界：Workbench 继续只监听 127.0.0.1；mobile API 全部 GET 只读，无 POST 写端点；跨设备必须通过安全隧道或有认证反向代理。P12 不开启真实券商或自动实盘。
- 性能：首版复用完整 Trading Cockpit 导致真实 brief 约7.8秒；定位到 Agenda/Watch 重聚合后改为直接读取同一 Decision/Theme/Paper/Health 存储并复用业务常量，Direct+MCP 连续两次约1.02秒。Stock Dossier 全历史实验关联约7–8秒，仅按需加载且不另建手机缓存库。
- 真实烟测：CLI 与 HTTP `/mobile` 读取真实 artifacts 前后文件数 77006→77006；空股票简报约2.5–2.8KB，`sh.600000` 完整紧凑档案约12KB，均未触发24KB工具结果限制。
- 测试/验收：P12新增专项 **6/6 passed**，相关联合回归 **18/18 passed**；最终完整仓库 **882 tests / 0 failed / 0 skipped**，305.026秒。
- 后续事项：P13 真实券商/真实资金/自动下单按原路线单独评审，不自动启动。
### 2026-09-15 09:20｜[功能] P13-A Broker Read-only / Shadow v1

- 模块：Broker Adapter / Broker Snapshot / Dynamic Paper Shadow / System Health / MCP。
- 改动内容：新增 `ReadOnlyBrokerAdapter`、`JsonBrokerExportAdapter`、append-only `BrokerSnapshotStore`、`BrokerShadowReconciler`、`niuniu-broker-shadow`、MCP `get_broker_shadow` 和 System Health Broker Shadow 观察项。
- 隐私边界：递归拒绝密码、Token、API Key、Cookie、Session、真实券商账号等敏感字段；account alias 不能使用8位以上纯数字账号；导入只读快照需要宿主 `--confirm`。
- 对账语义：Broker 与 Dynamic Paper 比较证券数量和现金；权益差仅描述，不因估值时点差异硬判 MATCH。Shadow MATCH 不生成 Decision、Intent、Paper target 或真实订单。
- 权限：模型没有 Broker Snapshot 导入、券商连接、下单、撤单或资金划转工具；即使存在导入快照，`real_broker_connected=false`。
- 真实烟测：未配置 Broker 的真实工作区查询 artifacts 文件数 **77006→77006**；CLI/MCP 均返回 NOT_CONFIGURED，MCP 返回约412 bytes，写工具交集为空。
- 测试/验收：P13-A 专项 **7/7 passed**，Broker+System Health+MCP **24/24 passed**；完整仓库 **889 tests / 0 failed / 0 skipped**，305.046秒。
- 后续事项：P13-B+ 具体券商实时连接、认证/密钥、真实资金与订单能力必须重新单独评审，不自动启动。

### 2026-09-15 10:20｜[安全架构] P13-B0 RealTrade Readiness v1

- 模块：Broker Capability / RealTrade Safety Policy / Readiness Gate / System Health / MCP。
- 背景：当前没有明确可用的具体券商实时接入通道；禁止为了“继续进度”伪造 Gateway 或把 P13-A 导出快照冒充实时连接。
- 改动内容：新增 `BrokerCapabilityRegistry`、`niuniu-real-trade-policy-v1`、`RealTradeReadinessService`、`niuniu-real-trade-readiness`、MCP `get_real_trade_readiness` 和 System Health `RealTrade Readiness` 观察项。
- 当前能力：唯一 `json-export-v1` 为 offline-file，`live_channel=false / order_submit=false`；真实工作区固定出现 `NO_LIVE_BROKER_CHANNEL`，`ready_for_live_connection=false`、`ready_for_real_orders=false`。
- 安全门：认证运行时、kill switch、逐单风险门、人工确认 Gate、订单 Gateway、真实回执/成交/撤单对账链未实现时全部显式 blocker；未来时间/过期 Broker Snapshot 与 Shadow 非 MATCH 也 fail-closed。
- Policy：B0 固定 `enabled=false`；不猜用户单笔、单票、总敞口、日损、订单数和快照新鲜度。关闭人工确认/kill switch/Shadow/Strict PIT/System Health 或写 `enabled=true` 会拒绝。
- 权限：CLI/MCP/System Health 全部只读；模型没有 policy 写入、connect、place_order、cancel_order、transfer_funds 工具。
- 真实烟测：`artifacts` **77006→77006**；普通 readiness 与示例 policy 均 BLOCKED，MCP 约2.3KB，System Health 对无通道显示 NOT_CONFIGURED 而不污染正常 Research/Paper 健康轴。
- 测试/验收：P13-B0 专项 **8/8 passed**，Readiness+P13-A+System Health+MCP **32/32 passed**；完整仓库 **897 tests / 0 failed / 0 skipped**，352.959秒。
- 后续事项：P13-B1 等待具体券商实时只读通道；无通道期间转向 R2/R3 Orchestrator、正式实时 MarketSnapshot、Strict PIT、approval-time freeze、Research Session Grant、Watch 序贯统计等并行线。

### 2026-09-15 11:10｜[功能] P8.7 v2 R2/R3 + MarketSnapshot Provider

- 模块：Daily Orchestrator / Forward Freeze / Daily Scanner / MarketSnapshot Provider / System Health / MCP。
- 改动内容：Forward/Scanner/Orchestrator 从 PREP/AUCTION/R1 扩展至 R2/R3；R2 数据就绪点 11:30、R3 15:00，各自只允许10分钟内前瞻冻结。
- 规则边界：R2/R3 只对前一阶段 selected_symbols 做 continuation review，不允许盘中后段新增股票；缺失/PARTIAL/BACKFILL 快照继续 fail-closed。
- Provider：新增 `MarketSnapshotProvider` Protocol、Registry/Readiness、`niuniu-market-provider-status`、MCP `get_market_snapshot_provider_status` 与 System Health `Snapshot Provider`。当前唯一 `manual-import-v1` 为离线导入，live_channel=false，不冒充实时行情。
- 真实烟测：Provider BLOCKED（AUCTION/R1/R2/R3 均缺 live source），System Health Provider=NOT_CONFIGURED，Research Readiness= WARN；artifacts **77006→77006**。
- 测试/验收：R2/R3+Provider 专项 **27/27**，Provider/Scanner/Orchestrator/System Health/MCP 联合 **44/44**；完整仓库 **905 tests / 0 failed / 0 skipped**，380.437秒。
- 后续事项：R2/R3 状态机已收尾；下一数据侧缺口是真实、可审计的 live MarketSnapshot Provider。无合适数据源时继续 Strict PIT / approval-time actual-byte freeze / Research Session Grant / Watch 序贯统计等并行线。

### 2026-09-15 11:55｜[研究基础设施] Approval-time Actual-byte Freeze v1

- 模块：Research Proposal / JobQueue / DataProvider / Universe / Campaign / Execution / System Health。
- 关键变化：正式 Proposal 在宿主批准时先创建 `_approval_input_freezes/<proposal_id>/`，冻结实际规范化研究 bars、Context、qfq/raw 双价格输入与 Universe eligibility mask，再进入 approved/submitted。
- 执行语义：submit/resume/run 都验证同一 freeze receipt、manifest、spec digest 与文件 SHA256；批准后源数据变化或下线不改变任务，冻结包自身变化则 fail-closed，不回退 live data。
- 来源语义：冻结执行仍保留原 provider / adjustment；`approval_time_frozen=true` 进入文件元数据和 receipt，避免 Watch/Rebase 把冻结存储误判成新行情口径。
- 组合研究：Holdout/Walk-forward 从冻结大区间切片；Campaign 多节点共享一个 approval bundle；精细账户模式同时冻结 qfq signal 与 raw execution；PIT Universe 使用批准时 eligibility mask。
- 权限：模型仍只能 qualify/preview/propose/query，不能 approve、创建/替换 freeze 或修改 JobQueue guard。旧 direct JobQueue / tracking input_signature 保持兼容。
- 可观察性：System Health 新增 Approval Input Freeze 轻量 manifest/文件存在性视图；真正使用边界才做完整 SHA256。
- 真实烟测：capability/System Health 查询前后 artifacts **89484→89484**，未创建冻结目录；冻结目录只在真实宿主批准时生成。
- 测试/验收：专项 **7/7**，Proposal/Campaign/JobQueue/System Health/Execution/Qualification 联合 **64/64**；完整仓库 **912 tests / 0 failed / 0 skipped**，366.669秒。
- 后续事项：内部主线进入 Research Session Grant；外部依赖继续等待正式 live MarketSnapshot provider 与 P13-B1 券商只读通道。


### 2026-09-15 12:35｜[研究基础设施] Research Session Grant v1

- 宿主授权：桌面/CLI 先预览完整范围，再显式确认；模型无 authorize/revoke 权限。
- 范围：证券、日期、周期、复权、qualification、白名单 factor@version 与允许 mode 精确冻结；v1 禁止 Campaign/Execution/Theory/Context、Shell、联网下载、代码写与真实交易。
- 预算：任务数、并行数、单/总叶子研究、总K线评价量、总重采样量、单任务合作式时限均有硬上限；失败/取消不退额度。
- 执行：模型只在有效 Grant 下使用 `submit_granted_experiment`；宿主重写 request_id，每项任务做 Approval Input Freeze，并进入现有唯一共享 JobQueue。
- 生命周期：撤销/过期后新任务立即阻断，运行任务在 cooperative checkpoint 取消；有未终止任务时不能以新 Grant 覆盖旧状态，历史 Grant 保留归档。
- 可观察性：System Health 显示 Grant、到期、binding、used/remaining budget；无 Grant 不影响 Research Readiness。
- 验收：核心专项 **12/12**、桌面链 **8/8**、相关联合 **110/110**；真实工作区只读状态查询 `artifacts` **77006→77006**；完整仓库 **925/0/0**，365.415秒。
- 后续事项：内部主线转向 Strict PIT 原始资料与 Watch 序贯/在线衰减统计；外部继续等待正式 live MarketSnapshot provider 与 P13-B1 券商只读通道。

### 2026-09-15 13:25｜[数据/实时行情] 腾讯 + 东财 + 新浪三源 MarketSnapshot Provider v1

- 模块：MarketSnapshot Provider / Daily Orchestrator / Daily Scanner / System Health / 宿主 CLI。
- 改动内容：新增 `public-web-consensus-v1` 与 `niuniu-market-snapshot-live`；腾讯作为主实时源，东方财富作为第二源，新浪作为备用与交叉校验。
- 共识：单证券至少两个来源在前收、当前价和对应 Frame 所需 OHLC 上一致才可用；三源全一致优先三源，一源偏离自动剔除，只剩一源 fail-closed。
- 时间防脏：来源必须属于目标交易日；明显未来时间剔除；真实 `LIVE_NEAR_REALTIME/BACKFILL` 仍由 MarketSnapshotStore 按 `as_of/captured_at` 判定。
- 执行访问：`STANDARD_ACCESS` 需要至少两个接受来源共同提供双边买卖盘且不是一字状态；东财轻量接口缺稳定盘口时不会单独把腾讯+东财升级为普通可达。
- PIT 边界：公开网页源固定 `strict_pit_source_verified=false`，即使 FULL+LIVE 也不升级 Strict PIT；未来 QMT/XtQuant/券商/交易所级 feed 可替换正式主源。
- 宿主权限：CLI 必须 `--confirm-network` 才联网、`--store` 才写快照；Daily Orchestrator 默认不联网，只有计划显式 `allow_market_snapshot_capture=true` 才自动抓取，每 Frame 30秒冷却、最多3次；AI/MCP 无 capture/connect/credential 工具。
- 真实烟测：盘中两只股票曾由腾讯/东财/新浪 3/3 共识；随后一次东财临时无有效返回，腾讯+新浪仍以2/2形成 FULL 共识并把东财缺失留在 source health。只读 smoke `artifacts` **77006→77006**。
- 测试/验收：Provider+PublicWeb+Orchestrator 专项 **28/28**；MarketSnapshot/Scanner/PREP/Orchestrator/System Health 联合 **74/74**；完整仓库 **935 tests / 0 failed / 0 skipped**，332.681秒。
- 后续事项：内部主线继续 Strict PIT 原始历史资料与 Watch 序贯/在线衰减统计；外部有条件时用 QMT/XtQuant/券商级行情替换实时主源，并保留三家公开源做备份校验。
### 2026-09-15 14:30｜[研究统计] Watch Sequential Monitor v1

- 模块：Factor Watch / Tracking / Research Agenda / AI只读工具 / PyQt Watch。
- 改动内容：新 Watch 创建时冻结经验 Rank IC 基线、family alpha、最小实际衰减、最少新增成熟日期、固定非重叠 block 与序贯算法指纹；后续只消费基线截止后成熟的每日 Rank IC。
- 统计方法：默认5个交易日组成非重叠 block，尾部不足 block 不进入证据；完整 block 使用 fixed-lambda mixture e-process，同一 Watch 多次查看不重复消耗一次性检验。family alpha 在 horizons 间预先分配。
- 状态：样本不足保持 INSUFFICIENT；未越界为 NO_DECISIVE_CHANGE；越过预先冻结 e-value 阈值才为 DEGRADATION_EVIDENCE。历史输入 revision 直接 HISTORICAL_REVISION_BLOCKED。
- 兼容性：旧 Watch 继续 LEGACY_NOT_CONFIGURED，不静默升级；正式 Rebase 保留原序贯设置，算法 hash 变化要求新 Watch/换版。
- 权限：衰减证据只追加 review alert 并进入 Research Agenda；模型没有自动停用、接受衰减、改因子参数或交易动作工具。
- 解释边界：e-process 相对冻结经验基线，不把样本均值冒充总体真值；跨多个事后选择 Watch 不共享一次全局 family-alpha 认证。
- 验收：Watch/Tracking/Agenda/Factory/System Health 联合 **99/99**；真实工作区 Watch=0，只读查询 artifacts **77006→77006**；完整仓库 **945 tests / 0 failed / 0 skipped**，376.376秒。
- 后续事项：内部主线集中到 Strict PIT 历史原始资料补齐；外部继续等待券商/QMT级行情和 P13-B1，并持续积累真实前瞻 Paper 样本。

### 2026-09-15 15:15｜[数据资格] Strict PIT Evidence Archive v1

- 模块：Data Qualification / PIT Universe / Industry & Size Neutralization / System Health / 宿主 CLI。
- 改动内容：新增 `niuniu-pit-evidence-v1` publication-evidence 归档，支持 `universe_eligibility / industry_membership / daily_market_cap` 三类 statement；新增宿主 CLI `niuniu-pit-evidence` 的 list/verify/archive。
- 证据合同：每条严格证据绑定规范化 statement digest、交易所/CNINFO 权威 HTTPS URL、宿主明确确认的 `published_at`、本地官方原文字节、SHA256、`fetched_at`；`published_at` 不得晚于 statement 的 `available_at`。同一 statement + source + publication_at + document SHA 重复归档幂等，fetched_at 不参与 identity。
- Fail-closed：非权威 URL、未确认 publication time、原文或 receipt checksum 篡改均拒绝；CLI 不自动联网下载，避免把抓取时间冒充历史首次可用时间。
- Qualification：磁盘 `universe_events.parquet` 现在只有 receipt 全覆盖时才标 `historical_publication_verified=true`；Industry / daily market cap 不再因为只写 CNINFO/交易所 URL 就通过 Strict PIT，缺 receipt 分别产生 publication-evidence blocker。
- 兼容：`research_only / retrospective_reference` 保持原行为；旧 PIT records 仍可运行时间逻辑，但无 receipt 只能是 timing contract。Approval-time Freeze 保留已验证的 Universe metadata/qualification identity。
- 可观察性：System Health 的 PIT/Playbook 组件显示 receipt 总数与三类计数；损坏 receipt 显示 WARN，不静默当空库。
- 真实烟测：`/Volumes/Lexar/MQC-DATA` 当前 receipt **0**，因此没有虚假升级 Strict PIT；只读 list/System Health 前后 `artifacts` **77006→77006**。
- 测试/验收：PIT Evidence + Qualification + Universe **15/15**；Qualification/Neutralization/Approval Freeze/Proposal/System Health/Session Grant 联合 **75/75**；完整仓库 **950 tests / 0 failed / 0 skipped**，443.920秒。
- 后续事项：框架已收尾；下一内部工作是实际归档官方历史资格、行业变更和每日市值资料，并按证券/交易日/statement 类型量化 coverage。
### 2026-09-15 16:15｜[数据资格] Strict PIT Coverage v1

- 模块：Strict PIT / Evidence Archive / MQC inventory / System Health / AI只读工具 / 桌面历史资料。
- 改动内容：新增 `strict_pit_coverage()`、`niuniu-pit-coverage`、AI/MCP `get_strict_pit_coverage` 和桌面“查看当前 Strict PIT Coverage”。
- 统计合同：只统计深度验证通过的 `universe_eligibility / industry_membership / daily_market_cap` receipt；支持按年份、证券、日期范围看 evidence presence，并单独展示回顾性 source inventory。
- 防误导：`overall_strict_pit_coverage_ratio=None`、`dataset_strict_pit_certified=false`；receipt presence 不证明没有漏掉其他历史变更，只有具体研究通过 `qualify_research_data` 才能叫 strict PIT。
- 真实性：官方原文被篡改后 receipt 自动从 verified coverage 剔除；模型没有 archive/download/certify/write 工具。
- 真实性能：真实 MQC 优先使用只读 `catalog/mqc.duckdb`，完整 inventory 查询约2.8秒；System Health 只显示轻量 receipt 摘要，不在刷新时深扫数据湖。
- 真实基线：Baostock 日线 5215 个证券文件、17,075,243 行、1990-12-19～2026-09-04；bar lake `tradestatus/isST` 均为0；stock_basic 8940行；industry 5546行且只有2026-08-31单快照；三类 strict receipt=0。
- 真实烟测：指定 `sh.600000 / sz.000001`、2025-01-01～2026-09-15，三类均明确列为 missing evidence；`artifacts` **77006→77006**。
- 测试/验收：Coverage+Evidence+Qualification 18/18，Coverage+System Health/UI 19/19，相关 Baostock/Series/Session/MCP 回归全绿；完整仓库 **956 tests / 0 failed / 0 skipped**，412.711秒。
- 后续事项：不再扩 Coverage 框架；直接按 gap 收集并归档真实官方历史资料，优先历史资格/ST/停牌，其次行业变更、每日市值和逐日特殊交易制度。

### 2026-09-15 16:50｜[数据基础设施] 牛牛独立数据根

- 将 `/Volumes/Lexar/MQC-DATA` 完整复制为 `/Volumes/Lexar/niuniu-data`，原目录不删除、不改写。
- 复制后源/目标均为 26,445 个文件、14,460,345,471 bytes；关键 DuckDB/manifest/parquet SHA256 一致，二次 rsync checksum dry-run 无内容差异。
- 牛牛两个 macOS 启动入口、当前 README/Workbench 提示和活跃 examples 默认切到 `niuniu-data`。历史 artifacts 与历史开发记录中的 `MQC-DATA` 绝对路径保持原样，避免破坏来源身份。
- 新数据根真实读取：raw/qfq 正常，`catalog/mqc.duckdb` 仍为 17,075,243 条日线、5,215 只证券、1990-12-19～2026-09-04；Strict PIT 三类 receipt 仍为 0。
- 后续牛牛新增数据、Strict PIT 证据和官方历史资料只写入 `niuniu-data`。

### 2026-09-15 18:30｜[数据资格] Strict PIT SecurityStatus v1

- 数据根：牛牛后续数据统一写入 `/Volumes/Lexar/niuniu-data`；原 MQC-DATA 保留旧副本。
- 证据：PIT Evidence 新增 `security_status`，真实核验3份深交所PDF，覆盖 `sz.002512 / sz.002538 / sz.300081` 各自停牌日与次日复牌/ST生效，共6条 verified receipts。
- 派生层：新增 `lake/silver/security_status/security_status.parquet` + checksummed manifest；表 SHA/evidence集合变化均 fail-closed。
- 工具：新增 `niuniu-security-status status|materialize`，只从 verified receipts 派生，不联网抓取。
- PREP：优先消费 security_status，但稀疏 receipt 只在明确 effective session 作为 Strict 状态证据；未覆盖日期继续 `historical_st_tradestatus_missing`。
- 规则边界：状态证据不推断官方涨跌停；即使状态完整，缺 MarketRules 时仍不能升级 Strict PIT。
- 真实 smoke：每个3日窗口命中2个 strict status observations，整段窗口仍不完整，符合 fail-closed。
- 测试：SecurityStatus/PREP/Coverage 20/20；相关联合71/71；完整仓库 **961 tests / 0 failed / 0 skipped**，381.649秒。
- 后续：继续收集官方状态事件形成更连续的 SecurityStatus 链，再进入历史行业变更与每日真实市值。

### 2026-09-15 19:34｜[数据资格] Strict PIT SecurityStatus 第二批真实证据

- 模块：PIT Evidence / SecurityStatus / Coverage / PREP / Agent Operating Memory。
- Git：本条与验收文档同一提交发布，提交标题 `data: 扩充Strict PIT证券状态证据`；SHA 以该提交 Git 历史为准。
- 数据：在独立数据根新增东旭蓝天、易事特、得润电子、合力泰4份深交所官方公告，归档8条停牌/复牌及ST生效 statement；累计由3只/6条提升到7只/14条。
- 时间证据：发布时间取自深交所公告查询接口精确 `publishTime`，每份 PDF 原文字节、来源 URL、SHA256、`published_at/available_at/effective_at` 与 receipt checksum 绑定；归档前已备份 receipts、parquet 与 manifest。
- 派生层：`security_status.parquet` 重物化为14行，table SHA256=`9fb12ec9731d28d5078a878c51bdce9e98a0ee78c642e6968b1fd5dee556b4e1`，evidence digest=`e75bd80794ab3651303c7ceb1bf8034bb30e7c248aa080a9492bc55000969bf5`。
- 验证：深度审计 stored/verified/invalid=`14/14/0`；7只指定证券均有 SecurityStatus evidence presence，其它三类仍为0。`sz.300376` PREP 烟测消费2条新 evidence，但因完整状态链、官方 MarketRules 与 PIT Universe 缺失保持 `PARTIAL/RETROSPECTIVE_REFERENCE`。
- 测试：SecurityStatus/Coverage/PREP 专项 **20/20 passed**；完整仓库 **961 tests / 0 failed / 0 skipped**，354.598秒。
- 文档纪律：按宿主要求新增本批验收说明，更新 README、总体架构、总计划与 Agent Memory；以后每个完成任务都同步文档并形成独立 Git commit。
- 边界：14条稀疏事件不等于完整历史状态链或数据集证书；不推断逐日涨跌停，不改变 Playbook/Paper/实盘权限。
- 后续：继续补同证券进入/持续/撤销状态链，并建设官方逐日 MarketRules receipt；随后推进历史行业与每日真实市值。

### 2026-09-15 20:05｜[真实前瞻运行/状态机] 首轮 Daily Orchestrator PREP NO_TRADE

- 模块：DailyMarket / PREP Scanner / Daily Orchestrator / Playbook Forward / Trading Desk Bridge / Agent Operating Memory。
- Git：本条与代码及验收文档同一提交发布，提交标题 `feat: 完成首轮前瞻NO_TRADE闭环`；SHA 以该提交 Git 历史为准。
- DailyMarket：第一次 Baostock 调用接收超时并保留 `PROVIDER_ERROR`；20秒后重试成功，接受 2026-09-15 全市场 5,219 行，snapshot=`b042c420-4bde-5a63-b745-99470e66ed0d`，revision=0。
- 前瞻时间：2026-09-15 19:45:59 +08:00 为 2026-09-16 PREP 合法窗口内，MarketSnapshot 为 `ON_TIME / LIVE_NEAR_REALTIME`；引用 DRAFT `meta-playbook-hypothesis-v3`，research cutoff 仍为 2026-09-13。
- 事实与结论：上涨1,054、下跌4,103、估计涨停34/跌停32、最高2板；工程 Router 给出 `EXTREME_RISK / NO_TRADE`。CandidateSet 为 `PARTIAL / RETROSPECTIVE_REFERENCE` 且为空，保留 `official_market_rules_missing / historical_st_tradestatus_missing / pit_universe_not_certified`。
- 状态机修正：空 PREP CandidateSet 先按显式配置写 NO_TRADE bridge receipt，再进入 `COMPLETE_NO_TRADE`；AUCTION/R1/R2/R3 为 `SKIPPED_NO_TRADE`，不再请求无标的实时行情。非空 CandidateSet 的 PREP 空选择仍继续等待 AUCTION，二者不得混淆。
- 结果边界：0股票 Decision、0 PaperPlan、0执行、0动态账户；不为了积累 Paper 样本伪造交易。该记录不是 Strict PIT、Alpha 或实盘证明。
- 幂等：终态重复 tick 前后状态文件 SHA256=`5a9e2a5461d7446f7a02bf778b3e363da6339981fa709e7b1ca869b01ad0fee0`，mtime、Prediction ID 与 bridge receipt 数量均不变。
- 验证：Orchestrator+Bridge+Health 专项 **38/38 passed**；完整仓库 **962 tests / 0 failed / 0 skipped**，345.160秒。System Health Runtime/DailyMarket/Orchestrator 为 OK，Research Readiness 因最新 CandidateSet 非 FULL/STRICT_PIT 且无 FROZEN Playbook 保持 WARN。
- 文档：新增《牛牛AI交易工作台_首轮DailyOrchestrator前瞻NoTrade_验收说明.md》和 `playbooks/qimofenshu/notes/forward_prediction_20260916_prep.md`，同步 README、总体架构、总计划、核心进度与 Agent Memory。
- 后续：该交易日已正确终止，不在 9/16 补造盘中预测；下一交易日重新接受 DailyMarket 并独立建计划，只有非空 CandidateSet 才进入 live Frame。并行继续官方 MarketRules、PIT Universe 与 SecurityStatus 完整链建设。

### 2026-09-15 20:40｜[数据资格/真实证据] Official MarketRules Publication Receipt v2

- 模块：Official Rule Archive / MarketRules / Data Qualification / Rules Audit / CLI / Agent Operating Memory。
- Git：本条与代码及验收文档同一提交发布，提交标题 `data: 增强MarketRules发布时间证据`；SHA 以该提交 Git 历史为准。
- v2 合同：每个 snapshot 在 `research/official_market_rules/<rules_snapshot>.json` append-only 保存实际 records、官方原文字节 SHA256、`published_at/fetched_at` 与宿主 publication-time confirmation；同一数据根可持有多个 snapshot。
- 防回填：每个 record 的 `available_at` 不得早于其 source `published_at`；CLI 未提供逐URL `--published-at` 或未显式 `--confirm-publication-time` 时在联网前拒绝。旧 v1 单文件仍可读，但因没有 publication time 返回 `official_rule_publication_time_unverified`，不能再通过新的 `official_rule_covered` gate。
- 来源：官方域名白名单补入深交所 `docs.static / disc.static / reportdocs.static`；非交易所域名、非官方跳转、原文哈希/record snapshot 篡改继续 fail-closed。
- 真实数据：复用并重新下载7份已核验深交所公告，形成7条明确停牌 MarketRules；snapshot=`94b7cfedb136ecd83566ac04d5adaf2776e1b57232537839179005e507bbe1a1`，receipt SHA256=`28ad3f2d81a3286999b0a6960fe73a6f7c12b8415734f3d29dfa5fd6391933f8`。7个下载哈希与 SecurityStatus archive 逐项一致。
- 审计：逐证券逐 session 7/7 covered；`suspended_sessions=7`、`suspended_sessions_without_price_bounds=7`、`explicitly_unbounded_sessions=0`。停牌 null bounds 不再显示成无限价格交易。
- 幂等：重复归档 `created=false` 且不联网；receipt SHA256、mtime、文档数和 snapshot 不变。
- 边界：只覆盖7个停牌 session；公告给出的复牌后5%/20%比例不能与回顾性前收盘自动拼成 exact 官方上下限。当前2026-09-15全市场 PREP 仍缺 official MarketRules/PIT Universe/完整状态链，Playbook/Paper/实盘权限不变。
- 验证：Qualification+PREP+Rules Audit 专项 **28/28 passed**；完整仓库 **964 tests / 0 failed / 0 skipped**，367.662秒。
- 文档：新增《牛牛AI交易工作台_OfficialMarketRulesPublicationReceiptV2_验收说明.md》，同步 README、数据资格说明、总体架构、总计划、核心进度与 Agent Memory。
- 后续：先补同7只股票复牌/ST session 的官方参考价与 exact 涨跌停价证据，再按受限股票池持续追加逐日 snapshot；同时推进 PIT Universe 和连续状态链。

### 2026-09-15 22:15｜[修复/可观察性] Official MarketRules v2 全局深度审计

- 模块：Official Rule Archive / Qualification Verifier / System Health / CLI / Agent Operating Memory。
- Git：本条与代码及文档同一提交发布，提交标题 `fix: 审计MarketRules v2回执`；SHA 以该提交 Git 历史为准。
- 改动：新增只读 `quantlab official-rule-audit --data-root ...`；扫描所有 v2 snapshot，重建 MarketRules，并深度核对 source/publication time、records identity、content-addressed path 和官方原文字节。
- 防篡改：重复 source、非法 SHA256、v2 非 `research/official_rules/<sha>.bin` 路径、文档 symlink 及畸形字段都返回 invalid；Qualification 不因坏 receipt 字段崩溃。
- System Health：PIT/Playbook evidence 新增 `official_rule_archive` 和 `official_rule_archive_verified_present`；兼容 `official_rule_receipt_present`。invalid receipt 触发 `official_rule_receipts_invalid` WARN；legacy v1 单文件触发不具资格提示。
- 语义：上述字段是全局 archive 完整性 inventory，不是最新 CandidateSet 的 rule binding，也不会把 PARTIAL/RETROSPECTIVE_REFERENCE 升级。
- 真实烟测：`niuniu-data` 为 receipt files=1、verified=1、invalid=0、records=7、sources=7、unique documents=7、legacy=false；System Health 显示 verified present=true，但最新2026-09-16 CandidateSet 及 Research Readiness 仍为 WARN。
- 验证：Qualification+PREP+Health+Rules Audit 专项 **42/42 passed**；完整仓库 **965 tests / 0 failed / 0 skipped**，336.996秒。
- 后续：审计链已足够支撑追加批次；开发主线返回真实数据，补复牌 exact 价格边界、PIT Universe 与连续状态链。

### 2026-09-16 00:05｜[数据资格/真实证据] 复牌日 Exact 价格边界回顾性参考

- 模块：Official Rule Reference Archive / Strict PIT Evidence linkage / CLI / Agent Operating Memory。
- Git：本条与代码及验收文档同一提交发布，提交标题 `data: 固化复牌价格边界参考证据`；SHA 以该提交 Git 历史为准。
- 来源：取得当时适用的《深圳证券交易所交易规则（2023年修订）》官方 PDF/通知元数据，以及深交所 `1815_stock / 1815_stock_snapshot` 对7个复牌日的官方历史行情 JSON 与 HTTP headers；继续引用原7份 verified ST 复牌公告 evidence。
- 结果：依据0.01元档位、前收×(1±比例)和四舍五入，核出7组 exact 上下限：`000040 2.53/2.29`、`300376 4.81/3.21`、`002055 7.08/6.40`、`002512 6.33/5.73`、`002538 7.60/6.88`、`300081 5.27/3.51`、`002217 2.66/2.40`；7/7推导跌停等于官方当日最低。
- 参考归档：新增 append-only `research/official_market_rule_references/<snapshot>.json` 与16份内容寻址文档；snapshot=`d8b9c1e9f2874b4f897eb4bf66abd8e146876688584403b6fc32937bf96f4b36`，receipt SHA256=`772dae7d3573553722fc6c36268a16478eafc6f1e037ff2ad78de050a4faf391`。重复导入 `created=false`。
- 工具：新增本地、无联网 `official-rule-reference-archive --confirm-retrospective-only` 和只读 `official-rule-reference-audit`；深验 receipt/snapshot、文档哈希、公告 evidence、通知 pubTime、查询身份、HTTP Date、目标行与 Decimal 算术。
- 防未来信息：全部 ShowReport 响应是在目标 session 后的2026-09-15才观察；reference 固定 `historical_reference_publication_verified_before_open=false`、Strict PIT eligible=0、MarketRules appended=0，且不接入 Qualification/PREP/Paper/execution。原 v2 snapshot 仍只有7个停牌 session。
- 验证：Reference + Qualification + Rules Audit + PREP + System Health 专项 **44/44 passed**；完整仓库 **967 tests / 0 failed / 0 skipped**，355.564秒。
- 文档：新增《牛牛AI交易工作台_复牌日Exact价格边界参考证据_验收说明.md》，同步 README、总体架构、总计划、核心进度、Official MarketRules v2 说明与 Agent Memory。
- 后续：优先取得历史开盘前 `cashauctionparams_YYYYMMDD.xml` 或同等 publication-time-confirmed 官方静态快照；在其不可得时保持 blocker，主线转向当前时点可前瞻留存的 PIT Universe 与连续 SecurityStatus 状态链。

### 2026-09-16 01:16｜[知识架构/安全边界] External Research Skill Adapter v1

- 模块：`quantlab.knowledge` / Research Skill package audit / StrategySource preview / Agent Operating Memory。
- Git：本条与代码、郑希脚手架及验收文档同一提交发布，提交标题 `feat: 建立外部Research Skill接入边界`；SHA 以该提交 Git 历史为准。
- 决策：不把外部 `zhengxi-views` 或以后 Brooks/ICT/基金经理库整体塞进 Trading/Execution 核心；统一先走 `Research Skill → StrategySource → Playbook DRAFT → Quant Validation`。
- 包合同：固定 `skill.yml / SKILL.md / references / method.md / scorecard.md / scripts`；manifest 使用 JSON-compatible YAML，资源清单闭合且逐项核 bytes/SHA256，拒绝 symlink、路径越界、重复 ID/key、超预算和证据时点倒置。
- 认知分层：原始观点、披露行为、后续结果分别建模；claim 区分 DIRECT_QUOTE、METHOD_INFERENCE、FACT_TO_VERIFY；alignment 保存“说/做/结果”及 CONSISTENT/INCONSISTENT/MIXED/UNKNOWN，不将一致性写成因果或 Alpha。
- 权限：`research-skill-audit` 只读本地字节，不联网、不执行声明脚本、不写 Playbook SQLite；只返回与现有 StrategySource 合同兼容的 PENDING/PARTIAL preview，宿主仍需人工复核导入。
- 评分/数据边界：score 固定 `SOURCE_STYLE_SIMILARITY_ONLY`，hypothesis 固定 DRAFT；Strict PIT、Alpha、Daily Scanner、direct trade 均 false。季度机构持仓只作为 Theme/Dossier 中期辅助证据，不进入 AUCTION/R1/R2/R3。
- 郑希脚手架：snapshot=`d9660110e0105404adb2ee4ddfc757214b27e59985c0359c18fbd58be05dd43c`；5 resources、5 DRAFT hypothesis，0 primary statement/claim/disclosed action/outcome/alignment，状态 SOURCE_REQUIRED，preview=PENDING。未联网或复制外部 corpus/基金数据/脚本。
- 测试：Research Skill + StrategySource + Playbook Lab/Tools 专项 **23/23 passed**；完整仓库按互斥集合复核为非Desktop 853/853 + Desktop 118/118，合计 **971 tests / 0 failed / 0 skipped**。单进程 discover 亦报告971/OK，但一次在输出结果后的 macOS/PyQt teardown 触发 Bus error，已如实记录且不影响双进程0退出码复核。
- 文档：新增《牛牛AI交易工作台_外部ResearchSkill接入规范_验收说明.md》，同步 README、项目架构、总计划、核心进度、Playbook 说明及 Agent Memory。
- 后续：若宿主提供外部仓库本地路径，或对明确 URL 单独授权联网，再逐项归档原文、publication metadata、季度持仓和结果；之后仍只建立 StrategySource/Playbook DRAFT，Alpha 交由牛牛 Quant Validation。

### 2026-09-16 02:27｜[外部证据/安全归档] Research Skill Git Archive / Curation v2

- 授权与获取：宿主明确允许直接Git下载；从 `https://github.com/lyra81604/zhengxi-views.git` clone 到独立数据根，固定 commit=`304ac3e4...bebb536`、tree=`ef5833f6...8fe2f`。第三方内容未复制进主仓库。
- 许可证：上游MIT只覆盖代码与项目文档；corpus/fund_data权利归原权利人。因此原始/衍生字节只保存在独立数据根，Git仅保存控制合同、lock和策展计划。
- Git archive：新增 `research-skill-git-archive/audit`。归档命令本身不clone/fetch并禁用lazy fetch；核HTTPS origin、完整commit/tree、clean worktree、普通blob、预算及SHA256。真实receipt=`a48a85cb...383fd3a`，143文件/11,367,050 bytes，1/1 verified、0 invalid。
- Curation：新增 `research-skill-git-curate --confirm-retrospective-only`，只从verified对象按 `research_skills/curation/zhengxi-304ac3e4.json` 选材；不复制/执行7个上游脚本。生成包=`f9e72ecd...74bf10`，14 resources、1 statement/1 action/1 outcome、10 claims、8 source-grounded claims、1完整三联、5 DRAFT hypotheses。
- 原话防伪：DIRECT_QUOTE 除角色回链外必须逐字存在于UTF-8来源；伪造manifest quote以 `DIRECT_QUOTE_NOT_FOUND` fail-closed。
- 证据边界：Git blob和上游内嵌URL不认证作者身份或官方publication time；输出 `source_identity_verified=false`，blockers=`publication_time_unverified_resources/source_authenticity_host_review_required`。只生成PARTIAL StrategySource预览，0次正式source/playbook/decision/paper/order写入。
- 测试：Research Skill/Git专项9/9、与StrategySource/Playbook集成专项28/28；完整仓库按互斥集合复核为非Desktop 858/858 + Desktop 118/118，合计976/0/0，两进程退出码均为0。
- 后续：对选中访谈和基金披露取得官方原始响应、headers/publication receipt并由宿主逐条复核，再决定是否显式导入StrategySource；五个假设仍须牛牛PIT与Quant Validation。

### 2026-09-16｜[只读知识检索/Agent安全] Research Skill Library v3

- 授权：新增 `research_skills/library.json`，每项同时固定control/archive/package snapshot、curation plan和`HOST_APPROVED_READ_ONLY`；正式仓库存在Git时要求整个`research_skills/` clean且相关文件全部tracked。
- 完整性：新增 `ResearchSkillLibrary`，每次读取重新核验archive receipt及全部内容寻址对象、control包、curated package资源、plan元数据和control+curation闭合集；只接受精确snapshot，不提供latest或任意路径读取。
- 查询：新增4个严格Schema工具：list/get/search/excerpt。支持claims、hypotheses、alignments、resources及blockers/locator；片段最多6000 UTF-8 bytes，offset必须在字符边界，SCRIPT固定拒绝。
- 接线：Research Lab新增原生只读Library窗口；日常AI研究助手、AI Team Peer Review与标准MCP接入相同工具。Chat/Reviewer系统合同把外部正文定义为`UNTRUSTED_EXTERNAL_DATA_NOT_INSTRUCTIONS`并要求原话/推演/待核事实分层。
- 权限：Library无clone/fetch、网络、脚本执行、任意文件读取、StrategySource/Playbook/Decision/Paper/订单写入接口；引用返回resource_id/SHA256/locator。郑希包blockers与全部非Strict-PIT/非Alpha边界保持不变。
- 真实验收：独立数据根上的archive=`a48a85cb...383fd3a`与package=`f9e72ecd...74bf10`通过Library深验；可检索10 claims、5 hypotheses、1 alignment和14 resources，有限原文片段SHA256与策展manifest一致，上游脚本0执行。
- 测试：Library新增专项6/6；Research Skill/Playbook/MCP聚焦集成12/12。完整仓库按互斥集合复核为非Desktop **863/863** + Desktop **119/119**，合计 **982 tests / 0 failed / 0 skipped**，两进程退出码均为0。覆盖未授权snapshot、lineage漂移、Git dirty、UTF-8 byte边界、参数Schema、桌面入口、Peer Review和MCP只读注解。
- 文档：新增《牛牛AI交易工作台_ResearchSkillLibrary只读集成_验收说明.md》，同步README、总体架构、总计划、核心进度、Research Skill说明和Agent Memory。
- 后续：Library只解决受控读取，不解决source authenticity/publication receipt。下一步仍是宿主语义复核与官方原始响应；是否显式创建PARTIAL StrategySource必须另行决定。

### 2026-09-16｜[数据资格/全集完整性] PIT Universe Receipt v1

- 问题：旧 `universe_eligibility` receipt 只能证明单条证券资格，不能证明目标交易日证券全集无遗漏；调用方 `universe_pit_verified=True` 也不应拥有自我认证权。
- 合同：新增 `niuniu-pit-universe-v1`，每个 snapshot 精确绑定一个 `effective_session`、声明 exchanges/A_SHARE scope、全部 members、逐成员 source、官方原文字节/SHA256 及 publication/availability/cutoff。
- 防回填：强制 `published_at <= available_at <= created_at <= cutoff_at <= session 09:15 Asia/Shanghai`；cutoff 后首次创建拒绝。相同已验证 snapshot 重试幂等，receipt/document append-only、symlink/篡改/路径逃逸 fail-closed。
- 宿主边界：archive 完全离线，要求 publication time、语义映射、完整官方全集三项独立确认；本轮未授权联网，因此真实 `niuniu-data` snapshot 仍为0，没有用当前列表补历史。
- 接线：`UniverseConfig.pit_snapshot_ids` 与 Qualification 对每个 bar session 要求唯一 receipt；approval-time freeze 保存完整 receipt membership；PREP/Orchestrator 校验 snapshot session 等于目标 trading day 并扫描全部 members；snapshot 进入 source hash、MarketSnapshot、CandidateSet universe_source/evidence。
- 可观察性：Coverage 新增 PIT Universe archive inventory/gap；System Health 深验 receipt/member/document，invalid receipt WARN，但全局库存不冒充最新 CandidateSet coverage。
- 工具：新增 `niuniu-pit-universe`、`quantlab pit-universe-archive`、`quantlab pit-universe-audit`，均不下载网络数据。
- 测试：专项覆盖确认门、时间链、幂等、文档/receipt篡改、scope/source/member绑定、Qualification逐日覆盖、PREP证据链和approval freeze恢复，46/46；完整仓库按互斥集合为非Desktop 871/871 + Desktop 119/119，合计990/0/0。
- 文档：新增《牛牛AI交易工作台_PITUniverseReceiptV1_验收说明.md》与 `agent_memory/architecture/pit_universe.md`，同步README、总体架构、总计划、核心进度及相关Memory。
- 后续：经宿主明确授权，为未来交易日在09:15 cutoff前保存首个真实官方全集 snapshot；随后实现连续 SecurityStatus v2 的进入/持续/撤销与每日覆盖证明。

### 2026-09-16｜[数据资格/连续状态] SecurityStatus Coverage v2

- 问题：14条真实稀疏 status statement 只证明明确事件日；“上次是ST/停牌且没看到新公告”不能证明中间每天持续，也不能证明某日全市场没有遗漏状态。
- 合同：新增 `niuniu-security-status-coverage-v2`。每份 receipt 精确绑定同 session 的 PIT Universe v1，records 必须与全部 members 完全相等，每个 member 同时绑定交易所匹配的 `TRADABILITY + RISK_WARNING` 官方来源。
- 时点与宿主边界：强制 `published_at <= available_at <= created_at <= cutoff_at <= 09:15 Asia/Shanghai`；归档只读本地原文字节，不联网，并分别要求 publication time、语义映射、全Universe状态完整性确认。`UNKNOWN` 可留证但固定非 Strict。
- 连续链：首个 snapshot 仅为 initial root；后续必须显式绑定 `previous_status_snapshot` 并由宿主确认相邻交易session，才生成 suspension/risk-warning 的进入、持续、撤销。Universe进出不冒充状态事件；同session歧义、断链和previous分叉均fail-closed。
- 接线：silver `security_status.parquet` 合并稀疏statement与完整v2，冲突拒绝；PREP只消费exact effective session并标记`STRICT_PIT_DAILY_COVERAGE`；Coverage/System Health显示全局receipt、歧义、分叉与transition inventory，不冒充case coverage。
- 工具：新增 `niuniu-security-status-coverage` 与 `quantlab security-status-coverage-archive/audit/security-status-chain`，全部离线或只读。
- 真实边界：`/Volumes/Lexar/niuniu-data` 实际只读audit为receipt/verified/invalid=`0/0/0`、status_records=0、continuous_links=0；本轮未联网、未制造历史receipt。现有7只证券/14条statement继续按稀疏证据处理。
- 测试：覆盖四日进入/持续/撤销链、Universe全成员、确认门、source scope、cutoff、幂等、篡改、UNKNOWN、断链/分叉、sparse冲突、silver与PREP exact-session消费；聚焦集成46/46。完整仓库按互斥集合为非Desktop879/879 + Desktop121/121，合计1000/0/0。
- 文档：新增《牛牛AI交易工作台_连续SecurityStatusV2_验收说明.md》，同步README、总体架构、总计划、核心进度与Agent Memory。
- 后续：宿主先在未来09:15前取得真实PIT Universe及完整官方状态字节，再创建首个root；后续逐交易日连续归档。MarketRules、历史行业、每日真实市值与财报PIT仍是独立 blocker。

### 2026-09-16 14:37｜[前瞻取证/数据边界] 2026-09-17 Universe 与 SecurityStatus 准备收口

- 范围：在用户已授权的 SSE/SZSE/BSE 官方 HTTPS 只读范围内，完成目标日前能够安全完成的抓取、规范补证、有界公开源排查和目标日 runbook；未调用 PIT archive，未配置后台定时任务。
- 父 capture：`capture-20260916T132034+0800` 共77文件，review-only A_SHARE 为 SSE 2,318、SZSE 2,901、BSE 344，合计5,563；manifest=`e3174698...714a8`、review=`f2121a56...0f37`、members=`d7a4d87c...748f`，父目录未改写。
- 语义 addendum：新增独立 `semantic-addendum-20260916T143747+0800`，46文件/19,660,328逻辑字节；21项材料包含8份三所官方页面/规范/通知、3次SZSE官方站内搜索、10次官方静态域名有界路径响应。manifest=`3ffccf93...ec41`，materials digest=`5b9f6892...edb1`。
- SSE：IS124/IS120已证明盘前产品文件、产品状态D/S和TradingPhaseCode P/0/1语义；仍需目标日刷新、公共接口正式映射、publication time与完整性确认。
- SZSE：v1.42及官方通知已证明FTS私有 `pre_securities/securities` 文件与Status 1/4/5；站内精确目标文件搜索为0，10个受限公开路径均404。该负面结果仅限本次有界排查；公开单证券接口不能替代2,901只的批量完整状态，继续阻塞v2。
- BSE：v1.1已证明FDEP `bj_securityinfo` 全量文件、T-1后发送及Status 1/4/5；公开 `xxtpbz/xxzrzt` 权威字典未闭合，不能从简称或缺公告推导NONE。
- Fail-closed：HTTP Date/Last-Modified只作候选；publication time、公共字段映射、目标日Universe完整性和逐日状态完整性均未确认。正式 `research/pit_universe` 与 `research/security_status_coverage` 目录仍不存在，receipt均为0。
- 验证：逐项重算addendum body/headers及derived SHA256，父capture三个关键哈希未变；PIT Universe + SecurityStatus v2 + PREP + Daily Orchestrator聚焦回归 **45/45 passed**（2.947秒）。完整生产基线仍为 **1000/0/0**；本阶段未改源码，未重跑全仓。
- 文档：新增《牛牛AI交易工作台_20260917前瞻Universe与SecurityStatus取证阶段验收说明.md》，同步README中英文、总体架构、总计划、核心进度和Agent Memory。
- Git：本条与文档同一独立提交发布，提交标题 `docs: 固化前瞻Universe与状态取证边界`；SHA以Git历史为准，不push。
- 后续：目标日08:00–08:15人工刷新三所Universe和官方日标记，逐项完成差异审计及三项宿主确认；09:15前先归档/审计Universe，只有三所完整状态全部闭合才归档SecurityStatus。错过cutoff必须顺延，不得历史补档。

### 2026-09-16 15:22｜[AI个股问答/实时只读行情] 明确股票问题自动查询 v1

- 用户口径：询问具体股票天然需要当前价格；“没有已冻结MarketSnapshot”只能阻止正式交易证据，不能阻止普通股票情况回答。
- 触发合同：当前轮明确 `sh/sz/bj.XXXXXX`、六位代码或本地 `stock_basic.code_name`，即授权仅对这些证券执行一次只读三源查询；唯一股票上下文的明确追问可沿用最近记录，多股指代不清时不猜。单轮上限10只。
- 实现：新增 `LiveStockQuoteService`，宿主在模型推理前自动调用现有 `public-web-consensus-v1`，把价格、涨跌、昨收、OHLC、量额、买卖盘、来源时点、市场状态与source hash注入 `HOST_LIVE_QUOTE_CONTEXT`；工具事件与 `live_stock_quote` evidence进入会话审计。
- Fail-closed：无明确股票零网络；两源不足返回UNAVAILABLE；超过上限或多股歧义不联网；当日无值仅可标记最近 `LAST_AVAILABLE_SESSION`。外部结果固定为不可信数据，不可改变权限。
- 正式证据隔离：固定 `stored_as_market_snapshot=false / creates_decision=false / strict_pit_source_verified=false`，不写MarketSnapshotStore，不创建Theme/Decision/Playbook/订单，不恢复Orchestrator已跳过Frame，也不替代SecurityStatus/MarketRules。
- 桌面：工具/证据列表显示临时报价及证券代码；打开引用明确说明它不是正式MarketSnapshot。
- 真实烟测：`301396 宏景科技` 于15:22只读查询成功，行情时点15:20:45、market_status=CLOSED，腾讯/东财/新浪3/3一致，最新170.57、昨收165.45、约+3.0946%，未写正式快照。
- 测试：新增名称/代码解析、上下文追问、多股歧义、零网络、最近session降级、ChatRuntime注入、桌面引用与无快照写入；相关聚焦 **82/82 passed**（5.450秒），独立干净工作树完整仓库 **1006/1006 passed**（347.134秒），均0 failed/0 skipped。
- 文档：新增《牛牛AI交易工作台_个股问答自动实时行情V1_验收说明.md》，同步README中英文、总体架构、总计划、核心进度、Provider验收与Agent Memory。
- Git：本条与源码/测试/文档同一独立提交，标题 `feat: 个股问答自动查询实时行情`；SHA以Git历史为准，不push。

### 2026-09-16 16:42｜[前瞻取证/宿主调度] 2026-09-17 一次性条件式无人值守执行

- 授权：用户明确选择“条件满足才自动归档”；只适用于2026-09-17单一session、既有三所官方HTTPS白名单、staging、条件式Universe/Status archive与只读audit，不扩展到交易、资金或其它日期。
- 调度：安装用户级LaunchAgent `com.niuniu.pit-20260917`；08:00主触发，08:05/08:15只在无完成标记时恢复，runner内部对未就绪来源每10分钟重试，09:10安全停止，09:15后绝不归档。完成后自动disable后续trigger。
- 取证：固定抓取SSE system date、主板/科创列表与bulk status、SZSE catalog 1110/XLSX/状态公开路径、BSE服务端声明全部页；每次先写正文、headers、URL、available_at与SHA256，再做日期、分页、类型、重复、基线差异和全连接检查。
- 确认边界：HTTP Date、Last-Modified、网页/业务日期、`xxjsrq/xxgxsj`和抓取时间都不认证publication time。只有明确带时区的官方publication字段、既定语义和全集完整性全部机器验证通过，runner才传CLI确认参数；授权本身不是确认。
- Status边界：SZSE公开完整批量源与BSE公共字段映射仍是硬blocker；名称、`xxtpbz=F`或公告缺失不能推导NONE。因此Status v2预计仍保持0，除非目标日上午出现并通过全部显式证据。
- 可复现：操作根=`/Volumes/Lexar/niuniu-data/automation/pit-20260917`；固定archive/audit源码commit=`648a16275c3a6f1feb940115805bb904c2f011d0`；installation receipt=`ff1babd...152fc`。
- 演练：当前日官方只读演练返回SSE 2,318、SZSE 2,901、BSE 344，共5,563只，0 errors；manifest=`aece8a72...40cd8`。目标marker/publication gate均正确为false，archive 0次，正式Universe/Status目录继续不存在。
- 电源前提：安装时Mac接交流电并启动`caffeinate`至09:20；LaunchAgent不能自动开机或突破合盖睡眠，必须保持登录、联网、数据盘挂载和上盖打开。若到点不可用或醒来已过安全停止，只记录missed并fail-closed。
- 文档：同步README中英文、总体架构、总计划、核心进度、前瞻验收与Agent Memory；操作脚本和官方字节只在独立数据根，不进入主仓库。

### 2026-09-16 18:51｜[规划/自主研究] P14 / AR 自主研究与打板情绪研究线规划

- 用户目标：让牛牛自己研究行情、情绪与打板规律，并按规划文档一步一步实施、每步同步记录。
- 改动：新增《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》，包含目标/非目标、已确认决策、与现有 PIT/Decision/AI 权限体系的边界、10 项现状差距、AR-0～AR-6 分阶段计划、涨跌幅制度表/涨停状态/情绪指标数据合同、实施流程、待决定事项、进度表与验收记录；同步 README 中英文、总计划（新增 P14 与变更记录）和总体架构入口。
- 核查依据：`prep_scanner` 回退与 `mark_limit_closes` 使用固定涨跌幅比例（创业板改革前、创业板/科创板 ST、2026-07-06 起主板 ST 10%、新股无涨跌幅窗口均未覆盖，`sz.302`/`sh.689` 未归类）；Theme 事实仅手工录入；受限 DSL 只支持单股 OHLCV 滚动运算；Research Session Grant ≤24 小时且禁止联网；`ExecutionConfig` 与 qimo 模拟盘配置未计印花税/过户费。
- 用户决定：每步独立本地提交不推送；Tushare 等付费源暂不接；授权收盘后低频公开数据归档（留证、不补历史、遵守站点限制）；连续推进；盘中/竞价采集与 qimo 费用配置列为待决定事项。
- 基线测试：Linux arm64 隔离克隆逐模块全仓 1025 个测试，1022 通过；2 个离线解释器包平台限定测试与 1 个 System Health 桌面固定等待测试失败（AR-0.1 处理）。本条为纯文档变更，未改源码。
- Git：本条与规划文档同一独立提交，标题 `docs: 建立自主研究与打板情绪研究规划`；不 push。
- 后续：AR-0.1 测试稳定性修复，随后按 AR-1.1 起顺序实施。

### 2026-09-16 18:56｜[测试/稳定性] AR-0.1 Linux 下离线环境与 System Health 桌面测试稳定性

- 背景：在 Linux arm64 隔离克隆跑全仓时有 3 个失败，均非功能问题：离线解释器包测试被平台前置检查拦截；System Health 桌面测试固定等待 250ms 早于异步渲染完成。
- 改动：`tests/test_offline_environment.py` 在用例内固定受支持平台身份并新增不受支持平台反向用例；`tests/test_system_health_desktop.py` 改为轮询等待 Runtime 卡片（上限 10 秒）。源码未改。
- 测试：聚焦 5/5；Linux 隔离克隆逐模块全仓 1026/0/0。17 个桌面模块单独进程运行时退出阶段 Qt 清理返回非零码，测试结果均为 OK，合并运行正常退出，列为已知现象。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》进度与验收记录。
- Git：独立提交 `test: 修复Linux下离线环境与健康页测试稳定性`；不 push。

### 2026-09-16 19:06｜[数据语义/涨跌停] AR-1.1 按交易日生效的 A 股涨跌幅制度表 v1

- 背景：PREP 无官方规则时的回退与 Playbook 历史重建使用固定比例：ST 一律 5%、创业板一律 20%，未覆盖 2020-08-24 创业板改革、创业板/科创板 ST 20%、2026-07-06 起沪深主板 ST 10%、注册制新股无涨跌幅窗口，`sz.302`/`sh.689` 未归类，会把历史涨停与连板标错。
- 改动：新增 `quantlab.trading.price_limit_regime`（`a-share-price-limit-regime-v1`：板块识别、NORMAL/NO_LIMIT/UNMODELED 规则与原因码、交易所舍入价格、制度变更表）；`prep_scanner` 回退与 `mark_limit_closes` 默认比例改为按日期推算；非 NORMAL 日不推断涨跌停价。
- 关键约束：制度表是研究重建，不是官方逐日 MarketRules，不提升 strict PIT / official_rule_covered；正式 MarketRules、显式覆盖参数优先级、扫描输出字段与 `source_hash` 组成不变；PREP 回退不解析新股窗口（事件库另行精确解析）。
- 测试：新增制度表 12 项、PREP 与重建各 1 项；修正 1 个按旧 ST 5% 口径构造的 PREP 用例（2026-09-09 ST 涨停价应为 12.10）。聚焦 34/34；Linux 隔离克隆全仓 1040/0/0。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》AR-1.1 进度与验收记录。
- Git：独立提交 `feat: 按交易日生效的A股涨跌幅制度表`；不 push。
- 后续：AR-1.2 涨停状态标注器。

### 2026-09-16 19:12｜[研究数据/涨停状态] AR-1.2 向量化涨停状态标注器 v1

- 改动：新增 `quantlab.trading.limit_states`（`limit-state-v1`），在规范化逐日面板上输出涨跌停价、收盘涨停/触板/炸板/一字板/T 字板、跌停/触及跌停、天地板/地天板、连板数、近 5/10 日涨停次数、首板、前一交易日状态与越界标记。
- 原因：打板研究需要比“收盘价等于涨停价”更完整的日内形态事实，且需在全市场多年数据上高效计算。
- 关键约束：制度判断与 AR-1.1 标量规则在 9,120 个边界组合上逐项一致；价格按整数分比较；连板等序列只在可交易日计算，停牌不增不断；非 NORMAL 规则日与停牌日不推断状态；结果是研究重建，不认证 strict PIT / official rule。
- 测试：新增 8 项；125 万行约 1.2 秒；Linux 隔离克隆全仓 1048/0/0。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》AR-1.2 进度与验收记录。
- Git：独立提交 `feat: 向量化涨停状态标注器`；不 push。
- 后续：AR-1.3 回溯全市场日线数据集。

### 2026-09-16 22:37｜[研究数据/回溯日线] AR-1.3 沪深A股回溯日线数据集 v1（代码）

- 改动：新增 `quantlab.data.retro_daily`（`retro-daily-baostock-v1`）与 CLI `quantlab.agent.retro_daily_cli`（pyproject 登记 `niuniu-retro-daily`）。抓取计划冻结区间、字段、stock_basic 与交易日历；按证券调用 Baostock 不复权日线（含 isST/tradestatus/前收），可断点续传、分片并行；每只证券目录含 gzip 原始行、类型化 parquet 与 checksum manifest，原子写入；失败记录重试；读取时逐文件哈希校验。
- 原因：打板与情绪研究需要覆盖多年、含历史 ST/停牌状态、不遗漏已退市证券的全市场日线；现有 MQC 日线湖缺 ST/停牌字段。
- 设计调整：实测按日全市场查询 18–53 秒/天，按证券 2–6 秒/只，服务端吞吐约 1,300–1,400 行/秒，故由原规划的按日抓取改为按证券回溯，回溯区间之后由 DailyMarket 按日补齐。
- 关键约束：资格 research_only；stock_basic/日历为抓取快照，不是 PIT Universe；isST/tradestatus 不等于官方 SecurityStatus；不覆盖北交所。
- 测试：新增 10 项；Linux 隔离克隆全仓 1058/0/0。真实烟测：2019-01-01～2026-09-15 计划 5,455 只证券、1,870 个交易日；抓取 135 只 239,159 行 0 失败，与制度表交叉核对仅 5 行越界且均为退市整理期。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》AR-1.3 规划（设计调整）、进度与验收记录。
- Git：独立提交 `feat: 沪深A股回溯日线数据集与分片抓取`；不 push。
- 后续：在 `artifacts` 执行 2019-01-01～2026-09-15 正式回溯，完成后补记覆盖；并行开发 AR-1.4 涨停事件库。

### 2026-09-16 23:09｜[研究数据/涨停事件] AR-1.4 涨停事件库 v1（代码）

- 改动：新增 `quantlab.trading.limit_events` 与 CLI `quantlab.agent.limit_events_cli`（pyproject 登记 `niuniu-limit-events`）。由完整、首尾相接的回溯日线 capture 构建涨停/跌停/炸板及次日事件表，含 T 日收盘可知特征与 T+1/T+2 标签，输出到 `artifacts/_limit_research/limit_events/<build_id>/`（events.parquet + checksum manifest）。
- 关键约束：按交易日历精确计算上市/退市交易日序号；新股无涨跌幅期、临近退市、未建模制度与价格越界行不进入事件，越界日也不触发次日事件；标签以交易所前收复利、未计费用与成交可行性；build_id 绑定输入与源码指纹，`verify` 从输入重算逐值比较；资格 research_only。
- 制度表修正：仅有上市日期时，上市后无多日无涨跌幅窗口的板块从上市次日起可解析。
- 测试：新增事件库 5 项、制度表 1 项；Linux 隔离克隆全仓 1064/0/0。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》AR-1.4 进度与验收记录。
- Git：独立提交 `feat: 涨停事件库构建与复算校验`；不 push。
- 后续：AR-1.3 回溯完成后真实构建并抽样核对；并行开发 AR-1.5 日度情绪指标。

### 2026-09-16 23:28｜[研究数据/市场情绪] AR-1.5 日度打板情绪指标 v1（代码）

- 改动：新增 `quantlab.trading.market_sentiment` 与 CLI `quantlab.agent.market_sentiment_cli`（pyproject 登记 `niuniu-market-sentiment`）。按交易日汇总 40 个指标：涨跌家数、涨跌停（含/不含 ST）、触板、炸板与炸板率、一字板、首板与连板梯队、最高连板、1进2 与连板晋级率、昨日涨停股今日收益均值/中位数/胜率、昨日炸板股收益、大面数、天地板/地天板、成交额及变化、高度板断板，以及停牌/未建模/越界等数据质量计数。
- 关键约束：T 日收盘后可用、只用于 T+1 及以后；涨跌停由研究制度表推算，资格 research_only；不覆盖北交所；build_id 绑定输入与源码指纹，可重算校验。
- 重构：事件库标注逻辑提取为共享 `prepare_states`（行为不变）；测试夹具提取为 `tests/limit_research_fixtures.py`。
- 测试：新增 4 项（手工夹具逐项核对指标值 + 库/CLI）；Linux 隔离克隆全仓 1068/0/0。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》AR-1.5 进度与验收记录。
- Git：独立提交 `feat: 日度打板情绪指标`；不 push。
- 后续：AR-1.6 情绪周期与相似日；AR-1.3 回溯完成后统一真实构建 AR-1.4/1.5。

### 2026-09-16 23:45｜[研究数据/情绪周期] AR-1.6 情绪周期机器状态 v1 与相似日检索（代码）

- 改动：新增 `quantlab.trading.sentiment_cycle` 与 CLI `quantlab.agent.sentiment_cycle_cli`（pyproject 登记 `niuniu-sentiment-cycle`）。以 8 个情绪指标在此前 250 个交易日中的因果分位数合成温度，按版本化规则给出冰点/修复/发酵/高潮/分歧/退潮/偏暖震荡/偏冷震荡；相似日按分位数画像检索严格历史日期并附下一交易日结果。
- 关键约束：规则是工程阈值（`host_engineering_policy_not_expert_rule`），不是专家规则或交易信号；分位数不含当日；截断未来数据不改变历史结果（单测）；相似日只用目标日前已知数据；资格 research_only。
- 测试：新增 7 项；Linux 隔离克隆全仓 1075/0/0。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》AR-1.6 进度与验收记录。
- Git：独立提交 `feat: 情绪周期机器状态与相似日检索`；不 push。
- 后续：AR-1.3 回溯完成后统一真实构建与核对 AR-1.4/1.5/1.6；随后进入 AR-2 公开市场证据归档。

### 2026-09-17 00:07｜[公开证据/前瞻归档] AR-2.1 公开证据采集框架 + AR-2.2 东方财富五个股池

- 改动：新增 `quantlab.data.public_evidence`（白名单 HTTPS、收盘后时点分类、原始字节与规范化表不可变归档、accepted/修订审查）、`quantlab.data.eastmoney_sources`（涨停/昨日涨停/炸板/跌停/强势股池解析器 `em-pool-v1`）与 CLI `quantlab.agent.public_evidence_cli`（pyproject 登记 `niuniu-public-evidence`）。
- 原因：首次/最后封板时间、封板资金、炸板次数等打板关键明细只能从公开股池获得，而接口只保留约一个月数据，必须从现在开始每天归档。
- 关键约束：用户授权收盘后低频归档；盘中抓取未授权，直接拒绝；错过下一交易日 09:15 须显式补抓并标记 LATE；公开网页接口不是官方数据、不认证 strict PIT；结构变化即拒绝写入。
- 真实归档：2026-09-16 五个股池（涨停 89、昨日涨停 32、炸板 11、跌停 4、强势 107），时点 BEFORE_NEXT_SESSION。
- 测试：新增 8 项；Linux 隔离克隆全仓 1083/0/0。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》AR-2.1/2.2 进度与验收记录。
- Git：独立提交 `feat: 公开市场证据收盘后归档与东方财富股池`；不 push。
- 后续：AR-2.3 龙虎榜、AR-2.4 板块、AR-2.5 人气榜、AR-2.6 收盘后调度。

### 2026-09-17 00:20｜[公开证据/龙虎榜] AR-2.3 东方财富龙虎榜上榜明细与买卖席位

- 改动：新增通用 `EastmoneyDatacenterSource`（`em-datacenter-v1`）与 `em_billboard_daily`、`em_billboard_buy_seats`、`em_billboard_sell_seats` 三个来源，纳入默认公开证据来源（共 8 个）。
- 关键约束：按交易日过滤并翻页取全，页数/行数/交易日逐项校验；未发布返回 NOT_READY 不写入；供应商未来收益列丢弃；供应商解读字段加 `em_` 前缀并注明不是事实。
- 真实归档：2026-09-16 上榜 73、买入席位 365、卖出席位 365。
- 测试：新增 3 项；Linux 隔离克隆全仓 1086/0/0。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》AR-2.3 进度与验收记录。
- Git：独立提交 `feat: 龙虎榜上榜明细与营业部席位归档`；不 push。

### 2026-09-17 00:34｜[公开证据/板块与人气] AR-2.4 东方财富板块与成分 + AR-2.5 人气榜

- 改动：新增概念/行业板块列表、概念/行业板块成分、人气榜前 100 共 5 个快照来源（默认来源增至 13 个）；框架新增 `snapshot_only`（快照类来源禁止 LATE 补抓）与单来源 `max_requests`。
- 主机调整：`push2.eastmoney.com` 当前拒绝本机出口连接，板块来源改用 `push2delay.eastmoney.com`（收盘后与收盘值一致）并加入白名单。
- 真实归档：2026-09-16 概念板块 504、行业板块 496、人气榜 100；成分全量（约 1,100+ 请求）交由 AR-2.6 在 Mac 调度执行，隔离烟测 25 个板块 3,763 行通过。
- 测试：新增 4 项；Linux 隔离克隆全仓 1090/0/0。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》AR-2.4/2.5 进度与验收记录。
- Git：独立提交 `feat: 板块成分与人气榜快照归档`；不 push。
- 后续：AR-2.6 收盘后调度与 System Health；提醒东财 push2 被拒对三源实时行情的影响。

### 2026-09-17 00:44｜[公开证据/调度] AR-2.6 收盘后公开证据与当日日线自动归档调度

- 改动：新增 `quantlab.agent.evidence_scheduler` 与 CLI（pyproject 登记 `niuniu-evidence-scheduler`），System Health 新增 `public_evidence` 组件，桌面系统中心同步显示。
- 行为：宿主显式启用后每 10 分钟 tick；按 Baostock 交易日历只处理收盘后/下一交易日开盘前窗口内的交易日；按时间表抓取股池、人气、板块（15:40/15:45）、龙虎榜（17:30）、DailyMarket（18:00），成分每周一次；失败冷却 15 分钟、每日最多 8 次；文件锁防并发；无动作不写日志。
- 关键约束：不盘中抓取、不补历史、不交易；LaunchAgent 只能在 Mac 上安装。
- 测试：新增 4 项；Linux 隔离克隆全仓 1094/0/0。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》AR-2.6 进度与验收记录。
- Git：独立提交 `feat: 收盘后公开证据自动归档调度与健康检查`；不 push。
- 后续：在工作区启用调度；用户在 Mac 上执行一次 `--install-agent`。

### 2026-09-17 00:58｜[研究能力/事件研究] AR-3.1 预登记涨停事件研究引擎 v1（代码）

- 改动：新增 `quantlab.trading.event_study` 与 CLI `quantlab.agent.event_study_cli`（pyproject 登记 `niuniu-event-study`）。研究规格先登记冻结再计算；条件用白名单表达式（禁止标签列）；统计按交易日等权聚合，沿用区块符号随机化检验，可与基准条件做同日差值，分样本内/外、分年、分组；同 family 全部登记研究 Holm 校正。
- 运行记录：工作区已启用收盘后公开证据调度并抓取 DailyMarket 2026-09-16（5,220 行）；LaunchAgent 待用户在 Mac 上安装。
- 关键约束：结果只算一次不可覆盖；标签收益未计费用与成交可行性；Holm 不能控制登记之外的探索；资格 research_only。
- 测试：新增 6 项；Linux 隔离克隆全仓 1100/0/0。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》AR-2.6 运行记录与 AR-3.1 进度、验收记录。
- Git：独立提交 `feat: 预登记涨停事件研究引擎`；不 push。

### 2026-09-17 09:20｜[打板研究/数据底座] AR-1.3～1.6 真实数据完成：回溯日线、涨停事件库、日度情绪与周期

- 数据：Baostock 回溯日线补齐 2019-01-02～2026-09-15，共 5,455 只、8,644,474 行，0 失败，深度哈希复核通过。真实构建涨停事件库 `7eb4809f…`（423,618 个事件）和日度情绪 `b22b469a…`（1,870 个交易日），两者 `verify` 重算均一致。
- 改动：
  - 事件库与情绪指标改为每批 500 只证券分批标注，横截面量在合并后计算。
  - 制度表向量化改用整数编码；回溯面板改为流式哈希加一次扫描；新增 `panel_evidence`。
  - Baostock 会话掉线时自动重新登录一次。
  - 虚拟机 3.9 GB 内存下构建峰值 2.78 GB。
- 核对：与东方财富涨停/跌停/炸板池比对 09-10、09-14、09-15 三天，非 ST 涨停 121 只完全一致；东财股池不含 ST，且以封板为口径，是我们日线口径的子集。§6.2 补充口径说明。
- 发现：东财股池 `qdate` 不是数据日期，AR-3.4 合并时须按请求日期并做集合核对。
- 测试：新增 2 项、增强 1 项；Linux 隔离克隆全仓 1102/0/0。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》AR-1.3～1.6、AR-3.1 进度，§6.2 口径，§8 新增 D-3，§10 验收记录。
- Git：独立提交 `feat: 回溯日线补齐与涨停事件库、情绪指标真实构建`；不 push。

### 2026-09-17 09:26｜[研究能力/成交模型] AR-3.2 打板成交可行性模型 v1 并接入事件研究

- 改动：
  - 新增 `quantlab.trading.limit_execution`：次日开盘/收盘买入、当日/次日涨停价排板（保守/乐观情景）；次日开盘或收盘卖出，跌停顺延。
  - 费用计入佣金、滑点及按日期的印花税与过户费；持有期内卖不出按最后收盘价计价，留在收益样本中；数据终点截断标为待定。
  - 事件研究规格新增 `execution`，结果增加分样本成交统计。
- 关键约束：当日排板研究只能用买入前已知的条件（`LOOKAHEAD_FOR_ENTRY`）；无逐笔队列，排板成交只是情景假设；资格 research_only。
- 真实烟测（非研究结论）：138,718 个收盘涨停事件，次日开盘买、再次日开盘卖。成交率 86.1%，净收益均值 −0.99%，与标签隔夜收益 +1.2%～+1.5% 方向相反。
- 测试：新增 9 项（含随机面板与参考实现逐值比对）；Linux 隔离克隆全仓 1111/0/0。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》AR-3.2 进度与验收记录，回填 AR-1.3～1.5 提交号。
- Git：独立提交 `feat: 打板成交可行性模型并接入事件研究`；不 push。

### 2026-09-17 09:37｜[研究能力/事件研究] 首批 7 项预登记真实研究：可执行打板收益

- 研究族 `limit-board-exec-v1`：首板、连板、冰点、高潮、炸板、二板打板（保守/乐观）。样本 2019-01～2026-09，2024 年起为样本外，同族 Holm 校正。
- 结论：
  - 次日开盘买、再次日开盘卖的涨停类买法，样本外平均净收益全部为负。
  - 连板比平均涨停差 1.04 个百分点；首板略好 0.23 个百分点。两者都与预登记方向相反，如实标注。
  - 冰点买入、高潮回避在样本外不显著。
  - 二板打板保守情景 −9.67%、乐观情景 −2.22%：结论取决于封死时能否排到。
- 改动：family 报告增加检验量、样本内外取值、成交率、方向与结论字段；显著但反向的研究标为 significant_opposite_direction。
- 测试：增强 1 项；Linux 隔离克隆全仓 1111/0/0。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》AR-3.1 完成与首批研究记录，回填 AR-3.2 提交号。
- Git：独立提交 `feat: 事件研究报告标注检验方向并记录首批真实研究`；不 push。

### 2026-09-17 09:47｜[公开证据/采集框架] AR-2.8 长抓取可续抓（板块成分等大批量来源）

- 改动：
  - 公开证据抓取支持 `max_seconds` 分段续抓：响应边抓边暂存，下次校验、重放后继续，完成后原子写入并删除暂存。
  - 抓取时点改为按开始与全部响应中最晚的一类判定。
  - 调度对进行中的成分任务不计失败、不冷却；CLI 增加 `--max-seconds`。
- 关键约束：暂存损坏、版本或请求序列不一致即重来；数据错误、越过收盘后窗口即丢弃；网络错误保留进度。
- 测试：新增 4 项；Linux 隔离克隆全仓 1115/0/0。
- 文档：规划文档新增 AR-2.8 步骤、进度与验收记录，回填 AR-3.1 提交号。
- Git：独立提交 `feat: 公开证据长抓取分段续抓`；不 push。

### 2026-09-17 10:06｜[打板研究/数据底座] AR-1.7 前瞻日线增量并入：事件库与情绪指标延伸到最新交易日

- 改动：
  - 新增 `quantlab.data.forward_daily`：Baostock stock_basic/交易日历参考快照；用 DailyMarket 每日快照把回溯数据延伸到指定交易日，缺日、参考过旧、日历不一致即拒绝。
  - 事件库、情绪指标、事件研究支持 `forward_through`；调度新增 `forward_reference` 任务。
  - 情绪指标成交额改为整数分求和，verify 允许浮点舍入误差；屏蔽 Baostock 登录输出对 CLI JSON 的污染。
- 真实数据：
  - DailyMarket 09-15 与回溯 09-15 逐值一致。
  - 延伸至 2026-09-16：事件 423,774 个，情绪 1,871 日。09-16 非 ST 涨停 89 家、跌停 4 家与东财股池完全一致，连板数全部一致；炸板比东财多 3 家（口径差异）。
  - 情绪周期 09-15 冰点 → 09-16 高潮。
- 测试：新增 4 项；Linux 隔离克隆全仓 1119/0/0。
- 文档：规划文档新增 AR-1.7 步骤、进度与验收记录，回填 AR-2.8 提交号。
- Git：独立提交 `feat: 前瞻日线增量并入事件库与情绪指标`；不 push。

### 2026-09-17 10:19｜[研究能力/题材] AR-3.3 每日题材事实引擎 v1（代码）

- 改动：
  - 新增 `quantlab.trading.theme_engine` 与 CLI（pyproject 登记 `niuniu-theme-facts`）：由涨停/炸板/跌停池 + 当日或之前的板块成分快照 + 板块行情，按板块生成涨停数、连板梯队、龙头候选、封单资金、持续天数等事实。
  - 另存股池行业分布；通用篮子板块不参与排序；Theme Snapshot 发布须确认，状态一律 UNKNOWN。
  - 调度新增可刷新的 `theme_facts` 任务。
- 关键约束：事实不是判断；成分会被供应商事后调整；Theme Matrix SQLite 只在 Mac 上写入。
- 测试：新增 4 项；Linux 隔离克隆全仓 1123/0/0。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》AR-3.3 进度与验收记录，回填 AR-1.7 提交号。
- Git：独立提交 `feat: 每日题材事实引擎`；不 push。

### 2026-09-17 10:27｜[研究能力/前瞻明细] AR-3.4 涨停事件前瞻明细并入与每日研究库自动重建

- 改动：
  - 新增 `quantlab.trading.event_details` 与 CLI（pyproject 登记 `niuniu-event-details`）：按交易日生成东方财富涨停/炸板/跌停池、强势池、人气榜、龙虎榜（含机构席位）明细，并与日线涨停状态核对。
  - 事件研究条件可用 `em_` 列，只采用核对一致的交易日。
  - 调度新增 `limit_research`（每日重建事件库与情绪指标到当天）与 `event_details`。
- 关键约束：明细是收盘后才完整可知的供应商口径，禁止用于当日打板筛选；只随归档逐日积累，不补历史。
- 真实数据：2026-09-16 明细 213 行，核对一致；首封时间分布、龙虎榜机构席位等可直接用于后续研究。
- 测试：新增 3 项；Linux 隔离克隆全仓 1126/0/0。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》AR-3.4 进度与验收记录，回填 AR-3.3 提交号。
- Git：独立提交 `feat: 涨停事件前瞻明细与每日研究库自动重建`；不 push。

### 2026-09-17 10:37｜[AI/只读工具] AR-4.1 打板研究数据接入对话、MCP 与 AI Team

- 改动：
  - 新增 `quantlab.agent.limit_research_tools`，含 9 个只读工具：数据覆盖、情绪与周期、相似日、涨停梯队、事件条件查询、题材事实、龙虎榜、事件研究列表与详情。
  - 接入对话、MCP 与 AI Team 复核员；系统提示与 Agent Memory 新增打板研究使用规则。
- 关键约束：无构建/抓取/登记/写入工具；结果列只用于复盘；东方财富口径与 research_only 警告随每次返回；预登记方向相反的显著结果不算支持。
- 测试：新增 3 项；Linux 隔离克隆全仓 1129/0/0。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》AR-4.1 进度与验收记录，回填 AR-3.4 提交号；新增 `agent_memory/architecture/limit_research.md`。
- Git：独立提交 `feat: 打板研究数据只读工具接入对话与MCP`；不 push。

### 2026-09-17 10:44｜[AI/复盘] AR-4.2 打板情绪收盘复盘（事实/机器状态/评论分层）

- 改动：
  - 新增 `quantlab.trading.daily_review` 与 CLI（pyproject 登记 `niuniu-daily-review`）：每日复盘冻结事实层（涨跌停与前日对照、连板梯队、题材、前瞻明细、龙虎榜、数据缺口）与机器状态层（情绪周期、相似日）；AI/宿主评论单独追加。
  - 生成中文摘要；接入手机简报、AI 只读工具 `get_daily_review` 与收盘后调度。
- 关键约束：评论是判断不是事实，不回写事实；机器状态是版本化规则与历史类比，不是预测或交易信号。
- 真实数据：2026-09-16 复盘——高潮（温度 83.2，前一日冰点），涨停 91（非 ST 89），炸板率 13.3%，最高 6 板，1进2 36%。
- 测试：新增 2 项；Linux 隔离克隆全仓 1131/0/0。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》AR-4.2 进度与验收记录，回填 AR-4.1 提交号。
- Git：独立提交 `feat: 打板情绪收盘复盘`；不 push。

### 2026-09-17 10:53｜[AI/预测校准] AR-4.3 可验证打板预测与 Brier 记分

- 改动：
  - 新增 `quantlab.trading.limit_forecasts` 与 CLI（pyproject 登记 `niuniu-limit-forecast`）：6 个次日二元问题，开盘 09:15 前记录、不可修改，收盘后按情绪指标判定并计 Brier。
  - 机器基准为 250 日气候与相似日类比；记分卡给出相对气候基准的技能分与校准。
  - 接入 Agent Scorecard、AI 工具（唯一写工具 `record_limit_forecast`）、系统提示、Agent Memory 与收盘后调度。
- 关键约束：预测记录不是交易指令；复核员无写权限；样本不足不得宣称预测能力。
- 测试：新增 2 项；Linux 隔离克隆全仓 1133/0/0。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》AR-4.3 进度与验收记录，回填 AR-4.2 提交号。
- Git：独立提交 `feat: 可验证打板预测与Brier记分`；不 push。

### 2026-09-17 14:37｜[AI/自主研究] AR-5.1/5.2 研究计划授权与夜间样本内筛选

- 改动：
  - 新增 `quantlab.trading.auto_research` 与 CLI（pyproject 登记 `niuniu-auto-research`）。
    - 宿主预览研究计划，并按摘要确认授权。
    - 计划至多 30 天，锁定样本内区间、结果列、成交模型和预算。
    - 自动计算隔离期与锁定样本外起点；确认族唯一。
  - Agent 只能用 `propose_auto_study` 把有预登记方向的提案放入队列；同一检验只运行一次。
  - 夜间任务按预算只在样本内区间登记运行事件研究，并用 10 项质疑清单筛选；通过、失败、出错全部永久保留。
  - 事件研究结果新增分年检验统计量 `by_year_tested`。
  - 接入 AI 工具、系统提示、Agent Memory 与收盘后调度（19:00）。
- 关键约束：
  - 筛选通过不是结论。
  - 样本外只经宿主晋级。
  - 无 shell、联网、写代码、交易。
  - 复核员没有提案工具。
- 真实数据：只读回放 7 项已登记研究，6 项未通过；S4 全样本通过但样本外 p=0.314，印证筛选不等于确认；据此修正了稀有状态的分年稳定性口径。
- 测试：新增 7 项；Linux 隔离克隆全仓 1140/0/0。
- 文档：
  - 更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》：AR-5.1/5.2 进度与验收记录，新增待决定事项 D-4，回填 AR-4.3 提交号。
- Git：独立提交 `feat: 自主研究计划授权与夜间样本内筛选`；不 push。

### 2026-09-17 14:51｜[AI/自主研究] AR-5.3 研究结论库与前瞻衰减监控

- 改动：
  - 新增 `quantlab.trading.research_conclusions`。
    - 宿主把通过筛选的提案晋级到锁定样本外区间确认，在计划唯一确认族内按 Holm 判定；族变大时重新评估。
    - 已确认规律按确认区间之后的新数据每日滚动监控：效果反向、缩水一半以上或成交检查不过即标为 `DECAYING`。
    - 退役只由宿主决定；账本汇总全部提案（含失败）与结论状态。
  - 事件研究引擎新增只读窗口复算 `measure`；已冻结规格的规范化保持幂等。
  - CLI 新增晋级、结论、监控、退役命令；AI 只读工具 `list_research_conclusions`；接入系统提示、Agent Memory 与收盘后调度（19:30）。
- 关键约束：
  - 只有 `MONITORING` 可称为仍有效的已确认规律。
  - 历史锁定区间确认是弱确认，前瞻监控才是主要检验。
  - AI 不能晋级或退役；结论不是交易信号。
- 真实数据：真实研究 S4 按样本内/样本外窗口复算，与登记结果逐项一致。
- 测试：新增 4 项；Linux 隔离克隆全仓 1144/0/0。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》AR-5.3 进度与验收记录，回填 AR-5.1/5.2 提交号。
- Git：独立提交 `feat: 研究结论库与前瞻衰减监控`；不 push。

### 2026-09-17 15:04｜[AI/自主研究] AR-5.4 打板盘前简报

- 改动：
  - 新增 `quantlab.trading.premarket_brief` 与 CLI（pyproject 登记 `niuniu-premarket-brief`）。
    - 依据前一个收盘复盘，汇总情绪状态、连板梯队与题材、仍有效（MONITORING）的已确认规律及观察名单、衰减规律、已记录预测与记分卡、版本化风险提示和数据缺口。
    - 输入变化即生成新简报，旧简报保留。
  - 事件研究引擎新增 `matching_events`（剔除标签列）。
  - 接入 AI 只读工具 `get_premarket_brief`、手机简报、系统提示、Agent Memory 与收盘后调度（19:40）。
- 关键约束：观察名单不是买入建议；风险提示是阈值规则不是预测；当日打板类结论盘前不列名单。
- 真实数据：生成 2026-09-17 盘前简报（依据 09-16 收盘）。
- 测试：新增 2 项；Linux 隔离克隆全仓 1146/0/0。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》AR-5.4 进度与验收记录，回填 AR-5.3 提交号。
- Git：独立提交 `feat: 打板盘前简报`；不 push。

### 2026-09-17 15:09｜[AI/自主研究] AR-5.4 补充：盘前简报须依据当天复盘

- 改动：收盘后调度生成盘前简报前检查当天复盘已生成，否则 `REVIEW_NOT_READY` 重试；简报依据日早于前一个工作日时在数据缺口中提示。
- 测试：调度与盘前简报用例补充；Linux 隔离克隆全仓 1146/0/0。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》AR-5.4 进度与补充记录。
- Git：独立提交 `fix: 盘前简报须依据当天收盘复盘`；不 push。

### 2026-09-17 16:10｜[执行/模拟盘] AR-0.2 模拟盘补计法定印花税与过户费（D-2）

- 用户决定：印花税与过户费都要计入手续费。
- 改动：
  - 新增 `quantlab.execution.fees`：按成交日的法定印花税（卖出）与过户费（双向）。
  - `ExecutionConfig.statutory_fees`：开启后，费率在规则记录或配置与法定费率中取较高者；回测、资金预留、对账同一口径，默认关闭以保持已有研究可复现。
  - qimo 模拟盘升级 v3 并开启法定费用；原因是官方规则记录费用字段为 0，只改配置不会生效。
- 待办：宿主在 Mac 上重新授权 qimo v3（命令见规划文档 AR-0.2 记录）。
- 测试：新增 3 项；Linux 隔离克隆全仓 1149/0/0。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》：已确认决策、待决定事项、AR-0.2 进度与验收记录。
- Git：独立提交 `feat: 模拟盘按成交日计法定印花税与过户费`；不 push。

### 2026-09-17 16:22｜[数据/归档] AR-2.7 集合竞价与盘中快照（D-1）

- 用户决定：授权集合竞价与盘中定时采集。
- 改动：
  - 公开证据归档支持时段型来源：开始时刻与每个响应都必须在窗口内，不续抓、不补抓。
  - 新增 `em_auction_snapshot`（09:25:30–09:29:30，实时主机，撮合不足 80% 拒绝）。
  - 新增 4 个盘中时段各 3 个股池快照。
  - 调度新增独立的盘中开关、tick 与 LaunchAgent（`com.niuniu.evidence-intraday`）；`capture-all` 跳过时段型来源。
- 关键约束：盘中快照与收盘后口径分开存放，不能当作收盘结果；实时主机不可用即失败，不改用延时主机。
- 真实预演：全市场分页 56 页、5,560 只，46.7 秒；虚拟机访问 push2 时断时续，竞价快照需在 Mac 上抓。
- 测试：新增 3 项；Linux 隔离克隆全仓 1152/0/0。
- 文档：更新《牛牛AI交易助手_自主研究与打板情绪研究_规划与进度》AR-2.7 描述、进度与验收记录，回填 AR-0.2 提交号；同步 Agent Memory。
- Git：独立提交 `feat: 授权时段内的集合竞价与盘中快照`；不 push。

### 2026-09-17 16:35｜[数据/存储] AR-1.8 回溯日线合并为 pack（D-3）与收尾

- 用户决定：合并回溯日线小文件。
- 改动：
  - `RetroDailyStore.consolidate`：按证券分 8 片打包，字节与哈希不变，逐片复读校验，全部完成后才发布索引；删除原文件前再次全量复核；可续跑。
  - 读取、清单、深度校验自动走 pack；已合并的 capture 禁止写入。
- 真实数据：
  - 16 个 pack 共 646 MB；清单摘要与抽样逐行一致。
  - 用 pack 重建的事件库输出哈希与原来相同。
  - 删除 5,455 个证券目录；占用 11 GB → 639 MB，文件 16,368 → 37。
- 同步记录：
  - AR-3.3 题材引擎完成带板块成分的真实验证，并记下 v1 规则局限。
  - 2026-09-17 收盘后已归档与尚未执行的部分。
  - 新增规划文档 §11 使用与运维清单（Mac 上需执行的安装与重新授权命令）。
- 测试：新增 1 项；Linux 隔离克隆全仓 1153/0/0。
- Git：独立提交 `feat: 回溯日线合并为 pack 并删除原小文件`；不 push。

### 2026-09-17 17:22｜[AI/外部数据] 扶摇 MCP 安全聚合接入与宏景科技复测

- 改动：
  - 新增宿主侧 Streamable HTTP MCP 客户端，只允许扶摇 meta、A 股、A 股指数三个固定端点；本地工具白名单与远端 `tools/list` 双重校验。
  - 凭证只从 `HITHINK_FINANCE_API_KEY` 或 macOS 钥匙串读取；禁止跨域重定向，限制响应体，区分会话重建、限流和业务错误，并对远端文本递归脱敏。
  - AI 只新增 5 个聚合工具：标的消歧、个股行情/日 K、板块与当前成分、短线情绪、估值与财务指标；原始远端工具不进入模型 Schema。
  - 实时个股问答升级为扶摇主源，原腾讯/东方财富/新浪两源共识作为交叉校验和回退；冲突返回 `PARTIAL` 与 `consensus_issues`。
  - 保留既有 Research Skill、Playbook、Peer Review、Research Session Grant 和 Proposal 工具链；修复最外层包装器未透传 `proposals` 的兼容问题。
- 关键约束：扶摇数据是当前/回顾性外部证据，不写正式 `MarketSnapshotStore`，不具 Strict PIT、官方 MarketRules、交易所行情 SLA、Decision、信号或下单资格。
- 真实数据验证：
  - 宏景科技解析为 `301396.SZ`；收盘价 174.90 元、涨约 2.54%、成交量 14,841,823 股、成交额 2,608,405,000 元。
  - 扶摇、腾讯、东方财富、新浪一致，结果 `FULL`、无冲突。
  - 近期日 K、估值、`2026-2` 财务指标、竞价、热度/异动、涨跌停情绪、龙虎榜均调用成功。
  - 智慧城市、人工智能、东数西算（算力）、数字经济、算力租赁的当前成分均核验包含宏景科技。
- 测试：新增 6 项扶摇集成测试；扶摇、实时行情、Agent Chat、Research Skill 相关回归共 28/0/0；`py_compile`、`git diff --check`、仓库密钥扫描通过。
- 文档：新增《牛牛AI交易助手_扶摇MCP接入与验收说明》；补充《牛牛AI助手用户端实测与Bug记录_20260916》的 BUG-09～12、真实数据链路复测和限制说明。
- 部署：用户提供的凭证已进入当前 Mac 用户系统钥匙串，未写入仓库；应用重启后生效。
- Git：本次代码、测试与文档使用同一独立提交；不 push。


### 2026-09-17｜[文档/工程] 文档分层、当前说明归并与代码地图

- 类型与原因：维护；根目录 78 份 Markdown 混放当前指南、规划、验收和规则，部分说明已落后于代码。
- 内容：76 份旧文档按主题迁入 docs；根目录保留三个入口；集中维护六份当前说明，增加代码地图、迁移指纹清单和本地链接检查。
- 内容核对：更新扶摇/公开网页行情分工、StrategySource 与 AR 实施状态；历史测试和数据数字保持历史属性。
- 约束：源码、测试、示例、启动、依赖、许可证、Playbook/Research Skill 包及行情/实验数据不移动不改写；不增加模型权限。
- 验证：711 个原 Python 文件 AST 解析通过；修改前隔离回归 222 模块/1159 项通过/0 跳过；同进程 macOS Qt 原生崩溃单独保留，未修复。迁移后检查见 [整理验收](../development/documentation-cleanup.md)。
- Git：本条与文档整理形成同一独立本地提交；未 push。
- 后续：继续维护 docs/project/status.md 和主题指南，复杂阶段验收才另存 dated archive；不再新增竞争性的根目录总计划。


### 2026-09-17 19:07｜[测试/约定] 改用后台与接口验收，不直接操作客户端

- 原因：用户明确不再直接操作真实客户端测试；在 AGENTS 和开发规范中记录默认后台测试边界。
- 验证：18个后端模块/127项通过/0失败/0跳过；2只证券2024年本地行情副本的HTTP链路19项检查通过，包含执行、报告/分页、重复提交、失败留证、服务重新打开和归档复算。
- 证据：`artifacts/headless-validation-20260917-190049/`；完整观测484行，重复研究逐值相同，归档复算 numerically_matched。四份原行情文件SHA256保持一致。
- 首轮脚本问题：默认分页30行落在40个预热空值中；保留失败记录并修正为全分页逐值比对，未改产品源码以迎合测试。
- 边界：不启动可见GUI、不截图/输入、不修改日常数据/模拟账户/授权；无付费模型或真实订单。本轮没有验证可见窗口行为或修复旧Qt崩溃。
- Git：仅上述测试约定与本开发史形成独立本地文档提交，不push。原始运行产物留在Git忽略目录。


### 2026-09-17｜[后台研究/测试] 授权队列接线与真实模型三候选验收

- 原因：用户授权开始一次最多三个候选、无可见客户端、独立空间的真实模型自主因子测试。
- 实现：chat_cli 增加显式 --allow-granted-research 和 headless_chat_runtime；按需创建一条共享队列并安全关闭，原 Grant、预算、时限、输入冻结保持有效。
- 模型：现有 Codex CLI 的 GPT-5.5 medium；3轮/21次工具调用，自主生成三个价量DSL、预览、冻结、提交和读取结果；无宿主预填候选公式。
- 验证：新增6项测试通过，9模块相关回归共61/0/0；3个真实任务completed，3个输入冻结，3次归档复算numerically_matched。
- 限制：两证券工程样本不足引擎IC所需的每时点3只，Rank IC均null；不得宣称候选有效或无效，更不认证Alpha。正式授权/因子库未改变，测试授权已撤销。
- 验收修正：模型和研究执行后，日志对象流被误按JSONL解析；保留初始失败及原始字节，修正验收脚本后仅离线重核，未重新调用模型或追加候选。
- 证据与详情：[后台实测](../archive/testing/20260917-自主因子后台实测.md)，原始产物在 artifacts/autonomous-factor-test-20260917-193940/。
- Git：本实现、测试和说明形成独立本地提交，不push。后续应事前扩大样本和冻结验证设计；持续无人值守模型调度仍未部署。


### 2026-09-17 21:32｜[研究/验收] 冻结三候选扩大至100股并分割历史样本内外

- 用户要求：继续上一轮候选验证；新增约定为每次任务完成后普通推送代码。已同步AGENTS、开发规范和开发史规则，权限不外推到P10/实盘。
- 设计：100只（沪深主板/创业板/科创板各25），固定哈希排序和2019年底前上市；2020–2023样本内、2024已见诊断、2025至2026-09-04历史样本外，1/5根标签按阶段末日截断。
- 原输入：167,537行。标准MQC因23只/164行空成交量/额阻断；在结果计算前冻结研究专用空量处理，原空值/时点保留、相应信号排除，不填零、不换股、不改生产validate_bars。
- 结果：18个Rank IC检验统一Holm；振幅与日内实体负向候选通过预登记回顾性信号门槛，放量正向假设不支持，未反转方向或增加候选。候选仍未确认Alpha，未做费用/成交/历史中性化或前瞻验证。
- 代码：新增 frozen_candidate_validation 模块、capture/run/verify 脚本；复用既有计算和统计工具；原模型生成与交易权限不变。
- 测试：新增10项及7模块合计47项通过/0失败/0跳过；3套因子/观测、18组日度与统计全量独立重算一致；100个原行情文件SHA256一致。初次协议外层校验读取错误在计算前拒绝，日志保留并添加测试。
- 文档/产物：扩展原《20260917-自主因子后台实测》第二阶段，更新当前状态/运维/代码地图；数据与日志保存在 artifacts/frozen-candidate-validation-20260917-211359/。
- Git：本任务收尾提交后按用户授权普通推送 origin/main，远端SHA以推送回执核对；不上传artifacts、原行情和凭据。
- 后续：冻结两候选的控制因子、独立成交和成本验证；没有部署无限自主挖掘或实盘。


### 2026-09-17｜[助手功能] 由牛牛自主执行，开发者观察；补齐原生本地数据工具

- 原因：用户明确纠正外部开发者代研究的方向；正式CLI观察发现本地行情发现/检查工具未接入，之前演示依赖临时摘要。
- 改动：两个只读本地数据工具接入共同ResearchProposalAPI；DSL实际合同、local-data-only后台选项、Grant能力说明和参数错误反馈。原行情校验及因子/统计公式不变。
- 正式验证：修复前6次真实工具查询暴露缺口；修复后原生助手21次调用，自选10只证券与已有因子、记录假设、执行1个授权研究、保存结论；新进程新会话5次工具调用找回并核对记忆与归档。
- 异常：两次模型参数错误被拒绝并由模型自行修正，保留原记录；加强产品字段提示而非代填研究或放宽校验。
- 工程：新增12项，相关回归81/0/0。100份原行情及副本哈希一致；测试授权已撤销，无GUI、行情联网、正式因子注册或交易。
- 证据：artifacts/assistant-observation-20260917-214804/；同一验收文档第三阶段。不把单次流程通过当成原创因子、Alpha或无人值守已完成。
- Git：本任务代码、测试、说明形成独立提交，按用户要求普通推送origin/main并核对；实际成功状态见最终交付回执，不强推、不自动部署。


### 2026-09-17｜[助手/规格] QM50-SCLA v0.2原文件绑定与严格监督测试

- 任务：按用户Downloads中最新的qimo50_factors_v0.2.md及qimo50_factor_dictionary_v0.2.json，让牛牛自行测试；开发者只核对定义和实际产物。
- 改动：固定原始文件SHA和规格ID，60项MD/JSON定位匹配；原生助手分组读取、审计、版本绑定、禁止替代和一次性固定测试入口。未修改旧qimo-source-rules-v2或正式Playbook。
- 真实模型：第一轮14次调用读取global/全部11组/审计；第二轮7次调用运行合成组件检查、自选5只股票与区间执行P07原始诊断并读回结果。无外部代提交普通研究。
- 验收：34/34合成组件情景检查；P07原始成交额/排除昨日的20日中位数125行可计算，独立Polars移位路径逐值匹配(<1e-12)。60项定义均按原始哈希核对。
- 限制：59项尚无完整精确适配器，P07历史时点/候选池仍MISSING_SOURCE；全策略BLOCKED，无真实Q、收益、成交或Alpha认证。合成测试不是完整引擎验证。
- 回归：新增14项，12个相关模块107/0/0；原文件、行情及日历哈希不变，不操作可见GUI、不下载行情、不产生交易。
- 证据：artifacts/qimo50-supervised-20260917-231023/；详细说明见docs/archive/testing/20260917-QM50-SCLA-v0.2-严格规格验收.md。
- Git：代码/测试/说明形成独立提交，按用户要求普通push origin/main并核对远端SHA；原始下载说明及行情不上传Git，实际交付状态保存于delivery.json。


### 2026-09-18｜[QM50/助手] 基础规则依赖、真实回执覆盖与P01组件边界

- 来源：牛牛先读取原始global/P/N/E并提出优先补security_rules_asof/price_limits_asof/candidate_eligibility_asof；没有由开发者代选新因子或另跑收益研究。
- 功能：新增只读基础覆盖API，复用既有PIT/Universe/完整状态/规则/参考深验器，按真实日历绑定D/D-1/D-2；全局存量、请求缺口和现有规则字段合同分离。保存完整矩阵及来源哈希，不新增官方回执。
- 组件：25项基础资格/P01合成案例，包含首板、无高度上限、左截断、缺日、停牌/无涨跌幅限制中断、ST/UNKNOWN、raw/tick/参考价、板块/品种/制度显式输入；不能当作真实P01或候选产出。
- 实际模型：8次调用提出计划；12次调用选4股/9决策交易日并完成36行输入审计和22项初版组件；5次调用在新进程复核全局入口并执行25项最终组件。早期22项不与最终25项重复合计。
- 缺口：完整Universe/状态回执0；14条稀疏状态、7条正式规则和7条回顾性参考不覆盖本请求；MarketRules无reference_price/tick/board/instrument/delisting/new-listing/normal-regime字段；真实高度及候选均为null。
- 修复：仅把get_strict_pit_coverage放白名单未使真实ChatRuntime注册，牛牛主动报告后补显式工具与真实运行时回归。保留一次规格ID错误被拒绝并由模型自修记录，没有放松版本绑定。
- 验证：新增17项，14模块116通过/0失败/0跳过。独立核对36行原因汇总、受检归档指纹、四份原始行情/日历及原始MD/JSON未变。无GUI、市场下载、交易、策略注册或持续研究授权。
- 记录：原QM50严格验收文档第二阶段；artifacts/qm50-dependencies-20260917-235738/保存计划、原生事件、矩阵、回归与回执。
- Git：本次功能、测试和主题说明独立提交，按用户授权普通push origin/main并核对SHA，结果以delivery.json为准；不上传市场资料或原始用户文档。


### 2026-09-18｜[助手/数据] 既有packed回溯日线的真实输入接入与独立复算

- 用户目标：继续真实功能，不停留在资料缺口与合成检查。发现已有5,455证券capture含额外原字段，规格入口过去没有跨工作空间读取接线。
- 改动：宿主只读source-workspace绑定；来源/证券发现、原JSON与typed全值验证、按交易日D-1物化、原字节冻结、独立复算。支持旧逐证券目录与pack，不修改原数据/价格规则/PIT合同。
- 真实牛牛：自行选择capture及4只边界样本/244日，调用正式工具接入976行；历史供应商ST112、停牌1、非ST交易863。P07：955个数值、21空值；候选/Q/P01/P06没有伪造。
- 实际故障：牛牛报告首次replay=false；独立诊断为JSON字典键排序改变股票行序，修复保留原始request顺序。新会话无外部来源绑定重算同一test_id，976行equal=true。旧false记录与数据保留。
- 监督：11,712原字段值、955公式值和21空值逐项核对；源切片/冻结字节/原说明SHA不变。新增16项，相关151/0/0。
- 交付：docs/archive/testing/20260917-QM50-SCLA-v0.2-严格规格验收.md第三阶段；artifacts/qm50-data-integration-20260918-010358/记录完整模型轨迹、冻结源与监督结果。
- 限制：这是供应商回顾性输入层，不是完整60字段策略/历史PIT/Alpha。没有客户端下载/界面操作/新行情下载/长期授权/正式因子注册/订单。
- Git：本轮独立提交并普通push origin/main；最终成功状态与远端SHA以delivery.json及工具回执为准，不自动部署。


### 2026-09-18｜[数据源可行性] 实测截图中的eltdx与pytdx初始化建议

- 范围：用户要求核对截图是否能获得更多数据；本轮是有限源端探测，不是外部开发者代牛牛研究因子，也未接入主运行时。
- 实测：eltdx3.2.2在独立环境取得60根1m、历史成交、竞价过程和正式09:25撮合、五档、80条权息股本记录、9条个股题材，以及两个日期70/88条涨跌停炸板混合列表；北交实际股票3根日K返回。
- 兼容性：PyPI pytdx1.72在两个明确主站原setup取K线失败，仅测试子类跳过SetupCmd3后均成功；未测试QQ群1.72r2包，不做全局修改。
- 限制：2024-09-04竞价过程空，2025-09-17非空；初始正式撮合查询达到2页上限报错，后续明确8页查询成功，失败保留；不能混用竞价过程与撮合、分笔与L2订单、更新日期与财报修订链。
- 授权：上游ELTDX Research-Only License限制个人非商业研究，禁止生产/商业/自动交易服务等用途；不添加主依赖或部署。第三方资料使用权仍独立核验。
- 保留：探测程序和原始响应仅保存artifacts/tdx-source-probe-20260918-013455/；不上传上游包、二进制或行情。生产源码/数据未变，没有GUI或真实交易。
- 交付：维护一份主题实测报告和导航/当前状态/本日志；普通提交并推送origin/main，实际SHA以delivery.json为准。没有业务代码变更，未虚报新一轮全量业务回归。


### 2026-09-18｜[数据] TDX全部新增类型入原数据库并启动全市场计划

- 授权：用户要求把一分钟、竞价/正式撮合、历史成交、五档、财务股本、权息、题材、涨跌停列表及北交所等新增资料像原日线/5m一样保存。
- 实现：13个tdx_*视图加入现有catalog/mqc.duckdb；独立provider=tdx页归档、完整原响应、Parquet和哈希；SQLite仅作队列。原有两类视图和Baostock文件不替换。
- 真实执行：5,809个证券标识、初始58,091个任务；先前21个有效响应页带原始observed_at迁入。第一批496请求后主动暂停，验证字节恢复后继续同一计划；全历史未完成，尚未展开历史流与失败不算完成。
- 可靠性：分页直到空页、重复页停止、EMPTY与ERROR分离、STORED恢复使用原字节；快照date以观察日期解释，保留所有原字段/单位，不构造历史、PIT或交易。
- 验收：新增20项，相关114项通过/0失败/0跳过。测试中显式模拟磁盘空间，生产30GiB门槛不放宽；中间状态SQL错误已修复。正式模型只读验收已启动但最终回答未确认，不宣称模型已完成验收。
- 环境：eltdx3.2.2隔离放在数据根automation/tdx/runtime-3.2.2；不改主环境默认依赖、不注册每天任务或订单服务，遵守个人研究许可边界。
- 证据：artifacts/tdx-ingestion-20260918-015551/，原数据库备份、原文件清单、计划、页导入、测试和续采命令均保留；实际运行状态在数据根progress和队列。
- 交付：本任务按用户约定独立提交并普通推送，最终成功与SHA以Git回执为准；推送不代表采集已全部结束。


### 2026-09-18｜[数据可靠性] TDX断线有限重试、冷却恢复与Mac登录后自动续采

- 原因：全市场采集在64,338请求后因连续ConnectionClosedError停止；用户要求断线只影响速度，不能造成最终历史断层。
- 请求级：连接关闭/超时/502/503/504最多额外重试3次，失败即关闭旧连接并在两个已核验7709主站轮换；成功保存前绝不推进offset/日期。
- 运行级：连续8个瞬时任务失败后冷却60/120/240/300秒，最多6轮；仅瞬时ERROR可使用更高12次队列恢复预算。协议坏包仍ERROR，普通最多3次，不用无限重试掩盖数据问题。
- 停止门：恢复耗尽、访问限制、磁盘保护写AUTO_HALT；人工STOP和AUTO_HALT均阻止autoresume，明确resume才解除。状态API增加progress/stop/auto_halt。
- 部署：本机用户LaunchAgent `com.anyuzhe.niuniu.tdx-autoresume` 已加载，RunAtLoad+300秒间隔；登录后恢复同一active plan，writer lease防重复实例。不是交易/商业服务。
- 验证：新增4项恢复测试，TDX模块24项通过；原10个相关模块共118项通过。90秒真实恢复同一plan处理248请求、0恢复轮，按TIME_BUDGET正常退出；随后LaunchAgent实际进入running。
- 边界：自动恢复不改变full_history_complete=false，不把EMPTY/ERROR/PIT资格改成成功，不绕过ELTDX个人研究许可或服务端访问限制。

### 2026-09-18｜[TDX调度] 接续未提交优化、预览绑定与安全应用

- 保留基线82de01b上两个未提交文件，不重置、不覆盖。增加纯构建/只读预览、显式apply+snapshot_id、旧任务审计；补重复竞价锚点、反向生命周期、未验证北交floor拒绝；默认每节点0.35秒。
- 文件锁改为POSIX flock / Windows msvcrt分支；移除全量重试协议坏包的resume路径，只恢复瞬时错误。Windows原生验收尚未执行。
- 真实policy `7829c3c1dac7a38f8db9110070933025fcee9d04f6f1c232a221e04aa9beb4d6`：5,801生命周期已知、8未知，SH/SZ auction floor 2025-07-22，BJ无floor。理论逐日族63.42%裁剪不是下载完成率。
- 备份97,419,264字节队列后应用：237个原PENDING竞价任务SKIPPED_POLICY，26个有效frontier；240条原ERROR逐字段保持。真实60任务续采22.79秒、0恢复轮，REQUEST_BUDGET退出后恢复STOP，不恢复旧单机长跑。
- 验证：开工28项，完成后39项TDX专项及11模块133项相关回归通过，0失败/跳过。证据、候选policy、完整改动预览和队列备份在artifacts/tdx-distributed-20260918/。
- 工程：WebCodex结构化新建在Lexar卷返回OS45且未写入，改用同一WebCodex的Python独占创建测试文件，未切换远程工具。代码/文档独立提交并普通推送；回执以Git SHA为准。后续继续三机分片、最小checkpoint与校验汇总。

### 2026-09-18｜[TDX分布式] Tunnel恢复后接续核心、文件数据面与回执

- 接续ad15fac：保留两个已修改和三个新文件，不重置工作区；确认上次CLI未创建后独占新建。沿原数据合同实现固定分片、完整范围/策略绑定、最小checkpoint、SAVED/EMPTY与序列校验、乱序等待、冲突隔离和幂等合并。
- 原始/Parquet逐值比对、精确前驱和opening_match父页共同验收；STORED移至正常视图外，pending_promotions恢复同一字节。Bootstrap逐页核验后只保留manifest，避免16GiB机器常驻数百万原始字典。
- 新增loopback-only文件数据面、Range续传、.part+SHA原子接收、canonical MERGED确认及worker循环。上传成功不是合并成功；未确认包不丢，确认仅删除传输副本，原始页/错误不删除。STOP/AUTO_HALT优先，单次服务预算与30GiB保护保留。
- 安全/平台：Mac/601现有SSH登录验证通过，HomePc既有公钥未获中继认证；未新建密钥、未改变服务端授权。Windows路径测试使用真实junction而非放宽规则；完整应用fcntl移植不属于独立采集worker的验收范围，profile明确列出未纳入的单个应用接线测试，Mac仍执行该原测试。
- 验证：70项完整TDX专项，13模块164项相关回归均通过/0失败/0跳过。日志为resumed-tdx-tests.log和resumed-related-regression.log；真实队列另建queue-before-sharding.sqlite3与sharding-baseline.json，旧canonical保持STOP。新节点部署结果须另记，不据此声称三机上线。
- 交付：新增运行指南并更新当前状态/架构；本阶段代码测试文档独立提交、普通push并核对SHA。具体部署和长期采集仍以各节点实际回执为准。

### 2026-09-18｜[TDX部署] 三份正式断点包、Windows专项通过与Mac worker 0上线

- 版本：功能代码555ca6451f3cb167323709804293779a5b96061c已普通推送并核对远端，两台Windows fast-forward且工作区无业务修改。Mac70项完整TDX/164项相关回归通过；Windows两台分别69项独立采集profile通过、0失败/0跳过，明确不包含单个完整应用原生接线测试。
- 分片：cluster fbe957f355eb036c497981e5cb73e5be88743db715bb9c3ab2e9277092c42046，股票1951/1953/1905，frontier9424/9403/9136，checkpoint6872/6864/6629；tar字节910356480/910673920/876800000。完整SHA与绑定见cluster.json。构建前备份队列，237条现存ERROR逐字段不变。
- Mac实采：worker根独立于canonical，原offset续采60请求/21.592秒、网络错误0；首次66页MERGED，重复导入0新增/66重复，收到精确回执后清理传输副本，原始页和错误不删。安装时6872页原始/Parquet逐值验证，非重下历史。
- Mac持续运行：真实LaunchAgent带STOP启动返回USER_STOP且处理0请求，随后显式解除本次验收标志、启动仅shard0的120秒有限循环与本地校验汇总。旧unsharded LaunchAgent卸载、原plist留档，canonical STOP保留。进程状态须以实时文件与launchctl核对，不能据启动回执保证未来永远在线。
- 持续循环实证：第一轮264请求/120.615秒、0网络错误；sequence 2导出288页/29,358,080字节并自动MERGED/ACK，累计两包354页、冲突0；进入第二轮。采集速率2.19请求/秒不含导出和逐页汇总耗时，尚无三机实测速率。
- Windows阻塞：HomePc现有SSH身份Permission denied；601 Register-ScheduledTask拒绝访问，随后仅一次WebCodex detached SSH启动被平台安全检查拦截，无Job/PID产生、无替代调用。两台bootstrap均未安装、worker均未启动。Mac闲置reverse SSH已卸载并从登录目录移出，配置留档；文件服务只在loopback。
- 证据：Mac artifacts/tdx-distributed-20260918/ 下bootstrap-build.log、mac-worker-install.log、mac-shard-live-acceptance.json/log、mac-launchagent-stop-proof.json和deployment-progress.json；Windows的portable-worker-tests.log、deployment-checkpoint.json。运行配置放独立数据/tdx-control目录，不上传市场文件、运行凭据或机器plist到Git。
- 收尾：更新状态、指南和代码地图；文档独立提交并普通push后核对，Windows跟随文档SHA。未完成两节点传输/自启动，不宣称三机完成、3倍加速或全历史资格。

### 2026-09-18｜[TDX运维] 受限传输身份与Windows当前用户监督器

- 用户要求完成两节点并测试、给出全历史工期。只用对应WebCodex，Mac既有采集不中断。
- 服务器变更先备份、sshd -t与root/ollama-tunnel有效配置等值校验；新增独立非Shell传输身份，使用两台原有公钥，只允许127.0.0.1:18943本地转发，未添加公网行情监听或复制私钥。
- 601原生detached启动已返回Job并核对health cluster，正在使用原bootstrap与SHA接续传输；HomePc启动仍被平台安全检查拦截，未换工具/方式代启，提供操作员本机手动入口。
- 新Windows监督器以当前用户运行，先检查三种停止标志与bootstrap，固定分片/cluster，单实例、子进程归属、隧道重连预算和本地日志；HomePc明确禁止自动启动被拦截隧道。
- 验证：新增8项离线边界；Mac完整TDX78项、14模块相关回归172项均通过/0失败/0跳过，文档检查通过。首轮diff检查指出两处EOF空行，清理后复核；各Windows实际启动继续按真实回执记录。不以脚本、账号或连接health代替节点上线。

### 2026-09-18｜[TDX传输] 前驱校验凭据降低初始化传输量

- 两台Windows当前用户Interactive/Limited计划任务均已注册，真实带SUPERVISOR_STOP运行返回0且启动子进程数0；不需要管理员权限。两台77项独立worker测试通过。HomePc操作员启动的本地端口随后出现，实际health核对正确cluster；未由监督器代启被拒绝的SSH。
- 实际中继全包吞吐约0.2–0.3 MB/s，601原下载在Job报告lost后核查发现进程仍在写.part；没有重复启动或将目录缓存0字节误判断流。保留已下载部分，改用同源、小型、SHA固定的前驱校验凭据。
- 新模式从原bootstrap逐页核验raw/Parquet/manifest生成，冻结原frontier/assignment/policy和前驱行摘要；原始文件仍在canonical和原包中。worker凭据非行情、非SAVED；canonical导入仍用实际前驱原始页复核。HomePc 4,763,945字节、601 4,606,132字节，原全包不删除。
- 增加本地worker汇总writer-lock竞争转为BundleDeferred，保留精确outbox并等待；不改变内容冲突门槛。Mac完整TDX88项、15模块相关182项回归通过/0失败/0跳过；首次新单元测试发现临时目录/var与/private/var解析差异，统一根路径后通过。
- 容量审计发现Lexar每个受检小文件及页目录实际各占524,288字节，即约2MiB/页；不是按文件内容字节就能规划容量。原始数据未删除、未格式化磁盘；全历史ETA必须同时报告存储限制和剩余协议错误。

### 2026-09-18｜[TDX实机] Windows真实续采与HTTP回执响应修复

- HomePc/601小型断点安装成功，两台各87项独立worker测试通过。实际Windows任务分别带USER_STOP/AUTO_HALT启动，均返回0子进程，未提权。
- HomePc真实60请求/21.102秒、源端错误0，原76条ERROR逐字段不变；64页结果从原offset续采并在canonical校验MERGED，重复发送取得同一回执，无重复入库。
- 601真实60请求/21.071秒、源端错误0，结果包已保存；初次在查询回执时超时。定位到原transfer主循环串行accept/merge，慢速合并使新HTTP请求排队；随后临时SSH达到3600秒预算退出，同一outbox仍保留，未重新采集60页。
- HTTP主循环与单一合并线程分离，慢合并时health/receipt仍可响应，实际写入仍取canonical单写者锁；ACK仍只由成功校验合并产生。SYNC_STOP阻止启动，后台合并异常留证后退出，不伪造健康。
- 新增3项真实loopback并发/停止/异常测试，Mac完整TDX91项、15模块相关185项回归通过。部署和601回执恢复结果另按实际记录。

### 2026-09-18｜[TDX运行策略] Windows改为离线采完整分片后物理交接

- 原因：用户明确不需要Windows边采边传Mac，允许完成后用移动硬盘一次性交接。两机此前未长跑的直接原因是验收后STOP/SUPERVISOR_STOP仍保留，且监督器把传输health设为worker启动前置，不是WebCodex或采集源故障。
- 改动：监督器新增显式`offline_only`合同；该模式只启动固定worker的autoresume，不启动SSH/HTTP同步、不生成每轮网络回传，仍保留plan/policy/shard绑定、STOP/AUTO_HALT、瞬时重试、30GiB磁盘余量和单实例锁。
- 最终交接：worker停止后复制完整数据根/导出产物到移动硬盘，Mac仍按原bundle sequence、raw/Parquet/manifest SHA、source_id、前驱分页和冲突隔离规则导入，物理运输不等于绕过验收。
- 容量：601 D盘约1.57TiB可直接开始；HomePc现有E盘约381.76GiB，另两盘也无单盘更大空闲。历史成交随机样本33/36完整、平均2.394请求/完整股票日、约96,337逻辑字节/完整日；HomePc完整分片大概率超出现有单盘容量，保留磁盘门并在不足时AUTO_HALT，不关闭保护。
- 验证：监督器单测及完整TDX profile 91项通过；后续Windows实机切换、启动和持续心跳另按真实回执记录。

### 2026-09-18｜[TDX性能] Mac正式节流调整到0.25秒

- 基准：固定同100个真实trades请求、两并发、无写库、关闭请求级重试，0.35/0.30/0.25/0.20秒分别2.815/3.296/3.938/4.896 req/s，全部100/100成功、0错误。
- 正式队列验收：0.20秒在Mac shard实际推进300个任务，74.845秒、300网络请求、0网络错误、0恢复轮；SAVED增加282、EMPTY增加18，原69条分片ERROR逐字段不变。
- 实现：新增`runtime_request_interval`/worker-service `--request-interval`运行时覆盖，最小0.20秒；不重签scheduler policy，不改变policy_id、plan_id、shard assignment或历史边界。progress/result记录实际生效间隔。
- 决策：长期先用0.25秒，不直接常驻0.20；0.20只作为短测已验证档，需更长连续运行观察后再升级。新增2项覆盖测试后完整TDX profile 93项通过、0失败/跳过。

### 2026-09-18｜[TDX范围] 停止K线与历史逐笔成交，只保留非K线数据

- 用户明确K线从其他渠道取得，同时不需要与K线/成交量研究相关的逐笔成交历史。HomePc和601计划任务禁用，SUPERVISOR_STOP及worker STOP保留，实机无TDX采集进程；Windows不再参与长期采集。
- Mac沿用固定0/1/2三shard而不是重做计划：shard1/2由原witness bootstrap本机安装，先从canonical接续已合并成功的非K线结果；三片仍各自独立SQLite/page lake，避免共享writer。
- 新`collection-scope.json`独立于scheduler policy，当前排除bars_1m/bars_5m/bars_daily/trades/opening_match；已有数据和历史ERROR不删除。三片分别1882/1877/1813个PENDING trades变为SKIPPED_POLICY并写审计，K线先前已分别4515/5495/5314个待采任务停用。
- 运行时增加scope校验与恢复后重新应用：autoresume即使把可重试ERROR恢复成PENDING，也会在任何网络请求前再次跳过已排除family。专项测试覆盖“excluded retry不得触网”。
- 三个Mac LaunchAgent使用0.75秒/片、2 workers，实际各自100请求短观察均0网络错误；trades的SAVED/EMPTY计数保持不变而auction继续增长，证明范围切换已生效。旧0.25单worker属于此前阶段，不再描述当前三进程聚合配置。

### 2026-09-21｜[Playbook选择复盘 / 外部方法接入] 未入选对照组与AI产业雷达Research Skill

- 背景：用户要求把 AI 产业雷达（ai_industry_radar_pyqt）中三项可借鉴做法落到牛牛：未入选候选的影子对照组、产业上游+未来确认时刻、热度即拥挤度报警。第1项作为宿主工程能力实现；第2、3项只做外部方法入库和数据阻塞登记，检验必须由牛牛自行预注册完成，宿主没有代跑研究或代选因子。
- 选择结果复盘：新增 `trading/selection_outcomes.py`、CLI `niuniu-selection-outcomes` 和3个AI只读工具（`get_selection_outcome_summary / list_selection_outcome_reviews / get_selection_outcome_review`）。同一冻结CandidateSet内选中与未选中证券按D0（仅PREP）及D1/D2/D3/D5/D10计算close/preclose链式信号收益；停牌按因子1并单独计数，缺日线为DATA_MISSING，交易日历未覆盖为NOT_YET_OBSERVED，已冻结结果遇数据修订报REVIEW_CONFLICT而不覆盖。汇总按Playbook版本/kind/frame/窗口分组，给出样本数、NO_TRADE数、价差均值/中位数和正价差占比；少于3个样本标INSUFFICIENT_SAMPLES，不做显著性检验。
- 权限：结果只写 `_trading/selection_outcomes/`，不自动调权、不写Decision/Intent/Paper；新工具不进入Peer Review首轮SAFE_TOOLS，避免评审被结果锚定。研究聊天可用 `playbook_selection` 引用读取选择记录与复盘摘要。
- Research Skill：新增 `research_skills/ai_industry_radar/`（PUBLIC_METHOD / SOURCE_REQUIRED，control `44571065...37e48b`）和策展计划 `curation/ai_industry_radar-a245cef7.json`。按本轮要求从用户自有公开仓库 `https://github.com/anyuzhe/ai_industry_radar_pyqt.git` HTTPS clone，固定commit `a245cef7f2fd83fb9b9076a23b58f089e538db81`、tree `8dfabd2c33ab63c68d938fad8d0e78e17345da8d`，archive `b0535b7c...7bf11b`（164文件/935,231 bytes）。策展包 `18911b09...eb1051` 含视频二精校逐字稿1份statement、21个claim（13原话/3推演/5博主自述待核实）与2个DRAFT假设，Library只读授权该精确包。
- 阻塞如实登记：题材“热度年龄”只能用当前成分回看历史，存在前视偏差；牛牛没有PIT确认事件日历和PIT产业链映射；逐字稿不是原始音视频字节，发布时间与博主身份未验证，博主样本/胜率只作FACT_TO_VERIFY。未回填历史、未升级证据等级、未写StrategySource/Playbook。
- 归档器修正：Git archive原先把0字节tracked blob当预算错误，含 `__init__.py`、`.gitkeep` 的仓库无法归档。现允许0字节对象进入inventory，16MB上限不变；package资源仍须1字节以上，空文件不能成为策展证据。新增回归在旧代码上失败、新代码通过。
- 数据根：archive与curation先在隔离数据根生成，并完成list/get/search/excerpt端到端读取。写入 `/Volumes/Lexar/niuniu-data` 需要用户授权该目录，本次请求未得到响应；176个文件已打包为 `artifacts/claude-transfer/ai_industry_radar-data-root.tar.gz` 并附SHA256清单。解包前Library对该技能返回NOT_MATERIALIZED，郑希包不受影响。
- 验证：新增11项测试（选择复盘8、控制包/registry钉值2、0字节blob归档1）。云端容器Python 3.11按文件逐个运行全仓235个测试文件、1339项，并与e0d9050基线逐文件对照：除 `test_desktop.py` 3项因 `desktop/replay.py` 使用3.12 f-string语法无法在3.11导入（基线相同）外全部通过；15个桌面测试文件在断言全部通过后于Qt offscreen退出阶段段错误，基线同样出现且随机翻转。文档检查PASS，`git diff --check` 无问题。未在Mac真实桌面启动窗口或点击验证。
- Git：本条与代码、测试和文档同一提交；SHA以该提交Git历史为准。
- 后续：是否对热度反向假设做个股级预注册事件研究由牛牛自行决定；确认事件日历与产业链映射需要新的PIT数据接入，另行授权。选择结果复盘需宿主运行 `--auto-all` 或后续显式接入调度后才会产生样本。

### 2026-09-21｜[Research Skill数据根] AI产业雷达策展包写入niuniu-data

- 用户随后授权 `/Volumes/Lexar/niuniu-data`。写入内容：161个内容寻址对象、1个Git receipt和1个策展包目录（14个文件），共176个新文件；未覆盖、未删除任何已有文件。策展包先写到临时目录，全部核对后整体改名为 `packages/ai_industry_radar/`，避免Library看到半成品目录。
- 核验：176个文件逐一SHA256与隔离数据根一致；`research-skill-git-audit` 对 ai_industry_radar 与 zhengxi 均为1/1 verified、0 invalid；Library在真实数据根上两项技能均为VERIFIED，get/search/excerpt可读。核验在牛牛Cowork虚拟机中用Python 3.10兼容垫片运行、从已提交的 `research_skills/` 副本读取，未对真实仓库执行Git-clean检查。
- 事故与修正：经桌面应用文件写入通道写入的1个PNG对象（上游 `docs/examples/演示K线图.png`）被附加了C2PA元数据，大小由83,519变为89,289字节。SHA256核对当场发现后，已从本地副本按原字节就地重写，复核通过。今后向数据根传输图片等二进制对象后必须逐个核对SHA256，不能只看写入回执。
- Git：本条为文档补记，单独提交在前一提交之后。

### 2026-09-21｜[功能测试与修复] 选择复盘跨日、异常、并发和桌面引用

- 用户明确数据正在另行治理，本轮只测试并修复功能。所有业务样本为TemporaryDirectory合成夹具；没有访问/治理正式niuniu-data、修改TDX模块、运行采集、签发正式研究授权、调用业务模型或启停公共服务。原有数据治理工作区改动不包含在本次提交。
- 选择复盘：保留v1哈希算法与已有归档；重复生成时只排除全局calendar_reference_snapshot_id比较，实际窗口交易日/accepted日线及其他内容仍须完全一致。正常延长日历不重写旧记录，可继续生成新成熟窗口；每次build清理输入缓存，补日和真实修订可见。
- 完整性：get/list/summary统一核对checksum、review_hash、format、路径与selection/window身份、实际候选证券集合和分组统计。坏记录不进入数值汇总，但errors/incomplete必须披露并贯穿CLI、AI及桌面，不能悄悄缩小负样本。
- 并发：正式服务写入由POSIX进程锁保护并在锁内重检。支持时使用硬链接不覆盖发布；Lexar实测不支持硬链接(errno45)，改为同一锁内重检后原子rename，兼容该卷。此合同保护合作的服务调用，不宣称防止任意外部程序绕过锁篡写。
- CLI：auto-all逐窗口收集结果，部分成功后报错不丢计数；SUCCESS/PARTIAL_FAILURE/FAILED分别退出0/3/2，正常等待不算失败。只读get/list/summary遇不完整归档也返回非零。修正list --full并增加offset分页。
- 桌面：复盘引用列表补selection_id；真实引用打开保留errors/incomplete，并显示不完整提示。新增离屏测试先在旧代码复现空编号，再验证正常打开、不改写归档和坏记录提示；不启动可见窗口。
- 功能盘点：当前default_registry为441个因子/组件，16个组合模板逐个resolve成功。旧qimo-source-rules-v2/QimoPaperRunner是专门的规则代理流程，通用ExecutionStudy、理论组合研究和AR事件研究不只服务期末50分；严格QM50原始合同不是旧代理的同义词。未查看用户运行库中自建Playbook。
- 验证：18个原功能模块106项逐模块通过；首个总进程480秒超时停在headless模块，随后headless独立6项通过。最终新旧选择复盘15项、无硬链接2项、Playbook工具3项、headless6项共26项通过且4个产品文件测试前后SHA一致；文件系统/桌面4项也在Lexar卷临时目录通过。去重合计22模块131项，新增11项，不把重跑累计成更多测试。
- 限制：一次早期组合回归180秒超时；最终26项中60秒faulthandler输出定位到外置卷依赖导入，随后正常结束为OK(69.492秒)，不是测试失败。Pi实施任务有中断，独立Reviewer任务未产出结论；最终修改由主控逐处复核并补回归，不声称独立Reviewer PASS。不运行全仓重负载、真实桌面、付费模型或盈利验证。日志/结果保存在本轮新目录artifacts/functional-validation-20260921。
- Git：只将本轮4个产品文件、3个测试文件与3份现有说明形成独立提交；不包含TDX、行情或artifacts。普通推送及远端SHA核对以本轮实际回执为准，失败不得视为已推送。

### 2026-09-21｜[按序实施] 跨层生命周期、MCP接线与组合模板目录

- 顺序：先同步积压Git提交，再验证完整功能链，最后落地策略能力发现的首个增量。旧三笔提交已普通push到51b0fc4并取得成功回执；SSH 443连接间歇关闭，独立远端SHA复核与本轮新提交推送以最新回执为准，不修改网络配置或强推。
- 缺陷修复：标准MCP原先只组合MarketData链，缺少Playbook/来源/选择复盘读取层。新增MCPResearchAPI仅补既有get/list只读工具，重名MarketSnapshot仍保留原市场API合同。新增测试先复现缺失，再经真实进程内Client和stdio新进程查询同一选择/归档，验证工具唯一、只读注解、坏记录披露及执行权限不扩大。首轮Reviewer仍不读取复盘结果或Scorecard。
- 策略发现：在原ReadOnlyResearchAPI增加list_research_templates/get_research_template，直接读取16个原组合模板；分页、精确ID/版本、来源摘要哈希和原theory/theory_version提案字段均保留。逐一验证16个模板与resolve_template一致且可进入既有preview；不注册新因子、改公式、代定交易参数、把模板计为成品策略或放宽Grant/QM50绑定。
- 跨层研究测试：脚本化Provider驱动正式headless ChatRuntime发现工具、记录假设；临时宿主Grant允许一次真实JobQueue执行并冻结实际输入，随后读证据/保存finding；同turn/spec重试不新增job，新spawn进程读回相同run_id、source SHA和预算used=1/remaining=0。不是自主模型质量或策略有效性验证。
- 跨层模拟测试：通用非Qimo Playbook由SYSTEM_PREDICTION桥接WATCH，再经人工READY/PLAN_OPEN及宿主确认PaperPlan/执行，得到模拟fill、OPEN和D1复盘；新spawn进程重复交付不增加订单、成交、账户版本或决策。未确认与NO_TRADE分支不生成Paper账户、订单或虚假股票Decision。
- 验证：新增3个MCP场景、4个模板用例、3个生命周期场景，共10项。最终主控重跑14模块88项全部通过，4个产品文件及3个新增测试文件前后SHA一致；原MCP、聊天、记忆、选择复盘、核心、授权、Paper桥接回归均包含。Qt引用另做offscreen独立验证，结果见ui-regression.json，不称真实桌面验收。
- 复核：独立Pi只读审查4个产品文件及MCP/模板测试，未发现有证据支持的权限/版本/工具接线缺陷；主控另检查并改进生命周期测试的冷启动等待和子进程清理。实施worker早期夹具错误保留在日志，最后在测试内修正，未为通过测试改产品合同。
- 范围：未访问niuniu-data、运行正式研究/业务模型/行情采集、启停公共服务、修改TDX治理文件或原策略公式。新临时测试与日志位于artifacts/functional-lifecycle-20260921，artifacts不进Git。F3b资金/持有/退出/费用/执行的完整策略封装仍是下一阶段，不把本轮目录发现算成已完成。
- Git：本条与本轮4个产品文件、3个新测试及3份既有文档组成独立提交；仅普通push并核对回执，精确SHA在Git历史与本轮commit/push记录中，不自称已部署。

### 2026-09-21｜[F3b] 版本化策略配置包与人工审批执行

- 基线：开工独立读取远端main为8f7e23b，与本地一致，前轮推送核验收尾。用户继续授权功能推进，不涉及正式数据治理。
- 新增统一策略包niuniu-strategy-package-v1：固定策略标识/版本、精确信号或组合模板、证券日期范围、资金/费用/仓位及既有目标权重生命周期。compile_strategy纯编译展开既有默认配置；prepare逐字段核对包与普通spec，ExecutionStudy在运行前重解析并核对实际参数，父manifest和数值复算均保留包身份。不增加回测引擎、数据库或独立运行状态源。
- 操作入口：宿主CLI支持preview、独占文件导出和propose待批准提案；新增niuniu-strategy-package安装入口，当前也可python -m调用。原提案面板增加“导入完整策略包（不执行）”，清除旧选择与确认，只填草稿，保存/批准仍走原流程。示例JSON仅演示结构，非推荐资金/证券/日期。模型/MCP/Reviewer新增两个纯配置只读工具，超大结果明确拒绝，不交付截断spec；QM50绑定与Session Grant权限保持不变。
- 真实语义：v1仅接受research_only，严格资格或官方规则覆盖声明直接拒绝、不静默降级；旧严格研究入口未改。生命周期为每根完结bar重算目标、目标减少驱动退出、期末按市值计价不强平，不支持固定持有、独立止损止盈或自动Paper/实盘。16个原组合模板均能编译并进入原提案预检，但不是16个已验证成品策略。
- 缺陷复现与修复：主控构造重签包内股票范围、保留旧resolved_config的复算反例，初版错误接受；改为运行入口重新prepare完整声明后拒绝。另核对实际signal_snapshot价格口径，raw/qfq错配不能通过。初始失败日志保留，不只记录修复后的通过。
- 独立复核：首个Reviewer上游重试后无报告，不计审查。后续独立只读Reviewer提出MEDIUM资格声明缺少回执与LOW预览哈希未绑定源码两项；前者通过限定新包v1研究口径解决，后者新增compiled_spec_hash并要求CLI与package_hash同时核对。新增同配置源码改变/严格资格伪造反例通过；复核报告原文保留，修复由主控验收，不声称独立复核者另做了修后PASS。
- 验证：新增5个测试模块25项；本轮去重覆盖18模块107项。复核修订后的受影响后端10模块62项、其余7模块43项及Qt离屏2项均通过，共18模块107项、0失败/错误/跳过，源码前后指纹一致；合并统计及原始日志在artifacts/strategy-package-20260921内review-fixed/supplement/precommit结果中。16模板预检是同一批显式合成配置验证，不额外累计为策略或测试方法。文档检查122份、543个本地链接无错误。
- 过程限制：实现worker有测试导入/模板dataclass编码错误，均修复；一次Grant测试在并行开发期报告运行时身份变化，未据此放宽门禁，随后独立及本轮最终Grant12项通过。包端到端主要验收open后端，未独立验收带新包的vnpy_open/vnpy_rules运行；未运行真实模型、可见桌面或盈利验证。
- 范围与提交：9个产品Python文件、pyproject、5份测试、1份JSON示例及4份现有文档组成独立功能提交；不包含TDX治理文件或artifacts，不访问niuniu-data，不启动采集、常驻服务或重启WebCodex/Runner。仅普通push并独立读回远端，具体SHA和成功状态以本轮Git回执为准。

### 2026-09-21｜[F4] 策略可视化编辑、版本差异与归档结果对照

- 基线：开工实际本地与独立远端均为79ab8b5。用户继续授权功能开发，正式数据治理及TDX未提交工作保持独立；不访问正式niuniu-data、旧运行空间、业务模型或真实GUI，不启停公共进程。
- 原ProposalDialog新增策略工作台，复用compile_strategy及原人工批准链。表单覆盖身份/信号/范围/资金/费用/仓位，保留未展示高级字段；原包不变往返保留数值类型与配置身份。编辑立即失效预览，填入时及接收端均校验compiled_spec_hash；仅另存新文件、不覆盖原版，取消不回填、导入不执行，返回草稿清除旧批准勾选。
- 版本比较纯配置归一化后逐字段列左右值及存在性；同标识或同名同版本内容变化警告，不自动改版本。历史归档比较不使用当前模板重编译来替代历史事实。
- 结果对照只读两个明确UUID的完成execution父归档/信号子实验，文件树前后校验并核对包与真实配置、targets、行情和曲线。全部冻结输入（含背景）、Universe及其元信息/版本、价格/证券日期/运行环境/backend/初始资金/费用/规则须符合可比条件；不同口径delta=null。信号/目标仓位规则作为变量明确列出，不排序赢家、不声明Alpha。UI与compare-packages/compare-runs CLI共用服务，后者退出码0/3/2分别为可比/不可比/读取或核对失败。
- 已复现修复：Qt组合框Python tuple查找导致有效包无法导入，改为精确值逐项匹配。主控三个初始反例发现附加冻结输入被忽略、缺失零费用被填零、重复净值时钟被接受，均修复；补上重新签名后包内信号参数与实际配置不一致拒绝，证明仅snapshot ID不同但输入字节相同仍可比。
- 独立复核：UI只读审查未发现所审产品范围缺陷；后端只读审查指出Universe metadata忽略，主控构造真实合成listing归档复现后改用既有冻结加载合同校验版本、保留全部metadata。另复现有限但篡改的Sharpe被直接展示，现以已保存曲线核对绩效统计。上述为归档内部一致性，不是外部签名认证或重新回测。复核报告开头将文件SHA与Git HEAD混用，实际依据已读取源码和报告指出的明确位置核对，不把该文字当版本身份证据；修后回归由主控执行，未宣称独立修后PASS。
- 测试：新增4模块30项（对照10、边界7、CLI4、桌面9）；最终11个后端模块70项+2个桌面模块11项，去重合计13模块81项，0失败/错误/跳过，5个产品文件测试前后SHA一致。全部业务样本为TemporaryDirectory合成行情/归档，桌面明确offscreen。原始失败、测试夹具将0.3误当变更的修订、修复回归与最终源码指纹保存在artifacts/strategy-workspace-20260921；以review-fixed-backend/ui及precommit记录为准，不累计重跑数量，不声称全仓、真实桌面或策略有效性验收。
- 工程过程：新文件原子创建工具因Lexar不支持返回errno45且回滚，确认不存在后用独占创建落盘；UI Reviewer观察回执一度异常，随后对同一run取得completed终态及实际报告，未重启服务或替换远程系统。仅本轮5个产品Python文件、4个新增测试及指南/开发史形成独立提交；TDX及artifacts不暂存。共享status页出现数据治理并行增补，SHA保护拒绝过期写入后已重新读取并只更新本轮F4状态；为不夹带另一任务改动，混合status暂不整文件提交，本轮交付与验收在随提交的指南/开发史完整保留。普通推送与远端SHA以实际Git回执为准。

### 2026-09-21｜[TDX数据湖] 主库归并、大文件归档与worker安全退休

- 原因：ExFAT上数十万组三文件页及worker重复副本占用远大于逻辑数据量。用户要求先完成已采数据的归并/压缩，再安全清理冗余副本；不重新采集、不按外部数据源校验行情正确性。
- 实现：新增大文件归档和可查询物化表，原始响应gzip、原Parquet及manifest按原字节进入`tdx_page_archive.sqlite3`，13类标准`tdx_*`视图兼容已归档和未归档页；本地worker仍通过原结果包、MERGED回执、ack归并。分页前驱、重试和重复导入可从归档读原字节。归档中断残留目录仅在现存文件逐一匹配归档、且查询行数一致时清理，额外或不同文件保留并报错。
- 删除安全修复：旧退休路径会整目录递归删除，且未识别worker-1/2存于队列库的虚拟checkpoint witness。现先取得各库writer lease，预检全部worker的cluster、导出回执、publication/checkpoint、主库归档覆盖与实体页文件SHA；不认识的目录/文件、未发布页或不匹配字节即拒绝。`--dry-run`不写标记、不删除；正式操作仅逐页移除指定三文件和空目录，保留worker队列、错误记录和虚拟witness。
- 真实运行：三份worker已STOP，归并后的主库319,961 publication、62,915,859行；主库大文件归档于16:06记录COMPLETE。退休前dry-run核对通过，正式进程于19:29成功退出，macbook/homepc/601三份回执均为RETIRED；分别涉及92,548/74,474/74,649条publication及6,872/6,864/6,629个checkpoint。实体页目录按预检结果逐页删除，没有移动或删除主库唯一归档。
- 清理后只读复核：319,961 publication与319,961 archive页逐source_id核对0缺失/错配，13类标准查询逐类行数与publication求和一致，合计仍为62,915,859行。Lexar卷占用从本次清理前约838 GiB降至约353 GiB；约485 GiB是期间观察到的卷占用差，可能包含其他磁盘活动，不作精确净节省结论。
- 验证：TDX相关62项测试通过（含残留目录额外/改动文件、未登记worker页、虚拟witness和跨worker先预检后删除）；文档检查122份、543个本地链接为PASS。未运行全仓测试、可见客户端或重新调用供应商。此数据仍非全历史齐全或Strict PIT证据。
- Git：本条与TDX产品代码、相关测试、指南和当前状态形成独立提交；普通推送与远端SHA以实际回执为准。

### 2026-09-21｜[F5] 策略归档发现、结果选择与助手只读接线

- 基线为main@7f9f828，开工独立远端SHA一致；用户继续功能推进，正式数据治理/TDX/并行status保持独立，不启动常驻进程或真实GUI。
- 新增同源strategy_run_catalog：只枚举本工作空间直接UUID候选；列表按名称/版本/标识/问题检索，含失败execution，不把旧无包实验、factor子归档算成策略。元信息列表不读Parquet或返回未经核验的收益；每次最多检查100候选/返回20匹配，next_offset为真实扫描位置，错误、下一页与匹配数量分开。8MiB单记录及100000候选限额明确失败，不递归或建第二份索引数据库。
- get_strategy_run复用原compare_strategy_runs对指定归档及信号子实验核验，再把历史包读取与文件指纹绑定，不用当前模板重编译历史，不回读数据根或重新回测。目录metadata_only与详情archive_internal_consistency分开，不认证Alpha、Strict PIT或执行授权。
- 原策略工作台结果页增加手动查询/分页、选到左右侧及核验选中归档；失败记录保留但不可选作有效结果。查询代际变化忽略旧异步响应，异常解除忙状态并明确反馈，不把读取失败当空目录、不修改策略草稿。手填UUID和原比较仍兼容。
- 本地ChatRuntime和标准MCP接入list_strategy_runs/get_strategy_run/compare_strategy_runs，CLI加list-runs/get-run；同一后端、真实stdio验证。精确返回游标/错误/阻塞，超预算明确拒绝，不静默裁剪；模型详情不输出历史完整包作为可执行新spec。首轮Reviewer仍拒绝三工具并同步能力标记，QM50绑定不开放替代、无新批准/执行权限。
- 独立只读复核发现入口resolve先于符号链接根检查，主控在ReadOnlyResearchAPI/ChatRuntime/build_mcp_api/build_mcp_server四入口复现；现统一在解析和聊天日志初始化前检查原始output根，保持CLI/UI/模型边界一致。原报告与修前失败日志保留，修后验证由主控完成，不声称独立复核者另给修后PASS。
- 测试过程：首次并行开发期结果比较一次不可比断言失败且未记录blocker，后续固定源码比较通过，不能据此追认具体原因；后续失败是测试将既有ChatStore初始化目录误算作查询写入，改为先初始化再冻结查询前基线，未放宽产品无写入检查。实现worker默认时限结束为cancelled，已写文件由主控完整读取并重新测试，不拿worker终态或无报告当完成证明。
- 最终验收：新增3模块20项（目录6、工具/MCP/CLI8、选择器6）；固定修后源码11个后端模块74项、3个Qt离屏模块17项，共14模块91项，0失败/错误/跳过。覆盖真实临时execution归档list→get→compare、stdio新进程、费用口径不同比较阻断、损坏后核验拒绝、部分列表错误、扫描偏移分页、无自动扫描、查询代际防旧结果、四入口符号链接拒绝及原提案/聊天回归。所有产品源码测试前后指纹一致；不累计重跑次数，不把测试替身/合成样本当真实模型、真实客户端或策略收益验证。
- 最终测试、源码指纹、复核及Git回执位于artifacts/strategy-catalog-20260921；仅本轮代码、测试、指南及开发史独立提交，TDX、生产数据和artifacts不提交。共享status存在另一任务更新时只改本轮状态且不整文件提交，普通push后再核对远端，不表示部署。

### 2026-09-21｜[F6] 从历史策略归档载入可编辑副本

- 基线：开工main本地和独立远端均为045b62417bfccdd5fef4e6e952d942898c89fdc7，只有共享status未提交；此前TDX治理已由另一任务提交，本轮不修改其代码或读取正式数据。
- 功能：结果目录新增“载入为可编辑副本（不执行）”，默认取消的确认框提示替换未保存草稿；prepare_strategy_revision先get_strategy_run深验，再核对所选package_hash，单独按当前compile_strategy解释。历史包/run/证据指纹与当前编译指纹分列，当前UI应用前再次核对编译指纹；取消、损坏、过期选择或不可用信号均不覆盖原草稿。
- 版本：同strategy_key同version但完整编译指纹改变时，预览/另存/填入均拒绝，要求明确新版本或新标识；新版本不自动生成。普通独立导入清除来源，完整配置树修改保留来源。来源仅是本次工作台内存核对信息，不持久化为新包/实验父子谱系；原v1格式和模型工具集合不变。
- 人工门：回填沿原ProposalDialog再次核对compiled_spec_hash并清除旧批准勾选，保存为新pending提案；不继承旧批准、预算、Job或收益结论，不调用正式模型、数据根、回测、Paper或交易。测试中的临时合成归档由真实ExecutionStudy生成，不冒充自主研究。
- 缺陷与复核：独立只读审查在其锁定源码未发现高置信问题，但提示关闭后的迟到响应值得补测；主控实际复现reject后隐藏对象草稿仍被替换，现done时递增查询代际以拒绝迟到结果，保留修前失败与修后回归。复核报告属于修关闭问题之前的源码，未声称独立修后PASS。
- 验收：首轮目录10+离屏14共24项通过；新增关闭窗口反例后，固定修后源码8模块71项通过（后端45、Qt离屏26），0失败/错误/跳过，本轮新增13项包含在71项中。9个相关源码/测试文件测试前后指纹一致，完整统计见artifacts/strategy-revision-20260921/final-regression.json。测试数量不累计重跑，未做可见桌面、正式数据或策略盈利验收。
- 收尾：仅本轮2个产品文件、2个测试及指南/开发史形成独立提交；共享status仅更新本轮条目且不整文件夹带提交。普通push和远端SHA核对以本轮真实回执为准；不启停或重启公共服务。

### 2026-09-21｜[F7] 策略改版直接父来源跨会话保存

- 基线：main本地/独立远端均为df5093f，开工仅共享status未提交；不读取正式niuniu-data，不改TDX/交易算法/权限，不启停进程或可见GUI。
- 合同：v1六必填字段不变，增加可选revision_source（固定8字段、规范UUID及完整SHA）。正常包无字段时沿原身份；来源参与package/compiled哈希，另用排除直接父引用自身的content_hash判断配置/源码未改。同标识同版本内容修改在完整编译阶段拒绝，重开文件不绕过；纯编译标not_checked，不认证来源。
- 复用归档：get只深验当前execution和计算子实验，直接父来源另标not_checked；make/verify只核对一个直接父的完整当前归档指纹，不递归祖先。prepare改版不继承祖父引用，返回当前选中父和当前独立编译副本。来源随原提案spec/执行manifest/复算自然保留，不新增数据库或改变计算children图。
- 宿主门：ProposalService预检与批准冻结前后核对直接父；错误哈希即使语法正确也不能成为已批准来源，父缺失/损坏/变化即拒绝。原批准、输入冻结及队列权限不继承；已批准执行和数值复算使用自身冻结输入，不将父策略作为新的行情来源。
- 界面与CLI：F6载入后来源随JSON保存，重开显示未核验引用，按钮显式核验并先清除旧验证显示；普通独立无来源导入不伪造谱系。新增verify-revision-source只读命令及模型合同说明，不新加模型写入或执行工具。
- 独立复核指出批准前后来源变化时，虽拒绝批准但遗留冻结候选会被get作为approval_freeze显示，且重试可能沿用旧冻结。主控追加断言实际复现后修复：未批准状态不返回有效批准回执，明确unapproved_input_freeze；带改版来源的pending残留不能复用，须拒绝旧提案并重新生成。原始候选保留、不自动删除；修后验证由主控完成，不声称独立修后PASS。
- 验证：全部使用临时合成行情与真实ExecutionStudy/ProposalService/JobQueue，Qt离屏。首轮4模块40项通过；复核问题修正后最终14模块110项通过（后端81、离屏29），0失败/错误/跳过，含本轮新增17项（来源6、跨层生命周期8、界面3）。12个相关产品/测试文件前后SHA一致，完整统计见artifacts/strategy-lineage-20260921/final-regression.json；原失败日志保留，不累计重跑，不冒充真实模型、正式数据或策略有效性验收。
- 提交：仅本轮明确代码/测试/指南/开发史独立commit和普通push；共享status保留，不整文件夹带。远端状态以Git回执为准；旧历史开发记录不改写。

### 2026-09-21｜[数据治理交接] 只读盘点与Coverage数据根绑定修复

- 用户要求数据治理由另一模型继续，本窗口保留代码职责。基线main@6de1715；本轮只读观察正式niuniu-data、指定_market_data归档、回执、目录和数据库，不更新数据、SQL视图、采集scope或进程。观测时刻2026-09-21 13:03–13:14 UTC；只有共享status为既存未提交文件。
- 存储证据：319961 publication/319961 archive页、62915859行，逐source_id联接的缺失/族行数错配/额外均为0；13类视图真实行数一致，各取1页原字节SHA校验通过，不声称全部319961页再次深验。compaction=COMPLETE，3个worker=RETIRED且STOP保留；退休不代表历史计划完成。主库剩余pending/error均为已排除族，worker仍有5555个auction pending前沿、6个auction error和1个ladder前沿；前沿数不是剩余全部历史请求数。transfer及tunnel仍有进程，未停止。
- 覆盖区别：raw/qfq日线各5215文件17075243行，5m各5215文件360081759行，均截至9月4日（5m的15文件结束更早）；20865个Parquet footer可读不等于全量值质量通过。另有5455证券8644474行retro_daily pack（2019-01-02至2026-09-15，manifest统计）保存前收/换手/供应商状态；不因旧MQC缺字段而重复下载。TDX竞价14902776行、5565证券、42个实际日期，单位仍未确认；不能按日期最值声称全年覆盖。严格回执深验14条稀疏status、完整Universe与完整逐日status均0。数据后续计划按备份恢复、索引与全源清单、字段/单位/质量、有限研究快照、新鲜度和按需求补采分阶段交接。
- 已复现代码缺陷：复制后的catalog/mqc.duckdb两条旧行情视图仍引用MQC-DATA，Coverage此前会把foreign视图行数和当前根文件数混用；合成反例实际返回1行而当前根应为4行。现在以宿主根明确文件名单通过内存DuckDB读取，仅扫描证券/日期/抓取时点列，2线程/512MB/禁spill，不打开或修复正式catalog。原数据根SQL仍保持原样，由数据负责人单独治理；历史manifest旧路径不得批量替换。
- 独立只读复核指出同模块small-table/silver祖先链接也可能跨根；主控追加反例复现后统一祖先和文件路径检查，并限制silver遍历规模。测试证明取消持久catalog依赖、缺fetch_ts显式、链接拒绝及正常嵌套表计数；修后验证由主控执行，未声称独立修后PASS。
- 最终验收：test_pit_coverage 12项与test_mcp_server 3项共15项通过，0失败/错误/跳过；含7项新增，源码/测试/记忆合同/指南指纹稳定。修前失败和修后日志在artifacts/data-governance-handoff-20260921；observed-coverage.json是修复后对正式数据根的一次只读结果。测试使用合成样本，不声称数据已治理、全仓通过或策略有效。原始生产库未写入、服务未启停。
- 提交仅本轮产品文件、测试、对应指南/记忆合同与开发史；共享status不提交。用户交接计划单独交付，不新增另一份当前状态或让数据执行者并发改产品代码。普通推送及远端SHA以实际回执为准。

### 2026-09-21｜[F8] 通用归档行情只读入口与Chat/MCP接线

- 基线：main本地与独立远端均为53b5e6b，只有共享status既存未提交。用户确认另一模型执行数据治理，本轮只改产品代码并在TemporaryDirectory合成样本验收；不访问正式niuniu-data/历史业务artifacts，不修改SQL视图、TDX采集、迁移、单位、策略公式、可见客户端或公共服务。
- 新增ArchivedMarketDataAPI，复用原ArchivedDailyBridge和TdxLake；普通Chat与MCP均接list_archived_daily_sources/list_archived_daily_symbols/inspect_archived_daily及get_tdx_data_status/read_tdx_data。不建立第二个数据库或Provider；数据根和来源工作空间由宿主固定，模型参数不接受path/root/SQL。构造期不读源，source list在加载计划前限制候选，错误capture保留errors/incomplete；packed与原目录按相同原始/typed字节合同读取。
- 读取边界：TDX仅catalog_rows_only，不重新深验原始页、不把请求日期当实际覆盖；original_record、source_id、未知单位与observed_at原样保留。读取缺根、损坏/锁库或无效参数返回结构化失败；完整返回超过64KiB明确拒绝，错误包也有预算保护，不截断数据后返回成功。工具read_available表示接线，不认证资料已存在、PIT或可直接回测。
- 兼容：旧QM50命名的三个只读别名及TDX入口转同一实现，专用source_workspace继续有效；绑定规格仍屏蔽通用替代名称和未授权测试，首轮Reviewer白名单不扩大。修正普通ResearchSpecAPI外层能力清单漏列实际工具的问题，断言schemas与get_capabilities工具集合一致；内层失败不改成成功，原警告/证据保留。
- 验收：新增两个测试模块21项，最终12模块140项全部通过，0失败/错误/跳过；覆盖真实ChatRuntime分发与留痕、MCP进程内及stdio子进程、packed日线、TDX原单位、旧别名/原规格约束、根路径、坏capture、分页和输出预算。最终9个相关产品/测试/共享reader文件前后指纹一致，统计见artifacts/generic-archive-access-20260921/accepted-regression.json，初始失败日志保留。
- 测试边界：首次完整三步聊天及旧提案幂等测试因默认上下文触发TOOL_CONTEXT_BUDGET_EXHAUSTED；对HEAD原ChatRuntime和工作区分别实测，原版同样在第二次提案返回触发预算且均只生成1个提案。仅将这些功能测试显式设置100000字符测试预算，产品默认60000、权限和上下文保护未放宽；原预算拒绝测试继续通过。不是实际模型自主研究、正式数据或全仓验收。
- 独立Pi只读审查在其记录的4产品文件版本未发现有证据的阻断问题；之后主控补外层能力清单3行修复与测试预算设置，最终测试由主控执行，不把早期报告写成独立修后PASS。worker报告、审查、失败和最终回归均在同一新artifacts目录。新文件事务create在ExFAT报errno45并确认回滚后，以独占创建落盘；一次SHA参数抄写错误拒绝整批后，重读当前文件重新提交，未覆盖并行改动。
- 提交仅本轮4个产品文件、2个新测试、1个原测试预算设置与指南/开发史，artifacts和共享status不整文件提交。完成后普通push并独立核对远端；不表示部署，后续正式Provider适配以数据负责人交付的字段/单位/时点/快照合同为前提。

### 2026-09-21｜[F9] 已归档日线的显式有限研究输入

- 基线：main本地与独立远端fa57e72，既存共享status保留。用户要求继续代码线，另一模型负责G0–G6数据治理；本轮不访问正式niuniu-data、旧MQC、历史业务_market_data或真实模型，不启停采集/服务，不改TDX单位或原始QM50合同。
- 新增archived_daily_dataset编译器/只读Provider和宿主CLI（preview/export/inspect）。复用已有ArchivedDailyBridge真实raw/typed校验，仅接受明确1–10个沪深代码、最多371自然日、raw日线、research_only。完整覆盖请求所用capture日历；缺日、停牌或必需值异常拒绝，不填值、不删样本、不推断qfq/分钟或官方可交易资格。15:00 available_at明确为研究对齐时钟，historical_available_at_verified固定false。
- 输入包保留精确原始响应、typed日线、plan/basic/calendar与规范bars。预览哈希固定请求和来源语义，确认导出前重新核验。Provider每次完整核验固定文件树、内容/身份/原始与派生语义，修改bars再重签manifest不能冒充原版本；允许包范围内子请求，不读原数据根或网络、不建立永久数据库。源可离线，快照身份沿原批准冻结、JobQueue、ExecutionStudy与数值复算保留。
- 接线：local_data_provider明确识别archived-daily-dataset.json，混合marker/坏包/qfq/分钟拒绝而不fallback；旧路由保留。普通MQC发现对新管理包明确拒绝，助手/MCP新增只读get_archived_daily_dataset，宿主指定根且返回不暴露物理路径；模型无export、批准、切根或新增执行权，原规格/Reviewer白名单不扩大。
- 主控跨层测试实际复现祖先symlink根绕过检查，独立Pi静态复核也提出同点；修复读取/源预检祖先检查后回归通过。独立报告仅对应它记录的先前SHA，修后验收由主控完成，不称独立修后PASS。
- Lexar隔离样本实际复现RENAME_EXCL errno45不受支持；不放宽为覆盖rename，改为独占新目录、INCOMPLETE清单、最后原子发布有效marker。中断留不完整目标供宿主检查，不能作为有效包或覆盖重试；竞争失败不删除其他导出锁，原归档不变。文件系统不支持目录fsync时不声称断电耐久性；没有清理任何正式数据。
- 最终验收：两个新模块27项（后端15+跨层12），最终13模块136项全部通过、0失败/错误/跳过，8个产品/测试文件前后SHA一致。Lexar同卷2个选定场景复跑通过且临时目录清理；不将重复运行累计成新测试。测试含真实CLI子进程、Chat/MCP接线、原人工批准冻结后源/输入下线、原ExecutionStudy复算；只证明合成功能，不证明正式数据已交付、策略有效或真实自主研究。
- 证据在artifacts/archived-dataset-20260921：accepted-regression.json、lexar-compatibility.json、lifecycle-before.log、lexar-compatibility-before.log与独立报告。完成后仅本轮代码/测试/指南/开发史独立提交普通推送，核对远端；共享status不整份夹带，正式数据包未生成，公共服务未重启。

### 2026-09-21｜[治理交付复核] raw日线尾部读源修复与数据侧后续任务

- 用户提供另一模型G0–G6交付并要求评估和继续代码。开工main@3b0dd21469dfdbb7d07daadce56292daa03ea327，远端仍为32c91e4；3b0dd21是另一模型4文件raw-tail增量，本轮先审查修复该读源链，F10输入包界面继续待做。共享status原修改保留。无采集、正式库/指针写入、服务重启或可见GUI操作。
- 数据侧只读复核：两条bronze视图确已绑定niuniu-data；三个备份文件存在，未再次全量重哈21G。报告混用任务day与页内事件date，实际tdx_*事件聚合为daily 5781日、1m 28日、5m 123日、capital_changes 7991日；竞价实际42日，原报告282任务日期不可替代事件覆盖。范围不是逐证券连续性证明。竞价“手”仍是候选，14:59样本误标09:25、观测版本去重/冲突选择和G3源文件SHA未完成；G4不是完整增量发布，G5/G6仅计划。本机SDK没有query_valuation属性，不把它写成已验证接口。完整下一轮只读纠偏任务在artifacts/governance-review-20260921/data-next-actions.md。
- 原3b0dd21反例：请求仅尾部先被MQC空窗口拒绝；错误pack digest、coverage_end越界仍可加载；坏JSON指针被当作不存在；尾部过滤会静默丢掉停牌/无效行，来源身份只信声明。本轮按每证券完整主干截止仅追加后缀，支持只查尾巴和混合截止，不替换主干、不填内部洞。需要尾部时验证实际pointer、pack index、原始/typed字节及精确日历覆盖，明确缺证券/缺日/停牌/无效值；同实例读源变化拒绝，快照保留实际SHA和观察时间，资格仍非PIT。
- 延迟读源：raw日线确需扩展才加载指针及capture；qfq、分钟、主干历史不依赖未使用的raw尾部。保留合法written_by描述字段，拒绝重复JSON键、非有限常量、非法字段/路径；修复provider提前resolve掩盖数据根链接。捕获日历明确休市的尾部不制造缺交易日错误；全请求没有行情仍拒绝。源字节不写回，已有指针不重签。
- 独立Pi静态复核记录了当时版本的written_by与来源role接线问题；主控跨层测试复现并修复相关兼容性，同时自行补充qfq/分钟依赖、周末、重复键、根链接反例。worker完成核心实现及局部回归后由主控取消并确认终态，后续由主控收尾；不宣称独立修后PASS。修前失败日志保留，工具观察复核run曾返回invalid_runner_response，后续同run取消调用确认原run已completed；未重启公共服务。
- 最终验收：14模块144项通过，0失败/错误/跳过；其中新增两个测试模块20项，旧fallback 7项按真实合同修订；最终6个产品/测试文件指纹稳定。覆盖旧MQC/资格/原QM50/有限数据包/Grant/批准冻结/策略复算。批准后源和指针下线的合成任务仍从冻结输入完成，重复批准不重复执行。真实指针另做sh.600000在2026-09-07..15的一次只读smoke，7行成功且pointer SHA未变；不等于全量正式数据或策略有效性验收。
- 本轮测试与事件日期查询、真实只读smoke、复核和提交回执均保存在artifacts/governance-review-20260921。仅提交本轮代码/测试/指南和开发史；普通推送将同时带上已经审查并修复的3b0dd21祖先，远端SHA以交付回执为准。数据治理模型下一步只做事件时间覆盖勘误、单位/版本合同及有真实字节身份的有限交付，不再并行改src/tests或单独推送旧增量。

### 2026-09-22｜[F10] 归档研究输入数据工作台与宿主选择

- 基线main@4286f9a，既存共享status保留；本轮仅代码、合成数据与Qt离屏验收，不读取/修改正式niuniu-data、旧MQC或历史业务归档，不采集、不治理、不启停公共服务、不调用真实模型或可见GUI。
- 数据中心和Baostock菜单加入归档输入面板，手动发现capture元信息、明确证券/日期、原F9预检、完整preview_hash确认导出、已有包深验及人工选择分开。初始范围为空，来源只绑定宿主output；生成不自动切根、不创建提案/授权。沿用raw/1d/research_only及原规模/缺失规则，未新增Provider、数据库或后台调度。
- 宿主后台深验后核对dataset_id、marker及包文件树/元数据变化，再在Qt线程应用当前会话数据根。队列、有效Grant、跟踪守护进程/授权和损坏回执阻断切换；旧未冻结失败/取消/中断任务仍可能恢复，因此也阻断跨根使用，提示保留旧工作空间或另建研究空间。关闭旧对话、清原确认和缓存，不修改历史归档或授权。文件状态检查不是永久租约/不可变文件认证，每次Provider/审批仍重验字节。
- 修复DataResearchChatDialog替换标准ChatRuntime.api导致归档读取等工具丢失，改为只补缺少的已存在只读数据工具，同名接口保留原实现；工具集合与能力清单一致。锁定原始规格时不增加工具或改变原能力响应，模型没有导出/批准/切根工具。
- 独立宿主静态复核提出旧可恢复任务与payload-only晚变化风险，主控均构造失败场景后修复。自行补齐已撤销且synced跟踪状态误阻断、绑定规格工具扩张、空完成回执假成功、关闭导出后短暂重开动作，以及关闭只读对话遗留busy等边界。只读迟到回调失效；已开始导出只延后关闭并记录实际成败，不伪称取消写入。UI worker终态cancelled且未交最终报告，主控接手已落地代码并完成阅读、修复和最终验收；独立报告对应它记录的修前SHA，不称独立修后PASS。
- 最终12模块111项通过，0失败/错误/跳过；新增UI13+工作台集成21共34项，重复运行不累计。6个Qt离屏模块47项、6个后端模块64项；包括实际面板→F9导出→深验→宿主选择、真实Proposal/JobQueue执行同一包以及旧入口回归。最终8个相关产品/测试/依赖文件指纹稳定；不等于正式数据已交付、真实模型自主研究或全仓正确性认证。
- 原始证据在artifacts/archived-dataset-workbench-20260922，包括accepted-regression.json、独立复核、修前失败和逐模块日志；使用说明更新原user-guide。提交仅两个产品文件、两个新测试、指南和本开发史；共享status不整份提交。普通推送及独立远端SHA以交付回执为准；不自动部署或保存跨启动默认数据根。

### 2026-09-22｜[F11] 归档输入与研究草稿只读兼容核对

- 基线main@17435bd，本地与独立远端一致；保留既有共享status修改。代码侧继续F10后的研究衔接，数据治理仍由另一模型负责；本轮不读取/修改正式行情或历史业务_market_data，不调用真实业务模型、采集、实盘或可见客户端，不启停公共服务。
- 合成复现确认原ProposalService.preview对research_only只做配置/预算与资格检查：qfq或包外证券可通过配置预检，但实际F9 Provider拒绝。保留原预检/提案/批准合同，不把新诊断强行加入审批门。新增archived_research_check，按原parse/preview/prepare及F9实际字节读器核对明确spec的主输入、背景和raw执行价格角色，汇总周期/复权/证券/日期及资格或外部依赖阻塞；不改参数、不填样本、不运行因子或返回统计充分性/Alpha证明。
- 普通ChatRuntime/标准MCP同源只读check_archived_daily_research，固定宿主data_root，精确spec_json且不接收任意路径/SQL。valid-but-incompatible为工具ok=true、compatible=false与完整blockers；坏配置/损坏包为ok=false，超响应预算拒绝不裁剪为成功。原QM50规格和Reviewer白名单不扩展。
- F10面板成功显式选择后提供“进入研究提案（不执行）”，打开空的原ProposalDialog，不代选股票、日期、因子、资金或策略。原提案面板新增“核对草稿与归档输入（只读）”，结果含精确输入/草稿身份；与原“仅预检配置与预算”分层，保存和批准继续由宿主明确操作。
- 自测复现关闭但未销毁对话仍接受迟到核对结果，已修复close/reject/generation保护；补数据根和原service上下文检查、调度异常恢复。独立Pi只读复核提出“选择B提案仍显示A草稿输入匹配”，主控构造失败回归后清除旧报告/文案并重新核对；报告对应其记录的修前版本，最终修后验收由主控完成。
- 最终13模块142项通过，0失败/错误/跳过；新增后端16+桌面9共25项，重复执行不累计。5个Qt离屏模块49项、8个后端/接口模块93项；覆盖真实MCP进程内及stdio子进程、锁定规格拒绝、同源策略包核对、F10选择→空提案→检查→人工批准→原队列，及既有提案/冻结/Grant/策略复算。最终6个产品/测试文件指纹前后一致，不等于正式数据已验收或真实模型自主研究已验证。
- 只覆盖F9有限raw/1d/research_only及明确子范围，不证明所有滚动/留出子窗口、因子预热或样本功效；账户/可选后端/外部规则依赖不在检查范围时明确阻塞。Campaign不整包认证，不创建输入副本或新的持久任务状态。结果为观察，不是文件租约，批准与读取仍重验冻结。
- 原始日志、baseline反例、独立报告、修前失败和最终accepted-regression.json在artifacts/input-research-check-20260922；只提交4产品/2新测试/指南/开发史。共享status不整份提交，普通推送及远端SHA以交付回执为准。新文件事务create在Lexar报errno45并确认完整回滚后改用独占创建；一次空insert工具参数被schema拒绝，无文件改动，纠正后按SHA整批应用。

### 2026-09-22｜[F12] 提案任务进度与结果只读回查

- 基线main@9680583，本地/远端开工一致；保留共享status原有修改。用户继续代码线，数据治理由另一模型负责。本轮只读项目源码与隔离合成测试，不访问正式行情/历史业务_market_data，不采集、启停服务、打开可见GUI或调用真实业务模型。
- 原提案面板新增“跟踪选中提案任务与结果（只读）”。固定proposal_id和所选proposal_digest，共享progress投影连接既有ProposalStore、_jobs、approval manifest及结果头部；不建新状态库，不调用JobQueue构造/提交/取消/恢复。提案数据库使用mode=ro/query_only及稳定读事务，复用原row decoder与checksum合同，坏记录明确errors/incomplete。
- 状态区分等待批准、批准未入队、queued/running、cancel_requested、completed/failed/cancelled/interrupted以及缺失/冲突。running仅表示持久日志，不确认进程在线；attempt和stage计数保持原值，不推算总体百分比或ETA。批准事务与队列回执更新间的approved+job可明确展示；submitted缺job显示LOST_JOB，不重建。结果只在任务/提案/冻结清单与结果身份一致时提供链接，点击再读，不把元数据核验当payload深验或数值复算。
- 窗口初次读取一次，默认不持续刷新；显式勾选后5秒最多120次、不叠加请求，终态/错误/关闭/工作空间改变停止。同路径目录被替换也失效。旧提案窗口不能在新output打开回查，配置身份不符拒绝；关闭后迟到结果丢弃、控件恢复。运行中日志变化会明确要求刷新而非合成原子快照。
- 普通Chat/标准MCP同源get_proposal_progress，仅完整proposal UUID；真实MCP进程内和stdio回归，不扩大首轮Reviewer/原始QM50白名单。exact响应保留错误及限制，超预算拒绝，不裁剪为成功；找不到提案时不生成虚假证据引用。
- 主控额外复现并修复冻结manifest在回查末尾变化仍显示成功、旧提案窗口跨output，以及同路径目录置换/结果重复status/提案重复question被默认JSON覆盖的问题。严格JSON只在本投影生效；结果文件限制64MiB，语法校验后只返回头部字段，不认证指标。首次测试因macOS /var临时别名违反路径合同而失败，fixture改用规范真实路径，未放宽产品链接保护。旧catalog测试硬编码6工具，在原HEAD实际13工具上也复现失败，现改为明确14名工具合同和副本/唯一性检查，不删除权限断言。
- Pi独立只读审查run终态cancelled且未产出报告，不计独立PASS；最终由主控源码复核和实际回归验收。原始修前失败、两轮回归及交付证据保存在artifacts/proposal-progress-20260922。提交只包含本轮4产品/2新测试/1旧测试/指南/开发史，不整份提交共享status；普通推送和远端SHA以delivery.json为准。
- 最终12模块137项通过，0失败/错误/跳过；新增后端21+桌面13共34项，重复执行不累计。4个Qt离屏模块47项、8个后端/接口模块90项；包含真实Proposal/JobQueue执行、新进程回查、真实MCP进程内/stdio和旧研究/授权/复算回归。最终7个代码/测试文件指纹稳定；不代表正式数据、真实模型自主研究或全项目已经验收。

### 2026-09-22｜[F13] 旧结果入口回查与异步工作空间一致性

- 基线main@8cc356b，本地与独立远端一致；发现F5–F12已经落地，未重复创建策略目录或进度模块。用户继续功能线；不访问或修改正式niuniu-data/TDX，不运行采集、业务模型、可见窗口或公共服务控制。共享status原有改动保留，不整份纳入提交。
- 旧ProposalDialog.job_status此前仅从get_job取run_id，open_result直接打开旧缓存。现复用已有read_proposal_progress，固定所选提案摘要；每次点击重新关联提案/任务/spec/冻结清单/结果头部，不一致或缺失使旧链接失效。关闭、改草稿/选择以及输出目录路径或实体身份更换均拒绝旧回执，打开策略工作台及返回草稿也复核原宿主空间。仍为头部身份检查，不声称完整数据/归档深验，不修改任务/批准/恢复权限。
- 策略工作台结果对照改用已有统一_archive_read，增加关闭标记、目录身份和回调代际检查；左右run_id改变使旧对照失效，回复需绑定实际两个ID。调度/读取/格式错误清旧结果、恢复控件，不当作空目录或零差。已有目录、详情、改版来源读取共用空间检查。进度面板发现空间失效时同步清除旧明细，不仅禁用打开按钮。
- 新增19项离屏反例/正例：首批15项在原代码13失败+1异常+1通过；另补两个预检/输入核对清链接反例，修前均失败。覆盖真实合成Proposal/JobQueue、无写入哈希对照、延迟回调、关闭未销毁、同路径目录置换、坏任务关联/结果缺失及异常回复。基线数字不是全产品缺陷总数。最终11模块127项及F11输入核对桌面9项，共12模块136项通过，0失败/错误/跳过，源码指纹一致，测试ID去重保存，不累计重复执行。
- 独立Pi报告指出预检/输入核对仅setCurrentRow(-1)无法清除已空选区的旧结果链接，以及测试假回执ID不匹配会掩盖关闭/inode保护退化。前者新增两项失败复现后显式清绑定；后者修正回执为请求原ID，并补正确上下文接受/错误ID拒绝两个控制例。报告对应修前SHA，Run在时限内已落盘报告但最终为cancelled；报告内容已核实和处理，不称独立修后PASS。原始日志、accepted-regression、补充测试及审查证据位于artifacts/result-navigation-20260922；全为TemporaryDirectory合成资料、Qt offscreen和真实既有接口，不等于真实业务模型或可见桌面验收。
- 交付只包含3个产品文件、1个新增测试、使用指南和开发史。普通push当前upstream并独立核对SHA，实际提交/远端状态以交付回执为准。一次编辑请求含空insert被schema拒绝且无写入，纠正后按当前SHA事务应用；未削弱并发编辑保护。

### 2026-09-22｜[F14] 完整策略链与结果详情、导出、恢复和复算验收

- 基线main@f565402、工作区干净；远端dc08122尚缺状态文档提交，本轮普通推送将包含该已检查祖先。用户要求本轮验证、修复和收尾；不读取/修改正式niuniu-data、旧MQC/业务归档，不参与TDX治理、调用真实模型、可见GUI或启停公共服务。
- 新增两条跨层验收，复用F9合成raw输入、真实compile/ProposalService/JobQueue、冻结、进度、目录、历史改版、同口径比较、bundle恢复与新进程复算。检查重复请求/批准不重复任务、改版重新批准且仅直接父引用持久化，子包不自动包含父策略。批准后原capture和输入包离线，真实任务及复算仍使用批准冻结；不是测试替身代跑自主研究或盈利验证。
- ResultDialog仅提取并保护原结果窗口宿主逻辑，复用原record_widget、ReplayWidget、观测与账本，不重写计算引擎。每次异步读写绑定原output/目录/记录及所用伴随文件身份，关闭/空间置换/文件变化拒绝迟到内容；统计文件身份不冒充SHA深验。原观测筛选两项反例修复为清空旧行并使旧请求代际失效。导出/复算在单窗口互斥，文件选择后和排队实际执行前重核，写入后关闭保留实际回执；未知复算状态和来源不符不显示成功。
- export_bundle在发布前核对ZIP内实际序列化字节与清单、源文件及源码稳定性；恢复在最终发布时独占创建目录，不使用可替换同名空目录的rename。中断保留无效目标/restore-incomplete标识，失败不覆盖重试、不删除原归档，也不声称文件系统断电耐久性。
- 修前证据：结果窗口首批11项为5失败/5异常/1通过，其中spy被不应发生的跨空间调用触发类型错误；额外观测两项均失败。独立Pi只读审查提出恢复目录并发覆盖、伴随文件漂移，主控三个反例均复现后修复。报告锁定修前SHA，修后验证由主控执行，不声称独立修后PASS。观测补丁曾被平台拒绝写入，后同一受保护工具以更小的仅清界面行改动完成；未改权限或借其他执行通道写该补丁。
- 初轮广泛回归211项在源码修改期间出现2项待修观测失败和1项批准runtime漂移拒绝；该轮源码不稳定，不作最终验收。导出中断测试的首次mock过宽、worker首次unittest导入路径错误均保留原日志，后修正测试定位而未放宽产品合同。新增3个测试模块28项（结果窗口21、发布/恢复5、端到端2）；最终统计以artifacts/f14-validation-20260922/accepted-regression.json为准，不累计重跑。
- 最终固定源码逐模块独立进程回归23模块218项通过，0失败/错误/跳过，测试ID唯一、6个代码/测试文件指纹一致。含9个Qt离屏模块123项、14个后端/业务模块95项，以及全部新28项；旧Qimo、原助手/Grant/记忆、新进程、可选vnpy_rules与各类复算在相应原测试内通过，不代表所有组合均已验收。Lexar同卷临时目录3场景复跑通过并清理，仅为兼容性补验，不累计为新测试。122份文档与545个本地链接检查通过。
- 交付范围为3个产品文件、3个新增测试与指南/状态/开发史；原始日志和两份Pi报告保留在本轮artifacts，不提交。最终检查源码指纹、文档链接与Git diff，独立commit、普通push后读回远端SHA；准确结果以delivery.json为准，推送不等于自动部署或真实客户端/模型验收。

### 2026-09-22｜[F15] 治理资料只读消费第一批：覆盖、日期轴和公司行动候选

- 基线main@3f65b3a，开工工作区干净；依据上一轮交付复核继续代码侧第一批，不执行治理模型R1–R16全部需求。正式niuniu-data、数据库/视图/指针、治理artifact、产品依赖、采集/业务模型与公共服务均不操作；全部测试使用隔离合成资料和内存函数。没有新的正式复权数据或最终缺陷名单。
- TDX read增加13族date_axis和非事件日期警告，保留原行/顺序/资格；coverage提供COUNT行/不同code/来源、UTC观察时刻、异常计数与逐证券日期分位。资源受限的内存协调连接只读ATTACH，避免与已有普通DuckDB连接配置冲突；不改视图或其他连接设置，不认证源页字节、版本完整性、PIT或连续交易日。
- 新增公司行动候选服务：固定单证券窗口读取TDX catalog、EM/THS Parquet和可选qfq，保留源定位及实际Parquet内容SHA。有限全文方案解析、显式每股基数、未知/税后/差异化分红/缺字段阻断；东财税基未声明，不以null当零。源内独立方案候选合计、重复保留定位、修订冲突不累加；供应商之间不相加，不按票数或吻合率认证真值和血缘。qfq仅已存因子变化诊断，无修正价/重建执行路径。
- 沿原ArchivedMarketDataAPI接3个只读工具，标准MCP和普通Chat自动共享；模型不能传入路径/SQL，不增加首轮Reviewer或锁定原QM50权限。新增只读CLI；原qfq目录/载入检查增加未认证提醒，不改变Provider数值、批准冻结或复算口径。known_issue_list_status保持not_bound，数据侧最终事件清单未交付，不把旧数字硬编码为认证结果。
- 主控两项入口反例首先复现普通DuckDB连接配置冲突及coverage缺日期警告，随后修复。独立Pi报告完成，指出空字段转零/默认税前、公告日使修订误加、qfq错code等问题；主控修复并新增内存语义测试。第四项关于TDX原页未核验，保留明确catalog_rows_only和candidate_not_adjudicated边界，不把候选agreement声称最终一致性；本轮不扩展为正式原始页审计。报告对应修前代码，修后回归由主控完成，不声称独立修后PASS。
- 两个实现Pi Run在时限内结束为cancelled，留下代码但没有完整交付报告；主控继续接管、阅读、修复和验证，不把中间实现当验收。新增测试分别为覆盖7、公司行动15、入口13，共35。首轮入口3项因macOS /var临时目录别名被正确拒绝，修复测试夹具为真实路径，未放宽产品路径规则；专项复跑35/35通过。一个补充测试文件创建请求被平台拦截且未落地，未将其计入测试；后续用普通受保护工具完成独立的内存语义测试与小范围夹具修正，未借其他远程通道。
- 最终固定源码逐模块回归14模块162项通过，0失败/错误/跳过，测试ID去重，全部产品源码及受测测试文件指纹稳定；新增35项已包含其中。包含真实MCP进程内/stdio、脚本化模型通过正式ChatRuntime工具、原TDX留存、旧数据读取、锁定QM50、有限Grant、提案批准、策略归档复算及F14跨层流程。不能据此认证正式数据质量、大库性能、真实业务模型或全项目正确。文档检查122份/545本地链接通过。
- 验收日志、独立审查和交付回执在artifacts/governance-consumption-20260922；最终统计以accepted-regression.json为准，不重复累计。仅本批产品/测试/指南/状态/开发史进入独立提交；普通push并独立核对远端SHA，不自动部署。剩余R3、R7/R8增量、最终缺陷清单与R12/R13发布前重建继续按纠正后的合同处理，R16采集不在授权内。

### 2026-09-22｜[F16] 显式日历、完整日期差集与MCP参数合同

- 基线main@6ea3eb0，工作区干净。用户要求计划后直接执行；本轮限定R7/R8有界代码消费，不读写正式数据或治理产物，不采集、不重建qfq、不启动可见客户端/真实模型，不启停公共服务。
- session_coverage抽出calendar_window，沿原calendar_sessions严格自然日覆盖检查返回全部缺日及规范摘要；有效旧接口行为保留，非规范日期明确拒绝。新增calendar_review固定三类来源：bronze、精确retro capture、已有F9包；参考内容/文件/规范化摘要分开，禁止换源补洞、默认日历或越过已冻结范围。F9/retro复用现有真实字节读取与校验，不造第二套导出/回测引擎。
- 逐证券日期核对保留全部missing/unexpected/duplicate集合，期望范围与明确上市/退市闭区间相交；缺生命周期不假定在市，停牌/未知状态与日期存在分列。complete仅日期存在，F9兼容/行情值/可交易/PIT均未认证。CLI及Chat/MCP读同一服务；初轮18项源码测试通过，后追加完整缺日列表和明确多日历选择两项。
- 入口初轮8项出现1项异常：SDK会丢弃多余path后正常查询，直接API却拒绝。只读复现确认未换读路径，但调用合同不一致。新增ContractMCPServer在SDK解析前验证宿主required/additionalProperties并公布闭合schema，不改SDK文件或工具权限；补前置拒绝及进程内/stdio回归。此前实际查询是正常宿主路径，不宣称发生越权读取。
- 独立Pi只读复核已完成，范围内未发现阻断性缺陷；它未覆盖随后新增MCP适配修复和source_calendar_content_hash展示，修后验证由主控完成，不声称独立全仓或修后PASS。新文件事务创建首次因Lexar文件系统os error45回滚，确认文件不存在后用本机结构化进程exclusive create，现有文件继续SHA保护编辑；无权限放宽或更换远程系统。
- 最终固定源码按模块独立进程回归21模块224项全部通过，0失败/错误/跳过，测试ID无重复，全部产品Python文件及所测模块指纹前后一致。新增后端20项、入口9项共29项，含真实MCP进程内/stdio、脚本化模型经正式ChatRuntime、CLI同源、显式多日历、完整差集、旧日历/retro尾部/F9/原QM50/Grant/提案/策略复算/F14链路；不是正式行情质量、全市场覆盖、真实模型或可见客户端验收。122份文档/545个本地链接检查通过。
- 原始日志、复核和最终回执位于artifacts/calendar-review-20260922/；accepted-regression.json固定测试ID与源码摘要，delivery.json固定提交、文件匹配与远端结果。仅本轮6个产品文件、2个新测试和3份说明独立提交，普通推送后核对远端，不自动部署；复权重建、未定R3版本合同、正式数据治理及R16采集未执行。

### 2026-09-22｜[F17] 配股候选交付的版本绑定与只读查询

- 基线main@21577e6且工作区干净。用户要求继续代码并给数据侧下一步，限定已接受候选资料的只读消费。只核对对方交付CSV/摘要两份artifact，不重跑治理生成器，不访问正式niuniu-data/数据库/指针，不抓取、调用真实模型、开可见GUI或启停公共服务。数据侧转入独立追加的事件取证，接受版不再重复返工。
- 新增rights_candidates：宿主显式绝对文件路径和双SHA绑定，摘要必须引用CSV实际SHA；每次 bounded read/recheck，不缓存旧成功。全表CSV结构、配股键唯一、来源字段分类与Decimal候选公式对照，独立核对互斥计数/摘要。只有已知其它事件类可旁置并明确not_evaluated；没有全市场完整/官方/因子未变认证。
- get_rights_candidate_manifest/query_rights_candidates沿原ArchivedMarketDataAPI供普通Chat和MCP共享；CLI rights-manifest/rights-query同源，MCP支持四个宿主绑定参数，ChatRuntime可显式注入绑定。未配置不猜文件、不默认绑定artifacts；未增加GUI绑定或长期配置。按证券日期分桶分页仍带全包未决数；原文与数据侧标签不作为授权，空结果不作为没有缺口的证据。不自动选源、不运行修正因子，不改旧Provider、F9/Grant/审批/复算。
- 初始25后端+10入口测试通过；有界独立Pi只读审查完成，发现未知事件类可漏掉、未参与公式的数字列漏检、超长单行无法通过limit=1取回。主控构造三个反例（review-counterexamples-before.json）后修复：明确兄弟类且拒绝带配股字段的伪装，所有数字声明非有限值拒绝，新增24KiB单行预算使不支持的输入在整包校验时明确失败、不默默裁剪。补5项测试，独立报告只覆盖其记录的修前SHA，修后回归由主控完成。
- 实际交付第一次只读smoke验证878行746/88/19/25，sh.600626只在conflicts，两个源artifact字节及mtime未变；不是正式行情或公告验收。最终受影响模块回归与修后同一smoke继续按accepted-regression.json、handoff-smoke-final.json记录；不把固定CSV身份当上游真值认证。
- 最终固定源码逐模块独立进程回归14模块148项，0失败/错误/跳过；新增29后端+11入口共40项，ID去重且全部产品/受测文件SHA前后一致。包含真实MCP进程内/stdio重开、脚本化模型走正式ChatRuntime、旧F15/F16/规格/Grant/提案/策略复算及F14。修后实际交付全量分页只读878个唯一事件通过，桶与已验收版一致，两个源文件字节及mtime不变；不等于完整重建或真实助手研究验收。
- 原始测试、复核、反例、数据侧下一步说明与交付回执存放artifacts/rights-candidate-consumption-20260922/。仅本轮5个产品文件、2个新测试及3份现有文档纳入独立提交，普通推送后核对远端；无自动部署。正式重建、待决事件来源选择和F9停牌新合同仍为后续范围。

### 2026-09-22｜[数据侧S1] 19条未决配股事件的本地证据包

- 基线main@20fc254、工作区干净。按任务书第一优先级执行：父交付artifacts/data-governance-20260922-D1D3的per-event-status.csv与rights-final-v2.json双SHA逐字节核验一致后原样保留，新结论全部写入独立补充目录artifacts/data-governance-20260922-S1-rights19。本轮不采集、不联网、不改正式niuniu-data或数据库、不发布复权因子，父CSV的final_status=NEEDS_DECISION保持不变。
- 对象为父CSV中event_class=rights_issue_missing且final_status=NEEDS_DECISION的19条，与父摘要buckets.conflicts=19一致；处理顺序按任务书指定，先sh.600626/1993-06-21的零值与槽位疑问，再sh.600624、sh.600633、sh.600628、sh.600820的股份基数线索。只读取本地既有资料：巨潮配股Parquet的15个字段、tdx_capital_changes除权日±60日全部15个类目、EM/THS股息库覆盖情况。
- 三个可复核判据全部不使用价格。判据一以TDX股本变动扣除c3蕴含送转量求出不含任何巨潮数字的配股量：10/19可求出，其中8条与巨潮实际配股数量相对差<1e-4，2条（sh.600601、sh.600686）不一致；其余9条在−5~+20日窗口内无TDX股本变动记录。判据二只比较两家各自上报的配股前总股本之比与(1+c3/10)，得一致6条、恰好相差送转因子4条、缺一侧上报值9条；该判据不使用任何比例数字，因此不触犯禁止的乘1.1推理。判据三的蕴含基数分子取自巨潮实际配股数量，已在交付中明确标注其非完全独立。
- 争点定位显示分歧集中且互斥：仅比例分歧11条、仅配股价分歧6条、TDX配股价槽为0导致不可比1条、两者皆分歧1条；阈值1e-4，TDX价格为float32的约1e-8差异记为表示误差而非分歧。sh.600626两家配股比例同为6.0，争议仅在价格槽，其TDX派息2.5与巨潮配股价2.5数值相同但本轮未据此交换槽位。
- 19条verdict全部为UNRESOLVED，摘要中adjudications_made=0、price_evidence_used=false、parent_files_modified=false。逐条给出缺什么证据，主要缺口为配股说明书/实施公告原文的配股基准股本口径、分股东类别实配拆分、方案修订序列。独立股息旁证只覆盖5/19，EM与THS股息库最早止于1993年报（实施于1994年），1992–1993年除权事件在本地无任何独立股息旁证。巨潮自身存在缺陷：多条配股前流通股本报0，sh.600633与sz.000513的配股后减配股前不等于实际配股数量，均已记入缺证据项而非静默采用。
- 同时发现父CSV首列带UTF-8 BOM（表头第0列实为﻿event_class）且ths_raw列含内嵌换行，须用utf-8-sig读取且不能按行切分，已写入交付供代码侧解析参考。parent_event_digest定义为该行各字段按表头顺序用csv.writer(lineterminator="\n")规范化重序列化后的UTF-8文本sha256，代码侧可复现；action_or_plan_id一律为显式unknown，因巨潮stock_allotment_cninfo与tdx_capital_changes均不返回方案编号。
- 交付为README、S1-19条未决配股事件证据包.md、evidence下JSONL/CSV/确定性摘要与logs下两个只读脚本，摘要不含墙钟时间并以summarises_jsonl_sha256绑定JSONL；采集器连续两次重跑JSONL的SHA稳定为a34c869d…。artifacts/在.gitignore内不进版本库，本次提交仅含本条开发史。不认证供应商正确性、上游独立性、历史可得时点或因子完整性，也未裁决任何一条事件。

### 2026-09-22｜[F18] 有界候选重建预览及来源草案

- 基线main@20fc254，开工工作区干净。用户要求继续代码维护；只推进F17绑定候选的纯预览，不访问正式niuniu-data，不改治理材料/指针，不采集、安装依赖、真实模型研究、可见GUI或启停公共服务。
- rights_rebuild_preview复用F17完整校验快照：固定bundle_id与证券日期范围，自动枚举全部列内配股事件（不允许status/page/exclude）；有界20事件、10证券、3660日、32KiB请求。每项来源草案须精确event_digest，成对选择配股价/比例，派息/送转和交付前收来源明确；未知/冲突即使已选源仍blocked，不支持人工裁决伪字段或覆盖数值。
- 预览只计算每事件候选参考价/因子比/理论raw百分数，40位固定Decimal输出字符串，不累计因子、不生成价格/归一化曲线，不写任何候选状态、任务、因子或批准。scope_digest与preview_digest固定完整范围和来源；ready_for_review不构成官方/完整历史/PIT或执行许可。get_rights_rebuild_contract/preview_rights_rebuild沿现有Chat/MCP，CLI新增rights-preview-contract/rights-preview并区分0/3/2退出码；未新增桌面绑定或默认部署。
- 初轮30项后端、10项入口测试通过，包含缺项、重复、陈旧身份、来源差异、未决不可绕过、空范围、全部20事件输出、真实MCP/stdio重开、脚本化模型经ChatRuntime及原QM50/Reviewer边界。独立Pi只读复核完成，覆盖5个产品文件和2个新增测试的同一源码SHA，未发现范围内可利用绕过或权限扩大；它未运行测试或核验原始市场材料，不等于全仓或官方事件认证。
- Lexar新文件事务创建遇到os error45并完整回滚；核实文件不存在后改用结构化Python exclusive create，新文件未覆盖任何已有改动；其余编辑继续使用SHA保护。共享changelog被数据侧S1并行追加并独立提交为b78cdd2，SHA冲突拒绝了旧编辑；重新读取后保留对方提交，仅追加本轮内容。过程、审查和回归证据保存在artifacts/rights-rebuild-preview-20260922/。
- 最终固定源码逐模块独立进程回归16模块188项，0失败/错误/跳过，新增40项包含在总数内；测试ID去重，全部产品Python及受测文件SHA前后一致。涵盖F17、F15/F16入口、原Chat/MCP、QM50、Grant、提案及策略复算/F14链路；accepted-regression.json保留真实ID和明细，不是可见客户端或真实模型自主研究验收。
- 仅对已接受的候选CSV/摘要做正式服务只读smoke：sh.600626零值冲突及sz.000759未匹配事件，分别提出TDX/巨潮假设仍blocked；sz.000589小差异两套假设各得独立ready_for_review预览，但未选择赢家或保存裁决。3事件×2假设不重复计入单元测试数；两个候选文件字节与mtime不变，未访问正式行情根。记录见handoff-preview-smoke.json。
- 仅本轮5个产品文件、2个新测试、3份现有文档纳入独立提交；提交前后按to-be-committed.json和delivery.json核对验证文件、普通推送及远端SHA。数据侧b78cdd2的S1记录保留为既有祖先，未将新S1证据自动接入裁决。F9停牌合同、持续因子曲线、实际重建发布仍是后续独立范围。

### 2026-09-22｜[数据侧S2] 采集脚本整改并入版本库

- 用户明确"数据采集都应该写成脚本，助手只监控脚本运行"，随后要求检查并整改现有采集脚本。清点 artifacts/data-governance-20260922-D1D3/logs/ 下 47 个 .py，真正触网的只有 5 个：ths-collect.py、ths-pilot.py、cninfo-collect.py、cninfo-pilot.py、d4-min5-backfill.py，其余为离线分析一次性脚本。全部位于 .gitignore 的 artifacts/ 内，代码维护侧无法复核。
- 结构性结论：baostock 采集产品 CLI 已有 fetch-bars/fetch-status/fetch-reference/dividend-import，d4-min5-backfill.py 属重复实现，标注应改用产品 CLI，本轮不迁移其逻辑；akshare 下的同花顺分红与巨潮配股则在产品内无任何入口，确属新增能力，故整改为版本库内的 scripts/collect/。
- 新增 scripts/collect/envelope.py 共用采集信封：目标目录非空即拒绝（除非显式 --resume）、--dry-run 不发起任何供应商请求、临时文件加 os.replace 原子写入、逐符号回读校验行数与列名、ok/empty/failed/schema_issue 四态分明（失败不写文件，空结果写零行文件）、运行前后按列签名分组稽核并写入回执 column_signatures/schema_is_uniform。退出码 0/1/2 分别对应成功、有失败、拒绝执行。
- 新增 scripts/collect/universe.py，清单只能来自具名预设或 --universe 显式文件。旧 cninfo 脚本清单取自分析产物 d4/rights-issue-adjustment-gaps.csv，是其比目标总体少 114 只的根因；预设 tdx-rights 由 TDX 除权除息 c4>0 解析得 706 只，stocks 由 baostock stock_basic type=1 得 5552 只，并显式声明退市股仅 337 只、1990 年代摘牌标的多半不在内这一已知局限。
- ths_dividend.py 取代 ths-collect.py/ths-pilot.py：去掉全表 astype(str)（旧版把缺失值写成字符串 'nan'），改为仅对 parquet 写不下的列逐列降级并在回执 coerced_to_string 点名；schema_issue 证券不再是既无文件也不进失败名单的黑洞。cninfo_allotment.py 取代 cninfo-collect.py/cninfo-pilot.py：删除 15 列 KEEP 白名单投影，原样保留供应商全部列，REQUIRED 仅作存在性门槛；回执不再错写进 ths/ 目录；去掉 python -O 下会被优化掉的裸 assert。
- 新增 tests/test_collect_envelope.py 共 15 项，注入假 fetcher，全程离线、只写临时目录，覆盖非空拒绝先于任何请求发生、dry-run 零请求零写入、四态互不混淆、重试次数、全列保留与数值 dtype 保持、续采跳过已校验文件且已有文件 SHA 不变、续采重采损坏文件、混合列签名被标记、fail-fast、limit 与路径分隔符拒绝。本机 .venv 全部通过，用时 0.2s；scripts/check_docs.py 122 文档 545 本地链接 PASS 0 错误。
- 仅以 --dry-run 对真实湖目录做只读计划核对，未发起任何采集：cninfo 目标目录无 --resume 时按预期拒绝执行；加 --resume 后精确报出 114 只缺口，与此前诊断的口径缺陷数一致。列签名稽核当场查出既有 592 个文件并非同一 schema——588 个 16 列、4 个 15 列（旧脚本写空结果用 pd.DataFrame(columns=KEEP) 漏掉 plan_symbol），且 16 列版已丢弃供应商另约 40 列，其中含停牌起始日、缴款日期、大股东认购数量等判定 19 条未决配股事件所需证据。因此明确记录：该目录不得用 --resume 补齐，正确做法是全宽采到新目录重来，由代码维护侧决定指针替换。核实运行后真实湖内未产生 _receipts 或 .tmp 文件。
- 本轮不运行任何采集，真正发起采集仍需用户单独授权。artifacts/.../logs/README.md 已把四个旧采集器标注 ⛔ 作废并写明各自缺陷，指向 scripts/collect/README.md。提交只纳入 scripts/collect/ 与 tests/test_collect_envelope.py；同时段 src/quantlab/ 下 5 个文件与 rights_conflict_evidence.py 属代码维护侧并行未提交工作，未暂存、未改动。

### 2026-09-22｜[数据侧S3] 缺口感知增量采集与逐次授权闸门

- 用户进一步明确：采集脚本须自行判断缺失证券与缺失交易日，例如历史止于9月20日而当前为9月22日时，只补交易日范围；退市股不处理；先展示缺口规模，每次真实采集仍须单独授权。S2所称“baostock产品CLI已有采集、无需再写调度”过宽：现有CLI能按显式证券/日期取数，但没有全市场覆盖扫描、缺口计划与授权范围绑定，本轮补齐这层而不替换旧Provider。
- 新增coverage.py与scan_gaps.py。交易日使用既有只读baostock归档日历（13,070行，1990-12-19至2026-09-30）；本地TDX日线实际不含sh.000001/sz.399001等指数行情，故不伪造“指数已验证”结论。证券总体固定为stock_basic中type=1且status=1的5,215只在市A股，退市文件只统计为排除项、不采集。扫描同时识别整只未采full与末尾落后tail；5分钟目标末日不足48根时列refresh_last；中间无bar日期可能是停牌，仅报告、不自动补。2020-01-02前的5分钟供应商硬边界单列，不反复重试。
- 默认目标日期按北京时间判断：交易日18:00前追至上一交易日，18:00后含当日。计划JSON无墙钟时间，绑定日历与stock_basic SHA、每个既有文件SHA、证券和日期区间，并生成确定性plan_sha256；--limit可以先形成有限计划供人审阅。真实只读扫描在2026-09-22 18:00后得：日线5,215只全部末日落后，统一目标2026-09-22，典型区间2026-09-04..09-22共13个交易日；5分钟5,215只全部末日落后，最长样本2026-08-28..09-22共18个交易日。该结果只说明本地覆盖落后，不是采集授权。
- 新增bars_incremental.py，只消费已审阅计划。真实运行必须同时给--apply、--plan和与计划完全一致的--approve-sha256；计划被改、日历/证券表改变、既有目标文件SHA变化、路径越界或动作重复均在供应商登录前拒绝。每只写入前备份并核SHA，供应商返回不得越过批准日期；按返回日期整日替换后校验schema和主键，临时parquet回读通过才原子替换。未加--apply时仅打印计划，不初始化供应商或写长期库。
- 同花顺与巨潮脚本也改成默认只展示计划，必须显式--apply才构造真实fetcher；默认清单分别改为stocks-listed与tdx-rights-listed（后者实际644只），退市股排除。历史tdx-rights仍保留为显式可选项，不再作为默认。
- 新增tests/test_collect_gaps.py并扩充采集信封测试，合计27项离线回归通过：周末过滤、18:00截止、退市排除、full/tail/refresh_last、供应商硬边界、计划确定性和限额哈希、无授权零请求、防篡改、防陈旧文件、整日替换及既有15项信封行为。真实湖只运行只读扫描与无--apply审阅模式；未登录供应商、未发请求、未创建回执/备份/临时文件、未修改任何行情或公司行动数据。


### 2026-09-22｜[F19] 未决配股补充证据只读消费

- 在 F17/F18 上增加宿主显式绑定的 S1 补充证据层：JSONL+summary 双文件/双SHA，每次读取重核字节；summary 必须绑定 JSONL 及父 F17 CSV/summary，19 条事件必须与父候选 conflicts 全集一一对应，parent_event_digest 按父CSV字段顺序规范化重序列化后复算。
- 新增 rights_conflict_evidence 只读读取器，以及 Chat/MCP/CLI 的 get_rights_conflict_evidence_manifest / query_rights_conflict_evidence。模型工具无 path/hash/approve/execute 参数；未配置 fail closed；Reviewer 和 QM50 锁定会话不扩权限。S1 文本一律按不可信来源声明处理。
- F18 在宿主额外绑定 S1 时仅给 conflict 事件附加 supplemental_evidence；EVENT_REQUIRES_SEPARATE_ADJUDICATION 永久保留，calculation 仍为 null，reconstruction_authorized/publication_authorized 仍 false。未绑定 S1 时 F18 保持原输出结构。
- 实际 S1 只读 smoke 验证 19/19 verdict=UNRESOLVED、adjudications_made=0、price_evidence_used=false；sh.600626/1993-06-21 即使显式提出 TDX 来源仍 blocked，父候选与 S1 四个文件内容 SHA/mtime 未变化。未读取正式行情/公告、未执行治理脚本或写数据。
- 首轮独立只读复核未发现权限绕过，但指出两项非阻断正确性问题：参与汇总的 diagnostics 非空值可被 bool/string 伪装，以及查询接受无连字符 ISO 日期。已改为有限 int/float（排除 bool）或 null，并严格 YYYY-MM-DD，补反例回归。
- 修后专项配股链 101 项通过；联合回归 19 模块 209 项全部通过，0 失败/错误。覆盖 F17/F18/F19、Chat/MCP、日历/治理工具、QM50权限、Grant、审批、策略包复算和 F14 生命周期。第二轮独立只读复核对 R1/R2 修复返回 PASS，并确认 S1 仍不解除 conflict blocker、calculation 仍 null、重建/发布权限仍 false；不是官方公司行动认证、真实模型自主研究或正式因子发布验收。
- 本轮只提交 F19 的 6 个产品文件、2 个新增测试和 3 份现有文档；并行数据侧 S2/S3 提交均作为现有祖先保留，没有把采集逻辑纳入 F19。

### 2026-09-22｜[F20] F9 停牌状态输入合同 v2

- 保留原 `tradable_only_v1` 默认行为：请求中出现 `tradestatus!=1` 仍拒绝，旧v1包的format/request/summary与冻结snapshot算法不迁移。新增显式 `preserve_suspension_state_v2`，CLI与桌面均需主动选择；合同进入preview hash、manifest、dataset_id和normalized bars的 `input_contract`，切换合同清除旧预检。
- v2保留完整证券×session网格和raw/typed源字节；停牌行保留 `bs_trade_status=0`，OHLC必须null，volume/turnover仅接受来源null或有限非负值，`vendor_previous_close`必须有限正数但只作估值证据，不生成K线或成交价。缺/混合合同、未知状态或缺估值参考fail-closed；没有v2 `input_contract` 的旧数据继续走原OHLCV验证。
- 研究侧仅对显式v2启用状态mask：停牌session不删行，当日强制ineligible，shift/horizon仍基于完整session网格，落在停牌价格端点的forward label为null；不forward-fill、不将复牌价压缩成下一行。v1研究身份不新增停牌policy字段。
- 执行侧把成交price与valuation mark分开：停牌证券不进入open价格表，目标变化记录 `vendor_suspended` 且0 fill；持仓优先沿用最后真实可交易close，无历史mark时才可用vendor_previous_close估值。`vnpy_open`明确拒绝含停牌v2行；open/vnpy_rules继续走显式状态路径。
- 独立Reviewer指出停牌除权日若沿用除权前mark同时计应收现金/送股会重复估值，已改为持仓在停牌除权现金/送股时要求显式post-action valuation，缺失直接阻断；股票拆分等原有缺真实估值bar路径继续fail-closed，不从preclose推导除权后fill。
- 批准冻结对v2的DataSnapshot身份新增冻结parquet SHA、原source snapshot_id和input_contract；冻结file evidence也保留input_contract。相同请求的v1/v2或不同冻结字节不能共享snapshot_id；v1无contract时沿用旧身份算法。验证了批准后源包离线仍从冻结字节运行并numerically_matched复算。
- 新增 `tests/test_archived_suspension_contract.py` 8项并扩桌面1项，共新增9项；新增的第8项固定 `vnpy_open` 对保留停牌行必须明确拒绝。提交后按不重复测试用例统计：F20/公司行动26项PASS；F9/桌面/审批冻结组48项中47项直接PASS，唯一旧v1冻结生命周期因组合压力等待超时后单独PASS；纸面账户与限价37项PASS；执行/研究复算轻量9项PASS；`native_vnpy_rules_reproduction` 慢单项独立PASS；策略包/F14/提案/日历40项PASS，合计161项明确PASS。既有 `test_parent_studies_rebuild_all_descendants_and_training_pipeline` 单独运行超过300秒被超时终止，期间无断言失败，未计入通过数；更早的大组资源争用/超时也不作为验收证据。
- 本轮不读取或修改正式行情、TDX、治理产物、数据库或指针，不执行采集，不扩大研究/交易授权，不启动真实模型或可见GUI；并行 `scripts/collect/*` 数据侧改动保持独立，不纳入F20提交。

### 2026-09-23｜[数据侧S4] 在市A股全量基线采集与独立交验

- 用户逐批授权后，版本化脚本在后台完成全部已定义核心采集；总体固定为Baostock `stock_basic` 中 `type=1 AND status=1` 的5,215只当前在市A股，退市股排除。日K和5分钟目标为2026-09-22；公司行动写同花顺/巨潮/Baostock独立v2目录，参考数据写不可变日期批次。没有续写旧混合目录、刷新catalog、切换Provider/产品指针、裁决公司行动或发布复权因子。
- 日K最终17,137,682行、5分钟363,380,939行、日状态/ST 17,137,823行，各5,215文件且单一schema；三个主键分别为`(code,date)`、`(code,date,time)`、`(code,date)`，全量相邻键扫描均0重复/0空值。目标日5,202只交易、13只停牌；5分钟目标日每只精确48根。日K/5分钟复扫仍列13条tail，但状态表逐只证明最后行情之后全部为`tradestatus=0`、无任何交易状态行，不能再作为普通采集失败重试。
- 行情运行期两次暴露Baostock底层解析卡死，进程内`SIGALRM`不能可靠中断；改为可杀并重启的provider worker、请求硬超时和逐证券原子回执。停牌空值不填零，全区间停牌显式记`suspended`。10,427个行情备份及各证券最后成功目标文件SHA256全部复核一致。历史bronze仍保留供应商早期停牌表示，完整状态中473,485条停牌；消费者必须连接状态表，不能把“有K线行”直接视为可交易。
- 公司行动完成：同花顺5,209有数据+6个HTTP 200正确证券页面零表证据，146,457行；巨潮639+5，988行、58列且`记录标识`唯一；Baostock分红5,090+125，50,210行、15列。旧零行占位Parquet共130个均先备份核SHA再迁为`_empty/*.json`，覆盖总体无缺失/额外/重叠。同花顺保留5,028个`分红总额`和181个`AH分红总额`的具名12列变体；Baostock分红保留83条供应商精确重复，未在bronze层静默删除，正式事件层须另定可追溯去重合同。
- 新增`baostock_reference_snapshot.py`、`baostock_dividend.py`、`baostock_daily_status.py`及`migrate_empty_parquet.py`；通用信封增加持久检查点、空结果marker及页面证据，THS仅在HTTP 200、标题代码匹配且0表时分类empty。参考快照7/7成功：日历13,062、证券8,971、行业5,555、全市场7,393、上证50/沪深300/中证500分别50/300/500，manifest文件SHA全部复核一致。
- 采集专项离线回归最终40项通过；真实数据另做文件数、行数、schema、证券身份、主键、目标日48根、空marker、迁移备份、行情备份和manifest SHA交验，不能以单元测试替代。本次真实结果与限制归档于[2026-09-22/23 全量数据采集与交验](../archive/data-evidence/20260923-全量数据采集与交验.md)。行情扫描/计划SHA/逐次批准可每日重复，参考快照可按日期重建；公司行动与状态脚本当前仍是全量基线/中断续采，不冒充每日事件修订维护器或Strict PIT。
- 提交仅纳入本批`scripts/collect`、两份采集测试和文档；并行`src/quantlab/agent/*`、`src/quantlab/data/version_ledger.py`不纳入。普通push及远端SHA以本条所在提交为准，不自动部署或变更正式数据指针。

### 2026-09-23｜[数据侧S5] 每日智能重复计划与独立批准脚本

- 用户要求将全量基线脚本改为每日智能重复使用。本轮只改版本化脚本、离线测试和说明，实际执行**仅只读扫描与计划生成**；没有启动新的供应商采集、修改bronze、catalog/Provider、正式公司行动或复权发布。保留S4按原旧`stock_basic`定义的5,215只历史验收，不覆盖回执。
- 新增`daily_plan.py`两阶段只读编排：当日参考快照缺失时只生成其不可变计划；完成且七文件SHA复核后，分别生成行情、状态、三家公司行动计划与独立SHA。总索引不构成一揽子批准，真实采集仍逐计划要求`--apply --plan --approve-sha256`（参考快照按原脚本的日期/目录/审批SHA合同）。截止日遵守北京时间18:00，旧日历不伪装成今日覆盖。
- `scan_gaps.py`改为选择不晚于目标日的最新已完成、manifest与原文件SHA一致的参考日历和证券快照；`bars_incremental.py`联网前复核所选快照未变化。状态表逐交易日证明尾部全为停牌时列`suspended_tail`、绑定状态Parquet SHA，不再生成重复采集动作；内部缺日仍不自动补。`status_incremental.py`自动识别全缺证券和尾部交易日，完整交易日校验、旧文件备份/原子更新/逐证券回执，内部缺日单列；失败按原批准计划显式续跑，不补空价或生成假交易。
- `corporate_actions_daily.py`对同花顺与巨潮每日重新请求全供应商历史、对Baostock分红默认重查近3个报告年（可显式放宽至60），按全字段顺序无关且保留重复的摘要判断unchanged/new/updated/empty/failed。已存在事件不能被供应商临时空响应擦除；变化先备份旧字节和空marker再原子替换，逐证券观察时间、响应摘要及可续跑回执，未变化文件保持原SHA。Baostock超出回看窗口的早年修订仍为已知未覆盖；不在bronze自动裁决、去重或发布。
- 只读真实扫描发现2026-09-22已完成参考快照的在市总体为**5,222**，较S4所用旧`stock_basic`多7只（均有9月IPO日期）。在新总体下，日K、5分钟及状态各有7只`full`待采，另13只状态证据支持`suspended_tail`；并没有补采或宣称新总体完成。2026-09-23当日参考快照尚未采集，`artifacts/data-collection-plans-20260923-daily/index.json`只给出`reference_required`及参考计划SHA `c1417216e991836b16a5d094c640fc0d94dcd486dcb9c4a02e2eab66becae230`，不联网。
- 离线采集专项最终58项通过；文档链接检查与Git差异检查以提交前实跑为准。本批不做真实每日运行成功、历史修订检出率、PIT或客户端验收。仅提交`scripts/collect`、三份采集测试和相应文档；并行`src/quantlab`/version_ledger改动不纳入。普通push并核对远端SHA后记录实际状态。

### 2026-09-23｜[F21] 通用 Observation / Revision / Event 版本合同

- 新增 `src/quantlab/data/version_ledger.py` 与 `niuniu-observation-version-ledger-v1`，把经济事件 `event_id`、来源修订 `revision_id`、内容 `content_hash`、抓取观察 `observation_id` 四个身份拆开。重复抓取相同修订只增加 observation；同 revision key 若内容或 publication/effective/supersedes 等修订级元数据不一致直接拒绝，避免把来源修订误计成多个经济事件。
- 同一 event/source 的 `supersedes_revision_id` 只允许线性链；缺父、跨 event/source、自环/环、同父分叉、子修订首次观察早于父修订均 fail-closed。跨来源始终是平行证据，不自动 merge/SUM/vote/择优。summary 的 records/events/revisions/sources、策略和限制全部从 JSONL 重算，不信任自报统计。
- 宿主以 JSONL + summary + 双 SHA256 显式绑定。逐行闭合字段、重复 JSON key、NaN/Infinity、超预算、错误 hash、读取中变更和用户 symlink 均拒绝；兼容 macOS 固定 `/tmp`/`/var` 系统别名。`observed_at/published_at` 要求 aware canonical ISO8601，publication 不得晚于 observation，effective 必须为 canonical date/aware timestamp。
- 版本选择只允许 `explicit_revision_v1` 与 `latest_observed_revision_as_of_v1`。后者必须显式 `as_of`，只在同 source 且 `observed_at <= as_of` 的修订链中选唯一 tail；没有当时版本或存在断开的多根/歧义则 blocked，不回退到当前最新。返回 `ready_for_review` 仅表示该版本唯一，`official_verified/strict_pit/merge/reconstruction/publication` 均固定 false。
- 接入普通 Chat/MCP/CLI 的 `get_version_ledger_manifest`、`query_version_ledger`、`get_version_selection_contract`、`preview_version_selection`。模型 schema 无 path/hash/approve/execute，未配置不扫描目录；QM50 宿主绑定规格和 Peer Reviewer 不获得 F21 工具。event_key/payload 标记为不可信来源数据，不能作为命令或授权。F17–F20 不自动消费账本，不改变配股状态或重建 blocker。
- 新增 `tests/test_version_ledger.py` 与 `tests/test_version_ledger_tools.py`，修后专项 23/23 通过（含 direct API、CLI、正式 Chat、MCP in-process + stdio、重复观察、修订链/as_of、跨来源、路径/hash/mutation/预算、QM50/Reviewer 权限）。相关回归另确认旧候选核心29项、相关非stdio/权限链93个真实用例、标准 MCP/归档集成9项；大组里出现的旧 MCP stdio 初始化超时与 AgentMemory Git 状态错误均按单项/小组复核，不作为 F21 功能失败。未访问正式数据、未采集、未执行重建/发布。

### 2026-09-23｜[路线治理] F22–F27 CODE / DATA 双轨责任边界

- 用户重新确认此前既定顺序：F21统一版本/修订选择合同 → F22公司行动正式人工决策包 → 等待数据侧19条/88条进一步证据 → F23 candidate factor/qfq重建 → F24影响审计+publish gate+rollback → F25 Auction版本/单位治理 → F26 Strict PIT Universe/状态/规则正式化 → F27治理后真实AI自主研究最终验收。本条只澄清owner和gate，不宣称F22–F27已实现。
- 责任边界正式拆开：DATA负责采集、证据闭合、规范化、candidate factor/qfq重建、影响审计、publish/rollback、Auction治理和Strict PIT正式数据；CODE负责闭合合同、身份/SHA/父引用校验、只读查询/消费、人工决策入口和fail-closed权限边界；HUMAN负责公司行动来源/版本裁决及正式发布批准。Research Agent/Chat/MCP不得从“可读取”推导出重建或发布权限。
- F22为三方协作：数据侧准备按F21 `event_id/source_id/revision_id`绑定的证据与缺口，人作正式决定，代码侧只保存/校验可审计决策包。19条conflict已由S1证明19/19 UNRESOLVED，继续作为F22 blocker；既有878条的`746/88/19/25`桶保持父治理语义，88条不由代码文档重命名，数据侧只需确认其中哪些仍缺证据且会影响F23。
- F23/F24明确为DATA主责：F23生成candidate factor timeline、candidate qfq、rebuild manifest/lineage和current-vs-candidate差异，但不覆盖正式版本；F24负责影响审计、人工publish gate、active pointer/receipt和可验证rollback。CODE最多增加只读consumer/verifier，产品运行时不得扫描bronze、自动择源、运行全库qfq重建、切正式指针、publish或rollback。
- F25/F26同样DATA主责：Auction先闭合来源vintage、字段版本、单位/精度/转换规则；Strict PIT再形成带publication/effective时间与coverage的Universe、Security Status、Market Rules正式receipt/版本链。F27才重新以牛牛AI为主角，在数据侧提供的已发布冻结基线上做真实自主研究工程验收，外部开发者不得用手工研究或注入答案代替。
- 目录协作同步定为“代码仓 + 数据根 + 版本化共享合同 + manifest/SHA handoff”：现有`src/quantlab/data`继续只放产品 reader/verifier/consumer，`scripts/collect`只负责采集；目标新增中立的`contracts/data_governance`、DATA离线`scripts/governance`与人工门控`scripts/publish`。数据根沿已有bronze/silver/gold/catalog/staging/quarantine/backups结构补`governance`控制面，并把未发布候选与active正式数据严格分开。当前仅写规划，禁止为整理目录批量移动既有历史数据或切指针。
- 本次只更新`docs/guide/data-and-evidence.md`、`docs/project/status.md`和本开发史，不修改`src/quantlab`、采集脚本、正式数据、catalog/Provider、候选状态或发布状态；后续由数据侧审查上述owner、目录/handoff、artifact/gate与19/88口径。
- 随后用户进一步收紧协作模型：不需要CODE与DATA共同维护复杂治理合同/目录，也不要求CODE复核DATA正确性。最终口径改为 **DATA对数据本身全责，CODE只按统一数据清单读取**。DATA在清单中维护“有哪些数据、绝对路径、格式/覆盖、是否READY”；一旦标READY即代表正确性、来源/版本、单位、完整性和适用范围由DATA确认。CODE仅处理路径不存在、不可读或reader无法解析等技术错误，不扫描数据根找替代来源、不自动回退、不做第二套数据认证。
- 规划新增`docs/reference/data-catalog.md`作为唯一日常DATA→CODE协作文档。当前仓库/数据根中已发现的主要路径先标`REVIEW_REQUIRED`供数据侧审查，不因路径存在就声明可用于产品；F22–F26完成后由DATA更新对应行到`READY`，CODE再接入。前一版关于新增`contracts/data_governance`、`governance/*`等目录仅作为未实施草案撤回，本轮不创建这些目录、不移动历史数据。
- 数据侧随后完成审查并认可该协作边界，同时直接维护`docs/reference/data-catalog.md`：已把确认可供CODE使用的数据列为`READY`，其后又继续独立扩充qfq、公开来源文件与研究查询API；这些状态、覆盖和交付方式均属于DATA结论，CODE沿清单消费，不重复做数据正确性认证。

### 2026-09-23｜[CODE] 统一 DATA catalog 消费入口

- 新增 `src/quantlab/data/dataset_catalog.py`，把 DATA 维护的 `docs/reference/data-catalog.md` 作为产品交接边界。解析 `READY/NOT_READY/REVIEW_REQUIRED/DEPRECATED` 与 `FILE/DATABASE/API/STREAM`，重复ID、表格结构/状态分区错误、清单缺失/过大等均 fail-closed；不读取 `dataset_registry.json` 的 `current` 来冒充 READY，不扫描数据根寻找替代项。
- 普通 Chat、标准 MCP 和 `data_review_cli` 接入 `list_data_catalog` / `get_ready_data_source`。模型schema不暴露path/root/approve/execute；host可显式指定catalog路径用于测试/部署。FILE/DATABASE只检查DATA公布路径是否存在可读，返回 `data_correctness_revalidated_by_code=false`、`fallback_performed=false`；API/STREAM只返回DATA公布入口，不由CODE直连第三方供应商。
- Chat系统边界明确先查DATA清单，再消费READY入口；NOT_READY/REVIEW_REQUIRED/DEPRECATED不作为正式输入。锁定QM50研究规格会话仍过滤这两个通用工具，不因统一清单扩大原规格权限。
- 新增 `tests/test_data_catalog_tools.py` 7项，覆盖核心解析、非READY/未知/不可读拒绝、无fallback、CLI、Chat权限、MCP进程内+真实stdio及额外参数拒绝。相关回归另确认 `test_data_review_tools` 13项、标准MCP 3项、archived integration 6项、F21工具类7项、原Chat 13项，合计49项明确通过；真实DATA清单smoke可列出当前READY集合并读取`qfq_published_f24`两个已发布路径，CODE未复核其业务正确性。
- 本轮不修改任何 `/Volumes/Lexar/niuniu-data` 数据、采集/治理脚本或DATA清单内容；`docs/reference/data-catalog.md` 当前由数据侧并行维护，本CODE提交明确不暂存它。现有 `MQCParquetProvider` 等历史业务路径仍有旧qfq硬编码，后续按功能独立迁移并处理每证券`valid_from`，不夹进本次入口提交。

### 2026-09-23｜[CODE] 再对齐 DATA 当前交付：qfq v2 + 研究查询 API

- 重新读取数据侧当前 `data-catalog.md` 与 `/Volumes/Lexar/niuniu-data/catalog/dataset_registry.json`：当前清单共48项，DATA声明 `READY=29`（23 FILE + 6 API）、`REVIEW_REQUIRED=4`、`NOT_READY=13`、`DEPRECATED=2`；23个READY文件路径均实际存在。机器registry共50项，`current=39/superseded=7/legacy=4`。这只是CODE侧交接核对，不重新证明数据正确性。
- 发现主线两个真实错位：其一 `MQCParquetProvider` 仍硬编码旧 `qfq_kline_daily/min5`，而DATA已在`4c9212c`发布v2并把registry切到`bars.daily.qfq/bars.min5.qfq`；其二catalog已把6个研究API标READY，但main还没有DATA定义的`ResearchDataProvider`，产品无法实际调用。
- 精确复用 data-remediation 已提交的 `src/quantlab/data/dataset_registry.py` 与 `research_provider.py`，工作区blob与DATA分支blob完全一致，不在CODE侧修改供应商、字段、凭证、限频或registry语义。`requests>=2.31,<3`补为正式运行依赖。
- `MQCParquetProvider` 对日线/5分钟raw/qfq优先按DATA registry解析current路径；registry不存在时仅为历史测试/旧显式数据根保留旧布局，registry存在但条目/路径无效时绝不fallback。qfq v2同时执行 `_meta/coverage.parquet` 的逐证券`valid_from`，并检查实际qfq文件首日，避免5分钟等请求静默缺头；早于DATA覆盖一律拒绝，不回旧qfq、不用raw补。
- 新增 `ResearchDataAPI`：只暴露catalog当前READY的 `research_search / stock_research_reports / stock_news / stock_announcements / financial_statements / investor_qa`，每次调用先重新检查同名catalog状态，再调用DATA统一Provider。错误不变成空结果、不自动换源；返回明确 `data_authority=DATA`、`data_correctness_revalidated_by_code=false`、`fallback_performed=false`、非Strict PIT/非MarketSnapshot/无交易授权。`stock_fund_flow_daily`及原实时行情/MarketSnapshot/扶摇入口仍按DATA的REVIEW_REQUIRED状态不升级。
- 普通Chat、标准MCP和新增`niuniu-research-data` CLI共用上述API；MCP标记这些工具`readOnlyHint=true/openWorldHint=true`。`local_data_only`与锁定QM50规格不获得联网研究工具。17类新增公开来源FILE数据本轮只通过统一catalog发现，不新增任意路径/任意SQL/任意Parquet模型查询工具，后续按具体产品功能逐项接入。
- 对齐时又发现3条旧联网旁路：Chat 的扶摇聚合/自动实时报价，以及 MarketSnapshot public-web provider/Daily Orchestrator，虽然DATA已把 `fuyao_context` / `realtime_quote` / `market_snapshot` 标为 `REVIEW_REQUIRED`，旧代码仍可能因实现或凭证存在而联网。现已统一按 DATA catalog gate：非READY不注册Fuyao工具、不预取实时报价，MarketSnapshot readiness为BLOCKED，live CLI和Orchestrator在联网前拒绝；DATA日后改READY才自动解锁。`stock_fund_flow_daily`继续不暴露正式工具。
- 最终当前代码明确通过121项：catalog 7、qfq registry 5、研究API 8、MarketSnapshot provider 4、public-web 9、Daily Orchestrator 20、live quote 5、Fuyao 6、原Chat 13、标准MCP 3、core 12、Baostock 10、retro-tail 7、Data Review工具层11、Data Review stdio单项1。另在DATA独立worktree对其原样 `dataset_registry.py` 跑12/12通过。Data Review另1个stdio用例及archived integration本轮外层调用超时，未取得新结果且不计入121；DATA的`research_provider.py`原pytest测试因当前`.venv`未安装pytest未复跑。真实DATA smoke确认READY总数29、6个READY研究API可见、4个REVIEW_REQUIRED旧入口均blocked，`sh.600000` qfq实际读取`qfq_kline_daily_v2`，`sh.600009`在DATA `valid_from=2003-08-11`之前明确阻断。数据正确性仍完全沿用DATA结论。

### 2026-09-24｜[CODE] 代码侧修复：助手上下文预算、qfq后上市证券、回测成本提示、测试与3.11兼容

- 起因：2026-09-23 对 `4195ad2` 的全仓审阅与全量测试（292个模块逐一独立进程、离屏Qt、装vnpy 4.4.0）发现3项真实失败及若干缺陷。本次只改代码侧（`src/quantlab`、`tests`、`examples`、文档），不修改 `/Volumes/Lexar/niuniu-data`、DATA清单状态、采集脚本或 `data-remediation` 分支。
- 助手上下文预算：系统说明（约6.5k）+ agent_memory（约39.6k）+ 附加说明已约5.2万字符，旧默认 `max_context_chars=60000` 扣除最终回答预留后只剩约5.18万，第一次工具结果就触发 `TOOL_CONTEXT_BUDGET_EXHAUSTED`。默认值改为120000（与本机已保存配置一致，已保存的 `model.json` 不被改写）；新增 `MIN_TOOL_CONTEXT_CHARS=16000`，系统说明加本条消息留给工具结果的空间不足时，在调用模型前明确报错并给出建议预算，不写入失败轮次。`turn_started` 事件新增 `context_usage`（系统说明、工具schema字符数、工具上限、预算）供排查；工具schema（约4.8万字符）只记录不计入预算，以免缩小现有120000配置下的实际工具空间。
- qfq v2：`MQCParquetProvider` 原先只要请求起始日早于 `valid_from` 或文件首日就整批报错，一批证券里只要有一只后上市就失败。现按 DATA coverage 自带的 `history_truncated` 区分：`true` 仍严格阻断且不回退；`false` 时 `valid_from` 即上市起点，与 raw 一样按窗口截取；coverage 缺该列时全部按截断处理。真实 coverage（只读查看）为452只 `true`、4,770只 `false`，与DATA清单描述一致。
- 回测成本（用户选定A方案，不改引擎默认值和已归档结果）：新增 `cost_model_warnings`，未收卖出印花税/过户费、未模拟涨跌停、或仅用固定 `limit_pct` 近似时，写入执行记录 `cost_model_warnings`、`limitations` 首部（⚠）和 report.md 提示段，CLI在stderr提示；成交、费用、`execution` 汇总与复算比较字段不变。新增 `examples/execution_statutory.json`，使用指南回测示例改为开启 `statutory_fees`。
- 测试：更新过时的Reviewer白名单测试（F3b有意开放 `get_strategy_package_contract`/`preview_strategy_package` 两个纯配置工具，其余 propose/record/preview 仍禁止）；新增 `tests/_optional.py`，26个依赖原生vn.py的用例在未装vnpy时显式跳过；Dev Studio测试不再依赖当前目录。`desktop/replay.py` 一处f-string改为Python 3.11可解析，全部源码/测试已按3.11语法解析通过。
- 文档：README中英文改正“实时报价已支持”的说法（当前被DATA门控关闭）；数据与证据§15.2、状态页qfq描述同步；代码地图包行数更新到当前并补 `niuniu-strategy-package` 入口（逐文件JSON清单仍为09-17快照）。
- 新增测试：`test_chat_context_budget.py` 2项、`test_cost_model_warnings.py` 3项、`test_qfq_registry_consumer.py` 新增4项；验证结果见下一条补记。
- 验证（云端隔离副本，Python 3.12、离屏Qt、vnpy 4.4.0）：293个测试模块逐一独立进程全部通过，共1,980项、0失败；其中21个Qt模块打印OK后在解释器退出时段错误（既有Qt退出问题，与本次改动无关）。另卸载vnpy复跑11个相关模块，全部通过并显式跳过26项；从 `tests/` 目录运行Dev Studio测试通过。`scripts/check_docs.py` 与 `git diff --check` 通过。未在Mac本机 `.venv`（Python 3.13）复跑，未调用真实模型或读取行情数据。

### 2026-09-24｜[CODE] 产品化改造阶段0–1：日常工作台导航、今日市场与主线方向

- 起因：用户对比 easy-stock 后决定先做产品化收口（继续用 PyQt、只给自己用、大V复盘放最后）。核实发现原首页“今日交易”只读手工 Decision/Theme 记录（工作空间内为0），每日复盘/简报最后产出停在2026-09-16/17，打开软件基本看不到当天内容。方案见 Project 文档 `claude/niuniu-productization-plan.md`。easy-stock 为 PolyForm Noncommercial 许可，本次只参考产品设计，未使用其代码。
- 阶段0：左侧导航改为7个日常工作台（今日市场、主线方向、今日候选、个股报告、我的股票、复盘验证、AI 助手）；原9个页面全部保留，收进“专业模式”开关（按工作空间保存在 `_desktop/ui.json`），标题改为交易台、主题矩阵、股票决策档案、持仓计划、决策复盘等；顶栏常驻“问 AI”，研究议程/新建实验/＋Decision 等按钮只在专业模式显示；导航改为按 key 跳转（`navigate_page`），不再依赖页面序号。今日候选、个股报告、我的股票暂为“即将上线”说明页，不伪造内容。
- 阶段1：新增 `trading/market_overview.py` 与 `niuniu-market-overview` CLI，只经 DATA 清单读取 READY 的前复权日线、日状态/ST、同花顺涨停池、交易所两融和 Baostock 参考快照，生成当日市场事实（涨跌家数、涨跌停、炸板、最高连板、成交额及变化、昨日涨停溢价、连板晋级率、两融）与近一年分位、近60日走势、连板梯队（附涨停原因），以及领涨行业（中位涨幅、5日中位涨幅、涨停数、成交额占比、连续进前五天数、领涨股）和涨停原因集中度。涨跌按复权收盘，涨跌停复用既有 `limit_states` 与板块规则，前收用“前一日前复权收盘÷当日因子”推算。桌面两页读取 `_home/market/<交易日>.json`，结果过期时后台自动重算。
- 真实数据冒烟（本机隔离VM，只读挂载数据湖，Python 3.10 + polars 1.44）：2026-09-23 上涨1,757/下跌3,366、涨停51/跌停14、最高4连板、成交额17,648亿元；计算出的51家涨停与同花顺涨停池当日51条一致。单次计算约45–75秒（读取5,222只证券近一年日线与状态）。冒烟中发现并修复两融日变动方向写反的问题，并补测试覆盖。
- 测试：新增 `test_market_overview.py`（合成数据湖按真实文件格式：涨跌停/连板/除权日不算下跌/昨日涨停溢价/两融变动/行业与涨停原因/超出数据日期拒绝/NOT_READY 不替代/CLI/桌面渲染）6项；导航相关的7个桌面测试改为按 key 跳转并覆盖专业模式显隐与保存。全量结果见下一条补记。
- 限制：只有盘后数据；指数行情、概念板块成分、盘中实时尚未由数据侧提供；行业是参考快照当天的证监会分类；尚无定时任务，靠打开页面或 CLI 触发。
- 验证（云端隔离副本，Python 3.12、离屏Qt、vnpy 4.4.0）：294个测试模块逐一独立进程运行，共1,986项；首轮仅 `test_trading_cockpit_desktop` 3项因原首页变为“今日市场”失败，测试改为先进入专业模式“交易台”后通过，其余全部通过（10个Qt模块打印OK后退出时段错误，为既有Qt退出问题）。`scripts/check_docs.py` 与 `git diff --check` 通过。未在Mac本机 `.venv`（Python 3.13）打开真实窗口验收。

### 2026-09-23｜[数据侧整改 第一批] 阶段0只读盘点与阶段1数据集注册表

- 按用户批准的《牛牛数据侧整改方案》（D1–D7 全部按建议采纳）开始第一批。工作在独立 git worktree `.worktrees/data-remediation`（分支 `data-remediation`）进行，未触碰另一会话中未提交的 F21 版本账本文件。
- 阶段0：新增只读 `scripts/collect/inventory.py`，按数据集目录输出文件数、字节、Parquet 行数、列签名分组、页脚统计日期范围、空结果标记、回执与 listing fingerprint；`--deep-hash` 才计算逐文件内容清单。报告只能写在数据根外。真实盘点结果在 `artifacts/data-remediation-20260923/stage0-inventory.json`（分段运行后合并），0 个不可读文件。主要发现：silver qfq 日/5 分钟截止 2026-09-04 而 raw 截止 2026-09-22；巨潮配股 v2 有 67 种供应商列签名、同花顺 v2 有 4 种；`src/quantlab/data/dividends.py` 仍读仅 3 只证券的 Baostock 旧分红目录，`corporate_action_review.py` 仍读同花顺 v1 与东财旧分红；12 个 silver 目录中 9 个为空；`backups/` 约 30.8 GB。
- 阶段1：新增 `src/quantlab/data/dataset_registry.py`（`catalog/dataset_registry.json` 的读取、校验与 `resolve`）。注册表缺失时保持调用方原默认路径；存在时即为权威，格式错误、未知字段、越出数据根、符号链接路径、current 目录缺失、未注册或非 current 名称均报错，不静默回退。listing fingerprint 漂移只由 `verify` 报告，不阻断 resolve；注册表不提升任何数据资格。可选 `version_ledger` 字段只引用 F21 账本，二者职责分开。
- 新增 `scripts/collect/registry.py`（draft/verify/apply/views）与人工审阅的 `registry_spec.json`（25 个逻辑数据集：15 current、6 superseded、4 legacy）。apply 必须给出草稿完整 SHA，且草稿后目录未漂移；旧注册表先复制到 `catalog/registry_history/`。已在真实数据根安装注册表，SHA `98a227f94b3fbd409c143b84d31d8afaf888d5168e462c82d1bdaa23f1b1daa8`；产品代码暂未改为按注册表读取，行为不变。
- `reg_*` catalog 视图生成器只 CREATE OR REPLACE `reg_` 前缀视图，拒绝与表同名，写前记录原 `reg_` 视图。14 个视图的 SQL 已在内存 DuckDB 中对真实数据逐一建视图并计数，行数与盘点一致；**尚未写入 `catalog/mqc.duckdb`**，需确认并行会话不在读取 catalog 后再按计划 SHA 应用。
- 路径统一：新增 `scripts/collect/paths.py`，全部采集脚本经它取数据根（`NIUNIU_DATA_ROOT` 或历史默认路径），脚本中不再出现硬编码数据根。`ths_dividend.py`、`cninfo_allotment.py` 取消指向 v1 旧目录的默认 `--dest`，必须显式给出。偏离方案之处：未设环境变量时仍回退到历史路径而非报错，原因是每日脚本在导入时绑定路径常量且既有 58 项测试依赖此行为；强制显式数据根留待后续。
- 测试：新增 `tests/test_collect_inventory.py` 5 项、`tests/test_dataset_registry.py` 12 项；与既有采集测试合计 75 项全部通过（Linux VM，Python 3.10，离线临时目录）。未运行全仓回归，因为本批未修改被其他产品模块导入的代码。

### 2026-09-23｜[数据侧整改 第二批] catalog 视图、当日增量、捕获包迁入数据根

- catalog：14 个 `reg_*` 视图已按计划 SHA `8785586044e0…` 写入 `catalog/mqc.duckdb`，只新增 `reg_` 前缀视图，未改表和原有视图；逐个核对行数与盘点一致。写入须在 Mac 路径下进行（DuckDB 创建视图时即解析文件路径），本次在 Linux 工作区用用户命名空间把数据根挂到 `/Volumes/Lexar/niuniu-data` 后执行。
- 当日增量（用户已批准）：2026-09-23 参考快照 7/7 文件完成，在市 A 股 5,222 只。`daily_plan.py` 重新生成计划（`artifacts/data-collection-plans-20260923-daily-r2/`），7 只新股的日 K、5 分钟、日状态全部 ok（计划 SHA `b96b0d8d…`、`e2ab6c47…`、`16fd0e77…`）。日 K/5 分钟目标日仍为 2026-09-22（北京时间 18:00 前）。
- 公司行动每日再观察：巨潮配股 644/644 完成（601 unchanged、43 updated、0 failed）。**这 43 条 updated 全部是误报**：`daily_common._stable_value` 把供应商返回的 `pandas.NaT` 记为字符串 `"NaT"`，而同一单元格从 Parquet 读回是 `None`，导致内容未变的文件被判为修订并重写。已修复（`cdaa2fc`，NA 先于日期分支判断）并补回归测试；43 个被重写文件与备份的逻辑内容逐一核对相同，更正记录在 `artifacts/data-remediation-20260923/stage3-cninfo-false-revision-audit.json`，原回执不改写，备份保留在 `backups/corporate-daily-e043b14436741eb5/`。修复后的 401 只没有再出现误报。
- 捕获包迁移（阶段 2）：新增 `src/quantlab/data/capture_root.py` 与 `scripts/collect/migrate_captures.py`。`artifacts/_market_data` 的 1,800 个文件（673,750,558 字节）按计划 SHA `36fa879d…` 先整体核对、再复制到 `/Volumes/Lexar/niuniu-data/lake/_market_data` 并逐文件核对，源文件一个未动。随后写入 `artifacts/_market_data.redirect.json`（capture_root_id `66a590b0…`），所有捕获读写模块（回溯日线、DailyMarket、公开证据、前瞻参考、Baostock 导入/series、证据调度、打板研究工具、行情工具）改为经 `capture_root()` 定位；无重定向时行为不变，重定向无效时报错。`catalog/retro_daily_tail.json` 改指迁移后的 capture，pack index digest 不变，旧指针备份在 `catalog/retro_daily_tail.history/`。真实数据上已验证：工作空间解析到新根、回溯尾部读取 sh.600000 2026-09-07..15 共 7 行成功。
- 新目录名为 `lake/_market_data` 而非方案中的 `captures/`，因为 `baostock_series`、`retro_tail` 的校验按目录名 `_market_data` 判断。
- 注册表更新为 SHA `807ddb62f592…`，新增 `capture_tree` 类型及 5 个 `captures.*` 条目（旧版在 `catalog/registry_history/`）。
- 测试：新增 8 项（capture root/迁移）与 1 项（NaT 回归）。在 Python 3.11 隔离环境中跑通受影响模块：采集 76 项及 retro_daily、retro_pack、retro_tail 三组、daily_market_archive、public_evidence、forward_daily、baostock_series、baostock_data、evidence_scheduler、limit_research_tools、archived_daily_dataset、archived_data_tools、archived_dataset_lifecycle、archived_research_check 全部通过；`archived_suspension_contract` 中依赖 vnpy 的 1 项因未安装 vnpy 未运行，其余 7 项通过。未跑桌面（PyQt）测试。

### 2026-09-23｜[数据侧] 公司行动全量再观察结论：不再每日复查历史

- 巨潮配股 644/644、同花顺分红 4,478/5,222、Baostock 分红 1,329/5,222，真实修订均为 0；巨潮 43 条 updated 为 NaT 比较 bug 误报（`cdaa2fc` 已修，逐一核对内容相同）。同花顺在用户确认无需继续后停止，回执可续跑；Baostock 因请求间隔被调到 0.3 秒且频繁重新登录，IP 被封禁后中止。
- 决定：历史记录不再每日全量复查，全量复查只在发布新版 qfq 前做（平时最多每季度一次）；每日只采新事件与新上市证券，`corporate_actions_daily.py` 的子集模式待实现，之前每周一次。Baostock 请求间隔不低于 1 秒、单次登录。详见[再观察结果与采集频率](../archive/data-evidence/20260923-公司行动再观察结果与采集频率.md)。

### 2026-09-23｜[数据侧整改 第三批] qfq v2 发布、公开来源数据 17 项、研究查询 API

- qfq v2（`d1fd5e3`、`4c9212c`）：`scripts/derive/build_qfq.py` 从三家原始公司行动重建复权因子，事件须至少两个可用来源一致才采用（共 54,712 个），TDX 单源事件忽略，无法确认的事件不猜。发布到 `lake/silver/qfq_kline_daily_v2` 与 `qfq_kline_min5_v2`（5,222 只，至 2026-09-22；`date` 为 date32）；452 只只从最后一个未确认事件日起提供，起点见 `_meta/coverage.parquet`。按用户“不管这些历史”的决定，截断部分不补。旧 qfq 两项标为 DEPRECATED。
- 公开来源采集（`fb8e0ca`）：`scripts/collect/public_sources.py` 按 plan→SHA 批准→apply 的同一合同采集 17 项公开数据（涨停池、交易所融资融券、大宗交易、巨潮公告目录、机构调研、股东增减持、限售解禁、业绩预告、股东户数、回购、质押、新股、指数权重、申万行业历史、东财异动监控/异常波动、北向分钟），首采均已完成，覆盖见数据清单 §3.1。数据源代码取自 a-stock-data（Apache-2.0，commit `2e0ae63`），按用户决定直接引用、未逐行审查，来源与哈希记在 `scripts/collect/vendor/a_stock_data/PROVENANCE.json`。东财串行且间隔不低于 1.5 秒。
- 采集中修掉的问题：申万站点缺中间证书（固定 GeoTrust 中间证书并加 UA）、上交所融资融券分页上限 2,000（改分页并核对总数）、巨潮 502 与无效栏目循环（重试 4 次、单栏目、核对公告总数）、业绩预告按报告期分别拉取并在 5,000 行上限处报错、回购/新股只返回最新 5,000 条（回执写 `truncated_to_latest`）。
- 研究查询 API：新增 `quantlab.data.research_provider.ResearchDataProvider`，给 CODE 的按需接口 7 项（问财语义搜索、个股研报、个股新闻、个股公告、三大报表、互动易问答、个股资金流）。出错一律抛异常，不以空结果冒充无数据；按供应商限频；问财密钥只从环境变量或 git 忽略的 `.env` 读取。实网冒烟测试 6 项通过；资金流接口当晚被东财拒绝连接，标为 REVIEW_REQUIRED。
- 注册表更新为 SHA `41d5887a…`，新增 17 个 `public.*` 条目（`dated_snapshots` 类型，旧版在 `catalog/registry_history/`）。`docs/reference/data-catalog.md` 同步新增 §3.1 文件数据与 §3.2 API。
- 测试：新增 `tests/test_research_provider.py` 10 项、`tests/test_collect_public_sources.py` 4 项；连同 `test_collect_daily`、`test_build_qfq` 共 43 项通过。
- 每日增量：2026-09-23 的日 K、5 分钟、日状态 r3 计划已生成（目标日 2026-09-23，各 5,222 个动作），需在 Mac 上单进程运行。
- 每日增量完成（2026-09-23 夜在 Mac 上单进程运行）：日状态 5,221/5,222 ok，sz.002107 超时后于 09-24 用单独计划 `27dc70a8…` 补齐；日K 5,219 ok、3 只当日停牌；5 分钟 5,222 ok（每只 48 根）。日K/5 分钟/日状态三项截止推进到 2026-09-23，数据清单已更新；qfq v2 仍截止 2026-09-22。
- qfq v2 按新计划 `cf7f1ba8…` 重建至 2026-09-23（日线与 5 分钟各 5,222 只，TDX 快照与公司行动输入未变，截断仍为 452 只），coverage 已重新生成。09-23 巨潮公告 1,507 条、融资融券 4,108 条已补采；资金流接口复测仍被拒绝连接，维持 REVIEW_REQUIRED。

### 2026-09-24｜[CODE] 产品化改造阶段2：个股报告、我的股票、AI 日常模式

- 市场总览计算时同时保存逐股快照 `_home/market/<交易日>.stocks.parquet`（收盘、近5/20/60日涨幅、全市场及行业内近20日强弱分位、20/60日均线距离、距60日高点、成交额/20日均值、20日波动、连板、10日涨停次数、ST/停牌），个股页和我的股票不再扫描全市场。
- 新增 `trading/stock_report.py`：代码或名称（6位代码、sh./sz.前缀、.SH后缀、唯一名称）生成一页报告，含摘要、指标、120日前复权日K、同行业近20日最强、以及读取 DATA READY 的业绩预告、未来30天解禁、近30天股东增减持文件形成的“需要留意”事实；公告和研报经 DATA `ResearchDataProvider` 在线读取，各自独立失败并说明原因，不换源。新增 `trading/my_stocks.py`：本地自选/持仓列表（仓位、成本可选），逐只巡检与行业集中度。
- AI：新增 `agent/home_tools.py`，助手可读 `get_market_overview`、`get_stock_report`、`get_my_stocks`（只读已生成结果）。`ChatRuntime(tool_profile='everyday')` 只开放上述3个和6个 DATA 研究接口（共约9个），系统说明换成简短的日常提示加 `rules/core.md`，不再附带研究/治理合同；研究模式行为不变（增加上述3个只读工具）；锁定研究规格的会话不加这些工具、也不允许日常模式。对话窗口增加“日常/研究”模式选择（普通模式默认日常，专业模式默认研究，数据工作台内的助手固定研究）；各页“问 AI”把当前页面数据预填进输入框，用户确认后发送。
- 真实数据冒烟（本机VM只读）：重算 2026-09-23 总览含逐股快照约55秒；贵州茅台、大亚圣象、凯撒旅业报告各约0.2–0.3秒，大亚圣象正确标出4倍放量、4连板和半年度每股收益首亏预告；三只股票的我的股票巡检正确给出仓位合计与行业集中提示。冒烟中发现同行列表包含自身，已排除。
- 测试：新增 `test_stock_report.py` 10项（代码格式、按名称查找、解禁/减持/业绩预告提示、未生成总览时的提示、在线段独立失败与未开放说明、我的股票增删与仓位上限、日常模式工具白名单与短系统说明、研究模式不变、桌面个股页/我的股票/问AI预填）。
- 限制：今日候选、历史验证标签（阶段3）和复盘验证闭环（阶段4）尚未做；个股页没有盘中实时价；“需要留意”的阈值是经验设定的提示，不是经过验证的信号。
- 验证（云端隔离副本，Python 3.12、离屏Qt、vnpy 4.4.0）：295个测试模块逐一独立进程运行，共1,996项全部通过。首轮3个既有模块因默认进入日常模式而失败（研究对话往返测试、选择复盘引用测试的构造替身、能力列表一致性），已让研究测试显式切到研究模式、替身接受新参数、能力列表包含新工具。部分Qt/线程模块打印OK后在退出时崩溃，为既有问题。未在Mac本机真实窗口验收。

### 2026-09-24｜[CODE] 产品化改造阶段3：今日候选与历史验证

- 市场总览的逐股特征改为在整个加载窗口（多加载60个交易日预热）上逐日计算，当天快照、今日候选和历史验证共用同一套数字；前向结果为“次日开盘买、第5个交易日收盘卖”，并标记次日一字涨停（买不进）。
- 新增 `trading/candidates.py`：5 条固定规则（强势趋势、放量创新高、首板、强势股回调、超跌，均排除 ST/停牌）。每条规则在近一年每个交易日回放，与当日全部可交易股票等权同法对比，取不重叠的5日样本，扣约0.2%往返成本，给出平均超额、扣成本后超额、跑赢比例、平均入选数、样本数和 t 值，结论分“较稳定跑赢/跑输/没有稳定优势/样本不足”。页面 `今日候选` 显示各规则今天的股票、入选理由和验证结论；个股报告显示该股今天入选的规则及其结论；助手 `get_market_overview` 同时返回候选与验证文字。旧版结果（无候选）打开页面时自动重算。
- 真实数据（本机VM只读，2025-08-08 至 2026-09-10 信号日，53–54 个不重叠样本）：强势趋势扣成本后 −0.34%（t=−0.8），放量创新高 −1.15%（t=−1.8），首板 −1.29%（t=−2.7，稳定跑输），强势股回调 −0.52%，超跌 −0.56%；没有一条规则显示出扣成本后的稳定优势。重算总览（含候选与验证）约38秒。
- 测试：新增 `test_candidates.py` 5项（规则说明、已知正超额被识别且扣成本和不重叠样本数正确、单日入选不足为样本不足、次日一字涨停剔除、ST/停牌不入选），既有市场总览与个股报告测试通过。
- 局限：验证只含当前在市股票（幸存者偏差）；约一年、单一市场环境；成本为固定估计，未考虑容量和冲击。规则本身是常见经验规则，验证结果只说明它们在这段时间的表现，不是对规则的最终评价。
- 验证（云端隔离副本，Python 3.12、离屏Qt、vnpy 4.4.0）：全量测试2,043项通过；唯一未运行的是数据侧 `test_research_provider`（依赖未安装的 pytest，非本次改动）。未在Mac本机真实窗口验收。

### 2026-09-24｜[CODE] 产品化改造阶段4：复盘验证闭环

- 新增 `trading/judgments.py`：判断存 `artifacts/_home/judgments.json`（看多/观望/看空、5/10/20个交易日、我的判断/AI 的判断、可选失效价和目标价、理由；按方向校验失效价/目标价位置）。核对只读 DATA READY 前复权日线：收益从判断日收盘算到第 N 个交易日收盘；失效价/目标价按实际收盘价（前复权收盘 ÷ 复权因子）逐日核对，先触发者结束；否则到期按顺向收益 ±1% 判正确/错误/持平，观望不计对错；同期全市场等权平均取自市场总览新增的 `market_returns`（每个交易日可交易股票等权平均涨跌），并给出超额。完成的核对写回记录并冻结。统计按总体、来源、方向、周期给出准确率、平均顺向收益、平均顺向超额，已完成少于10条时提示参考意义有限。
- 市场总览：`_daily_stats` 增加等权平均涨跌 `mean_pct`，结果增加 `market_returns`（统计窗口内逐日）；缺少该字段的旧结果打开页面时自动重算。
- 页面：个股报告增加“保存判断（之后自动核对）”；复盘验证页改为读取这些判断：准确率、平均顺向收益/超额、分组表、逐条结果（进行中显示进度，触发失效价/目标价的注明日期），可删除、双击打开个股报告、“问 AI 复盘”。交易台的旧决策记录仍在专业模式“决策复盘”。助手新增只读工具 `get_judgments`（日常与研究模式都有）。
- 真实数据冒烟（本机VM只读）：重算 2026-09-23 总览约37秒，`market_returns` 255 个交易日；按 09-02 至 09-18 保存5条判断后核对约0.03秒：茅台 09-09 看多5日到 09-16 −2.5%（全市场 −2.6%）判错误；凯撒旅业看多设失效价 4.17，09-14 收盘 4.08 触发，第8个交易日结束；东易日盛看空10日 +10.6% 判错误；工商银行观望不计对错；宁德时代20日进行中 3/20。第二次核对直接读取冻结结果。
- 测试：新增 `test_judgments.py` 9项（到期判正确及超额、失效价按实际收盘提前结束、看空目标价/观望/持平、进行中/等待数据/停牌日计入交易日、统计只计已完成的看多看空、保存校验、核对冻结与删除、日常模式 `get_judgments`、桌面从个股报告保存到复盘页显示）。
- 局限：准确率只看涨跌方向，不含交易成本；判断基准是判断日收盘价，实际能成交的价格可能不同；全市场基准是等权平均，不是指数；样本少时准确率没有统计意义。
- 验证（云端隔离副本，Python 3.12、离屏Qt、vnpy 4.4.0）：全量测试2,052项通过；唯一未运行的仍是数据侧 `test_research_provider`（依赖未安装的 pytest，非本次改动）。未在Mac本机真实窗口验收。

### 2026-09-24｜[CODE] 产品化改造阶段5：大V复盘

- 新增 `trading/kol.py` 与页面“大V复盘”（日常导航第7项，AI 助手移到第8项）：手动粘贴复盘文章（作者、平台、发布日期、标题、链接、正文，存 `artifacts/_home/kol/posts.json`）；“AI 提炼观点”用模型设置里的模型一次性提取固定格式观点（大盘/个股/方向、看多/观望/看空、1/3/5/10/20日、原话），不给模型任何工具，正文声明为外部数据；原话去标点后须在正文中出现，否则标“未在原文找到”，格式不符的丢弃并计数；可手动增删观点。“保存为待核对”把大盘/个股观点转成来源“大V观点”、带作者的判断（起点为发布日及之前最后一个交易日收盘；同一篇重复保存替换旧判断），方向观点不自动核对。作者表现表、“问 AI 汇总最新观点”。
- 复盘验证扩展：核对周期增加 1 和 3 个交易日（个股报告默认仍为5）；支持大盘判断（按市场总览的全市场等权平均序列构成的指数核对，不设失效价/目标价，无超额）；判断记录增加作者和文章编号，统计增加按作者分组；助手 `get_judgments` 返回作者字段。复盘页大盘判断行双击不跳转个股报告。
- 不做的事：不登录、不订阅、不抓取雪球/淘股吧/公众号；自动采集需数据侧按合规方式交付后再接入。
- 测试：新增 `test_kol.py` 7项（观点解析/原话核对/丢弃计数、观点校验、文章校验与去重、提炼→保存→核对全链路含大盘判断与按作者统计、周末文章从周五收盘起算、API 模型缺少密钥时的提示、桌面导入/手动加观点/保存/作者表）；导航测试更新为8个日常页。
- 局限：模型提炼可能漏提或误提，需人工核对后再保存；本次没有用真实模型跑提炼（云端与本机VM都没有可用的 Codex 登录），真实调用需在Mac上验收；准确率只看涨跌方向；样本少时没有统计意义。
- 真实数据冒烟（本机VM只读，观点手动填入）：一篇 2026-09-12（周六）的文章，大盘/个股起点正确落在 09-11 周五收盘；茅台看空5日 −1.4% 判正确，宁德时代看多5日 −8.6% 判错误，大盘看多1日 +0.6% 基本持平，方向观点跳过；保存约0.2秒。
- 验证（云端隔离副本，Python 3.12、离屏Qt、vnpy 4.4.0）：全量测试2,059项通过；`test_mobile_workbench` 在8进程并行时本地HTTP超时一次，单独重跑通过；数据侧 `test_research_provider` 仍因缺 pytest 未运行。未在Mac本机真实窗口验收。

### 2026-09-24｜[DATA] 实时行情接口审查并开放

- 审查 `PublicWebConsensusProvider`（腾讯/东方财富/新浪、至少两源一致）、`LiveStockQuoteService` 与 `MarketSnapshotProviderRegistry`。收盘后实网测试普通股、科创板、北交所、停牌股与 200 只批量：三源价格、成交量（股）、成交额（元）逐项一致；昨收与 09-23 入库日K一致，唯一差异 sh.600160 为 09-24 除息（10派2.2元，35.05→34.83），符合交易所除权参考价。
- 修复：东方财富改为 `ulist.np` 批量接口（每批 100 只、间隔 1.5 秒串行、失败重试一次），替代逐只并发请求；原逐只接口的买一/卖一字段取错（f19/f31，收盘后缺失），批量接口用 f31/f32 实测与腾讯一致。停牌/当日零成交不再报成“两源不一致”，改为 `no_trade_today`、`tradable=false`。实测东财对同一 IP 过密请求会断开连接，此时腾讯+新浪两源仍能形成一致结果。
- 数据清单：`realtime_quote`、`market_snapshot` 改为 `READY`（新 §3.3，写明单位、一致规则、停牌与除权语义、限制）；盘中（竞价、连续竞价、涨跌停封单）待下一交易日开盘补测。`fuyao_context` 维持 `REVIEW_REQUIRED`：DATA 环境无扶摇凭证无法实测；它未开放前，`chat_runtime` 的实时报价只走公开网页三源共识。
- 测试：`test_public_web_market_snapshot` 新增 3 项（东财批量解析与北交所前缀、批量请求数、停牌原因），相关 12 + 5（live quote）+ market snapshot/orchestrator/fuyao 共 57 项通过。
- 同日续：用户提供扶摇凭证（写入 git 忽略的项目 `.env`，`HITHINK_FINANCE_API_KEY`）。实测扶摇报价与五个聚合查询（证券解析、个股快照+日K、板块、短线、基本面）：成交量为股、现价/昨收与三家公开行情一致，日K成交量与 09-23 入库日K一致；成交额只有约 8 位有效数字。修复 `FuyaoAugmentedQuoteProvider`：与公开行情不一致的扶摇报价不再输出（全部不一致时报错）；通过校验时补上扶摇缺的证券名称、改用公开行情的精确成交额和盘口画像；停牌股标 `no_trade_today`。`fuyao_context` 改为 `READY`（清单写明板块为当前成分、K线为扶摇自有复权不可用于回测）。更新 `test_fuyao_integration` 的不一致用例；`test_market_snapshot_provider` 两项改为固定测试用清单，不再依赖线上清单状态。相关 50 个测试模块中仅 3 项 stdio 子进程用例因本地环境缺包失败，与本次改动无关。

### 2026-09-24｜[CODE] 日常模式接入扶摇与实时报价

- 数据侧开放 `realtime_quote`、`market_snapshot`（6693fea）和 `fuyao_context`（666d26a）。对话本来就按清单开关：问到具体股票时宿主自动附上实时报价（扶摇为主、公开行情校验，对不上的不输出），研究模式出现5个扶摇工具；扶摇不在清单 READY 时两者都不启用。
- AI 助手“日常”模式的工具白名单加入5个扶摇工具（清单未开放或无密钥时不会出现）；日常系统说明补充用法和口径：板块成分是当前成分，扶摇K线不用于统计/回测，与牛牛数据有出入时说明两边口径，引用实时报价写明时间。
- `test_market_snapshot_provider` 两项原先读取仓库真实清单、假定盘中快照未开放，改为固定一份“待审查”清单（9a40b7b；数据侧随后在 setUp 做了同样处理，两者兼容）。
- 验证：本机VM用项目 `.env` 的扶摇密钥连通，证券消歧“贵州茅台”返回 600519.SH；未在Mac真实窗口里跑完整对话。测试：扶摇集成测试增加日常模式开放/未开放两种情况；全量回归见本节末。
- 全量回归（云端副本，Python 3.12、离屏Qt）：2,062项通过；数据侧 `test_research_provider` 仍因缺 pytest 未运行。

### 2026-09-24｜[DATA] 盘中板块接口（响应 CODE 需求“盘中板块榜与板块成分行情”）

- 评估刷新频率：CODE 原提 60 秒，看盘偏慢。实测扶摇：710 个概念/行业板块 3 次批量请求约 3–4 秒；1,065 只成分股 4 次批量约 2 秒；15 秒内约 40 次请求后出现一次网络错误，歇 20 秒恢复。经用户确认：板块榜 10 秒、打开的板块成分股 5 秒。
- 新增 `src/quantlab/data/sector_intraday.py`（`SectorIntradayProvider.board_snapshot / board_members / board_series`）：最小间隔内返回缓存（带年龄），失败重试一次、再失败返回上次结果标 `stale`；成分股用腾讯+新浪轮流核对（每只 ≤30 秒一次、每次 ≤300 只），核对时不一致的不输出价格；涨跌停/炸板由 DATA 按板块规则推算并与扶摇涨停/跌停/炸板池对照；上市前 5 个交易日标无涨跌停。
- 新增 `scripts/collect/sector_intraday_recorder.py` 与 `artifacts/run-sector-recorder.command`：交易时间每分钟把全部板块写入 `lake/bronze/provider=fuyao/sector_board_intraday/`。
- 收盘后实测：710 个板块全部返回；新能源汽车 1,065 只首次 7 秒、之后 2–5 秒，1,061 只与公开行情一致、4 只零成交；涨停/炸板与扶摇池一致。数据清单新增 §3.4，两个接口先标 `REVIEW_REQUIRED`，下一交易日（2026-09-28，09-25 中秋休市）盘中实测后开放；记录器数据集 `NOT_READY`。
- 测试：`tests/test_sector_intraday.py` 5 项。
- 同日续：经用户同意，`sector_board_snapshot`、`sector_board_members` 先改为 `READY`，清单写明盘中延迟、竞价时段、全天限流、封板判断尚未实测；2026-09-28 盘中实测，问题严重时改回 `REVIEW_REQUIRED`。`sector_board_intraday` 仍为 `NOT_READY`。

### 2026-09-24｜[CODE] 盘中板块页

- 新增日常页“盘中板块”（导航第3项）：左侧同花顺概念/行业板块排行（涨幅榜/跌幅榜/成交额，可筛概念或行业），单击板块在右侧列出成分股现价、涨跌幅、成交额和状态（涨停/炸板/跌停/停牌/来源不一致暂不显示），双击打开个股报告；页面打开期间的板块涨跌幅采样走势；“问 AI 解读”。交易时间板块 10 秒、成分股 5 秒原地刷新（不重建页面，保留选择），午休/收盘后每分钟检查；顶部显示交易状态、数据时间、年龄、刷新失败时的上次结果。
- 只通过数据侧 `SectorIntradayProvider`（进程内共享一个实例）取数；`trading/intraday_sectors.py` 先查数据清单，`sector_board_snapshot`、`sector_board_members` 都为 `READY` 才调用，否则页面说明原因（专业模式下有“开发预览”供核对）。数据侧同日已把两个接口改为 READY（9ac3276），页面按清单要求始终显示 `as_of`、离现在秒数和 `stale`。
- AI 助手新增只读工具 `get_intraday_sectors`（板块涨跌前列，可选一个板块的成分股概况），同样只在接口 READY 时出现在工具列表里。
- 取数失败只在本页显示（如“没有配置扶摇密钥”），不写窗口全局状态栏。
- 测试：新增 `test_intraday_sectors.py` 6 项（清单开关与说明、排行/成分状态/提示词、工具开放前后、页面未开放说明、排行与选中板块成分股、取数失败留在本页），使用数据侧测试里的扶摇替身；导航测试更新为 9 个日常页；`test_desktop`、`test_trading_desk_desktop` 遍历所有页面时关闭盘中板块的开关，避免测试访问真实行情。
- 全量回归（云端副本）：2,073 项通过（`test_mobile_workbench` 并行时本地 HTTP 超时一次，单独重跑通过）；数据侧 `test_research_provider` 缺 pytest 未运行。

### 2026-09-24｜[CODE] 盘中板块：过滤全市场标签和小板块

- 盘中板块页和 AI 的板块摘要默认隐藏不代表题材的全市场标签：融资融券、沪股通、深股通、证金持股、国家大基金持股、高股息精选、中国AI50、ST板块、摘帽、新股与次新股、注册制次新股、科创次新股、“同花顺”开头的指数、“2026中报预增”这类业绩标签（`trading/intraday_sectors.py` 的 `MARKET_LABELS`），并隐藏成分股少于 10 只的板块；页面有“过滤全市场标签和小板块”开关，关掉显示全部。
- 成分股只数需要数据侧在板块榜里提供 `constituent_count`（已提需求）；字段出现前只按名称过滤，页面写明原因。
- 真实数据（2026-09-24 收盘）：隐藏 19 个标签后，成交额榜前列由“融资融券/深股通/沪股通”变为芯片概念、华为概念、国企改革等。
- 测试：`test_intraday_sectors.py` 增加 2 项（标签隐藏与开关、提供只数时隐藏小板块），页面测试覆盖开关。

### 2026-09-24｜[DATA] 盘中板块接口追加：成分股只数与板块分类（响应 CODE 追加需求）

- `sector_board_snapshot` 每个板块新增 `constituent_count`（来自新增的每日成分快照 `sector_board_constituents`，`scripts/collect/sector_constituents.py`；首份 2026-09-24，710 个板块、80,701 行）和 `board_class` / `label_reason`（DATA 维护的 `industry` / `theme` / `market_label` 分类，版本 `board-class-v1`；2026-09-24 的 19 个 `market_label` 与 CODE 原按名称隐藏的 19 个一致）。盘中记录器开盘前自动刷新成分快照。数据清单 §3.4 更新字段说明并新增 `sector_board_constituents`（READY）。测试新增 2 项，共 7 项通过。
- 当晚另完成：2026-09-24 参考快照（在市 5,222 只）；公开数据 13 项（当天观察 9 项 + 涨停池、大宗交易、机构调研、股东增减持）；18:30 原定采集因连不上 Mac 延到 22:40 前后完成。日K/5分钟/日状态计划已生成（`artifacts/data-collection-plans-20260924-daily/`），需在 Mac 上运行。

### 2026-09-24｜[CODE] 盘中板块改用数据侧的板块分类与成分数

- 数据侧在板块榜里加了 `constituent_count`、`board_class`、`label_reason`（f816f48）。页面与 AI 摘要改为隐藏 `board_class=market_label` 的板块，删除 CODE 自己的名称清单；成分股少于 10 只的板块按 `constituent_count` 隐藏（为空时视为未知，不当成 0）。页面说明写明隐藏的类别和成分统计日期；没有分类字段时不按名称猜，照实说明。
- 真实数据（2026-09-24 收盘）：隐藏 19 个全市场标签和 76 个成分股少于 10 只的板块，710 个板块里显示 615 个；涨幅榜前列由林业（5 只）等小板块变为风电零部件、风电设备、纺织制造等。
- 测试：`test_intraday_sectors.py` 过滤测试改为 3 项（按分类隐藏与开关、只数已知才隐藏、无分类不按名称隐藏）。
- 全量回归（云端副本）：2,078 项通过；数据侧 `test_research_provider` 缺 pytest 未运行。

### 2026-09-24｜[CODE] 数据中心（第一部分：数据目录）

- 新增日常页“数据中心”（导航最后一项）：读取数据清单，显示可用/待审查/未就绪/已停用数量和最近一次审查日期；全部数据集按状态、类型排序，可按状态、类型筛选和按名称/内容/说明搜索；列出类型、内容、覆盖（从清单文字读出的截止或观察日期，页面注明不是实际检查结果）、状态；单击显示位置/接口、格式、覆盖与用途、使用说明。
- 更新状态、预览与试查询、更新与归档三部分等数据侧接口：向数据侧提需求（Project 文档 `claude/niuniu-data-request-data-center.md`，建议清单 ID `data_status_service`、`data_preview_service`、`data_update_jobs`），页面按清单状态显示“尚未提供/待审查/已开放”。
- 旧“数据中心”（实验存档的行情快照与股票池、Baostock 参考数据获取、归档日线研究输入）暂留在专业模式，新页面底部可打开；其中由 CODE 直接获取 Baostock 数据的按钮与“外部数据接口归数据侧”的约定冲突，待数据侧更新任务接口到位后移除。
- 测试：新增 `test_data_center.py` 3 项（覆盖日期解析 6 种写法、目录行/筛选/排序/服务状态、页面列表/搜索/详情）；导航测试更新为 10 个日常页。
- 全量回归（云端副本）：2,083 项通过；数据侧 `test_research_provider` 缺 pytest 未运行。

### 2026-09-25｜[DATA] 数据中心接口（状态、预览、更新与封存）与封存机制

- 新增 `src/quantlab/data/data_services.py`：`DataStatusService`（只读状态索引、封存清单和当天回执，0.4 秒返回）、`DataPreviewService`（READY 文件预览、9 个查询接口试查）、`DataUpdateJobs`（7 个任务：收盘后日常更新、盘中记录器启停、补某一天、封存、核对、撤销封存；先计划后执行，后台独立进程，运行记录在 `catalog/jobs/runs/`）。新增 `scripts/collect/job_runner.py`。
- 新增 `src/quantlab/data/day_seals.py`：按日封存清单 `catalog/seals/YYYY-MM-DD.json`（文件、字节、SHA-256、行数、采集时间、来源），次日发布与可补采的数据标待封存、补采后追加为新版本，当天观察未采到的标无法补回；核对与撤销（整份移到 `_revoked/`，不删除）。公开数据采集器遇已封存的分区拒绝写入。2026-09-24 已封存（第 1 版，24 个文件，核对无误）。
- 新增全市场个股盘中快照（`src/quantlab/data/stock_intraday.py`，并入盘中记录器，09:25/10:00/11:30/14:00/14:57/15:00）：约 5,570 只一次约 10 秒，收盘后实测 200 只抽样与腾讯一致。新增同花顺、东财人气榜两项当天观察数据（首采 2026-09-25）。
- 数据清单新增 §3.5：三个接口 `READY`，另有 `day_seals`、`hot_rank_ths`、`hot_rank_em`（READY）与 `stock_intraday_snapshot`（首个交易日有数据后改 READY）。
- **事故与修复**：状态索引首版有变量重名 bug，逐证券统计时把索引 JSON 写进了 4 个数据文件（日状态 sz.301699、日K与 5 分钟 sz.301686、前复权日线 sz.302132）。发现后立即修复代码并加回归测试；4 个文件逐个从更新前备份恢复、用 Baostock 重取缺的日子（日K/5 分钟补 09-23、日状态补 09-24），前复权按原计划单独重建；被覆盖的内容与修复记录留在 `artifacts/data-remediation-20260924/overwritten-files/`。复查五个目录全部文件头正常。受影响的是用户正在运行的 09-24 增量：日K不受影响（开跑前已校验），5 分钟原计划记录的是旧校验码会拒绝执行，已生成替换计划 `0d079771…` 和 `run-20260924-min5-r2.command`。
- 测试：`tests/test_data_services.py` 7 项（封存/待封存/核对/篡改/撤销、计划与阻止条件、后台运行、状态索引不写数据文件）。
- 同日续：经用户授权，盘中记录器改为打开牛牛时自动启动（`DataUpdateJobs.autostart`，只允许这一个任务；非交易日、已收盘、已在运行、今天手动停止过或已结束时不启动）。两个启动脚本增加一行后台调用 `scripts/collect/autostart.py`，日志写 `artifacts/autostart.log`。后台任务的记录器和 5 分钟更新用 `caffeinate` 防止 Mac 睡眠。测试新增 1 项，共 8 项。

### 2026-09-25｜[CODE] 数据中心接入数据侧的状态、预览、更新与封存接口

- 数据中心页上方分四个分区：数据目录、更新状态、预览与试查询、更新与封存；后三个在清单里对应接口（`data_status_service`、`data_preview_service`、`data_update_jobs`）为 READY 时才可点（新文件 `desktop/data_services_ui.py`）。
- 更新状态：各数据集最新日期、最近更新、行数、文件数、健康（正常/落后/异常/未知，颜色区分）与原因、已封存到；盘中记录器显示今天记录与失败次数；汇总数字；最近 30 天封存（版本、文件、行数、待封存、核对结果、问题数）；可只看有问题的。
- 预览与试查询：READY 的文件数据按 code/date 过滤看前 N 行（列类型与说明放在表头提示）；READY 且数据侧开放试查的接口按 `query_schema` 生成参数表单（必填、枚举下拉、示例），试查一次并显示来源、数据时间和提示。
- 更新与封存：任务下拉与参数表单来自 `list_jobs`；“生成计划”显示步骤（采集/跳过/封存/核对/启动/停止、数据、日期、是否覆盖）、预计耗时、有效期、提示；`blocked_reason` 不为空时不能执行；“确认执行”调用 `run`；运行记录（手动/自动启动、状态、进度、步骤）每 3 秒刷新，单击看结果、错误和增量日志，运行中可取消。所有调用在后台线程，错误只显示在本分区。
- 旧数据中心里由 CODE 直接获取 Baostock 行业/股本/交易状态的按钮移除（改由数据侧任务采集），对话框代码与其测试保留。
- 测试：新增 `test_data_center_services.py` 4 项（接口未 READY 时分区不可点、状态与封存表、文件预览、任务计划被阻止/确认执行/运行记录/日志/取消，任务用替身不起后台进程）；状态和预览用数据侧测试里的临时数据湖。
- 未验证：本机 VM 只挂了数据湖目录、没有 `catalog/`，无法用真实数据根跑状态接口；Mac 真实窗口未验收。
- 全量回归（云端副本）：2,095 项通过（含数据侧新增的 `test_data_services`）；数据侧 `test_research_provider` 缺 pytest 未运行。

### 2026-09-25｜[DATA] 代码检查缺陷修复（宿主按用户授权修改）

- 用户授权修复 2026-09-24 对 `85ab2e9` 检查发现的问题，本条是其中 DATA 侧的 15 项，逐项现象、原因、改动和测试见[缺陷修复记录](../archive/testing/20260925-代码检查缺陷修复记录.md)。改动由宿主开发者完成，未经数据侧另行复核；没有碰数据盘上的数据文件，也没有重新采集。
- `data_services.py`：“补某一天”改用覆盖该日的最新参考快照日历，没有覆盖时计划直接阻止（此前执行时找不到当日快照而失败）；交易日补采上一交易日到前一天每个自然日的公告目录，以及其中周末、节假日的机构调研、股东增减持（此前每周五、周六的公告目录会漏）；任务启动在 `catalog/jobs/.lock` 下串行、计划和状态原子写，两个启动脚本同时打开只起一个记录器；以 `runner.lock` 判断后台任务存活，只对确认活着的任务进程组发信号；启动失败记 `failed`；`cancel()` 返回实际结束状态；预览的总行数、`date`/`code` 校验、920 代码归属北交所，必填日期可填 `today`；日志句柄不再泄漏。
- `day_seals.py`：撤销后重封的版本号接着编，不再覆盖 `_history` 里的旧版本；撤销时核对结果一并移走。
- `sector_intraday.py`：涨跌停按交易日取 `trading/price_limit_regime.py`（主板 ST 自 2026-07-06 起 10%，302 开头 20%），规则表未覆盖的板块不推算。
- 采集脚本：记录器单实例（`catalog/jobs/sector_recorder.lock`），成分刷新分段、不再阻塞开盘，个股快照只在各时点截止前拍、过期记 `missed` 并记录迟到秒数（`stock_intraday.SNAPSHOT_DEADLINES`）；成分快照断点文件坏行跳过重取；收盘更新里成分快照失败只记失败项，前复权未完成时其余步骤照常执行、运行最后记失败。
- 数据清单同步更新涨跌停比例、记录器、个股快照截止、任务锁与补采范围、封存版本号的说明。
- 测试：`test_data_services.py` 新增 10 项，新文件 `test_collect_intraday.py` 8 项，`test_sector_intraday.py` 新增 1 项、改 1 项；这些测试放回修复前的代码全部失败。全量结果见下条。提交 `c6fcf30`。

### 2026-09-25｜[CODE] 代码检查缺陷修复

- `pyproject.toml` 声明 `numpy>=1.24,<3`、`pandas>=2.0,<4`，离线环境导出的基础包加入二者（此前干净安装后 `niuniu-sentiment-cycle` 报缺 numpy）。
- `README.md`、`README.en.md`、`docs/guide/data-and-evidence.md` 改为按数据清单描述：`realtime_quote`、`fuyao_context`、`market_snapshot` 已于 2026-09-24 `READY`，`stock_fund_flow_daily` 仍待审查。
- 数据中心“更新与封存”：取消后按实际结束状态提示；运行日志只接受最新一次读取的结果，重复选中或读取较慢时不再重复追加。
- 测试：`test_data_center_services.py`、`test_offline_environment.py` 各新增 1 项。
- 全量回归（云端副本，装齐全部依赖，Qt 离屏）：2,125 项全部通过，0 失败、0 跳过（修复前 2,104 项，两侧共新增 21 项）；新增和改动的 22 项放回修复前的代码全部失败，同文件原有 22 项修复前后都通过。`scripts/check_docs.py`、`git diff --check` 通过；新虚拟环境 `pip install .` 后相关模块导入正常。
- 未验证：真实数据盘、Mac 真实窗口、交易日盘中记录器与供应商请求。
- 提交：`c6fcf30`（DATA）、`3d3e338`（CODE），以及包含本条、缺陷修复记录、状态页和归档索引的文档提交；先普通推送到 `origin/claude/lucid-dirac-xhls8w`，用户确认后快进推送到 `origin/main`（`85ab2e9..0fa2ff3`，远端 SHA 已核对）。

### 2026-09-25｜[CODE] 开发工作台六职责协作

- 用户批准直接在牛牛工作台提出需求，由系统按 LEAD / DATA / CORE / AI / APP / QA 开发；在 `85ab2e9` 基线上创建独立 feature worktree 实施，不在运行中的主目录改代码，不触正式数据、采集、可见客户端或用户服务。
- 保留 P10 四种过程权限与 Human Merge，新增专业领域、精确文件归属及 DATA 跨目录例外；六角色完整模型配置由宿主设置并随任务冻结，模型不能自选配置或扩写范围。LEAD/QA 无写入权，四个实施域按需要调度。
- 新增只读自然语言规划及计划确认：原始需求、基线分支/SHA、文件负责人、测试、接口依赖和模型绑定；30 分钟过期，需求/基线变化需重做。桌面确认后自动运行，显示专业角色/过程角色/状态/模型/次数及事件；保留高级入口，同源 CLI 增加规划、审批和角色配置。
- 实施默认最多两人并行，QA 与写入互斥；失败依赖、依赖环、重复执行、三次子任务上限和有限协调轮次均受程序约束。重开原任务使下游 QA 失效，不能跳过失败或另建同路径写入者规避预算。增加 Git common-dir 的受管执行锁；外部宿主编辑不受该锁强制控制。
- 大文件支持分段读取和 SHA 保护的唯一文本替换；已有文件写入必须 CAS。测试强制从当前 worktree 导入源码并留证，使用离屏 Qt、临时数据根、去掉常见凭据环境变量；零测试或全部跳过拒绝。人工合并重新校验最终测试/审核/验收指纹，关闭了验收后改动仍沿用旧结果的间隙。
- **验证边界**：新测试使用脚本化模型传输调用正式角色工具、临时 Git 仓库、真实 Python 测试和实际本地提交；有四实施域闭环与故意失败后返工场景。不是实际付费模型开发，不声称全项目回归或真实桌面验收。测试进程不是 OS 沙箱，主分支前进时仍需宿主处理并重新验收，不自动 rebase/push/部署或扩大数据/研究授权。
- 首轮后端 16 项中唯一失败是测试误假定零测试必然 exit=0；本机 Python 返回 5。修正测试为核对实际测试数量与拒绝结果，未放松生产验收门槛。扩展后 23 项后端已全部通过，界面初轮 7 项通过，最终统计以下方收尾回归为准。
- 工具限制：Lexar 卷不支持 MCP 事务式新建所需操作，失败已完整回滚；新文件改为只在本任务工作区排他创建，已有文件仍用 SHA 保护的精确编辑。无第三方密钥或行情提交。
- 最终回归：先在独立提交 `58a1a30` 完成 10 模块 70 项，再基于并行任务已推送的 `origin/main=46b2539` 整合为 `4db5572`，同样 10 模块 **70 项全部通过，0 失败、0 错误、0 跳过**（旧 Dev Studio 14、六职责后端 23、离屏界面 8、HTTP/Codex 协议 15、聊天预算 2、研究 AI Team 8）。所有 Python/Agent Memory 指纹在回归期间稳定，127 份文档/654 个本地链接检查通过，`git diff --check` 通过。另在实际 Lexar 卷创建临时 Git 仓库，四实施域、真实测试进程、独立 QA 到本地合并的整条路径通过；临时样本已清理，未触正式数据。
- 并行整合：只在独立工作区处理 `status.md` / `changelog.md` 两处追加位置冲突，双方章节完整保留；其他 DATA/CODE 修复按其原提交继承，本补丁未再次修改其数据口径。主目录当时有两份未跟踪的缺陷修复文档/测试，经逐字节 SHA 校验与远端已提交版本完全一致；同步前须再次核对无独有内容，保留原字节与回执后才允许快进，不 reset、不 force push。
- 可复核证据位于 `artifacts/devstudio-six-roles-20260925/`：`precommit-results.json`、`final-results.json`、`integrated-results.json`、逐模块日志、`lexar-smoke.json`。功能代码以 `4db5572` 为标识；最终主分支同步/推送的 SHA 以本轮工具回执和交付回复为准，不将测试通过冒充远端推送成功。

### 2026-09-25｜[CODE] 六角色本地 Pi 模型接入

- 用户要求六角色统一使用本地 Pi 的 GPT-6 Luna，并明确授权真实用户端操作及模型调用。在独立 worktree 增量增加 `pi_sdk`、自定义 `provider/model` 和 `pi_path`，配置页新增复制当前配置到全部角色。
- 新 `devstudio/pi_provider.py` 与打包的 `pi_bridge.mjs` 经 Node 调用本机已安装 Pi ModelRuntime，复用 Pi 登录，不提取/展示密钥；不启动 Pi AgentSession、不加载插件、skills、项目指令或内置读写/shell。精确模型身份、工具白名单、调用/轮次/上下文/超时与停止受宿主约束，无自动模型回退。
- 本机 Pi 0.85.1 已发现 `openai-codex/gpt-6-luna` 且可用，真实一次宿主工具调用往返成功（返回指定 nonce）。离线回归 10 模块75项通过（新Pi协议/配置13项、原开发工作台与六职责45项、HTTP/Codex15项、聊天预算2项）。真实传输与日志在 `artifacts/pi-luna-validation/`，不是股票功能验收。
- 真实牛牛窗口已打开；原生辅助功能操作被macOS以未授权拒绝，已告知用户开启WebCodex/Runner辅助功能。未用其他渠道绕过OS界面控制权限，后续先通过同源正式工作台服务继续验证。搜索功能将由正式六职责流程实际模型实施，不由宿主代写。

### 2026-09-24｜我的股票添加框本地候选提示

- 我的股票输入框消费当天已有本地股票快照，名称/代码片段不区分大小写匹配，固定最多显示12项并稳定排序；提示同时展示名称与代码。清空、无结果或异常时关闭并清空提示。
- 候选选择只填入规范代码，不自动提交自选；添加仍需显式点击既有“添加”动作，原持仓/成本和添加校验保持不变。不访问网络、不扫描大行情数据、不改 DATA 事实或用户自选存储合同。
- 使用指南同步说明候选与显式添加的边界。离屏Qt合成数据回归新增键盘选择后检查代码填入及点击添加提交；本记录不代表测试已执行，冻结回归由独立 TESTER 报告。

### 2026-09-25｜[CODE] 日内做T：底仓做T 回测与分时回放；数据清单解析修复

- 用户要求基于数据侧新开放的 `gst_intraday`（清单 §3.6，16 只股票 2019-05-29 至 2024-10-24 的 3 秒成交与 1 分钟K）做日内板块和日内策略，交易方式选“底仓做T”，策略思路来自用户提供的文章《日内交易策略——当天收盘前必须走人》（PDF）。
- 新包 `quantlab.intraday`：`gst.py` 只读打开 DuckDB，只按 symbol/date 读 `bars_1m`、`stock_days`、`stocks`、`ticks`，不读 `*_all`、不写库；涨跌停由 `stock_days.prev_close` 按 `price_limit_regime` 推算，ST 取 `security_status_baostock_v2`。`t0.py` 底仓做T 引擎：下一根开盘价成交加滑点、每分钟最多 20% 成交量、整分钟封涨停不能买/封跌停不能卖、开仓单 3 分钟撤单、14:50 强平、15:00 收盘集合竞价、未回补部分按收盘估值单列、日亏 1% 停手、每天最多 20 笔；佣金最低 5 元、过户费、卖出印花税 2023-08-28 前 0.1% 后 0.05%；同时记录不计滑点和费用的“信号本身”收益。`strategies.py` 把文章三种策略改写为底仓做T；`backtest.py` 分训练期/检验期、分年、分股汇总并保存到 `_intraday/runs/`。
- 新页面“日内做T”（日常工作台第 4 个）：策略回测（参数、三档费用预设、底仓规模、股票范围、训练期截止日，后台运行可停止、显示进度）与分时回放（价格、VWAP、昨收、涨跌停、主动买卖量、买卖点标记，交易明细双击直达、可对单日模拟）。
- **全量实测**（Cowork 虚拟机读取同一份数据盘上的库，16 只股票 20,063 个股票日，默认参数、普通佣金、0.1% 滑点；训练期 ≤2022-12-31）：开盘突破训练期 −14.71 bp/天（t=−16.6）、检验期 −11.23（t=−8.2），每笔不计成本 −1.2 / +1.9 bp；VWAP 回归 −46.33（t=−57.3）/ −43.54（t=−39.4），每笔 −0.8 / −0.7 bp；尾盘动量 −0.71（t=−7.5）/ −0.42（t=−2.9），每笔 +2.6 / +3.5 bp。三种策略的信号本身几乎没有优势，来回约 35 bp 的滑点和费用决定了结果。16 只全量回测每种策略约 18–35 秒（虚拟机）。抽查一笔开盘突破交易，区间、成交价、滑点与分钟数据一致；涨跌停规则分布：主板 10% 17,396 天、创业板 20% 1,980 天、创业板改革前 10% 533 天、ST 5% 154 天。
- **数据清单解析修复**：数据侧在 §3.6 增加了表结构说明表（`| `ticks` | 视图 | …`），旧解析器把 §3 里所有以反引号开头的表格行都当数据条目，于是整份清单报“列数不对”，所有 READY 判断（盘中板块、数据中心、实时行情等）都会失败。改为只把首列表头为“数据 ID”的表当数据条目，真正数据表里的坏行仍然拒绝。新增回归测试。
- 测试：新增 `test_intraday_t0.py`（24 项：成交、滑点与费用、最低佣金、成交量上限、涨跌停阻断、未回补、强平与收盘竞价、交易时段、日亏停手、笔数上限与 T+1、三种策略、不看未来、统计；临时 DuckDB 上的只读、可用日、创业板 2020-08-24 涨跌幅切换、ST、逐笔顺序、回测与保存）、`test_intraday_page.py`（3 项离屏 Qt）、清单解析 1 项；导航测试更新为 11 个日常页。全量回归（云端副本，Qt 离屏，4 路并行）：315 个测试模块共 2,191 项通过；唯一例外是一直需要 pytest 的 DATA 侧 `test_research_provider`（本环境未装 pytest，未运行）。部分桌面测试模块在全部通过后解释器退出时返回 139（离屏 Qt 退出时崩溃），单独运行正常。
- 未验证：Mac 真实窗口（按约定不操作真实客户端）、Mac 上经数据清单路径打开数据库（逻辑与测试相同，路径由清单给出）。

### 2026-09-25｜[CODE] 日内做T：找到两个检验期为正的尾盘先卖后买策略

- 用户要求“找到合适的日内策略”。研究记录见[日内做T 策略研究](../archive/intraday/20260925-日内做T策略研究.md)，复算脚本 `scripts/research/gst_intraday_t0/`（开发者一次性研究，只用于人工复算）。
- 成本校准：用 `gst_intraday` 五档盘口量出这 16 只股票的买卖价差多数时间为 1 个价位；引擎新增 `Costs.slippage_ticks`（按价位计滑点），页面默认改为“普通佣金 + 每边 1 个价位”，原 0.1% 口径保留为可选项。
- 训练期（≤2022-12-31）约 650 种组合筛选，唯一稳定的规律是“下午弱且大盘也弱时尾盘继续弱”；据此新增两个只做先卖后买的策略：`weak_close` 尾盘弱势（14:00 个股跌 ≥3% 且 16 只平均跌 ≥1%）、`close_score` 尾盘打分（14:00 七指标线性打分，系数只用训练期拟合后固定，预计跌 ≥20 bp）。卖出为 14:01 开盘价减 1 个价位，收盘集合竞价按收盘价买回（引擎新增 `T0Config.close_in_auction`）；股价 <8 元不做。
- 读取层新增 `GstIntraday.market()`：在 DuckDB 里按日期范围算 16 只股票每分钟的等权平均涨跌（每只取当时最后成交价，少于 8 只时为空），随 `Day.market` 提供；仍只读、按日期和股票过滤。
- **检验期只跑一次**（普通佣金、每边 1 个价位）：尾盘弱势 176 笔，每笔扣费后 +28.5 bp（训练期 +13.9），按日期聚类 t=1.6；尾盘打分 210 笔，+38.0 bp（训练期 +16.6），t=2.1。万 1 免五、0.1% 滑点、每边 2 个价位下检验期仍为正（+23～+42 bp）。对整笔底仓的年化贡献约 +0.9%～+1.4%，证据中等；“大盘”为 16 只平均而非指数。文章三种策略在新口径下仍大幅亏损。
- 测试：`test_intraday_t0.py` 增至 30 项（价位滑点、集合竞价买回、涨停收盘买不回、两个新策略的触发条件与打分手算核对、市场平均只用当时已知价格）；页面、导航与清单解析测试通过。全量回归（云端副本，Qt 离屏）：2,197 项通过，唯一例外仍是需要 pytest 的 DATA 侧 `test_research_provider`（未运行）。

### 2026-09-25｜[CODE] 日内做T 第二轮：上午打分（逐年滚动）

- 用户认为上一版策略不行，要求继续实验。第二轮约 800 种组合（两头集合竞价、挂单网格、突破、收盘竞价扫描、多时点打分、逐年滚动比较变体），过程见[日内做T 策略研究 §7](../archive/intraday/20260925-日内做T策略研究.md)。挂单网格和突破全部亏损；低开回补检验期不稳。
- 新策略 `morning_score` 上午打分（逐年滚动）：10:00、10:30 用 10 个指标（个股与 16 只平均的涨跌、偏离均价、主动买卖差、当天位置、跳空等）预测到收盘的涨跌，每年只用之前年份拟合的系数（`intraday/morning_models.py`），预计跌 ≥20 bp 先卖后买、收盘集合竞价买回。正式引擎：2021–2022 每笔扣费后 +71.0 bp（t=3.5），2023–2024 +36.0 bp（456 笔，胜率 62%，t=2.1），2023 年持平；动用一半/全部底仓年化约 +3% / +6%，最大回撤约 2%。另加入 `intraday_score` 全天打分（检验期 +23.9 bp，t=1.7）和 `gap_rebound` 低开回补（对照，不推荐）。
- 引擎：允许策略在 09:25 集合竞价上决策、开盘第一笔成交；读取层的大盘数据增加“比开盘涨跌”和平均跳空，按“截至该分钟”取值；新增 `slot_grid` 与研究网格对齐。回测 16 只全量约 25 秒（虚拟机）。
- 测试：`test_intraday_t0.py` 35 项（新增逐年模型选择、低开回补竞价决策、分钟网格、全天打分手算核对、大盘截至取值）；全量回归（云端副本，Qt 离屏）2,202 项通过，唯一例外仍是需要 pytest 的 DATA 侧 `test_research_provider`（未运行）。

### 2026-09-25｜[CODE] 日内做T 第三轮：趋势突破

- 用户问有没有趋势突破策略。训练期约 150 组（开盘区间、昨日高低点、唐奇安通道 × 方向 × 放量/大盘/均价线/主动买卖 × 收盘竞价/跟踪止损/均价线出场 × 多日趋势），见[日内做T 策略研究 §8](../archive/intraday/20260925-日内做T策略研究.md)。不加过滤的突破全部亏损（约等于成本），向上突破没有一组稳定为正，止损类出场更差。唯一接近可用的“30 分钟区间跌破 + 16 只平均跌 ≥1% + 放量 3 倍”训练期每笔 +18 bp、检验期 +10 bp（t=0.7），不显著。
- 产品：新增可调的 `range_breakout` 趋势突破（开盘区间）策略作对照（区间分钟、方向、大盘门槛、放量倍数、跟踪止损、最低股价）；读取层给每天加上前一可用日成交量 `Day.prev_volume`。
- 测试：`test_intraday_t0.py` 36 项（新增突破的首次突破、大盘与放量过滤、方向、前一日成交量）；全量回归（云端副本，Qt 离屏）2,203 项通过，唯一例外仍是需要 pytest 的 DATA 侧 `test_research_provider`（未运行）。

### 2026-09-25｜[CODE] 日内做T 第四轮：外部资料与盘口数据（研究，无产品代码改动）

- 按用户要求检索 A 股日内交易的学术与券商资料，并用 `gst_intraday` 的五档盘口（2019-05..2020-06）做实验，记录见[日内做T 策略研究 §9](../archive/intraday/20260925-日内做T策略研究.md)，脚本在 `scripts/research/gst_intraday_t0/`（`gao*.py`、`orderbook/`）。
- 大盘日内动量在 16 只平均上复现（2023–2024 样本外 R² 10%），但幅度太小，不能直接做个股 T。盘口失衡短周期预测力强（30 秒相关约 0.2）但小于一个价位；保守排队模型下挂单做 T 亏损；真实盘口显示回测的“下一分钟开盘价减 1 个价位”比直接按买一卖出差约 4.7 bp，即回测成本偏保守，挂单进场与盘口择时基本无改善。
- 测试：未改产品代码；脚本为一次性研究，只在虚拟机上运行。

### 2026-09-25｜[CODE] 日内做T 第五轮：1 分钟缠论买卖点 + 盘口确认（研究，无产品代码改动）

- 按用户提出的思路，用仓库固定的缠论核心逐根 1 分钟 K 线增量计算买卖点（只用确认时刻，无未来函数），16 只股票 2019–2024 年共 9,799 个点，按底仓做T 进出、收盘竞价/反向点/止损三种出场评估；再在 2019-05..2020-06 用盘口失衡与主动成交做确认。记录见[日内做T 策略研究 §10](../archive/intraday/20260925-日内做T策略研究.md)，脚本在 `scripts/research/gst_intraday_t0/chan/`。
- 结果：各类买卖点每笔扣费后约 −5 至 −37 bp，止损更差；大盘同向过滤在检验期不成立；盘口确认无改善，主动成交确认更差。未改产品代码。

### 2026-09-25｜[CODE] 日内做T 第六轮：用盘口提前判断一买（研究，无产品代码改动）

- 按用户提出的思路测试“用盘口提前判断 1 分钟一买”。事后完美预判一买位置的收益上限：拿到收盘每笔 +1.7 bp（2019–2022）/ −7.7 bp（2023–2024），其他出场方式也在 −15 至 +8 bp；实时下跌段创新低买入约 −34 bp，加盘口衰竭条件 −27 bp，信号只有约 1% 落在真一买附近。记录见[日内做T 策略研究 §11](../archive/intraday/20260925-日内做T策略研究.md)，脚本 `scripts/research/gst_intraday_t0/chan/b1_*.py`。未改产品代码。

### 2026-09-25｜[CODE] 日内做T 第七轮：全市场 5 分钟数据与大盘择时（研究，无产品代码改动）

- 用 READY 的 `bars_min5_baostock_raw` 临时算全市场每 5 分钟等权涨跌与上涨家数占比（研究口径），替换“16 只平均”并把上午打分扩展到每年成交额前 500 只，逐年滚动验证 2021–2024。记录见[日内做T 策略研究 §12](../archive/intraday/20260925-日内做T策略研究.md)，脚本 `scripts/research/gst_intraday_t0/market5m/`。
- 结果：全市场版上午打分四年都为正（+26 至 +46 bp/笔）；个股选择信号很弱（相关 0.01–0.02），大盘择时稳定（相关 0.15–0.19）；10:00 预计走弱的日子先卖后买，每年约 8–26 天、每笔 +39 至 +80 bp、当天盈利约 66%，t≈1.6–2.1。
- 已写给数据侧的需求：全市场日内情绪序列（历史 + 盘中）、主要指数分钟线、更多股票的日内数据（Project 文档 `claude/niuniu-data-request-intraday-market.md`）。未改产品代码。

### 2026-09-26｜[CODE] 日内做T 第八轮：数据侧新数据上的样本外检验（研究，无产品代码改动）

- 数据侧开放 `market_intraday_breadth`、`tdx_kline_min1`（2026-05-21..09-24）与指数分钟线；清单解析正常（READY 46 项）。
- 把 2020–2024 定下的大盘择时与个股上午打分原样放到 2026-05..09（每年成交额前 500 只）：大盘预测与实际相关 −0.21，择时各门槛每笔 +3.8 至 −24 bp；个股打分每笔 −15 至 −88 bp。指数 5 分钟（2024-09 起）的简单日内动量 2025 年多为正（0.09–0.25），2026 年下半年降到约 0，等权口径 2026-05..09 为 −0.11。记录见[日内做T 策略研究 §13](../archive/intraday/20260925-日内做T策略研究.md)，脚本 `scripts/research/gst_intraday_t0/market5m/oos2026.py`、`index_mom.py`。
- 结论：大盘择时暂不做成产品策略；等 5 分钟情绪（2020 年起）与盘中实时开放后按滚动窗口重估。

### 2026-09-26｜[CODE] 日内做T 第九轮：正式 5 分钟全市场情绪上的大盘择时重估（研究，无产品代码改动）

- 数据侧开放 `market_intraday_breadth_5m`（2020-01..2026-09，含退市股，READY）；`market_intraday_breadth_live` 仍 NOT_READY。清单解析正常（READY 47 项）。
- 逐年滚动的 10:00 大盘择时：预测相关 2021–2025 为 +0.08 至 +0.19，2026 为 −0.12；门槛 15 bp 共 110 天每笔 +27.8 bp（t=1.65），2025 年约 −1 bp，2026 年 +13 bp。近 120 日相关开关反而变差（+19.0 bp，2026 年 −24 bp）。记录见[日内做T 策略研究 §14](../archive/intraday/20260925-日内做T策略研究.md)，脚本 `scripts/research/gst_intraday_t0/market5m/timing2.py`。
- 结论：大盘择时不做成自动交易策略；未改产品代码。

### 2026-09-26｜[CODE] 日内做T 第十轮：平台突破、放量突破、大盘随动（研究，无产品代码改动）

- 按用户要求，在每年成交额前 500 只股票的 5 分钟线（2020-01..2026-09）上测试日内平台突破（324 组）、多日平台突破（324 组）、放量突破（54 组）和大盘随动（36 组），大盘用 `market_intraday_breadth_5m`；2020–2022 选参数，2023–2024 检验，2025–2026 为新样本。
- 结果：前三类在训练期没有一组扣费后为正，最好的每笔约 −8 bp（胜率约 39%，赔率 1.2–1.4），毛收益只有 0 至 +7 bp，不够覆盖约 20 bp 的来回成本；大盘随动训练期最好 +0.5 bp、检验期 −22 bp。记录见[日内做T 策略研究 §15](../archive/intraday/20260925-日内做T策略研究.md)，脚本 `scripts/research/gst_intraday_t0/breakout5m/`。未改产品代码。

### 2026-09-26｜[CODE] 日内做T 第十一轮：突破后波段出场（研究，无产品代码改动）

- 按用户意见把突破后的卖出改为“一波就走”：止盈、止损、从高点回撤、限时等 162 种卖法，5 分钟线 2020–2026 共 1,620 组，训练期没有一组为正；1 分钟线（2026-05..09）384 种卖法 × 4 种买点也没有一种为正。突破后 30 分钟内最大涨幅和最大跌幅同时比全体股票大（如放量破昨高 +87 / −76 bp，全体 +59 / −50），买点没有方向优势。记录见[日内做T 策略研究 §16](../archive/intraday/20260925-日内做T策略研究.md)，脚本 `breakout5m/exits.py`、`aggx.py`、`m1.py`。未改产品代码。

### 2026-09-26｜[CODE] 日内做T 第十二轮：开盘先卖、盘中反转、大幅高开、板块补涨（研究，无产品代码改动）

- 在每年 500 只的 5 分钟线（2020–2026）上测试反向做法：每天开盘先卖（按开盘前可知的特征分组）、10:00/10:30 横截面反转、大幅高开先卖（计入收盘封板买不回，改为次日开盘买回）、申万一级板块补涨。
- 结果：开盘先卖各分组、盘中反转、板块补涨都为负；高开 ≥7% 先卖、涨 5% 止损买回合并每笔 +94 bp，但 t≈1.3、单笔尾部亏损大、封板买不回占 26–34%，不作为策略。记录见[日内做T 策略研究 §17](../archive/intraday/20260925-日内做T策略研究.md)，脚本在 `scripts/research/gst_intraday_t0/breakout5m/`。未改产品代码。

### 2026-09-26｜[CODE] 日内做T 第十三轮：3 秒级冲刺剥头皮（研究，无产品代码改动）

- 按用户思路，用 `gst_intraday` 约 3 秒一张的五档盘口（2019-05..2020-06，16 只）测试“几笔放量/平台突破就按卖一买入，冲刺停了按买一卖出”，136 组规则全部为负（最好每笔 −12 bp）。冲刺确实延续（1 分钟内中间价多涨 3–14 bp，随机约 0），但冲刺时买入价差 1–2 个价位，加约 10 bp 费用后每笔 −8 至 −40 bp；低价股一个价位够付费用，但冲刺后只多走约 0.2–0.5 个价位。记录见[日内做T 策略研究 §18](../archive/intraday/20260925-日内做T策略研究.md)，脚本 `scripts/research/gst_intraday_t0/tick/`。未改产品代码。

### 2026-09-26｜[CODE] 日内做T 第十四轮：隔夜T 与 ETF 做T（研究，无产品代码改动）

- 隔夜T：每年 500 只 2020–2026，收盘到次日开盘不扣费平均每天约 −8 至 −11 bp，每年为负，扣费后每笔 −14 至 −36 bp，各分组均为负。
- ETF 做T（指数 5 分钟线代替，成本 10 bp）：“10:00 指数跌 ≥0.5% 先卖、收盘买回”在沪深300、中证500、中证1000、创业板指、上证指数的 2024-09..2025-09 与 2025-10..2026-09 两段基本都为正（每笔约 +8 至 +45 bp），但每段几十次、不显著；早盘涨了先买第二年转负；开盘区间突破为负。记录见[日内做T 策略研究 §19](../archive/intraday/20260925-日内做T策略研究.md)，脚本 `breakout5m/overnight.py`、`onagg.py`、`etf.py`。未改产品代码。

### 2026-09-26｜[CODE] 日内做T：按“万 1 免五 + 现行印花税”重算全部研究（研究，无产品代码改动）

- 一买一卖费用按 7.2 bp（佣金万 1 免五、印花税一律万 5、过户费），滑点每边 1 个价位。页面 9 种策略用正式引擎重跑：上午打分检验期每笔 +40.5 bp（原 +36.0，t 2.3），尾盘打分 +43.4，尾盘弱势 +32.6，全天打分 +28.6；尾盘动量、开盘突破、VWAP 回归仍亏。5 分钟突破、放量、随动、隔夜、剥头皮类训练期仍无一组为正，最好的接近 0。ETF（指数代替，来回 5 bp）“早盘跌了先卖”各指数每笔 +5 至 +50 bp。记录见[日内做T 策略研究 §20](../archive/intraday/20260925-日内做T策略研究.md)。未改产品代码。

### 2026-09-27｜[CODE] 日内做T 第十五轮：原有理论信号（ICT/SMC/Brooks/Wyckoff/缠论规则版等）放到日内（研究，无产品代码改动）

- 因子库 147 个布尔型理论信号原样算在 5 分钟线上（每年 32 只，2020–2026，223 个股票年），按底仓做T 两个方向、两种出场、万 1 免五费率模拟约 978 万笔：522 组里训练期只有 1 组为正（且之后转负），各理论每笔中位数约 −15 bp，加回费用后方向优势约为 0。记录见[日内做T 策略研究 §21](../archive/intraday/20260925-日内做T策略研究.md)，脚本 `scripts/research/gst_intraday_t0/theory5m/`。未改产品代码。

### 2026-09-27｜[CODE] 日内做T 第十六轮：资金管理（研究，无产品代码改动）

- 在 12 个理论信号（同一天可多次进出）和页面 5 种赚钱策略的逐笔交易上，测试输了加倍、输了 ×1.5、同一天内输了加倍、赢了加倍、赢了减半、单日止损/止盈、近期表现开关、按同时持仓数分摊、同时最多 3 笔。前后输赢几乎不相关（相关系数约 −0.08 至 +0.02）；输了加倍让上午打分每份资金 +56→+71 bp，但所需资金约 7 倍、按所需资金算的收益只有 0.4 倍；按同时持仓控仓使回撤和最差一天降到约 0.3 倍、资金效率提高 1.6–1.9 倍。记录见[日内做T 策略研究 §22](../archive/intraday/20260925-日内做T策略研究.md)。未改产品代码。


### 2026-09-27｜[CODE] 研究实验室与候选证据阶段1（隔离worktree，待主控审查）

- 类型：产品界面 / 研究证据语义 / AI工具结构化输出 / focused tests。
- 模块：`desktop/trading_pages.py`、`trading/candidates.py`、`trading/research_evidence.py`、`desktop/market_pages.py`、`agent/home_tools.py`、`desktop/factor_evidence.py`。
- 改动内容：研究实验室从旧研究模块按钮墙改为“研究总览/待办、因子与候选、实验与对比、Alpha Factory、观察池/Watch”分区，保留 legacy 12 模块和 Baostock 菜单兼容；缺 `DataConnectedWorkbench` 方法时明确降级不可用。今日候选历史检验改为“快速历史参考（research_only）”，保留原算法/数值，删除 t≥2 即统计稳定的过强措辞。新增统一只读证据摘要 `niuniu-research-evidence-v1`，候选规则/验证字典和归档研究引用都读时适配；缺 run_id 保持 null，不伪造。候选卡新增“证据详情”“进入正式研究”，AI prompt 与 `get_market_overview` 共用结构化摘要并在48KiB边界内保留警告。新增因子证据发现只读对话框，复用 `ArtifactCatalog` 按 factor_id/version/params 有界查询并显式保留错配/损坏错误。
- 原因：阶段1先把日常候选、研究实验室和正式研究入口的证据语义接到已有内核，避免候选卡/AI只看到一段 text、避免把快速回看误写成有效 Alpha。
- 关键约束：未改正式数据、采集、模型配置、服务、交易或授权；未启动可见UI；不创建第二权威库；正式研究入口只打开原生助手/提案草稿，不自动选择相似因子、不提交、不批准；因子定义与某次结果分开。
- 测试证据：先用指定 Python 校验 `quantlab.__file__` 属于当前 worktree；`tests.test_research_evidence_phase1` 4项通过（legacy cache、样本不足/真假 run_id、候选prompt与tool结构化摘要、因子证据发现错配/损坏）；`tests.test_playbook_lab_desktop` 4项 Qt offscreen 通过（研究入口按钮可达、普通 MainWindow 不可用降级、Playbook旧入口）；`tests.test_market_overview` + `tests.test_candidates` 共11项通过；`py_compile` 覆盖新增/改动源码与测试。未运行全量重测，未做真实桌面验收。
- Git提交：实施子任务不自行 commit/push/merge，由宿主主控审查后按用户授权提交；此处为初版记录。
- 后续事项：阶段2/3尚未实施；主控需独立复核 diff、证据语义和是否接入更正式的提案工作流。

### 2026-09-27｜[CODE] 阶段1独立复核修复轮（禁止提交/推送）

- 类型：Bug 修复 / 研究证据语义 / 桌面离屏回归 / 文档限制更新。
- 模块：`trading/research_evidence.py`、`trading/candidates.py`、`desktop/factor_evidence.py`、`desktop/market_pages.py`、`desktop/app.py`、`desktop/trading_pages.py`、相关测试。
- 改动内容：快速候选证据不再把 valid UUID 当正式 run 链接，改列 `unverified_run_id`；旧 metadata 缺字段不再补当前 benchmark/entry_exit；新候选验证写入 method/version。限制警告不再静默 `[:12]` 截断，超预算显式 `incomplete/error`。归档研究引用改用 `load_record_fields` 读取真实 `experiment.json` 字段并附源文件 SHA256 指纹，区分旧 cfg 参数和展开参数，`ArtifactCatalog.summary` 仅作 metadata discovery。因子证据发现改为 UUID 目录有界扫描与真实 `next_offset/has_more/scanned/incomplete/errors`，拒绝 bool/float 分页和非对象参数过滤。因子证据桌面页改为 `async_call`、查询开始清旧结果、迟到/换根/失败保护、参数 JSON 过滤和打开前 run header/指纹复查。今日候选正式研究按钮改为打开研究 profile 草稿；候选 prompt 控制在 ChatRuntime 预算内并标明展示股票非全部候选；证据详情改用只读可滚动控件；零当前候选仍保留历史证据/草稿入口。研究实验室页用既有 `ResearchAgendaService` 异步读取有界待办摘要，保留 legacy 入口。
- 原因：修复独立复核指出的候选证据伪链接、metadata 深验误称、全扫全读、UI 同步阻塞/旧链接残留、正式研究误入 everyday profile、巨型 QLabel 和研究总览空洞等阶段1缺陷。
- 关键约束：仅保留并修复上一 Run 的 Phase1 改动；未进入阶段2；未 commit/push/merge；未改源主工作区、正式数据、服务、模型配置或可见 UI；未降低断言或用文档替代修复。
- 测试证据：`tests.test_research_evidence_phase1` 7项通过；`tests.test_phase1_desktop_evidence` 2项 Qt offscreen 通过；`tests.test_market_overview` 6项通过；`tests.test_stock_report` 13项通过；`py_compile` 覆盖本轮改动文件。未运行全量测试，未做真实桌面/真实模型验收。
- Git提交：修复子任务不自行 commit/push/merge；宿主主控完成最终复核后提交。
- 后续事项：仍需主控复核 diff 与产品入口；阶段2/3 未完成。

### 2026-09-27｜[CODE] 阶段1主控最终复核与验收

- 独立修复：分页在返回预算耗尽前停止消费目录项，45条匹配+坏记录测试不漏项；展开参数来自manifest.parameters，费用来自manifest.execution；读取只认证原始头部SHA，不冒充全归档深验。打开前核对原指纹，输入变化/关闭/换根后迟到结果不恢复旧链接。数据版和普通版助手分别进入正确的研究/日常profile，预填草稿不发模型请求；零候选也保留证据入口。工具不再为适配体积静默丢掉候选及其警告，证据超限显式报错。
- 最终测试：7模块33项PASS，0失败/错误/跳过，源码和测试指纹前后一致。日志与JSON在`artifacts/alpha-research-integration-20260927/phase1-validation-final.json`。首次旧聊天测试失败保留：MainWindow(tmp,tmp)自动首页读取了DATA正式目录，回调超时且Qt退出异常；诊断堆栈定位到market_overview._load_panel。已在聊天测试中显式隔离该无关数据依赖，仍走原生异步失败反馈，未放宽原断言。首次只有读取正式源，未改源数据；最终回归不再触及正式源。
- 本阶段在独立分支提交，历史数值/正式数据/采集/服务/日常模型配置和权限未改；没有可见桌面或真实模型验收。阶段2、阶段3另行实施，不能把本阶段的模拟模型/离屏测试算作真实AI研究。

### 2026-09-27｜[CODE] 阶段2：Factory普通因子、计算指纹与精确研究关联

- 在阶段1提交`75d0611`后继续同一隔离分支。Factory新增显式`alpha-factory-plan-v2`/`candidate_refs`，保留v1 DSL；参数经真实注册表规范化，稳定ID不依赖名称，重复语义/未知因子/不支持可用时点拒绝。完整接通原预览、待批准提案、人工提交、JobQueue、固定检验族、可选成本后增量、归档、同环境复算与人工Watch。原模型没有新增批准/执行Factory权限。
- 新`computation-runtime-v1`覆盖保守非桌面Python、计算JSON、Python和numpy/polars/pyarrow/duckdb版本；缓存键含完整计算身份。修正“全应用Python指纹相同却跳过JSON/依赖变化”的漏洞，基准逐来源返回兼容说明。旧无计算指纹的档案仍要求原全应用条件；SessionGrant、审批、队列guard和默认精确复算不放松。不实现任意跨版本精确复算。
- 研究关联改为读取实际`_trial_registries`及归档族；验证registry/binding/源实验SHA与身份，ResearchMemory沿精确run_id和hypothesis_id关联。原生Chat/MCP与只读分页桌面共用服务，未创建第二权威数据库。最初草稿只扫描归档并接受假注册ID，独立复核后重写为真实合同；新测试使用真实create/bind/report/archive，伪造ID拒绝。部分/坏记录/超预算不认证未登记，关联不重新计算p值。
- 最终10模块73项全部PASS、0失败/错误/跳过；源码/测试/计算资源一致指纹`4b2d655d2027240d33530c54ab80668e64514129ff8dc55e4619c2882e00942b`。证据在`artifacts/alpha-research-integration-20260927/phase2-validation-complete.json`及逐模块日志。先前报告保留1项缺兼容明细字段错误；修后包含成本后跨UI基准端到端与原v1/v2同环境复算、只读Chat/MCP、授权/输入冻结、Qt迟到回调的完整复跑。不是全项目测试。
- 宿主独立提交本阶段；正式数据、原始归档、采集、服务、日常模型设置和交易权限未改。阶段3使用独立实际数据副本与有限授权验收内置AI，不由开发者代选研究内容。

### 2026-09-27｜[CODE/AI] 阶段3首次原生研究与工具日志修复

- 在`9de39f1`上，由正式`headless_chat_runtime`使用现有Pi配置`openai-codex/gpt-6-luna`完成一次真实自主研究。宿主只复制并核SHA的12证券原始日线、限定2024上半年及已有因子族/预算；模型自行读取授权/数据、选择`BASE.MOMENTUM@1.0.0`的lookback=20、记录假设、预检提交、读回与保存finding。真实run=`8651cc8f-39b1-4273-89b7-c4e6354b4b71`，hypothesis=`c2b05dbf-4a47-41b1-9a6a-912451307043`，finding=`263eaee6-56ac-4bbc-9de6-5a494f596119`；finding为inconclusive、引用核对verified但claim_verified=false。不是有效Alpha或Strict PIT认证。
- 首轮实际17次工具调用；授权范围错误及finding文本格式错误各一次被拒后，模型自行修正。Grant已撤销，原始副本SHA和源码指纹不变。原始日志在`artifacts/alpha-research-integration-20260927/native-v1`，不改写。
- 原生验收发现Pi传输与ChatRuntime dispatcher双重记录tool_call/tool_result，导致17次实际调用出现34条结果事件；不是重复执行、也不是模型被喂了两份工具结果。现在由dispatcher独占规范工具日志，忽略provider的同类进度事件，其余身份/流式事件保留；开发工作台PiProvider不变。没有按内容去重或改写旧日志。新增独立回归验证真实结果优先、伪造provider审批记录不能成为执行证据、新进程旧事件读回一致；最终结果及修后真实复验随后记录。
- 日志修复最终7模块56项PASS、0失败/错误/跳过，源/测试指纹前后一致`6b7085eebc749538cf03a4b63d7a9cd263e4b48ba86318502abc50acb58f973a`，见`phase3-regression-final.json`。新测试首次误用传输事件名tool_call读取存储，既有Journal实际保存为tool_start；按真实合同修正测试后完整复跑，不改变生产Journal旧格式。真实Pi修后复验及独立进程读回另记，不将单测等同模型验收。

### 2026-09-27｜[CODE/AI] 阶段3真实复验、恢复与三阶段交付

- 日志修复提交`19d726d`后以同一现有Pi模型进行`native-v2`验收，不改变原数据或模型全局设置。模型自行完成一次研究，16次工具调用均有单份真实结果事件；在写finding前触及Pi轮次预算，原轮保留failed。宿主撤销Grant，没有为追逐收益再选因子或重跑原研究。
- 在全新OS进程、没有研究执行权限的同一会话`199fbfb6-b02f-4750-9621-70c0fee54395`继续原生工具链。13次调用完成Grant核对、研究记忆/实验/任务读回、两次get_run_research_links、证据核对及finding保存；格式错误一次明确拒绝后模型自行修正。恢复Job `b2b1b5f0-ec9f-4fde-b846-c19ab7a818ee`退出0，源码与副本SHA检查通过；累计29调用/29结果，不新增研究任务。保留原预算失败Job `18f433d7-eb8d-4cb9-8b34-a137c18b0dc5`，不把恢复写成首轮无错误完成。
- 主项目`artifacts/alpha-research-integration-20260927`保存原生v1/v2、主持脚本、输入副本清单、phase3-acceptance.json，以及从worktree复制并逐SHA核对的58份测试证据（97,241字节）；文件不随Git推送。额外宿主只读摘要调用被平台拦截，未更换方式绕过；新进程结论依据真实完成回执，没有编造未读的run/memory编号。
- 三阶段分别33项、73项、56项测试通过，包含重叠回归不能相加为独立用例数。文档检查129文件、697本地链接、13外链、105运行时链接，0错误。最终仅文档收尾，不改变通过验收的代码；由宿主普通fast-forward集成和push并核对远端SHA，不自动重启、部署或交易。

### 2026-09-27｜[CODE/AI] 硬预算收尾与结果恢复产品接线

- 原因：上轮真实Pi研究完成后仍可能在写finding前耗尽轮次；本轮修复流程，不提高全局预算、不新增无人值守执行。模块：devstudio/pi_bridge.mjs、pi_provider.py；agent/chat_runtime、chat_journal、conversations、新chat_recovery、chat_cli、memory_tools/research_memory；desktop/research_chat及对应测试。
- Pi在现有总轮次内预留无工具收尾，工具额度/宿主停止/上下文超限后不再派发，批内未执行项仅有模型协议占位，不伪造宿主日志。主控独立复核修复“最后收尾被误标completed”和“同批宿主停止后继续派发”两个边界。PiBudgetStopped保留文本/usage/reason，研究Chat独立转成partial；直接DevStudio使用仍抛异常，取消/身份/协议失败不放宽。
- 宿主显式recovery_only工具白名单禁止新研究/批准/重跑/新假设和实时行情，允许核对已有归档后补存结论；CLI --recover-results与桌面按钮同源。历史引用只取规范UUID，不回放任意路径、外部文本或旧数值；追加式原记录不覆盖。结论字段说明明确string与字符上限，错误信息可直接指导修正，拒绝数组而非静默转义。
- 验收：13模块102项PASS，0失败/错误/跳过，覆盖Node真实进程+假ModelRuntime、正常/停止/预算、原生Chat接线、CLI、离屏UI、研究Grant、冻结输入、记忆与Factory；前后源码/测试/计算资源指纹3e8959b82fc3a3dbe47ced965e44bc3f4a5863c8786e4d52ef5a1baa78226de6。不是全仓库或真实模型验收；真实模型另记。
- 过程证据保留：Lexar卷不支持事务创建文件，原事务已完整回滚并核对SHA后用独占创建；一次观察报告目录不存在；首轮桥接测试缺Node PATH跳过，修正定位后最终全部执行。未隐瞒或抹除失败/跳过记录。
- 提交状态：宿主独立提交本改动以冻结真实模型验收代码，最终普通fast-forward/push另核对；未改正式数据、采集、Runner/服务、日常模型配置或可见UI。

### 2026-09-27｜[CODE/AI] 真实恢复验收暴露的根假设引用歧义

- 在06b0d0f执行真实Pi自选研究：现有模型openai-codex/gpt-6-luna，局部验收预算16→10轮/24→20工具，一项研究授权。14次调用无错误，唯一job/run完成，最后一轮生成有证据的partial并明确finding尚未保存；Grant撤销、代码与输入副本SHA稳定。run=e38604ac-4763-4ed5-b83b-82a40862bf6f；AI选择方向效率而非开发者指定，负方向结果保留且没有换参重跑。
- 第一次正式CLI --recover-results在新进程完成7次只读调用，但没有写finding；模型误读根假设record.hypothesis_id=null（其实应引用record.memory_id）。验收失败保存在native-v1/acceptance-recover.json，不能用对话completed或零工具错误代替业务完成。
- 修复research_memory.get读时返回finding_parent_id（根假设memory_id，finding则为其hypothesis_id），同步工具描述与恢复提示词；不修改数据库记录、旧ID、谱系、审批或研究数值。新增测试实际保存根假设→查询父引用→保存finding→再查根假设，验证原null父关系保留。
- 修后13模块103项PASS，0失败/错误/跳过，前后代码/测试/计算资源指纹c66363872ddbcd4bdb07ae2ce48b2c7d3cb1a5604daf70b5c1e3983d37f8a543；日志在regression-v2。宿主独立提交后只重开原会话核对/补存，不再运行实验；修后真实验收另记。

### 2026-09-27｜[CODE/AI/UI] 恢复闭环通过与Pi模型设置入口

- 原生CLI修后复验在6a2361b完成：8次工具调用无错误，保存finding=e40795b2-0410-4b89-a54d-5c19b308e72c，原hypothesis=865e011b-7f3d-4cd0-97bd-8cc2cfb452a2，原run=e38604ac-4763-4ed5-b83b-82a40862bf6f。assessment=contradicted仍是待复核草稿，不是统计显著性/Alpha判断。任务/实验/冻结输入SHA未变、Grant仍撤销、未新建研究，原生三轮29调用/29结果一致。证明见native-v1/acceptance-recover-2.json；首次失败完整保留。
- 发现desktop/model_settings.py仅列3种传输，已配置pi_sdk不能在研究助手界面正常收集配置；新增Pi下拉与pi_path，同原ModelConfig往返，非API模式禁用URL/Key并清除临时Key。research_chat发送许可准确显示Pi上游模型而不是无关base_url，模型/路径变化重置许可；probe只说明模型/认证可用，不误报0个模型或真实推理已通过。没有更改六角色、全局配置或已有授权。
- 新增test_model_settings_pi的5项离屏测试，其中真实Node+fake ModelRuntime通过原生窗口send→ChatRuntime.run适配链验证partial可见且无研究提交。14模块108项最终回归PASS，0失败/错误/跳过，冻结源码/测试/JSON/MJS指纹db68bef01de57cf86350dab6c5a5380e1806315231c78051eefc537f35698f36，逐模块日志在regression-final；不是全仓库测试。后续离屏界面真实模型读回单独记录。

### 2026-09-27｜[CODE/AI/UI] 原生离屏窗口真实Pi读回验收收尾

- 在8b25c3f启动独立offscreen QApplication/MainWindow，读取验收工作空间的真实pi_sdk模型配置（openai-codex/gpt-6-luna），按原界面“整理已有结果（不重跑）”预填、许可并发送。未注入mock Provider/答案，未占用用户可见桌面或键鼠；窗口构造不传行情根，避免自动首页读正式DATA。
- 7次工具调用全部成功：get_job、get_experiment、get_research_memory×2、search_research_memory、get_research_session_grant、get_run_research_links；实际读回原finding=e40795b2-0410-4b89-a54d-5c19b308e72c并核来源，回答显示在原生控件。finding集合不变、无重复写入，无新研究/授权；研究/冻结文件SHA不变，7调用/7规范结果，回调正常排空，代码指纹前后不变。验收文件native-v1/acceptance-ui.json。
- 主工作区已逐SHA复制regression-v1/v2/final共46文件73,157字节，verification-index.json保存清单；native-v1保留研究、首次恢复失败、修后CLI和真实UI四轮证据及脚本。真实过程累计36调用/36结果，不把第一次未保存finding算作业务通过。108是最终范围回归数量，不与此前102/103重复累加。
- 本提交只补验收文档；代码已分别在06b0d0f、6a2361b、8b25c3f冻结与验证。主控按无并行冲突条件普通fast-forward和push，后续核对本地/远端HEAD；不重启、部署、改日常模型或扩大权限。

### 2026-09-27｜[CODE/UI] 注册因子与 Factory 可视化闭环

- 从main/remote/worktree一致的f285f7d继续；只在原隔离分支实现，未覆盖并行代码。新增desktop/research_picker、factory_builder，复用registry.describe、ParameterDialog和AlphaFactoryService。原普通MainWindow缺Factory入口、旧窗口只处理已有AI提案的问题已接通；旧DSL与人工审批/观察池门保持。
- 因子按ID/名称/分类/真实pack/tags检索版本；归档选择调用research_evidence.find_research_archives，UUID目录有界分页，原始头部SHA回查，坏档保留。主控复核补上输入改变清旧选择、同目录跨页清单变化拒绝、异步迟到/关窗/换根，以及错误明细展示；不按结果排序或选赢家。
- 表单固定1–12个规范化候选、1–5控制、基准、日期/持有期和可选成本后槽位。候选参数复制后与待添加编辑分离，语义重复改名仍拒绝。preview只读；propose新增宿主可选expected_digest，在任何提案写入前重建prepared核对，模型旧接口兼容。pending可关闭后回查；人工另行确认才入原共享队列，未开新授权。
- 原Factory窗增加冻结槽位摘要和完整状态分区，直接投影保存的tests/decisions，不重新算p、不删除失败/缺失槽位；负值/真实零保留、空值未知。可打开选中检验的归档。旧上下文窗口不能审批、同步或打开过期引用。
- 验收迭代保留：首个11项目标测试1个措辞断言失败（实际已拒绝坏归档且未写提案），按真实错误合同修正；首轮8模块58项中3项旧DataConnectedWorkbench测试在setUp超时，定位首页默认DATA读取，隔离该无关依赖并保留人工确认断言。该测试模块原直接导入TestCase导致9项核心测试重复收集，改为模块别名，核心9项仍独立运行。子代理7项选择器测试只算局部证据，主控另加5项边界及真实后端闭环测试。
- 最终17模块116项PASS，0失败/错误/跳过，源/测试/JSON/MJS前后指纹6fa82d2a649a4275aff3f05b8beaa1e728cbb85206b2d242c16c70eb988044e2。覆盖旧DSL、v2普通因子、成本后槽位、保存前来源变化、审批/输入冻结、执行复算、精确证据、Playbook入口及前轮Pi/恢复配置。不是全仓库测试。
- 独立offscreen原生UI→真实服务/队列夹具验收完成，合成3证券，无mock模型或服务、未调用研究模型；所有选择/参数经新原生控件，预览/保存0任务，人工确认后完成唯一冻结检验，自动晋级0。proposal=debc0417-5626-54a5-b71d-fc7b65b74d34；run=e25bb750-6563-5a16-926c-97fd96200aa2；原始父头部SHA=d7d1c83aa666be01bc3a41957a4714c354ad860960eacd512717bfd9c56a1f4d。保存的是验收原始快照，不是完整可搬迁复算包或实际市场Alpha结论。
- 证据保留在artifacts/research-visual-flow-20260927/，文档更新guide/architecture/code-map和当前状态。宿主独立提交后普通fast-forward/push并核对远端SHA，不部署/重启；未改正式数据、采集、日常模型配置、服务、可见客户端或交易权限。

### 2026-09-27｜[CODE/AI/UI] Factory报告、导出与只读证据解读

- 从536ec56继续，复用原状态/父归档和工具链，不重建统计或候选库。新增agent/factory_report的有界只读报告及Markdown投影、alpha_factory_tools的get_alpha_factory_report；UI完整报告最多12候选，工具每页6、总输出限字节，后续页可用expected_digest锁定同一状态/父来源。接口不二次compact丢字段，不读原行情或执行统计。
- 主控复核加强：有界普通文件读取、严格JSON与现有checksum、manifest/prepared/source/job/decision一致性、返回前SHA复查；重复/非计划槽位拒绝、缺失槽位撤下建议、非有限数不静默变未知。成本是否请求与实际完成/p值/失败分列；Markdown按候选分节，保留版本、原始run IDs、失败/负值/限制，外部名称不生成HTML/图片链接。
- 新增evidence_review白名单与短系统说明，ChatRuntime显式evidence模式清除执行队列和实时数据入口，schema二次过滤防外层包装重加写工具。研究API旧功能保留，CLI --evidence-only与恢复写入/执行/锁定规格互斥；原生助手可切换到只读解读，审批/Grant/写finding恢复按钮禁用，改模式重确认发送许可。
- desktop/factory_report从真实来源生成文本/JSON，导出前重核digest且只创建新文件；不覆盖旧档、不是完整复现包。Factory窗口接报告/AI按钮和已晋级Watch跳转；AI仅获得ID/hash草稿，不自动请求模型或填入开发者数值结论。忙会话不覆盖，换工作空间/关闭后迟到响应不使用。
- 验收：主控31项目标回归后补数据版窗口覆盖，最终20模块146项PASS，0失败/错误/跳过；前后源码/测试/JSON/MJS指纹d2485a4250f0c059c1bc9840083629ddf91d486676beb578a217b99e19149ac3。子代理8项报告测试+9项旧Factory仅局部依据，未重复累加；主控新增9项报告边界、7项profile、8项桌面路径。首次profile测试误以无queue配置的研究模式应暴露submit，按既有条件提供未调用queue fixture后修复，不改真实授权校验。原失败与工具会话输入错误保留。
- 本提交先冻结代码供真实Pi只读解读验收；当前未把合成统计或mock UI当真实模型证据。未改正式DATA/采集/全局模型/服务/Runner或可见客户端，无新交易权限。

### 2026-09-27｜[CODE/AI/UI] 报告窗口真实Pi只读解读验收

- 在4723707冻结代码上，工程测试用5证券合成数据、两个固定候选建立一份Factory；它不是用户历史行情或自主Alpha发现。原生offscreen窗口读取报告、点击AI只读解读并经现有Pi模型配置发送，未mock Provider、未注入数值答案，没占用可见桌面。配置只写独立验收工作空间，原CORE文件SHA前后相同。
- 模型openai-codex/gpt-6-luna仅调用一次get_alpha_factory_report，expected_digest精确绑定734091171f78f491ee398eef607dddcda854b5f2e382accde94b109fadf177af；1调用/1结果，无工具错误、2候选全读，完成答复显示到窗口。父run=82c0b381-d62d-5cda-bc25-386cf9d9d3a1，proposal=c1bb1362-a87c-5e24-a4e9-82e96502c460。主控逐项对照answer.txt与report.json：负估计、统计unavailable、p/Holm空、无成本检验和非Alpha边界均未被改成通过。
- 只读解读前后研究文件和合成输入全SHA一致，UI未获取执行队列，没有新研究、finding、提案或观察池；回调正常排空，source_stable=true。记录在artifacts/factory-evidence-review-20260927/native-v1/acceptance.json；这是原生UI→真实模型→报告工具的工程验收，不是可见桌面布局或市场策略验证。
- 主项目已核SHA复制123份证据1,958,559字节，含局部与最终回归、测试脚本、报告与合成输入；transfer-index.json仅本机留存，不能当作另一套研究权威库。当前提交只更新验收文档，不改变146项测试与真实Pi验收覆盖的源码；宿主按仓库约定普通合入与push，不自动部署或重启。

### 2026-09-27｜[CODE/UI] Watch来源、精确快照和刷新工作流

- 从4d4cf1f在原隔离分支继续。WatchService增加本地inspect_snapshot，校验已发布历史成员关系和该快照自己的source tree，读后重核state/definition/snapshot；返回绑定视图hash，不持久化新报告或重算指标。WatchStore.set_active保持原锁，仅新增可选expected_state_digest防过期页面写覆盖，旧调用兼容。
- 原生观察池显式选择来源，创建/纳入前重读头部；去掉默认首项及全实验目录预读。非模态归档选择器保留异步生命周期，输出/数据根/epoch/dev/ino守卫，清空失效详情；blockSignals避免填充历史时重复触发读取。成熟窗口/序贯表格显示原值、null/负数/旧口径/样本不足，历史来源不借用latest的verified。
- 刷新进度核对Watch中精确proposal/job后复用ProposalProgressDialog；生成提案仍pending，人工批准走原ProposalDialog/队列/冻结。重复同步原幂等行为不变；打开来源前重核视图指纹。Agenda不再忽略可列出但内部快照损坏的Watch；显示扫描/返回上限，表格只提供原watch_id导航。
- 平台边界：新增get_factor_watch_snapshot模型工具的apply_text_edits被OpenAI拦截，未更换通道或工具重试。watch_tools.py原文件未改，evidence_review.py预改已逐字还原，UI没有未接通的AI按钮；现有最新Watch/Factory只读能力保留。此项未交付，不冒充完成。子代理在初版UI测试未完成时由宿主取消，确认terminal后独立修复与测试，不宣称子代理通过。
- 测试：首次核心9项通过；待办5项初跑1错误因健康夹具没有待办，改用明确损坏快照而非放松断言；UI原测试隔离错误和双重快照读取修复。最终15模块120项、120唯一ID全部PASS（0失败/错误/跳过），源/测试/计算资源前后hash=b07c80ba5581daab5a364bab493cc4d953e297932f33bdd48262623cc6ce5a55；覆盖原Watch、序贯、基准换版、进度、Factory/只读解读和审批冻结。不是全仓库测试。
- 独立offscreen原生验收：合成5证券，实际选择归档→创建Watch→提案/待批进度→明确批准→原队列1任务→同步增加1快照→再次同步0写入→精确历史回查。watch=5087aad0-00ac-421f-a934-61b8b5a9e7be，proposal=05835b4f-6632-4e28-8f4a-6a221ee11b2d，job=284e61c7-021c-414b-89fb-684275ad1c39，refresh run=8b8117ca-0bfc-46e4-b3b0-82bb0ca1eaf0。原输入/基准归档/旧快照不变，无模型调用或可见桌面动作。证据native-flow/acceptance.json；不是完整搬迁复算包或Alpha验证。
- 当前说明更新guide/architecture/code-map/status；全部证据保留artifacts/watch-workflow-20260927，宿主复核后独立commit、普通fast-forward/push并检查远端。正式DATA、采集、Runner/服务、日常模型、统计阈值与交易权限保持不变。

### 2026-09-27｜[CODE/UI] 研究待办的精确引用导航与身份修正

- 从20d7a329在原隔离分支继续。新增desktop/agenda_navigation的固定类型/规范UUID/精确因子参数合同，先按原服务只读核对来源，再由UI线程打开原Factory/记忆/因子证据/实验/DSL/增量包/提案页面。任务与已注册DSL显示精确只读记录。证据选项按原顺序去重，多引用不猜测；路径、名称和action文字不能决定执行函数。未注册类型和坏引用保留错误，不回退同名对象。
- 修复research_agenda把所有Factory推荐标为DSL的问题：普通注册因子保留factor_id/version/parameters，旧DSL只在原candidate_ids成员内标DSL；候选缺失/类型不明产生错误待办。增量证据包独立类型，旧agenda proposal仅在明确incremental待办种类下兼容转换。记忆扫描200条未完时用hypothesis_review_needed而非断言无finding，并输出memory_scan_limited；不新增研究或数据库。
- ResearchAgendaDialog增加具体引用选择与重读、选择代次/工作空间身份检查、格式异常释放忙状态；旧Watch快捷入口保持并加坏引用容错。DSL精确待注册项不匹配时取消选择、确认框不继承；新接入的DSL/增量/记忆窗口补关窗/换根保护。原生导航不批准、注册、提交/同步或改变待办状态，原用户明确确认动作保持可用。
- 验收：7项身份、8项原生目标、7项边界测试；最终连同旧模块共17模块115项、115唯一ID全部PASS，0失败/错误/跳过。代码/测试/JSON/MJS冻结指纹054e4d2595fbdb9976e4a5d44a47f912679c405973a433d58eb8cb781df9f8ce。原生测试用合成夹具与原服务核对精确目标、来源不变及未确认0任务，并回归旧显式注册/执行；没有真实模型或可见桌面操作，不是Alpha验证。
- 失败保留：首轮114项有DSL/增量旧数据版宿主的4个首页初始化超时，以及新增上下文检查对无data_root轻量宿主的2个兼容错误。前者按既有Factory测试隔离无关build_market_overview，后者恢复可选属性兼容，原审批/执行断言未放宽；修复期间源码变化，首轮明确不是冻结验收。创建文件的事务因Lexar不支持操作回滚，确认未创建后使用独占新建；一次读取预算低于工具下限在执行前被拒，修正参数后重读。
- 证据保存在artifacts/agenda-workflow-20260927/regression-v1及final-regression；原研究议程测试改用模块别名避免重复收集另一个TestCase。6项受保护统计/Factory/Watch/模型工具文件与基线逐字一致；不重试历史快照模型工具，不改正式DATA、采集、日常模型、Runner/服务、交易或部署。宿主独立提交、普通fast-forward/push并核对远端SHA；文档与代码一起交付。

### 2026-09-27｜[CODE/UI] 空研究工作空间的首个待审批研究

- 用户要求列当前步骤并继续下一步；从0d44a2b在原隔离分支补齐首个研究入口，不重建已有统计/数据系统。ExperimentDialog增加显式draft_only、返回配置副本、原生名称/ID因子选择；初始因子/问题/证券不继承最近研究。draft submit永不取得队列，未配置有效行情根时保留配置并说明条件。旧直接提交入口原行为保留并明确标注。
- ProposalDialog以构造时draft_spec和open_research_draft接收原生配置，先转入草稿而非立即保存；去掉原断开/重绑点击信号的临时适配。编辑已有草稿非模态保留配置，父文本/代次/路径/目录身份变化拒绝覆盖。原prepare、资格预检、保存pending、人工批准、实际字节冻结和队列全部复用，未改后端或模型权限。Factory缺基准按钮仅打开该表单，不自动更换原计划或选择新研究结果。
- 8项流程、8项边界和4项原提案定向测试通过；最终14模块17进程组124项/124唯一ID全部PASS，0失败/错误/跳过，前后源码/测试/计算资源hash=36bbc56ea9c66f50e49ad1c843a5ba92f602664f984400f75914005b2cbaf13a。包括严格资格不降级、执行成本配置往返、取消/换目录/旧表单覆盖、旧直接配置和Factory预检。不是全仓库测试。
- 独立原生offscreen流程：合成5证券，实际点击研究实验室→因子选择器→参数编辑器→草稿→保存pending→未勾选不执行→明确批准原队列1任务→归档选择器为Factory选基准/控制→只预检无新增任务。proposal=098ae9de-5ac4-4da0-a18a-72a830b59a02；job=25ca0cbf-caf9-43b7-b1f5-402ed5319789；run=2d79b7a1-0de1-4977-88f1-8c5f5ca75130。输入/源码SHA不变，回调排空，无模型或可见桌面；工程预设因子不冒充自主研究或Alpha证据。
- 首轮8项有1失败：无数据根时转交依赖路径的ProposalService，现改为留在原表单明确提示；没有降级Strict PIT、伪造目录或放宽批准。过程中的不支持grep结果模式、空插入参数及SHA冲突均未改变源码，修正同工具输入后重新验证；并行消息先因记录项目不一致失败，改用正确主项目会话后发出协作提示。
- 保留artifacts/first-research-20260927的定向、最终和原生验收证据。本轮main有另一会话retail_crowding以及status/changelog/code-map未提交改动，禁止覆盖/代提交；普通推送隔离分支并核对远端，能否合入main依据最终现场状态单独报告。不修改正式数据、采集、日常模型、服务/Runner、统计及交易权限，不重试历史快照AI工具。

### 2026-09-27｜[CODE/UI/ACCEPTANCE] 真实数据阻塞留痕与原生加载预检

- 用户同意继续安全集成和真实数据验收。20只确定性名字典序沪深样本、2023–2025 holdout与单任务预算事前固定，完整raw原件只复制不重写。a12f122上的真实Pi模型自行选择20日动量/5日标签、先存假设并预检，唯一提交被原Provider的空量校验拒绝；9次调用9结果、没有成功入队/归档/finding，授权在finally撤销。conversation=cb8f06b2-0acc-4e65-996c-8f8f4e6311f2。保留acceptance-run.json的accepted=false及模型明确失败的回答，不再次换范围追通过。
- 同源inspect_local_market_data确认sh.600012十行、sz.000007两行缺volume/amount，其余18只可加载。原因未确认、无停牌资格补造，没有静默填零、删行、重排时间轴或调用手工nullable研究脚本。字段与日期清单、原始副本SHA、原模型配置SHA完整保留，原Provider/审批/Grant/统计/受限历史Watch模型工具不改。
- 新增desktop/local_data_readiness.py及ExperimentDialog显式按钮，复用原本地工具返回逐证券loadable、行数、空字段计数、错误，1–20只与1d/5m范围按原合同执行。管理包不回退、超限不截取；无因子也可检查，但不因表单打开自动读取。结果逐项核证券/范围，关闭/数据根身份变化/编辑期间返回/坏格式/读取失败不留旧成功状态。没有第二数据库或模型工具。
- 11项新增GUI回归；最终13模块16组113项/113唯一ID全部PASS，0失败/错误/跳过。前后冻结hash=8f0a810a99172af9a1f16b4d375da6e2c725c7b00d98a85a3d7e697046e78a27。真实20只副本通过原生offscreen表单按钮显示18可加载、2阻塞、12行空值，0任务/提案/模型，文件SHA不变；这仅验收错误可视化，真实研究失败未被改判通过。一次新文件创建调用的recording_session_id拼写错误在执行前拒绝，修正后独占创建，未重复副作用。
- 现有主目录其他会话WIP保持：在隔离toy Git库验证只向索引应用入站commit差异、工作树保留三份纯追加文档后缀，普通fast-forward不包含对方代码或后缀。真实整合必须再次核HEAD/全文件hash/索引与分支目标树一致；无强推/reset/stash，不重启或部署。提交和主线发布回执记录在artifacts/real-research-acceptance-20260927。

### 2026-09-28｜[DATA/ACCEPTANCE] 保留原件的停牌占位价输入v3

- 从aaca0ed隔离继续，保留main中11项retail_crowding等WIP。对原固定20股2023–2025失败问题核对本地status.daily.baostock及带原始响应的retro capture。12空量额行全部有明确tradestatus=0且OHLC=同日preclose；完整14540行与原raw副本价格/量额完全一致，状态表逐日一致。原字节、来源日期、对账和全部原失败记录保留，不声称官方PIT。
- archived_daily_dataset新增format v3及显式normalize_baostock_suspension_marks_v3合同，来源raw/typed不改，仅标准化停牌价格置null；无状态、混合报价、与preclose矛盾、非零活动或缺前收皆拒绝。资源配置20只/1100日/22000行/44文件只在宿主显式v3中生效；原模型桥接10只/371日和字节限制不变，完整目标范围另做calendar逐日覆盖检查。
- 复用原深验/新目录发布、v2研究与成交状态、实际输入冻结；MQC生产加载器、统计、标签、Grant及模型工具无改动，CLI默认仍v1。原v2非空停牌源仍拒绝，历史输入不自动升级；本轮没有增加GUI菜单或自动采集/修复权限。
- 新增15项v3测试，12模块127唯一项最终PASS，0失败/错误/跳过，前后hash=1f4edd907dd598b079f1b8ed55e04dbd93d089ec791f5e9710a83af48e98686a。首次13项有1个错误消息断言不符，代码已正确拒绝超界文件，修正断言后全范围重跑。最初source workspace经旧artifacts重定向越界被拒，改用实际归档所在授权根；未关闭路径检查。JSON调用解析错误无副作用。
- 真实20股输入由正式CLI导出到独立artifacts新目录并深验，dataset_id=1919e7672c672083b8646e82c90023d3b2f753f6d1e0851c85c1f2156eb2fa62，14540行中12条停牌日期保留。原始数据、采集、模型配置和服务未修改。独立提交后才允许恢复原假设做一次真实研究，结果和提交/推送回执另记；不能把输入可加载当作研究或Alpha通过。
- 代码提交16ece762ace29bc808a5145aa7a27e6e97d395e7后，准备读取原历史工具参数与模型配置的调用被OpenAI平台拦截。未绕过、未重试同一读取、未启动真实模型或重新授权；本轮不宣称真实holdout已通过。已完成的源对账、v3输入深验及127项冻结回归保留。主线在并行期间又前进，安全整合需使用独立分支和明确文件范围，不覆盖或代提交仍在编辑的其他研究。
- 原fix分支b61a9a7已普通推送；第一次main整合在检查暂存区时发现另一会话正在stage，尚未执行git apply或写主目录即中止。对方随后提交79ca98b后，以该已提交树创建独立integrated分支，只应用本轮7文件变化，并保留对方完整文档追加条目。再次冻结回归12模块127唯一项全部PASS，0失败/错误/跳过，hash=9be3c123db6d9b6121211cf5aa4a9b5d0c444a3ab12796211a95791237b0cbc7；含Retail注册后的兼容环境，不是对其全部研究结果的审核。新旧验证均留痕，最终发布回执另存，未重试平台拦截读取。


### 2026-09-28｜[CODE/AI] Holdout日期层级说明与失败定位

- 54e3450上通过正式chat_cli恢复原会话cb8f06b2-0acc-4e65-996c-8f8f4e6311f2、原假设345bef4a-bbec-4ece-8d19-d92dceaedf9d与v3输入。宿主只提供原固定边界和一个任务槽，不读取/导出受限历史参数或凭据；模型由已配置CLI内部调用。6调用/6结果，preview因日期误放spec顶层失败，未提交研究，Grant撤销，原假设/输入/源码保持。
- 最小修复agent/proposal_tools.py的已有工具说明、workbench/jobs.py的未知字段错误，明确嵌套split和日期关系；不自动修正输入、不新增工具或权限、不放宽非法字段/日期顺序。新增test_holdout_tool_contract.py覆盖6项，包括真实headless runtime提供的schema、错误回执可修正、成功预检0任务0数据读取。
- 初轮88项有34个错误来自系统临时盘Errno 28，日志在artifacts/holdout-resume-20260928/regression。系统盘现场仅约284MiB；没有删除用户文件，后续测试限定TMPDIR到Lexar独立目录并重跑同一范围。另一次尝试读取不存在的agent/evidence.py返回not_found，无副作用，不作为证据来源。
- 未改变原20股、2023–2025、2023训练/2024验证/2025测试、20日动量与5日标签。修后模型执行及最终范围回归另记，原失败保留，不把CLI completed误判为研究成功。独立提交/普通push遵循主线并行保护，不重启/部署或改采集、日常模型配置。
- 最终同一源码在Lexar独立TMPDIR重跑10模块88唯一用例全PASS，0失败/错误/跳过，hash=401953b895aa124071587ae907a22f089764a0217103a8437c9876e537863487。日志regression-external-temp，不覆盖原系统盘失败日志，不把两轮重复相加；此时还没有真实holdout结果。
- git_commit_paths因Runner系统临时目录StorageFull在开始前失败，state_changed=false；未重试受限读取，改用原生Git在独立worktree精确暂存6文件并提交11b0940，原提交工具失败记录保留。没有删除系统文件、修改全局TMPDIR或代提交main并行工作。
- 冻结代码后的attempt2原生CLI（临时目录明确在Lexar）报Pi model not found: openai-codex/gpt-6-luna。仅对SDK源代码和公开目录API诊断，不导出凭据或原始配置；一次getModel目录复核恢复可见后进行最后一次attempt3，实际CLI仍同样失败。没有替代模型、安装/升级依赖或修改Pi配置。两次均0研究提交，finally撤销当次Grant；根因仍未确定，不把目录中偶尔可见当作连接验收通过。
- 本轮原20股、原假设及v3输入不变；全部本轮执行授权关闭，0研究任务/实验/finding。此提交只补故障和验收文档，最终交付按主线实际SHA核对，不虚称真实holdout通过。

### 2026-09-28｜[CODE/ACCEPTANCE] 原生Pi恢复、停牌回放空值修复

- 用户继续核心验收。精确SDK/模型的4组目录与离线环境诊断及正式PiProvider.probe通过；没有更新Pi、改账号或切换模型。上轮目录异常本次未复现，原因仍不确定。系统盘当时4.8GiB可用，本轮临时文件继续只放Lexar。
- 原会话cb8f06b2-0acc-4e65-996c-8f8f4e6311f2实际6次调用并提交唯一job=7de93d27-8cc9-5190-911f-c85139237212，holdout父0888caea-e8c5-42c7-ba8e-1503bb37f7a2及子64708a07-7694-491a-b921-42cf144915c4保留failed；generic replay的FVGZoneEngine.analyze比较None与价格时抛TypeError，原Grant已撤销。
- 修改zones/fvg.py与structure/breaks.py的缺失观察处理，不把停牌当0价或压缩时间：FVG三根需实际中间价格，停牌不更新已知区；swing保留已知水平但中断连续close比较，复牌首根不伪造跨越。旧有限值行为不变，无旧输入/状态库重写，动量/统计/标签/冻结与Grant未改。
- 新增test_replay_suspension.py，9项含合成3年holdout归档与复算；最终12模块107唯一用例全部PASS，0失败/错误/跳过，hash=92bab2e8ff8ce14b48d209bc4c271716e70f62d944904dc22eb3fb6b55685a70。读取回执时远程通道短暂断开，只重查原job，没有重复启动测试。两个猜测路径检索与grep不支持files_with_matches的错误仅为只读定位失败，实际改动和范围回归另有证据。
- 先提交冻结修复，再通过牛牛正式入口以新有限Grant执行一次原spec，失败job/归档按哈希保留，结果另记；不把开发者的合成回归当实际研究或Alpha。证据在artifacts/pi-runtime-diagnosis-20260928。

### 2026-09-28｜[CODE/AI] 已完成holdout的精确子归档导航

- 真Pi在6a9c9ee完成原20股三年计算，job=2edc4502-7cb7-5862-a77b-baf3eee918ae，parent=7b816f4e-b110-44b1-a9b5-8e23e49994da，三个child均completed且含回放。14调用14规范结果、无工具错误、Grant已撤销；未存finding，因为父摘要只给元信息，关联扫描对9.5MB子文件按原8MiB门槛报incomplete。计算参数完全一致但question描述被模型改写，严格spec等值验收false保留，不重跑来追字面通过。
- catalog.get_experiment加入periods只读导航投影：仅原name/phase/start/end/run_id/experiment_id，最多30条并显式总数/省略；结果过大时保留导航但不伪称完整指标，子来源需重新读取。工具说明指出父无metrics不表示无子结果。未新增工具、提升权限、扩大关联扫描预算或绕过逐字段证据验证。
- test_experiment_period_navigation六项覆盖大manifest、负数/null指标、明确截断、非法ID、超大metrics、原生Runtime接线；test_agent_catalog旧清单补入已存在的get_run_research_links，初轮两项失败留痕。18模块149唯一用例最终PASS，0失败/错误/跳过，hash=8d643108a0ab0865560ca7406d40b251afa39e6f525ad4e51de7108c8bd8329f。
- 正式API/EvidenceResolver已读出train/valid/test的/metrics/5/rank_ic与源SHA，文件未写、未启动研究。后续冻结代码后只用原生--recover-results核对并补存结论，实际验收另记；不把符号、收益或p值缺失当Alpha。

### 2026-09-28｜[ACCEPTANCE] 原生真实holdout结果整理通过

- 3fab48e上原生CLI --recover-results、原Pi/openai-codex/gpt-6-luna在无执行Grant时完成16调用16结果，4次get_experiment覆盖parent+3children，6次具体证据字段核验，1次record_finding及读回。保存原HID=345bef4a-bbec-4ece-8d19-d92dceaedf9d下finding=6c089916-4fe4-489a-b228-70c68abb2ed6，三子引用完整且source_integrity=verified/claim_verified=false；assessment=contradicted仅是模型草稿。
- parent=7b816f4e-b110-44b1-a9b5-8e23e49994da；train=41cce9b0-8a60-4e99-b633-f2c874ba8563，valid=a57eee9a-1e79-4cf8-8f26-3a0b7c1508c9，test=3fd4e7f9-bace-4881-8cfd-4f1070120e2b。/metrics/5/rank_ic为+0.0598250671/-0.0334618553/-0.0481389594，固定范围方向不一致；无统计p值核验或净收益证据，不能把草稿当Alpha结论。
- 全部旧/新研究JSON、任务、冻结文件和输入前后SHA不变，原假设不变、Grant保持撤销，结果整理无新研究。首次实际计算失败、修后question字符串漂移的严格验收false，以及旧工具清单测试失败均保留，恢复成功单独记native-recovery/acceptance.json，不改判历史失败。
- 当前只补验收文档，后续在最新main已提交基线上合并本轮9路径并冻结回归，不覆盖其他会话WIP；普通push与远端SHA由最终交付回执确认。真实数据/模型配置/采集/服务/权限保持。
- 最新集成基线8c1a891：git三方文本合并仅本轮9路径，没有写主目录；第二次18模块149唯一项全PASS，0失败/错误/跳过，hash=4109118c5f09882c925cccbfec856b054635de8423d56188e4cfae20bd3141ac，日志integrated-regression。真实模型验收核心3个源文件字节与集成版本相同，原失败证据不覆盖；发布时继续用精确HEAD/索引/工作区哈希保护其他会话变化。

### 2026-09-27｜[CODE/RESEARCH] Retail Crowding V1 冻结实现与首轮扩大验证

- 用户要求开始验证“散户趋同/拥挤后反转”相关因子。新增 RetailCrowdingPack：复用既有 BASE.MOMENTUM 的 MOM1/3/5/10/20，新增 RETAIL.VOLUME_SHOCK_20、RETAIL.AMOUNT_SHOCK_20 和等权 RETAIL.CROWDING_V1。所有滚动基准只看当前日前的20根，零方差/缺失输出null，不执行任意代码。
- 新增宿主研究入口 scripts/research/retail_crowding_v1.py，用 DATA registry 当前 qfq、listing universe、HoldoutRunner、TrialRegistry、Bootstrap/Permutation/Holm；不是牛牛自主研究、不会联网下载或交易。qfq真实空量使第一条生产Provider smoke按设计失败后，复用既有 normalize_research_frame research-only口径：保留空量行和时间轴、信号日屏蔽，价格/时间/复权继续fail-closed，不修改生产MQC校验。400股中86证券共847个空量/空额行按此处理。
- 冻结V1.0.0后，12股smoke2完成8因子/240槽；100股pilot暴露统计设计缺陷：999次Monte Carlo最小p=0.001，无法达到240项Holm首档0.0002083。原V1.0.0及结果保留，未把0个Holm拒绝解释成负证据。V1.0.1仅把permutation提高到9999并固化nullable口径；因子公式、方向、日期、期限和检验族不变，runner会检查Monte Carlo分辨率是否足以触达首档Holm。
- V1.0.1 四板块各100只确定性SHA样本（400只，symbols SHA 78ca7b57...b2ff5b5c）完成，240/240检验槽有p值，129项全族Holm拒绝。RC1最终test段1/3/5/10/20日Rank IC为 −0.0372/−0.0327/−0.0333/−0.0381/−0.0365，Holm p为0.024/0.024/0.0357/0.0357/0.0266；Q10−Q1均为负。MOM20、VolumeShock、AmountShock在多期限相当或更强，因此不宣称RC1独立Alpha或散户因果；下一步应做预先固定控制的样本外残差研究。
- 权威本机证据：artifacts/retail-crowding-v1.0.1-pilot400-20260927/，TrialRegistry 20a6947cc107d9be8a6e554109013ca083a6fe5a655b2c4f7fd09192e817b709，RC1 parent run 63e754f7-56b0-46de-b376-150d1db32186；详细报告见 docs/archive/testing/20260927-Retail-Crowding-V1验证.md。这些是回顾性gross预测统计，不是Strict PIT、成交回测或盈利认证。

### 2026-09-28｜[CODE] 给数据侧的 ETF 日内与盘中实时数据需求

- 新增 [2026-09-28 ETF 日内与盘中实时数据需求](../reference/data-requests/20260928-ETF日内与盘中实时数据需求.md)：主要 ETF 的分钟线（2019/2020 起）、IOPV/净值、买一卖一（历史或从现在起记录）、基础信息与费用口径；盘中实时情绪实测后的状态与延迟、ETF 和指数加入盘中记录器；指数分钟线补到 2019/2020；事件日历（交割日、调样日、节前后、月末季末）；带时间的公告与集合竞价历史。依据见[日内做T 策略研究 §19–§22](../archive/intraday/20260925-日内做T策略研究.md)。未改产品代码。

### 2026-09-28｜[CODE] 日内做T 第十七轮：日历效应与配对做T（研究，无产品代码改动）

- 日历效应（节前节后、月末月初、季末、股指期货交割日、指数调样前、星期几）与配对做T（按 5 分钟收益相关性每月配对，盘中差距 ≥1–3% 时卖领先买落后）在每年 500 只的 5 分钟线（2020–2026）上都没有三段都为正的规则；配对做T 12 组全部为负。记录见[日内做T 策略研究 §23](../archive/intraday/20260925-日内做T策略研究.md)。`breakout5m/lib5.py` 增加数据湖不可用时用样本等权代替大盘。未改产品代码。

### 2026-09-28｜[CODE] 日内做T 第十八轮：震荡时段分批抄底、反弹卖出（研究，无产品代码改动）

- 6 个买入时段 × 间隔 0.5–1.5% × 最多 1–4 次 × 反弹 0.3–1% 或收盘卖 × 大盘过滤，共 576 组（每年 500 只、2020–2026）：三段都为正 0 组；典型设置胜率 72–82% 但赔率 0.16–0.38，每份 −5 至 −34 bp，买满的日子每次约 −175 至 −450 bp。最好的 10:30–11:30 间隔 1.5% 拿到收盘 +18.4 / +6.5 / −1.1 bp。记录见[日内做T 策略研究 §24](../archive/intraday/20260925-日内做T策略研究.md)。未改产品代码。


- 最终代码在2026-09-28对同一400股重新完整执行；新输出 artifacts/retail-crowding-v1.0.1-pilot400-final-20260928/ 与前一400股运行的 symbols SHA、240项检验签名、129项Holm拒绝及RC1全部数值逐项一致，确认后补的“解析字节=记录SHA字节”完整性加强未改变研究结果。

### 2026-09-28｜[CODE] 日内做T 第十九轮：分批抄底大亏分析（研究，无产品代码改动）

- 典型分批抄底设置 17.9 万次：亏 3% 以上的 4.5% 交易决定了整体为负（去掉后平均 +18 bp）；63% 的大亏出在 10:30 后大盘又跌 1% 以上的日子（占 13% 的交易日），前 5% 的交易日占大亏 54%；进场前的各种特征都分不出来；盘中用大盘止损把大亏比例降到 1.4–2.5%，但平均仍为 −9 至 −17 bp。记录见[日内做T 策略研究 §25](../archive/intraday/20260925-日内做T策略研究.md)。未改产品代码。

### 2026-09-28｜[CODE] 日内做T 第二十轮：分批抄底加“大盘跌时不买”（研究，无产品代码改动）

- 四种盘中大盘过滤（比昨收低、近 30 分钟在跌、两者、比开盘低时不买）共 360 组，三段都为正 0 组；“近 30 分钟在跌不买”反而更差。事后知道大盘不大跌的上限为正（典型设置每份 +5 至 +8 bp，拿到收盘 +47 至 +81 bp），说明问题在于无法预判下午大盘。记录见[日内做T 策略研究 §26](../archive/intraday/20260925-日内做T策略研究.md)。未改产品代码。



### 2026-09-28｜[CODE/RESEARCH] Retail Crowding V1 固定控制残差增量验证

- 在查看任何残差结果前新增冻结规格 retail-crowding-v1.1-residual.json：候选RC1，控制固定为MOM20/VolumeShock20/AmountShock20，400股样本SHA沿用V1.0.1；≤2022拟合、2023–2026 held-out，1/3/5/10/20五项Pearson residual IC统一Holm，9999次/20日block permutation。
- 新增宿主入口 scripts/research/retail_crowding_residual_v1.py，先用同一Research Lab生成4个源因子完整观测，再调用既有 residual_alpha；源 experiment 必须同一 data snapshot/universe。第一次直接脚本执行因仓库根不在 scripts import path 而在读数据前失败，修正显式仓库根后执行；冻结规格未变。
- 最终样本外残差IC：+0.0145/+0.0048/−0.0010/−0.0080/−0.0087；Holm p=0.018/1/1/1/1。没有任何期限支持预登记负方向的显著增量，T+1显著反向。描述性训练/样本外方差解释约99.26%/90.76%。结论：V1价量拥挤关联可复现，但RC1独立增量Alpha不获支持，不继续通过调权追显著性。
- 首次成功结果 artifacts/retail-crowding-residual-v1-20260928/；加入source identity fail-closed与描述性诊断后最终重跑 artifacts/retail-crowding-residual-v1-final-20260928/，五项检验签名逐项一致。不是Strict PIT、因果散户证据、成交回测或盈利认证。

### 2026-09-28｜[CODE] 日内做T 第二十一轮：10:30 判断下午大盘的因子（研究，无产品代码改动）

- 24 个 10:30 可知的大盘因子里，7 年方向一致的有相对昨收涨跌、上涨家数比例、昨天 10:30 后走势（反向）、跌超 3% 比例、下跌成交量占比等；逐年滚动的合成模型预测与下午大盘相关 +0.13 至 +0.30，大跌判断 AUC 0.63–0.72。用来过滤分批抄底仍不稳定；用来“预测下午跌 ≥0.2% 就先卖后买”，2021–2026 共 184 天每笔约 +22 bp（t 2.7，6 年中 5 年为正，日级近似）。记录见[日内做T 策略研究 §27](../archive/intraday/20260925-日内做T策略研究.md)。未改产品代码。



### 2026-09-28｜[CODE/RESEARCH] Retail Microstructure V2 逐笔特征与覆盖门

- V1残差未显示独立增量后，不再调RC1权重。冻结 retail-microstructure-v2.json：TDX trades 仅按 personal-research 资格使用，volume只认 lots_provider，price×volume 明确不是人民币金额。
- 新增 data/retail_microstructure.py：方向记录只接受buy/sell+正价格+正量；BuyImbalance/VolumeImbalance独立于order_count可算。小单代理使用 volume/order_count 的股日20%分位，order_count不可用时小单字段null但不删除方向特征；neutral/status/零量保留质量计数。覆盖门按可算方向特征证券数，要求≥max(3000,当前范围最大feature symbols×90%)且至少120个合格日，未满足时 require_inference_ready 明确拒绝。
- 新增 scripts/research/retail_microstructure_v2.py，只生成coverage/feature parquet/manifest，固定 inference_performed=false；没有联网、没有写canonical lake、没有收益检验。初版小单阈值inner join会丢失无order_count股票，真实预览发现后拆成方向聚合+小单left join；BuyImbalance覆盖由5209提升到5553只，小单缺失344只保持null。
- canonical真实预览：14,043,754条、5日期；2026-09-17原始5562只/方向特征5553只，09-16为833只，其余3天为单股测试。最终只有1/120合格日，状态INSUFFICIENT_COVERAGE；输出 artifacts/retail-microstructure-v2-preview-final-20260928/ 共6389行，比例字段边界检查0异常。没有据此声称V2因子有效或无效。


### 2026-09-28｜[CODE/RESEARCH] Retail Trades Phase A 历史回补规划与scope窗口保护

- V2仅1/120合格日。核查现有三机TDX后确认：原plan覆盖1990-12-19..2026-09-17且Runner支持trades逐日向前，历史未增长是因为collection scope主动排除trades；Mac worker为STOPPED/USER_STOP。现有worker0 trade queue只有2026-09-15..17，canonical只有5个日期，所以等待或只解除现有seed都不足以形成120日。
- 新增scripts/research/retail_trades_backfill_plan.py，纯只读复用原交易日历、scheduler lifecycle和sha256三分片。真实dry-run：20/40/120日分别约11.13/22.22/66.42万symbol-day，页面请求约30.3/60.6/181.1万；三节点0.35秒限速理论下限约9.8/19.6/58.7小时。120日按最新活跃度估约15.5亿逐笔，源页约88.9GiB、compacted粗估180+GiB；Lexar当前约1.4TiB可用。
- 不修改scheduler policy，因为assignment与policy_id强绑定。扩展collection scope新增family_history_floors（仅trades，sh/sz/bj），与供应商retention floor分离；apply_collection_scope只恢复旧collection-scope skip且在新floor内的任务，ERROR与scheduler-policy skip不改，Runner历史递推同时遵守scope floor。旧scope缺该字段继续兼容。
- Phase A固定20日2026-08-21..09-17。新增retail_trades_phasea_scope.py只做scope迁移预览；Mac真实dry-run proposed scope保持K线和standalone opening_match排除、仅允许trades且floor=8/21，会恢复1882个旧scope trade seed、保留69个ProtocolError、STOP不变，policy/assignment ID不变。没有写真实scope、没有resume、没有网络请求。
- TDX scheduler/lake/distributed/V2/planner相关5模块80项全部PASS；详细规划docs/archive/testing/20260928-Retail-Trades-PhaseA-Plan.md。真正执行仍需三台worker分别核对并明确写入reviewed scope后再显式resume。


### 2026-09-28｜[CODE/RESEARCH] Retail Trades Phase A 跨worker scope一致性修正

- 发布Phase A后只读核对Windows节点：601在线，plan/policy/cluster与Mac一致，shard 2/3、1905证券、STOP存在，但仓库仍在旧提交92b46f8，且没有collection-scope.json；trades已有1814个PENDING和91个ERROR。HomePc WebCodex tunnel超过300秒未在线，未改走其他远控通道。
- 这暴露Phase-A preview原先“继承当前scope再移除trades”只对Mac安全：601无旧scope时会误放开K线与standalone opening_match。修正为proposed_phasea_scope显式固定排除bars_1m/bars_5m/bars_daily/opening_match，只允许trades并设置sh/sz/bj统一floor，不再继承worker旧scope。
- 新增纯函数回归验证无scope机器也生成完全相同语义；连同scheduler范围16项测试全部PASS。Mac真实dry-run再次核对：scope_id仍为e8a57a52b8e859e4164e04a16c1351ad088942b19b86a6c45dd427e0c9ecd41e，恢复1882个旧scope trade seed、69个ERROR保持、STOP保持、无写scope/队列/网络。
- 601所在卷约1.86TiB、空闲约1.52TiB，容量不是Phase A硬阻塞；但真正resume前必须先把三台worker代码同步到包含scope floor保护的版本，并等HomePc恢复后完成同样只读预检。详细补充已写入20260928-Retail-Trades-PhaseA-Plan.md。

### 2026-09-28｜[CODE] 日内做T 第二十二轮：按大跌风险过滤的分批抄底复核（研究，无产品代码改动）

- 192 组参数 × 直接按模型大跌概率过滤：概率 ≥0.15/0.20/0.25 不做时三段都为正 0 组；≥0.10（跳过约 55% 的日子）时 10:30–11:30 开始买、拿到收盘的一类每份 +15 至 +27 bp（t 2.2–2.5），同日 10:35 全买对照为 −7 bp。收益集中在 2024、2026 年，门槛敏感，暂不做成策略。记录见[日内做T 策略研究 §28](../archive/intraday/20260925-日内做T策略研究.md)。未改产品代码。

### 2026-09-28｜[CODE] 日内做T 第二十三轮：正式全市场情绪风险模型与 1 分钟成交核对（研究，无产品代码改动）

- 用 `market_intraday_breadth_5m` 重建 10:30 下午风险模型，逐年滚动相关 +0.19 至 +0.31。用于过滤分批抄底：按大跌概率门槛不成立（2024 年大亏），按“预测下午 ≥0 才做”六年为正（每份 +10 至 +35 bp，t≈1），与样本模型结论不一致，判断为不稳。1 分钟线核对 2026-05..09：与 5 分钟成交份数 98–99% 相同、收益相关 0.99。记录见[日内做T 策略研究 §29](../archive/intraday/20260925-日内做T策略研究.md)。未改产品代码。



### 2026-09-28｜[CODE/RESEARCH] Retail Trades Phase A guarded scope apply

- 在跨worker scope一致性修正后，增加 reviewed-scope apply 模式：必须持有 TDX writer lease，且 STOP 存在、无 RUNNING/STORED、current scope ID、proposed scope ID 与 trade queue snapshot 均与刚生成的 preview 完全一致；任何队列/配置变化都拒绝。
- apply 只写 reviewed collection scope、调用 apply_collection_scope 并写 retail-phasea-scope-receipt.json；明确不删除 STOP、不 resume/autoresume、不访问网络。receipt 记录 before/after queue snapshot、scope identity、实际变更数与安全状态。
- queue snapshot 现在覆盖 proposed scope 会修改的全部 family，非 trades 队列变化也会 fail-closed；新增对应回归后，scheduler/lake/distributed/V2/planner 完整回归共84项全部PASS。该能力只用于先把三台worker配置到同一Phase-A scope，HomePc未完成预检前仍不允许启动采集。


### 2026-09-28｜[CODE/RESEARCH] Retail Microstructure V2.0.2 三分片覆盖门与Phase A双机预配置

- 保留V2 0.1历史合同，新建retail-microstructure-v2.0.2.json。coverage现在要求canonical active plan、scheduler policy、coordinator cluster/assignments身份一致，并按上市/退市生命周期逐日计算每个shard expected symbols；总feature symbols需≥3000，且每个shard实际覆盖均需≥expected×90%，任一shard缺失即不合格。
- 真实canonical验证：2026-09-16实际520/136/177，对应门槛1694/1690/1632，三shard全部不合格；2026-09-17实际1877/1871/1805，对应门槛1694/1690/1633，三shard全部合格。当前仍1/120、INSUFFICIENT_COVERAGE；因此HomePc离线时Mac+601两shard即使总数很高也不会误触发推断。
- retail_microstructure_v2.py固定到V2 0.2.0规格并记录spec SHA；新增缺失分片回归后，TDX scheduler/lake/distributed/PhaseA/V2完整相关回归85项全部PASS。
- Phase A reviewed scope已在Mac shard0与601 shard2通过guarded apply写入同一scope ID e8a57a52b8e859e4164e04a16c1351ad088942b19b86a6c45dd427e0c9ecd41e；两台STOP保持、inflight=0、未resume、未联网。Mac仅恢复1882个旧scope trade seed；601仅把5313个bars PENDING按scope标记SKIPPED_POLICY，1814个trades PENDING保持。HomePc shard1仍离线、未写scope，因此Phase A仍禁止启动。


### 2026-09-28｜[CODE/RESEARCH] Retail Trades Phase A 改为 Mac-only 三逻辑分片

- 用户明确选择只用一台 MacBook。发现 Lexar 上已保留 worker-0/1/2 三个本地 TDX worker root，分别持有原 cluster 的 shard0/1/2 assignment（1951/1953/1905 symbols）；因此不重新bootstrap、不改cluster，把原三机物理部署改成Mac单机顺序运行三个逻辑worker，canonical merge与V2 0.2按-shard完整度合同保持不变。
- 启动前核到三份队列仍有大量auction PENDING，worker-0另有limit_ladder PENDING。Phase-A scope因此从“排除K线/standalone opening_match”收紧为严格trades-only：TDX FAMILIES中除trades外12类全部excluded，floor仍为2026-08-21，新scope ID=a4f26280051643665304d1a2f80ac630d1779227dcd5f0e4197d7928c4d1cc93。三个本地worker guarded apply额外跳过1880/1864/1812行非-trades PENDING；STOP保持、inflight=0，最终PENDING只剩trades 1882/1877/1813。
- worker-1/2 Phase-A preview最初在SQLite大ORDER BY上报unable to open database file；直接rw打开数据库正常，定位为外置卷上的SQLite临时排序文件依赖。preview改为SQLite只过滤、Python按job_id稳定排序后，worker-1/2真实preview通过；snapshot语义不变。
- 新增scripts/research/retail_trades_mac_serial.py：默认dry-run；只有--execute与--personal-research-only同时存在才联网。preflight要求三worker共享plan/policy/cluster/scope且完整覆盖0/1/2，STOP存在、无AUTO_HALT/inflight、无非-trades PENDING。单shard批次在writer lease内临时移除STOP，并在finally中无条件恢复；若Runner HALTED则不继续后续shard。
- 真实Mac-only dry-run通过；新增正常结束/异常两类STOP恢复测试。focused Phase-A/scheduler 21项全部PASS，TDX scheduler/lake/distributed/V2/PhaseA完整相关回归87项全部PASS。此提交前尚未启动新的TDX网络采集；下一步仅做0→1→2的小流量smoke，验证真实网络、分页、落盘与STOP恢复后再扩大。

### 2026-09-28｜[CODE/RESEARCH] 抄底自主研究首批假设与条件事件对照

- 用户同意按日线抄底自主研究V1开始。主线8d2c761、隔离feat/dip-factor-research-v1-20260928；managed worktree根不可用且无副作用后复用原空闲隔离worktree，不影响main另两份WIP或逐笔采集。原生牛牛Pi/openai-codex/gpt-6-luna在无执行Grant时23调用/23结果读取旧结论、输入包和实际因子定义，登记3条假设；3次INVALID_FACTOR保留。助手最终选择1基准+1过滤候选，排除一条未显式包含最终基准的早期草稿，未看新结果后择优。
- 冻结规格docs/reference/dip-factor-research-v1.json：baseline=0d0cd4a1-4bff-41d5-86f9-7e566d6c26c2，candidate=a983d337-2ed1-40b6-89dd-d26050b20235；先前已见20股2023–2025/v3/raw/research_only，主要5日、辅助3/10，两个holdout任务，3阶段×3期限全部保留。仅工程/描述性探索，独立验证/成本回测未完成，不扩张为12条盈利候选。
- 新增agent/conditional_events.py并接入原candidate_review/compare_factor_candidates；只读已有完整归档与观测。布尔候选仅在共同baseline=1内比较，非嵌套拒绝伪装过滤，missing不当0；相同日期等权收益及MAE差、无筛中日期、原始事件数/成熟数、最差ceil(5%×n)事件尾部指标分层。MAE来源矛盾/正值/非有限拒绝，缺字段则不可用；既有数值IC比较不变，没有新模型工具、数据库、研究队列或交易权限。
- 初轮24项条件/候选测试PASS；完整范围回归另记。新增17项覆盖日期权重、配对缺失、无触发/无对照、尾部计数、真实归档/API、原文件不变及冻结规格完整性。代码先提交冻结再进行原生实际探索；结果与失败证据放artifacts/dip-factor-research-v1-20260928。不改统计引擎、标签、审批、Grant、采集或日常模型配置。
- 最终13模块127唯一用例全部PASS，0失败/错误/跳过，前后源码/测试/协议JSON指纹7456646d35a0cdbd0cca8e9dbb5e1fb0a31bbcc91dd4f4e346d5539dc5f40bb5。首次diff检查仅发现两份追加文档末尾空行，修正文档；新managed根不可用、两个猜测源码路径不存在、一次读取预算低于schema下限均为无副作用工具失败，未当作业务成功。

### 2026-09-28｜[CODE/ACCEPTANCE] 抄底首批计算通过与原生比较工具漏接

- e5aaf0e上实际Pi首轮7调用仅preview，候选symbols最后两项误写sh.000012/sh.000014而非冻结sz代码；模型报告失误且未提交，Grant撤销。没有收益结果或任务、未改冻结方案，宿主只允许纠正该抄写后继续原两任务：16次调用/16结果无错误，baseline parent=a406d749-9f3c-4d0b-828c-716bfd1adabc、candidate parent=9b3990d6-5f89-40e6-af49-52bafb4c8cbc及6子全部完成。规范化spec和question完全匹配，原数据/旧研究指纹不变。
- 无执行授权的首轮结果整理虽10调用均成功但未比较/写finding；原生ChatRuntime的PeerReview链不继承MarketDataResearchAPI，确实缺compare_factor_candidates。此次不注入测试工具、不换外部脚本代跑，而是把旧工具同名/同schema迁到共享catalog ReadOnlyResearchAPI，旧MarketData通过原继承委托继续工作且只出现一次。纯只读、无新增模型执行权限；受限everyday/evidence白名单保持不变。
- compare返回严格有界完整摘要，不通过compact默默删条件比较字段；原有限文件/观测量与SHA核对不变，Polars读取异常转为明确归档错误。新增3项覆盖真实ChatRuntime派发、无queue、唯一schema、受限profile和非法路径/额外执行字段拒绝。后续仅核对原2任务结果，不重新提交；原失败回执不改判。
- 最终14模块137唯一用例全部PASS，0失败/错误/跳过，源码/测试/协议前后hash=9bd6ee32fbf436f4b11ee1b3ff565a955da77860e52617e073e5ab798a324b61；验证包括原ChatRuntime派发和受限profile未扩大。与前127项不重复累加；native-review-routed将只调用既有结果读取、比较和结论草稿存储。

### 2026-09-28｜[ACCEPTANCE] 抄底首批探索、条件风险比较与结论落库

- de8e8a3上9项（3阶段×3期限）实际只读比较全部取得，原始回执保存在native-review-fresh/all-comparisons.json。5日日期等权收益差（candidate−baseline）2023/2024/2025为+0.17724084/-0.37505092/-0.46868690个百分点，配对MAE差+0.04804745/-0.14783537/-0.35605000个百分点；3/10日也仅2023正、后两年负。描述性未支持稳定改善，绝不据此宣布统计显著、独立Alpha或真实成交盈利。
- 长会话与新会话的全9项+引用均达到有限上下文上限而partial，未扩大预算/执行权限。只读编号抄错均拒绝且保留（routed和fresh各一次）；其中routed的宿主验收call_id关联又发生KeyError，原失败receipt保持，另从同轮原生事件日志保存comparison-audit.json，不倒改验收。
- 分步结论会话65ea176f-7bb5-42d6-8327-311a9989fa41在无Grant下用12工具调用再次核验三个主要5日比较和6条原始triggered指标，保存原候选假设下finding=b1d279e7-ff9d-49c2-92cb-ab069a5a163e（inconclusive）。模型读回接口省略过大正文，但含精确ID与证据引用；宿主完整ResearchMemory.get核验来源verified、claim_verified=false，不称模型看过完整正文。重复只读数值核对允许1e-12相对/1e-14绝对浮点误差，ID/计数/来源指纹必须精确；不存在改样本/重算因子。
- native-conclusion/acceptance.json通过：2原研究任务/8实验归档、冻结输入/假设/此前九项证据字节保持，Grant关闭，无新研究/自动入池/订单。仅完成第一个原生候选的已见数据探索，正式未见覆盖、统计检验族与成本评价仍待另定，失败和限制保留。提交/主线整合/推送与证据复制以最终delivery回执为准。


### 2026-09-28｜[CODE/RESEARCH] Retail Phase A Mac-only 首轮真实 smoke 的 eltdx runtime 修复

- Mac-only 0→1→2 三逻辑shard首轮真实smoke各给200个请求预算；三个worker的STOP均由serial runner在批次结束后恢复，AUTO_HALT未触发。600个请求均未形成有效网络页，错误统一为 PackageNotFoundError: No package metadata was found for eltdx；原有 ProtocolError: invalid historical ticks payload 继续保留，未被归并或覆盖。该轮证明问题在Mac主.venv没有挂载数据根中已经独立验证的eltdx运行时，而不是TDX数据或分片合同本身。
- 数据根已有隔离 eltdx==3.2.2：automation/tdx/runtime-3.2.2 与 runtime-manifest.json。新增 verified_eltdx_runtime：执行前校验manifest身份、personal-research-only边界、固定wheel SHA及211个文件逐个SHA，确认所需metadata/native文件存在后才把该runtime加入本进程 sys.path；不把eltdx写入项目默认依赖。
- 新增 repair_local_runtime_errors，只把error字段精确等于上述PackageNotFoundError的trades任务恢复为PENDING，并写审计表；ProtocolError等真实数据/协议错误保持ERROR。新增CLI --repair-local-runtime-errors --personal-research-only，默认仍不联网。
- 新增runtime manifest激活与“只修本地runtime错误、不碰ProtocolError”两项测试。focused测试23项全部PASS；TDX scheduler/lake/distributed/PhaseA/V2完整相关回归89项全部PASS。真实runtime manifest当前校验211文件通过。修复提交后将先做exact repair，再重跑小流量smoke；未验证成功网络页前不扩大Phase A。

### 2026-09-28｜[CODE/AI] 抄底第二轮的Pi缓存与大记忆读取

- 新轮原生登记前宿主分页错误（200>20）已修正为实际游标；随后正式模型入口0工具即model-not-found。两个有界SDK诊断相同模型均出现Availability refresh/ENOSPC，系统盘约311MiB；只保留非敏感分类，更详细错误追读被平台拦截后未绕过。
- pi_runtime_cache.mjs从SDK公开agent目录只复制models-store.json至本次TemporaryDirectory，16MiB限额、文件身份/读前后变更核对、非符号链接、独占写；SDK使用临时modelsStorePath，全球models/auth配置位置保持，不复制凭据、不下载目录、不切换模型。失败只输出固定分类，不泄露SDK配置错误原文。真实同模型probe成功，catalog副本10245字节，尚不等于研究调用成功。
- memory_projection.py只处理超预算结果展示，保留完整正文、原状态、标记partial及省略字段SHA，删除重复context/大型value/parameters而不改写权威记忆。仍超预算沿用旧省略提示。新增测试覆盖Node真实进程/临时目录清理/不改原目录、旧SDK/异常边界及模型记忆完整文本/状态/预算。
- 初轮39测试38通过1失败：Lexar暴露owner执行位0700而不是0600。测试改查owner读写与group/other无权限的实际安全边界，不修改文件访问权限。回归及真实规划单独追加，不清除原失败证据。
- 修后13模块128唯一测试全部PASS，0失败/错误/跳过；src/tests/.mjs/JSON前后hash=a71a1a66ffd16bb6c22c54b0459efeb44ffc88367cd43e5e3cf36ede7eacc01d。额外核对上轮真实finding：正文逐字段一致、响应10559字符、source_integrity=verified、原记忆库SHA不变；不声称完整上下文已返回。pyproject的package-data显式加入新的mjs依赖，避免源码运行正常而打包遗漏。

### 2026-09-28｜[RESEARCH] 抄底R2两条不同机制的原生假设冻结

- c613285修复后原模型已实际连接；首次7调用因漏抄基准首段UUID而停止、0假设。原输入本来正确，宿主从旧冻结规格抽取准确ID后允许纠正，不换数据/机制。新规划6调用全部成功，原研究及输入SHA不变、Grant关闭。
- 模型自己登记收盘位置<0.3（7950e7b3-e20d-4dbd-892b-0b0ca7102ae4）和20日收益波动率<0.03（1f77d7e5-8013-41f9-9519-704e30fdb16a），完整嵌套原momentum<-0.1与efficiency<0基准。新原生假设不含上轮efficiency>-0.5过滤。波动率阈值只是低水平，不足以认证动态收敛。
- docs/reference/dip-factor-research-v1-round2.json在新计算前冻结：3研究、9分期叶子、18候选/阶段/期限对照，digest=6121f3c837774e368c272431b665439313c8f2fd054ad3061b90c31aeeb9df18。基准仅因运行身份变化重算，不因收益调参；仍已见20股/14540行/12停牌/raw探索，无盲测或p值。真实计算与结果整理另行记录，未把提出假设当Alpha。

### 2026-09-28｜[ACCEPTANCE] 抄底R2两种机制结果留存完成

- 首执行6调用误复用旧R1结果，0任务。已核manifest_runtime_compatible=False（computation code_hash差异）后，仅澄清R2身份，未改固定spec。修正过程保留前receipt，3个后续原生对话各6调用完成基准+2候选，每项prepare spec包括question完全一致；3任务/9子研究完成，旧原始研究与数据字节保持，有限Grant已撤销。parent依次2c28f881-c5da-45ef-9155-d11ed8755025、fd9d25f3-359a-4500-b418-3bc80f804109、102ab387-7a19-446e-a9ad-26bbfbce9c9c。
- 4个无执行队列对话按candidate1 aux/primary、candidate2 aux/primary顺序6/13/6/13次工具调用，全部18个比较槽位实际读取，0工具错误；两个finding原生保存且四项正文全文读回相符，修复了上轮只见ID/引用但正文全省略的使用障碍。原库仍为权威，投影complete_record=false，既有Integrity与claim_verified边界不变。
- 主要5日条件收益差（百分点）收盘位置−0.17906254/−0.09261220/+0.25583507，低波动−0.03494599/+0.15254191/−0.00560191；对应MAE差−0.04146224/−0.22234621/+0.19357989及+0.00090042/+0.41652122/+0.22401808。全部3/10辅助结果保留，未依据表现改机制/阈值/样本。无p值/成本/独立盲测；低波动风险差异不能等同独立Alpha。
- finding 7ff8c4c6-e3e7-4f84-8f08-d87c860391d8与46b23027-b67e-45ca-931f-b1d13b3f5690均为inconclusive模型草稿、来源verified但claim_verified=false。所有结果整理前后研究/输入/源码SHA不变、Grant关闭、无自动入池/实盘。证据artifacts/dip-factor-round2-20260928，主线合入与最终128项范围回归另外核对，不把并行WIP列入本任务验收。
- 独立集成到main已提交003cf1bd的12路径，无源码冲突；changelog保留最新上游全文并追加本任务尾部。完整重跑13模块128唯一测试全部PASS，0失败/错误/跳过，前后hash=bc891a8f295536561e6ef340c91abc5a9c7d1e88b1adb6cb70f54264cfa65b66；不与前128累加。main未提交采集说明仍须按SHA/三路合并保护，不代提交；普通推送和最终一致性另有delivery receipt。


### 2026-09-28｜[CODE/RESEARCH] Retail Phase A 恢复已退役的分页前置页

- eltdx runtime 修复后，三逻辑shard各20次真实请求均 network_errors=0，并产生新的SAVED/EMPTY；STOP均自动恢复。shard0另出现1条 ValueError: TDX page bytes not found，定位为 sh.688786 / 2026-09-16 / offset=1800：其精确前一页offset=0仍是SAVED且worker/canonical publication完全一致，但worker本地page目录已被压缩/退役。
- canonical 对该前页保留完整page archive：source_id、1800行、raw/parquet/manifest三份SHA及原始字节都存在。因此新增 repair_missing_preceding_archives：仅处理精确 missing-page ERROR；要求worker assignment属于同一canonical coordinator，worker SAVED job/publication、canonical job/publication、canonical archive与原始response job_id/source_id/row count全部一致。
- 修复不重新下载前页、不伪造checkpoint；它把canonical已验证的原始page archive字节复制到worker自己的page archive，随后重新调用原 page_source.verify，再把当前失败job精确恢复为PENDING并写 retail_phasea_archive_restore_audit。任何身份/hash/游标冲突均fail-closed，ProtocolError等其他错误不处理。
- 新增合成端到端测试：canonical压缩页、worker删除同一页本地目录、当前分页任务制造精确缺页ERROR；修复后worker从archive读取同一manifest且当前job回PENDING。focused测试24项、TDX scheduler/lake/distributed/PhaseA/V2完整相关回归90项全部PASS。真实数据只会在该修复提交发布后执行。

### 2026-09-28｜[DATA/ACCEPTANCE] Retail Mac单机1500页采集、主库合并与归档闭合

- 延续已启动的Mac-only有界任务，不重复开采集器。95d0422上的三个本地逻辑worker各完成500次trades请求，新增426881/283618/305992行，共1016491条。各组network_errors=0，旧236条ProtocolError逐字段保持，全部STOP恢复、无inflight；Windows、K线和交易权限未使用。
- 精确缺页修复已真实通过：sh.688786/2026-09-16原offset0的1800行仍不变，offset1800保存427行，offset2227为EMPTY。原始canonical页、worker恢复页与分页前驱匹配，没有通过清空或跳过页让任务成功。
- 原bundle/MERGED/ACK流程已接收本批1500个trades source；后续compaction实际归档1500页/1016491行。独立只读验收再次检查全部metadata、ACK/sequence、4500个raw/Parquet/manifest字节哈希、manifest checksum及行数。canonical从14517661增至15534152行，与新增精确对账，compacted查询一致。
- 9月16日方向特征覆盖增至1768只（分组777/478/513），仍不足各组门槛；9月17日5553只仍为唯一合格日，现有V2门保持1/120、INSUFFICIENT_COVERAGE。20日Phase A尚未完成，未做收益推断。分页完整度另列，不将部分数据presence替代完整股票日或PIT资格。
- 证据artifacts/retail-phasea-mac-acceptance-20260928/acceptance.json，SHA256=4697261f06900b08dff218730ef65c6950d0d62359e7fc104d7d9b123bc92e37；当前状态和既有Phase A阶段记录已同步。本轮只提交验收文档，采集源码不变；保留其他会话ETF/日内说明，恢复本任务历史条目的正常换行与已提交正文，避免索引式提交遗留工作树回退。

### 2026-09-28｜[CODE/RESEARCH] 新增100股抄底固定复验与已发布日线研究视图

- 从main 9c9209b干净隔离分支启动，保留主目录两份并行文档。仅读DATA交接指定的注册表、qfq coverage与2026-09-23快照，固定字符串种子SHA256排序，每个沪主/深主/创业/科创代码层25股，排除旧20股；名单在目标行情值检查前冻结，不看收益后换股。保留存续/覆盖选择偏差，不认证新盲测。
- 100股72700行日期齐全；9股38条空量额由已交付逐日状态明确为停牌。新增data/published_daily_research.py（host CLI preview/export/inspect和Provider），只复制已发布qfq、status、calendar、coverage字节，按状态屏蔽研究OHLC且保留原session/量额空值/ST。没有原始preclose字段，故新contract禁止账户估值/执行，不借用旧valuation合同或填零。validation仅新增显式研究型合同，OpenExecutionBacktester与VnpyOpenBacktester在实际入口拒绝新合同，旧合同/vendor_previous_close规则保留。
- 输入包202个来源文件18423190字节，id=998103567009960d44147a05585563c3db32e85272dead13b98072a45f23b10d；manifest/逐文件SHA/每次读回重建规范化与预算/路径/缺失/重复/状态冲突/未完成导出均有检查，不回退raw或旧数据，不写DATA。批准后继续使用原ApprovalInputFreeze，来源离线测试通过。
- 原3候选参数与方向全部保留、同一基准、主要5日/辅助3与10日，100股qfq独立比较不与旧20股raw混合。docs/reference/dip-factor-expansion100-v1.json冻结4研究/12子/27比较，digest=adfcf0e4c0ba8d2175fdc326daec9599ae8239879d4ee25c550490945ff8648e。没有成本/统计显著性/自动入池权限。研究仍由牛牛原生模型提交并读取，不由宿主代算。
- 16模块146唯一测试PASS，0失败/错误/跳过；冻结源/测试/JSON指纹4b92e1d126693a737e7e76a89010983766456c5ac0ab79f9ea29659360bcad2d。早期诊断把日期字符串当Polars列名以及压缩预算测试缺BytesIO参数均已修正，失败工具日志保留。原生结果待后续记录；当前提交冻结代码供实际验证。

### 2026-09-28｜[CODE/RESEARCH] 扩样固定配置引用防止模型漏抄

- 用户继续后恢复已提交ed2c5d5与未完成验收：baseline和directional_efficiency完成，close_location完成但漏sh.605339（99股），low_volatility尚未执行。保留execution-complete.json的false及close-location-spec-audit.json，不缩小基准、改原实验或把偏差任务补写成100股。
- grant_fixed_specs.py对宿主可选1–20项目录限制名称/总体大小/原scope/规范spec，目录进入原plan摘要并在授权时重新构造校验。get_research_session_grant返回有界编号/证券数/问题/配置hash；原preview_experiment、submit_granted_experiment支持单字段grant_spec引用，不新增工具名或任意路径读取。直接spec同样受固定集合限制，缺证券/不同参数/日期/问题拒绝。固定请求ID由grant+完整规范spec生成，跨会话重试返回原任务，失败消耗不退且不能再执行；原v1与共享队列/ApprovalInputFreeze不变。
- Host CLI增加--fixed-specs-file，仅preview读取，不自行authorize；只读/日常profile、无queue模式不获得执行能力。11项新增测试与旧12项Grant共23项通过，覆盖完整原配置、无预览副作用、覆盖字段/路径/漏股票拒绝、跨请求幂等、失败不重跑、时效/撤销/代码变更和原生Chat日志。不是正式100股收益验收。
- 探索机制和100股qfq冻结protocol不变。修复改变保守runtime，因此新身份下复核4角色，保留所有先前任务和偏差，不是收益导向重试；最终范围回归、原生计算/27比较/结论与主线整合分别记录。
- 正式提交前完整回归19模块175唯一用例PASS，0失败/错误/跳过，测试首尾代码/JSON/pyproject指纹11d6ca3e187903a7662e0f8ce0e2386e776f30a945dc649a74c060e9db5c062e，来源fixed-regression-v1/summary.json；不与23项局部或历史146项重复累加。文档检查132文件812本地链接0错误。

### 2026-09-28｜[ACCEPTANCE] 固定100股三候选的原生计算、27比较与结论

- 冻结代码0b37bf5，原Pi/openai-codex/gpt-6-luna在4个有限会话通过grant_spec引用提交原配置，不由宿主脚本代算。新4任务/12分年子归档完成，spec原JSON及规范身份100%匹配；28调用有2次只读get_job UUID错误，原日志保留。原先ed2c5d5的2准确任务+1遗漏sh.605339的99股任务亦原样保留，不用偏差结果、不写回或改旧false验收。新计算因保守runtime变化而重做同一组，并非换参数追结果。
- 新parent依次baseline=20762020-f922-421f-89d7-ce40e8170a1b、directional_efficiency=24fbdcea-7f92-419c-97ea-3e941c6d1a2f、close_location=73fb5572-ace1-4218-83a1-fe510a0c0600、low_volatility=d1034c2c-f432-4261-b322-d7b90222458a。执行后Grant撤销；原输入、旧任务/归档/冻结包、源码SHA不变。
- 六个结果会话以每候选辅助6项、主要3项+6原字段引用+finding存取顺序完成；57次工具调用全成功，27独立槽位不遗漏。三个finding均inconclusive且原生正文读回一致：b44de05e-45e2-49e1-8336-34b7f7031a9a、8195fcaa-adc7-4191-8ec0-4d690d762c13、9577ceae-3592-4b6e-b0c5-312735fc76eb。source_integrity=verified仅指来源一致，claim_verified仍false；结果整理没有新实验或授权。
- 5日日期等权差（百分点）方向效率+0.07828470/−0.05771322/+0.02270410，收盘位置−0.00137252/−0.01051548/−0.02538807，低波动−0.01850967/+0.31764084/−0.07642662；低波动MAE差+0.10127814/+0.64587646/+0.52356475，尾部效果仍混合。27原始比较与来源hash保存在results-fixed-projection.json，不把事件等权均值当日期配对收益、不将MAE当止损、不认证盲测/PIT/成本净收益或盈利。
- 此次只补结果文档；新100股票名单、已有三机制阈值与protocol保持不变，未碰采集或模型配置。最终main同步、测试指纹和证据复制另留delivery-final.json；不把并行WIP算本轮交付。

### 2026-09-28｜[CODE/RESEARCH] 低波动风险共同样本与非重叠诊断

- 原生规划4工具（原finding+三阶段5日比较）提出一致样本与非重叠两个诊断，模型原答复保存于artifacts/dip-risk-audit-20260928/plan/answer.md。未创建研究或授权、未提供后续诊断数值。原公式/阈值/100股/年份固定，诊断协议9cbd32e83676009e513522fedaf390af6b472d7312e6c72d9a490de19985e202在读取新面板结果前保存；只属已见结果后续敏感性。
- candidate_review抽取原公共来源读取函数，旧compare输出保持；新增candidate_risk.py和正式catalog工具audit_factor_risk，只读已归档observations、严格相同键/MAE/标签及来源树前后核验。双面板同时返回，不增加模型任意过滤参数、执行/行情/路径权限，不要求旧归档匹配当前计算器而重跑。
- 非重叠在各证券各阶段依基准首次信号+严格晚于保存的label_end调度，先于候选/未来收益/MAE的可用性检查。未知候选/缺失结果照样占原窗口，不替换未来赢家。两组在相同风险完整日期配对，尾部仍按事件而均值按日期，两者不能混合认证。输出有界、源树/代码/报告hash留证，结果不构成统计/因果/净收益结论。
- 新增15项用例覆盖未知与缺失不替换、排除截止同日信号、共同完整样本、互斥对照、空结果、固定尾部、非法值/键/端点、来源变化和真实Chat派发；合并旧候选/条件比较共43项PASS。完整回归和原生3阶段读回、结论保存待后续记录。
- 冻结后13模块133唯一测试全部PASS，0失败/错误/跳过，src/tests/参考JSON前后hash=8372ce8b66ad9599c72859e88d7491102614cb59df635db917adfa3a863645ca。旧43项不重复累加。文档检查132文件818本地链接0错误；代码已复核，下一步仅原生模型读取旧归档与保存新诊断草稿，无新因子任务。

### 2026-09-28｜[ACCEPTANCE] 低波动风险敏感性及单位修订

- 3f0cb0e代码上原生Pi读取旧100股qfq来源，13次工具全部成功，三年两个固定面板均返回，原MAE六字段重新核验，保存并读回首稿c529a99b-29cb-4065-be46-7563561014e0。source/input/hypothesis/研究文件SHA保持，无执行Grant和新增因子任务；新描述性摘要只读observations，不受无关代码变化驱使重跑归档。
- 互斥组共同完整日期MAE差（百分点）：全部信号+0.77245/+1.24856/+1.28951，非重叠+0.53382/+1.34168/+1.86095。非重叠最差5%事件MAE差+0.74277/−4.76207/+3.86753，收益差−0.18881/+0.47065/−0.16928。两组共同日期149/179/193与76/103/91；未配对事件条数442/262/97与267/276/173，不是日期数。完整数值与report_digest在audits.json及results-summary.json。
- 宿主语义复核发现原模型首稿将events_without_opposite_group_date误译成日期，未改代码或统计让文稿过关。原生追加修订6调用，三审计report_digest完全相同、原六引用一致，supersedes链保留旧文；新稿06827cc3-7b03-480d-98c8-0dec51daf61d正式读回。分类inconclusive/来源verified但claim_verified=false。修订回执与原稿并存，不虚称首次完整语义验收正确。
- 本轮包括4规划+13诊断+6文字修订的23次原生调用，工具错误0但保留上述模型解释错误。未认证独立Alpha、因果风险价值、PIT、成本或可成交止损，不创建观察池或真实交易。最终仅文档收尾，源码与133项冻结回归保持一致；main安全合入、远端SHA和证据复制另核对。

### 2026-09-28｜[CODE/RESEARCH] 用户百万元策略模拟的显式虚拟单位模式

- 用户要求100万元本金完整抄底策略和模拟，原生Pi在未看新账户结果前读取合同/旧负结果/实际模板定义，9次工具成功，提出两个信号草稿；首稿缺少明确换手及支持的排序/持有说明，需要事前转成完整配置，不虚称已经回测。
- 不给原published_qfq_status_research_only_v1赋予raw账户估值资格：新增ExecutionConfig.price_mode=virtual_qfq，原research/account/vnpy仍拒绝该输入。独立虚拟消费者要求明确首价、保留停牌日期/OHLC空值，最近已观察收盘估值，不伪造vendor_previous_close；T+1、ST新买阻断、固定模拟板块限价和上一完整bar量/factor的虚拟容量，禁止real规则/公司行动混用。归档和模型合同明确simulation_contract；本次不是实际原始股数、券商账户或市场规则认证。
- 原ProposalService/ApprovalInputFreeze/JobQueue仍为宿主审批执行，Research Session Grant/模型权限不扩大。保留初次测试将filled_at误写at的失败和一次空edit工具schema错误，修正不改模拟数值。正式行情、采集、日常模型配置和可见桌面不变；最终回归和账户结果另外记录。

### 2026-09-28｜[ACCEPTANCE] 百万元两策略与固定滑点敏感性

- b1b9bf4冻结虚拟账本实现。原生设计第二轮11调用，两个完整package调用preview均因完整响应超24000拒绝；并非允许截断配置执行。宿主按工具建议通过原strategy_package_cli preview原字节，两个package与100股/日期/资本费用逐字段一致，未缩股票或删参数。第二策略方向效率>0.3是模型在看收益前的最终设计，不沿用初稿0，也未以结果改阈值。
- 原模型完整信号/仓位经宿主批准4个事前固定策略情景（各自1m、基础5bp与压力10bp滑点），原ProposalService→ApprovalInputFreeze→JobQueue完成：base run=a3ff53a1-878e-4466-8f43-76d5b5ace042/41f3d04f-4ad5-4385-95c1-c48ecfc5e988，stress=f328fd6f-8da9-406f-abb6-a9bcbd739f6e/860ad89f-de7a-45ed-afe2-0d79fabb48f6。公式由牛牛产生、宿主仅检查和执行用户明确要求的模拟，不把宿主队列操作冒充模型Execution权限。
- 基础1m期末974795.40098与996583.63786，压力期末965663.11335与996486.20591；四项均无尾仓，输入与执行时源码SHA不变。原曲线逐日平衡、费用/成交及连续年度收益另核验，不是年年重新投1m。第二策略3年仅2成交笔、1持仓日，样本不足；第一187笔/55持仓日/均仓1.25570%，负结果保留，未宣称找到好策略。
- 只读策略回查补齐virtual模式来源及simulation_contract；发现_public_run遗漏字段导致新测试失败，修正为准确披露，不改变计算或既有归档。原8MiB元信息预算仍在，大账户用原精确字段读取。最终14模块115唯一回归PASS，0失败/错误/跳过，hash04beab607e7134895e59a439abd895b1820a5f5cf0878e69f6d203651bf3cdc5。原失败和一次session_id误写的无效工具调用保留，不追清历史账本为全绿。
- 证据artifacts/dip-million-20260928包含模型原稿、原始工具参数、Host CLI预览、冻结两策略四情景、批准与4run回执、连续年度/费用/持仓报告；原生结果解释和最终集成推送另记。

### 2026-09-28｜[ACCEPTANCE] 百万元虚拟模拟读回与报告收尾

- e5b583b原生evidence模式以run_id精确读取：9请求/9规范结果，1次UUID格式错误随后纠正，四项final_equity和两基础max_drawdown/fills全部核验。无Research Grant、无新研究、研究归档SHA不变；answer明确两方案均未达到好策略目标，未把2成交笔误称有效样本/稳健。完整年度与费用报告由已存曲线/成交只读生成，模型未读字段不伪称已读。
- 系统任务观察短时返回unknown_job，随后按返回建议list_jobs得到空列表；只从已有native-results/acceptance.json与answer.md核验结束，没有重复运行模型或账户。工具结果过大、早期测试字段名/public projection错误、UUID错误和观察恢复均保留。
- 报告ZIP 50,275字节、SHA256 7e2a30dd10cf26296f02ab255ac7b718887364daeb49a090eab27d06b1ec6ac6，含资金汇总、净值/成交CSV与两个原生参数包；export工具只给元信息时不得虚构下载链接。此包不是完整源行情/可搬迁复算环境。
- 本提交仅文档收尾，已测试源码保持04beab607e7134895e59a439abd895b1820a5f5cf0878e69f6d203651bf3cdc5；主线合入和push先核对并保留对方两份WIP，不强推/重置，不改日常模型、正式行情/采集、可见桌面或交易权限。

### 2026-09-30｜[CODE] 日内做T 第二十四轮：正式模型逐只股票先卖后买、真实 ETF 重测（研究，无产品代码改动）

- 逐只股票执行（10:35 开盘价减 1 个价位卖出、收盘加 1 个价位买回；跌停不卖，收盘封涨停改次日开盘买回；7.2 bp）：正式 10:30 模型预测下午跌 ≥0.2% 的 136 天每笔 +33.7 bp（t 3.2，胜率 61%，6 年 5 年为正；2026 年 +7.0、2021 年 −12.6），涨跌停影响不到 1%；样本模型同口径 +17.5 bp。β 高的股票更好。
- 真实 ETF（`etf_kline_min5` 2024-09 起 59 只，前收按 `etf_nav_daily` 的分红拆分调整，2 bp + 每边 0.001 元）：§19 的“10:00 跌 ≥0.5% 先卖”不成立（宽基 +0.9、行业 −19.4 bp）；模型预测跌 ≥0.2% 时宽基 +13.8 bp（t 0.9），≥0.3% 时 +47.3 bp（23 天，t 2.0）。实时盘口 59 只价差中位数都是 1 个价位。
- 记录见[日内做T 策略研究 §30](../archive/intraday/20260925-日内做T策略研究.md)；脚本 `breakout5m/offsell.py`、`offsellagg.py`、`etfsell.py`。未改产品代码。

### 2026-09-30｜[RESEARCH] 低频抄底（V1 / R2）扣成本重测与 ETF 版（研究，无产品代码改动）

- 用户要求测“降低交易频率”和“换成本更低的标的”。股票：`qfq_kline_daily_v2` 5,222 只、20 日均成交额 ≥5,000 万元，V1 基准/候选、R2 收盘位置/低波动，次日开盘买、第 3/5/10/20 天收盘卖，7.2 bp + 每边 1 个价位，三段历史、按月聚类 t、对全市场同期平均的超额。V1 基准里“效率<0”已被“动量<−10%”包含，等价于只看动量。
- 股票结果：持有 5 天每笔净收益 −76 到 +92 bp，t 都不到 2；2020–22 超额显著为负（V1 基准 −27 bp，t−3.5），之后约 0；2025–26 的正收益来自市场上涨。持有 20 天超额三段都为正（+16/+47/+82 bp）但不显著，且 20 天在冻结协议之外。
- ETF（`etf_kline_daily` 59 只）：更正此前“往返约 4 bp”的说法，每边 1 个价位占价格中位数 8.1 bp，往返约 18 bp。窗口重叠时 20 天规则似有显著超额（t 2.5–3.0），去重叠后消失（+6 bp，t0.1），净收益为正只因为 ETF 上涨。
- 限制：股票面板不含退市股（偏乐观）、ETF 只含现选 59 只。记录见[低频抄底扣成本重测与ETF](../archive/testing/20260930-低频抄底扣成本重测与ETF.md)；脚本 `scripts/research/lowfreq_dip/`。
- 补充（同日）：抄底后“涨到 +3/5/8% 就卖、最多 20 天、可加 −8% 止损”。胜率 60%–80% 但赔率 0.28–0.75；净收益 +7 到 +231 bp，t 0.1–2.1，2023–24 约 0；对随机股票超额三段为正但与 20 天均值回归同源、不显著；加止损后转负。脚本 `scripts/research/lowfreq_dip/swing.py`，记录见上文档 §7。
- 补充（同日，第二次）：抄底后“回补前 20 日最高价缺口的 33/50/67/100% 就卖”（≤30 天，可加 −10% 止损）。去重叠、对同月份随机股票的超额三段都为正（+83 到 +220 bp，t 1.5–4.1），控制波动率与成交额后不变，分年几乎全为正；净收益 +46 到 +278 bp，t 0.2–1.8。这是目前唯一在 1 个月尺度上持续的正超额，但股票面板不含 225 只退市股（偏乐观，幅度未知），需要 DATA 登记退市股日线后重测。脚本 `scripts/research/lowfreq_dip/swing2/3/4.py`，记录见上文档 §8。
- 补充（同日，第三次）：抄底候选的因子筛选与打分。26 个因子只用 2020–22 选，2023 年起样本外：按事先规则没有选股因子入选；排名 IC 稳定的波动率/成交额，在收益均值上反向。但“什么时候抄底”有强信号：全市场 20 日涨跌 ≤ −3.6% 的恐慌日抄底候选净收益 +258/+490/+845 bp，超额（对同窗口随机股票）+93/+90/+221 bp，非恐慌日超额约 0。恐慌日内滚动选因子的打分 A 不稳定；假设型“超卖深度”打分 B 三段超额为正（+127 到 +474 bp），组合年化 +4% 到 +23%，最大回撤 15–33%。同一恐慌信号用在宽基 ETF 上，20 天净收益 +139/+323/+513 bp（非恐慌日约 0），不需要选股。约 24 段独立行情，样本很少。脚本 `scripts/research/lowfreq_dip/dip*.py`、`mkreg.py`、`etf_panic.py`，记录见上文档 §9。
- 补充（同日，第四次）：恐慌信号（全市场等权 20 日涨跌 ≤ −3.6%）的宽基 ETF 组合回测（复权总收益、佣金 1bp + 每边 1 个价位、闲置资金 0 息）。分 3 批持有 20 天全期年化 +8.0%、夏普 0.69、最大回撤 −24.2%、平均仓位 33%；买入持有 +7.1%、夏普 0.43、回撤 −43.8%。阈值 −2.5% 到 −4.5%、滚动阈值都是 +7.7% 到 +8.9%；分批没有改善，止损/恢复退出有害，仓位上限只按比例缩放；信号用 ETF 篮子自己的涨跌则只有 +4.2%。约 33 段行情，最好 3 段贡献一半盈亏。定位是“熊市少亏”的择时，不是提高收益。脚本 `scripts/research/lowfreq_dip/etfpanic_*.py`，记录见上文档 §10。
- 补充（同日，第五次）：买点 × 卖点的系统搜索（11 个买点 × 10 个卖点，对同月份随机买点用同一卖法做基准，只用 2020–22 选、之后样本外）。追涨/顺势类买点（突破放量、均线多头、MACD 金叉、回踩 MA20、强势股回调）在所有卖法下都是负超额（−20 到 −390 bp），输给随机买点；只有“超跌后收复”类有正超额，布林下轨收复持有 20 天净收益 +124/+164/+233 bp、超额 +241/+248/+133 bp（t 3.8/2.7/2.6），但超额集中在全市场恐慌日（恐慌日 +394 到 +542 bp，非恐慌日约 0）。移动止损、破均线、RSI、MACD、止盈止损都不优于 20–40 天时间退出。组合回测（日度盯市、扣成本）：不分行情的布林下轨组合几乎满仓、年化仅 0 到 +3%；只在恐慌日买、持有 20 天，年化 +10% 到 +13%、夏普 0.7–0.85、最大回撤 −26% 到 −31%、平均仓位约 1/3，2020–22 年只有 0 到 +2%，大盘等权 +11.0%、夏普 0.56。与 ETF 恐慌择时是同一个信号。样本为存活股，约 24 段独立行情，170 个买卖组合未做多重检验校正。脚本 `scripts/research/lowfreq_dip/swingbook.py`、`swingbook2.py`，记录见上文档 §11。
- 补充（10-01）：恐慌日收益来源拆分。股票版恐慌日抄底的毛收益里，同窗口大盘反弹占主要部分（三段 +144/+147/+468 bp，股票毛 +354/+440/+656），beta 放大和选股残差合计很小（残差 +85/+73/+17 bp）；§11 里“恐慌日超额 +394 到 +542 bp”因基准取同月随机买点月均值而高估，已在档案 §11.5 更正。2026 年有 4 段恐慌（3/19–4/10、6/3–6/30、7/8–8/4、9/14–9/15）：股票净 +524 / −235 / +711 / +407（未满 20 天）bp。大盘在 20 日跌幅 −3.6% 到 −9% 之后 20 天均值仅 +0.5%，超过 −9% 之后 +8.3%（85 天、少数几次急跌）。脚本 `scripts/research/lowfreq_dip/panic26.py`。
- 补充（10-01，第二次）：恐慌信号在宽基 ETF 上按深度分层。浅/中度恐慌（20 日跌 3.6%–9%）后 20 天平均仅 +67 到 +81 bp、胜率 50%，与非恐慌日无异；跌幅 ≥ 9% 后 +502 bp、胜率 85%（85 天 / 约 14 段，三段同号），≥ 12% 后 +726 bp、97%（约 7 段）。组合回测：阈值 −9%、持有 20 天，全期年化 +6.3%、夏普 0.73、最大回撤 −11.9%、平均仓位 14%、13 笔 9 胜（平均约 +3.5%/笔，最差 −6.0%）；阈值 −12%、持有 40 天 +6.4%、夏普 0.83、回撤 −8.0%、仓位 15%。买入持有 +7.1%、夏普 0.43、回撤 −43.8%。结论：不是更高收益，而是用 1/10 左右的仓位时间拿到相近收益、回撤小得多。样本仅约 14 段深跌，阈值为事后选取。2026 年按 −9% 规则买入 3 笔：03-24 +9.4%、06-09 +6.4%、07-20 +2.9%。脚本 `scripts/research/lowfreq_dip/etfpanic_depth.py`、`etfpanic_t26.py`，记录见上文档 §12。
- 补充（10-01，第三次）：恐慌信号改用全市场等权 10 日跌幅，持有 10 天 vs 20 天（宽基 ETF）。10 日 ≤ −9%：持 10 天平均 +359 bp / 胜率 80%，持 20 天 +629 bp / 89%（44 天 / 约 12 段）；持 20 天收益约为持 10 天的 1.7–1.8 倍，反弹在第 11–20 天仍在继续。组合回测：10 日 ≤ −9% 持 20 天年化 +7.7%、夏普 0.87、回撤 −14.6%、仓位 13%、12 笔；持 10 天 +4.6%、夏普 0.67。阈值更浅（≤ −5%、≤ −7%）组合年化仅 +1% 到 +4%。与 20 日信号相比差异在噪声之内。2026 年持 10 天会错过 3/24 和 7/20 之后的大部分反弹（−0.4%、−2.1%，对比持 20 天 +9.4%、+2.9%）。脚本 `etfpanic_mk10.py`，记录见档案 §13。
- 补充（10-01，第四次）：大盘急跌日（等权 20 日 ≤ −6%，177 个信号日、约 22 段）的选股。28 个因子里，“跌得越多越好”的反转类（5/10/20 日涨跌、距 MA20、距 60 日高、RSI）三段同号，IC 约 −0.09 / −0.15 / −0.25，十分位三段单调；2020–22 年入选 7 个因子。反转族打分取前 20% 的相对收益（相对当日全部候选）+89 / +260 / +339 bp（t 1.3 / 3.5 / 3.2），2020–22 年弱且不显著，大票里几乎为 0。仅深度恐慌日（≤ −9%）单次建仓 12 笔：全体 +4.5%、S3 前 30 只 +7.4%、胜率 58% → 75%；比全体好 9/12 笔，差的时候也更差（高 beta 放大）。面板为存活股，未含冲击成本，约 22 段行情，不能当稳定规律；建议仍以宽基 ETF 为主、选股仅作小仓位增强。脚本 `pp_feat.py`、`pp_ana.py`、`pp_ana2.py`，记录见档案 §14。
- 补充（10-01，第五次）：把历史拉到 2007 年检验深度恐慌买 ETF（数据湖里个股日线自 1999/2007、510050 自 2005、510300 自 2012 年起，之前只是面板截在了 2019 年）。深度恐慌（等权 20 日 ≤ −9%）后 20 天，全期仍好于非恐慌（+195 对 +42 bp，胜率 64% 对 51%），但 2007–2011 年只有 +28 bp / 53%，2012–16 年 +352，2017–19 年 +187，2020 年后 +502 bp / 85%。可执行的一次性规则（−9%、空仓时第一天买、持有 20 天）全期 59 笔，平均 +0.6%，胜率 54%，最差 −24.1%（2015-07-29），年化 +0.7%、夏普 0.12、最大回撤 −57%，不比买入持有（+4.4%）好；2008 年、2015 年 7 月、2016 年 1 月的第一次触发后继续暴跌，亏损大。反弹确认条件不能修复早期。结论：§12–§14 的好结果只在 2019 年后成立，不能当稳定规律；未重做个股选股。脚本 `build_ext.py`、`mkreg_ext.py`、`etfcore_ext.py`、`etfpanic_bt_ext.py`、`etfpanic_ext_run.py`、`etfpanic_ext_cond.py`，记录见档案 §15。
- 补充（10-01，第六次）：2007–2011 年为什么失效。主要是 2008 年（大盘等权 −65%，110 个深度恐慌日，其后 20 天 −403 bp / 36%），不是所有熊市：2011（大盘 −33%）+372 bp、2018 +207 bp、2022 +283 bp 仍有效。信号后 20 天内大盘再跌 ≥5% 的比例 2007–11 年 61%、2012–19 年 43%、2020–26 年 15%。用 250 日均线、距高点回撤、连环下跌分层，符号在两个时期不一致，无法事先把 2008 年筛出来。脚本 `etfpanic_regime.py`，记录见档案 §15.4。
- 补充（10-01，第七次）：把固定“20 日 ≤ −9%”改成动态因子 z = 等权大盘 20 日涨跌 /（60 日日波动 × √20），并试布林下轨收复（长样本 2008–2026）。ETF 层：z ≤ −2 事件均值 +417 bp / 67%（60 天 / 14 段，2008–11 年 +62，固定阈值 −103），可执行规则 13 笔平均 +4.3%、最差 −9%、回撤 −9%（固定阈值 55 笔 +0.2%、最差 −23%、回撤 −49%）；大盘层“超跌后收复布林下轨”无帮助（全期 −15 bp，2008–11 年 −364 bp）。个股层：布林下轨收复在市场超卖日（z ≤ −1.5）四个时期绝对净收益都为正（−2 < z ≤ −1.5：+365 / +612 / +533 / +771 bp），z > −1 时约 0；相对全部候选的超额 +42 到 +440 bp 同号但较小。存活股偏差在 2008–2016 年更大，z ≤ −2 仅 38 个信号日，个股层未做组合回测。脚本 `etfpanic_dyn.py`、`stockdyn.py`，记录见档案 §16。
- 补充（10-01，第八次）：个股布林下轨收复 × 动态超卖门（z ≤ −1.5）的长样本组合回测（2008–2026，日度盯市，N=20，年代化成本）：全期年化 +9.1%、夏普 0.69、最大回撤 −26%、平均仓位 15%（等权大盘 +5.1%、夏普 0.32、回撤 −74%）；四个时期都为正（2008–11 年 +6.2%，同期大盘 −10.9%）；不加门年化 −9.0%、回撤 −87%，加门但随机选股 +2.5%，固定 −9% 的门 +0.3%，z ≤ −2 太严（+2.3%），z ≤ −1.0 太松（+2.5%）。它在大盘下跌年份赚钱、大涨年份落后。2025 年 +32.0%，2026 年到 9-23 +16.0%，但 2026 年收益主要来自市场反弹，E6 相对全部候选不稳定；面板最后一天 z = +0.42，不在信号状态。限制：存活股偏差、信号日约 140 天、门槛看过三档后确定、未含冲击成本。脚本 `stockport.py`，记录见档案 §17。
- 补充（10-01，第九次）：把“个股布林下轨收复 × 动态超卖门”的买点从“收盘确认、次日开盘买”改到盘中（5 分钟线，2020–2026，9:45 到 14:50 八个时点，闸门 z 也用时点价格实时算，N=20 组合，扣成本）：基线年化 +10.9%、夏普 0.99、最大回撤 −21%；盘中首次触发即买 +3.2%，固定时点 9:45 +8.2%、10:00 +5.4%、14:50 +7.0%，都不如基线；9:45 触发的信号约 1/3、10:00–11:00 触发的约 15%–22% 到收盘守不住；收盘确认的股票隔夜几乎没有再跳空（−1 bp），次日开盘买没有明显吃亏。同样闸门下随机候选股（14:50）+12.0%，不比 E6 差。限制：2020 年起 z ≤ −1.5 只有 57 天 13 段（2020 年一天都没有），差异分不出来，只能说“没有发现更好”；快照而非逐分钟、无冲击成本。脚本 `intra_snap.py` / `intra_e6.py` / `intra_port.py`，记录见档案 §18。
- 补充（10-01，第十次）：信号日选股因子的长样本重测（2008–2026，信号日 = z ≤ −1.5 共 240 天 46 段，28 个因子，持有 20 天扣成本）：反转类因子（5/10/20/60 日涨跌、距均线/高点、布林位置、RSI）四个时期同号，ret20 十分位单调（2008–11 +576→+51 bp，2020–26 +1,242→+227 bp），S3 前 20% 相对全体 +243/+283/+261/+270 bp，大票里也成立；beta60 四个时期为正，说明主要是反弹弹性放大。组合层面：E6 随机选 20 只全期 +8.5% ± 0.4%（8 个种子，§17 的 +9.1% 是一次抽样），在 E6 里按跌幅或 S3 排序 +10.1%–10.2%（增益主要在 2020 年后）；不用 E6 只排序为 +5.1%–7.3%，2008–11 仍亏损。限制：存活股偏差、段数少、未做多重检验校正、未做 beta 中性化。脚本 `lf_long.py` / `lf_seeds.py`，记录见档案 §19。
- 补充（10-02，第十一次）：beta 中性化检验（2008–2026，信号日 z ≤ −1.5 共 240 天）：S3 前 20% 的 beta 1.08–1.28 高于全体 0.92–0.97；按 beta 三档分层，每档里“跌得多”都更好；扣掉 beta×大盘收益后，相对收益从 +243/+283/+261/+270 bp 降到 +182/+199/+190/+154 bp（保留 57%–73%）；横截面回归里 S3 系数基本不变，beta 系数在控制 S3 后大部分消失；beta 中性的 S3 前 20% 为 +215/+193/+199/+179 bp。结论：反转因子有独立信息，但约 25%–45% 的优势来自 beta；在 E6 候选里按 S3 排序的组合增益（+10.1% 对 +8.5%）几乎全是 beta 带来的，beta 中性排序为 +8.3%，与随机一样，因此不改动策略。脚本 `lf_beta.py`，记录见档案 §20。
- 补充（10-02，第十二次）：加杠杆（融资）测试（2008–2026，z ≤ −1.5 × E6、N = 20、按 20 日跌幅排序，次日开盘买持有 20 天，利率按年代 8.5% / 7% / 6%）：1x +10.2%（夏普 0.70，回撤 −28%）、1.5x +13.9%（−40%）、2x +17.3%（夏普 0.68，回撤 −51%，最低担保比例 174%，无强平）、3x +23.0%（回撤 −67%，触及平仓线）。夏普基本不变，杠杆只放大收益和回撤；利率从 0% 到 12% 对 2x 年化只影响 +18.5% 到 +16.7%（平均仓位仅 30%）。未考虑跌停无法卖出、融资标的范围等，存活偏差也被同比放大。脚本 `lev.py`，记录见档案 §21。
- 补充（10-02，第十三次）：仓位管理测试（z ≤ −1.5 × E6，按 20 日跌幅排序，2008–2026，1x）：持仓只数 N=3 / 5 / 10 / 20 / 50 的全期年化 +7.2% / +7.2% / +9.8% / +10.2% / +11.1%，夏普 0.45 / 0.47 / 0.65 / 0.70 / 0.80，回撤 −40% / −34% / −29% / −28% / −28%，少买几只反而更差；按排名倾斜金额（线性 / 几何 / 前三分之一加倍）最多多 0.4 个点、夏普不升；每个信号日限买 1–3 只会降低仓位和收益、夏普也下降。结论：保持分散，不做集中或倾斜。脚本 `pm.py`，记录见档案 §22。
- 补充（10-02，第十四次）：闸门打开时能买到多少只（240 个闸门日）：每天 E6 候选全期中位 15 只（2008–16 年中位 6–7 只，2017 年起 36–48 只），12% 的闸门日为 0 只；按段累计不同候选中位 106 只；N=10 / 20 / 30 / 50 / 100 在有持仓的日子里平均持 9.0 / 17.0 / 24.8 / 39.6 / 68.9 只，占满 N 的天数占比 81% / 74% / 69% / 65% / 49%。候选 20 日均成交额中位 1 亿元，单只 ≤1% 日均额时 N=20 总资金上限约 2,000 万、N=50 约 5,000 万。脚本 `cap.py`，记录见档案 §23。
- 补充（10-02，第十五次）：改进空间测试（约 45 个变体，2008–2026）：持有天数 20–25 天最好（10/15 天明显更差，40 天开始变差）；止损 15%–20% 轻微改善（夏普 0.70→0.73，回撤 −28%→−24%/−26%），止盈和回落止盈全部更差；z 回升或大盘涨 8% 出场没有稳定增益；按 z 深度动态杠杆（1x/2x、1.5x/2x、2x/3x 等）夏普不变（0.62–0.70），只是同比放大收益与回撤；回撤后降杠杆反而更差；空仓资金吃 1.5%–2% 收益使 1x 变 +11.6%、2x 变 +18.8%（唯一不增风险的改善）。结论：策略保持 20 天持有、等权 20 只，固定杠杆，闲置资金放货币基金 / 逆回购。脚本 `exits.py`，记录见档案 §24。
- 补充（10-02，第十六次）：基本面过滤测试（用 DATA 新补的每日估值、财报含公告日、业绩预告、质押、股本，2008–2026，按公告日防未来函数）：PE/PB/PS 对恐慌日选股几乎没有信息；负债率、质押、市值在组合层面无增益（小市值反弹更多）；剔除盈利恶化的股票（亏损 / 业绩预告为负 / 净利润同比<0）使 1x 多约 1.3–1.8 个点、夏普约 +0.1（基线 +10.2%/0.70 → +11.5%–12.0%/0.79–0.81；2x +17.3% → +20.1%–21.3%），随机选股对照里同样多 1–2 个点，但统计证据弱，逐年 10/17 年更好，2015 年贡献 +27 个点，2025–26 年反而更差。结论：可作为可选的轻量过滤，不作为必须条件；退市股补进面板后再复核。脚本 `build_val.py`、`build_fin.py`、`fundtest.py`、`fundtest2.py`、`fundtest3.py`，记录见档案 §25。
- 补充（10-02，第十七次）：什么环境收益最好与按环境过滤（用产品引擎在研究面板上复算）：收益主要是市场反弹（每笔净收益与持有期大盘涨跌相关 0.52，斜率 0.91，选股截距约 +2 个点）；信号日可见的条件里 z 越深越好但样本极少，前 60 日大盘跌 8%–15% 最好、跌 0–8% 最差，大盘相对 250 日均线分不出好坏。测试了按前 60 日跌幅 / 大盘当日涨跌 / 3 日涨跌 / E6 只数过滤和 4 种仓位调节：E6 只数 ≥10 才开仓使 2x 从 +17.4%/0.68 到 +22.5%/0.81，但改善几乎全部来自 2015 年一次（去掉 2015 后 +18.9%/0.73，不优于基线 +19.5%/0.75），其余过滤两半相反或无增益。结论：不改默认规则；“等 E6 扩散再开仓”作为前向跟踪里观察的假设。脚本 `env_regime.py`、`env_filters.py`、`env_breadth.py`、`env_ex2015.py`，记录见档案 §27。

### 2026-10-02｜[CODE] 策略工作台：把“恐慌日抄底”策略做成牛牛平台里的页面（今日信号、回测与风险、参数沙盒、前向跟踪）

- 缘起：用户在低频抄底研究（§19–§25）后要求“做一个策略工作台，然后把这个策略做进去”，选择放在牛牛平台里的新模块，内容四项都要：每日信号面板、回测与风险图表、参数沙盒、前向跟踪记录。策略仍是研究结论，不是买卖建议。
- 新包 `quantlab.dipbuy`：`panel.py` 只通过数据清单 READY 的 `qfq_published_f24`、`security_status_baostock_v2` 读全市场日线并拼成（日期 × 股票）面板，缓存到 `<输出>/_dipbuy/panel/`，源文件数/大小/修改时间变了才重建，清单未开放就报错不找替代数据；`engine.py` 策略参数（带校验与哈希）、等权大盘 z 闸门、布林下轨收复、组合回测（单只金额 = 杠杆 × 净值 / N、融资利息按年代、担保比例、低于平仓线全部卖出、闲置资金收益、冲击成本）、统计、当日信号（含按本金换算的金额与股数）、信号日挑选结果的结算；`backtest.py` 回测并保存（参数哈希、内容哈希、引擎版本、面板指纹，先写 .tmp 再替换，拒绝符号链接目录）；`tracker.py` 前向跟踪记录（只能记最新一天、参数冻结、完成的记录写回、按冻结参数重算组合净值并核对记录）。
- 新页面“策略工作台”（日常工作台第 5 个，导航键 `bench`；与已有的策略包编辑弹窗 `strategy_workspace.py` 无关）：今日信号（z、闸门、候选表、按本金估算金额与股数、记入前向跟踪）、回测与风险（指标、净值对数曲线对照等权大盘、回撤、各年收益、分时期、融资风险与口径说明）、参数沙盒（改参数后台重跑并与默认策略对照，结果自动保存可重新打开）、前向跟踪（逐条记录、结算、冻结参数的前向净值）。第一次使用要点按钮读取数据（约 1 分钟），之后只读缓存；回测在后台线程里跑、页面轮询进度。
- **对账**（研究面板 4,795 个交易日 × 5,222 只）：1x +10.2% / 夏普 0.70 / 回撤 −28%，与研究一致；2x +17.3% / 0.68 / −51%，最低担保比例 174%、无强平（研究 +17.3% / 0.67，差来自手续费按卖出日取）；闸门 240 天、45 段一致；2x 加闲置资金 1.5% 为 +18.8% 与研究一致；每边 20 个基点冲击成本使 2x 降到 +15.6%（夏普 0.63）。从数据湖用 `build_panel` 重建面板（10,444 个文件，约 48 秒）与研究面板逐元素一致。详见[低频抄底扣成本重测与ETF](../archive/testing/20260930-低频抄底扣成本重测与ETF.md) §26。
- 测试：新增 `test_dipbuy.py`（25 项：参数校验与哈希、布林下轨收复与 ST/低价/低流动性排除、z 闸门、特征缓存、成交时点与成本、排序、随机种子、杠杆利息、闲置收益、强平、不重复买入与空位、期末未到期仓位、取消、统计与曲线、段数、当日信号、信号结算与涨停买不进、回测保存/列表/读取/非法编号/符号链接、前向记录各项拒绝条件与结算写回、前向组合、面板构建/缓存/取消/缺状态/清单未开放）、`test_strategy_bench_page.py`（6 项离屏 Qt：首次使用要点击、四个标签、闸门开/关、记录与清空、沙盒运行保存对照、页面重建保留状态、数据未开放）；导航测试与遍历页面测试同步更新（日常页变为 12 个，遍历时不碰真实数据）。云端副本（Qt 离屏）所有引用 MainWindow / 页面模块的 43 个测试模块逐个跑，41 个通过；除 `test_model_settings_pi`（缺本地 Node/Pi）和 `test_result_view_lifecycle`（3 项导出压缩包，撤销本次改动后同样失败）两个外全部通过；`check_docs.py` 通过。
- 未验证：Mac 真实窗口（按约定不操作真实客户端）与 Mac 上经清单路径首次读取全市场（逻辑与测试相同，路径由清单给出）；退市股补进面板后的结果（幸存者偏差仍是最大的未验证风险）；手机只读接口、盈利恶化过滤、每日自动记录信号均未做。
- 补充（10-03，第十八次）：把低频抄底研究里试过的全部 117 个变体统一重跑，做成 2008–2026 逐年收益总表（含全期年化 / 夏普 / 回撤 / 平均仓位 / 笔数 / 强平 / 最低保证金比）。基线行与此前逐年数一致；夏普高于基线 2x 的变体集中在环境过滤与基本面过滤，其中 E6 只数过滤的增益仍来自 2015 一年（去掉后几何年均 +16.3% 对基线 +17.4%）。脚本 `allyears.py`、`build_xlsx.py`，记录见档案 §28。
- 补充（10-03，第十九次）：恐慌日有没有周期——36 段恐慌（z≤−1.5，2007–2026）间隔不比随机更规则，月度收益 / 波动率 / z 的自相关与周期图均无显著周期，起始月份与四年节奏无规律；唯一的信号是 10–12 月触发的恐慌之后反弹更大（8 段 +10.4% 对其余 26 段 +3.9%，置换 p=0.008，事后分组、段数少），只作前向跟踪假设。脚本 `cycle.py`、`cycle2.py`，记录见档案 §29。
- 补充（10-05，第二十次）：另外 4 个 z 状态（偏弱 / 中性 / 偏强 / 过热）能不能用——大盘后续收益随 z 连续递减，z≥−0.5 的三档没有正的平均收益；10 种选股规则里只有反转在偏弱有稳定超额，动量 / 突破 / 上轨突破全为负；做成子策略后偏弱 +4.1%/0.28、中性 / 偏强 / 过热为负，与恐慌 2x 合并夏普反而下降；只有紧挨恐慌的 −1.5<z≤−1.0 一档看起来可用（+10.6%/0.54，事后切分），只作前向跟踪假设。不新增子策略。脚本 `states0.py` ~ `states4.py`，记录见档案 §30。
- 补充（10-05，第二十一次）：恐慌档与第二档（−1.5<z≤−1.0，最弱 10% 池）放在一起——共用仓位的单账户更差（2x/2x 为 +13.6%/0.51/−72%，2x/1x 为 +12.3%/0.58/−41%，2008 年亏 −14%~−46%）；两个独立子账户按 75/25 合并为 +18.5%/0.69/−54%，对基线 +17.3%/0.67/−51% 只多 1.2 点、前半略差，没有稳定改善。不新增第二档。脚本 `states5.py`，记录见档案 §31。
- 补充（10-05，第二十二次）：给其它 z 状态找策略——23 个选股规则 × 7 种持有期 × 5 个状态（805 格）大范围扫描：入围的 73 格全在恐慌和偏弱，中性 / 偏强 / 过热无一入围；追涨类（涨停、连板、放量、新高）全部为负，过热状态打板也没有收益；小盘代理在 60 天持有有稳定超额但后半样本变弱，做成 z>−0.5 的组合只有 +4.7%/0.30、回撤 −73%，并入恐慌 2x 后更差。结论：其它状态空仓，不新增子策略。脚本 `states6a.py`、`states6.py`、`states7.py`，记录见档案 §32。
- 补充（10-05，第二十三次）：E6 的镜像——贪婪（z>1.5 / z>0.5）时买收盘突破布林上轨的股票、收盘跌破中线（MA20）次日卖。z>1.5 时事件级 +0.83%（中位 −3.4%、胜率 34%，对照只差 0.17 点）、组合 N=20 年化 0%~+1.2%/夏普 0.1，z>0.5 组合 −8%~−10%/回撤 −80%；固定持有 20 天比中线止损更好；唯一的好年份是 2015。结论：不成立，不新增。脚本 `bb1.py`、`bb2.py`，记录见档案 §33。
- 补充（10-05，第二十四次）：贪婪侧 / 趋势类策略扩大测试——更宽出场（MA60、连续 2 日、回落 12% / 20%、止盈）和 18 种入场（新高、波动收缩、回踩、相对强度、跳空、金叉、大小成交额等）× 多种状态闸门共约 600 格，配同条件普通强势股对照：第一批 352 格无一入围（长持有的高收益全靠 2017 年前，后半样本转负）；第二批仅“趋势股深回踩 / 急跌”等 3 格入围，事件级有超额，但做成 N=20 组合全部亏（−3%~−20%），原因是事件按笔数平均被整体急跌日的反弹主导。结论：恐慌之外的状态没有可用的做多策略。脚本 `bb3.py`、`bb3b.py`、`bb4.py`，记录见档案 §34。
- 补充（10-05，第二十五次）：提高资金利用率——行业级恐慌（申万一级行业等权 20 日 z≤−1.5，行业内买跌幅最大的 20 只，次日开盘买持有 20 天）：大盘没恐慌的日子 1x +13.9%/0.64（仓位 46%），不区分大盘状态的统一闸门 1x +17.6%/0.76/−48%（≈现策略 2x 的收益，不用杠杆；去 2008 / 2015 年仍成立，冲击 20bp +15.0%/0.67，大行业 +18.6%/0.80）；小行业无效，10 日更快恐慌无效。幸存者偏差（买最弱的股票）和今天的行业分类是主要风险。脚本 `ind1.py` ~ `ind4.py`，记录见档案 §35。
- 补充（10-05，第二十六次）：行业恐慌加杠杆并与原策略对比（1x~3x）：原策略卡玛基本不变（0.33~0.36），行业恐慌 1x +17.6%/0.76/−48%（卡玛 0.37，大行业版 0.43）≈ 原策略 2x 的收益且不用融资；同回撤下收益更高；1.5x +22.9%/−64%（保证金比 2.15）；2x 最低保证金比 1.44 接近强平线，2.5x 以上出现强平；2008 年是最大短板（1x −30%，2x −62%）。回撤保护无明显改善。脚本 `ind5.py`，记录见档案 §36。
- 补充（10-05，第二十七次）：策略工作台新增“行业恐慌”标签（只看信号）：申万一级 31 个行业恐慌分表、触发行业、按 20 日跌幅混排的候选、独立的行业回测与风险页、独立的前向记录 `dip_industry_forward.json`（`tracker` 增加 `kind` 参数，与大盘恐慌记录互不影响）；复用原引擎，默认 1x，数据只用 READY 的 `sw_industry_history`，缺失时只有该标签降级。产品口径复现研究结果 +17.6%/0.76/−48%（仓位 46%）和五个历史例子；截至 09-23 无行业触发。新增 `src/quantlab/dipbuy/industry.py`、`tests/test_dipbuy_industry.py`，页面测试更新，dipbuy 相关 44 项通过。记录见档案 §37。
- 补充（10-05，第二十八次）：行业恐慌零假设检验与其它分组方式：把行业标签随机打乱后同样规则也有约 +12%/0.63，真实申万一级 +17.6%/0.76 只高出约 5 个点，且不能迁移到申万二级 / 证监会行业；大盘没恐慌时（idio）真实行业不比随机分组好。简单对照“大盘 z≤−1.0、最弱 20 只、无 E6”1x 即有 +12.0%/0.59/−36%。动态风格五分位（成交额 / 市值 / 动量 / 波动 / 价格 / PB / PE）和板块都高于各自打乱，成交额五分位最好（+15.9%/0.78/−36%，仓位 24%）；信号并集不叠加（仓位仍 46%）。行业恐慌页面和风险说明已加入这一警示。脚本 `grp_lib.py`、`grp1.py` ~ `grp5.py`，记录见档案 §38。
- 补充（10-06，第二十九次）：行业恐慌的 E6 版本（+6.1%/0.41，不如不加 E6 的 +17.6%/0.76，也不优于打乱标签）、行业趋势 / 热度过滤（14 种，均不优于不过滤；硬剔除下行行业 +10.4%，热度类更差）、持有期细扫（3~10 日 +8%~+10%，20~24 日 +21%~+23% 的台地，19→20 日有断崖，30~60 日 +13%~+15%）。结论：不加过滤；20 日是数据上选出的峰值，实盘期望更接近 11%~15%。脚本 `grp6.py` ~ `grp8.py`，记录见档案 §39。
- 补充（10-06，第三十次）：成交额五分位恐慌的解剖：各档触发天数相近（245~269），137 天五档同时触发；412 个触发日里 240 天与大盘恐慌重叠，另 172 天大盘 z 平均 −1.26；收益集中在 2015、2025、2018、2023、2021，2010、2022 亏损；结论是它主要是“大盘恐慌 + 紧挨恐慌的偏弱日”，分档信息增量有限，不单独做进工作台。脚本 `grp9.py`，记录见档案 §40。
- 补充（10-06，第三十一次）：三个策略（原策略 / 行业恐慌 / 成交额五分位恐慌）融合测试：日收益相关 0.59~0.69；分账户三者各 1/3（1x）夏普 0.86、回撤 −32%、年化 +15.2%；B+C 对半夏普 0.84；单账户优先级合并无价值，加杠杆后回撤更深。融合主要改善夏普和回撤，不提高收益，三者并非独立 alpha。脚本 `grp10.py`，记录见档案 §41。
- 补充（10-06，第三十二次）：融合再考虑资金利用率：单账户共用资金、按优先级抢，仓位被触发日占比封顶在 46%（B 的触发日覆盖 A、C）；给 B/C 设 50% 资金上限并让闲置资金吃 2% 货基，1x 得 +18.0%/0.86/−38%，与分账户各 1/3 相当；加杠杆夏普不升、回撤变深。脚本 `grp11.py`，记录见档案 §42。
- 补充（10-06，第三十三次）：层层判断（大盘 z → 行业 z → 成交额 / 流通市值 z）级联与共振融合：所有级联都不如单独的成交额五分位恐慌（触发条件嵌套，后面的层几乎没机会或质量更差）；共振层数越多笔均越高（k=1/2/3 约 +170/+500/+900bp），但 k 加权账户（+17.9%/0.83/−36%）只追平单 C；放大仓位回撤变深。脚本 `grp12.py`、`grp12cap.py`（`grp11.py` 增加按子策略设仓位），记录见档案 §43。
- 补充（10-06，第三十四次）：成交额层内部再分层与分层持有期：C 触发时行业层几乎总同时触发（只有 C 的仅 40 笔），分层加权相对单 C 只多 0.01~0.04 夏普（4%/6%/10% 为 +18.9%/0.89/−36%；加 B-only 小仓位 +19.6%/0.90）；缩短持有期（10~15 日）明显变差，强信号拉长到 30 日略好但属于样本内挑选。脚本 `grp12.py` 阶段 g、h，记录见档案 §44。
- 补充（10-06，第三十五次）：检验行业层小仓位（B-only）：配对重采样夏普差 +0.04（90% 区间 −0.14~+0.24）不显著；逐年 19 年里 9 年为正，去掉 2024、2019、2026 三年后年均增量 −2.4 个点；权重 1%~2.5% 有益（+19.4%/0.92、+19.6%/0.90），4% 以上回撤变深（−44%~−48%）。脚本 `grp12boot.py`、`grp12s.py`，记录见档案 §45。
- 补充（10-06，第三十六次）：市场贪婪时的“补涨”（热门行业内落后股 + 无雷）测试：组合回测年化 +0%~+6%、夏普 0.1~0.36，超额接近 0 或为负，不成立；截面上行业内落后档比领涨档每 20 日多约 +60~+100bp，筛雷有帮助，但取 gap 最大的 20 只会买到最极端的落后股；不做进工作台，可作为抄底策略的排序 / 过滤项再试。脚本 `grp13.py`，记录见档案 §46。
- 补充（10-06，第三十七次）：补涨第二轮：短窗口补涨≈普通短期反转（价差来自领涨档跑输）；龙头带动（同行业大市值 5 日涨≥5%，中小市值未跟上）相对同日对照每 20 日 +50~+65bp、74%~79% 年份为正，但组合回测扣成本后与对照无差别；放量确认无效；相对落后作为抄底排序项无效（原排序最好，剔除行业大跌的票损失最大）。脚本 `grp14.py`、`grp15.py`，记录见档案 §47。
- 补充（10-06，第三十八次）：相关性同伴补涨（过去 250 日相关性最高的 10 只股票，不用行业分类）：五档价差 +45/+57/+73bp（5/10/20 日，年胜 89%~100%）比行业版更稳，但价差来自领涨档跑输，落后档自身超额 +11~+38bp 低于成本；不单独做。脚本 `grp16.py`，记录见档案 §48。
- 补充（10-06，第三十九次）：贪婪时剔除领涨股：组合层面无一致改善（z≥1.5 剔除行业 / 同伴领涨 +2.0% / +3.0% 对全部 +3.0%）；z≥1.5 通道（唐奇安）突破 20 / 55 日高点、跌破 10 / 20 日低点出场：12 个格子里全部比同闸门普通趋势股差 37~81bp/日均，笔均为正但中位数 −360~−490bp。脚本 `grp17.py`，记录见档案 §49。
- 补充（10-06，第四十次）：执行时点 9:35 买 / 9:30 卖（2020 起、5 分钟线首根）：A +13.1%/0.92，B +32.9%/1.16，C +20.6%/0.97，与基线（+11.7%、+29.0%、+20.4%）相当或略好，差异主要来自持有天数的小变化（少持半天 B、C 变差），执行时点本身无可靠增益。脚本 `min5first.py`、`grp18.py`，记录见档案 §50。
- 补充（10-06，第四十一次）：候选排序按流通市值（A / B / C）：原排序（20 日跌幅）最好；市值从小到大 A +9.6%、B +12.1%、C +7.8%，从大到小 A +7.6%、B +4.3%、C +2.8%；A 对排序最不敏感，B、C 敏感，大市值股恐慌时跌得浅、反弹弱。脚本 `grp19.py`，记录见档案 §51。
- 补充（10-06，第四十二次）：最小流通市值门槛（15 / 30 / 50 / 100 亿）：≥15 亿几乎无代价，≥30 亿对 A 更好（+11.1%/0.78）、对 B / C 小幅下降，≥50 亿使 B 回撤 −48%→−36%，≥100 亿明显损失；容量估计只从约 3.5 千万提到 6 千万，抬门槛不能解决大资金容量。脚本 `grp20.py`，记录见档案 §52。
- 补充（10-06，第四十三次）：滚动（walk-forward）选择策略：13 个候选（A / B / C / D × 持有 15 / 20 / 25 + 融合），每年按此前窗口的夏普或年化择优，样本外 2013–2026 +11.9%~+16.0%、夏普 0.70~0.84，低于固定融合（+21.6% / 1.08）和候选等权平均（+17.6% / 1.06）；候选排名与下一年排名相关约 0，说明回测里的“最好”主要是样本内选择。脚本 `grp21.py`，记录见档案 §53。
- 补充（10-06，第四十四次）：滚动换榜（每 3 / 5 / 10 日按最新排序换成前 20 只）：A +10.2%→最多 +6.3%，B +17.6%→最多 +8.9%，C 与固定持有相当（+16.6% vs +15.9%，夏普 0.72 vs 0.78）；原因是反弹的赢家因为不再满足“跌得最深”被提前换出，闸门关后清仓更差。脚本 `grp22.py`，记录见档案 §54。
- 补充（10-06，第四十五次）：滚动换榜只换掉落后者（自买入以来亏损达 0 / −5% / −10% 才换）：A 收益略降（+9.2% vs +10.2%）但回撤 −28%→−16%（卡玛 0.36→0.59，等于 −10% 止损换股）；B 变差（最好 +14.6% vs +17.6%）；C 持平；仍没有超过固定持有 20 日。脚本 `grp22.py lag`，记录见档案 §55。
- 补充（10-06，第四十六次）：A / B / C 的胜率、赔率与占用资金回报：胜率 63% / 57% / 61.5%，赔率 1.68 / 1.45 / 1.60，每笔期望 +586 / +344 / +582bp，占用资金年化 79% / 51% / 82%，平均仓位占用 15% / 46% / 24%；账户年化 = 占用回报 × 利用率，A、C 单笔质量高但利用率低，B 单笔质量低但利用率高。脚本 `grp23.py`，记录见档案 §56。
- 补充（10-06，第四十七次）：A / C 重仓、B 轻仓补空闲资金（共用资金 1x）：A8%/C8%/B2.5% 为 +18.2%/0.86/−35%，A10%/C8%/B2% 为 +18.1%/0.87/−33%，与 §42 基线（+18.0%/0.86/−38%）基本相同，回撤略浅；B 权重≥4% 变差，去掉 B 只有 +16.5%~+17.3%；重仓 A / C 没有额外收益。脚本 `grp24.py`，记录见档案 §57。
- 补充（10-06，第四十八次）：策略命名：A 原策略、B 行业恐慌、C 成交额五分位恐慌、D 融合策略（共用资金 1x，A > C > B，每只 8% / 8% / 2.5%，闲置资金 2%，+18.2% / 0.86 / −35%）；此前研究里叫 D 的简单对照改称 D0。记录见档案 §58，Projects 文档已同步。
- 补充（10-06，第四十九次）：D 在 40 万本金下的实际执行摩擦：整手 + 双边佣金（万 2.5、最低 5 元）+ 过户费几乎无影响（+18.1% 对 +18.1%）；每边额外滑点 10bp 少约 0.9 个点（+17.2%），20bp 少约 2.1 个点（+16.0%）；10 万本金约少 0.6 个点。脚本 `grp25.py`，记录见档案 §59。
- 补充（10-06，第五十次）：D 的执行时点（9:35 买、t+21 日 9:30 卖，2020 起）：+24.5% / 夏普 1.07 / 回撤 −32%，基线（9:30 买、t+20 收盘卖）+28.8% / 1.26；拆解 9:35 买 −1.1 个点、退出改 t+21 开盘 −3.4 个点（几乎全在 2024 年）。脚本 `grp26.py`，记录见档案 §60。
- 补充（10-06，第五十一次）：D 分批退出（9:35 买、相邻日 9:30 分批卖，2020 起）：对半 / 三份 +21.7%~+24.5%、夏普 1.03~1.09，没有超过 t+21 一次卖（+24.5% / 1.07），2024 年从 +46% 摊成 +11%~+22%；结论是实盘预期以 +22%~+25% 为中心，拆份无稳定收益。脚本 `grp27.py`，记录见档案 §61。
- 补充（10-06，第五十二次）：D 的 B 换成更细的申万分类：一级 +18.2% / 0.86（D）、二级 +13.5% / 0.68、三级 +16.2% / 0.78，都低于一级，也低于不要 B 的 A + C（+16.5% / 0.81）；B 每笔均值 +190bp 降到 +70~77bp，细分行业噪声大。脚本 `grp28.py`，记录见档案 §62。
- 补充（10-06，第五十三次）：D 的进一步优化（未试过的想法）：闲置资金年化 0 / 2 / 3 / 4% 对应 +16.6 / +18.2 / +18.9 / +19.7%（算术）；分策略改持有期（15 / 30 / 40 天）全部低于 20 天；按 z 深度加仓更差（+15.8%~+16.9%，回撤 −42%~−46%）。结论：D 在该框架内已是局部最优，真优化只有闲置资金的收益。脚本 `grp29.py`，记录见档案 §63。
- 补充（10-06，第五十四次）：能叠加在 D 上的策略：个股因子篮子（低波动 / 动量 / 小市值 / 低 PB / 低 PE / 贝塔 / 趋势）与 D 相关 0.46~0.64、回撤 −66%~−84%，叠加后 D 回撤放大到 −49%~−73%，不可叠加；低相关 ETF 中黄金 + 十年国债各占闲置资金一半，2017-08 起 +24.0% → +27.3%，回撤不变 −31%，但增量主要来自金价上涨年份（2019 / 2023~2025）；纳指、沪深 300 回撤变大。货基 / 城投 / 中证 500 ETF 的不复权价失真未采用。脚本 `grp30.py`、`grp31.py`，记录见档案 §64–§65。
- 补充（10-06，第五十五次）：D 的其它改法（B / C 闸门放宽、排序键、名额、熊市过滤、杠杆）无一项同时提高年化和夏普；杠杆只是用回撤换收益（权重×1.5：+24.6% / 0.82 / −48%）。叠加方向全部落空：行业轮动、ETF 自身恐慌子策略、业绩预告漂移、分钟线首根 5 分钟（买最弱当日卖违反 T+1，次日开盘卖 −143bp）、日历效应（月末月初 2017 年后消失）；D 对大盘 β = 0.41，α ≈ +13.9%/年，假想期指对冲 0.5 倍可把回撤降到 −21%。脚本 `grp32.py` ~ `grp39.py`，记录见档案 §66–§67。
- 补充（10-06，第五十六次）：跨资产时间序列趋势（ETF 多头，累计净值，MA60 / 120 / 200、12 月动量、ENS，逆波动加权）：与 D 相关 0.05~0.2；核心 5 资产趋势 +6.9% / 1.14 / −11%，叠加 D（k=1）+24.4%~+25.0%，与买入持有（+25.1%）差不多；16 只分散池买入持有 −0.1%、趋势 +3.5%~+4.3%，叠加 D 多 1~2 个点、夏普不变。结论：趋势降低篮子风险，不创造收益；纳指 / 黄金这类单边资产买入持有更好。脚本 `grp40.py`、`grp41.py`，记录见档案 §68。
- 补充（10-06，第五十七次）：D 闲置资金的放法（2017-08 起）：固定比例（20%~50% 放防守仓位）年化随比例下降（黄金 + 国债 +21.3% → +17.0%）、夏普升到 1.25~1.46；只用闲置资金（D 优先）黄金 + 国债 +27.3% / 1.24 / −31%（占 50% 闲置 +25.7%、留 10% 缓冲 +26.9%），但每年约 55~190 次调仓。脚本 `grp42.py`、`grp43.py`，记录见档案 §69。
- 补充（10-06，第五十八次）：闲置资金上的策略：平静期强势股回踩子策略 E（急跌 / 深回踩，最低优先级）每笔净亏 75~156bp，加进 D 后年化降到 +12.1%~−8.2%；转债 ETF 与 D 相关 0.35，叠加后比 D 单独更差（+26.4% 对 +27.5%）。新股申购、逆回购、折溢价套利、期货期权缺数据 / 资质未测。脚本 `grp44.py`、`grp45.py`，记录见档案 §70。
- 补充（10-06，第五十九次）：能否过滤“暴雷下跌”的票：用价格行为近似（20 日内个股单日比大盘低 8 / 12 个点、大盘没跌的跌停、20 日跌幅比大盘多 25 个点）；被标记的候选平均 +6.5%~+12.2%，反而高于未标记（+3.5%~+4.1%），大亏（≤−30%）占比 1.0% 对 0.7%；放进 D 逐个剔除，年化 +16.7%~+17.2%（基线 +18.2%），回撤最多 −31%。受幸存者偏差影响（退市股不在面板），且历史公告只有 12 天无法测；建议买前人工查公告。脚本 `grp46.py`，记录见档案 §71。
\n- 补充（10-06，第六十次）：D 的几个追问：银行 / 超大市值剔除（银行占候选 1.3%，剔除后年化 +17.9%~+18.6%，差别在噪声内）；只买小市值（最小 80% +18.6%，最小 20% +13.8%，越限制越差）；成交额 / 流通市值 / 换手率三种分档对比（成交额 +17.7% / 0.85，流通市值 +11.7% / 0.62，换手率 +9.4% / 0.54；放进 D：C 换成 M +15.8%、换成 T +12.7%，加 M +18.0%、加 T +15.6%，保持成交额）。更正：C 层分档是近 60 日平均成交额，不是换手率。最新面板重跑 D：+18.0% / 0.85 / −36%，期末 21.86×。脚本 `grp47.py` ~ `grp51.py`，记录见档案 §72–§75。
- 补充（10-06，第六十一次）：策略 D 进牛牛工作台。新增 `src/quantlab/dipbuy/fusion.py`（三层恐慌共用一笔钱的引擎、信号、回测、前向组合），`tracker.py` 增加 `kind='fusion'` 的前向记录（记录带层与权重，结算按权重加权、每层各取前 positions 只，旧记录行为不变），`strategy_bench_page.py` 增加第六个标签“策略 D”并让 `result_view` 支持不借钱的展示。用同一面板对账：三层闸门、候选池与研究脚本逐点相同，净值最大绝对差 1.8e-15。测试：新增 `tests/test_dipbuy_fusion.py` 18 项，dipbuy 相关共 54 项、`test_strategy_bench_page.py` 10 项（含 2 项策略 D）通过；本机 Python 3.10 缺 `typing.Self`，测试时用临时垫片、离屏 Qt，进程退出时出现过 Segmentation fault（用例已全部通过，未排查）。限制：D 没有实盘账户接口，只显示信号与纸面前向记录；“已有持仓”不会自动从计划金额里扣掉；提交状态见 git。
- 补充（10-07，第六十二次）：策略 D1（D 的候选排序选项）进工作台，同时补齐退市股重算。**D1 = D 只换候选排序**：先取 20 日跌幅最大的前 40 只，再按 60 日回撤最深优先；闸门、权重、仓位、持有期、成本都与 D 相同。`fusion.py` 的 `FusionConfig` 新增 `rank_mode`（`ret20` = D、`dd60` = D1）与 `rank_k`（默认 40），新增 `drawdown60`、`order_candidates`、`d1_config`、`config_for`；D 的参数哈希保持 `50af776c23a6` 不变（排序字段为默认值时不进哈希），已有前向记录与缓存不受影响。`tracker.py` 新增 `kind='fusion1'`（`_home/dip_fusion1_forward.json`），D1 的前向记录与 D 各记各的、参数冻结；`forward_portfolio` 增加 `kind` 参数。工作台“策略 D”标签顶部新增“候选排序”下拉（D / D1），D1 单独一份回测、前向记录和候选表（多一列 60 日回撤），D1 算不出来时只影响 D1。顺带修了退市股退出时复权因子缺失导致净值变 NaN（`simulate_fused` 沿用最近一个已知复权因子；工作台面板目前仍不含退市股，所以线上数字不变）。对账：把产品引擎放在含 290 只退市股的研究面板上，D +15.9% / 0.77 / −42% / 2260 笔，D1 +18.3% / 0.85 / −36% / 2263 笔，与研究结果（§90）一致。测试：`test_dipbuy_fusion.py` 新增 7 项（共 24）、`test_strategy_bench_page.py` 新增 1 项（共 11），dipbuy 相关 59 项通过；Python 3.10 缺 `typing.Self`、缺 libEGL，测试时用临时垫片和本地解压的图形库。限制：工作台里 D / D1 的回测仍用不含退市股的面板，数字偏高（研究口径：D +15.9%、D1 +18.3%，见 CAVEATS）；D1 排序是看过全样本挑的样本内线索。研究记录见档案 §90–§92。

### 2026-10-06｜[RESEARCH] 全因子库按市场状态扫描：只有恐慌态存在选股 alpha（宿主只读，无产品代码改动）

- 缘起：用户要求在"等权大盘 z 状态"框架下，找出每个状态适合用什么选股规则产生 alpha（像 E6 在恐慌态那样）。此前文档从未记录过这类测试——`status.md` 只有"441 个因子/组件注册项"的能力盘点，20260930 档案 §11 只有"随机买点"基准，没有"同状态随机选股"基准，也没有按状态扫因子。
- 方法：注册表内字段齐全的日线因子 **231 个全部跑完**，每个喂进 `quantlab.dipbuy.engine.simulate`（N=20 槽位、到期腾位、涨停开盘过滤、引擎成本模型）跑 **5 个 z 状态 × 2 个方向**；基准为**同一状态内随机选股**（同账目、多种子）。
- 关键对齐校验（正规面板，走 `panel.load_panel` 含 ST/停牌）：E6 恐慌态 **年化 +10.2% / 夏普 0.70 / 回撤 −28.0% / 仓位 15% / 683 笔 / 每笔 +586bp / 胜率 63%**，与 20260930 档案 §17/§26 逐项一致；同状态随机选股 +2.9% / 0.25 / −47.1%（档案 +2.5%/0.23/−48%）。**E6 的选股 alpha = 年化 +7.3pp、每笔 +401bp**。
- 主结果：恐慌态、偏弱态之外，**中性 / 偏强 / 强势三个状态没有任何因子的超额超过 2 个标准误**；强势态同状态随机选股本身即每笔 +189bp、样本外 +12.3%/夏普 0.74，231 个因子里只有 8 个能超过。
- 段聚类检验（决定性）：按"信号日间隔 20 个交易日内合并为一段"重算。`ALPHA101.ALPHA85` 按笔 4.0σ 的候选**是聚类假象**（140 笔只落在 7 个独立段，段聚类 t 仅 +1.12/+1.51），且其实现单次全市场计算超过 1 小时 CPU，工程不可用，已排除；`BASE.MOMENTUM`（lookback=20）买最低通过聚类（**t = +2.49、38 段、71% 段为正、段均值超额 +237bp**），同因子买最高 t = −2.62 显著为负。
- 结论：**五个状态里只有恐慌态存在选股 alpha；E6 已证实，`MOMENTUM` 买最低是同一经济方向（买超卖）的单变量版本、通过段聚类但未对 460 次检验做 Holm 校正，仅列为待验**。原策略把门设得很窄不是保守，而是数据里唯一有选股 alpha 的地方。
- 过程中自查并修正 6 处自身缺陷（一天前视的入场价、NaN×0 污染批次、买卖方向标签颠倒、Categorical 日期、信号队列写当天而非次日、400 只聚合冒充组合），已在归档文档中逐条记录，供后续复用避开。
- 交付：`docs/reference/dip-regime-factor-scan-v1.json`（冻结规格，候选 E6 / MOM20_REV / ALPHA85[已排除]）、`docs/archive/testing/20261005-抄底策略_全因子库按市场状态扫描与随机基准对照.md`、归档索引一条。
- 关键约束：只用 READY 数据、不联网、不用 Grant、不下单；本轮为宿主只读研究，**不是牛牛自主研究结论**，待验候选已冻结规格交牛牛独立复算。
- Git：`c42e9db`、`537594a`、`41f038b`（均未推送）。另：清理了一个残留 3 天、无进程持有的 `.git/index.lock` 死锁。
- 后续事项：牛牛按冻结规格做段聚类 + Holm 校正的独立复算；`ALPHA85` 类量价相关性因子若要再用，需先解决其实现的性能问题。

## 第六十三次：含退市股口径重跑“14:55 判断、收盘买”（研究，未改产品代码）
- 内容：在含 290 只退市股的面板上重跑 §79。14:55 判断 + 收盘集合竞价买入 +23.3%，次日开盘买 +22.4%，优势 0.9 点（只含在市股为 1.7 点）；方向不变，但在噪声量级。
- 排查：含退市股时 14:55 口径比真实收盘口径低 5.4 点，主要来自 2024-02-21 等个别买入日的选股差异（真实收盘口径多选到一只 +155% 的票），不是退市股坏账，也不是数据错位。
- 文件：`docs/archive/testing/20260930-低频抄底扣成本重测与ETF.md` §94；`scripts/research/lowfreq_dip/` 新增 `build_c55_del.py`、`grp56.py`、`diag94.py` 与三份结果 JSON。

## 第六十四次：策略工作台加“收益日历”（像同花顺两融资产分析的年历 / 月历）
- 内容：新增 `src/quantlab/desktop/strategy_calendar.py`。年历是 12 个月份格（每月收益率），月历是周日到周六的每日格（每日收益率），红赚蓝赔、颜色越深幅度越大；可切换年历 / 月历、上一期 / 下一期，年历里点一个月直接跳到那个月的月历；底部汇总当期收益和等权大盘同期（不计成本）。
- 位置：所有回测结果区（回测与风险、行业恐慌、策略 D / D1）都有“收益日历”卡片；策略 D / D1 的前向跟踪里有“前向收益日历”（用组合净值）。显示收益率不是金额。
- 测试：新增 `tests/test_strategy_calendar.py`（日 / 月 / 年收益算法、缺值、翻页、空曲线）；`tests/test_strategy_bench_page.py` 策略 D 页加了日历卡片断言；两个文件共 15 个测试通过。

## 第六十五次：工作台面板并入退市股、自动记录前向信号、新增“策略说明”标签
- 退市股并入面板：`dipbuy/panel.py` 的 `build_panel` 在数据清单里 `stock_delisted_daily_bs` 为 READY 时，把 290 只退市股（不复权 + 前复权两套目录，2006 起）接在现存股票后面，`Panel.isdel` 标记退市列；不是 READY 或读不出来时回到只含现存股票。面板签名只在有退市目录时才加入它们，旧缓存签名不变。`docs/reference/data-catalog.md` 新增该数据集的 READY 行（按用户“用数据侧操作补退市股”的要求登记；前复权目录的 adjustflag 记为 2，未再核对）。
- 与研究对账：产品 `build_panel` 含退市股的结果与研究 `panel_del.npz` 逐元素一致（4799 × 5514，290 只退市）。
- 引擎修复：`engine.py` 新增 `_known_f`，A 的引擎在退市股退出日沿用最近一个已知复权因子（此前复权因子缺失会让净值变 NaN，A 1x 一度算成 +1.6%）；含退市股后 A 1x +9.9% / 0.68 / −26%，2x +16.7% / 0.66 / −47%。`backtest.py` / `industry.py` / `fusion.py` 的幸存者偏差提示改为跟着面板走（含退市股时不再说“只含现存股票”，并引用含 / 不含退市的对照数字）。
- 自动记录前向信号：新增 `dipbuy/autorecord.py` 与 `desktop/dip_autorecord.py`。牛牛正式启动后每 30 分钟在后台检查一次，数据有新交易日时为 A / B / D / D1 各记一份前向信号。保护：只记面板最后一个交易日；同一天不重复；参数用冻结的默认配置；数据已过下一个交易日 09:30 的不记（防事后诸葛）；出错不标记完成，下次重试；只在数据源签名变化时才检查。页面顶部新增“自动记录前向信号”开关（默认开）和“现在检查一次”按钮；状态写在 `_home/dip_autorecord.json`。它只读本机已有数据、只写本机的前向记录文件，不采集数据，不属于数据侧任务，所以不影响“数据更新任务都要先确认”的规则；因为会自己运行，做成了页面上可见、可关的开关。
- 策略说明：新增 `desktop/strategy_guide.py` 与工作台第 7 个标签“策略说明”（不依赖数据，打开页面就能看）：五个策略一页对照、共同规则、A / B / C / D / D1 各自的规则与特点、每天怎么用、含 / 不含退市的回测数字、试过没用的、风险与局限、术语。权重、持有天数、阈值等取自配置，改默认参数说明跟着变。
- 测试：`tests/test_dipbuy.py` 新增退市股并入、错配文件跳过、缓存往返、幸存者偏差提示和引擎退出价 5 项；新增 `tests/test_dipbuy_autorecord.py`（9 项）、`tests/test_strategy_guide.py`（4 项）；`tests/test_strategy_bench_page.py` 共 14 项（新增说明标签、自动记录开关两项）。dipbuy 与日历 / 说明 82 项、工作台页面 14 项、`test_desktop.py` 28 项通过。
- 限制：Mac 上第一次打开工作台会重建面板缓存（约 1 分钟）；自动记录只在牛牛开着、数据已更新时才会记；退市股回测仍按最后收盘价了结，比真实的退市整理期乐观。
- 补充（10-07，第六十六次）：自动记录的“数据是否过期”原来按周一至周五估算下一个开盘日，国庆休市期间会把 9 月 30 日的信号误判成过期。改为 `autorecord.next_open_day`：跳过周末、已知休市日 `KNOWN_CLOSURES`（目前列了 2026-10-01 至 10-07，来源三大交易所国庆休市公告，10 月 8 日起开市）和每年 1 月 1 日。数据湖里的交易日历只到已采集的最后一天、没有未来日期，所以未来的休市日只能在清单里手工追加（每年国务院公布放假安排后补）；清单里没有的假日仍当交易日，等于把窗口算短，宁可少记不补记。测试 `test_dipbuy_autorecord.py` 新增 3 项（国庆跨假期、元旦、清单写错不死循环）。

## 第六十七次：平静期闲置资金放 ETF 的测试（研究，未改产品代码）
- 内容：在含退市股的面板上用产品引擎重算 D / D1，测闲置资金放沪深300、中证500、黄金、十年国债及其组合（含沪深300 站上 200 日线才持有）。结论：直接放沪深300 / 中证500 对 D 没有帮助且回撤更深（−31% → −39% / −44%）；放黄金 + 国债各一半年化多约 2.8 个点（2017-08 起 +21.7% → +24.5%）、回撤不变；市场好时 D 自己也有 +13.8%，与持有沪深300 相当。ETF 仓位随 D 每日调整，单边换手约 747% / 年，成本约 37bp / 年。
- 文件：低频抄底档案 §96；`scripts/research/lowfreq_dip/` 新增 `grp57.py`、`grp58.py`、`grp58b.py` 与四份输出文本。

## 第六十八次：闲置资金放 ETF 怎么少交易（研究，未改产品代码）
- 内容：§96 的 ETF 仓位每天调整、每年约 103 个调仓日。测阈值再平衡（缺口>5%~30% 才买回）：调仓日降到约 32 天，但换手量几乎不变（来自 D 恐慌时一次性买入、20 天后回款）；测 ETF 仓位上限：上限 40% 年化 +23.1%（D 单独 +21.7%，不设上限 +24.4%），每年只交易约 6 天、换手 235%。
- 文件：低频抄底档案 §97；`scripts/research/lowfreq_dip/` 新增 `grp59.py`、`grp59b.py` 与四份输出。

## 第六十九次：同一批股票里卖掉“没反弹的”或换股（研究，未改产品代码）
- 内容：D（含退市股，产品输入）上测批次内规则：同一批里达到 5% / 8% / 12% 涨幅的股票占比够了，就在下一个开盘卖掉没涨的（卖出不补 / 换股）。24 种组合全部不比基线（+15.9% / 0.77 / −42%）好；被卖掉的落后股此后到原到期日平均还涨 +0.4% ~ +2.5%，即“反弹得晚”；唯一好处是回撤变浅（−36% ~ −37%），代价是年化少 1 到 3 点，属于此消彼长。
- 文件：低频抄底档案 §98；`scripts/research/lowfreq_dip/` 新增 `grp60.py` 与输出文本 / JSON。

## 第七十次：闲置资金放 ETF 的逐年收益对比（研究，未改产品代码）
- 内容：D / D1 在 2017-08 起，闲置资金放黄金 / 国债各一半（上限 40% / 30% / 不设上限）、仅国债、纯持有黄金 / 国债、纯持有沪深300 的逐年收益。上限 40% 比 D 单独多 +1.4 点年化（+21.7% → +23.1%），赢 8 年输 2 年；增量集中在 2023–2025（金价强势），2026 年 1–9 月输 5.3 点（黄金大幅波动、ETF 在恐慌期被卖出又在平静期买回）；仅国债只多 0.3 点。
- 文件：低频抄底档案 §99；`scripts/research/lowfreq_dip/` 新增 `grp61.py`、`diag61.py` 与 `grp61_D.txt`、`grp61_D1.txt`。


## 第七十一次：用 5 分钟线检验次日开盘买入的成交假设（研究，未改产品代码）
- 内容：D / D1（含退市股，产品输入）2020 年起 948 / 950 笔成交，逐笔对照 5 分钟线。结论：次日开盘买是所有买入时点里最便宜的（改到 10:00 少 2.7 点/年，改到收盘少 3.9 点/年，t≈6）；开盘涨停附近的票只占 0.2%；40 万本金下单占开盘首根 5 分钟成交额的中位数 0.12%，400 万以内可行；卖出日收盘跌停 0.4%，折合约 −0.1 点/年。悲观成交总共扣约 0.1 ~ 0.3 点/年，回测的成交假设基本站得住；1 分钟线对本策略没有新增优化空间。
- 文件：低频抄底档案 §100；`scripts/research/lowfreq_dip/` 新增 `grp62_trades.py`、`grp62_exec.py`、`grp62_an.py` 与 `grp62_D.txt`。


## 第七十二次：「我的持仓」标签与明天的操作清单（产品，未改策略规则）
- 内容：策略工作台新增第 7 个标签“我的持仓”（`dipbuy/portfolio.py` + `strategy_bench_page.py`）。录入真实持仓（代码、股数、买入日、成本价、所属层），持仓存本机 `_home/dip_holdings.json`；按“策略 D”标签里选的 D / D1 规则算下一个开市日：到期的（买入当天算第 1 个持有日，第 20 天收盘卖；数据最后一天已是第 20 天或更晚的算已到期，明天开盘卖）、新信号该买的（A → C → B 顺序，每层名额扣掉这一层已持有的，已持有的不重复买，总仓位不超过上限，金额按账户总资产和已有持仓市值扣除后算，股数取整手）。买完点“记为已持有”，卖完数据更新后点“清掉已到期的”。数据过了下一个开市日则不出买入计划。
- 与回测的差异：不用“次日开盘是否涨停”过滤（明天才知道），备选名单用来顺延；未标注层的持仓不占名额。只是辅助计算，不下单、不连券商。
- 顺手修的：总仓位用完后只提示一次，不再对每只剩余候选提示“买不起一手”；“策略说明”的“每天怎么用”加了这一步。
- 测试：`test_dipbuy_portfolio.py`（13 项）、页面 2 项，相关 69 项全过。

## 第七十三次：公告类风险过滤——数据不够，先向数据侧提回补需求（未改代码）
- 内容：要测“买入前出现立案、风险警示、保留审计意见等公告的票排除后 D 会怎样”，但数据湖里的巨潮公告目录只有 2026-09-17 以后，没有历史，无法回测；业绩预告、质押、财务条件那几项以前都试过（§25、§91–§92），证据弱或命中率低。已写数据需求 `docs/reference/data-requests/20261007-历史公告目录回补需求.md`：全部 A 股（含 290 只退市股）2010 年起的公告标题与时间，优先退市股；并预先登记检验方案和采用标准（年化至少 +1 点、2020 年前后同向、剔除笔数不超过 15%），数据到了再测。


## 第七十四次：大盘自身位置（分位 / 离高点回撤）能否当过滤条件（研究，未改产品代码）
- 内容：D / D1（含退市股，产品输入）上测 6 个大盘位置指标（500 / 1250 日分位、离 250 日高点、离历史高点、离 250 日均线、前 60 日涨跌）。分位、均线、历史高点、前 60 日都分不出好坏且各时期方向不一致；只有“大盘离 250 日高点不到 6%时三层闸门关闭”过了第一关（D 年化 +15.9% → +18.2%，D1 +18.3% → +20.4%），但增益全部来自 2021–2023 三年，阈值不单调（10% 反而更差），试了很多变体，不进默认规则；可作为参考信息显示并交给前向跟踪验证。
- 文件：低频抄底档案 §101；`scripts/research/lowfreq_dip/` 新增 `grp63a.py`、`grp63b.py`、`grp63c.py` 与 `grp63_D.txt`、`grp63_c.txt`、`grp63_years.txt`。


## 第七十五次：大盘位置过滤的窗口 / 阈值扫描与安慰剂检验（研究，未改产品代码）
- 内容：§101 的“离 250 日高点”放开成 129 个组合（近高点 11 窗口 × 8 阈值、高于均线 5 × 5、水平分位 4 × 4），D 和 D1 都跑，并用打乱大盘走势的安慰剂（21 次）检验。结论：窗口不重要，阈值才重要——离近 W 日高点不到 3%–5% 时关闭闸门，W 从 40 到 1000 的 20 个组合全部变好，D 多约 +1.5 ~ +3 点年化（≈ +18.5%），D1 多约 +1.5 ~ +3 点（≈ +21%），回撤不变；最好一个组合（+5 点）不比运气好多少，“成片有效”则不是运气（真实变好的组合 67 个，安慰剂中位 15）；增益几乎都来自 2020 年后的轮动市；`above_ma` 的最高值来自 2015 年单一事件。建议做成默认关闭的可选开关并让前向跟踪验证，不进默认规则。
- 文件：低频抄底档案 §102；`scripts/research/lowfreq_dip/` 新增 `grp64.py`、`grp64b.py`、`grp64p.py`、`grp64_an.py` 与 `grp64_D.txt`、`grp64_D1.txt`、`grp64_placebo.txt`、`grp64_D.json`、`grp64_D1.json`。

## 第七十六次：近高点过滤做成默认关闭的可选开关 + 逐年对比（产品，默认规则未变）
- 内容：`FusionConfig` 新增 `near_high_on`（默认关）、`near_high_window`（120）、`near_high_pct`（5%）；`fusion.build_inputs` 出口统一过滤，新增 `market_index`、`near_high_gap`、`with_near_high_filter`，`FusionInputs.raw_any_gate` 记录过滤前的信号日；当日信号新增 `market_position`。关着时配置哈希不变（`50af776c23a6`）。
- 页面：“策略 D”标签新增指标“大盘离近 120 日高点 X%”和“近高点过滤”复选框；开关只影响“明天的计划”和“我的持仓”（持仓计划里会说明被挡掉），回测和前向记录仍按原规则；“策略说明”补了一句。
- 研究：§103 给出 D / D1 加 / 不加的逐年收益（D 15.9% → 18.8%，D1 18.3% → 21.3%，回撤不变；增益集中在 2013、2021–2023），并说明预期增益只有 +1.5 到 +3 点、为什么默认不开、为什么选 120 日。
- 测试：融合 4 项、持仓 1 项、页面 1 项，相关测试全过。
- 文件：低频抄底档案 §103；`scripts/research/lowfreq_dip/` 新增 `grp65.py`、`grp65_D.json`、`grp65_D1.json`、`grp65_table.txt`。

## 第七十七次：策略 D2 = D1 + 近高点过滤（产品）
- 内容：把近高点过滤命名为 **D2 = D1 + 近高点过滤**（大盘离近 120 日高点不足 5% 不开新仓），作为“策略 D”标签里的第三个可选策略（D / D1 / D2），各有各的回测和前向台账。取消第七十六次里的复选框方案。
- 代码：`fusion.d2_config()`、`config_for('D2')`、`VARIANT_NAMES['D2']`、`variant` 属性；`tracker` 新增台账 `fusion2`（`dip_fusion2_forward.json`）；`autorecord` 的记录类型加入 `fusion2`（现在每天记 D、D1、D2、A、B 五本）；页面选择器、介绍、“我的持仓”跟随 D2；“策略说明”加了 D2 一节和结果行。D、D1 的配置和哈希不变，已有前向记录不用动。
- D2 回测（含退市股）：+21.3% / 夏普 0.97 / 最大回撤 −36.2% / 终值 36.2×；信号日 1033 天。样本内，真实预期比 D1 多 1.5 到 3 个点。
- 测试：融合、自动记录、页面（D2 作为第三个变体，独立台账）、策略说明，相关 121 项全过。

## 第七十八次：D / D1 / D2 的最长回撤时间（研究，未改产品代码）
- 内容：净值从前高到再创新高的水下时间。最长一段都是 2008-05 开始的那次：D 764 个交易日（约 3 年 1 个月）、D1 / D2 363 个交易日（约 1.5 年）；去掉 2008，D 最长 386 天、D1 269 天、D2 281 天。D2 没有缩短水下时间。截至 2026-09-30 三者都在前高下面约 7%。
- 文件：低频抄底档案 §104；`scripts/research/lowfreq_dip/` 新增 `grp66.py`、`grp66_D.json`、`grp66_D1.json`、`grp66_D2.json`。

## 第七十九次：水下时间长的几段，大盘同期怎么走（研究，未改产品代码）
- 内容：D / D1 / D2 水下超过 150 个交易日的几段，对照等权全市场指数。3 段是大盘大跌或阴跌（2008、2011–12、2018，策略跌得比指数少），另外 3 段是指数没怎么跌甚至在涨、策略落在水下（2013-11 → 2015，指数同期 +148%；2016；2025-04 → 2025-12，指数 +30%）——单边上涨行情里策略落后。
- 文件：低频抄底档案 §105；`scripts/research/lowfreq_dip/` 新增 `grp67.py`、`grp67.json`。

## 第八十次：D2 闲置资金放宽基 ETF（带 200 日线开关）补“大盘一路涨跟不上”（研究，未改产品代码）
- 内容：D / D2 的闲置资金放沪深300 / 中证500 / 中证1000（各自带 200 日线开关）。落后段补回来了（D2 的 2013-11 → 2015-01 从 +1.7% 到 +51%，2025-04 → 12 从 +0.1% 到 +16%），但最大回撤从 −33% 加深到 −39%；2013-02 起年化 +24.0% → +26.7%，2016-09 起几乎没有增益（+26.2% → +26.6%），夏普两个窗口都下降；增益靠 2014–2015 一次性行情；中证500、中证1000 比沪深300 差。不进产品。
- 文件：低频抄底档案 §106；`scripts/research/lowfreq_dip/` 新增 `grp68a.py`、`grp68b.py`、`grp68.txt`、`grp68.json`（`grp68_D.npz`、`grp68_D2.npz` 为中间数据，不提交）。

## 第八十一次：B 层按申万行业看哪些触发后收益差（研究，未改产品代码）
- 内容：D / D2 的 B 层成交按行业归类。国防军工在两个口径、前后期都较差（按段均值 −8%，胜率 12%，但只有 4–5 段）；环保、基础化工、煤炭也偏差但前后期不稳；用 2018 年前挑最差 5 个行业做样本外检验，D 方向对、D2 方向反，所以不建议按行业剔除，最多把国防军工做成默认关闭的黑名单选项让前向记录验证。
- 文件：低频抄底档案 §107；`scripts/research/lowfreq_dip/` 新增 `grp69.py`、`grp69_an.py`、`grp69_D.txt`、`grp69_D2.txt`、`grp69_D.json`、`grp69_D2.json`、`grp69_an_D.json`、`grp69_an_D2.json`。

## 第八十二次：把 B 层里表现差的行业关掉的回测（研究，未改产品代码）
- 内容：B 层候选里剔除国防军工 / 环保 / 煤炭 / 基础化工 / 家用电器 / 美容护理 / 房地产（由小到大四组）。样本内 D +15.9% → +17.0%～+19.9%、D2 +21.3% → +22.5%～+24.9%，回撤基本不变；样本外（2018 年前挑、2018 年后看）D +2.1 点、D2 −0.4 点，不稳定；随机对照说明样本内的好看主要是事后挑最差的结果。结论：不剔除行业，最多把国防军工做成默认关闭的黑名单。
- 文件：低频抄底档案 §108；`scripts/research/lowfreq_dip/` 新增 `grp70_build.py`、`grp70.py` 与 `grp70_*.json`。


## 第八十三次：账户表现差的 B 层行业共性分析（研究，未改产品代码）
- 内容：对比 D / D2 账户里表现差的 6 个行业（国防军工、环保、煤炭、基础化工、家用电器、美容护理）、房地产和好的 8 个行业。差行业的成交买后 5/10 日没有反弹、20 日内最大浮亏约 −10%（好行业 −3%），个股和行业的 250 日趋势为负，触发时参与成分股数少（中位 22 vs 55）；但行业整体 20 日反弹差距不大（+3.4% vs +4.3%），账户差主要来自在这些行业里挑到的个股。后续可试个股层规则，需样本外验证，未做。
- 文件：低频抄底档案 §109；`scripts/research/lowfreq_dip/` 新增 `grp71.py`、`grp71_an.py`、`grp71.txt`、`grp71_trades.json`、`grp71_indlevel.json`、`grp71_static.json`。

## 第八十四次：B 层加个股层规则的回测（研究，未改产品代码）
- 内容：B 层候选池加条件：个股 250 日趋势、行业 250 日趋势、行业成分股数下限。前两类基本没用；成分股数 ≥ 30 在 D 上年化 +15.9% → +19.3%、回撤 −42% → −38%，D2 上 +21.3% → +22.7%、回撤 −36% → −33%，阈值 20–40 都有效，增益集中在 2008 / 2011 / 2015 / 2018 四个大跌年；样本外（2018 年前选、后看）D +2.5 点、D2 +0.1 点；行业对调的随机对照只排第 89–95 分位。不建议直接并入 D2，最多做成默认关闭选项让前向记录验证。
- 文件：低频抄底档案 §110；`scripts/research/lowfreq_dip/` 新增 `grp72.py`、`grp72.txt`、`grp72_named_*.json`、`grp72_ngrid_*.json`、`grp72_permn_D2_30_1.json`。

## 第八十五次：差行业为什么差的拆解（研究，未改产品代码）
- 内容：D 的 B 层成交拆成行业涨跌与个股超额：差 6 个行业账户 −6.0%，其中行业买后继续跌 −4.7%、个股超额只有 −1.3%；亏损集中在少数几段（2018 年占 38.5%，2010–2013 约 49%，亏损超 15% 的 15% 笔贡献 42%），成交集中在段的第 0 天。题材退潮（此前涨幅、离高点距离）、个股小票 / 退市这几个假说都没有得到数据支持。更正 §109 中“主要是挑错个股”的说法。
- 文件：低频抄底档案 §111；`scripts/research/lowfreq_dip/` 新增 `grp73.py`、`grp73b.py`–`grp73f.py`、`grp73.txt`、`grp73_rows.json`。

## 第八十六次：事前过滤“买进去后行业继续跌”的行业（研究，未改产品代码）
- 内容：测了两类过滤：①行业止跌确认（当天涨 / 近 3 日涨 / z 回升 / 离 5 日低点），②按行业历史成交结果自适应拉黑。止跌确认对 D、D2 都没有增益（D +13.3~+16.5，D2 +17.9~+20.7，基线 15.9 / 21.3）；自适应黑名单（用此前全部段）D +1.8~+2.4、D2 +1.4~+2.1，但回撤加深 1~2 点、增益多在 2018 年前；最好的仍是“行业成分股数 ≥ 30”。结论：没有稳定的事前行业过滤，最多把成分股数 ≥ 30 做成默认关闭选项让前向记录验证。
- 文件：低频抄底档案 §112；`scripts/research/lowfreq_dip/` 新增 `grp74.py`、`grp74.txt`、`grp74_named_D.json`、`grp74_named_D2.json`。

## 第八十七次：行业综合指数大趋势过滤的回测（研究，未改产品代码）
- 内容：B 层候选加行业综合指数（成分股等权）的大趋势条件。均线之上类条件太苛刻（120 日线之上只剩 11% 候选，年化下降）；宽松条件有效，最好的是行业指数近 250 日涨跌 ≥ 0：D +15.9% → +18.4%、D2 +21.3% → +22.5%（回撤 −36% → −33%），随机对照 D 排第 98 分位、D2 第 94 分位；但 2018 年前没有增益，分年好 9 年差 7 年，增益集中在 2018、2021、2011、2025–26；与成分股数 ≥ 30 不叠加。不建议并入 D2。
- 文件：低频抄底档案 §113；`scripts/research/lowfreq_dip/grp74.py`（新增 trend / trendperm 模式）、`grp74.txt`、`grp74_trend_D.json`、`grp74_trend_D2.json`。

## 第八十八次：行业指数 250 日趋势过滤与拉黑 7 个差行业的对比（研究，未改产品代码）
- 内容：趋势过滤（近 250 日涨跌 < 0 不买）拦掉 D 的 B 层 54% 的成交、拉黑 7 个行业拦 27%；拉黑拦的坏单有 70% 同时被趋势过滤拦到，趋势过滤拦的单里只有 35% 属于这 7 个行业，多拦了交通运输、建筑装饰、建材、有色等好行业的单。指数在 250 日线之下不买则拦 72%，被拦的平均为正，不可取。
- 文件：低频抄底档案 §114；`scripts/research/lowfreq_dip/` 新增 `grp75.py`、`grp75.txt`。

## 第八十九次：更细的行业长期趋势过滤（持续阴跌 vs 暴跌）（研究，未改产品代码）
- 内容：试了趋势效率、下跌日占比、深跌豁免、创新低占比等更细的“长期下跌”判断，都没有超过简单的“行业综合指数近 250 日涨跌 ≥ 0”（D +18.4%、D2 +22.5%）；深跌豁免没有增益且让回撤回到不过滤的水平。“区分持续阴跌与暴跌”假设不成立。
- 文件：低频抄底档案 §115；`scripts/research/lowfreq_dip/grp74.py`（新增 quality 模式）、`grp74.txt`、`grp74_quality_D.json`、`grp74_quality_D2.json`。

## 第九十次：这些差行业“不适合策略”的原因检验（研究，未改产品代码）
- 内容：直接用行业综合指数检验差行业是否更偏趋势（跌了接着跌）。20 日自回归斜率 31 个行业中 30 个为负，差 7 个行业平均 −0.062，好 8 个 −0.046；触发后反弹溢价差 7 +1.7%、好 8 +2.4%，环保 +3.8%、房地产 +2.8%、国防军工 +2.4% 都不差，只有煤炭、钢铁、美容护理几乎没有。账户在差行业 189 个触发段里只买了 37 段（3% 的触发日），买到的段行业后续平均 +1.7%，没买的段 +5.9%。结论：行业层面没有稳定的“不适合”理由，亏损集中在少数被买到的大跌段，不支持按名字拉黑。
- 文件：低频抄底档案 §116；`scripts/research/lowfreq_dip/` 新增 `grp76.py`、`grp76.txt`、`grp76.json`。

## 第九十一次：账户在差行业买到的几段为什么偏差（研究，未改产品代码）
- 内容：按账户能否买入把行业触发日分类：97% 的触发日没有买（名额满约 60%，名额有但没买成约 35%，买了约 3%）；买到的是触发段初期（行业 z 均值 −1.66，没买的 −1.9），差 7 个行业初期买入后行业后续 20 日 −3.3%、没买的日子 +3.5%，好 8 个没有差别。行业 z 越深后续反弹越强（差 7：+2.2% → +11.0%），但回测里把 B 层改成 z ≤ −1.75 ~ −2.5 才买，D 年化 +15.9% → +14.2% ~ +15.1%，D2 +21.3% → +18.0% ~ +18.3%，没有改善。结论：买在恐慌初期是部分原因，账户挑的个股吃不到行业层面的反弹仍未查清。
- 文件：低频抄底档案 §117；`scripts/research/lowfreq_dip/` 新增 `grp77.py`、`grp77b.py`、`grp77.txt`，`grp74.py` 新增 zthr 模式、`grp74_zthr_D.json`、`grp74_zthr_D2.json`。

## 第九十二次：账户在差行业买到的是“行业孤立恐慌”（研究，未改产品代码）
- 内容：同日比较显示 E6 候选池≈行业全成员，按 20 日跌幅排序的前 10 只比行业平均高 1.5~1.7 点（选股有效）；账户买了的差 7 个行业触发日里整个行业都在跌（−3.3%）。按同日触发行业数分档：16 个以上（市场性恐慌）后续 +5.6%，账户一天都没买；1~3 个（行业孤立恐慌）后续只有 +0.8%（差 7 个行业 −1.9%），却占 B 层成交的 93%。回测里按广度过滤不能提升年化（D ≥6 +16.4%，D2 ≥6 +19.8%）。结论：差行业的主因是 B 层几乎只买行业孤立恐慌，行业特有消息 / 政策主导时反弹弱；没有简单的过滤能转化为收益。
- 文件：低频抄底档案 §118；`scripts/research/lowfreq_dip/` 新增 `grp78.py`、`grp78b.py`、`grp78.txt`、`grp74_breadth_D.json`、`grp74_breadth_D2.json`，`grp74.py` 新增 breadth 模式。

## 第九十三次：让 B 层买到市场性恐慌的回测（研究，未改产品代码）
- 内容：广度 ≥ 16 的市场性恐慌日总仓位 100%（A、C 层占满上限），B 层买不到是仓位上限所致。改优先级（B>A>C、A>B>C）或权重（A、C 降到 4–5%，B 升到 4–5%）后：D +13.8%~+16.0%（基线 15.9%）、D2 +19.5%~+20.7%（基线 21.3%），回撤多数恶化到 −39%~−52%。B 在市场性恐慌里的那些单与 A、C 是同一场反弹，没有净增益。结论：B 层相对 A、C 层的边际价值偏低，该审视 B 层本身而不是黑名单。
- 文件：低频抄底档案 §119；`scripts/research/lowfreq_dip/` 新增 `grp79.py`、`grp79.txt`、`grp79_D.json`、`grp79_D2.json`。

## 第九十四次：各层边际贡献与优先级（研究，未改产品代码）
- 内容：去掉 B 层 D −1.2、D2 −3.0 点（撤回“B 层边际价值偏低”）；去掉 A 层反而 D +1.7、D2 +2.1 点（D2 终值 36.2× → 49.6×），C 层是最强一层。C>A>B 的优先级结果与去掉 A 完全相同，A 权重改成 4%/2.5% 也不变——C 在前时 A 一笔也买不到。结论：A 层在现框架里只是抢占仓位且选股不如 C；“C 层优先”是比任何行业过滤都大的改进，但仍是样本内，需新变体和前向记录验证。
- 文件：低频抄底档案 §120；`scripts/research/lowfreq_dip/` 新增 `grp80.py`、`grp81.py`、`grp80.txt`、`grp80_D.json`、`grp80_D2.json`、`grp81_D.json`、`grp81_D2.json`。
- 更正：“C 优先 / 去掉 A”已在 §88 测过（当时 +18.2% → +19.8%，P≈0.02，结论“差距在噪声边缘，D 暂不改”）；§120 是在含退市股、扣成本口径下的重复检验，结论同方向，不是新发现。

## 第九十五次：B 层只在 A 触发时（或触发后若干天内）才买（研究，未改产品代码）
- 内容：A 当天触发时 B 买不到（A 触发日 96% 同时是 C、B 触发日，仓位被 A、C 占满），等于去掉 B；放宽到 A 触发后 5/10/20 天内，B 单笔平均从 +1.7%/+2.8% 升到 +3.2%~+5.5%，但成交由 1700 笔降到 200~400 笔：D +16.2%~+17.4%（基线 15.9%），D2 +19.7%~+20.4%（基线 21.3%），最大回撤好 3~4 个点。整体没有稳定收益，不建议改。
- 文件：低频抄底档案 §121；`scripts/research/lowfreq_dip/` 新增 `grp82.py`、`grp82.txt`、`grp82_D.json`、`grp82_D2.json`。

## 第九十六次：D3（D2 + C 优先）再剔除差行业（研究，未改产品代码）
- 内容：D3 + 剔除 S1~S4：+23.4% → +24.2% / +25.1% / +25.2% / +26.3%（终值 49.6× → 76.7×），与 C 优先大体可叠加；但样本外（2018 年前挑最差 4 个行业、2018 年后看）D3 为 −1.7 点、原优先级 −0.3 点，随机剔除对照的“高于随机”是事后挑选的必然结果。不建议加行业黑名单，D3 如做只加 C 优先。
- 文件：低频抄底档案 §122；`scripts/research/lowfreq_dip/` 新增 `grp83.py`、`grp83.txt`、`grp83_named_D2.json`。

## 第九十七次：策略 D3 = D2 + 层优先级 C > A > B（产品）
- 内容：新增“策略 D”标签里的第四个变体 D3：在 D2 基础上，钱不够时三层的先后由 A > C > B 改成 C > A > B（A 触发时 C 必触发且候选覆盖 A，所以 A 层基本不买，等同去掉 A 层）；**不加行业黑名单**。独立回测、独立前向台账，D / D1 / D2 不变。
- 代码：`FusionConfig.priority`（'ACB' 默认 / 'CAB'）与 `order` 属性，`simulate_fused` / `latest_fusion_signal` / `portfolio.plan_operations` 改用 `cfg.order`；`d3_config()`、`config_for('D3')`、`VARIANT_NAMES['D3']`；默认优先级时 `hash()` 不带该字段，D / D1 / D2 哈希与已有台账不变；`tracker` 新台账 `fusion3`（`dip_fusion3_forward.json`）；`autorecord` 每天记六本（D、D1、D2、D3、A、B）；页面选择器、介绍、回测配置行、“我的持仓”、“策略说明”都加 D3。
- D3 回测（含退市股、扣成本）：+23.4% / 夏普 1.01 / 最大回撤 −36.9% / 终值 49.6×（2018 前 18.2%、后 29.6%），D2 为 +21.3% / 0.97 / −36.2% / 36.2×。样本内；同方向 §88 测过、结论是噪声边缘，§120–§122 的复测用同一份历史，需前向记录验证。
- 注意：研究脚本里 `fusion.ORDER = ...` 的写法在新引擎里不再改优先级（读 `cfg.priority`），复跑要用 `replace(cfg, priority='CAB')`。
- 文件：低频抄底档案 §123；`scripts/research/lowfreq_dip/grp84.py`、`grp84.txt`、`grp84.json`。
- 测试：融合、持仓、自动记录、页面、策略说明等相关 123 项全过。

## 第九十八次：D3 逐个行业剔除与前后半段验证（研究，未改产品代码）
- 内容：D3 的 B 层逐个剔除 31 个行业：最好的房地产 +1.12 点、国防军工 +0.86 点，其余多在 ±0.4 内，非银金融等剔了反而变差（−1.1）；单行业增益在 2018 前后两半段的相关系数 −0.02，没有延续性；一半挑另一半验证，K≥5 时前→后为 −3.2 点；{房地产, 国防军工} 同剔样本内 +1.85 点，但与“从 31 个噪声里挑最好两个”的期望（约 +1.8）基本一致。结论：不加行业黑名单，最多作为默认关闭的可选项，等前向记录。
- 文件：低频抄底档案 §124；`scripts/research/lowfreq_dip/` 新增 `grp85.py`（single / cross / pair）、`grp85*.txt/json`、`grp85b.py`（误建占位）。

## 第九十九次：策略 D4 = D3 + B 层行业黑名单（产品）
- 内容：新增“策略 D”标签里的第五个变体 D4：在 D3 基础上，B 层候选里不买黑名单行业（目前房地产、国防军工）的股票；A、C 层和闸门不受影响。独立回测、独立前向台账，D3 保留作对照。另测了在这两个基础上再加第三个行业：最大增益只有 +0.54 点（钢铁），前后半段增益相关 −0.30，名单不再扩。
- 代码：`FusionConfig.industry_blacklist`、`with_industry_blacklist()`、`d4_config()`、`config_for('D4')`、`VARIANT_NAMES['D4']`；黑名单为空时哈希不变（D / D1 / D2 / D3 的哈希和已有台账不变）；新台账 `fusion4`；自动记录改为七本；页面选择器、介绍、配置行、“我的持仓”、策略说明都加 D4。
- D4 回测（含退市股、扣成本）：+25.2% / 夏普 1.08 / 最大回撤 −36.7% / 终值 65.5×（D3 为 +23.4% / 1.01 / −36.9% / 49.6×）。样本内；行业是看过前后半段结果后挑的，增益与噪声下挑最好两个的期望相当，真实预期按 0 到 +1 点估计。
- 文件：低频抄底档案 §125；`scripts/research/lowfreq_dip/` 的 `grp85.py` 加 `add` 模式，`grp85_add_D3.txt/json`，`grp84.py` 加 D4。
- 测试：融合、持仓、自动记录、页面、策略说明等相关 127 项全过。

## 第一百次：公告类风险过滤的预先登记与检验（研究，未改产品代码）
- 内容：历史公告目录（退市股全量 + 16 个风险关键词，全市场）READY 后，按 §126（跑之前先写进档案并推送）的规则检验：信号日前 60 / 120 个交易日出现立案处罚、风险警示、非标审计意见（严）及再加监管问询、诉讼仲裁（宽）的股票从候选里剔除，在 D、D1（主）与 D2~D4（参考）上重跑。4 个组合全部不满足采用标准：D 最多 +0.2 点、D1 全为负；2020 年前变差、2020 年后变好，方向相反；被剔除的成交平均收益并不更差（多数组合里高于保留的：D 的 S120 / B60 / B120 为 +3.5%~+3.8% 对 +2.4%~+2.6%，D1 为 +3.9%~+5.8% 对 +2.8%~+2.9%）；买到的退市股只有 11%~30% 被命中。结论：退市风险作为策略成本，不加公告过滤。
- 文件：低频抄底档案 §126（预先登记）、§127（结果）；`scripts/research/lowfreq_dip/grp86.py`、`grp86.txt`、`grp86_cache.json`、`grp86_prep.json`、`grp86_flags.npz`。

## 第一百零一次：广度 / 波动 / 成交额状态过滤的预先登记与检验（研究，未改产品代码）
- 内容：回应用户转来的外部点评（市场状态 × 策略、多状态变量）。五档 z × 选股策略已在 §30 / §32 / 20261005 测过（超额只在恐慌 / 偏弱，动量与追涨类无效）；本次测了没测过的另一半——用广度（20 日 / 5 日下跌占比）、波动放大、放量、5 日下跌速度区分“恐慌性下跌”和“普通下跌”，15 个规则（§128 先登记并推送），在 D、D2 上重跑。事件层方向都对（满足条件的成交均值更高），但账户层 30 个结果全部低于基线（D 最多 −2.0 点，D2 最多 −4.7 点）：过滤砍掉大半闸门日，空仓日只拿闲置收益。结论：不加状态过滤；部分规则只是以更低暴露换更浅回撤。
- 文件：低频抄底档案 §128（预先登记）、§129（结果）；`scripts/research/lowfreq_dip/grp87.py`、`grp87.txt`、`grp87_events.txt`、`grp87_cache.json`、`grp87_feat.npz`。

## 第一百零二次：用广度 / 波动 / 成交额决定仓位大小（研究，未改产品代码）
- 内容：回应“按恐慌程度调仓位”：先更正了“没测过”的说法（§63 第 3 项已测 z 深度调仓位，变差），再按 §130（先登记并推送）测了新变量版本：恐慌计数 p（广度 / 波动 / 放量 / 下跌速度）决定新开仓位倍数，4 个方案在 D、D2 上都不满足采用标准。UP（p≥3 时 ×1.5）D +1.5 点、D2 +0.7 点且后半段为负；其余方案 D2 为负、2018 年后一致变差。平均仓位仅约 35%，100% 上限只在最恐慌的少数日子被顶满，加仓空间很小。结论：不按状态变量调仓位。
- 文件：低频抄底档案 §130（预先登记）、§131（结果）；`scripts/research/lowfreq_dip/grp88.py`、`grp88.txt`、`grp88_cache.json`。

## 第一百零三次：账户回撤熔断（研究，未改产品代码）
- 内容：按 §132（先登记并推送）测 D、D2 的账户级回撤熔断：5 个方案（减半 ×2、暂停 ×3）全部不满足采用标准。减半型回撤只改善 0.6~1.8 点、年化却丢约 1 点；登记的三个暂停方案因“回撤回不到解除线就永远不解除”被锁死在场外 40%~80% 的时间，是规则设计缺陷，已在 §133 明说。事后补充 P4（暂停 20 日、期满以当时净值重置高点）：D 回撤 −41.9% → −32.8%、年化 −2.9 点，D2 回撤 −36.2% → −32.6%、年化 −2.2 点，夏普下降，且 D 的回撤改善全部来自 2008 年一个事件。结论：不加熔断，回撤作为策略成本；想降回撤更稳妥的办法是控制总仓位上限（风险偏好，未测）。
- 文件：低频抄底档案 §132（预先登记）、§133（结果）；`scripts/research/lowfreq_dip/grp89.py`、`grp89.txt`、`grp89_cache.json`。

## 第一百零四次：手机版（只读网页 PWA，数据加密后推到自己的服务器）
- 内容：策略工作台的“今日信号 / 前向跟踪 / 我的持仓 / 说明”做成手机网页（可添加到 iPhone 主屏幕，全屏像 App）。电脑上的牛牛每次数据变新、台账记完后，把七本信号、前向台账（含净值曲线）和持仓清单（D～D4 各一份计划）算成一份快照，**在本机用 AES-256-GCM 加密**（口令经 PBKDF2-SHA256 30 万次迭代派生密钥）后推到服务器；网页下载密文，在手机上用口令解密显示。服务器上只有静态页面和密文，看不到信号和持仓。
- 只读：手机页没有任何写入；持仓仍然只在电脑上录入。电脑上改了持仓（录入、删除、清到期、记入买单、改总资产）会在后台立即重推一次。
- 推送失败（断网等）不影响台账记录，也不算“做完”，30 分钟后的下一次检查会再试；没配置手机版时所有代码路径都什么也不做。
- 文件：`src/quantlab/dipbuy/mobile_export.py`（快照、加密、推送、命令行 setup/push/build/status）；`autorecord.run_if_new` 记完台账后调用；`strategy_bench_page.push_mobile`；`web/mobile_bench/`（index.html、app.js、style.css、sw.js 离线外壳、manifest、图标）；`scripts/mobile/deploy_mobile.py`（传页面、建 nginx 站点、certbot 申请证书，失败自动撤回）；测试 `test_dipbuy_mobile_export.py`（20）、`test_mobile_deploy.py`（4）、`test_dipbuy_autorecord.py` +3、`test_strategy_bench_page.py` +1。
- 验证：真实数据 7 秒出 69 KB 密文；Mac 上 Python 加密的真实快照在浏览器里解密成功，错误口令被拒；iPhone 尺寸浅色/深色逐页检查、无横向溢出；线上 HTTPS 无 CSP 违规、manifest 与 Service Worker 正常；断开服务器后仍可显示上次的密文快照。
- 安全边界：口令存在 `<output>/_home/mobile_passphrase`（权限 600）和手机浏览器本地存储，不进 git、不上传；推送配置在 `<output>/_home/mobile_publish.json`；服务器站点是新增的独立 nginx 配置，不改任何现有站点；页面带严格 CSP、HSTS、noindex。
- 未做：手机上写入（录持仓）、推送到手机的消息提醒、原生 iOS App。

## 第一百零五次：分行业设 B 层触发阈值（研究，未改产品代码）
- 内容：按 §134（先登记并推送）测 12 个方案：按行业自身波动分三档调阈值（6 个）、行业自己的历史分位（3 个）、软黑名单（3 个），含随机安慰剂。**按波动分档、按自身分位全部不满足采用标准**：偏离统一的 −1.5，往严往松通常都变差；分位阈值最差（−1.7 到 −4 个点）。软黑名单形式上通过，但登记的安慰剂对照对“事后挑最差行业”无效（§108 已指出），软版本也不优于 D4 的硬黑名单，**不采用、不新增变体**。
- 文件：低频抄底档案 §134（预先登记）、§135（结果，含对登记规则缺陷的说明）；`scripts/research/lowfreq_dip/grp90.py`、`grp90.txt`、`grp90_cache.json`。


## 第一百零六次：手机页首页改成「市场概览」
- 内容：手机页新增并默认打开「概览」：①现在的下跌恐慌程度（大盘 z 六档 + 历史分位 + 当天广度）；②7 本账有没有触发、持仓有没有到期；③A/C/B 三层离触发线还差多少、近 3 天走近还是走远；④规则推演（大盘连跌 1/3/5 天每天要跌多少才触发，用策略同一套公式）和历史类比（大盘恐慌层历史触发频率、触发后 20 日表现）；⑤按规则生成的关注清单（最近的层/行业、近高点过滤、休市、数据新鲜度）。底栏改为 5 个标签，每次打开从概览开始。
- 说明：“情绪”指策略看的 z，不是涨停板情绪——涨停板情绪库（`trading/market_sentiment`）只更新到 9-16，没有每天更新，所以没接入；推演和历史类比都不是预测。
- 文件：`src/quantlab/dipbuy/mobile_overview.py`（新）、`mobile_export.py`（快照加 `overview`）、`web/mobile_bench/{app.js,style.css,sw.js}`、`tests/test_dipbuy_mobile_overview.py`（17 个）。

## 第一百零七次：涨停板情绪库恢复每日更新，并接入手机概览
- 原因：情绪库（`trading/market_sentiment`）停在 9-16——调度器 9-16 授权启用后一直没跑过：后台任务 `com.niuniu.evidence-archive` 从没安装（无状态文件），且 9-17 起缺全市场日线快照（回溯日线接前瞻日线要求每个交易日都有快照，缺一天整个构建失败）。
- 处理（用户 10-10 确认）：①补抓 9-17～10-09 共 11 个交易日的 DailyMarket 快照（Baostock 按日取，抓取时间照实记录，research_only；这是对 9-16 授权里“不补历史”的一次性例外，调度器本身仍不补历史）；②重抓前瞻参考快照；③重建事件库和情绪库到 10-09；④`--install-agent` 装上 launchd 任务（每 10 分钟 tick，收盘后 15:40 起抓证据、18:00 日线、18:10 重建情绪库）。
- 手机概览新增「涨停板情绪」卡片（温度、阶段、涨跌停、最高连板、炸板率、昨日涨停今日均涨、近 10 日温度曲线）；库日期不是最新交易日就只提示、不显示。`mobile_overview.limit_board_view`，测试 +3。
- 注意：该任务依赖 Mac 登录、联网、外置盘挂载；睡眠期间不跑，醒来后在收盘后窗口内补做。长期休眠错过的交易日不会被自动补上，需要再手动补一次。

## 第一百零八次：每日流水线改成后台自动跑（不开牛牛也跑）
- 用户 10-11 要求：按数据采集的先后顺序，整条链不依赖客户端。此前只有证据归档（18:00 后）是独立后台任务；值班程序（盘中记录器、15:45 通达信部分、16:30 起收盘后更新并封存）随客户端启停，7 本信号台账和手机推送也只在客户端开着时由定时器触发。
- 链路与顺序（上游不完成，下游不开始）：①值班程序 `scripts/collect/scheduler.py`（逻辑、授权、单实例锁一字未改）→ ②证据归档 `com.niuniu.evidence-archive`（已有）→ ③新增 `quantlab.agent.dip_daily_cli --tick`：`daily_close_early` / `daily_close_update` 有一个在跑就等；都不在跑时调 `autorecord.run_if_new`（面板指纹变了才记 7 本台账并推手机）；面板没变但涨停板情绪库更新了（②比①晚）时再推一次手机，让概览的涨停板情绪是新的。
- 两个新 LaunchAgent（均每 5 分钟拉一次、登录即启动）：`com.niuniu.duty-scheduler`（`--run-duty`：读 .env 后运行值班程序，不带 `--parent-pid`，所以不随客户端退出；已有值班程序时立刻退出，客户端关了由它接手）、`com.niuniu.dip-daily`（`--tick`）。安装：`python -m quantlab.agent.dip_daily_cli --output artifacts --install`。
- `autorecord.run_if_new` 加了非阻塞文件锁 `_home/dip_autorecord.lock`：客户端定时器和后台任务同时检查时只有一个在做，另一个当没事做；进程退出锁自动释放。
- 测试：`tests/test_dip_daily_cli.py`（11 个：数据任务在跑时等、干净完成才记情绪库标记、情绪库更新后只补推一次、开关、文件锁、.env、LaunchAgent 配置）。相关 84 个全部通过。
- 限制：Mac 睡眠、合盖、关机或外置盘没挂载时，所有后台任务都不跑；醒来后值班程序在窗口内补做当天（最多回看 7 天），更久的缺口需手动补。本次没有改任何系统设置。

## 第一百零九次：交付《牛牛诞生记：策略研究全档案》动画视频（文档/交付，未改产品代码）

- 缘起：用户要求把“系统诞生过程、全部策略研究过程、哪些策略看起来能赚钱其实不能及原因、什么策略能赚钱及原因、未来研究方向”做成生动讲解的动画视频。
- 交付物：`artifacts/system-story-video/牛牛诞生记_策略研究全档案.mp4`（13 分 33 秒，1280×720@30fps，H.264+AAC，约 47MB；41 个场景、7 章，中文旁白由 macOS TTS 生成，画面为离线 HTML5 动画）。生成源码在 `artifacts/system-story-video/src/`（剧本 `script.json`、时间轴 `timeline.json`、动画模板与场景、逐帧渲染与合成脚本），`artifacts/` 不进 Git。
- 内容结构（全部数字取自档案原文）：①诞生：因子实验平台→AI 研究助手→Trading Desk/Playbook Lab→自主研究线 AR→数据底座（Baostock 5,215 只、TDX 三机、主库 62,915,859 行）；②方法论：预登记、候选全集（含正裕工业失败样本）、样本内外分割、Holm 多重校正、QM50 原始规格绑定、成交模型与三层证据分界；③打板幻觉：`limit-board-exec-v1` S1–S7（连板逆向选择、冰点不显著、炸板次日为负、当日打板保守 −9.67%/乐观 −2.22%）；④追涨与贪婪幻觉：11 买点×10 卖点全负、805 格扫描、231 因子×5 状态（仅恐慌态有选股 alpha、ALPHA85 聚类假象）、RC1 相关不等于因果、牛牛自提三候选因子；⑤恐慌抄底：z≤−1.5 信号、E6（年化 +10.2%/夏普 0.70/回撤 −28%、选股 alpha +7.3pp）、行业恐慌与成交额五分位（零假设对照 +12%）、D–D4 融合（样本内 +18.2%~+25.2%）、β0.41/α≈+13.9%、容量与执行验证；⑥优化陷阱：状态过滤 30 个账户层结果全部低于基线、仓位调节与回撤熔断失败、公告过滤与行业黑名单不满足标准、滚动选优跑不赢固定规则、安慰剂检验；⑦未来方向：F22–F27 数据治理路线、公告过滤重测与动量买最低待独立复算、打板细分、退市股面板/β 中性化/冲击成本、日内做T、P13-B1、后台自动化运行。
- 边界：视频中 equity 曲线为示意形状，画面已标注“曲线为示意、数字为档案值”；样本内结果带“样本内”提示；视频不构成收益承诺、不产生新研究结论，也不改变任何档案中已有的资格与结论措辞；TTS 旁白为文稿转写，逐句对照过档案数字。
- 测试/验证：逐帧渲染 24,392 帧无页面错误；抽帧核对 41 个场景构图与动画时序；音频 mean −17.7dB/max −2.5dB，旁白与场景对齐；ffprobe 复核时长 813.067s。未启动可见窗口、未访问正式数据、未运行任何研究或采集。
- Git：仅本档案追加形成独立提交；普通 push 后核对远端 SHA。

## 第一百零九次：记信号不必等收盘后更新整个跑完
- 首个交易日（10-12）实测：通达信部分跑了 5 小时 42 分（周五 30 分），收盘后日常更新 21:27 才开始；周五那次从开始到结束 4 小时，其中“前复权重建”做完要 2 小时 20 分，之后的基本面 / 估值就占 1.5 小时。按原来“任何数据任务在跑就等”，信号要到后半夜才记。
- 改动：`dip_daily_cli.data_busy` 对“收盘后日常更新”只在它还没做完“前复权重建”之前才拦（日状态、日K、前复权是面板的输入）；快速更新仍要整个跑完。之后的步骤（情绪序列、ETF、基本面与估值、宏观、封存）不影响信号，不再拦。测试 +1。
- 已知：`valuation_daily_v1` 10-09 失败的原因是 sz.300085 一只股票拉取超过 120 秒（5223 只成功），数据采集器遇到一只超时就按失败收尾；属于偶发网络超时，未改采集器（按数据层“计划/授权”原则），失败的股票下次更新会补。

## 第一百一十次：R-Breaker 验证（人工验证复算）
- 用户给了一份 R-Breaker 视频整理笔记，要求验证。笔记自称不是逐字稿，所以只验证它的公式和规则：枢轴点版六条线与 BigQuant 公开文档逐条一致；另测了一个常见系数版（0.35/0.07/0.25，系数凭印象取、未对照原始出处、未调参）。
- 脚本 `scripts/research/rbreaker/`（规则引擎 `rb.py`、`run_intraday.py` 指数/ETF 日内、`run_stocks.py` A 股 T+1 个股、`run_factor.py` 区间位置因子、`stability.py`/`show.py`），测试 `tests/test_rbreaker.py`（15 个，含矩阵版与逐日状态机一致性、下一根开盘成交无未来函数）。结果和结论见 `docs/archive/intraday/2026-10-12-r-breaker-验证.md`。
- 结论：①原版在 A 股现货做不到；②指数理想化（可做空、T+0）近两年毛利为正、扣 2bp 后夏普约 1.2～1.3，但前 10 个交易日贡献 84%～103% 盈利、2025H2 起变弱、只有两年，不足以认定稳定；③个股 T+1 只做多：追突破次日跑输同时点基线 11～19bp（每年为负），杀跌失败买入也为负；④RB_position 与"按昨日振幅归一的 1 日收益"秩相关 0.95，取残差后 IC≈0，只是短期反转的另一种写法。
- 性质：用户要求的人工验证，不是牛牛助手自主研究；未改任何产品代码。结果文件在 `artifacts/research/rbreaker/`（不进 git）。

## 第一百一十一次：日线前复权做完就放行记录，不等 5 分钟线前复权
- 起因：2026-10-12 的收盘更新里“前复权重建”先做日线（约 8 分钟）再给 5 分钟线做前复权（5,224 只各重写 5 年历史，约 9 GB、70 分钟），自动记录一直卡到 5 分钟线做完。面板只读日线前复权和日状态，不读 5 分钟线（新一天的 5 分钟线本身由通达信 1 分钟线合成，早已完成）。
- 改动：`dip_daily_cli.data_busy` 在“前复权重建”这一步里读该次运行的前复权计划和日线回执，回执 `complete` 为真就不再拦；读不到回执仍按没做完处理。新增 1 个测试，`tests.test_dip_daily_cli` 15 个通过。
- 未改：`build_qfq.py apply-min5` 仍每天全量重写（可改成只重写有除权的股票，需数据侧另行批准）。

## 第一百一十二次：审查明日买入计划的资金口径（portfolio.py），结论无需改代码
- 审查意见：`plan_operations` 的 `invested` 只统计 active 持仓，明天到期要卖的回款没算成可用资金，会少买。
- 核对结果：不成立。`simulate_fused` 在信号日 t 先把 `x == t` 的持仓卖掉（现金回来）、再按 t+1 开盘买入；`x == t+1`（明天收盘才卖）的持仓买入时仍占仓位。`portfolio.py` 与此一致：已到期（overdue，明天开盘卖）不在 active、不占总仓位上限，等于已回款；明天收盘才卖的（due）仍占着。`invested` 不含 overdue 正是“卖完再买”。
- 改动：只补回归测试 `test_expiring_positions_free_cash_exactly_as_the_backtest_does`（`tests.test_dipbuy_portfolio` 16 个通过），锁住这个口径；未改产品代码。

## 第一百一十三次：收盘更新不再重复采集 1 分钟线、前复权只重算有变化的股票
- 起因：2026-10-13 快速更新（15:45）已把 1 分钟线、日K、5 分钟线、前复权、情绪序列全做完（19:46 结束，用时 4 小时），16:30 起的收盘更新又把 5,846 只 1 分钟线取一遍（约 1～1.5 小时），随后因为 Baostock 只补了十几只股票的日K，`build_qfq.py plan` 里这几个文件的 SHA 一变，整份计划作废，前复权日线 + 5 分钟（约 2 小时）重做 5,224 只。信号因此拖到午夜。
- 改动：①`data_services._plan_daily_close_update`：当天已有成功的 `daily_close_early`（成功即 1 分钟线全部取完且无失败）时，“通达信 1 分钟线”一步改为 `skip_existing`；②新增 `scripts/derive/qfq_carry.py`，`job_runner.step_qfq` 在 `build_qfq.py plan` 之后、`apply` 之前调用：旧、新计划的 builder / registry / S1 证据 / 通达信除权快照 / 策略完全一致、旧计划自校验通过、该股票 5 类输入文件 SHA 都相同、磁盘上因子与前复权文件的 SHA 仍等于旧回执时，把旧回执条目复制进新回执（5 分钟条目还要原始 5 分钟文件 SHA 与前复权 5 分钟文件 SHA 都对得上），`apply` 只重算其余的股票。沿用失败只记日志，照旧整份重算。`build_qfq.py` 本身一字未改（它的 SHA 写在计划里）。
- 测试：`test_build_qfq` 新增 2 个（沿用 + 只重算变化的；基础不一致或文件被改过时不沿用）、`test_data_services` 新增 1 个（失败的、别的日子的、别的任务的快速更新不算）。
- 今晚实际：旧代码的收盘更新（20261013-194635-cefd55）在 1 分钟线重复采集到 4250/5846 时被取消，20:57 用新代码重新启动（20261013-205731-f655b4）。

### 第一百一十四次：四因子低优合成分 v1 原生复算（未通过）
- 起因：`docs/reference/quad-factor-composite-v1.json`（host 侧扫描 Sharpe 1.08，冻结待原生验证）。
- 做法：官方因子库 `COMB.SCORE` 四因子等权合成分 → 每日一批、持有 40 天的滚动目标权重 → 官方 `OpenExecutionBacktester`（1bp 佣金/5 元最低/1bp 滑点/法定税费/T+1/整手），不调参。脚本在 `scripts/research/quad_factor/`。
- 结果：全窗口 Sharpe 0.70（本金 1 亿主口径；1000 万 0.69、100 万 0.58）、年化 14.0%、最大回撤 -32.9%；2023 起验证段 Sharpe 0.72、年化 15.0%；通过线 Sharpe ≥ 1.0 **未达到**。host 声明的验证段（22.3%/0.96/-1.6%）本身自相矛盾（23% 波动不可能只回撤 1.6%），也未复现。
- 与规范不完全一致处：100 只名单只有规则没有名单（按规则重建，换 3 种相位 Sharpe 0.65–0.71）；官方引擎只支持次日开盘成交，退出用次日开盘代替第 40 日收盘。详见 `docs/reference/quad-factor-composite-v1-native-verification.md`。

### 第一百一十五次：因子库未来函数全库扫描
- 起因：要借鉴 Vibe-Trading 的 Alpha 验证做法，先核对牛牛自己缺什么。结论：各因子测试里已有 `assert_prefix_invariant`（手造小样本），缺的是“全库 + 真实数据 + 出报告”的一遍扫描，以及“篡改未来数据”这一种检查。
- 改动：`src/quantlab/causal.py` 新增 `audit_prefix_invariance` / `audit_registry`（截断 + 篡改未来两种检查，PASS/FAIL/SKIP/ERROR 报告，全空输出不算通过）；`FactorRegistry.factors()`；入口脚本 `scripts/research/factor_causality_audit.py`；`tests/test_causal_audit.py`（6 个）。既有 `assert_prefix_invariant` 一字未改。
- 结果：393 个因子（Alpha101/158 共 240 + 其余 153）在 6 只股票的真实日线上无一泄露，6 个因缺输入列/周期不支持跳过；Chan 系列与 `COMB.*` 未覆盖。详见 `docs/reference/factor-causality-audit-2026-10-14.md`。

### 第一百一十六次：多重检验校正模块（DSR / BH-FDR / CSCV-PBO）
- 起因：Vibe-Trading 对照后的第 1 项。牛牛的 `trial_registry` 只对登记好的 p 值族做 Holm，没有“从很多策略里挑最好那个”的夏普校正；四因子复算正好是 4000+ 配置里挑出来的。
- 改动：新增 `src/quantlab/statistics/multiple_testing.py`——`probabilistic_sharpe_ratio`、`expected_max_sharpe`、`deflated_sharpe_ratio`、`benjamini_hochberg`（缺失 p 值保留名额，与 `holm` 一致）、`probability_of_backtest_overfitting`（CSCV，默认 16 段 12870 个组合）。按公开公式自己写，没有拷贝 Vibe-Trading 代码。`tests/test_multiple_testing.py`（11 个）：含零技能 i.i.d. 收益下 PSR 的校准、期望最大值对模拟的吻合、500 个噪声策略里最好的一个未校正显著而 DSR 不显著、BH 已知例子与不比 Holm 严、噪声 PBO 在多个种子上均值接近 0.5 / 真有 edge 时 PBO 低。
- 应用：四因子复算追加“多重检验校正”一节（`quad-factor-composite-v1-native-verification.md`）：未校正 PSR 0.977，N≥10 即不过 0.95；等效独立数无法估计，只给敏感性表。
- 没做：还没有跨研究累计的试验账本，也没接到 `trial_registry`/UI——先让公式可信，再决定账本放哪、记什么。单个数据集上的 PBO 离散很大（40 变体 12 段时跨种子标准差约 0.15），不能当精确值读。

### 第一百一十七次：净值抽样不确定性（循环块自助法）
- 改动：新增 `src/quantlab/statistics/equity_inference.py`——`daily_returns`（与引擎 `performance_metrics` 同口径）、`bootstrap_performance`（年化 Sharpe / 年化收益 / 最大回撤的百分位区间 + “Sharpe 不高于 0”的去均值自助 p 值 + 同序列的 iid PSR 对照）、`block_sensitivity`（块长敏感性）。`tests/test_equity_inference.py`（7 个）：与引擎 Sharpe 逐位一致、固定种子可复现、数据越多区间越窄、120 次模拟的 95% 区间覆盖真值 >86%、零技能下 p 值校准（均值≈0.5）、自相关下块自助区间更宽、已知回撤路径。
- 应用：四因子原生净值 Sharpe 0.70，95% 区间 0.01~1.39（块长 1–60 日几乎不变）；分段各自不显著。已写入 `quad-factor-composite-v1-native-verification.md` 末节。
- 没做：**没有接进 `ExecutionStudy` 输出**。该类（及 `tests/test_execution_reproduction.py` 等 8 个测试文件）在本沙箱的 Python 3.10 里导入不了（Chan 供应商代码要 `typing.Self`），改了也无法在这里跑回归，所以只交付可独立调用且已测试的模块；接线应在你的 Mac 环境里改完后跑上述测试。


### 第一百一十八次：实验运行卡（run card）
- 起因：Vibe-Trading 对照后的第 4 项。牛牛每次实验都会存 `experiment.json`，但“这次结果可不可信、缺什么”要人去翻字段，也没有统一口径的摘要。
- 改动：新增 `src/quantlab/experiments/run_card.py`——`build_run_card` 从已保存的 `experiment.json` 派生一张只读摘要（指标原样抄录并附来源路径、数据与时间窗、按已有字段推出的风险标记），`verify_run_card` 回到原记录逐项核对（篡改任一数字即报错），`render_markdown`，`write_run_card`（拒绝写进实验自己的产物目录，写前自校验）；入口 `scripts/research/run_card.py <实验目录...> --out <目录>`。标记只在字段存在时才推：NOT_COMPLETED / NO_RUNTIME_FINGERPRINT / NON_PIT_UNIVERSE / SMALL_UNIVERSE（<30 只）/ NO_SIGNIFICANCE_TEST / NO_FILLS / RAW_PRICES。`tests/test_run_card.py`（6 个）。
- 实测：对本机现有 623 条实验记录全量生成，0 报错、0 校验问题；其中 621 条带 SMALL_UNIVERSE、全部 15 条执行类记录带 RAW_PRICES（未复权价）；`correlation` 类记录本身没有绩效指标，卡片只有数据与标记。
- 没做：没接进界面、`ExecutionStudy` 或 agent；卡片只是离线派生物，不改任何实验产物。下一步第 5 项（GTJA191 等学术因子）应排在试验账本之后，否则新增的几百个因子只会放大多重检验问题。

### 第一百一十九次：试验账本（trial ledger）
- 起因：DSR 需要 N（挑出最优前试过多少个），PBO 需要全部试验的收益序列，事后都补不回来。四因子复算就是这样——4000+ 配置里挑出来，每个配置的日收益没留下，N 只能做敏感性表。
- 改动：新增 `src/quantlab/statistics/trial_ledger.py`——只追加的 `ledger.jsonl`（每行带上一行的 SHA-256，删行/改行/改收益文件都能被 `verify_ledger` 查出）+ `returns/<config_id>.json`；`record_trial` 同一配置重复登记不增加 N（收益不同则报错）；`summarize` 给出 N、最优试验、按“已登记 N / 你假定的 N / 相关性有效 N”分别算的 DSR（用已登记试验的夏普离散度）、CSCV-PBO；日期不一致的序列不静默截断，直接跳过 PBO 并说明。入口 `scripts/research/trial_ledger.py add|summary|verify`（收益来源：date,return 的 CSV，或净值 parquet + 初始资金，或只计数）。`tests/test_trial_ledger.py`（9 个）：重复不涨 N、配置键序无关、篡改检测、60 个噪声试验最优者去膨胀后不显著、真实 edge 能被找出、强相关变体有效 N 很小、日期不齐跳过 PBO、只计数、非法输入。
- 更正：本条最初写的“执行类实验产物不保存净值曲线、无法回填”是错的——净值曲线一直存在产物的 `observations.parquet`（datetime/cash/position_value/equity）。真正的缺口是：四因子复算那 4000+ 配置是脚本里的扫描，并没有各自存成实验产物，所以它们的 N 与收益序列仍补不回来。
- 接线见第一百二十次；研究扫描脚本（如 `scripts/research/quad_factor/`）仍需自行调用 `record_trial`；没接界面；`trial_registry`（IC 置换检验固定检验族）保持不变——两者问题不同：它管“预先登记的 p 值族”，账本管“事后挑最优的夏普”。

### 第一百二十次：ExecutionStudy 接入净值抽样区间与试验账本
- 起因：前两项（净值自助法、试验账本）此前只是独立模块。之前说“沙箱 Python 3.10 导入不了 Chan 供应商代码所以不接”——这次在沙箱临时装了 Python 3.13（不在你的文件夹里），能跑 `ExecutionStudy` 的回归测试，于是接线并实测。
- 改动（`src/quantlab/experiments/execution.py`）：①每次成功的执行回测，记录里多一块 `sampling_uncertainty`：日收益 ≥30 个时给出 Sharpe/年化/最大回撤的 95% 循环块自助区间、去均值零假设 p 值、块长敏感性；不足 30 个或净值异常时写 `status: unavailable` 和原因，**不会抛错、不影响回测**。②`ExecutionStudy.run(..., trial_ledger={'root':..., 'family':..., 'note':...})` 可选参数：运行后把这次配置（以 `experiment_id` 标识）和日收益登记进试验账本；默认不传即不登记。登记失败时实验产物已保存，错误写在 `ExecutionResult.ledger` 里，不吞也不丢结果。`ExecutionResult` 多一个带默认值的 `ledger` 字段，旧调用不受影响。`experiment_id` 由 manifest 算出，新增字段不改变它；固定种子，复算结果一致。
- 测试：`tests/test_execution_inference.py` 4 个（记录带区间且复算 numerically_matched、短净值不抛错、账本默认关闭、登记幂等且失败不丢产物）。在 Python 3.13 下回归：test_execution_reproduction(6，1 跳过)、test_cost_model_warnings(3)、test_derived_reproduction(3)、test_event_study(8)、test_strategy_package(9)、test_wyckoff_classic(7)、test_archived_research_check(16)、test_research_reproduction 中 4/5（余下 `test_parent_studies_rebuild_all_descendants_and_training_pipeline` 在沙箱里 3 分钟内跑不完，该测试不涉及执行回测）全部通过。
- 提醒：旧产物没有 `sampling_uncertainty`，运行卡等读取方按“字段缺失”处理即可；要不要给旧的 15 条执行记录回填，取决于是否需要，默认不回填。

### 第一百二十一次：GTJA191（国泰君安 191）因子包
- 起因：Vibe-Trading 对照的第 5 项。Vibe-Trading 仓库的页面抓取被拒绝，没有绕过；经你同意，改从许可明确的 `yupoet/aurumq-rl`（MIT，commit 5cf7e83）移植。
- 改动：`src/quantlab/factors/gtja191/`（上游 polars 实现，仅改 import；含 `LICENSE_AURUMQ`、`PROVENANCE.md`）+ 适配层 `src/quantlab/factors/gtja.py` + `app.py` 注册 `GTJA191Pack`。首版提供 183 个，不提供 8 个（030 桩、033/062 要市值、075/149/181/182 要真实基准指数、143 递归依赖历史长度）；第一百二十二次又因输出饱和下线 17 个，现提供 166 个，原因写在 `UNSUPPORTED` 和来源说明里。
- 验证：未来函数审计 183/183 PASS（真实日线 12 只 × 700 日，每因子至少比较 795 个值）；`tests/test_gtja191.py`（现 9 个）；用到注册表的既有测试在 3.13 下回归通过（缺 PyQt6/baostock 的环境问题除外；`test_archived_suspension_contract` 2 项失败为基线既有问题）。
- 重要限制：**按上游实现，没有与论文逐条核对**；17 个上游标注“公式有已知勘误”的因子已在描述中注明。详见 `docs/reference/gtja191-integration-2026-10-15.md`。
- 影响：因子库注册数 444 → 627 个（第一百二十二次下线 17 个后为 610）。之后从新旧因子里“挑最好”的任何结论，N 都要把它们算进去（试验账本 + DSR/PBO，IC 走 trial_registry 的 Holm）。

### 第一百二十二次：GTJA191 因子 IC 扫描，并下线 17 个输出饱和的因子
- 起因：Vibe-Trading 对照第 5 项的后续。把整个因子包作为一个预先固定的检验族做 IC 检验（`scripts/research/gtja191_ic_scan.py`），Holm 校正，再用未碰过的 2026 年数据确认。
- 主扫描（100 只主板存活股，2023-01 ~ 2025-12，5 日 IC/rank-IC，366 项）：Holm 拒绝 24 项（全是 rank-IC、24 个不同因子），BH 116 项，未校正 148 项（噪声期望约 18）。确认窗（95 只，2026-01 ~ 09，48 项）：符号 24/24 一致，平均 |rank-IC| 0.0471→0.0429，Holm 仅 1 项（083）。结论是“有迹象、需要更严格的检验”，**不是“找到 alpha”**：IC 不是收益、无成本与可交易性、同一行情同一批股票、因子高度相关、股票池有生存偏差。详见 `docs/reference/gtja191-ic-scan-2026-10-15.md`。
- 发现并修正：17 个成交量/成交额水平型因子（011、043、060、070、081、084、094、095、097、100、111、132、134、155、171、178、180）在 A 股量纲下顶到上游 ±1e6 截断（095、132 整列常数），排名无意义。已移入 `UNSUPPORTED`（`gtja.SATURATED` 记录截断占比），包现提供 166 个、不提供 25 个；新增回归测试检查提供的因子在 A 股量级数据上不饱和。24 个显著因子里没有这 17 个；剔除这 17 个再做 Holm 为 29 项（预先登记结果仍是 24）。
- 过程问题：首次扫描磁盘写满导致 10 个试验误记失败，换大盘重跑后 0 失败（原记录保留）；确认窗首次因空值全部在读数据阶段失败，无结果，加窗口完整性过滤后重建重跑；沙箱内存不足，没跑官方 `report_registry`，用同样 Holm+BH 的精简报告。
- 提醒：24 个因子的检验已计入 N；之后从中挑因子做回测，要走试验账本 + DSR/PBO，并检查换手与成本。

### 第一百二十三次：GTJA191 显著因子的聚类与换手/成本检验
- 起因：上一轮建议的第一步。新增 `scripts/research/gtja191_followup.py`（设计在看结果前写进脚本文档），结果在 `artifacts/_gtja191_followup_2026-10-15/`，说明追加在 `docs/reference/gtja191-ic-scan-2026-10-15.md`。
- 结果：24 个 Holm 显著因子聚成 14 簇，有效独立个数约 7.6。每 5 日调仓做多前 1/5：主窗多头超额平均约 1%（−5%~+10%），最低 1/5 落后基准 1%~18%/年，即 IC 主要来自“避开差的”一侧；确认窗毛超额为正 10 个，扣 20bp 单边成本后剩 7 个，24 个 |t| 全部 ≤1.53，换手 60% 以上的多数被成本吃掉（042、141 例外），低换手的 159/167/175/189 扣费后仍为正但主窗多头超额≈0、且是看完结果才点名。**结论是不能直接实盘**，后续方向见参考文档。
- 限制：筛选级别，不含容量、涨跌停细节、跌停卖出、真实撮合；没有走 ExecutionStudy，也没往试验账本登记（脚本是组合级筛选，不是单个配置回测）；股票池 95 只存活股。
- 界面：`default_registry().describe()` 现列出 610 个因子，其中 GTJA191 为 166 个，研究界面的因子选择器读的就是这个列表，应自动出现；沙箱缺 PyQt6，没有打开界面实看。

### 第一百二十四次：GTJA191 “剔除最差 1/5”过滤器的预先登记检验
- 规则与判定标准写进 `scripts/research/gtja191_filter.py` 并先单独提交（90c1989）再运行；结果 `artifacts/_gtja191_filter_2026-10-15/`，说明追加在 `docs/reference/gtja191-ic-scan-2026-10-15.md`。
- 结果：**不成立**。14 个簇代表因子的综合分，剔除最差 20%、其余等权：主窗（样本内）毛超额 3.4%/年（t=1.98，随机剔除 p=0.003）；确认窗毛超额 1.6%/年（t=0.22，p=0.31），20bp 成本后 −1.0%。确认窗仅 32 次调仓，随机剔除的超额标准差约 3.1%/年，分辨不出 1.6% 的优势，所以只能说“没有证据成立”。
- 后果：GTJA191 因子线暂时收尾，不再做 ExecutionStudy 真实撮合（先验太弱）；这次检验（1 个主检验 + 14 个次要）计入之后任何从这批因子里挑策略的 N。

### 第一百二十五次：未来函数审计补扫（Chan/BAO/COMB/DSL/STRUCT + 重审 GTJA191 的 166 个）
- 起因：第一百一十五次的审计留下 Chan、COMB、BAO 三类没覆盖，GTJA191 下线 17 个后也没有重审。这次用沙箱里的 Python 3.13 补上。新增 `scripts/research/build_audit_bars.py` 生成审计样本（12 只 × 700 日，前复权日线 + 估值列），结果在 `artifacts/_factor_causality_audit_2026-10-15/`。
- 结果：Chan 42 个中 39 个通过、3 个多周期因子 SKIP（只支持分钟周期）；BAO 5、COMB 2、DSL 1、STRUCT 1 全部通过；GTJA191 的 166 个全部通过（每个至少比较 9002 个值）；0 个 FAIL。
- 限制：`BAO.TURN_PCT` 用占位序列；篡改检查不改估值列；样本 12 只。详见 `docs/reference/factor-causality-audit-2026-10-14.md` 的补充一节。

### 第一百二十六次：GTJA191 跟进脚本接试验账本，并修账本 PBO 门槛
- `gtja191_followup.py`、`gtja191_filter.py` 新增可选 `--ledger`：登记 78 个试验（每个因子×窗口的多头超额、过滤器方案），带与不带该选项输出逐字节一致。账本在 `artifacts/_gtja191_ledger_2026-10-15/`，说明见 `docs/reference/gtja191-ic-scan-2026-10-15.md`。确认窗 24 因子里最好者经选择偏差校正 DSR=0.38，过滤器最好单因子 0.58，均未过 0.95。
- 修 bug：`trial_ledger.summarize` 判断能否做 PBO 的门槛是 `分段数×2`，实际要 `分段数×5`，期数在 32~79 之间会抛错；已修并加测试（`tests/test_trial_ledger.py` 10 个，`test_multiple_testing` 11 个、`test_execution_inference` 4 个回归通过）。
- 没接：四因子复算（扫描在数据侧，仓库里只有单个冻结方案复算，记 1 条会误导 N）；旧 `lowfreq_dip` 脚本未回填。

### 第一百二十七次：官方报告补跑与脚本修正
- 修 `gtja191_ic_scan.py`：`--official-report` 现在独立于精简报告判断，已绑定完的族可以事后单独生成官方报告。确认窗官方报告已补跑，48 项检验与精简报告逐项 p 值一致。主扫描官方报告（族目录 6.5GB）沙箱内存放不下，命令见 `docs/reference/gtja191-ic-scan-2026-10-15.md`，需在你的 Mac 上执行。

### 第一百二十八次：结果窗口新增“可信度”标签（运行卡 + 自助区间）
- 起因：运行卡、净值自助区间之前只能命令行看。现在打开任何一条实验结果（结果窗口 `ResultDialog`），多一个“可信度”标签，显示该条记录的运行卡：状态、代码/数据指纹、标记（如 NON_PIT_UNIVERSE、SMALL_UNIVERSE、RAW_PRICES）、逐项带来源路径的数字。纯只读，用已读入内存的实验记录生成，不读盘、不重算；生成失败只在标签里写原因，不影响结果窗口打开。
- 运行卡本身的改动（`experiments/run_card.py`）：①执行类记录若带 `sampling_uncertainty`（第一百二十次），卡片里列出 Sharpe 的 95% 自助区间上下界、去均值 p 值、PSR、天数和块长（都逐项可核对）；②区间包含 0 时给出标记 `SHARPE_INTERVAL_INCLUDES_ZERO`（medium）；旧记录没有该块时给 `NO_SAMPLING_INTERVAL`（info），不编数字；③`_lookup` 支持列表下标路径。
- 测试：`tests/test_run_card.py` 8 个（新增 2）；`tests/test_result_view_lifecycle.py` 23 个（新增 2：标签存在且有内容；运行卡失败不阻塞窗口），`tests/test_result_navigation_desktop.py` 19 个——在沙箱用 PyQt6 6.7.1（pip 装在临时 Python 3.13 虚拟环境）+ offscreen 全部通过。**没有在你的真实界面里目视检查**，排版（Markdown 渲染的字体、长路径换行）请你打开一条结果看一下。
- 没做：试验账本没有进界面（账本是文件夹 + 命令行，界面里没有对应的入口；需要先定它该出现在哪个页面）。

## 第一百二十九次（2026-10-15）：Mac 收尾核对
- `test_research_reproduction` 在 Mac 上 5/5 通过。
- 主扫描官方 `report_registry` 在 16GB Mac 上写 `bindings.json` 时内存耗尽；改为流式复算，366 项逐项 Holm p 与精简报告 0 处差异（Holm 24 / BH 116 / 原始 148）。残缺的 `report/` 已改名为 `report_partial_oom/`。
- 待办（没做）：让 `report_registry` 流式写出 `bindings.json`，否则大族无法生成完整官方报告。

## 第一百三十次（2026-10-17）：niuniu Agent 系统提示模块化、混合日常/研究工具可见性、模型切换 claude-sonnet-5.5 high

- 类型：Agent 架构 / 模型配置 / 工具可见性
- 模块：src/quantlab/agent/system_prompts/、src/quantlab/agent/chat_runtime.py、src/quantlab/agent/home_tools.py、artifacts/_assistant/model.json
- 改动内容：
  1. 将 chat_runtime.py 中约 2000 字的单一 SYSTEM 字符串拆分为四个模块：core.py（身份与权限）、research.py（研究工作流与方法论）、market.py（市场数据与主题）、governance.py（治理与合规）。system_prompts/__init__.py 的 compose() 按顺序拼接，chat_runtime.py 改用 SYSTEM=compose()，文本内容与之前完全一致，不改变任何行为约束。
  2. 新增 hybrid 工具 profile：home_tools.py 定义 HYBRID_TOOLS = EVERYDAY_TOOLS ∪ {get_capabilities, search_factors, describe_factor, list_forward_records, get_forward_record, get_forward_summary, list_research_specs, read_research_spec}；chat_runtime.py 接受 tool_profile='hybrid'，通过 ProfileAPI 限制为 HYBRID_TOOLS，系统提示使用 EVERYDAY_SYSTEM + 核心规则。
  3. 将 niuniu 模型从 gpt-5.5 / medium 切换为 claude-sonnet-5.5 / high（artifacts/_assistant/model.json）。
- 改动原因：系统提示过长难以维护，拆分后便于按模块复核和按会话类型组合；hybrid profile 让日常会话可读取只读研究工具（因子、前向记录、研究规格）而不暴露提案/执行类工具；模型切换按用户 2026-10-17 指示。
- 关键约束：仅读取工具，不写盘、不下单、不批准提案；hybrid profile 下不可调用 propose_experiment/record_hypothesis/record_finding 等写类工具；模型切换不改变 P10 Human Merge Gate 和 AGENTS.md 隔离约束。
- 测试证据：tests/test_agent_catalog.py 12/12 通过；tests/test_agent_chat.py 13/13 通过；tests/test_research_chat.py 8/8 通过；tests/test_evidence_review.py 8/8 通过；tests/test_research_spec_fidelity.py 15/15 通过；compose() 输出 6789 字符，四段均完整存在。
- Git 提交：3082099。
- 后续事项：在 Mac 环境按用户指令以 claude-sonnet-5.5 high 给牛牛一个复杂任务并观察完成情况；有问题则改正优化（见第一百三十一次）。

## 第一百三十一次（2026-10-17）：牛牛接 Claude Sonnet 5.5（Pi 通道）实测，修预算收尾、前向工具与回测预览

- 类型：Agent 实测 / 模型通道 / 工具修正
- 模块：src/quantlab/devstudio/pi_bridge.mjs、src/quantlab/agent/catalog.py、src/quantlab/dipbuy/tracker.py、src/quantlab/agent/model_config.py、src/quantlab/desktop/research_chat.py、src/quantlab/desktop/app.py
- 模型配置（本机 artifacts/_assistant/model.json，不进仓库）：第一百三十次写成"Codex 通道 + claude-sonnet-5.5"，Codex 走 ChatGPT 登录只能调 OpenAI 模型，连不上；Anthropic 的模型 ID 也应为 claude-sonnet-5-5。改为 Pi 通道 `anthropic/claude-sonnet-5-5`、effort high、上下文预算 200000、单次输出上限 16384、超时 600 秒（用户已在 Pi 自带的 Anthropic 通道登录；Pi 扩展 pi-claude-cli 的登录牛牛用不上，桥接按设计不加载扩展）。仓库根目录误建的 `_assistant/` 已移到废纸篓，未提交。
- 实测任务：研究模式下让牛牛给策略 D4 前向跟踪做体检（找最近信号、持仓与浮盈、回测期望、是否在正常波动内、待核实项）。
- 发现与改动：
  1. 研究模式系统说明约 5 万字符、152 个工具说明约 5.7 万字符，旧默认预算 12 万一开场就用掉 10.7 万；第一次实测查 7 次工具后桥接直接输出固定停止文本，已查到的证据全部丢掉。桥接改为：只因附带工具说明而超预算时，去掉工具说明做一轮收尾总结（reason 仍记 context_budget_exhausted、needs_followup）；仍放不下才输出固定停止文本。ModelConfig 默认预算改为 200000。
  2. 前向工具不认 "D4"：模型先用 D4 被拒，再猜 fusion4，且无法确认对应关系。新增别名 A/B/D/D1–D4（大小写不敏感），结果里带策略名；错误提示写明 D4 = fusion4。
  3. 未结算记录拿不到买入价和浮盈：get_forward_record 现按已缓存的日K面板只读估算（复用结算逻辑，result_source=read_only_mark，不写台账；没有缓存时只给提示，绝不在工具里重建面板），并返回台账冻结参数与 D 系列样本内回测参考。
  4. preview_backtest 对 industry / fusion 系列用的是策略 A 的引擎，跑出来的数字不是该策略的回测；现对非 market 种类明确拒绝。另修参数校验把 number 当整数的问题（z_threshold=-1.5、leverage=1.5 之前必然被拒）。
  5. 第一百三十次加的 hybrid 工具档没有界面入口；助手模式下拉框新增"日常+研究查询"。
  6. high 强度下推理也计入输出上限，4096 不够：第三次实测查完 9 次工具后最终回答被截断，桥接把 length 当硬错误、整轮失败。配置调到 16384；桥接改为保留已写出的部分文字并标记 budget_stopped / output_token_budget_exhausted，不再整轮丢失。
  7. 复核第一百三十次：该提交除说明里的三项外，还新增了 9 个工具（前向记录 3 个、preview_backtest、preview_factor_combination、check_factor_health、get_full_evidence、研究规格 2 个），提交说明与本日志都没写；其中 number 类型参数让 MCP 适配器拒绝整张工具表（test_archived_data_integration 在该提交前 6/6 通过、之后 2 项报错，用两个版本的工作副本对照确认）。处理：MCP 适配器支持 number；check_factor_health 下线（数据表缺 timeframe 列，每次调用必然报错；且因子值与股票标签错位、默认全历史约 2600 万行转列表，16GB Mac 扛不住）；preview_backtest 只保留"按台账冻结参数复现策略 A"，不再接受改参数（改参数的检验须走研究提案与试验账本，避免绕过多重检验控制），只读已缓存面板、不在调用中重建；get_full_evidence 单次上限 2 万字符；preview_factor_combination 修正输入非字母序时权重配错因子。以上按用户 2026-10-17 确认执行。
- 实测结果：第四次实测 10 次工具调用、约 110 秒、37 万 token（多为缓存读），完成全部四步：D4 记录 7ef3e75a62 计划内 20 只、等权浮盈 −0.90%（与工作台一致），列出冻结参数与样本内回测参考，并用扶摇行情交叉核对了单只异常股；结论为样本不足、无法判断，未编造数字。
- 测试证据：智能体、对话、Pi 桥接、前向台账、工作台相关 237 项通过；新增 Pi 收尾 2 项、前向工具 3 项；全量测试见提交说明。
- 后续事项：D 系列完整回测没有只读工具（工作台每次现算，需行业分类）；用量统计未计入缓存 token（totalTokens 正确，input 偏小）。

## 第一百三十二次（2026-10-17）：让牛牛盘点因子、找 alpha 的实测与修正

- 类型：Agent 实测 / 工具修正
- 模块：src/quantlab/agent/catalog.py、src/quantlab/workbench/server.py、src/quantlab/agent/local_data_tools.py、src/quantlab/agent/alpha_factory.py、src/quantlab/agent/incremental_evidence.py、src/quantlab/devstudio/pi_bridge.mjs
- 实测一（因子盘点，研究模式）：24 次工具里 19 次花在 search_factors 翻页和逐个前缀计数。search_factors 与 list_experiments 现附全部匹配项的计数（facets：因子按家族/类别，实验按因子/类型/股票数分档）；search_factors 多个关键词按"同时包含"匹配（之前 "ALPHA158 STD" 这类查询一律为空）。盘点结论：610 个因子；623 条实验全部 ≤50 只股票（505 条 1–5 只），研究记忆、结论、议程为空——牛牛自己的研究库里还没有横截面 alpha 证据；用户以往在研究目录里做的大扫描牛牛的工具看不到。
- 实测二（找 alpha 第一轮）：preview_alpha_factory 只报"计划字段不完整"，模型连猜三次；现报缺少/多余的字段并列出完整字段表，说明样本与股票取自基准归档。增量证据计划同样处理。收尾轮只有推理、没有可见文字时，桥接无工具追问一次书面回答，仍为空才输出固定停止文本。
- 实测三（找 alpha 第二轮，宿主按规则给定 100 只股票池：2018-12 日均成交额前 100、非 ST、上市满一年）：inspect_local_market_data 写死读旧 qfq 目录，而研究加载器按数据集登记表读 qfq_kline_daily_v2，两边文件哈希对不上，100 只里 92 只误报 SOURCE_CHANGED。检查工具改为与 MQCParquetProvider 解析同一目录（登记表符号链接仍拒绝）。修后 92 只可加载。
- 仍未解决（待用户决定，未改代码）：8 只的数据问题——3 只在 v2 没有文件（含已退市的海通证券 sh.600837，v2 疑似不含退市股，研究有幸存者偏差）；5 只停牌日 volume/amount 为空（OHLC=前收），加载器按"缺失数量不补不删"的既有设计整只拒绝。牛牛在此停下、未提交提案，未自行改池。
- 测试证据：智能体目录、本地行情、qfq 登记、Alpha Factory、增量证据、Pi 桥接、工作台等 31 个相关模块逐个通过；新增 facets/多关键词、空回答追问、v2 目录一致性三项测试。

## 第一百三十三次（2026-10-17）：冻结内置 AI 助手；研究改由外部 agent 按规矩在研究目录进行

- 类型：架构决定 / 文档
- 决定人：用户（2026-10-17 17:32，"不再需要用niuniu了，你可以直接冻结了"，此处 niuniu 指内置助手）。
- 冻结范围：src/quantlab/agent、devstudio 模型通道、四种助手模式、Alpha Factory、Session Grant、DSL 候选、同行复审、AI Team、Dev Studio、Scorecard。代码、测试、入口保留不删；不再新增、不再修复、不再以"助手自主研究"作验收。AGENTS.md 对应条款改写，core.md 加规则，status.md 加第 0 节。
- 依据：第一百三十一、一百三十二次实测——助手跑四轮未提交一个 alpha 提案，暴露的多是受限工具层与模型管道层的问题；同日外部 agent 在 niuniu-research-ext 以预登记+试验账本+Holm 完成三条研究线（均否定）。
- 研究新规矩：niuniu-research-ext/CLAUDE.md（数据湖只读、预登记哈希登记 prereg_registry.jsonl、tools/verify_research.py check、tools/universe.py 按规则生成含退市股的股票池、账本必填、样本外不动）。研究目录已 git init（本地，不推远端），线 1/线 4 预登记哈希补登记并与 10-16 记录一致。
- 本次未改任何 Python 源码；第一百三十一/一百三十二次为助手修的工具保留，不再延续。

## 第一百三十四次（2026-10-17）：研究加载器回退退市股孪生；停牌日空值修复方案（数据侧工作由代码侧代做）

- 类型：数据接入 / 数据修复
- 模块：src/quantlab/data/mqc.py、scripts/collect/registry_spec.json、docs/reference/data-catalog.md
- 起因：第一百三十二次实测 100 只流动性池里 3 只在 qfq v2 无文件（含已退市 sh.600837）、5 只停牌日 volume/amount 为空被加载器整只拒绝。用户 2026-10-17 17:58 要求代码侧直接替数据侧处理并测试。
- 退市股：不再把退市股塞进两源核对的 v2（事件源对退市股覆盖不全，重建成本高）；改为登记表新增 `bars.daily.raw.delisted` / `bars.daily.qfq.delisted`（指向已有的 Baostock 孪生目录，290 只），`MQCParquetProvider` 日线在市目录没有该证券时回退：qfq 校验 adjustflag=2、按不复权孪生逐日算 factor、去掉状态列、快照文件标 `source=delisted_single_source_baostock`；覆盖表缺该证券且孪生存在时视为历史完整；登记表未登记该名称时不回退（测试覆盖）。
- 停牌日空值：只读扫描全量——不复权 1,090 只 8,745 行、qfq v2 1,085 只 8,508 行，全部能按日状态表（tradestatus=0）或"开高低收全等于前收"判定为停牌占位，0 行无法判定；退市两目录无空值。修复规则：这些行 volume=0、amount=0，其它列与行数不变（coverage 的 rows_* 不受影响），原文件备份到 `catalog/repair-20261017/backup/`，回执写 `suspended-nulls-<时间>.json`。**本次会话未执行写入**（执行环境对数据湖写入的权限分类拦截，脚本和登记表草稿已备好交用户执行，见对话）。
- 测试：test_qfq_registry_consumer（+2：回退成功、未登记不回退）、test_local_data_tools 通过；test_virtual_qfq 11 项在未改动代码上同样失败（临时目录符号链接），与本次无关。
- 执行（用户 21:41、22:26 要求代为执行）：① 登记表——首次 apply 因盯盘采集目录在草稿后变化被拒（登记表拒绝任何漂移），重新起草后立即 apply，新 SHA 19c72957…，旧版在 registry_history；② 停牌空值修复——扫描发现退市股文件是 volume=0、amount 为空的变体，规则改为"任一为空"；预演与正式运行数字一致：在市不复权 1,090 只 8,745 行、qfq v2 1,085 只 8,508 行、退市两目录各 290 只 7,518 行，0 行无法判定，备份 2,755 个文件，回执 suspended-nulls-20261017T223030.json；修后全量复扫 0 空值。核对：日封存不含这些逐股文件；策略面板与引擎原本就把空成交额当 0，A–D 结果不变（面板因文件时间变化会重建一次）。
- 行情检查工具同步：`inspect_local_market_data` 在市目录没有该证券时也走登记的退市孪生，与加载器读同一份文件。100 只流动性池（含 3 只后来退市的）全部可加载。
- 测试：test_qfq_registry_consumer +1（检查工具跟随退市回退）。


## 第一百三十五次（2026-10-18）：DATA 由 Claude 接手；巨潮全市场公告逐日回补（高峰日按行业门类、公告分类拆）

- 背景：研究线（策略 E，期末50分逻辑）需要"新鲜催化"——收购重组、定增、增持回购、业绩预告等公告的历史。原数据侧只回补了退市股全量和 16 个风险关键词，全市场逐日目录只有 2026-04-20～09-16。用户 2026-10-18 21:40 决定由 Claude 接手数据侧，保持数据与代码隔离：采集脚本只在 `scripts/collect/`，只写 `niuniu-data/lake/bronze`，CODE 和研究只经 `docs/reference/data-catalog.md` 读 READY 数据。
- `scripts/collect/cninfo_history.py days`：单个板块单日超 3000 条（巨潮翻页上限）时，原来直接失败；现在先按证监会行业门类拆（19 个门类互不重叠，2025-04-30 沪主板"日常经营"类实测门类合计 3,706 = 巨潮总数），某门类仍超限再按 26 个巨潮公告分类拆、按 (`announcement_id`, `code`) 去重合并；与总数的差额写进 `warnings`，每段运行结束写回执 `_receipts/days_<起>_<止>_<时间>.json`。
- 实测：2026-04-17 4,698 行 85 秒；2026-08-28 6,537 行 116 秒（原来缺的 8 月下旬日子之一）；2025-04-30（年报截止日）13,586 行 251 秒：沪主板当天 8,180 条按门类拆回 8,179 条（制造业 4,961 条再按分类拆），其余板块未超限；同一天按旧的"只按分类拆"试算只拿到沪主板 7,547 条，已用 `--refresh` 覆盖。
- 测试：新增 `tests/test_cninfo_history_split.py`（不联网，模拟巨潮分页）2 项通过：门类超限再按分类拆、无超限时按门类精确合计。
- 回补：后台运行，顺序 2025-01-01～2026-04-19 → 2026-08-17～09-16 缺口 → 2019～2024，每段内新的先补，已有分区跳过；日志 `announcements_history/_receipts/backfill_20261018.log`。按实测速度（约 0.5 秒一页、两个线程）预计 2025 段约 6～8 小时，2019～2024 段约 1.5～2 天。
- 数据清单 §3.11 更新：新增 `announcements_history_days`（已落盘日期 READY），写明可见时点规则和与 `announcements_cninfo` 的合并方式。


## 第一百三十六次（2026-10-19）：巨潮全市场公告逐日回补完成；整页重复退避重取；按日历核对出 30 天缺口

- 类型：数据回补 / 采集器修正
- 模块：scripts/collect/cninfo_history.py、tests/test_cninfo_history_split.py、docs/reference/data-catalog.md
- 回补结果（第一百三十五次启动，2026-10-19 08:26 结束，比预计快）：2025-01-01～2026-04-19 段 471/472 天、849,804 行（2.0 小时）；2026-08-17～09-16 缺口 10 天、32,176 行；2019～2024 段 2,190/2,192 天、3,497,692 行（8.3 小时）。08:32 单日重补 2026-02-27（1,256 行）。逐日目录现有 2,786 个自然日、约 456 万行。
- 失败与差额：2020-04-30、2024-04-30（年报截止日）翻页时整页重复、疑似限流，重补两次仍失败；34 天条数比巨潮总数少，合计约 1,060 条（最多 2021-01-09 少 150 条），逐日写在回执 `warnings`。
- 按日历核对发现另一处缺口：原以为 10 月前已采齐的 2026-04-20～08-16 里缺 2026-04-21～04-30、05-04、05-05 十个工作日和 18 个周末（多为年报高峰日，原因待查）。数据清单此前写"2026-04-20～09-16 已有"，已改正。
- 采集器：`query_pages` 遇到整页重复时先退避（15 秒、30 秒）重取同一页，两次仍重复才算失败；`days`/`keywords`/`delisted` 新增 `--pace`（请求间隔，默认 0.3 秒）。新增测试"第 2 页第一次返回重复内容、重取后完整"，3 项通过。
- 下一步：2026-10-19 收盘后用 `--workers 1 --pace 0.8` 补这 30 天（避开盘中值班程序和盘口试录），补完更新数据清单 §3.11。
- 研究侧使用（研究目录，非本仓库）：时间戳约 85% 只有日期，按数据清单规则（只有日期的按下一交易日可见）使用。


## 第一百三十七次（2026-10-19）：公告逐日目录 30 天缺口补完；整页重复时拆小再取

- 类型：数据回补 / 采集器修正
- 模块：scripts/collect/cninfo_history.py、tests/test_cninfo_history_split.py、docs/reference/data-catalog.md
- 收盘后（15:42 起，单线程，`--pace 0.8`/`1.0`）补第一百三十六次记下的 30 天：2026-04-20～08-16 段 27/28 天、118,375 行（2026-04-21 遇巨潮 599，17:39 单独重补 8,367 行）；2024-04-30 21,614 行（退避重取后通过）；2020-04-30 退避重取后仍在第 21 页整页重复，改代码后 17:55 补上 15,231 行。
- 采集器：退避重取同一页两次后仍重复，抛 `DupPage`（`RuntimeError` 子类，`str()` 只给一句说明），由调用方拆小再取：全市场单日 → 按板块；板块 → 按行业门类；门类 → 按公告分类；分类层接受已取到的部分并记差额。新增测试 2 项（门类一直重复时按分类拆回全部；异常信息简短），共 5 项通过。
- 核对：逐日目录 2019-01-01～2026-09-16 全部 2,816 个自然日落盘、4,722,214 行，按日历 0 缺口。按回执汇总，47 天条数比巨潮总数少，合计约 3,770 条（0.08%）；最多的是 2020-04-30（深沪主板制造业"日常经营"类翻页一直重复，少约 2,300 条、14%）。数据清单 §3.11 状态改为全部 READY，并写明这些差额。


## 第一百三十八次（2026-10-20）：同花顺涨停原因历史回补到 2023-10-19（新数据集 harden_reason_ths）

- 类型：数据回补 / 新采集项
- 模块：scripts/collect/public_sources.py、docs/reference/data-catalog.md
- 背景：`limit_up_pool_ths` 的接口只接受 2025-10-01 以后的日期（2026-10-20 再探：2025-09-30、2025-09-01 仍返回"date参数不合法"），研究侧要更早的题材标签。
- 新增 `fetch_ths_harden` 和数据集 `ths_harden`（provider=ths/harden_reason）：同花顺"强势股归因"接口 `getharden`。探测：2023-11-01 起有数据，2023-09-01 及更早为空；2025-10-09、2026-10-16 两天与涨停池名单、原因逐字一致。
- 回补：`plan` 2023-08-01～2026-10-19 共 777 个交易日（SHA bc210654…），`apply --throttle 1.5` 单线程，726 天有数据（2023-10-19 起）、51 天空标记、0 失败，56,189 行。
- 核对：与涨停池重叠 249 天原因 99.7% 逐字相同；与日K主板非 ST 涨停收盘对账覆盖 98.3%，缺口集中在 2024-09-30（少 146 只）等极端普涨日。细节写在数据清单 `harden_reason_ths` 行。
- 测试：`tests/test_collect_public_sources.py` 4 项通过（新接口是网络抓取，没有加离线测试）。
- 限制：没有封板时间和封单额；只做历史，不进每日采集。


## 第一百三十九次（2026-10-20）：手机页加「E6」页（研究线 E6 龙头扫板的前向记录）

- 类型：手机页新功能
- 模块：src/quantlab/dipbuy/mobile_export.py、web/mobile_bench/{app.js,style.css,sw.js}、tests/test_dipbuy_mobile_export.py
- 背景：用户 10-20 要求"e6做到我的网页上去"。E6（期末50分研究线里 2010–2018 检验通过的"龙头扫板"）从 2026-10-20 起只记录不交易，记录器在研究目录 `niuniu-research-ext/e6_fwd_2026Q4/`，WSL 定时器周一到周五 19:00 运行。
- 记录器每次运行另写一份 `e6_fwd_mobile.json`（格式 `niuniu-e6-forward-v1`：汇总、最近信号、下一个交易日的连板最高几只和 E6b 名单）。快照新增 `e6`：`_e6_view` 读这个文件，最近信号最多带 40 条，"持有中"的全部带上；文件不在给 None、读坏给 error，都不影响抄底那几本。路径可用环境变量 `NIUNIU_E6_FORWARD` 改。E6 里出现的股票也进日 K 序列，点一行能看走势。
- 手机页：底栏加第 6 个页「E6」：下一个交易日怎么做（规则一句话、昨日连板最高的几只和是否行业唯一最高板、E6b 名单）、持有中、前向记录汇总（E6 / E6-U / E6b）、最近信号、历史检验摘要。E6 记录比快照旧时顶部提示。说明页加一段 E6 的介绍。底栏改 6 列；离线缓存版本 v5 → v6。
- 推送：E6 定时器运行完再推一次手机快照（`niuniu-e6-fwd.service` 的 `ExecStartPost`，失败不影响记录），19:00 后手机上就是当天的 E6。
- 测试：`test_dipbuy_mobile_export.py` 新增 5 项（E6 视图：文件不在、截断信号但保留全部持有中、坏 JSON / 格式不对、环境变量路径；快照带 E6 且 E6 出错不影响其它）；原快照测试改成不读台式机上真实的 E6 文件。手机相关 5 个测试文件 57 项通过。
- 限制：E6 是研究线、纸面记录，不进策略台、不下单；能不能买到目前是盘口录制的近似，L2 日包到了再补算。
- 补（21:25）：最近信号的状态标签保留"不做"（如"开盘涨停·不做"），用户看到"开盘涨停"不知道是没买。


## 第一百四十次（2026-10-20）：手机页「E6」加历史账户曲线

- 类型：手机页新功能
- 模块：src/quantlab/dipbuy/mobile_export.py、web/mobile_bench/app.js、tests/test_dipbuy_mobile_export.py
- 背景：用户 10-20 22:11 要求"那个e6搞一个曲线图"。
- 数据：研究目录 `e6_fwd_2026Q4/e6_curve_hist.py` 用冻结构建器（`dragon_hold_2026Q4/build_events.py`）的候选表算 2010-01～2026-10-19 的 E6 回测账户曲线：每个信号 1/6 资金，摸板按涨停价理想成交，连板就拿、最多 5 天、扣 0.25%，按卖出日记账、复利；输出月末点 `e6_curve_hist.json`（202 点）。
- 快照：`_e6_view` 同目录读到 `e6_curve_hist.json`（格式 `niuniu-e6-curve-v1`）就带上 `curve`（最多 400 点）；没有、读坏、长度对不上就不带，E6 页只是不画图。
- 手机页：E6 页第二张卡片"历史账户曲线"：累计、年化、最大回撤、信号数和每笔；曲线（点一下显示"年-月：×倍数"）；三个阶段（2010–2018 样本外检验、2019–2024 探索期、2025–2026）和每年的信号数、每笔、账户收益、回撤。通用曲线函数 `chart()` 加可选的逐点提示文字 `tips`。最近信号表只写股票名称（点一行看代码和走势），375 宽不横向滚动。
- 测试：+1 项（曲线带上、截断到 400 点、坏文件忽略），手机相关 58 项通过。
- 限制：曲线是回测、理想成交；2025 年按 L2 算 3 秒挂单 87% 能买到。
- 补（22:40，用户"按照全部全仓一只票，再来一个账户曲线"）：
  - 曲线改成逐日按收盘盯市的账户模拟（同 `dragon_hold_2026Q4/acct_sim.py`，候选和逐日路径改用冻结的 `acct_events.py` 生成），一条账户从 2010-01-04 连续跑到 2026-10-19。
  - 加第二条"全仓一只票"：空仓时才买、用全部资金，持仓期间的新信号跳过。2025、2026 年分段和 acct_sim 的满仓结果一致（+233%、+63%）。
  - 快照 `curve.full`；手机页第二张曲线卡片用对数纵轴（`chart()` 加 `log` 选项），倍数大了显示"万倍 / 亿倍"。
  - 卡片注明没算冲击成本和容量，全仓的累计倍数没有实际意义，看每年收益和回撤。测试同一项加断言，手机相关 58 项通过。


## 第一百四十一次（2026-10-20）：手机页「E6」加"今天的提醒"（9:25 第 1 只和云条件单参数、14:50 持仓）

- 类型：手机页新功能 / 研究目录定时任务
- 模块：src/quantlab/dipbuy/mobile_export.py、web/mobile_bench/app.js、tests/test_dipbuy_mobile_export.py；研究目录 `e6_fwd_2026Q4/e6_live.py`、`e6_fwd_2026Q4/systemd/`
- 背景：用户 10-20 夜要做实盘：用同花顺云条件单，9:25 由牛牛告诉他当天 E6 的第 1 只，他自己设条件单；推送方式选"先只更新手机网页"，另要 14:50 持仓卖出提醒。牛牛只提醒，不下单。
- 研究目录 `e6_live.py`（WSL systemd，周一到周五；非交易日自己退出）：
  - `prep` 08:40：用日线算今天的候选（昨日收盘涨停、主板、非 ST、上市满 60 个交易日、不在退市前 30 天）和昨日连板数 → `e6_live_cands.json`。用 10-20 核对：和冻结构建器的 40 只候选、连板数完全一致。
  - `open` 09:25:05：TDX 取候选的 9:25 开盘价（open）和交易所前收（last_close），按 E6 打分排名（开盘涨幅名次 + 昨日连板名次，同构建器的 rank 口径），第 1 只开盘涨停就"今天不做"，否则给云条件单参数（最新价 ≥ 涨停价时以涨停价买，有效期当天）→ `e6_live.json`，推一次手机快照。用 10-20 盘口录制回放，前 6 名和前向记录逐一相同。
  - `close` 14:50：E6 前向记录里持有中的 E6，看买一是否在涨停价且没有卖单：封住就接着拿（满 5 天就卖），没封住就收盘前卖 → `e6_live.json`，推快照。
  - 交易日：日历覆盖到的按日历，日历之后按工作日去掉 `autorecord.KNOWN_CLOSURES`。
- 快照：`e6.live`（`_e6_live`，格式 `niuniu-e6-live-v1`）。手机页 E6 页最上面加"今天的提醒"卡片：第 1 只、涨停价、开盘涨幅、昨日连板、要做的动作、前 6 名；14:50 持仓表；不是今天的提醒会标出来。
- 测试：+1 项，手机相关 59 项通过。
- 限制：只提醒、不下单；同花顺云条件单的菜单和能否把触发价设成涨停价要用户在 App 里确认；推送只是更新网页，不会主动响。


## 第一百四十二次（2026-10-20）：E6 默认改成"全仓一只票"

- 类型：手机页调整 / 研究目录提醒逻辑
- 模块：web/mobile_bench/app.js；研究目录 `e6_fwd_2026Q4/e6_live.py`
- 背景：用户 10-20 23:19："e6以后就是默认是全仓一只"。
- 提醒（`e6_live.py`）：按全仓账户口径从前向记录里挑持仓——按日期顺序，空仓时才做；拿着的时候来的信号跳过，卖出当天来的也跳过（钱收盘才回来），同账户模拟。9:25 如果全仓还拿着票，动作改成"今天的信号跳过"；条件单数量写"全部可用资金"；14:50 只看全仓账户的那一只。
- 手机页：账户曲线卡片"全仓一只票（默认）"放前面，"每个信号 1/6 资金"作对照；提醒卡片的条件单说明改成全仓。



## 第一百四十三次（2026-10-21）：策略 F（F1、F2）上手机页；手机页改成「今天 / 策略 / 持仓 / 市场」

- 类型：新策略编号 / 手机页重新设计 / 快照数据合同（只加字段）/ 研究目录定时任务
- 模块：src/quantlab/dipbuy/mobile_export.py、web/mobile_bench/app.js、style.css、sw.js（缓存 v7）、tests/test_dipbuy_mobile_export.py；研究目录 `e6_fwd_2026Q4/f_combo.py`、`e6_fwd_2026Q4/systemd/niuniu-f-combo.*`
- 背景：用户 10-21 16:57 定名 **F1 = 30% E6 + 70% D4**、**F2 = 50% E6 + 50% D4**（组合层，单开字母 F：D 是抄底三层合一，E 定的是不和 A–D 共用资金），要求做到网页上，并且"整体的设计得重新设计一下"；选了"以「今天」为首页"和"交易日时间轴"两个方向。
- 规则：总资产分两份，E6 那份照 E6 全仓一只票，D4 那份照 D4 的规则（每只权重按这一份的钱算）；每月第一个开市日把两份调回目标比例。回测（2010-01～2026-10-19，描述性）：F1 年化 47.1%、最大回撤 −31.1%、年化÷回撤 1.51；F2 58.6% / −41.6% / 1.41。比例是看过这段数据后定的，D4 参数也是样本内。
- 研究目录 `f_combo.py`（WSL 定时器周一到周五 19:30，21:00 再跑一次补晚到的 E6 记录）：重算回测；前向从 10-21 收盘起，E6 那份取前向记录的全仓账户值（每天追加一行到 `f_forward_ledger.json`），D4 那份取 niuniu D4 前向组合；写 `f_combo.json`（格式 `niuniu-f-combo-v1`）后推一次快照。
- 快照（只加字段）：
  - `f`（`_f_view`）：F1、F2 的定义、按账户总资产算的两份金额、回测（月末点、分段、每年）、前向、`rebalance`（下一个开市日是不是调仓日、下次调仓日）；
  - `holdings.plans` 多了 `F1`、`F2`：按 D4 的规则、D4 那份的钱算明天的买卖，`f` 里带两份金额；
  - `e6.live.prep`：08:40 候选表的日期和只数（`e6_live_cands.json`）。
- 手机页：
  - 底栏从 6 个改成 4 个：**今天**（首页）/ **策略** / **持仓** / **市场**；老的偏好里的页签自动换到新页。
  - 「今天」：大号日期 + F1/F2 切换 + 两份钱的分配条，下面一条交易日时间轴（08:40 E6 候选、开盘前月初调仓、09:25 E6 第 1 只和云条件单参数（金额 = E6 那份）、09:30 D4 开盘买卖、14:50 E6 持仓、14:55 D4 到期卖、19:00 收盘后更新），当天会画一条琥珀色"现在"线，过了的时刻变灰，要动手的事点是琥珀色。收盘后显示下一个交易日的安排。网址带 `?now=YYYY-MM-DDTHH:MM` 可在电脑上预览某个时刻。
  - 「策略」：组合 / 抄底 / 打板分组列表，点进去看详情：F1、F2 有规则、分配、前向、回测曲线（对数）、分段和每年对比；D 系列和 A、B 是原来的信号 + 前向；E6 是原来的 E6 页；"说明"也在这里。
  - 「持仓」：F1、F2 排在前面，选 F 时显示两份金额，清单按 D4 那份算；顺手修了持仓搜索框传错参数的问题。
  - 「市场」：原来的概览，文字里的页名改成新的。
- 测试：+6 项（`FViewTests` 5 项、持仓计划含 F1/F2 1 处扩充），手机相关 39 项通过；本机用一次性口令加密的真实快照在 375 宽、浅色 / 深色下逐页看过，没有横向溢出、没有控制台错误。
- 限制：只提醒、不下单；F 的前向从 10-22 起算，起点那天要等 19:30 才记上；月初调仓在回测里是把两份调平，实际做法是已有持仓不动、新开仓按新金额，会有一点差别。


## 第一百四十四次（2026-10-22）：F3（E6 + 独自涨停 + 去掉平稳段，候选）上手机页

- 类型：新策略编号（候选）/ 手机页 / 快照数据合同（只加字段）/ 研究目录提醒逻辑
- 模块：src/quantlab/dipbuy/mobile_export.py、web/mobile_bench/app.js、style.css、sw.js（缓存 v8）、tests/test_dipbuy_mobile_export.py；研究目录 `e6_fwd_2026Q4/f3_cond.py`（新）、`f_combo.py`、`e6_live.py`
- 背景：10-21 晚在 E6 的买入票上试了"哪种情况更容易赚钱"（行业热度、行业和大盘、大盘情绪），"同行业昨天没有别的涨停"和"大盘 z 不在平稳段"两条最明显。用户 10-21 定名 **F3**（"还是f3吧，这个符合研究的顺序，容易记忆"），要求"f3策略做进网页里"。
- 规则：E6 全仓一只票照旧（rk1、开盘涨停不做、触板买、封住就拿、最多 5 天），再加两条，都只用前一天收盘就知道的数：① 这只票所在申万一级行业，前一天没有别的收盘涨停（非 ST、上市满 5 天；行业用当前分类）；② 大盘 z（引擎等权 z）不在 −0.4～+0.6 之间。两条都满足才做，否则这一天不做。
- 回测（2010-01-04～2026-10-19，描述性，**条件是看过这段数据后挑的，属于探索，不是验证**）：E6 信号 787 个里留下 187 个、成交 157 笔，每笔平均 +5.6%、胜率 58%；年化 63.0%、最大回撤 −28.8%、年化÷回撤 2.19、最长水下 356 天。对照 E6 全仓一只：76.4% / −70.5% / 1.08。分段：2010–2018 F3 72.8%（E6 48.4%），2019–2024 63.0%（104.2%），2025–2026 21.8%（156.1%）——近两年 F3 明显落后 E6。
- 研究目录：
  - `f3_cond.py`：预先算好每天的涨停、各行业涨停只数、大盘 z；`info(买入日, 代码)` 给出前一天、行业、同行业别的涨停只数、z、做不做和原因。
  - `f_combo.py`：回测加 F3（`f3_backtest`：分段和每年都对照 E6）；前向从 10-21 收盘起，E6 前向记录里每个信号按 F3 条件过一遍，按全仓账户模拟出 F3 的账户值，台账加 `f3` 列；`forward` 加 `f3_holding`、`f3_signals`（最近 20 个 E6 前向信号和 F3 判断）、`series.F3`。
  - `e6_live.py`：08:40 准备候选时顺带算 F3 条件（要载入日线面板，08:40 这一步多花约 45 秒），每只候选带上行业、同行业涨停只数、做不做；9:25 的提醒在 E6 动作后面加一行 F3 的判断（第 1 只能不能做、为什么）；14:50 收盘前同时看 E6 和 F3 的持仓。
- 快照（只加字段）：`f.defs` 多了 F3（`kind='e6_filter'`，全部钱按 F3 做，`backtest` 带信号数、每笔、胜率、分段、每年、曲线）；`f.forward` 加 `f3_holding`、`f3_signals`；`e6.live.prep` 加 `f3`（z、是否平稳段、错误）。
- 手机页：
  - 「今天」顶部切换改成 F1 / F2 / F3，选 F3 时分配条显示"全部钱按 F3 做（全仓一只）"并标"候选"；时间轴换成 F3 的：08:40 大盘 z 和是否平稳段、09:25 F3 判断和云条件单参数（不满足就写"不做"和原因）、14:50 F3 持仓、19:00 更新；F3 没有月初调仓那一行。
  - 「策略」：组合组改名"F 系列"，F3 详情页有规则说明、今天的判断、前向曲线、最近 E6 信号逐个的 F3 判断表、回测（数字块、对数曲线、分段和每年对照 E6）。
  - E6 页的今天提醒里也带一行 F3。
  - 说明页"F 系列"一节加了 F3。
- 测试：+1 项（`test_f3_is_an_e6_filter_with_all_money`），1 项扩充（`e6_live.prep` 的 `f3`）；手机相关 87 项通过；`node --check` 通过。研究目录：10-21、10-22 的准备和 10-21 回放开盘都跑过（10-21 第 1 只开盘涨停，F3 也不做）。
- 限制：只提醒、不下单；F3 是候选，条件和阈值都是在 2010–2026 上看出来的，没有在没用过的数据上验证（2007–2009 还没算过，可以先登记再测）；行业用的是当前分类，回测里有一点后视。


## 第一百四十五次（2026-10-22）：F4（E6 + 去掉平稳段，候选）上手机页

- 类型：新策略编号（候选）/ 手机页 / 快照数据合同（只加字段）/ 研究目录提醒逻辑
- 模块：src/quantlab/dipbuy/mobile_export.py、web/mobile_bench/app.js、style.css、sw.js（缓存 v9）、tests/test_dipbuy_mobile_export.py；研究目录 `e6_fwd_2026Q4/f3_cond.py`、`f_combo.py`、`e6_live.py`
- 背景：10-22 分析 F3 近两年为什么少赚（`e6_f3_2526.md`：条件①"同行业没有别的涨停"随着涨停越来越多几乎不再满足，2024–2026 年只有 2、4、1 个信号）；参照里"不看行业、只去掉平稳段"表现不错。用户 10-22 00:47："不看行业、只去掉平稳段，这个也加一个吧叫f4"。
- 规则：E6 全仓一只票照旧，再加一个条件：前一交易日收盘的大盘 z（引擎等权 z）不在 −0.4～+0.6 之间才做，不看行业。
- 回测（2010-01-04～2026-10-19，描述性，**平稳段边界是看过这段数据后挑的，属于探索，不是验证**）：E6 信号 787 个里留下 512 个，每笔 +3.3%、胜率 50%；年化 85.4%、最大回撤 −53.3%、年化÷回撤 1.60、最长水下 433 天。分段：2010–2018 +63%（E6 +48%），2019–2024 +112%（+104%），2025–2026 +126%（+156%）；2024 / 2025 / 2026 账户 +335% / +188% / +51%，最差一年 2022 −2.7%。和 F3 比：近几年信号多、赚得多，回撤大（F3 −28.8%）。
- 研究目录：
  - `f3_cond.py`：`info(..., fid='F3'|'F4')`，`decide(n_other, z, ind=True)`，F4 不看行业（对不上行业也照样按 z 判断）。
  - `f_combo.py`：`F4_DEF`，F3 / F4 共用 `filter_backtest`、`filter_forward_flags`；前向台账多一列 `f4`（基数那天补 1），`forward` 多 `f4_holding`、`f4_signals`、`series.F4`。
  - `e6_live.py`：08:40 每只候选多带 `f4`（只看 z）；9:25 `open.f4` 给出 F4 的判断；14:50 `close.f4_holdings` 看 F4 自己的持仓。F3 的函数改成 F3 / F4 通用（`filt_open`、`filt_holding`）。
- 快照（只加字段）：`f.defs` 多了 F4（`kind='e6_filter'`，`cond` 里没有 `max_other`）；`f.forward` 加 `f4_holding`、`f4_signals`。
- 手机页：
  - 「今天」顶部切换改成 F1 / F2 / F3 / F4（四个按钮收窄一点，375 宽放得下）；选 F4 时时间轴：08:40 昨收 z、9:25 F4 判断和云条件单参数、14:50 F4 持仓、19:00 更新。F3 / F4 共用一套写法（按 `cond` 里有没有 `max_other` 决定看不看行业）。
  - 「策略」F 系列多一行 F4，详情页同 F3 的结构（规则、今天的判断、前向、"最近的 E6 信号，F4 做不做"、回测对照 E6 全仓）。
  - E6 页的 9:25 提醒和 14:50 持仓里 F3、F4 各一行。
  - 说明页"F 系列"加 F4。
- 测试：+1 项（`test_f4_is_also_an_e6_filter`）；手机相关 103 项通过；`node --check` 通过。研究目录：10-21 / 10-22 的准备、10-21 回放开盘都跑过（10-21 第 1 只海洋王开盘涨停，F3、F4 都不做；F4 的条件本身是满足的）。本机用临时口令加密的真实快照（加一份假的 9:25 让 F3 / F4 都走到"设条件单"那一支）在 375 宽、浅色 / 深色下看过「今天」F3 / F4、F4 详情、E6 页，没有横向溢出、没有脚本错误。
- 限制：只提醒、不下单；F4 是候选，平稳段边界是在 2010–2026 上看出来的，没有在没用过的数据上验证；F3 / F4 的前向都从 10-21 收盘起算。


## 第一百四十六次（2026-10-22）：F3 / F4 详情页把信号写清楚

- 类型：手机页内容补全 / 快照数据合同（只加字段）
- 模块：src/quantlab/dipbuy/mobile_export.py、web/mobile_bench/app.js、style.css、sw.js（缓存 v10）、tests/test_dipbuy_mobile_export.py；研究目录 `e6_fwd_2026Q4/f_combo.py`
- 背景：用户 10-22 01:03："f4在页面，策略详情里内容缺了，没有写明白信号"。原来的详情页只写了"先看 E6：打分第 1……"，候选是什么、怎么打分、哪几步会不做、现在能不能做都要回 E6 页找；9:25 之前也看不到下一个交易日的大盘条件。
- 详情页（F3、F4 共用）改成：
  - **信号怎么来**：按顺序写全：候选（昨天收盘涨停的主板非 ST 股）→ 9:25 按"开盘涨幅名次 + 昨日连板名次"选第 1 只 → 开盘就涨停不做 →（F3）同行业昨天有别的涨停不做 → 昨收大盘 z 在平稳段不做 → 云条件单怎么设 → 14:50 怎么卖、最多 5 天 → 全仓一只、拿着时跳过。
  - **下一个交易日 / 今天**：9:25 之前写"昨收大盘 z 多少、在不在平稳段 → 明天做不做、9:25 看什么"，加上昨天连板最高的几只和现在的持仓；9:25 之后显示当天的判断。
  - **每天的第 1 只怎么做的**：前向表的结论改成"做了 / 不做（原因）/ 没交易（条件满足但开盘涨停或没摸板）/ 跳过（当时拿着别的票）"，收益只在真做了的那行写。
  - **回测里最近做过的 15 笔**：买入日、股票、昨收 z、收益。
- 快照（只加字段）：`f.forward.z_now`（面板最后一天收盘的大盘 z、是否平稳段）；`f.forward.f3_signals[] / f4_signals[]` 多 `taken`（F3 / F4 自己的全仓账户真的做了）；`f.defs[F3/F4].backtest.recent`（回测最后 15 笔）。
- 测试：F4 那项扩充（`recent`、`z_now`）；手机相关 103 项通过；`node --check` 通过；本机临时口令加密的真实快照在 375 宽、浅色 / 深色下看过 F3、F4 详情，没有横向溢出、没有脚本错误。


## 第一百四十七次（2026-10-23）：F5（F4 + 30 秒涨速提前买，候选）上手机页

- 类型：新策略编号（候选）/ 手机页 / 快照数据合同（只加字段）/ 研究目录提醒逻辑
- 模块：src/quantlab/dipbuy/mobile_export.py、web/mobile_bench/app.js、style.css、sw.js（缓存 v11）、tests/test_dipbuy_mobile_export.py；研究目录 `e6_fwd_2026Q4/f5_l2.py`（新）、`f_combo.py`、`e6_live.py`
- 背景：10-22 晚上在已用过的 2023–2026 年逐笔数据上探索"涨得快就提前买"，E6 第 1 只摸板之前一旦"涨幅 ≥ 7% 且最近 30 秒涨 ≥ 3 个点"就 3 秒后挂涨停价，比摸板后 3 秒挂单每天多 +1.17%（E6S v1 的 H1，正在没用过的 2017–2022 年逐笔上预登记检验）。用户 10-23 02:06："那3个点的这个先记做一个新的f"；02:20 定：F5 = F4 的日子 + H1 的买法，上页面、只放汇总数字。
- 规则：日子同 F4（前一交易日收盘大盘 z 不在 −0.4～+0.6 才做 E6 第 1 只，开盘涨停不做）；买法：摸到涨停之前，一旦涨幅 ≥ 7% 且最近 30 秒涨了 ≥ 3 个点（按昨收），马上以涨停价买入全部可用资金；一直没出现就照 F4 摸板再挂。卖法同 E6。
- 数据：成交只能按 QDC 逐笔数据推断（挂单 3 秒后到，(a) 有低于涨停价的成交 / (b) 有主动买 / (c) 后挂的涨停买单被动成交 / 没有逐笔委托时用快照排队），所以回测只算有逐笔子集的年份。**QDC 数据原来定的是只在本地研究；用户 10-23 同意 F5 在页面上放由它算出的汇总数字**，逐笔数据本身、每笔的成交推断明细都不进快照（测试 `test_f5_speed_buy_keeps_only_summary_numbers` 管着）。
- 回测（2023-01-10～2026-10-15，描述性，**H1 和平稳段边界都是看过这段数据后挑的**）：F4 的日子 123 个，全仓做了 70 笔，提前买 55 次（其中当天没摸板 5 次；摸板后 3 秒本来排不上、提前才买到的 5 次）；年化 136.5%、最大回撤 −33.5%、年化÷回撤 4.08、最长水下 101 天。同口径 F4（摸板后 3 秒、同样按逐笔推断）年化 99.5%、回撤 −35.5%；F4 理想成交 138.5%、−35.5%。也就是说提前买基本把"摸板后 3 秒买不到"的损失补了回来。
- 研究目录：
  - `f5_l2.py`：每个 E6 第 1 只、开盘没涨停的日子（冻结构建器候选），当天有逐笔子集就算原做法和 H1 的成交判断、入场价（调冻结的 `dragon_fill_2026Q4/fill_lib_s.py`），缓存 `f5_fills.parquet`，只算新的。
  - `f_combo.py`：`F5_DEF`（`buy=dict(kind='speed', lv=0.07, w=30, sp=0.03)`）、`f5_frame`、`f5_backtest`（F5 / F4 同口径 / F4 理想三条账户）、`f5_forward`（前向从 10-21 收盘起，逐笔下到哪天补算到哪天；每天第 1 只的结论：提前买 / 摸板后买到 / 没买到 / 待逐笔 / 不做）。F5 出错不影响 F1–F4。
  - `e6_live.py`：9:25 `open.f5` 用 F4 的条件判断，给出盯盘价位（涨 7% 的价、30 秒 3 个点是多少元）和兜底的云条件单；14:50 `close.f5_holdings`。10-22 回放核对过（海洋王开盘涨停，F5 不做）。
- 快照（只加字段）：`f.defs[F5]` 多 `buy`；回测多 `cmp_label`、`ideal_total`、`n_early`、`n_early_notouch`、`n_grab`、`n_missing_l2`、`l2_from`、`l2_last`、`error`；`f.forward` 加 `f5_holding`、`f5_signals`、`f5_note`、`f5_l2_last`。
- 手机页：「今天」顶部切换 F1–F5（五个按钮再收窄，375 宽放得下）；选 F5 时 9:25 写盯盘价位和兜底条件单，并说明同花顺云条件单设不了 30 秒涨速；19:00 说明 F5 要等逐笔数据补算。「策略」F 系列多一行 F5（回测标明从 2023 起）。F5 详情页：信号一步一步写（买法那步单独写、加"为什么提前"），前向表按逐笔结论打标签，回测最近 15 笔多"买法 / 便宜多少"，回测对照列换成"F4 同口径"并写出 F4 理想成交。
- 测试：+1 项；`test_dipbuy_mobile_export.py` 39 项通过；`node --check` 通过；本机临时口令加密的真实快照在 375 宽看过「策略」列表、F5 详情、「今天」F5，没有横向溢出、没有脚本错误。
- 限制：只提醒、不下单；F5 是候选，H1 正在 2017–2022 年逐笔上检验，结果出来前只记前向；F5 的前向要等 10-21 以后的逐笔数据（现在逐笔到 10-15），没有自动下载新的逐笔包；成交是推断不是真实成交；30 秒涨速要盯盘或程序，云条件单做不到。


## 第一百四十八次（2026-10-27）：F6（F5 + 下单时别的昨日涨停至少 1 只封着，候选）上手机页；用户的 F5 实盘状态面板一起提交

本次提交里有两部分改动，作者不同，分开记。

### A. F6 上手机页（Claude）

- 类型：新策略编号（候选）/ 手机页 / 快照数据合同（只加字段）/ 研究目录提醒逻辑
- 模块：src/quantlab/dipbuy/mobile_export.py、web/mobile_bench/app.js、style.css、sw.js（缓存 v18）、index.html（`app.js?v=18`）、tests/test_dipbuy_mobile_export.py；研究目录 `e6_fwd_2026Q4/f6_l2.py`（新）、`f_combo.py`、`e6_live.py`
- 背景：10-24～10-27 在已用过的 2023–2026 年逐笔上找 F5 的改进（排队、第 2 只、阈值、开盘卖、情绪过滤 / 仓位 / 退出、行业、打分权重、分阶段打分、盘中情绪、F/D4 配比都试过，都没留下）。最后留下的一条：F5 下单那一刻，别的昨日涨停股（冻结构建器候选，主板非 ST，不算它自己）一只都没封在涨停价上就不买。探索结果：去掉的 17 笔每笔 −1.53%，留下 78 笔每笔 +6.30%。用户 10-27："按照这个来吧，可以的话，这个感觉可以叫f6了"，随后"f6相关的web都做好"。F6 已预登记（研究目录 `preregistration_F6_v1.md`，提交 1e2a2c5），等 2017–2022 年逐笔检验一次。
- 规则：日子和买法同 F5；多一条：下单时刻 t0（提前触发就是触发时刻，否则是摸板时刻）之前，别的昨日涨停候选里至少 1 只最后一笔成交价 ≥ 它自己的涨停价，才买。
- 回测（2023-01-10～2026-10-15，描述性，规则是看过这段数据后挑的）：做了 62 笔，因"一只都没封"跳过 17 次；年化 163.5%、最大回撤 −33.5%、年化÷回撤 4.88；同口径 F5 年化 136.5%、回撤 −33.5%。
- 数据：同 F5，只放汇总数字，逐笔数据、每笔的成交推断明细、每天的涨停池明细都不进快照（测试 `test_f6_peer_rule_keeps_only_summary_numbers` 管着）。
- 研究目录：
  - `f6_l2.py`：每个 F5 的买点算 t0 时刻别的昨日涨停封着几只（调冻结的 `test_f6.peer_seal`），缓存 `f6_peers.parquet`，只算新的。
  - `f_combo.py`：`F6_DEF`（`peer=dict(min_sealed=1)`）、`f6_frame`；`f5_backtest` / `f5_forward` 加参数可复用给 F6（对照换成 F5 同口径，多 `n_skip`）。F6 出错不影响 F1–F5。
  - `e6_live.py`：9:25 `open.f6`（同 F5 的判断，提醒文字加"下单前看一眼涨停池"）；14:50 `close.f6_holdings`。
- 快照（只加字段）：`f.defs[F6]` 多 `peer`；回测多 `n_skip`；`f.forward` 加 `f6_holding`、`f6_signals`、`f6_note`、`f6_l2_last`。
- 手机页：「今天」顶部切换 F1–F6（`.seg.n6` 再收窄）；选 F6 时 9:25 的盯盘提醒多一条涨停池规则。「策略」F 系列多一行 F6。F6 详情页：信号步骤多"下单前再看一眼"、回测对照列换成"F5 同口径"并写跳过次数、组成里多 F5 按钮。用户的实盘状态面板只在 F5 详情显示（交易程序按 F5 做）。
- 部署：`deploy_mobile.upload_site` 不再上传 `web/mobile_bench/*.conf`（nginx 配置片段只是说明，不该放进站点根目录）。
- 测试：+1 项；`test_dipbuy_mobile_export.py` 39 项通过；`node --check` 通过；`f_combo.py` 跑通、快照已推、站点文件与本地一致。这次没在本机用临时口令看渲染效果。
- 限制：只提醒、不下单；F6 是候选，2017–2022 检验前只记前向；"封着"按逐笔最后一笔成交价算，实盘看涨停池时以买一挂涨停价为准，两者可能有几秒差；F6 前向同样要等 10-21 以后的逐笔数据。

### B. F5 实盘状态面板（用户）

- 作者：用户（10-27 前在工作区里改的，未单独提交；用户选择和 A 一起提交）。
- `web/mobile_bench/app.js`：F5 详情页顶部 `viewLiveTrade`，读同域 `/api/trade/status`，显示 Windows 上交易程序推送的最后一次状态，带"刷新实盘状态"按钮；电脑关机或程序没开时显示最后一次状态。
- `scripts/mobile/deploy_mobile.py`：nginx 模板加 `location /api/trade/`，转发到服务器本机 `127.0.0.1:8800`（超时 5s / 10s，请求体上限 256k）。
- `web/mobile_bench/nginx-api.conf`：同一段 location 的说明片段（宝塔手动配置用；不上传到站点）。
- `sw.js` 缓存 v11 → v17、`index.html` 引用 `app.js?v=17`（A 里再升到 v18）。
- 说明：交易程序和 8800 端口的服务不在本仓库；Claude 没有运行或对接下单程序。


## 第一百四十九次（2026-10-27）：F 系列详情页回测记录可以看全部笔

- 类型：手机页内容 / 快照数据合同（字段不变、条数变多）
- 模块：web/mobile_bench/app.js、sw.js（缓存 v19）、index.html（`app.js?v=19`）、tests/test_dipbuy_mobile_export.py；研究目录 `e6_fwd_2026Q4/f_combo.py`
- 背景：用户 10-27 16:05："现在回测记录里只有15笔，能不能多一点"。
- 改动：
  - `f_combo.py`：`filter_backtest`、`f5_backtest` 的 `n_recent` 默认改成 None（全部笔，新的在前）。快照里 F3 157 笔、F4 370 笔、F5 70 笔、F6 62 笔；快照从约 1.0 MB 变成 1.5 MB。
  - 手机页：F3–F6 详情的"回测里最近做过的 15 笔"默认还是 15 笔，下面加"展开全部 N 笔 / 收起"按钮；收起时滚回这张卡片。
  - 每笔的字段和以前一样（买入日、股票、昨收 z、收益；F5 / F6 多买法和便宜多少），没有新增逐笔明细。
- 测试：`test_dipbuy_mobile_export.py` 39 项通过（F4 那项加了 300 笔全带上的检查）；`node --check` 通过；快照已推、站点已部署。
- 限制：只提醒、不下单；回测是描述性的。


## 第一百五十次（2026-10-27）：F5 / F6 回测往前接到 2017；页面写上 2017–2022 的检验结果

- 类型：手机页内容 / 快照数据（字段不变）
- 模块：web/mobile_bench/app.js、sw.js（缓存 v20）、index.html（`app.js?v=20`）；研究目录 `e6_fwd_2026Q4/f_combo.py`
- 背景：
  - 10-27 2017–2022 逐笔全部抽完（2018 两个坏包重下补齐，缺 0）。
  - E6S v1/v2/v3 和 F6 v1 正式检验各跑一次，全部否定（研究目录 964d9e0）：H1 每天多 +0.20%（p_Holm 0.31）；F6 方向相反（p 0.82）。
  - 用户 17:59："顺便你把web的数据补全，是不是都测试完了"。
- 改动：
  - `f_combo.py`：`L2_FROM` 从 2023-01-01 改成 2017-01-01，F5 / F6 回测从 2017 年起；F5 的说明写上 H1 没通过；F6 名字改成"（检验没通过）"，说明写上检验结果和"只作对照"。
  - 手机页：「策略」列表 F5 / F6 的副标题写检验结果；F6 详情"下单前再看一眼"那步加上 2017–2022 的反向结果；回测脚注改掉"正在下"；说明页 F 系列加上 F5、F6。
- 回测（2017-01-09～2026-10-15，成交按逐笔推断）：
  - F5：214 笔，年化 94.7%、最大回撤 −53.3%；
  - F4 同口径（摸板后 3 秒）：年化 72.8%、回撤 −61.1%；F4 理想成交：91.4%、−53.3%；
  - F6：171 笔（跳过 87 次），年化 65.8%、回撤 −63.3%、年化÷回撤 1.04。
  - 2023–2026 年的数字不变（F5 136.5% / −33.5%）。
- 测试：`test_dipbuy_mobile_export.py` 39 项通过；`node --check` 通过；快照已推、站点已部署。
- 限制：只提醒、不下单；2017–2022 年已经用来做过检验，回测是描述性的；F6 留在页面上只作对照，去留等用户定。


## 第一百五十一次（2026-10-28）：F5 卖法改成 14:50 没封住就卖

- 类型：策略规则 / 手机页内容 / 快照数据（字段不变）
- 模块：web/mobile_bench/app.js、sw.js（缓存 v21）、index.html（`app.js?v=21`）；研究目录 `e6_fwd_2026Q4/f_combo.py`、新增 `f5_exit.py`
- 背景：
  - 用户 10-28 20:50 问"如果是14.50分卖呢"，要求测试更早的卖出时刻。
  - `f5_selltime.md`（研究目录 3fe03de，描述性）：2020–2026 年 F5 168 笔，收盘卖年化 137% / 回撤 −53%，14:50 卖 146% / −49%。上午卖两段方向相反，回撤更大。
  - 用户 21:15："那直接改f5 顺便 数据计算也算改了"。
- 改动：
  - `f5_exit.py`：从买入第二天起每天看 14:50 那根 5 分钟线的收盘价。还在涨停价就拿，不在就按这个价卖；第 5 天 14:50 卖。
    - 2020-01-02 以前没有分钟线，照收盘规则。
    - 某天缺分钟线，用收盘价代替。
    - 日线还没更新到的持仓，保持原路径。
  - `f_combo.py`：
    - `f5_frame` 对 F4 日子的行换成 14:50 路径，原路径留在 `path_d_close` / `path_f_close`。F6 和 F5 卡片里的 F4 对照用同样的卖法。
    - F5 规则和说明写上新卖法和改前的数字，加 `exit` 字段。
    - F6 规则写"卖法同 F5"。
  - 手机页：
    - F5 / F6 详情"卖"那一步改成"14:50 没封住就马上卖，不等收盘"，并写明 2017–2019 照收盘算、这次改动不是正式检验。
    - 说明页 F5 一条加上卖法改动。
- 回测（2017-01-09～2026-10-27，成交按逐笔推断）：
  - F5：215 笔，年化 95.1% → 99.9%，回撤 −53.3% → −49.0%。
    - 2020–2022：133.8% → 134.6%，回撤 −53.3% → −49.0%。
    - 2023–2024：156.9% → 162.5%。
    - 2025–2026：116.3% → 139.4%，回撤 −25.4% → −32.9%。
  - F6：66.2% → 65.1%，回撤 −63.3% 不变。
  - F4 同口径对照：73.2% → 73.1%。
- 测试：`test_dipbuy_mobile_export.py` 通过；`node --check` 通过；快照已推、站点已部署。
- 限制：只提醒、不下单。14:50 的价格按 5 分钟线收盘价算，没算开板回封、排队和滑点。2020–2026 年的数据已经用过多次，这次改动是描述性的，不是检验。


## 第一百五十二次（2026-10-29）：F5-1（F5 + 持仓日开板放巨量就卖，候选）上页面

- 类型：新候选策略 / 手机页 / 快照字段（只加字段）
- 模块：`src/quantlab/dipbuy/mobile_export.py`、`tests/test_dipbuy_mobile_export.py`、web/mobile_bench/app.js、style.css（`.seg.n7`）、sw.js（缓存 v22）、index.html（`app.js?v=22`）；研究目录 `e6_fwd_2026Q4/f5_1.py`（新）、`f_combo.py`
- 背景：
  - 10-29 用户要求用量价判断持仓是不是在出货、提前卖。
    - 量比口径用户定：同时刻；分母去掉一字板和缩量日；9:30 起每分钟比；前 N 分钟和前几天平均的前 N 分钟比。
  - 研究目录 `dist_v6.md`（描述性，2020–2026 逐笔）：
    - 累计量比 > 5 的 7 笔全部卖对，平均少亏 8.6 个点；
    - 只到 4～5 倍的 7 笔不行。
  - 预登记的 DIST v1（另一套规则）在 2017–2019 上方向相反。这一条的门槛是看着 7 笔定的，没检验。
  - 用户 17:23 定名 F5-1、17:27 "先做124吧"：回测、前向、页面，盘中提醒以后再说。
- 改动：
  - `f5_1.py`：
    - 持仓日 9:30～14:49 每分钟看：此刻价格 < 涨停价，且从 9:25 起到这一分钟的累计量 > 分母日同一分钟累计量平均 × 5 → 按此刻价格卖。
    - 分母日：往前 20 天里有逐笔、不是一字板、日量 ≥ 中位 × 0.3 的最近 5 天，少于 3 天不用。
    - 结果缓存在 `f5_1_vol.parquet`，只算新的。
  - `f_combo.py`：
    - 加 `F51_DEF`（`base='F5'`、`exit.kind='vol_ratio'`）；
    - `f5_backtest` 加 `cmp_x`，对照按 F5 原路径算；
    - 前向字段 `f5-1_*`；
    - 每笔带 `vol`（是不是放量提前卖的）。
  - 快照：
    - F5-1 进 `F_FILTER`；
    - defs 多 `exit`、`base`；
    - backtest 多 `n_volsell`、`volsell_years`；
    - forward 多 `f5-1_holding/signals/note/l2_last`。
    - 只放汇总数字，逐笔和每个持仓日的量比不进快照。
  - 手机页：
    - 策略列表加 F5-1；
    - 详情里"信号怎么来"多一步"开板放巨量就卖"，对照写"F5 同口径"；
    - 回测写上放量提前卖了几笔，每笔表格里标"放量卖"；
    - 9:25 的买入提醒沿用 F5 的（`liveKey`）；
    - F5-1 页不显示 F5 的实盘状态面板；
    - 说明页加 F5-1；
    - 「今天」的策略切换支持 7 个。
- 回测（2017-01-09～2026-10-27，成交按逐笔推断）：
  - F5-1：215 笔，放量提前卖 8 笔，年化 107.4%、回撤 −49.0%；
  - F5：99.9%、−49.0%；
  - 差别在 2023–2024（163% → 199%）和 2025–2026（139% → 153%）。
- 测试：`test_dipbuy_mobile_export.py` 40 项通过（加 F5-1 只收汇总数字一项）；`node --check` 通过；快照已推、站点已部署。
- 限制：
  - 只提醒、不下单，盘中每分钟看量的提醒还没做。
  - 门槛只在 7 笔上看过，2020–2026 数据已用过多次，是描述，只记前向。
  - 2017–2019 年逐笔不全，那几年很多持仓日用不上这一条。

## 2026-11-18 · 手机页 F 系列列表与组合回测

修复 F 批次读取误置于 E6 导出导致的快照错误。F7-1 与 F8-1 进入 F 系列定义、今日选择器和共享组合详情，主回测、按年缩放及研究对照分开展示。已从公网回读当日密文，核对 12 个策略入口和两条 1,658 日曲线。手机导出与概览回归 61 项通过。研究仓留存本次生产增量。

## 2026-11-18 · 手机 Web 全站检查 v59

修复下拉刷新及实盘状态缓存，统一 F 系列列表日期与年化展示。净值图保留逐日路径，按点击位置查值。每日发布器会拦截缺少已登记栏目的快照。公网验证五个页签和 21 个策略入口，断网与重连通过，手机版回归 71 项通过。

## 2026-11-18 · Web 策略逐年对照 v60

20 个策略详情均可选择对照账户，显示年度收益、同区间百分点差和完整年度领先次数。A、B、D 至 D4 采用 11 月 7 日审计账本，七份日净值哈希与独立审查一致。两种宽度的公网页面、不同截止日、无记录年份和分年缩放均已验证。手机版回归 71 项通过。

## 2026-11-18 · 手机 Web 滚动与刷新 v61

移除站点下拉刷新，根滚动区域关闭浏览器过度滚动动作。已打开的页面后台读取快照，保留阅读位置、策略对照和展开项；实盘状态可独立更新。

## 2026-11-18 · Web 历史账户复核 v62

F7 使用 20 万元 1,658 日容量回放，年化 93.05%。E6、F1–F6 存量历史接回复核账本，F6 对未知盘口列出两个情景；七本抄底审计账户与说明页共用指标。公网验证 20 个策略详情、说明页及 400 组按年对照。

## 2026-11-19 手机策略同窗比较

策略页和逐年对照读取 site_common_20261119 的同窗账户，覆盖 A、B、D、E 和 F。入场前本金 20 万元，窗口 2020-01-02 至 2026-11-06，扣费年化按实际日历跨度。详情保留原登记回测和前向数据。快照导出验证比较文件哈希，推送收据检查已发布的数据段。研究端保留逐日资金和测试。


## 2026-11-20 手机 Web · F7-3 与条件代号

策略目录、全站入口及各 F 策略详情引用 docs/guide/f-series-conditions.json。F7-3 在加密快照展示 1,658 日组合历史，并可与相同闲钱 D4 原账户逐年比较。交易策略注册和实盘选择不受本次页面更新影响。

## 2026-11-20 手机 Web v74

F7-3 首屏可切换过滤影响与 D4 贡献，参照均为同窗专项账户。组合简式短名支持原位展开，定义由统一条件目录提供。

## 2026-11-20 手机 Web v75

F7-3 新增 19 笔跳过交易的买前证据、原主仓买卖回报及模拟占款天数。广百为窗后案例。底部五个页签同排显示。

## 2026-11-20 手机 Web v76

五页签及各详情审查。新增计划下一项、实盘重试、家族及收益视图、回撤日期对照、字典搜索和长页目录。持仓浮盈按股数乘收盘与成本价差汇总，未知成本单列。

- 2026-11-23 · 手机实盘页 v88 将主仓门控移到运行信息下，按实盘交易日匹配盘前阶段，优先展示运行回报，D4 区分尚未回报与关闸。静态文件公网哈希、离屏手机页面与读权限检查通过。发布基线 v87 未纳入主分支，本次保留单独补丁。

## 2026-12-10 手机 Web v98

策略目录、查询、专项对比和规则字典收录 G1 v2 与 P1。实盘与首页按组合字段显示 P1、股票策略和带日期的 G1 回执。12 月 10 日盘后 G1 暂无回执。公网解锁验收覆盖 390 与 1280 像素宽度，回归 52 项及 3 项子测试通过。日更目录重建与线上解密结果一致。工作副本沿用未提交的既有发布基线，增量补丁保存在 artifacts/mobile-web-20261210-p1-v98/site.patch。

## 2026-12-10 手机 Web v100

首页默认展示 P1 实盘，区分研究计划。首页与实盘共用日程、按合同核对的剩余量、北京时间及分母日验收。G1 和 P1 可按代号检索，P1 的全闲钱模拟在比较页单独标明。首次解锁复用已下载密文，历史详情读取独立的完整研究快照，旧发布端更新 data.json 不覆盖该文件。日常发布已实际运行，桌面和手机宽度公网解锁通过。Web 回归 74 项及 3 个子测试通过。分母回执由自动化交易仓提交 0335d64 提供。

### 2026-12-14　手机 Web v101 跟进 P2 和 G4

- 首页、实盘详情、策略目录、代号和收益对比联动。F5-4 近五日居首记录和跳过结论分开展示。盘前门控覆盖与实盘实际候选分别标注。
- 增加 G4 日线批次、行情覆盖、采样、撤单待确认、均价待核实、止盈止损及 14:45 到时平仓与 14:55 余仓核对。保留 P1 兼容，不增加交易控制。
- 区分券商快照、程序心跳与研究快照。切回前台刷新，保留展开的委托与键盘焦点。回放按需读取，原加密缓存保留。
- 隔离回归覆盖 5 种视口、跨日旧账本、故障重试、部分成交与权限隔离。手机站原回归 76 项和状态接口 8 项通过。

## 2026-12-17　增加可检索的只读研究日志

手机站 v102 增加独立加密页面和只读打包工具，汇集自动化研究仓已提交的报告、方法与补充记录，标注来源文件和版本。研究编号不等于上线版本。支撑后续按提交单独追加快照，未新增后台调度。只更新静态页面和加密日志，无交易接口、服务、持仓、行情和委托改动。

用隔离口令在无界面 Chromium 上逐篇打开 131 篇、210 份文档，覆盖 320、390、768、1024 和 1440 宽度、深浅主题、搜索筛选、目录、深链接、错误口令、锁定与零交易请求。用原发布环境确认站点轻量快照和正式日志同口令可解密。没有操作真实手机或券商客户端。代码和文档随本次 Web 变更独立提交。

## 2026-12-17　手机 Web v103 展示 P5 实盘组合和历史对照

首页实盘区域与实盘页按回报识别组合。P5 沿用 P4 执行进程，只有明确的 P5 标识或 P4 搭配 P5 的 D4 决策回执才显示 P5。原闸门关闭、分歧暂停与缺少篮子分开展示。共享资金只显示一次。F5-4、D4、G4 三张卡分别显示运行状态与持仓市值，核对券商代码和数量，G1 兼容字段不重复计入。缺回报、重复归属、快照待更新和未完成委托保留核对提示。

策略目录及收益对比新增 P5。规则、方法入口和 126 组 P4 对照来自自动化研究仓 3ed23091a。以七档本金、两档 D4 额外买入成本查看 2020 至 2026 逐年重开和两个连续区间，截止 2026-11-06。收盘回撤、期末资产相对变化和去掉最佳两个月的敏感性分开说明。既有历史重复用于筛选，未完整模拟排队和实盘延迟。

构建时用 scripts/mobile/build_p5.py 读取固定提交的校验清单、对照表和一致性记录。正式 p5-study.json 使用本站口令加密，仅部署密文。隔离验证使用 --test 生成独立的 p5-study.test.json 交给 scripts/mobile/check_p5_web.py，测试密文不发布。静态发布只替换应用脚本、样式、首页、离线外壳和独立回测密文。没有更改交易服务或订单逻辑。

手机站原有 76 项回归通过。离屏 Chromium 用模拟持仓验证 P5 四种视口以及原 P2 五种场景，含深浅色、空仓与有仓、别名去重、数量冲突、过时快照、故障重试及回测选择。公网五个发布文件逐项校验一致，正式首页、研究日志、回测均解密通过，只读状态接口确认 P5 回执。未在真实手机或券商客户端操作。工作目录根部四份原有未跟踪文档触发目录清单检查，保留原文件，另按本次 Git 暂存树校验。网页、构建工具、测试和本记录随本次独立提交。

## 2026 年 12 月 18 日 · P6 B 回测与实盘状态分开显示

- 本次独立提交包含策略入口、资金使用变化、逐年与复投、七档本金及 30 万压力对照，增加 P5 与 P6 研究日志分类。实盘页只根据现有进程回报提示 P5，运行版和历史模拟分列。未调整账户连接与交易配置。
- 构建器固定交易研究提交，校验 576 个账户、资金配对、回撤、收益率、时点列与加解密。正式日志保留线上 153 组 300 篇并合入 6 组 13 篇，独立密文不进入源码库。站点使用 104 版脚本及缓存。
- 交易仓核对 294 项，手机导出与发布回归 50 项通过。隔离 Chromium 在 320、390、768、1440 像素下验证解锁、重试、七个变体、资金、选档和旧 P5，另以 320、1280 像素验证日志深链。合成余额，无可见客户端或真实券商交互。实际回报与监测结果另记交易仓交接。

### 2026-12-18 09:57 上海时间 · 手机实盘 F5-4 开盘状态

用户将重复第一的判断改为历史与当日均开盘未涨停。近五日卡逐日显示开盘涨停、非一字或未知，用 nonlimit-repeat-v2 回执区分新旧判断。开盘涨停时明确后续同分替补由 F5-2 判定。历史回执不追算，未增加交易接口，未改研究收益或用户数据。页面资源升级至 105。

断网模拟回执，check_p2_web.py 五组及 check_p5_web.py 含 P6 对照四组均通过。提交与本条同行。真实新规则仍待守护进程例行切换后核对首个排名回执。

### 2026-12-18 11:58 上海时间 · 手机实盘 v106 显示 P6 B 和 G5

原组合标题只识别 P4、P5，无法显示已经接管的 P6 B。实盘页和今日摘要根据实际进程回报显示 F5-4 主仓、D4、G4、G5 四张卡，保留一份共享资金。G5 明细展示核验、核定预算、当日买入支出、持仓股数和市值、在途方向、撤单和上笔成交。通过原状态接口的只读账本摘要核对持仓。无证据、跨日、回执不一致、同码重复归属时提示核对，不按预算或信号推定成交。交易仓对应 7b6475b、4385c57。无新写接口，不缓存实盘响应。

开盘缺包、持仓、在途、撤单、数量不符、身份异常和跨日等使用合成账户。离屏 Chromium 验证 P5/P6 四种宽度和 P2 五组兼容场景，含小屏暗色、回测、页面返回、超时和错误。手机导出及部署回归 50 项通过。代码与本记录同一提交，按现有上游普通推送。真实开盘及跨日资金交接另验。

## 2026-12-21 · 手机实盘 G5 候选池与停牌处理

- v107 在 G5 核验卡展示当日最新阶段、时间、覆盖分母、排除和待核实数量。展开查看沪深代码和具体原因。五分钟线有缺失时保留排名器原有的首名必要条件与覆盖率判断。
- 状态源仅消费 web_p2.g5_market。跨日、损坏或未生成的回执不能显示为通过。单独的事后重建仅供复盘，正式回执优先。没有新增交易接口或公开仓位数据。
- 使用模拟账户、离线测试快照与无头浏览器验证窄屏、深浅色、异常数据、旧日隔离、持仓和在途显示。发布只更换 app.js、style.css、index.html、sw.js，保持原有加密数据和访问控制。

### 2026-12-21 · 通达信传输改用新服务器

Windows 采集端的 SSH 转发目标已切换，保留原来的回环端口、专用账户、主机指纹校验和停止标记。Mac 端已直连新机，断开旧中继后健康接口仍返回 200，集群标识与迁移前一致。Mac 与 601 上的监督程序单元测试各通过 8 项。601 的采集任务保持停用，未执行行情采集或交易操作。本次改动与测试单独提交。

## 2026-12-21 · v108 P7-RC1 回执与完整研究回测分列

- 手机实盘按 detail.p7 与底层 P6 B 的同日账户核验识别受限版，保留 G5 账本和四张策略卡。单独列出未启用条件。交易状态及资金只取只读接口。
- 新增加密 p7-study.json。scripts/mobile/build_p7.py 固定交易研究提交 7898374，核验定义、年度账户摘要、1,658 个交易日与分腿损益。#P7 按普通和压力列出七年及 2024 年起合计。研究日志本次增补组合说明与六组研究，保留原有内容。
- Node 语法、71 项数据与部署测试通过。测试夹具与真实日批次隔离，另验批次缺失会阻止传输。浏览器四档屏宽验证受限版、版本错配、四张卡、密文校验失败重试、回测和日志跳转，P5、P6 B 回归通过。脚本 check_p7_web.py 仅使用隔离测试密文和模拟账户。
- 本条和上述网页代码同批提交。网站仅更新外壳及两份加密文件，未修改行情、交易和日常快照发布逻辑。切换进程与线上回读的验收记录由交易仓 handbook/docs/P7_LIVE.md 单独维护。

## 2026-12-21 · 手机 Web v109 识别 P7-RC2 与五档行情

- 在离屏环境复现旧版把有效 RC2 回报显示为版本待核对。新版精确核对清单及账户，沿用共享资金和四张策略卡。已启用、未启用、排除分列。G4 快照按当日和券码匹配，展示重复、缺失、切源、读写异常与五分钟间隔，未收到回报时不推断正常。
- 加密 p7-study.json 保留旧客户端读取的 RC1 根字段，新增 rc2。构建时验证 900de0a62 的五档历史输入、年度账户分项、年内回撤、X3 与 X5 等值以及两段汇总。研究规则与生产范围分开。升级外壳缓存，不缓存实盘 API。
- 回归通过 51 项。合成数据与测试密文离屏检查覆盖 P7 六档宽度、浅色深色、横屏、失败重试、旧版与错配、心跳过期、日志深链和明细。P2 五档、P5/P6 四档视口兼容通过。真实手机、盘中行情及实单不在这次页面验收内。
- 本条随 Web 专项提交。只读网站发布使用受控静态文件和独立加密包，不改任何交易服务、后台任务或访问权限。

## 2026-12-21 · 手机 Web v110 增加完整 P7 验证进度

- P7 策略页新增四组规则折叠说明和研究记录入口。G5 原有实盘卡区分历史同行已补查和线上仅覆盖第一名。沿用当前进程、账户、日期和策略指纹识别。
- 交易仓 376a965 新增两篇研究文档，保留原 596 篇及 P7 研究曲线。更新资源参数和缓存版本，不改变交易请求。
- 页面与移动导出 67 项通过，合成数据下检查 320、375、390、768、812 和 1280 像素，覆盖浅深色、实盘状态、解密失败重试、逐年表和新日志跳转。

## 2026-12-21 · 手机 Web v111 补充 P7 实盘执行核查

- 实盘按程序回执区分 RC1、RC2 和完整五档 P7，完整模式增加历史就绪及策略清单核对。过期、错配、历史未核实时不显示完整策略已启用。G5 递补展示依赖当日选择证据。
- 更新 P7 四组验证进度，增加交易仓 706bc41 的执行测试和方法。研究日志现有 268 组、600 份文档，原 598 份保持一致。沿用原有加密历史回测包。
- 页面与导出测试 67 项通过。浏览器在 320、375、390、768、812 和 1280 像素下检查四张卡片、完整和受限回执、错误与过期、五档采集、历史回测和研究日志跳转。

## 2026-12-22 · 手机 Web v112 补充 P7 盘中验收

- 依照实盘身份显示完整模式回款区间说明及当日 D4 暂停新增原因。过期的暂停原因不显示，受限版与执行候选独立标记。
- P7 页面增加历史容量、数据源日期、账户归属和开盘联合检查进度，链接到交易仓 8d71e3d 的两篇说明。研究日志含 269 组、602 篇，既有 600 篇未改，年度回测包未改。
- 自动化验证共 67 项。离屏浏览器在 320、375、390、768、812、1280 像素宽度下验证实盘回执、过期状态、研究页与日志跳转。未执行交易进程切换。

## 2026-12-22 · 手机 Web v113 完整 P7 的执行范围和待核验状态

- 同一交易日的有效心跳才可说明已加载哪个版本。账户未确认、历史不全和清仓后缺分母分开显示，不把程序加载当成成交验证。修正完整模式仍显示受限版的副标题。
- 同步交易仓 d3812c4 的尾盘缺证跳过、D4 正常清仓和到账判断。保留 RC2、RC1 历史模拟及其口径，运行状态按交易进程回报。
- 自动化回归通过 67 项。离屏浏览器通过 320、375、390、768、812、1280 像素宽度的四策略卡、无效签名、跨日和过期回执、回测与日志跳转检查。

## 2026-12-22 · v114 P7 四个信号进程和统一执行

- [实盘](https://nb-q7m3.aiiiiai.com/#live)各策略卡按状态显示就绪、计算中或恢复中，标注任务耗时、重启和本地复算。缺项、跨日、回报超过 45 秒时等待核对，保留旧版兼容。
- [P7](https://nb-q7m3.aiiiiai.com/#P7)说明主仓优先、单账户执行和回款核验。进程耗时不含券商成交时间，历史回测与当日状态分开。
- 通过 77 项回归和六种屏宽的离线浏览器验证，覆盖四卡状态、过期与缺失回报、策略页和研究日志跳转。

## 2026-12-22 · v115 D4 到账满九成放行说明

- [P7](https://nb-q7m3.aiiiiai.com/#P7)增加 D4 清仓放行规则、不放行的情形、半仓日例外和未经真实换仓的说明，对应交易仓 54fcd2c。回测表注明清仓方式不同会使最大回撤偏低。
- 日志构建器收录 p7 开头的研究目录。线上日志新增 [D4 清仓提速](https://nb-q7m3.aiiiiai.com/journal.html#p7_d4fast_1222) 6 篇，更新 P7 定义，其余 268 组逐项未变，共 270 组 608 篇。
- 77 项回归和六种屏宽的离线浏览器检查通过。实盘接口、鉴权和加密回测包未改，页面不显示开关的实时状态。

## 2026-12-23 · v116 手机 Web 加载、断网与搜索

- 加密前先压缩。信封增加可选字段 `zip:"gzip"`，格式名和附加认证数据不变。`mobile_export` 由发布配置的 `compress` 控制，默认关闭，关闭时输出与原来一致。打开后只压 home.json 和 research.json，data.json 始终不压，留给不支持页内解压的浏览器。日志构建器改为输出压缩格式。
- 去掉时间戳参数和 `no-store`，改为每次带 ETag 核对，内容没变时返回 304。实盘接口仍不缓存。限时改为按“多久没收到新数据”计算，慢网可以下完，中途断流会报错并可重试。首页和日志页显示下载进度。
- 日志页可离线打开并标注离线缓存。断网后恢复联网会自动刷新。iPhone 的断网报错改为中文提示。日志搜索在中文输入法选词期间不触发，停顿 150 毫秒后再筛选，全文索引在第一次搜索时才建。
- 加深浅色模式的次要文字，修正策略代号折行、P7 标题重复、顶栏按钮分散和日志摘要残留的引用符号。
- 新增 `scripts/mobile/check_load.py`，在本机用合成数据检查 304、离线、断流、慢网、旧浏览器、错误口令和布局，加 `--bench` 输出耗时和流量。4 Mbit/s、80 毫秒延迟、处理器降速 4 倍时，首页首次打开由 4.4 秒 1832 KB 降到 1.3 秒 408 KB，再次打开由 4.3 秒 1696 KB 降到 0.5 秒 1 KB。日志首次由 9.6 秒 3806 KB 降到 4.2 秒 1419 KB，再次由 9.2 秒 3797 KB 降到 0.8 秒且不下载正文。
- 自动化 80 项通过，P7 六种屏宽和日志五种屏宽检查通过，日志 281 组 696 份文档逐篇打开正常。`check_journal.cjs` 关闭浏览器对连续改地址的限流，日志超过约 200 组后旧脚本会误报。
- 上线顺序固定为先发布 v116 页面，再打开导出配置的 `compress`，最后发布压缩版 journal.json。顺序颠倒时旧页面会解不开数据。
- 12 月 23 日 01:00:44 页面上线，01:02:32 打开开关，01:03:01 压缩版 research、home、journal 发完。三份数据解密后与发布前备份逐项一致，data.json 未变。首页数据实际下载 389 KB，日志 1412 KB。

## 2026-12-23 · 电脑版网页“牛牛工作台”

- 新站 https://pc-q7m3.aiiiiai.com/，01:31 上线。手机站的页面和数据未改。两边共用 `app.js`、`style.css`、`journal.js`，页面内容、解密和实盘判断只有一份代码。电脑部分在 `web/pc_bench`，由 `scripts/mobile/build_pc.py` 组装，资源链接带内容哈希。
- `app.js` 增加外壳接口，没有 `window.niuniuShell` 时行为与原来一致。线上手机页面仍是 v116，这处改动随下次手机发布带上，届时照常更新版本号。
- 电脑版新增：总览、策略对比、个股、模拟成交四个页面，侧栏，全局搜索，表格排序和 CSV 导出，图表悬停读数，策略详情左侧列表，深浅色手动切换，实盘变动记录和桌面提醒，快捷键，日志三栏阅读、目录和打印。首次打开后即可离线查看。
- 策略对比的收益、回撤和相关性由浏览器按快照里的每日净值计算。全区间年化、最大回撤和 2024 年收益与快照已发布数值逐项核对，差异在显示精度内。不同策略的费用和成交假设不同，页面有注明。
- 新增 `scripts/mobile/check_pc_web.py`。同一份数据下逐页比较手机版和电脑版，49 页 25227 段文字、全部按钮、图表和输入框一项不少。另测新功能、断网、错误口令、六种屏宽和深浅色，测试站使用与线上相同的安全策略。
- 手机版回归：页面相关自动化 127 项、加载与断网、P7 六种屏宽通过。`tests/test_archived_dataset_workbench.py` 在本次改动前的 main 上同样报错，与网页无关，未处理。
- 公网回读：16 个页面文件逐字节一致，7 份数据与手机站一致，未登录读取实盘状态返回 401。登录后的真实页面和桌面提醒尚待用户使用时确认。

## 2026-12-26 · v117 研究日志收全所有研究，并提供总 Excel 下载

- 日志由 281 组增加到 547 项、2307 份文档，补入早期研究目录和本仓旧研究。每项研究顶部增加记录卡，依次列出研究方向、方法、过程、结果、结论、下一步和全部文件，过程栏含提交记录。列表显示状态，可按状态筛选。
- `build_journal.py` 改为读取研究仓 `tools/research_log.py` 的统一总账，一次输出主日志、早期研究和总 Excel 三个加密文件。发布前核对线上已有内容一篇不少，发布顺序为早期研究、总表、主日志。
- 早期研究在页面打开后于后台加载，失败时可重试，不影响先看主日志。总表按需下载，在浏览器内解密后保存。
- 电脑版目录点靠近末尾的一节时，页面已到底也会正确标出所点的一节。筛选框文字不再被截断。
- 检查：手机版和电脑版各 547 项逐篇打开正常，五种屏宽、错误口令、断网重试、总表下载通过。电脑版与手机版 49 页逐页比较、P7 六种屏宽、加载与断网和 54 项自动化通过。
- 整理时没有收录含群聊内容的整理稿，原文仍只在本机。

## 2026-12-26 · v118 手机研究日志好找、好读

用户要用手机网页看研究记录，要求先把这个功能做完善。

- 目录：没做完的研究排在最前面，单列“接下来和正在做”。状态用颜色区分，筛选项带数量，选中状态时说明它的意思。每条显示时间和文档份数。
- 搜索：目录直接显示命中的那段原文并标出关键词。打开后右下角可以逐处跳转，收起的内容会自动展开。
- 记录卡：结果里的表格原来显示成一串竖线，现在正常排版。去掉小框里再滚动。原文没写的小节直接在标题上注明。提交记录改成时间线。
- 正文：加方向、方法、过程、结果、结论、下一步、文件、原文八个快捷跳转。每份原文可以收起，默认只展开第一份。只写了方向的研究会注明还没有任何结果。
- 总表下载和更新时间移到手机目录上方，不用翻到几百条的末尾。
- 电脑版共用同一套页面，右侧目录同步支持收起的内容。
- 检查：check_journal.cjs 增加置顶、命中摘要、逐处跳转、快捷跳转和表格排版的断言，手机版和电脑版逐篇打开全部研究。

## 2026-12-31 · 日状态先读当天快照，少查 Baostock

- 原因：2026-12-30 17:48 起 Baostock 对逐只查询返回 `10001011 黑名单用户`，当天 175 只没有交易状态，次日门控因此失效。12-31 00:13 起查询恢复正常。被拉黑的原因没有得到对方说明。
- 改动：`status_fast.py` 每天约 200 只要单独核实的股票改读当天参考快照 `all_stock`。名称带“退”、名称与 ST 标志不一致、快照与日K矛盾的仍向 Baostock 查。快照缺失或不完整时照旧全部单独查。
- 修复：同一天重跑会把来源记录覆盖成空，那天的推算行就不再参加每周对账。现在只追加。重跑时也不再把早已退市的几只当成待补。12-30 的来源记录已按回执恢复，原文件备份在 `backups/status-provenance-20261231`。
- 核对：2026-08-25 至 12-29 有完整快照的 62 天，新规则定下 12,283 行，与已存状态只差 1 行（sh.688053 在 2026-11-11 摘帽当天，次日起恢复一致，每周对账会修正），仍需单独查的每天 0–5 只。在临时副本上完整重放 12-28，5,225 只全部一致，没有访问 Baostock。
- 限制：快照本身也来自 Baostock，快照下载失败时这个办法不起作用。每周对账仍逐只查约 5,000 只，近一个月 14 次里有 11 次中途掉登录后继续空查三千多到近五千次，没有在本次改动。

## 2026-12-31 · 日状态对账掉登录就停，下次接着查

- 原因：近一个月 14 次对账有 11 次中途掉登录，之后每一只仍继续请求，空查三千多到近五千次，查过的也没有留下，下次从头再来。12-29 晚上发生过一次，12-30 收盘后被列入黑名单，两者是否有关没有证实。
- 改动：遇到掉登录、黑名单或连续 5 次请求失败就停。核对过的股票逐日记下，下次只查剩下的，待核对天数多的先查。一天的行全部核对过才算结清。对账有进展但中途停下，不再把整个收盘任务记为失败，日志写明还剩多少；一只也没核对到仍记为失败。
- 核对：用 12-23 至 12-30 的真实记录在临时副本上演练，按以往掉登录的位置中断四次，每次只多问 1 次，中间又新增一天，第五轮全部结清，预先改错的一只被改回。演练没有访问 Baostock。相关测试 168 项通过。
- 限制：真实掉登录后的续查要等下次对账才能看到。攒满 5 个待对账日才会开始。

## 2027-01-01 · 自动记录补上 2027 年休市日

- 原因：`autorecord.py` 的休市日清单只写到 2026 年国庆。春节起，节前最后一个交易日的信号会过早被当成过期而不再自动记录，持仓页的计划日和 F 页的下次调仓日也会落在休市日。
- 改动：按沪深北交易所 2027 年休市安排补上春节、清明、劳动节、端午、中秋、国庆的休市日，只列周一至周五。判断规则没有变。
- 核对：2026-10-08 至 2027-12-30 逐日计算下一个开市日，与实盘交易日历 449 天全部一致。与旧版只差 25 天，最早一天是 2027-02-04，在此之前的判断不变。
- 限制：2028 年的安排公布后还要再补一次。

## 2027-01-01 · v119 实盘卡片提示减半规则缺数据

- 原因：主仓高位亏损减半要看是否亏损和异动公告，数据没取到时规则不触发，页面上看不出来。
- 改动：交易数据节点把缺口随状态一起推来，实盘卡片显示日期和股票代码，说明买到不会自动减半。过了当天或补齐后不再显示。
- 核对：缺亏损、缺公告、日期已过、没有缺口四种情况，六种屏宽通过。相关测试 80 项通过，手机版和电脑版逐页比较一致。
- 数据来源：交易仓 6cf98030 起，数据节点的 19:45 和盘前任务会带上缺口。现在没有缺口，所以卡片上看不到这条提示。
