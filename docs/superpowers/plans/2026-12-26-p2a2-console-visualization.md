# P2-a2 控制台可视化组件 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 `motet-ui/console`（及根入口）新增 `RequestLog`、`TraceTimeline`、`Playground` 三个 presentation-only 组件，各带中英文档、props、preview、测试、registry 项、计数同步与 changeset。

**Architecture:** 三个独立组件文件；只有 `TraceTimeline` 是图（单时间轴水平 span 条 + hover/focus tooltip + 表格视图 twin），`RequestLog` 是表格化日志，`Playground` 是宿主 slots 外壳。dataviz 规则以"单色 `--mt-*` + 状态 token 配图标/文字 + 表格视图 + 键盘可达"落地，不引入分类色板或图表库。registry 与计数由生成器输出驱动；导出、manifest、页面、props 表、计数、changeset 作为一个整体集成任务落地，避免既有双向覆盖测试出现人为 RED。

**Tech Stack:** React 18/19 + TypeScript、Tailwind v4 类名（`.motet` 作用域）、pnpm 10.34.3 / Node 22、Vitest + @testing-library/react（jsdom）、Fumadocs MDX、shadcn registry 生成器、dataviz skill 的 `validate_palette.js` 导出（`apca` / `contrast`）。

**Spec:** `docs/superpowers/specs/2026-12-26-p2a2-console-visualization-design.md`（含 dataviz 先行结论与 APCA/contrast 核查记录；执行者两份都要读）。

## Global Constraints

