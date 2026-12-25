# P0 展示能力 Implementation Plan
> **Status:** completed on 2026-12-25 (historical; implementation in commits `7e94d64..a3fdaa7`). Do not execute the steps below; they record what was built.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 补齐评估期最容易流失的四个展示能力：消息操作栏、消息错误态、对话容器、工具审批，全部纯展示 + 回调，并同步双语文档、registry、changeset 与所有计数。

**Architecture:** `ChatMessage` 上扩展可选 props（两角色差异化渲染，默认 DOM 不变）；新增 `Conversation` 与 `ToolApproval` 两个 `components/ai/` 模块并从 `ai.ts` 导出；`useStickyScroll` 增加 additive 的 `isStuck` 供容器使用；`ToolApproval` 与 `waiting` 步骤的连接走 `renderStepDetail` 文档 recipe，不改 adapter 与 `ProcessTimeline`。阶段二把阶段一的 33（16/7/10）一次性同步到 35（16/9/10）。

**Tech Stack:** React 18/19、TypeScript、tsup、vitest + @testing-library/react + vitest-axe、Fumadocs MDX、`pnpm changeset`、registry/build.mjs

**Spec:** [docs/superpowers/specs/2026-12-25-positioning-and-p0-design.md](../specs/2026-12-25-positioning-and-p0-design.md)

## Global Constraints

- 核心 entries 不得引入 runtime、状态管理器、网络层、AI SDK/LLM 依赖或 adapter 包；`ai` 保持 optional peer，`motet-ui/ai-sdk` 是唯一适配入口；组件只渲染 props，抓取/流式/持久化/agent 状态归宿主。
- 单色、`--mt-*` 令牌；不捆绑语法高亮器；不解析 raw HTML；不允许 Markdown `<img>` 拉远端 URL；唯一 `<img>` 是 `sources` part 的 http(s) `favicon` 且 `referrerPolicy="no-referrer"`。
- 每条 CSS 规则限定在 `.motet`，base 在 Tailwind `utilities` 层之下、状态样式在 `motet-states`；每个模块 `'use client'`，渲染不碰 `window`/`document`，保持键盘与 ARIA 行为；用户可见文案短而描述性。
- Public API 变更需要中英文档（新 prop 都要写）、测试、changeset；registry 内容全部由 `pnpm registry:build` + sync 生成，禁止手改 `apps/docs/public/r/*.json`。
- npm 与 shadcn 两条安装路线渲染相同 DOM；`REGISTRY_URL` 与 `check-export.mjs` 已有检查不得削弱。
- `examples/*` 不在本计划范围；`hero.png` / `demo.gif` 不重录。
- 提交信息不加任何 Co-Authored-By / Claude attribution 行。

## Review Focus

1. 宿主只传 `content` 而不传任何新 prop 时，`ChatMessage` 的 user 消息 DOM 必须与改动前一致 → `chat-message.test.tsx` 加一份默认 user 消息快照/结构断言。
2. `branch` 的 `index` 越界或 `count <= 1` 时不应有可点按钮或错误计数 → `chat-message.test.tsx` 的分支边界测试。
3. `ToolApproval.args` 是含 URL 字符串、循环引用或非可序列化值的 `unknown` 时，不能渲染成资源或抛异常 → `tool-approval.test.tsx` 的 args 渲染测试。
4. `Conversation` 在 SSR（无 `window`）渲染、以及用户向上滚动后内容继续增长时，不能自动把用户拉回底部 → `conversation.test.tsx` 与既有 `ssr-smoke.test.tsx`。
5. `feedback` 受控但缺 `onFeedback`（或 `error` 与 `actions` 同时传入）时，UI 不应出现"看起来可点却无回调"或两套操作栏 → `chat-message.test.tsx` 的受控/冲突测试。

---

### Task 1: `useStickyScroll` 暴露 `isStuck`

**Files:**
- Modify: `packages/motet-ui/src/lib/use-sticky-scroll.ts`
- Test: `packages/motet-ui/tests/lib/use-sticky-scroll.test.tsx`

**Interfaces:**
- Consumes: 现有 `UseStickyScrollOptions { threshold?: number; deps?: readonly unknown[] }`。
- Produces: `useStickyScroll<T extends HTMLElement = HTMLDivElement>(options?): { ref: RefObject<T | null>; follow: (force?: boolean) => void; isStuck: boolean }`；`isStuck` 初值 `true`，滚动监听里随 `stick.current` 同步，`follow(true)` 后为 `true`。

