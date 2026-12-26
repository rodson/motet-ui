# P2-d Deferred minor 批 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 清掉一批已核实的 deferred minor：重复 helper、无界输入、重复滚动、预览状态、嵌套 Provider 文档与测试脆弱性，不改默认 DOM、不加 public prop。

**Architecture:** 纯内部行为等价修复 + 双语文档/测试卫生。`labelText` 收进已有内部 lib；`Skeleton` 在现有表达式上 clamp；两个 focus 回调对齐 `select.tsx` 范式；嵌套 Provider 只文档化并用测试钉住现状；preview 与 P2-c 残留一起收尾。registry 内容由生成器重建，项数不变。

**Tech Stack:** React 18/19 + TypeScript、pnpm 10.34.3 / Node 22、Vitest + @testing-library/react（jsdom）、Fumadocs MDX、shadcn registry 生成器。

**Spec:** `docs/superpowers/specs/2026-12-26-p2d-deferred-minors-design.md`（含重建后的"已核实清单"，执行者两份都要读）。

## Global Constraints

- 不改默认 DOM、可见文案、`aria-label`，不新增 public prop / 类型 / 导出；`labelText` 与 `MAX_SKELETON_LINES` 都是内部实现；`errorLabels.error` 前缀、`branch.count<=1` 展示明确越界。
- 不加 changeset（docs-only + 内部行为等价修复）；组件计数 39（20/9/10）、registry 62 项 / 63 个 JSON 不变；`check-export` 仍 100 docs pages / 63 registry files。
- 核心 entries 不得加 runtime / 状态管理器 / 网络层 / AI SDK 依赖或 adapter 包；`ai` 保持 optional peer，`motet-ui/ai-sdk` 是唯一适配入口；组件只渲染 props。
- 双语：`content/{en,zh}/` 页面、标题、heading id (`[#id]`)、链接一一对应，中文不复制英文；组件页 en/zh props 一致；`props-sources.test.tsx` 断言面不扩。
- Registry 内容由 `pnpm registry:build` + sync 生成，禁止手改 `apps/docs/public/r/*.json`；`REGISTRY_URL` 与 `check-export.mjs` 已有检查不得改/削弱；`responsive-classes.test.tsx` 与 `styles-pipeline.test.ts` 的样式管线契约不动。
- 测试解耦只许换成等强度或更强的行为断言，不许删断言/放宽 guard。
- 单色 `--mt-*`、`.motet` 作用域、`'use client'`、SSR 不碰 `window`/`document`、键盘/ARIA；提交信息不加 Co-Authored-By / Claude attribution 行；每任务一次提交。
- 校验顺序：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm registry:build`、`pnpm --filter docs build`（含 `check-export.mjs`）、`pnpm --filter docs test`。
- 起手：`chore/p2d-deferred-minors` 提交 spec 与 plan，再用 `superpowers:using-git-worktrees` 从基线建 `.claude/worktrees/p2d-exec`，`pnpm install --frozen-lockfile` + `pnpm --filter motet-ui build`，逐任务 TDD + 独立 review，整分支 review 后本地合并回 `main`。

## Review Focus

1. **`lines` 为超大值或非有限值**：读者传 `lines={1e6}` 或 `Infinity` 时 `Skeleton` 不能生成海量节点，且 `lines<=20` 的 DOM 必须与改动前逐字相同 → Task 2 的上界用例 + 既有非有限值用例。
2. **方向键连续改变 `active`**：`DropdownMenu` / `ModelSelector` 每变一次只应滚动一次、焦点不丢 → Task 3 的 `scrollIntoView` spy 次数断言。
3. **嵌套 `MotetProvider` 内层不传 `labels`**：应如实回落英文默认（文档明确说明，测试钉住），不得"顺手"改成继承外层 → Task 4 的行为用例。
4. **loading 期间点击 Reload**：按钮应禁用，且加载结束后的既有点击行为不变 → Task 5 的 `toBeDisabled()` 与既有用例。
5. **`labelText` 收到非字符串 ReactNode**：`aria-label` 必须仍是字符串英文回退，八处调用点的默认 DOM 不变 → Task 1 的 helper 行为用例与既有组件测试。

---

### Task 1: 共享内部 `labelText`

**Files:**
- Modify: `packages/motet-ui/src/lib/motet-labels.ts`
- Modify: `packages/motet-ui/src/components/ai/{chat-message,conversation,process-timeline,tool-approval}.tsx`、`components/console/{data-table,pagination}.tsx`、`components/foundation/{api-key-input,dropdown-menu}.tsx`（删局部定义、补 import 名）
- Create/Test: `packages/motet-ui/tests/lib/motet-labels.test.tsx`

**Interfaces:**
- Consumes: 八处逐字相同的 `function labelText(label: ReactNode, fallback: string): string`（`typeof label === 'string' || typeof label === 'number' ? String(label) : fallback`）。
- Produces: `export function labelText(label: ReactNode, fallback: string): string` 于 `src/lib/motet-labels.ts`，**只供内部模块 import，不进 `index.ts` / group barrels**；八个组件不再有同名局部函数。

- [ ] **Step 1: 写失败测试** — `packages/motet-ui/tests/lib/motet-labels.test.tsx`，从 `../../../src/lib/motet-labels` import `labelText`，断言：字符串 `'Copy'` → `'Copy'`；数字 `3` → `'3'`；`<span>Copy</span>`、`null`、`undefined`、`boolean` → 给定的 `fallback` 字符串。
- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm --filter motet-ui exec vitest run tests/lib/motet-labels.test.tsx`
Expected: FAIL — `labelText` 未从 lib 导出。

