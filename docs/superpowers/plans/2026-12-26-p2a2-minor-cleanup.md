# P2-a2 minor 清理批 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 清掉 P2-a2/P2-d 账本里"当前代码仍能核实"的 9 项 deferred minor，不加 public prop、不改默认 DOM、不加 changeset。

**Architecture:** 三组小修：库侧内部不变量与测试收紧；ARIA 与裁剪硬化（含 en/zh 文档说明）；docs 预览与宿主状态。库源码变化让三个 `registry:ui` 项内容由生成器更新，项数/计数不变。

**Tech Stack:** React 18/19 + TypeScript、pnpm 10.34.3 / Node 22、Vitest + @testing-library/react（jsdom）、Fumadocs MDX、shadcn registry 生成器。

**Spec:** `docs/superpowers/specs/2026-12-26-p2a2-minor-cleanup-design.md`（含已核实清单与明确延期项；执行者两份都要读）。

## Global Constraints

- 不加 public prop / 类型 / 导出、不加依赖、不加新 `lib/` 模块、不加 changeset；registry 内容由 `pnpm registry:build` + sync 生成，禁止手改 `apps/docs/public/r/*.json`；项数仍 65 / 66 JSON，组件仍 42、文档页 106。
- 不改默认 DOM / 可见文案；**仅三处例外**：zh 预览 `detail` 散文、`>2000` 字符 detail 的中性省略标记、极端数值输入的 inline 几何。
- 不削弱任何断言或检查（`check-export.mjs`、`REGISTRY_URL`、样式管线契约不动）；测试收紧只许换成等强度或更强断言。
- 双语：改 en 的 MDX 说明必须同步 zh 对应行，中文为译文；heading id 序列、meta shape、props 表不变。
- 明确延期：`role="grid"`（19 处 role 断言）、`@container` 绘图区宽度（registry 重生成）、7 页 display-only 片段约定、tooltip 状态图标、三组件 `text()` helper 收敛、需新 prop 的历史越界项；不得顺手做。
- 单色 `--mt-*`、`.motet` 作用域、`'use client'`、SSR 安全、键盘/ARIA；提交信息无 attribution 行；每任务一次提交。
- 校验顺序：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm registry:build`、`pnpm --filter docs build`（含 `check-export.mjs`）、`pnpm --filter docs test`。
- 起手：`chore/p2a2-minor-cleanup` 提交 spec/plan → `superpowers:using-git-worktrees` 建 `.claude/worktrees/p2a2-cleanup-exec` 并快进 → `pnpm install --frozen-lockfile` + `pnpm --filter motet-ui build` → 逐任务 TDD + 独立 review → 整分支 review → 本地合并回 `main`。

## Review Focus

1. **宿主传 `role`/`aria-busy` 覆盖**：`Playground` 的不变量应稳定，spread 不能盖掉 role/名称/busy → Task 1 覆盖断言。
2. **>2000 字符 detail**：只在真被裁时出现省略标记，短 detail 的 DOM 逐字不变 → Task 2 的裁剪用例。
3. **zh locale 预览选中 req-2**：detail 为中文散文，技术标识（id/timestamp/model/status）保持原文 → Task 3 的 zh detail 断言。
4. **筛选后选中态**：先选行再切筛选，caption 不得继续报隐藏行 → Task 3 的宿主状态断言。
5. **极端数值输入**：`startMs≈durationMs≈1e308` 仍无 NaN/Infinity，且条有最小可见宽度；正常输入几何不变 → Task 1 边界用例。

---

### Task 1: 库侧内部不变量与测试收紧

**Files:**
- Modify: `packages/motet-ui/src/components/console/playground.tsx`、`trace-timeline.tsx`
- Test: `packages/motet-ui/tests/console/{playground,request-log,trace-timeline}.test.tsx`

**Interfaces:**
- Consumes: 三个组件的现有 props / ARIA 属性；`clampPercent` / `spanEnd` 的极端输入路径。
- Produces: spread 前移；夹到轴边的 mark 有最小宽度；等强度或更强的测试断言。

- [ ] **Step 1: 写失败测试** — 断言：`<Playground title="…" role="group" aria-busy={false} />` 仍保有 `role="region"` 与 `aria-labelledby`、`status="running"` 时 `aria-busy="true"`；`bodyRows()` 不含 detail 行、200 条边界断言 `50 / 200 requests shown`、补 Space 与零匹配筛选用例；`playground.test.tsx` 四状态图标各自不同、falsy `output=''` 保留、`fetchSpy` 在 `afterEach` 清理；`trace-timeline.test.tsx` 表格 twin 的 Space 用例与 ~1e308 条最小宽度用例（无 NaN / Infinity）。
- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm --filter motet-ui exec vitest run tests/console/playground.test.tsx tests/console/request-log.test.tsx tests/console/trace-timeline.test.tsx`
Expected: FAIL — spread 覆盖、边界宽度与新增断言不满足。

- [ ] **Step 3: 实现最小修改** — `{...props}` 移到不变量属性之前；`trace-timeline.tsx` 给 `clampPercent` 到 100 的 mark 一个最小宽度（不动正常几何）；测试按 Step 1 收紧，禁止只删断言。

- [ ] **Step 4: 跑测试确认通过**

Run: `pnpm --filter motet-ui exec vitest run tests/console/playground.test.tsx tests/console/request-log.test.tsx tests/console/trace-timeline.test.tsx && pnpm --filter motet-ui test`
Expected: PASS。

- [ ] **Step 5: 提交**

