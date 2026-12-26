# 2026-12-26 P2-a2 控制台可视化组件设计

## 意图与为什么

`main` 已到 `b2ff02a`（P2-d 完成点 + 交接文档），19 个未推送提交；39 个组件（20 foundation / 9 AI / 10 console）、62 个 registry 项、100 个静态文档页、docs 819 测试。交接文档把下一批定为 P2-a2：控制台 `RequestLog` / `TraceTimeline` / `Playground`，并注明"涉及图表，须先走 dataviz skill"。早期设计里只有三个名字，没有 props、形状或交互定义。

这批要补的是"agent 回合周围的开发者控制台"里最缺的一段：看清一轮请求发生了什么（日志）、各步骤耗时与状态（时间线）、以及一个可试的面板外壳（playground）。定位仍是 presentation-only：组件只渲染宿主给的 props，不 fetch、不持久化、不引入 runtime 或图表库。新增 public 组件属于用户可见 API 变更，因此要有中英文档、props、preview、测试、registry 项、计数同步与一条 minor changeset。

## dataviz 先行结论（用户已授权按本设计判断推进）

先按 dataviz skill 的"选形式 → 定颜色 → 验证 → mark 规格 → hover 层 → 可访问性 → 看渲染结果"顺序核对：

- **形式先行**：`RequestLog` 的数据是"多个命名行 × 若干字段"，`choosing-a-form.md` 说这类"多于 ~7 个都带意义的类别"应**用表格而不是更多颜色**；`Playground` 根本不是图。`TraceTimeline` 才是唯一的图，它的任务是"读者看清每个 span 何时开始、持续多久、处于什么状态" → 单一共享时间轴的水平 span 条（比较量级用 bar/sequential，身份由行名而非颜色承载）。
- **颜色按 job 分配**：三个组件都**不用分类色板**（避免 `validate_palette.js` 的 categorical 六检查与单色硬规则冲突，也避免"给名义类别上数值色阶"这个 anti-pattern）。span 条统一一个中性 fill（`--mt-accent-solid` / `--mt-bg-elevated` 同一系列），状态只用保留的 status token 且**始终配图标 + 文字**；文本一律用 text token，不给文字上数据色；不引入品牌色、不生成第 9 个 hue、不画双轴、不用彩虹/饼图。
- **验证**：没有 categorical palette 需要 `--mode light/dark` 的六检查；单色 ramp 也不作数值编码。用 `validate_palette.js` 导出的 `apca` / `contrast` 对 status 文字与两种主题的 surface 做文本对比核查，结果记入"dataviz 核查记录"；若需要给嵌套深度之类的有序量上色阶，再用 `--ordinal` 验证（本设计不选这种编码）。
- **mark 规格**：bar/条 <=24px 厚、4px 圆角数据端、基线端方角；相邻条之间 2px surface gap；网格/轴用 1px 实线、比 surface 深一档；轴刻度用 `tabular-nums`、文字用 text token；只在选中/极值处直接标一个数字，不给每个点标数；标签放不下就移到 tooltip/表格视图，不用 `overflow:hidden` 裁字。
- **交互层**：每个 span 自带 hover/focus tooltip（值在前、名称在后；`textContent` 插入，绝不 `innerHTML`），键盘 focus 与 hover 同信息；命中区 >=24px（含 2px gap）；tooltip 只增强不门控——**每个值都能从表格视图 twin 读到**。若 preview 页面同时展示多个图，筛选控件放"内容上方一整行"，不放进卡片内。
- **可访问性**：单一 series 无需图例；状态由 icon + 文字承载，不是 color-only；有表格视图；暗色模式由 `tokens.css` 里各自主题的 `--mt-*` 值选定（不是自动反转）；纹理只在 `forced-colors`/打印/无障碍设置时作为可选备用通道，默认不开。
- **渲染后要看**：preview 页面实际展开/悬浮/键盘走一遍，检查标签碰撞、几何与溢出；对照 `anti-patterns.md` 逐条排查。

### dataviz 核查记录（2026-12-26 实测）