- [ ] **Step 1: 写失败测试**
  在 `use-sticky-scroll.test.tsx` 加 `reports isStuck false after scrolling away and true after follow(true)`：渲染一个固定高度、内容溢出的 div，断言初始 `true`，触发 `scroll` 后 `false`，调用 `follow(true)` 后 `true`。
- [ ] **Step 2: 跑测试确认失败**
  Run: `pnpm --filter motet-ui test -- lib/use-sticky-scroll.test.tsx`
  Expected: FAIL（`isStuck` 未在返回值中）。
- [ ] **Step 3: 实现**
  在 hook 内用 `useState(true)` 保存 `isStuck`，在 `onScroll` 与 `bind` 重置、`follow(true)` 处置为 `true`；不改变 `ref`/`follow` 语义与 `deps` 行为，渲染阶段不碰 `window`。
- [ ] **Step 4: 跑测试确认通过**
  Run: `pnpm --filter motet-ui test -- lib/use-sticky-scroll.test.tsx && pnpm --filter motet-ui test -- ssr-smoke.test.tsx`
  Expected: PASS。
- [ ] **Step 5: Commit**
  `git add packages/motet-ui/src/lib/use-sticky-scroll.ts packages/motet-ui/tests/lib/use-sticky-scroll.test.tsx && git commit -m "feat(lib): expose isStuck from useStickyScroll"`

### Task 2: `ChatMessage` 操作栏、编辑、反馈、分支

**Files:**
- Modify: `packages/motet-ui/src/components/ai/chat-message.tsx`
- Test: `packages/motet-ui/tests/ai/chat-message.test.tsx`

**Interfaces:**
- Consumes: 现有 `ChatMessageProps`、`ActionButton`、`role="group" aria-label="Message actions"` 的 action bar。
- Produces: 新增导出类型 `MessageActionLabels`、`MessageBranch` 与 props：
  `onRegenerate?: () => void`（仅 assistant）、`onEdit?: (text: string) => void`（仅 user）、`feedback?: 'up' | 'down' | null`、`onFeedback?: (value: 'up' | 'down' | null) => void`（仅 assistant）、`branch?: MessageBranch`、`actions?: ReactNode`（两角色）、`actionLabels?: MessageActionLabels`。
  `MessageBranch = { index: number; count: number; onNavigate?: (direction: 'previous' | 'next') => void }`；`MessageActionLabels` 的可选键为 `copy`、`copied`、`regenerate`、`edit`、`save`、`cancel`、`goodResponse`、`badResponse`、`previousBranch`、`nextBranch`，值 `ReactNode`。

- [ ] **Step 1: 写失败测试**
  在 `chat-message.test.tsx` 加：`shows no extra action buttons by default`（含默认 user 消息 DOM 断言）、`calls onRegenerate on assistant only`、`edits a user message and reports the saved text`、`toggles controlled feedback back to null`、`disables branch buttons at both ends and calls onNavigate`、`appends custom actions`、`localizes action labels with actionLabels`；每个按钮断言 `aria-label` 与键盘可达。
- [ ] **Step 2: 跑测试确认失败**
  Run: `pnpm --filter motet-ui test -- ai/chat-message.test.tsx`
  Expected: FAIL（新 props 未定义）。
- [ ] **Step 3: 实现 props 与类型**
  按 Interfaces 定义导出类型；在现有 action bar 后追加按钮，沿用 `ActionButton`；`streaming` 时仍隐藏整条 bar；`onEdit` 用局部 textarea + Save/Cancel（保存时调用 `onEdit(text)`，取消不改 `parts`），不引入新的网络请求或状态管理；`feedback` 受控且重复点当前值回传 `null`；`branch` 的 `‹ index+1/count ›` 在边界禁用按钮；`actions` 追加到默认按钮之后；缺省标签为 `Copy`、`Copied`、`Regenerate`、`Edit`、`Save`、`Cancel`、`Good response`、`Bad response`、`Previous branch`、`Next branch`。
- [ ] **Step 4: 跑测试确认通过**
  Run: `pnpm --filter motet-ui test -- ai/chat-message.test.tsx && pnpm typecheck`
  Expected: PASS。
- [ ] **Step 5: Commit**
  `git add packages/motet-ui/src/components/ai/chat-message.tsx packages/motet-ui/tests/ai/chat-message.test.tsx && git commit -m "feat(ai): add message actions, edit, feedback and branches"`

### Task 3: `ChatMessage` 错误态

**Files:**
- Modify: `packages/motet-ui/src/components/ai/chat-message.tsx`
- Test: `packages/motet-ui/tests/ai/chat-message.test.tsx`

