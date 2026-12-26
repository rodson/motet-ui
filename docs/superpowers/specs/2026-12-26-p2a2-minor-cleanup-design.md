# 2026-12-26 P2-a2 minor 清理批设计

## 意图与为什么

`main` 已到 `a97bf1b`（P2-a2 完成点 + 交接文档），29 个未推送提交；42 组件（20/9/13）、65 registry 项 / 66 JSON、106 静态文档页、测试基线库 769 / registry 45 / docs 873。P2-a2 的整分支 review 与 fix 波之后，账本 `/tmp/p2a2-sdd-progress.md` 还留着 19 条 deferred minor，P2-d 账本也有少量残留；交接文档把这一批列为可并行的小批。

核查发现账本有"已过期"的部分：`22b9efa` 的 fix 波已修掉 hover/focus 竞态、2px gap 命中区、窄屏刻度/直接标注、极端有限数值守卫与 `left:100%` 网格线；`b0435d1` 修掉 P2-d 的注释/测试/文档措辞；`SKILL.md:89` 的 "live previews" 随 `67eafa4` 已成立；另有若干条是报告算术、提交数量等流程记录，不是代码。因此本批以"当前代码能核实"为准，只清剩余 11 项里风险最低的 9 项，避免按过期清单返工。

## 已核实清单与取舍（2026-12-26）

**已作废，不进本批**：p2a2 账本第 36/37/38/39 行（由 `22b9efa` 修）、第 62 行（live previews 已成立）、第 40/64/77 行与 p2d 第 58/60/65 行（报告/流程记录、显式放行例外）；p2d 第 32/37/42/43/48/49/59 行（由 `b0435d1` 修）。

**本批纳入**（均不加 public prop、不加依赖、不动硬规则、不需 changeset）：
1. `playground.tsx:115` 的 `{...props}` 在 `role` / `aria-labelledby` / `aria-busy` 之后，宿主可覆盖 ARIA 不变量 → spread 前移 + 一条覆盖断言。仅冲突 props 情形受影响。
2. `request-log.test.tsx:32,130,179`：`bodyRows()` 把 detail `<tr>` 算进行数、200 条边界只断言 `/200/`、只测 Enter 无零匹配筛选 → 纯测试收紧（筛 `tr[tabindex]`、断言 `50 / 200 requests shown`、补 Space 与零匹配）。
3. `playground.test.tsx:96-109,93`：四状态图标只收集文字词、无 falsy slot 用例、`fetchSpy.mockRestore()` 在测试体内 → 收集 icon outerHTML、补 `output=''`、移入 `afterEach`。
4. `trace-timeline.tsx:199-205,130-134`：仅 `startMs≈durationMs≈1e308` 时 `total=1`、条 `left=100%` / `width=0` → 给夹到轴边的 mark 一个最小宽度，补该边界用例；只影响极端输入 inline style。
5. `playground.tsx:110,127`：`role="img"` chip + 根级 `aria-busy` 易延迟播报 → chip 改 `role="status"`（`aria-live="polite"` 语义）、`aria-busy` 移到输出区；同步 `playground.test.tsx`、`console-previews.test.tsx:669`、en/zh `playground.mdx` 的无障碍说明。
6. `request-log.tsx:311`：`detail.slice(0,2000)` 无可见截断提示（行数裁剪有） → 仅真被裁时在 `<pre>` 内加中性省略标记，不新增 labels 键；同步 `request-log.test.tsx:155-165` 与 en/zh `request-log.mdx` 的说明。
7. `apps/docs/components/previews/console.tsx:829-830`：`LOG_ENTRIES` en/zh 共用，zh 预览 detail 是英文散文（labels 已本地化） → 改成分语言常量，只换 detail 散文，保留 id/timestamp 等技术标识；补 `console-previews.test.tsx:527-537` 的 detail 断言（测试名已含 "and detail" 却无断言）。
8. `previews/console.tsx:867,872-874`：`onStatusFilterChange` 不清 `selectedId`，筛选后 caption 仍报隐藏行 → 回调里同时清选中；补 `console-previews.test.tsx:502-525` 断言。
9. 顺带的两处测试收紧：`trace-timeline.test.tsx:290-299` 表格 twin 也只测 Enter（组件支持空格）；`console-previews.test.tsx:527` 的 detail 断言（已含在 7）。

**明确延期（写进交接记录，不静默丢弃）**：
- 普通 `<table><tr>` 上的 `aria-selected` 改 `role="grid"`：牵动 19 处 `getByRole('table')` 与 en/zh 页面措辞，且 `data-table.tsx` 是同约定，属跨组件一致性课题。
- `base.css:402` 的 40rem 视口媒体查询改 `@container` 绘图区宽度：需 `container-type`、registry 重生成与基数断言重写，属 CSS/布局改动而非小修。
- display-only 片段未声明标识符：en console 共 7 页是同一写法（含 `request-log.mdx`、`alert-banner`、`data-table`、`modal`、`pagination` 等），只修 4 页会更不一致，宜单独 docs-only 批次。
- tooltip 状态词加图标、三组件重复的 `text()` helper 收敛：前者改可见 DOM，后者会生成新 `registry:lib` 项并动 65 项计数。
- 需要新 public prop 的历史越界项（`errorLabels.error`、`branch.count<=1`、嵌套 Provider 继承 labels、TraceTimeline 宿主窗口化）与 starter / 发布链路都不在本批。