用 `dataviz/scripts/validate_palette.js` 导出的 `apca` / `contrast` 对 status 与 text token 在两种主题 surface 上做文本对比核查（skill 说明：单个 status/text 色不做 categorical 六检查，走文本对比；APCA 与 WCAG 2 不一致时以 APCA 为准）：

| theme / surface | token | hex | APCA | WCAG 2 |
| --- | --- | --- | --- | --- |
| obsidian `#121215` | `--mt-status-success` | `#10a37f` | -42.5 | 5.85 |
| obsidian | `--mt-status-warning` | `#f59e0b` | -59.9 | 8.71 |
| obsidian | `--mt-status-danger` | `#ef4444` | -37.2 | 4.97 |
| obsidian | `--mt-text-primary` | `#f5f5f7` | -100.8 | 17.17 |
| obsidian | `--mt-text-secondary` | `#a1a1aa` | -51.2 | 7.30 |
| paper `#ffffff` | `--mt-status-success` | `#0d8c6d` | 68.5 | 4.21 |
| paper | `--mt-status-warning` | `#d97706` | 58.5 | 3.19 |
| paper | `--mt-status-danger` | `#dc2626` | 71.6 | 4.83 |
| paper | `--mt-text-primary` | `#0d0d0d` | 105.7 | 19.44 |
| paper | `--mt-text-secondary` | `#52525b` | 86.9 | 7.73 |

结论：Paper 主题下 `--mt-status-warning` 作普通文字的 WCAG 2 只有 3.19、`--mt-status-success` 4.21（APCA 58.5 / 68.5 尚可，但按 skill "文本一律用 text token" 的 non-negotiable），所以**状态文字一律用 `--mt-text-*`**，status token 只落在小色点 / 图标 / chip 背景上，并始终配可见文字；不把 status 色用于正文或轴标签。没有分类色板、没有数值色阶，因此 categorical 六检查与 `--ordinal` 检查都不适用；本表是这批的 dataviz 验证证据。

## 目标

1. 三个新 console 组件 + 从 `console.ts` 与根入口导出（经 group barrel）：
   - `RequestLog`：`entries: RequestLogEntry[]`（`{ id, timestamp, method, path?, status: 'success'|'warning'|'error'|'running', latencyMs, tokens?, detail? }`）、`selectedId?` / `onSelect?`、`statusFilter?` / `onStatusFilterChange?`、`emptyLabel?`、`labels?`；一张 `<table>` 语义的日志，筛选行在表格上方一整行，状态 chip = 图标 + 文字 + status token，可展开的 `detail` 只画纯文本，行数有界、不请求网络。
   - `TraceTimeline`：`spans: TraceSpan[]`（`{ id, label, startMs, durationMs, status?: 'done'|'error'|'running', meta? }`）、`durationMs?`（缺省取派生最大结束时间）、`selectedId?` / `onSelectSpan?`、`view?: 'chart' | 'table'`、`onViewChange?`、`labels?`；一条共享时间轴，span 条 + hover/focus tooltip + 表格视图 twin；内部 `useControllableState` 管 view 与选择；渲染不碰 `window`/`document`。
   - `Playground`：`title`、`description?`、`controls?: ReactNode`、`output?: ReactNode`、`status?: 'idle'|'running'|'done'|'error'`、`onRun?`、`onReset?`、`labels?`；标题 + 状态文字/图标 + 宿主 slots + 底部 `Button` 动作，宿主持有状态与网络。
2. 三个组件各带中英组件页（heading id 成对：`[#preview]` / `[#usage]` / `[#install]` / `[#props]` / `[#accessibility]`）、en/zh props 表一致、preview（本地常量、无网络）、库测试与 docs 测试。
3. registry 由 `pnpm registry:build` + sync 生成 3 个 `registry:ui` 项；项数按生成器实际输出（预期 65 项 / 66 JSON）同步到 `AGENTS.md`、`skills/motet/SKILL.md`、`llms.txt`、`getting-started.mdx` 双语、`index.mdx` 双语、`content-coverage.test.tsx` 的 `RULINGS_INVENTORY.console`、`apps/docs/lib/page-manifest.ts` 的 `COMPONENT_PAGES`、console `meta.json` 双语等所有计数/清单位置；组件数 42（20/9/13），静态文档页 106。
4. 一条用户可见的 minor changeset（新增 3 个 public 组件与类型），不宣称改了 accent/status 令牌、不宣称新增 adapter。
5. 全量校验通过；`check-export` 106 docs pages / 66 registry files。

