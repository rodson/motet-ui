# P1-a：流式正确性与 labels 收口首批 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans。

**Goal:** 修掉两类已被用户感知的行为缺陷：流式插入 part 导致展开态丢失；`waiting` 步无法用 `renderStepDetail` 挂审批卡；并让一批硬编码 aria-label / 可见短文案真正走 `MotetLabels`。

**Architecture:** 不新增公开 hook/locale/Intl，不动 `MotetProvider` 整表替换语义（p2b 明文设计、文档已写明嵌套回落），不改 `--mt-*` / 单色定位；`MotetLabels` 只追加可选键，组件内沿用 `providerLabels[key] ?? DEFAULT`。流式 key 用"类型 + 同类序号"派生，不新增 part 字段。

**Tech Stack:** React 19、TypeScript、Vitest + @testing-library/react + vitest-axe、changesets、双语 Fumadocs MDX。

**Spec:** 本会话分析报告 P1 第 1、2 项 + 用户选择的「保持 0.x 快速迭代」路线。

## Global Constraints

- 核心入口不得引入 runtime/状态管理/网络层/AI SDK 依赖；`ai` 保持 optional peer。
- 双语 en/zh：新 props/键需双语文档与测试；heading id 一致。
- Public API 增量需要 changeset（minor/patch 视性质）与双语文档。
- 组件默认 DOM 与英文文案在不传 labels 时必须逐字不变（p2b 约束）。
- registry 内容由 `pnpm registry:build` + sync 生成，禁止手改 `apps/docs/public/r/*.json`。
- 提交信息无 attribution 行；仅用户明确要求时 push / 开 PR。

## Review Focus

1. 插入 plan/artifact part 后 process 的展开态与节点身份必须保持。
2. `waiting` 无 detail/sections 时槽返回的决策卡必须可见；无槽时行为不变。
3. 追加 label 键后缺省英文 DOM 逐字不变，逐组件 prop 仍优先。
4. 非字符串 ReactNode 的 aria-label 仍需 `labelText` 回落。
5. npm 与 registry 两条路线渲染相同 DOM。

---

### Task 1: parts 稳定 key（无公开 API 变更）

**Files:** `packages/motet-ui/src/components/ai/chat-message.tsx`、`packages/motet-ui/tests/ai/chat-message.test.tsx`

- [ ] RED：新增"前插 plan 后 process 展开态不丢"用例，断言 header 节点身份与展开的行主体。
- [ ] GREEN：`renderPart` 用 `partKeys`（类型 + 同类出现序号，interjection 用 `part.id`）替代 9 处 `key={index}`。
- [ ] 全套 `pnpm test` 与 typecheck/lint。

### Task 2: waiting 步的 renderDetail

**Files:** `packages/motet-ui/src/components/ai/process-timeline.tsx`、对应测试、`apps/docs/content/{en,zh}/ai-sdk.mdx`、changeset

- [ ] RED：`waiting` 步无 detail/sections、传入 `renderStepDetail` 返回 `<ToolApproval>`，断言审批卡可见。
- [ ] GREEN：仅对 `expandable || status === 'waiting'` 调槽，且 `custom != null` 计入 `expandable`。
- [ ] 双语文档补一句、加 patch changeset（公开组件行为变更）。

### Task 3: labels 键首批（aria-label 与短文案）

**Files:** `packages/motet-ui/src/lib/motet-labels.ts`、4 个组件、测试、`apps/docs/content/{en,zh}/components/foundation/motet-provider.mdx`、changeset

- [ ] RED：provider 传中文/自定义文案，断言 aria-label 与可见文案被覆盖；无 provider 时英文 DOM 不变。
- [ ] GREEN：追加键 + 组件改从 context 取默认值（逐组件 prop 仍优先）+ `labelText` 回落。
- [ ] 双语文档、changeset、`pnpm registry:build` + sync、全套验证。

### Task 4: 提交与 PR

- [ ] 全套验证绿灯 → 分组提交 → push 分支、开 PR → 观察 CI。