**Interfaces:**
- Consumes: 任务 2 的 action bar 与 `actionLabels`。
- Produces: 新增 `MessageError = { message: string; onRetry?: () => void }`、`error?: MessageError`、`errorLabels?: { retry?: ReactNode }`；`error` 存在时隐藏该消息自己的 action bar（含 `actions`），显示错误文案与可选 Retry（默认标签 `Retry`），两角色都支持，只在传入时渲染。

- [ ] **Step 1: 写失败测试**
  加 `renders an error with a retry callback for both roles`、`hides the action bar and custom actions while error is set`、`localizes the retry label with errorLabels`。
- [ ] **Step 2: 跑测试确认失败**
  Run: `pnpm --filter motet-ui test -- ai/chat-message.test.tsx`
  Expected: FAIL。
- [ ] **Step 3: 实现**
  用 `--mt-status-error` 之类的既有状态令牌，不引入品牌色；错误行有可读文本（不依赖颜色表达状态），Retry 是 `type="button"` 且有 `aria-label`。
- [ ] **Step 4: 跑测试确认通过**
  Run: `pnpm --filter motet-ui test -- ai/chat-message.test.tsx`
  Expected: PASS。
- [ ] **Step 5: Commit**
  `git add packages/motet-ui/src/components/ai/chat-message.tsx packages/motet-ui/tests/ai/chat-message.test.tsx && git commit -m "feat(ai): add a message error state with retry"`

### Task 4: `Conversation` 组件

**Files:**
- Create: `packages/motet-ui/src/components/ai/conversation.tsx`
- Modify: `packages/motet-ui/src/ai.ts`
- Test: `packages/motet-ui/tests/ai/conversation.test.tsx`

**Interfaces:**
- Consumes: 任务 1 的 `useStickyScroll`（`ref`、`follow`、`isStuck`）。
- Produces: `ConversationProps extends HTMLAttributes<HTMLDivElement>`：`children?: ReactNode`、`stickThreshold?: number`（默认 48）、`deps?: readonly unknown[]`、`aria-label` 走 HTMLAttributes。组件 `role="log"`，导出 `Conversation` 与 `ConversationProps`；未吸底时显示 `aria-label="Scroll to bottom"` 的按钮，调用 `follow(true)`；不管理消息状态、不抓取、不分页。

- [ ] **Step 1: 写失败测试**
  加 `renders children inside a log`, `shows Scroll to bottom only when not stuck`, `follows on click`, `passes deps and threshold to the sticky hook`, `renders on the server without window`（沿用 `ssr-smoke` 风格），并用 `vitest-axe` 检查无 violation。
- [ ] **Step 2: 跑测试确认失败**
  Run: `pnpm --filter motet-ui test -- ai/conversation.test.tsx`
  Expected: FAIL（模块不存在）。
- [ ] **Step 3: 实现**
  模块首行 `'use client'`；容器可滚动、`ref` 来自 hook、`className` 合并到根；按钮 `type="button"`、`aria-label="Scroll to bottom"`、可见 focus ring；沿用 `--mt-*` 令牌与 Tailwind utility 类（样式由 `build-styles.mjs` 收集），SSR 安全。
- [ ] **Step 4: 导出并验证**
  在 `ai.ts` 加 `export { Conversation }` 与 `export type { ConversationProps }`。
  Run: `pnpm --filter motet-ui test -- ai/conversation.test.tsx && pnpm typecheck`
  Expected: PASS。
- [ ] **Step 5: Commit**
  `git add packages/motet-ui/src/components/ai/conversation.tsx packages/motet-ui/src/ai.ts packages/motet-ui/tests/ai/conversation.test.tsx && git commit -m "feat(ai): add Conversation with sticky scroll"`

### Task 5: `ToolApproval` 组件

**Files:**
- Create: `packages/motet-ui/src/components/ai/tool-approval.tsx`
- Modify: `packages/motet-ui/src/ai.ts`
- Test: `packages/motet-ui/tests/ai/tool-approval.test.tsx`

**Interfaces:**
- Consumes: 既有 `--mt-*` 令牌、`Button`/`ActionButton` 之类的既有交互样式。
- Produces: `ToolApprovalProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'>`：`title: string`、`description?: ReactNode`、`args?: unknown`、`status?: 'pending' | 'approved' | 'denied'`（默认 `pending`）、`onApprove?: () => void`、`onDeny?: () => void`、`labels?: ToolApprovalLabels`；`ToolApprovalLabels` 可选键 `approve`、`deny`、`approved`、`denied`、`arguments`（值 `ReactNode`）。