## 目标

1. 9 项按三组落地：库侧内部不变量与测试收紧（1/2/3/4）、ARIA 与裁剪硬化（5/6）、docs 预览与宿主状态（7/8/9）；每任务 TDD + 独立 review。
2. 双语：凡改 en 的 MDX 说明，zh 对应行同步且中文为译文；preview 中英标签保持 `useDocsLang` 模式。
3. 不改变默认 DOM/可见文案（例外仅限：zh 预览 detail 散文、>2000 字符 detail 的省略标记、极端输入的 inline 几何）；不改 public prop/类型/导出、不加 changeset。
4. 全量校验通过；组件 42、registry 65 项 / 66 JSON、106 文档页、检查基线只增不减；`check-export` 仍 106 docs pages / 66 registry files。

## 非目标 / 反目标

- 不做上面"明确延期"里的任何一项；不借清理之名新增 public prop、依赖、registry 项或 changeset。
- 不削弱任何既有断言或检查（`check-export.mjs`、`REGISTRY_URL`、样式管线契约不动）；测试收紧只许换成等强度或更强断言。
- 不做 push / 发版 / GitHub 描述 / 曝光；不动 `examples/*`、`hero.png`、`demo.gif`；不做 starter 批次。
- 不为凑数改 7 页 display-only 片段，也不修报告/账本里的流程记录文字。

## 约束

- `AGENTS.md` 硬规则沿用；registry 内容由 `pnpm registry:build` + sync 生成（库源码变化会让三个 `registry:ui` 项内容更新，项数不变），禁止手改 `apps/docs/public/r/*.json`。
- Public API 未变 → `props-sources.test.tsx` 断言面不扩；双语 heading id 序列、meta shape 不变。
- 校验顺序：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm registry:build`、`pnpm --filter docs build`（含 `check-export.mjs`）、`pnpm --filter docs test`；提交信息无 attribution 行。
- 执行方式沿用交接文档：`chore/p2a2-minor-cleanup` 提交 design/plan → 平台工具建 `.claude/worktrees/p2a2-cleanup-exec` 并快进 → `pnpm install --frozen-lockfile` + `pnpm --filter motet-ui build` → 逐任务 TDD + 独立 review → 整分支 review → 本地合并回 `main`。

## 方案

**A（用户按推荐选）当前代码核实的 9 项，分三组**：理由见"已核实清单"，收益是可验证、低风险、无需 public API 讨论。
**B 全量照账本 19 条执行**：排除 —— 其中 5 条已被 fix 波修掉、3 条是流程记录，会返工或改可见 DOM。
**C 连 `role="grid"` / `@container` 一起做**：排除 —— 牵动 19 处 role 断言与 registry 重生成，已超出"小批"并会影响两条安装路线的一致性。

## 具体设计

- **组 1**：`playground.tsx` spread 前移；`trace-timeline.tsx` 轴边 mark 最小宽度（只影响 `clampPercent` 到 100 的极端输入）；三个 `tests/console/*.test.tsx` 收紧断言并补 Space / 零匹配 / falsy slot / icon 断言；`afterEach` 清理 spy。
- **组 2**：`Playground` chip 用 `role="status"` + `aria-live="polite"`，`aria-busy` 移到输出区；`RequestLog` 仅真被裁时追加中性省略标记；同步库测试、docs preview 测试与 en/zh 组件页的无障碍/裁剪说明。
- **组 3**：`LOG_ENTRIES` 的 detail 改 `Record<DocsLang, string>` 式的分语言数据（技术标识保留）；`RequestLogDemo` 筛选回调清 `selectedId`；`console-previews.test.tsx` 补 zh detail 断言、筛选后 caption 断言与表格 twin 的 Space 断言。
- **不新增 `lib/` 模块**：新 lib 会被 registry 生成器收集成 `registry:lib` 项，破坏 65 项 / 66 JSON 的稳定计数。

## 我的设计决定

1. 以"当前代码核实"为准，账本里已修/流程记录项不进本批，并在设计里列明作废原因。
2. 允许的唯一可见变化：zh 预览 detail 散文、>2000 字符 detail 的省略标记、极端数值输入的 inline 几何；其余一律行为等价。
3. 延期项写进设计而非静默丢弃，避免下一批重复争论。
4. 不新增 lib 模块或 public prop；registry 由生成器重建但项数不变。

## 留给 builder 的决定

- 各测试断言的具体写法、spy 清理位置、省略标记的具体字符。
- ARIA 调整后 en/zh 说明的措辞（短而描述性、成对）。
- 分语言 preview 数据的组织方式、任务拆分粒度。
