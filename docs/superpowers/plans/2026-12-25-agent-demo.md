# 完整 agent 回合演示 Implementation Plan
> **Status:** completed on 2026-12-25 (historical; implementation in commits `7e94d64..a3fdaa7`). Do not execute the steps below; they record what was built.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把 docs 首页的确定性脚本演示与 Introduction 预览改成一次完整 agent 回合：计划、嵌套 agent 步骤、等待审批、产物、来源与回答。

**Architecture:** 演示继续由 `advance()` 驱动的固定帧序列播放，不做交互门控；新增 `approval` phase 与 `DemoScript` 的数据字段；`ChatDemoView` 用 `renderStepDetail` 把 `waiting` 步骤渲染成 `ToolApproval`，由后续帧自动推进到 `approved`；`Conversation` 用作真实示例但保持"只有 thread 滚动"。首屏覆盖 5 种 part（`plan`、`process`、`artifact`、`sources`、`text`），`interjection` / `file` 留在组件文档 preview。

**Tech Stack:** React、TypeScript、Fumadocs MDX、vitest + @testing-library/react

**Spec:** [docs/superpowers/specs/2026-12-25-positioning-and-p0-design.md](../specs/2026-12-25-positioning-and-p0-design.md)
**Depends on:** [docs/superpowers/plans/2026-12-25-p0-components.md](2026-12-25-p0-components.md)（`Conversation`、`ToolApproval`）与 [docs/superpowers/plans/2026-12-25-positioning.md](2026-12-25-positioning.md)（落地页文案）。

## Global Constraints

- 演示是纯客户端脚本数据，不发起网络请求、不引入 runtime 或状态管理；`advance()` 仍是唯一改变回合状态的入口。
- 每个 `setInterval` / `setTimeout` 只能在 effect 内创建并在 cleanup 清理，导出/卸载后不得继续跑。
- 中英脚本 `DEMO_SCRIPT` / `DEMO_SCRIPT_ZH` 形状与 id 必须一致，标识符（URL、model 名、代码）保持原文，其余文案翻译。
- `home-copy.ts` 的 `demo.status: Record<DemoPhase, string>` 与 `demo.score[].phase` 必须与 `DemoPhase` 一致；`DEMO_PHASES` 与 `STREAMING` 同步。
- 只有 thread 滚动、页面不动；沿用 `.motet` 与 `--mt-*`，不引入新颜色或高亮器。
- `hero.png` / `demo.gif` 不重录；`examples/*` 不在本计划范围。
- 提交信息不加任何 Co-Authored-By / Claude attribution 行。

## Review Focus

1. `renderStepDetail` 对非 `waiting` 步骤返回 `undefined` 时应回落到 `ProcessTimeline` 默认 step body（其实现是 `custom == null` 才回落）→ 任务 2 的测试断言普通步骤 detail 仍可见。
2. 新 phase 加入后 `walk()` 得到的 phase 序列、`status` 与 `STREAMING` 映射、`home-copy.ts` 的 `status` / `score` 必须同步，否则首页出现 `undefined` 状态文本 → `home.test.tsx` 与 `home-locale.test.tsx`。
3. 自动推进到 `approved` 后，`ToolApproval` 不应还能点击 Approve / Deny → `home.test.tsx` 断言 done 帧按钮消失。
4. 中文首页的 `status.approval` 与 `score` 文案必须是中文，英文首页保持英文 → `home-locale.test.tsx`。
5. `IntroTurn` 在 en/zh 两边都要展示多 part 且 id 固定，避免 hydration 与 locale 检查失败 → `ai-previews.test.tsx` / `content-coverage.test.tsx`。

---

### Task 1: 扩展 `DemoScript` 与 `buildFrames`

**Files:**
- Modify: `apps/docs/lib/demo-script.ts`、`apps/docs/lib/demo.ts`
- Test: `apps/docs/tests/home.test.tsx`

