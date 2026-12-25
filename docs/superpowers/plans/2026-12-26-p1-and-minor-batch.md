# P1 转化路径与 deferred minor 批修 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 修掉首屏两处可见瑕疵、补齐中英 Showcase、修一批真实 deferred minor，并重录 `demo.gif`，让发布入口与新的 agent 回合定位一致。

**Architecture:** 纯展示与内部行为修复，不新增 public prop；`ChatDemoView` 用本地 `decision` state 让审批按钮有反馈但 `advance()` 仍是唯一帧驱动；`renderStepDetail` 改为按步骤 id 识别审批卡片，结算帧仍保留卡片；GIF 用仓库外临时脚本录制；所有改动落在新建的隔离工作区分支上。

**Tech Stack:** React 18/19、TypeScript、vitest + @testing-library/react、Fumadocs MDX、Vite docs home demo、CDP screencast + ffmpeg

**Spec:** [docs/superpowers/specs/2026-12-26-p1-and-minor-batch-design.md](../specs/2026-12-26-p1-and-minor-batch-design.md)

## Global Constraints

- 核心 entries（`index`、`foundation`、`ai`、`console`）不得加 runtime、状态管理器、网络层、AI SDK/LLM 依赖或 adapter 包；`ai` 保持 optional peer；`motet-ui/ai-sdk` 是唯一适配入口；`toMotetParts` 不改。
- 组件 copy/样式：单色 `--mt-*` 令牌；不捆绑语法高亮器；不解析 raw HTML；唯一 `<img>` 是 `sources` part 的 http(s) `favicon` 且 `referrerPolicy="no-referrer"`；每条规则限定在 `.motet`，base 在 Tailwind `utilities` 层之下，状态样式在 `motet-states`；每个模块 `'use client'`，渲染不碰 `window`/`document`，保持键盘/ARIA；用户可见文案短而描述性。
- 双语：`content/en/` 的每个页面、标题、heading id (`[#id]`)、preview、链接在 `content/zh/` 有译文对应，不能复制英文；组件页 en/zh props 一致。本阶段不新增 public prop，因此不新增组件页。
- Registry 内容由 `pnpm registry:build` + sync 生成；禁止手改 `apps/docs/public/r/*.json`；`REGISTRY_URL` 与 `check-export.mjs` 已有检查不变；当前计数 35（16/9/10）、57 项。
- 计数断言 `apps/docs/tests/content-coverage.test.tsx` 的 `COMPONENT_PAGES` 保持 35；`apps/docs/public/llms.txt` 的 registry index 链接保留。
- `examples/*` 本阶段不动；`docs/assets/hero.png` 不重录；`docs/assets/README.md` 的捕获流程是可复现说明，可改描述准确性，不改流程本身。
- 不发布、不 push、不发帖、不改 GitHub 描述；`gh repo edit` 的 403 是用户手动步骤。
- 只显式暂存路径；`main` 里未跟踪的 `.claude/` 是平台工作区目录（内嵌 git 仓库），绝不 `git add -A` 或入库。
- 内部行为修复一条 patch changeset；提交信息不加任何 Co-Authored-By / Claude attribution 行。
- 校验命令：`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm registry:build`、`pnpm --filter docs build`、`pnpm --filter docs test`。
- GIF 规格：900×563、70 帧 / 8 fps、循环；录制用 `/tmp` 下临时 Playwright/CDP + ffmpeg 脚本，不提交脚本、不新增仓库依赖。

## Review Focus

1. Replay 后上一轮的 `decision` 泄漏到新回合 → Task 1 的 `resets the decision on Replay` 测试。
2. `renderStepDetail` 改成按 id 识别后，非审批步骤仍回落到 `ProcessTimeline` 默认 step body（`custom == null`）→ Task 1 的 `keeps ordinary step details visible` 测试。
3. `ToolApproval.args` 是 hostile Proxy（`ownKeys` 返回巨量键或抛错）时不应无界枚举或崩溃 → Task 5 的 `bounds ownKeys enumeration` 测试。
4. 宿主传入 `data-slot` 时 `Conversation` 不覆盖，且吸底按钮不在 `role="log"` live region 内 → Task 5 的两项断言。
5. `streaming` 打开时编辑器消失、`error` 清除后不复活旧草稿、多 text part 编辑草稿与气泡一致 → Task 4 的三项测试。