- [ ] **Step 1: 写失败测试**
  加 `shows approve and deny only while pending and calls their callbacks`、`renders approved/denied status without clickable buttons`、`renders unknown args safely including URLs and cyclic values`、`localizes labels`，并用 `vitest-axe` 检查无 violation。
- [ ] **Step 2: 跑测试确认失败**
  Run: `pnpm --filter motet-ui test -- ai/tool-approval.test.tsx`
  Expected: FAIL（模块不存在）。
- [ ] **Step 3: 实现**
  `'use client'`；`args` 以可读的键值/JSON 纯文本展示（有界、容错，不解析、不执行、不把任何 URL 渲染成资源、不引入语法高亮器）；`pending` 显示 Approve / Deny，`approved` / `denied` 只显示结果文本；决定权归宿主，组件不推断工具语义、不发起请求；`className` 与其它 `<div>` 属性合并到根。
- [ ] **Step 4: 导出并验证**
  在 `ai.ts` 加 `export { ToolApproval }` 与 `export type { ToolApprovalProps, ToolApprovalLabels }`。
  Run: `pnpm --filter motet-ui test -- ai/tool-approval.test.tsx && pnpm typecheck`
  Expected: PASS。
- [ ] **Step 5: Commit**
  `git add packages/motet-ui/src/components/ai/tool-approval.tsx packages/motet-ui/src/ai.ts packages/motet-ui/tests/ai/tool-approval.test.tsx && git commit -m "feat(ai): add ToolApproval for waiting steps"`

### Task 6: 双语组件文档与 preview

**Files:**
- Create: `apps/docs/content/en/components/ai/conversation.mdx`、`apps/docs/content/zh/components/ai/conversation.mdx`、`apps/docs/content/en/components/ai/tool-approval.mdx`、`apps/docs/content/zh/components/ai/tool-approval.mdx`
- Modify: `apps/docs/content/en/components/ai/chat-message.mdx`、`apps/docs/content/zh/components/ai/chat-message.mdx`、`apps/docs/content/en/components/props/ai.ts`、`apps/docs/content/zh/components/props/ai.ts`、`apps/docs/components/previews/ai.tsx`、`apps/docs/content/en/ai-sdk.mdx`、`apps/docs/content/zh/ai-sdk.mdx`、必要时 `apps/docs/content/{en,zh}/components/meta.json` 与 `apps/docs/lib/page-manifest.ts`
- Test: `apps/docs/tests/props-sources.test.tsx`、`apps/docs/tests/content-coverage.test.tsx`、`apps/docs/tests/ai-previews.test.tsx`

**Interfaces:**
- Consumes: 任务 2-5 的 props 签名；`PROPS` 的 `Record<string, PropDoc[]>` 结构；`<Preview>` / `<InstallTabs component>` / `<PropsTable props id="props">` 的既有写法。
- Produces: `PROPS.ChatMessage` 补 9 个新 prop、`PROPS.Conversation`、`PROPS.ToolApproval`（en/zh 的 name/type/default/required 完全一致，仅 description 是各自语言）；4 个新 MDX 页的 heading id 成对（`[#preview]`、`[#usage]`、`[#install]`、`[#props]`、`[#accessibility]`）；`renderStepDetail` 的 `ToolApproval` recipe 写进 `ai-sdk.mdx` 双语。

- [ ] **Step 1: 写 props 来源**
  在 en/zh `props/ai.ts` 同步补 `ChatMessage` 新 props 与 `Conversation` / `ToolApproval` 两组；类型字符串与任务 2-5 的签名逐字对应。
- [ ] **Step 2: 写 preview**
  在 `previews/ai.tsx` 加 `ConversationDemo` 与 `ToolApprovalDemo`（含 `pending` → `approved` 的本地状态，计时器只在 effect 内创建并在 cleanup 清理），以及一个使用 `renderStepDetail` 把 `waiting` 步骤渲染成 `ToolApproval` 的示例；zh locale 用 `labels` / `actionLabels` 覆盖显示中文，en 用默认英文标签。
- [ ] **Step 3: 写四页 MDX 与 chat-message 更新**
  四页按 `file-preview-pane.mdx` 的结构写：`## Preview`、`## Usage`、`## Install`、`## Props`、`## Accessibility`；zh 页逐句翻译、id 相同；两份 `chat-message.mdx` 说明新操作栏、编辑、反馈、分支、错误态与角色范围。