**Interfaces:**
- Consumes: `PlanStep`、`ArtifactFile`、`CitationSource`、`ProcessStep`（含 `children` 与 `status: 'waiting'`）。
- Produces: `DemoScript` 新增字段 `planSteps: PlanStep[]`、`artifacts: ArtifactFile[]`、`sources: CitationSource[]`、`approval: { title: string; description: string; args: unknown }`；`DemoPhase` 变为 `'idle' | 'typing' | 'thinking' | 'tool' | 'approval' | 'answer' | 'done'`，`DEMO_PHASES` 顺序相同且包含 `'approval'`；`STREAMING` 含 `'approval'`。`buildFrames` 的帧序列为：`plan` part → `process`（running，步骤递增，含嵌套 `agent` 步骤与其 `children` 中一个 `waiting` 步骤）→ `approval` 帧 → `artifact` + `sources` + streamed `text` → `done` 的完整 parts。

- [ ] **Step 1: 写失败测试**
  在 `home.test.tsx` 改 `expect(collapse(phases)).toEqual(['idle','typing','thinking','tool','approval','answer','done'])`，并加 `lands plan, artifact and sources parts before the answer`、`shows the waiting step inside nested agent children`、`emits the same part shape in both locales`。
- [ ] **Step 2: 跑测试确认失败**
  Run: `pnpm --filter docs test -- home.test.tsx`
  Expected: FAIL（`'approval'` 与新 part 不存在）。
- [ ] **Step 3: 扩 `demo-script.ts` 数据**
  按 Interfaces 加字段；`DEMO_SCRIPT` 与 `DEMO_SCRIPT_ZH` 成对，形状/id 一致、标识符保持原文、其余文案翻译；`process.steps` 里放一个 `kind: 'agent'` 步骤带 `children`（其中一个 `status: 'waiting'`，带 `detail` 让 `renderDetail` 会被调用）；`approval.args` 是普通可序列化对象，不含 URL。
- [ ] **Step 4: 改 `demo.ts`**
  更新 `DemoPhase`、`DEMO_PHASES`、`STREAMING`；`buildFrames` 按上述帧序列组装 `ChatMessagePart[]`，保持 `advance()` 确定性与 `hold` 节奏；`replyWithCode`、`splitStreamChunks` 行为不变。
- [ ] **Step 5: 跑测试确认通过**
  Run: `pnpm --filter docs test -- home.test.tsx && pnpm typecheck`
  Expected: PASS。
- [ ] **Step 6: Commit**
  `git add apps/docs/lib/demo-script.ts apps/docs/lib/demo.ts apps/docs/tests/home.test.tsx && git commit -m "feat(docs): script a full agent turn for the home demo"`

### Task 2: `ChatDemoView` 接上审批 UI 与 Conversation

**Files:**
- Modify: `apps/docs/components/home/chat-demo.tsx`
- Test: `apps/docs/tests/home.test.tsx`、`apps/docs/tests/home-locale.test.tsx`

**Interfaces:**
- Consumes: 任务 1 的 `DemoScript.approval`、`DemoPhase`、`SimulatedTurn.phase`；`Conversation` 与 `ToolApproval`（P0 计划）；`renderStepDetail` 的 `custom == null` 回落语义。
- Produces: `ChatDemoView` 用 `Conversation` 作为 thread 容器（传 `deps={[turn.phase, turn.parts]}` 与 `stickThreshold` 默认值），并传 `renderStepDetail={(step) => step.status === 'waiting' ? <ToolApproval ... /> : undefined}`；`status` 为 `turn.phase === 'approval' ? 'pending' : 'approved'`，`onApprove` / `onDeny` 不绑定帧推进逻辑。

- [ ] **Step 1: 写失败测试**
  在 `home.test.tsx` 加 `renders the waiting step as a pending ToolApproval during approval`、`shows approved status without clickable actions once done`、`keeps ordinary step details visible (renderDetail fallback)`、`only the thread scrolls`；`home-locale.test.tsx` 加 `shows localized approval status copy`。