## Setup（controller，在 Task 1 之前）

- 提交基线：把 `main` 工作树现有的 `README.md`、`README.zh-CN.md`、`docs/assets/README.md`、`docs/assets/hero.png`、`docs/assets/demo.gif` 改动与本 spec/plan 一起，用 `git add <显式路径>` 提交到**新分支**，不在 `main` 上提交。
- 用 `superpowers:using-git-worktrees` / 平台工具从该分支创建隔离工作区（baseRef = 当前 HEAD），SDD workspace 由 `scripts/sdd-workspace` 在新工作区里创建。旧工作区 `.superpowers/sdd/` 的 ledger 只读参照。
- 基线测试：`pnpm --filter docs test`（14 files / 724 tests）与 `pnpm test` 应通过。

---

### Task 1: 首屏审批交互与结算帧

**Files:**
- Modify: `apps/docs/components/home/chat-demo.tsx`、`apps/docs/lib/demo.ts`、`apps/docs/lib/home-copy.ts`
- Test: `apps/docs/tests/home.test.tsx`、`apps/docs/tests/home-locale.test.tsx`

**Interfaces:**
- Consumes: `SimulatedTurn.phase`、`DemoScript.approval`、`ToolApproval` 的 `status`/`onApprove`/`onDeny`/`labels`、`renderStepDetail` 的 `custom == null` 回落语义。
- Produces: `ChatDemoView` 本地 `decision: 'approved' | 'denied' | null`；`status = decision ?? (turn.phase === 'approval' ? 'pending' : 'approved')`；审批卡片按步骤 id 识别（不再只认 `status === 'waiting'`）；Replay / idle 清空 `decision`；answer/done 帧把 `waiting` 子步骤与 `in_progress` 计划步骤推进到完成；approval 帧按 `status === 'waiting'` 查找而不是假设最后一步、也不靠 `approval.title` 真值门控。

- [ ] **Step 1: 写失败测试**
  在 `home.test.tsx` 加 `clicking Approve or Deny shows the local decision without advancing frames`、`resets the decision on Replay`、`approved card persists on the done frame with no clickable decisions`、`settled frames show no Waiting label or in-progress plan step`、`keeps ordinary step details visible`；`home-locale.test.tsx` 加 `shows localized scripted-decision notice`。
- [ ] **Step 2: 跑测试确认失败**
  Run: `pnpm --filter docs test -- home.test.tsx home-locale.test.tsx`
  Expected: FAIL。
- [ ] **Step 3: 实现**
  按 Interfaces 改视图与帧组装；`onApprove`/`onDeny` 只写本地 `decision`，不调用 `advance()`；`home-copy.ts` 加 en/zh 成对的短说明（"Decisions are reported only; the turn continues." 与中文译文），不新增计时器；保留 `Conversation` 吸底、`turn.parts` 顺序、Replay/主题控件。
- [ ] **Step 4: 跑测试确认通过**
  Run: `pnpm --filter docs test -- home.test.tsx home-locale.test.tsx && pnpm typecheck`
  Expected: PASS。
- [ ] **Step 5: Commit**
  `git add apps/docs/components/home/chat-demo.tsx apps/docs/lib/demo.ts apps/docs/lib/home-copy.ts apps/docs/tests/home.test.tsx apps/docs/tests/home-locale.test.tsx && git commit -m "feat(docs): settle approval decisions in the home demo"`

### Task 2: 重录 demo.gif 与图片说明

