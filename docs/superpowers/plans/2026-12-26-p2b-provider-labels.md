# P2-b Provider 级 labels Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 给 `MotetProvider` 加可选 `labels?: MotetLabels`，通过 context 为内置英文文案提供一站式覆盖；补中英主题/组件文档、registry 与计数同步。

**Architecture:** 新增内部 `lib/motet-labels.ts`（`MotetLabels` + 默认值 + `useMotetLabels`），`MotetProvider` 用 context provider 包住 children；约 10 个组件把对应硬编码默认值改为 context 默认值，逐组件覆盖 prop 仍优先；缺省英文与 DOM 逐字不变。accent 不加 prop，只补文档。

**Tech Stack:** React 18/19、TypeScript、React context、vitest + @testing-library/react、Fumadocs MDX、`registry/build.mjs`

**Spec:** [docs/superpowers/specs/2026-12-26-p2b-provider-labels-design.md](../specs/2026-12-26-p2b-provider-labels-design.md)

## Global Constraints

- 核心 entries（`index`、`foundation`、`ai`、`console`）不得加 runtime、状态管理器、网络层、AI SDK/LLM 依赖或 adapter 包；`ai` 保持 optional peer；`motet-ui/ai-sdk` 是唯一适配入口；`toMotetParts` 不改。
- 优先级统一：逐组件覆盖 prop > `MotetProvider.labels` > 现有英文默认；`labels` 不解构进 DOM；未传 `labels` 时所有可见文案、`aria-label` 与默认 DOM 与改动前逐字一致；npm 与 shadcn 两条路线渲染相同 DOM。
- 不新增公开 labels provider / hook：`useMotetLabels` 保持内部；不导出多语言文案表 / `locale` / `Intl`；不加 `accent` prop、不改 `--mt-accent-*` 令牌值、不改单色定位、不改"两条主题机制互斥"的边界文字。
- 解构默认值形式的英文默认（`runningLabel`、`noModelsLabel`、`formatDoneLabel`）不进 `MotetLabels`，保留逐组件 prop 覆盖；en/zh props 表的 `default` 列与 `props-sources.test.tsx` 的源码默认值断言不变。
- 单色 `--mt-*`；`.motet` 作用域与层顺序；`'use client'`、SSR 安全（无 effects / `window` / `document`）；键盘/ARIA；短描述性文案；不解析 raw HTML、不捆绑高亮器、唯一 `<img>` 是 `sources` favicon。
- 双语：`content/en/` 与 `content/zh/` 的标题、heading id (`[#id]`)、preview、链接成对；不新增 MDX 页面，只在 provider/theming 页加成对小节；三个 agent 入口只同步实际项数与一句能力描述，不新增链接。
- Public API 变更需要中英文档、测试、changeset；registry 内容由 `pnpm registry:build` + sync 生成，禁止手改 `apps/docs/public/r/*.json`；`REGISTRY_URL` / `check-export.mjs` 不变；当前 39 组件（20/9/10）、61 registry 项，新 `registry:lib` 项后的实际项数（预期 62）写进所有计数位置。
- 不做 P2-a2/c/d、starter、发布/push/发帖；`examples/*` 不动；提交信息无 attribution 行。
- 校验：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm registry:build`、`pnpm --filter docs build`、`pnpm --filter docs test`。

## Review Focus

1. 未传 `labels` 时所有内置文案与 DOM 不变 → Task 1 的 provider 测试 + Task 2/3 的缺省字符串断言。
2. 逐组件覆盖 prop 必须胜过 context → Task 2 的 `actionLabels`/`labels`/`errorLabels` 优先级测试。
3. 非字符串 ReactNode label 的 `aria-label` 回落英文 → Task 2 的 `labelText` 回落测试。
4. 嵌套 `MotetProvider` 内层 labels 生效且不影响外层 → Task 1 的嵌套测试。
5. registry 路线的 `@/lib/motet/motet-labels` 依赖是绝对 URL 且生成组件可编译 → Task 5 的 registry 检查。

---

### Task 1: context 与 `MotetProvider.labels`

**Files:**
- Create: `packages/motet-ui/src/lib/motet-labels.ts`
- Modify: `packages/motet-ui/src/components/foundation/provider.tsx`、`packages/motet-ui/src/foundation.ts`
- Test: `packages/motet-ui/tests/foundation/provider.test.tsx`

**Interfaces:**
- Produces: `MotetLabels` 扁平可选键值对象（值 `ReactNode`），约 27 键：
  - 动作（10）：`copy`、`copied`、`regenerate`、`edit`、`save`、`cancel`、`goodResponse`、`badResponse`、`previousBranch`、`nextBranch`
  - 错误与来源（3）：`error`、`retry`、`sources`
  - 时间线（2）：`copyStep`、`copiedStep`
  - 审批（5）：`approve`、`deny`、`approved`、`denied`、`arguments`
  - aria-label（6）：`scrollToBottom`、`menu`、`copyApiKey`、`clearSearch`、`previousPage`、`nextPage`
  - 空态（1）：`noMatchingRecords`
  `MotetProviderProps` 增 `labels?: MotetLabels`；`DEFAULT_MOTET_LABELS`（英文默认，与现在逐字相同）；内部 `MotetLabelsContext` 与 `useMotetLabels()`；`MotetLabels` 从 `foundation.ts` 与根入口导出，`useMotetLabels` 不导出。

- [ ] **Step 1: 写失败测试**
  在 `provider.test.tsx` 加 `renders unchanged defaults without labels`、`passes labels through context`、`inner provider labels win in nested providers`、`renders on the server with labels`（`renderToString`，无 effects / `window`）。
- [ ] **Step 2: 跑测试确认失败**
  Run: `pnpm --filter motet-ui test -- foundation/provider.test.tsx`
  Expected: FAIL（`labels` 未定义）。
- [ ] **Step 3: 实现**
  `'use client'`；纯 context + `useContext`，无 effects；`MotetProvider` 用 `<MotetLabelsContext.Provider value={labels ?? DEFAULT_MOTET_LABELS}>` 包住 children，`theme`/`className`/`data-mt-theme`/`<div>` 属性行为不变；`provider.tsx` 若原本没有 `'use client'` 则补上（与 AGENTS.md 一致）。
- [ ] **Step 4: 导出并验证**
  `foundation.ts` 加 `export type { MotetLabels }`（若类型定义在 lib，则从 lib 重导出）。
  Run: `pnpm --filter motet-ui test -- foundation/provider.test.tsx && pnpm typecheck`
  Expected: PASS。
- [ ] **Step 5: Commit**
  `git add packages/motet-ui/src/lib/motet-labels.ts packages/motet-ui/src/components/foundation/provider.tsx packages/motet-ui/src/foundation.ts packages/motet-ui/tests/foundation/provider.test.tsx && git commit -m "feat(foundation): add MotetProvider labels context"`

### Task 2: AI 组接入 context

**Files:**
- Modify: `packages/motet-ui/src/components/ai/chat-message.tsx`、`process-timeline.tsx`、`tool-approval.tsx`
- Test: `packages/motet-ui/tests/ai/chat-message.test.tsx`、`process-timeline.test.tsx`、`tool-approval.test.tsx`

**Interfaces:**
- Consumes: Task 1 的 `useMotetLabels()` / `MotetLabels` / `DEFAULT_MOTET_LABELS`。
- Produces: `ChatMessage` 的 `defaultActionLabels`、"Error" 前缀、`retryLabel`/`retryAriaLabel`、"Sources" aria-label 取 context 默认；`ProcessTimeline` 的 `CopyStepButton` 两个 aria-label 取 context 默认；`ToolApproval` 的 `defaultLabels` 取 context 默认。已有 `actionLabels`/`errorLabels`/`processLabels`/`labels`/`step.copy.label` 仍优先；非字符串 ReactNode 的 `aria-label` 沿用现有 `labelText` 回落。

- [ ] **Step 1: 写失败测试**
  加 `uses provider labels for message actions and error text`、`per-component label props override provider labels`、`non-string label keeps the English aria-label`、`uses provider labels for step copy and approval buttons`；保留既有缺省字符串断言。
- [ ] **Step 2: 跑测试确认失败**
  Run: `pnpm --filter motet-ui test -- ai/chat-message.test.tsx ai/process-timeline.test.tsx ai/tool-approval.test.tsx`
  Expected: FAIL。
- [ ] **Step 3: 实现**
  只读 context，不改组件结构/CSS/默认 DOM；`formatDoneLabel`/`runningLabel` 等解构默认值不动；`MessageErrorRow` 的 "Error" 前缀改从 context 取但 `errorLabels` 不含该键（保持现有 API）。
- [ ] **Step 4: 跑测试确认通过**
  Run: `pnpm --filter motet-ui test -- ai/chat-message.test.tsx ai/process-timeline.test.tsx ai/tool-approval.test.tsx && pnpm typecheck`
  Expected: PASS。
- [ ] **Step 5: Commit**
  `git add packages/motet-ui/src/components/ai/chat-message.tsx packages/motet-ui/src/components/ai/process-timeline.tsx packages/motet-ui/src/components/ai/tool-approval.tsx packages/motet-ui/tests/ai && git commit -m "feat(ai): read provider labels in chat components"`

### Task 3: 其余高频 aria-label 与空态接入

**Files:**
- Modify: `packages/motet-ui/src/components/foundation/dropdown-menu.tsx`、`api-key-input.tsx`、`packages/motet-ui/src/components/ai/conversation.tsx`、`packages/motet-ui/src/components/console/data-table.tsx`、`pagination.tsx`
- Test: 对应 `packages/motet-ui/tests/foundation/*.test.tsx`、`tests/ai/conversation.test.tsx`、`tests/console/console-*.test.tsx`

**Interfaces:**
- Consumes: Task 1 的 `useMotetLabels()`。
- Produces: `menu`（DropdownMenu 的 `role="menu"` 容器与默认 trigger 回退）、`copyApiKey` / `copied`（复用 `copied` 键）、`scrollToBottom`、`clearSearch` / `noMatchingRecords`、`previousPage` / `nextPage` 从 context 默认值取；宿主显式传入的 `aria-label` / `label` / `trigger` 仍优先（DropdownMenu 的自定义 trigger 命名修复不能回归）。

- [ ] **Step 1: 写失败测试**
  在上述测试文件各加一项 `uses provider labels for <surface>`，并保留既有缺省字符串/aria-label 断言。
- [ ] **Step 2: 跑测试确认失败**
  Run: `pnpm --filter motet-ui test`
  Expected: FAIL（新断言）。
- [ ] **Step 3: 实现**
  只读 context；不改 DOM 结构、键盘/焦点模型、默认 DOM 与缺省字符串；`aria-label` 必须是字符串时沿用现有回落逻辑。
- [ ] **Step 4: 跑测试确认通过**
  Run: `pnpm --filter motet-ui test && pnpm typecheck`
  Expected: PASS。
- [ ] **Step 5: Commit**
  `git add packages/motet-ui/src/components packages/motet-ui/tests && git commit -m "feat: use provider labels for built-in aria labels"`

### Task 4: 双语文档、props 与 preview

**Files:**
- Modify: `apps/docs/content/{en,zh}/components/foundation/motet-provider.mdx`、`apps/docs/content/{en,zh}/theming.mdx`、`apps/docs/content/{en,zh}/components/props/foundation.ts`、`apps/docs/components/previews/foundation.tsx`、必要时 `apps/docs/tests/foundation-previews.test.tsx`
- Test: `apps/docs/tests/props-sources.test.tsx`、`content-coverage.test.tsx`、`foundation-previews.test.tsx`、`agent-entrypoints.test.ts`

**Interfaces:**
- Consumes: `MotetLabels` 类型与 Task 1-3 的行为。
- Produces: provider 页加 `labels` props 行、短示例（少数键）与"prop > provider labels > English default"优先级说明；theming 页加成对小节（id 一致）：npm 路线 `--mt-accent-*` 未分层 CSS + `MotetProvider labels`，registry 路线 `.dark` 主题且同样可用 `MotetProvider labels`（`theme` 在 registry 无效）；写明纯 `<div className="motet">` 根需要逐组件覆盖；en/zh props 表 `MotetProvider.labels` 行 name/type/default/required 一致；preview 加中文 labels 示例（en 仍用默认英文）；不新增链接、不新增 MDX 页面、不写全量键参考表。

- [ ] **Step 1: 写 props 行与 preview**
  en/zh `props/foundation.ts` 补 `MotetProvider.labels`；`previews/foundation.tsx` 加 `MotetProviderLabelsDemo`（zh 用中文 labels，en 用缺省）。
- [ ] **Step 2: 写两页成对小节**
  provider 页与 theming 页 en/zh 同步，heading id 一致；theming 页沿用已有 accent 令牌说明，不宣称新增 accent prop。
- [ ] **Step 3: 验证**
  Run: `pnpm --filter docs test -- props-sources.test.tsx content-coverage.test.tsx foundation-previews.test.tsx agent-entrypoints.test.ts && pnpm typecheck && pnpm lint`
  Expected: PASS；`props-sources.test.tsx` 的 default 列断言不变。
- [ ] **Step 4: Commit**
  `git add apps/docs && git commit -m "docs: document provider labels and accent overrides in both locales"`

### Task 5: registry、计数、changeset 与全量校验

**Files:**
- Modify（生成物仅由生成器写）: `apps/docs/public/r/*.json`、`AGENTS.md`、`skills/motet/SKILL.md`、`apps/docs/public/llms.txt`、`apps/docs/content/{en,zh}/getting-started.mdx`、新增 `.changeset/<slug>.md`
- Test: 全量命令链

**Interfaces:**
- Consumes: 39 组件（20/9/10）；`pnpm registry:build` 的实际项数（预期 62，因新增 `registry:lib`）。
- Produces: 新 `registry:lib` 项被 sync；引用它的生成组件带绝对 URL 依赖；所有写死 61 的位置改成实际项数；三个 agent 入口加一句能力描述；一条 `'motet-ui': minor` changeset。

- [ ] **Step 1: 生成 registry**
  Run: `pnpm registry:build && pnpm --filter docs build`
  Expected: 生成 `r/motet-labels.json`（或生成器实际命名）与新 `r/registry.json`；记录实际项数。
- [ ] **Step 2: 同步计数与能力描述**
  把 61 items 改为实际项数；`AGENTS.md` / `SKILL.md` / `llms.txt` 各加一句简短能力描述（不新增链接）；`getting-started` 的项数表述同步；组件数与分组数字不变。
- [ ] **Step 3: 写 changeset**
  `'motet-ui': minor`，说明 `MotetProvider.labels` 与"prop > provider labels > English default"、不宣称新增组件或 accent 令牌。
- [ ] **Step 4: 跑检查**
  Run: `pnpm typecheck && pnpm lint && pnpm test && pnpm registry:build && pnpm --filter docs build && pnpm --filter docs test`
  Expected: 全部 PASS；`check-export.mjs` 不丢已有检查、双语言页面与 `llms.txt` registry index 链接仍导出；生成组件的 `registryDependencies` 绝对 URL。
- [ ] **Step 5: Commit**
  `git add AGENTS.md skills/motet/SKILL.md apps/docs apps/docs/public/llms.txt .changeset && git commit -m "feat: ship provider labels and rebuild registry"`