- [ ] **Step 4: 写 `renderStepDetail` recipe**
  在 en/zh `ai-sdk.mdx` 加一节（id 一致）：`renderStepDetail` 对 `status === 'waiting'` 返回 `<ToolApproval status=... onApprove=... onDeny=... />`，并说明决定由宿主写回自己的 runtime；不改 `toMotetParts`。
- [ ] **Step 5: 验证**
  Run: `pnpm --filter docs test -- props-sources.test.tsx content-coverage.test.tsx ai-previews.test.tsx`
  Expected: PASS；`content-coverage.test.tsx` 的 `COMPONENT_PAGES` 改为 35。
- [ ] **Step 6: Commit**
  `git add apps/docs/content apps/docs/components/previews/ai.tsx apps/docs/tests/content-coverage.test.tsx apps/docs/lib/page-manifest.ts && git commit -m "docs: document conversation, tool approval and message actions in both locales"`

### Task 7: registry、计数与 changeset

**Files:**
- Modify: `apps/docs/public/r/*.json`（**仅由生成器写入**）、`README.md`、`README.zh-CN.md`、`packages/motet-ui/README.md`、`AGENTS.md`、`skills/motet/SKILL.md`、`apps/docs/public/llms.txt`、`apps/docs/content/{en,zh}/index.mdx`、`apps/docs/content/{en,zh}/getting-started.mdx`、`apps/docs/lib/home-copy.ts` 的 AI 组列表、`apps/docs/lib/page-manifest.ts`、`.changeset/` 新增一条
- Test: `apps/docs/tests/sync-registry.test.ts`、`apps/docs/tests/agent-entrypoints.test.ts`、`apps/docs/tests/content-coverage.test.tsx`、`packages/motet-ui/tests/build-output.test.ts`

**Interfaces:**
- Consumes: 35 个公开组件（16/9/10）；`pnpm registry:build` 的实际输出项数（预期 56，以输出为准）。
- Produces: 两个新 `registry:ui` 项被 sync 到 `apps/docs/public/r/`；所有写死的数字统一为 35 / 实际项数；一条用户可见的 changeset（minor 语义）。

- [ ] **Step 1: 生成 registry**
  Run: `pnpm registry:build && pnpm --filter docs build`
  Expected: 生成 `r/conversation.json`、`r/tool-approval.json` 与新 `r/registry.json`；记录实际项数。
- [ ] **Step 2: 同步所有计数**
  把 33（16/7/10）改为 35（16/9/10），54 items 改为实际项数；按 Files 列表逐处改，并把 `Conversation`、`ToolApproval` 加入 README AI 清单、home-copy 的 AI 列表与 agent 入口的组件描述；两份 README 与 docs index 的 heading id 不变。
- [ ] **Step 3: 写 changeset**
  Run: `pnpm changeset`（非交互式生成文件也可手写同格式），写一条面向用户的 minor 说明，覆盖 4 个 P0 能力与两个新组件。
- [ ] **Step 4: 验证**
  Run: `pnpm --filter docs test -- sync-registry.test.ts agent-entrypoints.test.ts content-coverage.test.tsx && pnpm --filter motet-ui test -- build-output.test.ts`
  Expected: PASS。
- [ ] **Step 5: Commit**
  `git add README.md README.zh-CN.md packages/motet-ui/README.md AGENTS.md skills/motet/SKILL.md apps/docs apps/docs/public/r apps/docs/public/llms.txt .changeset && git commit -m "feat(ai): ship P0 presentation components and rebuild registry"`

### Task 8: 阶段二全量校验

**Files:** 无新增文件

**Interfaces:**
- Consumes: 任务 1-7 的全部改动。
- Produces: 全部 CONTRIBUTING.md 检查通过、工作树可独立交付。

- [ ] **Step 1: 跑检查**
  Run: `pnpm typecheck && pnpm lint && pnpm test && pnpm registry:build && pnpm --filter docs build && pnpm --filter docs test`
  Expected: 全部 PASS，逐条读输出；`check-export.mjs` 不丢已有检查、双语言页面与 `llms.txt` 的 registry index 链接仍导出。
- [ ] **Step 2: 检查 npm 与 registry DOM 一致**
  确认两个新组件没有 `window`/`document` 渲染期访问、都在 `.motet` 作用域内、registry 项的 `registryDependencies` 是绝对 URL。
- [ ] **Step 3: 报告**
  汇报实际 registry 项数、changeset 文件名与每条命令的结果；不做额外发布动作。