**Files:**
- Modify: `docs/assets/demo.gif`、`README.md`、`README.zh-CN.md`、必要时 `docs/assets/README.md` 的描述文字
- Test: `pnpm --filter docs test`（GIF 不是测试输入，但双语 README 断言在 docs tests 里）

**Interfaces:**
- Consumes: Task 1 的新演示；`pnpm --filter docs build` 产出的 `apps/docs/out`。
- Produces: 900×563、70 帧 / 8 fps / 循环的 `demo.gif`；中英 README 的 GIF 说明与新画面一致；不提交任何录制脚本。

- [ ] **Step 1: 构建并本地服务导出站**
  Run: `pnpm --filter docs build`，然后在 `/tmp` 建目录，用 symlink 把 `apps/docs/out` 挂到 `/motet-ui`，`python3 -m http.server` 提供本地端口。
- [ ] **Step 2: 录制**
  用 `/tmp` 下临时 Playwright/CDP 脚本按 `docs/assets/README.md` 的流程：1280×800、dSF 1、dark、no-preference，`/motet-ui/en/`，`#demo-heading` 滚动定位，点 Replay，`Page.startScreencast` 采完整回合，均匀取 70 帧，ffmpeg 8 fps、900 px、128 色 palette、`-loop 0` 输出到 `docs/assets/demo.gif`。
- [ ] **Step 3: 验证规格与画面**
  检查 GIF 为 900×563、70 帧、循环；抽看含审批与结算态的一帧，确认无 "Waiting" 残留标签。
- [ ] **Step 4: 同步说明并跑检查**
  改中英 README 的 GIF 说明（成对新文案）；必要时修 `docs/assets/README.md` 的描述准确性。
  Run: `pnpm --filter docs test && pnpm lint`
  Expected: PASS。
- [ ] **Step 5: Commit**
  `git add docs/assets/demo.gif README.md README.zh-CN.md docs/assets/README.md && git commit -m "docs: re-record the agent turn demo"`

### Task 3: 中英 Showcase 区

**Files:**
- Modify: `README.md`、`README.zh-CN.md`
- Test: `pnpm lint`、`pnpm --filter docs test`

**Interfaces:**
- Consumes: `README.md:150` 现有的 "Built something with Motet? Open an issue with a link and we'll add it to a showcase."
- Produces: en `## Showcase`（zh `## 用 Motet 做的东西`）一节，一句短说明 + 目前为空的提示 + 开 issue 附链接；原句并入，不出现两处重复承诺；不加外链、不编造案例、不放图。

- [ ] **Step 1: 写失败检查**
  用 grep 确认当前只有那一句承诺、没有 `## Showcase` 标题；记录为 RED 证据。
- [ ] **Step 2: 写 en/zh 两节**
  在 Contributing 附近成对插入，中文是对应翻译；heading 不是 MDX `[#id]` 页面 heading，不触发 docs heading-id 对齐检查。
- [ ] **Step 3: 验证**
  Run: `pnpm lint && pnpm --filter docs test` 与 `grep -n "showcase\|Showcase\|用 Motet 做的" README.md README.zh-CN.md`
  Expected: PASS；grep 无重复承诺。
- [ ] **Step 4: Commit**
  `git add README.md README.zh-CN.md && git commit -m "docs: add an empty showcase section in both locales"`

### Task 4: `ChatMessage` minor 批修

**Files:**
- Modify: `packages/motet-ui/src/components/ai/chat-message.tsx`
- Test: `packages/motet-ui/tests/ai/chat-message.test.tsx`

**Interfaces:**
- Consumes: 现有 `showEditor`、`editing`/`draft`、`copyText`、`MessageErrorRow`、`role="group" aria-label="Message actions"` 编辑器 markup。
- Produces: 行为不变的前提下 `showEditor` 加 `!streaming` 门控；`error` 结束/变化时清掉 `editing`/`draft`；编辑草稿与气泡展示的 text part 拼接方式一致；重复的编辑器 markup 与两处 `<MessageErrorRow>` 调用收敛成局部 helper/常量；不新增 prop、不改默认 DOM 与默认英文文案。