- 核心 entries 不得加 runtime / 状态管理器 / 网络层 / AI SDK 依赖或 adapter 包；`ai` 保持 optional peer；组件只渲染 props，不发请求、不持久化、不持有宿主数据。
- 单色 `--mt-*`、`.motet` 作用域与层顺序、`'use client'`、SSR 不碰 `window`/`document`、键盘/ARIA、短描述性文案；不解析 raw HTML、不捆绑高亮器或图表库；唯一 `<img>` 是 `sources` favicon。
- dataviz non-negotiables：无分类色板/新 hue/双轴/饼图；span 条统一中性 fill，状态只用 status token 且**始终图标 + 文字**，状态文字用 `--mt-text-*`；bar <=24px 厚、4px 圆角数据端、2px surface gap、1px 实线网格、选择性直接标注；per-mark hover/focus tooltip（>=24px 命中区、tooltip 不门控任何值）、表格视图 twin、单一 series 无图例、暗色用自己的 token 步阶；纹理仅 `forced-colors`/打印/a11y 设置可选。
- 双语：`content/{en,zh}/` 每个页面、标题、heading id (`[#id]`)、preview、链接一一对应，中文不复制英文；组件页 en/zh props 一致（`props-sources.test.tsx` 强制）；`content-coverage.test.tsx` 强制页面清单、meta shape 与 heading id 序列一致。
- Public API 变更需要中英文档、测试、changeset（一条 `'motet-ui': minor`）；registry 内容由 `pnpm registry:build` + sync 生成，禁止手改 `apps/docs/public/r/*.json`；`REGISTRY_URL` 与 `check-export.mjs` 检查不得改/削弱；不动 `responsive-classes.test.tsx` / `styles-pipeline.test.ts`。
- 计数按生成器实际输出同步所有位置：预期 42 组件（20/9/13）、65 registry 项 / 66 JSON、106 静态文档页；`check-export` 106 docs pages / 66 registry files；`COMPONENT_PAGES` 长度断言、`RULINGS_INVENTORY.console`、两个 console meta 同步。
- 提交信息不加 Co-Authored-By / Claude attribution 行；每任务一次提交。
- 校验顺序：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm registry:build`、`pnpm --filter docs build`（含 `check-export.mjs`）、`pnpm --filter docs test`。
- 起手：`chore/p2a2-console-visualization` 提交 spec/plan → `superpowers:using-git-worktrees` 建 `.claude/worktrees/p2a2-exec` 并快进 → `pnpm install --frozen-lockfile` + `pnpm --filter motet-ui build` → 逐任务 TDD + 独立 review → 整分支 review → 本地合并回 `main`。

## Review Focus

1. **键盘 focus 到某个 span**：应与 hover 得到同样的名称/开始时间/耗时/状态信息，且 tooltip 不能是读取数值的唯一途径 → Task 2 的表格视图与 focus tooltip 断言。
2. **Paper 主题的 status 文字**：必须用 text token（warning 作正文 WCAG 仅 3.19），颜色只落在色点/图标/chip 背景并配可见文字 → Task 1/2 的状态断言。
3. **空的 / 单个 / 超长 `spans` 或 `entries`**：不能崩、不能出现 NaN 百分比或溢出裁字，行数有界 → Task 1/2 的边界用例。
4. **`view` 与 `selectedId` 受控**：传 `value` 时组件不得自己改状态，只通过 `onChange` 上报；`useControllableState` 语义与既有组件一致 → Task 1/2 的受控用例。
5. **registry 与计数分叉**：`console.ts` 导出、`page-manifest.ts`、meta、props 表、`RULINGS_INVENTORY`、`AGENTS.md`/`SKILL.md`/`llms.txt`、changeset 任一漏改都会在既有测试中失败 → Task 4 的全量套件与 `registry:build` 输出核对。

---

### Task 1: `RequestLog`

**Files:**
- Create: `packages/motet-ui/src/components/console/request-log.tsx`
- Create/Test: `packages/motet-ui/tests/console/request-log.test.tsx`

**Interfaces:**
- Consumes: `cn` from `../../lib/utils`、`useControllableState` from `../../lib/use-controllable-state`、foundation `Button`（可选，参照 `data-table.tsx:15` 的跨组 import）。
- Produces: `export type RequestLogStatus = 'success' | 'warning' | 'error' | 'running'`；`export interface RequestLogEntry { id: string; timestamp: string; method: string; path?: string; status: RequestLogStatus; latencyMs: number; tokens?: number; detail?: string }`；`export interface RequestLogProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> { entries: RequestLogEntry[]; selectedId?: string; onSelect?: (id: string) => void; statusFilter?: RequestLogStatus | 'all'; onStatusFilterChange?: (next: RequestLogStatus | 'all') => void; emptyLabel?: ReactNode; labels?: { filterAll?: string; ... } }`；`export const RequestLog = forwardRef<HTMLDivElement, RequestLogProps>(...)`。

- [ ] **Step 1: 写失败测试** — 从 `../../../src/components/console/request-log` import；断言：`<table>` 语义与每行 timestamp/method/status 文字；状态 chip 有可见文字 + `aria-label` + `aria-hidden` 图标（不只靠颜色）；`statusFilter='error'` 只显示 error 行；点选行触发 `onSelect(id)` 且 `selectedId` 受控时自身不变；`detail` 展开为纯文本 `<pre>` 且不解析 HTML；空数组显示 `emptyLabel`；超长 `entries`（如 200 条）有界裁剪。
- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm --filter motet-ui exec vitest run tests/console/request-log.test.tsx`
Expected: FAIL — 模块不存在。

- [ ] **Step 3: 实现组件**

筛选行在表格上方一整行（dataviz 规则）；状态 chip 用 `--mt-status-*-bg` 背景 + `aria-hidden` 图标 + `--mt-text-*` 文字；选中/筛选走 `useControllableState`；`detail` 纯文本、有界裁剪；不请求网络、不计时器、渲染不碰 `window`/`document`。

- [ ] **Step 4: 跑测试确认通过**

Run: `pnpm --filter motet-ui exec vitest run tests/console/request-log.test.tsx && pnpm --filter motet-ui exec tsc --noEmit`
Expected: PASS。

- [ ] **Step 5: 提交**

```bash
git add packages/motet-ui/src/components/console/request-log.tsx packages/motet-ui/tests/console/request-log.test.tsx
git commit -m "feat(console): add RequestLog"
```

---

### Task 2: `TraceTimeline`（唯一的图）

**Files:**
- Create: `packages/motet-ui/src/components/console/trace-timeline.tsx`
- Create/Test: `packages/motet-ui/tests/console/trace-timeline.test.tsx`