```bash
git add packages/motet-ui/src/components/console/playground.tsx packages/motet-ui/src/components/console/trace-timeline.tsx packages/motet-ui/tests/console
git commit -m "fix: harden console component invariants and test coverage"
```

---

### Task 2: ARIA 与裁剪硬化（含双语说明）

**Files:**
- Modify: `packages/motet-ui/src/components/console/{playground,request-log}.tsx`
- Test: `packages/motet-ui/tests/console/playground.test.tsx`、`packages/motet-ui/tests/console/request-log.test.tsx`、`apps/docs/tests/console-previews.test.tsx`
- Modify: `apps/docs/content/{en,zh}/components/console/{playground,request-log}.mdx`

**Interfaces:**
- Consumes: Task 1 之后的 spread 顺序；`Playground` 的 `role="img"` chip 与根级 `aria-busy`；`RequestLog` 的 `detail.slice(0, 2000)`。
- Produces: chip `role="status"` + `aria-live="polite"`，`aria-busy` 移到输出区；仅真被裁时 detail 追加中性省略标记；en/zh 无障碍/裁剪说明同步。

- [ ] **Step 1: 写失败测试** — 断言：chip 可播报、`aria-busy` 不在根而在输出区、`running` 时输出区 `aria-busy="true"`；短 detail 无标记、`>2000` 字符 detail 有中性省略标记且不含原文被删的后半段；docs preview 测试同步角色/busy 断言。
- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm --filter motet-ui exec vitest run tests/console/playground.test.tsx tests/console/request-log.test.tsx && pnpm --filter docs exec vitest run tests/console-previews.test.tsx`
Expected: FAIL — 角色、busy 位置与裁剪标记缺失。

- [ ] **Step 3: 实现并同步双语说明** — 不新增 labels 键；en/zh MDX 的无障碍/裁剪说明成对改，不动 heading id 与 props 表。

- [ ] **Step 4: 跑测试确认通过**

Run: `pnpm --filter motet-ui test && pnpm --filter docs exec vitest run tests/console-previews.test.tsx tests/content-coverage.test.tsx`
Expected: PASS。

- [ ] **Step 5: 提交**

```bash
git add packages/motet-ui/src/components/console packages/motet-ui/tests/console apps/docs/tests/console-previews.test.tsx apps/docs/content/en/components/console apps/docs/content/zh/components/console
git commit -m "fix: make console status announcements and clipping explicit"
```

---

### Task 3: docs 预览的双语细节与宿主状态

**Files:**
- Modify: `apps/docs/components/previews/console.tsx`
- Test: `apps/docs/tests/console-previews.test.tsx`

**Interfaces:**
- Consumes: `LOG_ENTRIES` 的 en/zh 共享 detail 散文；`RequestLogDemo` 的 `setFilter` / `setSelectedId`；`useDocsLang` / `DocsLang`。
- Produces: 分语言 detail 数据（保留 id/timestamp/model/status 技术标识）；筛选回调同时清 `selectedId`；zh 补 detail 断言、筛选后 caption 断言与表格 twin 的 Space 断言（若 Task 1 未覆盖）。

- [ ] **Step 1: 写失败测试** — zh locale 选中 req-2 时 detail 为中文散文且英文散文不出现；先选 req-3 再切"警告"筛选时 note 不再报 `req-3`；补 `console-previews.test.tsx:527` 名不副实的 detail 断言。
- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm --filter docs exec vitest run tests/console-previews.test.tsx`
Expected: FAIL — zh detail 仍是英文、筛选后 caption 失配。

- [ ] **Step 3: 实现** — 分语言常量只换 detail 散文；`onStatusFilterChange={(next) => { setFilter(next); setSelectedId('') }}` 或等价；不动 `<Preview>` 与 heading id。

- [ ] **Step 4: 跑测试确认通过**

Run: `pnpm --filter docs exec vitest run tests/console-previews.test.tsx && pnpm --filter docs test`
Expected: PASS（全量 docs 套件）。

- [ ] **Step 5: 提交**

```bash
git add apps/docs/components/previews/console.tsx apps/docs/tests/console-previews.test.tsx
git commit -m "docs: localize preview detail copy and clear stale selection"
```

---

### Task 4: 全量校验与整分支 review 准备

**Files:** 无新增；只验证并提交必要的生成结果。

**Interfaces:**
- Consumes: Tasks 1–3 全部改动。
- Produces: 六条校验命令的输出证据；`check-export` 仍 106 docs pages / 66 registry files；`git status` 干净。

- [ ] **Step 1: 跑全量校验**

Run: `pnpm typecheck && pnpm lint && pnpm test && pnpm registry:build && pnpm --filter docs build && pnpm --filter docs test`
Expected: 全绿（库/regisry/docs 测试数只增不减）；registry 项数仍 65 / 66 JSON、组件 42、文档页 106；`check-export: out/ ok (pages en, zh; 106 docs pages; 66 registry file(s), …)`。

- [ ] **Step 2: 复核 git 状态**

Run: `git status --short && git diff --stat a97bf1b..HEAD`
Expected: 只含本计划列出的文件与 spec/plan；无 attribution 行；`.changeset/` 无新文件；生成物未手改。

- [ ] **Step 3: 有偏差先修再提交，然后交整分支 review**

按 `superpowers:subagent-driven-development` 收尾流程做整分支 review 与一次 fix 波；之后由用户决定合并回 `main`。不 push、不发版本、不改 GitHub 描述、不发帖。