## 非目标

- 不引入图表库 / 状态管理器 / 网络层 / AI SDK 依赖或 adapter 包；`ai` 仍是 optional peer，核心 entries 无依赖变化；不捆绑语法高亮器。
- 不加分类色板、品牌色、新 hue、双轴、饼图/环图、动画库；不加 `file:` 别名或新 CLI / 安装命令。
- 不改既有 39 个组件的默认 DOM / props / 文案；`MotetProvider.labels` 的机制不变（新组件的短文案可走现有 `labels` / 逐组件 `labels` prop 模式，但不扩 `MotetLabels` 键表，除非设计评审确认必要）。
- 不做 starter 批次（等 0.8.0）、不发版本、不 push、不改 GitHub 描述、不发帖；`examples/*`、`hero.png`、`demo.gif` 不动。
- 不改 `REGISTRY_URL`、不削弱 `check-export.mjs`、不手改 `apps/docs/public/r/*.json`；不动 `responsive-classes.test.tsx` / `styles-pipeline.test.ts` 的样式管线契约。

## 反目标

- 让 tooltip 成为读取数值的唯一途径；或让状态只靠颜色区分。
- SSR 渲染时碰 `window` / `document`；或让新组件发起请求、持有宿主数据、写 fetch/持久化逻辑。
- 把 span 条按数值上深浅色阶（名义类别的 value-ramp）、给每个点标数字、用虚线网格、用边框分隔 mark、固定高度挤掉轴标签。
- 英文页改了中文页没改；中文复制英文；组件页 en/zh props 不一致；preview 只有一种 locale。
- 计数只改一半（AGENTS.md 改了 llms.txt 没改），或 registry 生成物与源码不同步。

## 约束

