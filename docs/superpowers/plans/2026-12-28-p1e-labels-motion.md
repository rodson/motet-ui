# P1-e：可见文案/模板读屏名与 utility 动画守卫 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans。

**Goal:** 让中文站最明显的英文残留（复数、模板 aria-label、可见短词）可通过 `MotetProvider.labels` 覆盖，并补齐 Tailwind utility 动画的 reduced-motion 守卫。

**Architecture:** `MotetLabels` 只追加 10 个可选键，值仍是 `ReactNode`；组件用「短词/前缀 + 插值」拼出 `Preview <name>`、`Select row <id>`、`1 source`/`2 sources` 等，不引入 formatter/locale/Intl、不改解构默认值 prop。6 处 `animate-spin`/`animate-ping` 类串追加 `motion-reduce:animate-none`，由 Tailwind 编译进 `components.motet`，registry 靠宿主编译。

**Tech Stack:** React 19、TypeScript、Tailwind v4 layer、PostCSS、Vitest、双语 Fumadocs MDX、changesets。

**Spec:** 上一轮建议的「收 i18n 可见文案与模板型读屏名 + motion-reduce」；用户路线为「保持 0.x 快速迭代」。

## Global Constraints

- 不新增公开 hook/locale/Intl；`MotetLabels` 值保持 `ReactNode`。
- 不改 `runningLabel` / `noModelsLabel` / `formatDoneLabel` / `placeholder` / `label` / `searchPlaceholder` 等解构默认值 prop（p2b 设计边界）。
- 英文默认 DOM 逐字不变；逐组件 prop 优先；非字符串 ReactNode 的 aria-label 走 `labelText` 回落。
- npm 与 registry 两条路线渲染相同 DOM；registry 内容由 `pnpm registry:build` + sync 生成。
- 提交信息无 attribution 行；仅用户明确要求时 push / 开 PR。

## Review Focus

1. 10 个新键覆盖的每一处：provider 传中文必须生效，无 provider 时英文逐字不变。
2. 复数形态（1 source / 2 sources、row/rows selected）与插值空格不能变。
3. `motion-reduce:animate-none` 必须编译进 `components.motet` 的 reduced-motion media，且 registry item 的类串不丢。
4. `ENGLISH_LABELS: Required<PublicMotetLabels>` 全键快照与双语 props/docs 断言不回归。
5. 既有 keyframes / layer 顺序 / 0.10.1 的 base 层守卫不回归。

---

### Task 1: 10 个 label 键

- [x] RED：provider 覆盖 + 默认英文两个用例（791 库中 1 失败）。
- [x] GREEN：`motet-labels.ts` 类型/默认表、provider 快照、5 个组件（thumbnail/chip/data-table/chat-message/process-timeline）。
- [x] 双语 provider 文档与 `content-coverage.test.tsx` 断言（2 个 RED → GREEN）。

### Task 2: utility 动画守卫

- [x] RED：`styles-pipeline.test.ts` 断言 `motion-reduce:animate-none` 规则。
- [x] GREEN：6 处类串；registry `build.test.mjs` 加类串存在性守卫。

### Task 3: 交付

- [x] 两个 changeset（minor 加键、patch 类串）。
- [x] 全套验证：typecheck / lint / test（48 + 792 + 954）/ registry:build / docs build / version:check / workflows:check / packaging（39）/ changeset status 全 EXIT=0。
- [ ] 分组提交 → push 分支、开 PR → 观察 CI。

## 执行记录

本批在 0.10.1 发布之后。`pnpm changeset status` 显示 minor（合并后为 0.11.0）。仍不建议纳入 `MotetLabels` 的：解构默认值 prop、`formatDoneLabel` 产生的 `Worked for 47s`、code-block/plan-list/metric-card 等短词（可留 P2）。