- [ ] **Step 1: 写失败测试**
  加 `hides the editor while streaming`、`clears a stale draft when error clears`、`edits the exact text shown for multiple text parts`、`default DOM stays unchanged`（既有断言保留）。
- [ ] **Step 2: 跑测试确认失败**
  Run: `pnpm --filter motet-ui test -- ai/chat-message.test.tsx`
  Expected: FAIL（前三项）。
- [ ] **Step 3: 实现**
  只改局部状态门控、草稿来源与重复 markup；`onEdit` 回调语义、`error` 隐藏操作栏、角色范围、`aria-label`、focus ring 全部保持。
- [ ] **Step 4: 跑测试确认通过**
  Run: `pnpm --filter motet-ui test -- ai/chat-message.test.tsx && pnpm typecheck`
  Expected: PASS。
- [ ] **Step 5: Commit**
  `git add packages/motet-ui/src/components/ai/chat-message.tsx packages/motet-ui/tests/ai/chat-message.test.tsx && git commit -m "fix(ai): tighten message editor states"`

### Task 5: `ToolApproval` / `Conversation` minor 批修

**Files:**
- Modify: `packages/motet-ui/src/components/ai/tool-approval.tsx`、`packages/motet-ui/src/components/ai/conversation.tsx`
- Test: `packages/motet-ui/tests/ai/tool-approval.test.tsx`、`packages/motet-ui/tests/ai/conversation.test.tsx`

**Interfaces:**
- Consumes: `formatArgs`/`describeValue`/`ArgsBudget`、`MAX_ENTRIES`、`data-slot="conversation"`、`role="log"` 吸底按钮。
- Produces: `Object.keys` 之前对 hostile Proxy 的 `ownKeys` 有界处理（最多枚举到与 `MAX_ENTRIES` 相关的上界后停止、抛错可容错）；`description &&` 不再吞合法 `0`；`label('arguments')` 不再可能造成 `<p>` 内非法嵌套；循环守卫在 `, `/key/`: ` 写入耗尽预算后不再多读一次 getter；`data-slot` 不覆盖宿主值；吸底按钮移出 `role="log"` live region。工作量与输出都有界，DOM 输出等价。

- [ ] **Step 1: 写失败测试**
  加 `bounds ownKeys enumeration`、`renders a zero description`、`stops reading getters once the budget is exhausted`、`preserves a host data-slot`、`sticky button is outside the log live region`；保留既有 axe、URL/HTML-like 文本、cycle、throwing getter、BigInt/symbol/Map/Set/Date 断言。
- [ ] **Step 2: 跑测试确认失败**
  Run: `pnpm --filter motet-ui test -- ai/tool-approval.test.tsx ai/conversation.test.tsx`
  Expected: FAIL。
- [ ] **Step 3: 实现**
  不新增 public prop、不引入新依赖、不引入语法高亮器、不改 `--mt-*` 令牌；保持 `'use client'` 与 SSR 安全。
- [ ] **Step 4: 跑测试确认通过**
  Run: `pnpm --filter motet-ui test -- ai/tool-approval.test.tsx ai/conversation.test.tsx && pnpm typecheck`
  Expected: PASS。
- [ ] **Step 5: Commit**
  `git add packages/motet-ui/src/components/ai/tool-approval.tsx packages/motet-ui/src/components/ai/conversation.tsx packages/motet-ui/tests/ai/tool-approval.test.tsx packages/motet-ui/tests/ai/conversation.test.tsx && git commit -m "fix(ai): bound approval args work and tidy conversation semantics"`

### Task 6: 文档/预览/测试 minor 批修

**Files:**
- Modify: `apps/docs/lib/demo.ts`、`apps/docs/components/home/chat-demo.tsx`、`apps/docs/lib/home-copy.ts`、`apps/docs/components/previews/ai.tsx`、`apps/docs/tests/ai-previews.test.tsx`、`apps/docs/tests/home.test.tsx`、`skills/motet/SKILL.md`、`apps/docs/content/en/why-motet.mdx`、`apps/docs/content/zh/why-motet.mdx`、`apps/docs/public/llms.txt`
- Test: `pnpm --filter docs test`、`pnpm --filter docs test -- agent-entrypoints.test.ts`