- [ ] **Step 3: 提取 + 删除八处局部定义**

把同一函数体放进 `src/lib/motet-labels.ts` 并导出；八个文件把已有 `../../lib/motet-labels` import 加上 `labelText`，删掉局部定义（保留各自原有注释含义，别改调用点）。跑 `pnpm registry:build` 让 `registry:lib/motet-labels` 内容由生成器更新；不手改 `apps/docs/public/r/*.json`。

- [ ] **Step 4: 跑测试确认通过 + 行为等价**

Run: `pnpm --filter motet-ui exec vitest run tests/lib/motet-labels.test.tsx && pnpm --filter motet-ui test && pnpm --filter motet-ui exec tsc --noEmit`
Expected: PASS；库既有测试与类型检查全绿。

- [ ] **Step 5: 提交**

```bash
git add packages/motet-ui/src/lib/motet-labels.ts packages/motet-ui/src/components packages/motet-ui/tests/lib/motet-labels.test.tsx
git commit -m "refactor: share the internal labelText helper"
```

---

### Task 2: `Skeleton.lines` 上界

**Files:**
- Modify: `packages/motet-ui/src/components/foundation/skeleton.tsx`
- Test: `packages/motet-ui/tests/foundation/skeleton.test.tsx`
- Modify: `apps/docs/content/en/components/foundation/skeleton.mdx`、`apps/docs/content/zh/components/foundation/skeleton.mdx`

**Interfaces:**
- Consumes: Task 1 之后的内部 lib 无冲突；`skeleton.tsx:29` 的 `count` 表达式 `variant === 'text' && Number.isFinite(lines) ? Math.max(1, Math.floor(lines)) : 1`。
- Produces: 内部常量 `MAX_SKELETON_LINES = 20`（不导出、不进 props 表）；`count` 在同一表达式上 clamp 到 `[1, 20]`。