- [ ] **Step 2: 跑测试确认失败**
  Run: `pnpm --filter docs test -- home.test.tsx home-locale.test.tsx`
  Expected: FAIL。
- [ ] **Step 3: 实现视图**
  把现有手写的 sticky scroll `useRef` / `useLayoutEffect` 换成 `Conversation`，保留 `turn.parts` 渲染顺序与 Replay / 主题控件；加 `renderStepDetail`；`ToolApproval` 的 `labels` 按 locale 传中英标签；不新增计时器。
- [ ] **Step 4: 同步 `home-copy.ts`**
  `demo.status.approval` 加 en（如 `Waiting for approval`）/ zh（如 `等待审批`）文案，`demo.score` 加一条 `phase: 'approval'`、`components: 'ToolApproval'` 的中英条目；en/zh 其余字段不动。
- [ ] **Step 5: 跑测试确认通过**
  Run: `pnpm --filter docs test -- home.test.tsx home-locale.test.tsx && pnpm typecheck`
  Expected: PASS。
- [ ] **Step 6: Commit**
  `git add apps/docs/components/home/chat-demo.tsx apps/docs/lib/home-copy.ts apps/docs/tests/home.test.tsx apps/docs/tests/home-locale.test.tsx && git commit -m "feat(docs): show approval UI and Conversation in the home demo"`

### Task 3: `IntroTurn` 改成多 part 回合

**Files:**
- Modify: `apps/docs/components/previews/guides.tsx`
- Test: `apps/docs/tests/ai-previews.test.tsx`、`apps/docs/tests/content-coverage.test.tsx`

**Interfaces:**
- Consumes: 现有 `INTRO: Record<DocsLang, { question: string; parts: ChatMessagePart[] }>` 与 `IntroTurn`。
- Produces: en/zh 两份 `parts` 都包含 `plan` → `process`（含嵌套步骤）→ `sources` → `text`；`id` 固定为 `intro-question` / `intro-answer`；`question` 中英各自翻译。

- [ ] **Step 1: 写失败测试**
  在 `ai-previews.test.tsx` 加 `IntroTurn shows plan, process, sources and text parts in both locales`。
- [ ] **Step 2: 跑测试确认失败**
  Run: `pnpm --filter docs test -- ai-previews.test.tsx`
  Expected: FAIL。
- [ ] **Step 3: 改数据**
  `INTRO.en` / `INTRO.zh` 按 Interfaces 补 part，保持短而描述性、单色组件能力不变；`IntroTurn` 结构不动。
- [ ] **Step 4: 跑测试确认通过**
  Run: `pnpm --filter docs test -- ai-previews.test.tsx content-coverage.test.tsx`
  Expected: PASS。
- [ ] **Step 5: Commit**
  `git add apps/docs/components/previews/guides.tsx apps/docs/tests/ai-previews.test.tsx && git commit -m "docs: show a multi-part turn in the introduction preview"`

### Task 4: 全量校验

**Files:** 无新增文件；必要时修上述任务的断言

**Interfaces:**
- Consumes: 三份计划的全部改动。
- Produces: 全部 CONTRIBUTING.md 检查通过、可发布状态。

- [ ] **Step 1: 跑检查**
  Run: `pnpm typecheck && pnpm lint && pnpm test && pnpm registry:build && pnpm --filter docs build && pnpm --filter docs test`
  Expected: 全部 PASS，逐条读输出；`check-export.mjs` 的已有检查、双语言页面与 `llms.txt` registry index 链接不丢。
- [ ] **Step 2: 检查演示确定性**
  确认 `advance()` 是唯一改变回合状态的入口、无新增未清理计时器、无网络请求、SSR 导出正常。
- [ ] **Step 3: 报告**
  汇报每条命令结果、实际 registry 项数、changeset 文件与 `gh repo edit` 的执行结果；不做发布动作。