**Interfaces:**
- Consumes: Task 1 的帧组装与 `decision`；`useSimulatedTurn` 默认 `DEMO_SCRIPT`、`getDemoScript(lang)`；`APPROVAL_LABELS_ZH`；`ProcessTimeline` 的 `custom == null` 回落。
- Produces: `script` 兜底与 turn 使用同一来源；`APPROVAL_LABELS_ZH` 并入 `home-copy.ts` 成对文案；`ToolApprovalWaitingDemo` 非 waiting 分支返回 `undefined`；顺序断言严格递增、`getByText` 收进 `within(answer)`；`SKILL.md` 长 AI SDK 段拆段；zh steering 译法；`llms.txt` 首段长句；en 祈使 / zh 陈述 lede 语气对齐；`useStickyScroll` 回滚/容器替换/非强制 `follow()` 与 `branch.count <= 1`、键盘可达的缺失断言（在既有测试文件内补）。

- [ ] **Step 1: 写失败测试/断言**
  在 `ai-previews.test.tsx` 与 `home.test.tsx` 补上述断言；`apps/docs/tests/lib/` 无对应文件时在 `packages/motet-ui/tests/lib/use-sticky-scroll.test.tsx` 补 hook 断言（按实际归属）。
- [ ] **Step 2: 跑测试确认失败**
  Run: `pnpm --filter docs test -- ai-previews.test.tsx home.test.tsx` 与相应库测试
  Expected: FAIL 或断言不成立。
- [ ] **Step 3: 实现**
  逐项按 Interfaces 改；en/zh 成对，heading id 不变；不新增组件/prop/依赖；`llms.txt` 保留 registry index 链接与安装命令。
- [ ] **Step 4: 跑测试确认通过**
  Run: `pnpm --filter docs test && pnpm --filter docs test -- agent-entrypoints.test.ts && pnpm typecheck && pnpm lint`
  Expected: PASS。
- [ ] **Step 5: Commit**
  `git add apps/docs skills/motet/SKILL.md packages/motet-ui/tests/lib/use-sticky-scroll.test.tsx && git commit -m "docs: tighten demo copy and preview assertions"`

### Task 7: changeset 与全量校验

**Files:**
- Create: `.changeset/<slug>.md`（patch）
- Test: 全量命令链

**Interfaces:**
- Consumes: Task 1-6 的全部改动；当前 35 组件 / 57 registry 项计数。
- Produces: 一条面向用户的 patch changeset（说明内部行为修复，不宣称新增 API）；全量校验通过；一份列明"仍 deferred 的 minor 及理由"的报告。

- [ ] **Step 1: 写 changeset**
  用 `pnpm changeset` 或手写同格式文件，`'motet-ui': patch`，覆盖 `ChatMessage` 编辑器状态、`ToolApproval.args` 有界性、`Conversation` 语义与 demo 结算态。
- [ ] **Step 2: 跑检查**
  Run: `pnpm typecheck && pnpm lint && pnpm test && pnpm registry:build && pnpm --filter docs build && pnpm --filter docs test`
  Expected: 全部 PASS；`check-export.mjs` 不丢检查、双语言页面与 `llms.txt` registry index 链接仍导出；registry 仍 57 项、组件页仍 35 个。
- [ ] **Step 3: 确认未改范围**
  `git status --short` 无 `.claude/`、无 `examples/*`、无 `apps/docs/public/r/*.json` 的手工改动；GIF 规格仍 900×563 / 70 帧；没有 push / publish / 发帖。
- [ ] **Step 4: 报告**
  汇报每条命令结果、changeset 文件名、仍 deferred 的 minor 清单与理由；不做发布动作。