- [ ] **Step 1: 写失败测试** — 在 `skeleton.test.tsx` 既有非有限值用例旁加：`render(<Skeleton lines={1e6} />)` 后容器内 `motet-animate-fade-in` 盒子数恰为 20；再加 `lines={20}` 与 `lines={3}` 的 DOM 不变断言（沿用文件内 `boxes()` helper）。
- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm --filter motet-ui exec vitest run tests/foundation/skeleton.test.tsx`
Expected: FAIL — 超大值用例生成远超 20 个盒子（或超时）。为避免 jsdom 生成百万节点，测试里可用 `lines={1000}` 作失败输入，断言数量恰为 20。

- [ ] **Step 3: 实现上界并补中英文档各一句**

`MAX_SKELETON_LINES = 20`，`count` 表达式 clamp；`skeleton.mdx` 两页在 `lines` 说明旁各补一句"最多绘制 20 行 / bounded at 20 rows"式的本地语言短句，不动 heading id 与 props 表。

- [ ] **Step 4: 跑测试确认通过**

Run: `pnpm --filter motet-ui exec vitest run tests/foundation/skeleton.test.tsx && pnpm --filter docs exec vitest run tests/content-coverage.test.tsx`
Expected: PASS。

- [ ] **Step 5: 提交**

```bash
git add packages/motet-ui/src/components/foundation/skeleton.tsx packages/motet-ui/tests/foundation/skeleton.test.tsx apps/docs/content/en/components/foundation/skeleton.mdx apps/docs/content/zh/components/foundation/skeleton.mdx
git commit -m "fix: bound Skeleton line count"
```

---

### Task 3: focus/滚动回调稳定化

**Files:**
- Modify: `packages/motet-ui/src/components/foundation/dropdown-menu.tsx`、`packages/motet-ui/src/components/ai/model-selector.tsx`
- Test: `packages/motet-ui/tests/foundation/dropdown-menu.test.tsx`、`packages/motet-ui/tests/ai/model-selector.test.tsx`

**Interfaces:**
- Consumes: `components/console/select.tsx:86-88,119-122` 的范式（稳定 ref callback 只管 focus、滚动交给 effect）；`model-selector.test.tsx:14-17` 的 `scrollIntoView` stub 写法与既有 spy（`:185-198,230-239`）。
- Produces: `DropdownMenu` 的 `focusMenu` 与 `ModelSelector` 的 `focusListbox` 不再把 `active` / `activeIndex` 放进依赖，每次方向键变化只滚动一次且焦点不丢；默认 DOM 与键盘行为不变。

- [ ] **Step 1: 写失败测试** — 两个测试文件各加一个 `scrollIntoView` spy 用例：打开菜单/列表后连续按 3 次方向键，断言 `scrollIntoView` 调用次数等于滚动应有的次数（3 或 1，按各自 effect 语义写死）、活动项仍持有焦点；`dropdown-menu.test.tsx` 需按 `model-selector.test.tsx` 的方式 stub `Element.prototype.scrollIntoView`。
- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm --filter motet-ui exec vitest run tests/foundation/dropdown-menu.test.tsx tests/ai/model-selector.test.tsx`
Expected: FAIL — 重复滚动导致次数断言不成立。

- [ ] **Step 3: 稳定两个 ref callback**

对齐 `select.tsx`：callback 只负责 `focus()`，滚动交给现有 effect；不新增 state、不改事件处理与 DOM 结构。

- [ ] **Step 4: 跑测试确认通过**

Run: `pnpm --filter motet-ui exec vitest run tests/foundation/dropdown-menu.test.tsx tests/ai/model-selector.test.tsx && pnpm --filter docs exec vitest run tests/foundation-previews.test.tsx`
Expected: PASS。

- [ ] **Step 5: 提交**

```bash
git add packages/motet-ui/src/components/foundation/dropdown-menu.tsx packages/motet-ui/src/components/ai/model-selector.tsx packages/motet-ui/tests/foundation/dropdown-menu.test.tsx packages/motet-ui/tests/ai/model-selector.test.tsx
git commit -m "fix: stop duplicate focus scrolling in menus"
```

---

### Task 4: 嵌套 Provider 文档与行为钉住

**Files:**
- Modify: `apps/docs/content/en/components/foundation/motet-provider.mdx`、`apps/docs/content/zh/components/foundation/motet-provider.mdx`
- Test: `packages/motet-ui/tests/foundation/provider.test.tsx`

**Interfaces:**
- Consumes: `provider.tsx:24` 的 `value={labels ?? DEFAULT_MOTET_LABELS}`、`MotetLabelsContext` 英文默认；`provider.test.tsx:119-138` 既有嵌套/覆盖用例。
- Produces: 中英 provider 页各一句"内层不传 `labels` 时回落英文默认，不继承外层"；一个钉住该现状的库测试。**不改 provider 源码。**