**Interfaces:**
- Consumes: `useControllableState`；spec 的 dataviz 先行结论与 APCA 核查记录。
- Produces: `export type TraceSpanStatus = 'done' | 'error' | 'running'`；`export interface TraceSpan { id: string; label: string; startMs: number; durationMs: number; status?: TraceSpanStatus; meta?: string }`；`export interface TraceTimelineProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> { spans: TraceSpan[]; durationMs?: number; selectedId?: string; onSelectSpan?: (id: string) => void; view?: 'chart' | 'table'; onViewChange?: (view: 'chart' | 'table') => void; labels?: { chart?: string; table?: string; ... } }`；`export const TraceTimeline = forwardRef<HTMLDivElement, TraceTimelineProps>(...)`。

- [ ] **Step 1: 写失败测试** — 断言：chart view 一条共享时间轴、每个 span 一条有 `data-mt-span-id` 的条（百分比 left/width 无 NaN）；per-mark hover **和键盘 focus** 都显示同样的 label/startMs/durationMs/status tooltip（可读区域，用文本节点而非 innerHTML）；命中区 >=24px；`view='table'` 输出 `<table>` 且所有数值都能从表格读到（tooltip 不门控）；`onViewChange` / `onSelectSpan` 受控上报；状态用可见文字 + 图标、`--mt-text-*` 文字；空/单个/200 span 边界不溢出、有界裁剪；SSR `renderToString` 不抛错。
- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm --filter motet-ui exec vitest run tests/console/trace-timeline.test.tsx`
Expected: FAIL — 模块不存在。

- [ ] **Step 3: 实现组件**

CSS 定位的 div 条（不用 SVG 库）：统一中性 fill、4px 圆角数据端、<=24px 厚、2px surface gap、1px 实线网格、轴刻度 `tabular-nums` + text token；只在选择/极值处标一个数字；状态色只用于色点/图标，配可见文字；tooltip 由本地 `activeId` state 驱动，hover 与 focus 共用；表格视图 twin 输出全部字段；`view` 与 `selectedId` 走 `useControllableState`；不计时器、不请求、渲染不碰 `window`/`document`；对照 `anti-patterns.md` 自查。

- [ ] **Step 4: 跑测试确认通过 + dataviz 核查**

Run: `pnpm --filter motet-ui exec vitest run tests/console/trace-timeline.test.tsx && pnpm --filter motet-ui exec tsc --noEmit`
Expected: PASS；报告里记录 spec 的 APCA/contrast 表已用于决定"状态文字用 text token"。

- [ ] **Step 5: 提交**

```bash
git add packages/motet-ui/src/components/console/trace-timeline.tsx packages/motet-ui/tests/console/trace-timeline.test.tsx
git commit -m "feat(console): add TraceTimeline with a table-view twin"
```

---

### Task 3: `Playground`

**Files:**
- Create: `packages/motet-ui/src/components/console/playground.tsx`
- Create/Test: `packages/motet-ui/tests/console/playground.test.tsx`

**Interfaces:**
- Consumes: foundation `Button`（跨组 import 范式）；`HTMLAttributes` / `ReactNode`。
- Produces: `export type PlaygroundStatus = 'idle' | 'running' | 'done' | 'error'`；`export interface PlaygroundProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> { title: string; description?: ReactNode; controls?: ReactNode; output?: ReactNode; status?: PlaygroundStatus; onRun?: () => void; onReset?: () => void; labels?: { run?: string; reset?: string; ... } }`；`export const Playground = forwardRef<HTMLDivElement, PlaygroundProps>(...)`。

- [ ] **Step 1: 写失败测试** — 断言：`title` 命名面板、状态文字 + 图标可见且 `running` 时 `aria-busy`；`controls` / `output` slots 原样渲染；`onRun` / `onReset` 只上报点击，组件不自行请求或改 slot；四种 status 文案各异；SSR `renderToString` 不抛错。
- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm --filter motet-ui exec vitest run tests/console/playground.test.tsx`
Expected: FAIL — 模块不存在。

- [ ] **Step 3: 实现组件**

标题行 + 状态文字/图标 + controls slot + output region + 底部 Button 动作；`status` 只影响状态展示与 `aria-busy`；不含图表、不计时器、不请求。

- [ ] **Step 4: 跑测试确认通过**