- `AGENTS.md` 硬规则全部沿用：单色 `--mt-*`、`.motet` 作用域与层顺序、状态样式在 `motet-states`、`'use client'`、SSR 安全、键盘/ARIA、短描述性文案、不解析 raw HTML、唯一 `<img>` 是 `sources` favicon。
- Public API 变更需要中英文档、测试、changeset；`props-sources.test.tsx` 强制 en/zh props 一致；`content-coverage.test.tsx` 强制页面清单、meta shape 与 heading id 成对；`agent-entrypoints.test.ts` 强制 `llms.txt` 链接有真实 MDX 页。
- Registry 内容由 `pnpm registry:build` + sync 生成；`registry/build.mjs` 把 `components/console/*.tsx` 映射成 `registry:ui` 项；新组件若引用 foundation 的 `Button`，生成器需正确带出 `registryDependencies`（参照 `data-table.tsx` 的跨组 import 范式）。
- dataviz skill 的 non-negotiables 在本设计中以"单色 + 状态 token + 图标/文字 + 表格视图 + hover/focus tooltip"满足；`dataviz` 核查记录写进本节与计划，任务 review 以此验收。
- 校验顺序：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm registry:build`、`pnpm --filter docs build`（含 `check-export.mjs`）、`pnpm --filter docs test`；提交信息不加 Co-Authored-By / attribution 行。
- 执行方式沿用交接文档：`chore/p2a2-console-visualization` 提交 design/plan → 平台工具建 `.claude/worktrees/p2a2-exec` 并快进 → `pnpm install --frozen-lockfile` + `pnpm --filter motet-ui build` → 逐任务 TDD + 独立 review → 整分支 review → 本地合并回 `main`。

## 方案

**A（用户授权按本设计判断推进）三个 console 组件，只有 `TraceTimeline` 是图**：理由见"dataviz 先行结论"，既满足形式/交互/可访问性检查，又不违反单色硬规则；代价是 3 个新 public 组件带来文档/registry/计数/changeset 的完整面积。
**B 通用图表原语**：排除 —— public API 面太大，与"短描述性、只渲染 props"定位冲突。
**C 两个组件 + 一个 docs block**：排除 —— 交接文档明确写三个 console 组件，Playground 作为可复用外壳比一次性 block 更贴合控制台组。

## 具体设计

- 每个组件一个 `src/components/console/<slug>.tsx` 文件，`'use client'`，`forwardRef`，props 继承 `HTMLAttributes<HTMLDivElement>`（去掉 `children` 等冲突项），`cn` 合并 className，导出 props 与数据类型；局部 helper 放同文件，不新增 `lib/` 文件（避免多生成 `registry:lib` 项）。
- `TraceTimeline` 的 chart view 用 CSS 定位的 div 条（相对百分比宽度与左偏移），不用 SVG 库；`view` 用 `useControllableState`（`value`/`onChange`/`defaultValue = 'chart'`）；表格视图 twin 用 `<table>` 输出每个 span 的 label、startMs、durationMs、status、meta；tooltip 由 focus/hover 的本地 `activeId` state 驱动，内容以文本节点渲染；不请求、不计时器、不碰 `window`/`document`。
- `RequestLog` 的筛选行放表格上方一整行，用现有 `Button`/`SegmentedControl` 风格但保持宿主可控（`statusFilter` / `onStatusFilterChange`）；行选中用 `selectedId` / `onSelect`（受控/非受控沿用 `useControllableState`）；`detail` 展开为纯文本 `<pre>`（有界裁剪），状态 chip 带 `aria-label` 与图标 + 文字。
- `Playground` 只做布局与状态展示：`controls` / `output` 是宿主 `ReactNode` slot，`onRun` / `onReset` 只上报点击；`status` 决定状态文字/图标与 `aria-busy`，不改 slot 内容；不含图表。
- 文档与 preview：三个中英组件页 + `apps/docs/components/previews/console.tsx` 新增 3 个双语 preview（本地常量数据，覆盖 state 组合），`apps/docs/tests/console-previews.test.tsx` 补行为断言（hover/focus tooltip、表格视图、筛选、选中、状态 icon+文字、SSR 不抛错）。
- 计数与清单：按生成器实际输出同步所有位置；`RULINGS_INVENTORY.console` 与 `COMPONENT_PAGES` 加 3 项；`meta.json` 双语加 3 项；`llms.txt` / `SKILL.md` / `AGENTS.md` 的组件数、分组数、registry 项数同步；`index.mdx` 双语 `<Cards>` 与 "How it is built" / Next steps 视情况补一句，不新增 heading id 序列差异。
- Changeset：一条 `'motet-ui': minor`，说明 3 个新 console 组件、presentation-only、不改已有 props/token。

## 我的设计决定

1. 只有 `TraceTimeline` 是图；`RequestLog` 用表格、`Playground` 用宿主 slots，遵循 dataviz "有时答案不是图表"。
2. 不引入分类色板或数值色阶；状态用保留的 status token + 图标 + 文字，文本用 text token；用 `validate_palette.js` 的 `apca`/`contrast` 导出做文本对比核查并记录，不跑 categorical 六检查（没有分类色板）。
3. 图表交互按 skill 默认交付：per-mark hover/focus tooltip、>=24px 命中区、表格视图 twin、单一 series 无图例、暗色用自己的 token 步阶；不做筛选控件（宿主拥有），若 preview 组合展示则筛选行统一放上方。
4. 新组件不扩 `MotetLabels` 键表，短文案用逐组件 `labels` prop + 英文默认（与 P2-b 的 provider 机制兼容但不必改 context）。
5. 局部 helper 留在组件文件内，减少 registry 依赖图扩张；跨组只允许复用 foundation 的 `Button` 等既有组件。

## 留给 builder 的决定

- 三个组件的确切 props 细节（在"目标"列出的契约内）、status 文案的措辞、边界裁剪值。
- chart view 的百分比布局与 tooltip 定位写法、表格视图列顺序。
- preview 示例数据、测试粒度与任务拆分顺序、实际 registry 项数（以生成器输出为准）。