- [ ] **Step 1: 写失败测试/文档断言** — `provider.test.tsx` 加用例：外层 `<MotetProvider labels={{ copy: 'Kopieer' }}>` 内嵌无 `labels` 的 `<MotetProvider>`，内层子树里需要 `copy` aria-label 的组件显示英文默认 `'Copy'`；同时在 `apps/docs/tests/content-coverage.test.tsx` 的适当位置加一个 en/zh 成对措辞标记断言（各自本地语言、不复制英文），钉住新补的那句说明。
- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm --filter motet-ui exec vitest run tests/foundation/provider.test.tsx && pnpm --filter docs exec vitest run tests/content-coverage.test.tsx`
Expected: FAIL — 文档标记断言失败（库行为用例应通过，用于确认现状）。

- [ ] **Step 3: 补两页说明**

在既有嵌套主题说明旁补一句本地语言短句，不动 heading id / props 表 / 其它文案。

- [ ] **Step 4: 跑测试确认通过**

Run: `pnpm --filter motet-ui exec vitest run tests/foundation/provider.test.tsx && pnpm --filter docs exec vitest run tests/content-coverage.test.tsx`
Expected: PASS。

- [ ] **Step 5: 提交**

```bash
git add apps/docs/content/en/components/foundation/motet-provider.mdx apps/docs/content/zh/components/foundation/motet-provider.mdx packages/motet-ui/tests/foundation/provider.test.tsx apps/docs/tests/content-coverage.test.tsx
git commit -m "docs: state the nested provider label fallback"
```

---

### Task 5: preview 状态与 P2-c 残留数据

**Files:**
- Modify: `apps/docs/components/previews/foundation.tsx`、`apps/docs/components/previews/guides.tsx`
- Test: `apps/docs/tests/foundation-previews.test.tsx`、`apps/docs/tests/runtime-recipes.test.tsx`
- Modify: `apps/docs/content/en/agent-runtimes.mdx`、`apps/docs/content/zh/agent-runtimes.mdx`

**Interfaces:**
- Consumes: `foundation.tsx:554-579` 的 Reload 按钮与 `[loading]` effect；`guides.tsx` 的 `RuntimeTurnCopy.diff` / `output` 与 `ProcessStep.detail`（`:339-340,355-356`）；`runtime-recipes.test.tsx:30-55` 的文本断言。
- Produces: Reload 按钮 `disabled={loading}`；`DiffBody` / `TerminalBody` 用 `code={step.detail ?? ''}`，删掉 `RuntimeTurnCopy` 的 `diff` / `output` 字段与冗余常量副本；两页 display-only 片段补一句 `parts` 来源说明，en/zh 成对。

- [ ] **Step 1: 写失败测试** — `foundation-previews.test.tsx` 在 Reload 用例里加 loading 期间 `toBeDisabled()`；`runtime-recipes.test.tsx` 保持既有文本断言不变（作为等价性守卫），新增一个断言确认展开后的 `CodeBlock` 仍含 `src/lib/rates.ts` 与 `12 passed`。
- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm --filter docs exec vitest run tests/foundation-previews.test.tsx tests/runtime-recipes.test.tsx`
Expected: FAIL — Reload 在 loading 期间未禁用。

- [ ] **Step 3: 实现三处小修**

Reload 加 `disabled={loading}`；preview 改用 `step.detail` 并删冗余字段；两页片段各补一句 `parts` 来源说明（不新增 heading id、不动 marker 断言面）。

- [ ] **Step 4: 跑测试确认通过**

Run: `pnpm --filter docs exec vitest run tests/foundation-previews.test.tsx tests/runtime-recipes.test.tsx tests/content-coverage.test.tsx`
Expected: PASS。

- [ ] **Step 5: 提交**