Run: `pnpm --filter motet-ui exec vitest run tests/console/playground.test.tsx && pnpm --filter motet-ui exec tsc --noEmit`
Expected: PASS。

- [ ] **Step 5: 提交**

```bash
git add packages/motet-ui/src/components/console/playground.tsx packages/motet-ui/tests/console/playground.test.tsx
git commit -m "feat(console): add Playground shell"
```

---

### Task 4: 导出、六个中英组件页、registry 与全部计数

**Files:**
- Modify: `packages/motet-ui/src/console.ts`（3 个组件 + props/type 导出）
- Create: `apps/docs/content/{en,zh}/components/console/{request-log,trace-timeline,playground}.mdx`
- Modify: `apps/docs/content/{en,zh}/components/props/console.ts`
- Modify: `apps/docs/lib/page-manifest.ts`、`apps/docs/tests/content-coverage.test.tsx`（`RULINGS_INVENTORY.console` 与长度断言）、`apps/docs/content/{en,zh}/components/console/meta.json`
- Modify: `AGENTS.md`、`skills/motet/SKILL.md`、`apps/docs/public/llms.txt`、`apps/docs/content/{en,zh}/getting-started.mdx`、`apps/docs/content/{en,zh}/index.mdx`
- Create: `.changeset/p2a2-console-visualization.md`

**Interfaces:**
- Consumes: Tasks 1–3 的三个组件与导出类型；生成器 `registry/build.mjs` 把 `components/console/*.tsx` 变成 `registry:ui` 项；`PropsTable` 的 `PROPS.<Name>` 约定；`props-sources.test.tsx` 的源码默认值断言。
- Produces: 42 组件（20/9/13）、65 registry 项 / 66 JSON（以生成器实际输出为准）；六个页面各有 `[#preview]` / `[#usage]` / `[#install]` / `[#props]` / `[#accessibility]` 成对 heading id、`InstallTabs component="<Name>"`、`<PropsTable props={PROPS.<Name>} id="props" />`；en/zh props 表 name/type/default/required 一致，仅 description 各语言；所有计数位置与一条 minor changeset 同步。此任务的页面**先不放 `<Preview>`**（Task 5 补），组件页不强制要求 Preview。