```bash
git add apps/docs/components/previews/foundation.tsx apps/docs/components/previews/guides.tsx apps/docs/tests/foundation-previews.test.tsx apps/docs/tests/runtime-recipes.test.tsx apps/docs/content/en/agent-runtimes.mdx apps/docs/content/zh/agent-runtimes.mdx
git commit -m "fix: disable preview reload while loading and reuse step details"
```

---

### Task 6: 测试卫生与 P2-c guard 强化

**Files:**
- Modify: `apps/docs/tests/{ai-previews,foundation-previews,console-previews,docs-furniture,home,blocks}.test.tsx`（精选断言）
- Modify: `apps/docs/tests/agent-entrypoints.test.ts`、`apps/docs/tests/content-coverage.test.tsx`
- Modify: `skills/motet/SKILL.md`

**Interfaces:**
- Consumes: Task 5 之后的 preview；`agent-entrypoints.test.ts:164-172` 的 guard 正则与 `RUNTIME_PACKAGES`；`content-coverage.test.tsx:431-442` 的交叉链接 substring 断言；spec 明确排除 `responsive-classes.test.tsx` / `styles-pipeline.test.ts` 的样式管线契约。
- Produces: 精选类名/源码措辞断言换成 role / `data-*` / 文本断言且强度不降；安装命令 guard 纳入两个 `agent-runtimes.mdx` 并放宽到多行；交叉链接断言补锚点 id 与中文锚文本；`SKILL.md:73` 措辞与 `:71` 惯例一致。

- [ ] **Step 1: 写失败测试** — 在 `agent-entrypoints.test.ts` 加一个"多行/带 filter 的安装命令"负向 fixture 断言（用测试内字符串，不写进任何入口文件），并加"两个指南页被纳入扫描"的断言；在 `content-coverage.test.tsx` 加交叉链接锚点 id 与中文锚文本断言。
- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm --filter docs exec vitest run tests/agent-entrypoints.test.ts tests/content-coverage.test.tsx`
Expected: FAIL — guard 覆盖面与锚点断言不足。

- [ ] **Step 3: 强化 guard、断言与措辞解耦**

guard 放宽到多行并纳入两个指南页；交叉链接断言核对 `./agent-runtimes.mdx#...` 的目标 id 确实存在、中文锚文本为中文；把上面列出的精选类名/源码措辞断言换成等强度的行为断言（每个改写都要有对应的行为断言，不许只删）；`SKILL.md:73` 对齐 `(Chinese: ...)` 惯例。不动样式管线契约测试。

- [ ] **Step 4: 跑测试确认通过**

Run: `pnpm --filter docs test`
Expected: PASS（全量 docs 套件）。

- [ ] **Step 5: 提交**

```bash
git add apps/docs/tests skills/motet/SKILL.md
git commit -m "test: decouple assertions and widen the install-command guard"
```

---

### Task 7: 全量校验与整分支 review 准备

**Files:** 无新增；只验证并提交必要的生成结果（预期 `registry:build` 仅内容变化、项数不变）。

**Interfaces:**
- Consumes: Task 1–6 的全部改动。
- Produces: 六条校验命令的输出证据；`check-export` 仍 100 docs pages / 63 registry files；`git status` 干净。

- [ ] **Step 1: 跑全量校验**

Run: `pnpm typecheck && pnpm lint && pnpm test && pnpm registry:build && pnpm --filter docs build && pnpm --filter docs test`
Expected: 全绿（库 717 / registry 45 / docs 814 的既有基线只增不减）；`check-export: out/ ok (pages en, zh; 100 docs pages; 63 registry file(s), …)`。

- [ ] **Step 2: 复核 git 状态**

Run: `git status --short && git diff --stat 939b3bb..HEAD`
Expected: 只含本计划列出的文件；`.changeset/`、`apps/docs/public/r/*.json`（gitignored 生成物）与本批无关的目录无意外改动；无 attribution 行。

- [ ] **Step 3: 有偏差先修再提交，然后交整分支 review**

按 `superpowers:subagent-driven-development` 的收尾流程做整分支 review 与一次 fix 波；之后由用户决定合并回 `main`。不 push、不发版本、不改 GitHub 描述、不发帖。