- [ ] **Step 1: 写失败测试/断言** — `content-coverage.test.tsx` 的 `RULINGS_INVENTORY.console` 按字母序加 `Playground` / `RequestLog` / `TraceTimeline`，`expect(COMPONENT_PAGES).toHaveLength(42)`；`page-manifest.ts` 加三条 `page(...)`；两个 console meta 加三个 slug；跑 `pnpm --filter docs exec vitest run tests/content-coverage.test.tsx tests/props-sources.test.tsx` 得到预期 RED。
- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm --filter docs exec vitest run tests/content-coverage.test.tsx tests/props-sources.test.tsx`
Expected: FAIL — barrel 未导出、六个 MDX 页 / props 行缺失、manifest 长度不符。

- [ ] **Step 3: 一次性落地导出 + 页面 + props + 生成 + 计数 + changeset**

`console.ts` 补导出；六页沿既有 console 组件页结构（`TraceTimeline` 页写明单色图表/表格视图/tooltip 不门控数值，`RequestLog` 页写明筛选行在上方，`Playground` 页写明 slots 与宿主状态归属）；en/zh props 描述与源码默认值逐字对应；`pnpm registry:build` 生成新项并核对项数/JSON 数与 `registryDependencies`（含 theme、跨组 Button 依赖）；按实际输出同步 `AGENTS.md` / `SKILL.md` / `llms.txt` / `getting-started.mdx` 双语 / `index.mdx` 双语的组件数、分组数、registry 项数与 `<Cards>` 名单；写 changeset（3 个组件、presentation-only、不改 token/adapter）。**不要手改 `apps/docs/public/r/*.json`；不要用 `UNWRITTEN` 绕过页面覆盖断言。**

- [ ] **Step 4: 跑测试确认通过 + 构建**

Run: `pnpm --filter docs exec vitest run tests/content-coverage.test.tsx tests/props-sources.test.tsx && pnpm --filter motet-ui test && pnpm registry:build && pnpm --filter docs build`
Expected: PASS；`check-export` 106 docs pages / 66 registry files，页面宣传的 registry URL 都有导出项。

- [ ] **Step 5: 提交**

```bash
git add packages/motet-ui/src/console.ts apps/docs/content/en/components/console apps/docs/content/zh/components/console apps/docs/content/en/components/props/console.ts apps/docs/content/zh/components/props/console.ts apps/docs/lib/page-manifest.ts apps/docs/tests/content-coverage.test.tsx AGENTS.md skills/motet/SKILL.md apps/docs/public/llms.txt apps/docs/content/en/getting-started.mdx apps/docs/content/zh/getting-started.mdx apps/docs/content/en/index.mdx apps/docs/content/zh/index.mdx .changeset/p2a2-console-visualization.md
git commit -m "feat: export console visualization components and sync counts"
```

---

### Task 5: 双语 preview 与 preview 测试

**Files:**
- Modify: `apps/docs/components/previews/console.tsx`、`apps/docs/tests/console-previews.test.tsx`
- Modify: Task 4 的六个 MDX 页（各加 `<Preview>` 与对应 demo import）

**Interfaces:**
- Consumes: Task 4 的根入口导出（`RequestLog`、`TraceTimeline`、`Playground` + 类型）；`useDocsLang` / `DocsLang`。
- Produces: `export function RequestLogDemo()`、`TraceTimelineDemo()`、`PlaygroundDemo()`（本地常量示例数据，中英标签按 locale，覆盖 success/warning/error/running、done/error/running、idle/running/done/error）；六页各一个 `<Preview>`。

- [ ] **Step 1: 写失败测试** — `console-previews.test.tsx` 加三个 demo 的中英渲染不抛错、状态文字/图标可见、筛选与选择交互、`TraceTimelineDemo` 的 hover/focus tooltip 与表格视图切换、`PlaygroundDemo` 的 slots 与 action 上报；沿用文件既有 smoke 模式或显式 import。
- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm --filter docs exec vitest run tests/console-previews.test.tsx`
Expected: FAIL — 三个 demo 不存在。

- [ ] **Step 3: 实现三个 demo 并给六页补 `<Preview>`**

本地常量数据、无请求/计时器/`<img>`；中英短文案按 locale；preview 组合展示时筛选控件放内容上方一整行；用 `--mt-*` / docs 工具类，不引入新依赖；六页成对加 import 与 `<Preview>`，不动 heading id 序列。

- [ ] **Step 4: 跑测试确认通过**

Run: `pnpm --filter docs exec vitest run tests/console-previews.test.tsx tests/content-coverage.test.tsx && pnpm --filter docs test`
Expected: PASS（全量 docs 套件）。

- [ ] **Step 5: 提交**

```bash
git add apps/docs/components/previews/console.tsx apps/docs/tests/console-previews.test.tsx apps/docs/content/en/components/console apps/docs/content/zh/components/console
git commit -m "docs: preview the console visualization components"
```

---

### Task 6: 全量校验与整分支 review 准备

**Files:** 无新增；只验证并提交必要的生成结果。

**Interfaces:**
- Consumes: Tasks 1–5 的全部改动。
- Produces: 六条校验命令的输出证据；`check-export` 106 docs pages / 66 registry files；`git status` 干净。

- [ ] **Step 1: 跑全量校验**

Run: `pnpm typecheck && pnpm lint && pnpm test && pnpm registry:build && pnpm --filter docs build && pnpm --filter docs test`
Expected: 全绿（库/registry/docs 测试数只增不减）；`check-export: out/ ok (pages en, zh; 106 docs pages; 66 registry file(s), …)`。

- [ ] **Step 2: 复核 git 状态**

Run: `git status --short && git diff --stat b2ff02a..HEAD`
Expected: 只含本计划列出的文件与 spec/plan；无 attribution 行；`.changeset/` 只有新增的那一条。

- [ ] **Step 3: 有偏差先修再提交，然后交整分支 review**

按 `superpowers:subagent-driven-development` 收尾流程做整分支 review 与一次 fix 波；之后由用户决定合并回 `main`。不 push、不发版本、不改 GitHub 描述、不发帖。
